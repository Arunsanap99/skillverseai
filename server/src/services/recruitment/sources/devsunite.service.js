import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { runWithBrowserContext } from '../browserManager.service.js';
import { sanitizeListingUrl, buildVerifiedVacancyIndex } from '../directApply.service.js';
import { resolveDirectApplyUrl } from '../directApplyResolver.service.js';
import { listAllJobsRaw } from '../recruitmentDb.service.js';
import { buildLinkedInJobSearchUrl } from './linkedin.service.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CHECKPOINT_PATH = path.resolve(__dirname, '../../../data/devsunite_discovery_checkpoint.json');

export const DEVSUNITE_DISCOVERY_PATHS = [
  '/jobs',
  '/internships',
  '/remote-jobs',
  '/software-engineer-jobs',
  '/frontend-developer-jobs',
  '/backend-developer-jobs',
  '/full-stack-developer-jobs',
  '/ai-ml-engineer-jobs',
  '/data-analyst-jobs',
  '/devops-engineer-jobs',
  '/mobile-developer-jobs',
];

const readCheckpoint = () => {
  try {
    if (!fs.existsSync(CHECKPOINT_PATH)) return { nextPathIndex: 0, totalDiscovered: 0, lastRunAt: '', stopReason: '' };
    return JSON.parse(fs.readFileSync(CHECKPOINT_PATH, 'utf8'));
  } catch {
    return { nextPathIndex: 0, totalDiscovered: 0, lastRunAt: '', stopReason: '' };
  }
};

const writeCheckpoint = (cp) => {
  fs.mkdirSync(path.dirname(CHECKPOINT_PATH), { recursive: true });
  fs.writeFileSync(CHECKPOINT_PATH, JSON.stringify({ ...cp, lastRunAt: new Date().toISOString() }, null, 2), 'utf8');
};

/**
 * Build a safe public DevsUnite jobs listing URL.
 */
export const buildDevsUniteSearchUrl = ({ keywords = '', listingPath = '/jobs' } = {}) => {
  const safePath = listingPath.startsWith('/') ? listingPath : '/jobs';
  const q = String(keywords || '').trim();
  if (!q) return `https://devsunite.com${safePath}`;
  const params = new URLSearchParams({ q });
  return `https://devsunite.com${safePath}?${params.toString()}`;
};

/**
 * Continuous multi-category & scroll-paginated public DevsUnite discovery.
 * No login, cookies, or CAPTCHA/rate-limit bypass.
 * Automatically resumes from the last saved checkpoint path index.
 */
export const scrapeDevsUniteJobs = async ({
  maxJobs = 120,
  maxCategories = 4,
  scrollRounds = 4,
  keywords = '',
  resumeFromCheckpoint = true,
  onLog = null,
  shouldCancel = null,
} = {}) => {
  const log = (msg) => {
    if (typeof onLog === 'function') onLog(msg);
  };

  const checkpoint = resumeFromCheckpoint ? readCheckpoint() : { nextPathIndex: 0, totalDiscovered: 0 };
  const startIdx = checkpoint.nextPathIndex % DEVSUNITE_DISCOVERY_PATHS.length;
  const targets = Array.from({ length: Math.min(maxCategories, DEVSUNITE_DISCOVERY_PATHS.length) }, (_, i) => ({
    idx: (startIdx + i) % DEVSUNITE_DISCOVERY_PATHS.length,
    path: DEVSUNITE_DISCOVERY_PATHS[(startIdx + i) % DEVSUNITE_DISCOVERY_PATHS.length],
  }));

  return runWithBrowserContext({
    sourceId: 'devsunite',
    persistSession: false,
    maxRetries: 0,
    fn: async (context) => {
      const page = await context.newPage();
      const seen = new Set();
      const rawJobs = [];
      let stopReason = 'completed';
      let lastCompletedIdx = startIdx;

      for (const target of targets) {
        if (shouldCancel?.()) {
          stopReason = 'cancelled';
          break;
        }
        if (rawJobs.length >= maxJobs) {
          stopReason = 'max_jobs_reached';
          break;
        }

        const targetUrl = buildDevsUniteSearchUrl({ keywords, listingPath: target.path });
        log(`Scanning DevsUnite category: ${targetUrl}`);
        const response = await page.goto(targetUrl, {
          waitUntil: 'domcontentloaded',
          timeout: 25000,
        }).catch(() => null);

        const status = response?.status() || 0;
        if (status === 429) {
          stopReason = 'rate_limited_429';
          log('DevsUnite returned HTTP 429; stopping cleanly without retry.');
          break;
        }
        if (!response?.ok()) {
          log(`DevsUnite ${target.path} unavailable (HTTP ${status || 'error'}), skipping category.`);
          continue;
        }

        const gated = await page.evaluate(() =>
          /captcha|turnstile|recaptcha|hcaptcha|verify you are human|sign in to continue/i.test(
            document.body?.innerText || ''
          )
        ).catch(() => false);
        if (gated) {
          stopReason = 'verification_gate';
          log('DevsUnite presented a verification/login gate; stopping without bypass.');
          break;
        }

        await page.waitForSelector('a[href^="/jobs/"]', { timeout: 15000 }).catch(() => {});
        await page.waitForTimeout(1000);

        // Incremental scroll pagination to load additional cards beyond initial viewport
        for (let r = 0; r < scrollRounds && rawJobs.length < maxJobs; r += 1) {
          await page.evaluate(() => window.scrollBy(0, document.body.scrollHeight)).catch(() => {});
          await page.waitForTimeout(900);
        }

        const batch = await page.locator('a[href^="/jobs/"]').evaluateAll(
          (anchors, remaining) => {
            const out = [];
            const localSeen = new Set();
            for (const a of anchors) {
              const href = a.getAttribute('href') || '';
              if (!/^\/jobs\/[a-z0-9-]{10,}$/i.test(href) || localSeen.has(href)) continue;
              localSeen.add(href);
              const title = (a.innerText || '').trim();
              if (!title || title.length < 3) continue;

              const card = a.closest('article, li, [class*="card"], [class*="job"], div.rounded-xl, div.rounded-lg') || a.parentElement?.parentElement;
              const cardLines = (card?.innerText || '')
                .split(/\r?\n/)
                .map((s) => s.trim())
                .filter((s) => s.length > 1 && s !== title && !/^(apply|save|new|hot|featured|view)$/i.test(s));
              const companyName = cardLines[0] || '';
              const location = cardLines.find((l) => /india|remote|hybrid|bangalore|bengaluru|hyderabad|pune|mumbai|delhi|noida|chennai|gurugram|gurgaon|us|uk|europe|canada/i.test(l)) || '';
              if (!companyName) continue;

              out.push({ title, companyName, location, rawUrl: `https://devsunite.com${href}` });
              if (out.length >= remaining) break;
            }
            return out;
          },
          maxJobs - rawJobs.length
        );

        let addedFromCat = 0;
        for (const item of batch) {
          if (seen.has(item.rawUrl)) continue;
          seen.add(item.rawUrl);
          rawJobs.push(item);
          addedFromCat += 1;
        }
        log(`DevsUnite ${target.path}: +${addedFromCat} unique jobs (running total: ${rawJobs.length})`);
        if (rawJobs.length >= maxJobs) {
          // Stay on this category so the next batch continues collecting remaining listings
          lastCompletedIdx = target.idx;
          stopReason = 'max_jobs_reached';
          break;
        }
        lastCompletedIdx = (target.idx + 1) % DEVSUNITE_DISCOVERY_PATHS.length;
      }

      const existingJobs = await listAllJobsRaw().catch(() => []);
      const vacancyIndex = buildVerifiedVacancyIndex(existingJobs);
      const jobs = [];
      let directResolved = 0;

      for (const j of rawJobs) {
        const cleanUrl = sanitizeListingUrl(j.rawUrl);
        const resolved = await resolveDirectApplyUrl(
          {
            companyName: j.companyName,
            title: j.title,
            location: j.location || '',
            originalSourceUrl: cleanUrl,
            sourceUrl: cleanUrl,
            source: 'devsunite',
          },
          existingJobs,
          { vacancyIndex }
        );
        if (resolved.directApplyUrl) directResolved += 1;
        jobs.push({
          ...resolved,
          companyName: j.companyName,
          title: j.title,
          location: j.location || '',
          originalSourceUrl: cleanUrl,
          sourceUrl: cleanUrl,
          source: 'devsunite',
          linkedInSearchUrl: resolved.directApplyUrl
            ? ''
            : buildLinkedInJobSearchUrl({ title: j.title, companyName: j.companyName, location: j.location || '' }),
        });
      }

      writeCheckpoint({
        nextPathIndex: lastCompletedIdx,
        totalDiscovered: (checkpoint.totalDiscovered || 0) + jobs.length,
        stopReason,
      });

      return {
        jobs,
        directResolved,
        stats: {
          discovered: jobs.length,
          directResolved,
          unresolved: Math.max(0, jobs.length - directResolved),
          categoriesScanned: targets.length,
          nextPathIndex: lastCompletedIdx,
          stopReason,
        },
      };
    },
  });
};
