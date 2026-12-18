import { PLAN_LIMITS, SITE_CONFIG } from '../config/app-config';

export type LifecycleEmailKey =
  | 'welcome'
  | 'trial_started'
  | 'trial_ending_soon'
  | 'returned_to_free';

export interface RenderedLifecycleEmail {
  key: LifecycleEmailKey;
  label: string;
  triggerDescription: string;
  subject: string;
  preheader: string;
  html: string;
  text: string;
}

interface TemplateParams {
  makerName?: string;
  shopName?: string;
  appUrl?: string;
  trialEndsDateLabel?: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatReadableDate(isoOrLabel?: string): string {
  if (!isoOrLabel) {
    const d = new Date(Date.now() + PLAN_LIMITS.trial.durationDays * 86400000);
    return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  }
  const parsed = Date.parse(isoOrLabel);
  if (Number.isFinite(parsed)) {
    return new Date(parsed).toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
  }
  return isoOrLabel;
}

function buildBrandedShell(options: {
  preheader: string;
  eyebrow: string;
  heading: string;
  bodyHtml: string;
  ctaLabel: string;
  ctaUrl: string;
  secondaryNoteHtml?: string;
  appUrl: string;
}): string {
  const brandName = escapeHtml(SITE_CONFIG.brand.name);
  const logoUrl = `${options.appUrl.replace(/\/$/, '')}${SITE_CONFIG.assets.logoIcon}`;
  const supportEmail = escapeHtml(SITE_CONFIG.contact.email);
  const cityState = escapeHtml(SITE_CONFIG.contact.cityState);

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(options.heading)}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#F8F8F7;font-family:'Plus Jakarta Sans',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1C1917;line-height:1.6;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">
      ${escapeHtml(options.preheader)}
    </div>
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background-color:#F8F8F7;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width:580px;background-color:#FFFFFF;border:1px solid #E7E5E4;border-radius:16px;overflow:hidden;">
            <tr>
              <td style="padding:24px 32px;background-color:#1C1917;border-bottom:3px solid #B45309;">
                <table role="presentation" cellpadding="0" cellspacing="0" width="100%">
                  <tr>
                    <td style="vertical-align:middle;">
                      <img src="${escapeHtml(logoUrl)}" width="34" height="34" alt="${brandName}" style="display:inline-block;vertical-align:middle;border-radius:8px;margin-right:12px;" />
                      <span style="display:inline-block;vertical-align:middle;font-size:18px;font-weight:700;color:#FAF9F6;letter-spacing:-0.01em;">
                        ${brandName}
                      </span>
                    </td>
                    <td align="right" style="vertical-align:middle;font-size:12px;color:#D6D3D1;">
                      ${cityState}
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding:32px 32px 24px 32px;">
                <p style="margin:0 0 8px 0;font-size:12px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:#B45309;">
                  ${escapeHtml(options.eyebrow)}
                </p>
                <h1 style="margin:0 0 16px 0;font-size:24px;line-height:1.3;font-weight:700;color:#1C1917;">
                  ${escapeHtml(options.heading)}
                </h1>
                <div style="font-size:16px;line-height:1.65;color:#44403C;">
                  ${options.bodyHtml}
                </div>
                <table role="presentation" cellpadding="0" cellspacing="0" style="margin:26px 0 18px 0;">
                  <tr>
                    <td style="border-radius:10px;background-color:#B45309;">
                      <a href="${escapeHtml(options.ctaUrl)}" style="display:inline-block;padding:13px 24px;font-size:15px;font-weight:600;color:#FFFFFF;text-decoration:none;border-radius:10px;">
                        ${escapeHtml(options.ctaLabel)}
                      </a>
                    </td>
                  </tr>
                </table>
                ${
                  options.secondaryNoteHtml
                    ? `<div style="margin-top:16px;padding:14px 16px;background-color:#FAF9F6;border:1px solid #E7E5E4;border-radius:12px;font-size:14px;line-height:1.55;color:#57534E;">${options.secondaryNoteHtml}</div>`
                    : ''
                }
              </td>
            </tr>
            <tr>
              <td style="padding:20px 32px 26px 32px;background-color:#FAF9F6;border-top:1px solid #E7E5E4;font-size:12px;line-height:1.6;color:#78716C;">
                <p style="margin:0 0 6px 0;color:#44403C;font-weight:600;">
                  ${brandName} · ${cityState}
                </p>
                <p style="margin:0;">
                  Questions about pricing a build or your account? Reply directly to
                  <a href="mailto:${supportEmail}" style="color:#92400E;text-decoration:underline;">${supportEmail}</a>.
                </p>
                <p style="margin:8px 0 0 0;">
                  <a href="${escapeHtml(options.appUrl)}/pricing" style="color:#78716C;text-decoration:underline;">Plans</a>
                  &nbsp;&middot;&nbsp;
                  <a href="${escapeHtml(options.appUrl)}/privacy" style="color:#78716C;text-decoration:underline;">Privacy</a>
                  &nbsp;&middot;&nbsp;
                  <a href="${escapeHtml(options.appUrl)}/terms" style="color:#78716C;text-decoration:underline;">Terms</a>
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

export function renderLifecycleEmail(
  key: LifecycleEmailKey,
  params: TemplateParams = {}
): RenderedLifecycleEmail {
  const appUrl = (params.appUrl || SITE_CONFIG.canonicalOrigin).replace(/\/$/, '');
  const makerName = (params.makerName || 'there').trim();
  const safeName = escapeHtml(makerName);
  const shopName = (params.shopName || 'your woodshop').trim();
  const safeShop = escapeHtml(shopName);
  const endDateLabel = formatReadableDate(params.trialEndsDateLabel);
  const safeEndDate = escapeHtml(endDateLabel);

  const trialDays = PLAN_LIMITS.trial.durationDays;
  const trialAi = PLAN_LIMITS.trial.aiUsesCap;
  const proMonthly = PLAN_LIMITS.pro.monthlyPriceUsd;
  const proAnnual = PLAN_LIMITS.pro.annualPriceUsd;
  const proAi = PLAN_LIMITS.pro.monthlyAiUsesCap;
  const freeItems = PLAN_LIMITS.free.maxActiveItems;
  const freeAi = PLAN_LIMITS.free.oneTimeAiUses;

  switch (key) {
    case 'welcome': {
      const subject = `Welcome to ${SITE_CONFIG.brand.name} — ready to price your next build`;
      const preheader = 'Set your hourly rate once, snap a workbench photo, and price across all 4 channels.';
      const bodyHtml = `
        <p style="margin:0 0 14px 0;">Hi ${safeName},</p>
        <p style="margin:0 0 14px 0;">
          Welcome to <strong>${escapeHtml(SITE_CONFIG.brand.name)}</strong>. Your private pricing workspace for <strong>${safeShop}</strong> is ready whenever you step into the shop.
        </p>
        <p style="margin:0 0 12px 0;">Here are three quick ways makers get value in their first 5 minutes:</p>
        <ul style="margin:0 0 14px 0;padding-left:20px;">
          <li style="margin-bottom:8px;"><strong>Set your hourly shop rate & buffers</strong> once in Shop Settings so every build starts with honest math.</li>
          <li style="margin-bottom:8px;"><strong>Snap a photo of a finished piece</strong> to get realistic US comp ranges and a ready-to-paste listing draft.</li>
          <li><strong>Compare 4 selling channels side-by-side</strong> — Facebook Marketplace, Craft Fairs, Shipped (Etsy / Amazon Handmade / your site), and Bundles.</li>
        </ul>
      `;
      const secondaryNoteHtml = `<strong>Tip:</strong> Install ${escapeHtml(SITE_CONFIG.brand.name)} to your phone home screen from Settings so your prices and craft-fair sheet open right at the show booth, even with weak cell service.`;
      const text = [
        `Hi ${makerName},`,
        '',
        `Welcome to ${SITE_CONFIG.brand.name}. Your private pricing workspace for ${shopName} is ready.`,
        '',
        'Three quick wins in your first 5 minutes:',
        '1. Set your hourly shop rate and channel buffers once in Shop Settings.',
        '2. Snap a photo of a finished piece for realistic US comp ranges and a copy-ready listing draft.',
        '3. Compare tailored prices for Facebook Marketplace, Craft Fairs, Shipped orders (Etsy, Amazon Handmade, your own site), and Bundles.',
        '',
        `Open your workshop: ${appUrl}/estimator`,
        '',
        `Questions? Reply to ${SITE_CONFIG.contact.email}.`,
        `${SITE_CONFIG.brand.name} · ${SITE_CONFIG.contact.cityState}`,
      ].join('\n');

      return {
        key,
        label: '1. Welcome Email',
        triggerDescription: 'Sent immediately when a maker signs up and verifies their account.',
        subject,
        preheader,
        html: buildBrandedShell({
          preheader,
          eyebrow: 'Welcome to the Workshop',
          heading: `Your ${SITE_CONFIG.brand.name} workshop is open`,
          bodyHtml,
          ctaLabel: 'Price Your First Piece',
          ctaUrl: `${appUrl}/estimator`,
          secondaryNoteHtml,
          appUrl,
        }),
        text,
      };
    }

    case 'trial_started': {
      const subject = `Your ${trialDays}-day Pro trial is active (${trialAi} AI uses, no card needed)`;
      const preheader = `Full Workshop Pro access through ${endDateLabel} with zero credit card on file.`;
      const bodyHtml = `
        <p style="margin:0 0 14px 0;">Hi ${safeName},</p>
        <p style="margin:0 0 14px 0;">
          Your <strong>${trialDays}-day Workshop Pro free trial</strong> is now active through <strong>${safeEndDate}</strong> — no credit card required, and zero surprise renewals.
        </p>
        <p style="margin:0 0 10px 0;"><strong>What is unlocked during your trial:</strong></p>
        <ul style="margin:0 0 14px 0;padding-left:20px;">
          <li style="margin-bottom:8px;"><strong>${trialAi} AI photo & listing uses</strong> to analyze your builds and draft buyer-ready descriptions.</li>
          <li style="margin-bottom:8px;"><strong>Unlimited saved pieces</strong> with thumbnails, seasonal folders, and 4-channel pricing sheets.</li>
          <li><strong>Printable craft-show pricing sheets</strong> plus local price comp & booth overhead tracking.</li>
        </ul>
        <p style="margin:0;">
          On Day 8, if you decide not to upgrade, your account will quietly return to the Free Tier and <strong>every piece you saved stays completely safe</strong>.
        </p>
      `;
      const secondaryNoteHtml = `<strong>No pressure, ever:</strong> If Pro earns its keep in your shop, you can upgrade anytime for $${proMonthly}/month or $${proAnnual}/year (save $${PLAN_LIMITS.pro.annualSavingsUsd}/year) with ${proAi} monthly AI uses.`;
      const text = [
        `Hi ${makerName},`,
        '',
        `Your ${trialDays}-day Workshop Pro free trial is active through ${endDateLabel} — no credit card required.`,
        '',
        'What is unlocked during your trial:',
        `- ${trialAi} AI photo & listing uses`,
        '- Unlimited saved pieces with thumbnails and seasonal collections',
        '- Printable craft-show price sheets and local comp logs',
        '',
        'On Day 8, your account automatically returns to the Free Tier with zero charges and all of your saved work kept safe.',
        '',
        `Start estimating: ${appUrl}/estimator`,
        `Compare plans anytime: ${appUrl}/pricing`,
        '',
        `${SITE_CONFIG.brand.name} · ${SITE_CONFIG.contact.cityState}`,
      ].join('\n');

      return {
        key,
        label: '2. 7-Day Pro Trial Started',
        triggerDescription: 'Sent immediately when the no-card 7-day Pro trial starts.',
        subject,
        preheader,
        html: buildBrandedShell({
          preheader,
          eyebrow: '7-Day Pro Trial Unlocked',
          heading: 'Full Workshop Pro access — no card required',
          bodyHtml,
          ctaLabel: 'Open AI Photo Estimator',
          ctaUrl: `${appUrl}/estimator`,
          secondaryNoteHtml,
          appUrl,
        }),
        text,
      };
    }

    case 'trial_ending_soon': {
      const subject = `2 days left in your ${SITE_CONFIG.brand.name} Pro trial`;
      const preheader = 'A quick heads-up before Day 8 — no card will be charged, and your saved pieces stay safe.';
      const bodyHtml = `
        <p style="margin:0 0 14px 0;">Hi ${safeName},</p>
        <p style="margin:0 0 14px 0;">
          Just a friendly heads-up: you have <strong>2 days left</strong> in your ${trialDays}-day Workshop Pro trial (ending <strong>${safeEndDate}</strong>).
        </p>
        <p style="margin:0 0 14px 0;">
          Because we never asked for a credit card, <strong>nothing will be billed automatically</strong>. On Day 8 your workshop will gently move to the Free Tier (up to ${freeItems} active items, ${freeAi} one-time AI uses), and every piece you priced stays right where you left it.
        </p>
        <p style="margin:0;">
          If you have an upcoming craft fair or a full bench of online listings, Workshop Pro keeps unlimited active pieces and ${proAi} monthly AI uses running for <strong>$${proMonthly}/month</strong> or <strong>$${proAnnual}/year</strong> (saving $${PLAN_LIMITS.pro.annualSavingsUsd}/year).
        </p>
      `;
      const secondaryNoteHtml = `Already upgraded? You can ignore this message — we automatically cancel scheduled reminders as soon as you switch to Pro.`;
      const text = [
        `Hi ${makerName},`,
        '',
        `Quick heads-up: you have 2 days left in your ${trialDays}-day Workshop Pro trial (ending ${endDateLabel}).`,
        '',
        'No credit card is on file, so nothing will be charged. On Day 8 your account moves gently back to the Free Tier and all of your saved pieces stay safe.',
        '',
        `Want to keep unlimited active pieces and ${proAi} monthly AI uses? Upgrade anytime for $${proMonthly}/month or $${proAnnual}/year (save $${PLAN_LIMITS.pro.annualSavingsUsd}/yr):`,
        `${appUrl}/settings`,
        '',
        `${SITE_CONFIG.brand.name} · ${SITE_CONFIG.contact.cityState}`,
      ].join('\n');

      return {
        key,
        label: '3. Trial Ending Soon (Day 5)',
        triggerDescription: 'Auto-scheduled for Day 5 via Resend; auto-canceled if the maker upgrades early.',
        subject,
        preheader,
        html: buildBrandedShell({
          preheader,
          eyebrow: 'Friendly Trial Heads-Up',
          heading: 'Two days left in your Pro trial',
          bodyHtml,
          ctaLabel: 'Review Plan Options',
          ctaUrl: `${appUrl}/settings`,
          secondaryNoteHtml,
          appUrl,
        }),
        text,
      };
    }

    case 'returned_to_free': {
      const subject = `Welcome back to the ${SITE_CONFIG.brand.name} Free Tier — your saved work is safe`;
      const preheader = 'Your 7-day trial ended with zero charges. Every saved piece stays accessible in your workshop.';
      const bodyHtml = `
        <p style="margin:0 0 14px 0;">Hi ${safeName},</p>
        <p style="margin:0 0 14px 0;">
          Your ${trialDays}-day Workshop Pro trial has wrapped up, and your account has smoothly returned to our <strong>$0 Free Tier</strong> — zero charges, zero surprises.
        </p>
        <p style="margin:0 0 14px 0;">
          <strong>Every piece, photo thumbnail, and price sheet you created is completely safe.</strong> You can still open, review, copy listing drafts, and adjust your shop math anytime.
        </p>
        <p style="margin:0;">
          Whenever your shop catalog grows past ${freeItems} active pieces or you want ${proAi} monthly AI photo & listing estimates for fair season, Workshop Pro is waiting at <strong>$${proMonthly}/month</strong> or <strong>$${proAnnual}/year</strong>.
        </p>
      `;
      const secondaryNoteHtml = `<strong>Still deciding?</strong> Use the Free Tier as long as you like — we built ${escapeHtml(SITE_CONFIG.brand.name)} to respect independent woodworkers, not lock away your hard work.`;
      const text = [
        `Hi ${makerName},`,
        '',
        `Your ${trialDays}-day Workshop Pro trial has wrapped up, and your account is now on our $0 Free Tier — with zero charges.`,
        '',
        'Every saved piece, thumbnail, and 4-channel price sheet you built is completely safe and accessible.',
        '',
        `Whenever you are ready for unlimited active pieces and ${proAi} monthly AI uses, you can upgrade to Workshop Pro ($${proMonthly}/month or $${proAnnual}/year):`,
        `${appUrl}/settings`,
        '',
        `Open your workshop: ${appUrl}/dashboard`,
        '',
        `${SITE_CONFIG.brand.name} · ${SITE_CONFIG.contact.cityState}`,
      ].join('\n');

      return {
        key,
        label: '4. Welcome Back to Free Tier (Day 8)',
        triggerDescription: 'Auto-scheduled for Day 8 via Resend; reassures saved work is safe and auto-cancels on early upgrade.',
        subject,
        preheader,
        html: buildBrandedShell({
          preheader,
          eyebrow: 'Your Saved Work Is Safe',
          heading: 'Welcome back to the Free Tier',
          bodyHtml,
          ctaLabel: 'Open Your Saved Pieces',
          ctaUrl: `${appUrl}/items`,
          secondaryNoteHtml,
          appUrl,
        }),
        text,
      };
    }
  }
}

export const ALL_LIFECYCLE_EMAIL_KEYS: LifecycleEmailKey[] = [
  'welcome',
  'trial_started',
  'trial_ending_soon',
  'returned_to_free',
];
