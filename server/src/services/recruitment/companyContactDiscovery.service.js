import { isSafeExternalUrl } from './security.js';

const RECRUITMENT_EMAIL_PREFIX_RE = /^(?:careers?|jobs?|hr|talent|recruitment|recruiting|hiring|people|opportunities|internships?|campus|ta)@/i;
const GENERAL_EMAIL_PREFIX_RE = /^(?:info|contact|hello|support|admin|office)@/i;
const SKIP_EMAIL_RE = /(?:noreply|no-reply|donotreply|example\.com|sentry\.io|wixpress|schema\.org|wordpress|cloudflare|privacy|legal|abuse|security|press|media|sales|billing|accounts|marketing)@/i;

const RECRUITMENT_CONTEXT_RE = /\b(hr\b|human\s+resources|recruit(?:er|ing|ment)?|career(?:s)?|hiring|talent\s+acquisition|send\s+(?:your\s+)?resume|job\s+(?:application|enquir|inquiry)|campus\s+hiring|placement|internship)\b/i;
const NON_HR_CONTEXT_RE = /\b(sales|enquir(?:y|ies)|inquir(?:y|ies)|customer\s+(?:service|support|care)|tech(?:nical)?\s+support|billing|accounts|quote|demo|press|media|fax|toll[\s-]?free|book\s+a\s+call|partnership|investor|reception|general\s+info)\b/i;
const TOLL_FREE_RE = /^\+?1?[\s.-]?(?:800|833|844|855|866|877|888)/;

const EMAIL_RE = /\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b/g;
const PHONE_IN_RE = /(?:\+91[\s.-]?|0)?[6-9]\d{4}[\s.-]?\d{5}\b|(?:\+91[\s.-]?)?\d{2,4}[\s.-]\d{6,8}\b/g;
const PHONE_INTL_RE = /\+\d{1,3}[\s.-]?\(?\d{2,4}\)?[\s.-]?\d{3,4}[\s.-]?\d{3,4}\b/g;

const contactCache = new Map();

const normalizePhone = (raw = '') => {
  const digits = String(raw || '').replace(/[^\d+]/g, '');
  const numericOnly = digits.replace(/\D/g, '');
  if (numericOnly.length < 10 || numericOnly.length > 13) return '';
  if (/^(\d)\1+$/.test(numericOnly)) return '';
  if (/^1234567890|9876543210|0000000000$/.test(numericOnly)) return '';
  return digits.startsWith('+') ? digits : raw.trim();
};

const getSurroundingText = (text, matchIndex, matchLen, radius = 160) => {
  const start = Math.max(0, matchIndex - radius);
  const end = Math.min(text.length, matchIndex + matchLen + radius);
  return text.slice(start, end).replace(/\s+/g, ' ').trim();
};

const fetchPageText = async (url, timeoutMs = 5500) => {
  if (!isSafeExternalUrl(url)) return null;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: 'GET',
      redirect: 'follow',
      signal: ctrl.signal,
      headers: { 'User-Agent': 'SkillVerseAI-ContactVerifier/1.0', Accept: 'text/html' },
    });
    if (!res.ok) return null;
    const ct = String(res.headers.get('content-type') || '').toLowerCase();
    if (ct && !ct.includes('text/html') && !ct.includes('text/plain')) return null;
    const html = await res.text();
    return html.slice(0, 120000);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
};

/**
 * Strictly classify contacts extracted from official HTML using surrounding text evidence.
 * - Never classifies info@/contact@ or sales/support/toll-free numbers as HR.
 * - Separates recruitment contacts (hrEmail/hrPhone) from general contacts (generalEmail/generalPhone).
 */
export const extractVerifiedContactsFromHtml = (html = '', officialDomain = '') => {
  if (!html) {
    return { hrEmail: '', hrPhone: '', generalEmail: '', generalPhone: '', contactType: '', contactEvidence: '' };
  }
  const plain = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/mailto:/gi, ' ')
    .replace(/tel:/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ');

  const domainLower = String(officialDomain || '').toLowerCase().replace(/^www\./, '');

  let hrEmail = '';
  let hrEmailEvidence = '';
  let generalEmail = '';

  const emailMatches = [...plain.matchAll(EMAIL_RE)];
  for (const m of emailMatches) {
    const email = m[0].toLowerCase();
    if (SKIP_EMAIL_RE.test(email)) continue;
    const parts = email.split('@');
    if (parts.length !== 2) continue;
    if (domainLower && parts[1] !== domainLower && !parts[1].endsWith(`.${domainLower}`)) continue;

    const ctx = getSurroundingText(plain, m.index ?? 0, m[0].length, 150);
    const hasRecruitPrefix = RECRUITMENT_EMAIL_PREFIX_RE.test(email);
    const hasRecruitCtx = RECRUITMENT_CONTEXT_RE.test(ctx);
    const hasNonHrCtx = NON_HR_CONTEXT_RE.test(ctx);

    if (hasRecruitPrefix && !hrEmail) {
      hrEmail = email;
      hrEmailEvidence = ctx.slice(0, 220);
    } else if (!GENERAL_EMAIL_PREFIX_RE.test(email) && hasRecruitCtx && !hasNonHrCtx && !hrEmail) {
      hrEmail = email;
      hrEmailEvidence = ctx.slice(0, 220);
    } else if (GENERAL_EMAIL_PREFIX_RE.test(email) && hasRecruitCtx && !hasNonHrCtx && !hrEmail) {
      hrEmail = email;
      hrEmailEvidence = ctx.slice(0, 220);
    } else if (GENERAL_EMAIL_PREFIX_RE.test(email) && !generalEmail) {
      generalEmail = email;
    }
  }

  let hrPhone = '';
  let hrPhoneEvidence = '';
  let generalPhone = '';

  const phoneMatches = [...plain.matchAll(PHONE_IN_RE), ...plain.matchAll(PHONE_INTL_RE)];
  for (const m of phoneMatches) {
    const clean = normalizePhone(m[0]);
    if (!clean) continue;
    const ctx = getSurroundingText(plain, m.index ?? 0, m[0].length, 180);
    const isTollFree = TOLL_FREE_RE.test(clean);
    const hasRecruitCtx = RECRUITMENT_CONTEXT_RE.test(ctx);
    const hasNonHrCtx = NON_HR_CONTEXT_RE.test(ctx);

    // Never classify sales, support, enquiry, reception, or toll-free numbers as HR
    if (hasRecruitCtx && !hasNonHrCtx && !isTollFree && !hrPhone) {
      hrPhone = clean;
      hrPhoneEvidence = ctx.slice(0, 220);
    } else if (!generalPhone) {
      generalPhone = clean;
    }
  }

  return {
    hrEmail,
    hrPhone,
    generalEmail,
    generalPhone,
    contactType: hrEmail || hrPhone ? 'recruitment' : '',
    contactEvidence: hrEmailEvidence || hrPhoneEvidence || '',
  };
};

/**
 * Discover officially published recruitment contacts with explicit surrounding evidence.
 * General company/sales contacts are returned separately and never labeled as HR.
 */
export const discoverOfficialHrContacts = async ({ domain = '', officialWebsite = '', careersUrl = '' } = {}) => {
  const cleanDomain = String(domain || '')
    .toLowerCase()
    .replace(/^https?:\/\//i, '')
    .replace(/^www\./, '')
    .split('/')[0]
    .trim();

  if (!cleanDomain || !cleanDomain.includes('.')) {
    return { hrEmail: '', hrPhone: '', generalEmail: '', generalPhone: '', contactSourceUrl: '', contactVerifiedAt: '', contactType: '', contactEvidence: '' };
  }

  if (contactCache.has(cleanDomain)) {
    return contactCache.get(cleanDomain);
  }

  const baseUrl = officialWebsite && isSafeExternalUrl(officialWebsite)
    ? officialWebsite.replace(/\/+$/, '')
    : `https://${cleanDomain}`;

  const candidatePages = Array.from(
    new Set(
      [
        careersUrl && isSafeExternalUrl(careersUrl) ? careersUrl : '',
        `${baseUrl}/careers`,
        `${baseUrl}/contact`,
        `${baseUrl}/contact-us`,
        baseUrl,
      ].filter(Boolean)
    )
  ).slice(0, 4);

  let hrEmail = '';
  let hrPhone = '';
  let generalEmail = '';
  let generalPhone = '';
  let contactEvidence = '';
  let sourceUrl = '';

  for (const pageUrl of candidatePages) {
    const html = await fetchPageText(pageUrl);
    if (!html) continue;
    const found = extractVerifiedContactsFromHtml(html, cleanDomain);
    if (found.hrEmail && !hrEmail) {
      hrEmail = found.hrEmail;
      contactEvidence = found.contactEvidence || contactEvidence;
      sourceUrl = pageUrl;
    }
    if (found.hrPhone && !hrPhone) {
      hrPhone = found.hrPhone;
      if (!contactEvidence) contactEvidence = found.contactEvidence;
      if (!sourceUrl) sourceUrl = pageUrl;
    }
    if (found.generalEmail && !generalEmail) generalEmail = found.generalEmail;
    if (found.generalPhone && !generalPhone) generalPhone = found.generalPhone;
    if (hrEmail && hrPhone) break;
  }

  const result = {
    hrEmail,
    hrPhone,
    generalEmail,
    generalPhone,
    contactSourceUrl: hrEmail || hrPhone ? sourceUrl : '',
    contactVerifiedAt: hrEmail || hrPhone ? new Date().toISOString() : '',
    contactType: hrEmail || hrPhone ? 'recruitment' : '',
    contactEvidence,
  };

  contactCache.set(cleanDomain, result);
  return result;
};
