import Link from 'next/link';
import type { Metadata } from 'next';
import Logo from '@/components/Logo';
import Bottle from '@/components/Bottle';

export const metadata: Metadata = { title: '2-minute tour · GOAT Growth Lab' };
export const dynamic = 'force-dynamic';

const STEPS = ['The launch call', 'What data can’t tell us', 'Try the shelf', 'Ask Decode', 'See the evidence', 'The decision'];

const MAP = [
  ['Repair demand is growing (searches +59–64% on last year), but GOAT’s bond technology is not unique on the shelf', 'Shampoo listing test: benefit-led vs technology-led title, same price and pack', 'Which title to launch with'],
  ['The conditioner sits about 43% above what shoppers spend per 100 ml on repair conditioner; the riskiest call in the plan', 'Conditioner price test: ₹469 (website) vs ₹399 test price, same listing', 'Keep the website price, or check margin for a lower app price'],
  ['GOAT’s ratings and repeat come from its own website, not from app shoppers who have never heard of it', 'Every shopper who skips GOAT says why: unknown brand, price, unclear, not noticed, pack', 'Which fix comes first: trust, clarity, price or visibility'],
  ['No first-party data from quick commerce: platforms keep the customer', 'GOAT Decode by QR: consented questions, helpful votes and unanswered gaps', 'Which answers to add to the listing and pack copy'],
  ['A rival’s 100 ml bond-repair shampoo sells about twice the bottles of its 250 ml, but GOAT’s 250 ml is already cheaper than that rival’s', 'Pack-size test: 250 ml alone vs 250 ml plus a hypothetical 100 ml at ₹219, same rivals', 'Whether a 100 ml is worth costing: does it add GOAT buyers or just move them'],
  ['Rosemary and a second conditioner wait until they earn a slot', 'Pulse tracks evidence by product and version over time', 'Whether each next product has its own case: demand, buyers, margin'],
];

export default async function Tour({ searchParams }: { searchParams: Promise<{ step?: string }> }) {
  const raw = Number((await searchParams).step || '1');
  const step = Number.isInteger(raw) && raw >= 1 && raw <= STEPS.length ? raw : 1;
  const nav = (n: number) => `/demo?step=${n}`;
  return (
    <main className="wrap" style={{ paddingBottom: 50 }}>
      <header className="topbar">
        <Logo />
        <Link className="small" href="/">Exit tour</Link>
      </header>
      <nav aria-label="Tour steps" className="tour-steps">
        {STEPS.map((s, i) => (
          <Link key={s} href={nav(i + 1)} aria-current={step === i + 1 ? 'step' : undefined} className={`tour-step${step === i + 1 ? ' on' : ''}${step > i + 1 ? ' done' : ''}`}>
            <span className="n">{i + 1}</span><span className="l">{s}</span>
          </Link>
        ))}
      </nav>

      <section className="tour-body">
        {step === 1 && (
          <div className="tour-grid">
            <div>
              <div className="eyebrow">Step 1 · The launch call</div>
              <h1>Launch bond repair on all three apps. Pilot a 100 ml on Zepkit, if it pays.</h1>
              <p>From six months of sales and search data across the three apps, the recommendation is to enter the repair need with GOAT&apos;s two proven repair products, at the same price shoppers pay on GOAT&apos;s website.</p>
              <ul className="small">
                <li>Repair is growing on last year, not just this quarter: repair shampoo +22% (+16% on products that sold in both quarters), with fewer sponsored results than hairfall.</li>
                <li>These two products already make 50% of GOAT&apos;s revenue (rated 4.5 and 4.4, 31% and 27% re-order within 90 days).</li>
                <li>Shampoo slot 2: a 100 ml Bond Repair at ₹219 as a conditional pilot on Zepkit, only if it adds buyers and the pack makes money. Rosemary waits; the second conditioner slot stays open.</li>
              </ul>
            </div>
            <div className="card tour-packs">
              {[['Shampoo', '250 ml', 599, 509, '#1f3d2f'], ['Conditioner', '200 ml', 549, 469, '#2f5a45']].map(([n, p, m, s, t]) => (
                <div key={n as string} style={{ textAlign: 'center' }}>
                  <Bottle tint={t as string} goat label="GOAT" size={84} badge={p as string} />
                  <div className="small"><b>{n}</b> · {p}</div>
                  <div className="metric" style={{ fontSize: '1.5rem' }}>₹{s}</div>
                  <div className="tiny muted">MRP ₹{m}</div>
                </div>
              ))}
              <div className="tiny muted" style={{ gridColumn: '1 / -1' }}>Pack drawings are illustrations, not GOAT artwork.</div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div>
            <div className="eyebrow">Step 2 · What data can&apos;t tell us</div>
            <h1>Sales data picks where to play. It can&apos;t say if shoppers will pick GOAT.</h1>
            <p className="muted">Each open question from the launch analysis maps to a test Growth Lab runs, and the decision it settles.</p>
            <div className="scroll-x">
              <table className="table map-table">
                <thead><tr><th>Open question from the analysis</th><th>How Growth Lab tests it</th><th>Decision it settles</th></tr></thead>
                <tbody>{MAP.map((r) => <tr key={r[0]}><td>{r[0]}</td><td>{r[1]}</td><td><b>{r[2]}</b></td></tr>)}</tbody>
              </table>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="tour-grid">
            <div>
              <div className="eyebrow">Step 3 · Try the shelf</div>
              <h1>Shop like a customer for 60 seconds.</h1>
              <p>You&apos;ll see a search result of real rival listings from the case data plus GOAT, in shuffled order. You&apos;re randomly given one version of the GOAT listing. Pick what you&apos;d buy, or nothing.</p>
              <p className="small muted">This is a demo run: your answers are saved as demo data and show up in the Pulse demo, never in real research. Shoppers in a real study never see this page or the hypotheses.</p>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <Link className="btn" href="/s/shampoo-copy-v1?demo=1">Shampoo listing test</Link>
                <Link className="btn ghost" href="/s/conditioner-price-v1?demo=1">Conditioner price test</Link>
                <Link className="btn ghost" href="/s/shampoo-pack-v1?demo=1">Shampoo pack-size test</Link>
              </div>
            </div>
            <div className="card small">
              <b>What you won&apos;t be told during the run</b>
              <p className="muted" style={{ margin: '6px 0 0' }}>Which version you got, what we expect, or that GOAT is the brand under test. Leading questions would bias the answer. You&apos;ll see your result in step 5.</p>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="tour-grid">
            <div>
              <div className="eyebrow">Step 4 · Ask Decode</div>
              <h1>The QR on the pack answers the doubts that stop a first purchase.</h1>
              <p>Quick-commerce apps keep the customer. A QR on the pack or listing image gives GOAT a consented line to shoppers after purchase. Every answer is labelled as from the brand brief, general haircare info, or not known. Health questions go to a professional.</p>
              <p className="small muted">Try asking something it shouldn&apos;t answer, like &ldquo;is it vegan&rdquo; or &ldquo;will it cure hair loss&rdquo;.</p>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <Link className="btn" href="/decode/bond-repair-shampoo?src=demo">Open GOAT Decode</Link>
                <Link className="btn ghost" href="/qr">QR codes for your phone</Link>
              </div>
            </div>
            <div className="card small">
              <b>Where AI fits</b>
              <p className="muted" style={{ margin: '6px 0 0' }}>Answers come only from an approved fact list, matched deterministically. An optional AI layer rewrites matched facts into one friendly reply; it never adds facts and never sees health questions. Everything works without it.</p>
            </div>
          </div>
        )}

        {step === 5 && (
          <div className="tour-grid">
            <div>
              <div className="eyebrow">Step 5 · See the evidence</div>
              <h1>Pulse turns choices and questions into what to do next.</h1>
              <p>Open the demo dashboard. Your shelf run from step 3 is already in it, next to sample shoppers. Look at three things:</p>
              <ol className="small">
                <li><b>What this means for GOAT:</b> each issue shows evidence, what it means, what to do next and how confident to be.</li>
                <li><b>How often shoppers picked GOAT</b> by version, with honest ranges. No winner is called below 30 per version.</li>
                <li><b>What shoppers asked</b> in Decode, including questions with no approved answer.</li>
              </ol>
              <Link className="btn" href="/pulse/demo">Open the Pulse demo</Link>
            </div>
            <div className="card small">
              <b>Real vs demo</b>
              <p className="muted" style={{ margin: '6px 0 0' }}>This view is public, read-only and shows labelled demo data only. Real research sits in a separate, password-protected brand workspace with export, deletion and study controls.</p>
            </div>
          </div>
        )}

        {step === 6 && (
          <div>
            <div className="eyebrow">Step 6 · The decision</div>
            <h1>What the founder decides with this, before committing stock.</h1>
            <div className="grid g2" style={{ marginTop: 14 }}>
              <div className="card"><h3>Listing title</h3><p className="small">Use the benefit-led title only if it is picked more often and the 95% range of the gap stays above zero, with a gap big enough to matter. 30 shoppers per version is the minimum before reading results, not proof. If there is no clear preference, the test hasn&apos;t settled it: keep either title and test with more shoppers.</p></div>
              <div className="card"><h3>Conditioner price</h3><p className="small">More shoppers picking ₹399 shows preference, not that a cut pays. Before any change, check extra demand against margin per unit, platform terms, promo funding and the website price. Until then, hold ₹469 and stock small. ₹399 is a test price, not the plan.</p></div>
              <div className="card"><h3>100 ml trial pack</h3><p className="small">Cost it only if more shoppers pick a GOAT pack when the 100 ml is on the shelf, not just 250 ml buyers moving down. Even then, packaging, margin, platform terms and manufacturing come first. ₹219 is a test price, not a plan.</p></div>
              <div className="card"><h3>Next products</h3><p className="small">Bond Repair doing well does not release Rosemary or a second conditioner. Each must show its own demand, a distinct reason to buy, margin, ops capacity, and that it adds buyers rather than taking Bond Repair&apos;s.</p></div>
              <div className="card"><h3>Product education</h3><p className="small">Get approved answers for the top Decode gaps and put the most common one on the listing. Cheapest fix on the list.</p></div>
            </div>
            <p className="small muted" style={{ marginTop: 16 }}>Market data → hypothesis → shopper test → decision. Built by Navya Juneja for the GobbleCube Growth CSM case. Not connected to GOAT or any quick-commerce platform.</p>
          </div>
        )}
      </section>

      <div className="tour-nav">
        {step > 1 ? <Link className="btn ghost" href={nav(step - 1)}>Back</Link> : <span />}
        {step < STEPS.length ? <Link className="btn" href={nav(step + 1)}>Next: {STEPS[step]}</Link> : <Link className="btn" href="/">Finish</Link>}
      </div>
    </main>
  );
}
