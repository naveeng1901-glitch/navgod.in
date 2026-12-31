/* (2026-12-20, rebuilt 2026-12-26) After Hours, real: how every surface of the room answers the light that moves (the screen, the fire, the low lamp and the
   dancers' shadows, the mirror ball, the beams: lounge-light.js) on top of the light that stands still, which was baked in Blender (tools/lounge).
   Polished surfaces mirror the live screen and fire, and everything else from one small picture of the room. No lights are added to the museum and no second
   view of the room is drawn. Reads fine.js: the lighter version takes fewer samples. */
import * as THREE from 'three';
import { DEVICE } from './device.js';
import { fine } from './fine.js';
import { ROOM_LIGHT, AT_POINTS, roomLight } from './lounge-light.js';

let S = null, FEW = false;   // FEW: phones and built-in graphics
export const roomU = () => S;
/* baked light is stored as s = 2c / (1 + 1.5c): fine steps in the dark, glints up to 2 kept */
const PARS = ROOM_LIGHT + `
  varying vec3 vNW; uniform sampler2D uRoomP, uPicS; uniform float uDim, uBeat;
  vec3 openL(vec3 s) { s = min(s, vec3(1.)); return s / (2. - 1.5 * s); }
    // what lies in direction r from p, read from one picture of the room taken at its middle and slid to where things really stand
  vec3 roomPic(vec3 p, vec3 r, float rough) { vec3 m = max((vec3(-8., 0., 14.98) - p) / r, (vec3(8., 6.45, 30.53) - p) / r); vec3 q = normalize(p + r * min(m.x, min(m.y, m.z)) - vec3(0., 1.75, 23.4));
    return openL(textureLod(uRoomP, vec2(atan(q.z, q.x) * .1591549 + .5, asin(clamp(q.y, -1., 1.)) * .3183099 + .5), log2(float(textureSize(uRoomP, 0).x) * .159 * rough + 1.)).rgb); }
  // what lies in any direction: the screen and the fire live, the rest from that picture
  vec3 around(vec3 p, vec3 r, float rough) { vec3 c = roomPic(p, r, rough) * uDim;
    if (r.z > .02) { float d = (uTZ - p.z) / r.z; vec2 h = p.xy + r.xy * d; float b = rough * d;
      vec2 u = vec2(.5 - h.x / 4., (h.y - 2.55) / 2.25 + .5), w = b / vec2(4., 2.25), e = smoothstep(-w, w, u) * smoothstep(-w, w, 1. - u); float in_ = e.x * e.y;
      if (in_ > .001) { float l = log2(max(w.x * 150., 1.)); vec2 o = .5 * exp2(l) / vec2(128., 72.); u = clamp(u, o, 1. - o); c = mix(c, (textureLod(uPicS, u + o, l).rgb + textureLod(uPicS, u - o, l).rgb + textureLod(uPicS, u + vec2(o.x, -o.y), l).rgb + textureLod(uPicS, u + vec2(-o.x, o.y), l).rgb) * .25, in_ * uOn); }
      d = (uFZ - p.z) / r.z; if (d > 0.) { h = p.xy + r.xy * d; b = rough * d + .03; float m = smoothstep(1.78 + b, 1.78 - b, abs(h.x)) * smoothstep(.12 - b, .12 + b, h.y) * smoothstep(.50 + b, .30 - b, h.y); c += vec3(1., .36, .07) * m * uFI * 2.6; } }
    return c; }
  vec3 seen(float rough) { vec3 v = normalize(vRW - cameraPosition); return around(vRW, vec3(v.x, abs(v.y), v.z), rough); }   // what a polished level surface mirrors
  float fres(float f0) { float c = clamp(normalize(cameraPosition - vRW).y, 0., 1.); return f0 + (1. - f0) * pow(1. - c, 5.); }`;
const VERT = (s, vars = '', vert = '') => s.replace('#include <common>', '#include <common>\nvarying vec3 vRW, vNW; ' + vars).replace('#include <project_vertex>', `#include <project_vertex>
 vec4 rq = vec4(transformed, 1.); vec3 rn_ = normal;
#ifdef USE_INSTANCING
 rq = instanceMatrix * rq; rn_ = mat3(instanceMatrix) * rn_;
#endif
 vRW = (modelMatrix * rq).xyz; vNW = mat3(modelMatrix) * rn_; ${vert}`);

/* one of the room's own surfaces: a plain material whose colour is worked out by `frag` (it may set outgoingLight) */
export function roomShader(m, key, { uniforms = {}, vars = '', vert = '', vdecl = '', pars = '', frag }) {
  m.fog = false; m.onBeforeCompile = sh => { Object.assign(sh.uniforms, S, uniforms); sh.vertexShader = VERT(sh.vertexShader, vars + vdecl, vert); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + PARS + vars + pars).replace('#include <opaque_fragment>', frag + '\n#include <opaque_fragment>'); };
  m.customProgramCacheKey = () => 'lounge-' + key; return m;
}
/* a piece whose light was baked: opened up, turned down with the room, and answering what moves */
/* calm: [from, how much]: level surfaces under a lamp are held back above that brightness, so no pool of light turns white */
export function lit(m, { gloss = 0, rough = .03, f0 = .05, still = false, calm = null, tone = '' } = {}) {
  const pt = FEW && !still;   // (the moving light worked out per corner of the model: these pieces are dense enough, and it is most of their cost)
  return roomShader(m, `lit${pt}${gloss}${rough}${f0}${still}${calm || ''}${tone.length}`, { ...(pt ? { vars: 'varying vec3 vMove; ', vdecl: AT_POINTS, vert: ' vMove = roomE(normalize(vNW));' } : {}), frag: `vec3 base = openL(diffuseColor.rgb), nW = normalize(vNW); if (!gl_FrontFacing) nW = -nW; ${calm ? `if (nW.y > .7) base /= 1. + max(0., dot(base, vec3(.3, .55, .15)) - ${calm[0].toFixed(3)}) * ${calm[1].toFixed(2)};` : ''} ${tone} ${still ? 'outgoingLight = base * mix(uDim, 1., .35) * (1. + .14 * uBeat);' : 'float lu = dot(base, vec3(.3, .55, .15)); outgoingLight = base * uDim + min(base * min(5., .20 / (lu + .012)), vec3(.45)) * ' + (pt ? 'vMove' : 'roomE(nW)') + ';'}
    ${gloss ? `if (nW.y > .9) outgoingLight += min(seen(${rough.toFixed(3)}), vec3(2.)) * fres(${f0.toFixed(3)}) * ${gloss.toFixed(2)};` : ''}` });
}

/* m: any other material of the lounge (what lies on the table). gloss: how strongly it mirrors (0 = only lit). */
export function answers(m, { gloss = 0, rough = .05, f0 = .04 } = {}) {
  const basic = m.isMeshBasicMaterial, g = gloss.toFixed(3), mir = k => gloss ? `${k} += min(seen(${rough.toFixed(3)}), vec3(2.)) * fres(${f0.toFixed(3)}) * ${g};` : '';
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, S); sh.vertexShader = VERT(sh.vertexShader); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + PARS);
    sh.fragmentShader = basic ? sh.fragmentShader.replace('#include <opaque_fragment>', `vec3 nW = normalize(vNW); if (!gl_FrontFacing) nW = -nW;\n outgoingLight += max(diffuseColor.rgb, vec3(.008)) * roomE(nW);\n ${mir('outgoingLight')}\n#include <opaque_fragment>`)
      : sh.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n reflectedLight.directDiffuse += material.diffuseColor * roomE(inverseTransformDirection(normal, viewMatrix)); ${mir('reflectedLight.directSpecular')}`); };
  m.customProgramCacheKey = () => `lounge${basic ? 'b' : 's'}${g}${rough}${f0}`; return m;
}

export function loungeReal(world, tv, { TZ, FZ }) {
  FEW = DEVICE.mobile || world.gpu.tier === 'low'; const L = roomLight(), dark = new THREE.DataTexture(new Uint8Array([10, 6, 4, 255]), 1, 1); dark.needsUpdate = true;
  // the picture on the screen, small and soft (128 x 72 and its smaller steps): what the floor, the table and the glasses mirror. Drawn every other frame; no grain, and cheaper than reading the video itself
  const soft = new THREE.WebGLRenderTarget(128, 72, { type: THREE.HalfFloatType, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, depthBuffer: false });
  const u = S = { ...L.u, uTV: { value: new THREE.Color(0, 0, 0) }, uFI: { value: 0 }, uOn: { value: 0 }, uFine: fine(world), uTZ: { value: TZ }, uFZ: { value: FZ }, uPic: { value: tv.tex }, uPicS: { value: soft.texture }, uRoomP: { value: dark }, uDim: { value: 1 }, uBeat: { value: 0 } };
  const cam = new THREE.Camera(), sc = new THREE.Scene(), lin = { value: 0 }, q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { uPic: u.uPic, uLin: lin }, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: 'varying vec2 vUv; uniform sampler2D uPic; uniform float uLin; void main() { vec3 s = vec3(0.); for (int i = 0; i < 9; i++) { vec3 c = texture2D(uPic, vUv + (vec2(float(i % 3), float(i / 3)) - 1.) / 3. / vec2(128., 72.)).rgb; s += mix(pow(c, vec3(2.2)), c, uLin); } gl_FragColor = vec4(s / 9., 1.); }' })); q.frustumCulled = false; sc.add(q);
  const dim = new THREE.Color(); let odd = 0;
  const copy = () => { const r = world.renderer, t = r.getRenderTarget(), a = r.autoClear; lin.value = u.uPic.value === tv.tex ? 0 : 1; r.autoClear = false; r.setRenderTarget(soft); r.render(sc, cam); r.setRenderTarget(t); r.autoClear = a; };
  const ready = async () => { const r = world.renderer, t = r.getRenderTarget(); r.setRenderTarget(soft); const p = r.compileAsync(sc, cam); r.setRenderTarget(t); await p; };
  return { U: u, L, copy, ready, tick(dt, boost) { const on = tv.screen.material.color.r; u.uOn.value = on; if (on > .01 && (odd ^= 1)) copy(); dim.copy(tv.col).multiplyScalar(.62 * on); u.uTV.value.lerp(dim, 1 - Math.exp(-dt * 3)); u.uFI.value = .2 + .22 * boost; } };
}

/* clear glass: nothing of its own colour over what stands behind it, only what it reflects */
export function clearGlass(m, tint, opacity, env, roughness = .04) { m.color.set(tint); m.opacity = opacity; m.roughness = roughness; m.envMapIntensity = env; m.blending = THREE.CustomBlending; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; return m; }

/* crumbs by the burger, ash by the tray, drops on the two glasses: three draws */
export function livedIn(world, root, X, Y, Z, glasses) {
  let sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, env = world.caseEnv, few = DEVICE.mobile ? .6 : 1;
  const put = (geo, mat, list, ro = 0) => { const m = new THREE.InstancedMesh(geo, mat, list.length), O = new THREE.Object3D(); list.forEach((p, i) => { O.position.set(p[0], p[1], p[2]); O.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6); O.scale.setScalar(p[3]); if (p[4]) { O.rotation.set(0, rnd() * 6, 0); O.scale.y *= p[4]; } O.updateMatrix(); m.setMatrixAt(i, O.matrix); }); m.renderOrder = ro; m.raycast = () => {}; root.add(m); return m; };
  const std = o => new THREE.MeshStandardMaterial({ envMap: env, envMapIntensity: .25, ...o }), N = n => Math.round(n * few);
  const a = put(new THREE.IcosahedronGeometry(.0019, 0), std({ color: '#b98a4e', roughness: .9 }), Array.from({ length: N(34) }, () => { const t = rnd() * 6.28, r = .12 + Math.pow(rnd(), 1.6) * .1; return [X - .34 + Math.cos(t) * r, Y + .0012, Z + .15 + Math.sin(t) * r * .9, .4 + rnd()]; }));
  const b = put(new THREE.IcosahedronGeometry(.0017, 0), std({ color: '#8b8580', roughness: 1 }), Array.from({ length: N(22) }, () => { const t = rnd() * 6.28, r = .1 + Math.pow(rnd(), 2) * .07; return [X - .33 + Math.cos(t) * r, Y + .0008, Z - .12 + Math.sin(t) * r, .35 + rnd() * .9, .4]; }));
  const drops = []; for (const [gx, gz] of glasses) for (let i = 0; i < N(60); i++) { const t = rnd() * 6.28, y = .018 + Math.pow(rnd(), .8) * .085, r = (.0405 + .041 * y) * 1.12 + .0004; drops.push([X + gx + Math.cos(t) * r, Y + y, Z + gz + Math.sin(t) * r, .3 + Math.pow(rnd(), 4) * .95, 1.25]); }
  const c = put(new THREE.SphereGeometry(.00125, 8, 6), Object.assign(clearGlass(std({ transparent: true, depthWrite: false }), '#0a0b0c', .16, .9, .05)), drops, 8);
  return [a, b, c];
}
