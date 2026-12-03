-- Immutable after application. Statements are separated explicitly for the migration runner.
CREATE TABLE admins (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  full_name VARCHAR(150) NOT NULL,
  full_name_key VARCHAR(150) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin
    GENERATED ALWAYS AS (LOWER(TRIM(REGEXP_REPLACE(full_name, '[[:space:]]+', ' ')))) STORED,
  email VARCHAR(254) NOT NULL,
  password_hash VARCHAR(255) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  contact_number VARCHAR(30) NULL,
  profile_picture VARCHAR(255) NULL,
  status ENUM('ACTIVE', 'SUSPENDED', 'TERMINATED') NOT NULL DEFAULT 'ACTIVE',
  terminated_at DATETIME(3) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_admins_email (email),
  KEY idx_admins_status_created (status, created_at),
  KEY idx_admins_name (full_name_key),
  CONSTRAINT ck_admins_name CHECK (CHAR_LENGTH(TRIM(full_name)) > 0),
  CONSTRAINT ck_admins_password_hash CHECK (password_hash REGEXP '^[$]2[aby][$][0-9]{2}[$][./A-Za-z0-9]{53}$'),
  CONSTRAINT ck_admins_termination CHECK (
    (status = 'TERMINATED' AND terminated_at IS NOT NULL) OR
    (status IN ('ACTIVE', 'SUSPENDED') AND terminated_at IS NULL)
  )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- statement-breakpoint
CREATE TABLE students (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  full_name VARCHAR(150) NOT NULL,
  full_name_key VARCHAR(150) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin
    GENERATED ALWAYS AS (LOWER(TRIM(REGEXP_REPLACE(full_name, '[[:space:]]+', ' ')))) STORED,
  lrn VARCHAR(30) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  profile_picture VARCHAR(255) NULL,
  grade_level VARCHAR(30) NULL,
  section VARCHAR(100) NULL,
  academic_year VARCHAR(20) NULL,
  status ENUM('ACTIVE', 'SUSPENDED') NOT NULL DEFAULT 'ACTIVE',
  created_by_admin_id BIGINT UNSIGNED NULL,
  created_by_superadmin BOOLEAN NOT NULL DEFAULT FALSE,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_students_lrn (lrn),
  KEY idx_students_name (full_name_key),
  KEY idx_students_status_grade (status, grade_level, id),
  KEY idx_students_creator_created (created_by_admin_id, created_at),
  CONSTRAINT fk_students_creator FOREIGN KEY (created_by_admin_id) REFERENCES admins(id) ON DELETE RESTRICT,
  CONSTRAINT ck_students_name CHECK (CHAR_LENGTH(TRIM(full_name)) > 0),
  CONSTRAINT ck_students_lrn CHECK (lrn REGEXP '^[0-9]{1,30}$'),
  CONSTRAINT ck_students_creator CHECK (
    (created_by_admin_id IS NOT NULL AND created_by_superadmin = FALSE) OR
    (created_by_admin_id IS NULL AND created_by_superadmin = TRUE)
  )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
