/* (2026-12-27, his ask: dance as per the song) What the song is doing at this very beat, for the crowd: its style, the part it is in, the line being sung, and a gesture that suits the line.
   All of it was heard beforehand (tools/lounge/listen.py -> lounge-score.js): only beats and names, no words, so nothing is worked out while you watch. */
import { SCORE } from './lounge-score.js';

const heard = {};
/* where in a sorted list the last entry at or before beat b is (steps on from where it was: songs mostly go forward) */
const seek = (L, i, b, at) => { if (i >= L.length || i < 0 || at(L[i]) > b) i = 0; while (i + 1 < L.length && at(L[i + 1]) <= b) i++; return i; };
/* song: its key; b: its own beat (0 = the first bar of the recording); bpm: how fast */
export function listen(song, b, bpm, out) {
  const S = SCORE[song]; out.song = song; if (!S) { out.style = 'club'; out.part = 'v'; out.mouth = 0; out.cue = null; out.burst = 0; out.chorus = 0; return out; }
  const h = heard[song] ||= { p: 0, l: 0, c: 0, d: 0 }; h.p = seek(S.parts, h.p, b + .9, x => x[0]); out.style = S.style; out.feel = S.feel; out.part = S.parts[h.p][1]; out.since = b - S.parts[h.p][0]; out.fast = bpm > 125 && (S.style === 'rap' || S.half) ? 2 : 1;      // (a little ahead: whoever dances knows the song and changes on the beat, not after it)
  let m = 0, k = 0; if (S.lines.length) { h.l = seek(S.lines, h.l, b, x => x[0]); const [a, len, syl, ch] = S.lines[h.l], q = (b - a) / Math.max(.4, len); if (q >= 0 && q < 1) { const s = q * syl, n = Math.floor(s) + h.l * 7; m = Math.pow(Math.sin((s - Math.floor(s)) * Math.PI), .7) * (.45 + .55 * (((n * 37) % 11) / 10)); out.vowel = ((n * 53) % 7) / 6; k = ch; } out.line = h.l; }
  out.mouth = m; out.chorus = k; out.cue = null; if (S.cues.length) { h.c = seek(S.cues, h.c, b + .5, x => x[0]); const q = S.cues[h.c]; if (b + .5 >= q[0] && b < q[0] + 4.5) { out.cue = q[1]; out.cueAt = b - q[0]; out.cueId = h.c; } }
  out.burst = 0; if (S.drops.length) { h.d = seek(S.drops, h.d, b, x => x); const q = b - S.drops[h.d]; if (q >= 0 && q < 8) out.burst = 1 - q / 8; }
  return out;
}
export const styleOf = song => SCORE[song]?.style || 'club';
