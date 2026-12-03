import type { RequestHandler } from 'express';
import { adminAuditModel } from '../models/adminAuditModel.js';
import { adminAuditLogQuerySchema } from '../validators/adminAuditValidators.js';
import { AppError } from '../utils/AppError.js';

function parseOrThrow<T>(schema: { safeParse: (value: unknown) => { success: true; data: T } | { success: false; error: { issues: { path: PropertyKey[]; message: string }[] } } }, value: unknown): T {
  const parsed = schema.safeParse(value);
  if (parsed.success) return parsed.data;
  const fields: Record<string, string[]> = {};
  for (const issue of parsed.error.issues) (fields[String(issue.path[0] ?? 'query')] ??= []).push(issue.message);
  throw new AppError(422, 'VALIDATION_ERROR', 'Please check the highlighted fields.', fields);
}

export const listAdminAuditLogs: RequestHandler = async (request, response) => {
  const query = parseOrThrow(adminAuditLogQuerySchema, request.query);
  response.json({ success: true, data: await adminAuditModel.list(query) });
};
