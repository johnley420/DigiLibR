import mariadb from 'mariadb';
import { env } from '../config/env.js';
import { databaseOptions } from '../config/databaseOptions.js';
import { getMigrationConnection } from '../config/migrationConnection.js';
import { appendOnlyTables, dataTables } from '../database/catalog.js';
import { getSchemaStatus } from '../database/migrationState.js';
import { runMigrations } from './migrationService.js';
import { DatabaseToolError } from '../utils/databaseErrors.js';

export async function setupLocalDatabase(): Promise<number> {
  if (env.NODE_ENV !== 'development' || !['127.0.0.1', 'localhost'].includes(env.DB_HOST)) {
    throw new DatabaseToolError('LOCAL_SETUP_ONLY', 'db:setup is for local development XAMPP only. Provision production accounts through your database administrator.');
  }
  if (!env.DB_PASSWORD || !env.DB_MIGRATION_PASSWORD || env.DB_USER === env.DB_MIGRATION_USER || ['root', 'mysql'].includes(env.DB_USER) || ['root', 'mysql'].includes(env.DB_MIGRATION_USER)) {
    throw new DatabaseToolError('DATABASE_ACCOUNT_CONFIG', 'Set distinct non-root runtime/migration usernames and nonempty passwords in backend/.env.');
  }
  // XAMPP's local administrative credentials are transient, never copied to .env.
  const administrator = await mariadb.createConnection({
    ...databaseOptions, host: env.DB_HOST, port: env.DB_PORT,
    user: process.env.DB_SETUP_USER || 'root', password: process.env.DB_SETUP_PASSWORD || '',
  });
  try {
    // DB_NAME is strictly validated as an identifier; account values use parameters.
    await administrator.query(`CREATE DATABASE IF NOT EXISTS \`${env.DB_NAME}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
    for (const [user, password] of [[env.DB_USER, env.DB_PASSWORD], [env.DB_MIGRATION_USER, env.DB_MIGRATION_PASSWORD]]) {
      await administrator.query('CREATE USER IF NOT EXISTS ?@? IDENTIFIED BY ?', [user, 'localhost', password]);
    }
    // Escape wildcard characters in database-level privilege patterns.
    const privilegeDatabase = env.DB_NAME.replaceAll('_', '\\_');
    await administrator.query(`GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, INDEX, DROP, REFERENCES ON \`${privilegeDatabase}\`.* TO ?@?`, [env.DB_MIGRATION_USER, 'localhost']);
    const migrationConnection = await getMigrationConnection();
    let applied: number;
    try {
      applied = await runMigrations(migrationConnection);
    } finally {
      await migrationConnection.end();
    }
    for (const table of dataTables) {
      const permissions = appendOnlyTables.has(table) ? 'SELECT, INSERT' : 'SELECT, INSERT, UPDATE, DELETE';
      await administrator.query(`GRANT ${permissions} ON \`${env.DB_NAME}\`.\`${table}\` TO ?@?`, [env.DB_USER, 'localhost']);
    }
    await administrator.query(`GRANT SELECT ON \`${env.DB_NAME}\`.schema_migrations TO ?@?`, [env.DB_USER, 'localhost']);
    const runtime = await mariadb.createConnection({ ...databaseOptions, host: env.DB_HOST, port: env.DB_PORT,
      database: env.DB_NAME, user: env.DB_USER, password: env.DB_PASSWORD });
    try {
      if (!(await getSchemaStatus(runtime)).current) {
        throw new DatabaseToolError('RUNTIME_SCHEMA_NOT_READY', 'The runtime account cannot verify the current schema. Check its table grants.');
      }
    } finally {
      await runtime.end();
    }
    return applied;
  } finally {
    await administrator.end();
  }
}
