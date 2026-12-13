import { z } from 'zod';
import { handler, json, fail, limited, readJson } from '@/lib/http';
import { DECODE_PRODUCTS, matchQuestion, getEntry } from '@/lib/decode';
import { aiPhrase } from '@/lib/ai';
import { db } from '@/lib/db';
import { newId } from '@/lib/security';

const Body = z.object({
  product: z.string().max(64),
  question: z.string().trim().min(2).max(300).optional(),
  entryId: z.string().max(64).optional(),
  demo: z.boolean().optional(),
});

export const POST = handler(async (req: Request) => {
  if (await limited('decode', 30)) return fail(429, 'rate_limited', 'Too many questions at once. Please wait a minute.');
  const parsed = Body.safeParse(await readJson(req));
  if (!parsed.success || (!parsed.data.question && !parsed.data.entryId))
    return fail(400, 'invalid', 'Please type a question (2 to 300 characters).');
  const { product, question, entryId } = parsed.data;
  const demo = parsed.data.demo === true;
  if (!DECODE_PRODUCTS.some((p) => p.slug === product)) return fail(404, 'no_product', 'Unknown product.');

  let answer;
  if (entryId) {
    const e = getEntry(entryId);
    if (!e) return fail(404, 'no_entry', 'Unknown question.');
    answer = { kind: 'answer' as const, entryId: e.id, question: e.question, facts: e.facts };
  } else {
    answer = matchQuestion(question as string);
  }
  const ai = answer.kind === 'answer' && question ? await aiPhrase(question, answer.facts) : null;
  const id = newId(10);
  const s = await db();
  // Free text is stored only when no approved answer existed, so the brand can see gaps.
  await s`insert into decode_logs (id, product_slug, source, question, entry_id, kind, is_demo)
          values (${id}, ${product}, ${entryId ? 'faq' : 'typed'},
                  ${answer.kind === 'unknown' && question ? question : null}, ${answer.entryId}, ${answer.kind}, ${demo})`;
  return json({ logId: id, ...answer, ai });
});
