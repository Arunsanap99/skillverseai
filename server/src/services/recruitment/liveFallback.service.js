import { fetchJobsFromAts } from './ats/index.js';
import { CURATED_VERIFIED_EMPLOYERS } from './curatedEmployers.js';
import { resolveCompanyBranding, sanitizeCompanyLogoUrl } from './branding.service.js';
import { resolveNormalizedApplicationUrls } from './directApply.service.js';
import { buildLinkedInJobSearchUrl } from './sources/linkedin.service.js';
import { makeCompanyId, makeJobId, makeJobFingerprint } from './security.js';
import { isHiringExpired } from './deadline.js';
import { logger } from '../../config/logger.js';

const FALLBACK_CONCURRENCY = 6;
const MAX_JOBS_PER_COMPANY = 15;
const FALLBACK_BOARD_PROVIDERS = new Set(['greenhouse', 'lever', 'ashby', 'smartrecruiters', 'workday', 'workable']);
const SKIP_FALLBACK_DOMAINS = new Set(['nvidia.com', 'hashicorp.com', 'salesforce.com']);

const selectFallbackEmployers = () =>
  CURATED_VERIFIED_EMPLOYERS.filter(
    (e) =>
      e.atsProvider &&
      e.atsIdentifier &&
      FALLBACK_BOARD_PROVIDERS.has(String(e.atsProvider).toLowerCase()) &&
      !SKIP_FALLBACK_DOMAINS.has(String(e.domain || '').toLowerCase())
  );

/**
 * Fetch fresh, 100% real jobs directly from verified public official ATS APIs strictly in-memory.
 * Used ONLY when Firestore Spark daily read quota is exhausted and memoryStore.jobs is empty,
 * so the live portal never drops to "0 Active Jobs" while waiting for quota reset.
 */
export const fetchLiveAtsFallback = async ({ maxPerCompany = MAX_JOBS_PER_COMPANY } = {}) => {
  const employers = selectFallbackEmployers();
  const queue = [...employers];
  const companies = [];
  const jobs = [];
  const nowIso = new Date().toISOString();
  const sevenDaysAgoMs = Date.now() - 7 * 86400000;

  const runWorker = async () => {
    while (queue.length > 0) {
      const emp = queue.shift();
      if (!emp) return;
      const companyId = makeCompanyId(emp.domain || emp.name);
      const compBase = {
        companyId,
        name: emp.name,
        alphabet: String(emp.name || 'C').charAt(0).toUpperCase(),
        domain: emp.domain,
        officialDomain: emp.domain,
        officialWebsite: emp.officialWebsite || '',
        careersUrl: emp.careersUrl || '',
        careerUrl: emp.careersUrl || '',
        country: emp.country || 'Global',
        industry: emp.industry || 'Technology',
        atsProvider: emp.atsProvider,
        atsIdentifier: emp.atsIdentifier,
        verified: true,
        verificationStatus: 'verified',
        status: 'active',
        linkedinJobsUrl: buildLinkedInJobSearchUrl({ companyName: emp.name }),
      };

      try {
        const fetched = await fetchJobsFromAts(compBase, { maxPages: 1, timeoutMs: 7000, maxRetries: 0 });
        if (!Array.isArray(fetched) || fetched.length === 0) continue;

        const fresh = fetched
          .filter((j) => {
            if (isHiringExpired(j)) return false;
            if (j.postedAt) {
              const ms = Date.parse(j.postedAt);
              if (Number.isFinite(ms) && ms < sevenDaysAgoMs) return false;
            }
            return true;
          })
          .sort((a, b) => new Date(b.postedAt || 0) - new Date(a.postedAt || 0))
          .slice(0, maxPerCompany);

        const picked = fresh.length > 0 ? fresh : fetched.slice(0, Math.min(5, maxPerCompany));
        const brand = await resolveCompanyBranding({
          name: emp.name,
          domain: emp.domain,
          officialWebsite: emp.officialWebsite,
          careersUrl: emp.careersUrl,
        }).catch(() => null);
        const logoUrl = sanitizeCompanyLogoUrl(brand?.logoUrl || '');
        const primaryColor = brand?.primaryColor || '';

        companies.push({
          ...compBase,
          logoUrl,
          primaryColor,
          totalJobs: picked.length,
          activeJobs: picked.length,
          lastScannedAt: nowIso,
        });

        for (const raw of picked) {
          const sourceJobId = String(raw.sourceJobId || '').trim();
          const jobId = makeJobId(companyId, sourceJobId || raw.applyUrl || raw.title);
          const urls = resolveNormalizedApplicationUrls(raw, compBase);
          if (!urls.directApplyUrl) continue;
          jobs.push({
            ...raw,
            jobId,
            companyId,
            companyName: emp.name,
            companyDomain: emp.domain,
            logoUrl,
            primaryColor,
            companyVerified: true,
            applyUrl: urls.directApplyUrl,
            directApplyUrl: urls.directApplyUrl,
            originalApplyUrl: urls.directApplyUrl,
            originalSourceUrl: urls.originalSourceUrl || urls.directApplyUrl,
            companyWebsiteUrl: urls.companyWebsiteUrl || emp.officialWebsite || '',
            companyCareersUrl: urls.companyCareersUrl || emp.careersUrl || '',
            jobDetailsUrl: `/app/recruitment/jobs/${encodeURIComponent(jobId)}`,
            applyUrlKind: 'direct',
            linkedinSearchUrl: buildLinkedInJobSearchUrl({
              title: raw.title,
              companyName: emp.name,
              location: raw.location,
            }),
            firstSeenAt: raw.postedAt || nowIso,
            lastSeenAt: nowIso,
            lastVerifiedAt: nowIso,
            status: 'published',
            fingerprint: makeJobFingerprint({
              companyId,
              title: raw.title,
              location: raw.location,
              sourceJobId,
              applyUrl: urls.directApplyUrl,
            }),
          });
        }
      } catch (err) {
        logger.debug({ company: emp.name, err: err.message }, 'Live ATS fallback skipped employer');
      }
    }
  };

  await Promise.all(Array.from({ length: Math.min(FALLBACK_CONCURRENCY, queue.length) }, () => runWorker()));
  logger.info({ companies: companies.length, jobs: jobs.length }, 'Live ATS in-memory fallback hydrated');
  return { companies, jobs };
};

