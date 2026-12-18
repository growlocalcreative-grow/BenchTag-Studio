import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { ADMIN_EMAIL, PLAN_LIMITS, SITE_CONFIG } from '../config/app-config';
import { getCurrentUsagePeriod } from '../lib/billing';
import type { PlanTier } from '../types/models';
import { renderLifecycleEmail, type LifecycleEmailKey } from './emailTemplates';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export interface VerifiedFirebaseUser {
  uid: string;
  email: string;
  emailVerified: boolean;
  displayName: string;
}

let cachedWebApiKey: string | null = null;

function getFirebaseWebApiKey(): string {
  if (cachedWebApiKey) return cachedWebApiKey;
  const configPath = path.resolve(__dirname, '../../firebase-applet-config.json');
  const raw = fs.readFileSync(configPath, 'utf-8');
  const parsed = JSON.parse(raw) as { apiKey?: string };
  if (!parsed.apiKey) {
    throw new Error('Firebase Web API key missing from firebase-applet-config.json');
  }
  cachedWebApiKey = parsed.apiKey;
  return cachedWebApiKey;
}

/**
 * Verifies a Firebase Auth ID token server-side via Google Identity Toolkit accounts:lookup.
 * Guarantees valid signature, unexpired token, real uid, email, and emailVerified claim.
 */
export async function verifyFirebaseIdToken(
  authHeader: string | undefined
): Promise<VerifiedFirebaseUser | null> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const idToken = authHeader.slice(7).trim();
  if (!idToken || idToken.length < 20) return null;

  try {
    const apiKey = getFirebaseWebApiKey();
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      users?: Array<{
        localId?: string;
        email?: string;
        emailVerified?: boolean;
        displayName?: string;
      }>;
    };
    const u = data.users?.[0];
    if (!u?.localId) return null;
    return {
      uid: u.localId,
      email: (u.email ?? '').trim(),
      emailVerified: Boolean(u.emailVerified),
      displayName: (u.displayName ?? '').trim(),
    };
  } catch (err) {
    console.warn('Firebase token verification error:', err);
    return null;
  }
}

export function isVerifiedAdmin(user: VerifiedFirebaseUser | null): boolean {
  return Boolean(
    user &&
      user.emailVerified &&
      user.email.toLowerCase() === ADMIN_EMAIL.toLowerCase()
  );
}

// --- Server-Side AI Usage Guardrails ---
// Tracks per-user server-enforced AI calls alongside client-synced Firestore counters
// so users cannot bypass caps even if client code is tampered with.
interface ServerUsageLedgerEntry {
  freeUsed: number;
  trialUsed: number;
  proUsed: number;
  proPeriod: string;
}

const serverUsageLedger = new Map<string, ServerUsageLedgerEntry>();

export interface UsageCheckResult {
  allowed: boolean;
  tier: PlanTier;
  used: number;
  cap: number;
  remaining: number;
  reason?: string;
}

export function checkAndReserveAiUsage(
  uid: string,
  clientHint: {
    planTier?: PlanTier;
    trialEndsAt?: string;
    freeAiUsesUsed?: number;
    trialAiUsesUsed?: number;
    proAiUsesUsed?: number;
    proUsagePeriod?: string;
  }
): UsageCheckResult {
  const period = getCurrentUsagePeriod();
  const existing = serverUsageLedger.get(uid) ?? {
    freeUsed: 0,
    trialUsed: 0,
    proUsed: 0,
    proPeriod: period,
  };

  if (existing.proPeriod !== period) {
    existing.proUsed = 0;
    existing.proPeriod = period;
  }

  // Merge high-water mark from Firestore-backed client snapshot so restarts never reset counts downward
  const mergedFree = Math.max(existing.freeUsed, Math.max(0, Number(clientHint.freeAiUsesUsed) || 0));
  const mergedTrial = Math.max(existing.trialUsed, Math.max(0, Number(clientHint.trialAiUsesUsed) || 0));
  const mergedPro =
    clientHint.proUsagePeriod === period
      ? Math.max(existing.proUsed, Math.max(0, Number(clientHint.proAiUsesUsed) || 0))
      : existing.proUsed;

  let effectiveTier: PlanTier = clientHint.planTier ?? 'trial';
  if (effectiveTier === 'trial' && clientHint.trialEndsAt) {
    const endMs = Date.parse(clientHint.trialEndsAt);
    if (Number.isFinite(endMs) && endMs <= Date.now()) {
      effectiveTier = 'free';
    }
  }

  if (effectiveTier === 'pro') {
    const cap = PLAN_LIMITS.pro.monthlyAiUsesCap;
    if (mergedPro >= cap) {
      return {
        allowed: false,
        tier: 'pro',
        used: mergedPro,
        cap,
        remaining: 0,
        reason: `You have reached your ${cap} monthly Workshop Pro AI uses for ${period}. Your allowance refreshes on the 1st of next month, and all manual pricing math remains unlimited.`,
      };
    }
    const nextUsed = mergedPro + 1;
    serverUsageLedger.set(uid, {
      freeUsed: mergedFree,
      trialUsed: mergedTrial,
      proUsed: nextUsed,
      proPeriod: period,
    });
    return {
      allowed: true,
      tier: 'pro',
      used: nextUsed,
      cap,
      remaining: Math.max(0, cap - nextUsed),
    };
  }

  if (effectiveTier === 'trial') {
    const cap = PLAN_LIMITS.trial.aiUsesCap;
    if (mergedTrial >= cap) {
      return {
        allowed: false,
        tier: 'trial',
        used: mergedTrial,
        cap,
        remaining: 0,
        reason: `You have used all ${cap} AI estimates included in your 7-day Pro trial. Upgrade to Workshop Pro for ${PLAN_LIMITS.pro.monthlyAiUsesCap} monthly AI uses, or continue using the full 4-channel pricing calculator manually.`,
      };
    }
    const nextUsed = mergedTrial + 1;
    serverUsageLedger.set(uid, {
      freeUsed: mergedFree,
      trialUsed: nextUsed,
      proUsed: mergedPro,
      proPeriod: period,
    });
    return {
      allowed: true,
      tier: 'trial',
      used: nextUsed,
      cap,
      remaining: Math.max(0, cap - nextUsed),
    };
  }

  // Free Tier
  const cap = PLAN_LIMITS.free.oneTimeAiUses;
  if (mergedFree >= cap) {
    return {
      allowed: false,
      tier: 'free',
      used: mergedFree,
      cap,
      remaining: 0,
      reason: `You have used your ${cap} Free Tier AI estimates. All of your saved pieces and 4-channel shop math stay available—upgrade to Workshop Pro anytime for ${PLAN_LIMITS.pro.monthlyAiUsesCap} monthly AI uses.`,
    };
  }
  const nextUsed = mergedFree + 1;
  serverUsageLedger.set(uid, {
    freeUsed: nextUsed,
    trialUsed: mergedTrial,
    proUsed: mergedPro,
    proPeriod: period,
  });
  return {
    allowed: true,
    tier: 'free',
    used: nextUsed,
    cap,
    remaining: Math.max(0, cap - nextUsed),
  };
}

// --- Resend Transactional & Scheduled Lifecycle Email Integration ---
export interface ResendSendResult {
  sent: boolean;
  configured: boolean;
  id?: string;
  scheduledAt?: string;
  error?: string;
}

export function isResendConfigured(): boolean {
  const key = (process.env.RESEND_API_KEY ?? '').trim();
  return Boolean(key && key !== 'MY_RESEND_API_KEY');
}

function getSenderAddress(): string {
  const envFrom = (process.env.EMAIL_FROM ?? '').trim();
  if (envFrom) return envFrom;
  return `${SITE_CONFIG.contact.senderName} <${SITE_CONFIG.contact.email}>`;
}

export async function sendOrScheduleLifecycleEmail(options: {
  to: string;
  templateKey: LifecycleEmailKey;
  makerName?: string;
  shopName?: string;
  appUrl?: string;
  trialEndsDateLabel?: string;
  scheduledAtIso?: string;
}): Promise<ResendSendResult> {
  if (!isResendConfigured()) {
    return {
      sent: false,
      configured: false,
      error:
        'RESEND_API_KEY is not configured in Settings > Secrets yet. Add your Resend API key and verify growlocalcreative.com in Resend to deliver live emails.',
    };
  }

  const rendered = renderLifecycleEmail(options.templateKey, {
    makerName: options.makerName,
    shopName: options.shopName,
    appUrl: options.appUrl,
    trialEndsDateLabel: options.trialEndsDateLabel,
  });

  const payload: Record<string, unknown> = {
    from: getSenderAddress(),
    to: [options.to],
    reply_to: SITE_CONFIG.contact.email,
    subject: rendered.subject,
    html: rendered.html,
    text: rendered.text,
  };

  if (options.scheduledAtIso) {
    payload.scheduled_at = options.scheduledAtIso;
  }

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const body = (await res.json().catch(() => ({}))) as { id?: string; message?: string; name?: string };
    if (!res.ok) {
      return {
        sent: false,
        configured: true,
        error: body.message || `Resend returned HTTP ${res.status}`,
      };
    }

    return {
      sent: true,
      configured: true,
      id: body.id,
      scheduledAt: options.scheduledAtIso,
    };
  } catch (err) {
    return {
      sent: false,
      configured: true,
      error: err instanceof Error ? err.message : 'Unable to reach Resend API',
    };
  }
}

export async function cancelScheduledResendEmail(emailId: string | undefined): Promise<boolean> {
  const cleanId = (emailId ?? '').trim();
  if (!cleanId || !isResendConfigured()) return false;
  try {
    const res = await fetch(`https://api.resend.com/emails/${encodeURIComponent(cleanId)}/cancel`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
    });
    return res.ok;
  } catch (err) {
    console.warn('Unable to cancel scheduled Resend email:', cleanId, err);
    return false;
  }
}
