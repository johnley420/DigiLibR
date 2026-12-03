# Relational schema — version 5

The executable definitions are in `backend/database/migrations/`. All tables use InnoDB. Text defaults to `utf8mb4_unicode_ci`; identity keys and token digests use binary collations.

## Table catalog

| Table | Key data and relationships |
| --- | --- |
| `admins` | BIGINT primary key; unique email; full name + generated normalized key; bcrypt-format password hash; contact/profile; ACTIVE/SUSPENDED/TERMINATED status; termination and audit timestamps. |
| `students` | BIGINT primary key; unique string LRN; full name + generated normalized key; grade/section/year/profile; ACTIVE/SUSPENDED status; exactly one creator source: an Admin FK or Super Admin flag. |
| `research` | BIGINT primary key; type, title, abstract, keywords, adviser, grade/section/year, publication date; unique safe PDF path, original filename, byte size, page count; required uploader FK; active/archive state and timestamps. |
| `research_members` | Ordered one-to-many researcher names; unique `(research_id, display_order)`; document FK with cascade deletion. |
| `research_views` | Student FK, nullable document FK, immutable title/type snapshots, and view time. |
| `research_downloads` | Student FK, nullable document FK, immutable title/type snapshots, and download time. |
| `student_search_history` | Student FK, search query, optional type, JSON-object filter data, and search time. |
| `student_activity_logs` | Student FK and name snapshot; action; nullable research FK with title/type snapshots; metadata, IP/user agent, and event time. |
| `admin_activity_logs` | Admin FK or explicit Super Admin actor; actor-name snapshot; action; target type/ID/label; description, metadata, request context, and event time. |
| `auth_sessions` | UUID primary key; Student/Admin/Super Admin role; exactly the appropriate account FK or no account FK for the environment-backed Super Admin; unique token digest, CSRF digest, credential fingerprint, expiry, revocation, and last-seen time. |
| `auth_challenges` | UUID primary key; Admin or Super Admin role; matching nullable Admin FK; unique challenge digest, CSRF binding, credential fingerprint, attempts, expiry, consumed timestamp, request context. |
| `email_announcements` | Super Admin sender-name snapshot, audience, optional specific-recipient Admin FK, subject/message, delivery-workflow status, and timestamps. |
| `email_logs` | Announcement/Admin FKs, email/subject/sender snapshots, delivery status/attempts, provider ID, sanitized last-error message, and sent time; unique recipient per announcement. |
| `schema_migrations` | Version primary key, unique filename, SHA-256 checksum, APPLYING/APPLIED/FAILED status, completed statement count, error code, start/completion time, and duration. |

## Main relationships

```mermaid
erDiagram
  admins ||--o{ students : creates
  admins ||--o{ research : uploads
  research ||--o{ research_members : contains
  students ||--o{ research_views : views
  students ||--o{ research_downloads : downloads
  students ||--o{ student_search_history : searches
  students ||--o{ student_activity_logs : acts
  research o|--o{ research_views : referenced_by
  research o|--o{ research_downloads : referenced_by
  research o|--o{ student_activity_logs : referenced_by
  admins o|--o{ admin_activity_logs : acts
  students o|--o{ auth_sessions : authenticates
  admins o|--o{ auth_sessions : authenticates
  admins o|--o{ auth_challenges : verifies
  admins o|--o{ email_announcements : addressed_to
  email_announcements ||--o{ email_logs : deliveries
  admins ||--o{ email_logs : receives
```

Super Admin identities are environment-backed, not an ordinary `admins` row. CHECK constraints distinguish those actors from Admin and Student account references. `admin_activity_logs.target_id` is deliberately a historical polymorphic identifier, not a foreign key that disappears with its target.

## History and deletion rules

| Relationship | On parent deletion | Reason |
| --- | --- | --- |
| Admin → uploaded research, created students, audit events, sessions/challenges, email history | RESTRICT | Termination changes status; ownership and accountability remain available. |
| Student → views/downloads/searches/logs/sessions | RESTRICT | Account suspension preserves recorded engagement. |
| Research → members | CASCADE | Member rows belong only to their research document. |
| Research → views/downloads/student activity | SET NULL | History remains, with stored title/type/name snapshots. |
| Announcement → email delivery logs | RESTRICT | Delivery history remains associated with its message. |

Normal document removal is an archive update. Permanent deletion is a later application workflow with confirmation, an audit entry, transaction handling, and filesystem cleanup; Phase 2 supplies and tests the database semantics only.

## Constraints

- Unique student LRN and case-insensitive Admin email.
- Nonblank names/titles/member names and valid creator/actor combinations.
- Admin password values must have bcrypt hash structure, never plaintext.
- Research archive state must agree with `archived_at`.
- Admin TERMINATED state must agree with `terminated_at`.
- Positive PDF byte size and page count when supplied.
- Ordered members cannot reuse an order within one document.
- Session/challenge digests must be 64 lowercase hex characters; expiration must follow creation.
- Session roles cannot combine Student and Admin identities.
- Search filters and activity metadata must be JSON objects when supplied.
- Email SENT state requires a sent timestamp; other delivery states require it to be null.
- One email delivery row per `(announcement_id, recipient_admin_id)`.

Database constraints complement future HTTP validators. They do not validate PDF signatures, issue/revoke sessions, send email, authorize users, or automatically create audit entries; those are service responsibilities in the corresponding feature phases.

## Index strategy

- Account email/LRN unique indexes support identity lookups; normalized full-name keys support name search and exact-name checks.
- Research composite indexes cover active/type/publication, active/grade/publication, uploader/upload time, and newest uploads.
- Research title prefix and full-text title/abstract/keywords indexes prepare sorting/search; member-name B-tree/full-text indexes prepare researcher searches.
- View/download composite indexes cover each student's timeline, each document's engagement, and research-type timelines.
- Search/audit indexes cover actor/student, action, research type, target, and event time for paginated history queries.
- Session/challenge indexes cover account-based revocation and expiry cleanup.
- Email indexes cover recipient, status, creation time, and duplicate-send prevention.

Statistics should be aggregated from the event tables. No permanent mock view/download totals or example research records are seeded.
