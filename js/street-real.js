/* What stands round the truck in Hall 02 (2026-12-25): windows with louvred shutters, curtains and geraniums, the green door, pots, iron lanterns, and the
   neon that traces his own logo. Modelled and lit in Blender (tools/truck/make_street.py): one picture for all of it, one draw per kind, no lights.
   In the model the wall is z = 0, the street +z, and each kind stands at its own x. */
import * as THREE from 'three';
const AT = { win: 0, room: 0, door: 4, pot: 8, lamp: 12, flame: 12, lampglass: 12 }, NX = 18;
const NEON = { red: '#ff2a45', orange: '#ff7d1c', violet: '#a24dff', teal: '#1fd0f2', yellow: '#ffd766' };

/* spots: { win: [[x, y, z, ry, mirrored?]], door, pot, lamp, neon: [x, y, z, ry, scale] } in the hall's space */
export function realStreet(world, g, spots) {
  return world.prop('fy_street').then(o => { if (!o) return null;
    o.updateMatrixWorld(true); const none = m => { m.userData.dusk = 'none'; return m; }, made = [], byMat = {}, basic = p => none(new THREE.MeshBasicMaterial(p));
    o.traverse(c => { if (c.isMesh) byMat[c.material.name.slice(2)] = c; });
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
    const many = (part, list, m) => { const c = byMat[part]; if (!c || !list?.length) return; const geo = c.geometry; geo.applyMatrix4(c.matrixWorld); geo.translate(-AT[part], 0, part === 'win' ? .009 : 0);   /* (2026-12-28: the frame a little off the wall: the lit room behind it no longer flickers through) */
      const im = new THREE.InstancedMesh(geo, m, list.length); list.forEach(([x, y, z, ry, flip], i) => im.setMatrixAt(i, M4.compose(P.set(x, y, z), Q.setFromAxisAngle(UP, ry), S.set(flip ? -1 : 1, 1, 1))));
      im.computeBoundingSphere?.(); im.raycast = () => {}; im.name = 'street_' + part; made.push(im); };
    const baked = basic({ map: byMat.win.material.map, side: THREE.DoubleSide });
    many('win', spots.win, baked); many('door', spots.door, baked); many('pot', spots.pot, baked); many('lamp', spots.lamp, baked);
    many('room', spots.win, basic({ map: byMat.room.material.map, side: THREE.DoubleSide, color: new THREE.Color(1.15, 1.1, 1.02) }));
    many('flame', spots.lamp, basic({ color: new THREE.Color('#ffd08a').multiplyScalar(1.8), toneMapped: false }));
    many('lampglass', spots.lamp, none(new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffa94e'), transparent: true, opacity: .34, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })));
    if (spots.neon) { const [x, y, z, ry, k] = spots.neon, N = new THREE.Group(); N.position.set(x, y, z); N.rotation.y = ry; N.scale.setScalar(k); N.name = 'street_neon';
      const put = (c, m) => { if (!c) return null; const geo = c.geometry; geo.applyMatrix4(c.matrixWorld); geo.translate(-NX, 0, 0); const q = new THREE.Mesh(geo, m); q.raycast = () => {}; N.add(q); return q; };
      put(byMat.neon, baked);
      for (const c in NEON) put(byMat['neon_' + c], basic({ color: new THREE.Color(NEON[c]).multiplyScalar(1.12), toneMapped: false }));
      const glow = put(byMat.glow, none(new THREE.MeshBasicMaterial({ map: byMat.glow.material.map, transparent: true, opacity: .26, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })));
      if (glow) (world.tickers ||= []).push(t => { if (g.visible) glow.material.opacity = .26 + Math.sin(t * 2.1) * .02 + Math.sin(t * 13) * .01; });
      made.push(N); }
    made.forEach(m => g.add(m)); world.compileOnly?.(made); return made; });
}
