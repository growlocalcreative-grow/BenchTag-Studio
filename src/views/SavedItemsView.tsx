import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Copy,
  Edit3,
  FolderPlus,
  GripVertical,
  Loader2,
  Printer,
  Search,
  Trash2,
} from 'lucide-react';
import { DEFAULT_SEASONAL_COLLECTIONS, PLAN_LIMITS, SITE_CONFIG } from '../config/app-config';
import { useAuth } from '../context/AuthContext';
import { formatCurrency } from '../lib/pricing';
import {
  createWoodItem,
  deleteWoodItem,
  generateDocId,
  moveWoodItemToCollection,
  updateUserCollections,
  updateWoodItemPhoto,
  updateWoodItemStatus,
} from '../services/firestoreService';
import {
  copyLocalThumbnail,
  deleteItemPhoto,
  getLocalThumbnailKey,
  isLocalThumbnailPath,
  resolveItemImageUrl,
  savePiecePhotoWithFallback,
} from '../services/imageStorage';
import type { AppRoute, ItemStatus, WoodItem } from '../types/models';
import { BrandFlourish } from '../components/BrandFlourish';
import { ImageWithFallback } from '../components/ImageWithFallback';

interface SavedItemsViewProps {
  onEditItem: (item: WoodItem) => void;
  onNavigate: (route: AppRoute) => void;
  initialToast?: string | null;
  onClearInitialToast?: () => void;
}

export const SavedItemsView: React.FC<SavedItemsViewProps> = ({
  onEditItem,
  onNavigate,
  initialToast,
  onClearInitialToast,
}) => {
  const { user, profile, items, plan, dataLoading } = useAuth();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ItemStatus>('all');
  const [selectedCollection, setSelectedCollection] = useState<string>('ALL');
  const [draggedItemId, setDraggedItemId] = useState<string | null>(null);
  const [dropTargetCol, setDropTargetCol] = useState<string | null>(null);
  const [newCollectionName, setNewCollectionName] = useState('');
  const [showAddCol, setShowAddCol] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [uploadingPhotoId, setUploadingPhotoId] = useState<string | null>(null);
  const photoTargetItemRef = useRef<WoodItem | null>(null);
  const quickPhotoInputRef = useRef<HTMLInputElement | null>(null);

  const collections = profile?.collections?.length
    ? profile.collections
    : DEFAULT_SEASONAL_COLLECTIONS;

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  };

  useEffect(() => {
    if (!initialToast) return;
    showToast(initialToast);
    onClearInitialToast?.();
  }, [initialToast, onClearInitialToast]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (selectedCollection !== 'ALL' && item.collectionName !== selectedCollection) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.woodType.toLowerCase().includes(q) ||
        item.collectionName.toLowerCase().includes(q) ||
        item.notes.toLowerCase().includes(q)
      );
    });
  }, [items, search, statusFilter, selectedCollection]);

  const handleDropOnCollection = async (targetCollection: string) => {
    setDropTargetCol(null);
    if (!user || !draggedItemId) return;
    const item = items.find((i) => i.id === draggedItemId);
    setDraggedItemId(null);
    if (!item || item.collectionName === targetCollection) return;
    if (item.status === 'sold') {
      showToast('Sold items are locked. Duplicate the piece to move a fresh batch.');
      return;
    }
    try {
      await moveWoodItemToCollection(user.uid, item.id, targetCollection);
      showToast(`Moved "${item.title}" to ${targetCollection}.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not move piece.');
    }
  };

  const handleMoveViaSelect = async (item: WoodItem, nextCollection: string) => {
    if (!user || item.collectionName === nextCollection || item.status === 'sold') return;
    try {
      await moveWoodItemToCollection(user.uid, item.id, nextCollection);
      showToast(`Moved "${item.title}" to ${nextCollection}.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not move piece.');
    }
  };

  const handleAddCollection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newCollectionName.trim()) return;
    const trimmed = newCollectionName.trim().slice(0, 60);
    if (collections.includes(trimmed)) {
      setNewCollectionName('');
      setShowAddCol(false);
      return;
    }
    try {
      await updateUserCollections(user.uid, [...collections, trimmed]);
      setNewCollectionName('');
      setShowAddCol(false);
      showToast(`Created "${trimmed}" collection.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not add collection.');
    }
  };

  const handleDuplicate = async (item: WoodItem) => {
    if (!user) return;
    if (!plan.canCreateActiveItem) {
      showToast(
        `Free Tier includes up to ${PLAN_LIMITS.free.maxActiveItems} active pieces. Mark a piece Sold or upgrade to Workshop Pro in Settings for unlimited active items.`
      );
      return;
    }
    try {
      const newItemId = generateDocId('item');
      let copiedStoragePath = '';
      if (isLocalThumbnailPath(item.photoStoragePath)) {
        const targetKey = getLocalThumbnailKey(user.uid, newItemId);
        const copied = await copyLocalThumbnail(item.photoStoragePath, targetKey);
        if (copied) {
          copiedStoragePath = targetKey;
        }
      }

      await createWoodItem(
        user.uid,
        {
          title: `${item.title} (Batch Copy)`.slice(0, 120),
          woodType: item.woodType,
          dimensions: item.dimensions,
          notes: item.notes,
          collectionName: item.collectionName,
          status: 'priced',
          materialsCost: item.materialsCost,
          hoursSpent: item.hoursSpent,
          hourlyRate: item.hourlyRate,
          profitMode: item.profitMode,
          profitTarget: item.profitTarget,
          marketplaceBuffer: item.marketplaceBuffer,
          boothOverhead: item.boothOverhead,
          shippingSuppliesCost: item.shippingSuppliesCost,
          shippingFeePct: item.shippingFeePct,
          bundleQuantity: item.bundleQuantity,
          bundleDiscountPct: item.bundleDiscountPct,
          marketplacePrice: item.marketplacePrice,
          craftFairPrice: item.craftFairPrice,
          shippedPrice: item.shippedPrice,
          bundlePrice: item.bundlePrice,
          baseCost: item.baseCost,
          estimatedProfit: item.estimatedProfit,
          profitMarginPct: item.profitMarginPct,
          photoUrl: item.photoUrl,
          photoStoragePath: copiedStoragePath,
          aiSummary: item.aiSummary,
          compLow: item.compLow,
          compTypical: item.compTypical,
          compHigh: item.compHigh,
          listingDraft: item.listingDraft,
          readyChannels: item.readyChannels,
        },
        newItemId
      );
      showToast(`Duplicated "${item.title}" for a new batch.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not duplicate piece.');
    }
  };

  const handleTriggerPhotoUpload = (item: WoodItem) => {
    if (item.status === 'sold') {
      showToast('Sold pieces are locked. Duplicate the piece to attach a new photo.');
      return;
    }
    photoTargetItemRef.current = item;
    if (quickPhotoInputRef.current) {
      quickPhotoInputRef.current.value = '';
      quickPhotoInputRef.current.click();
    }
  };

  const handleQuickPhotoSelected = async (file: File | undefined) => {
    const target = photoTargetItemRef.current;
    if (!user || !target || !file) return;
    setUploadingPhotoId(target.id);
    try {
      const saved = await savePiecePhotoWithFallback(
        user.uid,
        target.id,
        file,
        target.photoStoragePath
      );
      await updateWoodItemPhoto(user.uid, target.id, saved.photoUrl, saved.photoStoragePath);
      showToast(`Updated thumbnail for "${target.title}".`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not update piece thumbnail.');
    } finally {
      setUploadingPhotoId(null);
      photoTargetItemRef.current = null;
    }
  };

  const handleDelete = async (item: WoodItem) => {
    if (!user) return;
    try {
      await deleteWoodItem(user.uid, item.id);
      if (item.photoStoragePath) {
        await deleteItemPhoto(item.photoStoragePath);
      }
      setConfirmDeleteId(null);
      showToast(`Deleted "${item.title}".`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not delete piece.');
    }
  };

  const handleStatusChange = async (item: WoodItem, nextStatus: ItemStatus) => {
    if (!user || item.status === 'sold') return;
    try {
      await updateWoodItemStatus(user.uid, item.id, nextStatus);
      showToast(`Updated "${item.title}" to ${nextStatus}.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not update status.');
    }
  };

  const handleCopyDraft = async (item: WoodItem) => {
    const text =
      item.listingDraft ||
      `${item.title}\nWood: ${item.woodType}\nSize: ${item.dimensions}\nLocal Pickup Price: ${formatCurrency(item.marketplacePrice)}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(item.id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="space-y-6">
      <input
        ref={quickPhotoInputRef}
        type="file"
        accept="image/*"
        onChange={(e) => void handleQuickPhotoSelected(e.target.files?.[0])}
        className="hidden"
      />
      {/* Clean Printable / PDF Booth Price Sheet Header & Table (Uses <p>, never a second <h1>) */}
      <div className="print-only hidden space-y-4">
        <div className="border-b-2 border-stone-900 pb-3 flex items-end justify-between">
          <div>
            <p className="font-display text-2xl font-bold text-stone-900">
              {profile?.shopName || 'My Woodshop'} — Craft-Show & Channel Price Sheet
            </p>
            <p className="text-xs text-stone-600">
              Generated by {SITE_CONFIG.brand.name} · Collection:{' '}
              {selectedCollection === 'ALL' ? 'All Collections' : selectedCollection} ·{' '}
              {filteredItems.length} piece{filteredItems.length === 1 ? '' : 's'}
            </p>
          </div>
          <p className="font-mono text-xs text-stone-600">
            {new Date().toLocaleDateString('en-US')}
          </p>
        </div>

        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-stone-400">
              <th className="py-2 pr-3 font-bold">Piece & Specs</th>
              <th className="py-2 pr-3 font-bold">Collection</th>
              <th className="py-2 pr-3 font-bold text-right">Marketplace</th>
              <th className="py-2 pr-3 font-bold text-right">Craft Fair</th>
              <th className="py-2 pr-3 font-bold text-right">Shipped</th>
              <th className="py-2 font-bold text-right">Bundle</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-200">
            {filteredItems.map((item) => (
              <tr key={`print-${item.id}`} className="print-break-avoid">
                <td className="py-2 pr-3">
                  <span className="font-semibold text-stone-900">{item.title}</span>
                  <span className="block text-[11px] text-stone-600">
                    {item.woodType || 'Hardwood'} · {item.dimensions || 'Custom'}
                  </span>
                </td>
                <td className="py-2 pr-3 text-stone-700">{item.collectionName}</td>
                <td className="py-2 pr-3 text-right font-mono font-semibold">
                  {formatCurrency(item.marketplacePrice)}
                </td>
                <td className="py-2 pr-3 text-right font-mono font-bold">
                  {formatCurrency(item.craftFairPrice)}
                </td>
                <td className="py-2 pr-3 text-right font-mono">
                  {formatCurrency(item.shippedPrice)}
                </td>
                <td className="py-2 text-right font-mono">
                  {item.bundleQuantity}× {formatCurrency(item.bundlePrice)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="no-print flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <BrandFlourish className="mb-2" />
          <h1 className="text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl">Saved Pieces</h1>
          <p className="mt-1 text-sm text-stone-600">
            Search your inventory, print a craft-show booth sheet, or drag pieces onto any seasonal collection below.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {filteredItems.length > 0 && (
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-stone-300 bg-white px-4 text-sm font-semibold text-stone-800 hover:bg-stone-50 whitespace-nowrap"
            >
              <Printer className="h-4 w-4 text-stone-600" />
              Print Booth Sheet
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('/estimator')}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-amber-700 px-4 text-sm font-semibold text-white hover:bg-amber-800 whitespace-nowrap"
          >
            <Camera className="h-4 w-4" />
            Add New Piece
          </button>
        </div>
      </div>

      {toast && (
        <div
          role="status"
          className="rounded-xl border border-stone-300 bg-stone-900 px-4 py-2.5 text-xs font-medium text-white"
        >
          {toast}
        </div>
      )}

      {/* Drag-and-Drop Seasonal Collections Dock */}
      <section className="no-print rounded-2xl border border-stone-200 bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-stone-900">Seasonal Collections (Drop Zone & Filter)</h2>
            <p className="text-xs text-stone-500">
              Click a collection to filter, or drag any piece card directly onto a seasonal bucket to organize.
            </p>
          </div>
          {collections.length < 15 && (
            <button
              type="button"
              onClick={() => setShowAddCol((v) => !v)}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 text-xs font-semibold text-stone-800 hover:bg-stone-50"
            >
              <FolderPlus className="h-3.5 w-3.5 text-amber-700" />
              New Collection
            </button>
          )}
        </div>

        {showAddCol && (
          <form onSubmit={handleAddCollection} className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              required
              maxLength={60}
              value={newCollectionName}
              onChange={(e) => setNewCollectionName(e.target.value)}
              placeholder="e.g., Mother's Day Show"
              className="min-h-[40px] flex-1 min-w-[200px] rounded-lg border border-stone-300 px-3 text-sm focus:border-amber-700 focus:outline-none"
            />
            <button
              type="submit"
              className="min-h-[40px] rounded-lg bg-stone-900 px-4 text-xs font-semibold text-white hover:bg-stone-800"
            >
              Create
            </button>
          </form>
        )}

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
          <button
            type="button"
            onClick={() => setSelectedCollection('ALL')}
            className={`min-h-[60px] rounded-xl border p-3 text-left transition-colors ${
              selectedCollection === 'ALL'
                ? 'border-stone-900 bg-stone-900 text-white'
                : 'border-stone-200 bg-stone-50 text-stone-800 hover:bg-stone-100'
            }`}
          >
            <p className="truncate text-xs font-semibold">All Collections</p>
            <p className={`mt-1 font-mono text-xs tabular-nums ${selectedCollection === 'ALL' ? 'text-stone-300' : 'text-stone-500'}`}>
              {items.length} pieces
            </p>
          </button>

          {collections.map((col) => {
            const count = items.filter((i) => i.collectionName === col).length;
            const active = selectedCollection === col;
            const isDropOver = dropTargetCol === col;
            return (
              <button
                key={col}
                type="button"
                onClick={() => setSelectedCollection(col)}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDropTargetCol(col);
                }}
                onDragLeave={() => setDropTargetCol((prev) => (prev === col ? null : prev))}
                onDrop={(e) => {
                  e.preventDefault();
                  void handleDropOnCollection(col);
                }}
                className={`min-h-[60px] rounded-xl border p-3 text-left transition-all ${
                  isDropOver
                    ? 'border-amber-700 bg-amber-50 ring-2 ring-amber-600/30'
                    : active
                      ? 'border-stone-900 bg-stone-900 text-white'
                      : 'border-stone-200 bg-stone-50 text-stone-800 hover:bg-stone-100'
                }`}
              >
                <p className="truncate text-xs font-semibold">{col}</p>
                <p className={`mt-1 font-mono text-xs tabular-nums ${active && !isDropOver ? 'text-stone-300' : 'text-stone-500'}`}>
                  {isDropOver ? 'Drop here' : `${count} piece${count === 1 ? '' : 's'}`}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Search & Status Filter Bar */}
      <div className="no-print flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by piece name, wood, or notes..."
            className="w-full min-h-[44px] rounded-lg border border-stone-300 bg-white pl-9 pr-3 text-sm text-stone-900 focus:border-amber-700 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1 overflow-x-auto rounded-lg bg-stone-200/70 p-1">
          {(['all', 'priced', 'listed', 'draft', 'sold'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`min-h-[36px] rounded-md px-3 text-xs font-semibold capitalize transition-colors whitespace-nowrap ${
                statusFilter === st ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Pieces Grid */}
      {dataLoading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-56 animate-pulse rounded-2xl border border-stone-200 bg-white" />
          ))}
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="rounded-2xl border border-stone-200 bg-white p-10 text-center">
          <h3 className="text-base font-bold text-stone-900">No matching woodworking pieces</h3>
          <p className="mt-1 text-sm text-stone-600">
            {items.length === 0
              ? 'Save your first estimate to build your workshop pricing catalog.'
              : 'Try clearing your search or switching to All Collections.'}
          </p>
          {items.length === 0 && (
            <button
              type="button"
              onClick={() => onNavigate('/estimator')}
              className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-amber-700 px-5 text-sm font-semibold text-white hover:bg-amber-800"
            >
              <Camera className="h-4 w-4" />
              Start AI Photo Estimator
            </button>
          )}
        </div>
      ) : (
        <div className="no-print grid gap-5 md:grid-cols-2">
          {filteredItems.map((item) => (
            <article
              key={item.id}
              draggable={item.status !== 'sold'}
              onDragStart={() => setDraggedItemId(item.id)}
              onDragEnd={() => {
                setDraggedItemId(null);
                setDropTargetCol(null);
              }}
              className={`flex flex-col rounded-2xl border bg-white transition-all ${
                draggedItemId === item.id
                  ? 'border-amber-600 opacity-60'
                  : 'border-stone-200 hover:border-stone-300'
              }`}
            >
              <div className="flex gap-4 p-5">
                <button
                  type="button"
                  onClick={() => handleTriggerPhotoUpload(item)}
                  disabled={item.status === 'sold' || uploadingPhotoId === item.id}
                  title={
                    item.status === 'sold'
                      ? 'Sold piece thumbnail'
                      : 'Add or replace piece thumbnail'
                  }
                  aria-label={
                    item.status === 'sold'
                      ? `${item.title} photo`
                      : `Add or change thumbnail photo for ${item.title}`
                  }
                  className="group relative h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-stone-200 bg-stone-100 text-left focus:outline-none focus:ring-2 focus:ring-amber-700 disabled:cursor-default"
                >
                  <ImageWithFallback
                    src={resolveItemImageUrl(item.photoUrl, item.photoStoragePath)}
                    storagePath={item.photoStoragePath}
                    alt={item.title}
                    fallbackTitle={item.woodType || 'Add photo'}
                    className="h-full w-full object-cover"
                  />
                  {uploadingPhotoId === item.id ? (
                    <span className="absolute inset-0 flex items-center justify-center bg-stone-900/55 text-white">
                      <Loader2 className="h-5 w-5 animate-spin" />
                    </span>
                  ) : (
                    item.status !== 'sold' && (
                      <span className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-1 bg-stone-900/70 py-1 text-[11px] font-medium text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                        <Camera className="h-3 w-3" />
                        {item.photoUrl || item.photoStoragePath ? 'Change' : 'Add Photo'}
                      </span>
                    )
                  )}
                </button>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="truncate text-base font-bold text-stone-900">{item.title}</h3>
                    {item.status !== 'sold' && (
                      <GripVertical
                        className="h-4 w-4 shrink-0 cursor-grab text-stone-400"
                        aria-label="Drag to seasonal collection"
                      />
                    )}
                  </div>
                  <p className="mt-1 truncate text-xs text-stone-500">
                    {item.woodType || 'Hardwood'} · {item.dimensions || 'Custom size'}
                  </p>
                  <p className="mt-1 text-xs text-stone-600">
                    Cost <span className="font-mono tabular-nums">{formatCurrency(item.baseCost)}</span>
                    <span className="mx-1.5 text-stone-300">·</span>
                    Profit{' '}
                    <span className="font-mono font-semibold tabular-nums text-emerald-700">
                      +{formatCurrency(item.estimatedProfit)} ({Math.round(item.profitMarginPct)}%)
                    </span>
                  </p>

                  {/* Mobile & Quick Collection / Status Controls */}
                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    <select
                      aria-label={`Collection for ${item.title}`}
                      disabled={item.status === 'sold'}
                      value={item.collectionName}
                      onChange={(e) => void handleMoveViaSelect(item, e.target.value)}
                      className="min-h-[32px] rounded-md border border-stone-200 bg-stone-50 px-2 text-xs text-stone-700 disabled:opacity-60"
                    >
                      {collections.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>

                    <select
                      aria-label={`Status for ${item.title}`}
                      disabled={item.status === 'sold'}
                      value={item.status}
                      onChange={(e) => void handleStatusChange(item, e.target.value as ItemStatus)}
                      className="min-h-[32px] rounded-md border border-stone-200 bg-stone-50 px-2 text-xs font-medium capitalize text-stone-700 disabled:opacity-60"
                    >
                      <option value="draft">Draft</option>
                      <option value="priced">Priced</option>
                      <option value="listed">Listed</option>
                      <option value="sold">Sold</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* 4-Channel Price Strip */}
              <div className="grid grid-cols-4 gap-2 border-y border-stone-100 bg-stone-50/70 px-5 py-3 font-mono tabular-nums">
                {(
                  [
                    { key: 'marketplace', label: 'Market', price: item.marketplacePrice },
                    { key: 'craft_fair', label: 'Fair', price: item.craftFairPrice },
                    { key: 'shipped', label: 'Shipped', price: item.shippedPrice },
                    { key: 'bundle', label: `${item.bundleQuantity}× Set`, price: item.bundlePrice },
                  ] as const
                ).map((ch) => {
                  const isReady = !item.readyChannels?.length || item.readyChannels.includes(ch.key);
                  return (
                    <div key={ch.key} className={isReady ? '' : 'opacity-45'}>
                      <span className="block font-sans text-[11px] text-stone-500">
                        {ch.label}
                      </span>
                      <span
                        className={`text-sm font-semibold ${
                          isReady ? 'text-stone-900' : 'text-stone-500'
                        }`}
                      >
                        {formatCurrency(ch.price)}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Action Row */}
              <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onEditItem(item)}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 text-xs font-semibold text-stone-800 hover:bg-stone-50"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    {item.status === 'sold' ? 'View' : 'Edit'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDuplicate(item)}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-stone-200 bg-stone-50 px-3 text-xs font-medium text-stone-700 hover:bg-stone-100"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Duplicate
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCopyDraft(item)}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-stone-200 bg-stone-50 px-3 text-xs font-medium text-stone-700 hover:bg-stone-100"
                  >
                    {copiedId === item.id ? (
                      <Check className="h-3.5 w-3.5 text-emerald-700" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    {copiedId === item.id ? 'Copied' : 'Copy Listing'}
                  </button>
                </div>

                {confirmDeleteId === item.id ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => void handleDelete(item)}
                      className="min-h-[34px] rounded-md bg-red-700 px-2.5 text-xs font-semibold text-white hover:bg-red-800"
                    >
                      Confirm Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="min-h-[34px] rounded-md px-2 text-xs text-stone-600 hover:text-stone-900"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(item.id)}
                    className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-stone-400 hover:bg-red-50 hover:text-red-700"
                    aria-label={`Delete ${item.title}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
