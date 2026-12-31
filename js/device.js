/* Phones and tablets (any brand: iPhone, Android, iPad, Android tablets): what kind of device this is, and lighter images for them.
   Imported first by main.js, so every image the museum asks for afterwards goes through it.
   Test on the laptop with ?device=phone or ?device=tablet. */
import * as THREE from 'three';
import { MOBILE_IMAGES } from './mobile-list.js';
import * as WL from './webp-list.js';
const WEBP = WL.WEBP, WEBP_M = WL.WEBP_M, STREAM = WL.STREAM || new Set();

function detect() {
  let forced = null; try { forced = new URLSearchParams(location.search).get('device'); } catch (e) {}
  if (forced === 'desktop') return 'desktop';
  if (forced === 'phone' || forced === 'tablet') return forced;
  const coarse = matchMedia('(pointer: coarse)').matches && !matchMedia('(pointer: fine)').matches;
  const iPadOS = /Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1;   // iPads say they are Macs
  const mobileUA = /Android|iPhone|iPad|iPod|Mobile|Tablet|Silk|Kindle/i.test(navigator.userAgent);
  if (!(coarse || iPadOS || (mobileUA && navigator.maxTouchPoints > 0))) return 'desktop';
  const short = Math.min(screen.width, screen.height);
  return short < 600 ? 'phone' : 'tablet';
}

export const DEVICE = { kind: detect() };
DEVICE.mobile = DEVICE.kind !== 'desktop';

/* (2026-12-11) phones and tablets crashed right after loading: the drawn textures (marble, signs, walls) held ~230 MB on the graphics card
   and as much again in memory. Here every large picture is shrunk before it is uploaded (drawn canvases to 512 px a side on phones,
   1024 x 512 on tablets; photos over 1024 px to 1024), and once the museum is ready the full-size canvases that were never redrawn are freed. */
if (DEVICE.mobile) {
  const phone = DEVICE.kind === 'phone', LIM_C = phone ? 512 * 512 : 1024 * 512, LIM_I = phone ? 1024 * 1024 : 2048 * 1024, big = new Set();
  const area = im => (im.width || 0) * (im.height || 0);
  const shrink = t => {
    const src = t._full || t.image; if (!src || t.isCompressedTexture || t.isVideoTexture || t.isDataTexture) return;
    const isC = typeof HTMLCanvasElement !== 'undefined' && src instanceof HTMLCanvasElement, isI = !isC && ((typeof ImageBitmap !== 'undefined' && src instanceof ImageBitmap) || (typeof HTMLImageElement !== 'undefined' && src instanceof HTMLImageElement && src.complete && src.naturalWidth));
    const lim = src.__lim || (isC ? LIM_C : LIM_I);   /* (2026-12-28: __lim = a drawing that needs more: the ring's live weave, updated in strips, never got its new parts once shrunk and froze or went black; the floor veins broke into dots) */
    if (!(isC || isI) || !area(src) || area(src) <= lim) return;
    t._full = src; t._ups = (t._ups || 0) + 1;
    const k = Math.sqrt(lim / area(src)), c = t._small || (t._small = document.createElement('canvas'));
    c.width = Math.max(1, Math.round(src.width * k)); c.height = Math.max(1, Math.round(src.height * k)); c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
    t.image = c; if (isC) big.add(t); else { t._full = null; src.close?.(); }   /* (2026-12-20) the big original goes at once: it stayed in memory, one more per picture at every stop */
  };
  const d = Object.getOwnPropertyDescriptor(THREE.Texture.prototype, 'needsUpdate');
  if (d && d.set) Object.defineProperty(THREE.Texture.prototype, 'needsUpdate', { configurable: true, get: d.get, set(v) { if (v === true && this._freed) { if (!(this.image instanceof HTMLElement || this.image instanceof ImageBitmap)) return; this._freed = false; } if (v === true) { try { shrink(this); } catch (e) {} } d.set.call(this, v); } });
  DEVICE.freeCanvases = () => { let n = 0; for (const t of big) if (t._ups === 1 && t._full) { t._full.width = t._full.height = 0; t._full = null; n++; } big.clear(); return n; };
}
else {   // (2026-12-26) computers: a drawing whose canvas was let go (world.freePictures) is on the card already; it must never be sent again, empty
  const d = Object.getOwnPropertyDescriptor(THREE.Texture.prototype, 'needsUpdate');
  if (d && d.set) Object.defineProperty(THREE.Texture.prototype, 'needsUpdate', { configurable: true, get: d.get, set(v) { if (v === true && this._freed) { if (!(this.image instanceof HTMLElement || this.image instanceof ImageBitmap)) return; this._freed = false; } d.set.call(this, v); } });
}
document.documentElement.dataset.device = DEVICE.kind;   // CSS: html[data-device=phone] ...

// the best file to fetch for an image: phones/tablets the lighter copy (m/), and every device a high-quality WebP when there is one
// (w/ full size, mw/ the phone copies: ~half the bytes, no visible difference; made by tools/make_webp.py)
const norm = u => { try { const a = new URL(u, location.href); return a.origin === location.origin ? a.pathname.replace(/^\//, '') : null; } catch (e) { return null; } };
const webp = p => p.replace(/\.(jpe?g|png)$/i, '.webp');
export function mob(url) {
  if (typeof url !== 'string') return url;
  const p = norm(url); if (!p) return url;
  if (DEVICE.mobile && MOBILE_IMAGES.has(p)) return WEBP_M.has(p) ? 'mw/' + webp(p) : 'm/' + p;
  return WEBP.has(p) ? 'w/' + webp(p) : url;
}
const full = url => { const p = norm(url); return !p ? url : STREAM.has(p) ? 's/' + webp(p) : WEBP.has(p) ? 'w/' + webp(p) : url; };   // what a phone streams in at a work: 1024 px (s/), else the full one
{
  for (const C of [THREE.ImageLoader, THREE.ImageBitmapLoader, THREE.TextureLoader]) {
    const load = C.prototype.load;
    C.prototype.load = function (url, ...rest) {
      const u = DEVICE.raw ? url : mob(url), r = load.call(this, u, ...rest);
      if (r && r.isTexture && DEVICE.mobile && u !== url && !DEVICE.raw) r.userData.fullSrc = full(url);   // remembered: the work you stand at streams its full-size picture back in (world.sharpen)
      return r;
    };
  }
}
// every device: a picture is handed over only once it is DECODED (off the main thread, img.decode()); a texture whose picture is still
// encoded gets decoded inside the upload, on the main thread (measured: a single packaging PNG froze the walk ~3 s)
{ const load = THREE.ImageLoader.prototype.load;
  THREE.ImageLoader.prototype.load = function (url, onLoad, onProgress, onError) {
    return load.call(this, url, onLoad && (img => { const go = () => onLoad(img); img.decode ? img.decode().then(go, go) : go(); }), onProgress, onError);
  };
}
// load the real, full-size file (no lighter copy): used to stream in the picture of the work you are looking at
export function loadFull(loader, url, onLoad, onErr) { url = full(url); DEVICE.raw = true; try { return loader.load(url, onLoad, undefined, onErr); } finally { DEVICE.raw = false; } }

// (2026-12-10) iPhone / iPad: Safari ignores audio.volume (it always reads 1), so the room songs started at full volume and never faded,
// and the lounge TV never stopped. There the volume goes through a Web Audio gain instead; everywhere else it is the element's own volume.
export const VOL_FIXED = (() => { try { const a = document.createElement('audio'); a.volume = .5; return Math.abs(a.volume - .5) > .01; } catch (e) { return false; } })();
let AC = null;
const wakeAC = () => { if (AC && AC.state !== 'running') AC.resume().catch(() => {}); };
if (VOL_FIXED) for (const ev of ['pointerdown', 'touchend', 'keydown']) addEventListener(ev, wakeAC, { passive: true });
export function setVol(el, v) {
  v = Math.max(0, Math.min(1, v || 0)); el._vol = v;
  if (!VOL_FIXED) { el.volume = v; return; }
  if (!el._g) {
    try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); const src = el._src = AC.createMediaElementSource(el); el._g = AC.createGain(); src.connect(el._g); el._g.connect(AC.destination); }
    catch (e) { el._g = null; el._gBad = true; }
  }
  if (el._g) { el._g.gain.value = v; wakeAC(); } else el.muted = v < .02;   // (no Web Audio: at least silent when it should be)
}
export const getVol = el => el._vol ?? el.volume;
// (2026-12-26) After Hours' decks: a filter that can take the low end out of a song (hold the big button, let go). Only for the lounge's own records, made in the
// click that picks one (never on the TV's video: a source like this once froze it). hz: 20 = nothing taken away
export const audioCtx = () => { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (!VOL_FIXED && !AC._woken) { AC._woken = true; for (const ev of ['pointerdown', 'touchend', 'keydown']) addEventListener(ev, wakeAC, { passive: true }); } wakeAC(); return AC; } catch (e) { return null; } };      // (2026-12-28) the same one for sounds made on the spot
export function bassCut(el, hz, k = .05) {
  if (!el._hp) { if (el._hpBad || hz < 30) return; try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (!VOL_FIXED) for (const ev of ['pointerdown', 'touchend', 'keydown']) addEventListener(ev, wakeAC, { passive: true });
      const f = AC.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 20; f.Q.value = .8; const src = el._src || (el._src = AC.createMediaElementSource(el)); src.disconnect(); src.connect(f); f.connect(el._g || AC.destination); el._hp = f; wakeAC(); } catch (e) { el._hpBad = true; return; } }
  el._hp.frequency.setTargetAtTime(Math.max(20, hz), AC.currentTime, k);
}
