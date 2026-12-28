// Opens the 3D scene (scene.js) in a headless browser for shoot.mjs and for make-video-mockup's film.mjs.
// Every file is served from disk: this folder, the downloaded assets, and the captures the caller names.
import { chromium } from 'playwright';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
export const ASSETS = process.env.MOCKUP_ASSETS || join(HERE, 'assets');
export const ASSET_FILES = ['three.module.js', 'RGBELoader.js', 'room.hdr'];
export const launch = (args = []) => chromium.launch({ args, ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : process.env.CHROME ? { channel: process.env.CHROME } : {}) });

const TYPES = { '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.hdr': 'application/octet-stream' };
const PAGE = '<!doctype html><meta charset="utf-8"><style>html,body{margin:0;background:#000}</style><script type="importmap">{"imports":{"three":"/assets/three.module.js"}}</script><script type="module" src="/scene.js"></script>';

// captures: { '/capture.png': file, ... } or a function from path to file: the pictures the scene may load. screen: the drawn bars' domain and dark.
// Software WebGL unless gpu is set, so a picture is the same on every machine. Returns { browser, page }.
export async function openScene({ captures, screen = {}, gpu = false }) {
  for (const f of ASSET_FILES) if (!existsSync(join(ASSETS, f))) throw new Error(`${join(ASSETS, f)} is missing: run "node ${join(HERE, 'shoot.mjs')} setup" first.`);
  const browser = await launch(gpu ? ['--ignore-gpu-blocklist', '--enable-gpu'] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']);
  try {
    const page = await browser.newPage();
    const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
    await page.route('**/*', (route) => {
      const path = new URL(route.request().url()).pathname;
      if (path === '/') return route.fulfill({ contentType: 'text/html', body: PAGE });
      const file = (typeof captures === 'function' ? captures(path) : captures[path]) || (/^\/assets\/[\w.]+$/.test(path) ? join(ASSETS, path.slice(8)) : /^\/(scene|screen)\.js$/.test(path) ? join(HERE, path) : null);
      if (!file || !existsSync(file)) return route.fulfill({ status: 404, body: '' });
      route.fulfill({ contentType: TYPES[extname(file)], body: readFileSync(file) });
    });
    const clock = new Date().toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).replace(/,/g, '').replace(/ (\d+:)/, '  $1');
    await page.addInitScript((o) => { window.screenOptions = o; }, { ...screen, clock });
    await page.goto('http://mockup.local/');
    await page.waitForFunction('window.sceneReady === true', null, { timeout: 60000 }).catch(() => { throw new Error(errors[0] || 'The scene did not load.'); });
    return { browser, page };
  } catch (e) { await browser.close(); throw e; }
}
