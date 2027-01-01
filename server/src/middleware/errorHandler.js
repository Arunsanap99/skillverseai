import { logger } from '../config/logger.js';
import { env } from '../config/env.js';

function applyTrustedCorsHeaders(req, res) {
  const origin = req.headers?.origin;
  if (!origin || res.getHeader('Access-Control-Allow-Origin')) return;
  const configuredOrigins = String(env.CLIENT_ORIGIN || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  const allowedOrigins = [...configuredOrigins, 'http://localhost:5173', 'http://127.0.0.1:5173'];
  const isLocalhostDev =
    env.NODE_ENV !== 'production' && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin);
  if (isLocalhostDev || allowedOrigins.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.append('Vary', 'Origin');
  }
}

export const errorHandler = (err, req, res, _next) => {
  applyTrustedCorsHeaders(req, res);
  const isParseError = err.type === 'entity.parse.failed' || err instanceof SyntaxError;
  const statusCode = err.statusCode || err.status || (isParseError ? 400 : 500);
  const code = err.code || (isParseError ? 'INVALID_JSON' : 'INTERNAL_ERROR');
  const message = isParseError
    ? 'Invalid JSON request payload.'
    : statusCode >= 500
      ? 'Something went wrong on the server. Please try again shortly.'
      : err.message || 'Request failed.';

  logger.error(
    {
      err: {
        message: err.message,
        stack: env.NODE_ENV === 'production' ? undefined : err.stack,
        code,
        statusCode,
        details: err.details,
      },
      url: req.originalUrl,
      method: req.method,
    },
    'Request error occurred'
  );

  return res.status(statusCode).json({
    success: false,
    error: {
      message,
      code,
      details: err.details || null,
    },
  });
};

