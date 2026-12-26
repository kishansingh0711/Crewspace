"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import ScopeFields, { UnitSelect, type ScopeInit, type ScopeValue } from "./ScopeFields";
import { scopeLabel } from "@/lib/courses";
import { send } from "@/lib/xhr";
import DropZone from "./DropZone";
import UploadButton, { type UploadState } from "./UploadButton";
export default function UploadForm({ init, colleges }: { init: ScopeInit; colleges: string[] }) {
  const router = useRouter(), input = useRef<HTMLInputElement>(null), cancel = useRef<() => void>(() => {});
  const [file, setFile] = useState<File | null>(null), [state, setState] = useState<UploadState>("idle"), [progress, setProgress] = useState(0), [error, setError] = useState("");
  const [kind, setKind] = useState("NOTES"), [title, setTitle] = useState(""), [subject, setSubject] = useState("");
  const [scope, setScope] = useState<ScopeValue>({ college: init.college ?? "", course: init.course ?? "", branch: init.branch ?? "", sem: init.sem ?? 0, section: init.section ?? "" });
  const pick = (f?: File | null) => {
    if (!f) return;
    if (!f.name.toLowerCase().endsWith(".pdf")) return setError("Only PDF files are accepted.");
    if (f.size > 10 * 1024 * 1024) return setError("The PDF must be 10 MB or smaller.");
    setError(""); setFile(f);
  };
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (state !== "idle") return;
    if (!file) return setError("Choose a PDF file.");
    const data = new FormData(e.currentTarget);
    data.set("file", file);
    setState("uploading"); setProgress(0); setError("");
    const job = send("/api/library", data, setProgress);
    cancel.current = job.cancel;
    try {
      const xhr = await job.done;
      let r: { error?: string; status?: string };
      try { r = JSON.parse(xhr.responseText); } catch { r = { error: "Upload failed. Please try again." }; }
      if (r.error) { setState("idle"); return setError(r.error); }
      setState("done");
      setTimeout(() => { router.push("/library/mine?done=" + r.status); router.refresh(); }, 900);
    } catch (x) {
      setState("idle");
      if ((x as Error).message !== "aborted") setError("Upload failed. Please try again.");
    }
  };
  return (
    <form onSubmit={submit} className="lib-upload">
      <section className="card lib-form">
        <h2>Details</h2>
        <label>Type<select name="kind" value={kind} onChange={(e) => setKind(e.target.value)}><option value="NOTES">Notes</option><option value="PYQ">Previous year paper (PYQ)</option></select></label>
        <label>Title<input name="title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Unit 3: Normalization" maxLength={120} required /></label>
        <label>Subject name<input name="subject" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Database Management Systems" maxLength={80} required /></label>
        <label>Course code <span className="muted">(optional)</span><input name="code" placeholder="BCSC 1010" maxLength={20} /></label>
        <ScopeFields init={init} colleges={colleges} sectionOptional={kind === "PYQ"} onChange={setScope} />
        {kind === "PYQ" ? <label>Exam year<input name="examYear" inputMode="numeric" pattern="(19|20)[0-9]{2}" maxLength={4} placeholder="2025" required /></label> : <label>Syllabus unit<UnitSelect /></label>}
        <label>Topics covered<textarea name="topics" rows={3} maxLength={600} placeholder="Key topics in this PDF" /></label>
      </section>
      <section className="card lib-form">
        <h2>PDF document</h2>
        <DropZone file={file} hint="PDF only, up to 10 MB" progress={state === "idle" ? 0 : progress} busy={state !== "idle"} onPick={pick}>
          <button type="button" onClick={() => input.current?.click()}>{file ? "Choose another file" : "Choose PDF file"}</button>
          <input ref={input} type="file" accept="application/pdf" hidden onChange={(e) => pick(e.target.files?.[0])} />
        </DropZone>
        <div className="preview">
          <small className="muted">Preview</small>
          <small className="muted">{scope.course && scope.sem ? scopeLabel(scope) : "Course · Semester · Section"}</small>
          <b>{title || "Your title"}</b><span>{subject || "Subject name"}</span>
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        <UploadButton state={state} progress={progress} label="Submit for CR review" onCancel={() => cancel.current()} />
        <small className="muted">Uploads by the Admin, or by a CR for their own section, are published at once. Upload only notes you are allowed to share. <a href="/privacy" target="_blank"><u>Privacy and upload rules</u></a></small>
      </section>
    </form>
  );
}
