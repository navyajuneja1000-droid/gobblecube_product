// GOAT Decode knowledge base. Every answer carries its provenance.
// "brief"   = stated in the GOAT Brand Brief supplied by the founder.
// "general" = general haircare education, not a claim about GOAT.
// "unknown" = not supplied to us; we say so instead of guessing.

export type Provenance = 'brief' | 'general' | 'unknown';
export type Fact = { text: string; provenance: Provenance };
export type KBEntry = { id: string; question: string; keywords: string[]; facts: Fact[]; products?: string[] };

export type DecodeProduct = {
  slug: string;
  name: string;
  pack: string;
  mrp: number;
  sp: number;
  rating: number;
  repeat: number;
  pairsWith?: string;
};

export const DECODE_PRODUCTS: DecodeProduct[] = [
  { slug: 'bond-repair-shampoo', name: 'Bond Repair Shampoo', pack: '250 ml', mrp: 599, sp: 509, rating: 4.5, repeat: 0.31, pairsWith: 'bond-repair-conditioner' },
  { slug: 'bond-repair-conditioner', name: 'Bond Repair Conditioner', pack: '200 ml', mrp: 549, sp: 469, rating: 4.4, repeat: 0.27, pairsWith: 'bond-repair-shampoo' },
];

export const KB_REVIEWED = '13 Dec 2026';
export const KB_SOURCE = 'GOAT Brand Brief (founder-supplied, case dataset)';

export const KB: KBEntry[] = [
  {
    id: 'what-is-bond-repair',
    question: 'What does "bond repair" mean?',
    keywords: ['bond', 'repair', 'mean', 'what is', 'what does', 'how does', 'work', 'science', 'technology'],
    facts: [
      { text: 'Hair gets its strength from internal bonds. Colouring, bleaching and heat styling can break some of them, which shows up as dryness, rough texture and breakage.', provenance: 'general' },
      { text: "GOAT's hero technology is a rice-protein + peptide bond repair complex.", provenance: 'brief' },
      { text: 'We have not been given clinical test data for this complex, so we cannot tell you how much repair to expect.', provenance: 'unknown' },
    ],
  },
  {
    id: 'ingredients',
    question: "What's in it?",
    keywords: ['what is in', 'whats in', 'what s in', 'parabens', 'silicones', 'chemicals', 'ingredient', 'ingredients', 'contain', 'contains', 'inside', 'made of', 'formula', 'rice', 'protein', 'peptide', 'peptides', 'chemical', 'paraben', 'silicone', 'fragrance'],
    facts: [
      { text: 'The key technology is a rice-protein + peptide bond repair complex, and the formula is sulphate-free.', provenance: 'brief' },
      { text: 'The full ingredient list was not shared with us. Please read the ingredient list printed on the pack before use.', provenance: 'unknown' },
    ],
  },
  {
    id: 'sulphate-free',
    question: 'Is it sulphate-free?',
    keywords: ['sulphate', 'sulfate', 'sls', 'sles', 'harsh', 'gentle'],
    facts: [
      { text: 'Yes. All GOAT formulas are sulphate-free.', provenance: 'brief' },
      { text: 'Sulphates are strong cleansing agents. Many people with dry, coloured or damaged hair prefer sulphate-free cleansers because they feel less stripping.', provenance: 'general' },
    ],
  },
  {
    id: 'how-to-use',
    question: 'How do I use it?',
    keywords: ['how do i use', 'how to use', 'how should i use', 'usage', 'use', 'how to', 'apply', 'how often', 'daily', 'every day', 'times a week', 'directions', 'leave', 'minutes', 'rinse'],
    facts: [
      { text: 'Usage directions were not shared with us, so please follow the directions printed on the pack.', provenance: 'unknown' },
      { text: 'In general, shampoo cleans the scalp and conditioner goes on the lengths and ends after shampooing, then is rinsed out.', provenance: 'general' },
    ],
  },
  {
    id: 'routine',
    question: 'Should I use the shampoo and conditioner together?',
    keywords: ['conditioner too', 'shampoo too', 'use the conditioner', 'use the shampoo', 'need a conditioner', 'need conditioner', 'use both', 'together', 'both', 'routine', 'pair', 'combo', 'conditioner', 'shampoo', 'need', 'mask', 'regimen'],
    facts: [
      { text: 'GOAT sells a Bond Repair Shampoo (250 ml), Bond Repair Conditioner (200 ml) and Bond Repair Hair Mask (200 g) on its website.', provenance: 'brief' },
      { text: 'A shampoo plus conditioner from the same range is a common routine, but you do not have to buy both. Start with the step you are missing.', provenance: 'general' },
    ],
  },
  {
    id: 'price',
    question: 'What does it cost and how big is it?',
    keywords: ['how much', 'price', 'cost', 'mrp', 'expensive', 'cheap', 'worth', 'ml', 'size', 'pack', 'how big', 'rs', '₹', 'rupees', 'discount', 'offer'],
    facts: [
      { text: 'Bond Repair Shampoo: 250 ml, MRP ₹599, average selling price ₹509 on GOAT\'s website. Bond Repair Conditioner: 200 ml, MRP ₹549, average selling price ₹469.', provenance: 'brief' },
      { text: 'Prices on quick-commerce apps can change. The price shown in your app at checkout is the one that applies.', provenance: 'general' },
    ],
  },
  {
    id: 'results-time',
    question: 'How soon will I see results?',
    keywords: ['does it work', 'will it work', 'does it really work', 'results', 'how long', 'how soon', 'weeks', 'days', 'see', 'difference', 'effect', 'work', 'guarantee', 'permanent'],
    facts: [
      { text: 'We have no tested timeline for results, so we will not promise one.', provenance: 'unknown' },
      { text: 'What we do know: on GOAT\'s website the shampoo is rated 4.5/5 and 31% of buyers re-order within 90 days (conditioner: 4.4/5, 27%). That is customer behaviour, not a clinical result.', provenance: 'brief' },
    ],
  },
  {
    id: 'hairfall',
    question: 'Will it help with hair fall?',
    keywords: ['hair fall', 'hairfall', 'hair loss', 'losing hair', 'thinning', 'bald', 'regrowth', 'grow'],
    facts: [
      { text: 'Bond Repair is positioned for damaged hair, not hair fall. GOAT\'s range also includes a Rosemary Hairfall Shampoo on its website.', provenance: 'brief' },
      { text: 'Breakage (hair snapping along the length) and hair fall (hair shedding from the root) are different problems. If you are losing hair suddenly or in patches, please see a dermatologist.', provenance: 'general' },
    ],
  },
  {
    id: 'dandruff',
    question: 'Will it help with dandruff?',
    keywords: ['dandruff', 'flakes', 'flaky', 'itchy', 'itch', 'scalp'],
    facts: [
      { text: 'Bond Repair is not positioned as an anti-dandruff product. GOAT\'s website range includes a separate Anti-Dandruff Shampoo.', provenance: 'brief' },
      { text: 'Persistent itching, redness or heavy flaking is worth checking with a dermatologist.', provenance: 'general' },
    ],
  },
  {
    id: 'suitability',
    question: 'Is it right for my hair type?',
    keywords: ['hair type', 'curly', 'wavy', 'straight', 'oily', 'thin', 'thick', 'fine', 'coloured', 'colored', 'bleached', 'keratin', 'smoothening', 'men', 'man', 'kids', 'child'],
    facts: [
      { text: 'Bond Repair is GOAT\'s range for damaged hair. GOAT\'s core shopper is urban, aged 22-35, and about 70% women.', provenance: 'brief' },
      { text: 'We were not given testing by hair type, colour treatment or age, so we cannot confirm suitability for your specific case. The pack label and GOAT support are the right places to check.', provenance: 'unknown' },
    ],
  },
  {
    id: 'about-goat',
    question: 'Who is GOAT?',
    keywords: ['goat', 'brand', 'company', 'who', 'founded', 'trust', 'genuine', 'real', 'where', 'website'],
    facts: [
      { text: 'GOAT is a D2C haircare brand founded in 2023. It has sold on its own website so far.', provenance: 'brief' },
    ],
  },
  {
    id: 'frizz',
    question: 'Will it help with frizz?',
    keywords: ['frizz', 'frizzy', 'humidity', 'puffy', 'smooth', 'smoothing', 'flyaways'],
    facts: [
      { text: 'Bond Repair is positioned for damaged hair. GOAT does not currently have a product made for frizz.', provenance: 'brief' },
      { text: 'Frizz often comes with dryness or damage, but it has other causes too, like humidity and hair texture. We cannot promise this product will fix frizz.', provenance: 'general' },
    ],
  },
  {
    id: 'value',
    question: 'Why does it cost more than some other shampoos?',
    keywords: ['why expensive', 'why so expensive', 'worth it', 'premium', 'cheaper', 'value for money', 'why pay', 'costs more'],
    facts: [
      { text: 'You pay for the rice-protein + peptide bond repair complex in a sulphate-free formula. On GOAT\'s website the shampoo is rated 4.5/5 and 31% of buyers re-order within 90 days; the conditioner 4.4/5 and 27%.', provenance: 'brief' },
      { text: 'A fair way to compare is price per 100 ml. Mass-market repair shampoos cost less per 100 ml; premium repair shampoos with bond technology often cost more.', provenance: 'general' },
      { text: 'We have no test showing GOAT works better than any specific rival, so we will not claim it does.', provenance: 'unknown' },
    ],
  },
];

// Short intent-led journeys: each intent opens a small set of approved answers.
export const INTENTS = [
  { id: 'understand', label: 'What is bond repair?', entries: ['what-is-bond-repair'] },
  { id: 'concern', label: 'Is it right for my hair concern?', entries: [] as string[] },
  { id: 'ingredients', label: "What's in it?", entries: ['ingredients', 'sulphate-free'] },
  { id: 'routine', label: 'Do I need the shampoo and conditioner?', entries: ['routine'] },
  { id: 'value', label: 'Is it worth the price?', entries: ['value', 'price'] },
  { id: 'bought', label: 'I bought it. How do I use it?', entries: ['how-to-use', 'results-time'] },
];

export const CONCERN_ROUTES = [
  { id: 'damage', label: 'Damage or breakage', entries: ['suitability'] },
  { id: 'frizz', label: 'Frizz or dryness', entries: ['frizz'] },
  { id: 'hairfall', label: 'Hair fall', entries: ['hairfall'] },
  { id: 'dandruff', label: 'Dandruff or itchy scalp', entries: ['dandruff'] },
];


// Questions that need a professional, not a product page.
const SAFETY_TERMS = ['allergy', 'allergic', 'rash', 'burning', 'burn', 'bleeding', 'blood', 'swelling', 'infection', 'pregnant', 'pregnancy', 'breastfeeding', 'medicine', 'medication', 'eczema', 'psoriasis', 'alopecia', 'patches', 'pain', 'wound', 'doctor', 'cure', 'treat', 'disease'];

export type DecodeAnswer = {
  kind: 'answer' | 'safety' | 'unknown';
  entryId: string | null;
  question: string | null;
  facts: Fact[];
};

function normalise(q: string) {
  return ' ' + q.toLowerCase().replace(/[^a-z0-9₹ ]+/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
}

export function matchQuestion(raw: string): DecodeAnswer {
  const q = normalise(raw);
  if (SAFETY_TERMS.some((t) => q.includes(' ' + t + ' ') || q.includes(' ' + t + 's '))) {
    return {
      kind: 'safety',
      entryId: null,
      question: null,
      facts: [
        { text: 'This sounds like a skin or health question, and a product page is not the right place to answer it. Please speak to a dermatologist or doctor, and stop using any product that irritates your skin or scalp.', provenance: 'general' },
        { text: 'For product-specific safety details, check the pack label or contact GOAT support.', provenance: 'unknown' },
      ],
    };
  }
  // Weak words count only alongside a stronger match.
  const WEAK = new Set(['use', 'work', 'see', 'need', 'both', 'what is', 'what does', 'how does', 'new', 'who', 'where', 'real', 'pack', 'size', 'grow', 'daily', 'leave', 'effect', 'difference', 'days', 'weeks', 'thin', 'thick', 'fine', 'men', 'man', 'how to', 'minutes', 'rinse', 'formula', 'brand', 'shampoo', 'conditioner']);
  let best: { e: KBEntry; score: number } | null = null;
  for (const e of KB) {
    let score = 0;
    for (const k of e.keywords) {
      const nk = normalise(k);
      if (q.includes(nk)) score += WEAK.has(k) ? 1 : nk.trim().split(' ').length + 1;
    }
    if (score > 0 && (!best || score > best.score)) best = { e, score };
  }
  if (!best || best.score < 2) {
    return {
      kind: 'unknown',
      entryId: null,
      question: null,
      facts: [
        { text: "We don't have approved information to answer that, and we won't guess. Try one of the common questions below, check the pack label, or contact GOAT support.", provenance: 'unknown' },
      ],
    };
  }
  return { kind: 'answer', entryId: best.e.id, question: best.e.question, facts: best.e.facts };
}

export const getEntry = (id: string) => KB.find((e) => e.id === id);
