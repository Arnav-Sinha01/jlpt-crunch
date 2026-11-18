import { useState } from 'react';
import { useSettings } from '../../lib/settings';
import { planDates } from '../../srs/study';
import { planIcs } from '../../planner/ics';
import { Button, Card } from '../../components/ui';

const TIME_KEY = 'jlpt-reminder-time';
const EVENING_KEY = 'jlpt-reminder-evening';

/** Daily reminders through the phone's own calendar: a .ics file with one event + alarm per day until the exam. */
export function RemindersCard() {
  const minutes = useSettings((s) => s.s.dailyMinutes);
  const exam = useSettings((s) => s.s.examDate);
  const [time, setTime] = useState(() => { try { return localStorage.getItem(TIME_KEY) || '19:00'; } catch { return '19:00'; } });
  const [done, setDone] = useState(false);
  const save = (t: string) => { setTime(t); try { localStorage.setItem(TIME_KEY, t); } catch { /* ignore */ } };
  // '' = off; on by default: a late-day nudge is what saves a streak
  const [evening, setEvening] = useState(() => { try { return localStorage.getItem(EVENING_KEY) ?? '21:30'; } catch { return '21:30'; } });
  const saveEvening = (t: string) => { setEvening(t); try { localStorage.setItem(EVENING_KEY, t); } catch { /* ignore */ } };
  const download = () => {
    const ics = planIcs(planDates(), { time, minutes: Math.min(minutes, 300), url: new URL(import.meta.env.BASE_URL, location.origin).href, evening: evening || undefined });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
    a.download = 'jlpt-study-plan.ics';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    setDone(true);
  };
  return (
    <Card title="Daily reminders">
      <p className="text-sm leading-relaxed text-muted">
        A calendar file with one study session a day until the exam ({exam}), each with an alarm: normal study days, full mock tests in the last days, a light day before, and the exam itself.
        Your calendar does the reminding, so it works even when the app is closed.
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <label className="text-sm">Remind me at <input type="time" value={time} onChange={(e) => save(e.target.value || '19:00')} className="ml-1 rounded-lg border border-line bg-panel2 px-2 py-1 text-sm" /></label>
        <Button variant="primary" size="sm" onClick={download}>Download calendar file (.ics)</Button>
      </div>
      <label className="mt-2 flex flex-wrap items-center gap-2 text-sm">
        <input type="checkbox" checked={!!evening} onChange={(e) => saveEvening(e.target.checked ? '21:30' : '')} className="h-4 w-4" />
        Evening check: a short second reminder to finish today’s goal
        {evening && <input type="time" value={evening} onChange={(e) => saveEvening(e.target.value || '21:30')} className="rounded-lg border border-line bg-panel2 px-2 py-1 text-sm" aria-label="Evening check time" />}
      </label>
      {done && <p className="mt-2 text-sm text-emerald-700 dark:text-emerald-300">Downloaded jlpt-study-plan.ics. Now add it to your calendar:</p>}
      <ul className="mt-2 list-disc space-y-1 pl-5 text-xs leading-relaxed text-muted">
        <li><b>Android (Google Calendar):</b> on the PC, open calendar.google.com → ⚙ Settings → Import &amp; export → Import, pick the file and your calendar. It appears on the phone by itself. Google uses the calendar’s own default notification for imported events, so set that to “at time of event” if you want the alarm on time.</li>
        <li><b>Samsung Calendar and most other phone calendars:</b> just open the downloaded file and confirm.</li>
        <li><b>PC:</b> open the file with Outlook or the Windows Calendar app.</li>
        <li>Changed your exam date or study time? Download it again. The events keep the same IDs, so calendars that support it update them instead of adding copies.</li>
      </ul>
    </Card>
  );
}
