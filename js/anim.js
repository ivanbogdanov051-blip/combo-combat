// Poses. A pose is a flat list of numbers in the character's own space (x left, y up, z forward, before scaling).
// Hands and blades are given relative to the chest, feet relative to the ground under the hips.
import { clamp, lerp, smooth } from './core.js';

export const N = 36;
const AT = { hip: 0, hr: 3, c: 6, h: 9, L: 11, R: 14, fL: 17, fR: 20, b: 23, bl: 26, pL: 29, pR: 30, spin: 31, flip: 32, y: 33, two: 34 };
const mk = (base, o = {}) => { const p = base ? Float32Array.from(base) : new Float32Array(N); for (const k in o) { const v = o[k]; if (Array.isArray(v)) v.forEach((x, i) => { p[AT[k] + i] = x; }); else p[AT[k]] = v; } return p; };

const REST = mk(null, { hip: [0, .93, 0], L: [.36, -.38, .08], R: [-.36, -.38, .08], fL: [.13, .07, 0], fR: [-.13, .07, 0], b: [0, -.5, 1], bl: [0, -.5, 1] });
export const STANCE = {
  sword: mk(REST, { hip: [0, .87, 0], hr: [.06, -.35, 0], c: [.08, -.12, 0], h: [0, 0], R: [-.26, -.12, .4], b: [.25, .85, .55], L: [.3, -.05, .36], fL: [.19, .07, .24], fR: [-.2, .07, -.24] }),
  dual: mk(REST, { hip: [0, .85, 0], hr: [.1, -.3, 0], c: [.1, -.1, 0], R: [-.34, -.1, .36], b: [.35, .7, .6], L: [.3, .02, .42], bl: [-.4, .55, .7], fL: [.2, .07, .26], fR: [-.2, .07, -.26] }),
  great: mk(REST, { hip: [0, .86, 0], hr: [.06, -.5, 0], c: [.06, -.15, 0], R: [-.2, -.2, .36], b: [-.35, .75, .55], two: 1, fL: [.2, .07, .28], fR: [-.22, .07, -.28] }),
  fist: mk(REST, { hip: [0, .86, 0], hr: [.06, -.45, 0], c: [.1, -.05, 0], R: [-.17, .12, .3], L: [.14, .16, .44], fL: [.18, .07, .25], fR: [-.2, .07, -.25] }),
};
const BLOCK = {
  sword: { hip: [0, .8, -.04], c: [.05, .15, 0], R: [-.16, .12, .48], b: [.95, .35, .1], L: [.3, .2, .46] },
  dual: { hip: [0, .8, -.04], R: [-.12, .12, .48], b: [.75, .75, .15], L: [.14, .1, .5], bl: [-.75, .75, .15] },
  great: { hip: [0, .8, -.04], R: [-.28, .1, .46], b: [.95, .3, .12], two: 1 },
  fist: { hip: [0, .78, -.05], c: [.22, 0, 0], R: [-.11, .27, .34], L: [.11, .25, .37] },
};

// Every attack: w = wound up, s = middle of the strike, e = end of the strike. spin in turns.
const lunge = { hip: [0, .8, .1], fL: [.18, .07, .42], fR: [-.2, .07, -.42] }, coil = { hip: [0, .84, -.06] };
const A = {
  cutR: { w: { ...coil, c: [.05, -.95, 0], R: [-.6, .2, -.06], b: [-.55, .4, -.75], L: [.28, .1, .42] }, s: { ...lunge, c: [.1, .05, 0], R: [-.12, .1, .6], b: [-.15, .08, 1] }, e: { ...lunge, c: [.12, .95, 0], R: [.36, -.02, .42], b: [.9, -.15, -.15], L: [.42, -.2, -.1] } },
  cutL: { w: { ...coil, c: [.05, .95, 0], R: [.32, .16, .34], b: [.8, .4, -.45], L: [.4, -.15, .1] }, s: { ...lunge, c: [.1, .05, 0], R: [-.08, .12, .6], b: [.15, .06, 1] }, e: { ...lunge, c: [.08, -.85, 0], R: [-.64, .08, .14], b: [-.92, 0, -.35], L: [.34, .05, .3] } },
  down: { w: { hip: [0, .92, -.04], c: [-.3, -.35, 0], R: [-.3, .62, .05], b: [-.1, .7, -.7], L: [.2, .45, .28] }, s: { ...lunge, c: [.2, .1, 0], R: [-.12, .38, .56], b: [.05, .5, .86] }, e: { hip: [0, .72, .12], fL: [.2, .07, .44], fR: [-.2, .07, -.42], c: [.55, .4, 0], R: [.12, -.3, .5], b: [.35, -.55, .75], L: [.42, -.1, -.12] } },
  rise: { w: { hip: [0, .64, 0], c: [.5, -.6, 0], R: [-.5, -.38, .05], b: [-.45, -.5, -.6], L: [.3, .1, .36] }, s: { hip: [0, .85, .1], c: [0, 0, 0], R: [-.14, .05, .6], b: [0, -.05, 1] }, e: { hip: [0, 1.0, .1], c: [-.4, .45, 0], R: [.02, .64, .26], b: [.15, 1, -.2], L: [.45, -.3, -.2], fL: [.15, .07, .2], fR: [-.15, .12, -.2] } },
  stab: { w: { ...coil, c: [.05, -.9, 0], R: [-.48, .1, -.18], b: [.15, .05, 1], L: [.16, .2, .55] }, s: { hip: [0, .72, .24], c: [.2, .55, 0], R: [-.16, .2, .61], b: [-.45, .02, .9], L: [.45, -.1, -.25], fL: [.15, .07, .62], fR: [-.18, .07, -.55] }, e: { hip: [0, .72, .24], c: [.2, .6, 0], R: [-.14, .2, .62], b: [-.5, .02, .9], L: [.45, -.1, -.25], fL: [.15, .07, .62], fR: [-.18, .07, -.55] } },
  spin: { w: { hip: [0, .8, 0], c: [.1, -.9, 0], R: [-.6, .1, 0], b: [-.8, .1, -.5], L: [.4, .1, .3] }, s: { hip: [0, .78, 0], c: [.14, -.3, 0], R: [-.62, .1, .22], b: [-.9, .05, .35], L: [.6, .1, .12], spin: .55 }, e: { hip: [0, .8, 0], c: [.12, .2, 0], R: [-.6, .06, .26], b: [-.85, 0, .5], L: [.6, .05, .1], spin: 1 } },
  slam: { w: { hip: [0, .95, 0], c: [-.5, 0, 0], R: [-.08, .64, -.02], b: [0, .4, -1], L: [.1, .64, .02], fL: [.14, .42, -.34], fR: [-.14, .42, -.4] }, s: { hip: [0, .95, 0], c: [-.2, 0, 0], R: [-.08, .6, .25], b: [0, .9, .1], L: [.1, .6, .25], fL: [.14, .4, .1], fR: [-.14, .4, -.35] }, e: { hip: [0, .52, 0], c: [.75, 0, 0], R: [-.08, -.1, .62], b: [0, -.5, .8], L: [.1, -.1, .6], fL: [.22, .07, .34], fR: [-.2, .07, -.42] } },
  flurA: { w: { c: [.1, -.5, 0], R: [-.4, .3, .25], b: [-.3, .6, .4] }, s: { ...lunge, c: [.16, .4, 0], R: [.1, -.05, .6], b: [.5, -.1, .9] }, e: { ...lunge, c: [.12, -.5, 0], R: [-.42, .22, .42], b: [-.6, .3, .7] } },
  flurB: { w: { c: [.1, .5, 0], R: [.2, .3, .4], b: [.4, .7, .4] }, s: { ...lunge, c: [.16, -.4, 0], R: [-.4, -.1, .5], b: [-.5, -.2, .9] }, e: { ...lunge, c: [.12, .5, 0], R: [.2, .25, .5], b: [.5, .5, .7] } },
  // left hand blade
  cutLL: { w: { ...coil, c: [.05, .95, 0], L: [.6, .2, -.06], bl: [.55, .4, -.75], R: [-.28, .1, .42] }, s: { ...lunge, c: [.1, 0, 0], L: [.12, .1, .6], bl: [.1, .08, 1] }, e: { ...lunge, c: [.12, -.95, 0], L: [-.36, -.02, .42], bl: [-.9, -.15, -.15], R: [-.42, -.1, .05], b: [-.5, .5, -.5] } },
  cross: { w: { ...coil, c: [-.2, 0, 0], R: [-.55, .42, -.02], b: [-.5, .7, -.5], L: [.55, .42, -.02], bl: [.5, .7, -.5] }, s: { ...lunge, c: [.2, 0, 0], R: [-.1, .18, .58], b: [.1, .3, 1], L: [.1, .18, .58], bl: [-.1, .3, 1] }, e: { ...lunge, c: [.42, 0, 0], R: [.34, -.22, .42], b: [.85, -.4, .2], L: [-.34, -.16, .46], bl: [-.85, -.4, .2] } },
  flurD: { w: { c: [.1, -.6, 0], R: [-.4, .3, .2], b: [-.3, .6, .4], L: [.1, .1, .6], bl: [-.3, .1, 1] }, s: { ...lunge, c: [.16, .6, 0], R: [.05, .1, .62], b: [.4, 0, .9], L: [.4, .25, .2], bl: [.3, .7, .3] }, e: { ...lunge, c: [.12, -.6, 0], R: [-.4, .2, .25], b: [-.4, .6, .4], L: [-.05, .1, .62], bl: [-.4, 0, .9] } },
  // hands
  jab: { w: { c: [.1, .2, 0], L: [.16, .12, .24] }, s: { ...lunge, c: [.12, -.55, 0], L: [.2, .2, .61], R: [-.18, .16, .26] }, e: { ...lunge, c: [.12, -.55, 0], L: [.2, .2, .62], R: [-.18, .16, .26] } },
  cross2: { w: { c: [.1, -.75, 0], R: [-.26, .14, .12] }, s: { ...lunge, c: [.18, .7, 0], R: [-.22, .2, .61], L: [.16, .16, .24] }, e: { ...lunge, c: [.18, .75, 0], R: [-.22, .2, .62], L: [.16, .16, .24] } },
  hook: { w: { ...coil, c: [.1, .9, 0], L: [.6, .12, .06] }, s: { ...lunge, c: [.1, -.1, 0], L: [.34, .2, .52] }, e: { ...lunge, c: [.1, -.95, .1], L: [-.05, .2, .52], R: [-.16, .18, .26] } },
  upper: { w: { hip: [0, .62, 0], c: [.45, -.6, 0], R: [-.3, -.36, .16], L: [.14, .2, .34] }, s: { hip: [0, .85, .12], c: [0, 0, 0], R: [-.14, 0, .52] }, e: { hip: [0, 1.02, .14], c: [-.35, .5, 0], R: [-.08, .64, .28], L: [.28, -.1, .1], fL: [.15, .07, .2], fR: [-.15, .14, -.2] } },
  haym: { w: { ...coil, c: [-.05, -1.15, 0], R: [-.5, .18, -.3], L: [.1, .18, .5] }, s: { ...lunge, c: [.2, .1, 0], R: [-.34, .22, .5] }, e: { hip: [0, .76, .2], c: [.35, .95, 0], R: [-.02, .1, .61], L: [.36, 0, -.1], fL: [.18, .07, .5], fR: [-.2, .07, -.5] } },
  palm: { w: { ...coil, c: [-.1, -.2, 0], R: [-.2, .05, .02], L: [.2, .05, .02] }, s: { hip: [0, .74, .22], c: [.22, 0, 0], R: [-.12, .16, .6], L: [.12, .16, .6], fL: [.18, .07, .55], fR: [-.2, .07, -.5] }, e: { hip: [0, .74, .22], c: [.22, 0, 0], R: [-.12, .16, .61], L: [.12, .16, .61], fL: [.18, .07, .55], fR: [-.2, .07, -.5] } },
  flurF: { w: { c: [.15, -.5, 0], R: [-.22, .14, .15], L: [.2, .2, .61] }, s: { ...lunge, c: [.18, .5, 0], R: [-.2, .2, .62], L: [.2, .14, .15] }, e: { ...lunge, c: [.18, -.5, 0], R: [-.22, .14, .15], L: [.2, .24, .61] } },
  slamF: { w: { hip: [0, .95, 0], c: [-.5, 0, 0], R: [-.1, .62, .05], L: [.1, .62, .05], fL: [.14, .42, -.34], fR: [-.14, .42, -.4] }, s: { hip: [0, .95, 0], c: [-.2, 0, 0], R: [-.1, .6, .25], L: [.1, .6, .25], fL: [.14, .4, .1], fR: [-.14, .4, -.35] }, e: { hip: [0, .48, 0], c: [.95, 0, 0], R: [-.1, -.32, .52], L: [.1, -.32, .52], fL: [.22, .07, .34], fR: [-.2, .07, -.42] } },
  // legs
  klow: { w: { hip: [.04, .88, -.02], hr: [0, -.7, 0], fR: [-.3, .3, -.4], pR: .6 }, s: { hip: [.04, .86, .04], hr: [-.1, .4, 0], fR: [-.12, .36, .68], pR: -.5 }, e: { hip: [.04, .86, .04], hr: [-.1, .9, 0], fR: [.34, .4, .58], pR: -.5 } },
  kmid: { w: { hip: [.04, .92, -.05], hr: [-.1, -.2, 0], c: [.1, 0, 0], fR: [-.1, .72, .22], pR: .2 }, s: { hip: [.04, .92, .08], hr: [-.4, .2, 0], c: [.15, 0, 0], fR: [-.05, 1.02, .82], pR: -1.2 }, e: { hip: [.04, .92, .08], hr: [-.4, .2, 0], c: [.15, 0, 0], fR: [-.05, 1.02, .84], pR: -1.2 } },
  khigh: { w: { hip: [.05, .92, 0], hr: [0, -.9, 0], fR: [-.45, .5, -.35], pR: .6 }, s: { hip: [.05, .95, .04], hr: [-.35, .3, .5], c: [.1, 0, -.3], fR: [-.25, 1.5, .62], pR: -.9 }, e: { hip: [.05, .95, .04], hr: [-.35, 1.1, .5], c: [.1, 0, -.3], fR: [.42, 1.45, .45], pR: -.9 } },
  kround: { w: { hip: [.04, .86, 0], hr: [.1, -.8, 0], fR: [-.3, .35, -.35], pR: .6 }, s: { hip: [.04, .95, .04], hr: [-.2, .2, .5], c: [.2, 0, -.2], fR: [-.5, 1.15, .6], pR: -1, spin: .6 }, e: { hip: [.04, .95, .04], hr: [-.2, .4, .5], c: [.2, 0, -.2], fR: [.1, 1.15, .82], pR: -1, spin: 1 } },
  kbar: { w: { hip: [.04, .94, 0], hr: [-.45, -.1, .1], c: [.2, 0, 0], fR: [-.1, .8, .3], pR: -.8 }, s: { hip: [.04, .94, .04], hr: [-.5, .1, .1], c: [.2, 0, 0], fR: [-.1, 1.25, .78], pR: -1.2 }, e: { hip: [.04, .94, .02], hr: [-.5, -.1, .1], c: [.2, 0, 0], fR: [-.05, .75, .5], pR: -1 } },
  kaxe: { w: { hip: [.03, .96, 0], hr: [-.5, 0, 0], c: [.3, 0, 0], fR: [-.1, 1.72, .45], pR: -.7 }, s: { hip: [.03, .92, .08], hr: [-.2, 0, 0], c: [.2, 0, 0], fR: [-.1, 1.1, .84], pR: -.4 }, e: { hip: [0, .7, .16], hr: [.2, 0, 0], c: [.35, 0, 0], fR: [-.1, .1, .78], fL: [.15, .07, -.25], pR: 0 } },
  ktor: { w: { hip: [0, .8, 0], hr: [.1, -.7, 0], fR: [-.25, .4, -.3] }, s: { hip: [0, 1, 0], hr: [-.2, 0, .45], fR: [-.65, 1.15, .45], fL: [.12, .4, -.25], pR: -1, spin: 1 }, e: { hip: [0, .95, 0], hr: [-.2, 0, .4], fR: [-.6, 1.05, .5], fL: [.12, .3, -.15], pR: -1, spin: 2 } },
  ksweep: { w: { hip: [0, .6, 0], hr: [.3, -.6, 0], c: [.3, 0, 0], fR: [-.45, .14, -.2] }, s: { hip: [0, .46, 0], hr: [.35, 0, 0], c: [.3, 0, 0], fR: [-.5, .13, .62], fL: [.2, .07, -.05], spin: .5 }, e: { hip: [0, .5, 0], hr: [.3, .2, 0], c: [.3, 0, 0], fR: [-.2, .13, .78], fL: [.2, .07, -.05], spin: 1 } },
  kfly: { w: { hip: [0, .95, 0], hr: [-.1, 0, 0], c: [.4, 0, 0], fR: [-.1, .75, .1], fL: [.12, .6, -.1] }, s: { hip: [0, .95, 0], hr: [-.75, 0, 0], c: [.5, 0, 0], fR: [-.06, 1.0, .84], fL: [.12, .55, .05], pR: -1.3, pL: .6 }, e: { hip: [0, .95, 0], hr: [-.75, 0, 0], c: [.5, 0, 0], fR: [-.06, .98, .84], fL: [.12, .5, .05], pR: -1.3, pL: .6 } },
  // parry: sweeps the weapon or forearm up and across
  parry: { w: { hip: [0, .8, -.02], c: [.08, -.35, 0], R: [-.34, -.02, .42], b: [.95, .25, .3] }, s: { ...lunge, hip: [0, .82, .04], c: [.05, .25, 0], R: [-.1, .24, .56], b: [.7, .75, .15] }, e: { ...lunge, hip: [0, .86, .04], c: [-.08, .6, 0], R: [.14, .42, .46], b: [.3, 1, -.35] } },
  parryF: { w: { hip: [0, .8, -.02], c: [.1, .35, 0], L: [.4, -.04, .34], R: [-.16, .18, .26] }, s: { ...lunge, hip: [0, .82, .04], c: [.08, -.15, 0], L: [.16, .28, .56] }, e: { ...lunge, hip: [0, .86, .04], c: [0, -.55, 0], L: [-.12, .4, .48] } },
  // abilities
  stomp: { w: { hip: [0, .95, 0], hr: [-.25, 0, 0], c: [-.1, 0, 0], fR: [-.14, .85, .45], R: [-.5, .5, .1], L: [.5, .5, .1] }, s: { hip: [0, .8, .05], fR: [-.14, .4, .4] }, e: { hip: [0, .66, .06], hr: [.1, 0, 0], c: [.4, 0, 0], fR: [-.16, .07, .4], fL: [.2, .07, -.3], R: [-.5, -.3, .1], L: [.5, -.3, .1] } },
  roar: { w: { hip: [0, .7, 0], c: [.5, 0, 0], h: [.4, 0], R: [-.2, .05, .3], L: [.2, .05, .3] }, s: { hip: [0, .92, 0], c: [-.35, 0, 0], h: [-.5, 0], R: [-.6, .15, 0], L: [.6, .15, 0], b: [-.5, .9, .2] }, e: { hip: [0, .92, 0], c: [-.4, 0, 0], h: [-.55, 0], R: [-.62, .2, -.05], L: [.62, .2, -.05], b: [-.5, .9, .2] } },
  throw: { w: { ...coil, c: [0, .8, 0], L: [.55, .25, -.1] }, s: { ...lunge, c: [.1, -.4, 0], L: [.2, .2, .6] }, e: { ...lunge, c: [.1, -.5, 0], L: [.2, .2, .62] } },
  sky: { w: { hip: [0, .78, 0], c: [.3, 0, 0], R: [-.3, -.2, .3] }, s: { hip: [0, .95, 0], c: [-.2, .1, 0], R: [-.2, .62, .1], b: [0, 1, 0], h: [-.4, 0] }, e: { hip: [0, .95, 0], c: [-.2, .1, 0], R: [-.2, .64, .08], b: [0, 1, 0], h: [-.4, 0] } },
};
// which animation each style uses for a move
const STYLE = {
  sword: { l1: 'cutR', l2: 'cutL', l3: 'down', l4: 'spin', h1: 'down', h2: 'cutR', launch: 'rise', flurry: ['flurA', 'flurB'], thrust: 'stab', spin: 'spin', slam: 'slam' },
  dual: { l1: 'cutR', l2: 'cutLL', l3: 'cross', l4: 'spin', h1: 'cross', h2: 'cross', launch: 'rise', flurry: ['flurD'], thrust: 'stab', spin: 'spin', slam: 'slam' },
  great: { l1: 'cutR', l2: 'cutL', l3: 'down', l4: 'spin', h1: 'down', h2: 'cutR', launch: 'rise', flurry: ['flurA', 'flurB'], thrust: 'stab', spin: 'spin', slam: 'slam' },
  fist: { l1: 'jab', l2: 'cross2', l3: 'hook', l4: 'haym', h1: 'haym', h2: 'palm', launch: 'upper', flurry: ['flurF'], thrust: 'palm', spin: 'spin', slam: 'slamF', parry: 'parryF' },
};
export const LEFTY = { cutLL: 1, jab: 1, hook: 1, throw: 1 }, BOTH = { cross: 1, flurD: 1, flurF: 1, palm: 1, slamF: 1 };

const cache = {};
export function clip(style, an, n = 0) {     // the three poses of an attack for a fighting style, built once
  let a = STYLE[style][an] || an; if (Array.isArray(a)) a = a[n % a.length]; const id = style + a;
  if (!cache[id]) { const c = A[a], w = mk(STANCE[style], c.w), s = mk(w, c.s), e = mk(s, c.e); for (const p of [w, s, e]) p[31] *= Math.PI * 2; cache[id] = { w, s, e, a }; }
  return cache[id];
}
const mixTo = (out, a, b, t) => { for (let i = 0; i < N; i++) out[i] = a[i] + (b[i] - a[i]) * t; };

// Attack pose at time t of a move with times [T1, T2, link, T3]. rest is what it returns to.
export function attackPose(out, c, t, T, rest, hits = 1) {
  if (t < T[0]) { const k = t / T[0]; mixTo(out, rest, c.w, 1 - (1 - k) * (1 - k)); }
  else if (t < T[1]) {
    let k = (t - T[0]) / (T[1] - T[0]); if (hits > 1 && /^flur|kbar/.test(c.a)) k = k * hits / 2 % 1;
    if (k < .5) mixTo(out, c.w, c.s, k * 2); else mixTo(out, c.s, c.e, k * 2 - 1);
  } else {
    const hold = Math.min(T[2], T[1] + .1), k = clamp((t - hold) / (T[3] - hold)), end = c.e[31] - Math.round(c.e[31] / (Math.PI * 2)) * Math.PI * 2;
    mixTo(out, c.e, rest, smooth(k)); out[31] = end * (1 - k);
  }
}

// Standing, running, jumping and blocking.
// f: { v: speed, lx, lz: movement direction in own space, ph: step phase, air, vy, block, t, style }
export function movePose(out, f) {
  const run = clamp(f.v / 9), b = f.t * 2.1; out.set(STANCE[f.style]);
  out[1] += Math.sin(b) * .012 * (1 - run); out[12] += Math.sin(b + .6) * .012; out[15] += Math.sin(b + .6) * .014;
  if (f.v > .4 && !f.air) {
    const amp = Math.min(.2 + f.v * .055, .64), H = .12 + run * .3, w = Math.min(1, f.v / 2.5), fwd = f.lz, side = f.lx;
    for (const s of [0, 1]) {
      const p = f.ph + s * Math.PI, c = Math.cos(p), sn = Math.sin(p), lift = sn < 0 ? Math.pow(-sn, .8) * H * (1 - c * .55 * Math.max(0, fwd)) : 0, o = 17 + s * 3, sx = s ? -1 : 1;
      out[o] = lerp(out[o], sx * .11 + c * amp * side * .8, w); out[o + 1] = lerp(out[o + 1], .07 + lift, w); out[o + 2] = lerp(out[o + 2], c * amp * fwd - .05 * run, w);
      out[29 + s] = (sn < 0 ? .7 * -sn * (c < 0 ? 1 : -.3) : c * -.25) * run;
    }
    out[1] = lerp(out[1], .88 - run * .05 + Math.abs(Math.sin(f.ph + .6)) * .07, w);
    out[3] = lerp(out[3], .12 + run * .24 * fwd, w); out[5] = -side * run * .2; out[4] = lerp(out[4], Math.cos(f.ph) * -.22 * run, w); out[7] = lerp(out[7], Math.cos(f.ph) * .42 * run, w);
    if (!f.block) {
      const c = Math.cos(f.ph), g = run * w;                       // free arm pumps, weapon trails low behind
      out[11] = lerp(out[11], .34, g); out[12] = lerp(out[12], -.16 + Math.max(0, -c) * .22, g); out[13] = lerp(out[13], .1 - c * .42, g);
      if (f.style === 'fist') { out[14] = lerp(out[14], -.34, g); out[15] = lerp(out[15], -.16 + Math.max(0, c) * .22, g); out[16] = lerp(out[16], .1 + c * .42, g); }
      else {
        out[14] = lerp(out[14], -.44, g); out[15] = lerp(out[15], -.28 + c * .04, g); out[16] = lerp(out[16], -.02 + c * .14, g); out[23] = lerp(out[23], -.35, g); out[24] = lerp(out[24], -.1, g); out[25] = lerp(out[25], -1, g); out[34] = lerp(out[34], 0, g);
        if (f.style === 'dual') { out[26] = lerp(out[26], .35, g); out[27] = lerp(out[27], -.1, g); out[28] = lerp(out[28], -1, g); }
      }
    }
  }
  if (f.air) {
    const u = clamp(f.vy / 9, -1, 1); out[17] = .16; out[18] = .34 + u * .12; out[19] = .22; out[20] = -.16; out[21] = .24 - u * .1; out[22] = -.3; out[29] = .4; out[30] = .6; out[1] = .95;
    if (!f.block) { out[11] = .52; out[12] = .05 - u * .2; out[13] = .12; out[14] = -.5; out[15] = -.02 - u * .2; out[16] = .12; } out[3] = .1 + f.v * .012;
  }
  if (f.block > .01) { const k = f.block, B = BLOCK[f.style]; for (const q in B) Array.isArray(B[q]) ? B[q].forEach((x, i) => { out[AT[q] + i] = lerp(out[AT[q] + i], x, k); }) : (out[AT[q]] = lerp(out[AT[q]], B[q], k)); }
}
// Reeling, guard broken or stunned. k 0..1 strength, dx dz: where the push goes in own space
export function stunPose(out, style, t, k, dx, dz, broken) {
  out.set(STANCE[style]); const w = Math.sin(t * 9) * .1 * k;
  out[1] -= .07 * k; out[3] = dz * .35 * k + (broken ? .3 * k : 0); out[5] = -dx * .35 * k + w; out[6] = dz * .4 * k + (broken ? .35 : 0) * k; out[7] += dx * .5 * k; out[9] = dz * .5 * k + (broken ? .5 : 0);
  out[11] = lerp(out[11], .5, k); out[12] = lerp(out[12], -.1 + w, k); out[13] = lerp(out[13], .2, k); out[14] = lerp(out[14], -.5, k); out[15] = lerp(out[15], -.15 - w, k); out[16] = lerp(out[16], .16, k); out[34] *= 1 - k;
  out[23] = lerp(out[23], -.6, k); out[24] = lerp(out[24], -.35, k); out[25] = lerp(out[25], .6, k);
}
export function dodgePose(out, style, k, lx, lz) {    // a low slide that leans into the direction
  out.set(STANCE[style]); const s = Math.sin(Math.min(1, k * 1.15) * Math.PI); out[1] -= .3 * s; out[3] += lz * .6 * s; out[5] -= lx * .6 * s; out[6] += .2 * s;
  out[17] = .18 - lx * .2 * s; out[19] = -lz * .45 * s + .15; out[20] = -.18 + lx * .3 * s; out[22] = lz * .5 * s - .15; out[18] += .05 * s; out[11] = .42; out[13] = -lz * .3 * s + .1; out[12] = -.1;
}
