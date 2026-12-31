/* =========================================================
   NAVGOD: the museum, as a line drawing seen from above
   Shared by the loading screen (where it is drawn in ink) and the O of the logo (where it lives).
   Units: the round room has radius 100; the halls run outward from its arches.
   ========================================================= */
import { HALLS, BACKROOM } from './data.js';

export const RC = 100, HL = 200, HW = 92, GAP = 14;
const dir = a => [Math.cos(a), Math.sin(a)];
function circle([cx, cy], rr, n = 26) { return Array.from({ length: n + 1 }, (_, i) => [cx + Math.cos(i / n * 6.283) * rr, cy + Math.sin(i / n * 6.283) * rr]); }
function ellipse([cx, cy], a, b, rot, n = 34) { const c = Math.cos(rot), s = Math.sin(rot); return Array.from({ length: n + 1 }, (_, i) => { const t = i / n * 6.283, u = Math.cos(t) * a, v = Math.sin(t) * b; return [cx + u * c - v * s, cy + u * s + v * c]; }); }
function leaf([cx, cy], i) { const s = 9, a = i * 1.3; return [[cx - Math.cos(a) * s, cy - Math.sin(a) * s], [cx + Math.sin(a) * s * .5, cy - Math.cos(a) * s * .5], [cx + Math.cos(a) * s, cy + Math.sin(a) * s], [cx - Math.sin(a) * s * .5, cy + Math.cos(a) * s * .5], [cx - Math.cos(a) * s, cy - Math.sin(a) * s]]; }

export function heartPath(scale = 1) {   // the CenterPiece, as a single line
  const hs = 30 * scale, hp = [];
  for (let i = 0; i <= 60; i++) { const t = i / 60 * 6.283, hx = 16 * Math.sin(t) ** 3, hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)); hp.push([hx * hs / 17, hy * hs / 17 + 2]); }
  return hp;
}

export function buildPlan() {
  const rooms = [...HALLS].sort((a, b) => a.k - b.k).map(h => ({ id: h.id, num: h.num, title: h.title, k: h.k }))
    .concat([{ id: 'backroom', num: '06', title: BACKROOM.title, k: 0 }]);
  rooms.forEach(r => { r.a = Math.PI / 2 - r.k / 6 * Math.PI * 2; });   // as the museum looks from above when you fall in: 06 at the bottom, 03 at the top
  const plan = rooms.map(r => {
    const [dx, dy] = dir(r.a), nx = -dy, ny = dx, P = (u, v) => [(RC + GAP + u) * dx + v * nx, (RC + GAP + u) * dy + v * ny];
    const walls = [[P(-GAP, -18), P(0, -18), P(0, -HW / 2), P(HL, -HW / 2), P(HL, HW / 2), P(0, HW / 2), P(0, 18), P(-GAP, 18)]];
    const inside = [], box = (u, v, w, h) => [P(u, v), P(u + w, v), P(u + w, v + h), P(u, v + h), P(u, v)];
    switch (r.id) {
      case 'packaging': for (let i = 0; i < 3; i++) for (const s of [-1, 1]) inside.push(box(36 + i * 54, s * 24 - 9, 18, 18)); break;   // the vitrines
      case 'identity': inside.push(box(55, -HW / 2 + 5, 75, 6), box(55, HW / 2 - 11, 75, 6)); for (let i = 0; i < 5; i++) inside.push(circle(P(38 + i * 33, i % 2 ? 12 : -12), 7)); break;   // walls of prints, paper lanterns
      case 'campaigns': inside.push([P(16, -9), P(HL - 14, -9)], [P(16, 9), P(HL - 14, 9)]); for (let i = 0; i < 8; i++) inside.push(leaf(P(26 + i * 21, (i % 2 ? 1 : -1) * 30), i)); break;   // the runway through greenery
      case 'editorial': for (const u of [45, 132]) for (const s of [-1, 1]) inside.push(box(u, s * (HW / 2 - 16) - 8, 26, 16)); inside.push(ellipse(P(100, 0), 38, 20, r.a)); break;   // desks and the carpet
      case 'redesign': inside.push(box(55, -HW / 2 + 5, 60, 30), box(125, HW / 2 - 35, 60, 30), box(61, -HW / 2 + 9, 48, 22), box(131, HW / 2 - 31, 48, 22)); break;   // screens
      case 'backroom': {   // the castle (keep and four towers) and the desk
        const c = P(140, 0), Q = (u, v) => [c[0] + u * dx + v * nx, c[1] + u * dy + v * ny];
        inside.push([Q(-24, -28), Q(24, -28), Q(24, 28), Q(-24, 28), Q(-24, -28), Q(-10, -14), Q(10, -14), Q(10, 14), Q(-10, 14), Q(-10, -14)], box(55, -24, 26, 48));
        for (const [u, v] of [[-24, -28], [24, -28], [24, 28], [-24, 28]]) inside.push(circle(Q(u, v), 7, 18));
        break;
      }
    }
    return { r, walls, inside };
  });
  return { rooms, plan, ring: circle([0, 0], RC, 120), ring2: circle([0, 0], RC - 8, 120), extent: RC + GAP + HL };
}

/* the whole plan, finished, painted into a canvas (for the O of the logo) */
export function paintPlan(ctx, size, { color = '#c8261b', line = 2, inner = .8 } = {}) {
  const { plan, ring, ring2, extent } = buildPlan(), s = size / 2 / (extent + 6), c = size / 2;
  ctx.save(); ctx.translate(c, c); ctx.scale(s, s);
  ctx.strokeStyle = color; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const poly = pts => { ctx.beginPath(); pts.forEach(([u, v], i) => (i ? ctx.lineTo(u, v) : ctx.moveTo(u, v))); ctx.stroke(); };
  ctx.lineWidth = line / s; poly(ring); ctx.globalAlpha = .45; poly(ring2); ctx.globalAlpha = 1;
  for (const h of plan) { ctx.lineWidth = line / s; h.walls.forEach(poly); ctx.lineWidth = line * inner / s; ctx.globalAlpha = .85; h.inside.forEach(poly); ctx.globalAlpha = 1; }
  ctx.lineWidth = line * 1.15 / s; poly(heartPath());
  ctx.restore();
}

/* (2026-12-09, his call) THE EXACT PLAN: the museum as it is really built (world.js), walls and doorways only.
   Same units as above (the Rotunda's radius = 100), screen axes = the museum seen from straight above when you fall in
   (u = world x, v = world z): so it lies exactly on the 3D view in the closing credits.
   rooms: in walking order (halls 01-05, After Hours), then the Rotunda; each { id, walls: [polylines], fill: polygon, c: centre, rad } */
const M_R = 15, M_R0 = M_R - .3, M_HALL_W = 9, M_ARCH_W = 5, M_BR = 16, M_S = RC / M_R;
const hallLenM = n => Math.max(16, 8 + n * 3.2);
const ENDS = { editorial: 15.95 };   // (2026-12-29, his call) Hall 04 ends at the wall behind Down to Earth: the night sky stands there (world.js pressRoom), nothing of the old hall's length behind it is part of the plan
// each work's spot [room, u, v, plinth?] (from the live museum, 2026-12-09; duplicates of one work's views merged)
const DETAIL_PTS = [
  ['packaging', 112.7, 83.5, 1], ['packaging', 128.7, 55.8, 1], ['packaging', 149.6, 104.9, 1], ['packaging', 186.6, 126.2, 1], ['packaging', 202.6, 98.5, 1],
  ['identity', 126.5, -39.4], ['identity', 131.1, -75.7], ['identity', 100.9, -91.8],
  ['editorial', -97.3, -86.2], ['editorial', -123.3, -41.1], ['editorial', -146.3, -114.6], ['editorial', -172.4, -69.4],
  ['redesign', -139.4, 46.9], ['redesign', -131.1, 75.7], ['redesign', -141.2, 115.1],
];
export function buildExactPlan() {
  const N = HALLS.length + 1, STEP = Math.PI * 2 / N;
  const at = (a, d, l) => [(Math.sin(a) * d + Math.cos(a) * l) * M_S, (Math.cos(a) * d - Math.sin(a) * l) * M_S];   // d along the room's axis, l across it
  const onWall = (a, l) => at(a, Math.sqrt(M_R * M_R - l * l), l);
  const arc = (a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const t = a0 + (a1 - a0) * i / n; return [Math.sin(t) * M_R * M_S, Math.cos(t) * M_R * M_S]; });
  const defs = [...HALLS].sort((x, y) => x.k - y.k).map(h => ({ id: h.id, k: h.k, L: ENDS[h.id] || hallLenM(h.works.length), W: M_HALL_W }))
    .concat([{ id: 'backroom', k: BACKROOM.k, L: M_BR, W: M_BR }]);
  const rooms = defs.map(r => {
    const a = r.k * STEP, w = r.W / 2, far = M_R0 + r.L, gw = Math.asin(w / M_R);
    const outline = [onWall(a, -w), at(a, far, -w), at(a, far, w), onWall(a, w)];
    const back = arc(a - gw, a + gw, 10);   // (closing the fill along the Rotunda's wall: the room is what lies outside it)
    const fill = outline.concat(back.reverse().map(p => p));
    return { id: r.id, k: r.k, walls: [outline], fill, c: at(a, M_R0 + r.L / 2, 0), rad: Math.hypot(r.L, r.W) / 2 * M_S };
  });
  // the Rotunda's wall: a circle broken by the six doorways, each with its two jambs (the thickness of the arch)
  const ga = Math.asin(M_ARCH_W / 2 / M_R), rot = [], J = .9;
  for (let k = 0; k < N; k++) {
    const a = k * STEP; rot.push(arc(a + ga, a + STEP - ga, 18));
    for (const s of [-1, 1]) { const l = s * M_ARCH_W / 2, p = onWall(a, l); rot.push([p, at(a, Math.sqrt(M_R * M_R - l * l) + J, l)]); }
  }
  rooms.push({ id: 'rotunda', k: -1, walls: rot, fill: arc(0, Math.PI * 2, 72), c: [0, 0], rad: RC });
  // (2026-12-09, his ask: more detail) what stands in each room, at its real place (read from the built museum, plan units)
  const sq = ([cx, cy], s, a = 0) => { const c = Math.cos(a), si = Math.sin(a), h = s / 2; return [[-h, -h], [h, -h], [h, h], [-h, h], [-h, -h]].map(([x, y]) => [cx + x * c - y * si, cy + x * si + y * c]); };
  const box = ([cx, cy], w, h) => [[cx - w / 2, cy - h / 2], [cx + w / 2, cy - h / 2], [cx + w / 2, cy + h / 2], [cx - w / 2, cy + h / 2], [cx - w / 2, cy - h / 2]];
  const ring = ([cx, cy], r, n = 28) => Array.from({ length: n + 1 }, (_, i) => [cx + Math.cos(i / n * 6.283) * r, cy + Math.sin(i / n * 6.283) * r]);
  const A1 = -1 * STEP;   // Hall 01's plinths turn with its hall
  const detail = { packaging: [], identity: [], campaigns: [], editorial: [], redesign: [], backroom: [], rotunda: [] };
  for (const [room, x, y, plinth] of DETAIL_PTS) detail[room].push(plinth ? sq([x, y], 14, A1) : ring([x, y], 3.2, 10));
  detail.campaigns.push([[0, -132], [0, -214]]);                                         // Ryndia's runway
  detail.backroom.push(ring([36, 186.7], 10, 24), box([-20, 151.3], 24, 11), box([0, 172], 36, 9));   // the castle, the desk, the sofa
  detail.rotunda.push(ring([0, 0], 3.4 * M_S, 40), ring([0, 0], 2.4 * M_S, 40));       // CenterPiece: its dais and its ring
  rooms.forEach(r => { r.detail = detail[r.id] || []; });
  let extent = 0; rooms.forEach(r => r.walls.forEach(p => p.forEach(([u, v]) => { extent = Math.max(extent, Math.hypot(u, v)); })));
  return { rooms, extent };
}
