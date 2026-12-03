import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { DatabaseToolError } from '../utils/databaseErrors.js';

export interface MigrationFile {
  version: number;
  filename: string;
  checksum: string;
  statements: string[];
}

// The SQL directory remains outside dist and must accompany backend deployments.
export const migrationDirectory = fileURLToPath(new URL('../../database/migrations/', import.meta.url));

export async function loadMigrations(): Promise<MigrationFile[]> {
  const filenames = (await readdir(migrationDirectory)).filter((name) => name.endsWith('.sql')).sort();
  if (!filenames.length) throw new DatabaseToolError('MIGRATIONS_MISSING', 'No SQL migration files were found.');
  const migrations: MigrationFile[] = [];
  for (const [index, filename] of filenames.entries()) {
    const match = /^(\d{3})_[a-z0-9_]+\.sql$/.exec(filename);
    if (!match || Number(match[1]) !== index + 1) {
      throw new DatabaseToolError('MIGRATION_SEQUENCE_INVALID', `Invalid migration sequence at ${filename}.`);
    }
    // Normalize line endings so Windows and Linux deployments have the same checksum.
    const sql = (await readFile(new URL(filename, new URL('../../database/migrations/', import.meta.url)), 'utf8')).replace(/\r\n/g, '\n');
    migrations.push({
      version: index + 1,
      filename,
      checksum: createHash('sha256').update(sql).digest('hex'),
      statements: sql.split(/^-- statement-breakpoint\s*$/m).map((statement) => statement.trim()).filter(Boolean),
    });
  }
  return migrations;
}
