// Multiplayer in the IU Arena build: rooms from globalThis.IUArena instead of PeerJS (scripts/build-arena.mjs puts
// this file in place of net.js). Nothing goes online until the player picks "Play online". The messages are the
// same as on the normal site (net-core.js); here they travel in numbered packs:
// - at most about 18 packs a second, each under 4 KiB, so many small messages share one pack
// - every pack carries the sender's session and a number, and a pack is used once: a repeated or replayed pack
//   cannot hit twice or pay a reward twice
import { G } from './core.js';
import { LIMIT, links, N, set, rename, drop, elect, receive, stateMsg, infoMsg } from './net-core.js';

const iu = globalThis.IUArena, TICK = 1 / 15, GAP = 55, MAX = 3800, session = Math.random().toString(36).slice(2, 10);
let out = [], last = 0, acc = 0, infoT = 0, seq = 0, entered = false;
const heard = new Map();                                     // sender -> { n: session, s: last pack, old: sessions that ended }
N.online = false;
N.cast = m => { if (links.size) out.push(m); };
N.to = (id, m) => { if (links.has(id)) out.push({ ...m, '@': id }); };
// a long list of fighters goes in parts, so no message gets too big
N.info = () => { const m = infoMsg(); if (JSON.stringify(m).length < MAX - 200) return N.cast(m); const per = Math.max(1, Math.floor(m.l.length / Math.ceil(JSON.stringify(m).length / (MAX - 400)))), parts = Math.ceil(m.l.length / per); for (let i = 0; i < parts; i++) N.cast({ ...m, l: m.l.slice(i * per, i * per + per), pt: [i, parts] }); };

function enterRoom(onRoom, onAction, onOffline) {
  if (!iu) return false;
  iu.on('room', onRoom);
  iu.on('message', onAction);
  iu.on('offline', onOffline);
  iu.join();
  return true;
}
// the player picked online play. Without IUArena (preview, GitHub Pages copy of this build) the bots stay
N.start = () => {
  if (!iu) { set('offline'); G.ui?.toast('Online play works when the game runs on IU Arena. The bots are here'); return false; }
  N.online = true; if (entered) { if (N.state === 'offline') { set('connecting'); try { iu.join(); } catch (e) { console.warn(e); set('offline'); } } return true; }
  entered = true; N.joined = Date.now(); set('connecting');
  try { return enterRoom(room, hear, offline); } catch (e) { console.warn('could not join', e); set('offline'); return false; }
};
N.stop = () => {};

// who is in the room: {self, players}, each with an id
function room({ self, players } = {}) {
  const me = typeof self === 'string' ? self : self?.id; if (typeof me !== 'string' || !me) return; if (me !== N.id) rename(me);
  const ids = new Set((Array.isArray(players) ? players : []).map(p => typeof p === 'string' ? p : p?.id).filter(id => typeof id === 'string' && id && id !== me).slice(0, LIMIT));
  for (const l of [...links.values()]) if (!ids.has(l.id)) drop(l);
  let fresh = false; for (const id of ids) if (!links.has(id)) { links.set(id, { id, ok: true, j: 1e15, at: performance.now() }); fresh = true; }
  set('online'); elect(); if (fresh) N.info();               // newcomers learn who I am, and they tell me who they are
}
function offline() { for (const l of [...links.values()]) drop(l); set('offline'); elect(); G.ui?.toast('Connection lost. The bots are still here', 'bad'); }

// ---------- receiving ----------
function hear({ from, data } = {}) {
  if (typeof from !== 'string' || from === N.id || !data || typeof data !== 'object' || data.v !== 1 || !Array.isArray(data.l) || data.l.length > 60) return;
  const l = links.get(from); if (!l || typeof data.n !== 'string' || !Number.isInteger(data.s)) return;
  const q = heard.get(from) || { n: null, s: 0, old: new Set() }; heard.set(from, q);
  if (data.n !== q.n) { if (q.old.has(data.n)) return; if (q.n) q.old.add(q.n); q.n = data.n; q.s = 0; }  // they came back with a new session
  if (data.s <= q.s) return; q.s = data.s; l.at = performance.now();
  for (const m of data.l) { if (!m || typeof m !== 'object' || (m['@'] !== undefined && m['@'] !== N.id)) continue; try { receive(m, l); } catch (e) { console.warn('bad message', e); } }
}

// ---------- sending ----------
function ship(pack) { try { iu.send({ v: 1, n: session, s: ++seq, l: pack }); } catch (e) { console.warn('could not send', e); } }
function flush(withState) {
  const list = out; out = []; if (withState) list.push(stateMsg()); let pack = [], size = 60;
  for (const m of list) { const n = JSON.stringify(m).length + 1; if (n > MAX - 60) { console.warn('message too big', m.k); continue; } if (size + n > MAX) { ship(pack); pack = []; size = 60; } pack.push(m); size += n; }
  if (pack.length) ship(pack); last = performance.now();
}
N.tick = dt => {
  if (!links.size) { out = []; return; } acc += dt; infoT += dt; if (infoT > 12) { infoT = 0; N.info(); }
  const due = acc >= TICK; if ((due || out.length) && performance.now() - last >= GAP) { if (due) acc = 0; flush(due); }
};
