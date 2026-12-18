import React, { useState } from 'react';
import { ArrowRight, Camera, Check, Settings, Tag, X } from 'lucide-react';
import { PLAN_LIMITS, SITE_CONFIG } from '../config/app-config';
import type { AppRoute } from '../types/models';
import { BrandFlourish } from './BrandFlourish';

export const ONBOARDING_STORAGE_KEY = 'benchtag_onboarding_done_v1';

interface OnboardingWalkthroughProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (route: AppRoute) => void;
}

const STEPS = [
  {
    step: 'Step 1 of 3',
    title: 'Set your shop rate and buffers once',
    description:
      'Enter your hourly shop wage, target profit, and default Marketplace / Craft Fair buffers in Shop Settings. Every new piece starts with your real numbers automatically.',
    actionLabel: 'Open Shop Settings',
    targetRoute: '/settings' as AppRoute,
    icon: Settings,
  },
  {
    step: 'Step 2 of 3',
    title: 'Snap a photo for US comps & listing copy',
    description: `Upload a workbench photo in the AI Photo Estimator to inspect typical US selling ranges and get a copy-ready listing. Your ${PLAN_LIMITS.trial.durationDays}-day Pro trial includes ${PLAN_LIMITS.trial.aiUsesCap} AI uses with no credit card required.`,
    actionLabel: 'Try AI Photo Estimator',
    targetRoute: '/estimator' as AppRoute,
    icon: Camera,
  },
  {
    step: 'Step 3 of 3',
    title: 'Pin channels, organize seasons & print booth sheets',
    description:
      'Check the channels you actually sell on (Facebook Marketplace, Craft Fairs, Etsy / Amazon Handmade / your site, or Bundles), organize pieces by season, and print clean booth sheets anytime.',
    actionLabel: 'View Saved Pieces',
    targetRoute: '/items' as AppRoute,
    icon: Tag,
  },
];

export const OnboardingWalkthrough: React.FC<OnboardingWalkthroughProps> = ({
  open,
  onClose,
  onNavigate,
}) => {
  const [idx, setIdx] = useState(0);

  if (!open) return null;

  const current = STEPS[idx];
  const Icon = current.icon;

  const markDoneAndClose = () => {
    try {
      localStorage.setItem(ONBOARDING_STORAGE_KEY, 'done');
    } catch {
      // Ignore storage error
    }
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-stone-950/60 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-lg rounded-2xl border border-stone-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-amber-800">
              Welcome to {SITE_CONFIG.brand.name} · {current.step}
            </p>
            <BrandFlourish className="mt-2" />
          </div>
          <button
            type="button"
            onClick={markDoneAndClose}
            aria-label="Skip walkthrough"
            className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg text-stone-500 hover:bg-stone-100 hover:text-stone-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 flex items-start gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-amber-200 bg-amber-50 text-amber-800">
            <Icon className="h-5 w-5" />
          </div>
          <div>
            <h2 id="onboarding-title" className="text-xl font-bold text-stone-900">
              {current.title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-stone-700">{current.description}</p>
          </div>
        </div>

        {/* Step Progress Indicators */}
        <div className="mt-6 flex items-center gap-2">
          {STEPS.map((s, i) => (
            <button
              key={s.step}
              type="button"
              onClick={() => setIdx(i)}
              aria-label={`Go to ${s.step}`}
              className={`h-2 flex-1 rounded-full transition-colors ${
                i <= idx ? 'bg-amber-700' : 'bg-stone-200'
              }`}
            />
          ))}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 pt-4">
          <button
            type="button"
            onClick={() => {
              markDoneAndClose();
              onNavigate(current.targetRoute);
            }}
            className="text-xs font-semibold text-amber-800 hover:underline"
          >
            {current.actionLabel}
          </button>

          <div className="flex items-center gap-2">
            {idx > 0 && (
              <button
                type="button"
                onClick={() => setIdx((n) => n - 1)}
                className="min-h-[40px] rounded-lg border border-stone-300 bg-white px-3.5 text-xs font-semibold text-stone-800 hover:bg-stone-50"
              >
                Back
              </button>
            )}
            {idx < STEPS.length - 1 ? (
              <button
                type="button"
                onClick={() => setIdx((n) => n + 1)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-stone-900 px-4 text-xs font-semibold text-white hover:bg-stone-800"
              >
                Next
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={markDoneAndClose}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-amber-700 px-4 text-xs font-semibold text-white hover:bg-amber-800"
              >
                <Check className="h-3.5 w-3.5" />
                Start Pricing
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
