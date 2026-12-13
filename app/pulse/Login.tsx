'use client';
import { useState } from 'react';
import Link from 'next/link';
import Logo from '@/components/Logo';

export default function Login() {
  const [pw, setPw] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr(null);
    try {
      const r = await fetch('/api/pulse/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ password: pw }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d?.error?.message || 'Could not sign in.');
      window.location.reload();
    } catch (e) { setErr(e instanceof TypeError ? 'You seem to be offline.' : (e as Error).message); setBusy(false); }
  }
  return (
    <main className="narrow" style={{ paddingTop: 30 }}>
      <header className="topbar"><Logo sub="Consumer Pulse" /></header>
      <div className="card" style={{ marginTop: 30, background: '#eef3ee' }}>
        <h2 style={{ fontSize: '1.1rem' }}>Just looking around?</h2>
        <p className="small" style={{ margin: '0 0 10px' }}>The Pulse demo shows the full dashboard with labelled demo data. No password needed.</p>
        <Link className="btn" href="/pulse/demo">Open the Pulse demo</Link>
      </div>
      <div className="card" style={{ marginTop: 16 }}>
        <h1 style={{ fontSize: '1.6rem' }}>Brand workspace</h1>
        <p className="muted small">For the GOAT team and their growth partner only. Real shopper answers, exports and study controls are behind this password.</p>
        <form onSubmit={submit}>
          <label htmlFor="pw" className="small">Password</label>
          <input id="pw" type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} style={{ margin: '6px 0 12px' }} />
          {err && <div className="notice err" role="alert" style={{ marginBottom: 12 }}>{err}</div>}
          <button className="btn block" disabled={busy || !pw}>{busy ? <span className="spinner" aria-label="Signing in" /> : 'Sign in'}</button>
        </form>
      </div>
    </main>
  );
}
