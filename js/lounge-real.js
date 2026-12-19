/* (2026-12-20) After Hours, real: the screen and the fire light the walls, floor, rug, sofa and table; the polished floor and the marble table mirror them;
   clear glass; crumbs, ash and drops. No lights and no second view of the room: the screen, the fire and the lit bar are simple rectangles, so each
   surface works out by itself what it would see of them (a few samples). Reads fine.js: the lighter version takes fewer samples. */
import * as THREE from 'three';
import { DEVICE } from './device.js';
import { fine } from './fine.js';

let S = null;
const PARS = `varying vec3 vRW; uniform vec3 uTV; uniform float uFI, uOn, uFine, uTZ, uFZ; uniform sampler2D uPic;
  vec3 roomE(vec3 n) { vec3 e = vec3(0.); int k = uFine > .5 ? 4 : 2;
    for (int i = 0; i < 4; i++) { if (i >= k) break; vec3 q = vec3(i == 0 || i == 2 ? -1.1 : 1.1, k == 2 ? 2.55 : i < 2 ? 2.0 : 3.1, uTZ), d = q - vRW; float r2 = max(dot(d, d), .25); d /= sqrt(r2); e += uTV * max(dot(n, d), 0.) * max(d.z, 0.) * 9. / float(k) / r2; }
    for (int i = 0; i < 3; i++) { vec3 q = vec3(float(i - 1) * 1.2, .26, uFZ), d = q - vRW; float r2 = max(dot(d, d), .12); d /= sqrt(r2); e += vec3(1., .34, .08) * uFI * max(dot(n, d), 0.) * (.25 + .75 * max(d.z, 0.)) / r2; } return e; }
  float rn(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
  // what a polished level surface sees of the screen, the fire and the bar: the sight line is bounced up and cut with each one's plane
  vec3 seen(float rough) { vec3 v = normalize(vRW - cameraPosition), r = vec3(v.x, abs(v.y), v.z); vec3 c = vec3(0.);
    if (r.z > .02) { float d = (uTZ - vRW.z) / r.z; vec2 h = vRW.xy + r.xy * d; float b = rough * d; int k = uFine > .5 ? 9 : 4; float a0 = rn(gl_FragCoord.xy) * 6.2832;
      vec2 u = vec2(.5 - h.x / 4., (h.y - 2.55) / 2.25 + .5); vec2 w = b / vec2(4., 2.25);
      vec2 e = smoothstep(-w, w, u) * smoothstep(-w, w, 1. - u); float in_ = e.x * e.y;
      if (in_ > .001) { vec3 s = vec3(0.); for (int i = 0; i < 9; i++) { if (i >= k) break; float a = a0 + float(i) * 2.39996, q = sqrt((float(i) + .5) / float(k)); s += pow(texture2D(uPic, clamp(u + vec2(cos(a), sin(a) * 1.6) * q * w, .01, .99)).rgb, vec3(2.2)); } c += s / float(k) * in_ * uOn; }
      d = (uFZ - vRW.z) / r.z; if (d > 0.) { h = vRW.xy + r.xy * d; b = rough * d + .03; float m = smoothstep(1.85 + b, 1.85 - b, abs(h.x)) * smoothstep(.05 - b, .05 + b, h.y) * smoothstep(.36 + b, .2 - b, h.y); c += vec3(1., .36, .07) * m * uFI * 2.6; } }
    if (r.x < -.02) { float d = (-7.8 - vRW.x) / r.x; vec2 h = vRW.zy + r.zy * d; float b = rough * d + .05; c += vec3(.55, .26, .08) * smoothstep(22.5 - b, 22.5 + b, h.x) * smoothstep(30.4 + b, 30.4 - b, h.x) * smoothstep(1. - b, 1. + b, h.y) * .55; }
    return c; }
  float fres(float f0) { float c = clamp(normalize(cameraPosition - vRW).y, 0., 1.); return f0 + (1. - f0) * pow(1. - c, 5.); }`;
const VERT = s => s.replace('#include <common>', '#include <common>\nvarying vec3 vRW;').replace('#include <project_vertex>', '#include <project_vertex>\n vec4 rq = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\n rq = instanceMatrix * rq;\n#endif\n vRW = (modelMatrix * rq).xyz;');

/* m: a material of the lounge. gloss: how strongly it mirrors (0 = only lit). */
export function answers(m, { gloss = 0, rough = .05, f0 = .04 } = {}) {
  const basic = m.isMeshBasicMaterial, g = gloss.toFixed(3), mir = k => gloss ? `float wear = clamp(dot(diffuseColor.rgb, vec3(6.)), .35, 1.25); ${k} += min(seen(${rough.toFixed(3)} * (1.5 - .5 * wear)), vec3(2.)) * fres(${f0.toFixed(3)}) * ${g} * wear;` : '';
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, S); sh.vertexShader = VERT(sh.vertexShader); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + PARS);
    sh.fragmentShader = basic ? sh.fragmentShader.replace('#include <opaque_fragment>', `vec3 nW = normalize(cross(dFdx(vRW), dFdy(vRW))); if (dot(nW, cameraPosition - vRW) < 0.) nW = -nW;\n outgoingLight += max(diffuseColor.rgb, vec3(.008)) * roomE(nW);\n ${mir('outgoingLight')}\n#include <opaque_fragment>`)
      : sh.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n reflectedLight.directDiffuse += material.diffuseColor * roomE(inverseTransformDirection(normal, viewMatrix)); ${mir('reflectedLight.directSpecular')}`); };
  m.customProgramCacheKey = () => `lounge${basic ? 'b' : 's'}${g}${rough}${f0}`; return m;
}

export function loungeReal(world, tv, { TZ, FZ }) {
  const u = S = { uTV: { value: new THREE.Color(0, 0, 0) }, uFI: { value: 0 }, uOn: { value: 0 }, uFine: fine(world), uTZ: { value: TZ }, uFZ: { value: FZ }, uPic: { value: tv.tex } };
  const dim = new THREE.Color();
  return { U: u, tick(dt, boost) { const on = tv.screen.material.color.r; u.uOn.value = on; dim.copy(tv.col).multiplyScalar(.62 * on); u.uTV.value.lerp(dim, 1 - Math.exp(-dt * 3)); u.uFI.value = .2 + .22 * boost; } };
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
  const drops = []; for (const [gx, gz] of glasses) for (let i = 0; i < N(60); i++) { const t = rnd() * 6.28, y = .018 + Math.pow(rnd(), .8) * .085, k = (y - .005) / .112, r = (.042 + .0008 * k) * 1.15 + .0004; drops.push([X + gx + Math.cos(t) * r, Y + y, Z + gz + Math.sin(t) * r, .3 + Math.pow(rnd(), 4) * .95, 1.25]); }
  const c = put(new THREE.SphereGeometry(.00125, 8, 6), Object.assign(clearGlass(std({ transparent: true, depthWrite: false }), '#0a0b0c', .16, .9, .05)), drops, 8);
  return [a, b, c];
}
