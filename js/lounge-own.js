/* (2026-12-28, his words: "how can everyone do same thing, make everyone different from each other")
   Who each person in After Hours is: the dances that are theirs in each kind of music, how big and how late they move, how they hold themselves, how they put their hands up,
   what they do when a new song starts or while you change the record, how they answer when you walk past, and what they do when they come to the decks.
   A gesture belongs to one person, two at the most; lounge-life.js never shows the same one twice within a minute and a half.
   late: beats behind the music. pose: leaning, to the side, chin, head to the side (radians). up: what the arms do on a drop. up_: how much of the drop it takes. look: do they watch you while you change records */
export const OWN = {
  silk: { late: .09, amp: .92, pose: [-.02, .03, -.03, .07], up: 'cheer', arms: [6, 10], up_: .15, still: 'listen', look: 1, fresh: 'd_hair', hello: 'shy',
    fav: { rap: ['milly', 'eight'], rock: ['vibe', 'snap'], retro: ['charl3', 'eight'], club: ['eight', 'waves'], raga: ['nritta', 'light'] }, acts: ['d_hair', 'near', 'back', 'd_snapup_m', 'dig'] },
  shirt: { late: .03, amp: 1.0, pose: [-.03, -.02, -.05, -.04], up: 'd_fist_m', arms: [10, 14], up_: .3, still: 'stand', look: 1, fresh: 'd_salute_m', hello: 'chin', fav: { rap: ['lean', 'bars'], rock: ['guitar'], retro: ['swing', 'groove'], club: ['jack', 'low'], raga: ['sway'] }, acts: ['near', 'd_salute_m', 'd_guns'] },
  gold: { late: .05, amp: 1.12, pose: [-.03, -.02, -.06, -.06], up: 'd_snapup', arms: [6, 10], up_: .1, still: 'stand', look: 1, fresh: 'd_fan', hello: 'd_fingers',
    fav: { rap: ['woah', 'heels'], rock: ['spin', 'waves'], retro: ['shimmy', 'thumka'], club: ['thumka', 'shimmy'], raga: ['korvai', 'mudra'] }, acts: ['ask', 'spin', 'd_kiss', 'near', 'd_fan_m'] },
  jacket: { late: .12, amp: .84, pose: [-.05, .04, -.07, .03], up: null, arms: [6, 14], up_: 0, still: 'fold', look: 1, fresh: null, hello: 'chin',
    fav: { rap: ['lean', 'dust'], rock: ['step', 'guitar'], retro: ['stroll', 'lean'], club: ['tut', 'low'], raga: ['fold'] }, acts: ['fold', 'd_scratch', 'near', 'd_salute', 'dig'] },
  emer: { late: .06, amp: 1.0, pose: [0, .02, 0, -.05], up: 'd_roof', arms: [6, 14], up_: .25, still: 'listen', look: 0, fresh: null, hello: 'shy', fav: { rap: ['rbounce', 'milly'], rock: ['waves'], retro: ['twist2', 'thumka'], club: ['waves', 'eight'], raga: ['tala'] }, acts: ['near', 'd_shrug', 'd_snapup'] },
  bob: { late: .02, amp: .96, pose: [-.02, -.03, -.05, .05], up: 'd_one', arms: [6, 10], up_: .2, still: 'stand', look: 0, fresh: 'd_ear', hello: 'd_shades',
    fav: { rap: ['cabbage', 'snap'], rock: ['twostep', 'spin'], retro: ['twist2', 'snap'], club: ['liquid', 'snap'], raga: ['sway', 'vibe'] }, acts: ['d_ear', 'near', 'd_one_m', 'back', 'd_shades_m'] },
  pony: { late: 0, amp: 1.18, pose: [.04, 0, .02, 0], up: 'cheer', arms: [6, 14], up_: 0, still: 'stand', look: 1, fresh: 'd_call', hello: 'd_beckon',
    fav: { rap: ['runman', 'mob'], rock: ['skank', 'pogo'], retro: ['charles2', 'runman'], club: ['runman', 'shuffle'], raga: ['jathi', 'garba'] }, acts: ['d_drums', 'jump', 'd_beckon', 'near', 'd_raise'] },
  tee: { late: .04, amp: 1.14, pose: [.05, .03, .03, -.05], up: 'd_roof', arms: [6, 14], up_: .1, still: 'stand', look: 0, fresh: 'd_roof', hello: 'd_guns',
    fav: { rap: ['cabbage', 'crowd'], rock: ['skank', 'kick'], retro: ['twist', 'cabbage'], club: ['cabbage', 'kick'], raga: ['sway'] }, acts: ['cheers', 'd_guns', 'near', 'd_call', 'd_shrug'] },
  plum: { late: .10, amp: .95, pose: [0, -.04, -.02, .08], up: null, arms: [6, 14], up_: 0, still: 'listen', look: 0, fresh: 'd_conduct', hello: 'smile',
    fav: { rap: ['vibe', 'garba'], rock: ['roll', 'sway'], retro: ['light', 'garba'], club: ['roll', 'garba'], raga: ['tala', 'light'] }, acts: ['d_conduct', 'near', 'g_pray', 'd_round', 'dig'] },
  polo: { late: .07, amp: 1.05, pose: [-.04, 0, -.05, 0], up: 'd_fist', arms: [6, 10], up_: .15, still: 'fold', look: 1, fresh: 'd_tempo', hello: 'd_salute_m',
    fav: { rap: ['collar', 'bars'], rock: ['guitar', 'collar'], retro: ['foot', 'bhangra'], club: ['bhangra', 'collar'], raga: ['natya', 'sway'] }, acts: ['d_thumb_m', 'near', 'cheers', 'd_fist', 'd_tempo_m', 'd_collar'] } };
/* how long a gesture lasts, in beats (anything else: seven); quiet ones that suit a raga; what the face does with it */
export const LONG = { d_hair: 3.3, d_kiss: 3.8, d_shades: 3.9, d_salute: 3.6, d_thumb: 5, g_pray: 4, d_beckon: 5.2, d_fingers: 4 }, CALM = new Set(['near', 'cheers', 'dig', 'd_hair', 'd_conduct', 'g_pray', 'd_kiss', 'd_shrug', 'fold', 'd_shades', 'd_round', 'd_fan']);
export const MOOD = { d_call: { open: 1, smile: .9 }, d_kiss: { smile: .75 }, d_fan: { smile: .7, puff: 1 }, d_ear: { smile: .6, brow: 1 }, d_one: { smile: .8, sing: 1 }, d_shrug: { laugh: .5, brow: 1 }, d_conduct: { smile: .6 }, d_drums: { smile: .5, puff: 1 }, d_guns: { laugh: .5 }, d_beckon: { smile: .95, brow: 1 }, d_salute: { smile: .45 }, d_scratch: { smile: .3 }, d_roof: { smile: .9, open: 1 }, d_raise: { smile: .85, sing: 1 }, d_fist: { smile: .5, sing: 1 }, g_pray: { smile: .7 }, d_tempo: { smile: .3 } };
export const plain = n => n.replace(/_m$/, '');
