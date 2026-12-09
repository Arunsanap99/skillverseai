import api from './api';

const BASE = '/job-matching';

export const jobMatchingApi = {
  async parseResume(payload) {
    const res = await api.post(`${BASE}/resume/parse`, payload);
    return res?.data;
  },
  async importSkillVerseResume() {
    const res = await api.post(`${BASE}/resume/import-skillverse`);
    return res?.data;
  },
  async getProfile() {
    const res = await api.get(`${BASE}/profile`);
    return res?.data;
  },
  async saveProfile(profile) {
    const res = await api.put(`${BASE}/profile`, profile);
    return res?.data?.profile;
  },
  async deleteProfile() {
    const res = await api.delete(`${BASE}/profile`);
    return res?.data;
  },
  async clearSessionProfile() {
    const res = await api.delete(`${BASE}/profile?preserveSaved=true`);
    return res?.data;
  },
  async savePreferences(preferences) {
    const res = await api.put(`${BASE}/preferences`, preferences);
    return res?.data?.preferences;
  },
  async getRecommendations(params = {}) {
    const res = await api.get(`${BASE}/recommendations`, { params: { ...params, _t: Date.now() } });
    return res?.data;
  },
  async recordFeedback(payload) {
    const res = await api.post(`${BASE}/feedback`, payload);
    return res?.data;
  },
  async resetPersonalization() {
    const res = await api.delete(`${BASE}/feedback`);
    return res?.data;
  },
  async listApplications() {
    const res = await api.get(`${BASE}/applications`);
    return res?.data?.applications || [];
  },
  async upsertApplication(payload) {
    const res = await api.put(`${BASE}/applications`, payload);
    return res?.data?.application;
  },
  async listNotifications() {
    const res = await api.get(`${BASE}/notifications`);
    return res?.data?.notifications || [];
  },
  async markNotificationRead(notifId) {
    const res = await api.patch(`${BASE}/notifications/${notifId}/read`);
    return res?.data?.notification;
  },
  async getAdminAnalytics() {
    const res = await api.get(`${BASE}/admin/analytics`);
    return res?.data;
  },
  async updateAdminConfig(patch) {
    const res = await api.patch(`${BASE}/admin/config`, patch);
    return res?.data?.config;
  },
  async reprocessJobs() {
    const res = await api.post(`${BASE}/admin/reprocess`);
    return res?.data;
  },
};
