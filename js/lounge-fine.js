/* (2026-12-27) The people of After Hours on strong graphics cards: they cast shadows on themselves and on each other, light sinks into skin, satin and sequins catch it, hair shines strand by strand.
   Only loaded there (lounge-crowd.js); phones and light laptops use the short version in lounge-people.js. */
import * as THREE from 'three';

export const KEYDIR = new THREE.Vector3(.46, .66, -.60).normalize();

/* one picture of the dance floor's depth, seen from the soft light above the decks */
export function keyShadow() {
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 16), W = 2048, H = 1024, mid = new THREE.Vector3(.9, 1, 19.8); cam.position.copy(mid).addScaledVector(KEYDIR, 8); cam.up.set(0, 1, 0); cam.lookAt(mid); cam.updateMatrixWorld();
  const v = new THREE.Vector3(), lo = new THREE.Vector3(1e9, 1e9, 1e9), hi = lo.clone().negate(); for (const x of [-5.4, 7.1]) for (const y of [0, 2.35]) for (const z of [17.0, 22.4]) { v.set(x, y, z).applyMatrix4(cam.matrixWorldInverse); lo.min(v); hi.max(v); }
  Object.assign(cam, { left: lo.x, right: hi.x, bottom: lo.y, top: hi.y, near: -hi.z - .1, far: -lo.z + .1 }); cam.updateProjectionMatrix();
  const d = new THREE.DepthTexture(W, H, THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; const target = new THREE.WebGLRenderTarget(W, H, { depthTexture: d, format: THREE.RedFormat, type: THREE.UnsignedByteType, generateMipmaps: false });
  const M = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse); return { cam, target, u: { uKeyS: { value: d }, uKeyM: { value: M }, uKeyP: { value: new THREE.Vector2(1 / W, 1 / H) } } };
}

export const FINE_VERTEX = 'varying float vAO;';
export const FINE = (LIGHT, mh = false) => `#define FIGURE${mh ? '\n  #define MH' : ''}
  precision highp sampler2DShadow;
  centroid varying vec2 vT; centroid varying vec3 vN; flat varying vec4 vC; flat varying float vP; varying float vAO, vFold; uniform float uDim, uBeat; uniform sampler2D uSkin, uCloth, uFace, uRelief; uniform sampler2DShadow uKeyS; uniform mat4 uKeyM; uniform vec2 uKeyP; uniform vec4 uPh0, uPh1;
  #include <fog_pars_fragment>
  ${LIGHT}
  const vec3 KD = vec3(${KEYDIR.toArray().map(v => v.toFixed(5)).join(', ')}), KC0 = vec3(1., .885, .80) * .60, BC = vec3(1., .60, .30) * .34, LC = vec3(1., .58, .28) * .20;
  float keyLit(vec3 p, vec3 n) { vec3 q = (uKeyM * vec4(p + n * .010 + KD * .006, 1.)).xyz; if (any(lessThan(q, vec3(0.))) || any(greaterThan(q, vec3(1.)))) return 1.; float s = 0.;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) s += texture(uKeyS, vec3(q.xy + vec2(float(x), float(y)) * uKeyP * 1.35, q.z - .0004)) * (x == 0 && y == 0 ? 2. : 1.); return s / 10.; }
  float ggx(vec3 n, vec3 v, vec3 l, float r) { vec3 h = normalize(v + l); float a = r * r, nh = max(dot(n, h), 0.), nl = max(dot(n, l), 0.), lh = max(dot(l, h), .32), d = nh * nh * (a * a - 1.) + 1.; return a * a / (3.1416 * d * d) * nl / (4. * lh * lh * (r + .5)); }
  float strand(vec3 t, vec3 h, float m) { float d = dot(t, h); return smoothstep(-1., 0., d) * pow(max(1. - d * d, 0.), m); }
  vec3 rnd(vec2 c) { vec3 p = fract(vec3(c.xyx) * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yzz) * p.zyx); }
  float bump(vec2 q) { vec2 i = floor(q), f = fract(q); f = f * f * (3. - 2. * f); return mix(mix(rnd(i).x, rnd(i + vec2(1., 0.)).x, f.x), mix(rnd(i + vec2(0., 1.)).x, rnd(i + vec2(1., 1.)).x, f.x), f.y); }
  vec3 screen(vec4 h, vec3 n) { vec3 d = h.xyz - vRW; float l = dot(d, d); return vec3(1., .62, .42) * h.w * .055 * clamp(dot(n, d) / sqrt(l) + .15, 0., 1.) / (l + .06); }
  void main() { vec3 KC = KC0 * mix(.36, 1.06, exp(-dot(vRW.xz - vec2(3.8, 19.2), vRW.xz - vec2(3.8, 19.2)) * .030));      // the light above the decks reaches less far into the room
    bool cloth = vP > 1.5 && vP < 4.5 || vP > 6.5;
    #ifdef MH      // (2026-12-31) a person with one sheet of pictures of their own: face top left, then body, eyes, teeth, lashes, hair (tools/lounge/mh_pack.py)
    bool face = vP < .5 && vT.x < .625 && vT.y > .375; vec2 uv = vT; vec4 t = texture2D(uSkin, uv);
    #else
    bool face = vP < .5 && vT.x > 1.; vec2 uv = face ? vec2(vT.x - 1., vT.y) : vT; vec4 a = texture2D(uSkin, uv), b = texture2D(uCloth, uv), f = texture2D(uFace, uv), t = cloth ? b : face ? f : a;
    #endif
    vec2 dx = dFdx(uv), dy = dFdy(uv), g = max(abs(dx), abs(dy)) * 2048.; float far = clamp(log2(max(max(g.x, g.y), 1.)), 0., 5.);
    float al_ = vP > .5 && vP < 1.5 || vP > 5.5 && vP < 6.5 ? clamp((t.a * (vP > 5.5 ? 1. - far * .08 : 1. + far * .22) - .42 + (fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(.06711, .00584)))) - .5) * ${mh ? '.05' : '.14'}) / max(fwidth(t.a), vP > 5.5 ? .08 : .15) + .5, 0., 1.) : step(.46, t.a); if (al_ < .02) discard;
    vec3 n0 = normalize(vN), v = normalize(cameraPosition - vRW); if (dot(n0, v) < 0.) n0 = -n0; vec3 n = n0, al = t.rgb * vC.rgb; float s = vC.a, foot = smoothstep(-.05, .6, vRW.y), ao = vAO, grain = 0.;
    // the way the cloth runs over the body, for folds, weave and pores
    vec3 px = dFdx(vRW), py = dFdy(vRW), c2 = cross(py, n0), c1 = cross(n0, px), T = c2 * dx.x + c1 * dy.x, B = c2 * dx.y + c1 * dy.y; float inv = inversesqrt(max(max(dot(T, T), dot(B, B)), 1e-20)); T *= inv; B *= inv;
    #ifdef MH
    if (vP < .5) { vec2 r = texture2D(uRelief, uv).rg * 2. - 1.; n = normalize(n0 + (T * r.x - B * r.y) * (face ? 1.25 : 1.15)); float fine_ = face ? 620. : 2600., near = smoothstep(1.1, .25, length(dx) * fine_); vec2 q = uv * fine_; grain = .5;      // (2026-12-31) real skin is never even: pores, patches that shine more and less, blood under the surface
      if (near > .01) { float b0 = bump(q) + .6 * bump(q * 2.1), bx = bump(q + vec2(.4, 0.)) + .6 * bump((q + vec2(.4, 0.)) * 2.1), by = bump(q + vec2(0., .4)) + .6 * bump((q + vec2(0., .4)) * 2.1); n = normalize(n - (T * (bx - b0) + B * (by - b0)) * (face ? .13 : .20) * near); grain = mix(.5, b0 * .62, near); }
      float m1 = bump(uv * (face ? 34. : 120.)), m2 = bump(uv * (face ? 90. : 330.) + 7.); grain *= .55 + .55 * m1 + .35 * m2; al *= vec3(1.) + vec3(.05, .10, .11) * (m1 * .6 + m2 * .4 - .5) * (face ? .7 : 1.6); }
    else if (cloth && vP < 6.5) { vec2 r = texture2D(uRelief, uv).rg * 2. - 1.; n = normalize(n0 + (T * r.x - B * r.y) * 1.1); }
    #else
    if (cloth && vP < 6.5) { vec2 r = texture2D(uRelief, uv).rg * 2. - 1.; n = normalize(n0 + (T * r.x + B * r.y) * .95); }
    else if (vP < 1.5) { vec2 e = vec2(1.2 / 2048.); float h0 = t.g, hx = face ? texture2D(uFace, uv + vec2(e.x, 0.)).g : texture2D(uSkin, uv + vec2(e.x, 0.)).g, hy = face ? texture2D(uFace, uv + vec2(0., e.y)).g : texture2D(uSkin, uv + vec2(0., e.y)).g; grain = vP < .5 ? 1.6 : .6; n = normalize(n0 - (T * (hx - h0) + B * (hy - h0)) * grain * smoothstep(3., .5, far));
      if (vP < .5) { float near = smoothstep(1.4, .1, far); if (near > .01) { vec2 q = uv * 2048. * .42; float b0 = bump(q) + .5 * bump(q * 2.3); n = normalize(n - (T * (bump(q + vec2(.35, 0.)) + .5 * bump((q + vec2(.35, 0.)) * 2.3) - b0) + B * (bump(q + vec2(0., .35)) + .5 * bump((q + vec2(0., .35)) * 2.3) - b0)) * .085 * near); } } }      // pores, only when you stand close
    #endif
    float nv = clamp(dot(n, v), .05, 1.), lit = keyLit(vRW, n0), edge = pow(1. - nv, 4.); vec3 back = reflect(-v, n), E = roomE(n) + fixedE(n), R = roomE(normalize(back + n * .6)) + fixedE(normalize(back + n * .6)), sky = vec3(1., .80, .64) * (.026 + .050 * (n.y * .5 + .5)); E += sky; R += sky * .8;
    vec3 lb = normalize(vec3(-7.3, 2.6, clamp(vRW.z + 1., 23., 29.)) - vRW), lp = normalize(uLamp - vRW), lt = normalize(vec3(0., 2.6, 30.2) - vRW), h = normalize(v + KD); float kd = dot(n, KD), kg = dot(n0, KD); vec3 c;
    float up_ = smoothstep(1.24, 1.46, vRW.y); if (vP < .5 || vP > 4.5 && vP < 6.5) ao = mix(ao, 1., (vP > 4.5 && vP < 5.5 ? .18 : .55) * up_);      // faces never sink into their own shadow
    if (vP < .5) { float fo = clamp(vFold, -.35, 1.); al *= mix(vec3(1.), vec3(.60, .44, .38), max(fo, 0.) * .75) * (1. - min(fo, 0.) * .12); ao *= 1. - .45 * max(fo, 0.);      // smile lines and lids: darker and warmer where the skin folds
      // skin: red light travels furthest, so shadows end warm and thin edges glow
      vec3 w = vec3(.40, .17, .10), d = clamp((mix(vec3(kd), vec3(kg), vec3(.85, .45, .25)) + w) / (1. + w), 0., 1.); d *= d * .35 + .65; vec3 sh = vec3(sqrt(lit), lit, lit * lit * .5 + lit * .5), occ = pow(vec3(ao), vec3(.75, 1.15, 1.3));
      c = al * (KC * d * sh * mix(vec3(1.), occ, .45) + E * occ); c += al * vec3(.75, .20, .10) * R * pow(1. - nv, 1.8) * ${mh ? '(face ? .16 : .09)' : '.22'} * ao;
      float F = .030 + ${mh ? '.30' : '.55'} * pow(1. - nv, 5.), sp = mix(.55, 1.25, smoothstep(${mh ? '.03, .22' : '.25, .75'}, t.g)) * ${mh ? '(face ? .74 : .40) * (.35 + 1.3 * grain)' : '(face ? 1. : .55)'} * mix(.25, 1., smoothstep(.012, .060, al.g)); vec3 sh_ = sp * ((ggx(n, v, KD, ${mh ? '(face ? .56 : .66)' : '.56'}) * .80 + ggx(n, v, KD, ${mh ? '(face ? .36 : .48)' : '.34'}) * .16) * KC * lit + ggx(n, v, lb, ${mh ? '(face ? .48 : .60)' : '.45'}) * BC * ao + ggx(n, v, lp, ${mh ? '(face ? .48 : .60)' : '.45'}) * LC * ao + ggx(n, v, lt, .45) * uTV * .5 * ao) * .15 + R * F * .22 * ao; c += sh_ / (1. + dot(sh_, vec3(.33)) * 3.2);      // shine rolls off softly, it never turns into a white patch
      { float wet = s * smoothstep(.012, .060, al.g) * ${mh ? 'smoothstep(1.10, 1.60, vRW.y)' : '(face ? 1. : .16 * smoothstep(1.25, 1.42, vRW.y))'} * (.35 + .65 * smoothstep(-.1, .55, n0.y + .25)) * (.8 + .3 * smoothstep(.2, .8, bump(uv * 40.))); c = mix(c, c * vec3(.93, .90, .88), wet * .5); vec3 gl = wet * ((ggx(n, v, KD, .23) * .55 + ggx(n, v, KD, .36) * .5) * KC * lit + (ggx(n, v, lb, .27) * BC + ggx(n, v, lp, .27) * LC) * ao + R * F * 1.2) * .055; c += gl / (1. + dot(gl, vec3(.33)) * 14.); }      // warm from dancing: a thin shine on forehead, nose, neck and shoulders
      c += vec3(.030, .022, .017) * (KC * (.35 + .65 * lit) * clamp(kg + .5, 0., 1.) + R) * pow(1. - nv, 2.6) * 1.4 * ao;      // the finest hairs on skin catch light along the edge
      c += al * vec3(1., .85, .72) * ${mh ? '.25' : '(face ? .27 : .22)'} * up_ * (.45 + .55 * nv); }
    else if (vP < 1.5) {                                   // hair: two shines along every strand, one white, one its own colour
      vec3 k = normalize(vec3(0., -1., 0.) + n0 * n0.y + vec3(1e-4)); float j = (t.r - .45); vec3 k1 = normalize(k + n0 * (j * .55 + .10)), k2 = normalize(k + n0 * (j * .55 - .14)); float deep = ao * ao, wd = clamp((kg + .35) / 1.35, 0., 1.); al *= .40 + 1.05 * t.r;
      c = al * (KC * wd * mix(${mh ? '.42' : '.25'}, 1., lit) * mix(.5, 1., deep) * .85 + E * deep * 1.05); vec3 hb = normalize(v + lb), hl = normalize(v + lp), tint = al * 2.6 + .006;
      c += ((strand(k1, h, 160.) * (.018 + al * .55) + strand(k2, h, 34.) * tint * .30) * KC * lit * smoothstep(-.2, .5, kg) + (strand(k1, hb, 90.) * (.014 + al * .4) + strand(k2, hb, 26.) * tint * .24) * BC * 1.6 + (strand(k1, hl, 90.) * (.012 + al * .35) + strand(k2, hl, 26.) * tint * .20) * LC * 1.6) * (.45 + .75 * t.r) * deep; c += al * R * edge * .9 * deep; }
    else if (vP < 4.5 || vP > 6.5) {
      bool gold = vP > 6.5, seq = vP < 2.5 && s > .77; float wrap = clamp((kd + .10) / 1.10, 0., 1.);
      if (gold) { c = vC.rgb * (R * 1.3 + (ggx(n, v, KD, .28) * KC * lit + ggx(n, v, lb, .28) * BC + ggx(n, v, lp, .28) * LC) * 1.1) * ao; }
      else if (seq) {                                      // sequins: small discs sewn at slightly different angles
        vec2 cell = uv * 3900.; cell.x += mod(floor(cell.y), 2.) * .5; vec2 id = floor(cell), q = fract(cell) - .5; float fine_ = smoothstep(1.6, .35, max(length(dFdx(cell)), length(dFdy(cell)))); vec3 r3 = rnd(id) - .5; vec3 m = normalize(n + (T * r3.x + B * r3.y) * .95); float disc = smoothstep(.52, .40, length(q)); vec3 col = al * .9 + vC.rgb * .35;
        vec3 sp = ggx(m, v, KD, .30) * KC * lit + ggx(m, v, lb, .30) * BC * 1.3 + ggx(m, v, lp, .30) * LC * 1.3 + ggx(m, v, lt, .30) * uTV; vec3 far_ = ggx(n, v, KD, .58) * KC * lit + ggx(n, v, lb, .58) * BC * 1.3 + ggx(n, v, lp, .58) * LC; vec3 tw = rnd(floor(uv * 1500.)); float spark = pow(fract(tw.x + dot(v, vec3(3.1, 2.3, 4.7)) * 1.7 + dot(n, KD) * 1.3), 24.) * (1. - fine_);
        c = vC.rgb * (KC * wrap * lit * .30 + E * .42) * ao + col * (mix(far_ * 1.4, sp * disc * 1.7, fine_) + spark * (KC * lit + R) * 1.1 + (roomE(m) + fixedE(m)) * .5) * ao; }
      else {
        float satin = smoothstep(.40, .62, s) * step(vP, 3.5), rough = vP > 3.5 ? mix(.80, .30, s) : mix(mix(.82, .42, s), .53, satin); vec3 F0 = mix(vec3(.035), al * .80 + .012, satin);
        c = al * (KC * wrap * lit * mix(1., .72, satin) + E * mix(1., .85, satin)) * mix(1., ao, .9);
        c += F0 * ((ggx(n, v, KD, rough) + ggx(n, v, KD, min(rough * 1.8, .9)) * .5) * KC * lit + ggx(n, v, lb, rough) * BC * 1.4 + ggx(n, v, lp, rough) * LC * 1.4 + ggx(n, v, lt, rough) * uTV * .6) * mix(2.0, 2.3, satin) * ao + F0 * R * (.35 + 1.8 * edge) * mix(.5, 1.0, satin) * ao; c += al * (E + KC * lit * .4) * pow(1. - nv, 3.) * mix(.45, .12, satin) * ao; } }
    else if (vP < 5.5) { vec3 rf = reflect(-v, n0); c = al * (KC * clamp(kg * .5 + .5, 0., 1.) * mix(.62, 1., lit) * 1.25 + E * 1.05 + vec3(1., .88, .78) * .13) * mix(.75, 1., ao) * mix(1., .62, smoothstep(.0, .6, n0.y));      // (the upper lid shades the eye)
      c += (pow(max(dot(rf, KD), 0.), 420.) * 5. * KC + pow(max(dot(rf, lb), 0.), 160.) * 1.6 * BC + pow(max(dot(rf, lt), 0.), 90.) * uTV * .5) * mix(.6, 1., lit) + (roomE(rf) + fixedE(rf)) * (.045 + .5 * pow(1. - max(dot(n0, v), 0.), 4.)); { vec3 kp = normalize(KD - v * dot(KD, v)); float iris = smoothstep(.62, .30, dot(t.rgb, vec3(.33))); c += al * vec3(1.5, 1.1, .8) * iris * pow(clamp(dot(n0, normalize(v * 1.6 - kp * .8)), 0., 1.), 26.) * .85 * KC * mix(.4, 1., lit); c += pow(max(dot(rf, normalize(KD + vec3(.42, -.25, .1))), 0.), 700.) * 1.6 * KC; } }      // light goes through the clear front and wakes the far side of the iris
    else c = al * (KC * clamp(kg, 0., 1.) * lit + E) * .8;
    // a thin line of warm light from the bar and the lamp behind them
    c += (vP > .5 && vP < 1.5 ? vec3(.30, .26, .24) * (.4 + t.r) : vec3(1.)) * pow(1. - nv, 3.) * mix(.3, 1., foot) * ao * (vec3(1., .60, .30) * .085 * smoothstep(-.1, .8, dot(n, lb)) + vec3(1., .52, .24) * .10 * smoothstep(-.1, .8, dot(n, lp)) + uTV * .16 * smoothstep(-.1, .8, dot(n, lt))) * (.8 + .4 * uBeat);
    if (uPh0.w + uPh1.w > .01) c += (al + (vP > 4.5 && vP < 5.5 ? .02 : 0.)) * (screen(uPh0, n) + screen(uPh1, n)) * mix(.6, 1., ao);      // the glow of a phone on whoever looks at it
    c = c / (1. + max(0., dot(c, vec3(.33)) - .55)); gl_FragColor = vec4(c * uDim, al_);
    #include <fog_fragment>
  }`;
