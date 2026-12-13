import { z } from 'zod';
import { handler, json, fail, limited, readJson } from '@/lib/http';
import { db } from '@/lib/db';

const Body = z.object({ logId: z.string().max(32), helpful: z.boolean() });

export const POST = handler(async (req: Request) => {
  if (await limited('decodefb', 40)) return fail(429, 'rate_limited', 'Too many requests.');
  const parsed = Body.safeParse(await readJson(req));
  if (!parsed.success) return fail(400, 'invalid', 'Invalid feedback.');
  const s = await db();
  const r = await s`update decode_logs set helpful = ${parsed.data.helpful} where id = ${parsed.data.logId} and helpful is null returning id`;
  return json({ ok: true, recorded: r.length > 0 });
});
