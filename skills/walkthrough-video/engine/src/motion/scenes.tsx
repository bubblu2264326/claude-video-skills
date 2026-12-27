// Motion scenes (b-roll). Each gets t (seconds into the scene), dur, beats (line start times),
// cues (named word times from story.motion.cues) and free props from story.motion.
import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, random, staticFile } from "remotion";
import { Avatar, Backdrop, Glass, Icon, Phone, Pill, Skeleton, VoiceBars, WordsUp, col, fadeOutAt, hash, mix, prog, useTheme } from "./kit";
import { EASE_IN_OUT, EASE_OUT, FONT_AR, FONT_BODY, FONT_DISPLAY, clamp } from "./theme";

export type MotionProps = { t: number; dur: number; beats: number[]; cues: Record<string, number>; p: Record<string, any>; logo?: string };

const cue = (m: MotionProps, k: string, fallback: number) => (m.cues[k] ?? fallback);
/** First letter of a name, for avatar tokens. */
const initial = (name?: string, fb = "A") => (String(name || "").trim()[0] || fb).toUpperCase();
/** Start time of narration line i, or a share of the scene when the scene has fewer lines. */
const beat = (m: MotionProps, i: number, share: number) => m.beats[i] ?? m.dur * share;

// ---------------------------------------------------------------- intro
export const Intro: React.FC<MotionProps> = (m) => {
  const th = useTheme();
  const { t, dur, p } = m;
  const out = fadeOutAt(t, dur, 0.5);
  const push = interpolate(t, [dur - 0.6, dur], [1, 1.12], { ...clamp, easing: EASE_IN_OUT });
  const ring = prog(t, 0, 1.4);
  const float = (i: number) => Math.sin(t * 0.9 + i) * 10;
  // p.cards: up to 4 product fragments [{ icon, title, sub, color }]. Without them, nothing floats: abstract
  // skeleton fragments were stock decoration and were retired on 27 Dec 2026 (p.skeletons: true brings them back).
  const slots = [{ x: 110, y: 120 }, { x: 1410, y: 150 }, { x: 1410, y: 850 }, { x: 110, y: 880 }];
  const defCols = [th.accent, th.warm, th.alert, th.accent2];
  const given: any[] = Array.isArray(p.cards) ? p.cards.slice(0, 4) : [];
  const frags = slots.map((sl, i) => ({ ...sl, d: 1.3 + i * 0.25, c: col(th, given[i]?.color) || defCols[i], ...(given[i] || {}), skel: !given.length && p.skeletons === true }));
  return (
    <AbsoluteFill style={{ opacity: out, transform: `scale(${push})` }}>
      <Backdrop t={t} />
      <div style={{ position: "absolute", left: 960 - 520 * ring, top: 540 - 520 * ring, width: 1040 * ring, height: 1040 * ring, borderRadius: "50%", border: `2px solid ${th.accent}`, opacity: 0.5 * (1 - ring) }} />
      {frags.map((f, i) => {
        const u = prog(t, f.d, 0.9);
        const c = f.skel ? defCols[i] : col(th, f.color) || defCols[i];
        if (f.skel) return <Glass key={i} style={{ position: "absolute", left: f.x + (i % 3 ? 40 : 0), top: f.y + float(i) + (1 - u) * 40 - 40, opacity: u * 0.9 }}><Skeleton t={t} seed={i * 3 + 1} color={c} /></Glass>;
        if (!f.title) return null;
        return (
          <Glass key={i} style={{ position: "absolute", left: f.x, top: f.y + float(i) + (1 - u) * 40, opacity: u * 0.95, padding: "22px 28px", display: "flex", gap: 18, alignItems: "center", width: 400 }}>
            <div style={{ width: 58, height: 58, borderRadius: 16, background: `${c}2a`, display: "grid", placeItems: "center" }}><Icon name={f.icon || "sparkle"} size={32} color={c} /></div>
            <div style={{ fontFamily: FONT_BODY }}>
              <div style={{ color: th.text, fontWeight: 700, fontSize: 25 }}>{f.title}</div>
              {f.sub && <div style={{ color: th.muted, fontSize: 20, marginTop: 3 }}>{f.sub}</div>}
            </div>
          </Glass>
        );
      })}
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: "column" }}>
        {m.logo && (
          <div style={{ transform: `scale(${mix(0.7, 1, prog(t, 0.1, 0.8))})`, opacity: prog(t, 0.1, 0.5), background: "#fff", borderRadius: 22, padding: "14px 26px", marginBottom: 40, boxShadow: "0 20px 50px rgba(0,0,0,.35)" }}>
            <Img src={staticFile(m.logo)} style={{ height: 70, display: "block" }} />
          </div>
        )}
        {p.kicker && <div style={{ opacity: prog(t, 0.45, 0.6), transform: `translateY(${(1 - prog(t, 0.45, 0.6)) * 14}px)`, marginBottom: 26 }}><Pill size={22}>{p.kicker}</Pill></div>}
        <WordsUp text={p.title || ""} t={t} start={0.6} size={128} highlight={p.highlight || []} style={{ justifyContent: "center", textAlign: "center", maxWidth: 1500 }} />
        <div style={{ height: 6, width: 420 * prog(t, 1.2, 0.9), background: `linear-gradient(90deg, ${th.accent}, ${th.accent2})`, borderRadius: 6, marginTop: 26 }} />
        {p.subtitle && <div style={{ fontFamily: FONT_BODY, fontSize: 38, color: th.muted, marginTop: 28, opacity: prog(t, 1.5, 0.7), transform: `translateY(${(1 - prog(t, 1.5, 0.7)) * 16}px)` }}>{p.subtitle}</div>}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- hook: two groups (left, right) linked by arcs, a question, then the product reveal
// props: left { count?, label }, right { count?, label }, question, question2, reveal, revealSub, revealIcon, revealHighlight[]
export const Hook: React.FC<MotionProps> = (m) => {
  const th = useTheme();
  const { t, dur, p } = m;
  const b1 = m.beats[1] ?? dur * 0.7;
  const shrink = prog(t, b1 - 0.2, 0.8, EASE_IN_OUT);
  const out = fadeOutAt(t, dur);
  const reps = 96, cols = 12;
  const cust = 140, ccols = 14;
  const nA = prog(t, 0.5, 1.6), nB = prog(t, 1.6, 1.6);
  const arcs = Array.from({ length: 9 }).map((_, i) => ({ a: Math.floor(random(`a${i}`) * reps), b: Math.floor(random(`b${i}`) * cust), s: 2.6 + i * 0.32 }));
  const repPos = (i: number) => ({ x: 170 + (i % cols) * 40, y: 330 + Math.floor(i / cols) * 40 });
  const custPos = (i: number) => ({ x: 1190 + (i % ccols) * 38, y: 330 + Math.floor(i / ccols) * 38 });
  const q = prog(t, cue(m, "question", 3.9), 0.8);
  const L = { label: "Your team", ...(p.left || {}) }, Rt = { label: "Your customers", ...(p.right || {}) };
  return (
    <AbsoluteFill style={{ opacity: out }}>
      <Backdrop t={t} />
      <div style={{ position: "absolute", inset: 0, transform: `scale(${mix(1, 0.86, shrink)})`, filter: `blur(${shrink * 10}px)`, opacity: mix(1, 0.25, shrink) }}>
        <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
          {arcs.map((a, i) => {
            const u = prog(t, a.s, 1.1);
            if (u <= 0) return null;
            const A = repPos(a.a), B = custPos(a.b);
            const mx = (A.x + B.x) / 2, my = Math.min(A.y, B.y) - 180;
            const path = `M ${A.x + 14} ${A.y + 14} Q ${mx} ${my} ${B.x + 14} ${B.y + 14}`;
            return <path key={i} d={path} stroke={th.accent} strokeWidth={2.5} fill="none" strokeDasharray="1400" strokeDashoffset={1400 * (1 - u)} opacity={0.55} />;
          })}
        </svg>
        {Array.from({ length: reps }).map((_, i) => {
          const u = prog(t, 0.4 + i * 0.012, 0.5);
          const { x, y } = repPos(i);
          const ring = arcs.some((a) => a.a === i && t > a.s) ? 1 : 0;
          return <div key={i} style={{ position: "absolute", left: x, top: y, width: 28, height: 28, borderRadius: 9, background: ring ? th.accent : "rgba(255,255,255,.16)", transform: `scale(${u})`, boxShadow: ring ? `0 0 18px ${th.accent}` : undefined }} />;
        })}
        {Array.from({ length: cust }).map((_, i) => {
          const u = prog(t, 1.5 + i * 0.008, 0.5);
          const { x, y } = custPos(i);
          const hit = arcs.some((a) => a.b === i && t > a.s + 1);
          return <div key={i} style={{ position: "absolute", left: x, top: y, width: 26, height: 26, borderRadius: "50%", background: hit ? th.warm : "rgba(255,255,255,.12)", transform: `scale(${u})`, boxShadow: hit ? `0 0 16px ${th.warm}` : undefined }} />;
        })}
        {[{ g: L, n: nA, x: 170, at: 0.4 }, { g: Rt, n: nB, x: 1190, at: 1.5 }].map((k, i) => (
          <div key={i} style={{ position: "absolute", left: k.x, top: k.g.count != null ? 180 : 230, fontFamily: FONT_DISPLAY, color: th.text, opacity: prog(t, k.at, 0.6) }}>
            {k.g.count != null && <div style={{ fontSize: 96, fontWeight: 800, letterSpacing: -3 }}>{Math.round(Number(k.g.count) * k.n).toLocaleString("en")}</div>}
            <div style={{ fontFamily: k.g.count != null ? FONT_BODY : FONT_DISPLAY, fontWeight: k.g.count != null ? 400 : 800, fontSize: k.g.count != null ? 30 : 54, color: k.g.count != null ? th.muted : th.text, marginTop: -6 }}>{k.g.label}</div>
          </div>
        ))}
        <Glass style={{ position: "absolute", left: 960 - 330, top: 700 + (1 - q) * 40, width: 660, padding: "30px 40px", opacity: q, display: "flex", alignItems: "center", gap: 28 }}>
          <VoiceBars t={t} n={10} h={70} color={th.accent} seed={3} />
          <div style={{ fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 40, color: th.text, lineHeight: 1.15 }}>{p.question || "What are they saying?"}<div style={{ color: th.warm, fontSize: 34, marginTop: 6 }}>{p.question2 || "And how?"}</div></div>
        </Glass>
      </div>
      {shrink > 0 && (
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: "column", opacity: prog(t, b1, 0.6) }}>
          <div style={{ width: 170, height: 170, borderRadius: 44, background: `linear-gradient(140deg, ${th.accent}, ${th.accent2})`, display: "grid", placeItems: "center", transform: `scale(${mix(0.4, 1, prog(t, b1, 0.8))}) rotate(${mix(-12, 0, prog(t, b1, 0.8))}deg)`, boxShadow: `0 30px 80px ${th.accent}66` }}>
            <Icon name={p.revealIcon || "sparkle"} size={92} color="#fff" stroke={1.8} />
          </div>
          <WordsUp text={p.reveal || "A better way"} t={t} start={b1 + 0.3} size={92} style={{ marginTop: 40, justifyContent: "center" }} highlight={p.revealHighlight || [String(p.reveal || "A better way").split(" ").pop()]} />
          <div style={{ marginTop: 18, opacity: prog(t, b1 + 0.8, 0.6) }}><Pill>{p.revealSub || "A working demo"}</Pill></div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- the app: install, live call between two phones, auto upload
const StatusBar: React.FC<{ dark?: boolean }> = ({ dark }) => (
  <div style={{ display: "flex", justifyContent: "space-between", padding: "18px 26px 0", fontFamily: FONT_BODY, fontSize: 17, fontWeight: 600, color: dark ? "#0b1b29" : "#fff", opacity: 0.85 }}><span>10:42</span><span>5G ▮▮▮ 82%</span></div>
);

export const PhonesCall: React.FC<MotionProps> = (m) => {
  const th = useTheme();
  const { t, dur, p } = m;
  const b1 = m.beats[1] ?? dur * 0.38, b2 = m.beats[2] ?? dur * 0.78;
  const out = fadeOutAt(t, dur);
  // phase timing
  const split = prog(t, b1 - 0.1, 0.9, EASE_IN_OUT);        // A moves left, B comes in
  const ringStart = b1 + 0.5, answer = b1 + 1.6, hang = Math.min(b2 - 1.3, answer + 3.4);
  const inCall = t > answer && t < hang;
  const secs = Math.max(0, Math.floor((Math.min(t, hang) - answer) * 23)); // sped-up call timer
  const timer = `${String(Math.floor(secs / 60)).padStart(2, "0")}:${String(secs % 60).padStart(2, "0")}`;
  const ax = mix(960 - 160, 540, split), bx = mix(2100, 1070, split);
  const install = prog(t, 0.9, 1.8, EASE_IN_OUT);
  const iconDrop = prog(t, 0.5, 0.7);
  const fly = prog(t, hang + 0.2, 1.1, EASE_IN_OUT);
  const card = prog(t, hang + 0.9, 0.7);
  const doneToast = prog(t, b2, 0.6);
  const head = t < b1 - 0.1 ? 0 : t < b2 ? 1 : 2;
  const heads = p.heads || ["On every salesperson's phone", "Every customer call is recorded", "Sent to your dashboard. Nothing extra to do."];
  const app = p.appName || "The app", cust = p.customer || "Customer", rep = p.rep || "Salesperson";
  const hangSecs = Math.max(0, Math.floor((hang - answer) * 23));
  const callLen = p.callLength || `${Math.floor(hangSecs / 60)}:${String(hangSecs % 60).padStart(2, "0")}`;
  const apps = ["#F26D5B", "#4C8DD6", "#F5B841", "#3DD68C", "#9B7BF0", "#2CC3AE", "#E86FA8", "#7A8B99"];
  return (
    <AbsoluteFill style={{ opacity: out }}>
      <Backdrop t={t} />
      <div style={{ position: "absolute", top: 64, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
        <div key={head} style={{ opacity: prog(t, [0.3, b1, b2][head], 0.5) }}>
          <WordsUp text={heads[head]} t={t} start={[0.3, b1, b2][head]} size={60} style={{ justifyContent: "center" }} highlight={p.highlight || ["every", "Every", "recorded", "dashboard."]} />
        </div>
      </div>
      {/* phone A: salesperson */}
      <div style={{ position: "absolute", left: ax, top: 170, transform: `rotate(${mix(0, -4, split)}deg)` }}>
        <Phone w={310}>
          <StatusBar />
          {t < b1 + 0.3 ? (
            <div style={{ padding: "60px 30px", display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 24 }}>
              {apps.map((c, i) => <div key={i} style={{ width: 56, height: 56, borderRadius: 16, background: c, opacity: 0.85 }} />)}
              <div style={{ gridColumn: "span 4", display: "flex", flexDirection: "column", alignItems: "center", marginTop: 30, transform: `translateY(${(1 - iconDrop) * -200}px) scale(${mix(0.6, 1, iconDrop)})`, opacity: iconDrop }}>
                <div style={{ width: 110, height: 110, borderRadius: 30, background: `linear-gradient(140deg, ${th.accent}, ${th.accent2})`, display: "grid", placeItems: "center", position: "relative", boxShadow: `0 16px 40px ${th.accent}77` }}>
                  <Icon name="headset" size={60} color="#fff" />
                  <svg width={136} height={136} style={{ position: "absolute", left: -13, top: -13 }}><circle cx={68} cy={68} r={62} stroke="#fff" strokeWidth={5} fill="none" strokeDasharray={390} strokeDashoffset={390 * (1 - install)} strokeLinecap="round" transform="rotate(-90 68 68)" opacity={install < 1 ? 0.9 : 0} /></svg>
                </div>
                <div style={{ fontFamily: FONT_BODY, color: "#fff", fontSize: 22, fontWeight: 600, marginTop: 14 }}>{app}</div>
                <div style={{ fontFamily: FONT_BODY, color: install >= 1 ? th.good : "#cfe", fontSize: 19, marginTop: 6 }}>{install >= 1 ? "✓ Installed" : `Installing… ${Math.round(install * 100)}%`}</div>
              </div>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", paddingTop: 54, height: "100%" }}>
              <Avatar letter={p.customerInitial || initial(cust)} size={110} color={th.accent2} />
              <div style={{ fontFamily: FONT_DISPLAY, color: "#fff", fontSize: 30, fontWeight: 700, marginTop: 20, textAlign: "center", padding: "0 20px" }}>{cust}</div>
              <div style={{ fontFamily: FONT_BODY, color: "#b8c7d3", fontSize: 20, marginTop: 6 }}>{p.customerNumber || "Mobile"}</div>
              <div style={{ fontFamily: FONT_BODY, color: "#fff", fontSize: 24, marginTop: 14, fontVariantNumeric: "tabular-nums" }}>{t < answer ? "Calling…" : t < hang ? timer : "Call ended"}</div>
              {t > answer - 0.2 && t < hang + 0.6 && (
                <div style={{ marginTop: 22, display: "flex", alignItems: "center", gap: 10, background: "rgba(242,109,91,.18)", color: "#ff9a8c", fontFamily: FONT_BODY, fontWeight: 600, fontSize: 19, padding: "8px 16px", borderRadius: 999 }}>
                  <div style={{ width: 12, height: 12, borderRadius: "50%", background: th.alert, opacity: 0.5 + 0.5 * Math.abs(Math.sin(t * 4)) }} /> Recording
                </div>
              )}
              <div style={{ marginTop: 34 }}><VoiceBars t={t} n={14} h={56} color={th.accent} active={inCall ? 1 : 0.15} seed={7} /></div>
              <div style={{ marginTop: "auto", marginBottom: 56, width: 84, height: 84, borderRadius: "50%", background: t < hang ? th.alert : "#556", display: "grid", placeItems: "center", transform: "rotate(135deg)" }}><Icon name="phone" size={40} color="#fff" /></div>
              {doneToast > 0 && (
                <div style={{ position: "absolute", left: 18, right: 18, top: 60, background: "#fff", borderRadius: 22, padding: "18px 20px", transform: `translateY(${(1 - doneToast) * -160}px)`, boxShadow: "0 18px 40px rgba(0,0,0,.35)", fontFamily: FONT_BODY }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, color: "#5d6c78", fontSize: 16 }}><div style={{ width: 26, height: 26, borderRadius: 8, background: th.accent, display: "grid", placeItems: "center" }}><Icon name="headset" size={17} color="#fff" /></div>{app} · now</div>
                  <div style={{ fontWeight: 700, color: "#0b1b29", fontSize: 21, marginTop: 8 }}>{p.toastTitle || "✓ Call recorded and sent"}</div>
                  <div style={{ color: "#5d6c78", fontSize: 17, marginTop: 4 }}>{p.toastSub || "Nothing to tap."}</div>
                </div>
              )}
            </div>
          )}
        </Phone>
        <div style={{ textAlign: "center", marginTop: 18, opacity: split, fontFamily: FONT_BODY, color: th.muted, fontSize: 22 }}><b style={{ color: th.text }}>{rep}</b>{p.repRole === "" ? "" : ` · ${p.repRole || "salesperson"}`}</div>
      </div>
      {/* phone B: customer */}
      <div style={{ position: "absolute", left: bx, top: 170, transform: `rotate(${mix(0, 4, split)}deg)`, opacity: split }}>
        <Phone w={310}>
          <StatusBar />
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", paddingTop: 54, height: "100%" }}>
            <Avatar letter={p.repInitial || initial(p.caller || rep)} size={110} color={th.accent} />
            <div style={{ fontFamily: FONT_DISPLAY, color: "#fff", fontSize: 30, fontWeight: 700, marginTop: 20 }}>{p.caller || rep}</div>
            <div style={{ fontFamily: FONT_BODY, color: "#b8c7d3", fontSize: 20, marginTop: 6 }}>{p.callerSub || "Sales"}</div>
            <div style={{ fontFamily: FONT_BODY, color: "#fff", fontSize: 24, marginTop: 14, fontVariantNumeric: "tabular-nums" }}>{t < answer ? "Incoming call" : t < hang ? timer : "Call ended"}</div>
            <div style={{ marginTop: 34 + 46 }}><VoiceBars t={t + 0.7} n={14} h={56} color={th.warm} active={inCall ? 1 : 0.15} seed={11} /></div>
            {t < answer ? (
              <div style={{ marginTop: "auto", marginBottom: 56, display: "flex", gap: 90 }}>
                <div style={{ width: 84, height: 84, borderRadius: "50%", background: th.alert, display: "grid", placeItems: "center", transform: "rotate(135deg)" }}><Icon name="phone" size={40} color="#fff" /></div>
                <div style={{ width: 84, height: 84, borderRadius: "50%", background: th.good, display: "grid", placeItems: "center", transform: `scale(${1 + 0.12 * Math.abs(Math.sin(t * 6))})`, boxShadow: `0 0 0 ${10 + 10 * Math.abs(Math.sin(t * 6))}px ${th.good}33` }}><Icon name="phone" size={40} color="#fff" /></div>
              </div>
            ) : (
              <div style={{ marginTop: "auto", marginBottom: 56, width: 84, height: 84, borderRadius: "50%", background: t < hang ? th.alert : "#556", display: "grid", placeItems: "center", transform: "rotate(135deg)" }}><Icon name="phone" size={40} color="#fff" /></div>
            )}
          </div>
        </Phone>
        <div style={{ textAlign: "center", marginTop: 18, fontFamily: FONT_BODY, color: th.muted, fontSize: 22 }}><b style={{ color: th.text }}>{p.customerShort || cust}</b></div>
      </div>
      {/* voice link between the phones */}
      {inCall && (
        <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
          {[0, 1, 2].map((k) => {
            const u = ((t * 0.9 + k / 3) % 1);
            return <circle key={k} cx={mix(870, 1060, u)} cy={560 + Math.sin(u * Math.PI) * -60} r={8} fill={th.accent} opacity={Math.sin(u * Math.PI)} />;
          })}
        </svg>
      )}
      {/* upload: recording flies to the dashboard card */}
      {fly > 0 && fly < 1 && (
        <div style={{ position: "absolute", left: mix(690, 960, fly) - 60, top: mix(600, 140, fly), width: 120, height: 44, borderRadius: 999, background: th.accent, boxShadow: `0 0 40px ${th.accent}`, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, color: "#fff", fontFamily: FONT_BODY, fontWeight: 700, fontSize: 18 }}><Icon name="mic" size={20} color="#fff" />{callLen}</div>
      )}
      {card > 0 && (
        <Glass style={{ position: "absolute", left: 960 - 290, top: 165 + (1 - card) * 20, width: 580, padding: "18px 26px", opacity: card * (1 - prog(t, b2 + 1.5, 0.5)), display: "flex", alignItems: "center", gap: 18 }}>
          <div style={{ width: 54, height: 54, borderRadius: 14, background: `${th.accent}33`, display: "grid", placeItems: "center" }}><Icon name="chart" size={30} color={th.accent} /></div>
          <div style={{ fontFamily: FONT_BODY, flex: 1 }}>
            <div style={{ color: th.text, fontWeight: 700, fontSize: 23 }}>{p.cardTitle || "New call on your dashboard"}</div>
            <div style={{ color: th.muted, fontSize: 19, marginTop: 3 }}>{cust} · {callLen} · {rep}</div>
          </div>
          <Pill color={th.good} bg={`${th.good}22`} size={18}>{p.receivedLabel || "✓ Received"}</Pill>
        </Glass>
      )}
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- value: heard -> checked -> coached, then next steps
export const Value: React.FC<MotionProps> = (m) => {
  const th = useTheme();
  const { t, dur, p } = m;
  const b1 = m.beats[1] ?? dur * 0.4, b2 = m.beats[2] ?? dur * 0.75;
  // cues c1, c2, c3 (old names heard, checked, better still work); s2, s3 (old: paper, pilot) time the roadmap steps
  const c1 = cue(m, "c1", cue(m, "heard", 0.6)), c2 = cue(m, "c2", cue(m, "checked", 2.2)), c3 = cue(m, "c3", cue(m, "better", 3.8));
  const s2 = m.cues.s2 ?? m.cues.paper, s3 = m.cues.s3 ?? m.cues.pilot;
  const titles: string[] = p.titles || ["Every call heard", "Every promise checked", "Every salesperson coached"];
  const coach = p.coachName || "Salesperson";
  const lift = prog(t, b1 - 0.2, 0.9, EASE_IN_OUT);
  const out = fadeOutAt(t, dur);
  const cardW = 470, gap = 50, x0 = 960 - (cardW * 3 + gap * 2) / 2;
  const cards = [
    { at: c1, icon: "headset", title: titles[0], color: th.accent },
    { at: c2, icon: "shield", title: titles[1], color: th.warm },
    { at: c3, icon: "star", title: titles[2], color: th.good },
  ];
  const stars = Math.min(4, 2 + 2 * prog(t, c3 + 0.6, 1.6));
  const stepTitles: string[] = p.steps || [p.step1 || "Test it with your team", p.step2 || "Connect your data", p.step3 || "Run a pilot"];
  const stepIcons: string[] = p.stepIcons || ["phoneTest", "plug", "users"];
  const steps = stepTitles.slice(0, 3).map((title, i) => ({ at: [b1 + 0.6, s2 ?? b1 + 2.4, s3 ?? b2 + 0.3][i], icon: stepIcons[i] || "check", title }));
  const lineU = prog(t, b1 + 0.3, Math.max(1, ((s3 ?? b2) - b1)), EASE_IN_OUT);
  return (
    <AbsoluteFill style={{ opacity: out }}>
      <Backdrop t={t} />
      <div style={{ position: "absolute", left: 0, right: 0, top: mix(150, 70, lift), transform: `scale(${mix(1, 0.62, lift)})`, transformOrigin: "50% 0%" }}>
        {cards.map((c, i) => {
          const u = prog(t, c.at, 0.8);
          return (
            <Glass key={i} style={{ position: "absolute", left: x0 + i * (cardW + gap), top: (1 - u) * 60, width: cardW, height: 560, opacity: u, padding: 38, boxSizing: "border-box", borderColor: `${c.color}55` }}>
              <div style={{ width: 76, height: 76, borderRadius: 22, background: `${c.color}26`, display: "grid", placeItems: "center" }}><Icon name={c.icon} size={42} color={c.color} /></div>
              <div style={{ fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 42, color: th.text, marginTop: 26, lineHeight: 1.1 }}>{c.title}</div>
              <div style={{ marginTop: 34 }}>
                {i === 0 && (
                  <div>
                    <VoiceBars t={t} n={22} h={70} color={c.color} seed={21} />
                    {(p.checklist || ["Recorded", "Transcribed", "Summarised"]).map((s: string, k: number) => {
                      const v = prog(t, c.at + 0.6 + k * 0.35, 0.4);
                      return <div key={k} style={{ fontFamily: FONT_BODY, fontSize: 26, color: th.text, marginTop: 16, opacity: v, display: "flex", alignItems: "center", gap: 12 }}><Icon name="check" size={26} color={c.color} stroke={3} />{s}</div>;
                    })}
                  </div>
                )}
                {i === 1 && (
                  <div style={{ position: "relative" }}>
                    <div style={{ background: "rgba(255,255,255,.1)", borderRadius: "22px 22px 22px 6px", padding: "20px 24px", fontFamily: FONT_BODY, fontSize: 27, color: th.text, opacity: prog(t, c.at + 0.4, 0.5) }}>“{p.promise || "I can give you a discount on this, I promise."}”</div>
                    {p.promiseAr && <div style={{ fontFamily: FONT_AR, fontSize: 24, color: th.muted, marginTop: 10, textAlign: "right", opacity: prog(t, c.at + 0.6, 0.5) }}>{p.promiseAr}</div>}
                    {(() => {
                      const s = prog(t, c.at + 1.2, 0.45);
                      return <div style={{ position: "absolute", left: 40, top: 150, transform: `rotate(-8deg) scale(${mix(2.2, 1, s)})`, opacity: s, border: `5px solid ${c.color}`, color: c.color, fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 36, padding: "10px 22px", borderRadius: 14, letterSpacing: 1 }}>{p.stamp || "NEEDS APPROVAL"}</div>;
                    })()}
                  </div>
                )}
                {i === 2 && (
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: 18 }}><Avatar letter={p.coachInitial || initial(coach)} size={84} color={c.color} /><div style={{ fontFamily: FONT_BODY, color: th.text, fontSize: 28, fontWeight: 600 }}>{coach}<div style={{ color: th.muted, fontSize: 21, fontWeight: 400 }}>{p.coachSub || "Coaching tip received"}</div></div></div>
                    <div style={{ display: "flex", gap: 10, marginTop: 30 }}>
                      {[0, 1, 2, 3, 4].map((k) => {
                        const f = Math.max(0, Math.min(1, stars - k));
                        return <div key={k} style={{ position: "relative" }}><Icon name="star" size={58} color="rgba(255,255,255,.2)" /><div style={{ position: "absolute", inset: 0, width: 58 * f, overflow: "hidden" }}><svg width={58} height={58} viewBox="0 0 24 24"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" fill={c.color} /></svg></div></div>;
                      })}
                    </div>
                    <svg width={380} height={90} style={{ marginTop: 22 }}><path d="M5 80 C 90 75, 150 60, 210 45 S 320 15, 375 8" stroke={c.color} strokeWidth={5} fill="none" strokeDasharray={420} strokeDashoffset={420 * (1 - prog(t, c.at + 0.8, 1.8))} strokeLinecap="round" /></svg>
                  </div>
                )}
              </div>
            </Glass>
          );
        })}
      </div>
      {lift > 0 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 560, opacity: lift }}>
          <div style={{ textAlign: "center", fontFamily: FONT_BODY, letterSpacing: 4, fontWeight: 700, color: th.accent, fontSize: 22, textTransform: "uppercase" }}>{p.stepsLabel || "Next steps"}</div>
          <svg width={1920} height={160} style={{ position: "absolute", top: 80 }}><line x1={360} y1={80} x2={mix(360, 1560, lineU)} y2={80} stroke={th.accent} strokeWidth={4} strokeLinecap="round" opacity={0.7} /></svg>
          {steps.map((s, i) => {
            const u = prog(t, s.at, 0.7);
            const x = 360 + i * 600;
            return (
              <div key={i} style={{ position: "absolute", left: x - 170, top: 108, width: 340, display: "flex", flexDirection: "column", alignItems: "center", opacity: u, transform: `translateY(${(1 - u) * 30}px)` }}>
                <div style={{ width: 104, height: 104, borderRadius: "50%", background: `linear-gradient(140deg, ${th.accent}, ${th.accent2})`, display: "grid", placeItems: "center", boxShadow: `0 0 0 10px ${th.accent}22, 0 20px 40px rgba(0,0,0,.35)` }}><Icon name={s.icon} size={50} color="#fff" /></div>
                <div style={{ fontFamily: FONT_BODY, color: th.muted, fontSize: 20, marginTop: 20, fontWeight: 700, letterSpacing: 2 }}>STEP {i + 1}</div>
                <div style={{ fontFamily: FONT_DISPLAY, color: th.text, fontSize: 32, fontWeight: 800, textAlign: "center", marginTop: 6, lineHeight: 1.15 }}>{s.title}</div>
              </div>
            );
          })}
        </div>
      )}
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- outro
export const Outro: React.FC<MotionProps> = (m) => {
  const th = useTheme();
  const { t, dur, p } = m;
  const out = interpolate(t, [dur - 0.8, dur], [1, 0], clamp);
  return (
    <AbsoluteFill style={{ opacity: out }}>
      <Backdrop t={t} />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: "column" }}>
        {m.logo && <div style={{ background: "#fff", borderRadius: 26, padding: "18px 34px", transform: `scale(${mix(0.8, 1, prog(t, 0, 0.8))})`, opacity: prog(t, 0, 0.5), boxShadow: "0 24px 60px rgba(0,0,0,.4)" }}><Img src={staticFile(m.logo)} style={{ height: 96, display: "block" }} /></div>}
        <WordsUp text={p.title || "Thank you"} t={t} start={0.4} size={110} style={{ marginTop: 50, justifyContent: "center" }} />
        <div style={{ fontFamily: FONT_BODY, fontSize: 34, color: th.muted, marginTop: 20, opacity: prog(t, 0.9, 0.6) }}>{p.subtitle || ""}</div>
        {p.cta && <div style={{ marginTop: 44, opacity: prog(t, 1.3, 0.6), transform: `translateY(${(1 - prog(t, 1.3, 0.6)) * 20}px) scale(${1 + 0.03 * Math.sin(Math.max(0, t - 2) * 2.4)})` }}><Pill size={40} color="#fff" bg={th.accent}>{p.cta}</Pill></div>}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};


// ================================================================ beyond v2: more reusable b-roll
// Every text and number comes from props. A number is shown only when the story gives it.

// ---------------------------------------------------------------- statement: a line with no app screen, never a plain card
// props: lines[] (one headline per narration line; default: the narration), kicker, highlight[], icons[]
export const Statement: React.FC<MotionProps> = (m) => {
  const th = useTheme();
  const { t, dur, p } = m;
  const out = fadeOutAt(t, dur);
  const lines: string[] = (p.lines && p.lines.length ? p.lines : [p.title || ""]).map(String);
  const at = (i: number) => (i === 0 ? 0.2 : (m.beats[i] ?? (dur * i) / lines.length));
  let cur = 0;
  for (let i = 0; i < lines.length; i++) if (t >= at(i) - 0.15) cur = i;
  const icons: string[] = p.icons || ["sparkle", "chart", "check", "users", "bolt"];
  const spin = t * 0.35;
  return (
    <AbsoluteFill style={{ opacity: out }}>
      <Backdrop t={t} />
      {/* orbit: icon chips circle a glowing core, so the frame always moves */}
      <div style={{ position: "absolute", left: 1400, top: 540, width: 0, height: 0 }}>
        <div style={{ position: "absolute", left: -110, top: -110, width: 220, height: 220, borderRadius: "50%", background: `radial-gradient(circle, ${th.accent}88 0%, ${th.accent}00 70%)`, transform: `scale(${1 + 0.08 * Math.sin(t * 2)})` }} />
        <div style={{ position: "absolute", left: -260, top: -260, width: 520, height: 520, borderRadius: "50%", border: `1.5px dashed ${th.line}`, transform: `rotate(${spin * 30}deg)` }} />
        {icons.slice(0, 6).map((ic, i) => {
          const a = spin + (i / Math.min(6, icons.length)) * Math.PI * 2;
          const u = prog(t, 0.3 + i * 0.15, 0.7);
          const c = [th.accent, th.warm, th.good, th.accent2, th.alert, th.accent][i];
          return (
            <Glass key={i} style={{ position: "absolute", left: Math.cos(a) * 260 - 44, top: Math.sin(a) * 260 - 44, width: 88, height: 88, borderRadius: 26, display: "grid", placeItems: "center", opacity: u, transform: `scale(${mix(0.4, 1, u)})` }}>
              <Icon name={ic} size={44} color={c} />
            </Glass>
          );
        })}
        <div style={{ position: "absolute", left: -60, top: -60, width: 120, height: 120, borderRadius: 34, background: `linear-gradient(140deg, ${th.accent}, ${th.accent2})`, display: "grid", placeItems: "center", boxShadow: `0 20px 60px ${th.accent}66`, transform: `scale(${mix(0.5, 1, prog(t, 0.1, 0.8))})` }}>
          <Icon name={p.icon || icons[0]} size={60} color="#fff" />
        </div>
      </div>
      <div style={{ position: "absolute", left: 160, top: 0, bottom: 0, width: 960, display: "flex", flexDirection: "column", justifyContent: "center" }}>
        {p.kicker && <div style={{ marginBottom: 30, opacity: prog(t, 0.1, 0.5) }}><Pill>{p.kicker}</Pill></div>}
        <div style={{ position: "relative", height: 380 }}>
          {lines.map((ln, i) => {
            if (Math.abs(i - cur) > 1) return null;
            const gone = i < cur ? prog(t, at(cur) - 0.15, 0.5, EASE_IN_OUT) : 0;
            if (gone >= 1) return null;
            return (
              <div key={i} style={{ position: "absolute", left: 0, top: 0, right: 0, opacity: 1 - gone, transform: `translateY(${-gone * 60}px)` }}>
                <WordsUp text={ln} t={t} start={at(i)} size={ln.length > 110 ? 52 : ln.length > 70 ? 62 : 80} highlight={p.highlight || []} stagger={0.05} />
              </div>
            );
          })}
        </div>
        <div style={{ height: 6, width: 360 * prog(t, 0.6, 1), background: `linear-gradient(90deg, ${th.accent}, ${th.accent2})`, borderRadius: 6 }} />
        {lines.length > 1 && (
          <div style={{ display: "flex", gap: 10, marginTop: 30 }}>
            {lines.map((_, i) => <div key={i} style={{ width: i === cur ? 42 : 12, height: 12, borderRadius: 6, background: i <= cur ? th.accent : th.line }} />)}
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- chapter: a short chapter opener (story.chapterCards: true)
// props: no, total, title, sub
export const Chapter: React.FC<MotionProps> = (m) => {
  const th = useTheme();
  const { t, dur, p } = m;
  const out = fadeOutAt(t, dur, 0.35);
  const push = interpolate(t, [dur - 0.4, dur], [0, -80], { ...clamp, easing: EASE_IN_OUT });
  const num = String(p.no || 1).padStart(2, "0");
  return (
    <AbsoluteFill style={{ opacity: out }}>
      <Backdrop t={t} />
      <AbsoluteFill style={{ justifyContent: "center", paddingLeft: 200, transform: `translateY(${push}px)` }}>
        <div style={{ display: "flex", alignItems: "center", gap: 60 }}>
          <div style={{ fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 300, lineHeight: 1, color: "transparent", WebkitTextStroke: `3px ${th.accent}`, transform: `translateX(${(1 - prog(t, 0, 0.7)) * -80}px)`, opacity: prog(t, 0, 0.5) }}>{num}</div>
          <div>
            <div style={{ fontFamily: FONT_BODY, fontWeight: 700, letterSpacing: 5, color: th.accent, fontSize: 24, opacity: prog(t, 0.15, 0.5) }}>PART {p.no || 1}{p.total ? ` OF ${p.total}` : ""}</div>
            <WordsUp text={p.title || ""} t={t} start={0.25} size={100} style={{ marginTop: 10, maxWidth: 1100 }} />
            {p.sub && <div style={{ fontFamily: FONT_BODY, fontSize: 34, color: th.muted, marginTop: 16, opacity: prog(t, 0.6, 0.5) }}>{p.sub}</div>}
          </div>
        </div>
        {p.total > 1 && (
          <div style={{ display: "flex", gap: 12, marginTop: 60 }}>
            {Array.from({ length: p.total }).map((_, i) => <div key={i} style={{ width: i + 1 === p.no ? 80 * prog(t, 0.3, 0.6) + 16 : 16, height: 8, borderRadius: 4, background: i + 1 <= p.no ? th.accent : th.line }} />)}
          </div>
        )}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- steps: a roadmap / process drawn on cue
// props: title, steps[] (strings or { title, sub, icon }), cues s1..sN (spoken words); default: spread over the scene
export const Steps: React.FC<MotionProps> = (m) => {
  const th = useTheme();
  const { t, dur, p } = m;
  const out = fadeOutAt(t, dur);
  const steps: { title: string; sub?: string; icon?: string }[] = (p.steps || []).map((s: any) => (typeof s === "string" ? { title: s } : s));
  const n = Math.max(1, steps.length);
  const at = (i: number) => m.cues[`s${i + 1}`] ?? 0.8 + ((dur - 2) * i) / n;
  const x0 = 260, x1 = 1660, xs = (i: number) => (n === 1 ? 960 : x0 + ((x1 - x0) * i) / (n - 1));
  let cur = -1;
  for (let i = 0; i < n; i++) if (t >= at(i)) cur = i;
  const lineTo = cur < 0 ? x0 : xs(cur) + (cur < n - 1 ? (xs(cur + 1) - xs(cur)) * 0.5 * prog(t, at(cur) + 0.3, 1.2) : 0);
  const dot = mix(x0, lineTo, prog(t, 0.4, 0.8));
  return (
    <AbsoluteFill style={{ opacity: out }}>
      <Backdrop t={t} />
      {p.title && <div style={{ position: "absolute", top: 150, left: 0, right: 0, display: "flex", justifyContent: "center" }}><WordsUp text={p.title} t={t} start={0.2} size={72} highlight={p.highlight || []} style={{ justifyContent: "center" }} /></div>}
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <line x1={x0} y1={560} x2={x1} y2={560} stroke={th.line} strokeWidth={4} strokeDasharray="2 14" strokeLinecap="round" />
        <line x1={x0} y1={560} x2={Math.max(x0, cur < 0 ? x0 : lineTo)} y2={560} stroke={th.accent} strokeWidth={5} strokeLinecap="round" />
        <circle cx={dot} cy={560} r={12} fill="#fff" opacity={0.9} />
        <circle cx={dot} cy={560} r={24 + 8 * Math.sin(t * 4)} fill={th.accent} opacity={0.25} />
      </svg>
      {steps.map((s, i) => {
        const u = prog(t, at(i), 0.7);
        const active = i === cur;
        return (
          <div key={i} style={{ position: "absolute", left: xs(i) - 180, top: 500, width: 360, display: "flex", flexDirection: "column", alignItems: "center", opacity: mix(0.25, 1, u) }}>
            <div style={{ width: 120, height: 120, borderRadius: "50%", background: u > 0.05 ? `linear-gradient(140deg, ${th.accent}, ${th.accent2})` : "rgba(255,255,255,.08)", display: "grid", placeItems: "center", transform: `scale(${mix(0.6, 1, u) * (active ? 1 + 0.04 * Math.sin(t * 5) : 1)})`, boxShadow: active ? `0 0 0 14px ${th.accent}22, 0 24px 50px rgba(0,0,0,.4)` : "0 20px 40px rgba(0,0,0,.3)" }}>
              {u > 0.05 ? <Icon name={s.icon || "check"} size={56} color="#fff" /> : <div style={{ fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 40, color: th.muted }}>{i + 1}</div>}
            </div>
            <div style={{ fontFamily: FONT_BODY, color: th.muted, fontSize: 20, marginTop: 24, fontWeight: 700, letterSpacing: 2 }}>STEP {i + 1}</div>
            <div style={{ fontFamily: FONT_DISPLAY, color: th.text, fontSize: 34, fontWeight: 800, textAlign: "center", marginTop: 6, lineHeight: 1.15, transform: `translateY(${(1 - u) * 20}px)` }}>{s.title}</div>
            {s.sub && <div style={{ fontFamily: FONT_BODY, color: th.muted, fontSize: 24, textAlign: "center", marginTop: 8, opacity: u }}>{s.sub}</div>}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- dataflow: items stream from a source through a hub into bins
// props: source { label, icon }, hub { label, icon }, bins [{ label, icon, color, value? }], count (dots, default 42), title
export const DataFlow: React.FC<MotionProps> = (m) => {
  const th = useTheme();
  const { t, dur, p } = m;
  const out = fadeOutAt(t, dur);
  const src = { label: "Incoming", icon: "doc", ...(p.source || {}) }, hub = { label: "AI", icon: "sparkle", ...(p.hub || {}) };
  const bins: any[] = (p.bins && p.bins.length ? p.bins : [{ label: "Sorted", icon: "check" }, { label: "Flagged", icon: "flag", color: "warm" }, { label: "Done", icon: "chart", color: "good" }]).slice(0, 4);
  const N = Math.min(80, p.count || 42);
  const S = { x: 250, y: 560 }, Hb = { x: 960, y: 560 };
  const binY = (k: number) => 560 + (k - (bins.length - 1) / 2) * 230;
  const window = Math.max(2, dur - 3.2);
  // arrivals skewed so the first frame already has motion, then faster and faster
  const start = (i: number) => 0.3 + Math.pow(hash(i + 7), 1.6) * window;
  const T1 = 1.1, T2 = 0.9;
  const passed = Array.from({ length: N }).map((_, i) => start(i) + T1);
  const pulse = passed.reduce((a, pt) => Math.max(a, t >= pt && t < pt + 0.35 ? 1 - (t - pt) / 0.35 : 0), 0);
  const landed = (k: number) => passed.filter((pt, i) => i % bins.length === k && t >= pt + T2).length;
  const total = (k: number) => Array.from({ length: N }).filter((_, i) => i % bins.length === k).length;
  const node = (x: number, y: number, label: string, icon: string, c: string, u: number, scale = 1) => (
    <div style={{ position: "absolute", left: x - 90, top: y - 90, width: 180, display: "flex", flexDirection: "column", alignItems: "center", opacity: u, transform: `scale(${mix(0.6, 1, u) * scale})` }}>
      <Glass style={{ width: 150, height: 150, borderRadius: 40, display: "grid", placeItems: "center", borderColor: `${c}66` }}><Icon name={icon} size={70} color={c} /></Glass>
      <div style={{ fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 30, color: th.text, marginTop: 16, whiteSpace: "nowrap" }}>{label}</div>
    </div>
  );
  return (
    <AbsoluteFill style={{ opacity: out }}>
      <Backdrop t={t} />
      {p.title && <div style={{ position: "absolute", top: 70, left: 0, right: 0, display: "flex", justifyContent: "center" }}><WordsUp text={p.title} t={t} start={0.2} size={60} highlight={p.highlight || []} style={{ justifyContent: "center" }} /></div>}
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <path d={`M ${S.x + 80} ${S.y} L ${Hb.x - 90} ${Hb.y}`} stroke={th.line} strokeWidth={3} strokeDasharray="3 12" />
        {bins.map((_, k) => <path key={k} d={`M ${Hb.x + 90} ${Hb.y} C ${Hb.x + 300} ${Hb.y}, 1300 ${binY(k)}, 1520 ${binY(k)}`} stroke={th.line} strokeWidth={3} fill="none" strokeDasharray="3 12" />)}
        {Array.from({ length: N }).map((_, i) => {
          const s0 = start(i), k = i % bins.length, c = col(th, bins[k].color) || th.accent;
          if (t < s0 || t > s0 + T1 + T2) return null;
          if (t < s0 + T1) {
            const u = (t - s0) / T1;
            return <circle key={i} cx={mix(S.x + 80, Hb.x - 90, u)} cy={S.y + Math.sin(u * Math.PI) * (hash(i) - 0.5) * 120} r={9} fill="#fff" opacity={0.9} />;
          }
          const u = EASE_OUT((t - s0 - T1) / T2);
          const x = mix(Hb.x + 90, 1520, u), y = mix(Hb.y, binY(k), Math.pow(u, 0.7));
          return <circle key={i} cx={x} cy={y} r={10} fill={c} style={{ filter: `drop-shadow(0 0 8px ${c})` }} />;
        })}
      </svg>
      {node(S.x, S.y, src.label, src.icon, th.muted, prog(t, 0, 0.6))}
      <div style={{ position: "absolute", left: Hb.x - 130, top: Hb.y - 130, width: 260, height: 260, borderRadius: "50%", border: `3px solid ${th.accent}`, opacity: 0.6 * pulse, transform: `scale(${1 + 0.25 * (1 - pulse)})` }} />
      {node(Hb.x, Hb.y, hub.label, hub.icon, th.accent, prog(t, 0.15, 0.6), 1.15 + 0.05 * pulse)}
      {bins.map((b, k) => {
        const c = col(th, b.color) || th.accent, u = prog(t, 0.3 + k * 0.15, 0.6), L = landed(k), T = total(k);
        const done = L >= T, v = prog(t, (passed.filter((_, i) => i % bins.length === k).pop() || 0) + T2, 0.5);
        return (
          <Glass key={k} style={{ position: "absolute", left: 1530, top: binY(k) - 80, width: 330, height: 160, padding: "20px 26px", boxSizing: "border-box", opacity: u, transform: `translateX(${(1 - u) * 60}px)`, borderColor: `${c}66` }}>
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <Icon name={b.icon || "check"} size={36} color={c} />
              <div style={{ fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 30, color: th.text }}>{b.label}</div>
            </div>
            <div style={{ height: 10, borderRadius: 5, background: th.line, marginTop: 22, overflow: "hidden" }}><div style={{ height: "100%", width: `${(100 * L) / Math.max(1, T)}%`, background: c, borderRadius: 5 }} /></div>
            {b.value != null && done && <div style={{ fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 30, color: c, marginTop: 10, opacity: v, transform: `translateY(${(1 - v) * 10}px)` }}>{b.value}</div>}
          </Glass>
        );
      })}
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- stack: ROI acted out. A pile of work, a person gets through a few, then AI does all of it
// props: total (cards on screen, default 40), reviewed (by hand, default 3), flagged (picked for action, default 3),
//        before (label for the manual result), after (label for the AI result), person (label), icon, ai (hub label), flagLabel
//        cues: ai (the word where AI takes over; default line 2)
export const Stack: React.FC<MotionProps> = (m) => {
  const th = useTheme();
  const { t, dur, p } = m;
  const out = fadeOutAt(t, dur);
  const N = Math.max(8, Math.min(60, p.total || 40)), R = Math.max(1, Math.min(N - 1, p.reviewed ?? 3)), F = Math.max(0, Math.min(N, p.flagged ?? 3));
  const ai = cue(m, "ai", beat(m, 1, 0.5));
  const deal = (i: number) => 0.3 + 1.6 * Math.pow(i / N, 0.55); // gaps shrink: faster and faster
  const manualAt = (k: number) => 2.1 + k * Math.max(0.5, Math.min(1.1, (ai - 2.6) / R)); // slow, one at a time
  const flip = (i: number) => ai + 0.4 + i * 0.03;
  const score = (i: number) => Math.round(42 + hash(i + 31) * 56);
  const order = Array.from({ length: N }, (_, i) => i).sort((a, b) => score(a) - score(b));
  const low = new Set(order.slice(0, F));
  const cols = N > 40 ? 10 : 8, gx = 1010, gy = 260, cw = 96, ch = 64, gap = 14;
  const rank = (i: number) => order.indexOf(i);
  const clockSpin = t < ai ? t * 540 : ai * 540 + 8 * Math.sin(Math.min(1, (t - ai) * 4) * Math.PI);
  const cardEl = (i: number, style: React.CSSProperties, face: "back" | "score") => {
    const c = score(i) < 60 ? th.alert : score(i) < 78 ? th.warm : th.good;
    return (
      <div key={i} style={{ position: "absolute", width: cw, height: ch, borderRadius: 12, ...style }}>
        {face === "back" ? (
          <div style={{ width: "100%", height: "100%", borderRadius: 12, background: "linear-gradient(140deg,#24435c,#16304a)", border: "1.5px solid rgba(255,255,255,.14)", display: "grid", placeItems: "center", boxShadow: "0 6px 14px rgba(0,0,0,.35)" }}><Icon name={p.icon || "phone"} size={26} color="rgba(255,255,255,.6)" /></div>
        ) : (
          <div style={{ width: "100%", height: "100%", borderRadius: 12, background: "#fff", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 24, color: "#0b1b29", boxShadow: low.has(i) ? `0 0 0 4px ${th.alert}, 0 8px 18px rgba(0,0,0,.35)` : "0 6px 14px rgba(0,0,0,.3)" }}><div style={{ width: 12, height: 12, borderRadius: "50%", background: c }} />{score(i)}</div>
        )}
      </div>
    );
  };
  const phase2 = prog(t, ai, 0.6);
  return (
    <AbsoluteFill style={{ opacity: out }}>
      <Backdrop t={t} />
      {/* warm tint in the manual world, gone when AI takes over */}
      <AbsoluteFill style={{ background: `radial-gradient(60% 60% at 30% 55%, ${th.warm}22, transparent 70%)`, opacity: 1 - phase2 }} />
      {/* the person and a clock that spins while they work */}
      <div style={{ position: "absolute", left: 170, top: 330, display: "flex", flexDirection: "column", alignItems: "center", opacity: prog(t, 0, 0.5) }}>
        <Avatar letter={initial(p.person, "M")} size={120} color={th.accent2} />
        <div style={{ fontFamily: FONT_BODY, fontWeight: 600, fontSize: 26, color: th.text, marginTop: 14 }}>{p.person || "Manager"}</div>
        <div style={{ marginTop: 40, width: 110, height: 110, borderRadius: "50%", border: `5px solid ${t < ai ? th.warm : th.good}`, position: "relative" }}>
          <div style={{ position: "absolute", left: 52, top: 14, width: 6, height: 42, borderRadius: 3, background: th.text, transformOrigin: "3px 41px", transform: `rotate(${clockSpin}deg)` }} />
          <div style={{ position: "absolute", left: 50, top: 50, width: 10, height: 10, borderRadius: 5, background: th.text }} />
        </div>
      </div>
      {/* reviewed-by-hand pile */}
      <div style={{ position: "absolute", left: 430, top: 760, fontFamily: FONT_BODY, color: th.muted, fontSize: 22, opacity: prog(t, 2, 0.5) * (1 - phase2) }}>{p.reviewedLabel || "Reviewed"}</div>
      {Array.from({ length: N }).map((_, i) => {
        const u = prog(t, deal(i), 0.45);
        if (u <= 0) return null;
        const px = 560 + (hash(i) - 0.5) * 60, py = 470 - i * 3, rot = (hash(i + 99) - 0.5) * 16;
        const isManual = i >= N - R, k = N - 1 - i; // the top cards get reviewed first
        let x = px, y = py - (1 - u) * 700, r = rot * u, op = 1;
        if (isManual) { const v = prog(t, manualAt(k), 0.7, EASE_IN_OUT); x = mix(x, 430 + k * 20, v); y = mix(y, 680 - k * 4, v); r = mix(r, -4, v); }
        else if (t > manualAt(R - 1) + 0.8 && t < ai) op = 0.45; // the rest wait, unheard
        if (t >= flip(rank(i)) - 0.4) {
          const f = prog(t, flip(rank(i)), 0.55, EASE_IN_OUT), rk = rank(i);
          const tx = gx + (rk % cols) * (cw + gap), ty = gy + Math.floor(rk / cols) * (ch + gap);
          return cardEl(i, { left: mix(x, tx, f), top: mix(y, ty, f), transform: `rotate(${mix(r, 0, f)}deg) rotateY(${f < 0.5 ? f * 180 : (1 - f) * 180}deg)`, opacity: 1 }, f < 0.5 ? "back" : "score");
        }
        return cardEl(i, { left: x, top: y, transform: `rotate(${r}deg)`, opacity: op }, "back");
      })}
      {/* AI hub that takes the stack */}
      <div style={{ position: "absolute", left: 790, top: 150, opacity: phase2, transform: `scale(${mix(0.6, 1, phase2)})` }}><Pill size={26} color="#fff" bg={th.accent}><Icon name="sparkle" size={26} color="#fff" />{p.ai || "AI"}</Pill></div>
      {F > 0 && Array.from(low).map((i, k) => {
        const rk = rank(i), v = prog(t, flip(N) + 0.5 + k * 0.15, 0.4);
        return <div key={i} style={{ position: "absolute", left: gx + (rk % cols) * (cw + gap) - 6, top: gy + Math.floor(rk / cols) * (ch + gap) - 30, opacity: v, transform: `scale(${mix(1.6, 1, v)})`, fontFamily: FONT_BODY, fontWeight: 700, fontSize: 16, color: "#fff", background: th.alert, borderRadius: 8, padding: "3px 8px", whiteSpace: "nowrap" }}>{p.flagLabel || "act on this"}</div>;
      })}
      {/* result labels, only when the story gives them */}
      {p.before && <Glass style={{ position: "absolute", left: 150, top: 860, padding: "18px 28px", opacity: prog(t, manualAt(R - 1) + 0.7, 0.5) * (1 - phase2), fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 36, color: th.warm }}>{p.before}</Glass>}
      {p.after && <Glass style={{ position: "absolute", left: gx, top: 860, padding: "18px 28px", opacity: prog(t, flip(N) + 0.6, 0.5), fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 36, color: th.good }}>{p.after}</Glass>}
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- beforeafter: the old way vs the new way, revealed by a moving split handle
// props: before { title, items[] }, after { title, items[] }, cues: after (word where the new way appears; default line 2)
// The two lists share one layout; the old way is laid over the new one up to the handle.
// The handle stops left of the content (6%), so the new list is fully shown.
export const BeforeAfter: React.FC<MotionProps> = (m) => {
  const th = useTheme();
  const { t, dur, p } = m;
  const out = fadeOutAt(t, dur);
  const B = { title: "Before", items: [], ...(p.before || {}) }, A = { title: "After", items: [], ...(p.after || {}) };
  const sw = cue(m, "after", beat(m, 1, 0.45));
  // handle: hold right (old way shows), sweep left past the content with one overshoot, then drift a little
  const go = prog(t, sw, 0.9, Easing.bezier(0.12, 0.9, 0.2, 1));
  const hx = (mix(0.9, 0.06, go) + 0.008 * Math.sin(t * 1.3)) * 1920;
  const panel = (side: typeof B, good: boolean, tStart: number) => {
    const c = good ? th.good : th.alert;
    return (
      <AbsoluteFill style={{ padding: "150px 170px", background: good ? "transparent" : "rgba(10,15,20,.55)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <Pill color={c} bg={`${c}22`} size={26}>{side.title}</Pill>
        </div>
        <div style={{ marginTop: 50, display: "flex", flexDirection: "column", gap: 26 }}>
          {(side.items as string[]).map((it, k) => {
            const u = prog(t, tStart + 0.3 + k * 0.35, 0.5);
            return (
              <Glass key={k} style={{ display: "flex", alignItems: "center", gap: 22, padding: "22px 30px", width: 760, opacity: u, transform: `translateX(${(1 - u) * (good ? 40 : -40)}px)`, filter: good ? undefined : "saturate(.4)" }}>
                <div style={{ width: 52, height: 52, borderRadius: 16, background: `${c}26`, display: "grid", placeItems: "center" }}><Icon name={good ? "check" : "x"} size={30} color={c} stroke={3} /></div>
                <div style={{ fontFamily: FONT_BODY, fontWeight: 600, fontSize: 34, color: good ? th.text : th.muted }}>{it}</div>
              </Glass>
            );
          })}
        </div>
      </AbsoluteFill>
    );
  };
  return (
    <AbsoluteFill style={{ opacity: out }}>
      <Backdrop t={t} />
      {/* after (full width), with before laid over it up to the handle */}
      {/* both lists sit in the same place, so the handle reveals the new way over the old one */}
      <AbsoluteFill style={{ background: `radial-gradient(60% 60% at 30% 40%, ${th.accent}22, transparent 70%)` }} />
      {panel(A, true, sw)}
      <AbsoluteFill style={{ clipPath: `inset(0 ${1920 - hx}px 0 0)` }}>
        <AbsoluteFill style={{ background: `linear-gradient(160deg, #1d1a18, ${th.ink})` }} />
        <AbsoluteFill style={{ background: `radial-gradient(60% 60% at 30% 40%, ${th.warm}18, transparent 70%)` }} />
        {panel(B, false, 0)}
      </AbsoluteFill>
      <div style={{ position: "absolute", left: hx - 2, top: 0, bottom: 0, width: 4, background: "#fff", boxShadow: "0 0 30px rgba(255,255,255,.6)" }} />
      <div style={{ position: "absolute", left: hx - 34, top: 506, width: 68, height: 68, borderRadius: "50%", background: "#fff", display: "grid", placeItems: "center", boxShadow: "0 10px 30px rgba(0,0,0,.4)", fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: 28, color: th.ink }}>‹ ›</div>
    </AbsoluteFill>
  );
};

export const MOTION: Record<string, React.FC<MotionProps>> = {
  intro: Intro, hook: Hook, phones: PhonesCall, value: Value, outro: Outro,
  statement: Statement, chapter: Chapter, steps: Steps, dataflow: DataFlow, stack: Stack, beforeafter: BeforeAfter,
};

