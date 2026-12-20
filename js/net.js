// Multiplayer over PeerJS, for the normal site. Everybody is connected to everybody. One player also answers at a well known
// address (the "door") so newcomers can find the others. Whoever has been here longest moves the bots. If somebody leaves, the next one takes over.
// The IU Arena build uses net-iu.js instead (rooms from IUArena). The messages themselves are in net-core.js.
import { Peer } from '../lib/peer.js';
import { G } from './core.js';
import { LIMIT, links, N, set, rename, drop as forget, elect, receive, stateMsg, infoMsg } from './net-core.js';

const TICK = 1 / 20; let peer = null, door = null, acc = 0, room = 'arena', shard = 1, tries = 0, gen = 0, doorT = 0;
const doorId = () => `combo-combat-v4-${room}-${shard}`;
const raw = (l, s) => { try { if (l.c.open) l.c.send(s); } catch { /* closing */ } };
N.cast = m => { if (!links.size) return; const s = JSON.stringify(m); for (const l of links.values()) if (l.ok) raw(l, s); };
N.to = (id, m) => { const l = links.get(id); if (l) raw(l, JSON.stringify(m)); };
N.info = () => N.cast(infoMsg());
N.online = true;                                             // the normal site goes online by itself

// ---------- finding each other ----------
N.start = (r, s = 1) => {
  N.stop(); room = (r || 'arena').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 24) || 'arena'; shard = s; const g = ++gen; N.joined = Date.now(); set('connecting'); let p; try { p = peer = new Peer(undefined, { debug: 0 }); } catch { set('offline'); return; }
  p.on('open', id => { if (g !== gen) return; rename(id); tries = 0; knock(g); });
  p.on('connection', c => greet(c)); p.on('disconnected', () => { if (g === gen && !p.destroyed) setTimeout(() => { try { if (g === gen && p.disconnected && !p.destroyed) p.reconnect(); } catch { /* try again later */ } }, 2500); });
  p.on('error', e => { if (g !== gen) return; if (e.type === 'peer-unavailable') { if (String(e.message).includes('combo-combat-')) claim(g); return; } if (!p.open && !p.disconnected) { set('offline'); setTimeout(() => g === gen && N.start(room, shard), 9000); } });
};
N.stop = () => { gen++; for (const l of [...links.values()]) drop(l); try { door?.destroy(); } catch { /* gone */ } try { peer?.destroy(); } catch { /* gone */ } door = peer = null; set('offline'); elect(); };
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
  c.on('open', () => { l.ok = true; raw(l, JSON.stringify(infoMsg())); set('online'); elect(); });
  c.on('data', s => { let m = s; if (typeof s === 'string') { if (s.length > 20000) return; try { m = JSON.parse(s); } catch { return; } } if (!m || typeof m !== 'object') return; l.at = performance.now(); if (++l.n > 400) return; try { receive(m, l); } catch (e) { console.warn('bad message', e); } });
  c.on('close', () => links.get(id) === l && drop(l)); c.on('error', () => links.get(id) === l && drop(l)); setTimeout(() => { if (!l.ok && links.get(id) === l) drop(l); }, 15000);
}
function drop(l) { try { l.c.close(); } catch { /* */ } forget(l); }

N.tick = dt => {
  acc += dt; doorT += dt; if (doorT > 12) { doorT = 0; for (const l of [...links.values()]) { if (l.ok && performance.now() - l.at > 14000) drop(l); } if (G.owner && peer?.open && !door) knock(gen); if (links.size) N.info(); } if (acc < TICK || !links.size) return; acc = Math.min(acc - TICK, TICK); for (const l of links.values()) l.n = Math.max(0, (l.n || 0) - 20);
  const s = JSON.stringify(stateMsg());
  for (const l of links.values()) if (l.ok && !(l.c.dataChannel?.bufferedAmount > 60000)) raw(l, s);
};
addEventListener('pagehide', () => { try { door?.destroy(); peer?.destroy(); } catch { /* */ } });
