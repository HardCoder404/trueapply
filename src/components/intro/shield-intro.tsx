import type { CSSProperties } from "react";

import { siteConfig } from "@/lib/constants";

import { introScript } from "./intro-script";

// The entry intro: a candidate half and a company half of a shield meet,
// get a tick, and the shield becomes the dot of the logo, which then flies
// into the header. Hidden unless the inline script decides to play it.

const SHIELD = "M16 1L30 6V18C30 28 23 34 16 37C9 34 2 28 2 18V6Z";
const INNER =
  "M16 4.3L27.3 8.3V18C27.3 26.3 21.5 31.3 16 33.8C10.5 31.3 4.7 26.3 4.7 18V8.3Z";
const GLOSS = "M16 1L30 6V12.5C22 14.5 10 12.5 2 16.5V6Z";

function PersonGlyph() {
  return (
    <>
      <circle cx="12" cy="8.5" r="4" fill="#fff" />
      <path d="M4.5 20.5a7.5 7.5 0 0 1 15 0z" fill="#fff" />
    </>
  );
}

function BuildingGlyph() {
  return (
    <>
      <path
        d="M5 21V5.5L13 3v18M13 9.5h6V21M3 21h18"
        fill="none"
        stroke="#fff"
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path
        d="M8.2 8h1.6M8.2 12h1.6M8.2 16h1.6M15.6 13h1M15.6 17h1"
        stroke="#fff"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </>
  );
}

function Half({ side }: { side: "l" | "r" }) {
  const me = side === "l";
  const id = `intro-${side}`;
  return (
    <div className={`intro-shield intro-half-${side}`}>
      <svg viewBox="0 0 32 38">
        <defs>
          <linearGradient
            id={`${id}-fill`}
            x1={me ? 0 : 1}
            y1="0"
            x2={me ? 0.6 : 0.4}
            y2="1"
          >
            <stop offset="0" stopColor={me ? "#b59dff" : "#9dbcff"} />
            <stop offset=".45" stopColor={me ? "#7b61f0" : "#4f7cff"} />
            <stop offset="1" stopColor={me ? "#4b36c9" : "#2546c2"} />
          </linearGradient>
          <linearGradient id={`${id}-gloss`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity=".6" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <clipPath id={`${id}-clip`}>
            <path d={SHIELD} />
          </clipPath>
        </defs>
        <path d={SHIELD} fill={`url(#${id}-fill)`} />
        <path
          d={GLOSS}
          fill={`url(#${id}-gloss)`}
          opacity=".55"
          clipPath={`url(#${id}-clip)`}
        />
        <path d={INNER} fill="none" stroke="#fff" strokeOpacity=".38" strokeWidth=".55" />
        <g
          className="intro-glyph"
          transform={`translate(${me ? 3.6 : 17.6} 11.6) scale(.45)`}
          opacity=".95"
        >
          {me ? <PersonGlyph /> : <BuildingGlyph />}
        </g>
      </svg>
    </div>
  );
}

function Chip({ side }: { side: "l" | "r" }) {
  const me = side === "l";
  return (
    <span className={`intro-chip intro-chip-${side}`}>
      <i>
        <svg viewBox="0 0 24 24">{me ? <PersonGlyph /> : <BuildingGlyph />}</svg>
      </i>
      {me ? "Candidate" : "Company"}
    </span>
  );
}

// Fixed spray of sparks along the seam, seven at each of three heights.
const sparkColors = ["#ffffff", "#b59dff", "#9dbcff"];
const sparks = [-0.32, 0, 0.32].flatMap((height, row) =>
  Array.from({ length: 7 }, (_, i) => {
    const wobble = Math.abs(Math.sin((row + 1) * 12.9898 + i * 78.233));
    return {
      height,
      angle: (i / 7) * Math.PI * 2 + wobble * 0.5 + row,
      reach: 0.7 + wobble * 0.9,
      size: 0.05 + ((i * 37 + row * 11) % 10) / 200,
      time: 700 + Math.round(wobble * 300),
      color: sparkColors[i % 3],
    };
  }),
);

export function ShieldIntro() {
  return (
    <>
      <div id="intro" className="intro" aria-hidden="true">
        <div className="intro-bg" />
        <div className="intro-fx">
          <i className="intro-aura" />
          <i className="intro-rays" />
          <i className="intro-streak intro-streak-l" />
          <i className="intro-streak intro-streak-r" />
          <Chip side="l" />
          <Chip side="r" />
          <i className="intro-ring" />
          <i className="intro-ring intro-ring-blue" />
          <Half side="l" />
          <Half side="r" />
          <div className="intro-shield intro-top">
            <svg viewBox="0 0 32 38">
              <defs>
                <clipPath id="intro-top-clip">
                  <path d={SHIELD} />
                </clipPath>
                <linearGradient id="intro-top-sheen" x1="0" x2="1">
                  <stop offset="0" stopColor="#fff" stopOpacity="0" />
                  <stop offset=".5" stopColor="#fff" stopOpacity=".6" />
                  <stop offset="1" stopColor="#fff" stopOpacity="0" />
                </linearGradient>
              </defs>
              <g clipPath="url(#intro-top-clip)">
                <g transform="rotate(20 16 19)">
                  <rect
                    className="intro-sheen"
                    x="-16"
                    y="-8"
                    width="9"
                    height="56"
                    fill="url(#intro-top-sheen)"
                  />
                </g>
              </g>
              <path className="intro-seam" d="M16 1.5V36.5" pathLength={1} />
              <path className="intro-tick" d="M9.5 19.5l4.6 4.6 8.6-9.4" pathLength={1} />
            </svg>
          </div>
          {sparks.map((spark, i) => (
            <i
              key={i}
              className="intro-spark"
              data-a={spark.angle.toFixed(3)}
              data-r={spark.reach.toFixed(3)}
              data-t={spark.time}
              style={
                {
                  "--y": spark.height,
                  "--z": spark.size.toFixed(3),
                  "--c": spark.color,
                } as CSSProperties
              }
            />
          ))}
        </div>
        <div className="intro-wm">
          <span className="intro-dot" />
          {[...siteConfig.name].map((letter, i) => (
            <span key={i} className="intro-ch">
              {letter}
            </span>
          ))}
          <span className="intro-tag">{siteConfig.tagline}</span>
        </div>
      </div>
      <script dangerouslySetInnerHTML={{ __html: introScript }} />
    </>
  );
}
