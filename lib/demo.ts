import { db } from './db';
import { getStudy, CHOICE_REASONS, GOAT_BARRIERS, CONCERNS, FAMILIARITY, CONSENT_VERSION, PACK_FACTORS, PACK_FALLBACK, SMALL_PACK_ID, isGoatChoice } from './catalog';
import { shuffledOrder } from './participant';
import { newId, hashToken } from './security';

// Synthetic records for demonstrating the dashboard. They are stored with is_demo = true,
// never mixed into live views, and are labelled "Demo data" everywhere they appear.
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const NOTES = [
  'Never heard of this brand, went with one I know',
  'Price is a bit high for a brand I have not tried',
  'Not sure what bond repair actually means',
  'Wanted a smaller size to try first',
  'Liked that it says it is for damaged hair',
  'Sulphate free is important to me',
  'Would want to see reviews first',
  'The rice protein thing sounded interesting',
  '',
  '',
  '',
];

// Seeds sample shoppers once per study. Safe to call concurrently: only the caller that claims the marker seeds.
export async function ensureDemo(studyId: string) {
  const s = await db();
  const claimed = await s`insert into demo_seed (study_id) values (${studyId}) on conflict do nothing returning study_id`;
  if (!claimed.length) return;
  // Sample shoppers loaded before the marker existed count as seeded.
  const existing = await s`select 1 from participants where study_id = ${studyId} and is_demo = true and id like 'demo\_%' limit 1`;
  if (!existing.length) await seed(studyId, 120);
}

export async function loadDemo(studyId: string, n = 120) {
  await clearDemo(studyId);
  const s = await db();
  await s`insert into demo_seed (study_id) values (${studyId}) on conflict do nothing`;
  return seed(studyId, n);
}

async function seed(studyId: string, n: number) {
  const study = getStudy(studyId);
  if (!study) return 0;
  const s = await db();
  const r = rng(studyId.length * 7919 + n);
  const pick = <T,>(arr: readonly T[]) => arr[Math.floor(r() * arr.length)];
  for (let i = 0; i < n; i++) {
    const id = 'demo_' + newId(9);
    const arm = r() < 0.5 ? 'A' : 'B';
    const order = shuffledOrder(study, arm);
    const fam = pick(FAMILIARITY).id;
    const at = new Date(Date.now() - Math.floor(r() * 6 * 86400000));
    await s`insert into participants (id, token_hash, study_id, arm, product_order, consent_version, concern, familiarity, status, is_demo, created_at)
            values (${id}, ${hashToken(newId())}, ${studyId}, ${arm}, ${s.json(order)}, ${CONSENT_VERSION},
                    ${pick(CONCERNS).id}, ${fam}, 'started', true, ${at})`;
    await s`insert into events (session_id, study_id, arm, type, is_demo, created_at) values (${id}, ${studyId}, ${arm}, 'consent', true, ${at})`;
    if (r() < 0.08) continue; // dropped before the shelf
    await s`insert into events (session_id, study_id, arm, type, is_demo, created_at) values (${id}, ${studyId}, ${arm}, 'shelf_view', true, ${at})`;
    if (r() < 0.07) continue; // dropped at the shelf
    const roll = r();
    let choice: string;
    if (study.kind === 'pack') {
      // Sample shoppers only: a small pack that partly adds and partly shifts GOAT choices.
      const p250 = arm === 'B' ? 0.16 : 0.22;
      const p100 = arm === 'B' ? (fam === 'used' ? 0.05 : 0.10) : 0;
      choice = roll < p250 ? study.goat.id : roll < p250 + p100 ? SMALL_PACK_ID : roll < p250 + p100 + 0.07 ? 'none' : pick(study.peers).id;
    } else {
      const pGoat = arm === 'B' ? 0.27 : 0.19;
      choice = roll < pGoat ? study.goat.id : roll < pGoat + 0.07 ? 'none' : pick(study.peers).id;
    }
    const choseGoat = isGoatChoice(study, choice);
    const factors = study.kind === 'pack'
      ? (r() < 0.06 ? ['none'] : [...new Set([pick(PACK_FACTORS.slice(0, 5)).id, ...(r() < 0.5 ? [pick(PACK_FACTORS.slice(0, 5)).id] : [])])])
      : [];
    const fallback = choice === SMALL_PACK_ID ? (r() < 0.45 ? 'goat_250' : pick(PACK_FALLBACK.slice(1)).id) : null;
    const reasons = choice === 'none' ? [] : [pick(CHOICE_REASONS).id];
    const barriers = choseGoat ? [] : [pick(GOAT_BARRIERS.slice(0, arm === 'A' ? 6 : 5)).id];
    const clarity = r() < (study.kind === 'pack' ? 0.76 : arm === 'B' ? 0.82 : 0.58) ? 'damage' : pick(study.clarityQuestion.options).id;
    const value = Math.min(5, Math.max(1, Math.round(2.9 + (r() - 0.5) * 3)));
    await s`insert into responses (session_id, study_id, arm, choice, chose_goat, choice_reasons, goat_barriers, value_rating,
              clarity_answer, clarity_correct, open_feedback, time_to_choice_ms, pack_factors, fallback_choice, is_demo, created_at)
            values (${id}, ${studyId}, ${arm}, ${choice}, ${choseGoat}, ${reasons}, ${barriers}, ${value}, ${clarity},
                    ${clarity === study.clarityQuestion.correct}, ${pick(NOTES) || null}, ${Math.floor(8000 + r() * 40000)}, ${factors}, ${fallback}, true, ${at})`;
    await s`update participants set status = 'completed' where id = ${id}`;
  }
  if (study.ownsDecode === false) return n; // Decode demo data belongs to the study that owns this product
  const entries = ['what-is-bond-repair', 'ingredients', 'how-to-use', 'routine', 'price', 'results-time', 'hairfall'];
  for (let i = 0; i < 60; i++) {
    const kind = r() < 0.5 ? 'open' : r() < 0.85 ? 'answer' : 'unknown';
    const helpful = kind === 'answer' ? (r() < 0.75 ? true : r() < 0.5 ? false : null) : null;
    await s`insert into decode_logs (id, product_slug, source, question, entry_id, kind, helpful, is_demo)
            values (${'demo_' + newId(8)}, ${study.decodeProduct}, ${kind === 'open' ? (r() < 0.6 ? 'qr' : 'link') : 'typed'},
                    ${kind === 'unknown' ? pick(['does it work on extensions', 'is it vegan', 'can I use it after a keratin treatment']) : null},
                    ${kind === 'answer' ? pick(entries) : null}, ${kind}, ${helpful}, true)`;
  }
  return n;
}

export async function clearDemo(studyId: string) {
  const study = getStudy(studyId);
  if (!study) return;
  const s = await db();
  await s`delete from events where study_id = ${studyId} and is_demo = true`;
  await s`delete from participants where study_id = ${studyId} and is_demo = true`;
  if (study.ownsDecode !== false) await s`delete from decode_logs where product_slug = ${study.decodeProduct} and is_demo = true`;
  await s`delete from next_tests where study_id = ${studyId} and key like 'demo:%'`;
  await s`delete from demo_seed where study_id = ${studyId}`;
}
