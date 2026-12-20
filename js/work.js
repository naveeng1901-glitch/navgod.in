/* quick view: the plan lights up with the menu; books open page by page */
import { mark } from './count.js';
mark('quick-view', 'Quick view');
const all = [...document.querySelectorAll('[data-h]')];
all.forEach(a => {
  const set = on => all.forEach(b => b.classList.toggle('on', on && b.dataset.h === a.dataset.h));
  a.addEventListener('pointerenter', () => set(true)); a.addEventListener('pointerleave', () => set(false));
  a.addEventListener('focus', () => set(true)); a.addEventListener('blur', () => set(false));
});
const dlg = document.querySelector('#book'), pages = dlg.querySelector('.bk-p'), num = dlg.querySelector('#bk-n'); let n = 0;
const show = () => { num.textContent = `${Math.min(n, Math.round(pages.scrollLeft / (pages.clientWidth + 12)) + 1)} of ${n}`; };
const step = d => pages.scrollBy({ left: d * (pages.clientWidth + 12), behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
document.querySelectorAll('[data-book]').forEach(a => a.addEventListener('click', e => {
  if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault();
  n = +a.dataset.n; const id = a.dataset.book; mark('case-' + id, a.dataset.title);
  dlg.querySelector('#bk-t').textContent = a.dataset.title; pages.innerHTML = '';
  for (let i = 1; i <= n; i++) { const im = new Image(); im.loading = i < 3 ? 'eager' : 'lazy'; im.alt = `${a.dataset.title}, page ${i}`; im.src = `assets/projects/${id}/p${String(i).padStart(2, '0')}.jpg`; pages.append(im); }
  dlg.showModal(); document.documentElement.style.overflow = 'hidden'; pages.scrollLeft = 0; show(); pages.focus();
}));
pages.addEventListener('scroll', show, { passive: true });
pages.addEventListener('click', e => step(e.clientX > innerWidth / 2 ? 1 : -1));
dlg.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); step(e.key === 'ArrowRight' ? 1 : -1); } });
dlg.querySelector('#bk-x').addEventListener('click', () => dlg.close());
dlg.addEventListener('close', () => { pages.innerHTML = ''; document.documentElement.style.overflow = ''; });
