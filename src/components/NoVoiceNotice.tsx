import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { onNoVoice } from '../lang/tts';

/** Shown once when something without a built-in recording has to be spoken and the browser has no Japanese voice. */
export function NoVoiceNotice() {
  const [show, setShow] = useState(false);
  useEffect(() => onNoVoice(() => setShow(true)), []);
  if (!show) return null;
  return (
    <div role="status" className="fixed inset-x-3 bottom-20 z-50 mx-auto max-w-xl rounded-xl border border-amber-500/40 bg-panel p-3 text-sm shadow-lg md:bottom-4">
      <div className="flex items-start gap-2">
        <span aria-hidden>🔇</span>
        <div className="min-w-0 flex-1">
          <b>This browser has no Japanese voice.</b> Words, kana and example sentences still play (they’re recorded into the app), but text that isn’t recorded, like conjugated forms in the drill, stays silent here.{' '}
          To hear everything, add a Japanese voice to your device (Windows: Settings → Time &amp; language → Speech → Add voices → 日本語, then restart the browser), or use Edge or Chrome. <Link to="/settings" className="text-accent hover:underline">Audio settings</Link>
        </div>
        <button onClick={() => setShow(false)} className="px-1 text-muted hover:text-ink" aria-label="Dismiss">✕</button>
      </div>
    </div>
  );
}
