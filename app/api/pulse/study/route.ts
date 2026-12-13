import { z } from 'zod';
import { handler, json, fail, isBrand, readJson } from '@/lib/http';
import { getStudy } from '@/lib/catalog';
import { db } from '@/lib/db';

export const POST = handler(async (req: Request) => {
  if (!(await isBrand())) return fail(401, 'unauthorised', 'Please sign in.');
  const p = z.object({ study: z.string().max(64), status: z.enum(['active', 'paused']) }).safeParse(await readJson(req));
  if (!p.success || !getStudy(p.data.study)) return fail(400, 'invalid', 'Invalid request.');
  const s = await db();
  await s`insert into study_state (study_id, status) values (${p.data.study}, ${p.data.status})
          on conflict (study_id) do update set status = excluded.status, updated_at = now()`;
  return json({ ok: true, status: p.data.status });
});
