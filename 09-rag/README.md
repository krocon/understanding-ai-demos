# 09-rag – Wissen von außen (RAGLab)

Demo zu **Folge 9 „RAG“** ([YouTube](https://youtu.be/68QSIwljxbU)).

```bash
# Voraussetzung: RAGLab (https://github.com/krocon/rag-lab) läuft lokal:
#   pnpm db:up && pnpm dev   (und einmal: pnpm demo:seed)
npm run rag                     # → 09-rag/rag-001.json
```

Fragt dasselbe lokale Chat-Modell einmal **ohne Wissensbasis** direkt über Ollama und einmal **mit RAG** über die RAGLab-REST-API (`RAGLab Demo`), protokolliert die gefundenen Chunks, Ähnlichkeitswerte, den gebauten System-Prompt sowie eine echte „falsch gefunden“-Fehlfrage. `rag-001.json` enthält das echte Ergebnis aus dem Video.
