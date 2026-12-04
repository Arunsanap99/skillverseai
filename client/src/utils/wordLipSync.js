/**
 * SkillVerse AI — Real-Time Word & Audio-Waveform Synchronized Viseme Engine
 *
 * Aligns spoken text (English + common tech acronyms + Hindi/Marathi Devanagari)
 * against decoded PCM speech segments (RMS + spectral brightness) or SpeechSynthesis
 * word boundary events so MuseTalk full-frame visemes track exact syllables and pauses.
 */

const TECH_PRONUNCIATION_MAP = {
  sql: 'ess kyoo ell',
  nosql: 'noh ess kyoo ell',
  api: 'ay pee eye',
  apis: 'ay pee eyes',
  ui: 'yoo eye',
  ux: 'yoo ex',
  js: 'jay ess',
  ts: 'tee ess',
  css: 'see ess ess',
  html: 'aitch tee em ell',
  http: 'aitch tee tee pee',
  https: 'aitch tee tee pee ess',
  json: 'jay son',
  jwt: 'jay double yoo tee',
  dom: 'dee oh em',
  orm: 'oh ar em',
  db: 'dee bee',
  dbms: 'dee bee em ess',
  os: 'oh ess',
  oop: 'oh oh pee',
  dsa: 'dee ess ay',
  cpu: 'see pee yoo',
  gpu: 'jee pee yoo',
  ram: 'ram',
  mvc: 'em vee see',
  mvcc: 'em vee see see',
  ai: 'ay eye',
  ml: 'em ell',
  llm: 'ell ell em',
  rag: 'rag',
  ci: 'see eye',
  cd: 'see dee',
  aws: 'ay double yoo ess',
  gcp: 'jee see pee',
  npm: 'en pee em',
  cli: 'see ell eye',
  sdk: 'ess dee kay',
  uri: 'yoo ar eye',
  url: 'yoo ar ell',
  null: 'nuhl',
  async: 'ay sink',
  nginx: 'en jin ex',
};

const DEVANAGARI_MAP = {
  अ: ['AA', 1.2],
  आ: ['AA', 1.5],
  इ: ['EH', 1.1],
  ई: ['EE', 1.4],
  उ: ['OO', 1.2],
  ऊ: ['OO', 1.4],
  ए: ['EH', 1.3],
  ऐ: ['AA', 1.4],
  ओ: ['OH', 1.4],
  औ: ['OH', 1.4],
  'ा': ['AA', 1.4],
  'ि': ['EH', 1.1],
  'ी': ['EE', 1.4],
  'ु': ['OO', 1.1],
  'ू': ['OO', 1.4],
  'े': ['EH', 1.3],
  'ै': ['AA', 1.4],
  'ो': ['OH', 1.4],
  'ौ': ['OH', 1.4],
  'ं': ['DD', 0.7],
  प: ['MBP', 0.8],
  फ: ['FV', 0.85],
  ब: ['MBP', 0.8],
  भ: ['MBP', 0.85],
  म: ['MBP', 0.85],
  व: ['FV', 0.85],
  त: ['TH', 0.75],
  थ: ['TH', 0.8],
  द: ['TH', 0.75],
  ध: ['TH', 0.8],
  न: ['DD', 0.75],
  ट: ['DD', 0.75],
  ठ: ['DD', 0.8],
  ड: ['DD', 0.75],
  ढ: ['DD', 0.8],
  स: ['DD', 0.85],
  ज: ['CH', 0.85],
  झ: ['CH', 0.85],
  च: ['CH', 0.85],
  छ: ['CH', 0.85],
  श: ['CH', 0.9],
  ष: ['CH', 0.9],
  र: ['KK', 0.75],
  ल: ['DD', 0.8],
  क: ['KK', 0.75],
  ख: ['KK', 0.8],
  ग: ['KK', 0.75],
  घ: ['KK', 0.8],
  ह: ['KK', 0.8],
  य: ['EE', 0.95],
};

const LATIN_DIGRAPHS = [
  ['tion', [['CH', 0.8], ['AA', 1.0], ['DD', 0.7]]],
  ['sion', [['CH', 0.8], ['AA', 1.0], ['DD', 0.7]]],
  ['th', [['TH', 0.85]]],
  ['sh', [['CH', 0.9]]],
  ['ch', [['CH', 0.85]]],
  ['zh', [['CH', 0.85]]],
  ['ph', [['FV', 0.85]]],
  ['ee', [['EE', 1.45]]],
  ['ea', [['EE', 1.35]]],
  ['oo', [['OO', 1.45]]],
  ['ou', [['OH', 1.35]]],
  ['ow', [['OH', 1.35]]],
  ['oa', [['OH', 1.4]]],
  ['aw', [['AA', 1.4]]],
  ['ai', [['EH', 1.35]]],
  ['ay', [['EH', 1.35]]],
  ['qu', [['KK', 0.7], ['OO', 1.0]]],
  ['ng', [['KK', 0.8]]],
];

const LATIN_CHARS = {
  a: ['AA', 1.4],
  e: ['EH', 1.25],
  i: ['EH', 1.2],
  o: ['OH', 1.4],
  u: ['OO', 1.35],
  y: ['EE', 1.15],
  p: ['MBP', 0.8],
  b: ['MBP', 0.8],
  m: ['MBP', 0.85],
  f: ['FV', 0.85],
  v: ['FV', 0.85],
  w: ['OO', 0.95],
  t: ['DD', 0.7],
  d: ['DD', 0.7],
  n: ['DD', 0.75],
  l: ['DD', 0.75],
  s: ['DD', 0.85],
  z: ['DD', 0.85],
  c: ['KK', 0.75],
  k: ['KK', 0.75],
  g: ['KK', 0.75],
  q: ['KK', 0.75],
  h: ['KK', 0.7],
  j: ['CH', 0.8],
  r: ['CH', 0.75],
  x: ['KK', 0.7],
};

/**
 * Convert a single word into ordered { viseme, weight } phoneme slots.
 */
export const wordToVisemes = (rawWord = '') => {
  const cleaned = String(rawWord || '').trim();
  if (!cleaned) return [];

  // Check Devanagari characters first
  if (/[\u0900-\u097F]/.test(cleaned)) {
    const seq = [];
    for (const ch of cleaned) {
      const mapped = DEVANAGARI_MAP[ch];
      if (mapped) {
        if (seq.length === 0 || seq[seq.length - 1].viseme !== mapped[0]) {
          seq.push({ viseme: mapped[0], weight: mapped[1] });
        }
      }
    }
    return seq.length > 0 ? seq : [{ viseme: 'AA', weight: 1.0 }];
  }

  const lower = cleaned.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!lower) return [];

  if (TECH_PRONUNCIATION_MAP[lower]) {
    return TECH_PRONUNCIATION_MAP[lower]
      .split(/\s+/)
      .flatMap((part) => wordToVisemes(part));
  }

  const seq = [];
  let i = 0;
  while (i < lower.length) {
    let matched = false;
    for (const [dg, tokens] of LATIN_DIGRAPHS) {
      if (lower.startsWith(dg, i)) {
        for (const [v, w] of tokens) {
          if (seq.length === 0 || seq[seq.length - 1].viseme !== v) {
            seq.push({ viseme: v, weight: w });
          }
        }
        i += dg.length;
        matched = true;
        break;
      }
    }
    if (matched) continue;

    const ch = lower[i];
    // Handle soft c before e/i/y
    if (ch === 'c' && i + 1 < lower.length && 'eiy'.includes(lower[i + 1])) {
      if (seq.length === 0 || seq[seq.length - 1].viseme !== 'DD') {
        seq.push({ viseme: 'DD', weight: 0.8 });
      }
      i += 1;
      continue;
    }

    const mapped = LATIN_CHARS[ch];
    if (mapped) {
      // Skip silent trailing 'e' on multi-syllable words unless word ends cleanly in ee/the/be/we
      const isSilentTrailingE = ch === 'e' && i === lower.length - 1 && lower.length > 3 && !lower.endsWith('ee');
      if (!isSilentTrailingE && (seq.length === 0 || seq[seq.length - 1].viseme !== mapped[0])) {
        seq.push({ viseme: mapped[0], weight: mapped[1] });
      }
    }
    i += 1;
  }

  return seq.length > 0 ? seq : [{ viseme: 'DD', weight: 0.9 }];
};

/**
 * Tokenize full spoken text into ordered words + natural pause markers.
 */
export const tokenizeTextToVisemeWords = (text = '') => {
  const words = [];
  const regex = /([^\s]+)(\s*)/g;
  let match;
  while ((match = regex.exec(String(text || ''))) !== null) {
    const token = match[1];
    const hasMajorPause = /[.,!?;:।—]$/.test(token);
    const visemes = wordToVisemes(token);
    if (visemes.length === 0) continue;
    const totalWeight = visemes.reduce((acc, v) => acc + v.weight, 0);
    words.push({
      word: token,
      charStart: match.index,
      charEnd: match.index + token.length,
      visemes,
      totalWeight,
      hasMajorPause,
    });
  }
  return words;
};

/**
 * Analyze decoded PCM AudioBuffer (typically ~5ms in browser) and align spoken words
 * directly onto detected voiced speech segments so lips match words and freeze cleanly in pauses.
 */
export const buildAudioAlignedTimeline = (text, audioBuffer) => {
  const duration = Math.max(0.2, audioBuffer?.duration || 1);
  const words = tokenizeTextToVisemeWords(text);
  const hopSec = 0.02; // 50 Hz resolution
  const hopSamples = Math.max(128, Math.floor((audioBuffer?.sampleRate || 24000) * hopSec));
  const channel = audioBuffer?.getChannelData ? audioBuffer.getChannelData(0) : new Float32Array(0);
  const frameCount = Math.max(1, Math.ceil(channel.length / hopSamples));

  const rmsArr = new Float32Array(frameCount);
  const hiRatioArr = new Float32Array(frameCount);

  for (let f = 0; f < frameCount; f += 1) {
    const start = f * hopSamples;
    const end = Math.min(channel.length, start + hopSamples);
    let sumSq = 0;
    let diffSum = 0;
    let prev = start < end ? channel[start] : 0;
    for (let j = start; j < end; j += 1) {
      const s = channel[j];
      sumSq += s * s;
      diffSum += Math.abs(s - prev);
      prev = s;
    }
    const len = Math.max(1, end - start);
    const rms = Math.sqrt(sumSq / len);
    rmsArr[f] = rms;
    hiRatioArr[f] = diffSum / (len * Math.max(rms, 1e-4));
  }

  // Determine noise floor robustly using 15th & 90th percentile RMS
  const sortedRms = Array.from(rmsArr).sort((a, b) => a - b);
  const p15 = sortedRms[Math.floor(sortedRms.length * 0.15)] || 0;
  const p90 = sortedRms[Math.floor(sortedRms.length * 0.90)] || 0.05;
  const speechThreshold = Math.max(0.006, p15 + (p90 - p15) * 0.12);

  // Detect raw voiced segments & bridge micro-gaps (< 100ms = 5 hops) inside words
  const isVoiced = Array.from(rmsArr, (v) => v >= speechThreshold);
  let silentStreak = 0;
  for (let f = 0; f < isVoiced.length; f += 1) {
    if (isVoiced[f]) {
      if (silentStreak > 0 && silentStreak <= 5 && f - silentStreak > 0) {
        for (let k = f - silentStreak; k < f; k += 1) isVoiced[k] = true;
      }
      silentStreak = 0;
    } else {
      silentStreak += 1;
    }
  }

  const voicedIntervals = [];
  let segStart = -1;
  for (let f = 0; f < isVoiced.length; f += 1) {
    if (isVoiced[f] && segStart < 0) {
      segStart = f;
    } else if (!isVoiced[f] && segStart >= 0) {
      if (f - segStart >= 3) {
        voicedIntervals.push([segStart * hopSec, Math.min(duration, f * hopSec)]);
      }
      segStart = -1;
    }
  }
  if (segStart >= 0) {
    voicedIntervals.push([segStart * hopSec, duration]);
  }

  // Fallback full-duration span if silent WAV
  const activeSpans = voicedIntervals.length > 0 ? voicedIntervals : [[0, duration]];
  const totalVoicedSec = activeSpans.reduce((acc, [s, e]) => acc + (e - s), 0);
  const totalWordWeight = Math.max(
    1,
    words.reduce((acc, w) => acc + w.totalWeight + (w.hasMajorPause ? 0.25 : 0), 0)
  );

  // Build flat phoneme cues mapped cleanly across voiced speech spans
  const cues = [];
  let voicedCursor = 0;

  const mapVoicedTimeToRealTime = (voicedPosSec) => {
    let rem = Math.max(0, Math.min(totalVoicedSec, voicedPosSec));
    for (const [s, e] of activeSpans) {
      const len = e - s;
      if (rem <= len) return s + rem;
      rem -= len;
    }
    return activeSpans[activeSpans.length - 1][1];
  };

  for (const w of words) {
    for (const ph of w.visemes) {
      const phVoicedDur = (ph.weight / totalWordWeight) * totalVoicedSec;
      const startSec = mapVoicedTimeToRealTime(voicedCursor);
      const endSec = mapVoicedTimeToRealTime(voicedCursor + phVoicedDur);
      cues.push({
        startSec,
        endSec: Math.max(startSec + 0.025, endSec),
        viseme: ph.viseme,
        word: w.word,
      });
      voicedCursor += phVoicedDur;
    }
    if (w.hasMajorPause) {
      const gapDur = (0.25 / totalWordWeight) * totalVoicedSec;
      voicedCursor += gapDur;
    }
  }

  return {
    duration,
    hopSec,
    rmsArr,
    hiRatioArr,
    speechThreshold,
    p90,
    cues,
    activeCueIdx: 0,
  };
};

/**
 * Sample aligned viseme & natural whole-frame head emphasis cue at playback timestamp t (seconds).
 */
export const sampleVisemeAtTime = (timeline, currentTimeSec = 0) => {
  if (!timeline) {
    return { viseme: 'REST', openness: 0, headCue: { y: 0, rot: 0, scale: 1 } };
  }
  const t = Math.max(0, currentTimeSec);

  // Fast deterministic text-timed branch (used for Web Speech API fallback or non-PCM <audio>)
  if (!timeline.rmsArr || timeline.rmsArr.length === 0) {
    const cues = timeline.cues || [];
    if (!cues.length || t > timeline.duration + 0.35) {
      return {
        viseme: 'REST',
        openness: 0,
        headCue: { y: 0, rot: 0, scale: 1.008 },
      };
    }
    const clampedT = Math.min(t, timeline.duration);
    let idx = Math.min(cues.length - 1, Math.max(0, timeline.activeCueIdx || 0));
    while (idx > 0 && cues[idx].startSec > clampedT) idx -= 1;
    while (idx + 1 < cues.length && cues[idx].endSec <= clampedT) idx += 1;
    timeline.activeCueIdx = idx;

    const cue = cues[idx];
    if (!cue || clampedT < cue.startSec || clampedT > cue.endSec + 0.04) {
      return {
        viseme: 'REST',
        openness: 0.08,
        headCue: {
          x: Math.sin(t * 1.15) * 3.0,
          y: Math.sin(t * 2.15) * 2.8,
          rot: Math.sin(t * 0.95) * 0.95,
          scale: 1.045,
        },
      };
    }

    let vis = cue.viseme || 'DD';
    const progress = (clampedT - cue.startSec) / Math.max(0.03, cue.endSec - cue.startSec);
    const openness = vis === 'MBP' || vis === 'REST' ? 0.16 : 0.62 + 0.34 * Math.sin(Math.min(1, progress) * Math.PI);
    // Articulate clearly across visible open tiles (AA / EH / OH / EE / OO) instead of subtle closed stops
    if (openness > 0.54 && (vis === 'DD' || vis === 'KK' || vis === 'TH' || vis === 'FV')) {
      vis = openness > 0.8 ? 'AA' : 'EH';
    }
    return {
      viseme: vis,
      openness,
      headCue: {
        x: Math.sin(t * 1.25) * (3.2 + openness * 2.6),
        y: Math.sin(t * 2.55) * (2.8 + openness * 3.4) + Math.cos(t * 1.05) * 1.2,
        rot: Math.sin(t * 0.95) * (0.85 + openness * 0.85),
        scale: 1.045 + openness * 0.012,
      },
    };
  }

  const frameIdx = Math.min(timeline.rmsArr.length - 1, Math.max(0, Math.floor(t / timeline.hopSec)));
  const rms = timeline.rmsArr[frameIdx] || 0;
  const hiRatio = timeline.hiRatioArr[frameIdx] || 0;
  const normEnergy = Math.max(0, Math.min(1, (rms - timeline.speechThreshold) / Math.max(0.015, timeline.p90 - timeline.speechThreshold)));

  // Instant clean lip closure during breath/sentence pauses
  if (rms < timeline.speechThreshold * 0.85 || t >= timeline.duration - 0.04) {
    return {
      viseme: 'REST',
      openness: 0,
      headCue: {
        x: Math.sin(t * 1.1) * 2.8,
        y: Math.sin(t * 2.0) * 2.6,
        rot: Math.sin(t * 0.9) * 0.85,
        scale: 1.045,
      },
    };
  }

  // Binary / cached cursor lookup inside sorted cues
  const cues = timeline.cues || [];
  let idx = Math.min(cues.length - 1, Math.max(0, timeline.activeCueIdx || 0));
  while (idx > 0 && cues[idx].startSec > t) idx -= 1;
  while (idx + 1 < cues.length && cues[idx].endSec <= t) idx += 1;
  timeline.activeCueIdx = idx;

  let viseme = cues[idx]?.viseme || 'DD';

  // Acoustic guardrails: ensure high RMS vowels open clearly and quiet sibilants don't over-open
  if (normEnergy > 0.65 && (viseme === 'DD' || viseme === 'KK' || viseme === 'TH')) {
    viseme = normEnergy > 0.82 ? 'AA' : 'EH';
  } else if (normEnergy < 0.2 && (viseme === 'AA' || viseme === 'EH')) {
    viseme = 'DD';
  } else if (hiRatio > 1.3 && (viseme === 'AA' || viseme === 'OH')) {
    viseme = 'EE';
  }

  return {
    viseme,
    openness: normEnergy,
    headCue: {
      x: Math.sin(t * 1.3) * (3.2 + normEnergy * 2.8),
      y: Math.sin(t * 2.65) * (2.8 + normEnergy * 3.6) + Math.cos(t * 1.1) * 1.2,
      rot: Math.sin(t * 0.95) * (0.9 + normEnergy * 0.9),
      scale: 1.045 + normEnergy * 0.012,
    },
  };
};

/**
 * Build a deterministic word-and-syllable timed viseme timeline directly from text.
 * Guarantees crisp lip animation even when browser SpeechSynthesis does not fire onboundary events.
 */
export const buildTextTimedTimeline = (text = '', rate = 0.98) => {
  const words = tokenizeTextToVisemeWords(text);
  const speed = Math.max(0.6, Math.min(1.6, Number(rate) || 0.98));
  const unitSec = 0.072 / speed;
  const cues = [];
  const wordStarts = [];
  let cursor = 0.05;

  for (const w of words) {
    wordStarts.push({ charStart: w.charStart, timeSec: cursor });
    for (const ph of w.visemes) {
      const dur = Math.max(0.055, (ph.weight || 1) * unitSec);
      cues.push({
        startSec: cursor,
        endSec: cursor + dur,
        viseme: ph.viseme,
        word: w.word,
      });
      cursor += dur;
    }
    cursor += w.hasMajorPause ? 0.22 / speed : 0.045 / speed;
  }

  return {
    duration: Math.max(0.5, cursor),
    rmsArr: null,
    cues,
    wordStarts,
    activeCueIdx: 0,
  };
};

export const findCharCueTime = (timeline, charIndex = 0) => {
  const list = timeline?.wordStarts;
  if (!list?.length) return null;
  let matched = list[0].timeSec;
  for (let i = 0; i < list.length; i += 1) {
    if (list[i].charStart <= charIndex) {
      matched = list[i].timeSec;
    } else {
      break;
    }
  }
  return matched;
};

/**
 * Track word-by-word lip visemes during browser Web Speech API fallback via onboundary(charIndex).
 */
export const createBoundaryVisemeTracker = (text = '') => {
  const words = tokenizeTextToVisemeWords(text);
  return {
    words,
    findWordAtChar(charIndex) {
      if (!words.length) return null;
      return (
        words.find((w) => charIndex >= w.charStart && charIndex < w.charEnd) ||
        words.find((w) => w.charStart >= charIndex) ||
        words[words.length - 1]
      );
    },
  };
};
