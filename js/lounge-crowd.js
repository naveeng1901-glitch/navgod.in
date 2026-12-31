/* (2026-12-26) Who is in After Hours: ten dancers (six on phones and light laptops), someone at the decks, someone behind the bar.
   Dressed for a night out, no two alike (lounge-people.js). The one at the decks steps aside when you come to play, and goes back when you leave. */
import * as THREE from 'three';
import { DEVICE } from './device.js';
import { People, readPeople } from './lounge-people.js';

const FACE = (x, z) => Math.atan2(4.9 - x, 18.2 - z);        // everyone dances towards the decks, more or less
// the middle (x -0.8 to 0.8) stays free: that is where you walk through
const SPOTS = [['silk', 4.40, 20.95], ['shirt', 1.95, 20.9], ['gold', 1.30, 20.20], ['jacket', -2.0, 22.3], ['emer', 3.35, 21.3], ['bob', -3.7, 21.3], ['pony', 2.45, 20.45], ['tee', -3.4, 18.9], ['plum', -2.0, 17.9], ['polo', -5.0, 20.1]];
const DJ = { x: 5.39, z: 17.86, yaw: FACE(5.39, 17.86) }, ASIDE = { x: 6.42, z: 18.72, yaw: Math.atan2(4.6 - 6.42, 19.6 - 18.72) }, YOU = new THREE.Vector3(5.72, 0, 17.63);

const REMADE = ['silk', 'gold', 'bob', 'emer', 'pony', 'plum', 'shirt', 'jacket', 'tee', 'polo', 'dj', 'bar'];

export async function crowd(w, root, S, L) {
  const few = DEVICE.mobile || w.gpu.tier === 'low', slim = few, load = (n, plain) => new Promise(res => { const t = w.loader.load(`assets/people/${n}.webp`, () => res(t), undefined, () => { console.warn('[NavGod] people', n); res(t); }); t.colorSpace = plain ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.anisotropy = few ? 2 : 8; });
  const [data, skin, cloth, fine, face, relief, life, phone] = await Promise.all([readPeople('assets/models/people' + (slim ? '_s' : '_d') + '.wasm'), null, null, ...(few ? [] : [import('./lounge-fine.js'), null, null, import('./lounge-world.js').catch(e => (console.warn('[NavGod] world', e), null)), import('./lounge-phone.js').catch(() => null)])]);     // strong cards get the finer people (lounge-fine.js)
  // (2026-12-31) remade one by one (tools/lounge/mh_pack.py), each with a light file and two pictures of their own; whoever is not ready yet stays as before
  const own = {}; data.first = { ...data.bodies }; if (slim) await Promise.all(Object.keys(data.bodies).map(k => new Promise(res => { const t = w.loader.load(`assets/people/${k}_s.webp`, res, undefined, res); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 2; own[k] = { page: t }; }))); else await Promise.all(REMADE.map(async k => { try { const [mh, page, relief_] = await Promise.all([readPeople(`assets/models/${k === 'silk' ? 'people_mh' : 'mh_' + k}.wasm`), load(k + '_a'), load(k + '_n', true)]); Object.assign(data.bodies, mh.bodies); own[k] = { page, relief: relief_ }; } catch (e) { console.warn('[NavGod] remade', k, e); } }));
  const dancers = SPOTS.slice(0, few ? 6 : SPOTS.length).map(([body, x, z], i) => ({ body, x, z, yaw: FACE(x, z) + Math.sin(i * 7.3) * .8, scale: 1 + Math.sin(i * 3.7) * .02 }));
  const v = new THREE.Vector3(), local = (m, x, y, z) => { const dx = x - m.x, dz = z - m.z, c = Math.cos(m.yaw), s = Math.sin(m.yaw); return [(c * dx - s * dz) / m.scale, y / m.scale, (s * dx + c * dz) / m.scale]; };
  // at the decks: one hand rests on the left record's edge, the other works the mixer; stepping aside lets go first
  const dj = { body: 'dj', role: 'dj', x: DJ.x, z: DJ.z, yaw: DJ.yaw, scale: 1.0, act(m, dt, c) {
    m.hands ||= [null, null]; const near = c.eye && Math.hypot(c.eye.x - YOU.x, c.eye.z - YOU.z) < 3.7, home = Math.hypot(m.x - DJ.x, m.z - DJ.z) < .05; m.to = near ? ASIDE : DJ; if (near && home && Math.hypot(c.eye.x - YOU.x, c.eye.z - YOU.z) < 1.4) { m.x = ASIDE.x; m.z = ASIDE.z; m.yaw = ASIDE.yaw; m.handsOn = 0; }      // (you can also appear here all at once: then the place is already free)
    const t = m.t, k = Math.sin(t * .7) * .5 + .5, on = !near && home ? 1 : 0; m.handsOn += (on - m.handsOn) * (1 - Math.exp(-(on ? 2.5 : 9) * dt));
    m.hands[0] = [...local(m, 5.40 + .02 * Math.sin(t * .9), 1.150, 18.40 + .02 * Math.cos(t * .9)), [0, -.6, 1]]; m.hands[1] = [...local(m, 5.06 + .05 * k, 1.135 + .012 * Math.max(0, Math.sin(t * 2.2)), 18.02 - .10 * k), [0, -.6, 1]]; } };
  // behind the bar: both hands on the marble, now and then a look round
  const bar = { body: 'bar', role: 'bar', x: -6.70, z: 25.15, yaw: Math.PI / 2 - .25, scale: 1, idle: 'stand', act(m, dt) { m.hands ||= [null, null]; m.handsOn = 1; m.hands[0] = [...local(m, -6.27, 1.112, 24.92), [.1, -.12, 1]]; m.hands[1] = [...local(m, -6.37, 1.112, 25.45), [-.1, -.12, 1]]; } };
  const P = new People(data, [...dancers, dj, bar].filter(d => data.bodies[d.body]), S, few, { skin, cloth, face, relief, own }, fine); P.group.userData.keep = true; root.add(P.group); if (life) { new life.World(P); if (phone) P.life.phones = phone.phones(root, P.u); }      // (2026-12-27) and there they walk about, dance together, go to the bar
  // a soft patch of shade where each foot meets the floor (one draw)
  const n = P.n * 2, g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); q.rotateX(-Math.PI / 2); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); const at = new THREE.InstancedBufferAttribute(P.feetAt, 4); at.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aF', at); g.instanceCount = n;
  const feet = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'attribute vec4 aF; varying vec2 vUv; varying float vA; void main() { vUv = uv - .5; float c = cos(aF.w), s = sin(aF.w), h = clamp(aF.y, 0., .3); vA = 1. - h / .3; vec3 p = position * vec3(.24 + h, 1., .42 + h); gl_Position = projectionMatrix * viewMatrix * vec4(aF.x + c * p.x + s * p.z, .0065, aF.z + c * p.z - s * p.x, 1.); }',
    fragmentShader: 'varying vec2 vUv; varying float vA; void main() { float d = length(vUv) * 2.; float a = smoothstep(1., .1, d); gl_FragColor = vec4(0., 0., 0., a * a * .72 * vA); }' })); feet.frustumCulled = false; feet.raycast = () => {}; feet.renderOrder = 1; feet.userData.keep = true; feet.name = 'lounge_feet'; root.add(feet);
  const ready = async () => { const r = w.renderer, t = r.getRenderTarget(); r.setRenderTarget(L.target); const p = r.compileAsync(P.shade, L.cam); r.setRenderTarget(t); await p; if (P.key) { r.setRenderTarget(P.key.target); const k = r.compileAsync(P.keyShade, P.key.cam); r.setRenderTarget(t); await k; P.shadowsKey(r); } P.shadows(r, L.cam, L.target); };   // (the shadows' shader, built ahead: it used to be built on the way in)
  return { P, ready, tick(dt, c) { P.tick(dt, c); at.needsUpdate = true; P.shadows(w.renderer, L.cam, L.target); P.shadowsKey(w.renderer); } };
}
