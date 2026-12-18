import React from 'react';
import { renderToString } from 'react-dom/server';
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
} from '../data/publicContent';
import { calculateChannelPricing, formatCurrency } from '../lib/pricing';
import { PUBLIC_INDEXABLE_PATHS } from './seoMeta';

/**
 * Pure Server-Side Rendered (SSR) Public HTML Markup
 *
 * Ensures search engines and AI answer engines (SEO, AEO, GEO) receive complete,
 * semantic zero-JS HTML on the first HTTP response for all 11 public routes:
 * /, /pricing, /calculator, /guides/woodworking-pricing-formula, /channels,
 * /examples, /faq, /about, /contact, /privacy, /terms.
 *
 * Enforces strictly one <h1> per page, zero skipped heading levels, no loading
 * skeletons, and clean native <details> drawers so 100% of copy stays in the DOM.
 */
function PublicSSRDocument({ pathname }: { pathname: string }) {
  const brand = SITE_CONFIG.brand.name;
  const legalName = SITE_CONFIG.legalName;

  // Pre-compute live sample piece & show roll-up on the server so zero-JS crawlers read real numbers
  const sampleCalc = calculateChannelPricing({
    materialsCost: 34,
    hoursSpent: 3.5,
    hourlyRate: 35,
    profitMode: 'percent',
    profitTarget: 35,
    marketplaceBuffer: 10,
    boothOverhead: 5,
    shippingSuppliesCost: 6,
    shippingFeePct: 12,
    bundleQuantity: 3,
    bundleDiscountPct: 10,
  });

  const samplePreset = CRAFT_SHOW_ROLLUP_PRESETS[0];
  const showRollup = PUBLIC_PROJECT_EXAMPLES.reduce(
    (acc, ex) => {
      const qty = samplePreset.quantities[ex.id] ?? 0;
      if (qty <= 0) return acc;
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
      acc.pieces += qty;
      acc.revenue += calc.craftFairPrice * qty;
      acc.baseCost += calc.baseCost * qty;
      acc.hours += ex.hoursSpent * qty;
      return acc;
    },
    { pieces: 0, revenue: 0, baseCost: 0, hours: 0 }
  );
  const showNetProfit = showRollup.revenue - showRollup.baseCost - samplePreset.boothFee;

  return (
    <div className="min-h-screen bg-[#F8F8F7] text-[#1C1917]">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-4 sm:px-6">
          <a href="/" className="font-display text-xl font-bold tracking-tight text-stone-900 whitespace-nowrap shrink-0">
            {brand}
          </a>
          <nav aria-label="Primary" className="hidden lg:flex items-center gap-6 text-sm font-medium text-stone-700">
            <a href="/pricing" className="hover:text-stone-900 whitespace-nowrap shrink-0">
              Pricing
            </a>
            <a href="/calculator" className="hover:text-stone-900 whitespace-nowrap shrink-0">
              Calculator
            </a>
            <a href="/channels" className="hover:text-stone-900 whitespace-nowrap shrink-0">
              Channels
            </a>
            <a href="/guides/woodworking-pricing-formula" className="hover:text-stone-900 whitespace-nowrap shrink-0">
              Guide
            </a>
            <a href="/faq" className="hover:text-stone-900 whitespace-nowrap shrink-0">
              FAQ
            </a>
            <a href="/auth" className="hover:text-stone-900 whitespace-nowrap shrink-0">
              Sign In
            </a>
          </nav>
          <a
            href="/auth"
            className="rounded-lg bg-amber-700 px-4 py-2 text-sm font-semibold text-white whitespace-nowrap shrink-0"
          >
            Start 7-Day Free Trial
          </a>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        {pathname === '/pricing' ? (
          <article className="space-y-12">
            <header className="max-w-3xl space-y-4">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-amber-800">
                Transparent Plans & No-Card Trial
              </p>
              <h1 className="text-4xl font-bold tracking-tight text-stone-900">
                Simple Pricing for Woodworkers — Start with a 7-Day Pro Trial
              </h1>
              <p className="text-base leading-relaxed text-stone-700">
                {legalName} lets woodworkers of all skill levels start with a {PLAN_LIMITS.trial.durationDays}-day
                Workshop Pro trial ({PLAN_LIMITS.trial.aiUsesCap} trial AI uses, no credit card required), then
                automatically return to the $0 Free Tier on Day 8 with every saved piece preserved, or upgrade to
                Workshop Pro for ${PLAN_LIMITS.pro.monthlyPriceUsd}/month or ${PLAN_LIMITS.pro.annualPriceUsd}/year.
              </p>
            </header>

            <section className="grid gap-6 md:grid-cols-2">
              <div className="rounded-2xl border border-stone-200 bg-white p-6 space-y-3">
                <h2 className="text-2xl font-bold text-stone-900">Free Tier — $0</h2>
                <p className="text-base text-stone-700">
                  Built for weekend builds and testing your numbers without a subscription.
                </p>
                <ul className="list-disc pl-5 space-y-1.5 text-sm text-stone-700">
                  <li>Up to {PLAN_LIMITS.free.maxActiveItems} active priced items</li>
                  <li>{PLAN_LIMITS.free.oneTimeAiUses} one-time AI photo & listing uses</li>
                  <li>Full 4-channel pricing math (Marketplace, Craft Fair, Shipped, Bundles)</li>
                  <li>Saved pieces stay safe even after a trial ends</li>
                </ul>
              </div>
              <div className="rounded-2xl border-2 border-amber-700 bg-white p-6 space-y-3">
                <h2 className="text-2xl font-bold text-stone-900">
                  Workshop Pro — ${PLAN_LIMITS.pro.monthlyPriceUsd}/mo or ${PLAN_LIMITS.pro.annualPriceUsd}/yr
                </h2>
                <p className="text-base text-stone-700">
                  Save ${PLAN_LIMITS.pro.annualSavingsUsd}/year with annual billing. Start with a{' '}
                  {PLAN_LIMITS.trial.durationDays}-day free trial — no credit card required.
                </p>
                <ul className="list-disc pl-5 space-y-1.5 text-sm text-stone-700">
                  <li>Unlimited active priced items and saved piece thumbnails</li>
                  <li>{PLAN_LIMITS.pro.monthlyAiUsesCap} monthly AI photo comp & listing uses (explicit monthly cap)</li>
                  <li>Seasonal collections, sold-item locks, and printable craft-show booth sheets</li>
                  <li>Full craft-show profit roll-up and private US price comp history</li>
                </ul>
              </div>
            </section>

            <section className="space-y-4">
              <h2 className="text-2xl font-bold text-stone-900">Pricing & Trial Questions</h2>
              <div className="divide-y divide-stone-200 rounded-2xl border border-stone-200 bg-white">
                {PRICING_FAQS.map((faq) => (
                  <details key={faq.question} open className="p-5">
                    <summary className="cursor-pointer font-semibold text-stone-900">{faq.question}</summary>
                    <p className="mt-2 text-base leading-relaxed text-stone-700">{faq.answer}</p>
                  </details>
                ))}
              </div>
            </section>
          </article>
        ) : pathname === '/calculator' ? (
          <article className="space-y-10">
            <header className="max-w-3xl space-y-4">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-amber-800">
                Free Woodworking Pricing Tool
              </p>
              <h1 className="text-4xl font-bold tracking-tight text-stone-900">
                Free 4-Channel Woodworking Pricing Calculator
              </h1>
              <p className="text-base leading-relaxed text-stone-700">
                {legalName} provides a free woodworking pricing calculator that converts lumber, finish, hardware,
                shop hours, and profit margin into tailored prices for Facebook Marketplace, Etsy, Amazon Handmade,
                personal sites, craft shows, and bundles.
              </p>
            </header>

            <section className="rounded-2xl border border-stone-200 bg-white p-6 space-y-4">
              <h2 className="text-2xl font-bold text-stone-900">
                Sample Calculation (Walnut Board: $34 Materials · 3.5 hrs @ $35/hr · 35% Profit)
              </h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 font-mono tabular-nums text-sm">
                <div className="rounded-xl border border-stone-200 p-4">
                  <p className="font-sans text-xs font-semibold text-stone-600">Facebook Marketplace</p>
                  <p className="mt-1 text-2xl font-bold text-stone-900">{formatCurrency(sampleCalc.marketplacePrice)}</p>
                </div>
                <div className="rounded-xl border border-stone-200 p-4">
                  <p className="font-sans text-xs font-semibold text-stone-600">Craft Fair / Home Show</p>
                  <p className="mt-1 text-2xl font-bold text-stone-900">{formatCurrency(sampleCalc.craftFairPrice)}</p>
                </div>
                <div className="rounded-xl border border-stone-200 p-4">
                  <p className="font-sans text-xs font-semibold text-stone-600">Etsy / Amazon / Shipped</p>
                  <p className="mt-1 text-2xl font-bold text-stone-900">{formatCurrency(sampleCalc.shippedPrice)}</p>
                </div>
                <div className="rounded-xl border border-stone-200 p-4">
                  <p className="font-sans text-xs font-semibold text-stone-600">3-Piece Bundle</p>
                  <p className="mt-1 text-2xl font-bold text-stone-900">{formatCurrency(sampleCalc.bundlePrice)}</p>
                </div>
              </div>
            </section>

            <section className="rounded-2xl border border-stone-200 bg-white p-6 space-y-3">
              <h2 className="text-2xl font-bold text-stone-900">
                Craft-Show Profit Roll-Up ({samplePreset.name})
              </h2>
              <p className="text-base text-stone-700">
                {showRollup.pieces} handcrafted pieces generate {formatCurrency(showRollup.revenue)} gross booth revenue
                against {formatCurrency(showRollup.baseCost)} in build cost and a {formatCurrency(samplePreset.boothFee)}{' '}
                booth fee for {formatCurrency(showNetProfit)} estimated net take-home profit.
              </p>
            </section>
          </article>
        ) : pathname === '/guides/woodworking-pricing-formula' ? (
          <article className="space-y-10">
            <header className="max-w-3xl space-y-4">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-amber-800">
                Woodworking Pricing Formula Guide
              </p>
              <h1 className="text-4xl font-bold tracking-tight text-stone-900">
                The Plain-English Woodworking Pricing Formula
              </h1>
              <p className="text-base leading-relaxed text-stone-700">
                {legalName} provides a step-by-step woodworking pricing formula that helps woodworkers of every skill
                level price handcrafted pieces from real materials, honest shop hours, desired profit, and
                selling-channel buffers across online marketplaces and craft shows.
              </p>
            </header>

            <section className="rounded-2xl border border-stone-200 bg-white p-6 space-y-4">
              <h2 className="text-xl font-bold text-stone-900">Core Cost + Profit Equation</h2>
              <p className="font-mono text-sm text-stone-800">
                Target Sale Price = Materials + (Shop Hours × Hourly Rate) + Desired Profit
              </p>
            </section>

            <section className="grid gap-6 md:grid-cols-2">
              {HOW_TO_STEPS.map((step, idx) => (
                <div key={step.name} className="rounded-2xl border border-stone-200 bg-white p-6">
                  <h2 className="text-lg font-semibold text-stone-900">
                    0{idx + 1}. {step.name}
                  </h2>
                  <p className="mt-2 text-base leading-relaxed text-stone-700">{step.text}</p>
                  <p className="mt-2 text-sm text-stone-600">Watch out: {step.watchOut}</p>
                </div>
              ))}
            </section>
          </article>
        ) : pathname === '/channels' ? (
          <article className="space-y-10">
            <header className="max-w-3xl space-y-4">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-amber-800">
                Online & In-Person Selling Channels
              </p>
              <h1 className="text-4xl font-bold tracking-tight text-stone-900">
                One Build, Four Channel-Ready Woodworking Prices
              </h1>
              <p className="text-base leading-relaxed text-stone-700">
                {legalName} adapts every handcrafted wood piece across Facebook Marketplace, Etsy, Amazon Handmade,
                personal sites, craft and home shows, and multi-piece bundles so booth fees, haggling, and platform
                commissions never eat your profit.
              </p>
            </header>

            <section className="grid gap-6 md:grid-cols-2">
              {CHANNEL_COMPARISON_DATA.map((ch) => (
                <div key={ch.key} className="rounded-2xl border border-stone-200 bg-white p-6 space-y-2">
                  <h2 className="text-xl font-semibold text-stone-900">{ch.name}</h2>
                  <p className="text-xs text-stone-600">{ch.subtitle}</p>
                  <p className="font-mono text-xs text-stone-800">{ch.formulaPlain}</p>
                  <p className="text-base text-stone-700">Best for: {ch.bestFor}</p>
                  <p className="text-sm text-stone-600">Hidden cost: {ch.hiddenCost}</p>
                  <p className="text-sm text-stone-800">Shop tip: {ch.pricingTip}</p>
                </div>
              ))}
            </section>
          </article>
        ) : pathname === '/examples' ? (
          <article className="space-y-10">
            <header className="max-w-3xl space-y-4">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-amber-800">
                Real US Woodshop Numbers
              </p>
              <h1 className="text-4xl font-bold tracking-tight text-stone-900">
                Woodworking Project Pricing Examples
              </h1>
              <p className="text-base leading-relaxed text-stone-700">
                {legalName} publishes transparent US cost, labor, and channel pricing breakdowns for walnut cutting
                boards, Western red cedar planters, splined coaster sets, and white oak benches so makers can benchmark
                their margins across online marketplaces and craft shows.
              </p>
            </header>

            <section className="grid gap-6 md:grid-cols-2">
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
                  <div key={ex.id} className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
                    <img src={ex.imageUrl} alt={ex.title} className="h-52 w-full object-cover" />
                    <div className="p-6 space-y-3">
                      <h2 className="text-xl font-semibold text-stone-900">{ex.title}</h2>
                      <p className="text-xs text-stone-600">
                        {ex.woodType} · {ex.dimensions}
                      </p>
                      <p className="text-base text-stone-700">{ex.summary}</p>
                      <p className="text-sm text-stone-600">{ex.regionalTip}</p>
                      <div className="grid grid-cols-2 gap-3 pt-2 text-sm font-mono tabular-nums">
                        <div>Marketplace: {formatCurrency(calc.marketplacePrice)}</div>
                        <div>Craft Fair: {formatCurrency(calc.craftFairPrice)}</div>
                        <div>Shipped: {formatCurrency(calc.shippedPrice)}</div>
                        <div>
                          {ex.bundleQuantity}-Pack Bundle: {formatCurrency(calc.bundlePrice)}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </section>
          </article>
        ) : pathname === '/faq' ? (
          <article className="space-y-10 max-w-4xl">
            <header className="space-y-4">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-amber-800">
                Frequently Asked Questions
              </p>
              <h1 className="text-4xl font-bold tracking-tight text-stone-900">
                Woodworking Pricing, Trial & Billing FAQs
              </h1>
              <p className="text-base leading-relaxed text-stone-700">
                Straight answers about how {legalName} handles woodworking shop math, AI photo comp estimates, the
                7-day no-card Pro trial, Free vs. Pro AI caps, and offline craft-show access.
              </p>
            </header>

            <section className="divide-y divide-stone-200 rounded-2xl border border-stone-200 bg-white">
              {PRICING_FAQS.map((faq) => (
                <details key={faq.question} open className="p-6">
                  <summary className="cursor-pointer font-semibold text-stone-900">{faq.question}</summary>
                  <p className="mt-2 text-base leading-relaxed text-stone-700">{faq.answer}</p>
                </details>
              ))}
            </section>
          </article>
        ) : pathname === '/about' ? (
          <article className="space-y-10 max-w-3xl">
            <header className="space-y-4">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-amber-800">
                About {legalName}
              </p>
              <h1 className="text-4xl font-bold tracking-tight text-stone-900">
                Built so woodworkers get paid fairly for every hour at the bench.
              </h1>
              <p className="text-base leading-relaxed text-stone-700">
                {legalName}, based in {SITE_CONFIG.contact.cityState}, builds a mobile-first woodworking pricing app and
                AI photo estimator for woodworkers of all skill levels selling on Facebook Marketplace, Etsy, Amazon
                Handmade, personal websites, and craft or home shows across the United States.
              </p>
            </header>

            <section className="rounded-2xl border border-stone-200 bg-white p-6 space-y-4">
              <h2 className="text-xl font-bold text-stone-900">Why We Built {brand}</h2>
              <p className="text-base leading-relaxed text-stone-700">
                Most woodworkers start by multiplying lumber receipts by three or guessing from random online listings.
                That shortcut breaks down the moment joinery gets detailed, booth fees climb, or marketplace fees and
                haggling cut into your margin. {brand} pairs AI photo comp checks with honest shop math and
                channel-specific roll-ups.
              </p>
            </section>

            <section className="rounded-2xl border border-stone-200 bg-white p-6 space-y-3">
              <h2 className="text-xl font-bold text-stone-900">No-Surprise Trial & Pricing</h2>
              <p className="text-base leading-relaxed text-stone-700">
                Every new workshop starts with a {PLAN_LIMITS.trial.durationDays}-day Pro free trial (
                {PLAN_LIMITS.trial.aiUsesCap} AI uses, no credit card required). On Day 8, accounts automatically return
                to the Free Tier (${PLAN_LIMITS.free.priceUsd}) with all saved pieces safe, or continue on Workshop Pro
                at ${PLAN_LIMITS.pro.monthlyPriceUsd}/month or ${PLAN_LIMITS.pro.annualPriceUsd}/year.
              </p>
            </section>
          </article>
        ) : pathname === '/contact' ? (
          <article className="space-y-10 max-w-3xl">
            <header className="space-y-4">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-amber-800">Workshop Support</p>
              <h1 className="text-4xl font-bold tracking-tight text-stone-900">Contact {brand} Support</h1>
              <p className="text-base leading-relaxed text-stone-700">
                Reach {legalName} in {SITE_CONFIG.contact.cityState} for woodworking pricing questions, PWA install
                help, trial or billing support, and feedback from your shop.
              </p>
            </header>

            <section className="rounded-2xl border border-stone-200 bg-white p-6 space-y-4">
              <h2 className="text-xl font-bold text-stone-900">Direct Contact Details</h2>
              <dl className="space-y-3 text-base text-stone-700">
                <div>
                  <dt className="text-xs font-semibold text-stone-600">
                    Legal Entity<span className="sr-only">: </span>
                  </dt>
                  <dd className="font-medium text-stone-900">{legalName}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold text-stone-600">
                    Email<span className="sr-only">: </span>
                  </dt>
                  <dd>
                    <a href={`mailto:${SITE_CONFIG.contact.email}`} className="font-medium text-amber-800 underline">
                      {SITE_CONFIG.contact.email}
                    </a>
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold text-stone-600">
                    Location<span className="sr-only">: </span>
                  </dt>
                  <dd>
                    {SITE_CONFIG.contact.cityState} {SITE_CONFIG.contact.postalCode}, {SITE_CONFIG.contact.countryCode}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold text-stone-600">
                    Support Hours<span className="sr-only">: </span>
                  </dt>
                  <dd>{SITE_CONFIG.contact.supportHours}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold text-stone-600">
                    Service Area<span className="sr-only">: </span>
                  </dt>
                  <dd>{SITE_CONFIG.contact.serviceArea}</dd>
                </div>
              </dl>
            </section>
          </article>
        ) : pathname === '/privacy' ? (
          <article className="space-y-8 max-w-3xl">
            <header className="space-y-4">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-amber-800">
                Legal & Data Protection
              </p>
              <h1 className="text-4xl font-bold tracking-tight text-stone-900">Privacy Policy</h1>
              <p className="text-base leading-relaxed text-stone-700">
                {legalName} ({SITE_CONFIG.contact.cityState}) protects your private woodshop data—including saved piece
                pricing sheets, photos, local comps, and shop rates—using strict per-user account isolation.
              </p>
            </header>

            <section className="rounded-2xl border border-stone-200 bg-white p-6 space-y-5 text-base leading-relaxed text-stone-700">
              <div>
                <h2 className="text-lg font-bold text-stone-900">1. Information You Save</h2>
                <p className="mt-2">
                  When you create a {brand} account, we store your email address, display name, shop defaults, saved
                  pieces, price comps, and craft-fair event notes privately under your authenticated user ID.
                </p>
              </div>
              <div>
                <h2 className="text-lg font-bold text-stone-900">2. Piece Photos & AI Estimation</h2>
                <p className="mt-2">
                  Piece thumbnails are cached locally on your device for instant offline access and synced privately.
                  When you run Analyze Photo, the compressed photo is sent securely through our server to generate comp
                  ranges and listing copy and is never sold to third parties.
                </p>
              </div>
              <div>
                <h2 className="text-lg font-bold text-stone-900">3. Lifecycle Emails & Data Deletion</h2>
                <p className="mt-2">
                  We send transactional onboarding and trial-status emails from {SITE_CONFIG.contact.email}. You can
                  delete any saved piece or request full account deletion anytime by emailing{' '}
                  <a href={`mailto:${SITE_CONFIG.contact.email}`} className="text-amber-800 underline">
                    {SITE_CONFIG.contact.email}
                  </a>
                  .
                </p>
              </div>
            </section>
          </article>
        ) : pathname === '/terms' ? (
          <article className="space-y-8 max-w-3xl">
            <header className="space-y-4">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-amber-800">Legal Terms</p>
              <h1 className="text-4xl font-bold tracking-tight text-stone-900">Terms of Service</h1>
              <p className="text-base leading-relaxed text-stone-700">
                These Terms of Service govern your use of {brand}, operated by {legalName} in{' '}
                {SITE_CONFIG.contact.cityState}, including our public woodworking pricing calculators, AI Photo
                Estimator, and private workshop accounts.
              </p>
            </header>

            <section className="rounded-2xl border border-stone-200 bg-white p-6 space-y-5 text-base leading-relaxed text-stone-700">
              <div>
                <h2 className="text-lg font-bold text-stone-900">1. 7-Day No-Card Trial & Plans</h2>
                <p className="mt-2">
                  New accounts start with a {PLAN_LIMITS.trial.durationDays}-day Pro free trial (
                  {PLAN_LIMITS.trial.aiUsesCap} trial AI uses, no credit card required). On Day 8, accounts
                  automatically return to the $0 Free Tier ({PLAN_LIMITS.free.maxActiveItems} active items,{' '}
                  {PLAN_LIMITS.free.oneTimeAiUses} one-time AI uses) with all saved pieces preserved. Workshop Pro is $
                  {PLAN_LIMITS.pro.monthlyPriceUsd}/month or ${PLAN_LIMITS.pro.annualPriceUsd}/year with{' '}
                  {PLAN_LIMITS.pro.monthlyAiUsesCap} monthly AI uses and can be canceled anytime.
                </p>
              </div>
              <div>
                <h2 className="text-lg font-bold text-stone-900">2. Pricing Guidance & Maker Responsibility</h2>
                <p className="mt-2">
                  {brand} provides shop math formulas and AI comparable price ranges as practical decision aids. Because
                  lumber costs, finish quality, local demand, and taxes vary across US states, you remain responsible for
                  your final retail prices, sales tax compliance, and marketplace listings.
                </p>
              </div>
              <div>
                <h2 className="text-lg font-bold text-stone-900">3. Ownership of Your Work</h2>
                <p className="mt-2">
                  You retain full ownership of all woodworking photographs, pricing sheets, and listing descriptions you
                  create or save in {brand}. Questions can be sent to{' '}
                  <a href={`mailto:${SITE_CONFIG.contact.email}`} className="text-amber-800 underline">
                    {SITE_CONFIG.contact.email}
                  </a>
                  .
                </p>
              </div>
            </section>
          </article>
        ) : (
          <div className="space-y-16">
            {/* Answer-First Editorial Hero */}
            <section className="grid gap-10 lg:grid-cols-12 lg:items-center">
              <div className="space-y-5 lg:col-span-6">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-amber-800">
                  Woodworking Pricing & AI Estimator · 7-Day Free Trial
                </p>
                <h1 className="text-4xl font-bold tracking-tight text-stone-900 sm:text-5xl">
                  Price every woodworking build for real shop profit.
                </h1>
                <p className="text-base leading-relaxed text-stone-700">
                  {legalName} is a woodworking pricing app and AI photo estimator built for woodworkers of all skill
                  levels who sell on Facebook Marketplace, Etsy, Amazon Handmade, their own site, and craft or home
                  shows across the United States.
                </p>
                <div className="flex flex-wrap gap-3">
                  <a
                    href="/auth"
                    className="rounded-xl bg-amber-700 px-5 py-3 text-sm font-semibold text-white"
                  >
                    Start 7-Day Free Trial
                  </a>
                  <a
                    href="/calculator"
                    className="rounded-xl border border-stone-300 bg-white px-5 py-3 text-sm font-semibold text-stone-800"
                  >
                    Try Free Calculator
                  </a>
                </div>
                <p className="text-sm text-stone-600">
                  No credit card required · Keep every saved piece on Day 8 · Works offline at craft shows
                </p>
              </div>
              <div className="lg:col-span-6">
                <img
                  src={SITE_CONFIG.assets.heroWorkshop}
                  alt="Handcrafted walnut end-grain cutting board and hand plane on a woodworking bench"
                  className="w-full rounded-2xl border border-stone-200 object-cover aspect-video"
                />
              </div>
            </section>

            {/* 3-Column Comparison Section */}
            <section className="space-y-5">
              <div className="max-w-3xl space-y-2">
                <h2 className="text-2xl font-bold text-stone-900">
                  General AI & DIY Spreadsheets vs. {brand}
                </h2>
                <p className="text-base text-stone-700">
                  Why makers move from guesswork and generic chat prompts to dedicated workshop pricing math.
                </p>
              </div>
              <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
                <table className="w-full border-collapse text-left text-sm">
                  <thead className="border-b border-stone-200 bg-stone-50 text-xs uppercase tracking-wide text-stone-600">
                    <tr>
                      <th className="px-5 py-3.5 font-semibold">What Woodworkers Need</th>
                      <th className="px-5 py-3.5 font-semibold">General AI / Manual Way</th>
                      <th className="px-5 py-3.5 font-semibold text-amber-900">{brand}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200">
                    {COMPARISON_ROWS.map((row) => (
                      <tr key={row.need}>
                        <td className="px-5 py-4 font-semibold text-stone-900">{row.need}</td>
                        <td className="px-5 py-4 text-stone-600">{row.manualWay}</td>
                        <td className="px-5 py-4 font-medium text-stone-900">{row.benchTagWay}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Server-Rendered Craft-Show Profit Roll-Up Summary */}
            <section className="rounded-2xl border border-stone-200 bg-white p-6 space-y-3">
              <h2 className="text-2xl font-bold text-stone-900">
                Craft-Show & Batch Profit Roll-Up ({samplePreset.name})
              </h2>
              <p className="text-base text-stone-700">
                Roll up your full table inventory, build costs, and booth fee before show day: {showRollup.pieces} pieces
                generate {formatCurrency(showRollup.revenue)} gross revenue against {formatCurrency(showRollup.baseCost)}{' '}
                in shop cost and a {formatCurrency(samplePreset.boothFee)} booth fee for{' '}
                {formatCurrency(showNetProfit)} estimated net take-home profit.
              </p>
            </section>

            {/* Transparent Free vs Pro Pricing Summary */}
            <section className="space-y-5">
              <h2 className="text-2xl font-bold text-stone-900">Simple Plans — Free Tier & Workshop Pro</h2>
              <div className="grid gap-6 md:grid-cols-2">
                <div className="rounded-2xl border border-stone-200 bg-white p-6 space-y-2">
                  <h3 className="text-xl font-bold text-stone-900">Free Tier — $0</h3>
                  <p className="text-base text-stone-700">{PLAN_LIMITS.free.summary}</p>
                </div>
                <div className="rounded-2xl border border-amber-700 bg-white p-6 space-y-2">
                  <h3 className="text-xl font-bold text-stone-900">
                    Workshop Pro — ${PLAN_LIMITS.pro.monthlyPriceUsd}/mo or ${PLAN_LIMITS.pro.annualPriceUsd}/yr
                  </h3>
                  <p className="text-base text-stone-700">
                    Starts with a {PLAN_LIMITS.trial.durationDays}-day no-card Pro trial ({PLAN_LIMITS.trial.aiUsesCap}{' '}
                    AI uses). {PLAN_LIMITS.pro.summary}
                  </p>
                </div>
              </div>
            </section>

            {/* SEO-Safe Native <details> Roll-Ups for Lower Deep-Dive Sections */}
            <section className="space-y-4">
              <h2 className="text-2xl font-bold text-stone-900">Explore Tools, Playbooks, Examples & FAQs</h2>

              <details className="rounded-2xl border border-stone-200 bg-white p-6">
                <summary className="cursor-pointer font-semibold text-stone-900">
                  Workshop Pricing Tools & Features ({TOOL_CAPABILITIES.length} Core Tools)
                </summary>
                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  {TOOL_CAPABILITIES.map((tool) => (
                    <div key={tool.id} className="rounded-xl border border-stone-200 p-4">
                      <h3 className="font-semibold text-stone-900">{tool.name}</h3>
                      <p className="mt-1 text-sm text-stone-700">{tool.details}</p>
                    </div>
                  ))}
                </div>
              </details>

              <details className="rounded-2xl border border-stone-200 bg-white p-6">
                <summary className="cursor-pointer font-semibold text-stone-900">
                  Pricing Playbooks & Nationwide US Regional Guides ({US_REGIONAL_FACTORS.length} Regions)
                </summary>
                <div className="mt-4 space-y-4">
                  {US_REGIONAL_FACTORS.map((r) => (
                    <div key={r.id} className="rounded-xl border border-stone-200 p-4 space-y-1.5">
                      <h3 className="font-semibold text-stone-900">
                        {r.region} — Peak: {r.seasonPeak} · Typical Booth: {r.typicalBoothFee}
                      </h3>
                      <p className="text-sm text-stone-700">{r.lumberNote}</p>
                      <p className="text-sm text-stone-700">{r.marketNote}</p>
                      <p className="text-xs text-stone-600">
                        {r.localFaqQ} {r.localFaqA}
                      </p>
                    </div>
                  ))}
                </div>
              </details>

              <details className="rounded-2xl border border-stone-200 bg-white p-6">
                <summary className="cursor-pointer font-semibold text-stone-900">
                  Real US Woodworking Project Benchmarks ({PUBLIC_PROJECT_EXAMPLES.length} Projects)
                </summary>
                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  {PUBLIC_PROJECT_EXAMPLES.map((ex) => (
                    <div key={ex.id} className="rounded-xl border border-stone-200 p-4">
                      <h3 className="font-semibold text-stone-900">{ex.title}</h3>
                      <p className="mt-1 text-sm text-stone-700">{ex.summary}</p>
                    </div>
                  ))}
                </div>
              </details>

              <details className="rounded-2xl border border-stone-200 bg-white p-6">
                <summary className="cursor-pointer font-semibold text-stone-900">
                  Frequently Asked Questions ({PRICING_FAQS.length} Answers)
                </summary>
                <div className="mt-4 space-y-4">
                  {PRICING_FAQS.map((faq) => (
                    <div key={faq.question} className="border-t border-stone-100 pt-3 first:border-t-0 first:pt-0">
                      <h3 className="font-semibold text-stone-900">{faq.question}</h3>
                      <p className="mt-1 text-sm leading-relaxed text-stone-700">{faq.answer}</p>
                    </div>
                  ))}
                </div>
              </details>
            </section>
          </div>
        )}
      </main>

      <footer className="mt-16 border-t border-stone-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-6 px-4 py-10 sm:flex-row sm:items-center sm:px-6">
          <div className="space-y-1">
            <p className="font-display text-lg font-bold text-stone-900">{legalName}</p>
            <p className="text-xs text-stone-600">
              {SITE_CONFIG.brand.tagline} · {SITE_CONFIG.contact.cityState} · {SITE_CONFIG.contact.serviceArea}
            </p>
            <p className="text-xs text-stone-600">
              <span>
                Email<span className="sr-only">: </span>{' '}
              </span>
              <a href={`mailto:${SITE_CONFIG.contact.email}`} className="font-medium text-amber-800 underline">
                {SITE_CONFIG.contact.email}
              </a>
            </p>
          </div>
          <nav aria-label="Footer" className="flex flex-wrap items-center gap-5 text-xs font-medium text-stone-700">
            <a href="/pricing" className="hover:text-stone-900">
              Pricing
            </a>
            <a href="/calculator" className="hover:text-stone-900">
              Calculator
            </a>
            <a href="/guides/woodworking-pricing-formula" className="hover:text-stone-900">
              Pricing Guide
            </a>
            <a href="/channels" className="hover:text-stone-900">
              Channels
            </a>
            <a href="/examples" className="hover:text-stone-900">
              Examples
            </a>
            <a href="/faq" className="hover:text-stone-900">
              FAQ
            </a>
            <a href="/about" className="hover:text-stone-900">
              About
            </a>
            <a href="/contact" className="hover:text-stone-900">
              Contact
            </a>
            <a href="/privacy" className="hover:text-stone-900">
              Privacy
            </a>
            <a href="/terms" className="hover:text-stone-900">
              Terms
            </a>
          </nav>
        </div>
      </footer>
    </div>
  );
}

export function renderPublicRouteHtml(pathname: string): string {
  const isPublic = (PUBLIC_INDEXABLE_PATHS as readonly string[]).includes(pathname);
  if (!isPublic) {
    return '';
  }
  return renderToString(React.createElement(PublicSSRDocument, { pathname }));
}
