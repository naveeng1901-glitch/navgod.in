/* (2026-12-29) the ending, his pick "the eye closes": out of CenterPiece in one move, up over the Rotunda; the eye blinks once and
   the lights go off room by room, from the far wall to the door, in walking order, the Rotunda last; the eye narrows to the Rotunda, the butterflies settle on it as lashes, it shuts, and they fly up and write navgod.
   Last page (his pick, "torch"): the lights stay off and your hand is a torch; his works stand on stone ledges behind the word (js/torch-room.js).
   The museum itself is drawn by world.js (closingCredits); here are the lids, the butterflies and the last page. */
import { createLids, onLid } from './eyelids.js';
import { createSwarm } from './swarmword.js';
import { LINKS, ICON } from './contact.js';
const S = (a, b, t) => { const k = Math.max(0, Math.min(1, (t - a) / (b - a))); return k * k * (3 - 2 * k); }, L = (a, b, t) => a + (b - a) * t;
/* seconds. OFF: when room i (0-5, walking order) starts to go dark, and how long it takes. Nothing covers the picture while they do. */
export const OFF = { at: i => 5.75 + i * .66, dur: .95 }, BLINKS = [5.3, 10.5], ZOOM = [10.9, 13.2], SHUT = [12.8, 14.5], WRITE = 14.7;
const LAND = 11.2;   // the first butterflies reach the lid

export function createEnding({ torch, sound, hoverable, reduced, onEnd, onCenter }) {
  document.getElementById('credits')?.remove();
  const el = document.createElement('section'); el.id = 'credits'; el.setAttribute('aria-label', 'The end');
  const NAMES = { whatsapp: 'WhatsApp', mail: 'Mail', insta: 'Instagram', linkedin: 'LinkedIn' }, way = id => { const p = LINKS.find(l => l.id === id); return p ? `<a href="${p.href}" target="${id === 'mail' ? '_self' : '_blank'}" rel="noopener" data-id="${id}">${ICON[id]}<span>${NAMES[id]}</span></a>` : ''; };
  el.innerHTML = `<div class="en-hit"></div><div class="en-page"><h2 class="en-word">navgod</h2><p class="en-say" role="status"></p>
    <button type="button" class="en-go en-back"><svg viewBox="0 0 48 48" aria-hidden="true"><path class="r" d="M24 3.5c11.6-.4 20.6 8.7 20.4 20.3C44.2 35 35.6 44.6 24.2 44.5 12.6 44.4 3.4 35.6 3.6 24 3.8 12.9 12.6 3.9 24 3.5Z"/><path d="m27 17-7 7 7 7"/></svg><span>Back to the museum</span></button>
    <nav class="en-ways" aria-label="Contact Naveen">${way('whatsapp')}${way('mail')}<button type="button" class="en-write"><svg viewBox="0 0 24 24"><path d="M5 4h14v11.2L14.2 20H5z"/><path d="M19 15.2h-4.8V20M8.4 8.6h7.2M8.4 12h4.4"/></svg><span>Leave a note</span></button>${way('insta')}${way('linkedin')}</nav>
    <button type="button" class="en-go en-cp"><svg viewBox="0 0 48 48" aria-hidden="true"><path class="r" d="M24 3.5c11.6-.4 20.6 8.7 20.4 20.3C44.2 35 35.6 44.6 24.2 44.5 12.6 44.4 3.4 35.6 3.6 24 3.8 12.9 12.6 3.9 24 3.5Z"/><path d="m21 17 7 7-7 7"/></svg><span>Back to CenterPiece</span></button></div>
    <form class="en-note" aria-label="Leave a note" hidden><div class="nt-paper"><i class="nt-l"><b class="nt-text"></b></i><i class="nt-r"><b class="nt-text"></b></i><div class="nt-text nt-write" role="textbox" aria-multiline="true" aria-label="Your note to Naveen" data-hint="Write Naveen a line" spellcheck="false"></div></div>
      <div class="nt-row"><button type="submit" class="nt-send">Send on WhatsApp</button><button type="button" class="nt-x">Close</button></div></form>`;
  document.body.append(el); document.body.classList.add('credits');
  const lids = createLids({ z: 1, parent: el }); lids.el.style.display = 'none'; el.prepend(lids.el);
  el.querySelectorAll('button,a').forEach(b => hoverable?.(b));
  let sw = null, cv = null, x = null, W = 0, H = 0, dpr = 1, raf = 0, done = false, signed = 0, rate = 1, last = 0, cur = 0;
  const E = () => Math.min(innerWidth * .84, innerHeight * 1.5);

  function lidsAt(t) {   // the lids at t seconds
    const w = innerWidth, h = innerHeight, ww = L(w * 2.5, E(), S(9.9, 12.4, t)), full = L(h * 1.5, Math.min(h * .4, E() * .3), S(9.9, 12, t)),
      blink = BLINKS.reduce((m, b) => Math.max(m, Math.exp(-Math.pow((t - b) / (t < b ? .11 : .17), 2))), 0), op = (1 - blink) * (1 - S(...SHUT, t));
    lids.el.style.display = t > 4 ? '' : 'none'; lids.set(ww, full * op, full * .82 * op);
    return [ww, full * op];
  }
  function build(still) {
    dpr = Math.min(devicePixelRatio || 1, 1.5); W = Math.round(innerWidth * dpr); H = Math.round(innerHeight * dpr);
    cv = document.createElement('canvas'); cv.className = 'cr-swarm'; cv.width = W; cv.height = H; lids.el.after(cv); x = cv.getContext('2d');
    const fw = s => `900 ${s}px Fraunces, Georgia, serif`, tall = innerWidth < innerHeight; x.font = fw(100); const w = Math.min(W * (tall ? .8 : .44), H * .82), fs = w / x.measureText('navgod').width * 100;
    x.font = fw(fs); const x0 = W / 2 - w / 2, at = k => x0 + x.measureText('navgod'.slice(0, k)).width, base = H * (tall ? .165 : .352) + fs * .2;
    const glyphs = [0, 1, 2, 3, 5].map(k => ({ ch: 'navgod'[k], x: at(k) }));
    try { sw = createSwarm({ canvas: cv, ctx: x, dpr, sources: [], sound, under: '#84170f', still, target: () => ({ glyphs, base, fs, font: fw(fs), eye: { x: W / 2, y: base, r: fs * .3 } }),
      lash: s => { const q = onLid(innerWidth / 2, innerHeight / 2, lids.st.w, lids.st.u, s), out = L(1, -1, S(...SHUT, cur)); q[0] *= dpr; q[1] *= dpr; q.push(out); return q; } }); } catch (e) { console.warn('[NavGod] ending', e); }
  }
  /* the torch: it follows the mouse or the finger; left alone, it wanders over the works by itself */
  let glowK = 0, room = null, tx = 0, ty = 0, px = 0, py = 0, moved = -1e9, on = 0, t0 = 0, off0 = 0, held = null; const hit = el.querySelector('.en-hit'), fit = () => room.resize(innerWidth, innerHeight, innerHeight - el.querySelector('.en-page').offsetTop);
  const light = async () => { const q = await torch?.(); if (!q || done || !signed) return; room = q; fit(); tx = px = innerWidth / 2; ty = py = innerHeight * .6; on = 0; room.update(performance.now(), .016, px, py, 0); room.render(); lids.el.style.transition = 'opacity .5s'; lids.el.style.opacity = 0; el.classList.add('torch'); t0 = performance.now() + 500; };
  let dim = 1, note = false; const ways = [...el.querySelectorAll('.en-ways a,.en-write')];
  const beam = (now, dt) => { if (!room || now < t0) return; const lo = !note && sw?.playing ? .04 : 1; dim += (lo - dim) * (1 - Math.exp(-dt * (lo < dim ? 5 : 2))); const idle = !note && now - moved > 5000, t = (now - t0) / 1000, tall = innerWidth < innerHeight;
    if (idle) { tx = innerWidth * (.5 + .4 * Math.sin(t * .36 + .2)); ty = innerHeight * (tall ? .5 + .19 * Math.sin(t * .6) : .5 + .17 * Math.sin(t * .54 - .6)); }
    if (note) { const r = paper.getBoundingClientRect(); if (r.width) { tx = innerWidth / 2; ty = r.top + r.height * .5; } }
    const k = 1 - Math.exp(-dt * (idle ? 2.2 : 9)); px += (tx - px) * k; py += (ty - py) * k;
    if (off0) on = Math.max(0, 1 - (now - off0) / 260); else on = reduced ? Math.min(1, on + dt) : t < .1 ? .7 : t < .2 ? .08 : t < .28 ? .85 : t < .4 ? .25 : Math.min(1, on + dt * 3);   // (it flickers on, like a torch)
    room.update(now, dt, px, py, on * dim); room.render(); const o = off0 || note ? null : room.near; hit.classList.toggle('on', !!o); };
  const aimAt = e => { if (note) { moved = performance.now(); return; } tx = e.clientX; ty = e.clientY; moved = performance.now(); };
  let pd = null; hit.addEventListener('pointerdown', e => { held = room?.near || null; pd = { t: performance.now(), x: e.clientX, y: e.clientY }; }); hit.addEventListener('click', e => { const o = room?.near; if (!pd || performance.now() - pd.t > 280 || Math.hypot(e.clientX - pd.x, e.clientY - pd.y) > 10) return; if (o && (e.pointerType === 'mouse' || held === o)) window.open(o.href, '_blank', 'noopener'); });   // (with a finger: the first tap lights it, the second opens it)
  const loop = now => { if (done && !sw) return; raf = requestAnimationFrame(loop); const dt = Math.min(.05, (now - last) / 1000) || .016; last = now;
    if (!sw) return; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, H); glowK += ((signed && !off0 ? 1 : 0) - glowK) * (1 - Math.exp(-dt * (off0 ? 6 : 1.6))); sw.glow?.(glowK, px * dpr, py * dpr, room ? room.beam * dpr * Math.max(.01, on * dim) : 1);
    sw.update(dt * Math.min(rate, 2.2)); sw.draw(1); beam(now, dt); };
  const sign = () => { if (signed || done) return; signed = performance.now(); el.classList.add('signed'); document.body.classList.add('credits-page'); light(); };
  let wrote = false;
  const api = {
    /* the torch clicks off and the lids are there again, before the museum wakes up behind them */
    dark() { if (!room) return; off0 = performance.now(); return new Promise(r => setTimeout(() => { lids.el.style.transition = ''; lids.el.style.opacity = 1; room = null; r(); }, 300)); },
    get rate() { return rate; }, get shut() { return cur >= SHUT[1]; },
    at(t) { if (done) return; const p = cur; cur = t; lidsAt(t); el.classList.add('on');
      for (const b of BLINKS) if (p < b - .1 && t >= b - .1) sound?.blink?.(); if (p < SHUT[0] + .5 && t >= SHUT[0] + .5) sound?.blink?.();
      for (let i = 0; i < 6; i++) if (p < OFF.at(i) && t >= OFF.at(i)) sound?.lampOff?.(i);
      if (!sw && !cv && p >= BLINKS[1] - .015) { build(false); if (!raf) raf = requestAnimationFrame(loop); }   // (made while the lids are shut for the second blink: on a weak laptop it takes a moment, and nobody sees it)
      if (sw && p < LAND && t >= LAND) sw.gatherLash();
      if (p < SHUT[1] && t >= SHUT[1]) torch?.();   // (on a computer it was made while you were in CenterPiece; on phones it is built now, behind the shut eye)
      if (sw && !wrote && t >= WRITE) { wrote = true; sw.write(); setTimeout(sign, 2300 / rate); }
      if (!sw && cv && t > WRITE) { el.classList.add('plain'); sign(); } },
    still() { cur = 99; lids.el.style.display = ''; lids.set(E(), 0, 0); lids.el.style.opacity = 0; lids.el.style.transition = 'opacity .8s'; el.classList.add('on'); build(true); if (!sw) el.classList.add('plain'); raf = requestAnimationFrame(loop); requestAnimationFrame(() => { lids.el.style.opacity = 1; }); setTimeout(sign, 900); },
    /* the eye opens again: the butterflies go up and away, the lids part over the museum below */
    async open() { sw?.scatter?.(); el.classList.remove('signed'); el.classList.add('leaving'); document.body.classList.remove('credits-page');
      const w = innerWidth, h = innerHeight; if (lids.el.style.transition) { lids.el.style.opacity = 0; } else { const e = E(), k = Math.min(h * .4, e * .3);
        await lids.play([[0, e, 0, 0], [.22, e * 1.05, k * .32, k * .26], [.36, e * 1.08, k * .18, k * .15], [1, w * 2.5, h * 1.5, h * 1.24]], 1500); } },
    end() { if (done) return; done = true; document.body.classList.remove('credits', 'credits-page', 'cursor-over'); off(); el.classList.add('out'); setTimeout(() => { cancelAnimationFrame(raf); sw?.destroy(); sw = null; el.remove(); }, 900); },
  };
  // a click or a scroll while it plays: it hurries along. On the last page, walking on takes you back down
  let sum = 0; const leave = fn => { if (done || !signed) return; signed = 0; fn(); };
  const wheel = e => { if (note) return; if (!signed) { if (cur > .6) rate = 2.4; return; } if (performance.now() - signed < 3000) return; sum += Math.abs(e.deltaY); if (sum > 500) leave(onEnd); };
  const key = e => { if (note) { if (e.key === 'Escape') shut(); else if (document.activeElement !== ta && !document.activeElement?.closest?.('.nt-row') && !e.ctrlKey && !e.metaKey && (e.key.length === 1 || e.key === 'Backspace')) { ta.focus({ preventScroll: true }); end(); } e.stopImmediatePropagation(); return; } moved = performance.now(); if (!signed) { if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Escape', ' ', 'Enter'].includes(e.key)) { rate = 2.4; } return; } if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Escape'].includes(e.key)) leave(onEnd); };
  const tap = () => { if (!signed && cur > .6) rate = 2.4; };
  const size = () => { if (note) return; if (cv && sw && cur >= SHUT[1]) { sw.destroy(); cv.remove(); build(true); lids.set(E(), 0, 0); if (room) fit(); } };
  addEventListener('wheel', wheel, { capture: true, passive: true }); addEventListener('keydown', key, true); addEventListener('pointerdown', tap, true); addEventListener('resize', size); addEventListener('pointermove', aimAt); addEventListener('pointerdown', aimAt);
  const off = () => { removeEventListener('wheel', wheel, true); removeEventListener('keydown', key, true); removeEventListener('pointerdown', tap, true); removeEventListener('resize', size); removeEventListener('pointermove', aimAt); removeEventListener('pointerdown', aimAt); };
  el.querySelector('.en-back').addEventListener('click', () => leave(onEnd)); el.querySelector('.en-cp').addEventListener('click', () => leave(onCenter));
  // the way to reach him that you point at: three butterflies come down and sit on it
  for (const a of ways) { const on = () => { const r = a.querySelector('svg').getBoundingClientRect(); sw?.visit?.([[-.32, .62], [1.3, .5], [1.02, -.16]].map(([u, v]) => [(r.left + r.width * u) * dpr, (r.top + r.height * v) * dpr])); document.body.classList.add('cursor-over'); }, no = () => { document.body.classList.remove('cursor-over'); sw?.visit?.(null); };
    a.addEventListener('pointerenter', on); a.addEventListener('focus', on); a.addEventListener('pointerleave', no); a.addEventListener('blur', no); }
  /* the note: a sheet of paper in the torch light. Send it and it folds into a butterfly, flies off, and WhatsApp opens with the words in it (the visitor presses send there) */
  const form = el.querySelector('.en-note'), paper = form.querySelector('.nt-paper'), ta = form.querySelector('.nt-write'), halves = [...paper.querySelectorAll('i')], line = el.querySelector('.en-say'); let kept = '';
  try { ta.contentEditable = 'plaintext-only'; } catch (e) { ta.contentEditable = 'true'; }
  const words = () => ta.innerText.replace(/\u00a0/g, ' '), end = () => { const r = document.createRange(), q = getSelection(); r.selectNodeContents(ta); r.collapse(false); q.removeAllRanges(); q.addRange(r); };
  ta.addEventListener('input', () => document.body.classList.add('writing')); form.addEventListener('pointermove', e => (e.movementX || e.movementY) && document.body.classList.remove('writing'));   // (while you type your butterfly is out of the way; move the mouse and it is back)
  paper.addEventListener('pointerenter', () => document.body.classList.add('cursor-over')); paper.addEventListener('pointerleave', () => document.body.classList.remove('cursor-over'));   // (your butterfly keeps small and off the line you write)
  // the words fill the left page line by line, then go on at the top of the right page; when both are full it takes no more
  ta.addEventListener('input', () => { if (ta.scrollWidth > ta.clientWidth + 4 || ta.scrollHeight > ta.clientHeight + 4) { ta.textContent = kept; end(); } else kept = words(); ta.classList.toggle('has', !!words().trim()); });
  ta.addEventListener('paste', e => { e.preventDefault(); document.execCommand('insertText', false, (e.clipboardData?.getData('text/plain') || '').slice(0, 400)); });
  const along = (K, n = 44) => { const l = [0]; for (let i = 1; i < K.length; i++) l.push(l[i - 1] + Math.hypot(K[i][0] - K[i - 1][0], K[i][1] - K[i - 1][1])); return Array.from({ length: n }, (_, q) => { const d = q / (n - 1) * l.at(-1); let i = 0; while (i < l.length - 2 && l[i + 1] < d) i++; const k = (d - l[i]) / (l[i + 1] - l[i]); return [0, 1].map(c => K[i][c] + (K[i + 1][c] - K[i][c]) * k); }); },
    round = K => { const P = i => K[Math.max(0, Math.min(K.length - 1, i))], O = []; for (let i = 0; i < K.length - 1; i++) for (let q = 0; q < 6; q++) { const t = q / 6; O.push([0, 1].map(c => { const [a, b, e, d] = [P(i - 1)[c], P(i)[c], P(i + 1)[c], P(i + 2)[c]]; return .5 * (2 * b + (e - a) * t + (2 * a - 5 * b + 4 * e - d) * t * t + (3 * b - a - 3 * e + d) * t * t * t); })); } return O.concat([K.at(-1)]); },
    square = K => { for (const c of [[0, 0], [0, 100]]) { let b = 0; K.forEach((p, i) => { if (Math.hypot(p[0] - c[0], p[1] - c[1]) < Math.hypot(K[b][0] - c[0], K[b][1] - c[1])) b = i; }); K[b] = c; } return K; }, RECT = square(along([[100, 0], [0, 0], [0, 100], [100, 100]])), WING = along(round([[100, 40], [90, 22], [66, 7], [32, 1], [6, 5], [2, 20], [12, 38], [36, 53], [20, 61], [13, 78], [24, 95], [46, 98], [70, 86], [90, 68], [100, 62]])), clip = (P, r) => `polygon(${P.map(([x, y]) => `${(r ? 100 - x : x).toFixed(1)}% ${y.toFixed(1)}%`).join(',')})`;
  const unfold = back => halves.map((h, i) => h.animate([{ transform: `rotateY(${i ? 88 : -88}deg)` }, { transform: 'none' }], { duration: 460, easing: 'cubic-bezier(.2,.8,.3,1)', direction: back ? 'reverse' : 'normal', fill: 'both' }));
  function openNote() { if (note || !signed) return; sw?.visit?.(null); note = true; form.hidden = false; el.classList.add('noting'); line.textContent = ''; for (const x of [paper, ...halves]) x.getAnimations().forEach(a => a.cancel()); paper.style.opacity = 1; ta.style.opacity = ''; ta.focus({ preventScroll: true }); end(); halves.forEach((h, i) => (h.style.clipPath = clip(RECT, i))); unfold(); sound?.pageTurn?.(); }   // (you can write at once, no second click)
  function shut() { if (!note) return; ta.blur(); note = false; document.body.classList.remove('cursor-over', 'writing'); moved = performance.now(); el.classList.remove('noting'); form.hidden = true; if (Math.abs(W - Math.round(innerWidth * dpr)) > 2 || Math.abs(H - Math.round(innerHeight * dpr)) > 2) size(); }
  async function send(e) { e.preventDefault(); const text = words().trim(); if (!text) { ta.focus(); return; } if (form.classList.contains('off')) return; form.classList.add('off'); ta.blur();
    halves.forEach(h => { h.firstElementChild.textContent = words(); }); ta.style.opacity = 0; sound?.pageTurn?.();
    const url = LINKS.find(l => l.id === 'whatsapp').href.split('?')[0] + '?text=' + encodeURIComponent(text + '\n\n(a note from navgod.in)');
    if (!reduced) { await Promise.all(halves.map((h, i) => h.animate([{ clipPath: clip(RECT, i) }, { clipPath: clip(WING, i) }], { duration: 520, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'forwards' }).finished));
      halves.forEach((h, i) => h.animate([{ transform: 'none' }, { transform: `rotateY(${i ? 74 : -74}deg)` }], { duration: 120, iterations: 12, direction: 'alternate', easing: 'ease-in-out', fill: 'forwards' })); const w = innerWidth, h = innerHeight;
      await paper.animate([{ transform: 'none' }, { transform: `translate(${-w * .05}px,${h * .03}px) scale(.62) rotate(-10deg)`, offset: .22 }, { transform: `translate(${w * .12}px,${-h * .22}px) scale(.42) rotate(24deg)`, offset: .6 }, { transform: `translate(${w * .42}px,${-h * .8}px) scale(.2) rotate(38deg)` }], { duration: 1350, easing: 'ease-in', fill: 'forwards' }).finished; paper.style.opacity = 0; }
    form.classList.remove('off'); const win = window.open(url, '_blank'); if (win) try { win.opener = null; } catch (e) {} shut(); const clear = () => { ta.textContent = kept = ''; ta.classList.remove('has'); };
    line.textContent = ''; if (win) { line.textContent = 'Press send in WhatsApp and it reaches Naveen.'; clear(); } else { const a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Open WhatsApp to send it'; a.addEventListener('click', clear); line.append(a); }   // (some browsers refuse to open a new tab by themselves)
    if (win) setTimeout(() => { if (!done) line.textContent = ''; }, 9000); }
  el.querySelector('.en-write').addEventListener('click', openNote); form.addEventListener('submit', send); form.querySelector('.nt-x').addEventListener('click', shut);
  if (reduced) api.reduced = true;
  return api;
}
