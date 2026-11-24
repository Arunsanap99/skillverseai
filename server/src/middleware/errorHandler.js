import { logger } from '../config/logger.js';
import { env } from '../config/env.js';

export const errorHandler = (err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  const message = err.message || 'Internal Server Error';
  const code = err.code || 'INTERNAL_ERROR';

  logger.error(
    {
      err: {
        message: err.message,
        stack: env.NODE_ENV === 'production' ? undefined : err.stack,
        code,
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
      ...(env.NODE_ENV !== 'production' && { stack: err.stack }),
    },
  });
};

