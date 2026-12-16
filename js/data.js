// All numbers of the game: weapons, moves, combos, abilities, upgrades and potions.

// ---------- weapons ----------
// style decides which animations are used. spd: attack speed, dmg / reach multipliers, guard: how well it blocks, brk: guard damage
export const WEAPONS = {
  iron:    { name: 'Iron Sword', style: 'sword', dmg: 1, spd: 1, reach: 2.5, guard: 1, brk: 1, cost: 0, lvl: 1, col: 0xbfe6ff, len: 1.0, desc: 'Balanced. A good blade to learn every combo with.' },
  katana:  { name: 'Katana', style: 'sword', dmg: 1.0, spd: 1.2, reach: 2.6, guard: .9, brk: .9, cost: 280, lvl: 2, col: 0xff5a7a, len: 1.15, fx: 'bleed', desc: 'Very fast cuts. Hits leave a bleeding wound.' },
  twins:   { name: 'Twin Fangs', style: 'dual', dmg: .86, spd: 1.38, reach: 2.2, guard: .8, brk: .8, cost: 550, lvl: 3, col: 0x7dff9a, len: .78, desc: 'Two short blades. Made for mashing and long flurries.' },
  claymore:{ name: 'Claymore', style: 'great', dmg: 1.55, spd: .8, reach: 3.2, guard: 1.3, brk: 1.8, cost: 900, lvl: 4, col: 0xffd27a, len: 1.55, armor: 1, desc: 'Huge and slow. Breaks guards, and light hits do not stop your heavy swings.' },
  scythe:  { name: 'Soul Scythe', style: 'great', dmg: 1.35, spd: .92, reach: 3.3, guard: 1, brk: 1.2, cost: 1500, lvl: 6, col: 0xb07cff, len: 1.5, leech: .12, desc: 'Wide sweeps that heal you for part of the damage.' },
  ember:   { name: 'Ember Blade', style: 'sword', dmg: 1.3, spd: 1.12, reach: 2.7, guard: 1, brk: 1.1, cost: 2300, lvl: 8, col: 0xff7a2a, len: 1.2, fx: 'burn', desc: 'Forged in the braziers. Sets enemies on fire.' },
  storm:   { name: 'Storm Glaive', style: 'great', dmg: 1.45, spd: 1.06, reach: 3.5, guard: 1.1, brk: 1.3, cost: 3400, lvl: 10, col: 0x6ab8ff, len: 1.35, fx: 'chain', desc: 'Long reach. Lightning jumps to a second enemy.' },
  fists:   { name: 'Bare Hands', style: 'fist', dmg: 1.12, spd: 1.5, reach: 1.95, guard: .85, brk: 1.3, cost: 0, lvl: 5, col: 0xffb45a, len: 0, fist: 1, desc: 'Unlocked by reaching level 5. The fastest style, and it hits harder with every level.' },
  titan:   { name: 'Titan Fists', style: 'fist', dmg: 1.5, spd: 1.5, reach: 2.1, guard: 1.1, brk: 2, cost: 4800, lvl: 12, col: 0xff4a3a, len: 0, fist: 1, fx: 'burn', desc: 'Burning fists. Strong hits shake the ground.' },
};
export const WLIST = Object.keys(WEAPONS);

// ---------- moves ----------
// t: [strike starts, strike ends, next move may start, over]; d damage; r reach multiplier; arc half angle in degrees
// st stun seconds; kb knock back; up knock up; rag: victim goes limp; lg: lunge speed; w: weight; n: number of hits inside the strike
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
  SW: { H: 'KH', L: 'L3', K: 'K3' },
  FL: { m: 'FL', end: 'FLE', H: 'UP', K: 'RH' },
  KM: { n: 'KM', end: 'K3', H: 'KH' },
  CY: { l: 'CY', end: 'CYE' },
  TH: { L: 'L3', H: 'H2', K: 'RH' },
  air: { L: 'A1', H: 'AH', K: 'AK' }, A: { L: 'A2', H: 'AH', K: 'AK' }, AA: { L: 'A3', H: 'AH', K: 'AK' }, AAA: { H: 'AH', K: 'AK' },
  dash: { L: 'DL', H: 'DH', K: 'DK' },
};
export const NEXT = { L1: 'L', L2: 'LL', L3: 'LLL', FL: 'FL', K1: 'K', K2: 'KK', KM: 'KM', SW: 'SW', H1: 'H', CY: 'CY', TH: 'TH', DL: 'L', A1: 'A', A2: 'AA', A3: 'AAA', RP: 'LL' };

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
};
// What the combo list in the shop shows as free from the start.
export const FREE = [
  ['Finisher', 'L L L L'], ['Blade Flurry', 'L L L, then mash L'], ['Strong Hit', 'hold H, let go'], ['Skybreaker', 'L L H (keep H down to follow)'], ['Crusher', 'L H or H H'],
  ['Roundhouse', 'L L K'], ['Head Hunter', 'K K K'], ['Sky Dance', 'Jump, L L L'], ['Dash Stab', 'Dodge, L'], ['Flying Kick', 'Dodge, K'], ['Riposte', 'Parry, then L'],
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
  leech:  { name: 'Bloodthirst', max: 6, cost: 150, add: 'heal 2% of damage', k: .02 },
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
export const COLORS = ['#2fb8b0', '#e0533d', '#4a7dff', '#f0a92e', '#8b5cf0', '#4fb83f', '#ee6fa8', '#d7dde2', '#3a4048', '#b98a4e'];
export const RANKS = [[3, 'Nice'], [6, 'Brutal'], [10, 'Savage'], [16, 'Vicious'], [24, 'Unreal'], [35, 'Godlike']];
