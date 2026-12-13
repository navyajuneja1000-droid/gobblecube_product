import { handler, json, fail, isBrand } from '@/lib/http';
import { pulseData } from '@/lib/pulse';
import { STUDIES } from '@/lib/catalog';

export const GET = handler(async (req: Request) => {
  if (!(await isBrand())) return fail(401, 'unauthorised', 'Please sign in.');
  const u = new URL(req.url);
  const study = u.searchParams.get('study') || STUDIES[0].id;
  const demo = u.searchParams.get('mode') === 'demo';
  const data = await pulseData(study, demo);
  if (!data) return fail(404, 'no_study', 'Unknown study.');
  return json(data);
});
