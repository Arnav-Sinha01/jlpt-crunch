import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useData } from '../../data/store';
import type { Level } from '../../data/types';
import { Button, Card, PageTitle, Segmented, cx } from '../../components/ui';
import { useSettings } from '../../lib/settings';
import type { FuriMode } from '../../lib/known';
import { Marked, TierBadge } from '../grammar/GrammarViews';
import { SHEETS, SHEET_FORMAT_HEAD, type CBlock } from './sheets';

const LEVEL_KEY = 'jlpt-cheatsheet-level';
const hasJp = (s: string) => /[぀-ヿ一-鿿々〜]/.test(s);

function Cell({ s, furi }: { s: string; furi: FuriMode }) {
  return hasJp(s) ? <Marked text={s} furi={furi} /> : <>{s}</>;
}

export function CheatSheetPage() {
  const { l: lp } = useParams();
  const nav = useNavigate();
  const stored = (() => { try { return Number(localStorage.getItem(LEVEL_KEY)); } catch { return 0; } })();
  const l = ([3, 4, 5].includes(Number(lp)) ? Number(lp) : [3, 4, 5].includes(stored) ? stored : 3) as Level;
  const pick = (x: Level) => { try { localStorage.setItem(LEVEL_KEY, String(x)); } catch { /* ignore */ } nav(`/cheatsheets/${x}`, { replace: true }); };
  const mine = useSettings((s) => s.s.furigana);
  const [furi, setFuri] = useState<FuriMode>(mine === 'never' ? 'never' : mine);
  const sheet = SHEETS[l];

  return (
    <div className="mx-auto max-w-5xl space-y-4 print:max-w-none print:space-y-2">
      <PageTitle sub={<span className="print:hidden">{sheet.sub} One page per level, made to print (or save as PDF) and skim before a mock test or on exam morning.</span>}>
        早見表 Cheat sheet <span className="text-accent">{sheet.title}</span>
      </PageTitle>
      <div className="flex flex-wrap items-center gap-2 print:hidden">
        <Segmented value={l} onChange={pick} options={[{ value: 5, label: 'N5' }, { value: 4, label: 'N4' }, { value: 3, label: 'N3' }]} />
        <Segmented value={furi} onChange={setFuri} options={[{ value: 'always', label: 'Readings' }, { value: 'smart', label: 'Smart' }, { value: 'never', label: 'None' }]} />
        <span className="flex-1" />
        <Button onClick={() => window.print()}>🖨 Print / save as PDF</Button>
      </div>

      <Card className="print-avoid" title="The test">
        <div className="-mx-1 overflow-x-auto px-1">
          <table className="w-full text-sm">
            <thead><tr className="text-left text-muted">{SHEET_FORMAT_HEAD.map((h) => <th key={h} className="py-1 pr-3 font-normal">{h}</th>)}</tr></thead>
            <tbody>
              {sheet.format.map((r) => (
                <tr key={r[0]} className="border-t border-line">
                  <td className="jp whitespace-nowrap py-1 pr-3 font-medium">{r[0]}</td>
                  <td className="whitespace-nowrap py-1 pr-3">{r[1]}</td>
                  <td className="py-1 pr-3">{r[2]}</td>
                  <td className="py-1 text-muted">{r[3]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-sm font-medium">{sheet.pass}</p>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2 print:block print:columns-2 print:gap-4">
        {sheet.blocks.map((b, i) => <Block key={i} b={b} l={l} furi={furi} />)}
      </div>
      <p className="text-xs text-muted print:hidden">Want the full explanation of something? Every grammar point links to its lesson; the <Link to="/anatomy" className="text-accent hover:underline">How sentences work</Link> course covers the conjugation tables step by step.</p>
    </div>
  );
}

function Block({ b, l, furi }: { b: CBlock; l: Level; furi: FuriMode }) {
  if (b.k === 'grammar') return <GrammarBlock b={b} l={l} furi={furi} />;
  const span = b.k === 'table' && b.wide;
  return (
    <Card title={b.title} className={cx('print-avoid print:mb-3', span && 'lg:col-span-2 print:[column-span:all]')}>
      {b.k === 'table' ? (
        <>
          <div className="-mx-1 overflow-x-auto px-1">
            <table className="w-full border-collapse text-sm">
              <thead><tr className="text-left text-xs text-muted">{b.head.map((h, i) => <th key={i} className="border-b border-line py-1 pr-2 font-normal"><Cell s={h} furi={furi} /></th>)}</tr></thead>
              <tbody>
                {b.rows.map((r, ri) => (
                  <tr key={ri} className="border-b border-line/60 align-top">
                    {r.map((c, ci) => <td key={ci} className={cx('py-1 pr-2 leading-[1.9]', ci === 0 && 'font-semibold', hasJp(c) && 'jp')}><Cell s={c} furi={furi} /></td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {b.note && <p className="mt-2 text-xs leading-relaxed text-muted"><Cell s={b.note} furi={furi} /></p>}
        </>
      ) : (
        <ul className="list-disc space-y-1.5 pl-5 text-sm leading-[1.9]">{b.items.map((t, i) => <li key={i}><Cell s={t} furi={furi} /></li>)}</ul>
      )}
    </Card>
  );
}

function GrammarBlock({ b, l, furi }: { b: Extract<CBlock, { k: 'grammar' }>; l: Level; furi: FuriMode }) {
  const grammar = useData((d) => d.grammar);
  const pts = useMemo(() => grammar.filter((g) => g.l === l && (b.tiers as string[]).includes(g.tier)).sort((a, c) => (a.tier === c.tier ? a.rank - c.rank : a.tier < c.tier ? -1 : 1)), [grammar, l, b.tiers]);
  return (
    <Card title={`${b.title} (${pts.length})`} className="lg:col-span-2 print:mb-3 print:[column-span:all]">
      {b.note && <p className="mb-2 text-xs text-muted">{b.note}</p>}
      {!grammar.length && <p className="text-sm text-muted">Loading…</p>}
      <div className="grid gap-x-6 sm:grid-cols-2 print:grid-cols-2">
        {pts.map((g) => (
          <Link key={g.id} to={`/grammar/${encodeURIComponent(g.id)}`} className="print-avoid flex items-baseline gap-2 border-b border-line/60 py-1 hover:bg-panel2">
            {b.tiers.length > 1 && <span className="shrink-0 print:hidden"><TierBadge t={g.tier} /></span>}
            <span className="min-w-0 flex-1 text-sm leading-[1.9]"><Marked text={g.p} furi={furi} className="font-semibold" /> <span className="text-muted">{g.m}</span></span>
          </Link>
        ))}
      </div>
    </Card>
  );
}
