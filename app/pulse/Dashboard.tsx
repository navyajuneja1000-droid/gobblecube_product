'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import Logo from '@/components/Logo';

type Arm = {
  started: number; exposures: number; completions: number;
  goat: { count: number; p: number | null; lo: number | null; hi: number | null };
  none: { count: number; share: number | null };
  valueDist: { v: number; label: string; count: number }[]; valueMean: number | null; valueLow: number | null;
  clarity: { correct: number; answered: number; share: number | null };
  barriers: { id: string; label: string; count: number }[]; barrierBase: number;
  goatReasons: { id: string; label: string; count: number }[]; goatPickers: number; medianTimeS: number | null;
};
type Rate = { count: number; n: number; p: number | null; lo: number | null; hi: number | null };
type Diff = { d: number; lo: number; hi: number } | null;
type Pair = { A: Rate; B: Rate; diff: Diff };
type Pack = {
  total: Pair; large: Pair; smallB: Rate; newcomers: Pair & { smallB: Rate };
  factors: { A: { id: string; label: string; count: number }[]; B: { id: string; label: string; count: number }[]; small: { id: string; label: string; count: number }[]; nA: number; nB: number; nSmall: number };
  fallback: { id: string; label: string; count: number }[]; fallbackBase: number; selfReport: string;
  verdict: string; meaning: string; next: string; caveat: string; economics: string; confidence: string;
};
type NextTest = { key: string; title: string; meaning: string; confidence: string; signal: string; evidence: string; share: number | null; base: number; level: string; test: string; owner: string; status: string; note: string | null; caveat?: string };
type Data = {
  pack: Pack | null;
  study: { id: string; short: string; kind: string | null; smallPack: { packMl: number; sp: number; mrp: number } | null; name: string; hypothesis: string; variable: string; businessQuestion: string; assignmentLink: string; measures: string; limitations: string; decision: string; prices: number[]; arms: { id: string; label: string; goatTitle: string; note: string | null }[]; status: string; category: string; goatPrice: number; goatPack: number };
  mode: 'live' | 'demo';
  totals: { started: number; exposures: number; completions: number; declined: number; dropOff: number };
  arms: { A: Arm; B: Arm };
  diff: { d: number; lo: number; hi: number } | null;
  readout: string; minPerArm: number;
  picks: { id: string; brand: string; title: string; sp: number; packMl: number; A: number; B: number }[];
  themes: { withText: number; themes: { key: string; label: string; count: number; quotes: { arm: string; text: string }[] }[] };
  nextTests: NextTest[];
  decode: { opens: number; qrOpens: number; questions: number; unanswered: number; safety: number; byEntry: { id: string; question: string; asked: number; helpful: number; unhelpful: number }[]; unansweredRecent: string[] };
  recent: { id: string; arm: string; choice: string; choseGoat: boolean; barriers: string[]; reasons: string[]; value: number | null; clarity: boolean | null; feedback: string | null; at: string }[];
};

const pct = (x: number | null | undefined, d = 0) => (x == null ? '–' : `${(x * 100).toFixed(d)}%`);
const COLORS = { A: '#2f5a45', B: '#b7791f' };

function CIBar({ arm, a, max }: { arm: 'A' | 'B'; a: Arm['goat']; max: number }) {
  if (a.p == null) return <div className="small muted">No responses</div>;
  const x = (v: number) => `${(v / max) * 100}%`;
  return (
    <div className="ci" aria-label={`Version ${arm}: ${pct(a.p)} with 95% range ${pct(a.lo)} to ${pct(a.hi)}`}>
      <div className="track" />
      <div className="range" style={{ left: x(a.lo as number), width: `calc(${x((a.hi as number) - (a.lo as number))})`, background: COLORS[arm] }} />
      <div className="dot" style={{ left: x(a.p), background: COLORS[arm] }} />
    </div>
  );
}

function Bars({ rows, base, arm }: { rows: { label: string; count: number }[]; base: number; arm: 'A' | 'B' }) {
  return (
    <div style={{ display: 'grid', gap: 6 }}>
      {rows.map((r) => (
        <div key={r.label}>
          <div className="small" style={{ display: 'flex', justifyContent: 'space-between' }}><span>{r.label}</span><span className="muted">{r.count}{base ? ` · ${pct(r.count / base)}` : ''}</span></div>
          <div className={`bar${arm === 'B' ? ' b' : ''}`}><span style={{ width: base ? `${(r.count / base) * 100}%` : 0 }} /></div>
        </div>
      ))}
    </div>
  );
}

const fmtRate = (r: Rate) => (r.p == null ? '–' : `${pct(r.p)}`);
const fmtDiff = (d: Diff) => (d ? `${d.d >= 0 ? '+' : ''}${(d.d * 100).toFixed(1)} pts (95% range ${(d.lo * 100).toFixed(1)} to ${(d.hi * 100).toFixed(1)})` : '–');

function PackSection({ pk, small }: { pk: Pack; small: { packMl: number; sp: number } | null }) {
  const rows: [string, Rate | null, Rate | null, Diff | null][] = [
    ['Picked any GOAT pack (main result)', pk.total.A, pk.total.B, pk.total.diff],
    ['Picked the GOAT 250 ml', pk.large.A, pk.large.B, pk.large.diff],
    [`Picked the GOAT ${small?.packMl ?? 100} ml`, null, pk.smallB, null],
    ["Haven't used GOAT: picked any GOAT pack", pk.newcomers.A, pk.newcomers.B, pk.newcomers.diff],
    ["Haven't used GOAT: picked the 100 ml", null, pk.newcomers.smallB, null],
  ];
  return (
    <section className="card" style={{ marginBottom: 16 }}>
      <div className="eyebrow">Pack-size result</div>
      <h2>Does the {small?.packMl ?? 100} ml add GOAT buyers, or move them?</h2>
      <p className="small muted">Observed choices on the simulated shelf. The gap is B minus A with a 95% range (Newcombe). &ldquo;Haven&apos;t used GOAT&rdquo; means shoppers who said they had only heard of it or were new to it.</p>
      <div className="scroll-x"><table className="table" style={{ marginTop: 6 }}>
        <thead><tr><th></th><th className="num">Version A · 250 ml only</th><th className="num">Version B · both packs</th><th className="num">Gap (B minus A)</th></tr></thead>
        <tbody>{rows.map(([l, a, b, d], i) => (
          <tr key={l} style={i === 0 ? { fontWeight: 600 } : undefined}>
            <td>{l}</td>
            <td className="num">{a ? <>{fmtRate(a)} <span className="tiny muted">({a.count}/{a.n})</span></> : <span className="tiny muted">not offered</span>}</td>
            <td className="num">{b ? <>{fmtRate(b)} <span className="tiny muted">({b.count}/{b.n})</span></> : '–'}</td>
            <td className="num small">{d ? fmtDiff(d) : ''}</td>
          </tr>
        ))}</tbody>
      </table></div>
      <div className={`notice ${pk.verdict === 'adds' || pk.verdict === 'shifts' || pk.verdict === 'fewer' ? 'info' : ''}`} style={{ marginTop: 12 }}>
        <b>What it means:</b> {pk.meaning}<div style={{ marginTop: 4 }}><b>Do next:</b> {pk.next}</div><div className="small" style={{ marginTop: 4 }}><b>The money test:</b> {pk.economics}</div><div className="tiny" style={{ color: 'var(--amber)', marginTop: 4 }}>{pk.caveat}</div>
      </div>
      <div className="grid g2" style={{ marginTop: 14 }}>
        <div>
          <div className="small" style={{ marginBottom: 6 }}><b>What mattered in the choice</b> <span className="muted">(asked of everyone; several answers allowed)</span></div>
          <table className="table"><thead><tr><th></th><th className="num">A</th><th className="num">B</th><th className="num">{small?.packMl ?? 100} ml pickers</th></tr></thead>
            <tbody>{pk.factors.A.map((f, i) => (
              <tr key={f.id}><td>{f.label}</td><td className="num">{pk.factors.nA ? pct(f.count / pk.factors.nA) : '–'}</td><td className="num">{pk.factors.nB ? pct(pk.factors.B[i].count / pk.factors.nB) : '–'}</td><td className="num">{pk.factors.nSmall ? pct(pk.factors.small[i].count / pk.factors.nSmall) : '–'}</td></tr>
            ))}</tbody>
          </table>
          <div className="tiny muted">Bases: A {pk.factors.nA}, B {pk.factors.nB}, {small?.packMl ?? 100} ml pickers {pk.factors.nSmall}.</div>
        </div>
        <div>
          <div className="small" style={{ marginBottom: 6 }}><b>Without the {small?.packMl ?? 100} ml, what would they have done?</b> <span className="muted">(self-reported, base {pk.fallbackBase})</span></div>
          <Bars rows={pk.fallback} base={pk.fallbackBase} arm="B" />
          <p className="tiny muted" style={{ marginTop: 6 }}>{pk.selfReport} Read this as a hint; the observed gap above is the stronger evidence.</p>
        </div>
      </div>
    </section>
  );
}

export default function Dashboard({ studies, readOnly = false, initialStudy }: { studies: { id: string; name: string; category: string; short: string }[]; readOnly?: boolean; initialStudy?: string }) {
  const [study, setStudy] = useState(initialStudy && studies.some((x) => x.id === initialStudy) ? initialStudy : studies[0].id);
  const [mode, setMode] = useState<'live' | 'demo'>(readOnly ? 'demo' : 'live');
  const [data, setData] = useState<Data | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [working, setWorking] = useState<string | null>(null);
  const [edits, setEdits] = useState<Record<string, { status: string; owner: string }>>({});

  const load = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true);
    try {
      const r = await fetch(`/api/pulse/data?study=${encodeURIComponent(study)}&mode=${mode}`, { cache: 'no-store' });
      if (r.status === 401 && !readOnly) { window.location.reload(); return; }
      const d = await r.json();
      if (!r.ok) throw new Error(d?.error?.message || 'Could not load data.');
      setData(d); setErr(null);
    } catch (e) {
      setErr(e instanceof TypeError ? 'Connection lost. Showing the last loaded data.' : (e as Error).message);
    } finally { setLoading(false); }
  }, [study, mode]);

  useEffect(() => { setEdits({}); load(); }, [load]);
  useEffect(() => {
    const t = setInterval(() => { if (document.visibilityState === 'visible') load(true); }, 20000);
    return () => clearInterval(t);
  }, [load]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 2600); return () => clearTimeout(t); }, [toast]);

  async function post(url: string, body: unknown, label: string, ok: string) {
    setWorking(label);
    try {
      const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d?.error?.message || 'Action failed.');
      setToast(ok);
      await load(true);
      return true;
    } catch (e) { setToast(e instanceof TypeError ? 'You seem to be offline.' : (e as Error).message); return false; } finally { setWorking(null); }
  }

  const empty = data && data.totals.started === 0 && data.decode.opens === 0 && data.decode.questions === 0;
  const A = data?.arms.A; const B = data?.arms.B;
  const maxP = Math.max(0.5, A?.goat.hi ?? 0, B?.goat.hi ?? 0);

  return (
    <main className="wrap" style={{ paddingBottom: 60 }}>
      <div className="pulse-top">
        <Logo sub={readOnly ? 'Consumer Pulse demo' : 'Consumer Pulse'} />
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <div className="seg" role="group" aria-label="Study">
            {studies.map((s) => <button key={s.id} aria-pressed={study === s.id} onClick={() => setStudy(s.id)}>{s.short}</button>)}
          </div>
          {!readOnly && (
            <div className="seg" role="group" aria-label="Data source">
              <button aria-pressed={mode === 'live'} onClick={() => setMode('live')}>Live</button>
              <button aria-pressed={mode === 'demo'} onClick={() => setMode('demo')}>Demo</button>
            </div>
          )}
          {!readOnly && <a className="btn ghost small" href={`/api/pulse/export?study=${study}&mode=${mode}`}>Export CSV</a>}
          {!readOnly && <button className="btn ghost small" onClick={async () => { await fetch('/api/pulse/logout', { method: 'POST' }); window.location.reload(); }}>Sign out</button>}
          {readOnly && <Link className="btn ghost small" href="/demo?step=6">Back to the tour</Link>}
        </div>
      </div>

      {err && <div className="notice err" role="alert" style={{ marginBottom: 14 }}>{err} <button className="linkbtn" onClick={() => load()}>Retry</button></div>}

      {readOnly && (
        <div className="notice" style={{ marginBottom: 16 }}>
          <span className="pill demo">Demo data</span> A read-only view for visitors. It shows sample shoppers plus anyone who took the demo shelf run, never real research. The brand&apos;s real workspace is password-protected.
        </div>
      )}
      {mode === 'demo' && !readOnly && (
        <div className="notice" style={{ marginBottom: 16, display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
          <span><span className="pill demo">Demo data</span> Synthetic records generated to show how this dashboard reads. They are not shopper research and never appear in Live.</span>
          <span style={{ display: 'flex', gap: 8 }}>
            <button className="btn small" disabled={!!working} onClick={() => post('/api/pulse/demo', { study, action: 'load' }, 'demo', 'Demo data loaded')}>{working === 'demo' ? <span className="spinner" /> : 'Load demo data'}</button>
            <button className="btn danger small" disabled={!!working} onClick={() => post('/api/pulse/demo', { study, action: 'clear' }, 'clear', 'Demo data cleared')}>Clear</button>
          </span>
        </div>
      )}

      {loading && !data && (
        <div aria-busy="true" className="grid g4">{[0, 1, 2, 3].map((i) => <div key={i} className="skeleton" style={{ height: 110 }} />)}</div>
      )}

      {data && (
        <>
          <section className="card" style={{ marginBottom: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
              <div style={{ flex: '1 1 420px' }}>
                <div className="eyebrow">Study · {data.study.category} <span className={`pill ${data.mode}`} style={{ marginLeft: 6 }}>{data.mode === 'demo' ? 'Demo data' : 'Live data'}</span> <span className={`pill ${data.study.status === 'active' ? 'live' : 'grey'}`}>{data.study.status === 'active' ? 'Taking responses' : 'Paused'}</span></div>
                <h1 style={{ fontSize: '1.5rem' }}>{data.study.name}</h1>
                <p className="small" style={{ margin: '4px 0' }}><b>Hypothesis.</b> {data.study.hypothesis}</p>
                <p className="small muted" style={{ margin: 0 }}><b>What changes.</b> {data.study.variable} Each shopper is randomly assigned a version once, and the shelf order is shuffled per shopper.</p>
                <details style={{ marginTop: 8 }}>
                  <summary className="small"><b>Why this test exists</b></summary>
                  <table className="table" style={{ marginTop: 6 }}><tbody>
                    <tr><td style={{ width: 150 }}><b>Business question</b></td><td>{data.study.businessQuestion}</td></tr>
                    <tr><td><b>From the launch analysis</b></td><td>{data.study.assignmentLink}</td></tr>
                    <tr><td><b>Measured by</b></td><td>{data.study.measures}</td></tr>
                    <tr><td><b>Decision it informs</b></td><td>{data.study.decision}</td></tr>
                    <tr><td><b>Limits</b></td><td>{data.study.limitations}</td></tr>
                  </tbody></table>
                </details>
              </div>
              <div style={{ flex: '0 1 340px' }} className="small">
                {data.study.arms.map((a) => (
                  <div key={a.id} style={{ marginBottom: 8 }}><span className="pill" style={{ background: a.id === 'A' ? '#d9e6dd' : '#f6e6c6' }}>Version {a.id} · {a.label}</span><div className="muted" style={{ marginTop: 2 }}>{data.study.kind === 'pack' ? <>GOAT {data.study.goatPack} ml at ₹{data.study.goatPrice}{a.id === 'B' && data.study.smallPack ? ` + ${data.study.smallPack.packMl} ml at ₹${data.study.smallPack.sp}` : ''}</> : <>&ldquo;{a.goatTitle}&rdquo; · ₹{data.study.prices[data.study.arms.indexOf(a)]}</>}</div>{a.note && <div className="tiny" style={{ color: 'var(--amber)' }}>{a.note}</div>}</div>
                ))}
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
                  <Link className="btn ghost small" href={readOnly ? `/s/${data.study.id}?demo=1` : `/s/${data.study.id}`} target="_blank">{readOnly ? 'Try the shelf (demo run)' : 'Open shopper link'}</Link>
                  {!readOnly && <>
                  {data.mode === 'live' && (
                    <button className="btn danger small" disabled={!!working} onClick={() => {
                      const typed = prompt(`This permanently deletes all LIVE responses${data.study.kind === 'pack' ? ' and shelf views' : ', shelf views and Decode questions'} for the ${data.study.short.toLowerCase()} study. Demo data is not affected. Type DELETE to confirm.`);
                      if (typed === 'DELETE') post('/api/pulse/reset', { study, confirm: 'DELETE' }, 'reset', 'Live data cleared');
                      else if (typed !== null) setToast('Not cleared: you need to type DELETE exactly.');
                    }}>Clear live data</button>
                  )}
                  <button className="btn ghost small" disabled={!!working} onClick={() => post('/api/pulse/study', { study, status: data.study.status === 'active' ? 'paused' : 'active' }, 'status', data.study.status === 'active' ? 'Study paused' : 'Study resumed')}>{data.study.status === 'active' ? 'Pause study' : 'Resume study'}</button>
                  </>}
                </div>
              </div>
            </div>
          </section>

          {empty ? (
            <section className="card empty">
              <h2>{data.mode === 'live' ? 'No shopper responses yet' : 'No demo data loaded'}</h2>
              <p className="muted">{data.mode === 'live'
                ? 'Share the shopper link or QR code. Responses appear here within seconds, and nothing is filled in for you.'
                : 'Load demo data above to see how a full study reads. It stays separate from live responses.'}</p>
              {data.mode === 'live' && <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}><Link className="btn" href={`/s/${data.study.id}`} target="_blank">Open shopper link</Link><Link className="btn ghost" href="/qr" target="_blank">QR codes</Link></div>}
            </section>
          ) : A && B && (
            <>
              <section className="card" style={{ marginBottom: 16, background: '#fbf8f1' }}>
                <div className="eyebrow">What this means for GOAT</div>
                <h2>{(() => {
                  const sig = data.nextTests.filter((t) => t.level === 'signal');
                  return sig.length ? `${sig.length} issue${sig.length > 1 ? 's' : ''} worth acting on` : 'No clear issue yet';
                })()}</h2>
                <p className="small" style={{ margin: '0 0 4px' }}><b>Result so far:</b> {data.pack ? 'Any GOAT pack' : 'GOAT'} picked by {A.goat.count} of {A.completions} in Version A and {B.goat.count} of {B.completions} in Version B. {data.readout}</p>
                <p className="tiny muted" style={{ margin: '0 0 10px' }}>Rules, not AI: an issue becomes a signal at 25% or more of at least 10 shoppers. Every number links to the raw responses below.</p>
                <div style={{ display: 'grid', gap: 10 }}>
                  {data.pack && (
                    <div className="card" style={{ padding: 14 }}>
                      <div><b>Does the {data.study.smallPack?.packMl ?? 100} ml add GOAT buyers?</b> <span className="pill grey">Pack-size test</span></div>
                      <table className="table" style={{ marginTop: 6 }}><tbody>
                        <tr><td style={{ width: 120 }} className="muted">Evidence</td><td>Any GOAT pack picked by {data.pack.total.A.count} of {data.pack.total.A.n} without the {data.study.smallPack?.packMl ?? 100} ml and {data.pack.total.B.count} of {data.pack.total.B.n} with it; 250 ml by {data.pack.large.A.count} and {data.pack.large.B.count}. {data.pack.selfReport}</td></tr>
                        <tr><td className="muted">What it means</td><td>{data.pack.meaning}</td></tr>
                        <tr><td className="muted">Do next</td><td><b>{data.pack.next}</b><div className="tiny" style={{ color: 'var(--amber)' }}>{data.pack.caveat}</div></td></tr>
                        <tr><td className="muted">Confidence</td><td>{data.pack.confidence}</td></tr>
                      </tbody></table>
                    </div>
                  )}
                  {data.nextTests.filter((t) => t.level !== 'none').slice(0, 3).map((t) => (
                    <div key={t.key} className="card" style={{ padding: 14 }}>
                      <div><b>{t.title}</b> <span className={`pill ${t.level === 'signal' ? 'warn' : 'grey'}`}>{t.level === 'signal' ? 'Signal' : 'Watch'} · {t.signal}</span></div>
                      <table className="table" style={{ marginTop: 6 }}><tbody>
                        <tr><td style={{ width: 120 }} className="muted">Evidence</td><td>{t.evidence}</td></tr>
                        <tr><td className="muted">What it means</td><td>{t.meaning}</td></tr>
                        <tr><td className="muted">Do next</td><td><b>{t.test}</b>{t.caveat && <div className="tiny" style={{ color: 'var(--amber)' }}>{t.caveat}</div>}</td></tr>
                        <tr><td className="muted">Confidence</td><td>{t.confidence}</td></tr>
                      </tbody></table>
                    </div>
                  ))}
                </div>
              </section>

              <section className="grid g4" style={{ marginBottom: 16 }}>
                <div className="card"><div className="eyebrow">Started</div><div className="metric">{data.totals.started}</div><div className="tiny muted">gave consent · {data.totals.declined} declined</div></div>
                <div className="card"><div className="eyebrow">Saw the shelf</div><div className="metric">{data.totals.exposures}</div><div className="tiny muted">A {A.exposures} · B {B.exposures}</div></div>
                <div className="card"><div className="eyebrow">Completed</div><div className="metric">{data.totals.completions}</div><div className="tiny muted">A {A.completions} · B {B.completions} · {data.totals.dropOff} dropped</div></div>
                <div className="card"><div className="eyebrow">Picked nothing</div><div className="metric">{pct((A.none.count + B.none.count) / Math.max(1, data.totals.completions))}</div><div className="tiny muted">{A.none.count + B.none.count} of {data.totals.completions}</div></div>
              </section>

              <section className="card" style={{ marginBottom: 16 }}>
                <div className="eyebrow">Headline</div>
                <h2>{data.pack ? 'How often shoppers picked any GOAT pack' : 'How often shoppers picked GOAT'}</h2>
                <p className="small muted">Share of completed shoppers who added {data.pack ? 'either GOAT pack' : 'GOAT'}. This is a choice in a simulation, not a sale. Bars show the 95% range (Wilson).</p>
                <div className="grid g2" style={{ marginTop: 10 }}>
                  {(['A', 'B'] as const).map((k) => {
                    const a = data.arms[k];
                    return (
                      <div key={k}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                          <b>Version {k} · {data.study.arms.find((x) => x.id === k)?.label}</b>
                          <span className="metric" style={{ fontSize: '1.6rem', color: COLORS[k] }}>{pct(a.goat.p)}<small>{a.goat.count}/{a.completions}</small></span>
                        </div>
                        <CIBar arm={k} a={a.goat} max={maxP} />
                        <div className="tiny muted">95% range {pct(a.goat.lo)} to {pct(a.goat.hi)} · median time to choose {a.medianTimeS ?? '–'}s</div>
                      </div>
                    );
                  })}
                </div>
                <div className={`notice ${data.diff && Math.min(A.completions, B.completions) >= data.minPerArm && (data.diff.lo > 0 || data.diff.hi < 0) ? 'info' : ''}`} style={{ marginTop: 14 }}>
                  <b>Gap (B minus A): {data.diff ? `${(data.diff.d * 100).toFixed(1)} pts` : '–'}</b>
                  {data.diff && <span className="muted"> · 95% range {(data.diff.lo * 100).toFixed(1)} to {(data.diff.hi * 100).toFixed(1)} pts</span>}
                  <div>{data.readout}</div>
                </div>
              </section>

              {data.pack && <PackSection pk={data.pack} small={data.study.smallPack} />}

              <section className="grid g2" style={{ marginBottom: 16 }}>
                <div className="card">
                  <div className="eyebrow">Objections</div>
                  <h2>What held shoppers back from GOAT</h2>
                  <p className="small muted">Asked only of shoppers who did not pick GOAT. Several answers allowed.</p>
                  <div className="grid g2">
                    {(['A', 'B'] as const).map((k) => (
                      <div key={k}><div className="small" style={{ marginBottom: 6 }}><b>Version {k}</b> <span className="muted">base {data.arms[k].barrierBase}</span></div><Bars rows={data.arms[k].barriers} base={data.arms[k].barrierBase} arm={k} /></div>
                    ))}
                  </div>
                </div>
                <div className="card">
                  <div className="eyebrow">Price and clarity</div>
                  <h2>Does the price feel fair? Is the claim understood?</h2>
                  <table className="table" style={{ marginTop: 6 }}>
                    <thead><tr><th></th><th className="num">Version A</th><th className="num">Version B</th></tr></thead>
                    <tbody>
                      <tr><td>Average price rating (1 to 5) for GOAT&apos;s price{data.study.prices[0] !== data.study.prices[1] ? ` (A ₹${data.study.prices[0]}, B ₹${data.study.prices[1]})` : ` (₹${data.study.prices[0]} / ${data.study.goatPack} ml)`}</td><td className="num">{A.valueMean?.toFixed(2) ?? '–'}</td><td className="num">{B.valueMean?.toFixed(2) ?? '–'}</td></tr>
                      <tr><td>Said &ldquo;a bit high&rdquo; or &ldquo;too expensive&rdquo;</td><td className="num">{pct(A.valueLow)}</td><td className="num">{pct(B.valueLow)}</td></tr>
                      <tr><td>Correctly said what it is for</td><td className="num">{pct(A.clarity.share)} <span className="tiny muted">({A.clarity.correct}/{A.clarity.answered})</span></td><td className="num">{pct(B.clarity.share)} <span className="tiny muted">({B.clarity.correct}/{B.clarity.answered})</span></td></tr>
                    </tbody>
                  </table>
                  <div className="small" style={{ marginTop: 12 }}><b>Why GOAT pickers chose it</b> <span className="muted">(both versions, base {A.goatPickers + B.goatPickers})</span></div>
                  <Bars rows={A.goatReasons.map((r, i) => ({ label: r.label, count: r.count + B.goatReasons[i].count })).filter((r) => r.count > 0)} base={A.goatPickers + B.goatPickers} arm="A" />
                </div>
              </section>

              <section className="card" style={{ marginBottom: 16 }}>
                <div className="eyebrow">Recommended next tests</div>
                <h2>What each objection points to</h2>
                <p className="small muted">Rules, not AI: an objection is marked as a signal once it reaches 25% of its base with at least 10 shoppers. {readOnly ? 'In the brand workspace each one can be approved, rejected and assigned an owner.' : 'Approve or reject each one; the decision is saved.'}</p>
                <div style={{ display: 'grid', gap: 10, marginTop: 8 }}>
                  {data.nextTests.map((t) => {
                    const e = edits[t.key] ?? { status: t.status, owner: t.owner };
                    const dirty = e.status !== t.status || e.owner !== t.owner;
                    return (
                      <div key={t.key} className="card" style={{ padding: 14, background: t.level === 'signal' ? '#fbf6ea' : 'var(--paper)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                          <div style={{ flex: '1 1 380px' }}>
                            <b>{t.title}</b> <span className={`pill ${t.level === 'signal' ? 'warn' : 'grey'}`}>{t.level === 'signal' ? `Signal · ${t.signal}` : t.level === 'watch' ? `Watch · ${t.signal}` : 'No data'}</span>
                            <div className="small muted" style={{ margin: '4px 0' }}>Evidence: {t.evidence}</div>
                            <div className="small"><b>Next test:</b> {t.test}</div>
                            {t.caveat && <div className="tiny" style={{ color: 'var(--amber)', marginTop: 4 }}>{t.caveat}</div>}
                          </div>
                          {readOnly ? <div className="small muted" style={{ minWidth: 160 }}>Owner: {t.owner}<br />Status: {t.status}</div> :
                          <div style={{ display: 'grid', gap: 6, alignContent: 'start', minWidth: 210 }}>
                            <label className="tiny muted" htmlFor={`st-${t.key}`}>Status</label>
                            <select id={`st-${t.key}`} value={e.status} onChange={(ev) => setEdits({ ...edits, [t.key]: { ...e, status: ev.target.value } })} style={{ padding: 8, borderRadius: 10, border: '1px solid var(--line)' }}>
                              {['proposed', 'approved', 'running', 'done', 'rejected'].map((s) => <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>)}
                            </select>
                            <label className="tiny muted" htmlFor={`ow-${t.key}`}>Owner</label>
                            <input id={`ow-${t.key}`} type="text" value={e.owner} maxLength={60} onChange={(ev) => setEdits({ ...edits, [t.key]: { ...e, owner: ev.target.value } })} style={{ padding: 8 }} />
                            <button className="btn small" disabled={!dirty || !!working} onClick={async () => { if (await post('/api/pulse/next-test', { study, key: t.key, status: e.status, owner: e.owner, mode }, 'nt', 'Saved')) { const n = { ...edits }; delete n[t.key]; setEdits(n); } }}>Save</button>
                          </div>}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              <section className="grid g2" style={{ marginBottom: 16 }}>
                <div className="card">
                  <div className="eyebrow">In their words</div>
                  <h2>Open feedback themes</h2>
                  <p className="small muted">Keyword-tagged, so read the quotes before acting. {data.themes.withText} of {data.totals.completions} shoppers wrote something.</p>
                  {data.themes.themes.length === 0 ? <p className="small muted">No written feedback yet.</p> : data.themes.themes.map((t) => (
                    <details key={t.key} style={{ borderTop: '1px solid var(--line)', padding: '8px 0' }}>
                      <summary><b>{t.label}</b> <span className="muted small">· {t.count} mentions</span></summary>
                      <ul className="small" style={{ paddingLeft: 18 }}>{t.quotes.map((q, i) => <li key={i}>&ldquo;{q.text}&rdquo; <span className="tiny muted">(Version {q.arm})</span></li>)}</ul>
                    </details>
                  ))}
                </div>
                <div className="card">
                  <div className="eyebrow">GOAT Decode</div>
                  <h2>What shoppers asked</h2>
                  <div className="grid g3" style={{ margin: '8px 0' }}>
                    <div><div className="metric" style={{ fontSize: '1.5rem' }}>{data.decode.opens}</div><div className="tiny muted">page opens ({data.decode.qrOpens} by QR)</div></div>
                    <div><div className="metric" style={{ fontSize: '1.5rem' }}>{data.decode.questions}</div><div className="tiny muted">questions</div></div>
                    <div><div className="metric" style={{ fontSize: '1.5rem' }}>{data.decode.unanswered}</div><div className="tiny muted">with no approved answer</div></div>
                  </div>
                  {data.decode.byEntry.length > 0 && (
                    <table className="table"><thead><tr><th>Question</th><th className="num">Asked</th><th className="num">Helpful</th></tr></thead>
                      <tbody>{data.decode.byEntry.map((e) => <tr key={e.id}><td>{e.question}</td><td className="num">{e.asked}</td><td className="num">{e.helpful + e.unhelpful ? pct(e.helpful / (e.helpful + e.unhelpful)) : '–'}</td></tr>)}</tbody></table>
                  )}
                  {data.decode.unansweredRecent.length > 0 && (<><div className="small" style={{ marginTop: 10 }}><b>Gaps to fill in the approved facts</b></div><ul className="small">{data.decode.unansweredRecent.map((q, i) => <li key={i}>{q}</li>)}</ul></>)}
                </div>
              </section>

              <section className="card" style={{ marginBottom: 16 }}>
                <div className="eyebrow">Shelf</div>
                <h2>What shoppers picked</h2>
                <div className="scroll-x"><table className="table">
                  <thead><tr><th>Listing</th><th className="num">Price</th><th className="num">Version A</th><th className="num">Version B</th></tr></thead>
                  <tbody>{data.picks.map((p) => <tr key={p.id}><td>{p.title}</td><td className="num">{p.sp ? `₹${p.sp} / ${p.packMl} ml` : ''}</td><td className="num">{p.A} <span className="tiny muted">{A.completions ? pct(p.A / A.completions) : ''}</span></td><td className="num">{p.B} <span className="tiny muted">{B.completions ? pct(p.B / B.completions) : ''}</span></td></tr>)}</tbody>
                </table></div>
              </section>

              <section className="card">
                <div className="eyebrow">Raw responses</div>
                <h2>Latest {data.recent.length}</h2>
                <p className="small muted">{readOnly ? 'Demo records: sample shoppers plus demo shelf runs. No names or contact details are ever collected.' : 'No names or contact details are collected. Delete a response if a shopper asks.'}</p>
                <div className="scroll-x"><table className="table">
                  <thead><tr><th>When</th><th>Ver.</th><th>Picked</th><th>Reason given</th><th className="num">Price</th><th>Feedback</th><th></th></tr></thead>
                  <tbody>{data.recent.map((r) => (
                    <tr key={r.id}>
                      <td className="tiny">{new Date(r.at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</td>
                      <td>{r.arm}</td><td>{r.choseGoat ? <b>{r.choice.startsWith('GOAT') ? r.choice : 'GOAT'}</b> : r.choice}</td><td className="small">{r.choseGoat ? r.reasons.join(', ') || '–' : r.barriers.join(', ') || '–'}</td>
                      <td className="num">{r.value ?? '–'}</td><td className="small" style={{ maxWidth: 280 }}>{r.feedback || ''}</td>
                      <td>{!readOnly && <button className="linkbtn tiny" disabled={!!working} onClick={() => { if (confirm('Delete this response permanently?')) post('/api/pulse/response', { sessionId: r.id }, 'del', 'Response deleted'); }}>Delete</button>}</td>
                    </tr>))}</tbody>
                </table></div>
              </section>
            </>
          )}
        </>
      )}
      {toast && <div className="toast" role="status">{toast}</div>}
    </main>
  );
}
