import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { z } from 'zod';

// Resolves backend/.env both from src/config and compiled dist/config.
dotenv.config({ path: fileURLToPath(new URL('../../.env', import.meta.url)), quiet: true });

const optionalSecret = z.preprocess(
  (value) => value === '' ? undefined : value,
  z.string().optional(),
);

const environmentSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  HOST: z.string().default('127.0.0.1'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  FRONTEND_ORIGIN: z.string().default('http://localhost:5173,http://127.0.0.1:5173')
    .transform((value) => value.split(',').map((origin) => origin.trim()))
    .pipe(z.array(z.url()).min(1)),
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(10).default(0),
  DB_HOST: z.string().default('127.0.0.1'),
  DB_PORT: z.coerce.number().int().min(1).max(65535).default(3306),
  DB_NAME: z.string().regex(/^[a-z][a-z0-9_]{0,63}$/).default('research_repository'),
  DB_USER: z.string().regex(/^[a-z][a-z0-9_]{0,31}$/).default('research_app'),
  DB_PASSWORD: z.string().default(''),
  DB_CONNECTION_LIMIT: z.coerce.number().int().min(1).max(100).default(10),
  DB_MIGRATION_USER: z.string().regex(/^[a-z][a-z0-9_]{0,31}$/).default('research_migrator'),
  DB_MIGRATION_PASSWORD: z.string().default(''),
  JWT_SECRET: optionalSecret,
  JWT_EXPIRES_IN: z.string().regex(/^(?:[5-9]m|[1-5][0-9]m|[1-9]h|1[0-9]h|2[0-4]h)$/).default('30m'),
  SESSION_COOKIE_NAME: z.string().regex(/^[a-zA-Z][a-zA-Z0-9_]{0,50}$/).default('research_session'),
  SUPER_ADMIN_DISPLAY_NAME: z.string().trim().min(1).max(150).default('Super Admin'),
  SUPER_ADMIN_SECRET_KEY: optionalSecret,
  SUPER_ADMIN_SECRET_PASSWORD: optionalSecret,
  SUPER_ADMIN_6_DIGIT_CODE: z.preprocess(
    (value) => value === '' ? undefined : value,
    z.string().regex(/^\d{6}$/).optional(),
  ),
  SMTP_HOST: optionalSecret,
  SMTP_PORT: z.coerce.number().int().min(1).max(65535).default(587),
  SMTP_SECURE: z.enum(['true', 'false']).default('false').transform((value) => value === 'true'),
  SMTP_USER: optionalSecret,
  SMTP_PASS: optionalSecret,
  SMTP_FROM: optionalSecret,
  MAX_PDF_SIZE_MB: z.coerce.number().positive().max(100).default(100),
  MAX_PROFILE_SIZE_MB: z.coerce.number().positive().max(10).default(5),
  LOCAL_ADMIN_EMAIL: optionalSecret,
  LOCAL_ADMIN_PASSWORD: optionalSecret,
  LOCAL_STUDENT_FULL_NAME: optionalSecret,
  LOCAL_STUDENT_LRN: optionalSecret,
}).superRefine((value, context) => {
  if (value.NODE_ENV !== 'production') return;
  if (!value.DB_PASSWORD) {
    context.addIssue({ code: 'custom', path: ['DB_PASSWORD'], message: 'Required in production.' });
  }
  if (!value.JWT_SECRET || value.JWT_SECRET.length < 32) {
    context.addIssue({ code: 'custom', path: ['JWT_SECRET'], message: 'Use at least 32 characters in production.' });
  }
  for (const field of ['SUPER_ADMIN_SECRET_KEY', 'SUPER_ADMIN_SECRET_PASSWORD', 'SUPER_ADMIN_6_DIGIT_CODE'] as const) {
    if (!value[field]) context.addIssue({ code: 'custom', path: [field], message: 'Required in production.' });
  }
});

const parsed = environmentSchema.safeParse(process.env);
if (!parsed.success) {
  // Only report field names and validation messages; never print environment values.
  const messages = parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`);
  throw new Error(`Invalid backend environment configuration:\n${messages.join('\n')}`);
}

export const env = parsed.data;
