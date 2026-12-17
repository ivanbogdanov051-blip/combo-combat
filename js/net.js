// Multiplayer over PeerJS. Everybody is connected to everybody. One player also answers at a well known address (the
// "door") so newcomers can find the others. Whoever has been here longest moves the bots. If somebody leaves, the next one takes over.
import { Peer } from '../lib/peer.js';
import { G, V, clamp, r2, $ } from './core.js';
import { WEAPONS, POTS, UPS } from './data.js';
import { MAXF } from './rig.js';
import { EMO } from './emotes.js';
import { SLOTL, cleanWear } from './wardrobe.js';

const LIMIT = 10, TICK = 1 / 20, links = new Map(); let peer = null, door = null, joined = Date.now(), acc = 0, room = 'arena', shard = 1, tries = 0, gen = 0, doorT = 0;
const N = G.net = { id: 'me' + Math.random().toString(36).slice(2, 8), state: 'offline', links };
const doorId = () => `combo-combat-v4-${room}-${shard}`, txt = (s, n) => String(s ?? '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e]/g, '').trim().slice(0, n), nm = (v, a, b) => clamp(Number.isFinite(+v) ? +v : 0, a, b), col = c => /^#[0-9a-f]{6}$/i.test(c) ? c : '#8899aa';
const raw = (l, s) => { try { if (l.c.open) l.c.send(s); } catch { /* closing */ } };
N.cast = m => { if (!links.size) return; const s = JSON.stringify(m); for (const l of links.values()) if (l.ok) raw(l, s); };
N.to = (id, m) => { const l = links.get(id); if (l) raw(l, JSON.stringify(m)); };
N.count = () => 1 + [...links.values()].filter(l => l.ok).length;
const ups = f => Object.fromEntries(Object.keys(UPS).filter(k => f.ups[k]).map(k => [k, f.ups[k]]));
const info = f => ({ i: f.id, n: f.name, c: f.color, l: f.lvl, w: f.weapon, b: f.kind === 'bot' ? 1 : 0, o: worn(f), u: ups(f), k: f.kills, d: f.deaths || 0, s: f.streak, h: f.hp, x: f.dead ? 1 : 0, p: [r2(f.pos.x), r2(f.pos.y), r2(f.pos.z)] });
// only what you own, not what you are just trying on in the shop
const worn = f => { const w = f === G.me ? G.save.wear : f.wear, o = {}; for (const s of SLOTL) if (w[s]) o[s] = w[s]; return o; };
const mine = () => [...G.fighters.values()].filter(f => f.sim);
N.info = () => N.cast({ k: 'i', l: mine().map(info), j: joined, n: G.save.name });

// ---------- finding each other ----------
N.start = (r, s = 1) => {
  N.stop(); room = (r || 'arena').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 24) || 'arena'; shard = s; const g = ++gen; joined = Date.now(); set('connecting'); let p; try { p = peer = new Peer(undefined, { debug: 0 }); } catch { set('offline'); return; }
  p.on('open', id => { if (g !== gen) return; const old = N.id; N.id = id; for (const f of mine()) { G.fighters.delete(f.id); if (f.id === old) f.id = id; else f.id = id + f.id.slice(f.id.lastIndexOf('#')); f.owner = id; G.fighters.set(f.id, f); } tries = 0; knock(g); });
  p.on('connection', c => greet(c)); p.on('disconnected', () => { if (g === gen && !p.destroyed) setTimeout(() => { try { if (g === gen && p.disconnected && !p.destroyed) p.reconnect(); } catch { /* try again later */ } }, 2500); });
  p.on('error', e => { if (g !== gen) return; if (e.type === 'peer-unavailable') { if (String(e.message).includes('combo-combat-')) claim(g); return; } if (!p.open && !p.disconnected) { set('offline'); setTimeout(() => g === gen && N.start(room, shard), 9000); } });
};
N.stop = () => { gen++; for (const l of [...links.values()]) drop(l); try { door?.destroy(); } catch { /* gone */ } try { peer?.destroy(); } catch { /* gone */ } door = peer = null; set('offline'); elect(); };
const set = s => { N.state = s; G.ui?.net(); };
function knock(g) {                                          // ask at the door who is here
  if (g !== gen || !peer?.open || door) return; const c = peer.connect(doorId(), { reliable: true, serialization: 'json' }); let done = false; if (!c) return; const late = setTimeout(() => { if (!done && g === gen) { done = true; try { c.close(); } catch { /* */ } claim(g); } }, 7000);
  c.on('data', m => { if (done) return; done = true; clearTimeout(late); setTimeout(() => c.close(), 300); if (!m || !Array.isArray(m.l)) return claim(g); if (m.full) { N.start(room, shard + 1); return; } set('online'); for (const id of m.l.slice(0, LIMIT)) if (typeof id === 'string' && id !== N.id && !links.has(id)) greet(peer.connect(id, { reliable: true, serialization: 'json' }), id); });
}
function claim(g) {                                          // nobody answers: become the door
  if (g !== gen || door || !peer?.open) return; const d = door = new Peer(doorId(), { debug: 0 }); let up = false;
  d.on('open', () => { up = true; set('online'); }); d.on('connection', c => c.on('open', () => { const l = [N.id, ...[...links.values()].filter(q => q.ok).map(q => q.id)]; c.send({ l, full: l.length >= LIMIT }); setTimeout(() => c.close(), 4000); }));
  d.on('error', e => { if (door !== d) return; if (!up || e.type === 'unavailable-id') { door = null; try { d.destroy(); } catch { /* */ } if (g === gen) setTimeout(() => knock(g), 1200 + Math.random() * 2500 * Math.min(4, ++tries)); } }); d.on('disconnected', () => { if (door === d && !d.destroyed && up) setTimeout(() => { try { if (door === d && !d.destroyed) d.reconnect(); } catch { /* */ } }, 3000); });
}
function greet(c, id = c?.peer) {
  if (!c || links.size >= LIMIT + 2) { c?.close(); return; } const old = links.get(id); if (old && old.c !== c && old.ok) { c.close(); return; } const l = { id, c, ok: false, j: 1e15, at: performance.now() }; links.set(id, l);
  c.on('open', () => { l.ok = true; raw(l, JSON.stringify({ k: 'i', l: mine().map(info), j: joined, n: G.save.name })); set('online'); elect(); });
  c.on('data', s => { let m = s; if (typeof s === 'string') { if (s.length > 20000) return; try { m = JSON.parse(s); } catch { return; } } if (!m || typeof m !== 'object') return; l.at = performance.now(); if (++l.n > 400) return; try { receive(m, l); } catch (e) { console.warn('bad message', e); } });
  c.on('close', () => links.get(id) === l && drop(l)); c.on('error', () => links.get(id) === l && drop(l)); setTimeout(() => { if (!l.ok && links.get(id) === l) drop(l); }, 15000);
}
function drop(l) { links.delete(l.id); try { l.c.close(); } catch { /* */ } for (const f of [...G.fighters.values()]) if (f.owner === l.id && !f.sim) { if (f.kind !== 'bot') G.ui?.feed(`${f.name} left`); G.game.remove(f); } elect(); G.ui?.net(); }
// Bots belong to whoever is here longest
function elect() { let own = true; for (const l of links.values()) if (l.ok && (l.j < joined || (l.j === joined && l.id < N.id))) own = false; if (own !== G.owner) { G.owner = own; if (!own) for (const f of [...G.fighters.values()]) if (f.sim && f.kind === 'bot') { N.cast({ k: 'gone', i: f.id }); G.game.remove(f); } } }

// ---------- messages ----------
function receive(m, l) {
  if (m.k === 's') { if (!Array.isArray(m.l)) return; for (const q of m.l.slice(0, 12)) state(q, l.id); return; }
  if (m.k === 'i') {
    const fresh = l.j > 1e14; l.j = nm(m.j, 0, 1e14); l.name = txt(m.n, 16); if (!Array.isArray(m.l)) return; const seen = new Set();
    for (const q of m.l.slice(0, 10)) {
      if (!q || typeof q.i !== 'string' || !(q.i === l.id || q.i.startsWith(l.id + '#'))) continue; seen.add(q.i); const w = Object.hasOwn(WEAPONS, q.w) ? q.w : 'iron', u = {}; for (const k in UPS) if (q.u?.[k]) u[k] = nm(q.u[k], 0, UPS[k].max);
      const o = { name: txt(q.n, 16) || 'Fighter', color: col(q.c), wear: cleanWear(q.o), lvl: Math.round(nm(q.l, 1, 999)), ups: u, kills: nm(q.k, 0, 1e6), deaths: nm(q.d, 0, 1e6), streak: nm(q.s, 0, 1e6) }; let f = G.fighters.get(q.i);
      if (!f) { if (G.fighters.size >= MAXF) continue; const p = Array.isArray(q.p) ? q.p : [0, 0, 0]; f = G.game.add({ ...o, id: q.i, owner: l.id, kind: q.b ? 'bot' : 'net', weapon: w, pos: V(nm(p[0], -32, 32), nm(p[1], 0, 30), nm(p[2], -32, 32)), hp: nm(q.h, 0, 999) }); if (q.x) { f.dead = true; f.gone = true; } if (!q.b && fresh) G.ui.feed(`${o.name} joined`, 'good'); } else { Object.assign(f, o); f.setColor(f.color); if (f.weapon !== w) f.setWeapon(w); f.refit(); f.drawTag(); }
    } for (const f of [...G.fighters.values()]) if (f.owner === l.id && !seen.has(f.id)) G.game.remove(f); elect(); return;
  }
  if (m.k === 'gone') { const f = G.fighters.get(m.i); if (f && f.owner === l.id) G.game.remove(f); return; } const who = f => f && f.owner === l.id ? f : null;
  if (m.k === 'em') { const f = who(G.fighters.get(m.i)); if (f && !f.dead && !f.body.rag && Object.hasOwn(EMO, m.e)) { f.emote(m.e); if (f.kind !== 'bot') G.bots.greet(f, m.e); } return; }
  if (m.k === 'ch') { const n = performance.now(), f = who(G.fighters.get(m.i)); if (!f || typeof m.t !== 'string' || n - (l.said || 0) < 350) return; l.said = n; G.ui.heard(f, f.name, txt(m.t, 120)); if (f.kind !== 'bot') G.bots.hear(f, m.t); return; }
  G.combat.message(m, l.id);
}
function state(q, from) {
  if (!Array.isArray(q)) return; const f = G.fighters.get(q[0]); if (!f || f.owner !== from || f.sim) return; const fl = q[8] | 0; f.netP.set(nm(q[1], -40, 40), nm(q[2], -2, 40), nm(q[3], -40, 40)); f.netV.set(nm(q[4], -60, 60), nm(q[5], -60, 60), nm(q[6], -60, 60)); f.netYaw = nm(q[7], -99, 99); f.hp = f.dead ? 0 : nm(q[9], 0, 9999); f.guard = nm(q[10], 0, 999); f.grounded = !!(fl & 2); if (f.dead) return; const rag = !!(fl & 4);
  if (rag) { if (!f.body.rag) f.limp(f.netV.clone(), 99); f.netRag = true; } else { f.netRag = false; if (f.st === 'emo' && !(fl & 64) && f.emoT > .4) f.go('free'); if (f.body.rag && f.ragAge > .15) { f.rise(0); f.pos.copy(f.netP); } if (f.st === 'free') f.setBlock(!!(fl & 1)); else if (!(fl & 1)) f.setBlock(false); } f.pots.stone = fl & 16 ? G.time + 1 : 0; f.pots.swift = fl & 32 ? G.time + 1 : 0;
}
const flags = f => (f.block ? 1 : 0) | (f.grounded ? 2 : 0) | (f.body.rag ? 4 : 0) | (f.has('stone') ? 16 : 0) | (f.has('swift') ? 32 : 0) | (f.st === 'emo' ? 64 : 0);
N.tick = dt => {
  acc += dt; doorT += dt; if (doorT > 12) { doorT = 0; for (const l of [...links.values()]) { if (l.ok && performance.now() - l.at > 14000) drop(l); } if (G.owner && peer?.open && !door) knock(gen); if (links.size) N.info(); } if (acc < TICK || !links.size) return; acc = Math.min(acc - TICK, TICK); for (const l of links.values()) l.n = Math.max(0, (l.n || 0) - 20);
  const s = JSON.stringify({ k: 's', l: mine().filter(f => !f.dead).map(f => { const p = f.sc?.show ? f.sc.home : f.body.rag ? f.body.J[0] : f.pos, v = f.vel; return [f.id, r2(p.x), r2(p.y), r2(p.z), r2(v.x), r2(v.y), r2(v.z), r2(f.yaw), flags(f), Math.round(f.hp * 10) / 10, Math.round(f.guard)]; }) });
  for (const l of links.values()) if (l.ok && !(l.c.dataChannel?.bufferedAmount > 60000)) raw(l, s);
};
addEventListener('pagehide', () => { try { door?.destroy(); peer?.destroy(); } catch { /* */ } });
