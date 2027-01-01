import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { logger } from '../../../config/logger.js';
import { evaluateJobEligibility } from '../jobEligibility.service.js';
import { sanitizeCompanyLogoUrl } from '../branding.service.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CHECKPOINT_PATH = path.resolve(__dirname, '../../../data/unstop_discovery_checkpoint.json');

const readCheckpoint = () => {
  try {
    if (!fs.existsSync(CHECKPOINT_PATH)) return { internshipPage: 1, jobPage: 1, totalDiscovered: 0, lastRunAt: '' };
    return JSON.parse(fs.readFileSync(CHECKPOINT_PATH, 'utf8'));
  } catch {
    return { internshipPage: 1, jobPage: 1, totalDiscovered: 0, lastRunAt: '' };
  }
};

const writeCheckpoint = (cp) => {
  fs.mkdirSync(path.dirname(CHECKPOINT_PATH), { recursive: true });
  fs.writeFileSync(CHECKPOINT_PATH, JSON.stringify({ ...cp, lastRunAt: new Date().toISOString() }, null, 2), 'utf8');
};

const fetchUnstopPage = async (opportunity = 'internships', page = 1, perPage = 40) => {
  const url = `https://unstop.com/api/public/opportunity/search-result?opportunity=${encodeURIComponent(opportunity)}&per_page=${perPage}&page=${page}`;
  const res = await fetch(url, {
    headers: { 'User-Agent': 'SkillVerseAI/1.0', Accept: 'application/json' },
    signal: AbortSignal.timeout(12000),
  });
  if (!res.ok) return { items: [], total: 0, status: res.status };
  const data = await res.json().catch(() => null);
  const items = Array.isArray(data?.data?.data) ? data.data.data : [];
  return { items, total: Number(data?.data?.total || 0), status: res.status };
};

/**
 * Direct public JSON API connector for Unstop internships & jobs.
 * Zero search-provider credits consumed. Strictly filters to India-eligible tech roles.
 */
export const discoverUnstopJobs = async ({
  maxPagesPerType = 4,
  perPage = 40,
  resumeFromCheckpoint = true,
  onLog = null,
} = {}) => {
  const log = (msg) => { if (typeof onLog === 'function') onLog(msg); };
  const cp = resumeFromCheckpoint ? readCheckpoint() : { internshipPage: 1, jobPage: 1, totalDiscovered: 0 };

  const seen = new Set();
  const jobs = [];
  let rawFetched = 0;
  let nextInternPage = cp.internshipPage || 1;
  let nextJobPage = cp.jobPage || 1;

  // Fetch all requested internship + job pages concurrently (cuts ~20s sequential -> ~3s)
  const requests = [];
  for (const type of ['internships', 'jobs']) {
    const startPage = type === 'internships' ? nextInternPage : nextJobPage;
    for (let i = 0; i < maxPagesPerType; i += 1) {
      requests.push({ type, page: startPage + i });
    }
  }

  const pageResults = await Promise.all(
    requests.map(async ({ type, page }) => {
      const data = await fetchUnstopPage(type, page, perPage).catch(() => ({ items: [], total: 0, status: 0 }));
      log(`Unstop ${type} page ${page}: HTTP ${data.status}, ${data.items.length} items (total available: ${data.total})`);
      return { type, page, ...data };
    })
  );

  for (const type of ['internships', 'jobs']) {
    const resultsForType = pageResults.filter((r) => r.type === type).sort((a, b) => a.page - b.page);
    let advanced = type === 'internships' ? nextInternPage : nextJobPage;
    for (const r of resultsForType) {
      if (!r.items.length) {
        advanced = 1;
        break;
      }
      rawFetched += r.items.length;
      advanced = r.page + 1;
      for (const item of r.items) {
        const publicUrl = String(item?.public_url || '').replace(/^\/+/, '');
        if (!publicUrl) continue;
        const canonical = `https://unstop.com/${publicUrl}`;
        if (seen.has(canonical)) continue;
        seen.add(canonical);

        const title = String(item?.title || '').trim();
        const companyName = String(item?.organisation?.name || '').trim();
        if (!title || !companyName) continue;

        const locs = Array.isArray(item?.jobDetail?.locations) ? item.jobDetail.locations.filter(Boolean) : [];
        const location = locs.length > 0 ? locs.join(', ') : 'India';
        const elig = evaluateJobEligibility({
          title,
          location,
          workMode: locs.some((l) => /remote|work from home/i.test(l)) ? 'remote' : '',
        });
        if (!elig.indiaEligible || !elig.isTechJob) continue;

        const logoUrl = sanitizeCompanyLogoUrl(item?.logoUrl2 || item?.thumb || '');
        jobs.push({
          companyName,
          title,
          location,
          indiaState: elig.indiaState,
          logoUrl,
          employmentType: type === 'internships' ? 'internship' : 'full-time',
          experienceLevel: type === 'internships' ? 'internship' : 'fresher',
          originalSourceUrl: canonical,
          sourceUrl: canonical,
          applyUrl: canonical,
          applyUrlKind: 'listing',
          source: 'unstop',
          sourceJobId: String(item?.id || ''),
          discoveryProvider: 'unstop_public_api',
          indiaEligible: true,
          indiaPriority: elig.indiaPriority,
          indiaRank: elig.indiaRank,
          isTechJob: true,
          techReason: elig.techReason,
          locationReason: elig.locationReason,
        });
      }
    }
    if (type === 'internships') nextInternPage = advanced;
    else nextJobPage = advanced;
  }

  writeCheckpoint({
    internshipPage: nextInternPage,
    jobPage: nextJobPage,
    totalDiscovered: (cp.totalDiscovered || 0) + jobs.length,
  });

  logger.info({ rawFetched, techIndiaKept: jobs.length, nextInternPage, nextJobPage }, '[UnstopDiscovery] Completed');
  return {
    jobs,
    stats: { rawFetched, uniqueTechIndia: jobs.length, nextInternPage, nextJobPage },
  };
};

// Backwards-compatible alias for globalSources.service.js
export const scrapeUnstopJobs = async ({ limit = 40 } = {}) => {
  const maxPagesPerType = Math.max(1, Math.ceil(limit / 40));
  const res = await discoverUnstopJobs({ maxPagesPerType, perPage: 40, resumeFromCheckpoint: false });
  return res.jobs.slice(0, limit);
};
