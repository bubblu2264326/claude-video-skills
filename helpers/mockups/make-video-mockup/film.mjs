// Films a web page on a laptop: moving shots of real captures, joined by hard cuts, rendered frame by frame to MP4.
// It uses the laptop, room and lens of make-mockup-studio, which must sit beside this folder (or at MOCKUP_STUDIO).
//
//   node film.mjs sheet  <film.json> <sheet.jpg>     the first and last frame of every shot, small, to check the plan
//   node film.mjs render <film.json> <out.mp4>       every frame at full size, then <out>-check.jpg with each cut
//
// film.json:  { "size": "1920x1080", "fps": 30, "shots": [ { "page": "home.png", "move": "push-in", "seconds": 4,
//               "scroll": 0, "on": [0.5, 0.35] }, ... ] }
//   page     a capture made with: node ../make-mockup-studio/shoot.mjs capture <url> home.png --full
//   move     scroll | drift | push-in | pull-out | turn | slide | rack-focus | text-macro
//   scroll   how far down the page, in screens; [from, to] scrolls during the shot
//   on       what the camera looks at, as the capture lists it: [across, screens down the page]
//   to       rack-focus only: the second thing, which the focus moves to
//   side     "left" or "right": which way the camera turns or travels (shots alternate when it is left out)
//   close    how near the camera gets, 0.3 (very close) to 1 (the whole screen), when the move's own is too near or too far
//   f        the lens opening, when the move's own is too soft or too sharp
// The camera is steady. "handheld": true at the top level adds a faint, slow sway. Needs ffmpeg for render.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const STUDIO = process.env.MOCKUP_STUDIO || join(HERE, '..', 'make-mockup-studio');
const usage = () => { console.error(readFileSync(new URL(import.meta.url), 'utf8').split('\n').filter((l) => /^\/\/ {3}node/.test(l)).map((l) => l.slice(3)).join('\n')); process.exit(2); };
const [cmd, planFile, out] = process.argv.slice(2);

// The screen in points and the drawn bars above the page, as in make-mockup-studio.
const SCREEN = { w: 1512, h: 982, chrome: 89 }, VIEW = SCREEN.h - SCREEN.chrome;
// Each move as [start, end]: yaw in degrees times the side, close as a share of the farthest distance at which the
// screen still fills the frame, dx as a sideways shift of the aim in screen widths times the side, f the lens opening.
const MOVES = {
  'scroll': { yaw: [0, 0], close: [1, 0.97], dx: [0, 0], f: 2.8, by: 1 },
  'drift': { yaw: [0, 3], close: [0.9, 0.9], dx: [-0.03, 0.03], f: 2.8 },
  'push-in': { yaw: [4, 4], close: [1, 0.62], dx: [0, 0], f: 2.8 },
  'pull-out': { yaw: [4, 4], close: [0.62, 1], dx: [0, 0], f: 2.8 },
  'turn': { yaw: [5, 13], close: [0.92, 0.92], dx: [0, 0], f: 2.8 },
  'slide': { yaw: [8, 8], close: [0.66, 0.66], dx: [-0.14, 0.14], f: 2.8 },
  'rack-focus': { yaw: [20, 20], close: [0.85, 0.85], dx: [-0.01, 0.01], f: 2 },
  'text-macro': { yaw: [10, 10], close: [0.4, 0.4], dx: [-0.08, 0.08], f: 2.8 },
};
const lerp = (a, b, t) => a + (b - a) * t;
// starts slowly over the first quarter, then holds its speed into the cut; the last shot also slows to a stop
const glide = (t, land) => { const a = 0.25, norm = 1 - a / 2 - (land ? a / 2 : 0); return t < a ? t * t / (2 * a) / norm : land && t > 1 - a ? 1 - (1 - t) ** 2 / (2 * a) / norm : (t - a / 2) / norm; };
const smooth = (t) => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x); };

// Where a video first has something in it, in seconds: the first moment its picture holds at least half the detail
// of its busier moments. A video that opens on a blank card would otherwise play blank through a short shot.
function busyFrom(video) {
  const PER = 4, W = 32, H = 18;
  const raw = spawnSync('ffmpeg', ['-loglevel', 'error', '-t', '30', '-i', video, '-vf', `fps=${PER},scale=${W}:${H},format=gray`, '-f', 'rawvideo', '-'], { maxBuffer: 1 << 24 }).stdout || Buffer.alloc(0);
  const detail = [];
  for (let o = 0; o + W * H <= raw.length; o += W * H) {
    let sum = 0, sq = 0;
    for (let i = o; i < o + W * H; i++) { sum += raw[i]; sq += raw[i] * raw[i]; }
    detail.push(Math.sqrt(Math.max(0, sq / (W * H) - (sum / (W * H)) ** 2)));
  }
  const busy = [...detail].sort((a, b) => a - b)[Math.floor(detail.length * 0.75)] || 0;
  return Math.max(0, detail.findIndex((d) => d >= busy / 2)) / PER;
}

function readPlan() {
  if (!planFile || !out || !existsSync(planFile)) usage();
  const plan = JSON.parse(readFileSync(planFile, 'utf8')), dir = dirname(resolve(planFile));
  const [W, H] = String(plan.size || '1920x1080').split('x').map(Number), fps = plan.fps || 30;
  if (!(W > 0 && H > 0) || W % 2 || H % 2) throw new Error('"size" must be like 1920x1080, both even.');
  const pages = [];
  const shots = (plan.shots || []).map((s, i) => {
    const move = MOVES[s.move], file = resolve(dir, s.page || ''), n = i + 1;
    if (!move) throw new Error(`Shot ${n}: "move" must be one of ${Object.keys(MOVES).join(', ')}.`);
    if (!s.page || !existsSync(file)) throw new Error(`Shot ${n}: no capture at ${file}.`);
    if (!(s.seconds >= 2.5 && s.seconds <= 8)) throw new Error(`Shot ${n}: "seconds" must be between 2.5 and 8.`);
    if (!pages.includes(file)) pages.push(file);
    const side = existsSync(file + '.json') ? JSON.parse(readFileSync(file + '.json', 'utf8')) : {};
    const max = Math.max(0, (side.screens || 1) - 1), [from, to = from + (move.by || 0)] = [].concat(s.scroll ?? 0);
    const scroll = [from, to].map((v) => Math.min(max, Math.max(0, v)));
    const on = s.on || [0.5, scroll[0] + 0.42], dirSign = s.side === 'left' ? -1 : s.side === 'right' ? 1 : i % 2 ? 1 : -1;
    if (s.close != null && !(s.close >= 0.3 && s.close <= 1)) throw new Error(`Shot ${n}: "close" must be between 0.3 and 1.`);
    if (s.move === 'rack-focus' && !s.to) throw new Error(`Shot ${n}: rack-focus needs "to", the second thing to focus on.`);
    // the page's videos this shot can see, each cut into frames at the film's rate: 8 seconds from where the video
    // first has something in it (many open on a blank card), then it loops
    const videos = (side.videos || []).map((v, vi) => ({ ...v, vi })).filter((v) => v.y + v.h > Math.min(...scroll) * VIEW && v.y < (Math.max(...scroll) + 1) * VIEW).map((v) => {
      const dir = join(file + '.videos', `${v.vi}-${fps}fps`), w = Math.round(v.w) * 2, h = Math.round(v.h) * 2;
      if (!existsSync(dir)) {
        mkdirSync(dir, { recursive: true });
        spawnSync('ffmpeg', ['-loglevel', 'error', '-y', '-ss', String(busyFrom(join(file + '.videos', v.file))), '-t', '8', '-i', join(file + '.videos', v.file), '-vf', `fps=${fps},scale=${w}:${h}:force_original_aspect_ratio=increase,crop=${w}:${h}`, '-q:v', '4', join(dir, '%d.jpg')]);
      }
      const key = join(file + '.videos', `${v.vi}-key.png`);
      return { ...v, dir, key: existsSync(key) && key, count: readdirSync(dir).length };
    }).filter((v) => v.count);
    return { ...s, n, move, videos, name: s.move, page: pages.indexOf(file), screen: { domain: side.domain || '', dark: !!side.dark }, scroll, on, dirSign, frames: Math.round(s.seconds * fps) };
  });
  if (!shots.length) throw new Error('The plan has no shots.');
  return { W, H, fps, shots, pages, handheld: plan.handheld === true };
}

// where a place on the page sits on the screen (shares of its width and height) at a given scroll
const onScreen = ([x, down], scroll) => [x, (SCREEN.chrome + (down - scroll) * VIEW) / SCREEN.h];
const clamp01 = (v) => Math.min(1, Math.max(0, v));

// a shot's own "close" replaces the near end of its move: where a push-in ends, where a pull-out starts
const closeOf = ({ move, close }) => close ? (move.close[0] < move.close[1] ? [close, move.close[1]] : move.close[0] > move.close[1] ? [move.close[0], close] : [close, close]) : move.close;

// One frame's camera: t runs 0..1 through the shot, clock is seconds since the film began.
function frameOf(plan, shot, t, clock, last) {
  const { move, dirSign: d } = shot, p = glide(t, last), scroll = lerp(shot.scroll[0], shot.scroll[1], p);
  const look = onScreen(shot.on, scroll), far = shot.to ? onScreen(shot.to, scroll) : look;
  const mid = [(look[0] + far[0]) / 2, (look[1] + far[1]) / 2];
  const aim = [clamp01(mid[0] + d * lerp(move.dx[0], move.dx[1], p)), clamp01(mid[1])];
  // the focus crosses in about 1.2 seconds around the middle of a rack-focus shot
  const r = smooth((t - 0.5) * shot.seconds / 1.2 + 0.5);
  const focus = shot.to ? [lerp(look[0], far[0], r), lerp(look[1], far[1], r)].map(clamp01) : aim;
  const w = 2 * Math.PI * clock, h = plan.handheld ? 1 : 0;
  return {
    W: plan.W, H: plan.H, page: `/page/${shot.page}.png`, screen: shot.screen, scroll: scroll * VIEW,
    fov: 36, tilt: 6, pitch: 'level', yaw: d * lerp(move.yaw[0], move.yaw[1], p), close: lerp(...closeOf(shot), p),
    aim, focus, N: shot.f || move.f,
    videos: shot.videos.map((v) => ({ x: v.x, y: v.y, w: v.w, h: v.h, key: v.key && `/video/${shot.n}/${v.vi}/key.png`, url: `/video/${shot.n}/${v.vi}/${1 + Math.floor(t * shot.seconds * plan.fps) % v.count}.jpg` })),
    shake: [h * 0.04 * (Math.sin(w * 0.31 + 1) + 0.4 * Math.sin(w * 0.83 + 2)), h * 0.03 * (Math.sin(w * 0.37 + 4) + 0.4 * Math.sin(w * 0.97)), h * 0.02 * Math.sin(w * 0.23 + 3)],
  };
}

// the studio's scene with this film's captures, and one frame of it as a JPEG
async function open(plan) {
  const stage = join(STUDIO, 'stage.mjs');
  if (!existsSync(stage)) throw new Error(`make-mockup-studio is not at ${STUDIO}: put its folder beside this one, or set MOCKUP_STUDIO.`);
  const { openScene } = await import(pathToFileURL(stage));
  const { browser, page } = await openScene({ captures: (path) => { const p = path.match(/^\/page\/(\d+)\.png$/), v = path.match(/^\/video\/(\d+)\/(\d+)\/(\d+\.jpg|key\.png)$/); const clip = v && plan.shots[+v[1] - 1]?.videos.find((x) => x.vi === +v[2]); return p ? plan.pages[+p[1]] : !clip ? null : v[3] === 'key.png' ? clip.key : join(clip.dir, v[3]); }, gpu: !!process.env.FILM_GPU });
  const frame = (cfg) => page.evaluate(async (c) => {
    const r = await window.renderShot({ ...c, type: 'image/jpeg' });
    return { url: r.url, seconds: r.stats.seconds, short: r.stats.captureFit.drawH < r.stats.captureFit.availH - 1 };
  }, cfg);
  return { browser, page, frame };
}

function warn(shot, f) {
  const notes = [];
  if (f.short) notes.push('the page ends above the bottom of the screen: lower "scroll"');
  const speed = Math.abs(shot.scroll[1] - shot.scroll[0]) * VIEW / shot.seconds;
  if (speed > 350) notes.push(`the page scrolls at ${speed.toFixed(0)} points a second, too fast to read: scroll less or lengthen the shot`);
  return notes;
}

async function sheet() {
  const plan = readPlan(), small = { ...plan, W: 960, H: Math.round(960 * plan.H / plan.W / 2) * 2 };
  const { browser, page, frame } = await open(plan);
  try {
    const cells = []; let clock = 0;
    for (const shot of plan.shots) {
      const last = shot === plan.shots.at(-1), notes = new Set();
      for (const t of [0, 1]) { const f = await frame({ ...frameOf(small, shot, t, clock + t * shot.seconds, last), seed: cells.length }); cells.push(f.url); warn(shot, f).forEach((x) => notes.add(x)); }
      clock += shot.seconds;
      const prev = plan.shots[shot.n - 2];
      if (prev && prev.name === shot.name) notes.add('the same move as the shot before: change the move or the distance so the cut reads');
      console.log(`${String(shot.n).padStart(2)}  ${shot.name.padEnd(11)} ${shot.seconds} s  scroll ${shot.scroll.map((v) => v.toFixed(2)).join(' to ')}${notes.size ? '\n      ' + [...notes].join('\n      ') : ''}`);
    }
    const jpg = await page.evaluate(async ({ cells, w, h, labels }) => {
      const c = document.createElement('canvas'), pad = 12, top = 34; c.width = 2 * w + 3 * pad; c.height = (cells.length / 2) * (h + top) + pad;
      const g = c.getContext('2d'); g.fillStyle = '#111'; g.fillRect(0, 0, c.width, c.height); g.font = '600 20px sans-serif'; g.fillStyle = '#fff';
      for (let i = 0; i < cells.length; i++) { const img = new Image(); img.src = cells[i]; await img.decode(); const row = i >> 1, y = row * (h + top) + top; if (!(i & 1)) g.fillText(labels[row], pad, y - 9); g.drawImage(img, pad + (i & 1) * (w + pad), y, w, h); }
      return c.toDataURL('image/jpeg', 0.88);
    }, { cells, w: small.W / 2, h: small.H / 2, labels: plan.shots.map((s) => `${s.n}  ${s.name}  ${s.seconds} s   start → end`) });
    mkdirSync(dirname(resolve(out)), { recursive: true }); writeFileSync(out, Buffer.from(jpg.split(',')[1], 'base64'));
    console.log(`${out}  ${plan.shots.length} shots, ${plan.shots.reduce((a, s) => a + s.seconds, 0).toFixed(1)} s at ${plan.W} × ${plan.H}, ${plan.fps} frames a second`);
  } finally { await browser.close(); }
}

async function render() {
  const plan = readPlan(), total = plan.shots.reduce((a, s) => a + s.frames, 0);
  if (spawnSync('ffmpeg', ['-version']).status !== 0) throw new Error('ffmpeg is not installed: render needs it.');
  mkdirSync(dirname(resolve(out)), { recursive: true });
  const ff = spawn('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(plan.fps), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'slow', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((res, rej) => { ff.on('error', rej); ff.on('close', (code) => code ? rej(new Error(`ffmpeg stopped with code ${code}.`)) : res()); });
  const { browser, frame } = await open(plan);
  const cuts = []; let n = 0, spent = 0;
  try {
    for (const shot of plan.shots) {
      const last = shot === plan.shots.at(-1), start = n;
      for (let i = 0; i < shot.frames; i++, n++) {
        const f = await frame({ ...frameOf(plan, shot, i / (shot.frames - (last ? 1 : 0)), n / plan.fps, last), seed: n });
        spent += f.seconds;
        if (!ff.stdin.write(Buffer.from(f.url.split(',')[1], 'base64'))) await new Promise((r) => ff.stdin.once('drain', r));
        if (n % plan.fps === 0) console.log(`  ${n} of ${total} frames, shot ${shot.n}, ${(spent / (n + 1)).toFixed(1)} s a frame`);
      }
      cuts.push([start, n - 1]);
    }
  } finally { await browser.close(); ff.stdin.end(); }
  await done;

  // the file itself: its length, and the frames on both sides of every cut
  const probe = JSON.parse(spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-count_frames', '-show_entries', 'stream=nb_read_frames,width,height,r_frame_rate,codec_name', '-of', 'json', out], { encoding: 'utf8' }).stdout || '{}').streams?.[0] || {};
  console.log(`${out}  ${probe.width} × ${probe.height}  ${probe.codec_name}  ${probe.nb_read_frames} frames at ${probe.r_frame_rate}  ${(total / plan.fps).toFixed(1)} s`);
  if (+probe.nb_read_frames !== total) console.log(`The file holds ${probe.nb_read_frames} frames, the plan ${total}: something was lost in encoding.`);
  const picks = cuts.flatMap(([a, b]) => [a, Math.round((a + b) / 2), b]), check = out.replace(/\.mp4$/i, '') + '-check.jpg';
  spawnSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', out, '-vf', `select='${picks.map((p) => `eq(n\\,${p})`).join('+')}',scale=640:-2,tile=3x${cuts.length}:padding=6`, '-frames:v', '1', '-q:v', '3', check]);
  console.log(`${check}  one row a shot: its first, middle and last frame. Each row's last frame and the next row's first are a cut.`);
}

const run = { sheet, render }[cmd];
if (!run) usage();
try { await run(); } catch (e) { console.error(String(e.message || e)); process.exit(1); }
