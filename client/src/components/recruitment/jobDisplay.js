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

// Old bookmarks can predate the API's employer-only policy.
export function employerLink(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password ||
        /hiredoor\.|(?:^|\.)(?:linkedin|naukri|indeed|glassdoor|remotive|arbeitnow|remoteok|himalayas|weworkremotely|internshala|unstop|foundit|telegram|whatsapp|skillverse)\./i.test(url.hostname) ||
        /[?&](redirect|url|target|returnUrl)=/i.test(value)) return '';
    if (/^community\.workday\.com$/i.test(url.hostname) && /\/invalid-url/i.test(url.pathname)) return '';
    if (/\.wd\d+\.myworkdayjobs\.com$/i.test(url.hostname) && /^\/(?:[a-z]{2}-[A-Z]{2}\/)?job\//i.test(url.pathname)) return '';
    return url.href;
  } catch {
    return '';
  }
}
