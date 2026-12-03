import { closeDatabasePool } from '../config/database.js';
import { getDatabaseReadiness } from '../services/healthService.js';
import { logger } from '../utils/logger.js';
import { AppError } from '../utils/AppError.js';

try {
  const readiness = await getDatabaseReadiness();
  logger.info('MariaDB connection and schema verified', readiness);
} catch (error) {
  logger.error(error instanceof AppError ? error.message : 'Database verification failed. Check XAMPP and backend/.env.', {
    code: error instanceof AppError ? error.code : 'DATABASE_CHECK_FAILED',
  });
  process.exitCode = 1;
} finally {
  await closeDatabasePool();
}
