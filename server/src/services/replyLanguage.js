export function requestedLanguage(text = '') {
  const q = text.toLowerCase();
  if (/\b(?:roman hindi|hindi in (?:roman|latin|english) (?:letters|script))\b/.test(q)) return 'hinglish';
  const match = q.match(/\b(?:in|into|use|only)\s+(?:simple |plain )?(english|hindi|hinglish|marathi)\b|\b(english|hindi|hinglish|marathi)\s+(?:me|mein|mai|only|please)\b/);
  return match?.[1] || match?.[2] || '';
}

export const romanHindiRule = 'Use natural Hinglish in Latin letters only, including headings and examples. Write nahi, hai, karo in Roman script. Do not switch to Devanagari. Keep technical terms in English and preserve code, quotations and citations. Explicit translation or script requests take priority.';
