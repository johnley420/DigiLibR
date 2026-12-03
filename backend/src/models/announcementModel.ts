import type { UpsertResult } from 'mariadb';
import { getDatabasePool } from '../config/database.js';
import type { DatabaseExecutor } from '../types/database.js';

export type AnnouncementStatus = 'DRAFT' | 'QUEUED' | 'SENDING' | 'SENT' | 'PARTIAL' | 'FAILED';
export type AnnouncementAudience = 'ALL_ACTIVE_ADMINS' | 'SPECIFIC_ADMIN';

export interface AnnouncementRecipient { id: string; fullName: string; email: string }
export interface AnnouncementRecord {
  id: string;
  senderName: string;
  audience: AnnouncementAudience;
  recipientAdminId: string | null;
  subject: string;
  message: string;
  status: AnnouncementStatus;
  createdAt: string;
  updatedAt: string;
  totalRecipients: number;
  sentCount: number;
  failedCount: number;
}

export interface EmailLogRecord {
  id: string;
  announcementId: string;
  recipientAdminId: string;
  recipientEmail: string;
  subject: string;
  senderName: string;
  status: 'PENDING' | 'SENT' | 'FAILED';
  attempts: number;
  providerMessageId: string | null;
  lastError: string | null;
  sentAt: string | null;
  createdAt: string;
  updatedAt: string;
}

interface AnnouncementRow extends Omit<AnnouncementRecord, 'id' | 'recipientAdminId' | 'totalRecipients' | 'sentCount' | 'failedCount'> { id: bigint; recipientAdminId: bigint | null; totalRecipients: bigint; sentCount: bigint; failedCount: bigint }
interface EmailLogRow extends Omit<EmailLogRecord, 'id' | 'announcementId' | 'recipientAdminId' | 'attempts'> { id: bigint; announcementId: bigint; recipientAdminId: bigint; attempts: number }

function where(filters: { q: string; status?: AnnouncementStatus }) {
  const clauses: string[] = [];
  const values: unknown[] = [];
  if (filters.status) { clauses.push('ea.status = ?'); values.push(filters.status); }
  if (filters.q) { clauses.push('(ea.subject LIKE ? OR ea.message LIKE ? OR ea.sender_name LIKE ?)'); const term = `%${filters.q}%`; values.push(term, term, term); }
  return { sql: clauses.length ? clauses.join(' AND ') : '1 = 1', values };
}

function mapAnnouncement(row: AnnouncementRow): AnnouncementRecord {
  return { ...row, id: String(row.id), recipientAdminId: row.recipientAdminId === null ? null : String(row.recipientAdminId), totalRecipients: Number(row.totalRecipients), sentCount: Number(row.sentCount), failedCount: Number(row.failedCount) };
}

function mapLog(row: EmailLogRow): EmailLogRecord {
  return { ...row, id: String(row.id), announcementId: String(row.announcementId), recipientAdminId: String(row.recipientAdminId) };
}

export const announcementModel = {
  async recipients(audience: AnnouncementAudience, recipientAdminId: string | undefined, executor: DatabaseExecutor = getDatabasePool()) {
    const rows = await executor.query<{ id: bigint; fullName: string; email: string }[]>(audience === 'ALL_ACTIVE_ADMINS'
      ? "SELECT id, full_name AS fullName, email FROM admins WHERE status = 'ACTIVE' ORDER BY full_name"
      : "SELECT id, full_name AS fullName, email FROM admins WHERE id = ? AND status = 'ACTIVE'", audience === 'ALL_ACTIVE_ADMINS' ? [] : [recipientAdminId]);
    return rows.map((row) => ({ ...row, id: String(row.id) }));
  },

  async create(input: { senderName: string; audience: AnnouncementAudience; recipientAdminId?: string; subject: string; message: string; recipients: AnnouncementRecipient[] }, executor: DatabaseExecutor) {
    const result = await executor.query<UpsertResult>(`INSERT INTO email_announcements (sender_name, audience, recipient_admin_id, subject, message, status)
      VALUES (?, ?, ?, ?, ?, 'QUEUED')`, [input.senderName, input.audience, input.recipientAdminId ?? null, input.subject, input.message]);
    const id = String(result.insertId);
    for (const recipient of input.recipients) {
      await executor.query(`INSERT INTO email_logs (announcement_id, recipient_admin_id, recipient_email, subject, sender_name)
        VALUES (?, ?, ?, ?, ?)`, [id, recipient.id, recipient.email, input.subject, input.senderName]);
    }
    return id;
  },

  async list(filters: { q: string; status?: AnnouncementStatus; page: number; pageSize: number }, executor: DatabaseExecutor = getDatabasePool()) {
    const condition = where(filters);
    const offset = (filters.page - 1) * filters.pageSize;
    const totalRows = await executor.query<{ total: bigint }[]>(`SELECT COUNT(*) AS total FROM email_announcements ea WHERE ${condition.sql}`, condition.values);
    const rows = await executor.query<AnnouncementRow[]>(`SELECT ea.id, ea.sender_name AS senderName, ea.audience, ea.recipient_admin_id AS recipientAdminId,
      ea.subject, ea.message, ea.status, ea.created_at AS createdAt, ea.updated_at AS updatedAt,
      COUNT(el.id) AS totalRecipients, SUM(el.status = 'SENT') AS sentCount, SUM(el.status = 'FAILED') AS failedCount
      FROM email_announcements ea LEFT JOIN email_logs el ON el.announcement_id = ea.id
      WHERE ${condition.sql} GROUP BY ea.id ORDER BY ea.created_at DESC, ea.id DESC LIMIT ? OFFSET ?`, [...condition.values, filters.pageSize, offset]);
    const totalItems = Number(totalRows[0]?.total ?? 0);
    return { items: rows.map(mapAnnouncement), pagination: { page: filters.page, pageSize: filters.pageSize, totalItems, totalPages: Math.max(1, Math.ceil(totalItems / filters.pageSize)) } };
  },

  async findById(id: string, executor: DatabaseExecutor = getDatabasePool()) {
    const rows = await executor.query<AnnouncementRow[]>(`SELECT ea.id, ea.sender_name AS senderName, ea.audience, ea.recipient_admin_id AS recipientAdminId,
      ea.subject, ea.message, ea.status, ea.created_at AS createdAt, ea.updated_at AS updatedAt,
      COUNT(el.id) AS totalRecipients, SUM(el.status = 'SENT') AS sentCount, SUM(el.status = 'FAILED') AS failedCount
      FROM email_announcements ea LEFT JOIN email_logs el ON el.announcement_id = ea.id WHERE ea.id = ? GROUP BY ea.id`, [id]);
    return rows[0] ? mapAnnouncement(rows[0]) : null;
  },

  async logs(announcementId: string, executor: DatabaseExecutor = getDatabasePool()) {
    const rows = await executor.query<EmailLogRow[]>(`SELECT id, announcement_id AS announcementId, recipient_admin_id AS recipientAdminId,
      recipient_email AS recipientEmail, subject, sender_name AS senderName, status, attempts, provider_message_id AS providerMessageId,
      last_error AS lastError, sent_at AS sentAt, created_at AS createdAt, updated_at AS updatedAt
      FROM email_logs WHERE announcement_id = ? ORDER BY created_at, id`, [announcementId]);
    return rows.map(mapLog);
  },

  async markSending(id: string, executor: DatabaseExecutor) { await executor.query("UPDATE email_announcements SET status = 'SENDING' WHERE id = ?", [id]); },
  async markLogSent(id: string, providerMessageId: string | null, executor: DatabaseExecutor) {
    await executor.query("UPDATE email_logs SET status = 'SENT', attempts = attempts + 1, provider_message_id = ?, last_error = NULL, sent_at = CURRENT_TIMESTAMP(3) WHERE id = ?", [providerMessageId, id]);
  },
  async markLogFailed(id: string, error: string, executor: DatabaseExecutor) {
    await executor.query("UPDATE email_logs SET status = 'FAILED', attempts = attempts + 1, last_error = ? WHERE id = ?", [error.slice(0, 1000), id]);
  },
  async finalize(id: string, executor: DatabaseExecutor) {
    const rows = await executor.query<{ total: bigint; sent: bigint; failed: bigint }[]>("SELECT COUNT(*) AS total, SUM(status = 'SENT') AS sent, SUM(status = 'FAILED') AS failed FROM email_logs WHERE announcement_id = ?", [id]);
    const total = Number(rows[0]?.total ?? 0); const sent = Number(rows[0]?.sent ?? 0); const failed = Number(rows[0]?.failed ?? 0);
    const status: AnnouncementStatus = sent === total && total > 0 ? 'SENT' : sent > 0 && failed > 0 ? 'PARTIAL' : 'FAILED';
    await executor.query('UPDATE email_announcements SET status = ? WHERE id = ?', [status, id]);
    return status;
  },
};
