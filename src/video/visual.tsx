// Visual language shared by the video scenes and the share cards: dark grainy charcoal, big blurred iridescent
// shapes, wide heavy type and pastel accents (inspired by Spotify Wrapped's look; no assets are copied).
import React from "react";
import { useCurrentFrame } from "remotion";
import { charcoal, display, font } from "./theme";

export type Palette = { main: string; a: string; b: string; c: string };

// One palette per section. `main` colours the headings; a/b/c tint the blurred shapes.
export const palettes = {
  lime: { main: "#c8f07a", a: "#7cf2b6", b: "#8f7bff", c: "#ffb36b" },
  lilac: { main: "#a9a4ff", a: "#6f8bff", b: "#ff7fd1", c: "#7ff0e0" },
  coral: { main: "#ff9f93", a: "#ff6f91", b: "#ffd06b", c: "#9b7bff" },
  sky: { main: "#8fd9ff", a: "#5fa2ff", b: "#9af0c0", c: "#d089ff" },
  sun: { main: "#ffd978", a: "#ff9f6b", b: "#ff7fb0", c: "#7fd8ff" },
} satisfies Record<string, Palette>;

// ---------- background ----------
const grainSvg = `<svg xmlns='http://www.w3.org/2000/svg' width='360' height='360'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.9 0'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>`;
const grainUrl = `url("data:image/svg+xml;utf8,${encodeURIComponent(grainSvg)}")`;

/** Film grain over everything: a tiled noise texture, blended softly. */
export const Grain: React.FC<{ opacity?: number }> = ({ opacity = 0.22 }) => (
  <div style={{ position: "absolute", inset: 0, backgroundImage: grainUrl, backgroundSize: "360px 360px", opacity, mixBlendMode: "overlay", pointerEvents: "none" }} />
);

/** A glowing iridescent ring (conic gradient with a hole), blurred: the "arc" shapes of the Wrapped backgrounds. */
const Ring: React.FC<{ x: number; y: number; size: number; thick: number; rot: number; p: Palette; blur?: number; opacity?: number }> = ({ x, y, size, thick, rot, p, blur = 18, opacity = 0.9 }) => (
  <div
    style={{
      position: "absolute",
      left: x - size / 2,
      top: y - size / 2,
      width: size,
      height: size,
      borderRadius: "50%",
      background: `conic-gradient(from ${rot}deg, ${p.a}, ${p.b}, ${p.c}, ${p.main}, ${p.a})`,
      WebkitMask: `radial-gradient(closest-side, transparent ${((size / 2 - thick) / (size / 2)) * 100}%, #000 ${((size / 2 - thick) / (size / 2)) * 100 + 1}%)`,
      mask: `radial-gradient(closest-side, transparent ${((size / 2 - thick) / (size / 2)) * 100}%, #000 ${((size / 2 - thick) / (size / 2)) * 100 + 1}%)`,
      filter: `blur(${blur}px)`,
      opacity,
    }}
  />
);

const Blob: React.FC<{ x: number; y: number; w: number; h: number; c1: string; c2: string; rot?: number; blur?: number; opacity?: number }> = ({ x, y, w, h, c1, c2, rot = 0, blur = 60, opacity = 1 }) => (
  <div
    style={{
      position: "absolute",
      left: x - w / 2,
      top: y - h / 2,
      width: w,
      height: h,
      borderRadius: "50%",
      background: `linear-gradient(${135 + rot}deg, ${c1}, ${c2})`,
      transform: `rotate(${rot}deg)`,
      filter: `blur(${blur}px)`,
      opacity,
    }}
  />
);

/** A soft light streak, like the rays at the edges of the Wrapped screens. */
const Streak: React.FC<{ x: number; y: number; len: number; rot: number; c: string; opacity?: number }> = ({ x, y, len, rot, c, opacity = 0.55 }) => (
  <div style={{ position: "absolute", left: x - len / 2, top: y - 12, width: len, height: 24, borderRadius: 12, background: `linear-gradient(90deg, transparent, ${c}, transparent)`, transform: `rotate(${rot}deg)`, filter: "blur(10px)", opacity }} />
);

/**
 * The scene background. `v` picks one of four arrangements of rings, blobs and streaks so consecutive scenes do not look
 * alike; everything drifts slowly with the frame so the screen never feels frozen.
 */
export const Backdrop: React.FC<{ p: Palette; v?: number }> = ({ p, v = 0 }) => {
  const f = useCurrentFrame();
  const dx = Math.sin(f / 48) * 26;
  const dy = Math.cos(f / 57) * 30;
  const r = f * 0.35;
  const layouts: React.ReactNode[] = [
    <>
      <Ring x={980 + dx} y={260 + dy} size={760} thick={120} rot={r} p={p} />
      <Blob x={60 - dx} y={1560} w={760} h={560} c1={p.b} c2={p.a} rot={20} />
      <Streak x={930} y={1390} len={640} rot={-32} c={p.c} />
    </>,
    <>
      <Blob x={920 + dx} y={420} w={720} h={900} c1={p.a} c2={p.b} rot={-25 + r / 6} />
      <Ring x={110 - dx} y={1560 + dy} size={620} thick={95} rot={-r} p={p} />
      <Streak x={200} y={260} len={620} rot={28} c={p.main} opacity={0.4} />
    </>,
    <>
      <Ring x={140 + dx} y={330} size={520} thick={80} rot={r} p={p} blur={14} />
      <Ring x={1000 - dx} y={1380 + dy} size={900} thick={150} rot={-r * 0.8} p={p} blur={22} />
      <Blob x={540} y={1800} w={900} h={380} c1={p.c} c2={p.b} rot={-8} blur={80} opacity={0.6} />
    </>,
    <>
      <Blob x={160} y={230 + dy} w={640} h={640} c1={p.b} c2={p.c} rot={40 + r / 5} />
      <Blob x={980 + dx} y={1500} w={800} h={700} c1={p.a} c2={p.main} rot={-30} opacity={0.7} />
      <Streak x={880} y={330} len={700} rot={38} c={p.a} />
      <Streak x={260} y={1700} len={560} rot={-24} c={p.main} opacity={0.4} />
    </>,
  ];
  return (
    <div style={{ position: "absolute", inset: 0, background: charcoal, overflow: "hidden" }}>
      {layouts[v % layouts.length]}
      <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse at 50% 55%, rgba(23,23,26,0.6) 0%, rgba(23,23,26,0) 80%)" }} />
      <Grain />
    </div>
  );
};

// ---------- type ----------
/** Wide heavy display text (Unbounded). Numbers and headings. */
export const Display: React.FC<{ children: React.ReactNode; size: number; color?: string; weight?: number; style?: React.CSSProperties }> = ({ children, size, color = "#fff", weight = 800, style }) => (
  <div style={{ fontFamily: display, fontWeight: weight, fontSize: size, lineHeight: 1.04, letterSpacing: -size / 40, color, ...style }}>{children}</div>
);

/** Body line with the key words highlighted: pass `<b>` children. */
export const Body: React.FC<{ children: React.ReactNode; size?: number; style?: React.CSSProperties }> = ({ children, size = 44, style }) => (
  <div style={{ fontFamily: font, fontWeight: 400, fontSize: size, lineHeight: 1.4, color: "rgba(255,255,255,0.94)", textShadow: "0 2px 16px rgba(10,10,12,0.85), 0 0 3px rgba(10,10,12,0.6)", ...style }}>{children}</div>
);

/** Four-point sparkle, as on the collectible cards. */
export const Sparkle: React.FC<{ x: number; y: number; size: number; c?: string; rot?: number }> = ({ x, y, size, c = "#fff", rot = 0 }) => (
  <svg width={size} height={size} viewBox="-50 -50 100 100" style={{ position: "absolute", left: x - size / 2, top: y - size / 2, transform: `rotate(${rot}deg)`, overflow: "visible" }}>
    <path d="M0 -50 C4 -14 14 -4 50 0 C14 4 4 14 0 50 C-4 14 -14 4 -50 0 C-14 -4 -4 -14 0 -50Z" fill={c} />
  </svg>
);

/** Largest font size that keeps `chars` characters of the display font inside `width` px (Unbounded is ~0.82 em wide). */
export const fitDisplay = (chars: number, max: number, width = 920) => Math.min(max, Math.floor(width / (0.82 * Math.max(chars, 1))));
