import { z } from 'zod';
import { NextResponse } from 'next/server';
import { fail, limited, readJson } from '@/lib/http';
import { brandAuthConfigured, checkPassword, signBrandCookie } from '@/lib/security';

export async function POST(req: Request) {
  if (await limited('login', 8, 5 * 60_000)) return fail(429, 'rate_limited', 'Too many attempts. Try again in a few minutes.');
  if (!brandAuthConfigured()) return fail(503, 'not_configured', 'Brand access is not configured on this deployment.');
  let body: unknown;
  try { body = await readJson(req, 1000); } catch { return fail(400, 'invalid', 'Invalid request.'); }
  const parsed = z.object({ password: z.string().min(1).max(200) }).safeParse(body);
  if (!parsed.success || !checkPassword(parsed.data.password)) return fail(401, 'wrong_password', 'That password is not right.');
  const c = signBrandCookie();
  const res = NextResponse.json({ ok: true });
  res.cookies.set(c.name, c.value, { httpOnly: true, sameSite: 'strict', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: c.maxAge });
  return res;
}
