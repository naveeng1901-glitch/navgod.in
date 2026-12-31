/* The Fork Yeah truck (2026-12-25): modelled and lit in Blender (tools/truck/make_truck.py), after his own case-study picture.
   Its light is already in its pictures, so nothing here lights the room: the bake is shown as is, with a thin gloss on the paint, live chrome, and neon.
   The shutter rolls up when a visitor comes near. The truck's own space: +x the cab, -z the serving side, metres before the hall's scale. */
import * as THREE from 'three';
export const HATCH = { x: 3.4 * (.5 - .385), y0: .5 + 2.2 * .4, y1: .5 + 2.2 * .86, w: 3.4 * .34 };
const NEON = { neon_red: '#ff2340', neon_orange: '#ff7a18', neon_violet: '#a04bff', neon_teal: '#18d0f0' };

export function realTruck(world, truck, visible) {
  world.makeCaseEnvNow(); const env = world.caseEnv, none = m => { m.userData.dusk = 'none'; return m; };
  // on the street: the truck's own shadow and the kitchen's light falling out of the hatch, both rendered from the model
  for (const [f, add] of [['truck_shadow.png', false], ['truck_light.jpg', true]]) { const t = world.loader.load('assets/hall02/' + f); t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(7, 6), none(new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: add ? .9 : .92, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending })));
    m.rotation.set(-Math.PI / 2, 0, Math.PI); m.position.set(0, add ? .0105 : .0095, -1.1); m.raycast = () => {}; m.renderOrder = add ? 2 : 1; truck.add(m); }
  return world.prop('fy_truck').then(o => { if (!o) return null;
    const M = {
      T_chrome: () => new THREE.MeshStandardMaterial({ color: '#d9d4cc', metalness: 1, roughness: .16, envMap: env, envMapIntensity: .75 }),
      T_lamp: () => new THREE.MeshStandardMaterial({ color: '#2a2620', emissive: '#ffe2ac', emissiveIntensity: .75, roughness: .1, envMap: env, envMapIntensity: .8 }),
      T_glow: () => new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd9a0').multiplyScalar(1.7), toneMapped: false }),
      // the paint: the bake as its own light, and only the reflection on top
      T_paint: t => new THREE.MeshStandardMaterial({ color: '#000000', emissive: '#ffffff', emissiveMap: t, roughness: .28, metalness: 0, envMap: env, envMapIntensity: .55 }),
    };
    const parts = {}; let shutter = null;
    o.traverse(c => { if (!c.isMesh) return; const n = c.material.name, t = c.material.map;
      if (!parts[n]) parts[n] = none(M[n] ? M[n](t) : NEON[n.slice(2)] ? new THREE.MeshBasicMaterial({ color: new THREE.Color(NEON[n.slice(2)]).multiplyScalar(1.5), toneMapped: false }) : new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide }));
      c.material = parts[n]; if (n === 'T_shutter') shutter = c; });
    // (2026-12-28: flicker) the body's own back wall lies exactly on the kitchen's tiled one: its triangles there go
    o.updateMatrixWorld(true); o.traverse(c => { if (!c.isMesh || c.material !== parts.T_paint || !c.geometry.index) return; const p = c.geometry.attributes.position, ix = c.geometry.index, v = new THREE.Vector3(), on = [], keep = [];
      for (let i = 0; i < p.count; i++) on.push(Math.abs(v.fromBufferAttribute(p, i).applyMatrix4(c.matrixWorld).z + .075) < .004); for (let t = 0; t < ix.count; t += 3) { const a = ix.getX(t), b = ix.getX(t + 1), d = ix.getX(t + 2); if (!(on[a] && on[b] && on[d])) keep.push(a, b, d); } c.geometry.setIndex(keep); });
    o.rotation.y = Math.PI; truck.add(o);   // (Blender's front faces away from the door)
    if (shutter) {   // rolls up into its housing: the slats squeeze to the top of the hatch, then it is gone
      let k = 0; const P = new THREE.Vector3(), full = shutter.scale.y;
      (world.tickers ||= []).push((t, dt) => { if (k >= 1 || !visible()) return;
        truck.getWorldPosition(P); if (world.camera.position.distanceTo(P) > 11) return;
        k = Math.min(1, k + Math.min(dt || .016, .05) / 1.9); const e = k * k * (3 - 2 * k); shutter.scale.y = full * Math.max(.02, 1 - e); if (k >= 1) shutter.visible = false; });
    }
    world.compileOnly?.([o]); return o; });
}

/* the gate: two giant forks carry the board, his logo in lit letters on top (tools/truck/make_gate.py) */
export function realGate(world, g, x, z) {
  world.makeCaseEnvNow(); const none = m => { m.userData.dusk = 'none'; return m; };
  return world.prop('fy_gate').then(o => { if (!o) return null;
    const M = { G_chrome: new THREE.MeshStandardMaterial({ color: '#d8d2c8', metalness: 1, roughness: .2, envMap: world.caseEnv, envMapIntensity: .7 }), G_bulbs: new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffdf9f').multiplyScalar(1.7), toneMapped: false }) };
    o.traverse(c => { if (!c.isMesh) return; c.raycast = () => {}; c.material = none(M[c.material.name] || new THREE.MeshBasicMaterial({ map: c.material.map })); });
    o.position.set(x, 0, z); o.rotation.y = Math.PI; g.add(o); world.compileOnly?.([o]); return o; });
}
