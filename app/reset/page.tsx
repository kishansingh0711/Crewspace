import Link from "next/link";
import ActionForm from "@/components/ActionForm";
import AuthShell from "@/components/AuthShell";
import { resetPassword } from "@/app/actions";
export default async function Page({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token = "" } = await searchParams;
  return (
    <AuthShell title="Choose a new password" sub="Use at least 8 characters.">
      <ActionForm action={resetPassword} label="Set password"><input type="hidden" name="token" value={token} /><label style={{ display: "grid", gap: 6 }}>New password<input name="next" type="password" minLength={8} placeholder="New password" autoComplete="new-password" required /></label></ActionForm>
      <p className="auth2-alt"><Link href="/login"><b>Back to login</b></Link></p>
    </AuthShell>
  );
}
