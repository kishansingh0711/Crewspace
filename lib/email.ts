import nodemailer from "nodemailer";

// Free option: Gmail + App Password (no domain needed). Optional: Resend (needs a domain).
const smtp = () => !!process.env.SMTP_HOST && !!process.env.SMTP_USER && !!process.env.SMTP_PASS;
const gmail = () => !!process.env.GMAIL_USER && !!process.env.GMAIL_APP_PASSWORD;
const resend = () => !!process.env.RESEND_API_KEY && !!process.env.EMAIL_FROM;

const brevo = () => !!process.env.BREVO_API_KEY && !!process.env.EMAIL_FROM;
export const emailConfigured = () => brevo() || smtp() || gmail() || resend();

export async function sendEmail(to: string, subject: string, text: string, html?: string) {
  if (!emailConfigured()) return false;
  try {
    if (brevo()) {
      const r = await fetch("https://api.brevo.com/v3/smtp/email", { method: "POST", headers: { "api-key": process.env.BREVO_API_KEY!, "content-type": "application/json" }, body: JSON.stringify({ sender: { name: "CREWSPACE", email: process.env.EMAIL_FROM!.replace(/^.*<|>.*$/g, "") }, to: [{ email: to }], subject, textContent: text, htmlContent: html }) });
      return r.ok;
    }
    if (smtp()) {
      const port = Number(process.env.SMTP_PORT || 587);
      const t = nodemailer.createTransport({ host: process.env.SMTP_HOST, port, secure: port === 465, auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } });
      await t.sendMail({ from: process.env.SMTP_FROM || `CrewSpace <${process.env.SMTP_USER}>`, to, subject, text, html });
      return true;
    }
    if (gmail()) {
      const t = nodemailer.createTransport({
        host: "smtp.gmail.com", port: 465, secure: true,
        auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, "") },
      });
      await t.sendMail({ from: `CrewSpace <${process.env.GMAIL_USER}>`, to, subject, text, html });
      return true;
    }
    const r = await fetch("https://api.resend.com/emails", { method: "POST", headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}`, "content-type": "application/json" }, body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [to], subject, text, html }) });
    return r.ok;
  } catch { return false; }
}
