import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { logger } from '../../config/logger.js';
import { getDiscoveryCheckpoint, saveDiscoveryCheckpoint, expireStaleJobsInDb, purgeExpiredJobsAfterRetention, listAllJobsRaw, scanAllJobsPaginated, upsertJobsBatch } from './recruitmentDb.service.js';
import { startRecruitmentScan } from './scanner.service.js';
import { enrichUnresolvedJobs } from './directUrlDiscovery.service.js';
import { runCompanyDiscovery } from './companyDiscovery.service.js';
import { discoverIndiaPortalJobs } from './sources/indiaPortals.service.js';
import { ALL_INDIA_STATE_QUERIES, getNextAllIndiaStateBatch } from './allIndiaQueryMatrix.js';
import { crawlExistingCareersPages, refreshDistrictDirectory, runPanIndiaDiscoveryBatch } from './panIndiaDiscovery.service.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BACKUPS_DIR = path.resolve(__dirname, '../../data/backups');
const MAX_ROTATING_BACKUPS = 8;

/**
 * Save a rotating JSON backup snapshot (never overwrites existing backups with an empty database).
 * Skipped automatically in ephemeral production containers to avoid burning full-collection Firestore reads.
 */
export const createRotatingDatabaseBackup = async () => {
  if (process.env.NODE_ENV === 'production' && !process.env.FIRESTORE_EMULATOR_HOST) {
    return { created: false, reason: 'skipped_in_ephemeral_production', count: 0 };
  }
  const jobs = await scanAllJobsPaginated({ pageSize: 500 }).catch(() => []);
  if (!jobs.length) {
    return { created: false, reason: 'empty_database_skipped', count: 0 };
  }
  fs.mkdirSync(BACKUPS_DIR, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const filePath = path.join(BACKUPS_DIR, `jobs_backup_${stamp}.json`);
  fs.writeFileSync(filePath, JSON.stringify({ savedAt: new Date().toISOString(), count: jobs.length, jobs }), 'utf8');

  const files = fs.readdirSync(BACKUPS_DIR)
    .filter((f) => f.startsWith('jobs_backup_') && f.endsWith('.json'))
    .sort();
  while (files.length > MAX_ROTATING_BACKUPS) {
    const oldest = files.shift();
    if (oldest) fs.unlinkSync(path.join(BACKUPS_DIR, oldest));
  }
  return { created: true, filePath, count: jobs.length, retainedBackups: files.length };
};

export const TIMEZONE = 'Asia/Kolkata';

/**
 * Centralized schedule registry covering every operational source & maintenance job.
 * Staggered offsets prevent simultaneous CPU/RAM/API spikes.
 */
export const DEFAULT_SCHEDULE_REGISTRY = [
  // Every 2 hours (priority sources, staggered so all run fairly inside free-tier quota)
  { id: 'hiredoor', label: 'HireDoor', group: 'priority', enabled: true, intervalMinutes: 120, staggerOffsetMin: 0, mode: 'platform', platform: 'hiredoor' },
  { id: 'linkedin', label: 'LinkedIn', group: 'priority', enabled: true, intervalMinutes: 120, staggerOffsetMin: 10, mode: 'platform', platform: 'linkedin' },
  { id: 'devsunite', label: 'DevsUnite', group: 'priority', enabled: true, intervalMinutes: 120, staggerOffsetMin: 20, mode: 'platform', platform: 'devsunite' },
  { id: 'unstop', label: 'Unstop', group: 'priority', enabled: true, intervalMinutes: 120, staggerOffsetMin: 30, mode: 'platform', platform: 'unstop' },
  { id: 'internshala', label: 'Internshala', group: 'priority', enabled: true, intervalMinutes: 120, staggerOffsetMin: 40, mode: 'india-portal', portal: 'internshala' },
  { id: 'apna', label: 'Apna', group: 'priority', enabled: true, intervalMinutes: 120, staggerOffsetMin: 50, mode: 'platform', platform: 'apna' },

  // Every 3 hours (high-signal portals + direct apply URL recovery)
  { id: 'naukri', label: 'Naukri', group: 'hourly', enabled: true, intervalMinutes: 180, staggerOffsetMin: 18, mode: 'india-portal', portal: 'naukri' },
  { id: 'wellfound', label: 'Wellfound', group: 'hourly', enabled: true, intervalMinutes: 180, staggerOffsetMin: 36, mode: 'india-portal', portal: 'wellfound' },
  { id: 'cutshort', label: 'Cutshort', group: 'hourly', enabled: true, intervalMinutes: 180, staggerOffsetMin: 54, mode: 'india-portal', portal: 'cutshort' },
  { id: 'direct_url_recovery', label: 'Unresolved Direct URL Recovery', group: 'hourly', enabled: true, intervalMinutes: 180, staggerOffsetMin: 72, mode: 'enrichment' },

  // Every 6 hours (secondary portals, staggered)
  { id: 'indeed', label: 'Indeed', group: 'bi_hourly', enabled: true, intervalMinutes: 360, staggerOffsetMin: 15, mode: 'india-portal', portal: 'indeed' },
  { id: 'foundit', label: 'Foundit', group: 'bi_hourly', enabled: true, intervalMinutes: 360, staggerOffsetMin: 45, mode: 'india-portal', portal: 'foundit' },
  { id: 'shine', label: 'Shine', group: 'bi_hourly', enabled: true, intervalMinutes: 360, staggerOffsetMin: 75, mode: 'india-portal', portal: 'shine' },
  { id: 'aicte', label: 'AICTE', group: 'bi_hourly', enabled: true, intervalMinutes: 360, staggerOffsetMin: 105, mode: 'india-portal', portal: 'aicte' },
  { id: 'freshersworld', label: 'Freshersworld', group: 'bi_hourly', enabled: true, intervalMinutes: 360, staggerOffsetMin: 135, mode: 'india-portal', portal: 'freshersworld' },
  { id: 'instahyre', label: 'Instahyre', group: 'bi_hourly', enabled: true, intervalMinutes: 360, staggerOffsetMin: 165, mode: 'india-portal', portal: 'instahyre' },
  { id: 'hirist', label: 'Hirist', group: 'bi_hourly', enabled: true, intervalMinutes: 360, staggerOffsetMin: 195, mode: 'india-portal', portal: 'hirist' },
  { id: 'glassdoor', label: 'Glassdoor', group: 'bi_hourly', enabled: true, intervalMinutes: 360, staggerOffsetMin: 225, mode: 'india-portal', portal: 'glassdoor' },
  { id: 'weekday', label: 'Weekday', group: 'bi_hourly', enabled: true, intervalMinutes: 360, staggerOffsetMin: 255, mode: 'india-portal', portal: 'weekday' },

  // PRN — PAN India Discovery Engine dedicated automatic IST schedules
  { id: 'prn_pan_india', label: 'PRN — New Vacancy Discovery (2h)', group: 'priority', enabled: true, intervalMinutes: 120, staggerOffsetMin: 15, mode: 'prn_discovery' },
  { id: 'prn_startup_discovery', label: 'PRN — Startup & Employer Discovery (6h)', group: 'maintenance', enabled: true, intervalMinutes: 360, staggerOffsetMin: 25, mode: 'prn_startups' },
  { id: 'prn_careers_refresh', label: 'PRN — Career Pages Refresh (6h)', group: 'maintenance', enabled: true, intervalMinutes: 360, staggerOffsetMin: 55, mode: 'prn_careers_refresh' },
  { id: 'prn_directory_refresh', label: 'PRN — Geographical Directory Refresh (Weekly)', group: 'maintenance', enabled: true, intervalMinutes: 10080, staggerOffsetMin: 40, mode: 'prn_directory_refresh' },

  // Every 6 hours (branding, HR enrichment & ATS board refresh)
  { id: 'logo_and_hr_enrichment', label: 'Logo & HR Contact Enrichment', group: 'maintenance', enabled: true, intervalMinutes: 360, staggerOffsetMin: 35, mode: 'branding_enrichment' },
  { id: 'ats_boards_and_discovery', label: 'All ATS Boards & New Employers', group: 'maintenance', enabled: true, intervalMinutes: 360, staggerOffsetMin: 65, mode: 'ats_discovery' },

  // Daily IST jobs (fixed Asia/Kolkata clock times)
  { id: 'expired_cleanup', label: 'Expired Job Cleanup (30d post-expiry delete)', group: 'daily', enabled: true, dailyTimeIst: '02:00', mode: 'expired_cleanup' },
  { id: 'historical_reconciliation', label: 'Full Historical Reconciliation', group: 'daily', enabled: true, dailyTimeIst: '03:00', mode: 'reconciliation' },
  { id: 'all_india_36_regions', label: 'All-India 28 States + 8 UTs Sweep (PRN)', group: 'daily', enabled: true, dailyTimeIst: '06:00', mode: 'all_india' },
];

const CHECKPOINT_KEY = 'centralized_scheduler_state';
const QUOTA_COOLDOWN_MS = 60 * 60 * 1000; // Auto-pause scheduled runs for 1h on Firestore RESOURCE_EXHAUSTED
const DAILY_SCHEDULE_BUDGET = Number(process.env.DAILY_SCHEDULE_BUDGET || 180);
const inFlight = new Set();
const stateMap = new Map();
let historyLog = [];
let schedulerInterval = null;
let loadedFromDb = false;
let quotaCooldownUntil = 0;
let dailyRuns = { date: '', count: 0 };

export const computeNextRunIso = (entry, nowMs = Date.now()) => {
  if (entry.dailyTimeIst) {
    const [hh, mm] = String(entry.dailyTimeIst).split(':').map((n) => Number(n) || 0);
    // Asia/Kolkata is fixed UTC+05:30 (no DST)
    const istOffsetMs = 5.5 * 3600 * 1000;
    const nowIst = new Date(nowMs + istOffsetMs);
    const targetIst = new Date(Date.UTC(nowIst.getUTCFullYear(), nowIst.getUTCMonth(), nowIst.getUTCDate(), hh, mm, 0));
    if (targetIst.getTime() <= nowIst.getTime()) {
      targetIst.setUTCDate(targetIst.getUTCDate() + 1);
    }
    return new Date(targetIst.getTime() - istOffsetMs).toISOString();
  }
  const intervalMs = Math.max(5, Number(entry.intervalMinutes) || 60) * 60 * 1000;
  const baseMs = entry.lastRun ? Date.parse(entry.lastRun) : nowMs - intervalMs + (entry.staggerOffsetMin || 0) * 60 * 1000;
  const nextMs = Number.isFinite(baseMs) ? baseMs + intervalMs : nowMs + intervalMs;
  return new Date(nextMs > nowMs ? nextMs : nowMs + 60 * 1000).toISOString();
};

const ensureStateLoaded = async () => {
  if (loadedFromDb) return;
  loadedFromDb = true;
  const saved = await getDiscoveryCheckpoint(CHECKPOINT_KEY).catch(() => null);
  const savedEntries = saved?.entries || {};
  historyLog = Array.isArray(saved?.history) ? saved.history.slice(0, 50) : [];
  for (const def of DEFAULT_SCHEDULE_REGISTRY) {
    const prev = savedEntries[def.id] || {};
    const merged = {
      ...def,
      enabled: typeof prev.enabled === 'boolean' ? prev.enabled : def.enabled,
      intervalMinutes: prev.intervalMinutes ?? def.intervalMinutes ?? null,
      dailyTimeIst: prev.dailyTimeIst ?? def.dailyTimeIst ?? '',
      lastRun: prev.lastRun || '',
      lastSuccess: prev.lastSuccess || '',
      durationMs: Number(prev.durationMs || 0),
      jobsAdded: Number(prev.jobsAdded || 0),
      jobsAddedToday: Number(prev.jobsAddedToday || 0),
      todayDate: prev.todayDate || '',
      status: prev.status || 'idle',
      failureReason: prev.failureReason || '',
    };
    merged.nextRun = prev.nextRun || computeNextRunIso(merged);
    stateMap.set(def.id, merged);
  }
};

const persistState = async () => {
  const entries = {};
  for (const [id, val] of stateMap.entries()) entries[id] = val;
  await saveDiscoveryCheckpoint(CHECKPOINT_KEY, {
    timezone: TIMEZONE,
    entries,
    history: historyLog.slice(0, 50),
  }).catch(() => null);
};

export const getScheduleSnapshot = async () => {
  await ensureStateLoaded();
  return {
    timezone: TIMEZONE,
    schedules: Array.from(stateMap.values()),
    history: historyLog.slice(0, 30),
  };
};

export const updateSourceSchedule = async (sourceId, patch = {}) => {
  await ensureStateLoaded();
  const current = stateMap.get(sourceId);
  if (!current) return null;
  const next = {
    ...current,
    ...(typeof patch.enabled === 'boolean' ? { enabled: patch.enabled } : {}),
    ...(patch.intervalMinutes !== undefined && Number(patch.intervalMinutes) >= 5
      ? { intervalMinutes: Number(patch.intervalMinutes), dailyTimeIst: '' }
      : {}),
    ...(typeof patch.dailyTimeIst === 'string' && /^\d{2}:\d{2}$/.test(patch.dailyTimeIst)
      ? { dailyTimeIst: patch.dailyTimeIst, intervalMinutes: null }
      : {}),
  };
  next.nextRun = computeNextRunIso(next);
  stateMap.set(sourceId, next);
  await persistState();
  return next;
};

export const runScheduledSourceNow = async (sourceId, { trigger = 'manual' } = {}) => {
  await ensureStateLoaded();
  const entry = stateMap.get(sourceId);
  if (!entry) return { ok: false, error: 'unknown_source' };
  if (inFlight.has(sourceId)) return { ok: false, error: 'already_running' };
  const nowCheck = Date.now();
  if (trigger === 'schedule' && nowCheck < quotaCooldownUntil) {
    return { ok: false, error: 'quota_cooldown_active', resumeAt: new Date(quotaCooldownUntil).toISOString() };
  }
  const budgetDate = new Date(nowCheck + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
  if (dailyRuns.date !== budgetDate) dailyRuns = { date: budgetDate, count: 0 };
  if (trigger === 'schedule' && dailyRuns.count >= DAILY_SCHEDULE_BUDGET) {
    return { ok: false, error: 'daily_quota_budget_reached', budget: DAILY_SCHEDULE_BUDGET };
  }
  dailyRuns.count += 1;

  inFlight.add(sourceId);
  const startedAt = Date.now();
  const todayIst = new Date(startedAt + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
  entry.status = 'running';
  entry.lastRun = new Date(startedAt).toISOString();
  entry.failureReason = '';
  if (entry.todayDate !== todayIst) {
    entry.todayDate = todayIst;
    entry.jobsAddedToday = 0;
  }

  let jobsAdded = 0;
  let failureReason = '';
  try {
    if (entry.mode === 'platform') {
      const scan = await startRecruitmentScan({ mode: 'platform', platform: entry.platform });
      jobsAdded = Number(scan?.inserted || 0);
    } else if (entry.mode === 'india-portal') {
      const res = await discoverIndiaPortalJobs({ sources: [entry.portal], limitPerSource: 10 });
      const save = res.jobs?.length ? await upsertJobsBatch(res.jobs) : { inserted: 0 };
      jobsAdded = Number(save?.inserted || 0);
    } else if (entry.mode === 'enrichment' || entry.mode === 'branding_enrichment') {
      const jobs = await listAllJobsRaw(250).catch(() => []);
      const targets = jobs.filter((j) => j.isTechJob && j.indiaEligible && (entry.mode === 'enrichment' ? !j.directApplyUrl : !j.logoUrl)).slice(0, 15);
      if (targets.length > 0) {
        const res = await enrichUnresolvedJobs(targets, {
          maxDirectLookups: entry.mode === 'enrichment' ? 15 : 0,
          maxLogoLookups: 20,
          useCheckpoint: true,
        });
        await upsertJobsBatch(res.jobs).catch(() => null);
        jobsAdded = Number(res?.stats?.directResolved || res?.stats?.logosResolved || 0);
      }
    } else if (entry.mode === 'ats_discovery') {
      const res = await runCompanyDiscovery({ source: 'ycombinator', limit: 25, probeAts: true });
      const backup = await createRotatingDatabaseBackup().catch(() => null);
      jobsAdded = Number(res?.discovered || 0);
      if (backup?.created) {
        logger.info({ count: backup.count, retainedBackups: backup.retainedBackups }, '[AutoScheduler] Rotating 6h database backup saved');
      }
    } else if (entry.mode === 'expired_cleanup') {
      const expRes = await expireStaleJobsInDb();
      const purgeRes = await purgeExpiredJobsAfterRetention({ retentionDays: 30 });
      jobsAdded = Number(expRes?.expired || 0);
      logger.info({ expired: expRes?.expired || 0, deletedAfter30Days: purgeRes?.deleted || 0 }, '[AutoScheduler] Expired cleanup (30-day post-expiry retention)');
    } else if (entry.mode === 'prn_discovery') {
      const res = await runPanIndiaDiscoveryBatch({ maxDistricts: 4, mode: 'all' });
      jobsAdded = Number(res?.batch?.companies || 0) + Number(res?.batch?.jobsInserted || 0);
    } else if (entry.mode === 'prn_startups') {
      const res = await runPanIndiaDiscoveryBatch({ maxDistricts: 4, mode: 'startups' });
      jobsAdded = Number(res?.batch?.startups || 0) + Number(res?.batch?.jobsInserted || 0);
    } else if (entry.mode === 'prn_careers_refresh') {
      const res = await crawlExistingCareersPages({ maxPages: 30 });
      jobsAdded = Number(res?.jobsInserted || 0);
    } else if (entry.mode === 'prn_directory_refresh') {
      const info = refreshDistrictDirectory();
      jobsAdded = Number(info?.totalDistricts || 0);
    } else if (entry.mode === 'all_india') {
      const res = await runPanIndiaDiscoveryBatch({ maxDistricts: 8, mode: 'all' });
      jobsAdded = Number(res?.batch?.companies || 0) + Number(res?.batch?.jobsInserted || 0);
      logger.info({ batch: res?.batch, totalStates: ALL_INDIA_STATE_QUERIES.length }, '[AutoScheduler] PRN All-India sweep tick');
    } else if (entry.mode === 'reconciliation') {
      const jobs = await listAllJobsRaw(500).catch(() => []);
      jobsAdded = jobs.length;
    }

    entry.status = 'completed';
    entry.lastSuccess = new Date().toISOString();
    entry.jobsAdded = jobsAdded;
    entry.jobsAddedToday += jobsAdded;
  } catch (err) {
    failureReason = err.message || 'unknown_error';
    if (/RESOURCE_EXHAUSTED|Quota exceeded/i.test(failureReason)) {
      quotaCooldownUntil = Date.now() + QUOTA_COOLDOWN_MS;
      logger.warn({ resumeAt: new Date(quotaCooldownUntil).toISOString(), sourceId }, '[AutoScheduler] Firestore quota exhausted — pausing scheduled runs for 1h');
    }
    entry.status = 'failed';
    entry.failureReason = failureReason;
  } finally {
    entry.durationMs = Date.now() - startedAt;
    entry.nextRun = computeNextRunIso(entry);
    historyLog.unshift({
      id: `${sourceId}_${startedAt}`,
      sourceId,
      label: entry.label,
      trigger,
      status: entry.status,
      jobsAdded,
      durationMs: entry.durationMs,
      failureReason,
      at: entry.lastRun,
    });
    historyLog = historyLog.slice(0, 50);
    inFlight.delete(sourceId);
    if (Date.now() >= quotaCooldownUntil) {
      await persistState();
    }
  }
  return { ok: entry.status === 'completed', entry };
};

export const runNextDueScheduledSource = async ({ trigger = 'schedule' } = {}) => {
  await ensureStateLoaded();
  const now = Date.now();
  const due = Array.from(stateMap.values())
    .filter((entry) => entry.enabled && !inFlight.has(entry.id) && entry.nextRun && Date.parse(entry.nextRun) <= now)
    .sort((a, b) => Date.parse(a.nextRun) - Date.parse(b.nextRun));
  if (due.length === 0) {
    return { ok: true, triggered: false, reason: 'no_source_due', dueCount: 0 };
  }
  const target = due[0];
  const res = await runScheduledSourceNow(target.id, { trigger });
  return { ...res, triggered: true, sourceId: target.id, remainingDue: Math.max(0, due.length - 1) };
};

export const startCentralizedScheduler = async () => {
  await ensureStateLoaded();
  if (schedulerInterval) clearInterval(schedulerInterval);
  logger.info({ sources: stateMap.size, timezone: TIMEZONE, dailyBudget: DAILY_SCHEDULE_BUDGET }, 'Centralized IST Auto Discovery Scheduler active');

  schedulerInterval = setInterval(async () => {
    void runNextDueScheduledSource({ trigger: 'schedule' });
  }, 60 * 1000);
  if (schedulerInterval.unref) schedulerInterval.unref();
};
