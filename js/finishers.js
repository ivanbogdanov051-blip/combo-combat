// Finishers: a whole scene after a knockout in Overdrive. The killer's machine decides that one starts and where, and
// tells everybody. Then every machine plays the same timeline. Only the killer's machine deals the hits of the shock.
// A scene has its own space: the victim stands at 0, z points from the killer to the victim, x to the side, y up.
import * as THREE from '../lib/three.js';
import { G, V, clamp, lerp, rand, smooth, angDiff, r2 } from './core.js';
import { MOVES, FINS } from './data.js';
import { C, dmg } from './combat.js';
import { during, ground } from './abilities.js';
import { N, mk, REST, STANCE } from './anim.js';
import { PER, MAXF } from './rig.js';
import { KINDS } from './steel.js';

export const F = G.fx, Q = G.finish = {}, a = V(), b = V(), c = V(), UP = V(0, 1, 0), PI = Math.PI, sin = Math.sin, cos = Math.cos, WHITE = 0xffffff;
const live = new Set(); let watch = null;
for (const k in FINS) MOVES['Z_' + k] = { name: FINS[k].name, an: 'h1', t: [.1, .2, .3, .4], d: 0, r: 1, arc: 180, st: .5, kb: 6, up: 5, lg: 0, w: 2, n: 1, ab: 1 };

// ---------- poses ----------
export const pz = o => mk(REST, o); const p = pz, legs = { fL: [.18, .07, .55], fR: [-.2, .07, -.6] };
export const K = {
  guard: mk(STANCE.fist), stand: p({ hip: [0, .92, 0], c: [-.06, 0, 0], R: [-.42, -.36, .02], L: [.42, -.36, .02], fL: [.17, .07, .03], fR: [-.17, .07, -.03] }),
  shove: p({ hip: [0, .74, .18], c: [.22, 0, 0], R: [-.12, .16, .6], L: [.12, .16, .6], fL: [.18, .07, .5], fR: [-.2, .07, -.45] }),
  slide: p({ hip: [0, .6, -.12], hr: [.25, -.3, 0], c: [.5, -.25, 0], h: [-.6, 0], R: [-.55, -.05, -.25], L: [.16, -.6, .34], fL: [.24, .07, .5], fR: [-.28, .07, -.42] }),
  wind: p({ hip: [0, .64, -.16], hr: [.05, -.6, 0], c: [.12, -1, 0], h: [-.05, .8], R: [-.5, .06, -.36], L: [.16, .22, .55], fL: [.22, .07, .46], fR: [-.28, .07, -.52] }),
  fly: p({ hip: [0, .8, .1], hr: [.6, -.3, 0], c: [.3, -.8, 0], h: [-.5, .4], R: [-.52, .12, -.32], L: [.32, .05, .38], fL: [.12, .34, .3], fR: [-.14, .3, -.66], pR: .8 }),
  punch: p({ hip: [0, .7, .26], c: [.25, .95, 0], h: [-.1, -.7], R: [-.1, .16, .64], L: [.46, -.05, -.2], ...legs }),
  jabL: p({ hip: [0, .78, .12], c: [.2, -.6, 0], h: [-.1, .4], L: [.16, .2, .62], R: [-.2, .18, .2], fL: [.18, .07, .4], fR: [-.2, .07, -.4] }),
  jabR: p({ hip: [0, .78, .12], c: [.2, .65, 0], h: [-.1, -.4], R: [-.16, .2, .62], L: [.2, .18, .2], fL: [.18, .07, .4], fR: [-.2, .07, -.4] }),
  low: p({ hip: [0, .5, 0], hr: [.15, 0, 0], c: [.55, -.4, 0], h: [-.45, 0], R: [-.34, -.36, .1], L: [.3, -.2, .34], fL: [.2, .07, .28], fR: [-.22, .07, -.28] }),
  upper: p({ hip: [0, 1, .12], c: [-.35, .5, 0], h: [-.4, 0], R: [-.08, .7, .24], L: [.4, -.3, -.1], fL: [.15, .07, .2], fR: [-.15, .16, -.22] }),
  kickup: p({ hip: [0, .93, -.06], hr: [-.35, 0, 0], c: [-.3, .2, 0], h: [.2, 0], R: [-.55, -.1, -.2], L: [.5, .05, .25], fL: [.1, .07, -.02], fR: [-.08, 1.6, .42] }),
  tuck: p({ hip: [0, .95, 0], c: [.25, 0, 0], h: [-.5, 0], R: [-.5, .1, -.1], L: [.5, .1, -.1], fL: [.15, .55, .25], fR: [-.15, .32, -.2], pL: .4, pR: .7 }),
  axe: p({ hip: [0, .95, 0], hr: [-.3, 0, 0], c: [-.1, 0, 0], h: [.3, 0], R: [-.6, .25, -.1], L: [.6, .25, -.1], fL: [.14, .3, -.25], fR: [-.08, 1.72, .2] }),
  dive: p({ hip: [0, .95, 0], hr: [-.2, 0, 0], c: [-.1, 0, 0], h: [.45, 0], R: [-.55, .42, -.2], L: [.55, .42, -.2], fL: [.16, .62, .12], fR: [-.06, .02, .18], pL: .6, pR: .5 }),
  fists: p({ hip: [0, .46, 0], hr: [.1, 0, 0], c: [.95, 0, 0], h: [-.5, 0], R: [-.12, -.3, .54], L: [.12, -.3, .54], fL: [.24, .07, .3], fR: [-.24, .07, -.36] }),
  over: p({ hip: [0, .95, 0], c: [-.5, 0, 0], h: [.2, 0], R: [-.1, .66, -.02], L: [.1, .66, -.02], fL: [.14, .45, -.3], fR: [-.14, .42, -.38], pL: .7, pR: .7 }),
  sky: p({ hip: [0, .92, 0], c: [-.2, 0, 0], h: [-.35, 0], R: [-.2, .74, .08], L: [.2, .74, .08], fL: [.2, .07, .16], fR: [-.2, .07, -.14] }),
  hold: p({ hip: [0, .9, -.04], c: [-.25, 0, 0], h: [-.3, 0], R: [-.05, .66, .2], L: [.07, .6, .24], fL: [.22, .07, .28], fR: [-.22, .07, -.26] }),
  chop: p({ hip: [0, .58, .16], c: [.6, 0, 0], h: [-.35, 0], R: [-.05, -.06, .66], L: [.07, -.1, .62], fL: [.24, .07, .56], fR: [-.24, .07, -.5] }),
  one: p({ hip: [0, .9, 0], c: [-.12, .15, 0], h: [-.4, 0], R: [-.3, .76, .06], L: [.4, -.3, -.06], fL: [.18, .07, .14], fR: [-.18, .07, -.12] }),
  walkA: p({ hip: [0, .9, 0], c: [.02, .12, 0], R: [-.36, -.36, .22], L: [.36, -.38, -.14], fL: [.1, .07, .3], fR: [-.1, .12, -.3], pR: .4 }),
  walkB: p({ hip: [0, .9, 0], c: [.02, -.12, 0], R: [-.36, -.38, -.14], L: [.36, -.36, .22], fR: [-.1, .07, .3], fL: [.1, .12, -.3], pL: .4 }),
  flick0: p({ hip: [0, .9, .02], c: [.06, .25, 0], h: [.1, 0], R: [-.2, .3, .46], L: [.34, -.4, -.12], fL: [.15, .07, .14], fR: [-.15, .07, -.12] }),
  flick1: p({ hip: [0, .9, .04], c: [.08, .42, 0], h: [.08, 0], R: [-.12, .33, .66], L: [.34, -.4, -.12], fL: [.15, .07, .16], fR: [-.15, .07, -.12] }),
  swing: p({ hip: [0, .7, -.2], hr: [-.3, 0, 0], c: [-.05, 0, 0], h: [.1, 0], R: [-.12, -.06, .62], L: [.12, -.06, .62], fL: [.24, .07, .12], fR: [-.24, .07, .1] }),
  cool: p({ hip: [0, .92, 0], c: [-.05, .1, 0], h: [.18, 0], R: [.1, -.02, .34], L: [-.1, .04, .37], fL: [.2, .07, .02], fR: [-.2, .07, 0] }),
  snap: p({ hip: [0, .92, 0], c: [-.05, .2, 0], h: [.12, .3], R: [-.5, .34, .22], L: [.38, -.36, .04], fL: [.2, .07, .02], fR: [-.2, .07, 0] }),
  cast: p({ hip: [0, .74, .16], c: [.2, .4, 0], h: [-.1, -.3], R: [-.16, .2, .64], L: [.4, .05, -.1], fL: [.2, .07, .5], fR: [-.22, .07, -.46] }),
  // the victim
  daze: p({ hip: [0, .84, -.02], hr: [0, 0, .06], c: [.36, .15, .12], h: [.5, .2], R: [-.3, -.46, .14], L: [.34, -.42, .2], fL: [.18, .07, .14], fR: [-.17, .07, -.12] }),
  daze2: p({ hip: [.05, .82, .03], hr: [0, 0, -.08], c: [.3, -.2, -.12], h: [.45, -.25], R: [-.36, -.42, .2], L: [.3, -.46, .1], fL: [.18, .07, .06], fR: [-.2, .07, -.04] }),
  fold: p({ hip: [0, .9, -.24], hr: [.25, 0, 0], c: [.95, 0, 0], h: [.4, 0], R: [-.25, -.02, .56], L: [.25, -.02, .56], fL: [.15, .14, .3], fR: [-.15, .16, .24] }),
  float: p({ hip: [0, .95, 0], hr: [-.35, 0, 0], c: [-.5, 0, 0], h: [-.6, 0], R: [-.6, -.05, -.2], L: [.6, -.05, -.2], fL: [.17, .16, -.3], fR: [-.17, .24, -.12], pL: .8, pR: .8 }),
  jerk: p({ hip: [0, .95, -.1], hr: [.2, .3, 0], c: [.5, .4, 0], h: [-.4, .5], R: [-.6, .15, .1], L: [.5, .2, .3], fL: [.2, .2, .1], fR: [-.2, .14, -.2], pL: .5, pR: .8 }),
  flat: p({ hip: [0, .95, 0], c: [-.1, 0, 0], h: [-.3, 0], R: [-.3, .68, -.05], L: [.3, .68, -.05], fL: [.1, .05, 0], fR: [-.1, .05, 0] }),
  shock: p({ hip: [0, .88, -.05], c: [-.2, 0, 0], h: [-.2, 0], R: [-.4, .3, .34], L: [.42, .2, .36], fL: [.2, .07, .12], fR: [-.2, .07, -.1] }),
};
// a track: [time, pose, z, more]. more: x, y, r (turn), fl (somersault), e (how it gets there: i slow start, o slow end, l even, s soft)
export const EASE = { i: t => t * t * t, o: t => 1 - (1 - t) ** 3, l: t => t, s: smooth };
export const track = L => { let q = { x: 0, y: 0, r: 0, fl: 0 }; return L.map(([t, pose, z, o = {}]) => { q = { ...q, e: 's', ...o, t, z, p: pose }; return q; }); };
const still = () => ({ P: new Float32Array(N), x: 0, y: 0, z: 0, r: 0, fl: 0 });
function read(S, L, out) {
  let i = 0; while (i < L.length - 1 && L[i + 1].t <= S.age) i++; const A = L[i], B = L[Math.min(L.length - 1, i + 1)], k = A === B ? 0 : EASE[B.e](clamp((S.age - A.t) / (B.t - A.t))); for (const n of ['x', 'y', 'z', 'r', 'fl']) out[n] = lerp(A[n], B[n], k);
  const p0 = K[typeof A.p === 'function' ? A.p(S) : A.p], p1 = K[typeof B.p === 'function' ? B.p(S) : B.p]; for (let n = 0; n < N; n++) out.P[n] = lerp(p0[n], p1[n], k); out.P[32] += out.fl;
}
// The body follows its pose like on a spring: snaps overshoot a little and settle, which makes every move feel heavier.
// Feet, turns and somersaults are taken as they are, so nothing slides. jit: a tremble while power builds up
const FIX = new Set([17, 18, 19, 20, 21, 22, 31, 32]);
function spring(o, dt, jit) {
  if (!o.Q) { o.Q = Float32Array.from(o.P); o.U = new Float32Array(N); } const Q0 = o.Q, U = o.U, P = o.P, n = Math.ceil(Math.min(dt, .05) / .008), h = Math.min(dt, .05) / Math.max(1, n), w = 58, z = .56;
  for (let s = 0; s < n; s++) for (let i = 0; i < N; i++) { if (FIX.has(i)) { Q0[i] = P[i]; U[i] = 0; continue; } U[i] += (w * w * (P[i] - Q0[i]) - 2 * z * w * U[i]) * h; Q0[i] += U[i] * h; }
  if (jit > .002) for (const i of [6, 7, 11, 12, 13, 14, 15, 16]) Q0[i] += rand(-jit, jit);
}

// ---------- one running scene ----------
class Scene {
  constructor(id, f, t, o, yaw, show) {
    Object.assign(this, { id, f, t, yaw, show, age: 0, ev: 0, rate: 1, hold: 0, jit: 0, tr: [{}, {}, {}, {}], jp: [V(), V(), V(), V()], I: FINS[id], W: SCENES[id], k: still(), v: still(), side: 1, col: FINS[id].col }); this.o = V(o.x, 0, o.z); this.d = V(sin(yaw), 0, cos(yaw)); this.x = V(this.d.z, 0, -this.d.x); this.fear = new Map(); this.home = f.pos.clone(); this.n = 0;
    this.q = new THREE.Quaternion().setFromUnitVectors(UP, this.d); t.mid(a); this.k0 = f.pos.clone(); this.v0 = V(a.x, t.body.rag ? t.pos.y : a.y - 1.15, a.z); this.boomAt = this.W.boom;
    if (f.body.rag) f.body.rise(); if (t.body.rag) t.body.rise(); for (const w of [f, t]) { w.sc = this; w.go('fin'); w.n = (w.n || 0) + 1; w.hs = 0; w.vel.set(0, 0, 0); w.str = ''; w.buf = null; w.dissolve = 0; w.gone = false; } f.odT = 0; f.hidT = f.fogT = 0; t.deadT = G.time;
    // the camera stands on the side with more room
    const free = s => { let n = 0; for (const [, p] of this.W.cam) if (!blocked(this.at(p[2], p[0] * s, 0), .5)) n++; return n; }; if (free(-1) > free(1)) this.side = -1;
  }
  at(z, x = 0, y = 0) { const X = this.o.x + this.d.x * z + this.x.x * x, Z = this.o.z + this.d.z * z + this.x.z * x; return V(X, G.arena.floor(X, Z) + y, Z); }
  get held() { return this.t && this.t.sc === this; }
  hand(l) { return this.f.body.J[l ? 5 : 8]; }
  foot() { return this.f.body.J[14]; }
  vic() { return this.held ? this.t.mid(V()) : this.at(0, 0, 1.15); }
  put(w, s, start, k, dt, turn) {
    const g = this.at(s.z, s.x, s.y); if (k < 1) g.lerpVectors(start, g, smooth(k)); w.vel.subVectors(g, w.pos).multiplyScalar(1 / Math.max(dt, .001)); if (w.vel.lengthSq() > 900) w.vel.setLength(30); w.pos.copy(g); w.yaw = w.dyaw = this.yaw + turn + s.r; w.grounded = s.y < .05; w.netP.copy(g); w.spd = 0;
  }
  step(dt) {
    const { f, t, W } = this; let r = 1; if (W.slow) for (const [a0, a1, k] of W.slow) if (this.age >= a0 && this.age < a1) r = Math.min(r, k); if (this.hold > 0) { this.hold -= dt; r = Math.min(r, .03); } this.rate = r; const sd = dt * r; this.age += sd;
    read(this, W.K, this.k); if (this.held) read(this, W.V, this.v); W.over?.(this, this.age); spring(this.k, sd, this.jit); if (this.held) spring(this.v, sd, 0); this.jit *= Math.exp(-dt * 5); this.put(f, this.k, this.k0, this.age / .2, dt, 0); if (f.sim && !this.show) f.inv = Math.max(f.inv, G.time + .35); if (this.held) { this.put(t, this.v, this.v0, this.age / .28, dt, PI); t.deadT = G.time; }
    const sp = f.vel.length(); if (sp > 11 && this.age - (this.gh || 0) > .035) { this.gh = this.age; F.ghost(f, W.col, .3); } this.limbs(dt);
    while (this.ev < W.E.length && W.E[this.ev][0] <= this.age) { W.E[this.ev++][1](this); if (f.sc !== this) return; } W.live?.(this, this.age, sd); if (this.age >= W.end) this.stop();
  }
  // fists and feet that move fast leave streaks
  limbs(dt) { const J = this.f.body.J; for (let i = 0; i < 4; i++) { const e = [5, 8, 11, 14][i], m = e - 1, q = this.jp[i], v = J[e].distanceTo(q) / Math.max(dt, .001); if (this.jok && v > 7.5 && v < 140 && !this.f.gone) F.trail(this.tr[i], b.copy(J[m]).lerp(J[e], .45), a.subVectors(J[e], J[m]).multiplyScalar(.4).add(J[e]), this.W.col, .17); q.copy(J[e]); } this.jok = 1; }
  // everything stops for a moment: the hit lands
  freeze(s, n = .6) { this.hold = Math.max(this.hold, s); G.render.hit(n, this.vic()); }
  // lets go of the victim: up into the sky until they are a star, or simply away
  launch(z, y, o = {}) {
    if (!this.held) return; const t = this.t, v = this.d.clone().multiplyScalar(z).setY(y); t.mid(a); t.sc = null; t.dissolve = 0; t.deadT = G.time - (o.star ? .7 : .2); t.body.blend = 0; t.limp(v, 99, a.clone().setY(a.y - .3)); if (!o.star) return; const col = this.W.col, n = t.deaths, T0 = G.time;
    during(1.25, (dt, age) => { if (!t.dead || !t.body.rag || t.deaths !== n) return false; t.body.move(this.d.x * z * .4 * dt, 34 * dt + 13 * dt * age, this.d.z * z * .4 * dt); t.body.J[0].y > 1 && F.magic(t.body.J[0], 2, col, .4, -2, .09); F.part(t.body.J[0].x, t.body.J[0].y, t.body.J[0].z, 0, -1, 0, .8, .7, .75, .85, .3, .7, 1.2, 0, 1, 2, 0); if (G.time - (this.wh || 0) > .12) { this.wh = G.time; F.wave('ring', t.body.J[0], 2.6, .45, WHITE); } },
      () => { if (!t.dead || !t.body.rag || t.deaths !== n) return; const p = t.body.J[0].clone(); t.gone = true; F.flare(p, WHITE, 5, .3); F.flare(p, 0xbfdcff, 9, .5); for (let i = 0; i < 4; i++) { const q = i * PI / 4, d = V(cos(q) * this.x.x, sin(q), cos(q) * this.x.z); F.blade({ p: p.clone(), d, s: i % 2 ? 3 : 6, c: 0xdfeeff, life: .5 }); } F.sparks(p, 30, 0xdfeeff, 7); G.sfx('ting', null, .8); });
  }
  // the shock that everybody around feels. It runs outwards, so whoever stands further away is hit later and less
  blast(o = {}) {
    const f = this.f, I = this.I, p = this.at(o.z || 0), R = o.R || I.R, d = o.d || I.d; G.arena.thrill(1); G.sfx('cheer', null, 1); if (!o.part) this.boomAt = -1; if (!f.sim || this.show) return; G.arena.smash(p, R * .6, f); const skip = new Set([f.id, this.t.id]);
    during(.34, (dt, age) => { const r = R * clamp(age / .28); for (const q of G.fighters.values()) { if (skip.has(q.id) || q.dead || q.gone) continue; q.mid(a); const l = Math.hypot(a.x - p.x, a.z - p.z); if (l > r + .4 || Math.abs(a.y - p.y - 1) > 6) continue; skip.add(q.id); const s = 1 - .55 * clamp(l / R); C.hit(f, q, 'Z_' + this.id, { from: p, ub: 1, m: dmg(d * s, { kb: 8 + 9 * s, up: 6 + 5 * s, rag: 1.3, br: 999, ...o.m }) }); } });
  }
  stop() { const { f, t } = this; live.delete(this); rocks.drop(this); if (this.held) { if (t.dead) this.launch(2, 7); else { t.sc = null; t.go('free'); } } if (this.doll) G.game.remove(this.doll); if (f.sc === this) { f.sc = null; if (f.st === 'fin') f.go('free'); f.vel.set(0, 0, 0); f.netV.set(0, 0, 0); f.pos.y = G.arena.support(f.pos.x, f.pos.z, f.pos.y + .3); f.yaw = f.dyaw = this.yaw + this.k.r; f.lastT = 0; if (f === G.me && !this.show) G.cam.yaw = f.yaw; if (this.show) { f.pos.copy(this.home); f.yaw = f.dyaw = this.yaw; } } if (this.show && !f.dead) { watch = null; if (!G.ui.open) G.ui.toggle('shop', 'fins'); } }
}

// ---------- props ----------
export const PR = (n, g, m) => { const o = new THREE.Mesh(g, m); o.visible = false; G.render.scene.add(o); return o; }, pools = { hole: [], sun: [], ice: [] };
export const take = (n, S) => { const o = pools[n].find(x => !x.visible) || pools[n][0]; o.visible = true; o.scale.setScalar(.01); o.S = S; return o; };
Q.inits = [];
Q.init = () => {
  const ball = new THREE.SphereGeometry(1, 28, 18), box = new THREE.IcosahedronGeometry(1, 0).scale(.95, 1.75, .95);
  for (let i = 0; i < 2; i++) {
    pools.hole.push(PR('hole', ball, new THREE.MeshBasicMaterial({ color: 0x000000, fog: false })));
    pools.sun.push(PR('sun', ball, new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uN: G.arena.u.uN }, vertexShader: 'varying vec3 n,e,o; void main(){ o=position; vec4 q=modelViewMatrix*vec4(position,1.); n=normalize(normalMatrix*normal); e=normalize(-q.xyz); gl_Position=projectionMatrix*q; }', fragmentShader: 'uniform float uT; uniform sampler2D uN; varying vec3 n,e,o; void main(){ float f=clamp(dot(n,e),0.,1.); float k=texture2D(uN,o.xy*.5+o.z*.3+uT*.13).r, w=texture2D(uN,o.zy*.9-uT*.21).g; float s=smoothstep(.25,.75,k*.6+w*.5); vec3 c=mix(vec3(1.5,.32,.03),vec3(1.9,1.25,.45),s)*(.65+f*.6); c+=vec3(1.6,.6,.12)*pow(1.-f,3.); gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })));
    const m = PR('ice', box, new THREE.MeshStandardMaterial({ color: 0x9fd8ff, roughness: .08, metalness: .1, transparent: true, opacity: .5, emissive: 0x1c5c88, emissiveIntensity: .5, flatShading: true, depthWrite: false })); m.renderOrder = 5; pools.ice.push(m);
  }
  // draw everything once, out of sight, so that the first finisher does not stutter
  rocks.init(); for (const fn of Q.inits) fn(); for (const k of KINDS) F.blade({ k, p: V(0, -30, 0), d: UP, s: .01, c: WHITE, life: 1.5 });
  const all = Object.values(pools).flat(); for (const o of all) { o.frustumCulled = false; o.visible = true; o.scale.setScalar(.001); o.position.y = -9; } for (const k of ['ring', 'dome', 'beam', 'ray', 'funnel', 'slash']) { const r = F.wave(k, V(0, -30, 0), .01, 1, WHITE); if (r) r.m.frustumCulled = false; } Q.rest = () => { for (const o of all) if (!o.S) o.visible = false; }; if (!G.demo) setTimeout(Q.rest, 2500);          // the demo puts them away itself, on its own clock
};
const free = S => { for (const n in pools) for (const o of pools[n]) if (o.visible && (!o.S || o.S.f.sc !== o.S)) o.visible = false; };

// ---------- pieces of effects that several scenes share ----------
export const shake = (S, n, at) => { G.render.shake(n, at); }; export const punchFx = (S, q, col, n = 1) => { F.flare(q, col, 2 * n, .16); F.sparks(q, 40 * n, col, 14, S.d, .9, .045); F.sparks(q, 14, WHITE, 16, S.d, .5); F.light(q, col, 140, .3); F.wave('dome', q, 1.7 * n, .3, col); G.render.hit(.5 * n, q); };
export const boom = (S, z, R, col, big = 1) => { const g = S.at(z); G.render.warp(a.copy(g).setY(g.y + 1), R * 1.2, .7, 1.3 * big); rocks.ring(g, 2.4 + big * .9, Math.round(7 + 5 * big), .34 + big * .18); rocks.blow(g, 9 + big * 4); F.ring(g, R * 1.15, col, .7); F.ring(g, R * .75, WHITE, .5); F.wave('dome', g, R, .6, col); F.wave('dome', g, R * .55, .4, WHITE); F.ringDust(g, 46 * big, R * .62); F.crack(g, 3.4 * big, col); F.light(a.copy(g).setY(g.y + 1.5), col, 200, .6); for (let i = 0; i < 26 * big; i++) F.chunk(g.x, g.y + .2, g.z, .24, 0x666c76, 11); G.sfx('explode', g, 1); shake(S, 1, g); G.render.hit(.9, g); return g; };
// rings of pressed air that fly forward, as if you could see the sound
export const sonic = (S, q, col = 0xdfefff, n = 6, sp = 17) => { G.render.warp(q, 7, .8, 1.6); G.after(.12, () => G.render.warp(V(q.x, q.y, q.z).addScaledVector(S.d, 3), 9, .8, 1.2)); for (let i = 0; i < n; i++) G.after(i * .07, () => { const r = F.wave('ring', V(q.x, q.y, q.z).addScaledVector(S.d, i * .5), 1.4 + i * 1.05, .75, i % 2 ? WHITE : col, S.q, .25); if (r) r.v = S.d.clone().multiplyScalar(sp - i * 1.5); }); G.sfx('sonic', q, 1.3); };
export const charge = (S, q, col, n = 3, R = 2.4) => { S.jit = Math.max(S.jit, .012); F.suck(q, n, col, R); if (Math.random() < .16) F.flare(q, col, rand(.5, 1.1), .1); if (Math.random() < .2) F.light(q, col, 70, .15); };
export const beats = new WeakMap(), beat = (S, s, k = 0) => { let m = beats.get(S); if (!m) beats.set(S, m = {}); if (S.age - (m[k] ?? -9) < s) return false; m[k] = S.age; return true; };
export const D0 = (o = {}) => [0, S => sin(S.age * 5) > 0 ? 'daze' : 'daze2', 0, o], sway = () => 'daze';

// power that rises off the body, and lines of wind rushing past
export const aura = (S, col, n = 2) => { const f = S.f.mid(b); for (let i = 0; i < n; i++) { const w = rand(6.28), r = rand(.25, .6); F.part(f.x + sin(w) * r, f.y + rand(-1, .6), f.z + cos(w) * r, 0, rand(2.5, 5), 0, rand(.3, .55), ...rgb(col, 2.2), .8, .035, 0, -1, .4, 1, 1, .5); } if (Math.random() < .5) F.fire(V(f.x, f.y - .3, f.z), 1, 1.1, col, 4); };
export const rush = (S, col = 0xdfe8ff, n = 3) => { const f = S.f.mid(b); for (let i = 0; i < n; i++) { const w = rand(6.28), r = rand(.7, 2.2); a.set(sin(w) * r, cos(w) * r * .7, 0); F.part(f.x + S.x.x * a.x + S.d.x * rand(-1, 2), f.y + a.y, f.z + S.x.z * a.x + S.d.z * rand(-1, 2), -S.d.x * 40, 0, -S.d.z * 40, .14, ...rgb(col, 1.4), .45, .02, 0, 0, 0, 1, 1, 1.4); } };
const cc = new THREE.Color(); export const rgb = (h, k = 1) => { cc.set(h); return [cc.r * k, cc.g * k, cc.b * k]; };
// a thin line of light that cuts through the air: from p, along d, l long
export const cut = (p, d, l, col = WHITE, w = .035, life = .5) => { const [r, g, q] = rgb(col, 4); F.part(p.x, p.y, p.z, d.x, d.y, d.z, life, r, g, q, 1, w, 0, 0, 0, 1, 1, l); F.part(p.x, p.y, p.z, d.x, d.y, d.z, life * .7, r, g, q, .5, w * 4, 0, 0, 0, 1, 1, l * .9); };

// ---------- rocks: craters that open, rubble that floats while power builds up, and flies off when it bursts ----------
export const rocks = (() => {
  const RN = 110, L = Array.from({ length: RN }, () => ({ on: 0 })), o = new THREE.Object3D(); let m, n = 0;
  const get = () => { const q = L[n]; n = (n + 1) % RN; q.on = 1; q.t = 0; q.v = V(); q.w = V(rand(-2, 2), rand(-2, 2), rand(-2, 2)); q.r = new THREE.Euler(rand(6.28), rand(6.28), rand(6.28)); q.S = null; return q; };
  const R = {
    init() { const g = new THREE.IcosahedronGeometry(1, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + Math.sin(x * 7 + y * 3) * .14 + Math.cos(z * 5 - x * 2) * .1; p.setXYZ(i, x * k, y * k * .62, z * k * .85); } g.computeVertexNormals();
      m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .88, metalness: 0, flatShading: true }), RN); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = RN; for (let i = 0; i < RN; i++) { m.setColorAt(i, cc.setRGB(...[.36, .38, .42].map(v => v * rand(.8, 1.15)))); o.scale.setScalar(0); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } G.render.scene.add(m); },
    // a ring of slabs that bursts out of the floor, tilted away from the middle
    ring(c, r, k, s = .7) { for (let i = 0; i < k; i++) { const w = i / k * 6.283 + rand(-.2, .2), d = r * rand(.75, 1.1), x = c.x + sin(w) * d, z = c.z + cos(w) * d; if (Math.hypot(x, z) > 30.5) continue; const q = get(); Object.assign(q, { mode: 'up', s: s * rand(.6, 1.25), life: rand(3, 4.2), x, z, y: G.arena.floor(x, z) }); q.r.set(-rand(.5, 1.1), w, rand(-.3, .3), 'YXZ'); } },
    line(p0, p1, k, s = .7) { for (let i = 0; i < k; i++) { const t = i / k, x = lerp(p0.x, p1.x, t), z = lerp(p0.z, p1.z, t), sd = i % 2 ? 1 : -1, dx = p1.z - p0.z, dz = -(p1.x - p0.x), l = Math.hypot(dx, dz) || 1, X = x + dx / l * sd * rand(.5, .9), Z = z + dz / l * sd * rand(.5, .9); if (Math.hypot(X, Z) > 30.5) continue; const q = get(); Object.assign(q, { mode: 'up', s: s * rand(.6, 1.2), life: rand(2.8, 4), x: X, z: Z, y: G.arena.floor(X, Z) }); q.r.set(-rand(.5, 1) * sd, Math.atan2(dx, dz), rand(-.3, .3), 'YXZ'); } },
    // rubble that rises and hangs in the air around c until the scene lets go
    lift(S, c, k, r0, r1, h = 2.6, to = null) { for (let i = 0; i < k; i++) { const w = rand(6.28), d = rand(r0, r1), x = c.x + sin(w) * d, z = c.z + cos(w) * d; if (Math.hypot(x, z) > 30.5) continue; const q = get(), y = G.arena.floor(x, z); Object.assign(q, { mode: 'float', S, s: rand(.07, .24), life: 9, x, z, y, base: y + rand(.4, h), ph: rand(6.28), to }); } },
    // everything hanging near c flies away from it
    blow(c, sp) { for (const q of L) if (q.on && q.mode === 'float' && Math.hypot(q.x - c.x, q.z - c.z) < 14) { const x = q.x - c.x, z = q.z - c.z, l = Math.hypot(x, z) || 1; q.mode = 'fall'; q.v.set(x / l * sp * rand(.6, 1.2), rand(4, 9), z / l * sp * rand(.6, 1.2)); q.t = 0; q.life = 3; } },
    drop(S) { for (const q of L) if (q.on && q.S === S && q.mode === 'float') { q.mode = 'fall'; q.t = 0; q.life = 3; q.v.set(0, 0, 0); } },
    step(dt) { if (!m) return; let any = 0;
      for (let i = 0; i < RN; i++) { const q = L[i]; if (!q.on) continue; q.t += dt; any = 1; let k = 1;
        if (q.mode === 'up') { k = Math.min(1, q.t / .12) * Math.min(1, (q.life - q.t) / .7); o.position.set(q.x, q.y - q.s * .9 + q.s * .9 * Math.min(1, q.t / .12) - (q.t > q.life - .7 ? (1 - (q.life - q.t) / .7) * q.s : 0), q.z); o.rotation.copy(q.r); o.scale.set(q.s * 1.1, q.s * 1.7, q.s); }
        else if (q.mode === 'float') { if (q.S && q.S.f.sc !== q.S) { q.mode = 'fall'; q.t = 0; q.life = 3; } const up = smooth(Math.min(1, q.t / .9)); if (q.to) { const tx = q.to.x - q.x, tz = q.to.z - q.z, l = Math.hypot(tx, tz); if (l < .6) { q.on = 0; } else { q.x += tx / l * dt * (2 + q.t * 3); q.z += tz / l * dt * (2 + q.t * 3); q.base = lerp(q.base, q.to.y, dt * .8); } } q.r.x += q.w.x * dt * .4; q.r.y += q.w.y * dt * .4; o.position.set(q.x, lerp(q.y - .3, q.base + sin(q.t * 1.6 + q.ph) * .14, up), q.z); o.rotation.copy(q.r); o.scale.setScalar(q.s); }
        else { q.v.y -= 22 * dt; q.x += q.v.x * dt; q.z += q.v.z * dt; q.py += q.v.y * dt; const fl = G.arena.floor(q.x, q.z) + q.s * .4; if (q.py < fl) { q.py = fl; q.v.y *= -.3; q.v.x *= .6; q.v.z *= .6; } q.r.x += q.w.x * dt * 3; q.r.z += q.w.z * dt * 3; k = Math.min(1, (q.life - q.t) / .5); o.position.set(q.x, q.py, q.z); o.rotation.copy(q.r); o.scale.setScalar(q.s * k); }
        q.py = o.position.y; if (q.t >= q.life || !q.on) { q.on = 0; o.scale.setScalar(0); } o.updateMatrix(); m.setMatrixAt(i, o.matrix); }
      if (any || m.was) m.instanceMatrix.needsUpdate = true; m.was = any; },
  };
  return R;
})();

// cam: [time, where from (or a function of the scene and its time), look at (k killer, v victim, m between, or a point), opening angle, 1: a cut, tilt]
export const SCENES = {
  flick: { col: 0xffe2b0, end: 3.3, boom: 2.05, slow: [[1.66, 2.03, .4]],
    K: track([[0, 'guard', -2.6], [.25, 'walkA', -2.3], [.5, 'walkB', -1.9], [.75, 'walkA', -1.5], [.95, 'stand', -1.15], [1.25, 'flick0', -1.08], [1.6, 'flick0', -1.08], [1.64, 'flick1', -1.04, { e: 'i' }], [2.2, 'flick1', -1.04], [2.55, 'stand', -1.1, { r: PI * .9 }], [3.3, 'cool', -1.6, { r: PI }]]),
    V: track([D0(), [1.2, 'shock', 0], [1.64, 'shock', 0], [1.68, 'float', .04, { e: 'i' }], [2.05, 'float', .08]]),
    cam: [[0, [3.6, 1.5, -.8], [0, 1.4, -.6], 50], [1.15, [3.2, 1.8, -.5], [0, 1.7, -.5], 42], [1.6, [2.8, 1.9, -.5], [0, 1.85, -.45], 36], [2.02, [2.7, 1.9, -.5], [0, 1.85, -.45], 34], [2.06, [4.5, 1.1, -4.5], 'v', 66, 1, .14], [3.3, [3.2, 1.5, -5], 'k', 56]],
    live(S, t) { if (t < .95 && beat(S, .25)) G.sfx('step', S.f.pos, .5); if (t > 1.25 && t < 1.6) charge(S, S.hand(), 0xffd890, 1, .7); },
    E: [[1.63, S => { S.freeze(.1, .3); const q = S.hand(); G.sfx('ting', q, .6); F.flare(q, WHITE, .7, .1); }], [2.05, S => { const q = S.vic(); S.launch(15, 24, { star: 1 }); sonic(S, q, 0xffe2b0, 7, 20); punchFx(S, q, 0xffe2b0, 1.3); boom(S, 0, S.I.R, 0xffd9a0); S.blast(); }]] },

  thousand: { col: 0xff8a4a, end: 3.3, boom: 2.35, slow: [[2.3, 2.5, .3]],
    clones: (S, t) => t > .15 && t < 2.05 ? [{ a: 2.15 }, { a: -2.15 }, { a: PI, g: .75 }] : null,
    K: track([[0, 'guard', -1.6], [.2, S => S.n & 1 ? 'jabL' : 'jabR', -1.05], [1.95, S => S.n & 1 ? 'jabL' : 'jabR', -.95], [2.15, 'low', -1.05, { e: 'o' }], [2.32, 'low', -1.0], [2.38, 'upper', -.8, { e: 'i', y: .35 }], [2.75, 'upper', -.8, { y: .5 }], [3.0, 'stand', -.9, { y: 0 }], [3.3, 'guard', -.9]]),
    V: track([D0(), [.25, S => S.n & 1 ? 'jerk' : 'float', .05], [1.95, S => S.n & 1 ? 'jerk' : 'float', .1, { y: .35 }], [2.3, 'daze', .05, { y: 0 }], [2.38, 'float', .05, { y: .4, e: 'i' }]]),
    cam: [[0, [3, 1.5, -1.4], 'm', 50], [.9, [2.6, 1.6, .9], 'm', 48], [1.9, [1.2, 1.5, 2.4], 'm', 50], [2.2, [2.6, .5, -.4], 'm', 52, 1, -.12], [2.45, [3.8, .7, -2.6], 'v', 62, 0, .1], [3.3, [3.4, 1.6, -3.4], 'k', 56]],
    live(S, t) {
      if (t < .2 || t > 1.95) return; if (!beat(S, .062)) return; S.n++; const q = S.vic(); q.y += rand(-.45, .6); q.addScaledVector(S.x, rand(-.3, .3)).addScaledVector(S.d, -.3); F.flare(q, S.n % 3 ? 0xffb070 : WHITE, rand(.5, 1), .09); F.sparks(q, 9, 0xff9a50, 9, S.d, .9); G.sfx(S.n % 4 ? 'punch' : 'punch2', q, .7, rand(.85, 1.3)); S.t.flash = .6; G.render.shake(.09, q);
      const an = rand(6.28), off = S.at(sin(an) * 1.2, cos(an) * 1.2).sub(S.f.pos); off.y = rand(0, .5); F.ghost(S.f, 0xff8a4a, .16, off); if (S.n % 5 === 0) { F.ring(S.f.pos, 3.2, 0xff8a4a, .35); F.light(q, 0xff8a4a, 90, .2); if (S.f === G.me || S.t === G.me) F.num(q, 'x' + S.n * 40, 'word'); }
    },
    E: [[2.15, S => { G.sfx('full', S.hand(), .8); }], [2.36, S => { S.freeze(.12); const q = S.vic(); punchFx(S, q, 0xff9a50, 1.4); S.launch(3, 30, { star: 1 }); boom(S, 0, S.I.R, 0xff8a4a); F.wave('beam', S.at(0), 1.1, .6, 0xff8a4a); G.sfx('launch', q, 1); S.blast(); }]] },

  knock: { col: 0x8fd0ff, end: 3.9, boom: 2.42, slow: [[2.26, 2.42, .35]],
    K: track([[0, 'guard', -1.5], [.16, 'shove', -1.15, { e: 'i' }], [.3, 'shove', -1.15], [.42, 'slide', -2.2, { e: 'l' }], [.95, 'slide', -7, { e: 'o' }], [1.25, 'wind', -7.1], [1.98, 'wind', -7.3], [2.04, 'fly', -6.4, { y: .15, e: 'i' }], [2.2, 'fly', -1.7, { y: .15, e: 'l' }], [2.25, 'punch', -1.0, { y: 0, e: 'l' }], [2.42, 'punch', -.95], [2.5, 'punch', -.7, { e: 'o' }], [3.2, 'punch', -.6], [3.6, 'stand', -.7]]),
    V: track([D0(), [.17, 'daze', 0], [.3, 'shock', .3, { e: 'o' }], [.7, S => sin(S.age * 5) > 0 ? 'daze' : 'daze2', .1], [2.22, 'daze', 0], [2.26, 'fold', .12, { y: .05, e: 'l' }], [2.42, 'fold', .3, { y: .2, e: 'o' }]]),
    cam: [[0, [2.8, 1.5, -1.2], 'm', 50], [.3, [2.8, 1.4, -2], 'm', 52], [.95, [2.4, 1.1, -5], 'k', 52], [1.3, [1.5, .8, -5.3], 'k', 46], [1.98, [1.15, 1.0, -5.9], 'k', 40], [2.0, [3.1, 1.2, -1.2], 'm', 56, 1, -.1], [2.4, [2.5, 1.35, -.7], 'v', 46, 0, -.04], [2.44, [4.6, 1, -5.2], 'v', 70, 1, .16], [2.9, [5, 1.1, -5.8], [0, 3.6, 1], 72], [3.9, [3, 1.7, -4], 'k', 56]],
    live(S, t) {
      if (t > .42 && t < .95) { F.dust(S.f.pos, 3, .9, 2.5); F.sparks(S.f.body.J[5], 2, 0xffc890, 4); } if (t > 1.05 && t < 2) { charge(S, S.hand(), 0x8fd0ff, 4, 3); if (beat(S, .24)) { F.ring(S.f.pos, 3 + t, 0x8fd0ff, .4); F.dust(S.f.pos, 4, .8, 3); G.render.shake(.1 + t * .06, S.f.pos); } if (beat(S, .1, 1)) F.chunk(S.f.pos.x + rand(-1.5, 1.5), S.f.pos.y + .1, S.f.pos.z + rand(-1.5, 1.5), .12, 0x6a707a, 6); }
      if (t > 2 && t < 2.25) { const q = S.hand(); F.magic(q, 4, 0x8fd0ff, .4, 0, .09); F.dust(S.f.pos, 3, 1, 3); rush(S, 0xcfe8ff, 5); } if (t > 1.05 && t < 2) aura(S, 0x8fd0ff, 2);
    },
    E: [[.16, S => { const q = S.vic(); G.sfx('punch2', q, .8); F.wave('dome', q, 1.3, .25, 0x8fd0ff); F.sparks(q, 16, 0xbfe4ff, 9, S.d); }], [.32, S => { G.sfx('dodge', S.f.pos, 1); F.ringDust(S.f.pos, 12, 2); }], [1.02, S => { G.sfx('riser', S.f.pos, 1); rocks.lift(S, S.f.pos, 10, 1.4, 3.8, 2); }], [1.96, S => { const q = S.hand(); G.sfx('full', q, 1); F.flare(q, WHITE, 1.8, .14); }], [2.02, S => { G.sfx('launch', S.f.pos, 1, 1.3); F.crack(S.f.pos, 2, 0x8fd0ff); F.ringDust(S.f.pos, 20, 3); const r = F.wave('ring', S.f.mid(V()), 2.4, .4, 0x8fd0ff, S.q); if (r) r.v = S.d.clone().multiplyScalar(-6); }],
      [2.25, S => { S.freeze(.14, .8); const q = S.vic(); punchFx(S, q, 0x8fd0ff, 1.5); G.render.warp(q, 3, .4, 2); G.sfx('punch2', q, 1.2, .7); G.sfx('hit2', q, 1); G.render.shake(.6, q); }],
      [2.42, S => { const q = S.vic(); S.launch(9, 30, { star: 1 }); sonic(S, q, 0x9fd8ff, 9, 22); for (const i of [0, .12, .24]) G.after(i, () => { F.wave('dome', q, S.I.R * (1 + i), .6, i ? 0x9fd8ff : WHITE); F.ring(S.at(0), S.I.R * (1.1 + i * 2), 0x9fd8ff, .7); }); boom(S, 0, S.I.R, 0x8fd0ff, 1.2); for (let i = 1; i < 4; i++) F.crack(S.at(i * 1.8), 1.8, 0x8fd0ff); S.blast(); }]] },

  ice: { col: 0x9fdcff, end: 3.7, boom: 2.6, slow: [[2.46, 2.6, .35]],
    K: track([[0, 'guard', -1.5], [.3, 'wind', -3, { e: 'o' }], [.5, 'cast', -2.9], [1.2, 'cast', -2.9], [1.6, 'stand', -2.9, { r: PI * .55 }], [1.85, 'cool', -3.1, { r: PI }], [2.3, 'cool', -3.2], [2.5, 'snap', -3.2], [3.2, 'snap', -3.2], [3.7, 'cool', -3.3]]),
    V: track([D0(), [.55, 'shock', .1], [2.6, 'shock', .1]]),
    cam: [[0, [2.9, 1.5, -2.2], 'm', 52], [.6, [3, 1.3, -1.6], 'm', 52], [1.2, [2.7, 1.4, -.4], 'v', 50], [1.3, [-1.3, 1.5, -6], 'k', 44, 1], [2.45, [-.9, 1.6, -5.6], 'k', 40], [2.64, [-1.8, 1.4, -6.6], 'm', 62], [3.7, [-2.2, 1.6, -6.2], 'k', 54]],
    live(S, t) {
      if (t > .5 && t < 1.2) { const h = S.hand(); for (let i = 0; i < 6; i++) { const s = rand(13, 18); F.part(h.x, h.y, h.z, S.d.x * s + rand(-2.2, 2.2), rand(-2, 1.6), S.d.z * s + rand(-2.2, 2.2), .3, .8, 1.5, 2.2, .5, .2, 1.4, 0, 1, 2, 1); } F.sparks(h, 2, 0xdff4ff, 12, S.d, .3); if (beat(S, .2)) F.light(h, 0x9fdcff, 80, .25); }
      if (S.ice) { const k = clamp((t - .7) / .45); S.ice.position.copy(S.at(.1, 0, 1.25)); S.ice.rotation.y = S.yaw; S.ice.scale.setScalar(Math.max(.01, smooth(k))); if (k < 1) F.magic(S.vic(), 3, 0xdff4ff, 1, 1); else if (Math.random() < .25) F.magic(S.vic(), 1, 0xdff4ff, 1, -.6); if (t > 1 && S.held) S.t.iceT = G.time + .1; }
    },
    E: [[.5, S => { G.sfx('wave', S.hand(), 1, 1.5); G.sfx('wind', S.hand(), .8); }], [.7, S => { S.ice = take('ice', S); G.sfx('urn', S.vic(), 1); }], [1.15, S => { const g = S.at(0); G.sfx('slam', g, .7, 1.5); F.ring(g, 4, 0x9fdcff, .5); F.crack(g, 2.4, 0x6fc8ff); F.dust(g, 12, 1.2, 3, 0xa9c4d8); G.render.shake(.25, g); }],
      [2.5, S => { G.sfx('clap', S.hand(), 1.2, 1.5); F.flare(S.hand(), WHITE, .6, .1); }], [2.6, S => { S.freeze(.1); const q = S.vic(); if (S.ice) S.ice.visible = false; S.ice = null; S.t.iceT = 0; S.launch(8, 13); boom(S, 0, S.I.R, 0x9fdcff); for (let i = 0; i < 55; i++) F.chunk(q.x + rand(-.6, .6), q.y + rand(-1, 1.2), q.z + rand(-.6, .6), rand(.12, .34), 0xbfe8ff, 13); F.sparks(q, 90, 0xdff4ff, 18); F.dust(q, 26, 2, 7, 0xbcd6e6); G.sfx('urn', q, 1.2); G.sfx('break', q, 1); G.sfx('sonic', q, .7, 1.4); for (let i = 0; i < 12; i++) { const w = i / 12 * 6.283, d = V(sin(w), .12, cos(w)); F.blade({ p: q.clone(), d, s: 1, c: 0xbfeaff, life: .4, move: (o, dt) => o.p.addScaledVector(d, 26 * dt) }); } S.blast({ m: { fz: 1.1, slow: 3, rag: 0, up: 0, kb: 5 } }); }]] },

  cyclone: { col: 0x8fe8c8, end: 3.9, boom: 2.95, slow: [[2.85, 2.95, .4]],
    K: track([[0, 'guard', -1.6], [.25, 'low', -1.35], [.5, 'swing', -1.2], [.75, 'swing', -1.2], [2.95, 'swing', 0, { r: PI * 2 * 7, e: 'i' }], [3.1, 'punch', .1, { r: PI * 2 * 7 + .1, e: 'l' }], [3.5, 'stand', .1, { r: PI * 2 * 7 }]]),
    V: track([D0(), [.25, 'daze', 0], [.55, 'flat', .2, { fl: -1.5, y: -.2 }], [2.95, 'flat', .2, { fl: -1.5, y: .3 }]]),
    over(S, t) { if (t < .55) { if (t > .25) S.v.y += sin((t - .25) / .3 * PI) * .15; return; } const r = S.k.r, L = 2.1; S.v.x = S.k.x + sin(r) * L; S.v.z = S.k.z + cos(r) * L; S.v.r = r; S.v.y = .0 + smooth(clamp((t - .6) / 1.6)) * .35; },
    cam: [[0, [3.2, 1.6, -2.2], 'm', 52], [.7, [4, 1.5, -2.2], 'k', 54], [2, [4.6, 2.4, -3], 'k', 60], [2.9, [5, 3, -4], 'k', 64], [3.0, [4.4, 1, -5], 'v', 70, 1], [3.9, [3.2, 1.6, -4], 'k', 56]],
    live(S, t, dt) {
      if (t < .75 || t > 2.95) return; const k = (t - .75) / 2.2, g = S.at(S.k.z), w = rand(6.28), r = rand(1, 2 + k * 4); F.part(g.x + sin(w) * r, g.y + rand(.1, 2.5), g.z + cos(w) * r, cos(w) * r * 4, rand(1, 4), -sin(w) * r * 4, .5, .7, .9, .85, .35, .3, .9, 0, .5, 2, 0); if (k > .25) F.magic(S.vic(), 2, 0x8fe8c8, .4, 1); const turn = Math.floor(S.k.r / (PI * 2) * 2); if (turn !== S.n) { S.n = turn; G.sfx('swing2', g, .5 + k * .6, .7 + k * .7); F.ring(g, 4 + k * 4, 0x8fe8c8, .4); F.ringDust(g, 5 + k * 10, 2 + k * 2); G.render.shake(.1 + k * .22, g); }
    },
    E: [[.5, S => { G.sfx('guard', S.vic(), 1); G.sfx('kick', S.vic(), .6); }], [1.5, S => { rocks.lift(S, S.at(-.6), 14, 2.5, 6, 3.4); G.sfx('riser', S.f.pos, .9); F.shape('funnel', S.at(-.6), 4.4, 8, 1.5, 0x8fe8c8); }], [1.9, S => S.blast({ R: 4, d: 10, part: 1, m: { kb: 14, up: 5, br: 30 } })], [2.2, S => { F.shape('funnel', S.at(-.3), 2.6, 11, .85, WHITE); }], [2.95, S => { S.freeze(.12); const q = S.vic(); S.launch(16, 28, { star: 1 }); boom(S, 0, S.I.R, 0x8fe8c8, 1.1); sonic(S, q, 0x8fe8c8, 5, 20); F.wave('beam', S.at(0), 1.6, .7, 0x8fe8c8); S.blast({ m: { kb: 17, up: 12 } }); }]] },

  meteor: { col: 0xff7a2a, end: 4, boom: 2.45, slow: [[1.45, 2.05, .5]],
    K: track([[0, 'guard', -1.7], [.25, 'low', -1.3], [.4, 'low', -1.25], [.47, 'kickup', -1.05, { e: 'i' }], [.75, 'kickup', -1.05], [.95, 'low', -1.1], [1.02, 'upper', -1.1, { y: .6, e: 'i' }], [1.5, 'tuck', -.9, { y: 10, e: 'o', fl: PI * 2 }], [1.85, 'axe', -.8, { y: 10.6, e: 'o' }], [2.1, 'axe', -.8, { y: 10.7 }], [2.16, 'dive', -.45, { y: 10.2, e: 'i' }], [2.45, 'dive', -.15, { y: .5, e: 'l' }], [2.5, 'fists', -.3, { y: 0, e: 'l' }], [3.1, 'fists', -.3], [3.5, 'stand', -.4]]),
    V: track([D0(), [.45, 'daze', 0], [.52, 'float', .05, { y: .5, e: 'l' }], [1.35, 'float', 0, { y: 9, e: 'o', fl: -.5 }], [2.1, 'float', 0, { y: 8.9, fl: -.3 }], [2.16, 'fold', 0, { y: 8.6, e: 'l', fl: -1.2 }], [2.45, 'flat', .1, { y: -.4, e: 'l', fl: -1.5 }]]),
    cam: [[0, [2.8, 1.3, -1.8], 'm', 50], [.42, [2.6, .6, -1.6], 'm', 52], [.9, [3.2, .5, -2.6], 'v', 62], [1.4, [4.2, 8.5, -3], 'm', 62], [2.08, [2.9, 11.3, -2.2], 'm', 50, 0, .12], [2.14, [5.4, 1.2, -5.2], 'v', 70, 1, -.1], [2.45, [5.4, 1.1, -5.2], 'k', 64], [4, [3.4, 1.6, -4], 'k', 56]],
    live(S, t) { if (t > 1.02 && t < 1.3) F.dust(S.f.pos, 2, .8, 2); if (t > 1.7 && t < 2.1) charge(S, S.foot(), 0xff8a30, 4, 2.2); if (t > 2.1 && t < 2.48) { const q = S.f.mid(V()); q.y -= .6; F.fire(q, 12, 2, 0xff6a1c, 9); F.sparks(q, 5, 0xffa040, 8, UP, .6); F.flare(q, 0xff8a30, 1.6, .1); if (beat(S, .05)) { F.wave('dome', q, 2, .3, 0xff7a2a); F.light(q, 0xff7a20, 130, .2); } } },
    E: [[.46, S => { const q = S.vic(); punchFx(S, q, 0xffa050, 1); G.sfx('kick', q, 1.1); G.sfx('launch', q, .9); F.ringDust(S.at(0), 14, 2.4); G.render.shake(.35, q); }], [1.0, S => { G.sfx('jump', S.f.pos, 1); F.crack(S.f.pos, 1.8, 0xff7a2a); F.ringDust(S.f.pos, 20, 3); F.ring(S.f.pos, 4, 0xff7a2a, .4); }], [1.6, S => G.sfx('riser', S.f.pos, 1, 1.2)], [2.13, S => { S.freeze(.12); const q = S.vic(); punchFx(S, q, 0xff7a2a, 1.3); G.sfx('punch2', q, 1.2, .8); G.sfx('wave', q, 1, .7); }],
      [2.45, S => { S.freeze(.15, .9); S.launch(5, 15); const g = boom(S, 0, S.I.R, 0xff7a20, 1.4); F.crack(g, 5, 0xff5a10); for (let i = 0; i < 18; i++) { const w = i / 18 * 6.283, r = rand(1, 3.5); F.fire(V(g.x + sin(w) * r, g.y + .5, g.z + cos(w) * r), 5, 1.8, 0xff6a1c, 6); } F.sparks(a.copy(g).setY(g.y + .6), 110, 0xffa040, 20); F.wave('beam', g, 2, .7, 0xff7a2a); G.sfx('slam', g, 1.2); G.sfx('sonic', g, .8, .9); S.blast({ m: { fx: 'burn' } }); }]] },

  quake: { col: 0xffa24a, end: 4.1, boom: 2.95, slow: [[2.6, 2.74, .4]],
    K: track([[0, 'guard', -1.6], [.18, 'shove', -1.15, { e: 'i' }], [.35, 'shove', -1.2], [.6, 'low', -2.4], [.75, 'low', -2.4], [1.2, 'tuck', -3.4, { y: 6.4, e: 'o' }], [1.5, 'over', -3.6, { y: 6.9 }], [1.6, 'over', -3.6, { y: 6.8 }], [1.8, 'fists', -3.6, { y: 0, e: 'i' }], [2.2, 'fists', -3.6], [2.5, 'sky', -3.6], [2.66, 'sky', -3.6], [2.74, 'fists', -3.5, { e: 'i' }], [3.4, 'fists', -3.5], [3.8, 'stand', -3.5]]),
    V: track([D0(), [.2, 'daze', 0], [.35, 'shock', .25, { e: 'o' }], [1.8, 'daze', .1], [2.1, 'float', .1, { y: 1.3, e: 'o' }], [2.45, 'daze', .1, { y: 0, e: 'i' }], [2.95, 'shock', .05]]),
    cam: [[0, [2.8, 1.4, -1.8], 'm', 52], [.7, [3.4, 1, -2.8], 'k', 54], [1.5, [4.4, 3, -6.4], 'k', 62], [1.8, [4.4, 1.1, -6.6], 'k', 62], [2.4, [3, 1, -6], 'm', 56], [2.7, [2.4, .8, -5.4], 'm', 54], [2.97, [5, .9, -4.4], 'v', 70, 1], [4.1, [3.4, 1.7, -6], 'k', 58]],
    live(S, t) { if (t > 2.2 && t < 2.7) { charge(S, S.hand(), 0xffa24a, 2, 2); charge(S, S.hand(1), 0xffa24a, 2, 2); G.render.shake(.04, S.f.pos); } if (t > 2.74 && t < 2.95) { const z = lerp(-3, 0, (t - 2.74) / .21), q = S.at(z, rand(-.5, .5)); F.sparks(q, 4, 0xffa24a, 8, UP); if (beat(S, .045)) { G.spike(S.at(z, rand(-.4, .4)), S.yaw, .7 + (z + 3) * .16); F.dust(q, 5, 1, 3); G.sfx('wall', q, .6, 1.2); } } },
    E: [[.17, S => { const q = S.vic(); G.sfx('punch2', q, .8); punchFx(S, q, 0xffa24a, .6); }], [.76, S => { G.sfx('jump', S.f.pos, 1); F.ringDust(S.f.pos, 14, 2.4); }], [1.8, S => { S.freeze(.1); rocks.ring(S.at(-3.1), 2.6, 10, .7); const g = S.at(-3.1); F.crack(g, 4.4, 0xff8a30); F.ring(g, 8, 0xffa24a, .55); F.ringDust(g, 34, 4); F.wave('dome', g, 4, .4, 0xffa24a); for (let i = 0; i < 24; i++) F.chunk(g.x, g.y + .1, g.z, .22, 0x6a707a, 9); G.sfx('slam', g, 1.1); G.render.shake(.8, g); S.blast({ z: -3.1, R: 5, d: 14, part: 1, m: { kb: 5, up: 8, rag: .9, br: 60 } }); }], [2.2, S => G.sfx('riser', S.f.pos, .8, .7)], [2.74, S => { const g = S.at(-2.9); F.crack(g, 3, 0xff8a30); F.ringDust(g, 20, 3); G.sfx('slam', g, 1); G.render.shake(.6, g); }],
      [2.95, S => { S.freeze(.14, .9); rocks.line(S.at(-2.9), S.at(0), 9, .75); for (let i = 0; i < 9; i++) { const w = i / 9 * 6.283, r = 2.2 + (i % 3) * 1.3; G.after(.02 * i, () => G.spike(S.at(sin(w) * r, cos(w) * r), S.yaw + w, 1.1)); } G.spike(S.at(0), S.yaw, 1.9); const q = S.vic(); punchFx(S, q, 0xffa24a, 1.3); S.launch(3, 30, { star: 1 }); boom(S, 0, S.I.R, 0xffa24a, 1.5); G.sfx('slam', q, 1.3); S.blast({ m: { up: 13, kb: 8 } }); }]] },

  thunder: { col: 0x8ecbff, end: 4.2, boom: 3.2, slow: [[3.05, 3.2, .4]],
    K: track([[0, 'guard', -1.5], [.35, 'slide', -5, { e: 'o' }], [.7, 'one', -5], [1.3, 'one', -5], [1.5, 'wind', -5], [1.62, 'wind', -5], [1.66, 'fly', -4, { e: 'l' }], [2.5, 'fly', 0], [2.52, 'low', 3, { e: 'l' }], [2.85, 'stand', 3.2], [3.15, 'cool', 3.2], [4.2, 'cool', 3.3]]),
    V: track([D0(), [1.6, 'daze', 0], [1.7, S => S.n & 1 ? 'jerk' : 'float', 0], [2.5, S => S.n & 1 ? 'jerk' : 'float', 0, { y: .5 }], [2.75, 'daze', 0, { y: 0 }], [3.2, 'daze2', 0]]),
    over(S, t) { if (t < 1.66 || t > 2.5) return; const u = (t - 1.66) / .14, i = Math.floor(u), q = u - i, an = PI + i * 2.35, z = clamp((q - .2) / .5) * 2 - 1; S.cut = i; S.k.z = -cos(an) * z * -3.2; S.k.x = -sin(an) * z * -3.2; S.k.r = an + PI; },
    cam: [[0, [3, 1.5, -2.4], 'm', 52], [.5, [2.2, .9, -3.2], 'k', 54], [1.2, [1.7, .7, -3.3], 'k', 52], [1.58, [1.5, 1.2, -3.5], 'k', 44], [1.66, [4.6, 2.6, -3.6], 'v', 58, 1], [2.5, [4, 2, -3.8], 'v', 54], [2.56, [1, 1.4, 5.6], 'm', 48, 1], [3.15, [.8, 1.45, 5.2], 'm', 46], [3.3, [1.4, 1.2, 6.4], 'm', 64], [4.2, [1.6, 1.6, 6], 'k', 54]],
    live(S, t) {
      const f = S.f; if (t > .9 && t < 4) { const q = f.mid(V()); if (Math.random() < .35) F.bolt(q, V(q.x + rand(-1.2, 1.2), q.y + rand(-1, 1.2), q.z + rand(-1.2, 1.2)), 0x8ecbff, .025, .25); if (Math.random() < .2) F.light(q, 0x8ecbff, 60, .12); }
      if (t > 1.66 && t < 2.5 && S.cut !== S.last) { S.last = S.cut; S.n++; const an = PI + S.cut * 2.35, u = S.at(cos(an) * 3.2, sin(an) * 3.2, 1.2), w = S.at(-cos(an) * 3.2, -sin(an) * 3.2, 1.2), v = S.vic(); F.bolt(u, w, 0x9ad2ff, .09, .35); F.bolt(u, w, WHITE, .04, .15); F.sparks(v, 30, 0x9ad2ff, 13); F.flare(v, WHITE, 1.5, .1); F.wave('dome', v, 1.6, .25, 0x7cc4ff); G.sfx('zap', v, .9, rand(.9, 1.2)); G.sfx('hit2', v, .6, 1.3); S.t.flash = 1; G.render.shake(.22, v); S.freeze(.045, .25); }
      if (t > 2.6 && t < 3.2 && beat(S, .12)) { const v = S.vic(); F.bolt(v, V(v.x + rand(-1, 1), v.y + rand(-1, 1.5), v.z + rand(-1, 1)), 0x8ecbff, .03, .3); F.magic(v, 5, 0x9ad2ff, .9, 2); }
    },
    E: [[.2, S => G.sfx('dodge', S.f.pos, 1)], [.95, S => { const g = S.f.pos.clone(); for (let i = 0; i < 4; i++) G.after(i * .07, () => F.bolt(V(g.x + rand(-5, 5), 20, g.z + rand(-5, 5)), S.hand().clone(), i % 2 ? WHITE : 0x8ecbff, .14, 1)); G.sfx('thunder', g, 1.2); rocks.lift(S, g, 12, .9, 3.2, 2.4); F.crack(g, 2.6, 0x5ab0ff); F.ring(g, 6, 0x7cc4ff, .6); F.wave('beam', g, 1.2, .6, 0x7cc4ff); F.light(a.copy(g).setY(g.y + 2), 0x9ad2ff, 240, .5); G.render.shake(.6, g); }], [1.63, S => { G.sfx('blink', S.f.pos, 1); F.flare(S.f.mid(V()), WHITE, 2, .12); }], [3.02, S => { G.sfx('clap', S.f.pos, .9, 1.4); }],
      [3.2, S => { const g = S.at(0), v = S.vic(); for (let i = 0; i < 7; i++) G.after(i * .045, () => { const w = rand(6.28), r = i ? rand(1, S.I.R * .7) : 0, q = S.at(sin(w) * r, cos(w) * r); F.bolt(V(q.x + rand(-4, 4), 24, q.z + rand(-4, 4)), q, i % 2 ? WHITE : 0x8ecbff, .2, 1.1); F.sparks(q, 30, 0x9ad2ff, 14); F.crack(q, 1.6, 0x5ab0ff); }); F.shape('ray', g, 1.5, 26, .55, 0x8ecbff); S.launch(-2, 20); boom(S, 0, S.I.R, 0x7cc4ff, 1.3); G.sfx('thunder', null, 1.2); G.sfx('zap', v, 1); S.blast({ m: { up: 10 } }); }]] },

  blade: { col: 0xffd870, end: 4.4, boom: 2.95, slow: [[2.74, 2.95, .3]],
    K: track([[0, 'guard', -1.5], [.5, 'tuck', -4, { y: 1.6, e: 'l', fl: -PI }], [.8, 'low', -6, { y: 0, e: 'l', fl: -PI * 2 }], [.81, 'low', -6, { fl: 0 }], [1.15, 'hold', -6], [2.6, 'hold', -6.1], [2.78, 'hold', -5.8], [2.95, 'chop', -5.3, { e: 'i' }], [3.7, 'chop', -5.3], [4.2, 'stand', -5.4]]),
    V: track([D0(), [1.6, 'daze2', 0], [2.1, 'shock', -.05], [2.95, 'shock', 0]]),
    cam: [[0, [3, 1.5, -2], 'm', 52], [.8, [3, 1.1, -5], 'k', 54], [1.3, [2.6, .5, -3.4], [0, 2.4, -6], 62], [2.5, [3.4, .5, -2.6], [0, 3.2, -6], 72], [2.75, [3.8, .8, -2.6], [0, 2.6, -4], 72, 0, .08], [2.97, [5.4, 2.4, -7.6], 'v', 66, 1, -.12], [4.4, [3.6, 1.7, -7.2], 'm', 56]],
    live(S, t) { if (t > 1.15 && t < 2.75) { const h = S.hand(), k = (t - 1.15) / 1.6, q = V(h.x, h.y + rand(0, 7 * k), h.z); F.suck(q, 4, 0xffe6a0, 2.6); F.magic(S.f.pos, 1, 0xffd870, 1.6, 4); if (beat(S, .3)) { F.ring(S.f.pos, 3 + k * 3, 0xffd870, .5); F.light(q, 0xffd870, 110, .35); G.render.shake(.08 + k * .12, S.f.pos); } } },
    E: [[.1, S => G.sfx('jump', S.f.pos, 1)], [1.1, S => { G.sfx('overdrive', S.f.pos, .9); G.sfx('riser', S.f.pos, .8, .8); F.shape('ray', S.at(-6), .28, 24, 1, 0xffe6a0); F.wave('beam', S.at(-6), 1, .7, 0xffd870);
        rocks.lift(S, S.at(-6), 14, 1, 4, 3); F.blade({ k: 'great', p: V(), d: V(0, 1, 0), w: V(), s: 1.5, c: 0xffc850, g: 2.2, grow: 1.1, burn: .6, life: 2.6, move(o, dt, age) { if (S.f.sc !== S) { o.life = Math.min(o.life, o.t + .3); return; } const k = clamp(age / 1.2), e = clamp((S.age - 2.74) / .2) ** 2 * 1.5; o.s = 1.5 + smooth(k) * 9.5; o.d.set(0, cos(e), 0).addScaledVector(S.d, sin(e)); o.w.set(0, -sin(e), 0).addScaledVector(S.d, cos(e)); o.p.copy(S.hand()).addScaledVector(o.d, o.s * .45); if (Math.random() < .5) F.magic(o.p, 1, 0xffd870, o.s * .15, 1); } }); }],
      [2.74, S => G.sfx('swing2', S.f.pos, 1.3, .6)], [2.95, S => { S.freeze(.16, .9); rocks.line(S.at(-4), S.at(9), 16, .8); for (let i = 0; i < 8; i++) G.after(i * .025, () => { const q = S.at(-4 + i * 1.9); if (Math.hypot(q.x, q.z) > 31) return; F.crack(q, 2.1, 0xffc040); F.wave('beam', q, .9, .6, 0xffd870); F.dust(q, 8, 1.4, 4); F.sparks(a.copy(q).setY(q.y + .4), 22, 0xffe6a0, 14, UP); for (let j = 0; j < 4; j++) F.chunk(q.x, q.y + .2, q.z, .26, 0x6a707a, 10); });
        const q = S.vic(); punchFx(S, q, 0xffe6a0, 1.6); S.launch(6, 26, { star: 1 }); boom(S, 0, S.I.R, 0xffd870, 1.4); G.sfx('slam', q, 1.2); G.sfx('parry', q, 1); sonic(S, q, 0xffe6a0, 6, 20); S.blast(); }]] },

  hole: { col: 0xa066ff, end: 4.6, boom: 3.3,
    K: track([[0, 'guard', -1.5], [.35, 'slide', -5, { e: 'o' }], [.7, 'wind', -5], [1.05, 'wind', -5.05], [1.15, 'cast', -4.8, { e: 'i' }], [3, 'cast', -4.9], [3.3, 'snap', -4.9], [3.9, 'stand', -5], [4.6, 'stand', -5]]),
    V: track([D0(), [1.35, 'daze', 0], [1.7, 'float', .1, { y: .6 }], [3, 'jerk', .4, { y: .9, fl: -9, e: 'i' }]]),
    cam: [[0, [3, 1.5, -2], 'm', 52], [.6, [2.4, 1.2, -3.6], 'k', 52], [1.05, [2, 1.3, -3.3], 'k', 46], [1.2, [4.6, 1.8, -5.4], 'v', 56, 1], [3, [4.2, 1.5, -3.6], 'v', 50], [3.25, [4, 1.5, -3.4], 'v', 44], [3.34, [5.4, 1.2, -6.6], 'v', 70, 1], [4.6, [3.6, 1.6, -6.4], 'k', 56]],
    ball(S, t) { const h = S.hand(), to = S.at(.4, 0, 1.9); return t < 1.15 ? h.clone() : V().lerpVectors(h, to, smooth(clamp((t - 1.15) / .35))); },
    live(S, t, dt) {
      if (!S.hole) return; const p = this.ball(S, t), R = t < 1.15 ? .12 + (t - .7) * .4 : t < 3 ? .34 + smooth(clamp((t - 1.4) / 1.2)) * .95 : lerp(1.29, .05, smooth(clamp((t - 3) / .26))); S.hole.position.copy(p); S.hole.scale.setScalar(Math.max(.02, R)); if (beat(S, .13)) F.wave('dome', p, R * 1.35, .3, 0xa066ff, null, 1.15);
      if (t < 1.15) { charge(S, p, 0xa066ff, 4, 1.8); return; } if (t < 3) { const q = S.held ? clamp((t - 2.2) / .75) : 0; if (S.held) S.t.dissolve = smooth(q) * .96; for (let i = 0; i < 7; i++) { const w = rand(6.28), r = rand(2, 6.5), y = rand(-1.6, 2.5); F.part(p.x + sin(w) * r, p.y + y, p.z + cos(w) * r, (-sin(w) + cos(w) * .9) * r * 2.4, -y * 2.3, (-cos(w) - sin(w) * .9) * r * 2.4, .36, 1.8, .7, 3, 1, .035, 0, 0, 0, 1, 1); } if (beat(S, .2, 1)) { F.ring(S.at(0), S.I.R * rand(.5, .9), 0x7a3cff, .35); F.light(p, 0x9a5cff, 110, .3); G.render.shake(.1, p); const w = rand(6.28); F.chunk(p.x + sin(w) * 3, p.y - 1, p.z + cos(w) * 3, .16, 0x6a707a, 5, -sin(w) * 5, -cos(w) * 5); }
        // everybody pulls their own fighters in, so it stays smooth on every machine
        if (t > 1.5 && !S.show) for (const o of G.fighters.values()) { if (!o.sim || o.dead || o.sc || o.body.rag || o.inv > G.time) continue; a.subVectors(p, o.pos).setY(0); const l = a.length(); if (l < 1.8 || l > S.I.R) continue; const v = 7.5 * (1 - l / S.I.R * .55) * dt / l; o.pos.x += a.x * v; o.pos.z += a.z * v; } } },
    E: [[.72, S => { S.hole = take('hole', S); G.sfx('riser', S.f.pos, .9, .6); }], [1.13, S => { G.sfx('swing2', S.f.pos, 1, .6); }], [1.5, S => { G.render.warp(S.at(.4, 0, 1.9), 1.25, 1.8, 1, true); rocks.lift(S, S.at(0), 18, 2.5, 7.5, 2.2, S.at(.4, 0, 1.9)); G.sfx('slow', S.vic(), 1); G.sfx('thunder', S.vic(), .7); F.crack(S.at(0), 3.4, 0x8a4cff); F.wave('dome', S.vic(), 4, .5, 0xa066ff); }], [2.3, S => G.sfx('slow', S.vic(), 1)], [3.0, S => { G.sfx('blink', S.at(0), 1); if (S.held) S.t.dissolve = .97; }],
      [3.3, S => { S.freeze(.12, .8); const q = S.at(.4, 0, 1.9); if (S.hole) S.hole.visible = false; S.hole = null; F.flare(q, WHITE, 5, .25); F.sparks(q, 120, 0xc79aff, 24); S.launch(4, 30, { star: 1 }); boom(S, 0, S.I.R, 0xa066ff, 1.5); for (const i of [.08, .18, .3]) G.after(i, () => F.wave('dome', q, S.I.R * (.5 + i * 2), .6, 0xc79aff)); G.sfx('sonic', q, 1.2, .8); S.blast({ m: { kb: 13, up: 9 } }); }]] },

  nova: { col: 0xffb040, end: 5.4, boom: 3.75, slow: [[3.4, 3.75, .45]],
    K: track([[0, 'guard', -1.5], [.25, 'low', -2], [.9, 'sky', -4.5, { y: 4.6, e: 'o' }], [3.1, 'sky', -4.6, { y: 5.4 }], [3.25, 'hold', -4.7, { y: 5.6 }], [3.42, 'chop', -4.4, { y: 5.3, e: 'i' }], [4, 'chop', -4.6, { y: 5.2 }], [4.5, 'tuck', -5, { y: 2.5, e: 'i' }], [4.75, 'low', -5.2, { y: 0, e: 'l' }], [5.2, 'stand', -5.2]]),
    V: track([D0(), [1.6, 'daze2', 0], [2, 'shock', -.1], [3.75, 'shock', 0]]),
    cam: [[0, [3, 1.5, -2], 'm', 52], [.8, [4.2, 1, -2], 'k', 58], [1.6, [4.6, .8, -.6], [0, 6.4, -4.4], 66], [3, [5, .7, 1.8], [0, 6.4, -4.2], 74], [3.4, [5, .8, 2], [0, 5.4, -3.6], 74], [3.76, [6.4, 2.6, -9.5], 'v', 70, 1], [4.6, [5, 2.4, -10], 'm', 66], [5.4, [3.4, 1.7, -8], 'k', 56]],
    ball(S, t) { const u = S.f.pos, from = V(u.x, u.y + 3 + S.R * .95, u.z); return t < 3.36 ? from : from.lerp(S.at(0, 0, 1), EASE.i(clamp((t - 3.36) / .39)) * .6 + clamp((t - 3.36) / .39) * .4); },
    live(S, t) {
      if (!S.sun) return; S.R = .15 + smooth(clamp((t - .95) / 2.2)) * 2.9; const q = this.ball(S, t), k = clamp((t - .95) / 2.2); S.sun.position.copy(q); S.sun.scale.setScalar(S.R * (1 + sin(t * 21) * .015)); S.sun.material.uniforms.uT.value = t; if (t < 3.3) { for (let i = 0; i < 5; i++) { a.set(rand(-1, 1), rand(-1, .6), rand(-1, 1)).normalize().multiplyScalar(S.R + rand(2.5, 5)); F.part(q.x + a.x, q.y + a.y, q.z + a.z, -a.x * 2.4, -a.y * 2.4, -a.z * 2.4, .34, 3, 1.7, .5, 1, .04, 0, 0, 0, 1, 1); } const w = rand(6.28), r = rand(1, 9), g = S.at(sin(w) * r, cos(w) * r); F.part(g.x, g.y + .1, g.z, 0, rand(3, 7), 0, .9, 2, 1.1, .35, .9, .04, 0, 0, 0, 1, 1); }
      else F.fire(q, 10, S.R * 1.2, 0xff8a30, 5); if (beat(S, .16)) { F.wave('dome', q, S.R * 1.5, .4, 0xffa030, null, 1.15); F.light(q, 0xffb050, 120, .4); } if (beat(S, .34, 1)) { F.ring(S.at(0), S.I.R * (.4 + k * .6), 0xffa030, .6); G.render.shake(.07 + k * .14, S.at(0)); }
    },
    E: [[.26, S => { G.sfx('jump', S.f.pos, 1); G.sfx('overdrive', S.f.pos, 1); F.ringDust(S.f.pos, 22, 3); F.wave('beam', S.f.pos, 1.2, .8, 0xffb040); }], [.95, S => { rocks.lift(S, S.at(-2), 22, 2, 9, 4.5); S.R = .15; S.sun = take('sun', S); G.sfx('riser', S.f.pos, 1, .6); }], [2, S => G.sfx('riser', S.f.pos, 1.1, 1)], [3.36, S => { G.sfx('wave', S.f.pos, 1.2, .5); G.sfx('swing2', S.f.pos, 1.2, .5); }],
      [3.75, S => { S.freeze(.15, 1); const g = S.at(0), q = S.at(0, 0, 1); if (S.sun) S.sun.visible = false; S.sun = null; S.launch(3, 30, { star: 1 }); boom(S, 0, S.I.R, 0xffa030, 2); F.crack(g, 6.5, 0xff6a10, 9); F.shape('ray', g, 2.6, 30, .9, 0xffc060); F.wave('beam', g, 4, 1, 0xffa030); F.flare(q, WHITE, 6, .25); F.sparks(q, 150, 0xffc060, 28); for (const i of [.1, .22, .36]) G.after(i, () => { F.wave('dome', g, S.I.R * (.6 + i), .7, i > .2 ? 0xff6a20 : 0xffd890); F.ring(g, S.I.R * (.9 + i), 0xffb040, .8); G.render.shake(.5, g); }); for (let i = 0; i < 24; i++) { const w = i / 24 * 6.283, r = rand(1, 6); F.fire(S.at(sin(w) * r, cos(w) * r, .6), 4, 2.4, 0xff6a1c, 6); } G.sfx('explode', q, 1.3); G.sfx('sonic', q, 1.3, .7); S.blast({ m: { kb: 15, up: 11, fx: 'burn' } }); }]] },
};
// how far behind the victim a scene needs room
export const back = id => Math.max(...SCENES[id].K.map(k => -k.z)) + .5;

// ---------- where it happens ----------
const blocked = (p, r) => Math.hypot(p.x, p.z) > 31 - r || G.arena.cols.some(q => Math.hypot(q.x - p.x, q.z - p.z) < q.r + r);
const stage = (f, t, id) => {
  t.mid(a); const L = back(id), far = SCENES[id].far || (id === 'thunder' ? 3.8 : 2.4), wd = SCENES[id].wide || 0, y0 = Math.atan2(a.x - f.pos.x, a.z - f.pos.z), s = V(a.x, 0, a.z), r = Math.hypot(s.x, s.z); if (r > 27) s.multiplyScalar(27 / r); const q = V();
  for (const k of [0, .2, .4, .6, .8, 1]) for (let i = 0; i < 16; i++) { const yaw = y0 + (i + 1 >> 1) * (i & 1 ? 1 : -1) * PI / 8, x = s.x * (1 - k), z = s.z * (1 - k); let ok = true; for (let m = -L; m <= far && ok; m += .5) { ok = !blocked(q.set(x + sin(yaw) * m, 0, z + cos(yaw) * m), .55); if (ok && wd && Math.round(m * 2) % 3 === 0) for (const w of [-wd, wd]) ok = ok && !blocked(q.set(x + sin(yaw) * m + cos(yaw) * w, 0, z + cos(yaw) * m - sin(yaw) * w), .4); } if (ok) return { x, z, yaw }; } return { x: 0, z: 0, yaw: y0 };
};

// ---------- starting and ending ----------
const play = (id, f, t, o, show) => { const S = new Scene(id, f, t, o, o.yaw, show); live.add(S); G.slowmo(1, 0); if (f === G.me || t === G.me) { watch = S; G.lock = null; } if (f === G.me && !show) { G.ui.call(FINS[id].name, 'gold'); G.ui.combo(0); if (G.save.fins[id]) G.game.style('Finisher', 20); } else if (!show) G.ui.feed(`${f.name}: ${FINS[id].name}`, 'gold'); G.arena.thrill(.8); F.ring(S.at(0), S.I.R, S.W.col, .7); return S; };
// after every knockout. Only the machine that moves the killer decides
Q.begin = (f, t) => { const id = f?.fin; if (!id || !FINS[id] || !f.sim || f.dead || !f.od || f.sc || t.sc || f === t) return; if (f.mid(b).distanceTo(t.mid(a)) > 15) return; const o = stage(f, t, id); G.net.cast({ k: 'fi', i: f.id, t: t.id, b: id, x: r2(o.x), z: r2(o.z), y: o.yaw }); play(id, f, t, o); };
Q.hear = (f, t, m) => { if (!t || t === f || t.sc || f.sc || f.dead || !Object.hasOwn(FINS, m.b) || t.sim && !(t.dead && t.by === f.id)) return; const n = (v, l) => clamp(Number.isFinite(+v) ? +v : 0, -l, l); play(m.b, f, t, { x: n(m.x, 30), z: n(m.z, 30), yaw: n(m.y, 99) }); };
Q.tick = (w, dt) => { const S = w.sc; w.hs = 0; if (w === S.f) { if (w.dead || w.st !== 'fin' || w.body.rag) S.stop(); else S.step(dt); free(); } else if (S.f.sc !== S || G.fighters.get(S.f.id) !== S.f) { live.delete(S); S.launch(2, 7); if (w.sc === S) w.sc = null; free(); } };
Q.pose = (w, P) => P.set(w === w.sc.f ? w.sc.k.P : w.sc.v.P);
Q.drop = w => { const S = w.sc; if (S) { if (S.f === w) S.stop(); w.sc = null; w.dissolve = 0; free(); } if (w === G.me) watch = null; };
Q.hint = () => { const id = G.save.fin; if (id) G.ui.toast(`Knock somebody out now: ${FINS[id].name}`, 'good'); else if (!Q.told) { Q.told = 1; G.ui.toast('The shop has finishers: whole scenes after a knockout in Overdrive', '', 5); } };
// for bots: which way to run from a scene that is about to burst. Some notice it, some do not
Q.danger = w => { for (const S of live) { if (S.f.sc !== S || G.fighters.get(S.f.id) !== S.f) { live.delete(S); continue; } if (S.show || S.boomAt < 0) continue; const x = w.pos.x - S.o.x, z = w.pos.z - S.o.z, l = Math.hypot(x, z); if (l > S.I.R + 1.5) continue; if (!S.fear.has(w)) S.fear.set(w, Math.random() < w.ai.skill * .75); if (S.fear.get(w)) return { x: l > .1 ? x / l : 1, z: l > .1 ? z / l : 0 }; } return null; };

// the shop: watch one on a straw man. Nobody is hurt, and nobody else sees it
Q.show = id => {
  const f = G.me; if (!f || !G.playing || f.dead || f.sc || f.body.rag || f.st !== 'free' || !f.grounded || G.time - f.lastHurt < 2.5 || !FINS[id]) return false; const p = V(f.pos.x + sin(f.yaw) * 1.6, 0, f.pos.z + cos(f.yaw) * 1.6); p.copy(ground(p.x, p.z));
  const d = G.game.add({ id: 'doll', owner: 'doll', kind: 'bot', sim: false, name: 'Straw man', color: '#b08a50', wear: {}, pos: p, yaw: f.yaw + PI }); d.dead = true; d.deaths = 1; d.tag.visible = false; const o = stage(f, d, id), od = f.odT; G.ui.close(); const S = play(id, f, d, o, true); f.odT = od; S.doll = d; return true;
};

// whoever stands between this camera and the scene is not drawn, only here and only for that moment
Q.inway = w => { if (ck < .6 || !watch || w.sc === watch) return false; w.mid(a); b.subVectors(ct, cp); const L = b.length() || 1, s = a.sub(cp).dot(b) / L; return s > -1.2 && s < L - .4 && a.addScaledVector(b, -s / L).length() < 1.25; };

// ---------- copies of the killer: every frame they take the killer's boxes, turned around the victim ----------
const m0 = new THREE.Matrix4(), m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4();
Q.draw = () => {
  for (const S of live) { const L = S.f.sc === S && S.W.clones?.(S, S.age); if (!L || !L.length || S.f.slot == null || S.f.slot >= G.drawn || S.f.gone) continue; const B = G.bodies, im = B.instanceMatrix.array, ic = B.instanceColor.array, ig = B.geometry.attributes.aGlow.array, is = B.geometry.attributes.aSkin.array, src = S.f.slot * PER, c = S.at(0);
    for (const q of L) { if (G.drawn >= MAXF) return; const dst = G.drawn++ * PER, [r, g, l] = rgb(q.c ?? S.W.col); m2.makeTranslation(c.x + (q.x || 0), q.y || 0, c.z + (q.z || 0)).multiply(m1.makeRotationY(q.a)).multiply(m0.makeTranslation(-c.x, 0, -c.z));
      for (let k = 0; k < PER; k++) { const i = dst + k; m0.fromArray(im, (src + k) * 16).premultiply(m2).toArray(im, i * 16); ic[i * 3] = r * .1 + .015; ic[i * 3 + 1] = g * .1 + .015; ic[i * 3 + 2] = l * .1 + .02; ig[i * 4] = r * r; ig[i * 4 + 1] = g * g; ig[i * 4 + 2] = l * l; ig[i * 4 + 3] = q.g ?? 1.15; is[i] = 0; } } }
};
// effects a finisher may be first to use: draw them once, far below the floor, when the match starts
let warm = 0;
Q.frame = dt => { if (!warm) { warm = 1; const p = V(0, -40, 0); for (const k of ['ring', 'dome', 'beam', 'ray', 'funnel', 'slash']) { const r = F.wave(k, p, .01, .5, WHITE); if (r) r.m.frustumCulled = false; } F.crack(p, .01, WHITE, .3); } rocks.step(dt * F.tempo); };

// ---------- camera: only for the two in the scene ----------
let ck = 0; const cp = V(), ct = V(), mm = new THREE.Matrix4(), cq = new THREE.Quaternion(), cp1 = V(), ct1 = V(), out = { fov: 60, k: 0 };
const spot = (S, w, o) => { if (typeof w === 'function') w = w(S, S.age); if (typeof w !== 'string') return o.copy(S.at(w[2], w[0] * S.side, w[1])); const k = S.f.pos, v = S.held ? S.t.mid(b) : null; if (w === 'k') return o.copy(k).setY(k.y + 1.35); if (!v) { if (S.t.body.rag && !S.t.gone) { o.copy(S.t.body.J[0]); const g = S.at(0); o.y = Math.min(o.y, g.y + 5); o.x = lerp(g.x, o.x, .4); o.z = lerp(g.z, o.z, .4); } else o.copy(S.at(0, 0, 3)); } else { o.copy(v); if (S.t.dissolve > .5) o.copy(S.at(.4, 0, 1.9)); } if (w === 'm') { o.x = (o.x + k.x) / 2; o.y = (o.y + k.y + 1.35) / 2; o.z = (o.z + k.z) / 2; } return o; };
const shot = (S, pt, o) => { if (typeof pt === 'function') pt = pt(S, S.age); return o.copy(S.at(pt[2], pt[0] * S.side, pt[1])); }, ZA = V(0, 0, 1), rq = new THREE.Quaternion(); let roll = 0;
Q.camera = (dt, cam, f, tall) => {
  const S = watch, on = S && (f.sc === S || f === S.t && f.dead); if (S && !on) watch = null; ck = clamp(ck + (on ? dt * 6 : -dt * 3)); F.tempo = on ? S.W.tempo ? S.W.tempo(S, S.age) * S.rate : S.rate : 1; G.render.cine = ck; G.render.mono = on ? S.mono || 0 : 0; if (!ck) return null;
  if (on) {
    const L = S.W.cam, t = S.age; let i = 0; while (i < L.length - 1 && L[i + 1][0] <= t) i++; const A = L[i], B = L[Math.min(L.length - 1, i + 1)], cut = B[4], k = cut || A === B ? 0 : smooth(clamp((t - A[0]) / (B[0] - A[0]))), fresh = S.shot !== i && A[4]; S.shot = i;
    shot(S, A[1], cp1); spot(S, A[2], ct1); if (k) { shot(S, B[1], a); cp1.lerp(a, k); spot(S, B[2], c); ct1.lerp(c, k); } a.subVectors(cp1, ct1); const wide = tall ? .95 : .5; cp1.x += a.x * wide; cp1.z += a.z * wide; cp1.y += a.y * wide * .5; cp1.x += sin(G.time * 1.9) * .05; cp1.y += sin(G.time * 2.3 + 1) * .04; cp1.z += cos(G.time * 1.6) * .05; roll = lerp(A[5] || 0, B[5] || 0, k) * S.side;
    // stay out of pillars, walls and the floor
    a.subVectors(cp1, ct1); const D = a.length() || 1; a.multiplyScalar(1 / D); let d = D; for (let s = .6; s <= D; s += .2) { const x = ct1.x + a.x * s, y = ct1.y + a.y * s, z = ct1.z + a.z * s; if (Math.hypot(x, z) > 31.2 && y < 5 || G.arena.cols.some(q => y < q.h && Math.hypot(x - q.x, z - q.z) < q.r + .3)) { d = Math.max(1.3, s - .3); break; } } cp1.copy(ct1).addScaledVector(a, d); cp1.y = Math.max(cp1.y, G.arena.floor(cp1.x, cp1.z) + .3);
    const j = fresh || ck <= dt * 6 ? 1 : 1 - Math.exp(-dt * 16); cp.lerp(cp1, j); ct.lerp(ct1, j); out.fov = lerp(A[3], B[3], k);
  }
  const k = smooth(ck); mm.lookAt(cp, ct, UP); cq.setFromRotationMatrix(mm); if (roll) cq.multiply(rq.setFromAxisAngle(ZA, roll)); cam.position.lerp(cp, k); cam.quaternion.slerp(cq, k); G.focus = cp; out.k = k; return out;
};
