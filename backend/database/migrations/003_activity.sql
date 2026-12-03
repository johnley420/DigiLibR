-- Snapshot fields preserve historical analytics after a document is edited or removed.
CREATE TABLE research_views (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  student_id BIGINT UNSIGNED NOT NULL,
  research_id BIGINT UNSIGNED NULL,
  research_title VARCHAR(500) NOT NULL,
  research_type ENUM('QUALITATIVE', 'QUANTITATIVE') NOT NULL,
  viewed_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  KEY idx_views_student_date (student_id, viewed_at),
  KEY idx_views_research_date (research_id, viewed_at),
  KEY idx_views_type_date (research_type, viewed_at),
  KEY idx_views_date (viewed_at),
  CONSTRAINT fk_views_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE RESTRICT,
  CONSTRAINT fk_views_research FOREIGN KEY (research_id) REFERENCES research(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- statement-breakpoint
CREATE TABLE research_downloads (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  student_id BIGINT UNSIGNED NOT NULL,
  research_id BIGINT UNSIGNED NULL,
  research_title VARCHAR(500) NOT NULL,
  research_type ENUM('QUALITATIVE', 'QUANTITATIVE') NOT NULL,
  downloaded_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  KEY idx_downloads_student_date (student_id, downloaded_at),
  KEY idx_downloads_research_date (research_id, downloaded_at),
  KEY idx_downloads_type_date (research_type, downloaded_at),
  KEY idx_downloads_date (downloaded_at),
  CONSTRAINT fk_downloads_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE RESTRICT,
  CONSTRAINT fk_downloads_research FOREIGN KEY (research_id) REFERENCES research(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- statement-breakpoint
CREATE TABLE student_search_history (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  student_id BIGINT UNSIGNED NOT NULL,
  search_query VARCHAR(500) NOT NULL DEFAULT '',
  research_type ENUM('QUALITATIVE', 'QUANTITATIVE') NULL,
  filters JSON NULL,
  searched_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  KEY idx_searches_student_date (student_id, searched_at),
  KEY idx_searches_student_type_date (student_id, research_type, searched_at),
  CONSTRAINT fk_searches_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE RESTRICT,
  CONSTRAINT ck_searches_filters CHECK (filters IS NULL OR JSON_TYPE(filters) = 'OBJECT')
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- statement-breakpoint
CREATE TABLE student_activity_logs (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  student_id BIGINT UNSIGNED NOT NULL,
  student_name VARCHAR(150) NOT NULL,
  action VARCHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  research_id BIGINT UNSIGNED NULL,
  research_title VARCHAR(500) NULL,
  research_type ENUM('QUALITATIVE', 'QUANTITATIVE') NULL,
  metadata JSON NULL,
  ip_address VARCHAR(45) CHARACTER SET ascii NULL,
  user_agent VARCHAR(512) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  KEY idx_student_logs_student_date (student_id, created_at, id),
  KEY idx_student_logs_action_date (action, created_at),
  KEY idx_student_logs_type_date (research_type, created_at),
  KEY idx_student_logs_research (research_id),
  KEY idx_student_logs_created (created_at, id),
  CONSTRAINT fk_student_logs_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE RESTRICT,
  CONSTRAINT fk_student_logs_research FOREIGN KEY (research_id) REFERENCES research(id) ON DELETE SET NULL,
  CONSTRAINT ck_student_logs_action CHECK (action REGEXP '^[A-Z][A-Z0-9_]{0,63}$'),
  CONSTRAINT ck_student_logs_metadata CHECK (metadata IS NULL OR JSON_TYPE(metadata) = 'OBJECT')
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- statement-breakpoint
CREATE TABLE admin_activity_logs (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  admin_id BIGINT UNSIGNED NULL,
  actor_role ENUM('ADMIN', 'SUPERADMIN') NOT NULL,
  admin_name VARCHAR(150) NOT NULL,
  action VARCHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  target_type VARCHAR(50) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  target_id VARCHAR(64) CHARACTER SET ascii COLLATE ascii_bin NULL,
  target_label VARCHAR(500) NULL,
  description VARCHAR(1000) NOT NULL,
  metadata JSON NULL,
  ip_address VARCHAR(45) CHARACTER SET ascii NULL,
  user_agent VARCHAR(512) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  KEY idx_admin_logs_admin_date (admin_id, created_at, id),
  KEY idx_admin_logs_action_date (action, created_at),
  KEY idx_admin_logs_target (target_type, target_id),
  KEY idx_admin_logs_created (created_at, id),
  CONSTRAINT fk_admin_logs_actor FOREIGN KEY (admin_id) REFERENCES admins(id) ON DELETE RESTRICT,
  CONSTRAINT ck_admin_logs_actor CHECK (
    (actor_role = 'ADMIN' AND admin_id IS NOT NULL) OR
    (actor_role = 'SUPERADMIN' AND admin_id IS NULL)
  ),
  CONSTRAINT ck_admin_logs_action CHECK (action REGEXP '^[A-Z][A-Z0-9_]{0,63}$'),
  CONSTRAINT ck_admin_logs_metadata CHECK (metadata IS NULL OR JSON_TYPE(metadata) = 'OBJECT')
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
