import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { auth } from '../lib/firebase';
import {
  evaluateUserPlan,
  getCurrentUsagePeriod,
  isAdminEmail,
  type PlanSnapshot,
} from '../lib/billing';
import {
  ensureUserProfile,
  subscribeMarketEvents,
  subscribePriceComps,
  subscribeUserProfile,
  subscribeWoodItems,
  updateUserBillingState,
} from '../services/firestoreService';
import type {
  BillingInterval,
  MarketEvent,
  PriceComp,
  UserProfile,
  WoodItem,
} from '../types/models';

export type AdminPreviewTier = 'free' | 'trial' | 'trial_expired' | 'pro' | null;

interface AuthContextValue {
  user: User | null;
  authLoading: boolean;
  dataLoading: boolean;
  profile: UserProfile | null;
  items: WoodItem[];
  comps: PriceComp[];
  events: MarketEvent[];
  plan: PlanSnapshot;
  isAdmin: boolean;
  adminPreviewTier: AdminPreviewTier;
  setAdminPreviewTier: (tier: AdminPreviewTier) => void;
  getAuthHeaders: () => Promise<Record<string, string>>;
  recordAiUsage: (serverUsage?: { tier?: string; used?: number }) => Promise<void>;
  upgradeToPro: (interval: Exclude<BillingInterval, 'none'>) => Promise<{ canceledEmails: number }>;
  switchToFreeTier: () => Promise<void>;
  syncError: string | null;
  clearSyncError: () => void;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (name: string, email: string, password: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  resendVerification: () => Promise<void>;
  refreshUser: () => Promise<boolean>;
  signOutUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [dataLoading, setDataLoading] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [items, setItems] = useState<WoodItem[]>([]);
  const [comps, setComps] = useState<PriceComp[]>([]);
  const [events, setEvents] = useState<MarketEvent[]>([]);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [verificationNonce, setVerificationNonce] = useState(0);
  const [adminPreviewTier, setAdminPreviewTier] = useState<AdminPreviewTier>(null);
  const lifecycleTriggeredRef = useRef<string | null>(null);
  const expiryTransitionedRef = useRef<string | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthLoading(false);
      if (!firebaseUser) {
        setProfile(null);
        setItems([]);
        setComps([]);
        setEvents([]);
        setDataLoading(false);
        setSyncError(null);
        setAdminPreviewTier(null);
        lifecycleTriggeredRef.current = null;
        expiryTransitionedRef.current = null;
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (authLoading || !user || !user.emailVerified) {
      return;
    }

    let active = true;
    setDataLoading(true);
    setSyncError(null);

    const unsubscribers: Array<() => void> = [];

    const initWorkspace = async () => {
      try {
        const initialProfile = await ensureUserProfile(user);
        if (!active) return;
        setProfile(initialProfile);

        // Trigger branded Welcome + 7-Day Trial Started + scheduled Day 5 / Day 8 emails once on new signups
        if (
          initialProfile.welcomeEmailSent === false &&
          lifecycleTriggeredRef.current !== user.uid
        ) {
          lifecycleTriggeredRef.current = user.uid;
          try {
            const token = await user.getIdToken();
            const res = await fetch('/api/lifecycle/signup-trial', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
              },
              body: JSON.stringify({
                makerName: initialProfile.displayName,
                shopName: initialProfile.shopName,
                trialEndsAt: initialProfile.trialEndsAt,
              }),
            });
            const data = (await res.json().catch(() => ({}))) as {
              scheduledDay5EmailId?: string;
              scheduledDay8EmailId?: string;
            };
            await updateUserBillingState(user.uid, {
              welcomeEmailSent: true,
              scheduledDay5EmailId: data.scheduledDay5EmailId || '',
              scheduledDay8EmailId: data.scheduledDay8EmailId || '',
            });
          } catch {
            // Never block workspace entry if email delivery is not configured yet
          }
        }

        const handleErr = (err: Error) => {
          if (!active) return;
          setSyncError(err.message);
        };

        unsubscribers.push(
          subscribeUserProfile(
            user.uid,
            (p) => {
              if (active && p) setProfile(p);
            },
            handleErr
          )
        );
        unsubscribers.push(
          subscribeWoodItems(
            user.uid,
            (nextItems) => {
              if (active) {
                setItems(nextItems);
                setDataLoading(false);
              }
            },
            handleErr
          )
        );
        unsubscribers.push(
          subscribePriceComps(
            user.uid,
            (nextComps) => {
              if (active) setComps(nextComps);
            },
            handleErr
          )
        );
        unsubscribers.push(
          subscribeMarketEvents(
            user.uid,
            (nextEvents) => {
              if (active) setEvents(nextEvents);
            },
            handleErr
          )
        );
      } catch (err) {
        if (active) {
          setSyncError(err instanceof Error ? err.message : 'Unable to connect to your workshop.');
          setDataLoading(false);
        }
      }
    };

    void initWorkspace();

    return () => {
      active = false;
      unsubscribers.forEach((u) => u());
    };
  }, [authLoading, user, verificationNonce]);

  const isAdmin = Boolean(user?.emailVerified && isAdminEmail(user.email));
  const activeItemsCount = useMemo(
    () => items.filter((i) => i.status !== 'sold').length,
    [items]
  );

  const plan = useMemo(
    () =>
      evaluateUserPlan(
        profile,
        activeItemsCount,
        new Date(),
        isAdmin ? adminPreviewTier : null
      ),
    [profile, activeItemsCount, isAdmin, adminPreviewTier]
  );

  // Automatic Day 8 return to Free Tier (preserves all saved items untouched)
  useEffect(() => {
    if (!user || !user.emailVerified || !profile) return;
    if (profile.planTier !== 'trial' || !profile.trialEndsAt) return;
    const endsMs = Date.parse(profile.trialEndsAt);
    if (!Number.isFinite(endsMs) || endsMs > Date.now()) return;
    if (expiryTransitionedRef.current === user.uid) return;

    expiryTransitionedRef.current = user.uid;
    void updateUserBillingState(user.uid, {
      planTier: 'free',
      billingInterval: 'none',
      trialEndedEmailHandled: true,
    });
  }, [user, profile]);

  const getAuthHeaders = async (): Promise<Record<string, string>> => {
    if (!auth.currentUser) return {};
    const token = await auth.currentUser.getIdToken();
    return { Authorization: `Bearer ${token}` };
  };

  const recordAiUsage = async (serverUsage?: { tier?: string; used?: number }) => {
    if (!user || !profile) return;
    const period = getCurrentUsagePeriod();
    const tier = (serverUsage?.tier as PlanSnapshot['effectiveTier'] | undefined) ?? plan.effectiveTier;

    if (tier === 'pro') {
      const current = profile.proUsagePeriod === period ? profile.proAiUsesUsed ?? 0 : 0;
      const next = Math.max(current + 1, serverUsage?.used ?? 0);
      await updateUserBillingState(user.uid, {
        proAiUsesUsed: next,
        proUsagePeriod: period,
      });
      return;
    }

    if (tier === 'trial') {
      const next = Math.max((profile.trialAiUsesUsed ?? 0) + 1, serverUsage?.used ?? 0);
      await updateUserBillingState(user.uid, {
        trialAiUsesUsed: next,
      });
      return;
    }

    const next = Math.max((profile.freeAiUsesUsed ?? 0) + 1, serverUsage?.used ?? 0);
    await updateUserBillingState(user.uid, {
      freeAiUsesUsed: next,
    });
  };

  const upgradeToPro = async (
    interval: Exclude<BillingInterval, 'none'>
  ): Promise<{ canceledEmails: number }> => {
    if (!user || !profile) return { canceledEmails: 0 };
    let canceledEmails = 0;

    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/billing/upgrade', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...headers,
        },
        body: JSON.stringify({
          billingInterval: interval,
          scheduledDay5EmailId: profile.scheduledDay5EmailId || '',
          scheduledDay8EmailId: profile.scheduledDay8EmailId || '',
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { canceledCount?: number };
        canceledEmails = data.canceledCount ?? 0;
      }
    } catch {
      // Proceed cleanly even if email cancellation network call is offline
    }

    await updateUserBillingState(user.uid, {
      planTier: 'pro',
      billingInterval: interval,
      trialConverted: true,
      proUsagePeriod: getCurrentUsagePeriod(),
      scheduledDay5EmailId: '',
      scheduledDay8EmailId: '',
    });

    return { canceledEmails };
  };

  const switchToFreeTier = async () => {
    if (!user) return;
    await updateUserBillingState(user.uid, {
      planTier: 'free',
      billingInterval: 'none',
    });
  };

  const signInWithGoogle = async () => {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    await signInWithPopup(auth, provider);
  };

  const signInWithEmail = async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email.trim(), password);
  };

  const signUpWithEmail = async (name: string, email: string, password: string) => {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    if (name.trim()) {
      await updateProfile(cred.user, { displayName: name.trim().slice(0, 80) });
    }
    await sendEmailVerification(cred.user);
  };

  const resetPassword = async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  };

  const resendVerification = async () => {
    if (auth.currentUser) {
      await sendEmailVerification(auth.currentUser);
    }
  };

  const refreshUser = async () => {
    if (!auth.currentUser) return false;
    await auth.currentUser.reload();
    await auth.currentUser.getIdToken(true);
    setUser({ ...auth.currentUser } as User);
    setVerificationNonce((n) => n + 1);
    return auth.currentUser.emailVerified;
  };

  const signOutUser = async () => {
    await signOut(auth);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        authLoading,
        dataLoading,
        profile,
        items,
        comps,
        events,
        plan,
        isAdmin,
        adminPreviewTier,
        setAdminPreviewTier,
        getAuthHeaders,
        recordAiUsage,
        upgradeToPro,
        switchToFreeTier,
        syncError,
        clearSyncError: () => setSyncError(null),
        signInWithGoogle,
        signInWithEmail,
        signUpWithEmail,
        resetPassword,
        resendVerification,
        refreshUser,
        signOutUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
