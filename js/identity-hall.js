/* Hall 02, Identity: the Fork Yeah food festival at golden dusk (2026-12-10: Brain 2.0 left the museum, the whole room is Fork Yeah's).
   You walk in under the festival arch past the ticket booth; the parrot stands in the middle on his plinth; the food from the posters
   stands as big glossy sculptures down the right wall under a painted "DIG IN!" sunburst; all nine posters hang on a hoarding on the left;
   the food truck, bigger, parks in the centre of the end wall with the festival map beside it. Violet-to-orange sky overhead.
   Unlit materials only (vertex-shaded or env-lit, like Halls 01, 04, 05): no lights, nothing to toggle. identitySteps() returns short startup steps. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

let seed = 11;
const R = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
const canvasTex = (draw, w, h, rep) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
};
const DISPLAY = '"Bricolage Grotesque", Inter, sans-serif', HAND = '"Instrument Serif", Georgia, serif';
const FY = { teal: '#147d92', orange: '#f07c1f', purple: '#6a2b8f', red: '#dc1e3c', cream: '#fbf5e6' };

// where things stand (hall-local: the door at z −L/2, the end wall at z +L/2; Fork Yeah's wall at x +4.5, the food wall at x −4.5)
export const TRUCK = { x: -.3, z: 6.42, len: 3.4, dep: 1.75, sc: 1.35 };   // centred on the end wall (2026-12-10, his ask: bigger, in front, in the centre): built at 3.4 m, shown 35% larger
const DUSK = { env: new THREE.Color(.27, .2, .14), art: new THREE.Color(.8, .69, .56), shell: new THREE.Color(.24, .18, .12) };   // (linear colour: .27 reads about half as bright on screen)   // (2026-12-10, his ask) a warm night under the festival lights: the room well down, the work only a touch
export const IDENTITY_DUSK = DUSK.shell;

export function identitySteps(world, hall, HALL_H) {
  const g = hall.group, L = hall.L, xw = 4.47;
  const low = world.gpu.tier === 'low', S = world.isMobile ? .38 : low ? .5 : 1;   // (phones too, 2026-11-29: half-size drawn textures, a quarter of the memory)
  const K = world.benchKit(); world.deskMats(K); const { lit } = K, black = K.blackM;
  const add = (geo, m, x, y, z, parent = g) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); parent.add(o); return o; };
  const box = (w, h, d, col, m, x, y, z, parent) => add(lit(new THREE.BoxGeometry(w, h, d), col), m, x, y, z, parent);
  const cyl = (r0, r1, h, col, m, x, y, z, seg = 14, parent) => add(lit(new THREE.CylinderGeometry(r0, r1, h, seg), col), m, x, y, z, parent);
  const img = url => { const t = world.loader.load(url); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const shade = (kind, w, d, a, x, z) => { const s = world.shadowMesh(kind, w, d, a); s.rotation.x = -Math.PI / 2; s.position.set(x, .014, z); g.add(s); };
  const duskIt = o => hall.dusk && o.traverse(c => { if (c.material) c.material = Array.isArray(c.material) ? c.material.map(hall.dusk) : hall.dusk(c.material); });   // props that arrive after the dusk pass
  const regroup = (n0, px, pz) => { const grp = new THREE.Group(); for (const o of g.children.slice(n0)) { o.position.x -= px; o.position.z -= pz; grp.add(o); } grp.position.set(px, 0, pz); g.add(grp); return grp; };
  const gloss = (col, r = .32, e = .62, extra = {}) => { world.makeCaseEnvNow(); return new THREE.MeshStandardMaterial({ color: col, roughness: r, envMap: world.caseEnv, envMapIntensity: e, ...extra }); };   // glossy fibreglass / enamel, lit only by the studio env
  const bulbMat = () => new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffe2a8').multiplyScalar(1.6), toneMapped: false });
  const plinth = (w, h, d, x, z) => { box(w, h, d, '#efe4cc', K.paperM, x, h / 2, z); box(w + .08, .04, d + .08, '#d9cbb0', K.paperM, x, h + .02, z); shade('rect', w + .5, d + .5, .4, x, z); glowPool(2.6, 2.6, '#ffc68a', .12, x, .013, z); };
  // a shop sign on an iron bracket: an arm out from the wall, a brace, two chains, a dark board the piece stands on, a bulb and a wash of light on the plaster
  const sign = (side, z, h, sc, dy = 2.55) => { const wx = side * (xw - .01), out = 1.1, cx = wx - side * out * .6, armY = dy + h * sc + .28, ink = '#161616';
    box(.04, .5, .16, ink, black, wx - side * .02, armY - .12, z);
    box(out, .045, .045, ink, black, wx - side * out / 2, armY, z);
    { const b = box(.035, out * .85, .035, ink, black, wx - side * out * .3, armY - out * .3, z); b.rotation.z = side * .85; }
    { const t = add(new THREE.TorusGeometry(.06, .012, 6, 16), black, wx - side * (out + .02), armY - .05, z); t.material = black; }
    for (const s2 of [-1, 1]) cyl(.007, .007, armY - dy, '#2a2a2a', K.steelM, cx + s2 * .34, (armY + dy) / 2, z, 6);
    cyl(.4, .4, .045, '#3b2a1e', K.woodM, cx, dy - .022, z, 28); cyl(.41, .41, .012, '#b08840', K.steelM, cx, dy, z, 28);
    add(new THREE.SphereGeometry(.04, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd28a').multiplyScalar(1.6), toneMapped: false }), wx - side * .25, armY - .07, z);
    { const w = glowPool(2.6, 3.0, '#ffb062', low ? .2 : .26, wx - side * .012, dy + .7, z); w.rotation.set(0, -side * Math.PI / 2, 0); }
    glowPool(2.2, 2.2, '#ffb062', .1, cx, .012, z);
    const f = new THREE.Group(); f.position.set(cx, dy, z); f.scale.setScalar(sc); g.add(f); return f; };
  const glowPool = (w, d, col, a, x, y, z, rx = -Math.PI / 2) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: world.softTex(), color: col, transparent: true, opacity: a, depthWrite: false, blending: THREE.AdditiveBlending })); p.rotation.x = rx; p.position.set(x, y, z); g.add(p); return p; };

  return [
    // ---------------------------------------------------------------- 1 · the street: calçada portuguesa, white limestone setts with black basalt waves (2026-12-10: the lawn became a Portuguese street)
    () => {
      const cal = canvasTex((c, w, h) => {
        c.fillStyle = '#4a463f'; c.fillRect(0, 0, w, h);   // the joints
        const n = 40, s = w / n;
        for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
          const u = (i + .5) / n, v = (j + .5) / n, wave = (v * 2 + Math.sin(u * Math.PI * 2 * 2) * .22) % 1, dark = wave < .28;   // "mar largo": the sea waves of Lisbon's squares
          const x = i * s + s / 2 + (R() - .5) * s * .14, y = j * s + s / 2 + (R() - .5) * s * .14, r = s * (.4 + R() * .06);
          const tone = dark ? 30 + R() * 22 : 214 + R() * 30; c.fillStyle = dark ? `rgb(${tone},${tone - 2},${tone - 4})` : `rgb(${tone},${tone - 6},${tone - 18})`;
          c.beginPath(); for (let q = 0; q < 6; q++) { const a = q / 6 * 6.283 + R() * .4, rr = r * (.82 + R() * .2); q ? c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) : c.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath(); c.fill();
          c.fillStyle = dark ? 'rgba(255,255,255,.08)' : 'rgba(255,255,255,.25)'; c.beginPath(); c.arc(x - r * .25, y - r * .25, r * .35, 0, 6.29); c.fill();   // a worn, polished top
        }
      }, 1024 * S, 1024 * S, true);
      cal.repeat.set(2 * xw / 2.4, L / 2.4);
      const a = new THREE.Mesh(new THREE.PlaneGeometry(2 * xw, L - .1), new THREE.MeshBasicMaterial({ map: cal })); a.material.userData.dusk = 'env';
      a.rotation.x = -Math.PI / 2; a.position.set(0, .005, 0); g.add(a);
      for (const z of [-5.6, -2.6, .4, 3.2]) for (const x of [-2.2, 2.2]) glowPool(3.8, 3.4, '#ffaa55', .14, x, .011, z);   // warm pools under the string lights
    },

    // ---------------------------------------------------------------- 2 · the Fork Yeah food truck, parked against the end wall on Fork Yeah's side, hatch open toward you
    () => {
      const { x, z, len, dep, sc } = TRUCK, H = 2.2, y0 = .5;
      const truck = new THREE.Group(); truck.position.set(x, 0, z); truck.scale.setScalar(sc); g.add(truck);
      // the serving side: cream body, a teal skirt with the festival's "DIG IN!", an orange pinstripe; the hatch opening shows a warm kitchen inside
      const HU0 = .38, HU1 = .86, HV0 = .14, HV1 = .56;   // the hatch, as fractions of the side (u from the viewer's left, v from the top)
      const side = canvasTex((c, w, h) => {
        c.fillStyle = FY.cream; c.fillRect(0, 0, w, h);
        c.fillStyle = FY.purple; c.fillRect(0, h * .66, w, h * .34);
        c.fillStyle = FY.orange; c.fillRect(0, h * .63, w, h * .03);
        c.fillStyle = FY.teal; c.fillRect(0, 0, w, h * .05);
        // the cab door at the far left with its window
        c.strokeStyle = 'rgba(40,40,40,.55)'; c.lineWidth = 4; c.strokeRect(w * .02, h * .08, w * .15, h * .86);
        c.fillStyle = '#2b3a40'; c.fillRect(w * .035, h * .12, w * .12, h * .3); c.fillStyle = 'rgba(255,255,255,.18)'; c.beginPath(); c.moveTo(w * .04, h * .4); c.lineTo(w * .1, h * .13); c.lineTo(w * .13, h * .13); c.lineTo(w * .07, h * .4); c.fill();
        c.fillStyle = '#333'; c.fillRect(w * .14, h * .5, w * .02, h * .02);
        // the kitchen through the hatch
        const hx = w * HU0, hy = h * HV0, hw = w * (HU1 - HU0), hh = h * (HV1 - HV0);
        let gr = c.createLinearGradient(0, hy, 0, hy + hh); gr.addColorStop(0, '#5a3a22'); gr.addColorStop(1, '#2a1a10'); c.fillStyle = gr; c.fillRect(hx, hy, hw, hh);
        for (let q = 0; q < 16; q++) for (let r = 0; r < 5; r++) { c.fillStyle = (q + r) % 2 ? '#1d6f80' : '#1a6474'; c.fillRect(hx + q * hw / 16 + 1, hy + hh * .2 + r * hh * .09 + 1, hw / 16 - 2, hh * .09 - 2); }   // teal tiles
        c.fillStyle = '#c9c9c4'; c.fillRect(hx, hy + hh * .64, hw, hh * .05);   // steel shelf
        const jar = ['#e9b44c', '#d9472b', '#7aa65a', '#f0e2c0', '#e07a2b'];
        for (let q = 0; q < 12; q++) { c.fillStyle = jar[q % 5]; c.fillRect(hx + hw * (.05 + q * .075), hy + hh * (.5 + (q % 3) * .015), hw * .045, hh * .14 - (q % 3) * hh * .015); }
        for (let q = 0; q < 7; q++) { const bx = hx + hw * (.08 + q * .14), by = hy + hh * .1, rg = c.createRadialGradient(bx, by, 1, bx, by, hh * .2); rg.addColorStop(0, 'rgba(255,220,150,.9)'); rg.addColorStop(1, 'rgba(255,200,120,0)'); c.fillStyle = rg; c.fillRect(bx - hh * .2, by - hh * .2, hh * .4, hh * .4); }   // bulbs inside
        c.fillStyle = '#b7b7b2'; c.fillRect(hx, hy + hh * .8, hw, hh * .2);   // the steel counter top inside
        c.fillStyle = '#e9e7e0'; c.fillRect(hx - 8, hy - 8, hw + 16, 8); c.fillRect(hx - 8, hy, 8, hh); c.fillRect(hx + hw, hy, 8, hh);   // the frame
        // DIG IN! on the skirt, under the hatch
        c.fillStyle = FY.cream; c.font = `800 ${h * .15}px ${DISPLAY}`; c.textAlign = 'center'; c.fillText('DIG IN!', w * .51, h * .88);   // between the wheel arches
        // the wheel arches
        c.fillStyle = '#1b1b1b'; for (const u of [.2, .82]) { c.beginPath(); c.arc(w * u, h, h * .2, Math.PI, 0); c.fill(); }
      }, 2048 * S, 1324 * S);
      const back = canvasTex((c, w, h) => {   // the back doors: two panels, a handle, the teal skirt
        c.fillStyle = FY.cream; c.fillRect(0, 0, w, h); c.fillStyle = FY.purple; c.fillRect(0, h * .66, w, h * .34); c.fillStyle = FY.orange; c.fillRect(0, h * .63, w, h * .03); c.fillStyle = FY.teal; c.fillRect(0, 0, w, h * .05);
        c.strokeStyle = 'rgba(40,40,40,.5)'; c.lineWidth = 4; c.strokeRect(w * .05, h * .08, w * .44, h * .88); c.strokeRect(w * .51, h * .08, w * .44, h * .88);
        c.fillStyle = '#333'; c.fillRect(w * .46, h * .5, w * .025, h * .08); c.fillRect(w * .515, h * .5, w * .025, h * .08);
        c.fillStyle = '#c41d1d'; for (const u of [.1, .86]) c.fillRect(w * u, h * .74, w * .05, h * .06);   // tail lights
      }, 1024 * S, 1024 * S);
      const front = canvasTex((c, w, h) => {   // the cab: a windscreen, headlamps, a chrome grille
        c.fillStyle = FY.cream; c.fillRect(0, 0, w, h); c.fillStyle = FY.purple; c.fillRect(0, h * .66, w, h * .34); c.fillStyle = FY.teal; c.fillRect(0, 0, w, h * .05);
        c.fillStyle = '#2b3a40'; c.fillRect(w * .08, h * .1, w * .84, h * .32);
        c.fillStyle = '#c9c9c4'; for (let q = 0; q < 6; q++) c.fillRect(w * .3, h * (.7 + q * .03), w * .4, h * .012);
        c.fillStyle = '#fff3c8'; for (const u of [.15, .78]) { c.beginPath(); c.arc(w * (u + .035), h * .72, h * .05, 0, 6.29); c.fill(); }
      }, 1024 * S, 1024 * S);
      const plain = canvasTex((c, w, h) => { c.fillStyle = FY.cream; c.fillRect(0, 0, w, h); c.fillStyle = FY.purple; c.fillRect(0, h * .66, w, h * .34); c.fillStyle = FY.teal; c.fillRect(0, 0, w, h * .05); }, 256, 256);
      const roofC = '#e8e2d3', M = t => K.M(t);
      // body (a box with its own face for each side: +x cab, −x back doors, −z serving side)
      const bodyGeo = lit(new RoundedBoxGeometry(len, H, dep, 5, .24), '#ffffff', .72);   // (2026-11-29, his pick "A": a rounded 1950s delivery van, not a box)
      const body = new THREE.Mesh(bodyGeo, [M(front), M(back), K.paperM, K.paperM, M(plain), M(side)]); body.position.set(0, y0 + H / 2, 0); truck.add(body);
      body.userData.multi = true;
      box(len - .1, .1, dep - .1, roofC, K.paperM, 0, y0 + H + .05, 0, truck);           // roof cap
      box(.5, .26, .5, '#d0cabb', K.paperM, -.6, y0 + H + .2, .1, truck);                 // the extractor on the roof
      cyl(.07, .07, .3, '#9a9a96', K.steelM, .5, y0 + H + .25, .3, 10, truck);           // its little chimney
      box(len + .06, .14, dep + .02, '#2a2a2a', K.steelM, 0, y0 - .04, 0, truck);        // chassis
      // chrome, rubber and the van's rounded nose: lit by the studio light the packages use, so the chrome really shines
      world.makeCaseEnvNow(); const env = world.caseEnv;
      const chrome = new THREE.MeshStandardMaterial({ color: '#e8e8e6', metalness: 1, roughness: .16, envMap: env, envMapIntensity: 1.3 });
      const rubber = new THREE.MeshStandardMaterial({ color: '#1c1c1c', roughness: .85, envMap: env, envMapIntensity: .4 });
      const paintC = new THREE.MeshStandardMaterial({ color: FY.cream, roughness: .35, envMap: env, envMapIntensity: .6 });
      const paintP = new THREE.MeshStandardMaterial({ color: FY.purple, roughness: .35, envMap: env, envMapIntensity: .6 });
      const glassL = new THREE.MeshStandardMaterial({ color: '#fff4d2', emissive: '#ffe9b0', emissiveIntensity: .6, roughness: .1, envMap: env });
      const mk = (geo, m, px, py, pz) => { const o = new THREE.Mesh(geo, m); o.position.set(px, py, pz); truck.add(o); return o; };
      // the nose: a rounded bonnet in front of the cab, purple below the cream like the body
      const NL = .55, NH = H * .5; mk(new RoundedBoxGeometry(NL + .3, NH, dep - .08, 5, .2), paintC, len / 2 + NL / 2 - .12, y0 + NH / 2 + .02, 0);
      mk(new RoundedBoxGeometry(NL + .34, NH * .42, dep - .04, 4, .14), paintP, len / 2 + NL / 2 - .1, y0 + NH * .21, 0);
      for (let q = 0; q < 5; q++) mk(new THREE.BoxGeometry(.02, .03, dep * .42), chrome, len / 2 + NL + .04, y0 + NH * (.52 + q * .085), 0);   // the grille
      for (const sz of [-1, 1]) { const rim = mk(new THREE.TorusGeometry(.11, .025, 10, 28), chrome, len / 2 + NL + .02, y0 + NH * .78, sz * (dep / 2 - .28)); rim.rotation.y = Math.PI / 2;
        const lamp = mk(new THREE.CircleGeometry(.105, 28), glassL, len / 2 + NL + .035, y0 + NH * .78, sz * (dep / 2 - .28)); lamp.rotation.y = Math.PI / 2; }
      // curved chrome bumpers at both ends
      for (const [bx, w] of [[len / 2 + NL + .1, dep + .08], [-len / 2 - .08, dep + .04]]) { const bp = mk(new THREE.CapsuleGeometry(.055, w - .11, 6, 14), chrome, bx, y0 + .02, 0); bp.rotation.x = Math.PI / 2; }
      // ribbed (corrugated) panels on the plain side and along the roof, like the classic van
      for (let q = 0; q < 7; q++) { const rib = mk(new THREE.CapsuleGeometry(.022, len * .72, 4, 8), paintC, -len * .06, y0 + H * (.2 + q * .1), dep / 2 + .005); rib.rotation.z = Math.PI / 2; }
      for (let q = 0; q < 4; q++) { const rib = mk(new THREE.CapsuleGeometry(.025, len - .7, 4, 8), paintC, 0, y0 + H + .11, (q - 1.5) * dep * .2); rib.rotation.z = Math.PI / 2; }
      // wheels: tyres, chrome hubcaps, rounded purple arches over them
      for (const wx of [len * (.5 - .2), len * (.5 - .82)]) for (const sz of [-1, 1]) {
        const tz = sz * (dep / 2 - .08);
        const tyre = mk(new THREE.TorusGeometry(.27, .11, 14, 36), rubber, wx, .38, tz); tyre.scale.z = 1.25;
        const cap = mk(new THREE.SphereGeometry(.2, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), chrome, wx, .38, tz + sz * .05); cap.rotation.x = sz * Math.PI / 2; cap.scale.y = .35;
        const arch = mk(new THREE.TorusGeometry(.44, .07, 10, 32, Math.PI), paintP, wx, .38, tz + sz * .07); arch.scale.z = .5;
      }
      shade('rect', (len + .7) * sc, (dep + .7) * sc, .5, x, z);
      // the forkyeah logo on the serving side, between the cab and the hatch
      const logo = new THREE.Mesh(new THREE.PlaneGeometry(.62, .62 / .833), new THREE.MeshBasicMaterial({ map: img('assets/wall/forkyeah/logo.png'), transparent: true, depthWrite: false, color: new THREE.Color(.95, .95, .95) }));
      logo.rotation.y = Math.PI; logo.position.set(len / 2 - .27 * len, y0 + H * .62, -dep / 2 - .004); truck.add(logo);
      // the hatch: an awning flap propped up and out, a counter ledge in front of it, bottles on the ledge
      const hx0 = len / 2 - HU0 * len, hx1 = len / 2 - HU1 * len, hcx = (hx0 + hx1) / 2, hw = hx0 - hx1, htop = y0 + H * (1 - HV0), hbot = y0 + H * (1 - HV1);
      const hinge = new THREE.Group(); hinge.position.set(hcx, htop + .02, -dep / 2); hinge.rotation.x = .42; truck.add(hinge);
      const flapUnder = canvasTex((c, w, h) => { for (let q = 0; q < 12; q++) { c.fillStyle = q % 2 ? FY.orange : FY.cream; c.fillRect(q * w / 12, 0, w / 12, h); } }, 512, 128);
      const flap = new THREE.Mesh(lit(new THREE.BoxGeometry(hw + .14, .035, .82), '#ffffff', .8), [K.paperM, K.paperM, K.paperM, M(flapUnder), K.paperM, K.paperM]); flap.position.set(0, 0, -.41); hinge.add(flap);
      const valance = canvasTex((c, w, h) => { c.fillStyle = FY.teal; c.fillRect(0, 0, w, h * .45); for (let q = 0; q < 14; q++) { c.fillStyle = q % 2 ? FY.orange : FY.purple; c.beginPath(); c.arc((q + .5) * w / 14, h * .45, w / 28, 0, Math.PI); c.fill(); } }, 1024, 160);
      { const v = new THREE.Mesh(new THREE.PlaneGeometry(hw + .14, .2), new THREE.MeshBasicMaterial({ map: valance, transparent: true, alphaTest: .5, side: THREE.DoubleSide })); v.position.set(0, -.1, -.82); v.rotation.x = -.42; hinge.add(v); }   // a scalloped valance hanging off the flap's edge
      for (const sx of [-1, 1]) {   // the two props from the side to the flap
        const a = new THREE.Vector3(hcx + sx * hw / 2, hbot + .35, -dep / 2), b = new THREE.Vector3(hcx + sx * hw / 2, htop + .02 + Math.sin(.42) * .78, -dep / 2 - Math.cos(.42) * .78);
        const d = b.clone().sub(a), rod = new THREE.Mesh(lit(new THREE.CylinderGeometry(.012, .012, d.length(), 8), '#9a9a96'), K.steelM);
        rod.position.copy(a).add(b).multiplyScalar(.5); rod.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); truck.add(rod);
      }
      box(hw + .14, .045, .34, '#c9c9c4', K.steelM, hcx, hbot - .02, -dep / 2 - .17, truck);   // counter ledge
      for (const sx of [-1, 1]) box(.03, .22, .03, '#8a8a86', K.steelM, hcx + sx * (hw / 2 - .05), hbot - .14, -dep / 2 - .1, truck);
      [['#d9301f', -.5], ['#e8b51e', -.42], ['#f6f1e4', .45]].forEach(([col, dx]) => { cyl(.03, .034, .17, col, K.paperM, hcx + dx, hbot + .09, -dep / 2 - .2, 10, truck); cyl(.012, .02, .04, col, K.paperM, hcx + dx, hbot + .195, -dep / 2 - .2, 8, truck); });   // ketchup, mustard, a napkin pot
      box(.24, .12, .14, '#f6f1e4', K.paperM, hcx + .1, hbot + .06, -dep / 2 - .19, truck);   // a paper boat of fries
      cyl(.07, .05, .05, FY.orange, K.paperM, hcx + .1, hbot + .14, -dep / 2 - .19, 12, truck);
      glowPool((hw + .6) * sc, 2.0, '#ffcf8a', .16, x + hcx * sc, .012, z - dep / 2 * sc - .9);    // the hatch spills warm light on the asphalt
      hall.truckHatch = new THREE.Vector3(x + hcx * sc, (htop + hbot) / 2 * sc, z - dep / 2 * sc);

      // the A-frame chalkboard menu on the asphalt
      const menu = canvasTex((c, w, h) => {
        c.fillStyle = '#1e2422'; c.fillRect(0, 0, w, h);
        for (let k = 0; k < 400; k++) { c.fillStyle = `rgba(255,255,255,${R() * .04})`; c.fillRect(R() * w, R() * h, 2 + R() * 30, 1 + R() * 2); }   // chalk dust
        c.textAlign = 'center'; c.fillStyle = FY.orange; c.font = `800 ${h * .1}px ${DISPLAY}`; c.fillText('MENU', w / 2, h * .14);
        c.textAlign = 'left'; c.fillStyle = '#f3efe4'; c.font = `500 ${h * .055}px ${HAND}`;
        [['Prego no pão', '7'], ['Bifana', '6'], ['Piri-piri fries', '4'], ['Burger do Porto', '9'], ['Pastel de nata', '2'], ['Gelado', '3.5']].forEach(([n, p], i) => {
          const yy = h * (.26 + i * .1); c.fillText(n, w * .1, yy); c.textAlign = 'right'; c.fillText('€' + p, w * .9, yy); c.textAlign = 'left';
          c.fillStyle = 'rgba(243,239,228,.25)'; c.fillRect(w * .1, yy + h * .015, w * .8, 2); c.fillStyle = '#f3efe4'; });
        c.textAlign = 'center'; c.fillStyle = '#e8b51e'; c.font = `800 ${h * .075}px ${DISPLAY}`; c.fillText('DIG IN!', w / 2, h * .9);
      }, 512, 768);
      const af = new THREE.Group(); af.position.set(1.3, 0, z - dep / 2 * sc - .75); af.rotation.y = -.35; g.add(af);
      for (const s of [-1, 1]) {
        const leaf = new THREE.Group(); leaf.position.z = s * .15; leaf.rotation.x = -s * .17; af.add(leaf);   // the feet spread, the tops meet
        box(.6, .9, .03, '#a77a4c', K.woodM, 0, .45, s * .015, leaf);
        const face = new THREE.Mesh(new THREE.PlaneGeometry(.5, .76), new THREE.MeshBasicMaterial({ map: menu })); face.position.set(0, .46, s * .032); if (s < 0) face.rotation.y = Math.PI; leaf.add(face);
      }
      af.updateMatrixWorld(true);
      shade('blob', .9, .6, .35, af.position.x, af.position.z);

      // details: the parrot standing on the roof with his fork, a marquee board with bulbs, wing mirrors, a fold-down step, a gas bottle, "order here", steam
      const roofY = y0 + H + .1;
      { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.0 * 401 / 515, 1.0), new THREE.MeshBasicMaterial({ map: img('assets/hall02/mascot.png'), transparent: true, alphaTest: .4, side: THREE.DoubleSide })); m.rotation.y = Math.PI; m.position.set(len / 2 - .55, roofY + .5, -dep / 2 + .35); truck.add(m); }
      const marquee = canvasTex((c, w, h) => { c.fillStyle = FY.teal; c.fillRect(0, 0, w, h); c.fillStyle = FY.cream; c.fillRect(w * .03, h * .14, w * .94, h * .72); c.textAlign = 'center'; c.fillStyle = FY.red; c.font = `800 ${h * .42}px ${DISPLAY}`; c.fillText('FORK YEAH', w * .5, h * .58); c.fillStyle = FY.purple; c.font = `700 ${h * .14}px ${DISPLAY}`; c.fillText('STREET FOOD · DIG IN!', w * .5, h * .79); }, 1024, 256);
      const MW = 1.9, MH = MW / 4, mx = -.35;
      box(MW + .06, MH + .06, .06, '#1a1a1a', black, mx, roofY + MH / 2 + .12, -dep / 2 + .3, truck);
      { const mp = new THREE.Mesh(new THREE.PlaneGeometry(MW, MH), new THREE.MeshBasicMaterial({ map: marquee })); mp.rotation.y = Math.PI; mp.position.set(mx, roofY + MH / 2 + .12, -dep / 2 + .265); truck.add(mp); }
      for (const sx of [-1, 1]) box(.04, .14, .04, '#1a1a1a', black, mx + sx * MW * .4, roofY + .06, -dep / 2 + .3, truck);
      { const bulbs = []; for (let k = 0; k <= 12; k++) { const u = k / 12; bulbs.push([mx - MW / 2 + u * MW, roofY + .12 + MH + .02], [mx - MW / 2 + u * MW, roofY + .1]); } for (let k = 1; k < 3; k++) { const v = k / 3; bulbs.push([mx - MW / 2 - .02, roofY + .12 + v * MH], [mx + MW / 2 + .02, roofY + .12 + v * MH]); }
        const bm = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffe2a8').multiplyScalar(1.6), toneMapped: false }), im = new THREE.InstancedMesh(new THREE.SphereGeometry(.022, 8, 6), bm, bulbs.length), M4 = new THREE.Matrix4();
        bulbs.forEach(([bx, by], i) => im.setMatrixAt(i, M4.makeTranslation(bx, by, -dep / 2 + .25))); truck.add(im); }
      for (const sz of [-1, 1]) { box(.22, .04, .04, '#1a1a1a', black, len / 2 + .1, y0 + H * .72, sz * (dep / 2 + .02), truck); box(.04, .2, .13, '#1a1a1a', black, len / 2 + .2, y0 + H * .72, sz * (dep / 2 + .1), truck); }   // wing mirrors
      box(.6, .03, .26, '#bdbdb8', K.steelM, hcx, .3, -dep / 2 - .13, truck);   // the fold-down step
      for (const sx of [-1, 1]) box(.02, .26, .02, '#8a8a86', K.steelM, hcx + sx * .28, .43, -dep / 2 - .02, truck);
      cyl(.13, .13, .55, '#c4302b', K.paperM, -len / 2 + .25, .3, dep / 2 - .3, 16, truck); cyl(.04, .06, .08, '#9a9a96', K.steelM, -len / 2 + .25, .62, dep / 2 - .3, 10, truck);   // the gas bottle at the back
      const order = canvasTex((c, w, h) => { c.fillStyle = FY.orange; c.fillRect(0, 0, w, h); c.fillStyle = FY.cream; c.textAlign = 'center'; c.font = `800 ${h * .42}px ${DISPLAY}`; c.fillText('ORDER HERE \u2193', w / 2, h * .66); }, 512, 128);
      { const os = new THREE.Mesh(new THREE.PlaneGeometry(.62, .155), new THREE.MeshBasicMaterial({ map: order, side: THREE.DoubleSide })); os.position.set(hcx - hw / 2 + .45, htop - .12, -dep / 2 - .55); os.rotation.y = Math.PI; truck.add(os);
        const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute([hcx - hw / 2 + .2, htop - .045, -dep / 2 - .55, hcx - hw / 2 + .2, htop + .26, -dep / 2 - .55, hcx - hw / 2 + .7, htop - .045, -dep / 2 - .55, hcx - hw / 2 + .7, htop + .26, -dep / 2 - .55], 3)); truck.add(new THREE.LineSegments(tg, new THREE.LineBasicMaterial({ color: '#333' }))); }
      if (!low) {   // a little steam out of the chimney
        const puffs = []; for (let k = 0; k < 4; k++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(.35, .35), new THREE.MeshBasicMaterial({ map: world.softTex(), color: '#ffffff', transparent: true, opacity: 0, depthWrite: false })); p.position.set(.5, y0 + H + .45, .3); truck.add(p); puffs.push(p); }
        (world.tickers ||= []).push(t => { if (!g.visible) return; puffs.forEach((p, k) => { const u = ((t * .25 + k / 4) % 1); p.position.y = y0 + H + .45 + u * 1.1; p.position.x = .5 + Math.sin(u * 3 + k) * .08; p.scale.setScalar(.6 + u * 1.4); p.material.opacity = Math.sin(u * Math.PI) * .22; p.lookAt(p.position.x, p.position.y, p.position.z - 1); }); });
      }
    },

    // ---------------------------------------------------------------- 3 · string lights all over the hall: zig-zagging wall to wall, a run along each wall, one on the truck's roof edge
    () => {
      const T = TRUCK, ty = (.5 + 2.2 + .02) * T.sc, tz = T.z - T.dep / 2 * T.sc - .02, tl = T.len / 2 * T.sc;
      const spans = [], Y = 5.6;
      const zs = []; for (let z = -7.2; z <= 4.0; z += 1.35) zs.push(z);
      zs.forEach((z, i) => { if (i < zs.length - 1) { const s0 = i % 2 ? 1 : -1; spans.push([new THREE.Vector3(s0 * (xw - .03), Y, z), new THREE.Vector3(-s0 * (xw - .03), Y, zs[i + 1]), .6]); } });
      for (const x of [-1.75, 1.75]) for (let z = -7.0; z < 4.9; z += 3.0) spans.push([new THREE.Vector3(x, 4.55, z), new THREE.Vector3(x, 4.55, Math.min(z + 3.0, 5.0)), .38]);   // (2026-12-10, night) a lower festoon down each side of the walk
      for (let z = -5.5; z < 4; z += 3.0) spans.push([new THREE.Vector3(-xw + .05, 4.2, z), new THREE.Vector3(xw - .05, 4.2, z + .4), .55]);   // and low swags across, wall to wall
      for (const sx of [-1]) for (let i = 0; i < zs.length - 1; i += 2) spans.push([new THREE.Vector3(sx * (xw - .03), Y, zs[i]), new THREE.Vector3(sx * (xw - .03), Y, Math.min(zs[i + 2] ?? 7.6, 7.6)), .35]);   // scalloped along each wall
      // (the run down to the truck's roof crossed in front of the posters: gone, 2026-11-29)
      spans.push([new THREE.Vector3(T.x - tl + .05, ty, tz), new THREE.Vector3(T.x + tl - .05, ty, tz), .12]);   // along the truck's roof edge
      const wire = [], bulbs = [];
      for (const [a, b, sag] of spans) {
        const n = 24, len = a.distanceTo(b);
        for (let k = 0; k < n; k++) for (const t of [k / n, (k + 1) / n]) { const p = a.clone().lerp(b, t); p.y -= Math.sin(Math.PI * t) * sag; wire.push(p.x, p.y, p.z); }
        const nb = Math.max(3, Math.round(len / .42));
        for (let k = 1; k < nb; k++) { const t = k / nb, p = a.clone().lerp(b, t); p.y -= Math.sin(Math.PI * t) * sag + .07; bulbs.push(p); }
      }
      const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wire, 3));
      g.add(new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: '#141414' })));
      const bm = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd590').multiplyScalar(1.5), toneMapped: false });
      const bi = new THREE.InstancedMesh(new THREE.SphereGeometry(.04, 10, 8), bm, bulbs.length), M4 = new THREE.Matrix4();
      bulbs.forEach((p, i) => bi.setMatrixAt(i, M4.makeTranslation(p.x, p.y, p.z))); bi.instanceMatrix.needsUpdate = true; g.add(bi);
      if (!low) {   // a soft halo round each bulb
        const pg = new THREE.BufferGeometry(); pg.setFromPoints(bulbs);
        const halo = new THREE.Points(pg, new THREE.PointsMaterial({ map: world.softTex(), color: '#ffb766', size: .42, transparent: true, opacity: .55, depthWrite: false, blending: THREE.AdditiveBlending }));
        g.add(halo);
        (world.tickers ||= []).push(t => { if (!g.visible) return; halo.material.opacity = .5 + Math.sin(t * 1.7) * .03 + Math.sin(t * 5.3) * .015; });   // the faintest festival shimmer
      }
    },

    // (3b · the sticker noticeboard came off 2026-12-10, his call)

    // ---------------------------------------------------------------- 4 · somewhere to eat: long communal tables, and the neon over the truck
    () => {
      // (2026-12-10, his ask: better tables, better placed) two long communal festival tables down the right side under the lights:
      //  oak tops on trestles, benches both sides, a kraft runner, candle jars, baskets of fries, sauces, Fork Yeah coasters
      const TABLES = [[-2.6, -1.35, 3.0], [-2.6, 2.55, 2.6]], co = img('assets/hall02/kit_coaster.jpg'), candles = [];
      const runner = canvasTex((c, w, h) => { c.fillStyle = '#d6bd94'; c.fillRect(0, 0, w, h); c.fillStyle = FY.orange; c.fillRect(0, 0, w * .08, h); c.fillRect(w * .92, 0, w * .08, h); c.save(); c.translate(w / 2, h / 2); c.rotate(-Math.PI / 2); c.fillStyle = 'rgba(106,43,143,.55)'; c.font = `800 ${w * .32}px ${DISPLAY}`; c.textAlign = 'center'; for (let k = -2; k <= 2; k++) c.fillText('FORK YEAH', k * h * .22, w * .11); c.restore(); }, 128, 1024);
      const jarM = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffc46a').multiplyScalar(1.4), toneMapped: false });
      for (const [x, z, len] of TABLES) {
        box(.92, .06, len, '#9c7148', K.woodM, x, .76, z);
        for (const s2 of [-1, 1]) { box(.3, .05, len, '#8a623c', K.woodM, x + s2 * .64, .46, z); for (const e of [-1, 1]) box(.06, .44, .06, '#5a4030', K.woodM, x + s2 * .64, .22, z + e * (len / 2 - .2)); }
        for (const e of [-1, 1]) { box(.08, .72, .08, '#5a4030', K.woodM, x, .38, z + e * (len / 2 - .25)); box(1.5, .06, .08, '#5a4030', K.woodM, x, .1, z + e * (len / 2 - .25)); }
        { const r = new THREE.Mesh(new THREE.PlaneGeometry(.36, len - .1), new THREE.MeshBasicMaterial({ map: runner })); r.rotation.x = -Math.PI / 2; r.position.set(x, .792, z); g.add(r); }
        for (let k = 0, nn = Math.round(len / .75); k < nn; k++) { const zz = z - len / 2 + (k + .5) * len / nn;
          add(new THREE.CylinderGeometry(.04, .04, .1, 12), jarM, x, .84, zz); candles.push(new THREE.Vector3(x, .9, zz));   // a candle jar down the middle
          const sd = k % 2 ? 1 : -1;   // a basket of fries and sauces on one side, a coaster and a glass on the other
          box(.2, .07, .13, FY.red, K.paperM, x + sd * .24, .83, zz + .1); box(.16, .05, .09, '#f2c94c', K.paperM, x + sd * .24, .88, zz + .1);
          cyl(.028, .032, .15, '#d9301f', K.paperM, x - sd * .2, .865, zz - .12, 10);
          { const c = new THREE.Mesh(new THREE.CylinderGeometry(.055, .055, .007, 20), [new THREE.MeshBasicMaterial({ color: '#e9dfca' }), new THREE.MeshBasicMaterial({ map: co }), new THREE.MeshBasicMaterial({ color: '#e9dfca' })]); c.material[1].userData.art = true; c.position.set(x - sd * .26, .794, zz + .14); g.add(c); }
          cyl(.035, .03, .12, '#c9b48a', K.paperM, x - sd * .26, .86, zz + .14, 12); }
        shade('rect', 2.0, len + .5, .38, x, z);
        glowPool(2.2, len + 1, '#ffb45e', .14, x, .012, z);
      }
      { const pg = new THREE.BufferGeometry(); pg.setFromPoints(candles); g.add(new THREE.Points(pg, new THREE.PointsMaterial({ map: world.softTex(), color: '#ffb35a', size: .45, transparent: true, opacity: .7, depthWrite: false, blending: THREE.AdditiveBlending }))); }   // a halo round each flame
      // (the café festoon came out again, 2026-11-29: from the poster stop it always hung across the posters; the hall's own lights are overhead)
      // a neon sign on the end wall over the truck (2026-12-10: redone in the brand: chunky FORK YEAH in red and teal tube, a yellow "!", an orange fork, "dig in!" under it)
      { const neon = (glow) => canvasTex((c, w, h) => { c.clearRect(0, 0, w, h); c.lineJoin = 'round'; c.lineCap = 'round'; c.textAlign = 'left';
            c.font = `800 ${h * .44}px ${DISPLAY}`;
            const words = [['FORK ', '#ff4d6d'], ['YEAH', '#3fe0ee'], ['!', '#ffd84a']], tw = words.reduce((a, [t]) => a + c.measureText(t).width, 0), x0 = w * .55 - tw / 2;
            const tube = (lw, blur, core) => { let x = x0; for (const [t, col] of words) { c.shadowColor = col; c.shadowBlur = blur; c.strokeStyle = core || col; c.lineWidth = lw; c.strokeText(t, x, h * .56); x += c.measureText(t).width; }
              // the fork, upright at the left: a handle and four tines
              c.shadowColor = '#ff9a3c'; c.strokeStyle = core || '#ff9a3c'; c.beginPath(); const fx = x0 - h * .3; c.moveTo(fx, h * .9); c.lineTo(fx, h * .4); c.moveTo(fx - h * .1, h * .4); c.quadraticCurveTo(fx, h * .5, fx + h * .1, h * .4);
              for (const d of [-.1, -.033, .033, .1]) { c.moveTo(fx + h * d, h * .4); c.lineTo(fx + h * d, h * .12); } c.stroke();
              c.save(); c.font = `italic ${h * .2}px ${HAND}`; c.textAlign = 'center'; c.shadowColor = '#ffd84a'; c.strokeStyle = core || '#ffd84a'; c.lineWidth = lw * .7; c.strokeText('dig in!', w * .62, h * .86); c.restore(); };
            if (glow) tube(h * .06, h * .22); else { tube(h * .026, h * .03); tube(h * .009, 0, 'rgba(255,252,245,.95)'); } }, 1024 * S, 384 * S);
        const NW = 4.2, NH = NW * 384 / 1024, nx = 0, ny = 5.6, nz = 7.8;   // (the end wall stands at ~7.86, not L/2)
        const glowP = new THREE.Mesh(new THREE.PlaneGeometry(NW, NH), new THREE.MeshBasicMaterial({ map: neon(true), transparent: true, opacity: .75, blending: THREE.AdditiveBlending, depthWrite: false })); glowP.rotation.y = Math.PI; glowP.position.set(nx, ny, nz + .005); g.add(glowP);
        const tubeP = new THREE.Mesh(new THREE.PlaneGeometry(NW, NH), new THREE.MeshBasicMaterial({ map: neon(false), transparent: true, depthWrite: false, toneMapped: false, color: new THREE.Color(1.6, 1.6, 1.6) })); tubeP.rotation.y = Math.PI; tubeP.position.set(nx, ny, nz - .02); tubeP.renderOrder = 3; g.add(tubeP); }
      // (the second, rupee chalk menu came out 2026-12-10: the truck's own € A-frame stays)
    },

    // ---------------------------------------------------------------- 5 · a Portuguese street on every side (2026-12-10, his pick): limewashed plaster, a blue-and-white azulejo dado,
    //      ochre bands at the top and the corners; on the left the nine posters wheat-pasted straight on the plaster and a green door;
    //      on the right lit windows with green shutters and geraniums; iron lanterns throwing warm light on the walls
    () => {
      const plaster = canvasTex((c, w, h) => {   // old limewash: warm white, mottled, patches and hairline cracks
        c.fillStyle = '#f4e8d2'; c.fillRect(0, 0, w, h);
        for (let k = 0; k < 50; k++) { const x = R() * w, y = R() * h, r = 30 + R() * 150, gr = c.createRadialGradient(x, y, 1, x, y, r); gr.addColorStop(0, `rgba(${R() < .5 ? '200,178,140' : '255,250,236'},${.05 + R() * .08})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(x - r, y - r, r * 2, r * 2); }
        for (let k = 0; k < 6; k++) { c.fillStyle = 'rgba(206,186,150,.18)'; c.beginPath(); c.ellipse(R() * w, R() * h, 20 + R() * 60, 10 + R() * 30, R() * 3, 0, 6.29); c.fill(); }
        c.strokeStyle = 'rgba(120,104,84,.35)'; c.lineWidth = 1.2; for (let k = 0; k < 6; k++) { let x = R() * w, y = R() * h; c.beginPath(); c.moveTo(x, y); for (let q = 0; q < 6; q++) { x += (R() - .5) * 40; y += 8 + R() * 22; c.lineTo(x, y); } c.stroke(); }
        for (let k = 0; k < 6000; k++) { c.fillStyle = `rgba(${R() < .5 ? '0,0,0' : '255,255,255'},${R() * .025})`; c.fillRect(R() * w, R() * h, 2, 2); }
      }, 1024 * S, 1024 * S, true);
      const tiles = canvasTex((c, w, h) => {   // one blue-and-white azulejo, repeated
        c.fillStyle = '#f3efe6'; c.fillRect(0, 0, w, h); c.strokeStyle = '#2c4f9e'; c.fillStyle = '#2c4f9e'; c.lineWidth = w * .03;
        for (const [x, y] of [[0, 0], [w, 0], [0, h], [w, h]]) { c.beginPath(); c.arc(x, y, w * .26, 0, 6.29); c.stroke(); c.beginPath(); c.arc(x, y, w * .1, 0, 6.29); c.fill(); }
        c.beginPath(); c.arc(w / 2, h / 2, w * .08, 0, 6.29); c.fill();
        for (let k = 0; k < 4; k++) { c.save(); c.translate(w / 2, h / 2); c.rotate(k * Math.PI / 2 + Math.PI / 4); c.beginPath(); c.ellipse(0, -w * .2, w * .06, w * .13, 0, 0, 6.29); c.fill(); c.restore(); }
        c.globalAlpha = .5; for (let k = 0; k < 4; k++) { c.save(); c.translate(w / 2, h / 2); c.rotate(k * Math.PI / 2); c.beginPath(); c.ellipse(0, -w * .3, w * .03, w * .07, 0, 0, 6.29); c.fill(); c.restore(); } c.globalAlpha = 1;
        c.strokeStyle = 'rgba(150,140,120,.6)'; c.lineWidth = 2; c.strokeRect(0, 0, w, h);
      }, 128, 128, true);
      const gerLeaf = lit(new THREE.IcosahedronGeometry(.07, 0), '#3f6b33', .7), gerFlower = lit(new THREE.IcosahedronGeometry(.04, 0), '#d9262b', .75), M4 = new THREE.Matrix4();
      const flowers = (x, y, z, spread, ry) => { const n = 14, lv = new THREE.InstancedMesh(gerLeaf, K.paperM, n), fl = new THREE.InstancedMesh(gerFlower, K.paperM, n), c = Math.cos(ry), s = Math.sin(ry);
        for (let k = 0; k < n; k++) { const a = (R() * 2 - 1) * spread, b = (R() - .5) * .14; lv.setMatrixAt(k, M4.makeTranslation(x + a * c + b * s, y + R() * .08, z - a * s + b * c)); const a2 = (R() * 2 - 1) * spread; fl.setMatrixAt(k, M4.makeTranslation(x + a2 * c + b * s, y + .08 + R() * .08, z - a2 * s + b * c)); }
        g.add(lv, fl); };
      const potPlant = (x, z) => { cyl(.17, .13, .32, '#b8603a', K.paperM, x, .16, z, 16); cyl(.185, .185, .04, '#a9542f', K.paperM, x, .31, z, 16); flowers(x, .42, z, .14, 0); flowers(x, .52, z, .1, 1.2); shade('blob', .6, .6, .4, x, z); };
      const ochre = '#d59a3a', uv = (geo, sx, sy) => { const a = geo.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * sx, a.getY(i) * sy); return geo; };
      const plane = (geo, mat, x, y, z, ry) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.y = ry; m.raycast = () => {}; g.add(m); return m; };
      const DH = .95, WH = HALL_H;
      // each wall: its middle, its inward normal, the direction of the plane's own +x along it, its turn
      const WALLS = { left: { o: [xw - .006, 0], n: [-1, 0], u: [0, 1], ry: -Math.PI / 2, len: L - .1 }, right: { o: [-xw + .006, 0], n: [1, 0], u: [0, -1], ry: Math.PI / 2, len: L - .1 }, end: { o: [0, 7.845], n: [0, -1], u: [-1, 0], ry: Math.PI, len: 2 * xw } };
      const at = (W, d, along) => [W.o[0] + W.n[0] * d + W.u[0] * along, W.o[1] + W.n[1] * d + W.u[1] * along];
      for (const W of Object.values(WALLS)) { const len = W.len, ry = W.ry;
        { const [x, z] = at(W, 0, 0); plane(uv(new THREE.PlaneGeometry(len, WH), len / 3.2, WH / 3.2), new THREE.MeshBasicMaterial({ map: plaster }), x, WH / 2, z, ry); }
        { const [x, z] = at(W, .004, 0); plane(uv(new THREE.PlaneGeometry(len, DH), len / .15, DH / .15), new THREE.MeshBasicMaterial({ map: tiles, color: new THREE.Color(.92, .92, .92) }), x, DH / 2, z, ry); }
        { const [x, z] = at(W, .008, 0); plane(new THREE.PlaneGeometry(len, .07), new THREE.MeshBasicMaterial({ color: ochre }), x, DH + .035, z, ry); }      // the ochre trim over the tiles
        { const [x, z] = at(W, .004, 0); plane(new THREE.PlaneGeometry(len, .45), new THREE.MeshBasicMaterial({ color: ochre }), x, WH - .225, z, ry); }       // the band along the top
        for (const e of [-1, 1]) { const [x, z] = at(W, .006, e * (len / 2 - .18)); plane(new THREE.PlaneGeometry(.36, WH - DH), new THREE.MeshBasicMaterial({ color: ochre }), x, DH + (WH - DH) / 2, z, ry); }   // the painted corners
      }
      // ---- warm iron lanterns on the walls, each with a wash of light on the plaster around it
      const lampM = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffc56e').multiplyScalar(1.5), toneMapped: false });
      const lantern = (side, z, y) => { const wx = side * (xw - .01);
        box(.04, .3, .14, '#161616', black, wx - side * .02, y + .15, z); box(.32, .03, .03, '#161616', black, wx - side * .17, y + .3, z);
        add(new THREE.BoxGeometry(.16, .24, .16), lampM, wx - side * .3, y, z);
        { const cap = cyl(.0, .14, .1, '#161616', black, wx - side * .3, y + .17, z, 4); cap.rotation.y = Math.PI / 4; }
        box(.18, .02, .18, '#161616', black, wx - side * .3, y - .13, z);
        const w = glowPool(2.6, 2.6, '#ffb062', low ? .22 : .28, wx - side * .012, y - .1, z); w.rotation.set(0, -side * Math.PI / 2, 0);
        glowPool(2.4, 2.4, '#ffb062', .12, wx - side * 1.0, .012, z); };
      for (const z of [-7.2, .5]) lantern(1, z, 3.3);
      // ---- the nine posters, wheat-pasted straight on the plaster: creased paper, a torn corner here and there
      const PW = .72, fz0 = .9, fz1 = 5.6, fw = fz1 - fz0, fc = (fz0 + fz1) / 2, pitch = (fw - 5 * PW) / 6 + PW, asp = [1.413, 1.413, 1.413, 1.413, 1.325, 1.325, 1.325, 1.325, 1.295];
      for (let i = 0; i < 9; i++) {
        const row = i < 5 ? 0 : 1, col = row ? i - 5 : i, n = row ? 4 : 5, pz = fc + (col - (n - 1) / 2) * pitch, ph = PW * asp[i], top = row ? 2.02 : 3.3;
        const cv = document.createElement('canvas'); cv.width = Math.round(512 * S); cv.height = Math.round(512 * S * asp[i]);
        const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
        const m = new THREE.Mesh(new THREE.PlaneGeometry(PW, ph), new THREE.MeshBasicMaterial({ map: t, alphaTest: .5 })); m.material.userData.art = true;
        m.rotation.set(0, -Math.PI / 2, 0); m.rotateZ((R() - .5) * .03); m.position.set(xw - .014 - i * .0003, top - ph / 2, pz); g.add(m);
        const seed2 = R(), im = new Image(); world.prepAdd?.();
        im.onload = im.onerror = () => { const c = cv.getContext('2d'), w = cv.width, h = cv.height; let r2 = seed2 * 1000; const rr = () => (r2 = (r2 * 9301 + 49297) % 233280) / 233280;
          c.fillStyle = '#efe8da'; c.fillRect(0, 0, w, h); if (im.naturalWidth) c.drawImage(im, 0, 0, w, h);
          for (let k = 0; k < 4; k++) { const vert = rr() < .5, p0 = rr() * (vert ? w : h), gr = vert ? c.createLinearGradient(p0 - 6, 0, p0 + 6, 0) : c.createLinearGradient(0, p0 - 6, 0, p0 + 6);   // paste creases
            gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(.45, 'rgba(0,0,0,.16)'); gr.addColorStop(.55, 'rgba(255,255,255,.22)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; vert ? c.fillRect(p0 - 6, 0, 12, h) : c.fillRect(0, p0 - 6, w, 12); }
          const vg = c.createRadialGradient(w / 2, h / 2, w * .4, w / 2, h / 2, w * .85); vg.addColorStop(0, 'rgba(60,40,20,0)'); vg.addColorStop(1, 'rgba(60,40,20,.22)'); c.fillStyle = vg; c.fillRect(0, 0, w, h);   // paste soaking the edges
          if (rr() < .55) { const cx = rr() < .5 ? 0 : w, cy = rr() < .5 ? 0 : h, s = w * (.08 + rr() * .1); c.save(); c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + (cx ? -s : s), cy); for (let q = 1; q < 6; q++) c.lineTo(cx + (cx ? -s : s) * (1 - q / 6) + (rr() - .5) * 8, cy + (cy ? -s : s) * q / 6); c.closePath(); c.fill(); c.restore(); }   // a torn corner
          t.needsUpdate = true; world.prepTick?.(); };
        (world.firstP || Promise.resolve()).then(() => { im.src = `assets/hall02/poster_${i + 1}.jpg`; });   // (after Hall 01's pictures: a slow line gives the first rooms the bandwidth)
      }
      // ---- the green door at the far end of the left wall, a stone surround, a number tile, pots of geraniums
      { const dz = 6.85, dw = 1.15, dh = 2.45, x = xw - .02;
        const door = canvasTex((c, w, h) => { c.fillStyle = '#2f6150'; c.fillRect(0, 0, w, h);
          c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = w * .02; for (const [u, v, uw, vh] of [[.12, .08, .32, .38], [.56, .08, .32, .38], [.12, .54, .32, .38], [.56, .54, .32, .38]]) c.strokeRect(w * u, h * v, w * uw, h * vh);
          c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = w * .008; c.beginPath(); c.moveTo(w * .5, 0); c.lineTo(w * .5, h); c.stroke();
          c.fillStyle = '#c9a04a'; c.beginPath(); c.arc(w * .44, h * .52, w * .025, 0, 6.29); c.arc(w * .56, h * .52, w * .025, 0, 6.29); c.fill(); }, 256, 512);
        plane(new THREE.PlaneGeometry(dw, dh), new THREE.MeshBasicMaterial({ map: door }), x - .01, dh / 2, dz, -Math.PI / 2);
        for (const s of [-1, 1]) box(.06, dh + .12, .14, '#e4d8c0', K.paperM, x - .02, (dh + .12) / 2, dz + s * (dw / 2 + .07));
        box(.07, .14, dw + .28, '#e4d8c0', K.paperM, x - .02, dh + .07, dz); box(.4, .08, dw + .3, '#cbbfa6', K.paperM, x - .2, .04, dz);
        const num = canvasTex((c, w, h) => { c.fillStyle = '#f3efe6'; c.fillRect(0, 0, w, h); c.strokeStyle = '#2c4f9e'; c.lineWidth = 6; c.strokeRect(6, 6, w - 12, h - 12); c.fillStyle = '#2c4f9e'; c.font = `700 ${h * .6}px Georgia, serif`; c.textAlign = 'center'; c.fillText('12', w / 2, h * .72); }, 128, 96);
        plane(new THREE.PlaneGeometry(.2, .15), new THREE.MeshBasicMaterial({ map: num }), x - .015, 1.85, dz - dw / 2 - .32, -Math.PI / 2);
        for (const pz of [dz - dw / 2 - .4, dz + dw / 2 + .3]) potPlant(x - .32, pz); }
      // ---- the right wall: three lit windows upstairs, green shutters folded open, a box of geraniums under each; two more on the end wall
      const win = canvasTex((c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#ffcf86'); gr.addColorStop(1, '#e08a3c'); c.fillStyle = gr; c.fillRect(0, 0, w, h);   // a warm room behind it
        c.fillStyle = 'rgba(250,236,210,.85)'; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(w * .22, h * .5, w * .1, h); c.lineTo(0, h); c.fill(); c.beginPath(); c.moveTo(w, 0); c.quadraticCurveTo(w * .78, h * .5, w * .9, h); c.lineTo(w, h); c.fill();   // lace curtains drawn back
        c.fillStyle = '#e9e2d2'; c.fillRect(w * .47, 0, w * .06, h); c.fillRect(0, h * .48, w, h * .04); }, 128, 192);
      const winM = new THREE.MeshBasicMaterial({ map: win, toneMapped: false, color: new THREE.Color(1.05, 1.05, 1.05) });
      const shut = canvasTex((c, w, h) => { c.fillStyle = '#2f6150'; c.fillRect(0, 0, w, h); for (let k = 0; k < 18; k++) { c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(w * .1, h * (.05 + k * .05), w * .8, h * .012); } c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 4; c.strokeRect(2, 2, w - 4, h - 4); }, 128, 256);
      const window_ = (W, along, ww = 1.0, wh = 1.5, y0 = 3.5) => { const ry = W.ry;
        { const [x, z] = at(W, .01, along); plane(new THREE.PlaneGeometry(ww, wh), winM, x, y0 + wh / 2, z, ry); }
        for (const s of [-1, 1]) { const [x, z] = at(W, .03, along + s * (ww / 2 + .05)); const fr = new THREE.Mesh(lit(new THREE.BoxGeometry(.1, wh + .2, .05), '#e4d8c0'), K.paperM); fr.position.set(x, y0 + wh / 2, z); fr.rotation.y = ry; g.add(fr);
          const [sx, sz] = at(W, .02, along + s * (ww / 2 + .36)); plane(new THREE.PlaneGeometry(.5, wh), new THREE.MeshBasicMaterial({ map: shut }), sx, y0 + wh / 2, sz, ry); }
        for (const yy of [y0 - .06, y0 + wh + .06]) { const [x, z] = at(W, .03, along); const fr = new THREE.Mesh(lit(new THREE.BoxGeometry(ww + .32, .1, .08), '#e4d8c0'), K.paperM); fr.position.set(x, yy, z); fr.rotation.y = ry; g.add(fr); }
        { const [x, z] = at(W, .14, along); const bx = new THREE.Mesh(lit(new THREE.BoxGeometry(ww + .1, .2, .24), '#b8603a'), K.paperM); bx.position.set(x, y0 - .22, z); bx.rotation.y = ry; g.add(bx); flowers(x, y0 - .1, z, ww * .45, ry); }
        { const [x, z] = at(W, .012, along); const gw = glowPool(2.4, 2.2, '#ffb767', .16, x, y0 + wh / 2, z); gw.rotation.set(0, ry, 0); } };
      for (const z of [-6.3, -2.05, 1.95]) window_(WALLS.right, -z);
      for (const x of [-3.55, 3.55]) window_(WALLS.end, -x, .9, 1.35, 3.4);
    },

    // ---------------------------------------------------------------- 6 · the ticket booth just inside the arch: a striped awning, "TICKETS" in bulbs, the festival kit on the counter
    //      (ticket, wristbands, coasters and the sticker sheet are cut from his own festival-kit board)
    () => {
      const BX = -3.5, BZ = -5.3, bw = 1.8, bd = 1.0, b = new THREE.Group(); b.position.set(BX, 0, BZ); b.rotation.y = 1.95; g.add(b);
      const front = canvasTex((c, w, h) => {
        c.fillStyle = FY.teal; c.fillRect(0, 0, w, h); c.fillStyle = FY.orange; c.fillRect(0, 0, w, h * .1);
        c.textAlign = 'center'; c.fillStyle = FY.cream; c.font = `800 ${h * .3}px ${DISPLAY}`; c.fillText('ENTRY €175', w / 2, h * .5);
        c.fillStyle = '#ECC930'; c.font = `700 ${h * .1}px ${DISPLAY}`; c.fillText('SATURDAY 5TH APRIL  ·  ALCAFOZES', w / 2, h * .7);
        c.fillStyle = FY.red; c.beginPath(); c.roundRect(w * .36, h * .78, w * .28, h * .14, h * .07); c.fill(); c.fillStyle = FY.cream; c.font = `800 ${h * .08}px ${DISPLAY}`; c.fillText('GET FORKED', w / 2, h * .88);
      }, 1024 * S, 600 * S);
      box(bw, 1.05, bd, FY.teal, K.paperM, 0, .525, 0, b);
      { const f = new THREE.Mesh(new THREE.PlaneGeometry(bw - .02, 1.0), new THREE.MeshBasicMaterial({ map: front })); f.position.set(0, .53, bd / 2 + .003); b.add(f); }
      box(bw + .14, .05, .44, '#d9c3a0', K.woodM, 0, 1.075, bd / 2 - .08, b);   // the counter, sticking out over the front
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(.08, 1.22, .08, FY.cream, K.paperM, sx * (bw / 2 - .04), 1.1 + .61, sz * (bd / 2 - .05), b);
      box(bw, 1.22, .04, FY.cream, K.paperM, 0, 1.71, -bd / 2 + .02, b);   // the back panel...
      { const t = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.3 / 2.546), new THREE.MeshBasicMaterial({ map: img('assets/hall02/kit_ticket.jpg') })); t.material.userData.art = true; t.position.set(0, 1.78, -bd / 2 + .043); b.add(t); }   // ...with the ticket, big, as the price board
      box(bw + .3, .06, bd + .3, FY.purple, K.paperM, 0, 2.35, .05, b);   // the roof
      // the striped awning, sloping down over the counter, a scalloped edge
      const stripes = canvasTex((c, w, h) => { for (let q = 0; q < 10; q++) { c.fillStyle = q % 2 ? FY.orange : FY.cream; c.fillRect(q * w / 10, 0, w / 10 + 1, h); } }, 512, 64);
      const hinge = new THREE.Group(); hinge.position.set(0, 2.3, bd / 2 + .15); hinge.rotation.x = .5; b.add(hinge);
      { const a = new THREE.Mesh(lit(new THREE.BoxGeometry(bw + .24, .025, .6), '#ffffff', .82), [K.paperM, K.paperM, K.M(stripes), K.M(stripes), K.paperM, K.paperM]); a.position.z = .3; hinge.add(a);
        const sc = canvasTex((c, w, h) => { c.clearRect(0, 0, w, h); for (let q = 0; q < 10; q++) { c.fillStyle = q % 2 ? FY.orange : FY.cream; c.beginPath(); c.arc((q + .5) * w / 10, 0, w / 20, 0, Math.PI); c.fill(); } }, 512, 64);
        const v = new THREE.Mesh(new THREE.PlaneGeometry(bw + .24, .12), new THREE.MeshBasicMaterial({ map: sc, transparent: true, alphaTest: .5, side: THREE.DoubleSide })); v.position.set(0, -.06, .6); v.rotation.x = -.5; hinge.add(v); }
      // "TICKETS" on the roof, edged with bulbs
      const sign = canvasTex((c, w, h) => { c.fillStyle = FY.cream; c.fillRect(0, 0, w, h); c.textAlign = 'center'; c.fillStyle = FY.red; c.font = `800 ${h * .56}px ${DISPLAY}`; c.fillText('TICKETS', w / 2, h * .62); c.fillStyle = FY.purple; c.font = `700 ${h * .17}px ${DISPLAY}`; c.fillText('BILHETES  ·  WRISTBANDS  ·  DIG IN!', w / 2, h * .88); }, 1024, 280);
      const SW = 1.7, SH = SW * 280 / 1024;
      box(SW + .06, SH + .06, .05, '#1a1a1a', black, 0, 2.38 + SH / 2 + .1, .05, b);
      { const s = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH), new THREE.MeshBasicMaterial({ map: sign })); s.position.set(0, 2.38 + SH / 2 + .1, .079); b.add(s);
        const bl = []; for (let k = 0; k <= 14; k++) { const x = -SW / 2 + k * SW / 14; bl.push([x, SH / 2 + .02], [x, -SH / 2 - .02]); } for (const sx of [-1, 1]) bl.push([sx * (SW / 2 + .02), 0]);
        const im = new THREE.InstancedMesh(new THREE.SphereGeometry(.022, 8, 6), bulbMat(), bl.length), M4 = new THREE.Matrix4();
        bl.forEach(([x, y], i) => im.setMatrixAt(i, M4.makeTranslation(x, 2.38 + SH / 2 + .1 + y, .09))); b.add(im); }
      // the kit on the counter: a fan of tickets, wristbands in loops, two coasters, the sticker sheet
      const cy = 1.1 + .002, cz = bd / 2 + .02, flat = (map, w, h, x, z, rz, y = cy) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map })); m.material.userData.art = true; m.rotation.set(-Math.PI / 2, 0, rz); m.position.set(x, y, z); b.add(m); return m; };
      const tk = img('assets/hall02/kit_ticket.jpg');
      [[-.62, .02, .15], [-.55, .05, -.08], [-.48, .0, .3]].forEach(([x, dz, rz], k) => flat(tk, .36, .36 / 2.546, x, cz + dz, rz, cy + k * .002));
      const band = img('assets/hall02/kit_band.jpg');
      for (const [x, z] of [[-.12, cz + .02], [.02, cz + .07], [-.05, cz - .07]]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, .022, 28, 1, true), new THREE.MeshBasicMaterial({ map: band, side: THREE.DoubleSide })); r.material.userData.art = true; r.position.set(x, cy + .011, z); r.rotation.set((R() - .5) * .2, R() * 3, (R() - .5) * .2); b.add(r); }
      flat(band, .5, .5 / 9.9, .05, cz + .16, -.12);
      const co = img('assets/hall02/kit_coaster.jpg'); for (const [x, z] of [[.33, cz], [.42, cz + .1]]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, .008, 28), [new THREE.MeshBasicMaterial({ color: '#e9dfca' }), new THREE.MeshBasicMaterial({ map: co }), new THREE.MeshBasicMaterial({ color: '#e9dfca' })]); c.material[1].userData.art = true; c.position.set(x, cy + .004 + (x > .4 ? .008 : 0), z); b.add(c); }
      flat(img('assets/hall02/kit_stickers.jpg'), .16, .16 * 1140 / 935, .68, cz + .02, .2);
      b.updateMatrixWorld(true);
      shade('rect', 2.1, 1.5, .42, BX, BZ);
      glowPool(2.6, 2.2, '#ffc070', .13, BX + .95, .012, BZ - .3);
    },

    // ---------------------------------------------------------------- 6b · the parrot, Fork Yeah's mascot, as a glossy fibreglass sculpture (≈2.5 m) on a plinth in the middle of the lot, fork in hand
    () => {
      const PX = .15, PZ = -1.1, p = new THREE.Group(); p.position.set(PX, 0, PZ); p.rotation.y = 2.85; g.add(p);   // facing the door, turned a little toward the walk
      // (2026-12-10, his ask) cast bronze on a dark stone plinth with a brass plaque, like a real town-square statue
      const plH = .62, lab = canvasTex((c, w, h) => { const gr = c.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#c99a52'); gr.addColorStop(.5, '#e9c47a'); gr.addColorStop(1, '#a8783a'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
        c.strokeStyle = '#6e4a1e'; c.lineWidth = h * .03; c.strokeRect(h * .05, h * .05, w - h * .1, h - h * .1);
        c.textAlign = 'center'; c.fillStyle = '#4a2f12'; c.font = `800 ${h * .42}px ${DISPLAY}`; c.fillText('FORK YEAH', w / 2, h * .56);
        c.font = `italic ${h * .17}px ${HAND}`; c.fillText('the parrot, fork in hand  ·  Alcafozes', w / 2, h * .82); }, 1024 * S, 300 * S);
      const stone = canvasTex((c, w, h) => { c.fillStyle = '#3a3733'; c.fillRect(0, 0, w, h); for (let k = 0; k < 900; k++) { c.fillStyle = `rgba(${R() < .5 ? '255,255,255' : '0,0,0'},${R() * .08})`; c.fillRect(R() * w, R() * h, 2, 2); } }, 256, 256);
      { const pm = K.M(stone); box(1.3, plH, 1.05, '#ffffff', pm, 0, plH / 2, 0, p); box(1.42, .06, 1.17, '#d8d2c8', pm, 0, plH + .03, 0, p); box(1.42, .06, 1.17, '#d8d2c8', pm, 0, .03, 0, p); }
      { const f = new THREE.Mesh(new THREE.PlaneGeometry(.9, .9 * 300 / 1024), gloss('#ffffff', .3, 1.0, { map: lab, metalness: .6 })); f.position.set(0, plH * .5, .527); p.add(f); }
      // the parrot himself: his mascot modelled in Blender (tools/make_parrot.py), every part cast in its own bronze: warm body, polished bib, beak and toes, darker wings, near-black eyes with a bright glint
      world.prepAdd?.(); (world.firstP || Promise.resolve()).then(() => new GLTFLoader().load('assets/models/fy_parrot.glb', gl => {
        const o = gl.scene, env = world.caseEnv, Br = (col, r, m = .8, e = 1) => new THREE.MeshStandardMaterial({ color: col, metalness: m, roughness: r, envMap: env, envMapIntensity: e });
        const M = { bronze: Br('#c4834a', .34), polish: Br('#ebbd7c', .18, .85, 1.1), patina: Br('#8a5f36', .46), dark: Br('#22150c', .2, .55, .8), silver: Br('#e6c088', .14, .9, 1.1), glint: new THREE.MeshBasicMaterial({ color: '#fff4dc' }) };
        Object.values(M).forEach(m => m.userData.dusk = 'none');   // (the bronze keeps its own shine: the night is in its reflections)
        o.traverse(c => { if (c.isMesh) c.material = M[c.material.name] || M.bronze; });
        o.scale.setScalar(1.12); o.position.y = plH + .06; p.add(o); duskIt(o); world.compileOnly?.([o]); world.prepTick?.();
      }, undefined, () => world.prepTick?.()));
      shade('blob', 1.9, 1.7, .45, PX, PZ);
      glowPool(3.2, 3.2, '#ffc27a', .14, PX, .013, PZ);
    },

    // ---------------------------------------------------------------- 6c · the food from the posters as big glossy shop signs hanging off iron brackets, like the street's own: ramen, the blue cupcake
    () => {
      { const o = new THREE.Group(); o.rotation.y = 1.85; sign(-1, -4.15, .85, .8).add(o);
        const t = new THREE.Group(); t.rotation.x = .3; o.add(t);   // tipped toward you so the toppings show
        const prof = [[0, 0], [.2, 0], [.21, .05], [.17, .07], [.3, .12], [.44, .24], [.53, .4], [.56, .52], [.53, .53]].map(([a, b]) => new THREE.Vector2(a, b));
        t.add(new THREE.Mesh(new THREE.LatheGeometry(prof, 48), gloss('#4f8fd6', .26, .7, { side: THREE.DoubleSide })));
        const broth = canvasTex((c, w, h) => {
          const gr = c.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2); gr.addColorStop(0, '#d98a3c'); gr.addColorStop(1, '#a95a22'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
          c.lineCap = 'round'; for (let k = 0; k < 46; k++) { c.strokeStyle = k % 3 ? '#f2c94c' : '#e7b53a'; c.lineWidth = w * .016; c.beginPath(); let x = R() * w, y = R() * h; c.moveTo(x, y); for (let q = 0; q < 5; q++) { x += (R() - .5) * w * .3; y += (R() - .5) * h * .3; c.quadraticCurveTo(x + (R() - .5) * 60, y + (R() - .5) * 60, x, y); } c.stroke(); }   // noodles
          for (let k = 0; k < 40; k++) { c.fillStyle = k % 2 ? '#7b3fa0' : '#9a56c0'; c.fillRect(w * (.62 + R() * .2), h * (.3 + R() * .25), w * .04, w * .008); }   // red cabbage
          for (let k = 0; k < 22; k++) { c.strokeStyle = '#5bb04a'; c.lineWidth = w * .008; c.beginPath(); c.arc(w * (.3 + R() * .4), h * (.62 + R() * .2), w * .012, 0, 6.29); c.stroke(); }   // spring onion
        }, 512 * S, 512 * S);
        { const d = new THREE.Mesh(new THREE.CircleGeometry(.53, 48), gloss('#ffffff', .38, .55, { map: broth })); d.rotation.x = -Math.PI / 2; d.position.y = .48; t.add(d); }
        const T = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0, s) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); q.rotation.set(rx, ry, rz); if (s) q.scale.set(...s); t.add(q); return q; };
        T(new THREE.SphereGeometry(.12, 24, 14), gloss('#fbf7ee', .25), -.2, .5, .14, 0, 0, 0, [1, .5, 1]);   // the egg, halved
        T(new THREE.SphereGeometry(.06, 18, 10), gloss('#f39c12', .25), -.2, .545, .14, 0, 0, 0, [1, .45, 1]);
        T(new RoundedBoxGeometry(.34, .06, .19, 3, .02), gloss('#e0782a', .7, .4), .12, .51, .15, 0, .4, .06);   // katsu
        T(new RoundedBoxGeometry(.3, .055, .17, 3, .02), gloss('#e98a35', .7, .4), .16, .53, -.04, 0, .2, -.08);
        T(new THREE.BoxGeometry(.24, .28, .012), gloss('#1b2420', .5, .3), .0, .62, -.3, -.3, .25, .1);   // nori
        for (const dz of [-.03, .03]) T(new THREE.CylinderGeometry(.013, .017, 1.05, 8), gloss('#d8b57a', .6, .4), .2, .74, -.06 + dz, 0, 0, 1.05);   // chopsticks
      }
      { const o = new THREE.Group(); o.scale.setScalar(1.12); sign(-1, -.05, 1.45, .68).add(o);
        const wrapT = canvasTex((c, w, h) => { for (let q = 0; q < 24; q++) { c.fillStyle = q % 2 ? '#f08a24' : '#f8aa4a'; c.fillRect(q * w / 24, 0, w / 24 + 1, h); } }, 256, 32);
        const wr = new THREE.Mesh(new THREE.CylinderGeometry(.42, .31, .52, 48, 1), gloss('#ffffff', .5, .5, { map: wrapT })); wr.position.y = .26; o.add(wr);
        const fro = gloss('#45aee6', .3, .7);
        { const f = new THREE.Mesh(new THREE.SphereGeometry(.4, 32, 16), fro); f.scale.y = .7; f.position.y = .6; o.add(f); }
        for (const [R0, r, y] of [[.4, .15, .62], [.31, .14, .82], [.2, .12, 1.0], [.09, .09, 1.14]]) { const tr = new THREE.Mesh(new THREE.TorusGeometry(R0, r, 18, 48), fro); tr.rotation.x = Math.PI / 2; tr.position.y = y; o.add(tr); }   // the swirl
        { const tip = new THREE.Mesh(new THREE.ConeGeometry(.08, .22, 24), fro); tip.position.set(.02, 1.27, 0); tip.rotation.z = -.35; o.add(tip); }
      }
    },

    // ---------------------------------------------------------------- 6d · ...the pink donut (upright in its cradle) on the right, the burger over the green door on the left
    () => {
      { const o = new THREE.Group(); o.rotation.y = Math.PI / 2; sign(-1, 3.85, 1.85, .58).add(o);
        box(.52, .14, .32, FY.cream, K.paperM, 0, .07, 0, o);   // the cradle
        const d = new THREE.Group(); d.position.y = .74; o.add(d);
        d.add(new THREE.Mesh(new THREE.TorusGeometry(.44, .23, 24, 56), gloss('#e7a660', .6, .4)));
        const pink = gloss('#e2336b', .2, .85);
        { const gl = new THREE.Mesh(new THREE.TorusGeometry(.44, .236, 24, 56), pink); gl.position.z = .035; gl.scale.set(1.01, 1.01, .9); d.add(gl); }
        for (const u of [-2.4, -1.9, -1.35, -.8]) { const dr = new THREE.Mesh(new THREE.CapsuleGeometry(.04, .06 + R() * .1, 4, 10), pink); dr.position.set(Math.cos(u) * .66, Math.sin(u) * .66 - .03, .1); d.add(dr); }   // drips
        const n = low ? 60 : 110, sp = new THREE.InstancedMesh(new THREE.CapsuleGeometry(.012, .05, 2, 6), gloss('#ffffff', .4, .5), n), M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), cols = ['#ECC930', '#ffffff', FY.teal, FY.purple, FY.orange].map(c => new THREE.Color(c));
        for (let k = 0; k < n; k++) { const u = R() * 6.283, v = .35 + R() * 2.4, rr = .44 + .245 * Math.cos(v), pos = new THREE.Vector3(rr * Math.cos(u), rr * Math.sin(u), .245 * Math.sin(v) * .9 + .035);
          e.set(R() * 3, R() * 3, R() * 3); q.setFromEuler(e); sp.setMatrixAt(k, M4.compose(pos, q, new THREE.Vector3(1, 1, 1))); sp.setColorAt(k, cols[k % 5]); }
        d.add(sp);
      }
      { const o = new THREE.Group(); o.scale.setScalar(1.2); o.rotation.y = .5; sign(1, 6.85, 1.15, .62, 2.8).add(o);
        const Ly = (geo, m, y) => { const q = new THREE.Mesh(geo, m); q.position.y = y; o.add(q); return q; };
        const bun = gloss('#eaa43e', .42, .55);
        Ly(new THREE.CylinderGeometry(.44, .4, .14, 40), bun, .07);
        Ly(new THREE.CylinderGeometry(.475, .47, .13, 40), gloss('#5a2f1c', .75, .3), .2);   // the patty
        Ly(new THREE.BoxGeometry(.84, .025, .84), gloss('#f7c21d', .35, .6), .28).rotation.y = .4;   // cheese, corners hanging out
        Ly(new THREE.CylinderGeometry(.43, .43, .05, 32), gloss('#d8322b', .35, .6), .315);   // tomato
        { const lg = new THREE.CylinderGeometry(.5, .5, .035, 18); const pa = lg.attributes.position; for (let i = 0; i < pa.count; i++) { const r = Math.hypot(pa.getX(i), pa.getZ(i)); if (r > .45) pa.setY(i, pa.getY(i) + Math.sin(Math.atan2(pa.getZ(i), pa.getX(i)) * 9) * .03); } lg.computeVertexNormals(); Ly(lg, gloss('#5bb04a', .5, .5), .355); }   // lettuce, frilled
        Ly(new THREE.SphereGeometry(.46, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), bun, .37).scale.y = .75;
        const n = 34, ss = new THREE.InstancedMesh(new THREE.SphereGeometry(.022, 8, 6), gloss('#fbf1d8', .5, .4), n), M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
        for (let k = 0; k < n; k++) { const a = R() * 6.283, b = .15 + R() * 1.1, nrm = new THREE.Vector3(Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)), pos = new THREE.Vector3(nrm.x * .46, .37 + nrm.y * .46 * .75, nrm.z * .46);
          q.setFromUnitVectors(up, nrm); ss.setMatrixAt(k, M4.compose(pos, q, new THREE.Vector3(1.6, .5, 1))); }
        o.add(ss);
      }
    },

    // ---------------------------------------------------------------- 6e · the painted "DIG IN!" sunburst over the food, and the festival map board beside the truck
    () => {
      // (the painted sunburst came off 2026-12-10: the right wall is a street of lit windows now)

      // the festival map: a plan of this very lot in the brand's colours, "you are here" beside the truck
      const MX = -3.7, MZ = 5.55, here = [MX, MZ];
      const mapT = canvasTex((c, w, h) => {
        c.fillStyle = FY.cream; c.fillRect(0, 0, w, h); c.fillStyle = FY.teal; c.fillRect(0, 0, w, h * .14);
        c.textAlign = 'left'; c.fillStyle = FY.cream; c.font = `800 ${h * .085}px ${DISPLAY}`; c.fillText('FESTIVAL MAP', w * .04, h * .1);
        c.textAlign = 'right'; c.fillStyle = '#ECC930'; c.font = `700 ${h * .036}px ${DISPLAY}`; c.fillText('FORK YEAH  ·  SAT 5 APRIL  ·  ALCAFOZES', w * .96, h * .088);
        const LH = h * .74, LW = LH * 8.94 / 15.9, X0 = w * .06, Y0 = h * .2, P = (x, z) => [X0 + (xw - x) / (2 * xw) * LW, Y0 + (7.9 - z) / 15.9 * LH];
        c.fillStyle = '#cfe0b0'; c.beginPath(); c.roundRect(X0, Y0, LW, LH, h * .02); c.fill(); c.strokeStyle = FY.purple; c.lineWidth = h * .006; c.stroke();
        const zone = (x0, z0, x1, z1, col) => { const [a, b] = P(x0, z0), [d, e] = P(x1, z1); c.fillStyle = col; c.beginPath(); c.roundRect(Math.min(a, d), Math.min(b, e), Math.abs(d - a), Math.abs(e - b), h * .008); c.fill(); };
        const pin = (x, z, n, col) => { const [u, v] = P(x, z); c.fillStyle = col; c.beginPath(); c.arc(u, v, h * .028, 0, 6.29); c.fill(); c.fillStyle = FY.cream; c.textAlign = 'center'; c.font = `800 ${h * .032}px ${DISPLAY}`; c.fillText(n, u, v + h * .011); };
        zone(xw - .1, -6.4, xw - .4, .4, FY.teal); zone(xw - .1, 1.05, xw - .4, 5.75, FY.purple); zone(-xw + .1, -2.9, -xw + 1.5, 3.85, '#9cc8e6');
        zone(TRUCK.x + 2.7, TRUCK.z - 1.2, TRUCK.x - 2.4, TRUCK.z + 1.2, FY.orange);
        c.setLineDash([h * .012, h * .012]); c.strokeStyle = FY.red; c.lineWidth = h * .006; c.beginPath(); const [s0, s1] = P(0, -7.8), [e0, e1] = P(0, 4.6); c.moveTo(s0, s1); c.lineTo(e0, e1); c.stroke(); c.setLineDash([]);   // the walk
        { const [a, b] = P(3, -7.25), [d] = P(-3, -7.25); c.fillStyle = FY.purple; c.fillRect(a, b - h * .006, d - a, h * .012); }   // the arch
        pin(-3.5, -5.3, '1', FY.orange); pin(xw - .7, -3, '2', FY.teal); pin(.15, -1.1, '3', FY.red); pin(-2.6, .6, '4', '#3f86c4'); pin(xw - .7, 3.4, '5', FY.purple); pin(TRUCK.x, TRUCK.z, '6', FY.red);
                { const [u, v] = P(...here); c.fillStyle = 'rgba(220,30,60,.25)'; c.beginPath(); c.arc(u, v, h * .04, 0, 6.29); c.fill(); c.fillStyle = FY.red; c.beginPath(); c.arc(u, v, h * .016, 0, 6.29); c.fill(); }
        c.textAlign = 'center'; c.fillStyle = FY.purple; c.font = `700 ${h * .028}px ${DISPLAY}`; { const [u, v] = P(0, -7.25); c.fillText('ENTRANCE', u, v + h * .045); }
        // the key
        const KX = X0 + LW + w * .05; c.textAlign = 'left';
        [['1', 'Tickets & wristbands', FY.orange], ['2', 'The festival wall', FY.teal], ['3', 'Meet the parrot', FY.red], ['4', 'Long tables', '#3f86c4'], ['5', 'All nine posters', FY.purple], ['6', 'The food truck', FY.red]].forEach(([n, t, col], i) => {
          const y = h * (.27 + i * .092); c.fillStyle = col; c.beginPath(); c.arc(KX + h * .028, y - h * .012, h * .028, 0, 6.29); c.fill(); c.fillStyle = FY.cream; c.textAlign = 'center'; c.font = `800 ${h * .032}px ${DISPLAY}`; c.fillText(n, KX + h * .028, y - h * .001);
          c.textAlign = 'left'; c.fillStyle = '#2a1f2e'; c.font = `700 ${h * .042}px ${DISPLAY}`; c.fillText(t, KX + h * .08, y); });
        c.fillStyle = FY.red; c.beginPath(); c.arc(KX + h * .028, h * .84, h * .016, 0, 6.29); c.fill(); c.fillStyle = '#2a1f2e'; c.font = `italic ${h * .05}px ${HAND}`; c.fillText('you are here', KX + h * .08, h * .855);
        c.fillStyle = FY.orange; c.font = `800 ${h * .05}px ${DISPLAY}`; c.fillText('DIG IN!', KX, h * .94);
      }, 1024 * S, 768 * S);
      const mb = new THREE.Group(); mb.position.set(MX, 0, MZ); mb.rotation.y = 2.63; g.add(mb);
      const BW = 1.5, BH = BW * .75;
      box(BW + .1, BH + .1, .06, '#2a2a2a', black, 0, 1.15 + BH / 2, 0, mb);
      { const f = new THREE.Mesh(new THREE.PlaneGeometry(BW, BH), new THREE.MeshBasicMaterial({ map: mapT })); f.position.set(0, 1.15 + BH / 2, .033); mb.add(f); }
      for (const sx of [-1, 1]) { box(.07, 1.2, .07, '#6b4a2c', K.woodM, sx * (BW / 2 - .1), .6, -.02, mb); box(.3, .04, .3, '#2a2a2a', K.steelM, sx * (BW / 2 - .1), .02, -.02, mb); }
      mb.updateMatrixWorld(true);
      shade('blob', 1.9, .9, .35, MX, MZ);
    },

    // ---------------------------------------------------------------- 6f · confetti on the cobbles, and a night sky overhead
    () => {
      const n = world.isMobile ? 260 : low ? 360 : 800, cf = new THREE.InstancedMesh(new THREE.PlaneGeometry(.045, .024), new THREE.MeshBasicMaterial({ color: '#ffffff' }), n), M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
      const cols = [FY.red, FY.orange, FY.teal, FY.purple, '#ECC930', FY.cream].map(c => new THREE.Color(c));
      for (let k = 0; k < n; k++) { e.set(-Math.PI / 2 + (R() - .5) * .3, 0, R() * 6.283); q.setFromEuler(e); cf.setMatrixAt(k, M4.compose(new THREE.Vector3((R() * 2 - 1) * (xw - .2), .012 + R() * .004, -7.8 + R() * 12.6), q, new THREE.Vector3(1, 1, 1))); cf.setColorAt(k, cols[k % 6]); }
      cf.raycast = () => {}; g.add(cf);
      const sky = canvasTex((c, w, h) => {   // (2026-12-10, his ask: night) deep blue, a last warm glow low over the truck end, stars
        const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#3a2a46'); gr.addColorStop(.18, '#1d2148'); gr.addColorStop(.6, '#121735'); gr.addColorStop(1, '#0b0f26'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
        for (let k = 0; k < 8; k++) { const x = R() * w, y = h * (.2 + R() * .7), rx = w * (.3 + R() * .4), gg = c.createRadialGradient(x, y, 1, x, y, rx); gg.addColorStop(0, 'rgba(120,130,200,.08)'); gg.addColorStop(1, 'rgba(120,130,200,0)'); c.fillStyle = gg; c.fillRect(x - rx, y - rx, rx * 2, rx * 2); }
        for (let k = 0; k < 260; k++) { c.fillStyle = `rgba(255,248,230,${.35 + R() * .65})`; const r = R() < .08 ? 2.2 : R() < .3 ? 1.5 : 1; c.beginPath(); c.arc(R() * w, h * (.1 + R() * .9), r, 0, 6.29); c.fill(); }
      }, 256, 1024);
      const s = new THREE.Mesh(new THREE.PlaneGeometry(2 * xw, L - .1), new THREE.MeshBasicMaterial({ map: sky, toneMapped: false })); s.material.userData.dusk = 'none';
      s.rotation.x = Math.PI / 2; s.position.set(0, HALL_H - .06, 0); s.raycast = () => {}; g.add(s);
    },

    // ---------------------------------------------------------------- 7 · the festival up front: an entrance arch you walk under, the parrot greeting you, olive trees,
    //                                                                      the parrot as a giant cut-out greeting you, and bunting criss-crossing overhead
    () => {
      // the arch: two striped plywood pillars and a sign board edged with bulbs
      const AZ = -7.25, AX = 3.0, AH = 3.55, SW = 6.9, SH = 1.05;
      const stripes = canvasTex((c, w, h) => { const cols = [FY.orange, FY.cream, FY.purple, FY.cream]; for (let q = 0; q < 16; q++) { c.fillStyle = cols[q % 4]; c.fillRect(0, q * h / 16, w, h / 16 + 1); } }, 64, 512);
      for (const sx of [-1, 1]) {
        const p = new THREE.Mesh(lit(new THREE.BoxGeometry(.42, AH, .32), '#ffffff', .78), K.M(stripes)); p.position.set(sx * AX, AH / 2, AZ); g.add(p);
        box(.56, .1, .44, '#2a2a2a', K.steelM, sx * AX, .05, AZ);
        shade('rect', .9, .8, .35, sx * AX, AZ);
      }
      const archT = canvasTex((c, w, h) => {
        c.fillStyle = FY.teal; c.fillRect(0, 0, w, h); c.fillStyle = FY.cream; c.fillRect(w * .012, h * .06, w * .976, h * .88);
        c.textAlign = 'center'; const word = (txt, x, col, f) => { c.fillStyle = col; c.font = f; c.fillText(txt, x, h * .64); };
        const f = `800 ${h * .5}px ${DISPLAY}`; c.font = f; const parts = [['FORK', FY.red], [' ', FY.red], ['YEAH', FY.purple]], wsum = parts.reduce((a, [t]) => a + c.measureText(t).width, 0);
        let x = w * .5 - wsum / 2; for (const [t, col] of parts) { const tw = c.measureText(t).width; word(t, x + tw / 2, col, f); x += tw; }
        c.fillStyle = FY.orange; c.font = `700 ${h * .16}px ${DISPLAY}`; c.fillText('FOOD FESTIVAL  ·  DIG IN!  ·  ALCAFOZES', w / 2, h * .86);
      }, 2048, 312);
      const sb = new THREE.Group(); sb.position.set(0, AH + SH / 2 - .05, AZ); g.add(sb);
      box(SW + .1, SH + .1, .1, '#1a1a1a', black, 0, 0, .02, sb);
      for (const sgn of [-1, 1]) { const f = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH), new THREE.MeshBasicMaterial({ map: archT })); f.position.z = sgn * .075; if (sgn < 0) f.rotation.y = Math.PI; sb.add(f); }   // readable from the door and from inside
      { const bl = []; const n = 30; for (let k = 0; k <= n; k++) { const x = -SW / 2 + k * SW / n; bl.push([x, SH / 2 + .02], [x, -SH / 2 - .02]); } for (let k = 1; k < 4; k++) { const y = -SH / 2 + k * SH / 4; bl.push([-SW / 2 - .03, y], [SW / 2 + .03, y]); }
        const im = new THREE.InstancedMesh(new THREE.SphereGeometry(.03, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffe2a8').multiplyScalar(1.6), toneMapped: false }), bl.length * 2), M4 = new THREE.Matrix4();
        let i = 0; for (const [x, y] of bl) for (const z of [-.085, .085]) im.setMatrixAt(i++, M4.makeTranslation(x, y, z)); sb.add(im); }

      // (the plywood parrot cut-out went, 2026-12-10: the parrot sculpture greets you now)

      // trees here and there: young olive trees in oak planters (kept clear of every wall of work and every view)
      // (2026-11-29) a real potted alocasia (Poly Haven, CC0) where the low-poly olive stood
      // (the potted alocasia came out 2026-12-10: the street has geraniums by the door)

      // bunting criss-crossing overhead, between the string lights
      const flagCols = [FY.red, FY.orange, FY.teal, FY.purple, '#e8b51e'].map(c => new THREE.Color(c)), pos = [], cols = [];
      const drape = (a, b, sag, n) => { for (let k = 0; k < n; k++) { const t0 = (k + .1) / n, t1 = (k + .9) / n, tm = (t0 + t1) / 2, P = t => { const p = a.clone().lerp(b, t); p.y -= Math.sin(Math.PI * t) * sag; return p; }; const p0 = P(t0), p1 = P(t1), pm = P(tm); pm.y -= .26; const c = flagCols[k % 5]; pos.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z, pm.x, pm.y, pm.z); for (let q = 0; q < 3; q++) cols.push(c.r, c.g, c.b); } };
      const BY = 5.7;
      for (let z = -6.4; z < 3; z += 2.7) {   // (stops short of the truck now, so the neon over it shows)
        drape(new THREE.Vector3(-xw + .05, BY, z), new THREE.Vector3(xw - .05, BY, z + 1.35), .8, 17); drape(new THREE.Vector3(xw - .05, BY, z), new THREE.Vector3(-xw + .05, BY, z + 1.35), .8, 17); }
      const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); bg.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
      g.add(new THREE.Mesh(bg, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, color: new THREE.Color(.9, .88, .86) })));
    },

    // ---------------------------------------------------------------- 8 · golden dusk over everything in the room: a third dimmer and warmer; artwork only a touch, so it still reads true.
    //      Shared kit materials are copied first (same shaders, nothing new to compile), so the other halls keep their own light.
    () => {
      const done = new Map(), ok = m => m.isMeshBasicMaterial || m.isMeshStandardMaterial || m.isLineBasicMaterial || m.isPointsMaterial;
      const tint = m => { if (!m || !ok(m) || m.blending === THREE.AdditiveBlending || m.toneMapped === false || m.userData.dusk === 'none') return m;
        if (done.has(m)) return done.get(m);
        const art = m.userData.dusk !== 'env' && (m.userData.art || (m.isMeshBasicMaterial && m.map && !m.map.isCanvasTexture && !m.vertexColors));
        const c = m.clone(); c.color?.multiply(art ? DUSK.art : DUSK.env); if (c.isMeshStandardMaterial) c.envMapIntensity *= .8; c.userData.dusk = 'none';
        done.set(m, c); return c; };
      g.traverse(o => { if (o.material) o.material = Array.isArray(o.material) ? o.material.map(tint) : tint(o.material); });
      hall.dusk = tint;
    },
  ];
}

/* more stops on Hall 02's walk (Fork Yeah's teal wall comes from data.js): the ticket booth, the parrot and the food, the poster hoarding, the queue at the hatch */
export function identityStops(world, hall) {
  const g = hall.group, xw = 4.47;
  const mk = (id, z, pose, zoom) => { const o = new THREE.Object3D(); o.userData = { type: 'work', id, hallId: hall.def.id, frame: o, size: [2, 1], z, pose, zoom, salon: true }; g.add(o); hall.exhibits.push(o); return o; };
  const T = TRUCK, hx = T.x + (T.len / 2 - (.38 + .86) / 2 * T.len) * T.sc, fz = T.z - T.dep / 2 * T.sc;
  mk('forkyeah', -5.3, [.9, 2.0, -6.9, -3.3, 1.45, -5.0], 55);              // just inside the arch: the ticket booth and its kit
  mk('forkyeah', -1.0, [2.5, 2.3, -5.3, -2.3, 1.35, -.2], 55);              // the parrot, the food sculptures and the sunburst behind them
  mk('forkyeah', 3.4, [.25, 2.2, 3.4, xw, 2.1, 3.4], 60);                   // all nine posters on the hoarding
  mk('forkyeah', 5.0, [hx - .1, 2.45, fz - 6.3, hx + .1, 2.25, fz], 55);          // in the queue at the hatch, the map on your right
}
