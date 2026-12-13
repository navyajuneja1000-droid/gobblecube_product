import { handler, json, fail, isBrand } from '@/lib/http';
import { pulseData } from '@/lib/pulse';
import { STUDIES, getStudy } from '@/lib/catalog';
import { ensureDemo } from '@/lib/demo';

export const GET = handler(async (req: Request) => {
  const u = new URL(req.url);
  const study = u.searchParams.get('study') || STUDIES[0].id;
  const demo = u.searchParams.get('mode') === 'demo';
  // Demo data is public and read-only; live research data needs brand sign-in.
  if (!demo && !(await isBrand())) return fail(401, 'unauthorised', 'Please sign in.');
  if (demo && getStudy(study)) await ensureDemo(study);
  const data = await pulseData(study, demo);
  if (!data) return fail(404, 'no_study', 'Unknown study.');
  return json(data);
});
