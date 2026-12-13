'use client';
export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="narrow empty" style={{ paddingTop: 80 }}>
      <h1>Something went wrong</h1>
      <p className="muted">Please try again. If it keeps happening, reload the page.</p>
      <button className="btn" onClick={() => reset()}>Try again</button>
    </main>
  );
}
