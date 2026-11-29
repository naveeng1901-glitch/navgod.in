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

  // ---- 1 · rain clouds under the ceiling: two drifting layers, heavy grey bellies, lit a little warmer at their thin edges ----
  for (const [y, op, sc, sp] of (small ? [[HALL_H - .7, .9, .32, 1]] : [[HALL_H - .45, 1., .26, 1], [HALL_H - 1.15, .7, .4, 1.6]])) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(W - .05, L - .1), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
      uniforms: { uTime: T, uOp: { value: op }, uSc: { value: sc }, uSp: { value: sp } },
      vertexShader: 'varying vec2 vUv; varying vec3 vW; void main(){ vUv=uv; vW=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }',
      fragmentShader: `uniform float uTime,uOp,uSc,uSp; varying vec2 vUv; varying vec3 vW; ${FBM}
        void main(){
          vec2 p=vW.xz*uSc+vec2(uTime*.012,uTime*.02)*uSp;
          float d=fb(p+fb(p*.6-uTime*.006)*1.4);
          float a=smoothstep(.25,.65,d);
          vec3 belly=vec3(.36,.39,.42), lit=vec3(.86,.84,.8);
          vec3 col=mix(lit,belly,smoothstep(.45,.85,d));
          float e=smoothstep(0.,.06,vUv.x)*smoothstep(1.,.94,vUv.x)*smoothstep(0.,.04,vUv.y)*smoothstep(1.,.96,vUv.y);
          gl_FragColor=vec4(col,a*e*uOp); }`,
    }));
    m.rotation.x = Math.PI / 2; m.position.set(0, y, 0); m.renderOrder = 4; m.raycast = () => {}; g.add(m); out.push(m);
  }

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
  const ZA = z1 - 3.4, bark = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 512; const x = c.getContext('2d');
    x.fillStyle = '#7a6650'; x.fillRect(0, 0, 128, 512);
    for (let i = 0; i < 70; i++) { x.strokeStyle = `rgba(${rnd(20, 40) | 0},${rnd(15, 30) | 0},${rnd(10, 20) | 0},${rnd(.3, .7)})`; x.lineWidth = rnd(1, 4); x.beginPath(); const sx = rnd(0, 128); x.moveTo(sx, 0); for (let y = 0; y <= 512; y += 32) x.lineTo(sx + Math.sin(y * .02 + i) * 6, y); x.stroke(); }
    for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(${rnd(120, 150) | 0},${rnd(105, 125) | 0},${rnd(80, 95) | 0},.25)`; x.fillRect(rnd(0, 128), rnd(0, 512), rnd(4, 12), rnd(20, 60)); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
  { const geos = [], V = (x, y, z) => new THREE.Vector3(x, y, z), FOOT = 1.78, TOP = 3.9;
    const root = (pts, r, seg = 40) => { const ge = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, r, small ? 5 : 7, false);
      const col = [], p = ge.attributes.position, nrm = ge.attributes.normal;
      for (let i = 0; i < p.count; i++) { const up = nrm.getY(i), moss = Math.max(0, up - .35) * 1.4; col.push(1 - moss * .55, .95 + moss * .1, .88 - moss * .6); }   // moss where the rain lands
      ge.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geos.push(ge); };
    const NR = small ? 14 : 24;
    for (let i = 0; i < NR; i++) {   // the main roots, each from one bank over to the other, braided around the arch line
      const dz = rnd(-.6, .6), ph = rnd(0, 6.28), r = rnd(.04, .11), wid = rnd(.9, 1.1), pts = [];
      for (let k = 0; k <= 12; k++) { const t = k / 12, a = Math.PI * t, x = -Math.cos(a) * FOOT * wid, y = Math.sin(a) * TOP * (1 - .08 * Math.cos(a * 2));
        pts.push(V(x + Math.sin(t * 9 + ph) * .09, Math.max(0, y + Math.cos(t * 7 + ph) * .12), ZA + dz * (.45 + .55 * Math.abs(Math.cos(a))) + Math.sin(t * 6 + ph) * .2)); }   // the roots braid together at the crown, splay apart at the feet
      pts[0].y = -.05; pts[12].y = -.05; pts[0].x -= rnd(.1, .4); pts[12].x += rnd(.1, .4);   // spreading out where they grip the ground
      root(pts, r); }
    for (let i = 0; i < (small ? 6 : 14); i++) {   // aerial roots hanging from the arch, a few reaching the ground
      const a = rnd(.25, .75) * Math.PI, x0 = -Math.cos(a) * FOOT, y0 = Math.sin(a) * TOP - .05, z = ZA + rnd(-.3, .3), len = Math.random() < .3 ? y0 : rnd(.4, 1.4);
      if (Math.abs(x0) < 1.05 && len > 1.1) continue;   // never down into the catwalk where the models walk
      const pts = []; for (let k = 0; k <= 5; k++) { const t = k / 5; pts.push(V(x0 + Math.sin(t * 5 + i) * .05, y0 - len * t, z + Math.cos(t * 4 + i) * .04)); }
      root(pts, rnd(.008, .02), 10); }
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
