import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link } from 'react-router-dom';

export function cx(...c: (string | false | null | undefined)[]) { return c.filter(Boolean).join(' '); }

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'good';
const VARIANT: Record<Variant, string> = {
  primary: 'bg-accent text-accent-ink hover:brightness-110 border-transparent',
  secondary: 'bg-panel2 text-ink hover:bg-line border-line',
  ghost: 'bg-transparent text-ink hover:bg-panel2 border-transparent',
  danger: 'bg-rose-600 text-white hover:bg-rose-500 border-transparent',
  good: 'bg-emerald-600 text-white hover:bg-emerald-500 border-transparent',
};

export function Button({ variant = 'secondary', size = 'md', className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: 'sm' | 'md' | 'lg' }) {
  const s = size === 'sm' ? 'px-2.5 py-1 text-sm' : size === 'lg' ? 'px-5 py-3 text-base' : 'px-3.5 py-2 text-sm';
  return <button {...p} className={cx('inline-flex items-center justify-center gap-1.5 rounded-lg border font-medium transition disabled:opacity-40 disabled:pointer-events-none', VARIANT[variant], s, className)} />;
}

export function LinkButton({ to, variant = 'secondary', size = 'md', className, children }: { to: string; variant?: Variant; size?: 'sm' | 'md' | 'lg'; className?: string; children: ReactNode }) {
  const s = size === 'sm' ? 'px-2.5 py-1 text-sm' : size === 'lg' ? 'px-5 py-3 text-base' : 'px-3.5 py-2 text-sm';
  return <Link to={to} className={cx('inline-flex items-center justify-center gap-1.5 rounded-lg border font-medium transition', VARIANT[variant], s, className)}>{children}</Link>;
}

export function Card({ className, children, title, right }: { className?: string; children: ReactNode; title?: ReactNode; right?: ReactNode }) {
  return (
    <section className={cx('rounded-xl border border-line bg-panel p-4', className)}>
      {(title || right) && <div className="mb-3 flex items-center justify-between gap-2"><h2 className="text-sm font-semibold tracking-wide text-muted uppercase">{title}</h2>{right}</div>}
      {children}
    </section>
  );
}

export function Progress({ value, max, className, color = 'bg-accent' }: { value: number; max: number; className?: string; color?: string }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return <div className={cx('h-2 w-full overflow-hidden rounded-full bg-panel2', className)}><div className={cx('h-full rounded-full transition-all', color)} style={{ width: `${pct}%` }} /></div>;
}

export function Badge({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cx('inline-flex items-center rounded-md border border-line bg-panel2 px-1.5 py-0.5 text-xs font-medium text-muted', className)}>{children}</span>;
}

export function LevelBadge({ l }: { l: number }) {
  const c = l === 5 ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30' : l === 4 ? 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30' : l === 3 ? 'bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/30' : 'bg-panel2 text-muted border-line';
  return <span className={cx('inline-flex rounded-md border px-1.5 py-0.5 text-xs font-semibold', c)}>{l >= 1 && l <= 5 ? `N${l}` : 'ref'}</span>;
}

/** An optional “N3+ extra” word: N2 in the unofficial lists, but used by real N3 tests. */
export function ExtraBadge() {
  return <span title="Optional extra word: filed under N2 in the unofficial lists, but used by real N3 tests. Not part of your daily minimum." className="inline-flex rounded-md border border-amber-500/30 bg-amber-500/15 px-1.5 py-0.5 text-xs font-semibold text-amber-700 dark:text-amber-300">N3+ extra</span>;
}

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="rounded border border-line bg-panel2 px-1.5 py-0.5 font-mono text-[11px] text-muted">{children}</kbd>;
}

export function Segmented<T extends string | number>({ value, options, onChange, className }: { value: T; options: { value: T; label: ReactNode }[]; onChange: (v: T) => void; className?: string }) {
  return (
    <div className={cx('inline-flex flex-wrap rounded-lg border border-line bg-panel2 p-0.5', className)}>
      {options.map((o) => (
        <button key={String(o.value)} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)} className={cx('rounded-md px-2.5 py-1 text-sm transition', o.value === value ? 'bg-panel text-ink shadow-sm' : 'text-muted hover:text-ink')}>{o.label}</button>
      ))}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="rounded-xl border border-dashed border-line p-8 text-center text-muted">{children}</div>;
}

export function PageTitle({ children, sub, right }: { children: ReactNode; sub?: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div><h1 className="text-2xl font-bold tracking-tight">{children}</h1>{sub && <p className="mt-1 text-sm text-muted">{sub}</p>}</div>
      {right}
    </div>
  );
}
