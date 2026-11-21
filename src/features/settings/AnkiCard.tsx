import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/db';
import { useData } from '../../data/store';
import { playWord } from '../../lang/tts';
import { Button, Card } from '../../components/ui';
import type { ImportResult } from './anki';

/** Word audio from the user's own (voiced) Anki decks, kept on this device only. */
export function AnkiCard() {
  const vocab = useData((d) => d.vocab);
  const extraVocab = useData((d) => d.extraVocab);
  const stored = useLiveQuery(() => db.media.where('key').startsWith('word:').count(), [], 0);
  const sources = useLiveQuery(async () => {
    const names = new Set<string>();
    await db.media.where('key').startsWith('word:').each((r) => { names.add(r.source); });
    return [...names];
  }, [], [] as string[]);
  const [busy, setBusy] = useState('');
  const [res, setRes] = useState<ImportResult | null>(null);
  const [err, setErr] = useState('');

  const run = async (f: File | undefined) => {
    if (!f) return;
    setErr(''); setRes(null); setBusy('Loading the importer…');
    try {
      const { importAnkiAudio } = await import('./anki');
      const r = await importAnkiAudio(f, [...vocab, ...extraVocab], async (rows) => { await db.media.bulkPut(rows); }, setBusy);
      setRes(r);
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally { setBusy(''); }
  };
  const sample = async () => {
    const keys = await db.media.where('key').startsWith('word:').primaryKeys();
    const k = keys[Math.floor(Math.random() * keys.length)];
    if (!k) return;
    const [w, r] = k.slice(5).split('|');
    void playWord(w, r);
  };

  return (
    <Card title="Word audio from Anki decks">
      <p className="text-sm leading-relaxed text-muted">
        Have an Anki deck with recordings (Kaishi 1.5k, Core 2k/6k, a JLPT deck with audio…)? Import its <b>.apkg</b> file here and every word it has a recording for plays that recording instead of the computer voice.
        The audio stays on this device: it isn’t uploaded or synced, so import the deck on each device you use.
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <label className={`inline-flex cursor-pointer items-center rounded-lg border border-transparent bg-accent px-3.5 py-2 text-sm font-medium text-accent-ink hover:brightness-110 ${busy ? 'pointer-events-none opacity-40' : ''}`}>
          Choose an .apkg file
          <input type="file" accept=".apkg,.colpkg" className="hidden" onChange={(e) => { void run(e.target.files?.[0]); e.target.value = ''; }} />
        </label>
        {stored > 0 && <Button size="sm" onClick={() => void sample()}>▶ Play a random imported word</Button>}
        {stored > 0 && <Button size="sm" variant="ghost" onClick={async () => { if (confirm('Remove all imported word audio from this device?')) await db.media.where('key').startsWith('word:').delete(); }}>Remove imported audio</Button>}
      </div>
      {busy && <p className="mt-2 text-sm">{busy}</p>}
      {err && <p className="mt-2 text-sm text-rose-600">{err}</p>}
      {res && (
        <p className="mt-2 text-sm">
          {res.saved ? '✓ ' : ''}{res.notes.toLocaleString()} notes, {res.withAudio.toLocaleString()} with word audio. <b>{res.saved.toLocaleString()}</b> recordings matched words in the app and were saved.
          {res.withAudio > res.saved && <span className="text-muted"> The rest are words outside the N5–N3 lists, or spellings that didn’t match a word for sure (homophones are skipped rather than guessed).</span>}
        </p>
      )}
      <p className="mt-2 text-xs text-muted">{stored ? `${stored.toLocaleString()} words use imported recordings on this device${sources.length ? ` (from ${sources.join(', ')})` : ''}.` : 'No imported recordings yet.'} Get a deck from ankiweb.net/shared (search “Kaishi” or “Core 2k”), or in Anki use File → Export → Anki Deck Package.</p>
    </Card>
  );
}
