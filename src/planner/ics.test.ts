import { describe, expect, it } from 'vitest';
import { fold, planIcs } from './ics';

const d = { today: '2026-11-16', examDay: '2026-12-06', newCutoff: '2026-12-03' };
const ics = planIcs(d, { time: '19:30', minutes: 240, url: 'https://example.pages.dev/', now: new Date('2026-11-16T05:00:00Z') });
const events = ics.split('BEGIN:VEVENT').slice(1);
const unfold = (s: string) => s.replace(/\r\n /g, '');

describe('study plan calendar (.ics)', () => {
  it('one event per day from today to the exam', () => {
    expect(events).toHaveLength(21);
    expect(ics.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true);
    expect(ics.trimEnd().endsWith('END:VCALENDAR')).toBe(true);
  });
  it('daily study at the chosen local time, with an alarm', () => {
    expect(events[0]).toContain('DTSTART:20261116T193000');
    expect(events[0]).toContain('DURATION:PT240M');
    expect(events[0]).toContain('TRIGGER:-PT0M');
    expect(unfold(events[0])).toContain('SUMMARY:JLPT study: reviews\\, new items\\, reading and listening');
  });
  it('full mocks from 1 to 4 Dec, light day on the 5th, all-day exam with two alarms', () => {
    const summary = (day: string) => unfold(events.find((e) => e.includes(`jlpt-crunch-${day}@`))!).match(/SUMMARY:(.*)/)![1];
    expect(summary('20261130')).toMatch(/^JLPT study/);
    for (const day of ['20261201', '20261202', '20261203', '20261204']) expect(summary(day)).toMatch(/full N3 mock/);
    expect(summary('20261205')).toMatch(/light review/);
    const exam = events.at(-1)!;
    expect(exam).toContain('DTSTART;VALUE=DATE:20261206');
    expect(exam.match(/BEGIN:VALARM/g)).toHaveLength(2);
  });
  it('lines are CRLF and at most 75 octets', () => {
    const enc = new TextEncoder();
    for (const line of ics.split('\r\n')) expect(enc.encode(line).length).toBeLessThanOrEqual(75);
    expect(ics.replace(/\r\n/g, '')).not.toContain('\n');
  });
  it('folding keeps multi-byte characters whole', () => {
    const long = 'DESCRIPTION:' + '受験票'.repeat(40);
    const f = fold(long);
    expect(f.replace(/\r\n /g, '')).toBe(long);
    for (const line of f.split('\r\n')) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
  });
  it('adds a short evening goal check on study days when asked', () => {
    const withEvening = planIcs(d, { time: '19:30', minutes: 240, url: 'https://example.pages.dev/', now: new Date('2026-11-16T05:00:00Z'), evening: '21:45' });
    const evening = withEvening.split('BEGIN:VEVENT').slice(1).filter((e) => e.includes('-evening@study-plan'));
    expect(evening).toHaveLength(19); // every study day; not the eve (rest) or the exam day
    expect(evening[0]).toContain('DTSTART:20261116T214500');
    expect(evening[0]).toContain('DURATION:PT15M');
    expect(withEvening).not.toContain('20261205-evening');
  });
});
