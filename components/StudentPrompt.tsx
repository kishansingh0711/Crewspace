"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { StudentForm } from "./ProfileForms";
// Asked once after login. It can be skipped and filled in later.
export default function StudentPrompt({ userId, colleges }: { userId: string; colleges: string[] }) {
  const [open, setOpen] = useState(false), path = usePathname(), key = "crew-skip-profile-" + userId;
  useEffect(() => { try { setOpen(!localStorage.getItem(key) && !localStorage.getItem("crew-skip-profile")); } catch { setOpen(true); } }, [key]);
  if (!open || path === "/library/profile") return null;
  const skip = () => { try { localStorage.setItem(key, "1"); } catch { /* storage blocked */ } setOpen(false); };
  return (
    <div className="confirm-back" role="dialog" aria-modal="true" aria-label="Set up your student profile">
      <div className="confirm-box prompt-box">
        <h3>Set up your student profile</h3>
        <p className="muted">We use it to show the notes for your course first.</p>
        <StudentForm init={{ college: "GLA University" }} colleges={colleges} rollNo="" />
        <button type="button" onClick={skip}>Skip for now</button>
      </div>
    </div>
  );
}
