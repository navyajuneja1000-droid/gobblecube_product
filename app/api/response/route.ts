import { z } from 'zod';
import { handler, json, fail, limited, readJson } from '@/lib/http';
import { authParticipant } from '@/lib/participant';
import { db } from '@/lib/db';
import { CHOICE_REASONS, GOAT_BARRIERS } from '@/lib/catalog';

const reasonIds = CHOICE_REASONS.map((r) => r.id) as [string, ...string[]];
const barrierIds = GOAT_BARRIERS.map((r) => r.id) as [string, ...string[]];

const Body = z.object({
  sessionId: z.string().max(64),
  token: z.string().max(128),
  choice: z.string().max(64),
  choiceReasons: z.array(z.enum(reasonIds)).max(6).default([]),
  goatBarriers: z.array(z.enum(barrierIds)).max(7).default([]),
  valueRating: z.number().int().min(1).max(5),
  clarity: z.string().max(32),
  feedback: z.string().max(600).optional().default(''),
  timeToChoiceMs: z.number().int().min(0).max(3_600_000).nullable().optional(),
});

export const POST = handler(async (req: Request) => {
  if (await limited('response', 20)) return fail(429, 'rate_limited', 'Too many attempts. Please wait a minute.');
  const parsed = Body.safeParse(await readJson(req));
  if (!parsed.success) return fail(400, 'invalid', 'Some answers are missing. Please check the form.');
  const b = parsed.data;
  const a = await authParticipant(b.sessionId, b.token);
  if (!a) return fail(401, 'no_session', 'Your session has expired. Please start again.');
  if (a.p.status === 'withdrawn') return fail(409, 'withdrawn', 'This response was withdrawn.');
  const { study, p } = a;
  const valid = b.choice === 'none' || p.product_order.includes(b.choice);
  if (!valid) return fail(400, 'invalid', 'Unknown product choice.');
  if (!study.clarityQuestion.options.some((o) => o.id === b.clarity)) return fail(400, 'invalid', 'Please pick one of the options.');
  const choseGoat = b.choice === study.goat.id;
  if (b.choice !== 'none' && !b.choiceReasons.length) return fail(400, 'invalid', 'Tell us at least one reason for your pick.');
  if (!choseGoat && !b.goatBarriers.length) return fail(400, 'invalid', 'Tell us what held you back from GOAT.');
  const s = await db();
  const res = await s`insert into responses (session_id, study_id, arm, choice, chose_goat, choice_reasons, goat_barriers,
                        value_rating, clarity_answer, clarity_correct, open_feedback, time_to_choice_ms, is_demo)
          values (${p.id}, ${study.id}, ${p.arm}, ${b.choice}, ${choseGoat},
                  ${choseGoat || b.choice !== 'none' ? b.choiceReasons : []}, ${choseGoat ? [] : b.goatBarriers},
                  ${b.valueRating}, ${b.clarity}, ${b.clarity === study.clarityQuestion.correct},
                  ${b.feedback.trim() || null}, ${b.timeToChoiceMs ?? null}, ${p.is_demo})
          on conflict (session_id) do nothing returning session_id`;
  await s`update participants set status = 'completed' where id = ${p.id} and status = 'started'`;
  return json({ ok: true, duplicate: res.length === 0 });
});
