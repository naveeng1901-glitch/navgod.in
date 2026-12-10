import { setVol } from './device.js';
/* =========================================================
   MUSIC: one song per hall
   Walk into a hall and its track fades in; walk out and it fades away
   (the next hall's song fades in when you enter it). Follows the ♪ sound switch.
   The songs are chosen in assets/music/music.json, e.g.
     { "identity": { "file": "dreamcatcher.mp3", "title": "dreamcatcher — bahramji" } }
   ========================================================= */
const FADE_IN = 2.2, FADE_OUT = 1.6, VOL = .55;

export function createMusic() {
  let config = {}, enabled = false, place = 'rotunda', current = null, ducked = false, presence = null;   // presence(id) 0..1: how far into that room you are (world.roomPresence)
  const players = {};                                     // id -> { audio, target, vol, title }
  const label = document.createElement('div'); label.id = 'now-playing'; document.body.append(label);
  fetch('assets/music/music.json', { cache: 'no-store' }).then(r => r.ok ? r.json() : {}).then(c => { config = c || {}; for (const id in config) if (config[id].always) player(id); apply(); }).catch(() => {});   // the "always" songs load before entry, so they're ready on arrival

  function player(id) {
    const c = config[id]; if (!c || !c.file) return null;
    if (!players[id]) {
      const start = +c.start || 0, a = new Audio(start ? undefined : `assets/music/${c.file}`); a.preload = 'auto'; setVol(a, 0); a.loop = !start;
      if (start) {   // the host can't jump inside a file (no range requests): load it whole, so 0:26 is reachable at once
        const get = n => fetch(`assets/music/${c.file}`).then(r => r.ok ? r.blob() : Promise.reject()).then(b => { a.src = URL.createObjectURL(b); })
          .catch(() => n < 4 ? setTimeout(() => get(n + 1), 1500 * (n + 1)) : (a.src = `assets/music/${c.file}`));   // a busy start can drop it: try again before giving up
        { const wait = () => { const m = window.navgod; if (m && (m.entered || m.allReady)) get(0); else setTimeout(wait, 800); }; wait(); }   // (2026-12-10) 3 MB: fetched once the visitor is in, not while the loader waits (a slow line took minutes)
        a.addEventListener('loadedmetadata', () => { if (a.currentTime < start) a.currentTime = start; if (current === id) a.play().catch(() => {}); });
      }   // (2026-12-01, his ask) "start": seconds into the file where the song begins, and where it loops back to
      if (start) a.addEventListener('ended', () => { a.currentTime = start; a.play().catch(() => {}); });
      a.addEventListener('error', () => { players[id].broken = true; apply(); });
      players[id] = { audio: a, target: 0, vol: 0, title: c.title || '', start, always: !!c.always };
    }
    return players[id];
  }
  const allowed = id => !ducked && (enabled || config[id]?.always) && config[id]?.file;   // "always": this hall's song plays even with the ♪ switch off
  function apply() {
    const want = allowed(place) ? place : null, p0 = want && player(want);
    current = p0 && !p0.broken ? want : null;
    label.textContent = current ? `♪ ${players[current].title}` : '';
    label.classList.toggle('on', !!current);
  }
  // (2026-12-10, his call) like real music in a room: the volume follows how far into the hall you are, so a song swells as you walk in
  // and fades as you walk out, never a hard start or stop. Without the presence hook it falls back to the hall you're in.
  const gainOf = id => { if (!allowed(id)) return 0; if (presence) return presence(id); return id === place ? 1 : 0; };
  // smooth fades, independent of the 3D loop
  let last = performance.now();
  (function tick(now) {
    const dt = Math.min(.1, (now - last) / 1000); last = now;
    for (const id in config) if (config[id]?.always && presence && presence(id) > 0) player(id);
    for (const [id, p] of Object.entries(players)) {
      p.target = p.broken ? 0 : VOL * gainOf(id);
      if (p.target > 0 && p.audio.paused && p.audio.src) {
        if (p.start && p.vol <= 0) p.audio.currentTime = p.start;   // each time you walk in, it begins again from its start point
        p.audio.play().catch(() => {}); }
      const rate = p.target > p.vol ? VOL / FADE_IN : VOL / FADE_OUT;
      p.vol = p.target > p.vol ? Math.min(p.target, p.vol + rate * dt) : Math.max(p.target, p.vol - rate * dt);
      setVol(p.audio, p.vol * p.vol / VOL);   // (iPhone/iPad: through a gain, Safari ignores .volume)   // (a squared curve: the ear hears it as an even swell)
      if (p.vol <= 0 && p.target === 0 && !p.audio.paused) p.audio.pause();
    }
    requestAnimationFrame(tick);
  })(last);

  return {
    setPlace(id) { place = id === 'exhibit' ? place : (id || 'rotunda'); apply(); },
    setEnabled(on) { enabled = !!on; apply(); },
    setPresence(fn) { presence = fn; },
    setDuck(on) { if (ducked === !!on) return; ducked = !!on; apply(); },   // (2026-11-30) another song is playing (After Hours' screen): step aside
  };
}
