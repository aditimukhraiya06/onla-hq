"use client";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="card center" style={{ marginTop: 40 }}>
      <div style={{ fontSize: "2.5rem" }}>🫖</div>
      <h1>This page hit a snag</h1>
      <p className="muted">{error.message || "Unknown error"}{error.digest ? ` (code ${error.digest})` : ""}</p>
      <button onClick={reset}>Try again</button>
    </div>
  );
}
