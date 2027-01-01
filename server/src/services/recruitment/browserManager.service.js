import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { chromium } from 'playwright';
import { logger } from '../../config/logger.js';
import { isSafeExternalUrl } from './security.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SESSIONS_DIR = path.resolve(__dirname, '../../data/browser_sessions');

const MAX_CONCURRENT_TASKS = Math.max(1, Math.min(4, Number(process.env.MAX_BROWSER_CONCURRENCY || 3)));
const BLOCKED_RESOURCE_TYPES = new Set(['image', 'media', 'font']);
const BLOCKED_TRACKER_RE = /(google-analytics\.com|googletagmanager\.com|doubleclick\.net|facebook\.net|hotjar\.com|clarity\.ms|segment\.io)/i;

// Derive AES-256-GCM key from env or CSPRNG per runtime (never stored plaintext)
const SESSION_KEY = process.env.BROWSER_SESSION_SECRET
  ? crypto.createHash('sha256').update(String(process.env.BROWSER_SESSION_SECRET)).digest()
  : crypto.randomBytes(32);

let sharedHeadlessBrowser = null;
let activeTaskCount = 0;
const waitQueue = [];
const taskControls = new Map();

const acquireSlot = async (taskId) => {
  if (activeTaskCount < MAX_CONCURRENT_TASKS) {
    activeTaskCount += 1;
    return;
  }
  await new Promise((resolve) => waitQueue.push({ resolve, taskId }));
  activeTaskCount += 1;
};

const releaseSlot = () => {
  activeTaskCount = Math.max(0, activeTaskCount - 1);
  if (waitQueue.length > 0 && activeTaskCount < MAX_CONCURRENT_TASKS) {
    const next = waitQueue.shift();
    next?.resolve();
  }
};

export const encryptSessionState = (stateObj) => {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', SESSION_KEY, iv);
  const plaintext = Buffer.from(JSON.stringify(stateObj || {}), 'utf8');
  const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, encrypted]).toString('base64');
};

export const decryptSessionState = (payloadB64) => {
  if (!payloadB64 || typeof payloadB64 !== 'string') return null;
  try {
    const raw = Buffer.from(payloadB64, 'base64');
    if (raw.length < 28) return null;
    const iv = raw.subarray(0, 12);
    const tag = raw.subarray(12, 28);
    const data = raw.subarray(28);
    const decipher = crypto.createDecipheriv('aes-256-gcm', SESSION_KEY, iv);
    decipher.setAuthTag(tag);
    const out = Buffer.concat([decipher.update(data), decipher.final()]);
    return JSON.parse(out.toString('utf8'));
  } catch {
    return null;
  }
};

const getSessionFilePath = (sourceId) => {
  const safeId = String(sourceId || 'default').replace(/[^a-z0-9_-]/gi, '_');
  return path.join(SESSIONS_DIR, `${safeId}.enc`);
};

export const saveEncryptedBrowserSession = (sourceId, storageState) => {
  if (!storageState) return false;
  // Strip any accidental credential/password fields; retain cookies & non-sensitive localStorage only
  const sanitized = {
    cookies: Array.isArray(storageState.cookies) ? storageState.cookies : [],
    origins: Array.isArray(storageState.origins)
      ? storageState.origins.map((o) => ({
          origin: o.origin,
          localStorage: (o.localStorage || []).filter((kv) => !/password|otp|pin|secret/i.test(kv.name)),
        }))
      : [],
    savedAt: new Date().toISOString(),
  };
  fs.mkdirSync(SESSIONS_DIR, { recursive: true });
  fs.writeFileSync(getSessionFilePath(sourceId), encryptSessionState(sanitized), 'utf8');
  return true;
};

export const loadEncryptedBrowserSession = (sourceId) => {
  const filePath = getSessionFilePath(sourceId);
  if (!fs.existsSync(filePath)) return null;
  const raw = fs.readFileSync(filePath, 'utf8');
  return decryptSessionState(raw);
};

export const getBrowserSessionStatus = (sourceId) => {
  const state = loadEncryptedBrowserSession(sourceId);
  if (!state) return { sourceId, hasSession: false, expired: true, savedAt: null };
  const nowSec = Date.now() / 1000;
  const cookies = Array.isArray(state.cookies) ? state.cookies : [];
  const hasValidCookie = cookies.some((c) => !c.expires || c.expires === -1 || c.expires > nowSec);
  return {
    sourceId,
    hasSession: cookies.length > 0,
    expired: !hasValidCookie,
    cookieCount: cookies.length,
    savedAt: state.savedAt || null,
  };
};

export const setBrowserTaskControl = (taskId, action) => {
  const state = taskControls.get(taskId) || { paused: false, cancelled: false };
  if (action === 'pause') state.paused = true;
  if (action === 'resume') state.paused = false;
  if (action === 'cancel') state.cancelled = true;
  taskControls.set(taskId, state);
  return state;
};

export const isPlaywrightBrowserAvailable = () => {
  if (process.env.PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD === '1') return false;
  try {
    const execPath = chromium.executablePath();
    return Boolean(execPath && fs.existsSync(execPath));
  } catch {
    return false;
  }
};

const getSharedBrowser = async ({ headless = true } = {}) => {
  if (!isPlaywrightBrowserAvailable()) {
    const err = new Error('Playwright Chromium executable is not installed on this runtime.');
    err.code = 'BROWSER_UNAVAILABLE';
    throw err;
  }
  if (!headless) {
    return chromium.launch({ headless: false });
  }
  if (sharedHeadlessBrowser && sharedHeadlessBrowser.isConnected()) {
    return sharedHeadlessBrowser;
  }
  sharedHeadlessBrowser = await chromium.launch({ headless: true });
  return sharedHeadlessBrowser;
};

export const closeSharedBrowser = async () => {
  if (sharedHeadlessBrowser) {
    try {
      await sharedHeadlessBrowser.close();
    } catch {
      // ignore
    }
    sharedHeadlessBrowser = null;
  }
};

/**
 * Run an authorized browser task inside an isolated persistent-cookie context with
 * max 2 concurrent slots, exponential backoff, crash recovery, SSRF route guard, and cleanup.
 */
export const runWithBrowserContext = async ({
  sourceId = 'default',
  taskId = `task_${Date.now()}`,
  headless = true,
  maxRetries = 2,
  persistSession = true,
  fn,
}) => {
  await acquireSlot(taskId);
  let lastErr;
  try {
    for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
      const ctrlState = taskControls.get(taskId);
      if (ctrlState?.cancelled) {
        throw new Error(`Browser task ${taskId} cancelled`);
      }
      while (taskControls.get(taskId)?.paused) {
        await new Promise((r) => setTimeout(r, 400));
      }

      let browser = null;
      let context = null;
      try {
        browser = await getSharedBrowser({ headless });
        const savedState = persistSession ? loadEncryptedBrowserSession(sourceId) : null;
        context = await browser.newContext({
          viewport: { width: 1280, height: 800 },
          userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
          ...(savedState ? { storageState: savedState } : {}),
        });

        // Block private/SSRF requests + heavy non-essential assets (images, media, fonts, trackers) for faster scans
        await context.route('**/*', (route) => {
          const req = route.request();
          const reqUrl = req.url();
          if (reqUrl.startsWith('http://') || reqUrl.startsWith('https://')) {
            if (!isSafeExternalUrl(reqUrl)) {
              return route.abort();
            }
            if (BLOCKED_RESOURCE_TYPES.has(req.resourceType()) || BLOCKED_TRACKER_RE.test(reqUrl)) {
              return route.abort();
            }
          }
          return route.continue();
        });

        const result = await fn(context, {
          isCancelled: () => Boolean(taskControls.get(taskId)?.cancelled),
          waitIfPaused: async () => {
            while (taskControls.get(taskId)?.paused) {
              await new Promise((r) => setTimeout(r, 400));
            }
          },
        });

        if (persistSession) {
          const nextState = await context.storageState().catch(() => null);
          if (nextState) saveEncryptedBrowserSession(sourceId, nextState);
        }
        return result;
      } catch (err) {
        lastErr = err;
        if (err?.code === 'BROWSER_UNAVAILABLE' || /Executable doesn't exist/i.test(String(err?.message || ''))) {
          const cleanErr = new Error('Playwright Chromium executable is not installed on this runtime.');
          cleanErr.code = 'BROWSER_UNAVAILABLE';
          throw cleanErr;
        }
        logger.warn({ sourceId, attempt: attempt + 1, err: err.message }, '[BrowserManager] Task attempt failed');
        if (!headless && browser) {
          await browser.close().catch(() => {});
        } else if (sharedHeadlessBrowser && !sharedHeadlessBrowser.isConnected()) {
          sharedHeadlessBrowser = null;
        }
        if (attempt < maxRetries) {
          const backoffMs = Math.min(8000, 750 * 2 ** attempt);
          await new Promise((r) => setTimeout(r, backoffMs));
        }
      } finally {
        if (context) {
          await context.close().catch(() => {});
        }
        if (!headless && browser) {
          await browser.close().catch(() => {});
        }
      }
    }
    throw lastErr;
  } finally {
    taskControls.delete(taskId);
    releaseSlot();
  }
};

export const getBrowserManagerStats = () => ({
  maxConcurrentTasks: MAX_CONCURRENT_TASKS,
  activeTasks: activeTaskCount,
  queuedTasks: waitQueue.length,
  sharedBrowserConnected: Boolean(sharedHeadlessBrowser?.isConnected()),
});
