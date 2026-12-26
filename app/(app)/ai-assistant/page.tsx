import { aiKey } from "@/lib/ai";
import AIChat from "@/components/AIChat";
import { requireUser } from "@/lib/auth";
import { getPrefs } from "@/lib/prefs";
export default async function Page() {
  const u = await requireUser(), p = getPrefs(u);
  return <><h1>AI Assistant</h1>{p.aiEnabled ? <AIChat configured={!!aiKey()} userId={u.id} /> : <p className="muted">AI is turned off in Settings.</p>}</>;
}
