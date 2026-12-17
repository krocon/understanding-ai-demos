# 10-tools – eine Runde roh & RAGLab-MCP

Demos zu **Folge 10 „Tools & MCP“** ([YouTube](https://youtu.be/xN-J0t3LeIE)).

## 1. Eine Tool-Calling-Runde roh (Ollama, ohne Framework)

```bash
ollama pull qwen3:8b
npm run tools                   # → 10-tools/tools.json
```

Schickt eine Frage und genau ein Werkzeug (`count_files`) direkt an Ollama (`/api/chat`), führt die 3-Zeilen-Funktion im lokalen Ordner `beispiel/` aus (echtes Ergebnis: `4` Dateien) und schickt das Ergebnis in Aufruf 2 zurück. Danach derselbe Aufruf 2 noch einmal mit absichtlich falschem Ergebnis (`999`) – das Modell übernimmt es, weil es nur sieht, was im Kontext steht.

## 2. RAGLab-MCP-Server (`tools/list` + `list_documents`)

```bash
# Voraussetzung: RAGLab (https://github.com/krocon/rag-lab) läuft lokal
#   pnpm db:up && pnpm dev   (einmal: pnpm demo:seed && pnpm build:mcp)
RAGLAB_DIR=/pfad/zu/rag-lab npm run mcp   # → 10-tools/mcp-001.json
```

Spricht direkt über JSON-RPC 2.0 (`stdio`) mit `apps/mcp/dist/main.js`, holt die 5 Werkzeuge und ruft das fünfte (`list_documents`) für „RAGLab Demo“ auf. `tools.json` und `mcp-001.json` enthalten die echten Ergebnisse aus dem Video.
