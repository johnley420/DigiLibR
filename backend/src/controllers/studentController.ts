import type { Request, RequestHandler } from 'express';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getDatabasePool, withTransaction } from '../config/database.js';
import { activityModel } from '../models/activityModel.js';
import { studentAnalyticsModel } from '../models/studentAnalyticsModel.js';
import { studentHistoryModel } from '../models/studentHistoryModel.js';
import { studentResearchModel } from '../models/studentResearchModel.js';
import { historyQuerySchema, researchIdParamSchema, researchListQuerySchema, researchTypeParamSchema } from '../validators/studentValidators.js';
import { AppError } from '../utils/AppError.js';
import type { ResearchType } from '../types/database.js';

function parseOrThrow<T>(schema: { safeParse: (value: unknown) => { success: true; data: T } | { success: false; error: { issues: { path: PropertyKey[]; message: string }[] } } }, value: unknown): T {
  const parsed = schema.safeParse(value);
  if (parsed.success) return parsed.data;
  const fields: Record<string, string[]> = {};
  for (const issue of parsed.error.issues) (fields[String(issue.path[0] ?? 'query')] ??= []).push(issue.message);
  throw new AppError(422, 'VALIDATION_ERROR', 'Please check the highlighted fields.', fields);
}

function context(request: Request) {
  return { ipAddress: request.ip?.slice(0, 45), userAgent: request.get('user-agent')?.slice(0, 512) };
}

const apiType = (type: 'qualitative' | 'quantitative'): ResearchType => type.toUpperCase() as ResearchType;

const researchUploadRoot = path.resolve(fileURLToPath(new URL('../../uploads/research', import.meta.url)));

function resolveResearchPdf(relativePath: string) {
  const resolved = path.resolve(researchUploadRoot, relativePath);
  if (resolved !== researchUploadRoot && resolved.startsWith(`${researchUploadRoot}${path.sep}`)) return resolved;
  throw new AppError(404, 'DOCUMENT_NOT_FOUND', 'Research document not found.');
}

function contentDisposition(mode: 'inline' | 'attachment', filename: string) {
  const fallback = filename.replace(/["\\\r\n]/g, '_') || 'research.pdf';
  return `${mode}; filename="${fallback}"`;
}

export const dashboard: RequestHandler = async (request, response) => {
  const studentId = request.auth!.id;
  const [summary, qualitativeActivity, quantitativeActivity] = await Promise.all([
    studentAnalyticsModel.summary(studentId),
    studentAnalyticsModel.viewsOverTime(studentId, 'QUALITATIVE'),
    studentAnalyticsModel.viewsOverTime(studentId, 'QUANTITATIVE'),
  ]);
  response.json({ success: true, data: {
    summary,
    typeViews: [
      { name: 'Qualitative', views: summary.qualitativeResearchViewed },
      { name: 'Quantitative', views: summary.quantitativeResearchViewed },
    ],
    qualitativeActivity,
    quantitativeActivity,
  } });
};

export const researchOptions: RequestHandler = async (_request, response) => {
  const [counts, gradeLevels] = await Promise.all([studentResearchModel.typeCounts(), studentResearchModel.gradeLevels()]);
  response.json({ success: true, data: { counts, gradeLevels } });
};

export const selectResearchType: RequestHandler = async (request, response) => {
  const params = parseOrThrow(researchTypeParamSchema, request.params);
  await activityModel.insertStudent({ studentId: request.auth!.id, studentName: request.auth!.fullName,
    action: 'RESEARCH_TYPE_SELECTION', researchType: apiType(params.type), ...context(request) }, getDatabasePool());
  response.json({ success: true, data: { selected: params.type } });
};

export const listResearch: RequestHandler = async (request, response) => {
  const params = parseOrThrow(researchTypeParamSchema, request.params);
  const query = parseOrThrow(researchListQuerySchema, request.query);
  const type = apiType(params.type);
  const filtersUsed = Boolean(query.q || query.dateFrom || query.dateTo || query.gradeLevel || query.sort !== 'newest');
  const result = await withTransaction(async (connection) => {
    if (filtersUsed) {
      await connection.query('INSERT INTO student_search_history (student_id, search_query, research_type, filters) VALUES (?, ?, ?, ?)', [
        request.auth!.id,
        query.q,
        type,
        JSON.stringify({ dateFrom: query.dateFrom ?? null, dateTo: query.dateTo ?? null, gradeLevel: query.gradeLevel || null, sort: query.sort }),
      ]);
      await activityModel.insertStudent({ studentId: request.auth!.id, studentName: request.auth!.fullName,
        action: 'RESEARCH_SEARCH', researchType: type, metadata: { query: query.q, filters: { dateFrom: query.dateFrom ?? null, dateTo: query.dateTo ?? null, gradeLevel: query.gradeLevel || null, sort: query.sort } }, ...context(request) }, connection);
      if (query.dateFrom || query.dateTo || query.gradeLevel || query.sort !== 'newest') {
        await activityModel.insertStudent({ studentId: request.auth!.id, studentName: request.auth!.fullName,
          action: 'FILTER_USAGE', researchType: type, metadata: { dateFrom: query.dateFrom ?? null, dateTo: query.dateTo ?? null, gradeLevel: query.gradeLevel || null, sort: query.sort }, ...context(request) }, connection);
      }
    }
    return studentResearchModel.list({ ...query, type }, connection);
  });
  response.json({ success: true, data: result });
};

export const searchHistory: RequestHandler = async (request, response) => {
  const query = parseOrThrow(historyQuerySchema, request.query);
  response.json({ success: true, data: await studentHistoryModel.list({ ...query, studentId: request.auth!.id }) });
};

async function streamResearchDocument(request: Request, response: Parameters<RequestHandler>[1], mode: 'inline' | 'attachment') {
  const params = parseOrThrow(researchIdParamSchema, request.params);
  const document = await studentResearchModel.findActiveDocument(params.id);
  if (!document) throw new AppError(404, 'DOCUMENT_NOT_FOUND', 'Research document not found.');
  const filePath = resolveResearchPdf(document.pdfPath);
  let fileStat: Awaited<ReturnType<typeof stat>>;
  try { fileStat = await stat(filePath); } catch { throw new AppError(404, 'DOCUMENT_FILE_MISSING', 'Research document file is not available.'); }
  if (!fileStat.isFile()) throw new AppError(404, 'DOCUMENT_FILE_MISSING', 'Research document file is not available.');

  await withTransaction(async (connection) => {
    if (mode === 'inline') {
      await connection.query('INSERT INTO research_views (student_id, research_id, research_title, research_type) VALUES (?, ?, ?, ?)', [request.auth!.id, document.id, document.title, document.researchType]);
      await activityModel.insertStudent({ studentId: request.auth!.id, studentName: request.auth!.fullName, action: 'RESEARCH_VIEW', researchId: document.id, researchTitle: document.title, researchType: document.researchType, ...context(request) }, connection);
    } else {
      await connection.query('INSERT INTO research_downloads (student_id, research_id, research_title, research_type) VALUES (?, ?, ?, ?)', [request.auth!.id, document.id, document.title, document.researchType]);
      await activityModel.insertStudent({ studentId: request.auth!.id, studentName: request.auth!.fullName, action: 'RESEARCH_DOWNLOAD', researchId: document.id, researchTitle: document.title, researchType: document.researchType, ...context(request) }, connection);
    }
  });

  response.setHeader('Content-Type', 'application/pdf');
  response.setHeader('Content-Length', String(fileStat.size));
  response.setHeader('Content-Disposition', contentDisposition(mode, document.originalFilename));
  response.setHeader('Cache-Control', 'private, no-store');
  createReadStream(filePath).pipe(response);
}

export const viewResearchDocument: RequestHandler = async (request, response) => {
  await streamResearchDocument(request, response, 'inline');
};

export const downloadResearchDocument: RequestHandler = async (request, response) => {
  await streamResearchDocument(request, response, 'attachment');
};
