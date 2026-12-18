import React, { useState } from 'react';
import { Check, ShieldCheck } from 'lucide-react';
import { PLAN_LIMITS } from '../config/app-config';

interface PricingSectionProps {
  isSignedIn: boolean;
  onStartTrial: () => void;
  onStartFree: () => void;
  headingLevel?: 'h2' | 'h3';
}

export const PricingSection: React.FC<PricingSectionProps> = ({
  isSignedIn,
  onStartTrial,
  onStartFree,
  headingLevel = 'h2',
}) => {
  const [annual, setAnnual] = useState(true);

  const proDisplayPrice = annual
    ? `$${Math.round(PLAN_LIMITS.pro.annualPriceUsd / 12)}`
    : `$${PLAN_LIMITS.pro.monthlyPriceUsd}`;
  const proBillingNote = annual
    ? `Billed $${PLAN_LIMITS.pro.annualPriceUsd}/year (save $${PLAN_LIMITS.pro.annualSavingsUsd}/year)`
    : `Billed $${PLAN_LIMITS.pro.monthlyPriceUsd}/month · cancel anytime`;

  const Heading = headingLevel;

  return (
    <section aria-labelledby="pricing-section-heading" className="space-y-8">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wide text-amber-800">
            Simple, No-Surprise Pricing
          </p>
          <Heading
            id="pricing-section-heading"
            className="mt-1 text-2xl font-bold text-stone-900 sm:text-3xl"
          >
            Try Workshop Pro free for {PLAN_LIMITS.trial.durationDays} days — no credit card needed
          </Heading>
          <p className="mt-2 text-base text-stone-700">
            Every new account unlocks full Pro access for {PLAN_LIMITS.trial.durationDays} days with{' '}
            {PLAN_LIMITS.trial.aiUsesCap} AI uses. On Day 8, if you don&apos;t upgrade, you return gently to
            the Free Tier and every piece you saved stays completely safe.
          </p>
        </div>

        {/* Monthly / Annual Billing Toggle */}
        <div
          role="group"
          aria-label="Billing interval"
          className="inline-flex self-start rounded-xl border border-stone-200 bg-white p-1 md:self-auto"
        >
          <button
            type="button"
            aria-pressed={!annual}
            onClick={() => setAnnual(false)}
            className={`min-h-[40px] rounded-lg px-4 text-xs font-semibold transition-colors whitespace-nowrap ${
              !annual ? 'bg-stone-900 text-white' : 'text-stone-700 hover:bg-stone-100'
            }`}
          >
            Monthly (${PLAN_LIMITS.pro.monthlyPriceUsd}/mo)
          </button>
          <button
            type="button"
            aria-pressed={annual}
            onClick={() => setAnnual(true)}
            className={`min-h-[40px] rounded-lg px-4 text-xs font-semibold transition-colors whitespace-nowrap ${
              annual ? 'bg-stone-900 text-white' : 'text-stone-700 hover:bg-stone-100'
            }`}
          >
            Annual (${PLAN_LIMITS.pro.annualPriceUsd}/yr · Save ${PLAN_LIMITS.pro.annualSavingsUsd})
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Free Tier Card */}
        <article className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-6 sm:p-8">
          <div className="space-y-5">
            <div className="flex items-baseline justify-between gap-4 border-b border-stone-100 pb-5">
              <div>
                <h3 className="text-xl font-bold text-stone-900">{PLAN_LIMITS.free.name}</h3>
                <p className="mt-1 text-sm text-stone-600">
                  For weekend builders testing shop math or pricing a few flagship pieces.
                </p>
              </div>
              <div className="text-right font-mono tabular-nums shrink-0">
                <span className="text-3xl font-bold text-stone-900">$0</span>
                <span className="block font-sans text-xs text-stone-600">Forever free</span>
              </div>
            </div>

            <ul className="space-y-3 text-sm text-stone-700">
              <li className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                <span>
                  <strong className="text-stone-900">Up to {PLAN_LIMITS.free.maxActiveItems} active pieces</strong>{' '}
                  saved in your private catalog with thumbnails
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                <span>
                  <strong className="text-stone-900">{PLAN_LIMITS.free.oneTimeAiUses} one-time AI uses</strong>{' '}
                  for photo comp estimates or listing drafts
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                <span>Unlimited manual 4-channel pricing math (Marketplace, Craft Fair, Shipped, Bundles)</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                <span>Offline-ready mobile PWA install for workshop & booth use</span>
              </li>
            </ul>
          </div>

          <div className="mt-8 pt-5 border-t border-stone-100">
            <button
              type="button"
              onClick={onStartFree}
              className="inline-flex min-h-[46px] w-full items-center justify-center rounded-lg border border-stone-300 bg-white px-5 text-sm font-semibold text-stone-900 transition-colors hover:bg-stone-50"
            >
              {isSignedIn ? 'Manage Plan in Settings' : 'Create Free Account (Starts with 7-Day Pro Trial)'}
            </button>
          </div>
        </article>

        {/* Workshop Pro Card */}
        <article className="flex flex-col justify-between rounded-2xl border-2 border-stone-900 bg-white p-6 sm:p-8 shadow-xs">
          <div className="space-y-5">
            <div className="flex items-baseline justify-between gap-4 border-b border-stone-100 pb-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-amber-800">
                  Most Popular · {PLAN_LIMITS.trial.durationDays}-Day Free Trial Included
                </p>
                <h3 className="mt-1 text-xl font-bold text-stone-900">{PLAN_LIMITS.pro.name}</h3>
                <p className="mt-1 text-sm text-stone-600">
                  For active sellers on Facebook Marketplace, Etsy, Amazon Handmade, personal sites, & craft fairs.
                </p>
              </div>
              <div className="text-right font-mono tabular-nums shrink-0">
                <span className="text-3xl font-bold text-stone-900">{proDisplayPrice}</span>
                <span className="text-sm font-medium text-stone-600">/mo</span>
                <span className="block font-sans text-xs text-stone-600">{proBillingNote}</span>
              </div>
            </div>

            <ul className="space-y-3 text-sm text-stone-700">
              <li className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                <span>
                  <strong className="text-stone-900">Unlimited active pieces</strong> across up to 15 custom
                  seasonal collections
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                <span>
                  <strong className="text-stone-900">{PLAN_LIMITS.pro.monthlyAiUsesCap} monthly AI uses</strong>{' '}
                  (transparent monthly cap — {PLAN_LIMITS.trial.aiUsesCap} AI uses included during your 7-day trial)
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                <span>Printable PDF / paper craft-fair price sheets, local comp log, & booth budget tracker</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                <span>Sold-item profit lock + batch duplication with copied thumbnails</span>
              </li>
            </ul>
          </div>

          <div className="mt-8 space-y-3 border-t border-stone-100 pt-5">
            <button
              type="button"
              onClick={onStartTrial}
              className="inline-flex min-h-[46px] w-full items-center justify-center rounded-lg bg-amber-700 px-5 text-sm font-semibold text-white transition-colors hover:bg-amber-800"
            >
              {isSignedIn ? 'Open Workshop & Billing' : 'Start 7-Day Pro Free Trial — No Card'}
            </button>
            <p className="flex items-center justify-center gap-1.5 text-center text-xs text-stone-600">
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-700" />
              Auto-returns to Free Tier on Day 8 if you don&apos;t upgrade. Saved work is never deleted.
            </p>
          </div>
        </article>
      </div>
    </section>
  );
};
