import type { Metadata } from 'next';
import { isBrand } from '@/lib/http';
import { brandAuthConfigured } from '@/lib/security';
import { dbConfigured } from '@/lib/db';
import { STUDIES } from '@/lib/catalog';
import Login from './Login';
import Dashboard from './Dashboard';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Consumer Pulse · GOAT Growth Lab' };

export default async function Page() {
  if (!brandAuthConfigured() || !dbConfigured()) {
    return (
      <main className="narrow" style={{ paddingTop: 60 }}>
        <h1>Consumer Pulse is not set up yet</h1>
        <p className="muted">This deployment is missing its database connection or brand password. See the README for the environment variables.</p>
      </main>
    );
  }
  if (!(await isBrand())) return <Login />;
  return <Dashboard studies={STUDIES.map((s) => ({ id: s.id, name: s.name, category: s.category, short: s.short }))} />;
}
