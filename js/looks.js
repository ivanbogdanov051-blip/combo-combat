// Draws what fighters wear (see wardrobe.js): moving parts, swinging cloth, pets that follow, hats that fly off.
// All boxes of all fighters are drawn in one single call.
import * as THREE from '../lib/three.js';
import { G, S, V, clamp, rand, angDiff } from './core.js';
import { PARTS, DECO, Body, bodyMesh, glowPatch } from './rig.js';
import { N, movePose } from './anim.js';
import { LOOKS, BODY, GLOW, ICE, cleanWear } from './wardrobe.js';

const mk = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), eu = new THREE.Euler(0, 0, 0, 'YXZ'), UP = V(0, 1, 0), sin = Math.sin;
const v1 = V(), v2 = V(), v3 = V(), X = V(), Y = V(), Z = V(), cache = new Map();
const color = h => { let c = cache.get(h); if (!c) cache.set(h, c = new THREE.Color(h)); return c; };

// ---------- prepare the items once ----------
for (const id in LOOKS) {
  const L = LOOKS[id]; L.id = id; if (L.slot === 'skin') continue; const names = Object.keys(L.parts || {});
  L.P = [['', [0, 0, 0]], ...names.map(n => [n, L.parts[n]])].map(([n, p]) => ({ n, p, up: p[3] ? names.indexOf(p[3]) + 1 : 0, o: { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, k: 1, sx: 1, sy: 1, sz: 1 }, m: new THREE.Matrix4() }));
  L.O = Object.fromEntries(L.P.map(p => [p.n, p.o]));
  L.B = (L.boxes || []).map(x => { const i = L.P.findIndex(p => p.n === x.part); if (i < 0) throw Error(`${id}: no part ${x.part}`); return { i, col: x.col, skin: x.skin, M: new THREE.Matrix4().compose(V(...x.pos), new THREE.Quaternion().setFromEuler(eu.set(...(x.rot || [0, 0, 0]))), V(...x.size)) }; });
}

// ---------- the mesh ----------
const CAP = 1500; let T = null;                              // T: the mesh we are writing to
const target = m => { T = { n: 0, cap: m.instanceMatrix.count, im: m.instanceMatrix.array, ic: m.instanceColor.array, ig: m.geometry.attributes.aGlow.array, is: m.geometry.attributes.aSkin.array, m }; };
const flush = () => { const m = T.m, n = T.n, g = m.geometry.attributes; m.count = n; m.visible = n > 0; for (const [a, k] of [[m.instanceMatrix, 16], [m.instanceColor, 3], [g.aGlow, 4], [g.aSkin, 1]]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * k); a.needsUpdate = true; } T.n = 0; };
function push(mat, c, skin, glow, flash) {
  if (T.n >= T.cap) return; const i = T.n++, k = i * 3, g = i * 4, n = 1 + flash * 1.3; mat.toArray(T.im, i * 16); T.ic[k] = c.r * n + flash * .3; T.ic[k + 1] = c.g * n + flash * .3; T.ic[k + 2] = c.b * n + flash * .3;
  for (let j = 0; j < 4; j++) T.ig[g + j] = glow ? glow[j] : 0; T.is[i] = skin;
}
const colorOf = (f, c) => c === 'c' ? f.bcol : c === 'd' ? f.bdark : c === 'e' ? f.beye : color(c);

// ---------- one item ----------
// s is what an item knows about its owner (see wardrobe.js)
const base = new THREE.Matrix4(), s = { t: 0, dt: 0, sp: 0, ph: 0, air: false, vy: 0, hop: 0, sit: 0, look: 0, land: 0, m: null, f: null, dx: 0, dz: 0, live: false }; let cur = null;
s.chance = r => s.live && Math.random() < r * s.dt * (G.render.L?.parts ?? 1);
s.at = (n, x, y, z) => v1.set(x, y, z).applyMatrix4(cur.P.find(p => p.n === n).m);
function item(f, L, pos, quat, size, glow, flash) {
  base.compose(pos, quat, v1.setScalar(S * size)); cur = L; L.tick?.(L.O, s); L.P[0].m.copy(base);
  for (let i = 1; i < L.P.length; i++) { const p = L.P[i], o = p.o; mk.compose(v1.set(p.p[0] + o.x, p.p[1] + o.y, p.p[2] + o.z), q.setFromEuler(eu.set(o.rx, o.ry, o.rz)), v2.set(o.k * o.sx, o.k * o.sy, o.k * o.sz)); p.m.multiplyMatrices(L.P[p.up].m, mk); }
  for (const x of L.B) push(mk.multiplyMatrices(L.P[x.i].m, x.M), colorOf(f, x.col), x.skin === BODY ? f.bskin : x.skin, glow, flash);
}
// ---------- cloth: points that hang on an anchor. They travel with it, and its speed blows them back as wind ----------
const STEP = 1 / 60;
function chain(f, key, D, pos, quat, size, dt, glow, flash) {
  const C = f.lk.ch, n = D.n, u = S * size, l = D.l * u; let c = C[key]; v3.set(...D.at).multiplyScalar(u).applyQuaternion(quat).add(pos);
  const rest = i => v1.set(...D.rest(i, s)).normalize().applyQuaternion(quat);
  if (!c || c.p[0].distanceToSquared(v3) > 4) { c = C[key] = { p: [v3.clone()], o: [], acc: 0, v: V() }; for (let i = 0; i < n; i++) c.p.push(c.p[i].clone().addScaledVector(rest(i), l)); c.o = c.p.map(x => x.clone()); }
  const p = c.p, o = c.o, t = G.time; c.acc = Math.min(c.acc + dt, .05); v1.subVectors(v3, p[0]); for (let i = 1; i <= n; i++) { p[i].add(v1); o[i].add(v1); } if (dt > 0) c.v.lerp(v1.multiplyScalar(1 / dt).clampLength(0, 15), 1 - Math.exp(-dt * 12)); p[0].copy(v3); q2.copy(quat).invert();
  while (c.acc >= STEP) {
    c.acc -= STEP; const h2 = STEP * STEP, gy = -D.grav * h2, w = (D.wind || 1) * (1.6 + c.v.length() * .35) * h2, dr = -2.4 * h2;
    for (let i = 1; i <= n; i++) { const a = p[i]; v1.subVectors(a, o[i]).multiplyScalar(.93); const d = v1.length(); if (d > .5) v1.multiplyScalar(.5 / d); o[i].copy(a); a.add(v1).addScaledVector(c.v, dr); a.y += gy; a.x += sin(t * 5.1 - i * 1.1 + f.lk.off) * w; a.y += sin(t * 7.3 - i * 1.3) * w * .6; a.z += sin(t * 4.3 - i * .9 + f.lk.off) * w; }
    for (let k = 0; k < 4; k++) for (let i = 1; i <= n; i++) {
      // pull towards its rest direction, then straighten folds, then back to the right length
      const a = p[i], b = p[i - 1]; if (!k) { a.lerp(rest(i - 1).multiplyScalar(l).add(b), D.stiff); if (i > 1) { v2.subVectors(b, p[i - 2]).add(b); a.lerp(v2, .22); } } v1.subVectors(a, b); a.copy(b).addScaledVector(v1, l / (v1.length() || 1e-4));
      if (D.wall && a.y > b.y - l * .34) { a.y = b.y - l * .34; v1.subVectors(a, b); a.copy(b).addScaledVector(v1, l / (v1.length() || 1e-4)); }           // never blows up over the head
      if (D.wall) { v1.subVectors(a, pos).applyQuaternion(q2); const z = -.2 * u; if (v1.z > z && Math.abs(v1.x) < .4 * S) { v1.z = z; a.copy(v1.applyQuaternion(quat)).add(pos); } }
      if (k === 3) { const g = G.arena.support(a.x, a.z, a.y + .5) + .03; if (a.y < g) a.y = g; }
    }
  }
  X.set(1, 0, 0).applyQuaternion(quat);
  for (let i = 0; i < n; i++) {
    Y.subVectors(p[i], p[i + 1]); const len = Y.length() || 1e-4; Y.divideScalar(len); Z.crossVectors(X, Y); if (Z.lengthSq() < 1e-4) Z.set(0, 0, 1).applyQuaternion(quat); Z.normalize(); v1.crossVectors(Y, Z); mk.makeBasis(v1, Y, Z); q.setFromRotationMatrix(mk); v2.addVectors(p[i], p[i + 1]).multiplyScalar(.5);
    push(mk.compose(v2, q, v1.set(D.w(i) * u, len * 1.16, D.th(i) * u)), color(D.col(i)), D.skin ? D.skin(i) : 0, glow, flash);
    if (D.pink && i < 3) { v2.addScaledVector(Z, .022 * u); push(mk.compose(v2, q, v1.set(.045 * u, len * .95, .02 * u)), color(0xe8a0b4), 0, glow, flash); }
    if (D.end && i === n - 1) { v2.copy(p[n]).addScaledVector(Y, -D.end.off * u); push(mk.compose(v2, q, v1.set(...D.end.size).multiplyScalar(u)), color(D.end.col), 0, glow, flash); }
  }
}
// small: on the head of the Mini You, without cloth
const wearItem = (f, id, pos, quat, size, dt, glow, flash, small) => { const L = LOOKS[id]; s.m = f.lk.mem[id] ||= {}; item(f, L, pos, quat, size, glow, flash); if (L.chains && !small) L.chains.forEach((c, i) => chain(f, id + i, c, pos, quat, size, dt, glow, flash)); };

// ---------- pets walk by themselves, on every machine on its own ----------
const goal = V(), pq = new THREE.Quaternion(), hp = V(), hq = new THREE.Quaternion(), hs = V();
function petStep(f, L, dt) {
  const k = f.lk, fp = f === G.me && G.cam.fp > .5, J = f.body.J[0], down = f.body.rag || f.dead, cx = down ? J.x : f.pos.x, cz = down ? J.z : f.pos.z, sy = sin(f.dyaw), cy = Math.cos(f.dyaw); let p = k.pet, ox = fp ? 1.7 : 1.05, oz = fp ? 3 : -.3;
  if (L.orbit && !fp) { const a = G.time * .7; ox = sin(a) * 1.15; oz = Math.cos(a) * 1.15; } else if (L.fly && !fp) { ox = .85; oz = -.2; }
  goal.set(cx + ox * cy + oz * sy, 0, cz - ox * sy + oz * cy); const foot = down ? J.y - .5 : f.pos.y; if (L.fly) goal.y = Math.max(G.arena.floor(goal.x, goal.z) + .7, foot + (fp ? 1.35 : 1.55));
  if (!p || p.id !== L.id || Math.hypot(p.p.x - goal.x, p.p.z - goal.z) > 13) { const again = p && p.id === L.id; p = k.pet = { id: L.id, p: goal.clone(), yaw: f.dyaw, sp: 0, ph: 0, vy: 0, hop: 0, sit: 0, still: 0, look: 0, lookT: 0, lookTo: 0, land: 0, air: false, kills: f.kills }; if (!L.fly) p.p.y = G.arena.support(goal.x, goal.z, foot + .6); if (again) G.fx.magic(v1.copy(p.p).setY(p.p.y + .3), 12, f.color, .3, 1.4); }
  const a = p.p, dx = goal.x - a.x, dz = goal.z - a.z, d = Math.hypot(dx, dz), go = d > (p.sp > .3 ? .12 : .45) ? Math.min(17, d * 5) : 0; p.sp += (go - p.sp) * Math.min(1, dt * 10); if (d > .01) { const m = Math.min(d, p.sp * dt) / d; a.x += dx * m; a.z += dz * m; }
  const moving = p.sp > .7; p.yaw += angDiff(p.yaw, moving ? Math.atan2(dx, dz) : f.dyaw) * Math.min(1, dt * (moving ? 10 : 4)); if (p.sp > .15) p.ph += dt * Math.min(22, 5 + p.sp * 2.4); p.still = moving || f.st === 'atk' ? 0 : p.still + dt; p.sit += ((p.still > 1.6 ? 1 : 0) - p.sit) * Math.min(1, dt * 5);
  if (G.time > p.lookT) { p.lookT = G.time + rand(.8, 2.6); p.lookTo = Math.random() < .4 ? 0 : rand(-1, 1); } p.look += ((moving ? 0 : p.lookTo) - p.look) * Math.min(1, dt * 5);
  if (f.kills > p.kills) p.hop = 1.8; p.kills = f.kills; if (f.st === 'emo') p.hop = Math.max(p.hop, .3); p.hop = Math.max(0, p.hop - dt);      // happy about a knockout, dances along
  if (L.fly) a.y += (goal.y + sin(G.time * 2.1 + p.lookTo) * .1 + (p.hop > 0 ? Math.abs(sin(G.time * 7)) * .35 : 0) - a.y) * Math.min(1, dt * 6);
  else {
    G.arena.collide(a, .24); const g = G.arena.support(a.x, a.z, a.y + .3), was = p.air; p.vy -= 22 * dt; a.y += p.vy * dt; p.air = a.y > g + .02;
    if (a.y <= g) { a.y = g; if (was && p.vy < -2) p.land = 1; p.vy = p.hop > 0 ? 3.6 : L.hopper && p.sp > .6 ? 3.4 : 0; p.air = p.vy > 0; } p.land = Math.max(0, p.land - dt * 6);
  }
  return p;
}
function pet(f, dt, size) {
  const w = f.wear, L = LOOKS[w.pet], p = petStep(f, L, dt), k = (L.k || 1) * size; s.sp = p.sp; s.ph = p.ph; s.air = p.air; s.vy = p.vy; s.hop = p.hop; s.sit = p.hop > 0 ? 0 : p.sit; s.look = p.look; s.land = p.land; s.dx = sin(p.yaw); s.dz = Math.cos(p.yaw); s.t = G.time + f.lk.off;
  pq.setFromAxisAngle(UP, p.yaw + (L.side && p.sp > .7 ? Math.PI / 2 : 0)); s.m = f.lk.mem[L.id] ||= {}; item(f, L, p.p, pq, k, null, 0); mini(f, L, k, dt);
}
function mini(f, L, k, dt) {
  const w = f.wear; if (!L.hatAt || !w.hat && !w.face) return; const [n, x, y, z, sc] = L.hatAt, m = L.P.find(p => p.n === n).m; hp.set(x, y, z).applyMatrix4(m); m.decompose(v1, hq, hs); s.hop = s.sit = 0; for (const id of [w.hat, w.face]) if (id) wearItem(f, id, hp, hq, sc * k, dt, null, 0, true);
}

// ---------- a knockout throws the hat off ----------
function loseHat(f, dt) {
  const B = f.body; let h = f.lk.fly;
  if (!h) { if (B.rag) B.vel(v1); else v1.set(0, 0, 0); h = f.lk.fly = { p: B.wp[2].clone(), q: B.wq[2].clone(), v: V(clamp(v1.x * .6, -6, 6) + rand(-1.5, 1.5), rand(4, 6.5), clamp(v1.z * .6, -6, 6) + rand(-1.5, 1.5)), a: V(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize(), w: rand(7, 13) }; }
  if (h.w) {
    h.v.y -= 17 * dt; h.p.addScaledVector(h.v, dt); h.q.premultiply(q.setFromAxisAngle(h.a, h.w * dt)); G.arena.collide(h.p, .2); const g = G.arena.support(h.p.x, h.p.z, h.p.y) - .1 * S;
    if (h.p.y < g) { h.p.y = g; h.v.set(h.v.x * .6, Math.abs(h.v.y) * .35, h.v.z * .6); h.w *= .45; if (h.v.y < .8) h.w = 0; }
  } else { v2.copy(UP).applyQuaternion(h.q); h.q.slerp(q.setFromUnitVectors(v2, UP).multiply(h.q), Math.min(1, dt * 10)); }              // settles upright
  return h;
}

// ---------- called by every fighter ----------
const K = G.looks = { drawn: 0 };
K.init = () => { const m = bodyMesh(CAP, glowPatch(new THREE.MeshStandardMaterial({ roughness: .5, metalness: .03, defines: { STANDARD: '', TRIM: '' } })), true, 1); G.render.scene.add(m); target(m); };
K.setup = f => {
  f.lk ||= { ch: {}, mem: {}, pet: null, fly: null, off: rand(20) }; const w = f.wear = cleanWear(f.wear), k = LOOKS[w.skin], own = k?.col !== undefined;
  f.bskin = k?.skin || 0; f.bcol = own ? color(k.col) : f.col; f.bdark = own ? color(k.col).clone().multiplyScalar(.5) : f.dark; f.beye = color(k?.eye ?? 0x15171a); f.eyeGlow = k?.eye !== undefined && f.bskin !== ICE; f.hatH = Math.max(LOOKS[w.hat]?.h || 0, LOOKS[w.back]?.h || 0) * S;
};
K.draw = (f, dt, size, fp) => {
  const w = f.wear, B = f.body, g = f.glow, fl = f.flash; if (!f.dead || f.sc) f.lk.fly = null; if (size <= 0) return;
  s.t = G.time + f.lk.off; s.dt = dt; s.f = f; s.live = true; s.sp = B.rag ? Math.min(8, B.rag.speed || 0) : f.spd || 0; s.air = !f.grounded && !B.rag; s.hop = s.sit = s.look = s.land = s.vy = 0; s.ph = f.ph;
  if (!fp) {
    if (w.back) wearItem(f, w.back, B.wp[1], B.wq[1], size, dt, g, fl); if (w.face) wearItem(f, w.face, B.wp[2], B.wq[2], size, dt, g, fl);
    if (w.hat) { if (f.dead && !f.sc && !LOOKS[w.hat].loose) { const h = loseHat(f, dt); wearItem(f, w.hat, h.p, h.q, size, dt, null, 0); } else wearItem(f, w.hat, B.wp[2], B.wq[2], size, dt, g, fl); }
  }
  if (w.pet) pet(f, dt, size);
};
K.flush = () => { K.drawn = T.n; flush(); };

// ---------- pictures for the shop: a standing copy that wears the item ----------
let shot = null; const pose = new Float32Array(N);
K.pic = (wear, slot, w = 120, h = 120) => {
  const keep = T; shot ||= bodyMesh(300, glowPatch(new THREE.MeshStandardMaterial({ roughness: .5, metalness: .03, defines: { STANDARD: '', TRIMPIC: '' } })), false, 2);
  const f = { wear, color: G.save.color, col: new THREE.Color(G.save.color), ph: 1, st: 'free', body: new Body() }, B = f.body; f.dark = f.col.clone().multiplyScalar(.42); K.setup(f); movePose(pose, { v: 0, lx: 0, lz: 0, ph: 0, air: false, vy: 0, block: 0, t: 1, style: 'fist' }); B.pose(pose, V(0, 20, 0), 0, .016); B.boxes(.016); target(shot);
  Object.assign(s, { t: 1.3, dt: 0, sp: 0, ph: 1, air: false, vy: 0, hop: 0, sit: 0, look: 0, land: 0, f, live: false, dx: 0, dz: 1 }); const only = { hat: [2], face: [2], back: [1, 2, 0, 3, 5], pet: [] }[slot], show = i => !only || only.includes(i);
  PARTS.forEach((z, i) => { if (show(i)) push(mk.compose(B.wp[i], B.wq[i], z), f.bcol, f.bskin, null, 0); });
  for (const [i, z, o, c] of DECO) if (show(i)) push(mk.compose(v1.copy(o).applyQuaternion(B.wq[i]).add(B.wp[i]), B.wq[i], z), c ? f.beye : f.bdark, c ? f.eyeGlow ? GLOW : 0 : f.bskin, null, 0);
  for (const [k, i] of [['back', 1], ['face', 2], ['hat', 2]]) { const id = f.wear[k]; if (!id) continue; LOOKS[id].chains?.forEach((c, j) => { for (let r = 0; r < 24; r++) { const n = T.n; chain(f, id + j, c, B.wp[i], B.wq[i], 1, .05, null, 0); T.n = n; } }); wearItem(f, id, B.wp[i], B.wq[i], 1, 0, null, 0); }
  if (f.wear.pet) { const L = LOOKS[f.wear.pet]; s.m = {}; item(f, L, slot === 'pet' ? v3.set(0, 0, 0) : v3.set(.85, L.fly ? 21.3 : 20, .1), pq.identity(), L.k || 1, null, 0); mini(f, L, L.k || 1, 0); }
  flush(); T = keep; shot.boundingBox = null; const o = new THREE.Group(), g = new THREE.Group(); g.add(shot); g.rotation.y = slot === 'back' ? Math.PI - .6 : slot ? .55 : .4; o.add(g); o.rotation.x = slot === 'pet' ? .3 : .14; const pic = G.render.snap(o, w, h, .5); g.remove(shot); return pic;
};
