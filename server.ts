import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import {
  buildLlmsTxt,
  buildRobotsTxt,
  buildSitemapXml,
  buildSSRHeadTags,
} from './src/ssr/seoMeta.ts';
import { renderPublicRouteHtml } from './src/ssr/renderPublicPage.tsx';
import { SITE_CONFIG } from './src/config/app-config.ts';
import {
  ALL_LIFECYCLE_EMAIL_KEYS,
  renderLifecycleEmail,
  type LifecycleEmailKey,
} from './src/server/emailTemplates.ts';
import {
  cancelScheduledResendEmail,
  checkAndReserveAiUsage,
  isResendConfigured,
  isVerifiedAdmin,
  sendOrScheduleLifecycleEmail,
  verifyFirebaseIdToken,
} from './src/server/authAndQuota.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please check your API key in the Settings > Secrets panel.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const PRIMARY_GEMINI_MODEL = 'gemini-4-hydrogen';
const FALLBACK_GEMINI_MODEL = 'gemini-3.1-flash-lite';

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseGeminiErrorDetails(error: unknown): { code?: number; status?: string; message: string } {
  const raw = error instanceof Error ? error.message : String(error ?? '');
  const numericStatus =
    typeof (error as { status?: unknown })?.status === 'number'
      ? (error as { status: number }).status
      : undefined;

  // @google/genai errors often wrap a JSON payload inside error.message
  const jsonMatch = raw.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    try {
      const parsed = JSON.parse(jsonMatch[0]);
      const inner = parsed?.error ?? parsed;
      const code = typeof inner?.code === 'number' ? inner.code : numericStatus;
      const status = typeof inner?.status === 'string' ? inner.status : undefined;
      const message = typeof inner?.message === 'string' ? inner.message : raw;
      return { code, status, message };
    } catch {
      // Fall through to raw string inspection
    }
  }

  return { code: numericStatus, message: raw };
}

function isTransientError(error: unknown): boolean {
  const { code, status, message } = parseGeminiErrorDetails(error);
  const upper = `${status ?? ''} ${message}`.toUpperCase();
  if (code === 503 || code === 500 || code === 502 || code === 504) return true;
  if (
    upper.includes('UNAVAILABLE') ||
    upper.includes('HIGH DEMAND') ||
    upper.includes('OVERLOADED') ||
    upper.includes('TRY AGAIN LATER') ||
    upper.includes('DEADLINE_EXCEEDED') ||
    upper.includes('ECONNRESET') ||
    upper.includes('ETIMEDOUT')
  ) {
    return true;
  }
  return false;
}

function formatGeminiHttpError(error: unknown, fallbackMessage: string): { httpStatus: number; message: string } {
  const { code, status, message } = parseGeminiErrorDetails(error);
  const upper = `${status ?? ''} ${message}`.toUpperCase();

  if (code === 503 || upper.includes('UNAVAILABLE') || upper.includes('HIGH DEMAND') || upper.includes('OVERLOADED')) {
    return {
      httpStatus: 503,
      message:
        'The AI estimator is temporarily busy due to a brief spike in demand. We automatically retried—please wait a few seconds and tap Try Again.',
    };
  }
  if (code === 429 || upper.includes('RESOURCE_EXHAUSTED') || upper.includes('QUOTA')) {
    return {
      httpStatus: 429,
      message:
        'AI request quota was temporarily reached. Please wait a moment and try again, or check your API key tier in Settings > Secrets.',
    };
  }
  if (code === 403 || code === 401 || upper.includes('API_KEY_INVALID') || upper.includes('PERMISSION_DENIED')) {
    return {
      httpStatus: 403,
      message:
        'Unable to authenticate with the AI service. Please verify your API key in Settings > Secrets.',
    };
  }
  return {
    httpStatus: 500,
    message: message || fallbackMessage,
  };
}

async function generateContentWithRetry(
  ai: GoogleGenAI,
  request: Omit<Parameters<GoogleGenAI['models']['generateContent']>[0], 'model'>
) {
  const modelPlan = [
    { model: PRIMARY_GEMINI_MODEL, attempts: 3 },
    { model: FALLBACK_GEMINI_MODEL, attempts: 2 },
  ];

  let lastError: unknown;

  for (const step of modelPlan) {
    for (let attempt = 1; attempt <= step.attempts; attempt++) {
      try {
        return await ai.models.generateContent({
          ...request,
          model: step.model,
        });
      } catch (err) {
        lastError = err;
        const transient = isTransientError(err);
        console.warn(
          `Gemini ${step.model} attempt ${attempt}/${step.attempts} failed (transient=${transient}):`,
          parseGeminiErrorDetails(err).message
        );
        if (!transient) {
          throw err;
        }
        if (attempt < step.attempts) {
          const delayMs = 700 * Math.pow(2, attempt - 1) + Math.floor(Math.random() * 250);
          await sleep(delayMs);
        }
      }
    }
  }

  throw lastError;
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  const resolveBaseUrl = (req: express.Request): string => {
    const protocol = req.headers['x-forwarded-proto'] || req.protocol || 'https';
    const host = req.headers['x-forwarded-host'] || req.headers.host || `localhost:${PORT}`;
    return String(process.env.APP_URL || `${protocol}://${host}`).replace(/\/$/, '');
  };

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, brand: SITE_CONFIG.brand.name });
  });

  // Dynamic AI-aware robots.txt, /llms.txt, and /sitemap.xml (synced to live SITE_CONFIG)
  app.get('/robots.txt', (req, res) => {
    res.status(200).type('text/plain; charset=utf-8').send(buildRobotsTxt(resolveBaseUrl(req)));
  });

  app.get('/llms.txt', (req, res) => {
    res.status(200).type('text/plain; charset=utf-8').send(buildLlmsTxt(resolveBaseUrl(req)));
  });

  app.get('/sitemap.xml', (req, res) => {
    res.status(200).type('application/xml; charset=utf-8').send(buildSitemapXml(resolveBaseUrl(req)));
  });

  // Contact form intake endpoint (validates fields cleanly)
  app.post('/api/contact', (req, res) => {
    const name = String(req.body?.name ?? '').trim();
    const email = String(req.body?.email ?? '').trim();
    const message = String(req.body?.message ?? '').trim();
    const phone = String(req.body?.phone ?? '').trim();

    if (name.length < 2 || name.length > 120) {
      res.status(400).json({ error: 'Please enter your name (at least 2 characters).' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 160) {
      res.status(400).json({ error: 'Please enter a valid email address so we can reply.' });
      return;
    }
    if (message.length < 10 || message.length > 3000) {
      res.status(400).json({ error: 'Please share a brief note (at least 10 characters).' });
      return;
    }

    console.info('[Contact Inquiry]', {
      receivedAt: new Date().toISOString(),
      name,
      email,
      hasPhone: Boolean(phone),
      messageLength: message.length,
    });

    res.status(200).json({
      ok: true,
      message: `Thanks ${name}! Your note for ${SITE_CONFIG.legalName} has been logged. You can also reach us directly at ${SITE_CONFIG.contact.email}.`,
    });
  });

  // Lifecycle Emails on Verified Signup & 7-Day No-Card Trial Start
  app.post('/api/lifecycle/signup-trial', async (req, res) => {
    const authUser = await verifyFirebaseIdToken(req.headers.authorization);
    if (!authUser || !authUser.emailVerified || !authUser.email) {
      res.status(401).json({ error: 'Please sign in with a verified email address first.' });
      return;
    }

    const baseUrl = resolveBaseUrl(req);
    const makerName = String(req.body?.makerName || authUser.displayName || 'Maker').slice(0, 80);
    const shopName = String(req.body?.shopName || 'My Woodshop').slice(0, 100);
    const trialEndsAt = typeof req.body?.trialEndsAt === 'string' ? req.body.trialEndsAt : undefined;

    const nowMs = Date.now();
    const day5Iso = new Date(nowMs + 5 * 24 * 60 * 60 * 1000).toISOString();
    const day8Iso = new Date(nowMs + 7 * 24 * 60 * 60 * 1000 + 60 * 60 * 1000).toISOString();

    const welcomeRes = await sendOrScheduleLifecycleEmail({
      to: authUser.email,
      templateKey: 'welcome',
      makerName,
      shopName,
      appUrl: baseUrl,
      trialEndsDateLabel: trialEndsAt,
    });

    const trialRes = await sendOrScheduleLifecycleEmail({
      to: authUser.email,
      templateKey: 'trial_started',
      makerName,
      shopName,
      appUrl: baseUrl,
      trialEndsDateLabel: trialEndsAt,
    });

    const day5Res = await sendOrScheduleLifecycleEmail({
      to: authUser.email,
      templateKey: 'trial_ending_soon',
      makerName,
      shopName,
      appUrl: baseUrl,
      trialEndsDateLabel: trialEndsAt,
      scheduledAtIso: day5Iso,
    });

    const day8Res = await sendOrScheduleLifecycleEmail({
      to: authUser.email,
      templateKey: 'returned_to_free',
      makerName,
      shopName,
      appUrl: baseUrl,
      trialEndsDateLabel: trialEndsAt,
      scheduledAtIso: day8Iso,
    });

    res.json({
      ok: true,
      resendConfigured: isResendConfigured(),
      welcomeSent: welcomeRes.sent,
      trialStartedSent: trialRes.sent,
      scheduledDay5EmailId: day5Res.id ?? '',
      scheduledDay8EmailId: day8Res.id ?? '',
    });
  });

  // Cancel Scheduled Trial-Ending / Day-8 Emails Immediately When Maker Upgrades Early
  app.post('/api/billing/upgrade', async (req, res) => {
    const authUser = await verifyFirebaseIdToken(req.headers.authorization);
    if (!authUser || !authUser.emailVerified) {
      res.status(401).json({ error: 'Please sign in with a verified account to update your plan.' });
      return;
    }

    const day5Id = String(req.body?.scheduledDay5EmailId ?? '').trim();
    const day8Id = String(req.body?.scheduledDay8EmailId ?? '').trim();

    let canceledCount = 0;
    if (day5Id && (await cancelScheduledResendEmail(day5Id))) canceledCount += 1;
    if (day8Id && (await cancelScheduledResendEmail(day8Id))) canceledCount += 1;

    res.json({
      ok: true,
      canceledCount,
    });
  });

  // Admin Portal: Inspect all 4 branded Resend email templates (Admin email + verified token required)
  app.get('/api/admin/email-templates', async (req, res) => {
    const authUser = await verifyFirebaseIdToken(req.headers.authorization);
    if (!isVerifiedAdmin(authUser)) {
      res.status(403).json({ error: 'Admin access required.' });
      return;
    }

    const baseUrl = resolveBaseUrl(req);
    const templates = ALL_LIFECYCLE_EMAIL_KEYS.map((key) =>
      renderLifecycleEmail(key, {
        makerName: authUser?.displayName || 'Workshop Maker',
        shopName: 'Sierra Foothills Woodworks',
        appUrl: baseUrl,
      })
    );

    res.json({
      ok: true,
      resendConfigured: isResendConfigured(),
      senderEmail: SITE_CONFIG.contact.email,
      adminEmail: authUser?.email ?? SITE_CONFIG.adminEmail,
      templates,
    });
  });

  // Admin Portal: Send Live Test Email for any of the 4 Lifecycle Templates
  app.post('/api/admin/send-test-email', async (req, res) => {
    const authUser = await verifyFirebaseIdToken(req.headers.authorization);
    if (!isVerifiedAdmin(authUser)) {
      res.status(403).json({ error: 'Admin access required.' });
      return;
    }

    const templateKey = String(req.body?.templateKey ?? '') as LifecycleEmailKey;
    if (!ALL_LIFECYCLE_EMAIL_KEYS.includes(templateKey)) {
      res.status(400).json({ error: 'Invalid lifecycle email template key.' });
      return;
    }

    const rawTo = String(req.body?.toEmail || authUser?.email || '').trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawTo) || rawTo.length > 160) {
      res.status(400).json({ error: 'Please provide a valid recipient email address.' });
      return;
    }

    const result = await sendOrScheduleLifecycleEmail({
      to: rawTo,
      templateKey,
      makerName: String(req.body?.makerName || authUser?.displayName || 'Workshop Maker').slice(0, 80),
      shopName: String(req.body?.shopName || 'BenchTag Demo Woodshop').slice(0, 100),
      appUrl: resolveBaseUrl(req),
    });

    if (!result.sent) {
      res.status(result.configured ? 502 : 400).json({
        ok: false,
        configured: result.configured,
        error: result.error || 'Could not send test email.',
      });
      return;
    }

    res.json({
      ok: true,
      id: result.id,
      message: `Sent "${templateKey}" test email to ${rawTo}.`,
    });
  });

  // AI Photo Estimator Endpoint (Firebase Auth + Server-Side Usage Guardrail + Gemini 4 Hydrogen with Retry)
  app.post('/api/estimate-piece', async (req, res) => {
    try {
      const authUser = await verifyFirebaseIdToken(req.headers.authorization);
      if (!authUser || !authUser.emailVerified) {
        res.status(401).json({
          error: 'Please sign in with a verified BenchTag Studio account to use the AI Photo Estimator.',
        });
        return;
      }

      const {
        imageBase64,
        imageMimeType,
        woodType = '',
        dimensions = '',
        notes = '',
        regionLabel = '',
        usageSnapshot = {},
      } = req.body ?? {};

      if (!imageBase64 || typeof imageBase64 !== 'string') {
        res.status(400).json({ error: 'Please upload or select a photo of your wooden piece first.' });
        return;
      }

      const quota = checkAndReserveAiUsage(authUser.uid, usageSnapshot ?? {});
      if (!quota.allowed) {
        res.status(402).json({
          error: quota.reason || 'Your AI allowance for this period has been reached.',
          quotaExceeded: true,
          usage: quota,
        });
        return;
      }

      const ai = getGeminiClient();

      const promptText = [
        'You are an experienced US woodworking pricing advisor helping independent woodworkers and craft-fair makers price handcrafted pieces.',
        'Inspect the uploaded photograph carefully along with any optional maker notes below.',
        woodType ? `Maker-noted wood species: ${String(woodType).slice(0, 120)}` : '',
        dimensions ? `Maker-noted dimensions: ${String(dimensions).slice(0, 120)}` : '',
        notes ? `Maker notes: ${String(notes).slice(0, 500)}` : '',
        regionLabel ? `Maker US region/state note: ${String(regionLabel).slice(0, 80)}` : '',
        'Return realistic United States comparable retail price ranges (compLow, compTypical, compHigh in whole USD) for handmade pieces sold on Facebook Marketplace, Etsy, Amazon Handmade, personal sites, and local craft fairs.',
        'Estimate realistic materials cost range and shop hours for a small one-person workshop.',
        'Keep the language plain-spoken, practical, and friendly (avoid corporate jargon).',
        'Write a copy-ready Facebook Marketplace listing draft (with clear title line, bulleted specs, care note, and local pickup line) plus a concise one-line craft fair price tag blurb.',
      ]
        .filter(Boolean)
        .join('\n');

      const response = await generateContentWithRetry(ai, {
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: typeof imageMimeType === 'string' && imageMimeType.startsWith('image/')
                  ? imageMimeType
                  : 'image/jpeg',
                data: imageBase64,
              },
            },
            { text: promptText },
          ],
        },
        config: {
          systemInstruction:
            'You are a practical US woodworking pricing specialist. Always return realistic, grounded USD pricing ranges for handcrafted wooden pieces and acknowledge that local US demand, season, and finish quality affect final sale prices.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              detectedItemTitle: {
                type: Type.STRING,
                description: 'Clear buyer-friendly title for the handcrafted wooden piece.',
              },
              detectedWoodType: {
                type: Type.STRING,
                description: 'Likely wood species or combination observed.',
              },
              estimatedDimensions: {
                type: Type.STRING,
                description: 'Estimated or confirmed dimensions in inches.',
              },
              craftSummary: {
                type: Type.STRING,
                description: '2-3 plain-English sentences describing construction, joinery, finish, and perceived buyer value.',
              },
              sellingAngles: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '3 concrete selling highlights buyers care about.',
              },
              compLow: {
                type: Type.NUMBER,
                description: 'Low-end US comparable handmade price in USD.',
              },
              compTypical: {
                type: Type.NUMBER,
                description: 'Typical US comparable handmade price in USD.',
              },
              compHigh: {
                type: Type.NUMBER,
                description: 'High-end/premium US comparable handmade price in USD.',
              },
              regionalNote: {
                type: Type.STRING,
                description: 'Short note explaining how US regional demand, season, and condition shift actual sale prices.',
              },
              suggestedMaterialsLow: {
                type: Type.NUMBER,
                description: 'Estimated low materials cost in USD.',
              },
              suggestedMaterialsHigh: {
                type: Type.NUMBER,
                description: 'Estimated high materials cost in USD.',
              },
              suggestedHours: {
                type: Type.NUMBER,
                description: 'Estimated solo workshop build hours.',
              },
              marketplaceListingDraft: {
                type: Type.STRING,
                description: 'Ready-to-paste Facebook Marketplace description tailored to the piece.',
              },
              craftFairTagLine: {
                type: Type.STRING,
                description: 'Short craft-fair table card blurb (under 140 characters).',
              },
            },
            required: [
              'detectedItemTitle',
              'detectedWoodType',
              'estimatedDimensions',
              'craftSummary',
              'sellingAngles',
              'compLow',
              'compTypical',
              'compHigh',
              'regionalNote',
              'suggestedMaterialsLow',
              'suggestedMaterialsHigh',
              'suggestedHours',
              'marketplaceListingDraft',
              'craftFairTagLine',
            ],
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'The AI estimator returned an empty response. Please try again.' });
        return;
      }

      const parsed = JSON.parse(rawText);
      res.json({ estimate: parsed, usage: quota });
    } catch (error) {
      console.error('Error in /api/estimate-piece:', error);
      const { httpStatus, message } = formatGeminiHttpError(
        error,
        'Unable to analyze piece photo right now.'
      );
      res.status(httpStatus).json({ error: message });
    }
  });

  // Regenerate Copy-Ready Listing Draft from finalized maker pricing & specs
  app.post('/api/generate-listing', async (req, res) => {
    try {
      const authUser = await verifyFirebaseIdToken(req.headers.authorization);
      if (!authUser || !authUser.emailVerified) {
        res.status(401).json({
          error: 'Please sign in with a verified BenchTag Studio account to draft AI listings.',
        });
        return;
      }

      const {
        title = '',
        woodType = '',
        dimensions = '',
        notes = '',
        marketplacePrice = 0,
        craftFairPrice = 0,
        shippedPrice = 0,
        bundleQuantity = 1,
        bundlePrice = 0,
        regionLabel = '',
        usageSnapshot = {},
      } = req.body ?? {};

      const quota = checkAndReserveAiUsage(authUser.uid, usageSnapshot ?? {});
      if (!quota.allowed) {
        res.status(402).json({
          error: quota.reason || 'Your AI allowance for this period has been reached.',
          quotaExceeded: true,
          usage: quota,
        });
        return;
      }

      const ai = getGeminiClient();
      const response = await generateContentWithRetry(ai, {
        contents: [
          `Write a warm, trustworthy, copy-ready Facebook Marketplace listing AND a short craft fair display tag for this handcrafted wooden piece:`,
          `Piece: ${String(title).slice(0, 120)}`,
          `Wood: ${String(woodType).slice(0, 80)}`,
          `Dimensions: ${String(dimensions).slice(0, 80)}`,
          `Notes: ${String(notes).slice(0, 500)}`,
          `Marketplace List Price: $${Number(marketplacePrice) || 0}`,
          `Craft Fair Tag Price: $${Number(craftFairPrice) || 0}`,
          `Shipped Price: $${Number(shippedPrice) || 0}`,
          Number(bundleQuantity) > 1
            ? `Bundle Offer: ${Number(bundleQuantity)} for $${Number(bundlePrice) || 0}`
            : '',
          regionLabel ? `Region: ${String(regionLabel).slice(0, 80)}` : '',
        ]
          .filter(Boolean)
          .join('\n'),
        config: {
          systemInstruction:
            'Write plain-spoken, scannable woodworking listings for US buyers. No hype or emojis overload. Include dimensions, wood care, and local pickup or shipping note.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              marketplaceListingDraft: { type: Type.STRING },
              craftFairTagLine: { type: Type.STRING },
            },
            required: ['marketplaceListingDraft', 'craftFairTagLine'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json({ ...parsed, usage: quota });
    } catch (error) {
      console.error('Error in /api/generate-listing:', error);
      const { httpStatus, message } = formatGeminiHttpError(
        error,
        'Unable to generate listing draft right now.'
      );
      res.status(httpStatus).json({ error: message });
    }
  });

  // Static public assets (PWA icons, manifest fallback)
  app.use(express.static(path.resolve(__dirname, 'public'), { index: false }));

  let vite: Awaited<ReturnType<typeof import('vite')['createServer']>> | null = null;
  if (!isProduction) {
    // HMR is disabled in AI Studio preview environments; serve a lightweight
    // /@vite/client shim so CSS injection and module hot contexts work with zero WebSocket errors.
    app.get('/@vite/client', (_req, res) => {
      res.type('application/javascript').send(`
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url) {
  return url;
}
export class ErrorOverlay extends HTMLElement {}
`);
    });

    const { createServer: createViteServer } = await import('vite');
    vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
      },
      appType: 'custom',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist'), { index: false }));
  }

  // SSR + SPA Catch-All Handler
  app.use('*', async (req, res, next) => {
    const url = req.originalUrl || '/';
    const pathname = url.split('?')[0];

    // Never intercept direct asset or API misses
    if (pathname.startsWith('/api/')) {
      res.status(404).json({ error: 'API route not found' });
      return;
    }

    try {
      const templatePath = isProduction
        ? path.resolve(__dirname, 'dist/index.html')
        : path.resolve(__dirname, 'index.html');
      let template = fs.readFileSync(templatePath, 'utf-8');

      if (!isProduction && vite) {
        template = await vite.transformIndexHtml(url, template);
      }

      const protocol = req.headers['x-forwarded-proto'] || req.protocol || 'https';
      const host = req.headers['x-forwarded-host'] || req.headers.host || `localhost:${PORT}`;
      const baseUrl = process.env.APP_URL || `${protocol}://${host}`;

      const ssrHead = buildSSRHeadTags(pathname, String(baseUrl));
      const ssrHtml = renderPublicRouteHtml(pathname);

      const html = template
        .replace('<!--SSR_HEAD-->', ssrHead)
        .replace('<!--SSR_HTML-->', ssrHtml);

      res.status(200).set({ 'Content-Type': 'text/html; charset=utf-8' }).end(html);
    } catch (err) {
      if (!isProduction && vite && err instanceof Error) {
        vite.ssrFixStacktrace(err);
      }
      next(err);
    }
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`${SITE_CONFIG.brand.name} SSR server running on http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start SSR server:', err);
  process.exit(1);
});
