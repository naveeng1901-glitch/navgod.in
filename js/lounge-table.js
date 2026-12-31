/* (2026-12-26) On the low table in After Hours: two crystal tumblers of gin. Cut glass with a thick foot, a clear drink that turns the room upside down behind it, ice, a wheel of lime.
   The light that comes through them is the room's own (the live screen, the fire, the lit bar), bent the way thick glass bends it. Three draws for both, no second view of the room. */
import * as THREE from 'three';
import { DEVICE } from './device.js';
import { roomShader } from './lounge-real.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const LIQUID = .054;
/* p: a point on or in the glass, looking along r. The table under it counts too: pale marble in a pool of warm light */
const LOOK = `uniform vec4 uTab; vec3 through(vec3 p, vec3 r, float rough) { vec3 c = around(p, r, rough); if (r.y < -.01) { vec3 h = p + r * ((uTab.y - p.y) / r.y); vec2 q = abs(h.xz - uTab.xz) - vec2(.74, .35); if (max(q.x, q.y) < 0.) c = vec3(.085, .060, .040) * uDim * (.55 + .45 * smoothstep(.0, .10, length(h.xz - vCen.xz))); } return c; }`;
const over = m => { m.transparent = true; m.depthWrite = false; m.blending = THREE.CustomBlending; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; return m; };

export function tumblers(w, root, at, table) {
  const few = DEVICE.mobile || w.gpu.tier === 'low', seg = few ? 40 : 72, n = at.length, uTab = { value: new THREE.Vector4(table.x, table.y, table.z, 0) }, V2 = L => L.map(([r, y]) => new THREE.Vector2(r, y));
  const own = { uniforms: { uTab }, vars: ' varying vec3 vCen, vOwn; ', vert: ' vCen = (modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.)).xyz; vOwn = position;' };
  const body = new THREE.LatheGeometry(V2([[.0001, 0], [.036, 0], [.0393, .0016], [.0405, .006], [.0425, .054], [.0445, .096], [.0444, .0982], [.0437, .0990], [.0430, .0982], [.0426, .096], [.0406, .054], [.0390, .0190], [.0372, .0160], [.0001, .0150]]), seg);
  const glass = over(roomShader(new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide }), 'crystal', { ...own, pars: LOOK, frag: `
    vec3 n = normalize(vNW), v = normalize(cameraPosition - vRW); if (!gl_FrontFacing) n = -n; vec3 d = vRW - vCen; float y = vOwn.y, an = atan(vOwn.z, vOwn.x), wall = 1. - smoothstep(.55, .8, abs(n.y));
    float cut = wall * smoothstep(.0050, .0085, y) * smoothstep(.0600, .0555, y), f = fract(an / 6.2831853 * 16.) - .5; vec3 tg = normalize(vec3(-d.z, 0., d.x)); n = normalize(n - tg * f * 1.15 * cut);        // sixteen flat cuts round the lower half
    float c = clamp(dot(n, v), 0., 1.), s = sqrt(1. - c * c), F = .04 + .96 * pow(1. - c, 5.), full = smoothstep(${(LIQUID + .0008).toFixed(4)}, ${(LIQUID - .0008).toFixed(4)}, y); vec3 side = normalize(v * dot(n, v) - n + 1e-4);
    float turn = mix(.55 * pow(s, 6.), 2. * (asin(min(s, .999)) - asin(min(s, .999) / 1.36)), full); turn = mix(turn, .9 * s + .25, smoothstep(.0165, .0140, y));                                      // empty: only the edge bends the light; full of drink: a lens; the foot: solid glass
    vec3 b = normalize(-v * cos(turn) + side * sin(turn)), B = through(vRW, b, .02) * vec3(.93, .97, .95), A = through(vRW, reflect(-v, n), .02); float ridge = cut * smoothstep(.40, .49, abs(f));
    float la = dot(A, vec3(.3333)); A *= .16 + 2.1 * smoothstep(.10, .75, la);                                                                       // clear glass shows the room's lamps and little else
    float foot = smoothstep(.0172, .0130, y), edge = smoothstep(.70, .985, s), solid = clamp(.012 + .74 * edge + .07 * full + .04 * cut + .66 * foot, 0., .93), rim = smoothstep(.0952, .0984, y), lb = dot(B, vec3(.3333));
    B = mix(B, B / (1. + 1.6 * lb), foot); outgoingLight = B * (solid * (1. - .35 * foot) + full * .22 * smoothstep(.10, .60, lb)) * (1. - F) + A * min(F * 1.9 + .01, 1.) + (A * .8 + B + vec3(.040, .029, .019) * uDim) * (ridge * .15 + rim * .26 + foot * edge * .20); diffuseColor.a = clamp(solid * (1. - .20 * full) + F * .30 + rim * .16, 0., .95);` }));
  const surf = over(roomShader(new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide }), 'gin', { ...own, pars: LOOK, frag: `
    float r = length(vOwn.xz) / .0406; vec3 n = normalize(vec3(0., 1., 0.) - vec3(vOwn.x, 0., vOwn.z) / .0406 * smoothstep(.86, 1., r) * .9), v = normalize(cameraPosition - vRW); float F = .02 + .98 * pow(1. - clamp(abs(dot(n, v)), 0., 1.), 5.);
    outgoingLight = through(vRW, reflect(-v, n), .02) * min(F * 1.3 + .02, 1.) + vec3(.075, .062, .042) * uDim * smoothstep(.94, 1., r); diffuseColor.a = .06 + F * .6;` }));
  const cube = new RoundedBoxGeometry(.0245, .0245, .0245, few ? 2 : 3, .0045), ice = over(roomShader(new THREE.MeshBasicMaterial({ color: '#ffffff' }), 'ice', { ...own, pars: LOOK, frag: `
    vec3 n = normalize(vNW), v = normalize(cameraPosition - vRW), q = vOwn * 130.; n = normalize(n + .10 * vec3(sin(q.y * 1.7 + q.z), sin(q.z * 1.3 + q.x), sin(q.x * 1.9 + q.y))); float c = clamp(dot(n, v), 0., 1.), F = .03 + .97 * pow(1. - c, 5.), s = 1. - c;
    vec3 B = through(vRW, normalize(-v - n * .55 * s), .05), A = through(vRW, reflect(-v, n), .04); float mist = smoothstep(.010, .0, length(vOwn * vec3(1., 1., 1.) + .002 * sin(q.yzx * 2.))) * .22; float edge = smoothstep(.0085, .0122, max(max(min(abs(vOwn.x), abs(vOwn.y)), min(abs(vOwn.y), abs(vOwn.z))), min(abs(vOwn.x), abs(vOwn.z))));
    float la = dot(A, vec3(.3333)); A *= .3 + 1.8 * smoothstep(.10, .75, la); outgoingLight = B * (.16 + .40 * s * s) + A * F * 1.8 + (B * .8 + vec3(.115, .104, .088) * uDim) * (mist * 1.1 + .52 * edge); diffuseColor.a = .12 + .40 * s * s + .16 * edge + .3 * mist;` }));
  const T = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), O = new THREE.Object3D(), put = (g, m, count, ro, name) => { const im = new THREE.InstancedMesh(g, m, count); im.renderOrder = ro; im.raycast = () => {}; im.userData.keep = true; im.name = name; root.add(im); return im; };
  const disc = new THREE.CircleGeometry(.0404, seg); disc.rotateX(-Math.PI / 2); disc.translate(0, LIQUID, 0); const I = put(cube, ice, n * 3, 5, 'lounge_ice'), S = put(disc, surf, n, 6, 'lounge_gin'), G = put(body, glass, n, 7, 'lounge_crystal');
  at.forEach(([x, z, ry, k], i) => { T.compose(new THREE.Vector3(table.x + x, table.y + .0062, table.z + z), Q.setFromAxisAngle(Y, ry), new THREE.Vector3(k, k, k)); G.setMatrixAt(i, T); S.setMatrixAt(i, T);
    [[-.013, .0355, .008, .35, .6, .15], [.0135, .0385, -.004, -.25, 1.4, .30], [-.001, .0520, -.012, .55, .2, -.42]].forEach((p, j) => { O.position.set(p[0], p[1], p[2]); O.rotation.set(p[3], p[4] + i, p[5]); O.scale.setScalar(1 - j * .05); O.updateMatrix(); I.setMatrixAt(i * 3 + j, new THREE.Matrix4().multiplyMatrices(T, O.matrix)); }); });
  return [I, S, G];
}

/* a wheel of lime, drawn once: rind, pith, ten wedges */
export function limePicture() {
  const c = document.createElement('canvas'), R = c.width = c.height = 256, x = c.getContext('2d'), o = R / 2; x.fillStyle = '#5d8a22'; x.fillRect(0, 0, R, R); x.fillStyle = '#e8efc4'; x.beginPath(); x.arc(o, o, o * .92, 0, 7); x.fill();
  for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2, b = a + Math.PI * 2 / 10; x.save(); x.beginPath(); x.moveTo(o + Math.cos((a + b) / 2) * 9, o + Math.sin((a + b) / 2) * 9); x.lineTo(o + Math.cos(a + .055) * o * .78, o + Math.sin(a + .055) * o * .78); x.arc(o, o, o * .82, a + .075, b - .075); x.closePath(); const g = x.createRadialGradient(o, o, 6, o, o, o * .84); g.addColorStop(0, '#dbe79a'); g.addColorStop(.55, '#b3cd52'); g.addColorStop(1, '#93b83a'); x.fillStyle = g; x.fill(); x.clip();
    for (let i = 0; i < 46; i++) { const t = a + Math.random() * .62, r = 14 + Math.random() * o * .72; x.strokeStyle = `rgba(${Math.random() < .6 ? '245,250,205' : '120,155,40'},${.10 + Math.random() * .22})`; x.lineWidth = 1 + Math.random() * 1.6; x.beginPath(); x.moveTo(o + Math.cos(t) * r, o + Math.sin(t) * r); x.lineTo(o + Math.cos(t) * (r + 14), o + Math.sin(t) * (r + 14)); x.stroke(); } x.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
