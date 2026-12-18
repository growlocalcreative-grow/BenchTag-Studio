import React, { useEffect, useState } from 'react';
import { Check, ExternalLink, LogOut, Plus, Save, ShieldCheck, Sparkles, X } from 'lucide-react';
import {
  BRAND_CANDIDATES,
  DEFAULT_SEASONAL_COLLECTIONS,
  PLAN_LIMITS,
  SITE_CONFIG,
} from '../config/app-config';
import { useAuth } from '../context/AuthContext';
import { updateUserCollections, updateUserShopSettings } from '../services/firestoreService';
import type { AppRoute, ProfitMode } from '../types/models';
import { BrandFlourish } from '../components/BrandFlourish';
import { PWAInstallButton } from '../components/PWAControls';

interface SettingsViewProps {
  onNavigate: (route: AppRoute) => void;
  onReplayOnboarding?: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ onNavigate, onReplayOnboarding }) => {
  const { user, profile, plan, upgradeToPro, switchToFreeTier, signOutUser } = useAuth();

  const [displayName, setDisplayName] = useState('');
  const [shopName, setShopName] = useState('My Woodshop');
  const [regionLabel, setRegionLabel] = useState('');
  const [hourlyRate, setHourlyRate] = useState(35);
  const [profitMode, setProfitMode] = useState<ProfitMode>('percent');
  const [defaultProfitMarginPct, setDefaultProfitMarginPct] = useState(35);
  const [defaultDesiredProfit, setDefaultDesiredProfit] = useState(35);
  const [defaultMarketplaceBuffer, setDefaultMarketplaceBuffer] = useState(10);
  const [defaultBoothOverheadPerItem, setDefaultBoothOverheadPerItem] = useState(5);
  const [defaultShippingSuppliesCost, setDefaultShippingSuppliesCost] = useState(4);
  const [defaultShippingPlatformFeePct, setDefaultShippingPlatformFeePct] = useState(10);

  const [collections, setCollections] = useState<string[]>(DEFAULT_SEASONAL_COLLECTIONS);
  const [newCol, setNewCol] = useState('');
  const [saving, setSaving] = useState(false);
  const [billingBusy, setBillingBusy] = useState(false);
  const [annualToggle, setAnnualToggle] = useState(true);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!profile) return;
    setDisplayName(profile.displayName || '');
    setShopName(profile.shopName || 'My Woodshop');
    setRegionLabel(profile.regionLabel || '');
    setHourlyRate(profile.hourlyRate ?? 35);
    setProfitMode(profile.profitMode ?? 'percent');
    setDefaultProfitMarginPct(profile.defaultProfitMarginPct ?? 35);
    setDefaultDesiredProfit(profile.defaultDesiredProfit ?? 35);
    setDefaultMarketplaceBuffer(profile.defaultMarketplaceBuffer ?? 10);
    setDefaultBoothOverheadPerItem(profile.defaultBoothOverheadPerItem ?? 5);
    setDefaultShippingSuppliesCost(profile.defaultShippingSuppliesCost ?? 4);
    setDefaultShippingPlatformFeePct(profile.defaultShippingPlatformFeePct ?? 10);
    setCollections(
      profile.collections?.length ? profile.collections : DEFAULT_SEASONAL_COLLECTIONS
    );
  }, [profile]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    setErrorMsg(null);
    setSavedMsg(null);
    try {
      await updateUserShopSettings(user.uid, {
        displayName,
        email: user.email || profile?.email || '',
        shopName,
        hourlyRate,
        profitMode,
        defaultProfitMarginPct,
        defaultDesiredProfit,
        defaultMarketplaceBuffer,
        defaultBoothOverheadPerItem,
        defaultShippingSuppliesCost,
        defaultShippingPlatformFeePct,
        regionLabel,
      });
      setSavedMsg('Shop pricing defaults saved. New pieces will use these numbers automatically.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not save settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleUpgrade = async () => {
    setBillingBusy(true);
    setErrorMsg(null);
    setSavedMsg(null);
    try {
      const interval = annualToggle ? 'annual' : 'monthly';
      const { canceledEmails } = await upgradeToPro(interval);
      setSavedMsg(
        `Workshop Pro (${interval === 'annual' ? `$${PLAN_LIMITS.pro.annualPriceUsd}/yr` : `$${PLAN_LIMITS.pro.monthlyPriceUsd}/mo`}) is now active!${
          canceledEmails > 0
            ? ` Automatically canceled ${canceledEmails} scheduled trial reminder email${canceledEmails === 1 ? '' : 's'}.`
            : ''
        }`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not update your plan right now.');
    } finally {
      setBillingBusy(false);
    }
  };

  const handleReturnToFree = async () => {
    setBillingBusy(true);
    setErrorMsg(null);
    setSavedMsg(null);
    try {
      await switchToFreeTier();
      setSavedMsg(
        'Switched to the $0 Free Tier. All of your saved pieces and thumbnails remain completely safe.'
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not switch plan.');
    } finally {
      setBillingBusy(false);
    }
  };

  const handleAddCollection = async () => {
    if (!user || !newCol.trim() || collections.length >= 15) return;
    const next = Array.from(new Set([...collections, newCol.trim().slice(0, 60)]));
    setCollections(next);
    setNewCol('');
    try {
      await updateUserCollections(user.uid, next);
      setSavedMsg('Updated seasonal collections.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not update collections.');
    }
  };

  const handleRemoveCollection = async (name: string) => {
    if (!user || collections.length <= 1) return;
    const next = collections.filter((c) => c !== name);
    setCollections(next);
    try {
      await updateUserCollections(user.uid, next);
      setSavedMsg(`Removed "${name}" from seasonal collections.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not remove collection.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <BrandFlourish className="mb-2" />
          <h1 className="text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl">
            Shop Settings & Plan
          </h1>
          <p className="mt-1 text-sm text-stone-600">
            Manage your plan and AI allowance, default shop rates, channel buffers, and seasonal collections.
          </p>
        </div>
        {onReplayOnboarding && (
          <button
            type="button"
            onClick={onReplayOnboarding}
            className="self-start text-xs font-semibold text-amber-800 hover:underline sm:self-auto"
          >
            Replay 3-step workshop tour
          </button>
        )}
      </div>

      {savedMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          <Check className="h-4 w-4 text-emerald-700 shrink-0" />
          <span>{savedMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
          {errorMsg}
        </div>
      )}

      {/* Plan, Trial & AI Usage Guardrails Card */}
      <section className="rounded-2xl border border-stone-200 bg-white p-6 space-y-5">
        <div className="flex flex-col justify-between gap-4 border-b border-stone-200 pb-5 md:flex-row md:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-amber-800">
              Current Plan & Usage
            </p>
            <h2 className="mt-1 text-xl font-bold text-stone-900">{plan.statusHeadline}</h2>
            <p className="mt-1 text-sm text-stone-600">{plan.statusSubtext}</p>
          </div>
          <div className="grid grid-cols-2 gap-3 font-mono tabular-nums shrink-0">
            <div className="rounded-xl border border-stone-200 bg-stone-50 px-4 py-2.5">
              <span className="block font-sans text-xs text-stone-600">AI Uses Left</span>
              <span className="text-lg font-bold text-stone-900">
                {plan.aiUsesRemaining} / {plan.aiUsesCap}
              </span>
            </div>
            <div className="rounded-xl border border-stone-200 bg-stone-50 px-4 py-2.5">
              <span className="block font-sans text-xs text-stone-600">Active Pieces</span>
              <span className="text-lg font-bold text-stone-900">
                {plan.activeItemsCount}
                {plan.activeItemsLimit !== null ? ` / ${plan.activeItemsLimit}` : ' · Unl.'}
              </span>
            </div>
          </div>
        </div>

        {plan.effectiveTier !== 'pro' ? (
          <div className="flex flex-col justify-between gap-4 rounded-xl border border-amber-200 bg-amber-50/40 p-5 md:flex-row md:items-center">
            <div className="space-y-2">
              <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-amber-900">
                <Sparkles className="h-3.5 w-3.5" />
                Upgrade to Workshop Pro
              </p>
              <p className="text-sm text-stone-800">
                Keep unlimited active pieces, {PLAN_LIMITS.pro.monthlyAiUsesCap} monthly AI uses, and
                printable booth sheets. Cancel anytime — your saved work is always yours.
              </p>
              <div className="inline-flex rounded-lg border border-stone-200 bg-white p-1">
                <button
                  type="button"
                  onClick={() => setAnnualToggle(false)}
                  className={`min-h-[34px] rounded-md px-3 text-xs font-semibold ${
                    !annualToggle ? 'bg-stone-900 text-white' : 'text-stone-700'
                  }`}
                >
                  Monthly (${PLAN_LIMITS.pro.monthlyPriceUsd}/mo)
                </button>
                <button
                  type="button"
                  onClick={() => setAnnualToggle(true)}
                  className={`min-h-[34px] rounded-md px-3 text-xs font-semibold ${
                    annualToggle ? 'bg-stone-900 text-white' : 'text-stone-700'
                  }`}
                >
                  Annual (${PLAN_LIMITS.pro.annualPriceUsd}/yr · Save ${PLAN_LIMITS.pro.annualSavingsUsd})
                </button>
              </div>
            </div>

            <button
              type="button"
              disabled={billingBusy}
              onClick={() => void handleUpgrade()}
              className="inline-flex min-h-[46px] shrink-0 items-center justify-center rounded-lg bg-amber-700 px-5 text-sm font-semibold text-white hover:bg-amber-800 disabled:opacity-60 whitespace-nowrap"
            >
              {billingBusy
                ? 'Activating...'
                : annualToggle
                  ? `Switch to Pro ($${PLAN_LIMITS.pro.annualPriceUsd}/yr)`
                  : `Switch to Pro ($${PLAN_LIMITS.pro.monthlyPriceUsd}/mo)`}
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-stone-600">
            <span className="inline-flex items-center gap-1.5 text-emerald-800 font-semibold">
              <ShieldCheck className="h-4 w-4" />
              Workshop Pro active — all trial reminder emails canceled automatically.
            </span>
            <button
              type="button"
              disabled={billingBusy}
              onClick={() => void handleReturnToFree()}
              className="font-semibold text-stone-700 underline hover:text-stone-900"
            >
              Switch back to $0 Free Tier
            </button>
          </div>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        {/* Starter Shop Defaults Form */}
        <form
          onSubmit={handleSaveSettings}
          className="rounded-2xl border border-stone-200 bg-white p-6 space-y-5 lg:col-span-7"
        >
          <h2 className="text-lg font-bold text-stone-900">Workshop Pricing Defaults</h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-xs font-semibold text-stone-700">Shop Name</span>
              <input
                type="text"
                maxLength={100}
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                className="mt-1 w-full min-h-[44px] rounded-lg border border-stone-300 px-3 text-sm focus:border-amber-700 focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-stone-700">Your Name</span>
              <input
                type="text"
                maxLength={80}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="mt-1 w-full min-h-[44px] rounded-lg border border-stone-300 px-3 text-sm focus:border-amber-700 focus:outline-none"
              />
            </label>
          </div>

          <label className="block">
            <span className="text-xs font-semibold text-stone-700">
              US State or Region Note (Optional — for your own reference & AI comp context)
            </span>
            <input
              type="text"
              maxLength={80}
              value={regionLabel}
              onChange={(e) => setRegionLabel(e.target.value)}
              placeholder="e.g., Pacific Northwest, Ohio Valley, New England..."
              className="mt-1 w-full min-h-[44px] rounded-lg border border-stone-300 px-3 text-sm focus:border-amber-700 focus:outline-none"
            />
          </label>

          <div className="grid gap-4 sm:grid-cols-3 border-t border-stone-200 pt-5">
            <label className="block">
              <span className="text-xs font-semibold text-stone-700">Hourly Shop Rate ($/hr)</span>
              <input
                type="number"
                min={0}
                max={500}
                value={hourlyRate}
                onChange={(e) => setHourlyRate(Number(e.target.value) || 0)}
                className="mt-1 w-full min-h-[44px] rounded-lg border border-stone-300 px-3 font-mono text-sm tabular-nums focus:border-amber-700 focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-stone-700">Default Profit Mode</span>
              <select
                value={profitMode}
                onChange={(e) => setProfitMode(e.target.value as ProfitMode)}
                className="mt-1 w-full min-h-[44px] rounded-lg border border-stone-300 bg-white px-3 text-sm focus:border-amber-700 focus:outline-none"
              >
                <option value="percent">Percentage (%)</option>
                <option value="flat">Flat Dollar ($)</option>
              </select>
            </label>
            {profitMode === 'percent' ? (
              <label className="block">
                <span className="text-xs font-semibold text-stone-700">Default Profit (%)</span>
                <input
                  type="number"
                  min={0}
                  max={500}
                  value={defaultProfitMarginPct}
                  onChange={(e) => setDefaultProfitMarginPct(Number(e.target.value) || 0)}
                  className="mt-1 w-full min-h-[44px] rounded-lg border border-stone-300 px-3 font-mono text-sm tabular-nums focus:border-amber-700 focus:outline-none"
                />
              </label>
            ) : (
              <label className="block">
                <span className="text-xs font-semibold text-stone-700">Default Profit ($)</span>
                <input
                  type="number"
                  min={0}
                  max={50000}
                  value={defaultDesiredProfit}
                  onChange={(e) => setDefaultDesiredProfit(Number(e.target.value) || 0)}
                  className="mt-1 w-full min-h-[44px] rounded-lg border border-stone-300 px-3 font-mono text-sm tabular-nums focus:border-amber-700 focus:outline-none"
                />
              </label>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2 border-t border-stone-200 pt-5">
            <label className="block">
              <span className="text-xs font-semibold text-stone-700">Marketplace Haggle Buffer ($)</span>
              <input
                type="number"
                min={0}
                max={500}
                value={defaultMarketplaceBuffer}
                onChange={(e) => setDefaultMarketplaceBuffer(Number(e.target.value) || 0)}
                className="mt-1 w-full min-h-[44px] rounded-lg border border-stone-300 px-3 font-mono text-sm tabular-nums focus:border-amber-700 focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-stone-700">Craft Fair Booth Overhead ($/item)</span>
              <input
                type="number"
                min={0}
                max={500}
                value={defaultBoothOverheadPerItem}
                onChange={(e) => setDefaultBoothOverheadPerItem(Number(e.target.value) || 0)}
                className="mt-1 w-full min-h-[44px] rounded-lg border border-stone-300 px-3 font-mono text-sm tabular-nums focus:border-amber-700 focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-stone-700">Shipped Packing Supplies ($)</span>
              <input
                type="number"
                min={0}
                max={500}
                step="0.5"
                value={defaultShippingSuppliesCost}
                onChange={(e) => setDefaultShippingSuppliesCost(Number(e.target.value) || 0)}
                className="mt-1 w-full min-h-[44px] rounded-lg border border-stone-300 px-3 font-mono text-sm tabular-nums focus:border-amber-700 focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-stone-700">Shipped Platform / Card Fee (%)</span>
              <input
                type="number"
                min={0}
                max={45}
                value={defaultShippingPlatformFeePct}
                onChange={(e) => setDefaultShippingPlatformFeePct(Number(e.target.value) || 0)}
                className="mt-1 w-full min-h-[44px] rounded-lg border border-stone-300 px-3 font-mono text-sm tabular-nums focus:border-amber-700 focus:outline-none"
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-[46px] items-center gap-2 rounded-lg bg-amber-700 px-5 text-sm font-semibold text-white hover:bg-amber-800 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save Shop Defaults'}
          </button>
        </form>

        {/* Right Column: Seasonal Collections + PWA Install */}
        <div className="space-y-6 lg:col-span-5">
          {/* Seasonal Collections */}
          <section className="rounded-2xl border border-stone-200 bg-white p-6 space-y-4">
            <div>
              <h2 className="text-base font-bold text-stone-900">Custom Seasonal Collections</h2>
              <p className="text-xs text-stone-500">
                Used as drag-and-drop folders in Saved Pieces (up to 15).
              </p>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                maxLength={60}
                value={newCol}
                onChange={(e) => setNewCol(e.target.value)}
                placeholder="Add seasonal folder..."
                className="min-h-[42px] flex-1 min-w-0 rounded-lg border border-stone-300 px-3 text-sm focus:border-amber-700 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => void handleAddCollection()}
                className="inline-flex min-h-[42px] items-center gap-1 rounded-lg bg-stone-900 px-3.5 text-xs font-semibold text-white hover:bg-stone-800 shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                Add
              </button>
            </div>
            <ul className="divide-y divide-stone-100">
              {collections.map((c) => (
                <li key={c} className="flex items-center justify-between py-2.5 text-sm text-stone-800">
                  <span className="truncate pr-2">{c}</span>
                  {collections.length > 1 && (
                    <button
                      type="button"
                      onClick={() => void handleRemoveCollection(c)}
                      className="flex min-h-[32px] min-w-[32px] shrink-0 items-center justify-center rounded-md text-stone-400 hover:bg-red-50 hover:text-red-700"
                      aria-label={`Remove ${c}`}
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </section>

          {/* Install PWA */}
          <section className="rounded-2xl border border-stone-200 bg-white p-6 space-y-3">
            <h2 className="text-base font-bold text-stone-900">Phone & Tablet Install (PWA)</h2>
            <p className="text-xs leading-relaxed text-stone-600">
              Install {SITE_CONFIG.brand.name} directly onto your phone home screen for one-tap pricing in the woodshop or at outdoor craft shows.
            </p>
            <PWAInstallButton />
          </section>

          {/* Account Actions (visible on mobile & desktop) */}
          <section className="card space-y-4">
            <div>
              <h2 className="text-base font-bold text-ink">Account</h2>
              {user?.email && (
                <p className="mt-0.5 truncate text-xs text-ink-soft">Signed in as {user.email}</p>
              )}
            </div>
            <div className="space-y-2.5 border-t border-line pt-4">
              <button
                type="button"
                onClick={() => onNavigate('/')}
                className="flex w-full min-h-11 items-center justify-between gap-3 rounded-xl border border-line bg-paper px-4 text-sm font-semibold text-ink transition-colors hover:bg-paper-raised"
              >
                <span className="inline-flex items-center gap-2.5">
                  <ExternalLink className="h-4 w-4 shrink-0 text-ink-soft" aria-hidden="true" />
                  Public pricing guides
                </span>
              </button>
              <button
                type="button"
                onClick={() => void signOutUser()}
                className="btn-outline w-full justify-start hover:border-red-200 hover:bg-red-50 hover:text-red-800"
              >
                <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
                Sign out
              </button>
            </div>
          </section>
        </div>
      </div>

      {/* Full-Width Brand Naming Config Reference */}
      <section className="rounded-2xl border border-stone-200 bg-white p-6 space-y-4">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-base font-bold text-stone-900">Brand Name Configuration</h2>
            <p className="mt-1 text-xs leading-relaxed text-stone-600">
              Active v1 default: <strong className="text-stone-900">{SITE_CONFIG.brand.name}</strong>. Swap{' '}
              <code className="font-mono text-[11px] text-stone-800">ACTIVE_BRAND_ID</code> in{' '}
              <code className="font-mono text-[11px] text-stone-800">src/config/app-config.ts</code> once domain availability is checked.
            </p>
          </div>
          <span className="font-mono text-xs text-stone-500 whitespace-nowrap">
            {BRAND_CANDIDATES.length} nationwide candidates
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {BRAND_CANDIDATES.map((b) => {
            const isActive = b.id === SITE_CONFIG.brand.id;
            return (
              <div
                key={b.id}
                className={`rounded-xl border p-4 ${
                  isActive ? 'border-amber-300 bg-amber-50/40' : 'border-stone-200 bg-stone-50/50'
                }`}
              >
                <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
                  <span className="text-sm font-bold text-stone-900">
                    {b.name}
                    {isActive && (
                      <span className="ml-1.5 text-xs font-semibold text-amber-800">· Active Default</span>
                    )}
                  </span>
                  <span className="font-mono text-[11px] text-stone-500 break-all">{b.domainIdea}</span>
                </div>
                <p className="mt-1.5 text-xs font-medium text-stone-700">{b.tagline}</p>
                <p className="mt-1 text-xs leading-relaxed text-stone-500">{b.rationale}</p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
