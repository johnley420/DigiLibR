CREATE TABLE research (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  title VARCHAR(500) NOT NULL,
  research_type ENUM('QUALITATIVE', 'QUANTITATIVE') NOT NULL,
  abstract TEXT NULL,
  keywords TEXT NULL,
  adviser VARCHAR(150) NULL,
  grade_level VARCHAR(30) NOT NULL,
  section VARCHAR(100) NULL,
  academic_year VARCHAR(20) NULL,
  date_published DATE NOT NULL,
  pdf_path VARCHAR(255) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  original_filename VARCHAR(255) NOT NULL,
  pdf_size_bytes BIGINT UNSIGNED NOT NULL,
  page_count INT UNSIGNED NULL,
  uploaded_by_admin_id BIGINT UNSIGNED NOT NULL,
  status ENUM('ACTIVE', 'ARCHIVED') NOT NULL DEFAULT 'ACTIVE',
  archived_at DATETIME(3) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_research_pdf_path (pdf_path),
  KEY idx_research_status_type_date (status, research_type, date_published, id),
  KEY idx_research_status_grade_date (status, grade_level, date_published),
  KEY idx_research_uploader_created (uploaded_by_admin_id, created_at),
  KEY idx_research_created (created_at, id),
  KEY idx_research_title (title(191)),
  FULLTEXT KEY ft_research_content (title, abstract, keywords),
  CONSTRAINT fk_research_uploader FOREIGN KEY (uploaded_by_admin_id) REFERENCES admins(id) ON DELETE RESTRICT,
  CONSTRAINT ck_research_title CHECK (CHAR_LENGTH(TRIM(title)) > 0),
  CONSTRAINT ck_research_grade CHECK (CHAR_LENGTH(TRIM(grade_level)) > 0),
  CONSTRAINT ck_research_pdf CHECK (CHAR_LENGTH(pdf_path) > 0 AND pdf_size_bytes > 0),
  CONSTRAINT ck_research_pages CHECK (page_count IS NULL OR page_count > 0),
  CONSTRAINT ck_research_publication CHECK (date_published >= '1900-01-01'),
  CONSTRAINT ck_research_archive CHECK (
    (status = 'ARCHIVED' AND archived_at IS NOT NULL) OR
    (status = 'ACTIVE' AND archived_at IS NULL)
  )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- statement-breakpoint
CREATE TABLE research_members (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  research_id BIGINT UNSIGNED NOT NULL,
  member_name VARCHAR(150) NOT NULL,
  display_order SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_members_order (research_id, display_order),
  KEY idx_members_name (member_name),
  FULLTEXT KEY ft_members_name (member_name),
  CONSTRAINT fk_members_research FOREIGN KEY (research_id) REFERENCES research(id) ON DELETE CASCADE,
  CONSTRAINT ck_members_name CHECK (CHAR_LENGTH(TRIM(member_name)) > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
