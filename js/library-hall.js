/* Hall 04, the reading room (2026-12-26): walnut desks with tooled green leather and bookcases (Blender, tools/library/make_library.py), linen book-rests, brass
   reading lamps, moulded frames, panelled walls, a coffered ceiling with opal globes, a knotted carpet, cloth-bound books. Surfaces: tools/library/textures.py
   (CC0 photos from Poly Haven). No lights are added: shade and warmth are painted into the vertices, and none of it ever lies over a page or a print. */
import * as THREE from 'three';
import { trueBasic } from './true-colour.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
const rnd = (a, b) => a + Math.random() * (b - a), V3 = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), SET = 'assets/library/', DTH = .95, DTD = 1.0, DTW = 2.30;
const near = (d, a, b) => clamp((d - a) / (b - a), 0, 1);

export function libraryKit(world) {
  if (world._lbKit) return world._lbKit;
  const low = world.gpu?.tier === 'low', small = low || world.isMobile, env = (world.makeCaseEnvNow?.(), world.caseEnv), aniso = small ? 4 : world.renderer.capabilities.getMaxAnisotropy();
  const tex = (f, wrap = true) => { const u = f.includes('/') ? f : SET + f, t = world.under(world.loader.load(u), u); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const paint = (g, f) => { const p = g.attributes.position, n = g.attributes.normal, c = new Float32Array(p.count * 3), o = [0, 0, 0]; for (let i = 0; i < p.count; i++) { f(p.getX(i), p.getY(i), p.getZ(i), o, n ? n.getX(i) : 0, n ? n.getY(i) : 1, n ? n.getZ(i) : 0); c.set(o, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; };
  const flat = (g, k = 1) => paint(g, (x, y, z, o) => { o[0] = o[1] = o[2] = k; });
  const K = { low, small, env, tex, paint, flat };
  K.woodM = new THREE.MeshStandardMaterial({ map: tex('walnut.jpg'), vertexColors: true, roughness: .42, envMap: env, envMapIntensity: .55 });
  K.beamM = new THREE.MeshBasicMaterial({ map: K.woodM.map, vertexColors: true });   // (the ceiling: painted light only, so the hall's lamp makes no glare on it)
  K.linenM = new THREE.MeshBasicMaterial({ map: tex('linen.jpg'), vertexColors: true });
  K.brassM = new THREE.MeshStandardMaterial({ color: '#b48a4a', metalness: 1, roughness: .32, emissive: '#3b250c', emissiveIntensity: .7, envMap: env, envMapIntensity: .95 });
  K.blackM = new THREE.MeshStandardMaterial({ color: '#17150f', roughness: .6, envMap: env, envMapIntensity: .5 });
  K.creamM = new THREE.MeshBasicMaterial({ color: '#d9c49a', side: THREE.BackSide });
  K.bulbM = new THREE.MeshBasicMaterial({ color: '#f6e3bd' });
  K.edgeT = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#d6cebd'; x.fillRect(0, 0, 64, 256); for (let y = 0; y < 256; y += 2) { const a = Math.random(); x.fillStyle = a < .55 ? `rgba(96,82,62,${.12 + a * .4})` : `rgba(255,251,240,${(a - .5) * .7})`; x.fillRect(0, y, 64, 1); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; })();
  K.edgeM = new THREE.MeshBasicMaterial({ map: K.edgeT, vertexColors: true });
  K.coverM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, envMap: env, envMapIntensity: .5 });
  for (const m of [K.woodM, K.brassM, K.blackM, K.coverM]) { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <aomap_fragment>', '#include <aomap_fragment>\n reflectedLight.directSpecular=vec3(0.);'); }; m.customProgramCacheKey = () => 'lb-calm'; }   // (the hall's own lamp left white glare on polished edges)
  // grain along the longest side, at its true size, every board cut from its own spot of the veneer
  K.grain = (g, s = .85) => { g.computeBoundingBox(); const b = g.boundingBox.getSize(V3()), L = [b.x, b.y, b.z], ax = L.indexOf(Math.max(...L)), p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, ou = Math.random(), ov = Math.random(), get = (i, k) => k === 0 ? p.getX(i) : k === 1 ? p.getY(i) : p.getZ(i);
    for (let i = 0; i < u.count; i++) { const N = [n.getX(i), n.getY(i), n.getZ(i)].map(Math.abs), na = N.indexOf(Math.max(...N)), rest = [0, 1, 2].filter(k => k !== na), lg = rest.includes(ax) ? ax : rest[0], cr = rest.find(k => k !== lg); u.setXY(i, get(i, lg) / s + ou, get(i, cr) / s + ov); } return g; };
  K.board = (w, h, d, r = .004, k = 1) => { const q = new RoundedBoxGeometry(w, h, d, small ? 1 : 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01)); return flat(K.grain(q.index ? q.toNonIndexed() : q), k); };
  // a mitred moulding round a w x h opening, standing in xy and facing +z; prof = [inwards from the edge, height off the plane]
  K.mould = (w, h, prof, k = 1) => { const P = [], U = [], C = [[-1, -1], [1, -1], [1, 1], [-1, 1]], at = (c, j) => [c[0] * (w / 2 - prof[j][0]), c[1] * (h / 2 - prof[j][0]), prof[j][1]];
    for (let q = 0; q < 4; q++) { const a = C[q], b = C[(q + 1) % 4], hor = q % 2 === 0, o = Math.random(); for (let j = 0; j < prof.length - 1; j++) { const A = at(a, j), B = at(b, j), B2 = at(b, j + 1), A2 = at(a, j + 1), uv = v => hor ? [v[0] / .85 + o, v[1] / .85 + v[2] / .85] : [v[1] / .85 + o, v[0] / .85 + v[2] / .85]; for (const v of [A, B, B2, A, B2, A2]) { P.push(...v); U.push(...uv(v)); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.computeVertexNormals(); const n = g.attributes.normal; let s = 0; for (let i = 0; i < n.count; i++) s += n.getZ(i);
    if (s < 0) { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i += 3) { for (const [t, m] of [[p, 3], [u, 2]]) for (let e = 0; e < m; e++) { const a = t.array[(i + 1) * m + e]; t.array[(i + 1) * m + e] = t.array[(i + 2) * m + e]; t.array[(i + 2) * m + e] = a; } } g.computeVertexNormals(); } return flat(g, k); };
  K.put = (g, x, y, z, rx = 0, ry = 0, rz = 0) => { g.applyMatrix4(new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V3(1, 1, 1))); return g; };
  K.lathe = (prof, seg = small ? 24 : 40) => new THREE.LatheGeometry((prof[0][1] > prof[prof.length - 1][1] ? [...prof].reverse() : prof).map(([r, y]) => new THREE.Vector2(r, y)), seg);   // (always turned from the bottom up: the other way the faces look inwards and you see the inside)
  K.rod = (a, b, r, seg = 10) => { const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r, r, d.length(), seg); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize())); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); return g; };
  K.baked = m => new THREE.MeshBasicMaterial({ map: m });   // Blender's light as it is (a live polish greyed the leather)
  return world._lbKit = K;
}
const mesh = (parent, g, m, name) => { const o = new THREE.Mesh(g, m); if (name) o.name = name; o.raycast = () => {}; parent.add(o); return o; };

/* one printed copy: covers, a block of page edges, a rounded spine */
function copy(K, w, h, t, cover) {
  const cv = new THREE.Color(cover), tint = (g, k) => K.paint(g, (x, y, z, o, nx, ny) => { const s = k * (.72 + .28 * Math.max(0, ny)); o[0] = cv.r * s; o[1] = cv.g * s; o[2] = cv.b * s; }), c = Math.min(.0014, t * .16);
  const pages = new THREE.BoxGeometry(w - .004, t - 2 * c, h - .005).toNonIndexed(), u = pages.attributes.uv, p = pages.attributes.position, n = pages.attributes.normal; for (let i = 0; i < u.count; i++) u.setXY(i, 0, Math.abs(n.getY(i)) > .5 ? .5 : p.getY(i) * 42 + .5);
  K.paint(pages, (x, y, z, o) => { o[0] = o[1] = o[2] = .82 + .14 * (y / t + .5); });
  const L = [[t / 2 - c / 2], [-t / 2 + c / 2]].map(([y]) => tint(new THREE.BoxGeometry(w, c, h).toNonIndexed().translate(0, y, 0), 1)), sp = new THREE.CylinderGeometry(t / 2, t / 2, h, 10, 1, false, Math.PI, Math.PI); sp.rotateX(Math.PI / 2); sp.scale(.45, 1, 1); sp.translate(-w / 2, 0, 0);
  const s = sp.toNonIndexed(); s.computeVertexNormals(); return [pages, mergeGeometries([...L, tint(s, 1.05)])];
}

/* a desk's place: everything that stands on it and hangs over it. Returns the rest the book lies on. */
export function libraryDesk(world, hall, x, z, bw, bh, opt) {
  const K = libraryKit(world), g = hall.group, lec = new THREE.Group(); lec.position.set(x, 0, z); lec.rotation.y = opt.ry; g.add(lec);
  const bw2 = bw * 2 + .10, bh2 = bh + .09, cw = opt.pw, TW = Math.max(DTW, bw2 + 2 * (cw + .16) - .06), tilt = .2, W = [], sh = (kind, w, d, a, px, py, pz, parent = lec) => { const s = world.shadowMesh(kind, w, d, a); s.position.set(px, py, pz); if (parent === lec) s.rotation.x = -Math.PI / 2; s.raycast = () => {}; parent.add(s); return s; };
  (hall.desks ||= []).push({ x, z, ry: opt.ry, TW });
  // --- the book-rest: oatmeal linen set into a walnut frame with a lip, propped on a wedge
  const top = new THREE.Group(); top.position.set(0, DTH + .034 + Math.sin(tilt) * bh2 / 2, .04); top.rotation.x = -(Math.PI / 2 - tilt); lec.add(top);
  const T = [K.put(K.board(bw2 + .05, bh2 + .05, .016, .004, .8), 0, 0, -.0225), K.put(K.mould(bw2 + .05, bh2 + .05, [[0, -.016], [0, -.006], [.004, -.002], [.018, -.002], [.022, -.005], [.026, -.0105]]), 0, 0, 0), K.put(K.board(bw2 + .05, .024, .032, .006), 0, -bh2 / 2 - .036, -.004)];
  mesh(top, mergeGeometries(T.map(q => q.index ? q.toNonIndexed() : q)), K.woodM);
  { const l = new THREE.PlaneGeometry(bw2, bh2, 24, 16), u = l.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * bw2 / .5, u.getY(i) * bh2 / .5); K.paint(l, (a, b, c, o) => { const e = near(Math.min(bw2 / 2 - Math.abs(a), bh2 / 2 - Math.abs(b)), -.004, .05); o[0] = o[1] = o[2] = .56 + .26 * e; }); l.translate(0, 0, -.0095); mesh(top, l, K.linenM); }   // (kept quiet: the page is the brightest thing here)
  { const hb = Math.sin(tilt) * bh2, wd = K.board(bw2 * .8, hb, .03, .004, .7); mesh(lec, K.put(wd, 0, DTH + hb / 2 + .004, .04 - Math.cos(tilt) * bh2 / 2 + .05), K.woodM); }
  sh('rect', bw2 + .30, bh2 + .26, .62, 0, DTH + .0022, .03);
  // --- printed copies, piled by hand
  { const t = clamp(opt.thick * 1.25, .009, .024), n = t > .02 ? 3 : 4, cx = bw2 / 2 + .085 + cw / 2, turn = [-.05, .035, -.015, .055]; for (let k = 0; k < n; k++) { const [pg, cv] = copy(K, cw, opt.ph, t, opt.coverCol), at = q => K.put(q, cx + [.004, -.006, .005, -.001][k], DTH + .0015 + t / 2 + k * (t + .0006), .05 + [-.004, .005, 0, .003][k], 0, turn[k], 0); mesh(lec, at(pg), K.edgeM); mesh(lec, at(cv), K.coverM);
      if (k === n - 1) { const f = new THREE.PlaneGeometry(cw - .001, opt.ph - .001); f.rotateX(-Math.PI / 2); f.translate(0, t / 2 + .0006, 0); mesh(lec, at(f), new THREE.MeshBasicMaterial({ map: opt.cover, color: new THREE.Color(.9, .89, .86), alphaTest: opt.cut ? .5 : 0 })); } }
    sh('rect', cw * 1.32 + .05, opt.ph * 1.32 + .05, .6, cx, DTH + .0026, .055); }
  // --- a brass reading lamp: low enough to stay under the prints, its light only on the leather beneath it
  { const ax = -(bw2 / 2 + .245), az = -.27, base = V3(ax, DTH, az), top_ = V3(ax, DTH + .37, az), dir = V3(.45, 0, .89).normalize(), end = top_.clone().addScaledVector(dir, .20), back = top_.clone().addScaledVector(dir, -.07);
    const B = [K.lathe([[0, .030], [.012, .030], [.014, .026], [.022, .0235], [.055, .021], [.066, .0195], [.0695, .0165], [.068, .0135], [.078, .0125], [.0845, .009], [.0855, .004], [.084, 0]]).translate(ax, DTH, az), K.rod(base.clone().setY(DTH + .02), top_.clone().setY(DTH + .405), .0062, 14), K.lathe([[.0062, -.012], [.0105, -.010], [.0115, -.004], [.0115, .004], [.0105, .010], [.0062, .012]], 18).translate(ax, DTH + .19, az), K.lathe([[0, .021], [.005, .020], [.0085, .014], [.007, .006], [.0045, .002], [.007, 0]], 16).translate(ax, DTH + .405, az), K.rod(back, end, .0048, 12), new THREE.SphereGeometry(.0135, 16, 12).translate(back.x, back.y, back.z), new THREE.SphereGeometry(.0125, 16, 12).translate(ax, top_.y, az), new THREE.SphereGeometry(.0095, 14, 10).translate(end.x, end.y, end.z)];
    const S = [[.0045, .026], [.010, .0245], [.0125, .018], [.0125, .004], [.018, -.001], [.040, -.010], [.060, -.026], [.074, -.048], [.0805, -.072], [.083, -.079], [.0845, -.0825], [.083, -.0855], [.0805, -.0845]], tip = new THREE.Matrix4().compose(end, new THREE.Quaternion().setFromAxisAngle(V3(dir.z, 0, -dir.x), -.16), V3(1, 1, 1));
    const shade = K.lathe(S); shade.applyMatrix4(tip); B.push(shade); mesh(lec, mergeGeometries(B.map(q => { const r = q.index ? q.toNonIndexed() : q; r.deleteAttribute('uv'); return r; })), K.brassM);
    const inn = K.lathe(S.slice(4, 11).map(([r, y]) => [r * .965, y - .0015])); inn.applyMatrix4(tip); mesh(lec, inn, K.creamM); mesh(lec, new THREE.SphereGeometry(.021, 16, 12).applyMatrix4(new THREE.Matrix4().multiplyMatrices(tip, new THREE.Matrix4().makeTranslation(0, -.044, 0))), K.bulbM);
    const cable = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(ax - .03, DTH + .006, az - .07), V3(ax - .06, DTH + .0035, az - .11), V3(ax - .02, DTH + .0035, az - .17), V3(ax - .06, DTH + .0035, az - .245), V3(ax - .06, DTH - .06, az - .262)]), 28, .0026, 6); mesh(lec, cable, K.blackM);
    sh('round', .27, .27, .6, ax, DTH + .002, az); const px = end.x, pz = end.z + .01, pool = new THREE.Mesh(new THREE.PlaneGeometry(.30, .30), K.poolM ||= new THREE.MeshBasicMaterial({ map: world.softTex(), color: '#c9a262', transparent: true, opacity: .22, depthWrite: false })); pool.rotation.x = -Math.PI / 2; pool.position.set(px - .03, DTH + .0028, pz); pool.raycast = () => {}; lec.add(pool); }   // (clear of the book-rest: nothing falls on a page)
  // --- the chair, pushed back a little
  world.prop('GreenChair_01', { env: .85 }).then(o => { if (!o) return; const m0 = {}; o.traverse(c => { if (c.isMesh) c.material = m0[c.material.uuid] ||= world._lbChair ||= (() => { const m = c.material.clone(); m.envMapIntensity = 1.15; m.color.set('#d9ecdc'); m.name = 'library-chair'; return m; })(); }); world.placeProp(lec, o, .05, 0, DTD / 2 + .45, Math.PI + .22); (hall.chairs ||= []).push(o); studs(world, hall, K); });
  // --- the prints: walnut mouldings, a slim brass light over each
  const mk = opt.mk || [], wz = -(DTD / 2 + .055);
  if (mk.length) { const PH_ = opt.cut ? .62 : .67, sz = mk.map(([, a]) => [PH_ * a, PH_]), gap = .16,   // (2026-12-29, his call: bigger, calmer) one wide and one upright picture, the same height, hung on one line
     tot = sz.reduce((q, [w]) => q + w, 0) + gap * (mk.length - 1), yc = DTH + (opt.cut ? .74 : .775); let cx = -tot / 2; const br = [];
    mk.forEach(([t], k) => { const [w, h] = sz[k], fx = cx + w / 2; cx += w + gap; const f = new THREE.Group(); f.position.set(fx, yc, wz); lec.add(f); (hall.prints ||= []).push({ desk: hall.desks.length - 1, x: fx, y: yc, w, h });
      const s = sh('rect', (w + .1) * 1.22, (h + .1) * 1.26, .55, .012, -.028, .004, f); s.renderOrder = 1;
      mesh(f, K.mould(w + .096, h + .096, [[0, 0], [0, .030], [.005, .036], [.016, .037], [.021, .033], [.026, .0325], [.036, .026], [.044, .021], [.048, .0185], [.050, .010]]), K.woodM);
      const img = new THREE.Mesh(new THREE.PlaneGeometry(w + .004, h + .004), trueBasic(new THREE.MeshBasicMaterial({ map: t, toneMapped: false }))); img.position.z = .0187; f.add(img);
      const ly = yc + h / 2 + .048 + .048, lz = wz + .115, lw = w > h ? .34 : .24, lx = fx + (w > h ? (fx < 0 ? -1 : 1) * (opt.cut ? .27 : .19) : 0);   // the light: a small hooded tube on one bent arm
      br.push(K.rod(V3(lx - lw / 2, ly, lz), V3(lx + lw / 2, ly, lz), .0125, 16), ...[-1, 1].map(q => new THREE.SphereGeometry(.0125, 12, 8).scale(.5, 1, 1).translate(lx + q * lw / 2, ly, lz)), new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(lx, ly + .006, lz), V3(lx, ly + .034, lz - .03), V3(lx, ly + .02, wz + .04), V3(lx, ly - .03, wz + .022)]), 14, .0036, 6), K.put(K.lathe([[0, .006], [.013, .005], [.016, 0]], 16), lx, ly - .034, wz + .016, Math.PI / 2)); });
    mesh(lec, mergeGeometries(br.map(q => { const r = q.index ? q.toNonIndexed() : q; r.deleteAttribute('uv'); return r; })), K.brassM); }
  return { lec, top };
}

async function studs(world, hall, K) {   // brass nails along every leather edge of the chairs: one draw for all five
  if (hall.studs || hall.chairs.length < (hall.desks?.length || 5)) return; hall.studs = true; const A = await fetch(SET + 'studs.json').then(r => r.json()).catch(() => null); if (!A) return;
  const G = new THREE.SphereGeometry(.0046, K.small ? 5 : 7, K.small ? 3 : 4, 0, 6.2832, 0, Math.PI / 2), im = new THREE.InstancedMesh(G, K.brassM, A.length * hall.chairs.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), inv = new THREE.Matrix4(), one = V3(1, 1, 1), up = V3(0, 1, 0); hall.group.updateMatrixWorld(true); inv.copy(hall.group.matrixWorld).invert(); let i = 0;
  for (const c of hall.chairs) { const B = inv.clone().multiply(c.matrixWorld); for (const a of A) { M.compose(V3(a[0] / 1000, a[1] / 1000, a[2] / 1000), q.setFromUnitVectors(up, V3(a[3], a[4], a[5]).normalize()), one).premultiply(B); im.setMatrixAt(i++, M); } }
  im.name = 'chair-studs'; im.raycast = () => {}; hall.group.add(im); world.compileOnly?.([im]);
}

/* the room, in short steps (one per frame while the museum builds) */
export function librarySteps(world, hall, HH) {
  const K = libraryKit(world), g = hall.group, W = hall.W, [z0, z1] = world.pressRoom(hall), RL = z1 - z0, S = world.pressStations(hall), mid = (z0 + z1) / 2 - .4, inX = W / 2;
  const desk = hall.desks || [], wallDesk = sx => S.filter(q => Math.abs(q.x) > 1 && Math.sign(q.x) === sx);
  return [
    () => { // ---- walls: panelling to the shoulder, lime plaster above with the picture lights' warmth painted in ----
      const H = 1.20, n = Math.round(RL / .84), p = RL / n, D = .030, L = [], P = [];
      const shadeAt = (sx, z, y) => { let s = 1; for (const q of wallDesk(sx)) { const d = Math.max(0, Math.abs(z - q.z) - 1.15); s *= 1 - .45 * Math.exp(-d * d * 14) * near(1.35 - y, 0, .5); } return s * (.62 + .38 * near(y, 0, .5)) * (.72 + .28 * near(Math.min(z - z0, z1 - z), 0, .7)); };
      for (const sx of [-1, 1]) { const M = new THREE.Matrix4().makeRotationY(-sx * Math.PI / 2).setPosition(sx * inX, 0, 0), add = (q, lz, y, d) => { const r = q.index ? q.toNonIndexed() : q; r.translate(0, y, d); r.applyMatrix4(M); r.translate(0, 0, lz); L.push(r); };
        for (let k = 0; k < n; k++) { const zc = z0 + (k + .5) * p, w = p - .10, y0 = .19, h = H - .10 - y0; add(K.board(.10, H - .16, .018, .002), zc - p / 2, .15 + (H - .16) / 2, .012);
          add(K.board(w + .01, h + .02, .006, .001, .86), zc, y0 + h / 2, .008); add(K.mould(w, h, [[-.001, .020], [.004, .025], [.010, .024], [.015, .016], [.020, .012]]), zc, y0 + h / 2, 0); add(K.board(w - .13, h - .13, .012, .006), zc, y0 + h / 2, .0125); }
        add(K.board(RL, .15, .026, .004, .9), (z0 + z1) / 2, .075, .015); add(K.board(RL, .012, .034, .004), (z0 + z1) / 2, .155, .017); add(K.board(RL, .085, .018, .002), (z0 + z1) / 2, .1525 + .0, .0125); add(K.board(RL, .085, .019, .002), (z0 + z1) / 2, H - .055, .0125); add(K.board(RL, .022, .052, .008), (z0 + z1) / 2, H, .026); add(K.board(RL, .016, .034, .006, .9), (z0 + z1) / 2, H - .018, .018); }
      const pan = mergeGeometries(L), c = pan.attributes.color, q = pan.attributes.position; for (let i = 0; i < q.count; i++) { const s = shadeAt(Math.sign(q.getX(i)), q.getZ(i), q.getY(i)); c.setXYZ(i, c.getX(i) * s, c.getY(i) * s, c.getZ(i) * s); }
      const wm = mesh(g, pan, K.woodM, 'panelling'); wm.userData.keep = true;
      const st = K.small ? .16 : .09, y0 = H - .02, y1 = HH - .02;
      for (const sx of [-1, 1]) { const w = new THREE.PlaneGeometry(RL, y1 - y0, Math.round(RL / st), Math.round((y1 - y0) / st)); w.rotateY(-sx * Math.PI / 2); w.translate(sx * (inX - .0085), (y0 + y1) / 2, (z0 + z1) / 2); const u = w.attributes.uv, v = w.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, v.getZ(i) / 3.1 + sx * .3, v.getY(i) / 3.1);
        const pr = (hall.prints || []).map(f => ({ ...f, d: hall.desks[f.desk] })).filter(f => Math.abs(f.d.x) > 1 && Math.sign(f.d.x) === sx).map(f => ({ ...f, z: f.d.z - Math.sin(f.d.ry) * f.x }));
        K.paint(w, (x, y, z, o) => { let s = .60 + .12 * near(y, H, 2.2) - .16 * near(y, 4.6, HH); s *= .70 + .30 * near(Math.min(z - z0, z1 - z), 0, 1.3); s *= .82 + .18 * near(y - H, 0, .25); let l = 0; for (const f of pr) { const dy = y - (f.y + f.h / 2 + .06), dz = (z - f.z) / (f.w * .62); l += .26 * Math.exp(-dz * dz * 1.5) * Math.exp(-(dy > 0 ? dy * dy * 26 : dy * dy * 3.2)); } l = Math.min(l, .30); s *= .75; o[0] = s + l; o[1] = s * .825 + l * .78; o[2] = s * .655 + l * .54; });
        P.push(w); }
      const pm = mesh(g, mergeGeometries(P), new THREE.MeshBasicMaterial({ map: K.tex('plaster.jpg'), vertexColors: true }), 'plaster'); pm.userData.keep = true; },
    () => { // ---- ceiling: walnut coffers, frosted panes with a low evening light, opal globes on brass rods ----
      const cy = HH - .02, nx = 4, nz = Math.round(RL / 2.2), cw = W / nx, cl = RL / nz, L = [], add = q => L.push(q.index ? q.toNonIndexed() : q), pane = new THREE.PlaneGeometry(W, RL, nx * 8, nz * 8); pane.rotateX(Math.PI / 2); pane.translate(0, cy, (z0 + z1) / 2);
      K.paint(pane, (x, y, z, o) => { const a = Math.abs(((x + W / 2) / cw) % 1 - .5) * 2, b = Math.abs(((z - z0) / cl) % 1 - .5) * 2, e = Math.pow(Math.max(a, b), 3), s = .40 * (1 - .62 * e); o[0] = s; o[1] = s * .74; o[2] = s * .42; }); mesh(g, pane, new THREE.MeshBasicMaterial({ vertexColors: true }), 'panes');
      for (let i = 0; i <= nx; i++) { add(K.put(K.board(.15, .26, RL, .012), -W / 2 + i * cw, cy - .14, (z0 + z1) / 2)); add(K.put(K.board(.09, .03, RL, .01, .85), -W / 2 + i * cw, cy - .282, (z0 + z1) / 2)); } for (let j = 0; j <= nz; j++) { add(K.put(K.board(W, .24, .15, .012), 0, cy - .13, z0 + j * cl)); add(K.put(K.board(W, .028, .09, .01, .85), 0, cy - .262, z0 + j * cl)); }
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) add(K.put(K.mould(cw - .15, cl - .15, [[0, .15], [.012, .135], [.022, .10], [.040, .075], [.046, .05], [.060, .012]]), -W / 2 + (i + .5) * cw, cy, z0 + (j + .5) * cl, Math.PI / 2));
      const cm = mergeGeometries(L); { const c = cm.attributes.color, n = cm.attributes.normal; for (let i = 0; i < c.count; i++) { const s = n.getY(i) < -.7 ? .50 : .62; c.setXYZ(i, c.getX(i) * s, c.getY(i) * s, c.getZ(i) * s); } } const m = mesh(g, cm, K.beamM, 'coffers'); m.userData.keep = true;
      const cap = document.createElement('canvas'); cap.width = cap.height = 128; const x = cap.getContext('2d'), gr = x.createRadialGradient(64, 70, 4, 64, 64, 64); gr.addColorStop(0, '#f1e0bd'); gr.addColorStop(.5, '#e6d0a6'); gr.addColorStop(.82, '#c9ab7c'); gr.addColorStop(1, '#94764d'); x.fillStyle = '#94764d'; x.fillRect(0, 0, 128, 128); x.fillStyle = gr; x.beginPath(); x.arc(64, 64, 64, 0, 6.29); x.fill(); const ct = new THREE.CanvasTexture(cap); ct.colorSpace = THREE.SRGBColorSpace;
      const br = [], gl = [], globe = K.lathe([[.058, .150], [.066, .143], [.084, .134], [.128, .098], [.156, .050], [.166, 0], [.158, -.052], [.132, -.100], [.090, -.136], [.045, -.156], [0, -.162]], K.small ? 24 : 36);
      [-W / 2 + 2.25, W / 2 - 2.25].forEach((xx, ri) => { for (let k = 0; k < 4; k++) { const zz = z0 + 2.2 + (k + (ri ? .5 : 0)) * (RL - 5.6) / 4, y = 3.70; gl.push(globe.clone().translate(xx, y, zz));
          br.push(K.rod(V3(xx, y + .2, zz), V3(xx, cy - .29, zz), .0065, 10), K.lathe([[.0065, .235], [.012, .232], [.016, .222], [.013, .212], [.022, .205], [.050, .192], [.062, .178], [.065, .160], [.070, .156], [.070, .146], [.062, .143]], 26).translate(xx, y, zz), K.lathe([[.0065, -.05], [.014, -.045], [.030, -.022], [.062, -.012], [.068, 0]], 26).translate(xx, cy - .29, zz)); } });
      mesh(g, mergeGeometries(gl), new THREE.MeshMatcapMaterial({ matcap: ct }), 'globes'); mesh(g, mergeGeometries(br.map(q => { const r = q.index ? q.toNonIndexed() : q; r.deleteAttribute('uv'); return r; })), K.brassM, 'globe-brass'); },
    () => { // ---- the night sky behind Down to Earth, the carpet, every shadow on the floor ----
      const sky = new THREE.Mesh(new THREE.PlaneGeometry(W - .06, HH - .5), new THREE.MeshBasicMaterial({ map: K.tex('stars.jpg', false), toneMapped: false })); sky.rotation.y = Math.PI; sky.position.set(0, (HH - .5) / 2 + .02, z1 - .045); sky.raycast = () => {}; g.add(sky);
      const RW = 4.3, RH = 6.7, rug = new THREE.PlaneGeometry(RW, RH, 20, 30); rug.rotateX(-Math.PI / 2); K.paint(rug, (x, y, z, o) => { o[0] = o[1] = o[2] = .74 + .16 * Math.exp(-(x * x / 6 + z * z / 14)); }); rug.translate(0, .016, mid); mesh(g, rug, new THREE.MeshBasicMaterial({ map: K.tex('rug.jpg', false), vertexColors: true }), 'carpet');
      const ed = new THREE.BoxGeometry(RW, .012, RH).toNonIndexed(); ed.translate(0, .0095, mid); K.paint(ed, (x, y, z, o) => { o[0] = .030; o[1] = .040; o[2] = .055; }); mesh(g, ed, new THREE.MeshBasicMaterial({ vertexColors: true }), 'carpet-edge');
      const fr = [-1, 1].map(s => { const f = new THREE.PlaneGeometry(RW - .02, .13, 1, 1); f.rotateX(-Math.PI / 2); if (s < 0) f.rotateY(Math.PI); f.translate(0, .013, mid + s * (RH / 2 + .064)); return f; }), ft = K.tex('fringe.png'); ft.repeat.set(3, 1); mesh(g, mergeGeometries(fr), new THREE.MeshBasicMaterial({ map: ft, alphaTest: .45, color: '#b9b0a0' }), 'fringe');
      const q = 56, cv = document.createElement('canvas'); cv.width = Math.round(W * q); cv.height = Math.round(RL * q); const c = cv.getContext('2d'), blot = (x, z, ry, w, d, a, b) => { c.save(); c.shadowColor = `rgba(20,11,5,${a})`; c.shadowBlur = b * q; c.shadowOffsetX = 5000; c.fillStyle = '#000'; c.translate((x + W / 2) * q - 5000, (z - z0) * q); c.rotate(-ry); c.fillRect(-w / 2 * q, -d / 2 * q, w * q, d * q); c.restore(); };
      for (const s of [-1, 1]) blot(s * W / 2, (z0 + z1) / 2, 0, .5, RL, .5, .5); blot(0, z1, 0, W, .4, .55, .5); blot(0, mid, 0, RW + .02, RH + .24, .5, .10); blot(0, mid, 0, RW, RH, .22, .4);
      for (const d of hall.desks || []) { const fx = Math.sin(d.ry), fz = Math.cos(d.ry); blot(d.x, d.z, d.ry, d.TW, 1, .8, .10); blot(d.x + fx * .12, d.z + fz * .12, d.ry, d.TW + .1, 1.15, .55, .45); const cx = d.x + fx * .95 + fz * .05, cz = d.z + fz * .95 - fx * .05; blot(cx, cz, d.ry + .22, .52, .5, .62, .22); for (const [a, b] of [[-.24, -.24], [.24, -.24], [-.22, .22], [.22, .22]]) { const r = d.ry + Math.PI + .22; blot(cx + Math.cos(r) * a + Math.sin(r) * b, cz - Math.sin(r) * a + Math.cos(r) * b, r, .05, .05, .9, .035); } }
      for (const s of [-1, 1]) { blot(s * (W / 2 - .7), z1 - .2, 0, 1.15, .4, .8, .12); blot(s * (W / 2 - .7), z1 - .3, 0, 1.2, .5, .5, .4); } for (const p of world._lbPots = potSpots(W, z0, z1, S)) { blot(p.x, p.z, 0, p.r * 1.5, p.r * 1.5, .75, .10); blot(p.x, p.z, 0, p.r * 2.2, p.r * 2.2, .42, .34); }
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.userData.once = true; const f = new THREE.Mesh(new THREE.PlaneGeometry(W, RL), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); f.rotation.x = -Math.PI / 2; f.position.set(0, .0055, (z0 + z1) / 2); f.renderOrder = 1; f.raycast = () => {}; f.name = 'floor-shade'; g.add(f); },
    () => shelves(world, hall, K, z1),
    () => { models(world, hall, K, z1); pots(world, g); },
  ];
}
const potSpots = (W, z0, z1, S) => { const wx = W / 2 - .42, zA = S[0].z, zB = S[1].z; return [{ k: 'low', x: -2.02, z: z1 - .46, s: 1.28, r: .23 }, { k: 'low', x: 2.02, z: z1 - .46, s: 1.18, r: .22 }, { k: 'tree', x: -wx, z: (zA + zB) / 2, s: 1.72, r: .2 }, { k: 'low', x: wx, z: (zA + zB) / 2, s: 1.42, r: .25 }, { k: 'low', x: -wx - .02, z: z0 + 1.0, s: 1.22, r: .22 }, { k: 'tree', x: wx, z: z0 + 1.0, s: 1.6, r: .2 }]; };

function clayPot(h) {   // a thrown clay pot with a rolled rim, soil inside
  const K = h.userData.K, g = K.lathe([[0, 0], [.135, 0], [.142, .006], [.176, .27], [.186, .275], [.197, .285], [.199, .335], [.193, .345], [.183, .345], [.178, .33], [.175, .30]], K.small ? 24 : 36); K.paint(g, (x, y, z, o) => { const s = (.55 + .45 * near(y, 0, .2)) * (y > .27 && y < .29 ? .72 : 1) * (1 + .05 * Math.sin(y * 260)); o[0] = .36 * s; o[1] = .155 * s; o[2] = .085 * s; });
  mesh(h, g, K.potM ||= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, envMap: K.env, envMapIntensity: 1.1 })); const so = new THREE.CircleGeometry(.178, 24); so.rotateX(-Math.PI / 2); so.translate(0, .312, 0); K.paint(so, (x, y, z, o) => { const s = .5 + Math.random() * .6; o[0] = .030 * s; o[1] = .019 * s; o[2] = .012 * s; }); mesh(h, so, K.potM); }
const calm = o => { const M = {}; o.traverse(c => { if (c.isMesh) { const u = c.material.uuid; c.material = M[u] ||= (() => { const m = c.material.clone(), leaf = /leaves/.test(m.name); m.envMapIntensity = leaf ? .62 : .7; if (leaf) { m.roughnessMap = null; m.metalnessMap = null; m.metalness = 0; m.roughness = .78; m.color.set('#d3dcc4'); } return m; })(); } }); return o; };
export function potPlant(world, g, x, z, s, ry = 0) { return world.prop('potted_plant_02', { env: .85 }).then(o => { if (!o) return; const h = new THREE.Group(); h.add(calm(o)); h.scale.setScalar(s); world.placeProp(g, h, x, 0, z, ry); return h; }); }
function pots(world, g) {   // six plants, near their real size, none of them reaching a desk
  for (const [i, p] of world._lbPots.entries()) world.prop(p.k === 'low' ? 'potted_plant_02' : 'pachira_aquatica_01', { env: .85 }).then(o => { if (!o) return; calm(o); const h = new THREE.Group(); h.userData.K = libraryKit(world); h.add(o); o.updateMatrixWorld(true);
    if (p.k === 'tree') { const kids = o.children.length > 1 ? o.children : (o.children[0]?.children || []); if (kids.length > 1) { let best = null, bh = -1; for (const k of kids) { const b = new THREE.Box3().setFromObject(k), y = b.max.y - b.min.y; if (y > bh) { bh = y; best = k; } } kids.slice().forEach(k => { if (k !== best) k.parent.remove(k); }); } const b = new THREE.Box3().setFromObject(o), c = b.getCenter(V3()); o.position.x -= c.x; o.position.z -= c.z; o.position.y -= b.min.y; const k = p.s / (b.max.y - b.min.y); o.scale.multiplyScalar(k); o.position.multiplyScalar(k); o.position.y += .30; clayPot(h); } else h.scale.setScalar(p.s);
    world.placeProp(g, h, p.x, 0, p.z, i * 1.9 + .4); });
}

function shelves(world, hall, K, z1) {   // the books: cloth, gilt titles, rounded spines; sets, gaps, a few leaning, a few lying down
  const N = 16, g0 = new THREE.BoxGeometry(1, 1, 1, K.small ? 3 : 5, 1, 1), p = g0.attributes.position, n = g0.attributes.normal, u = g0.attributes.uv; for (let i = 0; i < p.count; i++) { const front = n.getZ(i) > .5; if (p.getZ(i) > 0) p.setZ(i, .5 - Math.pow(Math.abs(p.getX(i)) * 2, 2) * .055); if (!front) u.setXY(i, .06 + .02 * u.getX(i), .24 + .3 * u.getY(i)); }
  K.paint(g0, (x, y, z, o, nx, ny, nz) => { const s = nz > .5 ? (.62 + .38 * near(.5 - y, 0, .45)) * (1 - .42 * Math.pow(Math.abs(x) * 2, 4)) : ny > .5 ? .5 : .45; o[0] = s; o[1] = s * .97; o[2] = s * .92; });
  const Y = [.143, .7362, 1.2898, 1.8138, 2.3081], C = [.56, .52, .49, .46, .41], L = [], half = .485, zf = z1 - .03 - .18;
  for (const sx of [-1, 1]) { const cx = sx * (hall.W / 2 - .7); Y.forEach((y, k) => { let x = -half, run = 0, tile = 0, h = 0, w = 0, d = 0, set = 1; const lie = Math.random() < .55 ? rnd(-.15, .22) : 9, gap = Math.random() < .5 ? rnd(.05, .3) : 9; let laid = false, gapped = false;
      while (x < half - .02) {
        if (!laid && x > lie) { laid = true; let yy = y; const bw = rnd(.24, .28), c = 3 + (Math.random() * 3 | 0); for (let q = 0; q < c; q++) { const t = rnd(.026, .044), l = bw - q * .012; if (x + bw > half) break; L.push({ x: cx + x + bw / 2, y: yy + t / 2, z: zf - rnd(.06, .08), w: t, h: l, d: .17, rz: Math.PI / 2, ry: rnd(-.04, .04), t: Math.random() * N | 0, s: rnd(.8, 1) }); yy += t; } x += bw + .012; run = 0; continue; }
        if (!gapped && x > gap) { gapped = true; x += rnd(.06, .12); run = 0; }
        if (run <= 0) { run = Math.random() < .3 ? 2 + (Math.random() * 4 | 0) : 1; tile = Math.random() * N | 0; h = Math.min(C[k] - .05, rnd(.20, .335)); w = rnd(.020, .050); d = rnd(.15, .21); set = rnd(.82, 1.06); }
        const lean = run === 1 && Math.random() < .07 ? rnd(.10, .17) : 0; if (x + w + lean * h > half) break; L.push({ x: cx + x + w / 2 + lean * h / 2, y: y + h / 2 * Math.cos(lean) + w / 2 * Math.sin(lean), z: zf - rnd(.045, .062), w, h, d, rz: lean, ry: 0, t: tile, s: set }); x += w + .0012 + lean * h; run--; } }); }
  // (each case faces the visitor, towards -z: the books are mirrored with it)
  const m = K.spineM = new THREE.MeshBasicMaterial({ map: K.tex('spines.jpg', false), vertexColors: true }); m.onBeforeCompile = s => { s.vertexShader = 'attribute float aTile;\n' + s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n vMapUv=vec2((aTile+.02+uv.x*.96)/16.,uv.y);'); }; m.customProgramCacheKey = () => 'lb-spines';
  const im = new THREE.InstancedMesh(g0, m, L.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), A = new Float32Array(L.length), c = new THREE.Color(); L.forEach((b, i) => { im.setMatrixAt(i, M.compose(V3(b.x, b.y, b.z - .0), Q.setFromEuler(E.set(0, Math.PI + b.ry, b.rz, 'ZYX')), V3(b.w, b.h, b.d))); im.setColorAt(i, c.setScalar(b.s)); A[i] = b.t; });
  g0.setAttribute('aTile', new THREE.InstancedBufferAttribute(A, 1)); im.name = 'library-books'; im.raycast = () => {}; hall.group.add(im);
}

function models(world, hall, K, z1) {   // the Blender desks and cases: one mesh each for the whole room
  const flat = s => { const o = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2]]) { const a = s.attributes[k], f = new Float32Array(a.count * n); for (let i = 0; i < a.count; i++) { f[i * n] = a.getX(i); f[i * n + 1] = a.getY(i); if (n > 2) f[i * n + 2] = a.getZ(i); } o.setAttribute(k, new THREE.BufferAttribute(f, n)); } if (s.index) o.setIndex([...s.index.array]); return o; };
  const parts = o => { const L = {}; let map = null; o.updateMatrixWorld(true); o.traverse(c => { if (c.isMesh) { const q = flat(c.geometry); q.applyMatrix4(c.matrixWorld); L[(c.name || c.parent.name).replace(/[._]?\d{3}$/, '')] = q; map ||= c.material.map; } }); return [L, map]; };
  const place = (q, x, z, ry) => q.applyMatrix4(new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0, z));
  world.prop('lb_desk').then(o => { if (!o) return; const [P, map] = parts(o), L = [];
    const ped2 = P.lb_ped.clone(); ped2.scale(-1, 1, 1); { const ix = ped2.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } }   // (the left pedestal is the right one in a mirror, so its lit side is the outer one)
    for (const d of hall.desks) { const e = (d.TW - DTW) / 2, wide = q => { const p = q.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + clamp(p.getX(i) / .5, -1, 1) * e); return q; };   // a wider desk grows in its middle: corners and mouldings keep their shape
      L.push(place(wide(P.lb_top.clone()), d.x, d.z, d.ry), place(wide(P.lb_apron.clone()), d.x, d.z, d.ry)); for (const s of [-1, 1]) L.push(place((s > 0 ? P.lb_ped.clone() : ped2.clone()).translate(s * (DTW / 2 - .30 + e), 0, 0), d.x, d.z, d.ry)); }
    const m = mesh(hall.group, mergeGeometries(L), K.baked(map), 'desks'); world.compileOnly?.([m]); });
  world.prop('lb_case').then(o => { if (!o) return; const [P, map] = parts(o), q = Object.values(P)[0]; const m = mesh(hall.group, mergeGeometries([-1, 1].map(s => place(q.clone(), s * (hall.W / 2 - .7), z1 - .23, Math.PI))), K.baked(map), 'bookcases'); world.compileOnly?.([m]); });
}
