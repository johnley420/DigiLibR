import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import type { Server } from 'node:http';
import { randomBytes, randomInt, randomUUID } from 'node:crypto';
import bcrypt from 'bcrypt';
import { createApp } from '../../src/app.js';
import { adminModel } from '../../src/models/adminModel.js';
import { getMigrationConnection } from '../../src/config/migrationConnection.js';
import { closeDatabasePool, withTransaction } from '../../src/config/database.js';

let server: Server;
let baseUrl: string;
let adminId: string;
let adminEmail: string;
let adminPassword: string;
let csrfToken: string;
let studentId = '';
let studentLrn: string;
const jar = new Map<string, string>();
const cookieHeader = () => [...jar.entries()].map(([key, value]) => `${key}=${value}`).join('; ');
function store(response: Response) { for (const value of response.headers.getSetCookie()) { const [pair] = value.split(';'); const [name, cookieValue] = pair!.split('='); if (cookieValue === '') jar.delete(name!); else jar.set(name!, cookieValue!); } }
async function request(path: string, init: RequestInit = {}) { const headers = new Headers(init.headers); if (jar.size) headers.set('Cookie', cookieHeader()); const response = await fetch(`${baseUrl}${path}`, { ...init, headers }); store(response); return response; }
async function csrf() { const response = await request('/auth/session'); assert.equal(response.status, 200); return (await response.json()).data.csrfToken as string; }
async function json(path: string, method: string, body: unknown) { return request(path, { method, headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken }, body: JSON.stringify(body) }); }

before(async () => {
  adminEmail = `phase-eight-${randomUUID()}@example.invalid`;
  adminPassword = `Pass-${randomBytes(16).toString('hex')}!`;
  studentLrn = `8${randomInt(10_000_000_000, 100_000_000_000)}`;
  await withTransaction(async (connection) => { adminId = await adminModel.create({ fullName: 'Phase Eight Admin', email: adminEmail, passwordHash: await bcrypt.hash(adminPassword, 8) }, connection); });
  server = createApp().listen(0, '127.0.0.1');
  await new Promise<void>((resolve) => server.once('listening', resolve));
  const address = server.address(); assert.ok(address && typeof address !== 'string');
  baseUrl = `http://127.0.0.1:${address.port}/api`;
});

after(async () => {
  await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  const connection = await getMigrationConnection();
  try {
    await connection.query('DELETE FROM auth_sessions WHERE admin_id = ? OR student_id = ?', [adminId, studentId || '0']);
    await connection.query('DELETE FROM auth_challenges WHERE admin_id = ?', [adminId]);
    if (studentId) await connection.query('DELETE FROM student_activity_logs WHERE student_id = ?', [studentId]);
    await connection.query('DELETE FROM admin_activity_logs WHERE admin_id = ?', [adminId]);
    if (studentId) await connection.query('DELETE FROM students WHERE id = ?', [studentId]);
    await connection.query('DELETE FROM admins WHERE id = ?', [adminId]);
  } finally { await connection.end(); await closeDatabasePool(); }
});

test('admin creates, edits, filters, suspends, activates, and reviews student logs', async () => {
  jar.clear(); csrfToken = await csrf();
  assert.equal((await json('/auth/admin', 'POST', { email: adminEmail, password: adminPassword })).status, 200);
  const verify = await json('/auth/admin/verify', 'POST', { fullName: 'Phase Eight Admin' });
  assert.equal(verify.status, 200);
  csrfToken = (await verify.json()).data.csrfToken;

  const create = await json('/admin/students', 'POST', { fullName: 'Phase Eight Learner', lrn: studentLrn });
  assert.equal(create.status, 201);
  const created = (await create.json()).data as { id: string; status: string; fullName: string };
  studentId = created.id;
  assert.equal(created.status, 'ACTIVE');
  assert.equal(created.fullName, 'Phase Eight Learner');

  const duplicate = await json('/admin/students', 'POST', { fullName: 'Duplicate Learner', lrn: studentLrn });
  assert.equal(duplicate.status, 409);

  const list = await request(`/admin/students?q=${encodeURIComponent(studentLrn)}`);
  assert.equal(list.status, 200);
  assert.equal((await list.json()).data.items.some((item: { id: string }) => item.id === studentId), true);

  const update = await json(`/admin/students/${studentId}`, 'PUT', { fullName: 'Phase Eight Learner Updated', lrn: studentLrn });
  assert.equal(update.status, 200);
  assert.equal((await update.json()).data.fullName, 'Phase Eight Learner Updated');

  const suspend = await json(`/admin/students/${studentId}/status`, 'POST', { status: 'SUSPENDED' });
  assert.equal(suspend.status, 200);
  assert.equal((await suspend.json()).data.status, 'SUSPENDED');
  const activate = await json(`/admin/students/${studentId}/status`, 'POST', { status: 'ACTIVE' });
  assert.equal(activate.status, 200);
  assert.equal((await activate.json()).data.status, 'ACTIVE');

  const connection = await getMigrationConnection();
  try { await connection.query("INSERT INTO student_activity_logs (student_id, student_name, action, metadata) VALUES (?, ?, 'LOGIN', JSON_OBJECT('fixture', TRUE))", [studentId, 'Phase Eight Learner Updated']); } finally { await connection.end(); }
  const logs = await request(`/admin/student-logs?studentId=${studentId}&action=LOGIN`);
  assert.equal(logs.status, 200);
  assert.equal((await logs.json()).data.items.some((item: { studentId: string; action: string }) => item.studentId === studentId && item.action === 'LOGIN'), true);
});
