import React, { useEffect, useState } from 'react';
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  FolderKanban,
  Layers,
  Sparkles,
  Tag,
  X,
} from 'lucide-react';
import { SITE_CONFIG } from '../config/app-config';
import { formatCurrency } from '../lib/pricing';
import { ImageWithFallback } from './ImageWithFallback';

export interface PreviewScreenSpec {
  id: 'estimator' | 'channels' | 'catalog' | 'show_rollup';
  tabLabel: string;
  title: string;
  caption: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const PREVIEW_SCREENS: PreviewScreenSpec[] = [
  {
    id: 'estimator',
    tabLabel: 'Photo Estimator',
    title: 'AI Photo Comp & Spec Sheet',
    caption:
      'Snap a finished board, planter, or bench from your phone to get realistic US comp ranges and a copy-ready listing.',
    icon: Camera,
  },
  {
    id: 'channels',
    tabLabel: '4 Channels',
    title: '4-Channel Pricing Breakdown',
    caption:
      'Automatic pricing for Facebook Marketplace, Craft Fairs, Shipped (Etsy / Amazon Handmade / your site), and Bundles.',
    icon: Tag,
  },
  {
    id: 'catalog',
    tabLabel: 'Saved Pieces',
    title: 'Saved Pieces & Seasonal Folders',
    caption:
      'Keep thumbnails, margins, and sold-item locks organized by show season—ready to print for booth day.',
    icon: FolderKanban,
  },
  {
    id: 'show_rollup',
    tabLabel: 'Show Roll-Up',
    title: 'Craft-Show & Batch Profit Roll-Up',
    caption:
      'Know your gross revenue, booth fee coverage, and effective hourly take-home before you load the truck.',
    icon: Layers,
  },
];

const ScreenMockupBody: React.FC<{ screenId: PreviewScreenSpec['id']; compact?: boolean }> = ({
  screenId,
  compact = false,
}) => {
  if (screenId === 'estimator') {
    return (
      <div className="space-y-3">
        <div className="overflow-hidden rounded-xl border border-stone-200 bg-stone-100">
          <ImageWithFallback
            src={SITE_CONFIG.assets.sampleWalnutBoard}
            alt="Walnut and maple end-grain cutting board"
            fallbackTitle="Walnut Board"
            className={compact ? 'aspect-16/10 w-full object-cover' : 'aspect-16/9 w-full object-cover'}
          />
        </div>
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-amber-800">AI Comp Estimate Ready</p>
            <p className="text-sm font-bold text-stone-900">Walnut & Maple End-Grain Board</p>
            <p className="text-xs text-stone-600">16&quot; × 12&quot; × 1.75&quot; · Beeswax finish</p>
          </div>
          <span className="rounded-lg bg-emerald-50 border border-emerald-200 px-2 py-1 font-mono text-xs font-semibold text-emerald-800">
            35% Margin
          </span>
        </div>
        <div className="grid grid-cols-3 gap-2 rounded-xl border border-stone-200 bg-stone-50 p-2.5 text-center font-mono tabular-nums">
          <div>
            <span className="block font-sans text-xs text-stone-600">Low</span>
            <span className="text-sm font-semibold text-stone-900">$135</span>
          </div>
          <div className="border-x border-stone-200">
            <span className="block font-sans text-xs font-semibold text-amber-800">Typical</span>
            <span className="text-sm font-bold text-stone-900">$175</span>
          </div>
          <div>
            <span className="block font-sans text-xs text-stone-600">Boutique</span>
            <span className="text-sm font-semibold text-stone-900">$230</span>
          </div>
        </div>
      </div>
    );
  }

  if (screenId === 'channels') {
    const rows = [
      { name: 'Facebook Marketplace', detail: 'Includes $15 haggle cushion', price: 173 },
      { name: 'Craft Fair / Show Tag', detail: 'Includes $8 booth share, nearest $5', price: 165 },
      { name: 'Etsy / Amazon / Shipped', detail: '$6 packing + 10% fee gross-up', price: 182 },
      { name: '2-Piece Gift Bundle', detail: '8% bundle savings · +$92 profit', price: 292 },
    ];
    return (
      <div className="space-y-2.5">
        <div className="flex items-center justify-between border-b border-stone-200 pb-2">
          <span className="text-xs font-semibold text-stone-700">Pinned Selling Channels</span>
          <span className="font-mono text-xs text-stone-600">Base Cost {formatCurrency(117)}</span>
        </div>
        {rows.map((r) => (
          <div
            key={r.name}
            className="flex items-center justify-between gap-2 rounded-xl border border-stone-200 bg-stone-50/80 px-3 py-2.5"
          >
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-stone-900">{r.name}</p>
              <p className="truncate text-xs text-stone-600">{r.detail}</p>
            </div>
            <span className="font-mono text-base font-bold tabular-nums text-stone-900 shrink-0">
              {formatCurrency(r.price)}
            </span>
          </div>
        ))}
      </div>
    );
  }

  if (screenId === 'catalog') {
    const pieces = [
      {
        title: 'Walnut End-Grain Board',
        folder: 'Holiday Gifts',
        img: SITE_CONFIG.assets.sampleWalnutBoard,
        market: '$173',
        fair: '$165',
      },
      {
        title: 'Cedar Patio Planter',
        folder: 'Spring Markets',
        img: SITE_CONFIG.assets.sampleCedarPlanter,
        market: '$132',
        fair: '$130',
      },
      {
        title: 'Splined Coaster 4-Pack',
        folder: 'Everyday Staples',
        img: SITE_CONFIG.assets.sampleCoasterBundle,
        market: '$47',
        fair: '$45',
      },
    ];
    return (
      <div className="space-y-2.5">
        <div className="flex items-center justify-between border-b border-stone-200 pb-2">
          <span className="text-xs font-semibold text-stone-700">Workshop Catalog</span>
          <span className="text-xs text-amber-800 font-semibold">Print Booth Sheet Ready</span>
        </div>
        {pieces.map((p) => (
          <div
            key={p.title}
            className="flex items-center gap-3 rounded-xl border border-stone-200 bg-stone-50/80 p-2.5"
          >
            <ImageWithFallback
              src={p.img}
              alt={p.title}
              fallbackTitle={p.title}
              className="h-11 w-11 shrink-0 rounded-lg border border-stone-200 object-cover"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-bold text-stone-900">{p.title}</p>
              <p className="text-xs text-stone-600">{p.folder}</p>
            </div>
            <div className="text-right font-mono text-xs tabular-nums shrink-0">
              <p className="font-bold text-stone-900">{p.fair} Fair</p>
              <p className="text-stone-600">{p.market} Mkt</p>
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="rounded-xl bg-stone-900 p-4 text-white">
        <p className="text-xs text-stone-300">Saturday Farmers Market · 18 Pieces</p>
        <div className="mt-2 grid grid-cols-2 gap-3 font-mono tabular-nums">
          <div>
            <span className="block font-sans text-xs text-stone-400">Gross Table</span>
            <span className="text-xl font-bold text-white">$1,960</span>
          </div>
          <div>
            <span className="block font-sans text-xs text-stone-400">Take-Home / Hr</span>
            <span className="text-xl font-bold text-amber-300">$58/hr</span>
          </div>
        </div>
      </div>
      <div className="space-y-2 text-xs">
        <div className="flex justify-between rounded-lg border border-stone-200 bg-stone-50 px-3 py-2">
          <span className="text-stone-700">Lumber + Finish Materials</span>
          <span className="font-mono font-semibold text-stone-900">$442</span>
        </div>
        <div className="flex justify-between rounded-lg border border-stone-200 bg-stone-50 px-3 py-2">
          <span className="text-stone-700">Booth Fee Budgeted</span>
          <span className="font-mono font-semibold text-stone-900">$120</span>
        </div>
        <div className="flex justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2">
          <span className="font-semibold text-emerald-900">Net Profit Above Shop Wage</span>
          <span className="font-mono font-bold text-emerald-800">+$514</span>
        </div>
      </div>
    </div>
  );
};

/**
 * Staggered dual-device interactive mockup on desktop + crisp screen-switcher tab bar on mobile.
 */
export const HeroDeviceMockups: React.FC<{ onOpenGallery: (screenId: PreviewScreenSpec['id']) => void }> = ({
  onOpenGallery,
}) => {
  const [mobileScreen, setMobileScreen] = useState<PreviewScreenSpec['id']>('estimator');

  return (
    <div>
      {/* Mobile / Narrow Viewport: Tab-Switched Single Device Card */}
      <div className="lg:hidden space-y-3">
        <div
          role="tablist"
          aria-label="Preview BenchTag Studio screens"
          className="grid grid-cols-2 gap-1.5 rounded-xl border border-stone-200 bg-white p-1.5 sm:grid-cols-4"
        >
          {PREVIEW_SCREENS.map((s) => {
            const active = mobileScreen === s.id;
            return (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setMobileScreen(s.id)}
                className={`min-h-[38px] rounded-lg px-2.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-stone-900 text-white'
                    : 'text-stone-700 hover:bg-stone-100'
                }`}
              >
                {s.tabLabel}
              </button>
            );
          })}
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-xs">
          <div className="mb-3 flex items-center justify-between border-b border-stone-100 pb-2.5">
            <span className="font-display text-xs font-bold text-stone-900">
              {PREVIEW_SCREENS.find((s) => s.id === mobileScreen)?.title}
            </span>
            <button
              type="button"
              onClick={() => onOpenGallery(mobileScreen)}
              className="text-xs font-semibold text-amber-800 hover:underline"
            >
              Expand
            </button>
          </div>
          <ScreenMockupBody screenId={mobileScreen} compact />
        </div>
      </div>

      {/* Desktop Viewport: Staggered Editorial Dual-Screen Device Preview */}
      <div className="hidden lg:grid lg:grid-cols-12 lg:gap-4 lg:items-start">
        <button
          type="button"
          onClick={() => onOpenGallery('estimator')}
          className="col-span-7 rounded-2xl border border-stone-200 bg-white p-4 text-left shadow-xs transition-all hover:border-amber-700/60 hover:shadow-sm"
        >
          <div className="mb-3 flex items-center justify-between border-b border-stone-100 pb-2.5">
            <span className="inline-flex items-center gap-1.5 font-display text-xs font-bold text-stone-900">
              <Sparkles className="h-3.5 w-3.5 text-amber-700" />
              AI Photo Estimator
            </span>
            <span className="font-mono text-xs text-stone-500">Screen 01</span>
          </div>
          <ScreenMockupBody screenId="estimator" compact />
        </button>

        <div className="col-span-5 space-y-4 pt-8">
          <button
            type="button"
            onClick={() => onOpenGallery('channels')}
            className="w-full rounded-2xl border border-stone-200 bg-white p-4 text-left shadow-xs transition-all hover:border-amber-700/60 hover:shadow-sm"
          >
            <div className="mb-2.5 flex items-center justify-between border-b border-stone-100 pb-2">
              <span className="font-display text-xs font-bold text-stone-900">4-Channel Tags</span>
              <span className="font-mono text-xs text-stone-500">Screen 02</span>
            </div>
            <ScreenMockupBody screenId="channels" compact />
          </button>

          <button
            type="button"
            onClick={() => onOpenGallery('show_rollup')}
            className="w-full rounded-2xl border border-stone-200 bg-stone-900 p-4 text-left text-white transition-all hover:bg-stone-800"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-amber-300">Saturday Market Roll-Up</span>
              <span className="font-mono text-xs text-stone-400">18 pcs</span>
            </div>
            <p className="mt-1.5 font-mono text-xl font-bold tabular-nums">$1,960 gross · $58/hr</p>
            <p className="mt-1 text-xs text-stone-300">Click to preview all 4 workshop screens</p>
          </button>
        </div>
      </div>
    </div>
  );
};

interface AppPreviewModalProps {
  open: boolean;
  initialScreen: PreviewScreenSpec['id'];
  onClose: () => void;
  onStartTrial: () => void;
}

export const AppPreviewModal: React.FC<AppPreviewModalProps> = ({
  open,
  initialScreen,
  onClose,
  onStartTrial,
}) => {
  const [activeId, setActiveId] = useState<PreviewScreenSpec['id']>(initialScreen);

  useEffect(() => {
    setActiveId(initialScreen);
  }, [initialScreen]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const activeIdx = PREVIEW_SCREENS.findIndex((s) => s.id === activeId);
  const current = PREVIEW_SCREENS[activeIdx] ?? PREVIEW_SCREENS[0];

  const goPrev = () => {
    const prev = (activeIdx - 1 + PREVIEW_SCREENS.length) % PREVIEW_SCREENS.length;
    setActiveId(PREVIEW_SCREENS[prev].id);
  };

  const goNext = () => {
    const next = (activeIdx + 1) % PREVIEW_SCREENS.length;
    setActiveId(PREVIEW_SCREENS[next].id);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="preview-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/65 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-amber-800">
              Interactive App Preview
            </p>
            <h2 id="preview-modal-title" className="text-lg font-bold text-stone-900">
              {current.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close preview modal"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-stone-500 hover:bg-stone-100 hover:text-stone-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Screen Tabs */}
        <div className="grid grid-cols-2 gap-1.5 border-b border-stone-200 bg-stone-50 px-5 py-3 sm:grid-cols-4">
          {PREVIEW_SCREENS.map((s) => {
            const Icon = s.icon;
            const active = s.id === activeId;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setActiveId(s.id)}
                className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-stone-900 text-white'
                    : 'bg-white text-stone-700 border border-stone-200 hover:bg-stone-100'
                }`}
              >
                <Icon className={`h-3.5 w-3.5 ${active ? 'text-amber-400' : 'text-stone-500'}`} />
                {s.tabLabel}
              </button>
            );
          })}
        </div>

        {/* Active Screen Stage */}
        <div className="max-h-[65vh] overflow-y-auto p-5 sm:p-6 space-y-4">
          <p className="text-sm text-stone-700">{current.caption}</p>
          <div className="rounded-2xl border border-stone-200 bg-[#FAF9F6] p-4 sm:p-5">
            <ScreenMockupBody screenId={activeId} />
          </div>
        </div>

        {/* Footer Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-200 bg-stone-50 px-5 py-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={goPrev}
              className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-stone-300 bg-white px-3 text-xs font-semibold text-stone-800 hover:bg-stone-100"
            >
              <ChevronLeft className="h-4 w-4" />
              Prev
            </button>
            <span className="font-mono text-xs text-stone-600 tabular-nums">
              {activeIdx + 1} / {PREVIEW_SCREENS.length}
            </span>
            <button
              type="button"
              onClick={goNext}
              className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-stone-300 bg-white px-3 text-xs font-semibold text-stone-800 hover:bg-stone-100"
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              onClose();
              onStartTrial();
            }}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-amber-700 px-4 text-xs font-semibold text-white hover:bg-amber-800"
          >
            Start 7-Day Free Trial — No Card
          </button>
        </div>
      </div>
    </div>
  );
};
