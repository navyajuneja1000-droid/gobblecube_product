import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { Suspense } from 'react';
import Decode from './Decode';
import { DECODE_PRODUCTS, KB, KB_REVIEWED, KB_SOURCE, INTENTS, CONCERN_ROUTES } from '@/lib/decode';

export function generateStaticParams() { return DECODE_PRODUCTS.map((p) => ({ product: p.slug })); }
export const dynamicParams = false;
export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'GOAT Decode' };

export default async function Page({ params }: { params: Promise<{ product: string }> }) {
  const { product } = await params;
  const p = DECODE_PRODUCTS.find((x) => x.slug === product);
  if (!p) notFound();
  const pair = DECODE_PRODUCTS.find((x) => x.slug === p.pairsWith);
  return (
    <Suspense>
    <Decode
      product={p}
      pair={pair ? { slug: pair.slug, name: pair.name } : null}
      faqs={KB.map((k) => ({ id: k.id, question: k.question }))}
      intents={INTENTS}
      concerns={CONCERN_ROUTES}
      reviewed={KB_REVIEWED}
      source={KB_SOURCE}
      aiEnabled={Boolean(process.env.ANTHROPIC_API_KEY)}
    />
    </Suspense>
  );
}
