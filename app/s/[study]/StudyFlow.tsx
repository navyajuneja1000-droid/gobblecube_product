'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import Bottle from '@/components/Bottle';
import type { Listing } from '@/lib/catalog';

type Opt = { id: string; label: string };
type Props = {
  studyId: string;
  category: string;
  task: string;
  query: string;
  demo: boolean;
  clarity: { prompt: string; options: Opt[] };
  concerns: Opt[];
  familiarity: Opt[];
  reasons: Opt[];
  barriers: Opt[];
  scale: { v: number; label: string }[];
  consentVersion: string;
  decodeProduct: string;
  goatId: string;
  kind?: 'pack' | null;
  packFactors?: Opt[];
  packFallback?: Opt[];
  smallPackId?: string;
};

type Saved = {
  sessionId: string;
  token: string;
  step: number;
  shelf: Listing[];
  shelfStart?: number;
  choice?: string;
  choiceMs?: number;
  reasons: string[];
  barriers: string[];
  value?: number;
  clarity?: string;
  feedback: string;
  packFactors?: string[];
  fallback?: string;
};

const STEPS = ['Consent', 'About you', 'Task', 'Shelf', 'Why', 'GOAT', 'Last word', 'Done'];
// Keep Next.js router state in history entries; overwriting it makes Back reload the page.
const pushStep = (step: number) => { try { history.pushState({ ...(history.state || {}), step }, ''); } catch {} };
const replaceStep = (step: number) => { try { history.replaceState({ ...(history.state || {}), step }, ''); } catch {} };
const off = (l: Listing) => Math.round((1 - l.sp / l.mrp) * 100);

async function api<T>(url: string, body?: unknown, headers: Record<string, string> = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      method: body === undefined ? 'GET' : 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new Error('You seem to be offline. Check your connection and try again.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const e = new Error(data?.error?.message || 'Something went wrong. Please try again.') as Error & { status?: number };
    e.status = res.status;
    throw e;
  }
  return data as T;
}

function Choice({ label, on, radio, onClick }: { label: string; on: boolean; radio?: boolean; onClick: () => void }) {
  return (
    <button type="button" className={`choice${radio ? ' radio' : ''}`} role={radio ? 'radio' : undefined} aria-checked={radio ? on : undefined} aria-pressed={radio ? undefined : on} onClick={onClick}>
      <span className="tick" aria-hidden>{on ? '✓' : ''}</span>
      <span>{label}</span>
    </button>
  );
}

export default function StudyFlow(p: Props) {
  const key = `goat-study:${p.studyId}${p.demo ? ':demo' : ''}`;
  const [ready, setReady] = useState(false);
  const [step, setStep] = useState(0);
  const [s, setS] = useState<Saved | null>(null);
  const [concern, setConcern] = useState<string | null>(null);
  const [fam, setFam] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [open, setOpen] = useState<Listing | null>(null);
  const [declined, setDeclined] = useState(false);
  const [withdrawn, setWithdrawn] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);

  const persist = useCallback(
    (next: Saved) => {
      setS(next);
      try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* private mode: keep in memory */ }
    },
    [key],
  );

  // Resume a session after refresh or back navigation.
  useEffect(() => {
    let raw: string | null = null;
    try { raw = localStorage.getItem(key); } catch { /* ignore */ }
    if (!raw) { setReady(true); return; }
    let saved: Saved;
    try { saved = JSON.parse(raw); } catch { setReady(true); return; }
    api<{ completed: boolean; shelf: Listing[] }>(`/api/session/${encodeURIComponent(saved.sessionId)}`, undefined, { 'x-session-token': saved.token })
      .then((r) => {
        const next = { ...saved, shelf: r.shelf, step: r.completed ? 7 : Math.max(2, Math.min(saved.step, 6)) };
        persist(next);
        setStep(next.step);
      })
      .catch((e: Error & { status?: number }) => {
        if (e.status === 404 || e.status === 401) { try { localStorage.removeItem(key); } catch {} }
        else setErr(e.message);
      })
      .finally(() => setReady(true));
  }, [key, persist]);

  const go = useCallback(
    (n: number) => {
      setErr(null);
      setStep(n);
      if (s) persist({ ...s, step: n });
      pushStep(n);
      requestAnimationFrame(() => { window.scrollTo(0, 0); headingRef.current?.focus(); });
    },
    [s, persist],
  );

  // Browser back button moves one step back instead of leaving the study.
  useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      const target = typeof e.state?.step === 'number' ? e.state.step : null;
      if (target == null) return;
      if (step === 7) { pushStep(7); return; }
      if (s && target < 2) { pushStep(step); return; }
      setStep(target);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [s, step]);

  useEffect(() => {
    replaceStep(step);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Log one shelf exposure per session.
  useEffect(() => {
    if (step !== 3 || !s) return;
    if (!s.shelfStart) persist({ ...s, shelfStart: Date.now() });
    api('/api/event', { sessionId: s.sessionId, token: s.token, type: 'shelf_view' }).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const goat = useMemo(() => s?.shelf.find((l) => l.id === p.goatId), [s, p.goatId]);
  const goats = useMemo(() => (s?.shelf ?? []).filter((l) => l.isGoat), [s]);
  const chose = s?.choice;
  const choseGoat = goats.some((l) => l.id === chose);
  const pack = p.kind === 'pack';
  const choseSmall = pack && chose === p.smallPackId;
  const factors = s?.packFactors ?? [];
  const packOk = !pack || (factors.length > 0 && (!choseSmall || !!s?.fallback));

  async function start() {
    setBusy(true); setErr(null);
    try {
      const r = await api<{ sessionId: string; token: string; shelf: Listing[] }>('/api/session', {
        studyId: p.studyId, consent: true, consentVersion: p.consentVersion, concern, familiarity: fam, demo: p.demo,
      });
      const next: Saved = { sessionId: r.sessionId, token: r.token, step: 2, shelf: r.shelf, reasons: [], barriers: [], feedback: '' };
      persist(next);
      setStep(2);
      pushStep(2);
    } catch (e) {
      setErr((e as Error).message);
    } finally { setBusy(false); }
  }

  function decline() {
    setDeclined(true);
    api('/api/event', { studyId: p.studyId, type: 'consent_declined', demo: p.demo }).catch(() => {});
  }

  function openProduct(l: Listing) {
    setOpen(l);
    if (s) api('/api/event', { sessionId: s.sessionId, token: s.token, type: 'product_open', productId: l.id }).catch(() => {});
  }

  function choose(id: string) {
    if (!s) return;
    const ms = s.shelfStart ? Date.now() - s.shelfStart : undefined;
    const next = { ...s, choice: id, choiceMs: s.choiceMs ?? ms, reasons: [], barriers: [], packFactors: [], fallback: undefined, step: 4 };
    persist(next);
    setOpen(null);
    setStep(4);
    pushStep(4);
    requestAnimationFrame(() => { window.scrollTo(0, 0); headingRef.current?.focus(); });
  }

  function toggle(field: 'reasons' | 'barriers', id: string) {
    if (!s) return;
    const cur = s[field];
    persist({ ...s, [field]: cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id] });
  }

  function toggleFactor(id: string) {
    if (!s) return;
    const cur = s.packFactors ?? [];
    const next = cur.includes(id) ? cur.filter((x) => x !== id) : id === 'none' ? ['none'] : [...cur.filter((x) => x !== 'none'), id];
    persist({ ...s, packFactors: next });
  }

  async function submit() {
    if (!s || busy) return;
    setBusy(true); setErr(null);
    try {
      await api('/api/response', {
        sessionId: s.sessionId, token: s.token, choice: s.choice,
        choiceReasons: s.choice === 'none' ? [] : s.reasons,
        goatBarriers: choseGoat ? [] : s.barriers,
        valueRating: s.value, clarity: s.clarity, feedback: s.feedback, timeToChoiceMs: s.choiceMs ?? null,
        ...(pack ? { packFactors: factors, fallback: choseSmall ? s.fallback ?? null : null } : {}),
      });
      go(7);
    } catch (e) {
      const er = e as Error & { status?: number };
      if (er.status === 401) { try { localStorage.removeItem(key); } catch {} }
      setErr(er.message);
    } finally { setBusy(false); }
  }

  async function withdraw() {
    if (!s || busy) return;
    if (!confirm('Delete your answers from this study? This cannot be undone.')) return;
    setBusy(true); setErr(null);
    try {
      await api('/api/withdraw', { sessionId: s.sessionId, token: s.token });
      try { localStorage.removeItem(key); } catch {}
      setWithdrawn(true);
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  }

  function restart() {
    try { localStorage.removeItem(key); } catch {}
    setS(null); setWithdrawn(false); setDeclined(false); setConcern(null); setFam(null); setStep(0);
  }

  if (!ready) {
    return <div className="narrow" style={{ paddingTop: 60 }} aria-busy="true"><div className="skeleton" style={{ height: 24, width: '60%' }} /><div className="skeleton" style={{ height: 140, marginTop: 16 }} /></div>;
  }

  const progress = <div className="progress" aria-hidden><span style={{ width: `${(Math.min(step, 7) / 7) * 100}%` }} /></div>;
  const errBox = err && <div className="notice err" role="alert" style={{ margin: '10px 0' }}>{err}</div>;

  // ---------- Shelf (full-bleed simulated app) ----------
  if (step === 3 && s) {
    return (
      <div className="app">
        <div className="app-top">
          <div className="sim-banner">{p.demo ? 'Demo run: simulated shop, nothing is bought. Saved as demo data.' : 'Simulated shop for research. Nothing will be bought or charged.'}</div>
          <div className="search" role="search" aria-label="Search (simulated)">
            <span aria-hidden>🔍</span><span>{p.query}</span>
          </div>
          <p className="tiny muted" style={{ margin: '8px 2px 0' }}>Tap a product to see details. Pick the one you would add to your cart.</p>
        </div>
        <h1 ref={headingRef} tabIndex={-1} className="sr-only">Search results for {p.query}</h1>
        <div className="shelf">
          {s.shelf.map((l) => (
            <div key={l.id} className="tile">
              <button type="button" onClick={() => openProduct(l)} style={{ all: 'unset', cursor: 'pointer' }} aria-label={`View ${l.title}`}>
                <div className="img"><Bottle tint={l.tint} label={l.brand} goat={l.isGoat} size={78} /></div>
                <div className="t">{l.title}</div>
                <div className="sz">{l.packMl} ml</div>
                <div className="price"><b>₹{l.sp}</b><s>₹{l.mrp}</s>{off(l) > 0 && <span className="off">{off(l)}% off</span>}</div>
              </button>
              <button type="button" className="addbtn" onClick={() => choose(l.id)} aria-label={`Choose ${l.title}`}>ADD</button>
            </div>
          ))}
        </div>
        <div className="none-row">
          <button type="button" className="btn ghost block" onClick={() => choose('none')}>I would not buy any of these</button>
        </div>
        {open && (
          <div className="sheet-backdrop" role="dialog" aria-modal="true" aria-label={open.title} onClick={() => setOpen(null)} onKeyDown={(e) => e.key === 'Escape' && setOpen(null)}>
            <div className="sheet" onClick={(e) => e.stopPropagation()}>
              <div className="img"><Bottle tint={open.tint} label={open.brand} goat={open.isGoat} size={130} /></div>
              <h2 style={{ fontFamily: 'var(--sans)', fontSize: '1.05rem' }}>{open.title}</h2>
              <div className="kv">
                <div><span>Pack</span>{open.packMl} ml</div>
                <div><span>Price</span>₹{open.sp} <s className="muted small">₹{open.mrp}</s></div>
                <div><span>Price per 100 ml</span>₹{Math.round((open.sp / open.packMl) * 100)}</div>
                <div><span>Discount</span>{off(open)}%</div>
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button type="button" className="btn ghost" onClick={() => setOpen(null)} autoFocus>Back to results</button>
                <button type="button" className="btn" style={{ flex: 1 }} onClick={() => choose(open.id)}>Add this one</button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <main className="flow">
      <div className="narrow">
        <header className="topbar"><span className="logo">GOAT.<small>Shopper study</small></span><span className="tiny muted">Step {Math.min(step + 1, 8)} of 8</span></header>
        {p.demo && <div className="notice" style={{ marginBottom: 12 }}><b>Demo run.</b> Your answers are saved as demo data and appear in the Consumer Pulse demo. They never count as research.</div>}
        {progress}
        {errBox}

        {step === 0 && !declined && (
          <section>
            <h1 ref={headingRef} tabIndex={-1}>Help a haircare brand get its listing right</h1>
            <p>This takes about 2 minutes. You will see a simulated quick-commerce search for {p.category.toLowerCase()} and pick what you would buy. Then a few short questions.</p>
            <div className="card small" style={{ margin: '14px 0' }}>
              <b>Before you start</b>
              <ul style={{ paddingLeft: 18, margin: '8px 0 0' }}>
                <li>Nothing is bought. No payment, no account, no name, email or phone number.</li>
                <li>We store your answers with a random code so the brand can study them. You can delete them at the end.</li>
                <li>Please do not type personal or health details in the free-text box.</li>
                <li>Answers are used only for this research prototype. <Link href="/privacy">Privacy details</Link>.</li>
              </ul>
            </div>
            <div style={{ display: 'grid', gap: 10 }}>
              <button className="btn block" onClick={() => go(1)}>I agree, let&apos;s start</button>
              <button className="btn ghost block" onClick={decline}>No thanks</button>
            </div>
          </section>
        )}
        {step === 0 && declined && (
          <section className="empty">
            <h1 ref={headingRef} tabIndex={-1}>No problem</h1>
            <p className="muted">Nothing was saved about you.</p>
            <Link href="/" className="btn ghost">Back to home</Link>
          </section>
        )}

        {step === 1 && (
          <section>
            <h1 ref={headingRef} tabIndex={-1}>Two quick questions</h1>
            <p className="muted small">Both optional. They help the brand read results by need.</p>
            <h2 className="h3" style={{ fontSize: '1rem', marginTop: 12 }} id="q-concern">Your main hair concern right now</h2>
            <div className="choice-list" role="radiogroup" aria-labelledby="q-concern">
              {p.concerns.map((c) => <Choice key={c.id} radio label={c.label} on={concern === c.id} onClick={() => setConcern(concern === c.id ? null : c.id)} />)}
            </div>
            <h2 style={{ fontSize: '1rem' }} id="q-fam">Have you come across GOAT before?</h2>
            <div className="choice-list" role="radiogroup" aria-labelledby="q-fam">
              {p.familiarity.map((c) => <Choice key={c.id} radio label={c.label} on={fam === c.id} onClick={() => setFam(fam === c.id ? null : c.id)} />)}
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button className="btn ghost" onClick={() => go(0)} disabled={busy}>Back</button>
              <button className="btn" style={{ flex: 1 }} onClick={start} disabled={busy}>{busy ? <span className="spinner" aria-label="Starting" /> : 'Continue'}</button>
            </div>
          </section>
        )}

        {step === 2 && s && (
          <section>
            <h1 ref={headingRef} tabIndex={-1}>Your situation</h1>
            <div className="card" style={{ margin: '12px 0 18px', background: '#eef3ee' }}>
              <p style={{ margin: 0 }}>{p.task}</p>
            </div>
            <p className="muted small">Shop as you normally would. There are no right answers, and choosing nothing is fine.</p>
            <button className="btn block" onClick={() => go(3)}>Open the app</button>
          </section>
        )}

        {step === 4 && s && (
          <section>
            <h1 ref={headingRef} tabIndex={-1}>{chose === 'none' ? 'What stopped you?' : 'Why that one?'}</h1>
            {chose !== 'none' && (
              <>
                <p className="muted small">Pick all that apply.</p>
                <div className="choice-list">
                  {p.reasons.map((r) => <Choice key={r.id} label={r.label} on={s.reasons.includes(r.id)} onClick={() => toggle('reasons', r.id)} />)}
                </div>
              </>
            )}
            {!choseGoat && (
              <>
                <h2 style={{ fontSize: '1rem', marginTop: 8 }}>{goats.length > 1 ? 'There were also GOAT products on the shelf. What held you back from them?' : 'There was also a GOAT product on the shelf. What held you back from it?'}</h2>
                {goats.map((g) => (
                  <div key={g.id} className="card" style={{ display: 'flex', gap: 12, alignItems: 'center', padding: 12, margin: '8px 0' }}>
                    <Bottle tint={g.tint} goat label="GOAT" size={48} />
                    <div className="small">{g.title}<br /><b>₹{g.sp}</b> <s className="muted">₹{g.mrp}</s> · {g.packMl} ml</div>
                  </div>
                ))}
                <div className="choice-list">
                  {p.barriers.map((r) => <Choice key={r.id} label={r.label} on={s.barriers.includes(r.id)} onClick={() => toggle('barriers', r.id)} />)}
                </div>
              </>
            )}
            {pack && (
              <>
                <h2 style={{ fontSize: '1rem', marginTop: 8 }} id="q-factors">Which of these mattered in your choice?</h2>
                <p className="muted small">Pick all that apply.</p>
                <div className="choice-list" aria-labelledby="q-factors">
                  {(p.packFactors ?? []).map((r) => <Choice key={r.id} label={r.label} on={factors.includes(r.id)} onClick={() => toggleFactor(r.id)} />)}
                </div>
              </>
            )}
            {choseSmall && (
              <>
                <h2 style={{ fontSize: '1rem', marginTop: 8 }} id="q-fallback">If this {goats.find((g) => g.id === p.smallPackId)?.packMl ?? 100} ml pack had not been on the shelf, what would you have done?</h2>
                <div className="choice-list" role="radiogroup" aria-labelledby="q-fallback">
                  {(p.packFallback ?? []).map((o) => <Choice key={o.id} radio label={o.label} on={s.fallback === o.id} onClick={() => persist({ ...s, fallback: o.id })} />)}
                </div>
              </>
            )}
            <div style={{ display: 'flex', gap: 10 }}>
              <button className="btn ghost" onClick={() => go(3)}>Back to shelf</button>
              <button className="btn" style={{ flex: 1 }} disabled={(chose !== 'none' && !s.reasons.length) || (!choseGoat && !s.barriers.length) || !packOk} onClick={() => go(5)}>Continue</button>
            </div>
          </section>
        )}

        {step === 5 && s && goat && (
          <section>
            <h1 ref={headingRef} tabIndex={-1}>About the GOAT listing</h1>
            <div className="card" style={{ display: 'flex', gap: 12, alignItems: 'center', padding: 12, margin: '8px 0 16px' }}>
              <Bottle tint={goat.tint} goat label="GOAT" size={52} />
              <div className="small">{goat.title}<br /><b>₹{goat.sp}</b> <s className="muted">₹{goat.mrp}</s> · {goat.packMl} ml</div>
            </div>
            <h2 style={{ fontSize: '1rem' }} id="q-value">GOAT Bond Repair {p.category} is ₹{goat.sp} for {goat.packMl} ml. How does that price feel?</h2>
            <div className="scale" role="radiogroup" aria-labelledby="q-value">
              {p.scale.map((v) => (
                <button key={v.v} type="button" role="radio" aria-checked={s.value === v.v} onClick={() => persist({ ...s, value: v.v })}>
                  <b>{v.v}</b>{v.label}
                </button>
              ))}
            </div>
            <h2 style={{ fontSize: '1rem' }} id="q-clarity">{p.clarity.prompt}</h2>
            <div className="choice-list" role="radiogroup" aria-labelledby="q-clarity">
              {p.clarity.options.map((o) => <Choice key={o.id} radio label={o.label} on={s.clarity === o.id} onClick={() => persist({ ...s, clarity: o.id })} />)}
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button className="btn ghost" onClick={() => go(4)}>Back</button>
              <button className="btn" style={{ flex: 1 }} disabled={!s.value || !s.clarity} onClick={() => go(6)}>Continue</button>
            </div>
          </section>
        )}

        {step === 6 && s && (
          <section>
            <h1 ref={headingRef} tabIndex={-1}>Anything else?</h1>
            <label htmlFor="fb" className="muted small">Optional. What would make you more likely to try GOAT? Please leave out personal or health details.</label>
            <textarea id="fb" rows={4} maxLength={600} value={s.feedback} onChange={(e) => persist({ ...s, feedback: e.target.value })} style={{ margin: '8px 0 4px' }} />
            <div className="tiny muted" style={{ textAlign: 'right', marginBottom: 14 }}>{s.feedback.length}/600</div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button className="btn ghost" onClick={() => go(5)} disabled={busy}>Back</button>
              <button className="btn" style={{ flex: 1 }} onClick={submit} disabled={busy}>{busy ? <span className="spinner" aria-label="Sending" /> : 'Submit answers'}</button>
            </div>
          </section>
        )}

        {step === 7 && !withdrawn && (
          <section>
            <h1 ref={headingRef} tabIndex={-1}>Thank you. Your answers are in.</h1>
            <p>That was a simulated shelf, so nothing was bought.</p>
            <div className="card" style={{ margin: '14px 0' }}>
              <h2 style={{ fontSize: '1.05rem' }}>Curious about bond repair?</h2>
              <p className="small muted">GOAT Decode explains the product in plain language, and says clearly what is not known.</p>
              <Link className="btn" href={`/decode/${p.decodeProduct}?src=${p.demo ? 'demo' : 'study'}`}>Open GOAT Decode</Link>
            </div>
            {p.demo && (
              <div className="card" style={{ margin: '0 0 14px', background: '#eef3ee' }}>
                <h2 style={{ fontSize: '1.05rem' }}>See your answer land</h2>
                <p className="small muted">Your choice is already in the Consumer Pulse demo, next to the sample shoppers.</p>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <Link className="btn" href={`/pulse/demo?study=${p.studyId}`}>Open Pulse demo</Link>
                  <Link className="btn ghost" href="/demo?step=4">Back to the tour</Link>
                </div>
              </div>
            )}
            <p className="small muted">Changed your mind about sharing? <button className="linkbtn" onClick={withdraw} disabled={busy}>Delete my answers</button></p>
          </section>
        )}
        {step === 7 && withdrawn && (
          <section className="empty">
            <h1 ref={headingRef} tabIndex={-1}>Your answers were deleted</h1>
            <p className="muted">Nothing from your session remains in the study.</p>
            <button className="btn ghost" onClick={restart}>Take the study again</button>
          </section>
        )}
      </div>
    </main>
  );
}
