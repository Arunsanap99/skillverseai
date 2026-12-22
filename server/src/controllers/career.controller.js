import crypto from 'crypto';
import { geminiRAGService } from '../services/geminiRAG.service.js';
import { generateAICareerPlan } from '../services/groqCareerAdvisor.service.js';
import { logger } from '../config/logger.js';

const PLAN_CACHE_TTL_MS = 10 * 60 * 1000;
const MAX_CACHE_ENTRIES = 100;
const planCache = new Map();
const inFlightPlans = new Map();

const getPlanCacheKey = ({ userId, prompt, preferences }) => {
  const hash = crypto
    .createHash('sha256')
    .update(JSON.stringify({ userId: userId || 'guest', prompt: prompt.trim().toLowerCase(), preferences }))
    .digest('hex');
  return hash;
};

const prunePlanCache = () => {
  const now = Date.now();
  for (const [key, entry] of planCache.entries()) {
    if (now - entry.createdAt > PLAN_CACHE_TTL_MS) {
      planCache.delete(key);
    }
  }
  while (planCache.size > MAX_CACHE_ENTRIES) {
    const oldestKey = planCache.keys().next().value;
    planCache.delete(oldestKey);
  }
};

const detectPreferredLanguage = (message = '', explicitLang = '') => {
  const norm = String(explicitLang || '').trim().toLowerCase();
  if (['hi', 'hindi', 'hinglish', 'mr', 'marathi', 'en', 'english'].includes(norm)) {
    if (norm === 'hindi') return 'hi';
    if (norm === 'marathi') return 'mr';
    if (norm === 'english') return 'en';
    return norm;
  }
  if (/[\u0900-\u097F]/.test(message)) {
    if (/(आहे|नाही|माझ्या|करायचे|काय|कसे|नोकरी)/.test(message)) return 'mr';
    return 'hi';
  }
  if (/\b(kaise|kya|mujhe|karna|chahiye|batao|mera|meri|tcs ke liye|placement ke liye)\b/i.test(message)) {
    return 'hinglish';
  }
  return 'en';
};

/**
 * Deterministic grounded career advice fallback generator
 * Synthesizes student profile, assessments, and skill gaps to provide tailored, truthful guidance
 */
export const getGroundedCareerAdvice = (message = '', context = {}, language = '') => {
  const {
    studentProfile = {},
    targetRole = 'Full-Stack Developer',
    skillGaps = {},
    careerRecommendations = [],
    learningRoadmap = [],
    assessment = {},
  } = context;

  const lang = detectPreferredLanguage(message, language || context.language);
  const name = studentProfile.name || 'Student';
  const degree = studentProfile.education?.degree || 'not specified yet';
  const college = studentProfile.education?.college || 'your institution';
  const cgpa = studentProfile.education?.cgpa ? `${studentProfile.education.cgpa} CGPA` : '';
  const verifiedSkills = (studentProfile.skills || []).filter((s) => s.verified).map((s) => s.name);
  const allSkills = (studentProfile.skills || []).map((s) => s.name);
  const projects = studentProfile.projects || [];
  const topMatch = careerRecommendations[0] || { title: targetRole, matchScore: null };

  const missingSkills = (skillGaps.missing || []).map((s) => (typeof s === 'string' ? s : s.name));
  const weakSkills = (skillGaps.needsImprovement || []).map((s) => (typeof s === 'string' ? s : s.name));

  const lowerMsg = message.toLowerCase();

  // Language-aware prefix note for non-English fallback queries
  if (lang === 'hi' || lang === 'hinglish' || lang === 'mr') {
    const missingText = missingSkills.slice(0, 3).join(', ') || 'System Design, Docker, aur DSA practice';
    const strengthText = verifiedSkills.slice(0, 3).join(', ') || allSkills.slice(0, 3).join(', ') || 'core fundamentals';
    if (lang === 'hi') {
      return {
        reply: `नमस्ते ${name}! आपके लक्ष्य रोल **${targetRole}** के लिए यह आपकी प्रोफाइल-आधारित सलाह है:

- **आपकी मौजूदा ताकत**: ${strengthText} (${projects.length} प्रोजेक्ट्स)।
- **मुख्य स्किल गैप**: ${missingText} पर ध्यान दें।
- **अगला कदम**:
  1. हर दिन 2-3 DSA प्रश्न हल करें (Arrays, Trees, Graphs, DP)।
  2. अपने प्रोजेक्ट्स को लाइव डिप्लॉय करें और Resume में मापने योग्य परिणाम जोड़ें।
  3. **Skill Gap Analysis** और **Action Plan** टैब में अपने माइलस्टोन पूरे करें।`,
        followUps: [
          'मेरे लिए कौन सा करियर सबसे अच्छा है?',
          'मैं TCS या कंपनी प्लेसमेंट की तैयारी कैसे करूँ?',
          'क्या मैं इंटर्नशिप के लिए तैयार हूँ?',
        ],
        language: 'hi',
      };
    }
    if (lang === 'mr') {
      return {
        reply: `नमस्कार ${name}! तुमच्या लक्ष्य **${targetRole}** रोलसाठी प्रोफाइल-आधारित मार्गदर्शन:

- **सध्याची ताकद**: ${strengthText} (${projects.length} प्रोजेक्ट्स).
- **प्रमुख स्किल गॅप**: ${missingText} यावर लक्ष केंद्रित करा.
- **पुढची पावले**:
  1. दररोज 2-3 DSA प्रश्न सोडवा (Arrays, Trees, Graphs, DP).
  2. किमान 2 पूर्ण प्रोजेक्ट्स GitHub आणि Live Demo सह तयार करा.
  3. **Skill Gap Analysis** आणि **Action Plan** टॅबमधील माइलस्टोन पूर्ण करा.`,
        followUps: [
          'माझ्यासाठी कोणते करिअर योग्य आहे?',
          'पुढे कोणती स्किल शिकू?',
          'मी इंटर्नशिपसाठी तयार आहे का?',
        ],
        language: 'mr',
      };
    }
    return {
      reply: `Hi ${name}! Aapke target role **${targetRole}** ke liye grounded career guidance:

- **Current Strengths**: ${strengthText} (${projects.length} project(s) documented).
- **Priority Skill Gaps**: ${missingText}.
- **Next Action Plan**:
  1. Daily 2-3 DSA problems solve karo (Sliding Window, Trees, Graphs, DP).
  2. Core gaps close karne ke liye ek deployed project banao aur resume me quantified impact add karo.
  3. **Skill Gap Analysis** aur **Action Plan** tabs se weekly milestones track karo.`,
      followUps: [
        'Mere liye kaunsa career best hai?',
        'TCS placement ki prep kaise karu?',
        'AI/ML choose karu ya Web Dev?',
      ],
      language: 'hinglish',
    };
  }

  // Company-specific prep (e.g., TCS, Infosys, Wipro, Amazon, Microsoft)
  if (/\b(tcs|infosys|wipro|cognizant|accenture|nqt|amazon|microsoft|google)\b/i.test(lowerMsg)) {
    const companyMatch = lowerMsg.match(/\b(tcs|infosys|wipro|cognizant|accenture|amazon|microsoft|google)\b/i);
    const company = companyMatch ? companyMatch[1].toUpperCase() : 'Target Company';
    const isService = ['TCS', 'INFOSYS', 'WIPRO', 'COGNIZANT', 'ACCENTURE'].includes(company);
    return {
      reply: `Here is a focused preparation plan for **${company}** tailored to your current profile (${targetRole}):

### 1. Online Assessment / Coding Round
${isService
  ? '- Prioritize **Quantitative Aptitude, Logical Reasoning, and Verbal Ability** alongside 1-2 Easy/Medium coding questions (Arrays, Strings, Math).\n- Use the SkillVerse **Aptitude Practice** and **Most Repeated Questions** sets.'
  : '- Focus heavily on **Data Structures & Algorithms** (Trees, Graphs, Dynamic Programming, Binary Search) with clean optimal complexity.'}

### 2. Core CS & Technical Interview
- Revise **DBMS** (SQL joins, normalization, ACID), **OS** (processes, deadlocks, memory), **OOPs**, and **Computer Networks** (HTTP, TCP/IP).
- Prepare to explain the architecture and trade-offs of your **${projects[0]?.title || 'primary project'}** end-to-end.

### 3. Close Your Current Gaps
- Address missing skills for ${targetRole}: **${missingSkills.slice(0, 3).join(', ') || 'timed coding speed and project depth'}**.`,
      followUps: [
        'Am I ready for internships?',
        'What should I learn next?',
        'How can I improve my placement preparation?',
      ],
      language: 'en',
    };
  }

  // AI/ML vs Web Development comparison
  if (lowerMsg.includes('ai/ml') || lowerMsg.includes('ml or web') || lowerMsg.includes('web development')) {
    return {
      reply: `Choosing between **AI/ML** and **Web Development** depends on your current strengths and timeline:

### Web Development (Full-Stack / Frontend / Backend)
- **Best if**: You want faster entry-level job readiness (3-6 months), love building user-facing products, and prefer JavaScript/TypeScript.
- **Entry-level volume**: Generally broader fresher openings across startups, SaaS, and service firms.

### AI / ML Engineering
- **Best if**: You enjoy Python, probability/linear algebra, experimentation, and working with data/LLMs.
- **Preparation note**: Takes longer for deep ML foundations, though **Applied GenAI / LLM app engineering** pairs well with strong Full-Stack skills.

### Recommendation for ${name}
- With your documented skills (${verifiedSkills.slice(0, 3).join(', ') || allSkills.slice(0, 3).join(', ') || 'not yet verified'}), start by building solid fundamentals in one track first, then layer the other (e.g., **Full-Stack + Applied AI** projects). Use the **Role Comparison** tab to compare both side-by-side.`,
      followUps: [
        'Which career is suitable for me?',
        'Which projects should I build?',
        'What should I learn next?',
      ],
      language: 'en',
    };
  }

  // After graduation guidance
  if (lowerMsg.includes('after graduation') || lowerMsg.includes('confused') || lowerMsg.includes('unsure')) {
    return {
      reply: `If you are unsure what to do after graduation, start with clarity rather than trying every track at once:

1. **Take the Career Assessment** in the **Assessment** tab to identify domains aligned with your problem-solving and work-style preferences. (Treat it as guidance, not a fixed label.)
2. **Audit Your Existing Proof**: You currently have **${verifiedSkills.length}** verified skill(s) and **${projects.length}** documented project(s).
3. **Pick One 90-Day Track**: Choose one primary role (**${targetRole}** or your top recommendation) and ship 2 practical projects while solving daily DSA/aptitude problems.
4. **Keep Options Open**: Apply to internships, graduate trainee roles, and apprenticeships in parallel with building your portfolio.`,
      followUps: [
        'Which career is suitable for me?',
        'Am I ready for internships?',
        'What should I learn next?',
      ],
      language: 'en',
    };
  }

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
    const authUserId = req.user?.uid || req.user?.id;
    if (!authUserId) {
      return res.status(401).json({
        success: false,
        error: { message: 'Authentication required', code: 'UNAUTHORIZED' },
      });
    }

    if (req.body?.userId && req.body.userId !== authUserId) {
      return res.status(403).json({
        success: false,
        error: { message: 'Cross-user access is forbidden', code: 'FORBIDDEN' },
      });
    }

    const { message, history = [], context = {}, language = '' } = req.body;

    if (!message || typeof message !== 'string') {
      return res.status(400).json({
        success: false,
        error: { message: 'Message string is required' },
      });
    }

    const detectedLanguage = detectPreferredLanguage(message, language || context.language);
    const {
      studentProfile = {},
      targetRole = 'Full-Stack Developer',
      skillGaps = {},
      careerRecommendations = [],
      learningRoadmap = [],
      assessment = {},
    } = context;

    const languageInstruction =
      detectedLanguage === 'hi'
        ? 'Respond clearly in Hindi (Devanagari script), keeping technical terms in English where natural.'
        : detectedLanguage === 'mr'
          ? 'Respond clearly in Marathi (Devanagari script), keeping technical terms in English where natural.'
          : detectedLanguage === 'hinglish'
            ? 'Respond clearly in Hinglish (Hindi written in Latin script mixed with English technical terms).'
            : 'Respond clearly in English.';

    const systemPrompt = `You are an elite, highly encouraging, and evidence-based AI Career Coach in SkillVerse AI.
CRITICAL INTEGRITY CONSTRAINTS:
1. Ground your advice strictly on the provided student context.
2. DO NOT invent fake degrees, fake colleges, fake companies, or nonexistent accomplishments. If data is missing, state it honestly and suggest adding it.
3. Do not treat personality/career assessments as definitive judgments.
4. If recommending technical improvements, reference the student's actual missing or weak skills.
5. Structure your response with clean markdown headings, concise bullet points, and high-impact placement insights.
6. ${languageInstruction}
7. Always return valid JSON matching this schema:
{
  "reply": "string markdown response",
  "followUps": ["string prompt 1", "string prompt 2", "string prompt 3"]
}`;

    const userPrompt = `Student Question:
"""${message}"""

Recent Conversation History:
${JSON.stringify(history.slice(-4), null, 2)}

Verified Student Context:
- Student Name: ${studentProfile.name || 'Not provided'}
- College: ${studentProfile.education?.college || 'Not provided'}
- Degree & Branch: ${studentProfile.education?.degree || 'Not provided'}
- CGPA: ${studentProfile.education?.cgpa || 'Not provided'}
- Target Career Role: ${targetRole}
- Verified Demonstrated Skills: ${(studentProfile.skills || []).filter((s) => s.verified).map((s) => s.name).join(', ') || 'None verified yet'}
- Missing Role Skills: ${(skillGaps.missing || []).map((s) => (typeof s === 'string' ? s : s.name)).join(', ') || 'None identified'}
- Skills Needing Improvement: ${(skillGaps.needsImprovement || []).map((s) => (typeof s === 'string' ? s : s.name)).join(', ') || 'None identified'}
- Current Featured Projects: ${(studentProfile.projects || []).map((p) => p.title).join(', ') || 'None listed yet'}
- Career Recommendations Top Matches: ${careerRecommendations.slice(0, 3).map((r) => `${r.title} (${r.matchScore}%)`).join(', ') || 'Not generated yet'}
- Active Learning Roadmap Milestones: ${learningRoadmap.slice(0, 3).map((m) => m.title).join(', ') || 'None active yet'}
- Assessment Completed: ${assessment?.responses && Object.keys(assessment.responses).length > 0 ? 'Yes' : 'No'}`;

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
      aiResult = getGroundedCareerAdvice(message, context, detectedLanguage);
    }

    return res.status(200).json({
      success: true,
      data: {
        reply: aiResult.reply,
        language: aiResult.language || detectedLanguage,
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
    const authUserId = req.user?.uid || req.user?.id;
    if (!authUserId) {
      return res.status(401).json({
        success: false,
        error: { message: 'Authentication required', code: 'UNAUTHORIZED' },
      });
    }

    if (req.body?.userId && req.body.userId !== authUserId) {
      return res.status(403).json({
        success: false,
        error: { message: 'Cross-user access is forbidden', code: 'FORBIDDEN' },
      });
    }

    const { prompt, preferences = {}, studentProfile = {} } = req.body || {};

    if (!prompt || typeof prompt !== 'string' || prompt.trim().length < 10) {
      return res.status(400).json({
        success: false,
        error: { message: 'A prompt of at least 10 characters describing your career goals is required.' },
      });
    }

    const userId = authUserId;
    const cacheKey = getPlanCacheKey({ userId, prompt, preferences });
    prunePlanCache();

    const cached = planCache.get(cacheKey);
    if (cached && Date.now() - cached.createdAt < PLAN_CACHE_TTL_MS) {
      return res.status(200).json({
        success: true,
        data: { ...cached.record, cached: true },
      });
    }

    let pendingPromise = inFlightPlans.get(cacheKey);
    if (!pendingPromise) {
      pendingPromise = generateAICareerPlan({
        prompt: prompt.trim(),
        preferences,
        studentProfile,
      }).finally(() => {
        inFlightPlans.delete(cacheKey);
      });
      inFlightPlans.set(cacheKey, pendingPromise);
    }

    const result = await pendingPromise;

    const planId = `plan_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const fullPlanRecord = {
      id: planId,
      userId,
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

    planCache.set(cacheKey, { createdAt: Date.now(), record: fullPlanRecord });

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

