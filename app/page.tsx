import Link from 'next/link';
import Logo from '@/components/Logo';
import Bottle from '@/components/Bottle';

export default function Home() {
  return (
    <main>
      <div className="wrap">
        <header className="topbar">
          <Logo />
          <Link className="btn ghost small" href="/pulse">Brand workspace (team only)</Link>
        </header>

        <section className="hero">
          <div>
            <div className="eyebrow">GOAT · quick-commerce launch</div>
            <h1>Test the launch plan with shoppers before committing stock.</h1>
            <p className="muted">
              The launch analysis picks bond repair, at website prices, on Blipto, Instakit and Zepkit. Sales data can&apos;t say whether a shopper who has
              never heard of GOAT will understand it, or pay for it, on a crowded app shelf. Growth Lab tests exactly that, then turns the answers into GOAT&apos;s next decision.
            </p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 16 }}>
              <Link className="btn" href="/demo">Take the 2-minute tour</Link>
              <Link className="btn ghost" href="/pulse/demo">Jump to the Pulse demo</Link>
            </div>
          </div>
          <div className="card" style={{ display: 'flex', justifyContent: 'center', gap: 12, background: '#efeadf' }}>
            <Bottle tint="#1f3d2f" goat label="GOAT" size={110} badge="250 ml" />
            <Bottle tint="#2f5a45" goat label="GOAT" size={96} badge="200 ml" />
          </div>
        </section>

        <section className="loop" aria-label="How it works">
          <div className="card">
            <div className="step-n">01 · Test</div>
            <h3>Shelf Simulator</h3>
            <p className="small muted">A realistic search shelf of real rival listings from the case data. Each shopper randomly sees one version of the shelf. Three tests are ready to run: the shampoo title (benefit vs technology), the conditioner price (₹469 vs ₹399), and whether a 100 ml shampoo brings in more GOAT buyers. Results so far are demo data, not real shoppers.</p>
            <Link href="/s/shampoo-copy-v1?demo=1" className="small">Try a demo run</Link> · <Link href="/s/shampoo-pack-v1?demo=1" className="small">Pack-size demo</Link>
          </div>
          <div className="card">
            <div className="step-n">02 · Explain</div>
            <h3>GOAT Decode</h3>
            <p className="small muted">A QR on the pack opens plain answers to the doubts that stop a first purchase. Each answer says if it comes from the brand brief, general haircare info, or is not known. It never guesses.</p>
            <Link href="/decode/bond-repair-shampoo?src=demo" className="small">Ask a question</Link> · <Link href="/qr" className="small">QR codes</Link>
          </div>
          <div className="card">
            <div className="step-n">03 · Decide</div>
            <h3>Consumer Pulse</h3>
            <p className="small muted">Choices, objections and unanswered questions become issues with evidence, meaning, next action and confidence. Demo view is public; real research needs the brand password.</p>
            <Link href="/pulse/demo" className="small">Pulse demo</Link> · <Link href="/pulse" className="small">Brand workspace</Link>
          </div>
        </section>

        <section className="notice info" style={{ marginBottom: 10 }}>
          <b>What this is and is not.</b> A working research prototype built for the GOAT launch case. It is not connected to Blipto, Instakit, Zepkit or GOAT,
          and nothing here is a real purchase. Rival listings are real rows from the case dataset with brand names anonymised as supplied. GOAT facts come only
          from the founder&apos;s brand brief. Pack drawings are illustrations.
        </section>

        <footer className="footer">
          GOAT Growth Lab by Navya Juneja for the GobbleCube Growth CSM case, December 2026. <Link href="/privacy">Privacy and consent</Link>
        </footer>
      </div>
    </main>
  );
}
