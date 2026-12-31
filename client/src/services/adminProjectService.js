import api from './api';

export const adminProjectService = {
  async getOverview({ fresh = false } = {}) {
    const res = await api.get('/admin/project/overview', {
      params: fresh ? { fresh: '1' } : undefined,
      timeout: 45000,
    });
    return { ...(res?.data || {}), offline: false };
  },

  async getKnowledgeStats() {
    const res = await api.get('/admin/knowledge/stats', { timeout: 45000 });
    return res?.stats || res?.data?.stats || res?.data || null;
  },

  async getKnowledgeSources() {
    const res = await api.get('/admin/knowledge/sources', { timeout: 45000 });
    if (Array.isArray(res?.sources)) return res.sources;
    if (Array.isArray(res?.data?.sources)) return res.data.sources;
    if (Array.isArray(res?.data)) return res.data;
    return [];
  },

  async triggerKnowledgeIngest() {
    const res = await api.post('/admin/knowledge/ingest', {}, { timeout: 30000 });
    return res?.data || res;
  },

  async syncKnowledgeFirestore() {
    const res = await api.post('/admin/knowledge/sync-firestore', {}, { timeout: 30000 });
    return res?.data || res;
  },

  async reindexTrainingData() {
    const res = await api.post('/admin/knowledge/reindex', {}, { timeout: 30000 });
    return res?.data || res;
  },

  async getAptitudeCategories() {
    const res = await api.get('/aptitude/categories', { timeout: 45000 });
    if (Array.isArray(res?.data?.categories)) return res.data.categories;
    if (Array.isArray(res?.data)) return res.data;
    if (Array.isArray(res?.categories)) return res.categories;
    return [];
  },
};

export default adminProjectService;
