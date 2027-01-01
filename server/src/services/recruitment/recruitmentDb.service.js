import { isHiringExpired, jobExpiryMs } from './deadline.js';
import { placeholderDomain, officialPosting, salaryFields, validEmployer } from './posting.js';
import { sanitizeCompanyLogoUrl, extractEmployerDomainFromUrl, normalizeEmployerDomain } from './branding.service.js';
import { resolveNormalizedApplicationUrls } from './directApply.service.js';
import { buildLinkedInJobSearchUrl } from './sources/linkedin.service.js';
import { fetchLiveAtsFallback } from './liveFallback.service.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import admin from 'firebase-admin';
import { isFirebaseInitialized } from '../../config/firebase.js';
import { logger } from '../../config/logger.js';
import {
  computeAlphabet,
  isSafeExternalUrl,
  makeCompanyId,
  makeJobFingerprint,
  makeJobId,
  normalizeDomain,
  sanitizeJobHtml,
} from './security.js';
import { enrichExtractedJob } from './jobExtractor.service.js';
import { validateJobRecord } from './jobValidator.service.js';

export const COLLECTIONS = {
  companies: 'companies',
  jobs: 'jobs',
  jobSources: 'job_sources',
  companySources: 'company_sources',
  scanHistory: 'scan_history',
  scanQueue: 'scan_queue',
  scanErrors: 'scan_errors',
  savedJobs: 'saved_jobs',
  savedSearches: 'saved_searches',
  jobMatches: 'job_matches',
  jobVersions: 'job_versions',
  settings: 'recruitment_settings',
  coupons: 'recruitment_coupons',
};

// In-memory store mirrors Firestore when Firebase Admin is offline or in unit tests
const memoryStore = {
  companies: new Map(),
  jobs: new Map(),
  job_sources: new Map(),
  company_sources: new Map(),
  scan_history: new Map(),
  scan_queue: new Map(),
  scan_errors: new Map(),
  saved_jobs: new Map(),
  saved_searches: new Map(),
  job_matches: new Map(),
  job_versions: new Map(),
  recruitment_settings: new Map(),
  recruitment_coupons: new Map(),
};

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SNAPSHOT_PATH = path.resolve(__dirname, '../../data/recruitment_snapshot.json');
let firestoreCooldownUntil = 0;

function preparePosting(input) {
  const job = enrichExtractedJob(input);
  const company = memoryStore.companies.get(job.companyId);
  const urls = resolveNormalizedApplicationUrls(job, company);
  const cleanLogo = sanitizeCompanyLogoUrl(company?.logoUrl || job.logoUrl || '');
  const companyDomain =
    normalizeEmployerDomain(company?.officialDomain || company?.domain || job.companyDomain || '') ||
    extractEmployerDomainFromUrl(urls.directApplyUrl);
  return {
    ...job,
    ...salaryFields(job, job.description),
    companyDomain,
    logoUrl: cleanLogo,
    primaryColor: job.primaryColor || company?.primaryColor || '',
    applyUrl: urls.applyUrl,
    directApplyUrl: urls.directApplyUrl,
    originalApplyUrl: urls.directApplyUrl,
    originalSourceUrl: urls.originalSourceUrl,
    companyWebsiteUrl: urls.companyWebsiteUrl,
    companyCareersUrl: urls.companyCareersUrl,
    jobDetailsUrl: urls.jobDetailsUrl,
    applyUrlKind: urls.applyUrlKind,
    officialWebsite: urls.companyWebsiteUrl || job.officialWebsite || '',
    careersUrl: urls.companyCareersUrl || job.careersUrl || '',
    applicationType: urls.applyUrlKind === 'direct' ? (job.applicationType || 'direct_employer') : urls.applyUrlKind === 'listing' ? 'listing_fallback' : 'unavailable',
  };
}

function publicationFields(job, existing) {
  return {
    ...salaryFields(job),
    companyDomain: job.companyDomain || existing?.companyDomain || '',
    atsIdentifier: job.atsIdentifier || existing?.atsIdentifier || '',
    directApplyUrl: job.directApplyUrl || '',
    originalApplyUrl: job.directApplyUrl || '',
    originalSourceUrl: job.originalSourceUrl || existing?.originalSourceUrl || '',
    companyWebsiteUrl: job.companyWebsiteUrl || existing?.companyWebsiteUrl || '',
    companyCareersUrl: job.companyCareersUrl || existing?.companyCareersUrl || '',
    jobDetailsUrl: job.jobDetailsUrl || existing?.jobDetailsUrl || '',
    applyUrlKind: job.applyUrlKind || existing?.applyUrlKind || 'unavailable',
    vacancyVerifiedAt: job.vacancyVerifiedAt ?? existing?.vacancyVerifiedAt ?? null,
    vacancyVerificationEvidence: job.vacancyVerificationEvidence ?? existing?.vacancyVerificationEvidence ?? null,
    shadowVacancyStatus: job.shadowVacancyStatus ?? existing?.shadowVacancyStatus ?? null,
    applicationDeadline: job.applicationDeadline || job.deadline || job.validThrough || existing?.applicationDeadline || existing?.deadline || null,
    indiaEligible: job.indiaEligible ?? existing?.indiaEligible ?? null,
    indiaPriority: job.indiaPriority || existing?.indiaPriority || '',
    indiaRank: job.indiaRank ?? existing?.indiaRank ?? null,
    locationReason: job.locationReason || existing?.locationReason || '',
    isTechJob: job.isTechJob ?? existing?.isTechJob ?? null,
    techReason: job.techReason || existing?.techReason || '',
    hrEmail: job.hrEmail ?? existing?.hrEmail ?? '',
    hrPhone: job.hrPhone ?? existing?.hrPhone ?? '',
    generalEmail: job.generalEmail ?? existing?.generalEmail ?? '',
    generalPhone: job.generalPhone ?? existing?.generalPhone ?? '',
    contactSourceUrl: job.contactSourceUrl ?? existing?.contactSourceUrl ?? '',
    contactVerifiedAt: job.contactVerifiedAt ?? existing?.contactVerifiedAt ?? '',
    contactType: job.contactType ?? existing?.contactType ?? '',
    contactEvidence: job.contactEvidence ?? existing?.contactEvidence ?? '',
    authoritativeTitle: job.authoritativeTitle ?? existing?.authoritativeTitle ?? '',
    authoritativeLocation: job.authoritativeLocation ?? existing?.authoritativeLocation ?? '',
    requisitionId: job.requisitionId ?? existing?.requisitionId ?? '',
  };
}

function postingChanged(old, next) {
  return ['title', 'location', 'authoritativeLocation', 'description', 'applyUrl', 'directApplyUrl', 'originalApplyUrl', 'originalSourceUrl', 'applyUrlKind', 'logoUrl', 'salaryText',
    'salaryPeriod', 'salaryMin', 'salaryMax', 'currency', 'applicationDeadline', 'employmentType', 'workMode',
    'hrEmail', 'hrPhone', 'generalEmail', 'generalPhone', 'contactSourceUrl', 'contactEvidence', 'indiaPriority', 'isTechJob']
    .some(key => old[key] !== next[key]);
}

let verifiedOwnerIndex = null;
let verifiedOwnerIndexDirty = true;

const invalidateVerifiedOwnerIndex = () => {
  verifiedOwnerIndexDirty = true;
};

const getVerifiedOwner = (domain, nameLower) => {
  if (!domain || !nameLower) return undefined;
  if (verifiedOwnerIndexDirty || !verifiedOwnerIndex) {
    verifiedOwnerIndex = new Map();
    for (const c of memoryStore.companies.values()) {
      if (c?.verified && c.officialWebsite && c.name) {
        const d = normalizeDomain(c.officialWebsite);
        const key = `${d}|${c.name.toLowerCase()}`;
        if (!verifiedOwnerIndex.has(key)) verifiedOwnerIndex.set(key, c);
      }
    }
    verifiedOwnerIndexDirty = false;
  }
  return verifiedOwnerIndex.get(`${domain}|${nameLower}`);
};

function employerSites(company = {}) {
  const domain = normalizeDomain(company.officialDomain || company.domain || '');
  if (!domain || placeholderDomain(domain)) return {};
  const owner = getVerifiedOwner(domain, company.name?.toLowerCase());
  const officialWebsite = [company.officialWebsite, owner?.officialWebsite].find(url =>
    url?.startsWith('https://') && normalizeDomain(url) === domain);
  return { officialWebsite: officialWebsite || '', careersUrl: company.careersUrl || company.careerUrl || owner?.careersUrl || '' };
}

function publicPosting(job) {
  job = { ...job, expiresAtMs: jobExpiryMs(job) };
  if (job.status === 'published' && isHiringExpired(job)) job.status = 'expired';
  const company = memoryStore.companies.get(job.companyId) || catalogCompanies.get(job.companyId);
  const urls = resolveNormalizedApplicationUrls(job, company);
  const sites = employerSites(company);
  const cleanLogo = sanitizeCompanyLogoUrl(company?.logoUrl || job.logoUrl || '');
  return {
    ...job,
    ...sites,
    logoUrl: cleanLogo,
    primaryColor: job.primaryColor || company?.primaryColor || '',
    companyDomain: job.companyDomain || company?.officialDomain || company?.domain || extractEmployerDomainFromUrl(urls.directApplyUrl) || '',
    atsIdentifier: job.atsIdentifier || company?.atsIdentifier || '',
    ...salaryFields(job, job.description),
    originalSourceUrl: urls.originalSourceUrl,
    companyWebsiteUrl: urls.companyWebsiteUrl || sites.officialWebsite || '',
    companyCareersUrl: urls.companyCareersUrl || sites.careersUrl || '',
    jobDetailsUrl: urls.jobDetailsUrl,
    applyUrlKind: urls.applyUrlKind,
    applyUrl: urls.applyUrl,
    originalApplyUrl: urls.directApplyUrl,
    directApplyUrl: urls.directApplyUrl,
    linkedinSearchUrl: job.linkedinSearchUrl || buildLinkedInJobSearchUrl({
      title: job.title,
      companyName: job.companyName || company?.name || '',
      location: job.location,
    }),
  };
}

const isCanonicalLinkedInJob = (j = {}) => {
  const url = String(j.canonicalLinkedInUrl || j.originalSourceUrl || j.sourceUrl || '').trim();
  return j.source === 'linkedin' && /^https:\/\/(?:www|in)\.linkedin\.com\/jobs\/view\/\d{6,}\/?$/i.test(url);
};

const isCanonicalDevsUniteJob = (j = {}) => {
  const url = String(j.originalSourceUrl || j.sourceUrl || '').trim();
  return j.source === 'devsunite' && /^https:\/\/(?:www\.)?devsunite\.com\/jobs\/[a-z0-9-]{10,}\/?$/i.test(url);
};

const isJobVisible = (j) => {
  const company = memoryStore.companies.get(j.companyId) || catalogCompanies.get(j.companyId);
  if (placeholderDomain(company?.domain) || placeholderDomain(j.applyUrl) || placeholderDomain(j.companyDomain)) return false;
  if (j.status && j.status !== 'published') return false;
  if (isHiringExpired(j)) return false;
  if (!officialPosting(j, company) && !isCanonicalLinkedInJob(j) && !isCanonicalDevsUniteJob(j)) return false;
  return validateJobRecord(j).valid;
};

const canUseFirestore = () => {
  const db = getDb();
  return Boolean(db && Date.now() >= firestoreCooldownUntil);
};

const handleFirestoreFailure = (err) => {
  const code = err?.code;
  const msg = String(err?.message || '');
  if (code === 8 || /RESOURCE_EXHAUSTED|quota exceeded/i.test(msg)) {
    firestoreCooldownUntil = Date.now() + 15 * 60 * 1000;
  } else if (/UNAVAILABLE|DEADLINE_EXCEEDED|timeout/i.test(msg)) {
    firestoreCooldownUntil = Date.now() + 30 * 1000;
  }
};

const isTransientFirestoreErr = (err) => {
  const msg = String(err?.message || '');
  if (err?.code === 8 || /RESOURCE_EXHAUSTED|quota exceeded/i.test(msg)) return false;
  return /UNAVAILABLE|DEADLINE_EXCEEDED|timeout/i.test(msg);
};

const runWithRetry = async (fn, ms) => {
  try {
    return await withTimeout(fn(), ms);
  } catch (err) {
    if (!isTransientFirestoreErr(err) || isTestRun()) throw err;
    await new Promise((resolve) => setTimeout(resolve, 300));
    return withTimeout(fn(), ms);
  }
};

let snapshotTimer = null;
let snapshotWriteInFlight = false;
let snapshotWriteQueued = false;
const isTestRun = () =>
  process.env.NODE_ENV === 'test' ||
  Boolean(process.env.NODE_TEST_CONTEXT) ||
  process.argv.some((a) => a.includes('.test.'));

const flushSnapshotAsync = async () => {
  if (snapshotWriteInFlight) {
    snapshotWriteQueued = true;
    return;
  }
  snapshotWriteInFlight = true;
  try {
    do {
      snapshotWriteQueued = false;
      const payload = {
        savedAt: new Date().toISOString(),
        companies: Array.from(memoryStore.companies.values()),
        jobs: Array.from(memoryStore.jobs.values()),
        job_sources: Array.from(memoryStore.job_sources.values()),
        company_sources: Array.from(memoryStore.company_sources.values()),
        scan_history: Array.from(memoryStore.scan_history.values()).slice(-50),
        saved_jobs: Array.from(memoryStore.saved_jobs.values()),
        recruitment_settings: Array.from(memoryStore.recruitment_settings.values()).map((entry) => {
          if (!entry || typeof entry !== 'object') return entry;
          const { groqApiKey, scraperEmail, scraperPassword, ...safe } = entry;
          return safe;
        }),
      };
      const dir = path.dirname(SNAPSHOT_PATH);
      const tmpPath = `${SNAPSHOT_PATH}.${process.pid}.tmp`;
      await fs.promises.mkdir(dir, { recursive: true });
      await fs.promises.writeFile(tmpPath, JSON.stringify(payload));
      await fs.promises.rename(tmpPath, SNAPSHOT_PATH);
    } while (snapshotWriteQueued);
  } catch (err) {
    logger.warn({ err: err.message }, 'Failed to save recruitment snapshot');
  } finally {
    snapshotWriteInFlight = false;
  }
};

const scheduleSaveSnapshot = () => {
  if (isTestRun() || process.env.DISABLE_LOCAL_SNAPSHOTS === 'true') return;
  if (snapshotTimer) clearTimeout(snapshotTimer);
  snapshotTimer = setTimeout(() => {
    snapshotTimer = null;
    flushSnapshotAsync();
  }, 500);
  snapshotTimer.unref?.();
};

const getRecordKey = (collectionName, item) => {
  if (!item) return null;
  if (collectionName === COLLECTIONS.jobs) return item.jobId || item.id;
  if (collectionName === COLLECTIONS.companies) return item.companyId || item.id;
  if (collectionName === COLLECTIONS.scanHistory) return item.scanId || item.id;
  return item.id || item.jobId || item.companyId || item.scanId;
};

const hydrateFromSnapshot = () => {
  if (isTestRun() || process.env.DISABLE_LOCAL_SNAPSHOTS === 'true') return;
  try {
    if (!fs.existsSync(SNAPSHOT_PATH)) return;
    const raw = JSON.parse(fs.readFileSync(SNAPSHOT_PATH, 'utf8'));
    for (const col of ['companies', 'jobs', 'job_sources', 'company_sources', 'scan_history', 'saved_jobs', 'recruitment_settings']) {
      if (Array.isArray(raw[col]) && memoryStore[col]) {
        for (const item of raw[col]) {
          const idKey = getRecordKey(col, item);
          if (idKey) memoryStore[col].set(idKey, item);
        }
      }
    }
  } catch (err) {
    logger.warn({ err: err.message }, 'Failed to hydrate recruitment snapshot');
  }
};
hydrateFromSnapshot();

const getDb = () => (!isTestRun() && isFirebaseInitialized ? admin.firestore() : null);

const DEFAULT_FS_TIMEOUT = process.env.NODE_ENV === 'test' ? 1500 : 10000;
const withTimeout = (promise, ms = DEFAULT_FS_TIMEOUT) =>
  Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error(`Firestore timeout after ${ms}ms`)), ms)),
  ]);

const cleanUndefined = (obj) => {
  const out = {};
  for (const [k, v] of Object.entries(obj || {})) {
    if (v !== undefined) out[k] = v;
  }
  return out;
};

const collectionCache = new Map();
const firestoreMetrics = {
  cacheHits: 0,
  coalescedReads: 0,
  firestoreQueries: 0,
  docsRead: 0,
  quotaErrors: 0,
};
export const getFirestoreMetrics = () => ({ ...firestoreMetrics, cachedCollections: collectionCache.size });
const inFlightCollections = new Map();
const isEmulator = Boolean(process.env.FIRESTORE_EMULATOR_HOST);
const COLLECTION_CACHE_TTL = isEmulator
  ? 2 * 60 * 1000 // 2 minutes on local Emulator for fast feedback
  : 30 * 60 * 1000; // 30 minutes in production to protect Spark 50k/day read quota

const getCollectionTtl = (collectionName) =>
  collectionName === COLLECTIONS.jobs || collectionName === COLLECTIONS.companies
    ? COLLECTION_CACHE_TTL
    : 10 * 60 * 1000;

const refreshCollectionCache = (collectionName) => {
  const cached = collectionCache.get(collectionName);
  if (!cached) return;
  const colMap = memoryStore[collectionName];
  if (!colMap) return;
  cached.items = Array.from(colMap.values());
};

export const invalidateAllCollectionCaches = () => {
  collectionCache.clear();
};

function applyToMemory(operations) {
  const touched = new Set();
  for (const op of operations) {
    touched.add(op.collection);
    if (op.collection === COLLECTIONS.companies) invalidateVerifiedOwnerIndex();
    const colMap = memoryStore[op.collection];
    if (colMap) {
      if (op.type === 'delete') colMap.delete(op.id);
      else if (op.merge === false) colMap.set(op.id, cleanUndefined(op.data));
      else colMap.set(op.id, { ...(colMap.get(op.id) || {}), ...cleanUndefined(op.data) });
    }
  }
  for (const col of touched) refreshCollectionCache(col);
  scheduleSaveSnapshot();
}

let writeCooldownUntil = 0;
const BATCH_CHUNK_SIZE = 200;
const BATCH_FS_TIMEOUT = process.env.NODE_ENV === 'test' ? 1500 : 25000;
const DUPLICATE_TOUCH_INTERVAL_MS = 24 * 60 * 60 * 1000; // Refresh lastSeenAt at most once per 24h (well inside 7d expiry)

export const chunkedBatchWrite = async (operations = []) => {
  if (!operations.length) return;
  const db = getDb();
  const durableJobs = !isTestRun() && process.env.DISABLE_LOCAL_SNAPSHOTS === 'true' &&
    operations.some(op => op.collection === COLLECTIONS.jobs);
  // Read quota exhaustion does not imply that writes are exhausted.
  if (!db || Date.now() < writeCooldownUntil) {
    if (durableJobs) throw new Error('Job storage unavailable. Retry the scan when Firestore is available.');
    applyToMemory(operations);
    return;
  }

  for (let i = 0; i < operations.length; i += BATCH_CHUNK_SIZE) {
    const chunk = operations.slice(i, i + BATCH_CHUNK_SIZE);
    const commitChunk = () => {
      const batch = db.batch();
      for (const op of chunk) {
        const ref = db.collection(op.collection).doc(op.id);
        if (op.type === 'delete') batch.delete(ref);
        else batch.set(ref, cleanUndefined(op.data), { merge: op.merge !== false });
      }
      return batch.commit();
    };
    try {
      await runWithRetry(commitChunk, BATCH_FS_TIMEOUT);
    } catch (err) {
      if (err.code === 8 || /RESOURCE_EXHAUSTED|quota exceeded/i.test(err.message)) {
        writeCooldownUntil = Date.now() + 15 * 60 * 1000;
      }
      if (durableJobs) throw err;
      logger.warn({ err: err.message, chunkSize: chunk.length }, 'Firestore batch write failed; in-memory & snapshot state preserved');
    }
    applyToMemory(chunk);
  }
};

// Keep the shipped public catalog separate from live records and private snapshot state.
let publicCatalog;
const catalogCompanies = new Map();
function publicCatalogFallback(collectionName) {
  if (isTestRun() || process.env.DISABLE_LOCAL_SNAPSHOTS !== 'true' ||
      ![COLLECTIONS.jobs, COLLECTIONS.companies].includes(collectionName)) return [];
  if (!publicCatalog) {
    publicCatalog = { jobs: [], companies: [] };
    const catalogPath = new URL('../../data/public-recruitment.json', import.meta.url);
    if (fs.existsSync(catalogPath)) {
      try {
        const { jobs, companies } = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
        publicCatalog.companies = companies.filter(c => !c.status || c.status === 'active');
        for (const c of publicCatalog.companies) catalogCompanies.set(c.companyId || c.id, c);
        publicCatalog.jobs = jobs.filter(j => j.status === 'published' && !isHiringExpired(j));
      } catch (err) {
        logger.warn({ err: err.message }, 'Public recruitment catalog unavailable');
      }
    }
  }
  return publicCatalog[collectionName];
}

let liveFallbackInFlight = null;
let liveFallbackNextAttemptAt = 0;
const LIVE_FALLBACK_TTL_MS = 15 * 60 * 1000;

async function ensureLiveFallbackIfEmpty() {
  if (isTestRun() || memoryStore.jobs.size > 0 || Date.now() < liveFallbackNextAttemptAt) {
    return Array.from(memoryStore.jobs.values());
  }
  if (!liveFallbackInFlight) {
    liveFallbackInFlight = (async () => {
      try {
        const { companies, jobs } = await fetchLiveAtsFallback();
        for (const c of companies) {
          const cid = getRecordKey(COLLECTIONS.companies, c);
          if (cid && !memoryStore.companies.has(cid)) {
            memoryStore.companies.set(cid, c);
          }
        }
        invalidateVerifiedOwnerIndex();
        for (const j of jobs) {
          const jid = getRecordKey(COLLECTIONS.jobs, j);
          if (jid) memoryStore.jobs.set(jid, j);
        }
        const liveJobs = Array.from(memoryStore.jobs.values());
        if (liveJobs.length > 0) {
          collectionCache.set(COLLECTIONS.jobs, {
            ts: Date.now() - (COLLECTION_CACHE_TTL - LIVE_FALLBACK_TTL_MS),
            items: liveJobs,
            isFull: true,
            loadedLimit: Math.max(1500, liveJobs.length),
            hitEnd: true,
          });
          collectionCache.set(COLLECTIONS.companies, {
            ts: Date.now() - (COLLECTION_CACHE_TTL - LIVE_FALLBACK_TTL_MS),
            items: Array.from(memoryStore.companies.values()),
            isFull: true,
            loadedLimit: Math.max(1500, memoryStore.companies.size),
            hitEnd: true,
          });
        }
        liveFallbackNextAttemptAt = Date.now() + (liveJobs.length > 0 ? LIVE_FALLBACK_TTL_MS : 2 * 60 * 1000);
        return liveJobs;
      } catch (err) {
        logger.warn({ err: err.message }, 'Live ATS fallback failed');
        liveFallbackNextAttemptAt = Date.now() + 2 * 60 * 1000;
        return [];
      } finally {
        liveFallbackInFlight = null;
      }
    })();
  }
  return liveFallbackInFlight;
}

export const listCollection = async (collectionName, limit = 500, selectFields = null) => {
  const needsFull = !Array.isArray(selectFields) || selectFields.length === 0;
  const cached = collectionCache.get(collectionName);
  const ttl = getCollectionTtl(collectionName);
  if (cached && Date.now() - cached.ts < ttl && (!needsFull || cached.isFull) && (cached.loadedLimit >= limit || cached.hitEnd)) {
    firestoreMetrics.cacheHits += 1;
    return cached.items;
  }

  const mem = Array.from(memoryStore[collectionName]?.values() || []);
  if (!canUseFirestore()) {
    if (mem.length) return mem;
    if (collectionName === COLLECTIONS.jobs) {
      const fb = await ensureLiveFallbackIfEmpty();
      if (fb.length) return fb;
    }
    return publicCatalogFallback(collectionName);
  }
  if (inFlightCollections.has(collectionName)) {
    firestoreMetrics.coalescedReads += 1;
    return inFlightCollections.get(collectionName);
  }
  const db = getDb();
  const readTimeout = mem.length > 0 ? Math.min(8000, DEFAULT_FS_TIMEOUT) : DEFAULT_FS_TIMEOUT;
  const reqPromise = (async () => {
    try {
      let q = db.collection(collectionName);
      if (collectionName === COLLECTIONS.jobs) q = q.orderBy('lastSeenAt', 'desc');
      if (!needsFull) {
        q = q.select(...selectFields);
      }
      const snap = await runWithRetry(() => q.limit(limit).get(), readTimeout);
      firestoreMetrics.firestoreQueries += 1;
      firestoreMetrics.docsRead += snap.size;
      if (snap.empty) return mem.length ? mem : publicCatalogFallback(collectionName);
      const items = snap.docs.map((d) => ({
        ...(!needsFull ? memoryStore[collectionName]?.get(d.id) : {}),
        id: d.id, ...d.data(),
      }));
      for (const item of items) {
        const idKey = getRecordKey(collectionName, item);
        if (idKey && memoryStore[collectionName]) {
          memoryStore[collectionName].set(idKey, item);
        }
      }
      if (collectionName === COLLECTIONS.companies) invalidateVerifiedOwnerIndex();
      scheduleSaveSnapshot();
      const merged = Array.from(memoryStore[collectionName]?.values() || items);
      collectionCache.set(collectionName, {
        ts: Date.now(),
        items: merged,
        isFull: needsFull || Boolean(cached?.isFull),
        loadedLimit: Math.max(limit, cached?.loadedLimit || 0),
        hitEnd: snap.size < limit,
      });
      return merged;
    } catch (err) {
      if (/RESOURCE_EXHAUSTED|Quota exceeded/i.test(err?.message || '')) firestoreMetrics.quotaErrors += 1;
      handleFirestoreFailure(err);
      logger.warn({ err: err.message, collectionName }, 'Firestore read fallback to memory');
      if (mem.length > 0) {
        collectionCache.set(collectionName, {
          ts: Date.now(),
          items: mem,
          isFull: true,
          loadedLimit: Math.max(limit, mem.length),
          hitEnd: true,
        });
        return mem;
      }
      if (collectionName === COLLECTIONS.jobs) {
        const fb = await ensureLiveFallbackIfEmpty();
        if (fb.length) return fb;
      }
      return publicCatalogFallback(collectionName);
    } finally {
      inFlightCollections.delete(collectionName);
    }
  })();
  inFlightCollections.set(collectionName, reqPromise);
  return reqPromise;
};

const getDoc = async (collectionName, id) => {
  const mem = memoryStore[collectionName]?.get(id) || null;
  if (!canUseFirestore()) return mem;
  const db = getDb();
  try {
    const snap = await runWithRetry(() => db.collection(collectionName).doc(id).get(), Math.min(6000, DEFAULT_FS_TIMEOUT));
    if (!snap.exists) {
      return collectionName === COLLECTIONS.jobs && process.env.DISABLE_LOCAL_SNAPSHOTS === 'true'
        ? null
        : mem;
    }
    const data = { id: snap.id, ...snap.data() };
    memoryStore[collectionName]?.set(id, data);
    return data;
  } catch (err) {
    handleFirestoreFailure(err);
    logger.warn({ err: err.message, collectionName, id }, 'Firestore doc read fallback to memory');
    return mem;
  }
};

export const upsertCompany = async (input) => {
  const now = new Date().toISOString();
  const domain = normalizeDomain(input.domain || input.name);
  const companyId = input.companyId || makeCompanyId(domain || input.name);
  const existing = memoryStore.companies.get(companyId);

  const incomingBoards = Array.isArray(input.careerBoards) ? input.careerBoards : [];
  const existingBoards = Array.isArray(existing?.careerBoards) ? existing.careerBoards : [];
  const boardMap = new Map();
  for (const b of [...existingBoards, ...incomingBoards]) {
    if (b?.atsProvider && b?.atsIdentifier) {
      boardMap.set(`${b.atsProvider}:${b.atsIdentifier}`, b);
    }
  }
  if ((input.atsProvider || existing?.atsProvider) && (input.atsIdentifier || existing?.atsIdentifier)) {
    const p = input.atsProvider ?? existing?.atsProvider;
    const id = input.atsIdentifier ?? existing?.atsIdentifier;
    if (p !== 'custom' && id) {
      boardMap.set(`${p}:${id}`, {
        atsProvider: p,
        atsIdentifier: id,
        careerUrl: input.careerUrl ?? existing?.careerUrl ?? '',
        verified: Boolean(input.verified ?? existing?.verified),
      });
    }
  }

  const verifiedFlag = input.verified ?? existing?.verified ?? false;
  const verificationStatus =
    input.verificationStatus || (verifiedFlag ? 'verified' : existing?.verificationStatus || 'pending');

  const doc = cleanUndefined({
    companyId,
    name: String(input.name || domain).trim(),
    alphabet: computeAlphabet(input.name || domain),
    domain,
    logoUrl: input.logoUrl ?? existing?.logoUrl ?? '',
    primaryColor: input.primaryColor ?? existing?.primaryColor ?? '',
    secondaryColor: input.secondaryColor ?? existing?.secondaryColor ?? '',
    brandingSource: input.brandingSource ?? existing?.brandingSource ?? '',
    industry: input.industry ?? existing?.industry ?? 'Technology',
    description: input.description ?? existing?.description ?? '',
    foundedYear: input.foundedYear ?? existing?.foundedYear ?? '',
    companySize: input.companySize ?? existing?.companySize ?? '',
    headquarters: input.headquarters ?? existing?.headquarters ?? '',
    companyType: input.companyType ?? existing?.companyType ?? 'enterprise',
    country: input.country ?? existing?.country ?? 'Global',
    officialDomain: input.officialDomain ?? existing?.officialDomain ?? domain,
    officialWebsite: input.officialWebsite ?? existing?.officialWebsite ?? '',
    careerUrl: input.careerUrl ?? input.careersUrl ?? existing?.careerUrl ?? '',
    careersUrl: input.careersUrl ?? input.careerUrl ?? existing?.careersUrl ?? '',
    aboutUrl: input.aboutUrl ?? existing?.aboutUrl ?? '',
    contactUrl: input.contactUrl ?? existing?.contactUrl ?? '',
    linkedinCompanyUrl: input.linkedinCompanyUrl ?? existing?.linkedinCompanyUrl ?? '',
    publicEmails: input.publicEmails ?? existing?.publicEmails ?? [],
    recruitmentEmails: input.recruitmentEmails ?? existing?.recruitmentEmails ?? [],
    publicPhoneNumbers: input.publicPhoneNumbers ?? existing?.publicPhoneNumbers ?? [],
    officeAddresses: input.officeAddresses ?? existing?.officeAddresses ?? [],
    atsProvider: input.atsProvider ?? existing?.atsProvider ?? 'custom',
    atsIdentifier: input.atsIdentifier ?? existing?.atsIdentifier ?? '',
    atsCompanySlug: input.atsCompanySlug ?? existing?.atsCompanySlug ?? '',
    careerBoards: Array.from(boardMap.values()),
    totalJobs: input.totalJobs ?? existing?.totalJobs ?? 0,
    activeJobs: input.activeJobs ?? existing?.activeJobs ?? 0,
    newJobsToday: input.newJobsToday ?? existing?.newJobsToday ?? 0,
    firstDiscoveredAt: existing?.firstDiscoveredAt || now,
    lastScannedAt: input.lastScannedAt ?? existing?.lastScannedAt ?? null,
    lastVerifiedAt: input.lastVerifiedAt ?? existing?.lastVerifiedAt ?? null,
    verified: verifiedFlag,
    verificationStatus,
    verificationConfidence: input.verificationConfidence ?? existing?.verificationConfidence ?? 0,
    sourceReferences: input.sourceReferences ?? existing?.sourceReferences ?? [],
    status: input.status ?? existing?.status ?? 'active',
  });

  await chunkedBatchWrite([{ collection: COLLECTIONS.companies, id: companyId, data: doc }]);
  return doc;
};

export const upsertJobWithDeduplication = async (rawJobInput) => {
  const rawJob = preparePosting(rawJobInput);
  const now = new Date().toISOString();
  if (!rawJob.applyUrl || !validEmployer(rawJob.companyName)) throw new Error('Official employer posting required');
  const companyId = rawJob.companyId || makeCompanyId(rawJob.companyName || rawJob.source || 'unknown');
  const sourceJobId = String(rawJob.sourceJobId || '').trim();
  const jobId = rawJob.jobId || makeJobId(companyId, sourceJobId || rawJob.applyUrl || rawJob.title);
  const fingerprint = makeJobFingerprint({
    companyId,
    title: rawJob.title,
    location: rawJob.location,
    sourceJobId,
    applyUrl: rawJob.applyUrl,
  });

  const existing =
    memoryStore.jobs.get(jobId) ||
    Array.from(memoryStore.jobs.values()).find((j) => j.fingerprint === fingerprint);

  const cleanDesc = sanitizeJobHtml(rawJob.description || '');
  const nextDoc = cleanUndefined({
    jobId: existing?.jobId || jobId,
    companyId,
    companyName: rawJob.companyName || existing?.companyName || companyId,
    logoUrl: rawJob.logoUrl ?? existing?.logoUrl ?? '',
    primaryColor: rawJob.primaryColor ?? existing?.primaryColor ?? '',
    companyVerified: rawJob.companyVerified ?? existing?.companyVerified ?? false,
    title: String(rawJob.title || '').trim(),
    description: cleanDesc,
    category: rawJob.category || existing?.category || 'engineering',
    skills: Array.isArray(rawJob.skills) ? rawJob.skills : existing?.skills || [],
    experienceLevel: rawJob.experienceLevel || existing?.experienceLevel || 'experienced',
    experienceMin: rawJob.experienceMin ?? existing?.experienceMin,
    experienceMax: rawJob.experienceMax ?? existing?.experienceMax,
    eligibleDegrees: rawJob.eligibleDegrees || existing?.eligibleDegrees || [],
    eligibleBatches: rawJob.eligibleBatches || existing?.eligibleBatches || [],
    employmentType: rawJob.employmentType || existing?.employmentType || 'full-time',
    workMode: rawJob.workMode || existing?.workMode || 'onsite',
    location: String(rawJob.location || '').trim(),
    country: String(rawJob.country || '').trim(),
    ...publicationFields(rawJob, existing),
    requirements: Array.isArray(rawJob.requirements) ? rawJob.requirements : existing?.requirements || [],
    applyUrl: rawJob.applyUrl || existing?.applyUrl || '',
    source: rawJob.source || existing?.source || 'ats',
    sourceJobId,
    postedAt: rawJob.postedAt || existing?.postedAt || null,
    firstSeenAt: existing?.firstSeenAt || now,
    lastSeenAt: now,
    lastVerifiedAt: now,

    programTags: rawJob.programTags || existing?.programTags || {},
    qualityFlags: rawJob.qualityFlags || [],
    status: rawJob.status || existing?.status || 'published',
    fingerprint,
  });

  if (existing) {
    const changed = postingChanged(existing, nextDoc);

    if (!changed) {
      await chunkedBatchWrite([
        { collection: COLLECTIONS.jobs, id: nextDoc.jobId, data: { lastSeenAt: now, lastVerifiedAt: now } },
      ]);
      return { action: 'duplicate', job: { ...existing, lastSeenAt: now, lastVerifiedAt: now } };
    }

    const versionId = `${nextDoc.jobId}_${Date.now()}`;
    await chunkedBatchWrite([
      {
        collection: COLLECTIONS.jobVersions,
        id: versionId,
        data: { versionId, jobId: nextDoc.jobId, snapshot: existing, archivedAt: now },
      },
      { collection: COLLECTIONS.jobs, id: nextDoc.jobId, data: nextDoc },
    ]);
    import('../jobMatching/matchingEngine.service.js')
      .then(({ MatchingEngineService }) => MatchingEngineService.createMatchNotificationsForJob(nextDoc))
      .catch(() => {});
    return { action: 'updated', job: nextDoc };
  }

  await chunkedBatchWrite([{ collection: COLLECTIONS.jobs, id: nextDoc.jobId, data: nextDoc }]);
  import('../jobMatching/matchingEngine.service.js')
    .then(({ MatchingEngineService }) => MatchingEngineService.createMatchNotificationsForJob(nextDoc))
    .catch(() => {});
  return { action: 'inserted', job: nextDoc };
};

export const upsertJobsBatch = async (rawJobs = []) => {
  if (!Array.isArray(rawJobs) || rawJobs.length === 0) {
    return { inserted: 0, updated: 0, duplicates: 0, jobIds: [], insertedTitles: [] };
  }
  const now = new Date().toISOString();
  const nowMs = Date.now();
  const pending = new Map();
  const fpMap = new Map();
  for (const job of memoryStore.jobs.values()) {
    if (job.fingerprint) fpMap.set(job.fingerprint, job);
  }

  const ops = [];
  const jobIds = [];
  const insertedTitles = [];
  const rejectedReasons = [];
  let inserted = 0;
  let updated = 0;
  let duplicates = 0;
  let rejectedInvalid = 0;

  for (const rawJobInput of rawJobs) {
    const rawJob = preparePosting(rawJobInput);
    const validation = validateJobRecord(rawJob);
    if (!validation.valid) {
      rejectedInvalid += 1;
      if (rejectedReasons.length < 20) {
        rejectedReasons.push({ title: rawJob.title, source: rawJob.source, reasons: validation.reasons });
      }
      continue;
    }
    const companyId = rawJob.companyId || makeCompanyId(rawJob.companyName || rawJob.source || 'unknown');
    const sourceJobId = String(rawJob.sourceJobId || '').trim();
    const jobId = rawJob.jobId || makeJobId(companyId, sourceJobId || rawJob.applyUrl || rawJob.title);
    const fingerprint = makeJobFingerprint({
      companyId,
      title: rawJob.title,
      location: rawJob.location,
      sourceJobId,
      applyUrl: rawJob.applyUrl,
    });

    const existing = pending.get(jobId) || memoryStore.jobs.get(jobId) || fpMap.get(fingerprint);
    const cleanDesc = sanitizeJobHtml(rawJob.description || '');
    const nextDoc = cleanUndefined({
      jobId: existing?.jobId || jobId,
      companyId,
      companyName: rawJob.companyName || existing?.companyName || companyId,
      logoUrl: rawJob.logoUrl ?? existing?.logoUrl ?? '',
      primaryColor: rawJob.primaryColor ?? existing?.primaryColor ?? '',
      companyVerified: rawJob.companyVerified ?? existing?.companyVerified ?? false,
      title: String(rawJob.title || '').trim(),
      description: cleanDesc,
      category: rawJob.category || existing?.category || 'engineering',
      skills: Array.isArray(rawJob.skills) ? rawJob.skills : existing?.skills || [],
      experienceLevel: rawJob.experienceLevel || existing?.experienceLevel || 'experienced',
      experienceMin: rawJob.experienceMin ?? existing?.experienceMin,
      experienceMax: rawJob.experienceMax ?? existing?.experienceMax,
      eligibleDegrees: rawJob.eligibleDegrees || existing?.eligibleDegrees || [],
      eligibleBatches: rawJob.eligibleBatches || existing?.eligibleBatches || [],
      employmentType: rawJob.employmentType || existing?.employmentType || 'full-time',
      workMode: rawJob.workMode || existing?.workMode || 'onsite',
      location: String(rawJob.location || '').trim(),
      country: String(rawJob.country || '').trim(),
      ...publicationFields(rawJob, existing),
      requirements: Array.isArray(rawJob.requirements) ? rawJob.requirements : existing?.requirements || [],
      applyUrl: rawJob.applyUrl || existing?.applyUrl || '',
      sourceUrl: rawJob.sourceUrl || existing?.sourceUrl || '',


      careersUrl: rawJob.careersUrl ?? existing?.careersUrl ?? '',
      officialWebsite: rawJob.officialWebsite ?? existing?.officialWebsite ?? '',
      companyEmails: rawJob.companyEmails || existing?.companyEmails || [],
      companyPhones: rawJob.companyPhones || existing?.companyPhones || [],
      applyUrlVerifiedAt: rawJob.applyUrlVerifiedAt || existing?.applyUrlVerifiedAt || undefined,
      source: rawJob.source || existing?.source || 'ats',
      sourceJobId,
      postedAt: rawJob.postedAt || existing?.postedAt || null,
      firstSeenAt: existing?.firstSeenAt || now,
      lastSeenAt: now,
      lastVerifiedAt: now,

      programTags: rawJob.programTags || existing?.programTags || {},
      qualityFlags: rawJob.qualityFlags || [],
      status: rawJob.status || existing?.status || 'published',
      fingerprint,
    });

    jobIds.push(nextDoc.jobId);
    if (existing) {
      const changed = postingChanged(existing, nextDoc);

      if (!changed) {
        duplicates += 1;
        const lastSeenMs = existing.lastSeenAt ? Date.parse(existing.lastSeenAt) : 0;
        const needsTouch = !Number.isFinite(lastSeenMs) || (nowMs - lastSeenMs) >= DUPLICATE_TOUCH_INTERVAL_MS;
        if (needsTouch) {
          ops.push({ collection: COLLECTIONS.jobs, id: nextDoc.jobId, data: { lastSeenAt: now, lastVerifiedAt: now } });
          pending.set(nextDoc.jobId, { ...existing, lastSeenAt: now, lastVerifiedAt: now });
        } else {
          pending.set(nextDoc.jobId, existing);
        }
      } else {
        updated += 1;
        const versionId = `${nextDoc.jobId}_${nowMs}_${updated}`;
        ops.push(
          { collection: COLLECTIONS.jobVersions, id: versionId, data: { versionId, jobId: nextDoc.jobId, snapshot: existing, archivedAt: now } },
          { collection: COLLECTIONS.jobs, id: nextDoc.jobId, data: nextDoc }
        );
        pending.set(nextDoc.jobId, nextDoc);
      }
    } else {
      inserted += 1;
      insertedTitles.push(nextDoc.title);
      ops.push({ collection: COLLECTIONS.jobs, id: nextDoc.jobId, data: nextDoc });
      pending.set(nextDoc.jobId, nextDoc);
      fpMap.set(fingerprint, nextDoc);
    }
  }

  if (ops.length > 0) {
    await chunkedBatchWrite(ops);
  }
  if ((inserted > 0 || updated > 0) && process.env.NODE_ENV !== 'test') {
    const changedJobs = jobIds.slice(0, 25).map((id) => memoryStore.jobs.get(id)).filter(Boolean);
    import('../jobMatching/matchingEngine.service.js')
      .then(async ({ MatchingEngineService }) => {
        for (const jobDoc of changedJobs) {
          await MatchingEngineService.createMatchNotificationsForJob(jobDoc).catch(() => {});
        }
      })
      .catch(() => {});
  }
  return { inserted, updated, duplicates, rejectedInvalid, rejectedReasons, jobIds, insertedTitles };
};

const JOB_LIST_FIELDS = [
  'expiresAtMs', 'deadline', 'validThrough',
  'jobId', 'companyId', 'companyName', 'logoUrl', 'primaryColor', 'companyVerified',
  'title', 'category', 'skills', 'experienceLevel', 'experienceMin', 'experienceMax',
  'eligibleDegrees', 'eligibleBatches', 'employmentType', 'workMode', 'location',
  'description', 'applicationDeadline', 'companyDomain', 'atsIdentifier', 'salaryText', 'salaryPeriod', 'country', 'salaryMin', 'salaryMax', 'currency', 'applyUrl', 'sourceUrl', 'originalApplyUrl', 'directApplyUrl', 'linkedinSearchUrl', 'careersUrl', 'officialWebsite', 'companyEmails', 'companyPhones', 'source',
  'postedAt', 'firstSeenAt', 'lastSeenAt', 'status', 'programTags', 'qualityFlags',
  'indiaEligible', 'indiaPriority', 'indiaRank', 'isTechJob', 'hrEmail', 'hrPhone', 'contactSourceUrl', 'contactVerifiedAt', 'contactType',
];

export const queryJobs = async (params = {}) => {
  const [all] = await Promise.all([listCollection(COLLECTIONS.jobs, 1500), listAllCompaniesRaw()]);
  const {
    q = '',
    company = '',
    skill = '',
    location = '',
    experienceLevel = '',
    workMode = '',
    employmentType = '',
    country = '',
    industry = '',
    graduationBatch = '',
    salaryMin = '',
    postedWithin = '',
    prioritizeFresher = false,
    sort = 'newest',
    includeAllStatuses = false,
    cursor = '',
    page = 1,
    limit = 18,
  } = params;

  const qL = String(q).trim().toLowerCase();
  const cL = String(company).trim().toLowerCase();
  const sL = String(skill).trim().toLowerCase();
  const lL = String(location).trim().toLowerCase();
  const coL = String(country).trim().toLowerCase();
  const indL = String(industry).trim().toLowerCase();
  const batchStr = String(graduationBatch).trim();
  const minSal = Number(salaryMin) || 0;

  let cutoffMs = 0;
  if (postedWithin === 'today') {
    const d = new Date();
    d.setUTCHours(0, 0, 0, 0);
    cutoffMs = d.getTime();
  } else if (postedWithin === '24h') cutoffMs = Date.now() - 24 * 3600 * 1000;
  else if (postedWithin === '7d') cutoffMs = Date.now() - 7 * 24 * 3600 * 1000;
  else if (postedWithin === '30d') cutoffMs = Date.now() - 30 * 24 * 3600 * 1000;

  const filtered = all.filter((j) => {
    if (!includeAllStatuses && !isJobVisible(j)) return false;
    if (qL && !`${j.title} ${j.companyName} ${j.description}`.toLowerCase().includes(qL)) return false;
    if (cL && !`${j.companyName} ${j.companyId}`.toLowerCase().includes(cL)) return false;
    if (sL && !(j.skills || []).some((sk) => String(sk).toLowerCase().includes(sL))) return false;
    if (lL && !`${j.location} ${j.country}`.toLowerCase().includes(lL)) return false;
    if (coL && !String(j.country || '').toLowerCase().includes(coL)) return false;
    if (indL && !String(j.category || '').toLowerCase().includes(indL)) return false;
    if (experienceLevel && experienceLevel !== 'all' && j.experienceLevel !== experienceLevel) return false;
    if (workMode && workMode !== 'all' && j.workMode !== workMode) return false;
    if (employmentType && employmentType !== 'all' && j.employmentType !== employmentType) return false;
    if (batchStr && batchStr !== 'all' && !(j.eligibleBatches || []).includes(batchStr)) return false;
    if (minSal > 0 && Number(j.salaryMax || j.salaryMin || 0) < minSal) return false;
    if (cutoffMs > 0) {
      const ts = new Date(j.postedAt || j.firstSeenAt || 0).getTime();
      if (Number.isNaN(ts) || ts < cutoffMs) return false;
    }
    return true;
  });

  const isFresherBoost = (j) =>
    j.experienceLevel === 'fresher' || j.experienceLevel === 'internship' || j.employmentType === 'internship';

  const withPay = new Set();
  if (sort === 'pay_listed') {
    for (const job of filtered) {
      const pay = salaryFields(job, job.description);
      if (pay.salaryText || pay.salaryMin != null || pay.salaryMax != null) withPay.add(job);
    }
  }

  if (sort === 'salary_desc') {
    filtered.sort((a, b) => Number(b.salaryMax || b.salaryMin || 0) - Number(a.salaryMax || a.salaryMin || 0));
  } else if (sort === 'title_asc') {
    filtered.sort((a, b) => String(a.title || '').localeCompare(String(b.title || '')));
  } else {
    filtered.sort((a, b) => {
      if (withPay.has(a) !== withPay.has(b)) return withPay.has(a) ? -1 : 1;
      if (prioritizeFresher === true || prioritizeFresher === 'true') {
        const diff = Number(isFresherBoost(b)) - Number(isFresherBoost(a));
        if (diff !== 0) return diff;
      }
      return new Date(b.postedAt || b.firstSeenAt || 0) - new Date(a.postedAt || a.firstSeenAt || 0);
    });
  }

  const limitNum = Math.min(includeAllStatuses ? 1500 : 60, Math.max(1, Number(limit) || 18));
  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / limitNum));

  let startIdx = (Math.max(1, Number(page) || 1) - 1) * limitNum;
  if (cursor) {
    const idx = filtered.findIndex((j) => (j.jobId || j.id) === cursor);
    if (idx >= 0) startIdx = idx + 1;
  }
  const items = filtered.slice(startIdx, startIdx + limitNum).map(row => {
    const job = publicPosting(row);
    return includeAllStatuses ? job : Object.fromEntries(JOB_LIST_FIELDS.filter(key => key !== 'description').map(key => [key, job[key]]));
  });
  const nextCursor = items.length === limitNum && startIdx + limitNum < total ? items[items.length - 1].jobId : null;

  return { items, total, page: Math.floor(startIdx / limitNum) + 1, limit: limitNum, totalPages, nextCursor };
};

export const queryCompanies = async (params = {}) => {
  const all = await listCollection(COLLECTIONS.companies, 1500);
  const { alphabet = '', q = '', country = '', atsProvider = '', page = 1, limit = 24 } = params;
  const qL = String(q).trim().toLowerCase();
  const coL = String(country).trim().toLowerCase();

  const normalized = all
    .map((c) => {
      const cid = c.companyId || c.id || '';
      const fallbackName = cid ? cid.replace(/[-_]+/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase()) : '';
      return {
        ...c,
        companyId: cid,
        name: c.name || c.companyName || fallbackName,
        domain: c.domain || c.officialDomain || '',
        logoUrl: sanitizeCompanyLogoUrl(c.logoUrl || ''),
        linkedinJobsUrl: c.linkedinJobsUrl || buildLinkedInJobSearchUrl({ companyName: c.name || c.companyName || fallbackName }),
        ...employerSites(c),
        alphabet: c.alphabet || computeAlphabet(c.name || fallbackName),
      };
    })
    .filter((c) => validEmployer(c.name) && !placeholderDomain(c.domain) && !/hiredoor/i.test(c.domain || c.officialWebsite || ''));

  const filtered = normalized
    .filter((c) => {
      if (alphabet && alphabet !== 'All' && c.alphabet !== alphabet) return false;
      if (
        qL &&
        !`${c.name} ${c.domain} ${c.officialDomain || ''} ${c.officialWebsite || ''} ${c.industry || ''} ${c.country || ''}`
          .toLowerCase()
          .includes(qL)
      ) {
        return false;
      }
      if (coL && !String(c.country || '').toLowerCase().includes(coL)) return false;
      if (atsProvider && atsProvider !== 'all' && c.atsProvider !== atsProvider) return false;
      return true;
    })
    .sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(60, Math.max(1, Number(limit) || 24));
  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / limitNum));
  const items = filtered.slice((pageNum - 1) * limitNum, pageNum * limitNum);
  return { items, total, page: pageNum, limit: limitNum, totalPages };
};

export const getJobAndCompany = async (jobId) => {
  if (!jobId || jobId.includes('/')) return { job: null, company: null };
  let job = await getDoc(COLLECTIONS.jobs, jobId);
  if (!job && !canUseFirestore()) {
    job = publicCatalogFallback(COLLECTIONS.jobs).find(j => (j.jobId || j.id) === jobId);
  }
  if (!job) return { job: null, company: null };
  if (!job.companyId || job.companyId.includes('/')) return { job: null, company: null };
  const company = memoryStore.companies.get(job.companyId) || catalogCompanies.get(job.companyId)
    || await getDoc(COLLECTIONS.companies, job.companyId);
  return isJobVisible(job) ? { job: publicPosting(job), company } : { job: null, company: null };
};

export const getCompanyAndJobs = async (companyId) => {
  const needle = decodeURIComponent(String(companyId || '')).trim();
  const needleLower = needle.toLowerCase();
  const [allCompanies, allJobs] = await Promise.all([
    listCollection(COLLECTIONS.companies, 1500),
    listCollection(COLLECTIONS.jobs, 1500),
  ]);

  let company =
    allCompanies.find(
      (c) =>
        c.companyId === needle ||
        c.id === needle ||
        c.slug === needle ||
        c.atsIdentifier === needle ||
        String(c.name || '').toLowerCase() === needleLower
    ) || null;

  const resolvedId = company?.companyId || company?.id || needle;
  const resolvedNameLower = String(company?.name || '').toLowerCase();

  const visibleJobs = allJobs.filter((j) => {
    if (!isJobVisible(j)) return false;
    if (j.companyId === needle || j.companyId === resolvedId) return true;
    if (resolvedNameLower && String(j.companyName || '').toLowerCase() === resolvedNameLower) return true;
    if (!company && needleLower && String(j.companyName || '').toLowerCase() === needleLower) return true;
    return false;
  });

  const jobs = visibleJobs.map(publicPosting);
  if (!company && jobs.length > 0) {
    const first = jobs[0];
    company = {
      companyId: first.companyId || needle,
      id: first.companyId || needle,
      name: first.companyName || needle,
      logoUrl: first.companyLogoUrl || '',
      industry: 'Technology',
      atsProvider: first.source || 'direct',
      activeJobs: jobs.length,
      verified: false,
    };
  }

  return { company: company && validEmployer(company.name) && !placeholderDomain(company.domain) ? { ...company, ...employerSites(company) } : null, jobs };
};

export const getOverviewData = async () => {
  const [jobs, companies] = await Promise.all([
    listCollection(COLLECTIONS.jobs, 1500),
    listCollection(COLLECTIONS.companies, 1500),
  ]);
  const todayStr = new Date().toISOString().slice(0, 10);
  const published = jobs
    .filter(isJobVisible)
    .sort((a, b) => new Date(b.postedAt || b.firstSeenAt || 0) - new Date(a.postedAt || a.firstSeenAt || 0));
  const newJobsToday = published.filter((j) => String(j.firstSeenAt || '').startsWith(todayStr)).length;
  const counts = new Map();
  for (const job of published) {
    const summary = counts.get(job.companyId) || { activeJobs: 0, payDisclosed: 0, lastSeenAt: null };
    summary.activeJobs++;
    const pay = salaryFields(job, job.description);
    const disclosed = Boolean(pay.salaryText || pay.salaryMin != null || pay.salaryMax != null);
    if (!summary.featuredJob || (disclosed && !summary.payDisclosed)) {
      const { jobId, title, location, lastSeenAt, directApplyUrl } = publicPosting(job);
      summary.featuredJob = { jobId, title, location, lastSeenAt, directApplyUrl, expiresAtMs: jobExpiryMs(job), ...pay };
    }
    if (disclosed) summary.payDisclosed++;
    if (job.lastSeenAt && (!summary.lastSeenAt || job.lastSeenAt > summary.lastSeenAt)) summary.lastSeenAt = job.lastSeenAt;
    counts.set(job.companyId, summary);
  }
  const hiringCompanies = [...companies]
    .filter(c => counts.has(c.companyId || c.id))
    .map(c => ({ ...c, ...employerSites(c), ...counts.get(c.companyId || c.id) }))
    .map((c) => {
      const cid = c.companyId || c.id || '';
      const fallbackName = cid ? cid.replace(/[-_]+/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase()) : '';
      return { ...c, companyId: cid, name: c.name || c.companyName || fallbackName };
    })
    .filter((c) => validEmployer(c.name) && !placeholderDomain(c.domain) && !/hiredoor/i.test(c.domain || c.officialWebsite || ''))
    .sort((a, b) => Number(b.activeJobs || 0) - Number(a.activeJobs || 0))
    .slice(0, 8);

  return {
    stats: {
      totalJobs: jobs.length,
      activeJobs: published.length,
      totalCompanies: companies.length,
      newJobsToday,
    },
    recentJobs: published.slice(0, 6).map(publicPosting),
    hiringCompanies,
    recommendedJobs: published.slice(0, 6).map(publicPosting),
  };
};

export const getSavedJobsForUser = async (uid) => {
  const all = await listCollection(COLLECTIONS.savedJobs, 500);
  return all.filter((s) => s.uid === uid);
};

export const saveJobForUser = async (uid, jobId, jobPayload = {}) => {
  const docId = `${uid}__${jobId}`;
  const doc = cleanUndefined({
    id: docId,
    uid,
    jobId,
    ...jobPayload,
    savedAt: new Date().toISOString(),
  });
  await chunkedBatchWrite([{ collection: COLLECTIONS.savedJobs, id: docId, data: doc }]);
  return doc;
};

export const removeSavedJobForUser = async (uid, jobId) => {
  const docId = `${uid}__${jobId}`;
  await chunkedBatchWrite([{ collection: COLLECTIONS.savedJobs, id: docId, type: 'delete' }]);
};

export const recordScanHistory = async (scanDoc) => {
  await chunkedBatchWrite([{ collection: COLLECTIONS.scanHistory, id: scanDoc.scanId, data: scanDoc }]);
  return scanDoc;
};

export const recordScanError = async (errDoc) => {
  const id = errDoc.id || `err_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const doc = { id, createdAt: new Date().toISOString(), resolved: false, ...errDoc };
  await chunkedBatchWrite([{ collection: COLLECTIONS.scanErrors, id, data: doc }]);
  return doc;
};

export const getRecruitmentSettings = async () => {
  const items = await listCollection(COLLECTIONS.settings, 10);
  const existing = items.find((i) => i.id === 'scanner_config') || memoryStore.recruitment_settings.get('scanner_config');
  return (
    existing || {
      id: 'scanner_config',
      autoScan: process.env.RECRUITMENT_AUTO_SCAN !== 'false',
      cron: process.env.RECRUITMENT_SCAN_CRON || '0 15 * * *',
      timezone: process.env.RECRUITMENT_TIMEZONE || 'Asia/Kolkata',
      maxConcurrency: Number(process.env.SCAN_MAX_CONCURRENCY || 5),
      maxRetries: Number(process.env.SCAN_MAX_RETRIES || 3),
      timeoutMs: Number(process.env.SCAN_TIMEOUT_MS || 30000),
    }
  );
};

export const updateRecruitmentSettings = async (patch) => {
  const current = await getRecruitmentSettings();
  const next = { ...current, ...cleanUndefined(patch), id: 'scanner_config', updatedAt: new Date().toISOString() };
  await chunkedBatchWrite([{ collection: COLLECTIONS.settings, id: 'scanner_config', data: next }]);
  return next;
};

export const getAdminDashboardData = async ({ forceRefresh = false } = {}) => {
  if (forceRefresh) invalidateAllCollectionCaches();
  const [jobs, companies, scans, errors, settings, saved] = await Promise.all([
    listCollection(COLLECTIONS.jobs, 1500, JOB_LIST_FIELDS),
    listCollection(COLLECTIONS.companies, 1500),
    listCollection(COLLECTIONS.scanHistory, 100),
    listCollection(COLLECTIONS.scanErrors, 100),
    getRecruitmentSettings(),
    listCollection(COLLECTIONS.savedJobs, 300),
  ]);
  const todayStr = new Date().toISOString().slice(0, 10);
  const activeCompanies = companies.filter((c) => c.status === 'active').length;
  const activeJobs = jobs.filter(isJobVisible).length;
  const expiredJobs = jobs.filter(j => isHiringExpired(j)).length;
  const newJobsToday = jobs.filter((j) => String(j.firstSeenAt || '').startsWith(todayStr)).length;
  const newCompaniesToday = companies.filter((c) => String(c.firstDiscoveredAt || '').startsWith(todayStr)).length;
  const successfulScans = scans.filter((s) => s.status === 'completed').length;
  const duplicateJobs = scans.reduce((acc, s) => acc + Number(s.duplicates || 0), 0);
  const failedScans = errors.filter((e) => !e.resolved).length;

  const userMap = new Map();
  for (const s of saved) {
    const cur = userMap.get(s.uid) || { uid: s.uid, email: s.uid, role: 'student', status: 'active', savedCount: 0, matchCount: 0 };
    cur.savedCount += 1;
    userMap.set(s.uid, cur);
  }

  const bySource = {};
  const byState = {};
  for (const j of jobs) {
    const src = String(j.source || 'unknown').toLowerCase();
    if (!bySource[src]) {
      bySource[src] = {
        totalDiscovered: 0,
        indianTechJobs: 0,
        verifiedDirectUrls: 0,
        logosResolved: 0,
        hrEmails: 0,
        hrPhones: 0,
        nonTechRejected: 0,
        locationMismatches: 0,
        pendingEnrichment: 0,
        published: 0,
      };
    }
    const row = bySource[src];
    row.totalDiscovered += 1;
    if (j.isTechJob === true && j.indiaEligible === true) row.indianTechJobs += 1;
    if (j.directApplyUrl) row.verifiedDirectUrls += 1;
    if (j.logoUrl) row.logosResolved += 1;
    if (j.hrEmail) row.hrEmails += 1;
    if (j.hrPhone) row.hrPhones += 1;
    if (j.isTechJob === false) row.nonTechRejected += 1;
    if (j.indiaEligible === false) row.locationMismatches += 1;
    if (!j.directApplyUrl || !j.logoUrl) row.pendingEnrichment += 1;
    if (isJobVisible(j)) row.published += 1;
    if (j.indiaEligible && j.isTechJob && j.indiaState) {
      byState[j.indiaState] = (byState[j.indiaState] || 0) + 1;
    }
  }

  return {
    stats: {
      totalCompanies: companies.length,
      activeCompanies,
      totalJobs: jobs.length,
      activeJobs,
      expiredJobs,
      newJobsToday,
      newCompaniesToday,
      successfulScans,
      duplicateJobs,
      failedScans,
      bySource,
      byState,
      firestoreMetrics: getFirestoreMetrics(),
    },
    scans: scans.sort((a, b) => new Date(b.startedAt || 0) - new Date(a.startedAt || 0)).slice(0, 30),
    errors: errors.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)).slice(0, 50),
    users: Array.from(userMap.values()),
    settings,
  };
};

export const updateCompanyCounts = async (companyId) => {
  const jobs = memoryStore.jobs.size > 0 ? Array.from(memoryStore.jobs.values()) : await listCollection(COLLECTIONS.jobs, 1500);
  const companyJobs = jobs.filter((j) => j.companyId === companyId);
  const activeJobs = companyJobs.filter(isJobVisible).length;
  const todayStr = new Date().toISOString().slice(0, 10);
  const newJobsToday = companyJobs.filter((j) => String(j.firstSeenAt || '').startsWith(todayStr)).length;
  const existing = memoryStore.companies.get(companyId);
  const lastScannedMs = existing?.lastScannedAt ? Date.parse(existing.lastScannedAt) : 0;
  const countsUnchanged =
    existing &&
    existing.totalJobs === companyJobs.length &&
    existing.activeJobs === activeJobs &&
    existing.newJobsToday === newJobsToday &&
    Number.isFinite(lastScannedMs) &&
    Date.now() - lastScannedMs < 12 * 60 * 60 * 1000;
  if (countsUnchanged) return;
  await chunkedBatchWrite([
    {
      collection: COLLECTIONS.companies,
      id: companyId,
      data: { totalJobs: companyJobs.length, activeJobs, newJobsToday, lastScannedAt: new Date().toISOString() },
    },
  ]);
};

export const listAllCompaniesRaw = () => listCollection(COLLECTIONS.companies, 1500);
export const listCompaniesByAlphabet = async (alphabet = 'All', limit = 500) => {
  const expected = alphabet === '0-9' ? '#' : String(alphabet || 'All').toUpperCase();
  if (expected === 'ALL') return listAllCompaniesRaw();

  const cached = collectionCache.get(COLLECTIONS.companies);
  if (!cached && canUseFirestore()) {
    const db = getDb();
    try {
      const snap = await withTimeout(
        db.collection(COLLECTIONS.companies).where('alphabet', '==', expected).limit(limit).get(),
        3500
      );
      if (!snap.empty) {
        const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        for (const item of items) {
          const idKey = item.companyId || item.id;
          if (idKey) memoryStore.companies.set(idKey, item);
        }
        return items;
      }
    } catch (err) {
      if (/RESOURCE_EXHAUSTED|Quota exceeded/i.test(err?.message || '')) firestoreMetrics.quotaErrors += 1;
      handleFirestoreFailure(err);
      logger.warn({ err: err.message, expected }, 'Firestore alphabet query fallback to full list');
    }
  }

  const all = await listAllCompaniesRaw();
  return all.filter((c) => String(c.alphabet || computeAlphabet(c.name || '')).toUpperCase() === expected);
};
export const listPublishedJobs = async () => {
  const [jobs] = await Promise.all([listCollection(COLLECTIONS.jobs, 1500), listAllCompaniesRaw()]);
  return jobs.filter(isJobVisible).map(publicPosting);
};
export const listAllJobsRaw = (limit = 15000) => listCollection(COLLECTIONS.jobs, limit);

/**
 * Cursor-paginated full-collection job reader (no artificial 1,500 / 5,000-doc cap).
 */
export const scanAllJobsPaginated = async ({ pageSize = 500, maxDocs = 100000 } = {}) => {
  if (!canUseFirestore()) {
    return Array.from(memoryStore.jobs.values()).slice(0, maxDocs);
  }
  const db = getDb();
  const results = [];
  let lastDoc = null;
  while (results.length < maxDocs) {
    let q = db.collection(COLLECTIONS.jobs).orderBy('__name__').limit(Math.min(pageSize, maxDocs - results.length));
    if (lastDoc) q = q.startAfter(lastDoc);
    const snap = await runWithRetry(() => q.get(), Math.max(10000, DEFAULT_FS_TIMEOUT));
    firestoreMetrics.firestoreQueries += 1;
    firestoreMetrics.docsRead += snap.size;
    if (snap.empty) break;
    for (const d of snap.docs) {
      const data = { id: d.id, ...d.data() };
      results.push(data);
      const idKey = getRecordKey(COLLECTIONS.jobs, data);
      if (idKey) memoryStore.jobs.set(idKey, data);
    }
    if (snap.size < pageSize) break;
    lastDoc = snap.docs[snap.docs.length - 1];
  }
  return results;
};
export const saveDiscoveryCheckpoint = async (key, payload) => {
  const id = `discovery_${key.replace(/[^a-z0-9_-]/gi, '_')}`;
  const doc = { id, ...payload, updatedAt: new Date().toISOString() };
  await chunkedBatchWrite([{ collection: COLLECTIONS.settings, id, data: doc }]);
  return doc;
};
export const getDiscoveryCheckpoint = async (key) => {
  const id = `discovery_${key.replace(/[^a-z0-9_-]/gi, '_')}`;
  const items = await listCollection(COLLECTIONS.settings, 50);
  return items.find((i) => i.id === id) || memoryStore.recruitment_settings.get(id) || null;
};
export const listUnresolvedErrors = async () => {
  const errs = await listCollection(COLLECTIONS.scanErrors, 200);
  return errs.filter((e) => !e.resolved);
};

export const expireStaleJobsInDb = async ({ maxStaleDays, maxUpdates = 400 } = {}) => {
  const now = Date.now();
  const nowIso = new Date(now).toISOString();
  const { isHiringExpired: checkExpired } = await import('./deadline.js');
  const jobs = await listAllJobsRaw();
  const ops = [];
  for (const j of jobs) {
    if (ops.length >= maxUpdates) break;
    if (j.status !== 'published') continue;
    const isExpired = maxStaleDays
      ? (() => {
          const seen = j.lastSeenAt || j.lastVerifiedAt || j.firstSeenAt || j.postedAt;
          const ms = seen ? Date.parse(seen) : NaN;
          return Number.isFinite(ms) && now - ms > maxStaleDays * 86400000;
        })() || checkExpired(j, now)
      : checkExpired(j, now);
    if (!isExpired) continue;
    ops.push({
      collection: COLLECTIONS.jobs,
      id: j.jobId || j.id,
      data: { status: 'expired', expiredReason: 'stale_or_deadline_passed', expiredAt: nowIso },
    });
  }
  if (ops.length > 0) await chunkedBatchWrite(ops);
  return { checked: jobs.length, expired: ops.length };
};

/**
 * Permanently delete ONLY expired/closed jobs that have remained expired
 * for at least `retentionDays` (default 30 days). Active/published jobs and
 * recently expired jobs are never deleted.
 */
export const purgeExpiredJobsAfterRetention = async ({ retentionDays, maxDeletes = 200 } = {}) => {
  const now = Date.now();
  const { shouldDeleteExpiredJob, getExpiredDeleteAfterDays } = await import('./deadline.js');
  const days = Number.isFinite(Number(retentionDays)) && Number(retentionDays) >= 1
    ? Number(retentionDays)
    : getExpiredDeleteAfterDays();
  const jobs = await listAllJobsRaw();
  const ops = [];
  for (const j of jobs) {
    if (ops.length >= maxDeletes) break;
    if (!shouldDeleteExpiredJob(j, now, days)) continue;
    ops.push({
      type: 'delete',
      collection: COLLECTIONS.jobs,
      id: j.jobId || j.id,
    });
  }
  if (ops.length > 0) {
    await chunkedBatchWrite(ops);
    for (const op of ops) memoryStore.jobs.delete(op.id);
  }
  return { checked: jobs.length, deleted: ops.length, retentionDays: days };
};

export const cleanupInterruptedScans = async ({ activeScanIds = new Set(), maxAgeMs = 2 * 3600000 } = {}) => {
  const now = Date.now();
  const nowIso = new Date(now).toISOString();
  const scans = await listCollection(COLLECTIONS.scanHistory, 100);
  const ops = [];
  for (const s of scans) {
    const id = s.scanId || s.id;
    if (!id || s.status !== 'running' || activeScanIds.has(id)) continue;
    const startedMs = s.startedAt ? Date.parse(s.startedAt) : 0;
    if (!startedMs || now - startedMs >= maxAgeMs) {
      ops.push({
        collection: COLLECTIONS.scanHistory,
        id,
        data: { status: 'interrupted', finishedAt: s.finishedAt || nowIso, interruptedReason: 'server_restart_or_sleep' },
      });
    }
  }
  if (ops.length > 0) await chunkedBatchWrite(ops);
  return { cleaned: ops.length };
};
export const markErrorResolved = async (id) => {
  await chunkedBatchWrite([{ collection: COLLECTIONS.scanErrors, id, data: { resolved: true, resolvedAt: new Date().toISOString() } }]);
};

export const getSearchSuggestions = async (q = '') => {
  const term = String(q || '').trim().toLowerCase();
  if (!term) return { titles: [], companies: [], skills: [], locations: [] };
  const [jobs, companies] = await Promise.all([
    listCollection(COLLECTIONS.jobs, 1000),
    listCollection(COLLECTIONS.companies, 1000),
  ]);
  const titles = new Set();
  const compSet = new Set();
  const skills = new Set();
  const locations = new Set();

  for (const c of companies) {
    if (String(c.name || '').toLowerCase().includes(term)) compSet.add(c.name);
    if (compSet.size >= 5) break;
  }
  for (const j of jobs) {
    if (!isJobVisible(j)) continue;
    if (String(j.title || '').toLowerCase().includes(term)) titles.add(j.title);
    if (String(j.location || '').toLowerCase().includes(term)) locations.add(j.location);
    for (const s of j.skills || []) {
      if (String(s).toLowerCase().includes(term)) skills.add(s);
    }
    if (titles.size >= 5 && skills.size >= 5 && locations.size >= 5) break;
  }
  return {
    titles: Array.from(titles).slice(0, 5),
    companies: Array.from(compSet).slice(0, 5),
    skills: Array.from(skills).slice(0, 5),
    locations: Array.from(locations).slice(0, 5),
  };
};

export const getSavedSearchesForUser = async (uid) => {
  const all = await listCollection(COLLECTIONS.savedSearches, 200);
  return all.filter((s) => s.uid === uid);
};

export const saveSearchForUser = async (uid, payload = {}) => {
  const id = `${uid}__${Date.now()}`;
  const doc = cleanUndefined({
    id,
    uid,
    name: String(payload.name || payload.q || 'Job Alert').slice(0, 120),
    filters: payload.filters || {},
    alertEnabled: payload.alertEnabled !== false,
    createdAt: new Date().toISOString(),
  });
  await chunkedBatchWrite([{ collection: COLLECTIONS.savedSearches, id, data: doc }]);
  return doc;
};

export const deleteSavedSearchForUser = async (uid, id) => {
  if (!String(id).startsWith(`${uid}__`)) return;
  await chunkedBatchWrite([{ collection: COLLECTIONS.savedSearches, id, type: 'delete' }]);
};

export const getAdminAnalyticsData = async () => {
  const [jobs, companies, scans] = await Promise.all([
    listCollection(COLLECTIONS.jobs, 1500),
    listCollection(COLLECTIONS.companies, 1500),
    listCollection(COLLECTIONS.scanHistory, 200),
  ]);

  const now = Date.now();
  const dayMs = 24 * 3600 * 1000;
  const jobsLast24h = jobs.filter((j) => now - new Date(j.firstSeenAt || 0).getTime() <= dayMs).length;
  const jobsLast7d = jobs.filter((j) => now - new Date(j.firstSeenAt || 0).getTime() <= 7 * dayMs).length;
  const jobsLast30d = jobs.filter((j) => now - new Date(j.firstSeenAt || 0).getTime() <= 30 * dayMs).length;

  const byCountry = {};
  const byIndustry = {};
  const byAlphabet = {};
  const byAts = {};
  for (const c of companies) {
    const co = c.country || 'Global';
    byCountry[co] = (byCountry[co] || 0) + 1;
    const ind = c.industry || 'Technology';
    byIndustry[ind] = (byIndustry[ind] || 0) + 1;
    const al = c.alphabet || '#';
    byAlphabet[al] = (byAlphabet[al] || 0) + 1;
    const ats = c.atsProvider || 'custom';
    byAts[ats] = (byAts[ats] || 0) + 1;
  }

  const skillCounts = {};
  let fresherCount = 0;
  let internshipCount = 0;
  for (const j of jobs) {
    if (!isJobVisible(j)) continue;
    if (j.experienceLevel === 'fresher') fresherCount += 1;
    if (j.employmentType === 'internship' || j.experienceLevel === 'internship') internshipCount += 1;
    for (const s of j.skills || []) {
      skillCounts[s] = (skillCounts[s] || 0) + 1;
    }
  }

  const trendingSkills = Object.entries(skillCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([skill, count]) => ({ skill, count }));

  const topHiringCompanies = [...companies]
    .sort((a, b) => Number(b.activeJobs || 0) - Number(a.activeJobs || 0))
    .slice(0, 10)
    .map((c) => ({ companyId: c.companyId, name: c.name, activeJobs: c.activeJobs || 0, atsProvider: c.atsProvider }));

  const totalApiCalls = scans.reduce((acc, s) => acc + Number(s.apiCalls || 0), 0);
  const duplicatesSkipped = scans.reduce((acc, s) => acc + Number(s.duplicates || 0), 0);
  const estWrites = jobs.length + companies.length + scans.length;
  const estReads = scans.length * 20;

  return {
    growth: { jobsLast24h, jobsLast7d, jobsLast30d, totalCompanies: companies.length, totalJobs: jobs.length },
    fresherAndInternship: { fresherCount, internshipCount },
    byCountry,
    byIndustry,
    byAlphabet,
    byAts,
    trendingSkills,
    topHiringCompanies,
    duplicatesSkipped,
    totalApiCalls,
    firestoreEstimate: {
      estimatedReads: estReads,
      estimatedWrites: estWrites,
      estimatedCostUsd: Number(((estReads / 100000) * 0.06 + (estWrites / 100000) * 0.18).toFixed(4)),
    },
  };
};

export const exportJobsReport = async (format = 'json', params = {}) => {
  const { items } = await queryJobs({ ...params, limit: 1500, includeAllStatuses: true });
  if (format === 'csv') {
    const headers = ['jobId', 'companyName', 'title', 'location', 'workMode', 'employmentType', 'experienceLevel', 'status', 'postedAt', 'lastSeenAt', 'salaryMin', 'salaryMax', 'currency', 'salaryPeriod', 'salaryText', 'source', 'applyUrl'];
    const esc = (v) => `"${String(v ?? '').replace(/^(?=[=+@-])/, "'").replace(/"/g, '""')}"`;
    const rows = items.map((j) => headers.map((h) => esc(j[h])).join(','));
    return { mime: 'text/csv', filename: 'recruitment_jobs.csv', body: [headers.join(','), ...rows].join('\n') };
  }
  return { mime: 'application/json', filename: 'recruitment_jobs.json', body: JSON.stringify(items, null, 2) };
};

export const updateCompanyAdmin = async (companyId, patch = {}) => {
  const existing = memoryStore.companies.get(companyId) || {};
  const next = cleanUndefined({
    ...existing,
    ...patch,
    companyId,
    alphabet: patch.name ? computeAlphabet(patch.name) : existing.alphabet || computeAlphabet(companyId),
    verificationStatus:
      patch.verified === true ? 'verified' : patch.verified === false ? 'pending' : existing.verificationStatus || 'pending',
    updatedAt: new Date().toISOString(),
  });
  await chunkedBatchWrite([{ collection: COLLECTIONS.companies, id: companyId, data: next }]);
  return next;
};

const isSyntheticTestUser = (u) => {
  const email = String(u.email || '').toLowerCase();
  const name = String(u.displayName || '').toLowerCase();
  return /@skillverse\.edu$/i.test(email) || /^(dev_|rtdb_test_|checker_|test_|demo_)/i.test(email) || /^(dev_|rtdb_test_|checker_)/i.test(name);
};

const fetchAllFirebaseAuthUsers = async (maxUsers = 1000) => {
  const collected = [];
  let pageToken;
  while (collected.length < maxUsers) {
    const batchSize = Math.min(1000, maxUsers - collected.length);
    const res = await withTimeout(admin.auth().listUsers(batchSize, pageToken), DEFAULT_FS_TIMEOUT);
    if (Array.isArray(res?.users)) collected.push(...res.users);
    if (!res?.pageToken) break;
    pageToken = res.pageToken;
  }
  return collected;
};

const USERS_CACHE_TTL_MS = 15 * 1000;
let adminUsersCache = { ts: 0, items: null };
let adminUsersInFlight = null;

const invalidateAdminUsersCache = () => {
  adminUsersCache = { ts: 0, items: null };
};

export const listUsersForAdmin = async ({ forceRefresh = false } = {}) => {
  if (!forceRefresh && adminUsersCache.items && Date.now() - adminUsersCache.ts < USERS_CACHE_TTL_MS) {
    return adminUsersCache.items;
  }
  if (!forceRefresh && adminUsersInFlight) return adminUsersInFlight;

  const work = (async () => {
    // Read saved_jobs in parallel with a tight cap so slow/quota-limited Firestore never blocks Auth users
    const savedPromise = withTimeout(listCollection(COLLECTIONS.savedJobs, 500), 2000).catch(() =>
      Array.from(memoryStore.saved_jobs.values())
    );
    const authPromise = isFirebaseInitialized
      ? fetchAllFirebaseAuthUsers(1000)
          .then((users) => ({ users }))
          .catch((err) => {
            logger.warn({ err: err?.message || err }, 'Firebase Auth listUsers failed in listUsersForAdmin');
            return null;
          })
      : Promise.resolve(null);

    const [saved, listRes] = await Promise.all([savedPromise, authPromise]);
    const counts = new Map();
    for (const s of saved || []) {
      counts.set(s.uid, (counts.get(s.uid) || 0) + 1);
    }

    let result;
    if (listRes?.users) {
      result = listRes.users
        .filter((u) => !isSyntheticTestUser(u))
        .map((u) => ({
          uid: u.uid,
          email: u.email || '',
          displayName: u.displayName || '',
          role: u.customClaims?.admin ? 'admin' : u.customClaims?.role || 'student',
          status: u.disabled ? 'disabled' : 'active',
          savedCount: counts.get(u.uid) || 0,
          lastSignInTime: u.metadata?.lastSignInTime || null,
          lastRefreshTime: u.metadata?.lastRefreshTime || null,
          creationTime: u.metadata?.creationTime || null,
          photoURL: u.photoURL || '',
        }))
        .sort((a, b) => new Date(b.lastSignInTime || 0) - new Date(a.lastSignInTime || 0));
      adminUsersCache = { ts: Date.now(), items: result };
    } else {
      result = Array.from(counts.entries()).map(([uid, savedCount]) => ({
        uid,
        email: uid,
        displayName: uid,
        role: 'student',
        status: 'active',
        savedCount,
        lastSignInTime: null,
      }));
    }
    return result;
  })();

  adminUsersInFlight = work;
  try {
    return await work;
  } finally {
    if (adminUsersInFlight === work) adminUsersInFlight = null;
  }
};

export const updateUserAccountAdmin = async (uid, { disabled, role } = {}) => {
  invalidateAdminUsersCache();
  if (!isFirebaseInitialized) {
    return { uid, status: disabled ? 'disabled' : 'active', role: role || 'student', admin: role === 'admin' };
  }
  if (typeof disabled === 'boolean') {
    await admin.auth().updateUser(uid, { disabled });
  }
  if (role) {
    await admin.auth().setCustomUserClaims(uid, { role, admin: role === 'admin' });
  }
  try {
    const patch = { updatedAt: new Date().toISOString() };
    if (typeof disabled === 'boolean') patch.isActive = !disabled;
    if (role) {
      patch.role = role;
      patch.admin = role === 'admin';
    }
    await withTimeout(admin.firestore().collection('users').doc(uid).set(patch, { merge: true }), 2500);
  } catch {
    // Custom claims remain authoritative if Firestore write times out
  }
  return { uid, status: disabled ? 'disabled' : 'active', role: role || 'student', admin: role === 'admin' };
};

export const getPricingConfig = async () => {
  const existing = await getDoc(COLLECTIONS.settings, 'pricing_config');
  return {
    originalPrice: Number(existing?.originalPrice ?? 299),
    sellingPrice: Number(existing?.sellingPrice ?? 59),
    updatedAt: existing?.updatedAt || null,
  };
};

export const savePricingConfig = async ({ originalPrice, sellingPrice }) => {
  const payload = {
    originalPrice: Math.max(0, Number(originalPrice) || 0),
    sellingPrice: Math.max(0, Number(sellingPrice) || 0),
    updatedAt: new Date().toISOString(),
  };
  await chunkedBatchWrite([{ collection: COLLECTIONS.settings, id: 'pricing_config', data: payload }]);
  return payload;
};

export const listCoupons = async () => {
  const items = await listCollection(COLLECTIONS.coupons, 100);
  return items.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
};

export const upsertCoupon = async ({ code, discountPercent, expiresAt = null }) => {
  const cleanCode = String(code || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  if (!cleanCode) throw new Error('Coupon code is required');
  const pct = Math.min(100, Math.max(1, Number(discountPercent) || 10));
  const doc = {
    code: cleanCode,
    discountPercent: pct,
    expiresAt: expiresAt || null,
    active: true,
    createdAt: new Date().toISOString(),
  };
  await chunkedBatchWrite([{ collection: COLLECTIONS.coupons, id: cleanCode, data: doc }]);
  return doc;
};

export const deleteCouponByCode = async (code) => {
  const cleanCode = String(code || '').trim().toUpperCase();
  memoryStore[COLLECTIONS.coupons].delete(cleanCode);
  const db = getDb();
  if (db) {
    try {
      await withTimeout(db.collection(COLLECTIONS.coupons).doc(cleanCode).delete(), 2500);
    } catch {
      // ignore offline timeout
    }
  }
  return { removed: true, code: cleanCode };
};

const maskSecret = (val, prefixLen = 4, suffixLen = 4) => {
  const str = String(val || '').trim();
  if (!str) return '';
  if (str.length <= prefixLen + suffixLen) return '••••';
  return `${str.slice(0, prefixLen)}...${str.slice(-suffixLen)}`;
};

const maskEmail = (email) => {
  const str = String(email || '').trim();
  const at = str.indexOf('@');
  if (at <= 1) return str ? '•••@•••' : '';
  return `${str.slice(0, 2)}••••${str.slice(at)}`;
};

export const getRawScraperCredentials = async () => {
  const saved = await getDoc(COLLECTIONS.settings, 'scraper_config');
  return {
    scraperEmail: saved?.scraperEmail || process.env.SCRAPER_EMAIL || process.env.HIREDOOR_EMAIL || '',
    scraperPassword: saved?.scraperPassword || process.env.SCRAPER_PASSWORD || process.env.HIREDOOR_PASSWORD || '',
    groqApiKey: saved?.groqApiKey || process.env.GROQ_API_KEY || '',
  };
};

export const getScraperSettingsMasked = async () => {
  const saved = await getDoc(COLLECTIONS.settings, 'scraper_config');
  const dbEmail = saved?.scraperEmail || '';
  const dbGroq = saved?.groqApiKey || '';
  const envEmail = process.env.SCRAPER_EMAIL || '';
  const envGroq = process.env.GROQ_API_KEY || '';

  const activeEmail = dbEmail || envEmail;
  const activeGroq = dbGroq || envGroq;

  return {
    scraperSource: dbEmail ? 'db' : envEmail ? 'env' : 'none',
    hasScraperAccount: Boolean(activeEmail),
    maskedScraperEmail: maskEmail(activeEmail),
    groqSource: dbGroq ? 'db' : envGroq ? 'env' : 'none',
    hasGroqKey: Boolean(activeGroq),
    maskedGroqKey: maskSecret(activeGroq, 4, 4),
    updatedAt: saved?.updatedAt || null,
  };
};

export const saveScraperSettings = async ({ scraperEmail, scraperPassword, groqApiKey } = {}) => {
  const existing = (await getDoc(COLLECTIONS.settings, 'scraper_config')) || {};
  const next = {
    ...existing,
    updatedAt: new Date().toISOString(),
  };
  if (typeof scraperEmail === 'string' && scraperEmail.trim()) {
    next.scraperEmail = scraperEmail.trim();
  }
  if (typeof scraperPassword === 'string' && scraperPassword.trim()) {
    next.scraperPassword = scraperPassword.trim();
  }
  if (typeof groqApiKey === 'string' && groqApiKey.trim()) {
    next.groqApiKey = groqApiKey.trim();
  }
  await chunkedBatchWrite([{ collection: COLLECTIONS.settings, id: 'scraper_config', data: next }]);
  return getScraperSettingsMasked();
};
