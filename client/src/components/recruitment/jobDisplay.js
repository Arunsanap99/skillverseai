const periods = {
  annual: 'yr', annually: 'yr', year: 'yr', yearly: 'yr',
  month: 'mo', monthly: 'mo', week: 'wk', weekly: 'wk',
  hour: 'hr', hourly: 'hr', day: 'day', daily: 'day',
};

function payRange(low, high, currency = '', period = '') {
  const amount = value => value == null || String(value).trim() === '' ? NaN : Number(value);
  const min = amount(low);
  const max = amount(high);
  const hasMin = Number.isFinite(min) && min >= 0;
  const hasMax = Number.isFinite(max) && max >= 0;
  if ((!hasMin && !hasMax) || (hasMin && hasMax && min > max)) return 'Not disclosed';

  const code = String(currency || '').trim().toUpperCase();
  const symbol = { USD: '$', EUR: '€', GBP: '£', INR: '₹', CAD: '$', AUD: '$', BRL: 'R$', MXN: '$' }[code] || '';
  const format = n => symbol + n.toLocaleString(code === 'INR' ? 'en-IN' : 'en-US', { maximumFractionDigits: 6 });
  const range = !hasMin ? format(max) : !hasMax || min === max ? format(min) : format(min) + ' – ' + format(max);
  const unit = String(period || '').trim().toLowerCase();
  return [!hasMin ? 'Up to' : !hasMax ? 'From' : '', code, range, unit && '/ ' + (periods[unit] || unit)].filter(Boolean).join(' ');
}

export function salaryLabel(job) {
  const text = job.salaryText?.trim();
  if (!text) return payRange(job.salaryMin, job.salaryMax, job.currency, job.salaryPeriod);
  // Greenhouse supplies a named range. Keep other formats and multiple regional bands intact.
  const match = text.match(/^([^·]*?)\s*([A-Z]{3}) (\d+(?:\.\d+)?)–(\d+(?:\.\d+)?)$/);
  if (!match) return text;
  const [, name, currency, low, high] = match;
  const period = name.match(/\b(annual|monthly|weekly|hourly|daily)\b/i)?.[1] || job.salaryPeriod;
  const range = payRange(low, high, currency, period);
  if (range === 'Not disclosed') return range;
  const label = /\bbase (salary|pay)\b/i.test(name) ? 'Base salary'
    : /\bannual pay range$/i.test(name) ? 'Annual pay' : name;
  return label ? label + ' · ' + range : range;
}

export function checkedAt(job) {
  if (!job.lastSeenAt) return '';
  const date = new Date(job.lastSeenAt);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleString(undefined, {
    month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

const AGGREGATOR_LISTING_HOSTS = new Set([
  'himalayas.app', 'www.himalayas.app',
  'arbeitnow.com', 'www.arbeitnow.com', 'arbeitnow.co.uk', 'www.arbeitnow.co.uk',
  'arbeitnow.de', 'www.arbeitnow.de', 'arbeitnow.nl', 'www.arbeitnow.nl',
  'arbeitnow.fr', 'www.arbeitnow.fr', 'arbeitnow.ch', 'www.arbeitnow.ch',
  'devsunite.com', 'www.devsunite.com',
  'jobicy.com', 'www.jobicy.com',
  'jobbank.gc.ca', 'www.jobbank.gc.ca',
  'remoteok.com', 'www.remoteok.com',
  'weworkremotely.com', 'www.weworkremotely.com',
  'workingnomads.com', 'www.workingnomads.com',
  'remotive.com', 'www.remotive.com',
  'jobspresso.co', 'www.jobspresso.co',
  'nodesk.co', 'www.nodesk.co',
  'arbetsformedlingen.se', 'www.arbetsformedlingen.se',
  'cutshort.io', 'www.cutshort.io',
  'linkedin.com', 'www.linkedin.com',
  'indeed.com', 'www.indeed.com', 'in.indeed.com',
  'naukri.com', 'www.naukri.com',
  'internshala.com', 'www.internshala.com',
  'unstop.com', 'www.unstop.com',
  'wellfound.com', 'www.wellfound.com',
  'foundit.in', 'www.foundit.in',
  'shine.com', 'www.shine.com',
  'glassdoor.com', 'www.glassdoor.com', 'glassdoor.co.in',
  'adzuna.com', 'www.adzuna.com', 'adzuna.in', 'www.adzuna.in',
  'jooble.org', 'www.jooble.org',
  'themuse.com', 'www.themuse.com',
]);

const BARE_CAREER_PATH_RE = /^\/(?:en(?:-[a-z]{2})?\/?)?(?:careers?|jobs?|openings?|opportunities|positions|join-us|work-with-us|search)?\/?$/i;
const BAD_LOGO_PATH_RE = /(?:hiredoor[-_]?logo|devsunite[-_]?logo|arbeitnow[-_]?logo|jobicy[-_]?logo|remoteok[-_]?logo|himalayas[-_]?logo|remotive[-_]?logo|social-thumbnail-landscape|og[-_]?image|default[-_]?(?:avatar|logo)|placeholder[-_]?logo|favicon-16x16|\bavatar\b|16x16\.(?:png|ico|jpg|webp))/i;
const BLOCKED_LOGO_HOST_RE = /(?:^|\.)(?:devsunite|arbeitnow|jobicy|remoteok|himalayas|hiredoor|remotive|weworkremotely|workingnomads|jobspresso|nodesk|linkedin|licdn|indeed|naukri|glassdoor|internshala|unstop|wellfound|foundit|shine|cutshort|instahyre|hirist|apna|adzuna|jooble|instagram|whatsapp|facebook|twitter|x|youtube|discord|telegram)\./i;

export function getCompanyInitial(name = '') {
  const clean = String(name || '').trim();
  const match = clean.match(/[\p{L}\p{N}]/u);
  return match ? match[0].toLocaleUpperCase() : 'C';
}

export function sanitizeCompanyLogoUrl(value) {
  if (!value || typeof value !== 'string') return '';
  const decoded = value.trim().replace(/&amp;/gi, '&');
  if (!decoded || decoded.startsWith('data:')) return '';
  try {
    const url = new URL(decoded);
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return '';
    const host = url.hostname.toLowerCase();
    const low = url.href.toLowerCase();
    if (!host.includes('.') || /(?:^|\.)(?:localhost|local|internal|example\.(?:com|org|net))$/i.test(host)) return '';
    if (BLOCKED_LOGO_HOST_RE.test(host) || BAD_LOGO_PATH_RE.test(low)) return '';
    if (/google\.com\/s2\/favicons/i.test(low) && /[?&]sz=(?:16|24|32)(?:&|$)/i.test(url.search)) return '';
    return url.href;
  } catch {
    return '';
  }
}

// Old bookmarks can predate the API's employer-only policy.
export function employerLink(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password ||
        /hiredoor\.|(?:^|\.)(?:linkedin|naukri|indeed|glassdoor|remotive|arbeitnow|remoteok|himalayas|weworkremotely|internshala|unstop|foundit|telegram|whatsapp|skillverse|devsunite|jobicy)\./i.test(url.hostname) ||
        /[?&](redirect|url|target|returnUrl)=/i.test(value)) return '';
    if (/^community\.workday\.com$/i.test(url.hostname) && /\/invalid-url/i.test(url.pathname)) return '';
    if (/\.wd\d+\.myworkdayjobs\.com$/i.test(url.hostname) && /^\/(?:[a-z]{2}-[A-Z]{2}\/)?job\//i.test(url.pathname)) return '';
    return url.href;
  } catch {
    return '';
  }
}

function specificListingLink(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return '';
    const host = url.hostname.toLowerCase();
    if (!host.includes('.') || /(?:^|\.)(?:localhost|local|internal|example\.(?:com|org|net)|hiredoor|whatsapp|wa\.me|t\.me|telegram|discord|skillverse)\./i.test(host)) return '';
    if (/^community\.workday\.com$/i.test(host) && /\/invalid-url/i.test(url.pathname)) return '';
    if (/\.wd\d+\.myworkdayjobs\.com$/i.test(host) && /^\/(?:[a-z]{2}-[A-Z]{2}\/)?job\//i.test(url.pathname)) return '';
    if (/[?&](?:redirect|url|target|returnUrl)=/i.test(value)) return '';
    if (BARE_CAREER_PATH_RE.test(url.pathname) && !url.search) return '';
    const parts = url.pathname.split('/').filter(Boolean);
    const hasId = /[?&](?:gh_jid|jobId|ashby_jid|lever|requisitionId|id)=[^&]+/i.test(url.search);
    if (!hasId && parts.length === 0) return '';
    if (AGGREGATOR_LISTING_HOSTS.has(host) && !hasId && parts.length < 2 && !(parts[0] && parts[0].length >= 6)) return '';
    return url.href;
  } catch {
    return '';
  }
}

export function decodeHtmlEntities(value = '') {
  const s = String(value ?? '');
  if (!s || !s.includes('&')) return s;
  return s
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_, n) => {
      const code = Number(n);
      return Number.isFinite(code) && code > 0 && code < 0x10ffff ? String.fromCodePoint(code) : _;
    })
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => {
      const code = parseInt(h, 16);
      return Number.isFinite(code) && code > 0 && code < 0x10ffff ? String.fromCodePoint(code) : _;
    });
}

export function resolveApplyTarget(job = {}) {
  const jobId = job.jobId || job.id || '';
  const jobDetailsUrl = job.jobDetailsUrl || (jobId ? `/app/recruitment/jobs/${encodeURIComponent(jobId)}` : '');
  const companyWebsiteUrl = employerLink(job.companyWebsiteUrl || job.officialWebsite || '');
  const companyCareersUrl = employerLink(job.companyCareersUrl || job.careersUrl || '');

  const directUrl = employerLink(job.directApplyUrl || job.applicationUrl || '');
  if (directUrl) {
    return {
      url: directUrl,
      kind: 'direct',
      label: 'Apply Now',
      isDirect: true,
      host: new URL(directUrl).hostname,
      jobDetailsUrl,
      companyWebsiteUrl,
      companyCareersUrl,
    };
  }
  const listingUrl = specificListingLink(job.originalSourceUrl || job.sourceApplyUrl || job.sourceUrl || job.applyUrl || '');
  if (listingUrl) {
    let listingLabel = 'Apply on Source';
    let listingKind = 'listing';
    try {
      const parsed = new URL(listingUrl);
      const host = parsed.hostname.toLowerCase();
      if (host.includes('linkedin.com')) {
        if (/\/jobs\/view\/\d+/i.test(parsed.pathname)) {
          const isEasyApply = job.easyApply === true || job.linkedinEasyApply === true || job.applyUrlKind === 'linkedin_easy_apply';
          listingLabel = isEasyApply ? 'Apply on LinkedIn' : 'View on LinkedIn';
          listingKind = isEasyApply ? 'linkedin_easy_apply' : 'linkedin_listing';
        } else {
          // Never redirect to generic LinkedIn search/feed pages
          return {
            url: '',
            kind: 'unavailable',
            label: 'Direct Application Unavailable',
            isDirect: false,
            host: '',
            jobDetailsUrl,
            companyWebsiteUrl,
            companyCareersUrl,
          };
        }
      }
    } catch {
      // keep default
    }
    return {
      url: listingUrl,
      kind: listingKind,
      label: listingLabel,
      isDirect: false,
      host: new URL(listingUrl).hostname,
      jobDetailsUrl,
      companyWebsiteUrl,
      companyCareersUrl,
    };
  }
  return {
    url: '',
    kind: 'unavailable',
    label: 'Direct Application Unavailable',
    isDirect: false,
    host: '',
    jobDetailsUrl,
    companyWebsiteUrl,
    companyCareersUrl,
  };
}
