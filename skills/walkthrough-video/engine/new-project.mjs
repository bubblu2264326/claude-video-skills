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
const story = {
  name,
  title: "Title of the video",
  subtitle: "Who it is for, in one line",
  brand: { preset: "aidapt" },
  watermark: "Demo data",
  voice: "clone",
  app: { url: opt("--url", "http://localhost:5173"), profile: null, viewport: [1280, 720], allowHosts: [] },
  speak: {},
  scenes: [
    {
      id: "s1-problem",
      chapter: "The problem",
      say: ["One or two short sentences, written the way you speak."],
      steps: [{ go: "/" }, { wait: 1500 }],
    },
  ],
  outroTitle: "Thank you",
  outroSub: "Looking forward to your feedback",
};
fs.writeFileSync(path.join(dir, "story.json"), JSON.stringify(story, null, 2));
fs.writeFileSync(path.join(dir, ".gitignore"), ".env\nraw/\nbuild/\nout/\n");
fs.writeFileSync(path.join(dir, "brief.md"), `# ${name}\n\n- Audience:\n- The one thing they must remember:\n- Length:\n- Voice: clone / none\n- Brand: aidapt / client / neutral\n- App URL and data: (staging or demo data only)\n- Must not claim:\n- Approvals: script ( ) draft ( ) final ( )\n`);
console.log(dir);
