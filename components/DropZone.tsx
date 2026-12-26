"use client";
// Drag and drop area with a tray that opens for the file and a paper that drops into it.
import { useState } from "react";

export default function DropZone({ file, hint, progress, busy, onPick, children }: { file: File | null; hint: string; progress: number; busy: boolean; onPick: (f: File) => void; children: React.ReactNode }) {
  const [over, setOver] = useState(false);
  return (
    <div className={"drop" + (over ? " over" : "") + (file ? " has" : "") + (busy ? " busy" : "")}
      onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(false); }}
      onDrop={(e) => { e.preventDefault(); setOver(false); const f = e.dataTransfer.files[0]; if (f) onPick(f); }}>
      <div className="tray" aria-hidden>
        <span key={file ? file.name + file.size : "empty"} className="sheet">
          <i style={{ transform: `scaleY(${progress})` }} />
          <b>{file ? (file.name.split(".").pop() || "file").slice(0, 4).toUpperCase() : ""}</b>
        </span>
        <span className="pocket" />
      </div>
      <b className="drop-name">{file ? file.name : "Drop your file here"}</b>
      <span className="muted">{file ? (file.size < 1048576 ? Math.max(1, Math.round(file.size / 1024)) + " KB" : (file.size / 1048576).toFixed(2) + " MB") : hint}</span>
      {children}
    </div>
  );
}
