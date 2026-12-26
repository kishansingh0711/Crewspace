"use client";
import Link from "next/link";
import { useActionState } from "react";
import { verifyLogin, resendLogin } from "@/app/actions";
import AuthShell from "@/components/AuthShell";
export default function Page() {
  const [error, action, busy] = useActionState(verifyLogin, "");
  const [note, resend, sending] = useActionState(resendLogin, "");
  return (
    <AuthShell title="Check your email" sub="We sent a 6-digit code to your email address. It expires in 10 minutes.">
      <form action={action} className="auth2-form">
        <input name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="00-00-00" aria-label="Login code" required autoFocus />
        <label className="trust"><input type="checkbox" name="trust" /> Trust this device for 30 days</label>
        <p className="error" role="alert">{error}</p>
        <button className="primary" disabled={busy}>{busy ? "Checking..." : "Verify and log in"}</button>
      </form>
      <form action={resend} className="auth2-form">
        <button disabled={sending}>{sending ? "Sending..." : "Send a new code"}</button>
        <p className="muted" role="status">{note}</p>
      </form>
      <p className="auth2-alt"><Link href="/login"><b>Back to login</b></Link></p>
    </AuthShell>
  );
}
