import { z } from 'zod';
import { handler, json, fail, isBrand, readJson } from '@/lib/http';
import { getStudy } from '@/lib/catalog';
import { db } from '@/lib/db';

const Body = z.object({
  study: z.string().max(64),
  key: z.enum(['trust', 'clarity', 'price', 'visibility', 'pack', 'decode']),
  status: z.enum(['proposed', 'approved', 'rejected', 'running', 'done']),
  owner: z.string().trim().max(60).optional(),
  note: z.string().trim().max(300).optional(),
  mode: z.enum(['live', 'demo']).default('live'),
});

export const POST = handler(async (req: Request) => {
  if (!(await isBrand())) return fail(401, 'unauthorised', 'Please sign in.');
  const p = Body.safeParse(await readJson(req));
  if (!p.success || !getStudy(p.data.study)) return fail(400, 'invalid', 'Invalid request.');
  const { study, status, owner, note } = p.data;
  const key = `${p.data.mode}:${p.data.key}`;
  const s = await db();
  await s`insert into next_tests (study_id, key, status, owner, note) values (${study}, ${key}, ${status}, ${owner || null}, ${note || null})
          on conflict (study_id, key) do update set status = excluded.status,
            owner = coalesce(excluded.owner, next_tests.owner), note = coalesce(excluded.note, next_tests.note), updated_at = now()`;
  return json({ ok: true });
});
