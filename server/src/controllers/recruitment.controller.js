import {
  createCompanySchema,
  createJobSchema,
  discoverySchema,
  scanTriggerSchema,
  settingsSchema,
  updateJobStatusSchema,
} from '../validators/recruitment.validator.js';
import { resolveCompanyBranding } from '../services/recruitment/branding.service.js';
import { runCompanyDiscovery } from '../services/recruitment/companyDiscovery.service.js';
import { computeStudentJobMatch } from '../services/recruitment/jobMatcher.service.js';
import {
  chunkedBatchWrite,
  COLLECTIONS,
  deleteCouponByCode,
  deleteSavedSearchForUser,
  exportJobsReport,
  getAdminAnalyticsData,
  getAdminDashboardData,
  getCompanyAndJobs,
  getJobAndCompany,
  getOverviewData,
  getPricingConfig,
  getSavedJobsForUser,
  getSavedSearchesForUser,
  getScraperSettingsMasked,
  getSearchSuggestions,
  listAllCompaniesRaw,
  listAllJobsRaw,
  listCompaniesByAlphabet,
  listCoupons,
  listUsersForAdmin,
  queryCompanies,
  queryJobs,
  removeSavedJobForUser,
  saveJobForUser,
  savePricingConfig,
  saveScraperSettings,
  saveSearchForUser,
  updateCompanyAdmin,
  updateRecruitmentSettings,
  updateUserAccountAdmin,
  upsertCompany,
  upsertCoupon,
  upsertJobWithDeduplication,
} from '../services/recruitment/recruitmentDb.service.js';
import {
  cancelScan,
  getScanById,
  pauseScan,
  registerExternalScan,
  resumeScan,
  retryFailedScanErrors,
  startRecruitmentScan,
} from '../services/recruitment/scanner.service.js';
import {
  getSourcesCatalog,
  setSourceEnabled,
  testPlatformSource,
} from '../services/recruitment/sources/globalSources.service.js';
import { officialPosting, validEmployer } from '../services/recruitment/posting.js';
import { sanitizeCompanyLogoUrl } from '../services/recruitment/branding.service.js';
import { resolveNormalizedApplicationUrls } from '../services/recruitment/directApply.service.js';
import { isAdminUser } from '../middleware/authorize.js';

import { researchCompany } from '../services/recruitment/companyResearch.service.js';

export const getRecruitmentOverview = async (req, res) => {
  const data = await getOverviewData();
  return res.status(200).json({ success: true, data });
};

const enrichJobWithCompanyLinks = (job, c = {}) => {
  c = c || {};
  const urls = resolveNormalizedApplicationUrls(job, c);
  const strictApplyUrl = urls.directApplyUrl || officialPosting(job, c);
  const directApplyUrl = strictApplyUrl || '';
  const companyEmails = job.companyEmails?.length ? job.companyEmails : [...(c.recruitmentEmails || []), ...(c.publicEmails || [])].map((e) => e.email || e);
  const companyPhones = job.companyPhones?.length ? job.companyPhones : (c.publicPhoneNumbers || []).map((p) => p.display || p.phone || p);
  const cleanLogo = sanitizeCompanyLogoUrl(c.logoUrl || job.logoUrl || '');
  return {
    ...job,
    logoUrl: cleanLogo,
    primaryColor: job.primaryColor || c.primaryColor || '',
    originalSourceUrl: urls.originalSourceUrl,
    originalApplyUrl: directApplyUrl,
    directApplyUrl,
    applyUrl: directApplyUrl || urls.originalSourceUrl || '',
    applyUrlKind: urls.applyUrlKind,
    companyWebsiteUrl: urls.companyWebsiteUrl,
    companyCareersUrl: urls.companyCareersUrl,
    jobDetailsUrl: urls.jobDetailsUrl,
    applicationType: strictApplyUrl ? 'direct_employer' : urls.originalSourceUrl ? 'listing_fallback' : 'unavailable',
    careersUrl: urls.companyCareersUrl || job.careersUrl || c.careersUrl || '',
    officialWebsite: urls.companyWebsiteUrl || job.officialWebsite || c.officialWebsite || '',
    vacancyVerifiedAt: job.vacancyVerifiedAt || null,
    vacancyVerificationEvidence: job.vacancyVerificationEvidence || null,
    shadowVacancyStatus: job.shadowVacancyStatus || null,
    companyEmails,
    companyPhones,
    applyUrlVerifiedAt: job.applyUrlVerifiedAt || '',
  };
};

export const listRecruitmentJobs = async (req, res) => {
  const [data, companies] = await Promise.all([
    queryJobs({
      ...req.query,
      includeAllStatuses: req.query.includeAllStatuses === 'true' && isAdminUser(req.user),
    }),
    listAllCompaniesRaw().catch(() => []),
  ]);
  const compMap = new Map(companies.map((c) => [c.companyId, c]));
  const items = await Promise.all((data?.items || data?.jobs || []).map((j) => enrichJobWithCompanyLinks(j, compMap.get(j.companyId))));
  return res.status(200).json({
    success: true,
    data: { ...data, ...(data?.items ? { items } : {}), ...(data?.jobs ? { jobs: items } : {}) },
  });
};

export const getRecruitmentJobDetail = async (req, res) => {
  const { job, company } = await getJobAndCompany(req.params.jobId);
  if (!job) {
    return res.status(404).json({ success: false, error: { message: 'Job not found' } });
  }
  const enrichedJob = await enrichJobWithCompanyLinks(job, company);
  const match = req.user?.uid ? await computeStudentJobMatch({ uid: req.user.uid, job: enrichedJob }) : null;
  return res.status(200).json({ success: true, data: { job: enrichedJob, company, match } });
};

export const listRecruitmentCompanies = async (req, res) => {
  const data = await queryCompanies(req.query);
  return res.status(200).json({ success: true, data });
};

export const getRecruitmentCompanyDetail = async (req, res) => {
  const { company, jobs } = await getCompanyAndJobs(req.params.companyId);
  if (!company) {
    return res.status(404).json({ success: false, error: { message: 'Company not found' } });
  }
  return res.status(200).json({ success: true, data: { company, jobs } });
};

export const getRecruitmentCompanyResearch = async (req, res) => {
  const forceRefresh = req.method === 'POST' && req.body?.forceRefresh === true;
  const report = await researchCompany({
    companyId: req.params.companyId,
    companyName: req.query?.name || req.body?.companyName || '',
    domain: req.query?.domain || req.body?.domain || '',
    officialWebsite: req.query?.website || req.body?.officialWebsite || '',
    forceRefresh,
  });
  return res.status(200).json({ success: true, data: report });
};

export const listSavedRecruitmentJobs = async (req, res) => {
  const uid = req.user?.uid || 'guest';
  const items = await getSavedJobsForUser(uid);
  return res.status(200).json({ success: true, data: { items } });
};

export const saveRecruitmentJob = async (req, res) => {
  const uid = req.user?.uid || 'guest';
  const doc = await saveJobForUser(uid, req.params.jobId, req.body?.job || {});
  return res.status(200).json({ success: true, data: doc });
};

export const unsaveRecruitmentJob = async (req, res) => {
  const uid = req.user?.uid || 'guest';
  await removeSavedJobForUser(uid, req.params.jobId);
  return res.status(200).json({ success: true, data: { removed: true } });
};

// --- Admin Endpoints ---
export const getAdminOverview = async (req, res) => {
  const forceRefresh = req.query?.fresh === '1';
  const data = await getAdminDashboardData({ forceRefresh });
  return res.status(200).json({
    success: true,
    data: {
      ...data,
      sources: getSourcesCatalog(),
      fetchedAt: new Date().toISOString(),
    },
  });
};

export const createAdminJob = async (req, res) => {
  const parsed = createJobSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ success: false, error: { message: parsed.error.issues[0]?.message || 'Invalid job payload' } });
  }
  const companies = await listAllCompaniesRaw();
  const employer = companies.find(c => parsed.data.companyName
    ? c.name?.toLowerCase() === parsed.data.companyName.trim().toLowerCase()
    : c.companyId === parsed.data.companyId);
  if (!employer || !validEmployer(employer.name) || !officialPosting(parsed.data, employer)) {
    return res.status(400).json({ success: false, error: { message: 'Choose a registered company and its official job posting URL.' } });
  }
  if (parsed.data.salaryMax < parsed.data.salaryMin) {
    return res.status(400).json({ success: false, error: { message: 'Maximum pay cannot be below minimum pay' } });
  }
  const result = await upsertJobWithDeduplication({ ...parsed.data, companyId: employer.companyId, companyName: employer.name, companyDomain: employer.domain, source: 'admin-manual' });
  return res.status(201).json({ success: true, data: result });
};

export const updateAdminJob = async (req, res) => {
  const parsed = updateJobStatusSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ success: false, error: { message: parsed.error.issues[0]?.message || 'Invalid update payload' } });
  }
  if (parsed.data.applyUrl !== undefined || parsed.data.status === 'published') {
    const job = (await listAllJobsRaw()).find(j => j.jobId === req.params.jobId);
    if (!job) return res.status(404).json({ success: false, error: { message: 'Job not found' } });
    const employer = (await listAllCompaniesRaw()).find(c => c.companyId === job.companyId);
    const url = officialPosting(parsed.data.applyUrl ? { applyUrl: parsed.data.applyUrl } : job, employer);
    if (!url || !validEmployer(job.companyName)) return res.status(400).json({ success: false, error: { message: 'An official employer posting is required.' } });
    Object.assign(parsed.data, { applyUrl: url, directApplyUrl: url, originalApplyUrl: url });
  }
  await chunkedBatchWrite([
    {
      collection: COLLECTIONS.jobs,
      id: req.params.jobId,
      data: { ...parsed.data, lastVerifiedAt: new Date().toISOString() },
    },
  ]);
  return res.status(200).json({ success: true, data: { jobId: req.params.jobId, ...parsed.data } });
};

export const createAdminCompany = async (req, res) => {
  const parsed = createCompanySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ success: false, error: { message: parsed.error.issues[0]?.message || 'Invalid company payload' } });
  }
  const branding = await resolveCompanyBranding({ name: parsed.data.name, domain: parsed.data.domain });
  const company = await upsertCompany({
    ...parsed.data,
    logoUrl: branding.logoUrl,
    primaryColor: branding.primaryColor,
    secondaryColor: branding.secondaryColor,
    brandingSource: branding.brandingSource,
    status: 'active',
  });
  return res.status(201).json({ success: true, data: company });
};

export const triggerAdminScan = async (req, res, next) => {
  try {
    const parsed = scanTriggerSchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({ success: false, error: { message: parsed.error.issues[0]?.message || 'Invalid scan request' } });
    }
    const scan = await startRecruitmentScan(parsed.data);
    return res.status(202).json({ success: true, data: scan });
  } catch (err) {
    const msg = String(err?.message || '');
    if (err?.code === 8 || /RESOURCE_EXHAUSTED|quota exceeded/i.test(msg)) {
      return res.status(503).json({
        success: false,
        error: {
          code: 'FIRESTORE_QUOTA_EXCEEDED',
          message: 'Firestore daily quota is temporarily exhausted. Please retry after quota resets.',
        },
      });
    }
    return next(err);
  }
};

export const getAdminScanProgress = async (req, res) => {
  let scan = getScanById(req.params.scanId);
  if (!scan) {
    const dash = await getAdminDashboardData().catch(() => null);
    scan = (dash?.recentScans || []).find((s) => s.scanId === req.params.scanId) || null;
  }
  if (!scan) {
    return res.status(404).json({ success: false, error: { message: 'Scan not found' } });
  }
  return res.status(200).json({ success: true, data: scan });
};

export const pauseAdminScan = async (req, res) => {
  const scan = await pauseScan(req.params.scanId);
  if (!scan) return res.status(404).json({ success: false, error: { message: 'Scan not found' } });
  return res.status(200).json({ success: true, data: scan });
};

export const resumeAdminScan = async (req, res) => {
  const scan = await resumeScan(req.params.scanId);
  if (!scan) return res.status(404).json({ success: false, error: { message: 'Scan not found' } });
  return res.status(200).json({ success: true, data: scan });
};

export const cancelAdminScan = async (req, res) => {
  const scan = await cancelScan(req.params.scanId);
  if (!scan) return res.status(404).json({ success: false, error: { message: 'Scan not found' } });
  return res.status(200).json({ success: true, data: scan });
};

export const retryAdminScanErrors = async (req, res) => {
  const result = await retryFailedScanErrors();
  return res.status(200).json({ success: true, data: result });
};

export const triggerCompanyDiscovery = async (req, res) => {
  const parsed = discoverySchema.safeParse(req.body || {});
  if (!parsed.success) {
    return res.status(400).json({ success: false, error: { message: parsed.error.issues[0]?.message || 'Invalid discovery payload' } });
  }
  const result = await runCompanyDiscovery(parsed.data);
  return res.status(200).json({ success: true, data: result });
};

export const updateAdminScannerSettings = async (req, res) => {
  const parsed = settingsSchema.safeParse(req.body || {});
  if (!parsed.success) {
    return res.status(400).json({ success: false, error: { message: parsed.error.issues[0]?.message || 'Invalid settings payload' } });
  }
  const next = await updateRecruitmentSettings(parsed.data);
  return res.status(200).json({ success: true, data: next });
};

export const searchRecruitmentSuggestions = async (req, res) => {
  const data = await getSearchSuggestions(req.query.q || '');
  return res.status(200).json({ success: true, data });
};

export const listSavedSearches = async (req, res) => {
  const uid = req.user?.uid || 'guest';
  const items = await getSavedSearchesForUser(uid);
  return res.status(200).json({ success: true, data: { items } });
};

export const createSavedSearch = async (req, res) => {
  const uid = req.user?.uid || 'guest';
  const doc = await saveSearchForUser(uid, req.body || {});
  return res.status(201).json({ success: true, data: doc });
};

export const deleteSavedSearch = async (req, res) => {
  const uid = req.user?.uid || 'guest';
  await deleteSavedSearchForUser(uid, req.params.searchId);
  return res.status(200).json({ success: true, data: { removed: true } });
};

export const getAdminAnalytics = async (req, res) => {
  const data = await getAdminAnalyticsData();
  return res.status(200).json({ success: true, data });
};

export const exportAdminReport = async (req, res) => {
  const format = req.query.format === 'csv' ? 'csv' : 'json';
  const report = await exportJobsReport(format, req.query);
  res.set({
    'Content-Type': report.mime,
    'Content-Disposition': `attachment; filename="${report.filename}"`,
  });
  return res.status(200).send(report.body);
};

export const toggleAdminSource = async (req, res) => {
  const updated = setSourceEnabled(req.params.sourceId, Boolean(req.body?.enabled));
  if (!updated) {
    return res.status(404).json({ success: false, error: { message: 'Source not found' } });
  }
  return res.status(200).json({ success: true, data: updated });
};

export const testAdminSource = async (req, res) => {
  const result = await testPlatformSource(req.params.sourceId);
  return res.status(200).json({ success: true, data: result });
};

export const updateAdminCompany = async (req, res) => {
  const updated = await updateCompanyAdmin(req.params.companyId, req.body || {});
  return res.status(200).json({ success: true, data: updated });
};

export const listAdminUsers = async (req, res) => {
  const users = await listUsersForAdmin();
  return res.status(200).json({ success: true, data: { users } });
};

export const updateAdminUser = async (req, res) => {
  const updated = await updateUserAccountAdmin(req.params.uid, req.body || {});
  return res.status(200).json({ success: true, data: updated });
};

export const autoFindAdminLogos = async (req, res) => {
  const { alphabet = 'All', batchSize = 50, onlyMissing = true, preferWebp = true, cascadeToJobs = true } = req.body || {};
  const expected = alphabet === '0-9' ? '#' : String(alphabet || 'All').toUpperCase();
  const companies = expected === 'ALL' ? await listAllCompaniesRaw() : await listCompaniesByAlphabet(expected, 500);
  const matchingAlpha = companies.filter((c) => {
    if (expected === 'ALL') return true;
    const alpha = String(c.alphabet || (c.name ? (/^[a-z]/i.test(c.name.trim()) ? c.name.trim()[0].toUpperCase() : '#') : '')).toUpperCase();
    return alpha === expected;
  });

  const maxItems = Math.min(100, Math.max(1, Number(batchSize) || 50));
  let targets = matchingAlpha
    .filter((c) => !onlyMissing || !c.logoUrl || String(c.logoUrl).trim() === '')
    .slice(0, maxItems);

  if (targets.length === 0 && onlyMissing && preferWebp && matchingAlpha.length > 0) {
    targets = matchingAlpha
      .filter((c) => !String(c.logoUrl || '').toLowerCase().includes('.webp'))
      .slice(0, maxItems);
  }

  const scanId = `logos_${Date.now()}`;
  const scanState = registerExternalScan({
    scanId,
    mode: 'auto-logos',
    status: 'running',
    startedAt: new Date().toISOString(),
    total: targets.length,
    processed: 0,
    inserted: 0,
    duplicates: 0,
    failed: 0,
    logs: [
      `[${new Date().toTimeString().slice(0, 8)}] > Starting Auto-Find Logos (${alphabet}, matched ${matchingAlpha.length} companies, processing ${targets.length})`,
      ...(targets.length === 0
        ? [`[${new Date().toTimeString().slice(0, 8)}] > No companies found for "${alphabet}". Run Global Company Discovery or select "All".`]
        : []),
    ],
  });

  setImmediate(async () => {
    const allJobs = cascadeToJobs && targets.length > 0 ? await listAllJobsRaw() : [];
    const batchOps = [];
    const queue = [...targets];
    const workers = Array.from({ length: Math.min(8, Math.max(1, queue.length)) }, async () => {
      while (queue.length > 0) {
        const c = queue.shift();
        if (!c) break;
        try {
          const branding = await resolveCompanyBranding({ name: c.name, domain: c.domain });
          if (branding.logoUrl) {
            scanState.inserted += 1;
            scanState.logs.push(`[${new Date().toTimeString().slice(0, 8)}] > [Logo Found] ${c.name} -> ${branding.logoUrl} (${branding.brandingSource})`);
            batchOps.push({
              collection: COLLECTIONS.companies,
              id: c.companyId,
              data: { logoUrl: branding.logoUrl, primaryColor: branding.primaryColor, secondaryColor: branding.secondaryColor, brandingSource: branding.brandingSource },
            });
            if (cascadeToJobs) {
              for (const j of allJobs.filter((jb) => jb.companyId === c.companyId)) {
                batchOps.push({ collection: COLLECTIONS.jobs, id: j.jobId, data: { logoUrl: branding.logoUrl, primaryColor: branding.primaryColor } });
              }
            }
          } else {
            scanState.duplicates += 1;
            scanState.logs.push(`[${new Date().toTimeString().slice(0, 8)}] > [Fallback Badge] ${c.name} using deterministic color ${branding.primaryColor}`);
          }
        } catch (err) {
          scanState.failed += 1;
          scanState.logs.push(`[${new Date().toTimeString().slice(0, 8)}] > [Error] ${c.name}: ${err.message}`);
        } finally {
          scanState.processed += 1;
        }
      }
    });
    await Promise.all(workers);
    if (batchOps.length > 0) await chunkedBatchWrite(batchOps);
    scanState.status = 'completed';
    scanState.finishedAt = new Date().toISOString();
    scanState.logs.push(`[${new Date().toTimeString().slice(0, 8)}] > === LOGO AUTOMATION FINISHED: ${scanState.inserted} logos resolved ===`);
  });

  return res.status(202).json({ success: true, data: scanState });
};

export const getAdminPricing = async (_req, res) => {
  const [pricing, coupons] = await Promise.all([getPricingConfig(), listCoupons()]);
  return res.status(200).json({ success: true, data: { ...pricing, coupons } });
};

export const updateAdminPricing = async (req, res) => {
  const { originalPrice, sellingPrice } = req.body || {};
  const saved = await savePricingConfig({ originalPrice, sellingPrice });
  return res.status(200).json({ success: true, data: saved });
};

export const createAdminCoupon = async (req, res) => {
  try {
    const coupon = await upsertCoupon(req.body || {});
    return res.status(201).json({ success: true, data: coupon });
  } catch (err) {
    return res.status(400).json({ success: false, error: { message: err.message } });
  }
};

export const deleteAdminCoupon = async (req, res) => {
  const removed = await deleteCouponByCode(req.params.code);
  return res.status(200).json({ success: true, data: removed });
};

export const getAdminScraperSettings = async (_req, res) => {
  const settings = await getScraperSettingsMasked();
  return res.status(200).json({ success: true, data: settings });
};

export const updateAdminScraperSettings = async (req, res) => {
  const updated = await saveScraperSettings(req.body || {});
  return res.status(200).json({ success: true, data: updated });
};

export const bulkParseAdminJobs = async (req, res) => {
  const { rawText = '', applyLinksText = '', autoPublish = true } = req.body || {};
  const text = String(rawText || '').trim();
  if (!text) {
    return res.status(400).json({ success: false, error: { message: 'Job listings text is required' } });
  }

  const applyLines = String(applyLinksText || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const employers = await listAllCompaniesRaw();
  const blocks = text
    .split(/\r?\n\s*\r?\n/)
    .map((b) => b.split(/\r?\n/).map((l) => l.trim()).filter(Boolean))
    .filter((lines) => lines.length >= 2);

  const parsedJobs = blocks.map((lines, idx) => {
    const companyName = lines[0];
    const title = lines[1];
    const joined = lines.slice(2).join(' · ');
    const lower = joined.toLowerCase();
    const employmentType = lower.includes('intern') ? 'internship' : lower.includes('contract') ? 'contract' : 'full-time';
    const workMode = lower.includes('remote') ? 'remote' : lower.includes('hybrid') ? 'hybrid' : 'onsite';
    const batches = Array.from(new Set((joined.match(/202\d/g) || [])));
    const employer = employers.find(c => c.name?.toLowerCase() === companyName.toLowerCase());
    const applyUrl = employer && validEmployer(companyName)
      ? officialPosting({ applyUrl: applyLines[idx] || joined.match(/https:\/\/\S+/)?.[0] }, employer) : '';
    return {
      companyId: employer?.companyId,
      companyName,
      title,
      description: lines.join('\n'),
      employmentType,
      workMode,
      experienceLevel: employmentType === 'internship' ? 'internship' : 'fresher',
      eligibleBatches: batches,
      location: workMode === 'remote' ? 'Remote' : '',
      applyUrl,
      source: 'bulk-parser',
      status: 'published',
    };
  });

  if (!autoPublish) {
    return res.status(200).json({ success: true, data: { parsedCount: parsedJobs.length, items: parsedJobs, publishedCount: 0 } });
  }

  let publishedCount = 0;
  let duplicateCount = 0;
  for (const item of parsedJobs) {
    if (!item.applyUrl) continue;
    const company = employers.find(c => c.companyId === item.companyId);
    const resJob = await upsertJobWithDeduplication({
      ...item,
      companyId: company.companyId,
      logoUrl: company.logoUrl || '',
      primaryColor: company.primaryColor || '',
    });
    if (resJob.action === 'inserted') publishedCount += 1;
    else duplicateCount += 1;
  }

  return res.status(201).json({
    success: true,
    data: { parsedCount: parsedJobs.length, publishedCount, duplicateCount, skipped: parsedJobs.length - publishedCount - duplicateCount, items: parsedJobs },
  });
};
