import { z } from 'zod';
import { handler, json, fail, isBrand, readJson } from '@/lib/http';
import { getStudy } from '@/lib/catalog';
import { loadDemo, clearDemo } from '@/lib/demo';

export const maxDuration = 60;

export const POST = handler(async (req: Request) => {
  if (!(await isBrand())) return fail(401, 'unauthorised', 'Please sign in.');
  const p = z.object({ study: z.string().max(64), action: z.enum(['load', 'clear']) }).safeParse(await readJson(req));
  if (!p.success || !getStudy(p.data.study)) return fail(400, 'invalid', 'Invalid request.');
  if (p.data.action === 'load') return json({ ok: true, created: await loadDemo(p.data.study) });
  await clearDemo(p.data.study);
  return json({ ok: true });
});
