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

// Black and white Open Graph card shared by every public page.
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
        background: "#000",
        color: "#fafafa",
        fontFamily: "sans-serif",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        <div style={{ display: "flex", flexWrap: "wrap", width: 28, height: 28 }}>
          <div style={{ width: 14, height: 14, background: "#fafafa" }} />
          <div style={{ width: 14, height: 14, background: "#3f3f3f" }} />
          <div style={{ width: 14, height: 14, background: "#3f3f3f" }} />
          <div style={{ width: 14, height: 14, background: "#fafafa" }} />
        </div>
        <span style={{ fontSize: 28, fontWeight: 700 }}>{siteConfig.name}</span>
        <span
          style={{
            fontSize: 22,
            color: "#737373",
            letterSpacing: 2,
            textTransform: "uppercase",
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
            maxWidth: stat ? 760 : 1000,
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
            <div key={line} style={{ marginTop: 18, fontSize: 30, color: "#a3a3a3" }}>
              {line}
            </div>
          ))}
        </div>
        {stat && (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "flex-end",
              border: "2px solid #262626",
              borderRadius: 24,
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
                color: "#a3a3a3",
                letterSpacing: 2,
                textTransform: "uppercase",
              }}
            >
              {stat.label}
            </div>
          </div>
        )}
      </div>
    </div>,
    ogSize,
  );
}
