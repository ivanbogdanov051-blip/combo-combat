// Computer fighters. They press the same buttons as a player, so they can do exactly what you can do.
import { G, V, rand, pick, clamp, angDiff } from './core.js';
import { WEAPONS, WLIST, ABILS, COLORS, LEARN, BOT, FINS, FLIST } from './data.js';
import { randomWear } from './wardrobe.js';

const NAMES = ['Brakk', 'Vexa', 'Ironjaw', 'Nyx', 'Kessel', 'Mako', 'Rook', 'Sable', 'Grit', 'Ozzo', 'Talon', 'Hexa', 'Dune', 'Crag', 'Pyra', 'Zuko', 'Bolt', 'Wren', 'Goro', 'Lynx'];
// combos as button lists: L H K taps, * keep the button down, m n mash, j jump, d dodge forward, > wait for the launch
const COMBOS = [[1, 'LLLL'], [1, 'LLH'], [1, 'LLK'], [1, 'LH'], [1, 'KKK'], [1, 'LK'], [2, 'LLLmmmmmmmm'], [2, 'H*'], [2, 'LLHjLLL'], [3, 'LL*'], [3, 'KKnnnnnn'], [3, 'L*L'], [3, 'KH'], [4, 'LKH'], [4, 'LLLK'], [4, 'LLLH'], [4, 'LLLmmmmmH'], [5, 'K*'], [5, 'LLHjLLLH'], [5, 'HK'], [5, 'HLLmmmmm'],
  [2, 'HHK'], [2, 'LHH'], [2, 'LLHL'], [2, 'LLLLK'], [3, 'LKK'], [3, 'KKKK'], [3, 'LLHK'], [3, 'jKK'], [4, 'L*H'], [4, 'KHK'], [5, 'HHL'], [5, 'LLLLH'], [5, 'LL*H'], [5, 'KKKH'], [5, 'LLHjLLLL'], [6, 'KHH'], [6, 'HKL'], [6, 'L*HLLL'],
  [1, 'LLKK'], [2, 'LLLHK'], [2, 'jHK'], [2, 'jKL'], [2, 'dK'], [3, 'LLKL'], [3, 'LLLKK'], [3, 'LLLKL'], [3, 'jHH'], [4, 'LLLHH'], [4, 'dHH'], [4, 'LLHjLLLK'], [4, 'dLH'], [5, 'LLKH'], [5, 'dHL'], [6, 'HHHH'], [7, 'HHLL']];
let n = 0;
const B = G.bots = {};
// The level of a bot decides everything: health and damage (see BOT in data.js), how well it reacts, its weapon, combos and abilities.
const gear = lvl => {
  const moves = {}; for (const k in LEARN) moves[k] = LEARN[k].lvl < lvl; const ab = Object.keys(ABILS).filter(k => ABILS[k].lvl < lvl).sort(() => Math.random() - .5);
  return { lvl, wear: randomWear(lvl), weapon: pick(WLIST.filter(w => WEAPONS[w].lvl <= lvl)), moves, fin: lvl > 7 && Math.random() < .5 ? pick(FLIST.filter(k => FINS[k].cost <= 1500 + lvl * 700)) : null, equip: ab.slice(0, lvl < 4 ? 0 : clamp(Math.floor(lvl / 4), 1, 5)), ups: { power: clamp(Math.round((lvl - 5) * .4), 0, 8), vital: clamp(Math.round((lvl - 4) * .5), 0, 10), step: lvl > 8 ? 2 : 0, air: 0 } };
};
const newLevel = () => Math.max(1, Math.round(G.save.lvl + rand(-3.4, 1.4))), skill = lvl => clamp(BOT.skill(lvl) + rand(-.03, .05), .05, .88);
B.make = () => {
  const used = new Set([...G.fighters.values()].map(f => f.name)), name = pick(NAMES.filter(x => !used.has(x))) || 'Grunt', cols = COLORS.filter(c => c !== G.save.color), lvl = newLevel();
  const f = G.game.add({ id: `${G.net.id}#${n++}`, owner: G.net.id, kind: 'bot', sim: true, name, color: pick(cols), pos: G.arena.spawn(), ...gear(lvl) });
  f.ai = { skill: skill(lvl), t: 0, seq: [], side: pick([1, -1]), mood: rand(.6, 1.3), next: 0 }; f.hp = f.maxHp; return f;
};
// when you have left them behind, they come back from a defeat with a new level and better gear
B.grow = f => { if (f.lvl >= G.save.lvl - 3) return; const g = gear(newLevel()); Object.assign(f, g); f.setWear(g.wear); f.setWeapon(g.weapon); f.ai.skill = skill(g.lvl); f.cds = {}; f.refit(); f.drawTag(); G.net.info(); };
B.manage = dt => {                                          // keeps the arena filled with the number of fighters set in the options
  B.t = (B.t || 0) + dt; if (B.t < .8) return; B.t = 0; if (!G.owner) return; let people = 0; const bots = []; for (const f of G.fighters.values()) f.kind === 'bot' ? f.sim && bots.push(f) : people++; const want = clamp(G.save.set.bots + 1 - Math.max(1, people), 0, 8);
  if (bots.length < want) { B.make(); G.net.info(); } else if (bots.length > want) { const f = bots.find(q => q.dead) || bots.at(-1); G.net.cast({ k: 'gone', i: f.id }); G.game.remove(f); }
};
const say = (f, list, p, wait = 900) => { if (!G.save.set.chat || Math.random() > p) return; setTimeout(() => { if (G.fighters.get(f.id) !== f) return; const t = pick(list); G.net.cast({ k: 'ch', i: f.id, t }); G.ui.heard(f, f.name, t); }, wait + rand(1200)); };
// a word after a knockout, an answer to a hello, a wave back
B.talk = (t, f) => { if (f?.ai) say(f, ['gg', 'Too slow', 'Next one', 'That was fun', 'Back to the wall with you', 'Nice try'], .12); else if (t.ai) say(t, ['Ouch', 'Good one', 'Rematch', 'How did you do that?', 'I was not ready', 'Well played'], f === G.me ? .2 : .06, 500); };
const near = (p, R) => [...G.fighters.values()].filter(f => f.ai && !f.dead && f.pos.distanceTo(p.pos) < R).sort((a, b) => a.pos.distanceTo(p.pos) - b.pos.distanceTo(p.pos));
B.hear = (p, text) => { const f = near(p, 40)[0]; if (!f) return; if (/\b(hi|hey|hello|yo|hola|hallo)\b/i.test(text)) { say(f, ['Hi', 'Hello', 'Hey there', 'Hi. Now fight'], .9, 600); } else if (/\b(gg|wp)\b/i.test(text)) say(f, ['gg', 'gg wp'], .8, 500); else if (/\?\s*$/.test(text)) say(f, ['No idea', 'Maybe', 'Win, then I will tell you'], .4, 800); };
B.greet = (p, id) => { for (const f of near(p, 11).slice(0, 3)) if (Math.random() < .6) setTimeout(() => { if (G.fighters.get(f.id) === f && f.st === 'free' && G.time - f.lastHurt > 1.5 && G.emote(f, Math.random() < .75 ? id : 'wave')) { f.ai.calm = G.time + rand(2.5, 5); f.ai.seq = []; } }, rand(500, 1300)); };
B.step = (f, dt) => {
  const A = f.ai, I = f.inp, t = G.time; if (f.dead) return; if (f.st === 'emo') { Object.assign(I, { x: 0, z: 0, L: false, H: false, K: false, block: false, jump: false, dodge: false, parry: false, ab: -1 }); if (t > (A.calm || 0)) f.go('free'); return; } I.dodge = false; I.jump = false; I.parry = false; I.ab = -1; if (!A.hold) { I.L = I.H = I.K = false; } else if ((A.hold -= dt) <= 0) { A.hold = 0; I.L = I.H = I.K = false; }
  if (f.body.rag) { A.seq = []; if (f.ragAge > .7 && Math.random() < A.skill * .05) I.jump = true; I.x = I.z = 0; return; } if (f.st === 'stun') { A.seq = []; if (f.stam >= 2 && Math.random() < A.skill * .012) I.dodge = true; return; }
  // whom to fight: somebody near, rather not one who is already busy with two others
  if (t > A.next || !A.foe || A.foe.dead || A.foe.gone || A.foe.hid) { A.next = t + rand(1, 2.4); let bs = 1e9; A.foe = null; for (const q of G.fighters.values()) { if (q === f || q.dead || q.gone || q.hid || (q === G.me && (!G.playing || q.shop))) continue; let s = f.pos.distanceTo(q.pos) + rand(6) - (q.id === f.lastBy && t - f.lastHurt < 5 ? 7 : 0) + (q.hp / q.maxHp) * 4, busy = 0; for (const o of G.fighters.values()) if (o !== f && o.ai?.foe === q) busy++; s += busy * 5; if (s < bs) { bs = s; A.foe = q; } } }
  const run = G.finish.danger(f); if (run) { A.seq = []; I.block = false; I.x = run.x; I.z = run.z; return; }
  const e = A.foe; if (!e) { I.x = I.z = 0; I.block = false; return; } const dx = e.pos.x - f.pos.x, dz = e.pos.z - f.pos.z, d = Math.hypot(dx, dz) || 1, nx = dx / d, nz = dz / d, down = !!e.body.rag?.down, reach = f.W.reach + .7;
  // defence: look at who is swinging at me
  A.t -= dt; if (A.guard > 0) { A.guard -= dt; I.block = A.guard > 0; I.x = I.z = 0; if (I.block) { if (f.block && d < reach && A.guard < .25 && Math.random() < A.skill * .09) { I[pick(['L', 'L', 'K', 'H'])] = true; A.hold = .03; } return; } }
  for (const q of G.fighters.values()) if (q !== f && q.st === 'atk' && q.mv && !q.dead && q.mt < q.T[0] && A.seen !== q.id + q.n && q.pos.distanceTo(f.pos) < 4 && Math.abs(angDiff(q.yaw, Math.atan2(f.pos.x - q.pos.x, f.pos.z - q.pos.z))) < 1) { A.seen = q.id + q.n; const r = Math.random(); if (f.st === 'free' || f.mt > f.T[1]) { if (r < A.skill * .34) { const late = Math.random() < A.skill * .4; A.seq = []; if (late) { A.parry = t + Math.max(0, q.T[0] - q.mt - rand(.02, .16)); } else if (!q.mv.kick) { A.guard = rand(.35, .8); I.block = true; return; } } else if (r < A.skill * .55 && f.stam >= 1) { A.seq = []; const s = pick([1, -1]); I.x = -nx * .5 + nz * s; I.z = -nz * .5 - nx * s; I.dodge = true; return; } } }
  if (A.parry && t >= A.parry) { A.parry = 0; I.parry = true; return; }
  if (f.ripT > t && !A.seq.length && d < reach + 1 && Math.random() < .2) A.seq = [pick(['L', 'L', 'H', 'K'])];
  if (f.rage >= 100 && d < 8 && Math.random() < .02) { I.od = true; } else I.od = false; if (f.equip.length && d < 11 && d > 1.5 && f.st === 'free' && Math.random() < .002 + A.skill * .008) { I.ab = Math.random() * f.equip.length | 0; return; }
  // attack: work through the buttons of a combo
  if (A.seq.length) {
    I.x = nx; I.z = nz; if (d > reach + 2.4 && f.st === 'free') { A.seq = []; return; } const k = A.seq[0], now = f.st !== 'atk' || f.mt > f.T[2] - .1; if (t < (A.wait || 0)) return; const press = (b, keep) => { I[b] = true; A.hold = keep || .03; A.seq.shift(); };
    if (k === 'j') { if (now) { if (f.grounded) I.jump = true; A.seq.shift(); } } else if (k === 'd') { if (f.st === 'free') { if (f.stam >= 1) { I.dodge = true; A.seq.shift(); A.wait = t + .12; } else A.seq = []; } } else if (k === 'm' || k === 'n') { press(k === 'm' ? 'L' : 'K'); A.wait = t + .13; } else if (now && t - (A.last || 0) > .1) { const keep = A.seq[1] === '*'; press(k, keep ? rand(.75, 1.15) : 0); if (keep) A.seq.shift(); A.last = t; A.wait = t + .09 + (1 - A.skill) * rand(.12); }
    return;
  }
  const weak = f.hp / f.maxHp < .22 && A.mood < .95 && e.hp > f.hp; if (A.t <= 0) { A.t = rand(.5, 1.6); if (Math.random() < .35) A.side *= -1; A.keep = Math.random() < .3 - A.skill * .2; } let want = weak ? 12 : down ? 3 : A.keep ? 4.4 : 0, mx = 0, mz = 0;
  if (d > want + .6) { mx = nx; mz = nz; } else if (d < want - .6) { mx = -nx; mz = -nz; } if (want || d < 5) { mx += nz * A.side * .55; mz -= nx * A.side * .55; }
  for (const c of G.arena.cols) { const cx = c.x - f.pos.x, cz = c.z - f.pos.z, q = Math.hypot(cx, cz); if (q < c.r + 2.2 && cx * mx + cz * mz > 0) { mx -= cx / q * 1.2 - cz / q * A.side * .8; mz -= cz / q * 1.2 + cx / q * A.side * .8; } } const l = Math.hypot(mx, mz) || 1, sp = d > 7 ? 1 : want ? .55 : .85; I.x = mx / l * sp; I.z = mz / l * sp; I.block = false;
  if (d > 9 && f.stam >= 2 && Math.random() < .006) I.dodge = true; if (down || weak && d > 3) return;
  if (d < reach + 1.1 && t > (A.cool || 0) && (f.st === 'free')) { const lv = f.lvl, l2 = COMBOS.filter(c => c[0] <= 1 + lv * .4 && !(e.block && !/K/.test(c[1]) && Math.random() < A.skill)); A.seq = [...pick(l2.length ? l2 : COMBOS.slice(0, 4))[1]]; A.cool = t + rand(.4, 1.6) * (1.9 - A.skill * 1.5) * A.mood; A.wait = 0; }
};
