/* (2026-12-28) CenterPiece's round hall, made real: the ring and its stand, the eye platform, posts and ropes, rails, spotlights and the word in metal.
   Modelled in tools/centre (Blender), shaded corner by corner there; here they get their finishes. No lights, no shadow maps, nothing per frame.
   cp_ring.glb comes with the Rotunda (a plain ring and platform stand in until it is there), cp_set.glb with the benches step, before Enter. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { clearGlass } from './lounge-real.js';
const SANS = 'Inter, system-ui, sans-serif';   // (the walls' own letters)

const parts = async url => { const g = await new GLTFLoader().loadAsync(url), o = {}; g.scene.updateMatrixWorld(true); g.scene.traverse(m => { if (m.isMesh) o[m.name] = m; }); return o; };
const pic = (w, url, k = 1, srgb = true) => { const t = w.under ? w.under(w.loader.load(url), url) : w.loader.load(url); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(k, k); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

/* what the polished things mirror: one small picture of this very room (js: window.M... tools/centre/room.js takes it). The same size as the studio light, so it can be swapped in without new shaders */
export async function roomEnv(w) {
  if (w._cpEnv) return w._cpEnv; w.makeCaseEnvNow();
  try { const im = new Image(); im.src = 'assets/centre/room.jpg'; await im.decode(); const W = im.naturalWidth, H = im.naturalHeight, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, W, H).data, f = new Uint16Array(W * H * 4), h = THREE.DataUtils.toHalfFloat, T = Array.from({ length: 256 }, (_, i) => h(Math.pow(i / 255, 3) * 6)), one = h(1);
    for (let y = 0; y < H; y++) for (let i = 0; i < W; i++) { const a = ((H - 1 - y) * W + i) * 4, b = (y * W + i) * 4; f[a] = T[d[b]]; f[a + 1] = T[d[b + 1]]; f[a + 2] = T[d[b + 2]]; f[a + 3] = one; }
    const t = new THREE.DataTexture(f, W, H, THREE.RGBAFormat, THREE.HalfFloatType); t.mapping = THREE.EquirectangularReflectionMapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
    const pm = new THREE.PMREMGenerator(w.renderer); w._cpEnv = pm.fromEquirectangular(t).texture; pm.dispose(); t.dispose(); } catch (e) { w._cpEnv = w.caseEnv; }
  return w._cpEnv;
}
/* (the red light inside the ring colours what stands round it, but leaves no hot red spot on polish) */
const calm = m => { m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.directSpecular *= .06;'); }; m.customProgramCacheKey = () => 'cp-calm'; return m; };
const finishes = env => { const S = (color, roughness, metalness, envMapIntensity = 1, o = {}) => calm(new THREE.MeshStandardMaterial({ color, roughness, metalness, envMap: env, envMapIntensity, vertexColors: true, ...o }));
  return { S, iron: S('#34343a', .36, .95, 1.1), steel: S('#d8d3ca', .16, 1, 1.05), word: S('#57504a', .34, 1, 1.2), stone: S('#0b0a0a', .14, 0, .9), brass: S('#c99a4c', .22, 1, 1.15), ivory: S('#efe9dc', .38, 0, .95) }; };

/* the ring, its stand, the word and the platform; old = what stood in for them */
export async function centreRing(w, { platform, stand, face, old }) {
  const [P, env] = await Promise.all([parts('assets/models/cp_ring.glb'), roomEnv(w)]), M = w._cpF = finishes(env), put = (n, m, to) => { const o = P[n]; o.material = m; o.raycast = () => {}; to.add(o); return o; };
  const iris = new THREE.MeshBasicMaterial({ map: pic(w, 'assets/centre/iris.jpg'), vertexColors: true, color: new THREE.Color(1.0, .96, .96) });
  const eye = calm(clearGlass(new THREE.MeshStandardMaterial({ envMap: env, transparent: true, depthWrite: false }), '#050303', .06, .7, .17));
  const ring = [new THREE.Group(), new THREE.Group()]; face.add(...ring); put('dark', M.iron, ring[0]); put('pol', M.steel, ring[1]); w.heartWord = put('word', M.word, ring[0]);   // (two parts: they open and turn apart when you step through)
  put('base', M.iron, stand); put('basepol', M.steel, stand); put('stone', M.stone, platform); put('trim', M.brass, platform); put('tick', M.ivory, platform); put('iris', iris, platform); put('cornea', eye, platform).renderOrder = 5;
  await w.compileOnly([platform, stand]); for (const o of old) { o.parent?.remove(o); o.geometry.dispose(); }
  w.loomRings = ring; return ring;
}

/* (2026-12-28, his pick: caramel leather) hide and cloth: shade and seams come baked in two pictures; the grain itself is one small tile, giving shine, relief and a breath of colour.  */
const hide = (M, env, color, roughness, o) => { const m = M.S(color, roughness, 0, o.env, { vertexColors: false, ...o.pics, roughnessMap: o.tile }); o.tile.channel = 1; const u = { uGr: { value: new THREE.Vector4(o.tint, o.relief, o.mean, o.gloss) } };
  m.onBeforeCompile = sh => { sh.uniforms.uGr = u.uGr; sh.fragmentShader = 'uniform vec4 uGr;\n' + sh.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.directSpecular *= uGr.w; { float sh_ = smoothstep(.0, .42, dot(gAO, vec3(.3333))); reflectedLight.indirectSpecular *= sh_; }')
    .replace('#include <roughnessmap_fragment>', 'vec3 gAO = texture2D(map, vMapUv).rgb; float gh = texture2D(roughnessMap, vRoughnessMapUv).g - uGr.z, roughnessFactor = clamp(roughness - gh * .55, .2, 1.0); diffuseColor.rgb *= 1.0 + gh * uGr.x;')
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float dt = dot(sx, r1) * faceDirection; normal = normalize(abs(dt) * normal - uGr.y * sign(dt) * (dFdx(gh) * r1 + dFdy(gh) * r2)); }'); }; m.customProgramCacheKey = () => 'cp-hide'; return m; };
const upright = o => { const u = o.geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setY(i, 1 - u.getY(i)); return o; };   // (glTF counts pictures from the top, our loader from the bottom)

/* the rest of the hall: posts, ropes, sofas and their tables, rails, spotlights, and the shade they all leave on the floor */
export async function centreSet(w) {
  const [P, env, F] = await Promise.all([parts('assets/models/cp_set.glb'), roomEnv(w), parts('assets/models/cp_sofa.glb')]), M = w._cpF || finishes(env), g = new THREE.Group(); g.name = 'rot_set'; Object.assign(P, F); const M4 = new THREE.Matrix4(), T4 = new THREE.Matrix4(), PR = 3.95, half = Math.PI / 12;
  const many = (n, m, L) => { const s = P[n], o = new THREE.InstancedMesh(s.geometry, m, L.length); s.updateMatrixWorld(true); L.forEach((a, i) => o.setMatrixAt(i, T4.multiplyMatrices(a, s.matrixWorld))); o.raycast = () => {}; o.name = 'cp_' + n; g.add(o); return o; };
  const at = (a, x, y, z) => new THREE.Matrix4().makeRotationY(a).multiply(M4.makeTranslation(x, y, z)), ring = (n, f) => Array.from({ length: n }, (_, k) => f(k));
  many('post', M.brass, ring(12, k => at((k + .5) * half * 2, 0, 0, -PR)));
  const cord = pic(w, 'assets/centre/rope.jpg', 32, false), cordC = pic(w, 'assets/centre/rope.jpg', 32); many('rope', M.S('#b01a24', .62, 0, .9, { map: cordC, bumpMap: cord, bumpScale: 2.2 }), ring(12, k => at(k * half * 2, 0, 0, -PR * Math.cos(half))));
  const B = ring(3, k => at(k * 2 * Math.PI / 3 + Math.PI / 6, 0, 0, 0)   /* (the three gaps between the arches that the walk never crosses; each table stands on the side it does not pass) */);
  { const pics = { map: pic(w, 'assets/centre/sofa_c.jpg'), normalMap: pic(w, 'assets/centre/sofa_n.jpg', 1, false) }; for (const n of ['leather', 'cream', 'iris', 'red']) upright(P[n]);
    many('leather', hide(M, env, '#7b5527', .34, { pics, tile: pic(w, 'assets/materials/leather_grain.jpg', 32 / .11, false), tint: .22, relief: .00016, mean: .62, gloss: .4, env: 1.9 }), B);
    many('walnut', M.S('#8a6a55', .38, 0, .9, { map: pic(w, 'assets/library/walnut.jpg', 32) }), B); many('marble', M.S('#dfe6da', .22, 0, .9, { map: pic(w, 'assets/materials/marble_cream.jpg', 32) }), B);
    many('brass', M.brass, B); many('piping', M.S('#a3141c', .42, 0, .8), B); many('cordk', M.S('#141113', .5, 0, .8), B);
    // the pillows: linen, the eye of the platform, and his name as it runs round the walls
    const lit = (c, k) => new THREE.Color(c).multiplyScalar(k); many('cream', M.S(lit('#ccdcd2', 1.75), .92, 0, .8, { map: pic(w, 'assets/library/linen.jpg', 1.5) }), B); many('iris', M.S(lit('#e8e4e0', 1.25), .82, 0, .5, { map: pic(w, 'assets/centre/iris.jpg') }), B);
    const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 1024; c.height = 626; x.fillStyle = '#a5121b'; x.fillRect(0, 0, 1024, 626); x.translate(1024, 0); x.scale(-1, 1); x.font = `800 250px ${SANS}`; x.letterSpacing = '-11px'; x.textAlign = 'center'; x.fillStyle = '#0d0b0b'; x.fillText('navgod', 506, 372);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; many('red', M.S(lit('#e6dcd8', 1.7), .88, 0, .5, { map: t }), B); }
  { const bk = new THREE.Group(), a = Math.PI / 2 + 2.36 / 7.8, W = .176, H = .021, D = .248; bk.position.set(Math.sin(a) * 7.82, .4562, Math.cos(a) * 7.82); bk.rotation.y = a + .35; g.add(bk);   // his own book, Down to Earth, on the first table
    const box = (m, ww, h, d, x, y, rr) => { const o = new THREE.Mesh(rr ? new RoundedBoxGeometry(ww, h, d, 2, rr) : new THREE.BoxGeometry(ww, h, d), m); o.position.set(x, y, 0); const n = o.geometry.attributes.position.count; o.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); o.raycast = () => {}; bk.add(o); return o; }, cv = M.S('#0a1322', .6, 0, .7);
    box(cv, W, .0028, D, 0, .0014, .0011); box(cv, W, .0028, D, 0, H - .0014, .0011); box(cv, .0036, H, D, W / 2 - .0018, H / 2, .0015); box(M.S('#d8cfbe', .95, 0, .6), W - .010, H - .0052, D - .010, .0016, H / 2);
    const f = box(M.S('#ffffff', .55, 0, .6, { map: pic(w, 'assets/editorial/nasa/p00.jpg') }), W - .001, .0001, D - .001, 0, H + .0002); f.geometry.dispose(); f.geometry = new THREE.PlaneGeometry(W - .001, D - .001).rotateX(-Math.PI / 2).rotateY(Math.PI); f.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(12).fill(1), 3)); }
  const black = M.S('#17171a', .42, .6, .9); P.rail.material = black; P.rail.raycast = () => {}; g.add(P.rail);
  const H = ring(12, k => at(k * half * 2 - Math.PI / 2, 8.2, 8.7, 0)); many('head', black, H); many('lens', new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff1d8').multiplyScalar(2.2), toneMapped: false }), H);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(19.2, 19.2), new THREE.MeshBasicMaterial({ color: '#120806', alphaMap: pic(w, 'assets/centre/floor.jpg', 1, false), transparent: true, depthWrite: false, opacity: .8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -12 })); fl.rotation.set(-Math.PI / 2, 0, Math.PI / 3); fl.position.y = .014; fl.renderOrder = 4; fl.raycast = () => {}; g.add(fl);
  g.traverse(o => { if (o.isMesh) o.userData.static = true; if (o.isMesh && (o.material === black || o.name === 'lens' || o === P.rail || o.material?.toneMapped === false)) { o.userData.overhead = true; o.userData.static = false; } }); w.scene.add(g); return [g];
}
