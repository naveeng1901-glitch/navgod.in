/* (2026-12-26) Many small still things become a few draws, and look the same: everything without a picture goes into one mesh (each corner keeps its own colour, roughness and
   metal), everything with a picture into one mesh per picture. The table in After Hours was 217 draws every frame; joined it is about 25. */
import * as THREE from 'three';

const PLAIN = m => m.isMeshStandardMaterial && !m.transparent && !m.flatShading && m.side === THREE.FrontSide && !m.map && !m.bumpMap && !m.normalMap && !m.roughnessMap && !m.metalnessMap && !m.emissiveMap && !m.alphaMap && !m.aoMap && m.emissive.getHex() === 0;

/* root: what they stand in; items: its children to join; patch(material): how the room lights the plain ones */
export function fuse(root, items, { env = null, envMapIntensity = .6, patch = null } = {}) {
  root.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), M = new THREE.Matrix4(), N = new THREE.Matrix3(), v = new THREE.Vector3(), sets = new Map(), gone = [], made = [];
  const put = (o, m, start, count) => {
    const g = o.geometry, idx = g.index, P = g.attributes.position, nn = g.attributes.normal, uv = g.attributes.uv, col = m.vertexColors ? g.attributes.color : null, plain = PLAIN(m), key = plain ? 'plain' : m.uuid + '|' + o.renderOrder;
    let S = sets.get(key); if (!S) sets.set(key, S = { m, plain, ro: o.renderOrder, p: [], n: [], u: [], c: [], r: [], i: [], hasC: plain || !!col, hasU: !plain && !!uv }); M.multiplyMatrices(inv, o.matrixWorld); N.getNormalMatrix(M); const flip = M.determinant() < 0, map = new Map(), at = i => { const k = idx ? idx.getX(i) : i; let j = map.get(k); if (j !== undefined) return j; j = S.p.length / 3; map.set(k, j);
      v.fromBufferAttribute(P, k).applyMatrix4(M); S.p.push(v.x, v.y, v.z); v.fromBufferAttribute(nn, k).applyMatrix3(N).normalize(); S.n.push(v.x, v.y, v.z); if (S.hasU) S.u.push(uv ? uv.getX(k) : 0, uv ? uv.getY(k) : 0); if (S.hasC) { const f = plain ? m.color : { r: 1, g: 1, b: 1 }; S.c.push(f.r * (col ? col.getX(k) : 1), f.g * (col ? col.getY(k) : 1), f.b * (col ? col.getZ(k) : 1)); } if (plain) S.r.push(m.roughness, m.metalness); return j; };
    const end = Math.min(start + count, idx ? idx.count : P.count); for (let i = start; i + 2 < end; i += 3) { const a = at(i), b = at(i + 1), c = at(i + 2); flip ? S.i.push(a, c, b) : S.i.push(a, b, c); }
  };
  for (const it of items) { it.updateMatrixWorld(true); it.traverse(o => { if (!o.isMesh || o.isInstancedMesh || o.userData.keep || !o.geometry.attributes.normal) return; for (let q = o; q && q !== root; q = q.parent) if (!q.visible) return;
      if (Array.isArray(o.material)) { for (const gr of o.geometry.groups) { const m = o.material[gr.materialIndex]; if (m && m.visible !== false) put(o, m, gr.start, gr.count); } } else if (o.material.visible !== false) put(o, o.material, 0, Infinity); gone.push(o); }); }
  for (const S of sets.values()) { const g = new THREE.BufferGeometry(), n = S.p.length / 3; g.setAttribute('position', new THREE.Float32BufferAttribute(S.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(S.n, 3)); if (S.hasU) g.setAttribute('uv', new THREE.Float32BufferAttribute(S.u, 2)); if (S.hasC) g.setAttribute('color', new THREE.Float32BufferAttribute(S.c, 3)); g.setIndex(n < 65536 ? new THREE.Uint16BufferAttribute(S.i, 1) : new THREE.Uint32BufferAttribute(S.i, 1)); let m = S.m;
    if (S.plain) { g.setAttribute('aRM', new THREE.Float32BufferAttribute(S.r, 2)); m = new THREE.MeshStandardMaterial({ vertexColors: true, envMap: env, envMapIntensity, roughness: 1, metalness: 1 }); patch?.(m); const f = m.onBeforeCompile, k = m.customProgramCacheKey();
      m.onBeforeCompile = (sh, r) => { f?.call(m, sh, r); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aRM; varying vec2 vRM;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vRM = aRM;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vRM;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vRM.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vRM.y;'); }; m.customProgramCacheKey = () => 'fused' + k; }
    const o = new THREE.Mesh(g, m); o.name = 'fused'; o.renderOrder = S.ro; o.raycast = () => {}; o.userData.keep = true; root.add(o); made.push(o); }
  for (const o of gone) { o.parent?.remove(o); } for (const it of items) { let any = false; it.traverse(o => { if (o.isMesh) any = true; }); if (!any) it.parent?.remove(it); }
  return made;
}
