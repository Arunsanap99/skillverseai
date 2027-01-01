import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env.js';
import { requestLogger } from './middleware/requestLogger.js';
import { globalRateLimiter } from './middleware/rateLimiter.js';
import { errorHandler } from './middleware/errorHandler.js';
import apiRouter from './routes/index.js';

const app = express();

// Trust exactly one reverse proxy hop (Render edge) so express-rate-limit reads the real client IP
// without allowing arbitrary client-supplied X-Forwarded-For spoofing.
app.set('trust proxy', 1);

// Security headers (configured to allow OAuth popups such as Firebase Google Auth)
app.use(
  helmet({
    crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

export function isAllowedOrigin(origin) {
  if (!origin) return true;
  const configuredOrigins = String(env.CLIENT_ORIGIN || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  const allowedOrigins = [...configuredOrigins, 'http://localhost:5173', 'http://127.0.0.1:5173'];
  const isLocalhostDev =
    env.NODE_ENV !== 'production' && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin);
  return isLocalhostDev || allowedOrigins.includes(origin);
}

// Cross-Origin Resource Sharing
app.use(
  cors({
    origin: (origin, callback) => {
      if (isAllowedOrigin(origin)) {
        return callback(null, true);
      }
      const corsErr = new Error(`Origin ${origin} not allowed by CORS`);
      corsErr.statusCode = 403;
      corsErr.code = 'CORS_FORBIDDEN';
      return callback(corsErr);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Range'],
    exposedHeaders: ['Content-Range', 'Accept-Ranges', 'Content-Length', 'X-TTS-Provider'],
  })
);

// Body parsing with limits
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Logging & Rate Limiting
app.use(requestLogger);
app.use('/api', globalRateLimiter);

// API Version 1 Gateway
app.use('/api/v1', apiRouter);

// 404 Route Handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: {
      message: `Cannot ${req.method} ${req.path}`,
      code: 'ROUTE_NOT_FOUND',
    },
  });
});

// Centralized error handling
app.use(errorHandler);

export { app };

