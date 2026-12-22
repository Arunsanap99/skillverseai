import './scripts/prepareRecruitmentCatalog.js';
import { app } from './app.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { geminiLiveSessionService } from './services/geminiLiveSession.service.js';
import { initRecruitmentScheduler } from './services/recruitment/scanner.service.js';

const HOST = process.env.HOST || '0.0.0.0';
const server = app.listen(env.PORT, HOST, () => {
  logger.info(`SkillVerse AI API Server running in [${env.NODE_ENV}] mode on ${HOST}:${env.PORT}`);
  logger.info(`Health check endpoint: http://${HOST}:${env.PORT}/api/v1/health`);
});

server.requestTimeout = 180000;
server.keepAliveTimeout = 65000;

// Attach Gemini Live WebSocket Gateway
geminiLiveSessionService.attach(server);
// Defer recruitment scheduler initialization so cold startup and health checks are never blocked
setTimeout(() => {
  initRecruitmentScheduler().catch((err) => {
    logger.warn({ err: err?.message || err }, 'Deferred recruitment scheduler initialization failed');
  });
}, 15000).unref?.();

const handleShutdown = (signal) => {
  logger.info(`Received ${signal}. Shutting down gracefully...`);
  server.close(() => {
    logger.info('HTTP server closed.');
    process.exit(0);
  });

  setTimeout(() => {
    logger.error('Forcefully shutting down server after timeout.');
    process.exit(1);
  }, 10000);
};

process.on('SIGTERM', () => handleShutdown('SIGTERM'));
process.on('SIGINT', () => handleShutdown('SIGINT'));

