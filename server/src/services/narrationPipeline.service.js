import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '../../..');

export const PYTHON_PIPER_EXE = path.join(REPO_ROOT, 'ai-piper-env', 'Scripts', 'python.exe');
export const PIPER_EN_MODEL = path.join(REPO_ROOT, 'ai-piper-env', 'models', 'en_US-amy-low.onnx');
export const PIPER_HI_MODEL = path.join(REPO_ROOT, 'ai-piper-env', 'models', 'hi_IN-pratham-medium.onnx');
const TTS_CACHE_DIR = path.join(REPO_ROOT, 'server', 'src', 'data', 'study_studio', 'tts_cache');

const ROMAN_HINDI_WORDS = new Set([
  'aaj', 'hum', 'aap', 'aapko', 'ab', 'agar', 'aur', 'bhi', 'chaliye', 'shuru',
  'samjhenge', 'samajhte', 'samjho', 'dekhte', 'dekho', 'karte', 'karna', 'karenge',
  'hota', 'hoti', 'hote', 'hai', 'hain', 'ho', 'jab', 'tab', 'toh', 'kyunki', 'kaise',
  'kya', 'mein', 'se', 'ko', 'ka', 'ki', 'ke', 'par', 'liye', 'baad', 'pehle',
  'yahan', 'wahan', 'iska', 'iske', 'iski', 'matlab', 'maan', 'bilkul', 'nahi', 'nahin',
  'jaise', 'vaise', 'phir', 'fir', 'sabse', 'zyada', 'kam', 'barabar', 'chhota', 'bada',
  'milega', 'nikalte', 'rakhte', 'sakta', 'sakti', 'sakte', 'dosto', 'namaste',
  'seekhenge', 'sikhte', 'banate', 'chalta', 'jaate', 'aata', 'diya', 'liya',
  'dhoondhna', 'beech', 'kholenge', 'palatna', 'jaye', 'jata', 'jati', 'raha', 'rahi',
]);

const ROMAN_TO_DEVANAGARI = {
  aaj: 'आज', hum: 'हम', aap: 'आप', aapko: 'आपको', ab: 'अब', agar: 'अगर', aur: 'और',
  ya: 'या', bhi: 'भी', chaliye: 'चलिए', shuru: 'शुरू', samjhenge: 'समझेंगे',
  samajhte: 'समझते', samjho: 'समझो', dekhte: 'देखते', dekho: 'देखो',
  karte: 'करते', karna: 'करना', karenge: 'करेंगे', hota: 'होता', hoti: 'होती',
  hote: 'होते', hai: 'है', hain: 'हैं', ho: 'हो', jab: 'जब', tab: 'तब', toh: 'तो',
  kyunki: 'क्योंकि', kaise: 'कैसे', kya: 'क्या', mein: 'में', me: 'में', se: 'से',
  ko: 'को', ka: 'का', ki: 'की', ke: 'के', par: 'पर', liye: 'लिए', baad: 'बाद',
  pehle: 'पहले', yahan: 'यहाँ', wahan: 'वहाँ', iska: 'इसका', iske: 'इसके',
  iski: 'इसकी', matlab: 'मतलब', maan: 'मान', lo: 'लो', bilkul: 'बिल्कुल',
  nahi: 'नहीं', nahin: 'नहीं', jaise: 'जैसे', vaise: 'वैसे', phir: 'फिर', fir: 'फिर',
  sabse: 'सबसे', zyada: 'ज़्यादा', kam: 'कम', barabar: 'बराबर', chhota: 'छोटा',
  bada: 'बड़ा', milega: 'मिलेगा', nikalte: 'निकालते', rakhte: 'रखते',
  sakta: 'सकता', sakti: 'सकती', sakte: 'सकते', dosto: 'दोस्तों', namaste: 'नमस्ते',
  seekhenge: 'सीखेंगे', sikhte: 'सीखते', banate: 'बनाते', chalta: 'चलता',
  jaate: 'जाते', aata: 'आता', diya: 'दिया', liya: 'लिया', ek: 'एक', do: 'दो',
  teen: 'तीन', chaar: 'चार', paanch: 'पाँच', dhoondhna: 'ढूँढना', beech: 'बीच',
  kholenge: 'खोलेंगे', palatna: 'पलटना', jaye: 'जाए', jata: 'जाता', jati: 'जाती',
  raha: 'रहा', rahi: 'रही', rahe: 'रहे', yeh: 'यह', woh: 'वह', isse: 'इससे',
  unhe: 'उन्हें', apne: 'अपने', apna: 'अपना', apni: 'अपनी', har: 'हर', koi: 'कोई',
  kuch: 'कुछ', bahut: 'बहुत', aasan: 'आसान', tarike: 'तरीके', tarika: 'तरीका',
  madad: 'मदद', saath: 'साथ', bina: 'बिना', baare: 'बारे', upar: 'ऊपर', niche: 'नीचे',
  andar: 'अंदर', bahar: 'बाहर', samay: 'समय', waqt: 'वक्त',
};

const TECH_TO_DEVANAGARI = [
  [/\bO\(\s*n\s*log\s*n\s*\)/gi, 'बिग ओ ऑफ एन लॉग एन'],
  [/\bO\(\s*log\s*n\s*\)/gi, 'बिग ओ ऑफ लॉग एन'],
  [/\bO\(\s*n\s*\^\s*2\s*\)/gi, 'बिग ओ ऑफ एन स्क्वेयर्ड'],
  [/\bO\(\s*n\s*\^\s*3\s*\)/gi, 'बिग ओ ऑफ एन क्यूब्ड'],
  [/\bO\(\s*2\s*\^\s*n\s*\)/gi, 'बिग ओ ऑफ टू टू द पावर एन'],
  [/\bO\(\s*n\s*\)/gi, 'बिग ओ ऑफ एन'],
  [/\bO\(\s*1\s*\)/gi, 'बिग ओ ऑफ वन'],
  [/\b1NF\b/g, 'फर्स्ट नॉर्मल फॉर्म'],
  [/\b2NF\b/g, 'सेकंड नॉर्मल फॉर्म'],
  [/\b3NF\b/g, 'थर्ड नॉर्मल फॉर्म'],
  [/\bBCNF\b/g, 'बॉयस कॉड नॉर्मल फॉर्म'],
  [/\bDBMS\b/g, 'डी बी एम एस'],
  [/\bBST\b/g, 'बी एस टी'],
  [/\bDSA\b/g, 'डी एस ए'],
  [/\bFCFS\b/g, 'एफ सी एफ एस'],
  [/\bSJF\b/g, 'एस जे एफ'],
  [/\bCPU\b/g, 'सी पी यू'],
  [/\bRAM\b/g, 'रैम'],
  [/\bSQL\b/g, 'एस क्यू एल'],
  [/\bAPI\b/g, 'ए पी आई'],
  [/\bJVM\b/g, 'जे वी एम'],
  [/\bJDK\b/g, 'जे डी के'],
  [/\bAI\b/g, 'ए आई'],
  [/\bML\b/g, 'एम एल'],
  [/\bOS\b/g, 'ओ एस'],
  [/\bbinary\s+search\b/gi, 'बाइनरी सर्च'],
  [/\blinear\s+search\b/gi, 'लीनियर सर्च'],
  [/\bkadane'?s\s+algorithm\b/gi, 'कडेन्स एल्गोरिदम'],
  [/\btime\s+complexity\b/gi, 'टाइम कॉम्प्लेक्सिटी'],
  [/\bspace\s+complexity\b/gi, 'स्पेस कॉम्प्लेक्सिटी'],
  [/\bnormalization\b/gi, 'नॉर्मलाइज़ेशन'],
  [/\balgorithm\b/gi, 'एल्गोरिदम'],
  [/\bdatabase\b/gi, 'डेटाबेस'],
  [/\boperating\s+system\b/gi, 'ऑपरेटिंग सिस्टम'],
  [/\bscheduling\b/gi, 'शेड्यूलिंग'],
  [/\bprimary\s+key\b/gi, 'प्राइमरी की'],
  [/\bforeign\s+key\b/gi, 'फॉरेन की'],
  [/\barray\b/gi, 'ऐरे'],
  [/\bpointer\b/gi, 'पॉइंटर'],
  [/\bvariable\b/gi, 'वेरिएबल'],
  [/\bfunction\b/gi, 'फंक्शन'],
  [/\brecursion\b/gi, 'रिकर्शन'],
  [/\biteration\b/gi, 'इटरेशन'],
  [/\bexample\b/gi, 'एग्जाम्पल'],
  [/\boutput\b/gi, 'आउटपुट'],
  [/\binput\b/gi, 'इनपुट'],
  [/\bindex\b/gi, 'इंडेक्स'],
  [/\bprocess\b/gi, 'प्रोसेस'],
  [/\bthread\b/gi, 'थ्रेड'],
  [/\bdeadlock\b/gi, 'डेडलॉक'],
  [/\bforce\b/gi, 'फोर्स'],
  [/\bvelocity\b/gi, 'वेलोसिटी'],
  [/\bacceleration\b/gi, 'एक्सीलरेशन'],
  [/\bmomentum\b/gi, 'मोमेंटम'],
  [/\bderivative\b/gi, 'डेरिवेटिव'],
  [/\bdifferentiation\b/gi, 'डिफरेंशिएशन'],
  [/\bstep\s+by\s+step\b/gi, 'स्टेप बाय स्टेप'],
  [/\bcurr_sum\b/gi, 'करंट सम'],
  [/\bmax_sum\b|\bmax_so_far\b/gi, 'मैक्स सम'],
];

export function normalizeUnicodePunctuation(raw = '') {
  return String(raw || '')
    .replace(/[\u2010-\u2015\u2212]/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u00A0\u202F\u2009]/g, ' ')
    .replace(/\u2026/g, '...')
    .replace(/\u200B/g, '')
    .replace(/\u2192/g, '->')
    .replace(/\u2190/g, '<-');
}

/**
 * Phase 2: Detect English, Devanagari Hindi, Roman Hindi, or mixed Hinglish.
 */
export function detectNarrationLanguage(text = '', hintedLanguage = 'English') {
  const s = String(text || '');
  const devanagariCount = (s.match(/[\u0900-\u097F]/g) || []).length;
  const latinWords = s.toLowerCase().match(/\b[a-z]+\b/g) || [];
  let romanHindiHits = 0;
  for (const w of latinWords) {
    if (ROMAN_HINDI_WORDS.has(w)) romanHindiHits += 1;
  }

  if (devanagariCount >= 8 && latinWords.length <= 3) return 'hindi_devanagari';
  if (devanagariCount >= 4 || romanHindiHits >= 2) return 'hinglish_mixed';
  if (/^(hindi|hinglish)$/i.test(String(hintedLanguage || '').trim())) {
    return devanagariCount > 0 ? 'hindi_devanagari' : 'hinglish_mixed';
  }
  return 'english';
}

const HI_DIGITS = ['शून्य', 'एक', 'दो', 'तीन', 'चार', 'पाँच', 'छह', 'सात', 'आठ', 'नौ'];
const HI_TENS_MAP = {
  10: 'दस', 11: 'ग्यारह', 12: 'बारह', 13: 'तेरह', 14: 'चौदह', 15: 'पंद्रह',
  16: 'सोलह', 17: 'सत्रह', 18: 'अठारह', 19: 'उन्नीस', 20: 'बीस',
  30: 'तीस', 40: 'चालीस', 50: 'पचास', 60: 'साठ', 70: 'सत्तर', 80: 'अस्सी', 90: 'नब्बे', 100: 'सौ',
};

function transliterateAsciiWordToDevanagari(word = '') {
  const lower = String(word || '').toLowerCase();
  if (ROMAN_TO_DEVANAGARI[lower]) return ROMAN_TO_DEVANAGARI[lower];
  if (lower.length <= 2) {
    const letters = {
      a: 'ए', b: 'बी', c: 'सी', d: 'डी', e: 'ई', f: 'एफ', g: 'जी', h: 'एच',
      i: 'आई', j: 'जे', k: 'के', l: 'एल', m: 'एम', n: 'एन', o: 'ओ', p: 'पी',
      q: 'क्यू', r: 'आर', s: 'एस', t: 'टी', u: 'यू', v: 'वी', w: 'डब्ल्यू', x: 'एक्स', y: 'वाई', z: 'ज़ेड',
    };
    return [...lower].map((ch) => letters[ch] || '').join(' ');
  }
  // Phonetic digraph/letter-to-Devanagari fallback so hi_IN-pratham-medium never drops unmapped English words
  const rules = [
    ['tion', 'शन'], ['sion', 'शन'], ['ment', 'मेंट'], ['ness', 'नेस'], ['ing', 'िंग'],
    ['ch', 'च'], ['sh', 'श'], ['th', 'थ'], ['ph', 'फ'], ['kh', 'ख'], ['gh', 'घ'], ['bh', 'भ'], ['dh', 'ध'],
    ['ee', 'ई'], ['oo', 'ऊ'], ['ai', 'ऐ'], ['au', 'औ'], ['ea', 'ई'], ['ou', 'आउ'],
    ['a', 'अ'], ['b', 'ब'], ['c', 'क'], ['d', 'ड'], ['e', 'ए'], ['f', 'फ'], ['g', 'ग'],
    ['h', 'ह'], ['i', 'इ'], ['j', 'ज'], ['k', 'क'], ['l', 'ल'], ['m', 'म'], ['n', 'न'],
    ['o', 'ओ'], ['p', 'प'], ['q', 'क'], ['r', 'र'], ['s', 'स'], ['t', 'ट'], ['u', 'उ'],
    ['v', 'व'], ['w', 'व'], ['x', 'क्स'], ['y', 'य'], ['z', 'ज़'],
  ];
  let out = '';
  let idx = 0;
  while (idx < lower.length) {
    let matched = false;
    for (const [pat, rep] of rules) {
      if (lower.startsWith(pat, idx)) {
        out += rep;
        idx += pat.length;
        matched = true;
        break;
      }
    }
    if (!matched) idx += 1;
  }
  return out || word;
}

function convertAsciiDigitsToHindi(numStr = '') {
  const n = Number(numStr);
  if (Number.isInteger(n) && HI_TENS_MAP[n]) return HI_TENS_MAP[n];
  if (Number.isInteger(n) && n >= 0 && n <= 9) return HI_DIGITS[n];
  return [...String(numStr)].map((d) => HI_DIGITS[Number(d)] || d).join(' ');
}

/**
 * Phase 2: Normalize technical terms, symbols, numbers, and Roman Hindi without changing meaning.
 */
export function normalizeNarrationForTts(raw = '', hintedLanguage = 'English') {
  let s = normalizeUnicodePunctuation(raw);
  const detected = detectNarrationLanguage(s, hintedLanguage);
  const isHindiMode = detected !== 'english' || /^(hindi|hinglish)$/i.test(String(hintedLanguage || '').trim());

  if (isHindiMode) {
    for (const [rx, rep] of TECH_TO_DEVANAGARI) {
      s = s.replace(rx, rep);
    }
    s = s
      .replace(/!==|!=/g, ' नॉट इक्वल टू ')
      .replace(/===|==/g, ' इक्वल्स ')
      .replace(/<=/g, ' लेस दैन ओर इक्वल टू ')
      .replace(/>=/g, ' ग्रेटर दैन ओर इक्वल टू ')
      .replace(/->|=>/g, ' लीड्स टू ')
      .replace(/\b([a-zA-Z_][a-zA-Z0-9_]*)\[([a-zA-Z0-9_+\- ]+)\]/g, '$1 ऑफ $2')
      .replace(/([a-zA-Z0-9]+)_([a-zA-Z0-9]+)/g, '$1 $2');

    // Convert Roman Hindi AND any remaining English words/numbers to Devanagari so Piper hi_IN-pratham-medium speaks every word cleanly
    s = s.replace(/\b([a-zA-Z]+)\b/g, (_, word) => transliterateAsciiWordToDevanagari(word));
    s = s.replace(/\b(\d+)\b/g, (_, numStr) => convertAsciiDigitsToHindi(numStr));
    s = s.replace(/\|/g, '। ').replace(/\s+/g, ' ').trim();
    return { text: s, detectedLanguage: detected, isHindiMode: true };
  }

  // English normalization
  s = s
    .replace(/\bO\(\s*n\s*log\s*n\s*\)/gi, 'big O of n log n')
    .replace(/\bO\(\s*log\s*n\s*\)/gi, 'big O of log n')
    .replace(/\bO\(\s*n\s*\^\s*2\s*\)/gi, 'big O of n squared')
    .replace(/\bO\(\s*n\s*\^\s*3\s*\)/gi, 'big O of n cubed')
    .replace(/\bO\(\s*2\s*\^\s*n\s*\)/gi, 'big O of 2 to the power n')
    .replace(/\bO\(\s*n\s*\)/gi, 'big O of n')
    .replace(/\bO\(\s*1\s*\)/gi, 'big O of 1')
    .replace(/\bdy\s*\/\s*dx\b/gi, 'd y by d x')
    .replace(/\bd\s*\/\s*dx\b/gi, 'd by d x')
    .replace(/\bf''\(([^)]+)\)/gi, 'f double prime of $1')
    .replace(/\bf'\(([^)]+)\)/gi, 'f prime of $1')
    .replace(/([a-zA-Z0-9]+)\^2\b/g, '$1 squared')
    .replace(/([a-zA-Z0-9]+)\^3\b/g, '$1 cubed')
    .replace(/([a-zA-Z0-9]+)\^([a-zA-Z0-9+-]+)/g, '$1 to the power $2')
    .replace(/\b([a-zA-Z_][a-zA-Z0-9_]*)\[([a-zA-Z0-9_+\- ]+)\]/g, '$1 of $2')
    .replace(/!==|!=/g, ' not equal to ')
    .replace(/===|==/g, ' equals ')
    .replace(/<=/g, ' less than or equal to ')
    .replace(/>=/g, ' greater than or equal to ')
    .replace(/\+= /g, ' plus equals ')
    .replace(/->|=>/g, ' leads to ')
    .replace(/&&/g, ' and ')
    .replace(/\|\|/g, ' or ')
    .replace(/\b1NF\b/g, 'First Normal Form')
    .replace(/\b2NF\b/g, 'Second Normal Form')
    .replace(/\b3NF\b/g, 'Third Normal Form')
    .replace(/\bBCNF\b/g, 'Boyce Codd Normal Form')
    .replace(/\bDBMS\b/g, 'D B M S')
    .replace(/\bBST\b/g, 'B S T')
    .replace(/\bDSA\b/g, 'D S A')
    .replace(/\bFCFS\b/g, 'F C F S')
    .replace(/\bSJF\b/g, 'S J F')
    .replace(/\bJVM\b/g, 'J V M')
    .replace(/\bJDK\b/g, 'J D K')
    .replace(/([a-zA-Z0-9]+)_([a-zA-Z0-9]+)/g, '$1 $2')
    .replace(/\|/g, ', ')
    .replace(/\s+/g, ' ')
    .trim();

  return { text: s, detectedLanguage: detected, isHindiMode: false };
}

export function splitIntoSentences(text = '') {
  const parts = String(text || '')
    .split(/(?<=[.!?।])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  return parts.length > 0 ? parts : [String(text || '').trim()].filter(Boolean);
}

function runPiperPython(payload, timeoutMs = 120000) {
  return new Promise((resolve, reject) => {
    const pyScript = [
      'import json, sys, wave, struct, math, shutil',
      'from piper_tts import PiperVoice, SynthesisConfig',
      'payload = json.loads(sys.stdin.read())',
      'voice = PiperVoice.load(payload["model"])',
      'cfg = SynthesisConfig(length_scale=float(payload.get("lengthScale", 1.05)), noise_scale=0.667, noise_w_scale=0.8)',
      'sr = voice.config.sample_rate',
      'pause_samples = int(sr * float(payload.get("sentencePauseSec", 0.30)))',
      'silence_bytes = b"\\x00\\x00" * pause_samples',
      'metrics = []',
      'for item in payload["items"]:',
      '    pcm_chunks = []',
      '    for sent in item["sentences"]:',
      '        sent = sent.encode("utf-8", "ignore").decode("utf-8").strip()',
      '        if not sent:',
      '            continue',
      '        for chunk in voice.synthesize(sent, syn_config=cfg):',
      '            pcm_chunks.append(chunk.audio_int16_bytes)',
      '        pcm_chunks.append(silence_bytes)',
      '    full_pcm = b"".join(pcm_chunks)',
      '    n_samples = len(full_pcm) // 2',
      '    if n_samples <= 0:',
      '        raise RuntimeError("Empty PCM output for " + item["wavPath"])',
      '    samples = struct.unpack(f"<{n_samples}h", full_pcm)',
      '    peak = max(abs(x) for x in samples)',
      '    rms = math.sqrt(sum(x * x for x in samples) / n_samples)',
      '    dur = n_samples / sr',
      '    with wave.open(item["wavPath"], "wb") as wf:',
      '        wf.setnchannels(1)',
      '        wf.setsampwidth(2)',
      '        wf.setframerate(sr)',
      '        wf.writeframes(full_pcm)',
      '    try:',
      '        shutil.copyfile(item["wavPath"], item["cachePath"])',
      '    except Exception:',
      '        pass',
      '    metrics.append({"wavPath": item["wavPath"], "durationSec": round(dur, 3), "rms": round(rms, 1), "peak": int(peak), "sampleRate": sr})',
      'print(json.dumps({"ok": True, "metrics": metrics}))',
    ].join('\n');

    const child = spawn(PYTHON_PIPER_EXE, ['-c', pyScript], { windowsHide: true });
    let stdout = '';
    let stderr = '';
    const timer = setTimeout(() => {
      try { child.kill('SIGKILL'); } catch {}
      reject(new Error(`Piper batch synthesis timed out after ${timeoutMs}ms`));
    }, timeoutMs);
    child.stdout.on('data', (d) => { stdout += d.toString(); });
    child.stderr.on('data', (d) => { stderr += d.toString(); });
    child.on('error', (err) => { clearTimeout(timer); reject(err); });
    child.on('close', (code) => {
      clearTimeout(timer);
      if (code === 0) {
        try {
          const parsed = JSON.parse(stdout.trim().split('\n').pop() || '{}');
          resolve(parsed);
        } catch {
          resolve({ ok: true, metrics: [] });
        }
      } else {
        reject(new Error(stderr.slice(-400) || `Piper exited with code ${code}`));
      }
    });
    child.stdin.write(JSON.stringify(payload));
    child.stdin.end();
  });
}

/**
 * Phase 4 & 5: Consistent-speaker sentence-level Piper narration with caching & waveform validation.
 */
export async function synthesizeBatchPiperNarration({
  scenes = [],
  wavPaths = [],
  language = 'English',
  voiceId = '',
  speechSpeed = 1.0,
}) {
  const isHindiLike = /^(hindi|hinglish)$/i.test(String(language || '').trim());
  const modelPath = isHindiLike ? PIPER_HI_MODEL : PIPER_EN_MODEL;
  const providerId = isHindiLike ? 'piper:hi_IN-pratham-medium' : 'piper:en_US-amy-low';
  if (!fs.existsSync(PYTHON_PIPER_EXE) || !fs.existsSync(modelPath)) {
    throw new Error(`Piper model missing for ${language}: ${modelPath}`);
  }

  const baseScale = isHindiLike ? 1.06 : 1.04;
  const lengthScale = Number((baseScale / Math.max(0.75, Math.min(1.4, Number(speechSpeed) || 1.0))).toFixed(3));
  const sentencePauseSec = isHindiLike ? 0.30 : 0.28;

  const todo = [];
  let resumedSegments = 0;

  for (let i = 0; i < scenes.length; i++) {
    const rawNarr = String(scenes[i]?.narration || '')
      .replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, '')
      .trim() || 'Continuing to the next concept.';
    const norm = normalizeNarrationForTts(rawNarr, language);
    const cleanNormText = String(norm.text || '').replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, '');
    const sentences = splitIntoSentences(cleanNormText);
    const ttsHash = crypto
      .createHash('sha256')
      .update(`v2|${providerId}|${lengthScale}|${norm.text}`)
      .digest('hex')
      .slice(0, 24);
    const cachedWavPath = path.join(TTS_CACHE_DIR, `${ttsHash}.wav`);

    if (fs.existsSync(wavPaths[i]) && fs.statSync(wavPaths[i]).size > 1024) {
      resumedSegments += 1;
    } else if (fs.existsSync(cachedWavPath) && fs.statSync(cachedWavPath).size > 1024) {
      fs.copyFileSync(cachedWavPath, wavPaths[i]);
      resumedSegments += 1;
    } else {
      todo.push({
        sentences,
        wavPath: wavPaths[i],
        cachePath: cachedWavPath,
      });
    }
  }

  let metrics = [];
  if (todo.length > 0) {
    fs.mkdirSync(TTS_CACHE_DIR, { recursive: true });
    const res = await runPiperPython({ model: modelPath, lengthScale, sentencePauseSec, items: todo }, 180000);
    metrics = Array.isArray(res?.metrics) ? res.metrics : [];
    for (const m of metrics) {
      if ((m.rms || 0) < 80 || (m.peak || 0) < 400 || (m.durationSec || 0) < 0.4) {
        throw new Error(`Waveform validation failed for ${path.basename(m.wavPath)}: rms=${m.rms}, peak=${m.peak}`);
      }
    }
  }

  return { providerId, resumedSegments, metrics };
}
