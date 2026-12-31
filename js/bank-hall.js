/* Hall 05, Redesign: "the Mint & the Pressing Plant", dressed as a marble bank hall.
   Cream marble walls over a green-marble dado with a brass rail, a cream and verde checker floor;
   the currency side gets a teller counter (brass grille, ₹500 bundles, a magnifier, a banker's lamp) under uncut press sheets,
   the end wall a round brass vault door standing ajar with a trolley of bundles; the album side a walnut listening console.
   Everything is unlit (baked-in vertex shading and brass matcaps, like Hall 04's newsroom): no new lights, no shadows to toggle.
   bankSteps() returns small build steps: the museum runs them one per frame during startup, then merges the still pieces. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { realDeck } from './turntable-real.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { libraryKit, potPlant } from './library-hall.js';

let seed = 11;
const R = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
const canvasTex = (draw, w, h, rep) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData.once = true;
  if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
};
const SERIF = 'Fraunces, Georgia, serif', SANS = 'Inter, system-ui, sans-serif';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z), near = (d, a, b) => Math.min(1, Math.max(0, (d - a) / (b - a)));
const bare = q => { const r = q.index ? q.toNonIndexed() : q; for (const k of Object.keys(r.attributes)) if (k !== 'position' && k !== 'normal') r.deleteAttribute(k); return r; };   // (brass needs no pictures: only shape)

/* (2026-12-26) a baked Blender piece (tools/bank/make_bank.py): its parts by name, and the one picture they share */
function parts(o) { const P = {}; let map = null; o.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(o.matrixWorld).invert();
  o.traverse(c => { if (!c.isMesh) return; const g = c.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, c.matrixWorld)); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); P[(/bk_\w+?(?=\.|_\d|$)/.exec(c.name) || /bk_\w+/.exec(c.parent?.name || '') || [c.name])[0].slice(3)] = g; map ||= c.material.map; }); map.anisotropy = 8; return [P, map]; }
const mirror = g => { const q = g.clone(); q.scale(-1, 1, 1); const ix = q.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } return q; };

/* pictures used in more than one place: one copy each, whoever asks first */
const shared = (world, url) => (world._sharedTex ||= {})[url] ||= (() => { const t = world.under(world.loader.load(url), url); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })();
export const bundleTexture = (world, k) => shared(world, `assets/wall/currency/bundle_${k}.jpg`);
export const recTexture = (world, id) => (world.recTex ||= {})[id] ||= shared(world, `assets/wall/albums/rec_${id}.jpg`);

export function bankSteps(world, hall, HALL_H) {
  const g = hall.group, W = hall.W, z0 = -hall.L / 2, z1 = z0 + 15.9, xw = W / 2;
  const low = world.gpu.tier === 'low', S = world.isMobile ? .38 : low ? .5 : 1;   // (phones too, 2026-11-29: half-size drawn textures, a quarter of the memory)   // built-in graphics: half-size canvases
  const K = world.benchKit(); world.deskMats(K); const { lit } = K;
  const brass = K.brassM, black = K.blackM;
  const shade = (kind, w, d, a, x, z) => { const s = world.shadowMesh(kind, w, d, a); s.rotation.x = -Math.PI / 2; s.position.set(x, .012, z); g.add(s); return s; };
  const add = (geo, m, x, y, z, parent = g) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); parent.add(o); return o; };
  const box = (w, h, d, col, m, x, y, z, parent) => add(lit(new THREE.BoxGeometry(w, h, d), col), m, x, y, z, parent);
  const rbox = (w, h, d, r, col, m, x, y, z, parent) => add(lit(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2, h / 2, d / 2) * .999), col), m, x, y, z, parent);
  const cyl = (r0, r1, h, m, x, y, z, seg = 20, parent) => add(new THREE.CylinderGeometry(r0, r1, h, seg), m, x, y, z, parent);
  const rod = (a, b, r, m = brass, parent = g) => { const d = b.clone().sub(a), o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 10), m);
    o.position.copy(a).add(b).multiplyScalar(.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); parent.add(o); return o; };
  const T = {};   // shared textures and materials, made in the first step
  const img = url => { const t = world.under(world.loader.load(url), url); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const spin = (o, speed, axis) => { o.userData.spin = speed; o.userData.spinAxis = axis; (world.spinners ||= []).push(o); };

  const N = libraryKit(world), B = f => 'assets/bank/' + f;   // the museum's newer finishes: turned brass, walnut, painted light
  const put = (geo, m, name, parent = g) => { const o = new THREE.Mesh(geo, m); if (name) o.name = name; o.raycast = () => {}; parent.add(o); return o; };
  const brassy = (list, name, parent = g) => put(mergeGeometries(list.map(bare)), N.brassM, name, parent);
  const softBrass = N.softBrassM ||= (() => { const m = N.brassM.clone(); m.onBeforeCompile = N.brassM.onBeforeCompile; m.customProgramCacheKey = N.brassM.customProgramCacheKey; m.roughness = .5; m.envMapIntensity = .72; m.emissiveIntensity = 1.5; return m; })();   // frames round the works: satin, no glints beside a picture
  const rail = (a, b, r, seg = 12) => N.rod(a, b, r, seg);
  /* metal that keeps Blender's light and adds the room moving over it as you walk (strong laptops; elsewhere the baked light alone) */
  const polish = map => { if (N.small) return new THREE.MeshBasicMaterial({ map }); const m = new THREE.MeshStandardMaterial({ map, metalness: 1, roughness: .36, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .74, envMap: N.env, envMapIntensity: .7 }); m.onBeforeCompile = N.brassM.onBeforeCompile; m.customProgramCacheKey = N.brassM.customProgramCacheKey; return m; };

  /* a ₹500 bundle (2026-12-26): five loose layers of notes whose edges you can see, a top note that lifts at its corners, a paper band */
  const EC = [[.50, .58, .72], [.78, .50, .36], [.36, .74, .50]], BW = .24, BD = .106, BH = .016;
  const bodyG = EC.map(col => { const L = []; for (let i = 0; i < 5; i++) { const h = BH / 5, q = new THREE.BoxGeometry(BW - .0006 - R() * .0022, h * .94, BD - .0006 - R() * .0018).toNonIndexed(); q.rotateY((R() - .5) * .012); q.translate((R() - .5) * .0016, -BH / 2 + (i + .5) * h, (R() - .5) * .0014);
      const u = q.attributes.uv, a = q.attributes.position; for (let k = 0; k < u.count; k++) u.setXY(k, .3 + i * .1, a.getY(k) * 30 + i * .13); L.push(q); }
    return N.paint(mergeGeometries(L), (x, y, z, o, nx, ny) => { const t = ny > .5 ? .8 : .62 + .34 * (y / BH + .5); o[0] = col[0] * t; o[1] = col[1] * t; o[2] = col[2] * t; }); });
  const topG = (() => { const q = new THREE.PlaneGeometry(BW, BD, 14, 6); q.rotateX(-Math.PI / 2); const a = q.attributes.position; for (let i = 0; i < a.count; i++) { const x = Math.abs(a.getX(i)) / (BW / 2), z = a.getZ(i) / (BD / 2) * Math.sign(a.getX(i) || 1), c = Math.max(0, x + z * .5 - 1.12); a.setY(i, BH / 2 + .0005 + c * c * .030 + (1 - x) * .0004); } return N.flat(q, .95); })();
  const bandG = N.paint(new THREE.BoxGeometry(.030, BH + .0016, BD + .0012).toNonIndexed(), (x, y, z, o, nx, ny) => { const t = ny > .5 ? .92 : .66; o[0] = .80 * t; o[1] = .73 * t; o[2] = .58 * t; });
  const plainM = new THREE.MeshBasicMaterial({ vertexColors: true });
  const bundle = (k, x, y, z, ry = 0, parent = g, top = true) => { const o = new THREE.Group(); o.position.set(x, y, z); o.rotation.y = ry; parent.add(o); put(bodyG[k], N.edgeM, '', o); if (top) put(topG, T.bundleM[k], '', o); else put(bandG, plainM, '', o); if (top) put(new THREE.BoxGeometry(.030, BH, BD + .0012).toNonIndexed().setAttribute('color', bandG.attributes.color), plainM, '', o); return o; };

  const stone = (a, b, c, k = 1, r = .004) => { const q = N.board(a, b, c, r, k), u = q.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * .62, u.getY(i) * .62); return q; };
  const PZ = hall.L / 2 - 2.99, PLW = 4.98;   // the album wall's plum panel: its middle and width (see addSalon)

  return [
    // ---------------------------------------------------------------- 1 · the room (2026-12-26): cream marble in slabs, verde panels in raised frames, a honed checker floor
    () => {
      T.creamM = new THREE.MeshBasicMaterial({ map: N.tex(B('cream.jpg')), vertexColors: true }); T.greenM = new THREE.MeshBasicMaterial({ map: N.tex(B('green.jpg')), vertexColors: true });
      const RL = z1 - z0, mid = (z0 + z1) / 2, HH = HALL_H, DH = 1.06, inX = xw - .0085;
      const tile = T.tile = N.tex(B('checker.jpg')); tile.repeat.set(W / 3.6, RL / 3.6);
      // (the lamps' warmth is in the stone's own colour: as a glow laid over it, it turned the dark tiles under the lamps brown)
      const warm = (x, z) => { let f = 0; for (const rz of [-hall.L / 4, hall.L / 4]) f += Math.exp(-(x * x + (z - rz) * (z - rz)) / 3.6); const lx = (x - PLAYER.side * 2.9) / 1.35, lz = (z - PLAYER.z - .4) / 1.2; return f + 1.1 * Math.exp(-(lx * lx + lz * lz)); };
      const floor = new THREE.Mesh(N.paint(new THREE.PlaneGeometry(W - .02, RL - .02, 20, 56), (x, y, z, o) => { const f = warm(x, mid - y); o[0] = 1 + .26 * f; o[1] = 1 + .16 * f; o[2] = 1 + .07 * f; }), new THREE.MeshBasicMaterial({ map: tile, vertexColors: true, color: new THREE.Color(.62, .61, .585) }));
      floor.rotation.x = -Math.PI / 2; floor.position.set(0, .004, mid); g.add(floor);
      world.floorShader?.(floor.material, 'redesign', { shine: .1, lod: 2.2 });   // honed, not wet: a breath of the room in it (.18 turned the dark tiles grey on strong graphics)
      // the walls: slabs 1.6 m wide, each cut from its own place in the block and book-matched to its neighbour, a hair of joint between
      const ringZ = [-hall.L / 4, hall.L / 4], lightAt = (x, y, z) => { let s = .50 + .14 * near(y, .9, 2.6) - .10 * near(y, 4.2, HH); s *= .74 + .26 * near(Math.min(xw - Math.abs(x) + (Math.abs(x) > xw - .1 ? 9 : 0), 9), 0, 1.1); s *= .74 + .26 * near(Math.min(z1 - z + (z > z1 - .1 ? 9 : 0), z - z0 + .5), 0, 1.2); for (const rz of ringZ) s += .055 * Math.exp(-(z - rz) * (z - rz) / 5) * Math.exp(-(y - 3.6) * (y - 3.6) / 5); return s * (.80 + .20 * near(y - DH, 0, .22)); };
      const tone = q => N.paint(q, (x, y, z, o) => { const s = lightAt(x, y, z); o[0] = s * 1.02; o[1] = s * .985; o[2] = s * .93; }), slabs = [], back = [], rows = [DH - .02, 2.86, 4.68, HH - .03];
      const wall = (len, M) => { const n = Math.round(len / 1.6), w = len / n, b = new THREE.PlaneGeometry(len, rows[3] - rows[0]); b.translate(0, (rows[3] + rows[0]) / 2, -.0065); b.applyMatrix4(M); back.push(N.paint(b, (x, y, z, o) => { o[0] = .20; o[1] = .175; o[2] = .14; }));
        for (let r = 0; r < 3; r++) { const h = rows[r + 1] - rows[r]; let u0 = 0, v0 = 0; for (let k = 0; k < n; k++) { if (k % 2 === 0) { u0 = R(); v0 = R(); } const q = new THREE.PlaneGeometry(w - .0032, h - .0032, 5, 5), u = q.attributes.uv; for (let i = 0; i < u.count; i++) { const t = k % 2 ? 1 - u.getX(i) : u.getX(i); u.setXY(i, u0 + t * w / 2.1, v0 + u.getY(i) * h / 2.1); } q.translate(-len / 2 + (k + .5) * w, (rows[r] + rows[r + 1]) / 2, 0); q.applyMatrix4(M); slabs.push(tone(q)); } } };
      const side = sx => new THREE.Matrix4().makeRotationY(-sx * Math.PI / 2).setPosition(sx * inX, 0, mid), end = new THREE.Matrix4().makeRotationY(Math.PI).setPosition(0, 0, z1 - .032);   // (clear of the baked wall behind)
      wall(RL, side(-1)); wall(RL, side(1)); wall(W, end);
      { const m = put(mergeGeometries(slabs), T.creamM, 'slabs'); m.userData.keep = true; const j = put(mergeGeometries(back), plainM, 'joints'); j.userData.keep = true; }
      // the dado: a raised verde moulding round a darker field, a cream bead, a skirting, a brass rail
      const D = [], BL = [], dress = (len, M) => { const n = Math.max(1, Math.round(len / 1.5)), w = len / n, add = (q, x, y, z) => { const r = q.index ? q.toNonIndexed() : q; if (z === 0 && y > .5 && y < .6) { const a = r.attributes.position, u = r.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, (a.getX(i) + x) * .7 + a.getZ(i) * .2, a.getY(i) * .7 + a.getZ(i) * .2); } r.translate(x, y, z); r.applyMatrix4(M); D.push(r); }, slab = stone;
        add(slab(len, DH, .030, .98), 0, DH / 2, 0); add(slab(len, .15, .040, .92), 0, .075, .020); add(slab(len, .05, .045, .95), 0, DH - .015, .022);
        if (len > .6) for (let k = 0; k < n; k++) { const x = -len / 2 + (k + .5) * w, pw = w - .16, ph = .66; add(N.mould(pw, ph, [[0, .012], [.002, .030], [.010, .036], [.020, .034], [.030, .024], [.038, .014]], 1.12), x, .585, 0); add(slab(pw - .13, ph - .13, .014, 1.2), x, .585, .016); const bl = bare(N.mould(pw - .088, ph - .088, [[0, .012], [0, .024], [.002, .026], [.006, .026], [.008, .024], [.008, .012]])); bl.translate(x, .585, 0); bl.applyMatrix4(M); BL.push(bl); } };
      const at = (sx, a, b) => { if (b - a > .06) dress(b - a, new THREE.Matrix4().makeRotationY(-sx * Math.PI / 2).setPosition(sx * inX, 0, (a + b) / 2)); }, pa = PZ - PLW / 2, pb = PZ + PLW / 2; at(-1, z0, z1); at(1, z0, pa); at(1, pb, z1); dress(W, end); for (const s of [-1, 1]) { const q = stone(.10, DH + .012, .07, 1); D.push(q.translate(s * (xw - .045), (DH + .012) / 2, z0 + .035)); } for (const sx of [-1, 1]) dress(2, new THREE.Matrix4().makeTranslation(sx * 3.5, 0, z0 + .012));
      { const q = mergeGeometries(D), c = q.attributes.color, a = q.attributes.position, nn = q.attributes.normal; for (let i = 0; i < c.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), s = (1 + .75 * Math.max(0, nn.getY(i)) - .62 * Math.max(0, -nn.getY(i))) * 1.62 * (.74 + .26 * near(y, 0, .5)) * (.72 + .28 * near(Math.abs(Math.abs(x) - xw) > .1 ? xw - Math.abs(x) : 9, 0, .8)) * (.74 + .26 * near(z1 - z > .1 ? z1 - z : 9, 0, .9)); c.setXYZ(i, c.getX(i) * s, c.getY(i) * s, c.getZ(i) * s); } const m = put(q, T.greenM, 'dado'); m.userData.keep = true; put(mergeGeometries(BL), softBrass, 'dado-lines'); }
      { const y = DH + .035, x = xw - .062; brassy([rail(V3(-x, y, z0 + .06), V3(-x, y, z1 - .062), .015), rail(V3(x, y, z0 + .06), V3(x, y, PZ - PLW / 2 - .03), .015), ...[-1, 1].map(s => rail(V3(s * x, y, z1 - .062), V3(s * 1.60, y, z1 - .062), .015)), ...[-1, 1].flatMap(s => Array.from({ length: s < 0 ? 9 : 5 }, (_, i) => rail(V3(s * x, y, z0 + .5 + i * 1.86), V3(s * (xw - .01), y - .02, z0 + .5 + i * 1.86), .007, 8)))], 'dado-rail'); }
    },
    () => {   // every soft shadow on this floor, in one picture: a wide shade from the lights above and a darker line where things touch
      const RL = z1 - z0, px = low || world.isMobile ? 48 : 96, tex = canvasTex((c, w, hh) => {
        const blot = (x, z, w0, d0, a, b, ry = 0, round = false) => { c.save(); c.translate((x + W / 2) * px, (z - z0) * px); c.rotate(-ry); c.filter = `blur(${b * px}px)`; c.fillStyle = `rgba(22,15,9,${a})`; c.beginPath(); if (round) c.ellipse(0, 0, w0 / 2 * px, d0 / 2 * px, 0, 0, 6.29); else c.rect(-w0 / 2 * px, -d0 / 2 * px, w0 * px, d0 * px); c.fill(); c.restore(); };
        const both = (x, z, w0, d0, a = 1, ry = 0, round = false) => { blot(x, z, w0 + .22, d0 + .22, .42 * a, .20, ry, round); blot(x, z, w0 + .02, d0 + .02, .62 * a, .035, ry, round); };
        for (const s of [-1, 1]) blot(s * (W / 2 + .02), (z0 + z1) / 2, .34, RL + 1, .42, .13); blot(0, z1 + .02, W, .34, .42, .13);
        const cx = TELLER.side * (xw - .4); blot(cx - TELLER.side * .12, TELLER.z, 1.1, TELLER.len + .1, .5, .16); blot(cx, TELLER.z, .76, TELLER.len + .02, .8, .04);   // the counter
        both(TELLER.side * 2.65, z1 - 1.35, .56, .88, .62); for (const a of [-1, 1]) for (const b of [-1, 1]) blot(TELLER.side * 2.65 + a * .30, z1 - 1.35 + b * .46, .05, .09, .8, .018);   // the trolley
        blot(0, z1 - .25, 3.1, .5, .5, .20);   // under the vault's frame and door
        const p = PLAYER, ex = p.side * (xw - .56); both(ex, p.z, .90, 1.06); both(0, .4, .44, 1.9, .7);   // the record's stand, the bench
        for (const a of [-1, 1]) for (const b of [-1, 1]) blot(a * .24, .4 + b * .96, .05, .05, .8, .016);
        for (const [dz, t] of [[-.55, .35], [1.35, -.35]]) both(p.side * 2.35, p.z + dz, .64, .66, .8, p.side * Math.PI / 2 + t); both(p.side * 2.95, p.z + .4, .52, .52, .8, 0, true); both(p.side * (xw - .5), p.z - 2.55, .34, .34, .95, 0, true); }, Math.round(W * px), Math.round(RL * px));
      const s = put(new THREE.PlaneGeometry(W, RL), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }), 'floor-shade'); s.rotation.x = -Math.PI / 2; s.position.set(0, .0145, (z0 + z1) / 2); s.renderOrder = 1;
    },
    () => {   // the ceiling: plaster panels with a small cornice, lit softly round each ring light
      const RL = z1 - z0, cy = HALL_H - .03, nx = 3, nz = 6, cw = W / nx, cl = RL / nz, L = [], add = q => L.push(q.index ? q.toNonIndexed() : q), pane = new THREE.PlaneGeometry(W, RL, 36, 60); pane.rotateX(Math.PI / 2); pane.translate(0, cy, (z0 + z1) / 2); add(N.flat(pane, .93));
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = -W / 2 + (i + .5) * cw, z = z0 + (j + .5) * cl, m = (a, b, prof, k) => add(N.put(N.mould(a, b, prof, k), x, cy, z, Math.PI / 2)); m(cw - .44, cl - .44, [[0, 0], [.004, .030], [.020, .045], [.050, .038], [.078, .016], [.090, 0]], 1); m(cw - .72, cl - .72, [[0, 0], [.004, .012], [.016, .018], [.030, .012], [.036, 0]], 1); }
      for (const [len, M] of [[RL, [-W / 2, 0, (z0 + z1) / 2, Math.PI / 2]], [RL, [W / 2, 0, (z0 + z1) / 2, -Math.PI / 2]], [W, [0, 0, z1, Math.PI]]]) { const pr = [[0, -.20], [.03, -.20], [.036, -.17], [.05, -.16], [.085, -.10], [.13, -.055], [.155, -.05], [.162, -.025], [.18, -.02], [.18, 0]], P = []; for (let j = 0; j < pr.length - 1; j++) { const [a, b] = pr[j], [c, d] = pr[j + 1], h = len / 2; for (const v of [[-h, b, a], [h, b, a], [h, d, c], [-h, b, a], [h, d, c], [-h, d, c]]) P.push(v[0], cy + v[1], v[2]); }
        const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); q.computeVertexNormals(); q.rotateY(M[3]); q.translate(M[0], 0, M[2]); add(N.flat(q, 1)); }
      const q = mergeGeometries(L), c = q.attributes.color, n = q.attributes.normal, a = q.attributes.position; for (let i = 0; i < c.count; i++) { const x = a.getX(i), z = a.getZ(i); let s = .42 + .20 * (n.getX(i) * .6 + n.getZ(i) * .5); for (const rz of [-hall.L / 4, hall.L / 4]) s += .15 * Math.exp(-((x * x) + (z - rz) * (z - rz)) / 3.2); s *= (.70 + .30 * near(Math.min(W / 2 - Math.abs(x), z1 - z, z - z0 + .3), 0, 1.4)) * c.getX(i); c.setXYZ(i, s, s * .905, s * .765); }
      const m = put(q, plainM, 'ceiling'); m.userData.keep = true;
    },

    // ---------------------------------------------------------------- 2 · the right wall is all currency (2026-12-26): past the notes, the teller counter (Blender: bk_teller, bk_things), press sheets above
    () => {
      T.bundleM = [1, 2, 3].map(k => new THREE.MeshBasicMaterial({ map: bundleTexture(world, k), vertexColors: true }));
      T.noteM = [1, 2, 3].map(k => new THREE.MeshBasicMaterial({ map: img(`assets/wall/currency/note_${k}.jpg`) }));
      const sd = TELLER.side, face = -sd * Math.PI / 2, zc = TELLER.z, len = TELLER.len, cx = sd * (xw - .4), top = 1.02, front = cx - sd * .36, nb = 4, bay = len / nb, gx = cx + sd * .1;
      const at = (q, dz) => { const c = q.clone(); c.applyMatrix4(new THREE.Matrix4().makeRotationY(face).setPosition(cx, 0, zc + dz)); return c; };
      world.prop('bk_teller').then(o => { if (!o) return; const [P, map] = parts(o), L = [], bm = mirror(P.bay); for (let i = 0; i < nb; i++) L.push(at(i % 2 ? bm : P.bay, (i - 1.5) * bay)); for (let i = 0; i <= nb; i++) L.push(at(P.col, (i - nb / 2) * bay)); const m = put(mergeGeometries(L), new THREE.MeshBasicMaterial({ map }), 'teller'); m.userData.keep = true; world.compileOnly?.([m]); });
      // its two ends: walnut cheeks, the marble's return, the head's return
      { const ends = []; for (const q of [-1, 1]) { const z = zc + q * (len / 2 + .008); ends.push(N.put(N.board(.72, top - .1, .02, .003, .62), cx, .1 + (top - .1) / 2, z, 0, 0, 0), N.put(N.board(.11, .40, .02, .003, .8), gx, 2.665, z), N.put(N.board(.20, .066, .026, .004, .8), gx, 2.842, z)); } put(mergeGeometries(ends), N.woodM, 'teller-ends');
        const sh = new THREE.Shape(); sh.moveTo(-.40, 0); sh.lineTo(.445, 0); sh.absarc(.445, .025, .025, -Math.PI / 2, Math.PI / 2, false); sh.lineTo(-.40, .05); const E = [-1, 1].map(q => { const e = new THREE.ExtrudeGeometry(sh, { depth: .014, bevelEnabled: false, curveSegments: 8 }), u = e.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * .5, u.getY(i) * .5); e.rotateY(sd < 0 ? 0 : Math.PI); e.translate(cx, top + .01, zc + q * (len / 2 + .007) - (sd < 0 ? .007 : -.007)); return N.paint(e, (x, y, z, o) => { o[0] = .80; o[1] = .76; o[2] = .69; }); }); put(mergeGeometries(E), T.creamM, 'top-ends'); }
      // lettering: the head, and one small plate a till
      { const sign = canvasTex((c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#d9b970'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `600 ${h * .56}px ${SERIF}`; c.letterSpacing = `${h * .06}px`; c.fillText('Currency Exchange', w * .5, h * .53); }, 2048 * S, 104 * S);
        const p = put(new THREE.PlaneGeometry(len, .2336), new THREE.MeshBasicMaterial({ map: sign, transparent: true, depthWrite: false }), 'sign'); p.rotation.y = face; p.position.set(gx - sd * .0575, 2.645, zc);
        const pl = canvasTex((c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#241403'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `600 ${h / 4 * .50}px ${SERIF}`; for (let i = 0; i < 4; i++) c.fillText('Cashier ' + (i + 1), w / 2, (i + .53) * h / 4); }, 512, 672), Q = [];
        for (let i = 0; i < nb; i++) { const q = new THREE.PlaneGeometry(.40, .131), u = q.attributes.uv; for (let k = 0; k < 4; k++) u.setY(k, 1 - (i + 1 - u.getY(k)) / 4); q.rotateY(face); q.translate(gx - sd * .0215, 1.74, zc + (i - 1.5) * bay * sd); Q.push(q); } put(mergeGeometries(Q), new THREE.MeshBasicMaterial({ map: pl, transparent: true, depthWrite: false }), 'plates'); }
      const lx = front + sd * .2, ly = top + .0605, nr = face, dark = (w, d, a, x, z, kind = 'rect') => { const s = world.shadowMesh(kind, w * 1.45, d * 1.45, a); s.rotation.x = -Math.PI / 2; s.position.set(x, ly + .0008, z); s.raycast = () => {}; s.renderOrder = 1; g.add(s); return s; };
      // from the vault side to the door side, each with room round it: counting machine, lamp, bundles on their tray, a loose pair, a note under the glass, three notes fanned, the bell, a lamp, the ledger, the stamp
      world.prop('bk_things').then(o => { if (!o) return; const [P, map] = parts(o), L = [], set = (n, dz, ry = 0, dx = 0) => { const c = P[n].clone(); c.applyMatrix4(new THREE.Matrix4().makeRotationY(face + ry).setPosition(lx + sd * dx, ly, zc + dz)); L.push(c); };
        for (const dz of LAMPS) set('lamp', dz, 0, .05); set('count', -1.62, .10, .03); set('bell', .98); set('ledger', 1.76, .06, .02); set('stamp', 2.16, -.12); const m = put(mergeGeometries(L), new THREE.MeshBasicMaterial({ map }), 'counter-things');
        const G = []; for (const dz of LAMPS) { const c = P.glass.clone(); c.applyMatrix4(new THREE.Matrix4().makeRotationY(face).setPosition(lx + sd * .05, ly, zc + dz)); G.push(c); } const gm = N.small ? m.material : new THREE.MeshStandardMaterial({ map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .8, metalness: .1, roughness: .10, envMap: N.env, envMapIntensity: .8 }); if (gm !== m.material) { gm.color.set('#4a4a4a'); gm.onBeforeCompile = N.brassM.onBeforeCompile; gm.customProgramCacheKey = N.brassM.customProgramCacheKey; } const gl = put(mergeGeometries(G), gm, 'lamp-glass'); m.userData.keep = gl.userData.keep = true; world.compileOnly?.([m, gl]); });
      const LAMPS = [1.33, -2.04]; for (const dz of LAMPS) { dark(.17, .17, .55, lx + sd * .05, zc + dz, 'round'); const pool = put(new THREE.PlaneGeometry(.52, .40), T.poolM ||= new THREE.MeshBasicMaterial({ map: world.softTex(), color: '#fff0cf', transparent: true, opacity: .20, depthWrite: false })); pool.rotation.x = -Math.PI / 2; pool.rotation.z = Math.PI / 2; pool.position.set(lx, ly + .0012, zc + dz); }
      dark(.24, .26, .6, lx + sd * .03, zc - 1.62); dark(.10, .10, .6, lx, zc + .98, 'round'); dark(.34, .49, .5, lx + sd * .02, zc + 1.76); dark(.12, .20, .5, lx, zc + 2.16);
      // the bundles, on a brass tray with a turned edge
      { const tz = zc - .92, w = .34, d = .98; dark(w, d, .55, lx, tz); const f = N.mould(d, w, [[0, 0], [0, .012], [.003, .016], [.008, .016], [.012, .006]]); f.rotateX(-Math.PI / 2); f.rotateY(Math.PI / 2); f.translate(lx, ly, tz); put(bare(f), softBrass, 'tray'); { const b = N.paint(new THREE.BoxGeometry(w - .02, .005, d - .02, 6, 1, 14).toNonIndexed(), (x, y, z, o) => { const t = .6 + .5 * near(Math.min(w / 2 - Math.abs(x), d / 2 - Math.abs(z)), 0, .08); o[0] = .022 * t; o[1] = .066 * t; o[2] = .045 * t; }); put(b.translate(lx, ly + .003, tz), N.coverM, 'tray-bed'); }
        [-.62, -.92, -1.22].forEach((dz, k) => { const n = [6, 7, 5][k]; for (let i = 0; i < n; i++) bundle(k, lx + (R() - .5) * .006, ly + .006 + BH / 2 + i * (BH + .0011), zc + dz + (R() - .5) * .006, nr + (R() - .5) * .07, g, i === n - 1); }); }
      dark(.20, .28, .45, lx, zc - .215); bundle(0, lx + sd * .015, ly + BH / 2, zc - .22, nr + .30, g, false); bundle(2, lx - sd * .006, ly + BH * 1.5 + .001, zc - .205, nr + .12);
      const note = (k, x, y, z, ry, lift = .004) => { const ge = new THREE.PlaneGeometry(.24, .106, 12, 4), a = ge.attributes.position; for (let i = 0; i < a.count; i++) { const t = a.getX(i) / .12, v = a.getY(i) / .053; a.setZ(i, lift * (t * t * .7 + Math.max(0, t * v - .3) * .8)); } ge.rotateX(-Math.PI / 2); const o = add(ge, T.noteM[k], x, y, z); o.rotation.y = ry; return o; };
      // a note under the magnifier, on a small leather pad
      { const NZ = .16; dark(.18, .32, .45, lx, zc + NZ); const pad = N.paint(new RoundedBoxGeometry(.17, .006, .31, 2, .0028).toNonIndexed(), (x, y, z, o, nx, ny) => { const t = .5 + .5 * ny, e = Math.min(.085 - Math.abs(x), .155 - Math.abs(z)), l = e > .008 && e < .0095 ? 2.2 : 1; o[0] = .020 * t * l; o[1] = .058 * t * l; o[2] = .040 * t * l; }); pad.translate(lx, ly + .003, zc + NZ); put(pad, N.coverM, 'pad');
        note(0, lx, ly + .0068, zc + NZ, nr, 0);
        const lens = new THREE.Group(); lens.position.set(lx - sd * .02, ly + .17, zc + NZ - .02); lens.rotation.set(0, face, 0); g.add(lens);
        const tilt = new THREE.Group(); tilt.rotation.x = -1.05; lens.add(tilt);
        // (2026-11-29) a real lens: each point traces your eye's ray down to the note and reads it nearer the lens's centre, so the note swells under the glass and shifts as you move
        const LU = { uMap: { value: T.noteM[0].map }, uInv: { value: new THREE.Matrix4() }, uY: { value: ly + .011 }, uC: { value: new THREE.Vector3() }, uN: { value: new THREE.Vector3() }, uK: { value: 2.1 } };
        const lensDisc = new THREE.Mesh(new THREE.CircleGeometry(.085, 48), new THREE.ShaderMaterial({ uniforms: LU,
          vertexShader: 'varying vec3 vW; varying vec2 vUv; void main(){ vUv=uv; vW=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }',
          fragmentShader: `uniform sampler2D uMap; uniform mat4 uInv; uniform float uY, uK; uniform vec3 uC, uN; varying vec3 vW; varying vec2 vUv;
            void main(){ vec3 rd=normalize(vW-cameraPosition); float t=(uY-vW.y)/rd.y; vec3 hit=vW+rd*t;
              vec3 rc=normalize(uC-cameraPosition); vec3 c0=uC+rc*((uY-uC.y)/rc.y);
              hit=uN+(hit-c0)/uK; vec3 q=(uInv*vec4(hit,1.)).xyz; vec2 uv=vec2((q.x+.12)/.24,(.053-q.z)/.106);
              vec3 col=(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.)?vec3(.16,.11,.07):texture2D(uMap,uv).rgb;
              float r=length(vUv-.5)*2.; col*=1.-.35*smoothstep(.6,1.,r); col+=vec3(1.)*smoothstep(.12,0.,length(vUv-vec2(.36,.7)))*.35;
              gl_FragColor=vec4(col,1.); }` }));
        const noteL = new THREE.Matrix4().compose(new THREE.Vector3(lx, ly + .01, zc + NZ), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), nr), new THREE.Vector3(1, 1, 1));   // the note's place in the hall (the note itself gets merged away)
        lensDisc.onBeforeRender = () => { LU.uInv.value.multiplyMatrices(g.matrixWorld, noteL); LU.uY.value = LU.uInv.value.elements[13] + .001; LU.uN.value.setFromMatrixPosition(LU.uInv.value); LU.uInv.value.invert(); lensDisc.getWorldPosition(LU.uC.value); };
        tilt.add(lensDisc); const hoop = N.lathe([[.0845, -.007], [.090, -.0075], [.0935, -.005], [.0945, 0], [.0935, .005], [.090, .0075], [.0845, .007]], N.small ? 40 : 64); hoop.rotateX(Math.PI / 2); tilt.add(new THREE.Mesh(bare(hoop), N.brassM));
        const bx = lx + sd * .05, bz = zc + NZ + .235, y2 = ly + .205; dark(.10, .10, .55, bx, bz, 'round'); brassy([N.lathe([[0, .030], [.008, .029], [.012, .022], [.030, .017], [.044, .012], [.050, .006], [.050, 0]]).translate(bx, ly, bz), rail(V3(bx, ly + .02, bz), V3(bx, y2 + .02, bz), .0052), new THREE.SphereGeometry(.0105, 16, 12).translate(bx, y2, bz), new THREE.SphereGeometry(.0075, 14, 10).translate(bx, y2 + .026, bz), rail(V3(bx, y2, bz), V3(lx - sd * .012, y2 - .006, zc + NZ + .066), .0042)], 'glass-stand'); }
      dark(.15, .30, .4, lx + sd * .02, zc + .66); [[0, -.30], [1, 0], [2, .30]].forEach(([k, a], i) => note(k, lx + sd * .02 + Math.sin(a) * .05, ly + .002 + i * .0022, zc + .68 - i * .02, nr + a, .005));
      world.prop('mantel_clock_01', { env: 1 }).then(o => { if (!o) return; world.placeProp(g, o, cx + sd * .03, top + .06, zc + .40, face); });
      // three uncut sheets, hanging from a brass rail by two clips each, a little curl left in the paper
      { const sx = sd * (xw - .05), railY = 5.24, rx = sd * (xw - .085), BR = [rail(V3(rx, railY, zc - len / 2 + .1), V3(rx, railY, zc + len / 2 - .1), .011, 14)]; for (const q of [-1, 1]) { const z = zc + q * (len / 2 - .1); BR.push(new THREE.SphereGeometry(.019, 16, 12).translate(rx, railY, z)); } for (const dz of [-1.9, 0, 1.9]) BR.push(rail(V3(rx, railY, zc + dz * 1.12), V3(sd * (xw - .01), railY, zc + dz * 1.12), .006), N.put(N.lathe([[0, .008], [.016, .007], [.021, 0]], 18), sd * (xw - .011), railY, zc + dz * 1.12, 0, 0, sd * Math.PI / 2));
        [-1.5, 0, 1.5].forEach((dz, k) => { const w = 1.20, h = 1.46, q = new THREE.PlaneGeometry(w, h, 14, 18), a = q.attributes.position, curl = (x, y) => { const v = .5 - y / h, e = Math.abs(x) / (w / 2); return .004 + .030 * Math.pow(v, 5) + .010 * e * e * v + .003 * Math.sin(x * 5 + k) * v; }; for (let i = 0; i < a.count; i++) a.setZ(i, curl(a.getX(i), a.getY(i)));
          q.computeVertexNormals(); N.paint(q, (x, y, z, o, nx, ny) => { const t = .90 + .5 * ny; o[0] = t; o[1] = t * .985; o[2] = t * .95; }); const s = put(q, new THREE.MeshBasicMaterial({ map: img(`assets/wall/currency/sheet_${k + 1}.jpg`), vertexColors: true }), 'sheet'); s.rotation.set(0, face, (k - 1) * .006); s.position.set(sx, railY - .075 - h / 2, zc + dz);
          const d = world.shadowMesh('rect', w * 1.22, h * 1.18, .34); d.rotation.y = face; d.position.set(sd * (xw - .012), railY - .13 - h / 2, zc + dz + .02); d.raycast = () => {}; g.add(d);
          for (const cz of [-.44, .44]) { const z = zc + dz + cz; BR.push(new THREE.TorusGeometry(.017, .0028, 8, 20).translate(rx, railY, z), rail(V3(rx, railY - .017, z), V3(sx, railY - .055, z), .0028, 8), new RoundedBoxGeometry(.016, .040, .034, 2, .004).translate(sx - sd * .004, railY - .075, z), N.put(new THREE.CylinderGeometry(.007, .007, .040, 12), sx - sd * .006, railY - .056, z, Math.PI / 2)); } });
        brassy(BR, 'sheet-rail'); }
    },

    // ---------------------------------------------------------------- 3 · the vault door, ajar in the end wall (kept quiet: spun brass, two grooves, a plain wheel), bundles on a trolley beside it
    () => {
      const VY = 1.85, VZ = z1 - .02, RO = 1.5, D = .42, F = VZ - D;
      // (2026-11-29, his pick "C") the strongroom behind the door: the disc in the opening ray-casts a real-looking room ("interior mapping"), so it shifts with you like real depth.
      // (2026-12-26) its walls are pictures of a modelled room: deposit boxes at the sides, shelves of his own bundles at the back (tools/bank/make_bank.py shelves|boxes)
      const boxes = N.tex(B('vault_box.jpg')), backT = N.tex(B('vault_back.jpg'), false);
      const vfloor = T.tile;   // (the hall's own floor picture: the shader tiles it itself)
      const roomU = { uBox: { value: boxes }, uBack: { value: backT }, uFloor: { value: vfloor }, uCam: { value: new THREE.Vector3() }, uW: { value: 3.4 }, uH: { value: 3.5 }, uD: { value: 3.6 }, uY0: { value: -VY }, uGlow: { value: .55 } };
      const roomM = new THREE.ShaderMaterial({ uniforms: roomU,
        vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `uniform sampler2D uBox, uBack, uFloor; uniform vec3 uCam; uniform float uW, uH, uD, uY0, uGlow; varying vec3 vP;
          void main(){
            vec3 ro = uCam, rd = normalize(vP - uCam);
            float tx = (sign(rd.x) * uW * .5 - ro.x) / rd.x, ty = (rd.y > 0.0 ? uY0 + uH - ro.y : uY0 - ro.y) / rd.y, tz = (-uD - ro.z) / rd.z;
            float t = min(min(tx, ty), tz); vec3 p = ro + rd * t, col;
            if (t == tz) col = texture2D(uBack, vec2(p.x / uW + .5, (p.y - uY0) / uH)).rgb * 1.5;
            else if (t == tx) col = texture2D(uBox, vec2(-p.z * sign(rd.x) / 1.0, p.y / .8)).rgb * 1.0;
            else if (rd.y < 0.0) col = texture2D(uFloor, p.xz / 3.6).rgb * .6;
            else { float gl = 1.0 - smoothstep(.15, 1.2, length(p.xz - vec2(0.0, -uD * .5))); col = vec3(1.0, .86, .62) * (.3 + 1.9 * gl); }
            float depth = clamp(-p.z / uD, 0.0, 1.0), up = smoothstep(uY0, uY0 + uH, p.y);
            col *= mix(1.25, .5, depth) * (.62 + .55 * up) * vec3(1.06, .95, .8) * uGlow;
            gl_FragColor = vec4(col, 1.0);
          }` });
      const back = new THREE.Mesh(new THREE.CircleGeometry(RO, 64), roomM); back.rotation.y = Math.PI; back.position.set(0, VY, VZ - .075); g.add(back);   // (in front of the dado and its rail, which showed through the opening's foot)
      back.onBeforeRender = (r, sc, cam) => { roomU.uCam.value.copy(cam.position); back.worldToLocal(roomU.uCam.value); };   // the camera, in the disc's own frame (the room lies behind it, along -z)
      const A0 = .38, A1 = 1.72;   // (2026-12-11, his pick) it rests ajar, a line of warm light round its edge; a click swings it wide
      const pivot = new THREE.Group(); pivot.position.set(-RO, VY, F); pivot.rotation.y = A0; pivot.userData.dynamic = true; g.add(pivot);
      const wheel = new THREE.Group(); wheel.position.set(RO, 0, -.150); pivot.add(wheel);
      // (2026-12-26) the frame in steps, the door a thick steel plug with its bolts, hinge and dial, the spoked wheel (Blender: bk_vault)
      world.prop('bk_vault').then(o => { if (!o) return; const [P, map] = parts(o), m = polish(map), F0 = put(P.frame, m, 'vault-frame'), D0 = put(P.door, m, 'vault-door', pivot), W0 = put(P.wheel, m, 'vault-wheel', wheel); F0.rotation.y = D0.rotation.y = W0.rotation.y = Math.PI; F0.position.set(0, VY, VZ + .012); D0.position.set(RO, 0, 0); F0.userData.keep = true;
        const sh = world.shadowMesh('round', 1.25, 1.25, .5); sh.rotation.y = Math.PI; sh.position.set(RO + .02, -.05, -.050); sh.raycast = () => {}; pivot.add(sh); world.compileOnly?.([F0, D0, W0]); });
      // (2026-12-11, his pick: the vault comes alive) click: the wheel spins, the door swings wide and the strongroom brightens. Click again (or walk away) and it shuts.
      { const hit = new THREE.Mesh(new THREE.CircleGeometry(RO + .3, 32), new THREE.MeshBasicMaterial({ visible: false })); hit.rotation.y = Math.PI; hit.position.set(0, VY, F - .25); g.add(hit);
        hit.userData = { type: 'vault' }; world.interactive.push(hit); (hall.extras ||= []).push(hit);
        const ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2, seg = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
        const END = 2.6, V = world.vault = { t: 0, dir: 0, open: false, toggle() { this.open = !this.open; this.dir = this.open ? 1 : -1.4; } };
        const pose = t => {
          wheel.rotation.z = -ease(seg(t, 0, 1.1)) * Math.PI * 3;
          pivot.rotation.y = A0 + (A1 - A0) * ease(seg(t, .75, 2.6));
          roomU.uGlow.value = .55 + .75 * ease(seg(t, .75, 2.6));
        };
        pose(0);
        const cp = new THREE.Vector3(), vw = new THREE.Vector3(0, VY, VZ);
        (world.tickers ||= []).push((tt, dt) => {
          if (V.open && (world._vaultChk = (world._vaultChk || 0) + 1) % 20 === 0) { g.updateMatrixWorld(); if (world.camera.position.distanceTo(g.localToWorld(cp.copy(vw))) > 9) V.toggle(); }   // walked away: it closes behind you
          if (!V.dir) return; V.t = Math.min(END, Math.max(0, V.t + dt * V.dir)); pose(V.t); if (V.t === 0 || V.t === END) V.dir = 0; });
      }
      // a brass trolley of bundles, on the currency side of the vault: bent tube, two walnut shelves with a gallery rail, rubber tyres
      { const tx = TELLER.side * 2.65, tz = z1 - 1.35, tw = .60, tl = .92, q = [], ty = []; for (const sx of [-1, 1]) { const x = tx + sx * tw / 2, za = tz - tl / 2, zb = tz + tl / 2; q.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(x, .10, za), V3(x, .55, za), V3(x, .90, za), V3(x, .985, za - .035), V3(x, 1.0, za - .10)], false, 'catmullrom', .3), 24, .0125, 10), rail(V3(x, .10, zb), V3(x, .955, zb), .0125), new THREE.SphereGeometry(.0165, 14, 10).translate(x, .962, zb));
          for (const [z, k] of [[za, 0], [zb, 1]]) { ty.push(N.put(new THREE.TorusGeometry(.040, .011, 10, 28), x, .052, z, 0, Math.PI / 2)); q.push(N.put(new THREE.CylinderGeometry(.031, .031, .012, 20), x, .052, z, 0, 0, Math.PI / 2), rail(V3(x - .017, .052, z), V3(x + .017, .052, z), .005), ...[-1, 1].map(s => new THREE.BoxGeometry(.003, .062, .018).translate(x + s * .015, .078, z))); }
          for (const y of [.36, .935]) q.push(rail(V3(x, y, za), V3(x, y, zb), .0062)); } q.push(rail(V3(tx - tw / 2, 1.0, tz - tl / 2 - .10), V3(tx + tw / 2, 1.0, tz - tl / 2 - .10), .0125)); for (const y of [.36, .935]) for (const s of [-1, 1]) q.push(rail(V3(tx - tw / 2, y, tz + s * tl / 2), V3(tx + tw / 2, y, tz + s * tl / 2), .0062)); brassy(q, 'trolley'); put(mergeGeometries(ty.map(bare)), N.blackM, 'tyres');
        put(mergeGeometries([.26, .84].map((y, i) => N.put(N.board(tw - .02, .024, tl - .02, .006, i ? .95 : .6), tx, y, tz))), N.woodM, 'trolley-shelves');
        const stack = (y, nx, nz, ny) => { for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const k = (i + j * 2) % 3, n = Math.max(1, ny - (R() * 3 | 0)); for (let c = 0; c < n; c++) bundle(k, tx - (nx - 1) * .0555 + i * .111 + (R() - .5) * .004, y + BH / 2 + c * (BH + .0011), tz - (nz - 1) * .135 + j * .27 + (R() - .5) * .006, Math.PI / 2 + (R() - .5) * .05, g, c === n - 1); } };
        stack(.8525, 5, 3, low ? 4 : 6); stack(.2725, 5, 3, low ? 3 : 4); }
    },

    // ---------------------------------------------------------------- 4 · the left wall is all records: past the covers, a listening console where the visitor picks what plays
    () => {
      const sd = PLAYER.side, face = -sd * Math.PI / 2, zc = PLAYER.z, cx = sd * (xw - .56), len = 3.0, H0 = .17, top = .79, CD = .74;   // a deep console, so a big turntable sits on it
      // (2026-11-29, his pick "C") the turntable stands on a block of real verde marble with a brass plinth and a brass lip, like a museum piece
      const PW = .92, PL = 1.08;   // plinth footprint (the big display turntable is .71 x .85)
      { const q = [stone(PW, top - .022, PL, 2.05, .007), stone(PW, .024, PL, 2.3, .006)]; q[0].translate(cx, .034 + (top - .022) / 2, zc); q[1].translate(cx, top - .0075, zc); const m = mergeGeometries(q), c = m.attributes.color, a = m.attributes.position, n = m.attributes.normal; for (let i = 0; i < c.count; i++) { const s = (.50 + .50 * near(a.getY(i), .03, .6)) * (n.getY(i) > .5 ? 1.15 : Math.abs(n.getZ(i)) > .5 ? .82 : 1); c.setXYZ(i, c.getX(i) * s, c.getY(i) * s, c.getZ(i) * s); } put(m, T.greenM, 'plinth');   // solid verde, a little rounded at the corners
        put(new THREE.BoxGeometry(PW - .06, .034, PL - .06).translate(cx, .017, zc), N.blackM, 'plinth-foot'); brassy([new RoundedBoxGeometry(PW + .003, .006, PL + .003, 1, .001).translate(cx, .037, zc), new RoundedBoxGeometry(PW - .004, .007, PL - .004, 1, .001).translate(cx, top - .0225 + .001, zc)], 'plinth-lines'); }
      const T0 = top + .005;
      // the turntable: whichever record the visitor picks
      const tt = new THREE.Group(); tt.position.set(cx, T0, zc); tt.scale.setScalar(1.7); g.add(tt);   // a big display turntable: the record reads from the stop
      const arm = new THREE.Group(); arm.userData.dynamic = true; arm.position.set(sd * .19, .125, .2); tt.add(arm);   // (2026-12-11, his ask) the tonearm moves: it lifts off and swings out when the record changes, swings back and drops in the groove, and then the record turns
      const deck = world.deck = realDeck(world, { tt, sd, arm, T0, wood: K.woodM.map });   // (2026-12-20) the reels' deck: see turntable-real.js
      const recG = new THREE.CircleGeometry(.158, 96); recG.rotateX(-Math.PI / 2);
      const picT = Object.fromEntries(RECORDS.map(r => [r.file, img(`assets/wall/albums/pic_${r.file}.jpg`)]));   // (2026-11-29) picture discs: the whole cover on the record's face
      const recM = deck.record({ map: picT['01'] });
      const disc = add(recG, recM, 0, .1, 0, tt); spin(disc, -.55, 'y');   // turning slowly enough to read the cover
      // (2026-12-11, his ask) the listening corner a little warm: lamp-light pools on the floor and the wall, nothing lit (a picture of warm light, so no new lights)
      { const glow = T.glow ||= canvasTex((c, w, h) => { const gr = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.45, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); }, 256, 256);
        const pool = (w, h, col, a, x, y, z, ry, rx) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: glow, color: new THREE.Color(col).multiplyScalar(a), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
          m.position.set(x, y, z); m.rotation.set(rx || 0, ry || 0, 0, 'YXZ'); m.raycast = () => {}; g.add(m); return m; };
        pool(3.4, 2.6, '#ffb066', .10, sd * (xw - .015), 1.35, zc + .1, face);             // on the wall behind the turntable
        pool(1.3, 1.3, '#ffc98a', .05, cx, top + .03, zc, 0, -Math.PI / 2);                // on the turntable's marble top
        pool(1.6, 1.6, '#ffcf8a', .16, sd * 3.3, HALL_H - 2.45, zc + .7, face); }        // round the chandelier
      // the four sleeves on a brass ledge above: click one to put it on
      const ledgeY = 1.42, lxw = sd * (xw - .07);
      { put(N.put(N.board(2.02, .020, .10, .004, .95), sd * (xw - .062), ledgeY, zc, 0, Math.PI / 2), N.woodM, 'ledge'); brassy([rail(V3(sd * (xw - .108), ledgeY + .026, zc - 1.0), V3(sd * (xw - .108), ledgeY + .026, zc + 1.0), .0035, 10), ...[-1, -.5, 0, .5, 1].map(k => rail(V3(sd * (xw - .108), ledgeY + .006, zc + k), V3(sd * (xw - .108), ledgeY + .026, zc + k), .003, 8))], 'ledge-rail'); }
      const sleeves = RECORDS.map((r, k) => {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(.4, .4), new THREE.MeshBasicMaterial({ map: img(`assets/wall/albums/sleeve_${r.file}.jpg`) }));
        const holder = new THREE.Group(); holder.userData.dynamic = true; holder.position.set(lxw, ledgeY + .015, zc + (k - 1.5) * .46); holder.rotation.y = face; g.add(holder);
        m.position.y = .2; m.rotation.x = -.09; holder.add(m);
        const card = put(sleeveCard(N, .4, .4, .0075, 1), plainM, '', holder); card.position.set(0, .2, -.0043); card.rotation.x = -.09; m.position.z = .0002;
        const peek = new THREE.Mesh(new THREE.CircleGeometry(.187, N.small ? 40 : 64), new THREE.MeshBasicMaterial({ map: recTexture(world, r.file) })); peek.position.set(.036, .2, -.0040); peek.rotation.x = -.09; peek.raycast = () => {}; holder.add(peek);
        m.userData = { type: 'record', k, title: r.title }; world.interactive.push(m); return { holder, m };
      });
      // the sleeves live in a brass-framed glass case on the wall (the glass never takes the click)
      { const cz0 = zc - 1.12, cz1 = zc + 1.12, cy0 = ledgeY - .10, cy1 = ledgeY + .60, fx = sd * (xw - .19), zm = (cz0 + cz1) / 2, ym = (cy0 + cy1) / 2, w = cz1 - cz0, hh = cy1 - cy0;
const fr = [[.0, 1], [-.17, 0]].map(([z]) => { const q = bare(N.mould(w, hh, [[0, -.012], [0, 0], [.002, .003], [.009, .003], [.011, .001], [.011, -.012]])); q.translate(0, 0, z); return q; }); for (const a of [-1, 1]) for (const b of [-1, 1]) fr.push(bare(rail(V3(a * (w / 2 - .006), b * (hh / 2 - .006), -.175), V3(a * (w / 2 - .006), b * (hh / 2 - .006), 0), .0055, 10))); const F = mergeGeometries(fr); F.rotateY(face); F.translate(fx, ym, zm); put(F, softBrass, 'case');
        const glass = new THREE.Mesh(new THREE.PlaneGeometry(w - .02, hh - .02), new THREE.MeshBasicMaterial({ map: canvasTex((c, a, b) => { c.clearRect(0, 0, a, b); const gr = c.createLinearGradient(0, 0, a, b * .9); for (const [t, o] of [[0, .10], [.16, .03], [.17, 0], [.42, 0], [.43, .035], [.50, .045], [.51, 0], [1, 0]]) gr.addColorStop(t, `rgba(255,252,244,${o})`); c.fillStyle = gr; c.fillRect(0, 0, a, b); }, 512, 160), transparent: true, depthWrite: false }));   // clean glass: only two faint slanting reflections
        glass.rotation.y = face; glass.position.set(fx, ym, zm); glass.raycast = () => {}; g.add(glass);
        const strip = new THREE.Mesh(new THREE.BoxGeometry(.012, .006, w - .06), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffdca6').multiplyScalar(1.05) })); strip.position.set(sd * (xw - .17), cy1 - .016, zm); g.add(strip); }
      // the plate above says what is playing
      const plateC = document.createElement('canvas'); plateC.width = 512; plateC.height = 160;
      const plateT = new THREE.CanvasTexture(plateC); plateT.colorSpace = THREE.SRGBColorSpace;
      const drawPlate = title => { const c = plateC.getContext('2d'), w = 512, h = 160; const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#c9a462'); gr.addColorStop(.5, '#b98f4b'); gr.addColorStop(1, '#a37c3c'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
        c.strokeStyle = 'rgba(80,55,15,.7)'; c.lineWidth = 3; c.strokeRect(8, 8, w - 16, h - 16); c.fillStyle = '#3a2508'; c.textAlign = 'center';
        c.font = `600 ${h * .2}px ${SANS}`; c.fillText('Now playing', w / 2, h * .38); c.font = `600 ${h * .3}px ${SERIF}`; c.fillText(title, w / 2, h * .76); plateT.needsUpdate = true; };
      drawPlate(RECORDS[0].title);
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(.5, .16), new THREE.MeshBasicMaterial({ map: plateT })); pl.rotation.y = face; pl.position.set(sd * (xw - .03), 1.62, zc - 1.43); g.add(pl);   // (left of the case: clear of its brass frame, which hid its first letters, and of the museum map in the corner)   // beside the ledge, so the stop can look down at the record and still read it
      // (2026-12-26) the seats: the same two leather lounge chairs and ottoman, their polish worn down to soft leather; a woven rug; the buttoned bench (Blender: bk_bench); a small plant; a brass and opal glass pendant
      const worn = o => { const M = {}; o.traverse(c => { if (!c.isMesh) return; const u = c.material.uuid; c.material = M[u] ||= (() => { const m = c.material.clone(); m.roughnessMap = null; m.roughness = .72; m.metalnessMap = null; m.metalness = 0; m.envMapIntensity = .62; m.onBeforeCompile = N.brassM.onBeforeCompile; m.customProgramCacheKey = N.brassM.customProgramCacheKey; return m; })(); }); return o; };
      for (const [dz, turn] of [[-.55, .35], [1.35, -.35]]) world.prop('mid_century_lounge_chair', { env: .9 }).then(o => { if (o) world.placeProp(g, worn(o), sd * 2.35, 0.010, zc + dz, sd * Math.PI / 2 + turn); });
      world.prop('Ottoman_01', { env: .9 }).then(o => { if (o) world.placeProp(g, worn(o), sd * 2.95, .010, zc + .4, .2); });
      potPlant(world, g, sd * (xw - .5), zc - 2.55, 1.05, 2.1);
      { const rm = new THREE.MeshBasicMaterial({ map: N.tex(B('rug.jpg'), false), color: new THREE.Color(.74, .71, .67) }), rg = put(new THREE.CircleGeometry(1.35, 96), rm, 'rug'); rg.rotation.x = -Math.PI / 2; rg.position.set(sd * 2.85, .0115, zc + .6);
        const ed = N.paint(new THREE.CylinderGeometry(1.35, 1.356, .0115, 96, 1, true).toNonIndexed(), (x, y, z, o) => { o[0] = .012; o[1] = .030; o[2] = .022; }); ed.translate(sd * 2.85, .0058, zc + .6); put(ed, plainM, 'rug-edge'); }
      world.prop('bk_bench').then(o => { if (!o) return; const [P, map] = parts(o), m = put(P.bench, N.baked(map), 'bench'); m.rotation.y = Math.PI / 2; m.position.set(0, 0, .4); m.userData.keep = true; world.compileOnly?.([m]); });
      { const x = sd * 3.1, z = zc + .5, y = HALL_H - 2.45, L = [rail(V3(x, y + .06, z), V3(x, HALL_H - .05, z), .0075), N.lathe([[0, -.10], [.012, -.095], [.016, -.075], [.030, -.05], [.038, -.02], [.034, .015], [.018, .04], [.011, .07], [.011, .09]]).translate(x, y, z), N.lathe([[.0, 0], [.066, 0], [.070, .008], [.064, .018], [.030, .030], [.010, .040]]).translate(x, HALL_H - .072, z)], G = [];
        for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + .3, c = Math.cos(a), s = Math.sin(a), pt = (r, h) => V3(x + c * r, y + h, z + s * r), e = pt(.33, .035); L.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([pt(.02, -.01), pt(.12, -.075), pt(.24, -.055), pt(.32, -.005), e]), 20, .0065, 8), N.lathe([[.009, -.004], [.030, .002], [.040, .016], [.042, .026], [.036, .026]], 22).translate(e.x, e.y, e.z)); const q = new THREE.SphereGeometry(.066, 24, 16).toNonIndexed(); q.translate(e.x, e.y + .078, e.z); G.push(N.paint(q, (px, py, pz, o) => { const t = .86 + .24 * near(e.y + .15 - py, 0, .12); o[0] = 1.0 * t; o[1] = .83 * t; o[2] = .58 * t; })); }
        brassy(L, 'pendant'); put(mergeGeometries(G), plainM, 'opal'); }
      // picking a record: the chosen sleeve stands proud, the disc swaps, the plate is rewritten, the page is told (it plays the song once one is added)
      const lift = k => sleeves.forEach((s, i) => { s.holder.position.y = ledgeY + .015 + (i === k ? .05 : 0); s.holder.position.x = lxw - sd * (i === k ? .05 : 0); });
      // (2026-12-11, his pick) a new record slides out of its sleeve and floats down onto the platter, the old one lifts off back toward its own
      const fly = [0, 1].map(() => { const m = new THREE.Mesh(recG, deck.record({ map: picT['01'] })); m.visible = false; m.raycast = () => {}; tt.add(m); return m; });
      const qFace = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-sd, 0, 0)), Q0 = new THREE.Quaternion(), qS = new THREE.Quaternion(), YA = new THREE.Vector3(0, 1, 0);
      const sleeveAt = k => { sleeves[k].m.updateMatrixWorld(true); const p = sleeves[k].m.getWorldPosition(new THREE.Vector3()); p.x -= sd * .03; tt.updateMatrixWorld(true); return tt.worldToLocal(p); };
      let anim = null; const DOWN = new THREE.Vector3(0, .1, 0);
      (world.tickers ||= []).push((t, dt) => { if (!anim) return;
        const q = Math.min(1, (performance.now() - anim.t0) / anim.ms), e = q < .5 ? 4 * q * q * q : 1 - Math.pow(-2 * q + 2, 3) / 2;
        const a = fly[0]; a.position.copy(anim.from).lerp(DOWN, e); a.position.y += Math.sin(Math.PI * e) * .16 + (1 - e) * .0;
        anim.rot += dt * 5 * Math.sin(Math.PI * e);   // it turns as it comes, and settles still on the platter
        a.quaternion.slerpQuaternions(qFace, Q0, Math.min(1, e * 1.25)).multiply(qS.setFromAxisAngle(YA, anim.rot));
        const q2 = Math.min(1, q * 1.8), e2 = q2 * q2 * (3 - 2 * q2), b = fly[1];   // the old one: up, toward its sleeve, fading
        b.position.copy(DOWN).lerp(anim.back, e2 * .8); b.position.y += Math.sin(Math.PI * Math.min(1, e2 * 1.2)) * .12; b.quaternion.slerpQuaternions(Q0, qFace, e2).multiply(qS.setFromAxisAngle(YA, anim.rot0 - e2 * 1.5)); b.material.opacity = 1 - e2; b.visible = q2 < 1;
        if (q >= 1) { recM.map = anim.map; disc.visible = true; a.visible = b.visible = false; anim = null; }
      });
      const flight = (k, old) => { const nm = picT[RECORDS[k].file] || recM.map;
        fly[1].material.map = recM.map; fly[0].material.map = nm; fly[0].material.opacity = 1;
        anim = { t0: performance.now(), ms: 1500, from: sleeveAt(k), back: sleeveAt(old), map: nm, rot: 0, rot0: disc.rotation.y };
        fly[0].position.copy(anim.from); fly[0].quaternion.copy(qFace); fly[0].visible = true; fly[1].position.copy(DOWN); fly[1].visible = true; disc.visible = false; };
      // the change, in order: arm up (0–.45 s), arm out while the record slows (to 1.2), records swap (1.2–2.7), arm back (2.75–3.35), needle down (to 3.75): the song starts, the record spins up
      const SPIN = -.55, ARM_OUT = -.45 * sd, AY = arm.position.y, ez = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2, sg = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
      let seq = null, pending = null;
      world.tickers.push(() => { if (!seq) return; const T = (performance.now() - seq.t0) / 1000;
        arm.position.y = AY + .028 * ez(sg(T, 0, .45)) * (1 - ez(sg(T, 3.35, 3.75)));
        arm.rotation.y = ARM_OUT * ez(sg(T, .45, 1.15)) * (1 - ez(sg(T, 2.75, 3.35)));
        disc.userData.spin = SPIN * (T < 2 ? 1 - ez(sg(T, .3, 1.2)) : ez(sg(T, 3.75, 4.6)));
        if (T >= 1.2 && !seq.flew) { seq.flew = true; flight(seq.k, seq.old); }
        if (T >= 3.75 && !seq.played) { seq.played = true; world.recordPlayer.playing = seq.k; dispatchEvent(new CustomEvent('navgod-record', { detail: { k: seq.k, ...RECORDS[seq.k] } })); }
        if (T >= 4.6) { disc.userData.spin = SPIN; arm.position.y = AY; arm.rotation.y = 0; seq = null; if (pending != null) { const p = pending; pending = null; world.recordPlayer.play(p); } } });
      world.recordPlayer = { k: 0, playing: 0, next: null, records: RECORDS, play(k) {
        if (seq) { pending = k === seq.k ? null : k; return; }   // (a pick mid-change: taken when this one has dropped)
        if (k === this.k) return; const old = this.k; this.k = k;
        seq = { t0: performance.now(), k, old }; this.next = k; drawPlate(RECORDS[k].title); lift(k);
        setTimeout(() => { if (seq?.k === k && !seq.played) this.playing = -1; }, 300);   // the old song fades as the arm lifts
      } };
      lift(0);
      world.tickers.push(() => deck.tick(anim ? 1 : 0)); deck.draw();   // (drawn once now, behind the loading screen, so nothing compiles later)
    },

    // ---------------------------------------------------------------- 5 · (2026-12-11, his picks) one bank wall on the right: the notes on the cream marble in brass frames; the ceiling lights warm
    () => {
      const arts = []; g.traverse(o => { if (o.userData.type === 'work' && o.userData.salon && o.userData.frame?.isObject3D && o.isMesh && o.userData.frame !== o) arts.push(o); });
      const notesF = arts.find(a => a.userData.id === 'currency')?.userData.frame;
      const albumsF = arts.find(a => a.userData.id === 'albums')?.userData.frame, boards = f => f.children.filter(b => b.isMesh && b.geometry.type === 'BoxGeometry' && Math.abs(b.geometry.parameters.depth - .028) < .001);
      for (const f of [notesF, albumsF]) f && f.traverse(o => { const p = o.geometry?.parameters; if (o.isMesh && o.geometry.type === 'PlaneGeometry' && p.width / p.height > 7) o.visible = false; });   // (2026-12-26, his ask) the name stands once, at the top of the screen
      if (notesF) { const L = [];   // slim solid brass: a real section with a step and a rebate, 6 cm deep, the note set back inside
        for (const b of boards(notesF)) { const { width: w, height: h } = b.geometry.parameters, { x, y } = b.position; L.push(bare(N.mould(w + .062, h + .062, [[0, .004], [0, .070], [.003, .0775], [.010, .080], [.019, .078], [.023, .073], [.026, .0725], [.0305, .0755], [.0325, .075], [.0325, .060]])).translate(x, y, 0));
        }
        put(mergeGeometries(L.map(bare)), softBrass, 'note-frames', notesF); }
      if (albumsF) {   // plum cloth, stretched over four padded panels inside a thin brass trim; the sleeves are card, open at one side, the record inside
        const paint = albumsF.children.find(b => b.geometry?.type === 'PlaneGeometry' && b.geometry.parameters.width > 4), pw = paint.geometry.parameters.width, ph = paint.geometry.parameters.height, y0 = paint.position.y, L = [], n = 4, cw = pw / n, clothM = new THREE.MeshBasicMaterial({ map: N.tex(B('plum.jpg')), vertexColors: true });
        paint.visible = false; const base = N.paint(new THREE.PlaneGeometry(pw, ph).toNonIndexed(), (x, y, z, o) => { o[0] = .10; o[1] = .06; o[2] = .07; }); L.push(base);
        for (let i = 0; i < n; i++) { const q = new THREE.PlaneGeometry(cw - .004, ph - .02, 22, 40), a = q.attributes.position, u = q.attributes.uv, cx = -pw / 2 + (i + .5) * cw; for (let k = 0; k < a.count; k++) { const x = a.getX(k), y = a.getY(k), e = Math.min((cw - .004) / 2 - Math.abs(x), (ph - .02) / 2 - Math.abs(y)), r = near(e, 0, .06); a.setZ(k, .004 + .022 * Math.sqrt(1 - (1 - r) * (1 - r))); u.setXY(k, (x + cx) / 1.1 + i * .37, y / 1.1); }
          q.computeVertexNormals(); q.translate(cx, 0, 0); L.push(N.paint(q.toNonIndexed(), (x, y, z, o, nx, ny) => { const t = (.92 + .5 * ny + .16 * nx) * (.66 + .34 * near(y + ph / 2, 0, 1.1)) * (1 - .22 * near(y, ph / 2 - 1.1, ph / 2)) * 1.25; o[0] = o[1] = o[2] = t; })); }
        const m = put(mergeGeometries(L), clothM, 'plum', albumsF); m.position.set(0, y0, .006); m.userData.keep = true; put(bare(N.mould(pw + .03, ph + .43, [[0, 0], [0, .034], [.003, .038], [.012, .038], [.015, .034], [.015, 0]])).translate(0, y0 - .2, .006), softBrass, 'plum-trim', albumsF);   // (its foot runs into the floor)
        put(stone(pw - .002, .15, .045, 1.35).translate(0, .075 - albumsF.position.y, .018), T.greenM, 'plum-foot', albumsF);
        const cards = []; for (const b of boards(albumsF)) { const { width: w, height: h } = b.geometry.parameters, s = b.position.x < 0 ? -1 : 1; b.visible = false; cards.push(sleeveCard(N, w, h, .028, s).translate(b.position.x, b.position.y, .059)); } put(mergeGeometries(cards), plainM, 'sleeve-cards', albumsF); }
      // (2026-12-11, his ask) the room's own lights warm and comforting: the ring pendants glow amber and each lays a soft warm pool on the floor (painted light: no new lights)
      const P = world.chandeliers || [], mine = P.filter(c => { for (let o = c; o; o = o.parent) if (o === g) return true; return false; });
      const ringM = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd9a8').multiplyScalar(1.25) });
      for (const c of mine) { c.traverse(o => { const m = o.material; if (!m) return;
          if (m.isMeshBasicMaterial && !m.map && !m.transparent && m.color.r > 1.5) o.material = ringM;                      // the band of light
          else if (m.map && m.transparent && !m.isSpriteMaterial) { o.material = m.clone(); o.material.color.set('#ffe0b8').multiplyScalar(.95); o.material.opacity = .55; }   // the frosted diffuser
          else if (m.isSpriteMaterial) { o.material = m.clone(); o.material.color.set('#ffd0a0'); o.material.opacity = .16; }
          else if (o.geometry?.type === 'TorusGeometry') { o.geometry = new THREE.TorusGeometry(.78, .013, 12, N.small ? 64 : 112); o.material = N.brassM; }   // (2026-12-26) a slim brass ring, not a thick black one
          else if (o.geometry?.type === 'CylinderGeometry' && m === world.inkMat) o.material = N.brassM; });   // the glow round it
      }   // (their warm pools are painted into the floor, step 1)
    },
  ];
}

/* Hall 05's records: the four covers, in wall order. To add a song later: put the file in assets/audio/ and set song: 'assets/audio/<name>.mp3' */
export const RECORDS = [
  { file: '01', title: 'In Rainbows', artist: 'Radiohead', song: 'assets/audio/rec_01.mp3' },
  { file: '03', title: 'Beta', artist: 'Peter Cat Recording Co.', song: 'assets/audio/rec_03.mp3' },
  { file: '04', title: 'Dig Your Own Hole', artist: 'The Chemical Brothers', song: 'assets/audio/rec_04.mp3' },
  { file: '05', title: 'Afternoon Ragas', artist: 'Nikhil Banerjee', song: 'assets/audio/rec_05.mp3' },
];
const TELLER = { side: -1, z: 4.1, len: 4.6 };                 // the right wall (as you walk in), past the notes
const PLAYER = { side: 1, z: -.6, crateZ: 1.55 };              // the left wall, before the covers

/* the walk's two extra stops in Hall 05: after the notes, the bundles up close; after the covers, the turntable.
   (the journey orders a hall's stops by userData.z, so these carry sort keys, not their places) */
export function bankStops(world, hall) {
  const g = hall.group, xw = hall.W / 2, T = TELLER, P = PLAYER;
  const mk = (id, z, pose, zoom, extra = {}) => { const o = new THREE.Object3D(); o.userData = { type: 'work', id, hallId: hall.def.id, frame: o, size: [2, 1], z, pose, zoom, salon: true, ...extra }; g.add(o); hall.exhibits.push(o); return o; };
  mk('currency', 4.0, [T.side * (xw - 1.75), 2.15, T.z - .575, T.side * (xw - .58), .98, T.z - .575], 64);   // over the counter, looking down at the ledge
  { const z1 = -hall.L / 2 + 15.9; mk('currency', 4.5, [0, 1.62, z1 - 5.6, 0, 1.68, z1], 50, { vault: true }); }   // (2026-12-11) facing the vault: click it open
  mk('albums', 6.0, [P.side * (xw - 1.55), 1.52, P.z - .7, P.side * (xw - .56), .9, P.z - .02], 40, { player: true, poseP: [P.side * (xw - 1.55), 1.52, P.z - .7, P.side * (xw - .56), 1.06, P.z - .02] });   // (2026-12-11, his ask) seated by the console, close on the turning record (he kept this over the wider view)   // high, looking down onto the spinning record   // higher: looking down onto the spinning record
}

/* a record sleeve in card: two leaves, closed on three sides, open on side s where the record looks out; its edges a little worn, never its face */
function sleeveCard(N, w, h, d, s) {
  const t = Math.min(d * .16, .0045), L = [], add = (a, b, c, x, y, z) => L.push(new THREE.BoxGeometry(a, b, c, a > .1 ? 14 : 1, b > .1 ? 14 : 1, 1).toNonIndexed().translate(x, y, z));
  add(w, h, t, 0, 0, d / 2 - t / 2); add(w, h, t, 0, 0, -d / 2 + t / 2); add(t, h, d - 2 * t, -s * (w / 2 - t / 2), 0, 0); for (const q of [-1, 1]) add(w - t, t, d - 2 * t, s * t / 2, q * (h / 2 - t / 2), 0);
  return N.paint(mergeGeometries(L), (x, y, z, o, nx, ny, nz) => { const inside = Math.abs(nz) > .5 && Math.abs(z) < d / 2 - t * .5, k = inside ? .16 : (ny > .5 ? .86 : ny < -.5 ? .34 : .62) + .10 * Math.sin(x * 37 / w + y * 51 / h) * Math.sin(y * 23 / h); o[0] = k * .92; o[1] = k * .87; o[2] = k * .77; });
}

/* each album sleeve on the wall lets its record peek out and turn, slowly, on the open side */
export function sleeveVinyl(world, f, p, file) {
  const s = p.x < 0 ? -1 : 1, r = p.w * .465;
  const holder = new THREE.Group(); holder.userData.dynamic = true; holder.position.set(p.x + s * p.w * .3, p.y, .060); f.add(holder);
  const t = recTexture(world, file.slice(0, 2));
  const disc = new THREE.Mesh(new THREE.CircleGeometry(r, 72), new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(.95, .95, .95) }));
  { const rim = new THREE.Mesh(new THREE.CylinderGeometry(r, r, .004, 72, 1, true), libraryKit(world).blackM); rim.rotation.x = Math.PI / 2; rim.position.z = -.002; rim.raycast = () => {}; holder.add(rim);
    const sh = world.shadowMesh('rect', p.w * .16, p.h * .96, .85); sh.position.set(p.x + s * p.w * .5, p.y, .0625); sh.raycast = () => {}; f.add(sh); }   // the card's own shade falling on the record
  holder.add(disc); disc.userData.spin = s * -.55; disc.userData.spinAxis = 'z'; (world.spinners ||= []).push(disc);
}
