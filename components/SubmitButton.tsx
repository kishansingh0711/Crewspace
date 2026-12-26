"use client";
import { useFormStatus } from "react-dom";
/** A form button that shows it is working, so it is not clicked twice. */
export default function SubmitButton({ children, busy = "Please wait...", className, pressed }: { children: React.ReactNode; busy?: string; className?: string; pressed?: boolean }) {
  const { pending } = useFormStatus();
  return <button className={className} disabled={pending} aria-busy={pending} aria-pressed={pressed}>{pending ? busy : children}</button>;
}
