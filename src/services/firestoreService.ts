import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { DEFAULT_SEASONAL_COLLECTIONS, DEFAULT_SHOP_SETTINGS } from '../config/app-config';
import { createNewTrialDates, getCurrentUsagePeriod } from '../lib/billing';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import type {
  BillingInterval,
  ChannelKey,
  CompChannel,
  CompType,
  ItemStatus,
  MarketEvent,
  PlanTier,
  PriceComp,
  ProfitMode,
  UserProfile,
  WoodItem,
} from '../types/models';

const ALLOWED_CHANNELS: ChannelKey[] = ['marketplace', 'craft_fair', 'shipped', 'bundle'];

function clampStr(val: string | undefined | null, max: number): string {
  return (val ?? '').trim().slice(0, max);
}

function clampNum(val: number | undefined | null, min: number, max: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, n));
}

export function generateDocId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 14)
      : Math.random().toString(36).slice(2, 12);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

/**
 * Ensures the signed-in user has a starter profile document at `users/{userId}` on first sign-in.
 * Preserves existing live records intact and starts new signups on a 7-day no-card Pro trial.
 */
export async function ensureUserProfile(user: User): Promise<UserProfile> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const existing = snap.data() as UserProfile;
      // Backfill optional trial defaults gently on legacy profiles without overwriting any existing fields
      if (!existing.planTier && user.emailVerified) {
        const { trialStartedAt, trialEndsAt } = createNewTrialDates();
        const backfill = {
          planTier: 'trial' as PlanTier,
          billingInterval: 'none' as BillingInterval,
          trialStartedAt,
          trialEndsAt,
          trialConverted: false,
          freeAiUsesUsed: 0,
          trialAiUsesUsed: 0,
          proAiUsesUsed: 0,
          proUsagePeriod: getCurrentUsagePeriod(),
          welcomeEmailSent: true, // Do not retroactively spam legacy accounts
        };
        await updateDoc(ref, {
          ...backfill,
          updatedAt: serverTimestamp(),
        });
        return { ...existing, ...backfill };
      }
      return existing;
    }

    const { trialStartedAt, trialEndsAt } = createNewTrialDates();
    const defaultProfile: Omit<UserProfile, 'createdAt' | 'updatedAt'> = {
      userId: user.uid,
      displayName: clampStr(user.displayName || user.email?.split('@')[0] || 'Maker', 80),
      email: clampStr(user.email || '', 160),
      shopName: DEFAULT_SHOP_SETTINGS.shopName,
      hourlyRate: DEFAULT_SHOP_SETTINGS.hourlyRate,
      profitMode: DEFAULT_SHOP_SETTINGS.profitMode,
      defaultProfitMarginPct: DEFAULT_SHOP_SETTINGS.defaultProfitMarginPct,
      defaultDesiredProfit: DEFAULT_SHOP_SETTINGS.defaultDesiredProfit,
      defaultMarketplaceBuffer: DEFAULT_SHOP_SETTINGS.defaultMarketplaceBuffer,
      defaultBoothOverheadPerItem: DEFAULT_SHOP_SETTINGS.defaultBoothOverheadPerItem,
      defaultShippingSuppliesCost: DEFAULT_SHOP_SETTINGS.defaultShippingSuppliesCost,
      defaultShippingPlatformFeePct: DEFAULT_SHOP_SETTINGS.defaultShippingPlatformFeePct,
      regionLabel: DEFAULT_SHOP_SETTINGS.regionLabel,
      collections: [...DEFAULT_SEASONAL_COLLECTIONS],
      planTier: 'trial',
      billingInterval: 'none',
      trialStartedAt,
      trialEndsAt,
      trialConverted: false,
      freeAiUsesUsed: 0,
      trialAiUsesUsed: 0,
      proAiUsesUsed: 0,
      proUsagePeriod: getCurrentUsagePeriod(),
      scheduledDay5EmailId: '',
      scheduledDay8EmailId: '',
      welcomeEmailSent: false,
      trialEndedEmailHandled: false,
    };

    if (user.emailVerified) {
      await setDoc(ref, {
        ...defaultProfile,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return defaultProfile as UserProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeUserProfile(
  userId: string,
  onData: (profile: UserProfile | null) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = `users/${userId}`;
  return onSnapshot(
    doc(db, 'users', userId),
    (snap) => {
      onData(snap.exists() ? (snap.data() as UserProfile) : null);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) onError(wrapped);
      }
    }
  );
}

export async function updateUserShopSettings(
  userId: string,
  updates: {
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
  }
): Promise<void> {
  const path = `users/${userId}`;
  try {
    await updateDoc(doc(db, 'users', userId), {
      displayName: clampStr(updates.displayName, 80),
      email: clampStr(updates.email, 160),
      shopName: clampStr(updates.shopName || 'My Woodshop', 100),
      hourlyRate: clampNum(updates.hourlyRate, 0, 500),
      profitMode: updates.profitMode === 'flat' ? 'flat' : 'percent',
      defaultProfitMarginPct: clampNum(updates.defaultProfitMarginPct, 0, 500),
      defaultDesiredProfit: clampNum(updates.defaultDesiredProfit, 0, 50000),
      defaultMarketplaceBuffer: clampNum(updates.defaultMarketplaceBuffer, 0, 500),
      defaultBoothOverheadPerItem: clampNum(updates.defaultBoothOverheadPerItem, 0, 500),
      defaultShippingSuppliesCost: clampNum(updates.defaultShippingSuppliesCost, 0, 500),
      defaultShippingPlatformFeePct: clampNum(updates.defaultShippingPlatformFeePct, 0, 50),
      regionLabel: clampStr(updates.regionLabel, 80),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateUserCollections(userId: string, collections: string[]): Promise<void> {
  const path = `users/${userId}`;
  const sanitized = Array.from(
    new Set(collections.map((c) => clampStr(c, 80)).filter((c) => c.length > 0))
  ).slice(0, 15);
  try {
    await updateDoc(doc(db, 'users', userId), {
      collections: sanitized,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateUserBillingState(
  userId: string,
  updates: Partial<{
    planTier: PlanTier;
    billingInterval: BillingInterval;
    trialStartedAt: string;
    trialEndsAt: string;
    trialConverted: boolean;
    freeAiUsesUsed: number;
    trialAiUsesUsed: number;
    proAiUsesUsed: number;
    proUsagePeriod: string;
    scheduledDay5EmailId: string;
    scheduledDay8EmailId: string;
    welcomeEmailSent: boolean;
    trialEndedEmailHandled: boolean;
  }>
): Promise<void> {
  const path = `users/${userId}`;
  const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (updates.planTier !== undefined) payload.planTier = updates.planTier;
  if (updates.billingInterval !== undefined) payload.billingInterval = updates.billingInterval;
  if (updates.trialStartedAt !== undefined) payload.trialStartedAt = clampStr(updates.trialStartedAt, 40);
  if (updates.trialEndsAt !== undefined) payload.trialEndsAt = clampStr(updates.trialEndsAt, 40);
  if (updates.trialConverted !== undefined) payload.trialConverted = Boolean(updates.trialConverted);
  if (updates.freeAiUsesUsed !== undefined) payload.freeAiUsesUsed = clampNum(updates.freeAiUsesUsed, 0, 20);
  if (updates.trialAiUsesUsed !== undefined) payload.trialAiUsesUsed = clampNum(updates.trialAiUsesUsed, 0, 50);
  if (updates.proAiUsesUsed !== undefined) payload.proAiUsesUsed = clampNum(updates.proAiUsesUsed, 0, 500);
  if (updates.proUsagePeriod !== undefined) payload.proUsagePeriod = clampStr(updates.proUsagePeriod, 10);
  if (updates.scheduledDay5EmailId !== undefined)
    payload.scheduledDay5EmailId = clampStr(updates.scheduledDay5EmailId, 120);
  if (updates.scheduledDay8EmailId !== undefined)
    payload.scheduledDay8EmailId = clampStr(updates.scheduledDay8EmailId, 120);
  if (updates.welcomeEmailSent !== undefined) payload.welcomeEmailSent = Boolean(updates.welcomeEmailSent);
  if (updates.trialEndedEmailHandled !== undefined)
    payload.trialEndedEmailHandled = Boolean(updates.trialEndedEmailHandled);

  try {
    await updateDoc(doc(db, 'users', userId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeWoodItems(
  userId: string,
  onData: (items: WoodItem[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = `users/${userId}/items`;
  const q = query(
    collection(db, 'users', userId, 'items'),
    where('userId', '==', userId),
    orderBy('updatedAt', 'desc')
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => d.data() as WoodItem));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) onError(wrapped);
      }
    }
  );
}

export type WoodItemInput = Omit<WoodItem, 'id' | 'userId' | 'createdAt' | 'updatedAt'>;

function sanitizeWoodItemFields(input: WoodItemInput) {
  const readyChannels = (input.readyChannels ?? [])
    .filter((ch): ch is ChannelKey => ALLOWED_CHANNELS.includes(ch))
    .slice(0, 4);

  return {
    title: clampStr(input.title || 'Untitled Piece', 120),
    woodType: clampStr(input.woodType, 80),
    dimensions: clampStr(input.dimensions, 80),
    notes: clampStr(input.notes, 1500),
    collectionName: clampStr(input.collectionName || 'Everyday Staples', 80),
    status: (['draft', 'priced', 'listed', 'sold'].includes(input.status)
      ? input.status
      : 'priced') as ItemStatus,
    materialsCost: clampNum(input.materialsCost, 0, 100000),
    hoursSpent: clampNum(input.hoursSpent, 0, 1000),
    hourlyRate: clampNum(input.hourlyRate, 0, 500),
    profitMode: (input.profitMode === 'flat' ? 'flat' : 'percent') as ProfitMode,
    profitTarget: clampNum(input.profitTarget, 0, 100000),
    marketplaceBuffer: clampNum(input.marketplaceBuffer, 0, 5000),
    boothOverhead: clampNum(input.boothOverhead, 0, 5000),
    shippingSuppliesCost: clampNum(input.shippingSuppliesCost, 0, 5000),
    shippingFeePct: clampNum(input.shippingFeePct, 0, 50),
    bundleQuantity: clampNum(input.bundleQuantity, 1, 100),
    bundleDiscountPct: clampNum(input.bundleDiscountPct, 0, 60),
    marketplacePrice: clampNum(input.marketplacePrice, 0, 500000),
    craftFairPrice: clampNum(input.craftFairPrice, 0, 500000),
    shippedPrice: clampNum(input.shippedPrice, 0, 500000),
    bundlePrice: clampNum(input.bundlePrice, 0, 500000),
    baseCost: clampNum(input.baseCost, 0, 500000),
    estimatedProfit: clampNum(input.estimatedProfit, -500000, 500000),
    profitMarginPct: clampNum(input.profitMarginPct, -100, 1000),
    photoUrl: clampStr(input.photoUrl, 2000),
    photoStoragePath: clampStr(input.photoStoragePath, 500),
    aiSummary: clampStr(input.aiSummary, 2000),
    compLow: clampNum(input.compLow, 0, 500000),
    compTypical: clampNum(input.compTypical, 0, 500000),
    compHigh: clampNum(input.compHigh, 0, 500000),
    listingDraft: clampStr(input.listingDraft, 3000),
    readyChannels,
  };
}

export async function createWoodItem(
  userId: string,
  input: WoodItemInput,
  explicitId?: string
): Promise<string> {
  const itemId = explicitId || generateDocId('item');
  const path = `users/${userId}/items/${itemId}`;
  try {
    await setDoc(doc(db, 'users', userId, 'items', itemId), {
      id: itemId,
      userId,
      ...sanitizeWoodItemFields(input),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return itemId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateWoodItem(
  userId: string,
  itemId: string,
  input: WoodItemInput
): Promise<void> {
  const path = `users/${userId}/items/${itemId}`;
  try {
    await updateDoc(doc(db, 'users', userId, 'items', itemId), {
      ...sanitizeWoodItemFields(input),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function moveWoodItemToCollection(
  userId: string,
  itemId: string,
  collectionName: string
): Promise<void> {
  const path = `users/${userId}/items/${itemId}`;
  try {
    await updateDoc(doc(db, 'users', userId, 'items', itemId), {
      collectionName: clampStr(collectionName || 'Everyday Staples', 80),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateWoodItemStatus(
  userId: string,
  itemId: string,
  status: ItemStatus
): Promise<void> {
  const path = `users/${userId}/items/${itemId}`;
  try {
    await updateDoc(doc(db, 'users', userId, 'items', itemId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateWoodItemPhoto(
  userId: string,
  itemId: string,
  photoUrl: string,
  photoStoragePath: string
): Promise<void> {
  const path = `users/${userId}/items/${itemId}`;
  try {
    await updateDoc(doc(db, 'users', userId, 'items', itemId), {
      photoUrl: clampStr(photoUrl, 2000),
      photoStoragePath: clampStr(photoStoragePath, 500),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteWoodItem(userId: string, itemId: string): Promise<void> {
  const path = `users/${userId}/items/${itemId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'items', itemId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Price Comps ---
export function subscribePriceComps(
  userId: string,
  onData: (comps: PriceComp[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = `users/${userId}/comps`;
  const q = query(
    collection(db, 'users', userId, 'comps'),
    where('userId', '==', userId),
    orderBy('updatedAt', 'desc')
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => d.data() as PriceComp));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) onError(wrapped);
      }
    }
  );
}

export async function createPriceComp(
  userId: string,
  input: {
    itemName: string;
    woodType: string;
    channel: CompChannel;
    compType: CompType;
    price: number;
    regionNote: string;
    notes: string;
  }
): Promise<string> {
  const compId = generateDocId('comp');
  const path = `users/${userId}/comps/${compId}`;
  try {
    await setDoc(doc(db, 'users', userId, 'comps', compId), {
      id: compId,
      userId,
      itemName: clampStr(input.itemName || 'Woodworking Comp', 120),
      woodType: clampStr(input.woodType, 80),
      channel: input.channel,
      compType: input.compType === 'sold' ? 'sold' : 'seen',
      price: clampNum(input.price, 0, 500000),
      regionNote: clampStr(input.regionNote, 80),
      notes: clampStr(input.notes, 1000),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return compId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deletePriceComp(userId: string, compId: string): Promise<void> {
  const path = `users/${userId}/comps/${compId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'comps', compId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Craft Fair / Market Events ---
export function subscribeMarketEvents(
  userId: string,
  onData: (events: MarketEvent[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = `users/${userId}/events`;
  const q = query(
    collection(db, 'users', userId, 'events'),
    where('userId', '==', userId),
    orderBy('updatedAt', 'desc')
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => d.data() as MarketEvent));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) onError(wrapped);
      }
    }
  );
}

export async function createMarketEvent(
  userId: string,
  input: {
    name: string;
    eventDate: string;
    location: string;
    boothFee: number;
    expectedUnits: number;
    notes: string;
  }
): Promise<string> {
  const eventId = generateDocId('event');
  const path = `users/${userId}/events/${eventId}`;
  try {
    await setDoc(doc(db, 'users', userId, 'events', eventId), {
      id: eventId,
      userId,
      name: clampStr(input.name || 'Craft Show', 120),
      eventDate: clampStr(input.eventDate, 40),
      location: clampStr(input.location, 120),
      boothFee: clampNum(input.boothFee, 0, 50000),
      expectedUnits: clampNum(input.expectedUnits, 1, 10000),
      notes: clampStr(input.notes, 1000),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return eventId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteMarketEvent(userId: string, eventId: string): Promise<void> {
  const path = `users/${userId}/events/${eventId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'events', eventId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
