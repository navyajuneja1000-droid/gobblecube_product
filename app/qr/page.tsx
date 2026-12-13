import { headers } from 'next/headers';
import QRCode from 'qrcode';
import type { Metadata } from 'next';
import Logo from '@/components/Logo';
import { STUDIES } from '@/lib/catalog';
import { DECODE_PRODUCTS } from '@/lib/decode';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'QR codes · GOAT Growth Lab' };

export default async function Page() {
  const h = await headers();
  const host = h.get('x-forwarded-host') || h.get('host') || 'localhost:3000';
  const proto = h.get('x-forwarded-proto') || (host.startsWith('localhost') ? 'http' : 'https');
  const base = `${proto}://${host}`;
  const items = [
    ...DECODE_PRODUCTS.map((p) => ({ title: `Decode · ${p.name}`, note: 'For the pack or listing image', url: `${base}/decode/${p.slug}?src=qr` })),
    ...STUDIES.map((s) => ({ title: `Shopper study · ${s.category}`, note: 'For recruiting shoppers', url: `${base}/s/${s.id}` })),
  ];
  const svgs = await Promise.all(items.map((i) => QRCode.toString(i.url, { type: 'svg', margin: 1, color: { dark: '#1f3d2f', light: '#ffffff' } })));
  return (
    <main className="wrap" style={{ paddingBottom: 40 }}>
      <header className="topbar"><Logo /></header>
      <h1>QR codes</h1>
      <p className="muted">Scan with a phone camera. Decode codes are tagged so the brand can count QR opens separately from link opens.</p>
      <div className="grid g4" style={{ marginTop: 16 }}>
        {items.map((i, k) => (
          <div key={i.url} className="card" style={{ textAlign: 'center' }}>
            <div style={{ maxWidth: 200, margin: '0 auto' }} dangerouslySetInnerHTML={{ __html: svgs[k] }} role="img" aria-label={`QR code for ${i.title}`} />
            <h3 style={{ marginTop: 10 }}>{i.title}</h3>
            <div className="tiny muted">{i.note}</div>
            <a className="tiny" href={i.url} style={{ wordBreak: 'break-all' }}>{i.url.replace(/^https?:\/\//, '')}</a>
          </div>
        ))}
      </div>
    </main>
  );
}
