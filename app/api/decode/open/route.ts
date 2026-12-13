import { z } from 'zod';
import { handler, json, fail, limited, readJson } from '@/lib/http';
import { DECODE_PRODUCTS } from '@/lib/decode';
import { db } from '@/lib/db';
import { newId } from '@/lib/security';

const Body = z.object({ product: z.string().max(64), source: z.enum(['qr', 'link', 'study', 'demo']) });

export const POST = handler(async (req: Request) => {
  if (await limited('decodeopen', 30)) return fail(429, 'rate_limited', 'Too many requests.');
  const parsed = Body.safeParse(await readJson(req));
  if (!parsed.success || !DECODE_PRODUCTS.some((p) => p.slug === parsed.data.product)) return fail(400, 'invalid', 'Invalid request.');
  const s = await db();
  await s`insert into decode_logs (id, product_slug, source, kind, is_demo) values (${newId(10)}, ${parsed.data.product}, ${parsed.data.source}, 'open', ${parsed.data.source === 'demo'})`;
  return json({ ok: true });
});
