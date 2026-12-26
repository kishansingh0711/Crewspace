"use server";
import { ci } from "@/lib/search";
import bcrypt from "bcryptjs";
import { createHash, randomBytes, randomInt } from "crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { prisma } from "@/lib/prisma";
import { notify } from "@/lib/notify";
import { createSession, destroySession, requireUser, hash, claimDemo, isFirstAccount } from "@/lib/auth";
import { cookies } from "next/headers";
import { audit } from "@/lib/audit";
import { toList, fromList } from "@/lib/list";
import { getPrefs, isQuiet } from "@/lib/prefs";
import { verifyTotp, newSecret } from "@/lib/totp";
import { seal, unseal } from "@/lib/crypto";
import { emailConfigured, sendEmail } from "@/lib/email";
import { smsConfigured, sendSms } from "@/lib/sms";
import { normalizeIN } from "@/lib/phone";
import { bus } from "@/lib/bus";
import { putFile, removeFile } from "@/lib/storage";
import { manages } from "@/lib/access";
import { alertAdmin } from "@/lib/admin";
import { startLogin, finishLogin, sendLoginCode, setPortal, landing } from "@/lib/loginflow";
import { isReviewer } from "@/lib/library";
import { allow, clientIp } from "@/lib/limit";
import { isProd } from "@/lib/env";
import { trustDevice, forgetDevices } from "@/lib/device";
import { reviewersFor, isAdmin, canReview, managedIds, needsApproval } from "@/lib/roles";

const str = (f: FormData, k: string, max = 200) => String(f.get(k) ?? "").trim().slice(0, max);
const day = (v: string) => (/^\d{4}-\d{2}-\d{2}$/.test(v) && !isNaN(Date.parse(v)) ? new Date(v) : null);
const STATUS = ["TODO", "IN_PROGRESS", "IN_REVIEW", "BLOCKED", "COMPLETED"];
const PRIORITY = ["LOW", "MEDIUM", "HIGH", "URGENT"];

export async function signup(_: string, f: FormData) {
  if (f.get("website")) return "Something went wrong.";
  const name = str(f, "name", 80), email = str(f, "email").toLowerCase(), pass = String(f.get("password") ?? "");
  if (!name || !/^\S+@\S+\.\S+$/.test(email)) return "Enter a valid name and email.";
  if (pass.length < 8 || pass.length > 72) return "Password must be 8 to 72 characters.";
  if (f.has("confirm") && String(f.get("confirm")) !== pass) return "The two passwords do not match.";
  if (f.has("terms") && f.get("terms") !== "on") return "Please accept the terms to continue.";
  if (!(await allow("signup:" + (await clientIp()), 8, 3600)) || !(await allow("signup-all", 200, 86400))) return "Too many new accounts from here. Please try again later.";
  if (await prisma.user.findUnique({ where: { email } })) return "An account with this email already exists. Log in instead.";
  const code = str(f, "invite", 40);
  const team = code ? await prisma.workspace.findFirst({ where: { inviteCode: code }, include: { users: true } }) : null;
  if (code && !team) return "That invite code is not valid. Check it, or leave it empty to create your own workspace.";
  const passwordHash = await bcrypt.hash(pass, 12);
  let userId: string;
  if (!team && (await isFirstAccount(email))) {
    // The very first account is the Admin. It takes over the sample workspace so the starter data is not wasted.
    const demo = await claimDemo();
    if (demo) { await prisma.user.update({ where: { id: demo.id }, data: { name, email, passwordHash, role: "OWNER", title: demo.title || "Admin" } }); await prisma.workspace.update({ where: { id: demo.workspaceId }, data: { primary: true } }); userId = demo.id; }
    else userId = (await prisma.user.create({ data: { name, email, passwordHash, role: "OWNER", title: "Admin", workspace: { create: { primary: true, name: `${name}'s Workspace`, inviteCode: randomBytes(12).toString("hex") } } } })).id;
  } else {
    userId = (await prisma.user.create({ data: { name, email, passwordHash, ...(team ? { role: "MEMBER", workspace: { connect: { id: team.id } } } : { role: "OWNER", workspace: { create: { name: `${name}'s Space` } } }) } })).id;
    if (team) await notify(team.users.map((m) => m.id), "team", `${name} joined your workspace.`);
  }
  const created = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  await alertAdmin(created.id, `New account: ${name} (${email}).`);
  redirect(await startLogin(created, true));
}
export async function verifyLogin(_: string, f: FormData) {
  const jar = await cookies(), token = jar.get("prelogin")?.value;
  const rec = token ? await prisma.otp.findFirst({ where: { kind: "login", target: { startsWith: sha(token) } } }) : null;
  if (!token || !rec || rec.expiresAt < new Date()) return "Code expired. Please log in again.";
  if (!(await takeAttempt(rec.id))) return "Too many attempts. Please log in again.";
  if (sha(str(f, "code", 10).replace(/\s/g, "") + token) !== rec.codeHash) return "Incorrect code.";
  const user = await prisma.user.findUnique({ where: { id: rec.userId } });
  if (!user || user.blocked) return "This account cannot log in.";
  await prisma.otp.delete({ where: { id: rec.id } });
  jar.delete("prelogin");
  await prisma.user.update({ where: { id: user.id }, data: { emailVerified: true } });
  await finishLogin(user, rec.target.endsWith(":1"));
  if (f.get("trust") === "on") await trustDevice(user);
  redirect(await landing(user.email));
}
export async function resendLogin(_: string) {
  const token = (await cookies()).get("prelogin")?.value;
  const rec = token ? await prisma.otp.findFirst({ where: { kind: "login", target: { startsWith: sha(token) } } }) : null;
  if (!token || !rec) return "Please log in again.";
  if (rec.sentAt > new Date(Date.now() - 6e4)) return "Wait a minute before asking for another code.";
  const user = await prisma.user.findUnique({ where: { id: rec.userId } });
  if (!user) return "Please log in again.";
  if (!(await sendLoginCode(user, token, rec.target.endsWith(":1")))) return "Too many codes were sent. Try again in 15 minutes.";
  return "A new code was sent.";
}
export async function login(_: string, f: FormData) {
  const email = str(f, "email").toLowerCase();
  const ip = await clientIp(), slow = "Too many attempts. Try again in 15 minutes.";
  if (!(await allow("login-ip:" + ip, 40, 900))) return slow;
  const failKey = `login-fail:${email}:${ip}`;
  if ((await prisma.rateHit.count({ where: { key: failKey, createdAt: { gt: new Date(Date.now() - 9e5) } } })) >= 5) return slow;
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !(await bcrypt.compare(String(f.get("password") ?? ""), user.passwordHash))) {
    await allow(failKey, 5, 900);
    return "Incorrect email or password. If you signed up with Google, use Continue with Google.";
  }
  await prisma.rateHit.deleteMany({ where: { key: failKey } });
  if (user.blocked) return "This account has been blocked by the Admin.";
  const portal = str(f, "portal") === "cr";
  if (portal && !(await isReviewer(user))) return `Access Denied: ${email} is not an approved class representative or the Admin. Please use the Student Login.`;
  await setPortal(portal);
  const next = await startLogin(user, f.get("remember") === "on");
  redirect(next === "/" ? await landing(user.email) : next);
}
export async function logout() { await destroySession(); redirect("/login"); }

const done = () => revalidatePath("/", "layout");

export async function addTask(f: FormData) {
  const u = await requireUser();
  const title = str(f, "title"), pid = str(f, "projectId"), pr = str(f, "priority");
  if (!title) return;
  const project = pid ? await prisma.project.findFirst({ where: { id: pid, workspaceId: u.workspaceId } }) : null;
  const aid = str(f, "assigneeId");
  const assignee = aid ? await prisma.user.findFirst({ where: { id: aid, workspaceId: u.workspaceId } }) : null;
  if (assignee && assignee.id !== u.id) await notify([assignee.id], "tasks", `${u.name} assigned you a task: ${title}`);
  await prisma.task.create({ data: { assigneeId: assignee?.id, title, priority: PRIORITY.includes(pr) ? pr : "MEDIUM", dueDate: day(str(f, "dueDate")), projectId: project?.id, workspaceId: u.workspaceId } });
  done();
}
export async function setStatus(f: FormData) {
  const u = await requireUser(), status = str(f, "status");
  if (!STATUS.includes(status)) return;
  if (status === "COMPLETED" && needsApproval(u)) return;
  const r = await prisma.task.updateMany({ where: { id: str(f, "id"), workspaceId: u.workspaceId, ...editable(u) }, data: { status } });
  done();
}
export async function addProject(f: FormData) {
  const u = await requireUser(), name = str(f, "name", 100);
  if (name) await prisma.project.create({ data: { name, workspaceId: u.workspaceId } });
  done();
}
export async function saveNote(f: FormData) {
  const u = await requireUser(), id = str(f, "id");
  const data = { title: str(f, "title") || "Untitled", body: str(f, "body", 20000) };
  if (id) await prisma.note.updateMany({ where: { id, userId: u.id }, data });
  else await prisma.note.create({ data: { ...data, userId: u.id } });
  done();
}
export async function addEvent(f: FormData) {
  const u = await requireUser(), title = str(f, "title"), date = day(str(f, "date"));
  if (title && date) await prisma.event.create({ data: { title, date, workspaceId: u.workspaceId, creatorId: u.id } });
  done();
}
export async function remove(f: FormData) {
  const u = await requireUser(), id = str(f, "id"), kind = str(f, "kind");
  const admin = isAdmin(u);
  const where = admin ? { id } : { id, workspaceId: u.workspaceId };
  const own = admin ? {} : { userId: u.id };
  if (kind === "task") {
    const mineOrFree = u.role === "OWNER" ? {} : { OR: [{ assigneeId: null }, { assigneeId: { in: u.role === "LEADER" ? await managedIds(u) : [u.id] } }] };
    await prisma.task.deleteMany({ where: { ...where, ...mineOrFree } });
  }
  if (kind === "project" && (u.role === "OWNER" || !u.workspace.primary)) await prisma.project.deleteMany({ where });
  if (kind === "event") await prisma.event.deleteMany({ where: { ...where, OR: [{ ownerId: null }, { ownerId: u.id }] } });
  if (kind === "view") await prisma.savedView.deleteMany({ where: { id, userId: u.id } });
  if (kind === "notification") await prisma.notification.deleteMany({ where: { id, userId: u.id } });
  if (kind === "meeting") await prisma.meeting.deleteMany({ where: { ...where, ...(u.role === "OWNER" ? {} : { hostId: u.id }) } });
  if (kind === "file") {
    const file = await prisma.fileAsset.findFirst({ where });
    if (file && (file.userId === u.id || u.role === "OWNER" || (u.role === "LEADER" && (await manages(u, file.userId))))) { await prisma.fileAsset.delete({ where: { id } }); await removeFile(file.path); }
  }
  if (kind === "goal") await prisma.goal.deleteMany({ where: { id, ...own } });
  if (kind === "note") await prisma.note.deleteMany({ where: { id, ...own } });
  done();
}

const cleanUrl = (v: unknown) => { try { const x = new URL(String(v ?? "").trim()); return x.protocol === "https:" || x.protocol === "http:" ? x.href.slice(0, 300) : ""; } catch { return ""; } };
const jsonList = (f: FormData, key: string, max: number): Record<string, unknown>[] => { try { const v = JSON.parse(String(f.get(key) ?? "[]")); return Array.isArray(v) ? v.slice(0, max).filter((x) => x && typeof x === "object") : []; } catch { return []; } };
const t = (v: unknown, n: number) => String(v ?? "").trim().slice(0, n);
export async function saveProfile(_: string, f: FormData) {
  const u = await requireUser(), name = str(f, "name", 80);
  if (!name) return "Name is required.";
  const rawPhone = str(f, "phone", 20), phone = rawPhone ? normalizeIN(rawPhone) : null;
  if (rawPhone && !phone) return "Enter a valid 10-digit Indian mobile number.";
  const phoneChanged = phone !== u.phone;
  const links = jsonList(f, "links", 10).map((l) => ({ label: t(l.label, 40), url: cleanUrl(l.url) })).filter((l) => l.url);
  const mine = new Set((await prisma.fileAsset.findMany({ where: { userId: u.id, kind: "PROFILE" }, select: { id: true } })).map((x) => x.id));
  const media = (v: unknown) => (Array.isArray(v) ? v : []).slice(0, 4).filter((m): m is Record<string, string> => !!m && typeof m === "object" && mine.has(String((m as Record<string, string>).id))).map((m) => ({ id: String(m.id), name: t(m.name, 120), mime: t(m.mime, 60) }));
  const projects = jsonList(f, "projects", 8).map((p) => ({ title: t(p.title, 80), url: cleanUrl(p.url), note: t(p.note, 200), media: media(p.media) })).filter((p) => p.title);
  const certs = jsonList(f, "certs", 8).map((c) => ({ name: t(c.name, 80), issuer: t(c.issuer, 60), year: t(c.year, 4), pdf: media([c.pdf])[0], image: typeof c.image === "string" && c.image.startsWith("data:image/") && c.image.length < 350000 ? c.image : undefined })).filter((c) => c.name);
  const av = String(f.get("avatar") ?? "");
  const avatar = av === "remove" ? null : av.startsWith("data:image/") && av.length < 250000 ? av : undefined;
  await prisma.user.update({ where: { id: u.id }, data: { name, bio: str(f, "bio", 500), title: str(f, "title", 80), department: str(f, "department", 80), team: str(f, "team", 80), manager: str(f, "manager", 80), location: str(f, "location", 80), links, projects, certs, ...(avatar !== undefined ? { avatar } : {}), ...(phoneChanged ? { phone, phoneVerified: false } : {}) } });
  await alertAdmin(u.id, `${u.name} updated their profile.`);
  done();
  return "Profile saved.";
}
export async function changePassword(_: string, f: FormData) {
  const u = await requireUser(), next = String(f.get("next") ?? "");
  if (!(await bcrypt.compare(String(f.get("current") ?? ""), u.passwordHash))) return "Current password is incorrect.";
  if (next.length < 8 || next.length > 72) return "New password must be 8 to 72 characters.";
  await prisma.user.update({ where: { id: u.id }, data: { passwordHash: await bcrypt.hash(next, 12) } });
  await prisma.session.deleteMany({ where: { userId: u.id } });
  await createSession(u.id);
  await forgetDevices(u.id);
  await prisma.passwordReset.deleteMany({ where: { userId: u.id } });
  await audit(u.workspaceId, u.id, "Changed password");
  return "Password changed. Other devices were logged out.";
}
export async function search(q: string) {
  const u = await requireUser(), term = q.trim().slice(0, 100);
  if (!term) return [];
  const match = { contains: term, ...ci };
  const [t, p, n] = await Promise.all([
    prisma.task.findMany({ where: { workspaceId: u.workspaceId, title: match }, take: 5 }),
    prisma.project.findMany({ where: { workspaceId: u.workspaceId, name: match }, take: 5 }),
    prisma.note.findMany({ where: { userId: u.id, title: match }, take: 5 }),
  ]);
  return [...t.map((x) => ({ title: "Task: " + x.title, href: "/tasks" })), ...p.map((x) => ({ title: "Project: " + x.name, href: "/projects" })), ...n.map((x) => ({ title: "Note: " + x.title, href: "/notes" }))];
}

export async function newInvite() {
  const u = await requireUser();
  if (u.role !== "OWNER") return;
  await prisma.workspace.update({ where: { id: u.workspaceId }, data: { inviteCode: randomBytes(12).toString("hex") } });
  done();
}
export async function removeMember(f: FormData) {
  const u = await requireUser();
  if (u.role !== "OWNER") return;
  const m = await prisma.user.findFirst({ where: { id: str(f, "id"), workspaceId: u.workspaceId, role: { not: "OWNER" } } });
  if (!m) return;
  const space = await prisma.workspace.create({ data: { name: `${m.name}'s Space` } });
  await prisma.$transaction([
    prisma.task.updateMany({ where: { workspaceId: u.workspaceId, assigneeId: m.id }, data: { assigneeId: null } }),
    prisma.user.update({ where: { id: m.id }, data: { workspaceId: space.id, role: "OWNER", teamId: null } }),
    prisma.workspace.update({ where: { id: u.workspaceId }, data: { inviteCode: null } }),
  ]);
  await audit(u.workspaceId, u.id, `Removed member ${m.name}`);
  done();
}
export async function readAll() {
  const u = await requireUser();
  await prisma.notification.updateMany({ where: { userId: u.id }, data: { read: true } });
  done();
}
export async function addGoal(f: FormData) {
  const u = await requireUser(), title = str(f, "title");
  if (title) await prisma.goal.create({ data: { title, userId: u.id } });
  done();
}
export async function setProgress(f: FormData) {
  const u = await requireUser(), n = Math.round(Number(f.get("progress")));
  if (n >= 0 && n <= 100) await prisma.goal.updateMany({ where: { id: str(f, "id"), userId: u.id }, data: { progress: n } });
  done();
}

export async function getMessages() {
  const u = await requireUser();
  const rows = await prisma.message.findMany({ where: { workspaceId: u.workspaceId }, include: { user: { select: { name: true } } }, orderBy: { createdAt: "desc" }, take: 100 });
  return rows.reverse().map((m) => ({ id: m.id, text: m.text, name: m.user.name, mine: m.userId === u.id, time: m.createdAt.toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit" }) }));
}
export async function sendMessage(text: string) {
  const u = await requireUser(), t = String(text).trim().slice(0, 2000);
  if (!t) return;
  await prisma.message.create({ data: { text: t, userId: u.id, workspaceId: u.workspaceId } });
  bus.emit("ws:" + u.workspaceId, "message", "");
  const tags = [...t.matchAll(/@(\w+)/g)].map((m) => m[1].toLowerCase());
  if (tags.length) {
    const people = await prisma.user.findMany({ where: { workspaceId: u.workspaceId, id: { not: u.id } }, select: { id: true, name: true } });
    await notify(people.filter((p) => tags.includes(p.name.split(" ")[0].toLowerCase())).map((p) => p.id), "chat", `${u.name} mentioned you in chat`);
  }
}
export async function addMeeting(f: FormData) {
  const u = await requireUser(), title = str(f, "title"), when = str(f, "when"), link = str(f, "link", 500);
  if (!title || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(when)) return;
  const startsAt = new Date(when + ":00+05:30");
  let safe: string | null = null;
  try { const x = new URL(link); if (x.protocol === "https:" || x.protocol === "http:") safe = x.href; } catch {}
  await prisma.meeting.create({ data: { title, startsAt, link: safe, hostName: u.name, hostId: u.id, workspaceId: u.workspaceId } });
  const others = await prisma.user.findMany({ where: { workspaceId: u.workspaceId, id: { not: u.id } }, select: { id: true } });
  await notify(others.map((o) => o.id), "meetings", `${u.name} scheduled a meeting: ${title}`);
  done();
}
export async function moveTask(id: string, status: string) {
  const u = await requireUser();
  if (!STATUS.includes(status)) return false;
  if (status === "COMPLETED" && needsApproval(u)) return false; // team members finish a task through "Submit for approval"
  const r = await prisma.task.updateMany({ where: { id, workspaceId: u.workspaceId, ...editable(u) }, data: { status } });
  done();
  return r.count > 0;
}
/** In the main workspace a plain member may only change tasks that are theirs or unassigned. */
const editable = (u: { id: string; role: string; workspace: { primary: boolean } }) => (needsApproval(u) ? { OR: [{ assigneeId: null }, { assigneeId: u.id }] } : {});
async function ownTask(workspaceId: string, id: string) {
  return prisma.task.findFirst({ where: { id, workspaceId } });
}
export async function addSubtask(f: FormData) {
  const u = await requireUser(), title = str(f, "title");
  const t = await ownTask(u.workspaceId, str(f, "taskId"));
  if (t && title) await prisma.subtask.create({ data: { title, taskId: t.id } });
  done();
}
export async function toggleSubtask(f: FormData) {
  const u = await requireUser();
  const s = await prisma.subtask.findFirst({ where: { id: str(f, "id"), task: { workspaceId: u.workspaceId } } });
  if (s) await prisma.subtask.update({ where: { id: s.id }, data: { done: !s.done } });
  done();
}
export async function addComment(f: FormData) {
  const u = await requireUser(), text = str(f, "text", 2000);
  const t = await ownTask(u.workspaceId, str(f, "taskId"));
  if (t && text) await prisma.taskComment.create({ data: { text, userName: u.name, taskId: t.id } });
  done();
}
export async function saveDescription(f: FormData) {
  const u = await requireUser();
  await prisma.task.updateMany({ where: { id: str(f, "taskId"), workspaceId: u.workspaceId, ...editable(u) }, data: { description: str(f, "description", 5000) } });
  done();
}
export async function autosaveNote(id: string, title: string, body: string) {
  const u = await requireUser();
  const data = { title: String(title).trim().slice(0, 200) || "Untitled", body: String(body).slice(0, 20000) };
  if (id) { const r = await prisma.note.updateMany({ where: { id, userId: u.id }, data }); return r.count ? id : ""; }
  return (await prisma.note.create({ data: { ...data, userId: u.id } })).id;
}
const sha = (t: string) => createHash("sha256").update(t).digest("hex");
const takeAttempt = async (id: string) => (await prisma.otp.updateMany({ where: { id, attempts: { lt: 5 } }, data: { attempts: { increment: 1 } } })).count === 1;
export async function requestReset(_: string, f: FormData) {
  const email = str(f, "email").toLowerCase();
  const user = /^\S+@\S+\.\S+$/.test(email) ? await prisma.user.findUnique({ where: { email } }) : null;
  // The link is built from APP_URL only. The request's Host header can be faked.
  const origin = (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");
  const ok = (await allow("reset-ip:" + (await clientIp()), 10, 3600)) && (await allow("reset:" + email, 3, 3600));
  if (user && ok) {
    await prisma.passwordReset.deleteMany({ where: { userId: user.id } });
    const token = randomBytes(32).toString("hex");
    await prisma.passwordReset.create({ data: { tokenHash: sha(token), userId: user.id, expiresAt: new Date(Date.now() + 36e5) } });
    const link = `${origin}/reset?token=${token}`;
    const sent = emailConfigured() ? await sendEmail(email, "Reset your CREWSPACE password", `Open this link to choose a new password (valid for 1 hour):\n\n${link}\n\nIf you did not ask for this, ignore this email.`) : false;
    if (!sent && !isProd()) console.log(`[CREWSPACE] Password reset link for ${email}: ${link}`);
  }
  return "If that email has an account, a reset link is on its way. It is valid for 1 hour.";
}
export async function resetPassword(_: string, f: FormData) {
  const next = String(f.get("next") ?? "");
  if (next.length < 8 || next.length > 72) return "Password must be 8 to 72 characters.";
  const rec = await prisma.passwordReset.findUnique({ where: { tokenHash: sha(String(f.get("token") ?? "")) } });
  if (!rec || rec.expiresAt < new Date()) return "This reset link is invalid or expired.";
  await prisma.user.update({ where: { id: rec.userId }, data: { passwordHash: await bcrypt.hash(next, 12) } });
  await prisma.session.deleteMany({ where: { userId: rec.userId } });
  await prisma.passwordReset.deleteMany({ where: { userId: rec.userId } });
  await forgetDevices(rec.userId);
  const owner = await prisma.user.findUnique({ where: { id: rec.userId }, select: { email: true } });
  if (owner) await prisma.rateHit.deleteMany({ where: { key: { startsWith: `login-fail:${owner.email}:` } } });
  redirect("/login");
}

export async function markRead(f: FormData) {
  const u = await requireUser();
  await prisma.notification.updateMany({ where: { id: str(f, "id"), userId: u.id }, data: { read: true } });
  done();
}
export async function saveNotifPrefs(_: string, f: FormData) {
  const u = await requireUser();
  const muted = ["tasks", "chat", "meetings", "team"].filter((c) => f.get(c) !== "on");
  await prisma.user.update({ where: { id: u.id }, data: { muted: fromList(muted) } });
  done();
  return "Preferences saved.";
}
export async function getUnread(since: number) {
  const u = await requireUser();
  if (isQuiet(getPrefs(u))) return [];
  const rows = await prisma.notification.findMany({ where: { userId: u.id, read: false, createdAt: { gt: new Date(since) } }, orderBy: { createdAt: "asc" }, take: 5 });
  return rows.map((n) => ({ text: n.text, at: n.createdAt.getTime() }));
}

export async function typing() {
  const u = await requireUser();
  bus.emit("ws:" + u.workspaceId, "typing", JSON.stringify({ id: u.id, name: u.name }));
}
export async function deleteMessage(id: string) {
  const u = await requireUser();
  await prisma.message.deleteMany({ where: { id, userId: u.id, workspaceId: u.workspaceId } });
  bus.emit("ws:" + u.workspaceId, "message", "");
}
export async function saveLayout(ids: string[]) {
  const u = await requireUser(), ok = ["stats", "pending", "meetings", "alerts"];
  const clean = ids.filter((x) => ok.includes(x.replace("-", ""))).slice(0, 8);
  await prisma.user.update({ where: { id: u.id }, data: { layout: fromList(clean) } });
  done();
}
export async function saveView(f: FormData) {
  const u = await requireUser(), name = str(f, "name", 60);
  const q = new URLSearchParams();
  for (const k of ["q", "priority", "mine"]) { const v = str(f, k, 100); if (v) q.set(k, v); }
  if (name) await prisma.savedView.create({ data: { name, query: q.toString(), userId: u.id } });
  done();
}
export async function savePrefs(_: string, f: FormData) {
  const u = await requireUser(), p: Record<string, unknown> = { ...getPrefs(u) }, s = str(f, "section");
  let extra: Record<string, unknown> = {};
  if (s === "region") {
    const tz = str(f, "tz");
    try { new Intl.DateTimeFormat("en", { timeZone: tz }); } catch { return "Choose a valid time zone."; }
    p.tz = tz; p.weekStart = f.get("weekStart") === "0" ? 0 : 1; p.hour12 = f.get("hour12") === "on";
  } else if (s === "productivity") {
    const fm = Math.round(Number(f.get("focusMin"))), bm = Math.round(Number(f.get("breakMin")));
    if (!(fm >= 1 && fm <= 180 && bm >= 1 && bm <= 60)) return "Focus must be 1-180 minutes and break 1-60 minutes.";
    p.focusMin = fm; p.breakMin = bm;
  } else if (s === "privacy") {
    p.showEmail = f.get("showEmail") === "on";
  } else if (s === "ai") {
    p.aiEnabled = f.get("aiEnabled") === "on";
  } else if (s === "notify") {
    p.digest = f.get("digest") === "on";
    const qs = str(f, "quietStart"), qe = str(f, "quietEnd");
    if (qs === "" || qe === "") { p.quietStart = null; p.quietEnd = null; }
    else { const a = Number(qs), b = Number(qe); if (!(a >= 0 && a <= 23 && b >= 0 && b <= 23)) return "Quiet hours must be 0-23."; p.quietStart = a; p.quietEnd = b; }
    extra = { emailAlerts: f.get("emailAlerts") === "on" };
  } else return "Unknown section.";
  await prisma.user.update({ where: { id: u.id }, data: { prefs: p as never, ...extra } });
  done();
  return "Saved.";
}
export async function renameWorkspace(f: FormData) {
  const u = await requireUser(), name = str(f, "name", 80);
  if (u.role === "OWNER" && name) await prisma.workspace.update({ where: { id: u.workspaceId }, data: { name } });
  done();
}
export async function revokeSession(f: FormData) {
  const u = await requireUser(), cur = hash((await cookies()).get("session")?.value ?? ""), id = str(f, "id", 100);
  if (id !== cur) await prisma.session.deleteMany({ where: { tokenHash: id, userId: u.id } });
  done();
}
export async function logoutOthers() {
  const u = await requireUser(), cur = hash((await cookies()).get("session")?.value ?? "");
  await prisma.session.deleteMany({ where: { userId: u.id, tokenHash: { not: cur } } });
  await audit(u.workspaceId, u.id, "Logged out all other sessions");
  done();
}
export async function verify2fa(_: string, f: FormData) {
  const jar = await cookies(), token = jar.get("pre2fa")?.value;
  const rec = token ? await prisma.otp.findFirst({ where: { kind: "2fa", codeHash: sha(token) } }) : null;
  if (!rec || rec.expiresAt < new Date()) return "Session expired. Please log in again.";
  if (!(await takeAttempt(rec.id))) return "Too many attempts. Please log in again.";
  const user = await prisma.user.findUnique({ where: { id: rec.userId } });
  if (!user) return "Session expired. Please log in again.";
  const code = str(f, "code", 20).replace(/\s/g, "");
  let ok = !!user.totpSecret && /^\d{6}$/.test(code) && verifyTotp(unseal(user.totpSecret), code);
  if (!ok) { const h = sha(code.toLowerCase()); if (toList(user.recovery).includes(h)) { ok = true; await prisma.user.update({ where: { id: user.id }, data: { recovery: fromList(toList(user.recovery).filter((x) => x !== h)) } }); } }
  if (!ok) return "Invalid code.";
  await prisma.otp.delete({ where: { id: rec.id } });
  jar.delete("pre2fa");
  if (user.blocked) return "This account cannot log in.";
  await finishLogin(user, true);
  const to = await landing(user.email);
  redirect(to);
}
export async function begin2fa() {
  const u = await requireUser();
  if (u.totpEnabled) return { error: "Two-factor authentication is already on." };
  const secret = newSecret();
  await prisma.user.update({ where: { id: u.id }, data: { totpSecret: seal(secret) } });
  return { secret, uri: `otpauth://totp/CREWSPACE:${encodeURIComponent(u.email)}?secret=${secret}&issuer=CREWSPACE` };
}
export async function confirm2fa(code: string) {
  const u = await requireUser(), secret = u.totpSecret ? unseal(u.totpSecret) : null;
  if (!secret || u.totpEnabled || !verifyTotp(secret, String(code))) return { error: "Invalid code." };
  const codes = Array.from({ length: 8 }, () => randomBytes(5).toString("hex"));
  await prisma.user.update({ where: { id: u.id }, data: { totpEnabled: true, recovery: fromList(codes.map((c) => sha(c))) } });
  await audit(u.workspaceId, u.id, "Turned on two-factor authentication");
  return { codes };
}
export async function disable2fa(password: string) {
  const u = await requireUser();
  if (!(await bcrypt.compare(String(password), u.passwordHash))) return { error: "Password is incorrect." };
  await prisma.user.update({ where: { id: u.id }, data: { totpEnabled: false, totpSecret: null, recovery: "" } });
  await audit(u.workspaceId, u.id, "Turned off two-factor authentication");
  return { ok: true };
}
export async function sendOtp(kind: string) {
  const u = await requireUser();
  if (kind !== "email" && kind !== "phone") return { error: "Invalid request." };
  const target = kind === "email" ? u.email : u.phone;
  if (!target) return { error: "Add a phone number to your profile first." };
  if (kind === "email" ? !emailConfigured() : !smsConfigured()) return { error: kind === "email" ? "Email sending is not configured. Add RESEND_API_KEY and EMAIL_FROM to .env." : "SMS is not configured. Add TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN and TWILIO_FROM to .env." };
  if (kind === "email" ? u.emailVerified : u.phoneVerified) return { error: "Already verified." };
  const last = await prisma.otp.findFirst({ where: { userId: u.id, kind }, orderBy: { sentAt: "desc" } });
  if (last && last.sentAt > new Date(Date.now() - 6e4)) return { error: "Wait a minute before requesting another code." };
  const code = String(randomInt(100000, 1000000));
  await prisma.otp.deleteMany({ where: { userId: u.id, kind } });
  await prisma.otp.create({ data: { userId: u.id, kind, target, codeHash: sha(code + u.id), expiresAt: new Date(Date.now() + 6e5) } });
  const sent = kind === "email" ? await sendEmail(target, "Your CREWSPACE verification code", `Your code is ${code}. It expires in 10 minutes.`) : await sendSms(target, `Your CREWSPACE code is ${code}`);
  return sent ? { ok: true } : { error: "Could not send the code. Check your provider settings." };
}
export async function verifyOtp(kind: string, code: string) {
  const u = await requireUser();
  if (kind !== "email" && kind !== "phone") return { error: "Invalid request." };
  const rec = await prisma.otp.findFirst({ where: { userId: u.id, kind }, orderBy: { sentAt: "desc" } });
  if (!rec || rec.expiresAt < new Date()) return { error: "Code expired. Request a new one." };
  if (!(await takeAttempt(rec.id))) return { error: "Too many attempts. Request a new code." };
  if (sha(String(code).trim() + u.id) !== rec.codeHash) return { error: "Incorrect code." };
  if (rec.target !== (kind === "email" ? u.email : u.phone)) return { error: "Your contact changed. Request a new code." };
  await prisma.user.update({ where: { id: u.id }, data: kind === "email" ? { emailVerified: true } : { phoneVerified: true } });
  await prisma.otp.delete({ where: { id: rec.id } });
  await audit(u.workspaceId, u.id, `Verified ${kind}`);
  done();
  return { ok: true };
}
export async function logFocus(minutes: number) {
  const u = await requireUser(), m = Math.round(minutes);
  if (m >= 1 && m <= 180) await prisma.timeEntry.create({ data: { minutes: m, note: "Focus session", date: new Date().toLocaleDateString("en-CA", { timeZone: getPrefs(u).tz }), userId: u.id } });
}
export async function leaveWorkspace(_: string, f: FormData) {
  const u = await requireUser();
  if (u.role === "OWNER") return "Owners cannot leave. Remove all members first, or delete your account.";
  if (str(f, "confirm") !== "LEAVE") return "Type LEAVE to confirm.";
  const space = await prisma.workspace.create({ data: { name: `${u.name}'s Space` } });
  await prisma.$transaction([
    prisma.task.updateMany({ where: { workspaceId: u.workspaceId, assigneeId: u.id }, data: { assigneeId: null } }),
    prisma.user.update({ where: { id: u.id }, data: { workspaceId: space.id, role: "OWNER", teamId: null } }),
  ]);
  await audit(u.workspaceId, u.id, `${u.name} left the workspace`);
  done();
  redirect("/");
}
export async function deleteAccount(_: string, f: FormData) {
  const u = await requireUser();
  if (str(f, "confirm") !== "DELETE") return "Type DELETE to confirm.";
  if (!(await bcrypt.compare(String(f.get("password") ?? ""), u.passwordHash))) return "Password is incorrect.";
  const others = await prisma.user.count({ where: { workspaceId: u.workspaceId, id: { not: u.id } } });
  if (u.role === "OWNER" && others > 0) return "Remove all other members first.";
  const mine = await prisma.fileAsset.findMany({ where: u.role === "OWNER" ? { workspaceId: u.workspaceId } : { userId: u.id } });
  for (const x of mine) await removeFile(x.path);
  for (const d of await prisma.studyDoc.findMany({ where: { uploaderId: u.id }, select: { path: true } })) await removeFile(d.path);
  await prisma.user.delete({ where: { id: u.id } });
  if (u.role === "OWNER") await prisma.workspace.delete({ where: { id: u.workspaceId } });
  (await cookies()).delete("session");
  redirect("/login");
}
export async function startInstantMeeting() {
  const u = await requireUser();
  const m = await prisma.meeting.create({ data: { title: `${u.name.split(" ")[0]}'s instant meeting`, startsAt: new Date(), hostName: u.name, hostId: u.id, workspaceId: u.workspaceId } });
  redirect(`/meetings/${m.id}`);
}

// ---------- Task approvals ----------
const MAX_SUBMIT = 20 * 1024 * 1024;
export async function submitTask(_: string, f: FormData) {
  const u = await requireUser(), id = str(f, "taskId");
  const t = await prisma.task.findFirst({ where: { id, workspaceId: u.workspaceId } });
  if (!t) return "Task not found.";
  if (!u.workspace.primary) return "Approvals are not used in this workspace.";
  if (t.assigneeId !== u.id && !isAdmin(u)) return "Only the person this task is assigned to can submit it.";
  if (t.approval === "PENDING" || t.approval === "SEEN") return "This task is already waiting for approval.";
  const files = f.getAll("files").filter((x): x is File => x instanceof File && x.size > 0).slice(0, 5);
  if (files.reduce((n, x) => n + x.size, 0) > MAX_SUBMIT) return "Files are too large. Keep the total under 20 MB.";
  const note = str(f, "note", 1000);
  if (!files.length && !note) return "Add at least one file or a short note for your leader.";
  for (const file of files) {
    const rec = await prisma.fileAsset.create({ data: { name: file.name.replace(/[^\w.\- ]/g, "_").slice(0, 120) || "file", size: file.size, mime: file.type || "application/octet-stream", path: "", approved: false, taskId: t.id, userId: u.id, workspaceId: u.workspaceId } });
    try { const ref = await putFile(u.workspaceId, rec.id, Buffer.from(await file.arrayBuffer()), file.type || "application/octet-stream"); await prisma.fileAsset.update({ where: { id: rec.id }, data: { path: ref } }); }
    catch (e) { console.error("Submit upload failed", e); await prisma.fileAsset.delete({ where: { id: rec.id } }); return `Could not upload ${file.name}. Check the storage settings in .env.`; }
  }
  if (note) await prisma.taskComment.create({ data: { text: note, userName: u.name, taskId: t.id } });
  await prisma.task.update({ where: { id: t.id }, data: { approval: "PENDING", status: "IN_REVIEW", submittedAt: new Date(), submittedBy: u.id, reviewNote: "", reviewerId: null } });
  await notify(await reviewersFor(u), "tasks", `${u.name} submitted "${t.title}" for approval.`);
  await alertAdmin(u.id, `${u.name} submitted "${t.title}".`);
  done();
  return "Submitted. Your leader has been notified.";
}
export async function reviewTask(f: FormData) {
  const u = await requireUser(), id = str(f, "id"), decision = str(f, "decision"), note = str(f, "note", 500);
  if (!canReview(u)) return;
  const t = await prisma.task.findFirst({ where: { id, workspaceId: u.workspaceId } });
  if (!t || !t.submittedBy || !["PENDING", "SEEN"].includes(t.approval) || !(await manages(u, t.submittedBy))) return;
  if (decision === "approve") {
    await prisma.task.update({ where: { id }, data: { approval: "APPROVED", status: "COMPLETED", reviewerId: u.id, reviewNote: note } });
    await prisma.fileAsset.updateMany({ where: { taskId: id, userId: t.submittedBy }, data: { approved: true } });
    await notify([t.submittedBy], "tasks", `${u.name} approved "${t.title}".`);
  } else if (decision === "reject") {
    if (!note) return;
    await prisma.task.update({ where: { id }, data: { approval: "REJECTED", status: "IN_PROGRESS", reviewerId: u.id, reviewNote: note } });
    await notify([t.submittedBy], "tasks", `${u.name} asked for changes on "${t.title}": ${note}`);
  }
  await audit(u.workspaceId, u.id, `${decision === "approve" ? "Approved" : "Requested changes on"} task ${t.title}`);
  done();
}
// ---------- Admin: teams and roles ----------
export async function createTeam(f: FormData) {
  const u = await requireUser(), name = str(f, "name", 60);
  if (!isAdmin(u) || !name) return;
  await prisma.team.create({ data: { name, workspaceId: u.workspaceId } });
  done();
}
export async function deleteTeam(f: FormData) {
  const u = await requireUser();
  if (!isAdmin(u)) return;
  await prisma.user.updateMany({ where: { teamId: str(f, "id"), workspaceId: u.workspaceId }, data: { teamId: null, role: "MEMBER" } });
  await prisma.team.deleteMany({ where: { id: str(f, "id"), workspaceId: u.workspaceId } });
  done();
}
export async function setRole(f: FormData) {
  const u = await requireUser(), userId = str(f, "userId"), role = str(f, "role"), teamId = str(f, "teamId");
  if (!isAdmin(u) || userId === u.id || !["MEMBER", "LEADER"].includes(role)) return;
  const person = await prisma.user.findFirst({ where: { id: userId, workspaceId: u.workspaceId } });
  const team = teamId ? await prisma.team.findFirst({ where: { id: teamId, workspaceId: u.workspaceId } }) : null;
  if (!person || person.role === "OWNER") return;
  if (role === "LEADER" && !team) return;
  await prisma.user.update({ where: { id: userId }, data: { role, teamId: team?.id ?? null } });
  if (role === "LEADER" && team) await prisma.team.update({ where: { id: team.id }, data: { leaderId: userId } });
  await prisma.team.updateMany({ where: { leaderId: userId, ...(role === "LEADER" && team ? { NOT: { id: team.id } } : {}) }, data: { leaderId: null } });
  await notify([userId], "team", role === "LEADER" ? `You are now the leader of ${team!.name}.` : team ? `You were added to ${team.name}.` : "Your team assignment changed.");
  await audit(u.workspaceId, u.id, `Set ${person.name} to ${role}${team ? " in " + team.name : ""}`);
  done();
}

// ---------- Admin: any account ----------
export async function setBlocked(f: FormData) {
  const u = await requireUser(), id = str(f, "userId");
  if (!isAdmin(u) || id === u.id) return;
  const blocked = str(f, "blocked") === "1";
  await prisma.user.update({ where: { id }, data: { blocked } });
  if (blocked) { await prisma.session.deleteMany({ where: { userId: id } }); await forgetDevices(id); }
  done();
}
export async function adminAddTask(f: FormData) {
  const u = await requireUser(), id = str(f, "userId"), title = str(f, "title");
  if (!isAdmin(u) || !title) return;
  const p = await prisma.user.findUnique({ where: { id } });
  if (!p) return;
  await prisma.task.create({ data: { title, assigneeId: p.id, workspaceId: p.workspaceId, dueDate: day(str(f, "dueDate")) } });
  await notify([p.id], "tasks", `${u.name} assigned you a task: ${title}`);
  done();
}
export async function readActivity() {
  const u = await requireUser();
  if (isAdmin(u)) await prisma.notification.updateMany({ where: { userId: u.id, category: "admin", read: false }, data: { read: true } });
  done();
}
