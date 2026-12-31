/* Hall 02, Identity: the Fork Yeah food festival at golden dusk (2026-12-10: Brain 2.0 left the museum, the whole room is Fork Yeah's).
   You walk in under the festival arch past the ticket booth; the parrot stands in the middle on his plinth; the food from the posters
   stands as big glossy sculptures down the right wall under a painted "DIG IN!" sunburst; all nine posters hang on a hoarding on the left;
   the food truck, bigger, parks in the centre of the end wall with the festival map beside it. Violet-to-orange sky overhead.
   Unlit materials only (vertex-shaded or env-lit, like Halls 01, 04, 05): no lights, nothing to toggle. identitySteps() returns short startup steps. */
import * as THREE from 'three';
import { trueBasic } from './true-colour.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DEVICE } from './device.js';
import { realTruck, realGate, HATCH } from './truck-real.js';
import { realLot } from './lot-real.js';
import { realStreet } from './street-real.js';

let seed = 11;
const R = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
const canvasTex = (draw, w, h, rep) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData.once = true;
  if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
};
const DISPLAY = '"Bricolage Grotesque", Inter, sans-serif', HAND = '"Instrument Serif", Georgia, serif';
const FY = { teal: '#147d92', orange: '#f07c1f', purple: '#6a2b8f', red: '#dc1e3c', cream: '#fbf5e6' };

// where things stand (hall-local: the door at z −L/2, the end wall at z +L/2; Fork Yeah's wall at x +4.5, the food wall at x −4.5)
export const TRUCK = { x: -.3, z: 6.42, len: 3.4, dep: 1.75, sc: 1.35 };   // centred on the end wall (2026-12-10, his ask: bigger, in front, in the centre): built at 3.4 m, shown 35% larger
const DUSK = { env: new THREE.Color(.27, .2, .14), art: new THREE.Color(.96, .92, .86), shell: new THREE.Color(.24, .18, .12) };   // (linear colour: .27 reads about half as bright on screen)   // (2026-12-10, his ask) a warm night under the festival lights: the room well down, the work only a touch
const TALL = DEVICE.kind === 'phone' && innerHeight > innerWidth;
const CAFE_Z = .9;   // the middle of the cafe front on the right wall
export const IDENTITY_DUSK = DUSK.shell;

export function identitySteps(world, hall, HALL_H) {
  const g = hall.group, L = hall.L, xw = 4.47;
  const low = world.gpu.tier === 'low', S = world.isMobile ? .38 : low ? .5 : 1;   // (phones too, 2026-11-29: half-size drawn textures, a quarter of the memory)
  const K = world.benchKit(); world.deskMats(K); const { lit } = K, black = K.blackM;
  const add = (geo, m, x, y, z, parent = g) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); parent.add(o); return o; };
  const box = (w, h, d, col, m, x, y, z, parent) => add(lit(new THREE.BoxGeometry(w, h, d), col), m, x, y, z, parent);
  const cyl = (r0, r1, h, col, m, x, y, z, seg = 14, parent) => add(lit(new THREE.CylinderGeometry(r0, r1, h, seg), col), m, x, y, z, parent);
  const img = (url, under) => { let t; t = world.loader.load(url, () => { if (under) t?.dispose(); }); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    if (under && !t.image) { const c = document.createElement('canvas'); c.width = c.height = 4; const x = c.getContext('2d'); x.fillStyle = under; x.fillRect(0, 0, 4, 4); t.image = c; t.needsUpdate = true; }   // (its own plain colour until the picture is in: never black)
    return t; };
  let stone_ = null; const stoneM_ = () => stone_ ||= (() => { const m = K.paperM.clone(); m.userData = { dusk: 'none' }; m.color.set('#ffdfb4'); return m; })();
  const shade = (kind, w, d, a, x, z) => { const s = world.shadowMesh(kind, w, d, a); s.rotation.x = -Math.PI / 2; s.position.set(x, .014, z); g.add(s); };
  const duskIt = o => hall.dusk && o.traverse(c => { if (c.material) c.material = Array.isArray(c.material) ? c.material.map(hall.dusk) : hall.dusk(c.material); });   // props that arrive after the dusk pass
  const regroup = (n0, px, pz) => { const grp = new THREE.Group(); for (const o of g.children.slice(n0)) { o.position.x -= px; o.position.z -= pz; grp.add(o); } grp.position.set(px, 0, pz); g.add(grp); return grp; };
  const plinth = (w, h, d, x, z) => { box(w, h, d, '#efe4cc', K.paperM, x, h / 2, z); box(w + .08, .04, d + .08, '#d9cbb0', K.paperM, x, h + .02, z); shade('rect', w + .5, d + .5, .4, x, z); glowPool(2.6, 2.6, '#ffc68a', .12, x, .013, z); };
  const glowPool = (w, d, col, a, x, y, z, rx = -Math.PI / 2) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: world.softTex(), color: col, transparent: true, opacity: a, depthWrite: false, blending: THREE.AdditiveBlending })); p.rotation.x = rx; p.position.set(x, y, z); g.add(p); return p; };

  return [
    // ---------------------------------------------------------------- 1 · the street: calçada portuguesa, white limestone setts with black basalt waves (2026-12-10: the lawn became a Portuguese street)
    () => {
      const cal = img('assets/materials/calcada_calm.jpg', '#a8a297'); cal.wrapS = cal.wrapT = THREE.RepeatWrapping; cal.anisotropy = low ? 8 : 16;   // (2026-12-25) hand-cut limestone and basalt setts: tools/truck/floor.py; (2026-12-28, his ask: Hall 02 felt like too much) the same street with its waves softened
      cal.repeat.set(2 * xw / 2.4, L / 2.4);
      const a = new THREE.Mesh(new THREE.PlaneGeometry(2 * xw, L - .1), new THREE.MeshBasicMaterial({ map: cal })); a.material.userData.dusk = 'env';
      a.rotation.x = -Math.PI / 2; a.position.set(0, .005, 0); g.add(a);
      for (const z of [-5.6, -2.6, .4, 3.2]) for (const x of [-2.2, 2.2]) glowPool(3.8, 3.4, '#ffaa55', .14, x, .011, z);   // warm pools under the string lights
    },

    // ---------------------------------------------------------------- 2 · the Fork Yeah food truck, parked against the end wall on Fork Yeah's side, hatch open toward you
    () => {
      const { x, z, len, dep, sc } = TRUCK, H = 2.2, y0 = .5;
      const truck = new THREE.Group(); truck.position.set(x, 0, z); truck.scale.setScalar(sc); g.add(truck);
      // (2026-12-25) the real truck: modelled and lit in Blender, open kitchen, food on the counter, a shutter that rolls up as you come near (js/truck-real.js)
      realTruck(world, truck, () => g.visible);
      const hcx = HATCH.x, hw = HATCH.w, htop = HATCH.y1, hbot = HATCH.y0;
      glowPool((hw + .6) * sc, 2.0, '#ffcf8a', .16, x + hcx * sc, .012, z - dep / 2 * sc - .9);    // the hatch spills warm light on the asphalt
      hall.truckHatch = new THREE.Vector3(x + hcx * sc, (htop + hbot) / 2 * sc, z - dep / 2 * sc);

      if (!low) {   // a little steam out of the chimney
        const puffs = []; for (let k = 0; k < 4; k++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(.35, .35), new THREE.MeshBasicMaterial({ map: world.softTex(), color: '#ffffff', transparent: true, opacity: 0, depthWrite: false })); p.position.set(-.41, y0 + H + .45, .35); truck.add(p); puffs.push(p); }
        (world.tickers ||= []).push(t => { if (!g.visible) return; puffs.forEach((p, k) => { const u = ((t * .25 + k / 4) % 1); p.position.y = y0 + H + .45 + u * 1.1; p.position.x = -.41 + Math.sin(u * 3 + k) * .08; p.scale.setScalar(.6 + u * 1.4); p.material.opacity = Math.sin(u * Math.PI) * .22; p.lookAt(p.position.x, p.position.y, p.position.z - 1); }); });
      }
    },

    // ---------------------------------------------------------------- 3 · the festival canopy (2026-12-28, his ask: festive light above, it looked off): even rows of warm bulbs from wall to wall, each on its own
    //      iron hook under the cornice, paper lanterns in the festival's colours hanging from them, a warm wash on the walls below; and one row on the truck's roof edge
    () => {
      const T = TRUCK, ty = (.5 + 2.2 + .02) * T.sc, tz = T.z - T.dep / 2 * T.sc - .02, tl = T.len / 2 * T.sc, V3 = (x, y, z) => new THREE.Vector3(x, y, z);
      const Y = 6.46, X = xw - .07, Z0 = -5.75, DZ = 1.27, N = 9, SAG = 1.02, rows = Array.from({ length: N }, (_, k) => Z0 + k * DZ), sagAt = (x, sag = SAG) => Y - sag * (1 - (x / X) ** 2);
      const wire = [], bulbs = [], hooks = [];
      for (const z of rows) { let q = null; for (let k = 0; k <= 36; k++) { const x = -X + 2 * X * k / 36, p = [x, sagAt(x), z]; if (q) wire.push(...q, ...p); q = p; }
        const nb = 15; for (let k = 1; k < nb; k++) { const x = -X + 2 * X * k / nb; bulbs.push(V3(x, sagAt(x) - .07, z)); } for (const sx of [-1, 1]) hooks.push([sx, z]); }
      { const nb = 11; let q = null; for (let k = 0; k <= nb; k++) { const x = T.x - tl + .05 + (2 * tl - .1) * k / nb, y = ty - .05 * Math.sin(Math.PI * k / nb), p = [x, y, tz]; if (q) wire.push(...q, ...p); q = p; if (k && k < nb) bulbs.push(V3(x, y - .07, tz)); } }   // along the truck's roof edge
      const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wire, 3)); const wm = new THREE.LineBasicMaterial({ color: '#1b1a1e', transparent: true, opacity: .75 }); wm.userData.dusk = 'none'; g.add(new THREE.LineSegments(wg, wm));
      for (const [sx, z] of hooks) { box(.02, .12, .05, '#2a2622', stoneM_(), sx * (xw - .012), Y, z); cyl(.007, .007, .06, '#2a2622', stoneM_(), sx * (xw - .045), Y, z, 6).rotation.z = Math.PI / 2; }
      const bm = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd08a').multiplyScalar(1.22), toneMapped: false }), M4 = new THREE.Matrix4(), seg = low ? [8, 6] : [12, 9];
      const bi = new THREE.InstancedMesh(new THREE.SphereGeometry(.047, ...seg), bm, bulbs.length); bulbs.forEach((p, i) => bi.setMatrixAt(i, M4.makeTranslation(p.x, p.y, p.z))); bi.raycast = () => {}; g.add(bi);
      { const so = new THREE.InstancedMesh(new THREE.CylinderGeometry(.015, .022, .05, 8, 1, true), new THREE.MeshBasicMaterial({ color: '#2a2420' }), bulbs.length); bulbs.forEach((p, i) => so.setMatrixAt(i, M4.makeTranslation(p.x, p.y + .056, p.z))); so.raycast = () => {}; g.add(so); }   // the socket it screws into
      // the lanterns: ribbed paper globes lit from inside, one draw for all of them
      const LN = [[1, -2.1, .42, .36, '#ffe3b0'], [1, 2.5, .30, .25, '#ff9a4c'], [2, .35, .34, .31, '#59b9c9'], [3, -2.9, .30, .27, '#ff9a4c'], [3, 2.0, .46, .37, '#ffe3b0'], [4, -.75, .30, .24, '#f4675c'], [5, 2.9, .28, .24, '#59b9c9'], [5, -2.3, .38, .33, '#ffe3b0'], [6, .95, .34, .34, '#ff9a4c'], [7, -3.0, .28, .26, '#59b9c9'], [7, 2.45, .36, .29, '#f4675c']];
      const paper = canvasTex((c, w, h) => { const im = c.createImageData(w, h); for (let y = 0; y < h; y++) { const v = (y + .5) / h, u = Math.sin(v * Math.PI), rib = .5 + .5 * Math.cos(v * 13 * 2 * Math.PI), k = (.46 + .54 * u ** .8) * (.90 + .10 * rib); for (let x = 0; x < w; x++) { const q = (y * w + x) * 4; im.data[q] = 255 * k; im.data[q + 1] = 255 * k * (.90 + .10 * u); im.data[q + 2] = 255 * k * (.76 + .24 * u); im.data[q + 3] = 255; } } c.putImageData(im, 0, 0); }, 8, 512);
      const pm = new THREE.MeshBasicMaterial({ map: paper }); pm.userData.dusk = 'none'; const li = new THREE.InstancedMesh(new THREE.SphereGeometry(1, low ? 20 : 30, low ? 14 : 22), pm, LN.length), caps = [], cords = [], Q = new THREE.Quaternion(), S3 = V3(1, 1, 1), at = [];
      LN.forEach(([k, x, cord, r, col], i) => { const y = sagAt(x) - cord - r * .86; at.push(V3(x, y, rows[k])); li.setMatrixAt(i, M4.compose(at[i], Q, S3.set(r, r * .86, r))); li.setColorAt(i, new THREE.Color(col).multiplyScalar(1.02)); cords.push(x, sagAt(x), rows[k], x, y + r * .84, rows[k]); for (const q of [-1, 1]) caps.push([x, y + q * r * .845, rows[k], r]); });
      li.raycast = () => {}; g.add(li);
      { const ci = new THREE.InstancedMesh(new THREE.CylinderGeometry(.26, .26, .05, 16), new THREE.MeshBasicMaterial({ color: '#2a2420' }), caps.length); caps.forEach(([x, y, z, r], i) => ci.setMatrixAt(i, M4.compose(V3(x, y, z), Q, S3.set(r, 1, r)))); ci.raycast = () => {}; g.add(ci); const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(cords, 3)); g.add(new THREE.LineSegments(cg, wm)); }
      for (const sx of [-1, 1]) for (const z of [-4.6, -1.0, 2.6]) { const w = glowPool(4.6, 2.6, '#ffb262', low ? .10 : .13, sx * (xw - .02), 5.7, z); w.rotation.set(0, -sx * Math.PI / 2, 0); }   // the canopy's warm light on the tops of the walls
      { const halo = (pts, size, op, col) => { const pg = new THREE.BufferGeometry(); pg.setFromPoints(pts); const h = new THREE.Points(pg, new THREE.PointsMaterial({ map: world.softTex(), color: col, size, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending })); g.add(h); return h; };
        const a = halo(at, 1.9, low ? .16 : .22, '#ffb469'); if (!low) { const b = halo(bulbs, .40, .36, '#ffb766'); (world.tickers ||= []).push(t => { if (!g.visible) return; b.material.opacity = .34 + Math.sin(t * 1.7) * .025; a.material.opacity = .21 + Math.sin(t * .9 + 1) * .02; }); } }   // the faintest festival shimmer
    },

    // (3b · the sticker noticeboard came off 2026-12-10, his call)

    // ---------------------------------------------------------------- 4 · somewhere to eat: long communal tables, and the neon over the truck
    () => {
      // (2026-12-25, his ask: better seating) one long oak table laid for a feast, cushions on its benches; the whole lot is one model. (2026-12-28: the two cafe tables, the map board, the donut and the ramen sign came out)
      realLot(world, g, { booth: [[-3.42, 0, -5.3, 1.95]], table: [[-2.6, 0, -1.9, Math.PI]], plinth: [[.15, 0, -1.1, 2.85, 1.07]], aframe: [[1.72, 0, 4.62, -2.8]],
        cupcake: [[-xw + .01, 3.42, CAFE_Z, Math.PI / 2, .9]], burger: [[xw - .01, 2.95, 6.55, -Math.PI / 2, .85]] });
      shade('rect', 2.0, 3.1, .42, -2.6, -1.9); glowPool(2.4, 3.6, '#ffb45e', .13, -2.6, .012, -1.9);
      shade('blob', 1.0, .9, .5, 1.72, 4.62);
      // (the café festoon came out again, 2026-11-29: from the poster stop it always hung across the posters; the hall's own lights are overhead)
      // (the second, rupee chalk menu came out 2026-12-10: the truck's own € A-frame stays)
    },

    // ---------------------------------------------------------------- 5 · a Portuguese street on every side (2026-12-10, his pick): limewashed plaster, a blue-and-white azulejo dado,
    //      ochre bands at the top and the corners; on the left the nine posters wheat-pasted straight on the plaster and a green door;
    //      on the right lit windows with green shutters and geraniums; iron lanterns throwing warm light on the walls
    () => {
      const mat_ = (file, under) => { const t = img('assets/materials/' + file, under); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }, plaster = mat_('plaster_calm.jpg', '#f3e5cd'), tiles = mat_('azulejo_calm.jpg', '#bbbdc1');   // (2026-12-25) trowelled limewash and glazed azulejos: tools/truck/walls.py
      const stoneM = stoneM_(), uv = (geo, sx, sy) => { const a = geo.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * sx, a.getY(i) * sy); return geo; };
      const plane = (geo, mat, x, y, z, ry) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.y = ry; m.raycast = () => {}; g.add(m); return m; };
      const plasterM = new THREE.MeshBasicMaterial({ map: plaster, color: '#ab9882' }), trimM = new THREE.MeshBasicMaterial({ color: '#8d7250' }); plasterM.userData.dusk = trimM.userData.dusk = 'none';   // (2026-12-28: a step lighter, quiet)
      const wallM = t => { const m = new THREE.MeshBasicMaterial({ map: t }); m.userData.dusk = 'env'; return m; };   // (a photo-like picture, but it is the room, not artwork: it takes the night)
      const DH = .95, WH = HALL_H;
      // each wall: its middle, its inward normal, the direction of the plane's own +x along it, its turn
      const WALLS = { left: { o: [xw - .006, 0], n: [-1, 0], u: [0, 1], ry: -Math.PI / 2, len: L - .1 }, right: { o: [-xw + .006, 0], n: [1, 0], u: [0, -1], ry: Math.PI / 2, len: L - .1 }, end: { o: [0, 7.845], n: [0, -1], u: [-1, 0], ry: Math.PI, len: 2 * xw } };
      const at = (W, d, along) => [W.o[0] + W.n[0] * d + W.u[0] * along, W.o[1] + W.n[1] * d + W.u[1] * along];
      for (const W of Object.values(WALLS)) { const len = W.len, ry = W.ry;
        { const [x, z] = at(W, 0, 0); plane(uv(new THREE.PlaneGeometry(len, WH), len / 3.2, WH / 3.2), plasterM, x, WH / 2, z, ry); }
        { const [x, z] = at(W, .004, 0); plane(uv(new THREE.PlaneGeometry(len, DH), len / .9, DH / .9), wallM(tiles), x, DH / 2, z, ry); }
        { const [x, z] = at(W, .008, 0); plane(new THREE.PlaneGeometry(len, .07), trimM, x, DH + .035, z, ry); }      // the trim over the tiles
        { const c = box(len, .15, .10, '#b7a78d', stoneM, 0, WH - .16, 0), d = box(len, .05, .15, '#c3b49b', stoneM, 0, WH - .085, 0); const [x, z] = at(W, .05, 0), [x2, z2] = at(W, .075, 0); c.position.x = x; c.position.z = z; d.position.x = x2; d.position.z = z2; c.rotation.y = d.rotation.y = ry; }   // a plain stone cornice
      }
      // ---- (2026-12-28, his pick) the doorway side gets a wall of its own, so the Rotunda's red and white back never shows; a stone frame round the arch
      const zD = -L / 2 + .615, hw = 2.495, spr = 4.10, cr = 6.595, arch = (p, o = 0, first = 'moveTo') => { p[first](-hw - o, 0); p.lineTo(-hw - o, spr); for (let k = 1; k <= 40; k++) { const t = Math.PI - k / 40 * Math.PI; p.lineTo(Math.cos(t) * (hw + o), spr + Math.sin(t) * (cr - spr + o)); } p.lineTo(hw + o, 0); return p; };
      { const sh = new THREE.Shape(); sh.moveTo(-xw, 0); sh.lineTo(-hw, 0); sh.lineTo(-hw, spr); for (let k = 1; k <= 40; k++) { const t = Math.PI - k / 40 * Math.PI; sh.lineTo(Math.cos(t) * hw, spr + Math.sin(t) * (cr - spr)); } sh.lineTo(hw, 0); sh.lineTo(xw, 0); sh.lineTo(xw, WH); sh.lineTo(-xw, WH); sh.closePath();
        plane(uv(new THREE.ShapeGeometry(sh), 1 / 3.2, 1 / 3.2), plasterM, 0, 0, zD, 0);
        const fr = arch(new THREE.Shape(), .24), hole = arch(new THREE.Path()); hole.closePath(); fr.closePath(); fr.holes.push(hole); const fg = new THREE.ExtrudeGeometry(fr, { depth: .05, bevelEnabled: true, bevelThickness: .008, bevelSize: .008, bevelSegments: 1, curveSegments: 1 }); add(lit(fg, '#bfb096'), stoneM, 0, 0, zD + .004);
        const w = xw - hw - .24; for (const sx of [-1, 1]) { const x = sx * (hw + .24 + w / 2); plane(uv(new THREE.PlaneGeometry(w, DH), w / .9, DH / .9), wallM(tiles), x, DH / 2, zD + .004, 0); plane(new THREE.PlaneGeometry(w, .07), trimM, x, DH + .035, zD + .008, 0); }
        box(2 * xw, .15, .10, '#b7a78d', stoneM, 0, WH - .16, zD + .05); box(2 * xw, .05, .15, '#c3b49b', stoneM, 0, WH - .085, zD + .075); }
      // ---- real corner stones: blocks laid long and short, turned round the corner, a joint between each (where flat brown strips were painted)
      { const y0 = DH + .075, n = 12, bh = (WH - .24 - y0) / n, tone = ['#b9a98f', '#c0b197', '#b2a288', '#bcad94'];
        for (const [sx, zc, dz] of [[-1, 7.845, -1], [1, 7.845, -1], [-1, zD, 1], [1, zD, 1]]) for (let i = 0; i < n; i++) { const a = i % 2 ? .46 : .28, b = i % 2 ? .28 : .46, y = y0 + bh * (i + .5), c = tone[(i * 3 + (sx > 0 ? 1 : 0) + (dz > 0 ? 2 : 0)) % 4], T = .04, col = c;
          const p = new THREE.Mesh(lit(new RoundedBoxGeometry(a, bh - .012, T, 1, .007), col), stoneM), q = new THREE.Mesh(lit(new RoundedBoxGeometry(T, bh - .012, b, 1, .007), col), stoneM);
          p.position.set(sx * (xw - a / 2), y, zc + dz * T / 2); q.position.set(sx * (xw - T / 2), y, zc + dz * b / 2); p.raycast = q.raycast = () => {}; g.add(p, q); }
      }
      // ---- warm iron lanterns on the walls, each with a wash of light on the plaster around it
      const lantern = (side, z, y) => { const wx = side * (xw - .01);
        const w = glowPool(2.6, 2.6, '#ffb062', low ? .22 : .28, wx - side * .012, y - .1, z); w.rotation.set(0, -side * Math.PI / 2, 0);
        glowPool(2.4, 2.4, '#ffb062', .12, wx - side * 1.0, .012, z); };
      for (const z of [-7.2, .5]) lantern(1, z, 3.3);
      // ---- the nine posters on the plaster
      // (2026-12-28, his ask: no frames, stuck on the wall, with depth) nine paper sheets pasted straight on the plaster: corners that curl a little, a tight dark shadow under each; the art itself stays flat, clear and in its own colours
      const PW = .79, FW = .80, FH = 1.11, GAP = .15, fc = 3.27, asp = [1.413, 1.413, 1.413, 1.413, 1.325, 1.325, 1.325, 1.325, 1.295];
      const CURL = [[.004, .030, .022, .006], [.026, .005, .008, .034], [.007, .018, .036, .010], [.020, .008, .006, .026], [.005, .028, .012, .030]];      // how far each corner lifts off the wall: top left, top right, bottom left, bottom right (metres)
      const sheet = (w, h, C) => { const G = new THREE.PlaneGeometry(w, h, 18, 24), P = G.attributes.position, col = new Float32Array(P.count * 3), R = .23;
        for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i); let z = .003 + .0022 * Math.sin(x * 9 + C[0] * 90) * Math.sin(y * 6 + C[1] * 70) + .003 * Math.pow(Math.abs(x) / (w / 2), 6);
          [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([sx, sy], k) => { const d = Math.hypot(x - sx * w / 2, y - sy * h / 2), t = Math.max(0, 1 - d / R); z += C[k] * t * t; }); P.setZ(i, z); }
        G.computeVertexNormals(); const N = G.attributes.normal; for (let i = 0; i < P.count; i++) { const f = P.getY(i) / h + .5, e = Math.min(1, Math.min(w / 2 - Math.abs(P.getX(i)), h / 2 - Math.abs(P.getY(i))) / .05), l = Math.min(1.04, Math.max(.62, (.88 + .13 * f) * (.955 + .045 * e) * (1 + N.getY(i) * .75 - Math.abs(N.getX(i)) * .35))); col[i * 3] = l; col[i * 3 + 1] = l * .995; col[i * 3 + 2] = l * .985; }
        G.setAttribute('color', new THREE.BufferAttribute(col, 3)); return G; };
      const under = CURL.map(C => { const c = document.createElement('canvas'); c.width = 192; c.height = 256; const x = c.getContext('2d'), m = 24, w = c.width - 2 * m, h = c.height - 2 * m;      // the shadow under a sheet: thin where it is stuck, long and soft where a corner lifts
        const cast = (blur, dy, a, pts) => { x.save(); x.shadowColor = `rgba(0,0,0,${a})`; x.shadowBlur = blur; x.shadowOffsetX = 1000; x.shadowOffsetY = dy; x.beginPath(); pts.forEach(([u, v], i) => x[i ? 'lineTo' : 'moveTo'](u - 1000, v)); x.closePath(); x.fill(); x.restore(); };
        const L = m, Rr = m + w, T = m, B = m + h; cast(4, 3, .95, [[L, T], [Rr, T], [Rr, B], [L, B]]); cast(12, 8, .80, [[L, T], [Rr, T], [Rr, B], [L, B]]); cast(26, 13, .62, [[L, T], [Rr, T], [Rr, B], [L, B]]);
        [[L, T, 1, 1], [Rr, T, -1, 1], [L, B, 1, -1], [Rr, B, -1, -1]].forEach(([u, v, a, b], k) => { const q = C[k] * 1000; if (q > 12) cast(9, q * .40, .85, [[u - a * q * .10, v - b * q * .05], [u + a * 46, v], [u, v + b * 56]]); });
        const t = new THREE.CanvasTexture(c); return new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }); });
      under.forEach(m => { m.userData.dusk = 'none'; });
      for (let i = 0; i < 9; i++) {
        const row = TALL ? Math.floor(i / 3) : i < 5 ? 0 : 1, col = TALL ? i % 3 : row ? i - 5 : i, n = TALL ? 3 : row ? 4 : 5, pz = fc + (col - (n - 1) / 2) * (FW + (TALL ? .10 : GAP)), py = TALL ? 4.0 - row * (FH + .09) : row ? 1.625 : 1.625 + FH + GAP, ph = PW * asp[i], v = (i * 2 + (i > 4 ? 1 : 0)) % 5;   // (an upright phone: three by three, so all nine fit the screen and stay large)
        // (2026-12-25, his ask: the work pitch clear) the print itself, from his own PDFs at 2048 px; the full picture streams in when you stand here (world.sharpen)
        const t = img(`assets/hall02/poster_${i + 1}.jpg`, '#efe8da'); t.anisotropy = world.renderer.capabilities.getMaxAnisotropy();
        const face = (geo, m, x) => { const q = new THREE.Mesh(geo, m); q.rotation.y = -Math.PI / 2; q.position.set(x, py, pz); g.add(q); return q; };
        const m = face(sheet(PW, ph, CURL[v]), trueBasic(new THREE.MeshBasicMaterial({ map: t, vertexColors: true, color: new THREE.Color(.95, .925, .88) })), xw - .0135); m.material.userData.art = true; m.material.userData.dusk = 'none';   // (his file's own colours, js/true-colour.js)
        const sh = face(new THREE.PlaneGeometry(PW * 192 / 144, ph * 256 / 208), under[v], xw - .0100); sh.raycast = () => {}; sh.renderOrder = 1; m.renderOrder = 2;
      }
      // ---- the green door at the far end of the left wall, a stone surround, a number tile, pots of geraniums
      { const dz = 6.85, dw = 1.15, dh = 2.45, x = xw - .02;
        const num = canvasTex((c, w, h) => { c.fillStyle = '#f3efe6'; c.fillRect(0, 0, w, h); c.strokeStyle = '#2c4f9e'; c.lineWidth = 6; c.strokeRect(6, 6, w - 12, h - 12); c.fillStyle = '#2c4f9e'; c.font = `700 ${h * .6}px Georgia, serif`; c.textAlign = 'center'; c.fillText('12', w / 2, h * .72); }, 128, 96);
        plane(new THREE.PlaneGeometry(.2, .15), new THREE.MeshBasicMaterial({ map: num }), x - .015, 1.85, dz - dw / 2 - .42, -Math.PI / 2);
        for (const pz of [dz - dw / 2 - .5, dz + dw / 2 + .12]) { shade('blob', .62, .62, .5, x - .33, pz); } }
      // ---- the right wall: three lit windows upstairs, green shutters folded open, a box of geraniums under each; two more on the end wall
      const wins = [];
      const window_ = (W, along, y0) => { const [x, z] = at(W, .002, along); wins.push([x, y0 + .75, z, W.ry, wins.length % 2 === 1]);
        { const sh = world.shadowMesh('rect', 2.5, 1.95, .34); const [sx, sz] = at(W, .003, along); sh.position.set(sx, y0 + .66, sz); sh.rotation.set(0, W.ry, 0); g.add(sh); }
        { const [gx, gz] = at(W, .0055, along); const gw = glowPool(2.4, 2.2, '#ffb767', .16, gx, y0 + .75, gz); gw.rotation.set(0, W.ry, 0); } };
      for (const z of [CAFE_Z - 1.98, CAFE_Z + 1.98]) window_(WALLS.right, -z, 3.78);
      // (2026-12-28, his ask: the right wall looked off) a real ground floor: a painted cafe front with his posters' food in its windows and their words on its board (tools/truck/make_cafe.py); the windows upstairs stand over its own two
      box(L - .1, .09, .05, '#b7a78d', stoneM, -xw + .03, 3.27, 0).rotation.y = Math.PI / 2;
      shade('rect', .95, 6.7, .5, -xw + .42, CAFE_Z); for (const dz of [-1.98, 0, 1.98]) glowPool(2.2, 1.9, '#ffc070', dz ? .20 : .13, -xw + 1.25, .012, CAFE_Z + dz);
      { const w = glowPool(2.4, 2.4, '#ffb062', low ? .20 : .26, -xw + .022, 2.8, -3.35); w.rotation.set(0, Math.PI / 2, 0); glowPool(2.2, 2.2, '#ffb062', .11, -xw + 1, .012, -3.35); }
      world.prepAdd?.(); (world.firstP || Promise.resolve()).then(() => new GLTFLoader().load('assets/models/fy_cafe.glb', gl => { let m = null; gl.scene.updateMatrixWorld(true); gl.scene.traverse(o => { if (o.isMesh) m = o; });
        const u = m.geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setY(i, 1 - u.getY(i)); const mt = new THREE.MeshBasicMaterial({ map: img('assets/hall02/cafe.jpg', '#33392b') }); mt.userData.dusk = 'none';
        const o = new THREE.Mesh(m.geometry, mt), H = new THREE.Group(); o.name = 'cafe'; m.matrixWorld.decompose(o.position, o.quaternion, o.scale); o.raycast = () => {}; H.add(o); H.position.set(-xw + .008, 0, CAFE_Z); H.rotation.y = Math.PI / 2; g.add(H); world.compileOnly?.([o]); world.prepTick?.(); }, undefined, () => world.prepTick?.()));
      // (2026-12-25, his call: no windows on the truck's wall, they fought with the neon)
      const wl = xw - .008, ryL = -Math.PI / 2, dz_ = 6.85;
      realStreet(world, g, { win: wins, door: [[wl, 0, dz_, ryL]], pot: [[wl, 0, dz_ - 1.075, ryL], [wl, 0, dz_ + .7, ryL], [-xw + .40, 0, CAFE_Z - 1.0, Math.PI / 2], [-xw + .40, 0, CAFE_Z + 1.0, Math.PI / 2]], lamp: [...[-7.2, .5].map(z => [wl, 3.45, z, ryL]), [-wl, 2.95, -3.35, Math.PI / 2]], });   // (2026-12-28: the neon over the truck went out; the truck carries his logo)
    },

    // ---------------------------------------------------------------- 6 · the ticket booth just inside the arch: a striped awning, "TICKETS" in bulbs, the festival kit on the counter
    //      (ticket, wristbands, coasters and the sticker sheet are cut from his own festival-kit board)
    () => {
      // (2026-12-25: a round kiosk with a tent roof, in js/lot-real.js; here only the ground under it)
      shade('blob', 2.7, 2.7, .5, -3.42, -5.3); glowPool(2.6, 2.4, '#ffc070', .13, -2.5, .012, -5.6);
    },

    // ---------------------------------------------------------------- 6b · the parrot, Fork Yeah's mascot, as a glossy painted figure (≈2.5 m) on a plinth in the middle of the lot, fork in hand
    () => {
      const PX = .15, PZ = -1.1, p = new THREE.Group(); p.position.set(PX, 0, PZ); p.rotation.y = 2.85; g.add(p);   // facing the door, turned a little toward the walk
      // (the granite plinth and its plaque come with the lot, js/lot-real.js)
      // the parrot himself: his mascot drawing as a round, laughing figure (tools/truck/make_parrot3.py)
      world.prepAdd?.(); (world.firstP || Promise.resolve()).then(() => new GLTFLoader().load('assets/models/fy_parrot.glb', gl => {
        const o = gl.scene, env = world.caseEnv, Pt = (col, r, m = 0, e = .9, glow = .30) => new THREE.MeshStandardMaterial({ color: col, metalness: m, roughness: r, envMap: env, envMapIntensity: e, vertexColors: true, emissive: col, emissiveIntensity: glow });
        const M = { red: Pt('#f0142f', .24), orange: Pt('#ff7d1c', .30, 0, .7, .24), teal: Pt('#16839f', .26), purple: Pt('#63259a', .26), tongue: Pt('#d3264a', .3), dark: Pt('#0b0a0c', .08, 0, 1.1, 0), silver: Pt('#e2dfda', .24, .72, 1.3, .16), white: new THREE.MeshBasicMaterial({ color: '#fffaf0' }) };   // (2026-12-28, his ask: a better one) a glossy painted figure in the mascot's own colours; it keeps a little light of its own, so he stays cheerful at dusk
        Object.values(M).forEach(m => m.userData.dusk = 'none');
        o.traverse(c => { if (c.isMesh) c.material = M[c.material.name] || M.red; });
        o.scale.setScalar(1.08); o.position.y = .727; p.add(o); duskIt(o); world.compileOnly?.([o]); world.prepTick?.();
      }, undefined, () => world.prepTick?.()));
      shade('blob', 1.9, 1.7, .45, PX, PZ);
      glowPool(3.2, 3.2, '#ffc27a', .14, PX, .013, PZ);
    },

    // (6c-6e · the food signs and the map board: js/lot-real.js, 2026-12-25)
    () => {
      for (const [side, y, z] of [[-1, 3.95, CAFE_Z], [1, 3.4, 6.55]]) { const w = glowPool(2.4, 2.4, '#ffb062', .15, side * (xw - .022), y, z); w.rotation.set(0, -side * Math.PI / 2, 0);   // a quiet wash behind each food sign, and its soft shadow on the plaster
        const sh = world.shadowMesh('blob', 1.5, 1.3, .3); sh.position.set(side * (xw - .018), y - .25, z + .12); sh.rotation.set(0, -side * Math.PI / 2, 0); g.add(sh); } },

    // ---------------------------------------------------------------- 6f · a night sky overhead
    () => {
      // (the confetti was swept up, 2026-12-28)
      const sky = canvasTex((c, w, h) => {   // (2026-12-10, his ask: night) deep blue, a last warm glow low over the truck end, stars
        const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#3a2a46'); gr.addColorStop(.18, '#1d2148'); gr.addColorStop(.6, '#121735'); gr.addColorStop(1, '#0b0f26'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
        for (let k = 0; k < 8; k++) { const x = R() * w, y = h * (.2 + R() * .7), rx = w * (.3 + R() * .4), gg = c.createRadialGradient(x, y, 1, x, y, rx); gg.addColorStop(0, 'rgba(120,130,200,.08)'); gg.addColorStop(1, 'rgba(120,130,200,0)'); c.fillStyle = gg; c.fillRect(x - rx, y - rx, rx * 2, rx * 2); }
        for (let k = 0; k < 260; k++) { c.fillStyle = `rgba(255,248,230,${.35 + R() * .65})`; const r = (R() < .06 ? 1.5 : R() < .3 ? 1 : .65) * S; c.beginPath(); c.arc(R() * w, h * (.1 + R() * .9), r, 0, 6.29); c.fill(); }
      }, 580 * S, 1024 * S);   // (same shape as the sky it covers, so the stars stay round, 2026-12-25)
      const s = new THREE.Mesh(new THREE.PlaneGeometry(2 * xw, L - .1), new THREE.MeshBasicMaterial({ map: sky, toneMapped: false })); s.material.userData.dusk = 'none';
      s.rotation.x = Math.PI / 2; s.position.set(0, HALL_H - .06, 0); s.raycast = () => {}; g.add(s);
    },

    // ---------------------------------------------------------------- 7 · the festival up front: an entrance arch you walk under, the parrot greeting you, olive trees,
    //                                                                      the parrot as a giant cut-out greeting you, and bunting criss-crossing overhead
    () => {
      // (2026-12-25, his ask) the gate: you walk in between two giant forks that carry the board, his own logo in lit letters on top
      const AZ = -7.25; realGate(world, g, 0, AZ); for (const sx of [-1, 1]) shade('blob', 1.25, 1.25, .5, sx * 2.12, AZ);
      // (the plywood parrot cut-out went, 2026-12-10: the parrot sculpture greets you now)

      // trees here and there: young olive trees in oak planters (kept clear of every wall of work and every view)
      // (2026-11-29) a real potted alocasia (Poly Haven, CC0) where the low-poly olive stood
      // (the potted alocasia came out 2026-12-10: the street has geraniums by the door)

      // (the bunting came down, 2026-12-28: the string lights and the sky are enough)
    },

    // ---------------------------------------------------------------- 8 · golden dusk over everything in the room: a third dimmer and warmer; artwork only a touch, so it still reads true.
    //      Shared kit materials are copied first (same shaders, nothing new to compile), so the other halls keep their own light.
    () => {
      const done = new Map(), ok = m => m.isMeshBasicMaterial || m.isMeshStandardMaterial || m.isLineBasicMaterial || m.isPointsMaterial;
      const tint = m => { if (!m || !ok(m) || m.blending === THREE.AdditiveBlending || m.toneMapped === false || m.userData.dusk === 'none') return m;
        if (done.has(m)) return done.get(m);
        const art = m.userData.dusk !== 'env' && (m.userData.art || (m.isMeshBasicMaterial && m.map && !m.map.isCanvasTexture && !m.vertexColors));
        const c = m.clone(); c.color?.multiply(art ? DUSK.art : DUSK.env); if (c.isMeshStandardMaterial) c.envMapIntensity *= .8; c.userData.dusk = 'none';
        done.set(m, c); return c; };
      g.traverse(o => { if (o.material) o.material = Array.isArray(o.material) ? o.material.map(tint) : tint(o.material); });
      hall.dusk = tint;
    },
  ];
}

/* more stops on Hall 02's walk (Fork Yeah's teal wall comes from data.js): the ticket booth, the parrot and the food, the poster hoarding, the queue at the hatch */
export function identityStops(world, hall) {
  const g = hall.group, xw = 4.47;
  const mk = (id, z, pose, zoom) => { const o = new THREE.Object3D(); o.userData = { type: 'work', id, hallId: hall.def.id, frame: o, size: [2, 1], z, pose, zoom, salon: true }; g.add(o); hall.exhibits.push(o); return o; };
  const T = TRUCK, hx = T.x + HATCH.x * T.sc, fz = T.z - T.dep / 2 * T.sc;
  mk('forkyeah', -5.3, [.9, 2.0, -6.9, -3.3, 1.45, -5.0], 55);              // just inside the arch: the ticket booth and its kit
  mk('forkyeah', -1.0, [2.5, 2.3, -5.3, -2.3, 1.35, -.2], 55);              // the parrot, the food sculptures and the sunburst behind them
  if (TALL) mk('forkyeah', 3.4, [1.1, 2.8, 3.27, xw, 2.8, 3.27], 54); else mk('forkyeah', 3.4, [.05, 2.2, 3.27, xw, 2.2, 3.27], 46);                   // all nine posters on the hoarding
  mk('forkyeah', 5.0, [hx - .1, 2.45, fz - 5.25, hx + .1, 2.42, fz], 62);          // in the queue at the hatch, the map on your right
}
