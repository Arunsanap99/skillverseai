import { extractDeterministicSkills, inferEmploymentType, inferExperienceLevel, inferWorkMode } from './ats/atsBase.js';
import { isSafeExternalUrl, sanitizeJobHtml } from './security.js';

const DEGREE_PATTERNS = ['B.Tech', 'B.E.', 'M.Tech', 'MCA', 'BCA', 'B.Sc', 'M.Sc', 'MBA', 'Ph.D'];

export const extractGradBatches = (text = '') => {
  const matches = String(text).match(/\b(202[2-9]|2030)\b/g) || [];
  return Array.from(new Set(matches)).slice(0, 6);
};

export const extractDegrees = (text = '') => {
  const s = String(text);
  return DEGREE_PATTERNS.filter((d) => {
    const esc = d.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(^|[^a-z0-9])${esc}([^a-z0-9]|$)`, 'i').test(s);
  });
};

export const extractExperienceRange = (text = '') => {
  const m = String(text).match(/\b(\d{1,2})\s*(?:-|to|–)\s*(\d{1,2})\s*(?:\+?\s*)?(?:years?|yrs?)\b/i);
  if (m) return { experienceMin: Number(m[1]), experienceMax: Number(m[2]) };
  const single = String(text).match(/\b(\d{1,2})\+\s*(?:years?|yrs?)\b/i);
  if (single) return { experienceMin: Number(single[1]), experienceMax: undefined };
  return { experienceMin: undefined, experienceMax: undefined };
};

export const detectProgramTags = (title = '', description = '') => {
  const s = `${title} ${description}`.toLowerCase();
  return {
    isOffCampus: /\boff[- ]?campus\b/.test(s),
    isGraduateProgram: /\bgraduate\s+(?:program|engineer|trainee)\b|\bnew\s+grad\b/.test(s),
    isApprenticeship: /\bapprentice(?:ship)?\b/.test(s),
    isInternship: /\bintern(?:ship)?\b/.test(s),
    isFresher: /\bfresher\b|\b0[-–]1\s*yr|\bentry[- ]?level\b/.test(s),
  };
};

export const validateAndFlagJob = (job) => {
  const flags = [];
  const desc = String(job.description || '').trim();
  if (desc.length < 30) flags.push('incomplete_description');
  if (!job.applyUrl) flags.push('missing_apply_url');
  else if (!isSafeExternalUrl(job.applyUrl)) flags.push('suspicious_link');
  if (job.applicationDeadline) {
    const dl = new Date(job.applicationDeadline);
    if (!Number.isNaN(dl.getTime()) && dl.getTime() < Date.now()) {
      flags.push('expired_deadline');
    }
  }
  if (/\b(?:pay\s+registration\s+fee|security\s+deposit|whatsapp\s+only\s+hiring)\b/i.test(desc)) {
    flags.push('suspicious_listing');
  }
  return flags;
};

/**
 * Extract structured schema.org JobPosting objects from permitted HTML pages.
 */
export const extractJobPostingJsonLd = (html = '', company = {}) => {
  const results = [];
  const rx = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let match;
  while ((match = rx.exec(String(html))) !== null) {
    try {
      const parsed = JSON.parse(match[1].trim());
      const items = Array.isArray(parsed) ? parsed : parsed?.['@graph'] ? parsed['@graph'] : [parsed];
      for (const item of items) {
        if (!item || item['@type'] !== 'JobPosting') continue;
        const cleanDesc = sanitizeJobHtml(item.description || '');
        const locObj = Array.isArray(item.jobLocation) ? item.jobLocation[0] : item.jobLocation;
        const addr = locObj?.address || {};
        const location = [addr.addressLocality, addr.addressRegion, addr.addressCountry].filter(Boolean).join(', ');
        const salaryVal = item.baseSalary?.value || {};
        results.push({
          companyId: company.companyId,
          companyName: item.hiringOrganization?.name || company.name,
          title: item.title || '',
          description: cleanDesc,
          location,
          country: addr.addressCountry || company.country || '',
          workMode: item.jobLocationType === 'TELECOMMUTE' ? 'remote' : inferWorkMode(`${location} ${cleanDesc}`),
          employmentType: inferEmploymentType(String(item.employmentType || item.title || '')),
          salaryMin: typeof salaryVal.minValue === 'number' ? salaryVal.minValue : undefined,
          salaryMax: typeof salaryVal.maxValue === 'number' ? salaryVal.maxValue : undefined,
          currency: item.baseSalary?.currency || undefined,
          applyUrl: item.url || company.careerUrl || '',
          postedAt: item.datePosted || null,
          applicationDeadline: item.validThrough || null,
          source: 'jsonld',
          sourceJobId: item.identifier?.value || item.url || item.title,
        });
      }
    } catch {
      // Ignore malformed JSON-LD blocks
    }
  }
  return results;
};

/**
 * Extract normalized jobs from standard RSS 2.0 / Atom XML feeds.
 */
export const extractJobsFromXmlFeed = (xml = '', company = {}) => {
  const items = [];
  const tag = (block, name) => {
    const m = block.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)<\\/${name}>`, 'i'));
    return m ? m[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').trim() : '';
  };
  const blocks = String(xml).match(/<(?:item|entry)\b[\s\S]*?<\/(?:item|entry)>/gi) || [];
  for (const b of blocks) {
    const title = sanitizeJobHtml(tag(b, 'title'));
    const link = tag(b, 'link') || (b.match(/<link[^>]*href=["']([^"']+)["']/i)?.[1] || '');
    const desc = sanitizeJobHtml(tag(b, 'description') || tag(b, 'content') || tag(b, 'summary'));
    const pubDate = tag(b, 'pubDate') || tag(b, 'updated') || tag(b, 'published') || null;
    const guid = tag(b, 'guid') || tag(b, 'id') || link || title;
    if (!title || !link) continue;
    items.push({
      companyId: company.companyId,
      companyName: company.name,
      title,
      description: desc,
      location: company.country || '',
      applyUrl: link,
      postedAt: pubDate ? new Date(pubDate).toISOString() : null,
      source: 'xml-rss',
      sourceJobId: guid,
    });
  }
  return items;
};

export const enrichExtractedJob = (rawJob) => {
  const cleanDesc = sanitizeJobHtml(rawJob.description || '');
  const combined = `${rawJob.title || ''} ${cleanDesc}`;
  const expRange = extractExperienceRange(combined);
  const programTags = detectProgramTags(rawJob.title, cleanDesc);
  const skills = Array.from(new Set([...(rawJob.skills || []), ...extractDeterministicSkills(combined)]));
  const eligibleBatches = rawJob.eligibleBatches?.length ? rawJob.eligibleBatches : extractGradBatches(combined);
  const eligibleDegrees = rawJob.eligibleDegrees?.length ? rawJob.eligibleDegrees : extractDegrees(combined);
  const employmentType = rawJob.employmentType || inferEmploymentType(combined);
  const experienceLevel = rawJob.experienceLevel || inferExperienceLevel(rawJob.title, cleanDesc, employmentType);
  const qualityFlags = validateAndFlagJob({ ...rawJob, description: cleanDesc });

  return {
    ...rawJob,
    description: cleanDesc,
    skills,
    eligibleBatches,
    eligibleDegrees,
    employmentType,
    experienceLevel,
    experienceMin: rawJob.experienceMin ?? expRange.experienceMin,
    experienceMax: rawJob.experienceMax ?? expRange.experienceMax,
    programTags,
    qualityFlags,
  };
};
