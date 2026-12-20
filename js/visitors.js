/* The private numbers page (visitors.html). Reads GoatCounter with a read-only key kept on this device. */
import { WORKS, ORDER } from './data.js';
import { CODE } from './count.js';
const $ = s => document.querySelector(s), K = 'ng-visitors', S = { days: 7, demo: new URLSearchParams(location.search).has('demo') };
const saved = () => { try { return JSON.parse(localStorage.getItem(K) || 'null'); } catch (e) { return null; } };
const fmt = n => (n || 0).toLocaleString('en-IN'), ppl = n => `${fmt(n)} ${n === 1 ? 'visitor' : 'visitors'}`;
const pad = n => String(n).padStart(2, '0'), key = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const nice = (k, long) => new Date(k + 'T12:00').toLocaleDateString('en-GB', long ? { weekday: 'long', day: 'numeric', month: 'long' } : { day: 'numeric', month: 'short' });
const el = (t, txt, c) => { const e = document.createElement(t); if (txt != null) e.textContent = txt; if (c) e.className = c; return e; };
const WALK = [['visit', 'Opened the site'], ['entered', 'Entered the museum'], ['hall-packaging', 'Hall 01, Packaging'], ['hall-identity', 'Hall 02, Identity'], ['hall-campaigns', 'Hall 03, Campaigns'], ['hall-editorial', 'Hall 04, Editorial'], ['hall-redesign', 'Hall 05, Redesign'], ['hall-backroom', 'After Hours'], ['centerpiece', 'CenterPiece'], ['credits', 'Closing credits']];

async function api(path, q = {}) {
  const c = saved(), u = new URL(`https://${c.code}.goatcounter.com/api/v0/stats/${path}`);
  const a = new Date(); a.setHours(0, 0, 0, 0); a.setDate(a.getDate() - S.days + 1); const b = new Date(); b.setMinutes(0, 0, 0); b.setHours(b.getHours() + 1);
  Object.entries({ start: a.toISOString(), end: b.toISOString(), ...q }).forEach(([k, v]) => u.searchParams.set(k, v));
  const r = await fetch(u, { headers: { Authorization: 'Bearer ' + c.key, 'Content-Type': 'application/json' } });
  if (r.status === 401 || r.status === 403) throw Object.assign(new Error('GoatCounter did not accept this key. Check that you copied all of it and that “Read statistics” is ticked.'), { auth: true });
  if (r.status === 429) throw new Error('Too many requests. Wait a few seconds, then tap Refresh.');
  if (!r.ok) throw new Error(`GoatCounter answered with an error (${r.status}). Try again in a minute.`);
  return r.json();
}
async function load() {
  if (S.demo) return sample();
  const H = await api('hits', { limit: 100 }), n = {}, title = {}; let day = {}, vid = null;
  for (const h of H.hits || []) { n[h.path] = h.count; title[h.path] = h.title; if (h.path === 'visit') { vid = h.path_id; (h.stats || []).forEach(s => (day[s.day] = s.daily)); } }
  const lists = { toprefs: [], locations: [], sizes: [] };
  if (vid != null) await Promise.all(Object.keys(lists).map(async p => { lists[p] = (await api(p, { limit: 8, include_paths: vid })).stats || []; }));
  // where people came from is kept on the page views, not on the "visit" step
  const pv = (H.hits || []).find(h => h.path === '/'); if (pv) lists.toprefs = (await api('toprefs', { limit: 8, include_paths: pv.path_id })).stats || [];
  return { n, day, ...lists };
}
function sample() {   // made-up numbers for looking at the layout
  const day = {}, n = {}; let t = 0, seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = S.days - 1; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); const v = Math.round(8 + rnd() * 16 + ([0, 6].includes(d.getDay()) ? 9 : 0)); day[key(d)] = v; t += v; }
  [1, .78, .71, .55, .47, .4, .33, .27, .2, .12].forEach((f, i) => (n[WALK[i][0]] = Math.round(t * f)));
  ORDER.concat('castle').forEach((id, i) => { n['work-' + id] = Math.round(t * (.68 - i * .03)); n['case-' + (WORKS[id].case || id)] = Math.round(t * (.04 + rnd() * .15)); });
  [['stay-1', .66], ['stay-3', .41], ['stay-5', .22], ['stay-10', .07], ['contact-whatsapp', .05], ['contact-instagram', .07], ['contact-linkedin', .04]].forEach(([k, f]) => (n[k] = Math.round(t * f)));
  const L = a => a.map(([name, f]) => ({ name, count: Math.round(t * f) }));
  return { n, day, toprefs: L([['', .46], ['instagram.com', .3], ['linkedin.com', .16], ['Google', .08]]), locations: L([['India', .74], ['United States', .09], ['United Kingdom', .06], ['Germany', .04]]), sizes: L([['Phones', .69], ['Computer monitors', .25], ['Tablets', .06]]) };
}
function bars(ul, rows, base, pct) {
  ul.innerHTML = ''; if (!rows.some(r => r[1])) { ul.append(el('li', 'Nothing yet in this period.')); return; }
  const m = base || Math.max(...rows.map(r => r[1]), 1);
  rows.forEach(([name, v]) => { const li = el('li', null, v ? '' : 'z'), val = el('span', fmt(v), 'v'); if (pct) val.append(el('small', Math.round(v / m * 100) + '%')); const t = el('span', null, 't'), i = el('i'); i.style.width = Math.min(100, v / m * 100) + '%'; t.append(i); li.append(el('span', name), val, t); ul.append(li); });
}
function table(t, head, rows) { t.innerHTML = ''; const tr = (c, r) => { const e = el('tr'); r.forEach(x => e.append(el(c, x))); return e; }; t.append(tr('th', head), ...rows.map(r => tr('td', r.map(x => typeof x === 'number' ? fmt(x) : x)))); }
function paint(D) {
  const n = D.n, days = []; for (let i = S.days - 1; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); const k = key(d); days.push([k, D.day[k] || 0]); }
  const tot = days.reduce((a, d) => a + d[1], 0), today = days.at(-1)[1], yest = days.at(-2)[1];
  $('#today').textContent = fmt(today); document.querySelector('.hero-l').textContent = (today === 1 ? 'visitor' : 'visitors') + ' today'; $('#yest').textContent = `${fmt(yest)} yesterday`;
  $('#perSay').innerHTML = ''; $('#perSay').append(el('b', ppl(tot)), ` in the last ${S.days} days, about ${fmt(Math.round(tot / S.days))} a day.`);
  const ch = $('#chart'), mx = Math.max(1, ...days.map(d => d[1])); ch.innerHTML = ''; ch.className = 'chart' + (S.days > 7 ? ' many' : ''); ch.append(el('span', 'busiest ' + fmt(mx), 'mx'));
  const B = days.map(([, v]) => { const i = el('i'); i.style.height = v ? `max(3px,${v / mx * 86}%)` : '0'; ch.append(i); return i; });
  ch.setAttribute('aria-label', `Visitors per day, last ${S.days} days. Highest ${mx}.`); $('#a0').textContent = nice(days[0][0]); $('#a1').textContent = 'today';
  const hint = () => { $('#read').textContent = tot ? 'Touch a bar to see its day.' : ''; ch.classList.remove('pick'); }; hint();
  ch.onpointerdown = ch.onpointermove = e => { const r = ch.getBoundingClientRect(), k = Math.max(0, Math.min(days.length - 1, Math.floor((e.clientX - r.left) / r.width * days.length))); B.forEach((b, j) => b.classList.toggle('on', j === k)); ch.classList.add('pick'); $('#read').textContent = `${nice(days[k][0], true)}: ${ppl(days[k][1])}`; };
  ch.onpointerleave = e => { if (e.pointerType === 'mouse') hint(); };
  table($('#dayT'), ['Day', 'Visitors'], days.slice().reverse().map(([k, v]) => [nice(k, true), v]));
  const W = WALK.map(([k, t]) => [t, n[k] || 0]), open = W[0][1]; bars($('#walk'), W, open, true);
  const say = $('#walkSay'); say.innerHTML = ''; const inn = W[1][1];
  if (inn >= 10) { let w = 1, d = -1; for (let i = 1; i < W.length - 1; i++) if (W[i][1] - W[i + 1][1] > d) { d = W[i][1] - W[i + 1][1]; w = i; } say.append('Most people who leave the walk do it after ', el('b', W[w][0].replace('Entered the museum', 'the first room')), `. ${Math.round(W[7][1] / inn * 100)}% of those who enter reach the last room.`); }
  else say.textContent = 'Each step counts people who reached it. The share is out of everyone who opened the site.';
  const ids = ORDER.concat('castle').filter((x, i, a) => WORKS[x] && a.indexOf(x) === i);
  table($('#proj'), ['Project', 'Stopped at', 'Opened'], ids.map(id => [WORKS[id].title, n['work-' + id] || 0, n['case-' + (WORKS[id].case || id)] || 0]).sort((a, b) => b[2] - a[2] || b[1] - a[1]));
  bars($('#stay'), [['Over 1 minute', n['stay-1'] || 0], ['Over 3 minutes', n['stay-3'] || 0], ['Over 5 minutes', n['stay-5'] || 0], ['Over 10 minutes', n['stay-10'] || 0]], open, true);
  bars($('#contact'), [['WhatsApp', n['contact-whatsapp'] || 0], ['Instagram', n['contact-instagram'] || 0], ['LinkedIn', n['contact-linkedin'] || 0], ['Email', n['contact-email'] || 0]]);
  const L = a => a.map(x => [x.name || 'Unknown', x.count]); bars($('#refs'), D.toprefs.map(x => [x.name || 'Typed the address or a private app', x.count])); bars($('#loc'), L(D.locations)); bars($('#size'), L(D.sizes));
}
const view = on => { $('#wait').hidden = true; $('#setup').hidden = on; $('#app').hidden = !on; $('#hd').hidden = !on; $('#again').hidden = !on; $('#demo').hidden = !(on && S.demo); $('#out').textContent = S.demo ? 'Leave the sample' : 'Disconnect this phone'; };
let busy = 0;
async function go() {
  document.querySelectorAll('.range button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.d === S.days)); const me = ++busy; $('#again').textContent = 'Loading'; $('#wait').hidden = !($('#app').hidden && $('#setup').hidden);
  try { const D = await load(); if (me !== busy) return; view(true); paint(D); $('#err').textContent = ''; }
  catch (e) { if (me !== busy) return; const m = e.auth || e.message.includes('GoatCounter') || e.message.includes('requests') ? e.message : 'Could not reach GoatCounter. Check the internet and the code, then try again.'; if ($('#app').hidden || e.auth) { view(false); $('#err').textContent = m; } else { $('#perSay').textContent = m; } }
  $('#again').textContent = 'Refresh';
}
$('#codeBox').hidden = !!CODE; $('#code').required = !CODE;
$('#f').addEventListener('submit', e => { e.preventDefault(); S.demo = false; const code = (CODE || $('#code').value).trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\.goatcounter\.com.*$/, ''); if (!/^[a-z0-9-]+$/.test(code)) { $('#err').textContent = 'The code has only letters, numbers and dashes.'; return; }
  localStorage.setItem(K, JSON.stringify({ code, key: $('#key').value.trim() })); go(); });
$('#see').addEventListener('click', () => { S.demo = true; go(); scrollTo(0, 0); });
$('#out').addEventListener('click', () => { if (!S.demo) localStorage.removeItem(K); S.demo = false; $('#key').value = ''; saved() ? go() : view(false); scrollTo(0, 0); });
$('#again').addEventListener('click', go);
document.querySelectorAll('.range button').forEach(b => b.addEventListener('click', () => { S.days = +b.dataset.d; go(); }));
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && !$('#app').hidden && !S.demo) go(); });
S.demo || saved() ? go() : view(false);
