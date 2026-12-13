import { createHash, createHmac, randomBytes, timingSafeEqual } from 'crypto';

export const newId = (bytes = 12) => randomBytes(bytes).toString('base64url');
export const hashToken = (t: string) => createHash('sha256').update(t).digest('hex');

export function safeEqual(a: string, b: string) {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ab.length !== bb.length) return false;
  return timingSafeEqual(ab, bb);
}

const COOKIE = 'goat_brand';
const MAX_AGE_S = 60 * 60 * 12;

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 16) return null;
  return s;
}

export function brandAuthConfigured() {
  return Boolean(process.env.BRAND_PASSWORD && secret());
}

export function signBrandCookie() {
  const s = secret();
  if (!s) throw new Error('AUTH_NOT_CONFIGURED');
  const exp = Math.floor(Date.now() / 1000) + MAX_AGE_S;
  const body = `brand.${exp}`;
  const sig = createHmac('sha256', s).update(body).digest('base64url');
  return { name: COOKIE, value: `${body}.${sig}`, maxAge: MAX_AGE_S };
}

export function verifyBrandCookie(value: string | undefined) {
  const s = secret();
  if (!s || !value) return false;
  const parts = value.split('.');
  if (parts.length !== 3 || parts[0] !== 'brand') return false;
  const exp = Number(parts[1]);
  if (!Number.isFinite(exp) || exp < Date.now() / 1000) return false;
  const expected = createHmac('sha256', s).update(`brand.${parts[1]}`).digest('base64url');
  return safeEqual(expected, parts[2]);
}

export function checkPassword(input: string) {
  const p = process.env.BRAND_PASSWORD;
  if (!p) return false;
  // compare hashes so lengths always match
  return safeEqual(hashToken(input), hashToken(p));
}

export const BRAND_COOKIE = COOKIE;

// Best-effort per-instance rate limiter. Serverless instances do not share memory,
// so this blunts bursts from one client; it is not a hard global limit.
const buckets = new Map<string, { n: number; reset: number }>();
export function rateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || b.reset < now) {
    buckets.set(key, { n: 1, reset: now + windowMs });
    if (buckets.size > 5000) for (const [k, v] of buckets) if (v.reset < now) buckets.delete(k);
    return true;
  }
  b.n += 1;
  return b.n <= limit;
}
