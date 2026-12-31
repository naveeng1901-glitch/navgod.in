/* =========================================================
   THE ONE ANIMAL: butterfly → cocoon → worm (and back), live 3D
   Shared by the museum (your cursor, the ring) and CenterPiece (its worm),
   so it is the same creature everywhere: never swapped for a film or a drawing.
   ========================================================= */
import * as THREE from 'three';

const C01 = v => Math.max(0, Math.min(1, v)), sm = t => { t = C01(t); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t;
const ease = t => { t = C01(t); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const angD = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const rgb = h => { const n = parseInt(h.slice(1), 16); return new THREE.Vector3((n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255); };
export const WORM_N = 34;
export const TEAL = [.2, .89, 1];                     // CenterPiece's first room colour: hsl(188, 100%, 60%)
export const hslRgb = (h, s = 1, l = .6) => { h = ((h % 360) + 360) % 360 / 360; const q = l < .5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  const f = t => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < .5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; }; return [f(h + 1 / 3), f(h), f(h - 1 / 3)]; };
// fat with what it ate at the head, thinning to a point at the tail; it breathes along its length
export const wormProfile = (t, now) => Math.pow(1 - t, .6) * (.86 + .14 * Math.sin(t * 10 - now / 240)) + .06;

/* ---------- shading: one light set for everything, in view space ---------- */
const VARY = `varying vec3 vN; varying vec3 vV; varying vec2 vUv;`;
const VS = `${VARY}
void main(){ vUv = uv;
#ifdef USE_INSTANCING
  vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.); vN = normalize(normalMatrix * mat3(instanceMatrix) * normal);
#else
  vec4 mv = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal);
#endif
  vV = projectionMatrix[2][3] == 0. ? vec3(0., 0., 1.) : normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv; }`;
const FSH = lin => `${VARY}
#define OUT(c) ${lin ? 'pow(max(c, vec3(0.)), vec3(2.2))' : 'c'}
vec3 lit(vec3 base, vec3 N, vec3 V, float gloss, float spec){
  vec3 L1 = normalize(vec3(-.45, .6, .68)), L2 = normalize(vec3(.55, -.4, .5));
  vec3 c = base * (.3 + .8 * max(dot(N, L1), 0.) + .22 * max(dot(N, L2), 0.));
  c += vec3(pow(max(dot(N, normalize(L1 + V)), 0.), gloss) * spec + pow(max(dot(N, normalize(L2 + V)), 0.), gloss * .5) * spec * .25);
  return c; }
`;
const mat = (fs, uniforms, o = {}) => new THREE.ShaderMaterial({ vertexShader: o.vs || VS, fragmentShader: fs, uniforms, transparent: true, side: o.side ?? THREE.FrontSide,
  depthWrite: o.depthWrite ?? true, blending: o.blending ?? THREE.NormalBlending, toneMapped: false });
const glossFS = lin => FSH(lin) + `uniform vec3 uCol; uniform float uFade, uGloss, uSpec;
void main(){ vec3 N = normalize(vN) * (gl_FrontFacing ? 1. : -1.); gl_FragColor = vec4(OUT(lit(uCol, N, normalize(vV), uGloss, uSpec)), uFade); }`;
const gloss = (hex, lin, fade, gl = 40, sp = .5) => mat(glossFS(lin), { uCol: { value: rgb(hex) }, uFade: fade, uGloss: { value: gl }, uSpec: { value: sp } }, { side: THREE.DoubleSide });
const noCull = o => { o.traverse(c => { c.frustumCulled = false; }); return o; };

/* =========================================================
   THE WORM: CenterPiece's own (dark gloss, its room's glow at the edges, stripes of what it ate,
   white eyes with pink pupils, a toothy mouth when it chews, a splayed bristle tail), as a real tube
   ========================================================= */
export class Worm3D {
  constructor({ low = false, linear = false } = {}) {
    const n = this.n = WORM_N, R = this.R = low ? 10 : 16, R1 = R + 1, nv = n * R1;
    this.group = new THREE.Group();
    const geo = new THREE.BufferGeometry();
    this.P = new Float32Array(nv * 3); this.Nm = new Float32Array(nv * 3); this.Cn = new Float32Array(nv * 3);
    const uv = new Float32Array(nv * 2), idx = [];
    for (let i = 0; i < n; i++) for (let j = 0; j <= R; j++) { const k = i * R1 + j; uv[k * 2] = i / (n - 1); uv[k * 2 + 1] = j / R; }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < R; j++) { const a = i * R1 + j, b = a + 1, c = a + R1, d = c + 1; idx.push(a, c, b, b, c, d); }
    geo.setIndex(idx); geo.setAttribute('position', new THREE.BufferAttribute(this.P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(this.Nm, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setAttribute('aCen', new THREE.BufferAttribute(this.Cn, 3)); this.geo = geo;
    this.palTex = new THREE.DataTexture(new Uint8Array(64), 16, 1); this.palTex.needsUpdate = true; this.palKey = '';
    const U = this.U = { uPal: { value: this.palTex }, uPalN: { value: 0 }, uHue: { value: new THREE.Vector3(...TEAL) }, uTime: { value: 0 }, uFade: { value: 1 }, uGlow: { value: 1 },
      uStripe: { value: 1 }, uInfl: { value: .5 }, uOff: { value: new THREE.Vector2() }, uShadow: { value: 0 }, uRev: { value: 2 }, uPalA: { value: 1 } };
    const bodyFS = FSH(linear) + `uniform sampler2D uPal; uniform float uPalN, uTime, uFade, uGlow, uStripe, uRev, uPalA; uniform vec3 uHue;
float h1(float n){ return fract(sin(n * 127.1) * 43758.5453); }
void main(){ vec3 N = normalize(vN), V = normalize(vV); float t = vUv.x, th = vUv.y * 6.28318;
  if (uStripe > .5 && t > uRev + .02 * sin(th * 5.) + .012 * sin(th * 11. + 2.)) discard;
  vec3 base = vec3(.047, .039, .039);
  if (uStripe > .5) {
    float up = cos(th);
    if (uPalN > .5 && up > 0.) {                       // everything it has eaten runs down it in brush strokes of colour
      float K = uPalN, sg = floor(t * 33.);
      float x = sin(th) * .5 + .5 + sin(t * 23. + uTime * 3.3) * .03;
      float k = clamp(floor(x * K), 0., K - 1.), f = fract(x * K);
      float br = 1. - smoothstep(.55, 1., t) * step(h1(floor(t * 11.) * 7. + k * 3.), .45);
      float a = .85 * smoothstep(0., .35, up) * br * smoothstep(0., .22, f) * smoothstep(1., .78, f) * (1. - t * .45) * uPalA;
      base = mix(base, texture2D(uPal, vec2((k + .5) / 16., .5)).rgb, a);
    }
    float fs = fract(t * 17.);
    base *= .58 + .42 * smoothstep(.0, .22, fs) * smoothstep(1., .78, fs);       // soft rings between its segments
    base *= .9 + .2 * sin(fs * 3.14159);                                           // each segment a little plump in the middle
  }
  vec3 c = lit(base, N, V, 52., .6);
  vec3 L1 = normalize(vec3(-.45, .6, .68));
  c += vec3(pow(max(dot(N, normalize(L1 + V)), 0.), 150.)) * (.55 + .45 * sin(t * 19. - uTime * 2.6)) * .9;   // wet: a sharp sheen that slides along it
  c += uHue * pow(1. - max(dot(N, V), 0.), 2.4) * .95 * uGlow;                   // its glow, brightest at the edges
  if (uStripe > .5 && t > .06 && t < .86) {                                      // a row of little breathing spots along each side, in its room's colour
    float thw = th > 3.14159 ? th - 6.28318 : th, fs2 = fract(t * 17.) - .5;
    float d = length(vec2(fs2 * 1.1, (abs(thw) - 1.2) * .9));
    c += uHue * smoothstep(.17, .07, d) * (.55 + .45 * sin(uTime * 3. - t * 9.)) * 1.3 * uGlow;
  }
  gl_FragColor = vec4(OUT(c), uFade); }`;
    const haloVS = `uniform float uInfl; attribute vec3 aCen; ${VARY}
void main(){ vUv = uv; vec3 p = aCen + (position - aCen) * (1. + uInfl); vec4 mv = modelViewMatrix * vec4(p, 1.); vN = normalize(normalMatrix * normal);
  vV = projectionMatrix[2][3] == 0. ? vec3(0., 0., 1.) : normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`;
    const haloFS = FSH(linear) + `uniform vec3 uHue; uniform float uGlow, uFade;
void main(){ float f = pow(clamp(-dot(normalize(vN), normalize(vV)), 0., 1.), 1.6); gl_FragColor = vec4(OUT(uHue), f * uGlow * .55 * uFade); }`;
    const shVS = `uniform vec2 uOff; attribute vec3 aCen; varying float vA;
void main(){ vec3 p = aCen + (position - aCen) * 1.12; p.z = 0.; p.xy += uOff; vA = max(normal.z, 0.); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`;
    const shFS = `uniform float uShadow, uFade; varying float vA; void main(){ gl_FragColor = vec4(0., 0., 0., pow(vA, 1.5) * uShadow * uFade); }`;
    this.shadow = new THREE.Mesh(geo, mat(shFS, U, { vs: shVS, depthWrite: false })); this.shadow.renderOrder = -1;
    this.halo = new THREE.Mesh(geo, mat(haloFS, U, { vs: haloVS, side: THREE.BackSide, depthWrite: false })); this.halo.renderOrder = -.5;
    this.body = new THREE.Mesh(geo, mat(bodyFS, U));
    // head, eyes, mouth, tail
    const sg = new THREE.SphereGeometry(1, low ? 18 : 28, low ? 12 : 20); sg.setAttribute('aCen', new THREE.BufferAttribute(new Float32Array(sg.attributes.position.count * 3), 3));
    this.head = new THREE.Group();
    this.headMesh = new THREE.Mesh(sg, mat(bodyFS, { ...U, uStripe: { value: 0 } }));
    this.headHalo = new THREE.Mesh(sg, mat(haloFS, U, { vs: haloVS, side: THREE.BackSide, depthWrite: false })); this.headHalo.renderOrder = -.5;
    this.head.add(this.headMesh, this.headHalo);
    const white = gloss('#f6efe2', linear, U.uFade, 70, .8), pink = gloss('#ff5fb8', linear, U.uFade, 70, .8);
    const lidM = gloss('#1c1515', linear, U.uFade, 50, .55);
    this.eyes = [-1, 1].map(s => { const e = new THREE.Mesh(sg, white), p = new THREE.Mesh(sg, pink), l = new THREE.Mesh(sg, lidM); this.head.add(e, p, l); return [e, p, s, l]; });
    // two small jaws at the front that open sideways and chew; a bite of colour between them while it eats
    const jawG = new THREE.ConeGeometry(1, 1, 8); jawG.translate(0, .5, 0);
    this.jaws = [-1, 1].map(s => { const j = new THREE.Mesh(jawG, gloss('#7a3a24', linear, U.uFade, 60, .8)); this.head.add(j); return [j, s]; });
    this.biteU = { uCol: { value: new THREE.Vector3(1, .4, .3) }, uFade: U.uFade, uGloss: { value: 40 }, uSpec: { value: .5 } };
    this.bite = new THREE.Mesh(sg, mat(glossFS(linear), this.biteU)); this.head.add(this.bite);
    // stubby legs underneath that ripple as it crawls, and fine hairs along its sides
    const legG = new THREE.CapsuleGeometry(.5, 1, 2, 6); legG.translate(0, 1, 0);
    this.legs = new THREE.InstancedMesh(legG, gloss('#120e0d', linear, U.uFade, 30, .35), 24);
    this.hairs = low ? null : new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 3).translate(0, .5, 0), gloss('#8a807a', linear, U.uFade, 20, .3), 36);
    this.legPh = 0; this.lastHead = null; this.lastNow = 0; this.blinkAt = 1500; this.blinkK = 0;
    this.bristles = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 5), gloss('#0c0a0a', linear, U.uFade, 30, .4), 3);
    this.group.add(this.shadow, this.halo, this.legs, this.body, this.head, this.bristles); if (this.hairs) this.group.add(this.hairs); noCull(this.group);
    this._Q = Array.from({ length: n }, () => [0, 0]); this._r = new Float32Array(n);
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._e = new THREE.Euler(); this._v = new THREE.Vector3(); this._s = new THREE.Vector3();
  }
  setPal(pal) {
    const key = pal.map(c => c.join(',')).join('|'); if (key === this.palKey) return; this.palKey = key;
    const d = this.palTex.image.data; d.fill(0); pal.slice(-16).forEach((c, k) => { d[k * 4] = c[0]; d[k * 4 + 1] = c[1]; d[k * 4 + 2] = c[2]; d[k * 4 + 3] = 255; });
    this.U.uPalN.value = Math.min(16, pal.length); this.palTex.needsUpdate = true;
  }
  /* pts: its spine, head first (any count ≥ 2), in the group's plane (y up). o.rad: radius at the head. */
  update(pts, o = {}) {
    const n = this.n, R = this.R, R1 = R + 1, now = o.now ?? performance.now(), fade = o.fade ?? 1, U = this.U;
    this.group.visible = fade > .003 && pts && pts.length > 1; if (!this.group.visible) return;
    U.uFade.value = fade; U.uTime.value = now / 1000; U.uGlow.value = o.glow ?? 1;
    if (o.hue) U.uHue.value.set(o.hue[0], o.hue[1], o.hue[2]);
    this.setPal(o.pal || []);
    const Q = this._Q, m = pts.length;
    if (m === n) for (let i = 0; i < n; i++) { Q[i][0] = pts[i][0]; Q[i][1] = pts[i][1]; }
    else for (let i = 0; i < n; i++) { const u = i / (n - 1) * (m - 1), k = Math.min(m - 2, Math.floor(u)), q = u - k; Q[i][0] = lerp(pts[k][0], pts[k + 1][0], q); Q[i][1] = lerp(pts[k][1], pts[k + 1][1], q); }
    const rad = o.rad ?? 10;
    // a body as thick as this can't turn on the spot: every bend is opened until it is wider than the body itself (2026-12-28: the neck used to fold in on itself)
    { let len = 0; for (let i = 1; i < n; i++) len += Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]); const sg = rad / Math.max(1e-6, len / (n - 1)), its = Math.max(3, Math.min(30, Math.round(3.2 * sg * sg)));
      for (let k = 0; k < its; k++) { let px = Q[0][0], py = Q[0][1]; for (let i = 1; i < n - 1; i++) { const x = Q[i][0], y = Q[i][1], w = .5 * (1 - .6 * i / n); Q[i][0] = x + ((px + Q[i + 1][0]) / 2 - x) * w; Q[i][1] = y + ((py + Q[i + 1][1]) / 2 - y) * w; px = x; py = y; } } }
    const rev = o.rev ?? 2, whole = rev >= 1; U.uRev.value = rev; U.uPalA.value = o.palA ?? 1; this.halo.visible = this.shadow.visible = this.legs.visible = this.bristles.visible = whole; if (this.hairs) this.hairs.visible = whole;
    const lift = o.lift ?? 1, P = this.P, Nm = this.Nm, Cn = this.Cn, r = this._r;
    for (let i = 0; i < n; i++) r[i] = rad * wormProfile(i / (n - 1), now);
    for (let i = 0; i < n; i++) {
      const a = Q[Math.max(0, i - 1)], b = Q[Math.min(n - 1, i + 1)]; let tx = b[0] - a[0], ty = b[1] - a[1]; const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
      const sx = -ty, sy = tx, cx = Q[i][0], cy = Q[i][1], cz = r[i] * lift;
      for (let j = 0; j <= R; j++) { const th = j / R * Math.PI * 2, c = Math.cos(th), s = Math.sin(th), k = (i * R1 + j) * 3, nx = sx * s, ny = sy * s;
        Nm[k] = nx; Nm[k + 1] = ny; Nm[k + 2] = c; P[k] = cx + nx * r[i]; P[k + 1] = cy + ny * r[i]; P[k + 2] = cz + c * r[i]; Cn[k] = cx; Cn[k + 1] = cy; Cn[k + 2] = cz; }
    }
    const A = this.geo.attributes; A.position.needsUpdate = A.normal.needsUpdate = A.aCen.needsUpdate = true;
    U.uShadow.value = o.shadow ?? 0; U.uOff.value.set(rad * .3, -rad * .6);
    // head: a glossy blob turned the way it is going
    const h = Q[0], h3 = Q[3]; let fx = h[0] - h3[0], fy = h[1] - h3[1]; const fl = Math.hypot(fx, fy) || 1; fx /= fl; fy /= fl;
    const hr = r[1] * 1.25; let look = o.look ?? 0;
    const dtw = this.lastNow ? Math.min(.05, Math.max(0, (now - this.lastNow) / 1000)) : .016; this.lastNow = now;
    const hm = this.lastHead ? Math.hypot(h[0] - this.lastHead[0], h[1] - this.lastHead[1]) / Math.max(1e-6, rad) : 0; this.lastHead = [h[0], h[1]];
    const moving = Math.min(1, hm / Math.max(.001, dtw) * .25);
    if (o.lookAt) { const ang = Math.atan2(o.lookAt[1] - h[1], o.lookAt[0] - h[0]) - Math.atan2(fy, fx); look = Math.max(-1, Math.min(1, Math.sin(ang) * 1.3)); }
    // a blink every few seconds; half-shut when it sleeps
    this.blinkAt -= dtw * 1000; if (this.blinkAt < 0) { this.blinkK = 1; this.blinkAt = 1800 + Math.random() * 3500; }
    this.blinkK = Math.max(0, this.blinkK - dtw * 6.5);
    const shut = Math.max(Math.sin(this.blinkK * Math.PI), o.sleepy ?? 0), open = 1 - shut * .92;
    this.head.position.set(h[0] + fx * hr * .15, h[1] + fy * hr * .15, r[0] * lift); this.head.rotation.set(0, 0, Math.atan2(fy, fx));
    this.headMesh.scale.set(hr * 1.15, hr, hr * .9); this.headHalo.scale.copy(this.headMesh.scale);
    for (const [e, p, s, l] of this.eyes) { l.visible = shut > .55; l.position.set(hr * .3, s * hr * .42, hr * .72); l.scale.set(hr * .28, hr * .22, hr * .2 * Math.min(1, shut));   // closed lids: soft dark bumps
      e.visible = shut < .9; e.position.set(hr * .3, s * hr * .42, hr * .7); e.scale.set(hr * .26 * open, hr * .2, hr * .2);
      p.position.set(hr * (.4 + .03 * Math.abs(look)) - (1 - open) * hr * .06, s * hr * .42 + look * hr * .08, hr * .84); p.scale.set(hr * .11 * Math.max(.05, open), hr * .11, hr * .11 * Math.max(.3, open)); p.visible = open > .25; }
    const mo = o.chew ?? 0, M = this._m, V = this._v, S = this._s, q = this._q, E = this._e;
    this.headMesh.scale.y *= 1 + .1 * mo; this.headHalo.scale.copy(this.headMesh.scale);   // cheeks bulge with each bite
    for (const [j, s] of this.jaws) { const a = .35 + mo * .55; j.position.set(hr * 1.12, s * hr * (.24 + .14 * mo), hr * .32); j.rotation.set(0, 0, -Math.PI / 2 + s * (a - .5)); j.scale.set(hr * .13, hr * .42, hr * .1); }
    this.bite.visible = mo > .05 && (o.pal || []).length > 0;
    if (this.bite.visible) { const c = o.pal[o.pal.length - 1]; this.biteU.uCol.value.set(c[0] / 255, c[1] / 255, c[2] / 255); this.bite.position.set(hr * 1.32, 0, hr * .42); this.bite.scale.setScalar(hr * (.08 + .1 * mo)); }
    this.legPh += dtw * (1.5 + 16 * moving);
    for (let k = 0; k < 12; k++) { const i = Math.min(n - 3, 5 + k * 2), a = Q[i - 1], b = Q[i + 1], ta = Math.atan2(b[1] - a[1], b[0] - a[0]);   // body runs head→tail: ta points tailward
      for (const sd of [-1, 1]) { const w = Math.sin(this.legPh - k * .75) * (.25 + .45 * moving), ang = ta + sd * (Math.PI / 2 + w * .6) ;
        M.compose(V.set(Q[i][0] - Math.sin(ta) * sd * r[i] * .62, Q[i][1] + Math.cos(ta) * sd * r[i] * .62, r[i] * lift * .2), q.setFromEuler(E.set(0, 0, ang - Math.PI / 2)), S.set(r[i] * .26, r[i] * .2, r[i] * .26));
        this.legs.setMatrixAt(k * 2 + (sd > 0 ? 1 : 0), M); } }
    this.legs.instanceMatrix.needsUpdate = true;
    if (this.hairs) { for (let k = 0; k < 18; k++) { const i = Math.min(n - 2, 3 + Math.round(k * 1.6)), a = Q[i - 1], b = Q[i + 1], ta = Math.atan2(b[1] - a[1], b[0] - a[0]);
        for (const sd of [-1, 1]) { const sway = Math.sin(now / 260 + k * .9 + sd) * .18, ang = ta + sd * (Math.PI / 2 - .55) + sway;
          M.compose(V.set(Q[i][0] - Math.sin(ta) * sd * r[i] * .92, Q[i][1] + Math.cos(ta) * sd * r[i] * .92, r[i] * lift * .9), q.setFromEuler(E.set(0, 0, ang - Math.PI / 2)), S.set(r[i] * .035, r[i] * .7, r[i] * .035));
          this.hairs.setMatrixAt(k * 2 + (sd > 0 ? 1 : 0), M); } }
      this.hairs.instanceMatrix.needsUpdate = true; }
    const t1 = Q[n - 1], t2 = Q[n - 4], ba = Math.atan2(t1[1] - t2[1], t1[0] - t2[0]), bl = rad * .85;
    [-.35, 0, .3].forEach((s, k) => { const a = ba + s; M.compose(V.set(t1[0] + Math.cos(a) * bl * .5, t1[1] + Math.sin(a) * bl * .5, r[n - 1] * lift), q.setFromEuler(E.set(0, 0, a - Math.PI / 2)), S.set(rad * .05, bl, rad * .05)); this.bristles.setMatrixAt(k, M); });
    this.bristles.instanceMatrix.needsUpdate = true;
  }
}

/* a worm's body that follows its head (as CenterPiece's does) */
export class WormSim {
  constructor(n = WORM_N) { this.n = n; this.p = Array.from({ length: n }, () => [0, 0]); }
  lay(x, y, ang, sp) { for (let i = 0; i < this.n; i++) { this.p[i][0] = x - Math.cos(ang) * sp * i; this.p[i][1] = y - Math.sin(ang) * sp * i; } }
  copy(P) { for (let i = 0; i < this.n; i++) { const q = P[Math.min(P.length - 1, i)]; this.p[i][0] = q[0]; this.p[i][1] = q[1]; } }
  rescale(f) { const h = this.p[0]; for (let i = 1; i < this.n; i++) { this.p[i][0] = h[0] + (this.p[i][0] - h[0]) * f; this.p[i][1] = h[1] + (this.p[i][1] - h[1]) * f; } }
  step(tx, ty, dt, speed, sp, now, wig = 1) {
    const h = this.p[0], dx = tx - h[0], dy = ty - h[1], d = Math.hypot(dx, dy);
    if (d > 1e-6) { const v = Math.min(d, speed * dt), ux = dx / d, uy = dy / d, w = Math.sin(now / 130) * Math.min(1, d / (sp * 3)) * sp * wig * dt * 4; h[0] += ux * v - uy * w; h[1] += uy * v + ux * w; }
    for (let i = 1; i < this.n; i++) { const a = this.p[i - 1], b = this.p[i], ex = a[0] - b[0], ey = a[1] - b[1], l = Math.hypot(ex, ey); if (l > sp) { b[0] += ex * (1 - sp / l); b[1] += ey * (1 - sp / l); } }
  }
  hang(x, k) { for (let i = 1; i < this.n; i++) this.p[i][0] += (x - this.p[i][0]) * k * (i / this.n); }   // let the body fall straight below its head
}

/* =========================================================
   THE BUTTERFLY: a Red Admiral (the Blender wings: top + underside), wings that really fold
   ========================================================= */
export class Butterfly3D {
  constructor(tex, { linear = false } = {}) {
    const g = this.group = new THREE.Group(), roll = this.rollG = new THREE.Group(); g.add(roll);
    const U = this.U = { uTex: { value: tex }, uFade: { value: 1 }, uBend: { value: 0 }, uOff: { value: new THREE.Vector2(6, -10) }, uFloor: { value: -900 }, uShadow: { value: .22 } };
    const wg = new THREE.PlaneGeometry(.86, 1.3, 14, 14); wg.translate(.43, -.07, 0);   // (2026-12-29) a real specimen's wing, both sides; its root sits at 0,0 (tools/creature/make_wings.py)
    const FLEX = 'float x = max(p.x, 0.); p.z += uBend * (x * x * .5 - x * min(p.y, 0.) * .55);';   // the tip bends, and the hindwing trails behind the beat
    const wingVS = `uniform float uBend; ${VARY}
void main(){ vUv = uv; vec3 p = position; ${FLEX} vec4 mv = modelViewMatrix * vec4(p, 1.);
  vN = normalize(normalMatrix * normalize(vec3(-uBend * x * .9, 0., 1.))); vV = projectionMatrix[2][3] == 0. ? vec3(0., 0., 1.) : normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`;
    const wingFS = FSH(linear) + `uniform sampler2D uTex; uniform float uFade;
void main(){ bool fr = gl_FrontFacing; vec4 c = texture2D(uTex, vec2((vUv.x + (fr ? 0. : 1.)) * ${(820 / 2048).toFixed(6)}, vUv.y)); float a = smoothstep(.3, .62, c.a); if (a < .02) discard;
  vec3 N = normalize(vN) * (fr ? 1. : -1.), V = normalize(vV), L = normalize(vec3(-.45, .6, .68));
  float d = dot(N, L), dif = fr ? .66 + .46 * max(d, 0.) : .74 + .42 * max(d, 0.);
  vec3 col = c.rgb * dif + c.rgb * vec3(.34, .16, .08) * max(-d, 0.);                                   // thin wings: a little light comes through from the other side
  col += vec3(1., .96, .9) * pow(max(dot(N, normalize(L + V)), 0.), 18.) * (.05 + .1 * dot(c.rgb, vec3(.3, .5, .2)));   // the scales catch the light, the pale ones more
  gl_FragColor = vec4(OUT(col), uFade * a); }`;
    const shVS = `uniform float uBend, uFloor; uniform vec2 uOff; varying vec2 vUv;
void main(){ vUv = uv; vec3 p = position; ${FLEX} vec4 w = modelMatrix * vec4(p, 1.); w.xy += uOff; w.z = uFloor; gl_Position = projectionMatrix * viewMatrix * w; }`;
    const shFS = `uniform sampler2D uTex; uniform float uFade, uShadow; varying vec2 vUv; void main(){ if (texture2D(uTex, vec2(vUv.x * ${(820 / 2048).toFixed(6)}, vUv.y)).a < .5) discard; gl_FragColor = vec4(0., 0., 0., uShadow * uFade); }`;
    const wm = mat(wingFS, U, { vs: wingVS, side: THREE.DoubleSide }), sh = mat(shFS, U, { vs: shVS, side: THREE.DoubleSide, depthWrite: false });
    this.piv = [1, -1].map(s => { const p = new THREE.Group(), w = new THREE.Mesh(wg, wm), d = new THREE.Mesh(wg, sh); w.scale.x = s; d.scale.x = s; w.renderOrder = 1; d.renderOrder = -2; p.add(w, d); roll.add(p); return { p, w, d, s }; });
    // body: the same specimen's fur, laid over a round thorax, abdomen and head; big dark eyes, long clubbed antennae
    const fur = gloss('#2a1c14', linear, U.uFade, 14, .12), eye = gloss('#4a2a1c', linear, U.uFade, 60, .7), tip = gloss('#d9b48a', linear, U.uFade, 30, .3);
    const bodyM = mat(FSH(linear) + `uniform sampler2D uTex; uniform float uFade; varying vec3 vB3;
void main(){ vec3 N = normalize(vN); bool up = vB3.z > -.004; vec3 c = texture2D(uTex, vec2((1640. + (up ? 0. : 204.) + clamp((vB3.x + .1) / .2, .03, .97) * 204.) / 2048., (vB3.y + .72) / 1.3)).rgb;
  vec3 L = normalize(vec3(-.45, .6, .68)); gl_FragColor = vec4(OUT(c * (.55 + .75 * max(dot(N, L), 0.)) + vec3(.1, .08, .06) * pow(1. - max(dot(N, normalize(vV)), 0.), 3.)), uFade); }`, U,
      { vs: `varying vec3 vB3; ${VARY} void main(){ vUv = uv; vB3 = position; vec4 mv = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vV = projectionMatrix[2][3] == 0. ? vec3(0., 0., 1.) : normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }` });
    const sph = new THREE.SphereGeometry(1, 16, 12), place = (g2, sx, sy, sz, y, z = 0) => { g2.scale(sx, sy, sz); g2.translate(0, y, z); return g2; };
    const abd = new THREE.Mesh(place(new THREE.LatheGeometry([[0, -.52], [.014, -.505], [.03, -.45], [.041, -.34], [.045, -.2], [.043, -.08], [.03, -.02], [0, 0]].map(([x, y]) => new THREE.Vector2(x, y)), 14), 1, .89, .95, 0), bodyM);
    const thx = new THREE.Mesh(place(new THREE.SphereGeometry(1, 18, 14), .058, .125, .058, .03), bodyM);
    const hd = new THREE.Mesh(place(new THREE.SphereGeometry(1, 16, 12), .041, .043, .04, .135), bodyM);
    roll.add(abd, thx, hd);
    for (const s of [-1, 1]) {
      const e = new THREE.Mesh(sph, eye); e.scale.set(.02, .024, .022); e.position.set(s * .031, .142, .014); roll.add(e);
      const an = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(s * .012, .165, .012), new THREE.Vector3(s * .09, .29, .035), new THREE.Vector3(s * .19, .43, .05)]), 12, .0048, 5), fur);
      const cl = new THREE.Mesh(sph, tip); cl.scale.set(.011, .024, .011); cl.position.set(s * .198, .442, .051); cl.rotation.z = -s * .62; roll.add(an, cl);
    }
    // (2026-12-11) six legs under the thorax, folded away in flight: they show when it lands, and step in a tripod gait as it crawls
    this.legsG = new THREE.Group(); this.legs = []; roll.add(this.legsG);
    [[.1, .07, .7], [.035, 0, 1], [-.03, -.08, 1.05]].forEach(([y, dy, L], j) => { for (const s of [-1, 1]) {
      const hip = new THREE.Group(); hip.position.set(s * .03, y, -.035);
      const leg = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(s * .09 * L, dy * .4, -.035 * L), new THREE.Vector3(s * .12 * L, dy * .8, -.11 * L), new THREE.Vector3(s * .13 * L, dy, -.2 * L)]), 10, .0065, 4), fur);
      leg.renderOrder = 1; hip.add(leg); this.legsG.add(hip); this.legs.push({ hip, ph: (j + (s > 0 ? 1 : 0)) % 2 ? Math.PI : 0 }); } });
    this.legsG.visible = false;
    noCull(g); abd.renderOrder = thx.renderOrder = hd.renderOrder = 1;
  }
  pose(o) {
    const g = this.group, fade = o.fade ?? 1; g.visible = fade > .003;
    g.position.set(o.x, o.y, o.z ?? 0); g.rotation.set(0, 0, o.heading ?? 0); g.scale.setScalar(Math.max(1e-4, o.scale)); const lay = o.quat ? 1 - (o.qk ?? 1) : 1; if (o.quat) g.quaternion.slerp(o.quat, o.qk ?? 1);   // (sitting: it lies the way the thing under it does)
    this.rollG.rotation.set((o.pitch ?? 0) * lay, (o.roll ?? 0) * lay, 0); this.rollG.scale.z = o.thin ?? 1;   // (thin: folded flat inside the cocoon)
    { const lg = o.legs ?? 0; this.legsG.visible = lg > .02; if (lg > .02) { this.legsG.scale.setScalar(.4 + .6 * lg);
      for (const l of this.legs) { const w = Math.sin((o.step ?? 0) + l.ph); l.hip.rotation.set(.35 * w * (o.walk ?? 0) + (1 - lg) * .9, 0, 0); } } }
    const th = o.flap ?? 0, tk = o.tuck ?? 0, ws = o.wingScale ?? 1;
    for (const { p, w, d, s } of this.piv) { p.rotation.set(0, -s * th, -s * tk); w.scale.set(s * ws, ws, ws); d.scale.copy(w.scale); }
    this.U.uFade.value = fade; this.U.uBend.value = o.bend ?? 0; this.U.uShadow.value = o.shadow ?? .22;
    if (o.shadowOff) this.U.uOff.value.set(o.shadowOff[0], o.shadowOff[1]);
  }
}

/* =========================================================
   THE COCOON (2026-12-29, his call: "butterfly to cocoon to worm", no more breaking into pieces).
   It hangs from the top of the ring on one thread. Threads of silk, many in the colours of his works, stream in and wind round it
   (one ribbon mesh, moved in the shader); under them a shell of the same silk closes; light and something alive show through; its lower end opens.
   Units: the ring's radius is 1. Everything about its state is a uniform, so it runs forwards and backwards.
   ========================================================= */
const CO_H = .3, CO_R = .138, CO_Y = .06;   // half its height, its radius, where its middle hangs
const ART = [[196, 34, 30], [222, 70, 36], [168, 24, 34], [52, 96, 176], [206, 146, 52], [214, 120, 88]];   // the works' own colours
const coR = v => { v = Math.min(1, Math.max(0, v)); return CO_R * Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(v, 1.24))), .74); };   // v: 0 top .. 1 bottom: drawn out toward its thread, fullest below the middle
export class Cocoon3D {
  constructor({ low = false } = {}) {
    this.group = new THREE.Group();
    const U = this.U = { uWind: { value: 0 }, uFade: { value: 1 }, uTime: { value: 0 }, uGlow: { value: 0 }, uOpen: { value: 0 }, uLive: { value: 0 }, uHang: { value: 1 }, uPx: { value: 1 } };
    let sd = 7; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    // the threads
    const N = low ? 60 : 150, M = low ? 90 : 150, pos = [], nor = [], tan = [], dat = [], col = [], idx = [], at = (v, ph, k) => { const r = coR(v) * k; return [Math.cos(ph) * r, -CO_H * k * Math.cos(Math.PI * v), Math.sin(ph) * r]; };
    for (let i = 0; i < N; i++) {
      const start = i / N, dir = rnd() < .5 ? 1 : -1, turns = 2.2 + rnd() * 2.6, ph0 = rnd() * 6.28, w = 1.2 + rnd() * 2.4, wp = rnd() * 6.28, mid = .5 + (rnd() - .5) * .3, amp = .2 + rnd() * .27, lay = 1.012 + .05 * start + rnd() * .012;
      const art = rnd() < (start > .75 ? .16 : .34), gold = rnd(), c = art ? ART[Math.floor(rnd() * ART.length)] : [214 - gold * 34 + rnd() * 18, 190 - gold * 48 + rnd() * 16, 150 - gold * 62 + rnd() * 18], wd = (art ? .0021 : .0013) + rnd() * rnd() * .0022;
      const P = []; for (let j = 0; j <= M; j++) { const t = j / M; P.push(at(Math.min(.985, Math.max(.015, mid + amp * Math.sin(wp + w * 6.28 * t))), ph0 + dir * turns * 6.28 * t, lay)); }
      for (let j = 0; j <= M; j++) { const a = P[Math.max(0, j - 1)], b = P[Math.min(M, j + 1)], q = P[j], tl = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1, nx = q[0] / (CO_R * CO_R), ny = q[1] / (CO_H * CO_H), nz = q[2] / (CO_R * CO_R), nl = Math.hypot(nx, ny, nz) || 1;
        for (const s of [-1, 1]) { pos.push(...q); nor.push(nx / nl, ny / nl, nz / nl); tan.push((b[0] - a[0]) / tl, (b[1] - a[1]) / tl, (b[2] - a[2]) / tl); dat.push(j / M, start, s, wd); col.push(c[0] / 255, c[1] / 255, c[2] / 255); }
        if (j < M) { const k = (pos.length / 3) - 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
    }
    const tg = new THREE.BufferGeometry(); tg.setIndex(idx); for (const [n, a, k] of [['position', pos, 3], ['normal', nor, 3], ['aTan', tan, 3], ['aDat', dat, 4], ['aCol', col, 3]]) tg.setAttribute(n, new THREE.Float32BufferAttribute(a, k));
    const ALIVE = `float aY = vQ.y / ${CO_H.toFixed(3)}, alive = smoothstep(.055, .018, abs(vQ.x - .05 * sin(aY * 4.2 + uTime * 1.3) * (1. + .5 * sin(uTime * .7)))) * smoothstep(.95, .6, abs(aY + .04));`;   // the dark curled shape turning inside
    const tm = mat(`varying vec3 vCol; varying float vS, vX, vZ, vL; varying vec3 vT; varying vec3 vQ; uniform float uFade, uGlow, uLive, uTime;
void main(){ if (vX > 1.) discard; float n = sqrt(max(0., 1. - vS * vS)); vec3 T = normalize(vT), L = normalize(vec3(-.45, .6, .68));
  float dl = dot(T, L), sp = pow(sqrt(max(0., 1. - dl * dl)), 26.), dif = (.2 + .8 * n) * (.24 + .76 * pow(clamp(vL * .62 + .38, 0., 1.), 1.25));
  vec3 c = vCol * dif + vec3(1., .93, .8) * sp * n * .13 * max(vL + .3, 0.); ${ALIVE} c = c * (1. - alive * uGlow * uLive * .5 * max(vZ, 0.)) + vCol * vec3(1., .62, .3) * uGlow * .6 * pow(max(vZ, 0.), 1.4) * (1. - alive * uLive * .85) * (vX > 0. ? 0. : 1.); float a = smoothstep(1.02, .7, abs(vS)) * (vX > 0. ? 1. - vX * vX : 1.);
  gl_FragColor = vec4(c, a * uFade * smoothstep(-1., -.2, vZ + .4 * uFade)); }`, U, { side: THREE.DoubleSide, vs: `attribute vec3 aTan, aCol; attribute vec4 aDat; uniform float uWind, uPx, uTime, uOpen; varying vec3 vCol, vQ; varying float vS, vX, vZ, vL; varying vec3 vT;
void main(){ float p = clamp((uWind * 1.28 - aDat.y) / .28, 0., 1.), x = (aDat.x - p * 1.14) / .14; vX = p <= 0. ? 2. : x; vCol = aCol; vS = aDat.z;
  vec3 q = position; float f = max(x, 0.); f = min(f, 1.);
  q += normal * (f * f * .5) + aTan * f * .12 + vec3(sin(aDat.y * 90. + uTime * 2.), cos(aDat.y * 70. + uTime * 1.7), 0.) * f * f * .16;   // the end still in the air streams in from outside
  float tip = smoothstep(.0, .11, position.y + ${CO_H.toFixed(3)}); q.xz *= 1. + uOpen * (1. - tip) * .3; q.y -= uOpen * (1. - tip) * .012;                              // the lower end parts
  vec4 mv = modelViewMatrix * vec4(q, 1.); vT = normalize(normalMatrix * aTan); { vec3 nn = normalize(normalMatrix * normal); vZ = nn.z; vL = dot(nn, normalize(vec3(-.45, .6, .68))); } vQ = position; vec2 d = vT.xy; float l = length(d); d = l > .02 ? d / l : vec2(1., 0.);
  float w = max(aDat.w, uPx * .55); mv.xyz += normalMatrix[2] * 0.; mv.xy += vec2(-d.y, d.x) * w * aDat.z * length(modelViewMatrix[0].xyz); gl_Position = projectionMatrix * mv; }` });
    this.threads = new THREE.Mesh(tg, tm); this.threads.renderOrder = 6;
    // the shell of silk under them
    const sg = new THREE.LatheGeometry(Array.from({ length: 41 }, (_, i) => { const v = 1 - i / 40; return new THREE.Vector2(Math.max(1e-4, coR(v)), -CO_H * Math.cos(Math.PI * v)); }), low ? 40 : 64);
    const sm3 = mat(FSH(false) + `varying vec3 vP; uniform float uWind, uFade, uTime, uGlow, uOpen, uLive;
float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + vec2(1., 1.)), f.x), f.y); }
vec3 fib(vec2 p, float a){ vec2 d = vec2(cos(a), sin(a)); float u = dot(p, d), w = dot(p, vec2(-d.y, d.x)) * 46. + vn(p * 5. + a) * 2.2; float k = floor(w), f = fract(w) - .5; return vec3(1. - smoothstep(.12, .5, abs(f)), h2(vec2(k, a * 10.)), vn(vec2(u * 7., k))); }
void main(){ float ph = atan(vP.z, vP.x), y = vP.y / ${CO_H.toFixed(3)}; vec2 p = vec2(ph * .95, y * 1.9); vec3 N = normalize(vN), L = normalize(vec3(-.45, .6, .68));
  vec3 a = fib(p, .55), b = fib(p + 3.1, -.62), c = fib(p + 7.7, .16); float lay = max(a.x * (.5 + .5 * a.z), max(b.x * (.45 + .55 * b.z), c.x * (.4 + .6 * c.z)));
  float cov = smoothstep(.35, .95, uWind) * 1.35; if (lay * .55 + vn(p * 9.) * .45 > cov) discard;                                                   // it closes thread by thread
  float e = ${CO_H.toFixed(3)} + vP.y, rag = .012 + .03 * vn(vec2(ph * 5., 1.)) + .014 * h2(vec2(floor(ph * 26.), 2.)); if (e < rag * 1.9 * uOpen) discard;               // the open end: torn, uneven
  vec3 base = mix(vec3(.42, .33, .23), vec3(.80, .70, .53), lay);
  float inside = gl_FrontFacing ? 0. : 1.; if (inside > .5) { gl_FragColor = vec4(base * .16 + vec3(.5, .2, .08) * uGlow * .5, uFade); return; }
  float dif = .22 + .84 * pow(clamp(dot(N, L) * .62 + .38, 0., 1.), 1.25), z = max(N.z, 0.);
  vec3 col = base * dif * (.8 + .2 * lay) + vec3(1., .95, .86) * pow(max(dot(N, normalize(L + vec3(0., 0., 1.))), 0.), 14.) * .12 * lay;
  // what is alive inside: warm light through the silk, and its dark curled shape turning in it
  vec3 vQ = vP; ${ALIVE} float body = alive;
  float thr = pow(z, 1.3) * (.72 + .28 * sin(uTime * 3.1)) * (.55 + .45 * (1. - lay)); col += vec3(1., .55, .22) * thr * uGlow * (1. - body * uLive * .9); col *= 1. - body * uLive * uGlow * .42 * z;
  gl_FragColor = vec4(col, uFade); }`, U, { side: THREE.DoubleSide, vs: `uniform float uOpen, uTime, uLive; varying vec3 vP; ${VARY}
void main(){ vUv = uv; vP = position; vec3 q = position; float tip = smoothstep(0., .11, position.y + ${CO_H.toFixed(3)}); q.xz *= 1. + uOpen * (1. - tip) * .24; q.x += .006 * uLive * sin(position.y * 22. + uTime * 5.);
  vec4 mv = modelViewMatrix * vec4(q, 1.); vN = normalize(normalMatrix * normal); vV = vec3(0., 0., 1.); gl_Position = projectionMatrix * mv; }` });
    this.shell = new THREE.Mesh(sg, sm3); this.shell.renderOrder = 5;
    // the one thread it hangs from, drawn down from the ring's rim (uHang 0..1 of its length), and its soft shadow for when it hangs over CenterPiece's wall
    const lg = new THREE.PlaneGeometry(1, 1, 1, 24); lg.translate(0, -.5, 0);
    this.line = new THREE.Mesh(lg, mat(`uniform float uFade; varying vec2 vUv; void main(){ float s = vUv.x * 2. - 1.; gl_FragColor = vec4(vec3(.9, .84, .73) * (.45 + .55 * sqrt(max(0., 1. - s * s))), smoothstep(1., .6, abs(s)) * uFade); }`, U, { vs: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }` })); this.line.renderOrder = 4;
    this.shU = { uA: { value: 0 } };
    this.sh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat(`uniform float uA; varying vec2 vUv; void main(){ float d = length((vUv - .5) * 2.); gl_FragColor = vec4(0., 0., 0., uA * pow(max(0., 1. - d), 1.6)); }`, this.shU, { vs: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, depthWrite: false })); this.sh.renderOrder = -3;
    this.body = new THREE.Group(); this.body.add(this.shell, this.threads); this.swing = new THREE.Group(); this.swing.add(this.sh, this.line, this.body); this.group.add(this.swing); noCull(this.group); this.spin = 0;
  }
  /* o.wind 0..1 silk round it · o.spin: how far it has turned (radians) · o.glow, o.live: light and movement inside · o.open: the lower end · o.hang 0..1: its thread let down · o.top: where the thread starts · o.sway */
  set(o, now, px) {
    const U = this.U, top = o.top ?? .955, y = CO_Y + (o.dy ?? 0), y1 = y + CO_H - .004; U.uTime.value = now / 1000; U.uWind.value = o.wind ?? 0; U.uGlow.value = o.glow ?? 0; U.uLive.value = o.live ?? 0; U.uOpen.value = o.open ?? 0; U.uFade.value = o.fade ?? 1; U.uPx.value = px;
    this.group.visible = U.uFade.value > .003; this.swing.position.set(0, top, 0); this.swing.rotation.z = o.sway ?? 0;
    this.body.position.set(0, y - top, 0); this.body.rotation.y = o.spin ?? 0; const b = 1 + (o.breath ?? 0); this.body.scale.set(b, 1 + (b - 1) * .4, b);
    this.shell.visible = U.uWind.value > .33; this.threads.visible = U.uWind.value > 0;
    this.line.visible = (o.hang ?? 1) > .001; this.line.scale.set(Math.max(.0055, px * 1.6), Math.max(1e-4, (top - y1) * (o.hang ?? 1)), 1);
    this.shU.uA.value = o.shadow ?? 0; this.sh.visible = this.shU.uA.value > .002; this.sh.position.set(.05, y - top - .07, -.4); this.sh.scale.set(CO_R * 3.6, CO_H * 2.9, 1);
  }
}
const ss1 = t => t * t * (3 - 2 * t);

/* =========================================================
   THE LAYER: a see-through 3D canvas over the page, in screen pixels (y up inside: scene y = -screen y).
   `ring` is a group that sits on the museum's ring (centre, radius = 1) when a ring is given.
   ========================================================= */
export function createCreatureLayer({ inside = null, after = null, z = 62, worm = true, butterfly = true, wings = 'assets/creature/wings.webp' } = {}) {
  let renderer; const canvas = document.createElement('canvas');
  try { renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'high-performance' }); } catch (e) { return { ok: false }; }
  let low = false;
  try { const gl = renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info'), s = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : ''; low = /intel|swiftshader|basic render|llvmpipe|mali|adreno \(tm\) [1-5]/i.test(s) && !/\barc\b/i.test(s); } catch (e) {}
  renderer.setPixelRatio(low ? 1 : Math.min(devicePixelRatio || 1, 2)); renderer.setClearColor(0, 0);
  canvas.style.cssText = `position:${inside ? 'absolute' : 'fixed'};left:0;top:0;width:100%;height:100%;pointer-events:none;${inside ? '' : `z-index:${z};`}`;
  if (after) after.after(canvas); else (inside || document.body).append(canvas);
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(0, 1, 0, -1, -5000, 5000), ring = new THREE.Group(); scene.add(ring);
  const L = { ok: true, low, canvas, renderer, scene, cam, ring, w: 1, h: 1, hooks: new Set(), ringFn: null, texReady: !butterfly };
  const size = () => { const r = inside ? inside.getBoundingClientRect() : { width: innerWidth, height: innerHeight }; L.w = Math.max(1, r.width); L.h = Math.max(1, r.height);
    renderer.setSize(L.w, L.h, false); cam.right = L.w; cam.bottom = -L.h; cam.updateProjectionMatrix(); };
  size(); addEventListener('resize', size); if (inside && window.ResizeObserver) new ResizeObserver(size).observe(inside);
  const parts = [];
  if (worm) { L.worm = new Worm3D({ low }); scene.add(L.worm.group); parts.push(L.worm.group); }
  if (butterfly) {
    const tex = new THREE.TextureLoader().load(wings, () => { L.texReady = true; }); tex.colorSpace = THREE.NoColorSpace; tex.anisotropy = 4;
    L.butterfly = new Butterfly3D(tex); L.cocoon = new Cocoon3D({ low }); L.wingImg = () => tex.image;
    scene.add(L.butterfly.group, L.cocoon.group); parts.push(L.butterfly.group, L.cocoon.group);
  }
  // compile every shader now, so nothing stalls the first time it appears
  parts.forEach(p => { p.visible = true; }); try { renderer.compile(scene, cam); } catch (e) {} parts.forEach(p => { p.visible = false; });
  let last = performance.now(), drew = false;
  const loop = now => {
    if (window.__ngPaused) { last = now; requestAnimationFrame(loop); return; }   // (CenterPiece, while hidden behind the museum)
    const dt = Math.min(.05, Math.max(.001, (now - last) / 1000)); last = now;
    if (L.ringFn) { const r = L.ringFn(); if (r) { ring.position.set(r[0], -r[1], 0); ring.scale.setScalar(Math.max(1e-3, r[2])); } }
    for (const f of [...L.hooks]) f(now, dt);
    if (L.focusAt && L.onFocus) L.onFocus(L.focusAt, dt);
    if (parts.some(p => p.visible)) { renderer.render(scene, cam); drew = true; } else if (drew) { renderer.clear(); drew = false; }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  L.focusAt = null;   // where on the ring the light should fall (ring units), set by the stories
  L.syncRing = () => { if (L.ringFn) { const r = L.ringFn(); if (r) { ring.position.set(r[0], -r[1], 0); ring.scale.setScalar(Math.max(1e-3, r[2])); } } };
  L.tween = (ms, fn) => new Promise(res => { const t0 = performance.now(); let lt = t0; const h = now => { const s = Math.min(1, (now - t0) / ms), dt = Math.min(.05, Math.max(.001, (now - lt) / 1000)); lt = now; fn(s, now, dt); if (s >= 1) { L.hooks.delete(h); res(); } }; L.hooks.add(h); });
  if (butterfly) { L.enterStory = from => enterStory(L, from); L.leaveStory = o => leaveStory(L, o); }
  return L;
}

/* ---------- going in: your butterfly comes to rest in the ring, folds its wings, threads in the colours of his works wind it into a cocoon; something moves inside; the worm crawls out ---------- */
const WL = .3, WB = .4, CURSOR_PX = 32, WR = .05, WS = .0185, MID = [0, CO_Y];   // the wing in flight, and at rest; the worm's radius and spacing in the ring; where it happens
const INK = [[54, 117, 217], [193, 35, 44], [193, 163, 58], [214, 136, 106], [62, 120, 214], [137, 92, 33]];   // the works' colours, still in its skin when it wakes
// the way the worm goes: curled round once inside the cocoon, out through its lower end, and off along the ring. By arc length, so its body follows exactly where its head has been
const WAY = (() => {
  const P = []; for (let i = 0; i <= 150; i++) { const a = Math.PI * (.62 - 2.12 * i / 150); P.push([Math.cos(a) * .066, CO_Y + .02 + Math.sin(a) * .15]); }   // the curl, ending at the bottom
  const e = P[P.length - 1], bz = (a, b, c, d, n) => { for (let i = 1; i <= n; i++) { const t = i / n, u = 1 - t; P.push([0, 1].map(k => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k])); } };
  bz(e, [e[0] - .02, e[1] - .03], [0, CO_Y - .22], [0, CO_Y - CO_H - .03], 40); const o = P.length - 1; bz(P[o], [0, -.36], [-.1, -.45], [-.24, -.4], 60); bz(P[P.length - 1], [-.44, -.33], [-.5, -.02], [-.32, .02], 70); bz(P[P.length - 1], [-.16, .055], [-.2, -.42], [-.02, -.43], 80);
  const D = [0]; for (let i = 1; i < P.length; i++) D.push(D[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const at = s => { if (s <= 0) return P[0]; let a = 0, b = D.length - 1; if (s >= D[b]) return P[b]; while (b - a > 1) { const m = a + b >> 1; if (D[m] > s) b = m; else a = m; } const f = (s - D[a]) / (D[b] - D[a]); return [lerp(P[a][0], P[b][0], f), lerp(P[a][1], P[b][1], f)]; };
  return { at, out: D[o], len: D[D.length - 1], curl: D[150] };
})();
// how it lies curled up in there, head first (when it has come back it goes in from below, so the head is at the top end of the curl)
const LIE = Array.from({ length: WORM_N }, (_, i) => WAY.at(.02 + WS * i));
const wayPts = (P, s) => { for (let i = 0; i < WORM_N; i++) { const q = WAY.at(Math.max(0, s - WS * i)); P[i][0] = q[0]; P[i][1] = q[1]; } };
function enterStory(L, from) {
  const B = L.butterfly, C = L.cocoon, W = L.worm, ring = L.ring, sim = new WormSim();
  let ph = 0, rad = WR, sp = WS, look = 0, spin = 0, swT = 0, sw = 0, last = {};
  const worm = (o = {}) => W.update(sim.p, { rad, look, lift: 0, glow: 1, hue: TEAL, shadow: 0, ...o });
  // the cocoon swings from its thread like anything that hangs: every push dies away again
  const co = (o, now, dt) => { swT += dt; last = o; C.set({ spin, sway: sw * Math.sin(swT * 2.7) * Math.exp(-swT * .5) + .008 * Math.sin(now / 900), ...o }, now, 1 / Math.max(1, ring.scale.x)); };
  const push = a => { sw = a; swT = 0; };
  return {
    async run() {
      L.syncRing(); const R = ring.scale.x, rp = ring.position;
      const f = from || { x: rp.x + R * .8, y: -(rp.y + R * .9), heading: 0, scale: CURSOR_PX };
      const p0 = [(f.x - rp.x) / R, (-f.y - rp.y) / R], s0 = f.scale / R, c1 = [p0[0] * .35 + .4 * (p0[0] >= 0 ? 1 : -1), Math.max(p0[1], MID[1]) + .4];
      let hx = p0[0], hy = p0[1], hd = f.heading || 0;
      ring.add(B.group, C.group, W.group); C.group.position.set(0, 0, 0); C.group.scale.setScalar(1); W.group.position.set(0, 0, -.1); W.group.scale.setScalar(1); W.group.visible = false; C.group.visible = false;
      // it leaves your hand and flies into the circle, while a single thread comes down from the rim to meet it
      await L.tween(1350, (s, now, dt) => {
        const e = ease(s), u = 1 - e, nx = u * u * p0[0] + 2 * u * e * c1[0] + e * e * MID[0], ny = u * u * p0[1] + 2 * u * e * c1[1] + e * e * MID[1];
        if (Math.hypot(nx - hx, ny - hy) > 1e-5) hd += angD(Math.atan2(ny - hy, nx - hx) - Math.PI / 2, hd) * .16; hx = nx; hy = ny; ph += dt * 24; L.focusAt = [hx, hy];
        B.pose({ x: hx + Math.sin(now / 170) * .006, y: hy, heading: hd * (1 - sm((s - .7) / .3)), flap: .2 + .55 * (.5 + .5 * Math.sin(ph)), bend: Math.cos(ph) * .25, scale: lerp(s0, WL, ease(s)), shadow: .16, shadowOff: [5, -8] });
        co({ wind: 0, hang: ease(C01((s - .45) / .55)) }, now, dt);
      });
      // it takes hold of the thread, opens its wings to you once, wide, and is still
      push(.03);
      await L.tween(850, (s, now, dt) => { ph += dt * lerp(24, 4, C01(s * 2)); const k = ease(C01(s * 1.7)); L.focusAt = MID; const a = sw * Math.sin(swT * 2.7) * Math.exp(-swT * .5), tp = .955 - MID[1];
        B.pose({ x: MID[0] + Math.sin(a) * tp, y: MID[1], heading: a, flap: lerp(.2 + .55 * (.5 + .5 * Math.sin(ph)), .04, k), bend: .12 * Math.sin(s * 9) * (1 - s), scale: lerp(WL, WB, k), shadow: .16, shadowOff: [5, -8] }); co({ wind: 0 }, now, dt); });
      // the wings close over its back, and the first threads come in; it turns slowly as they wind round it, until nothing of it shows
      push(.022);
      await L.tween(3000, (s, now, dt) => {
        const fo = ease(C01(s / .3)), w = .985 * (s < .12 ? 0 : Math.pow((s - .12) / .88, .82)), v = 5.2 * sm(C01((s - .1) / .2)) * (1 - sm((s - .72) / .28)); spin += v * dt; L.focusAt = MID;
        const show = w < .8; if (show) B.pose({ x: 0, y: MID[1] + .015, heading: 0, roll: Math.sin(spin) * .5 * sm((s - .2) / .15), flap: lerp(.04, 1.47, fo), tuck: .55 * fo, bend: .3 * Math.sin(Math.PI * fo), scale: WB * lerp(1, .8, sm((s - .12) / .35)), wingScale: lerp(1, .74, sm((s - .15) / .35)), thin: lerp(1, .12, fo), shadow: .16 * (1 - fo), shadowOff: [5, -8] }); else B.group.visible = false;
        co({ wind: w, breath: .01 * Math.sin(now / 160) * (1 - s) }, now, dt); });
      B.group.visible = false;
      // quiet. Then a warm light, and a dark shape turning in it; it kicks, twice
      let k1 = 0, k2 = 0;
      await L.tween(1800, (s, now, dt) => { if (s > .42 && !k1) { k1 = 1; push(.05); } if (s > .7 && !k2) { k2 = 1; push(-.075); }
        const g = sm(s / .35) * (.75 + .25 * Math.sin(s * 17)), kick = Math.exp(-Math.pow((s - .44) / .03, 2)) + 1.3 * Math.exp(-Math.pow((s - .72) / .03, 2));
        co({ wind: lerp(.985, 1, s), glow: g, live: sm((s - .1) / .3), breath: .012 * Math.sin(s * 20) * s + .03 * kick, open: .25 * sm((s - .8) / .2) }, now, dt); });
      // the lower end opens; a head comes out, looks left and right, and the rest of it follows, out along the ring
      const s0w = WAY.out - .05, peek = WAY.out + .055, end = WAY.len; push(.03);
      await L.tween(1250, (s, now, dt) => { const e = ease(C01(s / .5)); wayPts(sim.p, lerp(s0w, peek, e) + .012 * Math.sin(s * 9)); look = Math.sin(C01((s - .42) / .55) * Math.PI * 2) * .9; W.group.visible = true;
        worm({ pal: INK, palA: 1, sleepy: 1 - sm((s - .3) / .2), glow: .55 + .45 * s }); co({ wind: 1, glow: lerp(1, .6, s), live: 1 - s, open: lerp(.25, 1, sm(s / .45)), breath: .02 * Math.sin(Math.PI * C01(s / .5)) }, now, dt); L.focusAt = [0, lerp(MID[1], -.12, sm(s))]; });
      push(.06);
      await L.tween(2000, (s, now, dt) => { const e = s * s * (3 - 2 * s) * .55 + s * .45; wayPts(sim.p, lerp(peek, end, e) + .006 * Math.sin(now / 95)); look *= .92; const lt = sm((s - .35) / .3); W.group.position.z = lerp(-.1, .25, lt);
        rad = lerp(WR, WR * 1.1, s); worm({ pal: s < .97 ? INK : [], palA: 1 - sm((s - .3) * 1.5) }); co({ wind: 1, glow: .6 * (1 - s), open: 1 }, now, dt); L.focusAt = [lerp(0, sim.p[4][0], sm(s * 2)), lerp(-.12, sim.p[4][1], sm(s * 2))]; });
      W.group.position.z = 0;
    },
    headRing() { return sim.p[0]; },
    // through the liquid surface: the worm leaves the ring for the screen, crawling to where CenterPiece's worm will be. The empty cocoon stays behind with the ring
    portal(ms, tx, ty, radT, spT) {
      const r = ring, toS = p => { p[0] = r.position.x + p[0] * r.scale.x; p[1] = r.position.y + p[1] * r.scale.y; };
      sim.p.forEach(toS); rad *= r.scale.x; sp *= r.scale.x; L.scene.add(W.group);
      const rad0 = rad, sp0 = sp, T2 = [tx, -ty];
      return L.tween(ms, (s, now, dt) => { const k = ease(s), nsp = lerp(sp0, spT, k); sim.rescale(nsp / sp); sp = nsp; rad = lerp(rad0, radT, k); co({ ...last, glow: 0, fade: 1 - sm((s - .1) / .5) }, now, dt);
        const h = sim.p[0], dd = Math.hypot(T2[0] - h[0], T2[1] - h[1]); sim.step(T2[0], T2[1], dt, Math.max(60, dd / Math.max(.06, (1 - s) * ms / 1000)), sp, now, .5);
        worm({ lift: k, shadow: .3 * k }); }).then(() => { C.group.visible = false; });
    },
    wormScreen() { return sim.p.map(p => [p[0], -p[1]]); },
    // from the moment CenterPiece starts to show, this worm IS its worm: it moves exactly as the one there does, which stays unseen until this one is let go (`swap`), so there is only ever one
    follow(get, ms, swap) {
      return L.tween(ms, (s, now) => { const w = get && get(); if (w && w.pts) { sim.copy(w.pts.map(p => [p[0], -p[1]])); rad = .009 * w.rmW * w.g; } worm({ lift: 1, shadow: .3, now }); })
        .then(() => { swap && swap(); return new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); }).then(() => { W.group.visible = false; });
    },
  };
}

/* ---------- coming back: CenterPiece's worm crawls up and curls, the threads wind round it, and when they come undone your butterfly is inside ---------- */
function leaveStory(L, { Rc }) {
  const B = L.butterfly, C = L.cocoon, W = L.worm, ring = L.ring, sim = new WormSim();
  const Cx = L.w / 2, Cy = -L.h / 2, on = p => [Cx + p[0] * Rc, Cy + p[1] * Rc], lie = LIE.map(on);   // on screen, right where the ring will be
  let rad = 20, sp = 10, ph = 0, loc = LIE, spin = 0, sw = 0, swT = 0, top = 2.6, inRing = false;
  const worm = (o = {}) => W.update(sim.p, { rad, lift: 1, glow: 1, hue: TEAL, shadow: .3, ...o });
  const co = (o, now, dt) => { swT += dt; C.set({ spin, top, sway: sw * Math.sin(swT * 2.7) * Math.exp(-swT * .5) + .006 * Math.sin(now / 900), ...o }, now, 1 / Math.max(1, inRing ? ring.scale.x : Rc)); };
  const push = a => { sw = a; swT = 0; };
  return {
    takeFrom(w) {
      L.scene.add(W.group, C.group, B.group); W.group.position.set(0, 0, 0); W.group.scale.setScalar(1); C.group.position.set(Cx, Cy, 0); C.group.scale.setScalar(Rc); C.group.visible = false; B.group.visible = false;
      if (w && w.pts) { sim.copy(w.pts.map(p => [p[0], -p[1]])); rad = .009 * w.rmW * w.g; sp = .0056 * Math.pow(w.g, .35) * w.rmW; }
      else { sp = .009 * L.w; rad = .03 * L.w; sim.lay(L.w / 2, -L.h * .6, Math.PI / 2, sp); }
      worm();
    },
    // it crawls to the middle and curls up, while a thread comes down to it
    climb(ms) {
      const p0 = sim.p.map(p => p.slice()), rad0 = rad, tail = lie[WORM_N - 1], n = WORM_N - 1;
      return L.tween(ms, (s, now, dt) => { const e = ease(s), k = Math.min(1, s * 1.7);
        if (k < 1) { const h = sim.p[0], tx = lerp(p0[0][0], tail[0], ease(k)), ty = lerp(p0[0][1], tail[1], ease(k)); sim.step(tx, ty, dt, 4000, lerp(sp, WS * Rc, e), now, .4); loc = null; }
        else { if (!loc) { loc = sim.p.map(p => p.slice()); } const q = ease(C01((s - 1 / 1.7) / (1 - 1 / 1.7))); for (let i = 0; i <= n; i++) { const a = loc[i], v = q * n - i;   // its head runs on round the curl, the rest follows in its track
            const at = v >= 0 ? lie[Math.max(0, Math.round(n - v))] : loc[Math.min(n, Math.max(0, Math.round(i - q * n)))]; const kf = 1 - Math.exp(-dt * 26); sim.p[i][0] += (at[0] - sim.p[i][0]) * kf; sim.p[i][1] += (at[1] - sim.p[i][1]) * kf; } }
        rad = lerp(rad0, WR * Rc, e); worm({ lift: 1 - s, shadow: .3 }); co({ wind: 0, hang: ease(C01((s - .35) / .65)) }, now, dt); });
    },
    // the threads wind round it until it is gone from sight
    spin(ms) {
      const p1 = sim.p.map(p => p.slice()); push(.025);
      return L.tween(ms, (s, now, dt) => { const q = ease(C01(s / .16)); for (let i = 0; i < WORM_N; i++) { sim.p[i][0] = lerp(p1[i][0], lie[i][0], q); sim.p[i][1] = lerp(p1[i][1], lie[i][1], q); }
        const w = s < .06 ? 0 : Math.pow((s - .06) / .94, .82); spin += 5.2 * sm(s * 5 - .3) * (1 - sm((s - .72) / .28)) * dt; rad = WR * Rc * lerp(1, .84, sm(s * 2)); W.group.position.z = -.03 * Rc;
        if (w < .8) worm({ pal: INK, palA: sm(s * 4), glow: 1 - .8 * sm(s * 3), shadow: .3 * (1 - s), lift: 0, sleepy: sm(s * 4) }); else W.group.visible = false;
        co({ wind: w, shadow: .5 * sm(s * 1.5) }, now, dt); }).then(() => { W.group.visible = false; W.group.position.z = 0; });
    },
    // it hangs there, breathing, while you come back out through the ring
    hold(ms) { push(.05); return L.tween(ms, (s, now, dt) => { top = lerp(2.6, .955, sm((s - .35) / .5)); co({ wind: 1, glow: .7 * sm(s * 1.6 - .3) * (.8 + .2 * Math.sin(s * 14)), live: sm(s * 2 - .6), breath: .012 * Math.sin(s * 18), shadow: .5 * (1 - sm(s * 2.2)) }, now, dt); }); },
    toRing() { L.syncRing(); ring.attach(C.group); this.g0 = [C.group.position.clone(), C.group.scale.x]; inRing = true; top = .955; L.focusAt = MID; },
    // the threads let go, one after another, and stream away; your butterfly is in there, its wings still soft and folded; they fill out, and open
    async hatch() {
      ring.add(B.group); const [p, k0] = this.g0; push(.06);
      await L.tween(700, (s, now, dt) => { const e = ease(s); C.group.position.set(p.x * (1 - e), p.y * (1 - e), 0); C.group.scale.setScalar(lerp(k0, 1, e)); co({ wind: 1, glow: .7 + .3 * Math.sin(s * Math.PI), live: 1 - s, breath: .03 * Math.exp(-Math.pow((s - .3) / .06, 2)) + .04 * Math.exp(-Math.pow((s - .75) / .06, 2)) }, now, dt); });
      C.group.position.set(0, 0, 0); C.group.scale.setScalar(1);
      await L.tween(2300, (s, now, dt) => { const w = 1 - ease(C01(s / .86)), gr = sm((s - .3) / .6); spin -= 4.6 * sm(s * 5) * (1 - sm((s - .6) / .3)) * dt;
        co({ wind: w, glow: .7 * (1 - sm(s * 2.4)), hang: 1 - ease(C01((s - .8) / .2)) }, now, dt);
        if (w < .8) B.pose({ x: 0, y: MID[1] + .015 * (1 - gr), heading: 0, roll: Math.sin(spin) * .4 * (1 - gr), flap: lerp(1.45, .06, ease(C01((s - .42) / .58))), tuck: .55 * (1 - gr), bend: .35 * (1 - gr), scale: WB * lerp(.8, 1, gr), wingScale: lerp(.55, 1, gr), thin: lerp(.12, 1, sm((s - .4) / .4)), shadow: .16 * gr, shadowOff: [5, -8] }); });
      C.group.visible = false;
      await L.tween(850, (s, now, dt) => { ph += dt * lerp(3, 22, s); const k = ease(s); L.focusAt = [0, MID[1]];
        B.pose({ x: MID[0], y: MID[1] + .02 * k, heading: 0, flap: .06 * (1 - k) + (.3 + .45 * (.5 - .5 * Math.cos(ph))) * sm(s * 1.6), scale: lerp(WB, WL, k), bend: Math.cos(ph) * .2 * k, shadow: .16, shadowOff: [5, -8] }); });
    },
    // and flies out of the ring to your hand, becoming your cursor again
    async flyOff(getMouse) {
      L.scene.attach(B.group); const p0 = [B.group.position.x, B.group.position.y], s0 = B.group.scale.x; let hd = 0, hx = p0[0], hy = p0[1];
      await L.tween(1300, (s, now, dt) => {
        const m = (getMouse && getMouse()) || [L.w * .62, L.h * .42], tx = m[0], ty = -m[1], e = ease(s), u = 1 - e, cx = (p0[0] + tx) / 2 + 140, cy = Math.max(p0[1], ty) + 170;
        const nx = u * u * p0[0] + 2 * u * e * cx + e * e * tx, ny = u * u * p0[1] + 2 * u * e * cy + e * e * ty;
        if (Math.hypot(nx - hx, ny - hy) > .5) hd += angD(Math.atan2(ny - hy, nx - hx) - Math.PI / 2, hd) * .2; hx = nx; hy = ny; ph += dt * 26;
        B.pose({ x: hx, y: hy, heading: hd * (1 - sm((s - .8) / .2)), flap: .25 + .6 * (.5 + .5 * Math.sin(ph)), bend: Math.cos(ph) * .25, scale: lerp(s0, CURSOR_PX, ease(s)), shadow: .22 * s, shadowOff: [6, -10] });
      });
      return { x: hx, y: -hy, heading: 0, scale: B.group.scale.x };
    },
  };
}

/* =========================================================
   AN EYE (CenterPiece Room 01): a glossy eyeball in real lids, sewn into the velvet. It looks where it is told,
   blinks on its own, and can close (o.shut) or open slowly (o.open)
   ========================================================= */
const EYE_VS = `${VARY} varying vec3 vO;
void main(){ vUv = uv; vO = position; vec4 mv = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal);
  vV = projectionMatrix[2][3] == 0. ? vec3(0., 0., 1.) : normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`;
let EYE_KIT = null;
function eyeKit(low) {
  if (EYE_KIT) return EYE_KIT;
  const ballFS = FSH(false) + `varying vec3 vO; uniform vec3 uIris, uScl; uniform float uPupil, uFade, uWet, uIR;
float hh(float n){ return fract(sin(n) * 43758.5453); }
void main(){ vec3 p = normalize(vO), N = normalize(vN), V = normalize(vV);
  float th = acos(clamp(p.z, -1., 1.)), an = atan(p.y, p.x);
  vec3 scl = uScl - vec3(.04, .14, .14) * smoothstep(.5, 1.5, th);                        // the white, pinker toward the back
  float vein = pow(abs(sin(an * 7. + sin(th * 9. + an * 3.) * 1.4)), 60.) * smoothstep(.75, 1.45, th);
  scl = mix(scl, vec3(.6, .16, .12), vein * .45);
  float fib = .55 + .45 * sin(an * 46. + sin(an * 9.) * 2.3) * sin(an * 13. + th * 30.);
  vec3 iris = uIris * (.62 + .5 * fib) * (1. - .4 * smoothstep(uPupil + .2, uPupil, th)) + uIris * .45 * smoothstep(uIR - .2, uIR - .06, th) * (1. - smoothstep(uIR - .06, uIR, th));
  iris *= 1. - .6 * smoothstep(uIR - .09, uIR + .01, th);                                           // the dark ring at its edge
  vec3 col = mix(iris, scl, smoothstep(uIR - .01, uIR + .03, th));
  col = mix(vec3(.01), col, smoothstep(uPupil - .02, uPupil + .015, th));                            // the pupil
  vec3 c = lit(col, N, V, 90., .7);
  vec3 L1 = normalize(vec3(-.45, .6, .68)); c += vec3(pow(max(dot(N, normalize(L1 + V)), 0.), 420.)) * 1.6 * uWet;   // wet: a sharp window of light
  gl_FragColor = vec4(c, uFade); }`;
  const skinFS = FSH(false) + `varying vec3 vO; uniform float uFade, uEdge; uniform vec3 uSkin;
void main(){ vec3 N = normalize(vN) * (gl_FrontFacing ? 1. : -1.), V = normalize(vV);
  float e = uEdge < .5 ? vUv.y : 1. - vUv.y;                                                       // 0 at the lid's edge
  float cr = uEdge < .5 ? 1. - vUv.y : vUv.y; vec3 sk = uSkin * (.97 + .03 * sin(vO.y * 22. + vO.x * 5.)) * (.82 + .18 * smoothstep(.0, .5, e)) * (1. - .25 * smoothstep(.6, 1., cr));   // soft creases, shading toward the fold
  sk = mix(vec3(.55, .2, .18), sk, smoothstep(.02, .14, e));                                        // the wet pink rim
  sk = mix(vec3(.08, .04, .03), sk, smoothstep(.0, .03, e));                                        // the lash line
  gl_FragColor = vec4(lit(sk, N, V, 30., .35), uFade); }`;
  const rimFS = FSH(false) + `uniform float uFade, uFat; uniform vec3 uSkin; void main(){ vec3 N = normalize(vN), V = normalize(vV); vec3 L1 = normalize(vec3(-.45, .6, .68));
  vec3 c = uFat > .5 ? uSkin * (.78 + .32 * max(dot(N, L1), 0.)) + vec3(pow(max(dot(N, normalize(L1 + V)), 0.), 18.) * .08) : lit(uSkin * vec3(.7, .5, .48), N, V, 24., .25);   // fat: soft and matte, like the painting
  gl_FragColor = vec4(c, uFade); }`;
  const shFS = `varying vec2 vUv; uniform float uFade; void main(){ float d = length(vUv - .5) * 2.; gl_FragColor = vec4(.02, 0., 0., (1. - smoothstep(.45, 1., d)) * .7 * uFade); }`;
  const shVS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
  EYE_KIT = {
    ball: new THREE.SphereGeometry(1, low ? 28 : 44, low ? 18 : 30), up: new THREE.SphereGeometry(1.07, low ? 28 : 40, 14, 0, Math.PI * 2, 0, Math.PI / 2),
    lo: new THREE.SphereGeometry(1.06, low ? 28 : 40, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), rim: new THREE.TorusGeometry(1.05, .11, 10, low ? 36 : 56), rimFat: new THREE.TorusGeometry(1.3, .32, 14, low ? 40 : 64), sh: new THREE.PlaneGeometry(3, 3),
    ballFS, skinFS, rimFS, shFS, shVS,
  };
  return EYE_KIT;
}
export class Eye3D {
  constructor({ iris = [.42, .62, .6], skin = [.6, .44, .38], low = false, fat = false, scl = [.86, .8, .72], wet = 1, almond = 1 } = {}) {
    const K = eyeKit(low), F = this.F = { value: 1 }, SK = new THREE.Vector3(...skin);
    const M = (fs, u, o = {}) => mat(fs, { uFade: F, ...u }, { vs: o.vs || EYE_VS, side: o.side, depthWrite: o.dw });
    this.group = new THREE.Group();
    this.shadow = new THREE.Mesh(K.sh, M(K.shFS, {}, { vs: K.shVS, dw: false })); this.shadow.position.set(.12, -.2, -1.2); this.shadow.renderOrder = -3;
    this.ball = new THREE.Mesh(K.ball, M(K.ballFS, { uIris: { value: new THREE.Vector3(...iris) }, uScl: { value: new THREE.Vector3(...scl) }, uWet: { value: wet }, uIR: { value: fat ? .66 : .5 }, uPupil: { value: fat ? .26 : .2 } })); this.ball.rotation.order = 'YXZ';
    this.up = new THREE.Mesh(K.up, M(K.skinFS, { uSkin: { value: SK }, uEdge: { value: 0 } }, { side: THREE.DoubleSide }));
    this.lo = new THREE.Mesh(K.lo, M(K.skinFS, { uSkin: { value: SK }, uEdge: { value: 1 } }, { side: THREE.DoubleSide }));
    this.rim = new THREE.Mesh(fat ? K.rimFat : K.rim, M(K.rimFS, { uSkin: { value: SK }, uFat: { value: fat ? 1 : 0 } })); if (fat) { this.rim.scale.set(almond, almond > 1.3 ? .74 : 1, .32); this.rim.position.z = -.25; } else { this.rim.scale.set(1.04, .98, .6); this.rim.position.z = -.25; }   // fat: a thick cream lid ring, as in the painting
    this.group.add(this.shadow, this.rim, this.ball, this.up, this.lo); noCull(this.group);
    this.blinkAt = 800 + Math.random() * 5000; this.bk = 0; this.lx = 0; this.ly = 0; this.openK = 1; this.fat = fat;
  }
  /* o: { x, y (scene px), r (px), look: [tx, ty] scene px or null, shut 0..1, open 0..1 (how awake), fade, dt, wide 0..1 } */
  update(o) {
    const g = this.group, dt = o.dt ?? .016; g.visible = (o.fade ?? 1) > .003; if (!g.visible) return;
    g.position.set(o.x, o.y, o.z ?? -400); g.scale.setScalar(o.r); this.F.value = o.fade ?? 1;
    if (o.look) { const dx = o.look[0] - o.x, dy = o.look[1] - o.y, D = 520 + o.r * 3; const lm = this.fat ? .26 : .55; this.lx += (Math.max(-lm, Math.min(lm, Math.atan2(dx, D))) - this.lx) * Math.min(1, dt * 7); this.ly += (Math.max(-lm * .8, Math.min(lm * .8, Math.atan2(dy, D))) - this.ly) * Math.min(1, dt * 7); }
    this.ball.rotation.set(-this.ly, this.lx, 0);
    this.blinkAt -= dt * 1000; if (this.blinkAt < 0) { this.bk = 1; this.blinkAt = 2200 + Math.random() * 6500; }
    this.bk = Math.max(0, this.bk - dt * 5.5);
    const blink = Math.sin(this.bk * Math.PI), shut = Math.max(blink, o.shut ?? 0, 1 - (o.open ?? 1)), wide = o.wide ?? 0;
    this.up.rotation.x = lerp((this.fat ? -1.12 : -.82) - wide * .25 - this.ly * .35, .14, shut);       // the upper lid follows the eye a little, and drops to close
    this.lo.rotation.x = lerp((this.fat ? .82 : .5) + wide * .15 - this.ly * .2, -.02, shut);
    this.ball.material.uniforms.uPupil.value = .2 + (o.dilate ?? 0) * .1;
  }
}
