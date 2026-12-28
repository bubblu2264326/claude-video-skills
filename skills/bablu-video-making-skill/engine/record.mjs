// Records each scene of story.json as its own clip: raw/<scene>.mp4 + raw/<scene>.events.json.
// Capture: CDP screencast at 2x device scale (sharp when zoomed), fake cursor with click ripples,
// and the on-screen box + time of every step, so zooms and notes land exactly on target.
// Usage: node record.mjs <project> [--only s1,s3] [--headed]
import { chromium } from "playwright-core";
import fs from "node:fs";
import path from "node:path";
import { loadProject, loadEnv, chromePath, profileDir, die, sleep, ffmpeg } from "./lib.mjs";

const args = process.argv.slice(2);
const projArg = args.find((a) => !a.startsWith("--"));
const onlyArg = args.includes("--only") ? args[args.indexOf("--only") + 1] : null;
const headed = args.includes("--headed");
const { proj, story } = loadProject(projArg);
const env = loadEnv(proj);
const app = story.app || die("story.json needs app.url");
if (!app.url) die("story.json needs app.url");
const base = new URL(app.url);
const allowHosts = new Set([base.host, ...(app.allowHosts || [])]);
const [VW, VH] = app.viewport || [1280, 720];
const DSF = 2;
const RAW = path.join(proj, "raw");
fs.mkdirSync(RAW, { recursive: true });

const only = onlyArg ? new Set(onlyArg.split(",")) : null;
const scenes = story.scenes.filter((s) => (only ? only.has(s.id) : true) && !s.clip && (s.steps || []).length);
if (!scenes.length) die("No scenes to record (scenes with an external clip are skipped).");

const ACCENT = (story.brand && story.brand.accent) || "#11A8A0";
const CURSOR_JS = `
(() => {
  if (window.__curInstalled) return; window.__curInstalled = true;
  const mk = () => {
    const c = document.createElement('div');
    c.style.cssText = 'position:fixed;left:0;top:0;width:28px;height:28px;z-index:2147483647;pointer-events:none;transform:translate(-100px,-100px);will-change:transform;filter:drop-shadow(0 2px 3px rgba(0,0,0,.35))';
    c.innerHTML = '<svg width="28" height="28" viewBox="0 0 24 24"><path d="M4 2 L4 19 L8.6 14.6 L11.6 21.4 L14.2 20.2 L11.2 13.6 L17.6 13.6 Z" fill="#fff" stroke="#111" stroke-width="1.4" stroke-linejoin="round"/></svg>';
    document.documentElement.appendChild(c);
    const st = document.createElement('style');
    st.textContent = '@keyframes __rip{from{transform:translate(-50%,-50%) scale(.2);opacity:.6}to{transform:translate(-50%,-50%) scale(1.5);opacity:0}} ::-webkit-scrollbar{display:none}';
    document.documentElement.appendChild(st);
    const last = window.__curPos || {x:-100,y:-100};
    c.style.transform = 'translate(' + last.x + 'px,' + last.y + 'px)';
    window.addEventListener('mousemove', e => { window.__curPos={x:e.clientX,y:e.clientY}; c.style.transform = 'translate(' + e.clientX + 'px,' + e.clientY + 'px)'; }, true);
    window.addEventListener('mousedown', e => {
      const r = document.createElement('div');
      r.style.cssText = 'position:fixed;left:'+e.clientX+'px;top:'+e.clientY+'px;width:46px;height:46px;border-radius:50%;background:${ACCENT}66;border:2px solid ${ACCENT};z-index:2147483646;pointer-events:none;animation:__rip .5s ease-out forwards';
      document.documentElement.appendChild(r); setTimeout(() => r.remove(), 600);
    }, true);
  };
  if (document.documentElement) mk(); else document.addEventListener('DOMContentLoaded', mk);
})();`;

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const launchOpts = {
  executablePath: chromePath(),
  headless: !headed,
  viewport: { width: VW, height: VH },
  deviceScaleFactor: DSF,
  args: ["--force-color-profile=srgb", "--hide-scrollbars", `--window-size=${VW},${VH + 120}`],
};
let ctx, browser;
if (app.profile) {
  const dir = profileDir(app.profile);
  if (!fs.existsSync(dir)) die(`Profile "${app.profile}" not found. Run: node login.mjs ${app.profile} ${app.url}  (the user signs in by hand)`);
  ctx = await chromium.launchPersistentContext(dir, launchOpts);
} else {
  browser = await chromium.launch(launchOpts);
  ctx = await browser.newContext({ viewport: launchOpts.viewport, deviceScaleFactor: DSF });
}
await ctx.addInitScript(CURSOR_JS);
// Hide developer-only bits on camera (a debug badge, an engine label): app.css rules and app.hideText
// (elements whose own text starts with one of these strings). Nothing in the app is changed.
if (app.css || (app.hideText && app.hideText.length)) {
  await ctx.addInitScript(({ css, hide }) => {
    const run = () => {
      if (css && !document.getElementById("__wt_css")) { const st = document.createElement("style"); st.id = "__wt_css"; st.textContent = css; document.head.appendChild(st); }
      if (hide && hide.length) for (const el of document.querySelectorAll("body *")) {
        if (el.children.length) continue;
        const tx = (el.textContent || "").trim();
        if (hide.some((h) => tx.startsWith(h))) el.style.visibility = "hidden";
      }
    };
    document.addEventListener("DOMContentLoaded", () => { run(); new MutationObserver(run).observe(document.body, { childList: true, subtree: true }); });
  }, { css: app.css || "", hide: app.hideText || [] });
}
// app.initScript: a JS file in the project injected into every page (e.g. blur real company names on camera).
if (app.initScript) {
  const f = path.join(proj, app.initScript);
  if (!fs.existsSync(f)) die(`app.initScript not found: ${f}`);
  await ctx.addInitScript({ content: fs.readFileSync(f, "utf8") });
}
const page = ctx.pages()[0] || (await ctx.newPage());
page.setDefaultTimeout(app.timeoutMs || 15000);
const cdp = await ctx.newCDPSession(page);

let pos = { x: VW / 2, y: VH / 2 };
// Frames and steps share one clock: wall time from the first frame's arrival. (Chrome's own frame
// timestamp is unusable for the first frame: it carries the time of the last paint, seconds earlier.)
let frames, t0, meta0, n, frameDir;
cdp.on("Page.screencastFrame", ({ data, sessionId }) => {
  if (!frames) return;
  const now = Date.now() / 1000;
  if (t0 === null) { t0 = now; meta0 = 0; }
  const file = path.join(frameDir, String(n++).padStart(6, "0") + ".jpg");
  fs.writeFileSync(file, Buffer.from(data, "base64"));
  frames.push({ file, t: now - t0 });
  cdp.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
});
const nowT = () => (t0 === null ? 0 : Date.now() / 1000 - t0);

function checkHost() {
  const u = page.url();
  if (u.startsWith("about:") || u.startsWith("data:")) return;
  const h = new URL(u).host;
  if (!allowHosts.has(h)) die(`Navigation left the allowed hosts (${[...allowHosts].join(", ")}): ${u}. Add it to app.allowHosts only if it belongs to this app.`);
}

async function boxOf(sel) {
  const loc = page.locator(sel).first();
  await loc.waitFor({ state: "visible" });
  await loc.scrollIntoViewIfNeeded();
  return { loc, b: await loc.boundingBox() };
}
async function glide(x, y, ms = 700) {
  const steps = Math.max(12, Math.round(ms / 16));
  const { x: x0, y: y0 } = pos;
  const cx = (x0 + x) / 2 + (y - y0) * 0.08, cy = (y0 + y) / 2 - (x - x0) * 0.05;
  for (let i = 1; i <= steps; i++) {
    const t = ease(i / steps);
    await page.mouse.move((1 - t) ** 2 * x0 + 2 * (1 - t) * t * cx + t * t * x, (1 - t) ** 2 * y0 + 2 * (1 - t) * t * cy + t * t * y);
    await sleep(ms / steps);
  }
  pos = { x, y };
}
async function wheel(dy, ms = 1100) {
  const steps = Math.max(10, Math.round(ms / 16));
  let done = 0;
  for (let i = 1; i <= steps; i++) {
    const target = dy * ease(i / steps);
    await page.mouse.wheel(0, target - done);
    done = target;
    await sleep(ms / steps);
  }
}

const bx = (b) => (b ? { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height) } : undefined);
// Box of an element without moving the cursor or scrolling (arrow targets, marks). Null if not visible.
async function quietBox(sel) {
  const loc = page.locator(sel).first();
  if (!(await loc.isVisible().catch(() => false))) return null;
  return loc.boundingBox();
}

async function runStep(st, events) {
  // A step's drawing: "circle" or { shape, to, label, style, color, atWord, hold }.
  let draw = st.draw ? (typeof st.draw === "string" ? { shape: st.draw } : { ...st.draw }) : null;
  const mark = async (type, b) => {
    if (draw && b) {
      // tight box around the element's text, so a highlight or underline covers the words, not a full-width row
      const sel = st.mark || st.click || st.hover || st.waitFor || st.type || st.typeEnv;
      const tb = sel ? await page.locator(sel).first().evaluate((el) => {
        const r = document.createRange(); r.selectNodeContents(el);
        const q = r.getBoundingClientRect();
        return q.width > 0 ? { x: q.x, y: q.y, width: q.width, height: q.height } : null;
      }).catch(() => null) : null;
      if (tb && tb.width < b.width * 0.85) draw.textBox = bx(tb);
    }
    if (draw && draw.to) {
      const tb = await quietBox(draw.to);
      if (!tb) die(`draw.to "${draw.to}" is not visible at this step`);
      draw.toBox = bx(tb);
    }
    events.push({
      t: +nowT().toFixed(3), type, label: st.label || st.click || st.hover || st.type || st.typeEnv || st.mark || type,
      ...(b ? { box: bx(b) } : {}),
      ...(st.zoom ? { zoom: st.zoom === true ? 1 : st.zoom } : {}),
      ...(st.note ? { note: st.note } : {}),
      ...(draw ? { draw } : {}),
    });
  };
  if (st.mark) {
    const loc = page.locator(st.mark).first();
    await loc.waitFor({ state: "visible" });
    await mark("mark", await loc.boundingBox());
  } else if (st.go !== undefined) {
    const url = new URL(st.go, app.url).toString();
    if (!allowHosts.has(new URL(url).host)) die(`go: ${url} is not on an allowed host`);
    await page.goto(url, { waitUntil: st.until || "networkidle" });
    await mark("go");
  } else if (st.click) {
    const { b } = await boxOf(st.click);
    await glide(b.x + b.width / 2, b.y + b.height / 2, st.ms || 700);
    await mark("click", b);
    await sleep(120);
    await page.mouse.down(); await sleep(70); await page.mouse.up();
  } else if (st.hover) {
    const { b } = await boxOf(st.hover);
    await glide(b.x + b.width / 2, b.y + b.height / 2, st.ms || 650);
    await mark("hover", b);
  } else if (st.type || st.typeEnv) {
    const sel = st.type || st.typeEnv;
    const text = st.typeEnv ? env[st.env] : st.text;
    if (st.typeEnv && text === undefined) die(`typeEnv: ${st.env} is not set in ${proj}\\.env`);
    if (text === undefined) die(`type: "${sel}" needs a text`);
    const { b } = await boxOf(sel);
    await glide(b.x + Math.min(b.width / 2, 60), b.y + b.height / 2, st.ms || 600);
    await mark("type", b);
    await page.mouse.click(b.x + Math.min(b.width / 2, 60), b.y + b.height / 2);
    if (st.clear !== false) await page.locator(sel).first().fill("");
    await page.keyboard.type(String(text), { delay: st.typeEnv ? 40 : st.delay || 70 });
  } else if (st.press) {
    await page.keyboard.press(st.press);
    await mark("press");
  } else if (st.scroll !== undefined) {
    await wheel(Number(st.scroll), st.ms || 1100);
    await mark("scroll");
  } else if (st.scrollTo) {
    const loc = page.locator(st.scrollTo).first();
    await loc.waitFor({ state: "attached" });
    const top = await loc.evaluate((el, off) => el.getBoundingClientRect().top - off, st.offset ?? 140);
    await wheel(top, st.ms || 1100);
    await mark("scroll", await loc.boundingBox());
  } else if (st.waitFor) {
    await page.locator(st.waitFor).first().waitFor({ state: "visible", timeout: st.timeoutMs || 30000 });
    await mark("ready", await page.locator(st.waitFor).first().boundingBox());
  } else if (st.wait !== undefined) {
    // pure pause, nothing to log
  } else {
    die(`Unknown step: ${JSON.stringify(st)}`);
  }
  await sleep(st.after ?? st.wait ?? 600);
  checkHost();
}

for (const scene of scenes) {
  frames = []; t0 = null; meta0 = null; n = 0;
  frameDir = path.join(RAW, scene.id + "_frames");
  fs.rmSync(frameDir, { recursive: true, force: true });
  fs.mkdirSync(frameDir, { recursive: true });
  const events = [];
  const steps = scene.steps;
  // Steps before "start": true (or a leading go) happen off camera, so the clip opens on a loaded page.
  let i = 0;
  const startIdx = steps.findIndex((s) => s.start);
  const pre = startIdx >= 0 ? startIdx : steps[0].go !== undefined ? 1 : 0;
  try {
    for (; i < pre; i++) await runStep(steps[i], []);
    await page.mouse.move(pos.x, pos.y);
    await cdp.send("Page.startScreencast", { format: "jpeg", quality: 88, maxWidth: VW * DSF, maxHeight: VH * DSF, everyNthFrame: 1 });
    for (let k = 0; k < 100 && t0 === null; k++) await sleep(30);
    if (t0 === null) die(`Scene ${scene.id}: Chrome sent no frames`);
    await sleep(scene.leadMs ?? 800);
    for (; i < steps.length; i++) await runStep(steps[i], events);
    await sleep(scene.tailMs ?? 900);
  } catch (e) {
    const shot = path.join(RAW, scene.id + ".error.png");
    await page.screenshot({ path: shot }).catch(() => {});
    await cdp.send("Page.stopScreencast").catch(() => {});
    console.error(`FAILED scene ${scene.id}, step ${i + 1}: ${JSON.stringify(steps[i])}\n  ${String(e.message).split("\n")[0]}\n  screenshot: ${shot}`);
    await ctx.close(); if (browser) await browser.close();
    process.exit(2);
  }
  await cdp.send("Page.stopScreencast").catch(() => {});
  const fr = frames; frames = null;
  const dur = nowT() + 0.3;
  if (!fr.length) die(`Scene ${scene.id}: no frames captured`);
  const list = path.join(frameDir, "list.txt");
  const lines = [];
  for (let k = 0; k < fr.length; k++) {
    const d = k + 1 < fr.length ? fr[k + 1].t - fr[k].t : Math.max(0.05, dur - fr[k].t);
    lines.push(`file '${fr[k].file.replace(/\\/g, "/")}'`, `duration ${Math.max(0.001, d).toFixed(4)}`);
  }
  lines.push(`file '${fr[fr.length - 1].file.replace(/\\/g, "/")}'`);
  fs.writeFileSync(list, lines.join("\n"));
  const out = path.join(RAW, scene.id + ".mp4");
  ffmpeg(["-f", "concat", "-safe", "0", "-i", list, "-vf", `fps=30,scale=${VW * DSF}:${VH * DSF}:flags=lanczos,format=yuv420p`, "-t", dur.toFixed(3), "-c:v", "libx264", "-crf", "18", "-preset", "veryfast", "-movflags", "+faststart", out], `encode ${scene.id}`);
  fs.writeFileSync(path.join(RAW, scene.id + ".events.json"), JSON.stringify({ scene: scene.id, view: { w: VW, h: VH }, duration: +dur.toFixed(2), events }, null, 2));
  if (!process.env.WT_KEEP_FRAMES) fs.rmSync(frameDir, { recursive: true, force: true });
  console.log(`recorded ${scene.id}: ${dur.toFixed(1)}s, ${events.length} steps logged`);
}
await ctx.close();
if (browser) await browser.close();
console.log("RECORD DONE");
