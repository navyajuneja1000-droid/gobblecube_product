import { z } from 'zod';
import { handler, json, fail, isBrand, readJson } from '@/lib/http';
import { db } from '@/lib/db';

// Brand-side deletion of a single response (e.g. a participant asks by email).
export const POST = handler(async (req: Request) => {
  if (!(await isBrand())) return fail(401, 'unauthorised', 'Please sign in.');
  const p = z.object({ sessionId: z.string().max(64) }).safeParse(await readJson(req));
  if (!p.success) return fail(400, 'invalid', 'Invalid request.');
  const s = await db();
  await s`delete from events where session_id = ${p.data.sessionId}`;
  const r = await s`delete from participants where id = ${p.data.sessionId} returning id`;
  return json({ ok: true, deleted: r.length });
});
