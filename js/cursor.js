/* =========================================================
   CURSOR: a small Red Admiral that follows your hand
   It flaps faster when you move, banks toward where it is heading,
   opens wide over anything clickable and gives a quick flap when you click.
   It is drawn in 3D (the same Red Admiral that turns into the cocoon), on the creature layer L, when there is one.
   ========================================================= */
export function createCursor(L) {
  if (!matchMedia('(pointer: fine)').matches) return { perchOn() {}, set() {}, label() {}, hide() {}, arrive() {}, lead() {}, dive() {}, release() {}, into() {}, capture() { return null; }, adopt() {}, pos() { return null; } };
  const lerp = (a, b, t) => a + (b - a) * t;
  const use3d = !!(L && L.ok && L.butterfly);
  let captured = false, lastPx = 32;   // captured: the story has the butterfly (it flies into the ring and becomes the cocoon)
  const cv = document.createElement('canvas');
  cv.id = 'cursor-canvas'; document.body.append(cv);
  const ctx = cv.getContext('2d');
  const tag = document.createElement('div'); tag.id = 'cursor-tag'; document.body.append(tag);
  document.body.classList.add('custom-cursor');

  let dpr = 1, mx = innerWidth / 2, my = innerHeight / 2, x = mx, y = my, vx = 0, vy = 0;
  let hover = 0, hoverT = 0, press = 0, visible = false, ang = 0, phase = 0, last = performance.now();
  let drawn2d = true, hidden = false, arrival = null, leading = null;   // entering the museum: hidden while the swarm turns into the eye, then one butterfly flies out of the iris and becomes the cursor
  const size = () => { if (cv.style.display === 'none') return; dpr = Math.min(devicePixelRatio || 1, 2); cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; };
  size(); addEventListener('resize', size);
  // (2026-12-11, his call) leave the mouse for 3 s and it flies to the work you're viewing, crawls the last bit along its top edge and sits, wings slowly breathing; move and it startles back to your hand
  let lastAct = performance.now(), perch = null, perchFn = null, lastTry = 0, rollS = 0, sitS = 0, sitQ = null, legsS = 0, flapS = null;
  let under = 0, hid = 0; const wake = () => { lastAct = performance.now(); if (!perch) return; perch = null; arrival = { fx: x, fy: y, t0: lastAct, dur: 480 }; ang = Math.atan2(mx - x, y - my); };
  addEventListener('pointermove', e => { if (perch && Math.hypot(e.clientX - mx, e.clientY - my) < 3) return; mx = e.clientX; my = e.clientY; visible = true; tag.style.transform = `translate(${mx}px,${my}px)`; wake(); }, { passive: true });
  addEventListener('pointerdown', () => { press = 1; wake(); });
  addEventListener('wheel', wake, { passive: true }); addEventListener('keydown', wake); addEventListener('touchstart', wake, { passive: true });
  document.addEventListener('pointerleave', () => { visible = false; });

  // one wing (right side), drawn in a 0..1 space: forewing up, hindwing down
  function wing(open) {
    const s = open;                                   // 1 = spread, ~0.15 = edge-on
    ctx.save(); ctx.scale(s, 1);
    // forewing: black with a red diagonal band and white tips
    ctx.beginPath(); ctx.moveTo(0, -1); ctx.bezierCurveTo(4, -9, 12, -12, 15, -8); ctx.bezierCurveTo(16, -5, 12, -1, 1, 0); ctx.closePath();
    ctx.fillStyle = '#141111'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(5, -4.5); ctx.bezierCurveTo(8, -7.5, 11, -8.5, 13, -8); ctx.lineTo(12.2, -6); ctx.bezierCurveTo(10, -6.3, 7.5, -5, 5.6, -3); ctx.closePath();
    ctx.fillStyle = '#d42a1c'; ctx.fill();
    ctx.fillStyle = '#f2ece4'; for (const [px, py, r] of [[13.2, -9.6, .9], [11.6, -10.2, .7], [14.4, -8.2, .6]]) { ctx.beginPath(); ctx.arc(px, py, r, 0, 7); ctx.fill(); }
    // hindwing: black with a red border
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(6, 0, 11, 3, 10, 7); ctx.bezierCurveTo(8, 10, 3, 9, 0, 3); ctx.closePath();
    ctx.fillStyle = '#141111'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(4, 7.4); ctx.bezierCurveTo(6.5, 8.8, 9, 8, 9.9, 6.3); ctx.lineTo(9, 5.9); ctx.bezierCurveTo(8, 7.2, 6.2, 7.5, 4.6, 6.6); ctx.closePath();
    ctx.fillStyle = '#d42a1c'; ctx.fill();
    ctx.restore();
  }

  function frame(now) {
    const dt = Math.min(.05, Math.max(.001, (now - last) / 1000)); last = now;
    if (!(use3d && L.texReady)) { ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, innerWidth, innerHeight); drawn2d = true; } else if (drawn2d) { drawn2d = false; cv.width = cv.height = 1; cv.style.display = 'none'; }   // (the flat one is only for browsers without 3D: otherwise its page-sized canvas is given back)
    // it trails your hand on a soft spring, never exactly on it
    const k = 1 - Math.exp(-dt * 22);
    let nx = x + (mx - x) * k, ny = y + (my - y) * k, grow = 0, fade = 1, s0 = null, sq = 0;
    if (arrival) {   // out of the iris, along a lazy arc, onto your hand
      const a = arrival, q = Math.min(1, (now - a.t0) / a.dur), e = q < .5 ? 4 * q * q * q : 1 - Math.pow(-2 * q + 2, 3) / 2, u = 1 - e;
      if (a.flat) { nx = a.fx + (mx - a.fx) * e; ny = a.fy + (my - a.fy) * e; s0 = a.s0; sq = e; }   // handed back by the story, right where it is
      else { const cx = (a.fx + mx) / 2 + (a.fy - my) * .35, cy = Math.min(a.fy, my) - 120;
        nx = u * u * a.fx + 2 * u * e * cx + e * e * mx; ny = u * u * a.fy + 2 * u * e * cy + e * e * my; grow = Math.sin(q * Math.PI) * .9; }
      if (q >= 1) arrival = null;
    }
    if (leading) {   // it has left your hand and flies to (and hovers over) a point that may be moving
      const L = leading, q = Math.min(1, (now - L.t0) / L.dur), e = q < .5 ? 4 * q * q * q : 1 - Math.pow(-2 * q + 2, 3) / 2, [tx, ty] = L.get();
      const hx = tx + Math.cos(now / 380) * 7 * e, hy = ty + Math.sin(now / 290) * 5 * e - Math.sin(q * Math.PI) * 90;
      nx = L.fx + (hx - L.fx) * e; ny = L.fy + (hy - L.fy) * e; grow = .45 * e;
      if (L.dive) { const d = Math.min(1, (now - L.dive) / L.diveDur); grow = .45 - 2.3 * d * d; nx = tx; ny = ty; if (d >= 1) { hidden = true; } }
      if (L.into) { const d = Math.min(1, (now - L.into.t0) / L.into.dur), e2 = d * d * (3 - 2 * d); grow = .45 + (L.into.g - .45) * e2; nx = tx; ny = ty; fade = 1 - Math.max(0, (d - .55) / .45); if (d >= 1) hidden = true; }
    }
    let pShrink = 1, pFlap = null, pBend = null, pLegs = 0, pStep = 0, pWalk = 0, pQ = null, pK = 0, pWall = false;
    if (!perch && perchFn && visible && !hidden && !arrival && !leading && !captured && now - lastAct > 3000 && now - lastTry > 900) {
      lastTry = now; const sp = perchFn(true); if (sp) perch = { ph: 'fly', t0: now, fx: x, fy: y, id: sp.id, off: 0, from: 0, to: 0, yaw: 0, y0: 0, y1: 0, tw: 0, bask: Math.random() < .5 };
    }
    if (perch) {
      const P = perch, sp = perchFn(false, P.off, P.yaw);
      if (!sp) { if (P.miss == null) P.miss = now; if (now - P.miss > 250) wake(); else { nx = x; ny = y; pShrink = P.k || .85; pQ = P.q; pK = P.ph === 'fly' ? 0 : 1; pLegs = pK; pFlap = 1.3; } }   // (the thing it sat on is gone, or the view moved on: back to your hand)
      else {
        P.miss = null; const px = 32 * sp.k, T = [sp.t[0] + sp.n[0] * px * .2, sp.t[1] - sp.n[1] * px * .2]; pWall = sp.wall;   // (its feet are on the spot, its body a leg's height above)
        if (P.id !== sp.id) { P.id = sp.id; P.ph = 'fly'; P.t0 = now; P.fx = x; P.fy = y; P.off = P.yaw = P.y0 = P.y1 = 0; P.bask = Math.random() < .5; P.k0 = P.k; }   // on to another spot
        P.q = sp.q; P.k = lerp(P.ph === 'fly' ? (P.k0 || 1) : P.k ?? sp.k, sp.k, P.ph === 'fly' ? Math.min(1, (now - P.t0) / 900) : 1); pShrink = P.k; pQ = sp.q;
        if (P.ph === 'fly') {   // a lazy banking arc down to it; over the last stretch it turns the way it will sit, folds its wings and puts its legs down
          const D = Math.hypot(T[0] - P.fx, T[1] - P.fy), dur = Math.min(1700, Math.max(650, D / .55)), q = Math.min(1, (now - P.t0) / dur), e = q < .5 ? 4 * q * q * q : 1 - Math.pow(-2 * q + 2, 3) / 2, u = 1 - e;
          const cx = (P.fx + T[0]) / 2 + (T[1] - P.fy) * .25, cy = Math.min(P.fy, T[1]) - Math.min(120, 30 + D * .4);
          nx = u * u * P.fx + 2 * u * e * cx + e * e * T[0] + Math.sin(now / 210) * 5 * Math.sin(q * Math.PI); ny = u * u * P.fy + 2 * u * e * cy + e * e * T[1] + Math.cos(now / 170) * 4 * Math.sin(q * Math.PI);
          const land = Math.max(0, (q - .72) / .28), ls = land * land * (3 - 2 * land); pK = ls; pLegs = ls;
          if (ls > 0) { pFlap = Math.acos(Math.max(.06, Math.min(1, .18 + .8 * (.5 + .5 * Math.sin(phase))))) * (1 - ls) + 1.4 * ls; pBend = Math.cos(phase) * .22 * (1 - ls); }
          if (q >= 1) { P.ph = 'sit'; P.t0 = now; P.tw = now + 2200 + Math.random() * 3000; P.off = 0; }
        } else {
          pK = 1; pLegs = 1; nx = T[0]; ny = T[1]; let walking = false; const ts = now - P.t0;
          if (P.ph === 'turn') { const q = Math.min(1, ts / P.dur); P.yaw = P.y0 + (P.y1 - P.y0) * q * q * (3 - 2 * q); walking = q < 1; pStep = ts / 45; if (q >= 1) { P.ph = P.go ? 'crawl' : 'sit'; P.t0 = now; P.from = P.off; P.tw = now + 2500 + Math.random() * 4500; P.bask = Math.random() < .55; } }
          else if (P.ph === 'crawl') { const d = P.to - P.from, dur = Math.max(450, Math.abs(d) / .035 * 1000), q = Math.min(1, ts / dur), n = Math.max(1, Math.round(Math.abs(d) / .012)), w = 2 * Math.PI * n; P.off = P.from + d * (q - Math.sin(q * w) / w); pStep = q * w; walking = q < 1; if (q >= 1) { P.ph = 'sit'; P.t0 = now; P.tw = now + 3000 + Math.random() * 5000; P.bask = Math.random() < .6; } }
          else if (now > P.tw) {   // now and then it shifts: turns a little, or right round and walks along the edge
            P.ph = 'turn'; P.t0 = now; P.y0 = P.yaw; const room = sp.room || 0; P.go = room > .02 && Math.random() < .7;
            if (P.go) { let to = (Math.random() * 2 - 1) * room; if (Math.abs(to - P.off) < .015) to = P.off > 0 ? -room * .6 : room * .6; P.to = to; const back = Math.cos(P.yaw) < 0, want = to < P.off; P.y1 = want === back ? P.yaw : P.yaw + (Math.random() < .5 ? Math.PI : -Math.PI); P.y1 = Math.round(P.y1 / Math.PI) * Math.PI; }
            else P.y1 = P.yaw + (Math.random() - .5) * 1.1;
            P.dur = 200 + Math.abs(P.y1 - P.y0) * 420;
          }
          // wings: shut over its back when it rests or walks; when it suns itself they open and close, slowly, never quite the same twice
          const set = Math.min(1, Math.max(0, (now - P.t0 - 600) / 1100)), slow = .5 + .5 * Math.sin((now - P.t0 - 600) / 1000 * (P.bask ? 1.5 : .8) - Math.PI / 2 + .5 * Math.sin(now / 1700));
          pFlap = walking ? 1.36 + .05 * Math.sin(pStep) : P.ph === 'sit' ? 1.42 - set * (P.bask ? .35 + .85 * slow : .5 * Math.pow(slow, 3)) : 1.4; if (pWall) pFlap = Math.min(pFlap, walking ? 1.3 : 1.42 - set * (.4 + .9 * slow));
          pBend = .05; pWalk = walking ? 1 : 0;
        }
      }
    }
    vx = (nx - x) / dt; vy = (ny - y) / dt; x = nx; y = ny;
    const speed = Math.hypot(vx, vy);
    if (speed > 30) { const want = Math.atan2(vy, vx) + Math.PI / 2; let d = want - ang; d = Math.atan2(Math.sin(d), Math.cos(d)); ang += d * (1 - Math.exp(-dt * 8)); }
    else ang *= Math.exp(-dt * 2.5);                                     // at rest it settles upright
    legsS += (pLegs - legsS) * (1 - Math.exp(-dt * 12)); sitS = perch ? pK : sitS * Math.exp(-dt * 11); if (pQ) sitQ = pQ;
    { const want = Math.max(-.65, Math.min(.65, -vx / 1500)) * (1 - sitS); rollS += (want - rollS) * (1 - Math.exp(-dt * 7)); }   // it banks into its turns
    hover += (hoverT - hover) * (1 - Math.exp(-dt * 12)); press *= Math.exp(-dt * 7);
    phase += dt * (7 + Math.min(18, speed / 60) + press * 30 + (arrival ? 14 : 0));           // faster wing beats when you move or click
    const flap = .5 + .5 * Math.sin(phase);
    const open = hover > .5 && !perch ? .95 : .18 + .8 * flap;                    // over a link it spreads its wings and holds still
    const show = (visible || arrival || leading || perch) && !hidden;
    const uw = document.body.classList.contains('cursor-over') ? 1 : 0; under += (uw - under) * (1 - Math.exp(-dt * 9)); if (under < .002) under = 0; const wr = document.body.classList.contains('writing') ? 1 : 0; hid += (wr - hid) * (1 - Math.exp(-dt * 10)); if (hid < .004) hid = 0; else if (hid > .99) hid = 1; fade *= 1 - hid;   // (someone is typing a note: out of the way)
      // (the last page) over a contact it hovers just above the sign, so it can be read
    if (use3d && L.texReady) {
      if (!captured) {
        const B = L.butterfly;
        if (show) {
          if (B.group.parent !== L.scene) L.scene.add(B.group);
          let px = Math.max(.01, (2.0 + hover * .5 + press * .35 + grow * 1.6) * (1 - .06 * Math.sin(phase))) * 16 * pShrink * (1 - .42 * under) * (1 - hid * .999); if (s0) px = s0 + (px - s0) * sq; lastPx = px;
          const fl0 = Math.acos(Math.max(.06, Math.min(1, open))); flapS = pFlap != null ? (flapS == null ? pFlap : flapS + (pFlap - flapS) * (1 - Math.exp(-dt * 10))) : null;
                    B.pose({ x, y: -y + 34 * under, heading: -(leading && leading.into ? 0 : ang), roll: rollS, flap: flapS != null ? flapS : fl0, bend: pBend != null ? pBend : Math.cos(phase) * .24, scale: px, fade, legs: legsS, step: pStep, walk: pWalk, quat: sitS > .001 ? sitQ : null, qk: sitS,
            shadow: .22 - (pWall ? .06 : .14) * sitS, shadowOff: [4 - 2 * sitS, -(4 + 2 * flap) * (1 - sitS) - 3 * sitS] });
        } else B.group.visible = false;
      }
    } else if (show) {
      ctx.save(); ctx.globalAlpha = fade; ctx.translate(x, y); ctx.rotate(leading && leading.into ? 0 : ang);
      const sc = Math.max(.01, (2.0 + hover * .5 + press * .35 + grow * 1.6) * (1 - .06 * Math.sin(phase))) * pShrink; ctx.scale(sc, sc);   // bigger: the butterfly is the guide (it lifts a little on each wing beat)
      ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.22)'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 4 + 2 * flap;   // its shadow on the paper breathes with the wings
      wing(open); ctx.scale(-1, 1); wing(open); ctx.restore();
      // body and antennae
      ctx.fillStyle = '#100c0c'; ctx.beginPath(); ctx.ellipse(0, 1, 1.1, 6.2, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = '#100c0c'; ctx.lineWidth = .7; ctx.lineCap = 'round';
      for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0, -4.6); ctx.quadraticCurveTo(sx * 1.6, -8.5, sx * 3, -10); ctx.stroke(); ctx.beginPath(); ctx.arc(sx * 3, -10, .8, 0, 7); ctx.fillStyle = '#100c0c'; ctx.fill(); }
      ctx.restore();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return {
    perchOn(fn) { perchFn = fn; },
    set(h) { hoverT = h ? 1 : 0; },
    label() { tag.textContent = ''; tag.classList.remove('on'); },   // (2026-12-10, his call) no words follow the cursor anywhere: the butterfly alone
    hide(h) { hidden = !!h; },
    arrive(fx, fy, dur = 1100) { perch = null; hidden = false; leading = null; arrival = { fx, fy, t0: performance.now(), dur }; x = fx; y = fy; },
    lead(get, dur = 1400) { perch = null; hidden = false; arrival = null; leading = { get, fx: x, fy: y, t0: performance.now(), dur }; },
    dive(dur = 1000) { if (leading) { leading.dive = performance.now(); leading.diveDur = dur; } },
    into(px, dur = 700) { if (leading) leading.into = { t0: performance.now(), dur, g: (px / 31 - 2) / 1.6 }; },   // grow to px wide and melt into what is there
    capture() { if (!use3d) return null; captured = true; perch = null; leading = null; arrival = null; return { x, y, heading: -ang, scale: lastPx }; },   // the story takes the butterfly from your hand
    adopt(p) { captured = false; hidden = false; if (!p) return; x = p.x; y = p.y; ang = -(p.heading || 0); arrival = { fx: p.x, fy: p.y, t0: performance.now(), dur: 600, flat: true, s0: p.scale }; },   // ...and gives it back
    pos() { return [mx, my]; },
    release(fx, fy) { const p = leading ? leading.get() : [fx, fy]; this.arrive(fx ?? p[0], fy ?? p[1], 1200); },
  };
}
