// All numbers of the game: weapons, moves, combos, abilities, upgrades and potions.

// ---------- weapons ----------
// style decides which animations are used. spd: attack speed, dmg / reach multipliers, guard: how well it blocks, brk: guard damage
// crit: extra critical chance, kb: how far it throws people, leech: heals you, armor: light hits do not stop heavy swings, quake: strong hits send out a shock wave, amb: the glow around it
export const WEAPONS = {
  iron:    { name: 'Iron Sword', style: 'sword', dmg: 1, spd: 1, reach: 2.5, guard: 1, brk: 1, cost: 0, lvl: 1, col: 0xbfe6ff, len: 1.0, desc: 'Balanced. A good blade to learn every combo with.' },
  katana:  { name: 'Katana', style: 'sword', dmg: 1.0, spd: 1.2, reach: 2.6, guard: .9, brk: .9, cost: 280, lvl: 2, col: 0xff5a7a, len: 1.15, fx: 'bleed', desc: 'Very fast cuts. Hits leave a bleeding wound.' },
  twins:   { name: 'Twin Fangs', style: 'dual', dmg: .86, spd: 1.38, reach: 2.2, guard: .8, brk: .8, cost: 550, lvl: 3, col: 0x7dff9a, len: .78, desc: 'Two short blades. Made for mashing and long flurries.' },
  claymore:{ name: 'Claymore', style: 'great', dmg: 1.55, spd: .8, reach: 3.2, guard: 1.3, brk: 1.8, cost: 900, lvl: 4, col: 0xffd27a, len: 1.55, armor: 1, desc: 'Huge and slow. Breaks guards, and light hits do not stop your heavy swings.' },
  scythe:  { name: 'Soul Scythe', style: 'great', dmg: 1.35, spd: .92, reach: 3.3, guard: 1, brk: 1.2, cost: 1500, lvl: 6, col: 0xb07cff, len: 1.5, leech: .12, desc: 'Wide sweeps that heal you for part of the damage.' },
  ember:   { name: 'Ember Blade', style: 'sword', dmg: 1.3, spd: 1.12, reach: 2.7, guard: 1, brk: 1.1, cost: 2300, lvl: 8, col: 0xff7a2a, len: 1.2, fx: 'burn', amb: 'fire', desc: 'Forged in the braziers. Sets enemies on fire.' },
  storm:   { name: 'Storm Glaive', style: 'great', dmg: 1.45, spd: 1.06, reach: 3.5, guard: 1.1, brk: 1.3, cost: 3400, lvl: 10, col: 0x6ab8ff, len: 1.35, fx: 'chain', amb: 'bolt', desc: 'Long reach. Lightning jumps to a second enemy.' },
  fists:   { name: 'Bare Hands', style: 'fist', dmg: 1.12, spd: 1.5, reach: 1.95, guard: .85, brk: 1.3, cost: 0, lvl: 5, col: 0xffb45a, len: 0, fist: 1, desc: 'Unlocked by reaching level 5. The fastest style, and it hits harder with every level.' },
  titan:   { name: 'Titan Fists', style: 'fist', dmg: 1.5, spd: 1.5, reach: 2.1, guard: 1.1, brk: 2, cost: 4800, lvl: 12, col: 0xff4a3a, len: 0, fist: 1, fx: 'burn', amb: 'fire', desc: 'Burning fists. Strong hits shake the ground.' },
  dagger:  { name: 'Night Dagger', style: 'fence', dmg: .84, spd: 1.42, reach: 2.05, guard: .7, brk: .6, cost: 90, lvl: 1, col: 0x9a8cff, len: .6, crit: .16, desc: 'Short and sneaky. One hit in five is critical.' },
  axe:     { name: 'Battle Axe', style: 'sword', dmg: 1.18, spd: .96, reach: 2.45, guard: .95, brk: 1.7, cost: 180, lvl: 2, col: 0xffa25a, len: .85, desc: 'Chops through shields. Guards break quickly.' },
  spear:   { name: 'Long Spear', style: 'spear', dmg: 1.02, spd: 1.04, reach: 3.5, guard: 1, brk: 1, cost: 240, lvl: 2, col: 0xff6a5a, len: 1.6, desc: 'Stab from far away, before they can reach you.' },
  mace:    { name: 'Spiked Mace', style: 'sword', dmg: 1.2, spd: .92, reach: 2.35, guard: 1, brk: 1.9, kb: 1.35, cost: 380, lvl: 3, col: 0xffd08a, len: .8, desc: 'Every hit sends them flying a good bit further.' },
  rapier:  { name: 'Rapier', style: 'fence', dmg: .98, spd: 1.32, reach: 2.8, guard: .9, brk: .7, cost: 460, lvl: 3, col: 0xbfe0ff, len: 1.15, crit: .1, desc: 'A duelist with quick stabs and more critical hits.' },
  sickles: { name: 'Twin Sickles', style: 'dual', dmg: .94, spd: 1.3, reach: 2.2, guard: .8, brk: .8, cost: 700, lvl: 4, col: 0xd8ff6a, len: .62, leech: .08, desc: 'Two hooked blades. Harvest a little health with every cut.' },
  staff:   { name: 'Monk Staff', style: 'spear', dmg: .98, spd: 1.26, reach: 3.0, guard: 1.6, brk: 1.2, kb: 1.15, cost: 980, lvl: 5, col: 0xffc24a, len: 1.1, desc: 'No blade, but fast, long and by far the best for blocking.' },
  hammer:  { name: 'War Hammer', style: 'great', dmg: 1.62, spd: .76, reach: 2.9, guard: 1.2, brk: 2.4, kb: 1.2, cost: 1150, lvl: 5, col: 0xffa040, len: 1.2, armor: 1, quake: 1, desc: 'Strong hits send a shock wave through the floor.' },
  claws:   { name: 'Tiger Claws', style: 'fist', dmg: 1.12, spd: 1.5, reach: 2.1, guard: .85, brk: 1, cost: 1400, lvl: 6, col: 0xff6a3a, len: 0, fist: 1, claw: 1, fx: 'bleed', desc: 'Fight like with bare hands, but every swipe leaves a bleeding wound.' },
  cleavers:{ name: 'Butcher Cleavers', style: 'dual', dmg: 1.16, spd: 1.12, reach: 2.25, guard: .95, brk: 1.4, cost: 1800, lvl: 7, col: 0xff4a4a, len: .74, crit: .06, desc: 'Heavy blades in both hands. Slower than fangs, but they hurt.' },
  frost:   { name: 'Frost Fang', style: 'sword', dmg: 1.24, spd: 1.12, reach: 2.65, guard: 1, brk: 1.1, cost: 1950, lvl: 7, col: 0x8fe0ff, len: 1.15, fx: 'ice', amb: 'ice', desc: 'Ice that never melts. Hits slow their feet and their attacks.' },
  halberd: { name: 'Halberd', style: 'great', dmg: 1.46, spd: .94, reach: 3.55, guard: 1.15, brk: 1.7, cost: 2200, lvl: 8, col: 0xe6ecf2, len: 1.6, desc: 'Axe and spear in one. Sweeps the whole room.' },
  kris:    { name: 'Viper Kris', style: 'sword', dmg: 1.22, spd: 1.26, reach: 2.55, guard: .9, brk: .9, cost: 2600, lvl: 9, col: 0x7dff4a, len: 1.1, fx: 'poison', amb: 'venom', desc: 'A winding blade. Its poison keeps working after the hit.' },
  fans:    { name: 'War Fans', style: 'dual', dmg: 1.06, spd: 1.46, reach: 2.2, guard: 1.2, brk: .9, kb: 1.4, cost: 2800, lvl: 9, col: 0xff7ad0, len: .55, desc: 'Razor edged fans. The fastest pair, and the wind throws people far.' },
  anchor:  { name: 'Ship Anchor', style: 'great', dmg: 1.95, spd: .7, reach: 3.1, guard: 1.5, brk: 3, kb: 1.4, cost: 3700, lvl: 11, col: 0x5ad0c0, len: 1.4, armor: 1, quake: 1, desc: 'Who fights with an anchor? You do. Nothing hits harder for its price.' },
  volts:   { name: 'Thunder Fangs', style: 'dual', dmg: 1.2, spd: 1.4, reach: 2.35, guard: .95, brk: 1, cost: 4400, lvl: 12, col: 0xffee5a, len: .85, fx: 'chain', amb: 'bolt', desc: 'Two bolts of lightning. Sparks jump over to a second enemy.' },
  trident: { name: 'Sea Trident', style: 'spear', dmg: 1.5, spd: 1.12, reach: 3.6, guard: 1.2, brk: 1.4, kb: .55, cost: 5200, lvl: 13, col: 0x4ab4ff, len: 1.65, crit: .06, desc: 'The barbs hold them close, so your combos do not push them away.' },
  dawn:    { name: 'Dawnbringer', style: 'sword', dmg: 1.58, spd: 1.16, reach: 2.8, guard: 1.2, brk: 1.3, cost: 6400, lvl: 15, col: 0xffdf7a, len: 1.25, fx: 'burn', amb: 'light', leech: .08, desc: 'A blade of sunlight. Burns them and heals you.' },
  moon:    { name: 'Blood Moon', style: 'great', dmg: 1.7, spd: 1.08, reach: 3.4, guard: 1.1, brk: 1.5, cost: 8000, lvl: 17, col: 0xff2a50, len: 1.5, fx: 'bleed', amb: 'void', leech: .14, desc: 'A scythe with two blades. Its wounds keep hurting, and every hit gives you some health back.' },
  slayer:  { name: 'Dragon Slayer', style: 'great', dmg: 2.15, spd: .84, reach: 3.75, guard: 1.5, brk: 3, kb: 1.2, cost: 11000, lvl: 20, col: 0xff5a1a, len: 1.95, fx: 'burn', amb: 'fire', armor: 1, quake: 1, desc: 'Too big to be called a sword. Burns, breaks guards and shakes the arena.' },
};
export const WLIST = Object.keys(WEAPONS);

// ---------- moves ----------
// t: [strike starts, strike ends, next move may start, over]; d damage; r reach multiplier; arc half angle in degrees
// st stun seconds; kb knock back; up knock up; rag: victim goes limp; lg: lunge speed; w: weight; n: number of hits inside the strike; boom: also hits people on the floor; chase: flies after a target that was thrown away
const M = (an, t, d, o = {}) => ({ an, t, d, r: 1, arc: 65, st: .34, kb: 3.2, up: 0, lg: 5, w: 1, n: 1, ...o });
export const MOVES = {
  L1: M('l1', [.10, .19, .24, .50], 7),
  L2: M('l2', [.09, .18, .23, .48], 7),
  L3: M('l3', [.11, .20, .27, .52], 9),
  L4: M('l4', [.17, .28, .50, .72], 17, { w: 2, kb: 11, up: 5, rag: .9, lg: 8, name: 'Finisher' }),
  // mash attack
  FL: M('flurry', [.04, .20, .205, .34], 4.2, { n: 3, st: .32, kb: .8, lg: 3, arc: 70, name: 'Blade Flurry', loop: 1 }),
  FLE: M('l4', [.15, .27, .5, .74], 20, { w: 2, kb: 14, up: 6, rag: 1.1, lg: 9, name: 'Flurry Burst', boom: 1 }),
  // hold attack
  TH: M('thrust', [.16, .36, .5, .74], 15, { hold: 1, r: 1.15, arc: 48, kb: 9, lg: 13, st: .5, w: 2, pierce: 1, name: 'Piercing Rush' }),
  CY: M('spin', [.10, .34, .345, .62], 6, { n: 2, arc: 180, kb: 1.4, lg: 3, st: .4, name: 'Cyclone', keep: 5 }),
  CYE: M('spin', [.12, .32, .52, .76], 16, { arc: 180, kb: 13, up: 6, rag: 1, w: 2, lg: 3, r: 1.1, name: 'Cyclone Burst', boom: 1 }),
  // heavy
  H1: M('h1', [.30, .42, .50, .82], 18, { hold: 1, w: 2, kb: 8, st: .55, lg: 8, rag: 0, name: 'Strong Hit' }),
  H2: M('h2', [.24, .37, .52, .86], 22, { hold: 1, w: 2, kb: 12, up: 4, rag: 1, lg: 9, name: 'Crusher' }),
  UP: M('launch', [.18, .30, .34, .72], 12, { w: 2, kb: 1.2, up: 13.5, rag: 1.5, lg: 6, name: 'Skybreaker', launch: 1 }),
  LLLH: M('spin', [.16, .40, .56, .82], 9, { n: 3, arc: 180, kb: 9, up: 5, rag: .9, w: 2, lg: 4, r: 1.12, name: 'Whirlwind' }),
  // kicks
  K1: M('klow', [.11, .19, .24, .46], 5, { kick: 1, st: .3, kb: 2, arc: 55, rr: 2.0, slow: 1, name: 'Leg Kick' }),
  K2: M('kmid', [.12, .21, .27, .5], 7, { kick: 1, st: .36, kb: 4, arc: 50, rr: 2.2 }),
  K3: M('khigh', [.17, .28, .48, .72], 14, { kick: 1, w: 2, kb: 12, up: 4, rag: .9, rr: 2.3, name: 'Head Hunter' }),
  KM: M('kbar', [.03, .20, .205, .4], 3.8, { kick: 1, n: 3, st: .32, kb: .7, lg: 3, rr: 2.3, arc: 45, name: 'Hundred Kicks', loop: 1 }),
  KH: M('kaxe', [.26, .37, .52, .8], 19, { kick: 1, w: 2, kb: 3, up: -6, rag: 1.1, rr: 2.3, name: 'Axe Kick', boom: 1 }),
  KT: M('ktor', [.14, .42, .56, .82], 9, { kick: 1, n: 3, w: 2, arc: 180, kb: 9, up: 5, rag: .9, rr: 2.4, lg: 9, name: 'Tornado Kick', hop: 5 }),
  SW: M('ksweep', [.13, .25, .34, .62], 8, { kick: 1, arc: 120, kb: 1.5, up: 4.5, rag: .85, rr: 2.3, name: 'Leg Sweep' }),
  RH: M('kround', [.17, .28, .46, .72], 15, { kick: 1, w: 2, kb: 17, up: 4.5, rag: 1, rr: 2.4, name: 'Roundhouse' }),
  // from a dash
  DL: M('thrust', [.06, .20, .28, .5], 11, { lg: 15, kb: 6, st: .42, name: 'Dash Stab' }),
  DH: M('l2', [.16, .30, .46, .74], 18, { w: 2, lg: 15, kb: 10, up: 4, rag: .9, arc: 100, name: 'Reaper Dash' }),
  DK: M('kfly', [.08, .38, .46, .72], 15, { kick: 1, w: 2, lg: 16, kb: 15, up: 5, rag: 1, rr: 2.2, hop: 5.5, name: 'Flying Kick' }),
  // in the air
  A1: M('l1', [.07, .16, .20, .42], 7, { air: 1, kb: 1, up: 6.5, hang: 1 }),
  A2: M('l2', [.07, .16, .20, .42], 7, { air: 1, kb: 1, up: 6.5, hang: 1 }),
  A3: M('spin', [.08, .24, .30, .5], 6, { air: 1, n: 2, arc: 180, kb: 1.5, up: 7, hang: 1, name: 'Sky Dance' }),
  AH: M('slam', [.16, 1.6, .3, .42], 24, { air: 1, w: 2, arc: 180, r: 1.45, kb: 8, up: -14, rag: 1.2, slam: 1, name: 'Meteor Slam', boom: 1 }),
  AK: M('kfly', [.08, .34, .40, .6], 12, { air: 1, kick: 1, w: 2, lg: 13, kb: 13, up: 3, rag: .9, rr: 2.2, name: 'Dive Kick' }),
  // deep combos: what comes after the moves above. Their shock waves, cracks and lightning are in combos.js
  XA: M('exec', [.22, .46, .56, .86], 25, { w: 2, hop: 6.5, lg: 15, kb: 4, up: -8, rag: 1.2, r: 1.1, chase: 1, name: 'Executioner', boom: 1 }),
  XB: M('kcomet', [.12, .46, .54, .8], 7, { kick: 1, n: 3, w: 2, lg: 17, hop: 4.5, kb: 14, up: 5, rag: 1, rr: 2.5, arc: 80, chase: 1, name: 'Comet Kick', boom: 1 }),
  XC: M('h1', [.26, .38, .6, .9], 14, { w: 2, kb: 5, up: 9, rag: 1, lg: 4, name: 'Earth Splitter', boom: 1 }),
  XD: M('kbreach', [.2, .29, .5, .78], 17, { kick: 1, w: 2, kb: 25, up: 3.5, rag: 1, lg: 13, rr: 2.5, chase: 1, name: 'Breach Kick', boom: 1 }),
  XE: M('xcut', [.17, .30, .5, .76], 12, { w: 2, kb: 7, up: 3, st: .5, lg: 13, chase: 1, name: 'Cross Slash', boom: 1 }),
  XF: M('kguil', [.16, .44, .56, .84], 22, { kick: 1, w: 2, hop: 7, lg: 13, kb: 3, up: -7, rag: 1.3, rr: 2.5, chase: 1, name: 'Guillotine', boom: 1 }),
  XG: M('kflash', [.12, .40, .50, .78], 18, { kick: 1, w: 2, hop: 6.5, lg: 8, kb: 2, up: 12.5, rag: 1.5, rr: 2.5, arc: 80, chase: 1, name: 'Flash Kick', boom: 1 }),
  XH: M('l1', [.15, .27, .44, .68], 22, { w: 2, kb: 10, up: 5, rag: 1, lg: 5, arc: 100, chase: 1, name: 'Shadow Cut', boom: 1 }),
  XI: M('kscoop', [.13, .24, .34, .64], 10, { kick: 1, w: 2, kb: 1.5, up: 12.5, rag: 1.5, rr: 2.5, lg: 8, name: 'Scoop Kick', boom: 1 }),
  XJ: M('grave', [.24, .35, .58, .9], 10, { w: 2, kb: 1, up: 0, st: .6, lg: 5, name: 'Grave Breaker', boom: 1 }),
  XK: M('fount', [.08, .46, .50, .74], 5, { n: 4, arc: 180, w: 2, hop: 10, lg: 4, kb: 1.5, up: 8, rag: 1.1, r: 1.05, name: 'Blade Fountain', boom: 1 }),
  XL: M('kflash', [.10, .38, .44, .72], 15, { kick: 1, w: 2, hop: 11, lg: 5, kb: 2, up: 10, rag: 1.3, rr: 2.6, arc: 100, chase: 1, name: 'Sky Splitter', boom: 1 }),
  XM: M('kwind', [.12, .62, .70, .94], 4.5, { kick: 1, n: 5, w: 2, arc: 180, lg: 5, kb: 11, up: 6, rag: 1, rr: 2.5, name: 'Windmill', boom: 1 }),
  XN: M('tail', [.16, .34, .42, .74], 16, { w: 2, arc: 110, lg: 12, kb: 2, up: 12.5, rag: 1.5, r: 1.1, chase: 1, name: 'Dragon Tail', boom: 1 }),
  XO: M('spin', [.12, .28, .5, .76], 20, { w: 2, arc: 180, lg: 2, kb: 10, up: 6, rag: 1, r: 1.05, name: 'Razor Ring', boom: 1 }),
  XP: M('saw', [.10, .58, .62, .84], 6, { air: 1, n: 5, w: 2, arc: 120, hang: 1, lg: 6, kb: 6, up: -9, rag: 1.1, r: 1.05, name: 'Falling Moon' }),
  XQ: M('ktor', [.08, .38, .44, .62], 5.5, { air: 1, hop: 6.5, kick: 1, n: 3, w: 2, arc: 180, hang: 1, lg: 14, kb: 9, up: 5, rag: 1, rr: 2.5, chase: 1, name: 'Sky Cyclone' }),
  XR: M('iai', [.15, .30, .56, .86], 6, { w: 2, lg: 18, kb: .5, st: .75, arc: 180, r: 1.1, pierce: 1, thru: 1, chase: 1, name: 'Iaido' }),
  XS: M('kbike', [.06, .50, .56, .8], 4.5, { kick: 1, n: 5, w: 2, hop: 6.5, lg: 15, kb: 14, up: 5, rag: 1, rr: 2.4, chase: 1, name: 'Dragon Flight', boom: 1 }),
  XT: M('judge', [.28, .40, .62, .95], 14, { w: 2, lg: 7, kb: 2, up: 0, st: .7, name: 'Judgement', boom: 1 }),
  // twenty more: out of the block and the parry, and one step further from many of the moves above
  YA: M('bash', [.09, .18, .28, .48], 8, { st: .75, kb: 4, lg: 9, br: 40, name: 'Guard Bash' }),
  YB: M('launch', [.15, .28, .36, .72], 14, { w: 2, kb: 1, up: 13.5, rag: 1.5, lg: 4, arc: 180, launch: 1, name: 'Uprising', boom: 1 }),
  YC: M('kbreach', [.13, .23, .36, .6], 9, { kick: 1, w: 2, kb: 18, up: 2.5, rag: .8, lg: 7, rr: 2.5, name: 'Push Kick' }),
  YD: M('clap', [.13, .22, .5, .8], 6, { w: 2, st: 1.2, kb: 2, lg: 4, arc: 110, name: 'Thunder Clap' }),
  YE: M('toss', [.11, .27, .42, .7], 20, { w: 2, kb: -9, up: 8.5, rag: 1.3, lg: 11, rr: 2.3, kick: 1, name: 'Counter Throw' }),
  YF: M('kdrill', [.12, .52, .58, .84], 4.5, { kick: 1, n: 5, w: 2, hop: 5.5, lg: 16, kb: 14, up: 5, rag: 1, rr: 2.5, chase: 1, name: 'Drill Kick', boom: 1 }),
  YG: M('hurl', [.16, .26, .56, .86], 7, { w: 2, st: .6, kb: 4, lg: 3, name: 'Boomerang Blade' }),
  YH: M('dive', [.24, .52, .62, .92], 20, { w: 2, hop: 9, lg: 14, kb: 3, up: -8, rag: 1.2, r: 1.1, chase: 1, name: 'Thunder Drop', boom: 1 }),
  YI: M('hurri', [.12, .86, .92, 1.18], 4.2, { n: 7, w: 2, arc: 180, kb: 12, up: 7, rag: 1.1, lg: 12, keep: 7, r: 1.12, chase: 1, name: 'Hurricane', boom: 1 }),
  YJ: M('ktor', [.12, .34, .46, .74], 12, { kick: 1, w: 2, hop: 5.5, arc: 110, lg: 12, kb: 9, up: 6, rag: 1, rr: 2.5, chase: 1, name: 'Crescent Kick', boom: 1 }),
  YK: M('dive', [.2, .46, .56, .86], 20, { w: 2, hop: 8.5, lg: 15, kb: 5, up: -6, rag: 1.2, r: 1.1, chase: 1, name: 'Falling Star', boom: 1 }),
  YL: M('kbreach', [.2, .3, .5, .8], 14, { kick: 1, w: 2, kb: 28, up: 3, rag: 1, lg: 11, rr: 2.5, chase: 1, name: 'Cannon Kick', boom: 1 }),
  YM: M('iai', [.12, .28, .46, .76], 15, { w: 2, lg: 18, kb: 2, up: 6, rag: .9, arc: 180, r: 1.1, pierce: 1, thru: 1, chase: 1, name: 'Fire Trail', boom: 1 }),
  YN: M('flurry', [.1, .95, 1, 1.25], 3, { n: 10, w: 2, arc: 100, lg: 5, kb: 10, up: 5, rag: 1, r: 1.35, chase: 1, name: 'Thousand Cuts', boom: 1 }),
  YO: M('grave', [.16, .26, .56, .86], 8, { w: 2, kb: 1, up: 0, st: .6, lg: 2, name: 'Aftershock', boom: 1 }),
  YP: M('kflash', [.1, .36, .44, .7], 14, { kick: 1, w: 2, hop: 10, lg: 5, kb: 2, up: 11.5, rag: 1.3, rr: 2.6, arc: 120, chase: 1, name: 'Rebound Kick', boom: 1 }),
  YQ: M('spin', [.08, .38, .42, .62], 6.5, { hop: 6.5, n: 2, w: 2, arc: 180, hang: 1, lg: 17, kb: 2, up: 8, rag: .9, chase: 1, name: 'Swallow Cut', boom: 1 }),
  YR: M('kguil', [.12, .34, .44, .68], 18, { air: 1, kick: 1, w: 2, hang: 1, lg: 10, kb: 3, up: -14, rag: 1.3, rr: 2.6, arc: 110, chase: 1, name: 'Star Crusher', boom: 1 }),
  YS: M('judge', [.52, .66, .95, 1.3], 18, { w: 2, lg: 4, kb: 8, up: 8, rag: 1.3, r: 1.2, name: 'World Breaker', boom: 1 }),
  YT: M('flurry', [.08, .82, .9, 1.15], 2.5, { n: 6, w: 2, arc: 180, lg: 8, kb: .5, st: .5, r: 1.2, chase: 1, name: 'Phantom Dance', boom: 1 }),
  // the parry: a short deflecting swing of its own button
  PA: M('parry', [.03, .24, .3, .44], 0, { ab: 1, still: 1, parry: 1 }),
  // answer to a parry
  RP: M('thrust', [.09, .22, .34, .56], 26, { w: 2, lg: 14, kb: 12, up: 4, rag: 1, name: 'Riposte' }),
};

// ---------- combos: where you are -> which move. Token after the string: L H K tap, l h k = button kept down, m / n = mashing L / K ----------
export const TREE = {
  '': { L: 'L1', H: 'H1', K: 'K1' },
  L: { L: 'L2', H: 'H2', K: 'SW', l: 'TH' },
  LL: { L: 'L3', H: 'UP', K: 'RH', l: 'CY' },
  LLL: { L: 'L4', H: 'LLLH', K: 'KT', m: 'FL', l: 'CY' },
  H: { H: 'H2', K: 'K3', L: 'L3' },
  K: { K: 'K2', H: 'KH', L: 'L2', k: 'KT' },
  KK: { K: 'K3', H: 'UP', L: 'L3', n: 'KM', k: 'KT' },
  SW: { H: 'KH', L: 'L3', K: 'XM' },
  FL: { m: 'FL', end: 'FLE', H: 'UP', K: 'RH' },
  KM: { n: 'KM', end: 'K3', H: 'KH' },
  CY: { l: 'CY', end: 'CYE', H: 'XO' },
  TH: { L: 'L3', H: 'XN', K: 'RH' },
  RH: { K: 'YF', L: 'YG', H: 'YH' }, LH3: { H: 'YI', K: 'YJ' }, KT: { L: 'YK', K: 'YL' }, DH: { H: 'YM', L: 'YN' }, SL: { H: 'YO', K: 'YP' }, XC: { H: 'YS' }, XE: { L: 'YT' }, guard: { L: 'YA', H: 'YB', K: 'YC' },
  L4: { H: 'XA', K: 'XB' },
  H2: { H: 'XC', K: 'XD', L: 'XE' },
  K3: { H: 'XF', K: 'XG', L: 'XH' },
  KH: { K: 'XI', H: 'XJ' },
  UP: { L: 'XK', K: 'XL' },
  DL: { L: 'L2', H: 'XR', K: 'SW', l: 'TH' },
  DK: { K: 'XS' },
  RP: { L: 'L3', H: 'XT', K: 'RH', l: 'CY' },
  air: { L: 'A1', H: 'AH', K: 'AK' }, A: { L: 'A2', H: 'AH', K: 'AK' }, AA: { L: 'A3', H: 'AH', K: 'AK' }, AAA: { L: 'XP', H: 'AH', K: 'YR' }, AK: { K: 'XQ', H: 'AH', L: 'YQ' },
  dash: { L: 'DL', H: 'DH', K: 'DK' },
};
export const NEXT = { L1: 'L', L2: 'LL', L3: 'LLL', FL: 'FL', K1: 'K', K2: 'KK', KM: 'KM', SW: 'SW', H1: 'H', CY: 'CY', TH: 'TH', DL: 'DL', A1: 'A', A2: 'AA', A3: 'AAA', RP: 'RP', L4: 'L4', H2: 'H2', K3: 'K3', KH: 'KH', UP: 'UP', DK: 'DK', AK: 'AK', XI: 'UP', XN: 'UP', XK: 'A', XL: 'A',
  RH: 'RH', LLLH: 'LH3', KT: 'KT', DH: 'DH', AH: 'SL', XC: 'XC', XE: 'XE', YA: 'L', YB: 'UP', YD: 'L', YP: 'A', YQ: 'AA' };

// Moves that have to be learned in the shop.
export const LEARN = {
  TH: { name: 'Piercing Rush', cost: 90, lvl: 1, how: 'L, then hold L', desc: 'Keep the button down after a hit to charge, let go to rush straight through everyone.' },
  SW: { name: 'Leg Sweep', cost: 120, lvl: 1, how: 'L K', desc: 'Cuts their legs away, even through a block.' },
  CY: { name: 'Cyclone', cost: 200, lvl: 2, how: 'L L, then hold L', desc: 'Spin for as long as you hold, then burst.' },
  KM: { name: 'Hundred Kicks', cost: 240, lvl: 2, how: 'K K, then mash K', desc: 'Kick faster than anyone can count.' },
  AH: { name: 'Meteor Slam', cost: 300, lvl: 3, how: 'Jump, H', desc: 'Crash down and crack the floor.' },
  KH: { name: 'Axe Kick', cost: 320, lvl: 3, how: 'K H', desc: 'Heel from above. Nails them to the ground.' },
  KT: { name: 'Tornado Kick', cost: 420, lvl: 4, how: 'L L L K, or K then hold K', desc: 'Three spinning kicks in the air.' },
  LLLH: { name: 'Whirlwind', cost: 520, lvl: 5, how: 'L L L H', desc: 'A triple spin that throws everyone away.' },
  DH: { name: 'Reaper Dash', cost: 600, lvl: 5, how: 'Dodge, H', desc: 'Cut through while dashing.' },
  XC: { name: 'Earth Splitter', cost: 180, lvl: 2, how: 'H H H, or L H H', desc: 'Hit the floor so hard that it splits open in a line ahead of you.' },
  XM: { name: 'Windmill', cost: 260, lvl: 3, how: 'L K K', desc: 'Spin on your hands and kick everyone around you. Needs Leg Sweep.' },
  XG: { name: 'Flash Kick', cost: 340, lvl: 3, how: 'K K K K, not too fast', desc: 'A backflip that kicks them high into the air.' },
  XN: { name: 'Dragon Tail', cost: 400, lvl: 4, how: 'L, hold L, then H', desc: 'Drag the weapon over the floor and swing it up. Needs Piercing Rush.' },
  XI: { name: 'Scoop Kick', cost: 440, lvl: 4, how: 'K H K', desc: 'Picks them up from the floor so the combo goes on. Needs Axe Kick.' },
  XE: { name: 'Cross Slash', cost: 560, lvl: 5, how: 'H H L, or L H L', desc: 'Two crossed cuts that fly off as a wave.' },
  XA: { name: 'Executioner', cost: 640, lvl: 6, how: 'L L L L H', desc: 'Flip after the one you just threw and nail them to the ground.' },
  XO: { name: 'Razor Ring', cost: 720, lvl: 6, how: 'L L, hold L, then H', desc: 'End the Cyclone with a ring of blades that spreads out. Needs Cyclone.' },
  XF: { name: 'Guillotine', cost: 820, lvl: 7, how: 'K K K H, or H K H', desc: 'A somersault that comes down heel first.' },
  XP: { name: 'Falling Moon', cost: 920, lvl: 7, how: 'Jump, L L L L', desc: 'Turn into a spinning saw and grind them down to the floor.' },
  XJ: { name: 'Grave Breaker', cost: 1050, lvl: 8, how: 'K H H', desc: 'Ram your weapon into the floor and rock bursts out around it. Needs Axe Kick.' },
  XH: { name: 'Shadow Cut', cost: 1250, lvl: 9, how: 'K K K L, or H K L', desc: 'Vanish and cut them from behind while they are still flying.' },
  XR: { name: 'Iaido', cost: 1500, lvl: 10, how: 'Dodge, L, H', desc: 'Draw and pass right through them. The cuts open a moment later.' },
  XT: { name: 'Judgement', cost: 2000, lvl: 12, how: 'Parry, L, H', desc: 'Call down lightning on whoever you just countered.' },
  YB: { name: 'Uprising', cost: 360, lvl: 4, how: 'hold Block, H (keep H down to follow)', desc: 'Burst out of your guard and throw everyone around you up.' },
  YE: { name: 'Counter Throw', cost: 480, lvl: 5, how: 'Parry, then K', desc: 'Grab whoever you just parried and throw them over your head.' },
  YL: { name: 'Cannon Kick', cost: 500, lvl: 5, how: 'L L L K K', desc: 'A kick so hard that the air itself flies on and hits the next one. Needs Tornado Kick.' },
  YG: { name: 'Boomerang Blade', cost: 580, lvl: 5, how: 'L L K L', desc: 'Throw your weapon. It cuts on the way out and on the way back.' },
  YD: { name: 'Thunder Clap', cost: 660, lvl: 6, how: 'Parry, then H', desc: 'Clap so loud that everyone near you is stunned.' },
  YK: { name: 'Falling Star', cost: 740, lvl: 6, how: 'L L L K L', desc: 'Dive after them, blade first. Needs Tornado Kick.' },
  YO: { name: 'Aftershock', cost: 780, lvl: 6, how: 'Jump, H, H', desc: 'Three more waves roll out of the crater. Needs Meteor Slam.' },
  YI: { name: 'Hurricane', cost: 880, lvl: 7, how: 'L L L H H', desc: 'Become a storm. You can walk while you spin. Needs Whirlwind.' },
  YM: { name: 'Fire Trail', cost: 960, lvl: 7, how: 'Dodge, H, H', desc: 'Cut back through them and leave the floor burning behind you. Needs Reaper Dash.' },
  YR: { name: 'Star Crusher', cost: 1100, lvl: 8, how: 'Jump, L L L K', desc: 'Kick them out of the sky, straight into the floor.' },
  YH: { name: 'Thunder Drop', cost: 1300, lvl: 9, how: 'L L K H', desc: 'Leap after them and land together with a bolt of lightning.' },
  YN: { name: 'Thousand Cuts', cost: 1800, lvl: 11, how: 'Dodge, H, L', desc: 'Cuts so fast that the air is full of them. Needs Reaper Dash.' },
  YS: { name: 'World Breaker', cost: 2700, lvl: 14, how: 'H H H H', desc: 'Your weapon grows into a giant blade of light. Needs Earth Splitter.' },
  YT: { name: 'Phantom Dance', cost: 3300, lvl: 16, how: 'H H L L', desc: 'Vanish, cut from five sides, and finish from above. Needs Cross Slash.' },
};
// What the combo list in the shop shows as free from the start.
export const FREE = [
  ['Finisher', 'L L L L'], ['Blade Flurry', 'L L L, then mash L'], ['Strong Hit', 'hold H, let go'], ['Skybreaker', 'L L H (keep H down to follow)'], ['Crusher', 'L H or H H'],
  ['Roundhouse', 'L L K'], ['Head Hunter', 'K K K'], ['Sky Dance', 'Jump, L L L'], ['Dash Stab', 'Dodge, L'], ['Flying Kick', 'Dodge, K'], ['Riposte', 'Parry, then L'],
  ['Breach Kick', 'H H K, or L H K'], ['Comet Kick', 'L L L L K'], ['Blade Fountain', 'L L H L'], ['Sky Splitter', 'L L H K'], ['Dragon Flight', 'Dodge, K K'], ['Sky Cyclone', 'Jump, K K'],
  ['Guard Bash', 'hold Block, L'], ['Push Kick', 'hold Block, K'], ['Drill Kick', 'L L K K'], ['Crescent Kick', 'L L L H K'], ['Rebound Kick', 'Jump, H, K'], ['Swallow Cut', 'Jump, K L'],
];

// ---------- abilities ----------
export const ABILS = {
  quake:   { name: 'Quake Stomp', cd: 9, cost: 260, lvl: 2, desc: 'Stomp and throw everyone around you into the air.' },
  wave:    { name: 'Crescent Wave', cd: 7, cost: 380, lvl: 3, desc: 'A flying slash that cuts through everyone in its way.' },
  hook:    { name: 'Chain Hook', cd: 8, cost: 450, lvl: 3, desc: 'Pull an enemy right in front of you.' },
  blink:   { name: 'Blink Strike', cd: 9, cost: 650, lvl: 4, desc: 'Vanish, appear behind your target and cut.' },
  cry:     { name: 'War Cry', cd: 18, cost: 700, lvl: 5, desc: 'Heal, push enemies away and hit harder for 6 seconds.' },
  spikes:  { name: 'Stone Spikes', cd: 10, cost: 900, lvl: 6, desc: 'A line of rock bursts out of the floor.' },
  meteor:  { name: 'Comet Drop', cd: 14, cost: 1300, lvl: 7, desc: 'Leap up high and come down burning on your target.' },
  flurry:  { name: 'Phantom Flurry', cd: 15, cost: 1800, lvl: 9, desc: 'Strike one enemy eight times from all sides.' },
  storm:   { name: 'Storm Call', cd: 18, cost: 2400, lvl: 11, desc: 'Lightning hits the three nearest enemies.' },
  fan:     { name: 'Dagger Fan', cd: 6, cost: 120, lvl: 1, desc: 'Throw seven daggers that leave bleeding wounds.' },
  fire:    { name: 'Fireball', cd: 7, cost: 200, lvl: 2, desc: 'A burning ball that explodes and sets enemies on fire.' },
  dragon:  { name: 'Rising Dragon', cd: 8, cost: 300, lvl: 3, desc: 'A flaming uppercut that takes you and your enemies into the air.' },
  wind:    { name: 'Second Wind', cd: 20, cost: 340, lvl: 3, desc: 'Heal 40% of your health over 4 seconds.' },
  dash:    { name: 'Lightning Dash', cd: 7, cost: 420, lvl: 4, desc: 'Rush straight through enemies and shock them. Nothing can hit you on the way.' },
  crush:   { name: 'Guard Crusher', cd: 9, cost: 480, lvl: 4, desc: 'One blow that breaks every block in front of you.' },
  mine:    { name: 'Blast Mine', cd: 9, cost: 540, lvl: 5, desc: 'Leave a mine on the floor that blows up under the next enemy.' },
  nova:    { name: 'Frost Nova', cd: 14, cost: 620, lvl: 5, desc: 'Freeze everyone around you for 1.5 seconds.' },
  ward:    { name: 'Barrier', cd: 18, cost: 680, lvl: 6, desc: 'A shield that swallows the next 80 damage for up to 8 seconds.' },
  lance:   { name: 'Frost Lance', cd: 8, cost: 760, lvl: 6, desc: 'A spear of ice for far targets. Slows them for 3 seconds.' },
  venom:   { name: 'Venom Cloud', cd: 13, cost: 840, lvl: 7, desc: 'A poison cloud that hangs around for 5 seconds. Blocking does not help.' },
  haste:   { name: 'Adrenaline', cd: 18, cost: 950, lvl: 7, desc: 'Run and attack a lot faster for 6 seconds.' },
  thorns:  { name: 'Thorn Skin', cd: 17, cost: 1050, lvl: 8, desc: 'For 7 seconds, everyone who hits you takes half of it back.' },
  twister: { name: 'Twister', cd: 12, cost: 1200, lvl: 8, desc: 'A whirlwind that hunts your target and throws people up.' },
  orbit:   { name: 'Blade Halo', cd: 15, cost: 1400, lvl: 9, desc: 'Five blades circle around you for 6 seconds and cut whoever comes near.' },
  drain:   { name: 'Life Drain', cd: 13, cost: 1500, lvl: 10, desc: 'Hold an enemy in place and drink their health.' },
  vanish:  { name: 'Vanish', cd: 18, cost: 1700, lvl: 10, desc: 'Turn invisible for 5 seconds. Your next hit does 80% more damage.' },
  rain:    { name: 'Blade Rain', cd: 15, cost: 2000, lvl: 12, desc: 'Sixteen swords fall from the sky onto your target.' },
  vortex:  { name: 'Black Hole', cd: 18, cost: 2600, lvl: 13, desc: 'Pulls everyone together, then blows up.' },
  ray:     { name: 'Sun Ray', cd: 19, cost: 3200, lvl: 15, desc: 'A beam of light that burns through everyone in line. Turn to aim it.' },
  bola:    { name: 'Bola Throw', cd: 8, cost: 100, lvl: 1, desc: 'Two weights on a rope. Wraps around their legs and drops them.' },
  smoke:   { name: 'Smoke Bomb', cd: 16, cost: 220, lvl: 2, desc: 'Nobody can see you while you stand in the smoke and do not attack. Lasts 6 seconds.' },
  scream:  { name: 'Sonic Scream', cd: 9, cost: 280, lvl: 3, desc: 'A wall of sound that blows away everyone in front of you.' },
  bull:    { name: 'Bull Rush', cd: 9, cost: 360, lvl: 3, desc: 'Lower your shoulder and run them into the wall.' },
  totem:   { name: 'Healing Totem', cd: 20, cost: 440, lvl: 4, desc: 'Stay close to it and heal up to 35% in 8 seconds.' },
  swap:    { name: 'Switcheroo', cd: 11, cost: 500, lvl: 4, desc: 'Trade places with an enemy and leave them dizzy.' },
  icewall: { name: 'Ice Wall', cd: 14, cost: 560, lvl: 5, desc: 'Five pillars of ice rise in front of you and block the way for 6 seconds.' },
  breath:  { name: 'Dragon Breath', cd: 12, cost: 720, lvl: 6, desc: 'Breathe fire over everyone in front of you. Turn to aim it.' },
  disc:    { name: 'Moon Disc', cd: 10, cost: 800, lvl: 6, desc: 'A spinning disc that jumps from enemy to enemy, up to six times.' },
  sentry:  { name: 'Spirit Orb', cd: 17, cost: 900, lvl: 7, desc: 'An orb flies beside you for 8 seconds and shoots whoever is closest.' },
  clones:  { name: 'Shadow Clones', cd: 13, cost: 1050, lvl: 8, desc: 'Three shadows of you run at your target and cut from three sides.' },
  arc:     { name: 'Chain Lightning', cd: 12, cost: 1150, lvl: 8, desc: 'One bolt that jumps on to everyone who stands close enough.' },
  geyser:  { name: 'Lava Geysers', cd: 14, cost: 1300, lvl: 9, desc: 'Five times, the floor bursts open right under your target.' },
  pact:    { name: 'Blood Pact', cd: 20, cost: 1450, lvl: 9, desc: 'Give up a fifth of your health. For 8 seconds you hit 35% harder and heal with every hit.' },
  field:   { name: 'Time Bubble', cd: 16, cost: 1600, lvl: 10, desc: 'For 6 seconds, everyone else inside moves and attacks in slow motion.' },
  spirits: { name: 'Spirit Swarm', cd: 14, cost: 1900, lvl: 11, desc: 'Eight wisps hunt down the enemies around you.' },
  gravity: { name: 'Gravity Crush', cd: 17, cost: 2200, lvl: 12, desc: 'Lift everyone near you into the air, then smash them down.' },
  undying: { name: 'Last Stand', cd: 26, cost: 2500, lvl: 13, desc: 'For 5 seconds nothing can knock you out.' },
  colossus:{ name: 'Sword of Giants', cd: 18, cost: 2900, lvl: 14, desc: 'A sword as tall as a house falls from the sky. Keep moving if you see the ring.' },
  shower:  { name: 'Meteor Shower', cd: 20, cost: 3800, lvl: 17, desc: 'Twelve burning rocks rain down around your target.' },
};

// Bots: health and damage compared to a player of the same level. They start weak and reach full strength at level 18.
export const BOT = { hp: l => Math.min(1, .55 + l * .025), dmg: l => Math.min(1, .4 + l * .034), skill: l => Math.min(.85, .06 + l * .04) };

// ---------- permanent upgrades ----------
export const UPS = {
  power:  { name: 'Power', max: 10, cost: 80, add: '+5% damage', k: .05 },
  vital:  { name: 'Vitality', max: 10, cost: 70, add: '+10 health', k: 10 },
  guard:  { name: 'Iron Guard', max: 6, cost: 80, add: '+15% guard', k: .15 },
  armor:  { name: 'Toughness', max: 8, cost: 100, add: '3% less damage taken', k: .03 },
  crit:   { name: 'Critical Eye', max: 8, cost: 110, add: '+4% critical chance', k: .04 },
  leech:  { name: 'Life Steal', max: 6, cost: 150, add: 'heal 2% of damage', k: .02 },
  cool:   { name: 'Focus', max: 6, cost: 130, add: '6% shorter cooldowns', k: .06 },
  parry:  { name: 'Parry Master', max: 4, cost: 140, add: 'wider parry window', k: .03 },
  step:   { name: 'Quick Feet', max: 5, cost: 120, add: '+3% speed, faster dodges', k: .03 },
  air:    { name: 'Air Step', max: 1, cost: 350, add: 'jump again in the air', k: 1 },
  greed:  { name: 'Gold Fever', max: 5, cost: 160, add: '+12% coins', k: .12 },
};
export const upCost = (k, l) => Math.round(UPS[k].cost * (1 + l * .75) / 5) * 5;

// ---------- potions: work for a while, also after death ----------
export const POTS = {
  rage:  { name: 'Berserk', cost: 60, last: 60, desc: '+25% damage', col: 0xff5040 },
  stone: { name: 'Stoneskin', cost: 60, last: 60, desc: '25% less damage taken', col: 0xc9b48a },
  swift: { name: 'Swiftness', cost: 50, last: 60, desc: '+18% speed', col: 0x7dffb0 },
  regen: { name: 'Regeneration', cost: 55, last: 60, desc: 'heal 3 per second', col: 0x8aff6a },
  luck:  { name: 'Fortune', cost: 90, last: 120, desc: 'double XP and coins', col: 0xffd24a },
};

// ---------- finishers: a whole scene after a knockout in Overdrive. R: how far the shock reaches, d: its damage in the middle ----------
export const FINS = {
  flick:    { name: 'One Finger', cost: 2500, R: 7, d: 22, desc: 'You walk up, take your time and flick them with one finger. A moment later they are gone.' },
  thousand: { name: 'Thousand Fists', cost: 3500, R: 7, d: 27, desc: 'A storm of punches from every side, then an uppercut that clears the place.' },
  knock:    { name: 'Knockback Punch', cost: 5000, R: 9.5, d: 40, desc: 'You dash far back and come in with a punch so strong that the wind turns into a sound wave. They end up in the sky.' },
  ice:      { name: 'Frozen Tomb', cost: 6000, R: 8, d: 34, fx: 'freezes', desc: 'You lock them in a block of ice, turn your back and snap your fingers.' },
  cyclone:  { name: 'Cyclone Throw', cost: 7000, R: 9, d: 40, desc: 'You grab them by the legs, spin up a whirlwind and throw them out of the arena.' },
  meteor:   { name: 'Meteor Kick', cost: 8000, R: 9, d: 46, fx: 'burns', desc: 'You kick them into the air, jump after them and come down as a burning meteor.' },
  quake:    { name: 'Earthbreaker', cost: 9000, R: 10, d: 48, desc: 'You hit the ground so hard that rock spikes run through it and throw them into the sky.' },
  thunder:  { name: 'Thunder God', cost: 11000, R: 10, d: 52, desc: 'Lightning strikes you, you cut through them six times in a blink, and then the sky answers.' },
  blade:    { name: "Heaven's Blade", cost: 13000, R: 11, d: 58, desc: 'You pull a sword of light as long as a house out of the sky and split the arena with it.' },
  hole:     { name: 'Black Hole', cost: 16000, R: 11, d: 62, desc: 'You throw a black hole. It pulls in everybody around, swallows them and bursts.' },
  nova:     { name: 'Supernova', cost: 20000, R: 15, d: 80, desc: 'You rise into the air, build a small sun over your head and drop it on them.' },
};
Object.assign(FINS, {
  homer:    { name: 'Home Run', cost: 3000, R: 7, d: 25, desc: 'You point at the sky, pull out a bat and send them exactly where you pointed.' },
  pinball:  { name: 'Pinball', cost: 4000, R: 7.5, d: 30, desc: 'You kick them around like a ball, faster and faster, then finish with a bicycle kick.' },
  iai:      { name: 'One Cut', cost: 4500, R: 8, d: 34, desc: 'One draw of the sword, too fast to see. They only notice when you put it back.' },
  driver:   { name: 'Sky Driver', cost: 6500, R: 9, d: 40, desc: 'You grab them, spin up high into the air and drive them head first into the floor.' },
  six:      { name: 'Shadow Army', cost: 9500, R: 9.5, d: 46, desc: 'Five shadow copies of you step out, and all six of you strike at once.' },
  storm:    { name: 'Sword Storm', cost: 10500, R: 10, d: 50, desc: 'Two dozen swords appear in the air around them and fall in, then one giant blade.' },
  cannon:   { name: 'Star Cannon', cost: 12000, R: 10, d: 54, desc: 'You charge a ball of light between your hands and fire it as a beam across the arena.' },
  time:     { name: 'Time Stop', cost: 14500, R: 10, d: 58, desc: 'You snap your fingers and time stands still. You hang knives all around them, then let it run again.' },
  titan:    { name: "Titan's Hand", cost: 15000, R: 11, d: 62, desc: 'A giant stone hand bursts out of the floor, grabs them, turns into a fist and smashes down.' },
  dragon:   { name: "Dragon's Wrath", cost: 18000, R: 13, d: 72, desc: 'A dragon of fire climbs out of the floor, circles the arena and crashes down on them.' },
});
export const FLIST = Object.keys(FINS).sort((a, b) => FINS[a].cost - FINS[b].cost);

export const COLORS = ['#2fb8b0', '#e0533d', '#4a7dff', '#f0a92e', '#8b5cf0', '#4fb83f', '#ee6fa8', '#d7dde2', '#3a4048', '#b98a4e'];
export const RANKS = [[3, 'Nice'], [6, 'Brutal'], [10, 'Savage'], [16, 'Vicious'], [24, 'Unreal'], [35, 'Godlike']];
