import bcrypt from 'bcrypt';
import { closeDatabasePool, getDatabasePool } from '../config/database.js';

const adminEmail = 'phase14.admin@example.invalid';
const adminPassword = 'Admin-Phase14-Test!2026';
const studentName = 'Phase Fourteen Student';
const studentLrn = '140000000001';

const pool = getDatabasePool();

try {
  const hash = await bcrypt.hash(adminPassword, 12);
  await pool.query(`INSERT INTO admins (full_name, email, password_hash, status)
    VALUES (?, ?, ?, 'ACTIVE')
    ON DUPLICATE KEY UPDATE full_name = VALUES(full_name), password_hash = VALUES(password_hash), status = 'ACTIVE', contact_number = NULL`,
  ['Phase Fourteen Admin', adminEmail, hash]);

  await pool.query(`INSERT INTO students (full_name, lrn, grade_level, section, academic_year, status, created_by_admin_id, created_by_superadmin)
    VALUES (?, ?, NULL, NULL, NULL, 'ACTIVE', NULL, TRUE)
    ON DUPLICATE KEY UPDATE full_name = VALUES(full_name), grade_level = NULL, section = NULL, academic_year = NULL, status = 'ACTIVE'`,
  [studentName, studentLrn]);

  console.log('Created/updated Phase 14 local test accounts:');
  console.log(`Admin email: ${adminEmail}`);
  console.log(`Admin password: ${adminPassword}`);
  console.log(`Student full name: ${studentName}`);
  console.log(`Student LRN: ${studentLrn}`);
} finally {
  await closeDatabasePool();
}
