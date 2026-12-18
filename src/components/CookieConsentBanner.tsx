import React, { useEffect, useState } from 'react';
import { Cookie, Settings2 } from 'lucide-react';
import type { AppRoute } from '../types/models';

const COOKIE_STORAGE_KEY = 'benchtag_cookie_prefs_v1';

interface CookiePrefs {
  essential: true;
  preferences: boolean;
  savedAt: string;
}

interface CookieConsentBannerProps {
  onNavigate?: (route: AppRoute) => void;
}

export const CookieConsentBanner: React.FC<CookieConsentBannerProps> = ({ onNavigate }) => {
  const [visible, setVisible] = useState(false);
  const [managing, setManaging] = useState(false);
  const [allowPreferences, setAllowPreferences] = useState(true);

  useEffect(() => {
    try {
      const existing = localStorage.getItem(COOKIE_STORAGE_KEY);
      if (!existing) {
        setVisible(true);
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const savePrefs = (preferences: boolean) => {
    const payload: CookiePrefs = {
      essential: true,
      preferences,
      savedAt: new Date().toISOString(),
    };
    try {
      localStorage.setItem(COOKIE_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage access errors
    }
    setVisible(false);
    setManaging(false);
  };

  if (!visible) return null;

  return (
    <aside
      aria-label="Cookie preferences"
      className="no-print fixed bottom-4 left-4 right-4 z-40 mx-auto max-w-2xl rounded-2xl border border-stone-200 bg-white p-4 shadow-lg sm:bottom-5 sm:p-5"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <Cookie className="mt-0.5 h-5 w-5 shrink-0 text-amber-800" />
          <div className="space-y-1 text-xs leading-relaxed text-stone-700">
            <p className="text-sm font-bold text-stone-900">Cookie & Storage Preferences</p>
            <p>
              BenchTag Studio uses essential sign-in and offline cache storage to run your woodshop
              workspace, plus optional preference cookies to remember your display settings. We
              never sell maker data.{' '}
              {onNavigate ? (
                <button
                  type="button"
                  onClick={() => onNavigate('/privacy')}
                  className="font-semibold text-amber-800 underline"
                >
                  Privacy Policy
                </button>
              ) : (
                <a href="/privacy" className="font-semibold text-amber-800 underline">
                  Privacy Policy
                </a>
              )}
            </p>
          </div>
        </div>
      </div>

      {managing && (
        <div className="mt-3 space-y-2 rounded-xl border border-stone-200 bg-stone-50 p-3 text-xs">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="font-semibold text-stone-900">Essential Workspace Storage</p>
              <p className="text-stone-600">Required for authentication, saved piece thumbnails, and offline PWA mode.</p>
            </div>
            <span className="font-mono text-xs font-semibold text-stone-700">Always On</span>
          </div>
          <label className="flex cursor-pointer items-center justify-between gap-2 border-t border-stone-200 pt-2">
            <div>
              <p className="font-semibold text-stone-900">UI & Calculator Preferences</p>
              <p className="text-stone-600">Remembers your preferred billing toggle and onboarding state.</p>
            </div>
            <input
              type="checkbox"
              checked={allowPreferences}
              onChange={(e) => setAllowPreferences(e.target.checked)}
              className="h-4 w-4 accent-amber-700"
            />
          </label>
        </div>
      )}

      <div className="mt-3.5 flex flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          onClick={() => setManaging((v) => !v)}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 text-xs font-semibold text-stone-700 hover:bg-stone-50"
        >
          <Settings2 className="h-3.5 w-3.5" />
          {managing ? 'Hide Options' : 'Preferences'}
        </button>
        <button
          type="button"
          onClick={() => savePrefs(false)}
          className="min-h-[36px] rounded-lg border border-stone-300 bg-white px-3.5 text-xs font-semibold text-stone-800 hover:bg-stone-50"
        >
          Essential Only
        </button>
        <button
          type="button"
          onClick={() => savePrefs(managing ? allowPreferences : true)}
          className="min-h-[36px] rounded-lg bg-stone-900 px-4 text-xs font-semibold text-white hover:bg-stone-800"
        >
          {managing ? 'Save Choices' : 'Accept All'}
        </button>
      </div>
    </aside>
  );
};
