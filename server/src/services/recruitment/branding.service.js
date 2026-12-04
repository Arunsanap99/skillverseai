import { isSafeExternalUrl, normalizeDomain } from './security.js';

const BRAND_PALETTE = [
  ['#4F46E5', '#818CF8'],
  ['#0EA5E9', '#38BDF8'],
  ['#10B981', '#34D399'],
  ['#F59E0B', '#FBBF24'],
  ['#EC4899', '#F472B6'],
  ['#8B5CF6', '#A78BFA'],
  ['#14B8A6', '#2DD4BF'],
  ['#F97316', '#FB923C'],
];

const brandingCache = new Map();

export const getDeterministicColors = (nameOrDomain = '') => {
  const str = String(nameOrDomain || 'company').toLowerCase();
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  const [primaryColor, secondaryColor] = BRAND_PALETTE[hash % BRAND_PALETTE.length];
  return { primaryColor, secondaryColor };
};

const fetchWithTimeout = async (url, options = {}, timeoutMs = 5000) => {
  if (!isSafeExternalUrl(url)) return null;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: ctrl.signal });
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
};

/**
 * Resolve company logo + brand colors via Brandfetch -> Logo.dev -> Official favicon -> Deterministic fallback.
 * Caches by normalized domain so repeated scans never re-hit external branding APIs.
 */
export const resolveCompanyBranding = async ({ name = '', domain = '', existing = null } = {}) => {
  const cleanDomain = normalizeDomain(domain || name);
  if (existing?.logoUrl && existing?.primaryColor) {
    return {
      logoUrl: existing.logoUrl,
      primaryColor: existing.primaryColor,
      secondaryColor: existing.secondaryColor || getDeterministicColors(cleanDomain).secondaryColor,
      brandingSource: existing.brandingSource || 'cached',
    };
  }
  if (cleanDomain && brandingCache.has(cleanDomain)) {
    return brandingCache.get(cleanDomain);
  }

  const fallbackColors = getDeterministicColors(cleanDomain || name);
  let result = {
    logoUrl: '',
    primaryColor: fallbackColors.primaryColor,
    secondaryColor: fallbackColors.secondaryColor,
    brandingSource: 'deterministic-fallback',
  };

  // 1. Brandfetch API (if configured)
  if (cleanDomain && process.env.BRANDFETCH_API_KEY) {
    const res = await fetchWithTimeout(`https://api.brandfetch.io/v2/brands/${encodeURIComponent(cleanDomain)}`, {
      headers: { Authorization: `Bearer ${process.env.BRANDFETCH_API_KEY}` },
    });
    if (res?.ok) {
      const bf = await res.json().catch(() => null);
      const logoUrl = bf?.logos?.[0]?.formats?.[0]?.src || '';
      const colors = Array.isArray(bf?.colors) ? bf.colors.map((c) => c.hex).filter(Boolean) : [];
      if (logoUrl || colors.length > 0) {
        result = {
          logoUrl,
          primaryColor: colors[0] || fallbackColors.primaryColor,
          secondaryColor: colors[1] || fallbackColors.secondaryColor,
          brandingSource: 'brandfetch',
        };
      }
    }
  }

  // 2. Logo.dev API (if configured and no logo yet)
  if (!result.logoUrl && cleanDomain && process.env.LOGO_DEV_PUBLIC_KEY) {
    const logoUrl = `https://img.logo.dev/${encodeURIComponent(cleanDomain)}?token=${encodeURIComponent(process.env.LOGO_DEV_PUBLIC_KEY)}&size=128`;
    result = { ...result, logoUrl, brandingSource: 'logo.dev' };
  }

  // 3. Official website favicon fallback (verify reachable)
  if (!result.logoUrl && cleanDomain && cleanDomain.includes('.')) {
    const faviconUrl = `https://${cleanDomain}/favicon.ico`;
    const headRes = await fetchWithTimeout(faviconUrl, { method: 'HEAD' }, 3000);
    if (headRes?.ok) {
      result = { ...result, logoUrl: faviconUrl, brandingSource: 'official-favicon' };
    }
  }

  if (cleanDomain) brandingCache.set(cleanDomain, result);
  return result;
};
