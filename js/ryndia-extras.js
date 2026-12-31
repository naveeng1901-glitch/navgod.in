/* Hall 03 (Ryndia / Meghalaya), the 2026-11-29 additions, all built once at startup (no lights, nothing loaded while walking):
   rain clouds under the ceiling, a wet catwalk with puddles, a cloud bank rolling in at the far end, a living-root bridge
   arched over the runway, real grass clumps, and a slim water channel with lilies and rain rings on each side. */
import * as THREE from 'three';
import { runwayKit } from './runway-real.js';

const FBM = `
  float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
  float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
  float fb(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*n(p); p=p*2.03+vec2(1.3,1.7); a*=.5; } return s; }`;

export function ryndiaExtras(world, g, { L, W, PW, PH, z0, z1, T, HALL_H }) {
  const low = world.gpu?.tier === 'low', small = low || world.isMobile, out = [];
  const rnd = (a, b) => a + Math.random() * (b - a);
  const K = runwayKit(world), env = K.env;

  // ---- 1 · (2026-12-10, his ask: better clouds) a pale monsoon sky overhead and real cumulus drifting under it: soft billowing puffs,
  //          bright tops, grey rain bellies; a thin haze layer kept on the bigger devices. Sprites, so they read round from anywhere ----
  { const c = document.createElement('canvas'); c.width = 128; c.height = 512; const x = c.getContext('2d');
    const gr = x.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#c3cbcb'); gr.addColorStop(.6, '#ced2d0'); gr.addColorStop(1, '#c6c7c1'); x.fillStyle = gr; x.fillRect(0, 0, 128, 512);   // brighter over the hills at the far end
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(W - .02, L - .05), new THREE.MeshBasicMaterial({ map: t }));
    sky.rotation.x = Math.PI / 2; sky.rotation.z = Math.PI; sky.position.set(0, HALL_H - .04, 0); sky.raycast = () => {}; g.add(sky); out.push(sky); }
  const puff = seed => {   // one cumulus, drawn from a few dozen soft blobs: white where the light hits the top, blue-grey underneath
    let r0 = (seed * 1e6) | 0; const rr = () => { r0 = (r0 + 0x6D2B79F5) | 0; let t = Math.imul(r0 ^ (r0 >>> 15), 1 | r0); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };   // mulberry32
    const c = document.createElement('canvas'), w = small ? 256 : 512, h = w * .62; c.width = w; c.height = h; const x = c.getContext('2d');
    const tower = u => Math.exp(-Math.pow((u - .5) / .26, 2));   // taller in the middle
    for (let pass = 0; pass < 2; pass++) for (let i = 0; i < 70; i++) {
      const u = .12 + rr() * .76, top = .72 - tower(u) * (.42 + rr() * .12), v = top + rr() * (.74 - top), r = w * (.05 + rr() * .07) * (1 - (v - .3) * .5);
      const k = (v - .25) / .5, col = pass ? [255 - k * 70, 255 - k * 62, 255 - k * 50] : [150, 162, 176];
      const px = u * w, py = v * h + (pass ? -r * .18 : r * .12), g2 = x.createRadialGradient(px, py, 0, px, py, r);
      g2.addColorStop(0, `rgba(${col.map(Math.round)},${pass ? .55 : .35})`); g2.addColorStop(.6, `rgba(${col.map(Math.round)},${pass ? .3 : .18})`); g2.addColorStop(1, `rgba(${col.map(Math.round)},0)`);
      x.fillStyle = g2; x.beginPath(); x.arc(px, py, r, 0, 6.29); x.fill(); }
    x.globalCompositeOperation = 'destination-out';   // ragged, wispy edges
    for (let i = 0; i < 160; i++) { const px = rr() * w, py = rr() * h, r = w * (.004 + rr() * .012); x.fillStyle = `rgba(0,0,0,${.08 + rr() * .15})`; x.beginPath(); x.arc(px, py, r, 0, 6.29); x.fill(); }
    const fade = x.createLinearGradient(0, h * .7, 0, h); fade.addColorStop(0, 'rgba(0,0,0,0)'); fade.addColorStop(1, 'rgba(0,0,0,.9)'); x.fillStyle = fade; x.fillRect(0, h * .7, w, h * .3);   // a soft, flat underside
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  { const kinds = Array.from({ length: small ? 3 : 6 }, (_, i) => puff(.13 + i * .217)), n = small ? 12 : 28, drift = [];
    for (let i = 0; i < n; i++) {
      const m = new THREE.SpriteMaterial({ map: kinds[i % kinds.length], transparent: true, depthWrite: false, opacity: rnd(.75, .95), color: new THREE.Color().setHSL(.56, .08, rnd(.86, 1)) });
      const s = new THREE.Sprite(m), wd = rnd(2.6, 4.8); s.scale.set(wd, wd * .62, 1);
      const x0 = rnd(-W / 2 + 1.4, W / 2 - 1.4), z0_ = -L / 2 + 1 + (i + rnd(0, 1)) / n * (L - 6.5);   // (kept clear of the far wall: the MEGHALAYA title stays readable)
      s.position.set(x0, HALL_H - rnd(.8, 1.7), z0_); s.raycast = () => {}; g.add(s); out.push(s); drift.push([s, x0, z0_, rnd(0, 6.28), rnd(.5, 1)]); }
    (world.tickers ||= []).push(t => { if (!g.visible) return; for (const [s, x0, zz, ph, sp] of drift) { s.position.x = x0 + Math.sin(t * .018 * sp + ph) * .7; s.position.z = zz + Math.sin(t * .011 * sp + ph * 2) * .4; } }); }
  if (!small) {   // a thin haze between the clouds, barely there
    const m = new THREE.Mesh(new THREE.PlaneGeometry(W - .05, L - .1), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
      uniforms: { uTime: T },
      vertexShader: 'varying vec2 vUv; varying vec3 vW; void main(){ vUv=uv; vW=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }',
      fragmentShader: `uniform float uTime; varying vec2 vUv; varying vec3 vW; ${FBM}
        void main(){ vec2 p=vW.xz*.3+vec2(uTime*.012,uTime*.02); float d=fb(p+fb(p*.6-uTime*.006)*1.4);
          float e=smoothstep(0.,.08,vUv.x)*smoothstep(1.,.92,vUv.x)*smoothstep(0.,.05,vUv.y)*smoothstep(1.,.95,vUv.y);
          gl_FragColor=vec4(vec3(.9,.92,.92),smoothstep(.4,.8,d)*e*.28); }`,
    }));
    m.rotation.x = Math.PI / 2; m.position.set(0, HALL_H - .6, 0); m.renderOrder = 4; m.raycast = () => {}; g.add(m); out.push(m);
  }

  // ---- 1b · (2026-12-10, his "walls look off") the side walls lined like a Khasi house: woven bamboo matting (twill, sun-bleached
  //          straw with darker strips), framed by dark timber posts and a top beam. Built once; no lights ----
  {
    const WH = HALL_H - .35, len = L - .3;
    // (2026-12-10, his pick: misty forest) the matting stays only as a low dado; above it the Khasi hills open out: one wide photograph
    //  (assets/runway/forest_side.jpg, from his ChatGPT), mirrored on the far side, seen between the timber posts like from a verandah
    const DADO = 1.15, mat = new THREE.MeshBasicMaterial({ map: K.tex('mat.jpg', len / 1.15, 1), vertexColors: true, color: '#e6dccb' });   // (2026-12-26) real Khasi-style bamboo matting, a photograph
    const fT = world.loader.load('assets/runway/forest_side.jpg'); fT.colorSpace = THREE.SRGBColorSpace; fT.anisotropy = 8;
    const fM = new THREE.MeshBasicMaterial({ map: fT, color: new THREE.Color(.93, .95, .94) });

    const wood = K.woodMat;
    for (const sx of [-1, 1]) {
      const m = new THREE.Mesh(K.paint(new THREE.PlaneGeometry(len, DADO, 1, 6), (x, y, z, o) => { const s = .34 + .56 * Math.min(1, (y / DADO + .5) * 1.5) - (y > DADO * .4 ? .22 : 0); o[0] = o[1] = o[2] = s; }), mat); m.rotation.y = -sx * Math.PI / 2; m.position.set(sx * (W / 2 - .03), DADO / 2, 0); m.raycast = () => {}; g.add(m); out.push(m);
      const fh = WH - DADO, fw = Math.max(len, fh * 2.33);   // keep the photo's own proportions (2.33:1), centred along the wall
      const fg = new THREE.PlaneGeometry(fw, fh); if (sx > 0) { const uv = fg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i)); }   // (the far side: the same photo mirrored in its UVs, so the KTX2 copy and the merge both work)
      const f = new THREE.Mesh(fg, fM); f.rotation.y = -sx * Math.PI / 2; f.position.set(sx * (W / 2 - .035), DADO + fh / 2, 0); f.raycast = () => {}; g.add(f); out.push(f);
      const rail = new THREE.Mesh(K.beam(.12, .1, len), wood); rail.position.set(sx * (W / 2 - .08), DADO, 0); g.add(rail); out.push(rail);
      const beam = new THREE.Mesh(K.beam(.14, .2, len), wood); beam.position.set(sx * (W / 2 - .09), WH - .02, 0); g.add(beam); out.push(beam);
      for (let z = -len / 2; z <= len / 2 + .01; z += len / 6) { const post = new THREE.Mesh(K.beam(.16, WH, .16), wood); post.position.set(sx * (W / 2 - .1), WH / 2, z); g.add(post); out.push(post); } } }

  // ---- 2 · the catwalk after rain: a glossy film over the runner, deep in the puddles, a faint sheen everywhere else ----
  { const c = document.createElement('canvas'); c.width = 256; c.height = 1024 * (small ? .5 : 1); const x = c.getContext('2d'), w = c.width, h = c.height;
    x.fillStyle = 'rgb(40,40,40)'; x.fillRect(0, 0, w, h);   // the thin wet film
    for (let i = 0; i < 22; i++) { const px = rnd(.1, .9) * w, py = rnd(.03, .97) * h, rx = rnd(.08, .3) * w, ry = rx * rnd(1.2, 3.2);
      const gr = x.createRadialGradient(px, py, 0, px, py, ry); gr.addColorStop(0, 'rgb(235,235,235)'); gr.addColorStop(.6, 'rgb(200,200,200)'); gr.addColorStop(1, 'rgba(40,40,40,0)');
      x.save(); x.translate(px, py); x.scale(rx / ry, 1); x.translate(-px, -py); x.fillStyle = gr; x.beginPath(); x.arc(px, py, ry, 0, 6.29); x.fill(); x.restore(); }
    const am = new THREE.CanvasTexture(c);
    const wet = new THREE.Mesh(new THREE.PlaneGeometry(PW - .02, z1 - z0 - .02), new THREE.MeshStandardMaterial({ color: '#0a0907', roughness: .04, metalness: .3, envMap: env, envMapIntensity: 1.6, transparent: true, alphaMap: am, opacity: .62, depthWrite: false }));
    wet.rotation.x = -Math.PI / 2; wet.position.set(0, PH + .013, (z0 + z1) / 2); wet.renderOrder = 1; wet.raycast = () => {}; g.add(wet); out.push(wet); }

  // ---- 4 · a cloud bank rolling in at the far end: three soft upright veils in front of the backdrop, and the low mist thickening there ----
  const veil = (w, hgt, y, z, op, k) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, hgt), new THREE.ShaderMaterial({ transparent: true, depthWrite: false,
      uniforms: { uTime: T, uOp: { value: op }, uK: { value: k } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `uniform float uTime,uOp,uK; varying vec2 vUv; ${FBM}
        void main(){ vec2 p=vUv*vec2(3.,1.4)+vec2(uTime*.02+uK,uTime*.004);
          float d=smoothstep(.35,.8,fb(p+fb(p*1.3+uK)*.8));
          float e=smoothstep(0.,.18,vUv.x)*smoothstep(1.,.82,vUv.x)*pow(1.-vUv.y,1.6)*smoothstep(0.,.05,vUv.y);
          gl_FragColor=vec4(vec3(.84,.88,.86),d*e*uOp); }` }));
    m.position.set(0, y, z); m.renderOrder = 3; m.raycast = () => {}; g.add(m); out.push(m); };
  veil(W - .3, 2.6, 1.3, z1 - .9, .55, 0); if (!small) { veil(W - .6, 2.0, 1.0, z1 - 2.2, .4, 3.1); veil(W - 1, 1.5, .75, z1 - 3.6, .3, 7.7); }

  // ---- 7 · a living-root bridge (the Khasi hills' own): roots of a rubber fig trained over the runway, twisting together into an arch,
  //          aerial roots hanging from it, moss on the tops. One merged mesh ----
  // (2026-12-10, his notes) lower crown (3.3 m, was 3.9) so MEGHALAYA reads over it from every stop; roots taper (buttressed feet, slim at
  //  the crown), thin roots spiral round the bundle, and the hanging roots now start inside the arch (they hung in the air before)
  // (2026-12-26) the arch itself is now modelled in Blender: js/runway-real.js, runwayModels3D
  for (const s of [-1, 1]) { const sh = world.shadowMesh?.('blob', 1.6, 1.5, .5); if (sh) { sh.rotation.x = -Math.PI / 2; sh.position.set(s * 1.95, .013, z1 - 3.4); g.add(sh); } }

  // ---- 10 · a slim water channel down each side: stone kerbs, dark water with drifting ripples and rain rings, lily pads and a few flowers ----
  const CX = 2.4, CW = .36, cz0 = z0 + .3, cz1 = z1 - .4, clen = cz1 - cz0, czc = (cz0 + cz1) / 2;
  const waterM = new THREE.ShaderMaterial({ uniforms: { uTime: T, uMap: { value: K.tex('pebbles.jpg') } },
    vertexShader: 'varying vec3 vW; void main(){ vW=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }',
    fragmentShader: `uniform float uTime; uniform sampler2D uMap; varying vec3 vW; ${small ? FBM.replace('i<5', 'i<2') : FBM.replace('i<5', 'i<4')}
      float ring(vec2 p, float cell){ vec2 id=floor(p/cell), q=fract(p/cell)-.5; float r=h(id+3.1), t=fract(uTime*.7+r);
        float d=length(q+vec2(h(id)-.5,h(id+1.7)-.5)*.4)*cell; return smoothstep(.012,0.,abs(d-t*.16))*(1.-t); }
      void main(){
        vec3 V=normalize(cameraPosition-vW); vec2 p=vW.xz; float e=.02, f0=fb(p*4.+vec2(0.,uTime*.22));
        vec2 nr=vec2(fb((p+vec2(e,0.))*4.+vec2(0.,uTime*.22))-f0,fb((p+vec2(0.,e))*4.+vec2(0.,uTime*.22))-f0)/e;   // the water's slope
        float rings=ring(p,.32)+ring(p+.13,.45), fr=.03+.97*pow(1.-clamp(V.y+nr.x*.02,0.,1.),5.);
        vec3 bed=texture2D(uMap,(p-V.xz/max(V.y,.25)*.05)*1.35+nr*.004).rgb; bed=pow(bed,vec3(.85))*1.35;                     // river pebbles 5 cm down, bent by the ripples
        float ca=pow(1.-abs(fb(p*7.+nr*.05+uTime*.12)*2.-1.),7.);                                  // the net of light on them
        vec3 col=bed*vec3(.95,1.08,1.)*(.85+ca*.7); col=mix(col,vec3(.50,.58,.60),clamp(fr*.5+rings*.12+max(0.,nr.y)*.018,0.,.6));
        gl_FragColor=vec4(col,1.); }` });
  const kerbM = new THREE.MeshStandardMaterial({ color: '#7f7a6c', roughness: .42, vertexColors: true, envMap: env, envMapIntensity: .6 }), kerb = [];
  const padM = new THREE.MeshStandardMaterial({ color: '#3f6b2a', roughness: .35, envMap: env, envMapIntensity: .6, side: THREE.DoubleSide });
  const flowerM = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, color: new THREE.Color(1.15, 1.0, 2.1) });   // small pale water lilies
  const padG = new THREE.CircleGeometry(.075, 18, .3, 5.9); padG.rotateX(-Math.PI / 2);
  const flG = K.bloom(); flG.scale(.13, .2, .13);
  const pads = [], fls = [];
  for (const s of [-1, 1]) {
    const water = new THREE.Mesh(new THREE.PlaneGeometry(CW, clen), waterM); water.rotation.x = -Math.PI / 2; water.position.set(s * CX, .035, czc); g.add(water); out.push(water);
    for (const k of [-1, 1]) for (let z = cz0; z < cz1;) { const l = rnd(.13, .27); kerb.push([s * CX + k * (CW / 2 + rnd(.03, .055)), z + l / 2, l * .56, rnd(.05, .075), rnd(.055, .08)]); z += l * .97; }   // laid stones, not a kerb
    for (const k of [-1, 1]) for (let q = -1; q < 2; q++) kerb.push([s * CX + q * .13, czc + k * (clen / 2 + .04), .06, .06, .08]);
    for (let z = cz0 + .4; z < cz1 - .3; z += rnd(.5, 1.3)) { pads.push([s * CX + rnd(-.09, .09), z, rnd(.7, 1.3)]); if (Math.random() < .3) fls.push([s * CX + rnd(-.08, .08), z + rnd(-.05, .05)]); }
  }
  { const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), E = new THREE.Euler(), Cc = new THREE.Color();
    const km = new THREE.InstancedMesh(K.stone(K.small ? 1 : 2), kerbM, kerb.length); kerb.forEach(([x, z, l, h, w], i) => { km.setMatrixAt(i, M4.compose(P.set(x, .028, z), Q.setFromEuler(E.set(rnd(-.08, .08), rnd(-.12, .12) + (Math.random() < .5 ? Math.PI : 0), rnd(-.1, .1))), S.set(w, h, l))); km.setColorAt(i, Cc.setHSL(rnd(.07, .2), rnd(.03, .13), rnd(.42, .72))); }); km.name = 'kerb'; g.add(km); out.push(km);
    const pm = new THREE.InstancedMesh(padG, padM, pads.length); pads.forEach(([x, z, sc], i) => pm.setMatrixAt(i, M4.compose(P.set(x, .04, z), Q.setFromEuler(E.set(0, rnd(0, 6.28), 0)), S.set(sc, 1, sc)))); g.add(pm); out.push(pm);
    if (fls.length) { const fm = new THREE.InstancedMesh(flG, flowerM, fls.length); fls.forEach(([x, z], i) => fm.setMatrixAt(i, M4.compose(P.set(x, .045, z), Q.identity(), S.set(1, 1, 1)))); g.add(fm); out.push(fm); } }

  // ---- (2026-11-29, his pick) the front row: a low teak bench each side of the runway's start, folded Ryndia shawls on them ----
  { const teak = new THREE.MeshStandardMaterial({ color: '#6b4a2e', roughness: .55, envMap: env, envMapIntensity: .6 });
    const shawlT = ['cloth1.png', 'cloth2.png', 'cloth3.png'].map(f => { const t = world.loader.load('assets/runway/' + f); t.colorSpace = THREE.SRGBColorSpace; return t; });
    for (const s of [-1, 1]) { const bx = s * 1.92, bz = z0 + 1.0, BL = 1.7;
      const seat = new THREE.Mesh(new THREE.BoxGeometry(.42, .06, BL), teak); seat.position.set(bx, .43, bz); g.add(seat); out.push(seat);
      for (const dz of [-BL / 2 + .12, BL / 2 - .12]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(.36, .4, .07), teak); leg.position.set(bx, .2, bz + dz); g.add(leg); out.push(leg); }
      const sh = world.shadowMesh?.('rect', .8, 2.1, .4); if (sh) { sh.rotation.x = -Math.PI / 2; sh.position.set(bx, .011, bz); g.add(sh); }
      [[-.45, 3], [.35, 2]].forEach(([dz, n], q) => { for (let k = 0; k < n; k++) {   // folded shawls, stacked a little askew
        const m = new THREE.MeshStandardMaterial({ map: shawlT[(q * 2 + k + (s > 0 ? 1 : 0)) % 3], roughness: .95, color: new THREE.Color(.95, .92, .88) });
        const f = new THREE.Mesh(new THREE.BoxGeometry(.34, .045, .4), m); f.position.set(bx + rnd(-.02, .02), .46 + .025 + k * .046, bz + dz + rnd(-.02, .02)); f.rotation.y = rnd(-.12, .12); g.add(f); out.push(f); } }); } }

  return out;
}
