import { ResumeIntelligenceService } from '../services/jobMatching/resumeIntelligence.service.js';
import { JobIntelligenceService } from '../services/jobMatching/jobIntelligence.service.js';
import { MatchingEngineService } from '../services/jobMatching/matchingEngine.service.js';
import { jobMatchingDb } from '../services/jobMatching/jobMatchingDb.service.js';

export const handleParseResume = async (req, res, next) => {
  try {
    const { rawText = '', mimeType = 'text/plain', fileBase64 = '' } = req.body || {};
    const buffer = fileBase64 ? Buffer.from(fileBase64, 'base64') : null;
    const parsed = await ResumeIntelligenceService.parseUploadedResume({ buffer, mimeType, rawText });
    return res.status(200).json({ success: true, data: parsed });
  } catch (err) {
    return next(err);
  }
};

export const handleImportSkillVerseResume = async (req, res, next) => {
  try {
    const imported = await ResumeIntelligenceService.importFromSkillVerseResume(req.user.uid);
    if (!imported) {
      return res.status(200).json({
        success: true,
        data: {
          found: false,
          message: 'No cloud resume found in Resume Builder. Checked local drafts or upload a PDF/DOCX.',
        },
      });
    }
    return res.status(200).json({ success: true, data: { found: true, ...imported } });
  } catch (err) {
    return next(err);
  }
};

export const handleGetProfile = async (req, res, next) => {
  try {
    const [profile, preferences] = await Promise.all([
      ResumeIntelligenceService.getCandidateProfile(req.user.uid),
      ResumeIntelligenceService.getPreferences(req.user.uid),
    ]);
    return res.status(200).json({ success: true, data: { profile, preferences } });
  } catch (err) {
    return next(err);
  }
};

export const handleSaveProfile = async (req, res, next) => {
  try {
    const saved = await ResumeIntelligenceService.saveCandidateProfile(req.user.uid, req.body);
    return res.status(200).json({ success: true, data: { profile: saved } });
  } catch (err) {
    return next(err);
  }
};

export const handleDeleteProfile = async (req, res, next) => {
  try {
    const preserveSaved = req.query?.preserveSaved === 'true';
    const result = preserveSaved
      ? await jobMatchingDb.clearMatchingSession(req.user.uid)
      : await jobMatchingDb.deleteUserRecords(req.user.uid);
    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
};

export const handleSavePreferences = async (req, res, next) => {
  try {
    const prefs = await ResumeIntelligenceService.savePreferences(req.user.uid, req.body);
    return res.status(200).json({ success: true, data: { preferences: prefs } });
  } catch (err) {
    return next(err);
  }
};

export const handleGetRecommendations = async (req, res, next) => {
  try {
    const q = req.query || {};
    const filters = {
      keyword: q.keyword ? String(q.keyword) : '',
      workMode: q.workMode ? String(q.workMode) : '',
      employmentType: q.employmentType ? String(q.employmentType) : '',
      experienceLevel: q.experienceLevel ? String(q.experienceLevel) : '',
      location: q.location ? String(q.location) : '',
      company: q.company ? String(q.company) : '',
      industry: q.industry ? String(q.industry) : '',
      visaSponsorship: q.visaSponsorship === 'true',
      minMatchScore: q.minMatchScore ? Number(q.minMatchScore) : 0,
      sortBy: q.sortBy ? String(q.sortBy) : 'matchScore',
      skills: q.skills ? String(q.skills).split(',').map((s) => s.trim()).filter(Boolean) : [],
    };
    const nlQuery = q.nlQuery ? String(q.nlQuery) : '';
    const result = await MatchingEngineService.getRecommendationsForUser(req.user.uid, { filters, nlQuery });
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
};

export const handleRecordFeedback = async (req, res, next) => {
  try {
    const fb = await MatchingEngineService.recordFeedback(req.user.uid, req.body);
    return res.status(200).json({ success: true, data: fb });
  } catch (err) {
    return next(err);
  }
};

export const handleResetPersonalization = async (req, res, next) => {
  try {
    const result = await MatchingEngineService.resetPersonalization(req.user.uid);
    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
};

export const handleListApplications = async (req, res, next) => {
  try {
    const applications = await MatchingEngineService.listApplications(req.user.uid);
    return res.status(200).json({ success: true, data: { applications } });
  } catch (err) {
    return next(err);
  }
};

export const handleUpsertApplication = async (req, res, next) => {
  try {
    const app = await MatchingEngineService.upsertApplication(req.user.uid, req.body);
    return res.status(200).json({ success: true, data: { application: app } });
  } catch (err) {
    return next(err);
  }
};

export const handleListNotifications = async (req, res, next) => {
  try {
    const notifications = await MatchingEngineService.listNotifications(req.user.uid);
    return res.status(200).json({ success: true, data: { notifications } });
  } catch (err) {
    return next(err);
  }
};

export const handleMarkNotificationRead = async (req, res, next) => {
  try {
    const updated = await MatchingEngineService.markNotificationRead(req.user.uid, req.params.notifId);
    return res.status(200).json({ success: true, data: { notification: updated } });
  } catch (err) {
    return next(err);
  }
};

// Admin Controls
export const handleAdminAnalytics = async (req, res, next) => {
  try {
    const analytics = await MatchingEngineService.getAdminAnalytics();
    return res.status(200).json({ success: true, data: analytics });
  } catch (err) {
    return next(err);
  }
};

export const handleAdminUpdateConfig = async (req, res, next) => {
  try {
    const config = await jobMatchingDb.saveConfig(req.body);
    return res.status(200).json({ success: true, data: { config } });
  } catch (err) {
    return next(err);
  }
};

export const handleAdminReprocessJobs = async (req, res, next) => {
  try {
    const jobs = await JobIntelligenceService.getActiveNormalizedJobs();
    return res.status(200).json({ success: true, data: { reprocessedCount: jobs.length } });
  } catch (err) {
    return next(err);
  }
};
