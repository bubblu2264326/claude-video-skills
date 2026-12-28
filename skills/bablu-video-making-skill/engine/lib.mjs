// Shared helpers for the bablu-video-making-skill engine (formerly walkthrough-video).
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

export const ENGINE = path.dirname(fileURLToPath(import.meta.url));

const CHROME_CANDIDATES = [
  process.env.WT_CHROME,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
];
export function chromePath() {
  const c = CHROME_CANDIDATES.find((p) => p && fs.existsSync(p));
  if (!c) die("Google Chrome not found. Install Chrome or set WT_CHROME to its exe path.");
  return c;
}

// Saved browser profiles (one per app) live outside projects so a sign-in is reused by every video.
export function profileDir(name) {
  const base = process.env.WT_PROFILES || path.join(os.homedir(), ".walkthrough-video", "profiles");
  const safe = String(name).replace(/[^a-z0-9._-]/gi, "-");
  return path.join(base, safe);
}

export function die(msg) {
  console.error("ERROR: " + msg);
  process.exit(1);
}

export function loadProject(dir) {
  const proj = path.resolve(dir || ".");
  const file = path.join(proj, "story.json");
  if (!fs.existsSync(file)) die(`No story.json in ${proj}`);
  let story;
  try {
    story = JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (e) {
    die(`story.json is not valid JSON: ${e.message}`);
  }
  if (!Array.isArray(story.scenes) || !story.scenes.length) die("story.json needs a non-empty scenes array");
  const ids = new Set();
  for (const s of story.scenes) {
    if (!s.id || !/^[a-z0-9_-]+$/i.test(s.id)) die(`Scene id "${s.id}" must be letters, digits, - or _`);
    if (ids.has(s.id)) die(`Duplicate scene id ${s.id}`);
    ids.add(s.id);
    s.say = Array.isArray(s.say) ? s.say : s.say ? [s.say] : [];
  }
  return { proj, story };
}

// Reads KEY=VALUE pairs from <project>/.env without printing them. Values never go into story.json.
export function loadEnv(proj) {
  const f = path.join(proj, ".env");
  const env = {};
  if (!fs.existsSync(f)) return env;
  for (const line of fs.readFileSync(f, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/i);
    if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
  return env;
}

export function probeDuration(file) {
  const r = spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file], { encoding: "utf8" });
  const d = parseFloat(r.stdout);
  if (!isFinite(d)) die(`ffprobe could not read ${file}`);
  return d;
}

export function probeSize(file) {
  const r = spawnSync("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0", file], { encoding: "utf8" });
  const [w, h] = r.stdout.trim().split(",").map(Number);
  return { w, h };
}

export function ffmpeg(args, label = "ffmpeg") {
  const r = spawnSync("ffmpeg", ["-y", "-hide_banner", "-loglevel", "error", ...args], { stdio: "inherit" });
  if (r.status !== 0) die(`${label} failed`);
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const rel = (proj, f) => path.relative(proj, f).replace(/\\/g, "/");
