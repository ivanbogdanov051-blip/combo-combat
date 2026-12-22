// Rules around the fight: coming and going, rewards, levels, slow motion and the frame loop.
import * as THREE from '../lib/three.js';
import { G, V, clamp, lerp, rand, pick, xpNeed } from './core.js';
import { IU } from './env.js';
import { MOVES, WEAPONS, RANKS, ABILS, LEARN, POTS } from './data.js';
import { Fighter } from './fighter.js';
import { PER, MAXF, bodyMesh, glowPatch } from './rig.js';

const g = G.game = { feedN: 0 }, sv = G.save, a = V();
let slowT = 0, slowTo = 1, scale = 1;
g.calm = () => { slowT = 0; scale = slowTo = 1; };
G.slowmo = (to, dur) => { if (G.net.links.size) dur *= .5; slowTo = to; slowT = dur; };

g.init = () => {
  G.bodies = bodyMesh(PER * MAXF, glowPatch(new THREE.MeshStandardMaterial({ roughness: .46, metalness: .05, defines: { STANDARD: '', USE_SOFTFIRE: '' } })), true); G.render.scene.add(G.bodies); G.looks.init();
  const cg = new THREE.ConeGeometry(.55, 2.6, 5, 3).toNonIndexed(), p = cg.attributes.position; for (let i = 0; i < p.count; i++) { const h = Math.sin(p.getX(i) * 9 + p.getY(i) * 5) * .07; p.setX(i, p.getX(i) + h); p.setZ(i, p.getZ(i) - h); } cg.computeVertexNormals(); const mat = new THREE.MeshStandardMaterial({ color: 0x5c636e, roughness: .8, emissive: 0x5a1c04 }), pool = Array.from({ length: 18 }, () => { const m = new THREE.Mesh(cg, mat); m.visible = false; m.castShadow = true; G.render.scene.add(m); return { m, t: 9 }; }); let n = 0;
  G.spike = (q, yaw, s) => { const k = pool[n++ % pool.length]; k.t = 0; k.p = q.clone(); k.s = s; k.m.visible = true; k.m.rotation.set(.35, yaw, rand(-.25, .25), 'YXZ'); }; g.spikes = dt => { for (const k of pool) if (k.m.visible) { k.t += dt; const h = k.t < .1 ? k.t / .1 : k.t > 1.3 ? 1 - (k.t - 1.3) / .4 : 1; if (h <= 0) { k.m.visible = false; continue; } k.m.scale.setScalar(k.s); k.m.position.set(k.p.x, k.p.y - 1.5 + h * 2.4, k.p.z); } };
};
g.add = o => { const f = new Fighter({ ...o, dyaw: 0 }); f.pos.y = Math.max(f.pos.y, G.arena.floor(f.pos.x, f.pos.z)); f.netP.copy(f.pos); G.fighters.set(f.id, f); return f; };
g.remove = f => { if (f === G.me) return; f.mid(a); if (!f.gone) G.fx.magic(a, 20, f.color, .6, 2); f.free(); G.fighters.delete(f.id); if (G.lock === f) G.lock = null; };
g.join = () => { G.me = g.add({ id: G.net.id, owner: G.net.id, kind: 'me', sim: true, name: sv.name, color: sv.color, wear: { ...sv.wear }, lvl: sv.lvl, weapon: sv.weapon, ups: sv.ups, moves: sv.moves, equip: sv.equip, fin: sv.fin, pos: G.arena.spawn() }); G.me.yaw = Math.atan2(-G.me.pos.x, -G.me.pos.z); G.cam.yaw = G.me.yaw; G.me.inv = G.time + 2; };
g.play = () => { if (G.playing) return; G.audioStart(); if (!IU) sv.name = (document.getElementById('name').value || sv.name).trim().slice(0, 16) || 'Fighter'; G.store(); G.playing = true; if (!G.me) g.join(); document.body.classList.add('playing'); G.ui.close(); G.ui.refresh(); G.player.grab(); G.sfx('cheer', null, 1); G.arena.thrill(.7); G.net.info(); if (G.mobile && !IU) { const d = document.documentElement; d.requestFullscreen?.({ navigationUI: 'hide' }).then(() => screen.orientation?.lock?.('landscape').catch(() => {})).catch(() => {}); } G.ui.tips(); };
g.revive = (f, x, z) => { G.finish.drop(f); f.body.rag = null; f.body.blend = 0; f.body.fl.fill(0); Object.assign(f, { dead: false, gone: false, dissolve: 0, hp: f.maxHp, guard: f.maxGuard, stam: 2, jug: 0, str: '', combo: 0, dots: {}, streak: 0, inv: G.time + 1.6, netRag: false, charge: 0, hs: 0, fade: 0, key: '', parryT: -9, parryCd: 0, thrownT: 0 }); f.go('free'); f.pos.set(x, G.arena.floor(x, z), z); f.netP.copy(f.pos); f.netV.set(0, 0, 0); f.vel.set(0, 0, 0); f.yaw = f.dyaw = Math.atan2(-x, -z); if (f.ai) f.ai.seq = []; f.mid(a); G.fx.wave('beam', f.pos, 1, .6, f.color); G.fx.ring(f.pos, 3, f.color, .5); G.fx.magic(a, 26, f.color, .8, 3); G.sfx('blink', a, .4); f.drawTag(); };
const respawn = f => { if (f.ai) G.bots.grow(f); const p = G.arena.spawn(); g.revive(f, p.x, p.z); G.net.cast({ k: 'b', i: f.id, x: p.x, z: p.z }); if (f === G.me) { G.cam.yaw = f.yaw; G.killer = null; G.ui.dead(null); } };

// ---------- rewards ----------
const mult = () => (1 + G.me.up('greed')) * (G.me.has('luck') ? 2 : 1);
g.gain = (xp, coins) => { if (!G.me || G.demo) return; if (coins) sv.coins += Math.round(coins * mult()); if (xp) { sv.xp += Math.round(xp * (G.me.has('luck') ? 2 : 1)); while (sv.xp >= xpNeed(sv.lvl)) { sv.xp -= xpNeed(sv.lvl); sv.lvl++; levelUp(); } } G.store(); G.ui.refresh(); };
function levelUp() {
  const f = G.me, c = 60 + sv.lvl * 20; sv.coins += c; f.lvl = sv.lvl; f.refit(); if (!f.dead) f.hp = f.maxHp; f.drawTag(); f.mid(a); G.fx.wave('beam', f.pos, 1.6, .9, 0xffd060); G.fx.ring(f.pos, 6, 0xffd060, .7); G.fx.magic(a, 50, 0xffd060, 1, 3.5); G.sfx('level'); G.ui.call('LEVEL ' + sv.lvl, 'gold'); G.ui.toast(`Level ${sv.lvl}: +${c} coins, +3 health`, 'good'); if (sv.lvl >= 5 && !sv.owned.includes('fists')) { sv.owned.push('fists'); G.ui.toast('You can now fight with your bare hands. Equip them in the shop', 'good', 6); }
  const news = [...Object.values(WEAPONS), ...Object.values(ABILS), ...Object.values(LEARN)].filter(x => x.lvl === sv.lvl && x.cost).map(x => x.name); if (news.length) G.ui.toast('New in the shop: ' + news.slice(0, 4).join(', ') + (news.length > 4 ? ` and ${news.length - 4} more` : ''), '', 5); G.net.info();
}
g.combo = (n, r, m) => {
  G.heat = Math.min(1, G.heat + .07); if (r.ch > .9) g.style('Full charge', 2); if (n > sv.bestCombo) sv.bestCombo = n; G.ui.combo(n); const k = RANKS.find(x => x[0] === n); if (k) { const c = Math.round(n * .8); g.gain(0, c); G.ui.rank(k[1], c); G.sfx('rank', null, .6, 1 + RANKS.indexOf(k) * .12); G.arena.thrill(.12 + n * .008); }
};
g.style = (t, c) => { g.gain(0, c); G.ui.bonus(t, Math.round(c * mult())); };
g.hurt = () => { G.heat = Math.min(1, G.heat + .06); };
g.onDeath = (t, f, m, lost) => {
  const how = m.how === 'WALL' ? 'the wall' : m.how in MOVES && MOVES[m.how].name || (String(m.how).startsWith('X_') ? ABILS[m.how.slice(2)]?.name : '') || ({ fire: 'Burn', bleeding: 'Bleeding', poison: 'Poison' }[m.how] || f?.W.name) || ''; G.ui.kill(f, t, how);
  if (f === G.me && f) { sv.kills++; const s = f.streak; sv.bestStreak = Math.max(sv.bestStreak, s); const bounty = lost >= 3 ? lost * 15 : 0, c = 35 + t.lvl * 5 + Math.min(6, s - 1) * 8 + bounty, x = 50 + t.lvl * 10; G.ui.call(s > 1 ? ['', '', 'DOUBLE KO', 'TRIPLE KO', 'RAMPAGE', 'UNSTOPPABLE'][Math.min(5, s)] : 'KNOCKOUT', s > 2 ? 'gold' : ''); G.ui.bonus(bounty ? 'Knockout + bounty' : 'Knockout', Math.round(c * mult())); g.gain(x, c); G.slowmo(.22, .75); G.render.hit(.7); G.render.shake(.5); }
  else if (G.me && m.as?.includes(G.me.id)) { G.ui.bonus('Assist', Math.round(14 * mult())); g.gain(20 + t.lvl * 4, 14); }
  G.bots.talk(t, f);
  if (t === G.me) { sv.deaths++; G.killer = f; G.lock = null; G.ui.dead(f, how); G.ui.combo(0); G.store(); G.slowmo(.3, .6); } let best = null; for (const q of G.fighters.values()) if (q.streak >= 3 && (!best || q.streak > best.streak)) best = q; const was = G.leader; G.leader = best?.id; if (was !== G.leader) { for (const q of G.fighters.values()) q.drawTag(); if (best) G.ui.feed(`Bounty on ${best === G.me ? 'you' : best.name}: ${best.streak} in a row`, 'gold'); }
};
g.drink = k => { G.me.pots[k] = Math.max(G.time, G.me.pots[k] || 0) + POTS[k].last; G.me.mid(a); G.fx.magic(a, 30, POTS[k].col, .7, 3); G.fx.ring(G.me.pos, 2.5, POTS[k].col, .4); G.sfx('buy'); };

// ---------- frame loop ----------
let last = 0, snap = 0;
const simulate = (dt, real) => {
  if (slowT > 0) { slowT -= real; scale = slowTo; } else scale = Math.min(1, scale + real * 4); dt *= scale; const n = Math.max(1, Math.ceil(dt / .02)), h = dt / n; if (G.me) G.player.input();
  for (let i = 0; i < n; i++) { G.time += h; G.runTasks(); for (const f of [...G.fighters.values()]) { if (f.ai && f.sim) G.bots.step(f, h); f.step(h); if (f.dead && !f.sc) { const t = G.time - f.deadT; if (t > 2.3 && !f.gone) { if (!f.dissolve) { f.mid(a); G.fx.magic(a, 40, f.color, .7, 3); } f.dissolve = clamp((t - 2.3) / .5); if (f.dissolve >= 1) f.gone = true; } if (f.sim && t > 3.4 && !(f === G.me && (!G.playing || G.ui.open === 'shop'))) respawn(f); } } } G.player.after(); if (!G.demo) { G.bots.manage(real); G.net.tick(real); } return dt;
};
// one frame: the fighters move, then everything is drawn. The demo for the IU Arena video (demo.js) calls it with a fixed step
g.tick = (real, demo) => {
  demo?.input(); const dt = simulate(real, real);
  G.drawn = 0; for (const f of G.fighters.values()) if (G.drawn < MAXF) f.draw(dt); G.finish.draw(); G.bodies.count = G.drawn * PER; G.bodies.instanceMatrix.needsUpdate = G.bodies.instanceColor.needsUpdate = G.bodies.geometry.attributes.aGlow.needsUpdate = G.bodies.geometry.attributes.aSkin.needsUpdate = true; G.looks.flush();
  G.player.camera(real); demo?.camera(real); if (!demo) G.ui.social(); G.arena.frame(dt); g.spikes(dt); G.finish.frame(dt); G.fx.frame(dt); G.render.frame(real); if (demo) return; G.render.govern(real); G.ui.frame(real); G.music(real);
};
const frame = now => { requestAnimationFrame(frame); const real = Math.min((now - last) / 1000, .1); last = now; if (real > 0) g.tick(real); };
g.run = () => { last = performance.now(); requestAnimationFrame(frame);
  // a hidden tab gets no frames, but other players still need this machine
  // (the IU Arena build has no background workers: there a plain timer does it, slower in a hidden tab)
  const hid = () => { if (!document.hidden) return; const n = performance.now(), dt = Math.min((n - last) / 1000, .2); last = n; if (dt > 0) simulate(dt, dt); };
  if (IU) setInterval(hid, 50); else new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),50)'], { type: 'text/javascript' }))).onmessage = hid; };
