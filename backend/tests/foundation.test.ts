import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import type { Server } from 'node:http';
import { createApp } from '../src/app.js';

let server: Server;
let baseUrl: string;

before(async () => {
  server = createApp().listen(0, '127.0.0.1');
  await new Promise<void>((resolve) => server.once('listening', resolve));
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  baseUrl = `http://127.0.0.1:${address.port}/api`;
});

after(async () => {
  await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
});

test('liveness is distinct from database readiness and includes security headers', async () => {
  const response = await fetch(`${baseUrl}/health`);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('x-powered-by'), null);
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
  assert.ok(response.headers.get('x-request-id'));
  const body = await response.json();
  assert.equal(body.data.status, 'ok');
  assert.equal(body.data.database, undefined);
});

test('session bootstrap issues only a CSRF cookie and no identity', async () => {
  const response = await fetch(`${baseUrl}/auth/session`);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.match(response.headers.get('set-cookie') ?? '', /research_session_csrf=/);
  const body = await response.json();
  assert.equal(body.data.user, null);
  assert.equal(typeof body.data.csrfToken, 'string');
  assert.equal(body.data.authenticationAvailable, true);
});

test('all protected groups reject client-supplied identities and role headers', async () => {
  for (const path of ['/student/dashboard', '/admin/dashboard', '/superadmin/dashboard', '/research']) {
    const response = await fetch(`${baseUrl}${path}?role=superadmin`, {
      headers: { Authorization: 'Bearer forged-token', 'X-Role': 'superadmin', Cookie: 'research_session=forged-token' },
    });
    assert.equal(response.status, 401, path);
    assert.equal((await response.json()).error.code, 'UNAUTHENTICATED');
  }
});

test('unknown routes and malformed JSON produce sanitized errors', async () => {
  const missing = await fetch(`${baseUrl}/missing`);
  assert.equal(missing.status, 404);
  const invalid = await fetch(`${baseUrl}/auth/student`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"invalid":',
  });
  assert.equal(invalid.status, 400);
  const body = await invalid.json();
  assert.equal(body.error.code, 'INVALID_JSON');
  assert.equal(body.error.stack, undefined);
  assert.equal(JSON.stringify(body).includes('{"invalid":'), false);
});

test('CORS accepts the configured frontend and rejects untrusted origins', async () => {
  const allowed = await fetch(`${baseUrl}/health`, { headers: { Origin: 'http://localhost:5173' } });
  assert.equal(allowed.headers.get('access-control-allow-origin'), 'http://localhost:5173');
  assert.equal(allowed.headers.get('access-control-allow-credentials'), 'true');
  const denied = await fetch(`${baseUrl}/health`, { headers: { Origin: 'https://untrusted.example' } });
  assert.equal(denied.status, 403);
  assert.equal((await denied.json()).error.code, 'ORIGIN_NOT_ALLOWED');
});

test('credential endpoints require CSRF before authentication is evaluated', async () => {
  const paths = ['/auth/student', '/auth/admin', '/auth/admin/verify', '/auth/superadmin', '/auth/superadmin/verify'];
  for (let attempt = 0; attempt < paths.length; attempt += 1) {
    const response = await fetch(`${baseUrl}${paths[attempt % paths.length]}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ role: 'superadmin' }),
    });
    assert.equal(response.status, 403);
    assert.equal(response.headers.get('set-cookie'), null);
    assert.equal((await response.json()).error.code, 'CSRF_INVALID');
  }
});
