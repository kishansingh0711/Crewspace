import Link from "next/link";
import ActionForm from "@/components/ActionForm";
import AuthShell from "@/components/AuthShell";
import { requestReset } from "@/app/actions";
export default function Page() {
  return (
    <AuthShell title="Reset your password" sub="Enter your email and we will send you a link to choose a new password.">
      <ActionForm action={requestReset} label="Send reset link"><label className="auth2-form" style={{ display: "grid", gap: 6 }}>Email<input name="email" type="email" placeholder="you@example.com" autoComplete="email" required /></label></ActionForm>
      <p className="auth2-alt"><Link href="/login"><b>Back to login</b></Link></p>
    </AuthShell>
  );
}
