/* =========================================================
   AFTER HOURS (2026-11-30, his brief): the back room as a private music lounge.
   Walnut slat walls with warm light behind them, a big TV playing his music video, tall speakers,
   a velvet sofa (the last seat of the visit), a Kazaar bar, a DJ corner by the way out,
   the castle as an art piece under glass, a designer glass piece standing in the far-right corner,
   and a cigarette's smoke curling up from the side table.
   Room frame (world): x -8..8 (from the door, +x is LEFT), z R0..R0+L (the TV wall is at the far end).
   Everything here is built at startup or in the background before you can reach the room. No lights are added.
   ========================================================= */
import * as THREE from 'three';
import { DEVICE, setVol, getVol, VOL_FIXED } from './device.js';
import { answers, loungeReal, clearGlass, livedIn } from './lounge-real.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const WALNUT = '#3b2416', BRASS = '#c8963e';
const HEARTH = { W: 4.0, H: .46, D: .5, Z: 0 };   // (as long as the TV)   // (2026-12-11) the fireplace under the TV (Z set from the room: its centre, just off the TV wall)

/* a vertical tone for the slats: warm light leaking at the top and the foot, deep brown between */
function slatTone() {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#ffb066'); g.addColorStop(.06, '#c7783e'); g.addColorStop(.2, '#6e432a'); g.addColorStop(.5, '#4a2c1b');
  g.addColorStop(.85, '#5a3622'); g.addColorStop(.96, '#b56a34'); g.addColorStop(1, '#ffa45a');
  x.fillStyle = g; x.fillRect(0, 0, 4, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
/* a soft additive glow strip (for the LED lines and the TV's light on the wall) */
function glowMat(tex, color, opacity) {
  return new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(color), transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
}
function stripTex() {
  const c = document.createElement('canvas'); c.width = 4; c.height = 64; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 4, 64); return new THREE.CanvasTexture(c);
}
/* brass lettering */
function letterTex(text) {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 256; const x = c.getContext('2d');
  x.font = '600 150px "Bodoni Moda", Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.letterSpacing = '42px';
  const g = x.createLinearGradient(0, 40, 0, 220); g.addColorStop(0, '#ffe3a1'); g.addColorStop(.5, '#c8963e'); g.addColorStop(1, '#7a5420');
  x.shadowColor = 'rgba(255,170,80,.55)'; x.shadowBlur = 30; x.fillStyle = g; x.fillText(text, 1024, 132);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}


const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
/* black marble with fine warm-grey veins */
const marbleTex = () => cv(1024, 1024, (x, w, h) => { x.fillStyle = '#0f0e0d'; x.fillRect(0, 0, w, h);
  for (let k = 0; k < 26; k++) { x.beginPath(); let px = Math.random() * w, py = Math.random() * h; x.moveTo(px, py); for (let j = 0; j < 9; j++) { px += (Math.random() - .3) * 160; py += (Math.random() - .5) * 120; x.lineTo(px, py); }
    x.strokeStyle = `rgba(${170 + Math.random() * 60 | 0},${150 + Math.random() * 50 | 0},${130 + Math.random() * 40 | 0},${.08 + Math.random() * .25})`; x.lineWidth = .6 + Math.random() * 2.4; x.stroke(); } });
/* a word, lit warm: the Kazaar name on the bar's face */
const wordTex = word => cv(1024, 256, (x, w, h) => { x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '500 180px "Bodoni Moda", Didot, Georgia, serif';
  x.shadowColor = 'rgba(255,160,70,.9)'; x.shadowBlur = 40; x.fillStyle = '#ffcf8a'; x.fillText(word, w / 2, h * .52); x.shadowBlur = 8; x.fillStyle = '#fff1d6'; x.fillText(word, w / 2, h * .52); });
/* backlit amber onyx: banded, translucent */
const onyxTex = () => cv(1024, 512, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#7a3c10'); g.addColorStop(.5, '#d98a3a'); g.addColorStop(1, '#6a320c'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  for (let k = 0; k < 60; k++) { x.beginPath(); const y0 = Math.random() * h; x.moveTo(0, y0); for (let px = 0; px <= w; px += 32) x.lineTo(px, y0 + Math.sin(px * .006 + k) * 40 + Math.sin(px * .02 + k * 3) * 8);
    x.strokeStyle = `rgba(${255},${190 + Math.random() * 50 | 0},${120 + Math.random() * 60 | 0},${.05 + Math.random() * .18})`; x.lineWidth = 2 + Math.random() * 10; x.stroke(); } });
/* the laptop's screen: a dark DJ app with two waveforms */
const waveTex = () => cv(512, 320, (x, w, h) => { x.fillStyle = '#0b0d14'; x.fillRect(0, 0, w, h);
  for (const [y0, col] of [[90, '#ff7a3a'], [210, '#3aa0ff']]) { x.strokeStyle = col; x.lineWidth = 2; x.beginPath(); for (let px = 0; px < w; px += 2) { const a = (Math.sin(px * .07) * .5 + Math.random() * .7) * 40; x.moveTo(px, y0 - a); x.lineTo(px, y0 + a); } x.stroke(); }
  x.fillStyle = '#ffffff'; x.fillRect(w / 2, 40, 2, 230); });
/* dark polished walnut herringbone */
const floorTex = () => { const t = cv(1024, 1024, (x, w, h) => { x.fillStyle = '#1a100a'; x.fillRect(0, 0, w, h); const L = 256, Wd = 64;
  for (let r = -2; r < 20; r++) for (let c = -2; c < 10; c++) for (const side of [0, 1]) { const ox = c * 2 * Wd + side * Wd, oy = r * Wd * 2 + (side ? Wd : 0) - c * Wd * 2;
    x.save(); x.translate(ox, oy); x.rotate(side ? -Math.PI / 4 : Math.PI / 4); const l = 22 + Math.random() * 16; x.fillStyle = `rgb(${l + 26},${l * .62 + 12 | 0},${l * .4 + 6 | 0})`; x.fillRect(0, 0, L * .7, Wd * .7);
    x.strokeStyle = 'rgba(0,0,0,.55)'; x.lineWidth = 2; x.strokeRect(0, 0, L * .7, Wd * .7);
    for (let g = 0; g < 5; g++) { x.strokeStyle = `rgba(255,220,180,${.02 + Math.random() * .04})`; x.beginPath(); const gy = Math.random() * Wd * .7; x.moveTo(0, gy); x.bezierCurveTo(60, gy + 4, 120, gy - 4, L * .7, gy + 2); x.stroke(); } x.restore(); } });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 5); return t; };
/* a modern wool rug: charcoal, a soft weave, two thin terracotta arcs and a brass line */
const rugTex = () => cv(1024, 768, (x, w, h) => { x.fillStyle = '#26201d'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 9000; i++) { const v = Math.random(); x.fillStyle = v < .5 ? 'rgba(255,240,220,.035)' : 'rgba(0,0,0,.08)'; x.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
  x.lineCap = 'round'; for (const [cx, cy, rr, col, lw] of [[180, 820, 560, '#9c4a2c', 22], [180, 820, 610, '#7a3a24', 8], [1000, -80, 420, '#b8893a', 4]]) { x.beginPath(); x.arc(cx, cy, rr, 0, 6.29); x.strokeStyle = col; x.lineWidth = lw; x.stroke(); }
  x.strokeStyle = 'rgba(184,137,58,.5)'; x.lineWidth = 3; x.strokeRect(26, 26, w - 52, h - 52); });
/* a downlight's scallop on a wall: bright at the top, fanning out and fading down */
const scallopTex = () => cv(128, 256, (x, w, h) => { const img = x.createImageData(w, h);
  for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) { const t = py / h, u = (px / w - .5) * 2, spread = .25 + t * .9, a = Math.max(0, 1 - Math.abs(u) / spread) ** 1.6 * Math.max(0, 1 - t) ** 1.3 * Math.min(1, t * 12);
    const i = (py * w + px) * 4; img.data[i] = img.data[i + 1] = img.data[i + 2] = 255; img.data[i + 3] = a * 255; } x.putImageData(img, 0, 0); });

export function buildAfterHours(w, { R0, L }) {
  const Z0 = R0 + .28, Z1 = R0 + L - .17, LL = Z1 - Z0, H = 6.45, root = new THREE.Group(); root.name = 'after_hours';
  w.makeCaseEnvNow(); const env = w.caseEnv;
  const walnut = new THREE.MeshStandardMaterial({ color: WALNUT, roughness: .55, envMap: env, envMapIntensity: .6 });
  const brass = new THREE.MeshStandardMaterial({ color: BRASS, roughness: .28, metalness: 1, envMap: env, envMapIntensity: 1.4 });
  const black = new THREE.MeshStandardMaterial({ color: '#0d0c0b', roughness: .45, envMap: env, envMapIntensity: .5 });
  const add = (geo, mat, x, y, z, ry = 0, parent = root) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.y = ry; parent.add(m); return m; };
  const strip = stripTex(), soft = w.softTex();

  // ---- walls: walnut slats on all four walls (one instanced draw), a near-black backing between them
  { const pitch = DEVICE.mobile ? .11 : .075, sw = .045, sd = .035, runs = [];
    runs.push([new THREE.Vector3(-8 + .1, 0, Z1 - .03), new THREE.Vector3(1, 0, 0), 15.8, Math.PI]);                       // the TV wall
    runs.push([new THREE.Vector3(8 - .03, 0, Z0 + .1), new THREE.Vector3(0, 0, 1), LL - .2, -Math.PI / 2]);              // left wall
    runs.push([new THREE.Vector3(-8 + .03, 0, Z0 + .1), new THREE.Vector3(0, 0, 1), LL - .2, Math.PI / 2]);              // right wall (behind the bar)
    for (const [x0, x1] of [[-7.9, -3.1], [3.1, 7.9]]) runs.push([new THREE.Vector3(x0, 0, Z0 + .03), new THREE.Vector3(1, 0, 0), x1 - x0, 0]);   // the door wall, either side of the door
    let n = 0; for (const r of runs) n += Math.floor(r[2] / pitch);
    const geo = new THREE.BoxGeometry(sw, H, sd); geo.translate(0, H / 2, 0);
    const mat = answers(new THREE.MeshBasicMaterial({ map: slatTone() }));
    const im = new THREE.InstancedMesh(geo, mat, n), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(1, 1, 1), C = new THREE.Color(); let i = 0;
    for (const [p0, d, len, ry] of runs) { Q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry);
      for (let k = 0; k < Math.floor(len / pitch); k++, i++) { M.compose(p0.clone().addScaledVector(d, k * pitch + pitch / 2), Q, S); im.setMatrixAt(i, M); C.setScalar(.82 + Math.random() * .3); im.setColorAt(i, C); } }
    im.instanceMatrix.needsUpdate = true; root.add(im);
    const back = answers(new THREE.MeshBasicMaterial({ color: '#140b07' }));
    add(new THREE.PlaneGeometry(16, H), back, 0, H / 2, Z1 - .005, Math.PI);
    add(new THREE.PlaneGeometry(LL, H), back, 8 - .005, H / 2, Z0 + LL / 2, -Math.PI / 2);
    add(new THREE.PlaneGeometry(LL, H), back, -8 + .005, H / 2, Z0 + LL / 2, Math.PI / 2);
    for (const [cx, ww] of [[-5.5, 4.8], [5.5, 4.8]]) add(new THREE.PlaneGeometry(ww, H), back, cx, H / 2, Z0 + .005, 0);
    // the light behind the slats: warm LED lines along the ceiling and the floor of every wall
    const led = glowMat(strip, '#ff9a48', .9);
    const line = (x, y, z, len, ry, h = .5) => { const m = add(new THREE.PlaneGeometry(len, h), led, x, y, z, ry); m.renderOrder = 3; };
    for (const y of [H - .2, .16]) { line(0, y, Z1 - .08, 16, Math.PI); line(8 - .08, y, Z0 + LL / 2, LL, -Math.PI / 2); line(-8 + .08, y, Z0 + LL / 2, LL, Math.PI / 2); line(-5.5, y, Z0 + .08, 4.8, 0); line(5.5, y, Z0 + .08, 4.8, 0); } }
  // ---- the floor: dark polished walnut herringbone (over the old boards), and warm downlight scallops washing down the slats
  { const fl = add(new THREE.PlaneGeometry(16, LL), answers(new THREE.MeshBasicMaterial({ map: floorTex(), color: new THREE.Color(.78, .7, .64) }), { gloss: 1.5, rough: .05, f0: .05 }), 0, .004, Z0 + LL / 2); fl.rotation.x = -Math.PI / 2;
    const sc = glowMat(scallopTex(), '#ffb76a', .55), scal = (x, z, ry) => { const m = add(new THREE.PlaneGeometry(1.5, 3.6), sc, x, H - 1.85, z, ry); m.renderOrder = 3; };
    for (let z = Z0 + 2.2; z < Z1 - 1.4; z += 2.4) { scal(8 - .1, z, -Math.PI / 2); if (z < 21.5) scal(-8 + .1, z, Math.PI / 2); }
    for (const x of [-6.6, -4.3, 4.3, 6.6]) scal(x, Z1 - .1, Math.PI);
    for (const x of [-6.2, -4.4, 4.4, 6.2]) scal(x, Z0 + .1, 0); }
  // ---- ceiling: near-black, a soft cove glow around its edge
  { const ceil = add(new THREE.PlaneGeometry(16, LL), answers(new THREE.MeshBasicMaterial({ color: '#0e0805' })), 0, H - .01, Z0 + LL / 2); ceil.rotation.x = Math.PI / 2;
    const cove = glowMat(strip, '#ffa457', .55);
    for (const [x, z, len, ry] of [[0, Z1 - .5, 15, 0], [0, Z0 + .5, 15, 0], [7.5, Z0 + LL / 2, LL - 1, Math.PI / 2], [-7.5, Z0 + LL / 2, LL - 1, Math.PI / 2]]) {
      const m = add(new THREE.PlaneGeometry(len, 1.2), cove, x, H - .03, z); m.rotation.set(Math.PI / 2, 0, ry); m.renderOrder = 3; } }

  HEARTH.Z = Z1 - .32;
  // ---- the TV: his music video, a thin black bezel, its colour washing the wall behind it
  const tv = { video: null, tex: null, glow: null, floor: null, col: new THREE.Color('#ff7a3a') };
  { const SW = 4.0, SH = SW * 9 / 16, Y = 2.55, Z = Z1 - .14;
    add(new THREE.BoxGeometry(SW + .06, SH + .06, .05), black, 0, Y, Z + .02);
    const v = tv.video = document.createElement('video'); v.loop = true; v.muted = true; v.playsInline = true; v.crossOrigin = 'anonymous'; v.preload = 'none';
    v.src = DEVICE.mobile ? 'assets/video/afterhours_480.mp4' : 'assets/video/afterhours_720.mp4';
    const vt = tv.tex = new THREE.VideoTexture(v); vt.colorSpace = THREE.SRGBColorSpace; vt.minFilter = THREE.LinearFilter; vt.generateMipmaps = false;
    const scr = add(new THREE.PlaneGeometry(SW, SH), new THREE.MeshBasicMaterial({ map: vt, color: new THREE.Color(0, 0, 0), toneMapped: false }), 0, Y, Z - .006, Math.PI); tv.screen = scr;
    const glass = add(new THREE.PlaneGeometry(SW, SH), new THREE.MeshBasicMaterial({ map: soft, color: '#ffffff', transparent: true, opacity: .035, depthWrite: false, blending: THREE.AdditiveBlending }), 0, Y + .3, Z - .01, Math.PI); glass.scale.set(1.4, .7, 1);
    tv.glow = add(new THREE.PlaneGeometry(SW * 2.2, SH * 2.4), glowMat(soft, '#ff7a3a', 0), 0, Y, Z1 - .09, Math.PI); tv.glow.renderOrder = 2;
    tv.floor = add(new THREE.PlaneGeometry(5, 4), glowMat(soft, '#ff7a3a', 0), 0, .015, Z1 - 2.4); tv.floor.rotation.x = -Math.PI / 2; tv.floor.renderOrder = 2;
    const sc = document.createElement('canvas'); sc.width = 8; sc.height = 5; tv.sx = sc.getContext('2d', { willReadFrequently: true }); tv.st = 0; }
  const real = w.lounge = loungeReal(w, tv, { TZ: Z1 - .16, FZ: HEARTH.Z - HEARTH.D / 2 });   // (2026-12-20) see lounge-real.js

  // ---- speakers: slim 1.95 m towers, walnut sides, a black front with seven drivers ringed in brass, a brass crown; a subwoofer under the screen
  { const cone = new THREE.MeshStandardMaterial({ color: '#151311', roughness: .75 }), dome = new THREE.MeshStandardMaterial({ color: '#e3d3ae', roughness: .2, metalness: .9, envMap: env, envMapIntensity: 1.4 });
    const front = new THREE.MeshStandardMaterial({ color: '#0b0a09', roughness: .6, envMap: env, envMapIntensity: .4 }), ringG = new THREE.TorusGeometry(1, .07, 10, 48);
    const driver = (g, y, r, z) => { const d = add(new THREE.CylinderGeometry(r, r * .55, .04, 40), cone, 0, y, z, 0, g); d.rotation.x = Math.PI / 2;
      const rg = add(ringG, brass, 0, y, z - .021, 0, g); rg.scale.setScalar(r * 1.04); const c = add(new THREE.SphereGeometry(r * .28, 20, 12), dome, 0, y, z - .012, 0, g); c.scale.z = .45; };
    /* (2026-12-10, his call: "some crazy studio speakers") each side is now a stage stack: two 4x12 cabinets in black tolex with cream
       piping and brass corners, a woven gold-and-black grille with the cones' shadows behind it, and an amp head on top with a brass
       control panel, a row of knobs and a glowing jewel. Canvas textures, built with the room at startup, no lights. */
    const cvS = (w_, h_, draw) => { const c = document.createElement('canvas'); c.width = w_; c.height = h_; draw(c.getContext('2d'), w_, h_); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
    const tolexT = cvS(256, 256, (x, w_, h_) => { x.fillStyle = '#141211'; x.fillRect(0, 0, w_, h_); for (let i = 0; i < 2600; i++) { const v = Math.random(); x.fillStyle = v > .5 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.25)'; x.fillRect(Math.random() * w_, Math.random() * h_, 1 + Math.random() * 2, 1 + Math.random() * 2); } });
    tolexT.wrapS = tolexT.wrapT = THREE.RepeatWrapping; tolexT.repeat.set(2, 2);
    const grilleT = cvS(512, 512, (x, w_, h_) => {   // a basket weave in black and old gold, four cones shadowed behind it
      x.fillStyle = '#1b1713'; x.fillRect(0, 0, w_, h_);
      for (let yy = 0; yy < h_; yy += 8) for (let xx = 0; xx < w_; xx += 8) { const on = ((xx + yy) / 8) % 2; x.fillStyle = on ? '#c9a95e' : '#8c7442'; x.fillRect(xx + (on ? 0 : 1), yy + (on ? 1 : 0), on ? 8 : 6, on ? 6 : 8); x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(xx, yy + 7, 8, 1); }
      for (const [cx, cy] of [[.27, .28], [.73, .28], [.27, .74], [.73, .74]]) { const g = x.createRadialGradient(cx * w_, cy * h_, 0, cx * w_, cy * h_, w_ * .23);
        g.addColorStop(0, 'rgba(0,0,0,.5)'); g.addColorStop(.18, 'rgba(0,0,0,.12)'); g.addColorStop(.7, 'rgba(0,0,0,.34)'); g.addColorStop(.86, 'rgba(0,0,0,.1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, w_, h_); } });
    const panelT = cvS(512, 96, (x, w_, h_) => { const g = x.createLinearGradient(0, 0, 0, h_); g.addColorStop(0, '#e6c983'); g.addColorStop(.5, '#b8924b'); g.addColorStop(1, '#8e6c33'); x.fillStyle = g; x.fillRect(0, 0, w_, h_);
      for (let i = 0; i < w_; i += 2) { x.fillStyle = `rgba(255,255,255,${Math.random() * .06})`; x.fillRect(i, 0, 1, h_); }   // brushed
      x.fillStyle = '#1a1410'; x.font = '600 15px Inter, sans-serif'; x.textAlign = 'center';
      ['PRESENCE', 'BASS', 'MIDDLE', 'TREBLE', 'GAIN', 'MASTER'].forEach((l, i) => x.fillText(l, 150 + i * 58, 84)); });
    const tolex = new THREE.MeshStandardMaterial({ map: tolexT, roughness: .82, envMap: env, envMapIntensity: .25 });
    const grille = new THREE.MeshStandardMaterial({ map: grilleT, roughness: .8, envMap: env, envMapIntensity: .35 });
    const piping = new THREE.MeshStandardMaterial({ color: '#e8dcc0', roughness: .5 });
    const panel = new THREE.MeshStandardMaterial({ map: panelT, roughness: .35, metalness: .7, envMap: env, envMapIntensity: 1 });
    const knobM = new THREE.MeshStandardMaterial({ color: '#0d0c0b', roughness: .35, envMap: env, envMapIntensity: .6 });
    const jewel = new THREE.MeshBasicMaterial({ color: '#ff3b1f', toneMapped: false });
    const corner = new RoundedBoxGeometry(.07, .07, .07, 2, .015), knobG = new THREE.CylinderGeometry(.019, .022, .03, 20);
    const cab = (g, y, W, Hc, D) => {   // one cabinet: body, grille set in, cream piping round the grille, brass corners
      add(new RoundedBoxGeometry(W, Hc, D, 3, .02), tolex, 0, y + Hc / 2, 0, 0, g);
      add(new THREE.PlaneGeometry(W - .1, Hc - .1), grille, 0, y + Hc / 2, -D / 2 - .002, Math.PI, g);
      for (const [px, py, sw, sh] of [[0, y + Hc - .05, W - .08, .012], [0, y + .05, W - .08, .012], [-(W / 2 - .05), y + Hc / 2, .012, Hc - .08], [W / 2 - .05, y + Hc / 2, .012, Hc - .08]]) add(new THREE.BoxGeometry(sw, sh, .01), piping, px, py, -D / 2 - .004, 0, g);
      for (const sx of [-1, 1]) for (const sy of [0, 1]) for (const sz of [-1, 1]) add(corner, brass, sx * (W / 2 - .02), y + (sy ? Hc - .02 : .02), sz * (D / 2 - .02), 0, g); };
    const tower = x => { const g = new THREE.Group(); g.position.set(x, 0, Z1 - .62); g.rotation.y = x < 0 ? -.12 : .12; root.add(g);
      const W = .78, D = .4;
      add(new RoundedBoxGeometry(W + .06, .05, D + .06, 2, .01), brass, 0, .025, 0, 0, g);     // a brass plinth
      cab(g, .05, W, .78, D); cab(g, .85, W, .78, D);                                           // two 4x12s
      // the head: tolex box, a brass control panel across its face, six knobs, a red jewel and a cream handle
      const hy = 1.65, HH = .28; add(new RoundedBoxGeometry(W, HH, D - .04, 3, .02), tolex, 0, hy + HH / 2, .02, 0, g);
      add(new THREE.PlaneGeometry(W - .08, .14), panel, 0, hy + HH / 2 - .02, -(D - .04) / 2 + .018, Math.PI, g);
      for (let i = 0; i < 6; i++) { const k = add(knobG, knobM, -.19 + i * .087, hy + HH / 2, -(D - .04) / 2 + .003, 0, g); k.rotation.x = Math.PI / 2; }
      const jw = add(new THREE.SphereGeometry(.018, 16, 10), jewel, -.31, hy + HH / 2 + .01, -(D - .04) / 2 + .002, 0, g); jw.scale.z = .6;
      add(new THREE.BoxGeometry(.3, .028, .05), piping, 0, hy + HH + .016, .02, 0, g);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(corner, brass, sx * (W / 2 - .02), hy + HH - .02, .02 + sz * ((D - .04) / 2 - .02), 0, g); };
    tower(-2.85); tower(2.85);
    // (2026-12-11, his pick) the centre speaker is a slim soundbar under the screen, in the stacks' tolex and gold grille, brass ends and a red light
    { const BW = 3.7, BH = .12, BD = .13, by = 2.55 - 4.0 * 9 / 32 - .3, bz = Z1 - .2;   // (his ask: a little below the screen, not stuck to it)
      add(new RoundedBoxGeometry(BW, BH, BD, 3, .02), tolex, 0, by, bz);
      const gt = grilleT.clone(); gt.wrapS = gt.wrapT = THREE.RepeatWrapping; gt.repeat.set(14, .5); gt.needsUpdate = true;
      add(new THREE.PlaneGeometry(BW - .16, BH - .03), new THREE.MeshStandardMaterial({ map: gt, roughness: .8, envMap: env, envMapIntensity: .35 }), 0, by, bz - BD / 2 - .002, Math.PI);
      for (const sx of [-1, 1]) add(new RoundedBoxGeometry(.05, BH + .01, BD + .01, 2, .01), brass, sx * (BW / 2 - .02), by, bz);
      add(new THREE.BoxGeometry(BW - .1, .006, .006), piping, 0, by + BH / 2 - .008, bz - BD / 2 - .003);
      const jw = add(new THREE.SphereGeometry(.009, 12, 8), jewel, BW / 2 - .13, by - BH / 2 + .022, bz - BD / 2 - .004); jw.scale.z = .5; }}

  // ---- the rug under the seating, and an arc floor lamp leaning over the left lounge chair
  { const rug = add(new THREE.PlaneGeometry(4.6, 3.4), answers(new THREE.MeshBasicMaterial({ map: rugTex(), color: new THREE.Color(.42, .36, .34) })), 0, .012, 26.7); rug.rotation.x = -Math.PI / 2;
    const base = new THREE.Vector3(3.3, 0, 28.7), tip = new THREE.Vector3(2.35, 2.5, 27.55);
    add(new THREE.CylinderGeometry(.22, .24, .05, 40), new THREE.MeshStandardMaterial({ color: '#efe9e0', roughness: .3, envMap: env }), base.x, .025, base.z);
    const arc = new THREE.QuadraticBezierCurve3(base.clone().setY(.05), new THREE.Vector3(3.6, 3.3, 28.9), tip);
    root.add(new THREE.Mesh(new THREE.TubeGeometry(arc, 48, .017, 10), brass));
    add(new THREE.SphereGeometry(.27, 36, 18, 0, Math.PI * 2, 0, Math.PI / 2), brass, tip.x, tip.y - .12, tip.z);
    const bulb = add(new THREE.CircleGeometry(.21, 28), new THREE.MeshBasicMaterial({ color: '#ffe0b0', toneMapped: false }), tip.x, tip.y - .121, tip.z); bulb.rotation.x = Math.PI / 2;
    const pool = add(new THREE.PlaneGeometry(2.8, 2.8), glowMat(soft, '#ffb066', .26), tip.x, .02, tip.z); pool.rotation.x = -Math.PI / 2; pool.renderOrder = 2; }

  // ---- the centre table, in front of the sofa (2026-12-02, his call: rectangular, so everything on it reads from the sofa): a long slab of honed black marble
  //      with a slim brass band, on two fluted walnut panel legs set in from the ends, each on a brass shoe (everything on it is placed in furnishAfterHours)
  const table = { x: 0, z: 26.5, y: .6, w: 1.5, d: .72 };   // (2026-12-02: closer to the sofa)
  { const TW = table.w, TD = table.d, TT = .05, y0 = table.y;
    add(new RoundedBoxGeometry(TW, TT, TD, 3, .012), answers(new THREE.MeshStandardMaterial({ map: marbleTex(), color: '#d8d4d0', roughness: .66, envMap: env, envMapIntensity: .22 }), { gloss: 1.1, rough: .025, f0: .07 }), table.x, y0 - TT / 2, table.z);
    add(new RoundedBoxGeometry(TW + .006, .012, TD + .006, 2, .005), brass, table.x, y0 - TT - .004, table.z);   // the brass band under the slab
    const legM = new THREE.MeshStandardMaterial({ color: '#3a2416', roughness: .55, envMap: env, envMapIntensity: .3 }), flute = new THREE.MeshStandardMaterial({ color: '#24160d', roughness: .7 }), LH = y0 - TT - .01;
    for (const sx of [-1, 1]) { const lx = table.x + sx * (TW / 2 - .26);
      add(new RoundedBoxGeometry(.09, LH - .03, TD - .16, 3, .02), legM, lx, .03 + (LH - .03) / 2, table.z);
      add(new RoundedBoxGeometry(.13, .03, TD - .1, 2, .008), brass, lx, .015, table.z);
      for (const dz of [-.17, -.06, .06, .17]) add(new THREE.BoxGeometry(.092, LH * .7, .006), flute, lx, .03 + LH * .5, table.z + dz); } }   // (fluting cut into the legs)

  // ---- the bar (right wall): a fluted walnut front, a thick black marble top with a brass edge, the Kazaar name glowing on its face;
  //      behind it a backlit amber onyx wall with three walnut shelves of bigger bottles and crystal, well spaced
  const bar = { shelves: [], counter: null };
  { const x0 = -6.5, za = 22.4, zb = Z1 - .08, len = zb - za, zc = (za + zb) / 2;   // (2026-12-10, his call: the bar runs all the way into the far corner)
    add(new THREE.BoxGeometry(.7, .98, len), new THREE.MeshStandardMaterial({ color: '#1a1210', roughness: .6, envMap: env }), x0, .49, zc);
    { const n = Math.floor(len / .085), fl = new THREE.CylinderGeometry(.042, .042, .86, 12, 1, false, 0, Math.PI); fl.translate(0, .55, 0);
      const im = new THREE.InstancedMesh(fl, walnut, n), M = new THREE.Matrix4();
      for (let k = 0; k < n; k++) { M.makeTranslation(x0 + .35, 0, za + .05 + k * .085); im.setMatrixAt(k, M); } im.instanceMatrix.needsUpdate = true; root.add(im); }
    add(new THREE.BoxGeometry(.98, .075, len + .2), new THREE.MeshStandardMaterial({ map: marbleTex(), roughness: .1, envMap: env, envMapIntensity: 1.2 }), x0 + .05, 1.02, zc);
    add(new THREE.BoxGeometry(.012, .08, len + .2), brass, x0 + .545, 1.02, zc);
    add(new THREE.BoxGeometry(.02, .03, len), brass, x0 + .42, .18, zc);                                                 // the foot rail
    const under = add(new THREE.PlaneGeometry(len, .2), glowMat(strip, '#ffa04e', .85), x0 + .39, .07, zc, Math.PI / 2); under.renderOrder = 3;
    // the Kazaar name on the front, lit from within
    const nm = add(new THREE.PlaneGeometry(1.6, .4), new THREE.MeshBasicMaterial({ map: wordTex('kazaar'), transparent: true, depthWrite: false, toneMapped: false }), x0 + .405, .6, zc, Math.PI / 2); nm.renderOrder = 4;
    const halo = add(new THREE.PlaneGeometry(2.4, .9), glowMat(soft, '#ffb060', .25), x0 + .4, .6, zc, Math.PI / 2); halo.renderOrder = 3;
    // backlit amber onyx, walnut shelves with brass lips and a light line under each
    const onyx = add(new THREE.PlaneGeometry(len - .3, H - 1.0), new THREE.MeshBasicMaterial({ map: onyxTex(), toneMapped: false, color: new THREE.Color(.8, .75, .7) }), -7.9, 1.0 + (H - 1.0) / 2, zc, Math.PI / 2);
    add(new THREE.BoxGeometry(.4, H - 1.0, .06), walnut, -7.75, 1.0 + (H - 1.0) / 2, za + .12); add(new THREE.BoxGeometry(.4, H - 1.0, .06), walnut, -7.75, 1.0 + (H - 1.0) / 2, zb - .12);   // the shelving's walnut sides, floor-to-ceiling
    for (const y of [1.6, 2.35, 3.1, 3.85, 4.6, 5.35]) { add(new THREE.BoxGeometry(.34, .045, len - .5), walnut, -7.74, y, zc); add(new THREE.BoxGeometry(.01, .05, len - .5), brass, -7.565, y, zc);
      const e = add(new THREE.PlaneGeometry(len - .5, .06), glowMat(strip, '#ffd09a', .7), -7.74, y - .03, zc); e.rotation.x = Math.PI / 2; e.renderOrder = 3;
      bar.shelves.push({ y: y + .0225, x: -7.74, za: za + .45, zb: zb - .45 }); }
    // two little cordless lamps at the ends of the counter
    for (const z of [za + .35, zb - .35]) { add(new THREE.CylinderGeometry(.05, .06, .02, 24), brass, x0 + .05, 1.068, z); add(new THREE.CylinderGeometry(.01, .01, .24, 10), brass, x0 + .05, 1.19, z);
      add(new THREE.SphereGeometry(.085, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd9a8', toneMapped: false }), x0 + .05, 1.3, z);
      const lp = add(new THREE.PlaneGeometry(.9, .9), glowMat(soft, '#ffb066', .35), x0 + .05, 1.065, z); lp.rotation.x = -Math.PI / 2; lp.renderOrder = 2; }
    bar.counter = { y: 1.0575, x: x0 + .05, za, zb }; }

  // ---- the DJ booth (left wall, near the way out): black lacquer with a fluted walnut front and a glowing toe line,
  //      two decks with lit jog wheels, a mixer with knobs, faders and live level meters, a laptop on a stand, two small monitors, headphones, a crate of records
  const decks = [], meters = [];
  { const g = new THREE.Group(); g.position.set(7.05, 0, 18.2); g.rotation.y = -Math.PI / 2; root.add(g);
    const lacq = new THREE.MeshStandardMaterial({ color: '#0c0b0b', roughness: .25, envMap: env, envMapIntensity: .9 }), gear = new THREE.MeshStandardMaterial({ color: '#1d1d1f', roughness: .35, metalness: .4, envMap: env });
    add(new RoundedBoxGeometry(2.5, 1.0, .78, 4, .03), lacq, 0, .5, 0, 0, g);
    { const n = 28, fl = new THREE.CylinderGeometry(.042, .042, .82, 12, 1, false, -Math.PI / 2, Math.PI); fl.translate(0, .5, 0);
      const im = new THREE.InstancedMesh(fl, walnut, n), M = new THREE.Matrix4(); for (let k = 0; k < n; k++) { M.makeTranslation(-1.15 + k * .085, 0, .39); im.setMatrixAt(k, M); } im.instanceMatrix.needsUpdate = true; g.add(im); }
    const toe = add(new THREE.PlaneGeometry(2.4, .14), glowMat(strip, '#ff8a3c', .9), 0, .06, .4, 0, g); toe.renderOrder = 3;
    add(new RoundedBoxGeometry(2.54, .025, .82, 2, .01), brass, 0, 1.0, 0, 0, g);
    const ringM = new THREE.MeshBasicMaterial({ color: '#ff6a2a', toneMapped: false }), scrM = new THREE.MeshBasicMaterial({ color: '#3a6dff', toneMapped: false });
    for (const sx of [-.72, .72]) {
      add(new RoundedBoxGeometry(.56, .07, .52, 3, .015), gear, sx, 1.045, -.02, 0, g);
      const jog = add(new THREE.CylinderGeometry(.165, .165, .03, 56), new THREE.MeshStandardMaterial({ color: '#2a2a2c', roughness: .3, metalness: .6, envMap: env }), sx, 1.09, .03, 0, g); jog.userData.spin = .9; decks.push(jog);
      add(new THREE.CylinderGeometry(.05, .05, .032, 24), new THREE.MeshStandardMaterial({ color: '#111', roughness: .2 }), 0, .001, 0, 0, jog);
      const rg = add(new THREE.TorusGeometry(.172, .006, 8, 56), ringM, sx, 1.106, .03, 0, g); rg.rotation.x = Math.PI / 2;
      add(new THREE.BoxGeometry(.14, .004, .06), scrM, sx, 1.082, -.2, 0, g);
      add(new THREE.BoxGeometry(.025, .02, .2), brass, sx + .22, 1.09, .02, 0, g); }
    add(new RoundedBoxGeometry(.42, .09, .5, 3, .015), gear, 0, 1.055, -.02, 0, g);                                                  // the mixer
    { const kn = new THREE.CylinderGeometry(.014, .014, .022, 16), im = new THREE.InstancedMesh(kn, new THREE.MeshStandardMaterial({ color: '#d8d8d8', roughness: .4, metalness: .5, envMap: env }), 16), M = new THREE.Matrix4(); let k = 0;
      for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { M.makeTranslation(-.14 + c * .093, 1.11, -.2 + r * .06); im.setMatrixAt(k++, M); } im.instanceMatrix.needsUpdate = true; g.add(im); }
    for (let c = 0; c < 4; c++) { add(new THREE.BoxGeometry(.018, .025, .03), brass, -.14 + c * .093, 1.112, .14, 0, g);
      const mt = add(new THREE.BoxGeometry(.012, .1, .004), new THREE.MeshBasicMaterial({ color: '#ffb347', toneMapped: false }), -.14 + c * .093 + .03, 1.1, .03, 0, g); mt.rotation.x = -Math.PI / 2; mt.geometry.translate(0, .05, 0); meters.push(mt); }
    // the laptop on a slim stand behind the mixer
    add(new THREE.BoxGeometry(.02, .18, .02), brass, 0, 1.12, -.3, 0, g);
    const lap = new THREE.Group(); lap.position.set(0, 1.21, -.3); g.add(lap);
    add(new THREE.BoxGeometry(.34, .012, .24), new THREE.MeshStandardMaterial({ color: '#b9bcc2', roughness: .3, metalness: .8, envMap: env }), 0, 0, 0, 0, lap);
    const scr = add(new THREE.PlaneGeometry(.32, .2), new THREE.MeshBasicMaterial({ map: waveTex(), toneMapped: false }), 0, .1, -.12, 0, lap); scr.rotation.x = -.25;
    // two small monitors on the booth's ends, toed in
    for (const sx of [-1.12, 1.12]) { const m = new THREE.Group(); m.position.set(sx, 1.0, -.22); m.rotation.y = -sx * .25; g.add(m);
      add(new RoundedBoxGeometry(.2, .3, .22, 3, .02), walnut, 0, .15, 0, 0, m);
      for (const [y, r] of [[.21, .03], [.1, .06]]) { const d = add(new THREE.CylinderGeometry(r, r * .6, .02, 28), new THREE.MeshStandardMaterial({ color: '#141210', roughness: .7 }), 0, y, .11, 0, m); d.rotation.x = Math.PI / 2; const rr = add(new THREE.TorusGeometry(r, .004, 6, 28), brass, 0, y, .121, 0, m); } }
    // headphones over the left deck, a crate of records at the end
    const hp = new THREE.Group(); hp.position.set(-.72, 1.17, -.22); hp.rotation.set(-.3, 0, 0); g.add(hp);
    add(new THREE.TorusGeometry(.09, .012, 8, 28, Math.PI), new THREE.MeshStandardMaterial({ color: '#141414', roughness: .4 }), 0, 0, 0, 0, hp);
    for (const sx of [-1, 1]) { const cup = add(new THREE.CylinderGeometry(.045, .045, .04, 28), new THREE.MeshStandardMaterial({ color: '#1a1a1a', roughness: .5 }), sx * .09, 0, 0, 0, hp); cup.rotation.z = Math.PI / 2; }
    add(new RoundedBoxGeometry(.42, .34, .42, 2, .02), new THREE.MeshStandardMaterial({ color: '#6f4c2d', roughness: .7 }), 1.55, .17, .1, 0, g);
    for (let k = 0; k < 11; k++) { const c = new THREE.Color().setHSL(Math.random(), .25 + Math.random() * .3, .15 + Math.random() * .3);
      const rec = add(new THREE.BoxGeometry(.33, .33, .006), new THREE.MeshStandardMaterial({ color: c, roughness: .7 }), 1.55, .33, -.08 + k * .033, 0, g); rec.rotation.x = -.15; } }

  // ---- the designer glass piece: as tall as the top of the screen, a sculpture on a low black stone disc in the far-right corner,
  //      amber at the foot fading to smoke at the top, two inline chambers, a coil of glass round its neck, a soft beam of light on it
  { const gx = -4.75, gz = 29.55, g = new THREE.Group(); g.position.set(gx, 0, gz); g.scale.set(1.5, 1, 1.5); root.add(g);   // (2026-12-10, his call: wider, a proper sculpture)
    add(new THREE.CylinderGeometry(.5, .52, .06, 64), new THREE.MeshStandardMaterial({ color: '#0d0c0c', roughness: .2, envMap: env }), 0, .03, 0, 0, g);
    const prof = [[0, 0], [.3, 0], [.34, .03], [.33, .12], [.36, .34], [.3, .56], [.16, .74], [.08, .86], [.065, 1.2], [.15, 1.42], [.16, 1.6], [.1, 1.76], [.06, 1.9], [.055, 2.3], [.12, 2.46], [.12, 2.6], [.07, 2.72], [.045, 2.86], [.04, 3.45], [.075, 3.6], [.09, 3.68], [.078, 3.7]].map(([r, y]) => new THREE.Vector2(r, y));
    const geo = new THREE.LatheGeometry(prof, 64), col = [], P = geo.attributes.position;
    for (let i = 0; i < P.count; i++) { const t = P.getY(i) / 3.7; col.push(1, .72 - .2 * t, .38 - .1 * t); } geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const gm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .04, metalness: .15, transparent: true, opacity: .34, envMap: env, envMapIntensity: 2.4, side: THREE.DoubleSide, depthWrite: false });
    const body = add(geo, gm, 0, .06, 0, 0, g); body.renderOrder = 5;
    const coil = new THREE.CatmullRomCurve3(Array.from({ length: 60 }, (_, i) => { const t = i / 59, a = t * Math.PI * 2 * 5; return new THREE.Vector3(Math.cos(a) * .14, 1.95 + t * .32, Math.sin(a) * .14); }));
    const cl = add(new THREE.TubeGeometry(coil, 240, .012, 8), new THREE.MeshStandardMaterial({ color: '#ffcf8a', roughness: .05, transparent: true, opacity: .5, envMap: env, envMapIntensity: 2 }), 0, 0, 0, 0, g); cl.renderOrder = 5;
    const water = add(new THREE.CylinderGeometry(.3, .32, .26, 48), new THREE.MeshBasicMaterial({ color: '#9fc8b8', transparent: true, opacity: .2, depthWrite: false }), 0, .21, 0, 0, g); water.renderOrder = 4;
    const stem = add(new THREE.CylinderGeometry(.026, .026, .5, 16), gm, .22, .62, 0, 0, g); stem.rotation.z = -.7; stem.renderOrder = 5;
    const bowl = add(new THREE.CylinderGeometry(.07, .035, .1, 24), gm, .4, .82, 0, 0, g); bowl.rotation.z = -.7; bowl.renderOrder = 5;
    for (const [y, r] of [[.09, .335], [.92, .085], [2.89, .05], [3.72, .09]]) { const rg = add(new THREE.TorusGeometry(r, .007, 8, 48), brass, 0, y, 0, 0, g); rg.rotation.x = Math.PI / 2; }
    const pool = add(new THREE.PlaneGeometry(2.2, 2.2), glowMat(soft, '#ffc480', .32), 0, .065, 0, 0, g); pool.rotation.x = -Math.PI / 2; pool.renderOrder = 2;
    const beam = add(new THREE.ConeGeometry(1.05, H - .2, 40, 1, true), glowMat(soft, '#ffc480', .045), 0, (H - .2) / 2, 0, 0, g); beam.renderOrder = 2; }

  // ---- smoke: a thin curl from the cigarette on the side table, a faint wisp by the glass piece (one draw each, all in the shader)
  const smokeAt = (pos, n, height, spread, alpha) => {
    const P = new Float32Array(n * 3), seed = new Float32Array(n); for (let i = 0; i < n; i++) { P.set([pos.x, pos.y, pos.z], i * 3); seed[i] = i / n + Math.random() * .02; }
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(P, 3)); gg.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
    const pts = new THREE.Points(gg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false,
      uniforms: { uTime: w.shared.uTime, uPx: { value: w.pr || 1 }, uH: { value: height }, uS: { value: spread }, uA: { value: alpha } },
      vertexShader: `attribute float seed; uniform float uTime,uPx,uH,uS; varying float vA;
        void main(){ float k=fract(uTime*.09+seed); vec3 p=position; p.y+=k*uH;
          p.x+=sin(k*7.+seed*20.+uTime*.6)*uS*k + sin(k*2.1+uTime*.3)*uS*.6*k; p.z+=cos(k*6.+seed*13.+uTime*.5)*uS*k;
          vA=smoothstep(0.,.12,k)*(1.-k); vec4 mv=modelViewMatrix*vec4(p,1.);
          gl_PointSize=uPx*(8.+k*70.)/-mv.z; gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `uniform float uA; varying float vA; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(vec3(.86,.83,.8),smoothstep(.5,.05,d)*vA*uA); }` }));
    pts.frustumCulled = false; pts.renderOrder = 6; root.add(pts); return pts; };

  const smoke = smokeAt(new THREE.Vector3(table.x - .08, table.y + .04, table.z + .02), DEVICE.mobile ? 22 : 48, 1.1, .05, .28);
  smoke.visible = false;   // (2026-12-02: no smoke anywhere in the room now, his call)

  w.scene.add(root); w.backroom.group.updateMatrixWorld(true); w.backroom.group.attach(root);
  // (2026-11-30) the lounge is the last room: its shaders compile in the background just after Enter (in parallel, no freeze), not behind the loading screen
  root.visible = false; w.afterEntry().then(async () => { await new Promise(r => setTimeout(r, 1500)); try { await w.compileQuiet(root); } catch (e) {} root.visible = true; });
  if (!w.spinners) w.spinners = []; decks.forEach(d => (d.userData.spinAxis = 'y', w.spinners.push(d)));

  // ---- the TV plays only while you're in the room; its colour washes the wall and the floor
  const TVPOS = new THREE.Vector3(0, 2.55, Z1 - .14);
  const tick = (t, dt) => {
    const v = tv.video, near = w.camera.position.distanceTo(TVPOS) < 24 && w.zoneVis?.('backroom') !== false, here = (w.place === 'backroom' || near) && !document.body.classList.contains('case-open');
    if (here && v.paused) { if (v.preload === 'none') { v.preload = 'auto'; v.load(); } v.play().catch(() => { tv.blocked = true; v.muted = true; v.play().catch(() => {});   // (no sound allowed yet: play silently, and give it its sound at the next tap or click)
      const wake = () => { tv.blocked = false; v.muted = false; v.play().catch(() => {}); removeEventListener('pointerdown', wake); removeEventListener('keydown', wake); }; addEventListener('pointerdown', wake); addEventListener('keydown', wake); }); }
    else if (!here && !v.paused && getVol(v) < .01) v.pause();   // (2026-12-10) walking out it fades away first, never a hard stop
    const on = here && v.readyState >= 2 ? 1 : 0;
    tv.screen.material.color.setScalar(THREE.MathUtils.lerp(tv.screen.material.color.r, on, 1 - Math.exp(-dt * 2)));
    // (2026-11-30, his call) the song plays even with the museum's sound off: heard from the door, fuller as you walk in
    const dist = w.camera.position.distanceTo(TVPOS), pres = w.roomPresence ? w.roomPresence('backroom') : 1, want = here ? THREE.MathUtils.clamp(1.15 - (dist - 5) / 16, 0, 1) * (.18 + .82 * pres) : 0;   // (2026-12-10) a hint from the Rotunda, swelling as you walk in
    if (!tv.blocked) v.muted = false; { let vv = THREE.MathUtils.clamp(getVol(v) + (want - getVol(v)) * (1 - Math.exp(-dt * 1.2)), 0, 1); if (!here && vv < .02) vv = 0; setVol(v, vv); }   // (iPhone/iPad: through a gain)
    const dk = !v.paused && getVol(v) > .05; if (dk !== tv.ducked) { tv.ducked = dk; w.ui.duck?.(dk); }
    if (on && t - tv.st > 1.2) { tv.st = t; try { tv.sx.drawImage(v, 0, 0, 8, 5); const d = tv.sx.getImageData(0, 0, 8, 5).data; let r = 0, g = 0, b = 0; for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; } const n = d.length / 4 * 255; tv.col.setRGB(r / n, g / n, b / n, THREE.SRGBColorSpace); } catch (e) {} }
    meters.forEach((m, i) => (m.scale.y = .25 + .75 * Math.abs(Math.sin(t * (3.1 + i * .7) + i) * Math.sin(t * 1.3 + i * 2))));
    const k = 1 - Math.exp(-dt * 1.2); tv.glow.material.color.lerp(tv.col, k); tv.floor.material.color.lerp(tv.col, k);
    tv.glow.material.opacity += (on * .55 - tv.glow.material.opacity) * k; tv.floor.material.opacity += (on * .22 - tv.floor.material.opacity) * k;
  };
  (w.tickers ||= []).push(tick);
  const A_ = { root, tv, real, bar, table, smoke, walnut, brass, env };
  afterHoursExtras(w, A_, { Z0, Z1, H, add, env, brass, soft, strip });
  return A_;
}

/* (2026-11-30, his picks 1 3 5 7 8 11) candles by the screen, a painting on the left wall, a mirror ball, haze in the screen's light,
   a light bar behind the DJ booth that pulses with the song, a brass mic stand. Built at startup with the room; no lights. */
function afterHoursExtras(w, A, { Z0, Z1, H, add, env, brass, soft, strip }) {
  const root = A.root, T = w.shared.uTime;
  // ---- candles: two clusters on the floor either side of the subwoofer, pillar candles in glass hurricanes, flames that flicker
  const flames = [];
  // (2026-12-11, his ask: the candles are gone; the fireplace has the floor now)
  // ---- the painting: a big abstract canvas on the left wall, a slim brass frame, a picture light above it
  { const tex = cv(800, 1000, (x, w_, h) => { x.fillStyle = '#e7dccb'; x.fillRect(0, 0, w_, h);
      const blob = (cx, cy, rx, ry, col, rot) => { x.save(); x.translate(cx, cy); x.rotate(rot); x.beginPath(); for (let a = 0; a <= 6.3; a += .2) { const r = 1 + Math.sin(a * 3 + rot) * .12; a ? x.lineTo(Math.cos(a) * rx * r, Math.sin(a) * ry * r) : x.moveTo(rx * r, 0); } x.fillStyle = col; x.fill(); x.restore(); };
      blob(420, 380, 300, 240, '#5c1012', .3); blob(300, 640, 220, 170, '#c47a2c', -.4); blob(560, 720, 160, 220, '#141110', .8); blob(250, 260, 120, 90, '#9c4a2c', 1.2);
      for (let k = 0; k < 7; k++) { x.strokeStyle = ['#141110', '#efe6d6', '#b8893a'][k % 3]; x.lineWidth = 6 + Math.random() * 18; x.lineCap = 'round'; x.beginPath(); x.moveTo(Math.random() * w_, Math.random() * h); x.bezierCurveTo(Math.random() * w_, Math.random() * h, Math.random() * w_, Math.random() * h, Math.random() * w_, Math.random() * h); x.stroke(); }
      for (let i = 0; i < 4000; i++) { x.fillStyle = `rgba(0,0,0,${Math.random() * .05})`; x.fillRect(Math.random() * w_, Math.random() * h, 2, 2); } });
    const pz = 24.6, py = 2.55; add(new THREE.PlaneGeometry(1.6, 2.0), new THREE.MeshStandardMaterial({ map: tex, roughness: .85, envMap: env, envMapIntensity: .15 }), 7.9, py, pz, -Math.PI / 2);
    for (const [w_, h_, dy, dz] of [[.03, 2.06, 0, .815], [.03, 2.06, 0, -.815], [.03, .03, 1.015, 0], [.03, .03, -1.015, 0]]) { const fr = add(new THREE.BoxGeometry(.04, h_ === .03 ? .03 : h_, h_ === .03 ? 1.66 : .03), brass, 7.92, py + dy, pz + dz); }
    add(new THREE.BoxGeometry(.06, .05, .7), brass, 7.85, py + 1.18, pz);
    const wash = add(new THREE.PlaneGeometry(1.8, 1.6), glowMat(soft, '#ffd29a', .28), 7.89, py + .55, pz, -Math.PI / 2); wash.renderOrder = 3; }
  // ---- the mirror ball over the seating: faceted, turning slowly; its specks of light travel round the walls and ceiling
  { const bc = new THREE.Vector3(1.6, 5.55, 26.9);
    add(new THREE.CylinderGeometry(.006, .006, H - bc.y - .2, 6), brass, bc.x, (H + bc.y + .2) / 2, bc.z);
    const ball = add(new THREE.IcosahedronGeometry(.22, 3), new THREE.MeshStandardMaterial({ color: '#d8d8d8', roughness: .08, metalness: 1, flatShading: true, envMap: env, envMapIntensity: 1.6 }), bc.x, bc.y, bc.z);
    ball.userData.spin = .25; (w.spinners ||= []).push(ball);
    const n = DEVICE.mobile ? 60 : 140, dirs = new Float32Array(n * 3), seed = new Float32Array(n);
    for (let i = 0; i < n; i++) { const v = new THREE.Vector3().randomDirection(); v.y = -Math.abs(v.y) * .6 + .1; v.normalize(); dirs.set(v.toArray(), i * 3); seed[i] = Math.random(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(dirs, 3)); g.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
    const pts = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uTime: T, uC: { value: bc }, uMin: { value: new THREE.Vector3(-7.9, .05, Z0 + .1) }, uMax: { value: new THREE.Vector3(7.9, H - .05, Z1 - .1) }, uPx: { value: w.pr || 1 } },
      vertexShader: `attribute float seed; uniform float uTime, uPx; uniform vec3 uC, uMin, uMax; varying float vA;
        void main(){ float a = uTime * .25; vec3 d = position; d = vec3(d.x * cos(a) - d.z * sin(a), d.y, d.x * sin(a) + d.z * cos(a));
          vec3 t1 = (uMin - uC) / d, t2 = (uMax - uC) / d, tf = max(t1, t2); float t = min(tf.x, min(tf.y, tf.z));
          vec3 p = uC + d * t * .995; vec4 mv = modelViewMatrix * vec4(p, 1.);
          vA = .35 + .65 * pow(.5 + .5 * sin(uTime * 2. + seed * 40.), 4.); gl_PointSize = uPx * 55. / -mv.z; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying float vA; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(vec3(1., .9, .78), smoothstep(.5, .1, d) * vA * .15); }` }));
    pts.frustumCulled = false; pts.renderOrder = 3; root.add(pts); }
  // ---- haze in the screen's light: a few soft drifting veils between the screen and the sofa, tinted by the picture
  const haze = [];
  { const tex = cv(256, 256, (x, w_, h) => { for (let i = 0; i < 90; i++) { const gx = Math.random() * w_, gy = Math.random() * h, r = 20 + Math.random() * 60, g = x.createRadialGradient(gx, gy, 0, gx, gy, r); g.addColorStop(0, 'rgba(255,255,255,.18)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w_, h); } });
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    for (const [z, sc] of [[Z1 - 1.6, 1], [Z1 - 2.8, 1.2], [Z1 - 4.0, 1.4]]) { const m = add(new THREE.PlaneGeometry(5.5 * sc, 3.2 * sc), new THREE.MeshBasicMaterial({ map: tex.clone(), color: '#ff9a5a', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), 0, 2.4, z, Math.PI);
      m.material.map.wrapS = m.material.map.wrapT = THREE.RepeatWrapping; m.renderOrder = 4; haze.push(m); } }
  // ---- the DJ corner: a light bar on the wall behind the booth that pulses with the song's bass, and a brass mic stand beside it
  let bar_ = null;
  { bar_ = add(new THREE.PlaneGeometry(2.6, .07), new THREE.MeshBasicMaterial({ color: '#ff7a3a', toneMapped: false, transparent: true }), 7.93, 1.75, 18.2, -Math.PI / 2);
    const wash = add(new THREE.PlaneGeometry(3.2, 1.6), glowMat(soft, '#ff6a2a', .2), 7.92, 1.9, 18.2, -Math.PI / 2); wash.renderOrder = 3; bar_.userData.wash = wash;
    const s = new THREE.Group(); s.position.set(6.75, 0, 19.95); root.add(s);
    add(new THREE.CylinderGeometry(.14, .15, .025, 32), brass, 0, .0125, 0, 0, s); add(new THREE.CylinderGeometry(.012, .012, 1.3, 12), brass, 0, .67, 0, 0, s);
    const boom = add(new THREE.CylinderGeometry(.009, .009, .62, 10), brass, -.18, 1.36, -.06, 0, s); boom.rotation.set(0, .3, Math.PI / 2.6);
    const mic = add(new THREE.CapsuleGeometry(.024, .09, 6, 16), new THREE.MeshStandardMaterial({ color: '#2a2a2a', roughness: .35, metalness: .6, envMap: env }), -.44, 1.47, -.14, 0, s); mic.rotation.set(0, .3, Math.PI / 2.6 + .4);
    const grille = add(new THREE.SphereGeometry(.03, 16, 12), new THREE.MeshStandardMaterial({ color: '#9a9a9a', roughness: .3, metalness: .9, envMap: env }), -.5, 1.5, -.16, 0, s); }
  // ---- (2026-12-11, his pick) a linear fireplace under the TV: a low hearth of black marble, a long window of fire in a brass trim,
  //      its glow on the floor and the wall; the flames swell a little with the bass. Drawn flames (one shader), no lights.
  const fire = {};
  { const { W, H: FHh, D, Z } = HEARTH, fz = Z - D / 2;
    const stone = new THREE.MeshStandardMaterial({ color: '#141111', roughness: .5, envMap: env, envMapIntensity: .25 });
    add(new RoundedBoxGeometry(W, FHh, D, 3, .02), stone, 0, FHh / 2, Z);
    add(new THREE.BoxGeometry(W + .01, .014, .014), brass, 0, FHh - .007, Z - D / 2 - .002);   // a fine brass line along the top edge
    const FW = HEARTH.W - .38, FH = .3, fy = .22;
    fire.u = { uTime: T, uBoost: { value: 0 } };
    const fm = new THREE.ShaderMaterial({ uniforms: fire.u, toneMapped: false,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec2 vUv; uniform float uTime, uBoost;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
        float fbm(vec2 p){ float v = 0., a = .5; for (int i = 0; i < 4; i++){ v += a * n(p); p *= 2.03; a *= .5; } return v; }
        void main(){
          vec2 uv = vUv; float t = uTime;
          vec2 p = vec2(uv.x * 12., uv.y);                                                    // (the window is about 12 times wider than tall)
          float tongue = .5 + .5 * sin(p.x * 5.3 + sin(p.x * 1.7 + t * .9) * 2. + t * .4);     // where the tall tongues stand
          float n1 = fbm(vec2(p.x * 2.6, uv.y * 3.2 - t * 2.4)), n2 = fbm(vec2(p.x * 6., uv.y * 6. - t * 3.6));
          float top = .34 + .4 * tongue * tongue + .42 * uBoost;   // (on the bass the flames leap)                                    // each tongue's height
          float f = clamp(1. - uv.y / top + (n1 - .5) * .95 + (n2 - .5) * .35, 0., 1.);
          f = pow(f, 1.6) * smoothstep(.0, .05, uv.x) * smoothstep(1., .95, uv.x);
          vec3 col = vec3(.03, .008, .004);
          col = mix(col, vec3(.55, .07, .01), smoothstep(.02, .25, f));
          col = mix(col, vec3(1., .38, .05), smoothstep(.25, .6, f));
          col = mix(col, vec3(1., .78, .32), smoothstep(.65, .95, f));
          float bed = smoothstep(.2, .0, uv.y) * (.5 + .5 * n(vec2(p.x * 9., t * 1.5)));          // embers glowing under the logs
          col += vec3(.9, .22, .03) * bed * .35;
          float logs = 0.; for (int k = 0; k < 4; k++) { float c = .14 + .24 * float(k), w = .095;
            logs = max(logs, smoothstep(1., .8, length(vec2((uv.x - c) / w, (uv.y - .12 - .025 * mod(float(k), 2.)) / .07)))); }
          col = mix(col, vec3(.05, .02, .012) + vec3(.7, .15, .02) * bed * .5 * (.5 + .5 * n(vec2(p.x * 20., uv.y * 30.))), logs * (1. - smoothstep(.55, .9, f)));
          col *= 1. + .45 * uBoost;
          gl_FragColor = vec4(col, 1.);
        }` });
    add(new THREE.PlaneGeometry(FW, FH), fm, 0, fy, fz - .004, Math.PI);
    for (const [w_, h_, x, y] of [[FW + .05, .022, 0, fy + FH / 2 + .011], [FW + .05, .022, 0, fy - FH / 2 - .011], [.022, FH, -FW / 2 - .011, fy], [.022, FH, FW / 2 + .011, fy]]) add(new THREE.BoxGeometry(w_, h_, .012), brass, x, y, fz - .006);
    fire.floor = add(new THREE.PlaneGeometry(3.4, 2.4), glowMat(soft, '#ff7a2a', .2), 0, .016, fz - 1.0); fire.floor.scale.x = 1.7; fire.floor.rotation.x = -Math.PI / 2; fire.floor.renderOrder = 2;
    fire.wall = add(new THREE.PlaneGeometry(5.4, 1.6), glowMat(soft, '#ff8a3a', .07), 0, FHh + .5, Z1 - .09, Math.PI); fire.wall.renderOrder = 2; }
  // ---- the beat: the song's bass, read from the screen's audio (falls back to a steady 140 bpm if the browser won't share it)
  const beat = { an: null, data: null, v: 0, tried: false };
  const tick = (t, dt) => {
    for (const f of flames) { const k = .85 + .15 * Math.sin(t * 13 + f.ph) * Math.sin(t * 7.3 + f.ph * 2); f.m.scale.set(1, k, 1); f.m.lookAt(w.camera.position.x, f.m.position.y, w.camera.position.z); }
    const v = A.tv.video, on = !v.paused;
    // (2026-12-11 fix: on navgod.in the TV stayed dark. A video routed into an audio context that the browser holds suspended, e.g. a visit
    // resumed without a click, stops advancing. So the screen's sound is only read once the audio context is really running; until then
    // the fire keeps the steady fallback beat. iPhone/iPad route the TV through device.js's own gain, so it is not touched there.)
    if (false && on && !beat.tried && !VOL_FIXED && !beat.ac) { try { beat.ac = window.__ngAC || (window.__ngAC = new (window.AudioContext || window.webkitAudioContext)()); if (beat.ac.state !== 'running') { beat.ac.resume?.().catch(() => {}); const go = () => beat.ac.resume?.().catch(() => {}); addEventListener('pointerdown', go, { once: true }); addEventListener('keydown', go, { once: true }); } } catch (e) { beat.tried = true; } }
    if (on && !beat.tried && beat.ac && beat.ac.state === 'running') { beat.tried = true; try { const AC = beat.ac; const src = AC.createMediaElementSource(v), an = AC.createAnalyser(); an.fftSize = 1024; an.smoothingTimeConstant = .3; an.minDecibels = -85; an.maxDecibels = -5;   /* (headroom: at the default range the bass sat at the top and hid the kicks) */ src.connect(an); an.connect(AC.destination); beat.an = an; beat.data = new Uint8Array(an.frequencyBinCount); AC.resume?.();
      const wake = () => { if (AC.state !== 'running') AC.resume?.(); }; addEventListener('pointerdown', wake); addEventListener('keydown', wake); } catch (e) { beat.an = null; } }
    // (2026-12-11, his ask: the fire in time with the song) the kick drum is found as a jump in the low bass (40–190 Hz) above its own recent average,
    // so every hit lifts the flames at once and they fall back before the next; the song's overall loudness sets how high they burn between hits
    let e = 0, bass = 0, live = false;
    if (on && beat.an) { beat.an.getByteFrequencyData(beat.data); const d = beat.data; for (let i = 1; i < 29; i++) e += d[i]; e /= 28 * 255; for (let i = 1; i < 5; i++) bass += d[i]; bass /= 4 * 255; live = e > .02; }
    if (on && !live) { const ph = (t * 140 / 60) % 1; bass = Math.exp(-ph * 7) * .9; e = .45 + .3 * bass; }   // (no sound to read, e.g. still muted: a steady 140 bpm)
    beat.v += (e - beat.v) * (1 - Math.exp(-dt * (e > beat.v ? 25 : 6)));
    beat.avg = (beat.avg ?? bass) + (bass - (beat.avg ?? bass)) * (1 - Math.exp(-dt * 1.8));
    beat.loud = (beat.loud ?? e) + (e - (beat.loud ?? e)) * (1 - Math.exp(-dt * 1.2));
    // (tuned on the real song: a kick is a sudden 15-20% jump in the low bass; trigger on the jump, one flare per kick, then a short rest)
    if (live) { const rise = (bass - beat.avg * 1.1) / (.015 + beat.avg * .1); beat.rest = Math.max(0, (beat.rest || 0) - dt);
      if (rise > .5 && !beat.rest) { beat.kick = Math.min(1, .55 + .45 * Math.min(1, rise)); beat.rest = .2; } else beat.kick = Math.max(0, (beat.kick || 0) - dt * 3.6); }
    else beat.kick = Math.max(Math.min(1, Math.max(0, (bass - beat.avg * 1.06) / (.02 + beat.avg * .12))), (beat.kick || 0) - dt * 3.2);
    const p = Math.min(1, Math.max(0, (beat.v - .35) * 2.2)); bar_.material.opacity = .25 + .75 * p; bar_.userData.wash.material.opacity = .06 + .3 * p;
    { const want = on ? Math.min(1, .15 + .55 * Math.min(1, beat.loud * 1.6) * .6 + .8 * beat.kick) : 0;
      fire.u.uBoost.value += (want - fire.u.uBoost.value) * (1 - Math.exp(-dt * (want > fire.u.uBoost.value ? 30 : 7)));
      const fl = .8 + .1 * Math.sin(t * 9.1) * Math.sin(t * 5.7 + 1.3) + .75 * fire.u.uBoost.value;
      A.real.tick(dt, fire.u.uBoost.value);
      fire.floor.material.opacity = .18 * fl; fire.wall.material.opacity = .065 * fl; }   // the fire's light jumps with each kick
    for (let i = 0; i < haze.length; i++) { const m = haze[i]; m.material.map.offset.set(t * .006 * (i + 1), Math.sin(t * .05 + i) * .02); m.material.color.copy(A.tv.col); m.material.opacity += ((on ? .07 : 0) - m.material.opacity) * (1 - Math.exp(-dt * 2)); }
  };
  (w.tickers ||= []).push(tick);
}


/* the furniture (Poly Haven, CC0), the table's things and the bar's bottles: in the background, before anyone can walk in */
export async function furnishAfterHours(w, A, kazaar, matches) {
  const { root, bar, table } = A, env = A.env;
  const fit = (o, h) => { const b = new THREE.Box3().setFromObject(o), s = h / Math.max(.001, b.max.y - b.min.y); o.scale.multiplyScalar(s); return o; };
  const place = (name, opts, h, x, z, ry, cb) => w.prop(name, opts).then(o => { if (!o) return; const c = o.parent ? o.clone() : o; fit(c, h); w.placeProp(root, c, x, 0, z, ry); cb?.(c); });
  // the sofa, velvet oxblood, facing the screen; a lounge chair either side, turned in; three stools at the bar; the plants
  place('sofa_03', { env: .6, material: m => { m.map = null; m.color = new THREE.Color('#5a0d12'); m.roughness = .9; answers(m); m.needsUpdate = true; } }, .86, 0, 25.05, 0, sofa => {
    const b = new THREE.Box3().setFromObject(sofa), ax = b.max.x - .13, top = b.min.y + (b.max.y - b.min.y) * .72, cz = (b.min.z + b.max.z) / 2;
    const knit = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#d9cdb8'; x.fillRect(0, 0, 256, 256);
      for (let col = 0; col < 8; col++) for (let row = 0; row < 16; row++) { x.fillStyle = (row + col) % 2 ? 'rgba(0,0,0,.08)' : 'rgba(255,255,255,.12)'; x.beginPath(); x.ellipse(col * 32 + 16, row * 16 + 8, 12, 9, (row % 2 ? .5 : -.5), 0, 6.29); x.fill(); }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 5); return t; })();
    const g = new THREE.PlaneGeometry(.62, 1.3, 18, 40), P = g.attributes.position;
    for (let i = 0; i < P.count; i++) { const u = P.getX(i), v = P.getY(i) / 1.3 + .5, a = (v - .5) * Math.PI * 1.15, sag = Math.sin(u * 9 + v * 4) * .012;
      P.setXYZ(i, ax + Math.sin(a) * .2 + sag, top - (1 - Math.cos(a)) * .46 + sag, cz + u); }
    g.computeVertexNormals(); const th = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: knit, roughness: .95, side: THREE.DoubleSide, envMap: env, envMapIntensity: .2 })); root.add(th);
    w.prop('throw_pillows_01', { env: .6 }).then(pl => { if (!pl) return; fit(pl, .42); pl.position.set(b.min.x + .42, b.min.y + .4, cz + .05); pl.rotation.y = .35; root.add(pl); w.compileOnly([pl]); }); });
  await place('mid_century_lounge_chair', { env: .9 }, .95, 2.25, 27.45, -2.35);
  await place('mid_century_lounge_chair', { env: .9 }, .95, -2.25, 27.45, 2.35);
  for (const z of [24.4, 25.9, 27.4, 28.9]) await place('bar_chair_round_01', { env: .9 }, .8, -5.7, z, Math.PI / 2);
  w.prop('pachira_aquatica_01', { env: .85 }).then(o => { if (!o) return;   // (the file holds two variants side by side: keep the taller one, centred on its own base, beside the right speaker)
    o.updateMatrixWorld(true); const kids = o.children.length > 1 ? o.children : (o.children[0]?.children || []);
    if (kids.length > 1) { let best = null, bh = -1; for (const k of kids) { const b = new THREE.Box3().setFromObject(k), h = b.max.y - b.min.y; if (h > bh) { bh = h; best = k; } } kids.slice().forEach(k => { if (k !== best) k.parent.remove(k); }); }
    const g = new THREE.Group(); g.add(o); const b = new THREE.Box3().setFromObject(g), c = b.getCenter(new THREE.Vector3()); o.position.x -= c.x; o.position.z -= c.z; o.position.y -= b.min.y;
    fit(g, 2.3); w.placeProp(root, g, -3.55, 0, 29.85, .5); });
  place('potted_plant_02', { env: .85 }, 1.6, -7.2, 21.6, 0);
  // on the table, laid out so all of it reads from the sofa: his work (Kazaar, Misty Matches, his ₹ bundles, Fork Yeah takeaway) with two tumblers of gin and a stack of books
  const X = table.x, Z = table.z, Y = table.y;
  const n0 = root.children.length;   // (everything after this is on the table)
  const crystal = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .08, metalness: .02, transparent: true, opacity: .22, envMap: env, envMapIntensity: 1.1, depthWrite: false, side: THREE.DoubleSide });
  const mk = (geo, mat, x, y, z, ry = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(X + x, Y + y, Z + z); m.rotation.y = ry; root.add(m); return m; };
  const lathe = (pts, seg = 48) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
  // (2026-12-02) the ashtray: a classic round cigar ashtray in heavy smoked crystal: a thick bevelled wall, a deep dark well with ash in it,
  //   two cigar rests cut into the rim; a cigar lies in the front rest, its band in gold and red, ash at its tip and smoke rising from it
  const AX = -.33, AZ = -.12, AR = .092, AT = .034;   // (his call: left of the cash as seen from the sofa)
  { const glass = new THREE.MeshStandardMaterial({ color: '#5a3518', roughness: .08, metalness: 0, transparent: true, opacity: .88, envMap: env, envMapIntensity: .45 });
    const g = new THREE.Group(); g.position.set(X + AX, Y, Z + AZ); root.add(g);
    const prof = [[0, 0], [AR - .008, 0], [AR, .006], [AR + .002, AT - .006], [AR - .003, AT], [AR - .026, AT], [AR - .031, AT - .004], [AR - .036, .014], [0, .014]];
    g.add(new THREE.Mesh(new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 72), glass));
    const hl = new THREE.Mesh(new THREE.TorusGeometry(AR - .015, .0012, 6, 96), new THREE.MeshBasicMaterial({ color: '#ffe2b8', transparent: true, opacity: .35, depthWrite: false })); hl.rotation.x = Math.PI / 2; hl.position.y = AT + .0004; g.add(hl);   // light on the rim's edge
    const well = new THREE.Mesh(new THREE.CircleGeometry(AR - .036, 48), new THREE.MeshStandardMaterial({ color: '#16100b', roughness: .6 })); well.rotation.x = -Math.PI / 2; well.position.y = .0145; g.add(well);
    const slotM = new THREE.MeshStandardMaterial({ color: '#120c07', roughness: .5 });
    for (const a of [0, Math.PI]) { const sl = new THREE.Mesh(new RoundedBoxGeometry(.024, .012, .03, 3, .006), slotM); sl.position.set(Math.sin(a) * (AR - .014), AT - .004, -Math.cos(a) * (AR - .014)); sl.rotation.y = a; g.add(sl); }   // the two rests
    const ashM = new THREE.MeshStandardMaterial({ color: '#8a857e', roughness: 1 }), ashD = new THREE.MeshStandardMaterial({ color: '#45403b', roughness: 1 });
    for (let k = 0; k < 18; k++) { const a = Math.random() * 6.28, rr = Math.random() * .04, b = new THREE.Mesh(new THREE.IcosahedronGeometry(.005 + Math.random() * .006, 0), k % 3 ? ashM : ashD); b.position.set(Math.cos(a) * rr, .016, Math.sin(a) * rr); b.scale.y = .35; b.rotation.y = a; g.add(b); }
    { const st = new THREE.Mesh(new THREE.CylinderGeometry(.0085, .0085, .028, 18), new THREE.MeshStandardMaterial({ color: '#4a2c17', roughness: .85 })); st.rotation.set(0, .8, Math.PI / 2); st.position.set(.018, .023, .02); g.add(st); } }   // a stubbed-out end
  const cig = new THREE.Group(); cig.position.set(X + AX, Y + AT + .003, Z + AZ - AR + .03); cig.rotation.set(0, -Math.PI / 2, -.06); root.add(cig);
  { const leaf = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#5b3418'; x.fillRect(0, 0, 256, 64);
      for (let k = 0; k < 40; k++) { x.strokeStyle = `rgba(${30 + Math.random() * 40},${15 + Math.random() * 20},5,${.15 + Math.random() * .25})`; x.lineWidth = 1 + Math.random() * 2; const y = Math.random() * 64; x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(80, y + 8, 170, y - 8, 256, y + Math.random() * 6); x.stroke(); }
      for (let k = 0; k < 9; k++) { x.strokeStyle = 'rgba(25,12,4,.35)'; x.lineWidth = 1; const s = k * 30; x.beginPath(); x.moveTo(s, 0); x.lineTo(s + 40, 64); x.stroke(); }   // the wrapper's spiral seam
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
    const body = new THREE.MeshStandardMaterial({ map: leaf, roughness: .75, bumpMap: leaf, bumpScale: .4 });
    const prof = [[0, -.075], [.006, -.0745], [.0085, -.072], [.0092, -.066], [.0092, .05], [.0092, .062]].map(([r, y]) => new THREE.Vector2(r, y));   // rounded cap at the head
    const c = new THREE.Mesh(new THREE.LatheGeometry(prof, 24), body); c.rotation.z = Math.PI / 2; cig.add(c);
    const band = (() => { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 32; const x = cv.getContext('2d'); x.fillStyle = '#9c1b16'; x.fillRect(0, 0, 256, 32); x.fillStyle = '#d8b25a'; x.fillRect(0, 0, 256, 5); x.fillRect(0, 27, 256, 5);
      x.fillStyle = '#e8c870'; x.font = '700 15px Georgia, serif'; x.textAlign = 'center'; x.fillText('KAZAAR · RESERVA', 128, 21); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; })();
    const b = new THREE.Mesh(new THREE.CylinderGeometry(.0096, .0096, .012, 24, 1, true), new THREE.MeshStandardMaterial({ map: band, roughness: .35, metalness: .3, envMap: env })); b.rotation.z = Math.PI / 2; b.position.x = .05; cig.add(b);
    const ashC = new THREE.Mesh(new THREE.CylinderGeometry(.009, .0092, .018, 20), new THREE.MeshStandardMaterial({ color: '#9c968e', roughness: 1 })); ashC.rotation.z = Math.PI / 2; ashC.position.x = -.083; cig.add(ashC);
    const ember = new THREE.Mesh(new THREE.CylinderGeometry(.0088, .0088, .002, 20), new THREE.MeshBasicMaterial({ color: '#ff5a1e', toneMapped: false })); ember.rotation.z = Math.PI / 2; ember.position.x = -.0745; cig.add(ember); }
  cig.updateMatrixWorld(true); const tipW = new THREE.Vector3(-.092, .004, 0).applyMatrix4(cig.matrixWorld);
  { const a = A.smoke.geometry.attributes.position; for (let i = 0; i < a.count; i++) a.setXYZ(i, tipW.x, tipW.y, tipW.z); a.needsUpdate = true; }
  A.smoke.visible = true;
  // two heavy crystal rocks glasses of gin with ice and a lime wheel (2026-12-02: a size up and more real: a thick solid base, thin walls that catch the room, a bright rim)
  const E2 = w.caseEnv || env;
  const glassM = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .03, metalness: 0, transparent: true, opacity: .14, envMap: E2, envMapIntensity: 2.4, depthWrite: false, side: THREE.DoubleSide });
  const baseM = new THREE.MeshStandardMaterial({ color: '#cfdcd9', roughness: .04, transparent: true, opacity: .16, envMap: E2, envMapIntensity: 1.1, depthWrite: false });
  const rimM = clearGlass(new THREE.MeshStandardMaterial({ transparent: true, depthWrite: false, envMap: E2 }), '#0a0c0d', .3, 1.6, .06);
  const ginM = new THREE.MeshStandardMaterial({ color: '#e9e6d6', roughness: .02, transparent: true, opacity: .08, envMap: E2, envMapIntensity: .6, depthWrite: false });
  const ice = new THREE.MeshStandardMaterial({ color: '#f4fbff', roughness: .06, transparent: true, opacity: .26, envMap: E2, envMapIntensity: 1.3, depthWrite: false });
  clearGlass(glassM, '#050607', .1, .6); clearGlass(baseM, '#0b0e0e', .16, .2, .14); clearGlass(ginM, '#0c0b07', .05, .12, .05); clearGlass(ice, '#0c1012', .12, .5, .14);   // (2026-12-20) clear, not milky
  const coasterM = new THREE.MeshStandardMaterial({ color: '#2b1c12', roughness: .55, envMap: E2, envMapIntensity: .3 });
  const surfM = clearGlass(new THREE.MeshStandardMaterial({ transparent: true, depthWrite: false, envMap: E2 }), '#0d0c08', .05, .16, .08);
  const limeR = new THREE.MeshStandardMaterial({ color: '#7fb23a', roughness: .5 }), limeF = new THREE.MeshStandardMaterial({ color: '#d8ec9a', roughness: .6 });
  for (const [gx, gz, ry] of [[.14, -.15, 0], [.05, .07, .5]]) {
    const g = new THREE.Group(); g.position.set(X + gx, Y, Z + gz); g.rotation.y = ry; g.scale.setScalar(1.15); root.add(g);
    const at = (geo, mat, y, ro = 0) => { const m = new THREE.Mesh(geo, mat); m.position.y = y; m.renderOrder = ro; g.add(m); return m; };
    at(new THREE.CylinderGeometry(.052, .052, .004, 40), coasterM, .002); const br = at(new THREE.TorusGeometry(.051, .0014, 6, 56), A.brass, .004); br.rotation.x = Math.PI / 2;
    at(new THREE.CylinderGeometry(.04, .041, .015, 48), baseM, .0115, 4);                                                   // the solid base
    at(lathe([[0, .019], [.0395, .019], [.0405, .098], [.0428, .098], [.042, .006], [.04, .004]], 48), glassM, .004, 6);    // walls, inside and out
    const rim = at(new THREE.TorusGeometry(.0416, .0011, 6, 64), rimM, .102, 7); rim.rotation.x = Math.PI / 2;
    at(new THREE.CylinderGeometry(.0388, .0388, .046, 40), ginM, .042, 5);
    const surf = at(new THREE.CircleGeometry(.0388, 40), surfM, .065, 5); surf.rotation.x = -Math.PI / 2;
    for (let k = 0; k < 3; k++) { const c = at(new RoundedBoxGeometry(.027, .027, .027, 3, .005), ice, .062 + k * .007, 5); c.position.x = Math.cos(k * 2.1) * .011; c.position.z = Math.sin(k * 2.1) * .011; c.rotation.set(k * .4, k, k * .3); }
    const lw = new THREE.Group(); lw.position.set(.03, .09, 0); lw.rotation.set(0, 0, 1.25); g.add(lw);   // a lime wheel slipped onto the rim
    const l1 = new THREE.Mesh(new THREE.CylinderGeometry(.021, .021, .005, 28), [limeR, limeF, limeF]); lw.add(l1); }
  // (2026-12-02, his call) his own work on the table instead: his ₹ bundles, Fork Yeah takeaway (burger, fries, a cup), two Kazaars
  const cvT = (w_, h_, draw) => { const c = document.createElement('canvas'); c.width = w_; c.height = h_; const x = c.getContext('2d'); draw(x, w_, h_); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData.redraw = () => { draw(x, w_, h_); t.needsUpdate = true; }; return t; };
  // -- currency: two banded stacks and a loose pair, his three designs on top (the same pictures as Hall 05's teller counter)
  { const g = new THREE.Group(); g.position.set(X + .5, Y, Z - .2); g.rotation.y = -.12; g.scale.setScalar(1.2); root.add(g);   // (2026-12-10, his call: the front-left corner of the table, bigger and crisper)
    const edgeT = cvT(512, 128, (x, w_, h_) => { for (let i = 0; i < h_; i += 1.4) { x.fillStyle = `hsl(${30 + Math.random() * 20},${18 + Math.random() * 16}%,${38 + Math.random() * 22}%)`; x.fillRect(0, i, w_, 1.4); }   // the edge: a hundred notes, one fine line each
      x.fillStyle = 'rgba(60,50,40,.08)'; for (let k = 0; k < 40; k++) x.fillRect(Math.random() * w_, 0, 1 + Math.random() * 2, h_); });
    const edgeM = new THREE.MeshStandardMaterial({ map: edgeT, roughness: .9 }), bandM = new THREE.MeshStandardMaterial({ color: '#efe3c2', roughness: .8 });
    const tops = [1, 2, 3].map(k => { const t = w.loader.load(`assets/wall/currency/bundle_${k}.jpg`); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.MeshStandardMaterial({ map: t, roughness: .5, envMap: env, envMapIntensity: .2 }); });
    const BW = .24, BH = .018, BD = .106, geo = new THREE.BoxGeometry(BW, BH, BD), bandG = new THREE.BoxGeometry(.03, BH + .0014, BD + .0014), BX = (337 / 768 - .5) * BW;   // (the picture's own paper band sits left of centre)
    const bandT = cvT(64, 256, (x, w_, h_) => { x.fillStyle = '#efe3c2'; x.fillRect(0, 0, w_, h_); x.fillStyle = 'rgba(120,90,40,.25)'; x.fillRect(0, 0, w_, 3); x.fillRect(0, h_ - 3, w_, 3); }), bandS = new THREE.MeshStandardMaterial({ map: bandT, roughness: .75 });
    const bundle = (k, x, y, z, ry) => { const b = new THREE.Group(); b.position.set(x, y, z); b.rotation.y = ry; g.add(b);
      for (let q = 0; q < 4; q++) { const sl = new THREE.Mesh(new THREE.BoxGeometry(BW, BH / 4, BD), q === 3 ? [edgeM, edgeM, tops[k], edgeM, edgeM, edgeM] : edgeM); sl.position.set((Math.random() - .5) * .003, BH / 8 + q * BH / 4, (Math.random() - .5) * .003); b.add(sl); }   // four slightly uneven layers of notes
      const band = new THREE.Mesh(bandG, [bandS, bandS, new THREE.MeshBasicMaterial({ visible: false }), bandS, bandS, bandS]); band.position.set(BX, BH / 2, 0); b.add(band); return b; };
    const b1 = bundle(0, 0, 0, 0, 0), b2 = bundle(1, .012, BH, .008, -.22);
  }
  // -- Fork Yeah takeaway, in the brand's teal, orange, purple and cream, the logo on every piece
  const FY = { teal: '#147d92', orange: '#f07c1f', purple: '#6a2b8f', red: '#dc1e3c', cream: '#fbf5e6' }, DISP = '"Bricolage Grotesque", Inter, sans-serif';
  const logo = new Image(), withLogo = []; logo.onload = () => withLogo.forEach(t => t.userData.redraw()); logo.src = 'assets/wall/forkyeah/logo.png';
  const fyFace = (w_, h_, base, lx, ly, ls) => { const t = cvT(w_, h_, (x, W, H) => { base(x, W, H); if (logo.complete && logo.naturalWidth) { const lh = H * ls, lw = lh * logo.naturalWidth / logo.naturalHeight; x.drawImage(logo, W * lx - lw / 2, H * ly - lh / 2, lw, lh); } }); withLogo.push(t); return t; };
  const card = (t, r = .55) => new THREE.MeshStandardMaterial({ map: t, roughness: r, envMap: env, envMapIntensity: .25 });
  const stripes = (x, W, H) => { x.fillStyle = FY.cream; x.fillRect(0, 0, W, H); x.fillStyle = FY.purple; x.fillRect(0, H * .72, W, H * .28); x.fillStyle = FY.orange; x.fillRect(0, H * .68, W, H * .04); x.fillStyle = FY.teal; x.fillRect(0, 0, W, H * .08); };
  // the burger, in an open clamshell
  { const g = new THREE.Group(); g.position.set(X - .34, Y, Z + .15); g.rotation.y = .25; g.scale.setScalar(1.4); root.add(g);
    const S2 = .14, H2 = .05, purpleM = new THREE.MeshStandardMaterial({ color: FY.purple, roughness: .6 }), inner = new THREE.MeshStandardMaterial({ color: FY.cream, roughness: .8 });
    const sideT = card(fyFace(512, 180, stripes, .5, .38, .5)), sideP = card(fyFace(512, 180, (x, W, H) => { x.fillStyle = FY.purple; x.fillRect(0, 0, W, H); x.fillStyle = FY.orange; x.fillRect(0, H * .86, W, H * .06); }, .5, .45, .6));
    const wall = (w_, x_, z_, ry, mat) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w_, H2, .003), [inner, inner, inner, inner, mat, inner]); m.position.set(x_, H2 / 2, z_); m.rotation.y = ry; g.add(m); };
    wall(S2, 0, -S2 / 2, Math.PI, sideT); wall(S2, 0, S2 / 2, 0, sideP); wall(S2, -S2 / 2, 0, -Math.PI / 2, sideP); wall(S2, S2 / 2, 0, Math.PI / 2, sideP);   // (the printed side faces the sofa)
    const fl = new THREE.Mesh(new THREE.BoxGeometry(S2, .003, S2), inner); fl.position.y = .0015; g.add(fl);
    const lid = new THREE.Group(); lid.position.set(0, H2, S2 / 2); lid.rotation.x = 2.05; g.add(lid);   // the lid swung open at the back, its top printed
    const topT = card(fyFace(512, 512, (x, W, H) => { x.fillStyle = FY.cream; x.fillRect(0, 0, W, H); x.fillStyle = FY.teal; x.fillRect(0, 0, W, H * .1); x.fillRect(0, H * .9, W, H * .1); }, .5, .5, .62));
    const lt = new THREE.Mesh(new THREE.BoxGeometry(S2, .003, S2), [purpleM, purpleM, inner, topT, purpleM, purpleM]); lt.position.set(0, 0, -S2 / 2); lid.add(lt);
    topT.map.center.set(.5, .5); topT.map.rotation = Math.PI;   // (2026-12-02: the logo the right way up as the lid stands open)
    for (const sx of [-1, 1]) { const lw = new THREE.Mesh(new THREE.BoxGeometry(.003, H2 * .7, S2), purpleM); lw.position.set(sx * S2 / 2, -H2 * .35, -S2 / 2); lid.add(lw); }
    const paper = new THREE.Mesh(new THREE.PlaneGeometry(.13, .13), new THREE.MeshStandardMaterial({ map: cvT(256, 256, (x, W, H) => { x.fillStyle = '#f4ead2'; x.fillRect(0, 0, W, H); x.fillStyle = 'rgba(240,124,31,.5)'; for (let i = 0; i < 9; i++) x.fillRect(0, i * 30, W, 8); }), roughness: .9, side: THREE.DoubleSide })); paper.rotation.set(-Math.PI / 2, 0, .4); paper.position.y = .0035; g.add(paper);
    const bun = new THREE.MeshStandardMaterial({ color: '#c98235', roughness: .55 }), bunIn = new THREE.MeshStandardMaterial({ color: '#efd6a4', roughness: .9 });
    const b = new THREE.Group(); b.position.y = .004; g.add(b);
    const lay = (geo, mat, y, sy = 1) => { const m = new THREE.Mesh(geo, mat); m.position.y = y; m.scale.y = sy; b.add(m); return m; };
    lay(new THREE.CylinderGeometry(.05, .047, .016, 40), bun, .008); lay(new THREE.CylinderGeometry(.049, .049, .002, 40), bunIn, .017);
    const lettuce = lay(new THREE.CylinderGeometry(.056, .054, .005, 48, 1), new THREE.MeshStandardMaterial({ color: '#6fae3a', roughness: .6 }), .02);
    { const p = lettuce.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), r = Math.hypot(x, z); if (r > .05) p.setY(i, p.getY(i) + Math.sin(a * 9) * .003); } lettuce.geometry.computeVertexNormals(); }
    lay(new THREE.CylinderGeometry(.051, .05, .017, 40), new THREE.MeshStandardMaterial({ color: '#4a2716', roughness: .85 }), .032);   // the patty
    const cheese = lay(new THREE.BoxGeometry(.09, .003, .09), new THREE.MeshStandardMaterial({ color: '#f2b51d', roughness: .45 }), .042); cheese.rotation.y = .5;
    for (const [tx, tz] of [[-.018, .008], [.02, -.006]]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(.026, .026, .005, 28), new THREE.MeshStandardMaterial({ color: '#d7322a', roughness: .4 })); t.position.set(tx, .046, tz); b.add(t); }
    const top = lay(new THREE.SphereGeometry(.052, 40, 18, 0, Math.PI * 2, 0, Math.PI / 2), bun, .049, .62);
    const seed = new THREE.InstancedMesh(new THREE.SphereGeometry(.0024, 6, 4), new THREE.MeshStandardMaterial({ color: '#f3e6c4', roughness: .6 }), 36), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), Sc = new THREE.Vector3(1, .45, .7);
    for (let i = 0; i < 36; i++) { const th = Math.random() * 6.28, ph = Math.acos(1 - Math.random() * .75), n = new THREE.Vector3(Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th));
      Q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n); seed.setMatrixAt(i, M.compose(V.set(n.x * .052, .049 + n.y * .052 * .62, n.z * .052), Q, Sc)); }
    b.add(seed); }
  // -- two Kazaars: one beside the bundles, one a little behind, turned to show its other side
  if (kazaar) for (const [kx, kz, ry] of [[.32, -.06, Math.PI], [.22, .16, Math.PI + .9]]) { const k = kazaar.clone(); fit(k, .4); const kb = new THREE.Box3().setFromObject(k); k.position.set(X + kx, Y - kb.min.y, Z + kz); k.rotation.y = ry; root.add(k); w.compileOnly([k]); }
  // (2026-12-02) Misty Matches, open; a stack of art books at the back corner with a brass bowl of limes
  if (matches) { const m = matches.clone(); m.scale.setScalar(1.75); m.rotation.y = Math.PI + .12; m.position.set(X - .14, Y, Z - .08); root.add(m); w.compileOnly([m]); }
  { const cols = [['#1d2a2a', '#c9b58a'], ['#7a1f1a', '#e8dcc4'], ['#e9e2d4', '#1a1a1a']], g = new THREE.Group(); g.position.set(X + .52, Y, Z + .19); g.rotation.y = .12; root.add(g); let y = 0;
    const pg = new THREE.MeshStandardMaterial({ color: '#f1ebdf', roughness: .95 });
    cols.forEach(([cover, spine], i) => { const w_ = .3 - i * .04, d_ = .23 - i * .03, h_ = .028 - i * .004, cm = new THREE.MeshStandardMaterial({ color: cover, roughness: .7 }), sm = new THREE.MeshStandardMaterial({ color: spine, roughness: .6 });
      const b = new THREE.Mesh(new RoundedBoxGeometry(w_, h_, d_, 2, .003), [pg, cm, cm, cm, sm, pg]); b.position.set(0, y + h_ / 2, 0); b.rotation.y = (i - 1) * .1; g.add(b); y += h_; });
    const bowl = new THREE.Mesh(lathe([[0, 0], [.03, 0], [.05, .01], [.07, .045], [.066, .046], [.046, .012], [0, .006]], 40), A.brass); bowl.position.set(0, y, 0); g.add(bowl);
    const limeM = new THREE.MeshStandardMaterial({ color: '#7fae3a', roughness: .45 }); for (const [lx, lz] of [[-.018, .008], [.02, -.01], [0, .022]]) { const l = new THREE.Mesh(new THREE.SphereGeometry(.024, 20, 14), limeM); l.scale.set(1, .88, 1.15); l.position.set(lx, y + .03, lz); g.add(l); } }
  { const E3 = w.caseEnv || env, items = root.children.slice(n0), box = new THREE.Box3(), sz = new THREE.Vector3(), c = new THREE.Vector3();   // (2026-12-02) like the products in the halls
    for (const it of items) { it.traverse(o => { if (!o.isMesh) return; for (const m of [].concat(o.material)) if (m && m.isMeshStandardMaterial && !m.envMap) { m.envMap = E3; m.envMapIntensity = m.metalness > .5 ? 1.1 : m.roughness > .7 ? .35 : .6; m.needsUpdate = true; } });
      box.setFromObject(it); box.getSize(sz); box.getCenter(c); if (sz.y < .004 || sz.x > .6) continue;
      const sh = w.shadowMesh('contact', sz.x * 1.25 + .03, sz.z * 1.25 + .03, .55); sh.rotation.x = -Math.PI / 2; sh.position.set(c.x, Y + .0012, c.z); sh.renderOrder = 1; root.add(sh); }
    livedIn(w, root, X, Y, Z, [[.14, -.15], [.05, .07]]); w.compileOnly(root.children.slice(n0)); }
  // the bar's shelves: big bottles, well spaced: Kazaar between dark whisky decanters, tall amber bottles and pairs of crystal glasses (one instanced draw per kind)
  const spots = { kz: [], dec: [], tall: [], gl: [] };
  for (const sh of bar.shelves) { let k = 0; for (let z = sh.za; z <= sh.zb; z += .5, k++) spots[['kz', 'dec', 'gl', 'tall'][(k + sh.y * 3 | 0) % 4]].push([sh.x, sh.y, z]); }
  const inst = (geo, mat, list, s = 1, ro = 0) => { if (!list.length) return; const im = new THREE.InstancedMesh(geo, mat, list.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(s, s, s);
    list.forEach(([x, y, z], i) => { Q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.random() * 6.28); im.setMatrixAt(i, M.compose(V.set(x, y, z), Q, S)); }); im.instanceMatrix.needsUpdate = true; im.renderOrder = ro; root.add(im); w.compileOnly([im]); };
  const amberGlass = new THREE.MeshStandardMaterial({ color: '#c97a2c', roughness: .05, transparent: true, opacity: .55, envMap: env, envMapIntensity: 2.2, depthWrite: false });
  const greenGlass = new THREE.MeshStandardMaterial({ color: '#203a24', roughness: .08, transparent: true, opacity: .8, envMap: env, envMapIntensity: 2 });
  inst(lathe([[0, 0], [.075, 0], [.08, .02], [.08, .17], [.05, .21], [.022, .24], [.022, .27], [.04, .28], [.04, .31], [0, .32]], 10), amberGlass, spots.dec, 1, 5);
  inst(lathe([[0, 0], [.04, 0], [.042, .02], [.042, .3], [.03, .34], [.014, .38], [.014, .44], [0, .44]], 24), greenGlass, spots.tall);
  const glPos = []; spots.gl.forEach(([x, y, z]) => { glPos.push([x, y, z - .07], [x, y, z + .07]); });
  inst(lathe([[0, 0], [.035, 0], [.035, .006], [.006, .012], [.004, .08], [.04, .1], [.045, .14], [.042, .17], [0, .1]], 24), crystal, glPos, 1, 5);
  if (kazaar) { const parts = []; kazaar.updateMatrixWorld(true); const kb = new THREE.Box3().setFromObject(kazaar), s = .44 / (kb.max.y - kb.min.y), inv = new THREE.Matrix4().copy(kazaar.matrixWorld).invert();
    kazaar.traverse(o => { if (o.isMesh) parts.push({ geo: o.geometry, mat: o.material, local: new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld) }); });
    const list = [...spots.kz.map(([x, y, z]) => [x, y - kb.min.y * s, z, Math.PI / 2]), [bar.counter.x, bar.counter.y - kb.min.y * s * .8, bar.counter.za + 1.2, Math.PI / 2 + .5]];
    const M = new THREE.Matrix4(), T = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3();
    for (const p of parts) { const im = new THREE.InstancedMesh(p.geo, p.mat, list.length);
      list.forEach(([x, y, z, ry], i) => { const sc = i === list.length - 1 ? s * .8 : s; Q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry); T.compose(V.set(x, y, z), Q, new THREE.Vector3(sc, sc, sc)); im.setMatrixAt(i, M.multiplyMatrices(T, p.local)); });
      im.instanceMatrix.needsUpdate = true; im.frustumCulled = false; root.add(im); w.compileOnly([im]); await new Promise(r => setTimeout(r, 20)); } }
  // a shaker and two coupes on the counter
  { const c = bar.counter, cx = c.x, cy = c.y; const sh = new THREE.Mesh(lathe([[0, 0], [.04, 0], [.042, .14], [.03, .17], [.03, .2], [.012, .22], [0, .23]], 32), A.brass); sh.position.set(cx + .1, cy, c.za + 2.2); root.add(sh);
    for (const dz of [2.45, 2.6]) { const cp = new THREE.Mesh(lathe([[0, 0], [.04, 0], [.04, .004], [.005, .01], [.004, .1], [.06, .12], [.065, .15], [.06, .155], [0, .12]], 32), crystal); cp.position.set(cx + .05, cy, c.za + dz); cp.renderOrder = 5; root.add(cp); } }
}
