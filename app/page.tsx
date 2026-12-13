import Link from 'next/link';
import Logo from '@/components/Logo';
import Bottle from '@/components/Bottle';
import { STUDIES } from '@/lib/catalog';

export default function Home() {
  return (
    <main>
      <div className="wrap">
        <header className="topbar">
          <Logo />
          <Link className="btn ghost small" href="/pulse">Brand sign in</Link>
        </header>

        <section className="hero">
          <div>
            <div className="eyebrow">Prototype for the GOAT quick-commerce launch</div>
            <h1>Find out why shoppers pick, or skip, GOAT before spending on stock and ads.</h1>
            <p className="muted">
              The launch plan puts Bond Repair Shampoo and Conditioner on three apps. The data shows where to play. It cannot show
              whether a shopper who has never heard of GOAT will choose it on a crowded shelf. Growth Lab tests that cheaply, then
              feeds every answer back to the brand.
            </p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 16 }}>
              <Link className="btn" href={`/s/${STUDIES[0].id}`}>Try the shopper study</Link>
              <Link className="btn ghost" href="/decode/bond-repair-shampoo?src=link">Open GOAT Decode</Link>
            </div>
          </div>
          <div className="card" style={{ display: 'flex', justifyContent: 'center', gap: 12, background: '#efeadf' }}>
            <Bottle tint="#1f3d2f" goat label="GOAT" size={110} badge="250 ml" />
            <Bottle tint="#2f5a45" goat label="GOAT" size={96} badge="200 ml" />
          </div>
        </section>

        <section className="loop">
          <div className="card">
            <div className="step-n">01</div>
            <h3>Shelf Simulator</h3>
            <p className="small muted">Shoppers search a realistic shelf of real rival listings from the case data. Each person is randomly shown one version of the GOAT listing. Nothing else changes, so a difference in picks points to the listing.</p>
            <Link href={`/s/${STUDIES[0].id}`} className="small">Shampoo study</Link> · <Link href={`/s/${STUDIES[1].id}`} className="small">Conditioner study</Link>
          </div>
          <div className="card">
            <div className="step-n">02</div>
            <h3>GOAT Decode</h3>
            <p className="small muted">A QR on the pack or listing opens plain answers about bond repair, price and routine. Every answer shows whether it comes from the brand brief, general haircare knowledge, or is simply unknown.</p>
            <Link href="/decode/bond-repair-shampoo?src=link" className="small">Shampoo</Link> · <Link href="/decode/bond-repair-conditioner?src=link" className="small">Conditioner</Link> · <Link href="/qr" className="small">QR codes</Link>
          </div>
          <div className="card">
            <div className="step-n">03</div>
            <h3>Consumer Pulse</h3>
            <p className="small muted">The brand sees choice share by version with honest error ranges, what stopped people choosing GOAT, the questions Decode could not answer, and the next test each objection points to.</p>
            <Link href="/pulse" className="small">Brand workspace (password)</Link>
          </div>
        </section>

        <section className="notice info" style={{ marginBottom: 10 }}>
          <b>What this is and is not.</b> A working research prototype. It is not connected to Blipto, Instakit, Zepkit or GOAT systems,
          and nothing here is a real purchase. Rival listings are real rows from the case dataset with brand names anonymised as supplied.
          GOAT product facts come only from the founder&apos;s brand brief. Pack drawings are illustrations.
        </section>

        <footer className="footer">
          GOAT Growth Lab prototype by Navya Juneja for the GobbleCube Growth CSM case, December 2026.{' '}
          <Link href="/privacy">Privacy and consent</Link>
        </footer>
      </div>
    </main>
  );
}
