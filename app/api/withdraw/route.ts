import { z } from 'zod';
import { handler, json, fail, limited, readJson } from '@/lib/http';
import { authParticipant } from '@/lib/participant';
import { db } from '@/lib/db';

const Body = z.object({ sessionId: z.string().max(64), token: z.string().max(128) });

export const POST = handler(async (req: Request) => {
  if (await limited('withdraw', 10)) return fail(429, 'rate_limited', 'Too many attempts.');
  const parsed = Body.safeParse(await readJson(req));
  if (!parsed.success) return fail(400, 'invalid', 'Invalid request.');
  const a = await authParticipant(parsed.data.sessionId, parsed.data.token);
  if (!a) return fail(404, 'no_session', 'Nothing to delete: this response was not found.');
  const s = await db();
  await s`delete from events where session_id = ${a.p.id}`;
  await s`delete from participants where id = ${a.p.id}`; // cascades to responses
  return json({ ok: true });
});
