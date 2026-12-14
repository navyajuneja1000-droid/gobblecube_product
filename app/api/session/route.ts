import { z } from 'zod';
import { handler, json, fail, limited, readJson } from '@/lib/http';
import { getStudy, CONSENT_VERSION, CONCERNS, FAMILIARITY } from '@/lib/catalog';
import { db } from '@/lib/db';
import { newId, hashToken } from '@/lib/security';
import { randomArm, shuffledOrder, buildShelf, studyStatus } from '@/lib/participant';

const Body = z.object({
  studyId: z.string().max(64),
  consent: z.literal(true),
  consentVersion: z.literal(CONSENT_VERSION),
  concern: z.enum(CONCERNS.map((c) => c.id) as [string, ...string[]]).nullable().optional(),
  demo: z.boolean().optional(),
  familiarity: z.enum(FAMILIARITY.map((c) => c.id) as [string, ...string[]]).nullable().optional(),
});

export const POST = handler(async (req: Request) => {
  if (await limited('session', 20)) return fail(429, 'rate_limited', 'Too many attempts. Please wait a minute.');
  const parsed = Body.safeParse(await readJson(req));
  if (!parsed.success) return fail(400, 'invalid', 'Please give consent and answer with the options shown.');
  const study = getStudy(parsed.data.studyId);
  if (!study) return fail(404, 'no_study', 'This study does not exist.');
  if (!parsed.data.demo && (await studyStatus(study.id)) !== 'active') return fail(409, 'paused', 'This study is paused and not taking new responses right now.');

  const id = newId(12);
  const token = newId(24);
  const arm = randomArm();
  const order = shuffledOrder(study, arm);
  const s = await db();
  const demo = parsed.data.demo === true;
  await s`insert into participants (id, token_hash, study_id, arm, product_order, consent_version, concern, familiarity, is_demo)
          values (${id}, ${hashToken(token)}, ${study.id}, ${arm}, ${s.json(order)}, ${CONSENT_VERSION},
                  ${parsed.data.concern ?? null}, ${parsed.data.familiarity ?? null}, ${demo})`;
  await s`insert into events (session_id, study_id, arm, type, is_demo) values (${id}, ${study.id}, ${arm}, 'consent', ${demo})`;
  return json({ sessionId: id, token, shelf: buildShelf(study, arm, order) }, 201);
});
