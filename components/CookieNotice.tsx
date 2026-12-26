"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
export default function CookieNotice() {
  const [show, setShow] = useState(false);
  useEffect(() => { try { setShow(!localStorage.getItem("cookie-ok")); } catch {} }, []);
  if (!show) return null;
  const ok = () => { try { localStorage.setItem("cookie-ok", "1"); } catch {} setShow(false); };
  return (
    <div className="card" style={{ position: "fixed", bottom: 16, left: 16, right: 16, maxWidth: 420, zIndex: 100, padding: 16 }}>
      <p>We use cookies needed to keep you signed in. <Link href="/privacy"><u>Privacy</u></Link></p>
      <button className="primary" onClick={ok}>OK</button>
    </div>
  );
}
