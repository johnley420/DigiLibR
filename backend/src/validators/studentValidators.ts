import { z } from 'zod';

export const researchTypeParamSchema = z.object({ type: z.enum(['qualitative', 'quantitative']) });

export const researchIdParamSchema = z.object({ id: z.string().regex(/^\d+$/) });

export const researchListQuerySchema = z.object({
  q: z.string().trim().max(150).optional().default(''),
  dateFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  dateTo: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  gradeLevel: z.string().trim().max(30).optional().default(''),
  sort: z.enum(['newest', 'oldest', 'title-az', 'title-za', 'most-viewed', 'most-downloaded']).optional().default('newest'),
  page: z.coerce.number().int().min(1).max(500).optional().default(1),
  pageSize: z.coerce.number().int().min(6).max(24).optional().default(9),
}).refine((value) => !value.dateFrom || !value.dateTo || value.dateFrom <= value.dateTo, {
  path: ['dateTo'], message: 'Publication date end must be after the start date.',
});

export const historyQuerySchema = z.object({
  q: z.string().trim().max(150).optional().default(''),
  researchType: z.enum(['QUALITATIVE', 'QUANTITATIVE']).optional(),
  dateFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  dateTo: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  gradeLevel: z.string().trim().max(30).optional().default(''),
  page: z.coerce.number().int().min(1).max(500).optional().default(1),
  pageSize: z.coerce.number().int().min(6).max(24).optional().default(10),
}).refine((value) => !value.dateFrom || !value.dateTo || value.dateFrom <= value.dateTo, {
  path: ['dateTo'], message: 'End date must be after the start date.',
});
