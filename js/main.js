/* =========================================================
   NAVGOD: conductor
   ========================================================= */
import { DEVICE, setVol } from './device.js';   // first: phones/tablets get lighter images from here on
import { createEye } from './eye.js';
import { playNameMorph } from './namemorph.js';
import { createEnding } from './ending.js';
import { primeFlock } from './flock-gl.js';
import { Museum } from './world.js';
import { createCursor } from './cursor.js';
import { createCreatureLayer } from './creature3d.js';
import { createMetamorph } from './metamorph.js';
import { createSound } from './sound.js';
import { createMusic } from './music.js';
import { HALLS, BACKROOM, WORKS, ORDER, N_ROOMS, hallOf, coverOf, pageOf, caseOf } from './data.js';
const BOOKS = new Set(HALLS.find(h => h.id === 'editorial')?.works || []), READ = { book: 'Read the book ', fold: 'Unfold it ', covers: 'See the covers ' };   // Hall 04 (2026-12-29, his call): no case studies here; these are read like the real thing (js/reader.js)
import { createTour } from './tour.js';
import { createLoader, PLAN_EXTENT, TOP_HALF, TOPVIEW_SRC, topviewReady } from './loader.js';
import { createLids } from './eyelids.js';
import { buildExactPlan } from './plan.js';
import { createContact } from './contact.js';
import { mark } from './count.js';   // the visitor counter: how far a visit gets

const $ = s => document.querySelector(s);
const wait = ms => new Promise(r => setTimeout(r, ms));
/* (2026-12-26) time spent with the page really on screen. Opened in a background tab, or minimised while it loads, the browser puts the museum
   to sleep; the loader's limits ran on all the same and let the visitor into a Rotunda without walls. Now they wait until someone is looking. */
let hidAt = document.hidden ? performance.now() : 0, away = 0;
document.addEventListener('visibilitychange', () => { if (document.hidden) hidAt = performance.now(); else if (hidAt) { away += performance.now() - hidAt; hidAt = 0; } });
const seen = () => (hidAt || performance.now()) - away;
const body = document.body;
const creature = createCreatureLayer({ z: 62 });   // the one 3D animal: your cursor butterfly, its cocoon, the worm
const cursor = createCursor(creature);
let museumRef = null; cursor.perchOn?.(fresh => museumRef?.perchSpot?.(fresh) || null);   // (2026-12-11) the still cursor butterfly rests on the work you're viewing
const sound = createSound();
// one song per hall (assets/music/music.json): follows the place and the ♪ switch
const music = createMusic();
let onPlace = () => {};   // set below: Hall 05's records follow the room
{ const sp = sound.setPlace, st = sound.set;
  sound.setPlace = id => { sp(id); music.setPlace(id); onPlace(id); };
  sound.set = async v => { const r = await st(v); music.setEnabled(sound.on); return r; };
  music.setEnabled(sound.on); }

const fromHeart = location.hash === '#from-centerpiece';
/* (2026-12-26) a browser can take the 3D view away: the graphics driver restarts, a laptop wakes up, a phone runs short of memory. The page
   then stayed blank with no way back. Now it reloads by itself and puts you back at the stop you were on; the second time within ten minutes
   it comes back as the light museum; the third time, or with no 3D at all, a short note offers the one-page version (no3D). */
const LOST = (() => { try { const L = JSON.parse(sessionStorage.getItem('ng-lost') || 'null'); return L && Date.now() - L.t < 10 * 60e3 ? L : null; } catch (e) { return null; } })();
const resume = LOST?.back && Date.now() - LOST.t < 90e3 ? LOST.d : null;   // (only then: an ordinary reload plays the opening again, his call)
if (LOST?.back) try { sessionStorage.setItem('ng-lost', JSON.stringify({ ...LOST, back: false })); } catch (e) {}
function no3D() {
  if ($('#no3d')) return; const s = document.createElement('section'); s.id = 'no3d'; s.setAttribute('role', 'alert');
  s.innerHTML = '<div><h1>The 3D museum can\u2019t run here right now</h1><p>The browser has stopped its 3D graphics. Close other heavy tabs and try again, or see the same work on a plain page.</p><button type="button">Try again</button><a href="work.html">See all the work on one page</a></div>';
  s.querySelector('button').addEventListener('click', () => { try { sessionStorage.removeItem('ng-lost'); } catch (e) {} location.reload(); });
  body.append(s);
}
const toRotunda = location.hash === '#rotunda' || resume != null;
if (fromHeart || toRotunda) history.replaceState(null, '', location.pathname + location.search);

// canvases draw text, so the fonts must be ready first
await Promise.race([
  Promise.all(['300 80px Fraunces', '500 80px Fraunces', '600 80px Fraunces', '600 40px Inter', '500 40px Inter', '800 80px Inter', 'italic 400 40px "Instrument Serif"', '600 40px "Bodoni Moda"', '500 40px "Bodoni Moda"', '500 40px "Hanken Grotesk"'].map(f => document.fonts.load(f))),
  wait(1200),   // (2026-11-29: was 2.5 s; the fonts are normally in well before)
]).catch(() => {});

/* ---------- the map: the museum as a vein system ---------- */
const rooms = [{ ...BACKROOM, works: [] }, ...HALLS];
const NS = 'http://www.w3.org/2000/svg';
const svg = $('#map svg');
const el = (tag, attrs, parent = svg) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent.append(e); return e; };
const angle = k => k * Math.PI * 2 / N_ROOMS;
// (2026-12-09, his call) the map is the museum's EXACT plan (plan.js, the same one the loader draws): every room at its real size,
// its walls and doorways, what stands inside it, and its number. Yours fills red; the dot is where you are standing.
const MP = buildExactPlan(), MK = 106 / MP.extent, mp = ([u, v]) => `${(u * MK).toFixed(1)},${(v * MK).toFixed(1)}`;
const mpath = (pts, close) => 'M' + pts.map(mp).join('L') + (close ? 'Z' : '');
{ const im = new Image(); im.src = 'assets/museum/topview_s.webp'; im.decode?.().catch(() => {}); window.__mapThumb = im; }   // (2026-12-10) a small copy for the corner map, decoded now: the 4096 one cost a 0.24 s frame the moment the map appeared
{ const h = TOP_HALF * MK; el('image', { href: 'assets/museum/topview_s.webp', x: -h, y: -h, width: h * 2, height: h * 2, class: 'fp-pic', preserveAspectRatio: 'none' }); }   // (2026-12-09) the real museum from above
MP.rooms.filter(r => r.id === 'rotunda').forEach(r => { el('path', { d: mpath(r.fill, true), class: 'fp-rot-fill' }); el('path', { d: r.walls.map(w => mpath(w)).join(' '), class: 'fp-rot' }); r.detail.forEach(d => el('path', { d: mpath(d), class: 'fp-in' })); });
MP.rooms.filter(r => r.id !== 'rotunda').forEach(pr => {
  const r = rooms.find(x => x.id === pr.id); if (!r) return;
  const g = el('g', { class: 'node', 'data-room': r.id, tabindex: 0, role: 'button', 'aria-label': r.title });
  el('path', { d: mpath(pr.fill, true), class: 'fp-room', 'data-room': r.id }, g);
  el('path', { d: pr.walls.map(w => mpath(w)).join(' '), class: 'fp-wall' }, g);
  pr.detail.forEach(d => el('path', { d: mpath(d), class: 'fp-in' }, g));
  const [tx, ty] = mp(pr.c).split(',').map(Number);
  const t = el('text', { 'text-anchor': 'middle', x: tx, y: ty, dy: 5, class: 'fp-n' }, g); t.textContent = r.id === 'backroom' ? '06' : r.num;
  const go = () => (r.id === 'backroom' ? museum.goBackroom() : museum.goHall(r.id));
  g.addEventListener('click', go);
  g.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
  g.addEventListener('pointerenter', () => { cursor.set(true); cursor.label(r.id === 'backroom' ? '06 · After Hours' : `${r.num} · ${r.title}`); });
  g.addEventListener('pointerleave', () => { cursor.set(false); cursor.label(''); });
});
const heartNode = el('g', { class: 'node heart', 'data-room': 'centerpiece', tabindex: 0, role: 'button', 'aria-label': 'CenterPiece' });
el('circle', { r: 2.6 * 100 / 15 * MK, class: 'fp-heart' }, heartNode);
heartNode.addEventListener('click', () => museum.enterHeart());
heartNode.addEventListener('pointerenter', () => { cursor.set(true); cursor.label('CenterPiece · the heart'); });
heartNode.addEventListener('pointerleave', () => { cursor.set(false); cursor.label(''); });
const you = el('circle', { r: 3.2, class: 'you' });
// (2026-12-09) where the butterflies land on Enter: points along every wall of the plan, in the name canvas's pixels, laid exactly as
// the loader lays the plan (centred, the same fit), each with its wall's direction
// (2026-12-09) where the corner map's picture sits on screen: its centre and CSS px per plan unit (the loader flies there)
const mapCorner = () => { const r = svg.getBoundingClientRect(); if (!r.width) return null; return { x: r.left + r.width / 2, y: r.top + r.height / 2, s: r.width / 224 * MK }; };
window.__ngPlanPts = (W, H) => {
  const fit = Math.min(W, H) * .86 / ((MP.extent + 40) * 2), gap = Math.max(5, Math.min(W, H) / 150), pts = [];
  for (const r of MP.rooms) for (const w of r.walls) for (let i = 1; i < w.length; i++) {
    const ax = W / 2 + w[i - 1][0] * fit, ay = H / 2 + w[i - 1][1] * fit, bx = W / 2 + w[i][0] * fit, by = H / 2 + w[i][1] * fit, L = Math.hypot(bx - ax, by - ay), a = Math.atan2(by - ay, bx - ax);
    for (let d = 0; d < L; d += gap) pts.push([ax + (bx - ax) * d / L, ay + (by - ay) * d / L, a]);
  }
  return pts;
};

addEventListener('resize', () => ui.dockLayout?.());
/* ---------- UI hooks the museum calls ---------- */
const ui = {
  sound,
  toast(msg) { ui.guide(msg); },   // (the old pop-up: every message now speaks through the one guide line)
  // the guide line: one quiet line at the bottom. It stays as long as it takes to read (about 15 letters a second), or until cleared (ms = 0 keeps it)
  guide(msg, ms) {
    const g = $('#guide'); if (!g) return; clearTimeout(ui._gt);
    if (!msg) { g.classList.remove('on'); return; }
    const show = () => { g.textContent = msg; g.classList.add('on'); };
    if (g.classList.contains('on') && g.textContent !== msg) { g.classList.remove('on'); setTimeout(show, 260); } else show();
    const t = ms ?? Math.max(2600, msg.length / 15 * 1000 + 900);
    if (t) ui._gt = setTimeout(() => g.classList.remove('on'), t);
  },
  // the walking hint: once after you enter, gone at your first step; back (twice at most) if you stand still for 10 s
  walkHint() { return DEVICE.mobile ? 'Tap Next to walk on. Pinch any work to look closer.' : 'Scroll to walk through the museum.'; },
  idleHint() { return DEVICE.mobile ? 'Take your time. Tap Next whenever you\u2019re ready.' : 'Take your time. Scroll on whenever you\u2019re ready.'; },
  // each instruction says itself once per visit, at the moment it helps
  once(key, msg, delay = 700) { const s = ui._said || (ui._said = new Set()); if (s.has(key)) return; s.add(key); setTimeout(() => ui.guide(msg), delay); },
  story(msg) {   // the transformation story: Bodoni italic, a softer voice (null ends it)
    const g = $('#guide'); if (!g) return; if (!msg) { g.classList.remove('on'); setTimeout(() => g.classList.remove('story'), 400); return; }
    g.classList.add('story'); ui.guide(msg, 0); },
  // (2026-11-30) each HUD element reads the picture behind it and switches to light ink over dark backgrounds.
  // Called right after each frame is drawn; the pixels come back asynchronously (WebGL2 pixel buffer + fence), so the GPU never stalls.
  hudSample(r, only) {   // (only: no fresh picture on the screen this frame, just collect the last answer)
    const now = performance.now(), S = ui._hs || (ui._hs = { t: 0, fence: null, gl: r.getContext(), list: [] });
    const gl = S.gl; if (!gl || !gl.fenceSync) return;
    if (S.fence) {
      if (gl.clientWaitSync(S.fence, 0, 0) === gl.TIMEOUT_EXPIRED) return;
      gl.deleteSync(S.fence); S.fence = null;
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, S.buf); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, S.data); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
      S.list.forEach((e, i) => { let L = 0; for (let k = i * 1024; k < i * 1024 + 1024; k += 4) L += .2126 * S.data[k] + .7152 * S.data[k + 1] + .0722 * S.data[k + 2];
        L /= 256 * 255; const inv = e.classList.contains('hud-inv'); if (!inv && L < .36) e.classList.add('hud-inv'); else if (inv && L > .5) e.classList.remove('hud-inv'); });
    }
    if (only || now - S.t < 140) return; S.t = now;
    const cv = r.domElement, kx = cv.width / innerWidth, ky = cv.height / innerHeight;
    S.list = ['#about-btn', '#compass .cp-label', '#dock-contact', '#map', '#turn-left', '#turn-right', '#work-sign', '#exhibit', '#guide', '#now-playing', '#reader .rd-x'].map(q => document.querySelector(q))
      .filter(e => e && e.getBoundingClientRect().width > 0 && getComputedStyle(e).display !== 'none');
    if (!S.buf) { S.buf = gl.createBuffer(); S.data = new Uint8Array(12 * 1024); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, S.buf); gl.bufferData(gl.PIXEL_PACK_BUFFER, 12 * 1024, gl.STREAM_READ); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); }
    r.setRenderTarget(null); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, S.buf);   // (the MSAA resolve leaves another buffer bound for reading)
    S.list.forEach((e, i) => { const b = e.getBoundingClientRect();
      const x = Math.max(0, Math.min(cv.width - 16, Math.round((b.left + b.width / 2) * kx) - 8)), y = Math.max(0, Math.min(cv.height - 16, Math.round(cv.height - (b.top + b.height / 2) * ky) - 8));
      gl.readPixels(x, y, 16, 16, gl.RGBA, gl.UNSIGNED_BYTE, i * 1024); });
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    S.fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); return true;
  },
  dockLayout() {   // (2026-11-30, his call) phones: case study and Contact side by side, the pair centred by the buttons' own widths
    if (DEVICE.kind !== 'phone') return; const ex = $('#exhibit'), v = $('#ex-view'), c = $('#dock-contact'); if (!ex || !v || !c) return;
    if (!ex.classList.contains('on')) { c.style.removeProperty('left'); c.style.removeProperty('transform'); return; }
    const ev = ex.getBoundingClientRect(), vv = v.getBoundingClientRect(), wC = vv.width, wK = c.getBoundingClientRect().width, gap = 10, x0 = (innerWidth - (wC + gap + wK)) / 2;
    ex.style.setProperty('left', (x0 - (vv.left - ev.left)) + 'px', 'important'); ex.style.setProperty('right', 'auto', 'important');
    c.style.setProperty('left', (x0 + wC + gap) + 'px', 'important'); c.style.setProperty('transform', 'none', 'important');
  },
  duck(on) { music.setDuck?.(on); },
  tapWord() { return DEVICE.mobile ? 'tap' : 'click'; },
  planFit() { return Math.min(innerWidth, innerHeight) * .86 / ((PLAN_EXTENT + 40) * 2); },   // css px per plan unit (loader.js: fit)
  // the ending (js/ending.js): the eye closes over the museum and the butterflies write navgod; world.js closingCredits moves the camera
  ending(o) { mark('credits', 'Closing credits'); return createEnding({ ...o, sound, hoverable }); },
  quiet(on) { body.classList.toggle('in-story', !!on); },   // the story of the butterfly and the worm: every label steps aside
  atHeart(on) { body.classList.toggle('at-heart', !!on); if (!on && museum.state !== 'travel') museum._focusMute = false; if (on) museum.loomFocus = true; else if (museum.state !== 'travel') museum.loomFocus = false; },
  // the dark (and on strong GPUs, blurred) surround that leaves only the CenterPiece ring clear: follows the ring on screen
  loomFocus([x, y, r], k) { let el = ui._lfEl; if (!el) { el = ui._lfEl = document.createElement('div'); el.id = 'loom-focus'; if (museum.gpu?.tier === 'high' && !DEVICE.mobile) el.classList.add('blur'); document.body.append(el); }
    el.style.opacity = k.toFixed(3); el.style.display = k > 0 ? 'block' : 'none';
    el.style.setProperty('--x', x.toFixed(1) + 'px'); el.style.setProperty('--y', y.toFixed(1) + 'px'); el.style.setProperty('--r', (r * 1.07).toFixed(1) + 'px'); },
  entered() { if (ui._hinted) return; ui._hinted = true; ui._waiting = true; setTimeout(() => { if (ui._waiting) ui.guide(ui.walkHint(), 0); }, 1200); },
  walked() { ui._waiting = false; clearTimeout(ui._idle); if ($('#guide')?.textContent === ui.walkHint()) ui.guide(null); },
  arrived() { clearTimeout(ui._idle); if ((ui._idleN || 0) >= 2) return;
    ui._idle = setTimeout(() => { if (museum.paused || document.body.classList.contains('case-open')) return; ui._idleN = (ui._idleN || 0) + 1; ui.guide(ui.idleHint(), 4500); }, 10000); },
  // under the arrows: where Back and Next lead
  navLabels(prev, next, atEnd) {
    const name = n => !n ? '' : n.kind === 'exhibit' ? (WORKS[n.work]?.title || '').split(':')[0] : n.kind === 'heart' ? 'CenterPiece' : n.kind === 'backroom' ? 'After Hours'
      : n.facing === 'backroom' ? 'After Hours' : (HALLS.find(h => h.id === n.facing)?.title || 'Rotunda');
    const L = $('#turn-left'), R = $('#turn-right'); if (!L || !R) return;
    L.classList.toggle('none', !prev); L.querySelector('.nl').textContent = prev ? 'Back' : ''; L.setAttribute('aria-label', prev ? 'Back to ' + name(prev) : 'Back');
    let nn = atEnd ? (museum.heartOpen ? 'Go in' : '') : name(next);
    if (!atEnd && next && next.kind === 'exhibit' && next.work === museum.exhibitObj?.userData?.id) nn = '';   // (another view of the same work: just Next)
    R.classList.toggle('none', !next && !atEnd); R.querySelector('.nl').textContent = atEnd && nn ? nn : 'Next';   // (2026-11-30, his call: just Next) R.setAttribute('aria-label', nn ? (atEnd ? 'Go into CenterPiece' : 'Next: ' + nn) : 'Next');
  },
  progress(p) {
    window.__loadP = Math.max(window.__loadP || 0, p);
    if (window.navgod && (window.navgod.allReady || (window.navgod.entryReady && performance.now() > 5000) || performance.now() > 11500)) window.__loadP = 1;   // (the first rooms in and 12 s gone, or 20 s: enter; the rest keeps loading inside)   // (ready to enter: the rest keeps loading inside)
    p = window.__loadP;   // never runs backwards
    const b = $('#enter-btn'); if (!b) return;
    b.style.setProperty('--p', p.toFixed(3));
    const ready = p >= .999;
    b.classList.toggle('ready', ready);
    window.__eye && window.__eye.setProgress(p);
    b.firstChild.textContent = ready ? 'Enter the museum ' : `Preparing the museum · ${Math.round(p * 100)}% `;
  },
  place(state, place, name, hint) {
    if (place && state !== 'travel' && museumRef?.entered) mark(place === 'rotunda' ? 'entered' : 'hall-' + place, name);
    body.dataset.state = state;
    $('#where-name').textContent = name;
    $('#where-hint').textContent = hint || '';
    $('#where-k').textContent = state === 'travel' ? 'travelling to' : state === 'map' ? '' : 'you are in';
    svg.querySelectorAll('[data-room]').forEach(n => n.classList.toggle('here', n.dataset.room === place));
    $('#back').textContent = state === 'exhibit' ? '← Step back' : '← The Rotunda';
    if (state === 'rotunda') ui.onRotunda && ui.onRotunda();
    if (state === 'backroom' && museum.atSeat) { ui.once('desk', DEVICE.mobile ? 'Sit back. Drag to look around the room.' : 'Sit back. Move the mouse to look around the room.', 900);
      if (museum.desk?.items?.some(it => !it.solid)) ui.once('ghosts', 'The faded pieces come alive once you\u2019ve seen their hall.', 6500); }
  },
  hover(text, on) { cursor.set(on); cursor.label(DEVICE.mobile ? '' : (text || '')); },   // (touch screens: no floating label under a finger)
  // the card for whatever you are facing in the rotunda
  focus(room, heart) {
    const card = $('#arch-card');
    if (!room && !heart) { card.classList.remove('on'); return; }
    const th = $('#ac-thumbs'); th.innerHTML = '';
    if (heart) {
      const open = museum.heartOpen;
      $('#ac-k').textContent = open ? 'you are facing the heart' : 'the heart · sealed';
      $('#ac-num').textContent = '♥'; $('#ac-title').textContent = 'CenterPiece';
      $('#ac-sub').textContent = open ? 'handmade works' : 'sealed · opens after After Hours';
      $('#ac-enter').firstChild.textContent = open ? 'Enter ' : 'Take the tour ';
      $('#ac-heart').textContent = 'Turn to the halls ↻';
    } else {
      const isBR = room.id === 'backroom';
      $('#ac-k').textContent = 'you are facing';
      $('#ac-num').textContent = isBR ? 'BR' : room.num; $('#ac-title').textContent = room.title;
      $('#ac-sub').textContent = isBR ? 'everything you saw' : `${room.works.length} works`;
      (room.works || []).slice(0, 4).forEach(id => { const im = new Image(); im.src = coverOf(id); im.alt = ''; th.append(im); });
      $('#ac-heart').textContent = 'Face the heart ♥';
      $('#ac-enter').firstChild.textContent = 'Enter ';
    }
    card.classList.remove('on'); void card.offsetWidth; card.classList.add('on');
  },
  grab(on) { body.classList.toggle('grabbing', on); },
  records(on) {   // Hall 05: at the turntable, choose which record plays
    if (!document.getElementById('warm-wash')) { const w = document.createElement('div'); w.id = 'warm-wash'; w.setAttribute('aria-hidden', 'true'); document.body.append(w); }   // (2026-12-11, his ask) the listening corner in warm lamp-light
    const el = $('#ex-records'); if (!el) return; el.hidden = !on; body.classList.toggle('records', !!on);
    if (on) ui.once('records', 'Pick a record to hear it. Each one has its own song.');
    if (on) { const rp = museum.recordPlayer, row = el.querySelector('.rec-row');
      if (rp && !row.children.length) rp.records.forEach((r, k) => { const b = document.createElement('button'); b.type = 'button'; b.title = `${r.title} · ${r.artist}`; b.setAttribute('aria-label', `Play ${r.title} by ${r.artist}`);
        b.innerHTML = `<img src="assets/wall/albums/sleeve_${r.file}.jpg" alt="">`; b.addEventListener('click', () => rp.play(k)); hoverable(b); row.append(b); });
      paintRecords(); }   // (2026-12-01) the record already plays from the moment you enter Hall 05; here you just pick another
  },
  decks(on) {   // (2026-12-26) After Hours, where the DJ stands: the records as small covers, and the button you hold and let go
    const el = $('#dj-panel'); if (!el) return; el.hidden = !on; body.classList.toggle('at-decks', !!on); if (!on) return; ui.deckRow();
    ui.once('decks', DEVICE.mobile ? 'Tap a cover to put it on. Turn the record by hand, or hold the button and let go.' : 'Pick a record. Turn it by hand, push a slider, or hold the button and let go.');
  },
  deckRow() {   // (2026-12-27) the covers and the button are made ahead, while you stand somewhere else: made on arrival they held a strong card up for ~0.3 s
    const el = $('#dj-panel'); if (!el) return; const D = museum.decks, row = el.querySelector('.dj-row'), sheet = D?.sheet?.image;
    if (sheet && !row.children.length) { const Q = sheet.width / 3, S = 112, order = D.order();
      for (const k of order) { const s = D.songs[k], b = document.createElement('button'), c = document.createElement('canvas'); b.type = 'button'; b.dataset.k = k; b.title = s.artist ? `${s.title}, ${s.artist}` : s.title; b.setAttribute('aria-label', `Play ${s.title}${s.artist ? ' by ' + s.artist : ''}`); c.width = c.height = S; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(sheet, (k % 3) * Q, (k / 3 | 0) * Q, Q, Q, 0, 0, S, S); b.append(c); b.addEventListener('click', () => { D.fan(false); D.pick(k); }); hoverable(b); row.append(b); }
      const paint = k => row.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.k === k)), h = $('#dj-hold'), hold = v => { D.press(v); };
      paint(D.sw ? D.sw.k : D.now); addEventListener('navgod-deck', e => paint(e.detail.k)); addEventListener('navgod-hold', e => { h.setAttribute('aria-pressed', !!e.detail); h.textContent = e.detail ? 'Let go' : 'Hold, then let go'; });
      h.addEventListener('pointerdown', e => { e.preventDefault(); try { h.setPointerCapture(e.pointerId); } catch (_) {} hold(true); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) h.addEventListener(n, () => hold(false)); h.addEventListener('contextmenu', e => e.preventDefault());
      h.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) hold(true); } }); h.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') hold(false); }); }
  },
  pages(st) {   // at a book in Hall 04
    if (!st) return; const T = ui.tapWord(), T1 = T[0].toUpperCase() + T.slice(1);
    ui.once(st.mode, st.mode === 'covers' ? `${T1} a cover to see it up close.` : st.mode === 'fold' ? `${T1} it to unfold it, the way the real piece opens.` : `${T1} the book to read it.`);
  },
  /* (2026-12-29) reading: everything else on the screen steps aside; the small pages lie in a row under the book. Press one and the book turns straight to it */
  reader(st, opened) {
    let R = $('#reader'); body.classList.toggle('reading', !!st); if (!st) { if (R) R.classList.remove('on'); ui.guide(null); return; }
    if (!R) { R = document.createElement('div'); R.id = 'reader'; R.innerHTML = '<div class="rd-row" role="group" aria-label="Pages"></div><button type="button" class="rd-x">Close</button>'; document.body.append(R);
      const x = R.querySelector('.rd-x'); x.addEventListener('click', () => museum.reader.close()); hoverable(x);
      const row = R.querySelector('.rd-row'); row.addEventListener('wheel', e => { if (row.scrollWidth > row.clientWidth) { e.stopPropagation(); row.scrollLeft += (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY); } }, { passive: true }); }
    const row = R.querySelector('.rd-row');
    if (R.dataset.id !== st.id) { R.dataset.id = st.id; R.dataset.mode = st.mode; row.textContent = ''; const S = st.sheet, a = st.mode === 'fold' ? 1.2 : st.W / st.H, cell = p => `<i style="background-image:url(${S.url});background-size:${S.cols * 100}% ${S.rows * 100}%;background-position:${S.cols > 1 ? (p % S.cols) / (S.cols - 1) * 100 : 0}% ${S.rows > 1 ? Math.floor(p / S.cols) / (S.rows - 1) * 100 : 0}%"></i>`;
      row.style.setProperty('--a', a.toFixed(4));
      for (let k = 0; k <= st.K; k++) { const P = st.mode === 'book' ? [2 * k - 1, 2 * k].filter(p => p >= 0 && p < st.N) : [k], b = document.createElement('button'); b.type = 'button'; b.innerHTML = P.map(cell).join('');
        b.setAttribute('aria-label', st.mode === 'covers' ? `Cover ${k + 1}` : st.mode === 'fold' ? `Step ${k + 1}` : k === 0 ? 'Front cover' : k === st.K ? 'Back cover' : `Pages ${2 * k} and ${2 * k + 1}`); b.addEventListener('click', () => museum.reader.jump(k)); hoverable(b); row.append(b); } }
    [...row.children].forEach((b, k) => b.setAttribute('aria-current', k === st.k)); const b = row.children[st.k];
    if (b && row.scrollWidth > row.clientWidth) row.scrollTo({ left: b.offsetLeft + b.offsetWidth / 2 - row.clientWidth / 2, behavior: opened ? 'auto' : 'smooth' });
    if (opened) { requestAnimationFrame(() => R.classList.add('on')); mark('read-' + st.id, WORKS[st.id]?.title); }
  },
  exhibit(id) {
    const panel = $('#exhibit');
    const ws = $('#work-sign');   // the work's name at the top
    if (!id) { panel.classList.remove('on'); $('#big-count').classList.remove('on'); ws?.classList.remove('on'); ui.dockLayout(); return; }
    setTimeout(() => ui.dockLayout(), 0); setTimeout(() => ui.dockLayout(), 400);
    const w = WORKS[id];
    if (museumRef?.entered) mark('work-' + id, w.title);
    if (!w.book) ui.once('case', 'The full story, from first sketch to final piece, is in the case study.', 1800);
    if (ws) { const t = w.title.split(':')[0]; if (ws.textContent !== t) { ws.classList.remove('on'); clearTimeout(ui._ws); ui._ws = setTimeout(() => { ws.textContent = t; ws.dataset.hall = hallOf(id) ? 'Hall ' + hallOf(id).num : id === 'castle' ? 'After Hours' : ''; ws.classList.add('on'); }, ws.textContent ? 250 : 0); } else ws.classList.add('on'); }
    $('#ex-cat').textContent = w.cat; $('#ex-title').textContent = w.title; $('#ex-desc').textContent = w.desc;
    panel.style.setProperty('--c', w.color);
    $('#ex-hex').textContent = w.color.toUpperCase();
    const i = ORDER.indexOf(id), next = ORDER[i + 1];
    $('#ex-count').textContent = `${String(i + 1).padStart(2, '0')} / ${String(ORDER.length).padStart(2, '0')}`;
    $('#ex-next-label').textContent = next ? WORKS[next].title.split(':')[0] : 'The Back Room';
    const how = BOOKS.has(id) && READ[w.book?.mode || 'book'];
    $('#ex-view').querySelector('span').textContent = w.video ? '▶' : '→';
    $('#ex-view').firstChild.textContent = how || (w.case ? 'case study ' : w.video ? 'Play the film ' : (w.n > 1 ? `View all ${w.n} pages ` : 'View the project '));
    panel.classList.add('on');
    // the big counter rolls each digit like an odometer
    const bc = $('#big-count'), num = String(i + 1).padStart(2, '0');
    bc.querySelectorAll('.d').forEach((el, k) => {
      if (!el.firstChild) el.innerHTML = '<span>' + [...'0123456789'].join('</span><span>') + '</span>';
      el.style.setProperty('--n', num[k]);
    });
    bc.querySelector('b').textContent = String(ORDER.length).padStart(2, '0');
    bc.classList.add('on');
  },
  journey(p) { const j = $('#journey'); if (j) j.style.setProperty('--p', p.toFixed(4)); },
  // the bridge to CenterPiece: butterfly <-> cocoon <-> CenterPiece's worm (see metamorph.js)
  cpArrive(pts, g) { cpWorm.hide(false); const w = cpWorm.win(); try { w && w.__ngArrive && w.__ngArrive(innerWidth / 2, innerHeight * .52, pts, g); } catch (e) {} },
  get creature() { return creature.ok ? creature : null; }, cursorCapture() { return cursor.capture(); }, cursorAdopt(p) { cursor.adopt(p); }, cursorPos() { return cursor.pos(); },
  cpWormGet() { return cpWorm.get(); }, cpWormHide(h) { cpWorm.hide(h); },
  cpLeave() { ui.centerpiece.sleep(false); const w = cpWorm.win(); try { w && w.__ngLeave && w.__ngLeave(innerWidth / 2, innerHeight * .6); } catch (e) {} },
  metaIn(x, y) { cursor.hide(true); cpWorm.pending = true; cpWorm.hide(true); const m = meta.inward(x, y); return { cocooned: m.cocooned, hatch: () => { m.onHandoff = () => { cpWorm.pending = false; cpWorm.hide(false); }; cpWorm.hide(true); return m.hatch(() => cpWorm.get()); } }; },
  metaOut() { cpWorm.hide(true); const m = meta.outward(() => cpWorm.get()); return { cocooned: m.cocooned, burst: async () => { await m.burst(); cursor.arrive(m.at[0], m.at[1], 900); cpWorm.hide(false); } }; },
  get film() { return film; }, cursorHide(h) { cursor.hide(h); }, cursorArrive(x, y) { cursor.arrive(x, y, 1000); },
  cursorLead(fn) { cursor.lead(fn); }, cursorInto(px, ms) { cursor.into(px, ms); }, cursorDive(ms) { cursor.dive(ms); }, cursorRelease(x, y) { cursor.release(x, y); },
  // CenterPiece opens as a layer over the museum (no page jump, no black): it loads while you fly to it, then fades up out of the dark
  centerpiece: (() => {
    let fr = null, ready = null;
    const make = () => {
      if (fr) return ready;
      fr = document.createElement('iframe'); fr.id = 'cp-frame'; fr.title = 'CenterPiece'; fr.src = 'centerpiece/index.html';
      fr.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0;z-index:60;opacity:0;pointer-events:none;transition:opacity .9s ease;background:#030303';
      ready = new Promise(r => fr.addEventListener('load', () => { if (cpWorm.pending) cpWorm.hide(true); r(); }, { once: true })); document.body.append(fr); return ready;   // the worm stays hidden until it hatches
    };
    const sleep = p => { try { if (fr && fr.contentWindow) fr.contentWindow.__ngPaused = !!p; } catch (e) {} };   // hidden, it does no work at all
    return {
      preload: () => DEVICE.mobile ? Promise.resolve() : make(), sleep,   // (phones and tablets never load it inside the museum: two 3D worlds at once closed the page)
      async show({ ripple = false, before } = {}) {
        mark('centerpiece', 'CenterPiece');
        if (DEVICE.mobile) {   // (2026-11-30) on phones and tablets CenterPiece opens as its own page: the museum's memory is freed first; its back button returns to the Rotunda
          try { sessionStorage.removeItem('ng-at'); sessionStorage.setItem('ng-cp', '1'); } catch (e) {}
          $('#veil')?.classList.add('on'); await new Promise(r => setTimeout(r, 450)); location.href = 'centerpiece/index.html'; return new Promise(() => {}); }
        await Promise.race([make(), new Promise(r => setTimeout(r, 9000))]); if (cpWorm.pending) cpWorm.hide(true); cursor.hide(true); sleep(false);
        before && before();
        if (ripple) water(fr, 1, 0, 1300);   // you come up through the surface: CenterPiece wobbles as it settles
        fr.style.opacity = '1'; fr.style.pointerEvents = 'auto'; try { fr.focus(); } catch (e) {} await new Promise(r => setTimeout(r, 950));
      },
      hide({ ripple = false } = {}) { if (!fr) return Promise.resolve(); if (ripple) water(fr, 0, 1, 950); fr.style.opacity = '0'; fr.style.pointerEvents = 'none'; return new Promise(r => setTimeout(() => { if (fr.style.opacity === '0') sleep(true); r(); }, 1000)); },
    };
  })(),
  flash() { const f = $('#flash'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); },
  leaveTo(url) { $('#veil').classList.add('on'); setTimeout(() => (location.href = url), 900); },
};

// a water surface: an SVG displacement whose strength eases between a and b (used as you pass through the ring)
const water = (() => {
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'); svg.setAttribute('width', 0); svg.setAttribute('height', 0); svg.style.position = 'absolute';
  svg.innerHTML = '<filter id="cp-water" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence id="cp-turb" type="fractalNoise" baseFrequency=".008 .014" numOctaves="2" seed="4"/><feDisplacementMap id="cp-disp" in="SourceGraphic" scale="0" xChannelSelector="R" yChannelSelector="G"/></filter>';
  document.body.append(svg);
  return (el, a, b, ms) => {
    const disp = svg.querySelector('#cp-disp'), turb = svg.querySelector('#cp-turb'), t0 = performance.now(); el.style.filter = 'url(#cp-water)';
    const step = now => { const k = Math.min(1, (now - t0) / ms), e = k * k * (3 - 2 * k), v = a + (b - a) * e;
      disp.setAttribute('scale', (v * 48).toFixed(1)); turb.setAttribute('baseFrequency', `${(.008 + .004 * Math.sin(now / 300)).toFixed(4)} ${(.014 + .004 * Math.cos(now / 260)).toFixed(4)}`);
      if (k < 1) requestAnimationFrame(step); else if (b === 0) el.style.filter = ''; };
    requestAnimationFrame(step);
  };
})();
const meta = createMetamorph();
/* the metamorphosis film (rendered in Blender): full screen, between the museum and CenterPiece.
   in + hatch going in; spin + emerge coming back. Each clip's last frame is the next one's first. */
const film = (() => {
  const box = document.createElement('div'); box.id = 'film';
  box.style.cssText = 'position:fixed;inset:0;z-index:70;background:#030303;opacity:0;transition:opacity .7s ease;pointer-events:none;display:none';
  document.body.append(box);
  const vids = {};
  const get = name => {
    if (vids[name]) return vids[name];
    const v = document.createElement('video'); v.src = `assets/film/clip_${name}.mp4`; v.muted = true; v.playsInline = true; v.preload = 'auto';
    v.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0'; box.append(v); return (vids[name] = v);
  };
  const ready = v => v.readyState >= 3 ? Promise.resolve(true) : Promise.race([new Promise(r => v.addEventListener('canplaythrough', () => r(true), { once: true })), new Promise(r => setTimeout(() => r(v.readyState >= 3), 8000))]);
  return {
    preload(names) { names.forEach(get); },
    el: get,   // the <video> itself, to play on the ring as a texture
    async can(names) { const ok = await Promise.all(names.map(n => ready(get(n)))); return ok.every(Boolean); },
    play(name, { fadeIn = false } = {}) {
      const v = get(name);
      const started = (async () => {
        await ready(v); v.currentTime = 0;
        if (fadeIn) { box.style.display = 'block'; void box.offsetWidth; box.style.opacity = '1'; }
        await v.play().catch(() => {});
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        v.style.opacity = '1'; Object.values(vids).forEach(o => { if (o !== v) { o.style.opacity = '0'; o.pause(); } });   // swap only once the new clip shows its first frame
      })();
      const near = sec => started.then(() => new Promise(r => { const chk = () => (v.ended || v.currentTime >= v.duration - sec) ? r() : requestAnimationFrame(chk); chk(); }));
      return { started, near, ended: near(.03) };
    },
    hide() { box.style.opacity = '0'; return new Promise(r => setTimeout(() => { box.style.display = 'none'; Object.values(vids).forEach(v => { v.pause(); v.style.opacity = '0'; }); r(); }, 750)); },
  };
})();
const cpWorm = {   // CenterPiece's own worm, inside its layer
  win: () => { const f = document.getElementById('cp-frame'); try { return f && f.contentWindow; } catch (e) { return null; } },
  get() { const w = this.win(); try { return w && w.__ngWorm ? w.__ngWorm() : null; } catch (e) { return null; } },
  hide(h) { const w = this.win(); try { if (w) w.__ngHide = h ? 1 : 0; } catch (e) {} },
};
const museum = (() => { try { return new Museum($('#world'), ui); } catch (e) { no3D(); throw e; } })();
museumRef = museum;
museum.renderer.domElement.addEventListener('webglcontextlost', () => {
  const n = (LOST?.n || 0) + 1, d = museum.entered && museum.journey ? museum.journey.s : null;
  const paper = document.createElement('div'); paper.style.cssText = 'position:fixed;inset:0;z-index:98;background:#ece8e2'; body.append(paper);   // (the loader's paper: it comes up next)
  const again = () => { if (n > 2) return no3D();
    try { sessionStorage.setItem('ng-lost', JSON.stringify({ d, t: Date.now(), n, back: true })); if (n > 1) sessionStorage.setItem('ng-light', '1'); } catch (e) { return no3D(); }
    location.reload(); };
  if (!document.hidden) setTimeout(again, 300);
  else document.addEventListener('visibilitychange', function f() { if (document.hidden) return; document.removeEventListener('visibilitychange', f); again(); });   // (in the background: when you come back to it)
});
{ const iv = setInterval(() => { ui.progress(0); if ((window.__loadP || 0) >= 1) clearInterval(iv); }, 400); }   // (2026-12-10) the 12 s / 20 s marks pass with no load event: look again every 0.4 s
// a two-finger tap on a touchpad counts as a right-click: over the museum's canvases Chrome then opened "Save image as / Copy image"
// and that menu swallowed the scroll, so the walk didn't move. No such menu over the drawing (text and links keep theirs).
addEventListener('contextmenu', e => { if (e.target instanceof HTMLCanvasElement) e.preventDefault(); }, true);
// back from CenterPiece: its own "back to studio" button (a message from the layer) or the browser's back button
addEventListener('message', e => { if (e.origin === location.origin && e.data === 'ng-back') { if (location.hash === '#centerpiece') history.back(); else museum.leavePavilion(); } });
addEventListener('popstate', () => { if (museum.state === 'centerpiece' && location.hash !== '#centerpiece') museum.leavePavilion(); });
window.navgod = museum; // handy for debugging in the console

/* ---------- controls ---------- */
$('#back').addEventListener('click', () => (museum.state === 'exhibit' ? museum.closeExhibit() : museum.goRotunda()));
$('#ex-close').addEventListener('click', () => museum.closeExhibit());
$('#cleanup').addEventListener('click', () => museum.desk.cleanUp());
document.querySelectorAll('#mood button').forEach((b, i) => b.addEventListener('click', () => {
  museum.setMood(i);
  document.querySelectorAll('#mood button').forEach(x => x.setAttribute('aria-pressed', x === b));
}));
$('#logo').addEventListener('click', e => { e.preventDefault(); if (museum.state !== 'rotunda') museum.goRotunda(); });
function hoverable(b) {
  b.addEventListener('pointerenter', () => cursor.set(true));
  b.addEventListener('pointerleave', () => cursor.set(false));
}
document.querySelectorAll('button, #logo').forEach(hoverable);
document.addEventListener('click', e => { if (e.target.closest('button')) sound.click(); });
// sound toggle (off by default; the first click also unlocks audio in the browser)
const sndBtns = [...document.querySelectorAll('.snd')];
const paintSnd = () => sndBtns.forEach(b => { b.setAttribute('aria-pressed', sound.on); b.querySelector('b').textContent = sound.on ? 'on' : 'off'; });
sndBtns.forEach(b => b.addEventListener('click', async e => { e.stopPropagation(); await sound.toggle(); paintSnd(); }));
paintSnd();
// if sound was left on last time, start it with the first interaction
if (sound.on) addEventListener('pointerdown', () => sound.set(true), { once: true });

// "you are here" dot on the map while walking around the heart
(function track() {
  if (body.classList.contains('in-museum') && museum.state !== 'centerpiece' && museum.camera) {   // (2026-12-09) where you really are, everywhere
    const p = museum.camera.position, x = (p.x * 100 / 15 * MK).toFixed(1), y = (p.z * 100 / 15 * MK).toFixed(1);
    if (you.getAttribute('cx') !== x || you.getAttribute('cy') !== y) { you.setAttribute('cx', x); you.setAttribute('cy', y); } you.style.opacity = Math.hypot(p.x, p.z) < 60 ? 1 : 0;
  } else you.style.opacity = 0;
  requestAnimationFrame(track);
})();

/* =========================================================
   THE PROJECT GALLERY (lightbox)
   ========================================================= */
/* no page zoom on the museum itself (2026-11-29): a pinch re-drew the whole page bigger and phones ran out of memory and reloaded it.
   The artwork has its own pinch zoom (world.js bindInput); case studies keep theirs (their own page, in the overlay). */
if (DEVICE.mobile) { addEventListener('gesturestart', e => { if (!CS.open) e.preventDefault(); }); addEventListener('touchmove', e => { if (e.touches.length > 1 && !CS.open) e.preventDefault(); }, { passive: false }); }
addEventListener('wheel', e => { if (e.ctrlKey && !CS.open) e.preventDefault(); }, { passive: false });   // a trackpad pinch on a laptop
/* a finished project opens its case study over the museum (an iframe), everything else the lightbox */
const CS = { el: null, open: false, song: false };   // (song: a case study plays its own song, so the halls go quiet)
function openWork(id) { const url = caseOf(id); if (url) openCase(url); else { mark('case-' + id, WORKS[id]?.title); openLightbox(id); } }
function openCase(url) {
  if (!CS.el) {
    CS.el = document.createElement('div'); CS.el.id = 'case';
    CS.el.innerHTML = '<iframe title="Case study"></iframe><button type="button" class="case-x" aria-label="Back to the museum">Back to the museum</button>';
    document.body.append(CS.el); CS.el.querySelector('.case-x').addEventListener('click', closeCase); hoverable(CS.el.querySelector('.case-x'));
  }
  { const fr = CS.el.querySelector('iframe'), u = url + '&embed=1'; try { fr.contentWindow.location.replace(u); } catch (e) { fr.src = u; } }   // (replace: the case study's page adds no step of its own to the back history)
  CS.open = true; CS.el.hidden = false; museum.paused = true;
  try { history.pushState({ ngCase: 1 }, '', location.pathname + location.search + '#case'); } catch (e) {}   // (2026-11-30) the phone's back gesture closes the case study and leaves you where you opened it   // (the museum rests while you read: less heat, less memory pressure on a phone)
  requestAnimationFrame(() => CS.el.classList.add('on'));
}
function closeCase(fromBack) { if (!CS.open) return; if (!fromBack && history.state?.ngCase) { history.back(); return; }   // (its own back step is used up, so a later back never reopens it)
  CS.open = false; CS.song = false; museum.paused = false; CS.el.classList.remove('on'); setTimeout(() => { if (!CS.open) { CS.el.hidden = true; try { CS.el.querySelector('iframe').contentWindow.location.replace('about:blank'); } catch (e) {} } }, 450); }
addEventListener('popstate', () => { if (CS.open && !history.state?.ngCase) closeCase(true); });
addEventListener('message', e => { if (e.data === 'navgod-close-case') closeCase(); else if (e.data === 'navgod-song-on' || e.data === 'navgod-song-off') CS.song = e.data === 'navgod-song-on'; });
addEventListener('navgod-open-work', e => openWork(e.detail));   // the last page of a book in Hall 04
addEventListener('keydown', e => { if (e.key === 'Escape' && CS.open) { e.stopImmediatePropagation(); closeCase(); } }, true);

const lb = $('#lightbox'), LB = { id: null, i: 0, items: [], open: false };
function itemsOf(id) {
  const w = WORKS[id];
  if (w.video) return [{ video: `assets/projects/${id}/${w.video}`, thumb: coverOf(id) }];
  if (w.n) return Array.from({ length: w.n }, (_, k) => ({ img: pageOf(id, k + 1) }));
  if (w.cover !== false) return [{ img: coverOf(id) }];
  return [{ empty: true }];
}
function openLightbox(id, start = 0) {
  const w = WORKS[id];
  LB.id = id; LB.items = itemsOf(id); LB.open = true;
  $('#lb-cat').textContent = w.cat; $('#lb-title').textContent = w.title;
  lb.style.setProperty('--c', w.color);
  const th = $('#lb-thumbs'); th.innerHTML = '';
  LB.items.forEach((it, k) => {
    const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', `Page ${k + 1}`);
    if (it.img || it.thumb) { const im = new Image(); im.loading = 'lazy'; im.src = it.img || it.thumb; im.alt = ''; b.append(im); }
    b.addEventListener('click', () => show(k)); hoverable(b); th.append(b);
  });
  th.hidden = LB.items.length < 2; $('#lb-prev').hidden = $('#lb-next').hidden = LB.items.length < 2;
  show(start);
  lb.hidden = false; requestAnimationFrame(() => lb.classList.add('on'));
  museum.paused = true; // give the GPU a rest while you look at the work
  museum.visited.add(id); try { sessionStorage.setItem('ng-visited', JSON.stringify([...museum.visited])); } catch (e) {}
  $('#lb-close').focus({ preventScroll: true });
}
function show(i) {
  const n = LB.items.length; LB.i = (i + n) % n;
  const it = LB.items[LB.i], media = $('#lb-media');
  media.querySelectorAll('video').forEach(v => v.pause());
  media.innerHTML = '';
  if (it.video) {
    const v = document.createElement('video'); v.src = it.video; v.controls = true; v.autoplay = true; v.playsInline = true; v.loop = true; media.append(v);
  } else if (it.img) {
    const im = new Image(); im.decoding = 'async'; im.alt = `${WORKS[LB.id].title}, page ${LB.i + 1}`; im.src = it.img;
    im.className = 'loading'; im.onload = () => im.classList.remove('loading'); media.append(im);
    [1, -1].forEach(d => { const nx = LB.items[(LB.i + d + n) % n]; if (nx.img) new Image().src = nx.img; });
  } else media.innerHTML = '<p class="lb-empty">The renders for this piece arrive in the art phase.</p>';
  $('#lb-count').textContent = n > 1 ? `${LB.i + 1} / ${n}` : '';
  $('#lb-thumbs').querySelectorAll('button').forEach((b, k) => { b.classList.toggle('on', k === LB.i); if (k === LB.i) b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }); });
}
function closeLightbox() {
  if (!LB.open) return; LB.open = false;
  $('#lb-media').querySelectorAll('video').forEach(v => v.pause());
  lb.classList.remove('on'); setTimeout(() => { lb.hidden = true; $('#lb-media').innerHTML = ''; }, 350);
  if (!IX.open) museum.paused = false;
}
$('#lb-close').addEventListener('click', closeLightbox);
$('#lb-prev').addEventListener('click', () => show(LB.i - 1));
$('#lb-next').addEventListener('click', () => show(LB.i + 1));
$('#lb-museum').addEventListener('click', () => { const id = LB.id; closeLightbox(); closeIndex(); museum.paused = false; museum.goExhibit(id); });
{ // swipe on phones
  let sx = null;
  $('#lb-stage').addEventListener('pointerdown', e => { sx = e.clientX; });
  $('#lb-stage').addEventListener('pointerup', e => { if (sx !== null && Math.abs(e.clientX - sx) > 50) show(LB.i + (e.clientX < sx ? 1 : -1)); sx = null; });
}

/* =========================================================
   ALL WORKS (index)
   ========================================================= */
const ix = $('#index'), IX = { open: false, built: false };
function buildIndex() {
  const grid = $('#index-grid');
  const section = (num, title, ids, extra) => {
    const s = document.createElement('section');
    s.innerHTML = `<h3><b>${num}</b>${title}<small>${ids.length ? ids.length + (ids.length > 1 ? ' works' : ' work') : ''}</small></h3><div class="cards"></div>`;
    const cards = s.querySelector('.cards');
    ids.forEach(id => {
      const w = WORKS[id], c = document.createElement('button'); c.type = 'button'; c.className = 'card'; c.style.setProperty('--c', w.color);
      c.innerHTML = `<span class="thumb">${w.cover === false ? `<em>${w.title}</em>` : `<img loading="lazy" alt="" src="${coverOf(id)}">`}${w.video ? '<i class="play">▶</i>' : ''}</span><b>${w.title}</b><small>${w.cat}${w.n > 1 ? ` · ${w.n} pages` : w.video ? ' · film' : ''}</small>`;
      c.addEventListener('click', () => openWork(id)); hoverable(c); cards.append(c);
    });
    if (extra) cards.append(extra);
    grid.append(s);
  };
  HALLS.forEach(h => section(h.num, h.title, h.works.filter(id => !WORKS[id]?.hidden)));
  const heart = document.createElement('button'); heart.type = 'button'; heart.className = 'card heart';
  heart.innerHTML = `<span class="thumb"><img loading="lazy" alt="" src="assets/centerpiece/gate.jpg"><i class="play">♥</i></span><b>CenterPiece</b><small>Handmade works · enter the heart</small>`;
  heart.addEventListener('click', () => { closeIndex(); museum.paused = false; museum.enterHeart(); }); hoverable(heart);
  section('♥', 'The Heart', [], heart);
  IX.built = true;
}
function openIndex() {
  if (!IX.built) buildIndex();
  IX.open = true; ix.hidden = false; requestAnimationFrame(() => ix.classList.add('on'));
  museum.paused = true; $('#index-close').focus({ preventScroll: true });
}
function closeIndex() {
  if (!IX.open) return; IX.open = false;
  ix.classList.remove('on'); setTimeout(() => (ix.hidden = true), 350);
  if (!LB.open) museum.paused = false;
}
$('#index-btn').addEventListener('click', openIndex);
$('#index-close').addEventListener('click', closeIndex);

// overlays get the keyboard first
addEventListener('keydown', e => {
  if (LB.open) {
    if (e.key === 'Escape') closeLightbox();
    else if (e.key === 'ArrowRight') show(LB.i + 1);
    else if (e.key === 'ArrowLeft') show(LB.i - 1);
    else return;
    e.stopImmediatePropagation(); e.preventDefault();
  } else if (IX.open && e.key === 'Escape') { closeIndex(); e.stopImmediatePropagation(); }
  else if (!IX.open && (e.key === 'i' || e.key === 'I') && body.classList.contains('in-museum') && !body.classList.contains('credits')) openIndex();   // (not on the last page: people write a note there)
}, true);

/* =========================================================
   THE TOUR + walking work to work
   ========================================================= */
const tour = createTour({ museum, ui, $, body, ORDER, WORKS, hallOf });
const contact = createContact({ museum, body });   // compass (bottom-left) + about (the name split)
$('#tour-btn').addEventListener('click', () => tour.toggle());
$('#turn-left').addEventListener('click', () => museum.navStep(-1));   // the side arrows: one step back / forward along the walk
$('#turn-right').addEventListener('click', () => museum.navStep(1));
$('#ac-enter').addEventListener('click', () => (museum.ring.h > .5 && !museum.heartOpen) ? tour.start(0) : museum.enterFocus());
$('#to-heart').addEventListener('click', () => museum.enterHeart());
$('#cp-enter').addEventListener('click', () => { ui.atHeart(false); museum.journeyEnd(); }); hoverable($('#cp-enter'));
$('#ac-heart').addEventListener('click', () => museum.toggleHeart());
$('#ex-view').addEventListener('click', () => { if (museum.atBook) museum.readBook(); else if (museum.currentWork) openWork(museum.currentWork); });
$('#ex-next').addEventListener('click', () => museum.journeyStep(1, true));
$('#ex-prev').addEventListener('click', () => museum.journeyStep(-1, true));
// Hall 05's turntable (2026-12-10 rework, his call): one player per record, kept alive. The record ON THE TURNTABLE is the only one heard,
// read from the turntable itself every frame, so the song and the spinning disc can never disagree. Swapping records crossfades; walking
// out lets it fade and pauses it where it was; walking back in, the same record carries on, swelling as you come in (sound switch on or off).
const SONG_HALL = 'redesign';
music.setPresence(id => CS.song ? 0 : museum.roomPresence(id));
onPlace = () => {};
function paintRecords() { const k = museum.recordPlayer?.k ?? 0; document.querySelectorAll('#ex-records button').forEach((b, i) => b.setAttribute('aria-pressed', i === k)); }
{ const decks = [], REC_VOL = .85; let last = performance.now();
  (function tick(now) {
    const dt = Math.min(.1, (now - last) / 1000); last = now;
    const rp = museum.recordPlayer, here = rp && !CS.song ? museum.roomPresence(SONG_HALL) : 0;
    if (rp) rp.records.forEach((r, i) => {
      const want = i === (rp.playing ?? rp.k) && r.song ? REC_VOL * here : 0;   // (2026-12-11, his ask) the song changes when the needle drops, not on the click
      let d = decks[i]; if (!d) { if (want <= 0 && i !== rp.next) return; const a = new Audio(r.song); a.preload = 'auto'; a.loop = true; setVol(a, 0); d = decks[i] = { a, v: 0 }; }
      if (want > 0 && d.a.paused) d.a.play().catch(() => {});
      const rate = want > d.v ? .9 : 1.4;   // (per second: about a second up, a little quicker down: a swap is a crossfade)
      d.v = want > d.v ? Math.min(want, d.v + rate * dt) : Math.max(want, d.v - rate * dt);
      setVol(d.a, d.v * d.v / REC_VOL);
      if (d.v <= 0 && want <= 0 && !d.a.paused) d.a.pause();
    });
    requestAnimationFrame(tick);
  })(last); }
addEventListener('navgod-record', () => paintRecords());

/* ---------- quality switch + integrated-GPU hint ---------- */
{
  let saved = null; try { saved = localStorage.getItem('ng-quality'); } catch (e) {}
  const current = saved || 'auto';
  document.querySelectorAll('#quality button').forEach(b => {
    b.setAttribute('aria-pressed', b.dataset.q === current);
    b.title = b.dataset.q === 'auto' ? `Auto (detected: ${museum.gpu.auto === 'high' ? 'High' : 'Fast'})` : '';
    b.addEventListener('click', () => {
      try { b.dataset.q === 'auto' ? localStorage.removeItem('ng-quality') : localStorage.setItem('ng-quality', b.dataset.q); } catch (e) {}
      location.href = location.pathname + '#rotunda'; location.reload();
    });
  });
  let dismissed = false; try { dismissed = !!sessionStorage.getItem('ng-gpu-hint'); } catch (e) {}
  if (museum.gpu.integrated && museum.gpu.tier === 'low' && !DEVICE.mobile && !dismissed) {
    const h = $('#gpu-hint'); h.hidden = false;
    $('#gpu-hint-x').addEventListener('click', () => { h.hidden = true; try { sessionStorage.setItem('ng-gpu-hint', 1); } catch (e) {} });
  }
  console.info(`[NavGod] GPU: ${museum.gpu.gpu || 'unknown'} → ${museum.gpu.tier} quality`);
}

/* ---------- start ---------- */
/* (2026-12-29, his pick: "the eye opens", the ending the other way round) the page starts as a shut eye; it opens a little, blinks, and opens wide on the
   plan of the museum, whose red ring is its iris. It plays while the museum loads and adds no waiting: only transforms, moved by the compositor. */
async function openEye() {
  const d0 = $('#lid0'); if (!d0) return;
  let lids; const drop = () => { lids?.remove(); d0.remove(); };
  try {
    const W = innerWidth, H = innerHeight, m = Math.min(W, H), far = Math.max(W * 3.4, H * 3.4);
    lids = createLids({ z: 97 }); lids.set(m * 1.1, 0, 0); d0.style.animation = 'none';
    await Promise.race([topviewReady(), new Promise(r => setTimeout(r, 1600))]); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); d0.remove();
    await Promise.race([new Promise(r => setTimeout(r, 4200)), lids.play([
      [0, m * 1.0, 0, 0, 'cubic-bezier(.3,0,.3,1)'], [.24, m * 1.12, m * .13, m * .10, 'cubic-bezier(.5,0,.6,1)'], [.36, m * 1.12, m * .11, m * .09, 'cubic-bezier(.6,0,.7,.4)'],
      [.45, m * 1.12, 0, 0, 'cubic-bezier(.3,0,.5,1)'], [.5, m * 1.12, 0, 0, 'cubic-bezier(.45,0,.2,1)'], [.76, m * 1.7, m * .44, m * .42, 'cubic-bezier(.5,0,.75,.5)'], [1, far, H * 1.5, H * 1.5]], 2700)]);
  } catch (e) {} drop();
}
if (toRotunda || fromHeart) { $('#lid0')?.remove(); primeFlock(); }
if (toRotunda) {
  /* (2026-12-06) back in after a reload: the ink plan holds the screen while everything loads, exactly as on a first visit,
     and you are put back at your stop only when it is all in. (Before, the museum opened at once and the last loading step
     waited for you to stand still at a work: up to 2 minutes of halls still arriving while you walked.) */
  $('#intro').remove(); $('#intro-ui').remove();
  museum.paused = true;
  const t0 = seen(), gaveUp = () => seen() - t0 > (resume != null ? 16000 : 11000);   // (put back at a stop in a far hall: that hall has to be complete too, so the plan stays until everything is in, or 16 s)
  const plan = createLoader({ progress: () => window.__loadP || 0, ready: () => museum.allReady || (resume == null && museum.entryReady && seen() - t0 > 5000) || gaveUp(), sound });
  const go = () => {
    if (document.hidden || (plan.active && !gaveUp())) return setTimeout(go, 120);   // (never in while nobody is looking)
    plan.skip();
    museum.paused = false; body.classList.add('in-museum');
    museum.startAtRotunda();
    if (resume != null) museum.resumeAt(resume);
  };
  go();
} else if (fromHeart) {
  $('#intro').remove(); $('#intro-ui').remove();
  body.classList.add('in-museum');
  $('#veil').classList.add('on', 'instant');
  requestAnimationFrame(() => { $('#veil').classList.remove('instant'); $('#veil').classList.remove('on'); });
  museum.returnFromHeart();
} else {
  museum.paused = true;
  const introCanvas = $('#intro');
  const start = ringPx => {
    museum.paused = false;
    body.classList.add('in-museum');
    // (2026-12-09, his call) in through the map: the picture of the museum seen from above comes out of the corner to the middle;
    // the navgod butterflies circle it, then land along its walls and fade; it dissolves into the museum, lying exactly under it,
    // and you come down into the Rotunda (the closing credits, in reverse)
    const m = morph, flies = !!m?.swarm;
    const plan = waiting && !waiting.destroyed && waiting.canvas.isConnected ? waiting : createLoader({ settled: true, z: 22, light: museum.gpu?.tier === 'low' && !DEVICE.mobile });
    const there = plan === waiting ? plan.enter(1500) : Promise.resolve();
    const wait = ms => new Promise(r => setTimeout(r, ms)), nextFrame = () => new Promise(r => requestAnimationFrame(r));
    // the paper map and the butterflies on it follow the camera's own first metres (turn, zoom), so the hand-over to the 3D picture cannot be seen
    const seen2 = [plan.canvas, document.getElementById('name-morph')].filter(Boolean); plan.move = (r, k) => { for (const c of seen2) if (c.isConnected) c.style.transform = `rotate(${r.toFixed(5)}rad) scale(${k.toFixed(5)})`; };
    // a plain sheet of the same paper behind the map: turned a little, its corners stay covered and no edge line shows (it was a huge shadow before: a hairline ran along the edge)
    const sheet = document.createElement('div'); sheet.style.cssText = `position:fixed;inset:0;overflow:hidden;pointer-events:none;background:#ece8e2;z-index:${getComputedStyle(plan.canvas).zIndex}`; let laid = false;
    setTimeout(() => { if (!laid && plan.canvas.isConnected) { laid = true; plan.canvas.before(sheet); sheet.append(plan.canvas); } }, 950);
    const dis0 = plan.dissolve, fade0 = plan.fade; plan.dissolve = ms => { sheet.style.background = 'none'; return dis0(ms); };
    if (fade0) plan.fade = ms => { fade0(ms); if (!laid) return; plan.canvas.style.transition = 'none'; plan.canvas.style.opacity = 1; sheet.style.transition = `opacity ${ms}ms ease`; sheet.style.opacity = 0; setTimeout(() => sheet.remove(), ms + 80); };   // (map and paper go as one: no corners showing)
    plan.held = (async () => {
      if (!flies) { await there; await wait(700); return; }
      const t0 = performance.now(); await there;
      while (!m.swarm.planLanded && performance.now() - t0 < 5200) await nextFrame();
      for (let f0 = performance.now(), k = 0; k < 1; ) { await nextFrame(); k = Math.min(1, (performance.now() - f0) / 800); m.swarm.planFade(1 - k * k * (3 - 2 * k)); }
      m.destroy();
    })();
    museum.introFromMap(ringPx, plan);
  };
  const intro = window.__eye = createEye(introCanvas, {
    onEnter(ringPx) {
      morph && morph.skip();
      cursor.hide(true);   // the swarm becomes the eye; one butterfly will fly out of the iris and become the cursor
      setTimeout(() => cursor.hide(false), 3500);   // (a safety net, if that moment never comes)
      // the pupil opens and the museum is already there behind it: you fall through into the oculus
      $('#intro-ui').classList.add('gone');
      sound.whoosh && sound.whoosh(2.4);
      start(ringPx);
    },
    covered: () => !!(morph?.swarm && waiting && !waiting.destroyed),   // the map's paper takes over
    onBeat() { sound.heartbeat(); },
    onBlink() { sound.blink(); },
    onHover(on) { cursor.set(on); cursor.label(on ? 'Look closer · enter' : ''); if (on) sound.click(); },
    onDone() { introCanvas.remove(); $('#intro-ui').remove(); window.__eye = null; if (!morph?.planning) morph && morph.destroy(); },   // (drawing the plan: main ends it)
  });
  // first the full name, then NAV + GOD (the intro buttons wait for it)
  let morph = null, waiting = null;
  if (intro) {
    openEye();
    $('#intro-ui').classList.add('waiting'); const t0 = seen(), gaveUp = () => seen() - t0 > 11000, early = () => museum.entryReady && seen() - t0 > 5000;   /* (then ~4.5 s of the name: Enter at ~12-13 s; never past ~20 s, the name included) */   // (2026-12-10, his call: 12-14 s, never over 20 s, even on slow wifi; whatever is left keeps loading inside, in walking order)
    // the waiting room: a visitor pass that gets a stamp per hall, butterflies to catch, letters to throw (until the museum is ready)
    waiting = createLoader({ light: museum.gpu?.tier === 'low' && !DEVICE.mobile, corner: mapCorner, progress: () => window.__loadP || 0, ready: () => museum.allReady || early() || gaveUp(), sound,   /* (2026-11-29: the plan stays until EVERYTHING is in, so the name hands straight over to 'Enter': no 'Preparing the museum' wait after it) */ lineAt: () => morph && morph.lineAt && morph.lineAt() });
    morph = playNameMorph(intro.layout, { sound, view: intro.view, quietHold: true, lineReady: true, swarm: true, onGuide: (gx, gy) => cursor.arrive(gx, gy), hold: () => (!museum.allReady && !early() && !gaveUp()) || waiting.active, progress: () => window.__loadP || 0, onDone: () => { $('#intro-ui').classList.remove('waiting'); body.classList.add('qv-on'); } });
  }
  if (!intro) {
    introCanvas.remove(); body.classList.add('no-fluid', 'qv-on');
    $('#intro-ui').querySelector('.intro-hint').innerHTML = '<button id="enter-fallback">Enter NavGod</button>';
    $('#enter-fallback').addEventListener('click', () => { $('#intro-ui').remove(); start(); });
  }
  $('#skip').addEventListener('click', () => intro ? intro.enter() : $('#enter-fallback').click());
  $('#enter-btn').addEventListener('click', () => intro ? intro.enter() : $('#enter-fallback').click());
}

/* the eye in the logo follows the cursor */
{
  const o = $('#logo .o');
  if (o) addEventListener('pointermove', e => {
    const r = o.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2), L = Math.hypot(dx, dy) || 1, k = Math.min(1, L / 300);
    o.style.setProperty('--lx', (dx / L * k * 2.6).toFixed(2)); o.style.setProperty('--ly', (dy / L * k * 2.6).toFixed(2));
  });
}
