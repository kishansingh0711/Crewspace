"use client";
// Interactive isometric figures from @lucasmarkes/hairline (MIT), coloured by our tokens.
// The library is loaded only when a figure is actually on screen, so pages stay light.
import { useEffect, useState, type ComponentType } from "react";

export type FigureName = "Riffle" | "Branches" | "Drawer" | "Hub" | "Dish" | "Router" | "Plug" | "Exploded" | "Lockers";
type Props = { play?: boolean; "aria-label"?: string };

export default function Figure({ name, label, play = false }: { name: FigureName; label: string; play?: boolean }) {
  const [F, setF] = useState<ComponentType<Props> | null>(null);
  useEffect(() => {
    let on = true;
    import("@lucasmarkes/hairline/react").then((m) => { if (on) setF(() => m[name] as ComponentType<Props>); }).catch(() => {});
    return () => { on = false; };
  }, [name]);
  return <div className="fig">{F && <F aria-label={label} play={play && document.documentElement.dataset.motion !== "off"} />}</div>;
}

/** Empty state: one figure and one line that says what to do. */
export function Empty({ figure, label, children }: { figure: FigureName; label: string; children: React.ReactNode }) {
  return (
    <div className="empty has-fig">
      <Figure name={figure} label={label} />
      <p>{children}</p>
    </div>
  );
}
