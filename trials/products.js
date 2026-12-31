/* =========================================================
   PACKAGING MODELS: Naveen's six packages, built from his own dielines, labels and photos
   (textures cut by the scripts in scratchpad/pack; sizes from the real dielines).
   buildProduct(id, renderer) -> THREE.Group, centred on x/z, standing on y = 0
   ========================================================= */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const L = new THREE.TextureLoader();
let ANISO = 8;
let KTXLOAD = null;   // set by world.js: (path) => Promise<compressed texture | null> when the picture has a KTX2 copy (sharper on phones, a fraction of the memory)
export const useKTX = fn => { KTXLOAD = fn; };
const HELD = {}, held = (k, f) => HELD[k] ||= f();   // (2026-12-26) a package that stands in two rooms (Hall 01 and the lounge) shares one set of pictures
const tex = (p, opts = {}) => held(p + JSON.stringify(opts), () => (KTXLOAD ? KTXLOAD(p) : Promise.resolve(null)).then(k => k ? (k.colorSpace = THREE.SRGBColorSpace, k.anisotropy = ANISO, Object.assign(k, opts)) : texPic(p, opts)));
const texPic = (p, opts = {}) => new Promise(res => L.load(p, async t => {
  try { await t.image.decode(); } catch (e) {}   // decoded off the main thread now: otherwise the first upload decodes it on the spot (a 3 s freeze, measured)
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANISO; Object.assign(t, opts); res(t);
}));
const json = p => fetch(p).then(r => r.json());
const card = (map, extra = {}) => new THREE.MeshStandardMaterial({ map, roughness: .62, metalness: 0, ...extra });
const plain = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: .7, ...extra });
// (2026-12-25) shared helpers: a data picture (foil maps), a lathe outline with rounded corners, a folded carton with a real lid line
const dataTex = p => held('data:' + p, async () => { const t = (KTXLOAD && await KTXLOAD(p)) || await texPic(p); t.colorSpace = THREE.NoColorSpace; t.anisotropy = ANISO; t.needsUpdate = true; return t; });
const foilMat = (map, foil) => { const m = new THREE.MeshStandardMaterial({ map, metalnessMap: foil, roughness: .6, metalness: 1 });   // printed board or steel with his gold as foil (only the foil is lifted: a dark printed gold goes brown as metal)
  m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, .66, .16) * (.35 + 1.5 * diffuseColor.r), metalnessFactor);\n  roughnessFactor = .6 - .3 * metalnessFactor;'); }; m.customProgramCacheKey = () => 'foil'; return m; };
const model = p => new Promise((res, rej) => new GLTFLoader().load(p, g => res(g.scene), undefined, rej));
const rounded = (P, n = 6) => {   // [[radius, height, corner radius], ...] from the bottom up
  const out = []; P.forEach(([x, y, r = 0], i) => { const p = new THREE.Vector2(x, y), a = P[i - 1], b = P[i + 1]; if (!r || !a || !b) return out.push(p);
    const A = new THREE.Vector2(a[0], a[1]).sub(p), B = new THREE.Vector2(b[0], b[1]).sub(p), k = Math.min(r, A.length() * .49, B.length() * .49), s0 = p.clone().addScaledVector(A.normalize(), k), s1 = p.clone().addScaledVector(B.normalize(), k);
    for (let j = 0; j <= n; j++) { const t = j / n, u = 1 - t; out.push(new THREE.Vector2(u * u * s0.x + 2 * u * t * p.x + t * t * s1.x, u * u * s0.y + 2 * u * t * p.y + t * t * s1.y)); } });
  return out; };
const carton = (W, H, D, mats, seam = '#000') => {   // softly folded edges, the lid's gap round the top, the fold line at the back
  const g = new THREE.Group(), b = new THREE.Mesh(new RoundedBoxGeometry(W, H, D, 4, .0012), mats); b.position.y = H / 2; g.add(b);
  const m = new THREE.MeshBasicMaterial({ color: seam, transparent: true, opacity: .45, depthWrite: false }), ln = (w, h, x, y, z, ry) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); q.position.set(x, y, z); q.rotation.y = ry; g.add(q); };
  const e = .00012, y = H - .0021; ln(W - .003, .00045, 0, y, D / 2 + e, 0); ln(D - .003, .00045, W / 2 + e, y, 0, Math.PI / 2); ln(D - .003, .00045, -W / 2 - e, y, 0, -Math.PI / 2);
  return g; };
const shadowy = o => { o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; };
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANISO; t.userData.once = true; return t;
}

// ---------------- Altura: tuck box with a window on the back, three mountain tea bags inside ----------------
async function altura(base) {
  // v3: the rebuilt faces (Packaging/Altura/master), true size 130 x 95 x 35 mm; die-cut window on the back onto one mountain tag
  // (2026-12-25) with a glass cup of the tea in front, a mountain sitting on its rim: his "summit in a cup"
  const W = .13, H = .095, D = .035;
  const [right, left, top, bottom, front, back, t] = await Promise.all([...['right', 'left', 'top', 'bottom', 'front', 'back_cut'].map(n => tex(`${base}altura/v3_${n}.png`)), tex(`${base}altura/v3_tag_green.png`)]);
  const g = new THREE.Group(), pack = carton(W, H, D, [card(right), card(left), card(top), card(bottom), card(front), card(back, { alphaTest: .5, side: THREE.DoubleSide })], '#10231e'); g.add(pack);
  const tray = new THREE.Mesh(new THREE.BoxGeometry(W - .003, H - .003, D - .003), plain('#cbeee1', { roughness: .9, side: THREE.BackSide })); tray.position.y = H / 2; pack.add(tray);
  const WX0 = 14.5 / 130, WY0 = 19.5 / 95, WX1 = 115.5 / 130, WY1 = 77 / 95, cx = -(-W / 2 + W * (WX0 + WX1) / 2), cy = H - H * (WY0 + WY1) / 2, ww = W * (WX1 - WX0), wh = H * (WY1 - WY0);          // window in face fractions
  const clear = new THREE.MeshStandardMaterial({ color: '#000000', roughness: .05, metalness: 0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });   // clear film and glass only add their reflections
  const film = new THREE.Mesh(new THREE.PlaneGeometry(ww, wh), clear); film.position.set(cx, cy, -D / 2 + .0008); film.rotation.y = Math.PI; pack.add(film);
  const cutM = plain('#e9e2d6', { roughness: .9 });   // the window's cut edge: the board has a thickness
  for (const [w, h, x, y] of [[ww, .0007, cx, cy + wh / 2], [ww, .0007, cx, cy - wh / 2], [.0007, wh, cx + ww / 2, cy], [.0007, wh, cx - ww / 2, cy]]) { const e = new THREE.Mesh(new THREE.BoxGeometry(w, h, .0009), cutM); e.position.set(x, y, -D / 2 + .0006); pack.add(e); }
  const a = t.image.height / t.image.width, tagM = new THREE.MeshStandardMaterial({ map: t, alphaTest: .4, side: THREE.DoubleSide, roughness: .8 });
  const mountain = s => { const m = new THREE.Group(); for (const z of [-.0004, 0, .0004]) { const q = new THREE.Mesh(new THREE.PlaneGeometry(s, s * a), tagM); q.position.set(0, s * a / 2, z); m.add(q); } return m; };   // (card, not paper: three thin layers)
  [0, 1].forEach(k => { const m = mountain(W * .78); m.position.set(0, H - H * WY1 + .004, -D / 2 + .008 + k * .009); m.rotation.y = Math.PI; pack.add(m); });
  // the cup: thin blown glass on a saucer, tea inside, the bag on its two strings
  const cup = new THREE.Group(), add = (geo, m, y = 0, o = 0) => { const q = new THREE.Mesh(geo, m); q.position.y = y; q.renderOrder = o; cup.add(q); return q; }, lathe = (P, n = 72) => new THREE.LatheGeometry(rounded(P), n);
  const rim = new THREE.MeshStandardMaterial({ color: '#dfeee8', roughness: .08, metalness: 0, transparent: true, opacity: .42, depthWrite: false }), glass = clear.clone(); glass.side = THREE.DoubleSide;
  add(lathe([[.0001, .0022], [.026, .0022, .003], [.052, .0075, .004], [.0535, .0083, .0006], [.052, .0066, .003], [.026, .0008, .003], [.0001, .0008]]), glass, 0, 3); { const r = add(new THREE.TorusGeometry(.053, .0007, 8, 72), rim, .008, 4); r.rotation.x = Math.PI / 2; }
  const S = [[.0001, .0030], [.018, .0030, .004], [.030, .013, .012], [.0385, .034, .012], [.0415, .0565]]; add(lathe(S), glass, 0, 5);
  add(lathe([[.0001, .0050], [.0165, .0050, .004], [.0285, .0140, .012], [.0368, .034, .012], [.0385, .0455]]), new THREE.MeshStandardMaterial({ color: '#c9761c', emissive: '#a85408', emissiveIntensity: .34, roughness: .2, transparent: true, opacity: .74, depthWrite: false }), 0, 2);
  { const s = add(new THREE.CircleGeometry(.0385, 64), new THREE.MeshStandardMaterial({ color: '#d98a2a', emissive: '#b8620e', emissiveIntensity: .3, roughness: .08, transparent: true, opacity: .7, depthWrite: false }), .0455, 2); s.rotation.x = -Math.PI / 2; }
  for (const [R0, y, k] of [[.0415, .0565, .00075], [.0385, .0455, .0005], [.018, .0030, .0007]]) { const r = add(new THREE.TorusGeometry(R0, k, 8, 72), rim, y, 4); r.rotation.x = Math.PI / 2; }
  { const c = new THREE.CatmullRomCurve3([[.0405, .050, 0], [.052, .053, 0], [.0605, .043, 0], [.0565, .029, 0], [.045, .0225, 0], [.0345, .0215, 0]].map(p => new THREE.Vector3(...p))); const tube = new THREE.TubeGeometry(c, 36, .0023, 10); add(tube, glass, 0, 5); add(tube, rim, 0, 4); }
  { const leaf = plain('#3a2310', { roughness: .95 }), bag = plain('#e4cfa4', { roughness: .9, transparent: true, opacity: .5, depthWrite: false, side: THREE.DoubleSide }), str = plain('#f6efe2', { roughness: .9 });
    const G = new THREE.SphereGeometry(.0105, 20, 14), p = G.attributes.position; for (let i = 0; i < p.count; i++) { const n = 1 + .10 * Math.sin(p.getX(i) * 2100) * Math.cos(p.getZ(i) * 1900 + p.getY(i) * 1700); p.setXYZ(i, p.getX(i) * 1.05 * n, p.getY(i) * .55 * n, p.getZ(i) * .55 * n); } G.computeVertexNormals(); add(G, leaf, .0125, 0);
    const b = add(new THREE.BoxGeometry(.026, .026, .009, 1, 6, 1), bag, .0205, 1), q = b.geometry.attributes.position; for (let i = 0; i < q.count; i++) { const v = q.getY(i) / .026 + .5; q.setZ(i, q.getZ(i) * (1.2 - v * 1.05)); } b.geometry.computeVertexNormals();
    for (const x of [-.0105, .0105]) { const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(x, .0335, 0), new THREE.Vector3(x * 1.15, .046, .001), new THREE.Vector3(x * 1.3, .061, .0009)); add(new THREE.TubeGeometry(c, 10, .00035, 5), str, 0, 1); } }
  { const m = mountain(.082); m.position.set(0, .0535, 0); cup.add(m); }   // sits on the rim, right across the cup
  pack.position.set(-.028, 0, -.036); pack.rotation.y = Math.PI + .22; cup.position.set(.034, 0, .036); cup.rotation.y = .1;
  g.add(cup); g.userData.parts = [pack, cup]; g.userData.tagTex = t; return shadowy(g);
}
// the mountain tag alone, for the exploded / unboxing shots
async function alturaTag(base) {
  const g = new THREE.Group(); const t = await tex(`${base}altura/v3_tag_green.png`), a = t.image.height / t.image.width, s = .07;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s * a), new THREE.MeshStandardMaterial({ map: t, alphaTest: .4, side: THREE.DoubleSide, roughness: .8 }));
  m.position.y = s * a / 2; g.add(m); return shadowy(g);
}

// ---------------- Eleftheria: hexagonal cheese box ----------------
async function cheese(base, open = false) {
  // v5: NO outer box. The package is six wedge cartons (80 mm a side, 50 mm tall) that make the hexagon together.
  // Their tops spell C-H-E-E-S-E; their outer faces carry the walls (CHEESE front, the other five plain yellow with only the logo; info + barcode on the bottom);
  // the cream sticker seals the centre and stays there when a slice is pulled away.
  const R = .08, HT = .05, C = `${base}cheese/v3_`;
  const [topT, baseT, front, sideT, sticker] = await Promise.all(['lid_nobadge', 'base_info', 'wall_cheese', 'wall_side', 'sticker'].map(n => tex(C + n + '.png')));
  const g = new THREE.Group();
  const UV = (x, z) => [(x + R) / (2 * R), 1 - (z + R * .866) / (R * 1.732)];
  const outerFace = { 3: front };
  const tri = (P, y, map, flip) => {
    const geo = new THREE.BufferGeometry(), pos = [], uv = []; const pts = flip ? [P[0], P[2], P[1]] : P;
    for (const [x, z] of pts) { pos.push(x, y, z); uv.push(...UV(x, z)); }
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.computeVertexNormals();
    return new THREE.Mesh(geo, card(map, { side: THREE.DoubleSide, roughness: .88 }));   // (matte board: the tops were catching the case light as a white glare)
  };
  let paste = null; if (open) try { paste = await model(base + '../assets/models/pk_cheese.glb'); const pm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5 }); paste.traverse(o => { if (o.isMesh) o.material = pm; }); } catch (e) {}
  // a soft contact shadow, so every carton sits ON the plinth (the packages cast no real shadows in the cases)
  const blobT = canvasTex(256, 256, (x, w, h) => { const g = x.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); g.addColorStop(0, 'rgba(40,26,10,.30)'); g.addColorStop(.55, 'rgba(40,26,10,.16)'); g.addColorStop(1, 'rgba(40,26,10,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
  const blobM = new THREE.MeshBasicMaterial({ map: blobT, transparent: true, depthWrite: false, toneMapped: false });
  const blob = (parent, x, z, r) => { const b = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), blobM); b.rotation.x = -Math.PI / 2; b.position.set(x, .0004, z); b.renderOrder = -1; parent.add(b); return b; };
  // fold creases: a darker hairline where each carton's top meets its walls, so the separate pieces read
  const creaseM = new THREE.MeshBasicMaterial({ color: '#7a6330', transparent: true, opacity: .55, depthWrite: false });
  const board = plain('#ecd894', { roughness: .88 });
  const wedge = (i, opened = false) => {
    const a0 = (-120 + 60 * i) * Math.PI / 180, a1 = (-60 + 60 * i) * Math.PI / 180, r = R * .99, h = HT;
    const P = [[0, 0], [Math.cos(a1) * r, Math.sin(a1) * r], [Math.cos(a0) * r, Math.sin(a0) * r]];
    const cx = (P[0][0] + P[1][0] + P[2][0]) / 3, cz = (P[0][1] + P[1][1] + P[2][1]) / 3;
    const piece = new THREE.Group(), inn = new THREE.Group(); piece.add(inn); inn.position.set(-cx, 0, -cz); piece.position.set(cx, 0, cz);
    // the carton itself: a solid board prism with softened edges (so every edge has real thickness)
    const shp = new THREE.Shape(P.map(([x, z]) => new THREE.Vector2(x, -z)));
    const body = new THREE.Mesh(new THREE.ExtrudeGeometry(shp, { depth: h - .0016, bevelEnabled: true, bevelThickness: .0008, bevelSize: .0006, bevelSegments: 2 }), board);
    body.rotation.x = -Math.PI / 2; body.position.y = .0008; if (!opened) inn.add(body);
    inn.add(tri(P, h + .0002, topT), tri(P, .0001, baseT, true));
    const faces = [[P[2], P[1], outerFace[i] || sideT], [P[0], P[2], sideT], [P[1], P[0], sideT]];   // (2026-12-28, his call: the left and right walls are plain yellow with only the logo)
    faces.forEach(([p, q, t], k) => {
      const L = Math.hypot(q[0] - p[0], q[1] - p[1]), sd = new THREE.Mesh(new THREE.PlaneGeometry(L, h), t.isMaterial ? t : card(t, { side: THREE.DoubleSide, roughness: .85 }));
      const nx = -(q[1] - p[1]) / L, nz = (q[0] - p[0]) / L, o = .0007;                     // a hair outside the board
      if (opened && k === 1) {                                                                // the pull-tab face, swung open on its outer edge
        const hinge = new THREE.Group(); hinge.position.set(p[0] === P[0][0] && p[1] === P[0][1] ? q[0] : p[0], 0, p[1] === P[0][1] && p[0] === P[0][0] ? q[1] : p[1]);
        sd.position.set((p[0] + q[0]) / 2 - hinge.position.x, h / 2, (p[1] + q[1]) / 2 - hinge.position.z); sd.rotation.y = -Math.atan2(q[1] - p[1], q[0] - p[0]) + Math.PI;
        hinge.add(sd); hinge.rotation.y = -1.25; inn.add(hinge); return;
      }
      sd.position.set((p[0] + q[0]) / 2 - nx * o, h / 2, (p[1] + q[1]) / 2 - nz * o); sd.rotation.y = -Math.atan2(q[1] - p[1], q[0] - p[0]) + Math.PI; inn.add(sd);
    });
    if (opened) {                                                                             // the 83 g wedge of cheese inside, now visible
      if (paste) { const ch = paste.clone(); ch.position.y = .0016; inn.add(ch); }   // (2026-12-25) modelled in Blender: real holes, a waxed rind, its crumbs (tools/pack/make_cheese.py)
      // the carton's other walls, thin board, so the cut-away reads as a box
      const bw = new THREE.Mesh(new THREE.ExtrudeGeometry(shp, { depth: .0012, bevelEnabled: false }), board); bw.rotation.x = -Math.PI / 2; inn.add(bw);
    }
    for (let k = 0; k < 3; k++) { const p = P[k], q = P[(k + 1) % 3], L = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const cr = new THREE.Mesh(new THREE.PlaneGeometry(L * .98, .0009), creaseM); cr.rotation.set(-Math.PI / 2, 0, Math.atan2(-(q[1] - p[1]), q[0] - p[0]));
      cr.position.set((p[0] + q[0]) / 2, h + .0004, (p[1] + q[1]) / 2); inn.add(cr); }
    blob(inn, cx, cz, r * .62);
    piece.userData.dir = [Math.cos((a0 + a1) / 2), Math.sin((a0 + a1) / 2)]; return piece;
  };
  const pieces = [0, 1, 2, 3, 4, 5].map(i => wedge(i, open && i === 3)); pieces.forEach(p => g.add(p));
  const sa = sticker.image.height / sticker.image.width, sw = R * .42 * 1.732;
  const st = new THREE.Mesh(new THREE.PlaneGeometry(sw, sw * sa), card(sticker, { alphaTest: .5, side: THREE.DoubleSide, roughness: .8 }));
  st.rotation.set(-Math.PI / 2, 0, 0); st.position.y = HT + .0005; g.add(st);
  if (open) {                                                       // one slice pulled out and away, its neighbour eased open; the sticker stays put
    const out = pieces[3], [dx, dz] = out.userData.dir; out.position.x += dx * R * 1.05 + .02; out.position.z += dz * R * 1.05; out.rotation.y = -2.0;
  }
  return shadowy(g);
}

// ---------------- Misty Matches: sleeve + tray pulled out, matches inside ----------------
async function matches(base) {
  // v3: 53 x 36 x 15 mm, rebuilt faces (Packaging/Misty Matches/master)
  const [label, labelBack, striker, trayEnd, trayFloor] = await Promise.all(['front', 'back', 'striker', 'tray_end', 'tray_floor'].map(n => tex(`${base}match/v3_${n}.png`)));
  const W = .053, D = .036, H = .015, t = .0006;
  const black = plain('#141414', { roughness: .8 }), hidden = new THREE.MeshBasicMaterial({ visible: false });
  const g = new THREE.Group();
  // sleeve: four 0.6 mm boards; the label and back on the big faces, strikers on the long sides, open ends show the board edge
  const edge = plain('#222', { roughness: .9 }), inner = plain('#1b1b1b', { roughness: .9 });
  const slab = (w, h, d, mats, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats); m.position.set(x, y, z); g.add(m); };
  slab(W, t, D, [edge, edge, card(label, { roughness: .45 }), inner, edge, edge], 0, H - t / 2, 0);
  { const bm = card(labelBack, { roughness: .45 }); bm.userData.matchBack = true; slab(W, t, D, [edge, edge, inner, bm, edge, edge], 0, t / 2, 0); }
  slab(W, H - 2 * t, t, [edge, edge, edge, edge, card(striker, { roughness: .95 }), inner], 0, H / 2, D / 2 - t / 2);
  slab(W, H - 2 * t, t, [edge, edge, edge, edge, inner, card(striker, { roughness: .95 })], 0, H / 2, -D / 2 + t / 2);
  // the tray: an open-top box in pink card, slid out 40%
  const tw = W - .001, th = H - 2 * t - .0004, td = D - 2 * t - .0004, out = W * .40;
  const tray = new THREE.Group(); tray.position.set(out, t + .0002, 0); tray.userData.slide = [out, W * .80]; g.add(tray);
  const pink = plain('#e22c76', { roughness: .7 });
  const wall = (w, h, x, y, z, ry) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, .0005), pink); m.position.set(x, y, z); m.rotation.y = ry; tray.add(m); };
  const floor = new THREE.Mesh(new THREE.BoxGeometry(tw, .0005, td), [pink, pink, card(trayFloor), pink, pink, pink]); floor.position.y = .00025; tray.add(floor);
  wall(tw, th, 0, th / 2, td / 2, 0); wall(tw, th, 0, th / 2, -td / 2, 0); wall(td, th, -tw / 2, th / 2, 0, Math.PI / 2);
  const endW = new THREE.Mesh(new THREE.BoxGeometry(td, th, .0005), [pink, pink, pink, pink, card(trayEnd), pink]); endW.position.set(tw / 2, th / 2, 0); endW.rotation.y = Math.PI / 2; tray.add(endW);
  // 25 sticks with pink heads, heads toward the open end
  // (2026-12-25) real matches: square-cut aspen with its grain and slightly uneven faces, dipped heads that swell and thin out down the stick
  const wood = canvasTex(256, 32, (x, w, h) => { x.fillStyle = '#ecd3a4'; x.fillRect(0, 0, w, h); for (let k = 0; k < 90; k++) { x.strokeStyle = `rgba(${140 + Math.random() * 60},${95 + Math.random() * 40},45,${.05 + Math.random() * .22})`; x.lineWidth = .5 + Math.random() * 1.4; const y = Math.random() * h; x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(w * .3, y + Math.random() * 4 - 2, w * .6, y + Math.random() * 4 - 2, w, y); x.stroke(); } });
  const sg = new THREE.BoxGeometry(tw * .80, .0021, .0021, 8, 1, 1); { const p = sg.attributes.position; for (let i = 0; i < p.count; i++) { const n = Math.sin(p.getX(i) * 900) * .00005; p.setY(i, p.getY(i) + n); p.setZ(i, p.getZ(i) - n); } sg.computeVertexNormals(); }
  const hg = new THREE.LatheGeometry(rounded([[.00001, -.0031], [.0012, -.0030, .0004], [.0018, -.0012, .001], [.00195, .0008, .0012], [.0013, .0026, .001], [.00001, .0029]], 4), 14); hg.rotateZ(-Math.PI / 2);
  const N = 30, stick = new THREE.InstancedMesh(sg, new THREE.MeshStandardMaterial({ map: wood, roughness: .85 }), N);
  const head = new THREE.InstancedMesh(hg, plain('#e02a72', { roughness: .62 }), N);
  let sx = 0; const q0 = new THREE.Quaternion(), M = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1), sh = new THREE.Vector3(1, 1, 1);
  for (let i = 0; i < N; i++) {
    const row = i % 12, layer = Math.floor(i / 12), z = -td / 2 + .0030 + row * (td - .0060) / 11 + (layer % 2) * .0006,   /* (2026-12-10: the outer rows' heads poked through the tray's walls as bumps) */ y = .0029 + layer * .0021,   /* (2026-12-10, his catch: the bottom layer's heads poked out under the drawer as four bumps) */ j = (Math.random() - .5) * .0006;
    q.setFromEuler(new THREE.Euler(0, (Math.random() - .5) * .03 + (i % 2 ? 0 : Math.PI), 0));
    M.compose(new THREE.Vector3(-tw * .035 + (sx = (Math.random() - .5) * .0016), y, z + j), q, s); stick.setMatrixAt(i, M);
    M.compose(new THREE.Vector3(tw * .365 + sx, y, z + j), q0, sh); head.setMatrixAt(i, M);
  }
  tray.add(stick, head);
  return shadowy(g);
}

// ---------------- Playable: kraft hanger box (hook + handle slot), white logo front, red logo back ----------------
async function playable(base, shirt = true) {
  // v3: hanger box 300 x 240 x 50 mm (388 mm with hook), outline from his dieline; gussets, base and swing tag from master faces
  const d = await json(base + 'playable/v3_dims.json'), P = `${base}playable/v3_`;
  const [front, back, sSize, sCare, baseT, tagF, tagB] = await Promise.all(['front', 'back', 'side_size', 'side_care', 'base', 'tag_front', 'tag_back'].map(n => tex(P + n + '.png')));
  const W = d.w / 1000, H = d.h / 1000, B = d.body / 1000, T = d.depth / 1000;
  const toShape = pts0 => { const pts = pts0.filter((p, i, a) => !i || Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) > 1e-4);   // (2026-12-10) the dieline repeats points: the triangulation then filled the hook's gap
    const s = new THREE.Shape(); pts.forEach(([x, y], i) => { const X = (x - .5) * W, Y = (1 - y) * H; i ? s.lineTo(X, Y) : s.moveTo(X, Y); }); return s; };
  const y0 = 1 - B / H;                                     // body top, in the art's 0..1 (down) space
  const kraft = plain('#ab7c5a', { roughness: .9 }), none = new THREE.MeshBasicMaterial({ visible: false });
  const g = new THREE.Group();
  const caps = (shape, zf, zb) => {
    const geo = new THREE.ShapeGeometry(shape), uv = geo.attributes.uv, p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / W + .5, p.getY(i) / H);
    const f = new THREE.Mesh(geo, card(front, { roughness: .85 })); f.position.z = zf + .0002;
    const bk = new THREE.Mesh(geo, card(back, { roughness: .85 })); bk.position.z = zb - .0002; bk.rotation.y = Math.PI; g.add(f, bk);
  };
  // the body: 50 mm deep
  const body = toShape([[0, y0], [0, 1], [1, 1], [1, y0]]);
  const bm = new THREE.Mesh(new THREE.ExtrudeGeometry(body, { depth: T, bevelEnabled: false }), [none, kraft]); bm.position.z = -T / 2; g.add(bm); caps(body, T / 2, -T / 2);
  // shoulders + hook: the two boards glued together, 4 mm thick
  const top = toShape(d.outline.map(([x, y]) => [x, Math.min(y, y0 + .002)])); top.holes.push(new THREE.Path(toShape(d.slot).getPoints()));
  const tt = .004, tm = new THREE.Mesh(new THREE.ExtrudeGeometry(top, { depth: tt, bevelEnabled: false, curveSegments: 4 }), [none, kraft]); tm.position.z = -tt / 2; g.add(tm); caps(top, tt / 2, -tt / 2);
  // the body's top: kraft lids sloping in under the shoulders
  const lidM = new THREE.Mesh(new THREE.PlaneGeometry(W, T), kraft); lidM.rotation.x = -Math.PI / 2; lidM.position.y = B + .0001; g.add(lidM);
  const gus = (t, x, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(T, B), card(t, { roughness: .85 })); m.position.set(x, B / 2, 0); m.rotation.y = ry; g.add(m); };
  gus(sCare, W / 2 + .0003, Math.PI / 2); gus(sSize, -W / 2 - .0003, -Math.PI / 2);
  const bs = new THREE.Mesh(new THREE.PlaneGeometry(W, T), card(baseT, { roughness: .85 })); bs.rotation.x = Math.PI / 2; bs.position.y = -.0002; g.add(bs);
  // the red swing tag: a stiff card with a metal eyelet, on a twisted cotton string looped through the handle
  const tw = .05, th = .09, tag = new THREE.Group(), tagRed = plain('#9c1717', { roughness: .8 });
  for (const [t, z, ry] of [[tagF, .0006, 0], [tagB, -.0006, Math.PI]]) { const q = new THREE.Mesh(new THREE.PlaneGeometry(tw, th), card(t, { alphaTest: .5, roughness: .7 })); q.position.z = z; q.rotation.y = ry; tag.add(q); }
  for (const z of [-.0003, 0, .0003]) { const q = new THREE.Mesh(new THREE.PlaneGeometry(tw, th), card(tagF, { alphaTest: .5, color: '#7d1410', side: THREE.DoubleSide })); q.position.z = z; tag.add(q); }   // the card's thickness
  const eye = new THREE.Mesh(new THREE.TorusGeometry(.0026, .0007, 8, 20), new THREE.MeshStandardMaterial({ color: '#d8b566', metalness: 1, roughness: .3 })); eye.position.set(0, th / 2 - .0075, .0008); tag.add(eye);
  const tx = W * .16, ty = H - .2, tz = T / 2 + .0035; tag.position.set(tx, ty, tz); tag.rotation.set(-.02, 0, .1); g.add(tag);
  { const e = new THREE.Vector3(tx - Math.sin(.1) * (th / 2 - .0075), ty + Math.cos(.1) * (th / 2 - .0075), tz + .001), sy = (1 - d.slot[0][1]) * H + .004, cot = plain('#efe6d4', { roughness: .95 });
    for (const o of [-1, 1]) { const c = new THREE.CatmullRomCurve3([e, new THREE.Vector3(e.x - .004 + o * .0022, (e.y + sy) / 2 + .004, T / 2 + .004), new THREE.Vector3(e.x - .012 + o * .003, sy - .012, T * .3), new THREE.Vector3(e.x - .014 + o * .002, sy + .012, tt / 2 + .0012), new THREE.Vector3(e.x - .014, sy + .006, -.001)]); g.add(new THREE.Mesh(new THREE.TubeGeometry(c, 28, .0007, 6), cot)); }
    const kn = new THREE.Mesh(new THREE.SphereGeometry(.0017, 10, 8), cot); kn.position.copy(e).add(new THREE.Vector3(-.0008, .006, .0006)); g.add(kn);
    const sw = new THREE.Group(), pv = new THREE.Vector3(e.x - .014, sy + .006, 0); sw.name = 'swing_tag'; sw.position.copy(pv); g.children.filter(c => c === tag || c === kn || c.material === cot).forEach(c => { c.position.sub(pv); sw.add(c); }); g.add(sw); }   // (tag, string and knot turn together about the handle)
  // the shirt it carries, folded in front of it, his logo printed on the chest
  if (shirt) try { const all = await model(base + '../assets/models/pk_tee.glb'); let f = null; all.traverse(o => { if (o.isMesh && (o.name.startsWith('fold') || o.parent?.name === 'fold')) f = o; });
    if (f) { const logo = await tex(base + 'playable/v2_logo_white.png'), box = new THREE.Group(), tee = new THREE.Group(); box.add(...g.children.slice()); f.removeFromParent(); f.position.set(0, 0, 0); f.material = new THREE.MeshStandardMaterial({ vertexColors: true, color: '#b5281f', roughness: 1 }); tee.add(f);
      const lw = .105, la = logo.image.height / logo.image.width, lp = new THREE.Mesh(new THREE.PlaneGeometry(lw, lw * la), card(logo, { alphaTest: .35, roughness: .9 })); lp.rotation.x = -Math.PI / 2; lp.position.set(0, .0455, .062); tee.add(lp);
      tee.scale.setScalar(.92); tee.position.set(.03, 0, .165); tee.rotation.y = -.16; box.position.z = -.075; g.add(box, tee); g.userData.parts = [box, tee]; } } catch (e) {}
  return shadowy(g);
}

// ---------------- Donut Protocol: open display tray (donuts printed on the floor, Donuts header at the back) ----------------
async function donut(base, open = false, laid = false) {
  // v3: 280 x 170 x 80 mm tray box + standing DonutS header; lid = doors under the pink seal, welcome card on top
  const P = `${base}donut/v3_`;
  const [header, seal, card_, inside, lidIn, front, back, left, right, bottomT] = await Promise.all(['header', 'lid_seal', 'welcome_card', 'inside', 'lid_inside', 'front', 'back', 'left', 'right', 'bottom'].map(n => tex(P + n + '.png')));
  const W = .28, D = .17, H = .08, brown = plain('#74563c', { roughness: .8 });
  const g = new THREE.Group();
  const T = .0015, edgeM = plain('#d9cbb8', { roughness: .9 });             // 1.5 mm board: every wall and the lid have a real edge
  const panel = (w, h, map, x, y, z, ry, inner = brown) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, T), [edgeM, edgeM, edgeM, edgeM, card(map), inner]); o.position.set(x, y, z); o.rotation.y = ry; g.add(o);
  };
  panel(W, H, front, 0, H / 2, D / 2, 0); panel(W, H, back, 0, H / 2, -D / 2, Math.PI);
  panel(D, H, left, -W / 2, H / 2, 0, -Math.PI / 2); panel(D, H, right, W / 2, H / 2, 0, Math.PI / 2);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(W, D), card(inside)); fl.rotation.x = -Math.PI / 2; fl.position.y = .0008; g.add(fl);
  const un = new THREE.Mesh(new THREE.PlaneGeometry(W, D), card(bottomT)); un.rotation.x = Math.PI / 2; g.add(un);
  // the header stands up behind the back wall
  const ha = header.image.height / header.image.width, hd = new THREE.Mesh(new THREE.PlaneGeometry(W, W * ha), card(header, { alphaTest: .5, side: THREE.DoubleSide }));
  hd.position.set(0, W * ha / 2, -D / 2 - .003); g.add(hd);
  // the lid: sealed doors on top, 'protocol complete' inside
  const lid = new THREE.Group();
  const lt = new THREE.Mesh(new THREE.BoxGeometry(W + .003, T, D + .003), [edgeM, edgeM, card(seal), card(lidIn), edgeM, edgeM]); lt.position.y = T / 2; lid.add(lt);
  const ca = card_.image.height / card_.image.width, cw = W * .36;
  const wc = new THREE.Mesh(new THREE.PlaneGeometry(cw, cw * ca), card(card_, { alphaTest: .5, side: THREE.DoubleSide })); wc.rotation.set(-Math.PI / 2, 0, .12);
  if (open && laid) {                                                     // real life: the lid set down on the table beside the box
    lid.position.set(W * 1.02, 0, .03); lid.rotation.y = -.12; g.add(lid);
    wc.position.set(W * .62, .001, D * .78); wc.rotation.set(-Math.PI / 2, 0, .3); g.add(wc);
  } else if (open) {
    lid.position.set(0, H + .2, -.06); lid.rotation.x = .38; g.add(lid);
    wc.position.set(W * .62, .001, D * .55); wc.rotation.set(-Math.PI / 2, 0, -.3); g.add(wc);
  } else {
    lid.position.y = H; g.add(lid);
  }
  return shadowy(g);
}

// ---------------- Kazaar: matte black bottle (label unrolled from his photos) + its box ----------------
async function kazaar(base) {
  const d = await json(base + 'kazaar/dims.json');
  const [label, bf, bs] = await Promise.all(['label', 'box_front', 'box_side'].map(n => tex(`${base}kazaar/${n}.png`)));
  const r = .036, black = `rgb(${d.black.join(',')})`;
  const mBlack = new THREE.MeshPhysicalMaterial({ color: black, roughness: .45, metalness: .3, clearcoat: .35, clearcoatRoughness: .4 });
  const prof = d.profile.map(([y, rr]) => [y * r, rr * r]);
  const total = prof[prof.length - 1][0];
  const g = new THREE.Group();
  // the shape: a lathe from the measured profile (y down from the cap -> up from the base)
  const pts = prof.map(([y, rr]) => new THREE.Vector2(Math.max(rr, .0001), total - y)).reverse();
  const bottle = new THREE.Mesh(new THREE.LatheGeometry(pts, 96), mBlack); g.add(bottle);
  // the printed band: a cylinder just over the body, carrying the unrolled label (front of the photo faces +z)
  const [ly0, ly1] = d.label.map(v => v * r);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.003, r * 1.003, ly1 - ly0, 128, 1, true),
    new THREE.MeshPhysicalMaterial({ map: label, roughness: .5, metalness: .1, clearcoat: .3, clearcoatRoughness: .45 }));
  band.position.y = total - (ly0 + ly1) / 2; band.rotation.y = Math.PI; g.add(band);
  // the box: square section, front + sides straightened from his mockup
  const bw = .1, bh = bw * bf.image.height / bf.image.width * .5;
  const boxH = total * .78, boxW = boxH * bf.image.width / bf.image.height;
  const plainB = plain('#121212', { roughness: .6 });
  const box = new THREE.Mesh(new RoundedBoxGeometry(boxW, boxH, boxW, 3, .0015),
    [card(bs, { roughness: .55 }), card(bs, { roughness: .55 }), plainB, plainB, card(bf, { roughness: .5 }), card(bs, { roughness: .55 })]);
  box.position.set(-r - boxW / 2 - .035, boxH / 2, -.03); box.rotation.y = .22; g.add(box);
  bottle.position.x = band.position.x = .02;
  return shadowy(g);
}

// ---------------- Kazaar v2, real size: 750 ml bottle (75 mm x 306 mm) wearing his vector label; gift box 95 x 95 x 310 mm ----------------
async function kazaarBottle(base) {
  // (2026-12-25) a METAL bottle (his correction: never glass): black coated steel with rolled edges, a turned cap, a gold collar, his gold printed as foil
  const v = await json(base + 'kazaar/v2.json'), [label, foil] = await Promise.all([tex(base + 'kazaar/v2_label_wrap.jpg'), dataTex(base + 'kazaar/foil_label_wrap.jpg')]);
  const R = v.r / 1000, Ht = v.h / 1000, g = new THREE.Group(), add = (geo, m, y = 0) => { const o = new THREE.Mesh(geo, m); o.position.y = y; g.add(o); return o; };
  const steel = new THREE.MeshStandardMaterial({ color: '#4b463e', roughness: .3, metalness: 1 }), gold = new THREE.MeshStandardMaterial({ color: '#d9a92e', roughness: .24, metalness: 1 });
  add(new THREE.LatheGeometry(rounded([[.0001, .0016], [R - .008, .0016], [R - .005, 0, .001], [R, .001, .004], [R, .186, .02], [R * .955, .223, .02], [R * .895, .2465, .0045], [.0222, .2492, .0025], [.0205, .2525, .001], [.0205, .262]]), 96), steel);
  add(new THREE.CylinderGeometry(.0213, .0213, .0036, 96, 1), gold, .2648);
  add(new THREE.LatheGeometry(rounded([[.0204, .2668], [.0212, .2668, .0004], [.0212, Ht, .0022], [.0165, Ht, .0006], [.0158, Ht - .0007, .0005], [.0001, Ht - .0007]]), 96), new THREE.MeshStandardMaterial({ color: '#45403a', roughness: .36, metalness: 1 }));
  for (const t of [label, foil]) { t.wrapS = THREE.RepeatWrapping; t.offset.x = v.front_u; }   // u=0 faces +z: shift so the front panel's centre sits there
  const LH = v.label_h / 1000, band = add(new THREE.CylinderGeometry(R + .00012, R + .00012, LH, 160, 1, true), foilMat(label, foil), .030 + LH / 2);
  band.userData.sharp = 1; return g;
}
async function kazaar2(base) {
  const N = ['right', 'left', 'top', 'bottom', 'front', 'back'], g = new THREE.Group(); const [bottle, f, m] = await Promise.all([kazaarBottle(base), Promise.all(N.map(n => tex(`${base}kazaar/v2_box_${n}.jpg`))), Promise.all(N.map(n => n === 'bottom' ? null : dataTex(`${base}kazaar/foil_box_${n}.jpg`)))]);
  const box = carton(.095, .31, .095, f.map((t, i) => m[i] ? foilMat(t, m[i]) : card(t)));
  box.position.set(-.060, 0, -.035); box.rotation.y = .32;
  bottle.position.set(.056, 0, .03); bottle.rotation.y = -.25;
  g.add(box, bottle); g.userData.parts = [box, bottle]; return shadowy(g);
}
const kazaarHero = async base => shadowy(await kazaarBottle(base));
// open box: the tuck lid lifted and tilted, the bottle rising out (about 45% clear of the box)
async function kazaarOpen(base) {
  const g = new THREE.Group(); const bottle = await kazaarBottle(base);
  const f = await Promise.all(['right', 'left', 'top', 'bottom', 'front', 'back'].map(n => tex(`${base}kazaar/v2_box_${n}.jpg`)));
  const inside = plain('#0d0b08', { roughness: .85, side: THREE.BackSide });
  const W = .095, H = .31, t = .0012;
  const walls = new THREE.Mesh(new THREE.BoxGeometry(W, H, W), [card(f[0]), card(f[1]), new THREE.MeshBasicMaterial({ visible: false }), card(f[3]), card(f[4]), card(f[5])]);
  walls.position.y = H / 2;
  const inner = new THREE.Mesh(new THREE.BoxGeometry(W - 2 * t, H - t, W - 2 * t), [inside, inside, new THREE.MeshBasicMaterial({ visible: false }), inside, inside, inside]);
  inner.position.y = H / 2 + t / 2;
  const box = new THREE.Group(); box.add(walls, inner); box.rotation.y = .38; box.position.set(-.02, 0, 0);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(W, .003, W), [plain('#0d0b08'), plain('#0d0b08'), card(f[2]), plain('#0d0b08'), plain('#0d0b08'), plain('#0d0b08')]);
  lid.position.set(-.07, H + .085, -.03); lid.rotation.set(.55, .5, -.38);
  // exploded view: the bottle levitates fully clear of the open box, the lid floats above its cap, all slightly tilted
  bottle.position.set(-.02, H + .07, .0); bottle.rotation.set(0, .1, -.06);
  lid.position.set(-.03, H + .07 + .306 + .06, -.01); lid.rotation.set(.32, .5, .18);
  g.add(box, bottle, lid); return shadowy(g);
}

const BUILD = { altura, altura_tag: alturaTag, cheese, cheese_open: b => cheese(b, true), matches, playable, playable_box: b => playable(b, false), donut, donut_open: b => donut(b, true), donut_laid: b => donut(b, true, true), kazaar: kazaar2, kazaar_bottle: kazaarHero, kazaar_open: kazaarOpen };
export const PRODUCTS = {
  altura: { name: 'altura', sub: 'mountain dip tea' },
  altura_tag: { name: 'altura', sub: 'mountain dip tag' },
  cheese: { name: 'eleftheria', sub: 'cheese factory' },
  cheese_open: { name: 'eleftheria', sub: 'cheese factory' },
  matches: { name: 'misty matches', sub: '25 sticks' },
  playable: { name: 'playable', sub: 'clothing · hanger box' },
  donut: { name: 'donut protocol', sub: 'observe donut' },
  donut_open: { name: 'donut protocol', sub: 'observe donut' },
  donut_laid: { name: 'donut protocol', sub: 'observe donut' },
  kazaar: { name: 'kazaar', sub: 'monsoon gin · distilled in assam' },
  kazaar_bottle: { name: 'kazaar', sub: 'monsoon gin · distilled in assam' },
  kazaar_open: { name: 'kazaar', sub: 'monsoon gin · distilled in assam' },
};
export async function buildProduct(id, renderer, base = '') {
  ANISO = renderer.capabilities.getMaxAnisotropy();
  const g = await BUILD[id](base);
  const b = new THREE.Box3().setFromObject(g), c = b.getCenter(new THREE.Vector3());
  g.position.x -= c.x; g.position.z -= c.z; g.position.y -= b.min.y;
  const wrap = new THREE.Group(); wrap.add(g); return wrap;
}
