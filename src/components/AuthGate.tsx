import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, KeyRound, Mail, RefreshCw, ShieldCheck } from 'lucide-react';
import { SITE_CONFIG } from '../config/app-config';
import { useAuth } from '../context/AuthContext';
import type { AppRoute } from '../types/models';

interface AuthGateProps {
  onNavigate: (route: AppRoute) => void;
  onAuthSuccess?: () => void;
}

type AuthTab = 'signin' | 'signup' | 'reset';

function mapAuthError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('auth/operation-not-allowed')) {
    return 'Email/Password sign-in is not yet enabled in your Firebase project. Open Firebase Console -> Authentication -> Sign-in method -> enable Email/Password, or use Google Sign-In below right away.';
  }
  if (raw.includes('auth/invalid-credential') || raw.includes('auth/wrong-password')) {
    return 'Incorrect email or password. Try again or use "Forgot password" below.';
  }
  if (raw.includes('auth/email-already-in-use')) {
    return 'An account with this email already exists. Switch to Sign In instead.';
  }
  if (raw.includes('auth/weak-password')) {
    return 'Please choose a password with at least 6 characters.';
  }
  if (raw.includes('auth/popup-closed-by-user')) {
    return 'Google Sign-In popup was closed before finishing. Click the button to try again.';
  }
  if (raw.includes('auth/unauthorized-domain')) {
    return 'This domain needs to be authorized in Firebase Console -> Authentication -> Settings -> Authorized domains.';
  }
  return raw.replace(/^Firebase:\s*/i, '');
}

export const AuthGate: React.FC<AuthGateProps> = ({ onNavigate, onAuthSuccess }) => {
  const {
    user,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    resetPassword,
    resendVerification,
    refreshUser,
    signOutUser,
  } = useAuth();

  const [tab, setTab] = useState<AuthTab>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // If signed in via Email/Password but email is not yet verified
  if (user && !user.emailVerified) {
    const handleCheckVerification = async () => {
      setBusy(true);
      setError(null);
      try {
        const verified = await refreshUser();
        if (verified) {
          onAuthSuccess?.();
        } else {
          setNotice('Still waiting for confirmation. Open the verification email in your inbox, click the link, then tap Check Again.');
        }
      } catch (err) {
        setError(mapAuthError(err));
      } finally {
        setBusy(false);
      }
    };

    const handleResend = async () => {
      setBusy(true);
      setError(null);
      try {
        await resendVerification();
        setNotice(`Sent a fresh verification email to ${user.email}.`);
      } catch (err) {
        setError(mapAuthError(err));
      } finally {
        setBusy(false);
      }
    };

    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8F8F7] px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-8">
          <div className="flex items-center gap-3 text-amber-800">
            <Mail className="h-6 w-6" />
            <h1 className="text-xl font-bold text-stone-900">Verify your email to open your shop</h1>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-stone-600">
            To protect your private pricing records, we sent a verification link to{' '}
            <strong className="text-stone-900">{user.email}</strong>. Click that link, then press the button below.
          </p>

          {notice && (
            <p className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-900">
              {notice}
            </p>
          )}
          {error && (
            <p className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-900">
              {error}
            </p>
          )}

          <div className="mt-6 space-y-3">
            <button
              type="button"
              disabled={busy}
              onClick={handleCheckVerification}
              className="flex w-full min-h-[44px] items-center justify-center gap-2 rounded-lg bg-amber-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-amber-800 disabled:opacity-60"
            >
              <RefreshCw className={`h-4 w-4 ${busy ? 'animate-spin' : ''}`} />
              I Verified My Email — Continue
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleResend}
              className="w-full min-h-[44px] rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-sm font-medium text-stone-800 hover:bg-stone-50"
            >
              Resend Verification Email
            </button>
            <button
              type="button"
              onClick={() => void signOutUser()}
              className="w-full min-h-[40px] text-sm font-medium text-stone-500 hover:text-stone-900"
            >
              Sign out and use another account
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleGoogle = async () => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await signInWithGoogle();
      onAuthSuccess?.();
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);

    try {
      if (tab === 'signin') {
        await signInWithEmail(email, password);
        onAuthSuccess?.();
      } else if (tab === 'signup') {
        await signUpWithEmail(name, email, password);
        setNotice('Account created! Check your email for the verification link to unlock cloud sync.');
      } else {
        await resetPassword(email);
        setNotice(`Password reset instructions sent to ${email}. Check your inbox.`);
      }
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F8F7] px-4 py-10 sm:py-16">
      <div className="mx-auto max-w-md">
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="mb-6 inline-flex min-h-[40px] items-center gap-2 text-sm font-medium text-stone-600 hover:text-stone-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to {SITE_CONFIG.brand.name}
        </button>

        <div className="rounded-2xl border border-stone-200 bg-white p-6 sm:p-8">
          <div className="space-y-1.5">
            <h1 className="text-2xl font-bold tracking-tight text-stone-900">
              {tab === 'signin'
                ? `Sign in to ${SITE_CONFIG.brand.name}`
                : tab === 'signup'
                  ? 'Create your private woodshop'
                  : 'Reset your password'}
            </h1>
            <p className="text-sm text-stone-600">
              {tab === 'signup'
                ? `Starts your ${SITE_CONFIG.trialOffer.trialDays}-day Pro free trial (${SITE_CONFIG.trialOffer.trialAiUses} AI uses, no credit card required). Automatically returns to Free Tier on Day 8 with your work safe.`
                : 'Your saved pieces, shop rates, photos, and market comps stay strictly private to your account.'}
            </p>
          </div>

          {tab !== 'reset' && (
            <div className="mt-6">
              <button
                type="button"
                disabled={busy}
                onClick={handleGoogle}
                className="flex w-full min-h-[46px] items-center justify-center gap-3 rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-sm font-semibold text-stone-900 transition-colors hover:bg-stone-50 disabled:opacity-60"
              >
                <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                Continue with Google
              </button>

              <div className="my-5 flex items-center gap-3 text-xs text-stone-400">
                <div className="h-px flex-1 bg-stone-200" />
                <span>or use email and password</span>
                <div className="h-px flex-1 bg-stone-200" />
              </div>
            </div>
          )}

          {/* Segmented Mode Toggle */}
          <div className="mb-5 grid grid-cols-2 gap-1 rounded-lg bg-stone-100 p-1">
            <button
              type="button"
              onClick={() => {
                setTab('signin');
                setError(null);
                setNotice(null);
              }}
              className={`min-h-[40px] rounded-md text-xs font-semibold transition-colors ${
                tab === 'signin'
                  ? 'bg-white text-stone-900 shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('signup');
                setError(null);
                setNotice(null);
              }}
              className={`min-h-[40px] rounded-md text-xs font-semibold transition-colors ${
                tab === 'signup'
                  ? 'bg-white text-stone-900 shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              Create Account
            </button>
          </div>

          {notice && (
            <div className="mb-4 flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-900">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
              <span>{notice}</span>
            </div>
          )}

          {error && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-900">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {tab === 'signup' && (
              <div>
                <label htmlFor="auth-name" className="block text-xs font-semibold text-stone-700">
                  Your Name or Shop Name
                </label>
                <input
                  id="auth-name"
                  type="text"
                  required
                  autoComplete="name"
                  maxLength={80}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Oak & Mill Woodworks"
                  className="mt-1.5 w-full min-h-[44px] rounded-lg border border-stone-300 bg-white px-3.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-amber-700 focus:outline-none"
                />
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-xs font-semibold text-stone-700">
                Email Address
              </label>
              <input
                id="auth-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1.5 w-full min-h-[44px] rounded-lg border border-stone-300 bg-white px-3.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-amber-700 focus:outline-none"
              />
            </div>

            {tab !== 'reset' && (
              <div>
                <div className="flex items-center justify-between">
                  <label htmlFor="auth-password" className="block text-xs font-semibold text-stone-700">
                    Password
                  </label>
                  {tab === 'signin' && (
                    <button
                      type="button"
                      onClick={() => {
                        setTab('reset');
                        setError(null);
                        setNotice(null);
                      }}
                      className="text-xs font-medium text-amber-800 hover:underline"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={6}
                  autoComplete={tab === 'signup' ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="mt-1.5 w-full min-h-[44px] rounded-lg border border-stone-300 bg-white px-3.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-amber-700 focus:outline-none"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="flex w-full min-h-[46px] items-center justify-center gap-2 rounded-lg bg-amber-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-amber-800 disabled:opacity-60"
            >
              {tab === 'reset' && <KeyRound className="h-4 w-4" />}
              {busy
                ? 'Please wait...'
                : tab === 'signin'
                  ? 'Sign In to Workshop'
                  : tab === 'signup'
                    ? 'Create Workshop Account'
                    : 'Send Password Reset Link'}
            </button>

            {tab === 'reset' && (
              <button
                type="button"
                onClick={() => {
                  setTab('signin');
                  setError(null);
                  setNotice(null);
                }}
                className="w-full min-h-[40px] text-xs font-medium text-stone-600 hover:text-stone-900"
              >
                Return to Sign In
              </button>
            )}
          </form>

          <div className="mt-6 flex items-start gap-2.5 border-t border-stone-100 pt-4 text-xs text-stone-500">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-stone-400" />
            <span>
              Per-user Firestore isolation guarantees your costs, photos, and booth numbers are only visible to you.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
