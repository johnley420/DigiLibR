import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { randomBytes, randomUUID } from 'node:crypto';
import type { UpsertResult } from 'mariadb';
import bcrypt from 'bcrypt';
import { closeDatabasePool } from '../../src/config/database.js';
import { activityModel } from '../../src/models/activityModel.js';
import { researchModel } from '../../src/models/researchModel.js';
import { requireLocalVerification, withFixture } from './fixtures.js';

let passwordHash: string;
before(async () => {
  requireLocalVerification();
  passwordHash = await bcrypt.hash(randomBytes(24).toString('hex'), 4);
});
after(closeDatabasePool);

test('archive and restore consistency is enforced and terminated uploaders remain linked', async () => {
  await withFixture(passwordHash, async (connection, fixture) => {
    await assert.rejects(connection.query("UPDATE research SET status = 'ARCHIVED' WHERE id = ?", [fixture.researchId]), { code: 'ER_CONSTRAINT_FAILED' });
    await connection.query("UPDATE research SET status = 'ARCHIVED', archived_at = UTC_TIMESTAMP(3) WHERE id = ?", [fixture.researchId]);
    assert.equal((await researchModel.findById(fixture.researchId, connection))?.status, 'ARCHIVED');
    await connection.query("UPDATE research SET status = 'ACTIVE', archived_at = NULL WHERE id = ?", [fixture.researchId]);
    await connection.query("UPDATE admins SET status = 'TERMINATED', terminated_at = UTC_TIMESTAMP(3) WHERE id = ?", [fixture.adminId]);
    const research = await researchModel.findById(fixture.researchId, connection);
    assert.equal(research?.status, 'ACTIVE');
    assert.equal(research?.uploadedByAdminId, fixture.adminId);
    await assert.rejects(connection.query('DELETE FROM admins WHERE id = ?', [fixture.adminId]), { code: 'ER_ROW_IS_REFERENCED_2' });
  });
});

test('permanent document removal preserves view, download and audit snapshots', async () => {
  await withFixture(passwordHash, async (connection, fixture) => {
    for (const table of ['research_views', 'research_downloads']) {
      await connection.query(`INSERT INTO ${table} (student_id, research_id, research_title, research_type) VALUES (?, ?, ?, ?)`, [fixture.studentId, fixture.researchId, fixture.title, 'QUALITATIVE']);
    }
    const studentLog = await activityModel.insertStudent({ studentId: fixture.studentId, studentName: 'José Dela Cruz', action: 'RESEARCH_VIEW', researchId: fixture.researchId, researchTitle: fixture.title, researchType: 'QUALITATIVE', metadata: { phase: 2 } }, connection);
    const adminLog = await activityModel.insertAdmin({ actor: { role: 'ADMIN', id: fixture.adminId, name: 'Verification Admin' }, action: 'RESEARCH_PERMANENT_DELETE', targetType: 'RESEARCH', targetId: fixture.researchId, targetLabel: fixture.title, description: 'Phase 2 verification of preserved history' }, connection);
    await connection.query('DELETE FROM research WHERE id = ?', [fixture.researchId]);
    for (const table of ['research_views', 'research_downloads']) {
      const rows = await connection.query<{ research_id: bigint | null; research_title: string; research_type: string }[]>(`SELECT research_id, research_title, research_type FROM ${table} WHERE student_id = ?`, [fixture.studentId]);
      assert.equal(rows[0]?.research_id, null);
      assert.equal(rows[0]?.research_title, fixture.title);
      assert.equal(rows[0]?.research_type, 'QUALITATIVE');
    }
    const studentRows = await connection.query<{ research_id: bigint | null; research_title: string }[]>('SELECT research_id, research_title FROM student_activity_logs WHERE id = ?', [studentLog]);
    assert.equal(studentRows[0]?.research_id, null);
    assert.equal(studentRows[0]?.research_title, fixture.title);
    const adminRows = await connection.query<{ target_id: string; target_label: string }[]>('SELECT target_id, target_label FROM admin_activity_logs WHERE id = ?', [adminLog]);
    assert.equal(adminRows[0]?.target_id, fixture.researchId);
    assert.equal(adminRows[0]?.target_label, fixture.title);
    const members = await connection.query<{ total: bigint }[]>('SELECT COUNT(*) AS total FROM research_members WHERE research_id = ?', [fixture.researchId]);
    assert.equal(Number(members[0]?.total), 0);
  });
});

test('search filters are valid JSON objects and audit actors are unambiguous', async () => {
  await withFixture(passwordHash, async (connection, fixture) => {
    await connection.query('INSERT INTO student_search_history (student_id, search_query, research_type, filters) VALUES (?, ?, ?, ?)', [fixture.studentId, 'student learning', 'QUALITATIVE', JSON.stringify({ gradeLevel: '12' })]);
    await assert.rejects(connection.query('INSERT INTO student_search_history (student_id, filters) VALUES (?, ?)', [fixture.studentId, 'invalid-json']), { code: 'ER_CONSTRAINT_FAILED' });
    await assert.rejects(connection.query('INSERT INTO student_search_history (student_id, filters) VALUES (?, ?)', [fixture.studentId, '[]']), { code: 'ER_CONSTRAINT_FAILED' });
    await assert.rejects(connection.query('INSERT INTO admin_activity_logs (actor_role, admin_name, action, target_type, description) VALUES (?, ?, ?, ?, ?)', ['ADMIN', 'No identity', 'LOGIN', 'ADMIN', 'Invalid actor']), { code: 'ER_CONSTRAINT_FAILED' });
    assert.ok(await activityModel.insertAdmin({ actor: { role: 'SUPERADMIN', name: 'Super Admin' }, action: 'ADMIN_CREATED', targetType: 'ADMIN', targetId: fixture.adminId, description: 'Verification of environment-backed actor' }, connection));
  });
});

test('session/challenge tables reject plaintext tokens and mixed-role identities', async () => {
  await withFixture(passwordHash, async (connection, fixture) => {
    const digest = randomBytes(32).toString('hex');
    await connection.query(`INSERT INTO auth_sessions (id, role, student_id, token_hash, csrf_token_hash, expires_at)
      VALUES (?, 'STUDENT', ?, ?, ?, DATE_ADD(UTC_TIMESTAMP(3), INTERVAL 30 MINUTE))`, [randomUUID(), fixture.studentId, digest, digest]);
    await assert.rejects(connection.query(`INSERT INTO auth_sessions (id, role, student_id, admin_id, token_hash, csrf_token_hash, expires_at)
      VALUES (?, 'STUDENT', ?, ?, ?, ?, DATE_ADD(UTC_TIMESTAMP(3), INTERVAL 30 MINUTE))`, [randomUUID(), fixture.studentId, fixture.adminId, randomBytes(32).toString('hex'), digest]), { code: 'ER_CONSTRAINT_FAILED' });
    await assert.rejects(connection.query(`INSERT INTO auth_challenges (id, role, challenge_hash, expires_at)
      VALUES (?, 'SUPERADMIN', ?, DATE_ADD(UTC_TIMESTAMP(3), INTERVAL 5 MINUTE))`, [randomUUID(), 'raw-code']), { code: 'ER_CONSTRAINT_FAILED' });
    await connection.query(`INSERT INTO auth_challenges (id, role, admin_id, challenge_hash, expires_at)
      VALUES (?, 'ADMIN', ?, ?, DATE_ADD(UTC_TIMESTAMP(3), INTERVAL 5 MINUTE))`, [randomUUID(), fixture.adminId, digest]);
  });
});

test('announcement history retains one delivery row per recipient and a consistent sent timestamp', async () => {
  await withFixture(passwordHash, async (connection, fixture) => {
    const announcement = await connection.query<UpsertResult>(`INSERT INTO email_announcements
      (sender_name, audience, recipient_admin_id, subject, message) VALUES (?, ?, ?, ?, ?)`, ['Super Admin', 'SPECIFIC_ADMIN', fixture.adminId, 'Verification', 'No email is sent by this database test.']);
    const values = [String(announcement.insertId), fixture.adminId, fixture.email, 'Verification', 'Super Admin'];
    const insert = 'INSERT INTO email_logs (announcement_id, recipient_admin_id, recipient_email, subject, sender_name) VALUES (?, ?, ?, ?, ?)';
    const delivery = await connection.query<UpsertResult>(insert, values);
    await assert.rejects(connection.query(insert, values), { code: 'ER_DUP_ENTRY' });
    await assert.rejects(connection.query("UPDATE email_logs SET status = 'SENT' WHERE id = ?", [delivery.insertId]), { code: 'ER_CONSTRAINT_FAILED' });
    await connection.query("UPDATE email_logs SET status = 'SENT', sent_at = UTC_TIMESTAMP(3), attempts = 1 WHERE id = ?", [delivery.insertId]);
    const rows = await connection.query<{ status: string; sent_at: string }[]>('SELECT status, sent_at FROM email_logs WHERE id = ?', [delivery.insertId]);
    assert.equal(rows[0]?.status, 'SENT');
    assert.ok(rows[0]?.sent_at);
  });
});
