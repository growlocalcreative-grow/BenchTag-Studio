import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  ExternalLink,
  Eye,
  Loader2,
  Mail,
  Send,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { SITE_CONFIG } from '../config/app-config';
import { useAuth, type AdminPreviewTier } from '../context/AuthContext';
import type { AppRoute } from '../types/models';
import { BrandFlourish } from '../components/BrandFlourish';

interface AdminEmailTemplate {
  key: 'welcome' | 'trial_started' | 'trial_ending_soon' | 'returned_to_free';
  label: string;
  triggerDescription: string;
  subject: string;
  preheader: string;
  html: string;
  text: string;
}

interface AdminPortalViewProps {
  onNavigate: (route: AppRoute) => void;
  onReplayOnboarding: () => void;
}

export const AdminPortalView: React.FC<AdminPortalViewProps> = ({
  onNavigate,
  onReplayOnboarding,
}) => {
  const { user, isAdmin, getAuthHeaders, adminPreviewTier, setAdminPreviewTier, plan } = useAuth();

  const [templates, setTemplates] = useState<AdminEmailTemplate[]>([]);
  const [resendConfigured, setResendConfigured] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [selectedKey, setSelectedKey] = useState<AdminEmailTemplate['key']>('welcome');
  const [viewMode, setViewMode] = useState<'html' | 'text'>('html');
  const [recipientEmail, setRecipientEmail] = useState(user?.email || SITE_CONFIG.adminEmail);
  const [sendingKey, setSendingKey] = useState<string | null>(null);
  const [sendFeedback, setSendFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (!isAdmin) return;
    let cancelled = false;

    const loadTemplates = async () => {
      setLoading(true);
      setLoadError(null);
      try {
        const headers = await getAuthHeaders();
        const res = await fetch('/api/admin/email-templates', { headers });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Could not load admin email templates.');
        }
        if (!cancelled) {
          setTemplates(data.templates || []);
          setResendConfigured(Boolean(data.resendConfigured));
        }
      } catch (err) {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : 'Unable to load templates.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void loadTemplates();
    return () => {
      cancelled = true;
    };
  }, [isAdmin]);

  if (!isAdmin) {
    return (
      <div className="rounded-2xl border border-stone-200 bg-white p-8 text-center space-y-3">
        <ShieldCheck className="mx-auto h-8 w-8 text-stone-400" />
        <h1 className="text-xl font-bold text-stone-900">Admin Access Restricted</h1>
        <p className="text-sm text-stone-600">
          This portal is restricted to the verified {SITE_CONFIG.brand.name} administrator account.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('/dashboard')}
          className="inline-flex min-h-[42px] items-center rounded-lg bg-stone-900 px-4 text-sm font-semibold text-white hover:bg-stone-800"
        >
          Back to Dashboard
        </button>
      </div>
    );
  }

  const activeTemplate = templates.find((t) => t.key === selectedKey) ?? templates[0];

  const handleSendTest = async (templateKey: AdminEmailTemplate['key']) => {
    setSendingKey(templateKey);
    setSendFeedback(null);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/admin/send-test-email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...headers,
        },
        body: JSON.stringify({
          templateKey,
          toEmail: recipientEmail.trim(),
          makerName: user?.displayName || 'Workshop Maker',
          shopName: 'Sierra Foothills Woodworks',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSendFeedback({
          ok: false,
          text: data.error || 'Could not send test email.',
        });
        return;
      }
      setSendFeedback({
        ok: true,
        text: data.message || `Sent test email to ${recipientEmail.trim()}.`,
      });
    } catch (err) {
      setSendFeedback({
        ok: false,
        text: err instanceof Error ? err.message : 'Unable to send test email.',
      });
    } finally {
      setSendingKey(null);
    }
  };

  const previewModes: Array<{ id: AdminPreviewTier; label: string; desc: string }> = [
    { id: null, label: 'Live Account', desc: 'Use actual Firestore billing state' },
    { id: 'trial', label: 'Active 7-Day Trial', desc: 'Preview active trial banner & 12 AI cap' },
    {
      id: 'trial_expired',
      label: 'Day 8 Return to Free',
      desc: 'Preview gentle post-trial Free banner',
    },
    { id: 'free', label: 'Free Tier', desc: 'Preview 3 active item & 3 AI cap' },
    { id: 'pro', label: 'Workshop Pro', desc: 'Preview Pro unlimited items & 60/mo AI' },
  ];

  return (
    <div className="space-y-8">
      <div>
        <BrandFlourish className="mb-2" />
        <p className="text-xs font-semibold uppercase tracking-wide text-amber-800">
          Verified Admin Portal · {user?.email}
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl">
          Lifecycle Emails, Trial Preview & Launch Checks
        </h1>
        <p className="mt-1 text-sm text-stone-600">
          Inspect and test-send all 4 Resend lifecycle emails directly to your inbox, safely preview
          trial/billing UI states without altering saved items, and verify SEO routes.
        </p>
      </div>

      {/* 1. Safe Trial & Tier UI Preview Switcher */}
      <section className="rounded-2xl border border-stone-200 bg-white p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-stone-900">Safe Trial & Billing UI Simulator</h2>
            <p className="text-xs text-stone-600">
              Locally previews each plan state across the workspace without modifying any Firestore records.
            </p>
          </div>
          <span className="rounded-lg border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-semibold text-stone-800">
            Active view: {plan.statusHeadline}
          </span>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          {previewModes.map((m) => {
            const active = adminPreviewTier === m.id;
            return (
              <button
                key={String(m.id)}
                type="button"
                onClick={() => setAdminPreviewTier(m.id)}
                className={`rounded-xl border p-3.5 text-left transition-colors ${
                  active
                    ? 'border-stone-900 bg-stone-900 text-white'
                    : 'border-stone-200 bg-stone-50 text-stone-800 hover:bg-stone-100'
                }`}
              >
                <p className="text-xs font-bold">{m.label}</p>
                <p className={`mt-1 text-xs ${active ? 'text-stone-300' : 'text-stone-600'}`}>
                  {m.desc}
                </p>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-stone-100 pt-4">
          <button
            type="button"
            onClick={onReplayOnboarding}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-stone-300 bg-white px-4 text-xs font-semibold text-stone-800 hover:bg-stone-50"
          >
            <Sparkles className="h-3.5 w-3.5 text-amber-700" />
            Preview First-Time Onboarding Walkthrough
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/settings')}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-stone-300 bg-white px-4 text-xs font-semibold text-stone-800 hover:bg-stone-50"
          >
            <Eye className="h-3.5 w-3.5 text-stone-600" />
            Inspect Billing Card in Settings
          </button>
        </div>
      </section>

      {/* 2. Branded Resend Lifecycle Email Studio */}
      <section className="rounded-2xl border border-stone-200 bg-white p-6 space-y-5">
        <div className="flex flex-col justify-between gap-4 border-b border-stone-200 pb-5 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-amber-800">
              Resend Lifecycle Emails · Sender: {SITE_CONFIG.contact.email}
            </p>
            <h2 className="mt-1 text-lg font-bold text-stone-900">
              Preview & Test-Send All 4 Branded Email Templates
            </h2>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 self-start rounded-lg border px-3 py-1.5 text-xs font-semibold sm:self-auto ${
              resendConfigured
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : 'border-amber-300 bg-amber-50 text-amber-950'
            }`}
          >
            {resendConfigured ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-700" />
                Resend API Key Connected
              </>
            ) : (
              <>
                <AlertCircle className="h-3.5 w-3.5 text-amber-700" />
                Add RESEND_API_KEY in Settings &gt; Secrets to Send Live
              </>
            )}
          </span>
        </div>

        {/* Recipient & Quick Test Row */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className="block flex-1 max-w-md">
            <span className="text-xs font-semibold text-stone-700">Test Recipient Inbox</span>
            <input
              type="email"
              value={recipientEmail}
              onChange={(e) => setRecipientEmail(e.target.value)}
              placeholder="you@example.com"
              className="mt-1 w-full min-h-[42px] rounded-lg border border-stone-300 px-3 text-sm text-stone-900 focus:border-amber-700 focus:outline-none"
            />
          </label>
          {activeTemplate && (
            <button
              type="button"
              disabled={sendingKey !== null || !recipientEmail.trim()}
              onClick={() => void handleSendTest(activeTemplate.key)}
              className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg bg-amber-700 px-5 text-xs font-semibold text-white hover:bg-amber-800 disabled:opacity-60 whitespace-nowrap"
            >
              {sendingKey === activeTemplate.key ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              Send Selected Template to Inbox
            </button>
          )}
        </div>

        {sendFeedback && (
          <div
            className={`rounded-xl border px-4 py-3 text-xs font-medium ${
              sendFeedback.ok
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : 'border-amber-300 bg-amber-50 text-amber-950'
            }`}
          >
            {sendFeedback.text}
          </div>
        )}

        {loading ? (
          <div className="flex items-center gap-2 py-10 text-sm text-stone-600">
            <Loader2 className="h-4 w-4 animate-spin text-amber-700" />
            Loading branded templates...
          </div>
        ) : loadError ? (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
            {loadError}
          </div>
        ) : (
          <div className="space-y-5">
            {/* 4 Template Cards with Individual Send Test Buttons */}
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
              {templates.map((tpl) => {
                const active = tpl.key === activeTemplate?.key;
                return (
                  <div
                    key={tpl.key}
                    className={`flex flex-col justify-between rounded-xl border p-4 transition-colors ${
                      active
                        ? 'border-stone-900 bg-stone-50'
                        : 'border-stone-200 bg-white hover:border-stone-300'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedKey(tpl.key)}
                      className="text-left space-y-1"
                    >
                      <p className="text-xs font-bold text-stone-900">{tpl.label}</p>
                      <p className="text-xs leading-relaxed text-stone-600">
                        {tpl.triggerDescription}
                      </p>
                    </button>
                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-stone-100 pt-3">
                      <button
                        type="button"
                        onClick={() => setSelectedKey(tpl.key)}
                        className="text-xs font-semibold text-amber-800 hover:underline"
                      >
                        {active ? 'Previewing' : 'Preview'}
                      </button>
                      <button
                        type="button"
                        disabled={sendingKey !== null}
                        onClick={() => void handleSendTest(tpl.key)}
                        className="inline-flex min-h-[32px] items-center gap-1 rounded-md border border-stone-300 bg-white px-2.5 text-xs font-semibold text-stone-800 hover:bg-stone-100 disabled:opacity-60"
                      >
                        <Mail className="h-3 w-3 text-amber-700" />
                        {sendingKey === tpl.key ? 'Sending...' : 'Send Test'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Active Template Live Preview Pane */}
            {activeTemplate && (
              <div className="overflow-hidden rounded-2xl border border-stone-200 bg-stone-50">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 bg-white px-5 py-3.5">
                  <div className="min-w-0">
                    <p className="text-xs text-stone-500">
                      <strong className="text-stone-900">Subject:</strong> {activeTemplate.subject}
                    </p>
                    <p className="text-xs text-stone-500">
                      <strong className="text-stone-900">Preheader:</strong> {activeTemplate.preheader}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 rounded-lg bg-stone-100 p-1">
                    <button
                      type="button"
                      onClick={() => setViewMode('html')}
                      className={`min-h-[32px] rounded-md px-3 text-xs font-semibold ${
                        viewMode === 'html' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600'
                      }`}
                    >
                      HTML View
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('text')}
                      className={`min-h-[32px] rounded-md px-3 text-xs font-semibold ${
                        viewMode === 'text' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600'
                      }`}
                    >
                      Plain Text
                    </button>
                  </div>
                </div>

                {viewMode === 'html' ? (
                  <iframe
                    title={`Preview of ${activeTemplate.label}`}
                    sandbox=""
                    srcDoc={activeTemplate.html}
                    className="h-[560px] w-full bg-[#F8F8F7]"
                  />
                ) : (
                  <pre className="max-h-[460px] overflow-auto whitespace-pre-wrap p-5 font-mono text-xs leading-relaxed text-stone-800">
                    {activeTemplate.text}
                  </pre>
                )}
              </div>
            )}
          </div>
        )}
      </section>

      {/* 3. SEO / AEO / GEO Endpoint Quick Inspector */}
      <section className="rounded-2xl border border-stone-200 bg-white p-6 space-y-3">
        <h2 className="text-base font-bold text-stone-900">SEO, AEO & Crawler Endpoints</h2>
        <p className="text-xs text-stone-600">
          Open these live server-rendered endpoints directly to verify zero-JS HTML, crawler rules, and sitemap sync.
        </p>
        <div className="flex flex-wrap gap-2">
          {[
            { label: '/robots.txt', href: '/robots.txt' },
            { label: '/llms.txt', href: '/llms.txt' },
            { label: '/sitemap.xml', href: '/sitemap.xml' },
            { label: '/og-image.png', href: '/og-image.png' },
            { label: '/favicon.ico', href: '/favicon.ico' },
          ].map((link) => (
            <a
              key={link.href}
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-stone-300 bg-stone-50 px-3.5 font-mono text-xs font-semibold text-stone-800 hover:bg-stone-100"
            >
              {link.label}
              <ExternalLink className="h-3.5 w-3.5 text-stone-500" />
            </a>
          ))}
        </div>
      </section>
    </div>
  );
};
