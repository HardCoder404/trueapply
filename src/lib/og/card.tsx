import { ImageResponse } from "next/og";

import { siteConfig } from "@/lib/constants";

export const ogSize = { width: 1200, height: 630 };
export const ogContentType = "image/png";

type OgCardProps = {
  eyebrow: string;
  title: string;
  lines?: string[];
  stat?: { label: string; value: string };
};

const gradient = "linear-gradient(92deg, #4f7cff 0%, #b06bf7 100%)";

// White Open Graph card with the brand gradient, shared by every public page.
export function ogCard({ eyebrow, title, lines = [], stat }: OgCardProps) {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 72,
        background: "#ffffff",
        color: "#0d0d14",
        fontFamily: "sans-serif",
        position: "relative",
      }}
    >
      <div
        style={{
          position: "absolute",
          top: -260,
          right: -200,
          width: 720,
          height: 720,
          borderRadius: 9999,
          background:
            "radial-gradient(circle at center, rgba(176,107,247,0.32) 0%, rgba(111,140,255,0.18) 45%, rgba(255,255,255,0) 72%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          bottom: -300,
          left: -220,
          width: 680,
          height: 680,
          borderRadius: 9999,
          background:
            "radial-gradient(circle at center, rgba(255,154,213,0.3) 0%, rgba(255,179,107,0.14) 45%, rgba(255,255,255,0) 72%)",
        }}
      />

      <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
        <span style={{ fontSize: 34, fontWeight: 700, letterSpacing: -1 }}>
          .{siteConfig.name}
        </span>
        <span
          style={{
            fontSize: 20,
            fontWeight: 600,
            color: "#5a4ad9",
            background: "#efecff",
            padding: "8px 18px",
            borderRadius: 999,
          }}
        >
          {eyebrow}
        </span>
      </div>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-end",
          gap: 48,
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            maxWidth: stat ? 740 : 1000,
          }}
        >
          <div
            style={{
              fontSize: title.length > 40 ? 56 : 72,
              fontWeight: 700,
              lineHeight: 1.05,
              letterSpacing: -2,
            }}
          >
            {title}
          </div>
          {lines.map((line) => (
            <div key={line} style={{ marginTop: 18, fontSize: 30, color: "#5f6075" }}>
              {line}
            </div>
          ))}
        </div>
        {stat && (
          <div
            style={{
              display: "flex",
              padding: 3,
              borderRadius: 30,
              background: gradient,
            }}
          >
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "flex-end",
                background: "#ffffff",
                borderRadius: 27,
                padding: "28px 36px",
              }}
            >
              <div style={{ fontSize: 96, fontWeight: 700, lineHeight: 1 }}>
                {stat.value}
              </div>
              <div
                style={{
                  marginTop: 10,
                  fontSize: 22,
                  fontWeight: 600,
                  color: "#5f6075",
                  letterSpacing: 1,
                  textTransform: "uppercase",
                }}
              >
                {stat.label}
              </div>
            </div>
          </div>
        )}
      </div>

      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: 14,
          background: gradient,
        }}
      />
    </div>,
    ogSize,
  );
}
