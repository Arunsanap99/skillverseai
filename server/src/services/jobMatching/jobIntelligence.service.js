import crypto from 'crypto';
import { listAllJobsRaw } from '../recruitment/recruitmentDb.service.js';
import { validateJobRecord } from '../recruitment/jobValidator.service.js';
import {
  extractSkillsFromText,
  generateTextEmbedding,
  normalizeSkillList,
} from './skillTaxonomy.service.js';
import { JM_COLLECTIONS, jobMatchingDb } from './jobMatchingDb.service.js';

function isValidHttpUrl(url = '') {
  try {
    const u = new URL(String(url));
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

export function verifyApplicationUrl(url = '') {
  if (!isValidHttpUrl(url)) {
    return { applicationUrl: '', applicationUrlStatus: 'unavailable' };
  }
  const u = new URL(String(url));
  const host = u.hostname.toLowerCase();
  if (
    /^(localhost|127\.0\.0\.1|0\.0\.0\.0)$/i.test(host) ||
    /example\.com$/i.test(host) ||
    /(whatsapp\.com|wa\.me|t\.me|telegram\.|discord\.|instagram\.com|youtube\.com|youtu\.be|facebook\.com|twitter\.com|x\.com)/i.test(host)
  ) {
    return { applicationUrl: '', applicationUrlStatus: 'unavailable' };
  }
  const isDirectAtsOrCompany =
    /(greenhouse\.io|lever\.co|ashbyhq\.com|workable\.com|smartrecruiters\.com|myworkdayjobs\.com|icims\.com|jobvite\.com|bamboohr\.com|rippling\.com)/i.test(
      host
    );
  const isAggregator = /(hiredoor\.in|remotive\.com|arbeitnow\.com|remoteok\.com|himalayas\.app|weworkremotely\.com)/i.test(host);
  return {
    applicationUrl: u.toString(),
    applicationUrlStatus: isDirectAtsOrCompany || (!isAggregator && host.includes('.')) ? 'verified' : 'aggregator',
  };
}

function parseExperienceRange(job) {
  const text = `${job.title || ''} ${job.experience || ''} ${job.description || ''}`;
  const rangeMatch = text.match(/(\d+)\s*[-–to]+\s*(\d+)\s*(?:years?|yrs?)/i);
  if (rangeMatch) {
    return { minExperience: Number(rangeMatch[1]), maxExperience: Number(rangeMatch[2]) };
  }
  const plusMatch = text.match(/(\d+)\+?\s*(?:years?|yrs?)/i);
  if (plusMatch) {
    return { minExperience: Number(plusMatch[1]), maxExperience: Number(plusMatch[1]) + 3 };
  }
  if (/fresher|intern|entry[\s-]?level|0[\s-]?1\s*yr/i.test(text) || job.experienceLevel === 'fresher' || job.experienceLevel === 'internship') {
    return { minExperience: 0, maxExperience: 1 };
  }
  if (job.experienceLevel === 'senior') return { minExperience: 4, maxExperience: 10 };
  if (job.experienceLevel === 'mid') return { minExperience: 2, maxExperience: 5 };
  return { minExperience: null, maxExperience: null };
}

function splitMandatoryAndPreferred(job) {
  const desc = String(job.description || '');
  const baseSkills = normalizeSkillList([...(job.skills || []), ...extractSkillsFromText(`${job.title || ''} ${desc}`)]);

  // Look for "preferred" / "nice to have" / "good to have" section
  const prefIdx = desc.search(/\b(preferred|nice to have|good to have|bonus|optional)\b/i);
  if (prefIdx === -1) {
    return { mandatorySkills: baseSkills, preferredSkills: [] };
  }
  const mandatoryText = desc.slice(0, prefIdx);
  const preferredText = desc.slice(prefIdx);

  const mandExtracted = extractSkillsFromText(`${job.title || ''} ${mandatoryText}`);
  const prefExtracted = extractSkillsFromText(preferredText).filter(
    (s) => !mandExtracted.some((m) => m.toLowerCase() === s.toLowerCase())
  );

  const mandatorySkills = mandExtracted.length > 0 ? normalizeSkillList([...(job.skills || []), ...mandExtracted]) : baseSkills;
  return {
    mandatorySkills,
    preferredSkills: normalizeSkillList(prefExtracted),
  };
}

function parseSalary(job) {
  if (job.salaryMin || job.salaryMax) {
    return {
      salaryMin: job.salaryMin || null,
      salaryMax: job.salaryMax || null,
      salaryCurrency: job.salaryCurrency || 'INR',
      salaryText: job.salary || null,
    };
  }
  const raw = String(job.salary || job.ctc || '');
  const lpa = raw.match(/(\d+(?:\.\d+)?)\s*(?:[-–to]+\s*(\d+(?:\.\d+)?))?\s*LPA/i);
  if (lpa) {
    return {
      salaryMin: Number(lpa[1]) * 100000,
      salaryMax: lpa[2] ? Number(lpa[2]) * 100000 : Number(lpa[1]) * 100000,
      salaryCurrency: 'INR',
      salaryText: raw,
    };
  }
  return { salaryMin: null, salaryMax: null, salaryCurrency: null, salaryText: raw || null };
}

export function isJobExpiredOrClosed(job) {
  const status = String(job.status || 'active').toLowerCase();
  if (['closed', 'expired', 'archived', 'inactive', 'deleted'].includes(status)) return true;
  if (job.deadline) {
    const dl = new Date(job.deadline).getTime();
    if (!Number.isNaN(dl) && dl < Date.now()) return true;
  }
  return false;
}

export class JobIntelligenceService {
  static async normalizeJob(job) {
    const jobId = String(job?.id || job?.jobId || '').trim();
    if (!jobId) return null;
    const contentSeed = `v3|${job.title || ''}|${job.company || job.companyName || ''}|${job.description || ''}|${(job.skills || []).join(',')}|${job.location || ''}|${job.status || 'active'}|${job.directApplyUrl || ''}|${job.originalApplyUrl || ''}|${job.careersUrl || ''}|${job.officialWebsite || ''}|${job.applyUrl || ''}`;
    const contentHash = crypto.createHash('sha1').update(contentSeed).digest('hex');

    const cached = await jobMatchingDb.getDoc(JM_COLLECTIONS.jobIntelligence, jobId);
    if (
      cached &&
      cached.contentHash === contentHash &&
      Array.isArray(cached.embedding) &&
      (!cached.applicationUrl || verifyApplicationUrl(cached.applicationUrl).applicationUrl)
    ) {
      return cached;
    }

    const { mandatorySkills, preferredSkills } = splitMandatoryAndPreferred(job);
    const { minExperience, maxExperience } = parseExperienceRange(job);
    const salary = parseSalary(job);
    const location = String(job.location || 'Not specified').trim();
    const workMode = String(job.workMode || (/remote/i.test(location) ? 'remote' : /hybrid/i.test(location) ? 'hybrid' : 'onsite')).toLowerCase();
    const isRemote = workMode === 'remote' || /\bremote\b/i.test(location);
    const isInternational = /\b(usa|us|uk|europe|germany|singapore|canada|dubai|uae|global|worldwide|international)\b/i.test(location);
    const visaSponsorship = /\bvisa sponsorship|relocation support|sponsorship available\b/i.test(job.description || '');
    const expired = isJobExpiredOrClosed(job);

    const embedText = `${job.title || ''} ${job.company || ''} ${mandatorySkills.join(' ')} ${preferredSkills.join(' ')} ${String(job.description || '').slice(0, 1200)}`;
    const emb = await generateTextEmbedding(embedText);

    // Priority 1: Verified company/ATS URLs (directApplyUrl, originalApplyUrl, companyApplyUrl, applyUrl if non-aggregator, careersUrl, officialWebsite)
    // Priority 2: Aggregator/HireDoor fallback (applyUrl, sourceUrl, applicationUrl) — never WhatsApp/social links
    const candidates = [
      job.directApplyUrl,
      job.originalApplyUrl,
      job.companyApplyUrl,
      job.applyUrl,
      job.careersUrl,
      job.officialWebsite,
      job.sourceUrl,
      job.applicationUrl,
    ].filter(Boolean);
    let applicationUrl = '';
    let applicationUrlStatus = 'unavailable';
    let firstAggregatorFallback = null;
    for (const c of candidates) {
      const checked = verifyApplicationUrl(c);
      if (!checked.applicationUrl) continue;
      if (checked.applicationUrlStatus === 'verified') {
        applicationUrl = checked.applicationUrl;
        applicationUrlStatus = checked.applicationUrlStatus;
        break;
      }
      if (!firstAggregatorFallback) {
        firstAggregatorFallback = checked;
      }
    }
    if (!applicationUrl && firstAggregatorFallback) {
      applicationUrl = firstAggregatorFallback.applicationUrl;
      applicationUrlStatus = firstAggregatorFallback.applicationUrlStatus;
    }
    const normalized = {
      id: jobId,
      jobId,
      title: job.title || 'Untitled Role',
      company: job.company || job.companyName || 'Unknown Company',
      companyLogo: job.companyLogo || '',
      mandatorySkills,
      preferredSkills,
      allSkills: normalizeSkillList([...mandatorySkills, ...preferredSkills]),
      minExperience,
      maxExperience,
      seniorityLevel:
        minExperience !== null && minExperience !== undefined
          ? minExperience >= 4
            ? 'senior'
            : minExperience >= 2
              ? 'mid'
              : minExperience >= 1
                ? 'junior'
                : /intern/i.test(job.title || '')
                  ? 'internship'
                  : 'fresher'
          : job.experienceLevel || 'fresher',
      employmentType: String(job.employmentType || job.type || 'full-time').toLowerCase(),
      workMode,
      location,
      isRemote,
      isInternational,
      ...salary,
      visaSponsorship,
      industry: job.category || job.industry || 'Technology',
      applicationUrl,
      applicationUrlStatus,
      postedAt: job.postedAt || job.createdAt || new Date().toISOString(),
      deadline: job.deadline || null,
      isActive: !expired,
      status: expired ? 'expired' : 'active',
      descriptionSnippet: String(job.description || '').slice(0, 320),
      embedding: emb.vector,
      embeddingVersion: emb.version,
      contentHash,
      analyzedAt: new Date().toISOString(),
    };

    await jobMatchingDb.setDoc(JM_COLLECTIONS.jobIntelligence, jobId, normalized, false);
    return normalized;
  }

  static async getActiveNormalizedJobs({ extraJobs = null } = {}) {
    let rawJobs = Array.isArray(extraJobs) ? extraJobs : null;
    if (!rawJobs) {
      const res = await listAllJobsRaw().catch(() => []);
      rawJobs = Array.isArray(res) ? res : [];
    }

    const seenFingerprints = new Set();
    const results = [];
    const HARD_INVALID_REASONS = new Set([
      'accessibility_or_nav_link',
      'marketing_or_culture_heading',
      'concatenated_marketing_copy',
      'fabricated_placeholder_description',
      'fraudulent_listing_signal',
      'non_job_url_path',
      'bare_career_landing_page',
    ]);

    for (const job of rawJobs) {
      const jid = job?.id || job?.jobId;
      if (!job || !jid || isJobExpiredOrClosed(job)) continue;
      const st = String(job.status || '').toLowerCase();
      if (['quarantined', 'invalid', 'rejected'].includes(st)) continue;
      const v = validateJobRecord(job);
      if (v.reasons.some((r) => HARD_INVALID_REASONS.has(r))) continue;
      const fp = `${String(job.title || '').toLowerCase().trim()}|${String(job.company || job.companyName || '').toLowerCase().trim()}|${String(job.location || '').toLowerCase().trim()}`;
      if (seenFingerprints.has(fp)) continue;
      seenFingerprints.add(fp);
      const norm = await this.normalizeJob(job);
      if (norm?.isActive) results.push(norm);
    }
    return results;
  }
}
