import { detectAtsFromUrl } from './ats/index.js';
import { probeAllAtsBoardsForCompany } from './companyDiscovery.service.js';
import { upsertCompany } from './recruitmentDb.service.js';
import { isSafeExternalUrl, makeCompanyId, normalizeDomain } from './security.js';

const RECRUITMENT_EMAIL_PREFIXES = new Set([
  'hr', 'careers', 'career', 'recruitment', 'recruiting', 'hiring', 'jobs', 'talent', 'talentacquisition',
]);
const BUSINESS_EMAIL_PREFIXES = new Set(['contact', 'info', 'support', 'hello', 'office', 'admin']);
const FREE_MAIL_DOMAINS = new Set(['gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'rediffmail.com', 'protonmail.com']);

const fetchTextSafe = async (url, timeoutMs = 8000) => {
  if (!isSafeExternalUrl(url)) return null;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: {
        'User-Agent': 'SkillVerseAI-CompanyVerifier/1.0',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      },
    });
    if (!res.ok) return null;
    const ct = res.headers.get('content-type') || '';
    if (!/html|xml|text|json/i.test(ct)) return null;
    return await res.text();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
};

export const extractPublishedEmailsFromHtml = (html = '', officialDomain = '', sourceUrl = '') => {
  const rawMatches = String(html || '').match(/\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b/g) || [];
  const cleanDomain = normalizeDomain(officialDomain);
  const seen = new Set();
  const recruitmentEmails = [];
  const publicEmails = [];

  for (const raw of rawMatches) {
    const email = raw.toLowerCase();
    if (seen.has(email)) continue;
    seen.add(email);
    const [local, host] = email.split('@');
    if (!local || !host || FREE_MAIL_DOMAINS.has(host)) continue;
    if (/\.(png|jpg|jpeg|gif|svg|webp|css|js)$/i.test(host)) continue;
    // Only keep emails belonging to the verified official domain (or subdomain)
    if (cleanDomain && host !== cleanDomain && !host.endsWith(`.${cleanDomain}`)) continue;

    const entry = { email, sourceUrl, verifiedAt: new Date().toISOString() };
    if (RECRUITMENT_EMAIL_PREFIXES.has(local)) {
      recruitmentEmails.push(entry);
    } else if (BUSINESS_EMAIL_PREFIXES.has(local)) {
      publicEmails.push(entry);
    }
  }
  return { recruitmentEmails, publicEmails };
};

export const extractPublishedPhonesFromHtml = (html = '', sourceUrl = '') => {
  const text = String(html || '').replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ');
  const matches = text.match(/(?:\+91[\s-]?\d{5}[\s-]?\d{5}|\+91[\s-]?\d{2,4}[\s-]?\d{6,8}|\+\d{1,3}[\s-]?\(?\d{2,4}\)?[\s-]?\d{3,4}[\s-]?\d{4})/g) || [];
  const seen = new Set();
  const phones = [];
  for (const m of matches) {
    const normalized = m.replace(/[^\d+]/g, '');
    if (normalized.length < 10 || normalized.length > 15 || seen.has(normalized)) continue;
    seen.add(normalized);
    phones.push({ phone: normalized, display: m.trim(), sourceUrl, verifiedAt: new Date().toISOString() });
    if (phones.length >= 5) break;
  }
  return phones;
};

export const extractJsonLdOrganization = (html = '') => {
  const blocks = String(html || '').match(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi) || [];
  for (const b of blocks) {
    const inner = b.replace(/^<script[^>]*>/i, '').replace(/<\/script>$/i, '').trim();
    try {
      const parsed = JSON.parse(inner);
      const list = Array.isArray(parsed) ? parsed : parsed['@graph'] ? parsed['@graph'] : [parsed];
      const org = list.find((item) => item && /Organization|Corporation|LocalBusiness/i.test(String(item['@type'] || '')));
      if (org) {
        const addrObj = Array.isArray(org.address) ? org.address[0] : org.address;
        const formattedAddress = typeof addrObj === 'string'
          ? addrObj.trim()
          : addrObj
            ? [addrObj.streetAddress, addrObj.addressLocality, addrObj.addressRegion, addrObj.addressCountry]
                .filter(Boolean)
                .join(', ')
            : '';
        const emp = org.numberOfEmployees;
        const companySize =
          typeof emp === 'object' && emp !== null
            ? String(emp.value || (emp.minValue && emp.maxValue ? `${emp.minValue}-${emp.maxValue}` : emp.maxValue || emp.minValue || '')).trim()
            : emp
              ? String(emp).trim()
              : '';
        const foundedMatch = String(org.foundingDate || '').match(/\b(19|20)\d{2}\b/);
        return {
          name: org.name || '',
          url: org.url || '',
          description: typeof org.description === 'string' ? org.description.trim() : '',
          industry: typeof org.industry === 'string' ? org.industry.trim() : '',
          foundedYear: foundedMatch ? foundedMatch[0] : '',
          companySize,
          logo: typeof org.logo === 'string' ? org.logo : org.logo?.url || '',
          sameAs: Array.isArray(org.sameAs) ? org.sameAs : [],
          email: org.email || '',
          telephone: org.telephone || '',
          address: formattedAddress,
          country: addrObj?.addressCountry ? String(addrObj.addressCountry).trim() : '',
        };
      }
    } catch {
      // ignore malformed JSON-LD
    }
  }
  return null;
};

const decodeBasicEntities = (text = '') =>
  String(text || '')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\s+/g, ' ')
    .trim();

export const extractMetaCompanyDetails = (html = '', baseUrl = '') => {
  const src = String(html || '');
  const metaMatch =
    src.match(/<meta[^>]+(?:name|property)=["'](?:og:description|description|twitter:description)["'][^>]+content=["']([^"']+)["'][^>]*>/i) ||
    src.match(/<meta[^>]+content=["']([^"']+)["'][^>]+(?:name|property)=["'](?:og:description|description|twitter:description)["'][^>]*>/i);
  const rawDesc = metaMatch ? decodeBasicEntities(metaMatch[1]) : '';
  const description = rawDesc.length >= 20 ? rawDesc.slice(0, 260) : '';

  const imgMatch =
    src.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["'][^>]*>/i) ||
    src.match(/<link[^>]+rel=["'](?:apple-touch-icon|icon|shortcut icon)["'][^>]+href=["']([^"']+)["'][^>]*>/i);
  let logoUrl = '';
  if (imgMatch?.[1]) {
    try {
      const abs = new URL(imgMatch[1], baseUrl).toString();
      if (isSafeExternalUrl(abs)) logoUrl = abs;
    } catch {
      // ignore invalid URL
    }
  }

  const addrMatch = src.match(/<address[^>]*>([\s\S]*?)<\/address>/i);
  const addressText = addrMatch
    ? decodeBasicEntities(addrMatch[1].replace(/<[^>]+>/g, ' '))
    : '';
  const address = addressText.length >= 10 && addressText.length <= 200 ? addressText : '';

  return { description, logoUrl, address };
};

export const extractNavAndCareerLinks = (html = '', baseUrl = '') => {
  const hrefs = [];
  const rx = /href=["']([^"']+)["']/gi;
  let m;
  while ((m = rx.exec(String(html || ''))) !== null) {
    try {
      const abs = new URL(m[1], baseUrl).toString();
      if (isSafeExternalUrl(abs)) hrefs.push(abs);
    } catch {
      // ignore
    }
  }
  const careersUrl = hrefs.find((u) => /\/(careers?|jobs|join-us|openings|work-with-us)/i.test(u) || detectAtsFromUrl(u)) || '';
  const aboutUrl = hrefs.find((u) => /\/(about|about-us|company)/i.test(u)) || '';
  const contactUrl = hrefs.find((u) => /\/(contact|contact-us|reach-us)/i.test(u)) || '';
  const linkedinCompanyUrl = hrefs.find((u) => /linkedin\.com\/company\//i.test(u)) || '';
  const atsLinks = hrefs.map((u) => ({ url: u, ats: detectAtsFromUrl(u) })).filter((x) => x.ats);
  return { careersUrl, aboutUrl, contactUrl, linkedinCompanyUrl, atsLinks };
};

export const detectSuspiciousDomain = (domain = '', html = '') => {
  const d = normalizeDomain(domain);
  if (!d) return { suspicious: true, reason: 'Missing official domain' };
  if (/free-?jobs|get-?hired-?fast|pay-?for-?job|registration-?fee/i.test(d)) {
    return { suspicious: true, reason: 'Suspicious recruitment domain pattern' };
  }
  if (/pay\s+registration\s+fee|security\s+deposit\s+for\s+interview|whatsapp\s+only\s+hiring/i.test(String(html || ''))) {
    return { suspicious: true, reason: 'Potential fraudulent recruitment language detected' };
  }
  return { suspicious: false, reason: '' };
};

const buildCandidateWebsites = (company = {}) => {
  const candidates = [];
  // 1. Prioritize domain extracted from any verified/scraped business email (excluding free-mail)
  const seedEmails = [
    ...(company.recruitmentEmails || []).map((e) => e.email || e),
    ...(company.publicEmails || []).map((e) => e.email || e),
    ...(company.seedEmail ? [company.seedEmail] : []),
  ];
  for (const em of seedEmails) {
    const host = String(em || '').split('@')[1]?.toLowerCase();
    if (host && !FREE_MAIL_DOMAINS.has(host)) {
      candidates.push(`https://${host}`);
    }
  }
  if (company.officialWebsite && isSafeExternalUrl(company.officialWebsite)) {
    candidates.push(company.officialWebsite);
  }
  const domain = normalizeDomain(company.officialDomain || company.domain || '');
  if (domain) candidates.push(`https://${domain}`);

  const rawName = String(company.name || '')
    .toLowerCase()
    .replace(/\b(private|limited|pvt|ltd|inc|llc|corp|technologies|technology|tech|solutions|systems|services|labs|india)\b/g, ' ')
    .replace(/[^a-z0-9]/g, '');
  if (rawName && rawName.length >= 2) {
    for (const tld of ['com', 'in', 'io', 'ai', 'co']) {
      candidates.push(`https://${rawName}.${tld}`);
    }
  }
  return Array.from(new Set(candidates)).filter(isSafeExternalUrl);
};

/**
 * Verify an employer website, discover career pages/ATS boards, and extract genuinely published
 * business contact details (never guessing emails or scraping personal contacts).
 */
export const verifyAndEnrichCompany = async (company = {}) => {
  const now = new Date().toISOString();
  const candidates = buildCandidateWebsites(company);
  let domain = normalizeDomain(company.officialDomain || company.domain || company.officialWebsite || '');
  let officialWebsite = company.officialWebsite || (domain ? `https://${domain}` : '');
  const companyId = company.companyId || makeCompanyId(domain || company.name);

  let homeHtml = null;
  for (const candUrl of candidates.slice(0, 6)) {
    const html = await fetchTextSafe(candUrl, 4500);
    if (html && !/domain is for sale|parked domain|buy this domain/i.test(html)) {
      homeHtml = html;
      officialWebsite = candUrl;
      domain = normalizeDomain(candUrl);
      break;
    }
  }

  if (!homeHtml) {
    const atsBoards = await probeAllAtsBoardsForCompany(domain || company.name).catch(() => []);
    const primaryAts = atsBoards[0] || null;
    const enriched = {
      ...company,
      companyId,
      officialDomain: domain,
      officialWebsite: primaryAts ? officialWebsite : '',
      atsProvider: company.atsProvider || primaryAts?.atsProvider || '',
      atsIdentifier: company.atsIdentifier || primaryAts?.atsIdentifier || '',
      atsCompanySlug: company.atsCompanySlug || primaryAts?.atsIdentifier || '',
      careersUrl: company.careersUrl || primaryAts?.careerUrl || '',
      verificationStatus: primaryAts ? 'partial' : 'unverified',
      verificationConfidence: primaryAts ? 0.65 : 0.3,
      lastVerifiedAt: now,
      discoveredAt: company.discoveredAt || now,
    };
    await upsertCompany(enriched);
    return enriched;
  }

  const susp = detectSuspiciousDomain(domain, homeHtml);
  const jsonLd = extractJsonLdOrganization(homeHtml);
  const homeMeta = extractMetaCompanyDetails(homeHtml, officialWebsite);
  const links = extractNavAndCareerLinks(homeHtml, officialWebsite);

  const pagesToInspect = [
    { url: officialWebsite, html: homeHtml },
  ];
  for (const subUrl of [links.contactUrl, links.aboutUrl, links.careersUrl].filter(Boolean)) {
    const subHtml = await fetchTextSafe(subUrl, 6000);
    if (subHtml) pagesToInspect.push({ url: subUrl, html: subHtml });
  }

  const recruitmentEmails = [];
  const publicEmails = [];
  const publicPhoneNumbers = [];
  const officeAddresses = jsonLd?.address ? [{ address: jsonLd.address, sourceUrl: officialWebsite }] : [];
  if (homeMeta.address) {
    officeAddresses.push({ address: homeMeta.address, sourceUrl: officialWebsite });
  }

  for (const page of pagesToInspect) {
    const em = extractPublishedEmailsFromHtml(page.html, domain, page.url);
    recruitmentEmails.push(...em.recruitmentEmails);
    publicEmails.push(...em.publicEmails);
    publicPhoneNumbers.push(...extractPublishedPhonesFromHtml(page.html, page.url));
    if (page.url !== officialWebsite) {
      const subMeta = extractMetaCompanyDetails(page.html, page.url);
      if (subMeta.address) {
        officeAddresses.push({ address: subMeta.address, sourceUrl: page.url });
      }
    }
  }

  const dedupBy = (arr, key) => {
    const map = new Map();
    for (const item of arr) {
      if (item[key] && !map.has(item[key])) map.set(item[key], item);
    }
    return Array.from(map.values());
  };

  let primaryAts = links.atsLinks[0]?.ats || (company.atsProvider ? { atsProvider: company.atsProvider, atsIdentifier: company.atsIdentifier } : null);
  if (!primaryAts) {
    const probed = await probeAllAtsBoardsForCompany(domain || company.name).catch(() => []);
    primaryAts = probed[0] || null;
  }

  const verifiedCount =
    (homeHtml ? 1 : 0) +
    (links.careersUrl || primaryAts ? 1 : 0) +
    (jsonLd ? 1 : 0) +
    (recruitmentEmails.length + publicEmails.length > 0 ? 1 : 0);

  const verificationStatus = susp.suspicious
    ? 'suspicious'
    : verifiedCount >= 2
      ? 'verified'
      : 'partial';
  const verificationConfidence = susp.suspicious ? 0.1 : Math.min(0.98, 0.4 + verifiedCount * 0.15);
  const dedupAddresses = dedupBy(officeAddresses, 'address');
  const dedupPhones = dedupBy(publicPhoneNumbers, 'phone');
  const inferredIndia =
    domain.endsWith('.in') ||
    dedupPhones.some((p) => String(p.phone || '').startsWith('+91')) ||
    dedupAddresses.some((a) => /\bindia\b/i.test(a.address || ''));

  const enriched = {
    ...company,
    companyId,
    officialDomain: domain,
    officialWebsite,
    description: company.description || jsonLd?.description || homeMeta.description || '',
    industry: (company.industry && company.industry !== 'Technology' ? company.industry : '') || jsonLd?.industry || company.industry || 'Technology',
    foundedYear: company.foundedYear || jsonLd?.foundedYear || '',
    companySize: company.companySize || jsonLd?.companySize || '',
    headquarters: company.headquarters || dedupAddresses[0]?.address || '',
    country: (company.country && company.country !== 'Global' ? company.country : '') || jsonLd?.country || (inferredIndia ? 'India' : company.country || 'Global'),
    careersUrl: company.careersUrl || links.careersUrl || primaryAts?.careerUrl || '',
    aboutUrl: company.aboutUrl || links.aboutUrl || '',
    contactUrl: company.contactUrl || links.contactUrl || '',
    linkedinCompanyUrl: company.linkedinCompanyUrl || links.linkedinCompanyUrl || jsonLd?.sameAs?.find((u) => /linkedin\.com\/company/i.test(u)) || '',
    logoUrl: company.logoUrl || jsonLd?.logo || homeMeta.logoUrl || '',
    publicEmails: dedupBy(publicEmails, 'email'),
    recruitmentEmails: dedupBy(recruitmentEmails, 'email'),
    publicPhoneNumbers: dedupPhones,
    officeAddresses: dedupAddresses,
    atsProvider: primaryAts?.atsProvider || company.atsProvider || '',
    atsIdentifier: primaryAts?.atsIdentifier || company.atsIdentifier || '',
    atsCompanySlug: primaryAts?.atsIdentifier || company.atsCompanySlug || '',
    verified: verificationStatus === 'verified',
    verificationStatus,
    verificationConfidence,
    suspiciousReason: susp.reason || '',
    sourceReferences: Array.from(new Set([...(company.sourceReferences || []), officialWebsite])),
    discoveredAt: company.discoveredAt || now,
    lastVerifiedAt: now,
    enabled: !susp.suspicious,
  };

  await upsertCompany(enriched);
  return enriched;
};
