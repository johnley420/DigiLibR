import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

export function smtpConfigured() {
  return Boolean(env.SMTP_HOST && env.SMTP_FROM && (env.SMTP_USER ? env.SMTP_PASS : true));
}

function smtpTransport() {
  if (!smtpConfigured()) throw new Error('SMTP is not configured. Set SMTP_HOST, SMTP_FROM, and credentials when required.');
  return nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_SECURE,
    auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
  });
}

export async function verifySmtpConnection(): Promise<void> {
  const transporter = smtpTransport();
  try { await transporter.verify(); } finally { transporter.close(); }
}

export async function sendAnnouncementEmail(input: { to: string; subject: string; text: string }) {
  const transporter = smtpTransport();
  try {
    const result = await transporter.sendMail({ from: env.SMTP_FROM, to: input.to, subject: input.subject, text: input.text });
    return result.messageId ?? null;
  } finally { transporter.close(); }
}
