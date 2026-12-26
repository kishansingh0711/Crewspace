export type Prefs = { tz: string; weekStart: 0 | 1; hour12: boolean; focusMin: number; breakMin: number; aiEnabled: boolean; showEmail: boolean; digest: boolean; quietStart: number | null; quietEnd: number | null };
const D: Prefs = { tz: "Asia/Kolkata", weekStart: 1, hour12: false, focusMin: 25, breakMin: 5, aiEnabled: true, showEmail: true, digest: false, quietStart: null, quietEnd: null };
export const getPrefs = (u: { prefs: unknown }): Prefs => ({ ...D, ...(u.prefs && typeof u.prefs === "object" ? (u.prefs as Partial<Prefs>) : {}) });
export function isQuiet(p: Prefs, now = new Date()) {
  if (p.quietStart == null || p.quietEnd == null) return false;
  const h = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hourCycle: "h23", timeZone: p.tz }).format(now));
  return p.quietStart <= p.quietEnd ? h >= p.quietStart && h < p.quietEnd : h >= p.quietStart || h < p.quietEnd;
}
