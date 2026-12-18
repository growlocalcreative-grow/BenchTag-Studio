import React, { useState } from 'react';
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Scale,
  Settings,
  ShieldCheck,
  Sparkles,
  Tag,
} from 'lucide-react';
import { SITE_CONFIG } from '../config/app-config';
import { useAuth } from '../context/AuthContext';
import type { AppRoute, WorkspaceRoute } from '../types/models';
import { PWAInstallButton } from './PWAControls';

interface WorkspaceShellProps {
  activeRoute: WorkspaceRoute;
  onNavigate: (route: AppRoute) => void;
  children: React.ReactNode;
}

const BASE_NAV_ITEMS: Array<{
  route: WorkspaceRoute;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { route: '/dashboard', label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard },
  { route: '/estimator', label: 'AI Photo Estimator', shortLabel: 'Estimator', icon: Camera },
  { route: '/items', label: 'Saved Pieces', shortLabel: 'Pieces', icon: FolderKanban },
  { route: '/comps', label: 'Comps & Shows', shortLabel: 'Comps', icon: Scale },
  { route: '/settings', label: 'Shop Settings', shortLabel: 'Settings', icon: Settings },
];

export const WorkspaceShell: React.FC<WorkspaceShellProps> = ({
  activeRoute,
  onNavigate,
  children,
}) => {
  const {
    user,
    profile,
    plan,
    isAdmin,
    adminPreviewTier,
    setAdminPreviewTier,
    signOutUser,
    syncError,
    clearSyncError,
  } = useAuth();
  const [collapsed, setCollapsed] = useState(false);

  const navItems = isAdmin
    ? [
        ...BASE_NAV_ITEMS,
        { route: '/admin' as WorkspaceRoute, label: 'Admin Portal', shortLabel: 'Admin', icon: ShieldCheck },
      ]
    : BASE_NAV_ITEMS;

  const currentNav = navItems.find((n) => n.route === activeRoute) ?? navItems[0];

  return (
    <div className="flex min-h-screen bg-paper text-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-xl focus:bg-walnut focus:px-4 focus:py-3 focus:text-sm focus:font-semibold focus:text-paper"
      >
        Skip to content
      </a>

      {/* Desktop Collapsible Left Rail */}
      <aside
        className={`no-print hidden lg:sticky lg:top-0 lg:h-screen lg:flex lg:flex-col lg:shrink-0 border-r border-line bg-paper-raised transition-all duration-150 ${
          collapsed ? 'w-[76px]' : 'w-[248px]'
        }`}
      >
        <div
          className={`flex items-center border-b border-line ${
            collapsed ? 'flex-col justify-center gap-1 py-2.5' : 'h-16 justify-between px-4'
          }`}
        >
          <button
            type="button"
            onClick={() => onNavigate('/dashboard')}
            aria-label={collapsed ? SITE_CONFIG.brand.name : undefined}
            className="flex items-center gap-2.5 whitespace-nowrap rounded-lg"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-walnut">
              <Tag className="h-4 w-4 text-glow" aria-hidden="true" />
            </span>
            {!collapsed && (
              <span className="font-display text-lg font-bold tracking-tight text-ink">
                {SITE_CONFIG.brand.name}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="flex min-h-11 min-w-11 items-center justify-center rounded-lg text-ink-soft hover:bg-paper hover:text-ink"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>

        <nav className="flex-1 space-y-1 p-3" aria-label="Workshop navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeRoute === item.route;
            return (
              <button
                key={item.route}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => onNavigate(item.route)}
                title={collapsed ? item.label : undefined}
                className={`flex w-full min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-walnut text-paper'
                    : 'text-ink-soft hover:bg-paper hover:text-ink'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${active ? 'text-glow' : 'text-ink-soft'}`}
                />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-line p-3 space-y-2">
          {!collapsed && (
            <div className="rounded-xl border border-line bg-paper px-3 py-2.5">
              <p className="truncate text-xs font-bold text-ink">{plan.statusHeadline}</p>
              <p className="mt-0.5 text-xs text-ink-soft">{plan.aiQuotaLabel}</p>
              {plan.effectiveTier !== 'pro' && (
                <button
                  type="button"
                  onClick={() => onNavigate('/settings')}
                  className="mt-1.5 text-xs font-semibold text-accent-ink hover:underline"
                >
                  View Pro plans
                </button>
              )}
            </div>
          )}
          {!collapsed && (
            <div className="px-2 py-1">
              <p className="truncate text-xs font-semibold text-ink">
                {profile?.shopName || 'My Woodshop'}
              </p>
              <p className="truncate text-xs text-ink-soft">{user?.email}</p>
            </div>
          )}
          <button
            type="button"
            onClick={() => onNavigate('/')}
            title={collapsed ? 'Public Guides' : undefined}
            className="flex w-full min-h-11 min-w-11 items-center gap-3 rounded-lg px-3 text-xs font-medium text-ink-soft hover:bg-paper hover:text-ink"
          >
            <ExternalLink className="h-4 w-4 shrink-0 text-ink-soft" aria-hidden="true" />
            {!collapsed && <span>Public Pricing Guides</span>}
          </button>
          <button
            type="button"
            onClick={() => void signOutUser()}
            title={collapsed ? 'Sign Out' : undefined}
            className="flex w-full min-h-11 min-w-11 items-center gap-3 rounded-lg px-3 text-xs font-medium text-ink-soft hover:bg-red-50 hover:text-red-800"
          >
            <LogOut className="h-4 w-4 shrink-0 text-ink-soft" aria-hidden="true" />
            {!collapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Compact Top Bar */}
        <header className="no-print sticky top-0 z-20 flex h-13 items-center justify-between gap-4 border-b border-line bg-paper-raised/95 px-4 backdrop-blur-sm sm:h-16 sm:px-6">
          <div className="flex min-w-0 items-center gap-2 text-sm">
            <span className="font-display font-bold text-ink lg:hidden whitespace-nowrap">
              {SITE_CONFIG.brand.shortName}
            </span>
            <span className="text-ink-soft/60 lg:hidden" aria-hidden="true">/</span>
            <span className="truncate font-semibold text-ink">{currentNav.label}</span>
            {profile?.regionLabel && (
              <span className="hidden md:inline text-xs text-ink-soft">
                · {profile.regionLabel}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="hidden sm:block">
              <PWAInstallButton compact />
            </div>
            {activeRoute !== '/estimator' && (
              <button
                type="button"
                onClick={() => onNavigate('/estimator')}
                className="btn-primary whitespace-nowrap shrink-0"
              >
                <Camera className="h-4 w-4" aria-hidden="true" />
                New Estimate
              </button>
            )}
          </div>
        </header>

        {/* Admin Local Tier Preview Strip */}
        {isAdmin && adminPreviewTier && (
          <div className="no-print mx-4 mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-walnut-soft bg-walnut px-4 py-2.5 text-xs text-paper sm:mx-6">
            <span>
              <strong>Admin Preview Mode:</strong> Simulating <em>{plan.statusHeadline}</em> (no database records changed).
            </span>
            <button
              type="button"
              onClick={() => setAdminPreviewTier(null)}
              className="font-semibold text-glow underline"
            >
              Exit Preview
            </button>
          </div>
        )}

        {/* Friendly Day-8 Return-to-Free Notice (Non-Pushy) */}
        {plan.isTrialExpired && plan.effectiveTier === 'free' && (
          <div className="no-print mx-4 mt-4 flex flex-wrap items-center justify-between gap-3 rounded-card border border-line bg-paper-raised px-4 py-3 text-xs text-ink-soft sm:mx-6">
            <div className="flex items-start gap-2.5">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
              <div>
                <p className="font-bold text-ink">
                  Welcome back to the Free Tier — all of your saved pieces are completely safe.
                </p>
                <p className="mt-0.5 text-ink-soft">
                  Your 7-day Pro trial wrapped up with zero charges. Upgrade anytime for unlimited active pieces and 60 monthly AI uses.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/settings')}
              className="btn-dark shrink-0 text-xs"
            >
              See Pro Options
            </button>
          </div>
        )}

        {syncError && (
          <div
            role="alert"
            className="no-print mx-4 mt-4 flex items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950 sm:mx-6"
          >
            <span>{syncError}</span>
            <button
              type="button"
              onClick={clearSyncError}
              className="inline-flex min-h-11 min-w-11 items-center justify-center font-semibold underline shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-28 sm:px-6 sm:pt-8 sm:pb-28 lg:pb-14 outline-none"
        >
          {children}
        </main>
      </div>

      {/* Mobile Thumb-Zone Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="no-print fixed bottom-0 left-0 right-0 z-30 border-t border-line bg-paper-raised/95 backdrop-blur-md pb-safe lg:hidden"
      >
        <div
          className={`grid h-14 items-center ${isAdmin ? 'grid-cols-6' : 'grid-cols-5'}`}
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeRoute === item.route;
            return (
              <button
                key={item.route}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => onNavigate(item.route)}
                className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 text-xs transition-colors ${
                  active ? 'font-bold text-accent-ink' : 'font-medium text-ink-soft hover:text-ink'
                }`}
              >
                <span
                  className={`flex h-7 w-12 items-center justify-center rounded-full transition-colors ${
                    active ? 'bg-glow/40' : 'bg-transparent'
                  }`}
                  aria-hidden="true"
                >
                  <Icon className={`h-5 w-5 ${active ? 'text-accent-ink' : 'text-ink-soft'}`} />
                </span>
                <span className="truncate">{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
