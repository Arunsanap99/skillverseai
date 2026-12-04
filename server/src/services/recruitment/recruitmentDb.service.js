import admin from 'firebase-admin';
import { isFirebaseInitialized } from '../../config/firebase.js';
import { logger } from '../../config/logger.js';
import {
  computeAlphabet,
  makeCompanyId,
  makeJobFingerprint,
  makeJobId,
  normalizeDomain,
  sanitizeJobHtml,
} from './security.js';
import { enrichExtractedJob } from './jobExtractor.service.js';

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

const getDb = () => (isFirebaseInitialized ? admin.firestore() : null);

const withTimeout = (promise, ms = 2500) =>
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

export const chunkedBatchWrite = async (operations = []) => {
  if (!operations.length) return;
  const db = getDb();
  for (const op of operations) {
    const colMap = memoryStore[op.collection];
    if (colMap) {
      if (op.type === 'delete') colMap.delete(op.id);
      else colMap.set(op.id, cleanUndefined(op.data));
    }
  }
  if (!db) return;

  for (let i = 0; i < operations.length; i += 450) {
    const chunk = operations.slice(i, i + 450);
    const batch = db.batch();
    for (const op of chunk) {
      const ref = db.collection(op.collection).doc(op.id);
      if (op.type === 'delete') batch.delete(ref);
      else batch.set(ref, cleanUndefined(op.data), { merge: op.merge !== false });
    }
    try {
      await withTimeout(batch.commit(), 2500);
    } catch (err) {
      logger.warn({ err: err.message }, 'Firestore batch write failed; in-memory state preserved');
    }
  }
};

const listCollection = async (collectionName, limit = 500) => {
  const mem = Array.from(memoryStore[collectionName]?.values() || []);
  const db = getDb();
  if (!db) return mem;
  try {
    const snap = await withTimeout(db.collection(collectionName).limit(limit).get(), 2500);
    if (snap.empty) return mem;
    const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    for (const item of items) {
      const idKey = item.companyId || item.jobId || item.scanId || item.id;
      if (idKey && memoryStore[collectionName]) {
        memoryStore[collectionName].set(idKey, item);
      }
    }
    return items;
  } catch (err) {
    logger.warn({ err: err.message, collectionName }, 'Firestore read fallback to memory');
    return mem;
  }
};

const getDoc = async (collectionName, id) => {
  const mem = memoryStore[collectionName]?.get(id) || null;
  const db = getDb();
  if (!db) return mem;
  try {
    const snap = await withTimeout(db.collection(collectionName).doc(id).get(), 2500);
    if (!snap.exists) return mem;
    const data = { id: snap.id, ...snap.data() };
    memoryStore[collectionName]?.set(id, data);
    return data;
  } catch (err) {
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
    companyType: input.companyType ?? existing?.companyType ?? 'enterprise',
    country: input.country ?? existing?.country ?? 'Global',
    careerUrl: input.careerUrl ?? existing?.careerUrl ?? '',
    atsProvider: input.atsProvider ?? existing?.atsProvider ?? 'custom',
    atsIdentifier: input.atsIdentifier ?? existing?.atsIdentifier ?? '',
    careerBoards: Array.from(boardMap.values()),
    totalJobs: input.totalJobs ?? existing?.totalJobs ?? 0,
    activeJobs: input.activeJobs ?? existing?.activeJobs ?? 0,
    newJobsToday: input.newJobsToday ?? existing?.newJobsToday ?? 0,
    firstDiscoveredAt: existing?.firstDiscoveredAt || now,
    lastScannedAt: input.lastScannedAt ?? existing?.lastScannedAt ?? null,
    verified: verifiedFlag,
    verificationStatus,
    status: input.status ?? existing?.status ?? 'active',
  });

  await chunkedBatchWrite([{ collection: COLLECTIONS.companies, id: companyId, data: doc }]);
  return doc;
};

export const upsertJobWithDeduplication = async (rawJobInput) => {
  const rawJob = enrichExtractedJob(rawJobInput);
  const now = new Date().toISOString();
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
    salaryMin: rawJob.salaryMin ?? existing?.salaryMin,
    salaryMax: rawJob.salaryMax ?? existing?.salaryMax,
    currency: rawJob.currency ?? existing?.currency,
    requirements: Array.isArray(rawJob.requirements) ? rawJob.requirements : existing?.requirements || [],
    applyUrl: rawJob.applyUrl || existing?.applyUrl || '',
    source: rawJob.source || existing?.source || 'ats',
    sourceJobId,
    postedAt: rawJob.postedAt || existing?.postedAt || now,
    firstSeenAt: existing?.firstSeenAt || now,
    lastSeenAt: now,
    lastVerifiedAt: now,
    applicationDeadline: rawJob.applicationDeadline ?? existing?.applicationDeadline,
    programTags: rawJob.programTags || existing?.programTags || {},
    qualityFlags: rawJob.qualityFlags || [],
    status: rawJob.status || existing?.status || 'published',
    fingerprint,
  });

  if (existing) {
    const changed =
      existing.title !== nextDoc.title ||
      existing.location !== nextDoc.location ||
      existing.description !== nextDoc.description ||
      existing.applyUrl !== nextDoc.applyUrl;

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
    return { action: 'updated', job: nextDoc };
  }

  await chunkedBatchWrite([{ collection: COLLECTIONS.jobs, id: nextDoc.jobId, data: nextDoc }]);
  return { action: 'inserted', job: nextDoc };
};

export const upsertJobsBatch = async (rawJobs = []) => {
  if (!Array.isArray(rawJobs) || rawJobs.length === 0) {
    return { inserted: 0, updated: 0, duplicates: 0, jobIds: [], insertedTitles: [] };
  }
  const now = new Date().toISOString();
  const nowMs = Date.now();
  const fpMap = new Map();
  for (const job of memoryStore.jobs.values()) {
    if (job.fingerprint) fpMap.set(job.fingerprint, job);
  }

  const ops = [];
  const jobIds = [];
  const insertedTitles = [];
  let inserted = 0;
  let updated = 0;
  let duplicates = 0;

  for (const rawJobInput of rawJobs) {
    const rawJob = enrichExtractedJob(rawJobInput);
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

    const existing = memoryStore.jobs.get(jobId) || fpMap.get(fingerprint);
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
      salaryMin: rawJob.salaryMin ?? existing?.salaryMin,
      salaryMax: rawJob.salaryMax ?? existing?.salaryMax,
      currency: rawJob.currency ?? existing?.currency,
      requirements: Array.isArray(rawJob.requirements) ? rawJob.requirements : existing?.requirements || [],
      applyUrl: rawJob.applyUrl || existing?.applyUrl || '',
      source: rawJob.source || existing?.source || 'ats',
      sourceJobId,
      postedAt: rawJob.postedAt || existing?.postedAt || now,
      firstSeenAt: existing?.firstSeenAt || now,
      lastSeenAt: now,
      lastVerifiedAt: now,
      applicationDeadline: rawJob.applicationDeadline ?? existing?.applicationDeadline,
      programTags: rawJob.programTags || existing?.programTags || {},
      qualityFlags: rawJob.qualityFlags || [],
      status: rawJob.status || existing?.status || 'published',
      fingerprint,
    });

    jobIds.push(nextDoc.jobId);
    if (existing) {
      const changed =
        existing.title !== nextDoc.title ||
        existing.location !== nextDoc.location ||
        existing.description !== nextDoc.description ||
        existing.applyUrl !== nextDoc.applyUrl;

      if (!changed) {
        duplicates += 1;
        const lastVerifiedMs = existing.lastVerifiedAt ? new Date(existing.lastVerifiedAt).getTime() : 0;
        if (!lastVerifiedMs || nowMs - lastVerifiedMs > 12 * 3600000) {
          ops.push({ collection: COLLECTIONS.jobs, id: nextDoc.jobId, data: { lastSeenAt: now, lastVerifiedAt: now } });
        }
        memoryStore.jobs.set(nextDoc.jobId, { ...existing, lastSeenAt: now, lastVerifiedAt: now });
      } else {
        updated += 1;
        const versionId = `${nextDoc.jobId}_${nowMs}_${updated}`;
        ops.push(
          { collection: COLLECTIONS.jobVersions, id: versionId, data: { versionId, jobId: nextDoc.jobId, snapshot: existing, archivedAt: now } },
          { collection: COLLECTIONS.jobs, id: nextDoc.jobId, data: nextDoc }
        );
        memoryStore.jobs.set(nextDoc.jobId, nextDoc);
      }
    } else {
      inserted += 1;
      insertedTitles.push(nextDoc.title);
      ops.push({ collection: COLLECTIONS.jobs, id: nextDoc.jobId, data: nextDoc });
      memoryStore.jobs.set(nextDoc.jobId, nextDoc);
      fpMap.set(fingerprint, nextDoc);
    }
  }

  if (ops.length > 0) {
    await chunkedBatchWrite(ops);
  }
  return { inserted, updated, duplicates, jobIds, insertedTitles };
};

export const queryJobs = async (params = {}) => {
  const all = await listCollection(COLLECTIONS.jobs, 2000);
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
    if (!includeAllStatuses && j.status !== 'published') return false;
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

  if (sort === 'salary_desc') {
    filtered.sort((a, b) => Number(b.salaryMax || b.salaryMin || 0) - Number(a.salaryMax || a.salaryMin || 0));
  } else if (sort === 'title_asc') {
    filtered.sort((a, b) => String(a.title || '').localeCompare(String(b.title || '')));
  } else {
    filtered.sort((a, b) => {
      if (prioritizeFresher === true || prioritizeFresher === 'true') {
        const diff = Number(isFresherBoost(b)) - Number(isFresherBoost(a));
        if (diff !== 0) return diff;
      }
      return new Date(b.postedAt || b.firstSeenAt || 0) - new Date(a.postedAt || a.firstSeenAt || 0);
    });
  }

  const limitNum = Math.min(60, Math.max(1, Number(limit) || 18));
  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / limitNum));

  let startIdx = (Math.max(1, Number(page) || 1) - 1) * limitNum;
  if (cursor) {
    const idx = filtered.findIndex((j) => (j.jobId || j.id) === cursor);
    if (idx >= 0) startIdx = idx + 1;
  }
  const items = filtered.slice(startIdx, startIdx + limitNum);
  const nextCursor = items.length === limitNum && startIdx + limitNum < total ? items[items.length - 1].jobId : null;

  return { items, total, page: Math.floor(startIdx / limitNum) + 1, limit: limitNum, totalPages, nextCursor };
};

export const queryCompanies = async (params = {}) => {
  const all = await listCollection(COLLECTIONS.companies, 1500);
  const { alphabet = '', q = '', country = '', atsProvider = '', page = 1, limit = 24 } = params;
  const qL = String(q).trim().toLowerCase();
  const coL = String(country).trim().toLowerCase();

  const filtered = all
    .filter((c) => {
      if (alphabet && alphabet !== 'All' && c.alphabet !== alphabet) return false;
      if (qL && !`${c.name} ${c.domain} ${c.industry}`.toLowerCase().includes(qL)) return false;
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
  const allJobs = await listCollection(COLLECTIONS.jobs, 1500);
  const job = allJobs.find((j) => (j.jobId || j.id) === jobId) || null;
  if (!job) return { job: null, company: null };
  const allCompanies = await listCollection(COLLECTIONS.companies, 1500);
  const company = allCompanies.find((c) => (c.companyId || c.id) === job.companyId) || null;
  return { job, company };
};

export const getCompanyAndJobs = async (companyId) => {
  const allCompanies = await listCollection(COLLECTIONS.companies, 1500);
  const company = allCompanies.find((c) => (c.companyId || c.id) === companyId) || null;
  const allJobs = await listCollection(COLLECTIONS.jobs, 1500);
  const jobs = allJobs.filter((j) => j.companyId === companyId && j.status === 'published');
  return { company, jobs };
};

export const getOverviewData = async () => {
  const [jobs, companies] = await Promise.all([
    listCollection(COLLECTIONS.jobs, 1500),
    listCollection(COLLECTIONS.companies, 1500),
  ]);
  const todayStr = new Date().toISOString().slice(0, 10);
  const published = jobs
    .filter((j) => j.status === 'published')
    .sort((a, b) => new Date(b.postedAt || b.firstSeenAt || 0) - new Date(a.postedAt || a.firstSeenAt || 0));
  const newJobsToday = published.filter((j) => String(j.firstSeenAt || '').startsWith(todayStr)).length;
  const hiringCompanies = [...companies]
    .sort((a, b) => Number(b.activeJobs || 0) - Number(a.activeJobs || 0))
    .slice(0, 8);

  return {
    stats: {
      totalJobs: jobs.length,
      activeJobs: published.length,
      totalCompanies: companies.length,
      newJobsToday,
    },
    recentJobs: published.slice(0, 6),
    hiringCompanies,
    recommendedJobs: published.slice(0, 6),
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
      autoScan: process.env.RECRUITMENT_AUTO_SCAN === 'true',
      cron: process.env.RECRUITMENT_SCAN_CRON || '0 3 * * *',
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

export const getAdminDashboardData = async () => {
  const [jobs, companies, scans, errors, settings, saved] = await Promise.all([
    listCollection(COLLECTIONS.jobs, 1500),
    listCollection(COLLECTIONS.companies, 1500),
    listCollection(COLLECTIONS.scanHistory, 100),
    listCollection(COLLECTIONS.scanErrors, 100),
    getRecruitmentSettings(),
    listCollection(COLLECTIONS.savedJobs, 300),
  ]);
  const todayStr = new Date().toISOString().slice(0, 10);
  const activeCompanies = companies.filter((c) => c.status === 'active').length;
  const activeJobs = jobs.filter((j) => j.status === 'published').length;
  const expiredJobs = jobs.filter((j) => j.status === 'expired' || j.status === 'closed').length;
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
  const activeJobs = companyJobs.filter((j) => j.status === 'published').length;
  const todayStr = new Date().toISOString().slice(0, 10);
  const newJobsToday = companyJobs.filter((j) => String(j.firstSeenAt || '').startsWith(todayStr)).length;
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

  const db = getDb();
  if (db) {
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
      logger.warn({ err: err.message, expected }, 'Firestore alphabet query fallback to full list');
    }
  }

  const all = await listAllCompaniesRaw();
  return all.filter((c) => String(c.alphabet || computeAlphabet(c.name || '')).toUpperCase() === expected);
};
export const listAllJobsRaw = () => listCollection(COLLECTIONS.jobs, 1500);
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
    if (j.status !== 'published') continue;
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
    listCollection(COLLECTIONS.jobs, 2000),
    listCollection(COLLECTIONS.companies, 2000),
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
    if (j.status !== 'published') continue;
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
  const { items } = await queryJobs({ ...params, limit: 1000, includeAllStatuses: true });
  if (format === 'csv') {
    const headers = ['jobId', 'companyName', 'title', 'location', 'workMode', 'employmentType', 'experienceLevel', 'status', 'postedAt', 'applyUrl'];
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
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

export const listUsersForAdmin = async () => {
  const saved = await listCollection(COLLECTIONS.savedJobs, 500);
  const counts = new Map();
  for (const s of saved) {
    counts.set(s.uid, (counts.get(s.uid) || 0) + 1);
  }

  if (isFirebaseInitialized) {
    try {
      const listRes = await withTimeout(admin.auth().listUsers(50), 2500);
      return listRes.users.map((u) => ({
        uid: u.uid,
        email: u.email || '',
        displayName: u.displayName || '',
        role: u.customClaims?.admin ? 'admin' : u.customClaims?.role || 'student',
        status: u.disabled ? 'disabled' : 'active',
        savedCount: counts.get(u.uid) || 0,
        lastSignInTime: u.metadata?.lastSignInTime || null,
        creationTime: u.metadata?.creationTime || null,
        photoURL: u.photoURL || '',
      }));
    } catch {
      // Fall back to saved_jobs derived activity list when Auth Admin unreachable
    }
  }
  return Array.from(counts.entries()).map(([uid, savedCount]) => ({
    uid,
    email: uid,
    displayName: uid,
    role: 'student',
    status: 'active',
    savedCount,
    lastSignInTime: null,
  }));
};

export const updateUserAccountAdmin = async (uid, { disabled, role } = {}) => {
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

export const getScraperSettingsMasked = async () => {
  const saved = await getDoc(COLLECTIONS.settings, 'scraper_config');
  const dbEmail = saved?.scraperEmail || '';
  const dbGroq = saved?.groqApiKey || '';
  const envEmail = process.env.HIREDOOR_EMAIL || process.env.SCRAPER_EMAIL || '';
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
