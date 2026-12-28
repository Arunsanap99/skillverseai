import fs from 'fs';
import path from 'path';
import admin from 'firebase-admin';
import '../src/config/env.js';
import { isFirebaseInitialized } from '../src/config/firebase.js';
import {
  extractEmployerDomainFromUrl,
  normalizeEmployerDomain,
  resolveCompanyBranding,
  sanitizeCompanyLogoUrl,
} from '../src/services/recruitment/branding.service.js';
import {
  buildVerifiedVacancyIndex,
  classifyVacancyShadow,
  getConfirmedAtsBoards,
  matchLeadToVerifiedVacancy,
  normalizeCompanyKey,
  resolveNormalizedApplicationUrls,
} from '../src/services/recruitment/directApply.service.js';
import { seedConfirmedAtsBoards } from '../src/services/recruitment/curatedEmployers.js';

const args = process.argv.slice(2);
const APPLY = args.includes('--apply');
const SEED_BOARDS = args.includes('--seed-boards');
const SKIP_LOGO_FETCH = args.includes('--skip-logo-fetch');
const reportArg = args.find((a) => a.startsWith('--report='));
const REPORT_PATH = reportArg ? reportArg.slice('--report='.length) : path.resolve('scratch/catalog_audit_report.json');

const PAGE_SIZE = 500;
const BATCH_SIZE = 400;
const CONCURRENCY = 8;

async function readAllDocs(db, collectionName) {
  const docs = [];
  let lastDoc = null;
  while (true) {
    let q = db.collection(collectionName).orderBy(admin.firestore.FieldPath.documentId()).limit(PAGE_SIZE);
    if (lastDoc) q = q.startAfter(lastDoc);
    const snap = await q.get();
    if (snap.empty) break;
    for (const d of snap.docs) {
      docs.push({ id: d.id, ...d.data() });
    }
    lastDoc = snap.docs[snap.docs.length - 1];
    if (snap.size < PAGE_SIZE) break;
  }
  return docs;
}

async function flushBatches(db, collectionName, updates) {
  if (!APPLY || updates.length === 0) return;
  for (let i = 0; i < updates.length; i += BATCH_SIZE) {
    const chunk = updates.slice(i, i + BATCH_SIZE);
    const batch = db.batch();
    for (const u of chunk) {
      batch.set(db.collection(collectionName).doc(u.id), u.data, { merge: true });
    }
    await batch.commit();
    await db.collection('recruitment_settings').doc('catalog_backfill_checkpoint').set(
      {
        collection: collectionName,
        processed: Math.min(i + BATCH_SIZE, updates.length),
        total: updates.length,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
  }
}

async function runPool(items, concurrency, fn) {
  const queue = [...items];
  const workers = Array.from({ length: Math.min(concurrency, queue.length || 1) }, async () => {
    while (queue.length > 0) {
      const next = queue.shift();
      if (next !== undefined) await fn(next);
    }
  });
  await Promise.all(workers);
}

async function main() {
  if (!isFirebaseInitialized) {
    console.error('Firebase Admin SDK is not initialized. Check server/.env credentials.');
    process.exit(1);
  }
  const db = admin.firestore();
  const t0 = Date.now();
  console.log(`[catalog-audit] mode=${APPLY ? 'APPLY' : 'DRY_RUN'} seedBoards=${SEED_BOARDS} skipLogoFetch=${SKIP_LOGO_FETCH}`);

  const companies = await readAllDocs(db, 'companies');
  const jobs = await readAllDocs(db, 'jobs');
  console.log(`[catalog-audit] Loaded ALL docs without cap: ${companies.length} companies, ${jobs.length} jobs.`);

  let seededBoardsResult = null;
  if (SEED_BOARDS && APPLY) {
    seededBoardsResult = await seedConfirmedAtsBoards({ existingCompanies: companies });
    console.log('[catalog-audit] Seeded confirmed ATS boards:', seededBoardsResult);
  } else {
    seededBoardsResult = { availableBoards: getConfirmedAtsBoards().length, mode: APPLY ? 'skipped' : 'dry_run' };
  }

  // Group jobs by companyId to assist domain extraction from verified ATS URLs
  const sampleUrlByCompany = new Map();
  for (const j of jobs) {
    const cid = j.companyId;
    if (!cid || sampleUrlByCompany.has(cid)) continue;
    const candidate = j.directApplyUrl || j.originalSourceUrl || j.applyUrl || '';
    if (extractEmployerDomainFromUrl(candidate)) sampleUrlByCompany.set(cid, candidate);
  }

  const companyMap = new Map(companies.map((c) => [c.companyId || c.id, c]));
  const compStats = {
    total: companies.length,
    incorrectLogosRemoved: 0,
    authenticLogosResolved: 0,
    domainsBackfilled: 0,
    fallbackInitials: 0,
    sampleRemovedLogos: [],
  };
  const companyUpdates = [];

  await runPool(companies, CONCURRENCY, async (c) => {
    const cid = c.companyId || c.id;
    const rawLogo = String(c.logoUrl || '').trim();
    const cleanLogo = sanitizeCompanyLogoUrl(rawLogo);
    const hadBadLogo = Boolean(rawLogo && !cleanLogo);
    if (hadBadLogo) {
      compStats.incorrectLogosRemoved += 1;
      if (compStats.sampleRemovedLogos.length < 15) {
        compStats.sampleRemovedLogos.push({ company: c.name, badLogoUrl: rawLogo.slice(0, 140) });
      }
    }

    const inferredDomain =
      normalizeEmployerDomain(c.officialDomain || c.domain || '') ||
      normalizeEmployerDomain(c.officialWebsite || '') ||
      extractEmployerDomainFromUrl(c.careersUrl || c.careerUrl || '') ||
      extractEmployerDomainFromUrl(sampleUrlByCompany.get(cid) || '');

    const domainAdded = Boolean(inferredDomain && !(c.officialDomain || c.domain));
    if (domainAdded) compStats.domainsBackfilled += 1;

    let brand = {
      domain: inferredDomain,
      logoUrl: cleanLogo,
      primaryColor: c.primaryColor || '',
      secondaryColor: c.secondaryColor || '',
      brandingSource: cleanLogo ? c.brandingSource || 'existing_verified' : 'deterministic-fallback',
      logoStatus: cleanLogo ? 'resolved' : 'unavailable',
      logoCheckedAt: c.logoCheckedAt || new Date().toISOString(),
    };

    if (!cleanLogo && inferredDomain && !SKIP_LOGO_FETCH) {
      brand = await resolveCompanyBranding({
        name: c.name,
        domain: inferredDomain,
        officialWebsite: c.officialWebsite || '',
        careersUrl: c.careersUrl || c.careerUrl || '',
        applyUrl: sampleUrlByCompany.get(cid) || '',
        existing: { ...c, logoUrl: cleanLogo },
        forceRefresh: hadBadLogo,
      });
    }

    if (brand.logoUrl) compStats.authenticLogosResolved += 1;
    else compStats.fallbackInitials += 1;

    const patch = {};
    if (hadBadLogo || brand.logoUrl !== rawLogo) patch.logoUrl = brand.logoUrl || '';
    if (brand.domain && !c.officialDomain) patch.officialDomain = brand.domain;
    if (brand.domain && !c.domain) patch.domain = brand.domain;
    if (brand.domain && !c.officialWebsite) patch.officialWebsite = `https://${brand.domain}`;
    if (brand.primaryColor && brand.primaryColor !== c.primaryColor) patch.primaryColor = brand.primaryColor;
    if (brand.secondaryColor && brand.secondaryColor !== c.secondaryColor) patch.secondaryColor = brand.secondaryColor;
    if (brand.brandingSource !== c.brandingSource) patch.brandingSource = brand.brandingSource;
    if (brand.logoStatus !== c.logoStatus) patch.logoStatus = brand.logoStatus;
    if (brand.logoCheckedAt && brand.logoCheckedAt !== c.logoCheckedAt) patch.logoCheckedAt = brand.logoCheckedAt;

    if (Object.keys(patch).length > 0) {
      companyUpdates.push({ id: c.id, data: patch });
      companyMap.set(cid, { ...c, ...patch });
    }
  });

  // Build verified vacancy index across all jobs for lead->direct resolution
  const vacancyIndex = buildVerifiedVacancyIndex(jobs);
  const jobStats = {
    total: jobs.length,
    directUrls: 0,
    listingFallbacks: 0,
    unavailableUrls: 0,
    workdayRepaired: 0,
    aggregatorLogosRemoved: 0,
    leadsMatchedToDirect: 0,
    shadowVacancy: { active: 0, expired: 0, closed: 0, invalid: 0, unverified: 0 },
    duplicatesDetected: 0,
    sampleDuplicates: [],
  };

  const seenFp = new Map();
  const jobUpdates = [];
  for (const j of jobs) {
    const comp = companyMap.get(j.companyId) || {};
    const rawJobLogo = String(j.logoUrl || '').trim();
    const sanitizedJobLogo = sanitizeCompanyLogoUrl(rawJobLogo);
    if (rawJobLogo && !sanitizedJobLogo) jobStats.aggregatorLogosRemoved += 1;

    const prevApply = String(j.applyUrl || j.directApplyUrl || '');
    let urls = resolveNormalizedApplicationUrls(j, comp);
    if (/\.wd\d+\.myworkdayjobs\.com\/(?:[a-z]{2}-[A-Z]{2}\/)?job\//i.test(prevApply) && urls.directApplyUrl && urls.directApplyUrl !== prevApply) {
      jobStats.workdayRepaired += 1;
    }

    let matchedInfo = null;
    if (urls.applyUrlKind !== 'direct') {
      const match = matchLeadToVerifiedVacancy(j, vacancyIndex);
      if (match?.matched && match.directApplyUrl) {
        matchedInfo = match;
        jobStats.leadsMatchedToDirect += 1;
        urls = resolveNormalizedApplicationUrls({ ...j, directApplyUrl: match.directApplyUrl }, comp);
      }
    }

    if (urls.applyUrlKind === 'direct') jobStats.directUrls += 1;
    else if (urls.applyUrlKind === 'listing') jobStats.listingFallbacks += 1;
    else jobStats.unavailableUrls += 1;

    const shadow = classifyVacancyShadow({ ...j, ...urls }, comp);
    jobStats.shadowVacancy[shadow.shadowVacancyStatus] = (jobStats.shadowVacancy[shadow.shadowVacancyStatus] || 0) + 1;

    const dupKey = `${normalizeCompanyKey(j.companyName || j.companyId)}|${String(j.title || '').toLowerCase().trim()}|${String(j.location || '').toLowerCase().trim()}`;
    if (seenFp.has(dupKey)) {
      jobStats.duplicatesDetected += 1;
      if (jobStats.sampleDuplicates.length < 10) {
        jobStats.sampleDuplicates.push({ canonicalId: seenFp.get(dupKey), duplicateId: j.id, company: j.companyName, title: j.title });
      }
    } else {
      seenFp.set(dupKey, j.id);
    }

    const finalLogo = sanitizeCompanyLogoUrl(comp.logoUrl || sanitizedJobLogo || '');
    const patch = {
      logoUrl: finalLogo,
      primaryColor: comp.primaryColor || j.primaryColor || '',
      companyDomain: comp.officialDomain || comp.domain || j.companyDomain || '',
      originalSourceUrl: urls.originalSourceUrl,
      directApplyUrl: urls.directApplyUrl,
      originalApplyUrl: urls.directApplyUrl,
      applyUrl: urls.applyUrl,
      companyWebsiteUrl: urls.companyWebsiteUrl,
      companyCareersUrl: urls.companyCareersUrl,
      jobDetailsUrl: urls.jobDetailsUrl,
      applyUrlKind: urls.applyUrlKind,
      officialWebsite: urls.companyWebsiteUrl || j.officialWebsite || '',
      careersUrl: urls.companyCareersUrl || j.careersUrl || '',
      shadowVacancyStatus: shadow.shadowVacancyStatus,
      vacancyVerifiedAt: matchedInfo ? new Date().toISOString() : shadow.vacancyVerifiedAt,
      vacancyVerificationEvidence: matchedInfo
        ? { method: 'ats_lead_match', status: 'active', reason: matchedInfo.reason, confidence: matchedInfo.confidence, matchedJobId: matchedInfo.matchedJobId, checkedAt: new Date().toISOString() }
        : shadow.vacancyVerificationEvidence,
    };

    const changed = Object.entries(patch).some(([k, v]) => JSON.stringify(j[k] ?? null) !== JSON.stringify(v ?? null));
    if (changed) jobUpdates.push({ id: j.id, data: patch });
  }

  console.log(`[catalog-audit] Flushing updates: companies=${companyUpdates.length}, jobs=${jobUpdates.length} (apply=${APPLY})`);
  await flushBatches(db, 'companies', companyUpdates);
  await flushBatches(db, 'jobs', jobUpdates);

  const report = {
    generatedAt: new Date().toISOString(),
    mode: APPLY ? 'apply' : 'dry_run',
    durationMs: Date.now() - t0,
    seededBoardsResult,
    companies: compStats,
    companyUpdatesCount: companyUpdates.length,
    jobs: jobStats,
    jobUpdatesCount: jobUpdates.length,
  };
  fs.mkdirSync(path.dirname(REPORT_PATH), { recursive: true });
  fs.writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2));
  console.log('[catalog-audit] Report saved to:', REPORT_PATH);
  console.log(JSON.stringify(report, null, 2));
}

main().catch((err) => {
  console.error('[catalog-audit] Failed:', err);
  process.exit(1);
});
