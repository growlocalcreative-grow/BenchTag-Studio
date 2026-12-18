import { ADMIN_EMAIL, PLAN_LIMITS } from '../config/app-config';
import type { BillingInterval, PlanTier, UserProfile } from '../types/models';

export interface PlanSnapshot {
  effectiveTier: PlanTier;
  rawTier: PlanTier;
  billingInterval: BillingInterval;
  isTrialActive: boolean;
  isTrialExpired: boolean;
  trialDaysRemaining: number;
  trialStartedAt: string | null;
  trialEndsAt: string | null;
  aiUsesUsed: number;
  aiUsesCap: number;
  aiUsesRemaining: number;
  aiQuotaLabel: string;
  activeItemsCount: number;
  activeItemsLimit: number | null; // null = unlimited
  canCreateActiveItem: boolean;
  canUseAi: boolean;
  statusHeadline: string;
  statusSubtext: string;
}

export function getCurrentUsagePeriod(now = new Date()): string {
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function isAdminEmail(email: string | null | undefined): boolean {
  return Boolean(email && email.trim().toLowerCase() === ADMIN_EMAIL.toLowerCase());
}

export function createNewTrialDates(now = new Date()): {
  trialStartedAt: string;
  trialEndsAt: string;
} {
  const start = new Date(now.getTime());
  const end = new Date(now.getTime() + PLAN_LIMITS.trial.durationDays * 24 * 60 * 60 * 1000);
  return {
    trialStartedAt: start.toISOString(),
    trialEndsAt: end.toISOString(),
  };
}

/**
 * Pure helper evaluating a maker's current tier, remaining AI allowance, and active item limits.
 * Automatically transitions an expired 7-day trial to the Free Tier on Day 8 while keeping all saved items safe.
 */
export function evaluateUserPlan(
  profile: UserProfile | null,
  activeItemsCount: number,
  now = new Date(),
  previewOverride?: 'free' | 'trial' | 'trial_expired' | 'pro' | null
): PlanSnapshot {
  const currentPeriod = getCurrentUsagePeriod(now);

  // Admin-only local UI preview mode (does not alter Firestore records)
  if (previewOverride === 'pro') {
    const used = Math.min(PLAN_LIMITS.pro.monthlyAiUsesCap, profile?.proAiUsesUsed ?? 4);
    const remaining = Math.max(0, PLAN_LIMITS.pro.monthlyAiUsesCap - used);
    return {
      effectiveTier: 'pro',
      rawTier: 'pro',
      billingInterval: 'annual',
      isTrialActive: false,
      isTrialExpired: false,
      trialDaysRemaining: 0,
      trialStartedAt: profile?.trialStartedAt ?? null,
      trialEndsAt: profile?.trialEndsAt ?? null,
      aiUsesUsed: used,
      aiUsesCap: PLAN_LIMITS.pro.monthlyAiUsesCap,
      aiUsesRemaining: remaining,
      aiQuotaLabel: `${remaining} of ${PLAN_LIMITS.pro.monthlyAiUsesCap} monthly AI uses left`,
      activeItemsCount,
      activeItemsLimit: null,
      canCreateActiveItem: true,
      canUseAi: remaining > 0,
      statusHeadline: 'Workshop Pro (Preview)',
      statusSubtext: 'Unlimited active pieces and 60 monthly AI uses active.',
    };
  }

  if (previewOverride === 'trial') {
    const used = Math.min(PLAN_LIMITS.trial.aiUsesCap, profile?.trialAiUsesUsed ?? 3);
    const remaining = Math.max(0, PLAN_LIMITS.trial.aiUsesCap - used);
    return {
      effectiveTier: 'trial',
      rawTier: 'trial',
      billingInterval: 'none',
      isTrialActive: true,
      isTrialExpired: false,
      trialDaysRemaining: 5,
      trialStartedAt: now.toISOString(),
      trialEndsAt: new Date(now.getTime() + 5 * 86400000).toISOString(),
      aiUsesUsed: used,
      aiUsesCap: PLAN_LIMITS.trial.aiUsesCap,
      aiUsesRemaining: remaining,
      aiQuotaLabel: `${remaining} of ${PLAN_LIMITS.trial.aiUsesCap} trial AI uses left`,
      activeItemsCount,
      activeItemsLimit: null,
      canCreateActiveItem: true,
      canUseAi: remaining > 0,
      statusHeadline: '7-Day Pro Trial — 5 days left (Preview)',
      statusSubtext: 'No credit card on file. Returns gently to Free Tier on Day 8 with all saved pieces kept safe.',
    };
  }

  if (previewOverride === 'trial_expired') {
    const used = Math.min(PLAN_LIMITS.free.oneTimeAiUses, profile?.freeAiUsesUsed ?? 1);
    const remaining = Math.max(0, PLAN_LIMITS.free.oneTimeAiUses - used);
    return {
      effectiveTier: 'free',
      rawTier: 'free',
      billingInterval: 'none',
      isTrialActive: false,
      isTrialExpired: true,
      trialDaysRemaining: 0,
      trialStartedAt: new Date(now.getTime() - 8 * 86400000).toISOString(),
      trialEndsAt: new Date(now.getTime() - 1 * 86400000).toISOString(),
      aiUsesUsed: used,
      aiUsesCap: PLAN_LIMITS.free.oneTimeAiUses,
      aiUsesRemaining: remaining,
      aiQuotaLabel: `${remaining} of ${PLAN_LIMITS.free.oneTimeAiUses} Free Tier AI uses left`,
      activeItemsCount,
      activeItemsLimit: PLAN_LIMITS.free.maxActiveItems,
      canCreateActiveItem: activeItemsCount < PLAN_LIMITS.free.maxActiveItems,
      canUseAi: remaining > 0,
      statusHeadline: 'Welcome back to Free Tier (Preview)',
      statusSubtext: 'Your 7-day Pro trial wrapped up and all your saved pieces are completely safe. Upgrade anytime to add unlimited pieces.',
    };
  }

  if (previewOverride === 'free') {
    const used = Math.min(PLAN_LIMITS.free.oneTimeAiUses, profile?.freeAiUsesUsed ?? 0);
    const remaining = Math.max(0, PLAN_LIMITS.free.oneTimeAiUses - used);
    return {
      effectiveTier: 'free',
      rawTier: 'free',
      billingInterval: 'none',
      isTrialActive: false,
      isTrialExpired: false,
      trialDaysRemaining: 0,
      trialStartedAt: null,
      trialEndsAt: null,
      aiUsesUsed: used,
      aiUsesCap: PLAN_LIMITS.free.oneTimeAiUses,
      aiUsesRemaining: remaining,
      aiQuotaLabel: `${remaining} of ${PLAN_LIMITS.free.oneTimeAiUses} one-time AI uses left`,
      activeItemsCount,
      activeItemsLimit: PLAN_LIMITS.free.maxActiveItems,
      canCreateActiveItem: activeItemsCount < PLAN_LIMITS.free.maxActiveItems,
      canUseAi: remaining > 0,
      statusHeadline: 'Free Tier (Preview)',
      statusSubtext: `Up to ${PLAN_LIMITS.free.maxActiveItems} active pieces and ${PLAN_LIMITS.free.oneTimeAiUses} one-time AI uses.`,
    };
  }

  const rawTier: PlanTier = profile?.planTier ?? 'trial';
  const billingInterval: BillingInterval = profile?.billingInterval ?? 'none';
  const trialStartedAt = profile?.trialStartedAt ?? null;
  const trialEndsAt = profile?.trialEndsAt ?? null;

  if (rawTier === 'pro') {
    const isSamePeriod = profile?.proUsagePeriod === currentPeriod;
    const used = isSamePeriod ? Math.max(0, profile?.proAiUsesUsed ?? 0) : 0;
    const cap = PLAN_LIMITS.pro.monthlyAiUsesCap;
    const remaining = Math.max(0, cap - used);
    return {
      effectiveTier: 'pro',
      rawTier,
      billingInterval: billingInterval === 'none' ? 'monthly' : billingInterval,
      isTrialActive: false,
      isTrialExpired: false,
      trialDaysRemaining: 0,
      trialStartedAt,
      trialEndsAt,
      aiUsesUsed: used,
      aiUsesCap: cap,
      aiUsesRemaining: remaining,
      aiQuotaLabel: `${remaining} of ${cap} monthly AI uses left`,
      activeItemsCount,
      activeItemsLimit: null,
      canCreateActiveItem: true,
      canUseAi: remaining > 0,
      statusHeadline:
        billingInterval === 'annual' ? 'Workshop Pro · Annual' : 'Workshop Pro · Monthly',
      statusSubtext: `Unlimited active pieces · ${remaining}/${cap} AI uses remaining this month.`,
    };
  }

  // Evaluate trial window (legacy existing accounts without trialEndsAt receive a fresh 7-day trial upon backfill)
  const trialEndMs = trialEndsAt ? Date.parse(trialEndsAt) : Number.NaN;
  const msRemaining = Number.isFinite(trialEndMs) ? trialEndMs - now.getTime() : 7 * 86400000;
  const isTrialActive = rawTier === 'trial' && msRemaining > 0;
  const isTrialExpired =
    (rawTier === 'trial' && msRemaining <= 0) ||
    (rawTier === 'free' && Boolean(trialStartedAt) && !profile?.trialConverted);

  if (isTrialActive) {
    const daysLeft = Math.max(1, Math.ceil(msRemaining / (24 * 60 * 60 * 1000)));
    const used = Math.max(0, profile?.trialAiUsesUsed ?? 0);
    const cap = PLAN_LIMITS.trial.aiUsesCap;
    const remaining = Math.max(0, cap - used);
    return {
      effectiveTier: 'trial',
      rawTier,
      billingInterval: 'none',
      isTrialActive: true,
      isTrialExpired: false,
      trialDaysRemaining: daysLeft,
      trialStartedAt,
      trialEndsAt,
      aiUsesUsed: used,
      aiUsesCap: cap,
      aiUsesRemaining: remaining,
      aiQuotaLabel: `${remaining} of ${cap} trial AI uses left`,
      activeItemsCount,
      activeItemsLimit: null,
      canCreateActiveItem: true,
      canUseAi: remaining > 0,
      statusHeadline: `7-Day Pro Trial · ${daysLeft} day${daysLeft === 1 ? '' : 's'} left`,
      statusSubtext:
        'No credit card required. On Day 8 you gently return to the Free Tier with all saved pieces intact.',
    };
  }

  // Free Tier (either returned on Day 8 or chose Free)
  const used = Math.max(0, profile?.freeAiUsesUsed ?? 0);
  const cap = PLAN_LIMITS.free.oneTimeAiUses;
  const remaining = Math.max(0, cap - used);
  const itemLimit = PLAN_LIMITS.free.maxActiveItems;

  return {
    effectiveTier: 'free',
    rawTier,
    billingInterval: 'none',
    isTrialActive: false,
    isTrialExpired,
    trialDaysRemaining: 0,
    trialStartedAt,
    trialEndsAt,
    aiUsesUsed: used,
    aiUsesCap: cap,
    aiUsesRemaining: remaining,
    aiQuotaLabel: `${remaining} of ${cap} one-time AI uses left`,
    activeItemsCount,
    activeItemsLimit: itemLimit,
    canCreateActiveItem: activeItemsCount < itemLimit,
    canUseAi: remaining > 0,
    statusHeadline: isTrialExpired ? 'Free Tier (Your saved work is safe)' : 'Free Tier',
    statusSubtext: isTrialExpired
      ? 'Your 7-day Pro trial wrapped up with zero charges. Every piece you saved stays accessible—upgrade to Pro anytime for unlimited active items & 60 monthly AI uses.'
      : `Includes up to ${itemLimit} active items and ${cap} one-time AI uses.`,
  };
}
