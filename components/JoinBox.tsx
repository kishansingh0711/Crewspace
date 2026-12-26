"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
export default function JoinBox() {
  const r = useRouter();
  const [v, setV] = useState("");
  const go = (e: React.FormEvent) => { e.preventDefault(); const id = v.trim().split("/").pop(); if (id) r.push(`/meetings/${id}`); };
  return <form onSubmit={go} className="row" style={{ marginBottom: 0 }}><input value={v} onChange={(e) => setV(e.target.value)} placeholder="Paste a meeting code or room link" aria-label="Meeting code" style={{ flex: 1 }} /><button disabled={!v.trim()}>Join</button></form>;
}
