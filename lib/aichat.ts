"use client";
// The chat lives outside the page, so a running request keeps going when you open another section.
export type Msg = { role: string; content: string };
export type ChatState = { owner: string; log: Msg[]; busy: boolean; error: string };
let state: ChatState = { owner: "", log: [], busy: false, error: "" };
const listeners = new Set<() => void>();
const key = (owner: string) => "crew-ai-" + owner;
function set(next: Partial<ChatState>) {
  state = { ...state, ...next };
  try { sessionStorage.setItem(key(state.owner), JSON.stringify(state.log.slice(-40))); } catch { /* storage blocked */ }
  listeners.forEach((l) => l());
}
export const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export const getState = () => state;
export function openFor(owner: string) {
  if (state.owner === owner) return;
  let log: Msg[] = [];
  try { log = JSON.parse(sessionStorage.getItem(key(owner)) ?? "[]"); } catch { /* storage blocked */ }
  state = { owner, log, busy: false, error: "" };
  listeners.forEach((l) => l());
}
export const clearChat = () => set({ log: [], error: "" });
export async function send(text: string) {
  if (state.busy || !text) return;
  const owner = state.owner, log = [...state.log, { role: "user", content: text }];
  set({ log, busy: true, error: "" });
  const r: { reply?: string; error?: string } = await fetch("/api/ai", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ messages: log }) })
    .then((x) => x.json()).catch(() => ({ error: "Request failed. Please try again." }));
  if (state.owner !== owner) return;
  set(r.reply ? { log: [...log, { role: "assistant", content: r.reply }], busy: false } : { busy: false, error: r.error ?? "No reply." });
}
