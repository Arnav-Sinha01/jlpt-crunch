# JLPT Crunch: N5 → N3

[![CI](https://github.com/Arnav-Sinha01/jlpt-crunch/actions/workflows/ci.yml/badge.svg)](https://github.com/Arnav-Sinha01/jlpt-crunch/actions/workflows/ci.yml)
[![Live app](https://img.shields.io/badge/live-arnav--sinha01.github.io%2Fjlpt--crunch-b91c1c)](https://arnav-sinha01.github.io/jlpt-crunch/)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6)
[![License: MIT](https://img.shields.io/badge/code-MIT-green)](LICENSE)

A study app for the Japanese Language Proficiency Test (JLPT), from kana up to N3. It's a PWA, so you can install it
from the browser and it works without a network. Progress lives in IndexedDB on the device,
and an optional sync keeps a phone and a PC in step through a private GitHub Gist.

Try it at <https://arnav-sinha01.github.io/jlpt-crunch/>. There's no sign-up, and everything stays in your browser.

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

There's spaced repetition, a step-by-step course, kana, vocabulary, kanji and grammar drills, conjugation practice,
timed mock tests laid out like the real exam sections, a notebook of your mistakes, printable cheat sheets, search
(`Ctrl+K`), and a game layer with XP, streaks, quests and trophies.

## How it's built

The content comes from a build step in `pipeline/` (TypeScript). It downloads the open dictionaries, joins them, splits
the example sentences into words with kuromoji, and writes compact JSON plus the stroke-order SVGs. Every hand-written
lesson is checked against a zod schema, so a broken lesson fails the build instead of showing up in the app.

Reviews are scheduled with FSRS (ts-fsrs), with one change in `src/srs/scheduler.ts`: the longest allowed interval is
capped so every card comes back at least once before your exam date, and the cap gets tighter as the exam gets closer.

All progress is stored in IndexedDB through Dexie, and a Workbox service worker caches the app and its data, so after
the first visit it works offline. It calls `navigator.storage.persist()` so the browser doesn't clear your progress to
free space.

Sync between two devices (`src/sync/`) goes through a private GitHub Gist. The merge functions are pure and easy to
test: each row keeps the newest edit, deletions are kept as tombstones so they reach the other device, rows with
auto-increment ids are matched by content rather than id, and per-device counters are added up. The snapshot is
gzipped, base64-encoded and split into parts of at most 800 kB, because GitHub cuts off large gist files.

Each page is lazy-loaded with React Router, so the biggest JavaScript chunk is about 210 kB. Audio is packed into a
few files and fetched by byte range the first time it's needed.

On every push, CI runs `tsc --strict`, 148 Vitest tests (scheduler, sync merge, conjugation, curriculum, audio index
and content checks), a production build, and a Playwright smoke test that clicks through the built app in headless
Chrome and fails on any console error or failed request. Pushes to `main` then deploy to GitHub Pages.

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

## Running it locally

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

## Stack

React 18, TypeScript (strict), Vite 8, Tailwind CSS 4, React Router 6, zustand, Dexie (IndexedDB), ts-fsrs, Workbox
(vite-plugin-pwa), zod, kuromoji, Vitest, Playwright, GitHub Actions, GitHub Pages

## Data sources and licences

The code is MIT-licensed. The bundled data keeps its original licences:
JLPT word lists by Jonathan Waller (CC BY) via open-anki-jlpt-decks; KANJIDIC2, JMdict and KRADFILE (EDRDG, CC BY-SA
4.0) via jmdict-simplified and kanji-data; KanjiVG (CC BY-SA 3.0); Tatoeba (CC BY 2.0 FR); Kanjium pitch accent
(CC BY-SA 4.0).
Lessons, mnemonics, reading/listening scripts and guides are original. The optional built-in voice packs are generated
locally (`npm run build-audio`) and are not part of this repository; without them the app uses the browser's own
Japanese voice.
