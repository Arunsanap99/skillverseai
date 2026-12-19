/**
 * SkillVerse AI — Analytics Controller (Phase 3)
 *
 * Public event recording (no auth) and owner-only stats retrieval.
 * Rate limiting and bot filtering happen in portfolioAnalyticsService.
 */

import { portfolioAnalyticsService } from '../services/portfolioAnalytics.service.js';
import { logger } from '../config/logger.js';
import { authenticate } from '../middleware/authenticate.js';

const requireAuth = (handler) => (req, res) => authenticate(req, res, () => handler(req, res));

/**
 * POST /api/v1/analytics/event — Record an analytics event (no auth).
 * Body: { portfolioId, eventType, ip, userAgent, snapshotId?, referrer?, path? }
 */
export const recordEvent = async (req, res) => {
  try {
    const { portfolioId, eventType, snapshotId, ip, userAgent, referrer, path } = req.body || {};
    const result = await portfolioAnalyticsService.recordEvent({
      portfolioId,
      eventType,
      snapshotId,
      ip: ip || req.ip || req.connection?.remoteAddress || 'unknown',
      userAgent: userAgent || req.get('User-Agent') || '',
      referrer: referrer || req.get('Referer') || '',
      path: path || req.path,
    });

    if (result.skipped && result.reason === 'validation_error') {
      return res.status(400).json({ success: false, error: { message: 'Invalid analytics event.' } });
    }

    if (result.skipped) {
      return res.status(200).json({ success: true, skipped: true, reason: result.reason });
    }

    if (!result.success) {
      return res.status(500).json({ success: false, error: { message: 'Failed to record event.' } });
    }

    return res.status(200).json({ success: true });
  } catch (error) {
    logger.error({ err: error }, 'recordEvent controller failed');
    return res.status(500).json({ success: false, error: { message: 'Failed to record event.' } });
  }
};

/**
 * GET /api/v1/analytics/portfolio/:id/stats — Get stats for a portfolio (owner only).
 */
export const getStats = async (req, res) => {
  try {
    const { id } = req.params;
    const { dateFrom, dateTo } = req.query || {};
    const stats = await portfolioAnalyticsService.getStats(id, dateFrom, dateTo);
    if (stats === null) {
      return res.status(503).json({ success: false, error: { message: 'Analytics unavailable.' } });
    }
    return res.status(200).json({ success: true, data: stats });
  } catch (error) {
    logger.error({ err: error }, 'getStats controller failed');
    return res.status(500).json({ success: false, error: { message: 'Failed to load stats.' } });
  }
};

/**
 * GET /api/v1/analytics/portfolio/:id/events — Get recent events (owner only).
 */
export const getRecentEvents = async (req, res) => {
  try {
    const { id } = req.params;
    const limit = Math.min(parseInt(req.query.limit, 10) || 50, 100);
    const events = await portfolioAnalyticsService.getRecentEvents(id, limit);
    return res.status(200).json({ success: true, data: { events } });
  } catch (error) {
    logger.error({ err: error }, 'getRecentEvents controller failed');
    return res.status(500).json({ success: false, error: { message: 'Failed to load events.' } });
  }
};
