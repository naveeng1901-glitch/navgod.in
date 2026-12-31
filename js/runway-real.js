/* Hall 03's real things (2026-12-26): Ryndia shawls folded over their poles and the living-root bridge (Blender, tools/ryndia/make_ryndia.py), dried bamboo with
   joints and rope, woven cane lanterns, yellow flowers with real petals, vines whose leaves grow from their stems, pebbled water, timber and brass, damp earth.
   Surfaces: tools/ryndia/textures.py (CC0 photos from Poly Haven). No lights are added; shade is painted into the vertices. */
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
const rnd = (a, b) => a + Math.random() * (b - a), V3 = (x, y, z) => new THREE.Vector3(x, y, z), SET = 'assets/runway/set/';

export function runwayKit(world) {
  if (world._ryKit) return world._ryKit;
  const low = world.gpu?.tier === 'low', small = low || world.isMobile, env = (world.makeCaseEnvNow?.(), world.caseEnv), aniso = world.renderer.capabilities.getMaxAnisotropy(), C = {};
  const tex = (f, u = 1, v = 1, wrap = true) => C[f] ||= (() => { const p = f.includes('/') ? f : SET + f, t = world.under(world.loader.load(p), p); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = small ? 4 : aniso; if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(u, v); return t; })();
  const paint = (g, f) => { const p = g.attributes.position, n = g.attributes.normal, c = new Float32Array(p.count * 3), o = [0, 0, 0]; for (let i = 0; i < p.count; i++) { f(p.getX(i), p.getY(i), p.getZ(i), o, n ? n.getX(i) : 0, n ? n.getY(i) : 1, n ? n.getZ(i) : 0); c.set(o, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; };
  const lin = g => { const c = g.attributes.color.array; for (let i = 0; i < c.length; i++) c[i] = Math.pow(Math.max(0, c[i]), 2.2); return g; };   // colours chosen by eye (sRGB) -> the linear values a vertex colour needs
  const K = { low, small, env, tex, paint };

  // ---- bamboo: a dried culm, swollen at every joint, its rings where the picture has them ----
  K.bambooMat = new THREE.MeshStandardMaterial({ map: tex('bamboo.jpg'), roughness: .52, envMap: env, envMapIntensity: .5, vertexColors: true, color: '#d2c6ac', emissive: '#1c150a', emissiveIntensity: .5 });
  K.culm = (h, r0, r1, joint = .40) => {   // standing on y = 0
    const pts = []; for (let y = 0; y < h; y += joint) { const r = r0 + (r1 - r0) * y / h; for (const [d, k] of [[0, 1.10], [.018, 1.02], [joint * .5, .965], [joint - .02, 1.015]]) if (y + d <= h) pts.push(new THREE.Vector2(r * k, y + d)); }
    pts.push(new THREE.Vector2(r1, h), new THREE.Vector2(.0005, h)); const g = new THREE.LatheGeometry(pts, small ? 8 : 12), u = g.attributes.uv, p = g.attributes.position, ou = Math.random(), ov = Math.floor(rnd(0, 4)) / 4;
    for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) + ou, -p.getY(i) / joint / 4 + ov);
    const k0 = rnd(.82, 1.05); return paint(g, (x, y, z, o) => { const s = k0 * (.62 + .38 * Math.min(1, y / 1.1)); o[0] = s; o[1] = s * .985; o[2] = s * .95; }); };
  K.ropeMat = new THREE.MeshStandardMaterial({ color: '#7c5f3c', roughness: .95 });
  K.rope = (r, turns = 4, w = .009) => { const pts = []; for (let i = 0; i <= turns * 10; i++) { const a = i / 10 * 6.283; pts.push(V3(Math.cos(a) * r, (i / (turns * 10) - .5) * turns * w * 1.9, Math.sin(a) * r)); } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), turns * (small ? 7 : 10), w, small ? 3 : 5); };

  // ---- a woven cane lantern: two sets of flat strips crossing over a shape, bound rims, the light seen through the gaps ----
  K.caneMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }); K.paperMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  K.lantern = (prof, n, twist, rims) => {   // prof: [r, y] from top to bottom
    const H = prof.length - 1, at = t => { const x = Math.min(H - 1e-6, Math.max(0, t * H)), i = Math.floor(x), f = x - i; return [prof[i][0] + (prof[i + 1][0] - prof[i][0]) * f, prof[i][1] + (prof[i + 1][1] - prof[i][1]) * f]; };
    const P = [], Cc = [], S = small ? 7 : 11, y0 = prof[0][1], y1 = prof[H][1], mid = (y0 + y1) / 2;
    const quad = (a, b, c, d, k) => { for (const v of [a, b, c, a, c, d]) { P.push(...v); const g = 1 - Math.min(1, Math.abs(v[1] - mid) / (Math.abs(y0 - y1) * .62)); const s = k * (.42 + .62 * g); Cc.push(.66 * s, .40 * s, .17 * s); } };
    for (const dir of [1, -1]) for (let i = 0; i < n; i++) { const a0 = i / n * 6.283, tone = rnd(.8, 1.15); for (let j = 0; j < S; j++) { const e = [j / S, (j + 1) / S].map(t => { const [r, y] = at(t), a = a0 + dir * twist * t, w = .55 / n * 1.35, lift = 1 + (dir > 0 ? .012 : -.012) * (Math.floor(j + i) % 2 ? 1 : -1); return [-w, w].map(d => [Math.cos(a + d) * r * lift, y, Math.sin(a + d) * r * lift]); }); quad(e[0][0], e[0][1], e[1][1], e[1][0], tone); } }
    for (const t of rims) { const [r, y] = at(t), g = new THREE.TorusGeometry(r * 1.015, .0085, 5, 22).toNonIndexed(); g.rotateX(Math.PI / 2); g.translate(0, y, 0); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); const s = .75 + .35 * Math.sin(i); Cc.push(.36 * s, .215 * s, .095 * s); } }
    const cane = new THREE.BufferGeometry(); cane.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); cane.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3));
    const inner = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(Math.max(.002, r * .93), y)), 20); inner.deleteAttribute('normal'); inner.deleteAttribute('uv');
    const paper = paint(inner, (x, y, z, o) => { const g = Math.exp(-Math.pow((y - mid) / (Math.abs(y0 - y1) * .42), 2)); o[0] = .62 + .38 * g; o[1] = .33 + .37 * g; o[2] = .10 + .24 * g; });
    return [lin(cane), lin(paper)]; };
  K.bell = K.lantern([[.022, .17], [.075, .152], [.128, .10], [.168, .02], [.19, -.07], [.196, -.15]], small ? 13 : 18, 1.25, [.02, .985]);
  K.drum = K.lantern([[.098, .43], [.112, .39], [.118, .22], [.112, .06], [.10, .015]], small ? 12 : 17, .95, [.0, .12, .88, 1]);

  // ---- timber: a beam whose grain runs along it, at its true size ----
  K.woodMat = new THREE.MeshStandardMaterial({ map: tex('assets/materials/oak_smoked.jpg'), color: '#d2baa2', roughness: .6, envMap: env, envMapIntensity: .4 });
  K.beam = (w, h, d) => { const g = new THREE.BoxGeometry(w, h, d), p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, L = Math.max(w, h, d), ax = L === w ? 0 : L === h ? 1 : 2, o = Math.random(), get = (i, k) => k === 0 ? p.getX(i) : k === 1 ? p.getY(i) : p.getZ(i);
    for (let i = 0; i < u.count; i++) { const na = Math.abs(n.getX(i)) > .5 ? 0 : Math.abs(n.getY(i)) > .5 ? 1 : 2, rest = [0, 1, 2].filter(k => k !== na), long = rest.includes(ax) ? ax : rest[0], cross = rest.find(k => k !== long); u.setXY(i, get(i, cross) / .9 + o, get(i, long) / 1.8 + o); } return g; };

  // ---- a leaf with a fold and a droop, growing from its base at the origin ----
  K.leaf = () => { const g = new THREE.PlaneGeometry(1, 1.25, 2, small ? 1 : 3); g.translate(0, .6, 0); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, Math.abs(x) * .28 - y * y * .22); } g.computeVertexNormals(); return g; };
  // the way a leaf sits on a stem: tip pointing along `dir`, face up
  K.sit = (dir, roll = 0) => { const y = dir.clone().normalize(), up = Math.abs(y.y) > .95 ? V3(1, 0, 0) : V3(0, 1, 0), x = V3().crossVectors(y, up).normalize(), z = V3().crossVectors(x, y); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)).multiply(new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), roll)); };
  K.vine = (pts, r, step, size, leaves) => {   // a stem with leaves left and right of it, bigger near its root
    const c = new THREE.CatmullRomCurve3(pts), L = c.getLength(), n = Math.max(3, Math.round(L / step)); let a = rnd(0, 6.28);
    for (let i = 1; i <= n; i++) { const t = i / n, p = c.getPointAt(Math.min(1, t)), tg = c.getTangentAt(Math.min(1, t)); a += 2.4 + rnd(-.4, .4); const out = V3(Math.cos(a), rnd(-.45, .1), Math.sin(a)); leaves.push([p, size * (1.12 - t * .55) * rnd(.8, 1.15), false, K.sit(out.addScaledVector(tg, .55), rnd(-.5, .5))]); }
    return new THREE.TubeGeometry(c, Math.max(small ? 3 : 5, Math.round(L * (small ? 4 : 9))), r, small ? 3 : 4); };

  // ---- a low broad-leaf plant: every leaf cut as a shape (no ragged picture edges), on its own stalk, folded at the rib and bowing outward. Stays inside a 0.46 m circle ----
  K.plantMat = () => { const c = document.createElement('canvas'), W = 256, H = 512; c.width = W; c.height = H; const x = c.getContext('2d'), gr = x.createLinearGradient(0, 0, W, 0);
    gr.addColorStop(0, '#3c6430'); gr.addColorStop(.46, '#557f3d'); gr.addColorStop(.54, '#4d7638'); gr.addColorStop(1, '#335a2b'); x.fillStyle = gr; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 2600; i++) { x.fillStyle = `rgba(${Math.random() < .5 ? '150,180,90' : '18,40,18'},${Math.random() * .09})`; x.fillRect(Math.random() * W, Math.random() * H, rnd(1, 5), rnd(1, 4)); }
    for (let k = 0; k < 11; k++) for (const s of [-1, 1]) { const y = H * (.97 - k * .085), path = o => { x.beginPath(); x.moveTo(W / 2, y + o); x.quadraticCurveTo(W / 2 + s * W * .22, y - 26 + o, W / 2 + s * W * .52, y - 88 + o); x.stroke(); };
      x.lineWidth = 9; x.strokeStyle = 'rgba(20,44,18,.22)'; path(7); x.lineWidth = 2.6; x.strokeStyle = 'rgba(168,196,120,.55)'; path(0); }   // side veins, each with its own small valley
    x.fillStyle = 'rgba(24,48,20,.3)'; x.fillRect(W / 2 + 4, 0, 6, H); x.fillStyle = 'rgba(184,206,138,.85)'; x.fillRect(W / 2 - 3, 0, 6, H);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData.once = true; return new THREE.MeshStandardMaterial({ map: t, vertexColors: true, side: THREE.DoubleSide, roughness: .46, envMap: env, envMapIntensity: .55 }); };
  K.plant = () => { const P = [], U = [], Cc = [], I = [], rows = small ? 5 : 8, cols = 4, N = small ? 9 : 13, up = V3(0, 1, 0);
    for (let k = 0; k < N; k++) { const ring = k < N * .4 ? 0 : 1, a = k * 2.4 + rnd(-.25, .25), dir = V3(Math.cos(a), 0, Math.sin(a)), sd = V3(-dir.z, 0, dir.x), h = ring ? rnd(.15, .27) : rnd(.30, .42), o = ring ? rnd(.09, .15) : rnd(.03, .08), len = ring ? rnd(.25, .31) : rnd(.24, .30), wid = len * rnd(.60, .72), rise = ring ? rnd(.35, .7) : rnd(.7, 1.1), b = P.length / 3, tone = rnd(.82, 1.12), cr = (ring ? .72 : 1) * tone;
      for (let j = 0; j <= rows; j++) { const t = j / rows, w = wid * .5 * Math.pow(Math.sin(Math.PI * Math.pow(t * .985 + .012, .62)), .82), out = o + len * (t * .88), y = h + len * (rise * t - 1.05 * t * t);
        for (let i = 0; i <= cols; i++) { const q = i / cols * 2 - 1, lift = Math.abs(q) * w * .42 + .007 * Math.sin(t * 15 + q * 2) * Math.abs(q), v = dir.clone().multiplyScalar(out).addScaledVector(sd, q * w).addScaledVector(up, y + lift); P.push(v.x, v.y, v.z); U.push(.5 + q * .5 * Math.min(1, w / (wid * .5) + .15), t); const s = cr * (.62 + .38 * Math.min(1, t * 1.6)); Cc.push(s * 1.02, s, s * .92); } }
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const q = b + j * (cols + 1) + i; I.push(q, q + 1, q + cols + 1, q + 1, q + cols + 2, q + cols + 1); }
      const e = P.length / 3; for (let j = 0; j <= 2; j++) { const t = j / 2, m = dir.clone().multiplyScalar(o * t * t + .012).addScaledVector(up, h * t + (j === 2 ? .004 : 0)); for (const q of [-1, 1]) { P.push(m.x + sd.x * q * .0055, m.y, m.z + sd.z * q * .0055); U.push(.5 + q * .01, .5); const s = (.3 + .4 * t) * tone; Cc.push(s, s, s * .8); } } for (let j = 0; j < 2; j++) { const q = e + j * 2; I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3)); g.setIndex(I); g.computeVertexNormals(); g.computeBoundingSphere(); return g; };

  // ---- a yellow flower: five cupped petals, a deep throat; and its bud ----
  K.bloom = () => { const P = [], Cc = [], I = []; const deep = [.55, .27, .05], midc = [.80, .60, .20], tip = [.90, .775, .43], rows = small ? 3 : 4;
    for (let k = 0; k < 5; k++) { const a = k / 5 * 6.283 + rnd(-.06, .06), b = P.length / 3, tw = rnd(-.10, .10), len = rnd(.44, .5);
      for (let j = 0; j <= rows; j++) { const t = j / rows, w = .03 + .195 * Math.pow(Math.sin(Math.min(1, t * .92 + .04) * 2.55), .9) * (t > .97 ? .55 : 1), y = .10 * Math.sin(t * 2.4) + .05 * t * t + tw * t * .3;
        for (const s of [-1, 0, 1]) { const x = s * w, r = .015 + t * len; P.push(Math.cos(a) * r - Math.sin(a) * x, y + Math.abs(s) * .035 * t + (s ? .012 * Math.sin(j * 2 + k) : 0), Math.sin(a) * r + Math.cos(a) * x); const m = Math.min(1, t * 1.9), q = Math.max(0, t * 1.5 - .5), sh = s ? 1.02 : .80; for (let c = 0; c < 3; c++) Cc.push(((deep[c] * (1 - m) + midc[c] * m) * (1 - q) + tip[c] * q) * sh); } }
      for (let j = 0; j < rows; j++) for (let i = 0; i < 2; i++) { const q = b + j * 3 + i; I.push(q, q + 3, q + 1, q + 1, q + 3, q + 4); } }
    { const b = P.length / 3; for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; P.push(Math.cos(a) * .028, .02, Math.sin(a) * .028); Cc.push(.62, .36, .08); } P.push(.03, .19, .02); Cc.push(.93, .68, .22); for (let i = 0; i < 5; i++) I.push(b + i, b + 5, b + (i + 1) % 5); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3)); g.setIndex(I); return lin(g); };
  K.bud = () => lin(paint(new THREE.LatheGeometry([[.001, 0], [.07, .05], [.095, .16], [.065, .31], [.001, .42]].map(([r, y]) => new THREE.Vector2(r, y)), 6), (x, y, z, o) => { const t = Math.min(1, Math.max(0, (y - .08) / .14)), s = .8 + .25 * Math.sin(Math.atan2(z, x) * 3); o[0] = (.30 * (1 - t) + .80 * t) * s; o[1] = (.36 * (1 - t) + .60 * t) * s; o[2] = (.13 * (1 - t) + .20 * t) * s; }));

  // ---- a river stone, never the same twice once turned and scaled ----
  K.stone = (d = 2) => { const ico = new THREE.IcosahedronGeometry(1, d); ico.deleteAttribute('uv'); ico.deleteAttribute('normal'); const g = mergeVertices(ico, 1e-3), p = g.attributes.position, v = V3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.multiplyScalar(1 + .13 * Math.sin(v.x * 3.1 + v.y * 2) + .08 * Math.sin(v.z * 4.7 + 1) + .03 * Math.sin(v.x * 11 + v.z * 9)); p.setXYZ(i, v.x, v.y * .62, v.z); } g.computeVertexNormals(); return paint(g, (x, y, z, o) => { const s = .62 + .38 * Math.min(1, Math.max(0, (y + .35) / .6)) + .05 * Math.sin(x * 13 + z * 17); o[0] = s; o[1] = s; o[2] = s; }); };
  return (world._ryKit = K);
}

/* the shawls and the bridge, once their models are here */
export function runwayModels3D(world, g, poles, ZA, T) {
  const K = runwayKit(world), flat = src => { const o = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) { const a = src.attributes[k]; if (!a) continue; const f = new Float32Array(a.count * n); for (let i = 0; i < a.count; i++) { f[i * n] = a.getX(i); f[i * n + 1] = a.getY(i); if (n > 2) f[i * n + 2] = a.getZ(i); } o.setAttribute(k, new THREE.BufferAttribute(f, n)); } o.setIndex(Array.from(src.index.array)); const u = o.attributes.uv; for (let i = 0; i < u.count; i++) u.setY(i, 1 - u.getY(i)); return o; };
  const parts = o => { const L = {}; o.updateMatrixWorld(true); o.traverse(c => { if (c.isMesh) L[c.name.replace(/[.]?\d{3}$/, '')] = flat(c.geometry); }); return L; };
  world.prop('ry_cloth').then(o => { if (!o) return; const P = parts(o), L = [];
    poles.forEach(([x, y, z, ry], i) => { const k = (i * 2 + (i >> 1)) % 3, d = i % 3, m = new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), V3(1, 1, 1));
      for (const n of ['cloth' + k, 'tassel' + k]) { if (!P[n]) continue; const q = P[n].clone(); q.applyMatrix4(m); q.deleteAttribute('normal'); const u = q.attributes.uv; for (let j = 0; j < u.count; j++) u.setX(j, (d + .012 + u.getX(j) * .976) / 3); L.push(q); } });
    const mat = new THREE.MeshBasicMaterial({ map: K.tex('ryndia.jpg', 1, 1, false), vertexColors: true, side: THREE.DoubleSide, color: new THREE.Color(1.12, 1.09, 1.03) }), top = poles[0][1];
    mat.onBeforeCompile = sh => { sh.uniforms.uTime = T; sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float dn=max(0.,${top.toFixed(2)}-position.y), ph=uTime*.7+position.z*1.7+position.x*.6; transformed.z+=(sin(ph)*.7+sin(ph*2.1+dn*1.4)*.3)*.012*dn*dn; transformed.x+=sin(ph*.8+dn)*.006*dn;`); };   // a slow breath of air, more toward the hem
    const m = new THREE.Mesh(mergeGeometries(L), mat); m.name = 'shawls'; m.raycast = () => {}; g.add(m); world.compileOnly?.([m]); });
  world.prop('ry_bridge').then(o => { if (!o) return; const P = Object.values(parts(o))[0]; if (!P) return;
    const m = new THREE.Mesh(P, new THREE.MeshStandardMaterial({ map: K.tex('bark.jpg'), vertexColors: true, roughness: .82, envMap: K.env, envMapIntensity: .8, emissive: '#1a140c', emissiveIntensity: .7 })); m.position.z = ZA; m.name = 'root-bridge'; m.raycast = () => {}; g.add(m); world.compileOnly?.([m]); });
}

/* damp earth and moss under the plants, with everything's shade and the lanterns' warmth painted into it: one mesh, one draw */
export function runwayGround(world, g, { L, W, PW, z0, z1, poles, lamps }) {
  const K = runwayKit(world), st = K.small ? .22 : .13, geo = new THREE.PlaneGeometry(W - .06, L - .06, Math.round(W / st), Math.round(L / st)); geo.rotateX(-Math.PI / 2);
  const u = geo.attributes.uv, p = geo.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i) / 1.9, p.getZ(i) / 1.9);
  const near = (d, a, b) => Math.min(1, Math.max(0, (d - a) / (b - a)));
  K.paint(geo, (x, y, z, o) => { let s = .30 + .70 * near(Math.abs(x) - PW / 2, 0, .75); s *= .48 + .52 * near(W / 2 - Math.abs(x), .05, 1.15); if (z < z0) s = .30 + .7 * near(W / 2 - Math.abs(x), .05, 1.1);
    for (const [px, pz] of poles) s *= .55 + .45 * near(Math.hypot(x - px, z - pz), .05, .42);
    s *= .9 + .1 * Math.sin(x * 3.1 + z * 1.7) * Math.sin(z * 2.3); let w = 0; for (const [lx, lz] of lamps) { const d = Math.hypot(x - lx, z - lz); s *= .6 + .4 * near(d, .08, .26); w += .55 * Math.exp(-d * d * 3.6); }
    o[0] = s + w; o[1] = s + w * .62; o[2] = s + w * .26; });
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: K.tex('ground.jpg'), vertexColors: true, roughness: .62, envMap: K.env, envMapIntensity: .45 })); m.position.y = .007; m.name = 'earth'; m.raycast = () => {}; g.add(m); return m;
}
