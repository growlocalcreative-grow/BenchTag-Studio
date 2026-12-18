import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookmarkPlus,
  Camera,
  Check,
  Copy,
  Loader2,
  Pin,
  RefreshCw,
  Save,
  Sparkles,
  Upload,
} from 'lucide-react';
import { DEFAULT_SEASONAL_COLLECTIONS, PLAN_LIMITS, SITE_CONFIG } from '../config/app-config';
import { useAuth } from '../context/AuthContext';
import type { ProjectExample } from '../data/publicContent';
import {
  calculateChannelPricing,
  formatCurrency,
  solveProfitTargetForPrice,
  type ChannelBreakdown,
} from '../lib/pricing';
import {
  createPriceComp,
  createWoodItem,
  generateDocId,
  updateWoodItem,
} from '../services/firestoreService';
import {
  compressWorkshopImage,
  getLocalThumbnailUrl,
  imageUrlToBase64,
  isLocalThumbnailPath,
  resolveItemImageUrl,
  savePiecePhotoWithFallback,
} from '../services/imageStorage';
import type {
  AIEstimateResult,
  AppRoute,
  ChannelKey,
  ItemStatus,
  ProfitMode,
  WoodItem,
} from '../types/models';
import { ImageWithFallback } from '../components/ImageWithFallback';

interface EstimatorViewProps {
  editingItem: WoodItem | null;
  seedExample: ProjectExample | null;
  onClearSeed: () => void;
  onSaved: (itemId: string, message?: string) => void;
  onNavigate: (route: AppRoute) => void;
}

const SAMPLE_PHOTOS = [
  {
    label: 'Walnut Cutting Board',
    url: SITE_CONFIG.assets.sampleWalnutBoard,
    wood: 'Black Walnut & Hard Maple',
    dims: '16" × 12" × 1.75"',
  },
  {
    label: 'Cedar Planter Box',
    url: SITE_CONFIG.assets.sampleCedarPlanter,
    wood: 'Western Red Cedar',
    dims: '30" × 14" × 15"',
  },
  {
    label: 'Walnut Coaster 4-Pack',
    url: SITE_CONFIG.assets.sampleCoasterBundle,
    wood: 'Black Walnut & Maple Splines',
    dims: '4" × 4" × 0.5" (Set of 4)',
  },
];

const ALL_CHANNELS: Array<{ key: ChannelKey; label: string }> = [
  { key: 'marketplace', label: 'Marketplace' },
  { key: 'craft_fair', label: 'Craft Fair' },
  { key: 'shipped', label: 'Shipped Small' },
  { key: 'bundle', label: 'Bundle Set' },
];

function getChannelPriceInfo(
  key: ChannelKey,
  calc: ChannelBreakdown
): { name: string; price: number } {
  switch (key) {
    case 'craft_fair':
      return { name: 'Craft Fair', price: calc.craftFairPrice };
    case 'shipped':
      return { name: 'Shipped Small', price: calc.shippedPrice };
    case 'bundle':
      return { name: 'Bundle Set', price: calc.bundlePrice };
    case 'marketplace':
    default:
      return { name: 'Marketplace', price: calc.marketplacePrice };
  }
}

interface PriceSummaryProps {
  pinnedChannelKeys: ChannelKey[];
  calc: ChannelBreakdown;
  isEdit: boolean;
}

const PriceSummary: React.FC<PriceSummaryProps> = ({ pinnedChannelKeys, calc, isEdit }) => {
  const orderedKeys: ChannelKey[] = ALL_CHANNELS.map((c) => c.key).filter((key) =>
    pinnedChannelKeys.includes(key)
  );
  const displayKeys: ChannelKey[] = orderedKeys.length > 0 ? orderedKeys : ['marketplace'];
  const primary = getChannelPriceInfo(displayKeys[0], calc);
  const otherChannels = displayKeys.slice(1, 4).map((key) => getChannelPriceInfo(key, calc));

  const healthColorClass =
    calc.healthStatus === 'Below Cost'
      ? 'text-red-300'
      : calc.healthStatus === 'Tight'
        ? 'text-glow'
        : 'text-emerald-300';

  return (
    <div className="bg-walnut text-paper rounded-card p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-stone-300">Your prices</p>
        {isEdit && <span className="text-xs text-stone-300">Editing saved piece</span>}
      </div>

      <div>
        <p className="text-sm text-paper">{primary.name}</p>
        <p className="money mt-1 text-5xl text-glow">{formatCurrency(primary.price)}</p>
      </div>

      {otherChannels.length > 0 && (
        <div className="space-y-2 border-t border-walnut-soft pt-3.5">
          {otherChannels.map((ch) => (
            <div key={ch.name} className="flex items-center justify-between gap-3 text-sm">
              <span className="text-stone-300">{ch.name}</span>
              <span className="money text-paper">{formatCurrency(ch.price)}</span>
            </div>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between gap-3 border-t border-walnut-soft pt-3.5 text-sm">
        <span className="text-stone-300">Net profit per piece</span>
        <span className={`money ${healthColorClass}`}>
          {formatCurrency(calc.desiredProfit)} · {calc.healthStatus}
        </span>
      </div>
    </div>
  );
};

interface DecimalInputProps {
  value: number;
  onChange: (next: number) => void;
  min?: number;
  max?: number;
  integer?: boolean;
  className?: string;
}

const DecimalInput: React.FC<DecimalInputProps> = ({
  value,
  onChange,
  min = 0,
  max,
  integer = false,
  className = '',
}) => {
  const [draft, setDraft] = useState<string>(() => String(value));
  const [isFocused, setIsFocused] = useState(false);

  useEffect(() => {
    if (!isFocused) {
      setDraft(String(value));
    }
  }, [value, isFocused]);

  const clampValue = (n: number) => {
    let result = Number.isFinite(n) ? n : min;
    if (integer) result = Math.round(result);
    if (result < min) result = min;
    if (max !== undefined && result > max) result = max;
    return result;
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    if (raw !== '' && !/^\d*\.?\d*$/.test(raw)) {
      return;
    }
    setDraft(raw);

    if (raw !== '' && raw !== '.') {
      const parsed = Number(raw);
      if (Number.isFinite(parsed)) {
        onChange(clampValue(parsed));
      }
    }
  };

  const handleBlur = () => {
    setIsFocused(false);
    const trimmed = draft.trim();
    const parsed = trimmed === '' || trimmed === '.' ? min : Number(trimmed);
    const committed = clampValue(parsed);
    onChange(committed);
    setDraft(String(committed));
  };

  return (
    <input
      type="text"
      inputMode="decimal"
      value={draft}
      onFocus={() => setIsFocused(true)}
      onChange={handleChange}
      onBlur={handleBlur}
      className={className}
    />
  );
};

export const EstimatorView: React.FC<EstimatorViewProps> = ({
  editingItem,
  seedExample,
  onClearSeed,
  onSaved,
  onNavigate,
}) => {
  const { user, profile, plan, getAuthHeaders, recordAiUsage } = useAuth();
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const libraryInputRef = useRef<HTMLInputElement | null>(null);

  const collections = profile?.collections?.length
    ? profile.collections
    : DEFAULT_SEASONAL_COLLECTIONS;

  const isLockedSold = editingItem?.status === 'sold';

  // Core item state
  const [title, setTitle] = useState('');
  const [woodType, setWoodType] = useState('');
  const [dimensions, setDimensions] = useState('');
  const [notes, setNotes] = useState('');
  const [collectionName, setCollectionName] = useState(collections[0] || 'Everyday Staples');
  const [status, setStatus] = useState<ItemStatus>('priced');

  // Shop cost & channel inputs
  const [materialsCost, setMaterialsCost] = useState(28);
  const [hoursSpent, setHoursSpent] = useState(2);
  const [hourlyRate, setHourlyRate] = useState(profile?.hourlyRate ?? 35);
  const [profitMode, setProfitMode] = useState<ProfitMode>(profile?.profitMode ?? 'percent');
  const [profitTarget, setProfitTarget] = useState(
    profile?.profitMode === 'flat'
      ? profile?.defaultDesiredProfit ?? 35
      : profile?.defaultProfitMarginPct ?? 35
  );
  const [marketplaceBuffer, setMarketplaceBuffer] = useState(
    profile?.defaultMarketplaceBuffer ?? 10
  );
  const [boothOverhead, setBoothOverhead] = useState(profile?.defaultBoothOverheadPerItem ?? 5);
  const [shippingSuppliesCost, setShippingSuppliesCost] = useState(
    profile?.defaultShippingSuppliesCost ?? 4
  );
  const [shippingFeePct, setShippingFeePct] = useState(
    profile?.defaultShippingPlatformFeePct ?? 10
  );
  const [bundleQuantity, setBundleQuantity] = useState(2);
  const [bundleDiscountPct, setBundleDiscountPct] = useState(10);
  const [readyChannels, setReadyChannels] = useState<ChannelKey[]>(['marketplace', 'craft_fair']);
  const [showAllChannels, setShowAllChannels] = useState(false);

  // Photo & AI Estimate state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [existingPhotoUrl, setExistingPhotoUrl] = useState('');
  const [existingStoragePath, setExistingStoragePath] = useState('');
  const [aiBase64, setAiBase64] = useState('');
  const [aiMimeType, setAiMimeType] = useState('image/jpeg');

  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiResult, setAiResult] = useState<AIEstimateResult | null>(null);
  const [aiSummary, setAiSummary] = useState('');
  const [compLow, setCompLow] = useState(0);
  const [compTypical, setCompTypical] = useState(0);
  const [compHigh, setCompHigh] = useState(0);
  const [listingDraft, setListingDraft] = useState('');
  const [craftFairTagLine, setCraftFairTagLine] = useState('');

  // Action states
  const [saving, setSaving] = useState(false);
  const [refreshingCopy, setRefreshingCopy] = useState(false);
  const [copiedListing, setCopiedListing] = useState(false);
  const [savedCompNotice, setSavedCompNotice] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Hydrate when editing an existing item or seeding from a public example
  useEffect(() => {
    if (editingItem) {
      setTitle(editingItem.title);
      setWoodType(editingItem.woodType);
      setDimensions(editingItem.dimensions);
      setNotes(editingItem.notes);
      setCollectionName(editingItem.collectionName || collections[0]);
      setStatus(editingItem.status);
      setMaterialsCost(editingItem.materialsCost);
      setHoursSpent(editingItem.hoursSpent);
      setHourlyRate(editingItem.hourlyRate);
      setProfitMode(editingItem.profitMode);
      setProfitTarget(editingItem.profitTarget);
      setMarketplaceBuffer(editingItem.marketplaceBuffer);
      setBoothOverhead(editingItem.boothOverhead);
      setShippingSuppliesCost(editingItem.shippingSuppliesCost);
      setShippingFeePct(editingItem.shippingFeePct);
      setBundleQuantity(editingItem.bundleQuantity || 2);
      setBundleDiscountPct(editingItem.bundleDiscountPct ?? 10);
      setReadyChannels(editingItem.readyChannels?.length ? editingItem.readyChannels : ['marketplace', 'craft_fair']);
      setExistingPhotoUrl(editingItem.photoUrl || '');
      setExistingStoragePath(editingItem.photoStoragePath || '');
      const initialUrl = resolveItemImageUrl(editingItem.photoUrl, editingItem.photoStoragePath);
      setPreviewUrl(initialUrl);
      setAiSummary(editingItem.aiSummary || '');
      setCompLow(editingItem.compLow || 0);
      setCompTypical(editingItem.compTypical || 0);
      setCompHigh(editingItem.compHigh || 0);
      setListingDraft(editingItem.listingDraft || '');
      setSelectedFile(null);
      setAiBase64('');
      setAiResult(null);

      if (!initialUrl && isLocalThumbnailPath(editingItem.photoStoragePath)) {
        let cancelled = false;
        void getLocalThumbnailUrl(editingItem.photoStoragePath).then((localThumb) => {
          if (!cancelled && localThumb) {
            setPreviewUrl(localThumb);
          }
        });
        return () => {
          cancelled = true;
        };
      }
    } else if (seedExample) {
      setTitle(seedExample.title);
      setWoodType(seedExample.woodType);
      setDimensions(seedExample.dimensions);
      setNotes(seedExample.summary);
      setCollectionName(seedExample.collectionName);
      setStatus('priced');
      setMaterialsCost(seedExample.materialsCost);
      setHoursSpent(seedExample.hoursSpent);
      setHourlyRate(profile?.hourlyRate ?? seedExample.hourlyRate);
      setProfitMode('percent');
      setProfitTarget(seedExample.profitTarget);
      setMarketplaceBuffer(seedExample.marketplaceBuffer);
      setBoothOverhead(seedExample.boothOverhead);
      setShippingSuppliesCost(seedExample.shippingSuppliesCost);
      setShippingFeePct(seedExample.shippingFeePct);
      setBundleQuantity(seedExample.bundleQuantity);
      setBundleDiscountPct(seedExample.bundleDiscountPct);
      setPreviewUrl(seedExample.imageUrl);
      setExistingPhotoUrl(seedExample.imageUrl);
      setExistingStoragePath('');
      setCompLow(seedExample.compLow);
      setCompTypical(seedExample.compTypical);
      setCompHigh(seedExample.compHigh);
      setAiSummary(seedExample.summary);
      setListingDraft('');
      onClearSeed();
    }
  }, [editingItem, seedExample]);

  // Sync defaults when profile loads for brand-new piece
  useEffect(() => {
    if (!editingItem && !seedExample && profile) {
      setHourlyRate(profile.hourlyRate);
      setProfitMode(profile.profitMode);
      setProfitTarget(
        profile.profitMode === 'flat' ? profile.defaultDesiredProfit : profile.defaultProfitMarginPct
      );
      setMarketplaceBuffer(profile.defaultMarketplaceBuffer);
      setBoothOverhead(profile.defaultBoothOverheadPerItem);
      setShippingSuppliesCost(profile.defaultShippingSuppliesCost);
      setShippingFeePct(profile.defaultShippingPlatformFeePct);
    }
  }, [profile, editingItem, seedExample]);

  const calc = useMemo(
    () =>
      calculateChannelPricing({
        materialsCost,
        hoursSpent,
        hourlyRate,
        profitMode,
        profitTarget,
        marketplaceBuffer,
        boothOverhead,
        shippingSuppliesCost,
        shippingFeePct,
        bundleQuantity,
        bundleDiscountPct,
      }),
    [
      materialsCost,
      hoursSpent,
      hourlyRate,
      profitMode,
      profitTarget,
      marketplaceBuffer,
      boothOverhead,
      shippingSuppliesCost,
      shippingFeePct,
      bundleQuantity,
      bundleDiscountPct,
    ]
  );

  const handleFileSelect = async (file: File | undefined) => {
    if (!file) return;
    setAiError(null);
    setSelectedFile(file);
    try {
      const compressed = await compressWorkshopImage(file, 1100, 0.82);
      setPreviewUrl(compressed.dataUrl);
      const base64 = compressed.dataUrl.split(',')[1] ?? '';
      setAiBase64(base64);
      setAiMimeType(compressed.mimeType);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Could not prepare image.');
    }
  };

  const handleUseSamplePhoto = async (sample: (typeof SAMPLE_PHOTOS)[number]) => {
    setAiError(null);
    setSelectedFile(null);
    setPreviewUrl(sample.url);
    setExistingPhotoUrl(sample.url);
    setExistingStoragePath('');
    if (!woodType) setWoodType(sample.wood);
    if (!dimensions) setDimensions(sample.dims);
    try {
      const encoded = await imageUrlToBase64(sample.url);
      setAiBase64(encoded.base64);
      setAiMimeType(encoded.mimeType);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Could not load sample photo.');
    }
  };

  const handleRunPhotoEstimate = async () => {
    setAiError(null);
    let imageBase64ToSend = aiBase64;
    let mimeToSend = aiMimeType;

    if (!imageBase64ToSend && previewUrl) {
      try {
        const encoded = await imageUrlToBase64(previewUrl);
        imageBase64ToSend = encoded.base64;
        mimeToSend = encoded.mimeType;
        setAiBase64(encoded.base64);
        setAiMimeType(encoded.mimeType);
      } catch {
        setAiError('Please upload or choose a photo first so the AI Estimator can inspect your piece.');
        return;
      }
    }

    if (!imageBase64ToSend) {
      setAiError('Upload a workbench photo or tap one of the sample pieces above to run an AI estimate.');
      return;
    }

    if (!plan.canUseAi) {
      setAiError(
        `You have used all ${plan.aiUsesCap} AI estimates included in your current plan (${plan.statusHeadline}). All manual 4-channel pricing math stays unlimited, or upgrade in Shop Settings for ${PLAN_LIMITS.pro.monthlyAiUsesCap} monthly AI uses.`
      );
      return;
    }

    setAiLoading(true);
    try {
      const authHeaders = await getAuthHeaders();
      const response = await fetch('/api/estimate-piece', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders,
        },
        body: JSON.stringify({
          imageBase64: imageBase64ToSend,
          imageMimeType: mimeToSend,
          woodType,
          dimensions,
          notes,
          regionLabel: profile?.regionLabel || '',
          usageSnapshot: {
            planTier: plan.effectiveTier,
            trialEndsAt: profile?.trialEndsAt,
            freeAiUsesUsed: profile?.freeAiUsesUsed ?? 0,
            trialAiUsesUsed: profile?.trialAiUsesUsed ?? 0,
            proAiUsesUsed: profile?.proAiUsesUsed ?? 0,
            proUsagePeriod: profile?.proUsagePeriod ?? '',
          },
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Could not analyze photo right now.');
      }

      if (data.usage) {
        void recordAiUsage(data.usage);
      } else {
        void recordAiUsage();
      }

      const est = data.estimate as AIEstimateResult;
      setAiResult(est);
      if (!title.trim() && est.detectedItemTitle) setTitle(est.detectedItemTitle);
      if (!woodType.trim() && est.detectedWoodType) setWoodType(est.detectedWoodType);
      if (!dimensions.trim() && est.estimatedDimensions) setDimensions(est.estimatedDimensions);
      setAiSummary(est.craftSummary || '');
      setCompLow(Math.round(est.compLow || 0));
      setCompTypical(Math.round(est.compTypical || 0));
      setCompHigh(Math.round(est.compHigh || 0));
      setListingDraft(est.marketplaceListingDraft || '');
      setCraftFairTagLine(est.craftFairTagLine || '');

      // Pre-fill materials/hours only if this is a brand-new estimate still at starter defaults
      if (!editingItem && est.suggestedMaterialsLow > 0 && est.suggestedHours > 0) {
        const avgMat = Math.round((est.suggestedMaterialsLow + est.suggestedMaterialsHigh) / 2);
        setMaterialsCost(avgMat);
        setHoursSpent(Number(est.suggestedHours.toFixed(2)));
      }
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Photo estimation failed.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleApplyCompPrice = (targetPrice: number) => {
    if (targetPrice <= 0) return;
    const solved = solveProfitTargetForPrice(targetPrice, calc.baseCost, profitMode);
    setProfitTarget(solved);
  };

  const handleSaveCompReference = async () => {
    if (!user || compTypical <= 0) return;
    try {
      await createPriceComp(user.uid, {
        itemName: title.trim() || aiResult?.detectedItemTitle || 'Estimated Wood Piece',
        woodType: woodType.trim() || 'Hardwood',
        channel: 'Facebook Marketplace',
        compType: 'seen',
        price: compTypical,
        regionNote: profile?.regionLabel || 'US Nationwide AI Comp',
        notes: `AI comp range: ${formatCurrency(compLow)}–${formatCurrency(compHigh)}. ${aiSummary}`.slice(0, 900),
      });
      setSavedCompNotice('Saved to your Comps Reference log.');
      setTimeout(() => setSavedCompNotice(null), 3500);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Could not save comp.');
    }
  };

  const handleRefreshListingCopy = async () => {
    if (!plan.canUseAi) {
      setAiError(
        `You have reached your ${plan.aiUsesCap} AI uses for now. You can edit the listing draft manually below, or upgrade in Shop Settings for ${PLAN_LIMITS.pro.monthlyAiUsesCap} monthly AI uses.`
      );
      return;
    }
    setRefreshingCopy(true);
    setAiError(null);
    try {
      const authHeaders = await getAuthHeaders();
      const response = await fetch('/api/generate-listing', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders,
        },
        body: JSON.stringify({
          title: title || 'Handcrafted Wooden Piece',
          woodType,
          dimensions,
          notes,
          marketplacePrice: calc.marketplacePrice,
          craftFairPrice: calc.craftFairPrice,
          shippedPrice: calc.shippedPrice,
          bundleQuantity: calc.bundleQuantity,
          bundlePrice: calc.bundlePrice,
          regionLabel: profile?.regionLabel || '',
          usageSnapshot: {
            planTier: plan.effectiveTier,
            trialEndsAt: profile?.trialEndsAt,
            freeAiUsesUsed: profile?.freeAiUsesUsed ?? 0,
            trialAiUsesUsed: profile?.trialAiUsesUsed ?? 0,
            proAiUsesUsed: profile?.proAiUsesUsed ?? 0,
            proUsagePeriod: profile?.proUsagePeriod ?? '',
          },
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not regenerate listing draft.');
      if (data.usage) {
        void recordAiUsage(data.usage);
      } else {
        void recordAiUsage();
      }
      setListingDraft(data.marketplaceListingDraft || '');
      setCraftFairTagLine(data.craftFairTagLine || '');
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Could not generate listing draft.');
    } finally {
      setRefreshingCopy(false);
    }
  };

  const handleCopyListing = async () => {
    if (!listingDraft) return;
    try {
      await navigator.clipboard.writeText(listingDraft);
      setCopiedListing(true);
      setTimeout(() => setCopiedListing(false), 2000);
    } catch {
      // Fallback ignored
    }
  };

  const toggleReadyChannel = (ch: ChannelKey) => {
    setReadyChannels((prev) =>
      prev.includes(ch) ? prev.filter((c) => c !== ch) : [...prev, ch]
    );
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || isLockedSold) return;

    // Gentle Free Tier 3-active-item cap when creating a brand-new active piece (editing existing pieces is always allowed)
    if (!editingItem && status !== 'sold' && !plan.canCreateActiveItem) {
      setSaveError(
        `Your Free Tier includes up to ${PLAN_LIMITS.free.maxActiveItems} active pieces (all your existing saved pieces stay safe). Mark an older piece Sold or upgrade to Workshop Pro in Shop Settings to add unlimited active builds.`
      );
      return;
    }

    setSaving(true);
    setSaveError(null);

    try {
      const itemId = editingItem ? editingItem.id : generateDocId('item');
      let finalPhotoUrl = existingPhotoUrl;
      let finalStoragePath = existingStoragePath;

      if (selectedFile) {
        const uploaded = await savePiecePhotoWithFallback(
          user.uid,
          itemId,
          selectedFile,
          existingStoragePath
        );
        finalPhotoUrl = uploaded.photoUrl;
        finalStoragePath = uploaded.photoStoragePath;
      }

      const payload = {
        title: title.trim() || 'Handcrafted Wooden Piece',
        woodType: woodType.trim(),
        dimensions: dimensions.trim(),
        notes: notes.trim(),
        collectionName: collectionName || collections[0] || 'Everyday Staples',
        status,
        materialsCost: calc.materialsCost,
        hoursSpent,
        hourlyRate,
        profitMode,
        profitTarget,
        marketplaceBuffer,
        boothOverhead,
        shippingSuppliesCost,
        shippingFeePct,
        bundleQuantity: calc.bundleQuantity,
        bundleDiscountPct,
        marketplacePrice: calc.marketplacePrice,
        craftFairPrice: calc.craftFairPrice,
        shippedPrice: calc.shippedPrice,
        bundlePrice: calc.bundlePrice,
        baseCost: calc.baseCost,
        estimatedProfit: calc.desiredProfit,
        profitMarginPct: calc.profitMarginPct,
        photoUrl: finalPhotoUrl,
        photoStoragePath: finalStoragePath,
        aiSummary: aiSummary.trim(),
        compLow,
        compTypical,
        compHigh,
        listingDraft: listingDraft.trim(),
        readyChannels,
      };

      if (editingItem) {
        await updateWoodItem(user.uid, editingItem.id, payload);
      } else {
        await createWoodItem(user.uid, payload, itemId);
      }

      onSaved(
        itemId,
        editingItem ? 'Piece updated in your workshop.' : 'Piece saved to your workshop.'
      );
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Could not save this piece.');
    } finally {
      setSaving(false);
    }
  };

  const primaryChannelKey: ChannelKey =
    ALL_CHANNELS.find((ch) => readyChannels.includes(ch.key))?.key ?? 'marketplace';
  const primaryMobileChannel = getChannelPriceInfo(primaryChannelKey, calc);

  return (
    <>
      <form
        id="estimator-form"
        onSubmit={handleSaveItem}
        className={`space-y-6 ${!isLockedSold ? 'pb-40 lg:pb-0' : ''}`}
      >
      {/* Header Row */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            {editingItem ? `Edit: ${editingItem.title}` : 'Price a piece'}
          </h1>
          <p className="mt-1 text-sm text-ink-soft">
            Snap or upload a piece photo for US comp ranges, adjust your real shop math, and copy your listing.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {editingItem && (
            <button
              type="button"
              onClick={() => onNavigate('/items')}
              className="btn-outline"
            >
              Back to Pieces
            </button>
          )}
          <button
            type="submit"
            disabled={saving || isLockedSold}
            className="btn-primary whitespace-nowrap"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
            ) : (
              <Save className="h-4 w-4" aria-hidden="true" />
            )}
            {editingItem ? 'Update Piece' : 'Save Piece'}
          </button>
        </div>
      </div>

      {isLockedSold && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          This piece is marked <strong>Sold</strong> and locked to preserve your historical records. Duplicate it from
          Saved Pieces to price a fresh batch.
        </div>
      )}

      {saveError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {saveError}
        </div>
      )}

      {/* Main 2-Column Responsive Layout */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* LEFT COLUMN (7 cols): Photo Estimator + Piece Specs + Shop Numbers */}
        <div className="space-y-6 lg:col-span-7">
          {/* 1. AI Photo Estimator Card */}
          <section className="card space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-ink">01. Photo & AI Comp Estimator</h2>
                <p className="text-xs text-ink-soft">
                  Upload a phone photo or test with a sample build to get US comp ranges and listing copy.
                </p>
              </div>
              <span className="rounded-lg border border-line bg-paper px-3 py-1 font-mono text-xs font-semibold text-ink-soft">
                {plan.aiQuotaLabel}
              </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-12">
              {/* Photo Preview / Upload Trigger */}
              <div className="sm:col-span-5">
                <input
                  ref={cameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={(e) => {
                    void handleFileSelect(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                  className="hidden"
                />
                <input
                  ref={libraryInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    void handleFileSelect(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                  className="hidden"
                />
                {previewUrl ? (
                  <div className="space-y-2">
                    <div className="overflow-hidden rounded-xl border border-line bg-paper">
                      <ImageWithFallback
                        src={previewUrl}
                        storagePath={existingStoragePath}
                        alt={title || 'Selected woodworking piece'}
                        fallbackTitle="Piece Photo"
                        className="aspect-4/3 w-full object-cover"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => cameraInputRef.current?.click()}
                        className="btn-outline w-full px-2.5 text-xs"
                      >
                        <Camera className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        Take photo
                      </button>
                      <button
                        type="button"
                        onClick={() => libraryInputRef.current?.click()}
                        className="btn-outline w-full px-2.5 text-xs"
                      >
                        <Upload className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        Choose from library
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex aspect-4/3 w-full flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-line bg-paper p-4 text-center">
                    <Camera className="h-7 w-7 text-accent" aria-hidden="true" />
                    <div className="space-y-0.5">
                      <p className="text-sm font-semibold text-ink">Add a piece photo</p>
                      <p className="text-xs text-ink-soft">JPG, PNG, or phone camera</p>
                    </div>
                    <div className="flex w-full flex-col gap-2">
                      <button
                        type="button"
                        onClick={() => cameraInputRef.current?.click()}
                        className="btn-outline w-full px-3 text-xs"
                      >
                        <Camera className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        Take photo
                      </button>
                      <button
                        type="button"
                        onClick={() => libraryInputRef.current?.click()}
                        className="btn-outline w-full px-3 text-xs"
                      >
                        <Upload className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        Choose from library
                      </button>
                    </div>
                  </div>
                )}

                {/* Quick Sample Photos */}
                <div className="mt-3">
                  <p className="text-xs font-medium text-ink-soft">Or try a sample workshop build:</p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {SAMPLE_PHOTOS.map((sp) => (
                      <button
                        key={sp.label}
                        type="button"
                        onClick={() => void handleUseSamplePhoto(sp)}
                        className="btn-outline px-3 text-xs"
                      >
                        {sp.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Piece Metadata Inputs */}
              <div className="space-y-3 sm:col-span-7">
                <div>
                  <label htmlFor="piece-title" className="field-label">
                    Piece Name
                  </label>
                  <input
                    id="piece-title"
                    type="text"
                    required
                    maxLength={120}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., Black Walnut End-Grain Cutting Board"
                    className="field mt-1"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="piece-wood" className="field-label">
                      Wood Species
                    </label>
                    <input
                      id="piece-wood"
                      type="text"
                      maxLength={80}
                      value={woodType}
                      onChange={(e) => setWoodType(e.target.value)}
                      placeholder="Walnut, Cedar, Oak..."
                      className="field mt-1"
                    />
                  </div>
                  <div>
                    <label htmlFor="piece-dims" className="field-label">
                      Rough Size
                    </label>
                    <input
                      id="piece-dims"
                      type="text"
                      maxLength={80}
                      value={dimensions}
                      onChange={(e) => setDimensions(e.target.value)}
                      placeholder='e.g., 16" × 12" × 1.5"'
                      className="field mt-1"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="piece-collection" className="field-label">
                      Seasonal Collection
                    </label>
                    <select
                      id="piece-collection"
                      value={collectionName}
                      onChange={(e) => setCollectionName(e.target.value)}
                      className="field mt-1"
                    >
                      {collections.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="piece-status" className="field-label">
                      Status
                    </label>
                    <select
                      id="piece-status"
                      value={status}
                      disabled={isLockedSold}
                      onChange={(e) => setStatus(e.target.value as ItemStatus)}
                      className="field mt-1 disabled:bg-paper"
                    >
                      <option value="draft">Draft</option>
                      <option value="priced">Priced</option>
                      <option value="listed">Listed</option>
                      <option value="sold">Sold</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="piece-notes" className="field-label">
                    Finish & Shop Notes (Optional)
                  </label>
                  <textarea
                    id="piece-notes"
                    rows={2}
                    maxLength={1500}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Juice groove, brass feet, food-safe beeswax finish, outdoor sealer..."
                    className="field mt-1 py-2.5"
                  />
                </div>

                <button
                  type="button"
                  disabled={aiLoading}
                  onClick={() => void handleRunPhotoEstimate()}
                  className="btn-dark w-full py-2.5"
                >
                  {aiLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin text-glow motion-reduce:animate-none" aria-hidden="true" />
                      <span aria-live="polite">Inspecting photo & US comps...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4 text-glow" aria-hidden="true" />
                      <span aria-live="polite">Analyze Photo & Estimate US Comp Range</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {aiError && (
              <div
                role="alert"
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800"
              >
                <div className="flex items-start gap-2 min-w-0 flex-1">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-800" aria-hidden="true" />
                  <span>{aiError}</span>
                </div>
                <button
                  type="button"
                  disabled={aiLoading}
                  onClick={() => void handleRunPhotoEstimate()}
                  className="btn-outline shrink-0 border-red-300 px-3 text-xs text-red-800 hover:bg-red-100"
                >
                  Try Again
                </button>
              </div>
            )}

            {/* AI Estimate Output Panel */}
            {(compTypical > 0 || aiSummary) && (
              <div className="border-t border-line pt-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-ink">Estimated US Comp Range</h3>
                  <button
                    type="button"
                    onClick={() => void handleSaveCompReference()}
                    className="btn-outline px-3 text-xs"
                  >
                    <BookmarkPlus className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                    Save to Comps Log
                  </button>
                </div>

                {savedCompNotice && (
                  <p role="status" className="text-xs font-medium text-emerald-800">
                    {savedCompNotice}
                  </p>
                )}

                <div className="grid grid-cols-3 gap-3">
                  {[
                    { label: 'Low Comp', value: compLow },
                    { label: 'Typical US Comp', value: compTypical, highlight: true },
                    { label: 'High / Boutique', value: compHigh },
                  ].map((c) => (
                    <div
                      key={c.label}
                      className={`rounded-card border p-3.5 ${
                        c.highlight
                          ? 'border-walnut bg-walnut text-paper'
                          : 'border-line bg-paper text-ink'
                      }`}
                    >
                      <p className={`text-xs font-medium ${c.highlight ? 'text-paper/80' : 'text-ink-soft'}`}>
                        {c.label}
                      </p>
                      <p className={`money mt-1 text-xl ${c.highlight ? 'text-glow' : 'text-ink'}`}>
                        {formatCurrency(c.value)}
                      </p>
                      <button
                        type="button"
                        disabled={c.value <= 0}
                        onClick={() => handleApplyCompPrice(c.value)}
                        className="btn-outline mt-2 w-full px-2 text-xs"
                      >
                        Apply to Math
                      </button>
                    </div>
                  ))}
                </div>

                {aiSummary && (
                  <div className="space-y-2 text-sm text-ink-soft">
                    <p>{aiSummary}</p>
                    {aiResult?.sellingAngles && aiResult.sellingAngles.length > 0 && (
                      <ul className="list-disc pl-5 text-xs text-ink-soft space-y-1">
                        {aiResult.sellingAngles.map((angle) => (
                          <li key={angle}>{angle}</li>
                        ))}
                      </ul>
                    )}
                    <p className="text-xs text-ink-soft">
                      {aiResult?.regionalNote ||
                        'Note: Local US demand, metro pricing, season, lumber costs, and finish quality affect real sale prices.'}
                    </p>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* 2. Core Shop Costs & Profit Math */}
          <section className="card space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-ink">02. Your Real Shop Numbers</h2>
                <p className="text-xs text-ink-soft">
                  Materials + Labor + Desired Profit establish your honest base sale price.
                </p>
              </div>
              <div className="flex items-center gap-1 rounded-xl border border-line bg-paper p-1">
                <button
                  type="button"
                  onClick={() => setProfitMode('percent')}
                  className={`min-h-11 rounded-lg px-3 text-xs font-semibold transition-colors ${
                    profitMode === 'percent' ? 'bg-paper-raised text-ink shadow-xs' : 'text-ink-soft hover:text-ink'
                  }`}
                >
                  % Target
                </button>
                <button
                  type="button"
                  onClick={() => setProfitMode('flat')}
                  className={`min-h-11 rounded-lg px-3 text-xs font-semibold transition-colors ${
                    profitMode === 'flat' ? 'bg-paper-raised text-ink shadow-xs' : 'text-ink-soft hover:text-ink'
                  }`}
                >
                  $ Flat Profit
                </button>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <label className="block">
                <span className="field-label">Materials ($)</span>
                <DecimalInput
                  min={0}
                  max={100000}
                  value={materialsCost}
                  onChange={setMaterialsCost}
                  className="field mt-1 font-mono tabular-nums"
                />
                <span className="field-hint">Wood, glue, finish, hardware</span>
              </label>

              <label className="block">
                <span className="field-label">Hours Spent</span>
                <DecimalInput
                  min={0}
                  max={1000}
                  value={hoursSpent}
                  onChange={setHoursSpent}
                  className="field mt-1 font-mono tabular-nums"
                />
                <span className="field-hint">
                  Labor = {formatCurrency(calc.laborCost)}
                </span>
              </label>

              <label className="block">
                <span className="field-label">Hourly Rate ($/hr)</span>
                <DecimalInput
                  min={0}
                  max={500}
                  value={hourlyRate}
                  onChange={setHourlyRate}
                  className="field mt-1 font-mono tabular-nums"
                />
                <span className="field-hint">Your shop wage</span>
              </label>

              <label className="block">
                <span className="field-label">
                  {profitMode === 'percent' ? 'Desired Profit (%)' : 'Desired Profit ($)'}
                </span>
                <DecimalInput
                  min={0}
                  max={profitMode === 'percent' ? 500 : 100000}
                  value={profitTarget}
                  onChange={setProfitTarget}
                  className="field mt-1 font-mono tabular-nums"
                />
                <span className="field-hint">
                  Profit = {formatCurrency(calc.desiredProfit)}
                </span>
              </label>
            </div>

            {/* Base Cost Summary Bar */}
            <div className="grid grid-cols-3 gap-4 border-t border-line pt-4">
              <div>
                <p className="text-xs text-ink-soft">Base Build Cost</p>
                <p className="money mt-0.5 text-lg text-ink">
                  {formatCurrency(calc.baseCost)}
                </p>
              </div>
              <div>
                <p className="text-xs text-ink-soft">Net Profit / Piece</p>
                <p
                  className={`money mt-0.5 text-lg ${
                    calc.healthStatus === 'Below Cost'
                      ? 'text-red-800'
                      : calc.healthStatus === 'Tight'
                        ? 'text-amber-800'
                        : 'text-emerald-800'
                  }`}
                >
                  {formatCurrency(calc.desiredProfit)}
                </p>
              </div>
              <div>
                <p className="text-xs text-ink-soft">Margin Health</p>
                <p
                  className={`money mt-0.5 text-lg ${
                    calc.healthStatus === 'Below Cost'
                      ? 'text-red-800'
                      : calc.healthStatus === 'Tight'
                        ? 'text-amber-800'
                        : 'text-emerald-800'
                  }`}
                >
                  {calc.profitMarginPct}% · {calc.healthStatus}
                </p>
              </div>
            </div>
          </section>

          {/* 3. Copy-Ready Listing & Market Tag Draft */}
          <section className="card space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-ink">03. Listing & Market Tag Draft</h2>
                <p className="text-xs text-ink-soft">
                  Ready to paste into Facebook Marketplace, Nextdoor, or print on a booth table card.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={refreshingCopy}
                  onClick={() => void handleRefreshListingCopy()}
                  className="btn-outline px-3 text-xs"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${refreshingCopy ? 'animate-spin motion-reduce:animate-none' : ''}`}
                    aria-hidden="true"
                  />
                  {listingDraft ? 'Update with My Prices' : 'Generate Listing'}
                </button>
                <button
                  type="button"
                  disabled={!listingDraft}
                  onClick={() => void handleCopyListing()}
                  className="btn-dark px-3 text-xs"
                >
                  {copiedListing ? (
                    <Check className="h-3.5 w-3.5 text-glow" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {copiedListing ? 'Copied' : 'Copy Text'}
                </button>
              </div>
            </div>

            {craftFairTagLine && (
              <div className="rounded-xl border border-line bg-paper px-4 py-3">
                <p className="text-xs font-semibold text-ink-soft">Craft Fair Table Card Blurb</p>
                <p className="mt-0.5 text-sm font-medium text-ink">{craftFairTagLine}</p>
              </div>
            )}

            <textarea
              rows={7}
              maxLength={3000}
              value={listingDraft}
              onChange={(e) => setListingDraft(e.target.value)}
              placeholder="Run the AI Photo Estimator above or click Generate Listing to create a copy-ready Facebook Marketplace description with your exact dimensions, wood species, and price."
              className="field p-3.5 leading-relaxed"
            />
          </section>
        </div>

        {/* RIGHT COLUMN (5 cols): 4-Channel Live Price Breakdown */}
        <div className="lg:col-span-5">
          <div className="space-y-5 lg:sticky lg:top-20">
            <div className="hidden lg:block">
              <PriceSummary
                pinnedChannelKeys={readyChannels}
                calc={calc}
                isEdit={Boolean(editingItem)}
              />
            </div>
            <section className="card space-y-5">
            <div>
              <h2 className="text-lg font-bold text-ink">Channel Price Breakdown</h2>
              <p className="text-xs text-ink-soft">
                Plain-English prices tailored to how buyers shop on each channel.
              </p>
            </div>

            {/* Ready Channels Filter & Selector */}
            <div className="border-t border-line pt-4">
              <div className="flex items-center justify-between gap-2">
                <p className="field-label">Channels Ready to Sell</p>
                {readyChannels.length < 4 && (
                  <button
                    type="button"
                    onClick={() => setShowAllChannels((prev) => !prev)}
                    className="btn-outline px-3 text-xs"
                  >
                    {showAllChannels
                      ? readyChannels.length > 0
                        ? 'Pinned only'
                        : 'Hide channels'
                      : 'Show All Channels'}
                  </button>
                )}
              </div>
              <p className="mt-0.5 text-xs text-ink-soft">
                Checked channels stay pinned at the top and save with this piece.
              </p>
              <div className="mt-2.5 grid grid-cols-2 gap-2">
                {ALL_CHANNELS.map((ch) => {
                  const active = readyChannels.includes(ch.key);
                  return (
                    <button
                      key={ch.key}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleReadyChannel(ch.key)}
                      className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors ${
                        active
                          ? 'border-walnut bg-walnut text-paper'
                          : 'border-line bg-paper text-ink-soft hover:border-accent/50 hover:text-ink'
                      }`}
                    >
                      <span
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                          active
                            ? 'border-glow bg-glow text-walnut'
                            : 'border-line bg-paper-raised text-transparent'
                        }`}
                        aria-hidden="true"
                      >
                        <Check className="h-3 w-3 stroke-[3]" aria-hidden="true" />
                      </span>
                      <span>{ch.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {(() => {
              const pinnedChannels = ALL_CHANNELS.filter((ch) => readyChannels.includes(ch.key));
              const unpinnedChannels = showAllChannels
                ? ALL_CHANNELS.filter((ch) => !readyChannels.includes(ch.key))
                : [];
              const visibleChannels = [...pinnedChannels, ...unpinnedChannels];

              if (visibleChannels.length === 0) {
                return (
                  <div className="rounded-card border border-dashed border-line bg-paper p-5 text-center">
                    <p className="text-sm font-semibold text-ink">No selling channels pinned</p>
                    <p className="mt-1 text-xs text-ink-soft">
                      Check any channels above to pin your favorites, or expand all four to compare prices.
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowAllChannels(true)}
                      className="btn-outline mt-3 text-xs"
                    >
                      Show All Channels
                    </button>
                  </div>
                );
              }

              const renderChannelBlock = (
                channelKey: ChannelKey,
                isPinned: boolean,
                isFirstPinned: boolean
              ) => {
                const priceSizeClass = isFirstPinned ? 'text-4xl' : 'text-2xl';
                const pinBadge = showAllChannels && readyChannels.length > 0 && readyChannels.length < 4 && (
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-semibold ${
                      isPinned ? 'text-accent-ink' : 'text-ink-soft'
                    }`}
                  >
                    {isPinned && <Pin className="h-3 w-3" aria-hidden="true" />}
                    {isPinned ? 'Pinned' : 'Unpinned'}
                  </span>
                );

                if (channelKey === 'marketplace') {
                  return (
                    <div
                      key="marketplace"
                      className={`space-y-2.5 border-t border-line pt-4 ${
                        !isPinned ? 'opacity-85' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-sm font-bold text-ink">Facebook Marketplace / Local</h3>
                            {pinBadge}
                          </div>
                          <p className="text-xs text-ink-soft">Includes negotiation cushion for local pickup offers</p>
                        </div>
                        <p className={`money ${priceSizeClass} text-ink`}>
                          {formatCurrency(calc.marketplacePrice)}
                        </p>
                      </div>
                      <div className="flex items-center justify-between gap-3 text-xs">
                        <label className="flex items-center gap-2 text-ink-soft">
                          <span>Haggle buffer ($)</span>
                          <DecimalInput
                            min={0}
                            max={500}
                            value={marketplaceBuffer}
                            onChange={setMarketplaceBuffer}
                            className="field w-20 min-h-11 px-2 font-mono tabular-nums"
                          />
                        </label>
                        <span className="font-mono text-ink-soft tabular-nums">
                          Accept down to {formatCurrency(calc.marketplaceFloor)}
                        </span>
                      </div>
                    </div>
                  );
                }

                if (channelKey === 'craft_fair') {
                  return (
                    <div
                      key="craft_fair"
                      className={`space-y-2.5 border-t border-line pt-4 ${
                        !isPinned ? 'opacity-85' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-sm font-bold text-ink">Craft Fair / Craft Show</h3>
                            {pinBadge}
                          </div>
                          <p className="text-xs text-ink-soft">Includes booth share, rounded to the nearest $5</p>
                        </div>
                        <p className={`money ${priceSizeClass} text-ink`}>
                          {formatCurrency(calc.craftFairPrice)}
                        </p>
                      </div>
                      <div className="flex items-center justify-between gap-3 text-xs">
                        <label className="flex items-center gap-2 text-ink-soft">
                          <span>Booth share ($)</span>
                          <DecimalInput
                            min={0}
                            max={500}
                            value={boothOverhead}
                            onChange={setBoothOverhead}
                            className="field w-20 min-h-11 px-2 font-mono tabular-nums"
                          />
                        </label>
                        <span className="font-mono text-ink-soft tabular-nums">
                          Pair deal: 2 for {formatCurrency(calc.craftFairPairSuggestion)}
                        </span>
                      </div>
                    </div>
                  );
                }

                if (channelKey === 'shipped') {
                  return (
                    <div
                      key="shipped"
                      className={`space-y-2.5 border-t border-line pt-4 ${
                        !isPinned ? 'opacity-85' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-sm font-bold text-ink">Shipped Small Item</h3>
                            {pinBadge}
                          </div>
                          <p className="text-xs text-ink-soft">Protects your profit after packing & platform fees</p>
                        </div>
                        <p className={`money ${priceSizeClass} text-ink`}>
                          {formatCurrency(calc.shippedPrice)}
                        </p>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <label className="flex items-center justify-between gap-2 text-ink-soft">
                          <span>Box/wrap ($)</span>
                          <DecimalInput
                            min={0}
                            max={500}
                            value={shippingSuppliesCost}
                            onChange={setShippingSuppliesCost}
                            className="field w-20 min-h-11 px-2 font-mono tabular-nums"
                          />
                        </label>
                        <label className="flex items-center justify-between gap-2 text-ink-soft">
                          <span>Fee (%)</span>
                          <DecimalInput
                            min={0}
                            max={45}
                            value={shippingFeePct}
                            onChange={setShippingFeePct}
                            className="field w-20 min-h-11 px-2 font-mono tabular-nums"
                          />
                        </label>
                      </div>
                      <p className="text-xs text-ink-soft font-mono tabular-nums">
                        Reserves {formatCurrency(calc.shippedFeeReserve)} for fees + {formatCurrency(shippingSuppliesCost)} packing (plus buyer-paid postage).
                      </p>
                    </div>
                  );
                }

                return (
                  <div
                    key="bundle"
                    className={`space-y-2.5 border-t border-line pt-4 ${
                      !isPinned ? 'opacity-85' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-bold text-ink">Multi-Piece Bundle Helper</h3>
                          {pinBadge}
                        </div>
                        <p className="text-xs text-ink-soft">
                          {calc.bundleQuantity} pieces @ {formatCurrency(calc.bundleUnitPrice)} each
                        </p>
                      </div>
                      <p className={`money ${priceSizeClass} text-ink`}>
                        {formatCurrency(calc.bundlePrice)}
                      </p>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <label className="flex items-center justify-between gap-2 text-ink-soft">
                        <span>Qty in set</span>
                        <DecimalInput
                          min={1}
                          max={100}
                          integer
                          value={bundleQuantity}
                          onChange={setBundleQuantity}
                          className="field w-20 min-h-11 px-2 font-mono tabular-nums"
                        />
                      </label>
                      <label className="flex items-center justify-between gap-2 text-ink-soft">
                        <span>Discount (%)</span>
                        <DecimalInput
                          min={0}
                          max={60}
                          value={bundleDiscountPct}
                          onChange={setBundleDiscountPct}
                          className="field w-20 min-h-11 px-2 font-mono tabular-nums"
                        />
                      </label>
                    </div>
                    <p
                      className={`text-xs font-medium font-mono tabular-nums ${
                        calc.bundleTotalProfit <= 0
                          ? 'text-red-800'
                          : calc.bundleMarginPct < 15
                            ? 'text-amber-800'
                            : 'text-emerald-800'
                      }`}
                    >
                      Bundle profit: {formatCurrency(calc.bundleTotalProfit)} ({calc.bundleMarginPct}% margin vs {formatCurrency(calc.bundleTotalCost)} cost)
                    </p>
                  </div>
                );
              };

              return (
                <>
                  {pinnedChannels.map((ch, idx) => renderChannelBlock(ch.key, true, idx === 0))}
                  {unpinnedChannels.length > 0 && (
                    <div className="space-y-5 pt-1">
                      {pinnedChannels.length > 0 && (
                        <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">
                          Other Channels (Unpinned)
                        </p>
                      )}
                      {unpinnedChannels.map((ch) => renderChannelBlock(ch.key, false, false))}
                    </div>
                  )}
                </>
              );
            })()}
            </section>
          </div>
        </div>
      </div>
    </form>

      {!isLockedSold && (
        <div className="no-print fixed inset-x-0 z-20 lg:hidden bg-walnut px-4 py-3 bottom-[calc(3.5rem+env(safe-area-inset-bottom,0px))] border-t border-walnut-soft text-paper">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="truncate text-xs text-stone-300">{primaryMobileChannel.name}</p>
              <p className="money text-2xl text-glow">
                {formatCurrency(primaryMobileChannel.price)}
              </p>
            </div>
            <button
              type="submit"
              form="estimator-form"
              disabled={saving || isLockedSold}
              className="btn-primary shrink-0 whitespace-nowrap"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
              ) : (
                <Save className="h-4 w-4" aria-hidden="true" />
              )}
              {editingItem ? 'Update Piece' : 'Save Piece'}
            </button>
          </div>
        </div>
      )}
    </>
  );
};
