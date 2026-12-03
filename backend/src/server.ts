import { createApp } from './app.js';
import { closeDatabasePool } from './config/database.js';
import { env } from './config/env.js';
import { logger } from './utils/logger.js';

const server = createApp().listen(env.PORT, env.HOST, () => {
  logger.info('Research repository API started', { host: env.HOST, port: env.PORT, environment: env.NODE_ENV });
});

server.on('error', (error: NodeJS.ErrnoException) => {
  logger.error('API could not start', { code: error.code });
  process.exitCode = 1;
});

let shuttingDown = false;
function shutdown(signal: string): void {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info('Gracefully shutting down', { signal });
  const timeout = setTimeout(() => process.exit(1), 10_000);
  timeout.unref();
  server.close(() => {
    void closeDatabasePool().then(() => {
      clearTimeout(timeout);
      process.exitCode = 0;
    }).catch(() => {
      logger.error('Database pool shutdown failed');
      process.exitCode = 1;
    });
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
