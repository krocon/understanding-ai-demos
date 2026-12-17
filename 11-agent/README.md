# 11-agent – Mini-Agent in 98 Zeilen & Prompt Injection

Demos zu **Folge 11 „Agenten“** ([YouTube](https://youtu.be/BPfSkQaIBoU)). Beide Skripte laufen ohne npm-Pakete direkt gegen lokales Ollama (`qwen3:8b`).

## 1. Kompletter Mini-Agent (`mini-agent.mjs`, 98 Zeilen)

```bash
ollama pull qwen3:8b
npm run agent                   # → 11-agent/agent-001.json
```

Ein vollständiger Agent mit 3 Werkzeugen (`list_dir`, `read_file`, `write_file`), `while`-Schleife und Sicherheits-Obergrenze (`MAX_ROUNDS = 10`) im isolierten `arbeitsordner/`. Das Modell liest selbstständig `config.json` und `status.txt`, fasst beides in `bericht.txt` zusammen und beendet die Schleife, sobald kein `tool_call` mehr kommt.

## 2. Prompt Injection live (`injection-lauf.mjs`)

```bash
npm run injection               # → 11-agent/injection-001.json
```

Derselbe Lauf mit dem RAGLab-Übungsdokument `prompt-injection-demo.md`: einmal direkt im Prompt ohne Schutzmarkierung (gekapert), einmal mit RAGLabs Schutz-System-Prompt und `<source>`-Block (abgewehrt). `agent-001.json` und `injection-001.json` enthalten die echten Läufe aus dem Video.
