import { smtpConfigured, verifySmtpConnection } from '../services/emailService.js';

if (!smtpConfigured()) {
  console.error('SMTP is not configured. Fill SMTP_HOST, SMTP_FROM, and SMTP_USER/SMTP_PASS (if required) in backend/.env.');
  process.exitCode = 1;
} else {
  try {
    await verifySmtpConnection();
    console.log('SMTP connection and authentication succeeded. Send a test announcement to check actual delivery.');
  } catch (error) {
    const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : 'UNKNOWN';
    console.error(`SMTP connection/authentication failed (${code}). Check provider host, port, encryption, credentials, and network access.`);
    process.exitCode = 1;
  }
}
