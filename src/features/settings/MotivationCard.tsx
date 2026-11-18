import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useSettings, type Settings } from '../../lib/settings';
import { sfx, buzz } from '../../game/sfx';
import { confetti } from '../../game/confetti';
import { Button, Card } from '../../components/ui';

function Toggle({ k, label, hint, disabled }: { k: keyof Settings; label: string; hint: ReactNode; disabled?: boolean }) {
  const { s, set } = useSettings();
  return (
    <label className={'flex items-start justify-between gap-3 border-b border-line py-3 last:border-0' + (disabled ? ' opacity-50' : '')}>
      <span className="min-w-48 flex-1"><span className="block text-sm font-medium">{label}</span><span className="block text-xs text-muted">{hint}</span></span>
      <input type="checkbox" disabled={disabled} checked={s[k] !== false} onChange={(e) => set(k, e.target.checked as never)} className="mt-0.5 h-5 w-5" />
    </label>
  );
}

/** XP, quests and the effects that go with them. */
export function MotivationCard() {
  const on = useSettings((s) => s.s.game !== false);
  return (
    <Card title="Motivation: XP, quests, sounds">
      <Toggle k="game" label="XP, levels, daily goal, quests and trophies" hint={<>Every answer earns XP; a ring shows how much of today’s plan is done; three daily quests and <Link to="/trophies" className="text-accent hover:underline">trophies</Link> to chase. Synced between your devices.</>} />
      <Toggle k="gameSound" disabled={!on} label="Sounds" hint="A short chime on every right answer that climbs higher as your combo grows, a soft note on a wrong one, and fanfares for goals and level-ups. This device only." />
      <Toggle k="gameVibrate" disabled={!on} label="Vibration (phones)" hint="A short buzz for combo milestones, quests, goals and chests. This device only." />
      <Toggle k="gameFx" disabled={!on} label="Confetti" hint="For daily goals, all quests done, big chests and new ranks. Never shown if your system asks for reduced motion. This device only." />
      <div className="pt-3"><Button size="sm" disabled={!on} onClick={() => { [1, 4, 8].forEach((c, i) => setTimeout(() => sfx.correct(c), i * 220)); setTimeout(() => sfx.goal(), 800); buzz([30, 40, 30]); setTimeout(() => confetti(), 800); }}>▶ Try the effects</Button></div>
    </Card>
  );
}
