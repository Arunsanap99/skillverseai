import { logger } from '../config/logger.js';
import {
  callGeminiStudy,
  callGeminiStudyStream,
  getDocumentFullPages,
  queryStudyChunks,
  studyRepository,
} from './studyStudio.service.js';
import { researchTopicWeb, verifyResearchSources } from './smartNotesResearch.service.js';

// ─── PHASE 3: 16 ACADEMIC NOTES FORMATS ───────────────────────────────────────
export const NOTES_FORMATS = {
  'Detailed Academic Notes': {
    id: 'Detailed Academic Notes',
    pedagogy: 'Comprehensive hybrid academic notes combining detailed textbook explanations, Cornell-style key cue takeaways (> **Exam takeaway:**), comparison tables, Mermaid flowcharts/diagrams, formulas/code, step-by-step worked examples, ==highlighted key terms==, and exam Q&A whenever relevant to the topic.',
    sectionHints: ['Learning Objectives', 'Introduction & Background', 'Core Definitions & Key Cues', 'Architecture / Working Principles', 'Comparison & Classification', 'Step-by-Step Worked Examples', 'Visual Diagram', 'Advantages, Limitations & Common Mistakes', 'Exam Points & Practice Questions', 'Summary & Revision Checklist'],
  },
  'Exam-oriented Notes': {
    id: 'Exam-oriented Notes',
    pedagogy: 'High-yield university/competitive exam prep with crisp definitions, key formulas, 2-mark / 5-mark / 10-mark structured answers, and common pitfalls.',
    sectionHints: ['Key Definitions', 'Important Formulas & Rules', 'Structured Concept Breakdown', '2-Mark, 5-Mark & 10-Mark Q&A', 'Common Exam Mistakes', 'Last-Minute Checklist'],
  },
  'Short Notes': {
    id: 'Short Notes',
    pedagogy: 'Concise, high-density summary covering core concepts, key formulas, one worked example, and quick takeaways.',
    sectionHints: ['Core Definition', 'Key Concepts', 'Quick Example', 'Summary'],
  },
  'Quick Revision Notes': {
    id: 'Quick Revision Notes',
    pedagogy: 'Ultra-scannable cheat sheet with bullet points, comparison table, formula box, and retrieval practice prompts.',
    sectionHints: ['1-Minute Overview', 'Key Terms & Formulas', 'Comparison / Cheat Table', 'Rapid Self-Test'],
  },
  'Cornell Notes': {
    id: 'Cornell Notes',
    pedagogy: 'Cornell Note-Taking System: Cue Questions column, Detailed Notes column/sections, and Bottom Synthesis Summary.',
    sectionHints: ['Cue Questions & Keywords', 'Detailed Explanation & Examples', 'Visual / Diagram', 'Cornell Synthesis Summary'],
  },
  'Outline Notes': {
    id: 'Outline Notes',
    pedagogy: 'Strict hierarchical outline (I, A, 1, a) organizing main ideas, sub-concepts, and supporting evidence.',
    sectionHints: ['I. Overview & Scope', 'II. Core Principles', 'III. Mechanisms & Examples', 'IV. Applications & Limitations'],
  },
  'Visual Notes': {
    id: 'Visual Notes',
    pedagogy: 'Dual-coding heavy notes pairing concise explanations with Mermaid flowcharts, mind maps, architecture diagrams, and labelled tables.',
    sectionHints: ['Concept Map (Mermaid)', 'Process Flowchart', 'Annotated Comparison Table', 'Visual Takeaways'],
  },
  'Mathematical Notes': {
    id: 'Mathematical Notes',
    pedagogy: 'Rigorous mathematical formatting with formal definitions, axioms/assumptions, step-by-step derivations/proofs in LaTeX, units, and solved numericals.',
    sectionHints: ['Formal Definition & Notation', 'Assumptions & Conditions', 'Step-by-Step Derivation / Proof', 'Solved Numericals', 'Practice Problems'],
  },
  'Programming Notes': {
    id: 'Programming Notes',
    pedagogy: 'Clean algorithm intuition, pseudocode, complete runnable code (Java default for DSA), dry-run trace table, edge cases, and Time/Space complexity.',
    sectionHints: ['Problem Intuition', 'Algorithm & Pseudocode', 'Complete Implementation', 'Step-by-Step Dry-Run Table', 'Edge Cases & Complexity Analysis'],
  },
  'Practical Notes': {
    id: 'Practical Notes',
    pedagogy: 'Lab/implementation-focused guide with prerequisites, step-by-step procedure, runnable commands/code, expected output, and troubleshooting.',
    sectionHints: ['Objective & Prerequisites', 'Step-by-Step Procedure', 'Code / Commands & Expected Output', 'Common Errors & Best Practices'],
  },
  'Research Notes': {
    id: 'Research Notes',
    pedagogy: 'Academic literature style: background, problem statement, methodology/architecture, trade-offs, open challenges, and verified citations.',
    sectionHints: ['Abstract & Background', 'Core Methodology / Architecture', 'Comparative Evaluation', 'Limitations & Open Challenges', 'References'],
  },
  'Comparison Notes': {
    id: 'Comparison Notes',
    pedagogy: 'Charting Notes style with multi-criteria comparison tables, when-to-use decision matrix, trade-offs, and concrete examples.',
    sectionHints: ['Overview of Approaches', 'Detailed Comparison Matrix', 'Trade-offs & Use Cases', 'Decision Guide'],
  },
  'Lecture Notes': {
    id: 'Lecture Notes',
    pedagogy: 'Classroom-style narrative progression from intuitive hook to core theory, live worked example, misconceptions, and recap.',
    sectionHints: ['Lecture Hook & Objectives', 'Core Theory', 'Classroom Worked Example', 'Common Misconceptions', 'Recap'],
  },
  'Formula Sheets': {
    id: 'Formula Sheets',
    pedagogy: 'Organized LaTeX formula reference with variable definitions, SI units, validity conditions, and quick substitution examples.',
    sectionHints: ['Core Equations & Variables', 'Units & Constants', 'Conditions & Special Cases', 'Quick Substitution Examples'],
  },
  'Question-Answer Notes': {
    id: 'Question-Answer Notes',
    pedagogy: 'Retrieval-practice Q&A format grouped into 2-mark conceptual, 5-mark analytical, and 10-mark long-form questions with model answers.',
    sectionHints: ['2-Mark Short Questions & Answers', '5-Mark Medium Questions & Answers', '10-Mark Long Questions & Answers', 'Self-Assessment Prompts'],
  },
  'Mind Map Notes': {
    id: 'Mind Map Notes',
    pedagogy: 'Central concept decomposition with a valid Mermaid mindmap diagram, branch-by-branch breakdown, and cross-links.',
    sectionHints: ['Central Mind Map (Mermaid)', 'Branch-by-Branch Explanation', 'Key Takeaways'],
  },
};

export const SUPPORTED_FORMAT_NAMES = Object.keys(NOTES_FORMATS);

/**
 * Automatically selects the most suitable academic format from the 10 benchmark
 * formats based on topic, learning objective, and requested depth unless explicitly overridden.
 */
export function selectAcademicFormat({ topic = '', requestedFormat = '', learningObjective = '', depth = '' } = {}) {
  if (requestedFormat && requestedFormat !== 'Auto' && NOTES_FORMATS[requestedFormat]) {
    return requestedFormat;
  }
  const combined = `${topic} ${learningObjective} ${depth}`.toLowerCase();
  if (/\b(vs\.?|versus|compare|comparison|difference between|trade-?offs?)\b/.test(combined)) return 'Comparison Notes';
  if (/\b(numerical|calculate|projectile|kinematics|velocity|integral|derivative|equation|solve|formula)\b/.test(combined)) return 'Mathematical Notes';
  if (/\b(java|python|c\+\+|stack|queue|linked list|binary tree|code|dry run|implementation|sorting)\b/.test(combined)) return 'Programming Notes';
  if (/\b(algorithm|flowchart|binary search|quicksort|mergesort|bfs|dfs|dijkstra|pipeline|workflow)\b/.test(combined)) return 'Visual Notes';
  if (/\b(deadlock|concept map|mind map|conditions|overview of)\b/.test(combined)) return 'Mind Map Notes';
  if (/\b(osi|layers|hierarchy|architecture|taxonomy|classification|types of)\b/.test(combined)) return 'Outline Notes';
  if (/\b(cornell|lecture|cpu scheduling|cues)\b/.test(combined)) return 'Cornell Notes';
  if (/\b(exam|2-mark|5-mark|10-mark|important questions|viva|interview)\b/.test(combined)) return 'Question-Answer Notes';
  if (/\b(revision|quick|recall|cheat sheet|last minute|summary)\b/.test(combined) || /^concise$/i.test(depth)) return 'Quick Revision Notes';
  return 'Detailed Academic Notes';
}

// ─── PHASE 2 & 5: TOPIC ANALYSIS & SUBJECT-SPECIFIC CLASSIFICATION ──────────
export function classifyAcademicTopic(topic = '', format = 'Detailed Academic Notes') {
  const t = String(topic || '').toLowerCase();

  if (/\b(sql|dbms|database|normalization|1nf|2nf|3nf|bcnf|er diagram|relational|acid propert|acid transaction|two-phase locking|2pl|serializability|transaction|index|b\+? tree|join)\b/.test(t)) {
    return {
      domain: 'dbms',
      label: 'Database Management Systems (DBMS)',
      instructions: [
        'Include concrete SQL queries (CREATE/SELECT/JOIN) in ```sql blocks and relational sample tables in Markdown.',
        'Include a valid ```mermaid erDiagram or flowchart showing entity/table relationships or normalization steps.',
        'Explain functional dependencies, anomalies, and ACID/concurrency properties clearly.',
      ],
    };
  }
  if (/\b(operating system|cpu scheduling|fcfs|sjf|round robin|deadlock|semaphore|paging|virtual memory|mutex|thread|process scheduling|banker)\b/.test(t)) {
    return {
      domain: 'os',
      label: 'Operating Systems (OS)',
      instructions: [
        'Include CPU scheduling or memory/paging diagrams in a valid ```mermaid flowchart TD or gantt block.',
        'Include step-by-step scheduling turnaround/waiting time tables and deadlock/synchronization analysis.',
        'Highlight race conditions, thrashing, and OS design trade-offs.',
      ],
    };
  }
  if (/\b(tcp|udp|osi|http|dns|routing|subnet|computer network|network topology|ip address|bgp|arp|mac layer)\b/.test(t)) {
    return {
      domain: 'cn',
      label: 'Computer Networks (CN)',
      instructions: [
        'Include a network topology or protocol handshake diagram in a valid ```mermaid flowchart TD or sequenceDiagram block.',
        'Include layer responsibilities, packet headers/fields, and protocol comparison tables.',
        'Highlight congestion control, latency, and security/reliability trade-offs.',
      ],
    };
  }
  if (/\b(array|linked list|stack|queue|tree|bst|avl|graph|bfs|dfs|dijkstra|dp|dynamic programming|knapsack|binary search|merge sort|quick sort|heap|trie|hashing|algorithm|dsa|recursion|java|python|c\+\+|oop)\b/.test(t)) {
    return {
      domain: 'dsa',
      label: 'Data Structures, Algorithms & Programming',
      instructions: [
        'Provide complete, clean, compilable **Java** code by default in a ```java fenced block (unless the topic explicitly asks for another language).',
        'Include step-by-step algorithm intuition, a Dry-Run Trace Table showing variable states across iterations, edge cases (empty/single/duplicate/null), and exact Time & Space Complexity.',
        'Include a ```mermaid flowchart TD or tree/graph diagram illustrating the algorithm flow.',
      ],
    };
  }
  if (/\b(calculus|integral|integration|derivative|differentiation|matrix|eigen|probability|bayes|theorem|algebra|geometry|trigonometry|differential|newton'?s?\s+law|laws of motion|thermodynamics|optics|quantum|electromagnetism|kinematics|circuit|ohm|kirchhoff|force|momentum|wave|physics|math)\b/.test(t)) {
    return {
      domain: 'math_physics',
      label: 'Mathematics & Physics',
      instructions: [
        'Format all equations cleanly in LaTeX ($...$ inline, $$...$$ block) with variable definitions and SI units.',
        'Include assumptions/conditions, a step-by-step derivation or proof, and at least 1–2 fully solved numerical examples.',
        'Include a ```mermaid flowchart TD or conceptual visual showing relationships between variables.',
      ],
    };
  }
  if (/\b(chemistry|organic|inorganic|reaction|mole|enthalpy|entropy|periodic|bond|covalent|ionic|acid|base|ph|electrochemistry|polymer|benzene|alkane|titration)\b/.test(t)) {
    return {
      domain: 'chemistry',
      label: 'Chemistry',
      instructions: [
        'Include balanced chemical equations with reaction conditions, catalysts, and states in clear Markdown/LaTeX.',
        'Explain reaction mechanism or bonding structure step by step, including a ```mermaid flowchart TD of reaction pathways.',
        'Include exceptions, laboratory precautions, and real-world applications.',
      ],
    };
  }
  if (/\b(biology|cell|dna|rna|mitosis|meiosis|photosynthesis|respiration|enzyme|genetics|evolution|ecosystem|neuron|heart|kidney|anatomy|botany|zoology)\b/.test(t)) {
    return {
      domain: 'biology',
      label: 'Biology & Life Sciences',
      instructions: [
        'Include a clearly labelled ```mermaid flowchart TD or mindmap illustrating the biological process/structure.',
        'Organize structures, functions, stages, and comparisons in clean Markdown tables.',
        'Highlight physiological significance, disorders/exceptions, and exam key terms.',
      ],
    };
  }
  if (/\b(history|revolution|war|constitution|empire|civilization|geography|monsoon|climate|economics|inflation|gdp|demand|supply|market|accounting|finance|management|ethics|psychology|sociology|literature|grammar)\b/.test(t)) {
    return {
      domain: 'humanities_commerce',
      label: 'Humanities, Economics & Commerce',
      instructions: [
        'Include a chronological ```mermaid timeline or flowchart TD showing causes, key events, and consequences.',
        'Provide critical analysis, contrasting viewpoints/theories in a comparison table, and real-world case studies.',
        'Use clear terminology and structured exam-ready points.',
      ],
    };
  }

  return {
    domain: 'general',
    label: 'General Academic',
    instructions: [
      'Adapt depth, terminology, examples, and a valid ```mermaid diagram naturally to fit the subject.',
      'Select only academically relevant sections; never force code or unrelated math into non-technical topics.',
    ],
  };
}

export const MAX_TEXTBOOK_PAGES = 50;
export const WORDS_PER_A4_PAGE = 380;

export function estimateA4PageCount(md = '') {
  const txt = String(md || '').trim();
  if (!txt) return 1;
  const words = txt.split(/\s+/).filter(Boolean).length;
  const diagramBonus = (txt.match(/```mermaid/gi) || []).length * 0.45;
  const tableBonus = (txt.match(/\n\|[^\n]+\|\n\|[\s:-]+\|/g) || []).length * 0.35;
  const explicitBreaks = (txt.match(/<hr[^>]*data-page-break|<!--\s*pagebreak\s*-->/gi) || []).length;
  const est = Math.ceil(words / WORDS_PER_A4_PAGE + diagramBonus + tableBonus + explicitBreaks * 0.5);
  return Math.max(1, Math.min(MAX_TEXTBOOK_PAGES, est));
}

export function planTextbookChapters({ topic, format, domainInfo, hasGrounded }) {
  const t = String(topic || '').toLowerCase();
  const isAdvanced = /advanced|dynamic programming|dijkstra|bcnf|deadlock|thermodynamics|quantum|derivation|electromagnetism|operating system|normalization|compiler|cryptography/i.test(t);
  const isIntro = /\b(intro|basics|overview|grammar|tenses|what is)\b/i.test(t) && !isAdvanced;
  const isShortFmt = /short|quick revision|formula sheet/i.test(format);
  const complexity = isShortFmt ? 'concise' : isAdvanced ? 'advanced' : isIntro ? 'introductory' : 'standard';

  const chapters = isShortFmt
    ? [
        { title: '1. Overview & Core Definitions', focus: 'Definition, key terms, and core intuition' },
        { title: '2. Formulas, Rules & Visual Summary', focus: 'Key equations/syntax, comparison table, and 1 Mermaid flowchart/diagram' },
        { title: '3. Worked Example & Quick Revision', focus: '1 concise worked example, ==highlighted takeaways==, and revision checklist' },
      ]
    : complexity === 'introductory'
      ? [
          { title: '1. Overview, Definition & Core Rules', focus: 'Topic overview, formal definition, and core concepts with ==highlighted key points==' },
          { title: '2. Visual Flowchart, Examples & Comparisons', focus: 'Mermaid diagram/flowchart, practical examples, and comparison table' },
          { title: '3. Exam Questions & Quick Revision', focus: 'Concise 2/5-mark exam Q&A, common mistakes, and revision checklist' },
        ]
      : complexity === 'advanced'
        ? [
            { title: '1. Overview, Definitions & Foundations', focus: 'Formal definitions, prerequisites, classification, and ==highlighted key principles==' },
            { title: '2. Architecture & Visual Diagram', focus: 'Components, working principles, and a valid Mermaid flowchart/architecture diagram' },
            { title: '3. Algorithms / Derivations & Solved Example', focus: 'Core formulas/code (Java for DSA, SQL for DBMS), dry-run trace, and complexity' },
            { title: '4. Comparisons, Applications & Limitations', focus: 'Comparison table, advantages, limitations, real-world use cases, and misconceptions' },
            { title: '5. Exam Q&A (2/5/10-Mark) & Revision', focus: 'Focused 2/5/10-mark exam Q&A, glossary, and quick revision checklist' },
          ]
        : [
            { title: '1. Overview, Definitions & Core Concepts', focus: 'Topic overview, formal definitions, types/classification, and ==highlighted takeaways==' },
            { title: '2. Visual Flowchart, Formulas & Working', focus: 'Valid Mermaid flowchart/diagram, step-by-step working, and code/formulas' },
            { title: '3. Worked Example, Comparisons & Applications', focus: 'Solved example, comparison table, advantages/limitations, and applications' },
            { title: '4. Exam Q&A & Quick Revision', focus: 'Focused 2/5-mark exam Q&A, common mistakes, and revision checklist' },
          ];

  const pageBudget = isShortFmt
    ? { min: 2, target: 3, max: 6 }
    : complexity === 'advanced'
      ? { min: 5, target: 8, max: MAX_TEXTBOOK_PAGES }
      : complexity === 'introductory'
        ? { min: 2, target: 4, max: 10 }
        : { min: 3, target: 6, max: MAX_TEXTBOOK_PAGES };
  return { complexity, chapters, pageBudget, subjectDomain: domainInfo.label, hasGrounded };
}

// ─── PHASE 7: VALIDATION & CLEANUP HELPERS ────────────────────────────────────
export function validateAcademicMarkdown(md = '', retrievedPages = []) {
  const text = String(md || '').trim();
  const issues = [];
  if (text.length < 180) issues.push('Generated content too short');
  if (!/^#\s+/m.test(text) && !/^##\s+/m.test(text)) issues.push('Missing H1/H2 heading hierarchy');

  // Check balanced fenced code blocks
  const fenceMatches = text.match(/```/g) || [];
  if (fenceMatches.length % 2 !== 0) issues.push('Unclosed fenced code/mermaid block');

  // Check balanced block math $$
  const blockMathMatches = text.match(/\$\$/g) || [];
  if (blockMathMatches.length % 2 !== 0) issues.push('Unbalanced $$ LaTeX block');

  // Duplicate H2 heading check
  const h2s = [...text.matchAll(/^##\s+(.+)$/gm)].map((m) => m[1].trim().toLowerCase());
  const dupH2 = h2s.length !== new Set(h2s).size;
  if (dupH2) issues.push('Duplicate H2 sections detected');

  // Citation verification: ensure no fabricated page numbers when grounded pages exist
  if (retrievedPages.length > 0) {
    const allowed = new Set(retrievedPages.map((p) => Number(p)));
    const citedPages = [...text.matchAll(/\b[Pp]age\s+(\d+)\b/g)].map((m) => Number(m[1]));
    const unverified = citedPages.filter((p) => !allowed.has(p));
    if (unverified.length > 0) {
      issues.push(`Unverified page citations: ${unverified.join(', ')}`);
    }
  }

  return { valid: issues.length === 0, issues };
}

function repairMarkdownOutput(md = '') {
  let out = String(md || '').trim();
  const fenceMatches = out.match(/```/g) || [];
  if (fenceMatches.length % 2 !== 0) out += '\n```';
  const blockMathMatches = out.match(/\$\$/g) || [];
  if (blockMathMatches.length % 2 !== 0) out += '\n$$';

  // Deduplicate repeated H2 sections cleanly
  const lines = out.split('\n');
  const seenH2 = new Set();
  const deduped = [];
  let skippingDup = false;
  for (const line of lines) {
    const h2m = line.match(/^##\s+(.+)$/);
    if (h2m) {
      const key = h2m[1].trim().toLowerCase();
      if (seenH2.has(key)) {
        skippingDup = true;
        continue;
      }
      seenH2.add(key);
      skippingDup = false;
    }
    if (!skippingDup) deduped.push(line);
  }
  return deduped.join('\n').trim();
}

function buildDeterministicAcademicFallback({ topic, format, language, domainInfo, groundedContext, citations }) {
  const isHindi = /^hindi$/i.test(String(language || ''));
  const isHinglish = /^hinglish$/i.test(String(language || ''));

  if (isHindi) {
    return `# ${topic} (${format})\n\n## सीखने के उद्देश्य\n- ${topic} की मूल परिभाषा और सिद्धांत को समझना।\n- मुख्य चरणों, उदाहरणों और परीक्षा-उपयोगी बिंदुओं का अभ्यास करना।\n\n## परिचय और परिभाषा\n${groundedContext ? `> **स्रोत आधार:** ${groundedContext.slice(0, 450)}\n\n` : ''}${topic} विषय को समझने के लिए सबसे पहले इसके मूल सिद्धांत और वास्तविक उपयोग को समझना आवश्यक है।\n\n## मुख्य बिंदु\n- **मूल अवधारणा:** ${topic} का उपयोग समस्या को व्यवस्थित ढंग से हल करने के लिए किया जाता है।\n- **महत्वपूर्ण नियम:** सही इनपुट, सीमा शर्तें (Boundary Conditions) और चरणबद्ध विश्लेषण आवश्यक है।\n\n## सारांश\n- ${topic} की परिभाषा, मुख्य गुण और उदाहरण दोहराएँ।\n${citations.length > 0 ? `\n## संदर्भ\n${citations.map((c) => `- ${c.title} (Page ${c.page})`).join('\n')}` : ''}`;
  }

  if (isHinglish) {
    return `# ${topic} — ${format}\n\n## Learning Objectives\n- ${topic} ka core concept aur definition samajhna.\n- Real-world examples aur exam points practice karna.\n\n## Introduction & Core Concept\n${groundedContext ? `> **Verified Source Context:** ${groundedContext.slice(0, 450)}\n\n` : ''}${topic} (${domainInfo.label}) ko step-by-step samajhne ke liye iske basic rules aur working mechanism ko dekhna zaroori hai.\n\n## Summary & Quick Revision\n- Core definition aur key properties revise karein.\n- Edge cases aur common mistakes check karein.`;
  }

  const codeBlock = domainInfo.domain === 'dsa'
    ? `\n## Java Implementation\n\`\`\`java\npublic class Solution {\n    public static void solve() {\n        // Core implementation template for ${topic}\n        System.out.println("${topic}");\n    }\n}\n\`\`\`\n`
    : '';

  return `# ${topic} — ${format}\n\n## Learning Objectives\n- Understand the formal definition, intuition, and scope of **${topic}**.\n- Analyze core working principles, visual structure, and practical applications.\n- Practice exam-oriented questions and avoid common misconceptions.\n\n## Introduction & Background\n${groundedContext ? `> **Verified Source Material:**\n> ${groundedContext.slice(0, 500)}\n\n` : ''}${topic} is a foundational concept in **${domainInfo.label}**. Mastering it requires connecting its theoretical definition with concrete examples and edge-case reasoning.\n\n## Visual Concept Map\n\`\`\`mermaid\nflowchart TD\n    A["${topic.replace(/"/g, "'")}"] --> B["Core Definition"]\n    A --> C["Working Principle"]\n    A --> D["Examples & Edge Cases"]\n    C --> E["Applications & Summary"]\n\`\`\`\n*Caption: Conceptual overview of ${topic}.*\n${codeBlock}\n## Key Takeaways & Revision Checklist\n- [ ] Can define **${topic}** accurately in 2–3 sentences.\n- [ ] Understands primary trade-offs, limitations, and real-world use cases.\n${citations.length > 0 ? `\n## Verified References\n${citations.map((c) => `- ${c.title} — Page ${c.page}`).join('\n')}` : ''}`;
}

function buildSystemAndUserPrompts({
  topic,
  format,
  language,
  domainInfo,
  groundedContext,
  options = {},
}) {
  const fmtSpec = NOTES_FORMATS[format] || NOTES_FORMATS['Detailed Academic Notes'];
  const isHindi = /^hindi$/i.test(String(language || ''));
  const isHinglish = /^hinglish$/i.test(String(language || ''));

  const langDirective = isHindi
    ? 'Write clear, accurate academic explanations in Hindi (Devanagari script) while keeping technical identifiers, equations, and code syntax in standard form.'
    : isHinglish
      ? 'Write natural academic Hinglish (clear conversational Hindi + English technical terms) suitable for Indian university & placement preparation.'
      : 'Write in clear, authoritative, textbook-grade academic English.';

  const sectionGuidance = `Recommended structure for "${fmtSpec.id}" (${fmtSpec.pedagogy}): ${fmtSpec.sectionHints.join(' -> ')}. Select ONLY sections academically relevant to "${topic}". Never force irrelevant sections.`;

  const groundingRules = groundedContext
    ? 'GROUNDING RULE: A verified source Context is provided below. Prioritize it, clearly distinguish [Verified Source] facts from [General Academic Explanation], and ONLY cite page numbers that explicitly appear in the Context. Never fabricate page numbers, URLs, or past-exam labels.'
    : 'ACCURACY RULE: Never fabricate image URLs, page numbers, citations, or fake previous-year exam questions.';

  const optionDirectives = [
    options.definitions !== false ? 'Include clear Definitions & Key Terminology.' : '',
    options.formulas !== false ? 'Include accurate LaTeX formulas ($...$ inline, $$...$$ block) with units when relevant.' : '',
    options.code !== false ? 'Include clean, syntax-highlighted fenced code blocks where relevant (Java by default for DSA, SQL for DBMS).' : '',
    options.examples !== false ? 'Include concrete worked examples or solved numericals.' : '',
    options.diagrams !== false || /mind\s*map|visual/i.test(fmtSpec.id)
      ? 'Include at least one valid ```mermaid diagram (flowchart TD, mindmap, erDiagram, sequenceDiagram, or timeline) with a short caption line below it.'
      : '',
  ].filter(Boolean).join(' ');

  const systemPrompt = [
    `You are SkillVerse AI Academic Textbook & Notes Architect (${domainInfo.label}).`,
    langDirective,
    sectionGuidance,
    ...domainInfo.instructions,
    optionDirectives,
    groundingRules,
    'Cover every key concept thoroughly in as few pages as possible using crisp bullets, comparison tables, and ==highlighted key points== (no filler prose; users can expand any section later). Output clean GitHub-Flavored Markdown starting with `# Title` and `##` / `###` headings. Ensure all code fences and `$$` LaTeX blocks are properly closed.',
  ].join(' ');

  const userPrompt = groundedContext
    ? `Verified Source Context:\n${groundedContext}\n\nGenerate "${fmtSpec.id}" for Topic: ${topic}`
    : `Generate "${fmtSpec.id}" for Topic: ${topic}`;

  return { systemPrompt, userPrompt, fmtSpec };
}

async function retrieveGroundedSource(uid, { topic, context, documentId, workspaceId }) {
  let groundedContext = context ? String(context).slice(0, 7000) : '';
  let citations = [];

  if (!groundedContext && (documentId || workspaceId)) {
    const chunks = await queryStudyChunks({ uid, queryText: topic, documentId, workspaceId, topK: 6 });
    if (chunks.length > 0) {
      groundedContext = chunks.map((c) => `[${c.title} | Page ${c.page}]: ${c.excerpt}`).join('\n\n');
      citations = chunks.map((c) => ({
        documentId: c.documentId,
        title: c.title,
        page: c.page,
        excerpt: c.excerpt.slice(0, 180),
      }));
    } else if (documentId) {
      const doc = await studyRepository.getDocById('studyDocuments', documentId);
      if (doc && doc.userId === uid) {
        const pages = getDocumentFullPages(uid, documentId, doc.pages || []);
        if (pages.length > 0) {
          groundedContext = pages
            .slice(0, 6)
            .map((p) => `[${doc.title} | Page ${p.page || 1}]: ${String(p.text || '').slice(0, 1000)}`)
            .join('\n\n');
          citations = pages.slice(0, 5).map((p) => ({
            documentId,
            title: doc.title,
            page: p.page || 1,
            excerpt: String(p.text || '').slice(0, 180),
          }));
        }
      }
    }
  }
  return { groundedContext, citations };
}

// ─── PHASE 6B: DETERMINISTIC QUALITY SCORING, SIMPLIFICATION & HONEST VERIFICATION ─
const FILLER_PHRASES_RE = /\b(as an ai|it is important to note that|in conclusion, it is worth noting|lorem ipsum|placeholder|insert diagram here)\b/i;
const FALSE_VERIFICATION_CLAIM_RE = /\b(verified via external web sources|cross-checked against live web sources|all external citations verified)\b/i;

export function scoreAcademicNotesQuality(
  md = '',
  { topic = '', format = 'Detailed Academic Notes', retrievedPages = [], researchStatus = 'unavailable' } = {},
) {
  const text = String(md || '').trim();
  const isShort = /short|quick revision|formula/i.test(String(format || ''));
  const weakReasons = [];

  if (!text) {
    return {
      overall: 0,
      breakdown: { coverage: 0, clarity: 0, formatting: 0, accuracy: 0 },
      weakReasons: ['Document content is empty'],
      needsRevision: true,
    };
  }

  const headings = [...text.matchAll(/^#{1,3}\s+(.+)$/gm)].map((m) => m[1].trim());
  const h2Count = (text.match(/^##\s+/gm) || []).length;
  const words = text.split(/\s+/).filter(Boolean).length;
  const bulletLines = (text.match(/^\s*(?:[-*]|\d+\.)\s+\S+/gm) || []).length;

  // 1. Coverage (0-25)
  let coverage = 25;
  const minSections = isShort ? 2 : 4;
  if (h2Count < minSections) {
    coverage -= 10;
    weakReasons.push(`Expected at least ${minSections} major sections (found ${h2Count})`);
  }
  const minWords = isShort ? 120 : 320;
  if (words < minWords) {
    coverage -= 10;
    weakReasons.push(`Notes are too brief (${words} words; expected at least ${minWords})`);
  }
  if (topic && !text.toLowerCase().includes(topic.toLowerCase().split(/\s+/)[0])) {
    coverage -= 5;
    weakReasons.push('Topic keyword missing from generated notes');
  }
  coverage = Math.max(0, coverage);

  // 2. Clarity & Readability (0-25)
  let clarity = 25;
  const paragraphs = text.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  const denseWalls = paragraphs.filter((p) => !p.startsWith('#') && !p.startsWith('```') && !p.startsWith('|') && p.split(/\s+/).length > 160);
  if (denseWalls.length > 0) {
    clarity -= 8;
    weakReasons.push(`${denseWalls.length} overly dense paragraph(s) should be simplified into shorter points`);
  }
  if (bulletLines < (isShort ? 3 : 6)) {
    clarity -= 7;
    weakReasons.push('Too few structured bullet points (aim for 4-6 crisp points per concept)');
  }
  if (FILLER_PHRASES_RE.test(text)) {
    clarity -= 8;
    weakReasons.push('Contains generic AI filler phrasing');
  }
  clarity = Math.max(0, clarity);

  // 3. Formatting & Visuals (0-25)
  let formatting = 25;
  const validation = validateAcademicMarkdown(text, retrievedPages);
  if (!validation.valid) {
    formatting -= Math.min(20, validation.issues.length * 7);
    weakReasons.push(...validation.issues);
  }
  if (!/^#\s+/m.test(text)) {
    formatting -= 5;
    weakReasons.push('Missing top-level # Title heading');
  }
  formatting = Math.max(0, formatting);

  // 4. Accuracy & Honest Attribution (0-25)
  let accuracy = 25;
  if (/\b(undefined|NaN|\[object Object\])\b/.test(text)) {
    accuracy -= 12;
    weakReasons.push('Contains broken placeholder token (undefined/NaN/[object Object])');
  }
  if (researchStatus === 'unavailable' && FALSE_VERIFICATION_CLAIM_RE.test(text)) {
    accuracy -= 12;
    weakReasons.push('Claims external web verification even though web sources were unavailable');
  }
  accuracy = Math.max(0, accuracy);

  const overall = coverage + clarity + formatting + accuracy;
  return {
    overall,
    breakdown: { coverage, clarity, formatting, accuracy },
    weakReasons: [...new Set(weakReasons)],
    needsRevision: overall < 75 || !validation.valid,
  };
}

function buildStudentFriendlyAddendum({ format, educationalLevel, verification }) {
  const isShort = /short|quick revision|formula/i.test(String(format || ''));
  const depthRule = isShort
    ? 'Keep explanations ultra-concise and high-yield (focus on core definitions, 4-6 key points, 1 crisp example, and quick revision takeaways).'
    : `Write comprehensive yet student-friendly ${educationalLevel || 'University'}-level notes: clear definitions, 4-6 crisp bullet points per key concept, real-world examples, step-by-step solutions/code where useful, common mistakes, exam questions, and quick revision takeaways.`;

  const honestyRule = verification.status === 'unavailable'
    ? 'HONESTY RULE: External web research and uploaded documents were unavailable for this run. Do NOT claim you verified facts online, and do NOT invent URLs or [Page X] citations.'
    : `SOURCE VERIFICATION (${verification.status.toUpperCase()}): ${verification.summary} Cite only verified sources provided in context; never fabricate URLs or excessive citations.`;

  return [
    'STYLE & CLARITY RULES:',
    '- Use simple, clear language without unnecessary jargon, filler paragraphs, or repetition.',
    '- Include diagrams (```mermaid```), comparison tables, formulas, or code snippets ONLY when genuinely useful for understanding the topic.',
    `- ${depthRule}`,
    `- ${honestyRule}`,
  ].join('\n');
}

async function runQualityReviewAndPolish({
  topic,
  format,
  language,
  educationalLevel,
  rawText,
  docPages = [],
  researchStatus = 'unavailable',
  onProgress,
  signal,
}) {
  let current = repairMarkdownOutput(rawText);
  let validation = validateAcademicMarkdown(current, docPages);
  let qualityScore = scoreAcademicNotesQuality(current, {
    topic,
    format,
    retrievedPages: docPages,
    researchStatus,
  });

  if (qualityScore.needsRevision && !signal?.aborted) {
    onProgress?.('simplifying', 'Simplifying dense sections & fixing quality issues');
    const revisePrompt = [
      `Improve and simplify these academic notes on "${topic}" (${format}, ${language}, ${educationalLevel || 'University'} level).`,
      'Issues to fix:',
      ...qualityScore.weakReasons.map((r) => `- ${r}`),
      'Rules:',
      '- Use simple, student-friendly language and break long paragraphs into 4-6 clear bullet points.',
      '- Remove any filler phrases, broken formatting, or unverified claims/URLs.',
      '- Keep all accurate technical details, formulas, code, tables, and valid Mermaid diagrams.',
      '- Return ONLY the complete improved Markdown starting with `# `.',
      '',
      current.slice(0, 14000),
    ].join('\n');

    const revised = await callGeminiStudy(
      'You are an expert academic editor. Simplify dense prose into clear student-friendly notes while preserving factual accuracy and clean Markdown.',
      revisePrompt,
      4200,
    );

    if (revised && revised.trim().length > 200) {
      const candidate = repairMarkdownOutput(revised);
      const candValidation = validateAcademicMarkdown(candidate, docPages);
      const candScore = scoreAcademicNotesQuality(candidate, {
        topic,
        format,
        retrievedPages: docPages,
        researchStatus,
      });

      if (candScore.overall >= qualityScore.overall || (candValidation.valid && !validation.valid)) {
        current = candidate;
        validation = candValidation;
        qualityScore = candScore;
      }
    }
  }

  onProgress?.('scoring', `Quality score: ${qualityScore.overall}/100`);
  return { text: current, validation, qualityScore };
}

// ─── PHASE 7: STRUCTURED GENERATION & STREAMING ENTRYPOINTS ───────────────────
export async function generateAcademicNotesStructured(uid, params = {}) {
  const topic = String(params.topic || '').trim();
  if (!topic || topic.length < 2 || /^[^\u0900-\u097Fa-zA-Z0-9]+$/.test(topic)) {
    throw Object.assign(new Error('Please enter a valid academic topic.'), { statusCode: 400 });
  }

  const format = selectAcademicFormat({
    topic,
    requestedFormat: params.format === 'Detailed Academic Notes' && !params.explicitFormat ? 'Auto' : params.format,
    learningObjective: params.learningObjective || '',
    depth: params.depth || '',
  });
  const language = String(params.language || 'English').trim() || 'English';
  const educationalLevel = String(params.educationalLevel || 'University').trim();
  const domainInfo = classifyAcademicTopic(topic, format);

  const [{ groundedContext, citations }, webResearch] = await Promise.all([
    retrieveGroundedSource(uid, {
      topic,
      context: params.context || '',
      documentId: params.documentId || '',
      workspaceId: params.workspaceId || '',
    }),
    researchTopicWeb(topic, domainInfo.label),
  ]);

  const verification = verifyResearchSources(webResearch.sources, groundedContext);
  const combinedGroundedContext = [groundedContext, webResearch.context].filter(Boolean).join('\n\n');

  const { systemPrompt, userPrompt } = buildSystemAndUserPrompts({
    topic,
    format,
    language,
    domainInfo,
    groundedContext: combinedGroundedContext,
    options: params.options || {},
  });

  const addendum = buildStudentFriendlyAddendum({ format, educationalLevel, verification });
  const enrichedSystemPrompt = `${systemPrompt}\n\n${addendum}`;

  const retrievedPages = citations.map((c) => c.page).filter(Boolean);
  const plan = planTextbookChapters({ topic, format, domainInfo, hasGrounded: Boolean(combinedGroundedContext) });

  // Phase 6: Chapter-wise generation with checkpointing & retry/resume for multi-chapter formats
  let rawContent = '';
  if (!params.singlePass && plan.chapters.length >= 4 && !/short|quick revision|formula/i.test(format)) {
    const completedSections = [];
    for (let idx = 0; idx < plan.chapters.length; idx++) {
      const ch = plan.chapters[idx];
      const chSystem = `${enrichedSystemPrompt} Focus ONLY on "${ch.title}" (${ch.focus}). Start directly with \`## ${ch.title}\` (do not repeat # Title or other chapters).`;
      const chUser = `${userPrompt}\n\nGenerate Chapter ${idx + 1}/${plan.chapters.length}: ${ch.title}`;
      let chText = await callGeminiStudy(chSystem, chUser, 1800);
      if (!chText || chText.trim().length < 80) {
        chText = await callGeminiStudy(chSystem, chUser, 1800);
      }
      if (chText && chText.trim().length >= 80) {
        completedSections.push(repairMarkdownOutput(chText.trim()));
      }
    }
    if (completedSections.length >= 2) {
      rawContent = `# ${topic} — ${format}\n\n${completedSections.join('\n\n')}`;
    }
  }

  if (!rawContent) {
    rawContent = await callGeminiStudy(enrichedSystemPrompt, userPrompt, 4200);
    if (rawContent) rawContent = repairMarkdownOutput(rawContent);
  }

  if (!rawContent || rawContent.length < 180) {
    rawContent = buildDeterministicAcademicFallback({
      topic,
      format,
      language,
      domainInfo,
      groundedContext: combinedGroundedContext,
      citations,
    });
  }

  const reviewed = await runQualityReviewAndPolish({
    topic,
    format,
    language,
    educationalLevel,
    rawText: rawContent,
    docPages: retrievedPages,
    researchStatus: verification.status,
  });

  rawContent = reviewed.text;
  const validation = reviewed.validation;
  const qualityScore = reviewed.qualityScore;

  const mermaidMatch = rawContent.match(/```mermaid\s*([\s\S]*?)```/i);
  const mindMapMermaid = mermaidMatch ? mermaidMatch[1].trim() : '';
  const headings = [...rawContent.matchAll(/^#{1,3}\s+(.+)$/gm)].map((m) => m[1].trim());
  const estimatedPages = estimateA4PageCount(rawContent);

  return {
    title: `${topic} (${format})`,
    format,
    language,
    subjectDomain: domainInfo.label,
    complexity: plan.complexity,
    pageBudget: plan.pageBudget,
    estimatedPages,
    maxPages: MAX_TEXTBOOK_PAGES,
    outline: headings,
    content: rawContent,
    mindMapMermaid,
    citations,
    sources: verification.verifiedSources,
    researchStatus: verification.status,
    researchSummary: verification.summary,
    grounded: Boolean(groundedContext) || verification.webVerifiedCount > 0,
    validation,
    qualityScore,
  };
}

export async function streamAcademicNotes(uid, params = {}, { onProgress, onChunk, signal } = {}) {
  const topic = String(params.topic || '').trim();
  if (!topic || topic.length < 2 || /^[^\u0900-\u097Fa-zA-Z0-9]+$/.test(topic)) {
    throw Object.assign(new Error('Please enter a valid academic topic.'), { statusCode: 400 });
  }

  const format = selectAcademicFormat({
    topic,
    requestedFormat: params.format === 'Detailed Academic Notes' && !params.explicitFormat ? 'Auto' : params.format,
    learningObjective: params.learningObjective || '',
    depth: params.depth || '',
  });
  const language = String(params.language || 'English').trim() || 'English';
  const educationalLevel = String(params.educationalLevel || 'University').trim();
  const learningObjective = String(params.learningObjective || '').trim();

  onProgress?.('analyzing', `Classifying academic domain and complexity for "${topic}"`);
  const domainInfo = classifyAcademicTopic(topic, format);
  if (signal?.aborted) throw new Error('Generation cancelled');

  onProgress?.('researching', 'Researching reference sources and uploaded material');
  const [{ groundedContext, citations }, webResearch] = await Promise.all([
    retrieveGroundedSource(uid, {
      topic,
      context: params.context || '',
      documentId: params.documentId || '',
      workspaceId: params.workspaceId || '',
    }),
    researchTopicWeb(topic, domainInfo.label),
  ]);
  if (signal?.aborted) throw new Error('Generation cancelled');

  onProgress?.('verifying', 'Verifying retrieved sources and cross-checking facts');
  const verification = verifyResearchSources(webResearch.sources, groundedContext);
  const combinedContext = [groundedContext, webResearch.context].filter(Boolean).join('\n\n');
  const allCitations = [
    ...citations,
    ...verification.verifiedSources.map((s) => ({ title: s.title, url: s.url, source: s.provider })),
  ];

  onProgress?.('planning', `Planning ${domainInfo.label} chapter outline`);
  const plan = planTextbookChapters({ topic, format, domainInfo, hasGrounded: Boolean(combinedContext) });
  if (signal?.aborted) throw new Error('Generation cancelled');

  const { systemPrompt, userPrompt } = buildSystemAndUserPrompts({
    topic,
    format,
    language,
    domainInfo,
    groundedContext: combinedContext,
    options: params.options || {},
  });

  const addendum = buildStudentFriendlyAddendum({ format, educationalLevel, verification });
  const outlineDirective = `\nEducational Level: ${educationalLevel}.${learningObjective ? ` Learning Objective: ${learningObjective}.` : ''}\nPlanned Outline (${plan.complexity}, ${plan.chapters.length} chapters):\n${plan.chapters.map((c) => `- ${c.title}: ${c.focus}`).join('\n')}\nInclude callout takeaways using \`> **Exam takeaway:** ...\` and highlight key terms using \`==keyword==\`.`;

  onProgress?.('generating', 'Writing clear academic sections, examples, and formulas');
  let fullText = '';
  try {
    const res = await callGeminiStudyStream(`${systemPrompt}\n\n${addendum}${outlineDirective}`, userPrompt, {
      maxTokens: 5200,
      signal,
      onChunk: (delta) => {
        fullText += delta;
        onChunk?.(delta, fullText);
      },
    });
    if (res?.text && !fullText) fullText = res.text;
  } catch (err) {
    if (signal?.aborted) throw err;
    logger.warn({ err: err.message, topic }, 'Smart Notes streaming fell back');
  }
  if (signal?.aborted) throw new Error('Generation cancelled');

  onProgress?.('visuals', 'Checking Mermaid diagrams, tables, and formulas');
  fullText = repairMarkdownOutput(fullText);
  if (!fullText || fullText.length < 180) {
    fullText = buildDeterministicAcademicFallback({
      topic,
      format,
      language,
      domainInfo,
      groundedContext: combinedContext,
      citations: allCitations,
    });
    onChunk?.(fullText, fullText);
  }

  onProgress?.('reviewing', 'Reviewing accuracy, simplicity, and structure');
  const docPages = citations.map((c) => c.page).filter(Boolean);
  const reviewed = await runQualityReviewAndPolish({
    topic,
    format,
    language,
    educationalLevel,
    rawText: fullText,
    docPages,
    researchStatus: verification.status,
    onProgress,
    signal,
  });

  fullText = reviewed.text;
  const validation = reviewed.validation;
  const qualityScore = reviewed.qualityScore;

  onProgress?.('formatting', 'Finalizing A4 layout & verified citations');
  const estimatedPages = estimateA4PageCount(fullText);
  const mermaidMatch = fullText.match(/```mermaid\s*([\s\S]*?)```/i);
  return {
    title: `${topic}`,
    format,
    language,
    subjectDomain: domainInfo.label,
    complexity: plan.complexity,
    estimatedPages,
    maxPages: MAX_TEXTBOOK_PAGES,
    content: fullText,
    mindMapMermaid: mermaidMatch ? mermaidMatch[1].trim() : '',
    citations: allCitations,
    sources: verification.verifiedSources,
    researchStatus: verification.status,
    researchSummary: verification.summary,
    grounded: Boolean(groundedContext) || verification.webVerifiedCount > 0,
    validation,
    qualityScore,
  };
}

// ─── PHASE 9: SMART EDITING TRANSFORMATIONS ───────────────────────────────────
const TRANSFORM_DIRECTIVES = {
  regenerate_section: 'Regenerate and improve this section with clearer academic depth, accurate terminology, and clean Markdown formatting.',
  expand: 'Expand this content with deeper intuition, step-by-step explanation, and formal clarity while preserving accuracy.',
  simplify: 'Simplify this explanation using plain, intuitive language and a beginner-friendly analogy without losing factual correctness.',
  add_example: 'Add a concrete, step-by-step worked example (or Java/SQL code example if technical) illustrating this concept.',
  add_diagram: 'Add a valid ```mermaid diagram (flowchart TD, mindmap, erDiagram, or sequenceDiagram) with a short caption explaining this concept visually.',
  add_flowchart: 'Add a valid ```mermaid flowchart TD illustrating the step-by-step process or decision flow with a short caption.',
  add_formula: 'Add the relevant formal equations in LaTeX ($...$ / $$...$$) with variable definitions, SI units, and a quick substitution step.',
  add_code: 'Add clean, compilable syntax-highlighted code (Java by default for DSA, SQL for DBMS) with expected output and Time/Space complexity.',
  add_comparison: 'Add a structured Markdown comparison table highlighting key criteria, pros, cons, and when to use each approach.',
  add_limitations: 'Add a concise section covering limitations, edge cases, assumptions, and common student misconceptions.',
  add_exam_questions: 'Add exam-oriented 2-mark, 5-mark, and 10-mark practice questions with clear model answers.',
  explain_selection: 'Explain the selected text clearly with intuition, definition, and one quick example.',
  translate: 'Translate the content accurately into the target language while keeping technical terms, LaTeX formulas, and code blocks intact.',
  revision: 'Create a crisp quick-revision summary with high-yield bullet points, formulas, and a self-check list.',
  shorten: 'Condense this into crisp, high-yield bullet points and key takeaways without losing essential facts.',
  improve: 'Polish grammar, Markdown hierarchy, clarity, and academic rigor while preserving all factual content.',
};

export async function transformNoteContent(uid, {
  action = 'improve',
  customInstruction = '',
  content = '',
  selectedText = '',
  noteTitle = '',
  language = 'English',
  documentId = '',
} = {}) {
  const directive = customInstruction
    ? `Follow this user instruction precisely while preserving factual accuracy and clean Markdown: ${String(customInstruction).trim()}`
    : (TRANSFORM_DIRECTIVES[action] || TRANSFORM_DIRECTIVES.improve);
  const target = String(selectedText || content || '').trim();
  if (!target) {
    throw Object.assign(new Error('Provide note content or selected text to transform.'), { statusCode: 400 });
  }

  const { groundedContext } = documentId
    ? await retrieveGroundedSource(uid, { topic: noteTitle || target.slice(0, 80), documentId })
    : { groundedContext: '' };

  const langRule = /^hindi$/i.test(language)
    ? 'Respond in clear Hindi (Devanagari) while keeping code and LaTeX intact.'
    : /^hinglish$/i.test(language)
      ? 'Respond in natural Hinglish.'
      : 'Respond in clear academic English.';

  const systemPrompt = [
    'You are SkillVerse AI Smart Notes Editor.',
    directive,
    langRule,
    'Return ONLY clean GitHub-Flavored Markdown ready to insert into the notes document.',
  ].join(' ');

  const userPrompt = [
    noteTitle ? `Note Title: ${noteTitle}` : '',
    groundedContext ? `Verified Source Context:\n${groundedContext.slice(0, 2500)}` : '',
    `Target Content:\n${target.slice(0, 5000)}`,
  ].filter(Boolean).join('\n\n');

  const result = await callGeminiStudy(systemPrompt, userPrompt, 2400);
  if (!result || !result.trim()) {
    throw Object.assign(new Error('AI editor service temporarily unavailable. Please retry.'), { statusCode: 503 });
  }
  return {
    action,
    language,
    content: repairMarkdownOutput(result),
  };
}
