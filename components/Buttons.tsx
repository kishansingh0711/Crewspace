"use client";
import Link from "next/link";
export function PopButton({ href, children }: { href: string; children: React.ReactNode }) {
  return <Link href={href} className="pop">{children}</Link>;
}
export function GenerateButton({ isGenerating = false, hue, ...rest }: { isGenerating?: boolean; hue?: number } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const label = isGenerating ? "Generating" : "Generate";
  return (
    <button {...rest} type={rest.type ?? "submit"} disabled={rest.disabled || isGenerating} aria-busy={isGenerating} className={"gen" + (isGenerating ? " busy" : "")} style={hue === undefined ? undefined : ({ "--gen": `hsl(${hue} 55% 55%)` } as React.CSSProperties)}>
      <svg className="spark" width="16" height="16" viewBox="0 0 24 24" aria-hidden><path fill="currentColor" d="M12 2l2.4 6.6L21 11l-6.6 2.4L12 20l-2.4-6.6L3 11l6.6-2.4z" /></svg>
      <span aria-label={label}>{[...label].map((c, i) => <span key={i} aria-hidden style={{ animationDelay: `${i * 70}ms` }}>{c}</span>)}</span>
    </button>
  );
}
