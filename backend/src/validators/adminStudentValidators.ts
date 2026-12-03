import { z } from 'zod';

export const adminStudentIdParamSchema = z.object({ id: z.string().regex(/^\d+$/) });

export const adminStudentListQuerySchema = z.object({
  q: z.string().trim().max(150).optional().default(''),
  status: z.enum(['ACTIVE', 'SUSPENDED']).optional(),
  page: z.coerce.number().int().min(1).max(500).optional().default(1),
  pageSize: z.coerce.number().int().min(6).max(24).optional().default(10),
});

export const adminStudentBodySchema = z.object({
  fullName: z.string().trim().min(1).max(150),
  lrn: z.string().regex(/^\d{1,30}$/),
});

export const adminStudentStatusBodySchema = z.object({ status: z.enum(['ACTIVE', 'SUSPENDED']) });

export const adminStudentLogQuerySchema = z.object({
  q: z.string().trim().max(150).optional().default(''),
  studentId: z.string().regex(/^\d+$/).optional(),
  action: z.string().regex(/^[A-Z][A-Z0-9_]{0,63}$/).optional(),
  dateFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  dateTo: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  page: z.coerce.number().int().min(1).max(500).optional().default(1),
  pageSize: z.coerce.number().int().min(6).max(24).optional().default(10),
}).refine((value) => !value.dateFrom || !value.dateTo || value.dateFrom <= value.dateTo, {
  path: ['dateTo'], message: 'End date must be after the start date.',
});
