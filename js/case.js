/* the case study pages (opened over the museum by main.js openCase): the line at the top, Altura's mountains filling in, and the way back */
const qs = new URLSearchParams(location.search), EMBED = qs.has('embed') && parent !== window;
if (EMBED) document.querySelectorAll('.next').forEach(a => { a.href += '&embed=1'; a.addEventListener('click', e => { e.preventDefault(); location.replace(a.href); }); });   // (replace: no new step in the back history, so Back to the museum always closes)
const links = [...document.querySelectorAll('.bar a')], parts = links.map(a => document.getElementById(a.hash.slice(1)));
let wait = 0; const mark = () => { wait = 0; const y = innerHeight * .45; let k = -1; parts.forEach((p, i) => { if (p && p.getBoundingClientRect().top <= y) k = i; }); links.forEach((a, i) => i === k ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); };
addEventListener('scroll', () => { wait ||= requestAnimationFrame(mark); }, { passive: true }); mark();
links.forEach((a, i) => a.addEventListener('click', e => { e.preventDefault(); parts[i]?.scrollIntoView(); }));      // (no new step in the back history: the phone's back still closes the page)
addEventListener('keydown', e => { if (e.key === 'Escape' && EMBED) parent.postMessage('navgod-close-case', '*'); });
/* (2026-12-28) Everything that moves by itself is a small film tied to the scroll: going down plays it, going up plays the same film backwards.
   The buttons and drags still win: a press holds the film where he put it until the piece has left the screen. */
const still = matchMedia('(prefers-reduced-motion:reduce)').matches, FILMS = [], clamp = v => Math.min(1, Math.max(0, v)); let fraf = 0, flast = 0;
const film = o => { const f = { t: 0, to: 0, hold: null, rate: 1.5, ...o }; FILMS.push(f); return f; };
const roll = now => {
  const dt = Math.min(50, now - flast); flast = now; let live = false;
  FILMS.forEach(f => { const d = f.to - f.t; if (!d) return; const a = Math.abs(d), v = Math.min(a, dt * f.rate, Math.max(a * .13 * dt / 16, dt * .3)); f.t = a - v < .5 ? f.to : f.t + Math.sign(d) * v; f.on(f.t); if (f.t !== f.to) live = true; else f.end?.(); });
  fraf = live || FILMS.some(f => f.t !== f.to) ? requestAnimationFrame(roll) : 0;
};
const wakeFilms = () => { if (!fraf && FILMS.some(f => f.t !== f.to)) { flast = performance.now(); fraf = requestAnimationFrame(roll); } };
const span = L => L.reduce((r, e) => { const b = e.getBoundingClientRect(); return b.height ? [Math.min(r[0], b.top), Math.max(r[1], b.bottom)] : r; }, [1e9, -1e9]);
const through = (r, vh) => { const h = Math.min(r[1] - r[0], vh * .92), y0 = vh * .82, y1 = Math.max(vh * .07, vh * .5 - h / 2); return clamp((y0 - r[0]) / (y0 - y1)); };          // (0 as it comes in at the bottom, 1 when it stands in the middle)
const aim = () => { const vh = innerHeight; FILMS.forEach(f => { const r = span(f.at); if (r[1] < r[0]) return; if (f.hold !== null && (r[1] < 0 || r[0] > vh)) f.hold = null; f.to = f.hold ?? f.T * f.where(r, vh); }); wakeFilms(); };
let aiming = 0; const askAim = () => { aiming ||= requestAnimationFrame(() => { aiming = 0; aim(); }); };
/* a css film: the transitions between "not seen" and "seen", held still and wound by the scroll */
const wind = (A, t) => A.forEach(a => { a.currentTime = Math.min(t, a.effect.getComputedTiming().endTime); });
const take = e => { e.classList.add('cut'); e.classList.remove('seen'); e.offsetWidth; e.classList.remove('cut'); e.offsetWidth; e.classList.add('seen'); const A = e.getAnimations({ subtree: true }).filter(a => a.transitionProperty); A.forEach(a => { a.pause(); a.currentTime = 0; }); return A; };
document.querySelectorAll('[data-seen]').forEach(e => {
  if (still) { e.classList.add('seen'); return; }
  let A = take(e); if (!A.length) return; const box = a => a.effect.target.ownerSVGElement || a.effect.target.parentElement;
  const f = film({ at: [...new Set(A.filter(a => a.effect.target !== e).map(box))], T: Math.max(...A.map(a => a.effect.getComputedTiming().endTime)), where: through, on: t => wind(A, t) }); e._film = f; let w = innerWidth;
  addEventListener('resize', () => { if (innerWidth === w) return; w = innerWidth; A.forEach(a => a.cancel()); A = take(e); wind(A, f.t); });
});
document.querySelectorAll('[data-flip]').forEach(b => b.addEventListener('click', () => {                       // (the lights in Misty, the six slices in Eleftheria, the fork)
  const e = b.closest('[data-seen]'), f = e._film; if (!f) { e.classList.toggle('seen'); return; }
  if (b.matches('.fork')) { f.hold = f.to = 0; f.end = () => { if (f.t === 0) { f.end = null; f.hold = f.to = f.T; } }; if (f.t === 0) f.end(); } else f.hold = f.to = f.to > f.T / 2 ? 0 : f.T;
  wakeFilms();
}));
/* the opening pictures: play when the page opens, run backwards as you leave them, play again when you come back up */
const half = f => (r, vh) => { const v = (Math.min(r[1], vh) - Math.max(r[0], 0)) / (r[1] - r[0]); f.up = v > (f.up ? .4 : .5); return f.up ? 1 : 0; };
document.querySelectorAll('.cover').forEach(c => {
  const A = still ? [] : c.getAnimations({ subtree: true }).filter(a => a.animationName); if (!A.length) return; A.forEach(a => a.pause());
  const f = film({ at: [c], T: Math.max(...A.map(a => a.effect.getComputedTiming().endTime)), t: Math.min(...A.map(a => +a.currentTime || 0)), rate: 1, up: true, on: t => wind(A, t) }); f.where = half(f);
});
/* Fork Yeah: the truck is painted one sauce after the other, the parrot turns as the page moves and under your finger */
document.querySelectorAll('[data-paint]').forEach(b => {
  const im = [...b.querySelectorAll('.tk img')], bt = [...b.querySelectorAll('.sauces button')], end = bt.length - 1, step = 620;
  const set = k => { im.forEach((e, i) => e.classList.toggle('on', i <= k)); bt.forEach((e, i) => e.setAttribute('aria-pressed', i === k)); b.classList.toggle('done', k === end); };
  set(still ? end : 0); const f = still ? null : film({ at: [b.querySelector('.tk')], T: step * end, rate: 1, where: through, on: t => set(Math.floor(t / step + .02)) });
  bt.forEach((e, i) => e.addEventListener('click', () => { set(i); if (f) f.hold = f.to = f.t = i * step; }));
  if (f) new IntersectionObserver((L, o) => { if (L.some(x => x.isIntersecting)) { o.disconnect(); im.forEach(i => { i.loading = 'eager'; i.decode().catch(() => {}); }); } }, { rootMargin: '60%' }).observe(b);
});
document.querySelectorAll('[data-turn]').forEach(e => {
  const N = 24; let own = 0, page = 0, x0 = null, f0 = 0; const set = () => { const i = ((Math.round(page + own) % N) + N) % N; e.style.backgroundPosition = `${(i % 6) * 20}% ${(i / 6 | 0) * 100 / 3}%`; };
  if (!still) film({ at: [e], T: 2400, t: 1200, rate: 2, where: (r, vh) => clamp((vh - r[0]) / (vh + r[1] - r[0])), on: t => { page = t / 100 - 12; set(); } });      // (in the middle of the screen he looks at you)
  e.addEventListener('pointerdown', q => { e.setPointerCapture(q.pointerId); x0 = q.clientX; f0 = own; }); e.addEventListener('pointermove', q => { if (x0 !== null) { own = f0 + (q.clientX - x0) / e.clientWidth * N * .8; set(); } });
  ['pointerup', 'pointercancel'].forEach(n => e.addEventListener(n, () => { x0 = null; })); e.addEventListener('keydown', q => { const d = { ArrowRight: 1, ArrowLeft: -1 }[q.key]; if (d) { q.preventDefault(); own += d; set(); } });
});
/* (2026-12-28) Ryndia: the show walks into the empty hill, a look opens into its poster, threads that play the song, a palette woven as you scroll */
document.querySelectorAll('[data-show]').forEach(s => {
  const im = [...s.querySelectorAll('img')], b = s.parentNode.querySelector('[data-hill]'), set = on => { s.classList.toggle('pre', !on); b.setAttribute('aria-pressed', on); }; let own = null, ready = false, up = true;
  b.addEventListener('click', () => { own = s.classList.contains('pre'); set(own); }); if (still) return set(true);
  const look = () => { const r = s.getBoundingClientRect(), v = (Math.min(r.bottom, innerHeight) - Math.max(r.top, 0)) / r.height; if (v <= 0) own = null; up = v > (up ? .4 : .5); if (ready && own === null && s.classList.contains('pre') === up) set(up); };
  const go = () => { if (!ready) setTimeout(() => { ready = true; look(); }, 700); }; Promise.all(im.map(i => i.decode().catch(() => {}))).then(go); setTimeout(go, 6000); addEventListener('scroll', look, { passive: true });
});
/* the models walk up the cloth towards you while you scroll, and walk back when you scroll up. Real distances: s = 1 / how far away */
document.querySelectorAll('[data-parade]').forEach(p => {
  const v = p.firstElementChild, rug = v.querySelector('.rug'), M = [...v.querySelectorAll('.wk')].map((e, i) => ({ e, sh: e.previousElementSibling, i, r: +e.dataset.r, foot: +e.dataset.f, h: 0, over: false })), ease = u => u * u * (3 - 2 * u), FAR = 3.5;
  let W, H, hz, fy, Hm, X, P = 0, hraf = 0;
  const size = () => {
    W = v.clientWidth; H = v.clientHeight; const tall = W < H; Hm = tall ? Math.min(H * .74, W * 1.36) : Math.min(H * .84, W * .42); fy = tall ? H * .5 + Hm * .47 : Math.min(H * .905, H * .5 + Hm * .51); hz = fy - Hm * .93;
    X = tall ? [[-.95, .9], [.95, .9], [-.92, 1], [-.3, .8], [.31, .8], [0, 1]] : [[-.4, .8], [.392, .8], [-.255, .9], [.25, .9], [-.09, 1], [.088, 1]];              // where each one stops: across the page, and how near
    const y = s => hz + (fy - hz) * s; rug.style.cssText = `top:${y(.28)}px;height:${y(1.09) - y(.28)}px;width:${Hm * (tall ? .74 : 1.02)}px`; M.forEach(m => { m.e.style.height = Hm + 'px'; m.e.style.width = Hm * m.r + 'px'; m.sh.style.width = Hm * m.r * .74 + 'px'; });
  };
  const draw = () => {
    rug.style.clipPath = `inset(0 0 ${(1 - ease(clamp(P / .17))) * 100}% 0)`;
    M.forEach(m => {
      const u = clamp((P - .07 - m.i * .106) / .4), [x1, s1] = X[m.i], z = FAR + (1 / s1 - FAR) * (1 - (1 - u) ** 1.25), s = 1 / z * (1 + m.h * .035), part = ease(clamp((u - .42) / .58)), side = m.i % 2 ? 1 : -1, x = W / 2 + side * Hm * .15 * s * (1 - part) + x1 * W * part;
      const y = hz + (fy - hz) * s, a = Math.min(1, u * 9), step = z * 7.2, w = 1 - ease(clamp((u - .82) / .18)), bob = -Math.abs(Math.sin(step)) * Hm * .011 * s * w, sway = Math.sin(step) * .75 * w;
      m.e.style.transform = `translate(${x - Hm * m.r * m.foot}px,${y - Hm + bob}px) scale(${s}) rotate(${sway}deg)`; m.e.style.opacity = a; m.e.style.zIndex = m.sh.style.zIndex = Math.round(s * 100); m.e.style.visibility = m.sh.style.visibility = u ? 'visible' : 'hidden';
      m.sh.style.transform = `translate(${x - Hm * m.r * .37}px,${y - 21 - Hm * .012 * s}px) scale(${s})`; m.sh.style.opacity = a * .9;
    });
  };
  const near = () => { let live = false; M.forEach(m => { const d = (m.over && P > .97 ? 1 : 0) - m.h; if (Math.abs(d) > .004) { m.h += d * .14; live = true; } }); draw(); hraf = live ? requestAnimationFrame(near) : 0; };
  M.forEach(m => { m.e.style.transformOrigin = `${m.foot * 100}% 100%`; m.e.addEventListener('pointerenter', () => { m.over = true; hraf ||= requestAnimationFrame(near); }); m.e.addEventListener('pointerleave', () => { m.over = false; hraf ||= requestAnimationFrame(near); }); });   // (one small step forward)
  size(); if (still) P = 1; draw(); new ResizeObserver(() => { size(); draw(); }).observe(v); if (still) return;
  film({ at: [p], T: 5200, rate: 2.4, where: (r, vh) => { const y0 = vh * .62, y1 = -(r[1] - r[0] - v.clientHeight) + v.offsetTop * 0 + 54; return clamp((y0 - r[0]) / (y0 - y1) / .93); }, on: t => { P = t / 5200; draw(); } });
});
const inView = (e, f, m = '0px') => new IntersectionObserver(L => f(L[L.length - 1].isIntersecting), { rootMargin: m }).observe(e);
/* the threads: each one is a string. The cursor plucks them, the song shakes them (low notes at the bottom) */
document.querySelectorAll('[data-song]').forEach(s => {
  const c = s.querySelector('canvas'), x = c.getContext('2d'), b = s.querySelector('.sw'), N = 15, col = i => [2, 5, 11].includes(i) ? '#c0483a' : [3, 9, 12].includes(i) ? '#8f8a78' : '#f2ebdd', T = Array.from({ length: N }, (_, i) => ({ a: 0, at: .5, f: 3 + (i * 7 % 5) * .6, p: i * 1.7 }));
  let W = 0, H = 0, raf = 0, vis = false, au = null, an = null, data = null, want = false, py = null, t0 = 0;
  const size = () => { const d = Math.min(2, devicePixelRatio || 1); W = c.clientWidth; H = c.clientHeight; c.width = W * d; c.height = H * d; x.setTransform(d, 0, 0, d, 0, 0); };
  const yOf = i => H * (.12 + .76 * i / (N - 1)), draw = t => {
    const dt = Math.min(.05, (t - t0) / 1000); t0 = t; x.clearRect(0, 0, W, H); let live = false; if (an && want) an.getByteFrequencyData(data);
    T.forEach((q, i) => {
      if (an && want) { const k = N - 1 - i, lo = Math.floor(2 + Math.pow(k / N, 1.7) * 120), hi = lo + 2 + k; let v = 0; for (let j = lo; j < hi; j++) v += data[j]; v = v / (hi - lo) / 255; q.a = Math.max(q.a, Math.pow(v, 1.6) * 1.15); }
      const y = yOf(i), A = q.a * H * .085; q.a *= Math.exp(-dt * 2.6); if (q.a > .004) live = true; else q.a = 0;
      x.beginPath(); x.moveTo(0, y); if (A < .15) x.lineTo(W, y); else { const n = Math.max(24, W / 22 | 0), w = Math.sin(t / 1000 * (26 + q.f * 5) + q.p); for (let j = 1; j <= n; j++) { const u = j / n, e = u < q.at ? u / q.at : (1 - u) / (1 - q.at); x.lineTo(u * W, y + A * w * Math.sin(Math.PI * u) * (.55 * Math.sin(u * Math.PI * (2 + i % 4) + q.p) + .6 * e)); } }
      x.strokeStyle = col(i); x.lineWidth = i % 4 ? 1.6 : 2.6; x.stroke();
    });
    raf = vis && (live || want) ? requestAnimationFrame(draw) : 0;
  };
  const wake = () => { if (!raf && vis) { t0 = performance.now(); raf = requestAnimationFrame(draw); } };
  new ResizeObserver(() => { size(); if (!raf) draw(performance.now()); }).observe(c); inView(s.querySelector('canvas'), v => { vis = v; if (v && !still && !want) { T.forEach((q, i) => setTimeout(() => { q.a = .75; q.at = .2 + (i * 5 % 7) / 11; wake(); }, 250 + i * 55)); } if (v) wake(); });
  c.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(), y = e.clientY - r.top; if (py !== null) T.forEach((q, i) => { const k = yOf(i); if ((py - k) * (y - k) <= 0 && py !== y) { q.a = Math.min(1, q.a + .55); q.at = Math.min(.92, Math.max(.08, (e.clientX - r.left) / W)); } }); py = y; wake(); }); c.addEventListener('pointerleave', () => { py = null; });
  const tell = on => { if (EMBED) parent.postMessage(on ? 'navgod-song-on' : 'navgod-song-off', '*'); };      // (the hall behind the page goes quiet while this song plays)
  let ctx = null, F = 0; const fade = (to, then) => { cancelAnimationFrame(F); const v0 = au.volume, s0 = performance.now(), go = t => { const k = Math.min(1, (t - s0) / 500); au.volume = v0 + (to - v0) * k; if (k < 1) F = requestAnimationFrame(go); else then?.(); }; F = requestAnimationFrame(go); };
  const song = on => {
    want = on; b.setAttribute('aria-pressed', on); tell(on);
    if (on) { if (!au) { au = new Audio(s.dataset.song); au.volume = 0; au.addEventListener('ended', () => song(false)); au.currentTime = +s.dataset.start; try { ctx = new (window.AudioContext || webkitAudioContext)(); an = ctx.createAnalyser(); an.fftSize = 1024; an.smoothingTimeConstant = .72; data = new Uint8Array(an.frequencyBinCount); ctx.createMediaElementSource(au).connect(an); an.connect(ctx.destination); } catch (e) { an = null; } }
      ctx?.resume(); au.play().then(() => fade(.85)).catch(() => song(false)); wake(); } else if (au) fade(0, () => au.pause());
  };
  b.addEventListener('click', () => song(!want)); addEventListener('pagehide', () => { if (au) au.pause(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && want) song(false); });
});
/* the palette on the loom: threads hang from the top, and row after row is woven while you scroll past */
document.querySelectorAll('[data-loom]').forEach(u => {
  const li = [...u.children], c = document.createElement('canvas'), x = c.getContext('2d'); c.setAttribute('aria-hidden', 'true'); u.prepend(c); const cloth = document.createElement('canvas'), warp = document.createElement('canvas'); let W = 0, H = 0, at = 0, to = 0, raf = 0, near = false; const S = 3;
  const rgb = li.map(e => { const m = e.getAttribute('style').match(/#([0-9a-f]{6})/i)[1]; return [0, 2, 4].map(i => parseInt(m.slice(i, i + 2), 16)); });
  const build = () => {
    W = u.clientWidth; H = u.clientHeight; if (!W) return; [c, cloth, warp].forEach(k => { k.width = W; k.height = H; }); const R = li.map(e => [e.offsetLeft, e.offsetTop, e.offsetLeft + e.offsetWidth, e.offsetTop + e.offsetHeight]), wide = R[1][1] === R[0][1], A = new ImageData(W, H), B = new ImageData(W, H); let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, nx = Array.from({ length: (W / S | 0) + 2 }, () => .93 + .12 * rnd()), ny = Array.from({ length: (H / S | 0) + 2 }, () => .93 + .12 * rnd());
    for (let y = 0; y < H; y++) for (let X = 0; X < W; X++) {
      let k = R.findIndex(r => wide ? X < r[2] : y < r[3]); if (k < 0) k = R.length - 1; const i = X / S | 0, j = y / S | 0, over = (i + j) % 2, fx = X % S, fy = y % S, e = over ? (fx === 1 ? 1.05 : .93) : (fy === 1 ? 1.03 : .9), m = e * (over ? nx[i] : ny[j]), o = (y * W + X) * 4, [r, g, b] = rgb[k];
      A.data[o] = r * m; A.data[o + 1] = g * m; A.data[o + 2] = b * m; A.data[o + 3] = 255; const w = i % 3 === 0 && fx < 2; B.data[o] = r * .84; B.data[o + 1] = g * .82; B.data[o + 2] = b * .78; B.data[o + 3] = w ? 235 : 0;
    }
    cloth.getContext('2d').putImageData(A, 0, 0); warp.getContext('2d').putImageData(B, 0, 0); draw();
  };
  const draw = () => { x.clearRect(0, 0, W, H); const row = 14, e = at * Math.ceil(H / row) * row, k = Math.floor(e / row + 1e-6), f = Math.max(0, e / row - k), y = k * row; x.drawImage(warp, 0, 0); if (y > 0) x.drawImage(cloth, 0, 0, W, Math.min(y, H), 0, 0, W, Math.min(y, H)); if (y < H && f > 0) { const w = Math.max(1, W * f | 0), X = k % 2 ? W - w : 0, h = Math.min(row, H - y); x.drawImage(cloth, X, y, w, h, X, y, w, h); }
    li.forEach(q => q.classList.toggle('wv1', wide1() ? at > .97 : q.offsetTop + q.offsetHeight * .9 < e)); };
  const wide1 = () => li[1].offsetTop === li[0].offsetTop, step = () => { const d = to - at; at += Math.abs(d) < .0008 ? d : d * .11; draw(); raf = near && at !== to ? requestAnimationFrame(step) : 0; };
  const aim = () => { if (!near) return; const r = u.getBoundingClientRect(), p = (innerHeight * .94 - r.top) / (innerHeight * .26 + r.height * .42); to = still ? 1 : clamp(p); if (!raf && at !== to) raf = requestAnimationFrame(step); };
  new ResizeObserver(() => { if (u.clientWidth !== W) build(); }).observe(u); inView(u, v => { near = v; aim(); }, '20px'); addEventListener('scroll', aim, { passive: true });
});
/* (2026-12-29) tools for the bigger scenes (case-castle.js, case-packs.js) */
const lerp = (a, b, t) => a + (b - a) * t, seg = (v, a, b) => clamp((v - a) / (b - a)), ez = u => u * u * (3 - 2 * u), $$ = (q, e = document) => [...e.querySelectorAll(q)];
/* a part of the page that stands still while you scroll through it: on(p), p = 0..n */
const pin = (s, v, n, on) => {
  const where = r => clamp((54 - r[0]) / (r[1] - r[0] - v.clientHeight)); let P = 0; const go = p => { P = p; on(p); };
  if (still) { const f = () => { const r = s.getBoundingClientRect(); go(where([r.top, r.bottom]) * n); }; addEventListener('scroll', f, { passive: true }); addEventListener('resize', f); f(); } else { const f = film({ at: [s], T: 1000 * n, rate: 9, where, on: t => go(t / 1000) }); on(0); }
  return () => on(P);
};
const near = (e, f, m = '120%') => new IntersectionObserver((L, o) => { if (L.some(x => x.isIntersecting)) { o.disconnect(); f(); } }, { rootMargin: m }).observe(e);
/* a film made of pictures on a canvas: rough steps load first, then the ones between; a place between two pictures melts them together */
const reel = (c, url, N, melt = true, eager = false) => {
  const x = c.getContext('2d'), L = []; let at = 0, W = 0;
  const best = i => { for (let d = 0; d < N; d++) { if (L[i - d]) return i - d; if (L[i + d]) return i + d; } return -1; };
  const draw = f => { at = f = Math.min(N - 1, Math.max(0, f)); if (!W) return; const soft = melt.call ? melt(f) : melt, i = Math.floor(f + 1e-6), u = f - i, a = best(soft ? i : Math.round(f)); if (a < 0) return; x.globalAlpha = 1; x.clearRect(0, 0, c.width, c.height); x.drawImage(L[a], 0, 0); if (soft && a === i && u > .02 && L[i + 1]) { x.globalAlpha = u; x.drawImage(L[i + 1], 0, 0); } };
  const load = async () => { const order = [], seen = new Set(); for (const st of [12, 6, 3, 1]) for (let i = 0; i < N; i += st) if (!seen.has(i)) { seen.add(i); order.push(i); } if (!seen.has(N - 1)) order.unshift(N - 1);
    const one = async () => { while (order.length) { const i = order.shift(), im = new Image(); im.src = url(i); try { await im.decode(); } catch (e) { continue; } if (!W) { W = c.width = im.naturalWidth; c.height = im.naturalHeight; c.classList.add('ready'); } L[i] = im; if (Math.abs(i - at) <= 6 || best(Math.round(at)) === i) draw(at); } }; await Promise.all([1, 2, 3, 4].map(one)); };
  eager ? load() : near(c, load); return draw;
};
addEventListener('scroll', askAim, { passive: true }); addEventListener('resize', askAim); addEventListener('load', askAim); aim();
