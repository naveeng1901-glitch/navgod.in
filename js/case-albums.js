/* (2026-12-28) The Albums case study: a night at a bus stop. Runs after js/case.js and uses its films, so what moves by itself follows the scroll both ways. */
{
const lerp = (a, b, t) => a + (b - a) * t, seg = (v, a, b) => clamp((v - a) / (b - a)), ez = u => u * u * (3 - 2 * u), out = u => 1 - (1 - u) ** 3, wait = ms => new Promise(r => setTimeout(r, ms));
/* the light box: his covers roll through it, laid exactly into the glass, and colour the wet floor */
document.querySelectorAll('[data-stop]').forEach(s => {
  const im = s.querySelector('picture img'), ad = s.querySelector('.ad'), st = ad.firstElementChild, gl = s.querySelector('.gl'), G = [...gl.children], n = G.length, BOX = [[1000, 268.7], [1456.3, 254.8], [1459.6, 710.4], [1001.2, 706.3]], FLOOR = [[966, 776], [1492, 772], [1640, 1030], [846, 1030]];
  const quad = (e, q) => {                                                                                            // (a flat 400 x 400 sheet onto four points)
    const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q, dx1 = x1 - x2, dx2 = x3 - x2, sx = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, sy = y0 - y1 + y2 - y3, d = dx1 * dy2 - dx2 * dy1, g = (sx * dy2 - dx2 * sy) / d, h = (dx1 * sy - sx * dy1) / d, k = 1 / 400;
    e.style.transform = `matrix3d(${(x1 - x0 + g * x1) * k},${(y1 - y0 + g * y1) * k},0,${g * k},${(x3 - x0 + h * x3) * k},${(y3 - y0 + h * y3) * k},0,${h * k},0,0,1,0,${x0},${y0},0,1)`;
  };
  const fit = () => { const w = im.clientWidth, h = im.clientHeight, nw = im.naturalWidth, nh = im.naturalHeight; if (!nw || !w) return; const wide = nw / nh > 1.8, u = nh / 1024, k = Math.max(w / nw, h / nh), [px, py] = getComputedStyle(im).objectPosition.split(' ').map(v => parseFloat(v) / 100), P = ([x, y]) => [(w - nw * k) * px + (x + (wide ? 560 : 0)) * u * k, (h - nh * k) * py + y * u * k]; quad(ad, BOX.map(P)); quad(gl, FLOOR.map(P)); s.classList.add('fit'); };
  im.complete && fit(); im.addEventListener('load', fit); new ResizeObserver(fit).observe(im);
  const HOLD = 760, GO = 820, T = (HOLD + GO) * (n - 1), at = t => { const k = Math.min(n - 2, Math.floor(t / (HOLD + GO))), u = t - k * (HOLD + GO); return t >= T ? n - 1 : k + ez(clamp((u - HOLD) / GO)); }, show = p => { st.style.transform = `translateY(${-p * 400}px)`; G.forEach((g, i) => { g.style.opacity = clamp(1 - Math.abs(p - i)); }); };
  show(still ? n - 1 : 0); let i = n - 1, dir = -1, f = null; if (!still) { f = film({ at: [s.closest('.cover')], T, rate: 1, up: true, on: t => show(at(t)) }); f.where = half(f); }
  ad.addEventListener('click', () => { if (f && f.hold === null) i = Math.round(at(f.t)); if (i + dir < 0 || i + dir > n - 1) dir = -dir; i += dir; if (!f) return show(i); f.hold = f.to = Math.min(T, i * (HOLD + GO)); wakeFilms(); });
});
/* the record player: the record follows the scroll by hand; press a sleeve and it really plays */
document.querySelectorAll('[data-play]').forEach(s => {
  const deck = s.querySelector('.deck'), rec = s.querySelector('.rec'), turn = rec.querySelector('.lab'), lab = turn.firstElementChild, shd = rec.querySelector('.shd'), arm = s.querySelector('.arm img'), B = [...s.querySelectorAll('.slv')], pill = document.querySelector('.now'), IN = 24.5, END = 46; let cur = 0, on = -1, ang = 0, vel = 0, a = 0, to = 0, vis = false, raf = 0, last = 0, au = null, job = 0, y0 = scrollY, rest = 0;
  const tell = v => { if (EMBED) parent.postMessage(v ? 'navgod-song-on' : 'navgod-song-off', '*'); };
  const loop = t => {
    const dt = Math.min(.05, (t - last) / 1000); last = t; if (on >= 0 && au && !au.paused && au.duration) to = lerp(IN, END, au.currentTime / au.duration);
    vel += ((on >= 0 && au && !au.paused ? 200 : 0) - vel) * (1 - Math.exp(-dt * 3.2)); ang = (ang + vel * dt) % 360; a += (to - a) * (1 - Math.exp(-dt * 6)); if (Math.abs(to - a) < .02) a = to; turn.style.transform = `rotate(${ang}deg)`; arm.style.transform = `rotate(${a}deg)`;
    raf = vis && (vel > .5 || a !== to || on >= 0) ? requestAnimationFrame(loop) : 0;
  };
  const wake = () => { if (!raf && vis) { last = performance.now(); raf = requestAnimationFrame(loop); } };
  const fade = (e, v, ms = 500) => new Promise(r => { const v0 = e.volume, t0 = performance.now(), go = () => { const k = Math.min(1, (performance.now() - t0) / ms); e.volume = clamp(v0 + (v - v0) * k); k < 1 ? setTimeout(go, 30) : r(); }; go(); });
  const mark = () => { B.forEach((b, i) => b.setAttribute('aria-pressed', i === on)); pill.hidden = on < 0 || vis; if (on >= 0) pill.lastElementChild.textContent = 'Stop ' + B[on].querySelector('b').textContent; };
  const stop = () => { job++; on = -1; to = rest; if (au) { const e = au; au = null; fade(e, 0).then(() => { e.pause(); e.src = ''; }); } tell(false); mark(); wake(); };
  const fly = (i, back) => { const r = rec.getBoundingClientRect(), q = B[i].querySelector('img').getBoundingClientRect(), t = `translate(${q.left + q.width / 2 - r.left - r.width / 2}px,${q.top + q.height / 2 - r.top - r.height / 2}px) scale(${q.width / r.width * .94})`, L = [{ transform: 'none', opacity: 1 }, { opacity: 1, offset: .8 }, { transform: t, opacity: 0 }], o = { duration: 560, easing: 'cubic-bezier(.45,0,.2,1)', direction: back ? 'reverse' : 'normal', fill: 'both' }; shd.animate([{ opacity: 0 }, { opacity: 1, offset: .3 }, { opacity: 1 }], o); const A = rec.animate(L, o); return A.finished.then(() => { if (back) rec.getAnimations({ subtree: true }).forEach(x => x.cancel()); }); };
  const play = async i => {
    if (on === i) return stop(); if (au) { const e = au; au = null; fade(e, 0, 260).then(() => { e.pause(); e.src = ''; }); } const me = ++job, e = new Audio(B[i].dataset.rec); on = i; mark(); to = 0; wake(); tell(true);
    e.muted = true; let go = false; e.play().then(() => { if (!go) e.pause(); }).catch(() => {});                       // (the press itself allows the sound; it starts when the needle is down)
    if (!still) { await wait(330); if (me !== job) return; if (i !== cur) { await fly(cur, false); if (me !== job) { rec.getAnimations({ subtree: true }).forEach(x => x.cancel()); return; } } }
    if (i !== cur) { lab.src = B[i].querySelector('img').currentSrc || B[i].querySelector('img').src; const c = cur = i; await lab.decode().catch(() => {}); if (!still) await fly(c, true); if (me !== job) return; }
    to = IN; wake(); await wait(still ? 0 : 520); if (me !== job) return; go = true; au = e; e.currentTime = 0; e.muted = false; e.volume = 0; e.addEventListener('ended', () => { if (au === e) stop(); }); e.play().then(() => fade(e, .85, 700)).catch(() => { if (me === job) stop(); }); wake();
  };
  B.forEach((b, i) => b.addEventListener('click', () => play(i))); pill.addEventListener('click', stop); addEventListener('pagehide', () => au?.pause()); document.addEventListener('visibilitychange', () => { if (document.hidden && on >= 0) stop(); });
  inView(deck, v => { vis = v; mark(); wake(); }); if (still) { rest = to = a = IN; arm.style.transform = `rotate(${a}deg)`; return; }
  addEventListener('scroll', () => { const d = scrollY - y0; y0 = scrollY; if (on < 0 && vis) { ang += d * .26; turn.style.transform = `rotate(${ang}deg)`; } }, { passive: true });
  film({ at: [deck], T: 1000, rate: 1.4, where: through, on: t => { rest = IN * ez(clamp(t / 1000 * 1.25 - .25)); if (on < 0) { to = rest; wake(); } } });
});
/* four stops: the rainbow pours, the word stands still while the wheel turns, you fall into the hole, the sun comes up */
document.querySelectorAll('[data-ride]').forEach(s => {
  const v = s.firstElementChild, c = v.querySelector('canvas'), x = c.getContext('2d'), I = {}, bl = v.querySelector('.blind').firstElementChild, tx = v.querySelector('.rt'), rt = v.querySelector('.route'), ps = [...v.querySelectorAll('.rp p')], li = [...v.querySelectorAll('.route li')], bus = v.querySelector('.route>i'), day = document.querySelector('.day-part'); let W = 0, H = 0, D = 1, P = 0, asked = false, SQ = [0, 0, 1];
  const J = Array.from({ length: 60 }, (_, i) => ((Math.sin(i * 91.7) * 4375.5) % 1 + 1) % 1), FX = .668, FY = .455, cv = (w, h, f) => { const k = document.createElement('canvas'); k.width = w; k.height = h; f(k.getContext('2d')); return k; };
  const need = ['ir0', 'ir1', 'be0', 'be1', 'dig', 'sky', 'sun', 'man', 'type'], load = async () => { if (asked) return; asked = true; for (const k of need) { I[k] = await createImageBitmap(await (await fetch(s.dataset[k])).blob()); if (k === 'sky') I.front = cv(600, 600, g => { g.drawImage(I.sky, 0, 0, 600, 600); g.globalCompositeOperation = 'destination-in'; const l = g.createLinearGradient(0, 0, 0, 600); l.addColorStop(.52, '#0000'); l.addColorStop(.62, '#000'); g.fillStyle = l; g.fillRect(0, 0, 600, 600); }); if (k === 'man') I.shade = cv(600, 600, g => { g.drawImage(I.man, 0, 0, 600, 600); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#120402'; g.fillRect(0, 0, 600, 600); }); draw(); } };
  const put = (k, X, Y, S, a = 1) => { if (!I[k] || a <= 0) return; x.globalAlpha = a; x.drawImage(I[k], X, Y, S, S); x.globalAlpha = 1; };
  const SC = [
    (X, Y, S, u) => { put('ir0', X, Y, S); const t = seg(u, .04, .70), n = 150, im = I.ir1; if (!im || !t) return; const x0 = .26, w = (1 - x0) / n, L = .22; for (let j = 0; j < n; j++) { const q = x0 + j * w, k = J[j % 60], p = clamp((t * 1.9 - (1 - q) * .62 - k * .34) / .94); if (!p) continue; const e = p * (1 + L), full = Math.min(1, Math.max(0, e - L)), sx = q * im.width, sw = w * im.width, dx = X + q * S, dw = w * S + .5; if (full) x.drawImage(im, sx, 0, sw, full * im.height, dx, Y, dw, full * S); for (let m = 0; m < 6; m++) { const y0 = Math.max(0, e - L) + m * L / 6, y1 = Math.min(1, y0 + L / 6, e); if (y1 <= y0) break; x.globalAlpha = 1 - (m + .5) / 6; x.drawImage(im, sx, y0 * im.height, sw, (y1 - y0) * im.height, dx, Y + y0 * S, dw, (y1 - y0) * S); } x.globalAlpha = 1; } },
    (X, Y, S, u) => { put('be0', X, Y, S); if (!I.be1) return; x.save(); x.translate(X + S * .5, Y + S * .5); x.rotate((u - .1) * 2.9); x.drawImage(I.be1, -S / 2, -S / 2, S, S); x.restore(); },
    (X, Y, S) => put('dig', X, Y, S),
    (X, Y, S, u) => { const l = ez(seg(u, .06, .56)), up = (1 - out(seg(u, .06, .74))) * .40; put('sky', X, Y, S); x.save(); x.beginPath(); x.rect(X, Y, S, S * .8); x.clip(); put('sun', X, Y + up * S, S); x.restore(); put('front', X, Y, S, 1 - seg(u, .60, .76)); put('man', X, Y, S); put('shade', X, Y, S, 1 - ez(seg(u, .30, .72))); put('type', X, Y, S, seg(u, .62, .76)); if (l < 1) { x.fillStyle = `rgba(0,0,0,${1 - l})`; x.fillRect(X, Y, S, S); } }];
  const draw = () => {
    if (!W) return; const i = Math.min(3, Math.floor(P)), u = P - i, [X, Y, S] = SQ, roll = i < 2 ? ez(seg(u, .82, 1)) : 0, pos = i < 2 ? i + roll : i === 2 ? 2 + (u > .8 ? 1 : 0) : 3; x.setTransform(D, 0, 0, D, 0, 0);
    const dawn = i === 3 ? ez(seg(u, .2, .8)) : 0; x.fillStyle = `rgb(${[[10, 142], [12, 31], [18, 10]].map(([a, b]) => Math.round(lerp(i === 3 || (i === 2 && u > .6) ? 0 : a, b, dawn)))})`; x.fillRect(0, 0, W, H);
    if (i === 2 && u > .16) {                                                                              // falling: the square opens to the whole screen while the hole comes nearer
      const e = seg(u, .16, .86), z = Math.exp(lerp(0, Math.log(46), e ** 1.25)), o = ez(seg(u, .26, .60)), l = lerp(X, 0, o), t = lerp(Y, 0, o), r = lerp(X + S, W, o), b = lerp(Y + S, H, o), m = 1 - 1 / z, cx = lerp(X + FX * S, W / 2, m * o), cy = lerp(Y + FY * S, H / 2, m * o), Z = S * z;
      x.save(); x.beginPath(); x.rect(l, t, r - l, b - t); x.clip(); x.fillStyle = '#000'; x.fillRect(l, t, r - l, b - t); const im = I.dig; if (im) { const L = cx - FX * Z, Q = cy - FY * Z, k = im.width / Z, a0 = Math.max(0, (l - L) * k), b0 = Math.max(0, (t - Q) * k), a1 = Math.min(im.width, (r - L) * k), b1 = Math.min(im.height, (b - Q) * k); if (a1 > a0 && b1 > b0) x.drawImage(im, a0, b0, a1 - a0, b1 - b0, L + a0 / k, Q + b0 / k, (a1 - a0) / k, (b1 - b0) / k); }
      x.fillStyle = `rgba(0,0,0,${ez(seg(u, .66, .9))})`; x.fillRect(l, t, r - l, b - t); x.restore();
    } else {
      const f = Math.max(5, S * .013), al = i === 3 ? seg(u, .02, .2) : 1; x.globalAlpha = al; x.fillStyle = i === 3 ? '#1c0a05' : '#1d212b'; x.fillRect(X - f, Y - f, S + 2 * f, S + 2 * f); x.globalAlpha = 1; x.save(); x.beginPath(); x.rect(X, Y, S, S); x.clip(); x.fillStyle = '#000'; x.fillRect(X, Y, S, S); SC[i](X, Y - roll * (S + f), S, u); if (roll) SC[i + 1](X, Y + (1 - roll) * (S + f), S, u - 1); x.restore();
    }
    bl.style.transform = `translateY(${-pos * 1.3}em)`; rt.style.opacity = i === 2 ? 1 - seg(u, .22, .34) : i === 3 ? seg(u, .06, .2) : 1; tx.style.opacity = i === 2 ? 1 - seg(u, .20, .32) : i === 3 ? seg(u, .06, .2) : 1; const near = Math.round(pos); ps.forEach((p, k) => { p.style.opacity = clamp(1 - Math.abs(pos - k) * 2.2); }); li.forEach((e, k) => e.classList.toggle('on', k === near)); bus.style.left = `calc(${(i === 2 ? 2 + ez(seg(u, .3, 1)) : pos) * 25}% - 1px)`;
  };
  const size = () => { const w = v.clientWidth, h = v.clientHeight; if (w === W && h === H) return; W = w; H = h; D = Math.min(W < 761 ? 2 : 1.25, devicePixelRatio || 1); c.width = W * D; c.height = H * D; const m = tx.offsetLeft; if (W < 761) { const S = Math.min(W - 2 * m, H * .56); SQ = [(W - S) / 2, H * .045, S]; } else { const S = Math.min(H * .84, W * .47); SQ = [W - m - S, (H - S) / 2, S]; } draw(); };
  size(); new ResizeObserver(size).observe(v);
  const where = r => clamp((54 - r[0]) / (r[1] - r[0] - v.clientHeight)) * 3.94; if (still) { const f = () => { const r = s.getBoundingClientRect(); P = Math.floor(where([r.top, r.bottom])) + (where([r.top, r.bottom]) >= 2 && where([r.top, r.bottom]) < 3 ? .1 : .76); draw(); }; addEventListener('scroll', f, { passive: true }); f(); } else film({ at: [s], T: 4000, rate: 9, where: r => where(r) / 4, on: t => { P = t / 1000; draw(); } });
  li.forEach((e, k) => e.firstElementChild.addEventListener('click', () => { const r = s.getBoundingClientRect(); scrollTo({ top: scrollY + r.top - 54 + (r.height - v.clientHeight) * (k + [.74, .4, .08, .8][k]) / 3.94, behavior: still ? 'auto' : 'smooth' }); }));
  new IntersectionObserver((L, o) => { if (L.some(e => e.isIntersecting)) { o.disconnect(); load(); } }, { rootMargin: '160%' }).observe(s);
  const light = () => document.body.classList.toggle('day', day.getBoundingClientRect().top <= 54); addEventListener('scroll', light, { passive: true }); light();
});
/* one cover, pulled apart into its four sheets, standing in a row */
document.querySelectorAll('[data-apart]').forEach(b => {
  const st = b.querySelector('.as'), H = [...b.querySelectorAll('.sh')], L = [...b.querySelectorAll('li')]; let q = 0;
  const draw = () => { const e = ez(q), g = st.offsetWidth * .70 * e; st.style.transform = `rotateY(${e * 50}deg)`; H.forEach((h, i) => { h.style.transform = `translateZ(${(i - 1.5) * g + i * .5}px)`; h.style.setProperty('--e', e); }); L.forEach((l, i) => { l.style.opacity = seg(q, .5 + i * .06, .8 + i * .06); }); };
  if (still) { q = 1; draw(); } else film({ at: [b], T: 1100, rate: 1, where: through, on: t => { q = t / 1100; draw(); } }); draw(); new ResizeObserver(draw).observe(b);
});
askAim();
}
