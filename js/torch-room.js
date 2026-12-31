/* (2026-12-29, his pick 1 "but works visible in light, not just frames, they can be 3d") the museum after closing: his works stand on stone
   ledges in the dark and your hand is the torch. One real light with one real shadow; each piece wakes a little when the light finds it:
   the matchbox slides open, the bottle turns, the record comes out and spins, the castle's windows light up.
   Its own small scene, drawn by whichever renderer it is given (the museum's own, or a test page's). */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { buildProduct } from '../trials/products.js';
import { Butterfly3D } from './creature3d.js';
const C = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sm = t => (t = C(t), t * t * (3 - 2 * t)), lerp = (a, b, t) => a + (b - a) * t, D2 = Math.PI / 180;

/* where things stand. x, ledge, z · h: how tall it is shown · ry: turned · 0,0 is the middle of the view, 'view' the height of wall you see */
/* every piece stands on its own, with the same air between all of them. at: x, ledge, z, height, turn, [height of the stone block under it] */
const WIDE = { view: 4.36, half: 3.95, ledges: [[-9, 9, -.74], [-9, -1.93, .62], [1.93, 9, .62]], at: {
  castle: [-3.42, 0, 0, 1.04, .22], books: [-2.02, 0, .06, .60, 0], misty: [-.70, 0, .1, .40, 0], cheese: [0, 0, .05, .50, 0, .15], currency: [1.21, 0, .1, .30, 0], playable: [2.42, 0, 0, .72, -.12], parrot: [3.32, 0, .02, 1.04, -.2],
  altura: [-3.24, 1, .04, .47, .06], kazaar: [-2.32, 1, 0, .88, .04], albums: [2.42, 2, .04, .70, -.04], ryndia: [3.42, 2, 0, .84, -.08] } };
const TALL = { view: 6.9, half: 1.62, ledges: [[-9, 9, .98], [-9, 9, -.17], [-9, 9, -1.1]], at: {
  kazaar: [-1.24, 0, 0, .80, .06], albums: [-.36, 0, .02, .66, 0], altura: [.92, 0, 0, .42, 0], castle: [-1.18, 1, 0, .90, .22], books: [-.06, 1, .04, .50, 0], parrot: [1.14, 1, 0, .88, -.2], misty: [-1.26, 2, .05, .28, 0], cheese: [-.62, 2, .05, .38, 0], currency: [.24, 2, .06, .21, 0], playable: [1.24, 2, 0, .52, -.1] } };
export const WORKS3D = { castle: ['The Castle', 'case-castle.html'], books: ['Down to Earth and INKED', 'work.html#editorial'], misty: ['Misty Matches', 'case-misty.html'], cheese: ['Eleftheria', 'case-eleftheria.html'], currency: ['Currency Redesign', 'case-currency.html'], playable: ['Playable', 'case-playable.html'], parrot: ['Fork Yeah', 'case-forkyeah.html'], altura: ['Altura', 'case-altura.html'], kazaar: ['Kazaar', 'case-kazaar.html'], albums: ['Album Covers, Redesigned', 'case-albums.html'], ryndia: ['Ryndia Runway', 'case-ryndia.html'] };

const TL = new THREE.TextureLoader(), pic = (u, o = {}) => new Promise(r => TL.load(u, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; Object.assign(t, o); r(t); }, undefined, () => r(new THREE.Texture())));
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .8, ...o }), box = (w, h, d, m) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
const glb = u => new Promise((r, x) => new GLTFLoader().load(u, g => { g.scene.updateMatrixWorld(true); r(g.scene); }, undefined, x));

/* ---- the pieces: each returns { g, live(k, now, dt) }; k 0..1 is how much light is on it ---- */
const MAKE = {
  async castle(r, low, own) {
    const st = await pic('assets/end/stone.webp', { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping }), V = { vertexColors: false };
    const glow = new THREE.MeshBasicMaterial({ color: '#000' }), M = { stone: std('#c9b48c', { map: st, bumpMap: st, bumpScale: 2, roughness: .92 }), trim: std('#e6d8b8', { map: st, roughness: .85 }), slate: std('#46546e', { roughness: .55 }), gold: std('#d9a441', { roughness: .28, metalness: 1 }), glow, flag: std('#b3170f', { side: THREE.DoubleSide }), leaf: std('#3b5a2a'), wood: std('#4a2e18'), dark: std('#1a1512', { roughness: .5, metalness: .4 }) };
    const sets = new Map(), g = new THREE.Group(), live = k => { glow.color.setRGB(2.4 * k + .03, 1.25 * k + .012, .42 * k + .003); };
    if (own?.children.length && own.children.every(m => m.isMesh && M[m.material.name])) { for (const m of own.children) g.add(new THREE.Mesh(m.geometry, M[m.material.name])); g.userData.shared = true; return { g, live, sway: .28 }; }   // (the museum's own castle: the same shapes, not a second copy)
    const s = await glb('assets/museum/castle2-glb.wasm'), bb = new THREE.Box3().setFromObject(s), S = 3.4 / (bb.max.y - bb.min.y) * 1.1;
    s.traverse(o => { if (!o.isMesh) return; const m = M[o.material?.name] || M.stone; let q = o.geometry.clone().applyMatrix4(o.matrixWorld); q = q.index ? q.toNonIndexed() : q; q.computeVertexNormals(); const p = q.attributes.position, n = q.attributes.normal, uv = new Float32Array(p.count * 2);
      for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)), x = p.getX(i) * S, y = p.getY(i) * S, z = p.getZ(i) * S; uv.set(ay > ax && ay > az ? [x, z] : ax > az ? [z, y] : [x, y], i * 2); }
      for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal') q.deleteAttribute(k); q.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); (sets.get(m) || sets.set(m, []).get(m)).push(q); });
    for (const [m, l] of sets) g.add(new THREE.Mesh(mergeGeometries(l, false), m));
    return { g, live, sway: .28 };
  },
  async books() {
    const g = new THREE.Group(), [a, b, c] = await Promise.all(['nasa', 'inked', 'characters'].map(n => pic(`assets/end/${n}.webp`))), paper = std('#e9e2d2', { roughness: .95 }), back = std('#0d1626', { roughness: .6 }), dk = std('#17110f', { roughness: .6 });
    const book = (t, w, h, d, col) => { const o = new THREE.Group(), pg = box(w * .97, h * .98, d * .8, paper), bk = box(w, h, d * .1, col), sp = box(d * .12, h, d, col), hg = new THREE.Group(), cv = new THREE.Mesh(new THREE.BoxGeometry(w, h, d * .1), [col, col, col, col, std('#fff', { map: t, roughness: .82 }), paper]);
      bk.position.z = -d * .45; sp.position.x = -w / 2; hg.position.set(-w / 2, 0, d * .45); cv.position.x = w / 2; hg.add(cv); o.add(pg, bk, sp, hg); o.userData.hg = hg; return o; };
    const n = book(a, .39, .55, .06, back), i = book(b, .36, .51, .02, dk), ch = book(c, .36, .47, .018, dk);
    n.position.set(-.45, .272, .04); n.rotation.set(-.15, .07, 0); i.position.set(.02, .25, 0); i.rotation.set(-.16, 0, 0); ch.position.set(.47, .232, .02); ch.rotation.set(-.16, -.07, 0); g.add(n, i, ch);
    return { g, live(k) { n.userData.hg.rotation.y = -.62 * sm(k); }, sway: .08 };
  },
  async misty(r) { const p = await buildProduct('matches', r, 'trials/'), g = new THREE.Group(); p.rotation.x = 62 * D2; g.add(p); let tr = null; p.traverse(o => { if (o.userData.slide) tr = o; }); return { g, live(k) { if (tr) tr.position.x = lerp(.0008, tr.userData.slide[1] * .62, sm(k)); }, sway: .16 }; },
  async cheese(r) { const p = await buildProduct('cheese', r, 'trials/'), g = new THREE.Group(), t = new THREE.Group(); p.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(p); p.position.y -= (b.max.y + b.min.y) / 2; t.add(p); const s = new THREE.Group(); s.rotation.x = 64 * D2; s.add(t); g.add(s); let a = 0; return { g, live(k, now, dt) { a += dt * .5 * k; t.rotation.y = a; }, sway: .06 }; },
  async currency(r, low) {
    const g = new THREE.Group(), F = await Promise.all(['5', '1', '3'].map(n => pic(`assets/end/cu${n}.webp`))), W = .52, H = W * 66 / 150, side = ['#79b98c', '#8193a8', '#b98562'], st = [];
    const edge = c => { const k = document.createElement('canvas'); k.width = 8; k.height = 128; const x = k.getContext('2d'); for (let y = 0; y < 128; y++) { x.fillStyle = c; x.fillRect(0, y, 8, 1); x.fillStyle = `rgba(${Math.random() < .5 ? '255,255,250' : '20,20,20'},${Math.random() * .35})`; x.fillRect(0, y, 8, 1); } const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; return std('#fff', { map: t, roughness: .95 }); };
    F.forEach((t, i) => { const e = edge(side[i]), top = std('#fff', { map: t, roughness: .75 }), n = [3, 2, 1][i], o = new THREE.Group(); for (let k = 0; k < n; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(W, .05, H), [e, e, top, e, e, e]); b.position.set((Math.random() - .5) * .012, .026 + k * .054, (Math.random() - .5) * .012); b.rotation.y = (Math.random() - .5) * .05; const band = box(.06, .0525, H * 1.006, std('#efe3c8')); b.add(band); o.add(b); }
      o.position.set([-.64, 0, .64][i], 0, 0); o.rotation.y = [.06, 0, -.06][i]; g.add(o); st.push(o); });
    // one note of each stands up behind its bundle, so the drawing faces you; it bends like paper when the light comes
    let skip = false; const notes = F.map((t, i) => { const q = new THREE.PlaneGeometry(W, H, 16, 1), m = new THREE.Mesh(q, std('#fff', { map: t, side: THREE.DoubleSide, roughness: .75 })); m.position.set([-.64, 0, .64][i], [.285, .231, .177][i], -.13); m.rotation.set(-.2, [.06, 0, -.06][i], 0); g.add(m); return m; });
    return { g, live(k, now) { if (low && k > .004 && (skip = !skip)) return; notes.forEach((n, i) => { const p = n.geometry.attributes.position; for (let j = 0; j < p.count; j++) { const x = p.getX(j); p.setZ(j, .10 * k * x * x * 6 * .5 + .016 * k * Math.sin(now / 420 + x * 9 + i * 2)); } p.needsUpdate = true; n.geometry.computeVertexNormals(); }); }, sway: .07 };
  },
  async playable(r) { const p = await buildProduct('playable_box', r, 'trials/'); let tag = null; p.traverse(o => { if (o.name === 'swing_tag') tag = o; }); return { g: p, live(k, now) { if (tag) tag.rotation.z = .16 * k * Math.sin(now / 330); }, sway: .3 }; },
  async parrot() { const s = await glb('assets/models/fy_parrot.glb'), P = (c, r, m = 0) => std(c, { roughness: r, metalness: m, vertexColors: true }), M = { red: P('#f0142f', .24), orange: P('#ff7d1c', .3), teal: P('#16839f', .26), purple: P('#63259a', .26), tongue: P('#d3264a', .3), dark: P('#0b0a0c', .08), silver: P('#e2dfda', .24, .72), white: std('#fffaf0', { roughness: .3 }) }; s.traverse(o => { if (o.isMesh) o.material = M[o.material.name] || M.red; });
    const g = new THREE.Group(), i = new THREE.Group(); i.add(s); g.add(i); return { g, live(k, now) { const b = Math.abs(Math.sin(now / 260)); i.position.y = .05 * k * b; i.rotation.z = .07 * k * Math.sin(now / 260); i.scale.y = 1 - .03 * k * (1 - b); }, sway: .4 }; },
  async altura(r) { const p = await buildProduct('altura', r, 'trials/'), [pack, cup] = p.userData.parts || []; if (cup) { p.updateMatrixWorld(true); const a = new THREE.Box3().setFromObject(pack), b = new THREE.Box3().setFromObject(cup); cup.position.x += a.max.x - b.min.x - (b.max.x - b.min.x) * .12; cup.position.z += Math.max(0, a.max.z - b.min.z) * .5; } return { g: p, live() {}, sway: .3 }; },
  async kazaar(r) { const p = await buildProduct('kazaar', r, 'trials/'); let b = null; p.traverse(o => { if (o.userData.parts) b = o.userData.parts[1]; }); let a = b?.rotation.y || 0, v = 0; return { g: p, live(k, now, dt) { v += ((k > .5 ? 1.1 : 0) - v) * (1 - Math.exp(-dt * 2.5)); a += v * dt; if (b) b.rotation.y = a; }, sway: .12 }; },
  async albums() {
    const g = new THREE.Group(), [a, b, c] = await Promise.all(['1', '5', '4'].map(n => pic(`assets/end/al${n}.webp`))), S = .62, ed = std('#14100e'), sl = t => new THREE.Mesh(new THREE.BoxGeometry(S, S, .014), [ed, ed, ed, ed, std('#fff', { map: t, roughness: .8 }), ed]);
    const k = document.createElement('canvas'); k.width = k.height = 512; { const x = k.getContext('2d'); x.fillStyle = '#0a0a0b'; x.fillRect(0, 0, 512, 512); for (let r = 92; r < 252; r += 1.6) { x.strokeStyle = `rgba(${Math.random() < .5 ? '255,255,255' : '0,0,0'},${.03 + Math.random() * .09})`; x.beginPath(); x.arc(256, 256, r, 0, 7); x.stroke(); } x.save(); x.beginPath(); x.arc(256, 256, 84, 0, 7); x.clip(); x.drawImage(a.image, 172, 172, 168, 168); x.restore(); x.fillStyle = '#000'; x.beginPath(); x.arc(256, 256, 7, 0, 7); x.fill(); }
    const dt0 = new THREE.CanvasTexture(k); dt0.colorSpace = THREE.SRGBColorSpace; dt0.anisotropy = 8; const vin = new THREE.Mesh(new THREE.CylinderGeometry(S * .475, S * .475, .006, 64), [std('#08080a', { roughness: .3 }), std('#fff', { map: dt0, roughness: .28, metalness: .1 }), ed]), sp = new THREE.Group(); vin.rotation.x = Math.PI / 2; sp.add(vin);
    const f = new THREE.Group(), s1 = sl(a), face = s1.material[4], set = [a, b, c]; let a0 = 0, at = 0, lit = false; f.add(s1, sp); f.position.set(0, S / 2, 0); f.rotation.x = -.13; sp.position.set(.05, 0, -.012); g.add(f);
    // one cover at a time, so each is seen whole: every time the light comes back it is the next one
    return { g, warm: set, live(k2, now, dt) { if (k2 > .5) lit = true; else if (lit && k2 < .02) { lit = false; at = (at + 1) % 3; face.map = set[at]; } a0 -= dt * 2.6 * k2; vin.rotation.y = a0; sp.position.x = lerp(.05, S * .46, sm(k2)); }, sway: .05 };
  },
  async ryndia(r, low) {
    const g = new THREE.Group(), [t, bam] = await Promise.all([pic('assets/end/ryndia.webp', { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping }), pic('assets/end/bamboo.webp')]), bm = std('#caa56a', { map: bam, roughness: .6 }), pole = (x, y, l, z, r = .016) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 14), bm); m.position.set(x, y, 0); m.rotation.z = z; g.add(m); };
    pole(-.33, .4, .8, 0); pole(.33, .4, .8, 0); pole(0, .76, .86, Math.PI / 2, .014); for (const x of [-.33, .33]) { const f = new THREE.Mesh(new THREE.CylinderGeometry(.014, .014, .3, 12), bm); f.position.set(x, .015, 0); f.rotation.x = Math.PI / 2; g.add(f); }
    const W = .5, NX = low ? 28 : 40, NY = low ? 20 : 40, q = new THREE.PlaneGeometry(W, 1, NX, NY), P = q.attributes.position, uv = q.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * .5 + .25, uv.getY(i) * 1.05); const m = new THREE.Mesh(q, std('#fff', { map: t, side: THREE.DoubleSide, roughness: .95 })); g.add(m);
    const fr = new THREE.InstancedMesh(new THREE.CylinderGeometry(.0022, .0014, .05, 4), std('#c9b190'), 56), mt = new THREE.Matrix4(); g.add(fr); let skip = false;
    const shape = (k, now) => { const L = 1.12, sw = k * .5 + .5; for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { const u = i / NX - .5, s = (j / NY) * L - L * .43, dn = Math.abs(s), fall = C(dn / .4), fold = (Math.sin(u * 27 + .6) * .018 + Math.sin(u * 61) * .005) * fall, wv = .013 * k * fall * Math.sin(now / 380 + u * 6 + dn * 7);
          const top = Math.min(1, dn / .025), z = (s > 0 ? 1 : -1) * (.018 * top + .018 * fall) + fold + wv; P.setXYZ(j * (NX + 1) + i, u * W * (1 - .10 * fall), .777 - (dn < .025 ? .008 * top * top : dn - .017), z); if (j === NY && i % 1 === 0) { mt.makeTranslation(u * W * .9, .777 - dn + .017 - .022, z); fr.setMatrixAt(i, mt); } } P.needsUpdate = true; q.computeVertexNormals(); fr.count = NX + 1; fr.instanceMatrix.needsUpdate = true; };
    shape(0, 0); return { g, live(k, now) { if (low && k > .004 && (skip = !skip)) return; shape(k, now); }, sway: .1 };
  },
};

/* pause(): called between pieces of work, so building it never holds up the page · castle: the museum's own, if it is there · flies: how many butterflies */
export function createTorchRoom({ renderer, low = false, tall = false, pause = () => {}, castle = null, env: ownEnv = null, flies: nf = low ? 1 : 2, direct = false }) {
  const L = tall ? TALL : WIDE, scene = new THREE.Scene(); scene.background = new THREE.Color('#050303'); const cam = new THREE.PerspectiveCamera(25, 1, .5, 30), items = [], DZ = 8;
  const env = ownEnv || (() => { const pm = new THREE.PMREMGenerator(renderer), t = pm.fromScene(new RoomEnvironment(), .04).texture; pm.dispose(); return t; })();
  // the torch: a warm beam with one soft shadow, and the little light that bounces back off what it hits
  const spot = new THREE.SpotLight('#ffe6c4', 0, 0, low ? .33 : .33, .8, 2); spot.castShadow = true; spot.shadow.mapSize.setScalar(low ? 1024 : 2048); spot.shadow.camera.near = 1; spot.shadow.camera.far = 9; spot.shadow.bias = -.0006; spot.shadow.normalBias = .012; spot.shadow.radius = low ? 2 : 4;
  const back = new THREE.PointLight('#ffd0a0', 0, 3, 1.6), dim = new THREE.HemisphereLight('#8a93b4', '#1a100a', low ? .02 : .035); scene.add(spot, spot.target, back, dim);
  let dead = false;
  const ready = (async () => {
    const [pl, li] = await Promise.all([pic('assets/end/plaster.webp', { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping }), pic('assets/end/stone.webp', { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping })]); pl.repeat.set(6, 4);
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(18, 12), std('#7d746c', { map: pl, bumpMap: pl, bumpScale: 1.5, roughness: .95 })); wall.position.z = -.42; wall.receiveShadow = true; scene.add(wall);
    const lm = std('#b9a78e', { map: li, bumpMap: li, bumpScale: 1, roughness: .85 }); for (const [x0, x1, y] of L.ledges) { const w = x1 - x0, b = box(w, .085, .84, lm), uv = b.geometry.attributes.uv, n = b.geometry.attributes.normal; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 1.4, uv.getY(i) * (Math.abs(n.getY(i)) > .5 ? .6 : .07)); b.position.set((x0 + x1) / 2, y - .0425, 0); b.castShadow = b.receiveShadow = true; scene.add(b); }
    for (const id of Object.keys(L.at)) { await pause(); if (dead) return; try { const o = await MAKE[id](renderer, low, castle), [x, sh, z, h, ry, up = 0] = L.at[id], g = o.g; g.updateMatrixWorld(true); let bb = new THREE.Box3().setFromObject(g); const s = h / (bb.max.y - bb.min.y), hold = new THREE.Group(); g.position.set(g.position.x - (bb.min.x + bb.max.x) / 2, g.position.y - bb.min.y, g.position.z - (bb.min.z + bb.max.z) / 2); const inn = new THREE.Group(); inn.add(g); inn.scale.setScalar(s); hold.add(inn); hold.position.set(x, L.ledges[sh][2] + up, z); if (up) { const b = box(.62, up, .44, lm); b.position.set(x, L.ledges[sh][2] + up / 2, z); b.castShadow = b.receiveShadow = true; scene.add(b); } hold.rotation.y = ry; scene.add(hold);
        const ms = new Set(); g.traverse(c => { if (c.isMesh) { const M = Array.isArray(c.material) ? c.material : [c.material]; c.castShadow = M.every(m => !m.isMeshBasicMaterial && m.blending !== THREE.AdditiveBlending && !(m.transparent && m.opacity < .8)); c.receiveShadow = c.castShadow; M.forEach(m => { if (m.isMeshStandardMaterial) { m.envMap = env; m.userData.e0 = m.metalness > .5 ? 1.05 : .32; m.userData.g0 = m.emissiveIntensity; m.envMapIntensity = 0; ms.add(m); } }); } });
        hold.updateMatrixWorld(true); bb = new THREE.Box3().setFromObject(hold); const c = bb.getCenter(new THREE.Vector3()), sz = bb.getSize(new THREE.Vector3()); items.push({ id, name: WORKS3D[id][0], href: WORKS3D[id][1], hold, inn, ms: [...ms], live: o.live, warm: o.warm, sway: o.sway, ry, k: 0, c, sz, bb, turn: 0 }); o.live(0, 0, .016); } catch (e) { console.warn('[NavGod] torch', id, e); } }
  })();
  let W = 1, H = 1, V = L.view; const flies = [], v = new THREE.Vector3();
  // two or three red admirals that follow the light and settle on what you hold it on
  const wt = TL.load('assets/creature/wings.webp'); wt.colorSpace = THREE.NoColorSpace; wt.anisotropy = 4; for (let i = 0; i < nf; i++) { const b = new Butterfly3D(wt); b.group.traverse(o => { o.castShadow = false; }); scene.add(b.group); flies.push({ b, a: i * 3, x: i ? 5 : -5, y: 1, z: 1, h: 0, ph: i * 2.1, land: 0, on: null }); }
  let lift = 0; const aim = (x, y) => { cam.position.set(x * .05, .12 + y * .03 - lift, DZ); cam.lookAt(0, -lift, 0); };
  // drawn into its own smooth-edged picture, then put on the screen with the film look (so the museum's canvas needs no change)
  let rt = null, q = null; const qs = new THREE.Scene(), qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), size = () => { if (direct) return; const k = low ? .9 : Math.min(devicePixelRatio || 1, 1.5), w = Math.round(W * k), h = Math.round(H * k); if (!rt) { rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4 }); q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: rt.texture, depthTest: false, depthWrite: false })); q.frustumCulled = false; qs.add(q); } else rt.setSize(w, h); };
  const own = fn => { const r = renderer, s = r.shadowMap, k = [r.getRenderTarget(), s.autoUpdate, s.needsUpdate, r.clippingPlanes, r.toneMappingExposure, r.autoClear]; s.autoUpdate = false; s.needsUpdate = true; r.clippingPlanes = []; r.toneMappingExposure = 1.05; r.autoClear = true; try { fn(); } finally { r.setRenderTarget(k[0]); s.autoUpdate = k[1]; s.needsUpdate = k[2]; r.clippingPlanes = k[3]; r.toneMappingExposure = k[4]; r.autoClear = k[5]; } };
  const T = { x: 0, y: 0, on: 0 };   // the torch, in wall metres
  const room = { scene, cam, items, ready, T,
    resize(w, h, foot = 0) { W = w; H = h; cam.aspect = w / h; V = Math.max(L.view, 2 * L.half * h / w); cam.fov = 2 * Math.atan(V / 2 / DZ) / D2; // foot: css px kept free at the bottom for the words; the whole room slides up if the lowest name would touch them
const lo = L.ledges.reduce((m, l) => Math.min(m, l[2]), 9) - .115; lift = foot ? C((foot + 30 - h / 2 - lo * 1.055 * h / V) * V / h, -V * .05, V * .09) : 0; aim(0, 0); cam.updateProjectionMatrix(); size(); },
    get beam() { return 1.4 / V * H; },   // the light's circle on the page, css px
    wallAt: (px, py) => [(px / W * 2 - 1) * V / 2 * W / H, -(py / H * 2 - 1) * V / 2 - lift],
    // px,py: css pixels of the torch; on 0..1: how far it is switched on
    update(now, dt, px, py, on = 1) { const [x, y] = room.wallAt(px, py); T.x = x; T.y = y; T.on = on; spot.position.set(x * .78 + .35, y * .74 + .55, 4.1); spot.target.position.set(x, y, 0); spot.intensity = 128 * on; back.position.set(x, y, 1.15); back.intensity = 1.3 * on; aim(x, y);
      let best = null, bd = 1e9; for (const o of items) { const dx = Math.max(0, Math.abs(x - o.c.x) - o.sz.x * .32), dy = Math.max(0, Math.abs(y - o.c.y) - o.sz.y * .32), d = Math.hypot(dx, dy), want = on * sm(1 - (d - .1) / .72), hit = Math.hypot(x - o.c.x, y - o.c.y); if (d < .16 && hit < bd) { bd = hit; best = o; }
        o.k += (want - o.k) * (1 - Math.exp(-dt * 4.5)); if (Math.abs(want - o.k) < .002) o.k = want; const e = Math.round((.012 + .988 * o.k) * 100) / 100; if (e !== o.e) { o.e = e; for (const m of o.ms) { m.envMapIntensity = m.userData.e0 * e * on; m.emissiveIntensity = m.userData.g0 * e * on; } }
        const tn = o.k * o.sway * C((x - o.c.x) / .5, -1, 1); o.turn += (tn - o.turn) * (1 - Math.exp(-dt * 3)); o.hold.rotation.y = o.ry * (1 - o.k * .6) + o.turn;
        if (o.k > .004) { o.live(o.k, now, dt); o.wake = true; } else if (o.wake) { o.wake = false; o.live(0, now, dt); }   // asleep in the dark: nothing moves, nothing is sent to the graphics chip
        if (low) o.hold.visible = d < 1.75 || o.k > .004; }   // weak laptops do not even draw what the beam cannot reach
      room.near = on > .5 ? best : null;
      flies.forEach((f, i) => { const o = room.near; if (o !== f.on) { f.on = o; f.t = now; } const sit = !!o && now - f.t > 1300 + i * 900 && i === 0; let gx, gy, gz; if (sit) { gx = o.c.x + o.sz.x * .1; gy = o.bb.max.y + .035; gz = o.c.z + .05; } else { f.a += dt * (1.1 + i * .3) * (i % 2 ? -1 : 1); const w = Math.sin(now / 420 + f.ph) * .07; gx = x + Math.cos(f.a) * (.92 + w); gy = Math.max(y + .22 + Math.sin(f.a) * (.52 + w), -.42); gz = .9; }
        f.land += ((sit && Math.hypot(gx - f.x, gy - f.y) < .06 ? 1 : 0) - f.land) * (1 - Math.exp(-dt * 5)); const q = 1 - Math.exp(-dt * (sit ? 2.6 : 2)), ox = f.x, oy = f.y; f.x += (gx - f.x) * q; f.y += (gy - f.y) * q; f.z += (gz - f.z) * q; const vx = f.x - ox, vy = f.y - oy; if (Math.hypot(vx, vy) > .0008) { let d = Math.atan2(-vx, vy) - f.h; while (d > Math.PI) d -= 6.283; while (d < -Math.PI) d += 6.283; f.h += d * (1 - Math.exp(-dt * 6)); }
        const lt = C(1.25 - Math.hypot(f.x - x, f.y - y) * .55, .12, 1); f.b.pose({ x: f.x, y: f.y, z: f.z, heading: f.h * (1 - f.land), pitch: -.5 * f.land, scale: .115, flap: lerp(.2 + .95 * (.5 + .5 * Math.sin(now / 1000 * (19 + f.ph))), .25 + .35 * (.5 + .5 * Math.sin(now / 800)), f.land), bend: .12, shadow: 0, legs: f.land }); f.b.U.uFade.value = lt * on; }); },
    // where a piece is on the page: its middle, and just under its foot
    onScreen(o) { v.set(o.c.x, o.bb.min.y - .115, .42).project(cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; },
    render() { if (direct) return renderer.render(scene, cam); own(() => { renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.setRenderTarget(null); renderer.render(qs, qc); }); },
    // everything sent to the graphics chip beforehand, one small piece at a time: pictures, shaders (side by side), then each piece drawn once
    async warm() { await ready; if (!rt) room.resize(innerWidth, innerHeight); const tx = new Set(); scene.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) for (const k of ['map', 'bumpMap', 'metalnessMap']) if (m[k]) tx.add(m[k]); }); for (const o of items) for (const t of o.warm || []) tx.add(t); for (const t of tx) { await pause(); if (dead) return; try { renderer.initTexture(t); } catch (e) {} }
      const comp = o => { const p = renderer.getRenderTarget(); renderer.setRenderTarget(rt); try { return renderer.compileAsync(o, cam, scene).catch(() => {}); } finally { renderer.setRenderTarget(p); } }, js = [];
      for (const o of [...scene.children]) { await pause(); if (dead) return; js.push(comp(o)); } await Promise.all(js); const vis = items.map(o => o.hold.visible); spot.intensity = 1;
      for (const o of items) { await pause(); if (dead) return; items.forEach(x => (x.hold.visible = x === o)); spot.target.position.copy(o.c); own(() => { renderer.setRenderTarget(rt); renderer.render(scene, cam); }); } items.forEach((o, i) => (o.hold.visible = vis[i])); room.warmed = true; },
    dispose() { dead = true; if (!ownEnv) env.dispose(); rt?.dispose(); scene.traverse(o => { if (o.isMesh && !o.parent?.userData.shared) o.geometry.dispose(); }); } };
  return room;
}
