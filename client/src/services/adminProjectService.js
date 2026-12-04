import api from './api';

export const adminProjectService = {
  async getOverview() {
    try {
      const res = await api.get('/admin/project/overview', { timeout: 8000 });
      return { ...(res?.data || {}), offline: false };
    } catch {
      return { system: { integrations: {}, museTalk: { available: false, status: 'offline' } }, recruitment: {}, interviews: {}, users: {}, offline: true };
    }
  },

  async getKnowledgeStats() {
    try {
      const res = await api.get('/admin/knowledge/stats', { timeout: 6000 });
      return res?.data || null;
    } catch {
      return null;
    }
  },

  async getKnowledgeSources() {
    try {
      const res = await api.get('/admin/knowledge/sources', { timeout: 6000 });
      return Array.isArray(res?.data?.sources) ? res.data.sources : Array.isArray(res?.data) ? res.data : [];
    } catch {
      return [];
    }
  },

  async triggerKnowledgeIngest() {
    const res = await api.post('/admin/knowledge/ingest', {}, { timeout: 30000 });
    return res?.data;
  },

  async syncKnowledgeFirestore() {
    const res = await api.post('/admin/knowledge/sync-firestore', {}, { timeout: 30000 });
    return res?.data;
  },

  async reindexTrainingData() {
    const res = await api.post('/admin/knowledge/reindex', {}, { timeout: 30000 });
    return res?.data;
  },

  async getAptitudeCategories() {
    try {
      const res = await api.get('/aptitude/categories', { timeout: 6000 });
      return Array.isArray(res?.data?.categories) ? res.data.categories : Array.isArray(res?.data) ? res.data : [];
    } catch {
      return [];
    }
  },
};

export default adminProjectService;
