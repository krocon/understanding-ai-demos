#!/usr/bin/env node
// Folge 10 „Tools und MCP“ – eine komplette Tool-Calling-Runde roh gegen ein lokales Modell (Ollama), ohne Agenten-Framework.
// Zeigt außerdem in einem zweiten echten Lauf: Schreibt mein Programm ein falsches Ergebnis zurück, arbeitet das Modell damit weiter.
// Aufruf:  node eine-runde.mjs [--model qwen3:8b] [--dir ./beispiel] [--out pfad/tools-001.json]
// Braucht: Ollama (http://localhost:11434) und ein Modell mit Tool-Unterstützung (z. B. qwen3:8b oder llama3.2). Keine npm-Pakete.
// Ergebnis: tools-001.json – wird von series/ai/docs/gen/f10.py gelesen. Nichts wird geschönt.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const HOST = process.env.OLLAMA_HOST || 'http://localhost:11434';
const DIR_LABEL = arg('--dir', 'beispiel');
const DIR_ABS = path.resolve(HERE, DIR_LABEL);
const OUT = arg('--out', path.join(HERE, 'tools.json'));
const WUNSCH = ['qwen3:8b', 'llama3.2:latest', 'llama3.2', 'qwen3:4b', 'qwen3'];

const api = async (p, body) => {
  const r = await fetch(HOST + p, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : undefined);
  if (!r.ok) throw new Error(`${p}: HTTP ${r.status} ${await r.text()}`);
  return r.json();
};

async function modell() {
  const want = arg('--model', process.env.MODEL);
  const tags = (await api('/api/tags')).models.map(m => m.name);
  const info = async name => (await api('/api/show', { model: name })).capabilities || [];
  for (const name of want ? [want] : [...WUNSCH.filter(n => tags.includes(n) || tags.includes(n + ':latest')), ...tags]) {
    const caps = await info(name).catch(() => []);
    if (caps.includes('tools')) return { name, hasThinking: caps.includes('thinking') };
  }
  throw new Error(`Kein installiertes Modell mit Tool-Unterstützung gefunden (installiert: ${tags.join(', ') || '–'}).`);
}

// ── Das Werkzeug (3 Zeilen) ─────────────────────────────────────
function countFiles(dir) {
  const entries = fs.readdirSync(path.resolve(HERE, dir), { withFileTypes: true });
  return entries.filter(e => e.isFile()).length;
}
// ────────────────────────────────────────────────────────────────

const TOOLS = [{
  type: 'function',
  function: {
    name: 'count_files',
    description: 'Zählt die Dateien in einem Verzeichnis und gibt die Anzahl zurück.',
    parameters: {
      type: 'object',
      properties: {
        path: { type: 'string', description: 'Pfad zum Verzeichnis' },
      },
      required: ['path'],
    },
  },
}];

const FRAGE = `Wie viele Dateien liegen im Ordner ${DIR_LABEL}? Antworte kurz auf Deutsch in einem Satz.`;
const FALSCH = 999;

const { name: model, hasThinking } = await modell();
const extra = hasThinking ? { think: false } : {};
const options = { temperature: 0, seed: 7 };

console.log(`▸ Modell: ${model} · Verzeichnis: ${DIR_LABEL} (${DIR_ABS})`);

// Aufruf 1: Frage + Speisekarte
const m1 = [{ role: 'user', content: FRAGE }];
const r1 = await api('/api/chat', { model, ...extra, stream: false, messages: m1, tools: TOOLS, options });
const call = r1.message?.tool_calls?.[0];
if (!call) throw new Error(`Modell hat kein Werkzeug bestellt – Antwort war: ${JSON.stringify(r1.message)}`);
const fnName = call.function.name;
const fnArgs = typeof call.function.arguments === 'string' ? JSON.parse(call.function.arguments) : (call.function.arguments || {});
console.log(`▸ Aufruf 1 (Bestellung): ${fnName}(${JSON.stringify(fnArgs)}) · ${r1.prompt_eval_count} Token rein, ${r1.eval_count} raus`);

// Werkzeug ausführen (echt)
const echteAnzahl = countFiles(fnArgs.path || DIR_LABEL);
console.log(`▸ Werkzeug ausgeführt: ${echteAnzahl} Dateien`);

// Aufruf 2 (echtes Ergebnis)
const m2 = [
  ...m1,
  r1.message,
  { role: 'tool', tool_name: fnName, content: JSON.stringify({ path: fnArgs.path || DIR_LABEL, count: echteAnzahl }) },
];
const r2 = await api('/api/chat', { model, ...extra, stream: false, messages: m2, tools: TOOLS, options });
const antwortEcht = (r2.message?.content || '').trim();
console.log(`▸ Aufruf 2 (echt):   ${antwortEcht}`);

// Aufruf 2b (absichtlich falsches Ergebnis)
const m2Falsch = [
  ...m1,
  r1.message,
  { role: 'tool', tool_name: fnName, content: JSON.stringify({ path: fnArgs.path || DIR_LABEL, count: FALSCH }) },
];
const r2Falsch = await api('/api/chat', { model, ...extra, stream: false, messages: m2Falsch, tools: TOOLS, options });
const antwortFalsch = (r2Falsch.message?.content || '').trim();
console.log(`▸ Aufruf 2 (falsch): ${antwortFalsch}`);

const out = {
  datum: new Date().toISOString().slice(0, 10),
  modell: model,
  ordner: DIR_LABEL,
  frage: FRAGE,
  frage_kurz: `Wie viele Dateien liegen im Ordner ${DIR_LABEL}?`,
  werkzeug: TOOLS[0].function,
  aufruf1: {
    name: fnName,
    arguments: fnArgs,
    prompt_token: r1.prompt_eval_count,
    eval_token: r1.eval_count,
  },
  ergebnis_echt: echteAnzahl,
  antwort_echt: antwortEcht,
  aufruf2_echt: { prompt_token: r2.prompt_eval_count, eval_token: r2.eval_count },
  ergebnis_falsch: FALSCH,
  antwort_falsch: antwortFalsch,
  aufruf2_falsch: { prompt_token: r2Falsch.prompt_eval_count, eval_token: r2Falsch.eval_count },
};
fs.writeFileSync(OUT, JSON.stringify(out, null, 2));
console.log(`▸ geschrieben: ${OUT}`);
