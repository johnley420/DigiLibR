import { getMigrationConnection } from '../config/migrationConnection.js';
import { runMigrations } from '../services/migrationService.js';
import { databaseErrorCode, databaseErrorMessage } from '../utils/databaseErrors.js';
import { logger } from '../utils/logger.js';

try {
  const connection = await getMigrationConnection();
  try {
    logger.info('Migration run complete', { migrationsApplied: await runMigrations(connection) });
  } finally {
    await connection.end();
  }
} catch (error) {
  logger.error(databaseErrorMessage(error), { code: databaseErrorCode(error) });
  process.exitCode = 1;
}
