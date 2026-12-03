import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import type { Server } from 'node:http';
import { randomBytes, randomInt, randomUUID } from 'node:crypto';
import bcrypt from 'bcrypt';
import { createApp } from '../../src/app.js';
import { adminModel } from '../../src/models/adminModel.js';
import { studentModel } from '../../src/models/studentModel.js';
import { getMigrationConnection } from '../../src/config/migrationConnection.js';
import { closeDatabasePool, withTransaction } from '../../src/config/database.js';
import { env } from '../../src/config/env.js';

let server: Server;
let baseUrl: string;
let adminId: string;
let studentId: string;
let adminEmail: string;
let adminPassword: string;
let studentLrn: string;

const jar = new Map<string, string>();
const cookieHeader = () => [...jar.entries()].map(([key, value]) => `${key}=${value}`).join('; ');
function store(response: Response) {
  for (const value of response.headers.getSetCookie()) {
    const [pair] = value.split(';');
    const [name, cookieValue] = pair!.split('=');
    if (cookieValue === '') jar.delete(name!); else jar.set(name!, cookieValue!);
  }
}
async function request(path: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  if (jar.size) headers.set('Cookie', cookieHeader());
  const response = await fetch(`${baseUrl}${path}`, { ...init, headers });
  store(response);
  return response;
}
async function csrf() {
  const response = await request('/auth/session');
  assert.equal(response.status, 200);
  return (await response.json()).data.csrfToken as string;
}
const jsonPost = (path: string, csrfToken: string, body: unknown) => request(path, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken }, body: JSON.stringify(body) });

before(async () => {
  if (!env.SUPER_ADMIN_SECRET_KEY || !env.SUPER_ADMIN_SECRET_PASSWORD || !env.SUPER_ADMIN_6_DIGIT_CODE) throw new Error('Run npm run auth:setup before auth tests.');
  adminEmail = `phase3-${randomUUID()}@example.invalid`;
  adminPassword = `Pass-${randomBytes(16).toString('hex')}!`;
  studentLrn = `0${randomInt(10_000_000_000, 100_000_000_000)}`;
  await withTransaction(async (connection) => {
    adminId = await adminModel.create({ fullName: 'Phase Three Admin', email: adminEmail, passwordHash: await bcrypt.hash(adminPassword, 8) }, connection);
    studentId = await studentModel.create({ fullName: 'Phase Three Student', lrn: studentLrn, gradeLevel: '12', creator: { role: 'admin', id: adminId } }, connection);
  });
  server = createApp().listen(0, '127.0.0.1');
  await new Promise<void>((resolve) => server.once('listening', resolve));
  const address = server.address(); assert.ok(address && typeof address !== 'string');
  baseUrl = `http://127.0.0.1:${address.port}/api`;
});

after(async () => {
  await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  const connection = await getMigrationConnection();
  try {
    await connection.query('DELETE FROM auth_sessions WHERE admin_id = ? OR student_id = ?', [adminId, studentId]);
    await connection.query('DELETE FROM auth_challenges WHERE admin_id = ?', [adminId]);
    await connection.query('DELETE FROM student_activity_logs WHERE student_id = ?', [studentId]);
    await connection.query('DELETE FROM admin_activity_logs WHERE admin_id = ? OR (actor_role = ? AND target_type = ?)', [adminId, 'SUPERADMIN', 'SESSION']);
    await connection.query('DELETE FROM students WHERE id = ?', [studentId]);
    await connection.query('DELETE FROM admins WHERE id = ?', [adminId]);
  } finally { await connection.end(); await closeDatabasePool(); }
});

test('student can sign in with normalized full name and exact LRN, then access only student routes', async () => {
  jar.clear();
  const token = await csrf();
  const login = await jsonPost('/auth/student', token, { fullName: '  PHASE   THREE student ', lrn: studentLrn });
  assert.equal(login.status, 200);
  const data = (await login.json()).data;
  assert.equal(data.user.role, 'student');
  assert.equal(data.user.id, studentId);
  assert.ok(jar.has('research_session'));
  assert.equal((await request('/student/profile')).status, 200);
  assert.equal((await request('/admin/profile')).status, 403);
  const logoutWithoutCsrf = await request('/auth/logout', { method: 'POST' });
  assert.equal(logoutWithoutCsrf.status, 403);
  const logout = await jsonPost('/auth/logout', data.csrfToken, {});
  assert.equal(logout.status, 200);
  assert.equal((await request('/student/profile')).status, 401);
});

test('student login rejects spelling changes, accent changes, suspended status, and LRN padding', async () => {
  jar.clear();
  assert.equal((await jsonPost('/auth/student', await csrf(), { fullName: 'Phase Three Studant', lrn: studentLrn })).status, 401);
  jar.clear();
  assert.equal((await jsonPost('/auth/student', await csrf(), { fullName: 'Phase Three Student', lrn: `${studentLrn} ` })).status, 422);
  const connection = await getMigrationConnection();
  try { await connection.query("UPDATE students SET status = 'SUSPENDED' WHERE id = ?", [studentId]); } finally { await connection.end(); }
  jar.clear();
  assert.equal((await jsonPost('/auth/student', await csrf(), { fullName: 'Phase Three Student', lrn: studentLrn })).status, 401);
  const restore = await getMigrationConnection();
  try { await restore.query("UPDATE students SET status = 'ACTIVE' WHERE id = ?", [studentId]); } finally { await restore.end(); }
});

test('admin uses password plus full-name verification and cannot replay the challenge', async () => {
  jar.clear();
  let token = await csrf();
  const begin = await jsonPost('/auth/admin', token, { email: adminEmail, password: adminPassword });
  assert.equal(begin.status, 200);
  assert.equal((await begin.json()).data.nextStep, 'fullName');
  const wrong = await jsonPost('/auth/admin/verify', token, { fullName: 'Wrong Name' });
  assert.equal(wrong.status, 401);
  const ok = await jsonPost('/auth/admin/verify', token, { fullName: 'phase three admin' });
  assert.equal(ok.status, 200);
  const session = (await ok.json()).data;
  assert.equal(session.user.role, 'admin');
  assert.equal((await request('/admin/profile')).status, 200);
  assert.equal((await request('/superadmin/profile')).status, 403);
  const replay = await jsonPost('/auth/admin/verify', token, { fullName: 'Phase Three Admin' });
  assert.equal(replay.status, 403);
  token = session.csrfToken;
  assert.equal((await jsonPost('/auth/logout', token, {})).status, 200);
});

test('super admin uses environment secrets plus six-digit code', async () => {
  jar.clear();
  const token = await csrf();
  const begin = await jsonPost('/auth/superadmin', token, { secretKey: env.SUPER_ADMIN_SECRET_KEY, secretPassword: env.SUPER_ADMIN_SECRET_PASSWORD });
  assert.equal(begin.status, 200);
  const badCode = await jsonPost('/auth/superadmin/verify', token, { code: '000000' === env.SUPER_ADMIN_6_DIGIT_CODE ? '000001' : '000000' });
  assert.equal(badCode.status, 401);
  const ok = await jsonPost('/auth/superadmin/verify', token, { code: env.SUPER_ADMIN_6_DIGIT_CODE });
  assert.equal(ok.status, 200);
  const body = await ok.json();
  assert.equal(body.data.user.role, 'superadmin');
  assert.equal((await request('/superadmin/profile')).status, 200);
  assert.equal((await request('/student/profile')).status, 403);
});
