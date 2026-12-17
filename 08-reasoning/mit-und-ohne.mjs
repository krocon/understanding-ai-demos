#!/usr/bin/env node
// Folge 8 „Reasoning“ – dieselbe Aufgabe, dasselbe lokale Modell, einmal ohne und einmal mit Nachdenken (Ollama: think false/true).
// Aufruf:  node mit-und-ohne.mjs [--model qwen3:8b] [--runs 10] [--out pfad/reasoning.json]
// Braucht: Ollama (http://localhost:11434) und ein Modell mit Thinking-Schalter (z. B. `ollama pull qwen3:8b`). Keine npm-Pakete.
// Ergebnis: reasoning.json – wird von series/ai/docs/gen/f8.py (Repo videoserien) gelesen. Nichts wird geschönt: Es steht drin, was herauskam.
import fs from 'node:fs';
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const HOST = process.env.OLLAMA_HOST || 'http://localhost:11434';
const RUNS = +arg('--runs', 10), OUT = arg('--out', new URL('./reasoning.json', import.meta.url).pathname);
const WUNSCH = ['qwen3:8b', 'qwen3:4b', 'qwen3', 'qwen3:14b', 'deepseek-r1:8b', 'deepseek-r1'];
const SCHLUSS = ' Antworte nur mit der Zahl.';
const AUFGABEN = [
  { id: 'sprint', richtig: 204, text: 'Ein Sprint hat 10 Arbeitstage. Im Team sind 4 Leute. 2 davon sind je 3 Tage im Urlaub. Jede Person schafft pro Tag 6 Stunden konzentrierte Arbeit. Wie viele Stunden hat der Sprint?' },
  { id: 'builds', richtig: 581, text: 'Ein Build dauert 7 Minuten. Am Montag laufen 13 Builds, am Dienstag 3-mal so viele wie am Montag, am Mittwoch 8 weniger als am Dienstag. Wie viele Minuten Build-Zeit sind das insgesamt?' },
  { id: 'server', richtig: 6960, text: 'Ein Server verarbeitet 48 Anfragen pro Sekunde. 3 Server laufen 25 Sekunden lang, dann fällt einer aus, und die übrigen 2 laufen noch 35 Sekunden. Wie viele Anfragen wurden insgesamt verarbeitet?' },
];
const api = async (path, body) => { const r = await fetch(HOST + path, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : undefined); if (!r.ok) throw new Error(`${path}: HTTP ${r.status} ${await r.text()}`); return r.json(); };

async function modell() {
  const want = arg('--model', process.env.MODEL);
  const tags = (await api('/api/tags')).models.map(m => m.name);
  const kann = async name => ((await api('/api/show', { model: name })).capabilities || []).includes('thinking');
  for (const name of want ? [want] : [...WUNSCH.filter(n => tags.includes(n) || tags.includes(n + ':latest')), ...tags]) if (await kann(name).catch(() => false)) return name;
  throw new Error(`Kein installiertes Modell mit Thinking-Schalter gefunden (installiert: ${tags.join(', ') || '–'}).\n→ ollama pull qwen3:8b`);
}
const zahl = s => { const m = String(s).replace(/(\d)[.   ](?=\d{3}\b)/g, '$1').match(/-?\d+(?:,\d+)?/g); return m ? Number(m[m.length - 1].replace(',', '.')) : null; };

async function lauf(model, aufgabe, think, seed) {
  const t0 = Date.now();
  const r = await api('/api/chat', { model, think, stream: false, messages: [{ role: 'user', content: aufgabe.text + SCHLUSS }], options: { temperature: 0.7, seed } });
  const antwort = (r.message.content || '').trim(), z = zahl(antwort);
  return { seed, antwort, zahl: z, ok: z === aufgabe.richtig, token: r.eval_count, sekunden: +((Date.now() - t0) / 1000).toFixed(1), notizen: r.message.thinking || '' };
}

const model = await modell();
console.log(`▸ Modell: ${model} · ${RUNS} Läufe je Variante · temperature 0.7, seed 1…${RUNS}`);
const ergebnis = { datum: new Date().toISOString().slice(0, 10), modell: model, laeufe: RUNS, zusatz: SCHLUSS.trim(), aufgaben: [] };
for (const a of AUFGABEN) {
  const e = { id: a.id, text: a.text, richtig: a.richtig };
  for (const [key, think] of [['ohne', false], ['mit', true]]) {
    const L = []; for (let s = 1; s <= RUNS; s++) { L.push(await lauf(model, a, think, s)); process.stdout.write(L.at(-1).ok ? '●' : '○'); }
    const mid = v => [...v].sort((x, y) => x - y)[Math.floor(v.length / 2)];
    e[key] = { treffer: L.filter(x => x.ok).length, tokenMedian: mid(L.map(x => x.token)), sekundenMedian: mid(L.map(x => x.sekunden)), laeufe: L };
    console.log(`  ${a.id} · ${key} Nachdenken: ${e[key].treffer} von ${RUNS} richtig · Median ${e[key].tokenMedian} Token`);
  }
  ergebnis.aufgaben.push(e);
}
// Für das Video: die erste Aufgabe, bei der der Unterschied deutlich ist (ohne ≤ 7, mit mindestens 2 besser). Gibt es keine: die erste – und das wird dann so gezeigt.
const klar = ergebnis.aufgaben.find(e => e.ohne.treffer <= 7 && e.mit.treffer >= e.ohne.treffer + 2);
ergebnis.gewaehlt = (klar || ergebnis.aufgaben[0]).id; ergebnis.unterschiedDeutlich = !!klar;
fs.writeFileSync(OUT, JSON.stringify(ergebnis, null, 2));
console.log(`▸ gewählt fürs Video: ${ergebnis.gewaehlt}${klar ? '' : ' (kein deutlicher Unterschied – Text in Kapitel 075 anpassen!)'}\n▸ geschrieben: ${OUT}`);
