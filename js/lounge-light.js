/* (2026-12-26) The light that moves in After Hours, written once and used by every surface and every person in the room:
   the screen and the fire, the low lamp in the DJ corner whose light carries the dancers' shadows across the room, the mirror ball's spots, the slow beams over the floor.
   None of these is a real light, so nothing is added to the museum's other rooms and no shader has to be rebuilt when one changes. */
import * as THREE from 'three';
import { DEVICE } from './device.js';

export const LAMP = new THREE.Vector3(7.35, .66, 20.9), BALL = new THREE.Vector3(-2.3, 4.15, 20.9), BALL_R = .36;
export const BEAMS = 4;

/* varying vRW: where this point is in the room. FIGURE: a person (their own shadow is left out). PER_POINT: worked out at each corner of a model instead of each dot on the screen (weak graphics chips); the mirror ball's spots are too small for that */
export const ROOM_LIGHT = `varying vec3 vRW; uniform vec3 uTV; uniform float uFI, uOn, uFine, uTZ, uFZ; uniform sampler2D uPic, uShade; uniform mat4 uShadeM; uniform vec3 uLamp, uLampC, uBall, uSpotC, uBeamP[${BEAMS}], uBeamD[${BEAMS}], uBeamC; uniform float uSpin, uBeamW;
  // the mirror ball: which little mirror sends the light of a ceiling lamp to this point, and how squarely
  float mirror(vec3 d, vec3 l) { vec3 n = normalize(d + l); float c = cos(uSpin), s = sin(uSpin); n = vec3(c * n.x + s * n.z, n.y, c * n.z - s * n.x); float la = asin(clamp(n.y, -1., 1.)) * 7.0, r = floor(la) + .5, k = max(floor(cos(r / 7.0) * 44. + .5), 3.), lo = (atan(n.z, n.x) / 6.28318 + .5) * k; vec2 e = vec2((fract(lo) - .5) * 6.28318 / k * cos(r / 7.0), (la - r) / 7.0); float h = fract(sin(dot(vec2(floor(lo), r), vec2(12.9898, 78.233))) * 43758.5453); return smoothstep(.0215, .009, length(e)) * step(.50, h) * (.35 + .65 * h) * smoothstep(.22, .60, dot(n, l)); }
  float shade(vec3 p, float blur) {
#ifdef FIGURE
    return 0.;
#else
    vec4 q = uShadeM * vec4(p, 1.); if (q.w < .3) return 0.; vec2 u = q.xy / q.w; vec2 e = smoothstep(vec2(0.), vec2(.03), u) * smoothstep(vec2(0.), vec2(.03), 1. - u); if (e.x * e.y <= 0.) return 0.;
    float s = 0., a0 = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.2832; int k = uFine > .5 ? 8 : 4; for (int i = 0; i < 8; i++) { if (i >= k) break; float a = a0 + float(i) * 2.39996, r = sqrt((float(i) + .5) / float(k)) * blur; s += texture2D(uShade, u + vec2(cos(a), sin(a) * 2.) * r).r; } return s / float(k) * e.x * e.y;
#endif
  }
  vec3 roomE(vec3 n) { vec3 e = vec3(0.); int k = uFine > .5 ? 4 : 2;
    for (int i = 0; i < 4; i++) { if (i >= k) break; vec3 q = vec3(i == 0 || i == 2 ? -1.1 : 1.1, k == 2 ? 2.55 : i < 2 ? 2.0 : 3.1, uTZ), d = q - vRW; float r2 = max(dot(d, d), .25); d /= sqrt(r2); e += uTV * max(dot(n, d), 0.) * max(d.z, 0.) * 9. / float(k) / r2; }
    for (int i = 0; i < 3; i++) { vec3 q = vec3(float(i - 1) * 1.2, .26, uFZ), d = q - vRW; float r2 = max(dot(d, d), .12); d /= sqrt(r2); e += vec3(1., .34, .08) * uFI * max(dot(n, d), 0.) * (.25 + .75 * max(d.z, 0.)) / r2; }
    // the low lamp: warm, thrown across the floor to the long wall
    { vec3 d = uLamp - vRW; float r2 = max(dot(d, d), .3); d /= sqrt(r2); float a = max(dot(n, d), 0.) * smoothstep(.74, .95, dot(-d, normalize(vec3(-1., .10, -.17)))) / (1. + r2 * .008) * (vRW.x < -7.7 ? 7.5 : 1.); if (a > .002) e += uLampC * a * (1. - .94 * shade(vRW, .0012 + .00024 * sqrt(r2))); }
    // the mirror ball
#ifndef PER_POINT
    if (uSpotC.r > .001) { vec3 d = vRW - uBall; float r = length(d); d /= r; float a = max(dot(n, -d), 0.); if (a > .01) { float m = mirror(d, normalize(vec3(.62, .55, -.56))); if (uFine > .5) m += .8 * mirror(d, normalize(vec3(-.58, .60, .55))); e += uSpotC * m * a / (1. + r * r * .035); } }
#endif
    // the slow beams
    for (int i = 0; i < ${BEAMS}; i++) { if (i >= k) break; vec3 d = vRW - uBeamP[i]; float t = dot(d, uBeamD[i]), r = length(d - uBeamD[i] * t) / max(t * uBeamW, .05); e += uBeamC * exp(-r * r * 2.2) * max(dot(n, -uBeamD[i]), 0.) * step(0., t); }
    return e; }
  // what never changes, for the people only (the room itself has it baked in): the bar, the lit records behind the decks, the castle's lamps
  vec3 fixedE(vec3 n) { vec3 e = vec3(0.), d; float r2;
    d = vec3(-7.3, 2.5, clamp(vRW.z, 23., 30.)) - vRW; r2 = max(dot(d, d), .4); d /= sqrt(r2); e += vec3(1., .52, .18) * 2.6 * max(dot(n, d), 0.) / (1. + r2 * .9);
    d = vec3(7.4, 2.5, clamp(vRW.z, 16., 19.6)) - vRW; r2 = max(dot(d, d), .4); d /= sqrt(r2); e += vec3(1., .60, .28) * 1.5 * max(dot(n, d), 0.) / (1. + r2 * .9);
    d = vec3(clamp(vRW.x, -6., 6.), 5.9, clamp(vRW.z, 16., 29.)) - vRW; r2 = dot(d, d); d /= sqrt(r2); e += vec3(1., .56, .26) * .11 * max(dot(n, d), 0.);
    d = vec3(0., 3.2, 14.6) - vRW; r2 = max(dot(d, d), .4); d /= sqrt(r2); e += vec3(1., .86, .70) * .9 * max(dot(n, d), 0.) / (1. + r2 * .9);
    return e; }`;

export const AT_POINTS = '\n#define FIGURE\n#define PER_POINT\n' + ROOM_LIGHT.replace('varying vec3 vRW;', '');

/* the values behind it; every lounge material shares these same objects */
export function roomLight() {
  const black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); black.needsUpdate = true; const V = (x, y, z) => ({ value: new THREE.Vector3(x, y, z) }), C = () => ({ value: new THREE.Color(0, 0, 0) });
  const u = { uShade: { value: black }, uShadeM: { value: new THREE.Matrix4() }, uLamp: { value: LAMP }, uLampC: C(), uBall: { value: BALL }, uSpotC: C(), uSpin: { value: 0 }, uBeamP: { value: Array.from({ length: BEAMS }, () => new THREE.Vector3()) }, uBeamD: { value: Array.from({ length: BEAMS }, () => new THREE.Vector3(0, -1, 0)) }, uBeamC: C(), uBeamW: { value: .095 } };
  // the lamp's own view of the dancers (one small picture, half that on phones)
  const w = DEVICE.mobile ? 384 : 768, cam = new THREE.PerspectiveCamera(46, 2, .8, 18); cam.position.copy(LAMP); cam.lookAt(-7.9, 2.35, 18.2); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
  const target = new THREE.WebGLRenderTarget(w, w / 2, { format: THREE.RedFormat, type: THREE.UnsignedByteType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false });
  u.uShade.value = target.texture; u.uShadeM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse); return { u, cam, target };
}
