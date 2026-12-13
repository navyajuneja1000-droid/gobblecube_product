import { NextResponse } from 'next/server';
import { dbConfigured, databaseVar, db } from '@/lib/db';
import { brandAuthConfigured } from '@/lib/security';

export const dynamic = 'force-dynamic';

// Reports only whether each piece is configured and working. Never returns values.
export async function GET() {
  const out: Record<string, unknown> = {
    database_configured: dbConfigured(),
    database_variable: databaseVar(),
    database_reachable: false,
    brand_password_set: Boolean(process.env.BRAND_PASSWORD),
    session_secret_ok: Boolean(process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16),
    brand_login_ready: brandAuthConfigured(),
    ai_summaries: Boolean(process.env.ANTHROPIC_API_KEY),
    version: (process.env.VERCEL_GIT_COMMIT_SHA || 'local').slice(0, 7),
  };
  if (dbConfigured()) {
    try {
      const s = await db();
      await s`select 1`;
      out.database_reachable = true;
    } catch (e) {
      out.database_error = e instanceof Error ? e.message.replace(/postgres(ql)?:\/\/\S+/g, '[url hidden]').slice(0, 160) : 'unknown';
    }
  }
  out.ok = out.database_reachable === true && out.brand_login_ready === true;
  return NextResponse.json(out, { headers: { 'Cache-Control': 'no-store' } });
}
