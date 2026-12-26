"use client";
// Upload form for the Files page. Without JavaScript it still posts like a normal form.
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { send } from "@/lib/xhr";
import DropZone from "./DropZone";
import UploadButton, { type UploadState } from "./UploadButton";

export default function FilesUpload() {
  const router = useRouter(), input = useRef<HTMLInputElement>(null), cancel = useRef<() => void>(() => {});
  const [file, setFile] = useState<File | null>(null), [state, setState] = useState<UploadState>("idle"), [progress, setProgress] = useState(0), [error, setError] = useState("");

  const drop = (f: File) => {
    const list = new DataTransfer();
    list.items.add(f);
    input.current!.files = list.files;
    setFile(f); setError("");
  };
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (state !== "idle") return;
    const form = e.currentTarget, data = new FormData(form);
    setError(""); setProgress(0); setState("uploading");
    const job = send("/api/files", data, setProgress);
    cancel.current = job.cancel;
    try {
      const xhr = await job.done;
      // The route answers with a redirect back to /files, with ?error=... when something went wrong.
      const landed = new URL(xhr.responseURL || location.href);
      if (landed.pathname !== "/files" || xhr.status >= 400) { setState("idle"); return setError("Upload failed. Please try again."); }
      if (landed.search) { setState("idle"); router.replace("/files" + landed.search); return; }
      setState("done");
      setTimeout(() => { form.reset(); setFile(null); setState("idle"); router.replace("/files"); router.refresh(); }, 900);
    } catch (x) {
      setState("idle");
      if ((x as Error).message !== "aborted") setError("Upload failed. Check your connection and try again.");
    }
  };

  return (
    <form action="/api/files" method="post" encType="multipart/form-data" className="files-up card" onSubmit={submit}>
      <DropZone file={file} hint="Any file, up to 10 MB" progress={state === "idle" ? 0 : progress} busy={state !== "idle"} onPick={drop}>
        <input ref={input} type="file" name="file" required aria-label="File" onChange={(e) => { setFile(e.target.files?.[0] ?? null); setError(""); }} />
      </DropZone>
      <UploadButton state={state} progress={progress} label="Upload (max 10 MB)" onCancel={() => cancel.current()} />
      {error && <p className="error" role="alert">{error}</p>}
    </form>
  );
}
