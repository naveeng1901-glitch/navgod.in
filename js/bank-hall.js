/* Hall 05, Redesign: "the Mint & the Pressing Plant", dressed as a marble bank hall.
   Cream marble walls over a green-marble dado with a brass rail, a cream and verde checker floor;
   the currency side gets a teller counter (brass grille, ₹500 bundles, a magnifier, a banker's lamp) under uncut press sheets,
   the end wall a round brass vault door standing ajar with a trolley of bundles; the album side a walnut listening console.
   Everything is unlit (baked-in vertex shading and brass matcaps, like Hall 04's newsroom): no new lights, no shadows to toggle.
   bankSteps() returns small build steps: the museum runs them one per frame during startup, then merges the still pieces. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

let seed = 11;
const R = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
const canvasTex = (draw, w, h, rep) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
};
const SERIF = 'Fraunces, Georgia, serif', SANS = 'Inter, system-ui, sans-serif';

/* marble that tiles: soft clouds and wandering veins, each drawn nine times (wrapped) so repeats show no seam */
function marble(c, w, h, { base, cloud, vein, soft, gold, nv = 26 }) {
  c.fillStyle = base; c.fillRect(0, 0, w, h);
  const wrap = f => { for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { c.save(); c.translate(dx, dy); f(); c.restore(); } };
  const clouds = Array.from({ length: 36 }, () => [R() * w, R() * h, w * (.05 + R() * .16)]);
  wrap(() => clouds.forEach(([x, y, r]) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, cloud); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); }));
  const path = () => { let x = R() * w, y = R() * h, a = -.6 + R() * 1.2 + (R() < .5 ? 0 : Math.PI); const p = [[x, y]]; const n = 50 + R() * 90;
    for (let s = 0; s < n; s++) { a += (R() - .5) * .45; x += Math.cos(a) * w * .009; y += Math.sin(a) * h * .009; p.push([x, y]); } return p; };
  const draw = (paths, col, lw) => wrap(() => paths.forEach(([p, k]) => { c.strokeStyle = col; c.lineWidth = lw * k; c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); }));
  draw(Array.from({ length: Math.round(nv * .4) }, () => [path(), .6 + R()]), soft, 9);
  draw(Array.from({ length: nv }, () => [path(), .3 + R()]), vein, 2.2);
  if (gold) draw(Array.from({ length: 7 }, () => [path(), .5 + R() * .6]), gold, 1.3);
}

export function bankSteps(world, hall, HALL_H) {
  const g = hall.group, W = hall.W, z0 = -hall.L / 2, z1 = z0 + 15.9, xw = W / 2;
  const low = world.gpu.tier === 'low', S = world.isMobile ? .38 : low ? .5 : 1;   // (phones too, 2026-11-29: half-size drawn textures, a quarter of the memory)   // built-in graphics: half-size canvases
  const K = world.benchKit(); world.deskMats(K); const { lit } = K;
  const brass = K.brassM, black = K.blackM;
  const shade = (kind, w, d, a, x, z) => { const s = world.shadowMesh(kind, w, d, a); s.rotation.x = -Math.PI / 2; s.position.set(x, .012, z); g.add(s); return s; };
  const add = (geo, m, x, y, z, parent = g) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); parent.add(o); return o; };
  const box = (w, h, d, col, m, x, y, z, parent) => add(lit(new THREE.BoxGeometry(w, h, d), col), m, x, y, z, parent);
  const rbox = (w, h, d, r, col, m, x, y, z, parent) => add(lit(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2, h / 2, d / 2) * .999), col), m, x, y, z, parent);
  const cyl = (r0, r1, h, m, x, y, z, seg = 20, parent) => add(new THREE.CylinderGeometry(r0, r1, h, seg), m, x, y, z, parent);
  const rod = (a, b, r, m = brass, parent = g) => { const d = b.clone().sub(a), o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 10), m);
    o.position.copy(a).add(b).multiplyScalar(.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); parent.add(o); return o; };
  const T = {};   // shared textures and materials, made in the first step
  const img = url => { const t = world.loader.load(url); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const spin = (o, speed, axis) => { o.userData.spin = speed; o.userData.spinAxis = axis; (world.spinners ||= []).push(o); };

  /* a ₹500 bundle: the note on top, its banded edge on the sides (a thin strip of the same picture, shaded) */
  const bundleGeo = (() => { const geo = new THREE.BoxGeometry(.24, .016, .106), uv = geo.attributes.uv;
    for (let i = 0; i < 24; i++) { const f = Math.floor(i / 4); if (f === 2) continue;
      const u = uv.getX(i), v = uv.getY(i); if (f <= 1) uv.setXY(i, .5 + (u - .5) * .02, .5 + (v - .5) * .02); else uv.setXY(i, u, .5 + (v - .5) * .03); }
    return lit(geo, '#ffffff', .62); })();
  const bundle = (k, x, y, z, ry = 0, parent = g) => { const o = new THREE.Mesh(bundleGeo, T.bundleM[k]); o.position.set(x, y, z); o.rotation.y = ry; parent.add(o); return o; };

  return [
    // ---------------------------------------------------------------- 1 · the room: checker floor, marble walls, verde dado, brass rail
    () => {
      T.creamM = K.M(canvasTex((c, w, h) => marble(c, w, h, { base: '#efe6d6', cloud: 'rgba(214,198,172,.35)', vein: 'rgba(150,130,108,.42)', soft: 'rgba(170,150,126,.14)', gold: 'rgba(196,160,92,.5)' }), 1024 * S, 512 * S, true));
      T.verde = canvasTex((c, w, h) => marble(c, w, h, { base: '#1d3b2e', cloud: 'rgba(52,96,74,.4)', vein: 'rgba(196,214,196,.17)', soft: 'rgba(120,160,130,.1)', nv: 20 }), 1024 * S, 512 * S, true);
      T.verdeM = K.M(T.verde);
      // the floor: cream and verde squares on the diagonal, thin dark joints
      // real cream and verde marble squares (tools/make_materials.py: 4 x 4 squares of 90 cm, cut from real stone)
      const tile = world.loader.load('assets/materials/checker_bank.jpg'); tile.colorSpace = THREE.SRGBColorSpace; tile.wrapS = tile.wrapT = THREE.RepeatWrapping; tile.anisotropy = 8;
      const RL = z1 - z0; tile.repeat.set(W / 3.6, RL / 3.6);
      const floor = new THREE.Mesh(new THREE.PlaneGeometry(W - .02, RL - .02), new THREE.MeshBasicMaterial({ map: tile, color: new THREE.Color(.8, .78, .75) }));
      floor.rotation.x = -Math.PI / 2; floor.position.set(0, .004, (z0 + z1) / 2); g.add(floor);
      world.floorShader?.(floor.material, 'redesign', { shine: .55, lod: 1 });   // polished marble: the room's soft reflection in it
      // veins over the baked walls: a multiply layer keeps the baked light and adds the stone
      const veins = canvasTex((c, w, h) => marble(c, w, h, { base: '#ffffff', cloud: 'rgba(236,228,214,.16)', vein: 'rgba(140,128,116,.32)', soft: 'rgba(170,158,140,.06)', gold: 'rgba(200,160,90,.45)', nv: 26 }), 2048 * S, 1024 * S, true);   // Calacatta: near-white, fine grey veins, a few gold
      const vm = (len, hh) => { const t = veins.clone(); t.repeat.set(len / 5, hh / 2.5); t.needsUpdate = true; return new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, blending: THREE.MultiplyBlending, premultipliedAlpha: true }); };
      const y0 = 1.1, y1 = HALL_H - 1.25, hh = y1 - y0;
      for (const sx of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(RL, hh), vm(RL, hh)); p.rotation.y = -sx * Math.PI / 2; p.position.set(sx * (xw - .02), y0 + hh / 2, (z0 + z1) / 2); g.add(p); }
      { const p = new THREE.Mesh(new THREE.PlaneGeometry(W, hh), vm(W, hh)); p.rotation.y = Math.PI; p.position.set(0, y0 + hh / 2, z1 - .02); g.add(p); }
      // the dado: verde panels framed in a lighter line, a brass rail along the top, all round the room
      const dadoTex = (len) => { const t = canvasTex((c, w, h) => { c.drawImage(T.verde.image, 0, 0, w, h); c.strokeStyle = 'rgba(216,190,128,.55)'; c.lineWidth = 3; c.strokeRect(w * .06, h * .14, w * .88, h * .72); c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 6; c.strokeRect(2, 2, w - 4, h - 4); }, 512 * S, 448 * S, true); t.repeat.set(len / 1.2, 1); return new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(.82, .82, .8) }); };
      const DH = 1.05, dado = (len, x, z, ry) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(len, DH), dadoTex(len)); p.rotation.y = ry; p.position.set(x, DH / 2, z); g.add(p);
        const r = new THREE.Mesh(new THREE.CylinderGeometry(.022, .022, len, 10), brass); r.rotation.set(0, ry, Math.PI / 2); r.position.set(x + Math.sin(ry) * .02, DH + .01, z + Math.cos(ry) * .02); g.add(r); };   // a hair proud of the panel, into the room
      for (const sx of [-1, 1]) dado(RL, sx * (xw - .025), (z0 + z1) / 2, -sx * Math.PI / 2);
      dado(W, 0, z1 - .025, Math.PI);
      for (const sx of [-1, 1]) dado(2, sx * 3.5, z0 + .025, 0);
    },

    // ---------------------------------------------------------------- 2 · the right wall is all currency: past the notes, a teller counter with the bundles, press sheets above
    () => {
      T.bundleM = [1, 2, 3].map(k => new THREE.MeshBasicMaterial({ map: img(`assets/wall/currency/bundle_${k}.jpg`), vertexColors: true }));
      T.noteM = [1, 2, 3].map(k => new THREE.MeshBasicMaterial({ map: img(`assets/wall/currency/note_${k}.jpg`) }));
      const sd = TELLER.side, face = -sd * Math.PI / 2, zc = TELLER.z, len = TELLER.len, cx = sd * (xw - .4), top = 1.02, front = cx - sd * .36, nb = 4, bay = len / nb;
      box(.72, top - .1, len, '#6a442a', K.woodM, cx, .1 + (top - .1) / 2, zc);                          // walnut body
      box(.74, .1, len + .02, '#2a2a2a', K.steelM, cx, .05, zc);                                          // a black kick plinth
      for (let i = 0; i < nb; i++) {                                                                      // verde panels in brass frames
        const pz = zc - len / 2 + bay / 2 + i * bay, pw = bay - .3, p = new THREE.Mesh(new THREE.PlaneGeometry(pw, .6), T.verdeM.clone()); p.material.vertexColors = false; p.material.color = new THREE.Color(.85, .85, .82);
        p.rotation.y = face; p.position.set(front - sd * .006, .55, pz); g.add(p);
        for (const dy of [-.31, .31]) box(.012, .016, pw + .03, '#d2ab62', brass, front - sd * .008, .55 + dy, pz);
        for (const dz of [-1, 1]) box(.012, .62, .016, '#d2ab62', brass, front - sd * .008, .55, pz + dz * (pw / 2 + .007));
      }
      rbox(.86, .06, len + .14, .015, '#ffffff', T.creamM, cx - sd * .06, top + .03, zc);                 // the marble top
      // (2026-11-29) the counter, dressed: a brass edge on the marble, fluted brass pilasters between the panels, a brass foot rail on brackets
      box(.014, .022, len + .14, '#d2ab62', brass, cx - sd * .49, top + .035, zc);
      for (let i = 0; i <= nb; i++) { const pz = zc - len / 2 + i * bay; box(.02, .86, .075, '#6a442a', K.woodM, front - sd * .004, .53, pz);
        for (const dz of [-.022, 0, .022]) cyl(.0075, .0075, .8, brass, front - sd * .016, .53, pz + dz, 8);
        cyl(.03, .03, .03, brass, front - sd * .016, .95, pz, 14); cyl(.03, .03, .03, brass, front - sd * .016, .12, pz, 14); }
      { const fr = new THREE.Mesh(new THREE.CylinderGeometry(.022, .022, len - .1, 16), brass); fr.rotation.x = Math.PI / 2; fr.position.set(front - sd * .2, .2, zc); g.add(fr);
        for (let i = 0; i < nb; i++) { const pz = zc - len / 2 + bay / 2 + i * bay; rod(new THREE.Vector3(front - sd * .01, .2, pz), new THREE.Vector3(front - sd * .2, .2, pz), .01); } }
      // the brass grille: posts, two rails, close bars, a lacquered frieze with its sign
      const gx = cx + sd * .1, gy0 = 1.45, gy1 = 2.42;
      for (let i = 0; i <= nb; i++) box(.05, gy1 + .08 - top, .05, '#d2ab62', brass, gx, (top + gy1 + .08) / 2, zc - len / 2 + i * bay);
      for (const y of [gy0, gy1]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, len, 8), brass); r.rotation.x = Math.PI / 2; r.position.set(gx, y, zc); g.add(r); }
      const barG = new THREE.CylinderGeometry(.0065, .0065, gy1 - gy0, 6);
      for (let z = zc - len / 2 + .06; z < zc + len / 2 - .03; z += .075) if (((z - (zc - len / 2)) % bay) > .05) add(barG, brass, gx, (gy0 + gy1) / 2, z);
      const sign = canvasTex((c, w, h) => {
        const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#173326'); gr.addColorStop(1, '#0d1f17'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
        c.strokeStyle = '#c9a24e'; c.lineWidth = 3; c.strokeRect(8, 8, w - 16, h - 16);
        c.fillStyle = '#e2c27a'; c.font = `600 ${h * .46}px ${SERIF}`; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText('CURRENCY EXCHANGE   ✦   TELLERS 1 – 4', w / 2, h * .54);
      }, 2048 * S, 112 * S);
      box(.09, .3, len + .08, '#4a2e1c', K.woodM, gx, gy1 + .23, zc);
      const sp = new THREE.Mesh(new THREE.PlaneGeometry(len, .26), new THREE.MeshBasicMaterial({ map: sign })); sp.rotation.y = face; sp.position.set(gx - sd * .047, gy1 + .23, zc); g.add(sp);
      for (const y of [gy1 + .075, gy1 + .385]) box(.11, .02, len + .1, '#d2ab62', brass, gx, y, zc);
      shade('rect', 1.2, len + .6, .32, cx - sd * .1, zc);
      // the ledge, gathered in the middle so the close stop takes it all in:
      // bundles on a brass tray, a loose pair, a note under a magnifier, a fan of the three designs, a banker's lamp
      const lx = front + sd * .2, ly = top + .06, nr = sd * Math.PI / 2;
      { const inl = new THREE.Mesh(new THREE.PlaneGeometry(.36, 3.6), new THREE.MeshBasicMaterial({ color: '#2e5a46', polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 })); inl.rotation.x = -Math.PI / 2; inl.position.set(lx + sd * .01, ly + .0008, zc - .1); g.add(inl); }   // (2026-11-29) a green leather writing inlay along the ledge
      box(.32, .01, .95, '#d2ab62', brass, lx, ly + .005, zc - .95);
      T.bandG ||= lit(new THREE.BoxGeometry(.036, .0172, .1075), '#f1e6c9'); T.bandM ||= new THREE.MeshBasicMaterial({ vertexColors: true });
      const banded = o => { const b = new THREE.Mesh(T.bandG, T.bandM); o.add(b); return o; };   // (2026-11-29) a paper band round each bundle's middle
      [-1.25, -.95, -.65].forEach((dz, k) => { for (let n = 0; n < 6; n++) banded(bundle(k, lx, ly + .018 + n * .0165, zc + dz, nr + (R() - .5) * .08));
        const fan = new THREE.PlaneGeometry(.24, .106); fan.rotateX(-Math.PI / 2); const f = add(fan, T.noteM[k], lx + sd * .012, ly + .018 + 5.5 * .0165 + .0012, zc + dz + .015); f.rotation.y = nr + .1 + R() * .08; });   // the top note slipped a little, fanned
      banded(bundle(0, lx + sd * .02, ly + .012, zc - .3, nr + .35)); banded(bundle(2, lx - sd * .01, ly + .028, zc - .27, nr + .2));
      rbox(.3, .008, .42, .004, '#ffffff', K.leatherM, lx, ly + .004, zc + .2);
      const note = (k, x, y, z, ry) => { const ge = new THREE.PlaneGeometry(.24, .106); ge.rotateX(-Math.PI / 2); const o = add(ge, T.noteM[k], x, y, z); o.rotation.y = ry; return o; };
      const under = note(0, lx, ly + .01, zc + .2, nr);
      { const lens = new THREE.Group(); lens.position.set(lx - sd * .02, ly + .17, zc + .18); lens.rotation.set(0, face, 0); g.add(lens);
        const tilt = new THREE.Group(); tilt.rotation.x = -1.05; lens.add(tilt);
        // (2026-11-29) a real lens: each point traces your eye's ray down to the note and reads it nearer the lens's centre, so the note swells under the glass and shifts as you move
        const LU = { uMap: { value: T.noteM[0].map }, uInv: { value: new THREE.Matrix4() }, uY: { value: ly + .011 }, uC: { value: new THREE.Vector3() }, uN: { value: new THREE.Vector3() }, uK: { value: 2.1 } };
        const lensDisc = new THREE.Mesh(new THREE.CircleGeometry(.085, 48), new THREE.ShaderMaterial({ uniforms: LU,
          vertexShader: 'varying vec3 vW; varying vec2 vUv; void main(){ vUv=uv; vW=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }',
          fragmentShader: `uniform sampler2D uMap; uniform mat4 uInv; uniform float uY, uK; uniform vec3 uC, uN; varying vec3 vW; varying vec2 vUv;
            void main(){ vec3 rd=normalize(vW-cameraPosition); float t=(uY-vW.y)/rd.y; vec3 hit=vW+rd*t;
              vec3 rc=normalize(uC-cameraPosition); vec3 c0=uC+rc*((uY-uC.y)/rc.y);
              hit=uN+(hit-c0)/uK; vec3 q=(uInv*vec4(hit,1.)).xyz; vec2 uv=vec2((q.x+.12)/.24,(.053-q.z)/.106);
              vec3 col=(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.)?vec3(.16,.11,.07):texture2D(uMap,uv).rgb;
              float r=length(vUv-.5)*2.; col*=1.-.35*smoothstep(.6,1.,r); col+=vec3(1.)*smoothstep(.12,0.,length(vUv-vec2(.36,.7)))*.35;
              gl_FragColor=vec4(col,1.); }` }));
        const noteL = new THREE.Matrix4().compose(new THREE.Vector3(lx, ly + .01, zc + .2), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), nr), new THREE.Vector3(1, 1, 1));   // the note's place in the hall (the note itself gets merged away)
        lensDisc.onBeforeRender = () => { LU.uInv.value.multiplyMatrices(g.matrixWorld, noteL); LU.uY.value = LU.uInv.value.elements[13] + .001; LU.uN.value.setFromMatrixPosition(LU.uInv.value); LU.uInv.value.invert(); lensDisc.getWorldPosition(LU.uC.value); };
        tilt.add(lensDisc);
        tilt.add(new THREE.Mesh(new THREE.TorusGeometry(.088, .008, 10, 48), brass));
        const bx = lx + sd * .05, bz = zc + .42; cyl(.058, .058, .004, K.blackM, bx, ly + .004, bz, 28); cyl(.05, .056, .014, brass, bx, ly + .012, bz, 28); cyl(.03, .04, .012, brass, bx, ly + .025, bz, 24); rod(new THREE.Vector3(bx, ly, bz), new THREE.Vector3(bx, ly + .2, bz), .006);
        rod(new THREE.Vector3(bx, ly + .2, bz), new THREE.Vector3(lx - sd * .01, ly + .2, zc + .27), .005); }
      [[0, -.32], [1, 0], [2, .32]].forEach(([k, a], i) => note(k, lx + sd * .02 + Math.sin(a) * .06, ly + .006 + i * .002, zc + .75 + Math.cos(a) * .01 - i * .02, nr + a));
      for (const bz of [zc + 1.25, zc - 2.02, zc + 2.08]) { const bx = lx + sd * .04;   // the banker's lamps (2026-11-29: a real one; 2026-12-11, his pick: three along the counter)
        const base = rbox(.24, .028, .15, .012, '#d2ab62', brass, bx, ly + .014, bz); base.rotation.y = nr;
        cyl(.028, .034, .02, brass, bx, ly + .036, bz, 18);
        const stem = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(bx, ly + .04, bz), new THREE.Vector3(bx, ly + .2, bz), new THREE.Vector3(bx - sd * .015, ly + .3, bz), new THREE.Vector3(bx - sd * .05, ly + .335, bz)]), 20, .008, 10), brass); g.add(stem);
        world.makeCaseEnvNow?.();
        const glassM = new THREE.MeshStandardMaterial({ color: '#0e5236', roughness: .12, metalness: .15, envMap: world.caseEnv, envMapIntensity: 1.4, side: THREE.FrontSide });
        const SL = .42, shx = bx - sd * .07, shy = ly + .36;
        const sh = new THREE.Mesh(new THREE.CylinderGeometry(.085, .085, SL, 40, 1, true, Math.PI / 2, Math.PI), glassM); sh.rotation.x = Math.PI / 2; sh.position.set(shx, shy, bz); g.add(sh);
        const inner = new THREE.Mesh(new THREE.CylinderGeometry(.083, .083, SL - .01, 40, 1, true, Math.PI / 2, Math.PI), new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff2d0').multiplyScalar(1.3), side: THREE.BackSide, toneMapped: false })); inner.rotation.x = Math.PI / 2; inner.position.set(shx, shy, bz); g.add(inner);   // its cased white glass lining, glowing
        for (const dz of [-SL / 2, SL / 2]) { const cap = new THREE.Mesh(new THREE.CircleGeometry(.088, 32, 0, Math.PI), brass); cap.position.set(shx, shy, bz + dz); if (dz < 0) cap.rotation.y = Math.PI; g.add(cap); }
        { const rim = new THREE.Mesh(new THREE.TorusGeometry(.086, .004, 6, 40, Math.PI), brass); rim.rotation.y = Math.PI / 2; rim.position.set(shx, shy, bz); }   // (the cap edges read enough)
        for (let k = 0; k < 9; k++) { const bead = new THREE.Mesh(new THREE.SphereGeometry(.0045, 6, 4), brass); bead.position.set(shx + sd * .07, shy - .04 - k * .011, bz + .12); g.add(bead); }   // the pull chain
        { const pb = new THREE.Mesh(new THREE.SphereGeometry(.009, 10, 8), brass); pb.position.set(shx + sd * .07, shy - .14, bz + .12); g.add(pb); }
        const glow = new THREE.Mesh(new THREE.PlaneGeometry(.12, SL - .04), new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff1cf').multiplyScalar(1.6), toneMapped: false })); glow.rotation.x = Math.PI / 2; glow.position.set(shx, shy - .05, bz); g.add(glow);
        const pool = new THREE.Mesh(new THREE.PlaneGeometry(.9, .7), new THREE.MeshBasicMaterial({ map: world.softTex(), color: '#ffdca0', transparent: true, opacity: .55, depthWrite: false, blending: THREE.AdditiveBlending }));
        pool.rotation.x = -Math.PI / 2; pool.position.set(shx, ly + .003, bz); pool.rotation.z = Math.PI / 2; g.add(pool);
        const wp = new THREE.Mesh(new THREE.PlaneGeometry(1.1, .9), pool.material); wp.rotation.y = face; wp.position.set(gx - sd * .06, ly + .42, bz); g.add(wp); }   // and on the grille behind it
      world.prop('mantel_clock_01', { env: 1 }).then(o => { if (!o) return; world.placeProp(g, o, cx + sd * .02, top + .06, zc + 1.5, -sd * Math.PI / 2); });   // (2026-11-29) a carved mantel clock against the grille
      // (2026-11-29) the teller's things: a brass bell, an ink stamp on its pad, an open ledger, a note-counting machine
      { const bz = zc + 1.7, bx = lx + sd * .02; cyl(.045, .05, .012, K.steelM, bx, ly + .006, bz, 24);
        const dome = new THREE.Mesh(new THREE.SphereGeometry(.045, 24, 12, 0, 6.29, 0, Math.PI / 2), brass); dome.position.set(bx, ly + .012, bz); g.add(dome); cyl(.006, .006, .02, brass, bx, ly + .066, bz, 8); cyl(.012, .012, .006, brass, bx, ly + .078, bz, 12); }
      { const bz = zc - 1.7, bx = lx;
        rbox(.1, .014, .14, .004, '#2a2a2a', K.steelM, bx, ly + .007, bz); box(.08, .002, .12, '#3a1a5a', K.leatherM, bx, ly + .015, bz);
        rbox(.05, .02, .07, .004, '#6a442a', K.woodM, bx + sd * .1, ly + .01, bz + .02); cyl(.012, .016, .07, K.woodM, bx + sd * .1, ly + .055, bz + .02, 12); const knob = new THREE.Mesh(new THREE.SphereGeometry(.02, 12, 8), K.woodM); knob.position.set(bx + sd * .1, ly + .1, bz + .02); g.add(knob); }
      { const bz = zc - 2.0, bx = lx - sd * .02, page = canvasTex((c, w, h) => { c.fillStyle = '#f3ead6'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(120,90,60,.35)'; c.lineWidth = 1;
          for (let y = h * .12; y < h; y += h * .06) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); } c.strokeStyle = 'rgba(160,40,40,.5)'; c.beginPath(); c.moveTo(w * .7, 0); c.lineTo(w * .7, h); c.stroke();
          c.fillStyle = 'rgba(40,40,90,.75)'; c.font = `italic ${h * .04}px Georgia`; for (let y = h * .17, i = 0; y < h * .9; y += h * .06, i++) { c.fillText(['Recd', 'Paid', 'Ex.', 'Dep.'][i % 4] + ' - ' + (100 + i * 37) % 900, w * .06, y); c.fillText('\u20b9 ' + ((i * 271) % 9000 + 500), w * .73, y); } }, 256 * S, 360 * S);
        for (const k of [-1, 1]) { const pg = new THREE.PlaneGeometry(.17, .24); pg.rotateX(-Math.PI / 2); pg.rotateZ(k * .04); const o = add(pg, new THREE.MeshBasicMaterial({ map: page }), bx, ly + .012, bz + k * .087); o.rotation.y = nr; }
        rbox(.26, .01, .37, .004, '#5a1e1a', K.leatherM, bx, ly + .005, bz); }
      { const bz = zc + 1.95, bx = lx - sd * .03;
        rbox(.24, .12, .2, .02, '#e8e2d4', T.creamM, bx, ly + .06, bz); box(.15, .03, .16, '#2a2a2a', K.steelM, bx - sd * .03, ly + .135, bz);
        const disp = new THREE.Mesh(new THREE.PlaneGeometry(.07, .025), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff3b2a').multiplyScalar(1.4), toneMapped: false })); disp.rotation.y = face; disp.position.set(bx - sd * .121, ly + .09, bz); g.add(disp); }
      { const glassT = canvasTex((c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = 'rgba(220,235,230,.08)'; c.fillRect(0, 0, w, h);
          const gr = c.createLinearGradient(0, h * .3, 0, h * .55); gr.addColorStop(0, '#f6dc96'); gr.addColorStop(.5, '#c99a3c'); gr.addColorStop(1, '#8a6420');
          c.textAlign = 'center'; for (let i = 0; i < nb; i++) { const x = (i + .5) * w / nb;
            c.font = `500 ${h * .2}px "Bodoni Moda", Georgia, serif`; c.fillStyle = 'rgba(40,25,8,.5)'; c.fillText('CASHIER', x + 2, h * .5 + 2); c.fillStyle = gr; c.fillText('CASHIER', x, h * .5);
            c.font = `italic 500 ${h * .12}px "Bodoni Moda", Georgia, serif`; c.fillText('No. ' + (i + 1), x, h * .72); } }, 2048 * S, 256 * S);
        const pane = new THREE.Mesh(new THREE.PlaneGeometry(len, gy1 - gy0), new THREE.MeshBasicMaterial({ map: glassT, transparent: true, depthWrite: false }));
        pane.rotation.y = face; pane.position.set(gx - sd * .03, (gy0 + gy1) / 2, zc); pane.renderOrder = 2; pane.raycast = () => {}; g.add(pane); }
      // three uncut sheets, clipped to a brass rail above the counter
      const sx = sd * (xw - .045), railY = 5.3, rx = sd * (xw - .09);
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(.016, .016, len, 10), brass); rail.rotation.x = Math.PI / 2; rail.position.set(rx, railY, zc); g.add(rail);
      for (const z of [zc - len / 2, zc + len / 2]) box(.1, .05, .05, '#d2ab62', brass, sd * (xw - .05), railY, z);
      [-1.5, 0, 1.5].forEach((dz, k) => {
        const sh = new THREE.Mesh(new THREE.PlaneGeometry(1.24, 1.51), new THREE.MeshBasicMaterial({ map: img(`assets/wall/currency/sheet_${k + 1}.jpg`), color: new THREE.Color(.94, .93, .9) }));
        sh.rotation.set(0, face, (k - 1) * .012); sh.position.set(sx, railY - .08 - .755, zc + dz); g.add(sh);
        for (const cz of [-.45, .45]) { box(.03, .07, .055, '#1a1a1a', K.steelM, sx - sd * .02, railY - .07, zc + dz + cz); rod(new THREE.Vector3(rx, railY, zc + dz + cz), new THREE.Vector3(sx - sd * .02, railY - .04, zc + dz + cz), .004); }
      });
    },

    // ---------------------------------------------------------------- 3 · the vault door, ajar in the end wall (kept quiet: spun brass, two grooves, a plain wheel), bundles on a trolley beside it
    () => {
      const VY = 1.85, VZ = z1 - .02, RO = 1.5, D = .42, F = VZ - D;
      const inside = null && canvasTex((c, w, h) => {   // (retired 2026-11-29: the interior-mapped room below replaces this painted one) the strongroom, painted in perspective: deposit boxes on three walls, warm light
        c.fillStyle = '#17120c'; c.fillRect(0, 0, w, h);
        const bx0 = w * .3, by0 = h * .27, bx1 = w * .7, by1 = h * .7;
        const glow = c.createRadialGradient(w / 2, h * .42, 10, w / 2, h * .5, w * .6); glow.addColorStop(0, 'rgba(255,214,150,.5)'); glow.addColorStop(1, 'rgba(0,0,0,0)');
        const grid = (quad, nx, ny) => { const [a, b, cc, d] = quad, L2 = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
          for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
            const t0 = i / nx, t1 = (i + 1) / nx, s0 = j / ny, s1 = (j + 1) / ny, P = (t, s) => L2(L2(a, b, t), L2(d, cc, t), s);
            const pts = [P(t0 + .06 / nx, s0 + .08 / ny), P(t1 - .06 / nx, s0 + .08 / ny), P(t1 - .06 / nx, s1 - .08 / ny), P(t0 + .06 / nx, s1 - .08 / ny)];
            c.fillStyle = `rgb(${120 + R() * 30},${92 + R() * 20},${52 + R() * 12})`; c.beginPath(); pts.forEach((p, k) => (k ? c.lineTo(...p) : c.moveTo(...p))); c.closePath(); c.fill();
            c.strokeStyle = 'rgba(40,26,10,.8)'; c.lineWidth = 2; c.stroke();
            const m = P((t0 + t1) / 2, (s0 + s1) / 2); c.fillStyle = '#2a1a08'; c.beginPath(); c.arc(m[0], m[1], 2.5, 0, 6.29); c.fill();
          } };
        grid([[bx0, by0], [bx1, by0], [bx1, by1], [bx0, by1]], 8, 6);
        grid([[0, 0], [bx0, by0], [bx0, by1], [0, h]], 6, 6);
        grid([[bx1, by0], [w, 0], [w, h], [bx1, by1]], 6, 6);
        c.fillStyle = '#3a2c1c'; c.beginPath(); c.moveTo(0, h); c.lineTo(bx0, by1); c.lineTo(bx1, by1); c.lineTo(w, h); c.fill();
        c.globalCompositeOperation = 'lighter'; c.fillStyle = glow; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'source-over';
        const vg = c.createRadialGradient(w / 2, h / 2, w * .25, w / 2, h / 2, w * .5); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.75)'); c.fillStyle = vg; c.fillRect(0, 0, w, h);
      }, 1024 * S, 1024 * S);
      // (2026-11-29, his pick "C") the strongroom behind the door is a real-looking room: the disc in the opening ray-casts a box of brass deposit boxes,
      // a marble floor and a glowing ceiling ("interior mapping", as games do rooms behind windows): it shifts with you like real depth, for one disc
      const boxes = canvasTex((c, w, h) => { c.fillStyle = '#20150a'; c.fillRect(0, 0, w, h); const nx = 4, ny = 5, bw = w / nx, bh = h / ny;
        for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const x = i * bw, y = j * bh, lg = c.createLinearGradient(x, y, x + bw * .3, y + bh);
          const t = .88 + R() * .2; lg.addColorStop(0, `rgb(${236 * t | 0},${200 * t | 0},${126 * t | 0})`); lg.addColorStop(.55, `rgb(${190 * t | 0},${146 * t | 0},${74 * t | 0})`); lg.addColorStop(1, `rgb(${140 * t | 0},${100 * t | 0},${44 * t | 0})`);
          c.fillStyle = lg; c.fillRect(x + 5, y + 5, bw - 10, bh - 10);
          c.strokeStyle = 'rgba(255,240,200,.5)'; c.lineWidth = 2; c.strokeRect(x + 9, y + 9, bw - 18, bh - 18); c.strokeStyle = 'rgba(60,38,10,.6)'; c.strokeRect(x + 12, y + 12, bw - 24, bh - 24);
          c.fillStyle = '#f3e3b8'; c.fillRect(x + bw * .36, y + bh * .2, bw * .28, bh * .13); c.fillStyle = '#5a3d14'; c.font = `${bh * .09 | 0}px serif`; c.textAlign = 'center'; c.fillText(String(100 + i * 7 + j * 31 + (R() * 9 | 0)), x + bw * .5, y + bh * .3);
          c.fillStyle = '#3a2508'; c.beginPath(); c.arc(x + bw * .5, y + bh * .6, bw * .05, 0, 6.29); c.fill(); c.fillRect(x + bw * .49, y + bh * .6, bw * .02, bh * .1); }
      }, 512 * S, 640 * S);
      boxes.wrapS = boxes.wrapT = THREE.RepeatWrapping;
      const vfloor = world.loader.load('assets/materials/checker_bank.jpg'); vfloor.colorSpace = THREE.SRGBColorSpace; vfloor.wrapS = vfloor.wrapT = THREE.RepeatWrapping;
      // the back wall of the strongroom (2026-11-29, his ask): brass-edged shelves stacked with his own ₹ bundles, the middle shelf showing them face-out
      const backC = document.createElement('canvas'); backC.width = backC.height = 1024 * S; const backT = new THREE.CanvasTexture(backC); backT.colorSpace = THREE.SRGBColorSpace; backT.anisotropy = 4;
      { const pics = [1, 2, 3].map(k => `assets/wall/currency/bundle_${k}.jpg`), ims = []; world.prepAdd?.();
        const draw = () => { const c = backC.getContext('2d'), w = backC.width, h = backC.height, rows = 5, rh = h / rows;
          c.fillStyle = '#1b130b'; c.fillRect(0, 0, w, h);
          const tint = ims.map(im => { const t = document.createElement('canvas'); t.width = t.height = 1; const x = t.getContext('2d'); x.drawImage(im, 0, 0, 1, 1); const d = x.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2]]; });
          for (let r = 0; r < rows; r++) { const y0 = r * rh, base = y0 + rh * .9;
            const bg = c.createLinearGradient(0, y0, 0, base); bg.addColorStop(0, '#2a1c0f'); bg.addColorStop(1, '#5a4026'); c.fillStyle = bg; c.fillRect(0, y0, w, rh * .9);   // the shelf's shadowed back
            if (r === 2) { // face-out: the bundles stood up on the shelf, leaning a touch, the real designs
              const bw = w / 3.9, bh = bw * 339 / 768; for (let i = 0; i < 3; i++) { const im = ims[i % 3], x = w * .07 + i * bw * 1.18; c.save(); c.translate(x + bw / 2, base); c.rotate((R() - .5) * .05); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 14 * S; c.drawImage(im, -bw / 2, -bh * 1.02, bw, bh); c.restore(); }
            } else { // stacks of his bundles lying flat, seen a little from above: each one its printed top (the real design, foreshortened) over a banded paper edge
              let x = w * .025; while (x < w * .93) { const k = R() * 3 | 0, im = ims[k], [cr, cg, cb] = tint[k], bw = w * .185, top = bw * 339 / 768 * .32, edge = rh * .085, n = 3 + (R() * 4 | 0);
                for (let s = n - 1; s >= 0; s--) { const yy = base - (s + 1) * edge, xx = x + (R() - .5) * 5 * S;
                  const lg = c.createLinearGradient(0, yy, 0, yy + edge); lg.addColorStop(0, `rgb(${Math.min(255, cr * 1.1) | 0},${Math.min(255, cg * 1.1) | 0},${Math.min(255, cb * 1.1) | 0})`); lg.addColorStop(1, `rgb(${cr * .55 | 0},${cg * .55 | 0},${cb * .55 | 0})`);
                  c.fillStyle = lg; c.fillRect(xx, yy, bw, edge - S);
                  c.fillStyle = 'rgba(255,255,255,.16)'; for (let l = 1; l < 4; l++) c.fillRect(xx, yy + l * edge / 4, bw, .8 * S);   // the sheets' edges
                  c.fillStyle = '#f1e6c9'; c.fillRect(xx + bw * .44, yy, bw * .12, edge - S);   // the band
                  if (s === n - 1) { c.drawImage(im, xx, yy - top, bw, top); c.fillStyle = 'rgba(255,255,255,.1)'; c.fillRect(xx, yy - top, bw, top * .25); c.fillStyle = '#f1e6c9'; c.fillRect(xx + bw * .44, yy - top, bw * .12, top); } }
                x += bw + w * (.012 + R() * .016); } }
            const sg = c.createLinearGradient(0, base, 0, base + rh * .1); sg.addColorStop(0, '#e2bd72'); sg.addColorStop(.35, '#9c7434'); sg.addColorStop(1, '#3a2810'); c.fillStyle = sg; c.fillRect(0, base, w, rh * .1);   // the brass shelf edge
          }
          for (const x of [0, w - 10 * S]) { c.fillStyle = '#7a5a26'; c.fillRect(x, 0, 10 * S, h); }
          backT.needsUpdate = true; world.prepTick?.(); };
        let left = pics.length; (world.afterEntry ? world.afterEntry() : Promise.resolve()).then(() => pics.forEach((u, i) => { const im = new Image(); let tries = 0; im.onerror = () => { if (tries++ < 2) { im.src = u + '?r=' + tries; return; } im.onload(); };   // (2026-12-01: a failed picture is asked for again; if it never comes a blank stands in, so drawing never breaks)
          im.onload = () => { if (!im.naturalWidth) { const b = document.createElement('canvas'); b.width = b.height = 2; ims[i] = b; } else ims[i] = im; if (--left === 0) draw(); }; im.src = u; })); }
      const roomU = { uBox: { value: boxes }, uBack: { value: backT }, uFloor: { value: vfloor }, uCam: { value: new THREE.Vector3() }, uW: { value: 3.4 }, uH: { value: 3.5 }, uD: { value: 3.6 }, uY0: { value: -VY }, uGlow: { value: .55 } };
      const roomM = new THREE.ShaderMaterial({ uniforms: roomU,
        vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `uniform sampler2D uBox, uBack, uFloor; uniform vec3 uCam; uniform float uW, uH, uD, uY0, uGlow; varying vec3 vP;
          void main(){
            vec3 ro = uCam, rd = normalize(vP - uCam);
            float tx = (sign(rd.x) * uW * .5 - ro.x) / rd.x, ty = (rd.y > 0.0 ? uY0 + uH - ro.y : uY0 - ro.y) / rd.y, tz = (-uD - ro.z) / rd.z;
            float t = min(min(tx, ty), tz); vec3 p = ro + rd * t, col;
            if (t == tz) col = texture2D(uBack, vec2(p.x / uW + .5, (p.y - uY0) / uH)).rgb * 1.15;
            else if (t == tx) col = texture2D(uBox, vec2(-p.z * sign(rd.x) / 1.0, p.y / .8)).rgb * .78;
            else if (rd.y < 0.0) col = texture2D(uFloor, p.xz / 3.6).rgb * .6;
            else { float gl = 1.0 - smoothstep(.15, 1.2, length(p.xz - vec2(0.0, -uD * .5))); col = vec3(1.0, .86, .62) * (.3 + 1.9 * gl); }
            float depth = clamp(-p.z / uD, 0.0, 1.0), up = smoothstep(uY0, uY0 + uH, p.y);
            col *= mix(1.25, .5, depth) * (.62 + .55 * up) * vec3(1.06, .95, .8) * uGlow;
            gl_FragColor = vec4(col, 1.0);
          }` });
      const back = new THREE.Mesh(new THREE.CircleGeometry(RO, 64), roomM); back.rotation.y = Math.PI; back.position.set(0, VY, VZ - .05); g.add(back);   // (in front of the dado and its rail, which showed through the opening's foot)
      back.onBeforeRender = (r, sc, cam) => { roomU.uCam.value.copy(cam.position); back.worldToLocal(roomU.uCam.value); };   // the camera, in the disc's own frame (the room lies behind it, along -z)
      const tunnel = new THREE.CylinderGeometry(RO, RO, D, 64, 1, true); tunnel.rotateX(Math.PI / 2); lit(tunnel, '#8a7552', .35);
      add(tunnel, K.M(null, { side: THREE.DoubleSide }), 0, VY, VZ - D / 2);
      // the frame: one clean brass ring and a fine lip, in a thin verde surround
      const sur = new THREE.Mesh(new THREE.RingGeometry(1.86, 2.0, 96), new THREE.MeshBasicMaterial({ map: T.verde, color: new THREE.Color(.8, .8, .78) })); sur.rotation.y = Math.PI; sur.position.set(0, VY, VZ - .01); g.add(sur);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.68, .17, 24, 128), brass); ring.scale.z = .5; ring.position.set(0, VY, F + .1); g.add(ring);
      { const o = new THREE.Mesh(new THREE.TorusGeometry(RO, .03, 12, 128), brass); o.position.set(0, VY, F + .02); g.add(o); }
      // the door: spun brass, two quiet grooves; hinged on the left and standing half open
      const doorFace = canvasTex((c, w, h) => {
        const cx = w / 2, cy = h / 2;
        const gr = c.createRadialGradient(cx * .85, cy * .75, 10, cx, cy, w * .55); gr.addColorStop(0, '#efd9a2'); gr.addColorStop(.6, '#cfa95e'); gr.addColorStop(1, '#9c7638'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
        for (let k = 0; k < 260; k++) { const r = R() * w * .5; c.strokeStyle = `rgba(${R() < .5 ? '255,244,214' : '110,80,30'},${.03 + R() * .04})`; c.lineWidth = 1; c.beginPath(); c.arc(cx, cy, r, 0, 6.29); c.stroke(); }
        for (const r of [.44, .2]) { c.strokeStyle = 'rgba(90,62,20,.55)'; c.lineWidth = 3; c.beginPath(); c.arc(cx, cy, w * r, 0, 6.29); c.stroke(); c.strokeStyle = 'rgba(255,244,214,.45)'; c.lineWidth = 1.5; c.beginPath(); c.arc(cx, cy, w * r + 3, 0, 6.29); c.stroke(); }
      }, 1024 * S, 1024 * S);
      const steel = canvasTex((c, w, h) => {   // the inner face (seen now the door stands open): brushed steel, brass locking bars to the bolts, a brass hub
        const cx = w / 2, cy = h / 2, gr = c.createRadialGradient(cx * .8, cy * .7, 10, cx, cy, w * .6); gr.addColorStop(0, '#c9c6bf'); gr.addColorStop(.7, '#8f8b83'); gr.addColorStop(1, '#5f5b54'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
        for (let k = 0; k < 900; k++) { const y = R() * h; c.fillStyle = `rgba(${R() < .5 ? '255,255,255' : '40,38,34'},${.04 + R() * .05})`; c.fillRect(0, y, w, 1); }
        for (const r of [.46, .3]) { c.strokeStyle = 'rgba(40,38,34,.55)'; c.lineWidth = 4; c.beginPath(); c.arc(cx, cy, w * r, 0, 6.29); c.stroke(); }
        for (let i = 0; i < 8; i++) { c.save(); c.translate(cx, cy); c.rotate(i / 8 * 6.283 + Math.PI / 8); const lg = c.createLinearGradient(-w * .02, 0, w * .02, 0); lg.addColorStop(0, '#9c7636'); lg.addColorStop(.5, '#f0d48e'); lg.addColorStop(1, '#9c7636');
          c.fillStyle = lg; c.fillRect(-w * .018, w * .11, w * .036, w * .36); c.fillStyle = '#5a4214'; c.beginPath(); c.arc(0, w * .47, w * .025, 0, 6.29); c.fill(); c.restore(); }
        const hub = c.createRadialGradient(cx - w * .03, cy - w * .03, 4, cx, cy, w * .13); hub.addColorStop(0, '#fbe7b0'); hub.addColorStop(1, '#a37b38'); c.fillStyle = hub; c.beginPath(); c.arc(cx, cy, w * .12, 0, 6.29); c.fill();
      }, 1024 * S, 1024 * S);
      const A0 = .38, A1 = 1.72;   // (2026-12-11, his pick) it rests ajar, a line of warm light round its edge; a click swings it wide
      const pivot = new THREE.Group(); pivot.position.set(-RO, VY, F); pivot.rotation.y = A0; pivot.userData.dynamic = true; g.add(pivot);
      const dg = new THREE.CylinderGeometry(RO - .04, RO - .04, .36, 96); dg.rotateX(Math.PI / 2); dg.translate(RO, 0, .18); lit(dg, '#d8b066', .45);
      const edge = K.M(canvasTex((c, w, h) => { c.fillStyle = '#c9a052'; c.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 3) { c.fillStyle = `rgba(${R() < .5 ? '255,236,190' : '80,55,15'},.12)`; c.fillRect(0, y, w, 1); } }, 512, 64));
      add(dg, [edge, new THREE.MeshBasicMaterial({ map: steel }), new THREE.MeshBasicMaterial({ map: doorFace, color: new THREE.Color(.95, .93, .9) })], 0, 0, 0, pivot);
      const bolt2 = new THREE.CylinderGeometry(.045, .045, .18, 14);
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + Math.PI / 8, o = new THREE.Mesh(bolt2, brass); o.position.set(RO + Math.cos(a) * (RO + .02), Math.sin(a) * (RO + .02), .18); o.rotation.z = a - Math.PI / 2; pivot.add(o); }
      const wheel = new THREE.Group(); wheel.position.set(RO, 0, -.07); pivot.add(wheel); {   // a plain three-arm wheel and a hub
        for (let i = 0; i < 3; i++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, .9, 10), brass); s.rotation.z = i * Math.PI / 3; wheel.add(s); }
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(.1, .11, .08, 28), brass); hub.rotation.x = Math.PI / 2; wheel.add(hub); }
      for (const dy of [-.85, .85]) { const hb = new THREE.Mesh(new THREE.CylinderGeometry(.075, .075, .42, 18), brass); hb.position.set(-RO - .08, VY + dy, F - .05); g.add(hb);
        box(.36, .1, .06, '#d2ab62', brass, .12, dy, -.03, pivot); }
      shade('blob', 3.4, 1.6, .3, .4, F - .6);
      // (2026-12-11, his pick: the vault comes alive) click: the wheel spins, the door swings wide and the strongroom brightens. Click again (or walk away) and it shuts.
      { const hit = new THREE.Mesh(new THREE.CircleGeometry(RO + .3, 32), new THREE.MeshBasicMaterial({ visible: false })); hit.rotation.y = Math.PI; hit.position.set(0, VY, F - .25); g.add(hit);
        hit.userData = { type: 'vault' }; world.interactive.push(hit); (hall.extras ||= []).push(hit);
        const ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2, seg = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
        const END = 2.6, V = world.vault = { t: 0, dir: 0, open: false, toggle() { this.open = !this.open; this.dir = this.open ? 1 : -1.4; } };
        const pose = t => {
          wheel.rotation.z = -ease(seg(t, 0, 1.1)) * Math.PI * 3;
          pivot.rotation.y = A0 + (A1 - A0) * ease(seg(t, .75, 2.6));
          roomU.uGlow.value = .55 + .75 * ease(seg(t, .75, 2.6));
        };
        pose(0);
        const cp = new THREE.Vector3(), vw = new THREE.Vector3(0, VY, VZ);
        (world.tickers ||= []).push((tt, dt) => {
          if (V.open && (world._vaultChk = (world._vaultChk || 0) + 1) % 20 === 0) { g.updateMatrixWorld(); if (world.camera.position.distanceTo(g.localToWorld(cp.copy(vw))) > 9) V.toggle(); }   // walked away: it closes behind you
          if (!V.dir) return; V.t = Math.min(END, Math.max(0, V.t + dt * V.dir)); pose(V.t); if (V.t === 0 || V.t === END) V.dir = 0; });
      }
      // a brass trolley of bundles, on the currency side of the vault
      const tx = TELLER.side * 2.65, tz = z1 - 1.35, tw = .62, tl = .95;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { cyl(.014, .014, .82, brass, tx + sx * tw / 2, .5, tz + sz * tl / 2, 10); cyl(.045, .045, .03, black, tx + sx * tw / 2, .045, tz + sz * tl / 2, 16).rotation.z = Math.PI / 2; }
      for (const y of [.26, .86]) rbox(tw + .06, .03, tl + .06, .01, '#6a442a', K.woodM, tx, y, tz);
      rod(new THREE.Vector3(tx, .91, tz - tl / 2 - .02), new THREE.Vector3(tx, 1.02, tz - tl / 2 - .1), .012);   // the push bar
      rod(new THREE.Vector3(tx - .2, 1.02, tz - tl / 2 - .1), new THREE.Vector3(tx + .2, 1.02, tz - tl / 2 - .1), .014);
      const stack = (y, nx, nz, ny) => { for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) for (let n = 0; n < ny; n++)
        bundle((i + j + n) % 3, tx - (nx - 1) * .055 + i * .11, y + .009 + n * .0165, tz - (nz - 1) * .13 + j * .26, (R() - .5) * .04); };
      stack(.875, 5, 3, low ? 4 : 6); stack(.275, 5, 3, low ? 3 : 4);
      shade('rect', 1.1, 1.4, .3, tx, tz);
    },

    // ---------------------------------------------------------------- 4 · the left wall is all records: past the covers, a listening console where the visitor picks what plays
    () => {
      const sd = PLAYER.side, face = -sd * Math.PI / 2, zc = PLAYER.z, cx = sd * (xw - .56), len = 3.0, H0 = .17, top = .79, CD = .74;   // a deep console, so a big turntable sits on it
      // (2026-11-29, his pick "C") the turntable stands on a block of real verde marble with a brass plinth and a brass lip, like a museum piece
      const PW = .92, PL = 1.08, PH = top;   // plinth footprint (the big display turntable is .71 x .85)
      T.realVerde = T.realVerde || K.M(img('assets/materials/marble_green.jpg'));
      rbox(PW + .06, .07, PL + .06, .01, '#d2ab62', brass, cx, .035, zc);                       // brass foot
      rbox(PW, PH - .1, PL, .012, '#ffffff', T.realVerde, cx, .07 + (PH - .1) / 2, zc);             // marble block
      rbox(PW + .04, .035, PL + .04, .01, '#d2ab62', brass, cx, top + .017 - .03, zc);              // brass lip
      const T0 = top + .005;
      // the turntable: whichever record the visitor picks
      const tt = new THREE.Group(); tt.position.set(cx, T0, zc); tt.scale.setScalar(1.7); g.add(tt);   // a big display turntable: the record reads from the stop
      rbox(.42, .08, .5, .015, '#4a2e1c', K.woodM, 0, .04, 0, tt);
      cyl(.175, .175, .018, black, 0, .089, 0, 48, tt);
      const recG = new THREE.CircleGeometry(.158, 96); recG.rotateX(-Math.PI / 2);
      const picT = Object.fromEntries(RECORDS.map(r => [r.file, img(`assets/wall/albums/pic_${r.file}.jpg`)]));   // (2026-11-29) picture discs: the whole cover on the record's face
      const recM = new THREE.MeshBasicMaterial({ map: picT['01'] });
      const disc = add(recG, recM, 0, .1, 0, tt); spin(disc, -.55, 'y');   // turning slowly enough to read the cover
      // (2026-12-11) the light lying still on the grooves while the record turns under it: two soft streaks, so the turning reads
      { const sh = canvasTex((c, w, h) => { c.translate(w / 2, h / 2); for (const a of [-.5, Math.PI - .5]) { c.save(); c.rotate(a);
          const gr = c.createLinearGradient(-w * .09, 0, w * .09, 0); gr.addColorStop(0, 'rgba(255,240,220,0)'); gr.addColorStop(.5, 'rgba(255,240,220,.85)'); gr.addColorStop(1, 'rgba(255,240,220,0)');
          c.fillStyle = gr; c.beginPath(); c.moveTo(0, 0); c.lineTo(-w * .1, -h * .5); c.lineTo(w * .1, -h * .5); c.closePath(); c.fill(); c.restore(); }
          const rg = c.createRadialGradient(0, 0, w * .08, 0, 0, w * .5); rg.addColorStop(0, 'rgba(0,0,0,1)'); rg.addColorStop(.25, 'rgba(0,0,0,0)'); c.globalCompositeOperation = 'destination-out'; c.fillStyle = rg; c.fillRect(-w / 2, -h / 2, w, h); }, 256, 256);
        const shM = new THREE.MeshBasicMaterial({ map: sh, transparent: true, opacity: .32, blending: THREE.AdditiveBlending, depthWrite: false });
        add(recG, shM, 0, .1015, 0, tt); }
      cyl(.004, .004, .02, brass, 0, .105, 0, 8, tt);
      cyl(.028, .032, .035, brass, sd * .19, .1, .2, 16, tt);
      // (2026-12-11, his ask) the tonearm moves: it lifts off and swings out when the record changes, swings back and drops in the groove, and then the record turns
      const arm = new THREE.Group(); arm.userData.dynamic = true; arm.position.set(sd * .19, .125, .2); tt.add(arm);
      const AD = new THREE.Vector3(sd * -.04, -.01, -.22);
      rod(new THREE.Vector3(), AD, .006, brass, arm);
      rod(AD.clone().multiplyScalar(-.12), AD.clone().multiplyScalar(-.3), .014, K.steelM, arm);   // the counterweight
      box(.03, .012, .05, '#202020', K.steelM, sd * -.042, -.017, -.24, arm);                      // the head, at the outer groove
      rod(new THREE.Vector3(sd * -.03, -.012, -.255), new THREE.Vector3(sd * -.005, -.006, -.262), .0025, brass, arm);   // the finger lift
      { const rest = new THREE.Mesh(lit(new THREE.CylinderGeometry(.006, .006, .03, 8), '#202020'), K.steelM); rest.position.set(sd * .25, .105, -.02); tt.add(rest); }   // the arm rest, off the platter
      shade('rect', 1.5, 1.7, .42, cx - sd * .05, zc);
      // (2026-12-11, his ask) the listening corner a little warm: lamp-light pools on the floor and the wall, nothing lit (a picture of warm light, so no new lights)
      { const glow = T.glow ||= canvasTex((c, w, h) => { const gr = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.45, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); }, 256, 256);
        const pool = (w, h, col, a, x, y, z, ry, rx) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: glow, color: new THREE.Color(col).multiplyScalar(a), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
          m.position.set(x, y, z); m.rotation.set(rx || 0, ry || 0, 0, 'YXZ'); m.raycast = () => {}; g.add(m); return m; };
        pool(4.2, 3.6, '#ff9a4a', .22, sd * 2.9, .02, zc + .4, 0, -Math.PI / 2);          // on the floor round the rug and the console
        pool(3.4, 2.6, '#ffb066', .2, sd * (xw - .015), 1.35, zc + .1, face);             // on the wall behind the turntable
        pool(1.3, 1.3, '#ffc98a', .28, cx, top + .03, zc, 0, -Math.PI / 2);                // on the turntable's marble top
        pool(1.6, 1.6, '#ffcf8a', .35, sd * 3.3, HALL_H - 2.45, zc + .7, face); }        // round the chandelier
      // the four sleeves on a brass ledge above: click one to put it on
      const ledgeY = 1.42, lxw = sd * (xw - .07);
      box(.1, .025, 2.0, '#d2ab62', brass, sd * (xw - .05), ledgeY, zc);
      box(.012, .05, 2.0, '#d2ab62', brass, sd * (xw - .1), ledgeY + .03, zc);
      const sleeves = RECORDS.map((r, k) => {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(.4, .4), new THREE.MeshBasicMaterial({ map: img(`assets/wall/albums/sleeve_${r.file}.jpg`) }));
        const holder = new THREE.Group(); holder.userData.dynamic = true; holder.position.set(lxw, ledgeY + .015, zc + (k - 1.5) * .46); holder.rotation.y = face; g.add(holder);
        m.position.y = .2; m.rotation.x = -.09; holder.add(m);
        m.userData = { type: 'record', k, title: r.title }; world.interactive.push(m); return { holder, m };
      });
      // the sleeves live in a brass-framed glass case on the wall (the glass never takes the click)
      { const cz0 = zc - 1.12, cz1 = zc + 1.12, cy0 = ledgeY - .12, cy1 = ledgeY + .62, fx = sd * (xw - .2);
        for (const y of [cy0, cy1]) box(.05, .03, cz1 - cz0 + .03, '#d2ab62', brass, fx, y, (cz0 + cz1) / 2);
        for (const z of [cz0, cz1]) box(.05, cy1 - cy0, .03, '#d2ab62', brass, fx, (cy0 + cy1) / 2, z);
        for (const z of [cz0, cz1]) box(.2, .025, .025, '#d2ab62', brass, sd * (xw - .1), cy1, z);
        const glass = new THREE.Mesh(new THREE.PlaneGeometry(cz1 - cz0, cy1 - cy0), new THREE.MeshBasicMaterial({ color: '#dfeee8', transparent: true, opacity: .07, depthWrite: false }));
        glass.rotation.y = face; glass.position.set(fx - sd * .01, (cy0 + cy1) / 2, (cz0 + cz1) / 2); glass.raycast = () => {}; g.add(glass);
        const strip = new THREE.Mesh(new THREE.BoxGeometry(.02, .012, cz1 - cz0 - .06), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffe2b0').multiplyScalar(1.6) })); strip.position.set(sd * (xw - .12), cy1 - .03, (cz0 + cz1) / 2); g.add(strip); }
      // the plate above says what is playing
      const plateC = document.createElement('canvas'); plateC.width = 512; plateC.height = 160;
      const plateT = new THREE.CanvasTexture(plateC); plateT.colorSpace = THREE.SRGBColorSpace;
      const drawPlate = title => { const c = plateC.getContext('2d'), w = 512, h = 160; const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#e9cd85'); gr.addColorStop(1, '#b38a3e'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
        c.strokeStyle = 'rgba(80,55,15,.7)'; c.lineWidth = 3; c.strokeRect(8, 8, w - 16, h - 16); c.fillStyle = '#3a2508'; c.textAlign = 'center';
        c.font = `600 ${h * .2}px ${SANS}`; c.fillText('NOW PLAYING', w / 2, h * .38); c.font = `italic 500 ${h * .3}px ${SERIF}`; c.fillText(title, w / 2, h * .76); plateT.needsUpdate = true; };
      drawPlate(RECORDS[0].title);
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(.5, .16), new THREE.MeshBasicMaterial({ map: plateT })); pl.rotation.y = face; pl.position.set(sd * (xw - .03), 1.62, zc - 1.43); g.add(pl);   // (left of the case: clear of its brass frame, which hid its first letters, and of the museum map in the corner)   // beside the ledge, so the stop can look down at the record and still read it
      // a chesterfield in deep green velvet facing the record, a brass chandelier above, a big alocasia by the wall (real models, CC0)
      const kz = PLAYER.crateZ;
      // (2026-11-29, his ask: better seating) two mid-century leather lounge chairs angled at the record, a leather ottoman between them (real models, CC0)
      for (const [dz, turn] of [[-.55, .35], [1.35, -.35]]) world.prop('mid_century_lounge_chair', { env: .9 }).then(o => { if (!o) return;
        const x = sd * 2.35, z = zc + dz; world.placeProp(g, o, x, 0, z, sd * Math.PI / 2 + turn); shade('blob', 1.2, 1.2, .38, x, z); });
      world.prop('Ottoman_01', { env: .9 }).then(o => { if (!o) return; world.placeProp(g, o, sd * 2.95, 0, zc + .4, .2); shade('blob', .9, .9, .32, sd * 2.95, zc + .4); });
      world.prop('Chandelier_02', { env: 1.2, scale: 1.25 }).then(o => { if (!o) return; world.placeProp(g, o, sd * 3.3, HALL_H - 2.75, zc + .7);
        const cord = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, 1.7, 6), brass); cord.position.set(sd * 3.3, HALL_H - .85, zc + .7); g.add(cord); });
      world.prop('potted_plant_02', { env: .8, scale: 1.7 }).then(o => { world.placeProp(g, o, sd * (xw - .55), 0, zc - 2.75, 0); shade('blob', 1.3, 1.3, .4, sd * (xw - .55), zc - 2.75); });
      const rug = canvasTex((c, w, h) => { const r = w / 2; c.translate(r, r);
        for (const [rr, col] of [[1, '#c9a24e'], [.96, '#1d3b2e'], [.8, '#c9a24e'], [.785, '#5a1d28'], [.45, '#c9a24e'], [.435, '#1d3b2e']]) { c.fillStyle = col; c.beginPath(); c.arc(0, 0, r * rr, 0, 6.29); c.fill(); }
        for (let i = 0; i < 64; i++) { c.save(); c.rotate(i / 64 * 6.283); c.fillStyle = 'rgba(201,162,78,.5)'; c.fillRect(-3, -r * .7, 6, r * .12); c.restore(); }
        for (let k = 0; k < 6000; k++) { c.fillStyle = `rgba(0,0,0,${R() * .06})`; c.fillRect((R() - .5) * w, (R() - .5) * h, 2, 2); } }, 1024 * S, 1024 * S);
      const rg = new THREE.Mesh(new THREE.CircleGeometry(1.35, 72), new THREE.MeshBasicMaterial({ map: rug, color: new THREE.Color(.85, .82, .8) })); rg.rotation.x = -Math.PI / 2; rg.position.set(sd * 2.85, .008, zc + .6); g.add(rg);
      // the hall's bench, as a bank would have it: buttoned green leather on a brass frame
      { const bz = .4, bl = 2.0, seat = new RoundedBoxGeometry(.52, .12, bl, 3, .05); lit(seat, '#2c5440', .55); add(seat, K.paperM, 0, .44, bz);
        const tuft = new THREE.SphereGeometry(.012, 8, 6); for (let i = 0; i < 9; i++) for (const dx of [-.12, .12]) add(tuft, black, dx, .5, bz - .8 + i * .2);
        rbox(.5, .03, bl - .04, .01, '#d2ab62', brass, 0, .37, bz);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(.018, .014, .36, brass, sx * .2, .18, bz + sz * (bl / 2 - .1), 10);
        shade('rect', .9, 2.4, .35, 0, bz); }
      // picking a record: the chosen sleeve stands proud, the disc swaps, the plate is rewritten, the page is told (it plays the song once one is added)
      const lift = k => sleeves.forEach((s, i) => { s.holder.position.y = ledgeY + .015 + (i === k ? .05 : 0); s.holder.position.x = lxw - sd * (i === k ? .05 : 0); });
      // (2026-12-11, his pick) a new record slides out of its sleeve and floats down onto the platter, the old one lifts off back toward its own
      const fly = [0, 1].map(() => { const m = new THREE.Mesh(recG, new THREE.MeshBasicMaterial({ map: picT['01'], transparent: true })); m.visible = false; m.raycast = () => {}; tt.add(m); return m; });
      const qFace = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-sd, 0, 0)), Q0 = new THREE.Quaternion(), qS = new THREE.Quaternion(), YA = new THREE.Vector3(0, 1, 0);
      const sleeveAt = k => { sleeves[k].m.updateMatrixWorld(true); const p = sleeves[k].m.getWorldPosition(new THREE.Vector3()); p.x -= sd * .03; tt.updateMatrixWorld(true); return tt.worldToLocal(p); };
      let anim = null; const DOWN = new THREE.Vector3(0, .1, 0);
      (world.tickers ||= []).push((t, dt) => { if (!anim) return;
        const q = Math.min(1, (performance.now() - anim.t0) / anim.ms), e = q < .5 ? 4 * q * q * q : 1 - Math.pow(-2 * q + 2, 3) / 2;
        const a = fly[0]; a.position.copy(anim.from).lerp(DOWN, e); a.position.y += Math.sin(Math.PI * e) * .16 + (1 - e) * .0;
        anim.rot += dt * 5 * Math.sin(Math.PI * e);   // it turns as it comes, and settles still on the platter
        a.quaternion.slerpQuaternions(qFace, Q0, Math.min(1, e * 1.25)).multiply(qS.setFromAxisAngle(YA, anim.rot));
        const q2 = Math.min(1, q * 1.8), e2 = q2 * q2 * (3 - 2 * q2), b = fly[1];   // the old one: up, toward its sleeve, fading
        b.position.copy(DOWN).lerp(anim.back, e2 * .8); b.position.y += Math.sin(Math.PI * Math.min(1, e2 * 1.2)) * .12; b.quaternion.slerpQuaternions(Q0, qFace, e2).multiply(qS.setFromAxisAngle(YA, anim.rot0 - e2 * 1.5)); b.material.opacity = 1 - e2; b.visible = q2 < 1;
        if (q >= 1) { recM.map = anim.map; disc.visible = true; a.visible = b.visible = false; anim = null; }
      });
      const flight = (k, old) => { const nm = picT[RECORDS[k].file] || recM.map;
        fly[1].material.map = recM.map; fly[0].material.map = nm; fly[0].material.opacity = 1;
        anim = { t0: performance.now(), ms: 1500, from: sleeveAt(k), back: sleeveAt(old), map: nm, rot: 0, rot0: disc.rotation.y };
        fly[0].position.copy(anim.from); fly[0].quaternion.copy(qFace); fly[0].visible = true; fly[1].position.copy(DOWN); fly[1].visible = true; disc.visible = false; };
      // the change, in order: arm up (0–.45 s), arm out while the record slows (to 1.2), records swap (1.2–2.7), arm back (2.75–3.35), needle down (to 3.75): the song starts, the record spins up
      const SPIN = -.55, ARM_OUT = -.45 * sd, AY = arm.position.y, ez = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2, sg = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
      let seq = null, pending = null;
      world.tickers.push(() => { if (!seq) return; const T = (performance.now() - seq.t0) / 1000;
        arm.position.y = AY + .028 * ez(sg(T, 0, .45)) * (1 - ez(sg(T, 3.35, 3.75)));
        arm.rotation.y = ARM_OUT * ez(sg(T, .45, 1.15)) * (1 - ez(sg(T, 2.75, 3.35)));
        disc.userData.spin = SPIN * (T < 2 ? 1 - ez(sg(T, .3, 1.2)) : ez(sg(T, 3.75, 4.6)));
        if (T >= 1.2 && !seq.flew) { seq.flew = true; flight(seq.k, seq.old); }
        if (T >= 3.75 && !seq.played) { seq.played = true; world.recordPlayer.playing = seq.k; dispatchEvent(new CustomEvent('navgod-record', { detail: { k: seq.k, ...RECORDS[seq.k] } })); }
        if (T >= 4.6) { disc.userData.spin = SPIN; arm.position.y = AY; arm.rotation.y = 0; seq = null; if (pending != null) { const p = pending; pending = null; world.recordPlayer.play(p); } } });
      world.recordPlayer = { k: 0, playing: 0, next: null, records: RECORDS, play(k) {
        if (seq) { pending = k === seq.k ? null : k; return; }   // (a pick mid-change: taken when this one has dropped)
        if (k === this.k) return; const old = this.k; this.k = k;
        seq = { t0: performance.now(), k, old }; this.next = k; drawPlate(RECORDS[k].title); lift(k);
        setTimeout(() => { if (seq?.k === k && !seq.played) this.playing = -1; }, 300);   // the old song fades as the arm lifts
      } };
      lift(0);
    },

    // ---------------------------------------------------------------- 5 · (2026-12-11, his picks) one bank wall on the right: the notes on the cream marble in brass frames; the ceiling lights warm
    () => {
      const arts = []; g.traverse(o => { if (o.userData.type === 'work' && o.userData.salon && o.userData.frame?.isObject3D && o.isMesh && o.userData.frame !== o) arts.push(o); });
      const notesF = arts.find(a => a.userData.id === 'currency')?.userData.frame;
      if (notesF) { const brassBar = (w, h, x, y) => { const m = new THREE.Mesh(lit(new THREE.BoxGeometry(w, h, .05), '#d2ab62'), brass); m.position.set(x, y, .05); notesF.add(m); };
        for (const b of [...notesF.children]) { const p = b.geometry?.parameters; if (!b.isMesh || b.geometry.type !== 'BoxGeometry' || Math.abs(p.depth - .028) > .001) continue;
          const t = .035, { width: w, height: h } = p, { x, y } = b.position; brassBar(w + 2 * t, t, x, y + h / 2 + t / 2); brassBar(w + 2 * t, t, x, y - h / 2 - t / 2); brassBar(t, h, x - w / 2 - t / 2, y); brassBar(t, h, x + w / 2 + t / 2, y); }
        notesF.traverse(o => { const p = o.geometry?.parameters; if (o.isMesh && o.geometry.type === 'PlaneGeometry' && Math.abs(p.height - .3) < .001 && p.width > 2) o.material.color.set('#6b4b1e'); }); }   // the title: bronze letters on the marble
      // (2026-12-11, his ask) the room's own lights warm and comforting: the ring pendants glow amber and each lays a soft warm pool on the floor (painted light: no new lights)
      const P = world.chandeliers || [], mine = P.filter(c => { for (let o = c; o; o = o.parent) if (o === g) return true; return false; });
      const ringM = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffc583').multiplyScalar(2.0) }), poolM = new THREE.MeshBasicMaterial({ map: world.softTex(), color: new THREE.Color('#ff9f4f').multiplyScalar(.5), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
      g.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(g.matrixWorld).invert();
      for (const c of mine) { c.traverse(o => { const m = o.material; if (!m) return;
          if (m.isMeshBasicMaterial && !m.map && !m.transparent && m.color.r > 1.5) o.material = ringM;                      // the band of light
          else if (m.map && m.transparent && !m.isSpriteMaterial) { o.material = m.clone(); o.material.color.set('#ffd7a3').multiplyScalar(1.45); }   // the frosted diffuser
          else if (m.isSpriteMaterial) { o.material = m.clone(); o.material.color.set('#ffb469'); o.material.opacity = .55; } });   // the glow round it
        const p = c.getWorldPosition(new THREE.Vector3()).applyMatrix4(inv);
        const f = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 6.4), poolM); f.rotation.x = -Math.PI / 2; f.position.set(p.x, .02, p.z); f.raycast = () => {}; g.add(f); }
    },
  ];
}

/* Hall 05's records: the four covers, in wall order. To add a song later: put the file in assets/audio/ and set song: 'assets/audio/<name>.mp3' */
export const RECORDS = [
  { file: '01', title: 'In Rainbows', artist: 'Radiohead', song: 'assets/audio/rec_01.mp3' },
  { file: '03', title: 'Beta', artist: 'Peter Cat Recording Co.', song: 'assets/audio/rec_03.mp3' },
  { file: '04', title: 'Dig Your Own Hole', artist: 'The Chemical Brothers', song: 'assets/audio/rec_04.mp3' },
  { file: '05', title: 'Afternoon Ragas', artist: 'Nikhil Banerjee', song: 'assets/audio/rec_05.mp3' },
];
const TELLER = { side: -1, z: 4.1, len: 4.6 };                 // the right wall (as you walk in), past the notes
const PLAYER = { side: 1, z: -.6, crateZ: 1.55 };              // the left wall, before the covers

/* the walk's two extra stops in Hall 05: after the notes, the bundles up close; after the covers, the turntable.
   (the journey orders a hall's stops by userData.z, so these carry sort keys, not their places) */
export function bankStops(world, hall) {
  const g = hall.group, xw = hall.W / 2, T = TELLER, P = PLAYER;
  const mk = (id, z, pose, zoom, extra = {}) => { const o = new THREE.Object3D(); o.userData = { type: 'work', id, hallId: hall.def.id, frame: o, size: [2, 1], z, pose, zoom, salon: true, ...extra }; g.add(o); hall.exhibits.push(o); return o; };
  mk('currency', 4.0, [T.side * (xw - 1.75), 2.15, T.z + .1, T.side * (xw - .58), 1.08, T.z + .1], 64);   // over the counter, looking down at the ledge
  { const z1 = -hall.L / 2 + 15.9; mk('currency', 4.5, [0, 1.62, z1 - 5.6, 0, 1.68, z1], 50, { vault: true }); }   // (2026-12-11) facing the vault: click it open
  mk('albums', 6.0, [P.side * (xw - 1.55), 1.52, P.z - .7, P.side * (xw - .56), .9, P.z - .02], 40, { player: true });   // (2026-12-11, his ask) seated by the console, close on the turning record (he kept this over the wider view)   // high, looking down onto the spinning record   // higher: looking down onto the spinning record
}

/* each album sleeve on the wall lets its record peek out and turn, slowly, on the open side */
export function sleeveVinyl(world, f, p, file) {
  const s = p.x < 0 ? -1 : 1, r = p.w * .465;
  const holder = new THREE.Group(); holder.userData.dynamic = true; holder.position.set(p.x + s * p.w * .3, p.y, .03); f.add(holder);
  const t = world.loader.load(`assets/wall/albums/rec_${file.slice(0, 2)}.jpg`); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  (world.recTex ||= {})[file.slice(0, 2)] = t;
  const disc = new THREE.Mesh(new THREE.CircleGeometry(r, 72), new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(.95, .95, .95) }));
  holder.add(disc); disc.userData.spin = s * -.55; disc.userData.spinAxis = 'z'; (world.spinners ||= []).push(disc);
}
