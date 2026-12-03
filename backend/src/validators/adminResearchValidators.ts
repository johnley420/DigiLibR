import { z } from 'zod';

const optionalText = (max: number) => z.preprocess((value) => value === '' ? undefined : value, z.string().trim().max(max).optional());

export const adminResearchIdParamSchema = z.object({ id: z.string().regex(/^\d+$/) });

export const adminResearchListQuerySchema = z.object({
  status: z.enum(['ACTIVE', 'ARCHIVED']).optional().default('ACTIVE'),
  q: z.string().trim().max(150).optional().default(''),
  researchType: z.enum(['QUALITATIVE', 'QUANTITATIVE']).optional(),
  page: z.coerce.number().int().min(1).max(500).optional().default(1),
  pageSize: z.coerce.number().int().min(6).max(24).optional().default(10),
});

export const adminResearchBodySchema = z.object({
  title: z.string().trim().min(1).max(500),
  researchType: z.enum(['QUALITATIVE', 'QUANTITATIVE']),
  adviser: optionalText(150),
  gradeLevel: z.string().trim().min(1).max(30),
  academicYear: optionalText(20),
  datePublished: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  pageCount: z.preprocess((value) => value === '' || value == null ? undefined : value, z.coerce.number().int().min(1).max(10000).optional()),
  members: z.preprocess((value) => {
    if (Array.isArray(value)) return value;
    if (typeof value !== 'string') return value;
    try { return JSON.parse(value); } catch { return value.split('\n'); }
  }, z.array(z.string().trim().min(1).max(150)).min(1).max(100)),
});
