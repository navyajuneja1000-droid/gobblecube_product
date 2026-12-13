import Link from 'next/link';
export default function NotFound() {
  return (
    <main className="narrow empty" style={{ paddingTop: 80 }}>
      <h1>Page not found</h1>
      <p className="muted">The link may be old or mistyped.</p>
      <Link className="btn" href="/">Go to Growth Lab</Link>
    </main>
  );
}
