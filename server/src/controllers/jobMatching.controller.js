import { ResumeIntelligenceService } from '../services/jobMatching/resumeIntelligence.service.js';
import { JobIntelligenceService, clearNormalizedJobsCache } from '../services/jobMatching/jobIntelligence.service.js';
import { buildInterviewPrepBrief, MatchingEngineService, scoreCandidateForJob } from '../services/jobMatching/matchingEngine.service.js';
import { buildJobSpecificInterviewPlan, evaluateInterviewPrepAnswer } from '../services/jobMatching/interviewPrep.service.js';
import { ApplicationTrackerService } from '../services/jobMatching/applicationTracker.service.js';
import { GmailIntelligenceService } from '../services/jobMatching/gmailIntelligence.service.js';
import { CareerAnalyticsService } from '../services/jobMatching/careerAnalytics.service.js';
import { computeAggregateSkillGaps } from '../services/recruitment/jobMatcher.service.js';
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
    const recs = Array.isArray(result?.recommendations) ? result.recommendations : [];
    const aggregateSkillGaps = computeAggregateSkillGaps(
      recs.map((r) => ({ matchPercentage: r.matchScore ?? r.matchPercentage ?? 0, missingSkills: r.missingSkills || [], eligibilityStatus: r.eligibilityStatus || 'eligible' }))
    );
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json({ success: true, data: { ...result, aggregateSkillGaps } });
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
    const data = await ApplicationTrackerService.queryApplications(req.user.uid, req.query || {});
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
};

export const handleFollowUpDraft = async (req, res, next) => {
  try {
    const { jobId } = req.params;
    const apps = await MatchingEngineService.listApplications(req.user.uid);
    const application = (apps || []).find((a) => a.jobId === jobId) || { jobId, ...(req.body || {}) };
    const candidate = (await ResumeIntelligenceService.getCandidateProfile(req.user.uid)) || {};
    const draft = await ApplicationTrackerService.generateFollowUpDraft({
      application,
      candidate,
      tone: req.body?.tone || 'professional',
    });
    return res.status(200).json({ success: true, data: draft });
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
    const [legacyAnalytics, institutionAnalytics] = await Promise.all([
      MatchingEngineService.getAdminAnalytics(),
      CareerAnalyticsService.getInstitutionAnalytics(),
    ]);
    return res.status(200).json({ success: true, data: { ...legacyAnalytics, institution: institutionAnalytics } });
  } catch (err) {
    return next(err);
  }
};

export const handleCandidateAnalytics = async (req, res, next) => {
  try {
    const analytics = await CareerAnalyticsService.getCandidateAnalytics(req.user.uid, {
      rangeDays: req.query?.rangeDays,
    });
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
    clearNormalizedJobsCache();
    const jobs = await JobIntelligenceService.getActiveNormalizedJobs({ forceRefresh: true });
    return res.status(200).json({ success: true, data: { reprocessedCount: jobs.length } });
  } catch (err) {
    return next(err);
  }
};

export const handleInterviewPrepBrief = async (req, res, next) => {
  try {
    const { job = {}, candidateProfile = null, includeNetworkResearch = false } = req.body || {};
    const candidate = candidateProfile || (await ResumeIntelligenceService.getCandidateProfile(req.user.uid)) || {};
    const preferences = (await ResumeIntelligenceService.getPreferences(req.user.uid)) || {};
    const matchResult = await scoreCandidateForJob({ candidate, preferences, job });
    const brief = await buildJobSpecificInterviewPlan({
      candidate,
      job,
      matchResult,
      includeNetworkResearch: Boolean(includeNetworkResearch),
    });
    return res.status(200).json({ success: true, data: brief });
  } catch (err) {
    return next(err);
  }
};

export const handleEvaluateInterviewPrepAnswer = async (req, res, next) => {
  try {
    const { question = '', answer = '', expectedTopics = [], roleTitle = 'Software Engineer' } = req.body || {};
    if (!String(answer).trim()) {
      return res.status(400).json({ success: false, error: { message: 'Answer text is required.' } });
    }
    const evaluation = await evaluateInterviewPrepAnswer({ question, answer, expectedTopics, roleTitle });
    return res.status(200).json({ success: true, data: evaluation });
  } catch (err) {
    return next(err);
  }
};

export const handleGmailStatus = async (req, res, next) => {
  try {
    return res.status(200).json({ success: true, data: GmailIntelligenceService.getStatus(req.user.uid) });
  } catch (err) {
    return next(err);
  }
};

export const handleGmailAuthUrl = async (req, res, next) => {
  try {
    const includeCalendar = req.query?.includeCalendar === 'true';
    return res.status(200).json({
      success: true,
      data: GmailIntelligenceService.getAuthorizationUrl(req.user.uid, { includeCalendar }),
    });
  } catch (err) {
    return next(err);
  }
};

export const handleGmailDisconnect = async (req, res, next) => {
  try {
    const result = await GmailIntelligenceService.disconnectAccount(req.user.uid);
    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
};

export const handleGmailAnalyzeBatch = async (req, res, next) => {
  try {
    const { emails = [], autoApplyHighConfidence = false } = req.body || {};
    const result = await GmailIntelligenceService.processEmailsBatch(req.user.uid, emails, {
      autoApplyHighConfidence: Boolean(autoApplyHighConfidence),
    });
    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
};

export const handleGmailDraft = async (req, res, next) => {
  try {
    const { type = 'recruiter_reply', application = {} } = req.body || {};
    const candidate = (await ResumeIntelligenceService.getCandidateProfile(req.user.uid)) || {};
    const draft = GmailIntelligenceService.buildCommunicationDraft({ type, application, candidate });
    return res.status(200).json({ success: true, data: draft });
  } catch (err) {
    return next(err);
  }
};
