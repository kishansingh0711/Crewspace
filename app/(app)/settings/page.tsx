import { aiKey } from "@/lib/ai";
import { toList } from "@/lib/list";
import { cookies } from "next/headers";
import ActionForm from "@/components/ActionForm";
import Prefs from "@/components/Prefs";
import BrowserAlertsToggle from "@/components/BrowserAlertsToggle";
import TwoFactor from "@/components/TwoFactor";
import IntegrationActions from "@/components/IntegrationActions";
import { changePassword, saveNotifPrefs, savePrefs, revokeSession, logoutOthers, leaveWorkspace, deleteAccount } from "@/app/actions";
import { requireUser, hash } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getPrefs } from "@/lib/prefs";
import { emailConfigured } from "@/lib/email";
import { smsConfigured } from "@/lib/sms";
import { s3On, sbOn } from "@/lib/storage";
import { googleOn } from "@/lib/google";
const CATS = [["tasks", "Tasks: assigned, due soon, overdue"], ["chat", "Chat mentions"], ["meetings", "Meetings"], ["team", "Team updates"]];
const hours = Array.from({ length: 24 }, (_, i) => i);
const Section = ({ id, title, desc, children }: { id: string; title: string; desc?: string; children: React.ReactNode }) => <section className="card set-sec" id={id}><h2>{title}</h2>{desc && <p className="muted">{desc}</p>}<div className="stack">{children}</div></section>;
const NAVS: [string, string][] = [["account", "Account"], ["appearance", "Appearance"], ["region", "Language and region"], ["notifications", "Notifications"], ["security", "Security and login"], ["privacy", "Privacy and data"], ["storage", "Storage"], ["integrations", "Integrations"], ["ai", "AI preferences"], ["productivity", "Productivity and focus"], ["activity", "Activity and logs"], ["export", "Backup and export"], ["help", "Help and About"], ["danger", "Danger zone"]];
export default async function Page({ searchParams }: { searchParams: Promise<{ google?: string }> }) {
  const u = await requireUser(), p = getPrefs(u), { google } = await searchParams;
  const cur = hash((await cookies()).get("session")?.value ?? "");
  const [sessions, logs, usage, g] = await Promise.all([
    prisma.session.findMany({ where: { userId: u.id }, orderBy: { createdAt: "desc" } }),
    prisma.auditLog.findMany({ where: u.role === "OWNER" ? { workspaceId: u.workspaceId } : { userId: u.id }, orderBy: { createdAt: "desc" }, take: 30 }),
    prisma.fileAsset.aggregate({ where: { workspaceId: u.workspaceId }, _sum: { size: true }, _count: true }),
    prisma.integrationConnection.findUnique({ where: { userId_provider: { userId: u.id, provider: "google" } } }),
  ]);
  const zones = ["Asia/Kolkata", ...Intl.supportedValuesOf("timeZone").filter((z) => z !== "Asia/Kolkata" && z !== "Asia/Calcutta")];
  const used = (usage._sum.size ?? 0) / 1048576, quota = Number(process.env.STORAGE_QUOTA_MB || 500);
  const status = (on: boolean) => (on ? "Keys found (connection not tested)" : "Not configured");
  const H = <input type="hidden" />;
  void H;
  return (
    <>
      <div className="page-head"><div><div className="eyebrow">Your workspace, your rules</div><h1>Settings</h1><p>Everything you can configure, in one place.</p></div></div>
      <div className="set-layout">
        <nav className="card set-nav" aria-label="Settings sections">{NAVS.map(([id, l]) => <a key={id} href={`#${id}`}>{l}</a>)}</nav>
        <div>
      <Section id="account" title="Account" desc="Who you are in this workspace.">
        <div className="set-row"><div><b>{u.name}</b><small>{u.email}</small></div><span className="pill">{u.role === "OWNER" ? "Owner" : "Member"}</span></div>
        <div className="set-row"><div><b>Workspace</b><small>{u.workspace.name}</small></div><a href="/team" className="pill">Manage team</a></div>
        <div className="set-row"><div><b>Profile</b><small>Photo, links, projects and verification</small></div><a href="/profile" className="pill">Edit profile</a></div>
      </Section>
      <section className="set-sec" id="appearance">
      <Prefs />
      </section>
      <Section id="region" title="Language and region" desc="Time zone and clock format.">
        <ActionForm action={savePrefs} label="Save">
          <input type="hidden" name="section" value="region" />
          <label>Time zone<select name="tz" defaultValue={p.tz}>{zones.map((z) => <option key={z}>{z}</option>)}</select></label>
          <label>Week starts on<select name="weekStart" defaultValue={String(p.weekStart)}><option value="1">Monday</option><option value="0">Sunday</option></select></label>
          <label><span><input type="checkbox" name="hour12" defaultChecked={p.hour12} /> 12-hour clock</span></label>
        </ActionForm>
        <p className="muted">Language: English only for now.</p>
      </Section>
      <Section id="notifications" title="Notifications" desc="Choose what reaches you and when.">
        <ActionForm action={saveNotifPrefs} label="Save categories">
          {CATS.map(([k, l]) => <label key={k}><span><input type="checkbox" name={k} defaultChecked={!toList(u.muted).includes(k)} /> {l}</span></label>)}
        </ActionForm>
        <h3>Delivery</h3>
        <ActionForm action={savePrefs} label="Save delivery settings">
          <input type="hidden" name="section" value="notify" />
          <label><span><input type="checkbox" name="digest" defaultChecked={p.digest} /> Daily digest (one summary notification per day)</span></label>
          <label><span><input type="checkbox" name="emailAlerts" defaultChecked={u.emailAlerts} /> Also send notifications by email {emailConfigured() ? "" : "(email is not configured)"}</span></label>
          <label>Quiet hours start<select name="quietStart" defaultValue={p.quietStart == null ? "" : String(p.quietStart)}><option value="">Off</option>{hours.map((h) => <option key={h} value={h}>{String(h).padStart(2, "0")}:00</option>)}</select></label>
          <label>Quiet hours end<select name="quietEnd" defaultValue={p.quietEnd == null ? "" : String(p.quietEnd)}><option value="">Off</option>{hours.map((h) => <option key={h} value={h}>{String(h).padStart(2, "0")}:00</option>)}</select></label>
        </ActionForm>
        <p className="muted">Quiet hours pause emails and browser alerts. Notifications still appear in the app.</p>
        <BrowserAlertsToggle />
      </Section>
      <Section id="security" title="Security and login" desc="Password, two-factor authentication and devices.">
        <ActionForm action={changePassword} label="Change password">
          <label>Current password<input name="current" type="password" required /></label>
          <label>New password<input name="next" type="password" minLength={8} required /></label>
        </ActionForm>
        <h3>Two-factor authentication</h3>
        <TwoFactor enabled={u.totpEnabled} />
        <h3>Active sessions</h3>
        {sessions.map((s) => (
          <div className="row" key={s.tokenHash}>
            <span>{s.device || "Unknown device"} · {s.createdAt.toISOString().slice(0, 16).replace("T", " ")} UTC</span>
            {s.tokenHash === cur ? <strong>This device</strong> : <form action={revokeSession}><input type="hidden" name="id" value={s.tokenHash} /><button>Revoke</button></form>}
          </div>
        ))}
        <form action={logoutOthers}><button>Log out all other sessions</button></form>
      </Section>
      <Section id="privacy" title="Privacy and data">
        <ActionForm action={savePrefs} label="Save">
          <input type="hidden" name="section" value="privacy" />
          <label><span><input type="checkbox" name="showEmail" defaultChecked={p.showEmail} /> Show my email to workspace members</span></label>
        </ActionForm>
      </Section>
      <Section id="storage" title="Storage">
        <p>{used.toFixed(1)} MB used of {quota} MB · {usage._count} file(s)</p>
        <meter value={used} max={quota} />
        <p className="muted">Provider: {s3On() ? "S3-compatible storage" : sbOn() ? "Supabase Storage" : "Local server disk (development)"}. Max file size 10 MB.</p>
      </Section>
      <Section id="integrations" title="Integrations" desc="External services. Add keys to the .env file to switch them on.">
        {google && <p role="status">{{ ok: "Google Calendar connected.", error: "Google connection failed.", off: "Google Calendar is not configured." }[google]}</p>}
        <p>AI provider: {status(!!aiKey())}</p>
        <p>Email: {status(emailConfigured())}</p>
        <p>SMS (Twilio): {status(smsConfigured())}</p>
        <p>Video (LiveKit): {status(!!(process.env.LIVEKIT_URL && process.env.LIVEKIT_API_KEY && process.env.LIVEKIT_API_SECRET))}</p>
        <p>File storage: {s3On() || sbOn() ? "Keys found (connection not tested)" : "Not configured, using local disk"}</p>
        <p>Google Calendar: {!googleOn() ? "Not configured" : g ? `Connected${g.lastSync ? `, last sync ${g.lastSync.toISOString().slice(0, 16).replace("T", " ")} UTC` : ""}` : "Not connected"}</p>
        {googleOn() && !g && <a href="/api/google/connect"><u>Connect Google Calendar</u></a>}
        {g && <IntegrationActions />}
      </Section>
      <Section id="ai" title="AI preferences">
        <ActionForm action={savePrefs} label="Save">
          <input type="hidden" name="section" value="ai" />
          <label><span><input type="checkbox" name="aiEnabled" defaultChecked={p.aiEnabled} /> Enable the AI Assistant</span></label>
        </ActionForm>
        <p className="muted">Only the messages you type are sent to the provider. Chat history is not saved.</p>
      </Section>
      <Section id="productivity" title="Productivity and focus">
        <ActionForm action={savePrefs} label="Save">
          <input type="hidden" name="section" value="productivity" />
          <label>Focus minutes<input name="focusMin" type="number" min={1} max={180} defaultValue={p.focusMin} /></label>
          <label>Break minutes<input name="breakMin" type="number" min={1} max={60} defaultValue={p.breakMin} /></label>
        </ActionForm>
      </Section>
      <Section id="activity" title="Activity and logs">
        {logs.length === 0 && <p className="muted">No activity recorded yet.</p>}
        {logs.map((l) => <p key={l.id}>{l.text} <span className="muted">{l.createdAt.toISOString().slice(0, 16).replace("T", " ")} UTC</span></p>)}
      </Section>
      <Section id="export" title="Backup and export">
        <p><a href="/export" download><u>All my data (JSON)</u></a></p>
        <p><a href="/export/tasks.csv" download><u>Tasks (CSV)</u></a></p>
      </Section>
      <Section id="help" title="Help and About">
        <details><summary>Where is my data stored?</summary><p className="muted">In your Postgres database (Supabase). Uploaded files are on the server disk or in your S3 bucket if configured.</p></details>
        <details><summary>How do I invite someone?</summary><p className="muted">Team page, generate an invite code and share it. They enter it on the signup page.</p></details>
        <details><summary>Why is a feature marked not configured?</summary><p className="muted">It needs an external account. Add its keys to the .env file and restart the server.</p></details>
        <p className="muted">CREWSPACE v0.6 · One space. Infinite possibilities.</p>
      </Section>
      <Section id="danger" title="Danger zone">
        {u.role === "MEMBER" && <ActionForm action={leaveWorkspace} label="Leave workspace"><label>Type LEAVE to confirm<input name="confirm" /></label></ActionForm>}
        <ActionForm action={deleteAccount} label="Delete my account permanently">
          <label>Password<input name="password" type="password" /></label>
          <label>Type DELETE to confirm<input name="confirm" /></label>
        </ActionForm>
        <p className="muted">Deleting your account removes your notes, goals, library uploads and files. Owners must remove all members first and the workspace is deleted too.</p>
      </Section>
        </div>
      </div>
    </>
  );
}
