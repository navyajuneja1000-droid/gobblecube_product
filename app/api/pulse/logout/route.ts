import { NextResponse } from 'next/server';
import { BRAND_COOKIE } from '@/lib/security';
export async function POST() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(BRAND_COOKIE, '', { httpOnly: true, sameSite: 'strict', path: '/', maxAge: 0 });
  return res;
}
