// Folge 7 – Kontext: 3 Chat-Runden direkt gegen das lokale Modell, ohne Chat-Oberfläche.
// Aufruf: npm run kontext   (Ollama muss laufen, Modell: llama3.2)
// Zeigt: Das Modell ist zustandslos. Das „Gedächtnis“ ist die Liste `verlauf` in diesem Programm.
// Token-Zahlen = prompt_eval_count (so viele Token hat das Modell für diese Anfrage gelesen). Schreibt kontext.json.
import { writeFileSync } from 'node:fs';
const HOST = process.env.OLLAMA_HOST || 'http://localhost:11434';
const MODEL = process.env.MODEL || 'llama3.2';
const OPTIONS = { temperature: 0, seed: 7, num_predict: 60 };
const log = [];

async function anfrage(messages) {
  const r = await fetch(`${HOST}/api/chat`, { method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ model: MODEL, messages, stream: false, options: OPTIONS }) });
  if (!r.ok) throw new Error(`Ollama: ${r.status} ${await r.text()}`);
  const j = await r.json();
  return { antwort: j.message.content.trim(), token: j.prompt_eval_count };
}

// ── Das ganze „Gedächtnis“ eines Chats ──────────────────────────
const verlauf = [];
async function chat(frage) {
  verlauf.push({ role: 'user', content: frage });         // Frage hinten anhängen
  const { antwort, token } = await anfrage(verlauf);     // ALLES schicken
  verlauf.push({ role: 'assistant', content: antwort }); // Antwort merken
  return { antwort, token };
}
// ────────────────────────────────────────────────────────────────

const zeig = (titel, gesendet, r) => {
  console.log(`\n▸ ${titel}: ${gesendet.length} Nachricht(en), ${r.token} Token gelesen`);
  gesendet.forEach(m => console.log(`    ${m.role.padEnd(9)} ${m.content.replace(/\s+/g, ' ')}`));
  console.log(`  ← ${r.antwort.replace(/\s+/g, ' ')}`);
  log.push({ titel, nachrichten: gesendet.map(m => ({ ...m })), token: r.token, antwort: r.antwort });
};

const F1 = 'Ich heiße Marc und baue gerade eine Tabelle.';
const F2 = 'Wie heiße ich?';
const F3 = 'Und was baue ich gerade?';

let r = await chat(F1); zeig('Runde 1', verlauf.slice(0, 1), r);
const ohne = [{ role: 'user', content: F2 }];
r = await anfrage(ohne); zeig('Runde 2 ohne Verlauf', ohne, r);   // nur die Frage, kein Verlauf
r = await chat(F2); zeig('Runde 2 mit Verlauf', verlauf.slice(0, 3), r);
r = await chat(F3); zeig('Runde 3 mit Verlauf', verlauf.slice(0, 5), r);

writeFileSync(new URL('./kontext.json', import.meta.url), JSON.stringify({ model: MODEL, options: OPTIONS, runden: log }, null, 2));
console.log('\n→ kontext.json geschrieben');
