import { randomBytes } from 'node:crypto';
import { access, readFile, writeFile } from 'node:fs/promises';
import { logger } from '../utils/logger.js';
import { databaseErrorCode, databaseErrorMessage } from '../utils/databaseErrors.js';

async function prepareEnvironment(): Promise<void> {
  const environmentUrl = new URL('../../.env', import.meta.url);
  try {
    await access(environmentUrl);
    return; // Existing user configuration is never overwritten.
  } catch (error) {
    if (!(error && typeof error === 'object' && 'code' in error && error.code === 'ENOENT')) throw error;
  }
  const template = await readFile(new URL('../../.env.example', import.meta.url), 'utf8');
  const content = template
    .replace(/^DB_PASSWORD=.*$/m, `DB_PASSWORD=${randomBytes(32).toString('hex')}`)
    .replace(/^DB_MIGRATION_PASSWORD=.*$/m, `DB_MIGRATION_PASSWORD=${randomBytes(32).toString('hex')}`);
  await writeFile(environmentUrl, content, { flag: 'wx', mode: 0o600 });
  logger.info('Created backend/.env with generated local database passwords. Credentials are not printed.');
}

try {
  await prepareEnvironment();
  // Read configuration only after the local environment has been created.
  const { setupLocalDatabase } = await import('../services/databaseSetupService.js');
  const applied = await setupLocalDatabase();
  logger.info('Local database setup complete', { migrationsApplied: applied });
} catch (error) {
  logger.error(databaseErrorMessage(error), { code: databaseErrorCode(error) });
  process.exitCode = 1;
}
