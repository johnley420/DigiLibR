import { randomBytes, randomInt } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import dotenv from 'dotenv';
import { logger } from '../utils/logger.js';

try {
  const path = new URL('../../.env', import.meta.url);
  let content = await readFile(path, 'utf8');
  const values = dotenv.parse(content);
  if ((process.env.NODE_ENV || values.NODE_ENV || 'development') !== 'development') {
    throw new Error('Local authentication setup is only available in development.');
  }
  const generators: Record<string, () => string> = {
    JWT_SECRET: () => randomBytes(32).toString('hex'),
    SUPER_ADMIN_SECRET_KEY: () => randomBytes(16).toString('hex'),
    SUPER_ADMIN_SECRET_PASSWORD: () => randomBytes(32).toString('hex'),
    SUPER_ADMIN_6_DIGIT_CODE: () => String(randomInt(0, 1_000_000)).padStart(6, '0'),
    SUPER_ADMIN_DISPLAY_NAME: () => 'Super Admin',
  };
  const created: string[] = [];
  for (const [key, generate] of Object.entries(generators)) {
    if (values[key]) continue;
    const line = `${key}=${generate()}`;
    const expression = new RegExp(`^${key}=.*$`, 'm');
    content = expression.test(content) ? content.replace(expression, line) : `${content.trimEnd()}\n${line}\n`;
    created.push(key);
  }
  if (created.length) await writeFile(path, content, { mode: 0o600 });
  logger.info('Local authentication configuration is ready. View backend/.env privately for Super Admin sign-in details.', { generatedFields: created.join(', ') || 'none; existing values preserved' });
} catch {
  logger.error('Authentication setup failed. Run db:setup first and use a writable development backend/.env.');
  process.exitCode = 1;
}
