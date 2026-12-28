// Drawing on screen, the way a presenter marks up a video: circles, boxes, arrows, underlines,
// highlighter strokes, ticks, crosses, a spotlight, and handwritten labels. Each is drawn stroke by
// stroke with a pen riding the tip. style "sketch" = hand drawn (rough.js), "clean" = perfect shapes.
// Also the whiteboard scene: nodes, arrows, handwriting and pictures sketched one by one with the voice.
// Method for the pen on the tip, pen lifts, linear pen speed and picture sketching follows
// iart-ai/explainer-video-skills whiteboard-animation (MIT) and the image-to-sketch idea of
// yangagent/whiteboard-animation-skill; code and pen art are our own.
import React, { useMemo } from "react";
import rough from "roughjs";
import { interpolate, staticFile } from "remotion";
import { getLength, getPointAtLength } from "@remotion/paths";
import { loadFont } from "@remotion/google-fonts/Caveat";
import { FONT_AR } from "./motion/theme";

const { fontFamily: CAVEAT } = loadFont("normal", { weights: ["600", "700"] });
export const HAND = `${CAVEAT}, ${FONT_AR}, 'Segoe Print', 'Comic Sans MS', cursive`;
const gen = rough.generator();
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export type Box = { x: number; y: number; w: number; h: number };
export type PenKind = "marker" | "pencil" | "none";
export type Mark = {
  t: number; hold: number; shape: string; box: Box; toBox?: Box; label: string;
  style: "sketch" | "clean"; color: string | null; seed: number; pen?: boolean;
};
type P = { d: string; w: number; color: string; opacity?: number; cap?: "round" | "butt" };

const DRAW_S: Record<string, number> = { circle: 0.9, box: 1.0, underline: 0.5, arrow: 0.75, highlight: 0.55, check: 0.4, cross: 0.5, spotlight: 0.4 };

// ---- the pen (drawn in code; tip at 0,0) -------------------------------------------------------------
export const Pen: React.FC<{ kind: PenKind; x: number; y: number; scale?: number; accent: string }> = ({ kind, x, y, scale = 1, accent }) => {
  if (kind === "none") return null;
  const s = scale;
  if (kind === "pencil") {
    return (
      <g transform={`translate(${x} ${y}) scale(${s}) rotate(-38)`} style={{ filter: "drop-shadow(6px 10px 6px rgba(0,0,0,.25))" }}>
        <path d="M0 0 L10 -6 L10 6 Z" fill="#3A3A3A" />
        <path d="M10 -6 L34 -15 L34 15 L10 6 Z" fill="#E9C9A0" />
        <rect x={34} y={-15} width={150} height={30} fill="#F2B632" />
        <rect x={34} y={-15} width={150} height={10} fill="#F7C95A" />
        <rect x={184} y={-15} width={18} height={30} fill="#B9BCC2" />
        <rect x={202} y={-15} width={22} height={30} rx={6} fill="#E58FA0" />
      </g>
    );
  }
  return (
    <g transform={`translate(${x} ${y}) scale(${s}) rotate(-38)`} style={{ filter: "drop-shadow(6px 10px 7px rgba(0,0,0,.28))" }}>
      <path d="M0 0 L14 -7 L14 7 Z" fill={accent} />
      <path d="M14 -9 L34 -16 L34 16 L14 9 Z" fill="#2B2F33" />
      <rect x={34} y={-16} width={135} height={32} rx={5} fill="#F4F6F7" />
      <rect x={34} y={-16} width={135} height={9} rx={4} fill="#FFFFFF" />
      <rect x={70} y={-16} width={44} height={32} fill={accent} opacity={0.9} />
      <rect x={160} y={-18} width={56} height={36} rx={9} fill={accent} />
    </g>
  );
};

// ---- geometry -> paths -----------------------------------------------------------------------------
function roughPaths(drawable: ReturnType<typeof gen.ellipse>, w: number, color: string): P[] {
  return gen.toPaths(drawable).filter((p) => p.stroke !== "none").map((p) => ({ d: p.d, w, color }));
}
function ellipseD(cx: number, cy: number, rx: number, ry: number) {
  const a0 = -2.3, a1 = a0 + Math.PI * 2 + 0.25, n = 64; // overshoots its start like a hand
  let d = "";
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n;
    d += `${i ? "L" : "M"} ${(cx + rx * Math.cos(a)).toFixed(1)} ${(cy + ry * Math.sin(a)).toFixed(1)} `;
  }
  return d;
}
function roundRectD(x: number, y: number, w: number, h: number, r: number) {
  return `M ${x + r} ${y} H ${x + w - r} Q ${x + w} ${y} ${x + w} ${y + r} V ${y + h - r} Q ${x + w} ${y + h} ${x + w - r} ${y + h} H ${x + r} Q ${x} ${y + h} ${x} ${y + h - r} V ${y + r} Q ${x} ${y} ${x + r} ${y}`;
}
function arrowHead(x1: number, y1: number, x2: number, y2: number, size: number) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const pt = (s: number) => `${x2 + size * Math.cos(a + Math.PI + s)} ${y2 + size * Math.sin(a + Math.PI + s)}`;
  return `M ${pt(-0.45)} L ${x2} ${y2} L ${pt(0.45)}`;
}
function edgePoint(b: Box, tx: number, ty: number, gap: number) {
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
  const dx = tx - cx, dy = ty - cy;
  const k = Math.min(Math.abs((b.w / 2 + gap) / (dx || 1e-6)), Math.abs((b.h / 2 + gap) / (dy || 1e-6)));
  return { x: cx + dx * k, y: cy + dy * k };
}

export function markPaths(m: Mark, f: number, accent: string): { paths: P[]; label?: { x: number; y: number; anchor: "start" | "middle" | "end" } } {
  const color = m.color || accent;
  const b = { x: m.box.x * f, y: m.box.y * f, w: m.box.w * f, h: m.box.h * f };
  const sk = m.style === "sketch";
  const W = 5;
  const o = { seed: m.seed, roughness: 1.4, bowing: 1.2, stroke: color, strokeWidth: W };
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
  switch (m.shape) {
    case "circle": {
      const rx = b.w / 2 + 22 + b.w * 0.08, ry = b.h / 2 + 18 + b.h * 0.15;
      const paths = sk ? roughPaths(gen.ellipse(cx, cy, rx * 2, ry * 2, { ...o, roughness: 1.6, curveFitting: 0.9 }), W, color) : [{ d: ellipseD(cx, cy, rx, ry), w: W, color }];
      return { paths, label: { x: cx + rx * 0.75, y: cy - ry - 18, anchor: "start" } };
    }
    case "box": {
      const p = 12;
      const paths = sk ? roughPaths(gen.rectangle(b.x - p, b.y - p, b.w + 2 * p, b.h + 2 * p, o), W, color) : [{ d: roundRectD(b.x - p, b.y - p, b.w + 2 * p, b.h + 2 * p, 14), w: W, color }];
      return { paths, label: { x: b.x - p, y: b.y - p - 16, anchor: "start" } };
    }
    case "underline": {
      const y = b.y + b.h + 10;
      const paths = sk ? roughPaths(gen.curve([[b.x - 6, y + 3], [cx, y - 2], [b.x + b.w + 8, y + 2]], { ...o, roughness: 1.1 }), W + 1, color) : [{ d: `M ${b.x - 6} ${y} L ${b.x + b.w + 6} ${y}`, w: W + 1, color }];
      return { paths, label: { x: b.x + b.w + 18, y: y + 8, anchor: "start" } };
    }
    case "highlight": {
      const th = b.h * 0.95 + 8;
      const d = sk ? `M ${b.x - 8} ${cy + 3} Q ${cx} ${cy - 4} ${b.x + b.w + 10} ${cy + 1}` : `M ${b.x - 6} ${cy} L ${b.x + b.w + 6} ${cy}`;
      return { paths: [{ d, w: th, color: m.color || "#F9D94A", opacity: 0.4, cap: "butt" }], label: { x: b.x + b.w + 20, y: b.y - 6, anchor: "start" } };
    }
    case "check":
    case "cross": {
      const s = Math.min(46, Math.max(28, b.h * 0.9)), x = b.x + b.w + 22, y = cy;
      const d = m.shape === "check"
        ? `M ${x} ${y} L ${x + s * 0.35} ${y + s * 0.4} L ${x + s} ${y - s * 0.55}`
        : `M ${x} ${y - s / 2} L ${x + s} ${y + s / 2} M ${x + s} ${y - s / 2} L ${x} ${y + s / 2}`;
      const paths = sk ? roughPaths(gen.path(d, { ...o, roughness: 0.9 }), W + 1, color) : [{ d, w: W + 1, color }];
      return { paths, label: { x: x + s + 16, y: y + 10, anchor: "start" } };
    }
    case "arrow": {
      let x1, y1, x2, y2;
      if (m.toBox) {
        const t = { x: m.toBox.x * f, y: m.toBox.y * f, w: m.toBox.w * f, h: m.toBox.h * f };
        const s = edgePoint(b, t.x + t.w / 2, t.y + t.h / 2, 10), e = edgePoint(t, cx, cy, 12);
        x1 = s.x; y1 = s.y; x2 = e.x; y2 = e.y;
      } else {
        const fromLeft = cx > 640 * f;
        x2 = fromLeft ? b.x - 10 : b.x + b.w + 10; y2 = cy;
        x1 = x2 + (fromLeft ? -170 : 170); y1 = y2 + (cy < 200 * f ? 120 : -120);
      }
      const mx = (x1 + x2) / 2 + (y2 - y1) * 0.18, my = (y1 + y2) / 2 - (x2 - x1) * 0.18;
      const body = `M ${x1} ${y1} Q ${mx} ${my} ${x2} ${y2}`;
      const head = arrowHead(mx, my, x2, y2, 26);
      const paths = sk
        ? [...roughPaths(gen.path(body, { ...o, roughness: 0.9 }), W, color), ...roughPaths(gen.path(head, { ...o, roughness: 0.6, seed: m.seed + 1 }), W, color)]
        : [{ d: body, w: W, color }, { d: head, w: W, color }];
      return { paths, label: { x: x1, y: y1 + (y1 > y2 ? 40 : -14), anchor: x1 < x2 ? "end" : "start" } };
    }
    default:
      return { paths: [] };
  }
}

// ---- stroke-by-stroke rendering with the pen on the tip ------------------------------------------------
const safeLen = (d: string) => { try { return Math.max(1, getLength(d)); } catch { return 100; } };

export const Strokes: React.FC<{ paths: P[]; progress: number; pen?: PenKind; penScale?: number; accent: string }> = ({ paths, progress, pen = "none", penScale = 0.8, accent }) => {
  const lens = useMemo(() => paths.map((p) => safeLen(p.d)), [paths]);
  const total = lens.reduce((a, b) => a + b, 0) || 1;
  let cur = progress * total;
  let tip: { x: number; y: number } | null = null;
  const els = paths.map((p, i) => {
    const pp = Math.max(0, Math.min(1, cur / lens[i]));
    if (cur > 0 && cur < lens[i] && progress < 1) {
      try { tip = getPointAtLength(p.d, lens[i] * pp); } catch { tip = null; }
    }
    cur -= lens[i];
    if (pp <= 0) return null;
    return (
      <path key={i} d={p.d} fill="none" stroke={p.color} strokeWidth={p.w} strokeOpacity={p.opacity ?? 1}
        strokeLinecap={p.cap ?? "round"} strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - pp} />
    );
  });
  const t = tip as { x: number; y: number } | null;
  return (
    <>
      {els}
      {t && pen !== "none" ? <Pen kind={pen} x={t.x} y={t.y} scale={penScale} accent={accent} /> : null}
    </>
  );
};

export const MarkLayer: React.FC<{ marks: Mark[]; t: number; f: number; accent: string; width: number; height: number; pen: PenKind; s: number }> = ({ marks, t, f, accent, width, height, pen, s }) => (
  <svg width={width} height={height} style={{ position: "absolute", left: 0, top: 0, overflow: "visible", pointerEvents: "none" }}>
    {marks.map((m, i) => <OneMark key={i} m={m} t={t} f={f} accent={accent} width={width} height={height} pen={pen} s={s} />)}
  </svg>
);

const OneMark: React.FC<{ m: Mark; t: number; f: number; accent: string; width: number; height: number; pen: PenKind; s: number }> = ({ m, t, f, accent, width, height, pen, s }) => {
  const g = useMemo(() => markPaths(m, f, accent), [m, f, accent]);
  const local = t - m.t;
  if (local < 0 || local > m.hold + 0.5) return null;
  const drawS = DRAW_S[m.shape] ?? 0.7;
  const prog = interpolate(local, [0, drawS], [0, 1], clamp); // linear: a steady hand
  const fade = interpolate(local, [m.hold, m.hold + 0.45], [1, 0], clamp);
  const labelIn = interpolate(local, [drawS, drawS + 0.35], [0, 1], clamp);
  if (m.shape === "spotlight") {
    const b = { x: m.box.x * f - 14, y: m.box.y * f - 14, w: m.box.w * f + 28, h: m.box.h * f + 28 };
    const a = interpolate(local, [0, 0.4], [0, 0.55], clamp) * fade;
    return (
      <g>
        <path d={`M0 0H${width}V${height}H0Z ${roundRectD(b.x, b.y, b.w, b.h, 16)}`} fill={`rgba(0,0,0,${a})`} fillRule="evenodd" />
        {m.label ? <text x={b.x} y={b.y - 16} fill="#fff" opacity={labelIn * fade} style={{ font: `700 ${44 / s}px ${HAND}` }}>{m.label}</text> : null}
      </g>
    );
  }
  return (
    <g opacity={fade} style={{ filter: "drop-shadow(0 2px 4px rgba(0,0,0,.22))" }}>
      <Strokes paths={g.paths} progress={prog} pen={m.pen ? pen : "none"} penScale={0.7 / s} accent={accent} />
      {m.label && g.label ? (
        <text x={g.label.x} y={g.label.y} textAnchor={g.label.anchor} fill={m.color || accent} opacity={labelIn}
          stroke="#ffffff" strokeWidth={6 / s} paintOrder="stroke" style={{ font: `700 ${62 / s}px ${HAND}` }}>{m.label}</text>
      ) : null}
    </g>
  );
};

// ---- whiteboard ----------------------------------------------------------------------------------------
type Item = {
  t: number; seed: number; dur?: number;
  node?: string; label?: string; x?: number; y?: number; w?: number; h?: number; shape?: "box" | "circle" | "pill";
  arrow?: [string, string]; text?: string; size?: number; circle?: string; color?: string;
  image?: string; art?: string; aspect?: number;
};
export type BoardT = { title: string; paper: "dark" | "light"; style: "sketch" | "clean"; items: Item[] };

const NODE_W = 440, NODE_H = 180, SW = 6;

export const Board: React.FC<{ board: BoardT; t: number; accent: string; bg: string; width: number; height: number; pen: PenKind }> = ({ board, t, accent, bg, width: W, height: H, pen }) => {
  const dark = board.paper !== "light";
  const ink = dark ? "#EAF6F5" : "#0A1A22";
  const sk = board.style !== "clean";
  const nodes = useMemo(() => {
    const m: Record<string, Box & { shape: string }> = {};
    for (const it of board.items) if (it.node) {
      const w = it.w ?? (it.shape === "circle" ? 360 : NODE_W), h = it.h ?? (it.shape === "circle" ? 220 : NODE_H);
      m[it.node] = { x: (it.x ?? 0.5) * W - w / 2, y: (it.y ?? 0.5) * H - h / 2, w, h, shape: it.shape ?? "box" };
    }
    return m;
  }, [board, W, H]);
  const geo = useMemo(() => board.items.map((it) => {
    const color = it.color || (it.arrow ? accent : ink);
    const o = { seed: it.seed, roughness: sk ? 1.3 : 0, bowing: sk ? 1 : 0, stroke: color, strokeWidth: SW };
    if (it.node) {
      const b = nodes[it.node];
      if (b.shape === "circle") return sk ? roughPaths(gen.ellipse(b.x + b.w / 2, b.y + b.h / 2, b.w, b.h, o), SW, color) : [{ d: ellipseD(b.x + b.w / 2, b.y + b.h / 2, b.w / 2, b.h / 2), w: SW, color }];
      const r = b.shape === "pill" ? b.h / 2 : 18;
      if (b.shape === "pill" && sk) {
        const d = roundRectD(b.x, b.y, b.w, b.h, r);
        return roughPaths(gen.path(d, o), SW, color);
      }
      return sk ? roughPaths(gen.rectangle(b.x, b.y, b.w, b.h, o), SW, color) : [{ d: roundRectD(b.x, b.y, b.w, b.h, r), w: SW, color }];
    }
    if (it.arrow) {
      const a = nodes[it.arrow[0]], b = nodes[it.arrow[1]];
      if (!a || !b) return [];
      const s = edgePoint(a, b.x + b.w / 2, b.y + b.h / 2, 16), e = edgePoint(b, a.x + a.w / 2, a.y + a.h / 2, 20);
      const mx = (s.x + e.x) / 2 + (e.y - s.y) * 0.12, my = (s.y + e.y) / 2 - (e.x - s.x) * 0.12;
      const body = `M ${s.x} ${s.y} Q ${mx} ${my} ${e.x} ${e.y}`, head = arrowHead(mx, my, e.x, e.y, 30);
      return sk ? [...roughPaths(gen.path(body, { ...o, roughness: 0.8 }), SW, color), ...roughPaths(gen.path(head, { ...o, roughness: 0.5 }), SW, color)] : [{ d: body, w: SW, color }, { d: head, w: SW, color }];
    }
    if (it.circle) {
      const b = nodes[it.circle];
      if (!b) return [];
      return markPaths({ t: 0, hold: 0, shape: "circle", box: b, label: "", style: board.style, color: it.color || "#FF8A5B", seed: it.seed }, 1, accent).paths;
    }
    return [];
  }), [board, nodes, accent, ink, sk]);

  const paper = dark
    ? { background: `radial-gradient(120% 100% at 30% 10%, #0E3A4A 0%, ${bg} 75%)` }
    : { background: "#F7F5EF", backgroundImage: "radial-gradient(#D9D4C7 1.6px, transparent 1.6px)", backgroundSize: "36px 36px" };

  // only one pen on the board: the item currently being drawn
  return (
    <div style={{ position: "absolute", inset: 0, ...paper }}>
      {board.title ? <div style={{ position: "absolute", left: 120, top: 64, font: `700 92px ${HAND}`, color: ink, opacity: interpolate(t, [0.1, 0.6], [0, 1], clamp) }}>{board.title}</div> : null}
      {board.items.map((it, i) => it.image ? <SketchImage key={"img" + i} it={it} t={t} W={W} H={H} pen={pen} accent={accent} /> : null)}
      <svg width={W} height={H} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        {board.items.map((it, i) => {
          if (it.image) return null;
          const local = t - it.t;
          if (local < 0) return null;
          const drawS = it.dur ?? (it.arrow ? 0.7 : it.node ? 1.1 : 0.9);
          const prog = interpolate(local, [0, drawS], [0, 1], clamp);
          const txt = interpolate(local, [drawS * 0.8, drawS * 0.8 + 0.4], [0, 1], clamp);
          const color = it.color || (it.arrow ? accent : ink);
          if (it.text) {
            const size = it.size ?? 70;
            const width = size * 0.47 * it.text.length;
            const dur = Math.min(2.2, 0.06 * it.text.length + 0.3);
            const reveal = interpolate(local, [0, dur], [0, 1], clamp);
            const x = (it.x ?? 0.5) * W, y = (it.y ?? 0.5) * H;
            const px = x + width * reveal, py = y - size * 0.25 + Math.sin(local * 38) * size * 0.12;
            return (
              <g key={i}>
                <clipPath id={`rv${i}`}><rect x={x - 20} y={y - size * 1.4} width={width * reveal + 20} height={size * 2} /></clipPath>
                <text x={x} y={y} fill={color} clipPath={`url(#rv${i})`} style={{ font: `700 ${size}px ${HAND}` }}>{it.text}</text>
                {reveal > 0 && reveal < 1 ? <Pen kind={pen} x={px} y={py} scale={0.9} accent={accent} /> : null}
              </g>
            );
          }
          let label: React.ReactNode = null;
          if (it.node && it.label) {
            const b = nodes[it.node];
            label = <text x={b.x + b.w / 2} y={b.y + b.h / 2 + 22} textAnchor="middle" fill={color} opacity={txt} style={{ font: `700 ${it.size ?? 66}px ${HAND}` }}>{it.label}</text>;
          } else if (it.arrow && it.label) {
            const a = nodes[it.arrow[0]], b = nodes[it.arrow[1]];
            if (a && b) label = <text x={(a.x + a.w / 2 + b.x + b.w / 2) / 2} y={Math.min(a.y, b.y) - 4} textAnchor="middle" fill={color} opacity={txt} style={{ font: `600 52px ${HAND}` }}>{it.label}</text>;
          }
          return (
            <g key={i}>
              <Strokes paths={geo[i]} progress={prog} pen={pen} penScale={0.95} accent={accent} />
              {label}
            </g>
          );
        })}
      </svg>
    </div>
  );
};

// A picture sketched in: line art drawn row by row with the pen riding the edge, then coloured in.
const SketchImage: React.FC<{ it: Item; t: number; W: number; H: number; pen: PenKind; accent: string }> = ({ it, t, W, H, pen, accent }) => {
  const local = t - it.t;
  if (local < 0 || !it.image || !it.art) return null;
  const w = (it.w ?? 0.4) * W, h = w / (it.aspect ?? 1.5);
  const x = (it.x ?? 0.5) * W - w / 2, y = (it.y ?? 0.5) * H - h / 2;
  const dur = it.dur ?? 3.2;
  const rows = 7;
  const p = interpolate(local, [0, dur], [0, 1], clamp) * rows;
  const row = Math.min(rows - 1, Math.floor(p));
  const frac = p - row;
  const rh = h / rows;
  const ltr = row % 2 === 0;
  const done = p >= rows;
  const colour = interpolate(local, [dur + 0.1, dur + 1.1], [0, 1], clamp);
  const id = `sk${it.seed}`;
  const headX = ltr ? x + w * frac : x + w * (1 - frac);
  return (
    <svg width={W} height={H} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
      <defs>
        <clipPath id={id}>
          <rect x={x} y={y} width={w} height={rh * row} />
          {!done ? <rect x={ltr ? x : x + w * (1 - frac)} y={y + rh * row} width={w * frac} height={rh} /> : <rect x={x} y={y} width={w} height={h} />}
        </clipPath>
      </defs>
      <image href={staticFile(it.image)} x={x} y={y} width={w} height={h} opacity={colour} preserveAspectRatio="xMidYMid meet" />
      <image href={staticFile(it.art)} x={x} y={y} width={w} height={h} clipPath={`url(#${id})`} opacity={1 - colour * 0.65} preserveAspectRatio="xMidYMid meet" style={{ mixBlendMode: "multiply" }} />
      {!done ? <Pen kind={pen} x={headX} y={y + rh * row + rh * (0.5 + 0.35 * Math.sin(local * 30))} scale={0.95} accent={accent} /> : null}
    </svg>
  );
};

