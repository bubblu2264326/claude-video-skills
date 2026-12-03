// Builds build/timeline.json (Remotion props) from story.json + recorded clips + voice clips.
// Narration sets each scene's length. Clips are fitted to it: sped up (max 1.6x), slowed (min 0.85x),
// then held on the last frame. Zooms come from steps marked zoom, notes from steps with a note.
// Usage: node timeline.mjs <project>
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { ENGINE, loadProject, probeDuration, probeSize, ffmpeg, rel, die } from "./lib.mjs";

const { proj, story } = loadProject(process.argv[2]);
const FPS = 30, W = 1920, H = 1080;
const LEAD = 0.4, GAP = 0.35, TAIL = 0.7;
const INTRO = 3.2, CHAPTER = 1.8, OUTRO = 4.2;
const MAX_RATE = story.maxSpeed || 1.6, MIN_RATE = 0.85;
const HOLD = 2.4, ZIN = 0.6, ZLEAD = 0.5;
const warnings = [];
const BUILD = path.join(proj, "build");
fs.mkdirSync(path.join(BUILD, "sfx"), { recursive: true });

// ---------- voice ----------
function parseCsv(text) {
  const rows = [];
  let row = [], cur = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cur += '"'; i++; }
      else if (c === '"') q = false;
      else cur += c;
    } else if (c === '"') q = true;
    else if (c === ",") { row.push(cur); cur = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cur); cur = "";
      if (row.some((x) => x !== "")) rows.push(row);
      row = [];
    } else cur += c;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  return rows;
}
const VOICE = path.join(proj, "voice");
const useVoice = story.voice !== "none";
const voiceMap = {};
const manifest = {};
if (useVoice) {
  const mapFile = path.join(VOICE, "map.json");
  const manFile = path.join(VOICE, "manifest.csv");
  if (fs.existsSync(mapFile) && fs.existsSync(manFile)) {
    for (const m of JSON.parse(fs.readFileSync(mapFile, "utf8"))) voiceMap[m.scene] = m.clips;
    const rows = parseCsv(fs.readFileSync(manFile, "utf8"));
    const head = rows.shift();
    const ix = (k) => head.indexOf(k);
    for (const r of rows) manifest[r[ix("clip")]] = { text: r[ix("text")], flag: r[ix("flag")] };
  } else warnings.push("No voice yet (voice/map.json + manifest.csv). Using estimated timing and no narration audio.");
}
const scriptLines = fs.existsSync(path.join(VOICE, "script.txt"))
  ? fs.readFileSync(path.join(VOICE, "script.txt"), "utf8").split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith("#") && l !== "---")
  : [];

function sceneLines(scene) {
  const clips = voiceMap[scene.id] || [];
  return scene.say.map((text, i) => {
    const id = clips[i];
    const wav = id && path.join(VOICE, id + ".wav");
    if (wav && fs.existsSync(wav)) {
      const m = manifest[id];
      const now = scriptLines[parseInt(id, 10) - 1];
      if (m && now && m.text !== now) warnings.push(`clip ${id} is stale (line changed). Regenerate: speak.py ... --only ${parseInt(id, 10)} --force`);
      if (m && m.flag) warnings.push(`clip ${id} flagged by the voice check: ${m.flag}`);
      return { text, src: rel(proj, wav), dur: probeDuration(wav) };
    }
    if (useVoice && Object.keys(voiceMap).length) warnings.push(`scene ${scene.id} line ${i + 1}: no voice clip yet, timing estimated`);
    return { text, src: null, dur: Math.max(1.5, text.split(/\s+/).length / 2.5) };
  });
}

// ---------- clips ----------
function sceneClip(scene) {
  if (scene.clip) {
    // External footage (an existing recording, OBS, or a Claude in Chrome session captured with ffmpeg).
    const c = typeof scene.clip === "string" ? { file: scene.clip } : scene.clip;
    const src = path.resolve(proj, c.file);
    if (!fs.existsSync(src)) die(`scene ${scene.id}: clip not found ${src}`);
    const out = path.join(proj, "raw", scene.id + ".mp4");
    const spec = JSON.stringify({ src, in: c.in || 0, out: c.out || null });
    const specFile = out + ".cut.json";
    if (!fs.existsSync(out) || !fs.existsSync(specFile) || fs.readFileSync(specFile, "utf8") !== spec) {
      fs.mkdirSync(path.dirname(out), { recursive: true });
      const a = ["-ss", String(c.in || 0)];
      if (c.out) a.push("-to", String(c.out));
      ffmpeg([...a, "-i", src, "-an", "-vf", "fps=30,format=yuv420p", "-c:v", "libx264", "-crf", "18", "-preset", "veryfast", out], `cut ${scene.id}`);
      fs.writeFileSync(specFile, spec);
    }
    const view = probeSize(out);
    const events = (c.zooms || []).map((z) => ({ t: z.t, type: "zoom", zoom: z.scale || 1, note: z.note, box: { x: z.box[0], y: z.box[1], w: z.box[2], h: z.box[3] } }));
    return { file: out, dur: probeDuration(out), view, events };
  }
  const file = path.join(proj, "raw", scene.id + ".mp4");
  const ev = path.join(proj, "raw", scene.id + ".events.json");
  if (!fs.existsSync(file)) return null;
  const e = fs.existsSync(ev) ? JSON.parse(fs.readFileSync(ev, "utf8")) : { view: { w: 1280, h: 720 }, events: [] };
  return { file, dur: probeDuration(file), view: e.view, events: e.events };
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function camera(evts, view, dur) {
  const targets = evts.filter((e) => e.zoom && e.box && e.box.w > 4).sort((a, b) => a.t - b.t);
  const way = [{ t: 0, cx: 0.5, cy: 0.5, s: 1 }];
  let cur = { cx: 0.5, cy: 0.5, s: 1 }, lastEnd = 0;
  targets.forEach((e, i) => {
    const s = typeof e.zoom === "number" && e.zoom > 1 ? e.zoom : clamp((0.42 * view.w) / e.box.w, 1.25, story.maxZoom || 1.9);
    const cx = clamp((e.box.x + e.box.w / 2) / view.w, 0.5 / s, 1 - 0.5 / s);
    const cy = clamp((e.box.y + e.box.h / 2) / view.h, 0.5 / s, 1 - 0.5 / s);
    const tIn = Math.max(lastEnd + 0.05, e.t - ZLEAD);
    if (tIn + ZIN + 0.8 > dur) { warnings.push(`zoom at ${e.t.toFixed(1)}s dropped: too close to scene end`); return; }
    const hold = Math.min(HOLD, dur - tIn - ZIN - 0.1);
    way.push({ t: tIn, ...cur }, { t: tIn + ZIN, cx, cy, s }, { t: tIn + ZIN + hold, cx, cy, s });
    cur = { cx, cy, s };
    lastEnd = tIn + ZIN + hold;
    const next = targets[i + 1];
    if (!next || next.t - ZLEAD > lastEnd + 1.0) {
      const back = Math.min(lastEnd + 0.7, dur);
      way.push({ t: back, cx: 0.5, cy: 0.5, s: 1 });
      cur = { cx: 0.5, cy: 0.5, s: 1 };
      lastEnd = back;
    }
  });
  way.push({ t: dur, ...cur });
  for (let i = 1; i < way.length; i++) if (way[i].t < way[i - 1].t) way[i].t = way[i - 1].t;
  return way.map((w) => ({ t: +w.t.toFixed(3), cx: +w.cx.toFixed(4), cy: +w.cy.toFixed(4), s: +w.s.toFixed(3) }));
}

function captionGroups(text, from, dur) {
  const words = text.replace(/\s+/g, " ").trim().split(" ");
  const groups = [];
  let cur = [];
  for (const w of words) {
    cur.push(w);
    if (cur.length >= 6 || (/[.!?;:]$/.test(w) && cur.length >= 2) || (/,$/.test(w) && cur.length >= 4)) { groups.push(cur.join(" ")); cur = []; }
  }
  if (cur.length) groups.push(cur.join(" "));
  const wts = groups.map((g) => g.length + 4), sum = wts.reduce((a, b) => a + b, 0);
  let t = from;
  return groups.map((g, i) => {
    const d = (wts[i] / sum) * dur;
    const c = { from: +t.toFixed(3), to: +(t + d).toFixed(3), text: g };
    t += d;
    return c;
  });
}

// ---------- sound effects (generated, no licence questions) ----------
// Made by sound.py into the engine once, copied into each project's build/ (Remotion reads from the project).
const SOUNDS = path.join(ENGINE, "sounds");
if (!fs.existsSync(path.join(SOUNDS, "music", "focus.wav"))) {
  console.log("Making sound effects and music beds (first run, ~1 min)...");
  const r = spawnSync("python", ["-I", path.join(ENGINE, "sound.py"), SOUNDS], { stdio: "inherit" });
  if (r.status !== 0) die("sound.py failed (needs any Python 3 on PATH)");
}
const SFX_LEVEL = ["none", "few", "lots"].includes(story.sfx) ? story.sfx : "few";
const DRAW_STYLE = story.drawStyle === "clean" ? "clean" : "sketch";
const SFX = {};
for (const f of fs.readdirSync(path.join(SOUNDS, "sfx"))) {
  const dst = path.join(BUILD, "sfx", f);
  if (!fs.existsSync(dst)) fs.copyFileSync(path.join(SOUNDS, "sfx", f), dst);
  SFX[f.replace(/\.wav$/, "")] = rel(proj, dst);
}
const TICK = path.join(BUILD, "sfx", "tick.wav"), WHOOSH = path.join(BUILD, "sfx", "whoosh.wav");

// ---------- assemble ----------
const segments = [];
const voiceSpans = [];
let frame = 0;
const push = (seg, sec) => {
  const f = Math.max(1, Math.round(sec * FPS));
  segments.push({ ...seg, start: frame, dur: f });
  frame += f;
};
if (story.intro !== false) push({ kind: "card", role: "intro", title: story.title || "", subtitle: story.subtitle || "" }, story.introSeconds || INTRO);

const report = [];
// Chapters: by default shown as a label over the running video (no pause). story.chapterCards: true
// brings back full-screen chapter cards.
let chapter = null, chapterNo = 0;
for (const scene of story.scenes) {
  let tagNew = false;
  if (scene.chapter) {
    chapterNo++;
    chapter = { title: scene.chapter, sub: scene.chapterSub || "", no: chapterNo };
    tagNew = true;
    if (story.chapterCards === true) push({ kind: "card", role: "chapter", title: scene.chapter, subtitle: scene.chapterSub || "" }, CHAPTER);
  }
  const lines = sceneLines(scene);
  let acc = LEAD;
  const lineAt = lines.map((l) => { const a = acc; acc += l.dur + GAP; return a; });
  const speak = lines.reduce((a, l) => a + l.dur, 0) + GAP * Math.max(0, lines.length - 1);
  let dur = LEAD + speak + TAIL;
  // When a word is spoken (scene seconds), estimated from its position in the line. For atWord cues.
  const wordTime = (word) => {
    const w = String(word).toLowerCase();
    for (let i = 0; i < lines.length; i++) {
      const txt = lines[i].text.toLowerCase();
      const k = txt.indexOf(w);
      if (k >= 0) return lineAt[i] + lines[i].dur * (k / Math.max(1, txt.length));
    }
    warnings.push(`scene ${scene.id}: atWord "${word}" is not in this scene's narration`);
    return null;
  };
  const sounds = [];
  const sfx = (name, t, vol) => { if (SFX_LEVEL !== "none" && t != null && t >= 0) sounds.push({ src: SFX[name], t: +t.toFixed(3), vol }); };
  const lots = SFX_LEVEL === "lots";
  const clip = sceneClip(scene);
  let seg = { kind: "scene", id: scene.id };
  if (clip) {
    const len = clip.dur;
    let rate = len / dur;
    if (rate > MAX_RATE) {
      warnings.push(`scene ${scene.id}: clip ${len.toFixed(1)}s vs narration ${dur.toFixed(1)}s, played at ${MAX_RATE}x and the scene runs ${(len / MAX_RATE - dur).toFixed(1)}s longer than the voice. Add a line or trim steps.`);
      rate = MAX_RATE;
      dur = len / rate;
    }
    rate = Math.max(rate, MIN_RATE);
    const playDur = len / rate;
    if (playDur < dur - 1.5) warnings.push(`scene ${scene.id}: clip ends ${(dur - playDur).toFixed(1)}s before the voice; last frame holds. Add steps or waits if that looks static.`);
    const evts = clip.events.map((e) => ({ ...e, t: +(e.t / rate).toFixed(3) }));
    // Drawings over the video: a step's "draw" (circle, box, arrow, ...) and/or its "note" label.
    const marks = [];
    for (const e of evts) {
      if (!e.box || (!e.draw && !e.note)) continue;
      const d = e.draw || {};
      let t = e.t;
      if (d.atWord) { const wt = wordTime(d.atWord); if (wt != null) t = wt; }
      const scale = (bxx) => bxx && { x: bxx.x, y: bxx.y, w: bxx.w, h: bxx.h };
      marks.push({
        t: +t.toFixed(3), hold: d.hold ?? 3, shape: d.shape || (e.note ? "box" : "circle"),
        box: scale(["highlight", "underline", "box"].includes(d.shape || "box") && d.textBox ? d.textBox : e.box), toBox: scale(d.toBox),
        label: d.label || e.note || "", style: d.style || DRAW_STYLE, color: d.color || null, seed: marks.length * 7 + 3, pen: d.pen === true || d.pen === "pencil" || d.pen === "marker",
      });
    }
    // one drawing at a time: shorten the previous one, or wait for it to finish
    marks.sort((a, b) => a.t - b.t);
    for (let i = 1; i < marks.length; i++) {
      const prev = marks[i - 1], end = prev.t + prev.hold + 0.45;
      if (marks[i].t < end) {
        prev.hold = Math.max(1.4, marks[i].t - prev.t - 0.5);
        const end2 = prev.t + prev.hold + 0.45;
        if (marks[i].t < end2) marks[i].t = +end2.toFixed(3);
      }
    }
    const cam = camera(evts, clip.view, dur);
    seg = {
      ...seg,
      clip: rel(proj, clip.file),
      view: clip.view,
      rate: +rate.toFixed(4),
      playDur: +Math.min(playDur, dur).toFixed(3),
      camera: cam,
      marks,
    };
    for (const e of evts) {
      if (e.type === "click") sfx("tick", e.t, 0.35);
      if (lots && e.type === "type") for (let k = 0; k < 9; k++) sfx("type", e.t + (0.3 + k * 0.08) / rate, 0.2);
    }
    if (lots && marks.length) sfx("scribble", marks[0].t, 0.18);
    for (const m of marks) if (m.label) sfx("pop", m.t + 0.5, 0.2);
    if (lots) for (let i = 0; i < cam.length - 1; i++) if (Math.abs(cam[i + 1].s - cam[i].s) > 0.05) sfx("whoosh", cam[i].t, cam[i + 1].s > cam[i].s ? 0.22 : 0.12);
    report.push(`  ${scene.id.padEnd(14)} ${dur.toFixed(1).padStart(5)}s  clip ${len.toFixed(1)}s @ ${rate.toFixed(2)}x  zooms ${evts.filter((e) => e.zoom).length}  drawings ${marks.length}`);
  } else if (scene.board) {
    // Whiteboard: boxes, circles, arrows and handwriting drawn one by one while the narration explains.
    const items = (scene.board.items || []).map((it) => ({ ...it }));
    for (const it of items) if (it.image) {
      // picture to sketch: line art made with ffmpeg edge detection, then coloured in on screen
      const src = path.resolve(proj, it.image);
      if (!fs.existsSync(src)) die(`board image not found: ${src}`);
      fs.mkdirSync(path.join(BUILD, "art"), { recursive: true });
      const base = path.basename(src).replace(/\.[^.]+$/, "");
      const art = path.join(BUILD, "art", base + "-art.png"), col = path.join(BUILD, "art", base + ".png");
      if (!fs.existsSync(col)) ffmpeg(["-i", src, "-vf", "scale='min(1600,iw)':-2", col], "image copy");
      if (!fs.existsSync(art)) ffmpeg(["-i", col, "-vf", "format=gray,edgedetect=low=0.06:high=0.18,negate,eq=contrast=1.6", art], "line art");
      const sz = probeSize(col);
      it.image = rel(proj, col); it.art = rel(proj, art); it.aspect = +(sz.w / sz.h).toFixed(4);
    }
    const free = items.filter((it) => !it.atWord);
    const span = Math.max(1, dur - 1.6);
    free.forEach((it, i) => { it.t = 0.6 + (span * i) / Math.max(1, free.length); });
    for (const it of items) if (it.atWord) { const wt = wordTime(it.atWord); it.t = wt != null ? wt : 0.6; }
    // an arrow is drawn only after both of its boxes; a circle only after its box
    const nodeAt = Object.fromEntries(items.filter((it) => it.node).map((it) => [it.node, it.t]));
    for (const it of items) {
      if (it.arrow) it.t = Math.max(it.t, (nodeAt[it.arrow[0]] ?? 0) + 1.2, (nodeAt[it.arrow[1]] ?? 0) + 1.2);
      if (it.circle) it.t = Math.max(it.t, (nodeAt[it.circle] ?? 0) + 1.2);
    }
    // strictly sequential: each item starts after the previous one has finished drawing (one pen on screen)
    const drawLen = (it) => it.image ? (it.dur ?? 3.2) + 0.9 : it.text ? Math.min(2.2, 0.06 * it.text.length + 0.3) : it.arrow ? 0.7 : it.node ? 1.1 : 0.9;
    for (let i = 1; i < items.length; i++) items[i].t = Math.max(items[i].t, items[i - 1].t + drawLen(items[i - 1]) + 0.15);
    for (const it of items) if (it.t > dur - 0.8) warnings.push(`scene ${scene.id}: board item drawn at ${it.t.toFixed(1)}s of ${dur.toFixed(1)}s. Add narration, fewer items, or earlier atWord cues.`);
    items.forEach((it, i) => { it.seed = i * 5 + 11; it.t = +it.t.toFixed(3); });
    seg.board = { title: scene.board.title || "", paper: scene.board.paper || "dark", style: scene.board.style || DRAW_STYLE, items };
    if (lots && items.length) sfx("scribble", items[0].t, 0.18);
    for (const it of items) if (lots && it.node) sfx("ding", it.t + 0.9, 0.1);
    report.push(`  ${scene.id.padEnd(14)} ${dur.toFixed(1).padStart(5)}s  (whiteboard, ${items.length} items)`);
  } else {
    if (!scene.card) warnings.push(`scene ${scene.id}: no clip yet (record it), shown as a text card`);
    seg.card = scene.card || scene.chapter || scene.id;
    report.push(`  ${scene.id.padEnd(14)} ${dur.toFixed(1).padStart(5)}s  (card)`);
  }
  const voice = [], captions = [];
  let t = LEAD;
  for (const l of lines) {
    if (l.src) {
      voice.push({ src: l.src, at: +t.toFixed(3) });
      voiceSpans.push([+(frame / FPS + t).toFixed(3), +(frame / FPS + t + l.dur).toFixed(3)]);
    }
    captions.push(...captionGroups(l.text, t, l.dur));
    t += l.dur + GAP;
  }
  seg.voice = voice;
  seg.captions = story.captions === false ? [] : captions;
  if (chapter && story.chapterCards !== true) seg.tag = { ...chapter, isNew: tagNew, total: story.scenes.filter((s) => s.chapter).length, pos: story.tagPosition || "top-left" };
  if (tagNew && lots) sfx("swish", 0.15, 0.25);
  seg.sounds = sounds;
  push(seg, dur);
}
if (story.outro !== false) push({ kind: "card", role: "outro", title: story.outroTitle || "Thank you", subtitle: story.outroSub || "" }, OUTRO);

const brandPresets = {
  aidapt: { bg: "#062A3B", bg2: "#113E54", accent: "#11A8A0", text: "#FFFFFF", muted: "#D6F0E9", font: "Manrope, Inter, 'Segoe UI', sans-serif", label: "Aidapt" },
  neutral: { bg: "#111418", bg2: "#1D232A", accent: "#4F8EF7", text: "#FFFFFF", muted: "#C9D1D9", font: "Inter, 'Segoe UI', sans-serif", label: "" },
};
const b = story.brand || {};
const brand = { ...(brandPresets[b.preset || "aidapt"] || brandPresets.aidapt), ...b };
if (brand.logo) brand.logo = rel(proj, path.resolve(proj, brand.logo));

// Music: "calm" or "focus" (generated beds), a file path (assets/track.mp3), or none.
let music = null;
if (story.music && story.music !== "none") {
  let m;
  if (["calm", "focus"].includes(story.music)) {
    fs.mkdirSync(path.join(BUILD, "music"), { recursive: true });
    m = path.join(BUILD, "music", story.music + ".wav");
    if (!fs.existsSync(m)) fs.copyFileSync(path.join(SOUNDS, "music", story.music + ".wav"), m);
  } else m = path.resolve(proj, story.music);
  const generated = ["calm", "focus"].includes(story.music);
  if (fs.existsSync(m)) music = { src: rel(proj, m), volume: story.musicVolume ?? (generated ? 0.22 : 0.14), duck: story.musicDuck ?? (generated ? 0.07 : 0.04) };
  else warnings.push(`music not found: ${m}`);
}
if (SFX_LEVEL === "lots" && segments[0] && segments[0].role === "intro") segments[0].sounds = [{ src: SFX.riser, t: 0, vol: 0.18 }];

const props = {
  fps: FPS, width: W, height: H, durationInFrames: frame, brand, music, voiceSpans,
  sfx: { tick: rel(proj, TICK), whoosh: rel(proj, WHOOSH) },
  watermark: story.watermark || "",
  pen: ["marker", "pencil", "none"].includes(story.pen) ? story.pen : "marker", // used on whiteboards, and on screen drawings with draw.pen: true
  segments,
};
fs.writeFileSync(path.join(BUILD, "timeline.json"), JSON.stringify(props));
const total = frame / FPS;
console.log(`timeline: ${segments.length} segments, ${Math.floor(total / 60)}:${String(Math.round(total % 60)).padStart(2, "0")} -> build/timeline.json`);
console.log(report.join("\n"));
for (const w of warnings) console.log("WARN " + w);
