import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  FolderKanban,
  Layers,
  LayoutDashboard,
  Printer,
  Scale,
  Settings,
  Sparkles,
  Tag,
  X,
} from 'lucide-react';
import { SITE_CONFIG } from '../config/app-config';
import { formatCurrency } from '../lib/pricing';
import { ImageWithFallback } from './ImageWithFallback';

export interface PreviewScreenSpec {
  id: 'estimator' | 'channels' | 'catalog' | 'show_rollup';
  stepNumber: string;
  tabLabel: string;
  kicker: string;
  title: string;
  headline: string;
  caption: string;
  highlights: string[];
  icon: React.ComponentType<{ className?: string }>;
}

export const PREVIEW_SCREENS: PreviewScreenSpec[] = [
  {
    id: 'estimator',
    stepNumber: '01',
    tabLabel: 'AI Photo Estimator',
    kicker: 'Screen 01 · AI Photo Estimator',
    title: 'AI Photo Comp & Spec Sheet',
    headline: 'Snap a build and price every channel in seconds.',
    caption:
      'Snap a finished board, planter, or bench from your phone to get realistic US comp ranges, margin health, and a copy-ready listing.',
    highlights: [
      'Instant Low, Typical, and Boutique US comp range from one shop photo',
      'Built-in materials, shop hours, and margin protection before you list',
      'Copy-ready title and buyer description for Marketplace and Etsy',
    ],
    icon: Camera,
  },
  {
    id: 'channels',
    stepNumber: '02',
    tabLabel: '4-Channel Tags',
    kicker: 'Screen 02 · 4-Channel Pricing',
    title: '4-Channel Pricing Breakdown',
    headline: 'Every selling channel priced with zero guesswork.',
    caption:
      'Automatic pricing for Facebook Marketplace, Craft Fairs, Shipped (Etsy / Amazon Handmade / your site), and 2-piece Bundles.',
    highlights: [
      'Marketplace price includes a built-in haggle cushion above your floor',
      'Craft-fair tags cover your booth share and round cleanly to $5',
      'Shipped pricing grosses up platform fees and packing supplies automatically',
    ],
    icon: Tag,
  },
  {
    id: 'catalog',
    stepNumber: '03',
    tabLabel: 'Saved Pieces',
    kicker: 'Screen 03 · Workshop Catalog',
    title: 'Saved Pieces & Seasonal Folders',
    headline: 'Your workshop catalog ready for booth day.',
    caption:
      'Keep thumbnails, margins, and sold-item locks organized by show season—ready to print for booth day or quick restocks.',
    highlights: [
      'Group pieces by seasonal show folders like Holiday Gifts and Spring Markets',
      'Compare Craft Fair and Marketplace tags side by side at a glance',
      'One-tap printable booth price sheet that works offline at shows',
    ],
    icon: FolderKanban,
  },
  {
    id: 'show_rollup',
    stepNumber: '04',
    tabLabel: 'Show Roll-Up',
    kicker: 'Screen 04 · Craft-Show Roll-Up',
    title: 'Craft-Show & Batch Profit Roll-Up',
    headline: 'Every active build and show margin in one calm view.',
    caption:
      'Know your gross table revenue, booth fee coverage, and effective hourly take-home before you load the truck.',
    highlights: [
      'At-a-glance Gross Table revenue and effective $/hr take-home metrics',
      'Tracks lumber, finish, and booth fee coverage across your full batch',
      'Private cloud sync across your phone in the shop and desktop at home',
    ],
    icon: Layers,
  },
];

type PhoneNavKey = 'home' | 'price' | 'saved' | 'shows' | 'more';

const PHONE_NAV_TABS: Array<{
  key: PhoneNavKey;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { key: 'home', label: 'Home', icon: LayoutDashboard },
  { key: 'price', label: 'Price', icon: Camera },
  { key: 'saved', label: 'Saved', icon: FolderKanban },
  { key: 'shows', label: 'Shows', icon: Scale },
  { key: 'more', label: 'More', icon: Settings },
];

const ACTIVE_TAB_BY_SCREEN: Record<PreviewScreenSpec['id'], PhoneNavKey> = {
  estimator: 'price',
  channels: 'price',
  catalog: 'saved',
  show_rollup: 'home',
};

const PhoneFrame: React.FC<{
  activeTab: PhoneNavKey;
  time?: string;
  children: React.ReactNode;
  className?: string;
}> = ({ activeTab, time = '9:41', children, className = '' }) => {
  return (
    <div
      className={`rounded-[2.6rem] bg-walnut p-[9px] shadow-[0_24px_56px_-18px_rgba(35,28,22,0.42)] ring-1 ring-walnut-soft/75 ${className}`}
    >
      <div className="flex h-full flex-col overflow-hidden rounded-[2.05rem] bg-paper text-ink">
        {/* Clean status bar with Dynamic Island pill */}
        <div
          aria-hidden="true"
          className="flex items-center justify-between bg-paper px-5 pt-3 pb-2"
        >
          <span className="font-sans text-[11px] font-semibold tracking-tight text-ink tabular-nums">
            {time}
          </span>
          <span className="h-[15px] w-[62px] rounded-full bg-walnut" />
          <span className="font-sans text-[11px] font-semibold tracking-tight text-ink">5G</span>
        </div>

        {/* Screen content */}
        <div className="flex flex-1 flex-col">{children}</div>

        {/* Bottom 5-tab mobile nav bar matching WorkspaceShell */}
        <div
          aria-hidden="true"
          className="border-t border-line bg-paper-raised px-2 pt-2 pb-2.5"
        >
          <div className="grid grid-cols-5">
            {PHONE_NAV_TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = tab.key === activeTab;
              return (
                <div
                  key={tab.key}
                  className={`flex flex-col items-center justify-center gap-0.5 ${
                    isActive ? 'text-ink' : 'text-ink-soft'
                  }`}
                >
                  <span
                    className={`flex h-5 w-9 items-center justify-center rounded-full ${
                      isActive ? 'bg-glow/40 text-accent-ink' : ''
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <span
                    className={`text-[10px] leading-none ${
                      isActive ? 'font-bold text-ink' : 'font-medium text-ink-soft'
                    }`}
                  >
                    {tab.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

const PhoneScreenContent: React.FC<{ screenId: PreviewScreenSpec['id'] }> = ({ screenId }) => {
  if (screenId === 'estimator') {
    return (
      <div className="flex flex-1 flex-col">
        {/* Screen header */}
        <div className="flex items-center justify-between border-b border-line px-4 pb-2.5 pt-1">
          <div>
            <p className="text-[10px] font-medium text-ink-soft">AI Photo Estimator</p>
            <p className="font-display text-[15px] font-bold leading-tight text-ink">
              4-Channel Pricing Studio
            </p>
          </div>
          <Sparkles className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
        </div>

        <div className="flex flex-1 flex-col justify-between space-y-2.5 px-3.5 py-3">
          {/* Hero photo with clean top-left dark walnut badge */}
          <div className="relative overflow-hidden rounded-2xl border border-line bg-paper-raised">
            <ImageWithFallback
              src={SITE_CONFIG.assets.sampleWalnutBoard}
              alt="Walnut and maple end-grain cutting board"
              fallbackTitle="Walnut Board"
              className="aspect-16/11 w-full object-cover"
            />
            <span className="absolute left-2.5 top-2.5 rounded-full bg-walnut/90 px-2.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-paper backdrop-blur-xs">
              35% Margin
            </span>
          </div>

          {/* 3-card US Comp Range row */}
          <div className="grid grid-cols-3 gap-1.5">
            <div className="rounded-xl bg-walnut px-2 py-2 text-paper">
              <span className="block text-[10px] font-medium text-stone-300">Typical</span>
              <span className="money mt-0.5 block text-sm text-glow">$175</span>
            </div>
            <div className="rounded-xl border border-line bg-paper-raised px-2 py-2">
              <span className="block text-[10px] font-medium text-ink-soft">Low</span>
              <span className="money mt-0.5 block text-sm text-ink">$135</span>
            </div>
            <div className="rounded-xl border border-line bg-paper-raised px-2 py-2">
              <span className="block text-[10px] font-medium text-ink-soft">Boutique</span>
              <span className="money mt-0.5 block text-sm text-ink">$230</span>
            </div>
          </div>

          {/* Piece & channel summary row */}
          <div className="flex items-center justify-between gap-2 rounded-xl border border-line bg-paper-raised px-3 py-2">
            <div className="min-w-0">
              <p className="text-xs font-bold leading-snug text-ink">
                Walnut &amp; Maple End-Grain
              </p>
              <p className="text-[10px] text-ink-soft">Fair $165 · Mkt $173 · Etsy $182</p>
            </div>
            <Check className="h-4 w-4 shrink-0 text-accent-ink" aria-hidden="true" />
          </div>

          {/* Dark walnut profit + action bar */}
          <div className="flex items-center justify-between gap-2 rounded-2xl bg-walnut px-3 py-2.5 text-paper">
            <div>
              <span className="block text-[10px] text-stone-300">Est. Net Profit</span>
              <span className="money text-sm text-glow">+$41 · $58/hr</span>
            </div>
            <span className="rounded-lg bg-paper-raised px-2.5 py-1.5 text-[11px] font-bold text-walnut whitespace-nowrap">
              Save Piece
            </span>
          </div>
        </div>
      </div>
    );
  }

  if (screenId === 'channels') {
    const rows = [
      {
        name: 'Facebook Marketplace',
        detail: '+$15 haggle cushion',
        price: 173,
        accent: false,
      },
      {
        name: 'Craft Fair / Show',
        detail: '+$8 booth · nearest $5',
        price: 165,
        accent: false,
      },
      {
        name: 'Etsy / Shipped',
        detail: '$6 packing + 10% fee',
        price: 182,
        accent: false,
      },
      {
        name: '2-Pc Bundle',
        detail: '8% savings · +$92 profit',
        price: 292,
        accent: true,
      },
    ];
    return (
      <div className="flex flex-1 flex-col">
        <div className="flex items-center justify-between border-b border-line px-4 pb-2.5 pt-1">
          <div>
            <p className="text-[10px] font-medium text-ink-soft">4-Channel Pricing</p>
            <p className="font-display text-[15px] font-bold leading-tight text-ink">
              Pinned Selling Tags
            </p>
          </div>
          <span className="money text-[11px] text-accent-ink">Cost {formatCurrency(117)}</span>
        </div>

        <div className="flex flex-1 flex-col justify-between space-y-2 px-3.5 py-3">
          <div className="space-y-2">
            {rows.map((r) => (
              <div
                key={r.name}
                className="rounded-xl border border-line bg-paper-raised px-3 py-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-ink whitespace-nowrap">{r.name}</span>
                  <span className="money text-sm text-ink shrink-0">
                    {formatCurrency(r.price)}
                  </span>
                </div>
                <p
                  className={`mt-0.5 text-[10px] leading-snug ${
                    r.accent ? 'font-semibold text-emerald-800' : 'text-ink-soft'
                  }`}
                >
                  {r.detail}
                </p>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between rounded-2xl bg-walnut px-3 py-2.5 text-paper">
            <div>
              <span className="block text-[10px] text-stone-300">Net Profit / Piece</span>
              <span className="money text-sm text-glow">+$41 · 35% Margin</span>
            </div>
            <span className="rounded-lg bg-paper-raised px-2.5 py-1 text-[10px] font-bold text-walnut whitespace-nowrap">
              Healthy
            </span>
          </div>
        </div>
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
      <div className="flex flex-1 flex-col">
        <div className="flex items-center justify-between border-b border-line px-4 pb-2.5 pt-1">
          <div>
            <p className="text-[10px] font-medium text-ink-soft">Workshop Catalog</p>
            <p className="font-display text-[15px] font-bold leading-tight text-ink">
              Saved Pieces
            </p>
          </div>
          <span className="text-[11px] font-semibold text-accent-ink">3 Active</span>
        </div>

        <div className="flex flex-1 flex-col justify-between space-y-2.5 px-3.5 py-3">
          <div className="space-y-2">
            {pieces.map((p) => (
              <div
                key={p.title}
                className="flex items-center gap-2.5 rounded-xl border border-line bg-paper-raised p-2.5"
              >
                <ImageWithFallback
                  src={p.img}
                  alt={p.title}
                  fallbackTitle={p.title}
                  className="h-11 w-11 shrink-0 rounded-lg border border-line object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold leading-snug text-ink">{p.title}</p>
                  <p className="text-[10px] text-ink-soft">{p.folder}</p>
                </div>
                <div className="shrink-0 text-right money text-xs">
                  <p className="text-ink">{p.fair} Fair</p>
                  <p className="font-normal text-ink-soft">{p.market} Mkt</p>
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between rounded-xl border border-glow/75 bg-glow/15 px-3 py-2.5">
            <span className="text-[11px] font-semibold text-ink">
              Booth Sheet · Ready to Print
            </span>
            <Printer className="h-3.5 w-3.5 shrink-0 text-accent-ink" aria-hidden="true" />
          </div>
        </div>
      </div>
    );
  }

  // Screen 04: Show Roll-Up / Workshop Pulse (also used as left phone in Hero composition)
  return (
    <div className="flex flex-1 flex-col">
      {/* App brand top bar */}
      <div className="flex items-center justify-between border-b border-line px-4 pb-2.5 pt-1">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-walnut">
            <Tag className="h-3.5 w-3.5 text-glow" aria-hidden="true" />
          </span>
          <span className="font-display text-xs font-bold tracking-tight text-ink">
            {SITE_CONFIG.brand.name}
          </span>
        </div>
        <span className="text-[11px] font-semibold text-accent-ink">Studio</span>
      </div>

      <div className="flex flex-1 flex-col justify-between space-y-2.5 px-3.5 py-3">
        <div>
          <p className="text-[10px] font-medium text-ink-soft">Saturday Farmers Market</p>
          <p className="font-display text-[15px] font-bold leading-tight text-ink">
            Show Profit Roll-Up
          </p>
        </div>

        {/* Side-by-side KPI cards */}
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-xl border border-glow/85 bg-paper-raised p-2.5">
            <span className="block text-[10px] font-medium text-accent-ink">Gross Table</span>
            <span className="money mt-0.5 block text-base text-ink">$1,960</span>
          </div>
          <div className="rounded-xl border border-line bg-paper-raised p-2.5">
            <span className="block text-[10px] font-medium text-ink-soft">Take-Home / Hr</span>
            <span className="money mt-0.5 block text-base text-ink">$58/hr</span>
          </div>
        </div>

        {/* Featured batch card with dual thumbnails + booth fee progress */}
        <div className="space-y-2 rounded-2xl border border-line bg-paper-raised p-2.5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-bold leading-snug text-ink">Walnut End-Grain Batch</p>
              <p className="text-[10px] text-ink-soft">18 pcs · Booth $120 covered</p>
            </div>
            <span className="money text-xs text-accent-ink shrink-0">+$514</span>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <div className="relative overflow-hidden rounded-lg border border-line">
              <ImageWithFallback
                src={SITE_CONFIG.assets.sampleWalnutBoard}
                alt="Walnut cutting board fair tag"
                fallbackTitle="Board"
                className="aspect-4/3 w-full object-cover"
              />
              <span className="absolute bottom-1 left-1 rounded bg-walnut/85 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-paper">
                Fair $165
              </span>
            </div>
            <div className="relative overflow-hidden rounded-lg border border-line">
              <ImageWithFallback
                src={SITE_CONFIG.assets.sampleCedarPlanter}
                alt="Cedar patio planter fair tag"
                fallbackTitle="Planter"
                className="aspect-4/3 w-full object-cover"
              />
              <span className="absolute bottom-1 left-1 rounded bg-walnut/85 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-paper">
                Fair $130
              </span>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-[10px]">
              <span className="text-ink-soft">Booth fee coverage</span>
              <span className="money text-ink">100%</span>
            </div>
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-paper">
              <div className="h-full w-4/5 rounded-full bg-walnut" />
            </div>
          </div>
        </div>

        {/* Bottom show sheet strip */}
        <div className="flex items-center justify-between rounded-xl border border-glow/75 bg-glow/15 px-3 py-2">
          <span className="text-[11px] font-semibold text-ink">
            Saturday Market · 18 Pieces
          </span>
          <Printer className="h-3.5 w-3.5 shrink-0 text-accent-ink" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
};

/**
 * Overlapping tilted dual-phone showcase on desktop + screen-switcher phone frame on mobile.
 */
export const HeroDeviceMockups: React.FC<{ onOpenGallery: (screenId: PreviewScreenSpec['id']) => void }> = ({
  onOpenGallery,
}) => {
  const [mobileScreen, setMobileScreen] = useState<PreviewScreenSpec['id']>('estimator');
  const activeMobileMeta = PREVIEW_SCREENS.find((s) => s.id === mobileScreen) ?? PREVIEW_SCREENS[0];

  return (
    <div>
      {/* Mobile / Tablet Viewport: Screen-Switcher Tab Bar + Single Centered Phone Frame */}
      <div className="space-y-4 lg:hidden">
        <div
          role="tablist"
          aria-label="Preview BenchTag Studio screens"
          className="grid grid-cols-2 gap-1.5 rounded-xl border border-line bg-paper-raised p-1.5 sm:grid-cols-4"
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
                className={`min-h-11 rounded-lg px-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-walnut text-paper'
                    : 'text-ink-soft hover:bg-paper hover:text-ink'
                }`}
              >
                {s.stepNumber} · {s.tabLabel}
              </button>
            );
          })}
        </div>

        <div className="mx-auto w-full max-w-[300px]">
          <button
            type="button"
            onClick={() => onOpenGallery(mobileScreen)}
            aria-label={`Open full studio gallery preview of ${activeMobileMeta.title}`}
            className="block w-full rounded-[2.6rem] text-left"
          >
            <PhoneFrame activeTab={ACTIVE_TAB_BY_SCREEN[mobileScreen]}>
              <PhoneScreenContent screenId={mobileScreen} />
            </PhoneFrame>
          </button>

          <div className="mt-3 text-center">
            <button
              type="button"
              onClick={() => onOpenGallery(mobileScreen)}
              className="inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold text-accent-ink hover:underline"
            >
              Tour all 4 studio screens
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Desktop Viewport: Overlapping Editorial Dual-Phone Showcase */}
      <div className="hidden lg:block">
        <div className="relative flex items-start justify-center py-2">
          {/* Left Back Phone: Show Roll-Up / Workshop Pulse — slightly lower & counter-clockwise tilt */}
          <button
            type="button"
            onClick={() => onOpenGallery('show_rollup')}
            aria-label="Open Studio Screenshot Gallery to Show Profit Roll-Up"
            className="group relative z-10 mt-10 w-[262px] shrink-0 -rotate-2 rounded-[2.6rem] text-left transition-transform duration-200 hover:-translate-y-1.5 hover:z-30 motion-reduce:rotate-0 motion-reduce:transition-none xl:w-[276px]"
          >
            <PhoneFrame activeTab="home" time="9:41" className="min-h-[492px]">
              <PhoneScreenContent screenId="show_rollup" />
            </PhoneFrame>
          </button>

          {/* Right Front Phone: AI Photo Estimator — slightly higher, clockwise tilt, overlapping cleanly */}
          <button
            type="button"
            onClick={() => onOpenGallery('estimator')}
            aria-label="Open Studio Screenshot Gallery to AI Photo Estimator"
            className="group relative z-20 -ml-6 w-[268px] shrink-0 rotate-2 rounded-[2.6rem] text-left transition-transform duration-200 hover:-translate-y-1.5 motion-reduce:rotate-0 motion-reduce:transition-none xl:-ml-5 xl:w-[284px]"
          >
            <PhoneFrame
              activeTab="price"
              time="9:42"
              className="min-h-[504px] shadow-[0_30px_68px_-18px_rgba(35,28,22,0.48)]"
            >
              <PhoneScreenContent screenId="estimator" />
            </PhoneFrame>
          </button>
        </div>

        <div className="mt-4 flex justify-center">
          <button
            type="button"
            onClick={() => onOpenGallery('estimator')}
            className="inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold text-ink-soft transition-colors hover:text-accent-ink"
          >
            Click either screen to tour all 4 studio views
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-walnut/65 p-3 sm:p-6 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-line bg-paper shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-line bg-paper-raised px-5 py-4 sm:px-8 sm:py-5">
          <div>
            <p className="text-xs font-semibold text-accent-ink">
              Inside {SITE_CONFIG.brand.name}
            </p>
            <h2
              id="preview-modal-title"
              className="font-display text-xl font-bold tracking-tight text-ink sm:text-2xl"
            >
              Studio Screenshot Gallery
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close studio screenshot gallery"
            className="flex min-h-11 min-w-11 items-center justify-center rounded-full border border-line bg-paper text-ink-soft transition-colors hover:bg-paper-raised hover:text-ink"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Gallery Content */}
        <div className="overflow-y-auto px-5 py-5 sm:px-8 sm:py-6 space-y-6">
          {/* Numbered Screen Selector Tabs */}
          <div
            role="tablist"
            aria-label="Studio screenshots"
            className="flex flex-wrap gap-2"
          >
            {PREVIEW_SCREENS.map((s) => {
              const active = s.id === activeId;
              return (
                <button
                  key={s.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveId(s.id)}
                  className={`min-h-11 rounded-xl border px-3.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'border-walnut bg-walnut text-paper'
                      : 'border-line bg-paper-raised text-ink-soft hover:bg-paper hover:text-ink'
                  }`}
                >
                  {s.stepNumber} · {s.tabLabel}
                </button>
              );
            })}
          </div>

          {/* 2-Column Showcase: Framed Phone Left + Editorial Copy & CTA Right */}
          <div className="grid gap-8 md:grid-cols-12 md:items-center">
            {/* Left: Realistic Smartphone Frame + Pagination */}
            <div className="flex flex-col items-center md:col-span-6">
              <div className="w-full max-w-[292px]">
                <PhoneFrame
                  activeTab={ACTIVE_TAB_BY_SCREEN[activeId]}
                  time="9:41"
                  className="min-h-[504px]"
                >
                  <PhoneScreenContent screenId={activeId} />
                </PhoneFrame>
              </div>

              <div className="mt-5 flex items-center gap-3">
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Previous screen"
                  className="flex min-h-11 min-w-11 items-center justify-center rounded-full border border-line bg-paper-raised text-ink transition-colors hover:bg-paper"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <span className="money min-w-[44px] text-center text-xs text-ink-soft">
                  {activeIdx + 1} / {PREVIEW_SCREENS.length}
                </span>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Next screen"
                  className="flex min-h-11 min-w-11 items-center justify-center rounded-full border border-line bg-paper-raised text-ink transition-colors hover:bg-paper"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Right: Screen Story, Highlights & Primary Trial CTA */}
            <div className="space-y-5 md:col-span-6">
              <div className="space-y-2.5">
                <p className="text-xs font-semibold text-accent-ink">{current.kicker}</p>
                <h3 className="font-display text-2xl font-bold leading-tight text-ink sm:text-3xl">
                  {current.headline}
                </h3>
                <p className="text-sm leading-relaxed text-ink-soft">{current.caption}</p>
              </div>

              <ul className="space-y-2.5">
                {current.highlights.map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-sm text-ink">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-glow/30 text-accent-ink">
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <div className="border-t border-line pt-5 space-y-2.5">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onStartTrial();
                  }}
                  className="btn-dark w-full min-h-12 text-sm"
                >
                  <Sparkles className="h-4 w-4 text-glow" aria-hidden="true" />
                  Start 7-Day Free Trial
                </button>
                <p className="text-center text-xs text-ink-soft">
                  7-day Pro trial, no credit card required. Auto-returns to Free tier on Day 8.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
