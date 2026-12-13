import { NextResponse } from 'next/server';
import { cookies, headers } from 'next/headers';
import { rateLimit, verifyBrandCookie, BRAND_COOKIE } from './security';
import { dbConfigured } from './db';

export const json = (data: unknown, status = 200) =>
  NextResponse.json(data, { status, headers: { 'Cache-Control': 'no-store' } });

export const fail = (status: number, code: string, message: string) => json({ error: { code, message } }, status);

export async function clientKey() {
  const h = await headers();
  return (h.get('x-forwarded-for') || h.get('x-real-ip') || 'local').split(',')[0].trim();
}

export async function limited(scope: string, limit = 40, windowMs = 60_000) {
  return !rateLimit(`${scope}:${await clientKey()}`, limit, windowMs);
}

export async function isBrand() {
  const c = await cookies();
  return verifyBrandCookie(c.get(BRAND_COOKIE)?.value);
}

export async function readJson(req: Request, maxBytes = 8_000): Promise<unknown> {
  const text = await req.text();
  if (text.length > maxBytes) throw new Error('TOO_LARGE');
  return JSON.parse(text);
}

// Wrap a handler so unexpected errors never leak internals.
export function handler<T extends unknown[]>(fn: (...args: T) => Promise<Response>) {
  return async (...args: T) => {
    if (!dbConfigured()) return fail(503, 'not_configured', 'The study database is not connected yet.');
    try {
      return await fn(...args);
    } catch (e) {
      const msg = e instanceof Error ? e.message : '';
      if (msg === 'TOO_LARGE') return fail(413, 'too_large', 'That request was too large.');
      if (e instanceof SyntaxError) return fail(400, 'bad_json', 'The request could not be read.');
      console.error('[api]', e);
      return fail(500, 'server_error', 'Something went wrong on our side. Please try again.');
    }
  };
}
