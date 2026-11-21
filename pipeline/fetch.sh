#!/usr/bin/env bash
# Downloads all open datasets into pipeline/.cache (idempotent). Run: bash pipeline/fetch.sh
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p .cache && cd .cache

get() { # url outfile
  if [ -s "$2" ]; then echo "cached  $2"; else echo "fetch   $2"; curl -fsSL --retry 3 -o "$2.part" "$1" && mv "$2.part" "$2"; fi
}

# 1. JLPT vocab lists (Waller-based, via open-anki-jlpt-decks)
# N2 is the source of the optional "N3+ extra" set: the common N2-list words the N3/N4 tests also use
for n in 5 4 3 2; do get "https://raw.githubusercontent.com/jamsinclair/open-anki-jlpt-decks/main/src/n$n.csv" "vocab-n$n.csv"; done

# 2. Kanji inventory with new JLPT levels
get "https://raw.githubusercontent.com/davidluzgouveia/kanji-data/master/kanji.json" "kanji-data.json"

# 3. JMdict / KANJIDIC2 / KRADFILE (jmdict-simplified latest release)
JREL=$(curl -fsSL https://api.github.com/repos/scriptin/jmdict-simplified/releases/latest)
for name in jmdict-eng-common kanjidic2-en kradfile; do
  url=$(echo "$JREL" | grep -oE "https://[^\"]*/$name-[^\"]*\.json\.zip" | head -1)
  get "$url" "$name.json.zip"
  [ -s "$name.json" ] || { unzip -p "$name.json.zip" > "$name.json"; }
done

# 4. KanjiVG stroke order (main = non-variant)
KREL=$(curl -fsSL https://api.github.com/repos/KanjiVG/kanjivg/releases/latest)
kurl=$(echo "$KREL" | grep -oE 'https://[^"]*kanjivg-[0-9]+-main\.zip' | head -1)
get "$kurl" "kanjivg-main.zip"

# 5. Tatoeba (jpn sentences, eng sentences, jpn-eng links)
T=https://downloads.tatoeba.org/exports/per_language
get "$T/jpn/jpn_sentences.tsv.bz2" "jpn_sentences.tsv.bz2"
get "$T/eng/eng_sentences.tsv.bz2" "eng_sentences.tsv.bz2"
get "$T/jpn/jpn-eng_links.tsv.bz2" "jpn-eng_links.tsv.bz2"
for f in jpn_sentences eng_sentences jpn-eng_links; do [ -s "$f.tsv" ] || bunzip2 -kc "$f.tsv.bz2" > "$f.tsv"; done

# 6. Kanjium pitch accent
get "https://raw.githubusercontent.com/mifunetoshiro/kanjium/master/data/source_files/raw/accents.txt" "accents.txt"

echo "done"; ls -la
