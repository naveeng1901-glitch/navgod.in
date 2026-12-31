/* Hall 01's show cases (2026-12-25): the kraft plinth modelled and lit in Blender (tools/pack/make_plinth.py), a glass box with real edges that only
   adds what it reflects, a pool of light on the plinth's top and a soft shadow that turns with each product. No lights; one glass and one edge draw a case. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { uPx } from './thin.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const Y0 = 1.102, H = 1.0, W = .952, T = .010;

export function loadPlinth(world, light) {   // -> { geo, map } or null (the plain plinth stays)
  return new Promise(res => { const L = new GLTFLoader(); if (world.ktx2) L.setKTX2Loader(world.ktx2); const t = setTimeout(() => res(null), 12000);
    L.load(`assets/models/${light && world.ktx2 ? 'l/' : ''}pk_plinth.glb`, g => { clearTimeout(t); g.scene.updateMatrixWorld(true); let c = null; g.scene.traverse(o => { if (o.isMesh) c = o; }); if (!c) return res(null);
      c.geometry.applyMatrix4(c.matrixWorld); c.material.map.anisotropy = 8; res({ geo: c.geometry, mat: new THREE.MeshBasicMaterial({ map: c.material.map, color: new THREE.Color(.90, .96, 1.22) }) }); }, undefined, () => { clearTimeout(t); res(null); }); });
}

let GEO = null, MAT = null;
export function glassCase(world) {   // (2026-12-28, his pick 14) five sheets of 8 mm glass: each cut edge is a green core between two bright bevels, the walls carry a soft reflection that slides as you pass
  world.makeCaseEnvNow();
  if (!GEO) {
    const h = W / 2, pane = (w, y, z, rx, ry, x = 0) => { const g = new THREE.PlaneGeometry(w, w === W && rx ? W : H); g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, 0))); g.translate(x, y, z); return g; };
    const panes = mergeGeometries([pane(W, Y0 + H / 2, h, 0, 0), pane(W, Y0 + H / 2, -h, 0, Math.PI), pane(W, Y0 + H / 2, 0, 0, Math.PI / 2, h), pane(W, Y0 + H / 2, 0, 0, -Math.PI / 2, -h), pane(W, Y0 + H, 0, -Math.PI / 2, 0)]);
    // a corner strip: two outer faces, each three bands across (bevel, core, bevel), coloured in the points
    const P = [], C = [], N = [], AW = [], core = [.30, .47, .40], bev = [.95, 1, .97], quad = (a, b, c, d, n, c0, c1, w0, w1) => { for (const [v, k, w] of [[a, c0, w0], [b, c0, w0], [c, c1, w1], [a, c0, w0], [c, c1, w1], [d, c1, w1]]) { P.push(...v); C.push(...k); N.push(...n); AW.push(...w); } };
    const strip = (o, L, u, n) => { const at = (l, s) => [0, 1, 2].map(k => o[k] + L[k] * l + u[k] * s); let s0 = 0; for (const [w, c0, c1] of [[.0014, bev, bev], [.0008, bev, core], [T - .0044, core, core], [.0008, core, bev], [.0014, bev, bev]]) { const off = q => u.map(k => k * (q - T / 2)); quad(at(0, s0), at(1, s0), at(1, s0 + w), at(0, s0 + w), n, c0, c1, off(s0), off(s0 + w)); s0 += w; } };
    const e = h + .0016, y0 = Y0, y1 = Y0 + H + .0016;
    for (const a of [-1, 1]) for (const b of [-1, 1]) { strip([a * e, y0, b * e], [0, H, 0], [-a, 0, 0], [0, 0, b]); strip([a * e, y0, b * e], [0, H, 0], [0, 0, -b], [a, 0, 0]); }       // the four uprights
    for (const a of [-1, 1]) { strip([-e, y1, a * e], [2 * e, 0, 0], [0, -1, 0], [0, 0, a]); strip([-e, y1, a * e], [2 * e, 0, 0], [0, 0, -a], [0, 1, 0]); strip([a * e, y1, -e], [0, 0, 2 * e], [0, -1, 0], [a, 0, 0]); strip([a * e, y1, -e], [0, 0, 2 * e], [-a, 0, 0], [0, 1, 0]); }   // the lid's rim
    const eg = new THREE.BufferGeometry(); for (const [k, v] of [['position', P], ['normal', N], ['color', C], ['aW', AW]]) eg.setAttribute(k, new THREE.Float32BufferAttribute(v, 3));
    GEO = { panes, edges: eg };
    MAT = { panes: new THREE.MeshStandardMaterial({ color: '#000000', roughness: .16, metalness: 0, envMap: world.packEnv, envMapIntensity: .20, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),   // clear glass: it only adds its reflections
      edges: new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: .16, metalness: .15, envMap: world.packEnv, envMapIntensity: .9, transparent: true, opacity: .82, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 }) };
  }
  if (!MAT.edges.userData.fade) { MAT.edges.userData.fade = 1;   // the corner between you and the work fades away, so nothing crosses it
    // (2026-12-28, his catch: from afar the thin edges broke into dots) an edge is never drawn narrower than about a pixel and a half: it widens and fades instead
    MAT.edges.onBeforeCompile = sh => { sh.uniforms.uPx = uPx; sh.vertexShader = 'varying float vNear; varying float vThin; attribute vec3 aW; uniform float uPx;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  { float dv = max(.05, -(modelViewMatrix * vec4(position, 1.0)).z), k = max(1.0, 1.6 * dv / (${T.toFixed(4)} * uPx * projectionMatrix[1][1])); transformed += aW * (k - 1.0); vThin = 1.0 / k; }`).replace('#include <project_vertex>', '#include <project_vertex>\n  { vec3 cw = (modelMatrix * vec4(0.0, 1.6, 0.0, 1.0)).xyz, wp = (modelMatrix * vec4(transformed, 1.0)).xyz; vec2 to = normalize(cameraPosition.xz - cw.xz); vNear = dot(wp.xz - cw.xz, to) - smoothstep(1.95, 2.08, wp.y) * .12; }');
      sh.fragmentShader = 'varying float vNear; varying float vThin;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\n  gl_FragColor.a *= (1.0 - smoothstep(.34, .52, vNear) * .90) * vThin;'); }; MAT.edges.customProgramCacheKey = () => 'glass-edge';
    MAT.panes.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\n  gl_FragColor.rgb = .085 * (1.0 - exp(-gl_FragColor.rgb / .085));'); }; MAT.panes.customProgramCacheKey = () => 'glass-pane'; }   // (a reflection never flashes white)
  const g = new THREE.Group(), p = new THREE.Mesh(GEO.panes, MAT.panes), e = new THREE.Mesh(GEO.edges, MAT.edges); p.renderOrder = 6; e.renderOrder = 5; p.raycast = e.raycast = () => {}; g.add(p, e); g.name = 'glass_case'; return g;
}

export function packStudio() {   // the light the products see: a warm grey room, one big soft box overhead, a tall one either side (long clean highlights on metal, foil and glass)
  const S = new THREE.Scene(), put = (w, h, d, col, k, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); S.add(m); };
  put(12, 7, 12, '#a8957e', .55, 0, 2.2, 0); put(11.8, .1, 11.8, '#b98d5c', .62, 0, -1.2, 0);
  put(4.6, .1, 4.6, '#fff1dc', 3.4, 0, 5.4, 0);
  for (const [x, z, k] of [[5.4, 2.2, 7.5], [-5.4, 1.4, 6], [1.6, -5.4, 5.5], [-2.2, 5.4, 6.5]]) put(Math.abs(x) > 5 ? .1 : 1.5, 4.4, Math.abs(x) > 5 ? 1.5 : .1, '#fff4e4', k, x, 2, z);
  return S;
}

export function productShadow(world, holder, m, model) {   // under each piece, turning with it: a tight dark line where it touches, a wider soft shade
  const parts = []; m.traverse(o => { if (o.userData.parts) parts.push(...o.userData.parts); }); for (const o of parts.length ? parts : [m]) shadowOf(world, holder, o, parts.length ? m : null, model);
}
function shadowOf(world, holder, o, spin, model) {
  holder.updateMatrixWorld(true); const ry = model === 'matches' ? 0 : o.rotation.y + (spin ? spin.rotation.y : 0), M = new THREE.Matrix4(), inv = holder.matrixWorld.clone().invert(), turn = new THREE.Matrix4().makeRotationY(-ry), v = new THREE.Vector3(), low = []; let y0 = 9;
  o.traverse(c => { const a = c.isMesh && c.geometry?.attributes.position; if (!a) return; M.copy(turn).multiply(inv).multiply(c.matrixWorld); for (let i = 0; i < a.count; i += Math.max(1, Math.floor(a.count / 1500))) { v.fromBufferAttribute(a, i).applyMatrix4(M); y0 = Math.min(y0, v.y); low.push(v.clone()); } });
  const b = new THREE.Box3().setFromPoints(low.filter(p => p.y < y0 + .1)), w = b.max.x - b.min.x, d = b.max.z - b.min.z, G = new THREE.Group(); G.rotation.y = ry; holder.add(G);
  const round = Math.abs(w - d) < .02 && low.length > 900 && !o.children.some(c => c.geometry?.type === 'RoundedBoxGeometry');
  for (const [kind, k, pad, a, y] of [[round ? 'blob' : 'rect', round ? 1.25 : 1.32, .05, model === 'cheese_open' ? .42 : .85, .005], ['blob', 1.35, .26, model === 'cheese_open' ? .30 : .55, .004]]) { const s = world.shadowMesh(kind, w * k + pad, d * k + pad, a); s.rotation.x = -Math.PI / 2; s.position.set((b.min.x + b.max.x) / 2, y0 + y, (b.min.z + b.max.z) / 2); G.add(s); }
}
