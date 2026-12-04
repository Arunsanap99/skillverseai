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

/**
 * Deterministic student-to-job match scoring with explainable matching/missing skills and prep links.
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

  const eligibilityStatus =
    job?.experienceLevel === 'senior' && Number(studentProfile.yearsOfExperience || 0) < 3
      ? 'stretch'
      : 'eligible';

  const result = {
    jobId: job?.jobId,
    matchPercentage,
    matchingSkills,
    missingSkills,
    eligibilityStatus,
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
