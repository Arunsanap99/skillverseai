// Help & Support Service: Walkthroughs, FAQs, Architecture & Support Tickets

const TICKETS_KEY = 'skillverse_support_tickets';

export const SYSTEM_WALKTHROUGHS = [
  {
    id: 'dsa-platform',
    title: 'DSA Coding Platform',
    category: 'Learning & Practice',
    badge: 'Flagship',
    description: 'Master 3,392+ algorithmic interview problems with isolated sandboxed execution, 365-day streaks, and curated company tracks.',
    keyShortcuts: ['Ctrl + Enter: Run Code', 'Ctrl + S: Quick Save Draft', 'Alt + F: Auto-Format Code'],
    steps: [
      {
        step: 1,
        title: 'Select a Curated Track',
        text: 'Choose from Blind 75, NeetCode 150, FAANG High-Frequency, or Top 100 Liked problem sets tailored to your target company.',
      },
      {
        step: 2,
        title: 'Code with Multi-Language Support',
        text: 'Write solutions in C++, Java, Python, or JavaScript with instant auto-completion and syntax highlighting.',
      },
      {
        step: 3,
        title: 'Run Against Test Cases',
        text: 'Execute your logic against verified edge cases, memory limits, and time bounds with granular testcase diagnostics.',
      },
      {
        step: 4,
        title: 'Track Streaks & Submissions',
        text: 'Every accepted solution automatically lights up your 365-day heatmap and boosts your campus placement readiness score.',
      },
    ],
    route: '/app/learning/dsa-platform',
  },
  {
    id: 'communication-coach',
    title: 'AI Communication Coach',
    category: 'Soft Skills & Voice',
    badge: 'AI Speech',
    description: 'Real-time Web Speech recognition, audio waveform analytics, WPM pacing, and power vocabulary recommendations.',
    keyShortcuts: ['Spacebar: Start/Stop Mic', 'Ctrl + Shift + P: Listen to Model Answer', 'Esc: Reset Studio'],
    steps: [
      {
        step: 1,
        title: 'Pick a Real-World Scenario',
        text: 'Choose HR questions, system architecture presentations, conflict resolution, or 60-second elevator pitches.',
      },
      {
        step: 2,
        title: 'Record Your Spoken Answer',
        text: 'Speak into your microphone. The browser-native speech engine converts your voice to text live without server lag.',
      },
      {
        step: 3,
        title: 'Review Diagnostic Scores',
        text: 'Inspect your Fluency, WPM Pacing, Grammar, and Filler Word density (um, uh, basically) with color-coded feedback.',
      },
      {
        step: 4,
        title: 'Adopt Power Vocabulary',
        text: 'Replace casual phrasing with executive power phrases using our curated "Instead of X, say Y" interactive dictionary.',
      },
    ],
    route: '/app/learning/communication-coach',
  },
  {
    id: 'career-advisor',
    title: 'AI Career Advisor',
    category: 'Placement & Career',
    badge: 'Trajectory AI',
    description: 'Deterministic skill-gap diagnostics, target role roadmaps (SDE-1, Cloud, AI Engineer), and milestone tracking.',
    keyShortcuts: ['Ctrl + K: Search Roles', 'Enter: Generate Career Plan'],
    steps: [
      {
        step: 1,
        title: 'Set Your Primary Target Role',
        text: 'Select your target engineering profile (e.g. SDE-1, Frontend Architect, Backend Distributed Systems).',
      },
      {
        step: 2,
        title: 'Run Deterministic Gap Diagnostic',
        text: 'The AI checks your completed coursework and DSA benchmarks against industry requirements to surface missing competencies.',
      },
      {
        step: 3,
        title: 'Follow the Sprint Action Plan',
        text: 'Receive a prioritized semester-by-semester roadmap with actionable weekly goals, projects, and interview targets.',
      },
    ],
    route: '/app/learning/career-advisor',
  },
  {
    id: 'study-assistant',
    title: 'AI Study Assistant (RAG)',
    category: 'Academic Intelligence',
    badge: 'Vector RAG',
    description: 'Upload course PDFs, lecture slides, and notes to query an isolated retrieval-augmented generation AI workspace.',
    keyShortcuts: ['Ctrl + U: Upload Document', 'Ctrl + /: Ask Course Question'],
    steps: [
      {
        step: 1,
        title: 'Upload Course Materials',
        text: 'Ingest syllabi, textbooks, or semester slide decks into your private, isolated document workspace.',
      },
      {
        step: 2,
        title: 'Semantic Vector Retrieval',
        text: 'Ask conceptual questions. The engine extracts exact citations and mathematical formulas from your uploaded pages.',
      },
      {
        step: 3,
        title: 'Generate Practice Quizzes',
        text: 'Create instant self-assessment flashcards and multiple-choice questions to test your retention before midterms.',
      },
    ],
    route: '/app/learning/study-assistant',
  },
  {
    id: 'resume-builder',
    title: 'AI Resume Builder',
    category: 'Placement & Hiring',
    badge: 'ATS 90+',
    description: 'Craft ATS-optimized engineering resumes with bullet point strength metrics, action verb enhancement, and instant PDF generation.',
    keyShortcuts: ['Ctrl + P: Preview PDF', 'Ctrl + Shift + A: AI Bullet Point Polish'],
    steps: [
      {
        step: 1,
        title: 'Import Verified Profile Data',
        text: 'Pull projects, verified coding stats, education, and credentials directly from your student profile with one click.',
      },
      {
        step: 2,
        title: 'Optimize with AI Action Verbs',
        text: 'Transform plain task descriptions into high-impact XYZ formula achievements (Accomplished [X] as measured by [Y] by doing [Z]).',
      },
      {
        step: 3,
        title: 'Real-time ATS Scoring',
        text: 'View live keyword match benchmarks against top recruiter ATS parsers and download recruiter-ready PDFs.',
      },
    ],
    route: '/app/career/resume-builder',
  },
  {
    id: 'mock-interviews',
    title: 'AI Mock Interviews',
    category: 'Placement & Hiring',
    badge: 'Interview Simulator',
    description: 'Simulate high-stakes technical coding and behavioral interview rounds with deterministic scoring rubrics.',
    keyShortcuts: ['Alt + N: Next Question', 'Ctrl + Enter: Submit Response'],
    steps: [
      {
        step: 1,
        title: 'Configure Interview Round',
        text: 'Select company tier (Tier-1 Tech, Unicorn Startups, Service Giants) and interview type (Algorithms, System Design, STAR Behavioral).',
      },
      {
        step: 2,
        title: 'Engage with AI Evaluator',
        text: 'Answer probing follow-up questions regarding edge cases, time complexity optimizations, and architectural trade-offs.',
      },
      {
        step: 3,
        title: 'Detailed Scorecard & Feedback',
        text: 'Receive a comprehensive percentile breakdown, suggested model answers, and areas to review before real campus drives.',
      },
    ],
    route: '/app/career/mock-interviews',
  },
];

export const FAQ_CATEGORIES = [
  'All',
  'Account & Profile',
  'AI & Diagnostics',
  'DSA & Coding',
  'Campus Placement',
  'Security & Privacy',
];

export const FAQ_ITEMS = [
  {
    id: 'faq-1',
    category: 'DSA & Coding',
    question: 'How is my 365-day DSA submission streak calculated?',
    answer:
      'Your streak updates immediately whenever you submit a verified solution that passes all hidden test cases. The heatmap counts distinct calendar days in your local timezone. Submitting multiple solutions in one day increments your total solves count but counts as one active day on the heatmap.',
  },
  {
    id: 'faq-2',
    category: 'AI & Diagnostics',
    question: 'Does the AI Communication Coach record or store my raw voice on external servers?',
    answer:
      'No. The Communication Coach uses browser-native Web Speech recognition (SpeechRecognition API) directly on your device. Audio transcription occurs locally inside your web browser. Only the resulting text transcript is analyzed for WPM, fluency, and filler words. Your voice recordings never leave your client machine.',
  },
  {
    id: 'faq-3',
    category: 'Campus Placement',
    question: 'How do campus placement drives verify my coding benchmarks?',
    answer:
      'SkillVerse AI generates deterministic cryptographic proof hashes for verified benchmark completions. College placement cells and corporate recruiters view unalterable reports showing your exact test scores, runtime percentiles, and code originality indicators.',
  },
  {
    id: 'faq-4',
    category: 'AI & Diagnostics',
    question: 'What is the RAG architecture behind the AI Study Assistant?',
    answer:
      'Retrieval-Augmented Generation (RAG) breaks your uploaded course documents into semantic chunk embeddings stored in a vector index. When you ask a question, the assistant retrieves only the most relevant textbook passages and injects them as grounded context into the LLM prompt, virtually eliminating hallucinations.',
  },
  {
    id: 'faq-5',
    category: 'Security & Privacy',
    question: 'Can I export my learning records and delete my account at any time?',
    answer:
      'Yes. In Settings > Privacy & Data Export, you can download a full JSON archive containing all your solved problems, code snippets, resume drafts, and profile achievements. You can also permanently wipe your account and all associated data with one click.',
  },
  {
    id: 'faq-6',
    category: 'Account & Profile',
    question: 'How do I change the display theme or interface language?',
    answer:
      'Navigate to Settings > Appearance & Theme to toggle between Dark Navy (Midnight), Dark, Light, or System Auto modes. Under Language & Region, you can switch the entire interface between English, Hindi (हिंदी), and Marathi (मराठी).',
  },
  {
    id: 'faq-7',
    category: 'DSA & Coding',
    question: 'What compiler versions and execution limits apply to the code sandbox?',
    answer:
      'Our code execution cluster supports C++20 (GCC 13), Java 21 LTS, Python 3.12, and Node.js 20 LTS. Standard execution limits are 2.0 seconds CPU time and 256MB RAM per test case run.',
  },
  {
    id: 'faq-8',
    category: 'Campus Placement',
    question: 'Who can view my public portfolio link (/p/:username)?',
    answer:
      'By default, your public portfolio is visible to anyone with your link. You can change this in Settings > Privacy Controls to "Verified Recruiters Only" or "Private" whenever you wish.',
  },
];

export const SYSTEM_ARCHITECTURE = {
  pillars: [
    {
      title: 'Deterministic Verification Engine',
      description: 'Scores coding benchmarks, time complexity, and assessment tests using containerized sandboxes with rigid unit tests—not probabilistic guesses.',
      tag: 'Zero Fluff',
    },
    {
      title: 'Contextual Vector RAG Pipeline',
      description: 'Documents uploaded to Study Assistant are parsed into dense vector embeddings for sub-millisecond retrieval with exact mathematical citations.',
      tag: 'Grounded AI',
    },
    {
      title: 'Browser-Native Audio Intelligence',
      description: 'Communication Coach uses client-side Web Speech recognition and Web Speech Synthesis for instantaneous voice diagnostics without privacy exposure.',
      tag: 'Edge Voice',
    },
    {
      title: 'Cryptographic Placement Telemetry',
      description: 'Guarantees unalterable audit trails for academic institutions, ensuring recruiters review genuine candidate abilities without resume inflation.',
      tag: 'Enterprise Grade',
    },
  ],
  telemetry: [
    { service: 'Cloud Edge & API Gateway', status: 'Operational', latency: '24ms', uptime: '99.98%' },
    { service: 'Sandboxed Code Runner (C++, Java, Py)', status: 'Operational', latency: '48ms', uptime: '99.95%' },
    { service: 'Vector RAG Search Index', status: 'Operational', latency: '19ms', uptime: '99.99%' },
    { service: 'AI Speech & Inference Pipeline', status: 'Operational', latency: '180ms', uptime: '99.92%' },
  ],
};

export const INITIAL_TICKETS = [
  {
    id: 'TKT-8491',
    subject: 'Question on Course Schedule cycle detection edge test case #14',
    category: 'DSA & Coding',
    priority: 'Medium',
    status: 'Resolved',
    createdAt: '2 days ago',
    description: 'My topological sort implementation using Kahn\'s algorithm gave TLE on testcase 14 with 10,000 vertices.',
    resolutionNotes: 'Verified: Test case had a dense cycle. Optimizing adjacency list vector allocation resolved the time overhead.',
  },
  {
    id: 'TKT-9204',
    subject: 'Request support for Marathi terminology in Operating Systems notes',
    category: 'AI Study Assistant',
    priority: 'Low',
    status: 'In Progress',
    createdAt: 'Yesterday',
    description: 'Requesting bilingual technical glossaries for OS terms like Paging and Virtual Memory.',
    resolutionNotes: 'Assigned to the Localization & Academic Team. Draft vocabulary glossary in review.',
  },
];

export const getSavedTickets = () => {
  try {
    const raw = localStorage.getItem(TICKETS_KEY);
    if (!raw) {
      localStorage.setItem(TICKETS_KEY, JSON.stringify(INITIAL_TICKETS));
      return INITIAL_TICKETS;
    }
    return JSON.parse(raw);
  } catch (e) {
    return INITIAL_TICKETS;
  }
};

export const createSupportTicket = ({ subject, category, priority, description }) => {
  try {
    const tickets = getSavedTickets();
    const newTicket = {
      id: `TKT-${Math.floor(1000 + Math.random() * 9000)}`,
      subject,
      category,
      priority,
      status: 'Under Review',
      createdAt: 'Just now',
      description,
      resolutionNotes: 'Your ticket has been logged and queued for platform engineering review. Expect response within 2-4 hours.',
    };
    const updated = [newTicket, ...tickets];
    localStorage.setItem(TICKETS_KEY, JSON.stringify(updated));
    return newTicket;
  } catch (e) {
    console.error('Error creating ticket:', e);
    return null;
  }
};

