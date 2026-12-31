/* (2026-12-29) One big scene for each of the five packages, wound by the scroll like everything else on these pages (tools in case.js).
   Altura: the mountain comes down on the cup. Kazaar: rain becomes the rhino, the rhino becomes the bottle. Eleftheria: the box is shared out. Misty: you hold the match. Playable: a flat sheet folds itself, and boxes that swing. */
{
const D = 'assets/case/_draw/', f2 = i => String(i).padStart(2, '0'), small = innerWidth < 800, TAU = Math.PI * 2;
const pic = src => { const i = new Image(); i.src = src; return i; }, turnOn = (L, k) => L.forEach((e, i) => e.classList.toggle('on', i === k));
/* a canvas as large as its box; draw() again when the size changes */
const sheet = (c, draw, max = 1.5) => { const g = { x: c.getContext('2d'), w: 0, h: 0 }; new ResizeObserver(() => { const k = Math.min(max, devicePixelRatio || 1); g.w = c.clientWidth; g.h = c.clientHeight; c.width = g.w * k; c.height = g.h * k; g.x.setTransform(k, 0, 0, k, 0, 0); if (g.w) draw(); }).observe(c); return g; };
/* ---------- Altura */
$$('[data-steep]').forEach(s => {
  const v = s.firstElementChild, d = reel(v.querySelector('canvas'), i => `${D}altura/${small ? 's' : ''}${f2(i)}.webp`, 55, f => f > 34), cap = $$('.words h2', v), bt = $$('.pick button', v), al = $$('.other', v); let own = 0;
  const show = (k, end) => { al.forEach((e, i) => { if (end && !e.src) e.src = e.dataset.src.replace('*', small ? 's' : ''); e.classList.toggle('on', end && k === i + 1); }); bt.forEach((e, i) => e.setAttribute('aria-pressed', i === k)); };
  bt.forEach((b, i) => b.addEventListener('click', () => { own = i; show(own, true); }));
  pin(s, v, 10, p => { const t = seg(p, .3, 8.2) * 39; d(t < 2 ? t : t < 17 ? 2 * t - 2 : t + 15);   /* (twice as many pictures while the bag drops) */ turnOn(cap, p < 3.4 ? 0 : p < 6.2 ? 1 : 2); const end = p > 8.1; if (!end) own = 0; v.classList.toggle('end', end); show(own, end); });
});
/* ---------- Kazaar */
$$('[data-rain]').forEach(s => {
  const v = s.firstElementChild, bc = v.querySelector('.bt'), d = reel(bc, i => `${D}kazaar/${small ? 's' : ''}${f2(i)}.webp`, 36), cap = $$('.words h2', v); let P = 0, L = null, bits = null, raf = 0, seen = false, t0 = 0;
  const g = sheet(v.querySelector('.rl'), () => draw(performance.now()));
  near(s, () => { const j = document.createElement('script'); j.src = 'js/rhino-lines.js'; j.onload = () => { L = RHINO; const B = []; let sd = 9; const r = () => (sd = sd * 16807 % 2147483647) / 2147483647;
    bits = L.s.map(([x, y, a, len, ps]) => ({ x, y, len, a: a > Math.PI / 2 ? a - Math.PI : a, ps, w: r(), dx: (r() - .5) * 1.5, dy: -.25 - r() * 1.5, z: .5 + r() * .8 })); wake(); }; document.head.append(j); });
  /* the label on the round bottle, as the camera sees it: part of the picture's height (from kazaar_turn.py) */
  const BOT = { cx: .62, top: 0, k: 1 / 37.62 }, onBottle = (X, Y) => { const u = L.box[0] + (L.box[2] - L.box[0]) * X / 1000, th = (u - .19763) * TAU, z = 18 - 15 * (L.box[1] + (L.box[3] - L.box[1]) * Y / L.h); const f = 78 / (78 - 3.75 * Math.cos(th)); return [3.75 * Math.sin(th) * f, (14.4 - z) * f, Math.cos(th)]; };
  const draw = now => {
    const { x, w, h } = g; if (!w) return; x.clearRect(0, 0, w, h); if (!bits) return;
    const H0 = Math.min(h * .86, w * .95), S = H0 / L.h, tall = w / h < 1, X0 = tall ? w * .5 - 520 * S : w * .60 - 480 * S, Y0 = tall ? h * .04 : h * .07, q = ez(seg(P, 5.1, 7)), out = 1 - seg(P, 6.55, 7.1);
    const ph = Math.max(h, w * 9 / 16), u = ph * BOT.k, cx = tall ? w * .5 : w / 2 + (BOT.cx - .5) * ph * 16 / 9, cy = h / 2;
    if (g.op !== w + '/' + h) { g.op = w + '/' + h; const iw = h * 16 / 9; bc.style.objectPosition = !small && tall ? `${((.62 - .5 * w / iw) / (1 - w / iw) * 100).toFixed(1)}% 50%` : ''; }
    x.fillStyle = '#f2efe7';
    if (out > 0) for (const b of bits) {
      const e = ez(seg(P, .35 + b.w * 2.6, 2.5 + b.w * 2.6)), k = 1 - e; let tx = X0 + b.x * S, ty = Y0 + b.y * S, sx = S / 10, sy = S / 10;
      if (q > 0) { const [a, c, cs] = onBottle(b.x, b.y); tx = lerp(tx, cx + a * u, q); ty = lerp(ty, cy + c * u, q); const lx = 3.75 * TAU * (L.box[2] - L.box[0]) / 1000 * u * Math.max(.2, cs), ly = 15 * (L.box[3] - L.box[1]) / L.h * u; sx = lerp(S, lx, q) / 10; sy = lerp(S, ly, q) / 10; }
      const fall = P < 5 ? (now / 1000 * (.75 + b.z * .5) + b.w * 9) % 1.35 - .2 : 0, rx = (b.w * 7.13 % 1) * w * 1.1 - w * .05, ry = fall * h * 1.05, px = lerp(rx, tx, e), py = lerp(ry, ty, e), rot = k * (Math.PI / 2 - b.a + .07), c = Math.cos(rot), n = Math.sin(rot);
      const thin = lerp(1, .32, k), long = lerp(1, 1.25, k); x.globalAlpha = out * lerp(.55 * b.z + .1, 1, e); x.save(); x.translate(px, py); x.rotate(rot); if (k > .001) { x.rotate(b.a); x.scale(long, thin); x.rotate(-b.a); } x.scale(sx, sy); x.beginPath(); for (const p of b.ps) { x.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]); x.closePath(); } x.fill('evenodd'); x.restore();
    }
    const am = P < 5 ? .34 : .34 - .14 * seg(P, 5, 7); x.globalAlpha = am; x.strokeStyle = '#cfe0ea'; x.lineWidth = 1; x.beginPath(); for (let i = 0; i < (tall ? 46 : 110); i++) { const a = i * .618034 % 1, z = .5 + i * .414 % .5, y = ((still ? .4 : now / 1000 * (1.1 + z)) + i * .377) % 1.2 - .1, X = a * w; x.moveTo(X, y * h); x.lineTo(X - 1.5 * z, y * h + 46 * z); } x.stroke(); x.globalAlpha = 1;
  };
  const loop = now => { draw(now); raf = seen && !still && now ? requestAnimationFrame(loop) : 0; }, wake = () => { if (seen && !raf) raf = requestAnimationFrame(loop); }; new IntersectionObserver(E => { seen = E[0].isIntersecting; wake(); }).observe(s);
  pin(s, v, 12, p => { P = p; bc.style.opacity = seg(p, 5.6, 7); const t = seg(p, 7.5, 11.4) * 36; d(t >= 35.99 ? 0 : t); turnOn(cap, p < 2 ? 0 : p < 5.3 ? 1 : p < 8 ? 2 : p < 9.9 ? 3 : p < 11.2 ? 4 : 5); if (!raf) draw(performance.now()); });
});
/* ---------- Eleftheria: the table is measured in centimetres; the hexagon stands in the middle of it */
$$('[data-share]').forEach(s => {
  const v = s.firstElementChild, tb = v.querySelector('.tb'), G = n => $$('.' + n, v), pl = G('pl'), sl = G('sl'), sh = G('sh'), wd = G('wd'), st = v.querySelector('.st'), w1 = v.querySelector('.words'); let P = 0, W = 0, H = 0;
  const set = p => {
    P = p; if (!W) return; const tall = W / H < 1, PLACE = tall ? [[0, -31], [13.4, -12.5], [13.4, 11], [0, 29.5], [-13.4, 11], [-13.4, -12.5]] : [[0, -19.6], [31, -10.2], [31, 10.2], [0, 19.6], [-31, 10.2], [-31, -10.2]];
    const U = tall ? Math.min(W / 44.6, H / 84) : Math.min(H / 62, W / 84), Z = lerp(tall ? W * .86 / (16 * U) : Math.min(H * .66, W * .5) / (16 * U), 1, ez(seg(p, 1.5, 3.9))), off = tall ? 0 : W * .16 * (1 - ez(seg(p, 1.5, 3.6)));
    tb.style.transform = `translate(${W / 2 + off}px,${H / 2}px) scale(${U * Z / 10})`;                                                        // (drawn at 10 px per cm)
    pl.forEach((e, i) => { const [x, y] = PLACE[i], u = 1 - ez(seg(p, 1.7 + i * .22, 3.7 + i * .22)); e.style.transform = `translate(${x * 10 * (1 + u * 1.5)}px,${y * 10 * (1 + u * 1.5)}px)`; });
    sl.forEach((e, i) => {
      const a = 4.1 + i * .82, m = ez(seg(p, a + .12, a + 1)), up = Math.sin(Math.PI * seg(p, a, a + 1.12)), an = (90 - 60 * i) * Math.PI / 180, [x, y] = PLACE[i], dx = (x - (tall ? 2.6 : 3.4) - 4.62 * Math.cos(an)) * m, dy = (y + 4.62 * Math.sin(an)) * m, k = 1 + .10 * up;
      e.style.transform = `translate(${dx * 10}px,${dy * 10 - up * 9}px) scale(${k})`; sh[i].style.transform = `translate(${dx * 10 + up * 16}px,${dy * 10 + up * 20}px) scale(${1 + .04 * up})`; sh[i].style.opacity = 1 - .45 * up; e.style.zIndex = up > .01 ? 9 : 4; wd[i].classList.toggle('on', p > a + .85);
    });
    const l = Math.sin(Math.PI * .5 * seg(p, .5, 1.5)) - ez(seg(p, 8.9, 9.9)); st.style.transform = `translateY(${-l * 16}px) scale(${1 + l * .09}) rotate(${l * 5}deg)`; st.style.filter = `drop-shadow(${l * 9}px ${l * 13}px ${2 + l * 6}px rgba(70,44,6,${.34 - .1 * l}))`;
    w1.style.opacity = 1 - seg(p, 1.3, 2.1);
    wd.forEach((e, i) => { const [x, y] = PLACE[i], k = U; e.style.transform = tall ? `translate(${W / 2 + x * k}px,${H / 2 + (y + 9.3) * k}px) translate(-50%,0)` : `translate(${W / 2 + (x + (i > 3 ? -10 : 10)) * k}px,${H / 2 + y * k}px) translate(${i > 3 ? '-100%' : '0'},-50%)`; });
  };
  new ResizeObserver(() => { W = v.clientWidth; H = v.clientHeight; set(P); }).observe(v); pin(s, v, 10.6, set);
});
/* ---------- Misty: a dark wall of labels, one match. The match follows the scroll until you take it. */
$$('[data-strike]').forEach(s => {
  const v = s.firstElementChild, cap = $$('.words h2', v); let P = 0, seen = false, raf = 0, own = null, fx = 0, fy = 0, lit = 0, im = null, t0 = 0, last = 0;
  const g = sheet(v.querySelector('canvas'), () => draw(performance.now()), 1.25), light = document.createElement('canvas'); light.width = light.height = 256; { const x = light.getContext('2d'), r = x.createRadialGradient(128, 128, 0, 128, 128, 128); [[0, '#fff4e4'], [.14, '#ffe6c8'], [.34, '#e6ac86'], [.56, '#935747'], [.78, '#351a1a'], [1, '#000']].forEach(([a, c]) => r.addColorStop(a, c)); x.fillStyle = r; x.fillRect(0, 0, 256, 256); }
  near(s, () => { const L = { wall: pic(`${D}mi_wall${small ? '_s' : ''}.webp`), hand: pic(D + 'mi_hand.webp'), flame: pic(D + 'mi_flame.webp'), neon: pic(D + 'mi_wall_neon.webp'), strip: pic(D + 'mi_strip.webp') }; Promise.all(Object.values(L).map(i => i.decode())).then(() => { im = L; wake(); draw(performance.now()); }); });
  const draw = now => {
    const { x, w, h } = g; if (!w || !im) return; const dt = Math.min(60, now - (last || now)); last = now; const tall = w / h < 1, bw = tall ? w * .42 : Math.max(230, w * .168), bh = bw * 389 / 560, gx = bw * .085, sh = Math.max(w * 270 / 2600, h * .13), base = h - sh, strip = () => { const n = sh * 2600 / 270; x.drawImage(im.strip, w - n, base, n, sh); };
    /* where the match is: along the strip, up, then round the wall */
    const a = seg(P, .2, 1.7), up = ez(seg(P, 1.7, 2.7)), go = seg(P, 2.7, 6), sy = base + sh * .36, ax = lerp(w * .16, w * .80, ez(a)), path = [w * (.5 + .30 * Math.cos(2.2 + go * TAU * .92)), h * (.40 - .20 * Math.sin(1 + go * TAU * 1.05))];
    let tx = lerp(ax, path[0], up), ty = lerp(sy, path[1], up); if (own && P > 1.9 && P < 6.3) { tx = own[0]; ty = own[1]; } const k = still || !fx ? 1 : 1 - Math.pow(.86, dt / 16), jump = a < 1 || !fx; fx = jump ? tx : lerp(fx, tx, k); fy = jump ? ty : lerp(fy, ty, k);
    const on = seg(P, 1.32, 1.62) * (1 - seg(P, 6.25, 6.6)), T = now / 1000, fl = still ? 1 : 1 + .035 * Math.sin(T * 11.3) + .03 * Math.sin(T * 17.9 + 1) + .02 * Math.sin(T * 31), burst = on > 0 && on < 1 && P < 2 ? Math.sin(Math.PI * on) : 0, R = (tall ? h * .48 : Math.max(w * .41, h * .72)) * on * fl * (1 + burst * .35), hs = Math.min(1, h / 940) * (tall ? .62 : 1), px = fx, py = fy - 34 * hs * on;
    x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.fillStyle = '#2b1c22'; x.fillRect(0, 0, w, h);
    if (on > .01) {
      const cols = Math.ceil(w / (bw + gx)) + 2, rows = Math.ceil(base / (bh + gx)) + 1, top = (base - rows * (bh + gx)) * .5; const R2 = R * 1.05;
      for (let q = 0; q < 2; q++) for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const X = (i - (j % 2 ? 1 : .5)) * (bw + gx), Y = top + j * (bh + gx), cx = X + bw / 2, cy = Y + bh / 2, dx = cx - px, dy = cy - py; if (Math.hypot(Math.max(0, Math.abs(dx) - bw / 2), Math.max(0, Math.abs(dy) - bh / 2)) > R2) continue;
        if (!q) { x.fillStyle = '#070305'; x.globalAlpha = .85; x.fillRect(X + dx * .055, Y + dy * .055 + 5, bw, bh); x.globalAlpha = 1; continue; }
        const n = (i * 7 + j * 11 + (j * i % 3)) % 20, e = im.wall.naturalWidth / 5, f = im.wall.naturalHeight / 4; x.drawImage(im.wall, n % 5 * e + 1, (n / 5 | 0) * f + 1, e - 2, f - 2, X, Y, bw, bh); x.fillStyle = '#ffffff22'; if (dy > 0) x.fillRect(X, Y, bw, 1.5); else x.fillRect(X, Y + bh - 1.5, bw, 1.5);
      }
    }
    /* the striking strip at the bottom */
    strip();
    x.globalCompositeOperation = 'multiply'; const am = .10 + .05 * (1 - on); x.fillStyle = '#000';
    if (R > 4) { x.drawImage(light, px - R, py - R, R * 2, R * 2); x.fillRect(0, 0, w, Math.max(0, py - R)); x.fillRect(0, py + R, w, h); x.fillRect(0, py - R, Math.max(0, px - R), R * 2); x.fillRect(px + R, py - R, w, R * 2); } else x.fillRect(0, 0, w, h);
    x.globalCompositeOperation = 'lighter'; const glow = .15 * on + .95 * seg(P, 6.5, 7.6); if (glow > .01) { const cols = Math.ceil(w / (bw + gx)) + 2, rows = Math.ceil(base / (bh + gx)) + 1, top = (base - rows * (bh + gx)) * .5, e = im.neon.naturalWidth / 5, f = im.neon.naturalHeight / 4; x.globalAlpha = glow; x.save(); x.beginPath(); x.rect(0, 0, w, base); x.clip(); for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const n = (i * 7 + j * 11 + (j * i % 3)) % 20; x.drawImage(im.neon, n % 5 * e + 1, (n / 5 | 0) * f + 1, e - 2, f - 2, (i - (j % 2 ? 1 : .5)) * (bw + gx), top + j * (bh + gx), bw, bh); } x.restore(); x.globalAlpha = 1; }
    if (on < 1) { x.globalAlpha = .55 * (1 - on) * (1 - .5 * seg(P, 6.5, 7.6)); strip(); x.globalAlpha = 1; }
    if (P < 1.7 && a > .03 && a < 1) { x.strokeStyle = '#ffb35e'; for (let i = 0; i < 16; i++) { const z = (i * .618 + a * 9) % 1; x.globalAlpha = (1 - z) * Math.min(1, a * 3); x.beginPath(); const X = fx - z * 70 - 4, Y = fy - z * (26 * Math.sin(i * 2.4)) - 3; x.moveTo(X, Y); x.lineTo(X + 7, Y + 1.5 * Math.sin(i)); x.stroke(); } x.globalAlpha = 1; }
    /* the hand */
    x.globalCompositeOperation = 'source-over'; const gone = seg(P, 6.6, 7.3), Hx = fx - 112 * hs + gone * w * .35, Hy = fy - 122 * hs + gone * h * .5; x.save(); x.globalAlpha = .34 + .66 * on; x.filter = 'none'; x.drawImage(im.hand, Hx, Hy, 676 * hs, 694 * hs); x.restore();
    x.globalCompositeOperation = 'lighter';
    if (on > .02) { const e = 440 * hs * (.32 + .22 * burst) * Math.sqrt(on), fw = e * (1 + .05 * Math.sin(T * 13)), fh = e * (1.02 + .06 * Math.sin(T * 9.1)) * fl, sk = still ? 0 : Math.max(-.35, Math.min(.35, (tx - fx) / 260)) + .03 * Math.sin(T * 7); x.save(); x.translate(fx - 2, fy + 5 * hs); x.transform(1, 0, sk, 1, 0, 0); x.drawImage(im.flame, 40, 0, 140, 214, -fw * .53 * .636, -fh * .97, fw * .636, fh * .97); x.restore(); x.globalAlpha = .20 * on; x.drawImage(light, px - 130 * hs, py - 140 * hs, 260 * hs, 260 * hs); }
    const sm = seg(P, 6.3, 6.6) * (1 - seg(P, 7.3, 8)); if (sm > 0) { x.strokeStyle = '#cfc4c8'; for (let j = 0; j < 3; j++) { x.globalAlpha = sm * .10; x.lineWidth = 3 + j * 5; x.beginPath(); for (let i = 0; i <= 24; i++) { const u = i / 24, X = Hx + 112 * hs + Math.sin(u * 6 + T * 1.6 + j) * 16 * u * (1 + u), Y = Hy + 116 * hs - u * h * .34; i ? x.lineTo(X, Y) : x.moveTo(X, Y); } x.stroke(); } }
    x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
  };
  const loop = now => { draw(now); raf = seen && !still ? requestAnimationFrame(loop) : 0; }, wake = () => { if (seen && !raf && im) { last = 0; raf = requestAnimationFrame(loop); } }; new IntersectionObserver(E => { seen = E[0].isIntersecting; if (!seen) own = null; wake(); }).observe(s);
  const take = e => { const r = v.getBoundingClientRect(); own = [e.clientX - r.left, e.clientY - r.top]; if (still) draw(performance.now()); }; v.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || e.buttons) take(e); }); v.addEventListener('pointerdown', take); v.addEventListener('pointerleave', () => { own = null; });
  pin(s, v, 8, p => { P = p; turnOn(cap, p < 1.5 ? 0 : p < 6.3 ? 1 : 2); if (!raf) draw(performance.now()); });
});
/* ---------- Playable: the sheet folds; then the boxes hang on a bar and swing when you push them, or when the page moves */
$$('[data-fold]').forEach(s => { const v = s.firstElementChild, d = reel(v.querySelector('canvas'), i => `${D}playable/${small ? 's' : ''}${f2(i)}.webp`, 48, false), cap = $$('.words h2', v); pin(s, v, 10, p => { d(seg(p, .2, 9.6) * 47); turnOn(cap, p < 2.2 ? 0 : p < 7 ? 1 : 2); }); });
$$('[data-rail]').forEach(s => {
  const B = $$('button', s).map((e, i) => ({ e, a: 0, v: 0, L: 1 + i % 3 * .12 })); let raf = 0, seen = false, last = 0, sy = scrollY, px = null, pt = 0;
  const step = now => { const dt = Math.min(.033, (now - last) / 1000 || .016); last = now; let live = false; B.forEach((b, i) => { for (let k = 0; k < 2; k++) { b.v += (-21 / b.L * Math.sin(b.a) - b.v * .8) * dt / 2; b.a += b.v * dt / 2; } if (Math.abs(b.a) + Math.abs(b.v) > .0015) live = true; else b.a = b.v = 0; });
    B.forEach(b => { b.e.style.transform = `rotate(${(-b.a * 57.3).toFixed(2)}deg)`; }); raf = live && seen ? requestAnimationFrame(step) : 0; };
  const push = (b, f) => { b.v = Math.max(-1.25, Math.min(1.25, b.v + f)); if (!raf && !still) { last = performance.now(); raf = requestAnimationFrame(step); } };
  s.addEventListener('pointermove', e => { const n = performance.now(); if (px !== null && n - pt < 90) { const vx = (e.clientX - px) / Math.max(8, n - pt); B.forEach(b => { const r = b.e.getBoundingClientRect(); if (e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom) push(b, vx * .16); }); } px = e.clientX; pt = n; }); s.addEventListener('pointerleave', () => { px = null; });
  B.forEach((b, i) => b.e.addEventListener('click', () => { push(b, b.a > 0 ? -1.2 : 1.2); [B[i - 1], B[i + 1]].forEach((q, k) => q && setTimeout(() => push(q, b.v >= 0 ? .75 : -.75), 190)); }));
  addEventListener('scroll', () => { const d = scrollY - sy; sy = scrollY; if (seen && Math.abs(d) < 400) B.forEach((b, i) => push(b, d * .0014 * (i % 2 ? .8 : 1))); }, { passive: true });
  new IntersectionObserver(E => { seen = E[0].isIntersecting; }).observe(s);
});
}
