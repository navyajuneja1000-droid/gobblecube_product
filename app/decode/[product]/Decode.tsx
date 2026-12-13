'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import Bottle from '@/components/Bottle';
import type { DecodeProduct, Fact } from '@/lib/decode';

type Ans = { logId: string; kind: 'answer' | 'safety' | 'unknown'; question: string | null; facts: Fact[]; ai: string | null; asked: string };
const LABEL = { brief: 'From GOAT’s brand brief', general: 'General haircare info', unknown: 'Not known to us' };

export default function Decode({ product, pair, faqs, reviewed, source, aiEnabled }: {
  product: DecodeProduct; pair: { slug: string; name: string } | null; faqs: { id: string; question: string }[];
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

  useEffect(() => {
    if (logged.current) return;
    logged.current = true;
    const src = sp.get('src');
    const source = src === 'qr' || src === 'study' ? src : 'link';
    fetch('/api/decode/open', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ product: product.slug, source }) }).catch(() => {});
  }, [sp, product.slug]);

  async function ask(body: { question?: string; entryId?: string }, shown: string) {
    if (busy) return;
    setBusy(true); setErr(null);
    try {
      const res = await fetch('/api/decode/ask', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ product: product.slug, ...body }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error?.message || 'Could not get an answer. Please try again.');
      setAnswers((a) => [{ ...data, asked: shown }, ...a].slice(0, 6));
      setQ('');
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

        <section aria-labelledby="ask-h">
          <h2 id="ask-h" style={{ fontSize: '1.1rem' }}>Ask a question</h2>
          <form onSubmit={(e) => { e.preventDefault(); if (q.trim().length >= 2) ask({ question: q.trim() }, q.trim()); }} style={{ display: 'flex', gap: 8 }}>
            <label htmlFor="q" className="sr-only">Your question</label>
            <input id="q" type="text" value={q} maxLength={300} onChange={(e) => setQ(e.target.value)} placeholder="e.g. Is it safe for coloured hair?" autoComplete="off" />
            <button className="btn" disabled={busy || q.trim().length < 2} aria-label="Ask">{busy ? <span className="spinner" /> : 'Ask'}</button>
          </form>
          <div className="chips" aria-label="Common questions">
            {faqs.map((f) => <button key={f.id} type="button" className="chip" disabled={busy} onClick={() => ask({ entryId: f.id }, f.question)}>{f.question}</button>)}
          </div>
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
            <Link href={`/decode/${pair.slug}?src=link`} className="small">Decode the {pair.name}</Link>
          </section>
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
