// Local-date helpers. A "day" is a YYYY-MM-DD string in the user's local timezone.
// The study day rolls over at 4am, so late-night sessions count toward the previous day.

export const DAY_ROLLOVER_HOUR = 4;
const MS_DAY = 86_400_000;

export function dayKey(d: Date | number = Date.now()): string {
  const t = new Date(typeof d === 'number' ? d : d.getTime());
  t.setHours(t.getHours() - DAY_ROLLOVER_HOUR);
  const y = t.getFullYear(), m = t.getMonth() + 1, day = t.getDate();
  return `${y}-${String(m).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/** Parses YYYY-MM-DD as local midnight. */
export function parseDay(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** Whole calendar days from a to b (b - a). */
export function daysBetween(a: string, b: string): number {
  return Math.round((parseDay(b).getTime() - parseDay(a).getTime()) / MS_DAY);
}

export function addDays(key: string, n: number): string {
  const d = parseDay(key);
  d.setDate(d.getDate() + n);
  return dayKey(new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12));
}

/** End of the study day (next rollover) for a given day key, as ms epoch. */
export function endOfStudyDay(key: string = dayKey()): number {
  const d = parseDay(key);
  d.setDate(d.getDate() + 1);
  d.setHours(DAY_ROLLOVER_HOUR, 0, 0, 0);
  return d.getTime();
}

export function startOfStudyDay(key: string = dayKey()): number {
  const d = parseDay(key);
  d.setHours(DAY_ROLLOVER_HOUR, 0, 0, 0);
  return d.getTime();
}

export function fmtDay(key: string, opts: Intl.DateTimeFormatOptions = { weekday: 'short', month: 'short', day: 'numeric' }): string {
  return parseDay(key).toLocaleDateString(undefined, opts);
}

export function fmtDuration(sec: number): string {
  const h = Math.floor(sec / 3600), m = Math.round((sec % 3600) / 60);
  return h ? `${h}h ${m}m` : `${m}m`;
}
