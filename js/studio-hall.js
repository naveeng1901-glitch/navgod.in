/* Hall 01, Packaging: "the dieline studio".
   Light plaster walls (tools/pack/hall.py), a framed mockup behind each package, and at the far end the Playable corner, where the real hanger box hangs among tees.
   Unlit materials only (vertex-shaded, like Halls 04 and 05): no lights, no shadows to toggle. studioSteps() returns short startup steps. */
import * as THREE from 'three';
import { WORKS } from './data.js';
import { trueBasic } from './true-colour.js';

let seed = 5;
const R = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
const canvasTex = (draw, w, h, rep) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData.once = true;
  if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
};
const MONO = 'Consolas, "SFMono-Regular", Menlo, monospace';

/* the packages' palettes (from their case studies), for the chip runner */
const CHIPS = [
  ['ALTURA', [['#caf0e2', 'Peak mint'], ['#6a5140', 'Earth brown'], ['#fd955f', 'Nilgiri sunrise'], ['#b3b597', 'Himalayan sage']]],
  ['KAZAAR', [['#060502', 'Monsoon black'], ['#aa8800', 'Botanical gold'], ['#ffcc00', 'Gin yellow'], ['#f9f9f9', 'Rhino white']]],
  ['ELEFTHERIA', [['#fae284', 'Butter yellow'], ['#ccb464', 'Rind gold'], ['#f1ead0', 'Cream'], ['#897535', 'Monogram olive']]],
  ['DONUT PROTOCOL', [['#4a3b00', 'Olive night'], ['#74563c', 'Cocoa'], ['#e7a535', 'Glaze gold'], ['#fda6cd', 'Strawberry pink']]],
  ['MISTY MATCHES', [['#0a0809', 'Night black'], ['#d62860', 'Neon pink'], ['#e22c76', 'Hot pink'], ['#c2c2c2', 'Chrome']]],
  ['PLAYABLE', [['#9c1717', 'Playable red'], ['#f7f0e4', 'Cotton cream'], ['#ab7c5a', 'Kraft'], ['#2f3a2a', 'Olive tee']]],
];
// where each package's wall pieces go (its plinth side / z come from the hall): which dieline hangs above its mockup
const DIE_OVER = { altura: 'altura', cheese: 'cheese', playable: 'playable' };

export function studioSteps(world, hall, HALL_H, PLINTHS) {
  const g = hall.group, L = hall.L, xw = 4.47, z0 = -L / 2, z1 = 13.46;   // the baked walls stand at x ±4.50 and the end wall at z 13.48
  const low = world.gpu.tier === 'low', S = world.isMobile ? .38 : low ? .5 : 1;   // (phones too, 2026-11-29: half-size drawn textures, a quarter of the memory)
  const K = world.benchKit(); world.deskMats(K); const { lit } = K, brass = K.brassM, black = K.blackM;
  const add = (geo, m, x, y, z, parent = g) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); parent.add(o); return o; };
  const box = (w, h, d, col, m, x, y, z, parent) => add(lit(new THREE.BoxGeometry(w, h, d), col), m, x, y, z, parent);
  const cyl = (r0, r1, h, m, x, y, z, seg = 14, parent) => add(new THREE.CylinderGeometry(r0, r1, h, seg), m, x, y, z, parent);
  const img = url => { const t = world.under(world.loader.load(url), url); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const shade = (kind, w, d, a, x, z) => { const s = world.shadowMesh(kind, w, d, a); s.rotation.x = -Math.PI / 2; s.position.set(x, .012, z); g.add(s); };
  const wallPlane = (w, h, mat, side, y, z) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); p.rotation.y = -side * Math.PI / 2; p.position.set(side * xw, y, z); g.add(p); return p; };   // on a long wall, facing the aisle
  const dieMat = name => new THREE.MeshBasicMaterial({ map: img(`assets/hall01/die_${name}.png`), transparent: true, depthWrite: false, color: new THREE.Color(.96, .94, .9) });
  const DIE_ASP = { kazaar: 1299 / 1680, altura: 1680 / 1079, cheese: 1679 / 1316, playable: 1680 / 1122 };

  return [
    // (1 · the kraft fibre over the walls came off, 2026-12-28: he wants them light, smooth and soft; the stands keep their kraft)

    // ---------------------------------------------------------------- 2 · behind each package two big upright frames (2026-12-28, his ask): on the left its measured drawing, inked on the
    //     package's own paper like the castle's (tools/pack/draw_shoot.mjs, ink.py), on the right one photograph of it in its own world
    () => {
      const fw = 2.10, fh = 3.15, M = .12, FT = .045, FD = .07, FW = fw + 2 * M, FH = fh + 2 * M, y = 3.38, half = FW / 2 + FT + .18;
      world._glassT ||= canvasTex((c, w, h) => { const gr = c.createLinearGradient(0, 0, w, h); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.42, 'rgba(255,255,255,0)'); gr.addColorStop(.5, 'rgba(255,255,255,.55)'); gr.addColorStop(.56, 'rgba(255,255,255,0)'); gr.addColorStop(.7, 'rgba(255,255,255,.18)'); gr.addColorStop(.76, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); }, 256, 256);
      world._matT ||= canvasTex((c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(60,44,28,.55)'); gr.addColorStop(1, 'rgba(60,44,28,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); }, 8, 64);
      const matM = new THREE.MeshBasicMaterial({ color: '#f2eee6' }), bevM = new THREE.MeshBasicMaterial({ color: '#d9d2c4' }), glM = new THREE.MeshBasicMaterial({ map: world._glassT, transparent: true, opacity: .035, blending: THREE.AdditiveBlending, depthWrite: false }), edM = new THREE.MeshBasicMaterial({ map: world._matT, transparent: true, depthWrite: false }), slotM = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffe7bd').multiplyScalar(1.5), toneMapped: false });
      for (const { id, side, z: z0_ } of PLINTHS) ['draw', 'wall'].forEach((kind, k) => {
        const z = z0_ + side * (k ? half : -half), wx = side * (xw + .02), ry = -side * Math.PI / 2, at = (o, d, yy, zz) => { o.rotation.y = ry; o.position.set(wx - side * d, yy, zz); g.add(o); return o; };
        for (const [w, h, dy, dz] of [[FT, FH + 2 * FT, 0, -(FW / 2 + FT / 2)], [FT, FH + 2 * FT, 0, FW / 2 + FT / 2], [FW, FT, FH / 2 + FT / 2, 0], [FW, FT, -(FH / 2 + FT / 2), 0]]) box(FD, h, w, '#1c1a18', K.blackM, wx - side * FD / 2, y + dy, z + dz);   // the slim black moulding
        at(new THREE.Mesh(new THREE.PlaneGeometry(FW, FH), matM), .02, y, z); at(new THREE.Mesh(new THREE.PlaneGeometry(fw + .018, fh + .018), bevM), .028, y, z);                 // the mat and its cut bevel
        at(new THREE.Mesh(new THREE.PlaneGeometry(fw, fh), trueBasic(new THREE.MeshBasicMaterial({ map: img(`assets/hall01/${kind}_${id}.jpg`), color: new THREE.Color(.96, .955, .945) }))), .034, y, z);
        at(new THREE.Mesh(new THREE.PlaneGeometry(FW, FH), glM), FD - .005, y, z);                                                                                                   // the glass: barely a glint
        { const sh = world.shadowMesh('rect', FW * 1.30, FH * 1.22, .42); at(sh, .004, y - .06, z); sh.renderOrder = 1; }                                                                // its own soft shadow on the wall
        at(new THREE.Mesh(new THREE.PlaneGeometry(FW, .05), edM), .036, y + FH / 2 - .025, z);                                                                                        // the moulding's shade on the mat
        const ly = y + FH / 2 + FT + .13, lo = .26;                                                                                                                                       // the picture light: two arms, a slim brass hood, a glowing slot
        for (const dz of [-fw * .28, fw * .28]) { const arm = cyl(.007, .007, lo, brass, wx - side * lo / 2, ly, z + dz, 8); arm.rotation.z = Math.PI / 2; }
        const hood = cyl(.026, .026, fw * .74, brass, wx - side * lo, ly, z, 16); hood.rotation.x = Math.PI / 2; const slot = new THREE.Mesh(new THREE.BoxGeometry(.010, .010, fw * .70), slotM); slot.position.set(wx - side * (lo - .01), ly - .025, z); g.add(slot);
      });
    },

    // ---------------------------------------------------------------- 3 · the Kazaar carton over its case, folding open into its net and closing again
    () => {
      return;   // (the floating carton came out, 2026-11-14)
      const kz = PLINTHS.find(p => p.id === 'kazaar'); if (!kz) return;
      const W = .095, H = .31, D = .095, T = .002, SC = 3.2;
      const inside = new THREE.MeshBasicMaterial({ color: '#efe8da' });
      const face = n => new THREE.MeshBasicMaterial({ map: img(`assets/hall01/fold_${n}.jpg`) });
      const panel = (w, h, n, x0, y0) => {   // a board panel with its print outside (+z) and plain board inside
        const geo = new THREE.BoxGeometry(w, h, T); geo.translate(x0 + w / 2, y0 + h / 2, 0);
        return new THREE.Mesh(geo, [inside, inside, inside, inside, face(n), inside]);
      };
      const root = new THREE.Group(); root.userData.dynamic = true; root.scale.setScalar(SC);
      root.position.set(kz.side * 2.4, 3.55, kz.z); root.rotation.y = -kz.side * Math.PI / 2 + kz.side * .35; g.add(root);
      const net = new THREE.Group(); net.position.set(0, -H / 2, 0); root.add(net);
      net.add(panel(W, H, 'front', -W / 2, 0));
      const r1 = new THREE.Group(); r1.position.x = W / 2; net.add(r1); r1.add(panel(D, H, 'right', 0, 0));
      const r2 = new THREE.Group(); r2.position.x = D; r1.add(r2); r2.add(panel(W, H, 'back', 0, 0));
      const l1 = new THREE.Group(); l1.position.x = -W / 2; net.add(l1); l1.add(panel(D, H, 'left', -D, 0));
      const top = new THREE.Group(); top.position.y = H; r2.add(top); top.add(panel(W, D, 'top', 0, 0));
      const bot = new THREE.Group(); net.add(bot); bot.add(panel(W, D, 'bottom', -W / 2, -D));
      // a slow loop: closed, it opens side by side, lies flat facing you, then folds shut again
      const ease = x => x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x), seg = (t, a, b) => ease((t - a) / (b - a));
      (world.tickers ||= []).push(t => {
        if (!g.visible) return;
        const c = t % 14, open = c < 7 ? 0 : 1, u = c < 7 ? c : c - 7;   // 0..7 opening, 7..14 closing
        const k = s => (open ? 1 - s : s);
        const a = h => Math.PI / 2 * (1 - h);                              // h = how flat a hinge is
        const f1 = k(seg(u, 1.0, 2.4)), f2 = k(seg(u, 1.8, 3.2)), f3 = k(seg(u, 2.6, 4.0)), f4 = k(seg(u, 3.2, 4.6)), f5 = k(seg(u, 3.6, 5.0));
        bot.rotation.x = a(f1); top.rotation.x = -a(f2); l1.rotation.y = -a(f3); r1.rotation.y = a(f4); r2.rotation.y = a(f5);
        const flat = (f3 + f4 + f5) / 3; net.position.x = -flat * W / 2; net.position.z = (1 - flat) * D / 2;   // keep the net centred as it opens
        root.position.y = 3.55 + Math.sin(t * .6) * .04;
      });
      const glow = new THREE.Mesh(new THREE.CircleGeometry(.9, 40), new THREE.MeshBasicMaterial({ map: world.softTex(), color: '#ffe6bf', transparent: true, opacity: .22, depthWrite: false, blending: THREE.AdditiveBlending }));
      glow.rotation.y = root.rotation.y; glow.position.set(kz.side * 2.75, 3.55, kz.z); g.add(glow);
    },

    // ---------------------------------------------------------------- 4 · the end wall: the Playable corner (js/clothes-real.js brings it), and the real hanger box on its rail
    () => {
      const grp = new THREE.Group(); grp.position.set(0, 0, 13.48); grp.rotation.y = Math.PI; g.add(grp); world.railSpot = { group: grp, gain: new THREE.Color(1, 1, 1) };
      const RZ = 2.24, SC = 2, hang = new THREE.Group(), holder = new THREE.Group(); hang.position.set(0, RZ + .012, .80); hang.userData.dynamic = true; holder.position.set(0, -.388 * SC + .032 * SC - .012, 0); hang.add(holder); grp.add(hang);   // (the hook sits on the rail)
      // (2026-12-28, his ask) it hangs: a slow sway round its hook that swells and dies down, a little turn, and the red tag swinging after it
      let tag = null; (world.tickers ||= []).push(t => { if (!g.visible) return; const a = .55 + .45 * Math.sin(t * .23), s = Math.sin(t * 1.35);
        hang.rotation.set(Math.sin(t * 1.35 + .7) * .010 * a, Math.sin(t * .47) * .085 + Math.sin(t * .19) * .05, s * .030 * a);
        tag ||= holder.getObjectByName('swing_tag'); if (tag) tag.rotation.set(-.022 - .018 * Math.sin(t * 1.9 - .5) * a, 0, -s * .02 * a + Math.sin(t * 1.35 - 1.1) * .075 * a); });
      (world.caseQueue ||= []).push({ holder, model: 'playable_box', side: 1, fixed: SC, bright: 3.4 });
    },
  ];
}

/* one more stop, after the Playable stand (2026-12-28, his ask): the whole corner, from between the last two stands */
export function studioStops(world, hall) {
  const o = new THREE.Object3D(); o.userData = { type: 'work', id: 'playable', hallId: hall.def.id, frame: o, size: [2, 1], z: 9, pose: [0, 2.05, 6.3, 0, 2.42, 13.3], poseP: [0, 2.05, 3.6, 0, 2.3, 13.3], zoom: 49, salon: true }; hall.group.add(o); hall.exhibits.push(o);
}
