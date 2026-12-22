// Choose a tool only when the request asks for its output.
export function studyIntent(text, selectedTool = 'auto') {
  const q = text.trim().toLowerCase().replace(/[’]/g, "'").replace(/\s+/g, ' ');
  const definition = /^(?:what (?:is|are)|explain|define|why|how (?:do|does|to))\b|\bkya (?:hai|hota)|क्या (?:है|होता)/.test(q);
  const negative = /\b(?:don't|never|not|nahi|nahin|mat|without)\b|मत |नहीं/.test(q);
  const prompt = /\bprompts?\b|प्रॉम्प्ट/.test(q);
  if (prompt && !definition && !/\b(?:no|without) prompts?\b|prompt engineering/.test(q)) return 'prompt';

  const fileRequest = /\b(?:create|generate|export|make|build)\b.*\b(?:pdf|docx|pptx?|xlsx|excel|powerpoint|spreadsheet|slides|presentation|word document)\b/.test(q);
  if (fileRequest && !definition && !negative && selectedTool === 'auto') return 'research';
  if (selectedTool.startsWith('image_') && !negative && !prompt) return selectedTool;
  if (selectedTool === 'auto' && !negative && !prompt && !definition) {
    const command = q.replace(/^(?:(?:please|can you|could you) )+/, '');
    const visual = /\b(?:image|photo|img|picture|illustration|portrait)s?\b|तस्वीर|चित्र|इमेज/.test(command);
    if (visual && !/\b(?:processing|recognition|classification|code|tutorial|generator|generation)\b/.test(command) && (/^(?:find|search for|show)\b/.test(command) || /\b(?:dikhao|dhundo)\b|दिखाओ/.test(command))) return 'image_search';
    const describe = /\b(?:caption|generator|generation|analysis|search|code|recognition|classification|dataset|tutorial|processing|kaise)\b|कैसे/.test(command);
    const create = /^(?:generate|genrate|create|draw|make)(?: me)? (?:an? |one )?(?:(?:ai|realistic|photorealistic|beautiful|digital|cartoon|3d) )*(?:image|photo|picture|illustration|img|portrait)\b/.test(command);
    const localized = /(?:image|photo|img|picture|portrait|illustration) (?:bana(?:o| do)|(?:generate|genrate|create) (?:kar|kr|karo|kro|kijiye))\b|(?:तस्वीर|चित्र|इमेज) (?:बना|जनरेट)/.test(command);
    if (!describe && (create || localized)) return 'image_generation';
  }

  if (/\b(?:quiz(?:zes)?|quize|qize|mcqs?|practice questions|test me)\b|क्विज/.test(q) &&
      !definition && !/\b(?:quiz|mcqs?) (?:mat|nahi|nahin)\b|\b(?:don't|do not|never) (?:make|create|generate) (?:a )?quiz\b/.test(q) && !/\bquiz (?:app|website|platform|game|component)|\b(?:no|without) quiz\b/.test(q)) return 'quiz';
  if (existingDocumentRequest(q) || /\b(?:pdf|pptx?|powerpoint|slides|presentation|excel|spreadsheet)\b.*\b(?:banao|bana do|generate karo|create karo)\b/.test(q)) return 'research';
  if (/\b(?:go to (?:the )?browser|browse the web|research (?:the )?(?:best|top)|(?:best|top|recommend|find|compare)\b.*\b(?:platforms?|websites?|apps?|tools?|courses?|repos?|repositor(?:y|ies)))\b/.test(q)) return 'research';
  if (/\b(?:latest|today|yesterday|recent|aaj|taza|official website|official docs|cite sources|reliable sources|with sources|citations|current (?:president|prime minister|weather|version|rate|salary|exchange|affairs))\b/.test(q)) return 'research';
  // Never trigger research for greetings, casual talk, or false-positive terms
  if (/^(hi|hii+|hello|hey|yo|sup|namaste|hola|good (?:morning|afternoon|evening|night)|how are you|thanks?|thank you|ok|okay|cool|nice|got it|bye|hmm+|yes|no)[!.?,\s]*$/.test(q)) return 'chat';
  if (/\b(?:electric|electrical|alternating|direct|ocean) current\b|\bopen source\b|\bsource code\b/.test(q)) return 'chat';
  if (definition && /\b(?:research methodology|pdf|excel|powerpoint|current|primary sources?)\??$/.test(q)) return 'chat';
  // Only route to Deep Research pipeline when user explicitly asks for web research, current news, URLs, or document exports
  if (/https?:\/\/|\b(?:deep research|do research|research report|search (?:the )?(?:web|online|latest)|web search|fact[- ]?check|look up|latest (?:news|updates?|ai)|today'?s? news|current (?:price|pricing|news|events?))\b|आज|ताज़ा|हाल ही|पीडीएफ|पीपीटी|प्रेजेंटेशन|पावरपॉइंट/.test(q)) return 'research';
  return 'chat';
}

// Only short conversion commands should reuse the existing response.
export function existingDocumentRequest(text) {
  const q = text.toLowerCase().trim().replace(/[.!?]+$/, '');
  const format = /\bpdf\b|\u092a\u0940\u0921\u0940\u090f\u092b/.test(q) ? 'pdf' :
    /\b(?:pptx?|powerpoint|presentation|slides)\b|\u092a\u0940\u092a\u0940\u091f\u0940|\u092a\u094d\u0930\u0947\u091c\u0947\u0902\u091f\u0947\u0936\u0928|\u092a\u093e\u0935\u0930\u092a\u0949\u0907\u0902\u091f/.test(q) ? 'pptx' : '';
  if (!format) return '';
  const rest = q.replace(/\b(?:please|can|you|could|turn|make|create|generate|export|convert|to|into|give|me|as|a|an|the|last|this|that|it|above|answer|response|report|download|save|file|pdf|pptx?|powerpoint|presentation|slides|iska|iski|isko|ise|ka|ki|ko|mein|me|bana|banao|do|karo|kro)\b|\u092a\u0940\u0921\u0940\u090f\u092b|\u092a\u0940\u092a\u0940\u091f\u0940|\u092a\u094d\u0930\u0947\u091c\u0947\u0902\u091f\u0947\u0936\u0928|\u092a\u093e\u0935\u0930\u092a\u0949\u0907\u0902\u091f|\u0907\u0938\u0915\u093e|\u0907\u0938\u0915\u0940|\u0907\u0938\u0947|\u092e\u0947\u0902|\u092c\u0928\u093e\u0913|\u092c\u0928\u093e|\u0926\u094b|\u0915\u0930\u094b|\s+/g, '');
  return rest ? '' : format;
}

// A bare image command refers to the current topic, never the assistant's code.
export function imageSubject(text, session) {
  const bare = /^(?:(?:please|can you|could you) )?(?:(?:generate|genrate|create|draw|make)(?: me)? (?:an? |one )?(?:image|photo|picture|illustration|img|portrait)(?: (?:of|for) (?:this|it|that))?|(?:img|image|photo) (?:banao|bana do|(?:generate|genrate|create) (?:kro|karo|kar|kr)))[.!?]*$/i;
  if (!bare.test(text.trim())) return text;
  const last = session?.conversation?.filter(m => m.role === 'user').at(-1)?.content || session?.question || '';
  if (!last || bare.test(last.trim()) || /https?:\/\/|@|\x60{3}/.test(last)) return '';
  return last.trim().slice(0, 500);
}
