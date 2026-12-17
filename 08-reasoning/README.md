# 08-reasoning – mit und ohne Nachdenken

Demo zu **Folge 8 „Reasoning“** ([YouTube](https://youtu.be/twWNdQ0ejsc)).

```bash
ollama pull qwen3:8b            # lokales Modell mit Thinking-Schalter
npm run reasoning               # 3 Aufgaben × 2 Varianten × 10 Läufe → 08-reasoning/reasoning.json
```

Dieselbe Textaufgabe („… Antworte nur mit der Zahl.“) geht je 10-mal ohne (`think: false`) und mit (`think: true`) Nachdenken an dasselbe lokale Modell. `reasoning.json` enthält den echten Lauf aus dem Video (jede Antwort, Token-Zahlen und Denk-Notizen – nichts geschönt).
