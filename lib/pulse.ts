import { db } from './db';
import { getStudy, goatListings, GOAT_BARRIERS, CHOICE_REASONS, VALUE_SCALE, PACK_FACTORS, PACK_FALLBACK, SMALL_PACK_ID, type Study } from './catalog';
import { wilson, diffCI, median, readout, MIN_PER_ARM } from './stats';
import { KB } from './decode';

type Resp = {
  session_id: string; arm: string; choice: string; chose_goat: boolean; choice_reasons: string[];
  goat_barriers: string[]; value_rating: number | null; clarity_answer: string | null; clarity_correct: boolean | null;
  open_feedback: string | null; time_to_choice_ms: number | null; created_at: Date;
  pack_factors: string[]; fallback_choice: string | null; familiarity: string | null;
};

type Rate = { count: number; n: number; p: number | null; lo: number | null; hi: number | null };
const rate = (count: number, n: number): Rate => ({ count, n, ...wilson(count, n) });

// Pack-size test: does adding a 100 ml raise total GOAT choice, or only move 250 ml buyers?
// Deterministic rules on the observed choices; the "what would you have done" answer is reported separately as self-reported.
function packAnalysis(rows: Resp[], study: Study, demoMode: boolean) {
  const A = rows.filter((r) => r.arm === 'A');
  const B = rows.filter((r) => r.arm === 'B');
  const cnt = (xs: Resp[], f: (r: Resp) => boolean) => xs.filter(f).length;
  const any = (r: Resp) => r.chose_goat;
  const big = (r: Resp) => r.choice === study.goat.id;
  const small = (r: Resp) => r.choice === SMALL_PACK_ID;
  const pair = (f: (r: Resp) => boolean, a: Resp[], b: Resp[]) => ({
    A: rate(cnt(a, f), a.length), B: rate(cnt(b, f), b.length), diff: diffCI(cnt(a, f), a.length, cnt(b, f), b.length),
  });
  const total = pair(any, A, B);
  const large = pair(big, A, B);
  const smallB = rate(cnt(B, small), B.length);
  const notUsed = (r: Resp) => r.familiarity === 'new' || r.familiarity === 'heard';
  const segA = A.filter(notUsed); const segB = B.filter(notUsed);
  const newcomers = { ...pair(any, segA, segB), smallB: rate(cnt(segB, small), segB.length) };
  const smallPickers = B.filter(small);
  const factorRows = (xs: Resp[]) => PACK_FACTORS.map((f) => ({ id: f.id, label: f.label, count: xs.filter((r) => (r.pack_factors || []).includes(f.id)).length }));
  const fallback = PACK_FALLBACK.map((f) => ({ id: f.id, label: f.label, count: smallPickers.filter((r) => r.fallback_choice === f.id).length }));
  const n = Math.min(A.length, B.length);
  const t = total.diff; const l = large.diff;
  let verdict: 'early' | 'adds' | 'fewer' | 'shifts' | 'unclear';
  if (n < MIN_PER_ARM || !t || !l) verdict = 'early';
  else if (t.lo > 0) verdict = 'adds';
  else if (t.hi < 0) verdict = 'fewer';
  else if (l.hi < 0) verdict = 'shifts';
  else verdict = 'unclear';
  const shifted = verdict === 'adds' && l && l.hi < 0;
  const MEANING: Record<typeof verdict, string> = {
    early: `Too early to read: fewer than ${MIN_PER_ARM} completed responses in at least one version (a minimum for reporting, not proof). Treat any gap as directional only.`,
    adds: `More shoppers picked a GOAT pack when the 100 ml was on the shelf, and the 95% range of the gap stays above zero. Possible evidence that the small pack brings in extra buyers.${shifted ? ' Some 250 ml choices also moved to the 100 ml, so part of the gain is shifted demand.' : ''}`,
    fewer: 'Fewer shoppers picked any GOAT pack with both sizes on the shelf, and the 95% range stays below zero. Two GOAT packs side by side may be confusing shoppers.',
    shifts: 'Total GOAT choice did not reliably change, but 250 ml choice fell. Possible evidence that the 100 ml mostly moves existing buyers to the small pack rather than adding new ones.',
    unclear: 'No reliable change in total GOAT choice or in 250 ml choice: the ranges include zero. This could be too few shoppers or a genuine non-effect. Do not call a winner.',
  };
  const NEXT: Record<typeof verdict, string> = {
    early: `Keep recruiting until each version has at least ${MIN_PER_ARM} completed shoppers.`,
    adds: 'Cost the 100 ml: packaging, filling, margin after platform terms and manufacturing lead time. Only if it pays, run a small live pilot on one app.',
    fewer: 'Check whether the two GOAT packs look too alike on the shelf before testing again. Do not develop the 100 ml on this evidence.',
    shifts: 'Do not develop the 100 ml as a way to win new buyers. Revisit only if price or pack size becomes the main objection to the 250 ml.',
    unclear: 'Run more shoppers. If total GOAT choice still does not move, the 100 ml is not a priority.',
  };
  const economics = 'Every 100 minis sold at ₹219 bring ₹21,900. If 43 of those buyers would otherwise have bought the ₹509 bottle, total sales do not grow; profit needs real cost data.';
  const caveat = 'Even a clear lift only justifies costing the pack: packaging cost, margin, platform terms and manufacturing come first. Simulated choices are not sales.';
  const fb250 = fallback.find((f) => f.id === 'goat_250')?.count ?? 0;
  const selfReport = smallPickers.length
    ? `Of ${smallPickers.length} who picked the 100 ml, ${fb250} said they would otherwise have picked the GOAT 250 ml (self-reported, not observed).`
    : 'No one has picked the 100 ml yet.';
  const base = n;
  const confidence = demoMode ? `Demo data: shows how the logic reads, not evidence (${A.length + B.length} sample records)`
    : base < MIN_PER_ARM ? `Low: ${A.length} and ${B.length} shoppers per version` : base < 100 ? `Medium: ${A.length} and ${B.length} per version, still a simulation` : `Higher: ${A.length} and ${B.length} per version, still a simulation`;
  return {
    total, large, smallB, newcomers,
    factors: { A: factorRows(A), B: factorRows(B), small: factorRows(smallPickers), nA: A.length, nB: B.length, nSmall: smallPickers.length },
    fallback, fallbackBase: smallPickers.length, selfReport,
    verdict, meaning: MEANING[verdict], next: NEXT[verdict], caveat, economics, confidence,
  };
}

const THEMES: { key: string; label: string; words: string[] }[] = [
  { key: 'price', label: 'Price and value', words: ['price', 'expensive', 'costly', 'cost', 'cheap', 'value', 'worth', 'discount', 'offer', 'rs', 'rupees'] },
  { key: 'trust', label: 'Brand trust', words: ['brand', 'heard', 'trust', 'know', 'known', 'new', 'reviews', 'review', 'rating', 'fake'] },
  { key: 'clarity', label: 'Understanding the product', words: ['understand', 'confus', 'clear', 'unclear', 'meaning', 'bond', 'peptide', 'what it does', 'jargon', 'science'] },
  { key: 'pack', label: 'Pack size', words: ['size', 'ml', 'small', 'smaller', 'big', 'bigger', 'trial', 'mini', 'sachet'] },
  { key: 'ingredients', label: 'Ingredients', words: ['ingredient', 'chemical', 'sulphate', 'sulfate', 'paraben', 'natural', 'rice', 'protein'] },
  { key: 'sensory', label: 'Smell and feel', words: ['smell', 'fragrance', 'scent', 'lather', 'foam', 'texture'] },
];

function tagThemes(rows: Resp[]) {
  const out = THEMES.map((t) => ({ key: t.key, label: t.label, count: 0, quotes: [] as { arm: string; text: string }[] }));
  let withText = 0;
  for (const r of rows) {
    const text = (r.open_feedback || '').trim();
    if (!text) continue;
    withText++;
    const low = text.toLowerCase();
    THEMES.forEach((t, i) => {
      if (t.words.some((w) => low.includes(w))) {
        out[i].count++;
        if (out[i].quotes.length < 3) out[i].quotes.push({ arm: r.arm, text: text.slice(0, 220) });
      }
    });
  }
  return { withText, themes: out.filter((t) => t.count > 0).sort((a, b) => b.count - a.count) };
}

function armStats(rows: Resp[], study: Study, exposures: number, started: number) {
  const n = rows.length;
  const goat = rows.filter((r) => r.chose_goat).length;
  const none = rows.filter((r) => r.choice === 'none').length;
  const values = rows.map((r) => r.value_rating).filter((v): v is number => v != null);
  const clarityAnswered = rows.filter((r) => r.clarity_answer != null);
  const clarityOk = clarityAnswered.filter((r) => r.clarity_correct).length;
  const nonGoat = rows.filter((r) => !r.chose_goat);
  const barriers = GOAT_BARRIERS.map((b) => ({ id: b.id, label: b.label, count: nonGoat.filter((r) => r.goat_barriers.includes(b.id)).length }));
  const goatPickers = rows.filter((r) => r.chose_goat);
  const goatReasons = CHOICE_REASONS.map((c) => ({ id: c.id, label: c.label, count: goatPickers.filter((r) => r.choice_reasons.includes(c.id)).length }));
  const picks: Record<string, number> = {};
  for (const r of rows) picks[r.choice] = (picks[r.choice] || 0) + 1;
  const times = rows.map((r) => r.time_to_choice_ms).filter((t): t is number => t != null);
  return {
    started,
    exposures,
    completions: n,
    goat: { count: goat, ...wilson(goat, n) },
    none: { count: none, share: n ? none / n : null },
    valueDist: VALUE_SCALE.map((v) => ({ v: v.v, label: v.label, count: values.filter((x) => x === v.v).length })),
    valueMean: values.length ? values.reduce((a, b) => a + b, 0) / values.length : null,
    valueLow: values.length ? values.filter((x) => x <= 2).length / values.length : null,
    clarity: { correct: clarityOk, answered: clarityAnswered.length, share: clarityAnswered.length ? clarityOk / clarityAnswered.length : null },
    barriers,
    barrierBase: nonGoat.length,
    goatReasons,
    goatPickers: goatPickers.length,
    medianTimeS: times.length ? Math.round((median(times) as number) / 100) / 10 : null,
    picks,
  };
}

export type NextTest = {
  key: string; title: string; meaning: string; confidence: string; signal: string; evidence: string; share: number | null; base: number; level: 'signal' | 'watch' | 'none';
  test: string; owner: string; status: string; note: string | null; caveat?: string;
};

function nextTests(demoMode: boolean, all: Resp[], study: Study, saved: Map<string, { status: string; owner: string | null; note: string | null }>, decode: { questions: number; unanswered: number; top: string | null }): NextTest[] {
  const nonGoat = all.filter((r) => !r.chose_goat);
  const share = (k: string[]) => (nonGoat.length ? nonGoat.filter((r) => r.goat_barriers.some((b) => k.includes(b))).length / nonGoat.length : null);
  const values = all.filter((r) => r.value_rating != null);
  const low = values.length ? values.filter((r) => (r.value_rating as number) <= 2).length / values.length : null;
  const clarityWrong = all.length ? all.filter((r) => r.clarity_correct === false).length / all.length : null;
  const lvl = (s: number | null, base: number): NextTest['level'] => (s == null || base === 0 ? 'none' : base >= 10 && s >= 0.25 ? 'signal' : 'watch');
  const count = (k: string[]) => nonGoat.filter((r) => r.goat_barriers.some((b) => k.includes(b))).length;
  const priced = study.arms.some((a) => a.sp);
  const goatPrice = priced ? 'GOAT\'s price' : `₹${study.goat.sp} for ${study.goat.packMl} ml`;

  const defs = [
    {
      key: 'trust', title: 'Unknown brand', share: share(['unknown_brand', 'prefer_known']), base: nonGoat.length,
      evidence: `${count(['unknown_brand', 'prefer_known'])} of ${nonGoat.length} who skipped GOAT said they had not heard of it or prefer a brand they use.`,
      test: `Add GOAT's real website proof to the listing image (${study.category === 'Shampoo' ? 'rated 4.5/5, 31%' : 'rated 4.4/5, 27%'} re-order within 90 days) and compare against today's image.`,
      owner: 'Brand + CSM',
      meaning: "GOAT's website reputation isn't visible on the app shelf, so shoppers who don't know it default to brands they do.",
    },
    {
      key: 'clarity', title: 'Claim not understood', share: Math.max(share(['unclear']) ?? 0, clarityWrong ?? 0), base: all.length,
      evidence: `${all.filter((r) => r.clarity_correct === false).length} of ${all.length} could not say what the product is for; ${count(['unclear'])} non-choosers said they were unsure what it does.`,
      test: 'Run the title test to its minimum sample. If clarity stays low, test the first image as a separate experiment.',
      owner: 'Brand',
      meaning: 'Shoppers cannot tell what the product is for, so the listing loses them before price even matters.',
    },
    {
      key: 'price', title: 'Price feels high', share: Math.max(share(['price']) ?? 0, low ?? 0), base: all.length,
      evidence: `${values.filter((r) => (r.value_rating as number) <= 2).length} of ${values.length} rated ${goatPrice} as a bit high or too expensive; ${count(['price'])} non-choosers named price.`,
      test: study.kind === 'pack'
        ? 'Read the pack-size result above before touching the 250 ml price: it shows whether a lower entry price brings in more GOAT buyers. Also test showing price per 100 ml next to rivals.'
        : 'Before touching price, test showing price per 100 ml next to rivals. Only then consider a trial pack, after the founder signs off on its economics.',
      owner: 'Founder + CSM', caveat: 'A smaller pack or new price is a hypothesis. It needs unit economics before any test.',
      meaning: study.category === 'Conditioner'
        ? 'Price is the riskiest call in the plan: the conditioner already sits about 43% above what shoppers spend per 100 ml on repair conditioner.'
        : 'If many find the price high, website parity may cost trial on the apps; check against the premium rivals GOAT sits beside.',
    },
    {
      key: 'visibility', title: 'Not noticed on the shelf', share: share(['not_noticed']), base: nonGoat.length,
      evidence: `${count(['not_noticed'])} of ${nonGoat.length} who skipped GOAT did not really notice it.`,
      test: 'Test a higher-contrast first image. In a live pilot, compare organic rank with a small sponsored test on one platform.',
      owner: 'CSM',
      meaning: "GOAT isn't standing out at thumbnail size, so copy or price changes won't matter until it gets noticed.",
    },
    {
      key: 'pack', title: 'Pack size mismatch', share: share(['pack']), base: nonGoat.length,
      evidence: `${count(['pack'])} of ${nonGoat.length} who skipped GOAT wanted a different pack size.`,
      test: 'Ask which size they wanted before designing any new pack. 250 ml is the main pack premium repair shoppers buy in the case data.',
      owner: 'Brand',
      meaning: 'Some shoppers want a different size. Find out which before designing anything; a new pack is expensive.',
    },
    {
      key: 'decode', title: 'Questions we cannot answer', share: decode.questions ? decode.unanswered / decode.questions : null, base: decode.questions,
      evidence: `${decode.unanswered} of ${decode.questions} questions in GOAT Decode had no approved answer${decode.top ? `; most asked: "${decode.top}"` : ''}.`,
      test: 'Get the brand to approve answers for the top gaps, then add the most common one to the listing copy or pack.',
      owner: 'Brand',
      meaning: 'Each unanswered question is doubt at the moment of purchase. These are the cheapest fixes on the list.',
    },
  ];
  return defs
    .map((d) => {
      const s = saved.get(d.key);
      return {
        key: d.key, title: d.title, share: d.share, base: d.base, evidence: d.evidence, test: d.test,
        signal: d.share == null ? 'No data yet' : `${Math.round(d.share * 100)}%`,
        level: lvl(d.share, d.base), owner: s?.owner || d.owner, meaning: d.meaning,
        confidence: demoMode ? `Demo data: shows how the logic reads, not evidence (${d.base} sample ${d.key === 'decode' ? 'questions' : 'records'})` : d.base < 30 ? `Low: based on ${d.base} ${d.key === 'decode' ? 'questions' : 'shoppers'}` : d.base < 100 ? `Medium: ${d.base} ${d.key === 'decode' ? 'questions' : 'shoppers'}, still a simulation` : `Higher: ${d.base} ${d.key === 'decode' ? 'questions' : 'shoppers'}, still a simulation`, status: s?.status || 'proposed', note: s?.note ?? null,
        caveat: (d as { caveat?: string }).caveat,
      };
    })
    .sort((a, b) => (b.share ?? -1) - (a.share ?? -1));
}

export async function pulseData(studyId: string, demo: boolean) {
  const study = getStudy(studyId);
  if (!study) return null;
  const s = await db();
  const [rows, ev, participants, st, saved, decode, unanswered, declined] = await Promise.all([
    s<Resp[]>`select r.session_id, r.arm, r.choice, r.chose_goat, r.choice_reasons, r.goat_barriers, r.value_rating, r.clarity_answer, r.clarity_correct,
                     r.open_feedback, r.time_to_choice_ms, r.created_at, r.pack_factors, r.fallback_choice, p.familiarity
              from responses r join participants p on p.id = r.session_id
              where r.study_id = ${studyId} and r.is_demo = ${demo} order by r.created_at desc`,
    s<{ arm: string; n: number }[]>`select arm, count(distinct session_id)::int n from events where study_id = ${studyId} and is_demo = ${demo} and type = 'shelf_view' group by arm`,
    s<{ arm: string; n: number }[]>`select arm, count(*)::int n from participants where study_id = ${studyId} and is_demo = ${demo} group by arm`,
    s<{ status: string }[]>`select status from study_state where study_id = ${studyId}`,
    s<{ key: string; status: string; owner: string | null; note: string | null }[]>`select key, status, owner, note from next_tests where study_id = ${studyId} and key like ${(demo ? 'demo:' : 'live:') + '%'}`,
    s<{ entry_id: string | null; kind: string; source: string; n: number; helpful: number; unhelpful: number }[]>`
      select entry_id, kind, source, count(*)::int n, count(*) filter (where helpful)::int helpful, count(*) filter (where helpful = false)::int unhelpful
      from decode_logs where product_slug = ${study.decodeProduct} and is_demo = ${demo} group by entry_id, kind, source`,
    s<{ question: string; n: number }[]>`select lower(trim(question)) question, count(*)::int n from decode_logs where product_slug = ${study.decodeProduct} and is_demo = ${demo} and kind = 'unknown' and question is not null group by lower(trim(question)) order by n desc, max(created_at) desc limit 8`,
    s<{ n: number }[]>`select count(*)::int n from events where study_id = ${studyId} and type = 'consent_declined' and is_demo = ${demo}`,
  ]);
  const by = (a: string) => rows.filter((r) => r.arm === a);
  const expo = (a: string) => ev.find((e) => e.arm === a)?.n ?? 0;
  const startedN = (a: string) => participants.find((e) => e.arm === a)?.n ?? 0;
  const A = armStats(by('A'), study, expo('A'), startedN('A'));
  const B = armStats(by('B'), study, expo('B'), startedN('B'));
  const ci = diffCI(A.goat.count, A.completions, B.goat.count, B.completions);
  const savedMap = new Map(saved.map((x) => [x.key.split(':')[1], x]));
  const pack = study.kind === 'pack';
  const listings = [...goatListings(study, 'B'), ...study.peers];
  const goatLabel = (l: { id: string; packMl: number }) => (pack ? `GOAT ${l.packMl} ml${l.id === SMALL_PACK_ID ? ' (test version only, hypothetical)' : ''}` : 'GOAT (title varies by version)');
  const pickTable = listings.map((l) => ({
    id: l.id, brand: l.brand, title: l.isGoat ? goatLabel(l) : `${l.title}${pack ? ` · ${l.packMl} ml` : ''}`, sp: l.sp, packMl: l.packMl,
    A: A.picks[l.id] || 0, B: B.picks[l.id] || 0,
  }));
  pickTable.push({ id: 'none', brand: '-', title: 'None of these', sp: 0, packMl: 0, A: A.picks.none || 0, B: B.picks.none || 0 });

  const decodeByEntry = KB.map((e) => {
    const r = decode.filter((d) => d.entry_id === e.id);
    return { id: e.id, question: e.question, asked: r.reduce((a, b) => a + b.n, 0), helpful: r.reduce((a, b) => a + b.helpful, 0), unhelpful: r.reduce((a, b) => a + b.unhelpful, 0) };
  }).filter((x) => x.asked > 0).sort((a, b) => b.asked - a.asked);
  const sum = (f: (d: (typeof decode)[number]) => boolean) => decode.filter(f).reduce((a, b) => a + b.n, 0);

  const dq = sum((d) => d.kind !== 'open');
  const du = sum((d) => d.kind === 'unknown');
  const nt = nextTests(demo, rows, study, savedMap, { questions: dq, unanswered: du, top: unanswered[0]?.question ?? null });
  const packResult = pack ? packAnalysis(rows, study, demo) : null;
  return {
    nextTests: nt,
    pack: packResult,
    study: { id: study.id, short: study.short, kind: study.kind ?? null, smallPack: pack ? goatListings(study, 'B')[1] ?? null : null, name: study.name, businessQuestion: study.businessQuestion, assignmentLink: study.assignmentLink, measures: study.measures, limitations: study.limitations, decision: study.decision, prices: study.arms.map((a) => a.sp ?? study.goat.sp), hypothesis: study.hypothesis, variable: study.variable, arms: study.arms.map((a) => ({ id: a.id, label: a.label, goatTitle: a.goatTitle, note: a.note ?? null })), status: st[0]?.status ?? 'active', category: study.category, goatPrice: study.goat.sp, goatPack: study.goat.packMl },
    mode: demo ? 'demo' : 'live',
    totals: {
      started: A.started + B.started, exposures: A.exposures + B.exposures, completions: A.completions + B.completions,
      declined: declined[0]?.n ?? 0,
      dropOff: A.started + B.started - (A.completions + B.completions),
    },
    arms: { A, B },
    diff: ci,
    readout: packResult ? packResult.meaning : readout(A.completions, B.completions, ci) + (study.arms.some((a) => a.sp) ? ' A lower price winning more choices shows preference, not that a cut pays: check margin, platform terms and website price first.' : ''),
    minPerArm: MIN_PER_ARM,
    picks: pickTable,
    themes: tagThemes(rows),
    decode: {
      opens: sum((d) => d.kind === 'open'),
      qrOpens: sum((d) => d.kind === 'open' && d.source === 'qr'),
      questions: sum((d) => d.kind !== 'open'),
      unanswered: sum((d) => d.kind === 'unknown'),
      safety: sum((d) => d.kind === 'safety'),
      byEntry: decodeByEntry,
      unansweredRecent: unanswered.map((u) => (u.n > 1 ? `${u.question} (asked ${u.n} times)` : u.question)),
    },
    recent: rows.slice(0, 25).map((r) => ({
      id: r.session_id, arm: r.arm, choice: (() => { const l = listings.find((x) => x.id === r.choice); return l ? (l.isGoat && pack ? `GOAT ${l.packMl} ml` : l.brand) : r.choice === 'none' ? 'None' : r.choice; })(),
      choseGoat: r.chose_goat,
      barriers: r.goat_barriers.map((b) => GOAT_BARRIERS.find((x) => x.id === b)?.label ?? b),
      reasons: r.choice_reasons.map((c) => CHOICE_REASONS.find((x) => x.id === c)?.label ?? c), value: r.value_rating,
      clarity: r.clarity_correct, feedback: r.open_feedback, at: r.created_at,
    })),
  };
}

export async function exportRows(studyId: string, demo: boolean) {
  const s = await db();
  return s`select r.session_id, r.study_id, r.arm, r.choice, r.chose_goat, array_to_string(r.choice_reasons, '|') choice_reasons,
                  array_to_string(r.goat_barriers, '|') goat_barriers, r.value_rating, r.clarity_answer, r.clarity_correct,
                  r.open_feedback, r.time_to_choice_ms, array_to_string(r.pack_factors, '|') pack_factors, r.fallback_choice,
                  p.concern, p.familiarity, p.consent_version, r.is_demo, r.created_at
           from responses r join participants p on p.id = r.session_id
           where r.study_id = ${studyId} and r.is_demo = ${demo} order by r.created_at`;
}
