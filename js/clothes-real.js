/* Hall 01's Playable corner (2026-12-28, his picks): the hanger box cut large out of kraft board as the back wall of a low oak stage, his logo on it, a rail of tees, folded stacks and
   two dressed mannequins. Sewn, dropped and lit in Blender (tools/pack/shop_cloth.py, hall.py): one mesh with its light in one picture, and his prints on top. Two draws, no lights. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export async function dressRail(world, light) {
  const spot = world.railSpot; if (!spot || spot.done) return; spot.done = true;
  const gltf = await Promise.race([new Promise((res, rej) => new GLTFLoader().load('assets/models/pk_shop.glb', res, undefined, rej)), new Promise((_, rej) => setTimeout(rej, 12000))]).catch(() => null); if (!gltf) return;
  const P = {}; gltf.scene.updateMatrixWorld(true); gltf.scene.traverse(o => { if (o.isMesh) P[o.name] = o; });
  const pic = url => { const t = world.under(world.loader.load(url), url); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, world.renderer.capabilities.getMaxAnisotropy()); return t; };
  const up = g => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setY(i, 1 - u.getY(i)); return g; };   // (the loader turns pictures the right way up)
  const ink = new THREE.TextureLoader().load('assets/hall01/playable_logo.png', t => world.idleUpload?.(t)); ink.colorSpace = THREE.SRGBColorSpace; ink.anisotropy = 8;   // (a small picture with real see-through edges, no compressed copy)
  const shop = new THREE.Mesh(up(P.shop.geometry), new THREE.MeshBasicMaterial({ map: pic('assets/hall01/shop.jpg'), color: spot.gain })), logos = new THREE.Mesh(up(P.logos.geometry), new THREE.MeshBasicMaterial({ map: ink, vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, color: spot.gain }));
  shop.name = 'shop'; logos.name = 'shop_prints'; for (const [m, s] of [[shop, P.shop], [logos, P.logos]]) { m.scale.copy(s.scale); m.position.copy(s.position); m.raycast = () => {}; spot.group.add(m); }
  logos.renderOrder = 1; shop.updateMatrixWorld(true);
}
