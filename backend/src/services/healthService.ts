import { getDatabasePool } from '../config/database.js';
import { AppError } from '../utils/AppError.js';
import { getSchemaStatus } from '../database/migrationState.js';
import { DatabaseToolError } from '../utils/databaseErrors.js';

export function getLiveness() {
  return {
    status: 'ok',
    service: 'research-repository-api',
    phase: 3,
    timestamp: new Date().toISOString(),
  };
}

export async function getDatabaseReadiness() {
  try {
    const connection = await getDatabasePool().getConnection();
    try {
      await connection.query({ sql: 'SELECT 1 AS connection_ok', timeout: 3000 });
      const schema = await getSchemaStatus(connection);
      if (!schema.current) throw new AppError(503, 'SCHEMA_NOT_READY', 'Database schema is not ready. Apply the pending migrations.');
      return { status: 'ready', database: 'connected', schema: 'current', migrationVersion: schema.version, timestamp: new Date().toISOString() };
    } finally {
      connection.release();
    }
  } catch (error) {
    if (error instanceof AppError) throw error;
    if (error instanceof DatabaseToolError) throw new AppError(503, 'SCHEMA_NOT_READY', 'Database schema verification failed. Check the migration status.');
    throw new AppError(503, 'DATABASE_UNAVAILABLE', 'Database connection is not ready. Check the server configuration.');
  }
}
