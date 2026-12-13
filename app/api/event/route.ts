import { z } from 'zod';
import { handler, json, fail, limited, readJson } from '@/lib/http';
import { authParticipant } from '@/lib/participant';
import { db } from '@/lib/db';
import { getStudy } from '@/lib/catalog';

const Body = z.object({
  sessionId: z.string().max(64).optional(),
  token: z.string().max(128).optional(),
  studyId: z.string().max(64).optional(),
  type: z.enum(['shelf_view', 'product_open', 'consent_declined']),
  productId: z.string().max(64).optional(),
  demo: z.boolean().optional(),
});

export const POST = handler(async (req: Request) => {
  if (await limited('event', 120)) return fail(429, 'rate_limited', 'Slow down a little.');
  const parsed = Body.safeParse(await readJson(req));
  if (!parsed.success) return fail(400, 'invalid', 'Invalid event.');
  const e = parsed.data;
  const s = await db();
  if (e.type === 'consent_declined') {
    if (!e.studyId || !getStudy(e.studyId)) return fail(400, 'invalid', 'Unknown study.');
    await s`insert into events (study_id, type, is_demo) values (${e.studyId}, 'consent_declined', ${e.demo === true})`;
    return json({ ok: true });
  }
  const a = await authParticipant(e.sessionId, e.token);
  if (!a) return fail(401, 'no_session', 'Session not found.');
  if (e.type === 'product_open') {
    const valid = a.p.product_order.includes(e.productId ?? '');
    if (!valid) return fail(400, 'invalid', 'Unknown product.');
  }
  await s`insert into events (session_id, study_id, arm, type, product_id, is_demo)
          values (${a.p.id}, ${a.study.id}, ${a.p.arm}, ${e.type}, ${e.productId ?? null}, ${a.p.is_demo})
          on conflict do nothing`;
  return json({ ok: true });
});
