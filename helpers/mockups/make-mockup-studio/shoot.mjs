// Photographs a web page on a laptop: a real capture on the screen, a real room behind it, blur from lens maths.
//   npm i -D playwright && npx playwright install chromium   (once; or set CHROME=chrome to use your installed Chrome)
//
//   node shoot.mjs setup                                       downloads the 3D library and the room photo into assets/ (27 MB, once)
//   node shoot.mjs capture <url> <capture.png> [--dark] [--hide "selector|selector"] [--full]
//   node shoot.mjs photo   <capture.png> <photo.png> [--shot straight-on|low-close-up] [--size 3000x2000]
//                          [--focus x,y] [--aim x,y] [--distance 1.6] [--f 2.8]
//
// --full captures the page to its end (up to eight screens), for make-video-mockup. --focus and --aim are points on the screen as shares of its width and height from the top left (0.5,0.32).
// CHROME_PATH=/path/to/chrome uses that browser binary. MOCKUP_ASSETS=/dir keeps the downloads somewhere else.
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { ASSETS, launch, openScene } from './stage.mjs';

const [cmd, ...rest] = process.argv.slice(2);
const flag = (name, fallback) => { const i = rest.indexOf('--' + name); return i < 0 ? fallback : rest.splice(i, 2)[1]; };
const has = (name) => { const i = rest.indexOf('--' + name); if (i >= 0) rest.splice(i, 1); return i >= 0; };
const usage = () => { console.error(readFileSync(new URL(import.meta.url), 'utf8').split('\n').filter((l) => /^\/\/ {3,}(node|\[)/.test(l)).map((l) => l.slice(3)).join('\n')); process.exit(2); };
const pair = (s, sep = ',') => { const p = String(s).split(sep).map(Number); return p.length === 2 && p.every(Number.isFinite) ? p : usage(); };

// The screen of a 14-inch laptop in points, and the height of the drawn menu bar and browser toolbar above the page
// (SCREEN_PT in screen.js: w, h, menu + toolbar).
const SCREEN = { w: 1512, h: 982, chrome: 89 }, VIEW = SCREEN.h - SCREEN.chrome, MAX_SCREENS = 8;

const THREE = 'https://cdn.jsdelivr.net/npm/three@0.170.0';
const ROOM = 'photo_studio_loft_hall';
const FILES = { 'three.module.js': `${THREE}/build/three.module.js`, 'RGBELoader.js': `${THREE}/examples/jsm/loaders/RGBELoader.js`, 'room.hdr': null };

async function setup() {
  mkdirSync(ASSETS, { recursive: true });
  const get = async (url) => { const r = await fetch(url, { headers: { 'user-agent': 'make-mockup-studio' } }); if (!r.ok) throw new Error(`${url}: ${r.status}`); return r; };
  FILES['room.hdr'] = (await (await get(`https://api.polyhaven.com/files/${ROOM}`)).json()).hdri['4k'].hdr.url;
  for (const [name, url] of Object.entries(FILES)) {
    const file = join(ASSETS, name);
    if (!existsSync(file)) writeFileSync(file, Buffer.from(await (await get(url)).arrayBuffer()));
    console.log(`${name}  ${(statSync(file).size / 1e6).toFixed(1)} MB  ${url}`);
  }
  console.log(`three.js is MIT licensed; the room is "${ROOM}" from Poly Haven, CC0.`);
}

async function capture() {
  const dark = has('dark'), full = has('full'), hide = flag('hide', '').split('|').filter(Boolean), [url, out] = rest;
  if (!url || !out) usage();
  const browser = await launch();
  try {
    const page = await browser.newPage({
      viewport: { width: SCREEN.w, height: VIEW }, deviceScaleFactor: 2, colorScheme: dark ? 'dark' : 'light',
      userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    });
    await page.goto(url, { waitUntil: 'load', timeout: 60000 });
    await page.waitForTimeout(3000);
    await page.evaluate(() => document.fonts.ready);
    for (const sel of hide) console.log(`hid ${await page.evaluate((s) => { const all = document.querySelectorAll(s); all.forEach((e) => e.style.setProperty('display', 'none', 'important')); return all.length; }, sel)} × ${sel}`);
    const info = await page.evaluate(() => {
      const box = (el) => { const b = el.getBoundingClientRect(); return [b.x, b.y, b.width, b.height].map(Math.round); };
      const seen = (el) => { const b = el.getBoundingClientRect(), cs = getComputedStyle(el); return b.width > 0 && b.bottom > 0 && b.top < innerHeight && cs.visibility !== 'hidden' && +cs.opacity > 0.1; };
      const texts = [...document.querySelectorAll('h1,h2,h3,p,a,span,div')].filter((el) => seen(el) && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 2));
      const head = [...document.querySelectorAll('h1')].find(seen) || texts.sort((a, b) => parseFloat(getComputedStyle(b).fontSize) - parseFloat(getComputedStyle(a).fontSize))[0];
      // the text's own width, not its block's
      const range = document.createRange(); if (head) range.selectNodeContents(head);
      const over = [...document.querySelectorAll('body *')].filter((el) => { const cs = getComputedStyle(el), b = el.getBoundingClientRect(); return (cs.position === 'fixed' || el.matches('dialog[open],[role=dialog],[aria-modal=true]')) && seen(el) && b.width * b.height > 0.08 * innerWidth * innerHeight && (el.innerText || '').trim(); });
      const imgs = [...document.images].filter(seen);
      return {
        headline: head && { text: head.innerText.replace(/\s+/g, ' ').slice(0, 90), box: box(range) },
        covering: over.map((el) => ({ selector: el.id ? '#' + el.id : el.tagName.toLowerCase() + (el.classList[0] ? '.' + el.classList[0] : ''), box: box(el), text: (el.innerText || '').replace(/\s+/g, ' ').slice(0, 60) })),
        brokenImages: imgs.filter((i) => !i.complete || !i.naturalWidth).length, widerThanScreen: document.documentElement.scrollWidth > innerWidth,
      };
    });
    mkdirSync(dirname(resolve(out)), { recursive: true });
    const viewH = VIEW;
    let pageH = viewH, parts = [], videos = [];
    if (full) {
      // walk down the page once so pictures and reveal animations load, then hide the bars that would follow the scroll
      const total = await page.evaluate(() => document.documentElement.scrollHeight);
      pageH = Math.min(total, viewH * MAX_SCREENS);
      for (let y = 0; y < pageH; y += viewH) { await page.evaluate((v) => scrollTo(0, v), y); await page.waitForTimeout(400); }
      await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(600);
      // what a camera can aim at: headings, buttons and pictures, with where they sit on the page
      parts = await page.evaluate((maxY) => [...document.querySelectorAll('h1,h2,h3,button,a,img,video')].map((el) => {
        const b = el.getBoundingClientRect(), cs = getComputedStyle(el), t = (el.innerText || el.alt || '').replace(/\s+/g, ' ').trim().slice(0, 50);
        const big = /^H[1-3]$/.test(el.tagName) || (/^(IMG|VIDEO)$/.test(el.tagName) ? b.width > 300 : b.height > 42 && cs.backgroundColor !== 'rgba(0, 0, 0, 0)');
        return big && b.width > 0 && b.left >= 0 && b.right <= innerWidth && b.top + scrollY < maxY && cs.visibility !== 'hidden' ? { kind: el.tagName.toLowerCase(), text: t, x: Math.round(b.x), y: Math.round(b.y + scrollY), w: Math.round(b.width), h: Math.round(b.height) } : null;
      }).filter((p, i, all) => p && !all.slice(0, i).some((q) => q && q.x === p.x && q.y === p.y)).slice(0, 40), pageH);
      // the page's videos, saved beside the capture so make-video-mockup can play them where they sit
      const found = await page.evaluate((maxY) => [...document.querySelectorAll('video')].map((el) => {
        const b = el.getBoundingClientRect(), src = el.currentSrc || el.src || el.querySelector('source')?.src || '';
        return /^https?:/.test(src) && b.width > 80 && b.left >= 0 && b.right <= innerWidth && b.top + scrollY < maxY ? { src, x: b.x, y: b.y + scrollY, w: b.width, h: b.height } : null;
      }).filter(Boolean).slice(0, 30), pageH);
      for (const v of found) {
        try {
          const r = await fetch(v.src, { headers: { referer: url } }), name = `${videos.length}${(new URL(v.src).pathname.match(/\.(mp4|webm|mov)$/i) || ['.mp4'])[0].toLowerCase()}`;
          if (!r.ok || +r.headers.get('content-length') > 80e6) throw new Error(`${r.status}`);
          mkdirSync(resolve(out + '.videos'), { recursive: true }); writeFileSync(join(out + '.videos', name), Buffer.from(await r.arrayBuffer()));
          videos.push({ file: name, x: v.x, y: v.y, w: v.w, h: v.h });
        } catch { console.log(`A video on the page could not be saved (${v.src.slice(0, 80)}): it will show as a still.`); }
      }
      // a video is taken out of the capture, so what the page shows in its place (its poster, or the card) is its still
      await page.evaluate(() => document.querySelectorAll('video').forEach((el) => { el.style.visibility = 'hidden'; }));
      if (total > pageH) console.log(`The page is ${Math.round(total / viewH)} screens long: captured the first ${MAX_SCREENS}.`);
    }
    await page.screenshot({ path: out, type: 'png', ...(full && { fullPage: true, clip: { x: 0, y: 0, width: SCREEN.w, height: pageH } }) });
    // Each saved video's exact outline: emptied and filled with one flat colour, the page itself cuts it to the
    // card's rounded corners and draws its badges over it. That picture is the video's key, <n>-key.png. A still
    // the page lays over a video until it plays (anything covering most of it) is put aside for the key picture.
    if (videos.length) {
      await page.evaluate(() => document.querySelectorAll('video').forEach((el) => {
        el.removeAttribute('poster'); el.removeAttribute('src'); el.replaceChildren(); el.load();
        el.style.cssText += ';background:#f0f!important;opacity:1!important;visibility:visible!important';
        const at = el.getBoundingClientRect(), covers = (r) => Math.max(0, Math.min(r.right, at.right) - Math.max(r.left, at.left)) * Math.max(0, Math.min(r.bottom, at.bottom) - Math.max(r.top, at.top)) > at.width * at.height * 0.8;
        let card = el.parentElement;
        while (card.parentElement && covers(card.parentElement.getBoundingClientRect()) && card.parentElement.getBoundingClientRect().width < at.width * 1.2) card = card.parentElement;
        for (const still of card.querySelectorAll('img, picture, canvas')) {
          if (covers(still.getBoundingClientRect())) { still.style.visibility = 'hidden'; }
        }
      }));
      await page.waitForTimeout(300);
      for (const [i, v] of videos.entries()) await page.screenshot({ path: join(out + '.videos', `${i}-key.png`), type: 'png', fullPage: true, clip: { x: v.x, y: v.y, width: v.w, height: v.h } });
    }
    const [x, y, w, h] = info.headline?.box || [];
    const sharp = info.headline && [x / SCREEN.w, (x + w) / SCREEN.w, (SCREEN.chrome + y + h / 2) / SCREEN.h].map((v) => +v.toFixed(4));
    writeFileSync(out + '.json', JSON.stringify({ url, domain: new URL(url).hostname.replace(/^www\./, ''), dark, sharp, ...(full && { screens: +(pageH / viewH).toFixed(2), parts, videos }) }, null, 1));
    console.log(`${out}  ${SCREEN.w * 2} × ${pageH * 2}  ${dark ? 'dark' : 'light'}${full ? `  ${(pageH / viewH).toFixed(1)} screens` : ''}`);
    // a place on the page as a film shot wants it: screens scrolled, then the point on the screen
    if (videos.length) console.log(`  ${videos.length} videos saved in ${out}.videos: they play in a film wherever a shot shows them.`);
    for (const p of parts) console.log(`  ${p.kind.padEnd(6)} at ${(p.y / viewH).toFixed(2)} screens down, ${((p.x + p.w / 2) / SCREEN.w).toFixed(2)} across  ${p.w} × ${p.h}  ${p.text}`);
    console.log(info.headline ? `headline: "${info.headline.text}" at ${info.headline.box.join(',')}` : 'No headline found: pass --focus to photo.');
    for (const c of info.covering) console.log(`Covers part of the page: ${c.selector} at ${c.box.join(',')} "${c.text}". If it is a banner or a pop-up, capture again with --hide "${c.selector}".`);
    if (info.brokenImages) console.log(`${info.brokenImages} pictures did not load.`);
    if (info.widerThanScreen) console.log('The page is wider than the screen: its right side is cut off.');
  } finally { await browser.close(); }
}

// yaw: camera left (−) or right of the screen; pitch: above or below it, 'level' keeps the lid's sides parallel;
// distH: distance in screen heights; fov: vertical; tilt: how far the lid leans back; N: aperture.
const SHOTS = {
  'straight-on': { yaw: -16, pitch: 'level', distH: 1.6, fov: 36, tilt: 6, N: 2.8, aim: [0.455, 0.40] },
  'low-close-up': { yaw: -34, pitch: -17, distH: 1.3, fov: 40, tilt: 14, N: 2.8, aim: [0.5, 0.333] },
};

async function photo() {
  const name = flag('shot', 'straight-on'), shot = SHOTS[name], [W, H] = pair(flag('size', '3000x2000'), 'x');
  const focus = flag('focus'), aim = flag('aim'), dist = flag('distance'), N = flag('f'), [cap, out] = rest;
  if (!cap || !out || !shot) usage();
  if (!existsSync(cap)) throw new Error(`${cap}: no such capture.`);
  const side = existsSync(cap + '.json') ? JSON.parse(readFileSync(cap + '.json', 'utf8')) : {};
  const sharp = side.sharp || [0.3, 0.7, 0.33];
  const cfg = {
    W, H, ...shot, sharp,
    focus: focus ? pair(focus) : [(sharp[0] + sharp[1]) / 2, sharp[2]],
    ...(aim && { aim: pair(aim) }), ...(dist && { distH: +dist }), ...(N && { N: +N }),
  };
  const { browser, page } = await openScene({ captures: { '/capture.png': cap }, screen: { domain: side.domain || '', dark: !!side.dark } });
  try {
    const { url, stats } = await page.evaluate((c) => window.renderShot(c), cfg);
    mkdirSync(dirname(resolve(out)), { recursive: true });
    writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));

    const xs = stats.screen.map((p) => p[0]), left = Math.max(0, Math.min(xs[0], xs[3])), right = Math.min(W, Math.max(xs[1], xs[2]));
    const fill = (right - left) / W, soft = Math.max(stats.blurPx.sharpLeft, stats.blurPx.sharpRight);
    console.log(`${out}  ${W} × ${H}  ${name}  f/${cfg.N}  ${stats.focalMm.toFixed(0)} mm  ${stats.seconds.toFixed(1)} s`);
    console.log(`screen fills ${(fill * 100).toFixed(0)}% of the width; room blur ${(stats.blurPx.room / H * 100).toFixed(1)}% of the height; headline ends blurred by ${soft.toFixed(0)} px`);
    if (stats.captureFit.drawH < stats.captureFit.availH - 1) console.log('The capture is shorter than the screen: an empty band shows under it.');
    if (fill < 0.9) console.log('The screen fills under 90% of the width: lower --distance or move --aim.');
    if (Math.min(...stats.lidBottom.map((p) => p[1])) < H) console.log('The hinge and base show at the bottom, and the base is plain: move --aim up or lower --distance.');
    if (soft > 0.008 * W) console.log(`The ends of the headline are soft: raise --f (now ${cfg.N}) or move --focus.`);
  } finally { await browser.close(); }
}

const run = { setup, capture, photo }[cmd];
if (!run) usage();
try { await run(); } catch (e) { console.error(String(e.message || e)); process.exit(1); }
