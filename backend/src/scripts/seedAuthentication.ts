import { randomBytes, randomInt } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import bcrypt from 'bcrypt';
import dotenv from 'dotenv';
import { getDatabasePool, closeDatabasePool, withTransaction } from '../config/database.js';
import { adminModel } from '../models/adminModel.js';
import { studentModel } from '../models/studentModel.js';
import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';

interface LocalFixture { LOCAL_ADMIN_EMAIL: string; LOCAL_ADMIN_PASSWORD: string; LOCAL_STUDENT_FULL_NAME: string; LOCAL_STUDENT_LRN: string }

async function ensureLocalFixtureEnv(): Promise<LocalFixture> {
  const path = new URL('../../.env', import.meta.url);
  let content = await readFile(path, 'utf8');
  const values = dotenv.parse(content);
  const defaults: LocalFixture = {
    LOCAL_ADMIN_EMAIL: values.LOCAL_ADMIN_EMAIL || `admin.${randomBytes(3).toString('hex')}@example.invalid`,
    LOCAL_ADMIN_PASSWORD: values.LOCAL_ADMIN_PASSWORD || `Admin-${randomBytes(12).toString('base64url')}!`,
    LOCAL_STUDENT_FULL_NAME: values.LOCAL_STUDENT_FULL_NAME || 'Phase Three Student',
    LOCAL_STUDENT_LRN: values.LOCAL_STUDENT_LRN || `0${randomInt(10_000_000_000, 100_000_000_000)}`,
  };
  const generated: string[] = [];
  for (const [key, value] of Object.entries(defaults) as [keyof LocalFixture, string][]) {
    if (values[key]) continue;
    const expression = new RegExp(`^${key}=.*$`, 'm');
    content = expression.test(content) ? content.replace(expression, `${key}=${value}`) : `${content.trimEnd()}\n${key}=${value}\n`;
    generated.push(key);
  }
  if (generated.length) await writeFile(path, content, { mode: 0o600 });
  return defaults;
}

try {
  if (env.NODE_ENV !== 'development') throw new Error('Local seed is only available in development.');
  const fixture = await ensureLocalFixtureEnv();
  await withTransaction(async (connection) => {
    let admin = await adminModel.findCredentialsByEmail(fixture.LOCAL_ADMIN_EMAIL, connection);
    if (!admin) {
      const createdId = await adminModel.create({ fullName: 'Local Development Admin', email: fixture.LOCAL_ADMIN_EMAIL,
        passwordHash: await bcrypt.hash(fixture.LOCAL_ADMIN_PASSWORD, 12) }, connection);
      admin = { ...(await adminModel.findById(createdId, connection))!, passwordHash: '' };
    }
    const existingStudent = await studentModel.findActiveByIdentity(fixture.LOCAL_STUDENT_FULL_NAME, fixture.LOCAL_STUDENT_LRN, connection);
    if (!existingStudent) {
      await studentModel.create({ fullName: fixture.LOCAL_STUDENT_FULL_NAME, lrn: fixture.LOCAL_STUDENT_LRN, gradeLevel: '12', creator: { role: 'admin', id: admin.id } }, connection);
    }
  });
  const adminCount = await getDatabasePool().query<{ total: bigint }[]>('SELECT COUNT(*) AS total FROM admins WHERE email = ?', [fixture.LOCAL_ADMIN_EMAIL]);
  const studentCount = await getDatabasePool().query<{ total: bigint }[]>('SELECT COUNT(*) AS total FROM students WHERE lrn = ?', [fixture.LOCAL_STUDENT_LRN]);
  logger.info('Local sign-in fixtures are ready. Credentials are stored privately in backend/.env.', {
    adminEmailConfigured: String(Number(adminCount[0]?.total ?? 0) > 0), studentConfigured: String(Number(studentCount[0]?.total ?? 0) > 0),
  });
} catch {
  logger.error('Local sign-in fixture setup failed. Check database readiness and backend/.env.');
  process.exitCode = 1;
} finally {
  await closeDatabasePool();
}
