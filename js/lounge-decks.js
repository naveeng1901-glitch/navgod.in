/* (2026-12-26, his ask) The decks in After Hours, to stand at and play: pick a record from the crate and it goes on (the needle drops, the old song fades into the new one),
   turn a record by hand, push a slider, hold the big button and let go. The dancers, the lamp, the mirror ball, the beams and the fire all follow the song that is really heard:
   its beats were measured from the recording (lounge-beats.js) and are read off the song's own clock, so turning the record moves the room.
   No sound is added: only the songs. A song is fetched only when it is picked. The booth itself was modelled and lit in Blender (tools/lounge/dj.py). */
import * as THREE from 'three';
import { DEVICE, setVol, getVol, bassCut, audioCtx } from './device.js';
import { Drop } from './lounge-drop.js';
import { roomShader } from './lounge-real.js';
import { beatAt, fullAt, bpmOf } from './lounge-beats.js';
import { listen } from './lounge-listen.js';
import { TRUE_COLOUR } from './true-colour.js';
import { RECORDS } from './bank-hall.js';
import { MORE } from './lounge-more.js';

const HOW = { '01': 'jump', '03': 'groove', '04': 'club', '05': 'drift' };
export const SONGS = [{ key: 'video', title: 'Butterfly Effect', artist: 'Travis Scott', sleeve: 'assets/lounge/cover_video.jpg', dance: 'bounce' },
  ...RECORDS.map(r => ({ key: 'rec_' + r.file, file: r.file, sleeve: `assets/wall/albums/sleeve_${r.file}.jpg`, pic: `assets/wall/albums/${r.file}.jpg`, title: r.title, artist: r.artist, song: r.song, dance: HOW[r.file] || 'groove' })),
  { key: 'meghalaya', title: 'Praying Mantis', artist: 'Reble', song: 'assets/music/meghalaya.mp3', start: 26, sleeve: 'assets/lounge/cover_meghalaya.jpg', pic: 'assets/lounge/cover_meghalaya.jpg', dance: 'heavy' },
  // (2026-12-27, his two) one brings its own music video to the big screen, the other its cover; fetched only when picked
  { key: 'bout', title: 'Bout That Life', artist: 'The Siege, Mr. Doss', film: true, song: DEVICE.mobile ? 'assets/video/bout_480.mp4' : 'assets/video/bout_720.mp4', sleeve: 'assets/lounge/cover_bout.jpg', dance: 'groove' },
  { key: 'cbsc', title: 'CBSC', artist: 'The Siege', song: 'assets/music/cbsc.m4a', sleeve: 'assets/lounge/cover_cbsc.jpg', pic: 'assets/lounge/cover_cbsc.jpg', dance: 'bounce' },
  ...MORE];      // (songs added later: tools/lounge/addsong.py)
const ROWS = Math.max(4, Math.ceil((SONGS.length + SONGS.filter(s => s.file).length) / 3));      // the sheet of covers grows with them
/* how the room's light moves for each kind of dancing: all of it warm, none of it flashing */
const MOOD = { bounce: { lamp: 1.5, spot: .80, beam: .50, spin: .11, sweep: 1 }, jump: { lamp: 1.35, spot: 1.0, beam: .75, spin: .16, sweep: 1.7 }, club: { lamp: 1.2, spot: 1.15, beam: .95, spin: .20, sweep: 2.2 },
  groove: { lamp: 1.6, spot: .90, beam: .35, spin: .09, sweep: .8 }, heavy: { lamp: 1.45, spot: .60, beam: .60, spin: .08, sweep: .6 }, drift: { lamp: 1.25, spot: .42, beam: .18, spin: .045, sweep: .35 } };

const C = [4.9, 18.2], RY = THREE.MathUtils.degToRad(125), TOP = .98, PLAT = [-.504, .400], PZ = .157, REC_Y = 1.0847 + .0172, REC_R = .1505, SPR = 60 / (100 / 3), EYE = [0, 1.74, 1.0];   // the booth's frame: x = the DJ's right, z = towards the DJ
const ARM0 = -.6074, ARM1 = -1.0105, cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, ez = t => { t = cl(t); return t * t * (3 - 2 * t); }, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const YA = new THREE.Vector3(0, 1, 0), XA = new THREE.Vector3(1, 0, 0);

export class Decks {
  constructor(w, A, S) {
    Object.assign(this, { w, A, S, songs: SONGS, now: 0, side: 0, on: [0, 1], pos: [0, 0], ang: [.4, 1.9], spin: [1, 0], arm: [1, 0], lift: [0, 0], rate: [0, 0], sw: null, film: null, dip: 1, open: 0, wantOpen: 0, hot: -1, held: null, hold: 0, drop: 0, look: 0, cross: -1, still: 0, beat: 0, slip: 0, raw: 0, full: .5, dance: 'bounce', mood: { ...MOOD.bounce }, sweep: 0, audio: {}, vol: 1 });
    this.ray = new THREE.Ray(); this.inv = new THREE.Matrix4(); this.v = new THREE.Vector3(); this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.q2 = new THREE.Quaternion(); this.dirty = true;
  }

  /* what is drawn here: the eight covers in the crate and the two records. Everything else is part of the baked booth */
  async build(root, parts) {
    const w = this.w, g = this.g = new THREE.Group(); g.position.set(C[0], 0, C[1]); g.rotation.y = RY; g.userData.keep = true; g.name = 'decks'; root.add(g); this.parts = parts?.userData.byName || {};
    this.base = {}; for (const [k, o] of Object.entries(this.parts)) this.base[k] = { p: o.position.clone(), q: o.quaternion.clone() };
    const img = u => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = u; }), n = SONGS.length;
    try { await Promise.all([document.fonts.load('600 40px "Hanken Grotesk"'), document.fonts.load('500 40px "Bodoni Moda"')]); } catch (e) {}
    const [covers, discs] = await Promise.all([Promise.all(SONGS.map(s => s.sleeve ? img(s.sleeve) : null)), Promise.all(SONGS.map(s => img(s.file ? `assets/wall/albums/rec_${s.file}.jpg` : `assets/lounge/rec_${s.key}.jpg`)))]);
    // ---- eight covers on one sheet (and the four records for the ledges under them): his four, two with their own cover, and two plain sleeves with a hole where the white label looks through
    const cv = document.createElement('canvas'), Q = few(w) ? 384 : 512; cv.width = Q * 3; cv.height = Q * ROWS; this.rows = ROWS; const x = cv.getContext('2d'); x.imageSmoothingQuality = 'high';
    const label = (c, cx, cy, r, s) => { c.fillStyle = '#e9e3d6'; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fill(); c.strokeStyle = 'rgba(40,30,20,.18)'; c.lineWidth = r * .012; c.beginPath(); c.arc(cx, cy, r * .94, 0, 7); c.stroke(); c.fillStyle = '#1b1714'; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
      const fit = (t, f, z, W) => { let q = z; do { c.font = f(q); q *= .96; } while (c.measureText(t).width > W && q > 6); }; fit(s.title, q => `600 ${q}px "Hanken Grotesk", Inter, sans-serif`, r * .27, r * 1.5); c.fillText(s.title, cx, cy - r * .30); if (s.artist) fit(s.artist, q => `500 ${q}px "Hanken Grotesk", Inter, sans-serif`, r * .17, r * 1.4); c.fillText(s.artist, cx, cy + r * .48); c.fillStyle = '#0b0a09'; c.beginPath(); c.arc(cx, cy, r * .072, 0, 7); c.fill(); };
    SONGS.forEach((s, k) => { const X = (k % 3) * Q, Y = (k / 3 | 0) * Q; x.save(); x.beginPath(); x.rect(X, Y, Q, Q); x.clip();
      if (covers[k]) x.drawImage(covers[k], X, Y, Q, Q); else { x.fillStyle = s.key === 'video' ? '#15110f' : '#a98d68'; x.fillRect(X, Y, Q, Q); for (let i = 0; i < 2600; i++) { x.fillStyle = `rgba(${Math.random() < .5 ? '255,240,215' : '0,0,0'},${Math.random() * (s.key === 'video' ? .035 : .07)})`; x.fillRect(X + Math.random() * Q, Y + Math.random() * Q, 1 + Math.random() * 7, 1); }
        x.fillStyle = '#080706'; x.beginPath(); x.arc(X + Q / 2, Y + Q / 2, Q * .172, 0, 7); x.fill(); label(x, X + Q / 2, Y + Q / 2, Q * .160, s); } x.restore(); });
    this.wall = SONGS.map((s, k) => [s, k]).filter(([s]) => s.file).map(([s, k], j) => { const c = n + j; x.drawImage(discs[k] || cv, (c % 3) * Q, (c / 3 | 0) * Q, Q, Q); return { cover: k, disc: c }; });   // (for the ledges behind the decks: which square holds which)
    const t = this.sheet = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const sg = new THREE.BoxGeometry(.315, .315, .0034), im = this.sleeves = new THREE.InstancedMesh(sg, roomShader(new THREE.MeshBasicMaterial({ map: t }), 'sleeves', { vars: `${TRUE_COLOUR} varying vec3 vSN; varying float vHi;`, vdecl: ' attribute float aHi;',
      vert: ` vSN = normal; vHi = aHi; { vec2 q = vec2(abs(normal.z) > .5 ? uv.x : .003, abs(normal.z) > .5 ? uv.y : .5); vMapUv = (vec2(mod(float(gl_InstanceID), 3.), ${ROWS - 1}. - floor(float(gl_InstanceID) / 3.)) + clamp(q, .002, .998)) / vec2(3., ${ROWS}.); }`,
      frag: `vec3 nW = normalize(vNW); if (!gl_FrontFacing) nW = -nW; float up = .62 + .38 * clamp(nW.y * 1.4 + .75, 0., 1.); outgoingLight = trueColour(diffuseColor.rgb * mix(.70, 1., vHi)) * (abs(vSN.z) > .5 ? 1. : .55) * mix(vec3(1., .90, .76), vec3(1.), .55 + .45 * vHi) * up * (.45 + .55 * uDim) + diffuseColor.rgb * roomE(nW) * .5;` }), n);
    sg.setAttribute('aHi', new THREE.InstancedBufferAttribute(this.hi = new Float32Array(n), 1)); im.frustumCulled = false; im.raycast = () => {}; im.name = 'lounge_sleeves'; im.userData.keep = true; g.add(im); this.at = SONGS.map(() => ({ x: 0, y: 1.1, z: -.3, rx: 0, ry: 0, k: 1 }));
    // ---- the records: grooves and two streaks of light that lie still while the record turns
    this.discs = SONGS.map((s, k) => { const c = document.createElement('canvas'), R = c.width = c.height = 1024, q = c.getContext('2d'); if (discs[k]) q.drawImage(discs[k], 0, 0, R, R); else { q.fillStyle = '#0c0b0b'; q.fillRect(0, 0, R, R); label(q, R / 2, R / 2, R * .165, s); } const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; return tx; });
    const rg = new THREE.CylinderGeometry(REC_R, REC_R, .0024, 96, 1); { const uv = rg.attributes.uv, nn = rg.attributes.normal, p = rg.attributes.position; for (let i = 0; i < uv.count; i++) nn.getY(i) > .5 ? uv.setXY(i, .5 + p.getX(i) / REC_R / 2, .5 - p.getZ(i) / REC_R / 2) : uv.setXY(i, .5, .93); }
    const frag = `vec3 nW = normalize(vNW); if (!gl_FrontFacing) nW = -nW; vec2 q = vMapUv - .5; float r = length(q) * 2., face = smoothstep(.355, .37, r) * smoothstep(.985, .965, r), px = fwidth(r); vec3 v = normalize(cameraPosition - vRW), cen = vCen, d = vRW - cen, tg = normalize(cross(nW, d) + 1e-5);
      float band = fract(sin(floor(r * 60.) * 12.9898) * 43758.5453), gap = max(max(smoothstep(.0045, .002, abs(r - .54)), smoothstep(.0045, .002, abs(r - .70))), smoothstep(.0045, .002, abs(r - .84))), fineG = .5 + .5 * sin(r * 900.) * smoothstep(.005, .0018, px); vec3 E = vec3(1.02, .74, .48) * .62, c = diffuseColor.rgb * (E * uDim + roomE(nW)) * (1. - .30 * gap * face) * (1. - .12 * fineG * face); c += diffuseColor.rgb * .20;
      for (int i = 0; i < 2; i++) { vec3 l = normalize((i == 0 ? vec3(4.98, 1.30, 18.13) : vec3(5.9, 3.0, 18.9)) - vRW), h = normalize(l + v); float th = dot(tg, h); c += (i == 0 ? vec3(1., .70, .42) * .34 : vec3(1., .80, .58) * .20) * pow(max(0., 1. - th * th), 380.) * (.5 + .5 * band) * (.6 + .4 * fineG) * face * (1. - gap) * uDim; }
      c += min(seen(.05), vec3(1.5)) * fres(.035) * (nW.y > .9 ? .8 : 0.) * smoothstep(.36, .38, r); outgoingLight = c;`;
    this.recs = [0, 1].map(d => { const o = new THREE.Mesh(rg, roomShader(new THREE.MeshBasicMaterial({ map: this.discs[this.on[d]] }), 'record', { vars: 'varying vec3 vCen;', vert: ' vCen = (modelMatrix * vec4(0., 0., 0., 1.)).xyz;', frag })); o.raycast = () => {}; o.userData.keep = true; o.name = 'lounge_record'; g.add(o); return o; });
    // ---- the big screen shows the cover he designed while one of his albums plays
    { const c = this.pic = document.createElement('canvas'); c.width = few(w) ? 1024 : 2048; c.height = c.width * 9 / 16; const q = c.getContext('2d'); q.fillStyle = '#000'; q.fillRect(0, 0, c.width, c.height); const pt = this.picT = new THREE.CanvasTexture(c); pt.colorSpace = THREE.SRGBColorSpace; pt.anisotropy = 8;
      const m = new THREE.MeshBasicMaterial({ map: pt, transparent: true, opacity: 0, fog: false, depthWrite: false }); m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + TRUE_COLOUR).replace('#include <opaque_fragment>', 'outgoingLight = trueColour(diffuseColor.rgb * .92);\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'lounge-screen';
      const s = this.screen = new THREE.Mesh(this.A.tv.screen.geometry, m); s.position.copy(this.A.tv.screen.position); s.position.z -= .004; s.rotation.copy(this.A.tv.screen.rotation); s.renderOrder = 3; s.raycast = () => {}; s.userData.keep = true; root.add(s); }
    this.ready = true; this._pose(1);  this._place(0); if (w.atDecks) w.ui.decks?.(true);
  }

  // ---- where the covers stand: in the crate, leaning back; or spread out above it, facing you
  _spots() {
    const tall = this.w.camera.aspect < .9, n = SONGS.length, cols = tall ? 3 : n < 9 ? 4 : Math.min(6, Math.ceil(n / 2)), R = tall ? 1.20 : 1.10, st = tall ? .236 : .252;
    return SONGS.map((s, k) => { const j = this.order().indexOf(k), row = j / cols | 0, inRow = Math.min(cols, n - row * cols), a = (j % cols - (inRow - 1) / 2) * st, p = (tall ? .00 : -.080) - row * .254; return { x: Math.sin(a) * Math.cos(p) * R, y: EYE[1] + Math.sin(p) * R, z: EYE[2] - Math.cos(a) * Math.cos(p) * R, rx: p, ry: -a, k: tall ? .74 : .80 }; });
  }
  order() { return this.ord ||= [6, 1, 2, 0, 3, 4, 7, 5, ...SONGS.map((s, k) => k).slice(8)]; }
  _pose(first, dt = .016) {
    if (!this.dirty && !first) return; const S = this._spots(), M = this.m, Q = this.q, q2 = this.q2, front = this.sw ? this.sw.k : this.now, n1 = SONGS.length - 1; let move = false, seat = 0;
    SONGS.forEach((s, k) => { const a = this.at[k], depth = (k === front ? n1 : seat++) * 5 / n1, rest = { x: Math.sin(k * 7.1) * .004, y: TOP + .0134 + .1557, z: -(.255 + .016 - depth * .0125 + .0246), rx: -.157, ry: Math.sin(k * 3.7) * .010, k: 1 }, o = this.open, w = ez(cl(o * 1.5 - depth * .09)), hot = this.hot === k && this.wantOpen ? 1 : 0, T = S[k];
      for (const p of ['x', 'y', 'z', 'rx', 'ry', 'k']) { let v = rest[p] + (T[p] - rest[p]) * w; if (p === 'y') v += Math.sin(w * Math.PI) * .10 + hot * .012; if (p === 'z') v += hot * .05; const nv = first ? v : damp(a[p], v, 14, dt); if (Math.abs(nv - a[p]) > 2e-5) move = true; a[p] = nv; }
      const h = first ? .4 : damp(this.hi[k], this.wantOpen ? (this.hot < 0 || hot ? 1 : .62) : .4, 10, dt); if (Math.abs(h - this.hi[k]) > 1e-3) move = true; this.hi[k] = h;
      Q.setFromAxisAngle(YA, a.ry); q2.setFromAxisAngle(XA, a.rx); Q.multiply(q2); this.sleeves.setMatrixAt(k, M.compose(this.v.set(a.x, a.y, a.z), Q, new THREE.Vector3(a.k, a.k, a.k))); });
    this.sleeves.instanceMatrix.needsUpdate = true; this.sleeves.geometry.attributes.aHi.needsUpdate = true; this.dirty = move || Math.abs(this.open - this.wantOpen) > .002;
  }
  // ---- the records, the arms, the sliders, the needles
  _place(dt) {
    const P = this.parts, B = this.base, put = (n, dx = 0, dy = 0, dz = 0, ry = 0, rx = 0) => { const o = P[n], b = B[n]; if (!o) return; this.v.set(dx, dy, dz).applyQuaternion(b.q); o.position.copy(b.p).add(this.v); o.quaternion.copy(b.q); if (ry) o.quaternion.multiply(this.q2.setFromAxisAngle(YA, ry)); if (rx) o.quaternion.multiply(this.q2.setFromAxisAngle(XA, rx)); };
    for (const d of [0, 1]) { const N = d ? 'R' : 'L', s = SONGS[this.on[d]], len = s.key === 'video' ? 212.8 : this.audio[s.key]?.duration || 260, pr = cl(((this.pos[d] - (s.start || 0) + len) % len) / len), o = this.recs[d];
      put('arm_' + N, 0, 0, 0, this.arm[d] * (ARM0 + (ARM1 - ARM0) * pr), this.lift[d] * .055); put('pitch_' + N, 0, 0, this.rate[d] * .055);
      const f = this.sw && this.sw.d === d ? this.sw.fly : 1; if (f < 1) { const a = this.at[this.sw.fly2 ? this.sw.k : this.sw.old], e = ez(f); o.position.set(a.x + (PLAT[d] - a.x) * e, a.y + .02 + (REC_Y - a.y - .02) * e + Math.sin(e * Math.PI) * .16, a.z + (PZ - a.z) * e); o.rotation.set((1 - e) * (Math.PI / 2 - .157), this.ang[d], 0, 'XYZ'); o.scale.setScalar(.55 + .45 * ez(f * 3)); o.visible = f > .02; }
      else { o.position.set(PLAT[d], REC_Y, PZ); o.rotation.set(0, this.ang[d], 0); o.scale.setScalar(1); o.visible = true; } }
    put('cross', this.cross * .046); put('hold', 0, -this.hold * .0062); put('bass', 0, 0, 0, this.hold * 1.9); const lv = cl(this.loud * (.35 + .55 * this.full + .30 * this.kick) * (1 - .55 * this.hold)); for (const [n, q] of [['needle_L', 1], ['needle_R', .94]]) { const k = 'v' + n; this[k] = damp(this[k] ?? 0, lv * q + Math.sin(this.beat * 5 + q * 9) * .03 * lv, 11, dt); put(n, 0, 0, 0, .80 - 1.52 * this[k]); }
  }

  // ---- what lies under the pointer (in the booth's own frame; no hidden shapes in the scene)
  _probe(ray, touch) {
    this.g.updateMatrixWorld(); const r = this.ray.copy(ray).applyMatrix4(this.inv.copy(this.g.matrixWorld).invert()), o = r.origin, d = r.direction, fat = touch ? 1.7 : 1;
    if (this.open > .5) { let best = null; SONGS.forEach((s, k) => { const a = this.at[k]; this.m.compose(this.v.set(a.x, a.y, a.z), this.q.setFromAxisAngle(YA, a.ry).multiply(this.q2.setFromAxisAngle(XA, a.rx)), new THREE.Vector3(1, 1, 1)); const L = r.clone().applyMatrix4(this.m.invert()), t = -L.origin.z / L.direction.z; if (t <= 0) return; const h = .1575 * a.k + .006, X = L.origin.x + L.direction.x * t, Y = L.origin.y + L.direction.y * t; if (Math.abs(X) < h && Math.abs(Y) < h && (!best || t < best.t)) best = { kind: 'cover', k, t }; }); return best || { kind: 'shut' }; }
    { const t = (-.30 - o.z) / d.z, X = o.x + d.x * t, Y = o.y + d.y * t; if (t > 0 && Math.abs(X) < .20 && Y > TOP + .02 && Y < TOP + .37) return { kind: 'crate' }; }
    if (d.y > -.01) return null; const at = y => { const t = (y - o.y) / d.y; return [o.x + d.x * t, o.z + d.z * t]; };
    { const [X, Z] = at(1.088); if (Math.hypot(X - .118, Z - (.165 + .066)) < .047 * fat) return { kind: 'hold' }; if (Math.abs(X + .066) < .092 * (touch ? 1.2 : 1) && Math.abs(Z - (.165 + .130)) < (touch ? .044 : .032)) return { kind: 'cross' }; }
    { const [X, Z] = at(1.095); for (const i of [0, 1]) { const x0 = (i ? .452 : -.452) + .193; if (Math.abs(X - x0) < .032 * (touch ? 1.4 : 1) && Math.abs(Z - (.165 + .072)) < .092) return { kind: 'pitch', d: i }; } }
    { const [X, Z] = at(REC_Y); for (const i of [0, 1]) if (Math.hypot(X - PLAT[i], Z - PZ) < .172) return { kind: 'rec', d: i, a: Math.atan2(-(Z - PZ), X - PLAT[i]), x: X, z: Z }; }
    return null;
  }
  hoverAt(ray) {
    if (!this.ready) return null; const p = this._probe(ray); const hot = p?.kind === 'cover' ? p.k : -1; if (hot !== this.hot) { this.hot = hot; this.dirty = true; } if (!p) return null;
    return p.kind === 'cover' ? SONGS[p.k].title + (p.k === this.now && !this.sw ? ', playing' : '') : { crate: 'Pick a record', hold: 'Hold it, then let go', cross: 'Fade', pitch: 'Slower or faster', rec: p.d === this.side ? 'Turn the record' : 'Play ' + SONGS[this.on[p.d ?? 0]].title }[p.kind] || null;
  }
  down(ray, touch) {   // true: the hand has hold of something
    if (!this.ready) return false; const p = this._probe(ray, touch); if (!p) return false;
    if (p.kind === 'hold') { this.press(true); this.held = p; return true; }
    if (p.kind === 'pitch' || p.kind === 'cross') { this.held = p; this.drag(ray); return true; }
    if (p.kind === 'rec' && p.d === this.side && !this.sw) { this.held = { ...p, turned: 0, t: 0 }; return true; }
    return false;
  }
  drag(ray) {
    const h = this.held; if (!h) return; const r = this.ray.copy(ray).applyMatrix4(this.inv.copy(this.g.matrixWorld).invert()), t = ((h.kind === 'rec' ? REC_Y : 1.095) - r.origin.y) / Math.min(-.02, r.direction.y), X = r.origin.x + r.direction.x * t, Z = r.origin.z + r.direction.z * t;
    if (h.kind === 'pitch') this.rate[h.d] = cl((Z - (.165 + .072)) / .055, -1, 1);
    if (h.kind === 'cross') this.cross = cl((X + .066) / .046, -1, 1);
    if (h.kind === 'rec') { const a = Math.atan2(-(Z - PZ), X - PLAT[h.d]), da = cl(wrap(a - h.a), -.8, .8); h.a = a; h.turned += Math.abs(da); this.ang[h.d] += da; this.pos[h.d] = Math.max(0, this.pos[h.d] - da / 6.28318 * SPR); h.v = -da / 6.28318 * SPR; if (h.turned > .04) h.moved = true; this.S.uSpin.value += da * .25; }
  }
  up() { const h = this.held; this.held = null; if (!h) return; if (h.kind === 'hold') this.press(false); if (h.kind === 'rec' && h.moved) this._seek(h.d, this.pos[h.d]); }
  click(ray, touch) {   // a tap without dragging
    if (!this.ready) return false; const p = this._probe(ray, touch); if (!p) return false;
    if (p.kind === 'cover') { this.fan(false); this.pick(p.k); return true; } if (p.kind === 'crate') { this.fan(true); return true; } if (p.kind === 'shut') { this.fan(false); return true; }
    if (p.kind === 'rec' && p.d !== this.side) { this.pick(this.on[p.d]); return true; } return true;
  }
  fan(on) { this.wantOpen = on ? 1 : 0; this.hot = -1; this.dirty = true; }
  /* (2026-12-28, his pick) held: the song thins out, a riser and a roll climb in its key and its time, the people come running; let go: a short gap, and the song lands on its beat with a deep hit (lounge-drop.js) */
  press(on) {
    if (on === !!this.pressed) return; this.pressed = on; const M = this.moment ||= { on: false, q: 0, n: 0, since: 99, b: 0 };
    if (on) { if (this.wantOpen) this.fan(false); this.t0 = performance.now(); this.land = null; M.b = this.beat; M.q = 0; const A = audioCtx(); if (A && !this.fx) try { this.fx = new Drop(A); } catch (e) {} this.fx?.start(SONGS[this.sw ? this.sw.k : this.now].key); }
    else if (performance.now() - this.t0 > 260 && this.hold > .3) { const v = this.speed(), spb = v ? 1 / v : .5, wait = v ? Math.ceil(this.beat + Math.min(.42 / spb, .8)) - this.beat : .8, q = M.q; this.land = { left: wait * spb, q }; this.fx?.land(this.fx.ctx.currentTime + wait * spb, q, spb, this.fxVol()); }
    else this.fx?.stop();
    dispatchEvent(new CustomEvent('navgod-hold', { detail: on }));
  }
  speed() { const b = bpmOf(SONGS[this.now].key); return b ? b / 60 * (1 + this.rate[this.side] * .10) : 0; }      // beats a second, as it is playing now
  fxVol() { return this.loud > .01 ? Math.min(.62, .16 + .55 * this.loud) * (this.loud < .15 ? this.loud / .15 : 1) : 0; }
  _moment(dt) {      // how far the build is, and the hit when its beat comes
    const M = this.moment ||= { on: false, q: 0, n: 0, since: 99, b: 0 }; M.since += dt; M.on = !!this.pressed && this.hold > .3; M.wait = !!this.land; if (this.sw && !this.sw.drop && (this.pressed || this.land)) { this.fx?.stop(); this.land = null; }
    if (this.pressed) { const v = this.speed(); M.q = Math.min(1, M.q + dt * (v ? v / (8 / v > 3.3 ? 8 : 16) : .22)); this.fx?.hold(M.q, this.beat, v, this.fxVol()); }
    if (this.land && (this.land.left -= dt) <= 0) { this.power = .55 + .45 * this.land.q; this.land = null; this.drop = 1; M.since = 0; M.n++; } if (!this.pressed && !this.land) M.q = Math.max(0, M.q - dt * 2);
  }

  /* a song: fetched now, played silently until its needle is down (the click lets it make sound later) */
  _song(k) { const s = SONGS[k]; if (!s.song) return this.A.tv.video; let a = this.audio[s.key]; if (!a) { a = this.audio[s.key] = s.film ? Object.assign(document.createElement('video'), { playsInline: true, crossOrigin: 'anonymous' }) : new Audio(); a.preload = 'auto'; a.loop = true; a.src = s.song; try { a.preservesPitch = false; } catch (e) {} setVol(a, 0); } return a; }
  _seek(d, t) { const a = this._song(this.on[d]); try { const L = a.duration || 1e9, q = ((t % L) + L) % L, r = a.seekable; if (r.length && r.end(r.length - 1) + .5 < q) return; a.currentTime = q; } catch (e) {}   /* (a server that can't jump inside a song would send it back to the start) */ }
  pick(k, quiet) {
    if (!this.ready || (this.sw ? this.sw.k : this.now) === k) return; if (this.sw) return void (this.next = [k, quiet]);
    const d = 1 - this.side, a = this._song(k), s = SONGS[k]; if (s.song) { bassCut(a, 31); if (a.readyState > 0) a.currentTime = s.start || 0; else a.addEventListener('loadedmetadata', () => { a.currentTime = s.start || 0; }, { once: true }); a.play().catch(() => {}); } else a.play().catch(() => {});
    this.sw = { k, d, t: 0, quiet, old: this.on[d], same: this.on[d] === k, fly: 1, fly2: false, drop: 0 }; this.dirty = true; this.rate[d] = 0; dispatchEvent(new CustomEvent('navgod-deck', { detail: { k, playing: false } })); this._cover(k);
  }
  _cover(k) { const s = SONGS[k]; if (!s.pic || this.picOf === k) return; this.picNext = k; const i = new Image(); i.onload = () => { if (this.picNext !== k) return; const draw = () => { const c = this.pic, q = c.getContext('2d'); q.fillStyle = '#000'; q.fillRect(0, 0, c.width, c.height); q.imageSmoothingQuality = 'high'; q.drawImage(i, (c.width - c.height) / 2, 0, c.height, c.height); this.picT.needsUpdate = true; this.picOf = k; const z = document.createElement('canvas'); z.width = z.height = 1; const y = z.getContext('2d'); y.drawImage(i, 0, 0, 1, 1); const p = y.getImageData(0, 0, 1, 1).data; this.picC = new THREE.Color().setRGB(p[0] / 255 * .75, p[1] / 255 * .75, p[2] / 255 * .75, THREE.SRGBColorSpace); };
      const wait = () => this.screen.material.opacity > .02 ? setTimeout(wait, 60) : draw(); wait(); }; i.src = s.pic; }
  /* the big screen's own picture: his video, or the one that belongs to the song. The same kind of picture on the same material, so nothing is compiled; whichever is not on it rests */
  _film(s) {
    if (this.film === s) return; const tv = this.A.tv; tv.main ||= tv.tex; this.film = s; const el = tv.shown = s ? this._song(SONGS.indexOf(s)) : tv.video;
    if (s && !s.tex) { const t = s.tex = new THREE.VideoTexture(el); t.colorSpace = THREE.SRGBColorSpace; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; } tv.tex = s ? s.tex : tv.main; tv.screen.material.map = tv.tex;
  }

  /* every frame. here: you are in (or near) the room; want: how loud the room's music is where you stand */
  tick(dt, { here, want, t }) {
    const S = this.S, v = this.A.tv.video; if (!this.ready) { this.vGain = 1; this._beat(0, v.currentTime, dt, v.paused, t); return; }
    this.open = damp(this.open, this.wantOpen, 7, dt); if (Math.abs(this.open - this.wantOpen) < .002) this.open = this.wantOpen;
    this.hold = damp(this.hold, this.pressed || this.land ? 1 : 0, this.pressed ? 5 : 14, dt); this.drop = Math.max(0, this.drop - dt * .42); this._moment(dt);
    // ---- the change-over
    let look = 0, fade = 1, fadeNew = 0; const w = this.sw;
    if (w) { w.t += dt; const q = w.t, a = this._song(w.k), ok = !SONGS[w.k].song || a.readyState >= 3; if (!w.quiet) look = 1;
      if (w.same) w.fly = 1; else if (q < .38) w.fly = 1 - q / .38; else { if (!w.fly2) { w.fly2 = true; this.on[w.d] = w.k; this.recs[w.d].material.map = this.discs[w.k]; this.pos[w.d] = SONGS[w.k].start || 0; } w.fly = cl((q - .38) / .62); }
      this.spin[w.d] = Math.max(this.spin[w.d], ez((q - .85) / .6)); const sw = ez((q - .95) / .75); if (!w.drop) { this.arm[w.d] = sw; this.lift[w.d] = sw > 0 ? 1 : 0; }
      if (!w.drop && q > 1.8 && ok) { w.drop = q; this._seek(w.d, this.pos[w.d] = SONGS[w.k].song ? SONGS[w.k].start || 0 : v.currentTime); if (SONGS[w.k].song) a.play().catch(() => {}); }
      if (!w.drop && q > 14) { this.sw = null; this.on[w.d] = w.k; this.arm[w.d] = 0; this.lift[w.d] = 0; this.w.ui.toast?.('That record did not load. Try another.'); dispatchEvent(new CustomEvent('navgod-deck', { detail: { k: this.now, playing: true } })); }
      if (w.drop) { const e = q - w.drop; this.lift[w.d] = 1 - ez(e / .25); fadeNew = ez((e - .10) / .5); fade = 1 - ez(e / .9); this.cross = damp(this.cross, w.d ? 1 : -1, 5, dt); this.arm[1 - w.d] = 1 - ez((e - .5) / .8); this.lift[1 - w.d] = e < 1.3 ? ez(e / .4) : 0; this.spin[1 - w.d] = 1 - ez((e - .5) / 1.4);
        if (!w.cut && e > .02) { w.cut = true; this.dance = SONGS[w.k].dance; this.raw = null; }
        if (e > 1.1) look = 0; if (e > 2) { const o = SONGS[this.now]; if (o.song) this.audio[o.key]?.pause(); this.now = w.k; this.side = w.d; this.sw = null; this.arm[1 - w.d] = 0; this.lift[1 - w.d] = 0; this.spin[1 - w.d] = 0; this.dirty = true; fade = 1; fadeNew = 0; dispatchEvent(new CustomEvent('navgod-deck', { detail: { k: this.now, playing: true } })); if (this.next) { const n = this.next; this.next = null; this.pick(...n); } }
        else if (!w.told) { w.told = true; dispatchEvent(new CustomEvent('navgod-deck', { detail: { k: w.k, playing: true } })); } } }
    this.look = damp(this.look, look, look ? 5 : 2.6, dt);
    // ---- turning a record by hand: the song waits under the finger, and the room turns with it
    const g = this.held?.kind === 'rec' ? this.held : null; if (g) { g.t += dt; this.still = Math.abs(g.v || 0) < .004 ? this.still + dt : 0; g.v = 0; if (this.still > 1) this.look = damp(this.look, .75, 4, dt); } else this.still = 0; this.grip = damp(this.grip ?? 0, g && (g.moved || g.t > .16) ? 1 : 0, 16, dt);
    if (!this.held || this.held.kind !== 'cross') if (!w) this.cross = damp(this.cross, this.side ? 1 : -1, 3, dt);
    // ---- the clocks and the volumes
    const vol = (k, m) => { const s = SONGS[k], el = this._song(k), d = this.on[0] === k ? 0 : 1, side = cl(.5 + .5 * (d ? this.cross : -this.cross)), mix = w ? 1 : Math.sin(side * Math.PI / 2), x = want * m * mix * (1 - this.grip) * (s.song ? .85 : 1);
      if (s.song) { const p = getVol(el); const M = this.moment, gap = this.land ? .05 : M.since < .35 ? .5 + .5 * ez(M.since / .35) : 1, thin = this.pressed ? 1 - .15 * this.hold - .30 * M.q : 1, fast = this.land || M.since < .4; let y = fast ? x : (el._y ?? p) + cl(x - (el._y ?? p), -dt * 4, dt * 4); if (y < .004 && x < .004) y = 0; el._y = y; setVol(el, y * thin * gap); if (this.hold > .01 || el._hp) bassCut(el, fast && !this.land ? 20 : 20 + (260 + 1000 * M.q) * Math.pow(this.hold, 2), fast ? .012 : .05); if (here && el.paused && (k === this.now || w)) el.play().catch(() => {}); if (!here && y <= 0 && !el.paused) el.pause(); } else this.vGain = m * mix * (1 - this.grip) * (this.land ? .03 : this.moment.since < .35 ? .5 + .5 * ez(this.moment.since / .35) : this.pressed ? 1 - (.30 + .38 * this.moment.q) * this.hold : 1); return x; };
    const heard = w?.drop ? w.k : this.now, hd = w?.drop ? w.d : this.side; if (SONGS[this.now].song && !(w && w.k === 0)) this.vGain = 0; vol(this.now, fade); if (w) vol(w.k, w.drop ? fadeNew : 0);
    for (const d of [0, 1]) { const s = SONGS[this.on[d]], el = s.song ? this.audio[s.key] : v, live = el && !el.paused && (this.on[d] === heard || (w && this.on[d] === this.now)), rt = (1 + this.rate[d] * .10) * this.spin[d]; if (el && live) { const pr = 1 + this.rate[d] * .10; if (Math.abs(el.playbackRate - pr) > .002) el.playbackRate = pr; }
      if (g && g.d === d && this.grip > .3) continue; this.ang[d] -= dt * rt * 6.28318 / SPR; if (live && !(w && w.d === d && !w.drop)) { this.pos[d] += dt * rt; const e = el.currentTime - this.pos[d]; this.pos[d] += Math.abs(e) > .35 ? e : e * (1 - Math.exp(-dt * 3)); } }
    this.loud = want * (w ? Math.max(fade, fadeNew) : 1) * (1 - this.grip) * Math.sin(cl(.5 + .5 * (this.side ? this.cross : -this.cross)) * Math.PI / 2 || 0);
    this._beat(heard, this.pos[hd], dt, !!(SONGS[heard].song ? this.audio[SONGS[heard].key] : v)?.paused, t);
    // ---- the screen: his cover, or the video
    { const s = SONGS[heard], on = s.pic && this.picOf === heard && !(w && !w.drop) ? 1 : 0, m = this.screen.material, full = m.opacity > .985, want = s.film ? s : null;
      if (want === this.film || (s.pic && !full)) this.dip = Math.min(1, this.dip + dt * (this.A.tv.shown?.readyState < 2 ? 0 : 2.5)); else if (full) this._film(want); else if ((this.dip -= dt * 6) <= 0) { this.dip = 0; this._film(want); }
      this.A.tv.rest = (full || !!this.film) && !(w && !SONGS[w.k].pic && !SONGS[w.k].film); m.opacity = damp(m.opacity, on, 2.6, dt); if (m.opacity < .003) m.opacity = 0; this.screen.visible = m.opacity > 0 || !this.warmed; S.uPic.value = m.opacity > .5 ? this.picT : this.A.tv.tex; if (m.opacity > .5 && this.picC) this.A.tv.col.copy(this.picC); }
    this._pose(0, dt); this._place(dt);
  }
  /* the song's own beat and fullness; the count never jumps: after a cut the dancers catch up over a second */
  _beat(k, pos, dt, paused, t) {
    const s = SONGS[k], raw = paused && s.key === 'video' ? t * 1.17 : beatAt(s.key, pos); if (this.raw == null || Math.abs(raw - this.raw) > 1.5) { const cur = this.beat + dt * 1.5, off = Math.round((cur - raw) / 4) * 4; this.off = off; this.slip = cur - raw - off; } this.raw = raw; listen(s.key, raw, bpmOf(s.key), this.song ||= {}); if (paused) this.song.mouth = 0; this.slip *= Math.exp(-dt * 2.2); this.beat = raw + (this.off || 0) + this.slip;
    this.full = damp(this.full, paused ? .35 : fullAt(s.key, pos), 1.6, dt); const half = this.song.fast || 1, b = this.beat / half, f = b - Math.floor(b); this.kick = s.dance === 'drift' ? .25 + .2 * Math.sin(t * .8) : Math.exp(-f * 4.5) * (.35 + .65 * this.full);
  }
  /* the room's moving light for this song: gentle, warm; quiet while the button is held, a slow swell when it is let go */
  lights(dt, t, beams) {
    const S = this.S, D = MOOD[this.dance] || MOOD.bounce, M = this.mood; for (const k in D) M[k] = damp(M[k], D[k], 1.1, dt); const q = 1 - .62 * this.hold, sw = 1 + .32 * this.drop, e = .72 + .42 * this.full, quiet = 1 - .45 * this.look;
    S.uSpin.value += dt * M.spin * (this.pressed ? .25 : 1) * (1 - this.grip || 0); S.uLampC.value.setRGB(1, .56, .24).multiplyScalar(M.lamp * q * sw * (.90 + .16 * this.kick)); S.uSpotC.value.setRGB(1, .82, .6).multiplyScalar(M.spot * q * sw * e * quiet); S.uBeamC.value.setRGB(1, .62, .34).multiplyScalar(M.beam * q * sw * e * (.85 + .25 * this.kick) * quiet);
    this.sweep += dt * M.sweep * (1 - .8 * this.hold) / 9; for (let i = 0; i < beams; i++) { const a = this.sweep + i * 1.7; S.uBeamP.value[i].set(-3.5 + i * 2.2, 6.3, 19 + (i % 2) * 2); S.uBeamD.value[i].set(Math.sin(a) * .35, -1, Math.cos(a * .8) * .3).normalize(); }
  }
}
const few = w => DEVICE.mobile || w.gpu.tier === 'low';
