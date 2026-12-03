-- Nullable for compatibility with pre-authentication rows. Phase 3 rejects
-- unbound legacy sessions/challenges and always supplies both fingerprints.
ALTER TABLE auth_sessions
  ADD COLUMN credential_fingerprint CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NULL AFTER csrf_token_hash,
  ADD CONSTRAINT ck_sessions_fingerprint CHECK (credential_fingerprint IS NULL OR credential_fingerprint REGEXP '^[a-f0-9]{64}$');

-- statement-breakpoint
ALTER TABLE auth_challenges
  ADD COLUMN csrf_token_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NULL AFTER challenge_hash,
  ADD COLUMN credential_fingerprint CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NULL AFTER csrf_token_hash,
  ADD CONSTRAINT ck_challenges_csrf CHECK (csrf_token_hash IS NULL OR csrf_token_hash REGEXP '^[a-f0-9]{64}$'),
  ADD CONSTRAINT ck_challenges_fingerprint CHECK (credential_fingerprint IS NULL OR credential_fingerprint REGEXP '^[a-f0-9]{64}$');

-- statement-breakpoint
UPDATE auth_sessions SET revoked_at = COALESCE(revoked_at, UTC_TIMESTAMP(3));

-- statement-breakpoint
UPDATE auth_challenges SET consumed_at = COALESCE(consumed_at, UTC_TIMESTAMP(3));
