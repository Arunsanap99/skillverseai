import { validEmployer, officialPosting } from './posting.js';
import { discoveryBoard, fetchEmployerSearch } from './ats/employerSearch.js';
import { fetchJobsFromAts } from './ats/index.js';
import { resolveCompanyBranding, sanitizeCompanyLogoUrl } from './branding.service.js';
import { buildVerifiedVacancyIndex, normalizeCompanyKey } from './directApply.service.js';
import { runCompanyDiscovery } from './companyDiscovery.service.js';
import { verifyAndEnrichCompany } from './companyVerification.service.js';
import { CURATED_VERIFIED_EMPLOYERS, seedCuratedEmployers } from './curatedEmployers.js';
import { fetchJobsFromPlatform, isDiscoverySource } from './sources/globalSources.service.js';
import { scrapeHireDoorJobs } from './sources/hiredoor.service.js';
import { scrapeDevsUniteJobs } from './sources/devsunite.service.js';
import { discoverApnaJobsContinuous } from './sources/apna.service.js';
import { discoverUnstopJobs } from './sources/unstop.service.js';
import { discoverIndiaPortalJobs } from './sources/indiaPortals.service.js';
import {
  discoverLinkedInJobsContinuous,
  enqueuePendingLinkedInJobs,
  getLinkedInProviderStats,
} from './sources/linkedinSearchProviders.service.js';
import { enrichUnresolvedJobs } from './directUrlDiscovery.service.js';
import { resolveDirectApplyUrl } from './directApplyResolver.service.js';
import {
  chunkedBatchWrite,
  cleanupInterruptedScans,
  COLLECTIONS,
  expireStaleJobsInDb,
  getDiscoveryCheckpoint,
  getFirestoreMetrics,
  getRecruitmentSettings,
  listAllCompaniesRaw,
  listAllJobsRaw,
  listUnresolvedErrors,
  markErrorResolved,
  recordScanError,
  recordScanHistory,
  saveDiscoveryCheckpoint,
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
  companyIds = [],
  country = '',
  atsProvider = '',
  platform = '',
  scanMode = 'incremental',
  postedWithin = '',
  experienceLevel = '',
  category = '',
} = {}) => {
  const existingRunning = getRunningScanByMode(mode);
  if (existingRunning) {
    return existingRunning;
  }

  const settings = await getRecruitmentSettings().catch(() => ({}));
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
  await recordScanHistory(scanState).catch(() => null);

  setImmediate(async () => {
    try {
      if (mode === 'platform' && platform?.toLowerCase() === 'hiredoor') {
        scanState.total = 1;
        scanState.scanMode = scanMode === 'full' ? 'full' : 'incremental';
        scanState.category = category || 'all';
        try {
          if (await waitIfPaused(scanState)) return;
          scanState.apiCalls += 1;
          const result = await scrapeHireDoorJobs({
            maxJobs: 0,
            category: category || 'all',
            scanMode: scanState.scanMode,
            headless: true,
            onLog: (msg) => appendScanLog(scanState, msg),
            onProgress: (p = {}) => {
              if (typeof p.total === 'number') scanState.total = p.total;
              if (typeof p.processed === 'number') scanState.processed = p.processed;
              if (typeof p.inserted === 'number') scanState.inserted = p.inserted;
              if (typeof p.updated === 'number') scanState.updated = p.updated;
              if (typeof p.duplicates === 'number') scanState.duplicates = p.duplicates;
            },
            waitIfPaused: () => waitIfPaused(scanState),
            shouldCancel: () => scanState.status === 'cancelled',
          });
          scanState.inserted = result?.inserted || 0;
          scanState.updated = result?.updated || 0;
          scanState.duplicates = result?.duplicates || 0;
          if (result?.skippedUnverified) {
            appendScanLog(scanState, `Skipped ${result.skippedUnverified} listings without a verified official employer URL.`);
          }
          if (result?.rejectedInvalid) {
            appendScanLog(scanState, `Rejected ${result.rejectedInvalid} listings by posting validator (homepage/non-deep URLs).`);
          }
          if (!scanState.total || scanState.processed < scanState.total) {
            scanState.processed = scanState.total || 1;
          }
        } catch (err) {
          scanState.failed += 1;
          appendScanLog(scanState, `[Error] HireDoor scrape failed: ${err.message}`);
          await recordScanError({ scanId, source: 'hiredoor', message: err.message, retryable: true });
        }
      } else if (mode === 'platform' && platform?.toLowerCase() === 'devsunite') {
        scanState.total = 4;
        try {
          if (await waitIfPaused(scanState)) return;
          scanState.apiCalls += 1;
          const result = await scrapeDevsUniteJobs({
            maxJobs: 120,
            maxCategories: 4,
            scrollRounds: 4,
            resumeFromCheckpoint: true,
            shouldCancel: () => scanState.status === 'cancelled',
            onLog: (msg) => appendScanLog(scanState, msg),
          });
          const discoveredJobs = result?.jobs || [];
          scanState.total = Math.max(1, result?.stats?.categoriesScanned || 1);
          scanState.processed = scanState.total;
          scanState.stopReason = result?.stats?.stopReason || 'completed';
          scanState.nextCheckpoint = result?.stats?.nextPathIndex ?? 0;
          if (discoveredJobs.length > 0) {
            const enriched = await enrichUnresolvedJobs(discoveredJobs, {
              maxDirectLookups: 12,
              maxLogoLookups: 25,
              onLog: (msg) => appendScanLog(scanState, msg),
            });
            scanState.directResolved = enriched.stats.directResolved;
            scanState.logosResolved = enriched.stats.logosResolved;
            try {
              const batchRes = await upsertJobsBatch(enriched.jobs);
              scanState.inserted += batchRes?.inserted || 0;
              scanState.updated += batchRes?.updated || 0;
              scanState.duplicates += batchRes?.duplicates || 0;
              if (batchRes?.rejectedInvalid) {
                appendScanLog(scanState, `DevsUnite: ${batchRes.rejectedInvalid} listings skipped by strict posting validator.`);
              }
            } catch (dbErr) {
              appendScanLog(scanState, `[Warn] DevsUnite DB persist failed (${dbErr.message}).`);
            }
          }
          scanState.firestoreMetrics = getFirestoreMetrics();
          appendScanLog(
            scanState,
            `DevsUnite scan finished (${scanState.stopReason}): ${discoveredJobs.length} discovered, ${result?.directResolved || 0} direct apply, +${scanState.inserted} inserted, nextPathIndex=${scanState.nextCheckpoint}.`
          );
        } catch (err) {
          scanState.failed += 1;
          scanState.stopReason = `error: ${err.message}`;
          appendScanLog(scanState, `[Error] DevsUnite scrape failed: ${err.message}`);
          await recordScanError({ scanId, source: 'devsunite', message: err.message, retryable: false });
        }
      } else if (mode === 'platform' && platform?.toLowerCase() === 'apna') {
        scanState.total = 4;
        try {
          if (await waitIfPaused(scanState)) return;
          scanState.apiCalls += 1;
          const result = await discoverApnaJobsContinuous({ maxJobs: 60, maxQueries: 4, resumeFromCheckpoint: true, onLog: (msg) => appendScanLog(scanState, msg) });
          const discoveredJobs = result?.jobs || [];
          scanState.total = Math.max(1, result?.stats?.queriesScanned || 1);
          scanState.processed = scanState.total;
          scanState.stopReason = result?.stats?.stopReason || 'completed';
          if (discoveredJobs.length > 0) {
            const batchRes = await upsertJobsBatch(discoveredJobs);
            scanState.inserted += batchRes?.inserted || 0;
            scanState.updated += batchRes?.updated || 0;
            scanState.duplicates += batchRes?.duplicates || 0;
          }
          appendScanLog(scanState, `Apna discovery finished: ${discoveredJobs.length} unique, +${scanState.inserted} inserted.`);
        } catch (err) {
          scanState.failed += 1;
          scanState.stopReason = `error: ${err.message}`;
          appendScanLog(scanState, `[Error] Apna discovery failed: ${err.message}`);
        }
      } else if (mode === 'platform' && platform?.toLowerCase() === 'unstop') {
        scanState.total = 4;
        try {
          if (await waitIfPaused(scanState)) return;
          scanState.apiCalls += 1;
          const result = await discoverUnstopJobs({ maxPagesPerType: 5, perPage: 40, resumeFromCheckpoint: true, onLog: (msg) => appendScanLog(scanState, msg) });
          const discoveredJobs = result?.jobs || [];
          scanState.processed = scanState.total;
          if (discoveredJobs.length > 0) {
            const batchRes = await upsertJobsBatch(discoveredJobs);
            scanState.inserted += batchRes?.inserted || 0;
            scanState.updated += batchRes?.updated || 0;
            scanState.duplicates += batchRes?.duplicates || 0;
          }
          appendScanLog(scanState, `Unstop direct API finished: ${discoveredJobs.length} tech India jobs, +${scanState.inserted} inserted.`);
        } catch (err) {
          scanState.failed += 1;
          scanState.stopReason = `error: ${err.message}`;
          appendScanLog(scanState, `[Error] Unstop discovery failed: ${err.message}`);
        }
      } else if (mode === 'platform' && platform?.toLowerCase() === 'india-portals') {
        scanState.total = 1;
        try {
          if (await waitIfPaused(scanState)) return;
          scanState.apiCalls += 1;
          const result = await discoverIndiaPortalJobs({});
          const discoveredJobs = result?.jobs || [];
          scanState.processed = 1;
          if (discoveredJobs.length > 0) {
            const batchRes = await upsertJobsBatch(discoveredJobs);
            scanState.inserted += batchRes?.inserted || 0;
            scanState.updated += batchRes?.updated || 0;
            scanState.duplicates += batchRes?.duplicates || 0;
          }
          appendScanLog(scanState, `India portals discovery finished: ${discoveredJobs.length} unique, +${scanState.inserted} inserted.`);
        } catch (err) {
          scanState.failed += 1;
          scanState.stopReason = `error: ${err.message}`;
          appendScanLog(scanState, `[Error] India portals discovery failed: ${err.message}`);
        }
      } else if (mode === 'platform' && platform?.toLowerCase() === 'linkedin') {
        scanState.total = 6;
        try {
          if (await waitIfPaused(scanState)) return;
          scanState.apiCalls += 1;
          const result = await discoverLinkedInJobsContinuous({
            maxJobs: 150,
            maxQueries: 6,
            perQueryLimit: 25,
            resumeFromCheckpoint: true,
            persistToQueue: true,
            shouldCancel: () => scanState.status === 'cancelled',
            onLog: (msg) => appendScanLog(scanState, msg),
          });
          const discoveredJobs = result?.jobs || [];
          scanState.total = Math.max(1, result?.stats?.queriesScanned || 1);
          scanState.processed = scanState.total;
          scanState.duplicates = result?.stats?.duplicates || 0;
          scanState.stopReason = result?.stats?.stopReason || 'completed';
          scanState.nextCheckpoint = result?.stats?.nextQueryIndex ?? 0;
          scanState.providerStats = getLinkedInProviderStats();
          if (discoveredJobs.length > 0) {
            const enriched = await enrichUnresolvedJobs(discoveredJobs, {
              maxDirectLookups: 12,
              maxLogoLookups: 25,
              onLog: (msg) => appendScanLog(scanState, msg),
            });
            scanState.directResolved = enriched.stats.directResolved;
            scanState.logosResolved = enriched.stats.logosResolved;
            try {
              const batchRes = await upsertJobsBatch(enriched.jobs);
              scanState.inserted += batchRes?.inserted || 0;
              scanState.updated += batchRes?.updated || 0;
              scanState.duplicates += batchRes?.duplicates || 0;
              if (batchRes?.rejectedInvalid) {
                appendScanLog(scanState, `LinkedIn: ${batchRes.rejectedInvalid} listings skipped by strict posting validator.`);
              }
            } catch (dbErr) {
              const qRes = enqueuePendingLinkedInJobs(enriched.jobs);
              appendScanLog(scanState, `[Warn] LinkedIn DB persist failed (${dbErr.message}); queued ${qRes.queued} jobs (pending total: ${qRes.total}).`);
            }
          }
          scanState.firestoreMetrics = getFirestoreMetrics();
          appendScanLog(
            scanState,
            `LinkedIn continuous discovery finished (${scanState.stopReason}): ${result?.stats?.discovered || 0} raw, ${result?.stats?.unique || 0} unique, ${result?.stats?.verifiedDirect || 0} direct apply, +${scanState.inserted} inserted, ${result?.stats?.pendingQueueTotal || 0} pending queue, nextQueryIndex=${scanState.nextCheckpoint}.`
          );
        } catch (err) {
          scanState.failed += 1;
          scanState.stopReason = `error: ${err.message}`;
          appendScanLog(scanState, `[Error] LinkedIn discovery failed: ${err.message}`);
          await recordScanError({ scanId, source: 'linkedin', message: err.message, retryable: false });
        }
      } else if (mode === 'platform' && platform && !isDiscoverySource(platform)) {
        scanState.total = 1;
        try {
          if (await waitIfPaused(scanState)) return;
          scanState.apiCalls += 1;
          const jobs = await fetchJobsFromPlatform(platform);
          const companyCache = new Map();
          for (const j of jobs) {
            if (await waitIfPaused(scanState)) return;
            if (!companyCache.has(j.companyId)) {
              const branding = await resolveCompanyBranding({ name: j.companyName, domain: j.companyDomain });
              const cDoc = await upsertCompany({
                companyId: j.companyId,
                name: j.companyName,
                domain: j.companyDomain,
                officialWebsite: j.officialWebsite,
                careersUrl: j.careersUrl,
                country: j.country || '',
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
          for (const id of companyCache.keys()) await updateCompanyCounts(id);
          scanState.processed = 1;
        } catch (err) {
          scanState.failed += 1;
          await recordScanError({ scanId, source: platform, message: err.message, retryable: true });
        }
      } else {
        // A platform listing is a lead only. Re-read its employer's own board for
        // current roles, pay, posting IDs and links. Never copy a platform URL.
        let discovered = null;
        let discoveryLeads = [];
        if (mode === 'platform' && isDiscoverySource(platform)) {
          discoveryLeads = await fetchJobsFromPlatform(platform, { limit: 60 });
          discovered = new Set(discoveryLeads.filter(j => validEmployer(j.companyName)).map(j => j.companyName.trim().toLowerCase()));
          appendScanLog(scanState, `Found ${discoveryLeads.length} listings via ${platform}. Resolving official apply links & checking registered employer boards.`);
        }
        if (discovered?.size && ['linkedin', 'hiredoor'].includes(platform?.toLowerCase())) {
          await seedCuratedEmployers(discovered);
        }
        const companies = await listAllCompaniesRaw();
        // Self-heal stale curated company ATS boards (e.g. HashiCorp acquired by IBM, PhonePe -> SmartRecruiters, Postman -> Workday)
        const curatedByDomain = new Map(
          CURATED_VERIFIED_EMPLOYERS.map((e) => [String(e.domain || '').toLowerCase(), e])
        );
        const retiredGreenhouseDomains = new Set(['hashicorp.com', 'phonepe.com', 'postman.com']);
        const companyBoardRepairs = [];
        for (let i = 0; i < companies.length; i += 1) {
          const c = companies[i];
          const dom = String(c.officialDomain || c.domain || '').toLowerCase();
          if (!retiredGreenhouseDomains.has(dom)) continue;
          const curated = curatedByDomain.get(dom);
          if (!curated) continue;
          const wantProvider = curated.atsProvider || '';
          const wantId = curated.atsIdentifier || '';
          const hasStaleBoard =
            (c.atsProvider || '') !== wantProvider ||
            (c.atsIdentifier || '') !== wantId ||
            (Array.isArray(c.careerBoards) && c.careerBoards.some((b) => b?.atsProvider === 'greenhouse'));
          if (!hasStaleBoard) continue;
          const nextBoards = wantProvider && wantId
            ? [{ atsProvider: wantProvider, atsIdentifier: wantId, careerUrl: curated.careersUrl || '', verified: true }]
            : [];
          const patch = {
            atsProvider: wantProvider || 'custom',
            atsIdentifier: wantId,
            atsCompanySlug: wantId,
            careersUrl: curated.careersUrl || c.careersUrl || '',
            careerUrl: curated.careersUrl || c.careerUrl || '',
            careerBoards: nextBoards,
          };
          companies[i] = { ...c, ...patch };
          companyBoardRepairs.push({ collection: COLLECTIONS.companies, id: c.companyId || c.id, data: patch });
        }
        if (companyBoardRepairs.length > 0) {
          await chunkedBatchWrite(companyBoardRepairs).catch(() => { });
          appendScanLog(scanState, `Updated ${companyBoardRepairs.length} outdated ATS board record(s) from verified registry.`);
        }

        const rawTargets = companies
          .filter((c) => {
            if (discovered && !discovered.has(c.name?.trim().toLowerCase())) return false;
            if (c.status === 'inactive' || !validEmployer(c.name) || /hiredoor/i.test(c.domain || '')) return false;
            if (mode === 'letter' && alphabet && c.alphabet !== alphabet.toUpperCase()) return false;
            if (mode === 'company' && companyId && c.companyId !== companyId && c.atsIdentifier !== companyId) return false;
            if (mode === 'companies' && Array.isArray(companyIds) && companyIds.length > 0 && !companyIds.includes(c.companyId) && !companyIds.includes(c.atsIdentifier)) return false;
            if (mode === 'country' && country && !String(c.country || '').toLowerCase().includes(country.toLowerCase())) return false;
            if (mode === 'ats' && atsProvider && c.atsProvider !== atsProvider) return false;
            if (mode === 'auto-sync' && !c.autoSync) return false;
            const hasBoards = Array.isArray(c.careerBoards) && c.careerBoards.length > 0;
            return (discovered && discoveryBoard(c)) || hasBoards || ['greenhouse', 'lever', 'ashby', 'workable', 'smartrecruiters', 'workday', 'recruitee', 'personio', 'breezy', 'pinpoint', 'jazzhr', 'bamboohr', 'dover', 'rippling', 'teamtailor'].includes(c.atsProvider);
          })
          // Prioritize verified, domain-bearing, and active hiring companies first so dedupe keeps the canonical record
          .sort((a, b) =>
            Number(b.verified || 0) - Number(a.verified || 0) ||
            Number(Boolean(b.officialDomain || b.domain)) - Number(Boolean(a.officialDomain || a.domain)) ||
            Number(b.activeJobs || 0) - Number(a.activeJobs || 0)
          );

        // Deduplicate identical ATS boards so duplicate company docs (e.g. airbnb/airbnb-com, linear/linear-app) are only scanned once
        const seenBoardKeys = new Set();
        const targets = [];
        let dedupedCompanies = 0;
        for (const c of rawTargets) {
          const boards = Array.isArray(c.careerBoards) && c.careerBoards.length > 0
            ? c.careerBoards
            : (c.atsProvider && c.atsIdentifier ? [{ atsProvider: c.atsProvider, atsIdentifier: c.atsIdentifier, careerUrl: c.careerUrl }] : []);
          if (!boards.length) {
            targets.push(c);
            continue;
          }
          const uniqueBoards = boards.filter((b) => {
            const p = String(b?.atsProvider || '').toLowerCase().trim();
            const id = String(b?.atsIdentifier || '').toLowerCase().trim();
            if (!p || !id) return true;
            const key = `${p}:${id}`;
            if (seenBoardKeys.has(key)) return false;
            seenBoardKeys.add(key);
            return true;
          });
          if (!uniqueBoards.length) {
            dedupedCompanies += 1;
            continue;
          }
          targets.push(uniqueBoards.length === boards.length ? c : { ...c, careerBoards: uniqueBoards });
        }
        if (dedupedCompanies > 0) {
          appendScanLog(scanState, `Deduplicated ${dedupedCompanies} duplicate company board entries before scanning.`);
        }

        scanState.total = targets.length;
        if (discovered) appendScanLog(scanState, `Matched ${targets.length} registered employers.`);
        const allExistingJobs = await listAllJobsRaw();
        const vacancyIndex = buildVerifiedVacancyIndex(allExistingJobs);
        const compByKey = new Map();
        for (const c of companies) {
          const k = normalizeCompanyKey(c.name);
          if (k && !compByKey.has(k)) compByKey.set(k, c);
        }

        // These feeds supply leads only. A cached role with a similar title can
        // be expired or for another city. Publish only the fresh board rows below.
        const boardOnly = ['linkedin', 'hiredoor'].includes(platform?.toLowerCase());
        if (!boardOnly && discoveryLeads.length > 0) {
          const resolvedLeads = [];
          for (const lead of discoveryLeads) {
            if (!validEmployer(lead.companyName)) continue;
            const matchedCompany = compByKey.get(normalizeCompanyKey(lead.companyName)) || null;
            const enrichedLead = {
              ...lead,
              companyId: matchedCompany?.companyId || lead.companyId,
              officialDomain: matchedCompany?.officialDomain || matchedCompany?.domain || lead.companyDomain || '',
              officialWebsite: matchedCompany?.officialWebsite || lead.officialWebsite || '',
              logoUrl: sanitizeCompanyLogoUrl(matchedCompany?.logoUrl || ''),
              primaryColor: matchedCompany?.primaryColor || lead.primaryColor || '',
            };
            const resolved = await resolveDirectApplyUrl(enrichedLead, [], {
              checkLiveRedirect: true,
              vacancyIndex,
            });
            // Keep verified direct URLs and exact listing fallbacks (never aggregator homepages or aggregator logos)
            if (resolved.directApplyUrl || resolved.originalSourceUrl) {
              resolvedLeads.push({
                ...enrichedLead,
                ...resolved,
                logoUrl: sanitizeCompanyLogoUrl(enrichedLead.logoUrl || ''),
                source: platform,
              });
            }
          }
          if (resolvedLeads.length > 0) {
            const ingestRes = await upsertJobsBatch(resolvedLeads);
            scanState.inserted += ingestRes?.inserted || 0;
            scanState.updated += ingestRes?.updated || 0;
            scanState.duplicates += ingestRes?.duplicates || 0;
            const directCount = resolvedLeads.filter((l) => l.applyUrlKind === 'direct').length;
            appendScanLog(
              scanState,
              `Processed ${resolvedLeads.length} ${platform} leads (${directCount} direct official, ${resolvedLeads.length - directCount} listing fallback, +${ingestRes?.inserted || 0} new).`
            );
          }
        }

        const workersCount = Math.min(15, Math.max(10, Number(settings.maxConcurrency) || 15));
        const reqTimeoutMs = Math.min(10000, Number(settings.timeoutMs) || 8000);
        const reqRetries = Math.min(1, Number(settings.maxRetries ?? 1));
        const windowDaysMap = { '2d': 2, '7d': 7, '14d': 14, '30d': 30 };
        const windowDays = windowDaysMap[postedWithin] || 0;
        const cutoffMs = windowDays > 0 ? Date.now() - windowDays * 86400000 : 0;

        await runAdaptiveWorkers(targets, workersCount, scanState, async (company) => {
          const search = discovered && discoveryBoard(company);
          const boards = search ? [{ atsProvider: search }] :
            Array.isArray(company.careerBoards) && company.careerBoards.length > 0
              ? company.careerBoards
              : [{ atsProvider: company.atsProvider, atsIdentifier: company.atsIdentifier, careerUrl: company.careerUrl }];

          try {
            const seenIds = new Set();
            let totalFetchedForCompany = 0;
            let complete = !discovered && mode !== 'fresher-global' && !cutoffMs &&
              (!category || category === 'all') && (!experienceLevel || experienceLevel === 'all');

            for (const board of boards) {
              scanState.apiCalls += 1;
              const fetchedJobs = search ? await fetchEmployerSearch(company, { timeoutMs: reqTimeoutMs }) : await fetchJobsFromAts(
                { ...company, atsProvider: board.atsProvider, atsIdentifier: board.atsIdentifier, careerUrl: board.careerUrl },
                { timeoutMs: reqTimeoutMs, maxRetries: reqRetries, fetchDetails: !discovered, maxPages: discovered ? 1 : undefined }
              );
              const filteredFetched = fetchedJobs.filter((fj) => {
                if (boardOnly && !officialPosting(fj, company)) return false;
                if (mode === 'fresher-global' && !(fj.experienceLevel === 'fresher' || fj.experienceLevel === 'internship' || fj.experienceLevel === 'junior')) {
                  return false;
                }
                if (cutoffMs > 0) {
                  if (fj.postedAt) {
                    const postedMs = new Date(fj.postedAt).getTime();
                    if (!Number.isNaN(postedMs) && postedMs < cutoffMs) return false;
                    if (Number.isNaN(postedMs) && fj.source === 'workday') return false;
                  } else if (fj.source === 'workday') {
                    return false;
                  }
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
              let brand = null;
              if (filteredFetched.length > 0) {
                const sampleApply = filteredFetched.find((fj) => fj.directApplyUrl)?.directApplyUrl || '';
                brand = await resolveCompanyBranding({
                  name: company.name,
                  domain: company.officialDomain || company.domain || '',
                  officialWebsite: company.officialWebsite || '',
                  careersUrl: company.careersUrl || company.careerUrl || '',
                  applyUrl: sampleApply,
                  existing: company,
                }).catch(() => null);
                if (brand && (brand.logoUrl !== company.logoUrl || (brand.domain && !company.officialDomain) || brand.logoStatus !== company.logoStatus)) {
                  await upsertCompany({
                    ...company,
                    domain: company.domain || brand.domain || '',
                    officialDomain: company.officialDomain || brand.domain || '',
                    officialWebsite: company.officialWebsite || (brand.domain ? `https://${brand.domain}` : ''),
                    logoUrl: brand.logoUrl || '',
                    primaryColor: brand.primaryColor || company.primaryColor || '',
                    secondaryColor: brand.secondaryColor || company.secondaryColor || '',
                    brandingSource: brand.brandingSource || company.brandingSource || '',
                    logoStatus: brand.logoStatus || '',
                    logoCheckedAt: brand.logoCheckedAt || new Date().toISOString(),
                  }).catch(() => { });
                }
              }
              const brandedBatch = brand
                ? filteredFetched.map((fj) => ({
                  ...fj,
                  logoUrl: sanitizeCompanyLogoUrl(brand.logoUrl || fj.logoUrl || ''),
                  primaryColor: brand.primaryColor || fj.primaryColor || '',
                  brandingSource: brand.brandingSource || fj.brandingSource || '',
                  companyDomain: fj.companyDomain || brand.domain || '',
                }))
                : filteredFetched;
              appendScanLog(scanState, `[${company.name}] Fetched ${brandedBatch.length} matching jobs via ${board.atsProvider}`);
              const batchRes = await upsertJobsBatch(brandedBatch);
              if (batchRes.rejectedInvalid || !fetchedJobs.length) complete = false;
              for (const jId of batchRes.jobIds) seenIds.add(jId);
              scanState.inserted += batchRes.inserted;
              scanState.updated += batchRes.updated;
              scanState.duplicates += batchRes.duplicates;
              for (const title of batchRes.insertedTitles.slice(0, 10)) {
                appendScanLog(scanState, `[Saved] "${title}" at ${company.name}`);
              }
            }

            const prevCompanyJobs = allExistingJobs.filter(
              (ej) => ej.companyId === company.companyId && boards.some(b => b.atsProvider === ej.source) && ej.status === 'published' && !seenIds.has(ej.jobId)
            );
            if (complete && prevCompanyJobs.length > 0 && totalFetchedForCompany > 0) {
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
  if (!unresolved.length) {
    return { retried: 0, scans: [], primaryScan: null, message: 'No unresolved failed scans to retry.' };
  }

  const companyIds = [];
  const seenCompanies = new Set();
  const companyErrors = [];
  const platformErrors = [];

  for (const err of unresolved.slice(0, 50)) {
    if (err.companyId) {
      if (!seenCompanies.has(err.companyId) && companyIds.length < 20) {
        seenCompanies.add(err.companyId);
        companyIds.push(err.companyId);
      }
      companyErrors.push(err);
    } else if (err.source && !String(err.source).includes(':')) {
      platformErrors.push(err);
    }
  }

  const scans = [];
  let retried = 0;

  if (companyIds.length > 0) {
    const scan = await startRecruitmentScan({ mode: 'companies', companyIds });
    scans.push(scan);
    for (const err of companyErrors) {
      if (seenCompanies.has(err.companyId)) {
        await markErrorResolved(err.id);
        retried += 1;
      }
    }
  }

  const seenPlatforms = new Set();
  for (const err of platformErrors) {
    const platform = String(err.source || '').trim().toLowerCase();
    if (!platform || seenPlatforms.has(platform)) continue;
    seenPlatforms.add(platform);
    const scan = await startRecruitmentScan({ mode: 'platform', platform });
    scans.push(scan);
    await markErrorResolved(err.id);
    retried += 1;
  }

  return {
    retried,
    scans,
    primaryScan: scans[0] || null,
    message: retried > 0
      ? `Queued retry for ${retried} failed target${retried === 1 ? '' : 's'}.`
      : 'No retryable failed scans found.',
  };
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

const parseDailyCron = (cronExpr = '0 15 * * *') => {
  const parts = String(cronExpr || '0 15 * * *').trim().split(/\s+/);
  const minute = Number.isFinite(Number(parts[0])) ? Number(parts[0]) : 0;
  const hour = Number.isFinite(Number(parts[1])) ? Number(parts[1]) : 15;
  return {
    hour: Math.max(0, Math.min(23, hour)),
    minute: Math.max(0, Math.min(59, minute)),
  };
};

export const initRecruitmentScheduler = async () => {
  if (schedulerTimer) clearInterval(schedulerTimer);
  await cleanupInterruptedScans({ activeScanIds: new Set(activeScans.keys()) }).catch(() => null);
  const { startCentralizedScheduler } = await import('./autoScheduler.service.js');
  await startCentralizedScheduler().catch(() => null);
  const settings = await getRecruitmentSettings();
  logger.info({ autoScan: Boolean(settings.autoScan), cron: settings.cron || '0 15 * * *' }, 'Recruitment daily scheduler initialized');

  const runSchedulerTick = async () => {
    try {
      const cfg = await getRecruitmentSettings();
      if (!cfg.autoScan) return;
      const ist = getIstDateParts();
      const target = parseDailyCron(cfg.cron);
      const nowTotalMins = ist.hour * 60 + ist.minute;
      const targetTotalMins = target.hour * 60 + target.minute;
      const diffMins = nowTotalMins - targetTotalMins;

      // Trigger once per IST day within a 30-minute window so Render cold starts never miss the tick
      if (diffMins >= 0 && diffMins < 30 && lastScheduledIstDate !== ist.date) {
        lastScheduledIstDate = ist.date;
        logger.info({ ist, cron: cfg.cron }, 'Starting scheduled daily recruitment scan (ATS companies)');
        await startRecruitmentScan({
          mode: 'all',
          postedWithin: cfg.defaultPostedWithin || '2d',
          experienceLevel: cfg.defaultExperienceLevel || 'fresher',
        });
        await expireStaleJobsInDb().catch(() => null);
      }
      // Separate discovery & 7-day company verification worker 1 hour after the daily job scan
      const discoveryHour = (target.hour + 1) % 24;
      if (ist.hour === discoveryHour && ist.minute < 30 && lastDiscoveryIstDate !== ist.date) {
        lastDiscoveryIstDate = ist.date;
        logger.info({ ist }, 'Starting scheduled company discovery & 7-day verification worker');
        await seedCuratedEmployers().catch(() => null);
        await runCompanyDiscovery({ source: 'ycombinator', limit: 25, probeAts: true });
        await refreshStaleCompanies({ limit: 15 });
      }

      // Scheduling for all 24 sources, enrichment, ATS discovery, expiry & all-India sweeps
      // is owned exclusively by autoScheduler.service.js (started above) to prevent duplicates.
    } catch (err) {
      logger.warn({ err: err.message }, 'Scheduled recruitment worker check failed');
    }
  };

  // Run shortly after startup and every 5 min so wake-up pings catch the window before Render sleeps
  const bootTimer = setTimeout(runSchedulerTick, 60 * 1000);
  if (bootTimer.unref) bootTimer.unref();
  schedulerTimer = setInterval(runSchedulerTick, 5 * 60 * 1000);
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
