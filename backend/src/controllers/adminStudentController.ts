import type { Request, RequestHandler } from 'express';
import { withTransaction } from '../config/database.js';
import { activityModel } from '../models/activityModel.js';
import { adminStudentModel } from '../models/adminStudentModel.js';
import { adminStudentBodySchema, adminStudentIdParamSchema, adminStudentListQuerySchema, adminStudentLogQuerySchema, adminStudentStatusBodySchema } from '../validators/adminStudentValidators.js';
import { AppError } from '../utils/AppError.js';

function parseOrThrow<T>(schema: { safeParse: (value: unknown) => { success: true; data: T } | { success: false; error: { issues: { path: PropertyKey[]; message: string }[] } } }, value: unknown): T {
  const parsed = schema.safeParse(value);
  if (parsed.success) return parsed.data;
  const fields: Record<string, string[]> = {};
  for (const issue of parsed.error.issues) (fields[String(issue.path[0] ?? 'body')] ??= []).push(issue.message);
  throw new AppError(422, 'VALIDATION_ERROR', 'Please check the highlighted fields.', fields);
}

function context(request: Request) { return { ipAddress: request.ip?.slice(0, 45), userAgent: request.get('user-agent')?.slice(0, 512) }; }
function actor(request: Request) { return { role: 'ADMIN' as const, id: request.auth!.id, name: request.auth!.fullName }; }
function duplicateLrn(error: unknown): AppError | undefined {
  return error && typeof error === 'object' && 'code' in error && error.code === 'ER_DUP_ENTRY'
    ? new AppError(409, 'DUPLICATE_LRN', 'A student with this LRN already exists.', { lrn: ['This LRN is already registered.'] }) : undefined;
}

export const listStudents: RequestHandler = async (request, response) => {
  const query = parseOrThrow(adminStudentListQuerySchema, request.query);
  response.json({ success: true, data: await adminStudentModel.list(query) });
};

export const getStudent: RequestHandler = async (request, response) => {
  const params = parseOrThrow(adminStudentIdParamSchema, request.params);
  const student = await adminStudentModel.findById(params.id);
  if (!student) throw new AppError(404, 'STUDENT_NOT_FOUND', 'Student record not found.');
  response.json({ success: true, data: student });
};

export const createStudent: RequestHandler = async (request, response) => {
  const body = parseOrThrow(adminStudentBodySchema, request.body);
  try {
    const id = await withTransaction(async (connection) => {
      const studentId = await adminStudentModel.create({ ...body, createdByAdminId: request.auth!.id }, connection);
      await activityModel.insertAdmin({ actor: actor(request), action: 'STUDENT_CREATE', targetType: 'student', targetId: studentId, targetLabel: body.fullName, description: `Created student "${body.fullName}".`, metadata: { lrn: body.lrn }, ...context(request) }, connection);
      return studentId;
    });
    response.status(201).json({ success: true, data: await adminStudentModel.findById(id) });
  } catch (error) { throw duplicateLrn(error) ?? error; }
};

export const updateStudent: RequestHandler = async (request, response) => {
  const params = parseOrThrow(adminStudentIdParamSchema, request.params);
  const body = parseOrThrow(adminStudentBodySchema, request.body);
  const existing = await adminStudentModel.findById(params.id);
  if (!existing) throw new AppError(404, 'STUDENT_NOT_FOUND', 'Student record not found.');
  try {
    await withTransaction(async (connection) => {
      await adminStudentModel.update(params.id, body, connection);
      await activityModel.insertAdmin({ actor: actor(request), action: 'STUDENT_UPDATE', targetType: 'student', targetId: params.id, targetLabel: body.fullName, description: `Updated student "${body.fullName}".`, metadata: { previousName: existing.fullName }, ...context(request) }, connection);
    });
    response.json({ success: true, data: await adminStudentModel.findById(params.id) });
  } catch (error) { throw duplicateLrn(error) ?? error; }
};

export const setStudentStatus: RequestHandler = async (request, response) => {
  const params = parseOrThrow(adminStudentIdParamSchema, request.params);
  const body = parseOrThrow(adminStudentStatusBodySchema, request.body);
  const existing = await adminStudentModel.findById(params.id);
  if (!existing) throw new AppError(404, 'STUDENT_NOT_FOUND', 'Student record not found.');
  await withTransaction(async (connection) => {
    await adminStudentModel.setStatus(params.id, body.status, connection);
    await activityModel.insertAdmin({ actor: actor(request), action: body.status === 'ACTIVE' ? 'STUDENT_ACTIVATE' : 'STUDENT_SUSPEND', targetType: 'student', targetId: params.id, targetLabel: existing.fullName, description: `${body.status === 'ACTIVE' ? 'Activated' : 'Suspended'} student "${existing.fullName}".`, metadata: { previousStatus: existing.status, nextStatus: body.status }, ...context(request) }, connection);
  });
  response.json({ success: true, data: await adminStudentModel.findById(params.id) });
};

export const listStudentLogs: RequestHandler = async (request, response) => {
  const query = parseOrThrow(adminStudentLogQuerySchema, request.query);
  response.json({ success: true, data: await adminStudentModel.logs(query) });
};
