/* (2026-12-20) One number for the realism layers: 1 = live soft shadows and gloss, 0 = the lighter version.
   Strong laptops and most phones/tablets start at 1; built-in laptop graphics and old phones at 0. A device that can't hold its frame rate steps down
   by itself, once, without a reload: shaders only read the number, so nothing is compiled. Test with ?fine=1 or ?fine=0. */
import { DEVICE } from './device.js';
let U = null;
export function fine(world) {
  if (U) return U;
  let f = null; try { f = new URLSearchParams(location.search).get('fine'); } catch (e) {}
  const old = (navigator.hardwareConcurrency || 8) < 6 || (navigator.deviceMemory || 8) < 4;
  U = { value: f !== null ? +f : DEVICE.mobile ? (old ? 0 : 1) : world.gpu.tier === 'high' ? 1 : 0 };
  let slow = 0, last = 0;
  if (f === null && U.value) (world.tickers ||= []).push(t => { if (!world.entered || t - last < 1) return; last = t; if (!world.fps || document.hidden) return;
    const g = world._gateQ; if (world._pending?.length || (g && (g.pend?.length || g.wait?.length || g.warm?.length))) { slow = 0; return; }   // (2026-12-26) things still coming in: that is the loading, not the device
    slow = world.fps < 40 ? slow + 1 : Math.max(0, slow - 1); if (slow >= 4) { U.value = 0; slow = -1e9; } });
  return U;
}
