import { z } from 'zod';
import { handler, json, fail, isBrand, readJson } from '@/lib/http';
import { getStudy } from '@/lib/catalog';
import { db } from '@/lib/db';

// Brand-only reset of LIVE data for one study (e.g. clearing test runs before sharing).
// Demo data is never touched. Requires the literal confirmation word.
export const POST = handler(async (req: Request) => {
  if (!(await isBrand())) return fail(401, 'unauthorised', 'Please sign in.');
  const p = z.object({ study: z.string().max(64), confirm: z.literal('DELETE') }).safeParse(await readJson(req));
  if (!p.success) return fail(400, 'invalid', 'Type DELETE to confirm.');
  const study = getStudy(p.data.study);
  if (!study) return fail(404, 'no_study', 'Unknown study.');
  const s = await db();
  const ev = await s`delete from events where study_id = ${study.id} and is_demo = false returning id`;
  const pa = await s`delete from participants where study_id = ${study.id} and is_demo = false returning id`;
  // Decode questions belong to the product, not this study, when another study owns them.
  const dl = study.ownsDecode === false ? [] : await s`delete from decode_logs where product_slug = ${study.decodeProduct} and is_demo = false returning id`;
  await s`delete from next_tests where study_id = ${study.id} and key like 'live:%'`;
  return json({ ok: true, deleted: { shoppers: pa.length, events: ev.length, decode: dl.length } });
});
