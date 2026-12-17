// What you can wear: skins, hats, face, back and pets. Everything is made of small boxes like the character itself.
// Units: the head is a cube of .36 with its middle at the origin, +x is left, +z is forward. looks.js draws it.
import { G, clamp, lerp, rand } from './core.js';

// patterns the shader can paint on a box (see SKINS in rig.js). BODY: the same skin as the body
export const METAL = 1, LAVA = 2, GALAXY = 3, RAINBOW = 4, TIGER = 5, CAMO = 6, NEON = 7, ICE = 8, HOLO = 9, CHECK = 10, GLOW = 20, BODY = 99;

// b: part, size, position, colour ('c' body colour, 'd' darker body colour, 'e' eyes), pattern, turn
const b = (part, size, pos, col, skin = 0, rot) => ({ part, size, pos, col, skin, rot });
// the same boxes on the other side. Parts that end in L become R
const both = l => [...l, ...l.map(q => ({ ...q, part: q.part.replace(/L$/, 'R'), pos: [-q.pos[0], q.pos[1], q.pos[2]], rot: q.rot && [q.rot[0], -q.rot[1], -q.rot[2]] }))];
const ring = (part, n, r, y, size, col, skin) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return b(part, size, [Math.sin(a) * r, y, Math.cos(a) * r], col, skin, [0, a, 0]); });
const sin = Math.sin, RED = 0xc8321f, GOLD = 0xe0a030, INK = 0x16181d, WHITE = 0xe9ecef;

// ---------- pets with four legs ----------
const QP = { b: [0, .24, 0], h: [0, .1, .19, 'b'], t: [0, .06, -.18, 'b'], l1: [.065, .16, .13], l2: [-.065, .16, .13], l3: [.065, .16, -.13], l4: [-.065, .16, -.13] };
const quad = (c, belly, sock, extra) => [
  b('b', [.2, .17, .38], [0, 0, 0], c), b('b', [.15, .04, .3], [0, -.08, 0], belly), b('h', [.23, .2, .19], [0, .05, .06], c), b('h', [.035, .05, .02], [.06, .08, .156], INK), b('h', [.035, .05, .02], [-.06, .08, .156], INK),
  ...['l1', 'l2', 'l3', 'l4'].flatMap(l => [b(l, [.07, .13, .075], [0, -.06, 0], c), b(l, [.076, .05, .09], [0, -.135, .008], sock)]), ...extra];
const walk = (P, s, wag, wide) => {
  const k = Math.min(1, s.sp / 3) * .8, w = sin(s.ph) * k; P.l1.rx = w; P.l2.rx = -w; P.l3.rx = lerp(-w, -1.15, s.sit); P.l4.rx = lerp(w, -1.15, s.sit);
  P.b.y = Math.abs(sin(s.ph)) * .03 * k - s.sit * .035; P.b.rx = -s.sit * .42; P.h.rx = s.sit * .4 + sin(s.t * 1.7) * .06; P.h.ry = s.look * .7; P.h.rz = s.look * sin(s.t * .6) * .25; P.t.ry = sin(s.t * wag) * wide;
};

// ---------- cloth, tails and strings: points on a line ----------
// n pieces of length l, w and th: width and thickness, rest: where a piece wants to point, stiff: how much it wants that
const cape = (cols, skin = 0) => ({ at: [0, .24, -.175], n: 6, l: .155, w: i => .44 + i * .028, th: () => .028, col: i => i === 5 ? cols[1] : cols[0], skin: i => i === 5 ? cols[2] || 0 : skin, rest: () => [0, -1, -.12], stiff: .012, grav: 15, wall: 1 });
const ribbon = (at, col, n, w, x = 0) => ({ at, n, l: .1, w: i => w * (1 - i * .07), th: () => .022, col: () => col, rest: () => [x, -.5, -1], stiff: .02, grav: 11, wall: 0 });
const ear = x => ({ at: [x, .16, -.02], n: 4, l: .1, w: i => [.085, .1, .09, .06][i], th: () => .05, col: () => WHITE, rest: i => [x * .9, 1, -.1 - i * .12], stiff: .2, grav: 12, pink: 1 });
const balloon = (x, z, h, col) => ({ at: [x * .3, .12, -.16], n: 6, l: h / 6, w: () => .009, th: () => .009, col: () => 0xd8dde2, rest: () => [x, 1, z], stiff: .05, grav: -9, end: { size: [.22, .26, .22], col, off: -.12 }, wind: 1.6 });

export const SLOTN = { skin: 'Skins', hat: 'Hats', face: 'Face', back: 'Back', pet: 'Pets' };
// n: name, d: description, an: animated, h: how far it sticks out over the head, parts: joints [x, y, z, parent],
// tick(P, s): moves the joints. s.t time, s.sp speed, s.air in the air, s.ph steps, s.sit and s.hop for pets, s.m own memory
export const LOOKS = {
  // ---------- skins: col replaces the body colour, without it the pattern uses the colour you picked ----------
  tiger: { slot: 'skin', n: 'Tiger', d: 'Black stripes over your color', lvl: 1, cost: 120, skin: TIGER },
  check: { slot: 'skin', n: 'Checkers', d: 'Your color and white, square by square', lvl: 1, cost: 160, skin: CHECK },
  camo: { slot: 'skin', n: 'Camo', d: 'Patches of your color', lvl: 2, cost: 200, skin: CAMO },
  ice: { slot: 'skin', n: 'Ice', d: 'Cold, smooth and cracked', lvl: 4, cost: 450, skin: ICE, col: 0xa8dcff, eye: 0x0c2c48 },
  chrome: { slot: 'skin', n: 'Chrome', d: 'Polished metal that mirrors the fires', lvl: 5, cost: 700, skin: METAL, col: 0xc8d0d8 },
  neon: { slot: 'skin', n: 'Neon Grid', d: 'Lines of your color run over black', lvl: 6, cost: 900, skin: NEON, eye: 0xffffff, an: 1 },
  holo: { slot: 'skin', n: 'Hologram', d: 'Flickering light in your color', lvl: 8, cost: 1100, skin: HOLO, eye: 0xffffff, an: 1 },
  rainbow: { slot: 'skin', n: 'Rainbow', d: 'Every color flows over you', lvl: 9, cost: 1400, skin: RAINBOW, col: 0xffffff, an: 1 },
  lava: { slot: 'skin', n: 'Lava', d: 'Dark rock with glowing cracks', lvl: 10, cost: 1600, skin: LAVA, col: 0x3a1c14, eye: 0xffc040, an: 1 },
  galaxy: { slot: 'skin', n: 'Galaxy', d: 'Stars and clouds drift through you', lvl: 12, cost: 2000, skin: GALAXY, col: 0x2a1a50, eye: 0xd8e8ff, an: 1 },
  gold: { slot: 'skin', n: 'Solid Gold', d: 'For fighters who have won a lot', lvl: 14, cost: 3000, skin: METAL, col: 0xf0ac2c },

  // ---------- hats ----------
  cap: { slot: 'hat', n: 'Cap', d: 'Simple and good', lvl: 1, cost: 40, h: .06, boxes: [b('', [.4, .12, .4], [0, .19, 0], RED), b('', [.34, .06, .34], [0, .265, 0], RED), b('', [.2, .09, .02], [0, .21, .202], WHITE), b('', [.36, .03, .2], [0, .15, .28], 0xa02415, 0, [.12, 0, 0]), b('', [.06, .03, .06], [0, .305, 0], WHITE)] },
  party: {
    slot: 'hat', n: 'Party Hat', d: 'It wobbles', lvl: 1, cost: 70, h: .3, an: 1, parts: { a: [0, .18, 0], c: [0, .15, 0, 'a'], e: [0, .13, 0, 'c'] },
    boxes: [b('a', [.28, .08, .28], [0, .04, 0], 0xe84a8a), b('a', [.23, .08, .23], [0, .11, 0], 0xf2c230), b('c', [.18, .08, .18], [0, .03, 0], 0x3aa8e8), b('c', [.13, .07, .13], [0, .1, 0], 0xe84a8a), b('e', [.08, .07, .08], [0, .03, 0], 0xf2c230), b('e', [.1, .1, .1], [0, .1, 0], WHITE)],
    tick: (P, s) => { const w = .05 + Math.min(.16, s.sp * .016); P.c.rz = sin(s.t * 5) * w; P.e.rz = sin(s.t * 5 - .8) * w * 1.5; P.c.rx = P.e.rx = -s.sp * .012 + sin(s.t * 4) * w * .5; },
  },
  ninja: { slot: 'hat', n: 'Headband', d: 'Two long ribbons fly behind you', lvl: 1, cost: 90, an: 1, boxes: [b('', [.385, .075, .385], [0, .115, 0], RED), b('', [.16, .06, .02], [0, .115, .196], 0xb8c2cc, METAL), b('', [.07, .07, .06], [0, .115, -.21], RED)], chains: [ribbon([.03, .11, -.22], RED, 6, .075, .25), ribbon([-.03, .1, -.22], 0xa02415, 5, .07, -.25)] },
  cowboy: { slot: 'hat', n: 'Cowboy Hat', d: 'Wide brim, dusty leather', lvl: 2, cost: 180, h: .14, boxes: [b('', [.5, .03, .54], [0, .185, 0], 0x7a4a26), ...both([b('', [.13, .03, .46], [.295, .215, 0], 0x7a4a26, 0, [0, 0, .5]), b('', [.13, .07, .34], [.095, .35, 0], 0x8a5630)]), b('', [.37, .14, .39], [0, .26, 0], 0x8a5630), b('', [.375, .04, .395], [0, .215, 0], 0x2c1a10), b('', [.06, .06, .02], [0, .215, .2], GOLD, METAL)] },
  bunny: { slot: 'hat', n: 'Bunny Ears', d: 'Soft ears that flop when you move', lvl: 2, cost: 220, h: .3, an: 1, boxes: [b('', [.39, .04, .07], [0, .185, -.02], 0xd8a0b4), ...both([b('', [.03, .14, .06], [.19, .12, -.02], 0xd8a0b4)])], chains: [ear(.1), ear(-.1)] },
  phones: {
    slot: 'hat', n: 'Headphones', d: 'The bars dance to the beat', lvl: 3, cost: 300, h: .05, an: 1, parts: { a: [.255, 0, -.07], c: [.255, 0, -.025], e: [.255, 0, .02], g: [.255, 0, .065], A: [-.255, 0, -.07], C: [-.255, 0, -.025], E: [-.255, 0, .02], G: [-.255, 0, .065] },
    boxes: [b('', [.42, .045, .09], [0, .215, 0], INK), ...both([b('', [.045, .2, .09], [.205, .13, 0], INK), b('', [.07, .2, .22], [.205, 0, 0], 0x2c3038), b('', [.02, .16, .18], [.24, 0, 0], INK)]), ...['a', 'c', 'e', 'g', 'A', 'C', 'E', 'G'].map((p, i) => b(p, [.016, .13, .03], [0, 0, 0], [0x30e0c0, 0x40b0ff, 0xb060ff, 0xff5090][i % 4], GLOW))],
    tick: (P, s) => ['a', 'c', 'e', 'g'].forEach((k, i) => { P[k].sy = P[k.toUpperCase()].sy = .2 + .8 * Math.abs(sin(s.t * (5.2 + i * 1.3) + i * 2) * sin(s.t * 2.1 + i)); }),
  },
  santa: { slot: 'hat', n: 'Santa Hat', d: 'The tip swings around', lvl: 3, cost: 340, h: .2, an: 1, boxes: [b('', [.44, .09, .44], [0, .185, 0], WHITE), b('', [.37, .1, .37], [0, .27, 0], RED), b('', [.29, .09, .29], [0, .345, -.015], RED)], chains: [{ at: [0, .37, -.03], n: 4, l: .085, w: i => .2 - i * .035, th: i => .2 - i * .035, col: () => RED, rest: i => [.25 + i * .5, .7 - i * .65, -.35], stiff: .1, grav: 14, end: { size: [.12, .12, .12], col: WHITE, off: .04 } }] },
  tophat: { slot: 'hat', n: 'Top Hat', d: 'Win in style', lvl: 4, cost: 380, h: .34, boxes: [b('', [.56, .035, .56], [0, .195, 0], 0x1c1e24), b('', [.37, .32, .37], [0, .36, 0], 0x1c1e24), b('', [.38, .07, .38], [0, .25, 0], 0x8a1c2c), b('', [.4, .025, .4], [0, .525, 0], 0x1c1e24)] },
  prop: {
    slot: 'hat', n: 'Propeller Cap', d: 'Spins faster when you run', lvl: 4, cost: 420, h: .18, an: 1, parts: { p: [0, .34, 0] },
    boxes: [...[RED, 0xf2c230, 0x2f74d0, 0x3fa84a].map((c, i) => b('', [.2, .14, .2], [i % 2 ? -.1 : .1, .2, i > 1 ? -.1 : .1], c)), b('', [.2, .04, .2], [0, .28, 0], WHITE), b('', [.34, .03, .18], [0, .15, .27], 0x2f74d0, 0, [.12, 0, 0]), b('', [.025, .07, .025], [0, .32, 0], 0x8a929c, METAL), b('p', [.2, .015, .07], [.11, .02, 0], RED, 0, [.35, 0, 0]), b('p', [.2, .015, .07], [-.11, .02, 0], RED, 0, [-.35, 0, 0]), b('p', [.05, .04, .05], [0, .02, 0], 0xf2c230)],
    tick: (P, s) => { s.m.a = (s.m.a || 0) + s.dt * (4 + s.sp * 3.5 + (s.air ? 16 : 0)); P.p.ry = s.m.a; },
  },
  viking: { slot: 'hat', n: 'Viking Helm', d: 'Iron, brass and two big horns', lvl: 5, cost: 500, h: .16, boxes: [b('', [.41, .13, .41], [0, .19, 0], 0x8a949e, METAL), b('', [.32, .07, .32], [0, .28, 0], 0x8a949e, METAL), b('', [.425, .05, .425], [0, .14, 0], GOLD, METAL), b('', [.05, .2, .425], [0, .23, 0], GOLD, METAL), b('', [.05, .14, .03], [0, .06, .205], GOLD, METAL), ...both([b('', [.11, .12, .12], [.24, .2, 0], 0x6a4a2a), b('', [.13, .1, .1], [.32, .23, 0], 0xe6dcc0, 0, [0, 0, .5]), b('', [.12, .08, .08], [.385, .31, 0], 0xe6dcc0, 0, [0, 0, 1.05]), b('', [.12, .05, .05], [.4, .4, 0], 0xf4eeda, 0, [0, 0, 1.6])])] },
  wizard: {
    slot: 'hat', n: 'Wizard Hat', d: 'Sparkles fall from the bent tip', lvl: 6, cost: 650, h: .4, an: 1, parts: { a: [0, .42, 0], c: [0, .11, 0, 'a'], e: [0, .1, 0, 'c'] },
    boxes: [b('', [.62, .03, .62], [0, .19, 0], 0x35308a), b('', [.39, .12, .39], [0, .26, 0], 0x35308a), b('', [.4, .045, .4], [0, .225, 0], GOLD, METAL), b('', [.31, .11, .31], [0, .365, 0], 0x35308a), b('a', [.24, .12, .24], [0, .05, 0], 0x35308a), b('c', [.17, .12, .17], [0, .05, 0], 0x35308a), b('e', [.1, .12, .1], [0, .05, 0], 0x35308a), b('e', [.06, .06, .06], [0, .13, 0], 0xffe070, GLOW), b('', [.07, .07, .02], [.08, .3, .196], 0xffe070, GLOW, [0, 0, .78]), b('', [.045, .045, .02], [-.1, .29, .196], 0xffe070, GLOW, [0, 0, .78]), b('', [.05, .05, .02], [-.04, .37, .157], 0xffe070, GLOW, [0, 0, .78])],
    tick: (P, s) => { const w = sin(s.t * 2.2) * .07; P.a.rx = -.12 - s.sp * .012; P.c.rx = -.3 + w - s.sp * .014; P.e.rx = -.45 + w * 2 - s.sp * .016; P.a.rz = P.c.rz = sin(s.t * 1.6) * .08; if (s.chance(5)) G.fx.magic(s.at('e', 0, .13, 0), 1, 0xffd860, .06, -.5, .04); },
  },
  samurai: { slot: 'hat', n: 'Samurai Helm', d: 'Black lacquer with a golden crest', lvl: 7, cost: 750, h: .2, boxes: [b('', [.41, .13, .41], [0, .19, 0], 0x1d2027), b('', [.31, .07, .31], [0, .28, 0], 0x1d2027), b('', [.42, .035, .1], [0, .15, .23], 0x1d2027, 0, [.2, 0, 0]), ...both([b('', [.06, .13, .4], [.235, .09, -.02], 0x8a1c1c, 0, [0, 0, .3]), b('', [.05, .16, .03], [.06, .3, .21], GOLD, METAL, [0, 0, -.5]), b('', [.045, .14, .028], [.135, .41, .21], GOLD, METAL, [0, 0, -.25])]), b('', [.4, .14, .05], [0, .08, -.23], 0x8a1c1c, 0, [.3, 0, 0]), b('', [.09, .07, .04], [0, .225, .21], GOLD, METAL)] },
  halo: { slot: 'hat', n: 'Halo', d: 'Floats and turns above your head', lvl: 8, cost: 1000, h: .2, an: 1, loose: 1, parts: { a: [0, .34, 0] }, boxes: ring('a', 12, .19, 0, [.11, .035, .04], 0xffd070, GLOW), tick: (P, s) => { P.a.y = sin(s.t * 2) * .025; P.a.ry = s.t * 1.2; P.a.rx = sin(s.t * 1.3) * .12; P.a.rz = sin(s.t * 1.7) * .1; } },
  crown: {
    slot: 'hat', n: 'Crown', d: 'Gold with jewels that light up in turn', lvl: 9, cost: 1200, h: .16, an: 1, parts: { a: [0, .26, .19], c: [.19, .26, 0], e: [0, .26, -.19], g: [-.19, .26, 0] },
    boxes: [...both([b('', [.03, .1, .4], [.195, .21, 0], GOLD, METAL), b('', [.06, .13, .06], [.18, .28, .18], GOLD, METAL), b('', [.06, .13, .06], [.18, .28, -.18], GOLD, METAL), b('', [.07, .1, .03], [.09, .27, .195], GOLD, METAL), b('', [.07, .1, .03], [.09, .27, -.195], GOLD, METAL)]), b('', [.4, .1, .03], [0, .21, .195], GOLD, METAL), b('', [.4, .1, .03], [0, .21, -.195], GOLD, METAL), ...['a', 'c', 'e', 'g'].map((p, i) => b(p, [.075, .075, .075], [0, 0, 0], [0xff3050, 0x40a0ff, 0x40e080, 0xc060ff][i], GLOW))],
    tick: (P, s) => ['a', 'c', 'e', 'g'].forEach((k, i) => { P[k].k = .8 + .45 * Math.max(0, sin(s.t * 3 - i * 1.57)); P[k].ry = s.t; }),
  },
  planets: {
    slot: 'hat', n: 'Planets', d: 'Three little worlds circle your head', lvl: 11, cost: 1700, h: .1, an: 1, loose: 1, parts: { a: [0, .1, 0], c: [0, .1, 0], e: [0, .1, 0], a1: [.36, 0, 0, 'a'], c1: [.46, 0, 0, 'c'], e1: [.4, 0, 0, 'e'] },
    boxes: [b('a1', [.1, .1, .1], [0, 0, 0], 0x3a8cff), b('a1', [.102, .03, .06], [0, .02, 0], 0x48c060), b('c1', [.12, .12, .12], [0, 0, 0], 0xe0a860), b('c1', [.23, .012, .23], [0, 0, 0], 0xf0d8a8), b('e1', [.075, .075, .075], [0, 0, 0], 0xff5030, GLOW)],
    tick: (P, s) => { P.a.ry = s.t * 1.9; P.a.rz = .2; P.c.ry = -s.t * 1.25 + 2; P.c.rz = -.18; P.e.ry = s.t * 2.8 + 4; P.e.rx = .35; P.a1.ry = P.e1.ry = s.t * 3; P.c1.rz = .4; if (s.chance(8)) G.fx.magic(s.at('e1', 0, 0, 0), 1, 0xff6030, .03, .2, .035); },
  },
  flame: {
    slot: 'hat', n: 'Burning Head', d: 'Your head is on fire. It does not hurt', lvl: 13, cost: 2400, h: .25, an: 1, loose: 1, parts: { a: [0, .16, 0], c: [.1, .15, .05], e: [-.1, .15, -.04], g: [.04, .15, -.12], i: [-.06, .15, .11] },
    boxes: [b('a', [.26, .16, .26], [0, .08, 0], 0xff4a10, GLOW), b('a', [.16, .14, .16], [0, .21, 0], 0xff8a18, GLOW), b('a', [.08, .12, .08], [0, .32, 0], 0xffd040, GLOW), ...['c', 'e', 'g', 'i'].flatMap(p => [b(p, [.13, .13, .13], [0, .06, 0], 0xff3808, GLOW), b(p, [.07, .1, .07], [0, .15, 0], 0xffa020, GLOW)])],
    tick: (P, s) => { ['a', 'c', 'e', 'g', 'i'].forEach((k, i) => { P[k].sy = 1 + sin(s.t * (11 + i * 2.3) + i * 2) * .28; P[k].rz = sin(s.t * (6 + i) + i) * .16; P[k].rx = -Math.min(.7, s.sp * .05) + sin(s.t * 7 + i) * .1; P[k].ry = sin(s.t * 3 + i * 2) * .5; }); if (s.chance(20)) G.fx.fire(s.at('a', rand(-.1, .1), .25, rand(-.1, .1)), 1, .3); },
  },

  // ---------- face ----------
  nose: { slot: 'face', n: 'Clown Nose', d: 'Round. Well, almost', lvl: 1, cost: 40, boxes: [b('', [.09, .09, .08], [0, -.035, .21], 0xe0261c)] },
  patch: { slot: 'face', n: 'Eye Patch', d: 'You should see the other one', lvl: 1, cost: 60, boxes: [b('', [.11, .13, .03], [.085, .03, .198], INK), b('', [.39, .03, .39], [0, .1, 0], INK, 0, [0, 0, .1])] },
  stache: { slot: 'face', n: 'Moustache', d: 'Well groomed', lvl: 2, cost: 110, boxes: both([b('', [.1, .05, .04], [.05, -.075, .2], 0x3a2010, 0, [0, 0, -.12]), b('', [.07, .04, .035], [.125, -.075, .197], 0x3a2010, 0, [0, 0, .4]), b('', [.03, .05, .03], [.165, -.045, .197], 0x3a2010)]) },
  shades: { slot: 'face', n: 'Sunglasses', d: 'It is dark in here, but still', lvl: 2, cost: 160, boxes: [...both([b('', [.145, .095, .03], [.09, .035, .202], 0x0c0e12, METAL), b('', [.02, .03, .3], [.19, .06, .06], INK)]), b('', [.39, .025, .03], [0, .075, .203], INK)] },
  bandit: { slot: 'face', n: 'Bandit Scarf', d: 'Covers your mouth. The ends fly', lvl: 3, cost: 240, an: 1, boxes: [b('', [.39, .15, .39], [0, -.1, 0], 0x23262e), b('', [.3, .06, .395], [0, -.19, 0], 0x23262e), b('', [.07, .08, .05], [0, -.08, -.21], 0x23262e)], chains: [ribbon([.03, -.08, -.22], 0x2c303a, 4, .07, .3), ribbon([-.03, -.09, -.22], 0x23262e, 4, .06, -.3)] },
  oni: { slot: 'face', n: 'Oni Mask', d: 'Red wood, white tusks', lvl: 5, cost: 480, boxes: [b('', [.38, .17, .06], [0, -.085, .18], 0xa81e18), b('', [.26, .03, .02], [0, -.1, .212], 0x18080a), ...both([b('', [.035, .07, .03], [.1, -.075, .22], 0xf2ead2), b('', [.15, .045, .05], [.09, .115, .19], 0xa81e18, 0, [0, 0, .35]), b('', [.05, .1, .05], [.11, .2, .17], 0xe8dcc0, 0, [.3, 0, -.25]), b('', [.04, .15, .3], [.19, -.085, .05], 0xa81e18)]), b('', [.07, .07, .04], [0, -.02, .215], 0xc02a20)] },
  visor: { slot: 'face', n: 'Scanner Visor', d: 'A red light looks left and right', lvl: 6, cost: 620, an: 1, parts: { a: [0, .035, .222] }, boxes: [b('', [.4, .12, .16], [0, .035, .135], 0x1a1d24, METAL), ...both([b('', [.05, .08, .2], [.2, .035, 0], 0x2c3038)]), b('', [.35, .03, .012], [0, .035, .216], 0x4a0a0a), b('a', [.09, .034, .014], [0, 0, 0], 0xff2818, GLOW)], tick: (P, s) => { P.a.x = sin(s.t * 3.2) * .125; } },
  disco: { slot: 'face', n: 'Disco Shades', d: 'Rainbow glass that never stands still', lvl: 8, cost: 900, an: 1, boxes: [...both([b('', [.155, .12, .03], [.092, .035, .202], 0xffffff, RAINBOW), b('', [.02, .03, .3], [.19, .07, .06], WHITE)]), b('', [.4, .025, .034], [0, .105, .203], WHITE), b('', [.04, .03, .03], [0, .05, .203], WHITE)] },
  blaze: { slot: 'face', n: 'Blazing Eyes', d: 'Light trails behind your eyes', lvl: 10, cost: 1300, an: 1, parts: { aL: [.085, .03, .19], aR: [-.085, .03, .19] }, boxes: both([b('aL', [.085, .075, .03], [0, 0, 0], 0x40d8ff, GLOW, [0, 0, .25]), b('aL', [.05, .035, .03], [.05, .035, 0], 0xa0f0ff, GLOW, [0, 0, .6])]), tick: (P, s) => { P.aL.k = P.aR.k = 1 + sin(s.t * 9) * .12; if (s.chance(14)) { const x = Math.random() < .5 ? 'aL' : 'aR'; G.fx.magic(s.at(x, x === 'aL' ? .05 : -.05, .03, .01), 1, 0x40c8ff, .02, .9, .04); } } },

  // ---------- back ----------
  pack: { slot: 'back', n: 'Backpack', d: 'Snacks for the arena', lvl: 1, cost: 80, boxes: [b('', [.34, .38, .16], [0, 0, -.225], 0x2f6ab0), b('', [.26, .16, .06], [0, -.07, -.325], 0x265890), b('', [.35, .06, .165], [0, .17, -.225], 0x265890), b('', [.08, .03, .02], [0, -.02, -.36], GOLD, METAL), ...both([b('', [.06, .5, .03], [.14, .01, .155], 0x1d4470), b('', [.06, .03, .32], [.14, .265, 0], 0x1d4470)])] },
  scarf: { slot: 'back', n: 'Long Scarf', d: 'Streams behind you when you run', lvl: 2, cost: 190, an: 1, boxes: [b('', [.36, .1, .34], [0, .285, 0], 0xd8a020), b('', [.3, .06, .38], [0, .27, 0], 0xb88418)], chains: [{ ...ribbon([.07, .28, -.19], 0, 8, .13, .12), wall: 1, col: i => i % 2 ? 0xb88418 : 0xd8a020 }, { ...ribbon([-.06, .27, -.19], 0, 6, .12, -.12), wall: 1, col: i => i % 2 ? 0xd8a020 : 0xb88418 }] },
  shell: { slot: 'back', n: 'Turtle Shell', d: 'Sadly it does not block anything', lvl: 3, cost: 280, boxes: [b('', [.5, .56, .08], [0, -.02, -.18], 0xd8c890), b('', [.46, .52, .1], [0, -.02, -.24], 0x3f7a34), b('', [.34, .4, .08], [0, -.02, -.31], 0x4a8e3c), b('', [.16, .16, .05], [0, -.02, -.355], 0x2f6028), ...both([b('', [.1, .1, .04], [.15, .15, -.3], 0x2f6028), b('', [.1, .1, .04], [.15, -.19, -.3], 0x2f6028)])] },
  blades: { slot: 'back', n: 'Crossed Blades', d: 'Two spare swords, just for the look', lvl: 4, cost: 400, boxes: both([b('', [.07, .62, .05], [-.04, -.04, -.18], 0x20242c, 0, [0, 0, -.65]), b('', [.12, .035, .07], [.165, .235, -.18], GOLD, METAL, [0, 0, -.65]), b('', [.05, .2, .045], [.235, .325, -.18], 0x8a1c2c, 0, [0, 0, -.65])]) },
  key: {
    slot: 'back', n: 'Wind-up Key', d: 'Keeps you running', lvl: 4, cost: 440, an: 1, parts: { a: [0, .02, -.15] },
    boxes: [b('', [.14, .14, .03], [0, .02, -.155], 0x8a929c, METAL), b('a', [.045, .045, .2], [0, 0, -.1], GOLD, METAL), ...both([b('a', [.16, .05, .04], [.1, .075, -.22], GOLD, METAL), b('a', [.16, .05, .04], [.1, -.075, -.22], GOLD, METAL), b('a', [.05, .16, .04], [.18, 0, -.22], GOLD, METAL)]), b('a', [.05, .14, .04], [0, 0, -.22], GOLD, METAL)],
    tick: (P, s) => { s.m.a = (s.m.a || 0) + s.dt * (1 + s.sp * .7); P.a.rz = s.m.a + sin(s.t * 6) * .12; },
  },
  tail: { slot: 'back', n: 'Fox Tail', d: 'Big, soft and always moving', lvl: 5, cost: 560, an: 1, boxes: [b('', [.1, .1, .06], [0, -.24, -.15], 0xd8671c)], chains: [{ at: [0, -.25, -.17], n: 7, l: .1, w: i => [.1, .15, .19, .21, .2, .15, .08][i], th: i => [.1, .15, .19, .21, .2, .15, .08][i], col: i => i > 4 ? 0xf2ece0 : 0xd8671c, rest: (i, s) => [sin(s.t * 3.4 - i * .55) * .55, -.5 + i * .26, -1], stiff: .16, grav: 6 }] },
  cape: { slot: 'back', n: 'Red Cape', d: 'Swings like real cloth. Gold hem', lvl: 5, cost: 600, an: 1, boxes: [b('', [.46, .07, .07], [0, .25, -.15], GOLD, METAL), ...both([b('', [.09, .09, .09], [.2, .25, -.1], GOLD, METAL)])], chains: [cape([0xa81a1c, GOLD, METAL])] },
  balloons: { slot: 'back', n: 'Balloons', d: 'Three of them pull at your back', lvl: 6, cost: 680, an: 1, h: .25, boxes: [b('', [.07, .07, .04], [0, .12, -.16], 0xd8dde2)], chains: [balloon(.3, -.35, .75, 0xe83a3a), balloon(-.35, -.3, .85, 0x3a8cff), balloon(0, -.5, 1, 0xf2c230)] },
  angel: {
    slot: 'back', n: 'Angel Wings', d: 'They beat when you run and spread when you jump', lvl: 8, cost: 1150, an: 1, parts: { wL: [.06, .1, -.16], vL: [.24, .05, 0, 'wL'], wR: [-.06, .1, -.16], vR: [-.24, .05, 0, 'wR'] },
    boxes: both([b('wL', [.26, .07, .05], [.12, .04, 0], 0xf4f1e8, 0, [0, 0, .2]), ...[0, 1, 2].map(i => b('wL', [.085, .24 - i * .01, .028], [.04 + i * .08, -.09 - i * .012, -.005 * i], i % 2 ? 0xe2ded2 : 0xf4f1e8)), b('vL', [.22, .06, .045], [.1, .03, 0], 0xf4f1e8, 0, [0, 0, .25]), ...[0, 1, 2, 3].map(i => b('vL', [.07, .3 - i * .045, .026], [.03 + i * .062, -.09 + i * .022, -.006 * i], i % 2 ? 0xe2ded2 : 0xf4f1e8, 0, [0, 0, .12 * i]))]),
    tick: (P, s) => { const w = s.air ? sin(s.t * 13) * .5 + .25 : sin(s.t * (2 + s.sp * .4)) * (.1 + Math.min(.25, s.sp * .03)); P.wL.ry = .65 - (s.air ? .35 : 0); P.wR.ry = -P.wL.ry; P.wL.rz = w + .15; P.wR.rz = -w - .15; P.vL.rz = w * 1.3 - .1; P.vR.rz = -P.vL.rz; P.vL.ry = .25; P.vR.ry = -.25; },
  },
  dragon: {
    slot: 'back', n: 'Dragon Wings', d: 'Dark skin on red bones', lvl: 10, cost: 1500, an: 1, parts: { wL: [.06, .12, -.16], vL: [.26, .1, 0, 'wL'], wR: [-.06, .12, -.16], vR: [-.26, .1, 0, 'wR'] },
    boxes: both([b('wL', [.3, .05, .05], [.13, .06, 0], 0x8a1a14, 0, [0, 0, .36]), b('wL', [.14, .26, .018], [.07, -.08, 0], 0x2a1216), b('wL', [.13, .24, .018], [.2, -.02, 0], 0x3a181c), b('wL', [.045, .045, .12], [.26, .13, .03], 0xe8dcc0), b('vL', [.28, .045, .045], [.13, .02, 0], 0x8a1a14, 0, [0, 0, -.1]), b('vL', [.1, .28, .016], [.05, -.13, 0], 0x2a1216), b('vL', [.1, .22, .016], [.15, -.11, 0], 0x3a181c), b('vL', [.07, .13, .016], [.235, -.07, 0], 0x2a1216), b('vL', [.03, .3, .03], [.1, -.14, .004], 0x8a1a14, 0, [0, 0, .12])]),
    tick: (P, s) => { const w = s.air ? sin(s.t * 12) * .6 + .2 : sin(s.t * (1.8 + s.sp * .4)) * (.09 + Math.min(.28, s.sp * .03)); P.wL.ry = .6 - (s.air ? .35 : 0); P.wR.ry = -P.wL.ry; P.wL.rz = w + .12; P.wR.rz = -P.wL.rz; P.vL.rz = w * 1.2 - .25; P.vR.rz = -P.vL.rz; P.vL.ry = .3; P.vR.ry = -.3; },
  },
  starcape: { slot: 'back', n: 'Cape of Stars', d: 'The night sky on your shoulders', lvl: 12, cost: 2100, an: 1, boxes: [b('', [.46, .07, .07], [0, .25, -.15], 0xc8d0d8, METAL), ...both([b('', [.08, .08, .08], [.2, .25, -.1], 0x80c8ff, GLOW)])], chains: [cape([0x2a1a50, 0x80b8ff, GLOW], GALAXY)] },
  light: {
    slot: 'back', n: 'Wings of Light', d: 'Six floating blades', lvl: 14, cost: 2800, an: 1, parts: { aL: [.1, .14, -.24], bL: [.12, .04, -.25], cL: [.1, -.06, -.24], aR: [-.1, .14, -.24], bR: [-.12, .04, -.25], cR: [-.1, -.06, -.24] },
    boxes: both([['aL', .46], ['bL', .4], ['cL', .28]].flatMap(([p, l]) => [b(p, [l, .06, .02], [l / 2 + .04, 0, 0], 0x2090ff, GLOW), b(p, [l * .7, .025, .026], [l / 2, 0, 0], 0xb0e8ff, GLOW), b(p, [.1, .035, .02], [l + .07, 0, 0], 0x2090ff, GLOW)])),
    tick: (P, s) => { const o = s.air ? .3 : Math.min(.25, s.sp * .03); ['a', 'b', 'c'].forEach((k, i) => { const z = [.85, .3, -.25][i] + sin(s.t * 2.4 - i * .7) * .08 + o * (1 - i * .6); P[k + 'L'].rz = z; P[k + 'R'].rz = -z; P[k + 'L'].ry = .45 - o; P[k + 'R'].ry = o - .45; P[k + 'L'].x = sin(s.t * 2 + i) * .015; P[k + 'R'].x = -P[k + 'L'].x; }); if (s.chance(6)) { const q = 'abc'[Math.random() * 3 | 0] + (Math.random() < .5 ? 'L' : 'R'); G.fx.magic(s.at(q, q[1] === 'L' ? rand(.1, .5) : -rand(.1, .5), 0, 0), 1, 0x60c8ff, .03, -.3, .035); } },
  },

  // ---------- pets ----------
  chick: {
    slot: 'pet', n: 'Chick', d: 'Tiny legs, big plans', lvl: 1, cost: 150, an: 1, parts: { b: [0, .16, 0], h: [0, .11, .05, 'b'], wL: [.085, .02, 0, 'b'], wR: [-.085, .02, 0, 'b'], l1: [.04, .1, 0], l2: [-.04, .1, 0] },
    boxes: [b('b', [.17, .15, .2], [0, 0, 0], 0xf4c830), b('b', [.1, .07, .07], [0, .03, -.11], 0xe8b820), b('h', [.15, .14, .14], [0, .04, 0], 0xf4c830), b('h', [.05, .035, .05], [0, .02, .085], 0xf08020), b('h', [.04, .04, .04], [0, .125, 0], 0xe83a2a), ...both([b('h', [.025, .035, .015], [.045, .06, .071], INK), b('wL', [.025, .09, .12], [.01, -.02, -.01], 0xe8b820)]), ...['l1', 'l2'].flatMap(l => [b(l, [.02, .08, .02], [0, -.04, 0], 0xf08020), b(l, [.05, .02, .07], [0, -.085, .015], 0xf08020)])],
    tick: (P, s) => { const k = Math.min(1, s.sp / 2), w = sin(s.ph * 1.6); P.l1.rx = w * .9 * k; P.l2.rx = -P.l1.rx; P.b.y = Math.abs(w) * .03 * k; P.b.rz = w * .12 * k; P.h.rx = sin(s.t * 5) > .75 && s.sit > .5 ? .7 : 0; P.h.ry = s.look * .8; const a = s.hop > 0 ? Math.abs(sin(s.t * 26)) * 1.3 : .1 + k * .25; P.wL.rz = a; P.wR.rz = -a; },
  },
  dog: {
    slot: 'pet', n: 'Puppy', d: 'Wags, sits and waits for you', lvl: 2, cost: 320, an: 1, parts: QP,
    boxes: quad(0xa8713c, 0xe8d4b0, 0xe8d4b0, [b('h', [.12, .09, .09], [0, .015, .185], 0xe8d4b0), b('h', [.05, .04, .03], [0, .05, .23], INK), b('h', [.06, .015, .05], [0, -.035, .215], 0xe06070), ...both([b('h', [.05, .13, .08], [.13, .06, .03], 0x6a4320, 0, [0, 0, .15])]), b('b', [.21, .05, .06], [0, .05, .16], RED), b('b', [.04, .04, .02], [0, 0, .2], GOLD, METAL), b('t', [.05, .05, .16], [0, .04, -.06], 0xa8713c, 0, [.7, 0, 0])]),
    tick: (P, s) => walk(P, s, s.sit > .5 ? 14 : 9, .6),
  },
  cat: {
    slot: 'pet', n: 'Cat', d: 'Comes along, but only because it wants to', lvl: 3, cost: 380, an: 1, parts: { ...QP, t2: [0, .08, -.1, 't'] },
    boxes: quad(0x4a4e58, 0xe4e4e0, 0xe4e4e0, [b('h', [.08, .05, .04], [0, .02, .165], 0xe4e4e0), b('h', [.03, .02, .02], [0, .042, .185], 0xe88090), ...both([b('h', [.06, .07, .04], [.075, .175, .04], 0x4a4e58), b('h', [.03, .035, .02], [.075, .17, .058], 0xe88090), b('h', [.04, .054, .012], [.06, .08, .164], 0x88e060, GLOW), b('h', [.012, .05, .014], [.06, .08, .168], INK)]), b('t', [.04, .04, .14], [0, .04, -.05], 0x4a4e58, 0, [.6, 0, 0]), b('t2', [.038, .14, .038], [0, .06, 0], 0x4a4e58), b('t2', [.04, .05, .04], [0, .15, 0], 0xe4e4e0)]),
    tick: (P, s) => { walk(P, s, 2, .45); P.t2.rx = sin(s.t * 2 - 1) * .35; P.t2.rz = sin(s.t * 1.6) * .4; },
  },
  penguin: {
    slot: 'pet', n: 'Penguin', d: 'Waddles after you', lvl: 3, cost: 420, an: 1, parts: { b: [0, .08, 0], h: [0, .3, 0, 'b'], wL: [.125, .24, 0, 'b'], wR: [-.125, .24, 0, 'b'], l1: [.06, .05, 0], l2: [-.06, .05, 0] },
    boxes: [b('b', [.24, .3, .2], [0, .13, 0], 0x22262e), b('b', [.17, .24, .02], [0, .11, .1], 0xf0f0ec), b('h', [.2, .16, .18], [0, .06, 0], 0x22262e), b('h', [.14, .08, .02], [0, .04, .088], 0xf0f0ec), b('h', [.06, .035, .07], [0, .04, .12], 0xf0a020), ...both([b('h', [.05, .06, .01], [.045, .085, .09], 0xf0f0ec), b('h', [.028, .038, .012], [.045, .085, .097], INK), b('wL', [.03, .2, .12], [.01, -.08, 0], 0x22262e)]), ...['l1', 'l2'].map(l => b(l, [.09, .035, .13], [0, -.032, .03], 0xf0a020))],
    tick: (P, s) => { const k = Math.min(1, s.sp / 2), w = sin(s.ph); P.b.rz = w * .22 * k; P.b.y = Math.abs(w) * .015 * k; P.l1.rx = w * .7 * k; P.l2.rx = -P.l1.rx; const a = .12 + k * .5 + (s.hop > 0 ? Math.abs(sin(s.t * 18)) * 1.2 : 0); P.wL.rz = a; P.wR.rz = -a; P.h.ry = s.look * .7; },
  },
  slime: {
    slot: 'pet', n: 'Slime', d: 'Hops along in your color', lvl: 4, cost: 500, an: 1, hopper: 1, parts: { b: [0, 0, 0] },
    boxes: [b('b', [.34, .24, .32], [0, .12, 0], 'c'), b('b', [.26, .08, .25], [0, .26, 0], 'c'), b('b', [.07, .03, .05], [-.09, .285, .05], WHITE), ...both([b('b', [.045, .07, .02], [.075, .16, .162], INK), b('b', [.018, .022, .01], [.068, .178, .174], WHITE)]), b('b', [.07, .02, .02], [0, .1, .162], INK)],
    tick: (P, s) => { const q = s.air ? clamp(s.vy * .06, -.25, .3) : sin(s.t * 4) * .05 - s.land * .4; P.b.sy = 1 + q; P.b.sx = P.b.sz = 1 - q * .5; },
  },
  crab: {
    slot: 'pet', n: 'Crab', d: 'Claps its claws when you win', lvl: 5, cost: 560, an: 1, side: 1, parts: { b: [0, .13, 0], cL: [.2, .02, .1, 'b'], cR: [-.2, .02, .1, 'b'], dL: [.04, .05, .06, 'cL'], dR: [-.04, .05, .06, 'cR'], l1: [.15, .12, .05], l2: [.15, .12, -.06], l3: [-.15, .12, .05], l4: [-.15, .12, -.06] },
    boxes: [b('b', [.32, .12, .22], [0, 0, 0], 0xd8482c), b('b', [.24, .05, .16], [0, .07, 0], 0xe86040), ...both([b('b', [.02, .09, .02], [.06, .12, .08], 0xd8482c), b('b', [.05, .05, .05], [.06, .18, .08], WHITE), b('b', [.025, .03, .012], [.06, .18, .107], INK), b('cL', [.06, .06, .1], [0, 0, .03], 0xd8482c), b('cL', [.13, .05, .13], [.03, .01, .12], 0xe86040), b('dL', [.12, .04, .12], [-.01, .01, .06], 0xd8482c)]), ...['l1', 'l2'].flatMap(l => [b(l, [.11, .03, .03], [.05, 0, 0], 0xd8482c, 0, [0, 0, -.3]), b(l, [.03, .11, .03], [.11, -.06, 0], 0xb83820)]), ...['l3', 'l4'].flatMap(l => [b(l, [.11, .03, .03], [-.05, 0, 0], 0xd8482c, 0, [0, 0, .3]), b(l, [.03, .11, .03], [-.11, -.06, 0], 0xb83820)])],
    tick: (P, s) => { const k = Math.min(1, s.sp / 2); ['l1', 'l2', 'l3', 'l4'].forEach((l, i) => { P[l].rz = sin(s.ph * 1.5 + i * 1.8) * .35 * k; P[l].ry = sin(s.ph * 1.5 + i * 1.8 + 1.5) * .3 * k; }); const c = s.hop > 0 ? Math.abs(sin(s.t * 16)) : Math.max(0, sin(s.t * 2.2)) * .5; P.dL.rx = P.dR.rx = -c * .7; P.cL.ry = -.3; P.cR.ry = .3; P.cL.rx = P.cR.rx = -.25 - (s.hop > 0 ? .7 : 0); P.b.y = sin(s.t * 3) * .006; },
  },
  bee: {
    slot: 'pet', n: 'Bee', d: 'Buzzes around your shoulder', lvl: 5, cost: 600, an: 1, fly: 1, k: .85, parts: { b: [0, 0, 0], wL: [.04, .1, 0, 'b'], wR: [-.04, .1, 0, 'b'] },
    boxes: [b('b', [.2, .19, .1], [0, 0, .08], 0xf2b820), b('b', [.21, .2, .07], [0, 0, 0], 0x22201c), b('b', [.2, .19, .07], [0, 0, -.07], 0xf2b820), b('b', [.16, .15, .06], [0, 0, -.13], 0x22201c), b('b', [.03, .03, .07], [0, 0, -.18], 0xd8dde2, METAL), ...both([b('b', [.04, .06, .015], [.055, .03, .132], INK), b('b', [.02, .08, .02], [.05, .13, .1], INK), b('wL', [.2, .012, .13], [.1, 0, -.01], 0xd8ecff)])],
    tick: (P, s) => { const w = sin(s.t * 70) * .7 + .25; P.wL.rz = w; P.wR.rz = -w; P.b.rx = s.sp * .03; P.b.rz = sin(s.t * 3) * .1; },
  },
  bat: {
    slot: 'pet', n: 'Bat', d: 'Wide wings, red eyes', lvl: 6, cost: 700, an: 1, fly: 1, parts: { b: [0, 0, 0], wL: [.08, .03, 0, 'b'], vL: [.17, 0, 0, 'wL'], wR: [-.08, .03, 0, 'b'], vR: [-.17, 0, 0, 'wR'] },
    boxes: [b('b', [.18, .18, .16], [0, 0, 0], 0x4a3a5c), b('b', [.1, .08, .02], [0, -.04, .08], 0x7a6488), ...both([b('b', [.06, .1, .03], [.06, .13, .02], 0x4a3a5c, 0, [0, 0, -.15]), b('b', [.04, .04, .012], [.045, .03, .083], 0xff3020, GLOW), b('b', [.018, .035, .012], [.028, -.035, .092], WHITE), b('wL', [.18, .12, .018], [.085, -.02, 0], 0x382c48), b('wL', [.18, .022, .026], [.085, .045, 0], 0x6a547e), b('vL', [.16, .09, .016], [.075, -.01, 0], 0x423452), b('vL', [.17, .02, .024], [.075, .04, 0], 0x6a547e)])],
    tick: (P, s) => { const w = sin(s.t * 13) * .75; P.wL.rz = w; P.wR.rz = -w; P.vL.rz = sin(s.t * 13 - 1) * .7; P.vR.rz = -P.vL.rz; P.b.y = -sin(s.t * 13) * .035; P.b.rx = s.sp * .035; },
  },
  mimic: {
    slot: 'pet', n: 'Mimic', d: 'A chest with teeth. Do not open', lvl: 7, cost: 850, an: 1, hopper: 1, parts: { b: [0, 0, 0], l: [0, .17, -.12, 'b'] },
    boxes: [b('b', [.34, .17, .24], [0, .085, 0], 0x7a4a24), b('b', [.3, .02, .2], [0, .165, 0], 0x2a0c10), b('l', [.34, .1, .24], [0, .055, .12], 0x8a5630), b('l', [.28, .05, .2], [0, .12, .12], 0x8a5630), ...both([b('b', [.035, .18, .25], [.12, .088, 0], GOLD, METAL), b('l', [.035, .11, .25], [.12, .06, .12], GOLD, METAL), b('l', [.05, .04, .015], [.06, .06, .243], 0xffd030, GLOW), b('b', [.03, .05, .02], [.05, .185, .11], WHITE), b('b', [.03, .05, .02], [.13, .185, .11], WHITE), b('l', [.03, .045, .02], [.09, -.005, .23], WHITE)]), b('b', [.09, .02, .12], [0, .18, .1], 0xd04058)],
    tick: (P, s) => { P.l.rx = -(.12 + Math.max(0, sin(s.t * 2.4)) * .3 + (s.air ? .45 : 0) + (s.hop > 0 ? Math.abs(sin(s.t * 14)) * .4 : 0)); P.b.sy = 1 - s.land * .25; P.b.rz = sin(s.t * 2) * .03; },
  },
  ghost: {
    slot: 'pet', n: 'Little Ghost', d: 'Glows softly and circles around you', lvl: 8, cost: 950, an: 1, fly: 1, orbit: 1, parts: { b: [0, 0, 0], a: [.08, -.12, .05, 'b'], c: [-.08, -.12, .05, 'b'], e: [0, -.12, -.07, 'b'], wL: [.12, 0, .04, 'b'], wR: [-.12, 0, .04, 'b'] },
    boxes: [b('b', [.24, .22, .22], [0, .02, 0], 0x8fa8c0, GLOW), b('b', [.18, .06, .17], [0, .15, 0], 0x8fa8c0, GLOW), ...['a', 'c', 'e'].map(p => b(p, [.08, .1, .08], [0, 0, 0], 0x7890b0, GLOW)), ...both([b('b', [.045, .07, .015], [.055, .05, .112], 0x101828), b('wL', [.08, .05, .05], [.03, 0, 0], 0x8fa8c0, GLOW)]), b('b', [.04, .05, .015], [0, -.035, .112], 0x101828)],
    tick: (P, s) => { ['a', 'c', 'e'].forEach((k, i) => { P[k].y = sin(s.t * 4 + i * 2) * .025; P[k].rx = .2 + s.sp * .05; }); P.wL.rz = sin(s.t * 3) * .5 + (s.hop > 0 ? 1 : 0); P.wR.rz = -P.wL.rz; P.b.rz = sin(s.t * 1.8) * .12; P.b.rx = s.sp * .03; if (s.chance(3)) G.fx.magic(s.at('e', 0, -.05, 0), 1, 0x90b0e0, .06, -.2, .04); },
  },
  drone: {
    slot: 'pet', n: 'Drone', d: 'Four rotors and one curious eye', lvl: 9, cost: 1100, an: 1, fly: 1, parts: { b: [0, 0, 0], e: [0, 0, .09, 'b'], a: [.16, .07, .13, 'b'], c: [-.16, .07, .13, 'b'], g: [.16, .07, -.13, 'b'], i: [-.16, .07, -.13, 'b'] },
    boxes: [b('b', [.2, .11, .2], [0, 0, 0], 0xd0d6dc), b('b', [.14, .04, .14], [0, .07, 0], 'c'), b('b', [.36, .025, .03], [0, .03, .13], 0x30343c), b('b', [.36, .025, .03], [0, .03, -.13], 0x30343c), b('b', [.03, .025, .28], [0, .03, 0], 0x30343c), b('e', [.11, .08, .03], [0, 0, .01], INK), b('e', [.05, .05, .02], [0, 0, .025], 0x30e0ff, GLOW), ...['a', 'c', 'g', 'i'].flatMap(p => [b(p, [.17, .01, .025], [0, .015, 0], 0x22262e), b(p, [.03, .04, .03], [0, -.01, 0], 0x30343c)])],
    tick: (P, s) => { ['a', 'c', 'g', 'i'].forEach((k, i) => { P[k].ry = s.t * (i % 2 ? 34 : -34); }); P.e.x = s.look * .03; P.e.y = sin(s.t * 1.4) * .01; P.b.rx = s.sp * .04; P.b.rz = sin(s.t * 1.8) * .05 + (s.hop > 0 ? s.t * 9 % 6.28 : 0); },
  },
  mini: {
    slot: 'pet', n: 'Mini You', d: 'A tiny copy with your color, skin, hat and mask', lvl: 11, cost: 1600, an: 1, parts: { b: [0, .3, 0], h: [0, .2, 0, 'b'], aL: [.105, .13, 0, 'b'], aR: [-.105, .13, 0, 'b'], l1: [.045, .22, 0], l2: [-.045, .22, 0] },
    boxes: [b('b', [.15, .19, .1], [0, .05, 0], 'c', BODY), b('b', [.13, .07, .095], [0, -.07, 0], 'c', BODY), b('h', [.16, .16, .16], [0, .07, 0], 'c', BODY), ...both([b('h', [.03, .045, .012], [.038, .083, .08], 'e'), b('aL', [.055, .2, .06], [0, -.08, 0], 'c', BODY), b('aL', [.06, .05, .065], [0, -.185, 0], 'd', BODY)]), ...['l1', 'l2'].flatMap(l => [b(l, [.065, .2, .07], [0, -.1, 0], 'c', BODY), b(l, [.07, .045, .1], [0, -.2, .012], 'd', BODY)])], hatAt: ['h', 0, .07, 0, .16 / .36],
    tick: (P, s) => { const k = Math.min(1, s.sp / 3), w = sin(s.ph), hi = s.hop <= 0 && s.sit > .5 && sin(s.t * .8) > .4; P.l1.rx = w * .9 * k; P.l2.rx = -P.l1.rx; P.aL.rx = -w * .9 * k; P.aR.rx = -P.aL.rx; P.aL.rz = .1 + (s.hop > 0 ? 2.6 : 0); P.aR.rz = hi ? -2.5 - sin(s.t * 9) * .3 : -P.aL.rz; P.b.y = Math.abs(w) * .015 * k; P.b.rx = k * .18; P.h.ry = s.look * .6; },
  },
  drake: {
    slot: 'pet', n: 'Baby Dragon', d: 'Breathes fire when you attack', lvl: 13, cost: 2500, an: 1, fly: 1, parts: { b: [0, 0, 0], h: [0, .1, .16, 'b'], j: [0, -.02, .06, 'h'], t: [0, 0, -.17, 'b'], t2: [0, 0, -.13, 't'], wL: [.08, .08, -.02, 'b'], vL: [.17, 0, 0, 'wL'], wR: [-.08, .08, -.02, 'b'], vR: [-.17, 0, 0, 'wR'] },
    boxes: [b('b', [.19, .18, .32], [0, 0, 0], 0x3f9a48), b('b', [.14, .04, .28], [0, -.085, .01], 0xe8d890), b('b', [.03, .05, .08], [0, .11, .06], 0xe8a030), b('b', [.03, .05, .08], [0, .11, -.06], 0xe8a030), b('h', [.2, .16, .16], [0, .05, .03], 0x3f9a48), b('h', [.14, .06, .12], [0, .03, .14], 0x4aae54), b('j', [.13, .035, .13], [0, 0, .07], 0xe8d890), ...both([b('h', [.035, .05, .02], [.06, .085, .11], 0xffc020, GLOW), b('h', [.03, .09, .03], [.06, .15, -.02], 0xe8dcc0, 0, [-.5, 0, 0]), b('b', [.06, .09, .07], [.06, -.12, .1], 0x378a40), b('b', [.07, .1, .08], [.06, -.12, -.1], 0x378a40), b('wL', [.18, .16, .018], [.09, 0, -.03], 0xe8a030), b('wL', [.19, .025, .03], [.09, .07, .03], 0x378a40), b('vL', [.15, .12, .016], [.07, 0, -.03], 0xd08a20), b('vL', [.16, .022, .026], [.075, .06, .03], 0x378a40)]), b('t', [.11, .1, .15], [0, 0, -.05], 0x3f9a48), b('t2', [.07, .07, .14], [0, 0, -.05], 0x3f9a48), b('t2', [.12, .03, .06], [0, 0, -.14], 0xe8a030)],
    tick: (P, s) => { const w = sin(s.t * 10) * .65 + .2; P.wL.rz = w; P.wR.rz = -w; P.vL.rz = sin(s.t * 10 - .9) * .5; P.vR.rz = -P.vL.rz; P.wL.ry = .15; P.wR.ry = -.15; P.b.y = -sin(s.t * 10) * .02; P.t.ry = sin(s.t * 3) * .4; P.t2.ry = sin(s.t * 3 - 1) * .6; P.h.ry = s.look * .5; P.b.rx = s.sp * .02; const hot = s.f.st === 'atk' || s.hop > 0; P.j.rx = hot ? .5 : .05 + Math.max(0, sin(s.t * 1.5)) * .1; if (hot && s.chance(26)) { const p = s.at('h', 0, .01, .3); G.fx.part(p.x, p.y, p.z, s.dx * rand(2, 3.4), rand(-.2, .5), s.dz * rand(2, 3.4), rand(.2, .4), 2.6, .8, .15, .7, rand(.07, .14), .35, 0, 1, 4, 1); } },
  },
};
export const SLOTL = Object.keys(SLOTN);
// what somebody wears, cleaned up. Also used for messages from other players
export const cleanWear = w => { const o = {}; for (const s of SLOTL) { const id = w?.[s]; o[s] = typeof id === 'string' && Object.hasOwn(LOOKS, id) && LOOKS[id].slot === s ? id : null; } return o; };
export const randomWear = lvl => { const o = {}; for (const s of SLOTL) { const l = Object.keys(LOOKS).filter(k => LOOKS[k].slot === s && LOOKS[k].lvl <= lvl); o[s] = l.length && Math.random() < { skin: .25, hat: .6, face: .35, back: .4, pet: .3 }[s] ? l[Math.random() * l.length | 0] : null; } return o; };
