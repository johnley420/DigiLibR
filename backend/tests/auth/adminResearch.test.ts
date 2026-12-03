import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import type { Server } from 'node:http';
import { randomBytes, randomUUID } from 'node:crypto';
import { unlink } from 'node:fs/promises';
import path from 'node:path';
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
let researchId = '';
const titlePrefix = `Phase seven research ${randomUUID()}`;
const storedPaths = new Set<string>();
const jar = new Map<string, string>();
const cookieHeader = () => [...jar.entries()].map(([key, value]) => `${key}=${value}`).join('; ');

function store(response: Response) { for (const value of response.headers.getSetCookie()) { const [pair] = value.split(';'); const [name, cookieValue] = pair!.split('='); if (cookieValue === '') jar.delete(name!); else jar.set(name!, cookieValue!); } }
async function request(apiPath: string, init: RequestInit = {}) { const headers = new Headers(init.headers); if (jar.size) headers.set('Cookie', cookieHeader()); const response = await fetch(`${baseUrl}${apiPath}`, { ...init, headers }); store(response); return response; }
async function csrf() { const response = await request('/auth/session'); assert.equal(response.status, 200); return (await response.json()).data.csrfToken as string; }
async function jsonPost(apiPath: string, token: string, body: unknown) { return request(apiPath, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': token }, body: JSON.stringify(body) }); }
function pdfFile() { return new Blob([Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF\n')], { type: 'application/pdf' }); }
function researchForm(title: string, filename = 'phase-seven.pdf') {
  const form = new FormData();
  form.set('title', title); form.set('researchType', 'QUALITATIVE'); form.set('abstract', 'Phase seven API fixture.'); form.set('keywords', 'phase,seven,fixture'); form.set('adviser', 'Adviser'); form.set('gradeLevel', '12'); form.set('section', 'A'); form.set('academicYear', '2026-2027'); form.set('datePublished', '2026-03-01'); form.set('pageCount', '12'); form.set('members', JSON.stringify(['Phase Seven Author', 'Research Partner'])); form.set('pdf', pdfFile(), filename);
  return form;
}

before(async () => {
  adminEmail = `phase-seven-${randomUUID()}@example.invalid`;
  adminPassword = `Pass-${randomBytes(16).toString('hex')}!`;
  await withTransaction(async (connection) => { adminId = await adminModel.create({ fullName: 'Phase Seven Admin', email: adminEmail, passwordHash: await bcrypt.hash(adminPassword, 8) }, connection); });
  server = createApp().listen(0, '127.0.0.1');
  await new Promise<void>((resolve) => server.once('listening', resolve));
  const address = server.address(); assert.ok(address && typeof address !== 'string');
  baseUrl = `http://127.0.0.1:${address.port}/api`;
});

after(async () => {
  await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  const connection = await getMigrationConnection();
  try {
    const rows = await connection.query<{ pdfPath: string }[]>('SELECT pdf_path AS pdfPath FROM research WHERE title LIKE ?', [`${titlePrefix}%`]);
    for (const row of rows) storedPaths.add(row.pdfPath);
    await connection.query('DELETE FROM auth_sessions WHERE admin_id = ?', [adminId]);
    await connection.query('DELETE FROM auth_challenges WHERE admin_id = ?', [adminId]);
    await connection.query('DELETE FROM admin_activity_logs WHERE admin_id = ?', [adminId]);
    await connection.query('DELETE FROM research WHERE title LIKE ?', [`${titlePrefix}%`]);
    await connection.query('DELETE FROM admins WHERE id = ?', [adminId]);
  } finally { await connection.end(); await closeDatabasePool(); }
  await Promise.all([...storedPaths].map((pdfPath) => unlink(path.resolve('uploads/research', pdfPath)).catch(() => undefined)));
});

test('admin manages research upload, edit, PDF replacement, archive, restore, and delete', async () => {
  jar.clear();
  csrfToken = await csrf();
  const begin = await jsonPost('/auth/admin', csrfToken, { email: adminEmail, password: adminPassword });
  assert.equal(begin.status, 200);
  const verify = await jsonPost('/auth/admin/verify', csrfToken, { fullName: 'Phase Seven Admin' });
  assert.equal(verify.status, 200);
  csrfToken = (await verify.json()).data.csrfToken;

  const create = await request('/admin/research', { method: 'POST', headers: { 'X-CSRF-Token': csrfToken }, body: researchForm(`${titlePrefix} upload`) });
  assert.equal(create.status, 201);
  const created = (await create.json()).data as { id: string; title: string; status: string; pdfPath: string };
  researchId = created.id; storedPaths.add(created.pdfPath);
  assert.equal(created.status, 'ACTIVE');

  const list = await request(`/admin/research?q=${encodeURIComponent(titlePrefix)}`);
  assert.equal(list.status, 200);
  assert.equal((await list.json()).data.items.some((item: { id: string }) => item.id === researchId), true);
  const dashboard = await request('/admin/dashboard');
  assert.equal(dashboard.status, 200);
  const dashboardData = (await dashboard.json()).data as { summary: { activeResearch: number }; researchByType: { label: string; count: number }[]; uploadsByMonth: unknown[]; topResearch: { id: string }[] };
  assert.ok(dashboardData.summary.activeResearch >= 1);
  assert.equal(dashboardData.researchByType.some((item) => item.label === 'QUALITATIVE' && item.count >= 1), true);
  assert.equal(dashboardData.uploadsByMonth.length >= 1, true);
  assert.equal(dashboardData.topResearch.some((item) => item.id === researchId), true);

  const updateForm = researchForm(`${titlePrefix} updated`);
  updateForm.delete('pdf');
  updateForm.set('members', JSON.stringify(['Updated Author']));
  const update = await request(`/admin/research/${researchId}`, { method: 'PUT', headers: { 'X-CSRF-Token': csrfToken }, body: updateForm });
  assert.equal(update.status, 200);
  const updated = (await update.json()).data as { title: string; members: string[] };
  assert.equal(updated.title, `${titlePrefix} updated`);
  assert.deepEqual(updated.members, ['Updated Author']);

  const replacement = new FormData(); replacement.set('pdf', pdfFile(), 'replacement.pdf');
  const replace = await request(`/admin/research/${researchId}/pdf`, { method: 'PUT', headers: { 'X-CSRF-Token': csrfToken }, body: replacement });
  assert.equal(replace.status, 200);
  const replaced = (await replace.json()).data as { pdfPath: string; originalFilename: string };
  storedPaths.add(replaced.pdfPath);
  assert.equal(replaced.originalFilename, 'replacement.pdf');

  const archive = await request(`/admin/research/${researchId}/archive`, { method: 'POST', headers: { 'X-CSRF-Token': csrfToken } });
  assert.equal(archive.status, 200);
  assert.equal((await archive.json()).data.status, 'ARCHIVED');
  const restore = await request(`/admin/research/${researchId}/restore`, { method: 'POST', headers: { 'X-CSRF-Token': csrfToken } });
  assert.equal(restore.status, 200);
  assert.equal((await restore.json()).data.status, 'ACTIVE');
  await request(`/admin/research/${researchId}/archive`, { method: 'POST', headers: { 'X-CSRF-Token': csrfToken } });
  const remove = await request(`/admin/research/${researchId}`, { method: 'DELETE', headers: { 'X-CSRF-Token': csrfToken } });
  assert.equal(remove.status, 204);
  assert.equal((await request(`/admin/research/${researchId}`)).status, 404);
});
