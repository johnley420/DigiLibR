import type { Connection } from 'mariadb';
import { loadMigrations } from './migrationFiles.js';
import type { MigrationFile } from './migrationFiles.js';
import { requiredTables } from './catalog.js';
import { DatabaseToolError } from '../utils/databaseErrors.js';

export interface MigrationRecord {
  version: number;
  filename: string;
  checksum: string;
  status: 'APPLYING' | 'APPLIED' | 'FAILED';
  completed_statements: number;
  applied_at: string | null;
}

export function validateMigrationHistory(files: MigrationFile[], records: MigrationRecord[]): void {
  for (const [index, record] of records.entries()) {
    const file = files.find((migration) => migration.version === record.version);
    if (!file || record.version !== index + 1) throw new DatabaseToolError('MIGRATION_HISTORY_INVALID', 'Database migration history does not match this application version.');
    if (file.checksum !== record.checksum || file.filename !== record.filename) {
      throw new DatabaseToolError('MIGRATION_CHECKSUM_MISMATCH', `Applied migration ${record.version} has changed. Restore the original file; use a new migration for changes.`);
    }
    if (record.status !== 'APPLIED' || record.completed_statements !== file.statements.length) {
      throw new DatabaseToolError('MIGRATION_INCOMPLETE', `Migration ${record.version} is incomplete. Inspect the migration ledger and schema before manual recovery.`);
    }
  }
}

export async function readMigrationRecords(connection: Connection): Promise<MigrationRecord[]> {
  return connection.query<MigrationRecord[]>(
    'SELECT version, filename, checksum, status, completed_statements, applied_at FROM schema_migrations ORDER BY version',
  );
}

export async function getSchemaStatus(connection: Connection) {
  const migrations = await loadMigrations();
  const tables = await connection.query<{ name: string; engine: string }[]>(
    'SELECT TABLE_NAME AS name, ENGINE AS engine FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE()',
  );
  const missingTables = requiredTables.filter((name) => !tables.some((table) => table.name === name && table.engine === 'InnoDB'));
  const records = tables.some((table) => table.name === 'schema_migrations') ? await readMigrationRecords(connection) : [];
  validateMigrationHistory(migrations, records);
  const pending = migrations.filter((file) => !records.some((record) => record.version === file.version)).map((file) => file.filename);
  return {
    current: pending.length === 0 && missingTables.length === 0,
    version: records.at(-1)?.version ?? 0,
    expectedVersion: migrations.at(-1)!.version,
    applied: records.map((record) => ({ version: record.version, filename: record.filename, appliedAt: record.applied_at })),
    pending,
    missingTables,
  };
}
