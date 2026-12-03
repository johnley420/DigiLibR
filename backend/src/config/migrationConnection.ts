import mariadb from 'mariadb';
import { env } from './env.js';
import { databaseOptions } from './databaseOptions.js';
import { DatabaseToolError } from '../utils/databaseErrors.js';

export async function getMigrationConnection() {
  if (!env.DB_MIGRATION_PASSWORD || env.DB_MIGRATION_USER === env.DB_USER) {
    throw new DatabaseToolError('MIGRATION_CONFIG_REQUIRED', 'Configure a separate migration account and password. For local XAMPP, run npm run db:setup.');
  }
  return mariadb.createConnection({
    ...databaseOptions,
    host: env.DB_HOST,
    port: env.DB_PORT,
    database: env.DB_NAME,
    user: env.DB_MIGRATION_USER,
    password: env.DB_MIGRATION_PASSWORD,
  });
}
