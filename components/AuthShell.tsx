import Link from "next/link";
import Ambient from "./Ambient";
import LampFlag from "./LampFlag";
import Logo from "./Logo";
import OwlStage from "./OwlStage";
import ThemeToggle from "./ThemeToggle";

export default function AuthShell({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) {
  return (
    <div className="auth2">
      <Ambient />
      <LampFlag />
      <div className="auth2-brand">
        <div className="auth2-head">
          <Link href="/welcome" className="auth2-logo" aria-label="CREWSPACE home"><Logo /><b>CREWSPACE</b></Link>
          <ThemeToggle large />
        </div>
        <OwlStage />
        <div className="auth2-pitch">
          <h2>One space for your whole crew</h2>
          <p>Notes, past papers, tasks and your team</p>
        </div>
      </div>
      <div className="auth2-main">
        <div className="auth2-card">
          <h1>{title}</h1>{sub && <p className="muted auth2-sub">{sub}</p>}
          {children}
        </div>
      </div>
    </div>
  );
}
