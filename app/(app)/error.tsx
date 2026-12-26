"use client";
import Figure from "@/components/Figure";
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div style={{ maxWidth: 460, margin: "12vh auto", padding: 24, textAlign: "center" }} className="card">
      <Figure name="Plug" label="An unplugged cable" />
      <h2 style={{ marginBottom: 8 }}>Something went wrong</h2>
      <p className="muted" style={{ marginBottom: 16 }}>That action did not finish. Your data is safe. Try again, or reload the page.</p>
      {process.env.NODE_ENV !== "production" && <details style={{ textAlign: "left", marginBottom: 14 }}><summary className="muted">Details</summary><pre style={{ whiteSpace: "pre-wrap", fontSize: 12, marginTop: 8 }}>{error.message}{error.digest ? `\nRef: ${error.digest}` : ""}</pre></details>}
      <div className="row" style={{ justifyContent: "center" }}><button className="primary" onClick={() => reset()}>Try again</button><button onClick={() => (location.href = "/")}>Go to dashboard</button></div>
    </div>
  );
}
