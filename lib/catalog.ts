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

export type Arm = { id: 'A' | 'B'; label: string; goatTitle: string; goatBadge: string; sp?: number; note?: string };

export type Study = {
  id: string;
  name: string;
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
    category: 'Conditioner',
    hypothesis: 'At ₹469 (website price) GOAT is picked about as often as at a lower test price of ₹399. If so, keep website parity; if ₹399 is picked far more, the premium is a real barrier.',
    variable: 'GOAT selling price only (₹469 vs ₹399, same ₹549 MRP). Title, pack, image and rival listings are identical in both arms.',
    businessQuestion: 'Is ₹469 for 200 ml a barrier when most repair conditioner volume sells at about ₹169 per 100 ml?',
    assignmentLink: 'The riskiest call in the plan: GOAT\'s conditioner sits about 38% above where repair conditioner volume sells, and only about ₹3L of sales sit at its price or above.',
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
];

export const getStudy = (id: string) => STUDIES.find((s) => s.id === id);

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

export const CONSENT_VERSION = 'v1-2026-12-13';
