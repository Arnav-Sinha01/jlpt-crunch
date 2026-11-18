import { useEffect, useState, type ReactNode } from 'react';
import { db, exportAll, importAll } from '../../db/db';
import { useSettings, type Settings } from '../../lib/settings';
import { japaneseVoices, speak } from '../../lang/tts';
import { dayKey } from '../../lib/dates';
import { Button, Card, PageTitle, Segmented } from '../../components/ui';
import { quietly } from '../../sync/track';
import { SyncCard } from './SyncCard';
import { AnkiCard } from './AnkiCard';
import { RemindersCard } from './RemindersCard';
import { MotivationCard } from './MotivationCard';

function Row({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line py-3 last:border-0">
      <div className="min-w-48 flex-1"><div className="text-sm font-medium">{label}</div>{hint && <div className="text-xs text-muted">{hint}</div>}</div>
      <div>{children}</div>
    </div>
  );
}

export function SettingsPage() {
  const { s, set } = useSettings();
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const [msg, setMsg] = useState('');
  useEffect(() => { const t = setTimeout(() => setVoices(japaneseVoices()), 300); void navigator.storage?.persisted?.().then(setPersisted); return () => clearTimeout(t); }, []);
  useEffect(() => { if (location.hash === '#sync') document.getElementById('sync')?.scrollIntoView({ block: 'start' }); }, []);
  const inp = (k: keyof Settings, type: 'date' | 'number') => (
    <input type={type} value={String(s[k])} onChange={(e) => set(k, (type === 'number' ? Number(e.target.value) : e.target.value) as never)} className="rounded-lg border border-line bg-panel2 px-2 py-1.5 text-sm" />
  );
  const doExport = async () => {
    const blob = new Blob([await exportAll()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `jlpt-crunch-backup-${dayKey()}.json`;
    a.click();
    setMsg('Backup downloaded.');
  };
  const doImport = (f: File | undefined) => {
    if (!f) return;
    if (!confirm('Importing REPLACES all progress on this device with the backup. If sync is on, anything newer on your other devices is merged back in afterwards. Continue?')) return;
    void f.text().then((t) => quietly(() => importAll(t))).then(() => { setMsg('Imported. Reloading…'); setTimeout(() => location.reload(), 600); }).catch((e) => setMsg(String(e)));
  };
  return (
    <div className="space-y-4">
      <PageTitle>Settings</PageTitle>
      <SyncCard />
      <Card title="Exam plan">
        <Row label="Exam date" hint="JLPT is held on the first Sunday of July and December.">{inp('examDate', 'date')}</Row>
        <Row label="Last day for new items" hint="After this, the plan switches to consolidation: mocks, weak spots, reviews only.">{inp('newCutoff', 'date')}</Row>
        <Row label="Daily study budget (minutes)" hint="Used to warn you when today’s minimum won’t fit and to forecast coverage.">{inp('dailyMinutes', 'number')}</Row>
        <Row label="New-item order" hint="Foundation-first teaches N5 → N4 → N3. Interleave mixes levels by relative frequency.">
          <Segmented value={s.levelFocus} onChange={(v) => set('levelFocus', v)} options={[{ value: 'foundation-first', label: 'Foundation first' }, { value: 'interleave', label: 'Interleave' }]} />
        </Row>
        <Row label="Batch size" hint="New items per lesson.">{inp('batchSize', 'number')}</Row>
        <Row label="Gate new items behind reviews" hint="Time-gate: you must clear due reviews before learning new items.">
          <input type="checkbox" checked={s.gateNewBehindReviews} onChange={(e) => set('gateNewBehindReviews', e.target.checked)} className="h-5 w-5" />
        </Row>
      </Card>
      <Card title="Cards & display">
        <Row label="Type readings on vocab cards" hint="Type the kana reading (romaji converts automatically) before you see the answer. This is checked automatically and trains 漢字読み.">
          <input type="checkbox" checked={s.typeReadings} onChange={(e) => set('typeReadings', e.target.checked)} className="h-5 w-5" />
        </Row>
        <Row label="Furigana (readings over kanji)" hint="Smart (recommended): readings show on words you haven’t learned yet and disappear once a word graduates in your reviews (tap to peek). You get help where you need it, and no crutch on words you’re supposed to know, just like the exam. Review cards always hide the reading of the word being tested.">
          <Segmented value={s.furigana} onChange={(v) => set('furigana', v)} options={[{ value: 'smart', label: 'Smart' }, { value: 'always', label: 'Always' }, { value: 'hover', label: 'Tap to show' }, { value: 'never', label: 'Never' }]} />
        </Row>
        <Row label="Japanese font" hint="Practise with serif (明朝): the printed exam uses a Mincho-style font.">
          <Segmented value={s.jpFont} onChange={(v) => set('jpFont', v)} options={[{ value: 'sans', label: 'ゴシック' }, { value: 'serif', label: '明朝' }, { value: 'hand', label: '手書き風' }]} />
        </Row>
        <Row label="Theme"><Segmented value={s.theme} onChange={(v) => set('theme', v)} options={[{ value: 'system', label: 'System' }, { value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }]} /></Row>
      </Card>
      <Card title="Audio">
        <Row label="Japanese voice" hint={voices.length ? 'Natural/neural voices sound best. In Edge, pick “Microsoft Nanami Online (Natural)”.' : 'No Japanese voice found. Install the Japanese speech pack (Windows Settings → Time & language → Speech), or use Edge/Chrome.'}>
          <select value={s.ttsVoice} onChange={(e) => set('ttsVoice', e.target.value)} className="max-w-64 rounded-lg border border-line bg-panel2 px-2 py-1.5 text-sm">
            <option value="">Auto (best available)</option>
            {voices.map((v) => <option key={v.voiceURI} value={v.voiceURI}>{v.name}</option>)}
          </select>
        </Row>
        <Row label={`Speed ${s.ttsRate.toFixed(2)}×`}><input type="range" min={0.6} max={1.4} step={0.05} value={s.ttsRate} onChange={(e) => set('ttsRate', Number(e.target.value))} /></Row>
        <Row label="Autoplay word audio"><input type="checkbox" checked={s.autoplayAudio} onChange={(e) => set('autoplayAudio', e.target.checked)} className="h-5 w-5" /></Row>
        <Row label="Test"><Button size="sm" onClick={() => speak('来週の土曜日、友達と映画を見に行くつもりです。')}>▶ Play sample sentence</Button></Row>
      </Card>
      <MotivationCard />
      <AnkiCard />
      <RemindersCard />
      <Card title="Data & devices">
        <Row label="Protect data from browser cleanup" hint={persisted ? 'Persistent storage granted ✓' : 'Ask the browser not to evict your progress (strongly recommended on phones).'}>
          <Button size="sm" disabled={!!persisted} onClick={() => navigator.storage?.persist?.().then(setPersisted)}>{persisted ? 'Granted' : 'Request'}</Button>
        </Row>
        <Row label="Backup file" hint="A JSON copy of everything on this device. Sync (above) keeps devices in step automatically; a backup file is an extra safety net.">
          <div className="flex gap-2">
            <Button size="sm" variant="primary" onClick={doExport}>Export</Button>
            <label className="inline-flex cursor-pointer items-center rounded-lg border border-line bg-panel2 px-2.5 py-1 text-sm">Import<input type="file" accept="application/json" className="hidden" onChange={(e) => doImport(e.target.files?.[0])} /></label>
          </div>
        </Row>
        <Row label="Reset all progress" hint="Deletes cards, reviews, sweep results and notes on this device. If sync is on, they come back from the cloud copy: disconnect first to start fresh here only.">
          <Button size="sm" variant="danger" onClick={async () => { if (confirm('Delete ALL progress and notes on this device? Export a backup first!') && confirm('Really delete everything?')) { await db.delete(); location.reload(); } }}>Reset</Button>
        </Row>
        {msg && <p className="pt-2 text-sm text-accent">{msg}</p>}
      </Card>
      <Card title="Credits & licences">
        <p className="text-xs leading-relaxed text-muted">
          JLPT word lists: Jonathan Waller (tanos.co.uk, CC BY) via open-anki-jlpt-decks (MIT). Kanji data: KANJIDIC2 (EDRDG, CC BY-SA 4.0) via kanji-data (MIT) and jmdict-simplified.
          Dictionary: JMdict (EDRDG licence). Stroke order: KanjiVG © Ulrich Apel (CC BY-SA 3.0). Example sentences: Tatoeba (CC BY 2.0 FR). Pitch accent: Kanjium (CC BY-SA 4.0).
          Tokenisation: kuromoji (Apache 2.0) with IPADIC. QR codes: qrcode-generator by Kazuhiko Arase (MIT). Mnemonics, lessons and guides are original to this app.
        </p>
      </Card>
    </div>
  );
}
