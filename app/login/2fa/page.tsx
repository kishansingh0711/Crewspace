"use client";
import Link from "next/link";
import { useActionState } from "react";
import { verify2fa } from "@/app/actions";
import AuthShell from "@/components/AuthShell";
export default function Page() {
  const [error, action, busy] = useActionState(verify2fa, "");
  return (
    <AuthShell title="Two-factor code" sub="Enter the 6-digit code from your authenticator app, or a recovery code.">
      <form action={action} className="auth2-form">
        <input name="code" inputMode="text" autoComplete="one-time-code" placeholder="00-00-00" aria-label="Authentication code" required autoFocus />
        <p className="error" role="alert">{error}</p>
        <button className="primary" disabled={busy}>{busy ? "Checking..." : "Verify"}</button>
      </form>
      <p className="auth2-alt"><Link href="/login"><b>Back to login</b></Link></p>
    </AuthShell>
  );
}
