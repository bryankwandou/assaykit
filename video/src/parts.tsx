import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { C, F, SETTLE } from "./brand";

/** Everything that arrives uses this. Rise plus fade, settling without bounce. */
export const Enter: React.FC<{
  at: number;
  children: React.ReactNode;
  rise?: number;
  style?: React.CSSProperties;
}> = ({ at, children, rise = 22, style }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - at, fps, config: SETTLE });
  return (
    <div
      style={{
        opacity: s,
        transform: `translateY(${(1 - s) * rise}px)`,
        ...style,
      }}
    >
      {children}
    </div>
  );
};

/** The ground every scene sits on. Never pure black — it flattens on projectors. */
export const Ground: React.FC<{ children: React.ReactNode; tint?: string }> = ({
  children,
  tint = C.graphite,
}) => (
  <AbsoluteFill
    style={{
      backgroundColor: tint,
      fontFamily: F.sans,
      color: C.bone,
      padding: 96,
      justifyContent: "center",
    }}
  >
    {children}
  </AbsoluteFill>
);

/**
 * The touchstone streak from the logo: three graduated diagonal strokes, which
 * is what a jeweller's streak test physically looks like. The middle stroke
 * carries the accent — that asymmetry is the recognisable part of the mark.
 */
export const Streak: React.FC<{ at: number; height?: number }> = ({ at, height = 64 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const heights = [0.46, 0.74, 1];
  return (
    <div style={{ display: "flex", gap: 9, alignItems: "flex-end", height }}>
      {heights.map((h, i) => {
        const s = spring({ frame: frame - at - i * 4, fps, config: SETTLE });
        return (
          <div
            key={i}
            style={{
              width: 8,
              height: h * height * s,
              borderRadius: 4,
              transform: "skewX(-16deg)",
              background: i === 1 ? C.assay : C.bone,
              opacity: i === 1 ? 1 : 0.28,
            }}
          />
        );
      })}
    </div>
  );
};

/** Small uppercase mono label. Used once per scene to say what is being shown. */
export const Eyebrow: React.FC<{ at: number; children: React.ReactNode }> = ({ at, children }) => (
  <Enter at={at} rise={10}>
    <div
      style={{
        fontFamily: F.mono,
        fontSize: 22,
        letterSpacing: "0.18em",
        textTransform: "uppercase",
        color: C.ash,
      }}
    >
      {children}
    </div>
  </Enter>
);

/**
 * A line of code or a filename. Monospaced because the brand rule is that
 * anything a reader might compare character by character must be.
 */
export const Mono: React.FC<{
  at: number;
  children: React.ReactNode;
  size?: number;
  color?: string;
}> = ({ at, children, size = 32, color = C.bone }) => (
  <Enter at={at}>
    <div style={{ fontFamily: F.mono, fontSize: size, color, lineHeight: 1.6 }}>{children}</div>
  </Enter>
);

/**
 * Typewriter by string slicing, never per-character opacity. Per-character
 * fades read as a shimmer; slicing reads as typing, which is what a terminal
 * actually does.
 */
export const Typed: React.FC<{
  at: number;
  text: string;
  cps?: number;
  size?: number;
  color?: string;
}> = ({ at, text, cps = 34, size = 32, color = C.bone }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const shown = Math.max(0, Math.floor(((frame - at) / fps) * cps));
  const caret = frame % 20 < 10 && shown < text.length;
  return (
    <div style={{ fontFamily: F.mono, fontSize: size, color, lineHeight: 1.6 }}>
      {text.slice(0, shown)}
      {caret ? <span style={{ color: C.assay }}>▍</span> : null}
    </div>
  );
};

/**
 * A finding row, styled the way the CLI prints one.
 *
 * The four-column layout is sized for a 1920px frame. At 1080 the title column
 * is narrow enough that it wraps into a ragged block beside the rule id, so the
 * vertical cut stacks instead: metadata on one line, title on the next. Same
 * information, and it still reads as terminal output.
 */
export const Finding: React.FC<{
  at: number;
  severity: string;
  id: string;
  title: string;
  stacked?: boolean;
}> = ({ at, severity, id, title, stacked = false }) => {
  const tone = severity === "critical" ? C.ember : C.assay;

  if (stacked) {
    return (
      <Enter at={at} rise={14}>
        <div style={{ fontFamily: F.mono, fontSize: 30, padding: "12px 0" }}>
          <div style={{ display: "flex", gap: 18 }}>
            <span style={{ color: tone }}>•</span>
            <span style={{ color: tone }}>{severity}</span>
            <span style={{ color: C.ash }}>{id}</span>
          </div>
          <div style={{ color: C.bone, paddingLeft: 36, marginTop: 4 }}>{title}</div>
        </div>
      </Enter>
    );
  }

  return (
    <Enter at={at} rise={14}>
      <div
        style={{
          display: "flex",
          gap: 20,
          alignItems: "baseline",
          fontFamily: F.mono,
          fontSize: 27,
          padding: "10px 0",
        }}
      >
        <span style={{ color: tone, width: 20 }}>•</span>
        <span style={{ color: tone, width: 150 }}>{severity}</span>
        <span style={{ color: C.ash, width: 190 }}>{id}</span>
        <span style={{ color: C.bone, flex: 1 }}>{title}</span>
      </div>
    </Enter>
  );
};

/** Counts up to a value, then holds. Tabular figures so digits do not shuffle. */
export const Counter: React.FC<{
  at: number;
  to: number;
  duration?: number;
  size?: number;
  color?: string;
  suffix?: string;
}> = ({ at, to, duration = 26, size = 150, color = C.bone, suffix = "" }) => {
  const frame = useCurrentFrame();
  const v = interpolate(frame, [at, at + duration], [0, to], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <span
      style={{
        fontFamily: F.mono,
        fontVariantNumeric: "tabular-nums",
        fontSize: size,
        letterSpacing: "-0.03em",
        color,
        lineHeight: 1,
      }}
    >
      {Math.round(v).toLocaleString("en-US")}
      {suffix}
    </span>
  );
};
