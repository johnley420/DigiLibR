import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { randomBytes, randomUUID } from 'node:crypto';
import bcrypt from 'bcrypt';
import { closeDatabasePool, getDatabasePool, withTransaction } from '../../src/config/database.js';
import { getMigrationConnection } from '../../src/config/migrationConnection.js';
import { getSchemaStatus } from '../../src/database/migrationState.js';
import { runMigrations } from '../../src/services/migrationService.js';
import { studentModel } from '../../src/models/studentModel.js';
import { adminModel } from '../../src/models/adminModel.js';
import { researchModel } from '../../src/models/researchModel.js';
import { requireLocalVerification, withFixture } from './fixtures.js';
import { createApp } from '../../src/app.js';
import { loadMigrations } from '../../src/database/migrationFiles.js';

let passwordHash: string;
before(async () => {
  requireLocalVerification();
  passwordHash = await bcrypt.hash(randomBytes(24).toString('hex'), 4); // Temporary test data only.
});
after(closeDatabasePool);

test('HTTP readiness verifies the actual schema through the runtime account', async () => {
  const server = createApp().listen(0, '127.0.0.1');
  await new Promise<void>((resolve) => server.once('listening', resolve));
  try {
    const address = server.address();
    assert.ok(address && typeof address !== 'string');
    const response = await fetch(`http://127.0.0.1:${address.port}/api/health/ready`);
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.data.database, 'connected');
    assert.equal(body.data.schema, 'current');
    assert.equal(body.data.migrationVersion, (await loadMigrations()).at(-1)?.version);
  } finally {
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
});

test('all migrations and InnoDB tables are current; rerunning migrations changes nothing', async () => {
  const connection = await getMigrationConnection();
  try {
    const status = await getSchemaStatus(connection);
    assert.equal(status.current, true);
    assert.equal(status.version, (await loadMigrations()).at(-1)?.version);
    assert.deepEqual(status.missingTables, []);
    assert.equal(await runMigrations(connection), 0);
  } finally { await connection.end(); }
});

test('committed records can be read through another connection and use JSON-safe IDs', async () => {
  let adminId: string | undefined;
  let studentId: string | undefined;
  try {
    const ids = await withTransaction(async (connection) => {
      const admin = await adminModel.create({ fullName: 'Committed Verification', email: `${randomUUID()}@example.invalid`, passwordHash }, connection);
      const student = await studentModel.create({ fullName: 'Committed Verification', lrn: `${Date.now()}${Math.floor(Math.random() * 1000)}`, creator: { role: 'admin', id: admin } }, connection);
      return { admin, student };
    });
    adminId = ids.admin;
    studentId = ids.student;
    const observer = await getMigrationConnection();
    try {
      const student = await studentModel.findById(studentId, observer);
      assert.equal(student?.createdByAdminId, adminId);
      assert.equal(typeof student?.id, 'string');
      assert.doesNotThrow(() => JSON.stringify(student));
      const admin = await adminModel.findById(adminId, observer);
      assert.ok(admin);
      assert.equal('passwordHash' in admin, false);
    } finally { await observer.end(); }
  } finally {
    const cleanup = await getMigrationConnection();
    try {
      if (studentId) await cleanup.query('DELETE FROM students WHERE id = ?', [studentId]);
      if (adminId) await cleanup.query('DELETE FROM admins WHERE id = ?', [adminId]);
    } finally { await cleanup.end(); }
  }
});

test('student identity is case/space normalized but spelling, accents and LRN remain exact', async () => {
  await withFixture(passwordHash, async (connection, fixture) => {
    assert.equal((await studentModel.findActiveByIdentity('  JOSÉ\t DELA   CRUZ  ', fixture.lrn, connection))?.id, fixture.studentId);
    for (const name of ['José Dela Crus', 'Jose Dela Cruz', "' OR 1=1 --"]) {
      assert.equal(await studentModel.findActiveByIdentity(name, fixture.lrn, connection), null);
    }
    for (const lrn of [`${fixture.lrn} `, ` ${fixture.lrn}`, fixture.lrn.slice(1)]) {
      assert.equal(await studentModel.findActiveByIdentity('José Dela Cruz', lrn, connection), null);
    }
    await connection.query("UPDATE students SET status = 'SUSPENDED' WHERE id = ?", [fixture.studentId]);
    assert.equal(await studentModel.findActiveByIdentity('José Dela Cruz', fixture.lrn, connection), null);
  });
});

test('duplicate identities, invalid creators, plaintext passwords and broken references are rejected', async () => {
  await withFixture(passwordHash, async (connection, fixture) => {
    await assert.rejects(studentModel.create({ fullName: 'Duplicate', lrn: fixture.lrn, creator: { role: 'superadmin' } }, connection), { code: 'ER_DUP_ENTRY' });
    await assert.rejects(adminModel.create({ fullName: 'Duplicate', email: fixture.email.toUpperCase(), passwordHash }, connection), { code: 'ER_DUP_ENTRY' });
    await assert.rejects(adminModel.create({ fullName: 'Invalid password', email: `${randomUUID()}@example.invalid`, passwordHash: 'plaintext' }, connection), { code: 'ER_CONSTRAINT_FAILED' });
    await assert.rejects(connection.query('INSERT INTO students (full_name, lrn) VALUES (?, ?)', ['Invalid creator', '9999999999999999999']), { code: 'ER_CONSTRAINT_FAILED' });
    await assert.rejects(connection.query('INSERT INTO research_members (research_id, member_name) VALUES (?, ?)', ['18446744073709551615', 'No parent']), { code: 'ER_NO_REFERENCED_ROW_2' });
    await assert.rejects(connection.query("UPDATE students SET status = 'UNKNOWN' WHERE id = ?", [fixture.studentId]));
    await assert.rejects(connection.query('UPDATE research SET date_published = ? WHERE id = ?', ['2026-02-31', fixture.researchId]));
  });
});

test('failed multi-record transaction rolls back metadata and members together', async () => {
  let researchId: string | undefined;
  let adminId: string | undefined;
  await assert.rejects(withTransaction(async (connection) => {
    adminId = await adminModel.create({ fullName: 'Rollback Verification', email: `${randomUUID()}@example.invalid`, passwordHash }, connection);
    researchId = await researchModel.createWithMembers({ title: 'Rollback verification', researchType: 'QUANTITATIVE', gradeLevel: '11', datePublished: '2026-01-01', pdfPath: `${randomUUID()}.pdf`, originalFilename: 'rollback.pdf', pdfSizeBytes: 1, uploadedByAdminId: adminId, members: ['Member One', 'Member Two'] }, connection);
    throw new Error('Deliberate transaction rollback');
  }), /Deliberate transaction rollback/);
  assert.ok(researchId && adminId);
  assert.equal(await researchModel.findById(researchId), null);
  assert.equal(await adminModel.findById(adminId), null);
  const rows = await getDatabasePool().query<{ total: bigint }[]>('SELECT COUNT(*) AS total FROM research_members WHERE research_id = ?', [researchId]);
  assert.equal(Number(rows[0]?.total), 0);
});

test('runtime credentials cannot alter schema, modify the ledger, or erase activity', async () => {
  const deniedTable = `phase2_denied_${randomUUID().replaceAll('-', '')}`;
  try {
    await assert.rejects(getDatabasePool().query(`CREATE TABLE \`${deniedTable}\` (id INT)`), { code: 'ER_TABLEACCESS_DENIED_ERROR' });
    await assert.rejects(getDatabasePool().query('UPDATE schema_migrations SET checksum = checksum WHERE 1 = 0'), { code: 'ER_TABLEACCESS_DENIED_ERROR' });
    await assert.rejects(getDatabasePool().query('DELETE FROM admin_activity_logs WHERE 1 = 0'), { code: 'ER_TABLEACCESS_DENIED_ERROR' });
    await assert.rejects(getDatabasePool().query('UPDATE research_views SET research_title = research_title WHERE 1 = 0'), { code: 'ER_TABLEACCESS_DENIED_ERROR' });
  } finally {
    const cleanup = await getMigrationConnection();
    try { await cleanup.query(`DROP TABLE IF EXISTS \`${deniedTable}\``); } finally { await cleanup.end(); }
  }
});
