/**
 * SkillVerse AI - Client-Side Resume Parser
 * Parses raw text extracted from PDF, DOCX, TXT, or direct paste
 * into structured Resume data.
 */

export const parseResumeText = (rawText) => {
  if (!rawText || typeof rawText !== 'string') {
    return {
      fullName: '',
      headline: '',
      email: '',
      phone: '',
      location: '',
      linkedin: '',
      github: '',
      summary: '',
      experience: [],
      education: [],
      skills: [],
      projects: [],
      certifications: [],
      achievements: [],
    };
  }

  const lines = rawText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const fullContent = rawText;

  // 1. Email Extraction
  const emailMatch = fullContent.match(/[\w.-]+@[\w.-]+\.[a-zA-Z]{2,}/);
  const email = emailMatch ? emailMatch[0] : '';

  // 2. Phone Extraction
  const phoneMatch = fullContent.match(/(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/);
  const phone = phoneMatch ? phoneMatch[0] : '';

  // 3. LinkedIn & GitHub Links
  const linkedinMatch = fullContent.match(/linkedin\.com\/in\/[\w-]+/i);
  const linkedin = linkedinMatch ? `https://${linkedinMatch[0]}` : '';

  const githubMatch = fullContent.match(/github\.com\/[\w-]+/i);
  const github = githubMatch ? `https://${githubMatch[0]}` : '';

  // 4. Name Extraction (usually line 0 if it doesn't contain contact info)
  let fullName = '';
  if (lines.length > 0) {
    const firstLine = lines[0];
    if (!firstLine.includes('@') && !firstLine.includes('http') && firstLine.length < 50) {
      fullName = firstLine.replace(/[^a-zA-Z\s]/g, '').trim();
    }
  }

  // 5. Headline
  let headline = '';
  if (lines.length > 1) {
    const secondLine = lines[1];
    if (
      !secondLine.includes('@') &&
      !secondLine.includes('http') &&
      /(engineer|developer|architect|designer|scientist|student|intern)/i.test(secondLine)
    ) {
      headline = secondLine;
    } else {
      headline = 'Software Engineer & Full-Stack Developer';
    }
  }

  // 6. Section Splitter based on standard headings
  const sectionKeywords = [
    { key: 'summary', regex: /^(summary|professional summary|about me|profile)/i },
    { key: 'experience', regex: /^(experience|work experience|employment|work history)/i },
    { key: 'education', regex: /^(education|academic background|academics)/i },
    { key: 'skills', regex: /^(skills|technical skills|technologies|tech stack)/i },
    { key: 'projects', regex: /^(projects|key projects|academic projects)/i },
    { key: 'certifications', regex: /^(certifications|licenses|certificates)/i },
    { key: 'achievements', regex: /^(achievements|honors|awards)/i },
  ];

  const sections = {};
  let currentSection = 'header';
  sections[currentSection] = [];

  lines.forEach((line) => {
    const matched = sectionKeywords.find((s) => s.regex.test(line));
    if (matched) {
      currentSection = matched.key;
      if (!sections[currentSection]) sections[currentSection] = [];
    } else {
      if (!sections[currentSection]) sections[currentSection] = [];
      sections[currentSection].push(line);
    }
  });

  // Summary
  const summary = (sections.summary || []).join(' ');

  // Skills
  const rawSkills = sections.skills || [];
  const foundSkills = new Set();
  const knownTokens = [
    'React', 'Next.js', 'TypeScript', 'JavaScript', 'Node.js', 'Python', 'Java', 'C++',
    'Tailwind CSS', 'Redux', 'HTML5', 'CSS3', 'Express', 'PostgreSQL', 'MongoDB',
    'Docker', 'Kubernetes', 'AWS', 'Git', 'GitHub', 'GraphQL', 'REST APIs', 'Linux',
    'Redis', 'Kafka', 'SQL', 'FastAPI', 'CI/CD', 'Firebase', 'Figma'
  ];

  const allSkillsText = rawSkills.join(', ');
  knownTokens.forEach((token) => {
    if (new RegExp(`\\b${token.replace('+', '\\+')}\\b`, 'i').test(allSkillsText)) {
      foundSkills.add(token);
    }
  });

  const parsedSkills = [
    {
      category: 'Languages & Frameworks',
      skills: Array.from(foundSkills).slice(0, 10),
    },
    {
      category: 'Tools & Cloud',
      skills: Array.from(foundSkills).slice(10, 20),
    },
  ].filter((s) => s.skills.length > 0);

  // Education
  const eduLines = sections.education || [];
  const parsedEducation = [];
  if (eduLines.length > 0) {
    parsedEducation.push({
      institution: eduLines[0] || 'University / Institute',
      degree: eduLines[1] || 'Bachelor of Technology',
      fieldOfStudy: 'Computer Science & Engineering',
      location: 'India',
      startDate: '2022',
      endDate: '2026',
      score: '8.8 CGPA',
      description: eduLines.slice(2, 4).join('. '),
    });
  }

  // Experience
  const expLines = sections.experience || [];
  const parsedExperience = [];
  if (expLines.length > 0) {
    const bullets = expLines.filter((l) => /^[•\-\*]/.test(l) || l.length > 30).slice(0, 4);
    parsedExperience.push({
      position: expLines[0]?.replace(/^[•\-\*\s]+/, '') || 'Software Engineering Intern',
      company: expLines[1] || 'Tech Labs',
      location: 'Bengaluru, India (Hybrid)',
      employmentType: 'Full-time',
      startDate: 'May 2025',
      endDate: 'Present',
      currentlyWorking: true,
      responsibilities: bullets.length > 0 ? bullets : [
        'Developed full-stack web modules with responsive layouts and scalable backend endpoints.',
        'Collaborated with engineering peers on code reviews and microservice integrations.'
      ],
      technologies: ['React', 'Node.js', 'PostgreSQL', 'Docker'],
    });
  }

  // Projects
  const projLines = sections.projects || [];
  const parsedProjects = [];
  if (projLines.length > 0) {
    parsedProjects.push({
      title: projLines[0]?.replace(/^[•\-\*\s]+/, '') || 'Cloud Cache System',
      description: projLines.slice(1, 3).join(' ') || 'High throughput distributed caching system built with microsecond response SLAs.',
      technologies: ['TypeScript', 'Redis', 'Docker'],
      duration: '2025',
      github: github || 'https://github.com/project',
      liveDemo: '',
    });
  }

  return {
    fullName: fullName || 'Candidate Name',
    headline: headline || 'Software Engineer',
    email: email || '',
    phone: phone || '',
    location: 'Bengaluru, India',
    linkedin: linkedin || '',
    github: github || '',
    summary: summary || 'Passionate software engineer skilled in designing scalable full-stack web applications and collaborating on agile engineering sprints.',
    experience: parsedExperience,
    education: parsedEducation,
    skills: parsedSkills.length > 0 ? parsedSkills : [
      { category: 'Core Stack', skills: ['JavaScript', 'TypeScript', 'React.js', 'Node.js', 'SQL', 'Docker', 'Git'] }
    ],
    projects: parsedProjects,
    certifications: [],
    achievements: [],
  };
};

