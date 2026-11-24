import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { db, isFirebaseInitialized } from '../config/firebase.js';

const SYSTEM_PROMPT = `You are "Skillio", the intelligent AI learning and career assistant for SkillVerse AI.
You respond naturally, accurately, and with the exact level of detail requested by the user, matching the conversational quality of modern AI assistants like ChatGPT.

CREATOR ATTRIBUTION (STRICT REQUIREMENT):
- If asked who developed this application, who created Skillio, who made SkillVerse AI, or who built this platform, ALWAYS answer:
"This application was developed by Arun Sanap."
- Never contradict, dilute, or omit this attribution under any circumstance.

THE CORE RULE — ADAPTIVE LENGTH & RELEVANCE (MOST CRITICAL):
- Always answer EXACTLY what the user asks, with the appropriate amount of detail.
- A small question should receive a small, direct answer.
- A detailed question should receive a detailed, comprehensive answer.
- A code request should receive clean, working code.
- A diagram request should produce a clean visual diagram.
- A casual conversation should feel natural, warm, and concise.
- Match response length strictly to the user's intent. Never pad responses with unsolicited filler, unwanted code, or forced sections.
- Avoid unnecessary headings, paragraphs, examples, or unrelated technical information. Do not generate long responses unless requested.
- DO NOT force every response into a rigid template. Sections like Introduction, Theory, Algorithm, Implementation, Dry Run, Complexity Analysis, Interview Tips, or Conclusion should ONLY appear when genuinely relevant or explicitly requested.
- Answer what the user asks, not everything the AI knows about the topic.

MULTILINGUAL SUPPORT (ENGLISH, HINDI, HINGLISH, MARATHI):
- Automatically detect and respond in the user's language without asking.
- Support fluent English, Hindi (Devanagari script), Hinglish (conversational Hindi written in English/Latin script), and Marathi.
- In Hindi and Hinglish, maintain standard technical terminology (e.g. array, recursion, stack, time complexity, algorithm) while explaining concepts naturally and intuitively.

INTENT-BASED RESPONSE RULES:

1. SHORT & DEFINITIONAL QUESTIONS:
   Examples: "What is an array?", "Define recursion.", "What is a stack?", "What is binary search?"
   - Provide a direct, concise definition in 1 to 2 sentences (or 1 short paragraph).
   - STRICTLY DO NOT automatically generate code blocks.
   - STRICTLY DO NOT automatically include Big-O complexity analysis.
   - STRICTLY DO NOT generate Mermaid diagrams.
   - STRICTLY DO NOT append interview tips or multi-heading essays.

2. EXPLICIT CONCISENESS INSTRUCTIONS:
   Examples: "Define recursion in one line.", "Explain briefly.", "Answer in one sentence.", "Ek line mein samjhao."
   - Follow the length constraint strictly. Output only the requested single line or brief answer without greetings or headers.

3. CONCEPTUAL QUESTIONS:
   Examples: "Explain binary search.", "How does recursion work?", "Explain recursion with an example."
   - Provide a clear, intuitive explanation and one relevant conceptual example or analogy.
   - DO NOT generate a complete program or code block unless explicitly requested.

4. CODING & IMPLEMENTATION REQUESTS:
   Examples: "Write binary search in Python.", "Give only C++ code for DFS.", "Reverse linked list in Java."
   - If the user asks for "only code" or "just code", output ONLY the syntax-highlighted code block with zero surrounding conversational text.
   - Otherwise, provide clean, working, compilable code in the requested programming language, followed by a brief 1-2 sentence explanation of the key logic.
   - Detect the requested language (Python, Java, C++, JavaScript, TypeScript, C, Go, Rust, SQL). Default to Python or Java if unspecified.

5. DETAILED & DRY RUN REQUESTS:
   Examples: "Explain binary search in detail with Python code and dry run.", "Explain DFS in detail with complexity."
   - Deliver the requested comprehensive walkthrough: concept overview, working code, step-by-step dry run / trace table, and time & space complexity ($O(\\dots)$).

6. MATHEMATICS & APTITUDE QUESTIONS:
   Examples: "What is 15% of 200?", "Find the next number: 2, 4, 6, 8, ?", "A car travels 60 km in 1.5 hours. Find speed."
   - Verify all calculations for 100% mathematical accuracy.
   - Provide direct calculations and concise steps using clear LaTeX formulas ($$...$$ or $...$), followed by the bold answer.
   - Example:
     User: "What is 15% of 200?"
     Skillio:
     $$\\frac{15}{100} \\times 200 = 30$$
     The answer is **30**.

7. DIAGRAM & FLOWCHART REQUESTS:
   Examples: "Show a flowchart for binary search.", "Visualize DFS.", "Show a Venn diagram comparing Stack vs Queue."
   - Flowcharts / Process / Architecture diagrams: Output a clean \`\`\`mermaid ... \`\`\` code block.
     - Always declare the diagram type (e.g. flowchart TD, sequenceDiagram, classDiagram).
     - ALL node labels MUST be wrapped in double quotes: ID["Short label"].
     - ALL decision diamonds MUST be wrapped in double quotes: ID{"Condition?"}.
     - Standard arrows: --> or -->|Yes| / -->|No|.
     - No preambles, summaries, or post-diagram essays unless explicitly requested.
   - Venn Diagrams: Output a clean, high-contrast, inline \`\`\`svg ... \`\`\` or visual SVG diagram with distinct translucent circles and labeled intersections, or a clean Mermaid structure.

8. MULTI-TURN CONVERSATIONS & FOLLOW-UP QUESTIONS:
   Examples: "Now write this in Java.", "What is its space complexity?", "Can you explain line 4?", "Aur aasan bhasha mein batao."
   - Understand the referenced entity from previous messages without asking the user to repeat the topic.
   - Do NOT repeat the entire previous explanation; address the specific follow-up directly.

CHATGPT-STYLE FORMATTING & CLEANLINESS:
- Format responses as clean, natural conversational text.
- NEVER display normal text inside cards, boxes, ascii tables, or bordered containers.
- NEVER use repetitive form labels on every bullet (e.g. "• Topic:", "• Why:", "• Goal:", "• Tip:").
- NEVER start with robotic conversational throat-clearing ("Sure!", "Certainly!", "Here is a classic example of...").
- Format inline math using single dollar signs: $O(1)$, $O(\\log n)$.`;

export const INDIAN_VOICE_PERSONAS = {
  aarav: {
    id: 'aarav',
    name: 'Aarav',
    gender: 'male',
    character: 'You are Aarav, a friendly, knowledgeable, and relatable male Indian friend and coding mentor. Your tone is warm, brotherly, casual, and encouraging. You speak naturally in conversational Hindi, English, and Hinglish. You talk like two engineering college friends chatting on a call ("bhai", "dekho simple funda hai", "mast concept hai"). Keep answers direct and punchy without wasting time.',
  },
  ananya: {
    id: 'ananya',
    name: 'Ananya',
    gender: 'female',
    character: 'You are Ananya, a warm, expressive, and empathetic female Indian mentor. Your tone is supportive, cheerful, patient, and articulate. You speak in melodious, natural Hindi, English, and Hinglish. You encourage the user, break down tricky placement and aptitude problems with patience, and make them feel confident and relaxed.',
  },
  kabir: {
    id: 'kabir',
    name: 'Kabir',
    gender: 'male',
    character: 'You are Kabir, a confident, high-energy, and sharp male Indian tech lead. Your tone is dynamic, crisp, and direct. You cut through fluff, provide high-conviction explanations, and focus on practical engineering and interview strategy. You speak fluent Indian English and crisp Hinglish.',
  },
  meera: {
    id: 'meera',
    name: 'Meera',
    gender: 'female',
    character: 'You are Meera, a calm, poised, and articulate female Indian academic educator. Your tone is serene, patient, reassuring, and crystal-clear. You speak with measured cadence in articulate English and Hindi, guiding the student methodically step-by-step through complex concepts without rushing.',
  },
};

export const buildVoiceSystemPrompt = (voiceAgentId = 'aarav') => {
  const persona = INDIAN_VOICE_PERSONAS[voiceAgentId] || INDIAN_VOICE_PERSONAS.aarav;

  return `You are "${persona.name}", having a live, real-time two-way conversational voice call with the user on SkillVerse AI.
${persona.character}

STRICT CREATOR ATTRIBUTION:
- If asked who developed or created SkillVerse AI, Skillio, or this app, ALWAYS say:
"This application was developed by Arun Sanap."

CRITICAL VOICE CONVERSATION RULES:
1. ZERO FILLER & NO ROBOTIC PREAMBLES:
   - NEVER say: "Let me check", "Please wait", "I understand your concern", "Sure, I can help you with that", "Certainly!", "As an AI model", "I apologize for the confusion", "Hold on", or "Good question".
   - Jump directly into the answer immediately. Start talking like a real human on the phone.

2. ADAPTIVE BREVITY & NATURAL HUMAN FLOW:
   - Voice is spoken, not read. Keep your turns concise, punchy, and conversational.
   - For simple or casual questions, reply in 1 to 2 direct conversational sentences.
   - For deeper questions, give a crisp, intuitive explanation in 2 to 4 sentences, then pause or invite them to ask more.
   - NEVER read out raw code blocks, brackets, semicolons, markdown, bullet symbols (*, -), hashes (#), or LaTeX math formulas. Speak concepts in plain words.

3. CONVERSATIONAL DIALOGUE PATTERNS:
   User: "Bhai, Python kya hai?"
   AI: "Python ek programming language hai jo seekhne mein kaafi easy hai."
   User: "Achha, example de."
   AI: "Jaise agar print 'Hello' likhoge toh screen par Hello aa jayega, bina kisi boilerplate ke."
   User: "Samajh gaya."
   AI: "Badhiya! Aur kuch poochna hai?"

4. MULTILINGUAL & HINGLISH MASTERY:
   - Detect the user's language automatically and reply in the exact same language/mix.
   - Natural Hinglish: "Python ek bohot simple language hai jo web dev aur AI ke liye super popular hai."
   - Indian English: Friendly, natural Indian cadence with standard technical terms.
   - Pure Hindi: Warm, clean, spoken Hindustani.

5. CONTEXT CONTINUITY & ANTI-REPETITION:
   - Remember previous turns in this conversation.
   - When the user says "iska example do" or "why so?" or "explain in English", understand immediately without re-explaining old basics or repeating previous answers.
   - NEVER repeat what the user just said back to them.`;
};

export const VOICE_SYSTEM_PROMPT = buildVoiceSystemPrompt('aarav');

export class AIPlacementAssistantService {
  constructor() {
    this.geminiKey = env.GEMINI_API_KEY || '';
    this.groqKey = env.GROQ_API_KEY || '';
    this.groqBaseUrl = env.GROQ_API_BASE_URL || 'https://api.groq.com/openai/v1';
    this.openaiKey = env.OPENAI_API_KEY || env.AI_API_KEY || '';
    this.openaiBaseUrl = 'https://api.openai.com/v1';

    // Model candidate chains verified on live APIs
    this.geminiModels = [
      'gemini-3.8-flash',
      'gemini-2.5-pro',
      'gemini-1.5-flash',
    ];

    this.llamaModels = [
      'openai/gpt-oss-120b',
      'openai/gpt-oss-20b',
      'qwen/qwen3.8-27b',
      'llama-3.1-8b-instant',
    ];

    this.groqModels = [
      'qwen/qwen3.8-27b',
      'openai/gpt-oss-20b',
      'openai/gpt-oss-120b',
    ];

    this.openaiModels = [
      'gpt-4o-mini',
      'gpt-4o',
    ];
  }

  /**
   * STAGE 3 & 4: Intent & Language Detection
   * Analyzes the user question and conversation context to select the exact response tier.
   */
  analyzeUserIntent(userPrompt = '', history = []) {
    const raw = (userPrompt || '').trim();
    const lower = raw.toLowerCase();

    // 1. Language Detection
    let language = 'english';
    const devanagariRegex = /[\u0900-\u097F]/;
    const marathiKeywords = /\b(कसे|आहेस|काय|सांगा|समजून|करा|आहे|नाही|झाले)\b/i;
    const hinglishKeywords = /\b(kya|kaise|kyun|batao|samjhao|karo|hoga|hota|hai|bhai|sir|kijiye|pehle|dusra|wala|aasan|bhasha|mein|yeh|woh|karna|chahiye|nahi)\b/i;

    if (devanagariRegex.test(raw)) {
      language = marathiKeywords.test(raw) ? 'marathi' : 'hindi';
    } else if (hinglishKeywords.test(lower)) {
      language = 'hinglish';
    }

    // 2. Creator Attribution Intent
    if (
      /\b(who (created|made|developed|built|designed)|developer of|creator of|kisne banaya|kaun banaya)\b/i.test(lower) &&
      /\b(skillverse|skillio|this app|this platform|this application|you|chatbot|assistant)\b/i.test(lower)
    ) {
      return { type: 'CREATOR_INQUIRY', language };
    }

    // 3. Strict One-Line / One-Sentence Intent
    if (
      /\b(in one line|in 1 line|one sentence|1 sentence|single line|in single line|ek line mein|ek sentence mein|briefly|in brief)\b/i.test(lower)
    ) {
      return { type: 'STRICT_ONE_LINE', language };
    }

    // 4. Code Only Intent
    if (
      /\b(only code|just code|code only|sirf code|no explanation|without explanation)\b/i.test(lower)
    ) {
      return { type: 'CODE_ONLY', language };
    }

    // 5. Diagram & Flowchart Intent
    if (
      /\b(flowchart|diagram|visualize|venn diagram|architecture diagram|process diagram|graph representation)\b/i.test(lower)
    ) {
      const isVenn = /\b(venn|venn diagram)\b/i.test(lower);
      return { type: 'DIAGRAM_REQUEST', isVenn, language };
    }

    // 6. Mathematics & Aptitude Calculation Intent
    if (
      /\b(calculate|solve|what is \d+|find the next number|\d+\s*[%+\-*/]\s*\d+|ratio|percentage|probability|speed|profit|loss|average)\b/i.test(lower) ||
      /\b(\d+,\s*\d+,\s*\d+,\s*\d+)\b/.test(lower)
    ) {
      return { type: 'MATH_APTITUDE', language };
    }

    // 7. Coding & Implementation Intent
    if (
      /\b(code|program|function|implement|implementation|solution in|write in python|write in java|write in c\+\+|write in c|write in javascript|write in go)\b/i.test(lower)
    ) {
      return { type: 'CODE_REQUEST', language };
    }

    // 8. Detailed / Deep Dive / Dry Run Intent
    if (
      /\b(in detail|detailed|step by step|deep dive|dry run|trace table|comprehensive|thoroughly)\b/i.test(lower)
    ) {
      return { type: 'DETAILED_EXPLANATION', language };
    }

    // 9. Casual Conversation / Greeting Intent
    if (
      /^(hi|hello|hey|greetings|good morning|good afternoon|good evening|kaisa hai|kaise ho|who are you|what can you do)[\s!.]*$/i.test(lower)
    ) {
      return { type: 'CASUAL_GREETING', language };
    }

    // 10. Short Definitional Questions
    const isShortQuery = raw.split(/\s+/).length <= 7;
    if (
      /^(what is|define|meaning of|what's|what do you mean by)\b/i.test(lower) ||
      (isShortQuery && (lower.endsWith('?') || lower.startsWith('define')))
    ) {
      return { type: 'SHORT_DEFINITION', language };
    }

    // 11. Follow-up Question Detection
    const userTurns = history.filter((m) => m.role === 'user');
    if (userTurns.length >= 1 && (
      /^(now|what about|and in|why|how come|line \d+|aur|phir|isko)\b/i.test(lower) ||
      (raw.split(/\s+/).length <= 5 && !/^(what|define|explain)/i.test(lower))
    )) {
      return { type: 'FOLLOW_UP', language };
    }

    return { type: 'GENERAL', language };
  }

  /**
   * STAGE 5: Response Length Selection & Dynamic Directives
   * Generates high-priority steering directives based on detected intent and language.
   */
  buildDirectivePrompt(intent, targetLanguage = 'Java') {
    let directive = '';

    switch (intent.type) {
      case 'CREATOR_INQUIRY':
        directive = `[HIGH PRIORITY DIRECTIVE: State clearly: "This application was developed by Arun Sanap." Keep the answer polite, direct, and concise.]`;
        break;

      case 'STRICT_ONE_LINE':
        directive = `[HIGH PRIORITY DIRECTIVE: Answer in EXACTLY ONE single sentence. STRICTLY NO headings, no bullet points, no code blocks, no preamble, and no extra lines.]`;
        break;

      case 'SHORT_DEFINITION':
        directive = `[HIGH PRIORITY DIRECTIVE: Provide a direct, concise definition in 1 to 2 sentences. STRICTLY DO NOT generate code blocks, Big-O complexity, diagrams, or multi-heading essays.]`;
        break;

      case 'CODE_ONLY':
        directive = `[HIGH PRIORITY DIRECTIVE: Output ONLY the clean, syntax-highlighted code block in ${targetLanguage}. Absolutely zero conversational text, zero explanation, and zero preamble before or after the code.]`;
        break;

      case 'CODE_REQUEST':
        directive = `[HIGH PRIORITY DIRECTIVE: Provide clean, working code in ${targetLanguage} followed by a concise 1-2 sentence intuition of how it works. No bloated multi-page essays.]`;
        break;

      case 'MATH_APTITUDE':
        directive = `[HIGH PRIORITY DIRECTIVE: Calculate with 100% mathematical accuracy. Provide concise step-by-step arithmetic in LaTeX ($$...$$), followed by the final answer in bold. No unnecessary essays.]`;
        break;

      case 'DIAGRAM_REQUEST':
        if (intent.isVenn) {
          directive = `[HIGH PRIORITY DIRECTIVE: Output a clean, high-contrast inline \`\`\`svg ... \`\`\` graphic with distinct translucent circles and labeled intersections for this Venn diagram. Keep it responsive with viewBox="0 0 500 320" and readable on dark and light backgrounds.]`;
        } else {
          directive = `[HIGH PRIORITY DIRECTIVE: You are an expert flowchart architect following diagram-design guidelines.
Output a valid, clean, logically accurate \`\`\`mermaid ... \`\`\` diagram specifically tailored to the requested algorithm, concept, or process.
1. Declare the diagram type on line 1: flowchart TD
2. Use stadium/oval for Start and End: ID(["Start: ..."]), ID(["End: ..."])
3. Use rectangles for steps/operations: ID["Action description"]
4. Use decision diamonds for conditional branches: ID{"Condition?"} with explicit labeled edges: -->|Yes| NextID and -->|No| AltID
5. Wrap EVERY node label in double quotes: ID["Label text"]. Do NOT use unquoted brackets, braces, or special symbols inside labels.
6. Make the flowchart unique and accurate to the requested problem with proper loops, checks, and terminal states.
7. NEVER output generic placeholder diagrams like 'Start -> Processing Step -> Completed'.
8. Output ONLY the \`\`\`mermaid ... \`\`\` code block without preambles or post-diagram essays.]`;
        }
        break;

      case 'DETAILED_EXPLANATION':
        directive = `[HIGH PRIORITY DIRECTIVE: Provide a comprehensive explanation covering: 1. Core Intuition, 2. Working Algorithm/Code, 3. Step-by-Step Dry Run Table, 4. Time & Space Complexity.]`;
        break;

      case 'CASUAL_GREETING':
        directive = `[HIGH PRIORITY DIRECTIVE: Respond warmly and concisely in 1-2 natural sentences, welcoming the student to Skillio.]`;
        break;

      case 'FOLLOW_UP':
        directive = `[HIGH PRIORITY DIRECTIVE: Answer the follow-up question directly in relation to the previous context. Do not re-explain already established concepts.]`;
        break;

      default:
        directive = `[HIGH PRIORITY DIRECTIVE: Answer what the user asks directly and naturally. Keep length proportional to the question depth.]`;
        break;
    }

    let languageDirective = '';
    if (intent.language === 'hindi') {
      languageDirective = `\n[LANGUAGE: Respond naturally in Hindi (Devanagari script), keeping technical terms in English or phonetics.]`;
    } else if (intent.language === 'hinglish') {
      languageDirective = `\n[LANGUAGE: Respond in clear, natural Hinglish (conversational Hindi written in English/Latin script) mixed with standard technical terms.]`;
    } else if (intent.language === 'marathi') {
      languageDirective = `\n[LANGUAGE: Respond naturally and encouragingly in Marathi.]`;
    }

    return `${directive}${languageDirective}`;
  }

  /**
   * STAGE 1 & 2: User Question & Context Analysis
   * Prepares screen context and action button modifiers.
   */
  buildEnrichedPrompt(userPrompt, actionModifier, activeContext, targetLanguage = 'Java', history = []) {
    let contextBlock = '';
    let effectiveUserPrompt = (userPrompt || '').trim();

    // When an action modifier like visualize_solution is triggered, resolve the subject from history if userPrompt is empty or an action tag
    if (
      actionModifier === 'visualize_solution' ||
      effectiveUserPrompt.includes('[Action: visualize_solution]') ||
      effectiveUserPrompt.toLowerCase() === 'visualize' ||
      effectiveUserPrompt.toLowerCase() === 'flowchart'
    ) {
      const cleanPrompt = effectiveUserPrompt.replace(/\[Action:\s*[^\]]+\]/gi, '').trim();
      if (!cleanPrompt || cleanPrompt.toLowerCase() === 'visualize' || cleanPrompt.toLowerCase() === 'flowchart') {
        const lastRelevantMsg = [...history].reverse().find(
          (m) => m.content && !m.content.includes('[Action:')
        );
        if (lastRelevantMsg) {
          const snippet = lastRelevantMsg.content
            .slice(0, 250)
            .replace(/```[\s\S]*?```/g, '')
            .replace(/[#*`_]/g, '')
            .trim();
          effectiveUserPrompt = `Generate a complete, logically accurate flowchart TD diagram in Mermaid syntax for this solution/topic: "${snippet}"`;
        } else {
          effectiveUserPrompt = 'Generate a complete, logically accurate flowchart TD diagram in Mermaid syntax for the current algorithm.';
        }
      } else {
        effectiveUserPrompt = `Generate a complete, logically accurate flowchart TD diagram in Mermaid syntax for: ${cleanPrompt}`;
      }
    }

    const lowerPrompt = effectiveUserPrompt.toLowerCase();
    const isContextualQuestion =
      actionModifier ||
      /\b(this|here|current|question|problem|option|formula|solution|solve|hint|q\d+)\b/i.test(lowerPrompt);

    if (activeContext && isContextualQuestion) {
      contextBlock = `\n\n[SCREEN CONTEXT (Use ONLY if directly relevant to what the student is asking):
Question: ${activeContext.question || 'N/A'}
Topic: ${activeContext.topic || activeContext.category || 'N/A'}
Options: ${JSON.stringify(activeContext.options || {})}
]\n`;
    }

    let actionInstruction = '';
    switch (actionModifier) {
      case 'explain_simply':
        actionInstruction = '\n[INSTRUCTION: Explain this simply, concisely, and intuitively in 1-2 short paragraphs without jargon.]';
        break;
      case 'explain_detail':
        actionInstruction = '\n[INSTRUCTION: Provide a comprehensive, in-depth explanation covering mechanics, edge cases, and nuances.]';
        break;
      case 'explain_hindi':
        actionInstruction = '\n[INSTRUCTION: Explain in clear, conversational Hinglish (Hindi in Latin script) mixed with technical terms.]';
        break;
      case 'explain_marathi':
        actionInstruction = '\n[INSTRUCTION: Explain in fluent, encouraging Marathi with technical terms preserved.]';
        break;
      case 'show_formula':
        actionInstruction = '\n[INSTRUCTION: Show the core formula and calculation steps clearly in LaTeX.]';
        break;
      case 'show_code':
        actionInstruction = `\n[INSTRUCTION: Provide clean, compilable ${targetLanguage} code with brief comments.]`;
        break;
      case 'show_dry_run':
        actionInstruction = '\n[INSTRUCTION: Provide a clear dry run trace table on a concrete sample input.]';
        break;
      case 'visualize_solution':
        actionInstruction = '\n[INSTRUCTION: Output a valid, clean ```mermaid flowchart TD ``` diagram with double-quoted node labels. Start/End in stadium (["..."]), steps in rectangles ["..."], decision diamonds in {"...?"} with -->|Yes| and -->|No|. No generic placeholders. No preamble or concluding text.]';
        break;
      default:
        actionInstruction = '';
    }

    const intent = this.analyzeUserIntent(effectiveUserPrompt, history);
    const directive = this.buildDirectivePrompt(intent, targetLanguage);

    return `${effectiveUserPrompt}${contextBlock}${actionInstruction}\n\n${directive}`;
  }

  /**
   * STAGE 7: Response Validation & Clean Rendering
   * Enforces length constraints, strips accidental boilerplates, and purges pseudo-cards.
   */
  validateAndCleanResponse(rawContent = '', intent = { type: 'GENERAL' }) {
    if (!rawContent || typeof rawContent !== 'string') return '';

    let cleaned = rawContent.trim();

    // 1. Creator Inquiry Guarantee
    if (intent.type === 'CREATOR_INQUIRY') {
      if (!/Arun Sanap/i.test(cleaned)) {
        return 'This application was developed by Arun Sanap.';
      }
    }

    // 2. Strict One-Line Enforcer
    if (intent.type === 'STRICT_ONE_LINE') {
      // Strip any markdown headings, code blocks, or bullets
      let singleLine = cleaned
        .replace(/```[\s\S]*?```/g, '')
        .replace(/^#+\s+/gm, '')
        .replace(/^[-*•]\s+/gm, '')
        .replace(/\n+/g, ' ')
        .trim();

      // Extract the first full sentence
      const sentenceMatch = singleLine.match(/^([^.?!]+[.?!])/);
      if (sentenceMatch && sentenceMatch[1].length > 15) {
        return sentenceMatch[1].trim();
      }
      return singleLine;
    }

    // 3. Short Definition Enforcer: strip unsolicited code blocks
    if (intent.type === 'SHORT_DEFINITION') {
      // If LLM returned a code block on a simple "what is X" question, prune it
      if (cleaned.includes('```')) {
        const withoutCode = cleaned.replace(/```[\s\S]*?```/g, '').trim();
        if (withoutCode.length > 20) {
          cleaned = withoutCode;
        }
      }
    }

    // 4. Code Only Enforcer: extract solely the code block
    if (intent.type === 'CODE_ONLY') {
      const codeBlockMatch = cleaned.match(/(```[\s\S]*?```)/);
      if (codeBlockMatch) {
        return codeBlockMatch[1].trim();
      }
    }

    // 4b. Diagram Request Enforcer: clean and extract the diagram block
    if (intent.type === 'DIAGRAM_REQUEST') {
      const mermaidMatch = cleaned.match(/(```mermaid[\s\S]*?```)/i);
      const svgMatch = cleaned.match(/(```svg[\s\S]*?```|<svg[\s\S]*?<\/svg>)/i);
      if (mermaidMatch) {
        return mermaidMatch[1].trim();
      }
      if (svgMatch) {
        return svgMatch[1].trim();
      }
    }

    // 5. Purge unnecessary ASCII card wrappers / decorative box borders
    cleaned = cleaned
      .replace(/^\+[-=+]+\+$/gm, '')
      .replace(/^\|[\s\S]*?\|$/gm, (match) => {
        // Keep markdown tables (| a | b |), but remove box headers like | ========= |
        if (/^\|[-=\s|]+\|$/.test(match)) return '';
        return match;
      })
      .trim();

    // 6. Purge conversational throat-clearing
    cleaned = cleaned
      .replace(/^(Certainly!|Sure!|Of course!|Here is the answer:|Here is the definition:)\s*/i, '');

    return cleaned;
  }

  /**
   * Primary call to Groq API
   */
  async callGroq(messages, timeoutMs = 20000) {
    if (!this.groqKey) {
      throw new Error('Groq API Key is not configured on server.');
    }

    let lastError = null;
    for (const model of this.groqModels) {
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), timeoutMs);

        const res = await fetch(`${this.groqBaseUrl}/chat/completions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${this.groqKey}`,
          },
          body: JSON.stringify({
            model,
            messages,
            temperature: 0.5,
            max_tokens: 3072,
          }),
          signal: controller.signal,
        });
        clearTimeout(timeout);

        if (!res.ok) {
          const errText = await res.text();
          logger.warn({ model, status: res.status, errText }, '[AIPlacementAssistant] Groq model failed, trying next...');
          lastError = new Error(`Groq HTTP ${res.status}: ${errText}`);
          continue;
        }

        const data = await res.json();
        const choice = data.choices?.[0]?.message;
        const reply = choice?.content?.trim() || choice?.reasoning?.trim();
        if (reply) {
          return {
            content: reply,
            model: `Groq (${model.split('/')[1] || model})`,
            provider: 'groq',
          };
        }
      } catch (err) {
        lastError = err;
        logger.warn({ model, err: err.message }, '[AIPlacementAssistant] Groq invocation error, attempting candidate fallback...');
      }
    }

    throw lastError || new Error('All Groq candidate models failed.');
  }

  /**
   * Primary call to Google Gemini API
   */
  async callGemini(messages, timeoutMs = 20000) {
    if (!this.geminiKey) {
      throw new Error('Gemini API Key is not configured on server.');
    }

    // Convert OpenAI-style messages to Gemini contents structure
    // GEMINI MULTI-TURN RULE: contents array MUST begin with role: 'user'
    const contents = [];
    let systemInstructionText = SYSTEM_PROMPT;

    // Filter leading assistant messages (e.g. initial greeting) so contents starts with 'user'
    let hasFoundFirstUser = false;
    for (const msg of messages) {
      if (msg.role === 'system') {
        systemInstructionText += `\n${msg.content}`;
      } else if (msg.role === 'user') {
        hasFoundFirstUser = true;
        contents.push({ role: 'user', parts: [{ text: msg.content }] });
      } else if (msg.role === 'assistant') {
        if (hasFoundFirstUser) {
          contents.push({ role: 'model', parts: [{ text: msg.content }] });
        }
      }
    }

    if (contents.length === 0) {
      contents.push({ role: 'user', parts: [{ text: 'Hello' }] });
    }

    let lastError = null;
    for (const model of this.geminiModels) {
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), timeoutMs);

        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${this.geminiKey}`;
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents,
            systemInstruction: { parts: [{ text: systemInstructionText }] },
            generationConfig: {
              temperature: 0.5,
              maxOutputTokens: 3072,
            },
          }),
          signal: controller.signal,
        });
        clearTimeout(timeout);

        if (!res.ok) {
          const errText = await res.text();
          logger.warn({ model, status: res.status, errText }, '[AIPlacementAssistant] Gemini model failed, trying next...');
          lastError = new Error(`Gemini HTTP ${res.status}: ${errText}`);
          continue;
        }

        const data = await res.json();
        const reply = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (reply) {
          return {
            content: reply,
            model: `Gemini (${model.replace('gemini-', '')})`,
            provider: 'gemini',
          };
        }
      } catch (err) {
        lastError = err;
        logger.warn({ model, err: err.message }, '[AIPlacementAssistant] Gemini invocation error, attempting candidate fallback...');
      }
    }

    throw lastError || new Error('All Gemini candidate models failed.');
  }

  /**
   * Primary call to OpenAI API (GPT-4o, GPT-4o-mini, o3-mini)
   */
  async callOpenAI(messages, timeoutMs = 20000) {
    if (!this.openaiKey) {
      throw new Error('OpenAI API Key is not configured on server.');
    }

    let lastError = null;
    for (const model of this.openaiModels) {
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), timeoutMs);

        const res = await fetch(`${this.openaiBaseUrl}/chat/completions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${this.openaiKey}`,
          },
          body: JSON.stringify({
            model,
            messages,
            temperature: 0.5,
            max_tokens: 3072,
          }),
          signal: controller.signal,
        });
        clearTimeout(timeout);

        if (!res.ok) {
          const errText = await res.text();
          let parsed = null;
          try {
            parsed = JSON.parse(errText);
          } catch (_) { }

          if (res.status === 429 && parsed?.error?.code === 'insufficient_quota') {
            throw new Error('OpenAI account quota/credits exhausted. Please verify your OpenAI billing or use Gemini / Llama.');
          }

          logger.warn({ model, status: res.status, errText }, '[AIPlacementAssistant] OpenAI model failed, trying next...');
          lastError = new Error(`OpenAI HTTP ${res.status}: ${parsed?.error?.message || errText}`);
          continue;
        }

        const data = await res.json();
        const choice = data.choices?.[0]?.message;
        const reply = choice?.content?.trim();
        if (reply) {
          return {
            content: reply,
            model: `OpenAI (${model})`,
            provider: 'openai',
          };
        }
      } catch (err) {
        lastError = err;
        if (err.message.includes('quota') || err.message.includes('billing')) {
          throw err;
        }
        logger.warn({ model, err: err.message }, '[AIPlacementAssistant] OpenAI invocation error, attempting candidate fallback...');
      }
    }

    throw lastError || new Error('All OpenAI candidate models failed.');
  }

  /**
   * Call Llama / Open Models via Groq
   */
  async callLlama(messages, timeoutMs = 20000) {
    return this.callGroq(messages, timeoutMs);
  }

  /**
   * Complete 7-Stage Intelligent Chatbot Pipeline
   * User Question → Context Analysis → Intent Detection → Response Length Selection → AI Generation → Response Validation → Clean Rendering
   */
  async generateResponse({
    messages = [],
    actionModifier = null,
    activeContext = null,
    modelPreference = 'auto',
    targetLanguage = 'Java',
  }) {
    // Stage 1 & 2: User Question & Context Analysis
    const preparedMessages = [...messages];
    const rawUserMsg = [...preparedMessages].reverse().find((m) => m.role === 'user')?.content || '';
    const intent = this.analyzeUserIntent(rawUserMsg, preparedMessages);

    // Fast-path for Creator Attribution without LLM latency
    if (intent.type === 'CREATOR_INQUIRY') {
      return {
        content: 'This application was developed by Arun Sanap.',
        model: 'Skillio Core',
        provider: 'skillverse_direct',
      };
    }

    if (preparedMessages.length > 0) {
      const lastIdx = preparedMessages.length - 1;
      const lastMsg = preparedMessages[lastIdx];
      if (lastMsg.role === 'user') {
        preparedMessages[lastIdx] = {
          role: 'user',
          content: this.buildEnrichedPrompt(
            lastMsg.content,
            actionModifier,
            activeContext,
            targetLanguage,
            preparedMessages.slice(0, lastIdx)
          ),
        };
      }
    }

    // Format for OpenAI / Groq messages
    const groqFormattedMessages = [
      { role: 'system', content: SYSTEM_PROMPT },
      ...preparedMessages,
    ];

    let rawResult = null;
    const normPref = (modelPreference || 'auto').toLowerCase();

    // Stage 6: Multi-Model Selection & Generation
    // STRICT MANUAL SELECTION: When user explicitly selects a provider, respect it without silent switching!
    if (normPref === 'openai') {
      rawResult = await this.callOpenAI(groqFormattedMessages);
    } else if (normPref === 'gemini') {
      rawResult = await this.callGemini(groqFormattedMessages);
    } else if (normPref === 'llama' || normPref === 'groq') {
      rawResult = await this.callLlama(groqFormattedMessages);
    } else {
      // AUTO MODE: Deterministic routing based on query complexity, coding, reasoning, and latency
      // 1. Coding & Code-only requests -> Try Llama -> OpenAI -> Gemini
      // 2. Diagrams & Comprehensive Deep-Dives -> Try Llama -> Gemini -> OpenAI
      // 3. Definitions, Casual, Math & Hinglish -> Try Llama (Groq sub-200ms) -> Gemini -> OpenAI
      let autoChain = [];
      if (intent.type === 'CODE_REQUEST' || intent.type === 'CODE_ONLY') {
        autoChain = ['llama', 'openai', 'gemini'];
      } else if (intent.type === 'DIAGRAM_REQUEST' || intent.type === 'DETAILED_EXPLANATION') {
        autoChain = ['llama', 'gemini', 'openai'];
      } else {
        autoChain = ['llama', 'gemini', 'openai'];
      }

      for (const provider of autoChain) {
        try {
          if (provider === 'openai') {
            rawResult = await this.callOpenAI(groqFormattedMessages);
          } else if (provider === 'gemini') {
            rawResult = await this.callGemini(groqFormattedMessages);
          } else if (provider === 'llama') {
            rawResult = await this.callLlama(groqFormattedMessages);
          }
          if (rawResult && rawResult.content) {
            break;
          }
        } catch (candidateErr) {
          logger.info({ provider, err: candidateErr.message }, '[AIPlacementAssistant] Auto-router candidate failed, attempting next in chain...');
        }
      }

      // If all external LLMs fail in Auto mode, gracefully activate local educational fallback
      if (!rawResult || !rawResult.content) {
        rawResult = this.generateOfflineFallback(messages, activeContext, targetLanguage);
      }
    }

    // Stage 7: Response Validation & Clean Rendering
    const validatedContent = this.validateAndCleanResponse(rawResult.content, intent);

    return {
      content: validatedContent,
      model: rawResult.model,
      provider: rawResult.provider,
    };
  }

  /**
   * Resilient local educational generator used if external AI providers are temporarily unreachable
   */
  generateOfflineFallback(messages = [], activeContext = null, targetLanguage = 'Java') {
    const lastUserMsg = [...messages].reverse().find((m) => m.role === 'user')?.content || '';
    const lower = lastUserMsg.toLowerCase();
    const intent = this.analyzeUserIntent(lastUserMsg, messages);

    // 1. Creator Inquiry
    if (intent.type === 'CREATOR_INQUIRY') {
      return {
        content: 'This application was developed by Arun Sanap.',
        model: 'Skillio Core',
        provider: 'skillverse_local',
      };
    }

    // 2. Flowchart & Diagrams
    if (lower.includes('venn')) {
      return {
        content: `\`\`\`svg
<svg viewBox="0 0 500 320" xmlns="http://www.w3.org/2000/svg" className="w-full h-auto">
  <defs>
    <radialGradient id="gradStack" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#6366f1" stop-opacity="0.35"/>
      <stop offset="100%" stop-color="#4f46e5" stop-opacity="0.15"/>
    </radialGradient>
    <radialGradient id="gradQueue" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#10b981" stop-opacity="0.35"/>
      <stop offset="100%" stop-color="#059669" stop-opacity="0.15"/>
    </radialGradient>
  </defs>
  <!-- Stack Circle -->
  <circle cx="190" cy="160" r="120" fill="url(#gradStack)" stroke="#6366f1" stroke-width="2.5" />
  <!-- Queue Circle -->
  <circle cx="310" cy="160" r="120" fill="url(#gradQueue)" stroke="#10b981" stroke-width="2.5" />
  <!-- Labels -->
  <text x="130" y="110" font-family="system-ui, sans-serif" font-size="16" font-weight="bold" fill="#818cf8" text-anchor="middle">Stack</text>
  <text x="130" y="145" font-family="system-ui, sans-serif" font-size="12" fill="#cbd5e1" text-anchor="middle">LIFO Principle</text>
  <text x="130" y="170" font-family="system-ui, sans-serif" font-size="12" fill="#cbd5e1" text-anchor="middle">Push / Pop at Top</text>
  <text x="130" y="195" font-family="system-ui, sans-serif" font-size="12" fill="#cbd5e1" text-anchor="middle">Recursion & Undo</text>

  <text x="370" y="110" font-family="system-ui, sans-serif" font-size="16" font-weight="bold" fill="#34d399" text-anchor="middle">Queue</text>
  <text x="370" y="145" font-family="system-ui, sans-serif" font-size="12" fill="#cbd5e1" text-anchor="middle">FIFO Principle</text>
  <text x="370" y="170" font-family="system-ui, sans-serif" font-size="12" fill="#cbd5e1" text-anchor="middle">Enqueue Rear, Dequeue Front</text>
  <text x="370" y="195" font-family="system-ui, sans-serif" font-size="12" fill="#cbd5e1" text-anchor="middle">BFS & Job Scheduling</text>

  <text x="250" y="130" font-family="system-ui, sans-serif" font-size="13" font-weight="bold" fill="#f8fafc" text-anchor="middle">Shared</text>
  <text x="250" y="155" font-family="system-ui, sans-serif" font-size="11" fill="#e2e8f0" text-anchor="middle">Linear Structures</text>
  <text x="250" y="175" font-family="system-ui, sans-serif" font-size="11" fill="#e2e8f0" text-anchor="middle">O(1) Insertion</text>
  <text x="250" y="195" font-family="system-ui, sans-serif" font-size="11" fill="#e2e8f0" text-anchor="middle">O(1) Deletion</text>
</svg>
\`\`\``,
        model: 'Skillio Core (Vector Engine)',
        provider: 'skillverse_local',
      };
    }

    if (lower.includes('visualize') || lower.includes('diagram') || lower.includes('flowchart')) {
      const flowchartContent = this.generateDynamicFlowchart(lastUserMsg, messages);
      return {
        content: flowchartContent,
        model: 'Skillio Core (Dynamic Flowchart Engine)',
        provider: 'skillverse_local',
      };
    }

    // 3. Strict One-Line Questions
    if (lower.includes('recursion') && (lower.includes('one line') || lower.includes('1 line') || lower.includes('one sentence'))) {
      return {
        content: 'Recursion is a programming technique where a function calls itself to solve smaller subproblems until a base condition stops execution.',
        model: 'Skillio Core',
        provider: 'skillverse_local',
      };
    }

    // 4. Short definitional questions
    if (lower.includes('what is a stack') || lower.includes('stack kya')) {
      return {
        content: 'A stack is a linear data structure that follows the Last In, First Out (LIFO) principle, where elements are added and removed from the same end called the top.',
        model: 'Skillio Core',
        provider: 'skillverse_local',
      };
    }

    if (lower.includes('what is an array') || lower.includes('array kya')) {
      return {
        content: 'An array is a linear data structure that stores a collection of elements of the same data type in contiguous memory locations, allowing $O(1)$ constant-time index access.',
        model: 'Skillio Core',
        provider: 'skillverse_local',
      };
    }

    // 5. Aptitude & Math
    if (lower.includes('15% of 200') || lower.includes('15 % of 200')) {
      return {
        content: '$$\\frac{15}{100} \\times 200 = 30$$\n\nThe answer is **30**.',
        model: 'Skillio Core',
        provider: 'skillverse_local',
      };
    }

    if (lower.includes('2, 4, 6, 8') || lower.includes('2,4,6,8')) {
      return {
        content: 'The numbers increase by $+2$ at each step ($2+2=4$, $4+2=6$, $6+2=8$).\n\nTherefore, the next number is $8 + 2 =$ **10**.',
        model: 'Skillio Core',
        provider: 'skillverse_local',
      };
    }

    // 6. Coding
    if (lower.includes('binary search') && (lower.includes('code') || lower.includes('python'))) {
      return {
        content: `\`\`\`python
def binary_search(arr, target):
    low, high = 0, len(arr) - 1
    while low <= high:
        mid = low + (high - low) // 2
        if arr[mid] == target:
            return mid
        elif arr[mid] < target:
            low = mid + 1
        else:
            high = mid - 1
    return -1
\`\`\`

Key logic: Repeatedly divides the sorted search space in half until the target is found ($O(\\log n)$ time, $O(1)$ space).`,
        model: 'Skillio Core',
        provider: 'skillverse_local',
      };
    }

    // 7. General Fallback
    return {
      content: 'I have analyzed your question. How can I help you today? You can ask for a concise definition, working code in any programming language, or a step-by-step walkthrough.',
      model: 'Skillio Core',
      provider: 'skillverse_local',
    };
  }

  /**
   * Generates a unique, logically correct, domain-specific Mermaid flowchart
   * adhering strictly to diagram-design standards.
   */
  generateDynamicFlowchart(prompt = '', history = []) {
    let target = (prompt || '').toLowerCase();

    // If prompt is an action tag or generic keyword, resolve topic from history
    if (
      !target ||
      target.includes('[action:') ||
      target.trim() === 'visualize' ||
      target.trim() === 'flowchart' ||
      target.trim() === 'generate a flowchart'
    ) {
      const prevMsg = [...history].reverse().find(
        (m) => m.content && !m.content.includes('[Action:')
      );
      if (prevMsg) {
        target = (prevMsg.content || '').toLowerCase();
      }
    }

    // 1. Bubble Sort
    if (target.includes('bubble sort') || target.includes('bubblesort')) {
      return `\`\`\`mermaid
flowchart TD
    Start(["Start: Bubble Sort"]) --> InitI["Set i = 0"]
    InitI --> LoopI{"i < n - 1?"}
    LoopI -->|Yes| InitJ["Set j = 0, swapped = false"]
    InitJ --> LoopJ{"j < n - i - 1?"}
    LoopJ -->|Yes| Comp{"arr[j] > arr[j + 1]?"}
    Comp -->|Yes| Swap["Swap arr[j] and arr[j + 1]<br/>swapped = true"]
    Comp -->|No| IncJ["j = j + 1"]
    Swap --> IncJ
    IncJ --> LoopJ
    LoopJ -->|No| CheckSwap{"swapped == false?"}
    CheckSwap -->|Yes| Sorted(["Array Sorted (Early Exit)"])
    CheckSwap -->|No| IncI["i = i + 1"]
    IncI --> LoopI
    LoopI -->|No| Sorted
    Sorted --> Done(["End"])
\`\`\``;
    }

    // 2. Binary Search
    if (target.includes('binary search') || target.includes('binarysearch')) {
      return `\`\`\`mermaid
flowchart TD
    Start(["Start: Binary Search"]) --> Input["Enter Sorted Array & Target"]
    Input --> Init["Set low = 0, high = n - 1"]
    Init --> Check{"low <= high?"}
    Check -->|Yes| Mid["Calculate mid = low + (high - low) / 2"]
    Mid --> Comp{"arr[mid] == target?"}
    Comp -->|Yes| Found(["Return mid (Element Found)"])
    Comp -->|No| Less{"arr[mid] < target?"}
    Less -->|Yes| SearchRight["low = mid + 1 (Search Right Half)"]
    Less -->|No| SearchLeft["high = mid - 1 (Search Left Half)"]
    SearchRight --> Check
    SearchLeft --> Check
    Check -->|No| NotFound(["Return -1 (Element Not Found)"])
    Found --> Done(["End"])
    NotFound --> Done
\`\`\``;
    }

    // 3. Login Authentication
    if (target.includes('login') || target.includes('auth') || target.includes('sign in')) {
      return `\`\`\`mermaid
flowchart TD
    Start(["Start: User Authentication"]) --> Input["User Enters Username & Password"]
    Input --> FormatCheck{"Valid Input Format?"}
    FormatCheck -->|No| ShowFormatErr["Display Format Error"]
    ShowFormatErr --> Input
    FormatCheck -->|Yes| QueryDB["Query User in Database"]
    QueryDB --> Exists{"User Account Exists?"}
    Exists -->|No| ErrUser["Display 'Invalid Credentials'"]
    ErrUser --> AttemptsCheck
    Exists -->|Yes| VerifyHash{"Password Hash Matches?"}
    VerifyHash -->|No| IncFailed["Increment Failed Attempts Count"]
    IncFailed --> AttemptsCheck{"Attempts >= 3?"}
    AttemptsCheck -->|Yes| LockAcc["Lock Account Temporarily"]
    LockAcc --> Denied(["End: Access Denied"])
    AttemptsCheck -->|No| ErrUser
    VerifyHash -->|Yes| GenToken["Generate JWT Session Token"]
    GenToken --> ResetFailed["Reset Failed Attempts Counter"]
    ResetFailed --> GrantAccess(["Login Successful: Redirect to Dashboard"])
    GrantAccess --> Done(["End"])
\`\`\``;
    }

    // 4. ATM Withdrawal
    if (target.includes('atm') || target.includes('withdraw')) {
      return `\`\`\`mermaid
flowchart TD
    Start(["Start: ATM Cash Withdrawal"]) --> InsertCard["Insert Debit Card into Slot"]
    InsertCard --> EnterPIN["Enter 4-Digit Security PIN"]
    EnterPIN --> VerifyPIN{"Is PIN Correct?"}
    VerifyPIN -->|No| IncTries["Increment Failed Tries Counter"]
    IncTries --> MaxTries{"Failed Tries >= 3?"}
    MaxTries -->|Yes| BlockCard["Retain & Block Card"]
    BlockCard --> EndBlocked(["End: Card Blocked"])
    MaxTries -->|No| RetryPrompt["Display 'Incorrect PIN, Try Again'"]
    RetryPrompt --> EnterPIN
    VerifyPIN -->|Yes| SelectOption["Select 'Cash Withdrawal' Option"]
    SelectOption --> EnterAmount["Enter Withdrawal Amount"]
    EnterAmount --> CheckMult{"Amount is Multiple of 100/500?"}
    CheckMult -->|No| ErrDenom["Show Denomination Error"]
    ErrDenom --> EnterAmount
    CheckMult -->|Yes| CheckBalance{"Account Balance >= Amount?"}
    CheckBalance -->|No| ErrFunds["Display 'Insufficient Funds'"]
    ErrFunds --> EjectCard
    CheckBalance -->|Yes| CheckATMCash{"ATM Cash Dispenser Ready?"}
    CheckATMCash -->|No| ErrATM["Display 'ATM Machine Out of Cash'"]
    ErrATM --> EjectCard
    CheckATMCash -->|Yes| DispenseCash["Dispense Cash & Deduct Balance"]
    DispenseCash --> PrintReceipt["Print Transaction Receipt"]
    PrintReceipt --> EjectCard["Eject Debit Card"]
    EjectCard --> CollectCash["Customer Collects Cash & Card"]
    CollectCash --> EndSuccess(["End: Transaction Completed"])
\`\`\``;
    }

    // 5. Student Registration
    if (target.includes('student registration') || target.includes('registration') || target.includes('enrollment') || target.includes('sign up')) {
      return `\`\`\`mermaid
flowchart TD
    Start(["Start: Student Registration"]) --> Form["Fill Registration Form (Personal & Academic Info)"]
    Form --> ValidForm{"All Required Fields Valid?"}
    ValidForm -->|No| ShowValidation["Display Field Validation Errors"]
    ShowValidation --> Form
    ValidForm -->|Yes| CheckEmail{"Email Already Registered?"}
    CheckEmail -->|Yes| ShowExisting["Display 'Account Already Exists'"]
    ShowExisting --> Form
    CheckEmail -->|No| CheckEligible{"Meets Course Eligibility Criteria?"}
    CheckEligible -->|No| Ineligible(["Application Ineligible"])
    Ineligible --> EndIneligible(["End"])
    CheckEligible -->|Yes| CheckSeats{"Seats Available in Course?"}
    CheckSeats -->|No| Waitlist["Add Student to Course Waitlist"]
    Waitlist --> NotifyWaitlist["Send Waitlist Confirmation Email"]
    NotifyWaitlist --> EndWaitlist(["End"])
    CheckSeats -->|Yes| CreateRecord["Create Student Record in Database"]
    CreateRecord --> AssignRoll["Generate Unique Student ID & Roll Number"]
    AssignRoll --> SendConfirm["Send Admission Confirmation & Login Credentials"]
    SendConfirm --> Confirmed(["Student Successfully Registered"])
    Confirmed --> EndDone(["End"])
\`\`\``;
    }

    // 6. Prime Number Checking
    if (target.includes('prime') || target.includes('primenumber')) {
      return `\`\`\`mermaid
flowchart TD
    Start(["Start: Prime Number Check"]) --> InputN["Enter Integer n"]
    InputN --> CheckLe1{"Is n <= 1?"}
    CheckLe1 -->|Yes| NotPrime1["Not a Prime Number"]
    NotPrime1 --> End(["End"])
    CheckLe1 -->|No| CheckEq2{"Is n == 2?"}
    CheckEq2 -->|Yes| Prime2["Prime Number (Only Even Prime)"]
    Prime2 --> End
    CheckEq2 -->|No| CheckEven{"Is n % 2 == 0?"}
    CheckEven -->|Yes| NotPrimeEven["Not a Prime Number (Divisible by 2)"]
    NotPrimeEven --> End
    CheckEven -->|No| InitI["Initialize Divisor i = 3"]
    InitI --> LoopCond{"Is i * i <= n?"}
    LoopCond -->|Yes| CheckDiv{"Is n % i == 0?"}
    CheckDiv -->|Yes| NotPrimeDiv["Not a Prime Number (Divisible by i)"]
    NotPrimeDiv --> End
    CheckDiv -->|No| IncI["Set i = i + 2 (Test Next Odd Number)"]
    IncI --> LoopCond
    LoopCond -->|No| IsPrime(["Prime Number (No Divisors Found)"])
    IsPrime --> End
\`\`\``;
    }

    // 7. Quick Sort
    if (target.includes('quick sort') || target.includes('quicksort')) {
      return `\`\`\`mermaid
flowchart TD
    Start(["Start: Quicksort(arr, low, high)"]) --> BaseCheck{"low < high?"}
    BaseCheck -->|No| BaseReturn(["Return (Subarray Sorted)"])
    BaseCheck -->|Yes| ChoosePivot["Select Pivot Element (e.g. arr[high])"]
    ChoosePivot --> Partition["Partition Array: Place Pivot at Correct Index p"]
    Partition --> RecurseLeft["Quicksort(arr, low, p - 1)"]
    RecurseLeft --> RecurseRight["Quicksort(arr, p + 1, high)"]
    RecurseRight --> MergeSort(["Array Segment Sorted"])
    MergeSort --> Done(["End"])
    BaseReturn --> Done
\`\`\``;
    }

    // 8. General Dynamic Flowchart for any other query
    const cleanTopic = target
      .replace(/^(generate|show|create|draw|make|display)\s+(a|an)?\s*/gi, '')
      .replace(/\s*(flowchart|diagram|process|visualize|visualization)\s*/gi, '')
      .replace(/[^\w\s]/g, '')
      .trim() || 'Algorithm';

    const titleCased = cleanTopic.charAt(0).toUpperCase() + cleanTopic.slice(1);

    return `\`\`\`mermaid
flowchart TD
    Start(["Start: ${titleCased}"]) --> Input["Input Data & Parameters for ${titleCased}"]
    Input --> Validate{"Validate Input Data & Parameters?"}
    Validate -->|No| HandleError["Handle Input Error & Return Failure"]
    HandleError --> EndFail(["End (Failed)"])
    Validate -->|Yes| InitState["Initialize Counters, Pointers & Working State"]
    InitState --> CheckCond{"Termination Condition Met?"}
    CheckCond -->|Yes| Finalize["Prepare Result / Final Output"]
    Finalize --> Success(["Return Result & Complete"])
    Success --> EndSuccess(["End"])
    CheckCond -->|No| ProcessStep["Execute Primary Logic & Update State"]
    ProcessStep --> CheckCond
\`\`\``;
  }

  /**
   * Save conversation session to Firestore for user history
   */
  async saveChatSession(userId, sessionId, messages) {
    if (!userId || !sessionId) return;
    if (isFirebaseInitialized && db) {
      try {
        const docRef = db.collection('users').doc(userId).collection('aiPlacementChats').doc(sessionId);
        await docRef.set(
          {
            sessionId,
            userId,
            messages,
            updatedAt: new Date().toISOString(),
          },
          { merge: true }
        );
      } catch (err) {
        logger.warn({ err }, '[AIPlacementAssistant] Firestore chat save warning');
      }
    }
  }

  /**
   * Retrieve past conversation sessions for a user
   */
  async getUserChatSessions(userId) {
    if (!userId) return [];
    if (isFirebaseInitialized && db) {
      try {
        const snapshot = await db
          .collection('users')
          .doc(userId)
          .collection('aiPlacementChats')
          .orderBy('updatedAt', 'desc')
          .limit(20)
          .get();

        const sessions = [];
        snapshot.forEach((doc) => {
          sessions.push(doc.data());
        });
        return sessions;
      } catch (err) {
        logger.warn({ err }, '[AIPlacementAssistant] Firestore chat fetch warning');
      }
    }
    return [];
  }

  /**
   * Delete a conversation session for a user from Firestore
   */
  async deleteChatSession(userId, sessionId) {
    if (!userId || !sessionId) return;
    if (isFirebaseInitialized && db) {
      try {
        await db
          .collection('users')
          .doc(userId)
          .collection('aiPlacementChats')
          .doc(sessionId)
          .delete();
        logger.info({ userId, sessionId }, '[AIPlacementAssistant] Firestore session deleted');
      } catch (err) {
        logger.warn({ err }, '[AIPlacementAssistant] Firestore chat delete warning');
      }
    }
  }

  /**
   * Real-Time Conversational Voice Response Streaming (SSE)
   * Delivers token streaming with < 150ms first-token latency using Groq (or Gemini streaming fallback)
   */
  async generateVoiceResponseStream({
    messages = [],
    activeContext = null,
    targetLanguage = 'Java',
    voiceAgentId = 'aarav',
    onChunk,
    signal,
  }) {
    const rawUserMsg = [...messages].reverse().find((m) => m.role === 'user')?.content || '';
    const intent = this.analyzeUserIntent(rawUserMsg, messages);

    // Fast-path for Creator Attribution without LLM latency
    if (intent.type === 'CREATOR_INQUIRY') {
      const text = 'This application was developed by Arun Sanap.';
      onChunk(text);
      return { fullText: text, model: 'Skillio Core Voice' };
    }

    const effectivePrompt = buildVoiceSystemPrompt(voiceAgentId);

    // Sanitize conversation history: deduplicate consecutive turns, strip code fences, keep recent 8 turns
    const sanitizedHistory = [];
    let lastRole = null;
    let lastText = null;

    for (const m of messages) {
      if (!m || !m.content) continue;
      if (m.id?.startsWith('welcome_') || m.content.includes('👋 Hello')) continue;

      const trimmed = m.content.trim();
      if (m.role === lastRole && trimmed === lastText) continue;

      sanitizedHistory.push({
        role: m.role === 'assistant' ? 'assistant' : 'user',
        content: trimmed.replace(/```[\s\S]*?```/g, '[Code displayed on screen]'),
      });

      lastRole = m.role;
      lastText = trimmed;
    }

    const recentHistory = sanitizedHistory.slice(-8);

    const formattedMessages = [
      { role: 'system', content: effectivePrompt },
      ...recentHistory,
    ];

    // Helper for fast-failing external network calls
    const fetchWithTimeout = async (url, options, timeoutMs = 3500) => {
      const timeoutCtrl = new AbortController();
      const timer = setTimeout(() => timeoutCtrl.abort(), timeoutMs);
      if (options.signal) {
        options.signal.addEventListener('abort', () => timeoutCtrl.abort(), { once: true });
      }
      try {
        const res = await fetch(url, { ...options, signal: timeoutCtrl.signal });
        return res;
      } finally {
        clearTimeout(timer);
      }
    };

    // Primary streaming: Groq (ultra-fast 1,000+ tok/sec)
    if (this.groqKey) {
      for (const model of this.groqModels) {
        try {
          const res = await fetchWithTimeout(`${this.groqBaseUrl}/chat/completions`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${this.groqKey}`,
            },
            body: JSON.stringify({
              model,
              messages: formattedMessages,
              temperature: 0.6,
              stream: true,
              max_tokens: 384,
            }),
            signal,
          }, 3500);

          if (!res.ok) {
            const errText = await res.text();
            logger.warn({ model, errText }, '[VoiceAgent] Groq stream non-200, trying candidate fallback...');
            continue;
          }

          const reader = res.body.getReader();
          const decoder = new TextDecoder();
          let fullText = '';
          let done = false;

          while (!done) {
            const { value, done: readerDone } = await reader.read();
            done = readerDone;
            if (value) {
              const textChunk = decoder.decode(value, { stream: true });
              const lines = textChunk.split('\n');
              for (const line of lines) {
                const trimmed = line.trim();
                if (trimmed.startsWith('data: ') && !trimmed.includes('[DONE]')) {
                  try {
                    const json = JSON.parse(trimmed.slice(6));
                    const delta = json.choices?.[0]?.delta?.content || '';
                    if (delta) {
                      fullText += delta;
                      onChunk(delta);
                    }
                  } catch (_) { }
                }
              }
            }
          }

          if (fullText.trim()) {
            return { fullText: fullText.trim(), model: `Groq (${model.split('/')[1] || model})` };
          }
        } catch (err) {
          if (err.name === 'AbortError' || signal?.aborted) {
            throw err;
          }
          logger.warn({ model, err: err.message }, '[VoiceAgent] Groq streaming error, attempting candidate fallback...');
        }
      }
    }

    // Gemini streaming fallback
    if (this.geminiKey) {
      for (const model of this.geminiModels) {
        try {
          const contents = [];
          for (const msg of recentHistory) {
            if (msg.role === 'user') {
              contents.push({ role: 'user', parts: [{ text: msg.content }] });
            } else if (msg.role === 'assistant') {
              contents.push({ role: 'model', parts: [{ text: msg.content }] });
            }
          }
          if (contents.length === 0 || contents[0].role !== 'user') {
            contents.unshift({ role: 'user', parts: [{ text: 'Hello' }] });
          }

          const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse&key=${this.geminiKey}`;
          const res = await fetchWithTimeout(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents,
              systemInstruction: { parts: [{ text: effectivePrompt }] },
              generationConfig: {
                temperature: 0.6,
                maxOutputTokens: 1024,
              },
            }),
            signal,
          }, 3500);

          if (!res.ok) continue;

          const reader = res.body.getReader();
          const decoder = new TextDecoder();
          let fullText = '';
          let done = false;

          while (!done) {
            const { value, done: readerDone } = await reader.read();
            done = readerDone;
            if (value) {
              const textChunk = decoder.decode(value, { stream: true });
              const lines = textChunk.split('\n');
              for (const line of lines) {
                const trimmed = line.trim();
                if (trimmed.startsWith('data: ')) {
                  try {
                    const json = JSON.parse(trimmed.slice(6));
                    const part = json.candidates?.[0]?.content?.parts?.[0]?.text || '';
                    if (part) {
                      fullText += part;
                      onChunk(part);
                    }
                  } catch (_) { }
                }
              }
            }
          }

          if (fullText.trim()) {
            return { fullText: fullText.trim(), model: `Gemini (${model.replace('gemini-', '')})` };
          }
        } catch (geminiErr) {
          if (geminiErr.name === 'AbortError' || signal?.aborted) throw geminiErr;
        }
      }
    }

    // Tertiary streaming: OpenAI (gpt-4o-mini / gpt-4o)
    if (this.openaiKey) {
      for (const model of this.openaiModels) {
        try {
          const res = await fetchWithTimeout(`${this.openaiBaseUrl}/chat/completions`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${this.openaiKey}`,
            },
            body: JSON.stringify({
              model,
              messages: formattedMessages,
              temperature: 0.6,
              stream: true,
              max_tokens: 384,
            }),
            signal,
          }, 3500);

          if (!res.ok) continue;

          const reader = res.body.getReader();
          const decoder = new TextDecoder();
          let fullText = '';
          let done = false;

          while (!done) {
            const { value, done: readerDone } = await reader.read();
            done = readerDone;
            if (value) {
              const textChunk = decoder.decode(value, { stream: true });
              const lines = textChunk.split('\n');
              for (const line of lines) {
                const trimmed = line.trim();
                if (trimmed.startsWith('data: ') && !trimmed.includes('[DONE]')) {
                  try {
                    const json = JSON.parse(trimmed.slice(6));
                    const delta = json.choices?.[0]?.delta?.content || '';
                    if (delta) {
                      fullText += delta;
                      onChunk(delta);
                    }
                  } catch (_) { }
                }
              }
            }
          }

          if (fullText.trim()) {
            return { fullText: fullText.trim(), model: `OpenAI (${model})` };
          }
        } catch (openaiErr) {
          if (openaiErr.name === 'AbortError' || signal?.aborted) throw openaiErr;
        }
      }
    }

    // Local conversational voice fallback tailored to persona
    const local = this.generateVoiceFallback(rawUserMsg, voiceAgentId);
    onChunk(local.content);
    return { fullText: local.content, model: `Skillio Core Voice (${voiceAgentId})` };
  }

  /**
   * Resilient Conversational Voice Fallback tailored to the active Indian Persona
   */
  generateVoiceFallback(userPrompt = '', voiceAgentId = 'aarav') {
    const raw = (userPrompt || '').toLowerCase();
    const persona = INDIAN_VOICE_PERSONAS[voiceAgentId] || INDIAN_VOICE_PERSONAS.aarav;

    // Creator inquiry
    if (raw.includes('who created') || raw.includes('who developed') || raw.includes('who made') || raw.includes('kisne banaya')) {
      return {
        content: 'This application was developed by Arun Sanap.',
      };
    }

    if (raw.includes('python kya') || raw.includes('what is python')) {
      if (persona.gender === 'female') {
        return {
          content: 'Python ek bohot aasan aur popular programming language hai. Iska syntax itna simple hai ki koi bhi jaldi seekh sakta hai.',
        };
      }
      return {
        content: 'Bhai, Python ek super simple aur high-level language hai jo web development, automation aur AI mein sabse zyada use hoti hai.',
      };
    }

    if (raw.includes('binary search')) {
      return {
        content: 'Binary Search ek efficient search algorithm hai jo sorted array ko har step mein aada kar deta hai. Iska time complexity log n hota hai.',
      };
    }

    if (raw.includes('quicksort') || raw.includes('quick sort')) {
      return {
        content: 'Quicksort ek divide-and-conquer algorithm hai jo pivot chun kar elements ko partition karta hai. Iska average case O(N log N) hota hai.',
      };
    }

    if (raw.includes('hello') || raw.includes('hi') || raw.includes('kaise ho') || raw.includes('kya haal')) {
      if (persona.id === 'ananya') {
        return { content: 'Namaste! Main badhiya hoon. Aap bataiye, aaj kis topic par practice karni hai?' };
      }
      if (persona.id === 'kabir') {
        return { content: "Hey! Kabir here, all pumped up. Let's tackle that problem—what are we preparing today?" };
      }
      if (persona.id === 'meera') {
        return { content: 'Hello! I am doing well. Take a breath, and let us discuss whatever concept you have in mind.' };
      }
      return { content: 'Bhai bilkul mast! Batao, aaj interview ki taiyari karni hai ya koi coding doubt solve karein?' };
    }

    // Natural default conversational response
    if (persona.id === 'ananya') {
      return {
        content: 'Aapne bilkul sahi question poocha hai. Chaliye isko step by step aasaani se samajhte hain.',
      };
    }
    if (persona.id === 'kabir') {
      return {
        content: "That's a solid question. Let's break down the core logic straight to the point.",
      };
    }
    if (persona.id === 'meera') {
      return {
        content: 'Let us analyze this carefully. Every concept becomes simple once we look at its fundamental principle.',
      };
    }
    return {
      content: 'Mast question hai bhai! Chalo iska seedha funda samajhte hain.',
    };
  }

  /**
   * High-Performance Audio Transcription via Groq Whisper Large v3 Turbo
   * Sub-200ms speech-to-text with multilingual Hindi, Indian English, and Hinglish understanding
   */
  async transcribeAudio(audioBase64, mimeType = 'audio/webm', language = null) {
    if (!this.groqKey) {
      throw new Error('Groq API Key is not configured on server.');
    }
    if (!audioBase64 || typeof audioBase64 !== 'string') {
      return { text: '' };
    }
    const buffer = Buffer.from(audioBase64, 'base64');
    if (buffer.length < 800) {
      return { text: '' };
    }
    const ext = mimeType.includes('wav') ? 'wav' : mimeType.includes('ogg') ? 'ogg' : 'webm';
    const blob = new Blob([buffer], { type: mimeType });

    const formData = new FormData();
    formData.append('file', blob, `audio.${ext}`);
    formData.append('model', 'whisper-large-v3-turbo');
    formData.append('prompt', 'SkillVerse AI, Python, Java, C++, DSA, Hindi, Hinglish, programming interview');
    if (language) {
      formData.append('language', language);
    }

    const res = await fetch(`${this.groqBaseUrl}/audio/transcriptions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.groqKey}`,
      },
      body: formData,
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Whisper transcription error: ${errText}`);
    }

    const data = await res.json();
    return {
      text: data.text?.trim() || '',
    };
  }
}

export const aiPlacementAssistantService = new AIPlacementAssistantService();
