import api from './api';
import { auth } from './firebase';

const getSavedStorageKey = () => {
  const uid = auth?.currentUser?.uid || 'unauthenticated';
  return `skillverse_recruitment_saved_${uid}`;
};

const readLocalSaved = () => {
  try {
    const raw = localStorage.getItem(getSavedStorageKey());
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const writeLocalSaved = (items) => {
  try {
    localStorage.setItem(getSavedStorageKey(), JSON.stringify(items.slice(0, 200)));
  } catch {
    // Ignore storage quota errors
  }
};

const JOBS_CACHE_TTL_MS = 60 * 1000;
const MAX_JOBS_CACHE_ENTRIES = 40;
const jobsQueryCache = new Map();

const normalizeJobParams = (params = {}) =>
  Object.fromEntries(
    Object.entries(params)
      .filter(([, v]) => v !== undefined && v !== null && String(v).trim() !== '' && v !== 'all')
      .sort(([a], [b]) => a.localeCompare(b))
  );

const makeJobsCacheKey = (cleanParams) => JSON.stringify(cleanParams);

export const recruitmentService = {
  peekCachedJobs(params = {}) {
    if (params.includeAllStatuses) return null;
    const key = makeJobsCacheKey(normalizeJobParams(params));
    const hit = jobsQueryCache.get(key);
    if (!hit || Date.now() - hit.ts > JOBS_CACHE_TTL_MS) return null;
    return hit.data;
  },

  async getOverview() {
    try {
      const res = await api.get('/recruitment/overview', { timeout: 15000 });
      const data = res?.data;
      if (!data?.stats || !Array.isArray(data.recentJobs) || !Array.isArray(data.hiringCompanies)) {
        throw new Error('Incomplete recruitment overview');
      }
      return { ...data, offline: false };
    } catch {
      return {
        stats: { totalJobs: 0, activeJobs: 0, totalCompanies: 0, newJobsToday: 0 },
        recentJobs: [],
        hiringCompanies: [],
        recommendedJobs: [],
        offline: true,
      };
    }
  },

  async getJobs(params = {}, signal) {
    try {
      const cleanParams = normalizeJobParams(params);
      const res = await api.get(params.includeAllStatuses ? '/recruitment/admin/jobs' : '/recruitment/jobs', { signal, params: cleanParams, timeout: 15000 });
      const data = res?.data || {};
      const payload = {
        items: Array.isArray(data.items) ? data.items : [],
        total: Number(data.total || 0),
        page: Number(data.page || 1),
        limit: Number(data.limit || 18),
        totalPages: Number(data.totalPages || 1),
        offline: false,
      };
      if (!params.includeAllStatuses) {
        const key = makeJobsCacheKey(cleanParams);
        if (jobsQueryCache.size >= MAX_JOBS_CACHE_ENTRIES) {
          const oldest = jobsQueryCache.keys().next().value;
          if (oldest) jobsQueryCache.delete(oldest);
        }
        jobsQueryCache.set(key, { ts: Date.now(), data: payload });
      }
      return payload;
    } catch (error) {
      if (params.includeAllStatuses) throw error;
      return { items: [], total: 0, page: 1, limit: 18, totalPages: 1, offline: true };
    }
  },

  async getJobById(jobId) {
    try {
      const res = await api.get(`/recruitment/jobs/${encodeURIComponent(jobId)}`, { timeout: 15000 });
      return { job: res?.data?.job || null, company: res?.data?.company || null, match: res?.data?.match || null, offline: false };
    } catch {
      return { job: null, company: null, match: null, offline: true };
    }
  },

  async getCompanies(params = {}) {
    try {
      const cleanParams = Object.fromEntries(
        Object.entries(params).filter(([, v]) => v !== undefined && v !== null && String(v).trim() !== '' && v !== 'all')
      );
      const res = await api.get('/recruitment/companies', { params: cleanParams, timeout: 15000 });
      const data = res?.data || {};
      return {
        items: Array.isArray(data.items) ? data.items : [],
        total: Number(data.total || 0),
        page: Number(data.page || 1),
        limit: Number(data.limit || 24),
        totalPages: Number(data.totalPages || 1),
        offline: false,
      };
    } catch {
      return { items: [], total: 0, page: 1, limit: 24, totalPages: 1, offline: true };
    }
  },

  async getCompanyById(companyId) {
    try {
      const res = await api.get(`/recruitment/companies/${encodeURIComponent(companyId)}`, { timeout: 15000 });
      return {
        company: res?.data?.company || null,
        jobs: Array.isArray(res?.data?.jobs) ? res.data.jobs : [],
        offline: false,
      };
    } catch {
      return { company: null, jobs: [], offline: true };
    }
  },

  async getCompanyResearch(companyId, { forceRefresh = false } = {}) {
    try {
      const endpoint = `/recruitment/companies/${encodeURIComponent(companyId)}/research`;
      const res = forceRefresh
        ? await api.post(endpoint, { forceRefresh: true }, { timeout: 20000 })
        : await api.get(endpoint, { timeout: 15000 });
      return res?.data || null;
    } catch {
      return null;
    }
  },

  async getSavedJobs() {
    const localItems = readLocalSaved();
    try {
      const res = await api.get('/recruitment/saved', { timeout: 5000 });
      const remoteItems = Array.isArray(res?.data?.items) ? res.data.items : null;
      if (remoteItems) {
        writeLocalSaved(remoteItems);
        return remoteItems;
      }
      return localItems;
    } catch {
      return localItems;
    }
  },

  getSavedJobIds() {
    return new Set(readLocalSaved().map((j) => j.jobId || j.id).filter(Boolean));
  },

  async toggleSaveJob(job) {
    const jobId = job?.jobId || job?.id;
    if (!jobId) return { saved: false, items: readLocalSaved() };
    const current = readLocalSaved();
    const exists = current.some((j) => (j.jobId || j.id) === jobId);
    const updated = exists
      ? current.filter((j) => (j.jobId || j.id) !== jobId)
      : [{ ...job, savedAt: new Date().toISOString() }, ...current];
    writeLocalSaved(updated);

    try {
      if (exists) {
        await api.delete(`/recruitment/saved/${encodeURIComponent(jobId)}`, { timeout: 4000 });
      } else {
        await api.post(`/recruitment/saved/${encodeURIComponent(jobId)}`, { job }, { timeout: 4000 });
      }
    } catch {
      // Local UID-scoped bookmark remains intact when offline
    }
    return { saved: !exists, items: updated };
  },

  // --- Admin Endpoints ---
  async getAdminOverview({ fresh = false } = {}) {
    try {
      const res = await api.get('/recruitment/admin/overview', {
        params: fresh ? { fresh: '1' } : undefined,
        timeout: 45000,
      });
      return { ...(res?.data || {}), offline: false, errorMessage: null };
    } catch (err) {
      return {
        stats: {
          totalCompanies: 0,
          activeCompanies: 0,
          totalJobs: 0,
          activeJobs: 0,
          newJobsToday: 0,
          newCompaniesToday: 0,
          successfulScans: 0,
          duplicateJobs: 0,
          failedScans: 0,
        },
        sources: [],
        scans: [],
        errors: [],
        users: [],
        settings: {
          autoScan: false,
          cron: '0 3 * * *',
          timezone: 'Asia/Kolkata',
          maxConcurrency: 5,
          maxRetries: 3,
          timeoutMs: 30000,
        },
        offline: true,
        errorMessage: err?.message || 'Failed to load recruitment sources from backend API.',
      };
    }
  },

  async createAdminJob(payload) {
    const res = await api.post('/recruitment/admin/jobs', payload, { timeout: 8000 });
    return res?.data;
  },

  async updateAdminJob(jobId, payload) {
    const res = await api.patch(`/recruitment/admin/jobs/${encodeURIComponent(jobId)}`, payload, { timeout: 8000 });
    return res?.data;
  },

  async createAdminCompany(payload) {
    const res = await api.post('/recruitment/admin/companies', payload, { timeout: 10000 });
    return res?.data;
  },

  async updateAdminCompany(companyId, payload) {
    const res = await api.patch(`/recruitment/admin/companies/${encodeURIComponent(companyId)}`, payload, { timeout: 8000 });
    return res?.data;
  },

  async getAdminUsers() {
    const res = await api.get('/recruitment/admin/users', { timeout: 45000 });
    return Array.isArray(res?.data?.users) ? res.data.users : [];
  },

  async updateAdminUser(uid, payload) {
    const res = await api.patch(`/recruitment/admin/users/${encodeURIComponent(uid)}`, payload, { timeout: 6000 });
    return res?.data;
  },

  async triggerScan(payload) {
    const res = await api.post('/recruitment/admin/scan', payload, { timeout: 15000 });
    return res?.data;
  },

  async getScanProgress(scanId) {
    const res = await api.get(`/recruitment/admin/scans/${encodeURIComponent(scanId)}`, { timeout: 5000 });
    return res?.data;
  },

  async pauseScan(scanId) {
    const res = await api.post(`/recruitment/admin/scans/${encodeURIComponent(scanId)}/pause`, {}, { timeout: 5000 });
    return res?.data;
  },

  async resumeScan(scanId) {
    const res = await api.post(`/recruitment/admin/scans/${encodeURIComponent(scanId)}/resume`, {}, { timeout: 5000 });
    return res?.data;
  },

  async cancelScan(scanId) {
    const res = await api.post(`/recruitment/admin/scans/${encodeURIComponent(scanId)}/cancel`, {}, { timeout: 5000 });
    return res?.data;
  },

  async retryFailedScans() {
    const res = await api.post('/recruitment/admin/errors/retry', {}, { timeout: 15000 });
    return res?.data;
  },

  async discoverCompanies(payload) {
    const res = await api.post('/recruitment/admin/discover', payload, { timeout: 20000 });
    return res?.data;
  },

  async autoFindLogos(payload) {
    const res = await api.post('/recruitment/admin/logos/auto-find', payload, { timeout: 15000 });
    return res?.data;
  },

  async bulkParseJobs(payload) {
    const res = await api.post('/recruitment/admin/jobs/bulk-parse', payload, { timeout: 20000 });
    return res?.data;
  },

  async getAdminPricing() {
    try {
      const res = await api.get('/recruitment/admin/pricing', { timeout: 6000 });
      return res?.data || { originalPrice: 299, sellingPrice: 59, coupons: [] };
    } catch {
      return { originalPrice: 299, sellingPrice: 59, coupons: [] };
    }
  },

  async updateAdminPricing(payload) {
    const res = await api.put('/recruitment/admin/pricing', payload, { timeout: 6000 });
    return res?.data;
  },

  async createAdminCoupon(payload) {
    const res = await api.post('/recruitment/admin/coupons', payload, { timeout: 6000 });
    return res?.data;
  },

  async deleteAdminCoupon(code) {
    const res = await api.delete(`/recruitment/admin/coupons/${encodeURIComponent(code)}`, { timeout: 6000 });
    return res?.data;
  },

  async getScraperSettings() {
    try {
      const res = await api.get('/recruitment/admin/scraper-settings', { timeout: 6000 });
      return res?.data || { scraperSource: 'none', hasScraperAccount: false, groqSource: 'none', hasGroqKey: false };
    } catch {
      return { scraperSource: 'none', hasScraperAccount: false, groqSource: 'none', hasGroqKey: false };
    }
  },

  async updateScraperSettings(payload) {
    const res = await api.put('/recruitment/admin/scraper-settings', payload, { timeout: 6000 });
    return res?.data;
  },

  async toggleSource(sourceId, enabled) {
    const res = await api.patch(`/recruitment/admin/sources/${encodeURIComponent(sourceId)}`, { enabled }, { timeout: 6000 });
    return res?.data;
  },

  async testSource(sourceId) {
    const res = await api.post(`/recruitment/admin/sources/${encodeURIComponent(sourceId)}/test`, {}, { timeout: 15000 });
    return res?.data;
  },

  async getAdminAnalytics() {
    try {
      const res = await api.get('/recruitment/admin/analytics', { timeout: 45000 });
      return res?.data || null;
    } catch {
      return null;
    }
  },

  async getSuggestions(q) {
    try {
      const res = await api.get('/recruitment/suggestions', { params: { q }, timeout: 3000 });
      return res?.data || { titles: [], companies: [], skills: [], locations: [] };
    } catch {
      return { titles: [], companies: [], skills: [], locations: [] };
    }
  },

  async saveSearchAlert(name, filters) {
    const res = await api.post('/recruitment/saved-searches', { name, filters }, { timeout: 5000 });
    return res?.data;
  },

  async updateAdminSettings(payload) {
    const res = await api.patch('/recruitment/admin/settings', payload, { timeout: 15000 });
    return res?.data;
  },
};

export default recruitmentService;
