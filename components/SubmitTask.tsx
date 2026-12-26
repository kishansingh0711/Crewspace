"use client";
import { useActionState } from "react";
import { submitTask } from "@/app/actions";
export default function SubmitTask({ taskId, again }: { taskId: string; again: boolean }) {
  const [msg, run, busy] = useActionState(submitTask, "");
  return (
    <form action={run} className="stack">
      <input type="hidden" name="taskId" value={taskId} />
      <label>Files <small className="muted">(optional, up to 5, 20 MB total)</small><input type="file" name="files" multiple /></label>
      <label>Note for your leader<textarea name="note" placeholder="What did you finish? Anything to check?" maxLength={1000} /></label>
      <div className="row"><button className="primary" disabled={busy}>{busy ? "Submitting..." : again ? "Submit again" : "Submit for approval"}</button><span role="status" className="muted">{msg}</span></div>
    </form>
  );
}
