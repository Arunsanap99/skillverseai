/**
 * Unicode-safe word-level diffing for English grammar correction.
 * Preserves punctuation and whitespace while highlighting replacements,
 * insertions, and deletions at the word level.
 */

function tokenizeUnicodeWords(text) {
  const str = String(text || '');
  if (!str) return [];

  if (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function') {
    const segmenter = new Intl.Segmenter('en', { granularity: 'word' });
    const tokens = [];
    for (const seg of segmenter.segment(str)) {
      if (seg.segment.trim().length > 0) {
        tokens.push({
          raw: seg.segment,
          norm: seg.segment.toLowerCase(),
          isWord: Boolean(seg.isWordLike),
        });
      }
    }
    return tokens;
  }

  // Fallback regex for Unicode letters/numbers + contractions + punctuation
  const matches = str.match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*|[^\s\p{L}\p{N}]+/gu) || [];
  return matches.map((raw) => ({
    raw,
    norm: raw.toLowerCase(),
    isWord: /[\p{L}\p{N}]/u.test(raw),
  }));
}

export function computeWordDiff(originalText, correctedText) {
  const orig = tokenizeUnicodeWords(originalText);
  const corr = tokenizeUnicodeWords(correctedText);

  const m = orig.length;
  const n = corr.length;

  // LCS DP table
  const dp = Array.from({ length: m + 1 }, () => new Uint16Array(n + 1));
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      if (orig[i].norm === corr[j].norm) {
        dp[i][j] = dp[i + 1][j + 1] + 1;
      } else {
        dp[i][j] = dp[i + 1][j] >= dp[i][j + 1] ? dp[i + 1][j] : dp[i][j + 1];
      }
    }
  }

  const originalSegments = [];
  const correctedSegments = [];
  let hasChanges = false;
  let i = 0;
  let j = 0;

  while (i < m && j < n) {
    if (orig[i].norm === corr[j].norm) {
      originalSegments.push({ text: orig[i].raw, type: 'equal' });
      correctedSegments.push({ text: corr[j].raw, type: 'equal' });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      originalSegments.push({ text: orig[i].raw, type: 'removed' });
      if (orig[i].isWord) hasChanges = true;
      i++;
    } else {
      correctedSegments.push({ text: corr[j].raw, type: 'added' });
      if (corr[j].isWord) hasChanges = true;
      j++;
    }
  }

  while (i < m) {
    originalSegments.push({ text: orig[i].raw, type: 'removed' });
    if (orig[i].isWord) hasChanges = true;
    i++;
  }

  while (j < n) {
    correctedSegments.push({ text: corr[j].raw, type: 'added' });
    if (corr[j].isWord) hasChanges = true;
    j++;
  }

  return {
    hasChanges,
    originalSegments,
    correctedSegments,
  };
}

export function joinSegmentsSpacing(segments = []) {
  return segments.map((seg, idx) => {
    const isPunct = /^[.,!?;:)\]}"'’]+$/.test(seg.text);
    const prev = idx > 0 ? segments[idx - 1].text : '';
    const prevOpen = /^[(\[{"'‘]+$/.test(prev);
    const needsSpace = idx > 0 && !isPunct && !prevOpen;
    return { ...seg, prefixSpace: needsSpace };
  });
}
