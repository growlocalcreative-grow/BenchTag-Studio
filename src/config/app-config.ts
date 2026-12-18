/**
 * Brand & Site Configuration
 *
 * Step 0 Brand Naming: Five US-wide woodworking pricing brand candidates are
 * configured below. Swap `ACTIVE_BRAND_ID` once domain availability is checked
 * to update the header, sidebar, PWA metadata, and SSR SEO/JSON-LD tags in one place.
 */

export interface BrandCandidate {
  id: string;
  name: string;
  shortName: string; // <= 12 chars for PWA home screen compliance
  tagline: string;
  domainIdea: string;
  rationale: string;
}

export const BRAND_CANDIDATES: BrandCandidate[] = [
  {
    id: 'benchtag',
    name: 'BenchTag Studio',
    shortName: 'BenchTag',
    tagline: 'Know your margin before you hang the tag.',
    domainIdea: 'benchtagstudio.com',
    rationale: 'Short, memorable, pairs workbench craft with market price tags; built for woodworkers selling online and at craft shows.',
  },
  {
    id: 'grainworth',
    name: 'GrainWorth',
    shortName: 'GrainWorth',
    tagline: 'Price every hardwood build for what it is worth.',
    domainIdea: 'grainworth.com',
    rationale: 'Warm, timber-authentic name focused on protecting maker value and craft quality.',
  },
  {
    id: 'shoptally',
    name: 'ShopTally',
    shortName: 'ShopTally',
    tagline: 'Plain-English shop math for woodworkers.',
    domainIdea: 'shoptally.com',
    rationale: 'Approachable, zero-jargon name built for garage woodshops and weekend craft booths.',
  },
  {
    id: 'dovetailprice',
    name: 'DovetailPrice',
    shortName: 'Dovetail',
    tagline: 'Tight joinery meets tight pricing math.',
    domainIdea: 'dovetailprice.com',
    rationale: 'Instantly signals woodworking heritage while making the pricing purpose unmistakable.',
  },
  {
    id: 'plankprofit',
    name: 'PlankProfit',
    shortName: 'PlankProfit',
    tagline: 'Turn lumber and shop hours into steady profit.',
    domainIdea: 'plankprofit.com',
    rationale: 'Direct, practical, and easy to remember at the lumber yard or craft show.',
  },
];

// Change this single ID to switch the active brand across UI, SSR metadata, and structured data.
export const ACTIVE_BRAND_ID: BrandCandidate['id'] = 'benchtag';

export const ACTIVE_BRAND: BrandCandidate =
  BRAND_CANDIDATES.find((b) => b.id === ACTIVE_BRAND_ID) ?? BRAND_CANDIDATES[0];

export const PLAN_LIMITS = {
  free: {
    id: 'free',
    name: 'Free Tier',
    priceUsd: 0,
    maxActiveItems: 3,
    oneTimeAiUses: 3,
    summary: 'Up to 3 active pieces, 3 one-time AI photo/listing uses, full 4-channel pricing math.',
  },
  trial: {
    id: 'trial',
    name: '7-Day Pro Trial',
    durationDays: 7,
    requiresCard: false,
    aiUsesCap: 12,
    summary: 'Full Pro access for 7 days with 12 trial AI uses — no credit card required.',
  },
  pro: {
    id: 'pro',
    name: 'Workshop Pro',
    monthlyPriceUsd: 14,
    annualPriceUsd: 120,
    annualSavingsUsd: 48,
    monthlyAiUsesCap: 60,
    maxActiveItems: null as number | null, // Unlimited
    summary: 'Unlimited active pieces, 60 monthly AI uses, seasonal collections, printable booth sheets, and full show roll-ups.',
  },
} as const;

export const ADMIN_EMAIL = 'growlocalcreative@gmail.com';

export const SITE_CONFIG = {
  brand: ACTIVE_BRAND,
  legalName: 'BenchTag Studio',
  canonicalOrigin: 'https://benchtagstudio.com',
  adminEmail: ADMIN_EMAIL,
  candidates: BRAND_CANDIDATES,
  defaultTitle: 'BenchTag Studio | Woodworking Pricing & AI Estimator',
  defaultDescription:
    'Price handcrafted wooden pieces for Facebook Marketplace, Etsy, Amazon Handmade, your own site, and craft fairs with AI photo comps and real shop math.',
  themeColor: '#292524',
  backgroundColor: '#FAF9F6',
  countryScope: 'United States',
  currency: 'USD',
  contact: {
    email: 'hello@growlocalcreative.com',
    senderName: 'BenchTag Studio',
    supportHours: 'Mon–Fri, 8:00 AM–5:00 PM PT',
    serviceArea: 'All 50 US States (Nationwide Online PWA)',
    city: 'Cool',
    state: 'CA',
    cityState: 'Cool, CA',
    postalCode: '95614',
    countryCode: 'US',
  },
  trialOffer: {
    trialDays: PLAN_LIMITS.trial.durationDays,
    trialAiUses: PLAN_LIMITS.trial.aiUsesCap,
    requiresCard: false,
    headline: '7-day Pro free trial — no credit card required',
    monthlyPriceUsd: PLAN_LIMITS.pro.monthlyPriceUsd,
    annualPriceUsd: PLAN_LIMITS.pro.annualPriceUsd,
    annualSavingsUsd: PLAN_LIMITS.pro.annualSavingsUsd,
    proMonthlyAiUses: PLAN_LIMITS.pro.monthlyAiUsesCap,
    freeMaxActiveItems: PLAN_LIMITS.free.maxActiveItems,
    freeOneTimeAiUses: PLAN_LIMITS.free.oneTimeAiUses,
  },
  sameAs: [] as string[],
  assets: {
    heroWorkshop: '/src/assets/images/hero_workshop_bench_1795927694267.jpg',
    sampleWalnutBoard: '/src/assets/images/sample_walnut_board_1795927694456.jpg',
    sampleCedarPlanter: '/src/assets/images/sample_cedar_planter_1795927695373.jpg',
    sampleCoasterBundle: '/src/assets/images/sample_coaster_bundle_1795927696213.jpg',
    appIconArtwork: '/src/assets/images/app_icon_benchtag_1795927696133.jpg',
    ogImage: '/og-image.png',
    favicon: '/favicon.ico',
    logoIcon: '/pwa-192x192.png',
  },
} as const;

export const DEFAULT_SEASONAL_COLLECTIONS = [
  'Everyday Staples',
  'Spring Markets',
  'Summer Patios',
  'Fall Craft Shows',
  'Holiday Gifts',
];

export const DEFAULT_SHOP_SETTINGS = {
  shopName: 'My Woodshop',
  hourlyRate: 35,
  profitMode: 'percent' as 'percent' | 'flat',
  defaultProfitMarginPct: 35,
  defaultDesiredProfit: 35,
  defaultMarketplaceBuffer: 10,
  defaultBoothOverheadPerItem: 5,
  defaultShippingSuppliesCost: 4,
  defaultShippingPlatformFeePct: 10,
  regionLabel: '',
  collections: DEFAULT_SEASONAL_COLLECTIONS,
};
