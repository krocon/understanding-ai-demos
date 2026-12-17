#!/usr/bin/env node
// Folge 11 „Agenten: die Schleife“ – ein eigener Mini-Agent (~100 Zeilen), lokales Modell (Ollama), 3 Werkzeuge.
// Aufruf: node mini-agent.mjs [--model qwen3:8b] [--out pfad/agent-001.json]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const WORK = path.join(HERE, 'arbeitsordner');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const HOST = process.env.OLLAMA_HOST || 'http://localhost:11434';
const MODEL = arg('--model', process.env.MODEL || 'qwen3:8b');
const OUT = arg('--out', path.join(HERE, 'agent-001.json'));
const MAX_ROUNDS = 10;

const safe = name => {
  const full = path.resolve(WORK, name || '.');
  if (!full.startsWith(WORK)) throw new Error(`Pfad außerhalb des Arbeitsordners: ${name}`);
  return full;
};

// ── 3 Werkzeuge: auflisten, lesen, schreiben ────────────────────
const handlers = {
  list_dir: () => fs.readdirSync(WORK).sort(),
  read_file: ({ file }) => fs.readFileSync(safe(file), 'utf8'),
  write_file: ({ file, content }) => { fs.writeFileSync(safe(file), content, 'utf8'); return `geschrieben: ${file} (${content.length} Zeichen)`; },
};

const TOOLS = [
  { type: 'function', function: { name: 'list_dir', description: 'Listet alle Dateien im Arbeitsordner auf.', parameters: { type: 'object', properties: {} } } },
  { type: 'function', function: { name: 'read_file', description: 'Liest eine Datei aus dem Arbeitsordner.', parameters: { type: 'object', properties: { file: { type: 'string' } }, required: ['file'] } } },
  { type: 'function', function: { name: 'write_file', description: 'Schreibt Text in eine Datei im Arbeitsordner.', parameters: { type: 'object', properties: { file: { type: 'string' }, content: { type: 'string' } }, required: ['file', 'content'] } } },
];

const AUFGABE = 'Schau in den Arbeitsordner, lies config.json und status.txt, und schreibe eine kurze Zusammenfassung (Dienstname, Port, pausierter Job) in die Datei bericht.txt.';

async function chat(messages) {
  const r = await fetch(HOST + '/api/chat', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ model: MODEL, think: false, stream: false, messages, tools: TOOLS, options: { temperature: 0, seed: 7 } }),
  });
  if (!r.ok) throw new Error(`Ollama HTTP ${r.status}: ${await r.text()}`);
  return r.json();
}

// Ausgangszustand herstellen (reproduzierbar)
const bericht = path.join(WORK, 'bericht.txt');
if (fs.existsSync(bericht)) fs.unlinkSync(bericht);

const messages = [
  { role: 'system', content: 'Du bist ein präziser Assistent. Nutze die Werkzeuge nacheinander, um die Aufgabe im Arbeitsordner zu lösen, und antworte danach kurz auf Deutsch.' },
  { role: 'user', content: AUFGABE },
];
const log = [];

// ── Der Kern: die while-Schleife (höchstens 10 Runden) ──────────
let runde = 0;
let antwort = '';
while (runde < MAX_ROUNDS) {
  runde++;
  const res = await chat(messages);
  const msg = res.message;
  messages.push(msg);
  const calls = msg.tool_calls || [];
  if (calls.length === 0) {
    antwort = (msg.content || '').trim();
    log.push({ runde, typ: 'fertig', text: antwort, prompt_token: res.prompt_eval_count, eval_token: res.eval_count });
    console.log(`▸ Runde ${runde} [fertig]: ${antwort}`);
    break;
  }
  const aktionen = [];
  for (const c of calls) {
    const name = c.function.name;
    const args = typeof c.function.arguments === 'string' ? JSON.parse(c.function.arguments) : (c.function.arguments || {});
    const ergebnis = handlers[name] ? handlers[name](args) : `Unbekanntes Werkzeug: ${name}`;
    const ergebnisText = typeof ergebnis === 'string' ? ergebnis : JSON.stringify(ergebnis);
    messages.push({ role: 'tool', tool_name: name, content: ergebnisText });
    aktionen.push({ name, args, ergebnis: ergebnisText.slice(0, 180) });
    console.log(`▸ Runde ${runde} [${name}]: ${JSON.stringify(args)} → ${ergebnisText.replace(/\s+/g, ' ').slice(0, 90)}`);
  }
  log.push({ runde, typ: 'tool', aktionen, prompt_token: res.prompt_eval_count, eval_token: res.eval_count });
}

const zeilen = fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').trimEnd().split('\n').length;
const out = {
  datum: new Date().toISOString().slice(0, 10),
  modell: MODEL,
  zeilen,
  max_runden: MAX_ROUNDS,
  werkzeuge: Object.keys(handlers),
  aufgabe: AUFGABE,
  schritte: log.length,
  protokoll: log,
  bericht: fs.existsSync(bericht) ? fs.readFileSync(bericht, 'utf8').trim() : null,
  antwort,
};
fs.writeFileSync(OUT, JSON.stringify(out, null, 2));
console.log(`▸ ${zeilen} Zeilen, ${log.length} Runden → geschrieben: ${OUT}`);
