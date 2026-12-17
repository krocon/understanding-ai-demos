#!/usr/bin/env node
// Folge 9 „RAG“ – holt die echten Werte für das Video aus einem laufenden RAGLab (REST-API) und fragt dasselbe Chat-Modell einmal ohne Wissensbasis (Ollama direkt).
// Aufruf:  node rag-lauf.mjs [--api http://127.0.0.1:3000] [--ollama http://localhost:11434] [--name "RAGLab Demo"] [--out pfad/rag-001.json]
// Vorher in rag-lab:  pnpm db:up && pnpm dev   und einmal  pnpm demo:seed   (Ollama mit Embedding- und Chat-Modell aus .env)
// Ergebnis: rag-001.json – wird von series/ai/docs/gen/f9.py (Repo videoserien) gelesen. Nichts wird geschönt.
import fs from 'node:fs';
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const API = (arg('--api', process.env.RAGLAB_API_URL || 'http://127.0.0.1:3000')).replace(/\/$/, '') + '/api';
const OLLAMA = arg('--ollama', process.env.OLLAMA_HOST || 'http://localhost:11434'), NAME = arg('--name', 'RAGLab Demo');
const OUT = arg('--out', new URL('./rag-001.json', import.meta.url).pathname), TOPK = 3;

// Hauptfrage (Antwort steht in retries-and-failures.md: 30 Sekunden) und Kandidaten für „falsch gefunden“:
// Fragen mit Versionsnummer, Zahl oder Namen – „erwartet“ ist ein Textstück, das im richtigen Chunk stehen muss.
const HAUPT = { frage: 'How long does Kettlebird wait before the first retry?', de: 'Wie lange wartet Kettlebird vor dem ersten neuen Versuch?', erwartet: '30 seconds' };
const KANDIDATEN = [
  { frage: 'What was fixed in version 2.2.1?', de: 'Was wurde in Version 2.2.1 behoben?', erwartet: 'daylight saving' },
  { frage: 'Which exit code tells Kettlebird not to retry?', de: 'Welcher Exit-Code sagt Kettlebird, dass es nicht wiederholen soll?', erwartet: '75' },
  { frage: 'Since which version does the container run as a non-root user?', de: 'Seit welcher Version läuft der Container nicht mehr als root?', erwartet: 'UID 10001' },
  { frage: 'What is the default port?', de: 'Was ist der Standard-Port?', erwartet: '7420' },
  { frage: 'What does exit code 2 of kettlebird doctor mean?', de: 'Was bedeutet Exit-Code 2 von kettlebird doctor?', erwartet: 'doctor' },
];
const j = async (url, body) => { const r = await fetch(url, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : undefined); if (!r.ok) throw new Error(`${url}: HTTP ${r.status} ${(await r.text()).slice(0, 300)}`); return r.json(); };
const de3 = n => n.toFixed(3).replace('.', ',');
const quelle = r => r.filename + (r.headingPath?.length ? ' › ' + r.headingPath.at(-1) : '');

async function chat(collectionId, question) { // SSE: sources · token* · done | error
  const r = await fetch(API + '/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ collectionId, question, topK: TOPK }) });
  if (!r.ok) throw new Error(`/chat: HTTP ${r.status} ${(await r.text()).slice(0, 300)}`);
  let text = '', done = null, err = null;
  for (const block of (await r.text()).split(/\r?\n\r?\n/)) {
    const ev = /^event: *(.+)$/m.exec(block)?.[1], data = block.split(/\r?\n/).filter(l => l.startsWith('data:')).map(l => l.slice(5).trim()).join('\n');
    if (!ev || !data) continue; const d = JSON.parse(data);
    if (ev === 'token') text += d.text; if (ev === 'done') done = d; if (ev === 'error') err = d;
  }
  if (err) throw new Error(`/chat: ${err.code} ${err.message}`);
  return { antwort: text.trim(), ...done };
}

const info = await j(API + '/system/info');
const col = (await j(API + '/collections')).items.find(c => c.name === NAME);
if (!col) throw new Error(`Wissensbasis „${NAME}“ nicht gefunden → in rag-lab: pnpm demo:seed`);
console.log(`▸ RAGLab ${info.version} · „${col.name}“: ${col.documentCount} Dokumente, ${col.chunkCount} Chunks · Embedding ${col.embeddingModel} (${col.embeddingDimensions}) · Chat ${info.chat.model}`);

const suche = async q => { const r = await j(API + '/playground/search', { collectionId: col.id, query: q, topK: TOPK, includePrompt: true }); return r; };
const kurz = (p, q) => ({ frage: q.frage, frage_de: q.de, erwartet: q.erwartet, trifft: p.results.map(r => r.content.includes(q.erwartet)),
  treffer: p.results.map(r => ({ quelle: quelle(r), score: de3(r.score), anfang: r.content.replace(/\s+/g, ' ').slice(0, 160) })) });

const P = await suche(HAUPT.frage), best = P.results[0];
const prompt = P.prompt ?? P.promptPreview ?? null;
const mit = await chat(col.id, HAUPT.frage);
const ohne = await j(OLLAMA + '/api/chat', { model: info.chat.model, stream: false, messages: [{ role: 'user', content: HAUPT.frage }], options: { temperature: 0, seed: 7 } });
const ohneText = ohne.message.content.trim();
console.log(`  mit RAG:  ${mit.antwort.replace(/\s+/g, ' ').slice(0, 200)}\n  ohne RAG: ${ohneText.replace(/\s+/g, ' ').slice(0, 200)}`);

const kand = []; for (const q of KANDIDATEN) { const r = kurz(await suche(q.frage), q); kand.push(r); console.log(`  ${r.trifft[0] ? '●' : '○'} ${q.frage} → ${r.treffer[0].quelle} (${r.treffer[0].score})`); }
const fehl = kand.find(k => !k.trifft[0]); // bester Treffer enthält die Antwort nicht

const sys = prompt?.messages?.find(m => m.role === 'system')?.content ?? '';
fs.writeFileSync(OUT, JSON.stringify({
  datum: new Date().toISOString().slice(0, 10), raglab: info.version, modell: info.chat.model, embedding: col.embeddingModel, dimensionen: col.embeddingDimensions,
  frage: HAUPT.frage, frage_de: HAUPT.de,
  ohne_rag: ohneText, ohne_rag_ist_falsch: !ohneText.toLowerCase().includes(HAUPT.erwartet.toLowerCase()),
  antwort: mit.antwort, antwort_enthaelt_erwartetes: mit.antwort.toLowerCase().includes(HAUPT.erwartet.toLowerCase()), zitiert: mit.citedSources ?? [],
  quelle: quelle(best), dokumente: col.documentCount, chunks: col.chunkCount,
  chunk_groesse: info.chunking.targetSize, ueberlapp: info.chunking.overlap, einheit: 'Zeichen', chunk_token: Math.round(info.chunking.targetSize / 4),
  chunk_text: best.content.replace(/\s+/g, ' ').slice(0, 260),
  treffer: P.results.map(r => ({ quelle: quelle(r), score: de3(r.score), enthaelt_antwort: r.content.includes(HAUPT.erwartet) })),
  prompt_anweisung: sys.split(/\n/).find(l => l.trim()) ?? '', prompt_nachrichten: prompt?.messages ?? null,
  budget: `${P.chatContext.usedChars.toLocaleString('de-DE')} von ${P.chatContext.charBudget.toLocaleString('de-DE')} Zeichen`,
  fehlfrage: fehl?.frage ?? '', fehlfrage_de: fehl?.frage_de ?? '', fehltreffer: fehl?.treffer[0].quelle ?? '', fehltreffer_score: fehl?.treffer[0].score ?? '',
  hybride_suche: false, kandidaten: kand,
}, null, 2));
console.log(`▸ ${fehl ? `„falsch gefunden“: ${fehl.frage}` : 'keine Fehlfrage gefunden – Fehler 2 in Kapitel 087 allgemein formulieren'}\n▸ geschrieben: ${OUT}`);
