// Building blocks for motion scenes: animated backdrop, reveals, phone, icons, glow cards.
import React from "react";
import { AbsoluteFill, interpolate, random } from "remotion";
import { EASE_OUT, EASE_IN_OUT, FONT_DISPLAY, FONT_BODY, Theme, clamp } from "./theme";

export const ThemeCtx = React.createContext<Theme | null>(null);
export const useTheme = () => React.useContext(ThemeCtx)!;

/** 0..1 progress of an animation that starts at `start` seconds and lasts `len` seconds (eased). */
export const prog = (t: number, start: number, len = 0.6, easing = EASE_OUT) =>
  interpolate(t, [start, start + len], [0, 1], { ...clamp, easing });
export const mix = (a: number, b: number, u: number) => a + (b - a) * u;

/** Background. Light (default): a clean app surface with one very soft light that drifts, no grid, no glows.
 *  Dark (story.look "dark"): the v2 deep gradient, two drifting glows, dot grid, vignette. */
export const Backdrop: React.FC<{ t: number; tone?: "dark" | "light" }> = ({ t, tone }) => {
  const th = useTheme();
  const a = Math.sin(t * 0.35) * 120, b = Math.cos(t * 0.28) * 140;
  if ((tone || th.tone) === "light") {
    return (
      <AbsoluteFill style={{ background: `linear-gradient(180deg, ${th.bg} 0%, ${th.bg2} 100%)`, overflow: "hidden" }}>
        <div style={{ position: "absolute", width: 1600, height: 1600, borderRadius: "50%", left: -500 + a, top: -1000, background: "radial-gradient(circle, rgba(255,255,255,.9) 0%, transparent 60%)" }} />
        <div style={{ position: "absolute", width: 1200, height: 1200, borderRadius: "50%", right: -600 + b, bottom: -900, background: `radial-gradient(circle, ${th.accent}12 0%, transparent 60%)` }} />
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill style={{ background: `linear-gradient(160deg, ${th.bg2} 0%, ${th.bg} 55%, ${th.ink} 100%)`, overflow: "hidden" }}>
      <div style={{ position: "absolute", width: 1200, height: 1200, borderRadius: "50%", left: -300 + a, top: -520, background: `radial-gradient(circle, ${th.accent}40 0%, transparent 62%)` }} />
      <div style={{ position: "absolute", width: 1100, height: 1100, borderRadius: "50%", right: -320 + b, bottom: -560, background: `radial-gradient(circle, ${th.accent2}38 0%, transparent 62%)` }} />
      <AbsoluteFill style={{ backgroundImage: "radial-gradient(rgba(255,255,255,.07) 1.3px, transparent 1.5px)", backgroundSize: "36px 36px", maskImage: "radial-gradient(ellipse at center, #000 30%, transparent 80%)", WebkitMaskImage: "radial-gradient(ellipse at center, #000 30%, transparent 80%)" }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,.45) 100%)" }} />
    </AbsoluteFill>
  );
};

/** Words rise out of a mask one after another. */
export const WordsUp: React.FC<{ text: string; t: number; start: number; size: number; weight?: number; color?: string; stagger?: number; style?: React.CSSProperties; highlight?: string[] }> = ({ text, t, start, size, weight = 800, color, stagger = 0.07, style, highlight = [] }) => {
  const th = useTheme();
  const words = text.split(" ");
  const ar = /[\u0600-\u06FF]/.test(text); // Arabic titles: right to left, joined letters, room for dots
  return (
    <div style={{ display: "flex", flexWrap: "wrap", direction: ar ? "rtl" : undefined, columnGap: size * 0.26, rowGap: size * 0.05, fontFamily: FONT_DISPLAY, fontSize: size, fontWeight: weight, letterSpacing: ar ? 0 : -size * 0.025, lineHeight: ar ? 1.45 : 1.08, color: color || th.text, ...style }}>
      {words.map((w, i) => {
        const u = prog(t, start + i * stagger, 0.7);
        const hl = highlight.includes(w.replace(/[.,:;!?]/g, ""));
        return (
          <span key={i} style={{ display: "inline-block", overflow: "hidden", paddingBottom: size * 0.08 }}>
            <span style={{ display: "inline-block", transform: `translateY(${(1 - u) * 110}%)`, opacity: u, color: hl ? th.accent : undefined }}>{w}</span>
          </span>
        );
      })}
    </div>
  );
};

/** Small pill label. */
export const Pill: React.FC<{ children: React.ReactNode; color?: string; bg?: string; size?: number; style?: React.CSSProperties }> = ({ children, color, bg, size = 22, style }) => {
  const th = useTheme();
  return <div style={{ display: "inline-flex", alignItems: "center", gap: 10, fontFamily: FONT_BODY, fontWeight: 600, fontSize: size, color: color || th.accent, background: bg || `${th.accent}22`, border: `1.5px solid ${color || th.accent}55`, padding: `${size * 0.35}px ${size * 0.8}px`, borderRadius: 999, ...style }}>{children}</div>;
};

/** Frosted card. */
export const Glass: React.FC<{ children?: React.ReactNode; style?: React.CSSProperties; light?: boolean }> = ({ children, style, light: lightProp }) => {
  const th = useTheme();
  const light = lightProp ?? th.tone === "light";
  return <div style={{ background: light ? "rgba(255,255,255,.92)" : "rgba(255,255,255,.07)", border: `1.5px solid ${light ? "rgba(10,30,50,.08)" : "rgba(255,255,255,.14)"}`, borderRadius: 28, boxShadow: light ? "0 30px 70px rgba(15,40,60,.18)" : "0 30px 80px rgba(0,0,0,.35)", backdropFilter: "blur(14px)", ...style }}>{children}</div>;
};

// ---------- icons (stroke icons, drawn inline so nothing is downloaded) ----------
export const Icon: React.FC<{ name: string; size?: number; color?: string; stroke?: number }> = ({ name, size = 40, color = "currentColor", stroke = 2 }) => {
  const p: Record<string, React.ReactNode> = {
    phone: <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" />,
    user: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
    users: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0" /><circle cx="17" cy="9" r="2.8" /><path d="M16 14.2a5.5 5.5 0 0 1 6 5.8" /></>,
    check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
    shield: <><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" /><path d="M8.5 12l2.5 2.5 4.5-5" /></>,
    mic: <><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></>,
    chart: <><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></>,
    star: <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" />,
    cloud: <path d="M7 18a5 5 0 1 1 1-9.9A6 6 0 0 1 19.5 10 4 4 0 0 1 18 18z" />,
    alert: <><path d="M12 3l10 18H2z" /><path d="M12 10v5M12 18v.5" /></>,
    rocket: <><path d="M12 15l-3-3c1.5-5 5-8 10-8 0 5-3 8.5-8 10z" /><path d="M9 12H5l2-4h4M12 15v4l4-2v-4" /></>,
    plug: <><path d="M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0zM12 17v4" /></>,
    phoneTest: <><rect x="7" y="2.5" width="10" height="19" rx="2.5" /><path d="M10.5 18.5h3" /></>,
    sparkle: <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" />,
    headset: <><path d="M4 14v-2a8 8 0 0 1 16 0v2" /><rect x="3" y="14" width="4" height="6" rx="1.5" /><rect x="17" y="14" width="4" height="6" rx="1.5" /></>,
    wave: <path d="M3 12h2l2-6 3 12 3-9 2 6 2-3h4" />,
    x: <path d="M6 6l12 12M18 6L6 18" />,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    doc: <><path d="M6 3h8l4 4v14H6z" /><path d="M14 3v4h4M9 12h6M9 16h6" /></>,
    bolt: <path d="M13 2L4 14h7l-1 8 9-12h-7z" />,
    database: <><ellipse cx="12" cy="5.5" rx="7.5" ry="3" /><path d="M4.5 5.5v13c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3v-13M4.5 12c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3" /></>,
    mail: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3.5 6l8.5 7 8.5-7" /></>,
    calendar: <><rect x="3.5" y="5" width="17" height="15" rx="2" /><path d="M3.5 10h17M8 3v4M16 3v4" /></>,
    flag: <><path d="M5 21V4M5 4h11l-2 4 2 4H5" /></>,
    search: <><circle cx="11" cy="11" r="6.5" /><path d="M16 16l5 5" /></>,
  };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">{p[name]}</svg>
  );
};

/** A realistic phone body; children are the screen. */
export const Phone: React.FC<{ children?: React.ReactNode; w?: number; style?: React.CSSProperties; light?: boolean }> = ({ children, w = 380, style, light }) => {
  const h = w * 2.08;
  return (
    <div style={{ width: w, height: h, borderRadius: w * 0.15, padding: w * 0.032, background: "linear-gradient(145deg,#2a333c,#0d1116)", boxShadow: "0 50px 90px rgba(0,0,0,.5), inset 0 0 0 2px rgba(255,255,255,.08)", position: "relative", ...style }}>
      <div style={{ width: "100%", height: "100%", borderRadius: w * 0.12, overflow: "hidden", position: "relative", background: light ? "#F5F7F9" : "linear-gradient(180deg,#14324a 0%,#0b1b29 100%)" }}>
        <div style={{ position: "absolute", top: w * 0.03, left: "50%", transform: "translateX(-50%)", width: w * 0.08, height: w * 0.08, borderRadius: "50%", background: "#05080b", zIndex: 9 }} />
        {children}
      </div>
    </div>
  );
};

/** Animated voice bars (deterministic). */
export const VoiceBars: React.FC<{ t: number; n?: number; h?: number; color: string; active?: number; seed?: number; gap?: number; w?: number }> = ({ t, n = 18, h = 60, color, active = 1, seed = 1, gap = 5, w = 6 }) => (
  <div style={{ display: "flex", alignItems: "center", gap, height: h }}>
    {Array.from({ length: n }).map((_, i) => {
      const base = 0.25 + 0.75 * Math.abs(Math.sin(t * (5 + random(`${seed}-${i}`) * 6) + i * 0.9));
      return <div key={i} style={{ width: w, height: Math.max(4, h * base * active), borderRadius: w, background: color, opacity: 0.55 + 0.45 * active }} />;
    })}
  </div>
);

export const Avatar: React.FC<{ letter: string; size?: number; color: string }> = ({ letter, size = 90, color }) => (
  <div style={{ width: size, height: size, borderRadius: "50%", background: `linear-gradient(140deg, ${color}, ${color}99)`, display: "grid", placeItems: "center", color: "#fff", fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: size * 0.42, boxShadow: `0 0 0 ${size * 0.06}px ${color}33` }}>{letter}</div>
);

/** Deterministic 0..1 hash (mulberry32 step). Never Math.random in a render. */
export const hash = (n: number) => { let t = (n + 0x6d2b79f5) | 0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/** A theme colour by role name ("accent", "warm", "alert", "good", "accent2") or a literal colour. */
export const col = (th: Theme, c?: string) => (c && (th as any)[c]) || c || th.accent;

/** Abstract UI fragment (bars and dots, no text): decoration that hints at a product without claiming anything. */
export const Skeleton: React.FC<{ w?: number; seed?: number; color: string; t: number }> = ({ w = 340, seed = 1, color, t }) => (
  <div style={{ width: w, padding: 22, boxSizing: "border-box" }}>
    <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
      <div style={{ width: 46, height: 46, borderRadius: 14, background: `${color}33`, display: "grid", placeItems: "center" }}><div style={{ width: 18, height: 18, borderRadius: 6, background: color }} /></div>
      <div style={{ flex: 1 }}>
        <div style={{ height: 12, width: `${55 + hash(seed) * 35}%`, borderRadius: 6, background: "rgba(255,255,255,.55)" }} />
        <div style={{ height: 9, width: `${35 + hash(seed + 1) * 30}%`, borderRadius: 6, background: "rgba(255,255,255,.22)", marginTop: 9 }} />
      </div>
    </div>
    <div style={{ display: "flex", alignItems: "flex-end", gap: 8, height: 54, marginTop: 18 }}>
      {Array.from({ length: 9 }).map((_, i) => <div key={i} style={{ flex: 1, borderRadius: 4, background: i === 6 ? color : "rgba(255,255,255,.16)", height: `${30 + 70 * Math.abs(Math.sin(t * 0.8 + i * 0.7 + seed))}%` }} />)}
    </div>
  </div>
);

export const fadeOutAt = (t: number, dur: number, len = 0.45) => interpolate(t, [dur - len, dur], [1, 0], { ...clamp, easing: EASE_IN_OUT });
