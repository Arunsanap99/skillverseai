import { create } from 'zustand';

const STORAGE_KEY = 'skillverse_student_profile_data';

const loadSavedProfile = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (data.personalInfo) {
      if (data.personalInfo.fullName === 'Alex Chen') data.personalInfo.fullName = '';
      if (data.personalInfo.phone === '+91 98765 43210' || data.personalInfo.phone === '98765 43210') {
        data.personalInfo.phone = '';
      }
      if (data.personalInfo.location === 'Bengaluru, Karnataka, India') {
        data.personalInfo.location = '';
      }
      if (data.personalInfo.headline?.includes('Aspiring SDE @ Tier-1 Tech') || data.personalInfo.headline?.includes('Distributed Systems')) {
        data.personalInfo.headline = '';
      }
      if (data.personalInfo.bio?.includes('Passionate computer science senior') || data.personalInfo.bio?.includes('Proactive Full-Stack Software Engineer')) {
        data.personalInfo.bio = '';
      }
    }
    if (data.education?.history) {
      data.education.history = data.education.history.map((h, i) => ({
        ...h,
        id: h.id || `edu-${i + 1}`,
      }));
    }
    return data;
  } catch (e) {
    return null;
  }
};

const saveProfileToStorage = (state) => {
  try {
    const toSave = {
      personalInfo: state.personalInfo,
      education: state.education,
      skills: state.skills,
      experiences: state.experiences,
      projects: state.projects,
      certifications: state.certifications,
      achievements: state.achievements,
      careerPreferences: state.careerPreferences,
      resume: state.resume,
      profileStrength: state.profileStrength,
      insights: state.insights,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
  } catch (e) {
    // ignore
  }
};

const defaultProfileData = {
  personalInfo: {
    fullName: '',
    displayName: '',
    headline: '',
    bio: '',
    email: '',
    phone: '',
    location: '',
    dob: '',
    avatarUrl: '',
    linkedin: '',
    github: '',
    portfolio: '',
    leetcode: '',
    status: '',
    verifiedStudent: false,
  },

  education: {
    college: 'National Institute of Technology (NIT)',
    degree: 'Bachelor of Technology (B.Tech)',
    specialization: 'Computer Science & Engineering',
    academicYear: 'Final Year (Semester 7)',
    graduationYear: 2026,
    cgpa: 8.92,
    maxCgpa: 10.0,
    history: [
      {
        id: 'edu-1',
        institution: 'National Institute of Technology',
        degree: 'B.Tech in Computer Science and Engineering',
        duration: '2022 - 2026',
        score: '8.92 CGPA',
        details: 'Dean’s Honor List (Semesters 3, 4, 5). Core focus in Distributed Systems, Algorithms, and Operating Systems.',
      },
      {
        id: 'edu-2',
        institution: 'Delhi Public School, R.K. Puram',
        degree: 'Senior Secondary (Class XII) — CBSE Science (PCM)',
        duration: '2020 - 2022',
        score: '95.4%',
        details: 'Merit Certificate in Computer Science (Python/SQL) and Mathematics.',
      },
      {
        id: 'edu-3',
        institution: 'Delhi Public School, R.K. Puram',
        degree: 'Secondary School (Class X) — CBSE',
        duration: '2018 - 2020',
        score: '96.8%',
        details: 'National Science Olympiad State Rank 14.',
      },
    ],
    coursework: [
      'Data Structures & Algorithms',
      'Operating Systems',
      'Database Management Systems',
      'Computer Networks',
      'Distributed Systems Architecture',
      'Deep Learning & NLP',
      'Object Oriented System Design',
    ],
  },

  skills: [
    { id: '1', name: 'JavaScript (ES6+)', category: 'Languages', proficiency: 5, level: 'Mastery', verified: true },
    { id: '2', name: 'Python', category: 'Languages', proficiency: 5, level: 'Mastery', verified: true },
    { id: '3', name: 'C++', category: 'Languages', proficiency: 4, level: 'Advanced', verified: true },
    { id: '4', name: 'SQL & PostgreSQL', category: 'Languages', proficiency: 4, level: 'Advanced', verified: true },
    { id: '5', name: 'React.js', category: 'Frontend', proficiency: 5, level: 'Mastery', verified: true },
    { id: '6', name: 'Tailwind CSS', category: 'Frontend', proficiency: 5, level: 'Mastery', verified: true },
    { id: '7', name: 'Node.js & Express', category: 'Backend', proficiency: 4, level: 'Advanced', verified: true },
    { id: '8', name: 'Cloud Firestore', category: 'Backend', proficiency: 4, level: 'Advanced', verified: true },
    { id: '9', name: 'Docker & Containers', category: 'DevOps & Cloud', proficiency: 3, level: 'Intermediate', verified: false },
    { id: '10', name: 'Redis Caching', category: 'Backend', proficiency: 4, level: 'Advanced', verified: true },
    { id: '11', name: 'System Design', category: 'Core CS', proficiency: 4, level: 'Advanced', verified: true },
    { id: '12', name: 'Technical Communication', category: 'Soft Skills', proficiency: 4, level: 'Advanced', verified: true },
  ],

  experiences: [
    {
      id: 'exp-1',
      role: 'Software Engineering Intern',
      company: 'Razorpay Tech Labs',
      location: 'Bengaluru, India (Hybrid)',
      duration: 'May 2025 - Aug 2025 (4 mos)',
      type: 'Internship',
      responsibilities: [
        'Architected an idempotent payment webhook retry pipeline utilizing Node.js, Redis, and Kafka, reducing event loss by 34%.',
        'Implemented distributed circuit breaker patterns for third-party banking gateway fallbacks handling 12,000 req/min.',
        'Collaborated with senior staff engineers in daily design reviews, unit testing with Vitest, and CI/CD automation.',
      ],
      technologies: ['Node.js', 'Express', 'Redis', 'Kafka', 'PostgreSQL', 'Docker'],
    },
    {
      id: 'exp-2',
      role: 'Undergraduate AI Research Fellow',
      company: 'NIT Center for Artificial Intelligence',
      location: 'Bengaluru, India',
      duration: 'Jan 2025 - Apr 2025 (4 mos)',
      type: 'Research',
      responsibilities: [
        'Fine-tuned open-source small language models for multi-hop academic question answering with quantized LoRA adapters.',
        'Engineered semantic document chunking algorithms and evaluated RAG retrieval precision against dense vector indexes.',
        'Co-authored research pre-print submitted to IEEE International Conference on Educational Technologies.',
      ],
      technologies: ['Python', 'PyTorch', 'Hugging Face', 'FastAPI', 'ChromaDB'],
    },
  ],

  projects: [
    {
      id: 'proj-1',
      title: 'SkillVerse AI — Educational & Career Ecosystem',
      description: 'End-to-end full-stack SaaS platform integrating Monaco DSA code editor, deterministic test runner, ATS resume heuristics, and campus placement management.',
      technologies: ['React', 'Node.js', 'Firestore', 'Tailwind CSS', 'Vite', 'Zustand'],
      github: 'https://github.com/alexchen-dev/skillverse-ai',
      demo: 'https://skillverse.ai',
      featured: true,
      stars: 128,
    },
    {
      id: 'proj-2',
      title: 'DistriCache — High-Throughput In-Memory Cache',
      description: 'Distributed key-value store with consistent hashing, LRU-K cache eviction policy, Raft leader election, and sub-millisecond p99 latency benchmarks.',
      technologies: ['C++', 'gRPC', 'Docker', 'Linux Systems', 'Redis'],
      github: 'https://github.com/alexchen-dev/districache',
      demo: 'https://districache.dev',
      featured: true,
      stars: 84,
    },
    {
      id: 'proj-3',
      title: 'DocuRAG — Semantic Document Query Engine',
      description: 'Retrieval-augmented generation engine supporting academic PDFs, vector embeddings, reciprocal rank fusion, and precise citation extraction.',
      technologies: ['Python', 'FastAPI', 'Gemini API', 'PostgreSQL', 'Docker'],
      github: 'https://github.com/alexchen-dev/docu-rag',
      demo: 'https://docurag.app',
      featured: false,
      stars: 46,
    },
  ],

  certifications: [
    {
      id: 'cert-1',
      name: 'AWS Certified Cloud Practitioner',
      issuer: 'Amazon Web Services (AWS)',
      issueDate: 'October 2024',
      expiryDate: 'October 2027',
      credentialId: 'AWS-CCP-948201',
      verifyUrl: 'https://aws.amazon.com/verification',
    },
    {
      id: 'cert-2',
      name: 'Meta Front-End Developer Professional Certificate',
      issuer: 'Meta',
      issueDate: 'July 2024',
      expiryDate: 'Does not expire',
      credentialId: 'META-FED-831902',
      verifyUrl: 'https://coursera.org/verify/meta',
    },
    {
      id: 'cert-3',
      name: 'Google Cloud Generative AI Leader',
      issuer: 'Google Cloud',
      issueDate: 'January 2025',
      expiryDate: 'January 2028',
      credentialId: 'GCP-GENAI-10293',
      verifyUrl: 'https://cloud.google.com/certification',
    },
  ],

  achievements: [
    {
      id: 'ach-1',
      title: 'Winner — Smart India Hackathon (SIH 2024)',
      organization: 'Ministry of Education & AICTE',
      year: '2024',
      description: 'Secured 1st Place nationally in EdTech category out of 1,200+ collegiate teams for building an accessible offline learning agent.',
    },
    {
      id: 'ach-2',
      title: 'Knight @ LeetCode (Rating: 2,048)',
      organization: 'LeetCode Competitive Programming',
      year: '2024 - Present',
      description: 'Ranked in the top 4.2% globally with over 140+ accepted algorithmic problem solutions and biweekly contest participation.',
    },
    {
      id: 'ach-3',
      title: 'Department Academic Merit Award',
      organization: 'NIT Department of Computer Science',
      year: '2023 - 2024',
      description: 'Ranked Top 3 in CSE batch based on overall cumulative academic grade performance.',
    },
  ],

  careerPreferences: {
    targetRoles: [
      'Software Development Engineer (SDE-1)',
      'Full-Stack Developer',
      'Backend Systems Engineer',
      'Distributed Systems Engineer',
    ],
    preferredLocations: ['Bengaluru', 'Hyderabad', 'Pune', 'Remote'],
    workMode: 'Hybrid / Remote / On-Site',
    preferredIndustries: ['FinTech & Payments', 'Cloud Infrastructure & SaaS', 'AI & Developer Platforms'],
    expectedCtc: '₹18,00,000 - ₹28,00,000 / year (18-28 LPA)',
    availability: 'June 2026 Batch (Available for 6-Month Final Sem Internship from Jan 2026)',
    relocation: true,
  },

  resume: {
    fileName: 'Software_Engineer_Resume.pdf',
    uploadedAt: '2 days ago',
    fileSize: '148 KB',
    atsScore: 92,
    parsedSkills: 24,
  },

  // Profile Insights & AI Diagnostics
  profileStrength: 85,
  insights: {
    missingItems: [
      { id: '1', label: 'Upload latest semester transcript', completed: false, impact: '+5%' },
      { id: '2', label: 'Add 1 more system design project demo', completed: false, impact: '+10%' },
      { id: '3', label: 'Verified College Institutional Email', completed: true, impact: 'Done' },
      { id: '4', label: 'Added 3+ High-Impact Projects with Live Links', completed: true, impact: 'Done' },
    ],
    aiSuggestions: [
      'Your distributed webhook experience at Razorpay includes strong metrics. Adding quantitative memory benchmarks to your DistriCache project will elevate your profile for Tier-1 Systems roles.',
      'ATS heuristic highlights high synergy with Google Cloud and Microsoft IDC campus placement drive requirements.',
    ],
  },
};

const saved = loadSavedProfile();
const initialProfile = saved ? { ...defaultProfileData, ...saved } : defaultProfileData;

export const useStudentProfileStore = create((set, get) => ({
  ...initialProfile,

  // Modal State
  isEditModalOpen: false,
  setEditModalOpen: (open) => set({ isEditModalOpen: open }),

  /**
   * Automatically synchronizes the student profile identity with authenticated user data
   */
  syncWithAuthUser: (authUser) => {
    if (!authUser) return;
    const rawName = authUser.displayName || authUser.name;
    const rawEmail = authUser.email;
    const rawPhoto = authUser.photoURL || authUser.avatarUrl;

    set((state) => {
      const updatedPersonal = { ...state.personalInfo };
      let changed = false;

      if (rawName && rawName.trim() && (updatedPersonal.fullName === 'Alex Chen' || !updatedPersonal.fullName || updatedPersonal.fullName !== rawName.trim())) {
        updatedPersonal.fullName = rawName.trim();
        updatedPersonal.displayName = rawName.trim().split(' ')[0] || rawName.trim();
        const slug = rawName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
        updatedPersonal.portfolio = `https://skillverse.ai/p/${slug}`;
        if (updatedPersonal.github?.includes('alexchen')) {
          updatedPersonal.github = `https://github.com/${slug}`;
        }
        if (updatedPersonal.linkedin?.includes('alexchen')) {
          updatedPersonal.linkedin = `https://linkedin.com/in/${slug}`;
        }
        changed = true;
      }

      // Always purge lingering dummy phone, location, headline, bio
      if (updatedPersonal.phone === '+91 98765 43210' || updatedPersonal.phone === '98765 43210') {
        updatedPersonal.phone = '';
        changed = true;
      }
      if (updatedPersonal.location === 'Bengaluru, Karnataka, India') {
        updatedPersonal.location = '';
        changed = true;
      }
      if (updatedPersonal.headline?.includes('Aspiring SDE @ Tier-1 Tech') || updatedPersonal.headline?.includes('Distributed Systems & Cloud Platforms')) {
        updatedPersonal.headline = '';
        changed = true;
      }
      if (updatedPersonal.bio?.includes('Passionate computer science senior') || updatedPersonal.bio?.includes('Proactive Full-Stack Software Engineer')) {
        updatedPersonal.bio = '';
        changed = true;
      }

      if (rawEmail && rawEmail.trim() && (updatedPersonal.email === 'alex.chen@skillverse.edu' || !updatedPersonal.email || updatedPersonal.email !== rawEmail.trim())) {
        updatedPersonal.email = rawEmail.trim();
        changed = true;
      }

      if (rawPhoto && rawPhoto.trim() && updatedPersonal.avatarUrl !== rawPhoto.trim()) {
        updatedPersonal.avatarUrl = rawPhoto.trim();
        changed = true;
      }

      const effectiveName = updatedPersonal.fullName || 'Student';
      const cleanFileName = `${effectiveName.replace(/\s+/g, '_')}_Software_Engineer_Resume.pdf`;

      const nextState = {
        ...state,
        personalInfo: updatedPersonal,
        resume: {
          ...state.resume,
          fileName: cleanFileName,
        },
      };

      if (changed) {
        saveProfileToStorage(nextState);
      }

      return nextState;
    });
  },

  // Actions
  toggleChecklistItem: (id) =>
    set((state) => {
      const updated = state.insights.missingItems.map((item) => {
        if (item.id === id) {
          return { ...item, completed: !item.completed };
        }
        return item;
      });

      const completedCount = updated.filter((i) => i.completed).length;
      const baseStrength = 70;
      const newStrength = Math.min(100, baseStrength + completedCount * 7.5);

      const nextState = {
        insights: {
          ...state.insights,
          missingItems: updated,
        },
        profileStrength: Math.round(newStrength),
      };

      saveProfileToStorage({ ...state, ...nextState });
      return nextState;
    }),

  // 1. Personal Info Actions
  updatePersonalInfo: (updates) =>
    set((state) => {
      const nextState = {
        personalInfo: { ...state.personalInfo, ...updates },
      };
      saveProfileToStorage({ ...state, ...nextState });
      return nextState;
    }),

  // 2. Education Actions
  updateEducation: (updates) =>
    set((state) => {
      const nextState = {
        education: { ...state.education, ...updates },
      };
      saveProfileToStorage({ ...state, ...nextState });
      return nextState;
    }),

  addEducationHistory: (newEdu) =>
    set((state) => {
      const itemWithId = {
        ...newEdu,
        id: newEdu.id || `edu-${Date.now()}`,
      };
      const nextState = {
        education: {
          ...state.education,
          history: [...state.education.history, itemWithId],
        },
      };
      saveProfileToStorage({ ...state, ...nextState });
      return nextState;
    }),

  updateEducationHistory: (id, updates) =>
    set((state) => {
      const updatedHistory = state.education.history.map((h) =>
        h.id === id ? { ...h, ...updates } : h
      );
      const nextState = {
        education: {
          ...state.education,
          history: updatedHistory,
        },
      };
      saveProfileToStorage({ ...state, ...nextState });
      return nextState;
    }),

  deleteEducationHistory: (id) =>
    set((state) => {
      const nextState = {
        education: {
          ...state.education,
          history: state.education.history.filter((h) => h.id !== id),
        },
      };
      saveProfileToStorage({ ...state, ...nextState });
      return nextState;
    }),

  addCoursework: (name) =>
    set((state) => {
      const cleanName = name.trim();
      if (!cleanName || state.education.coursework.includes(cleanName)) return state;
      const nextState = {
        education: {
          ...state.education,
          coursework: [...state.education.coursework, cleanName],
        },
      };
      saveProfileToStorage({ ...state, ...nextState });
      return nextState;
    }),

  removeCoursework: (name) =>
    set((state) => {
      const nextState = {
        education: {
          ...state.education,
          coursework: state.education.coursework.filter((c) => c !== name),
        },
      };
      saveProfileToStorage({ ...state, ...nextState });
      return nextState;
    }),

  // 3. Career Preferences Actions
  updateCareerPreferences: (updates) =>
    set((state) => {
      const nextState = {
        careerPreferences: { ...state.careerPreferences, ...updates },
      };
      saveProfileToStorage({ ...state, ...nextState });
      return nextState;
    }),

  // 4. Skills Actions
  addSkill: (newSkill) =>
    set((state) => {
      const nextState = {
        skills: [...state.skills, { ...newSkill, id: `skill-${Date.now()}` }],
      };
      saveProfileToStorage({ ...state, ...nextState });
      return nextState;
    }),

  updateSkill: (id, updates) =>
    set((state) => {
      const nextState = {
        skills: state.skills.map((s) => (s.id === id ? { ...s, ...updates } : s)),
      };
      saveProfileToStorage({ ...state, ...nextState });
      return nextState;
    }),

  removeSkill: (id) =>
    set((state) => {
      const nextState = {
        skills: state.skills.filter((s) => s.id !== id),
      };
      saveProfileToStorage({ ...state, ...nextState });
      return nextState;
    }),

  // 5. Experience Actions
  addExperience: (newExp) =>
    set((state) => {
      const nextState = {
        experiences: [{ ...newExp, id: `exp-${Date.now()}` }, ...state.experiences],
      };
      saveProfileToStorage({ ...state, ...nextState });
      return nextState;
    }),

  updateExperience: (id, updates) =>
    set((state) => {
      const nextState = {
        experiences: state.experiences.map((e) => (e.id === id ? { ...e, ...updates } : e)),
      };
      saveProfileToStorage({ ...state, ...nextState });
      return nextState;
    }),

  deleteExperience: (id) =>
    set((state) => {
      const nextState = {
        experiences: state.experiences.filter((e) => e.id !== id),
      };
      saveProfileToStorage({ ...state, ...nextState });
      return nextState;
    }),

  // 6. Projects Actions
  addProject: (newProject) =>
    set((state) => {
      const nextState = {
        projects: [{ ...newProject, id: `proj-${Date.now()}` }, ...state.projects],
      };
      saveProfileToStorage({ ...state, ...nextState });
      return nextState;
    }),

  updateProject: (id, updates) =>
    set((state) => {
      const nextState = {
        projects: state.projects.map((p) => (p.id === id ? { ...p, ...updates } : p)),
      };
      saveProfileToStorage({ ...state, ...nextState });
      return nextState;
    }),

  deleteProject: (id) =>
    set((state) => {
      const nextState = {
        projects: state.projects.filter((p) => p.id !== id),
      };
      saveProfileToStorage({ ...state, ...nextState });
      return nextState;
    }),

  // 7. Certifications Actions
  addCertification: (newCert) =>
    set((state) => {
      const nextState = {
        certifications: [...state.certifications, { ...newCert, id: `cert-${Date.now()}` }],
      };
      saveProfileToStorage({ ...state, ...nextState });
      return nextState;
    }),

  updateCertification: (id, updates) =>
    set((state) => {
      const nextState = {
        certifications: state.certifications.map((c) => (c.id === id ? { ...c, ...updates } : c)),
      };
      saveProfileToStorage({ ...state, ...nextState });
      return nextState;
    }),

  deleteCertification: (id) =>
    set((state) => {
      const nextState = {
        certifications: state.certifications.filter((c) => c.id !== id),
      };
      saveProfileToStorage({ ...state, ...nextState });
      return nextState;
    }),

  // 8. Achievements Actions
  addAchievement: (newAch) =>
    set((state) => {
      const nextState = {
        achievements: [...state.achievements, { ...newAch, id: `ach-${Date.now()}` }],
      };
      saveProfileToStorage({ ...state, ...nextState });
      return nextState;
    }),

  updateAchievement: (id, updates) =>
    set((state) => {
      const nextState = {
        achievements: state.achievements.map((a) => (a.id === id ? { ...a, ...updates } : a)),
      };
      saveProfileToStorage({ ...state, ...nextState });
      return nextState;
    }),

  deleteAchievement: (id) =>
    set((state) => {
      const nextState = {
        achievements: state.achievements.filter((a) => a.id !== id),
      };
      saveProfileToStorage({ ...state, ...nextState });
      return nextState;
    }),
}));
