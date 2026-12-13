import { fetchJobsFromAts } from './ats/index.js';
import { resolveCompanyBranding } from './branding.service.js';
import { runCompanyDiscovery } from './companyDiscovery.service.js';
import { verifyAndEnrichCompany } from './companyVerification.service.js';
import { seedCuratedEmployers } from './curatedEmployers.js';
import { fetchJobsFromPlatform } from './sources/globalSources.service.js';
import { backfillHireDoorOriginalUrls, scrapeHireDoorJobs } from './sources/hiredoor.service.js';
import {
  chunkedBatchWrite,
  COLLECTIONS,
  getRecruitmentSettings,
  listAllCompaniesRaw,
  listAllJobsRaw,
  listUnresolvedErrors,
  markErrorResolved,
  recordScanError,
  recordScanHistory,
  updateCompanyCounts,
  upsertCompany,
  upsertJobsBatch,
  upsertJobWithDeduplication,
} from './recruitmentDb.service.js';
import { logger } from '../../config/logger.js';

const activeScans = new Map();
let schedulerTimer = null;
let lastScheduledIstDate = '';
let lastDiscoveryIstDate = '';

export const getScanById = (scanId) => activeScans.get(scanId) || null;

export const getRunningScanByMode = (mode) => {
  for (const s of activeScans.values()) {
    if ((s.status === 'running' || s.status === 'paused') && s.mode === mode) {
      return s;
    }
  }
  return null;
};

export const pauseScan = async (scanId) => {
  const s = activeScans.get(scanId);
  if (!s) return null;
  if (s.status === 'running') {
    s.status = 'paused';
    await recordScanHistory(s);
  }
  return s;
};

export const resumeScan = async (scanId) => {
  const s = activeScans.get(scanId);
  if (!s) return null;
  if (s.status === 'paused') {
    s.status = 'running';
    await recordScanHistory(s);
  }
  return s;
};

export const cancelScan = async (scanId) => {
  const s = activeScans.get(scanId);
  if (!s) return null;
  if (s.status === 'running' || s.status === 'paused') {
    s.status = 'cancelled';
    s.finishedAt = new Date().toISOString();
    await recordScanHistory(s);
  }
  return s;
};

const waitIfPaused = async (scanState) => {
  while (scanState.status === 'paused') {
    await new Promise((r) => setTimeout(r, 400));
  }
  return scanState.status === 'cancelled';
};

const runAdaptiveWorkers = async (items, initialConcurrency, scanState, worker) => {
  const queue = [...items];
  const maxWorkers = Math.max(1, Math.min(initialConcurrency, queue.length || 1));
  const workers = Array.from({ length: maxWorkers }, async (_, workerIdx) => {
    while (queue.length > 0) {
      if (await waitIfPaused(scanState)) return;
      // Adaptive concurrency: if rate-limit throttle triggered, workers >= 2 yield cleanly
      if (scanState.throttled && workerIdx >= 2) {
        await new Promise((r) => setTimeout(r, 800));
        continue;
      }
      const next = queue.shift();
      if (next !== undefined) {
        await worker(next);
        if (queue.length === 0 || scanState.processed % 10 === 0) {
          void chunkedBatchWrite([
            {
              collection: COLLECTIONS.scanQueue,
              id: scanState.scanId,
              data: {
                scanId: scanState.scanId,
                remainingCompanyIds: queue.map((c) => c.companyId),
                updatedAt: new Date().toISOString(),
              },
            },
          ]);
        }
      }
    }
  });
  await Promise.all(workers);
};

const appendScanLog = (scanState, message) => {
  const ts = new Date().toTimeString().slice(0, 8);
  scanState.logs.push(`[${ts}] > ${message}`);
  if (scanState.logs.length > 300) {
    scanState.logs.splice(0, scanState.logs.length - 300);
  }
};

export const registerExternalScan = (scanState) => {
  activeScans.set(scanState.scanId, scanState);
  return scanState;
};

export const startRecruitmentScan = async ({
  mode = 'all',
  alphabet = '',
  companyId = '',
  country = '',
  atsProvider = '',
  platform = '',
  postedWithin = '',
  experienceLevel = '',
  category = '',
} = {}) => {
  const existingRunning = getRunningScanByMode(mode);
  if (existingRunning) {
    return existingRunning;
  }

  const settings = await getRecruitmentSettings();
  const scanId = `scan_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const tStart = Date.now();

  const scanState = {
    scanId,
    mode,
    status: 'running',
    startedAt: new Date().toISOString(),
    finishedAt: null,
    durationMs: 0,
    total: 0,
    processed: 0,
    inserted: 0,
    updated: 0,
    duplicates: 0,
    closed: 0,
    failed: 0,
    apiCalls: 0,
    throttled: false,
    logs: [],
  };
  appendScanLog(scanState, `Initialized ${mode} scan (${scanId})`);
  activeScans.set(scanId, scanState);
  await recordScanHistory(scanState);

  setImmediate(async () => {
    try {
      if (mode === 'platform' && platform) {
        scanState.total = 1;
        try {
          if (await waitIfPaused(scanState)) return;
          scanState.apiCalls += 1;
          const jobs = await fetchJobsFromPlatform(platform);
          const companyCache = new Map();
          for (const j of jobs) {
            if (await waitIfPaused(scanState)) return;
            if (!companyCache.has(j.companyId)) {
              const branding = await resolveCompanyBranding({ name: j.companyName, domain: `${j.companyId}.com` });
              const cDoc = await upsertCompany({
                companyId: j.companyId,
                name: j.companyName,
                domain: `${j.companyId}.com`,
                country: j.country || 'Remote',
                logoUrl: j.logoUrl || branding.logoUrl,
                primaryColor: branding.primaryColor,
                secondaryColor: branding.secondaryColor,
                brandingSource: branding.brandingSource,
                atsProvider: 'custom',
                atsIdentifier: j.companyId,
              });
              companyCache.set(j.companyId, cDoc);
            }
            const res = await upsertJobWithDeduplication(j);
            if (res.action === 'inserted') scanState.inserted += 1;
            else if (res.action === 'updated') scanState.updated += 1;
            else scanState.duplicates += 1;
          }
          scanState.processed = 1;
        } catch (err) {
          scanState.failed += 1;
          await recordScanError({ scanId, source: platform, message: err.message, retryable: true });
        }
      } else if (mode === 'hiredoor') {
        scanState.total = 1;
        try {
          if (await waitIfPaused(scanState)) return;
          scanState.apiCalls += 1;
          const hdRes = await scrapeHireDoorJobs({
            maxJobs: 0,
            maxRetries: Math.min(2, Number(settings.maxRetries ?? 2)),
            shouldCancel: () => scanState.status === 'cancelled',
            onLog: (msg) => appendScanLog(scanState, msg),
          });
          scanState.inserted += hdRes.inserted || 0;
          scanState.updated += hdRes.updated || 0;
          scanState.duplicates += hdRes.duplicates || 0;
          scanState.processed = 1;
        } catch (err) {
          scanState.failed += 1;
          appendScanLog(scanState, `[Error] HireDoor: ${err.message}`);
          await recordScanError({ scanId, source: 'hiredoor', message: err.message, retryable: true });
        }
      } else {
        const companies = await listAllCompaniesRaw();
        const targets = companies
          .filter((c) => {
            if (c.status === 'inactive') return false;
            if (mode === 'letter' && alphabet && c.alphabet !== alphabet.toUpperCase()) return false;
            if (mode === 'company' && companyId && c.companyId !== companyId && c.atsIdentifier !== companyId) return false;
            if (mode === 'country' && country && !String(c.country || '').toLowerCase().includes(country.toLowerCase())) return false;
            if (mode === 'ats' && atsProvider && c.atsProvider !== atsProvider) return false;
            if (mode === 'auto-sync' && !c.autoSync) return false;
            const hasBoards = Array.isArray(c.careerBoards) && c.careerBoards.length > 0;
            return hasBoards || ['greenhouse', 'lever', 'ashby', 'workable', 'smartrecruiters', 'workday'].includes(c.atsProvider);
          })
          // Prioritize verified and active hiring companies first
          .sort((a, b) => Number(b.verified || 0) - Number(a.verified || 0) || Number(b.activeJobs || 0) - Number(a.activeJobs || 0));

        scanState.total = targets.length;
        const allExistingJobs = await listAllJobsRaw();

        const workersCount = Math.min(15, Math.max(10, Number(settings.maxConcurrency) || 15));
        const reqTimeoutMs = Math.min(10000, Number(settings.timeoutMs) || 8000);
        const reqRetries = Math.min(1, Number(settings.maxRetries ?? 1));
        const windowDaysMap = { '2d': 2, '7d': 7, '14d': 14, '30d': 30 };
        const windowDays = windowDaysMap[postedWithin] || 0;
        const cutoffMs = windowDays > 0 ? Date.now() - windowDays * 86400000 : 0;

        await runAdaptiveWorkers(targets, workersCount, scanState, async (company) => {
          const boards =
            Array.isArray(company.careerBoards) && company.careerBoards.length > 0
              ? company.careerBoards
              : [{ atsProvider: company.atsProvider, atsIdentifier: company.atsIdentifier, careerUrl: company.careerUrl }];

          try {
            const seenIds = new Set();
            let totalFetchedForCompany = 0;

            for (const board of boards) {
              scanState.apiCalls += 1;
              const fetchedJobs = await fetchJobsFromAts(
                { ...company, atsProvider: board.atsProvider, atsIdentifier: board.atsIdentifier, careerUrl: board.careerUrl },
                { timeoutMs: reqTimeoutMs, maxRetries: reqRetries }
              );
              const filteredFetched = fetchedJobs.filter((fj) => {
                if (mode === 'fresher-global' && !(fj.experienceLevel === 'fresher' || fj.experienceLevel === 'internship' || fj.experienceLevel === 'junior')) {
                  return false;
                }
                if (cutoffMs > 0 && fj.postedAt) {
                  const postedMs = new Date(fj.postedAt).getTime();
                  if (!Number.isNaN(postedMs) && postedMs < cutoffMs) return false;
                }
                if (experienceLevel && experienceLevel !== 'all' && fj.experienceLevel !== experienceLevel) {
                  return false;
                }
                if (category && category !== 'all') {
                  const isTech = /eng|data|tech|dev|software|ai|ml|cloud|product/i.test(String(fj.category || fj.title || ''));
                  if (category === 'tech' && !isTech) return false;
                  if (category === 'non-tech' && isTech) return false;
                }
                return true;
              });
              totalFetchedForCompany += filteredFetched.length;
              appendScanLog(scanState, `[${company.name}] Fetched ${filteredFetched.length} matching jobs via ${board.atsProvider}`);
              const batchRes = await upsertJobsBatch(filteredFetched);
              for (const jId of batchRes.jobIds) seenIds.add(jId);
              scanState.inserted += batchRes.inserted;
              scanState.updated += batchRes.updated;
              scanState.duplicates += batchRes.duplicates;
              for (const title of batchRes.insertedTitles.slice(0, 10)) {
                appendScanLog(scanState, `[Saved] "${title}" at ${company.name}`);
              }
            }

            const prevCompanyJobs = allExistingJobs.filter(
              (ej) => ej.companyId === company.companyId && ej.status === 'published' && !seenIds.has(ej.jobId)
            );
            if (prevCompanyJobs.length > 0 && totalFetchedForCompany > 0) {
              await chunkedBatchWrite(
                prevCompanyJobs.map((ej) => ({
                  collection: COLLECTIONS.jobs,
                  id: ej.jobId,
                  data: { status: 'closed', lastVerifiedAt: new Date().toISOString() },
                }))
              );
              scanState.closed += prevCompanyJobs.length;
            }

            await updateCompanyCounts(company.companyId);
          } catch (err) {
            scanState.failed += 1;
            appendScanLog(scanState, `[Error] ${company.name}: ${err.message}`);
            if (/429|rate limit/i.test(err.message || '')) {
              scanState.throttled = true;
            }
            await recordScanError({
              scanId,
              companyId: company.companyId,
              source: `${company.atsProvider}:${company.atsIdentifier}`,
              message: err.message,
              retryable: true,
            });
          } finally {
            scanState.processed += 1;
          }
        });
      }

      if (scanState.status !== 'cancelled') {
        if (['all', 'ats', 'auto-sync', 'hiredoor'].includes(mode)) {
          const bf = await backfillHireDoorOriginalUrls().catch(() => null);
          if (bf?.resolved > 0) {
            appendScanLog(scanState, `Backfilled ${bf.resolved} official company apply URLs for HireDoor jobs.`);
          }
        }
        scanState.status = 'completed';
        scanState.finishedAt = new Date().toISOString();
        scanState.durationMs = Date.now() - tStart;
        appendScanLog(scanState, `=== SYNC FINISHED: +${scanState.inserted} new, ${scanState.duplicates} duplicates, ${scanState.failed} errors ===`);
        await recordScanHistory(scanState);
      }
    } catch (err) {
      scanState.status = 'failed';
      scanState.finishedAt = new Date().toISOString();
      scanState.durationMs = Date.now() - tStart;
      await recordScanHistory(scanState);
      logger.error({ err: err.message, scanId }, 'Recruitment scan failed');
    }
  });

  return scanState;
};

export const retryFailedScanErrors = async () => {
  const unresolved = await listUnresolvedErrors();
  let retried = 0;
  for (const err of unresolved.slice(0, 20)) {
    if (err.companyId) {
      await startRecruitmentScan({ mode: 'company', companyId: err.companyId });
      await markErrorResolved(err.id);
      retried += 1;
    } else if (err.source) {
      await startRecruitmentScan({ mode: 'platform', platform: err.source });
      await markErrorResolved(err.id);
      retried += 1;
    }
  }
  return { retried };
};

const getIstDateParts = () => {
  const now = new Date();
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const parts = Object.fromEntries(fmt.formatToParts(now).map((p) => [p.type, p.value]));
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    hour: Number(parts.hour),
    minute: Number(parts.minute),
  };
};

const parseDailyCron = (cronExpr = '0 3 * * *') => {
  const parts = String(cronExpr || '0 3 * * *').trim().split(/\s+/);
  const minute = Number.isFinite(Number(parts[0])) ? Number(parts[0]) : 0;
  const hour = Number.isFinite(Number(parts[1])) ? Number(parts[1]) : 3;
  return {
    hour: Math.max(0, Math.min(23, hour)),
    minute: Math.max(0, Math.min(59, minute)),
  };
};

export const initRecruitmentScheduler = async () => {
  if (schedulerTimer) clearInterval(schedulerTimer);
  const settings = await getRecruitmentSettings();
  logger.info({ autoScan: Boolean(settings.autoScan), cron: settings.cron || '0 3 * * *' }, 'Recruitment daily scheduler initialized');

  schedulerTimer = setInterval(async () => {
    try {
      const cfg = await getRecruitmentSettings();
      if (!cfg.autoScan) return;
      const ist = getIstDateParts();
      const target = parseDailyCron(cfg.cron);
      const nowTotalMins = ist.hour * 60 + ist.minute;
      const targetTotalMins = target.hour * 60 + target.minute;
      const diffMins = nowTotalMins - targetTotalMins;

      // Trigger once per IST day within a 15-minute window of the configured cron time
      if (diffMins >= 0 && diffMins < 15 && lastScheduledIstDate !== ist.date) {
        lastScheduledIstDate = ist.date;
        logger.info({ ist, cron: cfg.cron }, 'Starting scheduled daily recruitment scan (ATS companies + HireDoor)');
        await startRecruitmentScan({
          mode: 'all',
          postedWithin: cfg.defaultPostedWithin || '2d',
          experienceLevel: cfg.defaultExperienceLevel || 'fresher',
        });
        await startRecruitmentScan({ mode: 'hiredoor' });
      }
      // Separate discovery & 7-day company verification worker 1 hour after the daily job scan
      const discoveryHour = (target.hour + 1) % 24;
      if (ist.hour === discoveryHour && ist.minute < 15 && lastDiscoveryIstDate !== ist.date) {
        lastDiscoveryIstDate = ist.date;
        logger.info({ ist }, 'Starting scheduled company discovery & 7-day verification worker');
        await seedCuratedEmployers().catch(() => null);
        await runCompanyDiscovery({ source: 'ycombinator', limit: 25, probeAts: true });
        await refreshStaleCompanies({ limit: 15 });
      }
    } catch (err) {
      logger.warn({ err: err.message }, 'Scheduled recruitment worker check failed');
    }
  }, 5 * 60 * 1000);
  if (schedulerTimer.unref) schedulerTimer.unref();
};

export const refreshStaleCompanies = async ({ limit = 15 } = {}) => {
  const companies = await listAllCompaniesRaw();
  const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
  const now = Date.now();
  const stale = companies
    .filter((c) => !c.lastVerifiedAt || now - new Date(c.lastVerifiedAt).getTime() >= sevenDaysMs)
    .slice(0, limit);
  let verified = 0;
  for (const c of stale) {
    await verifyAndEnrichCompany(c).catch(() => null);
    verified += 1;
  }
  return { checked: stale.length, verified };
};
