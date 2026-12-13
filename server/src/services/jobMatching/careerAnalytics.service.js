import { ResumeIntelligenceService } from './resumeIntelligence.service.js';
import { JobIntelligenceService } from './jobIntelligence.service.js';
import { MatchingEngineService } from './matchingEngine.service.js';
import { normalizeApplicationStatus } from './applicationTracker.service.js';
import { jobMatchingDb, JM_COLLECTIONS } from './jobMatchingDb.service.js';

const safeRate = (numerator, denominator) => {
  if (!denominator || denominator <= 0) return { rate: null, numerator: 0, denominator: 0, insufficientSample: true };
  return {
    rate: Number(((numerator / denominator) * 100).toFixed(1)),
    numerator,
    denominator,
    insufficientSample: false,
  };
};

const countBy = (items, getter, limit = 10) => {
  const map = new Map();
  for (const item of items) {
    const raw = getter(item);
    const list = Array.isArray(raw) ? raw : [raw];
    for (const v of list) {
      const key = String(v || '').trim();
      if (!key) continue;
      map.set(key, (map.get(key) || 0) + 1);
    }
  }
  return Array.from(map.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([label, count]) => ({ label, count }));
};

export class CareerAnalyticsService {
  static async getCandidateAnalytics(uid, { rangeDays = 90 } = {}) {
    const cutoffMs = Date.now() - Math.max(1, Number(rangeDays) || 90) * 86400000;

    const [profile, applications, activeJobs] = await Promise.all([
      ResumeIntelligenceService.getCandidateProfile(uid),
      jobMatchingDb.listByUser(JM_COLLECTIONS.jobApplications, uid, 300),
      JobIntelligenceService.getActiveNormalizedJobs(),
    ]);

    let matchSummary = { totalEvaluated: 0, eligibleCount: 0, relevantCount: 0, missingMandatorySkills: [] };
    if (profile && (profile.explicitSkills?.length || profile.skills?.length)) {
      const rec = await MatchingEngineService.getRecommendationsForUser(uid, {}).catch(() => null);
      if (rec) {
        const items = rec.matches || rec.recommendations || rec.items || [];
        matchSummary = {
          totalEvaluated: items.length,
          eligibleCount: items.filter((r) => r.eligibilityStatus !== 'FAIL' && r.eligibilityStatus !== 'Ineligible').length,
          relevantCount: items.filter((r) => Number(r.matchScore || 0) >= 50).length,
          missingMandatorySkills: (rec.aggregateSkillGaps || rec.skillGaps || []).slice(0, 10),
        };
      }
    }

    const windowedApps = (applications || []).filter((a) => {
      const ts = new Date(a.updatedAt || a.createdAt || 0).getTime();
      return !ts || ts >= cutoffMs;
    });

    const statuses = windowedApps.map((a) => normalizeApplicationStatus(a.normalizedStatus || a.status));
    const savedCount = statuses.filter((s) => s === 'saved' || s === 'interested').length;
    const submittedApps = windowedApps.filter((a) =>
      [
        'applied',
        'assessment_scheduled',
        'assessment_completed',
        'interview_scheduled',
        'interviewing',
        'interview_completed',
        'offer_received',
        'accepted',
        'rejected',
      ].includes(normalizeApplicationStatus(a.normalizedStatus || a.status))
    );

    const assessments = submittedApps.filter((a) =>
      ['assessment_scheduled', 'assessment_completed', 'interview_scheduled', 'interviewing', 'interview_completed', 'offer_received', 'accepted'].includes(
        normalizeApplicationStatus(a.normalizedStatus || a.status)
      )
    ).length;
    const interviews = submittedApps.filter((a) =>
      ['interview_scheduled', 'interviewing', 'interview_completed', 'offer_received', 'accepted'].includes(
        normalizeApplicationStatus(a.normalizedStatus || a.status)
      )
    ).length;
    const offers = submittedApps.filter((a) =>
      ['offer_received', 'accepted'].includes(normalizeApplicationStatus(a.normalizedStatus || a.status))
    ).length;
    const rejections = submittedApps.filter((a) => normalizeApplicationStatus(a.normalizedStatus || a.status) === 'rejected').length;

    const responseDurations = submittedApps
      .filter((a) => a.appliedAt && a.updatedAt && a.updatedAt !== a.appliedAt)
      .map((a) => (new Date(a.updatedAt).getTime() - new Date(a.appliedAt).getTime()) / 86400000)
      .filter((d) => d >= 0 && d <= 180);

    const averageResponseDays = responseDurations.length
      ? Number((responseDurations.reduce((s, d) => s + d, 0) / responseDurations.length).toFixed(1))
      : null;

    const observedFacts = {
      rangeDays: Number(rangeDays) || 90,
      hasVerifiedProfile: Boolean(profile),
      totalDiscoveredJobs: activeJobs.length,
      eligibleJobs: matchSummary.eligibleCount,
      relevantJobs: matchSummary.relevantCount,
      savedJobs: savedCount,
      totalApplications: windowedApps.length,
      submittedApplications: submittedApps.length,
      rejectionCount: rejections,
      averageResponseDays,
      conversionRates: {
        applicationResponseRate: safeRate(assessments + interviews + offers, submittedApps.length),
        assessmentConversionRate: safeRate(assessments, submittedApps.length),
        interviewConversionRate: safeRate(interviews, submittedApps.length),
        offerConversionRate: safeRate(offers, submittedApps.length),
      },
      roleOpportunities: countBy(activeJobs, (j) => j.title, 8),
      companyOpportunities: countBy(activeJobs, (j) => j.companyName || j.company, 8),
      locationOpportunities: countBy(activeJobs, (j) => j.location || j.country, 8),
      experienceDistribution: countBy(activeJobs, (j) => j.experienceLevel || 'unspecified', 6),
      sourcePerformance: countBy(activeJobs, (j) => j.source || j.atsProvider || 'direct', 8),
      frequentlyRequestedSkills: countBy(activeJobs, (j) => j.skills || [], 12),
      missingMandatorySkills: matchSummary.missingMandatorySkills,
    };

    const topMissing = (matchSummary.missingMandatorySkills || []).slice(0, 5).map((g) => g.skill || g);
    const readinessIndicators = {
      profileReady: Boolean(profile && (profile.explicitSkills?.length || profile.skills?.length)),
      eligibleRatioPercent:
        matchSummary.totalEvaluated > 0
          ? Number(((matchSummary.eligibleCount / matchSummary.totalEvaluated) * 100).toFixed(1))
          : null,
      note: 'Readiness indicators reflect observed profile coverage and job eligibility — not placement guarantees.',
    };

    const recommendations = {
      prioritizedSkillsToLearn: topMissing.map((skill, idx) => ({
        skill,
        priority: idx < 2 ? 'high' : 'medium',
        suggestedAction: `Build a small production-style module using ${skill} and practice 2 interview scenarios.`,
      })),
      weeklySummary: profile
        ? `Evaluated ${matchSummary.eligibleCount} eligible roles. Focus on ${topMissing.slice(0, 3).join(', ') || 'interview readiness'} to improve role coverage.`
        : 'Upload a valid resume to unlock personalized role readiness and missing skill analytics.',
    };

    return {
      observedFacts,
      readinessIndicators,
      recommendations,
      generatedAt: new Date().toISOString(),
    };
  }

  static async getInstitutionAnalytics() {
    const [profiles, applications, activeJobs] = await Promise.all([
      jobMatchingDb.listAll(JM_COLLECTIONS.candidateProfiles, 500),
      jobMatchingDb.listAll(JM_COLLECTIONS.jobApplications, 1000),
      JobIntelligenceService.getActiveNormalizedJobs(),
    ]);

    const statusCounts = {};
    for (const a of applications) {
      const st = normalizeApplicationStatus(a.normalizedStatus || a.status);
      statusCounts[st] = (statusCounts[st] || 0) + 1;
    }

    return {
      privacyNotice: 'Aggregated institution-level analytics only. Personal candidate resumes are excluded.',
      totalCandidateProfiles: profiles.length,
      totalApplicationsTracked: applications.length,
      applicationStatusBreakdown: statusCounts,
      activeJobsCount: activeJobs.length,
      sourceBreakdown: countBy(activeJobs, (j) => j.source || j.atsProvider || 'direct', 15),
      topRequestedSkills: countBy(activeJobs, (j) => j.skills || [], 15),
      generatedAt: new Date().toISOString(),
    };
  }
}
