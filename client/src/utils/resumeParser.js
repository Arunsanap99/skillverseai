/**
 * SkillVerse AI - Client-Side Resume Parser
 * Parses real text extracted from PDF, DOCX, TXT, or direct paste
 * into structured Resume data without fabricating placeholder fields.
 */

const SECTION_KEYWORDS = [
  { key: 'summary', regex: /^(summary|professional summary|career summary|about me|profile|objective|career objective)\s*:?\s*$/i },
  { key: 'experience', regex: /^(experience|work experience|employment|work history|professional experience|internships?)\s*:?\s*$/i },
  { key: 'education', regex: /^(education|academic background|academics|qualifications)\s*:?\s*$/i },
  { key: 'skills', regex: /^(skills|technical skills|core skills|technologies|tech stack|tools & technologies|competencies)\s*:?\s*$/i },
  { key: 'projects', regex: /^(projects|key projects|academic projects|personal projects|selected projects)\s*:?\s*$/i },
  { key: 'certifications', regex: /^(certifications?|licenses?( & certifications?)?|certificates?|credentials?)\s*:?\s*$/i },
  { key: 'achievements', regex: /^(achievements?|honors?( & awards?)?|awards?|accomplishments?)\s*:?\s*$/i },
  { key: 'languages', regex: /^(languages?|spoken languages?)\s*:?\s*$/i },
];

const BULLET_RE = /^[•\-*▪◦‣–—]\s*/;
const DATE_RANGE_RE = /\b((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\.?\s+\d{4}|\d{4})\s*(?:[-–—to]+)\s*(Present|Current|Now|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\.?\s+\d{4}|\d{4})\b/i;

const cleanBullet = (line) => line.replace(BULLET_RE, '').trim();

const normalizeUrl = (raw) => {
  if (!raw) return '';
  return /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
};

const emptyResume = () => ({
  fullName: '',
  headline: '',
  email: '',
  phone: '',
  location: '',
  linkedin: '',
  github: '',
  portfolio: '',
  summary: '',
  experience: [],
  education: [],
  skills: [],
  projects: [],
  certifications: [],
  achievements: [],
  languages: [],
});

const splitBlocks = (lines) => {
  const blocks = [];
  let current = [];
  for (const line of lines) {
    if (!line.trim()) {
      if (current.length) {
        blocks.push(current);
        current = [];
      }
    } else {
      current.push(line.trim());
    }
  }
  if (current.length) blocks.push(current);
  return blocks;
};

export const parseResumeText = (rawText) => {
  if (!rawText || typeof rawText !== 'string') return emptyResume();

  const rawLines = rawText.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
  const lines = rawLines.map((l) => l.trim()).filter(Boolean);
  if (lines.length === 0) return emptyResume();

  // Contact signals extracted from full text
  const emailMatch = rawText.match(/[\w.+-]+@[\w.-]+\.[a-zA-Z]{2,}/);
  const email = emailMatch ? emailMatch[0] : '';

  const phoneMatch = rawText.match(/(?:\+?\d{1,3}[-.\s]?)?(?:\(?\d{2,5}\)?[-.\s]?)\d{3,5}[-.\s]?\d{4,5}/);
  const phone = phoneMatch ? phoneMatch[0].trim() : '';

  const linkedinMatch = rawText.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[\w-]+/i);
  const linkedin = linkedinMatch ? normalizeUrl(linkedinMatch[0]) : '';

  const githubMatch = rawText.match(/(?:https?:\/\/)?(?:www\.)?github\.com\/[\w-]+/i);
  const github = githubMatch ? normalizeUrl(githubMatch[0]) : '';

  const urlMatches = rawText.match(/https?:\/\/[^\s,;|)]+/gi) || [];
  const portfolio =
    urlMatches.find((u) => !/linkedin\.com|github\.com|mailto:/i.test(u)) || '';

  // Group raw lines (keeping blank lines inside sections for entry splitting)
  const sectionLines = { header: [] };
  let currentSection = 'header';
  for (const rawLine of rawLines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      sectionLines[currentSection].push('');
      continue;
    }
    const matched = SECTION_KEYWORDS.find((s) => s.regex.test(trimmed));
    if (matched) {
      currentSection = matched.key;
      if (!sectionLines[currentSection]) sectionLines[currentSection] = [];
    } else {
      if (!sectionLines[currentSection]) sectionLines[currentSection] = [];
      sectionLines[currentSection].push(trimmed);
    }
  }

  const headerLines = (sectionLines.header || []).filter(Boolean);
  let fullName = '';
  let headline = '';
  let location = '';

  if (headerLines.length > 0) {
    const first = headerLines[0];
    if (!first.includes('@') && !/https?:|www\./i.test(first) && first.length <= 60) {
      fullName = first.replace(/\s+/g, ' ').trim();
    }
  }
  for (const line of headerLines.slice(1, 5)) {
    if (line.includes('@') || /linkedin\.com|github\.com|https?:\/\//i.test(line)) continue;
    if (!headline && line.length <= 90 && !/^\+?\d/.test(line)) {
      headline = line;
    } else if (!location && /,/.test(line) && line.length <= 60) {
      location = line;
    }
  }

  // Summary
  const summary = (sectionLines.summary || []).filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();

  // Skills — extract ALL real tokens grouped by category when formatted as "Category: a, b, c"
  const skillGroups = [];
  const uncategorized = new Set();
  for (const line of (sectionLines.skills || []).filter(Boolean)) {
    const cleaned = cleanBullet(line);
    const colonIdx = cleaned.indexOf(':');
    if (colonIdx > 1 && colonIdx < 36) {
      const cat = cleaned.slice(0, colonIdx).trim();
      const items = cleaned
        .slice(colonIdx + 1)
        .split(/[,;|•]/)
        .map((t) => t.trim())
        .filter((t) => t.length > 0 && t.length <= 40);
      if (items.length > 0) {
        skillGroups.push({ category: cat, skills: Array.from(new Set(items)) });
        continue;
      }
    }
    cleaned
      .split(/[,;|•]/)
      .map((t) => t.trim())
      .filter((t) => t.length > 0 && t.length <= 40)
      .forEach((t) => uncategorized.add(t));
  }
  if (uncategorized.size > 0) {
    skillGroups.push({ category: skillGroups.length ? 'Additional Skills' : 'Skills', skills: Array.from(uncategorized) });
  }

  // Experience
  const experience = splitBlocks(sectionLines.experience || []).map((block) => {
    const header = block[0] || '';
    const second = block[1] && !BULLET_RE.test(block[1]) ? block[1] : '';
    const dateLine = block.find((l) => DATE_RANGE_RE.test(l)) || '';
    const dateMatch = dateLine.match(DATE_RANGE_RE);
    const bullets = block
      .slice(second ? 2 : 1)
      .filter((l) => l !== dateLine && l.length > 3)
      .map(cleanBullet);
    return {
      position: cleanBullet(header.replace(DATE_RANGE_RE, '').trim()),
      company: second.replace(DATE_RANGE_RE, '').trim(),
      location: '',
      employmentType: '',
      startDate: dateMatch ? dateMatch[1] : '',
      endDate: dateMatch ? dateMatch[2] : '',
      currentlyWorking: Boolean(dateMatch && /present|current|now/i.test(dateMatch[2])),
      responsibilities: bullets,
      technologies: [],
    };
  }).filter((e) => e.position || e.company || e.responsibilities.length > 0);

  // Education
  const education = splitBlocks(sectionLines.education || []).map((block) => {
    const dateLine = block.find((l) => DATE_RANGE_RE.test(l)) || '';
    const dateMatch = dateLine.match(DATE_RANGE_RE);
    const scoreLine = block.find((l) => /(cgpa|gpa|percentage|%)/i.test(l)) || '';
    const scoreMatch = scoreLine.match(/(\d+(?:\.\d+)?\s*(?:\/\s*\d+(?:\.\d+)?|%|CGPA|GPA))/i);
    return {
      institution: cleanBullet(block[0] || ''),
      degree: cleanBullet(block[1] || ''),
      fieldOfStudy: '',
      location: '',
      startDate: dateMatch ? dateMatch[1] : '',
      endDate: dateMatch ? dateMatch[2] : '',
      score: scoreMatch ? scoreMatch[1].trim() : '',
      description: block.slice(2).filter((l) => l !== dateLine).join(' '),
    };
  }).filter((e) => e.institution || e.degree);

  // Projects
  const projects = splitBlocks(sectionLines.projects || []).map((block) => {
    const dateMatch = block[0]?.match(DATE_RANGE_RE);
    const projUrl = block.join(' ').match(/https?:\/\/[^\s,;|)]+/i)?.[0] || '';
    return {
      title: cleanBullet((block[0] || '').replace(DATE_RANGE_RE, '').trim()),
      description: block.slice(1).map(cleanBullet).join(' ').trim(),
      technologies: [],
      duration: dateMatch ? `${dateMatch[1]} - ${dateMatch[2]}` : '',
      github: /github\.com/i.test(projUrl) ? projUrl : '',
      liveDemo: projUrl && !/github\.com/i.test(projUrl) ? projUrl : '',
    };
  }).filter((p) => p.title || p.description);

  // Certifications, Achievements, Languages
  const certifications = (sectionLines.certifications || [])
    .filter(Boolean)
    .map((l) => ({ name: cleanBullet(l), issuer: '', date: '' }));

  const achievements = (sectionLines.achievements || [])
    .filter(Boolean)
    .map((l) => ({ title: cleanBullet(l), description: '' }));

  const languages = (sectionLines.languages || [])
    .filter(Boolean)
    .flatMap((l) => cleanBullet(l).split(/[,;|]/))
    .map((l) => l.trim())
    .filter(Boolean)
    .map((name) => ({ name, proficiency: '' }));

  return {
    fullName,
    headline,
    email,
    phone,
    location,
    linkedin,
    github,
    portfolio,
    summary,
    experience,
    education,
    skills: skillGroups,
    projects,
    certifications,
    achievements,
    languages,
  };
};
