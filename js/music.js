/* =========================================================
   MUSIC: one song per hall
   Walk into a hall and its track fades in; walk out and it fades away
   (the next hall's song fades in when you enter it). Follows the ♪ sound switch.
   The songs are chosen in assets/music/music.json, e.g.
     { "identity": { "file": "dreamcatcher.mp3", "title": "dreamcatcher — bahramji" } }
   ========================================================= */
const FADE_IN = 2.2, FADE_OUT = 1.6, VOL = .55;

export function createMusic() {
  let config = {}, enabled = false, place = 'rotunda', current = null, ducked = false;
  const players = {};                                     // id -> { audio, target, vol, title }
  const label = document.createElement('div'); label.id = 'now-playing'; document.body.append(label);
  fetch('assets/music/music.json', { cache: 'no-store' }).then(r => r.ok ? r.json() : {}).then(c => { config = c || {}; for (const id in config) if (config[id].always) player(id); apply(); }).catch(() => {});   // the "always" songs load before entry, so they're ready on arrival

  function player(id) {
    const c = config[id]; if (!c || !c.file) return null;
    if (!players[id]) {
      const start = +c.start || 0, a = new Audio(start ? undefined : `assets/music/${c.file}`); a.preload = 'auto'; a.volume = 0; a.loop = !start;
      if (start) {   // the host can't jump inside a file (no range requests): load it whole, so 0:26 is reachable at once
        const get = n => fetch(`assets/music/${c.file}`).then(r => r.ok ? r.blob() : Promise.reject()).then(b => { a.src = URL.createObjectURL(b); })
          .catch(() => n < 4 ? setTimeout(() => get(n + 1), 1500 * (n + 1)) : (a.src = `assets/music/${c.file}`));   // a busy start can drop it: try again before giving up
        get(0);
        a.addEventListener('loadedmetadata', () => { if (a.currentTime < start) a.currentTime = start; if (current === id) a.play().catch(() => {}); });
      }   // (2026-12-01, his ask) "start": seconds into the file where the song begins, and where it loops back to
      if (start) a.addEventListener('ended', () => { a.currentTime = start; a.play().catch(() => {}); });
      a.addEventListener('error', () => { players[id].broken = true; apply(); });
      players[id] = { audio: a, target: 0, vol: 0, title: c.title || '', start, always: !!c.always };
    }
    return players[id];
  }
  function apply() {
    const want = !ducked && (enabled || config[place]?.always) ? place : null, p0 = want && player(want);   // "always": this hall's song plays even with the ♪ switch off
    current = p0 && !p0.broken ? want : null;
    for (const [id, p] of Object.entries(players)) p.target = id === current ? VOL : 0;
    if (current) { const p = players[current];
      if (p.start && p.audio.paused && p.vol <= 0) p.audio.currentTime = p.start;   // each time you walk in, it begins again from its start point
      if (p.audio.src) p.audio.play().catch(() => {}); }
    label.textContent = current ? `♪ ${players[current].title}` : '';
    label.classList.toggle('on', !!current);
  }
  // smooth fades, independent of the 3D loop
  let last = performance.now();
  (function tick(now) {
    const dt = Math.min(.1, (now - last) / 1000); last = now;
    for (const p of Object.values(players)) {
      const rate = p.target > p.vol ? VOL / FADE_IN : VOL / FADE_OUT;
      p.vol = p.target > p.vol ? Math.min(p.target, p.vol + rate * dt) : Math.max(p.target, p.vol - rate * dt);
      p.audio.volume = Math.max(0, Math.min(1, p.vol));
      if (p.vol <= 0 && p.target === 0 && !p.audio.paused) p.audio.pause();
    }
    requestAnimationFrame(tick);
  })(last);

  return {
    setPlace(id) { place = id === 'exhibit' ? place : (id || 'rotunda'); apply(); },
    setEnabled(on) { enabled = !!on; apply(); },
    setDuck(on) { if (ducked === !!on) return; ducked = !!on; apply(); },   // (2026-11-30) another song is playing (After Hours' screen): step aside
  };
}
