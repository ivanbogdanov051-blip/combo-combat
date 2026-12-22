// The demo for the IU Arena video: the trailer is drawn frame by frame on the game's own engine, with its own fighters,
// moves, abilities, Overdrive and finisher. It exists only when globalThis.IUArenaRecording === true was set before the
// game started (see seed.js). It is never in a menu. Fixed seed, scripted buttons for every fighter and a fixed step of
// 1/30 s: no network, no saving, no rewards, no clock and no requestAnimationFrame. IU-VIDEO.md describes every scene.
import { G, V } from './core.js';
import { DEMO, reseed } from './seed.js';
import { LEARN } from './data.js';

const FPS = 30, W = 1280, H = 720, DT = 1 / FPS;
// what the hero of the video plays with: a strong fighter with gear from the shop. Only in memory, never saved
export const DEMO_SAVE = {
  name: 'Hero', color: '#2fb8b0', lvl: 24, xp: 0, coins: 0, weapon: 'dawn', owned: ['iron', 'dawn', 'hammer', 'axe', 'katana'], kills: 0, deaths: 0,
  ups: { power: 4, vital: 4 }, moves: Object.fromEntries(Object.keys(LEARN).map(k => [k, true])), abils: { nova: true, rain: true, gravity: true, dash: true, ray: true }, equip: ['nova', 'rain', 'gravity', 'dash', 'ray'],
  fins: { nova: true }, fin: 'nova', looks: {}, wear: {},
  set: { quality: 'high', vol: 0, music: false, sens: 1, shake: true, bots: 0, view: 'third', chat: false },
};

// ---------- helpers for the scripts ----------
const on = (t, a, b = a + .1) => t >= a && t < b;                           // a button held from a to b seconds
const toward = (f, q) => Math.atan2(q.pos.x - f.pos.x, q.pos.z - f.pos.z);
let foes = [], n = 0, down = {}, shot = null;
// x to the right of the hero and z ahead of it, in metres
const at = (x, z) => { const m = G.me, s = Math.sin(m.yaw), c = Math.cos(m.yaw); return V(m.pos.x + s * z - c * x, 0, m.pos.z + c * z + s * x); };
const foe = (x, z, o = {}) => {
  const f = G.game.add({ id: 'demo#' + n++, owner: G.net.id, kind: 'bot', sim: true, name: o.name || 'Grunt', color: o.color || '#d0563f', lvl: o.lvl || 12, weapon: o.weapon || 'iron', moves: {}, equip: [], ups: {}, wear: {}, pos: at(x, z) });
  f.hp = f.maxHp; f.yaw = toward(f, G.me); f.undieT = o.mortal ? 0 : 1e9; f.ai = o.ai ? { skill: o.ai, t: 0, seq: [], side: 1, mood: 1, next: 0 } : null; f.inp = {}; foes.push(f); return f;
};
// a fighter without a brain stands and looks at the hero, and presses what its script says
const puppet = (f, keys = {}, walk = 0) => { if (f.ai || f.dead) return; const d = f.pos.distanceTo(G.me.pos), go = walk && d > 1.9 ? walk / d : 0; Object.assign(f.inp, { x: (G.me.pos.x - f.pos.x) * go, z: (G.me.pos.z - f.pos.z) * go, L: false, H: false, K: false, block: false, parry: false, jump: false, dodge: false, ab: -1 }, keys); if (f.st === 'free' && !f.body.rag) f.yaw = f.dyaw = toward(f, G.me); };
const press = keys => { for (const k of ['up', 'down', 'left', 'right', 'L', 'H', 'K', 'block', 'parry', 'jump', 'dodge', 'od']) { const v = !!keys[k]; if (v !== !!down[k]) { G.player.press(k, v); down[k] = v; } } };
// cameras of the video: the game's own one (cam), or a crane that circles the action
const crane = (t, c, a0, a1, r0, r1, y0, y1, len) => { const k = Math.min(1, t / len), e = k * k * (3 - 2 * k), a = a0 + (a1 - a0) * e, r = r0 + (r1 - r0) * e, p = G.me.pos, R = G.render.camera; R.position.set(p.x + Math.sin(a) * r, p.y + y0 + (y1 - y0) * e, p.z + Math.cos(a) * r); R.lookAt(p.x + c.x, p.y + c.y, p.z + c.z); G.render.fov = 55; };

// ---------- the scenes, in the order of the video ----------
// tag, act, beats, action and cues are what IU Arena reads. setup and play are the script of each scene
const SCENES = [
  {
    tag: 'meteor-slam', act: 0, beats: 4, action: 'In Overdrive the hero jumps and slams down into three fighters', cues: [[1, 'lift'], [2, 'hit']],
    setup() { const m = G.me; m.odT = G.time + 9; foe(-1.2, 2.3, { name: 'Ruby', weapon: 'axe' }); foe(.1, 1.7, { name: 'Moss', color: '#7a9a3a' }); foe(1.3, 2.5, { name: 'Plum', color: '#8a5ac8', weapon: 'katana' }); G.lock = foes[1]; Object.assign(G.cam, { dist: 4.6, pitch: .08 }); },
    play(t) { press({ jump: on(t, .45, .6), H: on(t, .7, .82) }); foes.forEach(f => puppet(f)); },
  },
  {
    tag: 'combo', act: 1, beats: 8, action: 'Light, light, light, heavy: Whirlwind. Then light, light and hold: Cyclone', cues: [[1, 'blade'], [3, 'hit'], [5, 'blade'], [6, 'hit']],
    setup() { foe(0, 2.6, { name: 'Flint', color: '#c8a03a', weapon: 'mace' }); G.lock = foes[0]; Object.assign(G.cam, { dist: 3.8, pitch: .2 }); },
    play(t) { press({ up: on(t, 0, .25), L: on(t, .3) || on(t, .62) || on(t, .94) || on(t, 2.2) || on(t, 2.52) || on(t, 2.84, 3.7), H: on(t, 1.26) }); puppet(foes[0], { block: on(t, 1.8, 2.1) }); },
  },
  {
    tag: 'parry', act: 1, beats: 8, action: 'A hammer swing is parried right before it lands, then a counter throw and a Tornado Kick', cues: [[1, 'block'], [3, 'hit'], [5, 'blade'], [7, 'hit']],
    setup() { foe(0, 2.2, { name: 'Brick', color: '#b9543a', weapon: 'hammer', lvl: 16 }); G.lock = foes[0]; Object.assign(G.cam, { dist: 3.6, pitch: .18 }); },
    play(t) { press(t < 2.2 ? { parry: on(t, PARRY), K: on(t, PARRY + .22) } : { L: on(t, 2.3) || on(t, 2.6) || on(t, 2.9), K: on(t, 3.2) }); puppet(foes[0], { H: on(t, .35, .5) }); },
  },
  {
    tag: 'surrounded', act: 2, beats: 6, action: 'Four fighters close in. Frost Nova freezes them, Blade Rain falls on them', cues: [[2, 'ring'], [4, 'blade'], [5, 'hit']],
    setup() { [0, 1.6, 3.2, 4.8].forEach((a, i) => foe(Math.sin(a) * 4.2, Math.cos(a) * 4.2, { name: ['Ash', 'Fern', 'Opal', 'Rook'][i], color: ['#d0563f', '#4f9a52', '#8a5ac8', '#c8a03a'][i], weapon: ['axe', 'spear', 'katana', 'mace'][i] })); G.lock = foes[0]; },
    play(t) { press({}); if (on(t, 1.05)) G.player.ability(0); if (on(t, 2.3)) G.player.ability(1); foes.forEach((f, i) => puppet(f, { L: on(t, .75 + i * .08) }, t < 1 ? .85 : 0)); },
    camera(t) { crane(t, V(0, 1, 0), 2.2, 3.4, 10, 7.5, 6.5, 4.2, 4); },
  },
  {
    tag: 'reaper-dash', act: 2, beats: 6, action: 'A dodge through an axe swing, Reaper Dash, then a jump and Star Crusher', cues: [[1, 'skid'], [2, 'blade'], [3, 'jump'], [5, 'hit']],
    setup() { foe(.5, 2.8, { name: 'Gale', color: '#3a7ac8', weapon: 'axe', lvl: 14 }); G.lock = foes[0]; Object.assign(G.cam, { dist: 4.2, pitch: .16 }); },
    play(t) { press({ left: on(t, .45, .7), dodge: on(t, .5), H: on(t, .75), jump: on(t, 1.6, 1.75), L: on(t, 1.8) || on(t, 2) || on(t, 2.2), K: on(t, 2.4) }); puppet(foes[0], { L: on(t, .25) }); },
  },
  {
    tag: 'overdrive', act: 2, beats: 8, action: 'Full rage: Overdrive bursts out, then four heavy swings, World Breaker', cues: [[1, 'boost'], [3, 'hit'], [5, 'hit']],
    setup() { G.me.rage = 100; foe(-.7, 2.4, { name: 'Iris', color: '#c84a8a', weapon: 'rapier' }); foe(1.2, 3, { name: 'Bolt', color: '#3a9ac8', weapon: 'spear' }); G.lock = foes[0]; Object.assign(G.cam, { dist: 5, pitch: .14 }); },
    play(t) { press({ od: on(t, .4), H: on(t, 1.5) || on(t, 1.85) || on(t, 2.2) || on(t, 2.55) }); foes.forEach(f => puppet(f)); if (t < 1.4) G.cam.dist = 5 - t * .8; },
  },
  {
    tag: 'finisher', act: 3, beats: 12, action: 'A knockout in Overdrive starts the finisher Supernova: a small sun falls on the arena', cues: [[1, 'hit'], [2, 'switch'], [4, 'lift'], [9, 'finish']],
    setup() { const m = G.me; m.odT = G.time + 9; const f = foe(0, 2.3, { name: 'Brick', color: '#b9543a', weapon: 'hammer', mortal: true }); f.hp = 3; foe(-4.6, 1.2, { name: 'Ash', weapon: 'axe' }); foe(4.6, 1.6, { name: 'Fern', color: '#4f9a52', weapon: 'spear' }); G.lock = f; Object.assign(G.cam, { dist: 4, pitch: .18 }); },
    play(t) { press({ L: on(t, .3) }); foes.forEach(f => puppet(f)); },
  },
  {
    tag: 'victory', act: 3, beats: 4, action: 'The hero dances while the crowd cheers', cues: [[0, 'ring'], [3, 'finish']],
    setup() { G.arena.thrill(.9); },
    play(t) { press({}); if (on(t, 0, .05)) G.emote(G.me, 'disco'); },
    camera(t) { crane(t, V(0, 1.1, 0), Math.PI - .5, Math.PI + .35, 4.6, 3.6, 1.6, 1.3, 2); },
  },
];
const PARRY = .56;     // when the hammer of scene 3 is about to land (measured once, the same every run)
const where = [[0, 7, Math.PI], [6, -4, -2], [-5, 5, 2.4], [0, 8, Math.PI], [-6, -3, 1.1], [3, 6, 2.7], [0, 7, Math.PI], [0, 7, Math.PI]];

// ---------- running it ----------
let ready, cur = -1, next = 0, out = null;
const start = i => {
  reseed(7001 + i * 101); cur = i; next = 0; down = {}; G.player.reset();
  for (const f of [...G.fighters.values()]) { G.finish.drop(f); if (f !== G.me) { f.free(); G.fighters.delete(f.id); } } foes = [];
  G.clearTasks(); G.finish.rest?.(); G.game.calm(); G.lock = G.killer = G.leader = null; G.heat = 0;
  const m = G.me, [x, z, yaw] = where[i]; G.game.revive(m, x, z); Object.assign(m, { inv: 0, rage: 0, odT: 0, cds: {}, streak: 0, stam: 2 }); m.yaw = m.dyaw = yaw;
  Object.assign(G.cam, { yaw, pitch: .2, dist: 3.5, d: 3.5, side: .62, fp: 0 });
  for (let k = 0; k < 150; k++) G.fx.frame(DT);          // the sparks and smoke of the shot before die out, the braziers keep burning
  SCENES[i].setup(); G.player.camera(10); G.render.calm();          // the camera starts where the shot wants it
};
const step = () => { const S = SCENES[cur], t = next / FPS; G.game.tick(DT, { input: () => S.play(t), camera: () => S.camera?.(t) }); next++; };

export const startDemo = () => {
  G.render.fixed = { w: W, h: H }; G.render.resize(); G.game.play(); ready?.();
};
if (DEMO) {
  const loaded = new Promise(r => { ready = r; });
  out = document.createElement('canvas'); out.width = W; out.height = H; const ctx = out.getContext('2d', { alpha: false });
  globalThis.IUArenaDemo = {
    bpm: 120,
    music: 'Epic arena theme, 120 BPM: taiko drums and claps, low brass, a driving synth bass and rising strings; a big hit and a held chord at the finisher',
    scenes: SCENES.map(({ tag, act, beats, action, cues }) => ({ tag, act, beats, action, cues })),
    // one frame of one scene, 1280 x 720 and opaque. Frames are meant to come in order; a jump back starts the scene again
    async draw(sceneIndex, frameIndex) {
      await loaded; const i = sceneIndex | 0, f = frameIndex | 0; if (!SCENES[i] || f < 0) throw new RangeError('No such scene or frame');
      if (i !== cur || f < next) start(i); while (next <= f) step();
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); ctx.drawImage(G.render.r.domElement, 0, 0, W, H); return out;
    },
  };
}
