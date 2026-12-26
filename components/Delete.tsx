"use client";
import { useState } from "react";
import { createPortal } from "react-dom";
import { remove } from "@/app/actions";
const LABEL: Record<string, string> = { task: "task", project: "project", event: "event", view: "saved view", notification: "notification", meeting: "meeting", file: "file", goal: "goal", note: "note" };
// A styled confirmation box instead of the browser's own pop-up (which shows the site address).
export default function Delete({ kind, id }: { kind: string; id: string }) {
  const [open, setOpen] = useState(false), [busy, setBusy] = useState(false);
  const what = LABEL[kind] ?? "item";
  return (
    <>
      <button type="button" aria-label="Delete" className="danger" onClick={() => setOpen(true)}>Delete</button>
      {open && createPortal(
        <div role="dialog" aria-modal="true" aria-label={`Delete ${what}`} className="confirm-back" onClick={() => !busy && setOpen(false)}>
          <div className="confirm-box" onClick={(e) => e.stopPropagation()}>
            <h3>Delete this {what}?</h3>
            <p className="muted">This cannot be undone.</p>
            <form action={async (f) => { setBusy(true); try { await remove(f); } finally { setBusy(false); setOpen(false); } }} className="row" style={{ justifyContent: "flex-end", marginBottom: 0 }}>
              <input type="hidden" name="kind" value={kind} /><input type="hidden" name="id" value={id} />
              <button type="button" onClick={() => setOpen(false)} disabled={busy} autoFocus>Cancel</button>
              <button className="danger solid" disabled={busy}>{busy ? "Deleting..." : "Delete"}</button>
            </form>
          </div>
        </div>, document.body
      )}
    </>
  );
}
