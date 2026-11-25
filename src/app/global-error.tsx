"use client";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en" className="dark">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          background: "#000",
          color: "#fafafa",
          fontFamily: "system-ui, sans-serif",
          padding: 24,
          textAlign: "center",
        }}
      >
        <div>
          <p
            style={{
              fontFamily: "monospace",
              fontSize: 12,
              letterSpacing: ".08em",
              textTransform: "uppercase",
              opacity: 0.6,
            }}
          >
            TrueApply
          </p>
          <h1 style={{ fontSize: 24, margin: "8px 0 12px" }}>The app failed to load.</h1>
          <button
            type="button"
            onClick={reset}
            style={{
              height: 44,
              padding: "0 20px",
              borderRadius: 8,
              border: 0,
              background: "#fafafa",
              color: "#000",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Reload
          </button>
        </div>
      </body>
    </html>
  );
}
