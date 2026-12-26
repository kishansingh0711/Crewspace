"use client";
import Link from "next/link";
import { useActionState, useState } from "react";
import { login, signup } from "@/app/actions";
import AuthShell from "./AuthShell";
import Icon from "./Icon";
const MSG: Record<string, string> = {
  google_off: "Google sign-in is not set up yet. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to .env.",
  google_denied: "Google sign-in was cancelled.", google_state: "That sign-in link expired. Please try again.",
  google_failed: "Google sign-in failed. Check the Google client settings and try again.", google_email: "Your Google email is not verified, so it cannot be used.",
  invite: "That invite code is not valid.", too_many: "Too many login codes were sent. Try again in 15 minutes.", cr_denied: "Access Denied: this account is not an approved class representative or the Admin. Please use the Student Login.", blocked: "This account has been blocked by the Admin.",
};
const strength = (p: string) => { let s = 0; if (p.length >= 8) s++; if (/[A-Z]/.test(p) && /[a-z]/.test(p)) s++; if (/\d/.test(p)) s++; if (/[^A-Za-z0-9]/.test(p) || p.length >= 14) s++; return s; };
const G = (
  <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.6 5.9c4.4-4.1 7-10.1 7-17.6z"/><path fill="#FBBC05" d="M10.5 28.7A14.5 14.5 0 0 1 9.5 24c0-1.6.3-3.2.8-4.7l-7.9-6.1A24 24 0 0 0 0 24c0 3.9.9 7.5 2.6 10.8l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.9 2.3-8.3 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/></svg>
);
export default function AuthForm({ mode, error: urlError, invite: urlInvite }: { mode: "login" | "signup" | "cr"; error?: string; invite?: string }) {
  const isNew = mode === "signup", isCr = mode === "cr";
  const [error, action, busy] = useActionState(isNew ? signup : login, "");
  const [show, setShow] = useState(false), [pass, setPass] = useState(""), [invite, setInvite] = useState(urlInvite ?? "");
  const st = strength(pass), shown = error || (urlError ? MSG[urlError] ?? "Something went wrong. Please try again." : "");
  return (
    <>
    {!isNew && <Link className="cr-link" href={isCr ? "/login" : "/cr-login"}>{isCr ? "Student Login" : "CR / Admin Login"}</Link>}
    <AuthShell title={isNew ? "Create your account" : isCr ? "CR / Admin sign-in" : "Welcome back"} sub={isNew ? "Start free. It takes under a minute." : isCr ? "Only class representatives approved by the Admin can use this page." : "Log in to continue to your workspace."}>
      <a className="g-btn" href={`/api/auth/google${isCr ? "?portal=cr" : isNew && invite ? `?invite=${encodeURIComponent(invite)}` : ""}`}>{G}<span>Continue with Google</span></a>
      <div className="auth2-or"><span>or use your email</span></div>
      <form action={action} className="auth2-form" noValidate={false}>
        <input name="website" tabIndex={-1} autoComplete="off" aria-hidden style={{ display: "none" }} />
        {isCr && <input type="hidden" name="portal" value="cr" />}
        {isNew && <label>Full name<input name="name" placeholder="Your name" autoComplete="name" required /></label>}
        <label>Email<input name="email" type="email" placeholder="you@example.com" autoComplete="email" required /></label>
        <label>Password
          <span className="pw" data-secret><input name="password" type={show ? "text" : "password"} placeholder={isNew ? "At least 8 characters" : "Your password"} autoComplete={isNew ? "new-password" : "current-password"} minLength={8} value={pass} onChange={(e) => setPass(e.target.value)} required />
            <button type="button" className="icon" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"}><Icon name={show ? "eyeoff" : "eye"} size={15} /></button></span>
        </label>
        {isNew && <>
          <div className="meter" aria-hidden><i style={{ width: `${st * 25}%`, background: st < 2 ? "var(--danger)" : st < 3 ? "var(--accent)" : "var(--ok)" }} /></div>
          <small className="muted">{pass ? ["Too weak", "Weak", "Okay", "Good", "Strong"][st] : "Use letters, numbers and a symbol for a strong password."}</small>
          <label>Confirm password<span className="pw" data-secret><input name="confirm" type={show ? "text" : "password"} placeholder="Repeat the password" autoComplete="new-password" required /></span></label>
          <label><span>Invite code <em className="muted">(optional)</em></span><input name="invite" value={invite} onChange={(e) => setInvite(e.target.value)} placeholder="Got a team code? Paste it here" /></label>
          <small className="muted">Have a code? You will join that team. No code? You get your own workspace.</small>
        </>}
        {!isNew && <div className="row between"><label className="check"><input type="checkbox" name="remember" defaultChecked /> <span>Keep me signed in</span></label><Link href="/forgot">Forgot password?</Link></div>}
        {shown && <p className="error auth2-err" role="alert">{shown}</p>}
        <button className="primary auth2-go" disabled={busy}>{busy ? "Please wait..." : isNew ? "Create account" : "Log in"}</button>
      </form>
      {isNew && <p className="muted" style={{ fontSize: 12, textAlign: "center" }}>The CREWSPACE Admin can see your account and the content you add. <Link href="/privacy"><u>Privacy and rules</u></Link> · <Link href="/terms"><u>Terms</u></Link></p>}
      {!isCr && <p className="auth2-alt">{isNew ? "Already have an account?" : "New to CREWSPACE?"} <Link href={isNew ? "/login" : "/signup"}><b>{isNew ? "Log in" : "Create an account"}</b></Link></p>}
    </AuthShell>
    </>
  );
}
