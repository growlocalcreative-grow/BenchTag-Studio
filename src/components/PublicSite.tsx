import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Calculator,
  Camera,
  Check,
  ChevronDown,
  Eye,
  Layers,
  Mail,
  MapPin,
  Menu,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { PLAN_LIMITS, SITE_CONFIG } from '../config/app-config';
import {
  CHANNEL_COMPARISON_DATA,
  COMPARISON_ROWS,
  CRAFT_SHOW_ROLLUP_PRESETS,
  HOW_TO_STEPS,
  PRICING_FAQS,
  PUBLIC_PROJECT_EXAMPLES,
  TOOL_CAPABILITIES,
  US_REGIONAL_FACTORS,
  type ProjectExample,
} from '../data/publicContent';
import { calculateChannelPricing, formatCurrency } from '../lib/pricing';
import type { AppRoute, PublicRoute } from '../types/models';
import {
  AppPreviewModal,
  HeroDeviceMockups,
  type PreviewScreenSpec,
} from './AppPreviewModal';
import { BrandFlourish, HairlineDivider } from './BrandFlourish';
import { ImageWithFallback } from './ImageWithFallback';
import { PricingSection } from './PricingSection';
import { PWAInstallButton } from './PWAControls';

interface PublicSiteProps {
  route: Exclude<PublicRoute, '/auth'>;
  isSignedIn: boolean;
  onNavigate: (route: AppRoute) => void;
  onLoadExampleInWorkshop: (example: ProjectExample) => void;
}

export const PublicSite: React.FC<PublicSiteProps> = ({
  route,
  isSignedIn,
  onNavigate,
  onLoadExampleInWorkshop,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [previewModalOpen, setPreviewModalOpen] = useState(false);
  const [previewModalScreen, setPreviewModalScreen] =
    useState<PreviewScreenSpec['id']>('estimator');

  // Interactive Roll-Up #1: 4-Channel Single-Piece Pricing Calculator
  const [activePresetId, setActivePresetId] = useState<string>(PUBLIC_PROJECT_EXAMPLES[0].id);
  const [quickMaterials, setQuickMaterials] = useState(PUBLIC_PROJECT_EXAMPLES[0].materialsCost);
  const [quickHours, setQuickHours] = useState(PUBLIC_PROJECT_EXAMPLES[0].hoursSpent);
  const [quickRate, setQuickRate] = useState(PUBLIC_PROJECT_EXAMPLES[0].hourlyRate);
  const [quickProfitPct, setQuickProfitPct] = useState(PUBLIC_PROJECT_EXAMPLES[0].profitTarget);
  const [quickMarketBuffer, setQuickMarketBuffer] = useState(
    PUBLIC_PROJECT_EXAMPLES[0].marketplaceBuffer
  );
  const [quickBoothShare, setQuickBoothShare] = useState(PUBLIC_PROJECT_EXAMPLES[0].boothOverhead);

  // Interactive Roll-Up #2: Craft-Show & Batch Profit Roll-Up Simulator
  const [showPresetId, setShowPresetId] = useState<string>(CRAFT_SHOW_ROLLUP_PRESETS[0].id);
  const [showBoothFee, setShowBoothFee] = useState<number>(CRAFT_SHOW_ROLLUP_PRESETS[0].boothFee);
  const [showQuantities, setShowQuantities] = useState<Record<string, number>>(
    CRAFT_SHOW_ROLLUP_PRESETS[0].quantities
  );

  // Contact form state
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [contactSending, setContactSending] = useState(false);
  const [contactSuccess, setContactSuccess] = useState<string | null>(null);
  const [contactError, setContactError] = useState<string | null>(null);

  const openPreview = (screenId: PreviewScreenSpec['id'] = 'estimator') => {
    setPreviewModalScreen(screenId);
    setPreviewModalOpen(true);
  };

  const applyProjectPreset = (ex: ProjectExample) => {
    setActivePresetId(ex.id);
    setQuickMaterials(ex.materialsCost);
    setQuickHours(ex.hoursSpent);
    setQuickRate(ex.hourlyRate);
    setQuickProfitPct(ex.profitTarget);
    setQuickMarketBuffer(ex.marketplaceBuffer);
    setQuickBoothShare(ex.boothOverhead);
  };

  const applyShowPreset = (presetId: string) => {
    const found = CRAFT_SHOW_ROLLUP_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    setShowPresetId(found.id);
    setShowBoothFee(found.boothFee);
    setShowQuantities({ ...found.quantities });
  };

  const quickCalc = useMemo(
    () =>
      calculateChannelPricing({
        materialsCost: quickMaterials,
        hoursSpent: quickHours,
        hourlyRate: quickRate,
        profitMode: 'percent',
        profitTarget: quickProfitPct,
        marketplaceBuffer: quickMarketBuffer,
        boothOverhead: quickBoothShare,
        shippingSuppliesCost: 5,
        shippingFeePct: 10,
        bundleQuantity: 2,
        bundleDiscountPct: 10,
      }),
    [quickMaterials, quickHours, quickRate, quickProfitPct, quickMarketBuffer, quickBoothShare]
  );

  const showRollup = useMemo(() => {
    let totalPieces = 0;
    let grossRevenue = 0;
    let totalMaterials = 0;
    let totalLabor = 0;
    let totalHours = 0;

    const rows = PUBLIC_PROJECT_EXAMPLES.map((ex) => {
      const qty = Math.max(0, Math.min(200, Number(showQuantities[ex.id] ?? 0)));
      const calc = calculateChannelPricing({
        materialsCost: ex.materialsCost,
        hoursSpent: ex.hoursSpent,
        hourlyRate: ex.hourlyRate,
        profitMode: 'percent',
        profitTarget: ex.profitTarget,
        marketplaceBuffer: ex.marketplaceBuffer,
        boothOverhead: ex.boothOverhead,
        shippingSuppliesCost: ex.shippingSuppliesCost,
        shippingFeePct: ex.shippingFeePct,
        bundleQuantity: ex.bundleQuantity,
        bundleDiscountPct: ex.bundleDiscountPct,
      });
      const lineRevenue = calc.craftFairPrice * qty;
      const lineCost = calc.baseCost * qty;
      totalPieces += qty;
      grossRevenue += lineRevenue;
      totalMaterials += calc.materialsCost * qty;
      totalLabor += calc.laborCost * qty;
      totalHours += ex.hoursSpent * qty;
      return {
        ex,
        qty,
        unitTag: calc.craftFairPrice,
        lineRevenue,
        lineCost,
      };
    });

    const totalBuildCost = totalMaterials + totalLabor;
    const netProfitAfterBooth = grossRevenue - totalBuildCost - showBoothFee;
    const totalMakerTakeHome = grossRevenue - totalMaterials - showBoothFee;
    const effectiveHourly = totalHours > 0 ? totalMakerTakeHome / totalHours : 0;

    return {
      rows,
      totalPieces,
      grossRevenue,
      totalMaterials,
      totalLabor,
      totalBuildCost,
      totalHours,
      netProfitAfterBooth,
      totalMakerTakeHome,
      effectiveHourly,
    };
  }, [showQuantities, showBoothFee]);

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setContactSending(true);
    setContactError(null);
    setContactSuccess(null);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: contactName,
          email: contactEmail,
          phone: contactPhone,
          message: contactMessage,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not send your message right now.');
      }
      setContactSuccess(data.message);
      setContactName('');
      setContactEmail('');
      setContactPhone('');
      setContactMessage('');
    } catch (err) {
      setContactError(err instanceof Error ? err.message : 'Unable to send message.');
    } finally {
      setContactSending(false);
    }
  };

  const navLinkClass = (target: AppRoute) =>
    `text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
      route === target
        ? 'text-stone-900 underline decoration-amber-700 decoration-2 underline-offset-8'
        : 'text-stone-700 hover:text-stone-900'
    }`;

  const renderCalculatorBlock = () => (
    <div className="space-y-8">
      {/* Live Single-Piece 4-Channel Calculator */}
      <section
        id="live-rollup"
        className="scroll-mt-20 rounded-2xl border border-stone-200 bg-white p-6 sm:p-8 space-y-6"
      >
        <div className="flex flex-col justify-between gap-4 border-b border-stone-200 pb-6 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-amber-800">
              Free Live Calculator
            </p>
            <h2 className="mt-1 text-2xl font-bold text-stone-900">
              Test the 4-Channel Woodworking Pricing Calculator
            </h2>
          </div>
          <p className="max-w-md text-sm text-stone-700">
            Pick a sample woodworking build or enter your own materials and shop hours to see all
            four channel prices update immediately.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-xs font-semibold text-stone-700">Load a preset:</span>
          {PUBLIC_PROJECT_EXAMPLES.map((ex) => {
            const active = activePresetId === ex.id;
            return (
              <button
                key={ex.id}
                type="button"
                onClick={() => applyProjectPreset(ex)}
                className={`min-h-[36px] rounded-lg border px-3 text-xs font-semibold transition-colors ${
                  active
                    ? 'border-stone-900 bg-stone-900 text-white'
                    : 'border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100'
                }`}
              >
                {ex.shortLabel}
              </button>
            );
          })}
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="block">
            <span className="text-xs font-semibold text-stone-700">Materials Cost ($)</span>
            <input
              type="number"
              min={0}
              max={5000}
              value={quickMaterials}
              onChange={(e) => {
                setActivePresetId('');
                setQuickMaterials(Number(e.target.value) || 0);
              }}
              className="mt-1.5 w-full min-h-[44px] rounded-lg border border-stone-300 bg-stone-50 px-3 font-mono text-sm tabular-nums text-stone-900 focus:border-amber-700 focus:bg-white focus:outline-none"
            />
          </label>
          <label className="block">
            <span className="text-xs font-semibold text-stone-700">Shop Hours</span>
            <input
              type="number"
              min={0}
              max={200}
              step={0.25}
              value={quickHours}
              onChange={(e) => {
                setActivePresetId('');
                setQuickHours(Number(e.target.value) || 0);
              }}
              className="mt-1.5 w-full min-h-[44px] rounded-lg border border-stone-300 bg-stone-50 px-3 font-mono text-sm tabular-nums text-stone-900 focus:border-amber-700 focus:bg-white focus:outline-none"
            />
          </label>
          <label className="block">
            <span className="text-xs font-semibold text-stone-700">Hourly Shop Rate ($/hr)</span>
            <input
              type="number"
              min={0}
              max={250}
              value={quickRate}
              onChange={(e) => {
                setActivePresetId('');
                setQuickRate(Number(e.target.value) || 0);
              }}
              className="mt-1.5 w-full min-h-[44px] rounded-lg border border-stone-300 bg-stone-50 px-3 font-mono text-sm tabular-nums text-stone-900 focus:border-amber-700 focus:bg-white focus:outline-none"
            />
          </label>
          <label className="block">
            <span className="text-xs font-semibold text-stone-700">Desired Profit (%)</span>
            <input
              type="number"
              min={0}
              max={200}
              value={quickProfitPct}
              onChange={(e) => {
                setActivePresetId('');
                setQuickProfitPct(Number(e.target.value) || 0);
              }}
              className="mt-1.5 w-full min-h-[44px] rounded-lg border border-stone-300 bg-stone-50 px-3 font-mono text-sm tabular-nums text-stone-900 focus:border-amber-700 focus:bg-white focus:outline-none"
            />
          </label>
        </div>

        <div className="grid grid-cols-2 gap-4 rounded-xl border border-stone-200 bg-stone-50 px-4 py-3.5 sm:grid-cols-4 font-mono tabular-nums">
          <div>
            <span className="block font-sans text-xs text-stone-600">Base Build Cost</span>
            <span className="text-base font-semibold text-stone-900">
              {formatCurrency(quickCalc.baseCost)}
            </span>
          </div>
          <div>
            <span className="block font-sans text-xs text-stone-600">Shop Labor Paid</span>
            <span className="text-base font-semibold text-stone-900">
              {formatCurrency(quickCalc.laborCost)}
            </span>
          </div>
          <div>
            <span className="block font-sans text-xs text-stone-600">Shop Profit</span>
            <span className="text-base font-semibold text-emerald-800">
              +{formatCurrency(quickCalc.desiredProfit)}
            </span>
          </div>
          <div>
            <span className="block font-sans text-xs text-stone-600">Margin Health</span>
            <span
              className={`text-base font-semibold ${
                quickCalc.healthStatus === 'Below Cost'
                  ? 'text-red-700'
                  : quickCalc.healthStatus === 'Tight'
                    ? 'text-amber-800'
                    : 'text-emerald-800'
              }`}
            >
              {quickCalc.profitMarginPct}% · {quickCalc.healthStatus}
            </span>
          </div>
        </div>

        <div className="grid gap-4 border-t border-stone-200 pt-6 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="text-xs font-semibold text-stone-700">Facebook Marketplace</p>
            <p className="mt-1 font-mono text-3xl font-semibold tabular-nums text-stone-900">
              {formatCurrency(quickCalc.marketplacePrice)}
            </p>
            <p className="mt-1 text-xs text-stone-600">
              Includes {formatCurrency(quickMarketBuffer)} haggle buffer · Floor{' '}
              {formatCurrency(quickCalc.marketplaceFloor)}
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold text-stone-700">Craft Fair / Show Tag</p>
            <p className="mt-1 font-mono text-3xl font-semibold tabular-nums text-stone-900">
              {formatCurrency(quickCalc.craftFairPrice)}
            </p>
            <p className="mt-1 text-xs text-stone-600">
              Includes {formatCurrency(quickBoothShare)} booth share · Rounded to nearest $5
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold text-stone-700">Etsy / Amazon / Shipped</p>
            <p className="mt-1 font-mono text-3xl font-semibold tabular-nums text-stone-900">
              {formatCurrency(quickCalc.shippedPrice)}
            </p>
            <p className="mt-1 text-xs text-stone-600">
              Covers $5 packing + 10% platform fee gross-up
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold text-stone-700">2-Piece Bundle (10% Off)</p>
            <p className="mt-1 font-mono text-3xl font-semibold tabular-nums text-stone-900">
              {formatCurrency(quickCalc.bundlePrice)}
            </p>
            <p className="mt-1 text-xs font-semibold text-emerald-800">
              Bundle profit {formatCurrency(quickCalc.bundleTotalProfit)} ({quickCalc.bundleMarginPct}% margin)
            </p>
          </div>
        </div>
      </section>

      {/* Craft-Show & Batch Profit Roll-Up Simulator */}
      <section className="rounded-2xl border border-stone-200 bg-white overflow-hidden">
        <details open className="group">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-6 py-5 sm:px-8 hover:bg-stone-50/80">
            <div className="flex items-start gap-3">
              <Layers className="mt-0.5 h-5 w-5 shrink-0 text-amber-800" />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-amber-800">
                  Craft-Show & Batch Roll-Up Simulator
                </p>
                <h2 className="mt-0.5 text-xl font-bold text-stone-900 sm:text-2xl">
                  Roll Up a Full Craft-Show Table Before You Load the Truck
                </h2>
              </div>
            </div>
            <ChevronDown className="details-chevron h-5 w-5 shrink-0 text-stone-600 transition-transform" />
          </summary>

          <div className="border-t border-stone-200 px-6 py-6 sm:px-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-stone-700">Market scenario:</span>
                {CRAFT_SHOW_ROLLUP_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyShowPreset(preset.id)}
                    className={`min-h-[36px] rounded-lg border px-3 text-xs font-semibold transition-colors ${
                      showPresetId === preset.id
                        ? 'border-stone-900 bg-stone-900 text-white'
                        : 'border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100'
                    }`}
                  >
                    {preset.name}
                  </button>
                ))}
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-semibold text-stone-700">
                <span>Show Booth Fee ($)</span>
                <input
                  type="number"
                  min={0}
                  max={5000}
                  step={25}
                  value={showBoothFee}
                  onChange={(e) => setShowBoothFee(Math.max(0, Number(e.target.value) || 0))}
                  className="w-24 min-h-[38px] rounded-lg border border-stone-300 bg-stone-50 px-2.5 font-mono text-sm tabular-nums text-stone-900 focus:border-amber-700 focus:bg-white focus:outline-none"
                />
              </label>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {showRollup.rows.map(({ ex, qty, unitTag, lineRevenue }) => (
                <div
                  key={ex.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-stone-200 bg-stone-50 p-4"
                >
                  <div>
                    <p className="text-sm font-bold text-stone-900">{ex.shortLabel}</p>
                    <p className="mt-0.5 font-mono text-xs text-stone-600 tabular-nums">
                      {formatCurrency(unitTag)} fair tag · {ex.hoursSpent}h/pc
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <label className="inline-flex items-center gap-2 text-xs text-stone-700">
                      <span>Qty</span>
                      <input
                        type="number"
                        min={0}
                        max={200}
                        value={qty}
                        onChange={(e) => {
                          setShowPresetId('');
                          setShowQuantities((prev) => ({
                            ...prev,
                            [ex.id]: Math.max(0, Number(e.target.value) || 0),
                          }));
                        }}
                        className="w-16 min-h-[36px] rounded-md border border-stone-300 bg-white px-2 font-mono text-sm tabular-nums text-stone-900"
                      />
                    </label>
                    <span className="font-mono text-xs font-semibold tabular-nums text-stone-900">
                      {formatCurrency(lineRevenue)}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-4 rounded-xl border border-stone-200 bg-stone-900 p-5 text-white lg:grid-cols-5 font-mono tabular-nums">
              <div>
                <span className="block font-sans text-xs text-stone-300">Total Pieces</span>
                <span className="mt-1 block text-xl font-semibold">{showRollup.totalPieces}</span>
                <span className="font-sans text-xs text-stone-400">
                  {showRollup.totalHours.toFixed(1)} shop hrs
                </span>
              </div>
              <div>
                <span className="block font-sans text-xs text-stone-300">Gross Revenue</span>
                <span className="mt-1 block text-xl font-semibold">
                  {formatCurrency(showRollup.grossRevenue)}
                </span>
                <span className="font-sans text-xs text-stone-400">If table sells out</span>
              </div>
              <div>
                <span className="block font-sans text-xs text-stone-300">Lumber + Booth</span>
                <span className="mt-1 block text-xl font-semibold">
                  {formatCurrency(showRollup.totalMaterials + showBoothFee)}
                </span>
                <span className="font-sans text-xs text-stone-400">
                  {formatCurrency(showRollup.totalMaterials)} wood · {formatCurrency(showBoothFee)} booth
                </span>
              </div>
              <div>
                <span className="block font-sans text-xs text-stone-300">Net Profit (After Wage)</span>
                <span
                  className={`mt-1 block text-xl font-semibold ${
                    showRollup.netProfitAfterBooth >= 0 ? 'text-emerald-400' : 'text-red-400'
                  }`}
                >
                  {formatCurrency(showRollup.netProfitAfterBooth)}
                </span>
                <span className="font-sans text-xs text-stone-400">
                  Above {formatCurrency(showRollup.totalLabor)} labor
                </span>
              </div>
              <div className="col-span-2 lg:col-span-1">
                <span className="block font-sans text-xs text-stone-300">Take-Home / Hr</span>
                <span className="mt-1 block text-xl font-semibold text-amber-300">
                  {formatCurrency(showRollup.effectiveHourly)}/hr
                </span>
                <span className="font-sans text-xs text-stone-400">
                  {formatCurrency(showRollup.totalMakerTakeHome)} total cash
                </span>
              </div>
            </div>
          </div>
        </details>
      </section>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8F8F7] text-[#1C1917] text-base">
      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-stone-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-4 sm:px-6">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="font-display text-xl font-bold tracking-tight text-stone-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {SITE_CONFIG.brand.name}
          </button>

          <nav className="hidden md:flex items-center gap-6" aria-label="Primary">
            <button
              type="button"
              onClick={() => onNavigate('/calculator')}
              className={navLinkClass('/calculator')}
            >
              Calculator
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/channels')}
              className={navLinkClass('/channels')}
            >
              Channels
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/guides/woodworking-pricing-formula')}
              className={navLinkClass('/guides/woodworking-pricing-formula')}
            >
              Guides
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/pricing')}
              className={navLinkClass('/pricing')}
            >
              Pricing
            </button>
            <button
              type="button"
              onClick={() => onNavigate(isSignedIn ? '/dashboard' : '/auth')}
              className="text-sm font-medium text-stone-700 transition-colors hover:text-stone-900 whitespace-nowrap shrink-0"
            >
              {isSignedIn ? 'Dashboard' : 'Sign In'}
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate(isSignedIn ? '/estimator' : '/auth')}
              className="hidden sm:inline-flex min-h-[40px] items-center justify-center rounded-lg bg-amber-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-amber-800 whitespace-nowrap shrink-0"
            >
              {isSignedIn ? 'Open Estimator' : 'Start 7-Day Free Trial'}
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-stone-700 hover:bg-stone-100 md:hidden"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-stone-200 bg-white px-4 py-4 md:hidden">
            <div className="flex flex-col gap-1">
              {[
                { label: 'Home', target: '/' as AppRoute },
                { label: 'Free Calculator', target: '/calculator' as AppRoute },
                { label: 'Pricing', target: '/pricing' as AppRoute },
                { label: 'Selling Channels', target: '/channels' as AppRoute },
                { label: 'Pricing Formula Guide', target: '/guides/woodworking-pricing-formula' as AppRoute },
                { label: 'Project Examples', target: '/examples' as AppRoute },
                { label: 'FAQ', target: '/faq' as AppRoute },
                { label: 'About', target: '/about' as AppRoute },
                { label: 'Contact', target: '/contact' as AppRoute },
                {
                  label: isSignedIn ? 'My Dashboard' : 'Sign In',
                  target: (isSignedIn ? '/dashboard' : '/auth') as AppRoute,
                },
              ].map((item) => (
                <button
                  key={item.target}
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onNavigate(item.target);
                  }}
                  className="flex min-h-[44px] items-center rounded-lg px-3 text-left text-sm font-medium text-stone-800 hover:bg-stone-100"
                >
                  {item.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onNavigate(isSignedIn ? '/estimator' : '/auth');
                }}
                className="mt-2 min-h-[44px] w-full rounded-lg bg-amber-700 px-4 text-sm font-semibold text-white"
              >
                {isSignedIn ? 'Open AI Photo Estimator' : 'Start 7-Day Free Trial — No Card'}
              </button>
            </div>
          </div>
        )}
      </header>

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        {/* ================= HOME LANDING PAGE ================= */}
        {route === '/' && (
          <div className="space-y-16 sm:space-y-20">
            {/* 1. High-Converting Editorial Hero */}
            <section className="grid gap-10 lg:grid-cols-12 lg:gap-8 xl:gap-10 lg:items-center">
              <div className="space-y-5 lg:col-span-5">
                <BrandFlourish />
                <p className="text-xs font-semibold uppercase tracking-wide text-amber-800">
                  Built for Woodworkers · {PLAN_LIMITS.trial.durationDays}-Day Free Trial, No Card
                </p>
                <h1 className="text-4xl font-bold tracking-tight text-stone-900 sm:text-5xl leading-[1.06]">
                  Price every wooden build for real shop profit.
                </h1>
                <p className="max-w-xl text-base leading-relaxed text-stone-700">
                  {SITE_CONFIG.legalName} is a mobile-first woodworking pricing app and AI photo
                  estimator built for woodworkers of all skill levels selling on Facebook
                  Marketplace, Etsy, Amazon Handmade, their own site, and at craft or home shows.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => onNavigate(isSignedIn ? '/estimator' : '/auth')}
                    className="inline-flex min-h-[48px] items-center gap-2 rounded-lg bg-amber-700 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-amber-800 whitespace-nowrap"
                  >
                    <Camera className="h-4 w-4" />
                    {isSignedIn ? 'Open AI Photo Estimator' : 'Start 7-Day Free Trial'}
                  </button>
                  <button
                    type="button"
                    onClick={() => openPreview('estimator')}
                    className="inline-flex min-h-[48px] items-center gap-2 rounded-lg border border-stone-300 bg-white px-5 py-3 text-sm font-semibold text-stone-800 transition-colors hover:bg-stone-50 whitespace-nowrap"
                  >
                    <Eye className="h-4 w-4 text-amber-800" />
                    Preview App Screens
                  </button>
                </div>

                {/* Compact 3-Item Plain-English Benefit Line */}
                <div className="grid grid-cols-1 gap-2.5 pt-2 text-xs font-medium text-stone-700 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
                  <span className="inline-flex items-center gap-1.5">
                    <Check className="h-4 w-4 shrink-0 text-emerald-700" />
                    No credit card to try Pro
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Check className="h-4 w-4 shrink-0 text-emerald-700" />
                    4 channels calculated in 1 click
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Check className="h-4 w-4 shrink-0 text-emerald-700" />
                    Works offline at craft shows
                  </span>
                </div>
              </div>

              {/* Staggered Interactive Device Preview Mockups (Desktop) / Screen Switcher (Mobile) */}
              <div className="lg:col-span-7">
                <HeroDeviceMockups onOpenGallery={openPreview} />
              </div>
            </section>

            <HairlineDivider label="Why Makers Switch" />

            {/* 2. Responsive 3-Column Comparison Table (Table on Desktop, Stacked Cards on Mobile) */}
            <section aria-labelledby="comparison-heading" className="space-y-6">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-wide text-amber-800">
                  General AI & Spreadsheets vs. {SITE_CONFIG.brand.name}
                </p>
                <h2 id="comparison-heading" className="mt-1 text-2xl font-bold text-stone-900 sm:text-3xl">
                  Built for the woodshop—not generic chat prompts or messy sheets
                </h2>
              </div>

              {/* Desktop Table */}
              <div className="hidden md:block overflow-hidden rounded-2xl border border-stone-200 bg-white">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-stone-200 bg-stone-50">
                      <th className="w-[26%] px-6 py-4 text-xs font-bold uppercase tracking-wide text-stone-700">
                        What Makers Need
                      </th>
                      <th className="w-[35%] px-6 py-4 text-xs font-bold uppercase tracking-wide text-stone-600">
                        General AI / Manual Way
                      </th>
                      <th className="w-[39%] bg-amber-50/70 px-6 py-4 text-xs font-bold uppercase tracking-wide text-amber-900">
                        {SITE_CONFIG.brand.name}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200">
                    {COMPARISON_ROWS.map((row) => (
                      <tr key={row.need}>
                        <th scope="row" className="px-6 py-4 align-top font-bold text-stone-900">
                          {row.need}
                        </th>
                        <td className="px-6 py-4 align-top text-stone-600 leading-relaxed">
                          {row.manualWay}
                        </td>
                        <td className="bg-amber-50/35 px-6 py-4 align-top font-medium text-stone-900 leading-relaxed">
                          <span className="inline-flex items-start gap-2">
                            <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                            <span>{row.benchTagWay}</span>
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Stacked Cards (Zero Horizontal Overflow) */}
              <div className="space-y-3 md:hidden">
                {COMPARISON_ROWS.map((row) => (
                  <article
                    key={row.need}
                    className="rounded-2xl border border-stone-200 bg-white p-5 space-y-3"
                  >
                    <h3 className="text-base font-bold text-stone-900">{row.need}</h3>
                    <div className="rounded-xl bg-stone-50 p-3 text-sm text-stone-600">
                      <span className="block text-xs font-semibold uppercase tracking-wide text-stone-500">
                        General AI / Manual Way
                      </span>
                      <p className="mt-1 leading-relaxed">{row.manualWay}</p>
                    </div>
                    <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3 text-sm text-stone-900">
                      <span className="block text-xs font-semibold uppercase tracking-wide text-amber-900">
                        {SITE_CONFIG.brand.name}
                      </span>
                      <p className="mt-1 flex items-start gap-2 font-medium leading-relaxed">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                        <span>{row.benchTagWay}</span>
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            </section>

            <HairlineDivider label="Interactive Pricing Tools" />

            {/* 3. Live 4-Channel Calculator + Craft-Show Roll-Up */}
            {renderCalculatorBlock()}

            <HairlineDivider label="Transparent Plans" />

            {/* 4. Transparent Free vs Pro Pricing Section */}
            <PricingSection
              isSignedIn={isSignedIn}
              onStartTrial={() => onNavigate(isSignedIn ? '/settings' : '/auth')}
              onStartFree={() => onNavigate(isSignedIn ? '/settings' : '/auth')}
            />

            <HairlineDivider label="Deep-Dive Workshop Reference" />

            {/* 5. SEO-Safe Native HTML <details> Collapsible Roll-Ups on Lower Sections */}
            <section aria-label="Deep-dive workshop tools, guides, examples, and FAQs" className="space-y-4">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-wide text-amber-800">
                  Explore Everything Inside
                </p>
                <h2 className="mt-1 text-2xl font-bold text-stone-900 sm:text-3xl">
                  Tools, pricing playbooks, regional nuances, & FAQs
                </h2>
              </div>

              {/* Roll-Up A: Tools & Features Breakdown */}
              <details className="group rounded-2xl border border-stone-200 bg-white overflow-hidden">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-6 py-5 hover:bg-stone-50/80">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg font-bold text-stone-900">Tools & Features Breakdown</h3>
                      <span className="font-mono text-xs font-semibold text-amber-800">
                        {TOOL_CAPABILITIES.length} core tools
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-stone-600">
                      AI Photo Estimator, 4-channel pricing engine, show table roll-up, and printable booth sheets.
                    </p>
                  </div>
                  <ChevronDown className="details-chevron h-5 w-5 shrink-0 text-stone-600 transition-transform" />
                </summary>
                <div className="border-t border-stone-200 p-6 grid gap-4 md:grid-cols-2">
                  {TOOL_CAPABILITIES.map((tool) => (
                    <article
                      key={tool.id}
                      className="rounded-xl border border-stone-200 bg-stone-50/70 p-5 flex flex-col justify-between gap-3"
                    >
                      <div>
                        <h4 className="text-base font-bold text-stone-900">{tool.name}</h4>
                        <p className="mt-0.5 text-xs font-semibold text-amber-800">{tool.tagline}</p>
                        <p className="mt-2 text-sm leading-relaxed text-stone-700">{tool.details}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onNavigate(tool.route)}
                        className="inline-flex items-center gap-1.5 self-start text-xs font-semibold text-amber-800 hover:underline"
                      >
                        Explore {tool.name.split(' ')[0]} details
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </article>
                  ))}
                </div>
              </details>

              {/* Roll-Up B: Guides, Formula & US Regional Playbooks */}
              <details className="group rounded-2xl border border-stone-200 bg-white overflow-hidden">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-6 py-5 hover:bg-stone-50/80">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg font-bold text-stone-900">
                        Guides, 4-Step Pricing Formula & US Regional Playbooks
                      </h3>
                      <span className="font-mono text-xs font-semibold text-amber-800">
                        4 steps · 5 US regions
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-stone-600">
                      Step-by-step woodworking math plus booth fees and lumber realities across every US region.
                    </p>
                  </div>
                  <ChevronDown className="details-chevron h-5 w-5 shrink-0 text-stone-600 transition-transform" />
                </summary>
                <div className="border-t border-stone-200 p-6 space-y-6">
                  <div className="grid gap-4 md:grid-cols-2">
                    {HOW_TO_STEPS.map((step, index) => (
                      <div key={step.name} className="rounded-xl border border-stone-200 bg-stone-50/70 p-4">
                        <h4 className="text-base font-bold text-stone-900">
                          0{index + 1}. {step.name}
                        </h4>
                        <p className="mt-1.5 text-sm leading-relaxed text-stone-700">{step.text}</p>
                        <p className="mt-2 border-t border-stone-200/70 pt-2 text-xs text-stone-600">
                          <strong className="text-stone-900">Shop watch-out:</strong> {step.watchOut}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-3 border-t border-stone-200 pt-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="text-base font-bold text-stone-900">US Regional Booth & Lumber Context</h4>
                      <button
                        type="button"
                        onClick={() => onNavigate('/guides/woodworking-pricing-formula')}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800 hover:underline"
                      >
                        Read full formula guide
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="grid gap-3 md:grid-cols-2">
                      {US_REGIONAL_FACTORS.map((item) => (
                        <div key={item.id} className="rounded-xl border border-stone-200 bg-white p-4 space-y-1.5 text-sm">
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 font-bold text-stone-900">
                              <MapPin className="h-3.5 w-3.5 text-amber-800 shrink-0" />
                              {item.region}
                            </span>
                            <span className="font-mono text-xs text-stone-600">{item.typicalBoothFee}</span>
                          </div>
                          <p className="text-xs leading-relaxed text-stone-700">{item.lumberNote}</p>
                          <p className="text-xs leading-relaxed text-stone-600">{item.marketNote}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </details>

              {/* Roll-Up C: Real Priced Project Benchmarks */}
              <details className="group rounded-2xl border border-stone-200 bg-white overflow-hidden">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-6 py-5 hover:bg-stone-50/80">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg font-bold text-stone-900">
                        Real Woodworking Project Price Benchmarks
                      </h3>
                      <span className="font-mono text-xs font-semibold text-amber-800">
                        {PUBLIC_PROJECT_EXAMPLES.length} real builds
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-stone-600">
                      Inspect walnut boards, cedar planters, coaster sets, and oak benches—or load any into your calculator.
                    </p>
                  </div>
                  <ChevronDown className="details-chevron h-5 w-5 shrink-0 text-stone-600 transition-transform" />
                </summary>
                <div className="border-t border-stone-200 p-6 space-y-4">
                  <div className="grid gap-5 md:grid-cols-3">
                    {PUBLIC_PROJECT_EXAMPLES.slice(0, 3).map((ex) => {
                      const calc = calculateChannelPricing({
                        materialsCost: ex.materialsCost,
                        hoursSpent: ex.hoursSpent,
                        hourlyRate: ex.hourlyRate,
                        profitMode: 'percent',
                        profitTarget: ex.profitTarget,
                        marketplaceBuffer: ex.marketplaceBuffer,
                        boothOverhead: ex.boothOverhead,
                        shippingSuppliesCost: ex.shippingSuppliesCost,
                        shippingFeePct: ex.shippingFeePct,
                        bundleQuantity: ex.bundleQuantity,
                        bundleDiscountPct: ex.bundleDiscountPct,
                      });
                      return (
                        <article
                          key={ex.id}
                          className="flex flex-col overflow-hidden rounded-xl border border-stone-200 bg-white"
                        >
                          <ImageWithFallback
                            src={ex.imageUrl}
                            alt={ex.title}
                            fallbackTitle={ex.title}
                            className="aspect-4/3 w-full object-cover"
                          />
                          <div className="flex flex-1 flex-col p-4">
                            <h4 className="text-base font-bold text-stone-900">{ex.title}</h4>
                            <p className="mt-1 text-xs text-stone-600">
                              {ex.woodType} · {ex.dimensions}
                            </p>
                            <div className="mt-3 grid grid-cols-2 gap-y-1.5 border-y border-stone-100 py-2.5 font-mono text-xs tabular-nums">
                              <span className="text-stone-600">Marketplace</span>
                              <span className="text-right font-semibold text-stone-900">
                                {formatCurrency(calc.marketplacePrice)}
                              </span>
                              <span className="text-stone-600">Craft Fair</span>
                              <span className="text-right font-semibold text-stone-900">
                                {formatCurrency(calc.craftFairPrice)}
                              </span>
                              <span className="text-stone-600">Shipped</span>
                              <span className="text-right font-semibold text-stone-900">
                                {formatCurrency(calc.shippedPrice)}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => onLoadExampleInWorkshop(ex)}
                              className="mt-3 inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg border border-stone-300 bg-white px-3 text-xs font-semibold text-stone-800 hover:bg-stone-50"
                            >
                              <Calculator className="h-3.5 w-3.5 text-amber-800" />
                              Load into Calculator
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('/examples')}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-800 hover:underline"
                  >
                    View all {PUBLIC_PROJECT_EXAMPLES.length} detailed project breakdowns
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </details>

              {/* Roll-Up D: FAQ Preview */}
              <details className="group rounded-2xl border border-stone-200 bg-white overflow-hidden">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-6 py-5 hover:bg-stone-50/80">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg font-bold text-stone-900">Frequently Asked Questions</h3>
                      <span className="font-mono text-xs font-semibold text-amber-800">
                        {PRICING_FAQS.length} answers
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-stone-600">
                      Pricing formula basics, 7-day no-card trial, Free vs Pro limits, booth fees, and offline use.
                    </p>
                  </div>
                  <ChevronDown className="details-chevron h-5 w-5 shrink-0 text-stone-600 transition-transform" />
                </summary>
                <div className="divide-y divide-stone-200 border-t border-stone-200">
                  {PRICING_FAQS.map((faq) => (
                    <div key={faq.question} className="px-6 py-4 space-y-1.5">
                      <h4 className="text-base font-bold text-stone-900">{faq.question}</h4>
                      <p className="text-sm leading-relaxed text-stone-700">{faq.answer}</p>
                    </div>
                  ))}
                  <div className="px-6 py-4 bg-stone-50">
                    <button
                      type="button"
                      onClick={() => onNavigate('/faq')}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-800 hover:underline"
                    >
                      Open full FAQ page
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </details>
            </section>

            {/* Bottom Editorial CTA Banner */}
            <section className="rounded-2xl border border-stone-200 bg-stone-900 px-6 py-10 text-white sm:px-10">
              <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
                <div className="max-w-xl space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wide text-amber-300">
                    {PLAN_LIMITS.trial.durationDays}-Day Pro Free Trial · No Credit Card Required
                  </p>
                  <h2 className="text-2xl font-bold sm:text-3xl">
                    Ready to price your next batch without guessing?
                  </h2>
                  <p className="text-sm text-stone-300">
                    Includes {PLAN_LIMITS.trial.aiUsesCap} trial AI photo & listing uses, unlimited
                    saved pieces during trial, and a gentle return to the $0 Free Tier on Day 8.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onNavigate(isSignedIn ? '/estimator' : '/auth')}
                    className="inline-flex min-h-[48px] items-center gap-2 rounded-lg bg-amber-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-amber-500 whitespace-nowrap"
                  >
                    <Sparkles className="h-4 w-4" />
                    {isSignedIn ? 'Go to Estimator' : 'Start 7-Day Free Trial'}
                  </button>
                  <PWAInstallButton />
                </div>
              </div>
            </section>
          </div>
        )}

        {/* ================= DEDICATED PRICING PAGE ================= */}
        {route === '/pricing' && (
          <div className="space-y-12">
            <div className="max-w-3xl space-y-3">
              <BrandFlourish />
              <p className="text-xs font-semibold uppercase tracking-wide text-amber-800">
                Plans & No-Card Free Trial
              </p>
              <h1 className="text-3xl font-bold tracking-tight text-stone-900 sm:text-4xl">
                Transparent pricing for independent woodshops
              </h1>
              <p className="text-base leading-relaxed text-stone-700">
                {SITE_CONFIG.legalName} gives woodworkers selling on Facebook Marketplace, Etsy,
                Amazon Handmade, personal websites, and craft fairs a 7-day Workshop Pro trial with
                no credit card required, plus a permanent $0 Free Tier.
              </p>
            </div>

            <PricingSection
              isSignedIn={isSignedIn}
              onStartTrial={() => onNavigate(isSignedIn ? '/settings' : '/auth')}
              onStartFree={() => onNavigate(isSignedIn ? '/settings' : '/auth')}
              headingLevel="h2"
            />

            <section className="rounded-2xl border border-stone-200 bg-white p-6 sm:p-8 space-y-4">
              <h2 className="text-xl font-bold text-stone-900">How AI usage allowances work</h2>
              <div className="grid gap-4 md:grid-cols-3 text-sm">
                <div className="rounded-xl border border-stone-200 bg-stone-50 p-4">
                  <p className="font-bold text-stone-900">Free Tier ($0)</p>
                  <p className="mt-1 text-stone-700">
                    {PLAN_LIMITS.free.maxActiveItems} active pieces and{' '}
                    {PLAN_LIMITS.free.oneTimeAiUses} one-time AI photo/listing uses. Manual 4-channel
                    shop math is always unlimited.
                  </p>
                </div>
                <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4">
                  <p className="font-bold text-stone-900">7-Day Pro Trial ($0, No Card)</p>
                  <p className="mt-1 text-stone-700">
                    Unlimited active pieces and {PLAN_LIMITS.trial.aiUsesCap} trial AI uses for 7
                    full days. Automatically moves back to Free Tier on Day 8 with zero charges.
                  </p>
                </div>
                <div className="rounded-xl border border-stone-200 bg-stone-50 p-4">
                  <p className="font-bold text-stone-900">
                    Workshop Pro (${PLAN_LIMITS.pro.monthlyPriceUsd}/mo or ${PLAN_LIMITS.pro.annualPriceUsd}/yr)
                  </p>
                  <p className="mt-1 text-stone-700">
                    Unlimited active pieces and {PLAN_LIMITS.pro.monthlyAiUsesCap} monthly AI uses
                    (refreshes every calendar month) to keep pricing fair and sustainable.
                  </p>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* ================= DEDICATED FREE CALCULATOR PAGE ================= */}
        {route === '/calculator' && (
          <div className="space-y-10">
            <div className="max-w-3xl space-y-3">
              <BrandFlourish />
              <p className="text-xs font-semibold uppercase tracking-wide text-amber-800">
                Free Interactive Woodworking Tool
              </p>
              <h1 className="text-3xl font-bold tracking-tight text-stone-900 sm:text-4xl">
                Free Woodworking Pricing Calculator & Craft-Show Roll-Up
              </h1>
              <p className="text-base leading-relaxed text-stone-700">
                {SITE_CONFIG.legalName} provides a free woodworking pricing calculator for makers
                selling on Facebook Marketplace, Etsy, Amazon Handmade, personal sites, and weekend
                craft or home shows—enter your real lumber, hours, and target margin below.
              </p>
            </div>

            {renderCalculatorBlock()}
          </div>
        )}

        {/* ================= DEDICATED FAQ PAGE ================= */}
        {route === '/faq' && (
          <div className="max-w-3xl space-y-8">
            <div className="space-y-3">
              <BrandFlourish />
              <p className="text-xs font-semibold uppercase tracking-wide text-amber-800">
                Maker Help & Answers
              </p>
              <h1 className="text-3xl font-bold tracking-tight text-stone-900 sm:text-4xl">
                Woodworking Pricing & {SITE_CONFIG.brand.name} FAQs
              </h1>
              <p className="text-base leading-relaxed text-stone-700">
                Clear answers about our woodworking pricing formula, the 7-day no-card Pro trial,
                Free vs. Pro allowances, craft-fair booth math, and offline mobile access.
              </p>
            </div>

            <div className="divide-y divide-stone-200 rounded-2xl border border-stone-200 bg-white">
              {PRICING_FAQS.map((faq, idx) => (
                <details key={faq.question} open={idx < 2} className="group">
                  <summary className="flex min-h-[56px] cursor-pointer list-none items-center justify-between gap-4 px-6 py-4 text-left hover:bg-stone-50/70">
                    <h2 className="text-base font-bold text-stone-900">{faq.question}</h2>
                    <ChevronDown className="details-chevron h-5 w-5 shrink-0 text-stone-600 transition-transform" />
                  </summary>
                  <div className="px-6 pb-5 text-sm leading-relaxed text-stone-700">
                    {faq.answer}
                  </div>
                </details>
              ))}
            </div>

            <div className="rounded-2xl border border-stone-200 bg-white p-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-stone-900">Have a specific shop question?</h2>
                <p className="text-sm text-stone-700">
                  Reach our team in {SITE_CONFIG.contact.cityState} anytime.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('/contact')}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-stone-900 px-4 text-sm font-semibold text-white hover:bg-stone-800"
              >
                Contact Support
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* ================= PRICING FORMULA GUIDE PAGE ================= */}
        {route === '/guides/woodworking-pricing-formula' && (
          <article className="max-w-3xl space-y-8">
            <div className="space-y-3">
              <BrandFlourish />
              <p className="text-xs font-semibold uppercase tracking-wide text-amber-800">
                Woodworking Pricing Guide
              </p>
              <h1 className="text-3xl font-bold tracking-tight text-stone-900 sm:text-4xl">
                The Plain-English Woodworking Pricing Formula
              </h1>
              <p className="text-base leading-relaxed text-stone-700">
                {SITE_CONFIG.legalName} teaches a transparent four-part pricing formula for US
                woodworkers selling on Facebook Marketplace, Etsy, Amazon Handmade, personal sites,
                and craft fairs so every build pays both your shop wage and real business profit.
              </p>
            </div>

            <div className="rounded-2xl border border-stone-200 bg-white p-6 space-y-3 font-mono text-sm">
              <p className="font-sans text-xs font-semibold uppercase tracking-wide text-stone-600">
                Core Base Equation
              </p>
              <p className="text-base font-semibold text-stone-900">
                Base Build Cost = (Lumber + 15–20% Waste + Glue/Finish/Hardware) + (Shop Hours × Hourly Rate)
              </p>
              <p className="text-base font-semibold text-amber-800">
                Target Base Price = Base Build Cost + Desired Shop Profit (typically 30–45%)
              </p>
            </div>

            <section className="space-y-3">
              <h2 className="text-2xl font-bold text-stone-900">1. Count real materials—not just rough board feet</h2>
              <p className="leading-relaxed text-stone-700">
                Jointer pass loss, planer snipe, kerf cuts, sandpaper discs, Titebond glue, food-safe
                mineral oil, beeswax, and brass screws add up fast. Adding 15–20% waste to your
                lumber receipt plus a flat $3–$8 consumables allowance prevents hidden material leaks.
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="text-2xl font-bold text-stone-900">2. Pay your shop labor separately from business profit</h2>
              <p className="leading-relaxed text-stone-700">
                Most solo US woodworkers target $30–$50/hr for bench time (including milling,
                clamping, sanding, and finishing). Keeping labor separate from profit ensures your
                shop still earns money to replace saw blades, dust filters, and booth canopies.
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="text-2xl font-bold text-stone-900">3. Adjust the price tag for each selling channel</h2>
              <p className="leading-relaxed text-stone-700">
                Charging one flat price everywhere means Facebook Marketplace hagglers, $200 weekend
                craft-fair booth fees, or 10–15% Etsy and Amazon Handmade fees come directly out of
                your pocket. Add channel-specific buffers on top of your target base price instead.
              </p>
            </section>

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('/calculator')}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-lg bg-amber-700 px-5 text-sm font-semibold text-white hover:bg-amber-800"
              >
                Open Free Pricing Calculator
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/channels')}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-lg border border-stone-300 bg-white px-5 text-sm font-semibold text-stone-800 hover:bg-stone-50"
              >
                Compare All 4 Selling Channels
              </button>
            </div>
          </article>
        )}

        {/* ================= CHANNELS COMPARISON PAGE ================= */}
        {route === '/channels' && (
          <div className="space-y-10">
            <div className="max-w-3xl space-y-3">
              <BrandFlourish />
              <p className="text-xs font-semibold uppercase tracking-wide text-amber-800">
                4-Channel Pricing Architecture
              </p>
              <h1 className="text-3xl font-bold tracking-tight text-stone-900 sm:text-4xl">
                How to Price Wooden Pieces Across 4 Selling Channels
              </h1>
              <p className="text-base leading-relaxed text-stone-700">
                {SITE_CONFIG.legalName} calculates separate prices for Facebook Marketplace, craft
                and home shows, shipped online orders (Etsy, Amazon Handmade, your own site), and
                multi-piece bundles so your profit margin stays consistent everywhere you sell.
              </p>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              {CHANNEL_COMPARISON_DATA.map((ch) => (
                <article
                  key={ch.key}
                  className="rounded-2xl border border-stone-200 bg-white p-6 space-y-4"
                >
                  <div>
                    <h2 className="text-xl font-bold text-stone-900">{ch.name}</h2>
                    <p className="text-xs font-medium text-amber-800">{ch.subtitle}</p>
                  </div>
                  <div className="rounded-xl bg-stone-50 p-3.5 font-mono text-xs text-stone-800">
                    {ch.formulaPlain}
                  </div>
                  <dl className="space-y-2.5 text-sm">
                    <div>
                      <dt className="font-semibold text-stone-900">Best For</dt>
                      <dd className="text-stone-700">{ch.bestFor}</dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-stone-900">Hidden Cost to Watch</dt>
                      <dd className="text-stone-700">{ch.hiddenCost}</dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-stone-900">Workshop Tip</dt>
                      <dd className="text-stone-700">{ch.pricingTip}</dd>
                    </div>
                  </dl>
                </article>
              ))}
            </div>
          </div>
        )}

        {/* ================= PROJECT EXAMPLES PAGE ================= */}
        {route === '/examples' && (
          <div className="space-y-10">
            <div className="max-w-3xl space-y-3">
              <BrandFlourish />
              <p className="text-xs font-semibold uppercase tracking-wide text-amber-800">
                US Woodworking Benchmarks
              </p>
              <h1 className="text-3xl font-bold tracking-tight text-stone-900 sm:text-4xl">
                Real Woodworking Project Cost & Channel Price Examples
              </h1>
              <p className="text-base leading-relaxed text-stone-700">
                {SITE_CONFIG.legalName} benchmarks real lumber costs, shop labor hours, and
                4-channel retail prices across popular woodworking projects. Load any piece into
                your private estimator to customize for your own woodshop.
              </p>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              {PUBLIC_PROJECT_EXAMPLES.map((ex) => {
                const calc = calculateChannelPricing({
                  materialsCost: ex.materialsCost,
                  hoursSpent: ex.hoursSpent,
                  hourlyRate: ex.hourlyRate,
                  profitMode: 'percent',
                  profitTarget: ex.profitTarget,
                  marketplaceBuffer: ex.marketplaceBuffer,
                  boothOverhead: ex.boothOverhead,
                  shippingSuppliesCost: ex.shippingSuppliesCost,
                  shippingFeePct: ex.shippingFeePct,
                  bundleQuantity: ex.bundleQuantity,
                  bundleDiscountPct: ex.bundleDiscountPct,
                });
                return (
                  <article
                    key={ex.id}
                    className="overflow-hidden rounded-2xl border border-stone-200 bg-white flex flex-col"
                  >
                    <ImageWithFallback
                      src={ex.imageUrl}
                      alt={ex.title}
                      fallbackTitle={ex.title}
                      className="aspect-16/10 w-full object-cover"
                    />
                    <div className="flex flex-1 flex-col p-6 space-y-4">
                      <div>
                        <h2 className="text-xl font-bold text-stone-900">{ex.title}</h2>
                        <p className="mt-1 text-xs text-stone-600">
                          {ex.woodType} · {ex.dimensions} · {ex.hoursSpent} hrs @ ${ex.hourlyRate}/hr
                        </p>
                      </div>
                      <p className="text-sm leading-relaxed text-stone-700">{ex.summary}</p>
                      <p className="text-xs leading-relaxed text-stone-600">
                        <strong className="text-stone-900">US regional note:</strong> {ex.regionalTip}
                      </p>
                      <div className="grid grid-cols-2 gap-3 rounded-xl bg-stone-50 p-4 font-mono text-xs tabular-nums sm:grid-cols-4">
                        <div>
                          <span className="block font-sans text-stone-600">Market</span>
                          <span className="text-sm font-bold text-stone-900">
                            {formatCurrency(calc.marketplacePrice)}
                          </span>
                        </div>
                        <div>
                          <span className="block font-sans text-stone-600">Craft Fair</span>
                          <span className="text-sm font-bold text-stone-900">
                            {formatCurrency(calc.craftFairPrice)}
                          </span>
                        </div>
                        <div>
                          <span className="block font-sans text-stone-600">Shipped</span>
                          <span className="text-sm font-bold text-stone-900">
                            {formatCurrency(calc.shippedPrice)}
                          </span>
                        </div>
                        <div>
                          <span className="block font-sans text-stone-600">{ex.bundleQuantity}× Bundle</span>
                          <span className="text-sm font-bold text-stone-900">
                            {formatCurrency(calc.bundlePrice)}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onLoadExampleInWorkshop(ex)}
                        className="mt-auto inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-stone-900 px-4 text-sm font-semibold text-white hover:bg-stone-800"
                      >
                        <Calculator className="h-4 w-4 text-amber-400" />
                        Customize in My Workshop
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}

        {/* ================= ABOUT PAGE ================= */}
        {route === '/about' && (
          <div className="max-w-3xl space-y-8">
            <div className="space-y-3">
              <BrandFlourish />
              <p className="text-xs font-semibold uppercase tracking-wide text-amber-800">
                About {SITE_CONFIG.legalName} · {SITE_CONFIG.contact.cityState}
              </p>
              <h1 className="text-3xl font-bold tracking-tight text-stone-900 sm:text-4xl">
                Built so woodworkers stop undercharging for real craft
              </h1>
              <p className="text-base leading-relaxed text-stone-700">
                {SITE_CONFIG.legalName}, based in {SITE_CONFIG.contact.cityState}, builds practical
                mobile-first pricing tools for woodworkers of every skill level selling on Facebook
                Marketplace, Etsy, Amazon Handmade, personal websites, and craft or home shows.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-stone-200 bg-white p-6 space-y-2">
                <h2 className="text-lg font-bold text-stone-900">Plain-English Shop Math</h2>
                <p className="text-sm leading-relaxed text-stone-700">
                  No corporate ERP bloat or cryptic formulas. Enter wood, finish, hours, and target
                  profit once to see exact tags for every channel you sell on.
                </p>
              </div>
              <div className="rounded-2xl border border-stone-200 bg-white p-6 space-y-2">
                <h2 className="text-lg font-bold text-stone-900">Private, Per-Maker Records</h2>
                <p className="text-sm leading-relaxed text-stone-700">
                  Your saved pieces, cost sheets, thumbnails, and local comps stay strictly isolated
                  to your verified account—and are never deleted when a 7-day trial returns to Free.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ================= CONTACT PAGE ================= */}
        {route === '/contact' && (
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-5">
              <BrandFlourish />
              <p className="text-xs font-semibold uppercase tracking-wide text-amber-800">
                Contact & Maker Support
              </p>
              <h1 className="text-3xl font-bold tracking-tight text-stone-900 sm:text-4xl">
                Talk to {SITE_CONFIG.legalName}
              </h1>
              <p className="text-base leading-relaxed text-stone-700">
                {SITE_CONFIG.legalName} provides responsive support for woodworkers across all 50 US
                states with questions about pricing workflows, AI photo estimates, craft-show
                roll-ups, or account billing.
              </p>

              <div className="rounded-2xl border border-stone-200 bg-white p-6 space-y-4 text-sm">
                <div>
                  <span className="block text-xs font-semibold uppercase tracking-wide text-stone-500">
                    Legal Entity
                  </span>
                  <span className="sr-only">: </span>
                  <span className="mt-0.5 block font-semibold text-stone-900">
                    {SITE_CONFIG.legalName}
                  </span>
                </div>
                <div>
                  <span className="block text-xs font-semibold uppercase tracking-wide text-stone-500">
                    Support Email
                  </span>
                  <span className="sr-only">: </span>
                  <a
                    href={`mailto:${SITE_CONFIG.contact.email}`}
                    className="mt-0.5 inline-flex items-center gap-1.5 font-semibold text-amber-800 hover:underline"
                  >
                    <Mail className="h-4 w-4" />
                    <span>{SITE_CONFIG.contact.email}</span>
                  </a>
                </div>
                <div>
                  <span className="block text-xs font-semibold uppercase tracking-wide text-stone-500">
                    Location & Support Hours
                  </span>
                  <span className="sr-only">: </span>
                  <p className="mt-0.5 text-stone-800">
                    {SITE_CONFIG.contact.cityState} {SITE_CONFIG.contact.postalCode} ·{' '}
                    {SITE_CONFIG.contact.supportHours}
                  </p>
                </div>
                <div>
                  <span className="block text-xs font-semibold uppercase tracking-wide text-stone-500">
                    Service Area
                  </span>
                  <span className="sr-only">: </span>
                  <p className="mt-0.5 text-stone-800">{SITE_CONFIG.contact.serviceArea}</p>
                </div>
              </div>
            </div>

            <form
              onSubmit={handleContactSubmit}
              className="rounded-2xl border border-stone-200 bg-white p-6 sm:p-8 space-y-4 lg:col-span-7"
            >
              <h2 className="text-xl font-bold text-stone-900">Send us a note</h2>
              {contactSuccess && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
                  {contactSuccess}
                </div>
              )}
              {contactError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
                  {contactError}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-semibold text-stone-700">Your Name</span>
                  <input
                    type="text"
                    name="name"
                    autoComplete="name"
                    required
                    minLength={2}
                    maxLength={120}
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="Jordan Miller"
                    className="mt-1 w-full min-h-[44px] rounded-lg border border-stone-300 px-3 text-sm text-stone-900 focus:border-amber-700 focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-semibold text-stone-700">Email Address</span>
                  <input
                    type="email"
                    name="email"
                    autoComplete="email"
                    required
                    maxLength={160}
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    placeholder="maker@example.com"
                    className="mt-1 w-full min-h-[44px] rounded-lg border border-stone-300 px-3 text-sm text-stone-900 focus:border-amber-700 focus:outline-none"
                  />
                </label>
              </div>

              <label className="block">
                <span className="text-xs font-semibold text-stone-700">Phone (Optional)</span>
                <input
                  type="tel"
                  name="tel"
                  autoComplete="tel"
                  maxLength={40}
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="(555) 234-5678"
                  className="mt-1 w-full min-h-[44px] rounded-lg border border-stone-300 px-3 text-sm text-stone-900 focus:border-amber-700 focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="text-xs font-semibold text-stone-700">How can we help?</span>
                <textarea
                  rows={5}
                  required
                  minLength={10}
                  maxLength={3000}
                  value={contactMessage}
                  onChange={(e) => setContactMessage(e.target.value)}
                  placeholder="Tell us what you're building or how we can help..."
                  className="mt-1 w-full rounded-lg border border-stone-300 p-3 text-sm text-stone-900 focus:border-amber-700 focus:outline-none"
                />
              </label>

              <button
                type="submit"
                disabled={contactSending}
                className="inline-flex min-h-[46px] items-center justify-center rounded-lg bg-amber-700 px-6 text-sm font-semibold text-white transition-colors hover:bg-amber-800 disabled:opacity-60"
              >
                {contactSending ? 'Sending...' : 'Send Message'}
              </button>

              <p className="text-xs text-stone-600">
                By contacting {SITE_CONFIG.legalName}, you acknowledge our{' '}
                <button
                  type="button"
                  onClick={() => onNavigate('/privacy')}
                  className="font-semibold text-amber-800 underline"
                >
                  Privacy Policy
                </button>{' '}
                and{' '}
                <button
                  type="button"
                  onClick={() => onNavigate('/terms')}
                  className="font-semibold text-amber-800 underline"
                >
                  Terms of Service
                </button>
                .
              </p>
            </form>
          </div>
        )}

        {/* ================= PRIVACY POLICY ================= */}
        {route === '/privacy' && (
          <article className="max-w-3xl space-y-6">
            <BrandFlourish />
            <h1 className="text-3xl font-bold tracking-tight text-stone-900 sm:text-4xl">
              Privacy Policy
            </h1>
            <p className="text-sm text-stone-600">
              Effective Date: January 1, 2026 · {SITE_CONFIG.legalName}, {SITE_CONFIG.contact.cityState}
            </p>
            <section className="space-y-2">
              <h2 className="text-xl font-bold text-stone-900">1. Information We Store</h2>
              <p className="text-sm leading-relaxed text-stone-700">
                When you create a {SITE_CONFIG.brand.name} account, we store your verified email
                address, display name, shop pricing defaults, saved woodworking pieces, local price
                comps, and craft-show booth logs under your private user ID. Piece thumbnails are
                stored locally in your browser cache (IndexedDB) with optional bounded fallback.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="text-xl font-bold text-stone-900">2. Strict Per-User Isolation</h2>
              <p className="text-sm leading-relaxed text-stone-700">
                Database security rules isolate every woodshop record to your authenticated account.
                We never sell, rent, or publish your private cost sheets, material receipts, or
                customer notes.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="text-xl font-bold text-stone-900">3. AI Photo Processing & Lifecycle Emails</h2>
              <p className="text-sm leading-relaxed text-stone-700">
                Photos submitted to the AI Photo Estimator are processed solely to generate your
                woodworking comparable price range and listing draft. Transactional trial and
                account emails are delivered via Resend from {SITE_CONFIG.contact.email}.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="text-xl font-bold text-stone-900">4. Contact Us</h2>
              <p className="text-sm leading-relaxed text-stone-700">
                For privacy requests or data deletion, email{' '}
                <a
                  href={`mailto:${SITE_CONFIG.contact.email}`}
                  className="font-semibold text-amber-800 underline"
                >
                  {SITE_CONFIG.contact.email}
                </a>
                .
              </p>
            </section>
          </article>
        )}

        {/* ================= TERMS OF SERVICE ================= */}
        {route === '/terms' && (
          <article className="max-w-3xl space-y-6">
            <BrandFlourish />
            <h1 className="text-3xl font-bold tracking-tight text-stone-900 sm:text-4xl">
              Terms of Service
            </h1>
            <p className="text-sm text-stone-600">
              Effective Date: January 1, 2026 · {SITE_CONFIG.legalName}, {SITE_CONFIG.contact.cityState}
            </p>
            <section className="space-y-2">
              <h2 className="text-xl font-bold text-stone-900">1. Service & Pricing Estimates</h2>
              <p className="text-sm leading-relaxed text-stone-700">
                {SITE_CONFIG.legalName} provides woodworking pricing calculators, craft-show
                roll-ups, and AI-assisted market comp estimates for informational planning. Final
                retail prices, taxes, and sales results remain your responsibility as an independent
                seller.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="text-xl font-bold text-stone-900">2. 7-Day No-Card Trial, Free Tier & Workshop Pro</h2>
              <p className="text-sm leading-relaxed text-stone-700">
                New accounts receive a {PLAN_LIMITS.trial.durationDays}-day Workshop Pro trial with{' '}
                {PLAN_LIMITS.trial.aiUsesCap} AI uses and no credit card required. On Day 8,
                accounts that do not upgrade automatically return to the $0 Free Tier (up to{' '}
                {PLAN_LIMITS.free.maxActiveItems} active pieces, {PLAN_LIMITS.free.oneTimeAiUses}{' '}
                one-time AI uses) while preserving all existing saved pieces. Workshop Pro is $
                {PLAN_LIMITS.pro.monthlyPriceUsd}/month or ${PLAN_LIMITS.pro.annualPriceUsd}/year
                with {PLAN_LIMITS.pro.monthlyAiUsesCap} monthly AI uses and can be canceled anytime.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="text-xl font-bold text-stone-900">3. Support & Governing Contact</h2>
              <p className="text-sm leading-relaxed text-stone-700">
                Questions about these terms may be sent to{' '}
                <a
                  href={`mailto:${SITE_CONFIG.contact.email}`}
                  className="font-semibold text-amber-800 underline"
                >
                  {SITE_CONFIG.contact.email}
                </a>{' '}
                ({SITE_CONFIG.legalName}, {SITE_CONFIG.contact.cityState}).
              </p>
            </section>
          </article>
        )}
      </main>

      {/* Clean Editorial Footer with Legal Entity, NAP & All Key Routes */}
      <footer className="mt-16 border-t border-stone-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-3">
              <p className="font-display text-lg font-bold text-stone-900">
                {SITE_CONFIG.brand.name}
              </p>
              <p className="text-sm leading-relaxed text-stone-600">
                Plain-English woodworking pricing and AI photo comps for makers selling online and
                at craft or home shows.
              </p>
              <p className="text-xs text-stone-600">
                <span className="font-semibold text-stone-900">{SITE_CONFIG.legalName}</span> ·{' '}
                {SITE_CONFIG.contact.cityState} {SITE_CONFIG.contact.postalCode}
              </p>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wide text-stone-900">Product</p>
              <ul className="space-y-1.5 text-sm text-stone-700">
                <li>
                  <button type="button" onClick={() => onNavigate('/calculator')} className="hover:text-amber-800 hover:underline">
                    Free Pricing Calculator
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => onNavigate('/pricing')} className="hover:text-amber-800 hover:underline">
                    Plans & 7-Day Trial
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => onNavigate('/channels')} className="hover:text-amber-800 hover:underline">
                    4 Selling Channels
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => onNavigate('/examples')} className="hover:text-amber-800 hover:underline">
                    Project Price Examples
                  </button>
                </li>
              </ul>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wide text-stone-900">Guides & Help</p>
              <ul className="space-y-1.5 text-sm text-stone-700">
                <li>
                  <button type="button" onClick={() => onNavigate('/guides/woodworking-pricing-formula')} className="hover:text-amber-800 hover:underline">
                    Pricing Formula Guide
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => onNavigate('/faq')} className="hover:text-amber-800 hover:underline">
                    Frequently Asked Questions
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => onNavigate('/about')} className="hover:text-amber-800 hover:underline">
                    About {SITE_CONFIG.brand.name}
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => onNavigate('/contact')} className="hover:text-amber-800 hover:underline">
                    Contact Support
                  </button>
                </li>
              </ul>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wide text-stone-900">Contact & Legal</p>
              <p className="text-sm text-stone-700">
                <span>Email</span>
                <span>: </span>
                <a
                  href={`mailto:${SITE_CONFIG.contact.email}`}
                  className="font-medium text-amber-800 hover:underline"
                >
                  {SITE_CONFIG.contact.email}
                </a>
              </p>
              <p className="text-xs text-stone-600">{SITE_CONFIG.contact.supportHours}</p>
              <div className="flex flex-wrap gap-4 pt-2 text-xs font-medium text-stone-700">
                <button type="button" onClick={() => onNavigate('/privacy')} className="hover:text-amber-800 hover:underline">
                  Privacy Policy
                </button>
                <button type="button" onClick={() => onNavigate('/terms')} className="hover:text-amber-800 hover:underline">
                  Terms of Service
                </button>
              </div>
            </div>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-stone-200 pt-6 text-xs text-stone-600">
            <p>
              © {new Date().getFullYear()} {SITE_CONFIG.legalName}. All rights reserved.
            </p>
            <p className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-emerald-700" />
              7-day Pro free trial · No credit card required
            </p>
          </div>
        </div>
      </footer>

      {/* Interactive Multi-Screen Preview Gallery Modal */}
      <AppPreviewModal
        open={previewModalOpen}
        initialScreen={previewModalScreen}
        onClose={() => setPreviewModalOpen(false)}
        onStartTrial={() => onNavigate(isSignedIn ? '/estimator' : '/auth')}
      />
    </div>
  );
};
