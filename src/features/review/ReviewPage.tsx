import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { CardRow, Track } from '../../db/db';
import { dueCards } from '../../srs/study';
import { endOfStudyDay } from '../../lib/dates';
import { StudySession, SessionSummary, type SessionResult } from './StudySession';
import { Empty, LinkButton, PageTitle, Segmented, Button } from '../../components/ui';

/** Interleave tracks so a review session mixes vocab/kanji/kana instead of blocking them. */
function interleave(cards: CardRow[]): CardRow[] {
  const by = new Map<string, CardRow[]>();
  for (const c of cards) (by.get(c.track) ?? by.set(c.track, []).get(c.track)!).push(c);
  const lists = [...by.values()];
  const out: CardRow[] = [];
  while (lists.some((l) => l.length)) for (const l of lists) { const c = l.shift(); if (c) out.push(c); }
  return out;
}

export function ReviewPage() {
  const [params, setParams] = useSearchParams();
  const track = (params.get('track') ?? 'all') as Track | 'all';
  const [cards, setCards] = useState<CardRow[] | null>(null);
  const [ahead, setAhead] = useState(false);
  const [result, setResult] = useState<SessionResult | null>(null);
  const [limit, setLimit] = useState(100);
  const [key, setKey] = useState(0);
  useEffect(() => {
    setCards(null); setResult(null);
    const tracks: Track[] = track === 'all' ? ['kana', 'vocab', 'kanji', 'grammar'] : [track];
    void dueCards(tracks, ahead ? endOfStudyDay() : Date.now()).then((c) => setCards(interleave(c).slice(0, limit)));
  }, [track, ahead, limit, key]);

  if (result) return (
    <SessionSummary r={result}>
      <Button onClick={() => setKey((k) => k + 1)}>Check for more</Button>
      <LinkButton to="/learn" variant="primary">Learn new items</LinkButton>
      <LinkButton to="/">Today</LinkButton>
    </SessionSummary>
  );

  return (
    <div>
      {(!cards || cards.length === 0) && (
        <PageTitle sub="Due cards first, most overdue first. Learning cards come back within the session." right={
          <Segmented value={track} onChange={(v) => setParams(v === 'all' ? {} : { track: v })} options={[{ value: 'all', label: 'All' }, { value: 'vocab', label: 'Vocab' }, { value: 'kanji', label: 'Kanji' }, { value: 'grammar', label: 'Grammar' }, { value: 'kana', label: 'Kana' }]} />
        }>Reviews</PageTitle>
      )}
      {cards === null && <div className="text-muted">Loading…</div>}
      {cards && cards.length === 0 && (
        <Empty>
          <div className="jp mb-2 text-3xl">全部終わり！</div>
          Nothing due right now.
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {!ahead && <Button onClick={() => setAhead(true)}>Review ahead (due later today)</Button>}
            <LinkButton to="/learn" variant="primary">Learn new items</LinkButton>
          </div>
        </Empty>
      )}
      {cards && cards.length > 0 && (
        <>
          <div className="mb-2 flex justify-end gap-2 text-sm text-muted">
            Session size:
            <Segmented value={limit} onChange={setLimit} options={[{ value: 30, label: '30' }, { value: 100, label: '100' }, { value: 9999, label: 'all' }]} />
          </div>
          <StudySession key={key + track + String(ahead) + limit} initial={cards} title="Reviews" onDone={setResult} />
        </>
      )}
    </div>
  );
}
