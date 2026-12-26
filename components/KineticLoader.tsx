export default function KineticLoader({ text }: { text: string }) {
  return <span className="kl" role="status" aria-label={text}>{[...text].map((c, i) => <span key={i} aria-hidden style={{ animationDelay: `${i * 60}ms` }}>{c === " " ? "\u00a0" : c}</span>)}</span>;
}
