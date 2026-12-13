import { env } from '../../config/env.js';
import { buildInterviewPrepBrief } from './matchingEngine.service.js';
import { researchCompany } from '../recruitment/companyResearch.service.js';
import { normalizeSkill } from './skillTaxonomy.service.js';

const DSA_TOPICS = ['Arrays & Hashing', 'Two Pointers', 'Trees & Graphs', 'Dynamic Programming', 'Sorting & Binary Search'];
const SYSTEM_DESIGN_TOPICS = ['REST API Design', 'Caching & Rate Limiting', 'Database Indexing & Sharding', 'Asynchronous Queues'];
const DB_SKILLS = new Set(['sql', 'mysql', 'postgresql', 'mongodb', 'redis', 'firebase', 'firestore', 'dynamodb', 'sqlite']);
const LANG_SKILLS = new Set(['javascript', 'typescript', 'python', 'java', 'c++', 'c', 'go', 'rust', 'kotlin', 'swift', 'sql']);
const FRAMEWORK_SKILLS = new Set(['react', 'next.js', 'node.js', 'express', 'spring boot', 'django', 'fastapi', 'flask', 'angular', 'vue', 'flutter', 'tailwind css']);

export const buildJobSpecificInterviewPlan = async ({
  candidate = {},
  job = {},
  matchResult = {},
  companyResearch = null,
  includeNetworkResearch = false,
} = {}) => {
  const baseBrief = buildInterviewPrepBrief({ candidate, job, matchResult });
  const companyName = job.company || job.companyName || baseBrief.companyName || 'Target Employer';

  const research =
    companyResearch ||
    (await researchCompany({
      companyId: job.companyId || '',
      companyName,
      officialWebsite: job.officialWebsite || '',
      skipNetwork: !includeNetworkResearch,
    }).catch(() => null));

  const yrs = Number(candidate.yearsOfExperience || 0);
  const isInternship =
    String(job.employmentType || '').toLowerCase() === 'internship' ||
    String(job.experienceLevel || '').toLowerCase() === 'internship';
  const interviewMode = isInternship ? 'internship' : yrs <= 1 ? 'fresher' : 'experienced';
  const difficultyLevel =
    interviewMode === 'internship'
      ? 'foundational'
      : interviewMode === 'fresher'
        ? 'intermediate'
        : yrs >= 4
          ? 'advanced'
          : 'intermediate';

  const jobSkills = Array.from(
    new Set([
      ...(Array.isArray(job.skills) ? job.skills : []),
      ...(Array.isArray(job.mandatorySkills) ? job.mandatorySkills : []),
      ...(Array.isArray(job.preferredSkills) ? job.preferredSkills : []),
      ...(matchResult.matchedSkills || []),
      ...(matchResult.missingMandatorySkills || []),
    ].map((s) => normalizeSkill(String(s || '').trim())).filter(Boolean))
  );

  const languages = jobSkills.filter((s) => LANG_SKILLS.has(s.toLowerCase()));
  const frameworks = jobSkills.filter((s) => FRAMEWORK_SKILLS.has(s.toLowerCase()));
  const databases = jobSkills.filter((s) => DB_SKILLS.has(s.toLowerCase()));

  const projects = Array.isArray(candidate.projects) ? candidate.projects : [];
  const internships = Array.isArray(candidate.internships) ? candidate.internships : [];
  const workExp = Array.isArray(candidate.workExperience) ? candidate.workExperience : [];

  const projectDiscussionTopics = [
    ...projects.slice(0, 3).map((p) => {
      const title = typeof p === 'string' ? p : p?.title || p?.name || 'Candidate Project';
      const tech = Array.isArray(p?.technologies) ? p.technologies.join(', ') : '';
      return {
        sourceType: 'candidate_resume_project',
        title,
        prompt: `Explain the architecture, bottlenecks, and trade-offs in "${title}"${tech ? ` (built with ${tech})` : ''}.`,
      };
    }),
    ...internships.slice(0, 2).map((it) => {
      const role = typeof it === 'string' ? it : `${it?.role || 'Intern'} at ${it?.company || 'Employer'}`;
      return {
        sourceType: 'candidate_internship',
        title: role,
        prompt: `Walk through a concrete deliverable and production lesson from your ${role} internship.`,
      };
    }),
    ...workExp.slice(0, 2).map((w) => {
      const role = typeof w === 'string' ? w : `${w?.role || 'Engineer'} at ${w?.company || 'Employer'}`;
      return {
        sourceType: 'candidate_experience',
        title: role,
        prompt: `Describe a high-impact technical problem you owned as ${role}.`,
      };
    }),
  ];

  const hrAndBehavioralQuestions = [
    {
      sourceType: 'ai_generated_practice',
      focus: 'Role Motivation',
      question: `Why are you interested in the ${baseBrief.roleTitle} role at ${companyName}, and how does your background align?`,
    },
    {
      sourceType: 'ai_generated_practice',
      focus: 'Conflict & Ownership',
      question: 'Describe a time you disagreed on a technical or project approach and how you resolved it constructively.',
    },
    {
      sourceType: 'ai_generated_practice',
      focus: 'Learning Agility',
      question:
        baseBrief.gapFocusQuestions?.[0]?.topic
          ? `How would you ramp up quickly on ${baseBrief.gapFocusQuestions[0].topic} during your first 30 days?`
          : 'Tell me about a time you had to learn an unfamiliar stack under a tight deadline.',
    },
  ];

  const companySpecificPrep = {
    verifiedFactsUsed: Boolean(research?.verifiedFacts?.officialWebsite || research?.verifiedFacts?.techStack?.length),
    verifiedTechStack: (research?.verifiedFacts?.techStack || []).slice(0, 8),
    verifiedWorkModels: research?.verifiedFacts?.workModels || [],
    hiringProcessSummary: research?.aiSummary?.hiringProcessSummary || 'Not publicly disclosed by employer.',
    note: 'Questions below are AI-generated practice scenarios grounded in verified job requirements and your resume — not unverified third-party interview leaks.',
  };

  return {
    ...baseBrief,
    interviewMode,
    difficultyLevel,
    technicalTopics: {
      languages,
      frameworks,
      databases,
      dsaConcepts: interviewMode === 'experienced' ? DSA_TOPICS.slice(2) : DSA_TOPICS,
      systemDesignConcepts: interviewMode === 'experienced' ? SYSTEM_DESIGN_TOPICS : SYSTEM_DESIGN_TOPICS.slice(0, 2),
    },
    projectDiscussionTopics,
    hrAndBehavioralQuestions,
    aptitudeRequirements:
      interviewMode === 'fresher' || interviewMode === 'internship'
        ? ['Quantitative Aptitude', 'Logical Reasoning', 'Verbal & Comprehension', 'Code Output Tracing']
        : ['System & Debugging Scenarios'],
    companySpecificPrep,
    mockInterviewLaunchContext: {
      route: '/app/career/mock-interviews',
      role: baseBrief.roleTitle,
      company: companyName,
      mode: interviewMode,
      difficulty: difficultyLevel,
      focusTopics: [...languages, ...frameworks, ...databases].slice(0, 6),
    },
  };
};

export const evaluateInterviewPrepAnswer = async ({
  question = '',
  answer = '',
  expectedTopics = [],
  roleTitle = 'Software Engineer',
} = {}) => {
  const cleanAnswer = String(answer || '').trim();
  const wordCount = cleanAnswer ? cleanAnswer.split(/\s+/).length : 0;
  const lower = cleanAnswer.toLowerCase();

  const matchedTopics = (Array.isArray(expectedTopics) ? expectedTopics : []).filter((t) =>
    lower.includes(String(t || '').toLowerCase())
  );
  const topicRatio = expectedTopics.length ? matchedTopics.length / expectedTopics.length : wordCount >= 25 ? 0.6 : 0.3;

  const hasStructureSignals = /\b(first|second|because|therefore|result|trade-?off|complexity|o\(|latency|metric)\b/i.test(cleanAnswer);
  const technicalAccuracyScore = Math.min(100, Math.round(topicRatio * 75 + (hasStructureSignals ? 20 : 0) + (wordCount >= 30 ? 5 : 0)));
  const communicationScore = Math.min(100, Math.round(Math.min(1, wordCount / 50) * 65 + (hasStructureSignals ? 25 : 10)));
  const problemSolvingScore = Math.min(100, Math.round((technicalAccuracyScore * 0.65) + (communicationScore * 0.35)));

  const strengths = [];
  const weaknesses = [];
  if (matchedTopics.length) strengths.push(`Covered relevant concepts: ${matchedTopics.join(', ')}.`);
  if (hasStructureSignals) strengths.push('Used clear reasoning and cause-effect structure.');
  if (wordCount < 25) weaknesses.push('Response is too brief; expand with concrete architecture, edge cases, and outcomes.');
  if (expectedTopics.length && matchedTopics.length < expectedTopics.length) {
    const missing = expectedTopics.filter((t) => !matchedTopics.includes(t));
    weaknesses.push(`Missing key topics: ${missing.slice(0, 4).join(', ')}.`);
  }

  const fallback = {
    sourceType: 'deterministic_rubric',
    technicalAccuracyScore,
    communicationScore,
    problemSolvingScore,
    strengths: strengths.length ? strengths : ['Attempted the question directly.'],
    weaknesses: weaknesses.length ? weaknesses : ['Add measurable metrics or time/space complexity where applicable.'],
    improvementSuggestions: [
      'Structure your answer using Context -> Approach -> Trade-offs -> Measurable Outcome.',
      ...(expectedTopics.length ? [`Explicitly address: ${expectedTopics.slice(0, 4).join(', ')}.`] : []),
    ],
    modelAnswer: `For ${roleTitle}, a strong answer to "${question.slice(0, 120)}" defines constraints first, explains the core mechanism (${expectedTopics.slice(0, 3).join(', ') || 'design & edge cases'}), discusses trade-offs, and closes with a concrete example.`,
  };

  if (!env.GEMINI_API_KEY || wordCount < 5) return fallback;

  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 7000);
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`,
      {
        method: 'POST',
        signal: ctrl.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: `Evaluate this candidate interview answer fairly (0-100 integers). Return JSON with keys: technicalAccuracyScore, communicationScore, problemSolvingScore, strengths (string[]), weaknesses (string[]), improvementSuggestions (string[]), modelAnswer (string). Role: ${roleTitle}. Question: ${question}. Expected topics: ${expectedTopics.join(', ')}. Candidate answer: ${cleanAnswer.slice(0, 2000)}`,
                },
              ],
            },
          ],
          generationConfig: { responseMimeType: 'application/json', temperature: 0.2 },
        }),
      }
    );
    clearTimeout(timer);
    if (!res.ok) return fallback;
    const json = await res.json();
    const parsed = JSON.parse(json?.candidates?.[0]?.content?.parts?.[0]?.text || '{}');
    return {
      sourceType: 'ai_rubric',
      technicalAccuracyScore: Math.max(0, Math.min(100, Number(parsed.technicalAccuracyScore ?? fallback.technicalAccuracyScore))),
      communicationScore: Math.max(0, Math.min(100, Number(parsed.communicationScore ?? fallback.communicationScore))),
      problemSolvingScore: Math.max(0, Math.min(100, Number(parsed.problemSolvingScore ?? fallback.problemSolvingScore))),
      strengths: Array.isArray(parsed.strengths) ? parsed.strengths.slice(0, 4) : fallback.strengths,
      weaknesses: Array.isArray(parsed.weaknesses) ? parsed.weaknesses.slice(0, 4) : fallback.weaknesses,
      improvementSuggestions: Array.isArray(parsed.improvementSuggestions)
        ? parsed.improvementSuggestions.slice(0, 4)
        : fallback.improvementSuggestions,
      modelAnswer: String(parsed.modelAnswer || fallback.modelAnswer).slice(0, 600),
    };
  } catch {
    return fallback;
  }
};
