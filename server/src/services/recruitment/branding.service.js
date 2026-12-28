import { isSafeExternalUrl, normalizeDomain } from './security.js';

const BRAND_PALETTE = [
  ['#4F46E5', '#818CF8'],
  ['#0369A1', '#38BDF8'],
  ['#047857', '#34D399'],
  ['#92400E', '#FBBF24'],
  ['#475569', '#94A3B8'],
  ['#6D28D9', '#A78BFA'],
  ['#0F766E', '#2DD4BF'],
  ['#C2410C', '#FB923C'],
];

const NON_EMPLOYER_HOSTS = [
  'greenhouse.io',
  'lever.co',
  'ashbyhq.com',
  'workable.com',
  'smartrecruiters.com',
  'myworkdayjobs.com',
  'myworkdaysite.com',
  'workday.com',
  'recruitee.com',
  'personio.de',
  'personio.com',
  'breezy.hr',
  'pinpointhq.com',
  'jazzhr.com',
  'applytojob.com',
  'bamboohr.com',
  'dover.com',
  'dover.io',
  'rippling.com',
  'rippling-ats.com',
  'teamtailor.com',
  'jobvite.com',
  'icims.com',
  'successfactors.com',
  'successfactors.eu',
  'taleo.net',
  'oraclecloud.com',
  'zohorecruit.com',
  'zohorecruit.in',
  'comeet.co',
  'comeet.com',
  'manatal.com',
  'keka.com',
  'darwinbox.in',
  'darwinbox.com',
  'turbohire.co',
  'freshteam.com',
  'kula.ai',
  'gem.com',
  'homerun.co',
  'join.com',
  'gupy.io',
  'jobscore.com',
  'softgarden.de',
  'careers-page.com',
  'devsunite.com',
  'arbeitnow.com',
  'arbeitnow.co.uk',
  'arbeitnow.de',
  'arbeitnow.nl',
  'arbeitnow.fr',
  'arbeitnow.ch',
  'jobicy.com',
  'remoteok.com',
  'himalayas.app',
  'hiredoor.in',
  'hiredoor.io',
  'remotive.com',
  'weworkremotely.com',
  'workingnomads.com',
  'jobspresso.co',
  'nodesk.co',
  'jobbank.gc.ca',
  'jobtechdev.se',
  'arbetsformedlingen.se',
  'cryptojobslist.com',
  'linkedin.com',
  'licdn.com',
  'indeed.com',
  'naukri.com',
  'glassdoor.com',
  'glassdoor.co.in',
  'internshala.com',
  'unstop.com',
  'wellfound.com',
  'angel.co',
  'cutshort.io',
  'foundit.in',
  'shine.com',
  'timesjobs.com',
  'instahyre.com',
  'hirist.tech',
  'apna.co',
  'hasjob.co',
  'ycombinator.com',
  'workatastartup.com',
  'adzuna.com',
  'adzuna.in',
  'jooble.org',
  'ziprecruiter.com',
  'monster.com',
  'dice.com',
  'builtin.com',
  'simplyhired.com',
  'talent.com',
  'careerjet.co.in',
  'docs.google.com',
  'forms.gle',
  'forms.office.com',
  'drive.google.com',
  'typeform.com',
  'tally.so',
  'airtable.com',
  'notion.site',
  'notion.so',
  'github.com',
  'gitlab.com',
  'medium.com',
  'substack.com',
  'bit.ly',
  'tinyurl.com',
  'lnkd.in',
  't.co',
  'linktr.ee',
  'calendly.com',
  'zoom.us',
  'whatsapp.com',
  'wa.me',
  't.me',
  'telegram.org',
  'discord.com',
  'discord.gg',
  'instagram.com',
  'facebook.com',
  'twitter.com',
  'x.com',
  'youtube.com',
  'youtu.be',
  'example.com',
  'example.org',
  'example.net',
  'example.invalid',
  'localhost',
];

const TWO_PART_TLDS = new Set([
  'co.uk', 'org.uk', 'ac.uk', 'co.in', 'net.in', 'org.in', 'com.au', 'net.au',
  'org.au', 'com.br', 'co.jp', 'co.nz', 'com.sg', 'co.za', 'com.mx', 'com.pe',
  'co.id', 'com.ph', 'com.tr', 'co.il', 'com.hk', 'co.kr',
]);

const CAREER_SUBDOMAIN_RE = /^(?:www|careers?|jobs?|apply|talent|work|join|hr|people|opportunities|recruiting|hire|hiring|portal|empowered|corp|en|global|india)\./i;
const BAD_LOGO_PATH_RE = /(?:hiredoor[-_]?logo|devsunite[-_]?logo|arbeitnow[-_]?logo|jobicy[-_]?logo|remoteok[-_]?logo|himalayas[-_]?logo|remotive[-_]?logo|social-thumbnail-landscape|og[-_]?image|default[-_]?(?:avatar|logo)|placeholder[-_]?logo|favicon-16x16|\bavatar\b|16x16\.(?:png|ico|jpg|webp))/i;

const POSITIVE_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const NEGATIVE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

const brandingCache = new Map();
const brandingInFlight = new Map();

export const getDeterministicColors = (nameOrDomain = '') => {
  const str = String(nameOrDomain || 'company').toLowerCase();
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  const [primaryColor, secondaryColor] = BRAND_PALETTE[hash % BRAND_PALETTE.length];
  return { primaryColor, secondaryColor };
};

/**
 * Unicode-aware initial extraction using /[\p{L}\p{N}]/u.
 */
export const getCompanyInitial = (name = '') => {
  const clean = String(name || '').trim();
  const match = clean.match(/[\p{L}\p{N}]/u);
  return match ? match[0].toLocaleUpperCase() : 'C';
};

export const isNonEmployerHost = (hostname = '') => {
  const host = String(hostname || '').trim().toLowerCase().replace(/\.$/, '');
  if (!host || !host.includes('.')) return true;
  if (/(?:^|\.)(?:arbeitnow|indeed|glassdoor|successfactors|personio|taleo|darwinbox)\./i.test(host)) return true;
  return NON_EMPLOYER_HOSTS.some((bad) => host === bad || host.endsWith(`.${bad}`));
};

export const normalizeEmployerDomain = (raw = '') => {
  const host = normalizeDomain(raw);
  if (!host || isNonEmployerHost(host)) return '';
  const parts = host.split('.').filter(Boolean);
  if (parts.length < 2) return '';
  const lastTwo = parts.slice(-2).join('.');
  const suffixLen = TWO_PART_TLDS.has(lastTwo) && parts.length >= 3 ? 3 : 2;
  const baseParts = parts.slice(-suffixLen);
  const subParts = parts.slice(0, -suffixLen);
  if (subParts.length === 0) return baseParts.join('.');
  let cleaned = host;
  while (CAREER_SUBDOMAIN_RE.test(cleaned) && cleaned.split('.').length > suffixLen) {
    cleaned = cleaned.replace(CAREER_SUBDOMAIN_RE, '');
  }
  return isNonEmployerHost(cleaned) ? '' : cleaned;
};

/**
 * Safely extract an authentic employer domain from a company website or ATS/Workday URL.
 * Returns '' for aggregators and generic non-employer platforms.
 */
export const extractEmployerDomainFromUrl = (rawUrl = '') => {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  try {
    const u = new URL(rawUrl.trim());
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return '';
    const host = u.hostname.toLowerCase();
    if (!host.includes('.') || /(?:^|\.)(?:localhost|local|internal)$/i.test(host)) return '';

    // Workday tenant heuristic: salesforce.wd12.myworkdayjobs.com -> salesforce.com
    const wdMatch = /^([a-z0-9-]+)\.wd\d+\.myworkdayjobs\.com$/i.exec(host);
    if (wdMatch && wdMatch[1].length >= 3 && !/^(?:wd|jobs|careers|apply|external|myworkday)$/.test(wdMatch[1])) {
      return `${wdMatch[1].toLowerCase()}.com`;
    }

    // Zoho Recruit tenant heuristic only if unambiguous subdomain
    const zohoMatch = /^([a-z0-9-]+)\.zohorecruit\.(?:in|com)$/i.exec(host);
    if (zohoMatch && zohoMatch[1].length >= 4 && !/^(?:www|jobs|careers|apply)$/.test(zohoMatch[1])) {
      return `${zohoMatch[1].toLowerCase()}.com`;
    }

    return normalizeEmployerDomain(host);
  } catch {
    return '';
  }
};

export const decodeHtmlEntitiesUrl = (raw = '') => String(raw || '').trim().replace(/&amp;/gi, '&');

/**
 * Validate authentic employer logo URL. Blocks aggregators, social avatars,
 * HTML-escaped/data URIs, 16x16 favicons, and wide social preview banners.
 */
export const sanitizeCompanyLogoUrl = (raw = '') => {
  if (!raw || typeof raw !== 'string') return '';
  const cleaned = decodeHtmlEntitiesUrl(raw);
  if (!cleaned || cleaned.startsWith('data:')) return '';
  try {
    const u = new URL(cleaned);
    if (u.protocol !== 'https:') return '';
    if (u.username || u.password || u.port) return '';
    if (!isSafeExternalUrl(u.href)) return '';
    const host = u.hostname.toLowerCase();
    const low = u.href.toLowerCase();
    if (!host.includes('.') || /(?:^|\.)(?:localhost|local|internal|example\.(?:com|org|net))$/i.test(host)) return '';
    if (BAD_LOGO_PATH_RE.test(low)) return '';
    if (/google\.com\/s2\/favicons/i.test(low) && /[?&]sz=(?:16|24|32)(?:&|$)/i.test(u.search)) return '';
    // Block aggregator/social-media hosts serving their own branding
    if (
      /(?:^|\.)(?:devsunite|arbeitnow|jobicy|remoteok|himalayas|hiredoor|remotive|weworkremotely|workingnomads|jobspresso|nodesk|linkedin|licdn|indeed|naukri|glassdoor|internshala|unstop|wellfound|foundit|shine|cutshort|instahyre|hirist|apna|adzuna|jooble|instagram|whatsapp|facebook|twitter|x|youtube|discord|telegram)\./i.test(
        host
      )
    ) {
      return '';
    }
    return u.href;
  } catch {
    return '';
  }
};

export const isValidCompanyLogoUrl = (raw = '') => Boolean(sanitizeCompanyLogoUrl(raw));

export const invalidateBrandingCache = (domainOrKey = '') => {
  if (!domainOrKey) {
    brandingCache.clear();
    return;
  }
  const key = normalizeEmployerDomain(domainOrKey) || String(domainOrKey).toLowerCase().trim();
  brandingCache.delete(key);
};

export const getBrandingCacheStats = () => ({
  size: brandingCache.size,
  inFlight: brandingInFlight.size,
});

const fetchWithTimeout = async (url, options = {}, timeoutMs = 4500) => {
  if (!isSafeExternalUrl(url)) return null;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...options,
      signal: ctrl.signal,
      headers: { 'User-Agent': 'SkillVerseAI-BrandResolver/1.0', ...(options.headers || {}) },
    });
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
};

const verifyImageReachable = async (url, minBytes = 250) => {
  const safe = sanitizeCompanyLogoUrl(url);
  if (!safe) return false;
  const head = await fetchWithTimeout(safe, { method: 'HEAD', redirect: 'follow' }, 3500);
  if (head?.ok) {
    const ct = String(head.headers.get('content-type') || '').toLowerCase();
    const len = Number(head.headers.get('content-length') || 0);
    if (ct && !ct.startsWith('image/') && !ct.includes('icon') && !ct.includes('svg')) return false;
    if (len > 0 && len < minBytes) return false;
    return true;
  }
  // Some CDNs block HEAD (403/405); probe briefly with GET
  if (head && head.status !== 405 && head.status !== 403) return false;
  const get = await fetchWithTimeout(safe, { method: 'GET', redirect: 'follow' }, 3500);
  if (!get?.ok) return false;
  const ct = String(get.headers.get('content-type') || '').toLowerCase();
  if (!ct.startsWith('image/') && !ct.includes('icon') && !ct.includes('svg')) return false;
  const buf = await get.arrayBuffer().catch(() => null);
  return Boolean(buf && buf.byteLength >= minBytes);
};

/**
 * Resolve authentic company branding using ONLY verified employer domain, official website,
 * or trusted branding providers. Never guesses by ambiguous company name alone.
 * Supports persistent metadata reuse, in-flight deduplication, and positive/negative TTLs.
 */
export const resolveCompanyBranding = async ({
  name = '',
  domain = '',
  officialWebsite = '',
  careersUrl = '',
  applyUrl = '',
  existing = null,
  forceRefresh = false,
} = {}) => {
  const cleanDomain =
    normalizeEmployerDomain(domain) ||
    normalizeEmployerDomain(officialWebsite) ||
    extractEmployerDomainFromUrl(careersUrl) ||
    extractEmployerDomainFromUrl(applyUrl);

  const fallbackColors = getDeterministicColors(cleanDomain || name);
  const existingLogo = sanitizeCompanyLogoUrl(existing?.logoUrl || '');
  const checkedMs = existing?.logoCheckedAt ? Date.parse(existing.logoCheckedAt) : NaN;
  const ageMs = Number.isNaN(checkedMs) ? Infinity : Date.now() - checkedMs;

  if (!forceRefresh && existingLogo && (ageMs < POSITIVE_TTL_MS || !cleanDomain)) {
    return {
      domain: cleanDomain || normalizeEmployerDomain(existing?.officialDomain || existing?.domain || ''),
      logoUrl: existingLogo,
      primaryColor: existing?.primaryColor || fallbackColors.primaryColor,
      secondaryColor: existing?.secondaryColor || fallbackColors.secondaryColor,
      brandingSource: existing?.brandingSource || 'cached',
      logoStatus: 'resolved',
      logoCheckedAt: existing?.logoCheckedAt || new Date().toISOString(),
    };
  }

  // Respect negative cache TTL on existing company metadata to avoid hammering failed domains
  if (
    !forceRefresh &&
    !existingLogo &&
    existing?.logoStatus === 'unavailable' &&
    ageMs < NEGATIVE_TTL_MS
  ) {
    return {
      domain: cleanDomain,
      logoUrl: '',
      primaryColor: existing?.primaryColor || fallbackColors.primaryColor,
      secondaryColor: existing?.secondaryColor || fallbackColors.secondaryColor,
      brandingSource: 'deterministic-fallback',
      logoStatus: 'unavailable',
      logoCheckedAt: existing.logoCheckedAt,
    };
  }

  if (!cleanDomain) {
    return {
      domain: '',
      logoUrl: '',
      primaryColor: fallbackColors.primaryColor,
      secondaryColor: fallbackColors.secondaryColor,
      brandingSource: 'deterministic-fallback',
      logoStatus: 'unavailable',
      logoCheckedAt: new Date().toISOString(),
    };
  }

  if (!forceRefresh && brandingCache.has(cleanDomain)) {
    const cached = brandingCache.get(cleanDomain);
    if (cached && Date.now() < cached.expiresAt) return cached.value;
    brandingCache.delete(cleanDomain);
  }

  if (!forceRefresh && brandingInFlight.has(cleanDomain)) {
    return brandingInFlight.get(cleanDomain);
  }

  const task = (async () => {
    const nowIso = new Date().toISOString();
    let result = {
      domain: cleanDomain,
      logoUrl: '',
      primaryColor: existing?.primaryColor || fallbackColors.primaryColor,
      secondaryColor: existing?.secondaryColor || fallbackColors.secondaryColor,
      brandingSource: 'deterministic-fallback',
      logoStatus: 'unavailable',
      logoCheckedAt: nowIso,
    };

    // 1. Brandfetch API (if configured)
    if (process.env.BRANDFETCH_API_KEY) {
      const res = await fetchWithTimeout(`https://api.brandfetch.io/v2/brands/${encodeURIComponent(cleanDomain)}`, {
        headers: { Authorization: `Bearer ${process.env.BRANDFETCH_API_KEY}` },
      });
      if (res?.ok) {
        const bf = await res.json().catch(() => null);
        const logoUrl = sanitizeCompanyLogoUrl(bf?.logos?.[0]?.formats?.[0]?.src || '');
        const colors = Array.isArray(bf?.colors) ? bf.colors.map((c) => c.hex).filter(Boolean) : [];
        if (logoUrl) {
          result = {
            ...result,
            logoUrl,
            primaryColor: colors[0] || result.primaryColor,
            secondaryColor: colors[1] || result.secondaryColor,
            brandingSource: 'brandfetch',
            logoStatus: 'resolved',
          };
        }
      }
    }

    // 2. Logo.dev API (if configured)
    if (!result.logoUrl && process.env.LOGO_DEV_PUBLIC_KEY) {
      const candidate = `https://img.logo.dev/${encodeURIComponent(cleanDomain)}?token=${encodeURIComponent(process.env.LOGO_DEV_PUBLIC_KEY)}&size=128`;
      if (await verifyImageReachable(candidate, 300)) {
        result = { ...result, logoUrl: candidate, brandingSource: 'logo.dev', logoStatus: 'resolved' };
      }
    }

    // 3. Google high-res favicon service (verify image bytes > 800 to skip generic 16x16 globe fallback)
    if (!result.logoUrl) {
      const s2Url = `https://www.google.com/s2/favicons?sz=128&domain=${encodeURIComponent(cleanDomain)}`;
      const res = await fetchWithTimeout(s2Url, { method: 'GET', redirect: 'follow' }, 4000);
      if (res?.ok) {
        const ct = String(res.headers.get('content-type') || '').toLowerCase();
        const buf = await res.arrayBuffer().catch(() => null);
        // Google returns a tiny default globe icon (~726 bytes) for domains without a real favicon
        if (buf && ct.startsWith('image/') && buf.byteLength >= 800) {
          result = { ...result, logoUrl: s2Url, brandingSource: 'google-s2-128', logoStatus: 'resolved' };
        }
      }
    }

    // 4. Official website /favicon.ico fallback (verified image)
    if (!result.logoUrl) {
      const faviconUrl = `https://${cleanDomain}/favicon.ico`;
      if (await verifyImageReachable(faviconUrl, 400)) {
        result = { ...result, logoUrl: faviconUrl, brandingSource: 'official-favicon', logoStatus: 'resolved' };
      }
    }

    brandingCache.set(cleanDomain, {
      value: result,
      expiresAt: Date.now() + (result.logoStatus === 'resolved' ? POSITIVE_TTL_MS : NEGATIVE_TTL_MS),
    });
    return result;
  })().finally(() => {
    brandingInFlight.delete(cleanDomain);
  });

  brandingInFlight.set(cleanDomain, task);
  return task;
};
