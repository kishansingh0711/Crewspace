import type { CSSProperties } from "react";
export default function RollText({ children }: { children: string }) {
  return (
    <span className="roll" aria-label={children}>
      {[...children].map((c, i) => <span key={i} className="rc" aria-hidden style={{ "--i": i } as CSSProperties}><span data-c={c === " " ? "\u00a0" : c}>{c === " " ? "\u00a0" : c}</span></span>)}
    </span>
  );
}
