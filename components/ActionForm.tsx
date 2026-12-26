"use client";
import { useActionState } from "react";
export default function ActionForm({ action, children, label }: { action: (s: string, f: FormData) => Promise<string>; children: React.ReactNode; label: string }) {
  const [msg, run, busy] = useActionState(action, "");
  return <form action={run} className="stack">{children}<button className="primary" disabled={busy}>{busy ? "Saving..." : label}</button><p role="status" className="muted">{msg}</p></form>;
}
