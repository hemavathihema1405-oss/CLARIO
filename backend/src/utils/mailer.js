import { env } from "../config/env.js";

// Sends the password reset email.
// - With SMTP settings in .env, a real email is sent (needs: npm install nodemailer).
// - Without them, the link is printed in the server terminal so you can still test everything.

const smtpReady = Boolean(env.smtp.host && env.smtp.user && env.smtp.pass);

let transporter;
async function getTransporter() {
  if (transporter) return transporter;
  const { default: nodemailer } = await import("nodemailer"); // loaded only when real email is used
  transporter = nodemailer.createTransport({
    host: env.smtp.host,
    port: env.smtp.port,
    secure: env.smtp.port === 465, // 465 = SSL, 587 = STARTTLS
    auth: { user: env.smtp.user, pass: env.smtp.pass },
  });
  return transporter;
}

const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);

export async function sendPasswordResetEmail({ to, name, link, minutes }) {
  if (!smtpReady) {
    if (env.isProd) {
      console.warn("Password reset requested but SMTP is not configured: no email was sent.");
    } else {
      console.log(`\n[email not configured] Password reset link for ${to}:\n${link}\n`);
    }
    return false;
  }

  const mailer = await getTransporter();
  const safeName = escapeHtml(name || "there");

  await mailer.sendMail({
    from: env.smtp.from,
    to,
    subject: "Reset your Clario password",
    text:
      `Hello ${name || "there"},\n\n` +
      `We received a request to reset your Clario password.\n` +
      `Open this link to choose a new one (valid for ${minutes} minutes):\n${link}\n\n` +
      `If you did not ask for this, you can ignore this email. Your password will not change.\n\n` +
      `Clario`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#1C2541">
        <h2 style="color:#0B132B">Reset your password</h2>
        <p>Hello ${safeName},</p>
        <p>We received a request to reset your Clario password. This link is valid for ${minutes} minutes.</p>
        <p style="margin:28px 0">
          <a href="${escapeHtml(link)}"
             style="background:#3A506B;color:#ffffff;padding:13px 24px;border-radius:10px;text-decoration:none;font-weight:bold">
            Choose a new password
          </a>
        </p>
        <p style="color:#64748b;font-size:13px">If the button does not work, copy this address into your browser:<br>${escapeHtml(link)}</p>
        <p style="color:#64748b;font-size:13px">If you did not ask for this, you can ignore this email. Your password will not change.</p>
      </div>`,
  });
  return true;
}
