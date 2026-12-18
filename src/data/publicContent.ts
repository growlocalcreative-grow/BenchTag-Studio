import { PLAN_LIMITS, SITE_CONFIG } from '../config/app-config';

export interface ProjectExample {
  id: string;
  title: string;
  shortLabel: string;
  woodType: string;
  dimensions: string;
  collectionName: string;
  imageUrl: string;
  materialsCost: number;
  hoursSpent: number;
  hourlyRate: number;
  profitTarget: number;
  marketplaceBuffer: number;
  boothOverhead: number;
  shippingSuppliesCost: number;
  shippingFeePct: number;
  bundleQuantity: number;
  bundleDiscountPct: number;
  compLow: number;
  compTypical: number;
  compHigh: number;
  summary: string;
  regionalTip: string;
}

export interface RegionalFactor {
  id: string;
  region: string;
  seasonPeak: string;
  typicalBoothFee: string;
  lumberNote: string;
  marketNote: string;
  popularBuilds: string;
  localFaqQ: string;
  localFaqA: string;
}

export interface CraftShowRollupPreset {
  id: string;
  name: string;
  boothFee: number;
  quantities: Record<string, number>;
}

export interface ComparisonRow {
  need: string;
  manualWay: string;
  benchTagWay: string;
}

export interface ToolCapability {
  id: string;
  name: string;
  tagline: string;
  details: string;
  route: '/calculator' | '/channels' | '/examples' | '/guides/woodworking-pricing-formula' | '/pricing';
}

export const COMPARISON_ROWS: ComparisonRow[] = [
  {
    need: 'Pricing across online & craft shows',
    manualWay:
      'Copy-pasting numbers in spreadsheets or guessing "3× materials" and losing money to Etsy fees, haggling, or booth rent.',
    benchTagWay:
      'One build automatically outputs 4 tailored prices: Facebook Marketplace, Craft Fair (nearest $5), Shipped (Etsy / Amazon Handmade / your site), and Bundles.',
  },
  {
    need: 'Realistic US comp ranges from a build',
    manualWay:
      'Spending 45 minutes scrolling generic AI chats or stale listings that ignore hardwood species, end-grain labor, and finish quality.',
    benchTagWay:
      'Snap a workbench photo to get grounded US low, typical, and boutique comps—then tap once to test any comp against your real shop margin.',
  },
  {
    need: 'Knowing craft-fair profit before show day',
    manualWay:
      'Loading the truck hoping sales cover a $150–$400 booth fee without knowing your true take-home hourly rate.',
    benchTagWay:
      'Roll up your full table mix and booth fee in seconds to see gross revenue, lumber cost, and net take-home per shop hour.',
  },
  {
    need: 'Copy-ready listings & booth cards',
    manualWay:
      'Rewriting dimensions, wood species, care instructions, and prices from scratch for Facebook Marketplace, Etsy, and table cards.',
    benchTagWay:
      'Generates plain-spoken buyer descriptions and booth blurbs synced to your exact calculated price, ready to copy or print.',
  },
  {
    need: 'Saved catalog with thumbnails offline',
    manualWay:
      'Scattered notebook pages, lost phone photos, and broken spreadsheet tabs when cell reception drops at outdoor fairs.',
    benchTagWay:
      'Private cloud-synced catalog with piece thumbnails, seasonal folders, sold-item locks, printable booth sheets, and offline PWA access.',
  },
];

export const TOOL_CAPABILITIES: ToolCapability[] = [
  {
    id: 'photo-estimator',
    name: 'AI Photo Comp & Listing Estimator',
    tagline: 'Snap a workbench photo for US comp ranges + buyer-ready copy',
    details:
      'Identifies wood species cues, rough scale, and craft details from a phone photo, suggests realistic US low/typical/high retail comps, and writes a ready-to-paste Facebook Marketplace listing and craft-fair tag blurb.',
    route: '/calculator',
  },
  {
    id: 'four-channel-math',
    name: '4-Channel Pricing Engine',
    tagline: 'Facebook Marketplace, Craft Fairs, Etsy / Amazon Handmade / Site, and Bundles',
    details:
      'Separates your shop labor wage from net profit, adds negotiation cushions for local pickup, folds booth overhead into clean $5 fair tags, and grosses up marketplace & payment fees so fees never come out of your margin.',
    route: '/channels',
  },
  {
    id: 'show-rollup',
    name: 'Craft-Show & Batch Profit Roll-Up',
    tagline: 'Test your full table mix before loading the truck',
    details:
      'Combine quantities across cutting boards, planters, coasters, and benches with your actual show booth fee to see total build hours, gross table value, and take-home hourly rate before show morning.',
    route: '/calculator',
  },
  {
    id: 'catalog-print',
    name: 'Saved Pieces Catalog, Thumbnails & Print Booth Sheets',
    tagline: 'Seasonal folders, sold-item locks, and clean printable price sheets',
    details:
      'Organize builds into drag-and-drop seasonal folders (Spring Markets, Holiday Gifts, Everyday Staples), keep piece thumbnails attached, lock sold history, and print a crisp booth price reference sheet anytime.',
    route: '/examples',
  },
];

export const PUBLIC_PROJECT_EXAMPLES: ProjectExample[] = [
  {
    id: 'walnut-end-grain-board',
    title: 'Black Walnut & Maple End-Grain Cutting Board',
    shortLabel: 'Walnut Cutting Board',
    woodType: 'Black Walnut & Hard Maple',
    dimensions: '16" × 12" × 1.75"',
    collectionName: 'Holiday Gifts',
    imageUrl: SITE_CONFIG.assets.sampleWalnutBoard,
    materialsCost: 38,
    hoursSpent: 2.25,
    hourlyRate: 35,
    profitTarget: 35,
    marketplaceBuffer: 15,
    boothOverhead: 8,
    shippingSuppliesCost: 6,
    shippingFeePct: 10,
    bundleQuantity: 2,
    bundleDiscountPct: 8,
    compLow: 135,
    compTypical: 175,
    compHigh: 230,
    summary:
      'End-grain boards carry higher lumber waste and surfacing labor than edge-grain boards. Including chamfered finger grips and beeswax conditioning positions the piece cleanly above big-box boards.',
    regionalTip:
      'Walnut prices run lower in the Midwest and Mid-Atlantic near native mills, while Mountain West and West Coast buyers frequently accept $185–$225 at weekend markets.',
  },
  {
    id: 'cedar-patio-planter',
    title: 'Western Red Cedar Patio Planter Box',
    shortLabel: 'Cedar Planter Box',
    woodType: 'Western Red Cedar',
    dimensions: '30" × 14" × 15"',
    collectionName: 'Spring Markets',
    imageUrl: SITE_CONFIG.assets.sampleCedarPlanter,
    materialsCost: 34,
    hoursSpent: 1.5,
    hourlyRate: 35,
    profitTarget: 35,
    marketplaceBuffer: 15,
    boothOverhead: 10,
    shippingSuppliesCost: 14,
    shippingFeePct: 10,
    bundleQuantity: 2,
    bundleDiscountPct: 10,
    compLow: 105,
    compTypical: 135,
    compHigh: 175,
    summary:
      'Seasonal outdoor builds peak from March through June across most US states. Batch-cutting 4 to 6 planters at once cuts labor per box by nearly 35% and protects your margin on Facebook Marketplace.',
    regionalTip:
      'Cedar is economical in the Pacific Northwest; makers in the Southeast often substitute cypress or thermally modified pine for comparable rot resistance and healthy margins.',
  },
  {
    id: 'walnut-coaster-bundle',
    title: 'Splined Walnut Coaster Set (4-Pack)',
    shortLabel: 'Coaster 4-Pack',
    woodType: 'Black Walnut & Maple Splines',
    dimensions: '4" × 4" × 0.5" (Set of 4)',
    collectionName: 'Everyday Staples',
    imageUrl: SITE_CONFIG.assets.sampleCoasterBundle,
    materialsCost: 7,
    hoursSpent: 0.65,
    hourlyRate: 35,
    profitTarget: 40,
    marketplaceBuffer: 5,
    boothOverhead: 4,
    shippingSuppliesCost: 3.5,
    shippingFeePct: 10,
    bundleQuantity: 3,
    bundleDiscountPct: 12,
    compLow: 32,
    compTypical: 45,
    compHigh: 60,
    summary:
      'Small offcut builds turn scrap walnut into high-margin impulse buys at craft shows and lightweight shipped gifts for Etsy, Amazon Handmade, and personal shops.',
    regionalTip:
      'Bundle 2 or 3 sets for holiday gifting and housewarming tables—buyers rarely haggle on $40–$50 craft-fair price tags.',
  },
  {
    id: 'white-oak-entryway-bench',
    title: 'Quarter-Sawn White Oak Entryway Bench',
    shortLabel: 'White Oak Bench',
    woodType: 'Quarter-Sawn White Oak',
    dimensions: '44" × 14" × 18"',
    collectionName: 'Fall Craft Shows',
    imageUrl: SITE_CONFIG.assets.heroWorkshop,
    materialsCost: 118,
    hoursSpent: 5.5,
    hourlyRate: 38,
    profitTarget: 35,
    marketplaceBuffer: 35,
    boothOverhead: 20,
    shippingSuppliesCost: 25,
    shippingFeePct: 10,
    bundleQuantity: 2,
    bundleDiscountPct: 8,
    compLow: 380,
    compTypical: 465,
    compHigh: 620,
    summary:
      'Heavier furniture pieces perform best with local pickup on Facebook Marketplace or made-to-order deposits at regional craft and home shows, where avoiding freight shipping keeps prices approachable.',
    regionalTip:
      'Metro suburban corridors across the US consistently pay $450+ for solid domestic hardwood benches compared to $180 veneer retail alternatives.',
  },
];

export const CRAFT_SHOW_ROLLUP_PRESETS: CraftShowRollupPreset[] = [
  {
    id: 'farmers-market',
    name: 'Saturday Farmers Market',
    boothFee: 120,
    quantities: {
      'walnut-end-grain-board': 4,
      'cedar-patio-planter': 3,
      'walnut-coaster-bundle': 10,
      'white-oak-entryway-bench': 1,
    },
  },
  {
    id: 'holiday-bazaar',
    name: 'Holiday Gift Show',
    boothFee: 275,
    quantities: {
      'walnut-end-grain-board': 8,
      'cedar-patio-planter': 0,
      'walnut-coaster-bundle': 18,
      'white-oak-entryway-bench': 1,
    },
  },
  {
    id: 'spring-patio',
    name: 'Spring Patio & Garden Drop',
    boothFee: 150,
    quantities: {
      'walnut-end-grain-board': 2,
      'cedar-patio-planter': 8,
      'walnut-coaster-bundle': 6,
      'white-oak-entryway-bench': 2,
    },
  },
];

export const CHANNEL_COMPARISON_DATA = [
  {
    key: 'marketplace',
    name: 'Local & Online Marketplace',
    subtitle: 'Facebook Marketplace, Nextdoor, local pickup',
    formulaPlain: 'Materials + Labor + Profit + Haggle Cushion ($5–$25)',
    bestFor: 'Larger pieces, planter boxes, benches, tables, and quick local cash sales with zero shipping risk.',
    hiddenCost: 'Buyers expect to negotiate 10–15% off list price and ask for porch pickup discounts.',
    pricingTip: 'Build a $10–$25 haggle buffer right into your list price so saying "yes" to an offer still hits your exact profit target.',
  },
  {
    key: 'craft_fair',
    name: 'Craft Fairs & Home Shows',
    subtitle: 'Farmers markets, weekend art walks, home & holiday fairs',
    formulaPlain: 'Materials + Labor + Profit + Booth Overhead per Piece (rounded to nearest $5)',
    bestFor: 'Cutting boards, coasters, trays, seasonal decor, and tactile pieces buyers want to hold before buying.',
    hiddenCost: 'Booth fees ($75–$450), tent/display amortization, Square/card fees (~2.7%), and travel fuel.',
    pricingTip: 'Divide your total show booth fee by realistic unit sales (e.g., $150 / 30 pieces = $5 per piece) and round tags to clean $5 increments.',
  },
  {
    key: 'shipped',
    name: 'Shipped Online Marketplaces & Own Site',
    subtitle: 'Etsy, Amazon Handmade, Instagram, your own website',
    formulaPlain: '(Materials + Labor + Profit + Packing Supplies) ÷ (1 − Platform Fee %)',
    bestFor: 'Coasters, cribbage boards, knife blocks, serving boards, and lightweight gifts under 5 lbs.',
    hiddenCost: 'Boxes, bubble wrap, labels ($3–$7), plus 8–15% combined marketplace listing and payment processing fees.',
    pricingTip: 'Never add 10% on top and assume it covers a 10% fee—gross up the price so platform fees are covered by the retail tag, not out of your shop profit.',
  },
  {
    key: 'bundle',
    name: 'Multi-Piece Bundles & Sets',
    subtitle: 'Matching pairs, gift boxes, host sets',
    formulaPlain: 'Quantity × Single Tag × (1 − Bundle Discount %)',
    bestFor: 'Coaster sets + caddy, dual patio planters, board + wax + spreader gift packs.',
    hiddenCost: 'Over-discounting sets (25%+ off) can quietly drop your hourly shop rate below minimum wage.',
    pricingTip: 'Keep bundle discounts between 8% and 12% and always verify total bundle profit stays comfortably above your base build cost.',
  },
];

export const US_REGIONAL_FACTORS: RegionalFactor[] = [
  {
    id: 'northeast',
    region: 'Northeast & Mid-Atlantic',
    seasonPeak: 'Sept–Dec (Foliage & Holiday Shows)',
    typicalBoothFee: '$150–$450 / weekend',
    lumberNote: 'Strong access to kiln-dried cherry, hard maple, and red/white oak, paired with higher studio rent and metro booth fees.',
    marketNote: 'Autumn foliage festivals and indoor holiday markets consistently support $160–$240 heirloom kitchenware and serving trays.',
    popularBuilds: 'End-grain maple/walnut boards, Shaker candle boxes, charcuterie paddles, entryway benches.',
    localFaqQ: 'How should Northeast makers price for high-fee autumn craft festivals?',
    localFaqA: 'Increase per-piece booth share to $10–$18 for juried $300+ shows and anchor your table with $40–$55 small gifts so booth costs are covered early Saturday morning.',
  },
  {
    id: 'midwest',
    region: 'Midwest & Great Lakes',
    seasonPeak: 'May–Oct (Farmers Markets & County Fairs)',
    typicalBoothFee: '$75–$225 / weekend',
    lumberNote: 'Competitive domestic black walnut, white oak, hickory, and ash pricing directly from regional sawmills.',
    marketNote: 'High Facebook Marketplace velocity for custom porch benches, farmhouse tables, and weekend market kitchen boards.',
    popularBuilds: 'Black walnut cutting boards, cribbage boards, hall trees, raised cedar garden beds.',
    localFaqQ: 'Why do Midwest woodworkers have an edge on walnut margins?',
    localFaqA: 'Lower local board-foot pricing lets you protect a 35–45% margin while staying competitive with nationwide shipped listings—avoid underpricing just because your rough lumber cost less.',
  },
  {
    id: 'southeast',
    region: 'Southeast & Gulf Coast',
    seasonPeak: 'March–Nov (Extended Outdoor Show Season)',
    typicalBoothFee: '$100–$300 / weekend',
    lumberNote: 'Bald cypress, aromatic cedar, and thermally modified pine outperform untreated softwoods in humid outdoor climates.',
    marketNote: 'A 9-month outdoor show calendar drives steady demand for porch planters, beverage caddies, and patio furniture.',
    popularBuilds: 'Cypress patio planters, porch swings, outdoor cooler stands, charcuterie boards.',
    localFaqQ: 'What finish costs should Southeast makers include in materials?',
    localFaqA: 'Factor in marine spar urethane, outdoor exterior screws, and UV-resistant oil—these add $6–$14 per outdoor build and should always be baked into your base materials cost.',
  },
  {
    id: 'mountain-southwest',
    region: 'Mountain West & Southwest',
    seasonPeak: 'June–Oct (Resort & Art Walk Season)',
    typicalBoothFee: '$125–$350 / weekend',
    lumberNote: 'Eastern domestic hardwoods carry freight surcharges—update board-foot prices whenever restocking walnut or white oak.',
    marketNote: 'Strong resort-town and second-home demand for live-edge slabs, mesquite, walnut, and modern rustic accent furniture.',
    popularBuilds: 'Live-edge console tables, walnut knife blocks, modern floating shelves, wine flight trays.',
    localFaqQ: 'How do freight lumber costs affect pricing in Mountain & Southwest states?',
    localFaqA: 'Never copy Midwest lumber numbers—enter your actual local board-foot receipt plus 15–20% milling waste so freight markups never eat your labor wage.',
  },
  {
    id: 'pacific-northwest',
    region: 'Pacific Northwest & California / West Coast',
    seasonPeak: 'May–Dec (Neighborhood, Wine Country & Holiday Markets)',
    typicalBoothFee: '$150–$400 / weekend',
    lumberNote: 'Abundant Western red cedar, Douglas fir, claro walnut, and bigleaf maple; metro booth fees and sales prep run higher.',
    marketNote: 'Buyers actively value sustainably salvaged local timber, food-safe natural finishes, and clean modern joinery.',
    popularBuilds: 'Western red cedar planters, claro walnut serving boards, record cabinets, bath caddies.',
    localFaqQ: 'Should West Coast makers price higher for metro craft and home shows?',
    localFaqA: 'Yes—metro and foothills buyers regularly pay $180–$230 for finished heirloom boards when wood provenance and care instructions are clearly displayed on your booth tag.',
  },
];

export const PRICING_FAQS = [
  {
    question: 'What is the best formula for pricing handmade woodworking projects?',
    answer:
      'Start with your true base build cost: Materials (lumber + 15–20% waste, glue, finish, hardware) plus Labor (shop hours multiplied by a realistic shop rate, typically $30–$50/hr). Add your desired profit margin (commonly 30–45%), then adjust for your selling channel: add a $10–$25 negotiation cushion for Facebook Marketplace, per-piece booth overhead rounded to the nearest $5 for craft fairs, or packing and fee gross-up buffers for Etsy, Amazon Handmade, and your own website.',
  },
  {
    question: 'Why shouldn’t I just multiply my lumber cost by 3?',
    answer:
      'A flat "3× materials" rule breaks down whenever labor and wood prices diverge. A quick cedar planter might look fairly priced at 3× materials, while an intricate walnut dovetail box or end-grain board with 4 hours of shop time would pay you pennies per hour. Tracking actual materials and hours guarantees you get paid for your skill.',
  },
  {
    question: 'Does the 7-day Pro free trial require a credit card?',
    answer: `No. New accounts start with a full ${PLAN_LIMITS.trial.durationDays}-day Workshop Pro trial (${PLAN_LIMITS.trial.aiUsesCap} trial AI uses and unlimited saved pieces) with zero credit card required. On Day 8, if you do not upgrade, your account gently returns to the $0 Free Tier and every piece you saved stays completely safe.`,
  },
  {
    question: 'What is included in the Free Tier vs. Workshop Pro?',
    answer: `The $0 Free Tier includes up to ${PLAN_LIMITS.free.maxActiveItems} active pieces, ${PLAN_LIMITS.free.oneTimeAiUses} one-time AI photo/listing uses, and unlimited manual 4-channel pricing math. Workshop Pro ($${PLAN_LIMITS.pro.monthlyPriceUsd}/month or $${PLAN_LIMITS.pro.annualPriceUsd}/year — save $${PLAN_LIMITS.pro.annualSavingsUsd}/year) unlocks unlimited active pieces, ${PLAN_LIMITS.pro.monthlyAiUsesCap} monthly AI uses, custom seasonal folders, and printable craft-show price sheets.`,
  },
  {
    question: 'How do I account for craft fair booth fees when pricing wooden items?',
    answer:
      'Divide your total show expense (booth fee plus fuel and display wear) by a conservative estimate of pieces you expect to sell. For example, a $150 booth fee divided across 30 expected sales adds $5 of booth overhead per piece. Building that into your craft-fair price—and rolling up your full table before show day—protects your profit before the tent even goes up.',
  },
  {
    question: 'Can I use BenchTag Studio offline at a craft fair with weak cell service?',
    answer:
      'Yes. BenchTag Studio is built as a mobile-first Progressive Web App (PWA). Once installed on your phone or tablet, your pricing calculator and cached catalog open directly from your home screen even when fairground Wi-Fi or cell bars drop out.',
  },
];

export const HOW_TO_STEPS = [
  {
    name: 'Snap a photo or pick your build',
    text: 'Upload a quick workbench photo along with rough dimensions and wood species so the AI Photo Estimator can identify style cues and typical US comp ranges.',
    watchOut: 'Include a clean angle showing grain, joinery, or finish sheen so the estimator accurately distinguishes end-grain or hardwood craftsmanship.',
  },
  {
    name: 'Enter your real shop materials and hours',
    text: 'Log lumber, finish, hardware, and actual hours spent at your shop hourly rate so you never underprice labor-heavy joinery.',
    watchOut: 'Always add 15–20% board-foot waste and count milling, sanding, glue-up, and oiling—not just table-saw time.',
  },
  {
    name: 'Set your desired profit target',
    text: 'Choose either a target profit percentage (such as 35%) or a flat dollar profit per piece, or click a comp estimate to see the exact margin it yields.',
    watchOut: 'Keep your hourly shop wage separate from business profit—profit funds saw blades, dust collection, and slow winter months.',
  },
  {
    name: 'Compare channels, roll up your show, and copy your listing',
    text: 'Review tailored prices for Facebook Marketplace (with haggle cushion), Craft Fairs (with booth overhead), Etsy / Amazon Handmade / Shipped (with packing & fee reserve), and Bundles, then paste your ready-made listing draft.',
    watchOut: 'Never charge one flat price across every channel—shipped platform fees and booth fees quietly erase profit if left unadjusted.',
  },
];
