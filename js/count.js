/* Visitor counter (2026-12-20). Sends plain counts to GoatCounter: no cookies, no names, nothing stored about a person.
   CODE is the name chosen at goatcounter.com (the xxx in xxx.goatcounter.com). Empty = nothing is sent.
   The numbers are read in visitors.html. To leave a phone or laptop out of the count, open navgod.in/?mine on it once. */
export const CODE = '';

const q = new URLSearchParams(location.search), get = (s, k) => { try { return s.getItem(k); } catch (e) { return null; } }, put = (s, k, v) => { try { s.setItem(k, v); } catch (e) {} };
if (q.has('mine')) { put(localStorage, 'skipgc', 't');
  const b = document.createElement('p'); b.setAttribute('role', 'status'); b.textContent = get(localStorage, 'skipgc') === 't' ? 'Done. Visits from this browser are no longer counted.' : 'This browser blocks saved settings, so its visits are still counted.';
  b.style.cssText = 'position:fixed;z-index:999;left:12px;right:12px;top:calc(env(safe-area-inset-top,0px) + 12px);margin:0 auto;max-width:420px;padding:14px 18px;border-radius:12px;background:#f8edd8;color:#6b051b;box-shadow:0 4px 18px rgba(0,0,0,.3);font:600 16px/1.35 "Hanken Grotesk",system-ui,sans-serif;text-align:center'; document.body.append(b); setTimeout(() => b.remove(), 7000); }
const local = /^(localhost|127\.|192\.168\.|10\.|\[?::1)/.test(location.hostname) || location.protocol === 'file:';
const off = !CODE || local || navigator.webdriver || get(localStorage, 'skipgc') === 't';
const past = (get(sessionStorage, 'ng-counted') || '').split(',').filter(Boolean), fresh = Date.now() - (+past[0] || 0) < 8 * 3600e3;   // (a tab left open and used again after 8 hours is a new visit)
const done = new Set(fresh ? past.slice(1) : []);
if (local) window.__counted = [];   // (tests read this)

function send(path, title, event) {
  if (local) window.__counted.push(path);
  if (off) return;
  const p = { p: path, t: title || path, e: event ? 'true' : '', r: event ? '' : document.referrer, s: screen.width, rnd: Math.random().toString(36).slice(2, 7) };
  const url = `https://${CODE}.goatcounter.com/count?` + Object.entries(p).filter(([, v]) => v !== '').map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&');
  try { if (!navigator.sendBeacon(url)) new Image().src = url; } catch (e) {}
}
/* one step of the visit, counted once per visit */
export function mark(name, title) { if (!name || done.has(name)) return; done.add(name); put(sessionStorage, 'ng-counted', [Date.now(), ...done].join(',')); send(name, title, true); }

if (window.parent === window && !/\/visitors(\.html)?$/.test(location.pathname)) {   // (not the case study inside the museum: that is the same visit)
  const page = location.pathname.replace(/index\.html$/, '').replace(/\.html$/, '') || '/';
  send(page, document.title); mark('visit', 'Visit');
  let s = 0; const at = { 60: '1 minute', 180: '3 minutes', 300: '5 minutes', 600: '10 minutes' };
  const iv = setInterval(() => { if (document.visibilityState !== 'visible') return; s += 5; if (at[s]) mark('stay-' + s / 60, 'Stayed ' + at[s]); if (s >= 600) clearInterval(iv); }, 5000);
}
if (/\/project(\.html)?$/.test(location.pathname)) mark('case-' + (q.get('p') || 'first'), 'Case study');
addEventListener('click', e => { const h = e.target.closest?.('a[href]')?.href || '';
  const c = /wa\.me/.test(h) ? 'whatsapp' : /^mailto:/.test(h) ? 'email' : /instagram\.com/.test(h) ? 'instagram' : /linkedin\.com/.test(h) ? 'linkedin' : ''; if (c) mark('contact-' + c, 'Contact'); }, true);
