"use client";
import { useActionState } from "react";
import { applyCr, assignCr, reportDoc, saveStudentProfile } from "@/app/library-actions";
import ScopeFields, { type ScopeInit } from "./ScopeFields";

export function StudentForm({ init, colleges, rollNo }: { init: ScopeInit; colleges: string[]; rollNo: string }) {
  const [msg, action, busy] = useActionState(saveStudentProfile, "");
  return (
    <form action={action} className="lib-form">
      <ScopeFields init={init} colleges={colleges} />
      <label>Roll number <span className="muted">(needed to become a CR)</span><input name="rollNo" defaultValue={rollNo} maxLength={30} /></label>
      <p className="muted" role="status">{msg}</p>
      <button className="primary" disabled={busy}>{busy ? "Saving..." : "Save profile"}</button>
    </form>
  );
}
export function ApplyCr() {
  const [msg, action, busy] = useActionState(applyCr, "");
  return <form action={action}><button disabled={busy}>Apply as CR</button><p className="muted" role="status">{msg}</p></form>;
}
export function AssignCr({ colleges }: { colleges: string[] }) {
  const [msg, action, busy] = useActionState(assignCr, "");
  return (
    <form action={action} className="lib-form">
      <label>Student email<input name="email" type="email" required /></label>
      <ScopeFields colleges={colleges} />
      <p className="muted" role="status">{msg}</p>
      <button className="primary" disabled={busy}>Assign CR</button>
    </form>
  );
}
export function ReportForm({ id }: { id: string }) {
  const [msg, action, busy] = useActionState(reportDoc, "");
  return (
    <form action={action} className="row">
      <input type="hidden" name="id" value={id} />
      <input name="reason" placeholder="What is wrong with this file?" aria-label="Report reason" required style={{ flex: 1, minWidth: 180 }} />
      <button disabled={busy}>Report</button>
      <p className="muted" role="status" style={{ width: "100%" }}>{msg}</p>
    </form>
  );
}
