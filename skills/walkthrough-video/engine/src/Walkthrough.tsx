import React from "react";
import { Board, BoardT, Mark, MarkLayer, PenKind } from "./Draw";
import { AbsoluteFill, Audio, Easing, Freeze, Img, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";

type Way = { t: number; cx: number; cy: number; s: number };
type Box = { x: number; y: number; w: number; h: number };
type Cap = { from: number; to: number; text: string };
type Seg = {
  kind: "card" | "scene";
  role?: "intro" | "chapter" | "outro";
  title?: string;
  subtitle?: string;
  id?: string;
  start: number;
  dur: number;
  card?: string;
  clip?: string;
  view?: { w: number; h: number };
  rate?: number;
  playDur?: number;
  camera?: Way[];
  marks?: Mark[];
  board?: BoardT;
  sounds?: { src: string; t: number; vol: number }[];
  voice?: { src: string; at: number }[];
  captions?: Cap[];
  tag?: { title: string; sub: string; no: number; total: number; isNew: boolean; pos?: string };
};
type Brand = { bg: string; bg2: string; accent: string; text: string; muted: string; font: string; label?: string; logo?: string };
export type Props = {
  fps: number; width: number; height: number; durationInFrames: number;
  brand: Brand;
  music: { src: string; volume: number; duck: number } | null;
  voiceSpans: [number, number][];
  sfx: { tick: string; whoosh: string };
  watermark: string;
  pen?: PenKind;
  segments: Seg[];
};
export const emptyProps: Props = {
  fps: 30, width: 1920, height: 1080, durationInFrames: 90,
  brand: { bg: "#062A3B", bg2: "#113E54", accent: "#11A8A0", text: "#FFFFFF", muted: "#D6F0E9", font: "Manrope, Inter, sans-serif" },
  music: null, voiceSpans: [], sfx: { tick: "", whoosh: "" }, watermark: "",
  segments: [{ kind: "card", role: "intro", title: "Run timeline.mjs first", start: 0, dur: 90 }],
};

const BrandCtx = React.createContext<Brand>(emptyProps.brand);
const PenCtx = React.createContext<PenKind>("marker");
const ease = Easing.inOut(Easing.cubic);
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

function camAt(way: Way[] | undefined, t: number) {
  if (!way || !way.length) return { cx: 0.5, cy: 0.5, s: 1 };
  if (t <= way[0].t) return way[0];
  for (let i = 0; i < way.length - 1; i++) {
    const a = way[i], b = way[i + 1];
    if (t >= a.t && t <= b.t) {
      if (b.t - a.t < 1e-6) return b;
      const u = ease((t - a.t) / (b.t - a.t));
      return { cx: a.cx + (b.cx - a.cx) * u, cy: a.cy + (b.cy - a.cy) * u, s: a.s + (b.s - a.s) * u };
    }
  }
  return way[way.length - 1];
}

// Where the clip sits on the 1920x1080 stage: full frame for 16:9, framed on the backdrop otherwise (phones).
function videoRect(view: { w: number; h: number }, W: number, H: number) {
  const ar = view.w / view.h;
  if (Math.abs(ar - W / H) < 0.02) return { x: 0, y: 0, w: W, h: H, framed: false };
  const maxW = W * 0.86, maxH = H * 0.86;
  let w = maxW, h = w / ar;
  if (h > maxH) { h = maxH; w = h * ar; }
  return { x: (W - w) / 2, y: (H - h) / 2, w, h, framed: true };
}

const Captions: React.FC<{ caps: Cap[]; t: number; top: boolean }> = ({ caps, t, top }) => {
  const brand = React.useContext(BrandCtx);
  const c = caps.find((x) => t >= x.from && t < x.to);
  if (!c) return null;
  const pop = interpolate(t - c.from, [0, 0.12], [0.95, 1], clamp);
  return (
    <div style={{ position: "absolute", left: 0, right: 0, ...(top ? { top: 70 } : { bottom: 64 }), display: "flex", justifyContent: "center", pointerEvents: "none" }}>
      <div style={{ fontFamily: brand.font, fontWeight: 700, fontSize: 44, color: "#fff", background: "rgba(6,20,28,.62)", padding: "10px 26px", borderRadius: 14, transform: `scale(${pop})`, maxWidth: 1400, textAlign: "center", letterSpacing: -0.3 }}>{c.text}</div>
    </div>
  );
};

// Module label over the running video: large for a few seconds when a new chapter starts,
// then it settles into a small chip in the corner. The video never pauses for it.
const ChapterTag: React.FC<{ tag: NonNullable<Seg["tag"]>; t: number }> = ({ tag, t }) => {
  const brand = React.useContext(BrandCtx);
  const enter = tag.isNew ? interpolate(t, [0.15, 0.65], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) }) : interpolate(t, [0, 0.2], [0, 1], clamp);
  const big = tag.isNew ? interpolate(t, [3.4, 4.0], [1, 0], { ...clamp, easing: Easing.inOut(Easing.cubic) }) : 0;
  const titleSize = 24 + 22 * big;
  return (
    <div style={{ position: "absolute", ...(tag.pos === "top-right" ? { right: 40, top: 36 } : tag.pos === "bottom-left" ? { left: 40, bottom: 150 } : { left: 40, top: 36 }), transform: `translateX(${(1 - enter) * (tag.pos === "top-right" ? 40 : -40)}px)`, opacity: enter, pointerEvents: "none" }}>
      <div style={{ display: "flex", alignItems: "stretch", background: "rgba(6,26,36,.78)", borderRadius: 14, overflow: "hidden", boxShadow: "0 10px 30px rgba(0,0,0,.3)", fontFamily: brand.font }}>
        <div style={{ width: 7, background: brand.accent }} />
        <div style={{ padding: `${10 + 8 * big}px ${20 + 6 * big}px` }}>
          <div style={{ fontSize: 15 + 3 * big, letterSpacing: 3, color: brand.accent, fontWeight: 800, textTransform: "uppercase" }}>
            Part {tag.no}{tag.total > 1 ? ` of ${tag.total}` : ""}
          </div>
          <div style={{ fontSize: titleSize, fontWeight: 800, color: "#fff", letterSpacing: -0.5, marginTop: 2 + 2 * big, whiteSpace: "nowrap" }}>{tag.title}</div>
          {tag.sub && big > 0.05 ? <div style={{ fontSize: 22, color: brand.muted, marginTop: 6, opacity: big, whiteSpace: "nowrap" }}>{tag.sub}</div> : null}
        </div>
      </div>
    </div>
  );
};

const Backdrop: React.FC = () => {
  const brand = React.useContext(BrandCtx);
  return <AbsoluteFill style={{ background: `radial-gradient(120% 90% at 30% 10%, ${brand.bg2} 0%, ${brand.bg} 70%)` }} />;
};

const Card: React.FC<{ seg: Seg; whoosh: string }> = ({ seg, whoosh }) => {
  const brand = React.useContext(BrandCtx);
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const inn = interpolate(t, [0, 0.45], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const line = interpolate(t, [0.15, 0.8], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const out = interpolate(frame, [seg.dur - 8, seg.dur], [1, 0], clamp);
  const big = seg.role === "intro" ? 96 : seg.role === "outro" ? 88 : 80;
  return (
    <AbsoluteFill style={{ opacity: out }}>
      <Backdrop />
      <AbsoluteFill style={{ justifyContent: "center", paddingLeft: 170, paddingRight: 170, fontFamily: brand.font, color: brand.text }}>
        <div style={{ transform: `translateY(${(1 - inn) * 26}px)`, opacity: inn }}>
          {brand.logo && seg.role !== "chapter" && <Img src={staticFile(brand.logo)} style={{ height: 64, marginBottom: 44 }} />}
          <div style={{ fontSize: big, fontWeight: 800, letterSpacing: -2, lineHeight: 1.05, maxWidth: 1500 }}>{seg.title}</div>
          <div style={{ height: 6, width: 300 * line, background: brand.accent, borderRadius: 4, marginTop: 30 }} />
          {seg.subtitle ? <div style={{ fontSize: 36, color: brand.muted, marginTop: 26, maxWidth: 1400, lineHeight: 1.3 }}>{seg.subtitle}</div> : null}
        </div>
      </AbsoluteFill>
      {whoosh && seg.role === "chapter" && <Sequence durationInFrames={20}><Audio src={staticFile(whoosh)} volume={0.35} /></Sequence>}
      <Sounds seg={seg} />
    </AbsoluteFill>
  );
};

const Sounds: React.FC<{ seg: Seg }> = ({ seg }) => {
  const { fps } = useVideoConfig();
  return <>{(seg.sounds ?? []).map((x, i) => <Sequence key={"s" + i} from={Math.max(0, Math.round(x.t * fps))} durationInFrames={Math.round(fps * 1.8)}><Audio src={staticFile(x.src)} volume={x.vol} /></Sequence>)}</>;
};

const Scene: React.FC<{ seg: Seg }> = ({ seg }) => {
  const brand = React.useContext(BrandCtx);
  const pen = React.useContext(PenCtx);
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const t = frame / fps;
  const fadeIn = interpolate(frame, [0, 6], [0, 1], clamp);
  const fadeOut = interpolate(frame, [seg.dur - 5, seg.dur], [1, 0], clamp);
  const caps = seg.captions ?? [];
  if (!seg.clip || !seg.view) {
    return (
      <AbsoluteFill style={{ opacity: Math.min(fadeIn, fadeOut) }}>
        {seg.board ? (
          <Board board={seg.board} t={t} accent={brand.accent} bg={brand.bg} width={W} height={H} pen={pen} />
        ) : (
          <>
            <Backdrop />
            <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", fontFamily: brand.font, color: brand.text, fontSize: 70, fontWeight: 800, textAlign: "center", padding: 160 }}>{seg.card}</AbsoluteFill>
          </>
        )}
        <Captions caps={caps} t={t} top={false} />
        {seg.tag && <ChapterTag tag={seg.tag} t={t} />}
        {(seg.voice ?? []).map((v, i) => <Sequence key={i} from={Math.round(v.at * fps)}><Audio src={staticFile(v.src)} /></Sequence>)}
        <Sounds seg={seg} />
      </AbsoluteFill>
    );
  }
  const vr = videoRect(seg.view, W, H);
  const cam = camAt(seg.camera, t);
  const s = cam.s;
  // camera centre in stage pixels (cx, cy are relative to the clip)
  const px = vr.x + cam.cx * vr.w, py = vr.y + cam.cy * vr.h;
  const ox = Math.min(0, Math.max(W - s * W, W / 2 - px * s));
  const oy = Math.min(0, Math.max(H - s * H, H / 2 - py * s));
  const f = vr.w / seg.view.w;
  const lowNote = (seg.marks ?? []).some((n) => t >= n.t - 0.1 && t <= n.t + n.hold + 0.4 && oy + (vr.y + (n.box.y + n.box.h / 2) * f) * s > H * 0.62);
  const playF = Math.max(1, Math.round((seg.playDur ?? seg.dur / fps) * fps));
  const video = <OffthreadVideo src={staticFile(seg.clip)} playbackRate={seg.rate ?? 1} muted style={{ width: vr.w, height: vr.h, display: "block" }} />;
  return (
    <AbsoluteFill style={{ opacity: Math.min(fadeIn, fadeOut), overflow: "hidden" }}>
      <Backdrop />
      <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, transformOrigin: "0 0", transform: `translate(${ox}px, ${oy}px) scale(${s})` }}>
        <div style={{ position: "absolute", left: vr.x, top: vr.y, width: vr.w, height: vr.h, borderRadius: vr.framed ? 28 : 0, overflow: "hidden", boxShadow: vr.framed ? "0 30px 80px rgba(0,0,0,.45)" : undefined }}>
          {frame < playF ? video : <Freeze frame={playF - 1}>{video}</Freeze>}
          {seg.marks && seg.marks.length ? <MarkLayer marks={seg.marks} t={t} f={f} accent={brand.accent} width={vr.w} height={vr.h} pen={pen} s={s} /> : null}
        </div>
      </div>
      <Captions caps={caps} t={t} top={lowNote} />
      {seg.tag && <ChapterTag tag={seg.tag} t={t} />}
      {(seg.voice ?? []).map((v, i) => <Sequence key={"v" + i} from={Math.round(v.at * fps)}><Audio src={staticFile(v.src)} /></Sequence>)}
      <Sounds seg={seg} />
    </AbsoluteFill>
  );
};

export const Walkthrough: React.FC<Props> = (p) => {
  const { fps } = useVideoConfig();
  const musicVol = (f: number) => {
    if (!p.music) return 0;
    const t = f / fps;
    let d = Infinity; // distance in seconds to the nearest narration
    for (const [a, b] of p.voiceSpans) {
      if (t >= a && t <= b) { d = 0; break; }
      d = Math.min(d, t < a ? a - t : t - b);
    }
    const duck = interpolate(d, [0, 0.45], [p.music.duck, p.music.volume], clamp);
    const fadeIn = interpolate(f, [0, fps * 1.5], [0, 1], clamp);
    const fadeOut = interpolate(f, [p.durationInFrames - fps * 2.5, p.durationInFrames], [1, 0], clamp);
    return duck * fadeIn * fadeOut;
  };
  return (
    <BrandCtx.Provider value={p.brand}>
    <PenCtx.Provider value={p.pen ?? "marker"}>
      <AbsoluteFill style={{ background: p.brand.bg }}>
        {p.music && <Audio src={staticFile(p.music.src)} volume={musicVol} loop />}
        {p.segments.map((seg, i) => (
          <Sequence key={i} from={seg.start} durationInFrames={seg.dur}>
            {seg.kind === "card" ? <Card seg={seg} whoosh={p.sfx.whoosh} /> : <Scene seg={seg} />}
          </Sequence>
        ))}
        {p.watermark ? (
          <div style={{ position: "absolute", left: 36, bottom: 26, fontFamily: p.brand.font, fontSize: 22, color: "rgba(255,255,255,.75)", background: "rgba(0,0,0,.35)", padding: "6px 14px", borderRadius: 8 }}>{p.watermark}</div>
        ) : null}
      </AbsoluteFill>
    </PenCtx.Provider>
    </BrandCtx.Provider>
  );
};
