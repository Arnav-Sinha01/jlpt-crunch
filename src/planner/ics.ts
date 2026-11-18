/**
 * The study plan as a calendar file (.ics): one event per day from today to the exam, each with an alarm, so the
 * phone's own calendar reminds you without the app running or any server. Times are "floating" (no time zone),
 * so they mean the device's local time.
 */
import { addDays, daysBetween } from '../lib/dates';
import { isMockDay, planCalendar, type PlanDates } from './quota';

/** evening: an optional second, short reminder late in the day to finish the daily goal (HH:MM) */
export interface IcsOptions { time: string; minutes: number; url: string; now?: Date; evening?: string }

const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
const compact = (day: string) => day.replace(/-/g, '');
const utcStamp = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');

/** RFC 5545 folding: lines of at most 75 octets, continuation lines start with a space. */
export function fold(line: string): string {
  const enc = new TextEncoder();
  const out: string[] = [];
  let cur = '', bytes = 0;
  for (const ch of line) {
    const n = enc.encode(ch).length;
    if (bytes + n > (out.length ? 74 : 75)) { out.push(cur); cur = ''; bytes = 0; }
    cur += ch; bytes += n;
  }
  out.push(cur);
  return out.join('\r\n ');
}

function event(lines: string[]): string[] { return ['BEGIN:VEVENT', ...lines, 'END:VEVENT']; }
function alarm(trigger: string, text: string): string[] { return ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(text)}`, `TRIGGER:${trigger}`, 'END:VALARM']; }

export function planIcs(d: PlanDates, o: IcsOptions): string {
  const stamp = utcStamp(o.now ?? new Date());
  const [hh, mm] = o.time.split(':').map(Number);
  const start = `T${String(hh).padStart(2, '0')}${String(mm).padStart(2, '0')}00`;
  const out = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//JLPT Crunch//Study plan//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:JLPT study plan'];
  for (const { day, phase } of planCalendar(d)) {
    const uid = `UID:jlpt-crunch-${compact(day)}@study-plan`;
    if (phase === 'exam') {
      out.push(...event([uid, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${compact(day)}`, `DTEND;VALUE=DATE:${compact(addDays(day, 1))}`,
        'SUMMARY:JLPT N3 exam', `DESCRIPTION:${esc('Bring: test voucher (受験票) with photo, photo ID, HB pencils, eraser, a watch. Arrive 30 minutes early. Read the options in every pause before the listening audio. がんばって！')}`,
        ...alarm('-PT3H', 'JLPT tomorrow: pack your voucher, ID, pencils and watch, then sleep early.'), ...alarm('PT7H', 'JLPT today. Eat, arrive early, never leave a blank.')]));
      continue;
    }
    if (phase === 'after') continue;
    const mock = isMockDay(d, day);
    const [summary, text, minutes] = phase === 'taper'
      ? ['JLPT: light review and pack your bag', 'Light review only: due reviews, the N3 cheat sheet, the exam strategy guide. Pack the voucher, ID, pencils and watch. Sleep early.', 45]
      : mock
        ? ['JLPT: full N3 mock test (2 h 20 min)', 'Reviews first, then one full timed N3 mock test, then go through its mistakes and your weakest section.', Math.max(180, o.minutes)]
        : ['JLPT study: reviews, new items, reading and listening', `Work down the Today page: reviews first, new items up to the minimum, 2 reading passages and 6 listening questions, then a look at your mistakes. ${daysBetween(day, d.examDay)} days to the exam.`, o.minutes];
    out.push(...event([uid, `DTSTAMP:${stamp}`, `DTSTART:${compact(day)}${start}`, `DURATION:PT${Math.round(minutes)}M`,
      `SUMMARY:${esc(summary)}`, `DESCRIPTION:${esc(`${text}\n${o.url}`)}`, `URL:${o.url}`, ...alarm('-PT0M', summary)]));
    if (o.evening && phase !== 'taper') {
      const [eh, em] = o.evening.split(':').map(Number);
      const check = 'JLPT: is today’s goal ring full?';
      out.push(...event([`UID:jlpt-crunch-${compact(day)}-evening@study-plan`, `DTSTAMP:${stamp}`, `DTSTART:${compact(day)}T${String(eh).padStart(2, '0')}${String(em).padStart(2, '0')}00`, 'DURATION:PT15M',
        `SUMMARY:${esc(check)}`, `DESCRIPTION:${esc(`Open the app and look at today’s goal. Not full yet? Finish the reviews first, then whatever is left, so your streak and the plan stay on track.\n${o.url}`)}`, `URL:${o.url}`, ...alarm('-PT0M', check)]));
    }
  }
  out.push('END:VCALENDAR');
  return out.map(fold).join('\r\n') + '\r\n';
}
