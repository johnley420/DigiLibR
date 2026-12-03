import { z } from 'zod';

export const adminAuditLogQuerySchema = z.object({
  q: z.string().trim().max(150).optional().default(''),
  actorRole: z.enum(['ADMIN', 'SUPERADMIN']).optional(),
  adminId: z.string().regex(/^\d+$/).optional(),
  action: z.string().regex(/^[A-Z][A-Z0-9_]{0,63}$/).optional(),
  targetType: z.string().regex(/^[a-zA-Z][a-zA-Z0-9_-]{0,49}$/).optional(),
  dateFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  dateTo: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  page: z.coerce.number().int().min(1).max(500).optional().default(1),
  pageSize: z.coerce.number().int().min(6).max(24).optional().default(10),
}).refine((value) => !value.dateFrom || !value.dateTo || value.dateFrom <= value.dateTo, {
  path: ['dateTo'], message: 'End date must be after the start date.',
});
