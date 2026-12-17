# understanding-ai-demos

Demos, echte Messdaten und Skripte zur 12-teiligen YouTube-Serie **„KI verstehen – vom Token zum Agenten“** (+ Bonusfolge 13).
Alle Browser-Demos laufen direkt ohne Build und ohne Server; alle lokalen Modell-Demos laufen gegen [Ollama](https://ollama.com/) (ohne weitere npm-Pakete). Das Projekt der Leitaufgabe ist [RAGLab](https://github.com/krocon/rag-lab).

## Alle Folgen & Demos

| Folge | Thema & Video | Demo / Befehl | Datei / Ergebnis |
|---|---|---|---|
| **1** | [Was passiert, wenn Claude Code eine Aufgabe bekommt?](https://youtu.be/2fvGI05sScQ) | Leitaufgabe in [RAGLab](https://github.com/krocon/rag-lab) | Bilanz in `12-finale/sitzung-001-bilanz.json` |
| **2** | [Token: Wie Text zu Zahlen wird](https://youtu.be/cz_UC1ksyMA) | Tokenizer & Schleife im Browser · `npm install && npm run tokens` | `02-token/tokenizer.html` · `02-token/schleife.html` |
| **3** | [Embeddings: Bedeutung als Koordinaten](https://youtu.be/ZHGXVDUrodk) | 3D-Raum im Browser · `npm run begriffe` (`bge-m3`) · `begriffe:vergleich` · `begriffe:gruppen` | `03-embeddings/raum-3d.html` · `03-embeddings/begriffe.json` |
| **4** | [Attention: Der Trick im Transformer](https://youtu.be/cTajx3xA5Kc) | `npm run attention` · GPT-2 small (PyTorch) | `04-attention/mini-attention.mjs` · `04-attention/gpt2_attention.py` |
| **5** | [Training: Wie Milliarden Zahlen entstehen](https://youtu.be/OUiQnRh75ow) | `npm run training` (Gerade + Mini-Netz) | `05-training/mini-netz.mjs` · `05-training/training.json` |
| **6** | [Temperatur & Halluzination](https://youtu.be/YT8YVBqJmyw) | `npm run wahrscheinlichkeit` (`llama3.2`, 3 Temperaturen) | `06-wahrscheinlichkeit/naechstes-token.mjs` · `wahrscheinlichkeit.json` |
| **7** | [Kontext: 40.000 Token vor dem ersten Wort](https://youtu.be/ftUC7O48YAw) | `npm run kontext` (3 Runden mit & ohne Verlauf, `llama3.2`) | `07-kontext/drei-runden.mjs` · `07-kontext/kontext.json` |
| **8** | [Reasoning: Denkt die KI – oder rechnet sie nur?](https://youtu.be/twWNdQ0ejsc) | `npm run reasoning` (10× ohne vs. 10× mit Thinking, `qwen3:8b`) | `08-reasoning/mit-und-ohne.mjs` · `08-reasoning/reasoning.json` |
| **9** | [RAG: Wissen von außen](https://youtu.be/68QSIwljxbU) | `npm run rag` (mit laufendem [RAGLab](https://github.com/krocon/rag-lab) + Ollama) | `09-rag/rag-lauf.mjs` · `09-rag/rag-001.json` |
| **10** | [Tools & MCP: Wie aus Text eine Handlung wird](https://youtu.be/xN-J0t3LeIE) | `npm run tools` (roh: 4 vs. 999) · `npm run mcp` (JSON-RPC stdio) | `10-tools/eine-runde.mjs` · `10-tools/mcp-lauf.mjs` |
| **11** | [Agenten: Schleife, Schutzringe & Prompt Injection](https://youtu.be/BPfSkQaIBoU) | `npm run agent` (98-Zeilen-Mini-Agent) · `npm run injection` | `11-agent/mini-agent.mjs` · `11-agent/injection-lauf.mjs` |
| **12** | [Finale: Die ganze Sitzung in Zeitlupe](https://youtu.be/uluZryurfxM) | Begriffskarte, 3 Regeln & 14-Aufrufe-Protokoll im Browser | `12-finale/begriffskarte.html` · `12-finale/sitzung-001-bilanz.json` |
| **Bonus 13** | [Bild & Video: Diffusion, Audio & diese Serie](https://youtu.be/N5Q9EmIUDS8) | Interaktive Diffusion-Demo im Browser + echter Whisper-Auszug | `13-bild-video/diffusion.html` · `13-bild-video/whisper-auszug-f01.json` |

*(Hinweis: Folgen 10 bis Bonus 13 gehen schrittweise zwischen 17.12.2026 und 07.01.2027 auf YouTube online.)*

## Starten

- **Browser-Demos:** `index.html` direkt im Browser öffnen – oder `npm start` ausführen und die angezeigte lokale Adresse aufrufen.
- **Lokale CLI-Demos (Node.js ≥ 20 + [Ollama](https://ollama.com/)):**
  ```bash
  npm install                     # nur für Folge 2 (gpt-tokenizer) nötig
  ollama pull llama3.2            # für Folgen 6 & 7
  ollama pull bge-m3              # für Folge 3
  ollama pull qwen3:8b            # für Folgen 8, 10 & 11
  ```
  Die zu den Videos gehörenden echten Ergebnis-JSONs liegen jeweils direkt neben den Skripten, sodass sich alle Zahlen auch ohne Ollama nachsehen lassen.

## Was echt ist und was Schema

- **Echt:** die Token-Zerlegung (`o200k_base` via [gpt-tokenizer](https://github.com/niieani/gpt-tokenizer), MIT, gebündelt in `02-token/vendor/o200k_base.js`), sämtliche CLI-Läufe ab Folge 3 (Embeddings, Attention, Training, Wahrscheinlichkeit, Kontext, Reasoning, RAG, Tool Calling, MCP, Mini-Agent, Prompt Injection), die 14-Aufrufe-Bilanz der Claude-Code-Sitzung (`12-finale/sitzung-001-bilanz.json`) sowie der Whisper-JSON-Auszug aus Folge 1 (`13-bild-video/whisper-auszug-f01.json`). Nichts wird geschönt – die JSONs enthalten exakt das, was die Modelle ausgegeben haben.
- **Schema:** die Wahrscheinlichkeiten in der Token-Schleife (`02-token/schleife.html`), die Punkte im 3D-Raum (`03-embeddings/raum-3d.html`) und die visuelle Schritt-für-Schritt-Diffusion im Browser (`13-bild-video/diffusion.html`). Sie veranschaulichen das jeweilige Prinzip ohne mehrstündiges Modelltraining.
- **Größenordnungen:** Ein Vokabular hat grob 50.000 bis 200.000 Token; ein Embedding hat Hunderte bis Tausende Dimensionen (z. B. 768, 1.024 oder 4.096); echte Diffusionsmodelle arbeiten im über 60× kleineren Latent Space.
