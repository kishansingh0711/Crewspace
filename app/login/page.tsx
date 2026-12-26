import { redirect } from "next/navigation";
import { loginRequired } from "@/lib/auth";
import AuthForm from "@/components/AuthForm";
export default async function Page({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (!loginRequired()) redirect("/");
  const { error } = await searchParams;
  return <AuthForm mode="login" error={error} />;
}
