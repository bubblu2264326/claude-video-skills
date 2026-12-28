// Renders key stills from build/timeline.json and tiles them into one sheet, before any full render.
// One still per segment (60% in), one per narration line of a motion scene, one per drawing (when it is drawn).
//   node stills.mjs <project> [--max 16] [--scale 0.4]   -> out/stills-vN.jpg (+ out/stills-vN/*.png)
// Look for: overlaps, cut-off drawings, drawings on the wrong thing, captions over content, empty or static frames.
import fs from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import { ENGINE, loadProject, ffmpeg, die } from "./lib.mjs";

const args = process.argv.slice(2);
const { proj } = loadProject(args.find((a) => !a.startsWith("--")));
const opt = (k, d) => (args.includes(k) ? Number(args[args.indexOf(k) + 1]) : d);
const MAX = opt("--max", 16), SCALE = opt("--scale", 0.4);
const propsFile = path.join(proj, "build", "timeline.json");
if (!fs.existsSync(propsFile)) die("Run timeline.mjs first");
const props = JSON.parse(fs.readFileSync(propsFile, "utf8"));

// pick frames: [frame, label]
const picks = [];
for (const s of props.segments) {
  const name = s.id || s.role || s.kind;
  const add = (sec, what) => { const f = Math.min(s.start + s.dur - 2, s.start + Math.round(sec * props.fps)); if (f >= s.start) picks.push([f, `${name} ${what}`]); };
  if (s.motion && s.motion.beats && s.motion.beats.length > 1) s.motion.beats.forEach((b, i) => add(b + 1.4, `line ${i + 1}`));
  else add((s.dur / props.fps) * 0.6, "60%");
  for (const m of s.marks || []) add(m.t + 1.0, `drawing "${m.label || m.shape}"`);
}
picks.sort((a, b) => a[0] - b[0]);
let chosen = picks;
if (picks.length > MAX) { chosen = []; for (let i = 0; i < MAX; i++) chosen.push(picks[Math.round((i * (picks.length - 1)) / (MAX - 1))]); }

const OUT = path.join(proj, "out");
fs.mkdirSync(OUT, { recursive: true });
let v = 1;
while (fs.existsSync(path.join(OUT, `stills-v${v}.jpg`))) v++;
const dir = path.join(OUT, `stills-v${v}`);
fs.mkdirSync(dir, { recursive: true });

console.log(`bundling...`);
const serveUrl = await bundle({ entryPoint: path.join(ENGINE, "src", "index.ts"), publicDir: proj });
const composition = await selectComposition({ serveUrl, id: "Walkthrough", inputProps: props });
const t0 = Date.now();
for (const [i, [frame, label]] of chosen.entries()) {
  const file = path.join(dir, `${String(i + 1).padStart(2, "0")}.png`);
  await renderStill({ serveUrl, composition, inputProps: props, frame, output: file, scale: SCALE, logLevel: "error" });
  console.log(`  ${String(i + 1).padStart(2)}  ${(frame / props.fps).toFixed(1).padStart(6)}s  ${label}`);
}
const cols = chosen.length > 9 ? 4 : 3, rows = Math.ceil(chosen.length / cols);
const sheet = path.join(OUT, `stills-v${v}.jpg`);
ffmpeg(["-framerate", "1", "-i", path.join(dir, "%02d.png"), "-vf", `scale=640:-2,tile=${cols}x${rows}:padding=6:margin=6`, "-frames:v", "1", "-q:v", "3", sheet], "stills sheet");
console.log(`stills: ${path.relative(proj, sheet)} (${chosen.length} stills in ${((Date.now() - t0) / 1000).toFixed(0)} s, numbered left to right)`);
