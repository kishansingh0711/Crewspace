"use client";
// Labelled quick bar. The highlight slides to the page you are on.
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import Icon from "./Icon";
export interface DockItem { title: string; label?: string; icon: string; href?: string; onClick?: () => void }
export default function GlassDock({ items, activeHref }: { items: DockItem[]; activeHref?: string }) {
  const router = useRouter();
  const go = (it: DockItem) => { if (it.onClick) it.onClick(); else if (it.href) router.push(it.href); };
  return (
    <nav className="gdock-wrap" aria-label="Quick dock">
      <div className="gdock">
        {items.map((it) => {
          const on = !!activeHref && it.href === activeHref;
          return (
            <button key={it.title} type="button" className="gdock-item" aria-label={it.title} aria-current={on ? "page" : undefined} onClick={() => go(it)}>
              {on && <motion.span layoutId="dock-pill" className="nav-pill" style={{ borderRadius: 13 }} transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
              <Icon name={it.icon} size={20} />
              <span>{it.label ?? it.title}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
