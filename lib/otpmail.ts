import { adminEmail } from "./roles";
const esc = (v: string) => v.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const ADMIN_NAME = "Jay Kishan Singh";

/** The branded login code email. Tables and inline styles, so mail apps show it correctly. */
export function otpEmail(name: string, email: string, code: string, now = new Date()) {
  const support = adminEmail();
  const when = now.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" }) + " IST";
  const text = `Dear ${name},\n\nYour CREWSPACE login code is ${code}. It expires in 10 minutes.\nAccount: ${email}\nRequested: ${when}\n\nDo not share this code with anyone. If this was not you, change your password.\n\nCREWSPACE Admin: ${ADMIN_NAME} (${support})`;
  const font = "font-family:Arial,Helvetica,sans-serif;";
  const html = `<div style="background:#f2ede7;padding:24px 12px;${font}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;">
<tr><td style="background:#a9572f;padding:26px 24px;text-align:center;color:#ffffff;"><div style="font-size:26px;font-weight:bold;letter-spacing:2px;">CREWSPACE</div><div style="font-size:14px;opacity:.9;margin-top:4px;">One space for your whole crew</div></td></tr>
<tr><td style="padding:28px 24px;color:#2b2622;">
<h1 style="margin:0 0 4px;font-size:22px;">Login verification code</h1>
<div style="color:#7a7068;font-size:13px;margin-bottom:20px;">Secure access &bull; Expires in 10 minutes</div>
<p style="margin:0 0 12px;">Dear ${esc(name)},</p>
<p style="margin:0 0 18px;line-height:1.6;">We received a request to log in to your CREWSPACE account. Enter this code to continue:</p>
<div style="background:#f6f1ec;border-left:4px solid #a9572f;border-radius:10px;padding:20px;font-size:32px;font-weight:bold;letter-spacing:8px;">${esc(code)}</div>
<p style="margin:18px 0 0;font-size:13px;line-height:1.8;color:#5c534c;"><b>Account:</b> ${esc(email)}<br><b>Requested:</b> ${esc(when)}</p>
<p style="margin:14px 0 0;font-size:13px;line-height:1.6;color:#5c534c;">Do not share this code with anyone. If this was not you, change your password.</p>
</td></tr>
<tr><td style="background:#2b2622;padding:20px 24px;color:#e9e2da;font-size:13px;line-height:1.7;"><b>Support</b><br>${ADMIN_NAME}, CREWSPACE Admin<br><a href="mailto:${esc(support)}" style="color:#f0b597;">${esc(support)}</a><div style="margin-top:12px;color:#b8aea4;font-size:11px;">This is an automated security email.</div></td></tr>
</table></div>`;
  return { text, html };
}
