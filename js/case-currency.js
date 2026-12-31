/* (2026-12-28) The Currency case study. Runs after js/case.js and uses its films: every move follows the scroll, forwards going down and backwards going up. */
{
const lerp = (a, b, t) => a + (b - a) * t, seg = (v, a, b) => clamp((v - a) / (b - a)), ez = u => u * u * (3 - 2 * u), out = u => 1 - (1 - u) ** 3;
/* a part of the page that stands still while you scroll through it: on(p), p = 0..n */
const stay = (s, v, n, on, steps = 0) => {                                               // (steps: always come to rest on a whole frame)
  const where = r => { const p = clamp((54 - r[0]) / (r[1] - r[0] - v.clientHeight)); return steps ? Math.round(p * steps) / steps : p; };
  if (still) { const f = () => { const r = s.getBoundingClientRect(); on(where([r.top, r.bottom]) * n); }; addEventListener('scroll', f, { passive: true }); addEventListener('resize', f); f(); return; }
  film({ at: [s], T: 1000 * n, rate: 9, where, on: t => on(t / 1000) });
};
/* 1. three notes turn over, and the drawing walks into the back of each one */
document.querySelectorAll('[data-turns]').forEach(s => {
  const v = s.firstElementChild, N = [...v.querySelectorAll('.ntw')].map(w => ({ w, n: w.firstElementChild, k: w.dataset.k, p: Object.fromEntries([...w.querySelectorAll('[data-p]')].map(e => [e.dataset.p, e])), tw: [...w.querySelectorAll('.tw img')] })), cap = [...v.querySelectorAll('.caps p')], BG = [[20, 53, 41], [27, 40, 62], [64, 36, 20]];
  let W, H, tall, NW, NH, P = 0; const tf = (e, t) => { e.style.transform = t; };
  const size = () => { W = v.clientWidth; H = v.clientHeight; tall = W < H * .8; NW = tall ? W * 1.52 : Math.min(W * .66, H * .66 * 2.2656); NH = NW / 2.2656; N.forEach(q => { q.w.style.width = NW + 'px'; q.w.style.height = NH + 'px'; }); };
  const PART = {
    mysore(p, t) {
      const a = 1 - out(seg(t, 0, .8)), st = a * 26, on = Math.min(1, a * 8); tf(p.elephant, `translate(${a * NW * 1.12}px,${-Math.abs(Math.sin(st)) * NW * .009 * on + a * NH * .05}px) scale(${1 + a * .42}) rotate(${Math.sin(st) * 1.1 * on}deg)`); p.elephant.style.opacity = seg(t, 0, .04);
      p.stars.style.opacity = seg(t, .72, 1); [['fly1', .4, 1], ['fly2', .5, -1]].forEach(([n, d, g]) => { const f = 1 - ez(seg(t, d, 1)); tf(p[n], `translate(${f * NW * .5}px,${-f * NW * .22 * g + Math.sin(f * 11) * NW * .03}px) scale(${f ? .35 + .65 * Math.abs(Math.cos(f * 46)) : 1},1) scale(${1 + f * 2.2})`); p[n].style.opacity = seg(t, d, d + .06); });
    },
    mumbai(p, t, tw) {
      const n = tw.length; tw.forEach((e, i) => { const d = Math.abs(i - 6.4) / n * .62 + (i * 7 % 5) * .02; tf(e, `translateY(${(1 - out(seg(t, d, d + .42))) * 101}%)`); });
      tf(p.train, `translateX(${(1 - out(seg(t, .4, .95))) * 101}%)`); [['plane1', .3, 1.1], ['plane2', .38, .5], ['plane3', .46, .4]].forEach(([k, d, q]) => { const f = 1 - out(seg(t, d, 1)); tf(p[k], `translate(${f * NW * q}px,${-f * NW * .03}px)`); p[k].style.opacity = seg(t, d, d + .05); });
      const f = ez(seg(t, .86, 1)); tf(p.flag_mumbai, `translateY(${(1 - f) * 130}%) scale(${.4 + .6 * f})`); p.flag_mumbai.style.opacity = seg(t, .86, .9);
    },
    delhi(p, t) {
      tf(p.minar, `translateY(${(1 - out(seg(t, 0, .6))) * 101}%)`); tf(p.domes, `translateY(${(1 - out(seg(t, .18, .66))) * 101}%)`); const l = out(seg(t, .3, .8)); tf(p.lotus, `scale(${.25 + .75 * l},${l})`); p.lotus.style.opacity = seg(t, .3, .34);
      [['cloud1', -1], ['cloud2', 1], ['bird1', -1], ['bird2', 1]].forEach(([k, g], i) => { const d = .42 + i * .05, f = 1 - out(seg(t, d, 1)); tf(p[k], `translate(${f * g * NW * .34}px,${(i > 1 ? Math.sin(f * 9) * NW * .02 : 0)}px)`); p[k].style.opacity = seg(t, d, d + .12); });
      const f = ez(seg(t, .84, 1)); tf(p.flag_delhi, `translateY(${(1 - f) * 130}%) scale(${.4 + .6 * f})`); p.flag_delhi.style.opacity = seg(t, .84, .88);
    } };
  const draw = () => {
    const c = Math.min(2, Math.max(0, P)), i = Math.min(1, Math.floor(c)), m = ez(seg(c - i, .84, 1)), b = BG[i].map((q, j) => Math.round(lerp(q, BG[i + 1][j], m))); v.style.backgroundColor = `rgb(${b})`;
    N.forEach((q, i) => {
      const u = P - i, come = i ? ez(seg(u, -.16, .08)) : 1, over = i < 2 ? ez(seg(u, .86, 1.08)) : 0, show = come > 0 && over < 1; q.w.style.visibility = show ? 'visible' : 'hidden'; if (!show) return;
      const turn = ez(seg(u, .1, .38)), z = tall ? lerp(.6, 1, turn) : 1, x = tall ? lerp((W - NW * .6) / 2, W * .035, turn) : (W - NW) / 2, y = tall ? H * .5 - NH * z / 2 : H * .53 - NH / 2 + Math.max(0, (H * .24 - (H * .53 - NH / 2)));
      q.w.style.transformOrigin = '0 0'; tf(q.w, `translate(${x}px,${y + (1 - come) * (H - y + 60)}px) scale(${z * (1 - over * .06)}) rotate(${(1 - come) * -7}deg)`); q.w.style.opacity = 1 - over * .9; q.w.style.zIndex = i + 1;
      tf(q.n, `rotateY(${turn * 180}deg) scale(${1 - .06 * Math.sin(Math.PI * turn)})`); PART[q.k](q.p, seg(u, .3, .84), q.tw);
      cap[i].style.opacity = seg(u, .42, .5) * (i < 2 ? 1 - seg(u, .86, .92) : 1);
    });
    cap.forEach((e, i) => { if (P - i < .4 || (i < 2 && P - i > .95)) e.style.opacity = 0; });
  };
  size(); draw(); new ResizeObserver(() => { size(); draw(); }).observe(v); stay(s, v, 3, p => { P = still ? Math.min(2.9, Math.floor(p) + .9) : p * .98; draw(); });
  new IntersectionObserver((L, o) => { if (L.some(e => e.isIntersecting)) { o.disconnect(); v.querySelectorAll('img').forEach(i => { i.loading = 'eager'; }); } }, { rootMargin: '120%' }).observe(s);
});
/* 2. the whole note, and a dive into each hidden thing. Close-ups come from his vector file and lie exactly over the note */
document.querySelectorAll('[data-dive]').forEach(s => {
  const v = s.firstElementChild, c = v.querySelector('canvas'), x = c.getContext('2d'), li = [...v.querySelectorAll('li')], B = li.map(e => e.firstElementChild), A = 1236 / 2800, IT = B.map(b => ({ v: b.dataset.v.split(' ').map(Number), s: +b.dataset.s, d: b.dataset.d.split(' ').map(Number) })), nf = IT.filter(i => !i.s).length, n = IT.length;
  const PT = JSON.parse(s.dataset.patch).map(([src, side, a, b, d, e]) => ({ src, side, a, b, d, e, im: null })); let F = null, K = null, W = 0, H = 0, D = 1, P = 0, asked = false;
  /* stops: whole, front things, whole and turned, back things, both sides */
  const S = [{ w: 0 }, ...IT.slice(0, nf).map(i => ({ c: i.v, i })), { w: 0, turned: 1 }, ...IT.slice(nf).map(i => ({ c: i.v, i, turned: 1 })), { both: 1, turned: 1 }], last = S.length - 1;
  const cam = q => { const fit = Math.min(W * .9, H * .86 / A); if (q.both) { const z = Math.min(W * .9, H * .92 / (A * 2 + .05)); return [.5, .5 * A, z]; } if (!q.c) return [.5, .5 * A, fit]; return [q.c[0], q.c[1] * A, Math.min(W / q.c[2], fit * 6)]; };
  const shadow = document.createElement('canvas'); shadow.width = 300; shadow.height = 150; { const g = shadow.getContext('2d'); g.filter = 'blur(9px)'; g.fillStyle = '#22301f'; g.fillRect(26, 26, 248, 98); }
  const get = async src => createImageBitmap(await (await fetch(src)).blob()), load = async () => { if (asked) return; asked = true; [F, K] = await Promise.all([get(s.dataset.front), get(s.dataset.back)]); draw(); for (const p of PT) { p.im = await get(p.src); draw(); } };
  const note = (im, side, ox, oy, z, th, al, near) => {                                                 // the note at its place on the screen; th = how far it is turned (0..1..0)
    const w = z, h = z * A; if (ox > W || oy > H || ox + w < 0 || oy + h < 0 || !im) return; x.globalAlpha = al;
    if (th < .002) {
      x.globalAlpha = al * .34; x.drawImage(shadow, ox - w * .1, oy - h * .17 + h * .03, w * 1.2, h * 1.4); x.globalAlpha = al; x.imageSmoothingQuality = z * D < 1700 ? 'high' : 'low'; x.drawImage(im, ox, oy, w, h);
      PT.forEach(p => { if (p.side !== side || !p.im || !near[PT.indexOf(p)]) return; x.globalAlpha = al * near[PT.indexOf(p)]; x.drawImage(p.im, ox + p.a * w, oy + p.b * h, (p.d - p.a) * w, (p.e - p.b) * h); }); x.globalAlpha = 1; return;
    }
    const a = th * Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a) * (side ? -1 : 1), M = 64, cx = ox + w / 2, cy = oy + h / 2, X = u => { const q = 1 / (1 + u * sa * .42); return [cx + u * ca * q * w / 2, q]; };   // (turning: thin upright strips, nearer ones taller)
    for (let j = 0; j < M; j++) { const u0 = j / M * 2 - 1, u1 = (j + 1) / M * 2 - 1, [x0, q0] = X(u0), [x1, q1] = X(u1), q = (q0 + q1) / 2; x.drawImage(im, j / M * im.width, 0, im.width / M, im.height, x0, cy - h / 2 * q, x1 - x0 + .7, h * q); } x.globalAlpha = 1;
  };
  const draw = () => {
    if (!W) return; const k = Math.min(last - 1, Math.floor(P)), m = ez(seg(P - k, .16, .84)), a = S[k], b = S[k + 1], ca = cam(a), cb = cam(b); x.setTransform(D, 0, 0, D, 0, 0); x.clearRect(0, 0, W, H);
    const lz = Math.exp(lerp(Math.log(ca[2]), Math.log(cb[2]), m)) * (a.c && b.c ? 1 - .5 * Math.sin(Math.PI * m) : 1), pull = (q, r) => { const z0 = ca[2], z1 = cb[2]; if (Math.abs(z0 - z1) < 1) return lerp(q, r, m); const t = (1 / z0 - 1 / lerp(z0, z1, m)) / (1 / z0 - 1 / z1), zt = Math.exp(lerp(Math.log(z0), Math.log(z1), m)), tz = (1 / z0 - 1 / zt) / (1 / z0 - 1 / z1); return a.c && b.c ? lerp(q, r, m) : lerp(q, r, tz); };
    const cx = pull(ca[0], cb[0]), cy = pull(ca[1], cb[1]), z = lz, near = PT.map(p => { let q = 0; [[a, 1 - m], [b, m]].forEach(([e, w]) => { if (e.i && e.i.s === p.side && e.c[0] > p.a && e.c[0] < p.d && e.c[1] > p.b && e.c[1] < p.e) q = Math.max(q, seg(w, .45, .9)); }); return q; });
    const turning = !a.turned && b.turned ? ez(seg(m, .3, 1)) : a.turned ? 1 : 0, both = b.both ? ez(seg(m, .1, 1)) : 0, ox = W / 2 - cx * z, oy = H / 2 - cy * z, off = both * (A / 2 + .025) * z;
    if (both > 0) note(F, 0, ox, oy - off, z, 0, Math.min(1, both * 3), []);
    if (turning < .5) note(F, 0, ox, oy, z, turning * 2, 1, near); else note(K, 1, ox, oy + off, z, (1 - turning) * 2, 1, near);
    const act = m < .5 ? k : k + 1, it = S[act].i, ring = IT.findIndex(i => i === it); li.forEach((e, i) => { const on = i === ring; if (e.classList.contains('on') !== on) { e.classList.toggle('on', on); if (on) B[i].setAttribute('aria-current', 'true'); else B[i].removeAttribute('aria-current'); } }); s.classList.toggle('all', both > .5);
    if (both > .6) IT.forEach((q, i) => dot(ox + q.d[0] * z, oy + (q.s ? off : -off) + q.d[1] * A * z, i + 1, seg(both, .6 + i * .03, .72 + i * .03)));
  };
  const dot = (X, Y, n, t) => { if (!t) return; const r = Math.max(12, Math.min(16, W * .015)) * ez(t); x.globalAlpha = 1; x.beginPath(); x.arc(X, Y, r, 0, 7); x.fillStyle = '#a3281c'; x.fill(); x.lineWidth = 2; x.strokeStyle = '#fff'; x.stroke(); x.fillStyle = '#fff'; x.font = `500 ${Math.round(r * 1.05)}px "Hanken Grotesk",sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(n, X, Y + 1); };
  const size = () => { D = Math.min(2, devicePixelRatio || 1); const w = c.clientWidth, h = c.clientHeight; if (w === W && h === H) return; W = w; H = h; c.width = W * D; c.height = H * D; draw(); };
  size(); new ResizeObserver(size).observe(c); stay(s, v, last, p => { P = still ? Math.round(p) : p; draw(); });
  B.forEach((b, i) => b.addEventListener('click', () => { const at = S.findIndex(q => q.i === IT[i]), r = s.getBoundingClientRect(); scrollTo({ top: scrollY + r.top - 54 + (r.height - v.clientHeight) * at / last, behavior: still ? 'auto' : 'smooth' }); }));
  new IntersectionObserver((L, o) => { if (L.some(e => e.isIntersecting)) { o.disconnect(); load(); } }, { rootMargin: '150%' }).observe(s);
});
/* 3. the vault: a film drawn frame by frame. Only the frames around you are kept unpacked, so it stays light */
document.querySelectorAll('[data-vault]').forEach(s => {
  const v = s.firstElementChild, c = v.querySelector('canvas'), x = c.getContext('2d'), tx = v.querySelector('.vt'), small = innerWidth <= 760, n = small ? 25 : 48, KEEP = small ? 5 : 7, BL = Array(n).fill(null), BM = new Map(), busy = new Set(); let W = 0, H = 0, at = 0, P = 0, near = false;
  const url = i => `${s.dataset.vault}${small ? 's' : 'w'}${String(i).padStart(2, '0')}.webp`;
  const open = async i => { if (i < 0 || i >= n || BM.has(i) || busy.has(i) || !BL[i]) return; busy.add(i); const b = await createImageBitmap(BL[i]).catch(() => null); busy.delete(i); if (!b) return; if (!near || Math.abs(i - at) > KEEP + 1) { b.close(); return; } BM.set(i, b); if (Math.abs(i - at) < 2.1) draw(); };
  const tidy = () => { for (const [i, b] of BM) if (!near || Math.abs(i - at) > KEEP + 1) { b.close(); BM.delete(i); } if (near) { const k = Math.round(at); for (let d = 0; d <= KEEP; d++) { open(k + d); if (d) open(k - d); } } };
  const put = (b, a) => { const r = Math.max(W / b.width, H / b.height), w = b.width * r, h = b.height * r; x.globalAlpha = a; x.drawImage(b, (W - w) / 2, (H - h) / 2, w, h); };
  const draw = () => { if (!W) return; const i = Math.floor(at), f = at - i, best = [...BM.keys()].sort((a, b) => Math.abs(a - at) - Math.abs(b - at))[0]; if (best === undefined) return; if (BM.has(i)) { put(BM.get(i), 1); if (f > .02 && BM.has(i + 1)) put(BM.get(i + 1), f); } else put(BM.get(best), 1); };
  const size = () => { const D = Math.min(small ? 2 : 1.25, devicePixelRatio || 1); W = c.width = Math.round(c.clientWidth * D); H = c.height = Math.round(c.clientHeight * D); draw(); };
  size(); new ResizeObserver(size).observe(c);
  const load = async () => { const ord = [0, ...Array.from({ length: n }, (_, i) => i).sort((a, b) => (a % 4 ? 1 : 0) - (b % 4 ? 1 : 0) || a - b)]; let j = 0; const go = async () => { while (j < ord.length) { const i = ord[j++]; if (BL[i]) continue; try { BL[i] = await (await fetch(url(i))).blob(); } catch (e) { continue; } if (Math.abs(i - at) <= KEEP) open(i); } }; await Promise.all([go(), go(), go(), go()]); tidy(); };
  stay(s, v, 1, p => { P = still ? +(p > .5) : p; at = P * (n - 1); const t = seg(P, .2, .34); if (!small) { tx.style.opacity = 1 - t; tx.style.transform = `translateX(${-t * 60}px)`; tx.style.visibility = t < 1 ? 'visible' : 'hidden'; } tidy(); draw(); }, n - 1);
  new IntersectionObserver((L, o) => { if (L.some(e => e.isIntersecting)) { o.disconnect(); load(); } }, { rootMargin: '160%' }).observe(s); inView(s, k => { near = k; tidy(); }, '60%');
});
askAim();
}
