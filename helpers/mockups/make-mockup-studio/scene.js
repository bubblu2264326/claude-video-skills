// Runs in the page that shoot.mjs opens: the laptop in real units, the room, the camera, depth of field and the finish.
// The lid's front face follows the MacBook Pro 14-inch row of device-frames by Julien Thibeaut (visual approximations in points).
import * as THREE from 'three';
import { RGBELoader } from '/assets/RGBELoader.js';
import { drawScreen } from '/screen.js';

const MM = 0.001, RAD = Math.PI / 180;
// ---- device-frames row "MacBook Pro 14-inch" (points), converted with k = body width / lid width ----
const PT = { sw: 1512, sh: 982, side: 16, top: 16, bottom: 22, edge: 4, lidR: 24, hingeR: 6, glassHingeR: 3, scrR: 12, notchW: 196, notchH: 32, notchR: 10, cam: 3.5 };
const LID_W_PT = PT.sw + 2 * (PT.side + PT.edge), LID_H_PT = PT.sh + PT.top + PT.bottom + 2 * PT.edge;
const K = 0.3126 / LID_W_PT;                       // metres per point
const D = { W: LID_W_PT * K, HL: LID_H_PT * K, sw: PT.sw * K, sh: PT.sh * K, edge: PT.edge * K, depth: 0.2212, baseT: 0.011, lidT: 0.0045 };
const SX0 = -D.sw / 2, SY0 = (PT.edge + PT.bottom) * K;   // screen's bottom-left in lid coordinates

function rrect(p, x, y, w, h, rtl, rtr, rbr, rbl) {
  p.moveTo(x + rbl, y);
  p.lineTo(x + w - rbr, y); if (rbr) p.absarc(x + w - rbr, y + rbr, rbr, -Math.PI / 2, 0, false);
  p.lineTo(x + w, y + h - rtr); if (rtr) p.absarc(x + w - rtr, y + h - rtr, rtr, 0, Math.PI / 2, false);
  p.lineTo(x + rtl, y + h); if (rtl) p.absarc(x + rtl, y + h - rtl, rtl, Math.PI / 2, Math.PI, false);
  p.lineTo(x, y + rbl); if (rbl) p.absarc(x + rbl, y + rbl, rbl, Math.PI, 1.5 * Math.PI, false);
  return p;
}
const shapeR = (x, y, w, h, a, b, c, d) => rrect(new THREE.Shape(), x, y, w, h, a, b, c, d);
function extrudeUp(shape, height, bevel, seg = 4) {   // shape in (x, -z), extruded along +y from 0..height
  const g = new THREE.ExtrudeGeometry(shape, { depth: height - 2 * bevel, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: seg, curveSegments: 20 });
  g.rotateX(-Math.PI / 2); g.translate(0, bevel, 0); return g;
}


function hdriBrightest(tex) {     // energy centroid of the brightest 0.5 % of the panorama
  const { data, width: w, height: h } = tex.image, step = 4, L = [];
  for (let y = 0; y < h; y += step) for (let x = 0; x < w; x += step) {
    const i = (y * w + x) * 4; const f = THREE.DataUtils.fromHalfFloat;
    const l = (0.2126 * f(data[i]) + 0.7152 * f(data[i + 1]) + 0.0722 * f(data[i + 2])) * Math.sin(Math.PI * (y + 0.5) / h);
    L.push([l, x, y]);
  }
  const sorted = L.map((e) => e[0]).sort((a, b) => a - b), thr = sorted[Math.floor(sorted.length * 0.995)];
  let sx = 0, sy = 0, sc = 0, sw = 0;
  for (const [l, x, y] of L) if (l >= thr) { const a = x / w * 2 * Math.PI; sx += Math.cos(a) * l; sy += Math.sin(a) * l; sc += (y / h) * l; sw += l; }
  let u = Math.atan2(sy, sx) / (2 * Math.PI); if (u < 0) u += 1;
  return { u, vTop: sc / sw };
}
// three's equirect lookup: u = atan2(z, x) / 2pi + 0.5 ; elevation in radians
const dirFromU = (u, el = 0) => { const a = (u - 0.5) * 2 * Math.PI; return new THREE.Vector3(Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)); };

function buildLaptop(screenTex, maxAniso) {
  const laptop = new THREE.Group();
  const alu = new THREE.MeshStandardMaterial({ color: 0xc4c6c9, metalness: 1, roughness: 0.36 });
  const add = (parent, geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };

  // base: lid footprint, 12 mm corners, soft edges, finger scoop on the front edge
  const hw = D.W / 2, hd = D.depth / 2, r = 12 * MM, yb = -hd, sc = 1.5 * MM;
  const s = new THREE.Shape();
  s.moveTo(-hw + r, yb); s.lineTo(-0.046, yb); s.bezierCurveTo(-0.039, yb, -0.041, yb + sc, -0.034, yb + sc); s.lineTo(0.034, yb + sc); s.bezierCurveTo(0.041, yb + sc, 0.039, yb, 0.046, yb);
  s.lineTo(hw - r, yb); s.absarc(hw - r, yb + r, r, -Math.PI / 2, 0, false); s.lineTo(hw, hd - r); s.absarc(hw - r, hd - r, r, 0, Math.PI / 2, false);
  s.lineTo(-hw + r, hd); s.absarc(-hw + r, hd - r, r, Math.PI / 2, Math.PI, false); s.lineTo(-hw, yb + r); s.absarc(-hw + r, yb + r, r, Math.PI, 1.5 * Math.PI, false);
  add(laptop, extrudeUp(s, D.baseT, 1.2 * MM, 5), alu);
  const deck = D.baseT;

  // hinge barrel at the back edge of the base
  const hinge = new THREE.CylinderGeometry(2.6 * MM, 2.6 * MM, 0.262, 24); hinge.rotateZ(Math.PI / 2);   // sits behind the lid's front face
  add(laptop, hinge, new THREE.MeshStandardMaterial({ color: 0x151516, metalness: 0.2, roughness: 0.5 }), 0, deck - 0.3 * MM, -hd + 2.7 * MM);

  // lid: pivots on the hinge; local x right, y up the lid, z toward the viewer, origin = bottom centre of the front face
  const lid = new THREE.Group(); lid.position.set(0, deck + 1.2 * MM, -hd + 5.5 * MM); laptop.add(lid);
  const k = K, lw = D.W, lh = D.HL;
  const shell = new THREE.ExtrudeGeometry(shapeR(-lw / 2, 0, lw, lh, PT.lidR * k, PT.lidR * k, PT.hingeR * k, PT.hingeR * k), { depth: D.lidT - 0.8 * MM, bevelEnabled: true, bevelThickness: 0.4 * MM, bevelSize: 0.4 * MM, bevelOffset: -0.4 * MM, bevelSegments: 4, curveSegments: 24 });
  shell.translate(0, 0, -(D.lidT - 0.4 * MM));
  add(lid, shell, alu);
  const e = D.edge, gr = (PT.lidR - PT.edge) * k, ghr = PT.glassHingeR * k;
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x030303, metalness: 0, roughness: 0.07, envMapIntensity: 0.6 });
  const flat = (shape, mat, z) => { const m = new THREE.Mesh(new THREE.ShapeGeometry(shape, 24), mat); m.position.z = z; lid.add(m); return m; };
  flat(shapeR(-lw / 2 + e, e, lw - 2 * e, lh - 2 * e, gr, gr, ghr, ghr), glassMat, 0.00003);
  // screen: emissive, not lit; faint Fresnel reflection of the room comes from the dielectric specular term
  const sr = PT.scrR * k;
  const sg = new THREE.ShapeGeometry(shapeR(SX0, SY0, D.sw, D.sh, sr, sr, 0, 0), 24);
  const pos = sg.attributes.position, uv = sg.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) - SX0) / D.sw, (pos.getY(i) - SY0) / D.sh);
  screenTex.colorSpace = THREE.SRGBColorSpace; screenTex.anisotropy = maxAniso;
  const screenMat = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: screenTex, metalness: 0, roughness: 0.08, envMapIntensity: 0.2 });
  const sm = new THREE.Mesh(sg, screenMat); sm.position.z = 0.00006; lid.add(sm);
  // notch hanging from the screen's top edge (extended up into the bezel so no seam shows), camera dot
  const nw = PT.notchW * k, nh = PT.notchH * k, nr = PT.notchR * k, ny = SY0 + D.sh - nh;
  flat(shapeR(-nw / 2, ny, nw, nh + 1 * MM, 0, 0, nr, nr), new THREE.MeshStandardMaterial({ color: 0x020202, roughness: 0.25, metalness: 0 }), 0.00009);
  const cam = new THREE.Mesh(new THREE.CircleGeometry(PT.cam * k / 2, 24), new THREE.MeshStandardMaterial({ color: 0x0a1020, roughness: 0.1, metalness: 0.3 })); cam.position.set(0, ny + nh / 2, 0.00012); lid.add(cam);
  return { laptop, lid, screenMat };
}

// ---------------- post passes ----------------
const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const PREP = `
uniform sampler2D tColor; uniform sampler2D tDepth; uniform float near, far, focus, kpx, bgDist, maxR; varying vec2 vUv;
void main(){ float d = texture2D(tDepth, vUv).x; float z = d >= 0.999995 ? bgDist : (near * far) / (far - d * (far - near));
  float coc = clamp(kpx * (z - focus) / z, -maxR, maxR);            // signed radius in px, from the thin-lens formula
  gl_FragColor = vec4(texture2D(tColor, vUv).rgb, coc); }`;
const TILE1 = `
uniform sampler2D tSrc; uniform vec2 px; varying vec2 vUv;
void main(){ float m = 0.0; for (int j = 0; j < 8; j++) for (int i = 0; i < 8; i++) { vec2 o = (vec2(float(i), float(j)) - 3.5) * 2.0 * px; m = max(m, abs(texture2D(tSrc, vUv + o).a)); } gl_FragColor = vec4(m); }`;
const TILE2 = `
uniform sampler2D tSrc; uniform vec2 tpx; uniform float tile; varying vec2 vUv;
void main(){ float m = 0.0; for (int j = -9; j <= 9; j++) for (int i = -9; i <= 9; i++) { vec2 o = vec2(float(i), float(j)); float c = texture2D(tSrc, vUv + o * tpx).r; if (c >= (length(o) - 1.5) * tile) m = max(m, c); } gl_FragColor = vec4(m); }`;
const GATHER = `
uniform sampler2D tSrc; uniform sampler2D tTile; uniform vec2 px; uniform float uScale, seed; varying vec2 vUv;
const float PI = 3.14159265;
float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
void tap(vec4 c, float cc, float r, float th, float area, inout vec3 acc, inout float wsum){
  vec4 s = texture2D(tSrc, vUv + vec2(cos(th), sin(th)) * r * px);
  float sc = abs(s.a) * uScale; if (s.a > c.a) sc = min(sc, cc * 2.0);   // sharp things behind must not bleed onto things in front
  float m = smoothstep(r - 0.75, r + 0.75, sc);
  float w = m * area / (PI * max(sc, 0.5) * max(sc, 0.5)); acc += s.rgb * w; wsum += w; }
void main(){
  vec4 c = texture2D(tSrc, vUv); float cc = abs(c.a) * uScale;
  float R = cc;
#if N2 > 0
  R = max(cc, texture2D(tTile, vUv).r * uScale);
#endif
  float wc = 1.0 / (PI * max(cc, 0.5) * max(cc, 0.5)); vec3 acc = c.rgb * wc; float wsum = wc;
  float rot = ign(gl_FragCoord.xy + seed) * 6.2831853;
  if (cc > 0.5) { float a1 = PI * cc * cc / float(N1);
    for (int i = 0; i < N1; i++) tap(c, cc, cc * sqrt((float(i) + 0.5) / float(N1)), float(i) * 2.39996323 + rot, a1, acc, wsum); }
#if N2 > 0
  if (R > cc * 1.15 + 1.0) { float a2 = PI * (R * R - cc * cc) / float(N2);
    for (int i = 0; i < N2; i++) tap(c, cc, sqrt(mix(cc * cc, R * R, (float(i) + 0.5) / float(N2))), float(i) * 2.39996323 + rot * 1.7, a2, acc, wsum); }
#endif
  gl_FragColor = vec4(acc / wsum, c.a); }`;
const FINISH = `
uniform sampler2D tSrc; uniform float exposure, knee, vignette, warmth, grain, fringe, lift, toe, aspect, seed; varying vec2 vUv;
float shoulder(float x){ return x <= knee ? x : knee + (1.0 - knee) * (1.0 - exp(-(x - knee) / (1.0 - knee))); }   // linear to the knee, soft above
float enc(float x){ return x <= 0.0031308 ? 12.92 * x : 1.055 * pow(x, 1.0 / 2.4) - 0.055; }
float hash(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
void main(){
  vec2 q = vUv - 0.5; vec2 qa = vec2(q.x * aspect, q.y); float r2 = dot(qa, qa) / (0.25 * (aspect * aspect + 1.0));   // 0 centre .. 1 corner
  float f = fringe * r2;                                             // chromatic fringing only toward the frame edges
  vec3 c = vec3(texture2D(tSrc, 0.5 + q * (1.0 + f)).r, texture2D(tSrc, vUv).g, texture2D(tSrc, 0.5 + q * (1.0 - f)).b);
  c *= exposure;
  c *= 1.0 - vignette * smoothstep(0.25, 1.15, r2);
  c *= vec3(1.0 + 0.10 * warmth, 1.0, 1.0 - 0.14 * warmth);
  c = vec3(shoulder(c.r), shoulder(c.g), shoulder(c.b));
  c = vec3(enc(c.r), enc(c.g), enc(c.b));
  c *= 1.0 - toe * pow(1.0 - c, vec3(4.0));                          // contrast only as a toe; slope 1 at white
  c = lift + (1.0 - lift) * c;
  vec2 gp = gl_FragCoord.xy + seed; float n = (hash(gp) + hash(gp + 17.3) + hash(gp * 1.31 + 5.1) + hash(gp + 91.7) - 2.0) * 0.866;   // ~unit-variance
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c += n * grain * (0.35 + 0.65 * (1.0 - l));                        // film grain: heavier in the shadows and mids
  gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0); }`;

let R = null;   // renderer + assets, built once
const loadImg = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
async function setup() {
  if (R) return R;
  const canvas = document.createElement('canvas'); document.body.appendChild(canvas);
  const renderer = new THREE.WebGLRenderer({ canvas, preserveDrawingBuffer: true });
  const hdr = await new RGBELoader().loadAsync('/assets/room.hdr');
  hdr.mapping = THREE.EquirectangularReflectionMapping;
  const bright = hdriBrightest(hdr);
  const scene = new THREE.Scene(); scene.background = hdr; scene.environment = hdr;
  const rig = new THREE.Group(); scene.add(rig);
  const scr = document.createElement('canvas'), tex = new THREE.CanvasTexture(scr);
  const { laptop, lid, screenMat } = buildLaptop(tex, renderer.capabilities.getMaxAnisotropy());
  rig.add(laptop);
  const sun = new THREE.DirectionalLight(0xffffff, 1);
  scene.add(sun); scene.add(sun.target);
  R = { renderer, scene, rig, lid, screenMat, sun, bright, scr, tex, pages: {}, keys: {}, shown: '' };
  return R;
}
// puts a capture on the screen, scrolled cfg.scroll points down; redrawn only when the page, the scroll or a video frame changes
async function showPage(S, cfg) {
  const path = cfg.page || '/capture.png', scroll = cfg.scroll || 0, videos = cfg.videos || [], key = path + '@' + scroll + videos.map((v) => v.url);
  if (S.shown === key) return;
  const img = S.pages[path] || (S.pages[path] = await loadImg(path));
  const overlays = await Promise.all(videos.map(async (v) => ({ ...v, img: await keyed(S, v) })));   // cfg.videos: this frame of each video on the page
  S.fit = drawScreen(img, S.scr, { ...window.screenOptions, ...cfg.screen, scroll, overlays }); S.tex.needsUpdate = true; S.shown = key;
}
// A video's frame cut to the shape its key shows: the key is the video's box on the page with the video painted
// magenta, so the page's own rounded corners and anything drawn over the video are whatever is not magenta.
async function keyed(S, v) {
  const frame = await loadImg(v.url); if (!v.key) return frame;
  if (!S.keys[v.key]) {
    const k = await loadImg(v.key), m = document.createElement('canvas'); m.width = k.naturalWidth; m.height = k.naturalHeight;
    const g = m.getContext('2d'); g.drawImage(k, 0, 0); const d = g.getImageData(0, 0, m.width, m.height), p = d.data;
    for (let i = 0; i < p.length; i += 4) { p[i + 3] = Math.max(0, Math.min(255, (p[i] + p[i + 2]) / 2 - p[i + 1])); }
    g.putImageData(d, 0, 0); S.keys[v.key] = m;
  }
  const m = S.keys[v.key], c = document.createElement('canvas'); c.width = m.width; c.height = m.height;
  const g = c.getContext('2d'); g.drawImage(frame, 0, 0, c.width, c.height); g.globalCompositeOperation = 'destination-in'; g.drawImage(m, 0, 0);
  return c;
}
const scrPt = (lid, fx, fy) => lid.localToWorld(new THREE.Vector3(SX0 + fx * D.sw, SY0 + (1 - fy) * D.sh, 0.00006));
// the lid leans back, the whole set turns so the chosen side of the room is behind it, the camera looks at cfg.aim
function pose(S, cfg, distH) {
  const { rig, lid } = S;
  lid.rotation.x = -cfg.tilt * RAD;
  const refView = new THREE.Vector3(Math.sin(16 * RAD), 0, -Math.cos(16 * RAD));       // straight-on view direction, set-local
  rig.quaternion.setFromUnitVectors(refView, dirFromU(cfg.backdropU));
  rig.updateMatrixWorld(true);
  const aim = scrPt(lid, ...cfg.aim), yaw = cfg.yaw * RAD;
  const pitch = cfg.pitch === 'level' ? Math.atan(Math.tan(cfg.tilt * RAD) * Math.cos(yaw)) : cfg.pitch * RAD;
  const off = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(distH * D.sh).applyQuaternion(rig.quaternion);
  const camera = new THREE.PerspectiveCamera(cfg.fov, cfg.W / cfg.H, 0.02, 30);
  camera.position.copy(aim).add(off); camera.up.set(0, 1, 0); camera.lookAt(aim);
  if (cfg.shake) { camera.rotateY(cfg.shake[0] * RAD); camera.rotateX(cfg.shake[1] * RAD); camera.rotateZ(cfg.shake[2] * RAD); }   // a hand's tremor, degrees
  camera.updateMatrixWorld(true);
  return camera;
}
// does the screen cover the whole frame from this pose, with a small margin?
function covers(S, cfg, distH) {
  const cam = pose(S, cfg, distH), m = 0.012, o = S.lid.worldToLocal(cam.position.clone());
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].every(([x, y]) => {
    const p = S.lid.worldToLocal(new THREE.Vector3(x, y, 0.5).unproject(cam)), t = -o.z / (p.z - o.z);
    const px = o.x + (p.x - o.x) * t, py = o.y + (p.y - o.y) * t;
    return t > 0 && px > SX0 + m * D.sw && px < SX0 + (1 - m) * D.sw && py > SY0 + m * D.sh && py < SY0 + (1 - m) * D.sh; });
}
// A frame filled by the screen: the camera sits at cfg.close (1 or less) of the farthest distance that still fills the
// frame from this angle, and looks as near to cfg.aim as it can without showing the room. Returns { distH, aim }.
function fillFrame(S, cfg) {
  const mid = { ...cfg, aim: [0.5, 0.5] };
  let lo = 0.03, hi = 4;
  for (let i = 0; i < 24; i++) { const d = (lo + hi) / 2; if (covers(S, mid, d)) lo = d; else hi = d; }
  const distH = lo * Math.min(1, cfg.close), toward = (t) => [cfg.aim[0] + (0.5 - cfg.aim[0]) * t, cfg.aim[1] + (0.5 - cfg.aim[1]) * t];
  let a = 0, b = covers(S, cfg, distH) ? 0 : 1;
  if (b) for (let i = 0; i < 16; i++) { const t = (a + b) / 2; if (covers(S, { ...cfg, aim: toward(t) }, distH)) b = t; else a = t; }
  return { distH, aim: toward(b) };
}

const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quadGeo = new THREE.PlaneGeometry(2, 2);
const passes = new Map();   // one compiled pass per shader and its defines, kept for the next frame
function pass(renderer, target, frag, uniforms, defines = {}) {
  const key = frag + JSON.stringify(defines);
  if (!passes.has(key)) {
    const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: frag, uniforms: {}, defines, depthTest: false, depthWrite: false, toneMapped: false });
    const s = new THREE.Scene(); s.add(new THREE.Mesh(quadGeo, mat)); passes.set(key, { mat, s });
  }
  const { mat, s } = passes.get(key);
  for (const [k, v] of Object.entries(uniforms)) (mat.uniforms[k] || (mat.uniforms[k] = { value: v })).value = v;
  renderer.setRenderTarget(target); renderer.render(s, quadCam);
}
const rt = (w, h, opts = {}) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, ...opts });

// Renders one picture into the canvas: cfg is a shot of shoot.mjs (or one frame of a film) with W, H, focus, sharp.
// cfg.close (make-video-mockup) frames it with fillFrame instead of distH; cfg.type 'image/jpeg' returns a JPEG;
// cfg.seed changes the grain. A frame wider than 3:2 keeps the same width of view and loses height, so cfg.fov is
// always the 3:2 field of view and the same quiet wall stays behind the screen.
// the room's side behind the laptop and its brightness, the screen's reflection, the key light, and the finish of the picture
const LOOK = { backdropU: 0.785, room: 0.85, glare: 0.12, sun: 1.5, finish: { exposure: 0.97, knee: 0.9, vignette: 0.3, warmth: 0.1, grain: 0.04, fringe: 0.0008, lift: 0.006, toe: 0.18 } };
window.renderShot = async (shot) => {
  const t0 = performance.now(), cfg = { ...LOOK, ...shot }, wide = cfg.W / cfg.H / 1.5;
  if (wide > 1) cfg.fov = 2 * Math.atan(Math.tan(cfg.fov * RAD / 2) / wide) / RAD;
  const S = await setup(); const { renderer, scene, rig, lid, sun } = S; const { W, H } = cfg, seed = cfg.seed || 0;
  if (renderer.domElement.width !== W || renderer.domElement.height !== H) renderer.setSize(W, H, false);
  await showPage(S, cfg);
  if (cfg.close != null) Object.assign(cfg, fillFrame(S, cfg));
  scene.backgroundIntensity = cfg.room; scene.environmentIntensity = cfg.room;
  S.screenMat.envMapIntensity = cfg.glare;
  const camera = pose(S, cfg, cfg.distH), focusPt = scrPt(lid, ...cfg.focus);
  // one soft light placed at the HDRI's brightest region, so highlights agree with the windows in the backdrop
  const lu = S.bright.u, lel = (0.5 - S.bright.vTop) * Math.PI;
  const centre = rig.localToWorld(new THREE.Vector3(0, 0.05, 0));
  sun.intensity = cfg.sun; sun.color.set(0xfff1dc); sun.target.position.copy(centre); sun.position.copy(centre).add(dirFromU(lu, lel).multiplyScalar(2));

  // --- beauty + depth ---
  const depthTex = new THREE.DepthTexture(W, H); depthTex.type = THREE.UnsignedIntType;
  const beauty = rt(W, H, { depthBuffer: true, depthTexture: depthTex, samples: 4 });
  renderer.setRenderTarget(beauty); renderer.render(scene, camera);

  // --- depth of field from optics: 35 mm-equivalent frame, 24 mm tall ---
  const fmm = 12 / Math.tan(cfg.fov * RAD / 2), f = fmm * MM;
  const viewZ = (p) => -p.clone().applyMatrix4(camera.matrixWorldInverse).z;
  const S1 = viewZ(focusPt);
  const cSensor = (f * f) / (cfg.N * (S1 - f));                 // metres on the sensor for |S2-S1|/S2 = 1
  const kpx = 0.5 * cSensor * 1000 * (H / 24);                   // radius in output pixels
  const bgDist = 3 + S1, bgR = kpx * (bgDist - S1) / bgDist, maxR = Math.min(Math.max(bgR, kpx * 0.75), 0.07 * H);
  let src = rt(W, H);
  pass(renderer, src, PREP, { tColor: beauty.texture, tDepth: depthTex, near: camera.near, far: camera.far, focus: S1, kpx, bgDist, maxR });
  beauty.dispose(); depthTex.dispose();
  const px = new THREE.Vector2(1 / W, 1 / H);
  const tw = Math.ceil(W / 16), th = Math.ceil(H / 16), ta = rt(tw, th), tb = rt(tw, th);
  pass(renderer, ta, TILE1, { tSrc: src.texture, px });
  pass(renderer, tb, TILE2, { tSrc: ta.texture, tpx: new THREE.Vector2(1 / tw, 1 / th), tile: 16 });
  for (const [n1, n2, scale, s] of [[112, 112, 1, 0], [28, 0, 0.26, 31], [12, 0, 0.1, 77]]) {
    const dst = rt(W, H);
    pass(renderer, dst, GATHER, { tSrc: src.texture, tTile: tb.texture, px, uScale: scale, seed: s + seed }, { N1: n1, N2: n2 });
    src.dispose(); src = dst;
  }
  ta.dispose(); tb.dispose();
  // --- finish ---
  const fin = cfg.finish;
  pass(renderer, null, FINISH, { tSrc: src.texture, exposure: fin.exposure, knee: fin.knee, vignette: fin.vignette, warmth: fin.warmth, grain: fin.grain, fringe: fin.fringe, lift: fin.lift, toe: fin.toe, aspect: W / H, seed: 3 + seed });
  src.dispose(); renderer.setRenderTarget(null);
  const url = renderer.domElement.toDataURL(cfg.type || 'image/png', 0.95);
  const t3 = performance.now();
  // where things landed in the picture (pixels, y down), for the checks shoot.mjs prints
  const proj = (v) => { const p = v.clone().project(camera); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H]; };
  const lidPt = (x, y) => proj(lid.localToWorld(new THREE.Vector3(x, y, 0)));
  const at = (fx, fy) => scrPt(lid, fx, fy);
  const blurAt = (fx, fy) => { const z = viewZ(at(fx, fy)); return 2 * kpx * Math.abs(z - S1) / z; };
  const [hx0, hx1, hy] = cfg.sharp || [cfg.focus[0], ...cfg.focus];
  return { url, stats: {
    captureFit: S.fit, focalMm: fmm,
    screen: [proj(at(0, 0)), proj(at(1, 0)), proj(at(1, 1)), proj(at(0, 1))],
    lidBottom: [lidPt(-D.W / 2, 0), lidPt(D.W / 2, 0)],
    blurPx: { sharpLeft: blurAt(hx0, hy), sharpRight: blurAt(hx1, hy), room: 2 * bgR },
    seconds: (t3 - t0) / 1000,
  } };
};
window.sceneReady = true;
