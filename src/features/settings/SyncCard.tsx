import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import qrcode from 'qrcode-generator';
import { connect, deviceId, deviceName, disconnect, setDeviceName, setupLink, syncNow, useSync } from '../../sync/engine';
import { Button, Card, cx } from '../../components/ui';

const TOKEN_URL = 'https://github.com/settings/tokens/new?scopes=gist&description=JLPT%20Crunch%20sync';

export function ago(ts?: number): string {
  if (!ts) return 'never';
  const s = Math.round((Date.now() - ts) / 1000);
  if (s < 45) return 'just now';
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  return new Date(ts).toLocaleDateString();
}

/** Re-render every 30 s so "x min ago" stays true. */
function useTick() {
  const [, set] = useState(0);
  useEffect(() => { const t = setInterval(() => set((x) => x + 1), 30_000); return () => clearInterval(t); }, []);
}

/** Small status line for the sidebar and the phone's More menu. */
export function SyncBadge({ className }: { className?: string }) {
  const { connected, busy, last, error } = useSync();
  useTick();
  return (
    <Link to="/settings#sync" className={cx('flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs', error ? 'text-rose-600' : 'text-muted hover:text-ink', className)} title={error}>
      <span className={cx('inline-block h-2 w-2 rounded-full', !connected ? 'bg-zinc-400' : error ? 'bg-rose-500' : busy ? 'animate-pulse bg-amber-500' : 'bg-emerald-500')} />
      {!connected ? 'Sync is off' : error ? 'Sync problem' : busy ? 'Syncing…' : `Synced ${ago(last)}`}
    </Link>
  );
}

function Qr({ text }: { text: string }) {
  const cells = useMemo(() => {
    const q = qrcode(0, 'M');
    q.addData(text);
    q.make();
    const n = q.getModuleCount();
    const d: string[] = [];
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d.push(`M${c + 2},${r + 2}h1v1h-1z`);
    return { n: n + 4, d: d.join('') };
  }, [text]);
  return (
    <svg viewBox={`0 0 ${cells.n} ${cells.n}`} className="h-56 w-56 rounded-lg bg-white" shapeRendering="crispEdges" role="img" aria-label="Setup QR code">
      <path d={cells.d} fill="#000" />
    </svg>
  );
}

export function SyncCard() {
  const { connected, busy, last, error, info, devices } = useSync();
  const [token, setToken] = useState('');
  const [msg, setMsg] = useState('');
  const [working, setWorking] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const [name, setName] = useState(deviceName());
  useTick();
  const me = deviceId();

  const doConnect = async () => {
    setWorking(true); setMsg('');
    try { await connect(token); setToken(''); setMsg('Connected. This device is now synced.'); } catch (e) { setMsg((e as Error).message); }
    setWorking(false);
  };
  const local = location.hostname === 'localhost' || location.hostname === '127.0.0.1';

  return (
    <Card title="Sync between your PC and phone">
      <div id="sync" className="space-y-3 text-sm">
        {!connected ? (
          <>
            <p className="leading-relaxed text-muted">
              Keeps your progress, notes, mistakes and stats the same on every device, automatically. It syncs when the app opens, when you switch back to it,
              half a minute after you study, and every couple of minutes. The copy is kept in a private (secret) gist on your own GitHub account. It's free, and no
              one else's server is involved.
            </p>
            <ol className="list-decimal space-y-1.5 pl-5 leading-relaxed">
              <li><a className="text-accent underline" href={TOKEN_URL} target="_blank" rel="noreferrer">Create a GitHub token</a>. The "gist" box is already ticked; set the expiry to after your exam, then press Generate and copy the token.</li>
              <li>Paste it here and press Connect.</li>
              <li>On your other device, open this app and do the same with the same token, or scan the QR code this page shows once you're connected.</li>
            </ol>
            <div className="flex flex-wrap gap-2">
              <input value={token} onChange={(e) => setToken(e.target.value)} placeholder="ghp_… or github_pat_…" autoComplete="off" spellCheck={false}
                className="min-w-0 flex-1 rounded-lg border border-line bg-panel2 px-3 py-2 font-mono text-sm" />
              <Button variant="primary" disabled={!token.trim() || working} onClick={doConnect}>{working ? 'Connecting…' : 'Connect'}</Button>
            </div>
          </>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-3">
              <span className={cx('inline-block h-2.5 w-2.5 rounded-full', error ? 'bg-rose-500' : busy ? 'animate-pulse bg-amber-500' : 'bg-emerald-500')} />
              <span className="font-medium">{error ? 'Sync problem' : busy ? 'Syncing…' : `Synced ${ago(last)}`}</span>
              {!error && info && <span className="text-muted">({info})</span>}
              <Button size="sm" disabled={busy} onClick={() => void syncNow('manual')}>Sync now</Button>
            </div>
            {error && <p className="rounded-lg bg-rose-500/10 px-3 py-2 text-rose-700 dark:text-rose-300">{error}</p>}
            <div>
              <div className="mb-1 text-xs font-semibold uppercase text-muted">Devices</div>
              <ul className="space-y-1">
                {Object.entries({ ...devices, [me]: devices[me] ?? { name: deviceName(), at: last ?? 0 } }).map(([id, d]) => (
                  <li key={id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-panel2 px-3 py-1.5">
                    <span>{id === me ? <><b>{name}</b> <span className="text-xs text-muted">(this device)</span></> : d.name}</span>
                    <span className="text-xs text-muted">last saved {ago(d.at)}</span>
                  </li>
                ))}
              </ul>
            </div>
            <label className="flex flex-wrap items-center gap-2">
              <span className="text-muted">Name this device</span>
              <input value={name} onChange={(e) => setName(e.target.value)} onBlur={() => { setDeviceName(name); void syncNow('rename'); }}
                className="w-40 rounded-lg border border-line bg-panel2 px-2 py-1 text-sm" />
            </label>
            <div className="rounded-xl border border-line p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-medium">Add your other device</span>
                <Button size="sm" onClick={() => setShowQr((x) => !x)}>{showQr ? 'Hide' : 'Show QR code'}</Button>
              </div>
              {showQr && (
                <div className="mt-3 flex flex-wrap items-start gap-4">
                  <Qr text={setupLink()} />
                  <div className="min-w-48 flex-1 space-y-2 text-muted">
                    <p>Scan this with your phone's camera. It opens the app already connected to the same sync copy.</p>
                    {local && <p className="text-amber-700 dark:text-amber-400">This page is running on localhost, which your phone can't open. Scan the code from the app's web address, or paste the token on the phone instead.</p>}
                    <p className="text-xs">The code contains your token: don't post it anywhere. If it leaks, delete the token on GitHub and make a new one.</p>
                    <Button size="sm" onClick={() => void navigator.clipboard.writeText(setupLink()).then(() => setMsg('Setup link copied. Open it on the other device.'))}>Copy setup link</Button>
                  </div>
                </div>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="danger" onClick={() => { if (confirm('Stop syncing this device? Your progress stays here; it just stops updating the other devices.')) disconnect(); }}>Disconnect this device</Button>
            </div>
          </>
        )}
        {msg && <p className="text-accent">{msg}</p>}
      </div>
    </Card>
  );
}
