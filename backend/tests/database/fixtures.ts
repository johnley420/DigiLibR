import { randomInt, randomUUID } from 'node:crypto';
import type { PoolConnection } from 'mariadb';
import { getDatabasePool } from '../../src/config/database.js';
import { adminModel } from '../../src/models/adminModel.js';
import { studentModel } from '../../src/models/studentModel.js';
import { researchModel } from '../../src/models/researchModel.js';
import { env } from '../../src/config/env.js';

export interface Fixture {
  adminId: string;
  studentId: string;
  researchId: string;
  email: string;
  lrn: string;
  title: string;
}

export function requireLocalVerification(): void {
  if (env.NODE_ENV === 'production' || !['localhost', '127.0.0.1'].includes(env.DB_HOST)) {
    throw new Error('Database verification fixtures are restricted to local development/test databases.');
  }
}

export async function createFixture(connection: PoolConnection, passwordHash: string): Promise<Fixture> {
  const marker = randomUUID();
  const email = `phase2-${marker}@example.invalid`;
  const lrn = `0${randomInt(10_000_000_000, 100_000_000_000)}`;
  const title = `Phase 2 verification ${marker}`;
  const adminId = await adminModel.create({ fullName: 'Phase Two Verification', email, passwordHash }, connection);
  const studentId = await studentModel.create({ fullName: 'José Dela Cruz', lrn, gradeLevel: '12', creator: { role: 'admin', id: adminId } }, connection);
  const researchId = await researchModel.createWithMembers({
    title, researchType: 'QUALITATIVE', gradeLevel: '12', datePublished: '2026-01-15',
    pdfPath: `${marker}.pdf`, originalFilename: 'verification-only.pdf', pdfSizeBytes: 1024,
    pageCount: 10, uploadedByAdminId: adminId, members: ['José Dela Cruz', 'Maria Santos'],
  }, connection);
  return { adminId, studentId, researchId, email, lrn, title };
}

export async function withFixture<T>(passwordHash: string, operation: (connection: PoolConnection, fixture: Fixture) => Promise<T>): Promise<T> {
  const connection = await getDatabasePool().getConnection();
  try {
    await connection.beginTransaction();
    return await operation(connection, await createFixture(connection, passwordHash));
  } finally {
    await connection.rollback();
    connection.release();
  }
}
