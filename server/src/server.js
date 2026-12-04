import { app } from './app.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { geminiLiveSessionService } from './services/geminiLiveSession.service.js';
import { initRecruitmentScheduler } from './services/recruitment/scanner.service.js';

const server = app.listen(env.PORT, () => {
  logger.info(`SkillVerse AI API Server running in [${env.NODE_ENV}] mode on port ${env.PORT}`);
  logger.info(`Health check endpoint: http://localhost:${env.PORT}/api/v1/health`);
});

server.requestTimeout = 180000;
server.keepAliveTimeout = 65000;

// Attach Gemini Live WebSocket Gateway
geminiLiveSessionService.attach(server);
initRecruitmentScheduler();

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

