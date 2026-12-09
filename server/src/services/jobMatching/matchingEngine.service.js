import crypto from 'crypto';
import {
  computeRoleSimilarity,
  cosineSimilarity,
  extractSkillsFromText,
  findTransferableMatch,
  normalizeSkillList,
} from './skillTaxonomy.service.js';
import { JM_COLLECTIONS, jobMatchingDb } from './jobMatchingDb.service.js';
import { JobIntelligenceService } from './jobIntelligence.service.js';
import { ResumeIntelligenceService } from './resumeIntelligence.service.js';

export function classifyMatchBand(score) {
  if (score >= 90) return 'Excellent Match';
  if (score >= 75) return 'Strong Match';
  if (score >= 60) return 'Potential Match';
  if (score >= 10) return 'Growth Opportunity';
  return 'Low Match';
}

export function evaluateEligibility({ candidate = {}, preferences = {}, job = {} }) {
  const blockers = [];
  const warnings = [];
  const candExp = Number(candidate.yearsOfExperience || 0);
  const candSkills = normalizeSkillList(candidate.skills || []);
  const candSet = new Set(candSkills.map((s) => s.toLowerCase()));
  const mandatory = job.mandatorySkills || [];

  if (!job.isActive) {
    blockers.push('Job posting is expired or closed.');
  }

  if (job.minExperience !== null && job.minExperience !== undefined) {
    if (job.minExperience - candExp >= 1.5) {
      blockers.push(`Requires ${job.minExperience}+ years of experience (profile has ${candExp}).`);
    } else if (candExp < job.minExperience) {
      warnings.push(`Slightly below ${job.minExperience}+ years experience requirement.`);
    }
  }

  let matchedMand = 0;
  for (const s of mandatory) {
    if (candSet.has(s.toLowerCase()) || findTransferableMatch(s, candSet)) {
      matchedMand++;
    }
  }
  if (mandatory.length >= 3 && matchedMand === 0 && candSkills.length > 0) {
    blockers.push('None of the mandatory skills match your current profile.');
  } else if (mandatory.length > 0 && matchedMand / mandatory.length < 0.35 && candSkills.length > 0) {
    warnings.push('Missing several mandatory technical skills.');
  }

  const strict = preferences.strictFilters || {};
  if (strict.workMode && Array.isArray(preferences.workModes) && preferences.workModes.length > 0) {
    if (!preferences.workModes.map((w) => w.toLowerCase()).includes(job.workMode)) {
      blockers.push(`Work mode (${job.workMode}) does not match strict preference.`);
    }
  }
  if (strict.employmentType && Array.isArray(preferences.employmentTypes) && preferences.employmentTypes.length > 0) {
    if (!preferences.employmentTypes.map((e) => e.toLowerCase()).includes(job.employmentType)) {
      blockers.push(`Employment type (${job.employmentType}) does not match strict preference.`);
    }
  }
  if (strict.visa && preferences.requiresVisaSponsorship && job.isInternational && !job.visaSponsorship) {
    blockers.push('International role does not state visa sponsorship.');
  }
  if (strict.location && Array.isArray(preferences.preferredLocations) && preferences.preferredLocations.length > 0 && !job.isRemote) {
    const locMatch = preferences.preferredLocations.some((l) => job.location.toLowerCase().includes(l.toLowerCase()));
    if (!locMatch) blockers.push(`Location (${job.location}) outside strict preferred locations.`);
  }

  if (candSkills.length === 0 && !candidate.currentRole && (candidate.projects || []).length === 0) {
    return { status: 'Insufficient Information', blockers, warnings: ['Complete your profile or upload a resume for accurate eligibility.'] };
  }
  if (blockers.length > 0) {
    return { status: 'Ineligible', blockers, warnings };
  }
  if (warnings.length > 0) {
    return { status: 'Potentially Eligible', blockers, warnings };
  }
  return { status: 'Eligible', blockers, warnings };
}

function buildSkillGapRoadmap(missingMandatory = [], missingPreferred = [], jobTitle = '') {
  const prioritized = [
    ...missingMandatory.map((s) => ({ skill: s, priority: 'High (Mandatory)' })),
    ...missingPreferred.map((s) => ({ skill: s, priority: 'Medium (Preferred)' })),
  ].slice(0, 6);

  return prioritized.map(({ skill, priority }) => {
    const lower = skill.toLowerCase();
    let moduleLink = '/app/learning/study-assistant';
    let moduleLabel = 'Study Assistant';
    let duration = '1–2 weeks';
    if (lower.includes('algorithm') || lower.includes('data structure')) {
      moduleLink = '/app/learning/dsa-platform';
      moduleLabel = 'DSA Practice';
      duration = '3–6 weeks';
    } else if (lower.includes('react') || lower.includes('node') || lower.includes('python') || lower.includes('java') || lower.includes('sql')) {
      moduleLink = '/app/career/project-workspace';
      moduleLabel = 'Guided Projects';
      duration = '2–4 weeks';
    }
    return {
      skill,
      priority,
      whyItMatters: `Requested in ${jobTitle || 'this role'} to deliver core production tasks.`,
      topics: lower.includes('react')
        ? ['Hooks & State', 'Component Patterns', 'API Integration']
        : lower.includes('node') || lower.includes('express')
          ? ['REST Routing', 'Auth & Middleware', 'Error Handling']
          : lower.includes('sql') || lower.includes('mongo')
            ? ['Schema Design', 'Indexing & Queries', 'Transactions']
            : [`${skill} Fundamentals`, `${skill} Best Practices`, 'Production Testing'],
      estimatedDuration: duration,
      recommendedPractice: `Build 1 mini-project or complete 5 focused exercises using ${skill}.`,
      moduleLink,
      moduleLabel,
    };
  });
}

function inferDomainSkillsForRole(title = '') {
  const t = String(title || '').toLowerCase();
  if (/\b(marketing|growth|seo|brand|social)\b/.test(t)) return ['Campaign Analytics', 'SEO / SEM', 'Content Strategy', 'CRM Tools'];
  if (/\b(health|safety|hse|environmental)\b/.test(t)) return ['EHS Compliance', 'Risk Assessment', 'Safety Audits', 'Incident Reporting'];
  if (/\b(mechanic|hydraulic|cad|manufacturing|industrial)\b/.test(t)) return ['CAD / SolidWorks', 'Root Cause Analysis', 'Quality Assurance', 'Technical Documentation'];
  if (/\b(sales|account executive|business development)\b/.test(t)) return ['Pipeline Management', 'CRM (Salesforce)', 'Client Discovery', 'Negotiation'];
  if (/\b(finance|accounting|pricing|audit)\b/.test(t)) return ['Financial Modeling', 'Excel / SQL', 'Variance Analysis', 'Pricing Strategy'];
  if (/\b(software|developer|engineer|frontend|backend|full[\s-]?stack)\b/.test(t)) return ['Data Structures & Algorithms', 'Git', 'REST APIs', 'Unit Testing'];
  return ['Problem Solving', 'Stakeholder Communication', 'Documentation'];
}

function buildResumeOptimization({ candidate, job, matchedSkills, missingMandatory, missingPreferred = [] }) {
  const totalKeywords = Math.max(1, (job.mandatorySkills || []).length);
  const keywordCoveragePct = Math.round((matchedSkills.length / totalKeywords) * 100);
  const suggestions = [];
  const candSet = new Set((candidate.skills || []).map((s) => String(s).toLowerCase()));
  const fallbackDomainSkills =
    missingMandatory.length === 0 && missingPreferred.length === 0
      ? inferDomainSkillsForRole(job.title).filter((s) => !candSet.has(s.toLowerCase()))
      : [];
  const suggestedSkillsToAdd = [
    ...missingMandatory.slice(0, 6).map((skill) => ({
      skill,
      priority: 'High Impact',
      reason: `Core requirement for ${job.title}`,
    })),
    ...missingPreferred.slice(0, 4).map((skill) => ({
      skill,
      priority: 'Bonus',
      reason: `Preferred skill for ${job.title}`,
    })),
    ...fallbackDomainSkills.slice(0, 4).map((skill) => ({
      skill,
      priority: 'Role Skill',
      reason: `Key domain skill for ${job.title}`,
    })),
  ];
  const projectedBoostPct = Math.min(28, missingMandatory.length * 6 + missingPreferred.length * 3);

  if (missingMandatory.length > 0) {
    suggestions.push(
      `Learn & add these missing required skills for ${job.title}: ${missingMandatory.slice(0, 4).join(', ')} (only add once you have hands-on practice).`
    );
  }
  if (missingPreferred.length > 0) {
    suggestions.push(
      `Bonus skills to strengthen your resume: ${missingPreferred.slice(0, 3).join(', ')}.`
    );
  }
  if ((candidate.projects || []).length < 2) {
    suggestions.push('Add measurable project impact metrics (e.g., latency reduced, users served, test coverage) in Resume Builder.');
  }
  if (!candidate.summary) {
    suggestions.push(`Tailor a 2-sentence summary highlighting ${matchedSkills.slice(0, 4).join(', ') || 'your core stack'} for ${job.title}.`);
  }
  suggestions.push('Use standard section headings (Skills, Experience, Projects, Education) for clean ATS parsing.');

  const focusSkills = missingMandatory.slice(0, 2);
  const projectIdeas = focusSkills.length > 0
    ? [
        `Build a production-ready ${job.title} mini-project using ${focusSkills.join(' + ')} with automated unit tests and live deployment.`,
        `Contribute a documented feature or benchmark case study demonstrating ${focusSkills[0]} impact (latency, throughput, or accuracy).`,
      ]
    : [
        `Publish a clean architecture diagram and measurable performance metrics for your ${job.title}-aligned portfolio project.`,
      ];

  return {
    keywordCoveragePct,
    projectedBoostPct,
    presentRelevantSkills: matchedSkills,
    missingKeywords: missingMandatory,
    suggestedSkillsToAdd,
    projectIdeas,
    suggestions,
    resumeBuilderUrl: '/app/career/resume-builder',
    mockInterviewUrl: '/app/career/mock-interviews',
  };
}

export async function scoreCandidateForJob({ candidate = {}, preferences = {}, job = {}, config = null, feedbackSignals = [] }) {
  const cfg = config || (await jobMatchingDb.getConfig());
  const candSkills = normalizeSkillList(candidate.skills || []);
  const candSet = new Set(candSkills.map((s) => s.toLowerCase()));
  const candExp = Number(candidate.yearsOfExperience || 0);
  const isFresher = candExp < 1.5;

  const mandatory = job.mandatorySkills || [];
  const preferred = job.preferredSkills || [];

  const matchedSkills = [];
  const missingMandatorySkills = [];
  const missingPreferredSkills = [];
  const transferableSkills = [];

  for (const s of mandatory) {
    if (candSet.has(s.toLowerCase())) {
      matchedSkills.push(s);
    } else {
      const trans = findTransferableMatch(s, candSet);
      if (trans) transferableSkills.push({ required: s, candidateHas: trans });
      else missingMandatorySkills.push(s);
    }
  }
  for (const s of preferred) {
    if (candSet.has(s.toLowerCase())) matchedSkills.push(s);
    else if (!findTransferableMatch(s, candSet)) missingPreferredSkills.push(s);
  }

  const mandDenominator = Math.max(1, mandatory.length);
  const uniqueMatched = Array.from(new Set(matchedSkills));
  const mandCredit = uniqueMatched.filter((m) => mandatory.includes(m)).length + transferableSkills.length * 0.55;
  const mandScore = mandatory.length > 0 ? Math.min(1, mandCredit / mandDenominator) : (uniqueMatched.length > 0 ? 0.5 : 0);

  const prefCredit = uniqueMatched.filter((m) => preferred.includes(m)).length;
  const prefScore = preferred.length > 0 ? Math.min(1, prefCredit / preferred.length) : mandScore;

  const semanticSim = cosineSimilarity(candidate.embedding || [], job.embedding || []);
  const skillScore = Math.min(100, Math.round((mandScore * 0.75 + prefScore * 0.15 + semanticSim * 0.1) * 100));

  // Role & seniority compatibility
  const candidateRoles = [
    candidate.currentRole,
    ...(candidate.suitableRoles || []),
    ...(preferences.preferredRoles || []),
  ].filter(Boolean);
  const roleSim = computeRoleSimilarity(candidateRoles, job.title);
  const roleScore = Math.round(roleSim * 100);

  // Experience score
  let experienceScore = mandScore > 0 || roleSim >= 0.45 ? 65 : 0;
  let experienceGap = null;
  if (job.minExperience !== null && job.minExperience !== undefined) {
    if (candExp >= job.minExperience) {
      experienceScore = 100;
    } else {
      const gap = Number((job.minExperience - candExp).toFixed(1));
      experienceGap = `${gap} yr${gap === 1 ? '' : 's'} below minimum (${job.minExperience}+ yrs)`;
      experienceScore = Math.max(10, Math.round((candExp / Math.max(1, job.minExperience)) * 85));
    }
  }

  // Project relevance score (earned only when candidate has projects AND role/skill relevance)
  const projCount = (candidate.projects || []).length;
  const hasRelevance = mandScore > 0 || transferableSkills.length > 0 || roleSim >= 0.45;
  const projectScore = projCount > 0 ? (hasRelevance ? Math.min(100, 50 + projCount * 15 + Math.round(mandScore * 20)) : 15) : 0;

  const internScore = (candidate.internships || []).length > 0 ? (hasRelevance ? 90 : 20) : 0;
  const eduScore = (candidate.education || []).length > 0 || (candidate.certifications || []).length > 0 ? (hasRelevance ? 85 : 15) : 0;

  let rawWeighted = 0;
  if (isFresher) {
    const w = cfg.fresherWeights;
    rawWeighted =
      skillScore * w.technicalSkills +
      projectScore * w.projectRelevance +
      roleScore * w.roleCompatibility +
      internScore * w.internshipExperience +
      eduScore * w.educationAndCerts;
  } else {
    const w = cfg.experiencedWeights;
    rawWeighted =
      experienceScore * w.relevantExperience +
      skillScore * w.technicalSkills +
      roleScore * w.roleAndSeniority +
      projectScore * w.achievements +
      eduScore * w.certifications;
  }

  // Soft preference boost + fresher 0-2 yrs prioritization (never overrides mandatory eligibility)
  let prefBoost = 0;
  if (isFresher && job.minExperience !== null && job.minExperience !== undefined && job.minExperience <= 2) {
    prefBoost += 4;
  }
  if ((preferences.workModes || []).some((m) => m.toLowerCase() === job.workMode)) prefBoost += 3;
  if ((preferences.preferredLocations || []).some((l) => job.location.toLowerCase().includes(l.toLowerCase()))) prefBoost += 3;

  // Personalization signal adjustment
  let feedbackAdj = 0;
  for (const sig of feedbackSignals) {
    if (sig.company && sig.company.toLowerCase() === job.company.toLowerCase()) {
      if (sig.action === 'save' || sig.action === 'apply' || sig.action === 'thumbs_up') feedbackAdj += 3;
      if (sig.action === 'dismiss' || sig.action === 'thumbs_down') feedbackAdj -= 8;
    }
    if (sig.jobId === job.id && sig.action === 'dismiss') feedbackAdj -= 20;
  }

  const eligibility = evaluateEligibility({ candidate, preferences, job });
  let matchScore = Math.max(0, Math.min(100, Math.round(rawWeighted + prefBoost + feedbackAdj)));
  if (eligibility.status === 'Ineligible') {
    matchScore = Math.min(matchScore, 45);
  }
  if (candSkills.length >= 2 && uniqueMatched.length === 0 && transferableSkills.length === 0 && roleSim < 0.4) {
    matchScore = Math.min(matchScore, 28);
  }

  const reasons = [];
  if (uniqueMatched.length > 0) reasons.push(`Strong overlap in ${uniqueMatched.slice(0, 4).join(', ')}.`);
  if (transferableSkills.length > 0) {
    reasons.push(`Transferable skills: ${transferableSkills.map((t) => `${t.candidateHas} → ${t.required}`).slice(0, 2).join(', ')}.`);
  }
  if (roleScore >= 75) reasons.push(`Role aligns closely with your target (${job.title}).`);
  if (reasons.length === 0) reasons.push('Explores adjacent skills and career growth opportunities.');

  const challenges = [...eligibility.blockers, ...eligibility.warnings];
  if (missingMandatorySkills.length > 0) {
    challenges.push(`Missing mandatory skills: ${missingMandatorySkills.slice(0, 4).join(', ')}.`);
  }

  const unknownRequirements = [];
  if (job.minExperience === null) unknownRequirements.push('Experience range not stated in JD');
  if (!job.salaryText && !job.salaryMin) unknownRequirements.push('Salary not disclosed');
  if ((job.mandatorySkills || []).length === 0) unknownRequirements.push('Detailed skill list missing in JD');

  const dataConfidence = Math.max(
    35,
    100 - unknownRequirements.length * 15 - (candSkills.length === 0 ? 30 : 0)
  );

  const aiGuidance =
    eligibility.status === 'Ineligible'
      ? 'Eligibility Requirements Not Met'
      : eligibility.status === 'Eligible' && matchScore >= 70
        ? 'Apply Now'
        : 'Improve Skills First';

  return {
    jobId: job.id,
    job,
    matchScore,
    matchBand: classifyMatchBand(matchScore),
    eligibilityStatus: eligibility.status,
    aiGuidance,
    scoringWeights: isFresher ? cfg.fresherWeights : cfg.experiencedWeights,
    comparison: {
      requiredSkillsCount: mandatory.length,
      matchedSkillsCount: uniqueMatched.length,
      minExperience: job.minExperience,
      candidateExperience: candExp,
      candidateProjectsCount: projCount,
      candidateEducationCount: (candidate.education || []).length,
    },
    subScores: {
      skillScore,
      experienceScore,
      projectScore,
      roleScore,
      semanticScore: Math.round(semanticSim * 100),
    },
    matchedSkills: uniqueMatched,
    missingMandatorySkills,
    missingPreferredSkills,
    transferableSkills,
    experienceGap,
    reasons,
    challenges,
    unknownRequirements,
    dataConfidence,
    skillGapRoadmap: buildSkillGapRoadmap(missingMandatorySkills, missingPreferredSkills, job.title),
    resumeOptimization: buildResumeOptimization({
      candidate,
      job,
      matchedSkills: uniqueMatched,
      missingMandatory: missingMandatorySkills,
      missingPreferred: missingPreferredSkills,
    }),
  };
}

/**
 * Natural-language AI job search parser converting free text to validated structured filters.
 */
export function parseNaturalLanguageQuery(rawQuery = '') {
  const q = String(rawQuery || '').trim();
  const lower = q.toLowerCase();
  const skills = extractSkillsFromText(q);

  let workMode = null;
  if (/\bremote\b/i.test(lower)) workMode = 'remote';
  else if (/\bhybrid\b/i.test(lower)) workMode = 'hybrid';
  else if (/\bonsite|in-office\b/i.test(lower)) workMode = 'onsite';

  let experienceLevel = null;
  if (/\bfresher|entry[\s-]?level|0\s*yr/i.test(lower)) experienceLevel = 'fresher';
  else if (/\bintern(?:ship)?\b/i.test(lower)) experienceLevel = 'internship';
  else if (/\bsenior|lead|staff\b/i.test(lower)) experienceLevel = 'senior';
  else if (/\bjunior\b/i.test(lower)) experienceLevel = 'junior';

  let employmentType = null;
  if (/\binternship|intern\b/i.test(lower)) employmentType = 'internship';
  else if (/\bfull[\s-]?time\b/i.test(lower)) employmentType = 'full-time';
  else if (/\bpart[\s-]?time\b/i.test(lower)) employmentType = 'part-time';
  else if (/\bcontract\b/i.test(lower)) employmentType = 'contract';

  const visaSponsorship = /\bvisa|sponsor/i.test(lower) ? true : null;

  const locMatch = q.match(/\bin\s+([A-Za-z\s]{2,25}?)(?:\s+(?:for|with|requiring|$))/i);
  const location = locMatch ? locMatch[1].trim() : null;

  return {
    rawQuery: q,
    skills,
    workMode,
    experienceLevel,
    employmentType,
    visaSponsorship,
    location,
  };
}

export class MatchingEngineService {
  static async getRecommendationsForUser(uid, { filters = {}, nlQuery = '', extraJobs = null } = {}) {
    const [candidateRaw, preferences, config, feedbackSignals, activeJobs] = await Promise.all([
      ResumeIntelligenceService.getCandidateProfile(uid),
      ResumeIntelligenceService.getPreferences(uid),
      jobMatchingDb.getConfig(),
      jobMatchingDb.listByUser(JM_COLLECTIONS.matchingFeedback, uid, 100),
      JobIntelligenceService.getActiveNormalizedJobs({ extraJobs }),
    ]);

    const candidate = candidateRaw || { uid, skills: [], yearsOfExperience: 0, projects: [], internships: [], education: [] };
    const verifiedSkills = normalizeSkillList(candidate.skills || []);
    const hasVerifiedContent = verifiedSkills.length > 0 || Boolean(candidate.summary) || Boolean(candidate.currentRole);
    if (!candidateRaw || !candidate.confirmedByUser || !hasVerifiedContent) {
      return {
        candidate: candidateRaw || null,
        preferences,
        parsedQuery: null,
        requiresVerifiedResume: true,
        totalActiveJobs: activeJobs.length,
        totalMatches: 0,
        stats: { excellentCount: 0, strongCount: 0, eligibleCount: 0 },
        matches: [],
      };
    }

    const dismissedSet = new Set(
      (feedbackSignals || []).filter((f) => f.action === 'dismiss' && f.jobId).map((f) => f.jobId)
    );
    const parsedNL = nlQuery ? parseNaturalLanguageQuery(nlQuery) : null;

    const mergedFilters = {
      ...filters,
      ...(parsedNL?.workMode && !filters.workMode ? { workMode: parsedNL.workMode } : {}),
      ...(parsedNL?.experienceLevel && !filters.experienceLevel ? { experienceLevel: parsedNL.experienceLevel } : {}),
      ...(parsedNL?.employmentType && !filters.employmentType ? { employmentType: parsedNL.employmentType } : {}),
      ...(parsedNL?.location && !filters.location ? { location: parsedNL.location } : {}),
      ...(parsedNL?.visaSponsorship && !filters.visaSponsorship ? { visaSponsorship: true } : {}),
      skills: normalizeSkillList([...(filters.skills || []), ...(parsedNL?.skills || [])]),
    };

    const candidateRoles = [
      candidate.currentRole,
      ...(candidate.suitableRoles || []),
      ...(preferences.preferredRoles || []),
    ].filter(Boolean);
    const isTechCandidate =
      verifiedSkills.some((s) => /react|node|java|python|javascript|typescript|sql|docker|aws|c\+\+|html|css|git/i.test(s)) ||
      candidateRoles.some((r) => /software|developer|engineer|full[\s-]?stack|frontend|backend|data/i.test(r));

    const scored = [];
    for (const job of activeJobs) {
      if (dismissedSet.has(job.id)) continue;

      // Mandatory eligibility filtering BEFORE scoring
      const preEligibility = evaluateEligibility({ candidate, preferences, job });
      if (preEligibility.status === 'Ineligible') continue;

      // Domain mismatch filter: exclude clearly unrelated non-tech roles (e.g., Account Executive, Employee Relations)
      if (isTechCandidate && /\b(account executive|sales development|employee relations|recruiter|hrbp|payroll|counsel|attorney)\b/i.test(job.title || '')) {
        const jobSet = new Set((job.allSkills || []).map((s) => s.toLowerCase()));
        const hasTechSkill = verifiedSkills.some((s) => jobSet.has(s.toLowerCase()));
        if (!hasTechSkill) continue;
      }
      // Apply structured filters
      if (mergedFilters.workMode && job.workMode !== mergedFilters.workMode.toLowerCase()) continue;
      if (mergedFilters.employmentType && job.employmentType !== mergedFilters.employmentType.toLowerCase()) continue;
      if (mergedFilters.experienceLevel && job.seniorityLevel !== mergedFilters.experienceLevel.toLowerCase()) continue;
      if (mergedFilters.location && !job.location.toLowerCase().includes(mergedFilters.location.toLowerCase())) continue;
      if (mergedFilters.company && !job.company.toLowerCase().includes(mergedFilters.company.toLowerCase())) continue;
      if (mergedFilters.industry && !job.industry.toLowerCase().includes(mergedFilters.industry.toLowerCase())) continue;
      if (mergedFilters.visaSponsorship && !job.visaSponsorship) continue;
      if (mergedFilters.keyword) {
        const kw = mergedFilters.keyword.toLowerCase();
        const hay = `${job.title} ${job.company} ${job.allSkills.join(' ')} ${job.descriptionSnippet}`.toLowerCase();
        if (!hay.includes(kw)) continue;
      }
      if (mergedFilters.skills.length > 0) {
        const jobSet = new Set(job.allSkills.map((s) => s.toLowerCase()));
        const hasAny = mergedFilters.skills.every((s) => jobSet.has(s.toLowerCase()));
        if (!hasAny) continue;
      }

      const match = await scoreCandidateForJob({ candidate, preferences, job, config, feedbackSignals });
      if (mergedFilters.minMatchScore && match.matchScore < Number(mergedFilters.minMatchScore)) continue;
      scored.push(match);
    }

    const sortBy = filters.sortBy || 'matchScore';
    scored.sort((a, b) => {
      if (sortBy === 'latest') return new Date(b.job.postedAt).getTime() - new Date(a.job.postedAt).getTime();
      if (sortBy === 'salary') return (b.job.salaryMax || 0) - (a.job.salaryMax || 0);
      const aOverlap = (a.matchedSkills?.length || 0) + (a.transferableSkills?.length || 0);
      const bOverlap = (b.matchedSkills?.length || 0) + (b.transferableSkills?.length || 0);
      if (b.matchScore !== a.matchScore) return b.matchScore - a.matchScore;
      return bOverlap - aOverlap;
    });

    const hasSkillProfile = normalizeSkillList(candidate.skills || []).length >= 3;
    const relevantScored =
      hasSkillProfile && !mergedFilters.minMatchScore
        ? scored.filter(
            (m) =>
              (m.matchedSkills?.length || 0) > 0 ||
              (m.transferableSkills?.length || 0) > 0 ||
              (m.subScores?.roleScore || 0) >= 35 ||
              m.matchScore >= 35
          )
        : scored;
    const finalMatches = relevantScored.length > 0 ? relevantScored : scored;

    return {
      candidate,
      preferences,
      parsedQuery: parsedNL,
      totalActiveJobs: activeJobs.length,
      totalMatches: finalMatches.length,
      stats: {
        excellentCount: finalMatches.filter((m) => m.matchScore >= 90).length,
        strongCount: finalMatches.filter((m) => m.matchScore >= 75 && m.matchScore < 90).length,
        eligibleCount: finalMatches.filter((m) => m.eligibilityStatus === 'Eligible').length,
      },
      matches: finalMatches,
    };
  }

  static async recordFeedback(uid, { jobId, company = '', action }) {
    const id = `fb_${uid}_${jobId}_${Date.now()}`;
    return jobMatchingDb.setDoc(JM_COLLECTIONS.matchingFeedback, id, {
      id,
      uid,
      jobId,
      company,
      action,
      createdAt: new Date().toISOString(),
    });
  }

  static async resetPersonalization(uid) {
    const items = await jobMatchingDb.listByUser(JM_COLLECTIONS.matchingFeedback, uid, 500);
    for (const item of items) {
      await jobMatchingDb.deleteDoc(JM_COLLECTIONS.matchingFeedback, item.id);
    }
    return { reset: true, clearedSignals: items.length };
  }

  static async upsertApplication(uid, { jobId, jobTitle = '', company = '', status = 'Saved', notes = '', reminderAt = null }) {
    const id = `${uid}_${jobId}`;
    const existing = await jobMatchingDb.getDoc(JM_COLLECTIONS.jobApplications, id);
    const next = {
      id,
      uid,
      jobId,
      jobTitle: jobTitle || existing?.jobTitle || '',
      company: company || existing?.company || '',
      status,
      notes: notes !== undefined ? notes : existing?.notes || '',
      reminderAt: reminderAt !== undefined ? reminderAt : existing?.reminderAt || null,
      appliedAt: status === 'Applied' && !existing?.appliedAt ? new Date().toISOString() : existing?.appliedAt || null,
      updatedAt: new Date().toISOString(),
    };
    return jobMatchingDb.setDoc(JM_COLLECTIONS.jobApplications, id, next, true);
  }

  static async listApplications(uid) {
    return jobMatchingDb.listByUser(JM_COLLECTIONS.jobApplications, uid, 200);
  }

  static async createMatchNotificationsForJob(job) {
    const normJob = await JobIntelligenceService.normalizeJob(job);
    if (!normJob.isActive) return { notified: 0 };
    const profiles = await jobMatchingDb.listAll(JM_COLLECTIONS.candidateProfiles, 300);
    const config = await jobMatchingDb.getConfig();
    let notified = 0;

    for (const candidate of profiles) {
      const preferences = await ResumeIntelligenceService.getPreferences(candidate.uid);
      const match = await scoreCandidateForJob({ candidate, preferences, job: normJob, config });
      if (match.eligibilityStatus === 'Eligible' && match.matchScore >= 75) {
        const notifId = `notif_${candidate.uid}_${normJob.id}`;
        const existing = await jobMatchingDb.getDoc(JM_COLLECTIONS.jobNotifications, notifId);
        if (!existing) {
          await jobMatchingDb.setDoc(JM_COLLECTIONS.jobNotifications, notifId, {
            id: notifId,
            uid: candidate.uid,
            jobId: normJob.id,
            title: `${match.matchScore}% Match: ${normJob.title} at ${normJob.company}`,
            type: match.matchScore >= 90 ? 'high_compatibility' : 'new_match',
            matchScore: match.matchScore,
            read: false,
            createdAt: new Date().toISOString(),
          });
          notified++;
        }
      }
    }
    return { notified };
  }

  static async listNotifications(uid) {
    const list = await jobMatchingDb.listByUser(JM_COLLECTIONS.jobNotifications, uid, 50);
    return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  static async markNotificationRead(uid, notifId) {
    const existing = await jobMatchingDb.getDoc(JM_COLLECTIONS.jobNotifications, notifId);
    if (!existing || existing.uid !== uid) return null;
    return jobMatchingDb.setDoc(JM_COLLECTIONS.jobNotifications, notifId, { ...existing, read: true }, true);
  }

  static async getAdminAnalytics() {
    const [profiles, jobIntel, feedback, apps, config] = await Promise.all([
      jobMatchingDb.listAll(JM_COLLECTIONS.candidateProfiles, 500),
      jobMatchingDb.listAll(JM_COLLECTIONS.jobIntelligence, 500),
      jobMatchingDb.listAll(JM_COLLECTIONS.matchingFeedback, 500),
      jobMatchingDb.listAll(JM_COLLECTIONS.jobApplications, 500),
      jobMatchingDb.getConfig(),
    ]);

    const skillCounts = {};
    for (const j of jobIntel) {
      for (const s of j.mandatorySkills || []) {
        skillCounts[s] = (skillCounts[s] || 0) + 1;
      }
    }
    const topSkills = Object.entries(skillCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([skill, count]) => ({ skill, count }));

    return {
      totalCandidateProfiles: profiles.length,
      totalAnalyzedJobs: jobIntel.length,
      activeAnalyzedJobs: jobIntel.filter((j) => j.isActive).length,
      totalFeedbackSignals: feedback.length,
      totalTrackedApplications: apps.length,
      topRequestedSkills: topSkills,
      engineStatus: config.enabled ? 'operational' : 'paused',
      config,
    };
  }
}
