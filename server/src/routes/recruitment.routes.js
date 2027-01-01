import crypto from 'crypto';
import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import {
  getScheduleSnapshot,
  runNextDueScheduledSource,
  runScheduledSourceNow,
  updateSourceSchedule,
} from '../services/recruitment/autoScheduler.service.js';
import {
  controlPrnEngine,
  getPrnStatus,
  getStatesAndDistricts,
  runPanIndiaDiscoveryBatch,
} from '../services/recruitment/panIndiaDiscovery.service.js';
import {
  autoFindAdminLogos,
  bulkParseAdminJobs,
  cancelAdminScan,
  createAdminCompany,
  createAdminCoupon,
  createAdminJob,
  createSavedSearch,
  deleteAdminCoupon,
  deleteSavedSearch,
  exportAdminReport,
  getAdminAnalytics,
  getAdminOverview,
  getAdminPricing,
  getAdminScanProgress,
  getAdminScraperSettings,
  getRecruitmentCompanyDetail,
  getRecruitmentCompanyResearch,
  getRecruitmentJobDetail,
  getRecruitmentOverview,
  listAdminUsers,
  listRecruitmentCompanies,
  listRecruitmentJobs,
  listSavedRecruitmentJobs,
  listSavedSearches,
  pauseAdminScan,
  resumeAdminScan,
  retryAdminScanErrors,
  saveRecruitmentJob,
  searchRecruitmentSuggestions,
  testAdminSource,
  toggleAdminSource,
  triggerAdminScan,
  triggerCompanyDiscovery,
  unsaveRecruitmentJob,
  updateAdminCompany,
  updateAdminJob,
  updateAdminPricing,
  updateAdminScannerSettings,
  updateAdminScraperSettings,
  updateAdminUser,
} from '../controllers/recruitment.controller.js';

const router = Router();

// Public / Student Portal Routes
router.get('/overview', getRecruitmentOverview);
router.get('/suggestions', searchRecruitmentSuggestions);
router.get('/jobs', listRecruitmentJobs);
router.get('/jobs/:jobId', getRecruitmentJobDetail);
router.get('/companies', listRecruitmentCompanies);
router.get('/companies/:companyId', getRecruitmentCompanyDetail);
router.get('/companies/:companyId/research', getRecruitmentCompanyResearch);
router.post('/companies/:companyId/research', authenticate, getRecruitmentCompanyResearch);

// Authenticated Student Saved Jobs & Saved Searches
router.get('/saved', authenticate, listSavedRecruitmentJobs);
router.post('/saved/:jobId', authenticate, saveRecruitmentJob);
router.delete('/saved/:jobId', authenticate, unsaveRecruitmentJob);
router.get('/saved-searches', authenticate, listSavedSearches);
router.post('/saved-searches', authenticate, createSavedSearch);
router.delete('/saved-searches/:searchId', authenticate, deleteSavedSearch);

const adminAuth = [authenticate, authorize(['admin'])];

const allowAdminOrCron = (req, res, next) => {
  const secret = String(process.env.RECRUITMENT_CRON_SECRET || '').trim();
  const authHeader = String(req.headers.authorization || '');
  if (secret && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    const a = Buffer.from(token);
    const b = Buffer.from(secret);
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
      req.user = { uid: 'github-actions-cron', role: 'admin', isCron: true };
      return next();
    }
  }
  return authenticate(req, res, (err) => {
    if (err) return next(err);
    return authorize(['admin'])(req, res, next);
  });
};

// Secure Admin Routes (Firebase Admin / admin role enforced)
router.get('/admin/overview', authenticate, authorize(['admin']), getAdminOverview);
router.get('/admin/analytics', authenticate, authorize(['admin']), getAdminAnalytics);
router.get('/admin/export', authenticate, authorize(['admin']), exportAdminReport);
router.patch('/admin/sources/:sourceId', authenticate, authorize(['admin']), toggleAdminSource);
router.post('/admin/sources/:sourceId/test', authenticate, authorize(['admin']), testAdminSource);
router.get('/admin/jobs', authenticate, authorize(['admin']), listRecruitmentJobs);
router.post('/admin/jobs', authenticate, authorize(['admin']), createAdminJob);
router.patch('/admin/jobs/:jobId', authenticate, authorize(['admin']), updateAdminJob);
router.post('/admin/companies', authenticate, authorize(['admin']), createAdminCompany);
router.patch('/admin/companies/:companyId', authenticate, authorize(['admin']), updateAdminCompany);
router.get('/admin/users', authenticate, authorize(['admin']), listAdminUsers);
router.patch('/admin/users/:uid', authenticate, authorize(['admin']), updateAdminUser);
router.post('/admin/scan', allowAdminOrCron, triggerAdminScan);
router.get('/admin/scans/:scanId', authenticate, authorize(['admin']), getAdminScanProgress);
router.post('/admin/scans/:scanId/pause', authenticate, authorize(['admin']), pauseAdminScan);
router.post('/admin/scans/:scanId/resume', authenticate, authorize(['admin']), resumeAdminScan);
router.post('/admin/scans/:scanId/cancel', authenticate, authorize(['admin']), cancelAdminScan);
router.post('/admin/errors/retry', authenticate, authorize(['admin']), retryAdminScanErrors);
router.post('/admin/discover', authenticate, authorize(['admin']), triggerCompanyDiscovery);
router.post('/admin/logos/auto-find', authenticate, authorize(['admin']), autoFindAdminLogos);
router.post('/admin/jobs/bulk-parse', authenticate, authorize(['admin']), bulkParseAdminJobs);
router.get('/admin/pricing', authenticate, authorize(['admin']), getAdminPricing);
router.put('/admin/pricing', authenticate, authorize(['admin']), updateAdminPricing);
router.post('/admin/coupons', authenticate, authorize(['admin']), createAdminCoupon);
router.delete('/admin/coupons/:code', authenticate, authorize(['admin']), deleteAdminCoupon);
router.get('/admin/scraper-settings', authenticate, authorize(['admin']), getAdminScraperSettings);
router.put('/admin/scraper-settings', authenticate, authorize(['admin']), updateAdminScraperSettings);
router.patch('/admin/settings', authenticate, authorize(['admin']), updateAdminScannerSettings);

// Centralized IST Auto Discovery Schedule endpoints
router.get('/admin/schedules', allowAdminOrCron, async (_req, res, next) => {
  try {
    const data = await getScheduleSnapshot();
    res.json({ success: true, ...data });
  } catch (err) {
    next(err);
  }
});

router.patch('/admin/schedules/:sourceId', authenticate, authorize(['admin']), async (req, res, next) => {
  try {
    const updated = await updateSourceSchedule(req.params.sourceId, req.body || {});
    if (!updated) return res.status(404).json({ success: false, message: 'Schedule source not found' });
    return res.json({ success: true, schedule: updated });
  } catch (err) {
    return next(err);
  }
});

router.post('/admin/schedules/run-due', allowAdminOrCron, async (_req, res, next) => {
  try {
    const result = await runNextDueScheduledSource({ trigger: 'schedule' });
    return res.json({ success: true, ...result });
  } catch (err) {
    return next(err);
  }
});

router.post('/admin/schedules/:sourceId/run', allowAdminOrCron, async (req, res, next) => {
  try {
    const result = await runScheduledSourceNow(req.params.sourceId, { trigger: req.user?.isCron ? 'cron' : 'manual' });
    if (!result.ok && result.error === 'unknown_source') {
      return res.status(404).json({ success: false, message: 'Schedule source not found' });
    }
    return res.json({ success: true, ...result });
  } catch (err) {
    return next(err);
  }
});

// PRN — PAN India Discovery Engine endpoints
router.get('/admin/prn/status', allowAdminOrCron, async (_req, res, next) => {
  try {
    const status = await getPrnStatus();
    res.json({ success: true, status });
  } catch (err) {
    next(err);
  }
});

router.get('/admin/prn/districts', allowAdminOrCron, (_req, res) => {
  res.json({ success: true, ...getStatesAndDistricts() });
});

router.post('/admin/prn/control', allowAdminOrCron, async (req, res, next) => {
  try {
    const { action = '', autoEnabled = null } = req.body || {};
    const result = await controlPrnEngine({ action, autoEnabled });
    res.json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
});

router.post('/admin/prn/run', allowAdminOrCron, async (req, res, next) => {
  try {
    const { maxDistricts = 4, stateFilter = '', districtFilter = '', mode = 'all' } = req.body || {};
    const result = await runPanIndiaDiscoveryBatch({ maxDistricts, stateFilter, districtFilter, mode });
    res.json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
});

export default router;
