import { z } from 'zod';

export const announcementIdParamSchema = z.object({ id: z.string().regex(/^\d+$/) });

export const announcementListQuerySchema = z.object({
  q: z.string().trim().max(150).optional().default(''),
  status: z.enum(['DRAFT', 'QUEUED', 'SENDING', 'SENT', 'PARTIAL', 'FAILED']).optional(),
  page: z.coerce.number().int().min(1).max(500).optional().default(1),
  pageSize: z.coerce.number().int().min(6).max(24).optional().default(10),
});

export const sendAnnouncementBodySchema = z.object({
  audience: z.enum(['ALL_ACTIVE_ADMINS', 'SPECIFIC_ADMIN']),
  recipientAdminId: z.string().regex(/^\d+$/).optional(),
  subject: z.string().trim().min(1).max(255),
  message: z.string().trim().min(1).max(20000),
}).refine((value) => value.audience === 'ALL_ACTIVE_ADMINS' || Boolean(value.recipientAdminId), {
  path: ['recipientAdminId'], message: 'Choose the Admin recipient.',
});
