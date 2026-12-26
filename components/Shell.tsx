"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { logout } from "@/app/actions";
import Ambient from "./Ambient";
import Palette from "./Palette";
import ThemeToggle from "./ThemeToggle";
import BrowserAlerts from "./BrowserAlerts";
import GlassDock from "./GlassDock";
import Icon from "./Icon";
import Logo from "./Logo";
import WelcomeLamp from "./WelcomeLamp";
import { motion, MotionConfig } from "framer-motion";
const GROUPS: [string, [string, string][]][] = [
  ["Workspace", [["Overview", "home"], ["Tasks", "tasks"], ["Projects", "projects"], ["Calendar", "calendar"], ["Meetings", "video"]]],
  ["Study", [["Study Library", "book"], ["AI Assistant", "spark"], ["Focus", "focus"], ["Goals", "goals"]]],
  ["Collaborate", [["Team Chat", "chat"], ["My Files", "file"], ["My Notes", "note"], ["Team", "team"]]],
  ["Account", [["Notifications", "bell"], ["Profile", "user"], ["Settings", "gear"]]],
];
const buildGroups = (role: string, cr: boolean): typeof GROUPS => {
  const g = GROUPS.map(([n, l]) => {
    let list = l;
    if (n === "Collaborate" && (role === "OWNER" || role === "LEADER")) list = [...l, ["Approvals", "shield"]];
    if (n === "Study" && (cr || role === "OWNER")) list = [...l, ["CR Panel", "shield"]];
    return [n, list] as [string, [string, string][]];
  });
  return role === "OWNER" ? [...g.slice(0, 3), ["Admin", [["Admin", "award"]]], g[3]] : g;
};
const PATHS: Record<string, string> = { Overview: "/", "Study Library": "/library", "CR Panel": "/cr", "My Files": "/files", "My Notes": "/notes", Notes: "/notes" };
const href = (n: string) => PATHS[n] ?? "/" + n.toLowerCase().replace(/ /g, "-");
const DOCK = [["Overview", "home", "Home"], ["Tasks", "tasks", "Tasks"], ["Study Library", "book", "Library"], ["Calendar", "calendar", "Calendar"], ["Notes", "note", "Notes"], ["AI Assistant", "spark", "AI"]];
export type ShellUser = { name: string; role: string; avatar: string | null };
export default function Shell({ workspace, unread, pending = 0, alerts = 0, cr = false, user, canLogout, children }: { workspace: string; unread: number; pending?: number; alerts?: number; cr?: boolean; user: ShellUser; canLogout: boolean; children: React.ReactNode }) {
  const path = usePathname(), groups = buildGroups(user.role, cr), NAV = groups.flatMap(([, l]) => l.map(([n]) => n));
  const [open, setOpen] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => { const y = window.scrollY; if (Math.abs(y - last) < 8) return; document.documentElement.dataset.scrolling = y > last && y > 80 ? "down" : "up"; last = y; };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    addEventListener("keydown", esc);
    return () => removeEventListener("keydown", esc);
  }, []);
  const current = (n: string) => (path === href(n) || (n !== "Overview" && path.startsWith(href(n) + "/")) ? "page" : undefined);
  const title = NAV.find((n) => current(n)) ?? "CREWSPACE";
  const openSearch = () => dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true, metaKey: true, bubbles: true }));
  return (
    <MotionConfig reducedMotion="user">
    <div className="shell">
      <Ambient />
      <BrowserAlerts />
      <WelcomeLamp />
      <Palette pages={NAV.map((n) => ({ title: n, href: href(n) }))} />
      {open && <div className="backdrop" onClick={() => setOpen(false)} />}
      <aside className={open ? "open" : ""}>
        <div className="brand"><Logo /><div><b>CREWSPACE</b><small>{workspace}</small></div></div>
        <nav className="side-nav" aria-label="Main">
          {groups.map(([g, items]) => (
            <div key={g} className="grp"><span className="grp-t">{g}</span>
              {items.map(([n, ic]) => (
                <Link key={n} href={href(n)} aria-current={current(n)}>{current(n) && <motion.span layoutId="side-pill" className="nav-pill" transition={{ type: "spring", stiffness: 520, damping: 42 }} />}<Icon name={ic} size={18} /><span>{n}</span>{n === "Notifications" && unread > 0 && <em className="badge">{unread}</em>}{n === "Admin" && alerts > 0 && <em className="badge">{alerts}</em>}{n === "Approvals" && pending > 0 && <em className="badge">{pending}</em>}</Link>
              ))}
            </div>
          ))}
        </nav>
        {canLogout && <form action={logout} className="side-foot"><button className="ghost" style={{ width: "100%" }}>Log out</button></form>}
      </aside>
      <div className="main-col">
        <header className="topbar">
          <button className="icon menu" onClick={() => setOpen(true)} aria-label="Open menu"><Icon name="menu" /></button>
          <h1 className="top-title">{title}</h1>
          <button className="searchbtn" onClick={openSearch} aria-label="Search and jump to"><Icon name="search" size={16} /><span>Search</span><kbd>Ctrl K</kbd></button>
          <div className="top-right">
            <ThemeToggle />
            <Link href="/notifications" className="icon bell" aria-label={`Notifications${unread ? ` (${unread} unread)` : ""}`}><Icon name="bell" />{unread > 0 && <em className="dot" />}</Link>
            <Link href="/profile" className="chip" aria-label="Your profile">{user.avatar ? <img src={user.avatar} alt="" /> : <span>{user.name.slice(0, 1).toUpperCase()}</span>}<b>{user.name.split(" ")[0]}</b></Link>
          </div>
        </header>
        <main>{children}</main>
      </div>
      <GlassDock items={DOCK.map(([n, ic, label]) => ({ title: n, label, icon: ic, href: href(n) }))} activeHref={path} />
    </div>
    </MotionConfig>
  );
}
