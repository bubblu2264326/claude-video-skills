// Rejects clips that show anything but the app: the desktop, the Claude window, Claude in Chrome's overlays.
// record.mjs clips are clean by construction (Playwright's own Chrome, no desktop). Every other clip
// (scene.clip: an old recording, OBS, a screen capture) must pass this check before timeline.mjs uses it.
// Why: on 27 Dec 2026 a desktop screen recording put the Linux desktop and the Claude window into a client video.
//
// Usage:
//   node check-clips.mjs <project>             check every scene.clip in story.json
//   node check-clips.mjs --file <video> [--debug]
// Exit code 1 when a clip fails. A failed clip writes <video>.check.jpg (the flagged frames) next to raw/.
// After looking at that sheet, set "checked": true on the scene's clip to use it anyway.
import fs from "node:fs";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const SAMPLE_FPS = 4;          // a frame every 0.25 s
const MIN_WIDTH = 1600;        // record.mjs gives 2x the viewport (3200 px for 1600); a 1x desktop crop is not sharp enough
const TW = 64, TH = 36;        // layout thumbnail

function probe(file) {
  const r = spawnSync("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height:format=duration", "-of", "json", file], { encoding: "utf8" });
  if (r.status !== 0) throw new Error(`ffprobe failed on ${file}`);
  const j = JSON.parse(r.stdout);
  return { w: j.streams[0].width, h: j.streams[0].height, dur: parseFloat(j.format.duration) };
}

// Claude in Chrome draws a 2 px orange border round the page while it acts, plus a "Claude is working here" badge.
const isOrange = (r, g, b) => r > 150 && g > 55 && g < 135 && b < 115 && r - g > 55;

/** Reads frames at SAMPLE_FPS as raw RGB and returns per-sample metrics. */
function sample(file, w, h) {
  return new Promise((resolve, reject) => {
    const p = spawn("ffmpeg", ["-v", "error", "-i", file, "-vf", `fps=${SAMPLE_FPS}`, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"]);
    const size = w * h * 3;
    let buf = Buffer.alloc(0);
    const out = [];
    p.stdout.on("data", (d) => {
      buf = Buffer.concat([buf, d]);
      while (buf.length >= size) { out.push(measure(buf.subarray(0, size), w, h, out.length / SAMPLE_FPS)); buf = buf.subarray(size); }
    });
    p.on("close", (code) => (code === 0 ? resolve(out) : reject(new Error(`ffmpeg exited ${code} on ${file}`))));
  });
}

function measure(px, w, h, t) {
  const at = (x, y) => { const i = (y * w + x) * 3; return [px[i], px[i + 1], px[i + 2]]; };
  // 1. orange share in each 4 px edge strip (Claude in Chrome border)
  const strip = (pts) => { let n = 0, o = 0; for (const [x, y] of pts) { n++; if (isOrange(...at(x, y))) o++; } return o / n; };
  const left = [], right = [], top = [], bottom = [];
  for (let y = 0; y < h; y += 3) for (let x = 0; x < 4; x++) { left.push([x, y]); right.push([w - 1 - x, y]); }
  for (let x = 0; x < w; x += 3) for (let y = 0; y < 4; y++) { top.push([x, y]); bottom.push([x, h - 1 - y]); }
  const edges = [strip(left), strip(right), strip(top), strip(bottom)];
  const orangeEdges = edges.filter((e) => e > 0.2).length;
  // 2. a near-black, flat strip across the top (a desktop panel such as GNOME's top bar)
  const bandH = Math.max(6, Math.round(h * 0.025));
  let s = 0, s2 = 0, n = 0;
  for (let y = 1; y < bandH - 1; y += 2) for (let x = 0; x < w; x += 4) { const [r, g, b] = at(x, y); const l = 0.3 * r + 0.59 * g + 0.11 * b; s += l; s2 += l * l; n++; }
  const mean = s / n, sd = Math.sqrt(Math.max(0, s2 / n - mean * mean));
  let below = 0, bn = 0;
  for (let x = 0; x < w; x += 4) { const [r, g, b] = at(x, Math.min(h - 1, bandH + 4)); below += 0.3 * r + 0.59 * g + 0.11 * b; bn++; }
  const panel = mean < 24 && sd < 14 && below / bn > 60;
  // 3. layout thumbnail (grey, 64x36) for spotting a different window
  const thumb = new Float32Array(TW * TH);
  for (let ty = 0; ty < TH; ty++) for (let tx = 0; tx < TW; tx++) {
    const [r, g, b] = at(Math.floor((tx + 0.5) * w / TW), Math.floor((ty + 0.5) * h / TH));
    thumb[ty * TW + tx] = 0.3 * r + 0.59 * g + 0.11 * b;
  }
  return { t: +t.toFixed(2), orangeEdges, edges: edges.map((e) => +e.toFixed(2)), panel, thumb };
}

/** A near-uniform frame (a blank loading page, black): not a different window. */
const flat = (th) => { let m = 0; for (const v of th) m += v; m /= th.length; let d = 0; for (const v of th) d += Math.abs(v - m); return d / th.length < 3; };
const dist = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]); return s / a.length; };

/** A different window: a run of samples whose layout is far from the clip's typical (medoid) frame. */
function foreignRuns(S) {
  if (S.length < 3) return { runs: [], T: 0, ds: S.map(() => 0) };
  const step = Math.max(1, Math.floor(S.length / 60));
  const pool = S.filter((_, i) => i % step === 0);
  let best = null, bestScore = Infinity;
  const live = pool.filter((x) => !flat(x.thumb));
  if (!live.length) return { runs: [], T: 0, ds: S.map(() => 0) };
  for (const a of live) {
    const ds = live.map((b) => dist(a.thumb, b.thumb)).sort((x, y) => x - y);
    const med = ds[Math.floor(ds.length / 2)];
    if (med < bestScore) { bestScore = med; best = a; }
  }
  // A foreign window can fill half the clip, so the threshold comes from how much the app changes from one
  // sample to the next (its own noise), never from the share of far frames.
  const ds = S.map((s) => (flat(s.thumb) ? 0 : dist(s.thumb, best.thumb)));
  const steps = S.slice(1).map((s, i) => dist(s.thumb, S[i].thumb)).sort((x, y) => x - y);
  const noise = steps[Math.floor(steps.length / 2)] || 0;
  const T = Math.max(15, noise * 6);
  const runs = [];
  let from = null;
  ds.forEach((d, i) => {
    const far = d > T;
    if (far && from == null) from = i;
    if ((!far || i === ds.length - 1) && from != null) {
      const to = far ? i : i - 1;
      if (to - from + 1 >= 2) runs.push([S[from].t, +(S[to].t + 1 / SAMPLE_FPS).toFixed(2)]);
      from = null;
    }
  });
  return { runs, T: +T.toFixed(1), ds: ds.map((d) => +d.toFixed(1)) };
}

/** Groups flagged sample times into [from, to] ranges. */
function ranges(times) {
  const out = [];
  for (const t of times) {
    const last = out[out.length - 1];
    if (last && t - last[1] <= 0.5) last[1] = +(t + 1 / SAMPLE_FPS).toFixed(2);
    else out.push([t, +(t + 1 / SAMPLE_FPS).toFixed(2)]);
  }
  return out;
}

function sheet(file, times, out) {
  const ns = [...new Set(times.map((t) => Math.round(t * SAMPLE_FPS)))].sort((a, b) => a - b).slice(0, 12);
  if (!ns.length) return null;
  const sel = ns.map((n) => `eq(n\\,${n})`).join("+");
  spawnSync("ffmpeg", ["-v", "error", "-y", "-i", file, "-vf", `fps=${SAMPLE_FPS},select='${sel}',scale=480:-2,drawtext=text='%{pts\\:hms}':x=8:y=8:fontsize=22:fontcolor=yellow:box=1:boxcolor=black@0.6,tile=4x3`, "-frames:v", "1", "-fps_mode", "vfr", out]);
  return fs.existsSync(out) ? out : null;
}

/** Checks one clip. Returns { ok, problems[], sheet }. */
export async function checkClip(file, { debug = false } = {}) {
  const info = probe(file);
  const problems = [];
  if (info.w < MIN_WIDTH) problems.push(`only ${info.w}x${info.h}: record web apps with record.mjs (2x, ${MIN_WIDTH}+ px wide)`);
  const S = await sample(file, info.w, info.h);
  const orange = ranges(S.filter((s) => s.orangeEdges >= 2).map((s) => s.t));
  const panel = ranges(S.filter((s) => s.panel).map((s) => s.t));
  const fr = foreignRuns(S);
  for (const [a, b] of orange) problems.push(`Claude in Chrome overlay (orange border) at ${a}-${b}s`);
  for (const [a, b] of panel) problems.push(`desktop panel (dark bar across the top) at ${a}-${b}s`);
  for (const [a, b] of fr.runs || []) problems.push(`a different window or screen (not the app's layout) at ${a}-${b}s`);
  if (debug) {
    console.log(`${file}: ${info.w}x${info.h} ${info.dur.toFixed(1)}s, ${S.length} samples, layout threshold ${fr.T}`);
    console.log(S.map((s, i) => `${s.t}s orange=${s.orangeEdges}${s.panel ? " PANEL" : ""} d=${fr.ds[i]}`).join("\n"));
  }
  let sheetFile = null;
  if (problems.length) {
    const times = [...orange, ...panel, ...(fr.runs || [])].flatMap(([a, b]) => [a, (a + b) / 2, Math.max(a, b - 1 / SAMPLE_FPS)]);
    sheetFile = sheet(file, times.length ? times : [0], file.replace(/\.[^.]+$/, "") + ".check.jpg");
  }
  return { ok: problems.length === 0, problems, sheet: sheetFile };
}

// ---------- CLI ----------
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const debug = args.includes("--debug");
  let files = [];
  const fi = args.indexOf("--file");
  if (fi >= 0) files = [{ id: path.basename(args[fi + 1]), file: path.resolve(args[fi + 1]) }];
  else {
    const proj = path.resolve(args.find((a) => !a.startsWith("--")) || ".");
    const story = JSON.parse(fs.readFileSync(path.join(proj, "story.json"), "utf8"));
    for (const s of story.scenes) if (s.clip) {
      const c = typeof s.clip === "string" ? { file: s.clip } : s.clip;
      files.push({ id: s.id, file: path.resolve(proj, c.file), checked: !!c.checked });
    }
    if (!files.length) console.log("no external clips (scene.clip) in this story: nothing to check. record.mjs clips are clean by construction.");
  }
  let bad = 0;
  for (const f of files) {
    const r = await checkClip(f.file, { debug });
    if (r.ok) console.log(`PASS ${f.id}`);
    else {
      if (!f.checked) bad++;
      console.log(`${f.checked ? "CHECKED (used anyway)" : "FAIL"} ${f.id}\n  - ${r.problems.join("\n  - ")}${r.sheet ? `\n  flagged frames: ${r.sheet}` : ""}`);
    }
  }
  process.exit(bad ? 1 : 0);
}
