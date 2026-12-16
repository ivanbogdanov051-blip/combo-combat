// What the deep combos do besides the swing itself: shock waves, cracks, lightning and cuts that fly.
// Every machine plays the show, but only the owner's machine deals the hits (C.hit checks that).
import { G, V, rand } from './core.js';
import { C, SHOW, dmg } from './combat.js';
import { fwd, during, boom } from './abilities.js';

const F = G.fx, a = V(), b = V();
const ahead = (f, l) => { const p = f.pos.clone().addScaledVector(fwd(f.yaw), l), r = Math.hypot(p.x, p.z); if (r > 30.5) { p.x *= 30.5 / r; p.z *= 30.5 / r; } p.y = G.arena.support(p.x, p.z, f.pos.y + .4); return p; };
const hop = f => { F.ring(f.pos, 2.4, f.W.col, .35); F.dust(f.pos, 8, 1, 3); G.sfx('jump', f.pos, .6); };
const spiral = (f, dur, col) => during(dur, (dt, age) => { if (f.dead || f.st !== 'atk') return false; f.mid(a); const q = age * 24; for (const s of [0, Math.PI]) F.sparks(b.set(a.x + Math.sin(q + s) * 1.1, a.y - .5 + age * 2, a.z + Math.cos(q + s) * 1.1), 2, col, 2.5); });
const ghosts = (f, col, dur) => { let t = 0; during(dur, dt => { if (f.dead || f.st !== 'atk') return false; if ((t -= dt) < 0) { t = .05; F.ghost(f, col, .28); } }); };

Object.assign(SHOW, {
  XA: { s: hop, e(f) { const p = ahead(f, 1.4); boom(p, 2.4, f.W.col, 1.2); F.crack(p, 2.6, 0xff7a2a); G.sfx('slam', p, .9); } },
  XB: { s(f) { hop(f); ghosts(f, f.color, .4); spiral(f, .35, f.color); G.sfx('launch', f.pos, .6, 1.2); } },
  // the floor splits open ahead
  XC: { e(f) { const y = f.yaw, o = f.pos.clone(), skip = new Set(); G.sfx('slam', o, 1); G.render.shake(.5, o); for (let i = 1; i < 8; i++) G.after(i * .045, () => { const p = o.clone().addScaledVector(fwd(y), .6 + i * 1.25); if (Math.hypot(p.x, p.z) > 31) return; p.y = G.arena.floor(p.x, p.z); if (Math.abs(p.y - o.y) > 1.5) return; if (i % 2) F.crack(p, 1.6, 0xff8a30, 5); F.fire(p, 7, 1, 0xff7a20, 4); F.dust(p, 4, 1, 3); for (let k = 0; k < 4; k++) F.chunk(p.x, p.y + .2, p.z, .2, 0x6a707a, 7); if (i % 2) G.sfx('wall', p, .35, rand(.9, 1.3)); G.render.shake(.14, p); G.arena.smash(p, 1.4, f); C.area(f, p, 1.3, 'XC', { m: dmg(16, { kb: 3, up: 9.5, rag: 1.2 }), skip, dir: [Math.sin(y), Math.cos(y)] }); }); } },
  XD: { s(f) { const d = fwd(f.yaw), p = f.mid(V()).addScaledVector(d, 1.3); F.wave('dome', p, 1.9, .3, f.color); F.flare(p, 0xffffff, 1.2, .12); F.sparks(p, 26, 0xffe0b0, 13, d, .5); F.ringDust(f.pos, 12, 2.4); G.sfx('burst', p, .6, 1.2); G.render.shake(.22, p); } },
  // a crossed cut that flies on
  XE: { e(f) { const y = f.yaw, d = fwd(y), p = f.mid(V()).addScaledVector(d, .8), col = f.W.col, skip = new Set(); for (const s of [.75, -.75]) { const q = f.wm[0].quaternion.clone().setFromAxisAngle(V(0, 1, 0), y + Math.PI); q.multiply(q.clone().setFromAxisAngle(V(0, 0, 1), s)); const r = F.wave('slash', p, 2, .55, col, q, 1); if (r) r.v = d.clone().multiplyScalar(22); } G.sfx('wave', p, .8, 1.2); during(.42, dt => { p.addScaledVector(d, 22 * dt); if (Math.hypot(p.x, p.z) > 31.4) return false; F.sparks(p, 3, col, 4); C.area(f, p, 1.5, 'XE', { m: dmg(16, { kb: 11, up: 5, rag: 1 }), skip, dir: [d.x, d.z] }); }); } },
  XF: { s: hop, e(f) { const p = ahead(f, 1.5); boom(p, 2, f.color); F.crack(p, 2.1, 0xff7a2a); G.sfx('slam', p, .7, 1.2); } },
  XG: { s(f) { hop(f); f.mid(a); F.wave('beam', f.pos, .7, .35, f.color); ghosts(f, f.color, .3); } },
  // gone, and back behind them
  XH: { s(f, t) { f.mid(a); F.ghost(f, f.W.col, .5); F.magic(a, 20, f.W.col, .7, 2); G.sfx('blink', f.pos, .8); if (!t || t.dead || t.pos.distanceTo(f.pos) > 12) return; const old = a.clone(); t.mid(b); const x = b.x - f.pos.x, z = b.z - f.pos.z, l = Math.hypot(x, z) || 1; f.pos.set(b.x + x / l * 1.35, Math.max(f.pos.y, b.y - 1.15), b.z + z / l * 1.35); G.arena.collide(f.pos, .42); f.netP.copy(f.pos); f.vel.set(0, 1.5, 0); f.lv = 0; f.yaw = f.dyaw = Math.atan2(b.x - f.pos.x, b.z - f.pos.z); f.mid(a); F.bolt(old, a.clone(), f.W.col, .05, .15); F.magic(a, 20, f.W.col, .7, 2); } },
  XI: { s(f) { const p = ahead(f, 1); F.dust(p, 14, 1, 4); F.ring(p, 2.2, f.color, .35); } },
  // rock comes up around the weapon
  XJ: { e(f) { const p = ahead(f, 1.1), y = f.yaw; boom(p, 2.8, 0xffa040, 1.3); F.crack(p, 3.2, 0xff8a30, 8); G.sfx('slam', p, 1.1); G.render.hit(.35, p); for (let i = 0; i < 7; i++) G.after(i * .025, () => { const q = y + i / 7 * 6.28, g = V(p.x + Math.sin(q) * 1.7, p.y, p.z + Math.cos(q) * 1.7); if (Math.hypot(g.x, g.z) < 31) G.spike(g, q, .75); }); G.arena.smash(p, 3, f); C.area(f, p, 3, 'XJ', { m: dmg(22, { kb: 5, up: 11.5, rag: 1.4 }) }); } },
  XK: { s(f) { hop(f); F.wave('beam', f.pos, .9, .45, f.W.col); spiral(f, .42, f.W.col); } },
  XL: { s(f) { hop(f); F.wave('beam', f.pos, .9, .45, f.color); ghosts(f, f.color, .35); spiral(f, .3, f.color); } },
  XM: { s(f) { G.sfx('dodge', f.pos, .6); let t = 0; during(.5, dt => { if (f.dead || f.mvId !== 'XM' || f.st !== 'atk') return false; if ((t -= dt) < 0) { t = .1; F.ringDust(f.pos, 5, 1.6); F.ring(f.pos, 2.8, f.color, .3); } }); }, e(f) { F.ring(f.pos, 4.4, f.color, .45); F.ringDust(f.pos, 18, 3); } },
  XN: { s(f) { G.sfx('wall', f.pos, .4, 1.5); during(.16, () => { if (f.st !== 'atk') return false; f.weaponTip(a); a.y = G.arena.support(a.x, a.z, f.pos.y + .4) + .06; F.sparks(a, 9, 0xffc070, 8); F.fire(a, 3, .6); }); }, e(f) { f.weaponTip(a); F.fire(a, 18, 1.2); F.wave('beam', ahead(f, 1.3), .8, .4, f.W.col); } },
  // a ring of cuts that runs outwards
  XO: { e(f) { const p = f.pos.clone(), skip = new Set(f.hits), col = f.W.col; F.ring(p, 6.6, col, .5); F.ring(p, 5, 0xffffff, .35); F.ringDust(p, 30, 4.5); F.wave('slash', f.mid(a), 5.4, .4, col); F.light(a, col, 110, .3); G.sfx('wave', p, 1, .9); G.render.shake(.35, p); during(.24, (dt, age) => { const R = 1.8 + age * 16; for (let i = 0; i < 8; i++) { const q = rand(6.28); F.sparks(a.set(p.x + Math.sin(q) * R, p.y + .9, p.z + Math.cos(q) * R), 1, col, 4); } C.area(f, p, Math.min(R, 5.2), 'XO', { m: dmg(18, { kb: 13, up: 5.5, rag: 1 }), skip }); }); } },
  XP: { s(f) { spiral(f, .45, f.W.col); ghosts(f, f.W.col, .45); }, e(f) { const p = ahead(f, .8); if (f.pos.y - p.y < 1) { F.crack(p, 1.8, 0xff7a2a); F.ringDust(p, 16, 3); G.sfx('thud', p, .8); } } },
  XQ: { s(f) { f.mid(a); F.wave('dome', a, 1.8, .3, f.color); ghosts(f, f.color, .3); } },
  // the cuts open after you have passed
  XR: { s(f) { G.sfx('blink', f.pos, .8, 1.3); ghosts(f, f.W.col, .2); f.mid(a); f.cutAt = a.clone(); }, e(f) { const o = f.cutAt || f.mid(V()).clone(), p = f.mid(V()).clone(), hits = [...f.hits], col = f.W.col; F.bolt(o, p, col, .03, .04); F.flare(p, 0xffffff, 1, .12); G.after(.3, () => { for (let i = 0; i < 4; i++) F.wave('slash', o.clone().lerp(p, (i + .5) / 4), rand(1.4, 2), .3, i % 2 ? col : 0xffffff, f.wm[0].quaternion.clone().setFromAxisAngle(V(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize(), rand(3)), 1); G.sfx('hit2', p, .8, 1.3); for (const id of hits) { const t = G.fighters.get(id); if (t && !t.dead && !f.dead) C.hit(f, t, 'XR', { m: dmg(27, { kb: 6, up: 7, rag: 1.2 }) }); } }); } },
  XS: { s(f) { hop(f); ghosts(f, 0xff8a30, .45); during(.4, () => { if (f.dead || f.st !== 'atk') return false; F.fire(f.body.J[14], 2, .6); }); } },
  // lightning on the one you countered
  XT: { s(f) { f.weaponTip(a); F.bolt(V(a.x + rand(-2, 2), a.y + 13, a.z + rand(-2, 2)), a.clone(), 0xffe08a, .09, .7); G.sfx('thunder', f.pos, .9); }, e(f) { const p = ahead(f, 1.9), top = V(p.x + rand(-2, 2), 17, p.z + rand(-2, 2)); for (let i = 0; i < 4; i++) G.after(i * .045, () => F.bolt(top, p.clone(), i % 2 ? 0xffffff : 0xffd060, .14, .9)); boom(p, 3.2, 0xffd060, 1.2); F.crack(p, 3, 0xffc040, 8); F.wave('beam', p, 1.5, .5, 0xffd060); G.sfx('zap', p, 1); G.sfx('slam', p, .9); G.render.hit(.5, p); G.arena.thrill(.4); C.area(f, p, 3.1, 'XT', { m: dmg(28, { kb: 8, up: 10, rag: 1.4 }) }); } },
});
