import { getMigrationConnection } from '../config/migrationConnection.js';
import { getSchemaStatus } from '../database/migrationState.js';
import { databaseErrorCode, databaseErrorMessage } from '../utils/databaseErrors.js';
import { logger } from '../utils/logger.js';

try {
  const connection = await getMigrationConnection();
  try {
    const status = await getSchemaStatus(connection);
    for (const applied of status.applied) logger.info('Applied migration', { version: applied.version, filename: applied.filename, appliedAt: applied.appliedAt ?? undefined });
    logger.info('Schema status', { current: status.current, version: status.version, expectedVersion: status.expectedVersion, pending: status.pending.join(', '), missingTables: status.missingTables.join(', ') });
    if (!status.current) process.exitCode = 1;
  } finally {
    await connection.end();
  }
} catch (error) {
  logger.error(databaseErrorMessage(error), { code: databaseErrorCode(error) });
  process.exitCode = 1;
}
