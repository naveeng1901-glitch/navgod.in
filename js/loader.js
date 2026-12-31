/* =========================================================
   NAVGOD: the museum seen from above, while it prepares (2026-12-09, his call: "use this exact one everywhere")
   The picture is the real museum, rendered straight down with an orthographic camera (assets/museum/topview.webp: every
   hall open, the Rotunda seen from inside). It comes up dark; as the museum loads, each room's light switches on in
   walking order (halls 01-05, After Hours, the Rotunda last), with a warm bloom as it comes on.
   When everything is in, the picture flies into the corner and becomes the map while the name plays. On Enter it comes
   back to the middle, the butterflies draw its walls, and it dissolves into the museum itself (the 3D view lies exactly
   under it). The closing credits use the same picture and the same lights, on black.
   Light 2D only: the picture is cut into its rooms once (one small canvas each), then each frame is a few drawImage calls.
   ========================================================= */
import { buildExactPlan } from './plan.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = t => 1 - Math.pow(1 - t, 3), easeIO = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const sm = v => v * v * (3 - 2 * v);
const PLAN = buildExactPlan();
export const PLAN_EXTENT = PLAN.extent;   // (main.js planFit: where the camera must be for the picture to lie on the museum)
export const TOP_HALF = PLAN.extent + 40; // the picture covers [-TOP_HALF, TOP_HALF] plan units each way (100 units = 15 m), as captured
const HALF = TOP_HALF;

// the picture: fetched the moment this module loads (it is the first thing anyone sees). 4096 px (sunlit, baked shadows) on
// computers; a 2048 copy on phones and tablets (a quarter of the memory)
export const TOPVIEW_SRC = matchMedia('(pointer: coarse)').matches || Math.min(screen.width, screen.height) < 700 || Math.max(screen.width, screen.height) * (devicePixelRatio || 1) <= 2200 ? 'assets/museum/topview_m.webp' : 'assets/museum/topview.webp';   // (2026-12-10) the 2048 copy is sharp on any screen up to ~2200 px across: 0.5 MB less before the loader can show
// the picture: fetched the moment this module loads (it is the first thing anyone sees)
let IMG = null;
const imgReady = new Promise(res => { const im = new Image(); im.decoding = 'async';
  im.onload = () => (im.decode ? im.decode().catch(() => {}) : Promise.resolve()).then(() => { IMG = im; res(im); });
  im.onerror = () => res(null); im.src = TOPVIEW_SRC; });
export const topviewReady = () => imgReady;

// cut once into: the whole picture, its night version, and each room alone (with a little margin, so walls are included)
let LAYERS = null, LIVE = 0;
// (2026-12-26) the last loader on screen gone: its picture cut into rooms (38 MB) goes too. The closing credits cut it again, under black.
const letGo = () => { if (--LIVE > 0 || !LAYERS) return; for (const c of [LAYERS.base, LAYERS.night, ...LAYERS.lit.flatMap(l => l.made ? [l.made.c] : [])]) c.width = c.height = 0; LAYERS = null; };
function layers() {
  if (LAYERS || !IMG) return LAYERS;
  const N = Math.min(matchMedia('(pointer: coarse)').matches ? 1536 : 2048, IMG.naturalWidth || 1536), k = N / (HALF * 2), P = ([u, v]) => [(u + HALF) * k, (v + HALF) * k];
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
  const base = mk(N, N); base.getContext('2d').drawImage(IMG, 0, 0, N, N);
  const night = mk(N, N); { const c = night.getContext('2d'); c.drawImage(base, 0, 0); c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(14,10,9,.74)'; c.fillRect(0, 0, N, N); }
  const pad = 7 * k;   // ~1 m round each room: its walls and the doorway jambs light with it
  const lit = PLAN.rooms.map(r => { const o = { made: null, get p() { return o.made ||= cut(r); } }; return o; });   // (2026-12-29) each lit room is cut out when its light comes on, not all six while the eye is opening
  function cut(r) {
    const pts = r.fill.map(P), xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    const bx = Math.max(0, Math.floor(Math.min(...xs) - pad)), by = Math.max(0, Math.floor(Math.min(...ys) - pad));
    const c = mk(Math.min(N, Math.max(...xs) + pad) - bx, Math.min(N, Math.max(...ys) + pad) - by), g = c.getContext('2d');
    g.translate(-bx, -by); g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath();
    g.fillStyle = '#000'; g.fill(); g.lineJoin = 'round'; g.lineWidth = pad * 2; g.strokeStyle = '#000'; g.stroke();
    g.globalCompositeOperation = 'source-in'; g.drawImage(base, 0, 0);
    return { c, bx, by };
  }
  return (LAYERS = { N, base, night, lit });
}

/* { progress, ready, sound }: loading. corner(): { x, y, s } (CSS px: the corner map's centre, and px per plan unit) — when
   ready the picture flies there and waits, as the map, until enter(). Without corner it folds into the centre and goes.
   { dark, auto: ms to light every room, bgIn, onFolded, z }: the closing credits. { settled }: already lit, in the middle. */
export function createLoader({ progress, ready, sound, dark, auto, z, bgIn, onFolded, settled, corner, light } = {}) {
  const PAPER = dark ? '#0a0807' : '#ece8e2';
  if (auto) progress = () => (performance.now() - t0) / auto;
  const dpr = Math.min(devicePixelRatio || 1, light ? 1 : 2), reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cv = document.createElement('canvas'); cv.id = 'ink-plan';
  cv.style.cssText = `position:fixed;inset:0;width:100%;height:100%;z-index:${z ?? 24};touch-action:none` + (dark || settled ? ';pointer-events:none' : '');
  document.body.appendChild(cv); if (!dark && !settled) document.body.classList.add('ink-loading');
  LIVE++; let held = true; const done = () => { if (held) { held = false; letGo(); } };
  const x = cv.getContext('2d');
  let W = 0, H = 0;
  const resize = () => { W = cv.width = Math.round(innerWidth * dpr); H = cv.height = Math.round(innerHeight * dpr); if (parked) wake(); };
  addEventListener('resize', resize);

  const rooms = PLAN.rooms, OUT = .15, n = rooms.length;   // the first part of the load brings the picture up dark; the rest switches rooms on
  const state = rooms.map((r, i) => ({ r, on: OUT + (i + 1) / (n + .4) * (1 - OUT), litT: settled ? -1e9 : 0 }));
  const lightOf = (s, now) => { if (!s.litT) return 0; const t = (now - s.litT) / 1000; return reduced ? clamp(t * 3, 0, 1) : ease(clamp(t / .9, 0, 1)); };
  const bloomOf = (s, now) => { if (!s.litT || reduced) return 0; const t = (now - s.litT) / 1000; return t < 0 ? 0 : Math.sin(clamp(t / 1.6, 0, 1) * Math.PI) * Math.exp(-t * .6); };

  const centreView = () => ({ cx: W / 2, cy: H / 2, s: Math.min(W, H) * .86 / (HALF * 2) });   // (the same fit main.js planFit uses)
  const cornerView = () => { const c = corner?.(); return c ? { cx: c.x * dpr, cy: c.y * dpr, s: c.s * dpr } : centreView(); };
  const mix = (a, b, k) => ({ cx: a.cx + (b.cx - a.cx) * k, cy: a.cy + (b.cy - a.cy) * k, s: a.s * Math.pow(b.s / a.s, k) });   // (scale in log space: an even zoom)

  let lastT = 0, raf = 0, shown = settled ? 1 : 0, gone = false, doneAt = 0, destroyed = false, parked = false, picA = settled ? 1 : 0;
  let bgA = 1, imgA = 1, fly = null, dis = null, where = 'centre';   // where: centre | corner
  const t0 = performance.now();
  function frame(now) {
    raf = 0; if (destroyed) return;
    const dt = lastT ? Math.min(.25, (now - lastT) / 1000) : .016; lastT = now;   // (real seconds: the fade and the lights keep their pace even when loading starves the frames)
    const L = layers();
    const target = clamp(progress ? progress() : 0, 0, 1), isReady = ready && ready(), time = (now - t0) / 1000;
    const creep = Math.min(.96, Math.max(target, Math.min(.06 + time * .006, target + .05)));
    if (!settled) { shown += (creep - shown) * (1 - Math.exp(-dt * 3.5)); if (isReady) shown = Math.min(1, shown + dt * 1.2); }   /* (2026-12-10: ready, the last rooms light twice as fast) */
    if (L) picA = Math.min(1, picA + (settled ? 1 : dt * 1.8));   // (the picture fades up once it has arrived)

    // where the picture is: centred, flying, or in the corner
    let v = where === 'corner' ? cornerView() : centreView(), fold = 0;
    if (fly) { const k = clamp((now - fly.t0) / fly.ms, 0, 1), e = easeIO(k);
      v = fly.to === 'corner' ? mix(centreView(), cornerView(), e) : mix(cornerView(), centreView(), e);
      bgA = fly.to === 'corner' ? 1 - sm(k) : fly.bg ? sm(clamp(k / .6, 0, 1)) : bgA;
      if (k >= 1) { where = fly.to; const f = fly; fly = null; f.res?.(); } }
    if (doneAt && !corner) fold = easeIO(clamp((now - doneAt) / 1400 * 1.3, 0, 1));   // (no corner: folds into the centre, as before)
    if (dis) { const k = clamp((now - dis.t0) / dis.ms, 0, 1);
      bgA = Math.min(bgA, 1 - sm(clamp(k / .55, 0, 1))); imgA = 1 - sm(clamp((k - .3) / .7, 0, 1));
      if (k >= 1) { destroy(); dis.res(); return; } }

    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, H);
    x.globalAlpha = (dark && bgIn ? clamp((now - t0) / bgIn, 0, 1) ** 1.4 : 1) * bgA;
    if (x.globalAlpha > .001) { x.fillStyle = PAPER; x.fillRect(0, 0, W, H); }
    const a0 = picA * imgA * (1 - fold);
    if (L && a0 > .001) {
      const side = v.s * HALF * 2 * (1 - fold * .92), f = side / L.N, ox = v.cx - side / 2, oy = v.cy - side / 2;
      let all = true;
      for (const s of state) if (shown >= s.on && !s.litT) { s.litT = now; sound?.click?.(); }
      const g = state.map(s => { const k = lightOf(s, now); if (k < .999) all = false; return k; });
      x.globalAlpha = a0;
      if (all) x.drawImage(L.base, ox, oy, side, side);
      else { x.drawImage(L.night, ox, oy, side, side);
        state.forEach((s, i) => { if (g[i] <= .001) return; const p = L.lit[i].p; x.globalAlpha = a0 * g[i]; x.drawImage(p.c, ox + p.bx * f, oy + p.by * f, p.c.width * f, p.c.height * f); }); }
      // a warm bloom as each light comes on
      x.globalCompositeOperation = dark ? 'lighter' : 'source-over';
      state.forEach(s => { const b = bloomOf(s, now) * a0; if (b <= .01) return;
        const c = [v.cx + s.r.c[0] * v.s, v.cy + s.r.c[1] * v.s], rad = s.r.rad * v.s * 1.3;
        const gr = x.createRadialGradient(c[0], c[1], 0, c[0], c[1], rad); gr.addColorStop(0, `rgba(255,196,120,${.32 * b})`); gr.addColorStop(1, 'rgba(255,196,120,0)');
        x.globalAlpha = 1; x.fillStyle = gr; x.fillRect(c[0] - rad, c[1] - rad, rad * 2, rad * 2); });
      x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
    }

    // all in: the corner (or the fold)
    if (!doneAt && isReady && shown > .995 && state.every(s => s.litT && now - s.litT > 900) && !settled && !dark) {
      doneAt = now; sound?.whoosh?.(1);
      if (corner) { gone = true; fly = { t0: now, ms: 1500, to: 'corner', res: () => { cv.style.zIndex = 22; cv.style.pointerEvents = 'none'; document.body.classList.remove('ink-loading'); } }; }
    }
    if (dark && !doneAt && shown > .995 && state.every(s => s.litT && now - s.litT > 900)) doneAt = now;
    if (doneAt && !corner && fold >= 1 && !gone) { gone = true;
      if (dark) { destroyed = true; done(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.fillStyle = PAPER; x.fillRect(0, 0, W, H); onFolded?.(); return; }
      setTimeout(destroy, 60); return; }
    // nothing moving (parked in the corner, or settled and lit): stop drawing until something changes
    const still = !fly && !dis && L && picA >= 1 && (where === 'corner' || settled) && state.every(s => s.litT && now - s.litT > 2600);
    if (still) { parked = true; return; }
    raf = requestAnimationFrame(frame);
  }
  const wake = () => { parked = false; if (!raf && !destroyed) raf = requestAnimationFrame(frame); };
  function destroy() { if (destroyed) return; destroyed = true; cancelAnimationFrame(raf); document.body.classList.remove('ink-loading'); removeEventListener('resize', resize); cv.remove(); done(); }
  resize(); imgReady.then(wake); raf = requestAnimationFrame(frame);
  return { get active() { return !gone; }, get destroyed() { return destroyed; }, destroy, canvas: cv,
    get parked() { return where === 'corner' && !fly; },
    // Enter: from the corner back to the middle, with the paper coming up under it (over the eye); resolves when it is there
    enter(ms = 1500) { return new Promise(res => { if (destroyed) return res(); cv.style.zIndex = 22; fly = { t0: performance.now(), ms, to: 'centre', bg: true, res }; wake(); }); },
    reveal() {},   // (the ink plan's; the picture is always there)
    dissolve(ms = 2200) { return new Promise(res => { if (destroyed) return res(); dis = { t0: performance.now(), ms, res }; wake(); }); },
    skip() { if (!gone) { gone = true; destroy(); } },
    fade(ms = 1200) { if (!cv.isConnected) return; destroyed = true; cancelAnimationFrame(raf); cv.style.transition = `opacity ${ms}ms ease`; cv.style.opacity = 0; gone = true;
      setTimeout(() => { removeEventListener('resize', resize); cv.remove(); done(); }, ms + 50); },
  };
}
