/**
 * Sends Campus Store's own emails (currently only UG verification codes).
 * Supabase sends the auth emails (password reset, sign-in links) itself; this
 * is for messages Supabase has no template for.
 *
 * Uses the same Gmail SMTP account as Supabase Auth. Environment (server-only,
 * never NEXT_PUBLIC_):
 *   SMTP_USER   the Gmail address, e.g. campusstore.gh@gmail.com
 *   SMTP_PASS   a Gmail *app password* (16 characters), not the account password
 *   SMTP_HOST   default smtp.gmail.com
 *   SMTP_PORT   default 465 (SSL); 587 or a local test server also work
 *   SMTP_FROM   default "Campus Store <SMTP_USER>"
 */
import nodemailer from 'nodemailer';

export function isMailerConfigured(): boolean {
  // A local test inbox (e.g. Supabase's Mailpit) needs no password.
  return Boolean(process.env.SMTP_HOST || (process.env.SMTP_USER && process.env.SMTP_PASS));
}

function transport() {
  const port = Number(process.env.SMTP_PORT ?? 465);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST ?? 'smtp.gmail.com',
    port,
    secure: port === 465,
    auth: user && pass ? { user, pass } : undefined,
  });
}

export async function sendMail(message: { to: string; subject: string; text: string; html: string }): Promise<void> {
  if (!isMailerConfigured()) {
    throw new Error('Email sending is not set up yet (SMTP_USER / SMTP_PASS).');
  }
  const from = process.env.SMTP_FROM ?? `Campus Store <${process.env.SMTP_USER ?? 'no-reply@localhost'}>`;
  await transport().sendMail({ from, ...message });
}

/** The UG verification code email: short, plain, and readable on a phone. */
export function ugCodeEmail(code: string, storeName: string, minutes: number) {
  const spaced = `${code.slice(0, 3)} ${code.slice(3)}`;
  return {
    subject: `Your Campus Store UG verification code: ${spaced}`,
    text:
      `Your code to verify "${storeName}" as UG Student Verified is ${spaced}.\n\n` +
      `It expires in ${minutes} minutes. If you didn't ask for this, ignore this email: ` +
      `nothing changes unless the code is entered on Campus Store.`,
    html:
      `<div style="font-family:system-ui,-apple-system,Segoe UI,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#141413">` +
      `<p style="margin:0 0 12px">Your code to verify <strong>${escapeHtml(storeName)}</strong> as <strong>UG Student Verified</strong>:</p>` +
      `<p style="font-size:32px;font-weight:700;letter-spacing:6px;margin:8px 0 16px;color:#0F7A5A">${spaced}</p>` +
      `<p style="margin:0 0 8px;color:#5c5b57">It expires in ${minutes} minutes.</p>` +
      `<p style="margin:0;color:#5c5b57;font-size:13px">If you didn't ask for this, ignore this email: nothing changes unless the code is entered on Campus Store.</p>` +
      `</div>`,
  };
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}
