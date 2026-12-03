import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadMigrations } from '../src/database/migrationFiles.js';
import { validateMigrationHistory } from '../src/database/migrationState.js';
import type { MigrationRecord } from '../src/database/migrationState.js';

test('migration integrity checks reject changed files, interrupted DDL, and unknown versions', async () => {
  const files = await loadMigrations();
  const records: MigrationRecord[] = files.map((file) => ({ ...file, status: 'APPLIED', completed_statements: file.statements.length, applied_at: '2026-01-01 00:00:00.000' }));
  assert.doesNotThrow(() => validateMigrationHistory(files, records));
  assert.throws(() => validateMigrationHistory(files, [{ ...records[0]!, checksum: 'changed' }]), { code: 'MIGRATION_CHECKSUM_MISMATCH' });
  for (const status of ['APPLYING', 'FAILED'] as const) {
    assert.throws(() => validateMigrationHistory(files, [{ ...records[0]!, status }]), { code: 'MIGRATION_INCOMPLETE' });
  }
  assert.throws(() => validateMigrationHistory(files, [{ ...records[0]!, completed_statements: 0 }]), { code: 'MIGRATION_INCOMPLETE' });
  assert.throws(() => validateMigrationHistory(files, [{ ...records[0]!, version: 99 }]), { code: 'MIGRATION_HISTORY_INVALID' });
  assert.throws(() => validateMigrationHistory(files, [records[1]!]), { code: 'MIGRATION_HISTORY_INVALID' });
});
