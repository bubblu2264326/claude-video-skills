// Creates a video project folder with a starter story.json.
// Usage: node new-project.mjs <name> [--dir <parent>] [--url <app url>]
import fs from "node:fs";
import path from "node:path";
import { die } from "./lib.mjs";

const args = process.argv.slice(2);
const name = args.find((a) => !a.startsWith("--"));
if (!name) die("Usage: node new-project.mjs <name> [--dir <parent>] [--url <app url>]");
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const defaultParent = fs.existsSync("E:/Projects/Internal Projects/Video Studio") ? "E:/Projects/Internal Projects/Video Studio/projects" : path.join(process.cwd(), "videos");
const parent = opt("--dir", defaultParent);
const date = new Date().toISOString().slice(0, 10);
const dir = path.join(parent, `${date}-${name.replace(/[^a-z0-9-]+/gi, "-").toLowerCase()}`);
if (fs.existsSync(dir)) die(`Already exists: ${dir}`);
for (const d of ["raw", "voice", "assets", "build", "out"]) fs.mkdirSync(path.join(dir, d), { recursive: true });
// Kind 1 (walkthrough) starter, 27 Dec 2026: a short title lockup, then the real app from the first second,
// framed on a light real-app surface, each scene with a breadcrumb and autoZoom, then a logo lockup.
// No stock motion scenes (hook counter, dataflow dots, statement cards are blocked by timeline.mjs).
// Replace every placeholder; delete what the story does not need.
const story = {
  name,
  kind: "walkthrough",
  look: "light",
  title: "Title of the video",
  subtitle: "Who it is for, in one line",
  brand: { preset: "aidapt" },
  watermark: "Demo data",
  voice: "kokoro",
  music: "calm",
  sfx: "few",
  frame: true,
  autoZoom: true,
  maxSpeed: 1.35,
  app: { url: opt("--url", "http://localhost:5173"), profile: null, viewport: [1280, 720], allowHosts: [] },
  speak: {},
  intro: { type: "intro", seconds: 3.5, kicker: "Prepared for <client>", highlight: ["<word in the title>"] },
  scenes: [
    {
      id: "s1-outcome",
      chapter: "The result",
      crumb: "App > The screen that shows the result",
      say: ["Open on the outcome, in the client's words: what this screen now does for them."],
      steps: [{ go: "/" }, { wait: 1200, start: true }, { hover: "text=The thing the voice names", wait: 1500 }],
    },
    {
      id: "s2-how",
      chapter: "How it works",
      crumb: "App > Where the work happens",
      say: ["One or two short sentences about what the user does here.", "Name the button before the cursor reaches it."],
      steps: [{ go: "/" }, { wait: 1000, start: true }, { click: "text=A real button", wait: 1500 }],
    },
    {
      id: "s3-proof",
      chapter: "What changes",
      crumb: "App > The screen with the proof",
      say: ["End on the screen that proves it, with the real number or status on it."],
      steps: [{ go: "/" }, { wait: 1000, start: true }, { hover: "text=The number or status", wait: 2000 }],
    },
  ],
  outroTitle: "Thank you",
  outroSub: "Looking forward to your feedback",
  outro: { type: "outro", seconds: 4.5 },
};
fs.writeFileSync(path.join(dir, "story.json"), JSON.stringify(story, null, 2));
fs.writeFileSync(path.join(dir, ".gitignore"), ".env\nraw/\nbuild/\nout/\n");
fs.writeFileSync(path.join(dir, "brief.md"), `# ${name}\n\n- Audience:\n- The one thing they must remember:\n- Length:\n- Voice: clone / none\n- Brand: aidapt / client / neutral\n- App URL and data: (staging or demo data only)\n- Must not claim:\n- Approvals: script ( ) draft ( ) final ( )\n`);
console.log(dir);
