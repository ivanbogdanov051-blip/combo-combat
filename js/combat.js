// Who hits whom, what blocks and parries do, abilities, and how all of it looks.
// The attacker's machine finds the hit, the victim's machine decides what comes of it, then everybody shows the result.
import { G, V, clamp, lerp, rand, angDiff, pick } from './core.js';
import { MOVES, WEAPONS, ABILS } from './data.js';

export const C = G.combat = {}, a = V(), b = V(), c = V(), F = G.fx;
const num = (v, lo, hi) => clamp(Number.isFinite(+v) ? +v : 0, lo, hi), now = () => G.time;
// moves that belong to abilities and special events
export const X = (an, t, o) => ({ an, t, d: 0, r: 1, arc: 180, st: .4, kb: 4, up: 0, lg: 0, w: 2, n: 1, ab: 1, still: 1, ...o });
Object.assign(MOVES, {
  X_quake: X('stomp', [.28, .38, .6, .8]), X_wave: X('cutR', [.22, .36, .5, .72]), X_hook: X('throw', [.16, .28, .6, .8]), X_blink: X('cutR', [.12, .24, .36, .55]), X_cry: X('roar', [.2, .35, .8, 1]), X_spikes: X('slam', [.2, .34, .55, .8]), X_meteor: X('sky', [.1, .95, 1.15, 1.4]), X_flurry: X('flurry', [.1, 1.0, 1.1, 1.35], { n: 8 }), X_storm: X('sky', [.3, .45, .9, 1.15]),
  BODY: { d: 9, w: 2, st: .4, kb: 7, up: 4.5, rag: .8, name: 'a flying body', n: 1, arc: 180 }, CHAIN: { d: 6, w: 1, st: .3, kb: 1, up: 0, name: 'lightning', n: 1, arc: 180 }, QUAKE: { d: 6, w: 2, st: .4, kb: 5, up: 4.5, rag: .7, name: 'a shock wave', n: 1, arc: 180, ab: 1 },
});

// ---------- finding a target ----------
C.target = (f, range) => {
  const i = f.inp, me = f === G.me && G.playing, fp = me && G.save.set.view === 'first', want = !(fp || me && !G.mobile) && Math.hypot(i.x || 0, i.z || 0) > .3 ? Math.atan2(i.x, i.z) : f === G.me && G.cam ? G.cam.yaw : f.yaw; let best = null, bs = 1e9;
  for (const t of G.fighters.values()) { if (t === f || t.dead || t.gone || t.hid) continue; t.mid(a); const dx = a.x - f.pos.x, dz = a.z - f.pos.z, d = Math.hypot(dx, dz); if (d > range || Math.abs(a.y - f.pos.y - 1.15) > 4.5) continue; const an = Math.abs(angDiff(want, Math.atan2(dx, dz))); if (an > 1.9 && d > 2.6 || fp && an > 1.2 && G.lock !== t) continue; let s = d + an * 2.4 + (t.body.rag?.down ? 3.5 : 0); if (f === G.me && G.lock === t) s -= 60; if (s < bs) { bs = s; best = t; } } return best;
};
C.nearest = (f, range, n) => [...G.fighters.values()].filter(t => t !== f && !t.dead && !t.gone && !t.hid && t.pos.distanceTo(f.pos) < range).sort((p, q) => p.pos.distanceTo(f.pos) - q.pos.distanceTo(f.pos)).slice(0, n);

// ---------- the strike of a move ----------
C.strike = f => {
  const m = f.mv, T = f.T; if (!m || m.slam || f.mt < T[0] || f.mt > T[1] + .02) return; const sub = Math.min(m.n - 1, Math.floor((f.mt - T[0]) / (T[1] - T[0]) * m.n)); if (sub !== f.sub) { f.sub = sub; f.hits.clear(); G.arena.smash(f.pos, 2.3, f); if (sub) G.sfx(m.kick ? 'kswing' : 'swing', f.pos, .35, rand(1.1, 1.4)); }
  const R = (m.kick ? m.rr : f.W.reach * m.r) + .45 + f.charge * .5;
  for (const t of G.fighters.values()) {
    if (t === f || t.dead || t.gone || f.hits.has(t.id)) continue; t.mid(a); const dx = a.x - f.pos.x, dz = a.z - f.pos.z, d = Math.hypot(dx, dz); if (d > R || Math.abs(a.y - f.pos.y - 1.15) > (m.chase ? 2.6 : 2)) continue;
    if (d > .8 && Math.abs(angDiff(f.yaw, Math.atan2(dx, dz))) > m.arc * Math.PI / 180) continue; if (t.body.rag?.down && t.ragAge > .35 && !m.boom) continue;
    f.hits.add(t.id); const part = m.n > 1 && sub < m.n - 1, dir = part || d < .4 ? [Math.sin(f.yaw), Math.cos(f.yaw)] : [dx / d, dz / d];
    C.hit(f, t, f.mvId, { dir, ch: f.charge, part });
    if (m.air && m.hang) f.vel.y = Math.max(f.vel.y, 4.2); if (f.W.fx === 'chain' && Math.random() < .35) { const q = C.nearest(t, 6, 3).find(q => q !== f); if (q) { G.net.cast({ k: 'bo', a: t.id, b: q.id }); C.zap(t, q); C.hit(f, q, 'CHAIN', { ub: 1 }); } }
  }
};
// sends one hit to whoever controls the target
C.hit = (f, t, id, o = {}) => {
  if (!f.sim || t.dead) return; const m = o.m || MOVES[id], ch = o.ch || 0, dir = o.dir || (() => { const x = t.pos.x - (o.from || f.pos).x, z = t.pos.z - (o.from || f.pos).z, l = Math.hypot(x, z) || 1; return [x / l, z / l]; })(), wp = !(m.ab || o.ub), crit = Math.random() < .04 + f.up('crit') + (f.W.crit || 0);
  const hid = f.hidT > now(), sneak = hid ? 1.8 : 1; if (hid && !m.q) f.hidT = 0; const d = m.d * f.power() * sneak * (1 + ch * 1.2) * (crit ? 1.6 : 1) * (1 + Math.min(30, f.combo || 0) * .01) * rand(.94, 1.06), kb = (o.part ? .5 : m.kb) * (1 + ch * .8) * (wp && !m.kick && m.kb > 0 ? f.W.kb || 1 : 1), big = !o.part && ((m.rag || 0) || (ch > .5 ? 1 : 0)), air = !t.grounded || !!t.body.rag;
  let up = o.part ? 0 : m.up; if (ch > .5 && !up) up = 4.5; if (air && up >= 0) up = Math.max(up, m.air ? 6.5 : o.part ? 3 : 4.8); if (m.launch && f.follow) up = 13;
  const h = { k: 'h', t: t.id, a: f.id, m: id, d, x: dir[0] * kb, y: up, z: dir[1] * kb, r: big, s: m.st, c: crit ? 1 : 0, w: m.w, ki: m.kick ? 1 : 0, br: m.br || (m.w > 1 ? 26 : 10) * f.W.brk * (1 + ch), fx: m.fx || f.W.fx && f.W.fx !== 'chain' && f.W.fx !== 'ice' && !m.kick ? f.W.fx : '', ch, ub: o.ub || 0, ml: m.ab || o.ub ? 0 : 1, sl: m.slow || (f.W.fx === 'ice' && wp && !m.kick ? 1.1 : 0), fz: m.fz || 0, q: m.q || 0, gb: m.gb || 0 };
  f.follow = false; if (t.sim) C.receive(h); else G.net.to(t.owner, h);
};

// the extra show of a combo move: w when it begins, s when its strike starts, e when the strike ends. See combos.js
export const SHOW = {};
C.fire = (f, w) => { SHOW[f.mvId]?.[w]?.(f, f.sim ? f.tgt : null); const m = f.mv; if (w === 'e' && f.W.quake && m && m.w > 1 && !m.kick && !m.ab && !m.slam) C.quake(f); };
// hammers and anchors: the floor takes part in every strong hit
C.quake = f => { const p = V(f.pos.x + Math.sin(f.yaw) * 1.4, 0, f.pos.z + Math.cos(f.yaw) * 1.4); p.y = G.arena.support(p.x, p.z, f.pos.y + .4); if (f.pos.y - p.y > 1.2) return; F.crack(p, 1.9, f.W.col); F.ring(p, 4.6, f.W.col, .4); F.ringDust(p, 14, 2.6); for (let i = 0; i < 7; i++) F.chunk(p.x, p.y + .1, p.z, .17, 0x6a707a, 6); G.sfx('wall', p, .7, .7); G.render.shake(.28, p); G.arena.smash(p, 2.4, f); C.area(f, p, 2.6, 'QUAKE', { skip: new Set(f.hits) }); };

// ---------- what happens to the victim, decided on the victim's machine ----------
C.receive = h => {
  const t = G.fighters.get(h.t), f = G.fighters.get(h.a); if (!t || !t.sim || t.dead || !f) return; const T = now(); h.d = num(h.d, 0, 260); h.x = num(h.x, -40, 40); h.y = num(h.y, -20, 18); h.z = num(h.z, -40, 40); h.r = num(h.r, 0, 2.5); h.s = num(h.s, 0, 2); h.br = num(h.br, 0, 999); h.sl = num(h.sl, 0, 4); h.fz = num(h.fz, 0, 2);
  const out = (o, e) => { const r = { k: 'r', t: t.id, a: f.id, m: h.m, o, d: 0, h: Math.round(t.hp * 10) / 10, g: Math.round(t.guard), x: h.x, y: h.y, z: h.z, r: h.r, s: h.s, c: h.c, w: h.w, ki: h.ki, ch: h.ch, ...e }; G.net.cast(r); C.result(r); };
  if (t.inv > T) { if (t.st === 'dodge' && T - (t.dodged || 0) > .4) { t.dodged = T; t.stam = Math.min(2, t.stam + .5); t.rage = Math.min(100, t.rage + 6); out('dodge'); } return; }
  const off = Math.abs(angDiff(t.yaw, Math.atan2(f.pos.x - t.pos.x, f.pos.z - t.pos.z))), front = off < 1.5;
  // the parry has its own button. It catches everything from the front, kicks and abilities too
  if (T - t.parryT < .24 + t.up('parry') && off < 2.1 && !h.gb && !h.q) { t.rage = Math.min(100, t.rage + 14); t.ripT = T + 1.3; t.parryCd = 0; t.guard = t.maxGuard; return out('parry'); }
  // the block stops weapons completely and takes most out of abilities. Kicks still get through, but at half strength
  const held = t.block && off < 1.9 && !h.gb;
  if (held && !h.ki) {
    t.guard -= h.br * (h.ub ? 1.3 : 1); t.lastHurt = T; if (t.guard <= 0) { t.guard = t.maxGuard * .5; t.hp -= h.d * .25; if (t.undieT > T) t.hp = Math.max(1, t.hp); out('break', { d: h.d * .25, h: t.hp }); if (t.hp <= 0) C.die(t, f.id, h.m, a.set(h.x, 4, h.z)); return; }
    const d = h.d * (h.ub ? .12 : h.w > 1 ? .03 : 0); t.hp = Math.max(1, t.hp - d); t.rage = Math.min(100, t.rage + 3); return out('block', { d });
  }
  if (held && h.m !== 'SW') { h.r = 0; h.y = 0; h.s = Math.min(h.s, .25); h.x *= .5; h.z *= .5; }
  if (h.ml && !h.ki && front && t.st === 'atk' && t.mv && !t.mv.ab && !t.mv.kick && !t.mv.slam && !t.holding && t.mv.w >= h.w && t.mt > t.T[0] - .05 && t.mt < t.T[1] + .02 && T - (t.clashT || 0) > 1.2) { t.clashT = T; return out('clash'); }
  let d = h.d * (1 - t.up('armor')) * (t.has('stone') ? .75 : 1) * (held ? .5 : 1); const air = !t.grounded || t.body.rag; if (air) { d /= 1 + t.jug * .07; t.jug++; h.r = Math.max(h.r, .7); if (t.jug > 11) { h.x *= 4; h.z *= 4; h.y = 5; } }
  if (t.wardT > T && t.ward > 0) { const e = Math.min(d, t.ward); t.ward -= e; d -= e; if (d < .5 || h.q) { t.lastHurt = T; return out('ward', { w2: Math.round(t.ward) }); } t.wardT = 0; }
  t.hp -= d; if (t.undieT > T) t.hp = Math.max(1, t.hp); t.lastHurt = T; t.lastBy = f.id; t.lastByT = T; t.dmgBy.set(f.id, T); t.rage = Math.min(100, t.rage + d * .3); if (h.fx === 'burn' || h.fx === 'bleed' || h.fx === 'poison') t.dots[h.fx] = { t: T + (h.fx === 'poison' ? 3.2 : 2.6), by: f.id };
  if (t.thornT > T && h.ml && !f.dead) C.hit(t, f, 'X_thorns', { m: dmg(d * .5 / t.power(), { w: 1, kb: 0, up: 0, rag: 0, q: 1, gb: 1 }), ub: 1 });
  const tough = !air && t.st === 'atk' && t.mv && !t.mv.parry && h.w === 1 && (t.mv.ab || (t.W.armor && t.mv.w > 1) || t.od && t.mv.w > 1) && !h.ub;
  out(h.q ? 'tick' : tough ? 'tough' : 'hit', { d, h: t.hp, sl: h.sl, fz: h.fz }); if (t.hp <= 0) C.die(t, f.id, h.m, a.set(h.x * 1.15, Math.max(5, h.y * .8), h.z * 1.15));
};

// ---------- everybody shows the result ----------
C.result = r => {
  const t = G.fighters.get(r.t), f = G.fighters.get(r.a); if (!t) return; if (f && !f.sim && r.o !== 'tick') f.hidT = 0; const me = t === G.me || f === G.me, m = MOVES[r.m], T = now(); t.mid(b); if (f) { f.mid(c); c.sub(b).setY(0).normalize(); } else c.set(0, 0, 1); const at = V(b.x + c.x * .35, b.y + (r.ki ? (r.m === 'K1' || r.m === 'SW' ? -.6 : .1) : .25), b.z + c.z * .35), col = f ? (r.ki ? f.color : f.W.col) : 0xffffff;
  if (!t.sim) { t.hp = num(r.h, 0, 9999); t.guard = num(r.g, 0, 999); } const heavy = r.w > 1, stop = heavy ? .1 + (r.ch || 0) * .06 : .05; const push = V(r.x, r.y, r.z);
  switch (r.o) {
    case 'dodge': F.ghost(t, 0xffffff, .5); if (me) F.num(b.setY(b.y + 1), 'DODGED', 'word'); if (t === G.me) { G.slowmo(.3, .35); G.sfx('slow', null, .5); } return;
    case 'block': t.flash = .25; t.vel.x += r.x * .4; t.vel.z += r.z * .4; if (f) f.hs = .04; t.hs = .04; t.body.kick(-c.x, -c.z, heavy ? 5 : 3); C.guardPoint(t, at); F.sparks(at, heavy ? 34 : 18, 0xffd9a0, 10, c, .9); F.flare(at, 0xffe2b0, heavy ? 1.1 : .7, .1); F.light(at, 0xffc980, 35, .15); G.sfx(heavy ? 'block2' : 'block', at, .8, rand(.9, 1.1)); if (me) G.render.shake(heavy ? .3 : .14, at); return;
    case 'parry':
      if (t.mv?.parry) t.go('free'); t.hs = .12; C.guardPoint(t, at); F.sparks(at, 70, 0xfff0c8, 15, c, 1.1, .045); F.flare(at, 0xffe9bd, 1.35, .16); F.wave('dome', at, 2.2, .35, 0xfff0c0); F.ring(t.pos, 4, 0xffe6a8, .45); F.light(at, 0xfff0d0, 70, .3); G.sfx('parry', at, 1); G.render.shake(.35, at); G.arena.thrill(.3);
      if (f && f.pos.distanceTo(t.pos) < 5) { f.hs = .16; f.hx = -r.x; f.hz = -r.z; f.vel.set(c.x * 6, 0, c.z * 6); if (!f.body.rag) { f.go('stun', 1.15); f.broken = true; f.str = ''; } } if (me) { F.num(at.setY(at.y + .7), 'PARRY', 'word gold'); G.slowmo(.25, t === G.me ? .45 : .2); G.render.hit(.45); } if (t === G.me) G.game.style('Parry', 3); return;
    case 'clash': F.sparks(at, 60, 0xffe0a0, 14, null, 1.2, .045); F.flare(at, 0xffffff, 1.7, .15); F.ring(t.pos, 2.6, 0xffe0b0, .35); F.light(at, 0xffe0b0, 90, .2); G.sfx('clash', at, 1); G.render.shake(.35, at); for (const [q, s] of [[t, -1], [f, 1]]) if (q && !q.body.rag) { q.hs = .12; q.go('stun', .3); q.broken = false; q.hx = c.x * s; q.hz = c.z * s; q.vel.set(c.x * s * 9, 0, c.z * s * 9); q.body.kick(c.x * s, c.z * s, 6); } if (me) F.num(at.setY(at.y + .7), 'CLASH', 'word'); return;
    case 'ward': if (!t.sim) t.ward = num(r.w2, 0, 999); t.hs = .03; F.wave('dome', b, 1.75, .3, 0x6ab4ff); F.sparks(at, 22, 0x9fd0ff, 9, c, .9); F.flare(at, 0xbfe0ff, 1, .12); F.light(at, 0x6ab4ff, 45, .15); G.sfx('block2', at, .6, 1.5); if (r.w2 <= 0) t.wardT = 0; return;
    case 'tick': if (r.sl) t.slowT = Math.max(t.slowT, T + r.sl); t.flash = Math.max(t.flash, .3); F.sparks(at, 5, r.m === 'X_venom' ? 0x8aff4a : col, 5); break;
    case 'break': t.go('stun', 1.1); t.broken = true; t.hx = r.x; t.hz = r.z; t.vel.set(r.x * .7, 0, r.z * .7); t.flash = 1; t.hs = stop; if (f) f.hs = stop; F.sparks(at, 60, 0xff8050, 12); F.wave('dome', at, 1.7, .3, 0xff7040); for (let i = 0; i < 10; i++) F.chunk(at.x, at.y, at.z, .08, 0xbfc8d4, 6); G.sfx('break', at, 1); G.render.shake(.4, at); if (me) F.num(at.setY(at.y + .8), 'GUARD BROKEN', 'word red'); break;
    default: {                                              // a clean hit
      t.flash = 1; t.hs = stop; if (f && (!m || !m.ab)) f.hs = Math.max(f.hs, stop * .85); t.hx = r.x; t.hz = r.z; const n = Math.hypot(r.x, r.z) || 1; t.body.kick(r.x / n, r.z / n, heavy ? 11 : 6.5);
      F.sparks(at, heavy ? 40 : 20, col, heavy ? 13 : 9, a.set(r.x / n, .25, r.z / n), .75); F.sparks(at, heavy ? 12 : 6, 0xffffff, 12, a, .5, .025); F.flare(at, r.c ? 0xffd060 : col, heavy ? 1.5 + (r.ch || 0) : .85, .11); F.light(at, col, heavy ? 80 : 32, .18);
      for (let i = heavy ? 7 : 3; i--;) F.chunk(at.x, at.y, at.z, .075, t.color, 5, r.x * .4, r.z * .4); if (heavy) { F.wave('dome', at, 1.1 + (r.ch || 0) * .9, .25, col); F.ringDust(t.pos, 6, 1); }
      if (heavy && f) C.arc(f, at, col, 1.9 + (r.ch || 0)); G.sfx(r.ki ? 'kick' : f?.W.fist && !f.W.claw ? heavy ? 'punch2' : 'punch' : heavy ? 'hit2' : 'hit', at, heavy ? 1 : .75, rand(.9, 1.12)); G.render.shake(heavy ? .34 + (r.ch || 0) * .25 : .13, at); if (me && heavy) G.render.hit(.3 + (r.ch || 0) * .4, at);
      if (r.o === 'tough') { if (me) F.num(at, 'ARMORED', 'word'); break; } if (r.sl) t.slowT = T + (r.sl === 1 ? 1.2 : r.sl); if (r.sl && f?.W.fx === 'ice') { F.magic(at, 8, 0xbfeaff, .4, 1); F.dust(at, 3, .5, 1, 0xa9c4d8); } if (r.fz) { t.iceT = T + r.fz; F.magic(b, 26, 0x9fdcff, .7, 1); for (let i = 0; i < 8; i++) F.chunk(b.x, b.y, b.z, .11, 0xbfe8ff, 4); G.sfx('urn', b, .6); }
      if (!t.body.rag || r.r || r.y > 0) { if (r.r > 0) { t.iceT = 0; t.limp(push, r.r, at); if (r.y > 9) { G.sfx('launch', at, .9); F.wave('beam', t.pos, .9, .4, col); F.ring(t.pos, 2.6, col, .4); } } else { if (!r.fz) t.iceT = 0; t.go('stun', r.s); t.broken = false; t.vel.x = r.x; t.vel.z = r.z; } } else t.body.setVel(push);
    }
  }
  // numbers, combo counter, life steal, rage
  if (f && r.d > 0) {
    if (me) F.num(a.copy(at).setY(at.y + .45), Math.max(1, Math.round(r.d)), (r.c ? 'crit big ' : heavy ? 'big ' : '') + (t === G.me ? 'mine' : ''));
    if (f.sim) { f.rage = f.od ? 0 : Math.min(100, f.rage + (/^Z_/.test(r.m) ? 0 : r.d * .42)); const l = (f.W.leech || 0) + f.up('leech') + (f.pactT > T ? .14 : 0); if (l && !f.dead) f.hp = Math.min(f.maxHp, f.hp + r.d * l); f.combo = T - (f.comboT || 0) < 2.2 ? (f.combo || 0) + 1 : 1; f.comboT = T; f.lastT = t.id; }
    if (f === G.me) G.game.combo(f.combo, r, m); if (t === G.me) { G.render.hurt = Math.min(1, G.render.hurt + .25 + r.d / 60); G.game.hurt(r.d); if (navigator.vibrate && G.mobile) navigator.vibrate(heavy ? 45 : 18); }
  }
};
C.guardPoint = (t, at) => { if (t.W.len) at.copy(t.body.J[8]).addScaledVector(t.body.bladeR, t.W.len * .5); else at.copy(t.body.J[5]).lerp(t.body.J[8], .5); };
C.arc = (f, at, col, size) => { const q = f.wm[0].quaternion.clone(); const y = V(0, 1, 0); q.identity().setFromAxisAngle(y, f.yaw + Math.PI); const tilt = q.clone().setFromAxisAngle(V(0, 0, 1), rand(-.9, .9)); q.multiply(tilt); F.wave('slash', at, size, .26, col, q, 1); };
C.zap = (p, q) => { F.bolt(p.mid(a).clone(), q.mid(b).clone(), 0x7cc4ff, .06, .35); G.sfx('zap', b, .6); F.light(b, 0x7cc4ff, 60, .2); };

// ---------- floor, wall and flying bodies ----------
C.slamLand = f => {
  const p = f.pos, big = f.W.col; F.crack(p, 2.9, 0xff7a2a); F.ring(p, 6, big, .55); F.ring(p, 3.4, 0xffffff, .3); F.ringDust(p, 34, 4.5); F.wave('dome', p, 3, .35, big); F.light(a.copy(p).setY(p.y + 1), big, 150, .35); for (let i = 0; i < 22; i++) F.chunk(p.x, p.y + .1, p.z, .2, 0x6a707a, 8); G.sfx('slam', p, 1); G.render.shake(.7, p); G.render.hit(.5, p); G.arena.thrill(.35); f.hs = .06; G.arena.smash(p, 4, f);
  if (f.sim) C.area(f, p, 3.9, 'AH', { ch: f.charge }); f.vel.set(0, 0, 0);
};
C.area = (f, p, R, id, o = {}) => { if (!f.sim) return; for (const t of G.fighters.values()) { if (t === f || t.dead || t.gone || o.skip?.has(t.id)) continue; t.mid(a); if (Math.hypot(a.x - p.x, a.z - p.z) > R + .4 || Math.abs(a.y - p.y - 1) > (o.h || 2.6)) continue; o.skip?.add(t.id); C.hit(f, t, id, { from: p, ...o }); } };
C.splat = (t, sp) => { const d = Math.min(22, 4 + sp * .45); t.hp -= d; G.net.cast({ k: 'w', t: t.id, h: t.hp, d }); C.splatFx(t, t.body.J[0], d); if (t.hp <= 0) C.die(t, G.time - (t.lastByT || -9) < 8 ? t.lastBy : null, 'WALL', a.set(t.wx * 4, 4, t.wz * 4)); };
C.splatFx = (t, p, d) => { const q = V(p.x - (t.wx || 0) * .3, p.y, p.z - (t.wz || 0) * .3); F.dust(q, 14, 1.3, 4); F.ringDust(t.pos, 8, 1.5); for (let i = 0; i < 14; i++) F.chunk(q.x, q.y, q.z, .17, 0x7a8089, 6, (t.wx || 0) * 3, (t.wz || 0) * 3); F.flare(q, 0xffffff, 1.2, .12); G.sfx('wall', q, 1); G.render.shake(.5, q); t.flash = .8; if (d && (t === G.me || t.lastBy === G.me?.id)) { F.num(q.setY(q.y + .9), Math.round(d), 'big'); F.num(q.setY(q.y + .5), 'WALL SLAM', 'word gold'); if (t.lastBy === G.me?.id) G.game.style('Wall slam', 2); } };
C.bowl = t => { const f = G.fighters.get(t.lastBy); if (!f || G.time - (t.bowlT || 0) < .5) return; for (const o of G.fighters.values()) { if (o === t || o === f || o.dead || o.body.rag || o.gone) continue; t.mid(a); o.mid(b); if (a.distanceTo(b) < 1.15) { t.bowlT = G.time; const l = Math.hypot(t.vel.x, t.vel.z) || 1, h = { k: 'h', t: o.id, a: f.id, m: 'BODY', d: 9, x: t.vel.x / l * 8, y: 4.5, z: t.vel.z / l * 8, r: .8, s: .4, c: 0, w: 2, ki: 0, br: 10, fx: '', ch: 0, ub: 1, ml: 0 }; if (o.sim) C.receive(h); else G.net.to(o.owner, h); return; } } };
C.burst = f => { const p = f.pos; F.wave('dome', f.mid(a), 3.4, .4, f.color); F.ring(p, 5, f.color, .45); F.ringDust(p, 14, 3); G.sfx('burst', p, .9); G.render.shake(.3, p); if (f === G.me) F.num(f.mid(b).setY(b.y + 1), 'BREAK OUT', 'word'); if (f.sim) C.area(f, p, 3.4, 'BODY', { m: { ...MOVES.BODY, d: 2, kb: 10 }, ub: 1 }); };

// ---------- death ----------
C.die = (t, by, how, v) => {
  if (t.dead || !t.sim) return; if (t.undieT > G.time) { t.hp = Math.max(1, t.hp); return; } if (by === t.id) by = null; const as = [...t.dmgBy].filter(([i, T]) => i !== by && i !== t.id && G.time - T < 12).map(x => x[0]).slice(0, 5); const m = { k: 'k', t: t.id, by, how: String(how), as, x: v.x, y: v.y, z: v.z, st: t.streak }; G.net.cast(m); C.died(m);
};
C.died = m => {
  const t = G.fighters.get(m.t), f = G.fighters.get(m.by); if (!t || t.dead) return; t.mid(a); const p = a.clone(); t.dead = true; t.hp = 0; t.deadT = G.time; t.dissolve = 0; t.drawTag(); const v = V(num(m.x, -40, 40), num(m.y, -20, 18), num(m.z, -40, 40)); if (!t.sc) t.limp(v, 99, p); t.by = m.by; t.dots = {}; t.dmgBy.clear(); t.deaths = (t.deaths || 0) + 1; const lost = t.streak; t.streak = 0; t.odT = 0; t.wardT = t.thornT = t.hasteT = t.hidT = t.iceT = t.fogT = t.undieT = t.pactT = t.slowT = 0;
  F.sparks(p, 70, t.color, 13, null, 1.2, .05); F.flare(p, 0xffffff, 2.4, .2); F.wave('dome', p, 3, .45, f ? f.W.col : 0xffffff); F.ring(t.pos, 5, t.color, .6); F.light(p, t.color, 140, .45); for (let i = 0; i < 24; i++) F.chunk(p.x, p.y + rand(-.6, .6), p.z, .13, t.color, 8, v.x * .3, v.z * .3); G.sfx('death', p, 1); G.render.shake(.5, p); G.arena.thrill(.8); G.sfx('cheer', null, .7);
  if (f) { f.kills++; f.streak++; if (f.sim && !f.dead) f.hp = Math.min(f.maxHp, f.hp + f.maxHp * .25); F.coins(p, f === G.me ? 9 : 5, f); }
  G.game.onDeath(t, f, m, lost); G.finish.begin(f, t);
};

// ---------- overdrive and abilities ----------
C.overdrive = f => { f.odT = G.time + 9; const p = f.mid(a).clone(); F.wave('beam', f.pos, .8, .6, 0xc06a18); F.wave('dome', p, 2.8, .5, 0xc87820); F.ring(f.pos, 5.5, 0xe08a28, .6); F.ringDust(f.pos, 26, 4); F.crack(f.pos, 2.4, 0xffa030); F.light(p, 0xffa030, 170, .6); G.sfx('overdrive', p, 1); G.render.shake(.5, p); G.arena.thrill(.6); if (f === G.me) { G.ui.call('OVERDRIVE', 'gold'); G.finish.hint(); G.slowmo(.35, .35); } if (f.sim) C.area(f, f.pos, 4.5, 'BODY', { m: { ...MOVES.BODY, d: 6, kb: 9 }, ub: 1 }); };
const NEED = new Set(['hook', 'blink', 'flurry', 'storm', 'drain', 'rain', 'swap', 'clones', 'arc']);
C.useAbility = (f, i) => {
  if (f.sc) return false;
  const id = f.equip?.[i], A = ABILS[id]; if (!A || !AB[id] || (f.cds[id] || 0) > G.time) return false; const t = C.target(f, 18) || C.nearest(f, 14, 1)[0]; if (!t && NEED.has(id)) { if (f === G.me) G.ui.toast('Nobody is close enough'); return false; }
  f.cds[id] = G.time + A.cd * (1 - f.up('cool')); if (t) f.yaw = Math.atan2(t.pos.x - f.pos.x, t.pos.z - f.pos.z); else if (f === G.me) f.yaw = G.cam.yaw; G.net.cast({ k: 'x', i: f.id, b: id, t: t?.id, y: f.yaw }); if (G.lock && G.lock.hid) G.lock = null; C.play(f, id, t); return true;
};
C.play = (f, id, t) => { if (!ABILS[id] || !f) return; f.start('X_' + id); f.str = ''; f.tgt = t; const n = f.n; AB[id](f, t, (s, fn) => G.after(s, () => { if (!f.dead && f.n === n && f.st === 'atk') fn(); })); if (f === G.me) G.ui.call(ABILS[id].name); G.sfx('cast', f.pos, .6); };
export const dmg = (d, o = {}) => ({ d, w: 2, st: .5, kb: 6, up: 5, rag: 1, n: 1, ab: 1, ...o });
export const AB = {
  quake(f, t, at) { at(.34, () => { const p = f.pos.clone(); F.crack(p, 4.6, 0xffa040, 9); F.ring(p, 8, 0xffc070, .7); F.ring(p, 5, 0xffffff, .4); F.ringDust(p, 50, 6); F.wave('dome', p, 5, .5, 0xffb060); F.light(a.copy(p).setY(1.2), 0xffa040, 170, .4); for (let i = 0; i < 34; i++) { const q = rand(6.28), r = rand(1, 5); F.chunk(p.x + Math.sin(q) * r, p.y + .1, p.z + Math.cos(q) * r, .26, 0x6a707a, 9); } G.sfx('slam', p, 1.2); G.render.shake(.9, p); G.render.hit(.6, p); G.arena.smash(p, 6, f); C.area(f, p, 6.2, 'X_quake', { m: dmg(22, { up: 12, kb: 4, rag: 1.4 }), ub: 1 }); }); },
  wave(f, t, at) { at(.26, () => { const p = f.mid(V()).clone(), dir = V(Math.sin(f.yaw), 0, Math.cos(f.yaw)), col = f.W.col, skip = new Set(), q = f.wm[0].quaternion.clone().setFromAxisAngle(V(0, 1, 0), f.yaw + Math.PI); const r = F.wave('slash', p.clone().addScaledVector(dir, .6), 2.6, 1.0, col, q, 1); if (r) r.v = dir.clone().multiplyScalar(26); G.sfx('wave', p, 1); G.render.shake(.3, p); let n = 0; const go = () => { if (n++ > 24) return; p.addScaledVector(dir, 26 * .035); if (Math.hypot(p.x, p.z) > 31.5) { F.sparks(p, 40, col, 12); F.dust(p, 12, 1.4); return; } F.sparks(p, 3, col, 4); F.dust(a.copy(p).setY(G.arena.floor(p.x, p.z)), 1, .9); if (n % 3 === 0) F.light(p, col, 50, .12); G.arena.smash(p, 2, f); C.area(f, p, 1.9, 'X_wave', { m: dmg(26, { kb: 10, up: 5 }), skip, dir: [dir.x, dir.z] }); G.after(.035, go); }; go(); }); },
  hook(f, t, at) { at(.2, () => { if (!t || t.dead) return; const p = f.body.J[5].clone(), q = t.mid(V()); for (let i = 0; i < 26; i++) { const k = i / 25; F.part(lerp(p.x, q.x, k), lerp(p.y, q.y, k) + Math.sin(k * 3.14) * .25, lerp(p.z, q.z, k), q.x - p.x, q.y - p.y, q.z - p.z, .26, 1.4, 1.1, .7, 1, .05, 0, 0, 0, 1, .6, .012); } F.sparks(q, 26, 0xffd9a0, 9); G.sfx('chain', q, 1); if (f.pos.distanceTo(t.pos) < 16) { const d = Math.max(0, Math.hypot(t.pos.x - f.pos.x, t.pos.z - f.pos.z) - 1.5); C.hit(f, t, 'X_hook', { m: dmg(10, { kb: -d * 1.9, up: 5.5, rag: .9 }), ub: 1 }); } }); },
  blink(f, t, at) { const p = f.mid(V()).clone(); F.ghost(f, f.color, .6); F.magic(p, 24, f.W.col, .8, 2); G.sfx('blink', p, .9); if (!t) return; at(.1, () => { const y = t.yaw, q = V(t.pos.x - Math.sin(y) * 1.4, t.pos.y, t.pos.z - Math.cos(y) * 1.4); G.arena.collide(q, .42); f.pos.copy(q); f.netP.copy(q); f.yaw = f.dyaw = Math.atan2(t.pos.x - q.x, t.pos.z - q.z); f.vel.set(0, 0, 0); f.mid(a); F.bolt(p, a.clone(), f.W.col, .05, .2); F.magic(a, 24, f.W.col, .8, 2); C.arc(f, a, f.W.col, 2.4); C.hit(f, t, 'X_blink', { m: dmg(28, { kb: 9, up: 5 }), ub: 1 }); }); },
  cry(f, t, at) { at(.24, () => { const p = f.mid(V()).clone(); f.cryT = G.time + 6; if (f.sim) f.hp = Math.min(f.maxHp, f.hp + f.maxHp * .22); for (let i = 0; i < 3; i++) G.after(i * .13, () => F.wave('dome', p, 4 + i, .5, 0xff5040)); F.ring(f.pos, 7, 0xff6040, .6); F.ringDust(f.pos, 30, 5); G.sfx('roar', p, 1); G.render.shake(.6, p); G.render.hit(.4, p); G.arena.thrill(.5); C.area(f, f.pos, 5, 'X_cry', { m: dmg(6, { kb: 13, up: 5, rag: .9 }), ub: 1 }); }); },
  spikes(f, t, at) { at(.26, () => { const dir = V(Math.sin(f.yaw), 0, Math.cos(f.yaw)), skip = new Set(), o = f.pos.clone(); G.sfx('slam', o, .8); for (let i = 1; i < 10; i++) G.after(i * .05, () => { const p = o.clone().addScaledVector(dir, i * 1.55); if (Math.hypot(p.x, p.z) > 31) return; p.y = G.arena.floor(p.x, p.z); G.spike(p, f.yaw, 1 + i * .06); F.crack(p, 1.3, 0xffa040, 5); F.dust(p, 6, 1, 3); for (let k = 0; k < 4; k++) F.chunk(p.x, p.y + .2, p.z, .2, 0x6a707a, 7); G.sfx('wall', p, .45, rand(.9, 1.3)); G.render.shake(.2, p); G.arena.smash(p, 1.5, f); C.area(f, p, 1.5, 'X_spikes', { m: dmg(28, { kb: 2, up: 12.5, rag: 1.4 }), ub: 1, skip }); }); }); },
  meteor(f, t, at) { const from = f.pos.clone(); G.sfx('launch', from, 1); F.ring(from, 4, 0xff8030, .5); F.crack(from, 1.8); let n = 0; const go = () => { n += 1 / 45; const k = Math.min(1, n / .9); if (f.dead || f.st !== 'atk') return; const to = V(t && !t.dead ? t.pos.x : from.x + Math.sin(f.yaw) * 6, 0, t && !t.dead ? t.pos.z : from.z + Math.cos(f.yaw) * 6); const e = k * k * (3 - 2 * k); f.pos.set(lerp(from.x, to.x, e), from.y + (k < .55 ? Math.sin(k / .55 * 1.57) * 8 : 8 * (1 - ((k - .55) / .45) ** 2)), lerp(from.z, to.z, e)); f.vel.set(0, 0, 0); f.netP.copy(f.pos); f.mid(a); if (k > .5) { F.fire(a, 5, 1.1); F.light(a, 0xff7a20, 90, .15); } if (k < 1) return G.after(1 / 45, go);
    f.pos.y = G.arena.support(f.pos.x, f.pos.z, f.pos.y + .5); const p = f.pos.clone(); F.crack(p, 5, 0xff5a10, 10); F.ring(p, 9, 0xff8a30, .7); F.wave('dome', p, 5.5, .5, 0xff7a20); F.wave('beam', p, 2, .5, 0xff7a20); F.ringDust(p, 46, 6); F.fire(p, 50, 2.6, 0xff6a1c, 5); F.light(a.copy(p).setY(1.5), 0xff7a20, 220, .6); for (let i = 0; i < 34; i++) F.chunk(p.x, p.y + .2, p.z, .28, 0x5f646d, 11); G.sfx('explode', p, 1.2); G.render.shake(1, p); G.render.hit(.8, p); G.arena.thrill(.5); G.arena.smash(p, 6, f); C.area(f, p, 5, 'X_meteor', { m: dmg(40, { kb: 10, up: 9, rag: 1.4 }), ub: 1 }); }; at(.12, go); },
  flurry(f, t, at) { if (!t) return; const n = 8; for (let i = 0; i < n; i++) at(.1 + i * .11, () => { if (t.dead) return; F.ghost(f, f.W.col, .35); const an = i * 2.4 + f.yaw, q = V(t.pos.x + Math.sin(an) * 1.5, Math.max(t.pos.y, 0), t.pos.z + Math.cos(an) * 1.5); G.arena.collide(q, .42); q.y = Math.max(G.arena.floor(q.x, q.z), t.pos.y); f.mid(a); const old = a.clone(); f.pos.copy(q); f.netP.copy(q); f.vel.set(0, 0, 0); f.yaw = f.dyaw = Math.atan2(t.pos.x - q.x, t.pos.z - q.z); f.mid(a); F.bolt(old, a.clone(), f.W.col, .035, .08); C.arc(f, t.mid(b), f.W.col, 1.9); G.sfx('swing', q, .8, 1.4); const last = i === n - 1; C.hit(f, t, 'X_flurry', { m: dmg(last ? 16 : 5, last ? { kb: 14, up: 6 } : { w: 1, kb: .3, up: 2.4, rag: .6 }), ub: 1 }); }); },
  storm(f, t, at) { at(.34, () => { G.sfx('thunder', f.pos, 1); G.render.shake(.5, f.pos); F.wave('beam', f.pos, .8, .4, 0x7cc4ff); C.nearest(f, 16, 3).forEach((q, i) => G.after(.12 * i + .05, () => { const p = q.pos.clone(), top = V(p.x + rand(-3, 3), 17, p.z + rand(-3, 3)); for (let k = 0; k < 3; k++) G.after(k * .05, () => F.bolt(top, p.clone(), 0x8ecbff, .13, .9)); F.crack(p, 1.9, 0x5ab0ff); F.ring(p, 4, 0x7cc4ff, .45); F.light(a.copy(p).setY(p.y + 1.5), 0x9ad2ff, 240, .35); F.sparks(a, 50, 0x8ecbff, 12); G.sfx('zap', p, 1); G.render.shake(.45, p); C.hit(f, q, 'X_storm', { m: dmg(32, { kb: 3, up: 8, rag: 1.2 }), ub: 1 }); })); }); },
};

// ---------- messages from other machines ----------
C.message = (m, from) => {
  const own = id => { const f = G.fighters.get(id); return f && f.owner === from && !f.sim ? f : null; }, f = own(m.i);
  switch (m.k) {
    case 'a': if (f && !f.dead && MOVES[m.m] && !MOVES[m.m].ab && MOVES[m.m].t) { if (f.body.rag) { f.netRag = false; f.rise(0); } f.yaw = num(m.y, -99, 99); f.netYaw = f.yaw; f.start(m.m, { late: .03 }); } break;
    case 'c': if (f) { f.charge = num(m.c, 0, 1); f.holding = false; } break; case 'd': if (f && !f.dead && !f.body.rag) f.roll(num(m.x, -1, 1), num(m.z, -1, 1)); break;
    case 'sl': if (f && f.mv?.slam) { f.pos.set(num(m.x, -40, 40), num(m.y, 0, 40), num(m.z, -40, 40)); f.netP.copy(f.pos); f.landed = true; f.T = f.T.slice(); f.T[1] = f.mt; f.T[2] = f.mt + .22; f.T[3] = f.mt + .42; C.slamLand(f); } break;
    case 'x': if (f && !f.dead && Object.hasOwn(ABILS, m.b)) { f.yaw = f.netYaw = num(m.y, -99, 99); C.play(f, m.b, G.fighters.get(m.t)); } break; case 'pa': if (f && !f.dead && !f.body.rag) { f.yaw = f.netYaw = num(m.y, -99, 99); f.showParry(); } break; case 'od': if (f) C.overdrive(f); break; case 'bu': if (f) { f.go('free'); C.burst(f); } break;
    case 'bo': { const p = G.fighters.get(m.a), q = G.fighters.get(m.b); if (p && q) C.zap(p, q); break; }
    case 'h': if (G.fighters.get(m.a)?.owner === from) C.receive(m); break; case 'r': if (own(m.t)) C.result({ ...m, x: num(m.x, -40, 40), y: num(m.y, -20, 18), z: num(m.z, -40, 40), r: num(m.r, 0, 3), s: num(m.s, 0, 2), d: num(m.d, 0, 300), ch: num(m.ch, 0, 1), sl: num(m.sl, 0, 4), fz: num(m.fz, 0, 2) }); break;
    case 'w': { const t = own(m.t); if (t) { t.hp = num(m.h, 0, 9999); C.splatFx(t, t.body.J[0], num(m.d, 0, 40)); } break; } case 'k': if (own(m.t)) C.died(m); break;
    case 'fi': if (f) G.finish.hear(f, G.fighters.get(m.t), m); break;
    case 'b': if (f) G.game.revive(f, num(m.x, -32, 32), num(m.z, -32, 32)); break;
  }
};
