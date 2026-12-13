import { env } from '../../config/env.js';
import { extractDeterministicSkills, inferEmploymentType, inferExperienceLevel, inferWorkMode } from './ats/atsBase.js';
import { chunkedBatchWrite, COLLECTIONS } from './recruitmentDb.service.js';

/**
 * Deterministic + optional Gemini-assisted job classification.
 * Never fabricates missing salaries or companies.
 */
export const classifyJobMetadata = async (job) => {
  const text = `${job.title || ''} ${job.description || ''}`;
  const skills = Array.from(new Set([...(job.skills || []), ...extractDeterministicSkills(text)]));
  const employmentType = job.employmentType || inferEmploymentType(text);
  const workMode = job.workMode || inferWorkMode(`${job.location || ''} ${text}`);
  const experienceLevel = job.experienceLevel || inferExperienceLevel(job.title, job.description, employmentType);

  let aiMeta = null;
  const geminiKey = env.GEMINI_API_KEY || env.AI_API_KEY;
  if (geminiKey && process.env.RECRUITMENT_AI_CLASSIFY === 'true' && text.length > 40) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: `Extract JSON ONLY (no markdown) with keys: skills (string[]), eligibleDegrees (string[]), eligibleBatches (string[]), category (string). Do not invent salary. Text:\n${text.slice(0, 2000)}`,
                  },
                ],
              },
            ],
            generationConfig: { responseMimeType: 'application/json' },
          }),
        }
      );
      if (res.ok) {
        const data = await res.json();
        const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (raw) aiMeta = JSON.parse(raw);
      }
    } catch {
      // Deterministic classification remains intact
    }
  }

  return {
    ...job,
    skills: Array.from(new Set([...skills, ...(Array.isArray(aiMeta?.skills) ? aiMeta.skills : [])])).slice(0, 25),
    eligibleDegrees: Array.isArray(aiMeta?.eligibleDegrees) ? aiMeta.eligibleDegrees : job.eligibleDegrees || [],
    eligibleBatches: Array.isArray(aiMeta?.eligibleBatches) ? aiMeta.eligibleBatches : job.eligibleBatches || [],
    employmentType,
    workMode,
    experienceLevel,
    category: aiMeta?.category || job.category || 'engineering',
  };
};

export const evaluateWorkAuthorizationGate = (job = {}, studentProfile = {}) => {
  const desc = `${job?.title || ''} ${job?.description || ''}`.toLowerCase();
  const requiresSponsorship = Boolean(studentProfile.requiresSponsorship);
  const citizenCountries = Array.isArray(studentProfile.citizenCountries)
    ? studentProfile.citizenCountries.map((c) => String(c).toLowerCase())
    : [];
  const jobCountry = String(job?.country || '').toLowerCase();

  if (citizenCountries.some((c) => jobCountry && jobCountry.includes(c))) {
    return { verdict: 'PASS', reason: null };
  }
  if (/security clearance required|must hold.*clearance|citizens? only|permanent resident required/i.test(desc)) {
    return { verdict: 'FAIL', reason: 'Posting requires citizenship, permanent residency, or security clearance.' };
  }
  if (requiresSponsorship && /unable to sponsor|no visa sponsorship|without sponsorship|must be authorized to work without/i.test(desc)) {
    return { verdict: 'FAIL', reason: 'Posting states visa sponsorship is unavailable.' };
  }
  return { verdict: 'PASS', reason: null };
};

export const evaluateLanguageGate = (job = {}, studentProfile = {}) => {
  const desc = `${job?.title || ''} ${job?.description || ''}`;
  const m = desc.match(/(?:fluent|native|business[- ]level|c1\+?)\s+(german|french|spanish|japanese|mandarin|korean|arabic|dutch|polish|russian|hindi)\b/i);
  if (!m) return { verdict: 'PASS', reason: null };
  const reqLang = m[1].toLowerCase();
  const declared = Array.isArray(studentProfile.languages) ? studentProfile.languages : [];
  if (declared.length === 0) {
    return { verdict: 'FLAG', reason: `Posting requires fluent ${m[1]} (not declared in profile).` };
  }
  const match = declared.find((l) => String(l.language || l).toLowerCase() === reqLang);
  if (!match) {
    return { verdict: 'FAIL', reason: `Posting requires ${m[1]}, which is not listed in candidate languages.` };
  }
  const lvl = String(match.level || '').toLowerCase();
  if (/beginner|a1|a2|basic/i.test(lvl)) {
    return { verdict: 'FLAG', reason: `Posting requires fluent ${m[1]}, while declared level is ${match.level}.` };
  }
  return { verdict: 'PASS', reason: null };
};

/**
 * Deterministic student-to-job match scoring with explainable matching/missing skills,
 * eligibility/work-authorization/language gates, and prep links.
 */
export const computeStudentJobMatch = async ({ uid = null, job, studentProfile = {} }) => {
  const userSkills = Array.isArray(studentProfile.skills) ? studentProfile.skills : [];
  const normUser = new Set(userSkills.map((s) => String(s).trim().toLowerCase()));
  const jobSkills = Array.isArray(job?.skills) ? job.skills : [];

  const matchingSkills = [];
  const missingSkills = [];
  for (const s of jobSkills) {
    if (normUser.has(String(s).trim().toLowerCase())) matchingSkills.push(s);
    else missingSkills.push(s);
  }

  const skillRatio = jobSkills.length > 0 ? matchingSkills.length / jobSkills.length : 0.5;
  const matchPercentage = Math.round(skillRatio * 100);

  const authGate = evaluateWorkAuthorizationGate(job, studentProfile);
  const langGate = evaluateLanguageGate(job, studentProfile);

  const eligibilityStatus =
    authGate.verdict === 'FAIL' || langGate.verdict === 'FAIL'
      ? 'ineligible'
      : job?.experienceLevel === 'senior' && Number(studentProfile.yearsOfExperience || 0) < 3
        ? 'stretch'
        : 'eligible';

  const result = {
    jobId: job?.jobId,
    matchPercentage,
    matchingSkills,
    missingSkills,
    eligibilityStatus,
    workAuthorizationGate: authGate,
    languageGate: langGate,
    recommendedImprovements: missingSkills.slice(0, 4).map((s) => `Build a project or practice problems using ${s}`),
    interviewPrepPath: '/app/career/mock-interviews',
    careerAdvisorPath: '/app/learning/career-advisor',
  };

  if (uid && job?.jobId) {
    await chunkedBatchWrite([
      {
        collection: COLLECTIONS.jobMatches,
        id: `${uid}__${job.jobId}`,
        data: { uid, ...result, computedAt: new Date().toISOString() },
      },
    ]);
  }

  return result;
};

/**
 * Aggregate weighted skill-gap analysis (adapted from ai-job-search/upskill):
 * weights each missing skill by (100 - matchPercentage) / 100 across eligible/relevant matches.
 */
export const computeAggregateSkillGaps = (matches = []) => {
  const scoreMap = new Map();
  for (const m of matches) {
    const score = Number(m?.matchScore ?? m?.matchPercentage ?? 0);
    if (!m || m.eligibilityStatus === 'ineligible' || m.eligibilityStatus === 'Ineligible' || score < 30) continue;
    const weight = Math.max(0.05, (100 - score) / 100);
    const mandMissing = m.missingMandatorySkills || m.missingSkills || [];
    const prefMissing = m.missingPreferredSkills || [];

    for (const skill of mandMissing) {
      const key = String(skill || '').trim();
      if (!key) continue;
      const prev = scoreMap.get(key) || { skill: key, occurrences: 0, mandatoryFrequency: 0, preferredFrequency: 0, weightedScore: 0 };
      prev.occurrences += 1;
      prev.mandatoryFrequency += 1;
      prev.weightedScore = Number((prev.weightedScore + weight * 1.2).toFixed(2));
      scoreMap.set(key, prev);
    }
    for (const skill of prefMissing) {
      const key = String(skill || '').trim();
      if (!key) continue;
      const prev = scoreMap.get(key) || { skill: key, occurrences: 0, mandatoryFrequency: 0, preferredFrequency: 0, weightedScore: 0 };
      prev.occurrences += 1;
      prev.preferredFrequency += 1;
      prev.weightedScore = Number((prev.weightedScore + weight * 0.6).toFixed(2));
      scoreMap.set(key, prev);
    }
  }
  return Array.from(scoreMap.values())
    .sort((a, b) => b.weightedScore - a.weightedScore)
    .map((item) => ({
      ...item,
      difficulty: /kubernetes|distributed|system design|ml|pytorch|rust/i.test(item.skill) ? 'Advanced' : 'Intermediate',
      readinessTier: item.mandatoryFrequency > 0 ? 'immediate_readiness' : 'long_term_development',
      projectedScoreGainLabel: `Projection: up to +${Math.min(18, Math.max(3, item.mandatoryFrequency * 4 + item.preferredFrequency * 2))}% match improvement (not guaranteed)`,
    }));
};
