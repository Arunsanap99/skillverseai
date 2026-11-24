/**
 * SkillVerse AI — Job Description Matching Engine
 *
 * Extracts skills and technical requirements from job descriptions and compares
 * them against the candidate's existing resume. Strictly grounded: never invents
 * unbacked skills or qualifications.
 */

// Common tech domain dictionary for deterministic extraction
const TECH_KEYWORDS = [
  'javascript', 'typescript', 'python', 'java', 'c++', 'c#', 'golang', 'rust', 'ruby', 'php', 'swift', 'kotlin',
  'react', 'react.js', 'next.js', 'vue', 'vue.js', 'angular', 'svelte', 'tailwind', 'tailwind css', 'redux', 'zustand',
  'node', 'node.js', 'express', 'express.js', 'nest.js', 'fastapi', 'django', 'flask', 'spring boot', 'graphql', 'rest api', 'restful',
  'postgresql', 'postgres', 'mysql', 'mongodb', 'redis', 'elasticsearch', 'sqlite', 'firestore', 'dynamodb',
  'docker', 'kubernetes', 'aws', 'gcp', 'azure', 'ci/cd', 'github actions', 'terraform', 'linux', 'git', 'microservices',
  'unit testing', 'vitest', 'jest', 'cypress', 'system design', 'distributed systems', 'data structures', 'algorithms',
  'agile', 'scrum', 'concurrency', 'caching', 'kafka', 'rabbitmq'
];

/**
 * Extract matched, missing, and keyword frequencies from a job description
 */
export const matchJobDescription = (jobDescriptionText = '', resume = {}) => {
  if (!jobDescriptionText || typeof jobDescriptionText !== 'string' || !jobDescriptionText.trim()) {
    return {
      matchScore: 0,
      matchingSkills: [],
      missingSkills: [],
      relevantKeywords: [],
      experienceRelevance: 'Paste a target job description above to begin ATS alignment analysis.',
      suggestedImprovements: [],
    };
  }

  const jdLower = jobDescriptionText.toLowerCase();

  // 1. Gather all student skills and text from resume
  const candidateSkillsSet = new Set();
  (resume.skills || []).forEach((cat) => {
    (cat.skills || []).forEach((s) => candidateSkillsSet.add(s.toLowerCase().trim()));
  });

  // Also check project & experience technologies and text
  const candidateText = [
    resume.summary || '',
    ...(resume.experience || []).flatMap((e) => [
      e.position || '',
      e.company || '',
      ...(e.responsibilities || []),
      ...(e.technologies || []),
    ]),
    ...(resume.projects || []).flatMap((p) => [
      p.title || '',
      p.description || '',
      ...(p.technologies || []),
    ]),
    ...(resume.education || []).flatMap((ed) => [
      ed.degree || '',
      ed.fieldOfStudy || '',
      ed.description || '',
    ]),
  ]
    .join(' ')
    .toLowerCase();

  // 2. Scan job description for recognized tech keywords
  const jdDetectedKeywords = new Set();
  TECH_KEYWORDS.forEach((kw) => {
    // Word boundary search
    const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'i');
    if (regex.test(jdLower)) {
      jdDetectedKeywords.add(kw);
    }
  });

  const matchingSkills = [];
  const missingSkills = [];

  jdDetectedKeywords.forEach((kw) => {
    // Check if candidate explicitly lists this skill or mentions it in text
    const isExplicit = Array.from(candidateSkillsSet).some((cs) => cs.includes(kw) || kw.includes(cs));
    const isMentionedInText = candidateText.includes(kw);

    if (isExplicit || isMentionedInText) {
      matchingSkills.push(capitalizeWord(kw));
    } else {
      missingSkills.push(capitalizeWord(kw));
    }
  });

  // Calculate score
  const totalKeywords = jdDetectedKeywords.size;
  let matchScore = 50; // base score if JD has little specific tech
  if (totalKeywords > 0) {
    matchScore = Math.min(100, Math.round((matchingSkills.length / totalKeywords) * 100));
  }

  // Experience relevance assessment
  const expCount = (resume.experience || []).length;
  let experienceRelevance = 'Entry-level candidate profile aligns with associate or fresher roles.';
  if (expCount >= 2) {
    experienceRelevance = 'Multiple verified internship or project experiences align strongly with junior-to-mid engineering roles.';
  } else if (expCount === 1) {
    experienceRelevance = 'Single work experience matches early-career software engineering requirements.';
  }

  // Grounded recommendations (Never invent skills!)
  const suggestedImprovements = [];

  if (missingSkills.length > 0) {
    const topMissing = missingSkills.slice(0, 4).join(', ');
    suggestedImprovements.push(
      `Target job highlights [${topMissing}]. If you have touched these in academic coursework or hobby projects, consider adding them to your skills inventory.`
    );
  }

  if (matchingSkills.length > 0) {
    suggestedImprovements.push(
      `Strong alignment found in [${matchingSkills.slice(0, 5).join(', ')}]. Ensure these are prominently visible in your top projects and skills section.`
    );
  }

  if (!resume.summary || resume.summary.length < 50) {
    suggestedImprovements.push(
      'Tailor your Professional Summary to mirror the domain language of this target role (e.g. Distributed Systems, Frontend Engineering).'
    );
  }

  return {
    matchScore,
    matchingSkills,
    missingSkills,
    relevantKeywords: Array.from(jdDetectedKeywords).map(capitalizeWord),
    experienceRelevance,
    suggestedImprovements,
  };
};

const capitalizeWord = (str) => {
  if (!str) return '';
  return str
    .split(' ')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
};

