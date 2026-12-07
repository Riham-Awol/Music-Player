"use client";

export default function GlobalError({ reset }) {
  return (
    <html lang="en">
      <body style={{ background: "#101014", color: "#fff", fontFamily: "system-ui, sans-serif", display: "grid", placeItems: "center", minHeight: "100vh", margin: 0 }}>
        <div style={{ textAlign: "center" }}>
          <h1>Melody hit a wrong note</h1>
          <p style={{ color: "#a1a1aa" }}>An unexpected error occurred.</p>
          <button onClick={() => reset()} style={{ marginTop: 16, padding: "10px 20px", borderRadius: 999, border: 0, background: "#a855f7", color: "#fff", fontWeight: 600, cursor: "pointer" }}>
            Reload
          </button>
        </div>
      </body>
    </html>
  );
}
