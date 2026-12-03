import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import type { Server } from 'node:http';
import { randomBytes, randomInt, randomUUID } from 'node:crypto';
import { createApp } from '../../src/app.js';
import { getMigrationConnection } from '../../src/config/migrationConnection.js';
import { closeDatabasePool } from '../../src/config/database.js';
import { env } from '../../src/config/env.js';

let server: Server;
let baseUrl: string;
let csrfToken: string;
let adminId = '';
let studentId = '';
let announcementId = '';
let adminEmail: string;
let studentLrn: string;
const jar = new Map<string, string>();
const cookieHeader = () => [...jar.entries()].map(([key, value]) => `${key}=${value}`).join('; ');
function store(response: Response) { for (const value of response.headers.getSetCookie()) { const [pair] = value.split(';'); const [name, cookieValue] = pair!.split('='); if (cookieValue === '') jar.delete(name!); else jar.set(name!, cookieValue!); } }
async function request(path: string, init: RequestInit = {}) { const headers = new Headers(init.headers); if (jar.size) headers.set('Cookie', cookieHeader()); const response = await fetch(`${baseUrl}${path}`, { ...init, headers }); store(response); return response; }
async function csrf() { const response = await request('/auth/session'); assert.equal(response.status, 200); return (await response.json()).data.csrfToken as string; }
async function json(path: string, method: string, body: unknown) { return request(path, { method, headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken }, body: JSON.stringify(body) }); }

before(async () => {
  if (!env.SUPER_ADMIN_SECRET_KEY || !env.SUPER_ADMIN_SECRET_PASSWORD || !env.SUPER_ADMIN_6_DIGIT_CODE) throw new Error('Run npm run auth:setup before auth tests.');
  adminEmail = `phase-nine-${randomUUID()}@example.invalid`;
  studentLrn = `9${randomInt(10_000_000_000, 100_000_000_000)}`;
  server = createApp().listen(0, '127.0.0.1');
  await new Promise<void>((resolve) => server.once('listening', resolve));
  const address = server.address(); assert.ok(address && typeof address !== 'string');
  baseUrl = `http://127.0.0.1:${address.port}/api`;
});

after(async () => {
  await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  const connection = await getMigrationConnection();
  try {
    if (adminId) await connection.query('DELETE FROM auth_sessions WHERE admin_id = ?', [adminId]);
    await connection.query("DELETE FROM auth_sessions WHERE role = 'SUPERADMIN'");
    await connection.query("DELETE FROM auth_challenges WHERE role = 'SUPERADMIN'");
    if (announcementId) await connection.query('DELETE FROM email_logs WHERE announcement_id = ?', [announcementId]);
    if (announcementId) await connection.query('DELETE FROM email_announcements WHERE id = ?', [announcementId]);
    await connection.query('DELETE FROM admin_activity_logs WHERE actor_role = ? AND (target_id IN (?, ?, ?) OR target_label LIKE ? OR target_label LIKE ?)', ['SUPERADMIN', adminId || '0', studentId || '0', announcementId || '0', 'Phase Nine%', 'Phase Eleven%']);
    if (studentId) await connection.query('DELETE FROM students WHERE id = ?', [studentId]);
    if (adminId) await connection.query('DELETE FROM admins WHERE id = ?', [adminId]);
  } finally { await connection.end(); await closeDatabasePool(); }
});

test('super admin manages admins, students, and research oversight', async () => {
  jar.clear(); csrfToken = await csrf();
  assert.equal((await json('/auth/superadmin', 'POST', { secretKey: env.SUPER_ADMIN_SECRET_KEY, secretPassword: env.SUPER_ADMIN_SECRET_PASSWORD })).status, 200);
  const verify = await json('/auth/superadmin/verify', 'POST', { code: env.SUPER_ADMIN_6_DIGIT_CODE });
  assert.equal(verify.status, 200);
  csrfToken = (await verify.json()).data.csrfToken;

  const createAdmin = await json('/superadmin/admins', 'POST', { fullName: 'Phase Nine Admin', email: adminEmail, password: `Pass-${randomBytes(12).toString('hex')}!`, contactNumber: '09999999999' });
  assert.equal(createAdmin.status, 201);
  const admin = (await createAdmin.json()).data as { id: string; status: string };
  adminId = admin.id;
  assert.equal(admin.status, 'ACTIVE');
  assert.equal((await json('/superadmin/admins', 'POST', { fullName: 'Duplicate Admin', email: adminEmail, password: 'Password123!' })).status, 409);
  assert.equal((await request(`/superadmin/admins?q=${encodeURIComponent(adminEmail)}`)).status, 200);
  const updateAdmin = await json(`/superadmin/admins/${adminId}`, 'PUT', { fullName: 'Phase Nine Admin Updated', email: adminEmail, contactNumber: '09123456789' });
  assert.equal(updateAdmin.status, 200);
  assert.equal((await updateAdmin.json()).data.fullName, 'Phase Nine Admin Updated');
  assert.equal((await json(`/superadmin/admins/${adminId}/status`, 'POST', { status: 'SUSPENDED' })).status, 200);
  assert.equal((await json(`/superadmin/admins/${adminId}/status`, 'POST', { status: 'ACTIVE' })).status, 200);

  const createStudent = await json('/superadmin/students', 'POST', { fullName: 'Phase Nine Student', lrn: studentLrn });
  assert.equal(createStudent.status, 201);
  studentId = (await createStudent.json()).data.id;
  assert.equal((await json('/superadmin/students', 'POST', { fullName: 'Duplicate Student', lrn: studentLrn })).status, 409);
  const updateStudent = await json(`/superadmin/students/${studentId}`, 'PUT', { fullName: 'Phase Nine Student Updated', lrn: studentLrn });
  assert.equal(updateStudent.status, 200);
  assert.equal((await updateStudent.json()).data.fullName, 'Phase Nine Student Updated');
  assert.equal((await json(`/superadmin/students/${studentId}/status`, 'POST', { status: 'SUSPENDED' })).status, 200);
  assert.equal((await json(`/superadmin/students/${studentId}/status`, 'POST', { status: 'ACTIVE' })).status, 200);
  assert.equal((await request('/superadmin/research?status=ACTIVE')).status, 200);
  const dashboard = await request('/superadmin/dashboard');
  assert.equal(dashboard.status, 200);
  const dashboardData = (await dashboard.json()).data as { summary: { activeAdmins: number; activeStudents: number }; adminStatus: { label: string; count: number }[]; studentStatus: { label: string; count: number }[]; researchByType: unknown[] };
  assert.ok(dashboardData.summary.activeAdmins >= 1);
  assert.ok(dashboardData.summary.activeStudents >= 1);
  assert.equal(dashboardData.adminStatus.some((item) => item.label === 'ACTIVE' && item.count >= 1), true);
  assert.equal(dashboardData.studentStatus.some((item) => item.label === 'ACTIVE' && item.count >= 1), true);
  assert.ok(Array.isArray(dashboardData.researchByType));
  const recipientResponse = await request('/superadmin/announcement-recipients');
  assert.equal(recipientResponse.status, 200);
  const recipients = (await recipientResponse.json()).data as { id: string; email: string }[];
  assert.equal(recipients.some((recipient) => recipient.id === adminId && recipient.email === adminEmail), true);
  const announcement = await json('/superadmin/announcements', 'POST', { audience: 'SPECIFIC_ADMIN', recipientAdminId: adminId, subject: 'Phase Eleven Announcement', message: 'Delivery history should be recorded for this announcement.' });
  assert.equal(announcement.status, 201);
  const announcementData = (await announcement.json()).data as { id: string; totalRecipients: number; failedCount: number; logs: { status: string; recipientEmail: string; attempts: number; lastError: string | null }[] };
  announcementId = announcementData.id;
  assert.equal(announcementData.totalRecipients, 1);
  assert.equal(announcementData.logs[0]?.recipientEmail, adminEmail);
  assert.equal(announcementData.logs[0]?.attempts, 1);
  const history = await request('/superadmin/announcements?q=Phase%20Eleven');
  assert.equal(history.status, 200);
  assert.equal(((await history.json()).data.items as { subject: string }[]).some((item) => item.subject === 'Phase Eleven Announcement'), true);
  const detail = await request(`/superadmin/announcements/${announcementId}`);
  assert.equal(detail.status, 200);
  assert.equal(((await detail.json()).data.logs as unknown[]).length, 1);
  const logs = await request(`/superadmin/admin-logs?actorRole=SUPERADMIN&q=${encodeURIComponent('Phase Nine')}`);
  assert.equal(logs.status, 200);
  const logItems = (await logs.json()).data.items as { action: string; actorRole: string; targetLabel: string | null }[];
  assert.equal(logItems.some((item) => item.actorRole === 'SUPERADMIN' && item.action === 'ADMIN_CREATE' && item.targetLabel === 'Phase Nine Admin'), true);
  assert.equal(logItems.some((item) => item.actorRole === 'SUPERADMIN' && item.action === 'STUDENT_CREATE' && item.targetLabel === 'Phase Nine Student'), true);
});
