// One place for AI settings. Works with Gemini (GEMINI_API_KEY) or any OpenAI-compatible API (AI_API_KEY).
const useGemini = () => !process.env.AI_API_KEY && !!process.env.GEMINI_API_KEY;
const GEMINI_BASE = "https://generativelanguage.googleapis.com/v1beta/openai";
export const aiKey = () => process.env.AI_API_KEY || process.env.GEMINI_API_KEY || "";
// With only a Gemini key, ignore leftover OpenAI defaults (api.openai.com / gpt-*) copied from an example file.
export const aiBase = () => {
  const b = (process.env.AI_BASE_URL || "").replace(/\/$/, "");
  if (useGemini()) return !b || b.includes("api.openai.com") ? GEMINI_BASE : b;
  return b || "https://api.openai.com/v1";
};
export const aiModel = () => {
  const m = process.env.AI_MODEL || "";
  if (useGemini()) return !m || m.startsWith("gpt-") ? "gemini-flash-latest" : m;
  return m || "gpt-4o-mini";
};

const BUSY = [500, 502, 503, 504];
const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** Asks the provider. A busy or unreachable provider is retried, then a lighter backup model is tried. */
export async function askProvider(messages: { role: string; content: string }[]): Promise<{ reply?: string; error?: string }> {
  const key = aiKey();
  if (!key) return { error: "AI is not configured. Add GEMINI_API_KEY (or AI_API_KEY) to .env." };
  const backup = process.env.AI_FALLBACK_MODEL || (useGemini() ? "gemini-flash-lite-latest" : "");
  const plan = [aiModel(), aiModel(), aiModel(), ...(backup && backup !== aiModel() ? [backup, backup] : [])];
  let error = "Could not reach the AI provider. Check your internet connection and try again.";
  for (let i = 0; i < plan.length; i++) {
    try {
      const res = await fetch(`${aiBase()}/chat/completions`, {
        method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(45000),
        body: JSON.stringify({ model: plan[i], messages: [{ role: "system", content: "You are the assistant inside CREWSPACE, a productivity app. Be concise." }, ...messages] }),
      });
      if (res.ok) {
        const j = await res.json();
        return { reply: String(j.choices?.[0]?.message?.content ?? "") };
      }
      console.error("AI provider error", res.status, plan[i]);
      if (i >= 3 && !BUSY.includes(res.status)) break; // the backup model is not usable: keep the first error
      const hint = res.status === 401 || res.status === 403 ? "The API key was rejected. Check the key in .env." : res.status === 404 ? "Model or address not found. Check AI_MODEL / AI_BASE_URL in .env." : res.status === 429 ? "Rate or quota limit reached. Try again later." : BUSY.includes(res.status) ? "The AI service is busy right now. Try again in a minute." : "The provider returned an error.";
      error = `AI provider error (${res.status}). ${hint}`;
      if (!BUSY.includes(res.status)) break;
    } catch (e) { console.error("AI provider unreachable", e instanceof Error ? (e.cause ?? e.message) : e); }
    if (i < plan.length - 1) await pause(800 * (i + 1));
  }
  return { error };
}
