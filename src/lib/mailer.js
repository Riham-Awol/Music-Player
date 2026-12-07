/**
 * Sends transactional email via SMTP when configured. Without SMTP settings
 * (local development) the message is written to the server log instead.
 */
export async function sendMail({ to, subject, text }) {
  if (!process.env.SMTP_HOST) {
    console.info(`\n[mail:dev] To: ${to}\nSubject: ${subject}\n\n${text}\n`);
    return { delivered: false };
  }
  const nodemailer = (await import("nodemailer")).default;
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
  });
  await transport.sendMail({ from: process.env.EMAIL_FROM || process.env.SMTP_USER, to, subject, text });
  return { delivered: true };
}
