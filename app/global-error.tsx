"use client";
export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return <html><body style={{ background: "#1a1b1d", color: "#ece8e1", font: "16px system-ui", display: "grid", placeItems: "center", minHeight: "100vh" }}><div style={{ textAlign: "center" }}><h2>Something went wrong</h2><p>Please try again.</p><button onClick={() => reset()}>Try again</button></div></body></html>;
}
