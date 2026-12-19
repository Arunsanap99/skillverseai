/**
 * Preview data for portfolio templates.
 *
 * Uses the same shape as useStudentProfileStore so templates render the real user's
 * data when available, falling back to a clearly-labelled demo profile for template
 * browsing (no fake statistics/charts — only typical placeholder strings for fields
 * the user has not filled yet).
 *
 * The dashboard passes the live profile via `data`; this is the fallback used when
 * previewing a template before the user fills it in.
 */

export const DEMO_PORTFOLIO_DATA = {
  personalInfo: {
    fullName: 'Alex Chen',
    headline: 'Full-Stack Engineer · DSA & Cloud',
    bio: 'Builder of accessible learning and career tools. I ship end-to-end products with React, Node.js and cloud services.',
    email: 'alex.chen@example.com',
    location: 'Bengaluru, India',
    linkedin: 'linkedin.com/in/alexchen',
    github: 'github.com/alexchen-dev',
    portfolio: '',
    avatarUrl: '',
  },
  skills: [
    { name: 'React', verified: true },
    { name: 'Node.js', verified: true },
    { name: 'JavaScript', verified: true },
    { name: 'Tailwind CSS', verified: true },
    { name: 'Firebase', verified: false },
    { name: 'Python', verified: false },
  ],
  projects: [
    {
      id: 'demo-proj-1',
      title: 'SkillVerse AI — Career Ecosystem',
      description:
        'End-to-end full-stack platform with a Monaco DSA editor, deterministic test runner, ATS resume heuristics and placement management.',
      technologies: ['React', 'Node.js', 'Firestore', 'Tailwind', 'Vite'],
      github: 'https://github.com/',
      demo: '',
      featured: true,
      stars: 128,
    },
    {
      id: 'demo-proj-2',
      title: 'DistriCache — Distributed Cache',
      description:
        'In-memory cache with consistent hashing, LRU-K eviction and Raft leader election, with p99 latency benchmarks.',
      technologies: ['C++', 'gRPC', 'Redis', 'Docker'],
      github: 'https://github.com/',
      demo: '',
      featured: true,
      stars: 84,
    },
    {
      id: 'demo-proj-3',
      title: 'DocuRAG — Document Query Engine',
      description:
        'Retrieval-augmented engine over academic PDFs with embeddings, reciprocal rank fusion and citation extraction.',
      technologies: ['Python', 'FastAPI', 'Gemini', 'PostgreSQL'],
      github: 'https://github.com/',
      demo: '',
      featured: false,
      stars: 46,
    },
  ],
  experiences: [
    {
      id: 'demo-exp-1',
      role: 'Software Engineering Intern',
      company: 'Sample Tech (placeholder)',
      duration: 'Summer 2024',
      description: 'Built internal tooling and APIs.',
    },
  ],
  education: [
    {
      id: 'demo-edu-1',
      degree: 'B.E. Computer Science',
      institution: 'Sample University (placeholder)',
      duration: '2020 — 2024',
      description: '',
    },
  ],
  certifications: [
    {
      id: 'demo-cert-1',
      name: 'AWS Certified Cloud Practitioner',
      issuer: 'Amazon Web Services',
      issueDate: '2024',
    },
  ],
  contact: {},
};

export const portfolioDataFromProfile = (profile) => {
  const p = profile?.personalInfo || {};
  const data = {
    personalInfo: {
      fullName: p.fullName || p.displayName || '',
      headline: p.headline || '',
      bio: p.bio || '',
      email: p.email || '',
      location: p.location || '',
      linkedin: p.linkedin || '',
      github: p.github || '',
      portfolio: p.portfolio || '',
      avatarUrl: p.avatarUrl || '',
    },
    skills: profile?.skills || [],
    projects: profile?.projects || [],
    experiences: profile?.experiences || [],
    education: Array.isArray(profile?.education)
      ? profile.education
      : profile?.education?.history || [],
    certifications: profile?.certifications || [],
    contact: {},
  };
  // Return null if there is no real identity at all so the caller can decide (demo vs blank).
  const hasIdentity = Boolean(data.personalInfo.fullName || data.personalInfo.headline);
  return hasIdentity ? data : null;
};