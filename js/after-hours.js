/* =========================================================
   AFTER HOURS (2026-11-30, his brief; rebuilt 2026-12-26 with his 20 points): the back room as a private music lounge.
   Walnut slat walls, a bar with lit stone behind it, a DJ corner you can stand at, people dancing, his music video on the
   big screen over a fire, a velvet sofa (the last seat of the visit), his castle as an art piece.
   Room frame (world): x -8..8 (from the door, +x is LEFT), z R0..R0+L (the TV wall is at the far end).
   lounge-room.js: the room and what moves in it; lounge-light.js: the light that moves; lounge-people.js: the dancers;
   lounge-real.js: how every surface answers that light. Here: the screen, and his own things on the table.
   Everything is built in the background after Enter, before you can reach the room. No lights are added.
   ========================================================= */
import * as THREE from 'three';
import { DEVICE, setVol, getVol, VOL_FIXED } from './device.js';
import { answers, loungeReal, clearGlass, livedIn, roomU } from './lounge-real.js';
import { buildRoom, glassPiece, smokeLine, kazaars, onTheWalls, Z1, FIRE_Z } from './lounge-room.js';
import { tumblers, limePicture } from './lounge-table.js';
import { fuse } from './fuse.js';
import { BEAMS } from './lounge-light.js';
import { Decks } from './lounge-decks.js';
import { crowd } from './lounge-crowd.js';
import { bundleTexture } from './bank-hall.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export function buildAfterHours(w, { R0, L }) {
  const root = new THREE.Group(); root.name = 'after_hours'; w.makeCaseEnvNow(); const env = w.caseEnv;
  const brass = new THREE.MeshStandardMaterial({ color: '#c8963e', roughness: .28, metalness: 1, envMap: env, envMapIntensity: 1.1 }), black = new THREE.MeshStandardMaterial({ color: '#0d0c0b', roughness: .45, envMap: env, envMapIntensity: .3 });
  const add = (geo, mat, x, y, z, ry = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.y = ry; root.add(m); return m; };
  // ---- the TV: his music video, a thin black bezel, its colour washing the wall behind it
  const tv = { video: null, tex: null, glow: null, col: new THREE.Color('#ff7a3a') };
  { const SW = 4.0, SH = SW * 9 / 16, Y = 2.55, Z = Z1 - .14;
    add(new RoundedBoxGeometry(SW + .05, SH + .05, .05, 2, .008), black, 0, Y, Z + .024);
    const v = tv.video = document.createElement('video'); v.loop = true; v.muted = true; v.playsInline = true; v.crossOrigin = 'anonymous'; v.preload = 'none';
    v.src = DEVICE.mobile ? 'assets/video/afterhours_480.mp4' : 'assets/video/afterhours_720.mp4';
    const vt = tv.tex = new THREE.VideoTexture(v); vt.colorSpace = THREE.SRGBColorSpace; vt.minFilter = THREE.LinearFilter; vt.generateMipmaps = false;
    tv.screen = add(new THREE.PlaneGeometry(SW, SH), new THREE.MeshBasicMaterial({ map: vt, color: new THREE.Color(0, 0, 0), toneMapped: false, fog: false }), 0, Y, Z - .006, Math.PI);
    tv.glow = add(new THREE.PlaneGeometry(SW * 1.9, SH * 2.0), new THREE.MeshBasicMaterial({ map: w.softTex(), color: '#ff7a3a', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false }), 0, Y, Z1 - .078, Math.PI); tv.glow.renderOrder = 2;
    const sc = document.createElement('canvas'); sc.width = 8; sc.height = 5; tv.sx = sc.getContext('2d', { willReadFrequently: true }); tv.st = 0; }
  const real = w.lounge = loungeReal(w, tv, { TZ: Z1 - .16, FZ: FIRE_Z }), S = real.U;
  const table = { x: 0, z: 26.5, y: .6, w: 1.5, d: .72 }, A = { root, tv, real, table, brass, env }, decks = A.decks = w.decks = new Decks(w, A, S);

  w.scene.add(root); w.backroom.group.updateMatrixWorld(true); w.backroom.group.attach(root);
  root.visible = false;   // (shown by furnishAfterHours once all of it is in)

  // ---- the TV plays only while you're in the room; its colour washes the wall and the floor
  const TVPOS = new THREE.Vector3(0, 2.55, Z1 - .14);
  const tick = (t, dt) => {
    const v = tv.video, near = w.camera.position.distanceTo(TVPOS) < 24 && w.zoneVis?.('backroom') !== false, here = (w.place === 'backroom' || near) && !document.body.classList.contains('case-open');
    if (here && v.paused && !tv.rest) { if (v.preload === 'none') { v.preload = 'auto'; v.load(); } v.play().catch(() => { tv.blocked = true; v.muted = true; v.play().catch(() => {});   // (no sound allowed yet: play silently, and give it its sound at the next tap or click)
      const wake = () => { tv.blocked = false; v.muted = false; v.play().catch(() => {}); removeEventListener('pointerdown', wake); removeEventListener('keydown', wake); }; addEventListener('pointerdown', wake); addEventListener('keydown', wake); }); }
    else if ((!here || tv.rest) && !v.paused && getVol(v) < .01) v.pause();   // (resting: a cover or another video is on the screen)
    const vs = tv.shown || v;   // (2026-12-10) walking out it fades away first, never a hard stop
    const on = here && vs.readyState >= 2 ? 1 : 0;
    tv.lit = THREE.MathUtils.lerp(tv.lit || 0, on, 1 - Math.exp(-dt * 2)); tv.screen.material.color.setScalar(tv.lit * (decks.dip ?? 1));
    // (2026-11-30, his call) the song plays even with the museum's sound off: heard from the door, fuller as you walk in
    const dist = w.camera.position.distanceTo(TVPOS), pres = w.roomPresence ? w.roomPresence('backroom') : 1, want = here ? THREE.MathUtils.clamp(1.15 - (dist - 5) / 16, 0, 1) * (.18 + .82 * pres) : 0;   // (2026-12-10) a hint from the Rotunda, swelling as you walk in
    decks.tick(dt, { here, want, t });   // (2026-12-26) which song is heard, from the decks; the video's own sound steps back while a record plays
    if (!tv.blocked) v.muted = false; { const to = want * decks.vGain; let vv = THREE.MathUtils.clamp(getVol(v) + (to - getVol(v)) * (1 - Math.exp(-dt * (decks.land || decks.moment?.since < .4 ? 60 : decks.vGain < 1 || tv.back > 0 ? 4 : 1.2))), 0, 1); tv.back = decks.vGain < 1 ? 2 : Math.max(0, (tv.back || 0) - dt); if ((!here || decks.vGain <= 0) && vv < .02) vv = 0; setVol(v, vv); }   // (iPhone/iPad: through a gain)
    const dk = (!v.paused && getVol(v) > .05) || decks.loud > .05; if (dk !== tv.ducked) { tv.ducked = dk; w.ui.duck?.(dk); }
    if (on && t - tv.st > 1.2) { tv.st = t; try { tv.sx.drawImage(vs, 0, 0, 8, 5); const d = tv.sx.getImageData(0, 0, 8, 5).data; let r = 0, g = 0, b = 0; for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; } const n = d.length / 4 * 255; tv.col.setRGB(r / n, g / n, b / n, THREE.SRGBColorSpace); } catch (e) {} }
    const k = 1 - Math.exp(-dt * 1.2); tv.glow.material.color.lerp(tv.col, k); tv.glow.material.opacity += (on * .30 - tv.glow.material.opacity) * k;
    if (!root.visible) return;
    // the room follows the song: the lamp, the mirror ball, the beams, the fire, and everyone in it
    S.uDim.value += ((w._dim?.backroom ?? 1) * (1 - .24 * decks.hold) - S.uDim.value) * (1 - Math.exp(-dt * 4)); S.uBeat.value += (on * decks.kick * (1 - .8 * decks.hold) - S.uBeat.value) * (1 - Math.exp(-dt * 16)); decks.lights(dt, t, BEAMS);
    if (A.crowd && w.zoneVis?.('backroom') !== false) A.crowd.tick(Math.min(dt, .05), { beat: decks.beat, dance: decks.dance, song: decks.song, energy: .55 + .6 * decks.full, look: decks.look, hold: decks.hold, drop: decks.drop, party: decks.moment, eye: w.camera.position });
    if (decks.now && !decks.sw && w.journey && here && (w.atSeat || (!w.atDecks && pres < .02))) decks.pick(0, true);   // sitting down on the sofa (or leaving) brings the music video back
    real.tick(dt, .35 + .5 * S.uBeat.value);
  };
  (w.tickers ||= []).push(tick);
  return A;
}

/* (2026-12-27) every picture in the room goes to the graphics card one by one while you stand still, and the cover buttons are made: on a strong card the
   first step through the door used to send 40 MB of them in a single frame */
async function settle(w, root) {
  const r = w.renderer, T = new Set(), add = t => { if (t?.isTexture && t.image && !t.isVideoTexture && !t.isDataTexture && !t.isRenderTargetTexture && !t.userData.under) T.add(t); };
  root.traverse(o => { for (const m of [o.material].flat()) if (m) { for (const v of Object.values(m)) add(v); for (const u of Object.values(m.uniforms || {})) add(u?.value); } });
  let n = 0; for (const t of T) { const p = r.properties.get(t); if (p.__webglTexture && p.__version === t.version) continue; await w.whenStill(); try { r.initTexture(t); n++; } catch (e) {} await new Promise(res => setTimeout(res, 40)); }
  await w.whenStill(); w.ui.deckRow?.(); w.loungeSettled = n + 1;
}

/* the room (tools/lounge) and his own things on the table: in the background, before anyone can walk in */
export async function furnishAfterHours(w, A, kazaar, matches) {
  const { root, table } = A, env = A.env;
  const fit = (o, h) => { const b = new THREE.Box3().setFromObject(o), s = h / Math.max(.001, b.max.y - b.min.y); o.scale.multiplyScalar(s); return o; };
  // on the table, laid out so all of it reads from the sofa: his work (Kazaar, Misty Matches, his ₹ bundles, Fork Yeah takeaway) with two tumblers of gin and a stack of books
  const X = table.x, Z = table.z, Y = table.y;
  const n0 = root.children.length;   // (everything after this is on the table)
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
    { const g = new THREE.CylinderGeometry(.0089, .0092, .0185, 26, 12), p = g.attributes.position, col = [], v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const a = Math.atan2(v.z, v.x), r = Math.hypot(v.x, v.z), ring = Math.sin(v.y * 2600 + Math.sin(a * 3) * .9), n = Math.sin(a * 7 + v.y * 900) * Math.sin(a * 13 - v.y * 1700), end = v.y > .0088, k = r > .001 ? 1 + ring * .018 + n * .030 - (end ? .13 : 0) : 1; p.setXYZ(i, v.x * k, v.y + (r < .001 && end ? .0016 : 0) + n * .0002, v.z * k); const t = .20 + .13 * ring + .10 * n + (end ? -.05 : 0) - (v.y < -.0085 ? .16 : 0); col.push(t * 1.04, t, t * .95); }
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); const ashC = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })); ashC.rotation.z = Math.PI / 2; ashC.position.x = -.0835; cig.add(ashC); }   // the ash: grey rings, rough, darker where it still burns
    const ember = new THREE.Mesh(new THREE.CylinderGeometry(.0088, .0088, .002, 20), new THREE.MeshBasicMaterial({ color: '#ff5a1e', toneMapped: false })); ember.rotation.z = Math.PI / 2; ember.position.x = -.0745; cig.add(ember); }
  cig.updateMatrixWorld(true); const tipW = new THREE.Vector3(-.092, .004, 0).applyMatrix4(cig.matrixWorld);
  smokeLine(w, root, tipW);
  // (2026-12-26) two cut crystal tumblers of gin (lounge-table.js), each on a leather coaster with a brass edge, a wheel of lime on the rim
  const E2 = w.caseEnv || env, coasterM = new THREE.MeshStandardMaterial({ color: '#1c120c', roughness: .62 }), limeT = limePicture(), limeR = new THREE.MeshStandardMaterial({ color: '#5d8a22', roughness: .5 }), limeF = new THREE.MeshStandardMaterial({ map: limeT, roughness: .42, envMap: E2, envMapIntensity: .3 });
  const GL = [[.14, -.15, 0, 1.12], [.05, .07, .5, 1.12]]; tumblers(w, root, GL, table);
  for (const [gx, gz, ry, k] of GL) { const g = new THREE.Group(); g.position.set(X + gx, Y, Z + gz); g.rotation.y = ry; root.add(g);
    const co = new THREE.Mesh(new THREE.CylinderGeometry(.055, .055, .005, 56), coasterM); co.position.y = .0025; g.add(co); const br = new THREE.Mesh(new THREE.TorusGeometry(.0545, .0013, 6, 64), A.brass); br.rotation.x = Math.PI / 2; br.position.y = .0048; g.add(br);
    const lw = new THREE.Mesh(new THREE.CylinderGeometry(.0205, .0205, .0045, 36), [limeR, limeF, limeF]); lw.position.set(.0425 * k, .0062 + .0955 * k, 0); lw.rotation.set(0, .5, 1.36); g.add(lw); }
  // (2026-12-02, his call) his own work on the table instead: his ₹ bundles, Fork Yeah takeaway (burger, fries, a cup), two Kazaars
  const cvT = (w_, h_, draw) => { const c = document.createElement('canvas'); c.width = w_; c.height = h_; const x = c.getContext('2d'); draw(x, w_, h_); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData.redraw = () => { draw(x, w_, h_); t.needsUpdate = true; }; return t; };
  // -- currency: two banded stacks and a loose pair, his three designs on top (the same pictures as Hall 05's teller counter)
  { const g = new THREE.Group(); g.position.set(X + .5, Y, Z - .2); g.rotation.y = -.12; g.scale.setScalar(1.2); root.add(g);   // (2026-12-10, his call: the front-left corner of the table, bigger and crisper)
    const edgeT = cvT(512, 128, (x, w_, h_) => { for (let i = 0; i < h_; i += 1.4) { x.fillStyle = `hsl(${30 + Math.random() * 20},${18 + Math.random() * 16}%,${38 + Math.random() * 22}%)`; x.fillRect(0, i, w_, 1.4); }   // the edge: a hundred notes, one fine line each
      x.fillStyle = 'rgba(60,50,40,.08)'; for (let k = 0; k < 40; k++) x.fillRect(Math.random() * w_, 0, 1 + Math.random() * 2, h_); });
    const edgeM = new THREE.MeshStandardMaterial({ map: edgeT, roughness: .9 }), bandM = new THREE.MeshStandardMaterial({ color: '#efe3c2', roughness: .8 });
    const tops = [1, 2, 3].map(k => { return new THREE.MeshStandardMaterial({ map: bundleTexture(w, k), roughness: .5, envMap: env, envMapIntensity: .2 }); });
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
  if (kazaar) for (const [kx, kz, ry] of [[.32, -.06, Math.PI + .21], [.22, .16, Math.PI + .9]]) { const k = kazaar.clone(); fit(k, .4); const kb = new THREE.Box3().setFromObject(k); k.position.set(X + kx, Y - kb.min.y, Z + kz); k.rotation.y = ry; root.add(k); w.compileOnly([k]); }
  // (2026-12-02) Misty Matches, open; a stack of art books at the back corner with a brass bowl of limes
  if (matches) { const m = matches.clone(); m.scale.setScalar(1.75); m.rotation.y = Math.PI + .12; m.position.set(X - .14, Y, Z - .08); root.add(m); w.compileOnly([m]); }
  { const g = new THREE.Group(); g.position.set(X + .50, Y, Z + .17); g.rotation.y = .10; root.add(g); let y = 0;   // (2026-12-26) two cloth-bound books, and on top his own: Down to Earth
    const pg = new THREE.MeshStandardMaterial({ color: '#d8cfbe', roughness: .95 }), M = c => new THREE.MeshStandardMaterial({ color: c, roughness: .72 });
    [['#17211f', .30, .032, .235, -.05], ['#4d1512', .262, .026, .205, .07], ['#0a1322', .176, .021, .248, -.16]].forEach(([c, w_, h_, d_, ry]) => { const cm = M(c), bk = new THREE.Group(); bk.position.y = y; bk.rotation.y = ry; g.add(bk); y += h_;
      const at = (geo, m, x, yy, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, yy, z); bk.add(o); return o; }; at(new RoundedBoxGeometry(w_, .0028, d_, 2, .0011), cm, 0, .0014, 0); at(new RoundedBoxGeometry(w_, .0028, d_, 2, .0011), cm, 0, h_ - .0014, 0); at(new RoundedBoxGeometry(.0036, h_, d_, 2, .0015), cm, w_ / 2 - .0018, h_ / 2, 0); at(new THREE.BoxGeometry(w_ - .010, h_ - .0052, d_ - .010), pg, .0016, h_ / 2, 0);
      if (w_ < .2) { const u = 'assets/editorial/nasa/p00.jpg', t = w.under(w.loader.load(u), u); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const cv = at(new THREE.PlaneGeometry(w_ - .001, d_ - .001).rotateX(-Math.PI / 2).rotateY(Math.PI), new THREE.MeshStandardMaterial({ map: t, roughness: .95, envMapIntensity: .2 }), 0, h_ + .0003, 0); cv.renderOrder = 0; } });
    const bg = new THREE.Group(); bg.position.set(X - .075, Y, Z + .245); root.add(bg); const bowl = new THREE.Mesh(lathe([[0, 0], [.03, 0], [.05, .01], [.07, .045], [.066, .046], [.046, .012], [0, .006]], 48), A.brass); bg.add(bowl);
    const limeM = new THREE.MeshStandardMaterial({ color: '#4d7a1c', roughness: .58 }); for (const [lx, lz, a] of [[-.020, .006, .3], [.021, -.012, 1.4], [.004, .026, 2.2]]) { const l = new THREE.Mesh(new THREE.SphereGeometry(.0235, 28, 20), limeM), p = l.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), k = Math.pow(Math.abs(x) / .0235, 7); p.setX(i, x * (1.10 + .16 * k)); } l.geometry.computeVertexNormals(); l.rotation.set(0, a, .15); l.position.set(lx, .030, lz); bg.add(l); } }
  { const E3 = w.caseEnv || env, items = root.children.slice(n0), box = new THREE.Box3(), sz = new THREE.Vector3(), c = new THREE.Vector3();   // (2026-12-02) like the products in the halls
    for (const it of items) { if (it.isInstancedMesh) continue; it.traverse(o => { if (!o.isMesh) return; for (const m of [].concat(o.material)) if (m && m.isMeshStandardMaterial && !m.envMap) { m.envMap = E3; m.envMapIntensity = m.metalness > .5 ? 1.1 : m.roughness > .7 ? .35 : .6; m.needsUpdate = true; } });
      box.setFromObject(it); box.getSize(sz); box.getCenter(c); if (sz.y < .004 || sz.x > .6) continue;
      const sh = w.shadowMesh('contact', sz.x * 1.25 + .03, sz.z * 1.25 + .03, .55); sh.rotation.x = -Math.PI / 2; sh.position.set(c.x, Y + .0012, c.z); sh.renderOrder = 1; root.add(sh); }
    fuse(root, root.children.slice(n0), { env: E3, patch: m => answers(m) });   // (217 draws become about 25; each thing keeps its own finish)
    livedIn(w, root, X, Y, Z, GL); w.compileOnly(root.children.slice(n0)); }
  // the room itself, once you are in and the nearer halls have had their turn on the line (at once if you head straight here)
  await w.afterEntry(); { const t0 = performance.now(); while (performance.now() - t0 < 6000 && w.travelTo !== 'backroom' && w.place !== 'backroom') await new Promise(r => setTimeout(r, 300)); }
  const room = buildRoom(w, root), people = crowd(w, root, roomU(), w.lounge.L).catch(e => console.warn('[NavGod] crowd', e)); A.room = await room; if (kazaar) kazaars(w, root, kazaar); glassPiece(w, root);
  try { await A.decks.build(root, A.room.parts.lg_deck); await onTheWalls(w, root, A.decks); } catch (e) { console.warn('[NavGod] decks', e); } A.crowd = await people;
  try { await w.compileQuiet(root); await Promise.all([A.crowd?.ready(), A.real.ready()]); } catch (e) { console.warn('lounge', e); } root.visible = true; w.loungeReady = true; settle(w, root).catch(e => console.warn('lounge', e));
  w.scene.traverse(o => { if (/^backroom_(shell|floor)/.test(o.name)) o.visible = false; });   // the bare room it stood in until now
}
