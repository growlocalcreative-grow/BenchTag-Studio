import React, { useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { SITE_CONFIG } from '../config/app-config';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`inline-flex items-center justify-center gap-2 rounded-lg border border-stone-300 bg-white font-medium text-stone-800 transition-colors hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-amber-700 whitespace-nowrap shrink-0 ${
          compact ? 'min-h-[40px] px-3 py-1.5 text-xs' : 'min-h-[44px] px-4 py-2 text-sm'
        }`}
      >
        {isIOS ? <Smartphone className="h-4 w-4 text-amber-700" /> : <Download className="h-4 w-4 text-amber-700" />}
        <span>{isInstallable ? 'Install App' : isIOS ? 'Add to Home Screen' : 'Install PWA'}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 id="pwa-install-title" className="text-lg font-bold text-stone-900">
                  Install {SITE_CONFIG.brand.name} on Your Device
                </h3>
                <p className="mt-1 text-sm text-stone-600">
                  Keep your pricing calculator and saved pieces handy right in the woodshop or at weekend craft shows.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-stone-500 hover:bg-stone-100 hover:text-stone-900"
                aria-label="Close install instructions"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {isIOS ? (
              <ol className="mt-4 space-y-2.5 text-sm text-stone-700">
                <li>
                  <strong>1.</strong> Open this page in <strong>Safari</strong> on your iPhone or iPad.
                </li>
                <li>
                  <strong>2.</strong> Tap the <strong>Share</strong> icon in the bottom toolbar.
                </li>
                <li>
                  <strong>3.</strong> Scroll down and choose <strong>Add to Home Screen</strong>.
                </li>
              </ol>
            ) : (
              <ol className="mt-4 space-y-2.5 text-sm text-stone-700">
                <li>
                  <strong>1.</strong> Open your browser menu (Chrome, Edge, or Android browser).
                </li>
                <li>
                  <strong>2.</strong> Select <strong>Install {SITE_CONFIG.brand.name}</strong> or{' '}
                  <strong>Add to Home screen</strong>.
                </li>
                <li>
                  <strong>3.</strong> Launch directly from your home screen with offline pricing access.
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full min-h-[44px] rounded-lg bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-stone-800"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 left-4 z-50 flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-medium text-amber-950 shadow-md lg:bottom-4"
    >
      <WifiOff className="h-4 w-4 text-amber-700 shrink-0" />
      <span>Offline Mode — Pricing calculator works; cloud sync resumes when reconnected.</span>
    </div>
  );
};
