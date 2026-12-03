import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { noExpirationEpochSeconds, signingSecret } from '../config/auth.js';

export function digest(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

export function secureEqual(left: string, right: string): boolean {
  return timingSafeEqual(Buffer.from(digest(left), 'hex'), Buffer.from(digest(right), 'hex'));
}

export function credentialFingerprint(...parts: string[]): string {
  return createHmac('sha256', signingSecret()).update(JSON.stringify(['credentials', ...parts])).digest('hex');
}

export function newCsrfToken(): string {
  const payload = `${randomBytes(32).toString('hex')}.${noExpirationEpochSeconds}`;
  return `${payload}.${createHmac('sha256', signingSecret()).update(`csrf:${payload}`).digest('hex')}`;
}

export function validCsrfToken(value: unknown): value is string {
  if (typeof value !== 'string' || !/^[a-f0-9]{64}\.\d{10}\.[a-f0-9]{64}$/.test(value)) return false;
  const [nonce, expires, signature] = value.split('.');
  if (Number(expires) <= Math.floor(Date.now() / 1000)) return false;
  const expected = createHmac('sha256', signingSecret()).update(`csrf:${nonce}.${expires}`).digest('hex');
  return secureEqual(signature!, expected);
}

export function databaseDate(date: Date): string {
  return date.toISOString().replace('T', ' ').slice(0, -1);
}

export function utcIso(value: string): string {
  return new Date(`${value.replace(' ', 'T')}Z`).toISOString();
}
