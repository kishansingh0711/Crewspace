"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import qrcode from "qrcode-generator";
import { begin2fa, confirm2fa, disable2fa } from "@/app/actions";
export default function TwoFactor({ enabled }: { enabled: boolean }) {
  const router = useRouter();
  const [setup, setSetup] = useState<{ secret: string; uri: string } | null>(null);
  const [codes, setCodes] = useState<string[]>([]);
  const [msg, setMsg] = useState("");
  const [code, setCode] = useState("");
  const [pw, setPw] = useState("");
  const qr = (() => { if (!setup) return ""; try { const q = qrcode(0, "M"); q.addData(setup.uri); q.make(); return q.createSvgTag(4); } catch { return ""; } })();
  const start = async () => { const r = await begin2fa(); if ("error" in r) return setMsg(r.error ?? ""); setSetup(r); setMsg(""); };
  const confirm = async () => { const r = await confirm2fa(code); if ("error" in r) return setMsg(r.error ?? ""); setCodes(r.codes ?? []); setSetup(null); setCode(""); setMsg(""); router.refresh(); };
  const off = async () => { const r = await disable2fa(pw); if ("error" in r) return setMsg(r.error ?? ""); setPw(""); setMsg("Two-factor authentication is off."); router.refresh(); };
  return (
    <div className="stack">
      <p>Two-factor authentication: <strong>{enabled || codes.length ? "On" : "Off"}</strong></p>
      {codes.length > 0 && <div className="card"><p><strong>Save these recovery codes now. They are shown only once.</strong></p><p><code>{codes.join("  ")}</code></p></div>}
      {!enabled && !setup && !codes.length && <button onClick={start}>Set up with an authenticator app</button>}
      {setup && (
        <>
          <div style={{ width: 160 }} aria-label="QR code" dangerouslySetInnerHTML={{ __html: qr }} />
          <p className="muted">Or enter this key manually: <code>{setup.secret}</code></p>
          <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="6-digit code" aria-label="Code" inputMode="numeric" />
          <button className="primary" onClick={confirm}>Turn on</button>
        </>
      )}
      {enabled && <><input type="password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Password to turn off" aria-label="Password" /><button onClick={off}>Turn off two-factor</button></>}
      <p role="status" className="muted">{msg}</p>
    </div>
  );
}
