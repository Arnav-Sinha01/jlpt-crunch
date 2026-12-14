# JLPT Crunch: N5 → N3

[![CI](https://github.com/Arnav-Sinha01/jlpt-crunch/actions/workflows/ci.yml/badge.svg)](https://github.com/Arnav-Sinha01/jlpt-crunch/actions/workflows/ci.yml)
[![Live app](https://img.shields.io/badge/live-arnav--sinha01.github.io%2Fjlpt--crunch-b91c1c)](https://arnav-sinha01.github.io/jlpt-crunch/)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6)
[![License: MIT](https://img.shields.io/badge/code-MIT-green)](LICENSE)

An **offline-first study PWA** for the Japanese Language Proficiency Test, covering kana through N3.
Install it from the browser and it works with no network. Progress lives in IndexedDB on the device,
and an optional sync keeps a phone and a PC in step through a private GitHub Gist.

**Try it:** <https://arnav-sinha01.github.io/jlpt-crunch/> (no sign-up; all data stays in your browser)

| Today dashboard | Kanji page |
|---|---|
| ![Today](docs/screenshots/today.png) | ![Kanji detail](docs/screenshots/kanji.png) |
| **Lesson** | **Stats** |
| ![Lesson](docs/screenshots/lesson.png) | ![Stats](docs/screenshots/stats.png) |

## What's inside

| Content | Count | Source |
|---|---:|---|
| Vocabulary (N5 / N4 / N3) | 3,454 (714 / 663 / 2,077) + 500 extra | JLPT lists → JMdict |
| Kanji to study (N5 / N4 / N3) | 612 (79 / 166 / 367), 1,689 stroke-order SVGs | KANJIDIC2, KanjiVG |
| Grammar points | 324, each with 4+ example sentences | written for this app, zod-validated |
| Example sentences | 11,336 | Tatoeba |
| Reading passages / listening items | 85 / 164 | written for this app |

Features include spaced repetition, a step-by-step course, kana/vocab/kanji/grammar drills, conjugation
practice, timed mock tests in the official section format, a mistakes notebook, printable cheat sheets,
global search (`Ctrl+K`), and a game layer (XP, streaks, quests, trophies).

## Engineering highlights

- **Data pipeline (TypeScript + zod).** `pipeline/` downloads the open dictionaries, joins them, and tokenizes sentences with
  kuromoji. It validates every authored lesson against a zod schema and emits compact JSON plus stroke-order SVGs.
  Bad content fails the build instead of reaching the app.
- **Exam-aware FSRS scheduler** (`src/srs/scheduler.ts`). This is the FSRS algorithm (ts-fsrs) with the maximum interval
  capped so every card returns before the exam date. The cap tightens as the exam gets closer.
- **Offline-first storage.** Dexie/IndexedDB holds all state, and a Workbox service worker precaches the app shell and data.
  `navigator.storage.persist()` keeps the browser from evicting progress.
- **Two-device sync with conflict resolution** (`src/sync/`). Pure merge functions apply last-writer-wins per row
  using modification times. Deletions travel as tombstones. Auto-increment rows are matched by content, never by
  local id, and per-device counters are summed. The snapshot is gzipped, base64-encoded and split into ≤800 kB
  parts, because GitHub truncates large gist files.
- **Performance.** Route-level code splitting (React Router `lazy`) gives each page its own chunk, so the largest is
  about 210 kB. Audio is packed into a few files and fetched by byte range on first use.
- **Quality gates in CI.** Every push runs `tsc --strict`, **148 Vitest unit tests** (scheduler, sync merge,
  conjugation, curriculum, audio index, content invariants), a production build, and a **Playwright smoke test**
  that drives the built app in headless Chrome. The smoke test fails on any console error or failed request.
  Pushes to `main` then deploy to GitHub Pages.

## Architecture

```
pipeline/ (Node, tsx)                      src/ (React 18 + TypeScript, Vite)
  fetch.sh       → open datasets             data/store.ts   load + index JSON (zustand)
  build-data.ts  → vocab/kanji/sentences     db/db.ts        Dexie schema (cards, reviews, notes…)
  build-*.ts     → grammar, reading,         srs/            FSRS scheduler + study queue
                   listening (zod-checked)   sync/           merge.ts (pure), gist.ts, engine.ts
  pack-audio.ts  → audio packs + index       features/*      one folder per page (lazy-loaded)
        │                                    game/           XP, quests, trophies
        └──► public/data/*.json ───────────► service worker (Workbox) precache
```

## Run locally

```bash
npm install
npm run dev                 # http://localhost:5173
npm test                    # 148 unit tests
npx tsc -b                  # strict typecheck
npm run build && npm run preview
node tests/e2e/smoke.mjs http://localhost:4173 ./shots   # headless browser smoke test (Edge by default; E2E_CHANNEL=chrome)
```

Rebuilding the data is optional, because the built JSON is committed:

```bash
npm run fetch-data   # download the open datasets into pipeline/.cache
npm run build-data   # rebuild public/data/*.json and stroke-order SVGs (~1 min)
npm run validate     # zod-check every authored lesson
```

## Tech stack

React 18 · TypeScript (strict) · Vite 8 · Tailwind CSS 4 · React Router 6 · zustand · Dexie (IndexedDB) ·
ts-fsrs · Workbox (vite-plugin-pwa) · zod · kuromoji · Vitest · Playwright · GitHub Actions · GitHub Pages

## Data sources and licences

The code is MIT-licensed. The bundled data keeps its original licences:
JLPT word lists by Jonathan Waller (CC BY) via open-anki-jlpt-decks · KANJIDIC2 / JMdict / KRADFILE (EDRDG, CC BY-SA 4.0)
via jmdict-simplified and kanji-data · KanjiVG (CC BY-SA 3.0) · Tatoeba (CC BY 2.0 FR) · Kanjium pitch accent (CC BY-SA 4.0).
Lessons, mnemonics, reading/listening scripts and guides are original. The optional built-in voice packs are generated
locally (`npm run build-audio`) and are not part of this repository; without them the app uses the browser's own
Japanese voice.
