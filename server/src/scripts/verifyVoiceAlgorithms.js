// Test suite to verify new voice engine algorithms

function getAdaptiveSilence(text) {
  const isIncompleteConnector = /\b(kya|kaise|kyun|mein|aur|ka|ki|ke|par|se|ko|toh|lekin|agar|matlab|batao|and|or|in|to|for|with|that|is|are|how|what|why|because|so|if|then|when|which)\s*$/i.test(text);
  const words = text.split(/\s+/).filter(Boolean);
  const isShortQuestion = words.length < 3;
  const endsWithTerminal = /[.?!।]$/.test(text.trim()) || /\b(batao na|samjhao|karo|batao|explain|tell me)\s*$/i.test(text);

  let adaptiveSilenceMs = 1400;
  if (isIncompleteConnector) {
    adaptiveSilenceMs = 2200; // Extra thinking pause on trailing connector
  } else if (isShortQuestion) {
    adaptiveSilenceMs = 1800;
  } else if (endsWithTerminal && words.length >= 4) {
    adaptiveSilenceMs = 1100; // Fast turn on completed sentence
  }
  return adaptiveSilenceMs;
}

console.log('--- Test 1: Adaptive Silence Timing ---');
const s1 = getAdaptiveSilence('Python mein aur');
console.log('Incomplete connector ("Python mein aur"):', s1, 'ms | Expected 2200ms ->', s1 === 2200 ? 'PASS' : 'FAIL');

const s2 = getAdaptiveSilence('Python kya');
console.log('Short phrase ("Python kya"):', s2, 'ms | Expected 2200ms (connector) ->', s2 === 2200 ? 'PASS' : 'FAIL');

const s3 = getAdaptiveSilence('Python kya hai explain karo');
console.log('Complete question ("Python kya hai explain karo"):', s3, 'ms | Expected 1100ms ->', s3 === 1100 ? 'PASS' : 'FAIL');

const s4 = getAdaptiveSilence('Mujhe binary search seekhna hai');
console.log('Natural sentence ("Mujhe binary search seekhna hai"):', s4, 'ms | Expected 1400ms ->', s4 === 1400 ? 'PASS' : 'FAIL');

console.log('\n--- Test 2: Acoustic Echo Rejection ---');
function isAcousticEcho(speakingSentence, recognizedText) {
  const cleanSpoken = (speakingSentence || '').toLowerCase().replace(/[^a-z0-9 ]/gi, '');
  const cleanActive = (recognizedText || '').toLowerCase().replace(/[^a-z0-9 ]/gi, '');
  if (cleanSpoken && (cleanSpoken.includes(cleanActive) || cleanActive.includes(cleanSpoken))) {
    return true; // Echo detected
  }
  return false;
}

const aiSpoken = 'Python ek bohot simple language hai jo web dev ke liye popular hai';
const e1 = isAcousticEcho(aiSpoken, 'simple language hai');
console.log('Speaker bleed ("simple language hai"): Echo =', e1, '| Expected true ->', e1 === true ? 'PASS' : 'FAIL');

const e2 = isAcousticEcho(aiSpoken, 'Ruko bhai');
console.log('User interruption ("Ruko bhai"): Echo =', e2, '| Expected false ->', e2 === false ? 'PASS' : 'FAIL');

const e3 = isAcousticEcho(aiSpoken, 'Next question please');
console.log('User interruption ("Next question please"): Echo =', e3, '| Expected false ->', e3 === false ? 'PASS' : 'FAIL');

console.log('\n--- Test 3: Low-Latency Earliest Playable Clause Extraction ---');
function extractFirstPlayableChunk(buffer) {
  let boundaryIndex = -1;

  // Find earliest terminal mark [.!?।\n]
  const termMatch = buffer.match(/[.!?।\n]/);
  const termIdx = termMatch ? termMatch.index + 1 : -1;

  // Find conversational clause break [,;:—] after at least 3 words
  let clauseIdx = -1;
  const clauseMatch = buffer.match(/[,;:—]\s+/);
  if (clauseMatch) {
    const wordsBefore = buffer.slice(0, clauseMatch.index).trim().split(/\s+/);
    if (wordsBefore.length >= 3) {
      clauseIdx = clauseMatch.index + clauseMatch[0].length;
    }
  }

  // Pick whichever boundary appears earliest in the buffer
  if (termIdx > 0 && clauseIdx > 0) {
    boundaryIndex = Math.min(termIdx, clauseIdx);
  } else if (termIdx > 0) {
    boundaryIndex = termIdx;
  } else if (clauseIdx > 0) {
    boundaryIndex = clauseIdx;
  } else if (buffer.length > 70) {
    const lastSpace = buffer.lastIndexOf(' ');
    if (lastSpace > 35) {
      boundaryIndex = lastSpace + 1;
    }
  }

  if (boundaryIndex > 0) {
    return buffer.slice(0, boundaryIndex).trim();
  }
  return null;
}

const streamingBuffer = 'Python ek high-level programming language hai, jisme syntax bohot simple hota hai.';
const firstChunk = extractFirstPlayableChunk(streamingBuffer);
console.log('Extracted clause:', JSON.stringify(firstChunk));
console.log('Expected "Python ek high-level programming language hai," ->', firstChunk === 'Python ek high-level programming language hai,' ? 'PASS' : 'FAIL');
