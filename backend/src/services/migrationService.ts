import { createHash } from 'node:crypto';
import type { Connection } from 'mariadb';
import { loadMigrations } from '../database/migrationFiles.js';
import { readMigrationRecords, validateMigrationHistory } from '../database/migrationState.js';
import { DatabaseToolError, databaseErrorCode } from '../utils/databaseErrors.js';
import { logger } from '../utils/logger.js';

const createLedgerSql = `CREATE TABLE IF NOT EXISTS schema_migrations (
  version INT UNSIGNED NOT NULL,
  filename VARCHAR(150) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  checksum CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  status ENUM('APPLYING', 'APPLIED', 'FAILED') NOT NULL,
  completed_statements INT UNSIGNED NOT NULL DEFAULT 0,
  error_code VARCHAR(100) NULL,
  started_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  applied_at DATETIME(3) NULL,
  duration_ms INT UNSIGNED NULL,
  PRIMARY KEY (version),
  UNIQUE KEY uq_migrations_filename (filename)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`;

export async function runMigrations(connection: Connection): Promise<number> {
  const databases = await connection.query<{ name: string }[]>('SELECT DATABASE() AS name');
  const lockName = `digilibr:migrate:${createHash('sha256').update(databases[0]!.name).digest('hex').slice(0, 40)}`;
  const locks = await connection.query<{ acquired: number | null }[]>('SELECT GET_LOCK(?, 10) AS acquired', [lockName]);
  if (Number(locks[0]?.acquired) !== 1) throw new DatabaseToolError('MIGRATION_LOCKED', 'Another migration process holds the database lock.');
  let applied = 0;
  try {
    const files = await loadMigrations();
    await connection.query(createLedgerSql);
    const records = await readMigrationRecords(connection);
    validateMigrationHistory(files, records);
    for (const file of files.filter((migration) => !records.some((record) => record.version === migration.version))) {
      const startedAt = performance.now();
      await connection.query('INSERT INTO schema_migrations (version, filename, checksum, status) VALUES (?, ?, ?, ?)',
        [file.version, file.filename, file.checksum, 'APPLYING']);
      try {
        for (const [index, statement] of file.statements.entries()) {
          await connection.query(statement);
          await connection.query('UPDATE schema_migrations SET completed_statements = ? WHERE version = ?', [index + 1, file.version]);
        }
        await connection.query("UPDATE schema_migrations SET status = 'APPLIED', applied_at = UTC_TIMESTAMP(3), duration_ms = ? WHERE version = ?",
          [Math.round(performance.now() - startedAt), file.version]);
        applied += 1;
        logger.info('Migration applied', { version: file.version, filename: file.filename });
      } catch (error) {
        // DDL implicitly commits in MariaDB. Record partial progress instead of
        // falsely reporting a rollback or silently replaying a half-applied file.
        try {
          await connection.query("UPDATE schema_migrations SET status = 'FAILED', error_code = ? WHERE version = ?", [databaseErrorCode(error), file.version]);
        } catch { /* A dropped connection leaves the durable APPLYING marker. */ }
        throw new DatabaseToolError(databaseErrorCode(error), `Migration ${file.filename} failed. Check its ledger entry; automatic replay is blocked.`);
      }
    }
    return applied;
  } finally {
    await connection.query('SELECT RELEASE_LOCK(?)', [lockName]);
  }
}
