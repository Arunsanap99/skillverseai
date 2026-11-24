import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { geminiRAGService } from './geminiRAG.service.js';

/**
 * Generates an in-depth, multi-level architectural flowchart TD with subgraphs,
 * milestone gates, deliverables, and transition pathways for Mermaid.js
 */
export const generateDeepMermaidFlowchart = (phases = [], projects = [], goal = 'Target Career') => {
  const lines = ['flowchart TD'];

  // Professional class styling definitions
  lines.push('    classDef startNode fill:#4f46e5,stroke:#818cf8,stroke-width:2px,color:#ffffff,font-weight:bold;');
  lines.push('    classDef checkpoint fill:#7c3aed,stroke:#a78bfa,stroke-width:1.5px,color:#ffffff;');
  lines.push('    classDef projNode fill:#059669,stroke:#34d399,stroke-width:2px,color:#ffffff,font-weight:bold;');
  lines.push('    classDef topicNode fill:#1e293b,stroke:#475569,stroke-width:1px,color:#f8fafc;');
  lines.push('    classDef goalNode fill:#059669,stroke:#10b981,stroke-width:3px,color:#ffffff,font-weight:bold;');

  const cleanGoal = (goal || 'Software Engineering').replace(/["\\]/g, '').slice(0, 32);
  lines.push(`    Start["🎯 Career Direction: ${cleanGoal}"]:::startNode`);

  let prevCheckpoint = 'Start';

  const validPhases = phases && phases.length > 0 ? phases : [
    { title: 'Foundations & Algorithmic Core', duration: 'Weeks 1-4', topics: ['Language Idioms', 'Complexity & Memory', 'Linear Structures'], completionCriteria: 'Solve 40+ LeetCode Easy/Medium' },
    { title: 'Core Architecture & APIs', duration: 'Weeks 5-10', topics: ['RESTful APIs', 'Database Indexing', 'Auth & JWT'], completionCriteria: 'Deploy Tested CRUD Service' },
    { title: 'Full-Stack & Cloud Systems', duration: 'Weeks 11-16', topics: ['Frontend UI Stores', 'Docker Containers', 'CI/CD Pipelines'], completionCriteria: 'Live Production System' },
    { title: 'Placement Sprints & System Design', duration: 'Weeks 17-24', topics: ['Distributed Caching', 'Advanced DP & Graphs', 'STAR Behavioral'], completionCriteria: 'Score >85% in AI Mocks' },
  ];

  validPhases.forEach((phase, idx) => {
    const pNum = idx + 1;
    const safeTitle = (phase.title || `Phase ${pNum}`).replace(/["\\]/g, '').slice(0, 35);
    const safeDuration = (phase.duration || `Weeks ${(idx * 4) + 1}-${(idx + 1) * 4}`).replace(/["\\]/g, '').slice(0, 16);
    const sgId = `SG_${pNum}`;

    lines.push(`    subgraph ${sgId} ["Phase ${pNum}: ${safeTitle} (${safeDuration})"]`);

    // Top 2-3 topics
    const rawTopics = Array.isArray(phase.topics) && phase.topics.length > 0
      ? phase.topics.slice(0, 3)
      : ['Core Fundamentals', 'Architectural Patterns', 'Hands-on Coding'];

    rawTopics.forEach((t, tIdx) => {
      const tNodeId = `P${pNum}_T${tIdx + 1}`;
      const safeTopic = String(t).replace(/["\\]/g, '').slice(0, 30);
      lines.push(`        ${tNodeId}["📚 ${safeTopic}"]:::topicNode`);
      if (tIdx > 0) {
        lines.push(`        P${pNum}_T${tIdx} --> ${tNodeId}`);
      }
    });

    const firstTopicId = `P${pNum}_T1`;
    const lastTopicId = `P${pNum}_T${rawTopics.length}`;

    // Project deliverable if present for this phase
    const proj = Array.isArray(projects) && (projects[idx] || (idx === validPhases.length - 2 && projects[projects.length - 1]));
    let beforeCheckpointNode = lastTopicId;

    if (proj) {
      const projId = `P${pNum}_Proj`;
      const safeProjName = (proj.projectName || proj.name || 'Core Deliverable').replace(/["\\]/g, '').slice(0, 26);
      lines.push(`        ${projId}["💻 Deliverable: ${safeProjName}"]:::projNode`);
      lines.push(`        ${lastTopicId} --> ${projId}`);
      beforeCheckpointNode = projId;
    }

    // Checkpoint Gate
    const cpId = `CP_${pNum}`;
    const safeCriteria = (phase.completionCriteria || `Pass Phase ${pNum} Verification`).replace(/["\\]/g, '').slice(0, 30);
    lines.push(`        ${cpId}{"✔ Gate: ${safeCriteria}"}:::checkpoint`);
    lines.push(`        ${beforeCheckpointNode} --> ${cpId}`);
    lines.push('    end');

    // Link previous checkpoint to phase entry
    lines.push(`    ${prevCheckpoint} --> ${firstTopicId}`);
    prevCheckpoint = cpId;
  });

  lines.push(`    Goal["🚀 Career Ready: Verified ${cleanGoal}"]:::goalNode`);
  lines.push(`    ${prevCheckpoint} --> Goal`);

  return lines.join('\n');
};

/**
 * Sanitizes and validates Mermaid flowchart syntax.
 * Ensures robust execution with support for deep subgraphs and error resilience.
 */
export const sanitizeMermaidSyntax = (rawMermaid, phases = [], projects = [], goal = '') => {
  if (!rawMermaid || typeof rawMermaid !== 'string') {
    return generateDeepMermaidFlowchart(phases, projects, goal);
  }

  // Clean markdown wrappers
  let clean = rawMermaid
    .replace(/```mermaid/gi, '')
    .replace(/```/g, '')
    .trim();

  // Strip dangerous HTML tags
  clean = clean.replace(/<[^>]*>?/gm, '');

  if (!clean.startsWith('flowchart') && !clean.startsWith('graph')) {
    clean = `flowchart TD\n${clean}`;
  }

  // If the returned diagram is trivial (e.g. < 120 characters or missing subgraphs), elevate it
  if (clean.length < 120 || (!clean.includes('subgraph') && phases.length > 2)) {
    return generateDeepMermaidFlowchart(phases, projects, goal);
  }

  return clean;
};

/**
 * High-quality deterministic fallback plan generator
 * Guarantees that any valid career goal produces a comprehensive, multi-phase plan
 */
export const generateDeterministicCareerPlan = ({ prompt, preferences = {}, studentProfile = {} }) => {
  const goal = preferences.targetRole || prompt || 'Full-Stack Developer';
  const timeline = preferences.timeline || '6 months';
  const hours = preferences.dailyHours || '2-4 hours/day';
  const edu = preferences.education || 'Computer Science / Engineering';
  const exp = preferences.experienceLevel || 'Beginner / Student';
  const lang = preferences.preferredLanguage || 'JavaScript / TypeScript, Python';
  const targetCompanies = preferences.targetCompanies || 'Top Product Firms & High-Growth Startups';

  const phases = [
    {
      phaseNumber: 1,
      title: 'Programming Fundamentals & Algorithmic Core',
      duration: 'Weeks 1-4',
      description: `Solidify core programming principles, data structures, and algorithmic complexity using ${lang}.`,
      learningObjectives: [
        'Master memory models, data types, operators, and control structures',
        'Analyze Big-O time and space complexity with dry runs',
        'Solve 50+ foundational LeetCode problems (Arrays, Strings, Hash Maps)',
      ],
      topics: ['Variables & Memory', 'Recursion & Stack Frames', 'Two Pointers', 'Sliding Window', 'Hash Tables'],
      tasks: [
        { id: 't1_1', title: 'Complete Language Syntax & Modern Idioms', completed: false, priority: 'High' },
        { id: 't1_2', title: 'Solve 20 Easy + 10 Medium Array Problems', completed: false, priority: 'High' },
        { id: 't1_3', title: 'Implement Custom Linked List and Hash Map from scratch', completed: false, priority: 'Medium' },
      ],
      recommendedResources: ['SkillVerse DSA Hub', 'Official Language Docs', 'NeetCode Core Sheet'],
      practicalExercises: ['Build a CLI memory-cache simulator', 'Implement binary search variants'],
      completionCriteria: 'Able to solve medium array and string problems within 25 minutes.',
      expectedOutcomes: 'Solid algorithmic intuition and strong syntax fluency.',
    },
    {
      phaseNumber: 2,
      title: 'Core Architecture, APIs & Data Layer',
      duration: 'Weeks 5-10',
      description: `Build production-grade REST APIs, relational/NoSQL databases, and authentication for ${goal}.`,
      learningObjectives: [
        'Design modular RESTful API endpoints with validation and error handling',
        'Model normalized database schemas with index optimization',
        'Implement stateless JWT auth and role-based access control (RBAC)',
      ],
      topics: ['HTTP & REST Standards', 'Database Indexing & ACID', 'Authentication & JWT', 'Middleware & Logging'],
      tasks: [
        { id: 't2_1', title: 'Build and deploy a secure CRUD API with JWT Auth', completed: false, priority: 'High' },
        { id: 't2_2', title: 'Design database schema with foreign keys and composite indexes', completed: false, priority: 'High' },
        { id: 't2_3', title: 'Integrate Redis caching for high-read endpoints', completed: false, priority: 'Medium' },
      ],
      recommendedResources: ['Prisma/SQL Documentation', 'Express/FastAPI Guides', 'Postman API Testing'],
      practicalExercises: ['Build an e-commerce inventory API with transaction rollbacks'],
      completionCriteria: 'API passes automated test suites with <100ms response times.',
      expectedOutcomes: 'Deep understanding of backend pipelines and data persistence.',
    },
    {
      phaseNumber: 3,
      title: 'Full-Stack Integration & Production Deployment',
      duration: 'Weeks 11-16',
      description: 'Integrate dynamic client interfaces, responsive state management, and cloud containerization.',
      learningObjectives: [
        'Connect reactive UI components with global state and server caching',
        'Containerize multi-container applications using Docker',
        'Set up automated GitHub Actions CI/CD workflows',
      ],
      topics: ['React / Modern Frontend', 'State Stores (Zustand/Redux)', 'Docker & Containers', 'CI/CD Pipelines'],
      tasks: [
        { id: 't3_1', title: 'Build responsive web interface with clean UX and dark/light themes', completed: false, priority: 'High' },
        { id: 't3_2', title: 'Write Dockerfile and docker-compose.yml for web + api + database', completed: false, priority: 'High' },
        { id: 't3_3', title: 'Configure GitHub Actions pipeline for build, test, and linting', completed: false, priority: 'Medium' },
      ],
      recommendedResources: ['Docker Documentation', 'Tailwind CSS Docs', 'GitHub Actions Guide'],
      practicalExercises: ['Deploy full-stack project live with custom domain and HTTPS'],
      completionCriteria: 'Working production deployment with automated CI/CD on every push.',
      expectedOutcomes: 'Portfolio-ready full-stack application operating in cloud production.',
    },
    {
      phaseNumber: 4,
      title: 'System Design, DSA Mastery & Placement Interviews',
      duration: 'Weeks 17-24',
      description: `Target high-frequency technical interview questions, system design trade-offs, and STAR behavioral stories.`,
      learningObjectives: [
        'Master Trees, Graphs, Dynamic Programming, and Greedy algorithms',
        'Design distributed architectures for URL shorteners, news feeds, and chat services',
        'Complete 10+ AI Mock Interviews on SkillVerse with >85% readiness',
      ],
      topics: ['Graphs & BFS/DFS', 'Dynamic Programming', 'Distributed Caching & Sharding', 'STAR Behavioral'],
      tasks: [
        { id: 't4_1', title: 'Complete Top 75 LeetCode / Blind 75 questions', completed: false, priority: 'High' },
        { id: 't4_2', title: 'Study 5 classic System Design case studies', completed: false, priority: 'High' },
        { id: 't4_3', title: 'Simulate 5 AI Mock Interviews on SkillVerse', completed: false, priority: 'High' },
        { id: 't4_4', title: 'Tailor ATS-compliant resume and publish portfolio', completed: false, priority: 'High' },
      ],
      recommendedResources: ['SkillVerse AI Interview Room', 'Designing Data-Intensive Applications', 'Blind 75 Sheet'],
      practicalExercises: ['Conduct peer or AI mock interviews focusing on live coding communication'],
      completionCriteria: 'Consistent performance solving medium DSA problems in <25 minutes.',
      expectedOutcomes: 'Total interview readiness and confidence for campus or off-campus recruitment.',
    },
  ];

  const projectRecommendations = [
    {
      projectName: 'Developer Portfolio & Career Showcase',
      difficulty: 'Beginner',
      technologies: ['React/Next.js', 'Tailwind CSS', 'Vercel Deployment'],
      description: 'Modern, responsive portfolio highlighting verified badges, live project links, and resume download.',
      featuresToImplement: ['Dual light/dark theme', 'Interactive project cards', 'Contact form integration', 'Lighthouse 95+ performance optimization'],
      learningOutcomes: 'Responsive CSS, component architecture, and web performance.',
      estimatedDuration: '1-2 weeks',
      portfolioValue: 'High for initial recruiter impressions',
    },
    {
      projectName: 'Scalable E-Commerce / SaaS API Platform',
      difficulty: 'Intermediate',
      technologies: ['Node.js/FastAPI', 'PostgreSQL', 'Redis', 'Docker'],
      description: 'Production-ready backend with authentication, rate-limiting, payment mock, and caching.',
      featuresToImplement: ['JWT Auth + RBAC', 'Database transactions & composite indexing', 'Redis cache invalidation pipeline', 'Stripe mock webhook integration'],
      learningOutcomes: 'Robust backend development, data integrity, and API security.',
      estimatedDuration: '3-4 weeks',
      portfolioValue: 'Essential core backend proof of competence',
    },
    {
      projectName: 'Real-Time Collaborative Application',
      difficulty: 'Advanced',
      technologies: ['WebSocket / WebRTC', 'React', 'Node.js / Go', 'PostgreSQL', 'Docker'],
      description: 'Multiplayer collaborative canvas or chat application with real-time state synchronization.',
      featuresToImplement: ['Bi-directional WebSocket messaging', 'Presence indicators & heartbeat', 'Operational transformation / conflict resolution', 'Message persistence with message brokers'],
      learningOutcomes: 'Event-driven systems, network concurrency, and socket state.',
      estimatedDuration: '4-6 weeks',
      portfolioValue: 'Top-tier portfolio differentiator for Tier-1 placements',
    },
  ];

  const mermaid = sanitizeMermaidSyntax(null, phases, projectRecommendations, goal);

  return {
    careerOverview: {
      careerTitle: goal,
      careerDescription: `Comprehensive, structured trajectory to master ${goal} within ${timeline}, balancing hands-on software development, system architecture, and placement interview benchmarks.`,
      careerSuitabilityExplanation: `Based on your background (${edu}, ${exp}) and desired commitment (${hours}), this strategy optimizes for high-yield practical competencies demanded by ${targetCompanies}.`,
      currentExperienceLevel: exp,
      targetExperienceLevel: 'Production Engineer (SDE-1)',
      estimatedPreparationTimeline: timeline,
      keyCareerMilestones: [
        'Complete Core Programming & 50 DSA Problems',
        'Ship Production API with JWT Auth & Database Indexing',
        'Deploy Full-Stack Portfolio Project with Docker CI/CD',
        'Achieve >85% in SkillVerse AI Mock Technical Interviews',
        'Begin Target Placements & Referrals',
      ],
    },
    careerAssessment: {
      currentKnowledge: 'Foundational programming concepts and interest in modern development workflows.',
      existingSkills: ['Problem Solving', 'Basic Programming Syntax', 'Computer Science Fundamentals'],
      technicalStrengths: ['Commitment to structured learning', 'Analytical reasoning'],
      knowledgeGaps: ['Distributed system trade-offs', 'Database optimization & caching', 'Advanced algorithmic paradigms (DP, Graphs)'],
      areasRequiringImprovement: ['Live coding communication during interviews', 'Containerized cloud deployments'],
      skillsNeedingAssessment: ['Complex concurrency handling', 'Production debugging and telemetry'],
    },
    requiredSkills: [
      { name: 'Core Programming & Data Structures', category: 'Programming fundamentals', importance: 'Critical', targetProficiency: 'Advanced', currentProficiency: 'Intermediate', priority: 'P0', prerequisites: 'None', recommendedActivities: 'Solve daily DSA problems on SkillVerse practice hub.' },
      { name: 'API Development & Architecture', category: 'Backend Development', importance: 'High', targetProficiency: 'Advanced', currentProficiency: 'Beginner', priority: 'P0', prerequisites: 'Core Syntax', recommendedActivities: 'Build REST APIs with validation and error handling.' },
      { name: 'Relational & NoSQL Databases', category: 'Database knowledge', importance: 'High', targetProficiency: 'Intermediate', currentProficiency: 'Beginner', priority: 'P1', prerequisites: 'Data modeling', recommendedActivities: 'Practice SQL joins, indexing, and Redis caching.' },
      { name: 'Modern Frontend & State Stores', category: 'Frontend Development', importance: 'Medium', targetProficiency: 'Intermediate', currentProficiency: 'Beginner', priority: 'P1', prerequisites: 'JavaScript/DOM', recommendedActivities: 'Build component hierarchies with clean UI state.' },
      { name: 'Docker & CI/CD Deployment', category: 'Tools and platforms', importance: 'Medium', targetProficiency: 'Working Knowledge', currentProficiency: 'Novice', priority: 'P2', prerequisites: 'Linux basics', recommendedActivities: 'Containerize projects and write GitHub Actions workflows.' },
      { name: 'System Design & Scalability', category: 'Problem-solving abilities', importance: 'High', targetProficiency: 'Intermediate', currentProficiency: 'Novice', priority: 'P1', prerequisites: 'APIs & Databases', recommendedActivities: 'Analyze URL shorteners, rate limiters, and cache patterns.' },
      { name: 'Technical Interview Communication', category: 'Interview preparation', importance: 'Critical', targetProficiency: 'Advanced', currentProficiency: 'Intermediate', priority: 'P0', prerequisites: 'Core Projects', recommendedActivities: 'Complete weekly AI Mock Interviews with real-time feedback.' },
    ],
    learningRoadmap: phases,
    projectRecommendations,
    dsaPreparation: {
      importantTopics: ['Arrays & Hashing', 'Two Pointers', 'Sliding Window', 'Stack & Queue', 'Binary Trees', 'Graphs (BFS/DFS)', 'Dynamic Programming'],
      recommendedOrder: 'Linear Structures ➔ Two Pointers ➔ Trees ➔ Graphs ➔ Dynamic Programming',
      dailyPracticeTarget: '2-3 problems daily (1 Easy + 1-2 Medium)',
      difficultyProgression: '30% Easy, 60% Medium, 10% Hard',
      codingPlatformRecommendations: ['SkillVerse DSA Practice', 'LeetCode Top 100', 'NeetCode 150'],
      interviewPrepFocus: 'Explain your approach aloud, state Big-O complexity upfront, and write clean variable names.',
    },
    interviewPreparation: {
      technicalSubjects: ['Data Structures & Algorithms', 'Operating Systems (Processes, Threads, Deadlocks)', 'DBMS (ACID, Indexing, Normalization)', 'Computer Networks (TCP/IP, HTTP/HTTPS, DNS)', 'System Design'],
      frequentlyAssessedConcepts: ['Hash map collision handling', 'Concurrency & race conditions', 'Database index B-Trees', 'REST vs GraphQL trade-offs'],
      companySpecificGuidance: targetCompanies ? `Focus on foundational coding speed, clean edge-case testing, and STAR behavioral answers aligned with ${targetCompanies}.` : 'Focus on clean modular code and problem-solving explanation.',
      behavioralPreparation: 'Prepare 5 STAR stories: technical challenge overcome, conflict resolution, ownership under deadline, failure and learning, and leadership.',
      mockInterviewRecommendations: 'Practice at least 2 full AI mock interviews per week on SkillVerse.',
    },
    careerMilestones: [
      { id: 'm1', title: 'Algorithmic Foundation: 50 Problems Solved', targetWeeks: 'Week 4', completed: false },
      { id: 'm2', title: 'Backend & Data: Secure REST API Shipped', targetWeeks: 'Week 8', completed: false },
      { id: 'm3', title: 'Full-Stack Integration: 2 Production Projects Live', targetWeeks: 'Week 14', completed: false },
      { id: 'm4', title: 'Interview Readiness: 5 AI Mock Interviews Completed', targetWeeks: 'Week 18', completed: false },
      { id: 'm5', title: 'Placement Sprints: Resume & Direct Applications', targetWeeks: 'Week 22', completed: false },
    ],
    dailyWeeklyPlan: {
      dailySchedule: [
        { timeSlot: 'First 60 mins', activity: 'DSA Problem Solving & Complexity Analysis', focus: 'Algorithmic muscle memory' },
        { timeSlot: 'Next 90 mins', activity: 'Core Technology Study & Milestone Building', focus: 'Frameworks, APIs, and project features' },
        { timeSlot: 'Final 30 mins', activity: 'Revision, Code Documentation & Review', focus: 'Consolidation and Git commits' },
      ],
      weeklyGoals: [
        'Solve 12-15 coding problems per week',
        'Commit code daily to GitHub',
        'Review one core CS fundamentals topic weekly (OS, Networks, or DBMS)',
        'Complete 1 weekly AI mock interview session',
      ],
      practiceTimeAllocation: '40% DSA & Problem Solving, 45% Project Development, 15% Theory & Mock Interviews',
    },
    mermaidRoadmap: mermaid,
  };
};

/**
 * Groq AI Career Advisor Service
 * Connects securely to Groq API (llama-3.3-70b-versatile) with graceful fallback
 */
export const generateAICareerPlan = async ({ prompt, preferences = {}, studentProfile = {} }) => {
  const groqKey = env.GROQ_API_KEY;
  const groqModel = env.GROQ_MODEL || 'llama-3.3-70b-versatile';
  const groqBaseUrl = env.GROQ_API_BASE_URL || 'https://api.groq.com/openai/v1';

  const userContext = `
Student Career Ambition Prompt: "${prompt}"
Optional Career Preferences:
- Current Education: ${preferences.education || 'Not specified'}
- Current Experience Level: ${preferences.experienceLevel || 'Beginner / Student'}
- Target Job Role: ${preferences.targetRole || 'Not specified'}
- Target Companies: ${preferences.targetCompanies || 'Product-based technology companies'}
- Available Daily Hours: ${preferences.dailyHours || '2-4 hours/day'}
- Desired Timeline: ${preferences.timeline || '6 months'}
- Preferred Language: ${preferences.preferredLanguage || 'JavaScript/TypeScript, Python, Java'}
- Learning Preferences: ${preferences.learningStyle || 'Hands-on projects and problem solving'}

Student Profile Context:
- Degree: ${studentProfile.education?.degree || 'Computer Science / Engineering'}
- Existing Skills: ${(studentProfile.skills || []).map(s => s.name).join(', ') || 'Core Programming Fundamentals'}
`;

  const systemPrompt = `You are the Principal AI Career Advisor and Technical Architect at SkillVerse AI.
Your objective is to generate an authentic, realistic, deeply detailed, milestone-driven technical career development plan tailored to the student's exact goal.

STRICT IN-DEPTH GENERATION RULES:
1. Provide DEEP, EXHAUSTIVE, ACTIONABLE technical detail. Avoid generic or superficial bullet points.
2. In "requiredSkills", provide at least 8 to 12 distinct skills categorized across Programming Fundamentals, Backend Engineering, Frontend/UI, Cloud/DevOps, Database, and System Design. Specify exact priority (P0: Mandatory, P1: Core, P2: Competitive Edge), target proficiency (e.g. Advanced, Production-Ready), current proficiency, prerequisites, and specific hands-on learning activities.
3. In "learningRoadmap", generate 4 to 6 comprehensive, sequential phases. Each phase MUST contain:
   - Realistic duration (e.g. "Weeks 1-4", "Weeks 5-10")
   - At least 3-4 concrete learning objectives
   - 4-6 granular technical topics
   - 4-6 actionable checklist tasks with unique IDs (e.g. "t1_1"), titles, and priorities
   - Recommended high-quality learning resources
   - Practical exercises / mini-builds
   - Precise completion criteria and expected outcomes
4. In "projectRecommendations", provide at least 3 to 4 production-grade projects spanning Beginner, Intermediate, and Advanced/Capstone levels. For every project include:
   - Descriptive project name
   - Comprehensive architectural description
   - Modern technology stack list
   - 4-6 specific features/deliverables to implement
   - Key learning outcomes and recruiter portfolio value
5. In "dsaPreparation", provide an ordered sequence of algorithmic domains (Linear, Two Pointers, Trees, Graphs, DP), daily problem-solving quotas, platform recommendations, and technical interview guidance.
6. In "interviewPreparation", provide core CS fundamentals topics (OS, DBMS, Computer Networks, System Design), frequently assessed deep-dive concepts, target company benchmarks, and 4-6 behavioral STAR question prompts.
7. In "mermaidRoadmap", generate a deeply detailed Mermaid.js flowchart TD.
   Structure it with subgraphs for each phase e.g.:
   flowchart TD
       Start["🎯 Career Direction: Target Role"]
       subgraph SG1 ["Phase 1: Foundations (Weeks 1-4)"]
           P1_T1["📚 Core Syntax & OOP"] --> P1_T2["📚 Memory & Arrays"]
           P1_T2 --> P1_G{"✔ Gate: 30 Problems Solved"}
       end
       subgraph SG2 ["Phase 2: Core Engineering (Weeks 5-10)"]
           P2_T1["📚 REST APIs & Auth"] --> P2_T2["📚 Database Indexing"]
           P2_T2 --> P2_Proj["💻 Deliverable: Production API"]
           P2_Proj --> P2_G{"✔ Gate: Tested CRUD Service"}
       end
       Start --> P1_T1
       P1_G --> P2_T1
       P2_G --> Goal["🚀 Placement & Production Readiness"]
   Ensure all node text is enclosed in double quotes inside brackets. Do not use HTML tags.
8. Return ONLY valid JSON with no markdown wrapping or conversational commentary.

OUTPUT JSON SCHEMA:
{
  "careerOverview": {
    "careerTitle": "string",
    "careerDescription": "string",
    "careerSuitabilityExplanation": "string",
    "currentExperienceLevel": "string",
    "targetExperienceLevel": "string",
    "estimatedPreparationTimeline": "string",
    "keyCareerMilestones": ["string"]
  },
  "careerAssessment": {
    "currentKnowledge": "string",
    "existingSkills": ["string"],
    "technicalStrengths": ["string"],
    "knowledgeGaps": ["string"],
    "areasRequiringImprovement": ["string"],
    "skillsNeedingAssessment": ["string"]
  },
  "requiredSkills": [
    {
      "name": "string",
      "category": "string",
      "importance": "Critical" | "High" | "Medium",
      "targetProficiency": "string",
      "currentProficiency": "string",
      "priority": "P0" | "P1" | "P2",
      "prerequisites": "string",
      "recommendedActivities": "string"
    }
  ],
  "learningRoadmap": [
    {
      "phaseNumber": 1,
      "title": "string",
      "duration": "string",
      "description": "string",
      "learningObjectives": ["string"],
      "topics": ["string"],
      "tasks": [
        { "id": "string", "title": "string", "completed": false, "priority": "High" | "Medium" | "Low" }
      ],
      "recommendedResources": ["string"],
      "practicalExercises": ["string"],
      "completionCriteria": "string",
      "expectedOutcomes": "string"
    }
  ],
  "projectRecommendations": [
    {
      "projectName": "string",
      "difficulty": "Beginner" | "Intermediate" | "Advanced",
      "technologies": ["string"],
      "description": "string",
      "featuresToImplement": ["string"],
      "learningOutcomes": "string",
      "estimatedDuration": "string",
      "portfolioValue": "string"
    }
  ],
  "dsaPreparation": {
    "importantTopics": ["string"],
    "recommendedOrder": "string",
    "dailyPracticeTarget": "string",
    "difficultyProgression": "string",
    "codingPlatformRecommendations": ["string"],
    "interviewPrepFocus": "string"
  },
  "interviewPreparation": {
    "technicalSubjects": ["string"],
    "frequentlyAssessedConcepts": ["string"],
    "companySpecificGuidance": "string",
    "behavioralPreparation": "string",
    "mockInterviewRecommendations": "string"
  },
  "careerMilestones": [
    { "id": "string", "title": "string", "targetWeeks": "string", "completed": false }
  ],
  "dailyWeeklyPlan": {
    "dailySchedule": [
      { "timeSlot": "string", "activity": "string", "focus": "string" }
    ],
    "weeklyGoals": ["string"],
    "practiceTimeAllocation": "string"
  },
  "mermaidRoadmap": "flowchart TD\\n..."
}`;

  // 1. Try Groq API with candidate model chain
  if (groqKey && groqKey.startsWith('gsk_')) {
    const candidateModels = [
      groqModel,
      'openai/gpt-oss-120b',
      'qwen/qwen3.8-27b',
    ].filter(Boolean);
    const uniqueModels = [...new Set(candidateModels)];

    for (const currentModel of uniqueModels) {
      try {
        logger.info({ model: currentModel }, 'Calling Groq API for AI Career Plan Generation...');
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 35000); // 35s timeout

        const response = await fetch(`${groqBaseUrl}/chat/completions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${groqKey}`,
          },
          signal: controller.signal,
          body: JSON.stringify({
            model: currentModel,
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userContext },
            ],
            response_format: { type: 'json_object' },
            temperature: 0.3,
            max_tokens: 8192,
          }),
        });
        clearTimeout(timeout);

        if (response.ok) {
          const data = await response.json();
          const content = data?.choices?.[0]?.message?.content;
          if (content) {
            const parsed = JSON.parse(content);
            if (parsed.careerOverview && parsed.learningRoadmap) {
              // Sanitize and elevate Mermaid code
              parsed.mermaidRoadmap = sanitizeMermaidSyntax(
                parsed.mermaidRoadmap,
                parsed.learningRoadmap,
                parsed.projectRecommendations,
                parsed.careerOverview?.careerTitle || prompt
              );
              logger.info({ model: currentModel }, 'Groq API successfully generated and validated career plan.');
              return {
                provider: `groq-${currentModel}`,
                plan: parsed,
              };
            }
          }
        } else {
          const errText = await response.text();
          logger.warn({ model: currentModel, status: response.status, errText }, 'Groq model attempt returned error status, trying next candidate');
        }
      } catch (groqErr) {
        logger.warn({ model: currentModel, err: groqErr.message }, 'Groq model call failed or timed out, trying next candidate');
      }
    }
  }

  // 2. Try Gemini API as secondary fallback
  try {
    const geminiRes = await geminiRAGService.generateWithGeminiOrFallback({
      systemPrompt,
      userPrompt: userContext,
      temperature: 0.3,
    });
    if (geminiRes?.text) {
      const jsonMatch = geminiRes.text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        if (parsed.careerOverview && parsed.learningRoadmap) {
          parsed.mermaidRoadmap = sanitizeMermaidSyntax(
            parsed.mermaidRoadmap,
            parsed.learningRoadmap,
            parsed.projectRecommendations,
            parsed.careerOverview?.careerTitle || prompt
          );
          return {
            provider: geminiRes.provider || 'gemini-1.5-flash',
            plan: parsed,
          };
        }
      }
    }
  } catch (geminiErr) {
    logger.warn({ err: geminiErr.message }, 'Gemini fallback notice');
  }

  // 3. High-Quality Deterministic Grounded Fallback
  logger.info('Using high-quality deterministic career plan synthesizer.');
  const deterministicPlan = generateDeterministicCareerPlan({ prompt, preferences, studentProfile });
  return {
    provider: 'deterministic-knowledge-engine',
    plan: deterministicPlan,
  };
};

export default {
  generateAICareerPlan,
  sanitizeMermaidSyntax,
  generateDeterministicCareerPlan,
};
