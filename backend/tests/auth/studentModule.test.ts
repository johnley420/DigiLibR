import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import type { Server } from 'node:http';
import { randomBytes, randomInt, randomUUID } from 'node:crypto';
import { unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import bcrypt from 'bcrypt';
import { createApp } from '../../src/app.js';
import { adminModel } from '../../src/models/adminModel.js';
import { studentModel } from '../../src/models/studentModel.js';
import { researchModel } from '../../src/models/researchModel.js';
import { getMigrationConnection } from '../../src/config/migrationConnection.js';
import { closeDatabasePool, withTransaction } from '../../src/config/database.js';

let server: Server;
let baseUrl: string;
let adminId: string;
let studentId: string;
let researchId: string;
let studentLrn: string;
let researchTitle: string;
let pdfPath: string;
const jar = new Map<string, string>();
const cookieHeader = () => [...jar.entries()].map(([key, value]) => `${key}=${value}`).join('; ');
function store(response: Response) { for (const value of response.headers.getSetCookie()) { const [pair] = value.split(';'); const [name, cookieValue] = pair!.split('='); if (cookieValue === '') jar.delete(name!); else jar.set(name!, cookieValue!); } }
async function request(path: string, init: RequestInit = {}) { const headers = new Headers(init.headers); if (jar.size) headers.set('Cookie', cookieHeader()); const response = await fetch(`${baseUrl}${path}`, { ...init, headers }); store(response); return response; }
async function csrf() { const response = await request('/auth/session'); return (await response.json()).data.csrfToken as string; }
async function signIn() { const token = await csrf(); const response = await request('/auth/student', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': token }, body: JSON.stringify({ fullName: 'Student Module Learner', lrn: studentLrn }) }); assert.equal(response.status, 200); }

before(async () => {
  studentLrn = `0${randomInt(10_000_000_000, 100_000_000_000)}`;
  researchTitle = `Student module research ${randomUUID()}`;
  pdfPath = `${randomUUID()}.pdf`;
  await writeFile(path.resolve('uploads/research', pdfPath), Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF\n'));
  await withTransaction(async (connection) => {
    adminId = await adminModel.create({ fullName: 'Student Module Admin', email: `student-module-${randomUUID()}@example.invalid`, passwordHash: await bcrypt.hash(randomBytes(18).toString('hex'), 6) }, connection);
    studentId = await studentModel.create({ fullName: 'Student Module Learner', lrn: studentLrn, gradeLevel: '12', creator: { role: 'admin', id: adminId } }, connection);
    researchId = await researchModel.createWithMembers({ title: researchTitle, researchType: 'QUALITATIVE', abstract: 'A real fixture for student module API checks.', keywords: 'student,module,fixture', gradeLevel: '12', section: 'A', academicYear: '2026-2027', datePublished: '2026-02-01', pdfPath, originalFilename: 'fixture.pdf', pdfSizeBytes: 2048, pageCount: 18, uploadedByAdminId: adminId, members: ['Student Module Learner', 'Research Partner'] }, connection);
    await connection.query('INSERT INTO research_views (student_id, research_id, research_title, research_type) VALUES (?, ?, ?, ?)', [studentId, researchId, researchTitle, 'QUALITATIVE']);
    await connection.query('INSERT INTO research_downloads (student_id, research_id, research_title, research_type) VALUES (?, ?, ?, ?)', [studentId, researchId, researchTitle, 'QUALITATIVE']);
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
    await connection.query('DELETE FROM auth_sessions WHERE student_id = ?', [studentId]);
    await connection.query('DELETE FROM student_activity_logs WHERE student_id = ?', [studentId]);
    await connection.query('DELETE FROM student_search_history WHERE student_id = ?', [studentId]);
    await connection.query('DELETE FROM research_downloads WHERE student_id = ?', [studentId]);
    await connection.query('DELETE FROM research_views WHERE student_id = ?', [studentId]);
    await connection.query('DELETE FROM research WHERE id = ?', [researchId]);
    await connection.query('DELETE FROM students WHERE id = ?', [studentId]);
    await connection.query('DELETE FROM admins WHERE id = ?', [adminId]);
  } finally { await connection.end(); await closeDatabasePool(); await unlink(path.resolve('uploads/research', pdfPath)).catch(() => undefined); }
});

test('student dashboard uses real view/download analytics', async () => {
  jar.clear(); await signIn();
  const response = await request('/student/dashboard');
  assert.equal(response.status, 200);
  const data = (await response.json()).data;
  assert.equal(data.summary.totalResearchViewed, 1);
  assert.equal(data.summary.qualitativeResearchViewed, 1);
  assert.equal(data.summary.quantitativeResearchViewed, 0);
  assert.equal(data.summary.researchDownloads, 1);
});

test('student can browse active qualitative research and search is recorded', async () => {
  jar.clear(); await signIn();
  const options = await request('/student/research/options');
  assert.equal(options.status, 200);
  assert.ok((await options.json()).data.counts.qualitative >= 1);
  const list = await request(`/student/research/qualitative?q=${encodeURIComponent('module')}&gradeLevel=12&sort=most-viewed`);
  assert.equal(list.status, 200);
  const body = await list.json();
  assert.equal(body.data.items.some((item: { id: string }) => item.id === researchId), true);
  const connection = await getMigrationConnection();
  try {
    const rows = await connection.query<{ total: bigint }[]>('SELECT COUNT(*) AS total FROM student_search_history WHERE student_id = ? AND research_type = ?', [studentId, 'QUALITATIVE']);
    assert.equal(Number(rows[0]?.total) >= 1, true);
  } finally { await connection.end(); }
});

test('student history combines search, view, and download rows', async () => {
  jar.clear(); await signIn();
  await request(`/student/research/qualitative?q=${encodeURIComponent('fixture')}`);
  const history = await request('/student/history');
  assert.equal(history.status, 200);
  const items = (await history.json()).data.items as { source: string; title: string }[];
  assert.equal(items.some((item) => item.source === 'SEARCH'), true);
  assert.equal(items.some((item) => item.source === 'VIEW' && item.title === researchTitle), true);
  assert.equal(items.some((item) => item.source === 'DOWNLOAD' && item.title === researchTitle), true);
});

test('student can view and download active PDFs with tracking', async () => {
  jar.clear(); await signIn();
  const view = await request(`/student/research/${researchId}/view`);
  assert.equal(view.status, 200);
  assert.equal(view.headers.get('content-type'), 'application/pdf');
  assert.match(view.headers.get('content-disposition') ?? '', /^inline;/);
  assert.equal((await view.text()).startsWith('%PDF-1.4'), true);

  const download = await request(`/student/research/${researchId}/download`);
  assert.equal(download.status, 200);
  assert.equal(download.headers.get('content-type'), 'application/pdf');
  assert.match(download.headers.get('content-disposition') ?? '', /^attachment;/);
  assert.equal((await download.text()).startsWith('%PDF-1.4'), true);

  const connection = await getMigrationConnection();
  try {
    const [views, downloads] = await Promise.all([
      connection.query<{ total: bigint }[]>('SELECT COUNT(*) AS total FROM research_views WHERE student_id = ? AND research_id = ?', [studentId, researchId]),
      connection.query<{ total: bigint }[]>('SELECT COUNT(*) AS total FROM research_downloads WHERE student_id = ? AND research_id = ?', [studentId, researchId]),
    ]);
    assert.equal(Number(views[0]?.total) >= 2, true);
    assert.equal(Number(downloads[0]?.total) >= 2, true);
  } finally { await connection.end(); }
});
