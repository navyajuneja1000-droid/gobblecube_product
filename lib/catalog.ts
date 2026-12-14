// Product, study and knowledge-base configuration.
// Peer listings are exact rows from the case dataset ("CSM Assignment - GC.xlsx", Master Data),
// brand names stay anonymised exactly as supplied. GOAT facts come only from the GOAT Brand Brief tab.

export type Listing = {
  id: string;
  brand: string;
  title: string;
  packMl: number;
  mrp: number;
  sp: number;
  isGoat: boolean;
  source: string; // provenance shown in the brand workspace
  tint: string; // illustrative bottle colour
};

// extras: further GOAT listings shown only in this arm (e.g. a hypothetical 100 ml pack in the pack-size test).
export type Arm = { id: 'A' | 'B'; label: string; goatTitle: string; goatBadge: string; sp?: number; note?: string; extras?: Listing[] };

export type Study = {
  id: string;
  name: string;
  short: string; // label in study pickers, e.g. 'Shampoo title'
  kind?: 'pack'; // pack-size test: adds the pack questions and the pack readout
  ownsDecode?: boolean; // false when another study already logs and seeds Decode for the same product
  category: 'Shampoo' | 'Conditioner';
  hypothesis: string;
  variable: string;
  businessQuestion: string;
  assignmentLink: string;
  measures: string;
  limitations: string;
  decision: string;
  task: string;
  query: string;
  arms: Arm[];
  goat: Omit<Listing, 'title'>;
  peers: Listing[];
  decodeProduct: string;
  clarityQuestion: { prompt: string; options: { id: string; label: string }[]; correct: string };
};

const SHAMPOO_PEERS: Listing[] = [
  { id: 'umPl73-1706', brand: 'umPl73', title: 'umPl73 coconut milk & peptides strength & shine shampoo', packMl: 250, mrp: 471, sp: 387, isGoat: false, source: 'Master Data row 1706 (Zepkit)', tint: '#e9dcc3' },
  { id: 'stMi1-2688', brand: 'stMi1', title: 'stMi1 maleic bond repair complex 3.5% hair shampoo', packMl: 250, mrp: 809, sp: 766, isGoat: false, source: 'Master Data row 2688 (Zepkit)', tint: '#d7e3ea' },
  { id: 'myBa76-2657', brand: 'myBa76', title: 'myBa76 damage repair shampoo', packMl: 250, mrp: 803, sp: 711, isGoat: false, source: 'Master Data row 2657 (Zepkit)', tint: '#efd5d0' },
  { id: 'reWi137-2477', brand: 'reWi137', title: 'reWi137 triple bond repair shampoo for damaged hair', packMl: 250, mrp: 674, sp: 590, isGoat: false, source: 'Master Data row 2477 (Zepkit)', tint: '#dcd6ec' },
  { id: 'thMa54-1715', brand: 'thMa54', title: 'thMa54 hibiscus damage repair shampoo', packMl: 250, mrp: 471, sp: 428, isGoat: false, source: 'Master Data row 1715 (Blipto)', tint: '#f1d9e2' },
];

const CONDITIONER_PEERS: Listing[] = [
  { id: 'veDo6-34', brand: 'veDo6', title: 'veDo6 intense repair hair conditioner', packMl: 175, mrp: 331, sp: 261, isGoat: false, source: 'Master Data row 34 (Zepkit)', tint: '#dde7f1' },
  { id: 'isL7-3223', brand: "isL'7", title: "isL'7 total repair 5 restoring conditioner with keratin xs for damaged hair", packMl: 386, mrp: 647, sp: 485, isGoat: false, source: 'Master Data row 3223 (Instakit)', tint: '#f0e0c6' },
  { id: 'tyMo204-1456', brand: 'tyMo204', title: 'tyMo204 ultra hydrating conditioner | repairs, hydrates & restores damaged hair', packMl: 175, mrp: 938, sp: 824, isGoat: false, source: 'Master Data row 1456 (Blipto)', tint: '#d9ece4' },
  { id: 'edSe216-1866', brand: 'edSe216', title: 'edSe216 hair repair conditioner', packMl: 200, mrp: 911, sp: 871, isGoat: false, source: 'Master Data row 1866 (Blipto)', tint: '#e6e1d8' },
  { id: 'chQu155-2875', brand: 'chQu155', title: 'chQu155 damage repair hydrating conditioner ceramides dry, colored damaged hair', packMl: 180, mrp: 606, sp: 521, isGoat: false, source: 'Master Data row 2875 (Instakit)', tint: '#ecdcd3' },
];

export const STUDIES: Study[] = [
  {
    id: 'shampoo-copy-v1',
    name: 'Bond Repair Shampoo: what should the listing lead with?',
    short: 'Shampoo title',
    category: 'Shampoo',
    hypothesis: 'A benefit-led title ("for damaged hair") gets chosen more often than a technology-led title ("rice protein + peptide bond complex"), at the same price and pack.',
    variable: 'GOAT listing title only. Price, pack, image and rival listings are identical in both arms.',
    businessQuestion: 'Should the GOAT listing lead with the hair problem it solves, or with its bond-repair technology?',
    assignmentLink: 'Repair is the right need to enter, but GOAT\'s technology is not unique on the shelf (maleic, triple-bond and peptide rivals exist). The open question is whether shoppers understand and pick GOAT at ₹509.',
    measures: 'Share of shoppers who pick GOAT; share who can say what it is for; what held others back.',
    limitations: 'Simulated choice, not a purchase. Convenience sample. No ratings, ads or stock-outs shown.',
    decision: 'Which listing title to use on Blipto, Instakit and Zepkit at launch. (The image is not tested here.)',
    task: 'Your hair feels damaged and dry after colouring and heat styling. You open a quick-commerce app and search for a shampoo.',
    query: 'damaged hair shampoo',
    arms: [
      { id: 'A', label: 'Technology-led', goatTitle: 'GOAT bond repair shampoo with rice protein + peptide bond complex, sulphate free', goatBadge: 'Rice protein + peptide' },
      { id: 'B', label: 'Benefit-led', goatTitle: 'GOAT bond repair shampoo for damaged hair, sulphate free', goatBadge: 'For damaged hair' },
    ],
    goat: { id: 'goat-bond-shampoo', brand: 'GOAT', packMl: 250, mrp: 599, sp: 509, isGoat: true, source: 'GOAT Brand Brief: 250 ml, MRP ₹599, avg SP ₹509', tint: '#1f3d2f' },
    peers: SHAMPOO_PEERS,
    decodeProduct: 'bond-repair-shampoo',
    clarityQuestion: {
      prompt: 'From the listing alone, what is GOAT Bond Repair Shampoo mainly for?',
      options: [
        { id: 'damage', label: 'Damaged or weak hair' },
        { id: 'hairfall', label: 'Hair fall' },
        { id: 'dandruff', label: 'Dandruff' },
        { id: 'unsure', label: 'Not sure' },
      ],
      correct: 'damage',
    },
  },
  {
    id: 'conditioner-price-v1',
    name: 'Bond Repair Conditioner: will shoppers pay the website price?',
    short: 'Conditioner price',
    category: 'Conditioner',
    hypothesis: 'At ₹469 (website price) GOAT is picked about as often as at a lower test price of ₹399. If so, keep website parity; if ₹399 is picked far more, the premium is a real barrier.',
    variable: 'GOAT selling price only (₹469 vs ₹399, same ₹549 MRP). Title, pack, image and rival listings are identical in both arms.',
    businessQuestion: 'Is ₹469 for 200 ml a barrier when shoppers spend about ₹164 per 100 ml on repair conditioner?',
    assignmentLink: 'The riskiest call in the plan: at ₹235 per 100 ml, GOAT\'s conditioner is about 43% above what shoppers spend per 100 ml on repair conditioner (₹164; typical listing ₹168).',
    measures: 'Share of shoppers who pick GOAT at each price; price-fairness rating; how many name price as the barrier.',
    limitations: '₹399 is a test price, not a recommendation, and needs a margin check. Simulated choice, not a purchase. A cheaper app price would undercut the website.',
    decision: 'Whether price is a real barrier. A lower price winning more choices is not by itself a reason to cut: it needs a margin, platform-terms and website-price check first.',
    task: 'You already use a repair shampoo and want a conditioner for damaged hair. You search on a quick-commerce app.',
    query: 'damage repair conditioner',
    arms: [
      { id: 'A', label: 'Website price ₹469', goatTitle: 'GOAT bond repair conditioner for damaged hair, sulphate free', goatBadge: 'For damaged hair' },
      { id: 'B', label: 'Test price ₹399', goatTitle: 'GOAT bond repair conditioner for damaged hair, sulphate free', goatBadge: 'For damaged hair', sp: 399, note: 'Hypothetical test price. Not a recommendation.' },
    ],
    goat: { id: 'goat-bond-conditioner', brand: 'GOAT', packMl: 200, mrp: 549, sp: 469, isGoat: true, source: 'GOAT Brand Brief: 200 ml, MRP ₹549, avg SP ₹469', tint: '#2f5a45' },
    peers: CONDITIONER_PEERS,
    decodeProduct: 'bond-repair-conditioner',
    clarityQuestion: {
      prompt: 'From the listing alone, what is GOAT Bond Repair Conditioner mainly for?',
      options: [
        { id: 'damage', label: 'Damaged or weak hair' },
        { id: 'hairfall', label: 'Hair fall' },
        { id: 'frizz', label: 'Frizz only' },
        { id: 'unsure', label: 'Not sure' },
      ],
      correct: 'damage',
    },
  },
  {
    id: 'shampoo-pack-v1',
    name: 'Bond Repair Shampoo: does a 100 ml pack bring in more buyers?',
    short: 'Shampoo pack size',
    kind: 'pack',
    ownsDecode: false,
    category: 'Shampoo',
    hypothesis: 'Adding a 100 ml pack next to the 250 ml raises the share of shoppers who pick any GOAT pack. If total GOAT choice stays flat while 250 ml choice falls, the small pack mostly moves existing buyers rather than adding new ones.',
    variable: 'Whether a GOAT 100 ml pack (hypothetical, ₹219) sits on the shelf next to the 250 ml. The 250 ml title, price and image, and every rival listing, are identical in both versions.',
    businessQuestion: 'Should GOAT make the 100 ml Bond Repair Shampoo, proposed as a conditional pilot for the second shampoo slot, or would it only split the 250 ml\'s buyers?',
    assignmentLink: 'In the case data, stMi1\'s 100 ml bond-repair shampoo sold about twice the bottles of its 250 ml on the two apps that carry both (1,136 vs 557 estimated), and grew 48% vs 14% last quarter. But GOAT\'s 250 ml at ₹509 already costs less than stMi1\'s at ₹676 to ₹766, so the same pull is not guaranteed. Where stMi1 lists the 100 ml, its 250 ml grew slower than rivals; where it does not, faster: a hint of shifted sales, not proof. Test price ₹219: GOAT\'s ₹204 per 100 ml plus a small-pack premium of about 8% (stMi1 charges 4 to 5% more per ml for its 100 ml), rounded to end in 9 like GOAT\'s other prices, so the 250 ml stays clearly the better value per ml. MRP ₹259 keeps GOAT\'s usual ~15% discount.',
    measures: 'Main result: share of shoppers who pick any GOAT pack, with vs without the 100 ml. Also: 250 ml choice in each version; 100 ml choice in the test version; the same among shoppers who have not used GOAT; what mattered in the choice; what 100 ml pickers say they would have done without it.',
    limitations: 'Simulated choice, not a purchase. The 100 ml pack and its ₹219 price are hypothetical, not an approved launch. "What would you have done" answers are self-reported, not observed. Says nothing about packaging cost, margin, platform terms or manufacturing.',
    decision: 'Whether a 100 ml pack is worth costing. Even a clear lift only earns a packaging, margin and platform-terms check and a small live pilot, not a launch.',
    task: 'Your hair feels damaged and dry after colouring and heat styling. You open a quick-commerce app and search for a shampoo.',
    query: 'damaged hair shampoo',
    arms: [
      { id: 'A', label: '250 ml only (control)', goatTitle: 'GOAT bond repair shampoo for damaged hair, sulphate free', goatBadge: '250 ml' },
      {
        id: 'B', label: '250 ml + 100 ml (test)', goatTitle: 'GOAT bond repair shampoo for damaged hair, sulphate free', goatBadge: '250 ml',
        note: 'Hypothetical 100 ml pack at ₹219 (MRP ₹259), for research only. Not an approved launch.',
        extras: [{ id: 'goat-bond-shampoo-100', brand: 'GOAT', title: 'GOAT bond repair shampoo for damaged hair, sulphate free', packMl: 100, mrp: 259, sp: 219, isGoat: true, source: 'Hypothetical research pack, not in the GOAT Brand Brief. Price derived from GOAT\'s ₹204 per 100 ml plus a small-pack premium.', tint: '#1f3d2f' }],
      },
    ],
    goat: { id: 'goat-bond-shampoo', brand: 'GOAT', packMl: 250, mrp: 599, sp: 509, isGoat: true, source: 'GOAT Brand Brief: 250 ml, MRP ₹599, avg SP ₹509', tint: '#1f3d2f' },
    peers: [
      ...SHAMPOO_PEERS,
      { id: 'stMi1-2699', brand: 'stMi1', title: 'stMi1 maleic bond repair complex 3.5% hair shampoo', packMl: 100, mrp: 336, sp: 321, isGoat: false, source: 'Master Data row 2699 (Zepkit)', tint: '#d7e3ea' },
    ],
    decodeProduct: 'bond-repair-shampoo',
    clarityQuestion: {
      prompt: 'From the listing alone, what is GOAT Bond Repair Shampoo mainly for?',
      options: [
        { id: 'damage', label: 'Damaged or weak hair' },
        { id: 'hairfall', label: 'Hair fall' },
        { id: 'dandruff', label: 'Dandruff' },
        { id: 'unsure', label: 'Not sure' },
      ],
      correct: 'damage',
    },
  },
];

export const getStudy = (id: string) => STUDIES.find((s) => s.id === id);

// Every GOAT listing a shopper in this arm can see (main pack first).
export function goatListings(study: Study, armId: string): Listing[] {
  const arm = study.arms.find((a) => a.id === armId) ?? study.arms[0];
  return [goatListing(study, armId), ...(arm.extras ?? [])];
}

export const isGoatChoice = (study: Study, choice: string) =>
  choice === study.goat.id || study.arms.some((a) => (a.extras ?? []).some((e) => e.id === choice));

export function goatListing(study: Study, armId: string): Listing {
  const arm = study.arms.find((a) => a.id === armId) ?? study.arms[0];
  return { ...study.goat, title: arm.goatTitle, sp: arm.sp ?? study.goat.sp };
}

export function priceQuestion(study: Study, armId: string) {
  const g = goatListing(study, armId);
  return `GOAT Bond Repair ${study.category} is ₹${g.sp} for ${g.packMl} ml. How does that price feel?`;
}

export const CHOICE_REASONS = [
  { id: 'clear_benefit', label: 'Clearly says it fixes my problem' },
  { id: 'known_brand', label: 'A brand I know or trust' },
  { id: 'value', label: 'Good price or value' },
  { id: 'ingredients', label: 'Ingredients or technology' },
  { id: 'pack', label: 'Right pack size' },
  { id: 'other', label: 'Something else' },
] as const;

export const GOAT_BARRIERS = [
  { id: 'unknown_brand', label: "Haven't heard of GOAT" },
  { id: 'price', label: 'Felt too expensive' },
  { id: 'unclear', label: "Wasn't sure what it does" },
  { id: 'prefer_known', label: 'Prefer a brand I already use' },
  { id: 'pack', label: 'Wanted a different pack size' },
  { id: 'not_noticed', label: "Didn't really notice it" },
  { id: 'other', label: 'Something else' },
] as const;

export const CONCERNS = [
  { id: 'damage', label: 'Damage or breakage' },
  { id: 'frizz', label: 'Frizz or dryness' },
  { id: 'hairfall', label: 'Hair fall' },
  { id: 'dandruff', label: 'Dandruff' },
  { id: 'none', label: 'Nothing specific' },
] as const;

export const FAMILIARITY = [
  { id: 'used', label: "I've used GOAT" },
  { id: 'heard', label: "I've heard of it" },
  { id: 'new', label: 'New to me' },
] as const;

export const VALUE_SCALE = [
  { v: 1, label: 'Too expensive' },
  { v: 2, label: 'A bit high' },
  { v: 3, label: 'About right' },
  { v: 4, label: 'Good value' },
  { v: 5, label: 'Great value' },
] as const;

// Pack-size test only. Neutral wording; asked of every shopper in both versions.
export const PACK_FACTORS = [
  { id: 'total_price', label: 'The total price to pay' },
  { id: 'pack_size', label: 'The pack size' },
  { id: 'value_per_ml', label: 'Value for the amount you get' },
  { id: 'familiar', label: 'Knowing the brand' },
  { id: 'unsure_works', label: 'Not being sure it would work for me' },
  { id: 'none', label: 'None of these' },
] as const;

// Asked only of shoppers who picked the GOAT 100 ml. Self-reported, not observed.
export const PACK_FALLBACK = [
  { id: 'goat_250', label: 'The GOAT 250 ml' },
  { id: 'other_brand', label: 'A different brand' },
  { id: 'nothing', label: 'Nothing' },
  { id: 'unsure', label: 'Not sure' },
] as const;

export const SMALL_PACK_ID = 'goat-bond-shampoo-100';

export const CONSENT_VERSION = 'v1-2026-12-13';
