import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Request, RequestHandler } from 'express';
import { getDatabasePool, withTransaction } from '../config/database.js';
import { activityModel } from '../models/activityModel.js';
import { adminResearchModel, type AdminResearchFileInput } from '../models/adminResearchModel.js';
import { adminResearchBodySchema, adminResearchIdParamSchema, adminResearchListQuerySchema } from '../validators/adminResearchValidators.js';
import { AppError } from '../utils/AppError.js';

const researchUploadRoot = path.resolve(fileURLToPath(new URL('../../uploads/research', import.meta.url)));

function parseOrThrow<T>(schema: { safeParse: (value: unknown) => { success: true; data: T } | { success: false; error: { issues: { path: PropertyKey[]; message: string }[] } } }, value: unknown): T {
  const parsed = schema.safeParse(value);
  if (parsed.success) return parsed.data;
  const fields: Record<string, string[]> = {};
  for (const issue of parsed.error.issues) (fields[String(issue.path[0] ?? 'body')] ??= []).push(issue.message);
  throw new AppError(422, 'VALIDATION_ERROR', 'Please check the highlighted fields.', fields);
}

function context(request: Request) {
  return { ipAddress: request.ip?.slice(0, 45), userAgent: request.get('user-agent')?.slice(0, 512) };
}

function requirePdf(request: Request) {
  const file = request.file;
  if (!file) throw new AppError(422, 'PDF_REQUIRED', 'A PDF file is required.', { pdf: ['Upload a PDF file.'] });
  if (!file.buffer.subarray(0, 5).equals(Buffer.from('%PDF-'))) {
    throw new AppError(422, 'INVALID_PDF', 'The uploaded file must be a valid PDF.', { pdf: ['Upload a valid PDF file.'] });
  }
  return file;
}

async function storePdf(file: Express.Multer.File): Promise<AdminResearchFileInput & { absolutePath: string }> {
  await mkdir(researchUploadRoot, { recursive: true });
  const pdfPath = `${randomUUID()}.pdf`;
  const absolutePath = path.join(researchUploadRoot, pdfPath);
  await writeFile(absolutePath, file.buffer, { flag: 'wx' });
  return { pdfPath, originalFilename: file.originalname || 'research.pdf', pdfSizeBytes: file.size, absolutePath };
}

async function deleteStoredPdf(pdfPath: string) {
  const absolutePath = path.resolve(researchUploadRoot, pdfPath);
  if (absolutePath !== researchUploadRoot && absolutePath.startsWith(`${researchUploadRoot}${path.sep}`)) await unlink(absolutePath).catch(() => undefined);
}

export const listResearch: RequestHandler = async (request, response) => {
  const query = parseOrThrow(adminResearchListQuerySchema, request.query);
  response.json({ success: true, data: await adminResearchModel.list(query) });
};

export const getResearch: RequestHandler = async (request, response) => {
  const params = parseOrThrow(adminResearchIdParamSchema, request.params);
  const research = await adminResearchModel.findById(params.id);
  if (!research) throw new AppError(404, 'RESEARCH_NOT_FOUND', 'Research record not found.');
  response.json({ success: true, data: research });
};

export const createResearch: RequestHandler = async (request, response) => {
  const body = parseOrThrow(adminResearchBodySchema, request.body);
  const file = await storePdf(requirePdf(request));
  try {
    const id = await withTransaction(async (connection) => {
      const researchId = await adminResearchModel.create({ ...body, ...file, uploadedByAdminId: request.auth!.id }, connection);
      await activityModel.insertAdmin({ actor: { role: 'ADMIN', id: request.auth!.id, name: request.auth!.fullName }, action: 'RESEARCH_UPLOAD', targetType: 'research', targetId: researchId, targetLabel: body.title, description: `Uploaded research "${body.title}".`, metadata: { originalFilename: file.originalFilename, pdfSizeBytes: file.pdfSizeBytes }, ...context(request) }, connection);
      return researchId;
    });
    response.status(201).json({ success: true, data: await adminResearchModel.findById(id, getDatabasePool()) });
  } catch (error) { await deleteStoredPdf(file.pdfPath); throw error; }
};

export const updateResearch: RequestHandler = async (request, response) => {
  const params = parseOrThrow(adminResearchIdParamSchema, request.params);
  const body = parseOrThrow(adminResearchBodySchema, request.body);
  const existing = await adminResearchModel.findById(params.id);
  if (!existing) throw new AppError(404, 'RESEARCH_NOT_FOUND', 'Research record not found.');
  await withTransaction(async (connection) => {
    await adminResearchModel.updateMetadata(params.id, body, connection);
    await activityModel.insertAdmin({ actor: { role: 'ADMIN', id: request.auth!.id, name: request.auth!.fullName }, action: 'RESEARCH_UPDATE', targetType: 'research', targetId: params.id, targetLabel: body.title, description: `Updated research "${body.title}".`, ...context(request) }, connection);
  });
  response.json({ success: true, data: await adminResearchModel.findById(params.id) });
};

export const replaceResearchPdf: RequestHandler = async (request, response) => {
  const params = parseOrThrow(adminResearchIdParamSchema, request.params);
  const existing = await adminResearchModel.findById(params.id);
  if (!existing) throw new AppError(404, 'RESEARCH_NOT_FOUND', 'Research record not found.');
  const file = await storePdf(requirePdf(request));
  try {
    await withTransaction(async (connection) => {
      await adminResearchModel.replacePdf(params.id, file, connection);
      await activityModel.insertAdmin({ actor: { role: 'ADMIN', id: request.auth!.id, name: request.auth!.fullName }, action: 'RESEARCH_PDF_REPLACE', targetType: 'research', targetId: params.id, targetLabel: existing.title, description: `Replaced PDF for "${existing.title}".`, metadata: { originalFilename: file.originalFilename, pdfSizeBytes: file.pdfSizeBytes }, ...context(request) }, connection);
    });
    await deleteStoredPdf(existing.pdfPath);
    response.json({ success: true, data: await adminResearchModel.findById(params.id) });
  } catch (error) { await deleteStoredPdf(file.pdfPath); throw error; }
};

export const archiveResearch: RequestHandler = async (request, response) => {
  const params = parseOrThrow(adminResearchIdParamSchema, request.params);
  const existing = await adminResearchModel.findById(params.id);
  if (!existing) throw new AppError(404, 'RESEARCH_NOT_FOUND', 'Research record not found.');
  await withTransaction(async (connection) => {
    await adminResearchModel.archive(params.id, connection);
    await activityModel.insertAdmin({ actor: { role: 'ADMIN', id: request.auth!.id, name: request.auth!.fullName }, action: 'RESEARCH_ARCHIVE', targetType: 'research', targetId: params.id, targetLabel: existing.title, description: `Archived research "${existing.title}".`, ...context(request) }, connection);
  });
  response.json({ success: true, data: await adminResearchModel.findById(params.id) });
};

export const restoreResearch: RequestHandler = async (request, response) => {
  const params = parseOrThrow(adminResearchIdParamSchema, request.params);
  const existing = await adminResearchModel.findById(params.id);
  if (!existing) throw new AppError(404, 'RESEARCH_NOT_FOUND', 'Research record not found.');
  await withTransaction(async (connection) => {
    await adminResearchModel.restore(params.id, connection);
    await activityModel.insertAdmin({ actor: { role: 'ADMIN', id: request.auth!.id, name: request.auth!.fullName }, action: 'RESEARCH_RESTORE', targetType: 'research', targetId: params.id, targetLabel: existing.title, description: `Restored research "${existing.title}".`, ...context(request) }, connection);
  });
  response.json({ success: true, data: await adminResearchModel.findById(params.id) });
};

export const deleteResearch: RequestHandler = async (request, response) => {
  const params = parseOrThrow(adminResearchIdParamSchema, request.params);
  const existing = await adminResearchModel.findById(params.id);
  if (!existing) throw new AppError(404, 'RESEARCH_NOT_FOUND', 'Research record not found.');
  if (existing.status !== 'ARCHIVED') throw new AppError(409, 'RESEARCH_MUST_BE_ARCHIVED', 'Archive research before permanent deletion.');
  await withTransaction(async (connection) => {
    await adminResearchModel.remove(params.id, connection);
    await activityModel.insertAdmin({ actor: { role: 'ADMIN', id: request.auth!.id, name: request.auth!.fullName }, action: 'RESEARCH_DELETE', targetType: 'research', targetId: params.id, targetLabel: existing.title, description: `Permanently deleted research "${existing.title}".`, ...context(request) }, connection);
  });
  await deleteStoredPdf(existing.pdfPath);
  response.status(204).send();
};
