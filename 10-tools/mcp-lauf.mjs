#!/usr/bin/env node
// Folge 10 „Tools und MCP“ – spricht über echtes MCP (JSON-RPC 2.0 über stdio) mit dem RAGLab-MCP-Server
// und ruft tools/list sowie das neue 5. Werkzeug `list_documents` für die Wissensbasis „RAGLab Demo“ auf.
// Aufruf:  node mcp-lauf.mjs [--raglab ~/WebstormProjects/rag-lab] [--api http://127.0.0.1:3000] [--name "RAGLab Demo"] [--out pfad/mcp-001.json]
// Braucht: RAGLab muss laufen (in rag-lab: `pnpm db:up && pnpm dev` und einmal `pnpm demo:seed`; MCP-Server gebaut: `pnpm build:mcp`). Keine npm-Pakete.
// Ergebnis: mcp-001.json – wird von series/ai/docs/gen/f10.py gelesen. Nichts wird geschönt.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const expand = p => p.startsWith('~/') ? path.join(os.homedir(), p.slice(2)) : p;
const RAGLAB = expand(arg('--raglab', process.env.RAGLAB_DIR || '~/WebstormProjects/rag-lab'));
const API = (arg('--api', process.env.RAGLAB_API_URL || 'http://127.0.0.1:3000')).replace(/\/$/, '');
const NAME = arg('--name', 'RAGLab Demo');
const OUT = arg('--out', new URL('./mcp-001.json', import.meta.url).pathname);
const ENTRY = path.join(RAGLAB, 'apps/mcp/dist/main.js');

if (!fs.existsSync(ENTRY)) {
  throw new Error(`RAGLab-MCP-Server nicht gebaut (${ENTRY} fehlt) → in ${RAGLAB}: pnpm build:mcp`);
}

const child = spawn(process.execPath, [ENTRY], {
  cwd: path.join(RAGLAB, 'apps/mcp'),
  env: { ...process.env, RAGLAB_API_URL: API },
  stdio: ['pipe', 'pipe', 'pipe'],
});

let stderr = '';
child.stderr.on('data', d => { stderr += d.toString('utf8'); });

const pending = new Map();
let nextId = 1;
const rl = readline.createInterface({ input: child.stdout });
rl.on('line', line => {
  const s = line.trim();
  if (!s) return;
  let msg;
  try { msg = JSON.parse(s); } catch { return; }
  if (msg.id != null && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) reject(new Error(`${msg.error.code}: ${msg.error.message}`));
    else resolve(msg.result);
  }
});

const req = (method, params = {}) => new Promise((resolve, reject) => {
  const id = nextId++;
  const timer = setTimeout(() => { pending.delete(id); reject(new Error(`Timeout bei ${method}`)); }, 15000);
  pending.set(id, {
    resolve: v => { clearTimeout(timer); resolve(v); },
    reject: e => { clearTimeout(timer); reject(e); },
  });
  child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
});
const notify = (method, params = {}) => {
  child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method, params }) + '\n');
};

try {
  const init = await req('initialize', {
    protocolVersion: '2025-03-26',
    capabilities: {},
    clientInfo: { name: 'understanding-ai-demos', version: '1.0.0' },
  });
  notify('notifications/initialized');
  const { tools } = await req('tools/list');
  console.log(`▸ MCP-Server: ${init.serverInfo.name} ${init.serverInfo.version} · ${tools.length} Werkzeuge: ${tools.map(t => t.name).join(', ')}`);

  const call = await req('tools/call', { name: 'list_documents', arguments: { collection: NAME } });
  if (call.isError) {
    const msg = (call.content || []).map(c => c.text || '').join(' ');
    throw new Error(`list_documents fehlgeschlagen (läuft RAGLab unter ${API}?): ${msg}`);
  }
  const sc = call.structuredContent || {};
  const docs = (sc.documents || []).map(d => ({
    filename: d.filename,
    path: d.path,
    status: d.status,
    chunkCount: d.chunkCount,
    sizeBytes: d.sizeBytes,
  }));
  const text = (call.content || []).map(c => c.text || '').join('\n');
  const total = sc.total ?? docs.length;
  const namen = docs.slice(0, 3).map(d => d.filename);
  console.log(`▸ list_documents("${NAME}"): ${total} Dokumente · erste 3: ${namen.join(', ')}`);

  const out = {
    datum: new Date().toISOString().slice(0, 10),
    server: init.serverInfo,
    werkzeuge: tools.map(t => ({ name: t.name, title: t.title || '', description: t.description || '', inputSchema: t.inputSchema })),
    frage: `Welche Dokumente liegen in der Wissensbasis ${NAME}?`,
    collection: sc.collection || { name: NAME },
    total,
    documents: docs,
    beispiele: namen,
    antwort_kurz: `${total} Dokumente, darunter ${namen.slice(0, 2).join(', ')} und ${namen[2] || ''}.`.replace(/ und \.$/, '.'),
    raw_text: text,
  };
  fs.writeFileSync(OUT, JSON.stringify(out, null, 2));
  console.log(`▸ geschrieben: ${OUT}`);
} finally {
  rl.close();
  child.kill();
}
