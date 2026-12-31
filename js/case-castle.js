/* (2026-12-29) The Castle. The brief is a page in a book and the castle stands up out of it; twenty shapes land one after the other and grow into the real one; you move the sun. */
{
const T = 'assets/case/_draw/castle/', f2 = i => String(i).padStart(2, '0'), small = innerWidth < 800;
/* 1. the pop-up book */
$$('[data-book]').forEach(s => { const v = s.firstElementChild, d = reel(v.querySelector('canvas'), i => `${T}book/${small ? 's' : ''}${f2(i)}.webp`, 30, false); const c = v.querySelector('canvas'); pin(s, v, 10, p => { d(seg(p, .6, 8.6) * 29); c.style.objectPosition = v.clientWidth < v.clientHeight ? `${lerp(small ? 0 : 7, small ? 81 : 65, ez(seg(p, .4, 4.6)))}% 50%` : ''; }); });
/* 2. twenty shapes, then details, then stone, then evening */
$$('[data-build]').forEach(s => {
  const v = s.firstElementChild, d = reel(v.querySelector('canvas'), i => `${T}build/${f2(i)}.webp`, 60, false), im = $$('.st img', v), tx = $$('.tx > div', v), num = $$('.tally b', v), bar = v.querySelector('.scan');
  const LAND = i => (i * 50 / 19 + 6.5) / 59, G = [[0, 1], [1, 3], [4, 8], [12, 8]];                                                                 // when each of the twenty has landed; wall, halls, towers, roofs
  const wipe = (e, u) => { e.style.clipPath = `inset(${(1 - u) * 100}% 0 0 0)`; e.style.visibility = u > 0 ? 'visible' : 'hidden'; };
  const on = p => {
    const b = seg(p, .1, 4.6); d(b * 59); G.forEach(([a, n], k) => { let c = 0; for (let i = a; i < a + n; i++) if (b >= LAND(i) - 1e-4) c++; num[k].textContent = c; num[k].parentNode.classList.toggle('on', c > 0); });
    const u1 = ez(seg(p, 5.1, 6.4)), u2 = ez(seg(p, 7, 8.3)), u3 = ez(seg(p, 8.9, 9.7)); wipe(im[0], u1); wipe(im[1], u2); im[2].style.opacity = u3; im[2].style.visibility = u3 ? 'visible' : 'hidden'; v.querySelector('canvas').style.visibility = u1 < 1 ? 'visible' : 'hidden';
    const w = u1 > 0 && u1 < 1 ? u1 : u2 > 0 && u2 < 1 ? u2 : -1; bar.style.opacity = w < 0 ? 0 : 1; bar.style.top = (1 - Math.max(0, w)) * 100 + '%';
    const k = p < 5 ? 0 : p < 6.9 ? 1 : p < 8.8 ? 2 : 3; tx.forEach((e, i) => e.classList.toggle('on', i === k)); v.dataset.k = k; v.style.setProperty('--day', u2.toFixed(3)); v.style.setProperty('--night', u3.toFixed(3));
  }; pin(s, v, 10, on);
});
/* 3. the shutters: they open while you scroll, and when you press them */
$$('[data-shut] button').forEach(b => b.addEventListener('click', () => b.classList.toggle('shut')));
/* 4. the sun: it follows the scroll until you take it */
$$('[data-sun]').forEach(s => {
  const c = s.querySelector('canvas'), N = 36, d = reel(c, i => `${T}sun/${small ? 's' : ''}${f2(i)}.webp`, N), r = s.querySelector('input'), h = s.querySelector('.orb'), arc = s.querySelector('svg path'), lab = s.querySelector('output'), NM = [[.09, 'Dawn'], [.3, 'Morning'], [.52, 'Noon'], [.68, 'Afternoon'], [.82, 'Evening'], [2, 'Night']]; let L = arc.getTotalLength(), at = 0, held = false;
  const set = t => { at = t; d(t * (N - 1)); const u = t < .84 ? t / .84 : (t - .84) / .16 * .5, q = arc.getPointAtLength(u * L); h.style.left = q.x / 10 + '%'; h.style.top = q.y / 2 + '%'; const n = seg(t, .82, .87); h.style.setProperty('--n', n); s.style.setProperty('--dusk', seg(t, .6, .85)); lab.textContent = NM.find(e => t < e[0])[1]; r.value = Math.round(t * 1000); r.setAttribute('aria-valuetext', lab.textContent); };
  const f = still ? null : film({ at: [s.parentNode], T: 1000, where: q => clamp((54 - q[0]) / (q[1] - q[0] - s.clientHeight)), rate: 3, on: t => { if (!held) set(t / 1000); } });
  const hold = t => { held = true; if (f) f.hold = f.to = f.t = t * 1000; set(t); }; if (f) f.end = () => {}; new IntersectionObserver(L_ => { if (!L_[0].isIntersecting) held = false; }).observe(s);
  let x0 = null, t0 = 0; s.addEventListener('pointerdown', e => { if (e.target === r && e.pointerType === 'mouse' && e.button) return; x0 = e.clientX; t0 = at; s.setPointerCapture(e.pointerId); s.classList.add('grab'); }); s.addEventListener('pointermove', e => { if (x0 !== null && Math.abs(e.clientX - x0) > 2) hold(clamp(t0 + (e.clientX - x0) / s.clientWidth * 1.15)); });
  ['pointerup', 'pointercancel'].forEach(n => s.addEventListener(n, () => { x0 = null; s.classList.remove('grab'); })); r.addEventListener('input', () => hold(r.value / 1000)); set(still ? .78 : 0);
});
}
