import type { Timestamp } from 'firebase/firestore';

export type ProfitMode = 'percent' | 'flat';
export type ItemStatus = 'draft' | 'priced' | 'listed' | 'sold';
export type ChannelKey = 'marketplace' | 'craft_fair' | 'shipped' | 'bundle';
export type CompChannel =
  | 'Facebook Marketplace'
  | 'Craft Fair'
  | 'Etsy / Shipped'
  | 'Local Shop'
  | 'Other';
export type CompType = 'seen' | 'sold';

export type PlanTier = 'free' | 'trial' | 'pro';
export type BillingInterval = 'monthly' | 'annual' | 'none';

export interface UserProfile {
  userId: string;
  displayName: string;
  email: string;
  shopName: string;
  hourlyRate: number;
  profitMode: ProfitMode;
  defaultProfitMarginPct: number;
  defaultDesiredProfit: number;
  defaultMarketplaceBuffer: number;
  defaultBoothOverheadPerItem: number;
  defaultShippingSuppliesCost: number;
  defaultShippingPlatformFeePct: number;
  regionLabel: string;
  collections: string[];
  // Optional no-card trial, billing tier, AI usage guardrails, & Resend lifecycle tracking
  // (All optional to preserve 100% compatibility with existing live Firestore user records)
  planTier?: PlanTier;
  billingInterval?: BillingInterval;
  trialStartedAt?: string;
  trialEndsAt?: string;
  trialConverted?: boolean;
  freeAiUsesUsed?: number;
  trialAiUsesUsed?: number;
  proAiUsesUsed?: number;
  proUsagePeriod?: string;
  scheduledDay5EmailId?: string;
  scheduledDay8EmailId?: string;
  welcomeEmailSent?: boolean;
  trialEndedEmailHandled?: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface WoodItem {
  id: string;
  userId: string;
  title: string;
  woodType: string;
  dimensions: string;
  notes: string;
  collectionName: string;
  status: ItemStatus;
  materialsCost: number;
  hoursSpent: number;
  hourlyRate: number;
  profitMode: ProfitMode;
  profitTarget: number;
  marketplaceBuffer: number;
  boothOverhead: number;
  shippingSuppliesCost: number;
  shippingFeePct: number;
  bundleQuantity: number;
  bundleDiscountPct: number;
  marketplacePrice: number;
  craftFairPrice: number;
  shippedPrice: number;
  bundlePrice: number;
  baseCost: number;
  estimatedProfit: number;
  profitMarginPct: number;
  photoUrl: string;
  photoStoragePath: string;
  aiSummary: string;
  compLow: number;
  compTypical: number;
  compHigh: number;
  listingDraft: string;
  readyChannels: ChannelKey[];
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface PriceComp {
  id: string;
  userId: string;
  itemName: string;
  woodType: string;
  channel: CompChannel;
  compType: CompType;
  price: number;
  regionNote: string;
  notes: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface MarketEvent {
  id: string;
  userId: string;
  name: string;
  eventDate: string;
  location: string;
  boothFee: number;
  expectedUnits: number;
  notes: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface AIEstimateResult {
  detectedItemTitle: string;
  detectedWoodType: string;
  estimatedDimensions: string;
  craftSummary: string;
  sellingAngles: string[];
  compLow: number;
  compTypical: number;
  compHigh: number;
  regionalNote: string;
  suggestedMaterialsLow: number;
  suggestedMaterialsHigh: number;
  suggestedHours: number;
  marketplaceListingDraft: string;
  craftFairTagLine: string;
}

export type PublicRoute =
  | '/'
  | '/pricing'
  | '/guides/woodworking-pricing-formula'
  | '/channels'
  | '/examples'
  | '/calculator'
  | '/faq'
  | '/about'
  | '/contact'
  | '/privacy'
  | '/terms'
  | '/auth';

export type WorkspaceRoute =
  | '/dashboard'
  | '/estimator'
  | '/items'
  | '/comps'
  | '/settings'
  | '/admin';

export type AppRoute = PublicRoute | WorkspaceRoute;
