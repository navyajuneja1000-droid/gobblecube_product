'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import Bottle from '@/components/Bottle';
import type { DecodeProduct, Fact } from '@/lib/decode';

type Ans = { logId: string; kind: 'answer' | 'safety' | 'unknown'; question: string | null; facts: Fact[]; ai: string | null; asked: string };
const LABEL = { brief: 'From GOAT’s brand brief', general: 'General haircare info', unknown: 'Not known to us' };

type Route = { id: string; label: string; entries: string[] };
export default function Decode({ product, pair, faqs, intents, concerns, reviewed, source, aiEnabled }: {
  product: DecodeProduct; pair: { slug: string; name: string } | null; faqs: { id: string; question: string }[]; intents: Route[]; concerns: Route[];
  reviewed: string; source: string; aiEnabled: boolean;
}) {
  const sp = useSearchParams();
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Ans[]>([]);
  const [voted, setVoted] = useState<Record<string, boolean>>({});
  const logged = useRef(false);
  const ansRef = useRef<HTMLDivElement>(null);
  const demo = sp.get('src') === 'demo';
  const [intent, setIntent] = useState<string | null>(null);

  useEffect(() => {
    if (logged.current) return;
    logged.current = true;
    const src = sp.get('src');
    const source = src === 'qr' || src === 'study' || src === 'demo' ? src : 'link';
    fetch('/api/decode/open', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ product: product.slug, source }) }).catch(() => {});
  }, [sp, product.slug]);

  async function fetchAnswer(body: { question?: string; entryId?: string }, shown: string): Promise<Ans> {
    const res = await fetch('/api/decode/ask', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ product: product.slug, demo, ...body }) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data?.error?.message || 'Could not get an answer. Please try again.');
    return { ...data, asked: shown };
  }

  async function ask(body: { question?: string; entryId?: string }, shown: string) {
    if (busy) return;
    setBusy(true); setErr(null);
    try {
      const a = await fetchAnswer(body, shown);
      setAnswers((x) => [a, ...x].slice(0, 6));
      setQ('');
      requestAnimationFrame(() => ansRef.current?.focus());
    } catch (e) {
      setErr(e instanceof TypeError ? 'You seem to be offline. Please try again.' : (e as Error).message);
    } finally { setBusy(false); }
  }

  async function askMany(entries: string[]) {
    if (busy || !entries.length) return;
    setBusy(true); setErr(null);
    try {
      const got: Ans[] = [];
      for (const id of entries) got.push(await fetchAnswer({ entryId: id }, faqs.find((f) => f.id === id)?.question || id));
      setAnswers((x) => [...got, ...x].slice(0, 6));
      requestAnimationFrame(() => ansRef.current?.focus());
    } catch (e) {
      setErr(e instanceof TypeError ? 'You seem to be offline. Please try again.' : (e as Error).message);
    } finally { setBusy(false); }
  }

  async function vote(logId: string, helpful: boolean) {
    setVoted((v) => ({ ...v, [logId]: helpful }));
    fetch('/api/decode/feedback', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ logId, helpful }) }).catch(() => {});
  }

  return (
    <main>
      <div className="decode-head">
        <div className="narrow">
          <div className="topbar" style={{ padding: '0 0 14px' }}><span className="logo" style={{ color: '#f3efe6' }}>GOAT.<small style={{ color: '#c9d6cc' }}>Decode</small></span></div>
          <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
            <div style={{ background: 'rgba(255,255,255,.08)', borderRadius: 14, padding: 8 }}><Bottle tint="#2f5a45" goat label="GOAT" size={70} /></div>
            <div>
              <div className="eyebrow" style={{ color: '#c9d6cc' }}>Product explained</div>
              <h1 style={{ fontSize: '1.7rem' }}>{product.name}</h1>
              <div className="small muted">{product.pack} · MRP ₹{product.mrp} · sulphate-free</div>
              <div className="tiny muted">Proposed app price ₹{product.sp}, same as GOAT&apos;s website average</div>
            </div>
          </div>
        </div>
      </div>

      <div className="narrow" style={{ paddingTop: 20, paddingBottom: 40 }}>
        <section className="card" style={{ marginBottom: 16 }}>
          <h2 style={{ fontSize: '1.1rem' }}>In one line</h2>
          <p style={{ margin: 0 }}>A sulphate-free {product.name.toLowerCase().includes('conditioner') ? 'conditioner' : 'shampoo'} for damaged hair, built on GOAT&apos;s rice-protein + peptide bond repair complex.</p>
          <p className="tiny muted" style={{ margin: '8px 0 0' }}>On GOAT&apos;s website: rated {product.rating}/5, and {Math.round(product.repeat * 100)}% of buyers re-order within 90 days.</p>
        </section>

        <section aria-labelledby="why-h" style={{ marginBottom: 18 }}>
          <h2 id="why-h" style={{ fontSize: '1.1rem' }}>What brings you here?</h2>
          <div className="chips" role="group" aria-label="What brings you here">
            {intents.map((i) => (
              <button key={i.id} type="button" className="chip" aria-pressed={intent === i.id} disabled={busy}
                onClick={() => { setIntent(i.id); if (i.entries.length) askMany(i.entries); }}>{i.label}</button>
            ))}
          </div>
          {intent === 'concern' && (
            <div className="card" style={{ padding: 14 }}>
              <div className="small" style={{ marginBottom: 6 }}><b>What&apos;s your main concern?</b> We&apos;ll tell you honestly if this isn&apos;t the right product.</div>
              <div className="chips" role="group" aria-label="Main hair concern">
                {concerns.map((c) => <button key={c.id} type="button" className="chip" disabled={busy} onClick={() => askMany(c.entries)}>{c.label}</button>)}
              </div>
              <div className="tiny muted">We can&apos;t diagnose hair or scalp conditions. Please don&apos;t share health details here.</div>
            </div>
          )}
        </section>

        <section aria-labelledby="ask-h">
          <h2 id="ask-h" style={{ fontSize: '1.1rem' }}>Or ask in your own words</h2>
          <form onSubmit={(e) => { e.preventDefault(); if (q.trim().length >= 2) ask({ question: q.trim() }, q.trim()); }} style={{ display: 'flex', gap: 8 }}>
            <label htmlFor="q" className="sr-only">Your question</label>
            <input id="q" type="text" value={q} maxLength={300} onChange={(e) => setQ(e.target.value)} placeholder="e.g. Is it safe for coloured hair?" autoComplete="off" />
            <button className="btn" disabled={busy || q.trim().length < 2} aria-label="Ask">{busy ? <span className="spinner" /> : 'Ask'}</button>
          </form>
          <details style={{ margin: '10px 0' }}>
            <summary className="small">See all {faqs.length} common questions</summary>
            <div className="chips" aria-label="Common questions">
              {faqs.map((f) => <button key={f.id} type="button" className="chip" disabled={busy} onClick={() => ask({ entryId: f.id }, f.question)}>{f.question}</button>)}
            </div>
          </details>
          <div className="tiny muted">Please don&apos;t type personal or health details.</div>
          {err && <div className="notice err" role="alert">{err}</div>}
        </section>

        <div ref={ansRef} tabIndex={-1} aria-live="polite" style={{ outline: 'none' }}>
          {answers.map((a) => (
            <article key={a.logId} className="card" style={{ marginTop: 12 }}>
              <div className="eyebrow">You asked</div>
              <h3>{a.asked}</h3>
              {a.kind === 'safety' && <div className="notice" style={{ marginBottom: 8 }}>This needs a professional, not a product page.</div>}
              {a.ai && <p style={{ marginTop: 6 }}>{a.ai}</p>}
              {a.ai && <div className="tiny muted">AI-written summary of the approved facts below. The facts are the source of truth.</div>}
              <div className="facts">
                {a.facts.map((f, i) => (
                  <div key={i} className={`fact ${f.provenance}`}><span className="src">{LABEL[f.provenance]}</span>{f.text}</div>
                ))}
              </div>
              {a.kind !== 'unknown' && (
                <div className="small" style={{ marginTop: 10, display: 'flex', gap: 8, alignItems: 'center' }}>
                  {voted[a.logId] === undefined ? (
                    <>Was this helpful?
                      <button className="btn ghost small" onClick={() => vote(a.logId, true)}>Yes</button>
                      <button className="btn ghost small" onClick={() => vote(a.logId, false)}>No</button></>
                  ) : <span className="muted">Thanks for the feedback.</span>}
                </div>
              )}
            </article>
          ))}
        </div>

        {pair && (
          <section className="card" style={{ marginTop: 18, background: '#eef3ee' }}>
            <h2 style={{ fontSize: '1rem' }}>Part of the Bond Repair range</h2>
            <p className="small" style={{ margin: '0 0 8px' }}>The range also includes the {pair.name}. Use it only if you need that step.</p>
            <Link href={`/decode/${pair.slug}?src=${demo ? 'demo' : 'link'}`} className="small">Decode the {pair.name}</Link>
          </section>
        )}

        {demo && (
          <div style={{ marginTop: 18, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <Link className="btn" href="/demo?step=5">Next: see it in Pulse</Link>
            <Link className="btn ghost" href="/demo?step=4">Back to the tour</Link>
          </div>
        )}
        <footer className="tiny muted" style={{ marginTop: 24 }}>
          Answers use approved facts only. Source: {source}. Last reviewed {reviewed}.
          {aiEnabled ? ' Short summaries are AI-written from those facts.' : ''} Not medical advice. Prototype: not an official GOAT page.{' '}
          <Link href="/privacy">Privacy</Link>
        </footer>
      </div>
    </main>
  );
}
