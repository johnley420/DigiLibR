-- Store only token/challenge digests, never raw session tokens or verification codes.
CREATE TABLE auth_sessions (
  id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  role ENUM('STUDENT', 'ADMIN', 'SUPERADMIN') NOT NULL,
  student_id BIGINT UNSIGNED NULL,
  admin_id BIGINT UNSIGNED NULL,
  token_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  csrf_token_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  ip_address VARCHAR(45) CHARACTER SET ascii NULL,
  user_agent VARCHAR(512) NULL,
  expires_at DATETIME(3) NOT NULL,
  revoked_at DATETIME(3) NULL,
  last_seen_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_sessions_token (token_hash),
  KEY idx_sessions_student (student_id, revoked_at, expires_at),
  KEY idx_sessions_admin (admin_id, revoked_at, expires_at),
  KEY idx_sessions_expiry (expires_at),
  CONSTRAINT fk_sessions_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE RESTRICT,
  CONSTRAINT fk_sessions_admin FOREIGN KEY (admin_id) REFERENCES admins(id) ON DELETE RESTRICT,
  CONSTRAINT ck_sessions_actor CHECK (
    (role = 'STUDENT' AND student_id IS NOT NULL AND admin_id IS NULL) OR
    (role = 'ADMIN' AND admin_id IS NOT NULL AND student_id IS NULL) OR
    (role = 'SUPERADMIN' AND student_id IS NULL AND admin_id IS NULL)
  ),
  CONSTRAINT ck_sessions_expiry CHECK (expires_at > created_at),
  CONSTRAINT ck_sessions_token CHECK (token_hash REGEXP '^[a-f0-9]{64}$'),
  CONSTRAINT ck_sessions_csrf CHECK (csrf_token_hash REGEXP '^[a-f0-9]{64}$')
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- statement-breakpoint
CREATE TABLE auth_challenges (
  id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  role ENUM('ADMIN', 'SUPERADMIN') NOT NULL,
  admin_id BIGINT UNSIGNED NULL,
  challenge_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  attempts TINYINT UNSIGNED NOT NULL DEFAULT 0,
  expires_at DATETIME(3) NOT NULL,
  consumed_at DATETIME(3) NULL,
  ip_address VARCHAR(45) CHARACTER SET ascii NULL,
  user_agent VARCHAR(512) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_challenges_hash (challenge_hash),
  KEY idx_challenges_admin (admin_id, expires_at),
  KEY idx_challenges_expiry (expires_at),
  CONSTRAINT fk_challenges_admin FOREIGN KEY (admin_id) REFERENCES admins(id) ON DELETE RESTRICT,
  CONSTRAINT ck_challenges_actor CHECK (
    (role = 'ADMIN' AND admin_id IS NOT NULL) OR (role = 'SUPERADMIN' AND admin_id IS NULL)
  ),
  CONSTRAINT ck_challenges_expiry CHECK (expires_at > created_at),
  CONSTRAINT ck_challenges_attempts CHECK (attempts <= 10),
  CONSTRAINT ck_challenges_hash CHECK (challenge_hash REGEXP '^[a-f0-9]{64}$')
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- statement-breakpoint
CREATE TABLE email_announcements (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  sender_name VARCHAR(150) NOT NULL,
  audience ENUM('ALL_ACTIVE_ADMINS', 'SPECIFIC_ADMIN') NOT NULL,
  recipient_admin_id BIGINT UNSIGNED NULL,
  subject VARCHAR(255) NOT NULL,
  message MEDIUMTEXT NOT NULL,
  status ENUM('DRAFT', 'QUEUED', 'SENDING', 'SENT', 'PARTIAL', 'FAILED') NOT NULL DEFAULT 'DRAFT',
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  KEY idx_announcements_status_created (status, created_at),
  CONSTRAINT fk_announcements_recipient FOREIGN KEY (recipient_admin_id) REFERENCES admins(id) ON DELETE RESTRICT,
  CONSTRAINT ck_announcements_audience CHECK (
    (audience = 'ALL_ACTIVE_ADMINS' AND recipient_admin_id IS NULL) OR
    (audience = 'SPECIFIC_ADMIN' AND recipient_admin_id IS NOT NULL)
  ),
  CONSTRAINT ck_announcements_subject CHECK (CHAR_LENGTH(TRIM(subject)) > 0),
  CONSTRAINT ck_announcements_message CHECK (CHAR_LENGTH(TRIM(message)) > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- statement-breakpoint
CREATE TABLE email_logs (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  announcement_id BIGINT UNSIGNED NOT NULL,
  recipient_admin_id BIGINT UNSIGNED NOT NULL,
  recipient_email VARCHAR(254) NOT NULL,
  subject VARCHAR(255) NOT NULL,
  sender_name VARCHAR(150) NOT NULL,
  status ENUM('PENDING', 'SENT', 'FAILED') NOT NULL DEFAULT 'PENDING',
  attempts SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  provider_message_id VARCHAR(255) NULL,
  last_error VARCHAR(1000) NULL,
  sent_at DATETIME(3) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_email_recipient (announcement_id, recipient_admin_id),
  KEY idx_email_recipient_date (recipient_admin_id, created_at),
  KEY idx_email_status_date (status, created_at),
  CONSTRAINT fk_email_announcement FOREIGN KEY (announcement_id) REFERENCES email_announcements(id) ON DELETE RESTRICT,
  CONSTRAINT fk_email_admin FOREIGN KEY (recipient_admin_id) REFERENCES admins(id) ON DELETE RESTRICT,
  CONSTRAINT ck_email_sent CHECK (
    (status = 'SENT' AND sent_at IS NOT NULL) OR (status IN ('PENDING', 'FAILED') AND sent_at IS NULL)
  )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
