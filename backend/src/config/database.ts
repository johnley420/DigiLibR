import mariadb from 'mariadb';
import type { Pool, PoolConnection } from 'mariadb';
import { env } from './env.js';
import { databaseOptions } from './databaseOptions.js';

let pool: Pool | undefined;

export function getDatabasePool(): Pool {
  pool ??= mariadb.createPool({
    ...databaseOptions,
    host: env.DB_HOST,
    port: env.DB_PORT,
    database: env.DB_NAME,
    user: env.DB_USER,
    password: env.DB_PASSWORD,
    connectionLimit: env.DB_CONNECTION_LIMIT,
    minimumIdle: 0,
    acquireTimeout: 6000,
    idleTimeout: 60,
  });
  return pool;
}

export async function withTransaction<T>(operation: (connection: PoolConnection) => Promise<T>): Promise<T> {
  const connection = await getDatabasePool().getConnection();
  try {
    await connection.beginTransaction();
    const result = await operation(connection);
    await connection.commit();
    return result;
  } catch (error) {
    try {
      await connection.rollback();
    } catch {
      // A disconnected transaction cannot safely be returned to the pool.
      connection.destroy();
    }
    throw error;
  } finally {
    connection.release();
  }
}

export async function closeDatabasePool(): Promise<void> {
  if (!pool) return;
  await pool.end();
  pool = undefined;
}
