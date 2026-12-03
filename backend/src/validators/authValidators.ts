import { z } from 'zod';

const fullName = z.string().min(1, 'Full name is required.').max(150, 'Full name is too long.').refine((value) => value.trim().length > 0, 'Full name is required.');
const password = z.string().min(1, 'Password is required.').max(128, 'Password is too long.')
  .refine((value) => Buffer.byteLength(value, 'utf8') <= 72, 'Password must not exceed 72 UTF-8 bytes.');

export const studentLoginSchema = z.object({ fullName, lrn: z.string().min(1, 'LRN is required.').max(30, 'LRN is too long.').regex(/^[0-9]+$/, 'LRN must contain digits only, with no spaces.') }).strict();
export const adminLoginSchema = z.object({ email: z.string().trim().email('Please enter a valid email address.').max(254), password }).strict();
export const adminVerificationSchema = z.object({ fullName }).strict();
export const superAdminLoginSchema = z.object({
  secretKey: z.string().min(1, 'Secret key is required.').max(256),
  secretPassword: z.string().min(1, 'Secret password is required.').max(256),
}).strict();
export const superAdminVerificationSchema = z.object({ code: z.string().regex(/^[0-9]{6}$/, 'Enter the 6-digit verification code.') }).strict();
