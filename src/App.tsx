import React, { useCallback, useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AuthGate } from './components/AuthGate';
import { CookieConsentBanner } from './components/CookieConsentBanner';
import { ErrorBoundary } from './components/ErrorBoundary';
import {
  ONBOARDING_STORAGE_KEY,
  OnboardingWalkthrough,
} from './components/OnboardingWalkthrough';
import { OfflineIndicator } from './components/PWAControls';
import { PublicSite } from './components/PublicSite';
import { WorkspaceShell } from './components/WorkspaceShell';
import type { ProjectExample } from './data/publicContent';
import { getRouteSEO } from './ssr/seoMeta';
import type { AppRoute, PublicRoute, WoodItem, WorkspaceRoute } from './types/models';
import { AdminPortalView } from './views/AdminPortalView';
import { CompsAndShowsView } from './views/CompsAndShowsView';
import { DashboardView } from './views/DashboardView';
import { EstimatorView } from './views/EstimatorView';
import { SavedItemsView } from './views/SavedItemsView';
import { SettingsView } from './views/SettingsView';

const WORKSPACE_ROUTES: WorkspaceRoute[] = [
  '/dashboard',
  '/estimator',
  '/items',
  '/comps',
  '/settings',
  '/admin',
];

const PUBLIC_CONTENT_ROUTES: Array<Exclude<PublicRoute, '/auth'>> = [
  '/',
  '/pricing',
  '/guides/woodworking-pricing-formula',
  '/channels',
  '/examples',
  '/calculator',
  '/faq',
  '/about',
  '/contact',
  '/privacy',
  '/terms',
];

function normalizeRoute(pathname: string): AppRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  const valid: AppRoute[] = [...PUBLIC_CONTENT_ROUTES, '/auth', ...WORKSPACE_ROUTES];
  return valid.includes(clean as AppRoute) ? (clean as AppRoute) : '/';
}

function isWorkspaceRoute(route: AppRoute): route is WorkspaceRoute {
  return WORKSPACE_ROUTES.includes(route as WorkspaceRoute);
}

function isPublicContentRoute(route: AppRoute): route is Exclude<PublicRoute, '/auth'> {
  return PUBLIC_CONTENT_ROUTES.includes(route as Exclude<PublicRoute, '/auth'>);
}

const AppRouter: React.FC = () => {
  const { user, authLoading } = useAuth();
  const [route, setRoute] = useState<AppRoute>(() =>
    typeof window !== 'undefined' ? normalizeRoute(window.location.pathname) : '/'
  );
  const [intendedRoute, setIntendedRoute] = useState<WorkspaceRoute>('/dashboard');
  const [editingItem, setEditingItem] = useState<WoodItem | null>(null);
  const [seedExample, setSeedExample] = useState<ProjectExample | null>(null);
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [savedItemsToast, setSavedItemsToast] = useState<string | null>(null);

  const navigate = useCallback((next: AppRoute) => {
    if (next !== '/estimator') {
      setEditingItem(null);
    }
    if (isWorkspaceRoute(next)) {
      setIntendedRoute(next);
    }
    setRoute(next);
    if (typeof window !== 'undefined' && window.location.pathname !== next) {
      window.history.pushState({}, '', next);
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setRoute(normalizeRoute(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const seo = getRouteSEO(route, window.location.origin);
    document.title = seo.title;
  }, [route]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.getElementById('main-content')?.focus({ preventScroll: true });
  }, [route]);

  const isVerifiedSignedIn = Boolean(user && user.emailVerified);

  // Trigger first-time onboarding walkthrough once when entering the workspace
  useEffect(() => {
    if (!isVerifiedSignedIn || !isWorkspaceRoute(route)) return;
    try {
      if (!localStorage.getItem(ONBOARDING_STORAGE_KEY)) {
        setOnboardingOpen(true);
      }
    } catch {
      // Ignore storage error
    }
  }, [isVerifiedSignedIn, route]);

  const handleLoadExampleInWorkshop = (example: ProjectExample) => {
    setEditingItem(null);
    setSeedExample(example);
    setIntendedRoute('/estimator');
    navigate(isVerifiedSignedIn ? '/estimator' : '/auth');
  };

  const handleEditItem = (item: WoodItem) => {
    setSeedExample(null);
    setEditingItem(item);
    navigate('/estimator');
  };

  // Public SSR routes are always viewable without authentication
  if (isPublicContentRoute(route)) {
    return (
      <>
        <PublicSite
          route={route}
          isSignedIn={isVerifiedSignedIn}
          onNavigate={navigate}
          onLoadExampleInWorkshop={handleLoadExampleInWorkshop}
        />
        <CookieConsentBanner onNavigate={navigate} />
      </>
    );
  }

  // Wait briefly for Firebase Auth initialization before guarding workspace routes
  if (authLoading) {
    return (
      <div role="status" aria-live="polite" className="flex min-h-screen items-center justify-center bg-paper">
        <div className="flex items-center gap-3 text-sm font-medium text-ink-soft">
          <Loader2 className="h-5 w-5 animate-spin text-accent motion-reduce:animate-none" aria-hidden="true" />
          <span>Opening your workshop...</span>
        </div>
      </div>
    );
  }

  // Dedicated Auth screen or protected workspace redirect
  if (route === '/auth' || !isVerifiedSignedIn) {
    return (
      <AuthGate
        onNavigate={navigate}
        onAuthSuccess={() => navigate(isWorkspaceRoute(route) ? route : intendedRoute)}
      />
    );
  }

  const activeWorkspaceRoute: WorkspaceRoute = isWorkspaceRoute(route) ? route : '/dashboard';

  return (
    <>
      <WorkspaceShell activeRoute={activeWorkspaceRoute} onNavigate={navigate}>
        {activeWorkspaceRoute === '/dashboard' && (
          <DashboardView onNavigate={navigate} onEditItem={handleEditItem} />
        )}
        {activeWorkspaceRoute === '/estimator' && (
          <EstimatorView
            editingItem={editingItem}
            seedExample={seedExample}
            onClearSeed={() => setSeedExample(null)}
            onSaved={(_itemId, message) => {
              setEditingItem(null);
              if (message) setSavedItemsToast(message);
              navigate('/items');
            }}
            onNavigate={navigate}
          />
        )}
        {activeWorkspaceRoute === '/items' && (
          <SavedItemsView
            onEditItem={handleEditItem}
            onNavigate={navigate}
            initialToast={savedItemsToast}
            onClearInitialToast={() => setSavedItemsToast(null)}
          />
        )}
        {activeWorkspaceRoute === '/comps' && <CompsAndShowsView />}
        {activeWorkspaceRoute === '/settings' && (
          <SettingsView
            onNavigate={navigate}
            onReplayOnboarding={() => setOnboardingOpen(true)}
          />
        )}
        {activeWorkspaceRoute === '/admin' && (
          <AdminPortalView
            onNavigate={navigate}
            onReplayOnboarding={() => setOnboardingOpen(true)}
          />
        )}
      </WorkspaceShell>
      <OnboardingWalkthrough
        open={onboardingOpen}
        onClose={() => setOnboardingOpen(false)}
        onNavigate={navigate}
      />
      <CookieConsentBanner onNavigate={navigate} />
    </>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <AppRouter />
        <OfflineIndicator />
      </AuthProvider>
    </ErrorBoundary>
  );
}
