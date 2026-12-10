/* Hall 03 (Ryndia / Meghalaya), the 2026-11-29 additions, all built once at startup (no lights, nothing loaded while walking):
   rain clouds under the ceiling, a wet catwalk with puddles, a cloud bank rolling in at the far end, a living-root bridge
   arched over the runway, real grass clumps, and a slim water channel with lilies and rain rings on each side. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const FBM = `
  float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
  float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
  float fb(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*n(p); p=p*2.03+vec2(1.3,1.7); a*=.5; } return s; }`;

export function ryndiaExtras(world, g, { L, W, PW, PH, z0, z1, T, HALL_H }) {
  const low = world.gpu?.tier === 'low', small = low || world.isMobile, out = [];
  const rnd = (a, b) => a + Math.random() * (b - a);
  const env = (world.makeCaseEnvNow?.(), world.caseEnv);

  // ---- 1 · (2026-12-10, his ask: better clouds) a pale monsoon sky overhead and real cumulus drifting under it: soft billowing puffs,
  //          bright tops, grey rain bellies; a thin haze layer kept on the bigger devices. Sprites, so they read round from anywhere ----
  { const c = document.createElement('canvas'); c.width = 128; c.height = 512; const x = c.getContext('2d');
    const gr = x.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#f3f4ee'); gr.addColorStop(.35, '#d9e1e2'); gr.addColorStop(1, '#a9b8bf'); x.fillStyle = gr; x.fillRect(0, 0, 128, 512);   // brighter over the hills at the far end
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
  { const S = small ? 512 : 1024, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d');
    let r0 = 777; const rr = () => { r0 = (r0 + 0x6D2B79F5) | 0; let t = Math.imul(r0 ^ (r0 >>> 15), 1 | r0); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    x.fillStyle = '#2c2116'; x.fillRect(0, 0, S, S);   // the dark gaps between strips
    const N = 16, st = S / N, tone = () => { const k = rr(); return k < .12 ? [120, 88, 52] : [190 + rr() * 26, 166 + rr() * 22, 120 + rr() * 20]; };
    const strip = (px, py, w, h, horiz, col) => {   // one strip, rounded by a gradient across it, with fine fibre lines along it
      const gr = horiz ? x.createLinearGradient(0, py, 0, py + h) : x.createLinearGradient(px, 0, px + w, 0);
      const [r, g2, b2] = col; gr.addColorStop(0, `rgb(${r * .62 | 0},${g2 * .6 | 0},${b2 * .58 | 0})`); gr.addColorStop(.45, `rgb(${r | 0},${g2 | 0},${b2 | 0})`); gr.addColorStop(1, `rgb(${r * .55 | 0},${g2 * .53 | 0},${b2 * .5 | 0})`);
      x.fillStyle = gr; x.fillRect(px + 1, py + 1, w - 2, h - 2);
      x.strokeStyle = 'rgba(60,40,20,.18)'; x.lineWidth = 1; for (let k = 0; k < 3; k++) { x.beginPath(); if (horiz) { const yy = py + 3 + rr() * (h - 6); x.moveTo(px, yy); x.lineTo(px + w, yy); } else { const xx = px + 3 + rr() * (w - 6); x.moveTo(xx, py); x.lineTo(xx, py + h); } x.stroke(); } };
    const rowCol = Array.from({ length: N }, tone), colCol = Array.from({ length: N }, tone);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {   // 2-over-2 twill: each cell shows either the horizontal or the vertical strip, stepping one each row
      const over = ((i + j) % 4) < 2; strip(i * st, j * st, st, st, over, over ? rowCol[j] : colCol[i]); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
    const WH = HALL_H - .35, len = L - .3; t.repeat.set(len / .7, 1.15 / .7);
    // (2026-12-10, his pick: misty forest) the matting stays only as a low dado; above it the Khasi hills open out: one wide photograph
    //  (assets/runway/forest_side.jpg, from his ChatGPT), mirrored on the far side, seen between the timber posts like from a verandah
    const mat = new THREE.MeshStandardMaterial({ map: t, roughness: .9, metalness: 0, color: '#c9c0ae' }), DADO = 1.15;
    const fT = world.loader.load('assets/runway/forest_side.jpg'); fT.colorSpace = THREE.SRGBColorSpace; fT.anisotropy = 8;
    const fM = new THREE.MeshBasicMaterial({ map: fT, color: new THREE.Color(.93, .95, .94) });

    const wood = new THREE.MeshStandardMaterial({ color: '#3a281a', roughness: .7 });
    for (const sx of [-1, 1]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(len, DADO), mat); m.rotation.y = -sx * Math.PI / 2; m.position.set(sx * (W / 2 - .03), DADO / 2, 0); m.raycast = () => {}; g.add(m); out.push(m);
      const fh = WH - DADO, fw = Math.max(len, fh * 2.33);   // keep the photo's own proportions (2.33:1), centred along the wall
      const fg = new THREE.PlaneGeometry(fw, fh); if (sx > 0) { const uv = fg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i)); }   // (the far side: the same photo mirrored in its UVs, so the KTX2 copy and the merge both work)
      const f = new THREE.Mesh(fg, fM); f.rotation.y = -sx * Math.PI / 2; f.position.set(sx * (W / 2 - .035), DADO + fh / 2, 0); f.raycast = () => {}; g.add(f); out.push(f);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(.12, .1, len), wood); rail.position.set(sx * (W / 2 - .08), DADO, 0); g.add(rail); out.push(rail);
      const beam = new THREE.Mesh(new THREE.BoxGeometry(.14, .2, len), wood); beam.position.set(sx * (W / 2 - .09), WH - .02, 0); g.add(beam); out.push(beam);
      for (let z = -len / 2; z <= len / 2 + .01; z += len / 6) { const post = new THREE.Mesh(new THREE.BoxGeometry(.16, WH, .16), wood); post.position.set(sx * (W / 2 - .1), WH / 2, z); g.add(post); out.push(post); } } }

  // ---- 2 · the catwalk after rain: a glossy film over the runner, deep in the puddles, a faint sheen everywhere else ----
  { const c = document.createElement('canvas'); c.width = 256; c.height = 1024 * (small ? .5 : 1); const x = c.getContext('2d'), w = c.width, h = c.height;
    x.fillStyle = 'rgb(40,40,40)'; x.fillRect(0, 0, w, h);   // the thin wet film
    for (let i = 0; i < 22; i++) { const px = rnd(.1, .9) * w, py = rnd(.03, .97) * h, rx = rnd(.08, .3) * w, ry = rx * rnd(1.2, 3.2);
      const gr = x.createRadialGradient(px, py, 0, px, py, ry); gr.addColorStop(0, 'rgb(235,235,235)'); gr.addColorStop(.6, 'rgb(200,200,200)'); gr.addColorStop(1, 'rgba(40,40,40,0)');
      x.save(); x.translate(px, py); x.scale(rx / ry, 1); x.translate(-px, -py); x.fillStyle = gr; x.beginPath(); x.arc(px, py, ry, 0, 6.29); x.fill(); x.restore(); }
    const am = new THREE.CanvasTexture(c);
    const wet = new THREE.Mesh(new THREE.PlaneGeometry(PW - .02, z1 - z0 - .02), new THREE.MeshStandardMaterial({ color: '#0a0907', roughness: .04, metalness: .3, envMap: env, envMapIntensity: 1.6, transparent: true, alphaMap: am, opacity: .62, depthWrite: false }));
    wet.rotation.x = -Math.PI / 2; wet.position.set(0, PH + .006, (z0 + z1) / 2); wet.renderOrder = 1; wet.raycast = () => {}; g.add(wet); out.push(wet); }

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
  const ZA = z1 - 3.4, bark = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 512; const x = c.getContext('2d');
    x.fillStyle = '#6e5a44'; x.fillRect(0, 0, 128, 512);
    for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(${rnd(140, 170) | 0},${rnd(120, 140) | 0},${rnd(90, 105) | 0},.35)`; x.fillRect(rnd(0, 128), rnd(0, 512), rnd(6, 16), rnd(30, 90)); }   // pale, smooth ridges
    for (let i = 0; i < 90; i++) { x.strokeStyle = `rgba(${rnd(15, 32) | 0},${rnd(10, 24) | 0},${rnd(6, 14) | 0},${rnd(.45, .85)})`; x.lineWidth = rnd(1, 3.5); x.beginPath(); const sx = rnd(0, 128); x.moveTo(sx, 0); for (let y = 0; y <= 512; y += 24) x.lineTo(sx + Math.sin(y * .025 + i) * 7, y); x.stroke(); }   // deep grooves
    for (let i = 0; i < 26; i++) { x.fillStyle = `rgba(20,14,8,${rnd(.3, .6)})`; x.beginPath(); x.ellipse(rnd(0, 128), rnd(0, 512), rnd(2, 5), rnd(1, 3), 0, 0, 6.29); x.fill(); }   // knots
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
  { const geos = [], V = (x, y, z) => new THREE.Vector3(x, y, z), FOOT = 1.78, TOP = 3.05;
    const archY = a => Math.sin(a) * TOP * (1 - .08 * Math.cos(a * 2));   // the arch line the main roots follow
    const root = (pts, r, seg = 40, taper = () => 1) => { const curve = new THREE.CatmullRomCurve3(pts), RS = small ? 5 : 7, ge = new THREE.TubeGeometry(curve, seg, r, RS, false);
      const col = [], p = ge.attributes.position, nrm = ge.attributes.normal, P = new THREE.Vector3(), Q = new THREE.Vector3();
      for (let i = 0; i < p.count; i++) { const u = Math.floor(i / (RS + 1)) / seg, f = taper(u); curve.getPointAt(u, P); Q.fromBufferAttribute(p, i).sub(P).multiplyScalar(f).add(P); p.setXYZ(i, Q.x, Q.y, Q.z);
        const up = nrm.getY(i), moss = Math.max(0, up - .3) * 1.5; col.push(1 - moss * .62, .95 + moss * .12, .86 - moss * .66); }   // moss where the rain lands
      ge.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geos.push(ge); };
    const feet = u => .75 + 1.0 * Math.pow(Math.abs(Math.cos(Math.PI * u)), 3);   // thick where they grip the ground, slim at the crown
    const NR = small ? 14 : 26;
    for (let i = 0; i < NR; i++) {   // the main roots, each from one bank over to the other, braided around the arch line
      const dz = rnd(-.55, .55), ph = rnd(0, 6.28), r = rnd(.035, .1), wid = rnd(.92, 1.08), pts = [];
      for (let k = 0; k <= 12; k++) { const t = k / 12, a = Math.PI * t, x = -Math.cos(a) * FOOT * wid, y = archY(a);
        pts.push(V(x + Math.sin(t * 9 + ph) * .08, Math.max(0, y + Math.cos(t * 7 + ph) * .1), ZA + dz * (.4 + .6 * Math.abs(Math.cos(a))) + Math.sin(t * 6 + ph) * .16)); }   // braided at the crown, splayed at the feet
      pts[0].y = -.05; pts[12].y = -.05; pts[0].x -= rnd(.15, .5); pts[12].x += rnd(.15, .5);
      root(pts, r, 40, feet); }
    for (let i = 0; i < (small ? 6 : 16); i++) {   // thin roots spiralling round the bundle, as the trained roots do
      const ph = rnd(0, 6.28), turns = rnd(3, 6), rad = rnd(.12, .22), pts = [];
      for (let k = 0; k <= 24; k++) { const t = k / 24, a = Math.PI * t, w = turns * 6.28 * t + ph;
        pts.push(V(-Math.cos(a) * FOOT + Math.cos(w) * rad * Math.sin(a) * .6, Math.max(0, archY(a) + Math.sin(w) * rad), ZA + Math.cos(w + 1.3) * rad)); }
      pts[0].y = -.05; pts[24].y = -.05; root(pts, rnd(.012, .025), 60); }
    // (2026-12-10, his call) no hanging aerial roots: just the arch
    const geo = mergeGeometries(geos.map(ge => ge.index ? ge.toNonIndexed() : ge)); geos.forEach(ge => ge.dispose());
    const arch = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: bark, vertexColors: true, roughness: .85, envMap: env, envMapIntensity: .55, emissive: '#2a2014', emissiveIntensity: 1 }));
    arch.name = 'root-bridge'; g.add(arch); out.push(arch);
    for (const s of [-1, 1]) { const sh = world.shadowMesh?.('blob', 1.4, 1.2, .45); if (sh) { sh.rotation.x = -Math.PI / 2; sh.position.set(s * (FOOT + .15), .011, ZA); g.add(sh); } } }

  // ---- 10 · a slim water channel down each side: stone kerbs, dark water with drifting ripples and rain rings, lily pads and a few flowers ----
  const CX = 2.4, CW = .36, cz0 = z0 + .3, cz1 = z1 - .4, clen = cz1 - cz0, czc = (cz0 + cz1) / 2;
  const waterM = new THREE.ShaderMaterial({ uniforms: { uTime: T },
    vertexShader: 'varying vec3 vW; void main(){ vW=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }',
    fragmentShader: `uniform float uTime; varying vec3 vW; ${FBM}
      float ring(vec2 p, float cell){ vec2 id=floor(p/cell), q=fract(p/cell)-.5; float r=h(id+3.1), t=fract(uTime*.7+r);
        float d=length(q+vec2(h(id)-.5,h(id+1.7)-.5)*.4)*cell; return smoothstep(.012,0.,abs(d-t*.16))*(1.-t); }
      void main(){
        vec3 V=normalize(cameraPosition-vW); float fr=pow(1.-max(V.y,0.),3.);
        float rip=fb(vW.xz*3.+vec2(0.,uTime*.25))-.5, rings=ring(vW.xz,.32)+ring(vW.xz+.13,.45);
        vec3 deep=vec3(.02,.05,.045), sky=vec3(.22,.27,.26);
        vec3 col=mix(deep,sky,clamp(fr*.5+rip*.15+rings*.7,0.,1.));
        col+=vec3(1.,.8,.5)*pow(max(0.,rip+.25),6.)*.6;   // a lantern's warm glint
        gl_FragColor=vec4(col,1.); }` });
  const kerbM = new THREE.MeshStandardMaterial({ color: '#5d5b52', roughness: .45, envMap: env, envMapIntensity: .5 });
  const padM = new THREE.MeshStandardMaterial({ color: '#3f6b2a', roughness: .35, envMap: env, envMapIntensity: .6, side: THREE.DoubleSide });
  const flowerM = new THREE.MeshStandardMaterial({ color: '#f1b7c6', roughness: .5, emissive: '#5a2a35', emissiveIntensity: .4 });
  const padG = new THREE.CircleGeometry(.075, 18, .3, 5.9); padG.rotateX(-Math.PI / 2);
  const flG = new THREE.ConeGeometry(.035, .05, 7, 1, true); flG.translate(0, .025, 0);
  const pads = [], fls = [];
  for (const s of [-1, 1]) {
    const water = new THREE.Mesh(new THREE.PlaneGeometry(CW, clen), waterM); water.rotation.x = -Math.PI / 2; water.position.set(s * CX, .035, czc); g.add(water); out.push(water);
    for (const k of [-1, 1]) { const kb = new THREE.Mesh(new THREE.BoxGeometry(.07, .07, clen + .07), kerbM); kb.position.set(s * CX + k * (CW / 2 + .035), .035, czc); g.add(kb); out.push(kb); }
    for (const k of [-1, 1]) { const kb = new THREE.Mesh(new THREE.BoxGeometry(CW, .07, .07), kerbM); kb.position.set(s * CX, .035, czc + k * (clen / 2 + .035)); g.add(kb); out.push(kb); }
    for (let z = cz0 + .4; z < cz1 - .3; z += rnd(.5, 1.3)) { pads.push([s * CX + rnd(-.09, .09), z, rnd(.7, 1.3)]); if (Math.random() < .3) fls.push([s * CX + rnd(-.08, .08), z + rnd(-.05, .05)]); }
  }
  { const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), E = new THREE.Euler();
    const pm = new THREE.InstancedMesh(padG, padM, pads.length); pads.forEach(([x, z, sc], i) => pm.setMatrixAt(i, M4.compose(P.set(x, .04, z), Q.setFromEuler(E.set(0, rnd(0, 6.28), 0)), S.set(sc, 1, sc)))); g.add(pm); out.push(pm);
    if (fls.length) { const fm = new THREE.InstancedMesh(flG, flowerM, fls.length); fls.forEach(([x, z], i) => fm.setMatrixAt(i, M4.compose(P.set(x, .045, z), Q.identity(), S.set(1, 1, 1)))); g.add(fm); out.push(fm); } }

  // ---- 8 · real grass clumps (CC0 model), instanced on the open ground between the ferns and the water, and beyond it ----
  world.prop('grass_medium_01', { env: .7 }).then(o => { if (!o) return;
    const meshes = []; o.updateMatrixWorld(true); o.traverse(c => { if (c.isMesh) meshes.push(c); });
    const spots = [];
    for (let z = z0; z < z1 - .3; z += rnd(.35, .7)) for (const s of [-1, 1]) { if (z > z0 + 2.1) spots.push([s * rnd(1.68, 2.12), z]); if (Math.random() < .6) spots.push([s * rnd(2.68, 3.05), z + rnd(-.2, .2)]); }
    const use = small ? spots.filter((_, i) => i % 2 === 0) : spots;
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), E = new THREE.Euler(), add = [];
    for (const m of meshes) { const geo = m.geometry.clone().applyMatrix4(m.matrixWorld), im = new THREE.InstancedMesh(geo, m.material, use.length);
      use.forEach(([x, z], i) => { const sc = rnd(.55, 1.0); im.setMatrixAt(i, M4.compose(P.set(x, 0, z), Q.setFromEuler(E.set(0, rnd(0, 6.28), 0)), S.set(sc, sc * rnd(.8, 1.2), sc))); });
      im.computeBoundingSphere(); im.name = 'grass'; g.add(im); add.push(im); }
    world.compileOnly?.(add); });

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
