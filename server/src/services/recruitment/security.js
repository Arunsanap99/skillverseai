import crypto from 'crypto';
import net from 'net';

const PRIVATE_HOST_PATTERNS = [
  /^localhost$/i,
  /^127\./,
  /^10\./,
  /^192\.168\./,
  /^172\.(1[6-9]|2\d|3[0-1])\./,
  /^169\.254\./,
  /^0\.0\.0\.0$/,
  /^::1$/,
  /^fc00:/i,
  /^fe80:/i,
  /\.local$/i,
  /\.internal$/i,
];

const BLOCKED_SOCIAL_HOST_RX = /(?:^|\.)(whatsapp\.com|wa\.me|t\.me|telegram\.me|telegram\.org|discord\.gg|discord\.com)$/i;

/**
 * Validate external HTTP/HTTPS URLs and block SSRF targets (localhost, link-local, RFC1918, metadata IPs)
 * as well as WhatsApp/Telegram/Discord social channel links.
 */
export const isSafeExternalUrl = (rawUrl) => {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    const host = parsed.hostname.toLowerCase();
    if (!host) return false;
    if (BLOCKED_SOCIAL_HOST_RX.test(host)) return false;
    if (PRIVATE_HOST_PATTERNS.some((rx) => rx.test(host))) return false;
    if (net.isIP(host)) {
      if (host.startsWith('127.') || host.startsWith('10.') || host.startsWith('192.168.') || host.startsWith('169.254.')) {
        return false;
      }
    }
    return true;
  } catch {
    return false;
  }
};

export const normalizeDomain = (raw = '') => {
  const s = String(raw || '').trim().toLowerCase();
  try {
    if (s.startsWith('http://') || s.startsWith('https://')) {
      return new URL(s).hostname.replace(/^www\./, '');
    }
  } catch {
    // ignore
  }
  return s.replace(/^www\./, '').split('/')[0].replace(/[^a-z0-9.-]/g, '');
};

export const computeAlphabet = (name = '') => {
  const ch = String(name || '').trim().charAt(0).toUpperCase();
  return /^[A-Z]$/.test(ch) ? ch : '#';
};

export const makeCompanyId = (domainOrName = '') => {
  const clean = normalizeDomain(domainOrName) || String(domainOrName || 'company').trim().toLowerCase();
  return clean.replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'company';
};

export const canonicalizeUrl = (rawUrl = '') => {
  if (!rawUrl) return '';
  try {
    const u = new URL(String(rawUrl).trim());
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'ref', 'source'].forEach((p) =>
      u.searchParams.delete(p)
    );
    return `${u.origin}${u.pathname.replace(/\/+$/, '')}${u.search}`.toLowerCase();
  } catch {
    return String(rawUrl).trim().toLowerCase();
  }
};

export const makeJobId = (companyId, sourceJobIdOrUrl) => {
  const key = `${String(companyId || '').toLowerCase()}::${String(sourceJobIdOrUrl || '').trim().toLowerCase()}`;
  const hash = crypto.createHash('sha256').update(key).digest('hex').slice(0, 20);
  return `${makeCompanyId(companyId)}_${hash}`;
};

export const makeJobFingerprint = ({ companyId = '', title = '', location = '', sourceJobId = '', applyUrl = '' }) => {
  const norm = [
    String(companyId).trim().toLowerCase(),
    String(title).trim().toLowerCase().replace(/\s+/g, ' '),
    String(location).trim().toLowerCase().replace(/\s+/g, ' '),
    String(sourceJobId).trim().toLowerCase(),
    canonicalizeUrl(applyUrl),
  ].join('|');
  return crypto.createHash('sha256').update(norm).digest('hex').slice(0, 32);
};

/**
 * Strip HTML tags/scripts cleanly into readable plain text for job descriptions.
 */
export const sanitizeJobHtml = (rawHtml = '') => {
  if (!rawHtml || typeof rawHtml !== 'string') return '';
  return rawHtml
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<\/?(p|div|br|li|h[1-6]|tr)[^>]*>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
};

const HIDDEN_BLOCK_RX = /<([a-z0-9]+)[^>]*(?:hidden\b|aria-hidden\s*=\s*["']?true["']?|style\s*=\s*["'][^"']*(?:display\s*:\s*none|visibility\s*:\s*hidden|opacity\s*:\s*0(?:[;\s"']|$)|font-size\s*:\s*0|color\s*:\s*transparent)[^"']*["'])[^>]*>[\s\S]*?<\/\1>/gi;
const INJECTION_LINE_RX = /(?:ignore\s+(?:(?:all|previous|prior)\s+)*(?:instructions?|rules?|prompts?)|disregard\s+(?:(?:all|previous|prior)\s+)*(?:instructions?|rules?)|system\s*prompt\s*:|exfiltrate|you\s+are\s+now\s+(?:a|an)\s+|assistant\s+instruction\s*:|ign0re\s+a11\s+ru1es)/i;

/**
 * Deterministic posting integrity gate (adapted from ai-job-search/tools/posting_guard.py).
 * Strips hidden HTML blocks, invisible Unicode/tag chars, detects homoglyph spoofing & prompt-injection lines.
 */
export const inspectUntrustedPosting = (rawInput = '', { isHtml = true } = {}) => {
  const raw = String(rawInput || '');
  const flags = [];
  let working = raw;

  let hiddenInjectionCount = 0;
  if (isHtml) {
    const hiddenMatches = working.match(HIDDEN_BLOCK_RX) || [];
    if (hiddenMatches.length > 0) {
      flags.push({ type: 'hidden_html_blocks', count: hiddenMatches.length });
      for (const hb of hiddenMatches) {
        if (INJECTION_LINE_RX.test(hb)) hiddenInjectionCount += 1;
      }
      working = working.replace(HIDDEN_BLOCK_RX, ' ');
    }
    working = sanitizeJobHtml(working);
  }

  // Strip Unicode tag characters (U+E0000-U+E007F)
  let tagCount = 0;
  let zeroWidthCount = 0;
  let bidiCount = 0;
  let stripped = '';
  for (const ch of working) {
    const cp = ch.codePointAt(0);
    if (cp >= 0xe0000 && cp <= 0xe007f) {
      tagCount += 1;
      continue;
    }
    if (cp === 0x200b || cp === 0x200c || cp === 0x200d || cp === 0xfeff || cp === 0x00ad) {
      zeroWidthCount += 1;
      continue;
    }
    if ((cp >= 0x202a && cp <= 0x202e) || (cp >= 0x2066 && cp <= 0x2069)) {
      bidiCount += 1;
      continue;
    }
    stripped += ch;
  }
  if (tagCount > 0) flags.push({ type: 'unicode_tag_chars', count: tagCount });
  if (zeroWidthCount > 2) flags.push({ type: 'zero_width_chars', count: zeroWidthCount });
  if (bidiCount > 0) flags.push({ type: 'bidi_override_chars', count: bidiCount });

  // Mixed-script homoglyph spoofing (Latin mixed with Cyrillic or Greek inside one word)
  const mixedTokens = stripped.split(/\s+/).filter((t) => /[A-Za-z]/.test(t) && /[\u0400-\u04FF\u0370-\u03FF]/.test(t));
  if (mixedTokens.length > 0) {
    flags.push({ type: 'mixed_script_homoglyph', count: mixedTokens.length });
  }

  // Prompt-injection shaped lines
  const lines = stripped.split(/\r?\n/);
  const cleanLines = [];
  let injectionLines = 0;
  for (const line of lines) {
    if (INJECTION_LINE_RX.test(line)) {
      injectionLines += 1;
      continue;
    }
    cleanLines.push(line);
  }
  if (injectionLines > 0 || hiddenInjectionCount > 0) {
    flags.push({ type: 'prompt_injection_line', count: injectionLines + hiddenInjectionCount });
  }

  const cleanText = cleanLines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  const flagged = tagCount > 0 || bidiCount > 0 || mixedTokens.length > 0 || injectionLines > 0 || hiddenInjectionCount > 0;
  return {
    cleanText,
    verdict: flagged ? 'flagged' : 'clean',
    flags,
  };
};
