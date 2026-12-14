import type { Metadata } from 'next';
import { STUDIES } from '@/lib/catalog';
import { dbConfigured } from '@/lib/db';
import Dashboard from '../Dashboard';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Consumer Pulse demo · GOAT Growth Lab' };

export default async function Page({ searchParams }: { searchParams: Promise<{ study?: string }> }) {
  if (!dbConfigured()) return <main className="narrow" style={{ paddingTop: 60 }}><h1>Demo unavailable</h1><p className="muted">The database is not connected on this deployment.</p></main>;
  const { study } = await searchParams;
  return <Dashboard readOnly initialStudy={study} studies={STUDIES.map((s) => ({ id: s.id, name: s.name, category: s.category, short: s.short }))} />;
}
