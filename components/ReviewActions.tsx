"use client";
import { useState } from "react";
import { reviewTask } from "@/app/actions";
export default function ReviewActions({ id }: { id: string }) {
  const [rej, setRej] = useState(false), [busy, setBusy] = useState(false);
  const go = (f: FormData) => { setBusy(true); return reviewTask(f).finally(() => setBusy(false)); };
  return (
    <form action={go} className="stack">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="decision" value={rej ? "reject" : "approve"} />
      {rej && <input name="note" placeholder="What needs to change? (required)" aria-label="Reason" required autoFocus />}
      <div className="row" style={{ marginBottom: 0 }}>
        {!rej && <button key="ok" type="submit" className="primary" disabled={busy}>Approve</button>}
        {rej ? <><button key="back" type="submit" className="danger" disabled={busy}>Send back</button><button type="button" className="ghost" onClick={() => setRej(false)}>Cancel</button></> : <button type="button" onClick={() => setRej(true)}>Request changes</button>}
      </div>
    </form>
  );
}
