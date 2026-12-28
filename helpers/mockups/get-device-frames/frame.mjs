// Puts a web page or a picture inside a drawn device: a phone, a tablet, a laptop or a browser window, as a PNG.
//   npm i -D playwright && npx playwright install chromium   (once; or set CHROME=chrome to use your installed Chrome)
//
//   node frame.mjs <url or image> <out.png> [--device phone|tablet|laptop|browser] [--landscape] [--dark]
//                  [--case silver|black] [--width 1600] [--bg "#f4f3ef"] [--hide "selector|selector"]
//                  [--domain example.com] [--viewport 1440x900] [--plain]
//
// --landscape turns a phone or tablet on its side. --width is the PNG's width in pixels. --bg fills behind the device
// (the default is transparent). --domain and --viewport are for the browser window. --plain leaves out the drawn
// status bar on a phone. CHROME_PATH=/path/to/chrome uses that browser binary.
import { chromium } from 'playwright';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, extname, resolve } from 'node:path';

const rest = process.argv.slice(2);
const flag = (name, fallback) => { const i = rest.indexOf('--' + name); return i < 0 ? fallback : rest.splice(i, 2)[1]; };
const has = (name) => { const i = rest.indexOf('--' + name); if (i >= 0) rest.splice(i, 1); return i >= 0; };
const usage = () => { console.error(readFileSync(new URL(import.meta.url), 'utf8').split('\n').filter((l) => /^\/\/ {3,}(node|\[)/.test(l)).map((l) => l.slice(3)).join('\n')); process.exit(2); };
const n = (v) => +v.toFixed(2);
const FONT = "-apple-system, 'SF Pro Text', 'Helvetica Neue', Inter, 'Segoe UI', sans-serif";

// Everything below is in points, the unit a page is laid out in. Hardware sizes follow the measured tables of
// device-frames by Julien Thibeaut (millimetres, scaled by screen points per millimetre of display); the laptop and the
// browser window are visual approximations. No maker's marks anywhere.
const mirror = (half) => [...half, ...half.slice(0, -1).reverse().map(([x, y]) => [y, x])];
const scale = (pts, k) => pts.map(([x, y]) => [x * k, y * k]);
const PHONE_K = 402 / 66.57, TABLET_K = 834 / 160.13;
const DEVICES = {
  phone: {
    screen: [402, 874], px: 3, mobile: true, bars: 59,
    case: scale([[71.85, 150.01]], PHONE_K)[0], rim: 1.25 * PHONE_K,
    corner: scale(mirror([[19.43, 0], [13.9, 0.04], [8.46, 0.92], [3.8, 3.8]]), PHONE_K),
    island: { cx: 35.925 * PHONE_K, cy: 7.99 * PHONE_K, w: 15.66 * PHONE_K, h: 6.07 * PHONE_K },
    // [side, centre along it, length], millimetres from the top
    buttons: [['left', 34.28, 6.9], ['left', 48.43, 11.2], ['left', 62.63, 11.2], ['right', 55.53, 17.7]].map(([s, c, l]) => [s, c * PHONE_K, l * PHONE_K]),
    stick: 0.45 * PHONE_K,
  },
  tablet: {
    screen: [834, 1210], px: 2, touch: true,
    case: scale([[177.51, 249.7]], TABLET_K)[0], rim: 1.1 * TABLET_K,
    corner: scale(mirror([[15.9, 0], [14.28, 0.02], [13.27, 0.1], [11.77, 0.3], [10.48, 0.6], [9.16, 1], [7.68, 1.6], [6.38, 2.4], [5.01, 3.4], [4.1, 4.1]]), TABLET_K),
    screenCorner: scale(mirror([[5.6, 0], [5.04, 0.02], [4.5, 0.1], [3.64, 0.3], [2.87, 0.6], [2.11, 1], [1.49, 1.49]]), TABLET_K),
    buttons: [['right', 19.33, 10.06], ['right', 31.39, 10.06], ['top', 177.51 - 20.01, 12.06]].map(([s, c, l]) => [s, c * TABLET_K, l * TABLET_K]),
    stick: 0.4 * TABLET_K,
  },
  // a full-screen page on a laptop with a camera notch sits under a black band as tall as the notch
  laptop: { screen: [1512, 982], px: 2, bars: 32, band: '#000' },
  browser: { screen: [1440, 900], px: 2 },
};

// ---- outlines ----
// A corner is a list of [x, y] points measured from the corner's extreme, from the top edge round to the side.
// The path runs through them as one smooth curve (Catmull-Rom), the four corners joined by straight edges.
function outline(x, y, w, h, prof) {
  const T = prof[0][0];
  const maps = [(a, b) => [x + w - a, y + b], (a, b) => [x + w - b, y + h - a], (a, b) => [x + a, y + h - b], (a, b) => [x + b, y + a]];
  const pts = [[T * 1.3, 0], ...prof, [0, T * 1.3]];
  let d = '';
  maps.forEach((m, c) => {
    const P = pts.map(([a, b]) => m(a, b));
    d += `${c ? 'L' : 'M'}${n(P[1][0])} ${n(P[1][1])}`;
    for (let i = 1; i < P.length - 2; i++) {
      const [p0, p1, p2, p3] = [P[i - 1], P[i], P[i + 1], P[i + 2]];
      d += `C${n(p1[0] + (p2[0] - p0[0]) / 6)} ${n(p1[1] + (p2[1] - p0[1]) / 6)} ${n(p2[0] - (p3[0] - p1[0]) / 6)} ${n(p2[1] - (p3[1] - p1[1]) / 6)} ${n(p2[0])} ${n(p2[1])}`;
    }
  });
  return d + 'Z';
}
// The same corner moved inward by e: shrunk as a circle of the same diagonal would be.
const inset = (prof, e) => { const mid = prof[(prof.length - 1) / 2][0], r = mid / (1 - Math.SQRT1_2), k = Math.max(0.05, (r - e) / r); return prof.map(([a, b]) => [a * k, b * k]); };
const rounded = (x, y, w, h, top, bottom = top) => `M${x + top} ${y}H${x + w - top}A${top} ${top} 0 0 1 ${x + w} ${y + top}V${y + h - bottom}A${bottom} ${bottom} 0 0 1 ${x + w - bottom} ${y + h}H${x + bottom}A${bottom} ${bottom} 0 0 1 ${x} ${y + h - bottom}V${y + top}A${top} ${top} 0 0 1 ${x + top} ${y}Z`;

const METAL = { silver: ['#ecedef', '#c3c5c9', '#a9abb0'], black: ['#4a4b4f', '#2b2c2f', '#1b1b1d'] };

// Returns the device as SVG pieces: `under` (case, buttons, glass), `clip` (the screen's outline), `over` (what sits on
// the screen), the screen rectangle and the whole size.
function hardware(kind, tone) {
  const dev = DEVICES[kind], [sw, sh] = dev.screen, [m0, m1, m2] = METAL[tone];
  const metal = `<linearGradient id="metal" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${m0}"/><stop offset="0.55" stop-color="${m1}"/><stop offset="1" stop-color="${m2}"/></linearGradient>`;
  if (kind === 'phone' || kind === 'tablet') {
    const [cw, ch] = dev.case, p = dev.stick, ex = (cw - sw) / 2, ey = (ch - sh) / 2;
    const btn = dev.buttons.map(([side, c, l]) => side === 'top'
      ? `<rect x="${n(p + c - l / 2)}" y="0" width="${n(l)}" height="${n(p * 2)}" rx="${n(p)}" fill="${m2}"/>`
      : `<rect x="${n(side === 'left' ? 0 : cw)}" y="${n(p + c - l / 2)}" width="${n(p * 2)}" height="${n(l)}" rx="${n(p)}" fill="${m2}"/>`).join('');
    const screenProf = dev.screenCorner || inset(dev.corner, ex);
    const under = `${btn}<path d="${outline(p, p, cw, ch, dev.corner)}" fill="url(#metal)"/><path d="${outline(p + dev.rim, p + dev.rim, cw - 2 * dev.rim, ch - 2 * dev.rim, inset(dev.corner, dev.rim))}" fill="#050506"/>`;
    const i = dev.island;
    const over = i ? `<rect x="${n(p + i.cx - i.w / 2)}" y="${n(p + i.cy - i.h / 2)}" width="${n(i.w)}" height="${n(i.h)}" rx="${n(i.h / 2)}" fill="#000"/>`
      : `<circle cx="${n(p + cw - ex / 2)}" cy="${n(p + ch / 2)}" r="3.2" fill="#15171c"/>`;
    return { defs: metal, under, over, clip: outline(p + ex, p + ey, sw, sh, screenProf), screen: [p + ex, p + ey, sw, sh], size: [cw + 2 * p, ch + 2 * p] };
  }
  if (kind === 'laptop') {
    // lid: 16 / 16 / 22 black bezel inside a 4-point metal edge; base: 50 points wider each side, 38 tall
    const edge = 4, side = 16, top = 16, bottom = 22, over50 = 50, baseH = 38, lw = sw + 2 * (side + edge), lh = sh + top + bottom + 2 * edge, x0 = over50;
    const sx = x0 + edge + side, sy = edge + top, bw = lw + 2 * over50, cx = bw / 2;
    const under = `<path d="${rounded(x0, 0, lw, lh, 24, 6)}" fill="url(#metal)"/><path d="${rounded(x0 + edge, edge, lw - 2 * edge, lh - 2 * edge, 20, 3)}" fill="#050506"/>`
      + `<path d="${rounded(0, lh, bw, baseH, 3, 18)}" fill="url(#metal)"/><rect x="0" y="${lh}" width="${bw}" height="2.5" fill="${m0}"/>`
      + `<path d="${rounded(cx - 115, lh, 230, 11, 0, 9)}" fill="${m2}"/><rect x="0" y="${lh + baseH - 7}" width="${bw}" height="7" fill="rgba(0,0,0,0.12)" clip-path="url(#base)"/>`;
    const defs = metal + `<clipPath id="base"><path d="${rounded(0, lh, bw, baseH, 3, 18)}"/></clipPath>`;
    const over = `<path d="${rounded(cx - 98, sy - 2, 196, 34, 0, 10)}" fill="#050506"/><circle cx="${cx}" cy="${sy + 15}" r="3.5" fill="#12151c"/>`;
    return { defs, under, over, clip: rounded(sx, sy, sw, sh, 12, 0), screen: [sx, sy, sw, sh], size: [bw, lh + baseH] };
  }
  return null;
}

async function main() {
  const kind = flag('device', 'phone'), land = has('landscape'), dark = has('dark'), plain = has('plain'), tone = flag('case', 'silver');
  const width = flag('width'), bg = flag('bg'), hide = flag('hide', '').split('|').filter(Boolean), view = flag('viewport');
  let domain = flag('domain', '');
  const [src, out] = rest;
  const dev = DEVICES[kind];
  if (!src || !out || !dev || !METAL[tone] || (land && !dev.case)) usage();
  const isUrl = /^https?:\/\//.test(src);
  if (!isUrl && !existsSync(src)) throw new Error(`${src}: no such picture.`);
  if (kind === 'browser' && view) { const p = view.split('x').map(Number); if (p.length !== 2 || !p.every((v) => v > 100)) usage(); dev.screen = p; }

  const hw = hardware(kind, tone);
  const toolbar = 44;
  // the window: a toolbar above the page, drawn here
  const box = hw ? hw.size : [dev.screen[0], dev.screen[1] + toolbar];
  const scr = hw ? hw.screen : [0, toolbar, ...dev.screen];
  // a turned device: the point (x, y) of the upright drawing lands at (y, width − x)
  const [bw, bh] = land ? [box[1], box[0]] : box;
  const [sx, sy, sw, sh] = land ? [scr[1], box[0] - scr[0] - scr[2], scr[3], scr[2]] : scr;
  // a live page keeps clear of the camera: under the status bar on a phone (beside the camera when on its side)
  const bars = isUrl && dev.bars && !plain ? dev.bars : 0;
  const [px, py, pw, ph] = land ? [sx + bars, sy, sw - 2 * bars, sh] : [sx, sy + bars, sw, sh - bars];

  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : process.env.CHROME ? { channel: process.env.CHROME } : {});
  try {
    let shot;
    if (isUrl) {
      const page = await browser.newPage({
        viewport: { width: Math.round(pw), height: Math.round(ph) }, deviceScaleFactor: dev.px, colorScheme: dark ? 'dark' : 'light', isMobile: !!dev.mobile, hasTouch: !!(dev.mobile || dev.touch),
        userAgent: dev.mobile ? 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'
          : 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
      });
      await page.goto(src, { waitUntil: 'load', timeout: 60000 });
      await page.waitForTimeout(3000);
      await page.evaluate(() => document.fonts.ready);
      for (const sel of hide) console.log(`hid ${await page.evaluate((s) => { const all = document.querySelectorAll(s); all.forEach((e) => e.style.setProperty('display', 'none', 'important')); return all.length; }, sel)} × ${sel}`);
      const found = await page.evaluate(() => {
        const seen = (el) => { const b = el.getBoundingClientRect(), cs = getComputedStyle(el); return b.width > 0 && b.bottom > 0 && b.top < innerHeight && cs.visibility !== 'hidden' && +cs.opacity > 0.1; };
        const over = [...document.querySelectorAll('body *')].filter((el) => { const cs = getComputedStyle(el), b = el.getBoundingClientRect(); return (cs.position === 'fixed' || el.matches('dialog[open],[role=dialog],[aria-modal=true]')) && seen(el) && b.width * b.height > 0.08 * innerWidth * innerHeight && (el.innerText || '').trim(); });
        return {
          covering: over.map((el) => ({ selector: el.id ? '#' + el.id : el.tagName.toLowerCase() + (el.classList[0] ? '.' + el.classList[0] : ''), text: (el.innerText || '').replace(/\s+/g, ' ').slice(0, 60) })),
          broken: [...document.images].filter((i) => seen(i) && (!i.complete || !i.naturalWidth)).length, wide: document.documentElement.scrollWidth > innerWidth + 1,
        };
      });
      shot = await page.screenshot({ type: 'png' });
      await page.close();
      const kept = out.replace(/\.png$/i, '') + '-capture.png';
      mkdirSync(dirname(resolve(kept)), { recursive: true }); writeFileSync(kept, shot);
      console.log(`${kept}  the page at ${Math.round(pw)} × ${Math.round(ph)} points, ${dark ? 'dark' : 'light'}`);
      for (const c of found.covering) console.log(`Covers part of the page: ${c.selector} "${c.text}". If it is a banner or a pop-up, run again with --hide "${c.selector}".`);
      if (found.broken) console.log(`${found.broken} pictures did not load.`);
      if (found.wide) console.log('The page is wider than the screen: its right side is cut off.');
      domain ||= new URL(src).hostname.replace(/^www\./, '');
    } else shot = readFileSync(src);
    const mime = (!isUrl && { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp' }[extname(src).toLowerCase()]) || 'image/png';

    const pad = bg ? Math.round(bw * 0.08) : 0, k = width ? +width / (bw + 2 * pad) : dev.px;
    if (!(k > 0)) usage();
    const turn = land ? ` transform="translate(0 ${n(box[0])}) rotate(-90)"` : '';
    const t = new Date(), clock = `${t.getHours() % 12 || 12}:${String(t.getMinutes()).padStart(2, '0')}`;
    // drawn on a phone that shows a live page: the time, signal, wifi and battery, and the bar at the bottom
    const status = !bars || !dev.mobile ? '' : land ? `<rect id="home" x="${n(sx + sw / 2 - 100)}" y="${n(sy + sh - 11)}" width="200" height="5" rx="2.5"/>`
      : `<g id="ink"><text x="${n(sx + 64)}" y="${n(sy + 39)}" text-anchor="middle" font-family="${FONT}" font-weight="600" font-size="17">${clock}</text>`
        + [0, 1, 2, 3].map((i) => `<rect x="${n(sx + sw - 104 + i * 5.2)}" y="${n(sy + 38 - 4 - i * 2.6)}" width="3.4" height="${n(4 + i * 2.6)}" rx="1"/>`).join('')
        + `<path d="M${n(sx + sw - 78)} ${n(sy + 30.5)}a12.5 12.5 0 0 1 17 0l-2.3 2.4a9 9 0 0 0-12.4 0zM${n(sx + sw - 74.4)} ${n(sy + 34.3)}a7.4 7.4 0 0 1 9.8 0l-2.4 2.4a4 4 0 0 0-5 0zM${n(sx + sw - 71)} ${n(sy + 37.9)}a2.4 2.4 0 0 1 3 0l-1.5 1.6z"/>`
        + `<rect x="${n(sx + sw - 54)}" y="${n(sy + 27)}" width="25" height="12" rx="3.8" fill="none" stroke="currentColor" stroke-opacity="0.45"/><rect x="${n(sx + sw - 52)}" y="${n(sy + 29)}" width="21" height="8" rx="2.2"/><rect x="${n(sx + sw - 27.5)}" y="${n(sy + 31)}" width="1.6" height="4" rx="0.8" opacity="0.5"/></g>`
        + `<rect id="home" x="${n(sx + sw / 2 - 70)}" y="${n(sy + sh - 13)}" width="140" height="5" rx="2.5"/>`;
    const chrome = hw ? '' : (() => {
      const bar = dark ? '#2a2a2c' : '#ececec', tool = dark ? '#c9c9cc' : '#4a4a4a', cy = toolbar / 2, fw = Math.min(520, bw * 0.42);
      return `<rect width="${bw}" height="${toolbar}" fill="${bar}"/><rect y="${toolbar - 0.5}" width="${bw}" height="0.5" fill="${dark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'}"/>`
        + [['#ff5f57', 20], ['#febc2e', 40], ['#28c840', 60]].map(([c, x]) => `<circle cx="${x}" cy="${cy}" r="6" fill="${c}"/>`).join('')
        + `<rect x="${n(bw / 2 - fw / 2)}" y="${cy - 14}" width="${n(fw)}" height="28" rx="8" fill="${dark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)'}"/>`
        + `<text x="${bw / 2}" y="${cy + 4.8}" text-anchor="middle" font-family="${FONT}" font-weight="500" font-size="13.5" fill="${dark ? '#f2f2f2' : '#1d1d1f'}">${domain.replace(/[<&]/g, '')}</text>`
        + `<g fill="none" stroke="${tool}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M${96} ${cy - 6}l-6 6 6 6"/><path d="M${118} ${cy - 6}l6 6-6 6" opacity="0.35"/><path d="M${bw - 34} ${cy}h12M${bw - 28} ${cy - 6}v12"/></g>`;
    })();
    const frameClip = hw ? `<path d="${hw.clip}"${turn}/>` : `<path d="${rounded(0, 0, bw, bh, 12)}"/>`;
    const html = `<!doctype html><meta charset="utf-8"><style>html,body{margin:0;background:${bg || 'transparent'}}svg{display:block}</style>
<svg xmlns="http://www.w3.org/2000/svg" width="${n(bw + 2 * pad)}" height="${n(bh + 2 * pad)}" viewBox="${-pad} ${-pad} ${n(bw + 2 * pad)} ${n(bh + 2 * pad)}">
<defs>${hw ? hw.defs : ''}<clipPath id="scr">${frameClip}</clipPath><clipPath id="page"><rect x="${n(px)}" y="${n(py)}" width="${n(pw)}" height="${n(ph)}"/></clipPath></defs>
${hw ? `<g${turn}>${hw.under}</g>` : ''}
<g clip-path="url(#scr)"><rect id="fill" x="${n(sx)}" y="${n(hw ? sy : 0)}" width="${n(sw)}" height="${n(hw ? sh : bh)}" fill="#fff"/>
<g clip-path="url(#page)"><image id="shot" x="${n(px)}" y="${n(py)}" width="${n(pw)}" height="${n(ph)}" preserveAspectRatio="xMidYMin slice"/></g>${status}${chrome}</g>
${hw ? `<g${turn}>${hw.over}</g>` : `<path d="${rounded(0.5, 0.5, bw - 1, bh - 1, 11.5)}" fill="none" stroke="${dark ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.18)'}"/>`}
</svg>`;

    const page = await browser.newPage({ viewport: { width: Math.ceil(bw + 2 * pad), height: Math.ceil(bh + 2 * pad) }, deviceScaleFactor: k });
    await page.setContent(html);
    const fit = await page.evaluate(async ({ data, pw, ph, band }) => {
      const img = new Image(); img.src = data; await img.decode();
      document.getElementById('shot').setAttribute('href', data);
      // the colours at the picture's top and bottom fill the screen around it and set dark or light marks on it
      const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight; const g = c.getContext('2d'); g.drawImage(img, 0, 0);
      const shown = Math.min(img.naturalHeight, Math.round(img.naturalWidth * ph / pw));
      const at = (y) => [...g.getImageData(4, y, 1, 1).data], light = ([r, gg, b]) => 0.2126 * r + 0.7152 * gg + 0.0722 * b > 140;
      const top = at(1), bottom = at(shown - 3);
      document.getElementById('fill').setAttribute('fill', band || `rgb(${top.slice(0, 3)})`);
      document.getElementById('ink')?.setAttribute('fill', light(top) ? '#000' : '#fff'); document.getElementById('ink')?.setAttribute('color', light(top) ? '#000' : '#fff');
      document.getElementById('home')?.setAttribute('fill', light(bottom) ? 'rgba(0,0,0,0.85)' : 'rgba(255,255,255,0.9)');
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const need = pw / ph, got = img.naturalWidth / img.naturalHeight;
      return { w: img.naturalWidth, h: img.naturalHeight, cut: got > need * 1.01 ? ['sides', 1 - need / got] : got < need / 1.01 ? ['bottom', 1 - got / need] : null };
    }, { data: `data:${mime};base64,${shot.toString('base64')}`, pw, ph, band: bars ? dev.band : null });
    mkdirSync(dirname(resolve(out)), { recursive: true });
    const png = await page.screenshot({ path: out, type: 'png', omitBackground: !bg });
    // what the file holds: its size, and whether the pixels outside the device are transparent
    const read = await page.evaluate(async (data) => {
      const img = new Image(); img.src = data; await img.decode();
      const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight; const g = c.getContext('2d'); g.drawImage(img, 0, 0);
      const a = (x, y) => g.getImageData(x, y, 1, 1).data[3];
      return { w: c.width, h: c.height, corners: [a(1, 1), a(c.width - 2, 1), a(1, c.height - 2), a(c.width - 2, c.height - 2)] };
    }, `data:image/png;base64,${png.toString('base64')}`);
    console.log(`${out}  ${read.w} × ${read.h}  ${kind}${land ? ', on its side' : ''}  screen at ${[sx + pad, sy + pad].map((v) => Math.round(v * k)).join(',')} size ${Math.round(sw * k)} × ${Math.round(sh * k)}`);
    console.log(fit.cut ? `The picture (${fit.w} × ${fit.h}) is not the screen's shape: ${(fit.cut[1] * 100).toFixed(0)}% of it is cut off at the ${fit.cut[0]}.` : `The picture (${fit.w} × ${fit.h}) is shown whole.`);
    if (!bg) console.log(read.corners.every((v) => v === 0) ? 'The four corners outside the device are transparent.' : 'The corners outside the device are not transparent: look at the file.');
    if (bars && dev.mobile) console.log('The status bar and the bar at the bottom are drawn, not a real phone’s.');
  } finally { await browser.close(); }
}
try { await main(); } catch (e) { console.error(String(e.message || e)); process.exit(1); }
