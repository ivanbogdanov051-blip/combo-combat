// What the players tell each other, whatever carries it: PeerJS on the normal site (net.js), IU rooms in the
// Arena build (net-iu.js). A link is one other player: { id, ok, j (when they came), name }.
import { G, V, clamp, r2 } from './core.js';
import { IU } from './env.js';
import { WEAPONS, UPS } from './data.js';
import { MAXF } from './rig.js';
import { EMO } from './emotes.js';
import { SLOTL, cleanWear } from './wardrobe.js';
import { safeName, safeLine } from './safe.js';

export const LIMIT = 10, links = new Map();
export const N = G.net = { id: 'me' + Math.random().toString(36).slice(2, 8), state: 'offline', links, joined: Date.now(), acts: 0 };
export const txt = (s, n) => String(s ?? '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e]/g, '').trim().slice(0, n), nm = (v, a, b) => clamp(Number.isFinite(+v) ? +v : 0, a, b), col = c => /^#[0-9a-f]{6}$/i.test(c) ? c : '#8899aa';
N.count = () => 1 + [...links.values()].filter(l => l.ok).length;
const ups = f => Object.fromEntries(Object.keys(UPS).filter(k => f.ups[k]).map(k => [k, f.ups[k]]));
export const info = f => ({ i: f.id, n: f.name, c: f.color, l: f.lvl, w: f.weapon, b: f.kind === 'bot' ? 1 : 0, o: worn(f), u: ups(f), k: f.kills, d: f.deaths || 0, s: f.streak, h: f.hp, x: f.dead ? 1 : 0, p: [r2(f.pos.x), r2(f.pos.y), r2(f.pos.z)] });
// only what you own, not what you are just trying on in the shop
const worn = f => { const w = f === G.me ? G.save.wear : f.wear, o = {}; for (const s of SLOTL) if (w[s]) o[s] = w[s]; return o; };
export const mine = () => [...G.fighters.values()].filter(f => f.sim);
export const set = s => { N.state = s; G.ui?.net(); };
// my fighters get new ids when the network gives me a new one
export const rename = id => { const old = N.id; N.id = id; for (const f of mine()) { G.fighters.delete(f.id); if (f.id === old) f.id = id; else f.id = id + f.id.slice(f.id.lastIndexOf('#')); f.owner = id; G.fighters.set(f.id, f); } };

export function drop(l) { links.delete(l.id); for (const f of [...G.fighters.values()]) if (f.owner === l.id && !f.sim) { if (f.kind !== 'bot') G.ui?.feed(`${f.name} left`); G.game.remove(f); } elect(); G.ui?.net(); }
// Bots belong to whoever is here longest
export function elect() { let own = true; for (const l of links.values()) if (l.ok && (l.j < N.joined || (l.j === N.joined && l.id < N.id))) own = false; if (own !== G.owner) { G.owner = own; if (!own) for (const f of [...G.fighters.values()]) if (f.sim && f.kind === 'bot') { N.cast({ k: 'gone', i: f.id }); G.game.remove(f); } } }

// ---------- messages ----------
export function receive(m, l) {
  if (m.k === 's') { if (!Array.isArray(m.l)) return; for (const q of m.l.slice(0, 12)) state(q, l.id); return; }
  if (m.k === 'i') {
    const fresh = l.j > 1e14; l.j = nm(m.j, 0, 1e14); l.name = IU ? safeName(m.n) : txt(m.n, 16); if (!Array.isArray(m.l)) return; const pt = Array.isArray(m.pt) ? m.pt : null, last = !pt || pt[0] >= pt[1] - 1, seen = pt && pt[0] > 0 && l.seen ? l.seen : new Set(); l.seen = seen;  // a long list comes in parts
    for (const q of m.l.slice(0, 10)) {
      if (!q || typeof q.i !== 'string' || !(q.i === l.id || q.i.startsWith(l.id + '#'))) continue; seen.add(q.i); const w = Object.hasOwn(WEAPONS, q.w) ? q.w : 'iron', u = {}; for (const k in UPS) if (q.u?.[k]) u[k] = nm(q.u[k], 0, UPS[k].max);
      const o = { name: IU ? safeName(q.n, !!q.b) : txt(q.n, 16) || 'Fighter', color: col(q.c), wear: cleanWear(q.o), lvl: Math.round(nm(q.l, 1, 999)), ups: u, kills: nm(q.k, 0, 1e6), deaths: nm(q.d, 0, 1e6), streak: nm(q.s, 0, 1e6) }; let f = G.fighters.get(q.i);
      if (!f) { if (G.fighters.size >= MAXF) continue; const p = Array.isArray(q.p) ? q.p : [0, 0, 0]; f = G.game.add({ ...o, id: q.i, owner: l.id, kind: q.b ? 'bot' : 'net', weapon: w, pos: V(nm(p[0], -32, 32), nm(p[1], 0, 30), nm(p[2], -32, 32)), hp: nm(q.h, 0, 999) }); if (q.x) { f.dead = true; f.gone = true; } if (!q.b && fresh) G.ui.feed(`${o.name} joined`, 'good'); } else { Object.assign(f, o); f.setColor(f.color); if (f.weapon !== w) f.setWeapon(w); f.refit(); f.drawTag(); }
    } if (last) for (const f of [...G.fighters.values()]) if (f.owner === l.id && !seen.has(f.id)) G.game.remove(f); elect(); return;
  }
  if (m.k === 'gone') { const f = G.fighters.get(m.i); if (f && f.owner === l.id) G.game.remove(f); return; } const who = f => f && f.owner === l.id ? f : null;
  if (m.k === 'em') { const f = who(G.fighters.get(m.i)); if (f && !f.dead && !f.body.rag && Object.hasOwn(EMO, m.e)) { f.emote(m.e); N.acts++; if (f.kind !== 'bot') G.bots.greet(f, m.e); } return; }
  if (m.k === 'ch') { const n = performance.now(), f = who(G.fighters.get(m.i)); if (!f || typeof m.t !== 'string' || n - (l.said || 0) < 350) return; if (IU && !safeLine(m.t)) return; l.said = n; N.acts++; G.ui.heard(f, f.name, txt(m.t, 120)); if (f.kind !== 'bot') G.bots.hear(f, m.t); return; }
  N.acts++; G.combat.message(m, l.id);
}
function state(q, from) {
  if (!Array.isArray(q)) return; const f = G.fighters.get(q[0]); if (!f || f.owner !== from || f.sim) return; const fl = q[8] | 0; f.netP.set(nm(q[1], -40, 40), nm(q[2], -2, 40), nm(q[3], -40, 40)); f.netV.set(nm(q[4], -60, 60), nm(q[5], -60, 60), nm(q[6], -60, 60)); f.netYaw = nm(q[7], -99, 99); f.hp = f.dead ? 0 : nm(q[9], 0, 9999); f.guard = nm(q[10], 0, 999); f.grounded = !!(fl & 2); if (f.dead) return; const rag = !!(fl & 4);
  if (rag) { if (!f.body.rag) f.limp(f.netV.clone(), 99); f.netRag = true; } else { f.netRag = false; if (f.st === 'emo' && !(fl & 64) && f.emoT > .4) f.go('free'); if (f.body.rag && f.ragAge > .15) { f.rise(0); f.pos.copy(f.netP); } if (f.st === 'free') f.setBlock(!!(fl & 1)); else if (!(fl & 1)) f.setBlock(false); } f.pots.stone = fl & 16 ? G.time + 1 : 0; f.pots.swift = fl & 32 ? G.time + 1 : 0;
}
const flags = f => (f.block ? 1 : 0) | (f.grounded ? 2 : 0) | (f.body.rag ? 4 : 0) | (f.has('stone') ? 16 : 0) | (f.has('swift') ? 32 : 0) | (f.st === 'emo' ? 64 : 0);
// where my fighters are, many times a second
export const stateMsg = () => ({ k: 's', l: mine().filter(f => !f.dead).map(f => { const p = f.sc?.show ? f.sc.home : f.body.rag ? f.body.J[0] : f.pos, v = f.vel; return [f.id, r2(p.x), r2(p.y), r2(p.z), r2(v.x), r2(v.y), r2(v.z), r2(f.yaw), flags(f), Math.round(f.hp * 10) / 10, Math.round(f.guard)]; }) });
export const infoMsg = () => ({ k: 'i', l: mine().map(info), j: N.joined, n: G.save.name });
