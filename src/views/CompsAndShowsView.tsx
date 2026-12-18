import React, { useMemo, useState } from 'react';
import { Calendar, Check, Plus, Scale, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { formatCurrency } from '../lib/pricing';
import {
  createMarketEvent,
  createPriceComp,
  deleteMarketEvent,
  deletePriceComp,
  updateUserShopSettings,
} from '../services/firestoreService';
import type { CompChannel, CompType } from '../types/models';

export const CompsAndShowsView: React.FC = () => {
  const { user, profile, comps, events } = useAuth();
  const [activeTab, setActiveTab] = useState<'comps' | 'shows'>('comps');
  const [compFilter, setCompFilter] = useState<'all' | CompType>('all');
  const [feedback, setFeedback] = useState<string | null>(null);

  // New Comp Form
  const [itemName, setItemName] = useState('');
  const [woodType, setWoodType] = useState('');
  const [channel, setChannel] = useState<CompChannel>('Facebook Marketplace');
  const [compType, setCompType] = useState<CompType>('seen');
  const [price, setPrice] = useState(85);
  const [regionNote, setRegionNote] = useState(profile?.regionLabel || '');
  const [compNotes, setCompNotes] = useState('');
  const [submittingComp, setSubmittingComp] = useState(false);

  // New Craft Show Event Form
  const [eventName, setEventName] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [location, setLocation] = useState('');
  const [boothFee, setBoothFee] = useState(150);
  const [expectedUnits, setExpectedUnits] = useState(25);
  const [eventNotes, setEventNotes] = useState('');
  const [submittingEvent, setSubmittingEvent] = useState(false);

  const notify = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 3000);
  };

  const filteredComps = useMemo(() => {
    if (compFilter === 'all') return comps;
    return comps.filter((c) => c.compType === compFilter);
  }, [comps, compFilter]);

  const avgCompPrice = useMemo(() => {
    if (filteredComps.length === 0) return 0;
    return filteredComps.reduce((s, c) => s + (c.price || 0), 0) / filteredComps.length;
  }, [filteredComps]);

  const handleAddComp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !itemName.trim()) return;
    setSubmittingComp(true);
    try {
      await createPriceComp(user.uid, {
        itemName: itemName.trim(),
        woodType: woodType.trim(),
        channel,
        compType,
        price,
        regionNote: regionNote.trim(),
        notes: compNotes.trim(),
      });
      setItemName('');
      setWoodType('');
      setCompNotes('');
      notify('Saved price comp to your reference log.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not save comp.');
    } finally {
      setSubmittingComp(false);
    }
  };

  const handleAddEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !eventName.trim()) return;
    setSubmittingEvent(true);
    try {
      await createMarketEvent(user.uid, {
        name: eventName.trim(),
        eventDate: eventDate.trim(),
        location: location.trim(),
        boothFee,
        expectedUnits: Math.max(1, expectedUnits),
        notes: eventNotes.trim(),
      });
      setEventName('');
      setEventDate('');
      setLocation('');
      setEventNotes('');
      notify('Added craft show to your booth planner.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not save event.');
    } finally {
      setSubmittingEvent(false);
    }
  };

  const handleApplyBoothOverhead = async (perPiece: number) => {
    if (!user || !profile) return;
    const rounded = Math.ceil(perPiece);
    try {
      await updateUserShopSettings(user.uid, {
        displayName: profile.displayName,
        email: profile.email,
        shopName: profile.shopName,
        hourlyRate: profile.hourlyRate,
        profitMode: profile.profitMode,
        defaultProfitMarginPct: profile.defaultProfitMarginPct,
        defaultDesiredProfit: profile.defaultDesiredProfit,
        defaultMarketplaceBuffer: profile.defaultMarketplaceBuffer,
        defaultBoothOverheadPerItem: rounded,
        defaultShippingSuppliesCost: profile.defaultShippingSuppliesCost,
        defaultShippingPlatformFeePct: profile.defaultShippingPlatformFeePct,
        regionLabel: profile.regionLabel,
      });
      notify(`Updated your default craft fair booth overhead to ${formatCurrency(rounded)} per piece.`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not update default booth overhead.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl">
            Price Comps & Craft Shows
          </h1>
          <p className="mt-1 text-sm text-stone-600">
            Track real prices seen or sold in your area, and divide craft fair booth fees cleanly across your inventory.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-stone-200/70 p-1 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setActiveTab('comps')}
            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-md px-3.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'comps' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <Scale className="h-3.5 w-3.5" />
            Comps Seen / Sold ({comps.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('shows')}
            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-md px-3.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'shows' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <Calendar className="h-3.5 w-3.5" />
            Craft Show Booths ({events.length})
          </button>
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900"
        >
          <Check className="h-4 w-4 text-emerald-700 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {activeTab === 'comps' ? (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Log a New Comp */}
          <form
            onSubmit={handleAddComp}
            className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6 space-y-4 lg:col-span-5 h-fit"
          >
            <div>
              <h2 className="text-base font-bold text-stone-900">Log a Comp Seen or Sold</h2>
              <p className="text-xs text-stone-500">
                Save local listings or real sales so your future pricing stays grounded in your market.
              </p>
            </div>

            <div>
              <label htmlFor="comp-name" className="block text-xs font-semibold text-stone-700">
                Piece Description
              </label>
              <input
                id="comp-name"
                type="text"
                required
                maxLength={120}
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                placeholder="e.g., 16in Walnut Charcuterie Board"
                className="mt-1 w-full min-h-[42px] rounded-lg border border-stone-300 px-3 text-sm focus:border-amber-700 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="comp-price" className="block text-xs font-semibold text-stone-700">
                  Price ($)
                </label>
                <input
                  id="comp-price"
                  type="number"
                  required
                  min={0}
                  max={500000}
                  value={price}
                  onChange={(e) => setPrice(Number(e.target.value) || 0)}
                  className="mt-1 w-full min-h-[42px] rounded-lg border border-stone-300 px-3 font-mono text-sm tabular-nums focus:border-amber-700 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="comp-type" className="block text-xs font-semibold text-stone-700">
                  Type
                </label>
                <select
                  id="comp-type"
                  value={compType}
                  onChange={(e) => setCompType(e.target.value as CompType)}
                  className="mt-1 w-full min-h-[42px] rounded-lg border border-stone-300 bg-white px-3 text-sm focus:border-amber-700 focus:outline-none"
                >
                  <option value="seen">Seen Listed</option>
                  <option value="sold">Confirmed Sold</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="comp-channel" className="block text-xs font-semibold text-stone-700">
                  Channel
                </label>
                <select
                  id="comp-channel"
                  value={channel}
                  onChange={(e) => setChannel(e.target.value as CompChannel)}
                  className="mt-1 w-full min-h-[42px] rounded-lg border border-stone-300 bg-white px-3 text-sm focus:border-amber-700 focus:outline-none"
                >
                  <option value="Facebook Marketplace">Facebook Marketplace</option>
                  <option value="Craft Fair">Craft Fair</option>
                  <option value="Etsy / Shipped">Etsy / Shipped</option>
                  <option value="Local Shop">Local Shop</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label htmlFor="comp-wood" className="block text-xs font-semibold text-stone-700">
                  Wood Species
                </label>
                <input
                  id="comp-wood"
                  type="text"
                  maxLength={80}
                  value={woodType}
                  onChange={(e) => setWoodType(e.target.value)}
                  placeholder="Walnut, Oak, Cedar..."
                  className="mt-1 w-full min-h-[42px] rounded-lg border border-stone-300 px-3 text-sm focus:border-amber-700 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="comp-region" className="block text-xs font-semibold text-stone-700">
                US Region / Market Note (Optional)
              </label>
              <input
                id="comp-region"
                type="text"
                maxLength={80}
                value={regionNote}
                onChange={(e) => setRegionNote(e.target.value)}
                placeholder="e.g., Midwest Saturday Farmers Market"
                className="mt-1 w-full min-h-[42px] rounded-lg border border-stone-300 px-3 text-sm focus:border-amber-700 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="comp-notes" className="block text-xs font-semibold text-stone-700">
                Notes (Finish, Size, Condition)
              </label>
              <textarea
                id="comp-notes"
                rows={2}
                maxLength={1000}
                value={compNotes}
                onChange={(e) => setCompNotes(e.target.value)}
                placeholder="Sold out before noon; had brass handles and beeswax tin included."
                className="mt-1 w-full rounded-lg border border-stone-300 p-2.5 text-sm focus:border-amber-700 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submittingComp}
              className="flex w-full min-h-[44px] items-center justify-center gap-2 rounded-lg bg-amber-700 px-4 text-sm font-semibold text-white hover:bg-amber-800 disabled:opacity-60"
            >
              <Plus className="h-4 w-4" />
              Save Comp Entry
            </button>
          </form>

          {/* Saved Comps List */}
          <section className="rounded-2xl border border-stone-200 bg-white lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 px-6 py-4">
              <div>
                <h2 className="text-base font-bold text-stone-900">Your Price Comp Log</h2>
                <p className="text-xs text-stone-500 font-mono tabular-nums">
                  {filteredComps.length} entries · Avg {formatCurrency(avgCompPrice)}
                </p>
              </div>
              <div className="flex items-center gap-1 rounded-lg bg-stone-100 p-1">
                {(['all', 'seen', 'sold'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setCompFilter(t)}
                    className={`min-h-[32px] rounded-md px-3 text-xs font-semibold capitalize ${
                      compFilter === t ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            {filteredComps.length === 0 ? (
              <div className="p-8 text-center text-sm text-stone-500">
                No comps logged yet. Add local Marketplace or craft fair prices on the left—or save comps straight from the AI Photo Estimator.
              </div>
            ) : (
              <div className="divide-y divide-stone-100">
                {filteredComps.map((c) => (
                  <div key={c.id} className="flex items-start justify-between gap-4 px-6 py-4">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-stone-900">{c.itemName}</p>
                      <p className="mt-0.5 text-xs text-stone-500">
                        <span className={c.compType === 'sold' ? 'font-semibold text-emerald-700' : 'text-stone-600'}>
                          {c.compType === 'sold' ? 'Sold' : 'Seen'}
                        </span>
                        {' · '}
                        {c.channel}
                        {c.woodType ? ` · ${c.woodType}` : ''}
                        {c.regionNote ? ` · ${c.regionNote}` : ''}
                      </p>
                      {c.notes && <p className="mt-1.5 text-xs leading-relaxed text-stone-600">{c.notes}</p>}
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-mono text-base font-semibold tabular-nums text-stone-900">
                        {formatCurrency(c.price)}
                      </span>
                      <button
                        type="button"
                        onClick={() => user && void deletePriceComp(user.uid, c.id)}
                        className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-stone-400 hover:bg-red-50 hover:text-red-700"
                        aria-label={`Delete comp ${c.itemName}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* New Craft Show Form */}
          <form
            onSubmit={handleAddEvent}
            className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6 space-y-4 lg:col-span-5 h-fit"
          >
            <div>
              <h2 className="text-base font-bold text-stone-900">Plan a Craft Fair / Market Booth</h2>
              <p className="text-xs text-stone-500">
                Calculate exact per-piece booth overhead before printing your craft-show price tags.
              </p>
            </div>

            <div>
              <label htmlFor="ev-name" className="block text-xs font-semibold text-stone-700">
                Show / Market Name
              </label>
              <input
                id="ev-name"
                type="text"
                required
                maxLength={120}
                value={eventName}
                onChange={(e) => setEventName(e.target.value)}
                placeholder="e.g., Autumn Makers Market"
                className="mt-1 w-full min-h-[42px] rounded-lg border border-stone-300 px-3 text-sm focus:border-amber-700 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="ev-date" className="block text-xs font-semibold text-stone-700">
                  Date
                </label>
                <input
                  id="ev-date"
                  type="date"
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  className="mt-1 w-full min-h-[42px] rounded-lg border border-stone-300 px-3 text-sm focus:border-amber-700 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="ev-loc" className="block text-xs font-semibold text-stone-700">
                  Location
                </label>
                <input
                  id="ev-loc"
                  type="text"
                  maxLength={120}
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Fairgrounds / Downtown"
                  className="mt-1 w-full min-h-[42px] rounded-lg border border-stone-300 px-3 text-sm focus:border-amber-700 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="ev-fee" className="block text-xs font-semibold text-stone-700">
                  Total Booth + Fuel ($)
                </label>
                <input
                  id="ev-fee"
                  type="number"
                  min={0}
                  max={50000}
                  value={boothFee}
                  onChange={(e) => setBoothFee(Number(e.target.value) || 0)}
                  className="mt-1 w-full min-h-[42px] rounded-lg border border-stone-300 px-3 font-mono text-sm tabular-nums focus:border-amber-700 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="ev-units" className="block text-xs font-semibold text-stone-700">
                  Expected Pieces Sold
                </label>
                <input
                  id="ev-units"
                  type="number"
                  min={1}
                  max={10000}
                  value={expectedUnits}
                  onChange={(e) => setExpectedUnits(Math.max(1, Number(e.target.value) || 1))}
                  className="mt-1 w-full min-h-[42px] rounded-lg border border-stone-300 px-3 font-mono text-sm tabular-nums focus:border-amber-700 focus:outline-none"
                />
              </div>
            </div>

            <div className="rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 font-mono tabular-nums text-xs text-stone-700">
              Estimated booth overhead:{' '}
              <strong className="text-sm text-stone-900">
                {formatCurrency(boothFee / Math.max(1, expectedUnits))} / piece
              </strong>
            </div>

            <div>
              <label htmlFor="ev-notes" className="block text-xs font-semibold text-stone-700">
                Show Notes
              </label>
              <textarea
                id="ev-notes"
                rows={2}
                maxLength={1000}
                value={eventNotes}
                onChange={(e) => setEventNotes(e.target.value)}
                placeholder="10x10 canopy, bring extra coaster bundles and beeswax tins."
                className="mt-1 w-full rounded-lg border border-stone-300 p-2.5 text-sm focus:border-amber-700 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submittingEvent}
              className="flex w-full min-h-[44px] items-center justify-center gap-2 rounded-lg bg-amber-700 px-4 text-sm font-semibold text-white hover:bg-amber-800 disabled:opacity-60"
            >
              <Plus className="h-4 w-4" />
              Save Craft Show
            </button>
          </form>

          {/* Saved Shows List */}
          <section className="rounded-2xl border border-stone-200 bg-white lg:col-span-7">
            <div className="border-b border-stone-200 px-6 py-4">
              <h2 className="text-base font-bold text-stone-900">Upcoming & Past Shows</h2>
              <p className="text-xs text-stone-500">
                Apply any show’s per-piece booth overhead directly to your default shop pricing.
              </p>
            </div>

            {events.length === 0 ? (
              <div className="p-8 text-center text-sm text-stone-500">
                No craft shows saved yet. Add a farmers market or holiday bazaar to plan your booth overhead.
              </div>
            ) : (
              <div className="divide-y divide-stone-100">
                {events.map((ev) => {
                  const perItem = ev.boothFee / Math.max(1, ev.expectedUnits);
                  return (
                    <div key={ev.id} className="flex flex-col gap-3 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-stone-900">{ev.name}</p>
                        <p className="mt-0.5 text-xs text-stone-500">
                          {ev.eventDate || 'Date TBD'}
                          {ev.location ? ` · ${ev.location}` : ''}
                          {' · '}
                          <span className="font-mono tabular-nums">
                            {formatCurrency(ev.boothFee)} / {ev.expectedUnits} pcs
                          </span>
                        </p>
                        {ev.notes && <p className="mt-1 text-xs text-stone-600">{ev.notes}</p>}
                      </div>

                      <div className="flex items-center gap-2.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => void handleApplyBoothOverhead(perItem)}
                          className="min-h-[36px] rounded-lg border border-stone-300 bg-white px-3 text-xs font-semibold text-stone-800 hover:bg-stone-50 whitespace-nowrap"
                        >
                          Use {formatCurrency(Math.ceil(perItem))}/pc Default
                        </button>
                        <button
                          type="button"
                          onClick={() => user && void deleteMarketEvent(user.uid, ev.id)}
                          className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-stone-400 hover:bg-red-50 hover:text-red-700"
                          aria-label={`Delete show ${ev.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
