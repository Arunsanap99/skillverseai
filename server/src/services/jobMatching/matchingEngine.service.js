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
import {
  evaluateLanguageGate,
  evaluateWorkAuthorizationGate,
} from '../recruitment/jobMatcher.service.js';

const _matchResultCache = new Map();

export function clearMatchResultCache() {
  _matchResultCache.clear();
}

export function classifyMatchBand(score) {
  if (score >= 85) return 'Excellent Match';
  if (score >= 70) return 'Strong Match';
  if (score >= 50) return 'Moderate Match';
  if (score >= 30) return 'Partial Match';
  if (score >= 10) return 'Low Match';
  return 'Minimal Match';
}

export function evaluateEligibility({ candidate = {}, preferences = {}, job = {} }) {
  const blockers = [];
  const warnings = [];
  const candExp = Number(candidate.yearsOfExperience || 0);
  const candSkills = normalizeSkillList(candidate.skills || []);
  const candSet = new Set(candSkills.map((s) => s.toLowerCase()));
  const mandatory = job.mandatorySkills || [];
  const gates = {
    experience: 'PASS',
    skills: 'PASS',
    workAuthorization: 'PASS',
    language: 'PASS',
    graduationYear: 'PASS',
    certifications: 'PASS',
    location: 'PASS',
  };

  if (!job.isActive) {
    blockers.push('Job posting is expired or closed.');
  }

  // Min & Max experience checks (never recommend >= 3 yrs mandatory experience to a 0-yr fresher)
  if (job.minExperience !== null && job.minExperience !== undefined) {
    if (candExp === 0 && Number(job.minExperience) >= 3) {
      gates.experience = 'FAIL';
      blockers.push(`Requires ${job.minExperience}+ years of mandatory experience (fresher profile has 0).`);
    } else if (job.minExperience - candExp >= 1.5) {
      gates.experience = 'FAIL';
      blockers.push(`Requires ${job.minExperience}+ years of experience (profile has ${candExp}).`);
    } else if (candExp < job.minExperience) {
      gates.experience = 'FLAG';
      warnings.push(`Slightly below ${job.minExperience}+ years experience requirement.`);
    }
  }
  if (job.maxExperience !== null && job.maxExperience !== undefined && candExp > Number(job.maxExperience) + 2) {
    gates.experience = gates.experience === 'FAIL' ? 'FAIL' : 'FLAG';
    warnings.push(`Experience (${candExp} yrs) exceeds typical range (max ${job.maxExperience} yrs).`);
  }

  // Graduation year restriction
  const gradYears = Array.isArray(job.graduationBatches) ? job.graduationBatches.map(Number).filter(Boolean) : [];
  const candGrad = candidate.education?.[0]?.graduationYear ? Number(candidate.education[0].graduationYear) : null;
  if (gradYears.length > 0) {
    if (!candGrad) {
      gates.graduationYear = 'UNKNOWN';
      warnings.push(`Role specifies graduation batch (${gradYears.join('/')}); candidate graduation year not specified.`);
    } else if (!gradYears.includes(candGrad)) {
      gates.graduationYear = 'FAIL';
      blockers.push(`Requires graduation batch ${gradYears.join('/')} (profile lists ${candGrad}).`);
    }
  }

  // Mandatory certifications
  const reqCerts = Array.isArray(job.requiredCertifications) ? job.requiredCertifications : [];
  if (reqCerts.length > 0) {
    const candCertText = (candidate.certifications || []).map((c) => String(c.name || c)).join(' ').toLowerCase();
    const missingCerts = reqCerts.filter((rc) => !candCertText.includes(String(rc).toLowerCase()));
    if (missingCerts.length > 0) {
      gates.certifications = 'FAIL';
      blockers.push(`Missing mandatory certification(s): ${missingCerts.join(', ')}.`);
    }
  }

  // Work authorization & Language gates (adapted from ai-job-search)
  const authGate = evaluateWorkAuthorizationGate(job, {
    ...candidate,
    requiresSponsorship: candidate.requiresSponsorship ?? preferences.requiresVisaSponsorship,
  });
  gates.workAuthorization = authGate.verdict;
  if (authGate.verdict === 'FAIL' && authGate.reason) blockers.push(authGate.reason);
  else if (authGate.verdict === 'FLAG' && authGate.reason) warnings.push(authGate.reason);

  const langGate = evaluateLanguageGate(job, candidate);
  gates.language = langGate.verdict;
  if (langGate.verdict === 'FAIL' && langGate.reason) blockers.push(langGate.reason);
  else if (langGate.verdict === 'FLAG' && langGate.reason) warnings.push(langGate.reason);

  let matchedMand = 0;
  for (const s of mandatory) {
    if (candSet.has(s.toLowerCase()) || findTransferableMatch(s, candSet)) {
      matchedMand++;
    }
  }
  if (mandatory.length >= 3 && matchedMand === 0 && candSkills.length > 0) {
    gates.skills = 'FAIL';
    blockers.push('None of the mandatory skills match your current profile.');
  } else if (mandatory.length > 0 && matchedMand / mandatory.length < 0.35 && candSkills.length > 0) {
    gates.skills = 'FLAG';
    warnings.push('Missing several mandatory technical skills.');
  }

  const strict = preferences.strictFilters || {};
  if (strict.workMode && Array.isArray(preferences.workModes) && preferences.workModes.length > 0) {
    if (!preferences.workModes.map((w) => w.toLowerCase()).includes(job.workMode)) {
      gates.location = 'FAIL';
      blockers.push(`Work mode (${job.workMode}) does not match strict preference.`);
    }
  }
  if (strict.employmentType && Array.isArray(preferences.employmentTypes) && preferences.employmentTypes.length > 0) {
    if (!preferences.employmentTypes.map((e) => e.toLowerCase()).includes(job.employmentType)) {
      blockers.push(`Employment type (${job.employmentType}) does not match strict preference.`);
    }
  }
  if (strict.visa && preferences.requiresVisaSponsorship && job.isInternational && !job.visaSponsorship) {
    gates.workAuthorization = 'FAIL';
    blockers.push('International role does not state visa sponsorship.');
  }
  if (strict.location && Array.isArray(preferences.preferredLocations) && preferences.preferredLocations.length > 0 && !job.isRemote) {
    const locMatch = preferences.preferredLocations.some((l) => job.location.toLowerCase().includes(l.toLowerCase()));
    if (!locMatch) {
      gates.location = 'FAIL';
      blockers.push(`Location (${job.location}) outside strict preferred locations.`);
    }
  }

  if (candSkills.length === 0 && !candidate.currentRole && (candidate.projects || []).length === 0) {
    return { status: 'Insufficient Information', gateStatus: 'UNKNOWN', gates, blockers, warnings: ['Complete your profile or upload a resume for accurate eligibility.'] };
  }
  if (blockers.length > 0) {
    return { status: 'Ineligible', gateStatus: 'FAIL', gates, blockers, warnings };
  }
  if (warnings.length > 0 || Object.values(gates).includes('UNKNOWN')) {
    return { status: 'Potentially Eligible', gateStatus: warnings.length > 0 ? 'FLAG' : 'UNKNOWN', gates, blockers, warnings };
  }
  return { status: 'Eligible', gateStatus: 'PASS', gates, blockers, warnings };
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
  const scoringVersion = cfg.algorithmVersion || 'hybrid-v2.0';
  const candHash = candidate.contentHash || crypto.createHash('sha1').update(JSON.stringify({ s: candidate.skills || [], e: candidate.yearsOfExperience || 0, r: candidate.currentRole || '', l: candidate.languages || [] })).digest('hex').slice(0, 12);
  const jobHash = job.descriptionHash || crypto.createHash('sha1').update(`${job.id || job.jobId || ''}|${job.title || ''}|${job.minExperience ?? ''}|${(job.mandatorySkills || []).join(',')}|${String(job.description || '').slice(0, 300)}`).digest('hex').slice(0, 12);
  const cacheKey = `${candHash}__${jobHash}__${scoringVersion}__${feedbackSignals.length}`;
  if (_matchResultCache.has(cacheKey)) {
    return _matchResultCache.get(cacheKey);
  }

  const candSkills = normalizeSkillList(candidate.skills || []);
  const candSet = new Set(candSkills.map((s) => s.toLowerCase()));
  const candExp = Number(candidate.yearsOfExperience || 0);
  const isFresher = candExp < 1.5;

  const mandatory = job.mandatorySkills || [];
  const preferred = job.preferredSkills || [];

  const matchedMandatorySkills = [];
  const matchedPreferredSkills = [];
  const missingMandatorySkills = [];
  const missingPreferredSkills = [];
  const transferableSkills = [];

  for (const s of mandatory) {
    if (candSet.has(s.toLowerCase())) {
      matchedMandatorySkills.push(s);
    } else {
      const trans = findTransferableMatch(s, candSet);
      if (trans) transferableSkills.push({ required: s, candidateHas: trans });
      else missingMandatorySkills.push(s);
    }
  }
  for (const s of preferred) {
    if (candSet.has(s.toLowerCase())) matchedPreferredSkills.push(s);
    else if (!findTransferableMatch(s, candSet)) missingPreferredSkills.push(s);
  }

  const uniqueMatched = Array.from(new Set([...matchedMandatorySkills, ...matchedPreferredSkills]));
  const mandCredit = matchedMandatorySkills.length + transferableSkills.length * 0.55;
  const mandPct = mandatory.length > 0 ? Math.min(100, Math.round((mandCredit / mandatory.length) * 100)) : null;
  const prefPct = preferred.length > 0 ? Math.min(100, Math.round((matchedPreferredSkills.length / preferred.length) * 100)) : null;

  const semanticSim = cosineSimilarity(candidate.embedding || [], job.embedding || []);
  const skillScore = Math.min(100, Math.round(((mandPct ?? 0) * 0.75 + (prefPct ?? (mandPct ?? 0)) * 0.15 + semanticSim * 10)));

  // Role & domain relevance
  const candidateRoles = [
    candidate.currentRole,
    ...(candidate.suitableRoles || []),
    ...(preferences.preferredRoles || []),
  ].filter(Boolean);
  const roleSim = computeRoleSimilarity(candidateRoles, job.title);
  const roleScore = Math.round(roleSim * 100);

  // Relevant experience (never award free points if unrelated)
  const hasRelevance = (mandPct !== null && mandPct > 0) || transferableSkills.length > 0 || roleSim >= 0.35;
  let experienceScore = hasRelevance ? 65 : 0;
  let experienceGap = null;
  if (job.minExperience !== null && job.minExperience !== undefined) {
    if (candExp >= job.minExperience) {
      experienceScore = hasRelevance ? 100 : 25;
    } else {
      const gap = Number((job.minExperience - candExp).toFixed(1));
      experienceGap = `${gap} yr${gap === 1 ? '' : 's'} below minimum (${job.minExperience}+ yrs)`;
      experienceScore = hasRelevance ? Math.max(10, Math.round((candExp / Math.max(1, job.minExperience)) * 85)) : 0;
    }
  }

  const projCount = (candidate.projects || []).length;
  const projectScore = projCount > 0 ? (hasRelevance ? Math.min(100, 50 + projCount * 15 + Math.round(((mandPct ?? 0) / 100) * 20)) : 10) : 0;
  const eduScore = (candidate.education || []).length > 0 || (candidate.certifications || []).length > 0 ? (hasRelevance ? 85 : 10) : 0;

  let prefScore = 0;
  let prefApplicable = false;
  if ((preferences.workModes || []).length > 0 || (preferences.preferredLocations || []).length > 0) {
    prefApplicable = true;
    if ((preferences.workModes || []).some((m) => m.toLowerCase() === job.workMode)) prefScore += 50;
    if ((preferences.preferredLocations || []).some((l) => job.location.toLowerCase().includes(l.toLowerCase()))) prefScore += 50;
  }

  // Phase 3C normalized configurable weights (30/10/20/15/10/10/5) — no free points for missing JD sections
  const hw = cfg.hybridWeights || {
    mandatorySkills: 0.30,
    preferredSkills: 0.10,
    relevantExperience: 0.20,
    roleAndDomain: 0.15,
    projectRelevance: 0.10,
    educationAndCerts: 0.10,
    candidatePreferences: 0.05,
  };
  const activeDims = [
    { key: 'mandatorySkills', weight: hw.mandatorySkills, score: mandPct, applicable: mandPct !== null },
    { key: 'preferredSkills', weight: hw.preferredSkills, score: prefPct, applicable: prefPct !== null },
    { key: 'relevantExperience', weight: hw.relevantExperience, score: experienceScore, applicable: true },
    { key: 'roleAndDomain', weight: hw.roleAndDomain, score: roleScore, applicable: true },
    { key: 'projectRelevance', weight: hw.projectRelevance, score: projectScore, applicable: true },
    { key: 'educationAndCerts', weight: hw.educationAndCerts, score: eduScore, applicable: true },
    { key: 'candidatePreferences', weight: hw.candidatePreferences, score: prefScore, applicable: prefApplicable },
  ].filter((d) => d.applicable);

  const totalWeight = activeDims.reduce((acc, d) => acc + d.weight, 0) || 1;
  const rawWeighted = activeDims.reduce((acc, d) => acc + d.score * (d.weight / totalWeight), 0);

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
  let matchScore = Math.max(0, Math.min(100, Math.round(rawWeighted + feedbackAdj)));
  if (eligibility.status === 'Ineligible') {
    matchScore = Math.min(matchScore, 45);
  }
  if (candSkills.length >= 2 && uniqueMatched.length === 0 && transferableSkills.length === 0 && roleSim < 0.35) {
    matchScore = Math.min(matchScore, 15);
  }

  // Phase 3D separate rankingScore (match + freshness + integrity + direct apply validity)
  const ageDays = job.postedAt ? Math.max(0, (Date.now() - new Date(job.postedAt).getTime()) / 86400000) : 14;
  const freshnessBonus = ageDays <= 2 ? 6 : ageDays <= 7 ? 3 : 0;
  const integrityBonus = job.postingIntegrity?.verdict === 'flagged' ? -10 : 2;
  const directApplyBonus = job.applicationType === 'direct_employer' || job.applicationType === 'ats_board' ? 4 : 0;
  const rankingScore = Math.max(0, Math.min(100, Math.round(matchScore * 0.88 + freshnessBonus + integrityBonus + directApplyBonus)));

  const evidenceMap = new Map((candidate.skillEvidence || []).map((e) => [String(e.skill).toLowerCase(), e.provenance]));
  const resumeEvidence = uniqueMatched.map((s) => ({
    skill: s,
    provenance: evidenceMap.get(s.toLowerCase()) || 'profile',
  }));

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

  const scoredResult = {
    jobId: job.id,
    job,
    scoringVersion,
    matchScore,
    rankingScore,
    matchBand: classifyMatchBand(matchScore),
    eligibilityStatus: eligibility.status,
    eligibilityGates: eligibility.gates,
    aiGuidance,
    scoringWeights: hw,
    componentBreakdown: Object.fromEntries(activeDims.map((d) => [d.key, { score: d.score, weight: Number((d.weight / totalWeight).toFixed(3)) }])),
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
    matchedMandatorySkills,
    matchedPreferredSkills,
    missingMandatorySkills,
    missingPreferredSkills,
    transferableSkills,
    resumeEvidence,
    experienceCompatibility: experienceGap || 'Compatible',
    educationCompatibility: (candidate.education || []).length > 0 ? 'Listed in profile' : 'Not specified',
    experienceGap,
    reasons,
    challenges,
    rejectionOrUncertaintyReasons: [...eligibility.blockers, ...unknownRequirements],
    unknownRequirements,
    dataConfidence,
    confidenceLevel: dataConfidence >= 75 ? 'high' : dataConfidence >= 50 ? 'medium' : 'low',
    skillGapRoadmap: buildSkillGapRoadmap(missingMandatorySkills, missingPreferredSkills, job.title),
    resumeOptimization: buildResumeOptimization({
      candidate,
      job,
      matchedSkills: uniqueMatched,
      missingMandatory: missingMandatorySkills,
      missingPreferred: missingPreferredSkills,
    }),
  };
  if (_matchResultCache.size > 1000) _matchResultCache.clear();
  _matchResultCache.set(cacheKey, scoredResult);
  return scoredResult;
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
    const eligibleOnly = scored.filter((m) => m.eligibilityStatus !== 'Ineligible');
    eligibleOnly.sort((a, b) => {
      if (sortBy === 'latest') return new Date(b.job.postedAt).getTime() - new Date(a.job.postedAt).getTime();
      if (sortBy === 'salary') return (b.job.salaryMax || 0) - (a.job.salaryMax || 0);
      if (b.rankingScore !== a.rankingScore) return b.rankingScore - a.rankingScore;
      return b.matchScore - a.matchScore;
    });

    const hasSkillProfile = normalizeSkillList(candidate.skills || []).length >= 3;
    const relevantScored =
      hasSkillProfile && !mergedFilters.minMatchScore
        ? eligibleOnly.filter(
            (m) =>
              (m.matchedSkills?.length || 0) > 0 ||
              (m.transferableSkills?.length || 0) > 0 ||
              (m.subScores?.roleScore || 0) >= 30 ||
              m.matchScore >= 20
          )
        : eligibleOnly;
    const rawFinalMatches = relevantScored.length > 0 ? relevantScored : eligibleOnly;
    // Prevent a single high-volume employer (e.g. 1,000+ Workday postings) from monopolizing the top of the feed
    let finalMatches = rawFinalMatches;
    if (!mergedFilters.company && rawFinalMatches.length > 10) {
      const MAX_PER_COMPANY_FIRST_WAVE = 2;
      const companyCounts = new Map();
      const firstWave = [];
      const overflow = [];
      for (const item of rawFinalMatches) {
        const compKey = String(item.job?.company || item.job?.companyName || '').trim().toLowerCase();
        const count = companyCounts.get(compKey) || 0;
        if (count < MAX_PER_COMPANY_FIRST_WAVE) {
          companyCounts.set(compKey, count + 1);
          firstWave.push(item);
        } else {
          overflow.push(item);
        }
      }
      finalMatches = [...firstWave, ...overflow];
    }

    return {
      candidate,
      preferences,
      parsedQuery: parsedNL,
      totalActiveJobs: activeJobs.length,
      totalMatches: finalMatches.length,
      stats: {
        excellentCount: finalMatches.filter((m) => m.matchScore >= 85).length,
        strongCount: finalMatches.filter((m) => m.matchScore >= 70 && m.matchScore < 85).length,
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

  static async upsertApplication(uid, payload) {
    const { ApplicationTrackerService } = await import('./applicationTracker.service.js');
    return ApplicationTrackerService.upsertApplication(uid, payload);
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

/**
 * Grounded Job-Specific Interview Prep Brief (adapted from ai-job-search /interview).
 * Combines verified resumeEvidence, missingMandatorySkills, and verified company metadata.
 */
export function buildInterviewPrepBrief({ candidate = {}, job = {}, matchResult = {} } = {}) {
  const matched = matchResult.matchedSkills || [];
  const missing = matchResult.missingMandatorySkills || [];
  const evidence = matchResult.resumeEvidence || [];
  const companyName = job.company || job.companyName || 'Target Employer';

  const talkingPoints = evidence.slice(0, 5).map((ev) => ({
    skill: ev.skill,
    provenance: ev.provenance,
    talkingPoint: `Highlight your ${ev.provenance}-backed work with ${ev.skill} and quantify system impact without overstating scope.`,
  }));

  const gapFocusQuestions = missing.slice(0, 4).map((skill) => ({
    topic: skill,
    question: `How would you approach production tasks involving ${skill} for ${job.title || 'this role'}, and what adjacent fundamentals transfer from your existing stack?`,
  }));

  const roleQuestions = matched.slice(0, 4).map((skill) => ({
    topic: skill,
    question: `Walk through an architecture decision or debugging challenge you solved using ${skill}.`,
  }));

  return {
    roleTitle: job.title || 'Target Role',
    companyName,
    officialWebsite: job.officialWebsite || '',
    careersUrl: job.careersUrl || '',
    matchScore: matchResult.matchScore ?? null,
    eligibilityStatus: matchResult.eligibilityStatus || 'Unknown',
    talkingPoints,
    roleQuestions,
    gapFocusQuestions,
    experienceGapNote: matchResult.experienceGap || null,
    mockInterviewPath: '/app/career/mock-interviews',
  };
}
