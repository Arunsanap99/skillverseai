import { logger } from '../config/logger.js';
import { env } from '../config/env.js';

export const errorHandler = (err, req, res, _next) => {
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

