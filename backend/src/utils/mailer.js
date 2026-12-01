const nodemailer = require('nodemailer');

// Outgoing email over SMTP. Settings come from the environment:
// SMTP_HOST, SMTP_PORT (587 by default, 465 for SSL), SMTP_USER, SMTP_PASS, SMTP_FROM.

// True when enough settings exist to try sending an email.
function isMailConfigured() {
  return Boolean(process.env.SMTP_HOST && (process.env.SMTP_FROM || process.env.SMTP_USER));
}

// Send one plain-text email. Throws if the mail server refuses it or cannot be reached.
async function sendMail({ to, subject, text }) {
  const host = process.env.SMTP_HOST;
  const port = parseInt(process.env.SMTP_PORT, 10) || 587;
  const user = process.env.SMTP_USER;
  const isLocal = host === 'localhost' || host === '127.0.0.1';

  const transport = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    // Never send credentials or codes unencrypted to a real mail server.
    requireTLS: !isLocal && port !== 465,
    auth: user ? { user, pass: process.env.SMTP_PASS } : undefined,
    // Give up before the mobile app's 10-second request timeout.
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 8000,
  });

  await transport.sendMail({ from: process.env.SMTP_FROM || user, to, subject, text });
}

module.exports = { isMailConfigured, sendMail };
