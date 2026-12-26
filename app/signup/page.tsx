import { redirect } from "next/navigation";
import { loginRequired } from "@/lib/auth";
import AuthForm from "@/components/AuthForm";
export default async function Page({ searchParams }: { searchParams: Promise<{ error?: string; invite?: string }> }) {
  if (!loginRequired()) redirect("/");
  const { error, invite } = await searchParams;
  return <AuthForm mode="signup" error={error} invite={invite} />;
}
