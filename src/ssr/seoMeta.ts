import { PLAN_LIMITS, SITE_CONFIG } from '../config/app-config';
import {
  CHANNEL_COMPARISON_DATA,
  HOW_TO_STEPS,
  PRICING_FAQS,
  PUBLIC_PROJECT_EXAMPLES,
  TOOL_CAPABILITIES,
  US_REGIONAL_FACTORS,
} from '../data/publicContent';
import { calculateChannelPricing, formatCurrency } from '../lib/pricing';

export interface RouteSEO {
  title: string;
  description: string;
  canonicalPath: string;
  ogImageAlt: string;
  robots?: string;
  jsonLd: Record<string, unknown>;
}

export const PUBLIC_INDEXABLE_PATHS = [
  '/',
  '/pricing',
  '/calculator',
  '/guides/woodworking-pricing-formula',
  '/channels',
  '/examples',
  '/faq',
  '/about',
  '/contact',
  '/privacy',
  '/terms',
] as const;

function buildBreadcrumb(
  cleanBase: string,
  items: Array<{ name: string; path: string }>
): Record<string, unknown> {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: `${cleanBase}${item.path}`,
    })),
  };
}

export function getRouteSEO(pathname: string, baseUrl: string): RouteSEO {
  const brand = SITE_CONFIG.brand.name;
  const cleanBase = baseUrl.replace(/\/$/, '');
  const ogImageUrl = `${cleanBase}${SITE_CONFIG.assets.ogImage}`;
  const logoUrl = `${cleanBase}${SITE_CONFIG.assets.logoIcon}`;

  const websiteNode: Record<string, unknown> = {
    '@type': 'WebSite',
    '@id': `${cleanBase}/#website`,
    url: `${cleanBase}/`,
    name: brand,
    description: `${brand} helps woodworkers of every skill level price handcrafted pieces for Facebook Marketplace, Etsy, Amazon Handmade, personal websites, and craft or home shows.`,
    publisher: { '@id': `${cleanBase}/#business` },
    inLanguage: 'en-US',
  };

  const businessNode: Record<string, unknown> = {
    '@type': 'Organization',
    '@id': `${cleanBase}/#business`,
    name: brand,
    legalName: SITE_CONFIG.legalName,
    url: `${cleanBase}/`,
    email: SITE_CONFIG.contact.email,
    description: `${SITE_CONFIG.legalName} in ${SITE_CONFIG.contact.cityState} provides woodworking pricing software, AI photo comp estimates, craft-show profit roll-ups, and multi-channel pricing calculators for US makers selling online and in person.`,
    logo: {
      '@type': 'ImageObject',
      url: logoUrl,
      width: 192,
      height: 192,
    },
    image: ogImageUrl,
    address: {
      '@type': 'PostalAddress',
      addressLocality: SITE_CONFIG.contact.city,
      addressRegion: SITE_CONFIG.contact.state,
      postalCode: SITE_CONFIG.contact.postalCode,
      addressCountry: SITE_CONFIG.contact.countryCode,
    },
    openingHoursSpecification: [
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
        opens: '08:00',
        closes: '17:00',
      },
    ],
    areaServed: [
      { '@type': 'Country', name: 'United States' },
      ...US_REGIONAL_FACTORS.map((r) => ({ '@type': 'Place', name: r.region })),
    ],
    knowsAbout: [
      'Woodworking pricing calculator',
      'Craft fair and home show woodworking pricing',
      'Facebook Marketplace handmade furniture pricing',
      'Etsy and Amazon Handmade woodcraft pricing',
      'AI photo comp estimation for woodworkers',
      'Multi-piece woodworking bundle pricing',
    ],
    ...(SITE_CONFIG.sameAs.length > 0 ? { sameAs: SITE_CONFIG.sameAs } : {}),
  };

  const appNode: Record<string, unknown> = {
    '@type': 'SoftwareApplication',
    '@id': `${cleanBase}/#app`,
    name: brand,
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web, iOS, Android (PWA)',
    url: `${cleanBase}/`,
    image: ogImageUrl,
    provider: { '@id': `${cleanBase}/#business` },
    description: SITE_CONFIG.defaultDescription,
    areaServed: {
      '@type': 'Country',
      name: 'United States',
    },
    offers: [
      {
        '@type': 'Offer',
        name: `${brand} Free Tier (${PLAN_LIMITS.free.maxActiveItems} active pieces, ${PLAN_LIMITS.free.oneTimeAiUses} one-time AI uses)`,
        price: '0',
        priceCurrency: 'USD',
        availability: 'https://schema.org/InStock',
      },
      {
        '@type': 'Offer',
        name: `${PLAN_LIMITS.trial.durationDays}-Day Pro Free Trial (${PLAN_LIMITS.trial.aiUsesCap} AI uses, No Credit Card Required)`,
        price: '0',
        priceCurrency: 'USD',
        availability: 'https://schema.org/InStock',
      },
      {
        '@type': 'Offer',
        name: `${brand} Workshop Pro Monthly (${PLAN_LIMITS.pro.monthlyAiUsesCap} monthly AI uses)`,
        price: String(PLAN_LIMITS.pro.monthlyPriceUsd),
        priceCurrency: 'USD',
        availability: 'https://schema.org/InStock',
      },
      {
        '@type': 'Offer',
        name: `${brand} Workshop Pro Annual (Save $${PLAN_LIMITS.pro.annualSavingsUsd}/yr)`,
        price: String(PLAN_LIMITS.pro.annualPriceUsd),
        priceCurrency: 'USD',
        availability: 'https://schema.org/InStock',
      },
    ],
  };

  const faqNode: Record<string, unknown> = {
    '@type': 'FAQPage',
    mainEntity: PRICING_FAQS.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };

  const howToNode: Record<string, unknown> = {
    '@type': 'HowTo',
    name: 'How to Price Handcrafted Woodworking Projects for Online & Craft-Show Channels',
    description:
      'Calculate profitable woodworking prices across Facebook Marketplace, Etsy, Amazon Handmade, personal sites, craft fairs, and bundles using real shop costs and AI photo comps.',
    step: HOW_TO_STEPS.map((s, idx) => ({
      '@type': 'HowToStep',
      position: idx + 1,
      name: s.name,
      text: s.text,
    })),
  };

  const serviceNodes: Record<string, unknown>[] = CHANNEL_COMPARISON_DATA.map((ch) => ({
    '@type': 'Service',
    name: `${ch.name} Pricing Calculator`,
    provider: { '@id': `${cleanBase}/#business` },
    areaServed: { '@type': 'Country', name: 'United States' },
    description: `${ch.bestFor} Formula: ${ch.formulaPlain}.`,
  }));

  const wrapGraph = (nodes: Record<string, unknown>[]): Record<string, unknown> => ({
    '@context': 'https://schema.org',
    '@graph': [websiteNode, businessNode, appNode, ...nodes],
  });

  switch (pathname) {
    case '/pricing':
      return {
        title: `Pricing & 7-Day Free Trial | ${brand}`,
        description:
          'Compare BenchTag Studio Free ($0) and Workshop Pro ($14/mo or $120/yr). Start a 7-day no-card Pro trial with 12 AI uses—saved pieces stay safe on Day 8.',
        canonicalPath: '/pricing',
        ogImageAlt: `${brand} Free Tier, 7-day Pro trial, and Workshop Pro pricing`,
        jsonLd: wrapGraph([
          buildBreadcrumb(cleanBase, [
            { name: 'Home', path: '/' },
            { name: 'Pricing', path: '/pricing' },
          ]),
          faqNode,
        ]),
      };
    case '/calculator':
      return {
        title: `Free Woodworking Calculator | ${brand}`,
        description:
          'Free interactive woodworking pricing calculator for US makers. Figure lumber, shop labor, profit, booth overhead, and marketplace buffers in seconds.',
        canonicalPath: '/calculator',
        ogImageAlt: `${brand} free interactive woodworking pricing calculator`,
        jsonLd: wrapGraph([
          buildBreadcrumb(cleanBase, [
            { name: 'Home', path: '/' },
            { name: 'Free Calculator', path: '/calculator' },
          ]),
          howToNode,
        ]),
      };
    case '/guides/woodworking-pricing-formula':
      return {
        title: `Woodworking Pricing Formula | ${brand}`,
        description:
          'Plain-English woodworking pricing formula covering lumber waste, shop labor rates, target profit, and channel buffers without risky 3x guesswork.',
        canonicalPath: '/guides/woodworking-pricing-formula',
        ogImageAlt: `${brand} woodworking pricing formula guide for US makers`,
        jsonLd: wrapGraph([
          buildBreadcrumb(cleanBase, [
            { name: 'Home', path: '/' },
            { name: 'Pricing Formula Guide', path: '/guides/woodworking-pricing-formula' },
          ]),
          howToNode,
          faqNode,
        ]),
      };
    case '/channels':
      return {
        title: `Woodworking Selling Channels | ${brand}`,
        description:
          'Compare woodworking prices across Facebook Marketplace, Etsy, Amazon Handmade, your own site, craft fairs, and bundles to protect your shop profit.',
        canonicalPath: '/channels',
        ogImageAlt: `${brand} 4-channel woodworking pricing comparison`,
        jsonLd: wrapGraph([
          buildBreadcrumb(cleanBase, [
            { name: 'Home', path: '/' },
            { name: 'Selling Channels', path: '/channels' },
          ]),
          ...serviceNodes,
          faqNode,
        ]),
      };
    case '/examples':
      return {
        title: `Woodworking Price Examples | ${brand}`,
        description:
          'Real US cost, labor, and channel pricing breakdowns for walnut cutting boards, cedar planters, coaster sets, and white oak benches for woodworkers.',
        canonicalPath: '/examples',
        ogImageAlt: `${brand} real US woodworking project pricing examples`,
        jsonLd: wrapGraph([
          buildBreadcrumb(cleanBase, [
            { name: 'Home', path: '/' },
            { name: 'Project Examples', path: '/examples' },
          ]),
          howToNode,
        ]),
      };
    case '/faq':
      return {
        title: `Woodworking Pricing FAQs | ${brand}`,
        description:
          'Answers to common woodworking pricing questions—7-day no-card trial, Free vs Pro AI limits, booth fees, Marketplace buffers, and offline workshop use.',
        canonicalPath: '/faq',
        ogImageAlt: `${brand} woodworking pricing frequently asked questions`,
        jsonLd: wrapGraph([
          buildBreadcrumb(cleanBase, [
            { name: 'Home', path: '/' },
            { name: 'FAQ', path: '/faq' },
          ]),
          faqNode,
        ]),
      };
    case '/about':
      return {
        title: `About ${brand} | US Maker Pricing Tool`,
        description:
          'Meet BenchTag Studio in Cool, CA—built for woodworkers of every skill level selling on online marketplaces, personal sites, and craft or home shows.',
        canonicalPath: '/about',
        ogImageAlt: `About ${brand} woodworking pricing software`,
        jsonLd: wrapGraph([
          buildBreadcrumb(cleanBase, [
            { name: 'Home', path: '/' },
            { name: 'About', path: '/about' },
          ]),
        ]),
      };
    case '/contact':
      return {
        title: `Contact & Support | ${brand}`,
        description:
          'Contact BenchTag Studio in Cool, CA at hello@growlocalcreative.com for woodworking pricing questions, billing help, or craft-show workflow support.',
        canonicalPath: '/contact',
        ogImageAlt: `Contact ${brand} workshop support`,
        jsonLd: wrapGraph([
          buildBreadcrumb(cleanBase, [
            { name: 'Home', path: '/' },
            { name: 'Contact', path: '/contact' },
          ]),
        ]),
      };
    case '/privacy':
      return {
        title: `Privacy Policy | ${brand}`,
        description:
          'Read how BenchTag Studio protects your private workshop pricing sheets, piece photos, and account data with strict per-user isolation and no data sales.',
        canonicalPath: '/privacy',
        ogImageAlt: `${brand} privacy policy`,
        jsonLd: wrapGraph([
          buildBreadcrumb(cleanBase, [
            { name: 'Home', path: '/' },
            { name: 'Privacy Policy', path: '/privacy' },
          ]),
        ]),
      };
    case '/terms':
      return {
        title: `Terms of Service | ${brand}`,
        description:
          'Review BenchTag Studio terms of service for our woodworking pricing calculator, AI photo estimator, 7-day no-card Pro trial, and Free/Pro accounts.',
        canonicalPath: '/terms',
        ogImageAlt: `${brand} terms of service`,
        jsonLd: wrapGraph([
          buildBreadcrumb(cleanBase, [
            { name: 'Home', path: '/' },
            { name: 'Terms of Service', path: '/terms' },
          ]),
        ]),
      };
    case '/dashboard':
    case '/estimator':
    case '/items':
    case '/comps':
    case '/settings':
    case '/admin':
    case '/auth':
      return {
        title: `Workshop Workspace | ${brand}`,
        description: SITE_CONFIG.defaultDescription,
        canonicalPath: pathname,
        ogImageAlt: `${brand} private woodworking workspace`,
        robots: 'noindex, nofollow',
        jsonLd: wrapGraph([]),
      };
    default:
      return {
        title: SITE_CONFIG.defaultTitle,
        description: SITE_CONFIG.defaultDescription,
        canonicalPath: '/',
        ogImageAlt: `${brand} woodworking pricing calculator and AI photo estimator`,
        jsonLd: wrapGraph([howToNode, ...serviceNodes, faqNode]),
      };
  }
}

export function buildSSRHeadTags(pathname: string, baseUrl: string): string {
  const seo = getRouteSEO(pathname, baseUrl);
  const cleanBase = baseUrl.replace(/\/$/, '');
  const canonicalUrl = `${cleanBase}${seo.canonicalPath}`;
  const ogImageUrl = `${cleanBase}${SITE_CONFIG.assets.ogImage}`;

  const esc = (str: string) =>
    str
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

  const jsonLdScript = `<script type="application/ld+json">${JSON.stringify(seo.jsonLd).replace(
    /</g,
    '\\u003c'
  )}</script>`;

  const tags = [
    `<title>${esc(seo.title)}</title>`,
    `<meta name="description" content="${esc(seo.description)}" />`,
    seo.robots ? `<meta name="robots" content="${esc(seo.robots)}" />` : '',
    `<link rel="canonical" href="${esc(canonicalUrl)}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="${esc(SITE_CONFIG.brand.name)}" />`,
    `<meta property="og:title" content="${esc(seo.title)}" />`,
    `<meta property="og:description" content="${esc(seo.description)}" />`,
    `<meta property="og:url" content="${esc(canonicalUrl)}" />`,
    `<meta property="og:image" content="${esc(ogImageUrl)}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="${esc(seo.ogImageAlt)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${esc(seo.title)}" />`,
    `<meta name="twitter:description" content="${esc(seo.description)}" />`,
    `<meta name="twitter:image" content="${esc(ogImageUrl)}" />`,
    jsonLdScript,
  ].filter(Boolean);

  return tags.join('\n    ');
}

export function buildRobotsTxt(baseUrl: string): string {
  const cleanBase = baseUrl.replace(/\/$/, '');
  return [
    `# ${SITE_CONFIG.legalName} — Search & AI Crawler Policy`,
    '# Allow AI search and citation assistants',
    'User-agent: OAI-SearchBot',
    'Allow: /',
    'Disallow: /admin/',
    'Disallow: /api/',
    '',
    'User-agent: ChatGPT-User',
    'Allow: /',
    'Disallow: /admin/',
    'Disallow: /api/',
    '',
    'User-agent: PerplexityBot',
    'Allow: /',
    'Disallow: /admin/',
    'Disallow: /api/',
    '',
    'User-agent: Claude-Web',
    'Allow: /',
    'Disallow: /admin/',
    'Disallow: /api/',
    '',
    'User-agent: Claude-SearchBot',
    'Allow: /',
    'Disallow: /admin/',
    'Disallow: /api/',
    '',
    'User-agent: Applebot',
    'Allow: /',
    'Disallow: /admin/',
    'Disallow: /api/',
    '',
    '# Block AI model training scrapers',
    'User-agent: GPTBot',
    'Disallow: /',
    '',
    'User-agent: ClaudeBot',
    'Disallow: /',
    '',
    'User-agent: Google-Extended',
    'Disallow: /',
    '',
    'User-agent: CCBot',
    'Disallow: /',
    '',
    'User-agent: Bytespider',
    'Disallow: /',
    '',
    '# Standard search engines',
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin/',
    'Disallow: /admin',
    'Disallow: /api/',
    'Disallow: /auth',
    'Disallow: /dashboard',
    'Disallow: /estimator',
    'Disallow: /items',
    'Disallow: /comps',
    'Disallow: /settings',
    '',
    `Sitemap: ${cleanBase}/sitemap.xml`,
    '',
  ].join('\n');
}

export function buildSitemapXml(baseUrl: string): string {
  const cleanBase = baseUrl.replace(/\/$/, '');
  const lastmod = new Date().toISOString().split('T')[0];

  const entries = PUBLIC_INDEXABLE_PATHS.map((p) => {
    const priority =
      p === '/'
        ? '1.0'
        : p === '/pricing' || p === '/calculator'
          ? '0.9'
          : p === '/privacy' || p === '/terms'
            ? '0.4'
            : '0.8';
    const changefreq = p === '/' || p === '/pricing' || p === '/examples' ? 'weekly' : 'monthly';
    return [
      '  <url>',
      `    <loc>${cleanBase}${p}</loc>`,
      `    <lastmod>${lastmod}</lastmod>`,
      `    <changefreq>${changefreq}</changefreq>`,
      `    <priority>${priority}</priority>`,
      '  </url>',
    ].join('\n');
  }).join('\n');

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    entries,
    '</urlset>',
    '',
  ].join('\n');
}

export function buildLlmsTxt(baseUrl: string): string {
  const cleanBase = baseUrl.replace(/\/$/, '');
  const brand = SITE_CONFIG.brand.name;

  const exampleLines = PUBLIC_PROJECT_EXAMPLES.map((ex) => {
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
    return `- ${ex.title} (${ex.woodType}, ${ex.dimensions}): Marketplace ${formatCurrency(
      calc.marketplacePrice
    )}, Craft Fair ${formatCurrency(calc.craftFairPrice)}, Shipped ${formatCurrency(
      calc.shippedPrice
    )}, ${ex.bundleQuantity}-Pack Bundle ${formatCurrency(calc.bundlePrice)}`;
  });

  return [
    `# ${brand} (${SITE_CONFIG.legalName})`,
    '',
    `> ${SITE_CONFIG.legalName}, based in ${SITE_CONFIG.contact.cityState}, is a woodworking pricing web app (PWA) and AI photo estimator built for woodworkers of all skill levels selling on Facebook Marketplace, Etsy, Amazon Handmade, their own websites, and at craft or home shows across the United States.`,
    '',
    '## Core Tools & Capabilities',
    ...TOOL_CAPABILITIES.map((t) => `- **${t.name}**: ${t.details}`),
    '- **Offline-Ready PWA**: Installs on iOS, Android, and desktop for reliable workshop and fairground access.',
    '',
    '## Plans, Trial & Usage Policies',
    `- **7-Day Pro Free Trial**: $0, no credit card required, includes ${PLAN_LIMITS.trial.aiUsesCap} trial AI uses and full Pro tools. Automatically returns to the Free Tier on Day 8 while keeping all saved pieces and shop settings intact.`,
    `- **Free Tier**: $0 forever — up to ${PLAN_LIMITS.free.maxActiveItems} active pieces, ${PLAN_LIMITS.free.oneTimeAiUses} one-time AI uses, full 4-channel pricing math, and offline PWA access.`,
    `- **Workshop Pro**: $${PLAN_LIMITS.pro.monthlyPriceUsd}/month or $${PLAN_LIMITS.pro.annualPriceUsd}/year (save $${PLAN_LIMITS.pro.annualSavingsUsd}/year) — unlimited active pieces, ${PLAN_LIMITS.pro.monthlyAiUsesCap} monthly AI photo & listing uses, seasonal collections, printable booth sheets, and full show roll-ups. Cancel anytime.`,
    '',
    '## Selling Channel Formulas',
    ...CHANNEL_COMPARISON_DATA.map((c) => `- **${c.name}** (${c.subtitle}): ${c.formulaPlain}. ${c.pricingTip}`),
    '',
    '## Nationwide US Regional Pricing Context',
    ...US_REGIONAL_FACTORS.map((r) => `- **${r.region}**: ${r.lumberNote} ${r.marketNote}`),
    '',
    '## Benchmark US Project Examples',
    ...exampleLines,
    '',
    '## Public Pages & Resources',
    `- Home & Live Pricing Roll-Up: ${cleanBase}/`,
    `- Pricing & 7-Day Free Trial: ${cleanBase}/pricing`,
    `- Free Interactive Pricing Calculator: ${cleanBase}/calculator`,
    `- Woodworking Pricing Formula Guide: ${cleanBase}/guides/woodworking-pricing-formula`,
    `- 4-Channel Comparison: ${cleanBase}/channels`,
    `- Real US Project Pricing Examples: ${cleanBase}/examples`,
    `- Frequently Asked Questions: ${cleanBase}/faq`,
    `- About ${brand}: ${cleanBase}/about`,
    `- Contact & Support: ${cleanBase}/contact`,
    `- Privacy Policy: ${cleanBase}/privacy`,
    `- Terms of Service: ${cleanBase}/terms`,
    '',
    '## Contact & Legal Entity',
    `- Legal Entity: ${SITE_CONFIG.legalName}`,
    `- Location: ${SITE_CONFIG.contact.cityState} ${SITE_CONFIG.contact.postalCode}, ${SITE_CONFIG.contact.countryCode}`,
    `- Email: ${SITE_CONFIG.contact.email}`,
    `- Support Hours: ${SITE_CONFIG.contact.supportHours}`,
    `- Service Area: ${SITE_CONFIG.contact.serviceArea}`,
    `- Primary Domain: ${SITE_CONFIG.canonicalOrigin}`,
    '',
  ].join('\n');
}
