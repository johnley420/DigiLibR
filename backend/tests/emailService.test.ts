import assert from 'node:assert/strict';
import { createServer, type Socket } from 'node:net';
import { test } from 'node:test';
import { env } from '../src/config/env.js';
import { sendAnnouncementEmail } from '../src/services/emailService.js';

test('Nodemailer delivers an announcement through an SMTP server', { timeout: 10_000 }, async () => {
  let body = '';
  const sockets = new Set<Socket>();
  const server = createServer((socket) => {
    sockets.add(socket);
    socket.on('close', () => sockets.delete(socket));
    socket.write('220 localhost ESMTP\r\n');
    let buffer = '';
    let receivingData = false;
    socket.on('data', (chunk: Buffer) => {
      buffer += chunk.toString();
      let end: number;
      while ((end = buffer.indexOf('\r\n')) !== -1) {
        const line = buffer.slice(0, end);
        buffer = buffer.slice(end + 2);
        if (receivingData) {
          if (line === '.') { receivingData = false; socket.write('250 OK queued\r\n'); }
          else body += `${line}\n`;
        } else if (/^EHLO|^HELO/i.test(line)) socket.write('250-localhost\r\n250 SIZE 1048576\r\n');
        else if (/^DATA$/i.test(line)) { receivingData = true; socket.write('354 End data with <CR><LF>.<CR><LF>\r\n'); }
        else if (/^QUIT$/i.test(line)) { socket.end('221 Bye\r\n'); }
        else socket.write('250 OK\r\n');
      }
    });
  });
  server.listen(0, '127.0.0.1');
  await new Promise<void>((resolve) => server.once('listening', resolve));
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  const previous = { host: env.SMTP_HOST, port: env.SMTP_PORT, secure: env.SMTP_SECURE, user: env.SMTP_USER, pass: env.SMTP_PASS, from: env.SMTP_FROM };
  try {
    env.SMTP_HOST = '127.0.0.1';
    env.SMTP_PORT = address.port;
    env.SMTP_SECURE = false;
    env.SMTP_USER = undefined;
    env.SMTP_PASS = undefined;
    env.SMTP_FROM = 'sender@example.test';
    const id = await sendAnnouncementEmail({ to: 'admin@example.test', subject: 'Library notice', text: 'New research is available.' });
    assert.ok(id);
    assert.match(body, /Subject: Library notice/);
    assert.match(body, /New research is available\./);
  } finally {
    Object.assign(env, { SMTP_HOST: previous.host, SMTP_PORT: previous.port, SMTP_SECURE: previous.secure, SMTP_USER: previous.user, SMTP_PASS: previous.pass, SMTP_FROM: previous.from });
    for (const socket of sockets) socket.destroy();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});
