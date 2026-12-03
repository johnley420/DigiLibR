import { z } from 'zod';

const optionalText = (max: number) => z.preprocess((value) => value === '' ? undefined : value, z.string().trim().max(max).optional());

export const adminIdParamSchema = z.object({ id: z.string().regex(/^\d+$/) });

export const adminListQuerySchema = z.object({
  q: z.string().trim().max(150).optional().default(''),
  status: z.enum(['ACTIVE', 'SUSPENDED', 'TERMINATED']).optional(),
  page: z.coerce.number().int().min(1).max(500).optional().default(1),
  pageSize: z.coerce.number().int().min(6).max(24).optional().default(10),
});

export const createAdminBodySchema = z.object({
  fullName: z.string().trim().min(1).max(150),
  email: z.email().max(254).transform((value) => value.toLowerCase()),
  password: z.string().min(8).max(128),
  contactNumber: optionalText(30),
});

export const updateAdminBodySchema = z.object({
  fullName: z.string().trim().min(1).max(150),
  email: z.email().max(254).transform((value) => value.toLowerCase()),
  contactNumber: optionalText(30),
});

export const adminStatusBodySchema = z.object({ status: z.enum(['ACTIVE', 'SUSPENDED', 'TERMINATED']) });
