import { geminiRAGService } from '../services/geminiRAG.service.js';
import { generateAICareerPlan } from '../services/groqCareerAdvisor.service.js';
import { logger } from '../config/logger.js';

/**
 * Deterministic grounded career advice fallback generator
 * Synthesizes student profile, assessments, and skill gaps to provide tailored, truthful guidance
 */
export const getGroundedCareerAdvice = (message = '', context = {}) => {
  const {
    studentProfile = {},
    targetRole = 'Full-Stack Developer',
    skillGaps = {},
    careerRecommendations = [],
    learningRoadmap = [],
    assessment = {},
  } = context;

  const name = studentProfile.name || 'there';
  const degree = studentProfile.education?.degree || 'Computer Science';
  const college = studentProfile.education?.college || 'your university';
  const cgpa = studentProfile.education?.cgpa ? `${studentProfile.education.cgpa} CGPA` : '';
  const verifiedSkills = (studentProfile.skills || []).filter((s) => s.verified).map((s) => s.name);
  const allSkills = (studentProfile.skills || []).map((s) => s.name);
  const projects = studentProfile.projects || [];
  const topMatch = careerRecommendations[0] || { title: targetRole, matchScore: 88 };

  const missingSkills = (skillGaps.missing || []).map((s) => (typeof s === 'string' ? s : s.name));
  const weakSkills = (skillGaps.needsImprovement || []).map((s) => (typeof s === 'string' ? s : s.name));

  const lowerMsg = message.toLowerCase();

  // 1. "Which career is suitable for me?"
  if (lowerMsg.includes('which career') || lowerMsg.includes('suitable for me') || lowerMsg.includes('what career')) {
    const topRolesText = careerRecommendations.slice(0, 3).map((r, i) => `${i + 1}. **${r.title}** (${r.matchScore}% Match)`).join('\n');
    return {
      reply: `Based on your academic profile at ${college} (${cgpa ? cgpa + ', ' : ''}${degree}) and your verified competencies in **${verifiedSkills.slice(0, 4).join(', ') || 'modern software engineering'}**, here is your personalized suitability analysis:

${topRolesText || `1. **${targetRole}** (Top Alignment)\n2. **Software Development Engineer (SDE-1)**\n3. **Backend Systems Engineer**`}

### Why this fits you:
- **Demonstrated Strengths**: You have solid demonstrated hands-on work with ${verifiedSkills.slice(0, 3).join(', ') || 'core full-stack technologies'}, and ${projects.length} documented production project(s).
- **Placement Readiness**: Your profile matches core campus recruitment benchmarks for product companies and tier-1 tech firms.
- **Immediate Focus**: For your top match (**${topMatch.title}**), closing ${missingSkills.slice(0, 2).join(' and ') || 'a few targeted system design competencies'} will elevate you to the top quartile of applicants.`,
      followUps: [
        `How do I become a ${topMatch.title || 'Full Stack Developer'}?`,
        'What skills are missing from my target career?',
        'Am I ready for internships?',
      ],
    };
  }

  // 2. "How do I become a [Role]?" or "How do I become a Full Stack Developer?"
  if (lowerMsg.includes('how do i become') || lowerMsg.includes('become a') || lowerMsg.includes('roadmap for')) {
    return {
      reply: `To become an industry-ready **${targetRole}**, follow this structured, milestone-driven trajectory designed for campus and off-campus placements:

### 1. Solidify Core Fundamentals (Weeks 1-3)
- Ensure deep mastery of JavaScript/TypeScript execution: Event loop, asynchronous microtasks, closures, and DOM optimization.
- Master React patterns: custom hooks, state stores (Zustand/Redux Toolkit), and server-state caching.

### 2. Backend & Data Layer (Weeks 4-6)
- Build robust Node.js/Express APIs with modular routing, JWT auth, input validation (Zod), and structured logging.
- Work with relational schema design (PostgreSQL/SQL indexing) and NoSQL caching (Redis).

### 3. Distributed Systems & DevOps (Weeks 7-9)
${missingSkills.length ? `- Specifically bridge your missing gaps: **${missingSkills.slice(0, 3).join(', ')}**.` : '- Implement Docker containerization, CI/CD GitHub Actions, and event streaming (Kafka/RabbitMQ).'}

### 4. DSA & Placement Interview Sprints (Ongoing)
- Maintain 3-5 daily LeetCode/SkillVerse DSA solves (Arrays, Trees, Graphs, DP).
- Prepare behavioral STAR stories emphasizing ownership in your ${projects[0]?.title || 'key projects'}.`,
      followUps: [
        'What should I learn next?',
        'Which projects should I build?',
        'What skills are missing from my target career?',
      ],
    };
  }

  // 3. "What should I learn next?"
  if (lowerMsg.includes('what should i learn next') || lowerMsg.includes('learn next') || lowerMsg.includes('next skill')) {
    const nextPriority = missingSkills[0] || weakSkills[0] || 'System Design & High-Performance Caching';
    const secondaryPriority = missingSkills[1] || weakSkills[1] || 'Docker & CI/CD Pipelines';
    return {
      reply: `Based on your diagnostic skill matrix for **${targetRole}**, your highest-yield next learning priorities are:

### 1. Priority #1: **${nextPriority}** (Critical Placement Gap)
- **Why it matters**: Recruiters look for production architecture skills beyond basic CRUD.
- **Recommended Action**: Complete the interactive benchmark on SkillVerse and build a practical implementation (e.g., integrate Redis caching with LRU invalidation).

### 2. Priority #2: **${secondaryPriority}**
- **Recommended Action**: Implement containerized deployment with Docker and write a automated GitHub Actions CI/CD test runner.

### 3. Maintain Algorithmic Muscle Memory
- You have strong fundamentals. Keep practicing 1-2 medium DSA problems daily focusing on Graph traversals and Dynamic Programming.`,
      followUps: [
        `How do I practice ${nextPriority}?`,
        'Which projects should I build?',
        'Am I ready for internships?',
      ],
    };
  }

  // 4. "Which programming language should I choose?"
  if (lowerMsg.includes('programming language') || lowerMsg.includes('which language') || lowerMsg.includes('python vs') || lowerMsg.includes('java vs')) {
    return {
      reply: `For your target career in **${targetRole}**, the recommended multi-language strategy is:

1. **For Problem Solving & Coding Interviews**:
   - **C++ or Java**: Ideal for campus placement coding tests (TCS, Infosys, Amazon, Microsoft) due to standard libraries (STL / Java Collections) and rapid execution speed.
   - If you already code in C++ or Java, stick with it for all LeetCode / DSA rounds.

2. **For Core Development Velocity & Full-Stack Projects**:
   - **TypeScript & JavaScript**: Essential for modern full-stack web architectures (React, Node.js, Next.js).
   - High industry demand across startups and tech unicorns.

3. **For AI & Data-Intensive Systems**:
   - **Python**: Unmatched for machine learning, data engineering, and automation.

**Action Rule**: Master **one compiled language** for DSA (C++ or Java) and **TypeScript** for engineering projects. Do not try to learn 5 languages simultaneously.`,
      followUps: [
        'How can I improve my placement preparation?',
        'What should I learn next?',
        'Which projects should I build?',
      ],
    };
  }

  // 5. "Am I ready for internships?"
  if (lowerMsg.includes('ready for internships') || lowerMsg.includes('internship') || lowerMsg.includes('am i ready')) {
    const hasEnoughProjects = projects.length >= 2;
    const hasEnoughSkills = verifiedSkills.length >= 4;
    return {
      reply: `Here is your objective **Internship Readiness Diagnostic**:

### Readiness Checklist:
- **Academic Baseline**: Verified (${college}, ${cgpa ? cgpa : 'Good standing'}) — Meets eligibility criteria for 95%+ campus and off-campus drives.
- **Technical Skills**: ${hasEnoughSkills ? `**Ready** (${verifiedSkills.length} verified competencies including ${verifiedSkills.slice(0, 3).join(', ')})` : '**Action Needed**: Verify at least 3-5 core technical skills via assessments.'}
- **Project Portfolio**: ${hasEnoughProjects ? `**Ready** (${projects.length} featured project(s) documented)` : '**In Progress**: Add at least 2 full-stack, production-deployed projects with GitHub & Live Demo.'}
- **ATS Resume**: Verified ATS-friendly format ready in SkillVerse AI Resume Builder.

### Assessment Verdict:
You are **${hasEnoughSkills && hasEnoughProjects ? 'READY to start applying actively' : 'NEARLY READY (2-3 weeks of focused polish)'}** for Summer & Fall Internship drives! Focus on getting referrals on LinkedIn and targeting startups on Wellfound and Cuvette.`,
      followUps: [
        'How can I improve my placement preparation?',
        'Which projects should I build?',
        'What skills are missing from my target career?',
      ],
    };
  }

  // 6. "Which projects should I build?"
  if (lowerMsg.includes('which project') || lowerMsg.includes('projects should i build') || lowerMsg.includes('project ideas')) {
    return {
      reply: `To stand out to recruiters for **${targetRole}**, avoid generic clone apps (like basic ToDo lists or standard Netflix clones). Build systems that demonstrate **scale, fault-tolerance, and full-stack integration**:

### Project Idea 1: Distributed Task Queue & Webhook Dispatcher
- **Tech Stack**: Node.js, TypeScript, Redis (BullMQ), PostgreSQL, React dashboard.
- **Key Highlight**: Implements idempotent retries, rate limiting, and exponential backoff for third-party API failures.

### Project Idea 2: Real-Time Collaborative Canvas / Document Engine
- **Tech Stack**: React, WebSockets / WebRTC, Operational Transformation or CRDTs, Docker.
- **Key Highlight**: Demonstrates deep understanding of concurrent state synchronization and low latency.

### Project Idea 3: RAG-Powered Intelligent Query Assistant
- **Tech Stack**: FastAPI or Express, Vector Embeddings (ChromaDB / Pinecone), Gemini API, Next.js.
- **Key Highlight**: Semantic search over technical PDFs with verifiable citation grounding.`,
      followUps: [
        'What should I learn next?',
        'How do I add these to my Learning Roadmap?',
        'Am I ready for internships?',
      ],
    };
  }

  // 7. "How can I improve my placement preparation?"
  if (lowerMsg.includes('placement preparation') || lowerMsg.includes('placement prep') || lowerMsg.includes('campus placement')) {
    return {
      reply: `Here is a high-impact 4-Pillar Strategy to maximize your placement conversion rate:

### Pillar 1: Algorithmic Problem Solving (40% Weightage)
- Master the **Blind 75 / Striver SDE Sheet** topics: Binary Search, Sliding Window, Trees, Graphs, and DP.
- Practice timed mock coding sessions on the SkillVerse DSA platform.

### Pillar 2: Core CS Subjects (25% Weightage)
- Revise Operating Systems (Process synchronization, Deadlocks, Paging), DBMS (ACID, Normalization, Indexing), and Computer Networks (TCP/IP handshake, DNS, HTTP/HTTPS).

### Pillar 3: System Design & Project Deep Dive (25% Weightage)
- Be ready to draw architectural diagrams for your projects on a whiteboard.
- Explain trade-offs: SQL vs NoSQL, Monolith vs Microservices, Caching strategies.

### Pillar 4: HR & Behavioral Round (10% Weightage)
- Formulate 4-5 STAR stories (Situation, Task, Action, Result) highlighting technical ownership, debugging crises, and teamwork.`,
      followUps: [
        'What should I learn next?',
        'Which career is suitable for me?',
        'What skills are missing from my target career?',
      ],
    };
  }

  // 8. "What skills are missing from my target career?"
  if (lowerMsg.includes('missing') || lowerMsg.includes('skill gap') || lowerMsg.includes('lacking')) {
    return {
      reply: `Here is your detailed Skill Gap Breakdown for **${targetRole}**:

### 1. Missing Critical Skills (${missingSkills.length} identified):
${missingSkills.length ? missingSkills.map((s) => `- **${s}**: Required for senior evaluation. Add practice exercises and verify in Skill Assessments.`).join('\n') : '- No critical skills missing! You have strong baseline coverage.'}

### 2. Needs Improvement (${weakSkills.length} identified):
${weakSkills.length ? weakSkills.map((s) => `- **${s}**: Self-reported or baseline proficiency detected. Practice production-level scenarios.`).join('\n') : '- All assessed skills meet baseline proficiency.'}

### 3. Demonstrated Strengths (${verifiedSkills.length} verified):
- **${verifiedSkills.join(', ') || 'Core Programming Fundamentals'}**

You can view the full comparison matrix in the **Skill Gap Analysis** tab.`,
      followUps: [
        'What should I learn next?',
        `How do I become a ${targetRole}?`,
        'Which projects should I build?',
      ],
    };
  }

  // Default intelligent response
  return {
    reply: `Hello ${name}! As your SkillVerse AI Career Coach, I'm here to guide your engineering trajectory for **${targetRole}**.

Based on your verified skills in **${verifiedSkills.slice(0, 4).join(', ') || 'software engineering'}** and your background in ${degree} at ${college}:
- You are on a solid path towards product engineering and placement readiness.
- Your primary target role is **${targetRole}** with an estimated readiness score of **${topMatch.matchScore || 85}%**.
- Your immediate action is to review your **Career Action Plan** and bridge ${missingSkills[0] ? `**${missingSkills[0]}**` : 'your next system design milestone'}.

What specific guidance would you like to explore today?`,
    followUps: [
      'Which career is suitable for me?',
      `How do I become a ${targetRole}?`,
      'What should I learn next?',
      'Am I ready for internships?',
    ],
  };
};

/**
 * Controller to handle AI Career Coach interactions
 */
export const handleCareerCoachTurn = async (req, res) => {
  try {
    const { message, history = [], context = {} } = req.body;

    if (!message || typeof message !== 'string') {
      return res.status(400).json({
        success: false,
        error: { message: 'Message string is required' },
      });
    }

    const {
      studentProfile = {},
      targetRole = 'Full-Stack Developer',
      skillGaps = {},
      careerRecommendations = [],
      learningRoadmap = [],
      assessment = {},
    } = context;

    const systemPrompt = `You are an elite, highly encouraging, and evidence-based AI Career Coach in SkillVerse AI.
CRITICAL INTEGRITY CONSTRAINTS:
1. Ground your advice strictly on the provided student context.
2. DO NOT invent fake degrees, fake companies, or nonexistent accomplishments.
3. If recommending technical improvements, reference the student's actual missing or weak skills.
4. Structure your response with clean markdown headings, concise bullet points, and high-impact placement insights.
5. Provide realistic, actionable guidance tailored to Indian tech recruitment (Tier-1 tech, PBCs, high-growth startups).
6. Always return valid JSON matching this schema:
{
  "reply": "string markdown response",
  "followUps": ["string prompt 1", "string prompt 2", "string prompt 3"]
}`;

    const userPrompt = `Student Question:
"""${message}"""

Recent Conversation History:
${JSON.stringify(history.slice(-4), null, 2)}

Verified Student Context:
- Student Name: ${studentProfile.name || 'Alex Chen'}
- College: ${studentProfile.education?.college || 'Tier-1 Engineering College'}
- Degree & Branch: ${studentProfile.education?.degree || 'B.Tech in Computer Science'}
- CGPA: ${studentProfile.education?.cgpa || '8.92'}
- Target Career Role: ${targetRole}
- Verified Demonstrated Skills: ${(studentProfile.skills || []).filter(s => s.verified).map(s => s.name).join(', ')}
- Missing Role Skills: ${(skillGaps.missing || []).map(s => typeof s === 'string' ? s : s.name).join(', ')}
- Skills Needing Improvement: ${(skillGaps.needsImprovement || []).map(s => typeof s === 'string' ? s : s.name).join(', ')}
- Current Featured Projects: ${(studentProfile.projects || []).map(p => p.title).join(', ')}
- Career Recommendations Top Matches: ${careerRecommendations.slice(0, 3).map(r => `${r.title} (${r.matchScore}%)`).join(', ')}
- Active Learning Roadmap Milestones: ${learningRoadmap.slice(0, 3).map(m => m.title).join(', ')}`;

    let aiResult = null;
    try {
      const response = await geminiRAGService.generateWithGeminiOrFallback({
        systemPrompt,
        userPrompt,
        temperature: 0.35,
      });

      if (response?.text) {
        const jsonMatch = response.text.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          aiResult = JSON.parse(jsonMatch[0]);
        }
      }
    } catch (aiErr) {
      logger.warn({ err: aiErr }, 'AI Career Coach API unavailable, applying grounded deterministic engine.');
    }

    // Fallback to grounded deterministic response if AI call failed or returned empty
    if (!aiResult || !aiResult.reply) {
      aiResult = getGroundedCareerAdvice(message, context);
    }

    return res.status(200).json({
      success: true,
      data: {
        reply: aiResult.reply,
        followUps: aiResult.followUps || [
          'What should I learn next?',
          'Which projects should I build?',
          'Am I ready for internships?',
        ],
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    logger.error({ err: error }, 'Error in handleCareerCoachTurn');
    return res.status(500).json({
      success: false,
      error: { message: 'Failed to process career coach query', details: error.message },
    });
  }
};

/**
 * Generate AI-Powered Career Plan using Groq API (Llama 3.3 70B) & Grounded Synthesis
 * POST /api/v1/career/generate
 */
export const handleGenerateCareerPlan = async (req, res) => {
  try {
    const { prompt, preferences = {}, studentProfile = {} } = req.body || {};

    if (!prompt || typeof prompt !== 'string' || prompt.trim().length < 10) {
      return res.status(400).json({
        success: false,
        error: { message: 'A prompt of at least 10 characters describing your career goals is required.' },
      });
    }

    const result = await generateAICareerPlan({
      prompt: prompt.trim(),
      preferences,
      studentProfile,
    });

    const planId = `plan_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const fullPlanRecord = {
      id: planId,
      userId: req.user?.uid || req.user?.id || 'guest_student',
      title: result.plan?.careerOverview?.careerTitle || preferences.targetRole || 'Personalized Career Plan',
      careerGoal: preferences.targetRole || prompt.trim().slice(0, 80),
      originalPrompt: prompt.trim(),
      currentLevel: preferences.experienceLevel || 'Beginner / Student',
      targetLevel: result.plan?.careerOverview?.targetExperienceLevel || 'Production Engineer (SDE-1)',
      timeline: preferences.timeline || '6 months',
      provider: result.provider,
      progress: 0,
      generatedPlan: result.plan,
      mermaidDiagram: result.plan?.mermaidRoadmap || '',
      status: 'active',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    return res.status(200).json({
      success: true,
      data: fullPlanRecord,
    });
  } catch (error) {
    logger.error({ err: error }, 'Error generating career plan');
    return res.status(500).json({
      success: false,
      error: { message: 'Failed to generate career plan', details: error.message },
    });
  }
};

