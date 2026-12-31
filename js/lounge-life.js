/* (2026-12-27, his ask) What the people in After Hours do on strong graphics cards, besides dancing on their spot: they walk to the decks and back, two of them dance together,
   friends turn and talk, two go to the bar, are handed a drink and sit down with it on the red seat; and their faces are alive (blinking, smiling, singing along, looking at who they are with).
   Only loaded there (lounge-crowd.js). Everything moves inside the same picture of bones, so nothing is added to what the graphics card draws except two copper cups. */
import { OWN, CALM, MOOD, LONG, plain } from './lounge-own.js';
import { GENRES, kin } from './lounge-genres.js';
const PI2 = Math.PI * 2, cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, ez = t => { t = cl(t); return t * t * (3 - 2 * t); }, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), mix = (a, b, k) => a + (b - a) * k;
const WILD = { rap: [['rock2', 'bars', 'rbounce', 'dust'], ['milly', 'woah', 'heels', 'rbounce']], rock: [['guitar', 'bang', 'kick', 'pogo'], ['pogo', 'backstep', 'waves', 'kick']], club: [['jack', 'stomp', 'hammer', 'low'], ['waves', 'point', 'liquid', 'shuffle']] };      // (the two who dance together, when the song is not one to hold hands to)
const SOLO = { rap: ['woah', 'heels', 'milly', 'kick', 'bars', 'dust', 'rock2'], rock: ['guitar', 'kick', 'pogo', 'twist', 'bang'], club: ['shuffle', 'liquid', 'hammer', 'jack', 'kick'], retro: ['swing', 'twist', 'shimmy', 'thumka', 'stroll'] };
const DECK = [4.9, 18.2], face = (x, z) => Math.atan2(DECK[0] - x, DECK[1] - z), LAST = n => (n - 1) / n;
const LADIES = new Set(['silk', 'gold', 'emer', 'bob', 'pony', 'plum']);
export const FRONT = [[3.66, 19.50], [4.32, 19.92], [3.55, 17.42], [4.80, 20.70]];                       // where you stand to be near the decks
const RUSH = [[3.66, 19.50], [4.32, 19.92], [3.55, 17.42], [4.95, 20.45], [2.55, 20.05], [3.90, 21.05], [1.62, 19.05], [3.00, 21.15]];      // in front of the decks when the button is held, with a gap in the middle where you see the couple
const LEAP = { rap: ['mob', 'pogo', 'crowd', 'runman', 'hype', 'cabbage', 'clapup', 'pogo'], rock: ['pogo', 'skank', 'clapup', 'bang', 'guitar', 'hype', 'pogo', 'kick'], club: ['pogo', 'clapup', 'hammer', 'runman', 'hype', 'shuffle', 'crowd', 'stomp'], retro: ['clapup', 'twist2', 'shimmy', 'hype', 'runman', 'charles2', 'clap', 'swing'] }, WAITING = ['rbounce', 'hype', 'snap', 'low', 'groove', 'step', 'twostep', 'rbounce'];
const COUPLE = ['shirt', 'emer', 2.86, 18.66], FLOOR = ['silk', 'pony', 'gold', 'plum', 'jacket', 'bob'], GUESTS = ['polo', 'tee'];
const SHADES = new Set(['dj']);
const COUNTER = [-5.54, 25.42], SEATS = [[-7.13, 19.70], [-7.13, 18.98]], SEAT_Y = .445, CUP_AT = [-6.13, 1.160, 25.36];
const WALK = { silk: 'walkf', pony: 'walkf', gold: 'walkf', plum: 'walkf', bob: 'walkf', emer: 'walkf', jacket: 'walkp', polo: 'walkr', tee: 'walkh', shirt: 'walkr' };

const WIDE = { emer: .62, plum: .85, silk: .88 };      // who already smiles at rest smiles less wide on top of it
/* how much the clothes add to the back and the shoulders: hands rest on the cloth, not in it */
const BULK = { plum: .034, gold: .030, dj: .055, bob: .024, jacket: .022, polo: .020, bar: .015, shirt: .022, tee: .018 }; export const thick = m => BULK[m.who] || 0;
/* how far the clothes reach at elbow height, from the middle of the chest: to the side, forward, back (measured on each one) */
export const SIDE = { silk: [.138, .093, .100], gold: [.178, .133, .152], emer: [.138, .092, .108], bob: [.177, .105, .163], pony: [.140, .096, .100], plum: [.172, .140, .163], shirt: [.162, .093, .170], jacket: [.209, .157, .219], tee: [.164, .110, .168], polo: [.202, .117, .170], dj: [.198, .146, .186], bar: [.208, .110, .192] };
export class Life {
  constructor(P) {
    this.P = P; P.life = this; this.t = 0; this.by = {}; this.bps = 2; this.beat = 0; this.next = 3; this.slots = FRONT.map(() => null); this.seats = [null, null]; this.last = {};
    for (const m of P.cast) { this.by[m.who] = m; m.L = { clip: null, ph: {}, groove: 1, arms: 0, calm: 1, busy: false, v: 0, yaw_: 0, pit_: 0, gaze: null, gw: 0, smile: .3 + .2 * ((m.i * 7) % 5) / 5, talk: 0, sing: 0 }; m.f = { blink: 0, smile: .3, open: 0, brow: 0, round: 0, at: 1 + (m.i * 1.37) % 3, sx: 0, sy: 0, look: 0 }; m.home = [m.x, m.z, m.yaw]; m.base = [...m.home]; }
    const [a, b, x, z] = COUPLE; this.start(this.by[a], this.couple(this.by[a], this.by[b], x, z)); this.start(this.by[b], this.wait());
    this.start(this.by.polo, this.guest(this.by.polo, 0, 2)); this.start(this.by.tee, this.guest(this.by.tee, 1, 26)); this.barman = this.by.bar; this.cups = P.cups;
  }
  start(m, g) { m.gen = g; }
  *wait() { for (;;) yield; }
  *beats(n) { const b = this.beat; while (this.beat - b < n) yield; }
  *secs(s) { const t = this.t; while (this.t - t < s) yield; }

  /* ---- walking: two steps to a loop, a step on every beat (or every second one), each foot down where it lands */
  stride(m) { const M = this.P.data.moves[WALK[m.who]]; return M.far * m.body.hip * m.scale; }
  *walk(m, pts, yaw, o = {}) {
    const L = m.L, clip = WALK[m.who]; let i = 0, stuck = 0; L.busy = true; while (spins(m)) yield; if (L.arms < .02) { L.mv = m.now && !/spin/.test(m.now) ? m.now : 'step'; L.mf = m.from; } L.clip = clip; L.over = .55; L.groove = .12; L.v = 0; L.armsTo = o.arms ?? .38;
    while (i < pts.length) { const [x, z] = pts[i], last = i === pts.length - 1, d = Math.hypot(x - m.x, z - m.z); if (d < (last ? .09 : .5)) { i++; continue; }
      if (stuck > 1.3 && this.route && !o.straight && (o.again = (o.again || 0) + 1) < 6) { pts = this.route(m, pts[pts.length - 1]); i = 0; stuck = 0; continue; } this.steer(m, x, z, last ? d : 9, stuck > 3 ? 0 : 1); stuck = L.v < .12 ? stuck + this.dt : 0; if (o.look) L.gaze = o.look; yield; }
    const [x, z] = pts[pts.length - 1]; L.armsTo = 0; if (Math.abs(wrap(yaw - m.yaw)) > .9) { L.clip = 'stand'; L.over = .4; } else { L.clip = o.then || null; L.over = .6; }      // there: the last turn on small steps
    while (Math.abs(wrap(yaw - m.yaw)) > .05 || L.v > .03) { L.v = damp(L.v, 0, 7, this.dt); m.x = damp(m.x, x, 3, this.dt); m.z = damp(m.z, z, 3, this.dt); m.yaw += cl(wrap(yaw - m.yaw) * 3.5, -2.3, 2.3) * this.dt; L.stride = 0; yield; }
    L.v = 0; L.stride = undefined; L.clip = o.then || null; L.over = .7; L.groove = 1; L.busy = false; m.home = [x, z, yaw]; m.drift = 0;
  }
  steer(m, x, z, left, care) {
    const L = m.L, dt = this.dt; let to = Math.atan2(x - m.x, z - m.z), slow = 1; const fx = Math.sin(m.yaw), fz = Math.cos(m.yaw), avoid = (ox, oz, R, k) => { const dx = ox - m.x, dz = oz - m.z, d = Math.hypot(dx, dz); if (d > R || d < 1e-3) return; const ahead = (dx * fx + dz * fz) / d; if (ahead < -.1) return; const side = dx * fz - dz * fx > 0 ? -1 : 1, w = (1 - d / R); to += side * w * k * (.4 + ahead); if (d < .62 && ahead > .55) slow = Math.min(slow, .35); };
    if (care && left > .5) for (const q of this.P.cast) if (q !== m && q.role !== 'bar') avoid(q.x, q.z, 1.15, 1.5);
    if (this.eye) { avoid(this.eye.x, this.eye.z, 1.9, 2.0); const d = Math.hypot(this.eye.x - m.x, this.eye.z - m.z); if (d < 1.0 && ((this.eye.x - m.x) * fx + (this.eye.z - m.z) * fz) > 0) slow = 0; }      // you go first
    const pace = L.hurry ? Math.max(this.pace * 1.45, 1.22) : this.pace, e = wrap(to - m.yaw), full = pace * this.stride(m) * (this.steps > 1.9 && !L.hurry ? .86 : 1), want = full * slow * cl(1 - Math.abs(e) / 1.7, .10, 1) * cl(left / .55, .22, 1); L.v += cl(want - L.v, (L.hurry ? -4 : -2.6) * dt, (L.hurry ? 3.2 : 1.5) * dt); m.yaw += cl(e * 3.6, -2.5, 2.5) * dt; m.x += Math.sin(m.yaw) * L.v * dt; m.z += Math.cos(m.yaw) * L.v * dt; if (left < .35) { m.x = damp(m.x, x, 2.5, dt); m.z = damp(m.z, z, 2.5, dt); }
    L.stride = L.v / (pace * this.stride(m)); const M = this.P.data.moves[L.clip]; if (M?.far) { L.hp = L.hurry ? (L.hp ?? this.steppos / 2) + dt * pace : undefined; L.ph[L.clip] = M.at + (L.hp ?? this.steppos / 2); }
  }

  /* ---- up to the decks for a few bars, then home */
  /* (2026-12-28) Everybody has their own reasons to come (lounge-own.js): some only want to dance near the music, some have something to say to you, each in their own way.
     Nobody shows what somebody else has just shown; between two gestures there is always some dancing. */
  mood(m, n) { const F = n && MOOD[plain(n)]; m.L.puff = F?.puff || 0; m.L.wide = F?.open || 0; m.L.up = F?.brow || 0; m.f.shutTo = F?.shut || 0; m.L.laugh = F?.laugh || 0; if (F?.smile) m.L.smile = F.smile; m.L.sing = F?.sing || 0; }
  act(m) {      // the next of this person's own things that nobody has done lately
    const A = OWN[m.who]?.acts || ['near'], raga = this.style === 'raga', did = this.did ||= {}; for (let i = 1; i <= A.length; i++) { const n = A[((m.actAt ?? m.i) + i) % A.length], p = plain(n); if (raga && !CALM.has(p)) continue; if (p !== 'near' && this.t - (did[p] ?? -999) < (p === 'ask' ? 200 : 95)) continue; if (p === 'near' && m.was === 'near') continue; m.actAt = (m.actAt ?? m.i) + i; did[p] = this.t; return m.was = n; } return m.was = 'near';
  }
  *visit(m, k, guest) {
    const L = m.L, home = m.home.slice(), O = OWN[m.who], [x, z] = FRONT[k], slot = this.slots; slot[k] = m; this.last[m.who] = (this.came ||= {})[m.who] = this.t; const mid = home[0] < 0 ? [[mix(home[0], x, .5), Math.max(18.4, mix(home[1], z, .5))]] : [], easy = L.smile, r = () => rnd(m), eye = () => this.eye && [this.eye.x, this.eye.y - .04, this.eye.z], rec = [4.75 + .5 * r(), 1.12, 18.2];
    L.smile = .4 + .4 * r(); yield* this.walk(m, [...mid, [x + .16 * (r() - .5), z + .16 * (r() - .5)]], face(x, z) + (r() - .5) * .9, { arms: .2 + .4 * r() }); m.till = m.now ? m.till : undefined; const Y = m.home[2]; yield* this.beats(4 + 8 * r());
    let act = this.act(m); const P = this.P; if (m.cup && !['near', 'dig', 'cheers'].includes(act)) act = ['d_fist', 'd_tempo', 'd_thumb', 'd_salute'].includes(plain(act)) ? plain(act) : 'cheers';
    if (act === 'near') { if (r() < .6) { L.gaze = rec; L.gw = .8; yield* this.secs(1.4 + 2 * r()); L.gaze = null; } yield* this.beats(8); }
    else if (act === 'cheers') { if (m.cup) { const t = this.t, T = 2.9; L.smile = .9; while (this.t - t < T) { const q = this.t - t, to = eye() || [5.7, 1.6, 17.6], X = to[0] - m.x, Z = to[2] - m.z, l = Math.hypot(X, Z) || 1; m.toast = { k: ez(q / .7) * (1 - ez((q - T + .8) / .8)), to: [m.x + X / l * .40 + Z / l * -.10, 1.50, m.z + Z / l * .40 + X / l * .10] }; L.gaze = to; L.gw = .95; m.aim = Y + cl(wrap(Math.atan2(X, Z) - Y), -.8, .8); yield; } m.toast = null; m.sip = this.t; L.gaze = null; m.aim = undefined; yield* this.secs(3.2); } }      // a glass raised to you, then a sip
    else if (act === 'ask') { if (this.at) yield* this.ask(m); }
    else if (act === 'dig') { L.gaze = rec; L.gw = 1; const t = this.t, T = 3.5 + 2 * r(); while (this.t - t < T) { L.lean = .13 * ez((this.t - t) / .8) * (1 - ez((this.t - t - T + .8) / .8)); yield; } L.lean = 0; L.gaze = eye(); L.gw = .9; L.smile = .85; L.nod = this.t + .3; yield* this.secs(1.5); L.gaze = null; }
    else if (act === 'fold') { L.clip = 'fold'; L.over = .9; L.groove = .9; m.aim = Y; const b = this.beat; while (this.beat - b < 14) { L.gaze = this.beat - b < 8 ? rec : eye(); L.gw = .8; if (this.beat - b > 9 && !L.nod2) { L.nod = this.t; L.nod2 = 1; } yield; } L.nod2 = 0; L.smile = .55; L.gaze = null; L.clip = null; L.over = .8; L.groove = 1; m.aim = undefined; }
    else if (act === 'back') { const s = r() < .5 ? 1 : -1; m.aim = Y + s * 2.5; yield* this.beats(10); L.gaze = eye(); L.gw = 1; m.aim = Y + s * 1.25; L.laugh = .7; L.smile = .9; yield* this.secs(1.9); L.laugh = 0; L.gaze = null; m.aim = Y; yield* this.secs(.8); m.aim = undefined; }
    else if (act === 'jump' || act === 'spin') { L.clip = act === 'jump' ? (this.style === 'rap' ? 'mob' : 'pogo') : 'spin'; m.fromB = Math.floor(P.count || 0); L.over = .45; L.smile = .9; L.sing = 1; m.aim = Y; if (act === 'spin') { m.now = 'spin'; m.from = Math.floor((P.count || 0) + m.lag); m.till = m.from + 8; L.clip = null; m.aim = undefined; yield* this.beats(P.D0?.half ? 16 : 8); } else yield* this.beats(8 + 8 * (r() * 2 | 0)); L.clip = null; L.over = .7; L.sing = 0; m.aim = undefined; }
    else { const T = P.sign(m, act, .35); if (T) { const to = eye(), t = this.t, you = to && this.at; this.mood(m, act); if (you) { L.gaze = to; L.gw = .85; m.aim = Y + cl(wrap(Math.atan2(to[0] - m.x, to[2] - m.z) - Y), -.7, .7) * .7; } while (this.t - t < T + .5) { if (you && this.t - t > T * .75) L.gaze = null; yield; } this.mood(m, null); L.gaze = null; m.aim = undefined; L.smile = .55; } }
    L.look = r() < .4 ? .6 : 0; L.sing = r() < .5 ? 1 : 0; yield* this.beats(10 + 26 * r()); L.look = 0; L.sing = 0; L.smile = easy; slot[k] = null;
    yield* this.walk(m, [...mid, home.slice(0, 2)], home[2], { arms: .15 + .4 * r() }); L.smile = .35; if (!guest) m.gen = null;
  }
  /* one of them, now and then, asks for a song: a word, a finger towards the records, an open hand */
  *ask(m) {
    const L = m.L; L.busy = true; L.clip = 'talk'; L.talk = 1; L.over = .5; L.look = 1; const t0 = this.t, X = 5.72 - m.x, Z = 17.63 - m.z, l = Math.hypot(X, Z) || 1, B = [m.x + X / l * .30 - Z / l * .16, 1.30, m.z + Z / l * .30 + X / l * .16];
    while (this.t - t0 < 3.4) { const q = this.t - t0, w = ez(q / .5) * (1 - ez((q - 2.8) / .6)); this.hold(m, 1, [B[0], B[1] + .015 * Math.sin(q * 9) * (q < 1.6 ? 1 : 0), B[2]], [X / l * .8, -.45, Z / l * .8], [0, -1, 0], w); m.grip = [null, q < 1.9 ? 'point' : 'open']; yield; } L.talk = 0; L.look = 0; L.nod = this.t; m.hands = null; m.handsOn = 0; m.grip = null; L.clip = null; L.busy = false;
  }
  /* two friends come up together and dance for each other there, not for you */
  *both(m, k, o, R) {
    const L = m.L, home = m.home.slice(), [x, z] = FRONT[k]; this.slots[k] = m; this.last[m.who] = (this.came ||= {})[m.who] = this.t; L.smile = .7; if (R.k[1] === k) yield* this.secs(1.1); yield* this.walk(m, [[x, z]], Math.atan2(FRONT[R.k[1 - R.k.indexOf(k)]][0] - x, FRONT[R.k[1 - R.k.indexOf(k)]][1] - z) * .5 + face(x, z) * .5, { arms: .5 }); R.here++; const t = this.t; while (R.here < 2 && this.t - t < 6) yield;
    m.aim = undefined; const b = this.beat, n = 20 + 8 * (m.i % 2); while (this.beat - b < n) { const q = (this.beat - b) / n, with_ = q < .35 || (q > .55 && q < .85); L.friend = with_ ? o : null; m.aim = with_ ? mix(face(m.x, m.z), Math.atan2(o.x - m.x, o.z - m.z), .5) : undefined; L.laugh = q > .28 && q < .35 ? .8 : 0; L.sing = q > .5 && R.k[0] === k ? 1 : 0; yield; }
    L.friend = null; m.aim = undefined; L.laugh = 0; L.sing = 0; this.slots[k] = null; if (R.k[1] === k) yield* this.beats(6); yield* this.walk(m, [home.slice(0, 2)], home[2], { arms: .35 }); m.gen = null;
  }

  /* ---- (2026-12-28, his ask) the big button: held, they drop what they are doing and come running to the decks, and sink lower as it builds; let go, they go up with the hit,
     each in their own way, and then dance full out in front of you for eight bars before they drift back */
  party(M, dt) {
    if (!M) return; const on = M.on || M.wait, raga = this.style === 'raga'; this.held_ = M.on ? (this.held_ || 0) + dt : 0; this.q = M.q; if (this.pn === undefined) this.pn = M.n;
    if (on && this.stage !== 'build' && this.held_ > .22) { this.stage = 'build'; this.ring = null; this.slots.fill(null); const F = this.floor(), free = RUSH.map((p, i) => i); if (F.some(m => m.spot === undefined)) { const all = []; for (const m of F) for (const i of free) all.push([Math.hypot(m.x - RUSH[i][0], m.z - RUSH[i][1]) + (i > 5 ? 2.5 : 0), m, i]); all.sort((a, b) => a[0] - b[0]); const got = new Set(), who = new Set(); for (const [, m, i] of all) if (!got.has(i) && !who.has(m)) { got.add(i); who.add(m); m.spot = i; } this.spare = free.filter(i => !got.has(i)); }
      F.forEach((m, k) => { this.clear(m); m.gen = this.gather(m, RUSH[m.spot], .07 * ((m.i * 5) % 6)); }); }
    if (M.n !== this.pn) { this.pn = M.n; this.stage = 'drop'; this.dropT = this.t; this.dropB = this.beat; for (const m of this.floor()) { if (m.spot !== undefined) { this.clear(m); m.gen = this.burst(m, RUSH[m.spot]); } } }
    if (this.stage === 'build' && !on) this.stage = null; if (this.stage === 'drop' && this.beat - this.dropB > (raga ? 24 : 36)) this.stage = null; this.hot = this.stage === 'drop' && this.beat - this.dropB > 1;
    if (this.stage) { this.next = Math.max(this.next, 5); this.nextV = Math.max(this.nextV ?? 0, 6); }
  }
  clear(m) { const L = m.L; m.gen = null; m.toast = null; m.sig = null; m.seen = undefined; m.f.shutTo = 0; m.f.hi = 0; Object.assign(L, { v: 0, stride: undefined, hurry: 0, armsTo: 0, sing: 0, look: 0, tilt: 0, puff: 0, wide: 0, up: 0, nod2: 0, low: 0, leap: 0 }); this.free(m); m.drift = 0; m.home = [m.x, m.z, m.yaw]; }
  *gather(m, at, wait) {
    const L = m.L, raga = this.style === 'raga', to = face(at[0], at[1]), S = (this.style !== 'raga' && WAITING[m.i % WAITING.length]) || 'sway'; yield* this.secs(wait); L.smile = .8; if (Math.hypot(at[0] - m.x, at[1] - m.z) > .4) { L.hurry = raga ? 0 : 1; yield* this.walk(m, [at], to, { arms: .55 }); L.hurry = 0; }
    L.busy = true; m.aim = to; const sink = .09 + .05 * ((m.i * 3) % 4) / 3; while (this.stage === 'build') { const q = this.q; L.clip = S; L.over = .5; L.groove = 1 - .35 * q; L.low = raga ? 0 : sink * ez(q * 1.15); L.lean = raga ? 0 : .13 * ez(q); L.gaze = this.eye && [this.eye.x, this.eye.y - .1, this.eye.z]; L.gw = .8; L.smile = .55 + .35 * q; m.f.hi = q; yield; }
    this.clear(m); yield* this.home(m);      // (the button was only touched: nothing happened, back they go)
  }
  *burst(m, at) {
    const L = m.L, raga = this.style === 'raga', to = face(at[0], at[1]), J = (GENRES[this.genre]?.leap || LEAP[this.style]) || LEAP.rap, far = () => Math.hypot(at[0] - m.x, at[1] - m.z), me = (s => () => (s = (s * 48271) % 2147483647) / 2147483647)(m.i * 7919 + 1 + (this.pn || 0) * 104729); m.home = [m.x, m.z, far() < .5 ? to : m.yaw]; m.aim = far() < .5 ? to : undefined; L.smile = 1; L.sing = 1; L.laugh = .5;
    if (!raga) { L.clip = J[(m.spot + (this.pn || 0) * 3) % J.length]; if (!this.P.data.moves[L.clip]) L.clip = 'pogo'; L.over = .16; L.groove = 1.35; L.leap = 1; yield* this.beats(this.bps > 2.05 ? 8 : 6); L.leap = 0; }
    L.laugh = 0; if (far() > .5) { L.hurry = raga ? 0 : 1; yield* this.walk(m, [at], to, { arms: .8 }); L.hurry = 0; }
    // now their own dances, as big as they go (lounge-people.js picks them: hot); some have something to say to you, one after the other
    L.busy = false; L.clip = null; L.over = .45; L.groove = 1.25; m.aim = undefined; m.home = [m.x, m.z, to]; const b = this.beat, n = 20 + 3 * m.spot, say = OWN[m.who]?.acts.filter(a => a.startsWith('d_')) || []; let told = m.spot % 2 || !say.length;
    while (this.stage === 'drop' && this.beat - b < n) { if (!told && this.beat - b > 3 + 3.2 * m.spot) { told = true; const s = say[me() * say.length | 0]; if (this.P.sign(m, s, 0)) { this.mood(m, s); (this.did ||= {})[plain(s)] = this.t; } } L.gaze = this.eye && (this.beat - b) % 11 < 4 ? [this.eye.x, this.eye.y, this.eye.z] : null; L.gw = .7; yield; }
    this.mood(m, null); L.gaze = null; L.sing = 0; L.groove = 1; L.smile = .6; yield* this.beats(1.5 * m.spot + 4 * me()); yield* this.home(m);
  }
  *home(m) { const h = m.base; m.L.busy = true; yield* this.walk(m, [h.slice(0, 2)], h[2], { arms: .4 }); m.spot = undefined; this.free(m, [...h]); }
  /* those with a glass in their hand come along if they are on the floor just then */
  *loiter(m, n) { const b = this.beat; while (this.beat - b < n) { if (this.stage === 'build' && this.spare?.length) { const i = this.spare.shift(); m.spot = i; const h = m.home.slice(); m.base = h; const G = m.gen, run = function* (g, ok) { while (ok() && !g.next().done) { m.gen = G; yield; } m.gen = G; }; yield* run(this.gather(m, RUSH[i], .3), () => this.stage !== 'drop'); if (this.stage === 'drop') { this.clear(m); yield* run(this.burst(m, RUSH[i]), () => true); } m.gen = G; m.spot = undefined; } yield; } }

  /* ---- two friends turn to each other, talk, laugh, and go on dancing */
  *chat(a, b) {
    const A = [a, b], Y = [a.home[2], b.home[2]], to = (p, q) => Math.atan2(q.x - p.x, q.z - p.z); for (const [p, q] of [[a, b], [b, a]]) { p.L.busy = true; p.aim = to(p, q); p.L.friend = q; }
    yield* this.secs(1.2); a.L.clip = 'talk'; b.L.clip = 'listen'; a.L.over = b.L.over = .9; a.L.groove = b.L.groove = .5;
    for (let i = 0; i < 3; i++) { const [p, q] = i % 2 ? [b, a] : [a, b]; p.L.clip = 'talk'; q.L.clip = i === 2 ? 'talk' : 'listen'; p.L.talk = 1; q.L.talk = 0; p.L.smile = .4; q.L.smile = .55; yield* this.secs(2.6 + i * .5); } a.L.talk = b.L.talk = 0; for (const p of A) p.L.laugh = 1; yield* this.secs(1.6); for (const p of A) p.L.laugh = 0;
    A.forEach((p, i) => { p.L.clip = null; p.L.over = .8; p.L.groove = 1; p.L.busy = false; p.L.friend = null; p.aim = undefined; p.home[2] = Y[i]; p.L.smile = .5; p.gen = null; });
  }

  /* ---- (2026-12-27, his picks) friends together, phones out, and they notice you */
  *meet(m, o, gap, side = 0) {      // m goes to where o stands: gap = how far apart, side = beside instead of in front
    m.pal = o; o.pal = m; const a = o.yaw + side, at = [o.x + Math.sin(a) * gap, o.z + Math.cos(a) * gap]; yield* this.walk(m, [at], Math.atan2(o.x - at[0], o.z - at[1]), { arms: .3 }); m.L.busy = true; m.aim = Math.atan2(o.x - m.x, o.z - m.z);
  }
  held(o, m) { const L = o.L; L.busy = true; o.home = [o.x, o.z, o.yaw]; L.clip = 'rbounce'; L.over = .8; L.groove = .5; o.aim = o.yaw; L.friend = m; L.smile = .7; }      // the one who is waited for
  free(m, home) { const L = m.L; L.busy = false; L.friend = null; L.gaze = null; L.gw = 0; L.laugh = 0; L.talk = 0; L.lean = 0; L.clip = null; L.over = .7; L.groove = 1; L.smile = .5; m.aim = undefined; m.grip = null; m.hands = null; m.handsOn = 0; m.show = null; m.pal = null; if (home) m.home = home; m.gen = null; }
  let(m, s, k) { if (m.hands?.[s]) m.hands[s][4] = k; }
  *hug(m, o) {
    const L = m.L, home = m.home.slice(), oh = o.home.slice(); this.last[m.who] = this.last[o.who] = this.t; this.held(o, m); L.smile = .8; yield* this.meet(m, o, .62); o.aim = Math.atan2(m.x - o.x, m.z - o.z); m.L.friend = o; for (const p of [m, o]) { p.L.clip = 'stand'; p.L.over = .6; p.L.laugh = 1; } yield* this.secs(.55);
    yield* this.hugging(m, o);
    for (const p of [m, o]) { p.f.shutTo = 0; p.L.friend = p === m ? o : m; p.L.gaze = null; p.grip = null; p.out = null; p.L.clip = p === m ? 'talk' : 'listen'; p.L.laugh = 1; } m.L.talk = 1; const b = this.t; while (this.t - b < 2.4) { o.L.laugh = .6 + .4 * Math.sin((this.t - b) * 2.2); yield; } this.free(o, oh); m.pal = null; L.laugh = 0; L.talk = 0; m.aim = undefined; L.friend = null; m.hands = null; m.handsOn = 0; yield* this.walk(m, [home.slice(0, 2)], home[2], { arms: .4 }); this.free(m, home);
  }
  *hugging(m, o) {
    const t0 = this.t, T = 2.9; let mx = (m.x + o.x) / 2, mz = (m.z + o.z) / 2; if (this.freeAt) for (const p of [m, o]) { const f = this.freeAt(p.x, p.z); mx += f[0] - p.x; mz += f[1] - p.z; } let ux = o.x - m.x, uz = o.z - m.z; const l = Math.hypot(ux, uz) || 1; ux /= l; uz /= l;
    while (this.t - t0 < T) {
      const q = this.t - t0, k = ez(q / .7) * (1 - ez((q - 2.15) / .7)), g = mix(.31, .145 + (thick(m) + thick(o)) * .4, k), rock = .035 * Math.sin(q * 2.6) * k; for (const [p, w, e] of [[m, o, 1], [o, m, -1]]) {
        const fx = ux * e, fz = uz * e, lx = fz, lz = -fx, S = p.scale, y = (w.head ? w.head[1] : 1.6); p.x = damp(p.x, mx - fx * g - lx * .085 * k + lx * rock * e, 9, this.dt); p.z = damp(p.z, mz - fz * g - lz * .085 * k + lz * rock * e, 9, this.dt); p.home = [p.x, p.z, p.yaw]; p.aim = Math.atan2(fx, fz); const K = ez((k - .15) / .85), wd = (SIDE[w.who] || [.17])[0]; p.out = [.30 * wd + .02, 0];
        this.hold(p, 1, [w.x + fx * (.125 + thick(w)) - lx * .05, y - .335, w.z + fz * (.125 + thick(w)) - lz * .05], [lx * .8 + fx * .25, .28, lz * .8 + fz * .25], [-fx, 0, -fz], K); this.hold(p, 0, [w.x + fx * (.150 + thick(w)) + lx * (.02 + .5 * wd), y - .47, w.z + fz * (.150 + thick(w)) + lz * (.02 + .5 * wd)], [-lx * .92 + fx * .25, .05, -lz * .92 + fz * .25], [-fx, 0, -fz], K); p.grip = ['flat', 'flat'];
        p.L.friend = null; p.L.gaze = k > .2 ? [p.x + fx * 1.2 - lx * .55, y + .02, p.z + fz * 1.2 - lz * .55] : w.head; p.L.gw = .8; p.L.laugh = k > .6 ? 0 : .8; p.L.smile = 1; p.f.shutTo = k > .75 ? 1 : 0; } yield; }
  }
  *whisper(m, o) {
    const L = m.L, home = m.home.slice(), oh = o.home.slice(); this.last[m.who] = this.last[o.who] = this.t; this.held(o, null); o.L.friend = null; o.L.clip = 'stand'; o.L.over = .8; L.smile = .7; const side = Math.PI / 2 * (Math.sin(o.yaw) * (m.z - o.z) - Math.cos(o.yaw) * (m.x - o.x) > 0 ? -1 : 1); yield* this.meet(m, o, .43, side); L.clip = 'stand'; L.over = .5; o.L.gaze = null; const s = side > 0 ? 1 : 0, t0 = this.t;
    while (this.t - t0 < 4.2) { const q = this.t - t0, k = ez(q / .7) * (1 - ez((q - 3.5) / .7)), H = m.head, E = o.head; L.lean = .16 * k; L.gaze = E && [E[0], E[1] - .02, E[2]]; L.gw = 1; L.talk = q > .8 && q < 3.4 ? 1 : 0; L.smile = .5; o.L.smile = .4 + .5 * ez((q - 1.6) / 1.4); o.L.lean = .06 * k; o.L.tilt = (side > 0 ? -1 : 1) * .13 * k;
      if (H) { const fx = Math.sin(m.yaw), fz = Math.cos(m.yaw), lx = fz, lz = -fx, e = s ? -1 : 1; this.hold(m, s, [H[0] + fx * .135 + lx * .075 * e, H[1] - .06, H[2] + fz * .135 + lz * .075 * e], [fx * .30 - lx * .10 * e, .95, fz * .30 - lz * .10 * e], [-lx * e, 0, -lz * e], k); m.grip = s ? [null, 'flat'] : ['flat', null]; } yield; }
    L.lean = 0; o.L.lean = 0; o.L.tilt = 0; L.talk = 0; m.grip = null; m.hands = null; m.handsOn = 0; o.aim = Math.atan2(m.x - o.x, m.z - o.z); o.L.friend = m; L.friend = o; o.L.clip = 'listen'; o.L.over = .5; o.L.laugh = 1; L.laugh = 1; const b = this.t; while (this.t - b < 3.4) { const q = (this.t - b) / 3.4; o.L.lean = -.10 * Math.sin(Math.PI * Math.min(1, q * 1.6)); o.L.laugh = 1 - .5 * q; yield; } this.free(o, oh); m.pal = null; L.laugh = 0; L.friend = null; m.aim = undefined; yield* this.walk(m, [home.slice(0, 2)], home[2], { arms: .4 }); this.free(m, home);
  }
  /* one holds out a hand, the other takes it, and off they go to dance */
  *invite(m, o, R) {
    const L = m.L, home = m.home.slice(), oh = o.home.slice(); this.last[m.who] = this.last[o.who] = this.t; this.held(o, m); L.smile = .9; yield* this.meet(m, o, .92); L.friend = o; o.aim = Math.atan2(m.x - o.x, m.z - o.z); L.clip = 'rbounce'; o.L.clip = 'stand'; const t0 = this.t;
    while (this.t - t0 < 2.6) { const q = this.t - t0, ux = (o.x - m.x), uz = (o.z - m.z), l = Math.hypot(ux, uz) || 1, fx = ux / l, fz = uz / l, a = ez(q / .6), b = ez((q - .75) / .7), mid = [m.x + fx * (.40 - .05 * b), 1.04 + .03 * Math.sin(q * 5) * b, m.z + fz * (.40 - .05 * b)]; this.hold(m, 1, mid, [fx, .05, fz], [0, 1, 0], a); m.grip = [null, b > .6 ? 'hold' : 'open']; if (b > 0) { this.hold(o, 0, [mid[0], mid[1] + .016, mid[2]], [-fx, -.05, -fz], [0, -1, 0], b); o.grip = [b > .6 ? 'hold' : 'soft', null]; } o.L.laugh = q > 1.5 ? 1 : 0; o.L.smile = .9; L.smile = .9; yield; }
    for (const p of [m, o]) { p.hands = null; p.handsOn = 0; p.grip = null; p.L.laugh = 0; p.L.friend = null; p.aim = undefined; p.L.clip = null; p.pal = null; } m.home = home; o.home = oh; o.gen = this.versus(o, m, R, -1); yield* this.versus(m, o, R, 1);
  }
  /* a phone in the hand: up over the heads for the best part of the song, its little light on */
  *film(m, k) {
    const L = m.L; this.last[m.who] = this.t; L.smile = .8; const t0 = this.t, T = 11 + m.i % 4; m.show = { k, light: 0, at: null }; m.till = undefined; L.clip = 'rbounce'; L.over = .7; L.busy = true; m.aim = m.home[2]; L.groove = .8;
    while (this.t - t0 < T) { const q = this.t - t0, up = ez(q / .9) * (1 - ez((q - T + .9) / .9)), a = m.yaw, fx = Math.sin(a), fz = Math.cos(a), H = m.head || [m.x, 1.6, m.z], b = Math.sin(this.beat * Math.PI) * .012, at = [H[0] + fx * .36 - fz * .06, H[1] + .09 + b, H[2] + fz * .36 + fx * .06]; m.show.light = up > .9 ? 1 : 0; this.phone(m, 1, at, up); L.gaze = [at[0], at[1] + .03, at[2]]; L.gw = .75; yield; } this.free(m, m.home);
  }
  phone(m, s, at, on) { const H = m.head, d = [H[0] - at[0], H[1] - .02 - at[1], H[2] - at[2]], l = Math.hypot(...d) || 1, n = d.map(v => v / l), fx = Math.sin(m.yaw), fz = Math.cos(m.yaw), e = s ? 1 : -1; this.hold(m, s, [at[0] - n[0] * .018, at[1] - .035, at[2] - n[2] * .018], [fz * .42 * e, .88, -fx * .42 * e], n, on); m.grip = s ? [null, 'phone'] : ['phone', null]; m.show.on = on; m.show.n = n; m.show.at = at; }
  *selfie(m, o, k) {
    const L = m.L, home = m.home.slice(), oh = o.home.slice(); this.last[m.who] = this.last[o.who] = this.t; this.held(o, null); o.L.friend = null; L.smile = .8; m.pal = o; o.pal = m; const a = o.yaw, at = [o.x + Math.cos(a) * .47, o.z - Math.sin(a) * .47]; yield* this.walk(m, [at], a, { arms: .3 }); L.busy = true; m.aim = a - .16; o.aim = a + .20; L.clip = o.L.clip = 'stand'; m.show = { k, light: 0 }; m.pal = o; const t0 = this.t;
    while (this.t - t0 < 6.2) { const q = this.t - t0, on = ez(q / .9) * (1 - ez((q - 5.2) / .9)), fx = Math.sin(a), fz = Math.cos(a), H = m.head, E = o.head, c = [(H[0] + E[0]) / 2 + fx * .47, Math.max(H[1], E[1]) + .05, (H[2] + E[2]) / 2 + fz * .47]; this.phone(m, 1, c, on); m.show.light = 0; for (const p of [m, o]) { p.L.gaze = c; p.L.gw = 1; p.L.smile = 1; p.L.laugh = q > 3.6 && q < 4.6 ? .6 : 0; } m.L.tilt = .09 * on; o.L.tilt = -.10 * on;
      const S = q < 3.2 ? 1 : 0, w = ez((q - 1) / .6) * (1 - ez((q - 5.0) / .7)); this.hold(o, 1, [E[0] - fz * .19 + fx * .13, E[1] - .10, E[2] + fx * .19 + fz * .13], [-fz * .15, .98, fx * .15], [fx, 0, fz], w); const lx = Math.cos(a), lz = -Math.sin(a); this.hold(o, 0, [H[0] + lx * .15 - fx * (.085 + thick(m)), H[1] - .275, H[2] + lz * .15 - fz * (.085 + thick(m))], [lx * .85 + fx * .35, -.35, lz * .85 + fz * .35], [fx * .5, -.8, fz * .5], ez((q - .3) / .8) * (1 - ez((q - 5.2) / .8))); o.grip = ['flat', 'peace']; yield; }
    m.L.tilt = o.L.tilt = 0; this.free(o, oh); m.pal = null; m.aim = undefined; m.show = null; m.hands = null; m.handsOn = 0; m.grip = null; yield* this.walk(m, [home.slice(0, 2)], home[2], { arms: .4 }); this.free(m, home);
  }

  /* ---- a circle opens: one goes into the middle and shows what they have, the others clap, egg them on and sing along; then the next one, and at the end everybody claps */
  *circle(m, R) {
    const L = m.L, home = m.home.slice(), k = R.ms.indexOf(m), n = R.ms.length, a = R.gap + Math.PI * 2 * (k + 1) / (n + 1), at = [R.x + Math.sin(a) * R.r, R.z + Math.cos(a) * R.r], aim = Math.atan2(R.x - at[0], R.z - at[1]), CHEER = R.style === 'club' || R.style === 'rock' ? ['applaud', 'hype', 'clapup', 'crowd'] : ['hype', 'applaud', 'crowd', 'rbounce']; this.last[m.who] = this.t;
    L.smile = .6; yield* this.walk(m, [at], aim, { arms: .45 }); R.here++; const t0 = this.t; L.busy = true; m.aim = aim; while (R.here < n && this.t - t0 < 7) { L.clip = 'applaud'; yield; }
    while (!R.done) {
      if (R.ms[R.solo] === m) { m.aim = undefined; L.gaze = null; L.gw = 0; L.smile = .9; yield* this.walk(m, [[R.x, R.z]], face(R.x, R.z), { arms: .6 }); L.busy = true; R.on = m; L.groove = 1.25; const S = R.moves; for (let i = 0; i < 2; i++) { L.clip = S[(R.solo * 2 + i) % S.length]; L.over = .45; L.sing = 1; yield* this.beats(this.bps > 2.05 ? 16 : 8); } L.sing = 0; L.groove = 1; L.laugh = 1; R.on = null; R.solo++; if (R.solo >= R.max) R.done = true; yield* this.walk(m, [at], aim, { arms: .7 }); L.laugh = 0; L.busy = true; m.aim = aim; }
      else { const w = Math.floor(this.beat / 16 + k) % CHEER.length; L.clip = CHEER[w]; L.over = .5; L.groove = .9; L.gaze = (R.on || R.ms[R.solo])?.head || null; L.gw = .9; L.smile = .75; yield; } }
    L.clip = 'applaud'; L.laugh = 1; yield* this.secs(1.8 + .3 * k); L.laugh = 0; L.gaze = null; L.gw = 0; m.aim = undefined; L.smile = .5; yield* this.walk(m, [home.slice(0, 2)], home[2], { arms: .4 }); m.gen = null; if (k === 0) this.ring = null;
  }
  /* ---- two friends go up to each other and dance it out face to face, one leads and the other answers; then their hands meet in the air */
  *versus(m, o, R, s) {
    const L = m.L, home = m.home.slice(), at = [R.x + R.ux * s * .47, R.z + R.uz * s * .47], yaw = Math.atan2(-R.ux * s, -R.uz * s); this.last[m.who] = this.t; L.friend = o; L.smile = .6; yield* this.walk(m, [at], yaw, { arms: .4 }); L.busy = true; m.aim = yaw; m.home = [...at, yaw]; R.here++; const t0 = this.t; while (R.here < 2 && this.t - t0 < 6) { L.clip = 'rbounce'; yield; }
    const b0 = this.beat, n = this.bps > 2.05 ? 8 : 4; for (;;) { const q = (this.beat - b0) / n; if (q >= 6) break; const lead = (Math.floor(q) % 2 === 0) === (s > 0), both = q >= 4; L.clip = both ? R.together : lead ? R.moves[(Math.floor(q / 2) + (s > 0 ? 0 : 1)) % R.moves.length] : 'hype'; L.over = .4; L.groove = 1.1; L.smile = lead ? .55 : .85; L.sing = lead || both ? 1 : 0; yield; }
    L.sing = 0; L.clip = 'rbounce'; L.laugh = 1; let t1 = this.t; m.hands ||= [null, null]; while (this.t - t1 < 1.15) { const q = (this.t - t1) / 1.15, w = ez(q / .34) * (1 - ez((q - .52) / .48)), y = 1.52 + .10 * w, d = .05 * (1 - ez((q - .15) / .25)); this.hold(m, 1, [R.x + R.ux * s * (.030 + d * 4), y, R.z + R.uz * s * (.030 + d * 4)], [0, 1, 0], [-R.ux * s, 0, -R.uz * s], w); yield; } if (m.hands?.[1]) m.hands[1][4] = 0; yield* this.secs(.7);
    m.handsOn = 0; m.hands = null; L.laugh = 0; L.friend = null; m.aim = undefined; L.smile = .5; L.groove = 1; yield* this.walk(m, [home.slice(0, 2)], home[2], { arms: .4 }); m.gen = null;
  }

  /* ---- the couple: hands joined and swinging, once round under his arm, then close and slow; and again */
  /* (2026-12-27, evening) two people who were recorded dancing salsa together: where each stands, how they turn and when their hands meet is all theirs */
  duo(a, b, D, cx, cz, phi) {
    const M = this.P.data.moves, A = M[D.name + '_a'], B = M[D.name + '_b'], H = (a.body.hip * a.scale + b.body.hip * b.scale) / 2; if (D.phi === undefined) D.phi = Math.atan2(b.x - a.x, b.z - a.z) - Math.atan2(B.go[0] - A.go[0], B.go[1] - A.go[1]); phi = D.phi; const u = D.u - Math.floor(D.u), c = Math.cos(phi), n = Math.sin(phi), dt = this.dt; D.k = damp(D.k, 1, 3.2, dt);
    for (const [m, C, nm] of [[a, A, '_a'], [b, B, '_b']]) {
      const f = u * C.frames, i = Math.min(C.frames - 1, f | 0), j = (i + 1) % C.frames, t = f - i, g = e => C.go[i * 3 + e], v = e => C.go[j * 3 + e], x = (g(0) + (v(0) - g(0)) * t) * H, z = (g(1) + (v(1) - g(1)) * t) * H, y = phi + g(2) + wrap(v(2) - g(2)) * t, tx = cx + c * x + n * z, tz = cz + c * z - n * x, w = D.k > .97 ? 1 : 1 - Math.exp(-(3 + 22 * D.k * D.k) * dt);
      const sp = cl(Math.hypot(tx - m.x, tz - m.z) * w, 0, (.85 + 2.6 * D.k ** 4) * dt), l = Math.hypot(tx - m.x, tz - m.z) || 1; m.x += (tx - m.x) / l * sp; m.z += (tz - m.z) / l * sp; m.yaw += cl(wrap(y - m.yaw) * w, -11 * dt, 11 * dt); m.L.clip = D.name + nm; m.L.ph[D.name + nm] = D.u; m.L.over = .6; }
    { let dx = b.x - a.x, dz = b.z - a.z; const d = Math.hypot(dx, dz) || .001; if (d < .36) { dx /= d; dz /= d; const s = (.36 - d) / 2, t = D.k < .97 ? .6 * s : 0; a.x -= dx * s - dz * t; a.z -= dz * s + dx * t; b.x += dx * s - dz * t; b.z += dz * s + dx * t; } }      // two bodies never share one place
    // whichever hands come together hold each other
    const P = [a, b].map(m => m.bare); if (P[0] && P[1]) { const G = D.g ||= [0, 0, 0, 0], pair = [[0, 1], [1, 0], [0, 0], [1, 1]], d = pair.map(([p, q]) => Math.hypot(P[0][p][0] - P[1][q][0], P[0][p][1] - P[1][q][1], P[0][p][2] - P[1][q][2])); let best = d.indexOf(Math.min(...d)), second = pair.findIndex(([p, q], i) => p !== pair[best][0] && q !== pair[best][1]);
      for (const m of [a, b]) { m.hands ||= [null, null]; m.handsOn = 1; m.grip = [null, null]; } const want = [[0, 0], [0, 0]], at = [[null, null], [null, null]]; pair.forEach(([p, q], i) => { const on = i === best || i === second ? cl((.30 - d[i]) / .14) : 0; G[i] = damp(G[i], on, on > G[i] ? 9 : 7, dt); if (G[i] > want[0][p] && G[i] > want[1][q]) { want[0][p] = G[i]; want[1][q] = G[i]; at[0][p] = [i, q]; at[1][q] = [i, p]; } });
      [a, b].forEach((m, w) => { for (const s of [0, 1]) { const k = at[w][s], o = [a, b][1 - w]; const B_ = m.bare[s], C_ = this.clear(B_, m); if (C_ !== B_ && k) want[w][s] = Math.max(want[w][s], .9); if (!k || want[w][s] < .02) { if (C_ !== B_) this.hold(m, s, C_, [Math.sin(m.yaw), .1, Math.cos(m.yaw)], [0, -1, 0], 1); else if (m.hands[s]) m.hands[s][4] = 0; continue; } const q = m.bare[s], v = o.bare[k[1]], mid = [0, 1, 2].map(i => (q[i] + v[i]) / 2 + (i === 1 ? (w ? .010 : -.010) : 0)), to = [mid[0] - m.x, 0, mid[2] - m.z]; this.hold(m, s, mid, [to[0], (mid[1] - 1.2) * .7, to[2]], [0, w ? -1 : 1, 0], want[w][s] * .9); if (want[w][s] > .4) m.grip[s] = 'hold'; } }); }
  }
  /* (2026-12-28, his pick: "full story with the song") Quiet parts: close and slow, forehead to forehead. A verse: playful, hands joined, letting go, answering each other's steps, and they sing the lines to each other, one line each.
     The chorus: hands up, a turn under his arm, then hand in hand as two people were recorded dancing. When the song breaks, or you let go of the big button, he catches her in a dip. */
  *couple(a, b, cx, cz, phi0) {
    let phi = phi0 ?? Math.atan2(.66, .75), r = .40, up = 0, near = 0, free = 0, apart = 0, sky = 0, dip = 0, B = 0, b0 = this.beat, B0 = 0, part = null, dipT = -99, was = this.pn; for (const m of [a, b]) { m.L.busy = true; m.L.groove = .8; m.L.calm = .6; m.hands = [null, null]; m.handsOn = 1; m.L.over = .5; }
    const slow = () => this.bps > 1.95 ? 2 : 1, S5 = ['salsa5', 'salsa1', 'salsa5', 'salsa3', 'salsa2', 'salsa5', 'salsa4', 'salsa1'].filter(n => this.P.data.moves[n + '_a']), DIP = 3.5; let D = null, turn_ = 0, bow = null;
    const end = () => { D = null; for (const m of [a, b]) { m.grip = null; m.hands = [null, null]; } b.L.laugh = 0; phi = Math.atan2(b.x - a.x, b.z - a.z); r = Math.hypot(b.x - a.x, b.z - a.z) / 2; up = near = sky = 0; free = apart = 1; };
    for (;;) {
      const E = this.E || {}, raga = this.style === 'raga', p0 = E.part || 'v', build = this.stage === 'build', dt = this.dt; if (was !== undefined && this.pn !== was && !raga) dipT = this.t; was = this.pn;
      if (p0 !== part) { if (part === 'h' && !raga && this.t - dipT > 25 && !build && !this.stage) dipT = this.t; part = p0; B0 = Math.ceil(B / 4) * 4; }      // (the end of a chorus is worth one too)
      const q0 = this.t - dipT, dipping = q0 < DIP, bar = Math.max(0, B - B0), i8 = Math.floor(bar / 8), after = this.stage === 'drop' && !dipping, hot = part === 'h' || part === 'l' || after;
      const line = E.line || 0, duet = !raga && !build && !dipping; a.L.sing = duet && (hot || line % 2 === 0) ? 1 : 0; b.L.sing = duet && (hot || line % 2 === 1) ? 1 : 0;
      const hand = S5.length && !raga && !build && !dipping && (D || after || this.style === 'retro' || (hot && i8 % 4 >= 2));
      if (dipping || build) { if (D) end(); }
      else if (hand) {      // hand in hand, as they were recorded
        const M = this.P.data.moves; if (!D) { D = { name: S5[turn_ % S5.length], u: 0, k: 0 }; b0 = this.beat; for (const m of [a, b]) m.L.low = m.L.lean = 0; }
        const C = M[D.name + '_a'], sp = 2 ** cl(Math.floor(Math.log2(1.22 * C.beats / C.sec / this.bps)), -2, 1); D.u += (this.beat - b0) * sp / C.beats; B += (this.beat - b0) / slow(); b0 = this.beat; this.duo(a, b, D, cx, cz, .9); a.L.gaze = b.head; b.L.gaze = a.head; a.L.gw = b.L.gw = .55; a.L.smile = .6 + (hot ? .2 : 0); b.L.smile = .75 + (hot ? .2 : 0); b.L.laugh = D.u % 1 > .8 && D.name !== 'salsa5' ? 1 : 0;
        if (D.u >= (D.name === 'salsa5' ? 2 : 1)) { turn_++; if (after || this.style === 'retro' || (hot && i8 % 4 >= 2)) D = { name: S5[turn_ % S5.length], u: 0, k: .25, g: D.g }; else end(); }
        m2(a); m2(b); yield; continue; }
      B += (this.beat - b0) / slow(); b0 = this.beat; const bq = bar % 8, plan = raga ? ['pair', 'close', 'twirl', 'close'] : hot ? ['sky', 'twirl', 'sky', 'loose'] : part === 'v' ? ['pair', 'loose', 'twirl', 'loose', 'pair', 'sky'] : ['close'], mode = dipping ? 'dip' : build ? 'close' : plan[i8 % plan.length], q = mode === 'twirl' ? bq : 0, W = WILD[this.style] || WILD.rap;
      if (mode === 'dip') { if (bow === null) bow = B; const u = q0 < .55 ? ez(q0 / .55) : q0 < 2.45 ? 1 + 4 * (q0 - .55) / 1.9 : 5 + 2 * ez((q0 - 2.45) / 1.05); a.L.clip = 'dip_a'; b.L.clip = 'dip_b'; a.L.ph.dip_a = b.L.ph.dip_b = Math.min(u, 6.99) / 8; a.L.over = b.L.over = .16; }
      else { bow = null; a.L.over = b.L.over = .5; const echo = Math.floor(bar / 4) % 2, pick = (k, t) => W[k][Math.floor((t + k * 0) / 8) % W[k].length];      // letting go: one shows a step, the other has it four beats later
        a.L.clip = mode === 'loose' ? pick(0, bar) : mode === 'close' ? 'close' : 'pair'; b.L.clip = mode === 'loose' ? (echo ? pick(1, bar) : pick(1, bar)) : mode === 'close' ? 'close_m' : mode === 'twirl' ? 'twirl' : 'pair_m'; }
      for (const n of ['pair', 'pair_m']) a.L.ph[n] = b.L.ph[n] = B / 4; for (const n of ['close', 'close_m']) a.L.ph[n] = b.L.ph[n] = B / 8; b.L.ph.twirl = q / 8 + (mode === 'twirl' ? 0 : LAST(96));
      const turning = mode === 'twirl' && q > 1.2 && q < 6.7; up = damp(up, turning ? 1 : 0, 4.5, dt); sky = damp(sky, mode === 'sky' ? 1 : 0, 4, dt); dip = damp(dip, mode === 'dip' && q0 < 2.9 ? 1 : 0, mode === 'dip' ? 9 : 5, dt); free = damp(free, mode === 'loose' || (mode === 'twirl' && q > 1.4 && q < 6.4) ? 1 : 0, 6, dt); apart = damp(apart, mode === 'loose' ? 1 : 0, 4, dt); near = damp(near, mode === 'close' ? 1 : 0, build ? 3.5 : 1.8, dt);
      r = damp(r, mode === 'dip' ? .225 : mode === 'close' ? (build ? .215 : .225) : mode === 'loose' ? .46 : mode === 'sky' ? .33 : mode === 'twirl' && q < 6.2 ? .285 : .375, mode === 'dip' ? 9 : 2.6, dt); phi += dt * (.05 + .10 * near) * (turning || dipping ? 0 : 1);
      { const k = build ? this.q : 0; a.L.low = b.L.low = .07 * k; a.L.lean = near > .5 && !dipping ? .07 : 0; b.L.lean = near > .5 && !dipping ? .03 : 0; a.L.tilt = near > .6 && !dipping ? .07 : 0; b.L.tilt = near > .6 && !dipping ? .09 : 0; }
      const ux = Math.sin(phi), uz = Math.cos(phi), place = (m, s) => { const k = dipping ? 8 : 3.5; m.x = damp(m.x, cx + ux * r * s, k, dt); m.z = damp(m.z, cz + uz * r * s, k, dt); m.yaw += cl(wrap((s < 0 ? phi : phi + Math.PI) - m.yaw) * (dipping ? 9 : 4), dipping ? -7 : -2.2, dipping ? 7 : 2.2) * dt; }; place(a, -1); place(b, 1); m2(a); m2(b);
      // the hands: his left holds her right, his right her left
      const lx = uz, lz = -ux, s = Math.sin(B * Math.PI / 2), c = Math.cos(B * Math.PI / 2), mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2, tall = b.head ? b.head[1] : 1.6, F = [ux, 0, uz], N = [-ux, 0, -uz], C = b.chest || [b.x, 1.3, b.z], hop = .05 * Math.abs(s) * sky;
      const side = mix(mix(.27, .44, near), .24, sky) + .05 * s * (1 - near), y1 = mix(1.10 + .06 * c, mix(1.30, tall + .20, Math.max(up, sky)) + hop, Math.max(up, near, sky)), P1 = [mix(mx + lx * (side + .06 * s), b.x - ux * .20 + lx * .05, up), y1, mix(mz + lz * (side + .06 * s), b.z - uz * .20 + lz * .05, up)], p1 = [mix(P1[0], mx + lx * .52 + ux * .10, dip), mix(P1[1], 1.20, dip), mix(P1[2], mz + lz * .52 + uz * .10, dip)], hi = Math.max(up, sky);
      this.hold(a, 0, p1, mixv(F, [ux * .55, .80, uz * .55], hi), [0, mix(.8, .2, hi), 0], 1 - apart, near); this.hold(b, 1, [p1[0], p1[1] + .016, p1[2]], mixv(N, [N[0] * .75, .65, N[2] * .75], hi), [0, -1, 0], 1 - apart, near);
      const hug = Math.max(near, dip), p2 = [mx - lx * mix(.27 - .11 * s, .24 - .05 * s, sky), mix(1.10 - .06 * c, tall + .16 + hop, sky), mz - lz * mix(.27 - .11 * s, .24 - .05 * s, sky)], back = [mix(b.x + ux * (.125 + thick(b)) - lx * .02, C[0] + ux * .10 - lx * .03, dip), mix(1.215, C[1] - .10, dip), mix(b.z + uz * (.125 + thick(b)) - lz * .02, C[2] + uz * .10 - lz * .03, dip)], sh = [a.x - lx * .175 + ux * .035, (a.head ? a.head[1] : 1.7) - .205 + thick(a) * .6, a.z - lz * .175 + uz * .035];
      if (dip > .01 && a.head) { sh[0] = mix(sh[0], a.head[0] - lx * .16 - ux * .02, dip); sh[1] = mix(sh[1], a.head[1] - .20, dip); sh[2] = mix(sh[2], a.head[2] - lz * .16 - uz * .02, dip); }
      const on2 = (1 - free) * Math.abs(hug - .5) * 2; this.hold(a, 1, hug > .5 ? back : p2, hug > .5 ? [lx * .93 + ux * .25, .12, lz * .93 + uz * .25] : mixv(F, [ux * .4, .9, uz * .4], sky), hug > .5 ? N : [0, .8, 0], on2, 0); this.hold(b, 0, hug > .5 ? sh : [p2[0], p2[1] + .016, p2[2]], hug > .5 ? [N[0], -.25, N[2]] : mixv(N, [N[0] * .5, .85, N[2] * .5], sky), [0, -1, 0], on2, 0);
      a.L.gaze = b.head; b.L.gaze = turning ? null : a.head; a.L.gw = .85; b.L.gw = turning ? 0 : dipping ? .3 : .85; const tender = near * .25; a.L.smile = .55 + .3 * Math.max(up, sky, dip) - tender; b.L.smile = .6 + .35 * Math.max(up, sky, dip, mode === 'twirl' && q > 6 ? 1 : 0) - tender; b.L.laugh = (mode === 'twirl' && q > 5.6) || (dipping && q0 > 1.2) ? 1 : 0; a.L.laugh = dipping && q0 > 2 ? .6 : 0; a.f.shutTo = b.f.shutTo = near > .9 && !build && Math.sin(this.t * .55) > .1 ? .9 : 0; yield;
    }
    function m2(m) { m.home = [m.x, m.z, m.yaw]; }
    function mixv(p, q, k) { return p.map((v, i) => v + (q[i] - v) * k); }
  }
  /* one hand to a place in the room: at = where the middle of the palm goes, dir = where the fingers point, palm = where the palm looks */
  /* hands that meet stay clear of a woman's chest, whatever the dance was recorded with: they pass a little further out */
  clear(at, me) { for (const q of this.P.cast) { if (q === me || !q.chest || !LADIES.has(q.who)) continue; const X = q.chest[0] + Math.sin(q.yaw) * .13, Y = q.chest[1] + .12, Z = q.chest[2] + Math.cos(q.yaw) * .13; let x = at[0] - X, y = at[1] - Y, z = at[2] - Z; const d = Math.hypot(x, y, z); if (d > .21) continue; x += Math.sin(q.yaw) * .10; z += Math.cos(q.yaw) * .10; const l = Math.hypot(x, y, z) || 1, k = .21; at = [mix(at[0], X + x / l * k, cl((.21 - d) / .03)), mix(at[1], Y + y / l * k, cl((.21 - d) / .03)), mix(at[2], Z + z / l * k, cl((.21 - d) / .03))]; } return at; }
  hold(m, s, at, dir, palm, on, flat = 0) {
    at = this.clear(at);
    const l = Math.hypot(...dir) || 1, d = dir.map(v => v / l), c = Math.cos(m.yaw), n = Math.sin(m.yaw), S = m.scale, x = at[0] - d[0] * .082 - m.x, z = at[2] - d[2] * .082 - m.z, H = (m.hands ||= [null, null])[s] ||= [0, 0, 0, [0, 0, 1], 0, [0, -1, 0]];
    H[0] = (c * x - n * z) / S; H[1] = (at[1] - d[1] * .082) / S - m.body.sole; H[2] = (n * x + c * z) / S; H[3] = [c * d[0] - n * d[2], d[1], n * d[0] + c * d[2]]; H[4] = on; H[5] = [c * palm[0] - n * palm[2], palm[1], n * palm[0] + c * palm[2]]; m.handsOn = 1;
  }

  /* ---- the bar: ask, be handed a cup, take it to the red seat, sit, drink, talk; then dance on with it */
  *guest(m, k, first) {
    const L = m.L, home = m.home.slice(), cup = { row: k, on: false, at: null, by: null, tilt: 0 }; m.cup = null; yield* this.secs(first);
    for (;;) {
      while (this.busyBar) yield; this.busyBar = m; L.smile = .5; yield* this.walk(m, [[-4.45, 22.4], [-4.40, 25.3], COUNTER], -Math.PI / 2, { arms: m.cup ? .15 : .3, then: 'stand' }); L.busy = true; L.clip = 'stand'; L.groove = .4;
      // at the counter: one arm on the marble, a word with the barman
      const lean = { k: 0 }, B = this.barman, rest = () => { lean.k = damp(lean.k, 1, 3, this.dt); this.hold(m, 0, [-6.02, 1.128, 25.62], [-1, 0, -.25], [0, -1, 0], lean.k); }; L.gaze = B.head; L.gw = .9; B.L.gaze = m.head; B.L.gw = .9; B.L.smile = .55; let t0 = this.t;
      if (m.cup) { while (this.t - t0 < 1.0) { rest(); const q = ez((this.t - t0) / 1); this.carry(m, q, CUP_AT); yield; } cup.by = null; cup.at = CUP_AT; m.cup = null; t0 = this.t; while (this.t - t0 < .5) { rest(); m.hands[1][4] = 1 - ez((this.t - t0) / .5); yield; } }
      t0 = this.t; L.clip = 'talk'; L.talk = 1; L.over = .6; while (this.t - t0 < 2.6) { rest(); yield; } L.talk = 0; L.clip = 'stand'; B.L.nod = this.t; B.L.talk = 1; t0 = this.t; while (this.t - t0 < 1.0) { rest(); yield; } B.L.talk = 0;
      this.serve = { t: this.t, cup, had: !!cup.at }; t0 = this.t; while (this.serve) { rest(); L.gaze = cup.on && this.t - t0 > 1.6 ? this.cupAt(cup) : B.head; yield; }
      // the cup changes hands
      t0 = this.t; while (this.t - t0 < .9) { rest(); const q = ez((this.t - t0) / .9); this.hold(m, 1, [CUP_AT[0] - .017, CUP_AT[1], CUP_AT[2] - .041], [-.92, 0, .38], [.38, 0, .92], q); yield; } cup.by = m; cup.at = null; m.cup = cup; L.smile = .85; L.gaze = B.head;
      t0 = this.t; while (this.t - t0 < 1.2) { lean.k = damp(lean.k, 0, 5, this.dt); m.hands[0][4] = lean.k; this.carry(m, 1 - ez((this.t - t0) / 1.1), CUP_AT); yield; } m.hands[0][4] = 0; B.L.gaze = null; B.L.gw = 0; B.L.smile = .3; this.busyBar = null; m.carrying = 1;
      // to the seat
      const s = this.seats.indexOf(null), free = (s < 0 ? 0 : s); this.seats[free] = m; const [sx, sz] = SEATS[free]; L.gaze = null; L.gw = 0; yield* this.walk(m, [[-4.45, 25.2], [-4.55, 22.6], [-5.75, sz + .35], [-6.45, sz], [sx, sz]], Math.PI / 2, { arms: 0, then: 'stand' });
      L.busy = true; L.calm = .5; L.groove = .3; const M = this.P.data.moves, T1 = M.sitin.sec / .95, T2 = M.sitout.sec / .92; L.seat = { k: 0, y: SEAT_Y + .098 - m.body.sole, z: -.455 }; L.clip = 'sitin'; L.over = .35; t0 = this.t;
      for (;;) { const u = (this.t - t0) / T1; m.x = damp(m.x, sx, 5, this.dt); m.z = damp(m.z, sz, 5, this.dt); L.ph.sitin = Math.min(u, LAST(M.sitin.frames)); L.seat.k = ez(cl((u - .25) / .70)); if (u >= 1) break; yield; } L.seat.k = 1; L.clip = 'sit'; L.over = .5; L.smile = .5; t0 = this.t; let sip = this.t + 2, turn = 0;
      while (this.t - t0 < 40) { const o = this.seats[1 - free], pal = o?.L.seat?.k > .9 ? o : null; if (this.t > sip) { m.sip = this.t; sip = this.t + 7 + 3 * ((m.i * 13 + turn) % 4); turn++; }
        if (pal && m.cup && pal.cup && free === 0 && this.t > (this.cheers ?? this.t + 5)) this.cheers = undefined; if (pal && m.cup && pal.cup) { this.toastAt ??= this.t + 4; const q = this.t - this.toastAt; if (q > 0 && q < 2.3) { const a = m.head, b = pal.head, u = Math.sign(pal.z - m.z) || 1, w = ez(q / .75) * (1 - ez((q - 1.35) / .8)), hit = .012 * Math.max(0, 1 - Math.abs(q - .85) / .12); m.toast = { k: w, to: [(a[0] + b[0]) / 2 + .40, 1.13, (a[2] + b[2]) / 2 - u * (.050 - hit)] }; L.gaze = b; L.gw = 1; L.smile = 1; L.laugh = q > .9 && q < 1.8 ? .8 : 0; L.clip = 'sit'; L.talk = 0; if (q > 2.1) m.sip = m.sip || this.t; sip = Math.max(sip, this.t + 5); yield; continue; } m.toast = null; if (q > 2.4 && free === 0) this.toastAt = this.t + 17; }
        if (this.stage && m.cup) { const e = this.stage === 'drop' ? this.t - this.dropT : -1, H = m.head, w = e < 0 ? 0 : ez(e / .3) * (1 - ez((e - 2.6) / .8)); L.clip = 'sit'; L.talk = 0; L.gaze = this.eye && [this.eye.x, this.eye.y, this.eye.z]; L.gw = .8; L.smile = 1; L.laugh = e > 0 && e < 2.4 ? .8 : 0; if (H && w > .001) m.toast = { k: w, to: [H[0] + .30, H[1] + .16 + .02 * Math.sin(this.beat * Math.PI * 2), H[2] - .16] }; else m.toast = null; if (e > 3.4 && !m.sip && e < 3.6) m.sip = this.t; yield; if (e < 3.5) continue; }
        const who = Math.floor(this.t / 4.2) % 2 === free, say = pal && who; L.clip = say ? 'sittalk' : 'sit'; L.over = .7; L.talk = say ? 1 : 0; L.gaze = pal ? pal.head : null; L.gw = pal ? .75 : 0; L.smile = pal ? .6 : .4; L.laugh = pal && !who && this.t % 9 < 1.4 ? 1 : 0; yield; }
      m.toast = null; L.talk = 0; L.laugh = 0; L.gaze = null; L.gw = 0; L.clip = 'sitout'; L.over = .3; t0 = this.t; for (;;) { const u = (this.t - t0) / T2; L.ph.sitout = Math.min(u, LAST(M.sitout.frames)); L.seat.k = 1 - ez(cl((u - .10) / .72)); if (u >= 1) break; yield; } L.seat = null; L.clip = 'stand'; L.calm = 1; L.over = .5; this.seats[free] = null;
      yield* this.walk(m, [[-6.3, sz], home.slice(0, 2)], home[2], { arms: .2 }); L.smile = .55; yield* this.loiter(m, 36); { const s_ = this.slots, k_ = s_.filter(Boolean).length < 2 ? s_.indexOf(null) : -1; if (k_ >= 0) yield* this.visit(m, k_, true); } yield* this.loiter(m, 20);
    }
  }
  cupAt(c) { return c.pos || CUP_AT; }
  /* the hand with the cup: in front of the chest, or on the way to a place (k = 1 there); now and then to the lips */
  carry(m, k = 0, to = null) {
    const L = m.L, q = m.sip ? (this.t - m.sip) / 3.1 : 2, up = q < 1 ? ez(q / .28) * (1 - ez((q - .66) / .30)) : 0; if (q >= 1) m.sip = 0; const seat = L.seat ? L.seat.k : 0, y = m.head ? m.head[1] : 1.6, c = Math.cos(m.yaw), n = Math.sin(m.yaw), S = m.scale, hx = m.head ? (c * (m.head[0] - m.x) - n * (m.head[2] - m.z)) / S : 0, hz = m.head ? cl((n * (m.head[0] - m.x) + c * (m.head[2] - m.z)) / S, -.6, .25) : 0, sway = Math.sin(this.beat * Math.PI / 2 + m.i) * (L.clip ? .008 : .03);
    const lo = [-.165 + sway * .6 + hx * .5, y - .42 - .06 * seat + sway * .4, hz * .8 + .29 + .01 * seat], hi = [-.030 + hx, y - .115, hz + .165], x = mix(lo[0], hi[0], up), Y = mix(lo[1], hi[1], up) + .02 * Math.sin(up * Math.PI), z = mix(lo[2], hi[2], up), a = .10 + up * .75; let at = [m.x + (c * x + n * z) * S, Y, m.z + (c * z - n * x) * S];
    let f = [.50, .86 * Math.sin(a), .86 * Math.cos(a)], ax = [0, Math.cos(a), -Math.sin(a)], p = [ax[1] * f[2] - ax[2] * f[1], ax[2] * f[0] - ax[0] * f[2], ax[0] * f[1] - ax[1] * f[0]]; const w = v => [c * v[0] + n * v[2], v[1], c * v[2] - n * v[0]]; f = w(f); p = w(p);
    if (to) at = at.map((v, i) => mix(v, to[i], k)); this.hold(m, 1, [at[0] - p[0] * .042, at[1] - p[1] * .042, at[2] - p[2] * .042], f, p, 1); m.tip = up;
  }
  /* behind the bar: the hands rest on the marble; when somebody asks, the right one brings up a cup */
  bar(m) {
    const S = this.serve; if (!S) return; const q = this.t - S.t - (S.had ? 1.5 : 0), c = S.cup, W = [-6.80, .86, 25.58], top = [-6.60, 1.32, 25.50], reach = (p, d = [.86, 0, .5]) => this.hold(m, 1, [p[0] - d[2] * .045, p[1], p[2] + d[0] * .045], d, [d[2], 0, -d[0]], 1);
    if (q < -1.5 + .5) { reach([CUP_AT[0] - .04, CUP_AT[1], CUP_AT[2] + .02]); } else if (q < 0) { const k = ez((q + 1.0) / 1.0), p = [mix(CUP_AT[0], W[0], k), CUP_AT[1] + .16 * Math.sin(k * Math.PI) + (W[1] - CUP_AT[1]) * k, mix(CUP_AT[2], W[2], k)]; c.at = k < .97 ? p : null; reach(p); }
    else if (q < .7) { const k = S.had ? 1 : ez(q / .7); reach([mix(-6.30, W[0], k), mix(1.13, W[1], k), mix(25.40, W[2], k)]); c.at = null; }
    else if (q < 1.3) { reach(W); }
    else if (q < 2.5) { const k = (q - 1.3) / 1.2, a = ez(k / .55), b = ez((k - .5) / .5), p = [0, 1, 2].map(i => mix(mix(W[i], top[i], a), CUP_AT[i], b)); c.on = true; c.at = p; reach(p); }
    else if (q < 3.0) { c.at = CUP_AT; reach([CUP_AT[0] - .06 * ez((q - 2.5) / .5), CUP_AT[1], CUP_AT[2]]); }
    else this.serve = null;
  }

  /* ---- every frame, before anybody is posed */
  tick(dt, c, D) {
    this.dt = Math.max(dt, .001); this.t += dt; this.D = D; const free = !!D.free; if (this.b0 !== undefined && !free) { const v = (c.beat - this.b0) / this.dt; if (v > .3 && v < 4) this.bps = damp(this.bps, v, 1.5, dt); } this.b0 = c.beat; this.beat += free ? dt * 1.5 : Math.max(0, Math.min(.2, c.beat - (this.bl ?? c.beat))); this.bl = c.beat; if (free) this.bps = 1.5;
    const k = free ? 1 : this.bps > 2.05 ? .5 : 1; this.steps = this.bps * k; this.pace = this.steps / 2; const pos = (free ? this.beat : c.beat) * k; this.steppos = this.sp0 === undefined ? pos : this.steppos + cl(pos - this.sp0, 0, .2); this.sp0 = pos;      // (steps gone by; it never jumps when the song changes)
    this.eye = c.eye; const E = this.E = c.song || {}; this.genre = E.style || 'club'; this.style = kin(this.genre); this.party(c.party, dt);
    if (E.song !== this.heard) { if (this.heard) { this.nth = (this.nth || 0) + 1; } this.heard = E.song; }      // (what they do then: lounge-people.js, each in their own way)
    // you have just come to the decks, or some time has passed: somebody comes over; elsewhere friends start talking
    const at = c.eye && Math.hypot(c.eye.x - 5.72, c.eye.z - 17.63) < 1.6; if (at && !this.at) { this.nextV = Math.min(this.nextV ?? 9, 1.6); this.met = 0; } this.at = at; this.next -= dt; this.nextV = (this.nextV ?? 5) - dt;
    if (this.nextV <= 0) this.come(at);
    if (this.next <= 0) { this.next = (at ? 9 : 6) + 4 * Math.random(); const L = FLOOR.map(n => this.by[n]).filter(m => m && !m.gen && !m.L.busy && !spins(m)).sort((a, b) => (this.last[a.who] ?? -99 + a.i) - (this.last[b.who] ?? -99 + b.i)); this.turn = (this.turn || 0) + 1;
      const wild = this.style !== 'raga', left = wild && !this.ring && this.t - (this.ringAt ?? -26) > (at ? 70 : 38) && E.part !== 's' && E.part !== 'o' ? L.filter(m => m.x < .3) : [];
      if (left.length >= 3) { const ms = left.slice(0, 5); this.ringAt = this.t; this.ring = { ms, x: -2.55, z: 20.15, r: 1.32, gap: Math.atan2(DECK[0] + 2.55, DECK[1] - 20.15), here: 0, solo: 0, max: Math.min(3, ms.length), style: this.style, moves: ((GENRES[this.genre]?.solo || SOLO[this.style]) || SOLO.rap).filter(n => this.P.data.moves[n]) }; ms.sort((a, b) => turnOf(this.ring, a) - turnOf(this.ring, b)); for (const m of ms) m.gen = this.circle(m, this.ring); }
      else if (wild && this.turn % 5 === 1 && L.length > 1 && (this.style === 'rap' || this.style === 'rock' || this.style === 'retro')) { let best = null, d = 3.2; for (const a of L) for (const b of L) if (a !== b) { const q = Math.hypot(a.x - b.x, a.z - b.z); if (q < d) { d = q; best = [a, b]; } } if (best) { const [a, b] = best, R = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, ux: (a.x - b.x) / d, uz: (a.z - b.z) / d, here: 0, moves: (GENRES[this.genre]?.solo || SOLO[this.style]).slice(0, 5).filter(n => this.P.data.moves[n] && n !== 'spin'), together: this.style === 'rap' ? 'mob' : this.style === 'rock' ? 'pogo' : 'twist' }; a.gen = this.versus(a, b, R, 1); b.gen = this.versus(b, a, R, -1); } }
      else if (this.turn % 4 === 3) { let best = null, d = 2.6; for (const a of L) for (const b of L) if (a !== b) { const q = Math.hypot(a.x - b.x, a.z - b.z); if (q < d) { d = q; best = [a, b]; } } if (best) { const g = this.chat(...best); best[0].gen = g; best[1].gen = this.wait(); } }
      else if (L.length > 1 && this.moment(L, E)) { }
    }
    // nobody walks through anybody: whoever comes too close is pushed gently aside (a small step), the two who dance together stay
    const A = this.P.cast; for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) { const p = A[i], q = A[j]; if (p.role === 'bar' || q.role === 'bar' || p.L.friend === q || p.pal === q || q.pal === p) continue; const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz) || .01; if (d > .82) continue; const fix = m => m.role !== 'dance' || m.L.seat || m === this.busyBar || m.duo || m.hands && m.scene?.heavy && !(m.L.v > .1) || (m.pal && !(m.L.v > .1)), a = fix(p), b = fix(q); if (a && b) continue; const v = Math.min(1.0, (.82 - d) * 2.6) * this.dt, k = a ? 0 : b ? 1 : p.L.v > .3 && q.L.v < .1 ? .3 : q.L.v > .3 && p.L.v < .1 ? .7 : .5, s = .35 * v; const tx = -dz / d, tz = dx / d; p.x -= (dx / d * v + tx * s) * k; p.z -= (dz / d * v + tz * s) * k; q.x += (dx / d * v + tx * s) * (1 - k); q.z += (dz / d * v + tz * s) * (1 - k); }
    for (const m of this.P.cast) {
      if (m.gen) m.gen.next(); const L = m.L, w = this.dt; this.notice(m, L, c, dt); L.arms = damp(L.arms, L.armsTo || 0, 2.6, dt); L.close = damp(L.close || 0, L.clip === 'stand' || L.clip === 'talk' || L.clip === 'listen' ? 1 : 0, 3, dt);      // (standing and talking: the feet under the hips)
      if (m.role === 'dance' && !L.v && !(L.clip && !m.aim)) { const h = m.home, t = this.t, i = m.i, go = m.drift = m.pal ? 0 : Math.min(1, (m.drift || 0) + dt * .25), yaw = m.aim ?? h[2] + go * (.34 * Math.sin(t * .21 + i * 1.7) + .16 * Math.sin(t * .47 + i)), x = h[0] + go * (.15 * Math.sin(t * .17 + i * 2.3) + .05 * Math.sin(t * .53 + i)), z = h[1] + go * (.15 * Math.sin(t * .13 + i * 1.1) + .05 * Math.cos(t * .59 + i));
        const vx = cl((x - m.x) * .9, -.22, .22), vz = cl((z - m.z) * .9, -.22, .22); m.x += vx * w; m.z += vz * w; m.yaw += cl(wrap(yaw - m.yaw) * 1.6, -1.5, 1.5) * w; }      // on the spot, but never nailed to it
      if (m.role === 'dance' && c.eye && !L.seat && !m.duo) { const dx = m.x - c.eye.x, dz = m.z - c.eye.z, d = Math.hypot(dx, dz); if (d < 1.15 && d > .01) { const v = Math.min(1.1, (1.15 - d) * 3) * w; m.x += dx / d * v; m.z += dz / d * v; } }
      if (m.role === 'bar') { if (m.act) m.act(m, dt, c); m.acted = true; const H = m.hands[1], o = H && [H[0], H[1], H[2], [...H[3]], H[4] ?? 1, H[5] ? [...H[5]] : [0, -1, 0]]; this.bar(m); this.bw = damp(this.bw || 0, this.serve ? 1 : 0, 7, dt); if (this.serve) this.bh = m.hands[1].map(v => Array.isArray(v) ? [...v] : v); if (o && this.bh && this.bw > .002) { const k = this.bw, a = this.bh; m.hands[1] = [mix(o[0], a[0], k), mix(o[1], a[1], k), mix(o[2], a[2], k), o[3].map((v, i) => mix(v, a[3][i], k)), 1, o[5].map((v, i) => mix(v, a[5][i], k))]; } } if (m.cup && !(this.busyBar === m)) m.toast ? this.carry(m, m.toast.k, m.toast.to) : this.carry(m); }
  }

  /* who comes to the decks next: whoever was not there for longest (nearly), and never on the clock */
  floor() { return FLOOR.map(n => this.by[n]).filter(Boolean); }
  come(at) {
    const out = this.slots.filter(Boolean).length, free = FRONT.map((p, i) => i).filter(i => !this.slots[i]); this.nextV = (at ? 6 : 10) + 7 * Math.random(); if (out >= 2 || !free.length) { this.nextV = 3; return; } const due = this.style !== 'raga' && this.t - (this.ringAt ?? -26) > (at ? 66 : 34);      // (a circle is about to open on the far side: nobody leaves there now)
    const L = FLOOR.map(n => this.by[n]).filter(m => m && !m.gen && !m.L.busy && !m.sig && !spins(m) && !(due && m.x < .3)).sort((a, b) => (this.came?.[a.who] ?? -99 + (a.i * 7) % 10) - (this.came?.[b.who] ?? -99 + (b.i * 7) % 10)); if (!L.length) { this.nextV = 2; return; } this.met = (this.met || 0) + 1;
    const from = (m, i) => Math.hypot(m.x - FRONT[i][0], m.z - FRONT[i][1]), m = L[Math.min(L.length - 1, Math.random() * 2 | 0)]; if (this.met % 4 === 3 && !out) { const o = L.filter(q => q !== m && Math.hypot(q.x - m.x, q.z - m.z) < 3.4)[0]; if (o) { const R = { k: [0, 1], here: 0 }, [a, b] = from(m, 0) + from(o, 1) < from(m, 1) + from(o, 0) ? [m, o] : [o, m]; a.gen = this.both(a, 0, b, R); b.gen = this.both(b, 1, a, R); return; } }
    free.sort((a, b) => Math.abs(from(m, a) - 1.8) - Math.abs(from(m, b) - 1.8)); m.gen = this.visit(m, free[0]);
  }
  /* which small scene next: never the same twice in a row, never two of a kind at once */
  moment(L, E) {
    const near = (d, ok = () => true) => { let best = null; for (const a of L) for (const b of L) if (a !== b && ok(a, b)) { const q = Math.hypot(a.x - b.x, a.z - b.z); if (q < d && q > .55) { d = q; best = [a, b]; } } return best; }, all = ['hug', 'film', 'whisper', 'invite', 'selfie'], raga = this.style === 'raga', hot = E.part === 'h' || E.part === 'l'; this.mo = this.mo ?? -1; if (this.turn % 2) return false;
    for (let i = 1; i <= all.length; i++) { const n = all[(this.mo + i) % all.length], k = this.phones ? this.phones.findIndex(p => !this.P.cast.some(m => m.show?.k === p.k)) : -1; if (n === 'film' && (k < 0 || !hot || raga)) continue; if (n === 'selfie' && k < 0) continue; if (n === 'invite' && (raga || this.ring || this.P.cast.some(m => m.pairing))) continue;
      const p = n === 'film' ? [L[(this.turn * 3) % L.length]] : near(n === 'invite' ? 3.4 : 3.0); if (!p) continue; this.mo = (this.mo + i) % all.length; const [a, b] = p;
      if (n === 'film') a.gen = this.film(a, k); else { if (n === 'invite') { const d = Math.hypot(a.x - b.x, a.z - b.z) || 1; a.gen = this.invite(a, b, { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, ux: (a.x - b.x) / d, uz: (a.z - b.z) / d, here: 0, moves: ((GENRES[this.genre]?.solo || SOLO[this.style]) || SOLO.club).slice(0, 5).filter(q => this.P.data.moves[q] && q !== 'spin'), together: this.style === 'rap' ? 'mob' : this.style === 'rock' ? 'pogo' : this.style === 'club' ? 'hammer' : 'twist' }); } else a.gen = n === 'selfie' ? this.selfie(a, b, k) : this[n](a, b); b.gen = this.wait(); } return true; }
    return false;
  }
  /* you walk past: one of those near you looks up, and answers in their own way; the others go on dancing */
  notice(m, L, c, dt) {
    m.saw = (m.saw || 0) - dt; if (!c.eye || m.role !== 'dance' || L.busy || L.friend || m.gen) return; const dx = c.eye.x - m.x, dz = c.eye.z - m.z, d = Math.hypot(dx, dz), a = Math.abs(wrap(Math.atan2(dx, dz) - m.yaw)), way = m.own?.hello || 'smile';
    if (d < 2.4 && a < 1.5 && m.saw < 0 && this.t > (this.quietTill || 0)) { m.saw = 45 + 40 * rnd(m); m.seen = this.t; this.quietTill = this.t + 2.6 + 3 * rnd(m); if (way.startsWith('d_') && this.t - ((this.did ||= {})[plain(way)] ?? -999) > 60 && !m.sig) { this.did[plain(way)] = this.t; this.P.sign(m, way, .5); } if (way === 'chin') L.nod = this.t + .45; }
    if (m.seen !== undefined) { const q = this.t - m.seen, T = way === 'shy' ? 2.9 : way === 'chin' ? 1.8 : 3; if (q < T) { const off = way === 'shy' && q > 1.1 && q < 2.1; L.gaze = off ? [c.eye.x + dz / d * 1.3, .9, c.eye.z - dx / d * 1.3] : [c.eye.x, c.eye.y - .03, c.eye.z]; L.gw = off ? .5 : .95; m.f.hi = way === 'chin' ? .3 : 1; if (way === 'smile') L.tilt = .10 * ez(q / .6) * (1 - ez((q - 2.3) / .6)); } else { m.seen = undefined; L.gaze = null; L.gw = 0; L.tilt = 0; m.f.hi = 0; } }
  }

  /* where they look: the head turns towards it, the eyes the rest of the way */
  head(m, L, look, c) {
    if (m.own && !m.own.look) look *= .1;
    const P = this.P, dt = this.dt, you = c.eye && Math.max(look, L.look ? .7 * (.5 + .5 * Math.sin(this.t * .5 + m.i)) : 0) > .12, near = c.eye && Math.hypot(c.eye.x - m.x, c.eye.z - m.z) < 4.2; let at = null, w = 0;
    if (L.friend) { at = L.friend.head; w = .9; } else if (L.gaze) { at = L.gaze; w = L.gw || .8; } else if (you) { at = [c.eye.x, c.eye.y, c.eye.z]; w = Math.max(look, .75); } m.f.to = at || (near && m.f.look > 0 ? [c.eye.x, c.eye.y, c.eye.z] : null);
    let a = 0, p = 0; if (at) { const dx = at[0] - m.x, dz = at[2] - m.z, d = Math.hypot(dx, dz) || 1; a = wrap(Math.atan2(dx, dz) - m.yaw); const back = cl((2.5 - Math.abs(a)) / .5); a = cl(a, -1.25, 1.25) * w * ez(back); p = cl(Math.atan2((m.head ? m.head[1] : 1.6) - at[1], d), -.35, .40) * w; } else if (L.clip && L.clip.startsWith('walk')) { a = 0; }
    L.yaw_ = damp(L.yaw_, a, 4.2, dt); L.pit_ = damp(L.pit_, p - (m.tip || 0) * .16, 4.2, dt); if (Math.abs(L.yaw_) + Math.abs(L.pit_) > .004) { P._turn(m.q, 3, 0, L.yaw_ * .18, 0); P._turn(m.q, 4, L.pit_ * .4, L.yaw_ * .30, 0); P._turn(m.q, 5, L.pit_ * .6, L.yaw_ * .42, 0); }
    if (L.lean || L.ln) { L.ln = damp(L.ln || 0, L.lean || 0, 6, dt); P._turn(m.q, 1, L.ln * .7, 0, 0); P._turn(m.q, 2, L.ln * .6, 0, 0); P._turn(m.q, 3, L.ln * .5, 0, 0); P._turn(m.q, 4, -L.ln * .5, 0, 0); } if (L.tilt || L.tl) { L.tl = damp(L.tl || 0, L.tilt || 0, 5, dt); P._turn(m.q, 4, 0, 0, L.tl * .5); P._turn(m.q, 5, 0, 0, L.tl); }
    if (L.snap) P._turn(m.q, 5, .10 * L.snap, -.62 * L.snap, .12 * L.snap), P._turn(m.q, 4, 0, -.28 * L.snap, 0); if (L.shake) { P._turn(m.q, 2, L.shake, 0, L.shake * .5); P._turn(m.q, 3, L.shake * .8, 0, 0); }
    if (L.nod && this.t > L.nod && this.t - L.nod < 1.2) P._turn(m.q, 5, .16 * Math.sin((this.t - L.nod) * 11) * (1 - (this.t - L.nod) / 1.2), 0, 0);
  }

  /* after a figure is posed: its cup, and its face */
  after(r, m, L, c) {
    const P = this.P, f = m.f, dt = this.dt, t = this.t;
    if (m.cup) { const { R, T } = P, o = 13 * 9, cy = Math.cos(m.yaw), sy = Math.sin(m.yaw), S = m.scale, B = m.body.palm, y = [R[o + 1], R[o + 4], R[o + 7]], p = [0, 1, 2].map(i => R[o + i * 3] * B[3] + R[o + i * 3 + 1] * B[4] + R[o + i * 3 + 2] * B[5]), a = [y[1] * p[2] - y[2] * p[1], y[2] * p[0] - y[0] * p[2], y[0] * p[1] - y[1] * p[0]], w = v => [cy * v[0] + sy * v[2], v[1], cy * v[2] - sy * v[0]], q = [0, 1, 2].map(i => T[39 + i] + y[i] * .080 + p[i] * .046); const g = w(q); m.cup.pos = [g[0] * S + m.x, g[1] * S + m.body.sole * S, g[2] * S + m.z]; m.cup.ax = w(a); m.cup.fw = w(y); }
    if (m.show?.at) { const { R, T } = P, o = 13 * 9, cy = Math.cos(m.yaw), sy = Math.sin(m.yaw), S = m.scale, B = m.body.palm, y = [R[o + 1], R[o + 4], R[o + 7]], p = [0, 1, 2].map(i => R[o + i * 3] * B[3] + R[o + i * 3 + 1] * B[4] + R[o + i * 3 + 2] * B[5]), w = v => [cy * v[0] + sy * v[2], v[1], cy * v[2] - sy * v[0]], g = w([0, 1, 2].map(i => T[39 + i] + y[i] * .098 + p[i] * .024)); m.show.pos = [g[0] * S + m.x, (g[1] + m.body.sole) * S, g[2] * S + m.z]; m.show.palm = w(p); m.show.fing = w(y); }
    // the face
    f.at -= dt; if (f.at < -.30) f.at = rnd(m) < .13 ? .10 : 1.8 + 3.8 * rnd(m); const b_ = -f.at, wink = b_ <= 0 ? 0 : b_ < .08 ? b_ / .08 : b_ < .15 ? 1 : ez(cl((.30 - b_) / .15)), dream = !L.busy && m.role === 'dance' && (m.now === 'waves' || m.now === 'vibe' || m.now === 'roll' || m.now === 'vibe_m' || m.now === 'waves_m') && Math.sin(t * .4 + m.i) > .2 ? .92 : 0; f.shut = damp(f.shut || 0, dream, 4, dt); f.blink = Math.max(wink, f.shut, f.hug = damp(f.hug || 0, f.shutTo || 0, 6, dt), .10 * f.smile);      // shut fast, open slowly, now and then twice
   
    const joy = cl(c.drop * .8 + c.hold * .5), laugh = L.laugh ? 1 : 0, syl = L.talk ? cl(.5 + .55 * Math.sin(t * 13 + m.i) * Math.sin(t * 5.3 + m.i * 2) + .25 * Math.sin(t * 21)) * (Math.sin(t * 1.9 + m.i) > -.75 ? 1 : 0) : 0, on = c.beat - Math.floor(c.beat), E = c.song || {}, sing = (E.mouth || 0) * (L.talk || L.friend && !L.sing || m.role === 'bar' || c.look > .5 ? 0 : E.chorus ? 1 : L.sing || m.i % 3 === 0 ? .85 : 0) * .62;      // the mouth goes with the line that is really being sung: everybody in the chorus, a few in the verse
    f.smile = damp(f.smile, cl(Math.max(L.smile + (f.hi || 0) * .35 + .10 * Math.sin(t * .31 + m.i * 2), joy * .95, laugh * 1.05) * (WIDE[m.who] || 1) - .35 * L.talk * .5 - .3 * (m.tip || 0), 0, 1.1), 3.2, dt); f.open = damp(f.open, m.tip > .5 ? .10 : Math.max(syl * .42, (L.wide || 0) * .55, (L.puff || 0) * (.10 + .06 * Math.sin(t * 9)), sing * .7, joy * .45, laugh * (.38 + .10 * Math.sin(t * 17))), 16, dt); f.round = damp(f.round, L.talk ? .55 * cl(Math.sin(t * 7.1 + m.i * 3)) : sing ? .75 * (E.vowel || 0) : 0, 12, dt); f.brow = damp(f.brow, cl(joy * .8 + laugh * .5 + (L.up || 0) * .8 + (L.talk ? .5 * cl(Math.sin(t * 2.3 + m.i)) : .12 + .2 * cl(Math.sin(t * .45 + m.i * 1.9) - .5) * 2)), 5, dt);
    if (SHADES.has(m.who)) f.open = Math.min(f.open, .13);      // (behind dark glasses the lips only part a little)
    f.jump = (f.jump ?? 0) - dt; if (f.jump < 0) { f.jump = .5 + 1.9 * rnd(m); f.look = rnd(m) - .45; const k = f.to ? .06 : .24; f.sx = (rnd(m) - .5) * 2 * k; f.sy = (rnd(m) - .5) * k; }      // eyes never rest on one point
    { const g = f.to, o = f.was; if (g && o && Math.hypot(g[0] - o[0], g[1] - o[1], g[2] - o[2]) > .45 && f.at > .5 && rnd(m) < .6) f.at = 0; f.was = g && [...g]; }      // a big look elsewhere usually comes with a blink
    this.faces?.(m, L, f, dt); P._face(r, f, f.to); if (r === P.n - 1) this.draw();
  }
  /* the cups: standing, being handed over, or in a hand */
  draw() {
    if (this.phones) for (const q of this.phones) { const m = this.P.cast.find(m => m.show?.k === q.k), h = m?.show; q.set(h?.pos && h.on > .12 ? h : null, this.t); }
    const P = this.P, W = P.px.length / 4 / P.tex.image.height; for (const k of this.rows) { const o = (P.cups[k.row].row * W) * 4, px = P.px, p = k.at || (k.by ? k.pos : null);
      if (!p || !k.on) { for (let i = 0; i < 12; i++) px[o + i] = 0; continue; } let y = [0, 1, 0], z = [0, 0, 1]; if (!k.at && k.ax) { y = k.ax; z = k.fw; } const l = Math.hypot(...y) || 1; y = y.map(v => v / l); const d = z[0] * y[0] + z[1] * y[1] + z[2] * y[2]; z = z.map((v, i) => v - y[i] * d); const q = Math.hypot(...z) || 1; z = z.map(v => v / q); const x = [y[1] * z[2] - y[2] * z[1], y[2] * z[0] - y[0] * z[2], y[0] * z[1] - y[1] * z[0]];
      for (let i = 0; i < 3; i++) { px[o + i * 4] = x[i]; px[o + i * 4 + 1] = y[i]; px[o + i * 4 + 2] = z[i]; px[o + i * 4 + 3] = p[i]; } }
  }
}
const spins = m => /spin/.test(m.b) || (m.mix < 1 && /spin/.test(m.a));      // (nobody is stopped in the middle of a turn)
const turnOf = (R, m) => (Math.atan2(m.x - R.x, m.z - R.z) - R.gap + Math.PI * 6) % (Math.PI * 2);      // (round the circle, starting at the gap that faces the decks)
const rnd = m => (m.seed2 = ((m.seed2 ?? m.i * 5261 + 91) * 48271) % 2147483647) / 2147483647;
