/* (2026-12-26) After Hours, the room: everything that stands still was modelled and lit in Blender (tools/lounge) and arrives as eight baked pieces.
   Here they are put in place, and what moves is drawn round them: the mirror ball and its spots, the slow beams, the flames, the cigar's smoke.
   The wood of floor and walls is laid as real tiled wood over a small picture of the room's light, so it stays sharp at any distance.
   Everything here arrives after Enter, shows only once it is all in, and adds no lights. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { DEVICE } from './device.js';
import { roomShader, lit, roomU } from './lounge-real.js';
import { BALL, BALL_R, BEAMS } from './lounge-light.js';
import { TRUE_COLOUR } from './true-colour.js';

export const Z0 = 14.98, Z1 = 30.53, H = 6.45, FIRE_Z = 30.06;
const K_WALL = .25, K_RUG = .5, V = (x, y, z) => new THREE.Vector3(x, y, z);
const mesh = (g, m, p, ry = 0) => { const o = new THREE.Mesh(g, m); if (p) o.position.set(...p); o.rotation.y = ry; o.raycast = () => {}; o.userData.keep = true; return o; };

/* the pieces, in the order you meet them */
const PIECES = ['lg_seat', 'lg_dj', 'lg_deck', 'lg_bar', 'lg_back', 'lg_bottles', 'lg_sofa', 'lg_stage', 'lg_ceiling'];

export async function buildRoom(w, root) {
  const S = roomU(), few = DEVICE.mobile || w.gpu.tier === 'low', aniso = w.renderer.capabilities.getMaxAnisotropy(), jobs = [], parts = {};
  const pic = (url, o = {}) => { let t; jobs.push(new Promise(res => { t = w.loader.load(url, res, undefined, () => { console.warn('[NavGod] lounge', url); res(); }); })); t.colorSpace = THREE.SRGBColorSpace; if (o.tile) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = o.tile ? Math.min(aniso, few ? 4 : 16) : 1; if (o.flat) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; } return t; };
  const put = o => { root.add(o); return o; };

  // ---- one picture of the room, for everything polished to mirror
  { const t = pic('assets/lounge/room.jpg'); t.wrapS = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; S.uRoomP.value = t; }

  // ---- the floor: smoked oak herringbone
  { const g = new THREE.PlaneGeometry(16, 15.85), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 16 / 1.9, uv.getY(i) * 15.85 / 1.9);
    const m = roomShader(new THREE.MeshBasicMaterial({ map: pic('assets/lounge/oak.jpg', { tile: 1 }), color: new THREE.Color().setRGB(.80, .78, .76) }), 'floor', { uniforms: { uL: { value: pic('assets/lounge/light_floor.jpg', { flat: 1 }) } }, vars: 'uniform sampler2D uL;',
      frag: `vec3 wood = diffuseColor.rgb, E = openL(texture2D(uL, vec2((vRW.x + 8.) / 16., (vRW.z - 14.68) / 15.85)).rgb) * 2.; E /= 1. + max(0., dot(E, vec3(.33)) - .42) * .95; float gap = smoothstep(.012, .05, dot(wood, vec3(.33)));
        outgoingLight = wood * (E * uDim + roomE(vec3(0., 1., 0.))) + min(seen(.075 - .02 * gap), vec3(2.)) * fres(.030) * (.36 + .46 * gap);` });
    const f = put(mesh(g, m, [0, .004, 22.605])); f.rotation.x = -Math.PI / 2; f.name = 'lounge_floor'; f.renderOrder = 1;   /* (floor and walls after everything that stands before them: what is hidden is never worked out) */ }

  // ---- the walls: walnut slats, each cut from its own spot of the veneer; black behind them
  { const pitch = .075, sw = .045, sd = .035, tile = 2.2, runs = [[[-7.9, Z1 - .035], [1, 0], 15.8, Math.PI], [[7.965, Z0 + .1], [0, 1], 15.35, -Math.PI / 2], [[-7.965, Z0 + .12], [0, 1], 7.4, Math.PI / 2], [[-7.9, Z0 + .035], [1, 0], 4.9, 0], [[3.0, Z0 + .035], [1, 0], 4.9, 0]];
    const P = [], N = [], U = [], D = [], I = [], face = (a, b, n, da, db, u) => { const k = P.length / 3; for (const [p, y, d, v] of [[a, 0, da, 0], [b, 0, db, 1], [b, H, db, 1], [a, H, da, 0]]) { P.push(p[0], y, p[1]); N.push(...n); U.push(y / tile, (u + v * Math.hypot(b[0] - a[0], b[1] - a[1])) / tile); D.push(d); } I.push(k, k + 1, k + 2, k, k + 2, k + 3); };
    const x = sw / 2, z = sd / 2; face([-x, z], [x, z], [0, 0, 1], 0, 0, sd); face([-x, -z], [-x, z], [-1, 0, 0], 1, .12, 0); face([x, z], [x, -z], [1, 0, 0], .12, 1, sd + sw);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('aDeep', new THREE.Float32BufferAttribute(D, 1)); g.setIndex(I);
    let n = 0; for (const r of runs) n += Math.floor(r[2] / pitch);
    const m = roomShader(new THREE.MeshBasicMaterial({ map: pic('assets/library/walnut.jpg', { tile: 1 }), color: new THREE.Color().setRGB(.42, .355, .30) }), 'slats', { uniforms: { uL: { value: pic('assets/lounge/light_walls.jpg', { flat: 1 }) } }, vars: 'uniform sampler2D uL; varying float vDeep; varying vec3 vWN;', vdecl: 'attribute float aDeep;',
      vert: ` vDeep = aDeep; vWN = mat3(modelMatrix) * mat3(instanceMatrix) * vec3(0., 0., 1.); vMapUv += fract(vec2(float(gl_InstanceID) * .754877, float(gl_InstanceID) * .569840));`,
      frag: `vec3 wn = normalize(vWN); vec2 q = abs(wn.z) > .5 ? vec2((vRW.x + 8.) / 16., wn.z < 0. ? 0. : .75) : vec2((vRW.z - 14.98) / 16., wn.x < 0. ? .25 : .5); q.y += clamp(vRW.y / 6.45, .004, .996) * .25;
        float in_ = vDeep > .001 ? .50 - .44 * vDeep : 1.; outgoingLight = diffuseColor.rgb * in_ * (openL(texture2D(uL, q).rgb) * ${(1 / K_WALL).toFixed(1)} * uDim + roomE(wn));` });
    const im = new THREE.InstancedMesh(g, m, n), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = V(0, 1, 0), one = V(1, 1, 1); let i = 0;
    for (const [[px, pz], d, L, ry] of runs) { Q.setFromAxisAngle(Y, ry); for (let k = 0; k < Math.floor(L / pitch); k++) im.setMatrixAt(i++, M.compose(V(px + d[0] * pitch * (k + .5), 0, pz + d[1] * pitch * (k + .5)), Q, one)); }
    im.raycast = () => {}; im.frustumCulled = false; im.name = 'lounge_slats'; im.renderOrder = 2; put(im);
    const back = new THREE.MeshBasicMaterial({ color: '#040302', fog: false }), sheets = [[16, [0, H / 2, Z1 - .001], Math.PI], [Z1 - Z0, [7.999, H / 2, (Z0 + Z1) / 2], -Math.PI / 2], [Z1 - Z0, [-7.999, H / 2, (Z0 + Z1) / 2], Math.PI / 2], [5.5, [-5.25, H / 2, Z0 + .001], 0], [5.5, [5.25, H / 2, Z0 + .001], 0]].map(([W, p, ry]) => new THREE.PlaneGeometry(W, H).rotateY(ry).translate(...p));
    put(mesh(mergeGeometries(sheets), back)).renderOrder = 3; }

  // ---- the rug: a wool record. Tone on tone, its grooves cut into the pile
  { const R = 2.17, prof = [[R + .012, 0], [R + .016, .010], [R + .004, .019], [R - .02, .021], [0, .021]].map(([r, y]) => new THREE.Vector2(r, y));
    const m = roomShader(new THREE.MeshBasicMaterial({ color: '#ffffff' }), 'rug', { uniforms: { uL: { value: pic('assets/lounge/light_rug.jpg', { flat: 1 }) } }, vars: `uniform sampler2D uL; float hh(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hh(i), hh(i + vec2(1., 0.)), f.x), mix(hh(i + vec2(0., 1.)), hh(i + vec2(1., 1.)), f.x), f.y); }`,
      frag: `vec2 q = vRW.xz - vec2(0., 26.62); float r = length(q), px = max(fwidth(r), 1e-4), a = atan(q.y, q.x); float E1 = 1.;
        float g = r / .052, gr = abs(fract(g) - .5) * 2., cut = smoothstep(1. - .30 - px / .052 * 2., 1. - .10, gr) * smoothstep(.5, .12, px / .052) * smoothstep(.62, .66, r) * smoothstep(2.12, 2.08, r);          // the grooves, faded out where the screen can't carry them
        float track = step(.5, fract(sin(floor(r / .312) * 91.7) * 43.7)); vec3 wool = mix(vec3(.070, .0125, .0115), vec3(.092, .018, .015), track); wool = mix(wool, vec3(.145, .052, .022), smoothstep(.60, .59, r));   // the label under the table, a shade of brass
        float nap = vn(q * 55. + 7.) * .6 + vn(q * 170.) * .4, lay = vn(vec2(a * 9., r * 2.)); wool *= (.72 + .5 * nap * smoothstep(.02, .002, px)+ .10 * smoothstep(.002, .02, px)) * (.88 + .24 * lay) * (1. - .55 * cut); wool *= 1. - .35 * smoothstep(2.10, 2.17, r);
        vec3 E = openL(texture2D(uL, vec2((vRW.x + 2.2) / 4.4, (vRW.z - 24.42) / 4.4)).rgb) * ${(1 / K_RUG).toFixed(1)}; vec3 vv = normalize(cameraPosition - vRW); outgoingLight = wool * (E * uDim + roomE(vec3(0., 1., 0.))) * (1. + .9 * pow(1. - clamp(vv.y, 0., 1.), 4.));` });
    const g = new THREE.LatheGeometry(prof, few ? 64 : 128), o = put(mesh(g, m, [0, .004, 26.62])); o.name = 'lounge_rug'; }

  // ---- the baked pieces
  const hot = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: false, color: new THREE.Color(2.5, 2.5, 2.5) }), got = PIECES.map(name => w.prop(name).then(o => { if (!o) return; parts[name] = o; let base = null, glow = null, top = null; const byName = {};
    o.traverse(c => { if (!c.isMesh) return; c.raycast = () => {}; c.userData.keep = true; const n = c.name || c.parent?.name || ''; byName[n] = c; const map = c.material.map;
      if (/^hot/.test(n)) { c.material = hot; if (DEVICE.mobile && name === 'lg_dj') { c.material = hot.clone(); c.material.color.multiplyScalar(.12); } return; }   /* (phones: the dials under the booth sit right behind the buttons) */ if (map) { map.anisotropy = few ? 2 : 8; }
      if (/^glow/.test(n)) c.material = glow ||= lit(new THREE.MeshBasicMaterial({ map }), { still: true }); else if (/^top/.test(n)) c.material = top ||= lit(new THREE.MeshBasicMaterial({ map }), { gloss: .75, rough: .035, f0: .045 }); else c.material = base ||= lit(new THREE.MeshBasicMaterial({ map }), name === 'lg_stage' ? { calm: [.12, 4.2], tone: 'if (nW.z < -.9 && vRW.y < .72 && abs(abs(vRW.x) - 2.08) < .30 && vRW.z > 29.) base *= mix(1., .38, smoothstep(.04, .16, dot(base, vec3(.33))));' } : name === 'lg_dj' ? { calm: [.085, 5.0], tone: DEVICE.mobile ? 'if (vRW.y < .56 && vRW.x < 6.6) base *= .12;' : '' } : name === 'lg_seat' ? { tone: 'if (vRW.z < 16.) base *= vec3(.50, .56, .56);' } : {}); });
    o.userData.byName = byName; o.userData.dynamic = true; root.add(o); }));

  // ---- the mirror ball: a sphere of small flat mirrors, each showing its own bit of the room
  const ball = put(mesh(new THREE.SphereGeometry(BALL_R, few ? 48 : 72, few ? 32 : 48), roomShader(new THREE.MeshBasicMaterial({ color: '#ffffff' }), 'ball', { vars: 'varying vec3 vON;', vert: ' vON = normal;',
    frag: `vec3 o = normalize(vON); float la = asin(clamp(o.y, -1., 1.)) * 15., r = floor(la) + .5, c = max(floor(cos(r / 15.) * 94. + .5), 4.), lo = (atan(o.z, o.x) / 6.2831853 + .5) * c; vec2 id = vec2(floor(lo), r), f = vec2(fract(lo), fract(la));
      vec2 e = min(f, 1. - f), pw = fwidth(vec2(lo > c - .5 ? lo - c : lo, la)); float px = max(length(dFdx(o)), length(dFdy(o))) * 15., tile = smoothstep(.04, .04 + clamp(px, .03, .5), e.x) * smoothstep(.04, .04 + clamp(px, .03, .5), e.y);
      float aa = (id.x + .5) / c * 6.2831853 - 3.14159265, lt = r / 15.; vec3 j = fract(sin(vec3(dot(id, vec2(12.9898, 78.233)), dot(id, vec2(39.346, 11.135)), dot(id, vec2(73.156, 52.235)))) * 43758.5453) - .5;
      vec3 n = normalize(vec3(cos(lt) * cos(aa), sin(lt), cos(lt) * sin(aa)) + j * .075); float cs = cos(uSpin), sn = sin(uSpin); n = vec3(cs * n.x - sn * n.z, n.y, cs * n.z + sn * n.x);
      vec3 v = normalize(vRW - cameraPosition), rr = reflect(v, n); vec3 col = roomPic(vRW, rr, .02 + .10 * smoothstep(.1, .6, px)) * (.8 + 1.3 * uDim) + vec3(.014, .011, .008);
      float g1 = max(dot(rr, normalize(vec3(.62, .55, -.56))), 0.), g2 = max(dot(rr, normalize(vec3(-.58, .60, .55))), 0.), g3 = max(dot(rr, normalize(uLamp - vRW)), 0.); float own = .25 + 1.5 * pow(fract(j.x * 7.3 + j.y * 3.1), 2.); col += vec3(1., .80, .56) * (pow(g1, 9.) + pow(g2, 9.) * .7) * .42 * own * (.55 + uSpotC.r * .6) + vec3(1., .86, .68) * (pow(g1, 260.) + pow(g2, 260.) * .8) * 5. * (.35 + uSpotC.r) + vec3(1., .62, .3) * pow(g3, 90.) * uLampC.r * .8;
      if (rr.z > .1) { float d = (uTZ - vRW.z) / rr.z; vec2 h = vRW.xy + rr.xy * d; col += uTV * 1.6 * step(abs(h.x), 2.) * step(abs(h.y - 2.55), 1.13); }
      outgoingLight = mix(vec3(.004), col, tile);` }), [BALL.x, BALL.y, BALL.z])); ball.name = 'lounge_ball';
  { const cap = mesh(new THREE.CylinderGeometry(.045, .055, .05, 24), new THREE.MeshBasicMaterial({ color: '#0a0806', fog: false }), [BALL.x, BALL.y + BALL_R + .012, BALL.z]); put(cap); }

  // ---- the slow beams: soft shafts of light in the air over the dance floor
  { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = few ? 2 : BEAMS;
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uBeamP: S.uBeamP, uBeamD: S.uBeamD, uBeamC: S.uBeamC, uBeamW: S.uBeamW, uTime: w.shared.uTime },
      vertexShader: `uniform vec3 uBeamP[${BEAMS}], uBeamD[${BEAMS}]; uniform float uBeamW; varying vec3 vP; flat varying int vI; void main() { vec3 p = uBeamP[gl_InstanceID], d = uBeamD[gl_InstanceID]; float L = p.y / max(-d.y, .2), t = position.y * L; vec3 c = p + d * t, s = normalize(cross(d, cameraPosition - (p + d * L * .5))); vP = c + s * position.x * (.06 + t * uBeamW * 2.2); vI = gl_InstanceID; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`,
      fragmentShader: `varying vec3 vP; flat varying int vI; uniform vec3 uBeamC, uBeamP[${BEAMS}], uBeamD[${BEAMS}]; uniform float uTime, uBeamW; float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
        void main() { vec3 o = uBeamP[vI], d = uBeamD[vI], q = vP - o; float t = dot(q, d), w = .06 + t * uBeamW * 2.2, x = length(q - d * t) / w, y = t / (o.y / max(-d.y, .2)), id = float(vI);
          float a = exp(-x * x * 5.5) * smoothstep(1., .72, x), fall = 1. / (1. + 7. * y) * smoothstep(0., .04, y) * smoothstep(1., .45, y), air = ${few ? '.85' : `.55 + .45 * n(vec2(vP.x * .8 + id * 7., y * 5. - uTime * .06)) + .25 * n(vec2(vP.x * 2. - uTime * .05, y * 13. + id * 3.))`};
          vec3 v = normalize(cameraPosition - vP); a *= smoothstep(.15, .6, length(cross(v, d))) * smoothstep(.6, 2.6, length(cameraPosition - vP)); gl_FragColor = vec4(uBeamC * a * fall * air * .42, 1.); }` });
    const o = put(new THREE.Mesh(g, m)); o.frustumCulled = false; o.raycast = () => {}; o.renderOrder = 7; o.userData.keep = true; o.name = 'lounge_beams'; }

  // ---- the fire: three rows of flames, one behind the logs, one between, one licking in front
  { const g = new THREE.InstancedBufferGeometry(); const q = new THREE.PlaneGeometry(3.50, .42); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); g.instanceCount = 3;
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, toneMapped: false, uniforms: { uTime: w.shared.uTime, uFI: S.uFI, uBeat: S.uBeat },
      vertexShader: 'varying vec2 vUv; varying float vR; void main() { vUv = uv; vR = float(gl_InstanceID); vec3 p = position; p.x *= gl_InstanceID == 1 ? -1. : 1.; p.y *= gl_InstanceID == 2 ? .72 : 1.; p.y += gl_InstanceID == 2 ? .285 : .345; p.z = vR == 0. ? 30.385 : vR == 1. ? 30.27 : 30.135; gl_Position = projectionMatrix * viewMatrix * vec4(p.x, p.y, p.z, 1.); }',
      fragmentShader: `varying vec2 vUv; varying float vR; uniform float uTime, uFI, uBeat; float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
        void main() { float x = vUv.x * 8.3 + vR * 3.17, y = vUv.y, t = uTime * (1. + .1 * vR); float sway = (n(vec2(x * .8, y * 1.3 - t * .8)) - .5) * .75 * y; x += sway;
          float seat = .30 + .70 * smoothstep(.30, .85, n(vec2(x * 1.15 + vR * 5., t * .16))), wide = n(vec2(x * 3.1, t * .5 + vR));                                             // where along the logs it burns, wandering slowly
          float a = n(vec2(x * 3.6, y * 2.1 - t * 1.75)), b = n(vec2(x * 8.4, y * 4.6 - t * 2.9)), top = (.30 + .52 * seat * (.55 + .45 * wide)) * (vR > 1.5 ? .72 : 1.) * (.86 + .55 * uFI + .22 * uBeat);
          float f = 1. - y / top + (a - .5) * 1.05 + (b - .5) * .42; f = clamp(f, 0., 1.) * smoothstep(0., .035, vUv.x) * smoothstep(1., .965, vUv.x) * smoothstep(1., .82, y); float core = smoothstep(.10, .75, f);
          vec3 c = mix(vec3(.62, .085, .010), vec3(1.5, .50, .085), smoothstep(.05, .55, f)); c = mix(c, vec3(1.9, 1.10, .40), smoothstep(.50, .98, f)); c = mix(c, vec3(.16, .13, .55), .30 * smoothstep(.10, .0, y) * smoothstep(.3, .7, f));
          float al = core * (vR > 1.5 ? .62 : .85); gl_FragColor = vec4(c * al * 1.15, al * .55); }` });
    const o = put(new THREE.Mesh(g, m)); o.frustumCulled = false; o.raycast = () => {}; o.renderOrder = 4; o.userData.keep = true; o.name = 'lounge_fire'; }

  await Promise.all([...jobs, ...got]);
  return { parts, ball };
}

/* the glass piece in the far corner: thin blown glass, seen by its edges, honey at the foot turning to smoke at the neck */
export function glassPiece(w, root) {
  const few = DEVICE.mobile || w.gpu.tier === 'low', g = new THREE.Group(); g.position.set(-4.75, .063, 29.45); g.scale.set(1.35, 1, 1.35); root.add(g);
  const prof = [[.30, 0], [.335, .02], [.345, .10], [.355, .30], [.318, .50], [.205, .68], [.108, .82], [.072, .98], [.066, 1.18], [.105, 1.34], [.152, 1.46], [.158, 1.58], [.112, 1.74], [.066, 1.88], [.056, 2.10], [.056, 2.30], [.094, 2.42], [.124, 2.54], [.112, 2.68], [.068, 2.80], [.046, 2.94], [.041, 3.30], [.050, 3.48], [.082, 3.60], [.092, 3.66]];
  const curve = new THREE.CatmullRomCurve3(prof.map(([r, y]) => V(r, y, 0)), false, 'centripetal'), pts = curve.getPoints(few ? 70 : 120).map(p => new THREE.Vector2(Math.max(.001, p.x), p.y)); pts.unshift(new THREE.Vector2(.001, .004));
  const glass = (key, thick, warm) => { const m = roomShader(new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false, side: THREE.DoubleSide }), 'glass' + key, { frag: `vec3 n = normalize(vNW), v = normalize(cameraPosition - vRW); float c = abs(dot(n, v)), edge = pow(1. - c, ${thick}), F = .04 + .96 * pow(1. - c, 5.), hi = clamp(vRW.y / 3.7, 0., 1.);
      vec3 tint = mix(vec3(1., .46, .13), vec3(.62, .66, .70), smoothstep(.05, .75, hi)); vec3 r = reflect(-v, gl_FrontFacing ? n : -n), rf = roomPic(vRW, r, .03) * (.4 + .6 * uDim); float d = (uTZ - vRW.z) / max(r.z, .001);
      outgoingLight = tint * edge * ${warm} * (.35 + .65 * uDim) + rf * (.10 + F) + uTV * F * .6 + roomE(gl_FrontFacing ? n : -n) * edge * tint * .30; diffuseColor.a = clamp(edge * .55 + F * .3, 0., .85);` }); m.blending = THREE.CustomBlending; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; return m; };
  const gm = glass('a', '2.6', '.16'), add = (geo, m, x = 0, y = 0, z = 0, ro = 5) => { const o = mesh(geo, m, [x, y, z]); o.renderOrder = ro; g.add(o); return o; };
  add(new THREE.LatheGeometry(pts, few ? 48 : 80), gm); add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 80 }, (_, i) => { const t = i / 79, a = t * Math.PI * 2 * 5; return V(Math.cos(a) * .118, 1.97 + t * .27, Math.sin(a) * .118); })), few ? 160 : 300, .0105, few ? 6 : 10), glass('b', '1.4', '.22'));
  const st = add(new THREE.CylinderGeometry(.024, .024, .46, 20, 1, true), gm, .275, .60, 0); st.rotation.z = -.72; const bw = add(new THREE.LatheGeometry([[.018, 0], [.030, .012], [.062, .070], [.070, .098], [.064, .098], [.026, .022], [.001, .014]].map(([r, y]) => new THREE.Vector2(r, y)), 32), gm, .418, .765, 0); bw.rotation.z = -.72;
  // the foot of water: a still, clear level that catches the light
  add(new THREE.CircleGeometry(.352, 48), roomShader(new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false, side: THREE.DoubleSide }), 'water', { frag: `outgoingLight = min(seen(.02), vec3(1.)) * fres(.03) + vec3(.030, .016, .006) * uDim; diffuseColor.a = .30;` }), 0, .27, 0, 4).rotation.x = -Math.PI / 2;
  const brass = new THREE.MeshStandardMaterial({ color: '#b98a3c', roughness: .3, metalness: 1, envMap: w.caseEnv, envMapIntensity: .8 }); for (const [y, r] of [[.93, .083], [2.88, .054], [3.655, .094]]) { const o = add(new THREE.TorusGeometry(r, .006, 8, 56), brass, 0, y, 0, 6); o.rotation.x = Math.PI / 2; }
  return g;
}

/* one thin line of smoke: two threads that rise together, part, and lose themselves */
export function smokeLine(w, root, p, tall = 1.15) {
  const S = roomU(), g = new THREE.PlaneGeometry(.62, tall, 1, 1); g.translate(0, tall / 2, 0);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: w.shared.uTime, uP: { value: p.clone() }, uTV: S.uTV, uDim: S.uDim }, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: 'uniform vec3 uP; varying vec2 vQ; void main() { vQ = position.xy; vec3 s = normalize(cross(vec3(0., 1., 0.), cameraPosition - uP)); gl_Position = projectionMatrix * viewMatrix * vec4(uP + s * position.x + vec3(0., position.y, 0.), 1.); }',
    fragmentShader: `varying vec2 vQ; uniform float uTime, uDim; uniform vec3 uTV; float h(float p) { return fract(sin(p * 127.1) * 43758.5453); } float n(float p) { float i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(h(i), h(i + 1.), f) - .5; }
      void main() { float y = vQ.y / ${tall.toFixed(2)}, t = uTime; float al = 0.;
        for (int i = 0; i < 2; i++) { float s = float(i) * 37.3, k = y * y * (3. - 2. * y); float x = (n(y * 3.1 - t * .42 + s) * .30 + n(y * 7.7 - t * .95 + s * 1.7) * .11) * k + (float(i) - .5) * .05 * smoothstep(.15, .7, y); float w_ = .0022 + .030 * y * y + .010 * y * abs(n(y * 5. - t * .6 + s)); float d = (vQ.x - x) / w_;
          float body = exp(-d * d * .8), rim = exp(-(abs(d) - 1.1) * (abs(d) - 1.1) * 3.); al += (body * .55 + rim * .45 * smoothstep(.12, .5, y)) * mix(.42, .13, smoothstep(0., .8, y)) * (.65 + .7 * (n(y * 9. - t * 1.2 + s) + .5)); }
        al *= smoothstep(0., .015, y) * smoothstep(1., .38, y) * smoothstep(.31, .2, abs(vQ.x)); vec3 c = (vec3(.42, .34, .28) * uDim + uTV * .7) * al; gl_FragColor = vec4(c * .55, al * .35); }` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.raycast = () => {}; o.renderOrder = 9; o.userData.keep = true; root.add(o); return o;
}

/* his own work on the walls: the four album covers he designed, each with its record half out, on the ledges behind the decks (one draw); three drawings of his castle, from his own model, in the frames (one draw) */
export async function onTheWalls(w, root, decks) {
  { const g = new THREE.PlaneGeometry(1, 1), at = decks.wall || [], n = at.length * 2, cell = new Float32Array(n), big = new Float32Array(n), M = new THREE.Matrix4(), t = THREE.MathUtils.degToRad(9), X = V(0, 0, 1), Y = V(Math.sin(t), Math.cos(t), 0), Z = V(-Math.cos(t), Math.sin(t), 0);   // (they lean back against the panel; the picture's right is the room's +z)
    const m = roomShader(new THREE.MeshBasicMaterial({ map: decks.sheet, transparent: true }), 'ledge', { vars: `${TRUE_COLOUR} varying vec2 vQ; varying float vDisc; varying vec3 vMid;`, vdecl: ' attribute float aCell, aDisc;', vert: ' vQ = uv; vDisc = aDisc; vMid = (modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.)).xyz; vMapUv = (vec2(mod(aCell, 3.), ' + ((decks.rows || 4) - 1) + '. - floor(aCell / 3.)) + clamp(uv, .002, .998)) / vec2(3., ' + (decks.rows || 4) + '.);',
      frag: `vec3 n = normalize(vNW); vec2 q = vQ - .5; float r = length(q) * 2., lamp = mix(.74, 1.16, smoothstep(-.18, .20, vRW.y - vMid.y)); vec3 warm = mix(vec3(1., .86, .68), vec3(1.), .62);
        if (vDisc > .5) { float a = atan(q.y, q.x), th = a - 1.9; vec3 c = diffuseColor.rgb * warm * lamp * .55; float face = smoothstep(.36, .39, r) * smoothstep(.99, .96, r); c += vec3(1., .74, .48) * .11 * lamp * face * (pow(abs(cos(th)), 60.) + .5 * pow(abs(cos(th - .5)), 90.)) * (.7 + .3 * sin(r * 260.)); outgoingLight = c * (.3 + .7 * uDim); diffuseColor.a = smoothstep(1., 1. - 2. * fwidth(r), r); }
        else outgoingLight = trueColour(min(diffuseColor.rgb * lamp, vec3(1.)) * .95) * warm * (.35 + .65 * uDim) + diffuseColor.rgb * roomE(n) * .35;` });
    const im = new THREE.InstancedMesh(g, m, n), spots = [[-.53, .932], [.37, .932], [-.53, 1.582], [.37, 1.582]]; g.setAttribute('aCell', new THREE.InstancedBufferAttribute(cell, 1)); g.setAttribute('aDisc', new THREE.InstancedBufferAttribute(big, 1));
    at.forEach((a, k) => { const [lx, lz] = spots[(k + 2) % 4], put = (i, s, dz, dy, out) => { M.makeBasis(X.clone().multiplyScalar(s), Y.clone().multiplyScalar(s), Z.clone().multiplyScalar(s)); M.setPosition(7.82 - out, lz + .158 + dy, 17.55 + lx + dz); im.setMatrixAt(i, M); }; cell[k] = a.disc; big[k] = 1; put(k, .302, .165, -.003, -.010); cell[at.length + k] = a.cover; put(at.length + k, .315, 0, 0, .0035); });
    im.frustumCulled = false; im.raycast = () => {}; im.renderOrder = 1; im.userData.keep = true; im.name = 'lounge_covers'; root.add(im); }
  await new Promise(res => { const t = w.loader.load('assets/lounge/drawings.jpg', res, undefined, () => res()); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const W = .908, HH = 1.208, gs = [22.75, 24.15, 25.55].map((z, k) => { const g = new THREE.PlaneGeometry(W, HH), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, (k + uv.getX(i)) / 3); return g.rotateY(-Math.PI / 2).translate(7.9425, 2.52, z); });
    const o = mesh(mergeGeometries(gs), roomShader(new THREE.MeshBasicMaterial({ map: t }), 'drawings', { frag: `float v = clamp((vRW.y - 1.916) / 1.208, 0., 1.), u = abs(fract((vRW.z - 22.05) / 1.4) - .5) * 2.8 / .908; outgoingLight = diffuseColor.rgb * vec3(1., .85, .655) * (mix(.36, .92, pow(v, 1.4)) * (1. - .22 * u * u) * uDim + .0) + diffuseColor.rgb * roomE(normalize(vNW)) * .35;` })); o.name = 'lounge_drawings'; root.add(o); });
}

/* his Kazaar bottles in the lit stone arch and one on the counter: the same bottle and label as everywhere, with fewer sides (they stand eight metres away) */
export function kazaars(w, root, kazaar) {
  const list = []; for (const y of [1.55, 2.15, 2.75]) for (let k = -2; k <= 2; k++) list.push([-7.825, y, 26.5 + k * .4, Math.PI / 2 + Math.sin(k * 5 + y * 9) * .10]); list.push([-6.14, 1.089, 27.32, Math.PI / 2 - .42]);
  kazaar.updateMatrixWorld(true); const box = new THREE.Box3().setFromObject(kazaar), s = .306 / (box.max.y - box.min.y), inv = kazaar.matrixWorld.clone().invert(), M = new THREE.Matrix4(), T = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = V(0, 1, 0), out = [];
  kazaar.traverse(o => { if (!o.isMesh || o.material.visible === false) return; const P = o.geometry.parameters, t = o.geometry.type; let g = o.geometry;
    if (t === 'LatheGeometry') g = new THREE.LatheGeometry(P.points, 22); else if (t === 'CylinderGeometry') g = new THREE.CylinderGeometry(P.radiusTop, P.radiusBottom, P.height, 26, 1, P.openEnded);
    const m = o.material.clone(); m.fog = false; if (m.isMeshStandardMaterial) { m.envMapIntensity = .16; m.color.multiply(new THREE.Color().setRGB(.62, .44, .28)); if (m.map) { m.emissive = new THREE.Color().setRGB(1, .80, .60); m.emissiveMap = m.map; m.emissiveIntensity = .22; } } const local = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld), im = new THREE.InstancedMesh(g, m, list.length);
    list.forEach(([x, y, z, ry], i) => { Q.setFromAxisAngle(Y, ry); T.compose(V(x, y - box.min.y * s, z), Q, V(s, s, s)); im.setMatrixAt(i, M.multiplyMatrices(T, local)); }); im.raycast = () => {}; im.computeBoundingSphere(); root.add(im); out.push(im); });
  return out;
}
