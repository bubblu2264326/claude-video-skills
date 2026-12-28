// Draws the laptop's screen: a plain menu bar and a browser toolbar (both drawn here, not a real system's), then the capture.
// Draws on the canvas c, again for each change. opts: clock, domain, dark, scroll (points down a tall capture),
// overlays ([{ img, x, y, w, h }] in page points).
// Returns how tall the page was drawn and how tall the space for it is.
// Everything in points on a 1512 x 982 canvas drawn at 2x (3024 x 1964, the panel's pixel count).
const FONT = '-apple-system, "SF Pro Text", "Helvetica Neue", Inter, "Segoe UI", sans-serif';
export const SCREEN_PT = { w: 1512, h: 982, menu: 37, toolbar: 52 };

export function drawScreen(pageImg, c, opts = {}) {
  const S = 2, { w, h, menu, toolbar } = SCREEN_PT;
  if (c.width !== w * S || c.height !== h * S) { c.width = w * S; c.height = h * S; }
  const g = c.getContext('2d'); g.setTransform(S, 0, 0, S, 0, 0); g.globalAlpha = 1; g.lineCap = 'round';
  const desktop = '#2c2f34', ink = '#f2f2f2';

  // desktop colour, visible only through the background-less menu bar
  g.fillStyle = desktop; g.fillRect(0, 0, w, h);

  // --- menu bar (37 pt) ---
  const my = menu / 2 + 0.5;
  g.fillStyle = ink; g.textBaseline = 'middle';
  let x = 22;
  const menus = ['Safari', 'File', 'Edit', 'View', 'History', 'Bookmarks', 'Window', 'Help'];
  menus.forEach((m, i) => { g.font = `${i === 0 ? 700 : 500} 13.5px ${FONT}`; g.fillText(m, x, my); x += g.measureText(m).width + 19; });
  // right side: battery, wifi, search, control centre, date & time
  g.font = `500 13.5px ${FONT}`;
  const clock = opts.clock;
  let rx = w - 18 - g.measureText(clock).width; g.fillText(clock, rx, my);
  g.strokeStyle = ink; g.lineWidth = 1.4; g.lineCap = 'round';
  // control centre (two toggles)
  rx -= 34;
  for (const [yy, kx] of [[my - 4, 4], [my + 4, 12]]) { g.beginPath(); g.roundRect(rx, yy - 3, 16, 6, 3); g.stroke(); g.beginPath(); g.arc(rx + kx, yy, 1.7, 0, 7); g.fill(); }
  // search
  rx -= 30; g.beginPath(); g.arc(rx + 6, my - 1, 5, 0, 7); g.stroke(); g.beginPath(); g.moveTo(rx + 10, my + 3); g.lineTo(rx + 14, my + 7); g.stroke();
  // wifi
  rx -= 32; for (const r of [11, 7, 3]) { g.beginPath(); g.arc(rx + 9, my + 6, r, -Math.PI * 0.75, -Math.PI * 0.25); g.stroke(); }
  // battery
  rx -= 40; g.globalAlpha = 0.55; g.beginPath(); g.roundRect(rx, my - 6, 25, 12, 3.5); g.stroke(); g.globalAlpha = 1;
  g.beginPath(); g.roundRect(rx + 2, my - 4, 17, 8, 1.8); g.fill(); g.fillRect(rx + 26.5, my - 2, 1.6, 4);

  // --- browser toolbar (52 pt), drawn, light or dark ---
  const ty = menu;
  const bar = opts.dark ? '#2a2a2c' : '#ececec'; g.fillStyle = bar; g.fillRect(0, ty, w, toolbar);
  g.fillStyle = opts.dark ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.10)'; g.fillRect(0, ty + toolbar - 0.5, w, 0.5);
  const cy = ty + toolbar / 2;
  [['#ff5f57', 20], ['#febc2e', 40], ['#28c840', 60]].forEach(([col, cx]) => { g.fillStyle = col; g.beginPath(); g.arc(cx + 6, cy, 6, 0, 7); g.fill(); });
  const tool = opts.dark ? '#c9c9cc' : '#4a4a4a'; g.strokeStyle = tool; g.fillStyle = tool; g.lineWidth = 1.5; g.lineJoin = 'round';
  // sidebar button
  g.beginPath(); g.roundRect(98, cy - 7, 20, 14, 3.5); g.stroke(); g.beginPath(); g.moveTo(105, cy - 7); g.lineTo(105, cy + 7); g.stroke();
  // back / forward
  g.beginPath(); g.moveTo(150, cy - 6); g.lineTo(144, cy); g.lineTo(150, cy + 6); g.stroke();
  g.globalAlpha = 0.35; g.beginPath(); g.moveTo(174, cy - 6); g.lineTo(180, cy); g.lineTo(174, cy + 6); g.stroke(); g.globalAlpha = 1;
  // address field without a background: shield, page menu, lock + domain, reload
  const domain = opts.domain;
  g.font = `500 14px ${FONT}`;
  const dw = g.measureText(domain).width, dx = w / 2 - dw / 2 + 8;
  // lock
  g.lineWidth = 1.3; g.beginPath(); g.roundRect(dx - 17, cy - 1.5, 9, 7, 1.5); g.fill(); g.beginPath(); g.arc(dx - 12.5, cy - 2, 2.8, Math.PI, 0); g.stroke();
  g.fillStyle = opts.dark ? '#f2f2f2' : '#1d1d1f'; g.fillText(domain, dx, cy + 0.5);
  g.fillStyle = tool; g.lineWidth = 1.5;
  // privacy-report shield (far left of field)
  const fx = w / 2 - 250;
  g.beginPath(); g.moveTo(fx, cy - 7); g.lineTo(fx + 6, cy - 5); g.lineTo(fx + 6, cy + 1); g.quadraticCurveTo(fx + 5, cy + 6, fx, cy + 8); g.quadraticCurveTo(fx - 5, cy + 6, fx - 6, cy + 1); g.lineTo(fx - 6, cy - 5); g.closePath(); g.stroke();
  // page menu (rectangle with lines)
  g.beginPath(); g.roundRect(fx + 22, cy - 7, 13, 14, 2.5); g.stroke(); g.lineWidth = 1.2;
  for (const yy of [cy - 3, cy, cy + 3]) { g.beginPath(); g.moveTo(fx + 25.5, yy); g.lineTo(fx + 31.5, yy); g.stroke(); }
  g.lineWidth = 1.5;
  // reload
  const rxx = w / 2 + 250; g.beginPath(); g.arc(rxx, cy, 6, -Math.PI * 0.35, Math.PI * 1.45); g.stroke();
  g.beginPath(); g.moveTo(rxx + 1.5, cy - 9.5); g.lineTo(rxx + 5, cy - 5.6); g.lineTo(rxx - 0.5, cy - 4.2); g.closePath(); g.fill();
  // right: share, new tab, tab overview
  let bx = w - 118;
  g.beginPath(); g.roundRect(bx - 6, cy - 3, 12, 11, 2.5); g.stroke(); g.fillStyle = bar; g.fillRect(bx - 3, cy - 5, 6, 4); g.fillStyle = tool;
  g.beginPath(); g.moveTo(bx, cy + 2); g.lineTo(bx, cy - 9); g.moveTo(bx - 3.5, cy - 6); g.lineTo(bx, cy - 9.5); g.lineTo(bx + 3.5, cy - 6); g.stroke();
  bx += 38; g.beginPath(); g.moveTo(bx - 6, cy); g.lineTo(bx + 6, cy); g.moveTo(bx, cy - 6); g.lineTo(bx, cy + 6); g.stroke();
  bx += 38; g.beginPath(); g.roundRect(bx - 7, cy - 3, 11, 10, 2.5); g.stroke(); g.beginPath(); g.moveTo(bx - 3, cy - 6.5); g.lineTo(bx + 5, cy - 6.5); g.quadraticCurveTo(bx + 7.5, cy - 6.5, bx + 7.5, cy - 4); g.lineTo(bx + 7.5, cy + 3.5); g.stroke();

  // --- the capture: drawn at the width it was shot at, never stretched; a tall one from opts.scroll points down ---
  const py = menu + toolbar, availH = h - py, top = (opts.scroll || 0) * S;
  const srcH = Math.max(0, Math.min(availH * S, pageImg.naturalHeight - top)), drawH = srcH / S;
  if (srcH) g.drawImage(pageImg, 0, top, pageImg.naturalWidth, srcH, 0, py, pageImg.naturalWidth / S, drawH);
  // pictures laid over the page where it has them, in page points: a playing video's current frame
  for (const o of opts.overlays || []) {
    const oy = py + o.y - (opts.scroll || 0);
    g.save(); g.beginPath(); g.rect(0, py, w, availH); g.clip();
    g.drawImage(o.img, o.x, oy, o.w, o.h); g.restore();
  }
  return { drawH, availH };
}
