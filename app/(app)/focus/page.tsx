import FocusTimer from "@/components/FocusTimer";
import { requireUser } from "@/lib/auth";
import { getPrefs } from "@/lib/prefs";
export default async function Page() {
  const p = getPrefs(await requireUser());
  return <><h1>Focus</h1><FocusTimer minutes={p.focusMin} breakMin={p.breakMin} /></>;
}
