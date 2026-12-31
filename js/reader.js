/* =========================================================
   HALL 04: READING (2026-12-29, his call)
   A click on a book takes you straight above it: the whole spread, flat, as sharp as the screen can show, in the file's own colours,
   with a little of the desk round it. Right turns on, left turns back, as fast as you click. The last turn lays the back cover on the
   left and the view goes back up. While you read, the museum round the book stands still (one picture of the desk), so every bit of the
   graphics card goes to the pages: it runs smoothly on any laptop or phone, and costs nothing at all while no page moves.
   ========================================================= */
import * as THREE from 'three';
import { DEVICE } from './device.js';
import { TRUE_COLOUR } from './true-colour.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const DIRECT = { value: 0 };   // 0: drawn inside the museum's picture (corrected for its film curve); 1: drawn straight to the screen
const PHONE = DEVICE.mobile;
const one = (() => { let t; return () => t || (t = (() => { const d = new THREE.DataTexture(new Uint8Array([240, 238, 234, 255]), 1, 1); d.colorSpace = THREE.SRGBColorSpace; d.needsUpdate = true; return d; })()); })();

/* ---------- materials: raw shaders, so the same compiled ones serve the museum and the reading view ---------- */
const HEAD = `precision highp float; uniform mat4 modelViewMatrix, projectionMatrix; in vec3 position; in vec2 uv; out vec2 vUv;`;
const FRAG = `precision highp float; uniform float uDirect; in vec2 vUv; out vec4 o;
  ${TRUE_COLOUR}
  vec3 enc(vec3 c){ c=clamp(c,0.,1.); return mix(c*12.92, 1.055*pow(max(c,vec3(1e-5)),vec3(.41666))-.055, step(vec3(.0031308),c)); }
  vec3 show(vec3 c){ return uDirect>.5 ? enc(c) : trueColour(min(c,vec3(1.))); }
  float sha(float a){ return uDirect>.5 ? 1.-pow(1.-a,.4545) : a; }`;
const raw = (vs, fs, uniforms, o = {}) => { const m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vs, fragmentShader: fs, uniforms: { uDirect: DIRECT, ...uniforms }, ...o }); m.userData.noWhite = true; return m; };

/* one leaf of a book. t = 0 lies on the right, 1 on the left. It bends like paper: the outer edge goes first, the bottom corner a little ahead */
const BEND = `const float PI=3.14159265;
  float eas(float x){ x=clamp(x,0.,1.); return .5-.5*cos(PI*x); }
  vec2 leaf(float s, float t, out float a){ float aE=PI*eas(t*1.28), aS=PI*eas((t-.22)*1.28), b=aE-aS; a=aS+b*s;
    return abs(b)<.004 ? vec2(cos(a),sin(a))*s : vec2(sin(aS+b*s)-sin(aS), cos(aS)-cos(aS+b*s))/b; }`;
const leafAt = (s, t) => { const E = x => .5 - .5 * Math.cos(Math.PI * clamp(x, 0, 1)), aE = Math.PI * E(t * 1.28), aS = Math.PI * E((t - .22) * 1.28), b = aE - aS; return Math.abs(b) < .004 ? [Math.cos(aS) * s, Math.sin(aS) * s] : [(Math.sin(aS + b * s) - Math.sin(aS)) / b, (Math.cos(aS) - Math.cos(aS + b * s)) / b]; };
const pageMat = () => raw(`${HEAD} uniform vec2 uSize; uniform float uT,uZ,uLead; out float vA;
  ${BEND}
  void main(){ vUv=uv; float t=clamp(uT+uLead*(.5-uv.y)*uT*(1.-uT)*.55,0.,1.); vec2 p=leaf(position.x,t,vA)*uSize.x;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p.x,position.y*uSize.y,p.y+uZ,1.); }`,
`${FRAG} uniform sampler2D uSheet,uHF,uHB; uniform vec4 uRF,uRB; uniform float uWF,uWB,uT; uniform vec2 uGut,uHinge; uniform vec3 uCast; in float vA;
  void main(){
    bool f=gl_FrontFacing; vec2 q=f?vUv:vec2(1.-vUv.x,vUv.y); float s=vUv.x, w=f?uWF:uWB; vec4 R=f?uRF:uRB;
    vec3 c=w<.999?texture(uSheet,R.xy+R.zw*clamp(q,vec2(.004),vec2(.996))).rgb:vec3(0.); if(w>.001){ vec3 h=f?texture(uHF,q,-.7).rgb:texture(uHB,q,-.7).rgb; c=mix(c,h,w); }
    float gut=f?uGut.x:uGut.y, hin=f?uHinge.x:uHinge.y, n=f?cos(vA)+.34*sin(vA):-cos(vA)-.20*sin(vA), fl=smoothstep(0.,.10,uT)*(1.-smoothstep(.90,1.,uT));
    float k=mix(1.,.56+.44*clamp(n,0.,1.04),fl);                                   // the light on a page while it is in the air; none of it once it lies flat
    k*=1.-gut*(.24*exp(-s*34.)+.09*exp(-s*9.));                                     // the fold in the middle
    k*=1.-hin*.20*exp(-pow((s-.021)/.0042,2.))+hin*.05*exp(-pow((s-.030)/.005,2.));  // the crease a cover bends at
    k*=1.-uCast.z*(1.-smoothstep(uCast.x,uCast.x+uCast.y,s));                        // the shadow of the page above
    o=vec4(show(c*k),1.); }`,
  { uSize: { value: new THREE.Vector2(1, 1) }, uT: { value: 0 }, uZ: { value: 0 }, uLead: { value: 1 }, uSheet: { value: one() }, uHF: { value: one() }, uHB: { value: one() }, uRF: { value: new THREE.Vector4(0, 0, 1, 1) }, uRB: { value: new THREE.Vector4(0, 0, 1, 1) }, uWF: { value: 0 }, uWB: { value: 0 }, uGut: { value: new THREE.Vector2(1, 1) }, uHinge: { value: new THREE.Vector2(0, 0) }, uCast: { value: V3(0, .1, 0) } }, { side: THREE.DoubleSide });

/* the block of paper under the pages: its cut edges fan out a little as the book opens, so you see how far in you are */
const blockMat = () => raw(`${HEAD} uniform vec4 uB; uniform float uTk,uSide; out float vD;
  void main(){ vUv=uv; vD=position.z; float g=vD; gl_Position=projectionMatrix*modelViewMatrix*vec4(uSide*position.x*(uB.x+uB.z*g), position.y*(uB.y+uB.w*g*2.), -.0003-uTk*g, 1.); }`,
`${FRAG} uniform vec3 uInk; in float vD; float h(float x){ return fract(sin(x*91.7)*4375.5); }
  void main(){ float l=vD*46., i=floor(l), a=mix(h(i),h(i+1.),smoothstep(.3,.7,fract(l))); vec3 c=uInk*(.80+.20*a)*(1.-.28*vD); o=vec4(show(c),1.); }`,
  { uB: { value: new THREE.Vector4(1, 1, 0, 0) }, uTk: { value: .01 }, uSide: { value: 1 }, uInk: { value: new THREE.Color('#efeae0') } }, { side: THREE.DoubleSide });
const flatMat = col => raw(`${HEAD} void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`, `${FRAG} uniform vec3 uCol; uniform float uRound; void main(){ float k=mix(1.,.62+.62*sin(3.14159*clamp(vUv.x,0.,1.)),uRound); o=vec4(show(uCol*k),1.); }`, { uCol: { value: new THREE.Color(col) }, uRound: { value: 0 } }, { side: THREE.DoubleSide });
/* a soft shadow of a flat rectangle, tight where it touches, wide around */
const shadeMat = () => raw(`${HEAD} uniform vec2 uHalf; out vec2 vP; void main(){ vUv=uv; vP=position.xy*2.*(uHalf+.09); gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,0.,1.); }`,
`${FRAG} uniform vec2 uHalf; uniform float uOp; in vec2 vP; float bx(vec2 p,float w){ vec2 q=smoothstep(-w,w,uHalf-abs(p)); return q.x*q.y; }
  void main(){ float a=.50*bx(vP-vec2(.003,-.004),.009)+.42*bx(vP-vec2(.008,-.014),.048); o=vec4(vec3(.05,.035,.02)*(uDirect>.5?1.:.2),sha(clamp(a,0.,.86)*uOp)); }`,
  { uHalf: { value: new THREE.Vector2(.1, .1) }, uOp: { value: 1 } }, { transparent: true, depthWrite: false });
/* the same, but following a cut outline (the lid's round corners, the donut on its tongue) */
const cutShade = (map, w, h) => raw(`${HEAD} uniform vec2 uHalf; out vec2 vP; void main(){ vUv=uv; vP=position.xy*2.*(uHalf+.06); gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,0.,1.); }`,
`${FRAG} uniform sampler2D uF; uniform vec2 uHalf; uniform float uOp; in vec2 vP;
  float al(vec2 p){ vec2 q=p/uHalf*.5+.5, e=step(vec2(0.),q)*step(q,vec2(1.)); return textureLod(uF,clamp(q,0.,1.),4.).a*e.x*e.y; }
  float bl(vec2 p,float r){ float a=0.; for(int i=0;i<20;i++){ float k=float(i)+.5, t=k*2.39996, d=r*sqrt(k/20.); a+=al(p+d*vec2(cos(t),sin(t))); } return a/20.; }
  void main(){ float a=.50*bl(vP-vec2(.003,-.004),.011)+.36*bl(vP-vec2(.007,-.012),.042); o=vec4(vec3(.05,.035,.02)*(uDirect>.5?1.:.2),sha(clamp(a,0.,.86)*uOp)); }`,
  { uF: { value: map }, uHalf: { value: new THREE.Vector2(w / 2, h / 2) }, uOp: { value: 1 } }, { transparent: true, depthWrite: false });
/* a printed card with a cut outline (the fold-out, the two covers): smooth edges, its light follows the way it is turned */
const cardMat = (front, back, o = {}) => raw(`${HEAD} uniform vec2 uAx; uniform float uAng; out float vL; void main(){ vUv=uv; vL=1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
`${FRAG} uniform sampler2D uF,uHi; uniform float uW,uAng,uTint,uCut,uBlur; uniform vec2 uAx; uniform vec4 uCastC;
  void main(){ vec4 t=texture(uF,vUv,-.6+uBlur); if(uW>.001) t=mix(t,texture(uHi,vUv,-.7+uBlur),uW); float a=t.a;
    if(uCut>.5){ if(uDirect>.5){ a=clamp((a-.5)/max(fwidth(a),.0001)+.5,0.,1.); if(a<.03) discard; } else if(a<.5) discard; }
    float k=mix(1.,.60+.40*clamp(abs(cos(uAng))+.25*sin(uAng)*uAx.x,0.,1.),step(.001,abs(sin(uAng))));
    if(uCastC.w>0.){ float d=uAx.y>.5?vUv.y:vUv.x; k*=1.-uCastC.w*(1.-smoothstep(uCastC.x,uCastC.x+uCastC.y,uCastC.z>0.?d:1.-d)); }
    o=vec4(show(t.rgb*k*uTint),uCut>.5&&uDirect>.5?a:1.); }`,
  { uF: { value: front || one() }, uHi: { value: one() }, uW: { value: 0 }, uAng: { value: 0 }, uTint: { value: o.tint ?? 1 }, uCut: { value: o.cut ? 1 : 0 }, uBlur: { value: 0 }, uAx: { value: new THREE.Vector2(1, 0) }, uCastC: { value: new THREE.Vector4(0, .1, 1, 0) } }, { side: back ? THREE.DoubleSide : THREE.FrontSide, alphaToCoverage: !!o.cut });

const quiet = o => { o.raycast = () => {}; o.frustumCulled = false; return o; };

/* ---------- the sharp pages: fetched round the page you are on, unpacked off the main thread, one to the card per frame, the far ones let go ---------- */
class Pages {
  constructor(world, dir, n, ph) { this.w = world; this.dir = dir; this.n = n; this.ph = ph; this.m = new Map(); this.busy = 0; this.q = []; this.on = false; }
  url(p) { return `${this.dir}r/p${String(p).padStart(2, '0')}.webp`; }
  want(k, dir) {   // the opening k: its two pages first, then the way you are going, then back
    if (!this.on) return; const a = [2 * k - 1, 2 * k], d = dir < 0 ? -1 : 1, L = [...a];
    for (let i = 1; i <= (PHONE ? 1 : 3); i++) L.push(2 * (k + d * i) - 1, 2 * (k + d * i)); L.push(2 * (k - d) - 1, 2 * (k - d));
    this.list = L.filter((p, i) => p >= 0 && p < this.n && L.indexOf(p) === i); this.pump();
    const keep = PHONE ? 8 : 16; if (this.m.size > keep) { const far = [...this.m.keys()].filter(p => !this.list.includes(p)).sort((x, y) => Math.abs(y - 2 * k) - Math.abs(x - 2 * k)); for (const p of far.slice(0, this.m.size - keep)) this.drop(p); }
  }
  drop(p) { const e = this.m.get(p); if (!e) return; e.dead = true; e.bmp?.close?.(); e.tex?.dispose(); this.m.delete(p); }
  pump() {
    for (const p of this.list || []) { if (this.busy >= 3) return; if (this.m.has(p)) continue; const e = { w: 0 }; this.m.set(p, e); this.busy++;
      const opt = { imageOrientation: 'flipY', premultiplyAlpha: 'none' }; const low = this.w.gpu.tier === 'low', hh = PHONE ? 1200 : low ? clamp(Math.ceil(innerHeight * Math.min(devicePixelRatio || 1, 2) * .92 / 16) * 16, 900, 1600) : 0; if (hh && hh < 1600) { opt.resizeHeight = hh; opt.resizeWidth = Math.round(hh * this.ph); opt.resizeQuality = 'high'; }   // (built-in graphics: as many pixels as the screen shows, no more)
      fetch(this.url(p)).then(r => { if (!r.ok) throw 0; return r.blob(); }).then(b => createImageBitmap(b, opt)).then(b => { if (e.dead) return b.close?.(); e.bmp = b; this.q.push([p, e]); }).catch(() => { if (!e.dead) { this.m.delete(p); this.bad = (this.bad || 0) + 1; } }).finally(() => { this.busy--; if ((this.bad || 0) < 12) this.pump(); this.w.reader?.wake(); }); }
  }
  step(dt, moving) {   // true while something still changes
    let live = this.q.length > 0;
    const low = this.w.gpu.tier === 'low'; if (this.q.length && !(low && this.gap-- > 0) && !(moving && low && !this.list?.slice(0, 2).includes(this.q[0][0]))) { this.gap = 2; const [, e] = this.q.shift(); if (!e.dead) { const b = e.bmp, t = new THREE.Texture(b); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true;
      try { this.w.renderer.initTexture(t); } catch (_) {} t.image = { width: b.width, height: b.height }; b.close?.(); e.bmp = null; e.tex = t; } }
    for (const e of this.m.values()) if (e.tex && e.w < 1) { e.w = Math.min(1, e.w + dt / .14); live = true; }
    return live;
  }
  get(p) { const e = this.m.get(p); return e?.tex ? e : null; }
  open() { this.on = true; this.bad = 0; }
  shut() { this.on = false; for (const p of [...this.m.keys()]) this.drop(p); this.q.length = 0; this.list = null; }
}

/* =========================================================
   A bound book
   ========================================================= */
export function makeBook(world, bk, load, B, pw, ph, id) {
  const N = B.n, M = N / 2, K = M, T = B.thick, hard = B.hard ? .0036 : 0, dir = `assets/editorial/${id}/`;
  const sheet = load('sheet.webp'); sheet.generateMipmaps = false; sheet.minFilter = THREE.LinearFilter; const [cols, rows] = B.sheet, rect = p => new THREE.Vector4((p % cols) / cols, 1 - (Math.floor(p / cols) + 1) / rows, 1 / cols, 1 / rows);
  const cover = load('p00.jpg'), pages = new Pages(world, dir, N, pw / ph);
  const geo = new THREE.PlaneGeometry(1, 1, 44, PHONE ? 4 : 8); geo.translate(.5, 0, 0);
  const pool = [], leaves = 14, blank = one();
  for (let i = 0; i < leaves; i++) { const m = quiet(new THREE.Mesh(geo, pageMat())); m.material.uniforms.uSheet.value = sheet; m.visible = false; m.name = 'leaf'; bk.add(m); pool.push(m); }
  // the paper block's three cut sides, per half
  const side = s => { const g = new THREE.BufferGeometry(), P = [], ix = []; const quad = (a, b) => { const o = P.length / 3; P.push(...a, 0, ...b, 0, ...b, 1, ...a, 1); ix.push(o, o + 1, o + 2, o, o + 2, o + 3); }; quad([0, -.5], [1, -.5]); quad([1, -.5], [1, .5]); quad([1, .5], [0, .5]);
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(ix);
    const m = quiet(new THREE.Mesh(g, blockMat())); m.material.uniforms.uSide.value = s; m.material.uniforms.uTk.value = T; bk.add(m); return m; };
  const block = [side(-1), side(1)];
  const board = s => { const g = new THREE.PlaneGeometry(1, 1); g.translate(s * .5, 0, 0); const m = quiet(new THREE.Mesh(g, flatMat(B.cover))); m.position.z = -T - .0004; bk.add(m); return m; }, boards = [board(-1), board(1)];
  const under = [-1, 1].map(s => { const m = quiet(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), shadeMat())); m.position.set(s * pw / 2, 0, -T - .0009); m.renderOrder = -2; m.material.uniforms.uHalf.value.set(pw / 2, ph / 2); bk.add(m); return m; });
  const SP = Math.max(.0018, T * .24), spine = quiet(new THREE.Mesh(new THREE.PlaneGeometry(SP, ph + hard * 2), flatMat(B.spine || B.cover))); spine.material.uniforms.uRound.value = 1; bk.add(spine);

  const t = new Float32Array(M); let rate = 1, lead = 1, snd = 0;
  const st = { mode: 'book', id, k: 0, K, N, M, W: pw, H: ph, zPage: 0, zDesk: -T - .0009, pages, sheet: { url: dir + 'sheet.webp', cols, rows }, t };
  st.region = portrait => portrait ? { x: (st.half ? 1 : -1) * pw / 2, y: 0, w: pw, h: ph } : { x: 0, y: 0, w: pw * 2, h: ph };
  st.span = () => ({ x: 0, y: 0, w: pw * 2, h: ph });
  st.half = 1;   // (tall screens show one page at a time: 1 the right one, 0 the left)
  st.start = () => { pages.open(); if (st.k >= K) st.go(0); st.half = 1; pages.want(st.k, 1); };
  st.stop = () => { pages.shut(); for (let i = 0; i < M; i++) t[i] = 0; st.k = 0; st.half = 1; paint(); };
  st.go = k => { k = clamp(k, 0, K); if (k === st.k) return false; lead = k > st.k ? 1 : -1; st.k = k; pages.want(k, lead); world.ui.sound?.pageTurn?.(); snd = 0; st.half = k === 0 ? 1 : k === K ? 0 : lead > 0 ? 0 : 1; st.changed?.(); return true; };
  st.turn = d => { if (st.tall) { if (d > 0 && st.k > 0 && st.k < K && !st.half) { st.half = 1; return true; } if (d < 0 && st.k > 0 && st.k < K && st.half) { st.half = 0; return true; } } return st.go(st.k + d); };
  st.shut = () => st.k === K && t[M - 1] >= 1;
  st.moving = () => { for (let i = 0; i < M; i++) if (t[i] !== (i < st.k ? 1 : 0)) return true; return false; };
  st.tick = dt => {
    let left = 0; for (let i = 0; i < M; i++) if (t[i] !== (i < st.k ? 1 : 0)) left++;
    if (left) {   // one page: unhurried. More on the way: quicker, each starting as soon as the one before is clear of it
      const D = left >= 9 ? .30 : left >= 4 ? .38 : left >= 2 ? .46 : .72, gap = left >= 9 ? .055 : left >= 4 ? .13 : .15; rate += (1 / D - rate) * (1 - Math.exp(-dt * 16)); const s = dt * rate;
      for (let i = 0; i < M; i++) if (i < st.k && t[i] < 1) { const room = i ? t[i - 1] >= 1 ? 1 : t[i - 1] - gap : 1; if (room > t[i]) t[i] = Math.min(1, t[i] + s, Math.max(t[i], room)); }
      for (let i = M - 1; i >= 0; i--) if (i >= st.k && t[i] > 0) { const room = i < M - 1 ? t[i + 1] <= 0 ? 0 : t[i + 1] + gap : 0; if (room < t[i]) t[i] = Math.max(0, t[i] - s, Math.min(t[i], room)); }
      snd += dt; if (left > 1 && snd > .11) { snd = 0; world.ui.sound?.pageTurn?.(); }
    } else rate = 1 / .72;
    const more = pages.step(dt, left > 1); paint(); return left > 0 || more;
  };
  const face = (u, F, p) => { const e = p >= 0 && p < N ? pages.get(p) : null, r = rect(clamp(p, 0, N - 1)); u['uR' + F].value.copy(r); if (e) { u['uH' + F].value = e.tex; u['uW' + F].value = p === 0 && cover.image ? 1 : e.w; } else if (p === 0) { u['uH' + F].value = cover; u['uW' + F].value = cover.image ? 1 : 0; } else { u['uH' + F].value = blank; u['uW' + F].value = 0; } };
  const paint = () => {
    let a = 0; while (a < M && t[a] >= 1) a++; let b = M; while (b > a && t[b - 1] <= 0) b--;   // [a, b): the pages in the air
    const L = []; if (a > 1) L.push(a - 2); if (a > 0) L.push(a - 1); let air = []; for (let i = a; i < b; i++) air.push(i); if (air.length > leaves - 4) { const st_ = air.length / (leaves - 4), k_ = []; for (let j = 0; j < leaves - 4; j++) k_.push(air[Math.floor(j * st_)]); air = k_; } L.push(...air); if (b < M) L.push(b); if (b + 1 < M) L.push(b + 1);
    const sum = t.reduce((x, y) => x + y, 0), f = sum / M, op = clamp(Math.min(sum, M - sum) * 1.4, 0, 1), edge = (i, right) => { const [x, z] = leafAt(1, t[i]); return [Math.max(0, right ? x : -x), z]; };
    const castR = b > a ? edge(b - 1, true) : null, castL = b > a ? edge(a, false) : null;
    pool.forEach((m, j) => { const i = L[j]; if (i == null) { m.visible = false; return; } m.visible = true; const u = m.material.uniforms, cov = i === 0 || i === M - 1 ? hard : 0, x = t[i];
      u.uT.value = x; u.uLead.value += (lead - u.uLead.value) * .2; u.uSize.value.set(pw + cov, ph + cov * 2); face(u, 'F', 2 * i); face(u, 'B', 2 * i + 1);
      u.uZ.value = lerp((M - i) * 2.2e-5, i * 2.2e-5, x); const shutF = i === 0 ? 1 - smooth(x * 6) : 0, shutB = i === M - 1 ? 1 - smooth((1 - x) * 6) : 0; u.uGut.value.set(1 - shutF, 1 - shutB); u.uHinge.value.set(shutF, shutB);
      const c = i >= b ? castR : i < a ? castL : null; if (c && c[0] < 1.4) u.uCast.value.set(c[0], .05 + c[1] * .42, .34 * smooth(c[1] * 5)); else u.uCast.value.z = 0; });
    for (const s of [0, 1]) { const has = s ? smooth((M - sum) * 1.6) : smooth((sum - .4) * 1.7), share = s ? 1 - f : f, d = T * .30 * share * op, bl = block[s], u = bl.material.uniforms, there = s ? b < M || t[M - 1] < .5 : a > 0;
      bl.visible = there; u.uB.value.set(pw - .0004, ph - .0006, d, d * .3); boards[s].visible = there && !!hard; boards[s].scale.set(pw + hard + d * .3, ph + hard * 2, 1); under[s].material.uniforms.uOp.value = has; under[s].visible = has > .01; }
    const front = t[0] < .02, back = t[M - 1] > .98; spine.visible = front || back; spine.position.set(front ? -SP / 2 : SP / 2, 0, -.0006);
  };
  st.paint = paint; paint(); return st;
}

/* =========================================================
   INKED: two covers. One at a time, full height
   ========================================================= */
export function makeCovers(world, bk, load, B, pw, ph, id) {
  const dir = `assets/editorial/${id}/`, pages = new Pages(world, dir, 2, pw / ph), T = .0062, GAP = .016;
  pages.want = function () { if (!this.on) return; this.list = st.k ? [1, 0] : [0, 1]; this.pump(); };
  const st = { mode: 'covers', id, k: 0, K: 1, N: 2, W: pw, H: ph, zPage: 0, zDesk: -.009, pages, sheet: { url: dir + 'sheet.webp', cols: 2, rows: 1 } }, tilt = [0, 0], fo = [1, 1];
  const m = [-1, 1].map((sx, j) => { const g = new THREE.Group(); g.position.set(sx * (pw / 2 + GAP), 0, 0); g.rotation.z = tilt[j]; bk.add(g);
    const face = quiet(new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), cardMat(load(`p0${j}.jpg`)))); g.add(face);
    const bl = quiet(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), flatMat('#e6e0d4'))); bl.scale.set(pw - .001, ph - .001, T); bl.position.z = -T / 2 - .0004; g.add(bl);
    const s = quiet(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), shadeMat())); s.material.uniforms.uHalf.value.set(pw / 2, ph / 2); s.position.z = -T - .0012; s.renderOrder = -2; g.add(s); return { g, face }; });
  st.half = 0; st.region = () => ({ x: (st.k ? 1 : -1) * (pw / 2 + GAP), y: 0, w: pw, h: ph }); st.span = () => ({ x: 0, y: 0, w: pw * 2 + GAP * 2, h: ph });
  st.start = side => { pages.open(); st.k = side > 0 ? 1 : 0; pages.want(); st.changed?.(); }; st.stop = () => { pages.shut(); st.k = 0; m.forEach((q, j) => { fo[j] = 1; q.face.material.uniforms.uTint.value = 1; q.face.material.uniforms.uBlur.value = 0; q.face.material.uniforms.uW.value = 0; q.face.material.uniforms.uHi.value = one(); }); };
  st.focus = false; st.go = k => { k = clamp(k, 0, 1); if (k === st.k) return false; st.k = k; pages.want(); st.changed?.(); return true; }; st.turn = d => st.go(st.k + d); st.moving = () => false;
  st.tick = dt => { let more = pages.step(dt, false); m.forEach((q, j) => { const w = pages.on && j !== st.k ? 0 : 1; if (fo[j] !== w) { fo[j] = w > fo[j] ? Math.min(1, fo[j] + dt / .3) : Math.max(0, fo[j] - dt / .3); more = true; const f = smooth(fo[j]); q.face.material.uniforms.uTint.value = .34 + .66 * f; q.face.material.uniforms.uBlur.value = 3.6 * (1 - f); } const e = pages.get(j), u = q.face.material.uniforms; if (e) { u.uHi.value = e.tex; u.uW.value = e.w; } }); return more; };
  return st;
}

/* =========================================================
   Donut Protocol: the fold-out. Welcome lifts, the pink tab drops, then the doors swing out
   ========================================================= */
export function makeFold(world, bk, load, FS, id) {
  const dir = `assets/editorial/${id}/`, P = (px, py) => V3((px - 1600) * FS, (1626 - py) * FS, 0), CT = .0016;
  const W = 1488 * FS, H = 886 * FS, DW = 744 * FS, PH = 711 * FS, tex = f => { const t = load('fold/' + f); return t; };
  const card = (f, w, h, cut, flip, dx, dy) => { const ge = new THREE.PlaneGeometry(w, h); if (flip === 'x') ge.rotateX(Math.PI); if (flip === 'y') ge.rotateY(Math.PI); ge.translate(dx, dy, flip ? -CT / 2 : CT / 2); return quiet(new THREE.Mesh(ge, cardMat(tex(f), false, { cut }))); };
  const core = (w, h, dx, dy) => quiet(new THREE.Mesh(new THREE.BoxGeometry(w - .0008, h - .0008, CT * .9).translate(dx, dy, 0), flatMat('#b9a583')));
  const layer = (src, w, h, dx, dy) => { const ge = new THREE.PlaneGeometry(w, h); ge.translate(dx, dy, 0); const m = quiet(new THREE.Mesh(ge, cardMat(src.material.uniforms.uF.value, true, { cut: true, tint: .42 }))); return m; };
  const shade = (w, h, x, y, z) => { const m = quiet(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), shadeMat())); m.material.uniforms.uHalf.value.set(w / 2, h / 2); m.position.set(x, y, z); m.renderOrder = -2; bk.add(m); return m; };
  const pivot = (px, py, z, ...m) => { const o = new THREE.Group(); o.position.copy(P(px, py)).setZ(z); o.add(...m); bk.add(o); return o; };
  const base = pivot(1600, 1713, 0, card('base.webp', W, H, true, null, 0, 0), core(W, H, 0, 0));
  const dl = pivot(856, 1713, CT + .0002, card('door_l.webp', DW, H, true, null, DW / 2, 0), card('door_l_in.webp', DW, H, true, 'y', DW / 2, 0), core(DW, H, DW / 2, 0));
  const dr = pivot(2344, 1713, CT + .0002, card('door_r.webp', DW, H, true, null, -DW / 2, 0), card('door_r_in.webp', DW, H, true, 'y', -DW / 2, 0), core(DW, H, -DW / 2, 0));
  const pkF = card('pink.webp', W, PH, true, null, 0, PH / 2), pkI = card('pink_in.webp', W, PH, true, 'x', 0, PH / 2), tpF = card('top_in.webp', W, H, true, null, 0, H / 2);
  const pk = pivot(1600, 2156, CT * 2 + .0004, pkF, pkI, layer(pkF, W, PH, 0, PH / 2)), tp = pivot(1600, 1270, CT * 3 + .0006, tpF, card('top_out.webp', W, H, true, 'x', 0, H / 2), layer(tpF, W, H, 0, H / 2));
  const c0 = P(1600, 1713), Z = -CT / 2 - .001; shade(W, H, c0.x, c0.y, Z);
  const cutS = (map, w, h, x, y, z) => { const m = quiet(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), cutShade(map, w, h))); m.position.set(x, y, z); m.renderOrder = -2; bk.add(m); return m; }, map = o => o.material.uniforms.uF.value;
  const land = [cutS(map(tpF), W, H, 0, P(0, 1270).y + H / 2, Z), cutS(map(pkI), W, PH, 0, P(0, 2156).y - PH / 2, Z), shade(DW, H, P(2344, 0).x + DW / 2, c0.y, Z), shade(DW, H, P(856, 0).x - DW / 2, c0.y, Z)];
  const over = [shade(W, H, c0.x, c0.y, CT * 2.5 + .0006), null, null, null]; over[0].renderOrder = 1; over[0].material.uniforms.uOp.value = 0; over[0].visible = false;
  const t = [0, 0, 0, 0]; let rate = 1;
  const st = { mode: 'fold', id, k: 0, K: 4, N: 5, W: W, H: H, zPage: CT, zDesk: Z, half: 0, sheet: { url: dir + 'steps.webp', cols: 5, rows: 1 } };
  const R = [[856, 1270, 2344, 2156], [856, 385, 2344, 2156], [856, 385, 2344, 2867], [856, 385, 3088, 2867], [112, 385, 3088, 2867]].map(([x0, y0, x1, y1]) => ({ x: ((x0 + x1) / 2 - 1600) * FS, y: (1626 - (y0 + y1) / 2) * FS, w: (x1 - x0) * FS, h: (y1 - y0) * FS }));
  R[0].grow = 1.55; R[1].grow = 1.12; st.region = () => R[st.k]; st.span = () => R[4];
  const pose = () => { const E = x => .5 - .5 * Math.cos(Math.PI * clamp(x, 0, 1)), a = [Math.PI * (1 - E(t[0])), Math.PI * E(t[1]), Math.PI * E(t[2]), -Math.PI * E(t[3])]; tp.rotation.x = a[0]; pk.rotation.x = a[1]; dr.rotation.y = a[2]; dl.rotation.y = a[3];
    [[tp, a[0], 1], [pk, a[1], 1], [dr, a[2], -1], [dl, a[3], 1]].forEach(([g, q, s]) => g.children.forEach(m => { const u = m.material.uniforms; if (u.uAng) { u.uAng.value = q; u.uAx.value.x = s; } }));
    t.forEach((q, i) => { const o = smooth((q - .35) / .65); land[i].visible = o > .01; land[i].material.uniforms.uOp.value = o; }); };
  st.start = () => { if (st.k) st.go(0); }; st.stop = () => { st.k = 0; t.fill(0); pose(); };
  st.go = k => { k = clamp(k, 0, 4); if (k === st.k) return false; st.k = k; world.ui.sound?.pageTurn?.(); st.changed?.(); return true; }; st.turn = d => st.go(st.k + d); st.moving = () => t.some((q, i) => q !== (i < st.k ? 1 : 0));
  st.tick = dt => { const left = t.filter((q, i) => q !== (i < st.k ? 1 : 0)).length; if (!left) { rate = 1 / .8; return false; } const D = left >= 3 ? .42 : left === 2 ? .5 : .8, gap = .45; rate += (1 / D - rate) * (1 - Math.exp(-dt * 14)); const s = dt * rate;
    for (let i = 0; i < 4; i++) if (i < st.k && t[i] < 1 && (!i || t[i - 1] >= gap)) t[i] = Math.min(1, t[i] + s); for (let i = 3; i >= 0; i--) if (i >= st.k && t[i] > 0 && (i === 3 || t[i + 1] <= 1 - gap)) t[i] = Math.max(0, t[i] - s); pose(); return true; };
  pose(); return st;
}

/* =========================================================
   The reading view
   ========================================================= */
export class Reader {
  constructor(world) {
    this.w = world; this.on = false; this.live = false; this.v = 0; this.cam = new THREE.PerspectiveCamera(18, 1, .1, 30); this.zoom = { k: 1, x: 0, y: 0 }; this.eye = null;
    this.bgM = raw(`${HEAD} void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`, `precision highp float; uniform sampler2D uTex; uniform float uSoft; in vec2 vUv; out vec4 o; void main(){ vec3 c=texture(uTex,vUv).rgb; o=vec4(c*(1.-.09*uSoft),1.); }`, { uTex: { value: one() }, uSoft: { value: 0 } }, { depthTest: false, depthWrite: false });   // (the desk a touch darker: the page is the brightest thing)
    this.bg = quiet(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.bgM)); this.bg.renderOrder = -10;
    this.outM = raw(`precision highp float; in vec3 position; in vec2 uv; out vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy*2.,0.,1.); }`, `precision highp float; uniform sampler2D uTex; in vec2 vUv; out vec4 o; void main(){ o=vec4(texture(uTex,vUv).rgb,1.); }`, { uTex: { value: one() } }, { depthTest: false, depthWrite: false });
    this.out = quiet(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.outM)); this.outCam = new THREE.Camera(); this.bind();
  }
  /* where the camera stands for a region of the desk (in the book's own plane): the region as large as the free part of the screen allows */
  frame_(R, extra = 1) { const W = innerWidth, H = innerHeight, tall = W < H, phone = DEVICE.kind === 'phone', st = this.st, fov = 18 * Math.PI / 180;
    const mT = tall ? 64 : phone ? 12 : 24, mB = tall ? 150 : phone ? 14 : 96, mS = tall ? 12 : phone ? 78 : 92, aw = W - 2 * mS, ah = H - mT - mB, s = Math.min(aw / R.w, ah / R.h) / extra / (R.grow || 1);
    return { x: R.x, y: R.y - (mB - mT) / 2 / s, d: H / s / 2 / Math.tan(fov / 2) }; }
  goal() { const st = this.st, g = this.frame_(st.region(this.tall)), z = this.zoom; if (z.k > 1) { g.d /= z.k; g.x += z.x; g.y += z.y; } return g; }
  /* inside the museum the camera never climbs higher than 2.6 m over the desk (the ceiling, the lamps): from there it sees the same piece of desk with a wider lens. Returns tan of half the lens angle */
  lens(e) { return Math.tan(9 * Math.PI / 180) * Math.max(1, e.d / 2.6); }
  place(cam, e, low) { const bk = this.st.bk; bk.updateWorldMatrix(true, false); const p = V3(e.x, e.y, this.st.zPage + (low ? Math.min(e.d, 2.6) : e.d)), l = V3(e.x, e.y, this.st.zPage); bk.localToWorld(p); bk.localToWorld(l); cam.position.copy(p); cam.up.set(0, 1, 0); cam.lookAt(l); return [p, l]; }

  open(st, side) {
    if (this.on) return; const w = this.w; this.st = st; this.on = true; this.dir = 1; this.v = this.v || 0; this.zoom = { k: 1, x: 0, y: 0 }; this.after = false; this.shutAt = 0; this.tall = st.tall = innerWidth < innerHeight; st.changed = () => { this.wake(); w.ui.reader?.(st); };
    st.start(side); this.eye = this.goal(); this.t0 = performance.now(); w.ui.reader?.(st, true); w.ui.hover?.(null, false); w.setHover?.(null);
  }
  close() { if (!this.on || this.dir < 0) return; this.after = false; this.shutAt = 0; if (this.live) this.leaveLive(); this.dir = -1; this.zoom = { k: 1, x: 0, y: 0 }; this.w.ui.reader?.(null); }
  turn(d) {
    const st = this.st; if (!this.on || this.dir < 0) return; if (this.after) { if (d > 0) return; this.after = false; } this.shutAt = 0; if (this.zoom.k > 1) this.zoom = { k: 1, x: 0, y: 0 };
    if (d > 0 && st.k >= st.K && !(this.tall && !st.half && st.k < st.K)) { if (st.mode === 'fold') { st.go(0); this.after = true; } else this.close(); return; }   // past the end: the fold-out folds shut and you go back up
    if (st.turn(d)) this.wake();
  }
  jump(k) { if (!this.on || this.dir < 0) return; this.after = false; this.zoom = { k: 1, x: 0, y: 0 }; if (this.st.go(k)) this.wake(); }
  key(e) {
    const k = e.key; if (k === 'Escape') { e.preventDefault(); this.close(); return true; }
    if (k === 'ArrowRight' || k === 'PageDown' || k === ' ') { e.preventDefault(); this.turn(1); return true; }
    if (k === 'ArrowLeft' || k === 'PageUp') { e.preventDefault(); this.turn(-1); return true; }
    if (k === 'Home') { e.preventDefault(); this.jump(0); return true; } if (k === 'End') { e.preventDefault(); this.jump(this.st.K); return true; }
    return false;
  }
  wake() { this.dirty = true; }

  /* ----- inside the museum's own loop: the way down to the book and back up ----- */
  before(dt) {
    if (!this.on) return; const w = this.w, c = w.camera, st = this.st;
    this.v = clamp(this.v + this.dir * dt / (this.dir > 0 ? .95 : .85), 0, 1); st.tick(dt); this.follow(dt, true);
    if (this.dir < 0 && this.v <= 0) { this.on = false; this.free(); return; }
    const e = this.v < .5 ? 4 * this.v ** 3 : 1 - Math.pow(-2 * this.v + 2, 3) / 2, [p, l] = this.place(this.cam, this.eye, true), S = this.save = { p: c.position.clone(), q: c.quaternion.clone(), f: c.fov };
    const look = w.lookCur.clone().lerp(l, smooth(Math.min(1, e * 1.7))); c.position.lerp(p, e); c.lookAt(look); c.fov = 2 * Math.atan(lerp(Math.tan(S.f * Math.PI / 360), this.lens(this.eye), e)) * 180 / Math.PI; c.updateProjectionMatrix();
  }
  after_() { if (!this.save) return; const c = this.w.camera, S = this.save; c.position.copy(S.p); c.quaternion.copy(S.q); c.fov = S.f; c.updateProjectionMatrix(); this.save = null; if (this.on && this.dir > 0 && this.v >= 1) this.goLive(); }
  follow(dt, still) { const g = this.goal(), e = this.eye, k = still ? 1 : 1 - Math.exp(-dt * 9); let far = 0; for (const a of ['x', 'y', 'd']) { const q = g[a] - e[a]; far = Math.max(far, Math.abs(q)); e[a] += q * k; } if (far > 0 && far < 2e-5) for (const a of ['x', 'y', 'd']) e[a] = g[a]; return far > 2e-5; }

  /* ----- standing over the page: one picture of the desk, and only the book is drawn ----- */
  goLive() {
    const w = this.w, r = w.renderer, st = this.st, c = w.camera, S = { p: c.position.clone(), q: c.quaternion.clone(), f: c.fov };
    this.eye = this.goal(); const here = this.eye, A = innerWidth / innerHeight, th = Math.tan(9 * Math.PI / 180), keep = [st.k, st.half], box = [1e9, 1e9, -1e9, -1e9];   // the desk as far as any opening will show it (the paper stands a little above it)
    const see = e => { const h = (e.d + st.zPage - st.zDesk) * th, w_ = h * A; box[0] = Math.min(box[0], e.x - w_); box[1] = Math.min(box[1], e.y - h); box[2] = Math.max(box[2], e.x + w_); box[3] = Math.max(box[3], e.y + h); };
    for (let k = 0; k <= (st.mode === 'book' ? 0 : st.K); k++) for (const q of this.tall ? [0, 1] : [st.half]) { st.k = k; st.half = q; see(this.frame_(st.region(this.tall))); } [st.k, st.half] = keep; see(here);
    const wide = { x: (box[0] + box[2]) / 2, y: (box[1] + box[3]) / 2, d: Math.max((box[3] - box[1]) / 2, (box[2] - box[0]) / 2 / A) / th + st.zDesk - st.zPage };
    this.bgE = { ...wide };
    this.place(c, wide, true); c.fov = Math.atan(this.lens(wide)) * 360 / Math.PI; c.updateProjectionMatrix(); c.updateMatrixWorld(true);
    const hide = [st.bk, ...(w.butterfly ? [w.butterfly.group || w.butterfly.root || w.butterfly.obj] : [])].filter(o => o?.isObject3D && o.visible); hide.forEach(o => (o.visible = false)); const f = w.film?.uniforms, gr = f?.uGrain.value, ca = f?.uCA.value; if (f) { f.uGrain.value = 0; f.uCA.value = 0; }
    w.composer.render(); hide.forEach(o => (o.visible = true)); if (f) { f.uGrain.value = gr; f.uCA.value = ca; }
    const bw = r.domElement.width, bh = r.domElement.height; if (!this.shot || this.shot.image.width !== bw || this.shot.image.height !== bh) { this.shot?.dispose(); this.shot = new THREE.FramebufferTexture(bw, bh); this.shot.minFilter = this.shot.magFilter = THREE.LinearFilter; this.shot.generateMipmaps = false; }
    r.setRenderTarget(null); r.copyFramebufferToTexture(new THREE.Vector2(0, 0), this.shot); this.bgM.uniforms.uTex.value = this.shot;
    { const D = Math.min(wide.d, 2.6) + st.zPage - st.zDesk, h = 2 * D * this.lens(wide); this.bg.scale.set(h * innerWidth / innerHeight, h, 1); this.bg.position.set(wide.x, wide.y, st.zDesk); st.bk.add(this.bg); this.bg.visible = true; this.bgM.uniforms.uSoft.value = 0; }
    c.position.copy(S.p); c.quaternion.copy(S.q); c.fov = S.f; c.updateProjectionMatrix();
    // the screen's own sharpness for the pages
    this.pr0 = w.pr; this.pr = Math.min(devicePixelRatio || 1, PHONE ? 2.25 : 2); r.setPixelRatio(this.pr); const W = r.domElement.width, H = r.domElement.height;
    if (!this.rt || this.rt.width !== W || this.rt.height !== H) { this.rt?.dispose(); this.rt = new THREE.WebGLRenderTarget(W, H, { samples: Math.min(PHONE || w.gpu.tier === 'low' ? 2 : 4, r.capabilities.maxSamples || 4), generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); this.outM.uniforms.uTex.value = this.rt.texture; }
    this.live = true; this.dirty = true; this.frame(1 / 60); w.ui.hudSample?.(r);
  }
  leaveLive() { if (!this.live) return; this.live = false; const w = this.w; this.bg.removeFromParent(); w.renderer.setPixelRatio(w.pr); w.clock?.getDelta(); }
  frame(dt) {   // one frame of reading; nothing is drawn when nothing changed
    const w = this.w, r = w.renderer, st = this.st; dt = Math.min(dt, .05);
    const a = st.tick(dt), b = this.follow(dt), so = this.bgM.uniforms.uSoft; if (so.value < 1) { so.value = Math.min(1, so.value + dt / .4); this.dirty = true; }
    if (this.after && st.k === 0 && !st.moving()) { this.after = false; return this.close(); }
    if (st.shut?.()) { this.shutAt ||= performance.now(); if (performance.now() - this.shutAt > 750) { this.shutAt = 0; return this.close(); } } else this.shutAt = 0;   // the back cover lies on the left: a moment, then back up
    if (!a && !b && !this.dirty) { if (this.sn !== this.n && performance.now() - (this.st_ || 0) > 170) this.dirty = true; else { w.ui.hudSample?.(r, true); return; } } this.dirty = false;
    this.cam.aspect = innerWidth / innerHeight; this.cam.updateProjectionMatrix(); this.place(this.cam, this.eye); this.cam.updateMatrixWorld(true);
    const ac = r.autoClear, cp = r.clippingPlanes; r.autoClear = true; if (cp.length) r.clippingPlanes = []; DIRECT.value = 1;
    try { r.setRenderTarget(this.rt); r.render(st.bk, this.cam); r.setRenderTarget(null); r.render(this.out, this.outCam); } finally { DIRECT.value = 0; r.autoClear = ac; r.clippingPlanes = cp; }
    this.n = (this.n || 0) + 1; if (w.ui.hudSample?.(r)) { this.sn = this.n; this.st_ = performance.now(); }
  }
  resize() { if (!this.on) return; this.tall = this.st.tall = innerWidth < innerHeight; if (this.live) { this.leaveLive(); clearTimeout(this._rz); this.v = 1; } }   // (a new window size: one more picture of the desk on the next frame)
  free() { const f = () => { if (this.on) return; this.rt?.dispose(); this.rt = null; this.shot?.dispose(); this.shot = null; }; clearTimeout(this._fr); this._fr = setTimeout(f, 4000); }
  left(st) { if (this.on && this.st === st) this.close(); const wait = () => { if (this.on && this.st === st) return setTimeout(wait, 200); if (this.w.atBook === st) return; st.stop(); }; setTimeout(wait, 900); }   // you walked on: the book waits shut on its front cover, its pages let go

  /* ----- hands: click or tap the right half to go on, the left to go back; swipe; pinch or Ctrl + wheel to look closer ----- */
  bind() {
    const c = this.w.canvas, P = new Map(); let d = null, pin = null; const eat = e => { e.stopImmediatePropagation(); };
    const pxm = () => innerHeight / (2 * this.eye.d * Math.tan(9 * Math.PI / 180));   // (screen pixels per metre)
    const zoomAt = (k, X, Y) => { const z = this.zoom, b = this.frame_(this.st.region(this.tall)), px = innerHeight / (2 * b.d * Math.tan(9 * Math.PI / 180)), dx = (X - innerWidth / 2) / px, dy = -(Y - innerHeight / 2) / px, k0 = z.k; k = clamp(k, 1, 3.2); z.x += dx / k0 - dx / k; z.y += dy / k0 - dy / k; z.k = k; hold(); };
    const hold = () => { const z = this.zoom, R = this.st.region(this.tall), m = 1 - 1 / z.k; if (z.k <= 1.01) { z.k = 1; z.x = z.y = 0; } z.x = clamp(z.x, -R.w / 2 * m - .001, R.w / 2 * m + .001); z.y = clamp(z.y, -R.h / 2 * m - .001, R.h / 2 * m + .001); this.wake(); };
    this.zoomAt = zoomAt;
    addEventListener('pointerdown', e => { if (!this.on || e.target !== c) return; eat(e); if (e.button > 0) return; try { c.setPointerCapture(e.pointerId); } catch (_) {} P.set(e.pointerId, { x: e.clientX, y: e.clientY }); d = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, m: false }; if (P.size === 2) { const [a, b] = [...P.values()]; pin = { d: Math.hypot(a.x - b.x, a.y - b.y), k: this.zoom.k }; d.m = true; } }, true);
    addEventListener('pointermove', e => { if (!this.on || e.target !== c) return; if (P.size) eat(e); const p = P.get(e.pointerId); if (!p) return; p.x = e.clientX; p.y = e.clientY;
      if (pin && P.size === 2) { const [a, b] = [...P.values()]; zoomAt(pin.k * Math.hypot(a.x - b.x, a.y - b.y) / Math.max(20, pin.d), (a.x + b.x) / 2, (a.y + b.y) / 2); return; }
      if (!d) return; if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 7) d.m = true; if (this.zoom.k > 1 && d.m) { const q = pxm(); this.zoom.x -= (e.clientX - d.lx) / q; this.zoom.y += (e.clientY - d.ly) / q; hold(); } d.lx = e.clientX; d.ly = e.clientY; }, true);
    const up = e => { if (!P.has(e.pointerId)) return; P.delete(e.pointerId); if (!this.on) { d = pin = null; return; } eat(e); if (pin) { if (!P.size) pin = d = null; return; } if (!d) return; const q = d; d = null; if (e.type === 'pointercancel') return;
      if (!q.m) this.turn(e.clientX >= innerWidth / 2 ? 1 : -1); else if (this.zoom.k <= 1 && Math.abs(e.clientX - q.x) > 45 && Math.abs(e.clientX - q.x) > Math.abs(e.clientY - q.y)) this.turn(e.clientX < q.x ? 1 : -1); };
    addEventListener('pointerup', up, true); addEventListener('pointercancel', up, true);
  }
  wheel(e) { if (e.ctrlKey) { this.zoomAt(this.zoom.k * Math.exp(-e.deltaY * .01), e.clientX, e.clientY); return true; } return false; }
}
