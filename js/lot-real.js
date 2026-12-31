/* The festival lot of Hall 02 (2026-12-25): round ticket kiosk, laid tables, cafe tables, the four food signs, chalk menu, the parrot's plinth and the map board.
   Modelled and lit in Blender (tools/truck/make_lot.py): two pictures for all of it, no lights, one draw per piece (so what is off screen costs nothing).
   In the model each piece stands at its own x with its front to +z; the food signs hang from a wall at z = 0 with their board at y = 0. */
import * as THREE from 'three';
const AT = { booth: 0, table: 6, ramen: 11, cupcake: 14, donut: 17, burger: 20, aframe: 23, plinth: 26, map: 30, cafe: 34 };

/* spots: { name: [[x, y, z, ry, scale?], ...] } in the hall's space */
export function realLot(world, g, spots) {
  return world.prop('fy_lot').then(o => { if (!o) return null;
    o.updateMatrixWorld(true); const none = m => { m.userData.dusk = 'none'; return m; }, by = {}, made = [], mats = new Map(), env = world.caseEnv;
    o.traverse(c => { if (c.isMesh) by[c.material.name.slice(2)] = c; });
    const baked = t => mats.get(t) || mats.set(t, none(new THREE.MeshBasicMaterial({ map: t }))).get(t);
    const glaze = t => none(new THREE.MeshStandardMaterial({ color: '#000000', emissive: '#ffffff', emissiveMap: t, roughness: .3, metalness: 0, envMap: env, envMapIntensity: .5 }));   // the food keeps a live shine
    const glow = none(new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd08a').multiplyScalar(1.25), toneMapped: false })); let gz = null;
    for (const [part, c] of Object.entries(by)) { const name = part.replace(/^(food_|glow_)/, ''), list = spots[name]; if (!list?.length) continue;
      const geo = c.geometry; geo.applyMatrix4(c.matrixWorld); geo.translate(-AT[name], 0, 0); geo.computeBoundingSphere();
      const m = part.startsWith('glow_') ? glow : part.startsWith('food_') ? (gz ||= glaze(c.material.map)) : baked(c.material.map);
      for (const [x, y, z, ry, k = 1] of list) { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); q.rotation.y = ry; q.scale.setScalar(k); q.name = 'lot_' + part; q.raycast = () => {}; made.push(q); } }
    made.forEach(m => g.add(m)); world.compileOnly?.(made); return made; });
}
