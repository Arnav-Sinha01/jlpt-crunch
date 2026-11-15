# JLPT Crunch: N5 → N3

A local-first study app (PWA) for the JLPT, covering kana through N3 with equal depth at every level.
All progress stays in your browser (IndexedDB). Export/import in Settings moves it between devices.

## Run it
```bash
npm install
npm run dev        # http://localhost:5173 (and http://<your-PC-IP>:5173 for your phone on the same Wi-Fi)
# or a production build:
npm run build && npm run preview   # http://localhost:4173
```

## Rebuild the data (optional, already built into public/data)
```bash
npm run fetch-data   # downloads the open datasets into pipeline/.cache
npm run build-data   # builds public/data/*.json + stroke-order SVGs (~1 min)
```

## Tests
```bash
npm test                                   # unit tests (quota engine, scheduler, Japanese helpers)
node tests/e2e/smoke.mjs http://localhost:4173 ./shots [mobile]   # browser smoke test (uses installed Edge)
```

## Data sources & licences
JLPT lists: Jonathan Waller (CC BY) via open-anki-jlpt-decks · KANJIDIC2 / JMdict / KRADFILE (EDRDG, CC BY-SA 4.0) via
jmdict-simplified and kanji-data · KanjiVG (CC BY-SA 3.0) · Tatoeba (CC BY 2.0 FR) · Kanjium pitch accent (CC BY-SA 4.0).
Lessons, mnemonics and guides are original.
