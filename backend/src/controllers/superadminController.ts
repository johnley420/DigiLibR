import type { Request, RequestHandler } from 'express';
import bcrypt from 'bcrypt';
import { withTransaction } from '../config/database.js';
import { env } from '../config/env.js';
import { activityModel } from '../models/activityModel.js';
import { adminResearchModel } from '../models/adminResearchModel.js';
import { adminStudentModel } from '../models/adminStudentModel.js';
import { superadminModel } from '../models/superadminModel.js';
import { adminStudentBodySchema, adminStudentIdParamSchema, adminStudentListQuerySchema, adminStudentStatusBodySchema } from '../validators/adminStudentValidators.js';
import { adminResearchListQuerySchema } from '../validators/adminResearchValidators.js';
import { adminIdParamSchema, adminListQuerySchema, adminStatusBodySchema, createAdminBodySchema, updateAdminBodySchema } from '../validators/superadminValidators.js';
import { AppError } from '../utils/AppError.js';

function parseOrThrow<T>(schema: { safeParse: (value: unknown) => { success: true; data: T } | { success: false; error: { issues: { path: PropertyKey[]; message: string }[] } } }, value: unknown): T {
  const parsed = schema.safeParse(value);
  if (parsed.success) return parsed.data;
  const fields: Record<string, string[]> = {};
  for (const issue of parsed.error.issues) (fields[String(issue.path[0] ?? 'body')] ??= []).push(issue.message);
  throw new AppError(422, 'VALIDATION_ERROR', 'Please check the highlighted fields.', fields);
}

function context(request: Request) { return { ipAddress: request.ip?.slice(0, 45), userAgent: request.get('user-agent')?.slice(0, 512) }; }
function actor() { return { role: 'SUPERADMIN' as const, name: env.SUPER_ADMIN_DISPLAY_NAME }; }
function duplicate(error: unknown, field: 'email' | 'lrn') {
  return error && typeof error === 'object' && 'code' in error && error.code === 'ER_DUP_ENTRY'
    ? new AppError(409, field === 'email' ? 'DUPLICATE_EMAIL' : 'DUPLICATE_LRN', field === 'email' ? 'An Admin with this email already exists.' : 'A student with this LRN already exists.', { [field]: ['This value is already registered.'] }) : undefined;
}

export const listAdmins: RequestHandler = async (request, response) => {
  response.json({ success: true, data: await superadminModel.listAdmins(parseOrThrow(adminListQuerySchema, request.query)) });
};

export const getAdmin: RequestHandler = async (request, response) => {
  const params = parseOrThrow(adminIdParamSchema, request.params);
  const admin = await superadminModel.findAdminById(params.id);
  if (!admin) throw new AppError(404, 'ADMIN_NOT_FOUND', 'Admin account not found.');
  response.json({ success: true, data: admin });
};

export const createAdmin: RequestHandler = async (request, response) => {
  const body = parseOrThrow(createAdminBodySchema, request.body);
  try {
    const id = await withTransaction(async (connection) => {
      const adminId = await superadminModel.createAdmin({ ...body, passwordHash: await bcrypt.hash(body.password, 12) }, connection);
      await activityModel.insertAdmin({ actor: actor(), action: 'ADMIN_CREATE', targetType: 'admin', targetId: adminId, targetLabel: body.fullName, description: `Created Admin "${body.fullName}".`, metadata: { email: body.email }, ...context(request) }, connection);
      return adminId;
    });
    response.status(201).json({ success: true, data: await superadminModel.findAdminById(id) });
  } catch (error) { throw duplicate(error, 'email') ?? error; }
};

export const updateAdmin: RequestHandler = async (request, response) => {
  const params = parseOrThrow(adminIdParamSchema, request.params);
  const body = parseOrThrow(updateAdminBodySchema, request.body);
  const existing = await superadminModel.findAdminById(params.id);
  if (!existing) throw new AppError(404, 'ADMIN_NOT_FOUND', 'Admin account not found.');
  try {
    await withTransaction(async (connection) => {
      await superadminModel.updateAdmin(params.id, body, connection);
      await activityModel.insertAdmin({ actor: actor(), action: 'ADMIN_UPDATE', targetType: 'admin', targetId: params.id, targetLabel: body.fullName, description: `Updated Admin "${body.fullName}".`, metadata: { previousEmail: existing.email }, ...context(request) }, connection);
    });
    response.json({ success: true, data: await superadminModel.findAdminById(params.id) });
  } catch (error) { throw duplicate(error, 'email') ?? error; }
};

export const setAdminStatus: RequestHandler = async (request, response) => {
  const params = parseOrThrow(adminIdParamSchema, request.params);
  const body = parseOrThrow(adminStatusBodySchema, request.body);
  const existing = await superadminModel.findAdminById(params.id);
  if (!existing) throw new AppError(404, 'ADMIN_NOT_FOUND', 'Admin account not found.');
  await withTransaction(async (connection) => {
    await superadminModel.setAdminStatus(params.id, body.status, connection);
    await activityModel.insertAdmin({ actor: actor(), action: `ADMIN_${body.status}`, targetType: 'admin', targetId: params.id, targetLabel: existing.fullName, description: `Set Admin "${existing.fullName}" to ${body.status}.`, metadata: { previousStatus: existing.status, nextStatus: body.status }, ...context(request) }, connection);
  });
  response.json({ success: true, data: await superadminModel.findAdminById(params.id) });
};

export const researchOverview: RequestHandler = async (request, response) => {
  const query = parseOrThrow(adminResearchListQuerySchema, request.query);
  response.json({ success: true, data: await adminResearchModel.list(query) });
};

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
      const result = await connection.query<{ insertId: bigint }>('INSERT INTO students (full_name, lrn, grade_level, section, academic_year, created_by_admin_id, created_by_superadmin) VALUES (?, ?, NULL, NULL, NULL, NULL, TRUE)', [body.fullName, body.lrn]);
      const studentId = String(result.insertId);
      await activityModel.insertAdmin({ actor: actor(), action: 'STUDENT_CREATE', targetType: 'student', targetId: studentId, targetLabel: body.fullName, description: `Created student "${body.fullName}".`, metadata: { lrn: body.lrn }, ...context(request) }, connection);
      return studentId;
    });
    response.status(201).json({ success: true, data: await adminStudentModel.findById(id) });
  } catch (error) { throw duplicate(error, 'lrn') ?? error; }
};

export const updateStudent: RequestHandler = async (request, response) => {
  const params = parseOrThrow(adminStudentIdParamSchema, request.params);
  const body = parseOrThrow(adminStudentBodySchema, request.body);
  const existing = await adminStudentModel.findById(params.id);
  if (!existing) throw new AppError(404, 'STUDENT_NOT_FOUND', 'Student record not found.');
  try {
    await withTransaction(async (connection) => {
      await adminStudentModel.update(params.id, body, connection);
      await activityModel.insertAdmin({ actor: actor(), action: 'STUDENT_UPDATE', targetType: 'student', targetId: params.id, targetLabel: body.fullName, description: `Updated student "${body.fullName}".`, metadata: { previousName: existing.fullName }, ...context(request) }, connection);
    });
    response.json({ success: true, data: await adminStudentModel.findById(params.id) });
  } catch (error) { throw duplicate(error, 'lrn') ?? error; }
};

export const setStudentStatus: RequestHandler = async (request, response) => {
  const params = parseOrThrow(adminStudentIdParamSchema, request.params);
  const body = parseOrThrow(adminStudentStatusBodySchema, request.body);
  const existing = await adminStudentModel.findById(params.id);
  if (!existing) throw new AppError(404, 'STUDENT_NOT_FOUND', 'Student record not found.');
  await withTransaction(async (connection) => {
    await adminStudentModel.setStatus(params.id, body.status, connection);
    await activityModel.insertAdmin({ actor: actor(), action: body.status === 'ACTIVE' ? 'STUDENT_ACTIVATE' : 'STUDENT_SUSPEND', targetType: 'student', targetId: params.id, targetLabel: existing.fullName, description: `${body.status === 'ACTIVE' ? 'Activated' : 'Suspended'} student "${existing.fullName}".`, metadata: { previousStatus: existing.status, nextStatus: body.status }, ...context(request) }, connection);
  });
  response.json({ success: true, data: await adminStudentModel.findById(params.id) });
};
