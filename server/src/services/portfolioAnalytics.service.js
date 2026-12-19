/**
 * SkillVerse AI — Portfolio Analytics Service (Phase 3)
 *
 * Privacy-conscious analytics for public portfolios:
 * - Page views, project clicks, GitHub clicks, resume downloads
 * - Unique visitors via hashed IP + user agent (no cookies, no PII stored)
 * - Bot detection via user-agent patterns
 * - Per-IP rate limiting to prevent abuse
 * - Event validation (allowed event types, required fields)
 * - Aggregation queries for the analytics dashboard
 *
 * All data is stored server-side in Firestore under `portfolioAnalyticsEvents`.
 * No personal information is ever stored — only hashed visitor IDs and event metadata.
 */

import { db, isFirebaseInitialized } from '../config/firebase.js';
import { logger } from '../config/logger.js';
import { createHash } from 'crypto';

const EVENTS_COLLECTION = 'portfolioAnalyticsEvents';

const ALLOWED_EVENT_TYPES = new Set([
  'page_view',
  'project_click',
  'github_click',
  'resume_download',
]);

const BOT_PATTERNS = [
  /bot/i, /crawl/i, /spider/i, /slurp/i, /bingbot/i, /googlebot/i,
  /yahoo! slurp/i, /duckduckgo/i, /facebookexternalhit/i, /twitterbot/i,
  /linkedinbot/i, /whatsapp/i, /telegram/i, /discordbot/i, /curl/i,
  /wget/i, /python-requests/i, /node-fetch/i, /axios/i, /httpclient/i,
  /headless/i, /phantom/i, /puppeteer/i, /playwright/i, /selenium/i,
];

// In-memory rate limiter: visitorHash -> { count, resetAt }
// Simple sliding window without external deps
const rateLimitMap = new Map();
const RATE_LIMIT_WINDOW_MS = 60 * 1000; // 1 minute
const RATE_LIMIT_MAX_EVENTS = 30; // max events per visitor per minute

const requireFirestore = () => isFirebaseInitialized && Boolean(db);

const hashVisitorId = (ip, userAgent) => {
  const raw = `${ip || 'unknown'}|${userAgent || 'unknown'}`;
  return createHash('sha256').update(raw).digest('hex').slice(0, 32);
};

const isBot = (userAgent) => {
  if (!userAgent) return true;
  return BOT_PATTERNS.some((pattern) => pattern.test(userAgent));
};

const isRateLimited = (visitorHash) => {
  const now = Date.now();
  const record = rateLimitMap.get(visitorHash);
  if (!record) return false;
  if (now > record.resetAt) {
    rateLimitMap.delete(visitorHash);
    return false;
  }
  return record.count >= RATE_LIMIT_MAX_EVENTS;
};

const recordRateLimit = (visitorHash) => {
  const now = Date.now();
  const record = rateLimitMap.get(visitorHash) || { count: 0, resetAt: now + RATE_LIMIT_WINDOW_MS };
  record.count += 1;
  rateLimitMap.set(visitorHash, record);
};

const validateEvent = (event) => {
  const errors = [];
  if (!event.portfolioId || typeof event.portfolioId !== 'string') {
    errors.push('portfolioId is required');
  }
  if (!event.eventType || !ALLOWED_EVENT_TYPES.has(event.eventType)) {
    errors.push(`eventType must be one of: ${[...ALLOWED_EVENT_TYPES].join(', ')}`);
  }
  if (!event.ip || typeof event.ip !== 'string') {
    errors.push('ip is required');
  }
  if (!event.userAgent || typeof event.userAgent !== 'string') {
    errors.push('userAgent is required');
  }
  return { valid: errors.length === 0, errors };
};

export const portfolioAnalyticsService = {
  /**
   * Record an analytics event. Returns { success, skipped, reason? }.
   * Skips bots and rate-limited visitors silently.
   */
  async recordEvent(event) {
    if (!requireFirestore()) {
      return { success: false, skipped: true, reason: 'firestore_unavailable' };
    }

    const validation = validateEvent(event);
    if (!validation.valid) {
      logger.warn({ errors: validation.errors }, 'Invalid analytics event');
      return { success: false, skipped: true, reason: 'validation_error' };
    }

    const visitorHash = hashVisitorId(event.ip, event.userAgent);

    // Skip bots
    if (isBot(event.userAgent)) {
      return { success: false, skipped: true, reason: 'bot' };
    }

    // Rate limit per visitor
    if (isRateLimited(visitorHash)) {
      return { success: false, skipped: true, reason: 'rate_limited' };
    }
    recordRateLimit(visitorHash);

    try {
      const now = new Date().toISOString();
      const docPayload = {
        portfolioId: event.portfolioId,
        snapshotId: event.snapshotId || null,
        eventType: event.eventType,
        visitorHash,
        ipHash: createHash('sha256').update(event.ip || '').digest('hex').slice(0, 16),
        userAgentHash: createHash('sha256').update(event.userAgent || '').digest('hex').slice(0, 16),
        referrer: event.referrer || '',
        path: event.path || '',
        timestamp: now,
        createdAt: now,
      };

      await db.collection(EVENTS_COLLECTION).add(docPayload);
      return { success: true };
    } catch (error) {
      logger.error({ err: error }, 'recordEvent failed');
      return { success: false, skipped: true, reason: 'storage_error' };
    }
  },

  /**
   * Get aggregated stats for a portfolio.
   * Returns total views, unique visitors, event breakdown, daily series.
   */
  async getStats(portfolioId, dateFrom, dateTo) {
    if (!requireFirestore()) {
      return null;
    }

    try {
      let query = db.collection(EVENTS_COLLECTION).where('portfolioId', '==', portfolioId);

      if (dateFrom) query = query.where('timestamp', '>=', dateFrom);
      if (dateTo) query = query.where('timestamp', '<=', dateTo);

      const snapshot = await query.get();
      const events = snapshot.docs.map((d) => d.data());

      const totalViews = events.filter((e) => e.eventType === 'page_view').length;
      const uniqueVisitors = new Set(events.filter((e) => e.eventType === 'page_view').map((e) => e.visitorHash)).size;
      const projectClicks = events.filter((e) => e.eventType === 'project_click').length;
      const githubClicks = events.filter((e) => e.eventType === 'github_click').length;
      const resumeDownloads = events.filter((e) => e.eventType === 'resume_download').length;

      // Daily series for last 30 days
      const dailyMap = {};
      events.forEach((e) => {
        const day = e.timestamp?.slice(0, 10) || new Date().toISOString().slice(0, 10);
        if (!dailyMap[day]) dailyMap[day] = { views: 0, visitors: new Set() };
        dailyMap[day].views += 1;
        if (e.eventType === 'page_view') dailyMap[day].visitors.add(e.visitorHash);
      });

      const dailySeries = Object.entries(dailyMap)
        .map(([day, data]) => ({
          date: day,
          views: data.views,
          uniqueVisitors: data.visitors.size,
        }))
        .sort((a, b) => a.date.localeCompare(b.date));

      return {
        totalViews,
        uniqueVisitors,
        projectClicks,
        githubClicks,
        resumeDownloads,
        totalEvents: events.length,
        dailySeries,
      };
    } catch (error) {
      logger.error({ err: error, portfolioId }, 'getStats failed');
      return null;
    }
  },

  /**
   * Get recent events for a portfolio (for the activity log).
   */
  async getRecentEvents(portfolioId, limit = 50) {
    if (!requireFirestore()) {
      return [];
    }

    try {
      const snapshot = await db.collection(EVENTS_COLLECTION)
        .where('portfolioId', '==', portfolioId)
        .orderBy('createdAt', 'desc')
        .limit(limit)
        .get();

      return snapshot.docs.map((d) => ({
        id: d.id,
        ...d.data(),
      }));
    } catch (error) {
      logger.error({ err: error, portfolioId }, 'getRecentEvents failed');
      return [];
    }
  },
};

export default portfolioAnalyticsService;
