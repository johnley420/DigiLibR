import type { Request, RequestHandler } from 'express';
import { getDatabasePool, withTransaction } from '../config/database.js';
import { activityModel } from '../models/activityModel.js';
import { announcementModel } from '../models/announcementModel.js';
import { sendAnnouncementEmail } from '../services/emailService.js';
import { announcementIdParamSchema, announcementListQuerySchema, sendAnnouncementBodySchema } from '../validators/announcementValidators.js';
import { AppError } from '../utils/AppError.js';

function parseOrThrow<T>(schema: { safeParse: (value: unknown) => { success: true; data: T } | { success: false; error: { issues: { path: PropertyKey[]; message: string }[] } } }, value: unknown): T {
  const parsed = schema.safeParse(value);
  if (parsed.success) return parsed.data;
  const fields: Record<string, string[]> = {};
  for (const issue of parsed.error.issues) (fields[String(issue.path[0] ?? 'body')] ??= []).push(issue.message);
  throw new AppError(422, 'VALIDATION_ERROR', 'Please check the highlighted fields.', fields);
}

function context(request: Request) { return { ipAddress: request.ip?.slice(0, 45), userAgent: request.get('user-agent')?.slice(0, 512) }; }

export const listAnnouncementRecipients: RequestHandler = async (_request, response) => {
  response.json({ success: true, data: await announcementModel.recipients('ALL_ACTIVE_ADMINS', undefined) });
};

export const listAnnouncements: RequestHandler = async (request, response) => {
  response.json({ success: true, data: await announcementModel.list(parseOrThrow(announcementListQuerySchema, request.query)) });
};

export const getAnnouncement: RequestHandler = async (request, response) => {
  const params = parseOrThrow(announcementIdParamSchema, request.params);
  const announcement = await announcementModel.findById(params.id);
  if (!announcement) throw new AppError(404, 'ANNOUNCEMENT_NOT_FOUND', 'Announcement not found.');
  response.json({ success: true, data: { ...announcement, logs: await announcementModel.logs(params.id) } });
};

export const sendAnnouncement: RequestHandler = async (request, response) => {
  const body = parseOrThrow(sendAnnouncementBodySchema, request.body);
  const recipients = await announcementModel.recipients(body.audience, body.recipientAdminId);
  if (!recipients.length) throw new AppError(422, 'NO_RECIPIENTS', 'No active Admin recipients were found.', { recipientAdminId: ['Choose an active Admin recipient.'] });
  const id = await withTransaction(async (connection) => {
    const announcementId = await announcementModel.create({ senderName: request.auth!.fullName, audience: body.audience, recipientAdminId: body.recipientAdminId, subject: body.subject, message: body.message, recipients }, connection);
    await activityModel.insertAdmin({ actor: { role: 'SUPERADMIN', name: request.auth!.fullName }, action: 'ANNOUNCEMENT_SEND', targetType: 'announcement', targetId: announcementId, targetLabel: body.subject, description: `Sent announcement "${body.subject}" to ${recipients.length} Admin recipient(s).`, metadata: { audience: body.audience, recipientCount: recipients.length }, ...context(request) }, connection);
    return announcementId;
  });
  const pool = getDatabasePool();
  await announcementModel.markSending(id, pool);
  for (const log of await announcementModel.logs(id, pool)) {
    try {
      const messageId = await sendAnnouncementEmail({ to: log.recipientEmail, subject: body.subject, text: body.message });
      await announcementModel.markLogSent(log.id, messageId, pool);
    } catch (error) {
      await announcementModel.markLogFailed(log.id, error instanceof Error ? error.message : 'Email delivery failed.', pool);
    }
  }
  await announcementModel.finalize(id, pool);
  response.status(201).json({ success: true, data: { ...(await announcementModel.findById(id, pool)), logs: await announcementModel.logs(id, pool) } });
};
