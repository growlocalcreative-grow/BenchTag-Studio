import React from 'react';
import { ArrowRight, Camera, FolderKanban, Scale, Sparkles } from 'lucide-react';
import { SITE_CONFIG } from '../config/app-config';
import { useAuth } from '../context/AuthContext';
import { formatCurrency } from '../lib/pricing';
import { resolveItemImageUrl } from '../services/imageStorage';
import type { AppRoute, WoodItem } from '../types/models';
import { BrandFlourish } from '../components/BrandFlourish';
import { ImageWithFallback } from '../components/ImageWithFallback';

interface DashboardViewProps {
  onNavigate: (route: AppRoute) => void;
  onEditItem: (item: WoodItem) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ onNavigate, onEditItem }) => {
  const { profile, items, comps, events, plan, dataLoading } = useAuth();

  const pricedItems = items.filter((i) => i.status !== 'draft');
  const activeInventory = items.filter((i) => i.status !== 'sold');
  const soldCount = items.filter((i) => i.status === 'sold').length;

  const avgProfit =
    pricedItems.length > 0
      ? pricedItems.reduce((sum, i) => sum + (i.estimatedProfit || 0), 0) / pricedItems.length
      : 0;
  const avgMarginPct =
    pricedItems.length > 0
      ? pricedItems.reduce((sum, i) => sum + (i.profitMarginPct || 0), 0) / pricedItems.length
      : 0;

  const marketAndFairReady = items.filter(
    (i) =>
      i.status !== 'sold' &&
      (i.readyChannels?.includes('marketplace') || i.readyChannels?.includes('craft_fair'))
  ).length;

  const totalProfitPotential = activeInventory.reduce(
    (sum, i) => sum + Math.max(0, i.estimatedProfit || 0),
    0
  );

  const collections = profile?.collections ?? [];
  const collectionStats = collections.map((name) => {
    const colItems = items.filter((i) => i.collectionName === name);
    const colProfit = colItems
      .filter((i) => i.status !== 'sold')
      .reduce((s, i) => s + Math.max(0, i.estimatedProfit || 0), 0);
    return { name, count: colItems.length, profit: colProfit };
  });

  return (
    <div className="space-y-8">
      {/* Welcome Row */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <BrandFlourish className="mb-2" />
          <h1 className="text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl">
            {profile?.shopName || 'My Woodshop'}
          </h1>
          <p className="mt-1 text-sm text-stone-600">
            Default rate{' '}
            <span className="font-mono font-medium tabular-nums text-stone-900">
              {formatCurrency(profile?.hourlyRate ?? 35)}/hr
            </span>
            <span className="mx-2 text-stone-300" aria-hidden="true">·</span>
            Marketplace buffer{' '}
            <span className="font-mono font-medium tabular-nums text-stone-900">
              +{formatCurrency(profile?.defaultMarketplaceBuffer ?? 10)}
            </span>
            <span className="mx-2 text-stone-300" aria-hidden="true">·</span>
            <span className="font-medium text-amber-800">{plan.aiQuotaLabel}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('/settings')}
          className="self-start text-xs font-semibold text-amber-800 hover:underline sm:self-auto"
        >
          Shop defaults & plan
        </button>
      </div>

      {/* Top 4 KPI Stat Cards */}
      <section aria-label="Workshop key metrics" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-stone-200 bg-white p-5">
          <p className="text-xs font-medium text-stone-500">Priced Items</p>
          <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-stone-900">
            {dataLoading ? '—' : pricedItems.length}
          </p>
          <p className="mt-1.5 text-xs text-stone-500">
            {items.length} saved · {soldCount} sold
          </p>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-5">
          <p className="text-xs font-medium text-stone-500">Avg. Profit / Margin</p>
          <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-stone-900">
            {dataLoading ? '—' : formatCurrency(avgProfit)}
          </p>
          <p className="mt-1.5 text-xs text-emerald-700 font-medium tabular-nums">
            {pricedItems.length > 0 ? `${Math.round(avgMarginPct)}% avg margin` : 'Price a piece to track'}
          </p>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-5">
          <p className="text-xs font-medium text-stone-500">Market & Fair Ready</p>
          <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-stone-900">
            {dataLoading ? '—' : marketAndFairReady}
          </p>
          <p className="mt-1.5 text-xs text-stone-500">
            {events.length} show{events.length === 1 ? '' : 's'} · {comps.length} saved comp{comps.length === 1 ? '' : 's'}
          </p>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-5">
          <p className="text-xs font-medium text-stone-500">Est. Profit Potential</p>
          <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-stone-900">
            {dataLoading ? '—' : formatCurrency(totalProfitPotential)}
          </p>
          <p className="mt-1.5 text-xs text-stone-500">
            Across {activeInventory.length} active build{activeInventory.length === 1 ? '' : 's'}
          </p>
        </div>
      </section>

      {/* Centerpiece Quick-Launch AI Photo Estimator Banner */}
      <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
        <div className="grid lg:grid-cols-12">
          <div className="flex flex-col justify-center p-6 sm:p-8 lg:col-span-7">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800">
              <Sparkles className="h-3.5 w-3.5" />
              AI Photo Estimator
            </p>
            <h2 className="mt-2 text-2xl font-bold text-stone-900">
              Snap a photo of your latest build for instant US comps and listing copy
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-stone-600">
              Upload a photo right from your workbench or phone camera. We identify wood and construction cues, suggest a
              realistic US comp range, apply your real shop costs, and write your Facebook Marketplace draft.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate('/estimator')}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-lg bg-amber-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-amber-800"
              >
                <Camera className="h-4 w-4" />
                Estimate a Piece from Photo
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/comps')}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-sm font-semibold text-stone-800 hover:bg-stone-50"
              >
                <Scale className="h-4 w-4 text-stone-500" />
                Log a Market Comp
              </button>
            </div>
          </div>
          <div className="hidden lg:block lg:col-span-5">
            <ImageWithFallback
              src={SITE_CONFIG.assets.sampleWalnutBoard}
              alt="Handcrafted walnut and maple end-grain cutting board ready for pricing"
              fallbackTitle="AI Photo Estimator"
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Main Content Split: Recent Pieces + Seasonal Collections */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Recent Priced Pieces */}
        <section className="rounded-2xl border border-stone-200 bg-white lg:col-span-8">
          <div className="flex items-center justify-between border-b border-stone-200 px-6 py-4">
            <h2 className="text-base font-bold text-stone-900">Recent Saved Pieces</h2>
            <button
              type="button"
              onClick={() => onNavigate('/items')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800 hover:underline"
            >
              Manage all pieces
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {dataLoading ? (
            <div className="divide-y divide-stone-100 p-6 space-y-4">
              {[1, 2, 3].map((k) => (
                <div key={k} className="h-14 animate-pulse rounded-lg bg-stone-100" />
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="p-8 text-center">
              <FolderKanban className="mx-auto h-8 w-8 text-stone-300" />
              <h3 className="mt-3 text-base font-semibold text-stone-900">No priced pieces yet</h3>
              <p className="mx-auto mt-1 max-w-sm text-sm text-stone-600">
                Start with a photo of a cutting board, planter, or small gift to save your first 4-channel price sheet.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('/estimator')}
                className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-stone-900 px-4 text-sm font-semibold text-white hover:bg-stone-800"
              >
                <Camera className="h-4 w-4" />
                Price First Piece
              </button>
            </div>
          ) : (
            <div className="divide-y divide-stone-100">
              {items.slice(0, 6).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onEditItem(item)}
                  className="flex w-full items-center gap-4 px-5 py-3.5 text-left transition-colors hover:bg-stone-50"
                >
                  <ImageWithFallback
                    src={resolveItemImageUrl(item.photoUrl, item.photoStoragePath)}
                    storagePath={item.photoStoragePath}
                    alt={item.title}
                    fallbackTitle={item.woodType || 'Wood'}
                    className="h-12 w-12 shrink-0 rounded-xl border border-stone-200 object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-stone-900">{item.title}</p>
                    <p className="mt-0.5 truncate text-xs text-stone-500">
                      {item.woodType || 'Wood'} · {item.collectionName} · {item.status}
                    </p>
                  </div>
                  <div className="hidden sm:grid grid-cols-2 gap-4 text-right font-mono text-xs tabular-nums">
                    <div>
                      <span className="block text-[11px] text-stone-400">Marketplace</span>
                      <span className="font-semibold text-stone-900">{formatCurrency(item.marketplacePrice)}</span>
                    </div>
                    <div>
                      <span className="block text-[11px] text-stone-400">Craft Fair</span>
                      <span className="font-semibold text-stone-900">{formatCurrency(item.craftFairPrice)}</span>
                    </div>
                  </div>
                  <div className="text-right font-mono text-xs tabular-nums sm:hidden">
                    <span className="block font-semibold text-stone-900">{formatCurrency(item.marketplacePrice)}</span>
                    <span className="text-emerald-700">+{formatCurrency(item.estimatedProfit)}</span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Seasonal Collections Summary */}
        <section className="rounded-2xl border border-stone-200 bg-white lg:col-span-4">
          <div className="flex items-center justify-between border-b border-stone-200 px-6 py-4">
            <h2 className="text-base font-bold text-stone-900">Seasonal Collections</h2>
            <button
              type="button"
              onClick={() => onNavigate('/items')}
              className="text-xs font-semibold text-amber-800 hover:underline"
            >
              Organize
            </button>
          </div>
          <div className="divide-y divide-stone-100">
            {collectionStats.map((col) => (
              <button
                key={col.name}
                type="button"
                onClick={() => onNavigate('/items')}
                className="flex w-full items-center justify-between px-6 py-3.5 text-left transition-colors hover:bg-stone-50"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-stone-900">{col.name}</p>
                  <p className="text-xs text-stone-500">
                    {col.count} piece{col.count === 1 ? '' : 's'}
                  </p>
                </div>
                <span className="font-mono text-xs font-semibold tabular-nums text-stone-700">
                  {formatCurrency(col.profit)} profit
                </span>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
