/* (2026-12-29) a pair of eyelids over the whole screen: the start opens them, the ending closes them.
   Two pictures of a lid edge and two plain dark sheets, moved only by transforms, so the browser's compositor carries them
   and they stay smooth even while the page is busy loading. */
const EW = 700, PK = 210, M = 46, COL = '#070505';   // drawn at: eye width, height of its peak, soft margin
let pic = null;
function edge() {   // the upper lid: dark everywhere, except under the curve of the open eye
  if (pic) return pic;
  const c = document.createElement('canvas'); c.width = EW * 3; c.height = PK + M; const g = c.getContext('2d'), y0 = PK + M;
  g.fillStyle = COL; g.fillRect(0, 0, c.width, c.height);
  g.globalCompositeOperation = 'destination-out';
  const N = 26; for (let i = 0; i < N; i++) { const k = i / (N - 1), h = PK * (1.0 - k * .16), w = EW * (1 - k * .05); g.globalAlpha = i === N - 1 ? 1 : .085 + k * .06; g.beginPath(); g.moveTo(EW * 1.5 - w / 2, y0 + 1); g.quadraticCurveTo(EW * 1.5, y0 - h * 2, EW * 1.5 + w / 2, y0 + 1); g.closePath(); g.fill(); }
  return (pic = c.toDataURL('image/png'));
}
export function createLids({ z = 40, parent = document.body } = {}) {
  const el = document.createElement('div'); el.className = 'eyelids'; el.setAttribute('aria-hidden', 'true');
  el.style.cssText = `position:fixed;inset:0;overflow:hidden;pointer-events:none;z-index:${z};contain:strict`;
  const part = css => { const d = document.createElement('i'); d.style.cssText = 'position:absolute;display:block;will-change:transform;' + css; el.append(d); return d; };
  const half = up => part(`left:50%;width:${EW * 3}px;margin-left:${-EW * 1.5}px;height:${PK + M}px;${up ? `bottom:50%;transform-origin:50% 100%` : `top:50%;transform-origin:50% 0`};background:url(${edge()}) 50% 0/100% 100%`);
  const sheet = up => part(`left:-5%;width:110%;height:160%;${up ? 'bottom:50%' : 'top:50%'};background:${COL}`);
  const U = half(true), D = half(false), SU = sheet(true), SD = sheet(false); parent.append(el);
  const st = { w: 0, u: 0, d: 0 };
  /* w: width of the eye, u / d: how far the upper / lower lid stands from the middle (css px) */
  const tf = (w, u, d) => { const kx = w / EW, ku = u / PK, kd = d / PK; return [
    `scale(${kx.toFixed(4)},${Math.max(.0004, ku).toFixed(4)})`, `scale(${kx.toFixed(4)},${(-Math.max(.0004, kd)).toFixed(4)})`,
    `translateY(${(-(u + M * ku) + 1).toFixed(2)}px)`, `translateY(${(d + M * kd - 1).toFixed(2)}px)`]; };
  D.style.transformOrigin = '50% 0'; const fix = s => s;   // (the lower lid is the upper one turned over about the line where they meet)
  D.style.top = `calc(50% - ${PK + M}px)`; D.style.transformOrigin = '50% 100%';
  const parts = [U, D, SU, SD];
  return { el, st,
    set(w, u, d) { st.w = w; st.u = u; st.d = d; tf(w, u, d).forEach((t, i) => (parts[i].style.transform = fix(t))); },
    /* keyframes [[at 0..1, w, u, d, easing?], ...]: played by the compositor */
    play(keys, ms, delay = 0) { const all = parts.map((p, i) => p.animate(keys.map(([o, w, u, d, easing]) => ({ offset: o, transform: tf(w, u, d)[i], easing: easing || 'ease-in-out' })), { duration: ms, delay, fill: 'both' })); return Promise.all(all.map(a => a.finished)).catch(() => {}); },
    remove() { el.remove(); } };
}
/* the point s (0..1) along the edge of the upper lid, and its direction (css px, middle of the eye at cx, cy) */
export const onLid = (cx, cy, w, h, s) => { const a = 1 - s; return [a * a * (cx - w / 2) + 2 * a * s * cx + s * s * (cx + w / 2), a * a * cy + 2 * a * s * (cy - h * 2) + s * s * cy, Math.atan2(2 * (s - a) * h * 2, w)]; };
