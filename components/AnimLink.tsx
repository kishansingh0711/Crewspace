import Link from "next/link";
export default function AnimLink({ href, variant = 1, children }: { href: string; variant?: 0 | 1 | 2 | 3 | 4 | 5; children: React.ReactNode }) {
  const ext = /^https?:/.test(href);
  return ext ? <a href={href} className={`lk lk${variant}`} target="_blank" rel="noopener noreferrer">{children}</a> : <Link href={href} className={`lk lk${variant}`}>{children}</Link>;
}
