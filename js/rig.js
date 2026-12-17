// The boxy character (same parts and proportions as in my other games), inverse kinematics and the ragdoll.
import * as THREE from '../lib/three.js';
import { G, S, GRAV, V, clamp, rand } from './core.js';

// limbs hang down from their joint
export const PARTS = [[.36, .22, .25], [.48, .52, .29], [.36, .36, .36], [.16, .34, .17], [.14, .34, .15], [.16, .34, .17], [.14, .34, .15], [.18, .42, .21], [.16, .4, .18], [.18, .42, .21], [.16, .4, .18]].map(s => V(...s).multiplyScalar(S));
const UA = .31 * S, FA = .33 * S, TH = .41 * S, SH = .37 * S;
// extra boxes: part, size, offset, colour (1: darker body colour)
export const DECO = [
  [2, [.07, .1, .03], [.085, .03, .18], 0x15171a], [2, [.07, .1, .03], [-.085, .03, .18], 0x15171a],
  [4, [.16, .13, .17], [0, -.17, 0], 1], [6, [.16, .13, .17], [0, -.17, 0], 1], [8, [.18, .12, .3], [0, -.17, .05], 1], [10, [.18, .12, .3], [0, -.17, .05], 1],
].map(d => [d[0], V(...d[1]).multiplyScalar(S), V(...d[2]).multiplyScalar(S), d[3] === 1 ? null : new THREE.Color(d[3])]);
export const PER = PARTS.length + DECO.length, MAXF = 18;
// joints: 0 pelvis 1 neck 2 head 3 shL 4 elL 5 haL 6 shR 7 elR 8 haR 9 hipL 10 knL 11 ftL 12 hipR 13 knR 14 ftR
export const NJ = 15;

const q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), rq = new THREE.Quaternion(), wt = new THREE.Quaternion(), ID = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), m = new THREE.Matrix4();
const a = V(), b = V(), c = V(), d = V(), X = V(), Y = V(), Z = V(), tc = V(), hL = V(), hR = V(), pole = V();
const L = { p: V(), pq: new THREE.Quaternion(), tq: new THREE.Quaternion(), hq: new THREE.Quaternion() };

// Two bones from A towards target T, bending towards `po`. Writes middle and end joint.
function ik(A, T, l1, l2, po, mid, end) {
  a.subVectors(T, A); let D = a.length(); const max = (l1 + l2) * .998, min = .16; if (D < 1e-4) { a.set(0, -1, 0); D = 1; } a.divideScalar(D); D = clamp(D, min, max);
  b.copy(po).addScaledVector(a, -po.dot(a)); if (b.lengthSq() < 1e-6) b.set(0, 0, 1); b.normalize();
  const x = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  mid.copy(A).addScaledVector(a, x).addScaledVector(b, h); end.copy(A).addScaledVector(a, D);
}
const frame = (out, y, zHint) => { Y.copy(y).normalize(); X.crossVectors(Y, zHint); if (X.lengthSq() < 1e-8) X.set(1, 0, 0).addScaledVector(Y, -Y.x); X.normalize(); Z.crossVectors(X, Y); m.makeBasis(X, Y, Z); return out.setFromRotationMatrix(m); };

export class Body {
  constructor() {
    this.J = Array.from({ length: NJ }, () => V()); this.O = this.J.map(() => V()); this.q = [0, 1, 2].map(() => new THREE.Quaternion());     // joints, previous joints, pelvis / torso / head
    this.wp = PARTS.map(() => V()); this.wq = PARTS.map(() => new THREE.Quaternion()); this.bladeR = V(0, 0, 1); this.bladeL = V(0, 0, 1);
    this.from = null; this.blend = 0; this.fl = new Float32Array(8); this.rag = null; this.fpL = 0; this.fpR = 0;
  }
  // ---------- pose -> joints ----------
  pose(p, pos, yaw, dt) {
    const J = this.J, f = this.fl;
    for (let i = 0; i < 4; i++) { f[i + 4] += (-f[i] * 190 - f[i + 4] * 15) * dt; f[i] += f[i + 4] * dt; }       // wobble after being hit: push x, push z, twist, drop
    const pw = Math.sin(yaw), cw = Math.cos(yaw), fx = clamp(f[0], -.9, .9), fz = clamp(f[1], -.9, .9);             // world push -> own space
    const lean = fx * pw + fz * cw, roll = fx * cw - fz * pw;
    e.set(0, yaw + p[31], 0); rq.setFromEuler(e); if (p[32]) rq.multiply(q.setFromAxisAngle(d.set(1, 0, 0), p[32]));          // turn, then somersault around the hips
    L.p.set(p[0], p[1] - Math.abs(f[3]) * .2, p[2]);
    e.set(p[3] + lean * .35, p[4], p[5] - roll * .35); L.pq.setFromEuler(e);
    e.set(p[6] + lean * .6, p[7] + f[2] * .5, p[8] - roll * .6); L.tq.copy(L.pq).multiply(q.setFromEuler(e));
    e.set(p[9] + lean * .9, p[10], -roll * .7); L.hq.copy(L.tq).slerp(ID, .72).multiply(q.setFromEuler(e));
    const W = (v, out) => { out.copy(v); out.y -= .9; out.multiplyScalar(S).applyQuaternion(rq).add(pos); out.y += (.9 + p[33]) * S; return out; };
    tc.set(0, .1, 0).applyQuaternion(L.pq).add(L.p).add(a.set(0, .27, 0).applyQuaternion(L.tq));
    W(L.p, J[0]);
    const T = (x, y, z, out) => W(d.set(x, y, z).applyQuaternion(L.tq).add(tc), out);
    T(0, .27, 0, J[1]); T(.325, .2, 0, J[3]); T(-.325, .2, 0, J[6]);
    d.set(0, .27, 0).applyQuaternion(L.tq).add(tc).add(a.set(0, .2, 0).applyQuaternion(L.hq)); W(d, J[2]);
    const H = (x, out) => W(d.set(x, -.1, 0).applyQuaternion(L.pq).add(L.p), out); H(.1, J[9]); H(-.1, J[12]);
    wt.copy(rq).multiply(L.tq);
    // blades and hands
    this.bladeR.set(p[23], p[24], p[25]).normalize().applyQuaternion(wt); this.bladeL.set(p[26], p[27], p[28]).normalize().applyQuaternion(wt);
    T(p[14], p[15], p[16], hR); T(p[11], p[12], p[13], hL);
    pole.set(-.45, -.55, -.6).applyQuaternion(wt); ik(J[6], hR, UA, FA, pole, J[7], J[8]);
    if (p[34] > .01) hL.lerp(a.copy(J[8]).addScaledVector(this.bladeR, -.24), p[34]);
    pole.set(.45, -.55, -.6).applyQuaternion(wt); ik(J[3], hL, UA, FA, pole, J[4], J[5]);
    pole.set(p[4] * .3, 0, 1).applyQuaternion(rq); W(d.set(p[17], p[18], p[19]), hL); ik(J[9], hL, TH, SH, pole, J[10], J[11]);
    pole.set(p[4] * .3 - .06, 0, 1).applyQuaternion(rq); W(d.set(p[20], p[21], p[22]), hR); ik(J[12], hR, TH, SH, pole, J[13], J[14]);
    this.fpL = p[29]; this.fpR = p[30];
    this.q[0].copy(rq).multiply(L.pq); this.q[1].copy(wt); this.q[2].copy(rq).multiply(L.hq);
  }
  kick(x, z, pw) { this.fl[4] += x * pw; this.fl[5] += z * pw; this.fl[6] += rand(-1, 1) * pw; this.fl[7] += pw * .6; }       // a hit shakes the upper body

  // ---------- joints -> boxes ----------
  boxes(dt) {
    const J = this.J, P = this.wp, Q = this.wq;
    if (this.blend > 0) {                                  // getting up: slide from how it lay to how it stands
      this.blend = Math.max(0, this.blend - dt * 2.6); const k = this.blend * this.blend * (3 - 2 * this.blend);
      for (let i = 0; i < NJ; i++) J[i].lerp(this.from[i], k); for (let i = 0; i < 3; i++) this.q[i].slerp(this.fq[i], k);
    }
    Q[0].copy(this.q[0]); Q[1].copy(this.q[1]); Q[2].copy(this.q[2]); P[0].copy(J[0]); P[2].copy(J[2]);
    P[1].set(0, -.27 * S, 0).applyQuaternion(Q[1]).add(J[1]);
    const limb = (i, A, B, o) => { a.subVectors(A, B); frame(Q[i], a, b); P[i].copy(A).addScaledVector(Y, -o * S); };
    c.set(0, 0, 1).applyQuaternion(Q[1]);
    for (const [s, k] of [[3, 3], [6, 5]]) { b.addVectors(J[s], J[s + 2]).multiplyScalar(.5).sub(J[s + 1]); if (b.lengthSq() < 1e-4) b.copy(c); limb(k, J[s], J[s + 1], .14); limb(k + 1, J[s + 1], J[s + 2], .16); }
    c.set(0, 0, 1).applyQuaternion(Q[0]);
    for (const [s, k] of [[9, 7], [12, 9]]) { b.copy(J[s + 1]).addScaledVector(J[s], -.5).addScaledVector(J[s + 2], -.5).addScaledVector(c, .05); limb(k, J[s], J[s + 1], .2); limb(k + 1, J[s + 1], J[s + 2], .2); }
  }
  write(mesh, o, color, dark, glow, flash, size = 1, hide = null, skin = 0, eye = null, eyeGlow = false) {
    const im = mesh.instanceMatrix.array, ic = mesh.instanceColor.array, ig = mesh.geometry.attributes.aGlow.array, is = mesh.geometry.attributes.aSkin.array;
    for (let i = 0; i < PER; i++) {
      const k = o + i, D = i < 11 ? null : DECO[i - 11], part = D ? D[0] : i, sv = D ? D[1] : PARTS[i]; q.copy(this.wq[part]); a.copy(this.wp[part]);
      if (D) { if (i > 14 && !this.rag) q.multiply(q2.setFromAxisAngle(b.set(1, 0, 0), (i === 15 ? this.fpL : this.fpR) * .8)); a.add(b.copy(D[2]).applyQuaternion(this.wq[part])); }
      m.compose(a, q, b.copy(sv).multiplyScalar(size)); m.toArray(im, k * 16);
      const cc = D ? D[3] ? eye || D[3] : dark : color, w = k * 3, n = 1 + flash * 1.3; ic[w] = cc.r * n + flash * .3; ic[w + 1] = cc.g * n + flash * .3; ic[w + 2] = cc.b * n + flash * .3;
      const g = k * 4; ig[g] = glow[0]; ig[g + 1] = glow[1]; ig[g + 2] = glow[2]; ig[g + 3] = hide && hide[part] ? -1 : glow[3]; is[k] = D && D[3] ? eyeGlow ? 20 : 0 : skin;
    }
  }
  // ---------- ragdoll: points held together by sticks ----------
  limp(v, at, push) {
    if (this.rag) { this.shove(v, at, push); return; }
    this.rag = { t: 0, rest: 0, down: false, speed: 9 }; this.blend = 0; const dt = 1 / 60;
    for (let i = 0; i < NJ; i++) { this.O[i].copy(this.J[i]).addScaledVector(v, -dt * (.85 + Math.random() * .3)); this.O[i].x += rand(-.01, .01); this.O[i].z += rand(-.01, .01); }
    if (at) this.shove(null, at, push);
  }
  shove(v, at, push) {                                      // v for everything, push extra near the point `at`
    const dt = 1 / 60; for (let i = 0; i < NJ; i++) { if (v) this.O[i].addScaledVector(v, -dt * (.8 + Math.random() * .4)); if (at && push) this.O[i].addScaledVector(push, -dt * Math.exp(-this.J[i].distanceToSquared(at) * 3)); } if (this.rag) this.rag.rest = 0;
  }
  setVel(v) { for (let i = 0; i < NJ; i++) this.O[i].copy(this.J[i]).addScaledVector(v, -(.85 + Math.random() * .3) / 60); if (this.rag) this.rag.rest = 0; }
  vel(out) { return out.subVectors(this.J[0], this.O[0]).multiplyScalar(60); }
  move(dx, dy, dz) { for (let i = 0; i < NJ; i++) { this.J[i].x += dx; this.J[i].y += dy; this.J[i].z += dz; this.O[i].x += dx; this.O[i].y += dy; this.O[i].z += dz; } }
  ragStep() {                                               // one step of 1/60 s
    const J = this.J, O = this.O, R = this.rag, dt = 1 / 60, ar = G.arena; R.t += dt; R.wall = 0; let hit = 0, grounded = 0, speed = 0;
    for (let i = 0; i < NJ; i++) { const p = J[i], o = O[i]; a.subVectors(p, o).multiplyScalar(.994); const l = a.length(); if (l > .55) a.multiplyScalar(.55 / l); speed += l; o.copy(p); p.add(a); p.y -= GRAV * dt * dt; }
    for (let it = 0; it < 7; it++) {
      for (const [i, j, l, s] of STICKS) { const A = J[i], B = J[j]; a.subVectors(B, A); const D = a.length() || 1e-4, k = (D - l) / D * .5 * s; A.addScaledVector(a, k); B.addScaledVector(a, -k); }
      for (const [i, j, l] of APART) { const A = J[i], B = J[j]; a.subVectors(B, A); const D = a.length() || 1e-4; if (D < l) { const k = (D - l) / D * .5; A.addScaledVector(a, k); B.addScaledVector(a, -k); } }
      if (it % 2) continue;
      X.subVectors(J[9], J[12]); Y.subVectors(J[1], J[0]); Z.crossVectors(X, Y).normalize();                       // knees bend forward, elbows back
      for (const s of [9, 12]) { b.addVectors(J[s], J[s + 2]).multiplyScalar(.5); const k = a.subVectors(J[s + 1], b).dot(Z); if (k < 0) { J[s + 1].addScaledVector(Z, -k * .5); J[s].addScaledVector(Z, k * .25); J[s + 2].addScaledVector(Z, k * .25); } }
      for (const s of [3, 6]) { b.addVectors(J[s], J[s + 2]).multiplyScalar(.5); const k = a.subVectors(J[s + 1], b).dot(Z); if (k > 0) { J[s + 1].addScaledVector(Z, -k * .5); J[s].addScaledVector(Z, k * .25); J[s + 2].addScaledVector(Z, k * .25); } }
      for (let i = 0; i < NJ; i++) {
        const p = J[i], r = RAD[i], o = O[i], fl = ar.support(p.x, p.z, p.y) + r;
        if (p.y < fl) { const vy = p.y - o.y; if (it === 0) { hit = Math.max(hit, -vy * 60); grounded++; } p.y = fl; o.x += (p.x - o.x) * .14; o.z += (p.z - o.z) * .14; if (vy < 0) o.y = p.y + vy * .28; }
        const n = ar.collide(p, r); if (n) { const vn = (p.x - o.x) * n.x + (p.z - o.z) * n.z; if (vn < 0) { if (i < 3) { R.wall = Math.max(R.wall, -vn * 60); R.wx = n.x; R.wz = n.z; } o.x += n.x * vn * 1.3; o.z += n.z * vn * 1.3; } }
      }
    }
    R.land = hit; R.down = grounded > 5; R.speed = speed / NJ * 60; R.rest = R.down && R.speed < 3 ? R.rest + dt : 0; this.frames();
  }
  frames() {                                                // directions of hips, chest and head out of the points
    const J = this.J, tri = (out, l, r) => { X.subVectors(J[l], J[r]); Y.subVectors(J[1], J[0]).normalize(); Z.crossVectors(X, Y).normalize(); X.crossVectors(Y, Z); m.makeBasis(X, Y, Z); out.setFromRotationMatrix(m); };
    tri(this.q[0], 9, 12); tri(this.q[1], 3, 6); c.set(0, 0, 1).applyQuaternion(this.q[1]); frame(this.q[2], a.subVectors(J[2], J[1]), c);
    this.bladeR.subVectors(J[8], J[7]).normalize().lerp(c, .5).normalize(); this.bladeL.subVectors(J[5], J[4]).normalize().lerp(c, .5).normalize();
  }
  rise() { if (!this.rag) return; this.rag = null; this.from = this.J.map(v => v.clone()); this.fq = this.q.map(v => v.clone()); this.blend = 1; this.fl.fill(0); }
}

// rest lengths, measured once from a straight standing body
const K = [[0, 0, 0], [0, .64, 0], [0, .84, 0], [.325, .57, 0], [.325, .26, 0], [.325, -.07, 0], [-.325, .57, 0], [-.325, .26, 0], [-.325, -.07, 0], [.1, -.1, 0], [.1, -.51, 0], [.1, -.88, 0], [-.1, -.1, 0], [-.1, -.51, 0], [-.1, -.88, 0]].map(p => V(...p).multiplyScalar(S));
const st = (i, j, s = 1) => [i, j, K[i].distanceTo(K[j]), s];
const STICKS = [st(0, 1), st(1, 3), st(1, 6), st(3, 6), st(0, 9), st(0, 12), st(9, 12), st(0, 3), st(0, 6), st(3, 9, .25), st(6, 12, .25), st(1, 9, .5), st(1, 12, .5), st(1, 2), st(2, 3, .25), st(2, 6, .25), st(3, 4), st(4, 5), st(6, 7), st(7, 8), st(9, 10), st(10, 11), st(12, 13), st(13, 14)];
const APART = [[3, 5, .3], [6, 8, .3], [9, 11, .34], [12, 14, .34], [10, 13, .17], [11, 14, .18], [4, 0, .3], [7, 0, .3], [5, 1, .24], [8, 1, .24], [5, 2, .3], [8, 2, .3]].map(x => [x[0], x[1], x[2] * S]);
const RAD = [.14, .13, .19, .1, .08, .09, .1, .08, .09, .11, .09, .08, .11, .09, .08].map(r => r * S);

// ---------- one draw call for everybody ----------
// Every box gets the same soft edge in metres, however long it is. A glow below zero hides a box from the camera, but not its shadow.
const EDGE = .058, CORNER = .07;
// Patterns on the boxes, picked by the number in aSkin (names in wardrobe.js). P: position on the box in metres, B: the colour below
const SKINS = `
float skM = 0., skR = 0.; vec3 skE = vec3(0.); int sk = int(vSkin + .5);
if (sk > 0) { vec3 B = diffuseColor.rgb, P = vLoc; float T = uTime; vec2 pq = P.xy + P.z * vec2(.73, .31);
  if (sk == 20) { skE = B * 1.25; diffuseColor.rgb = B * .4; }
  else if (sk == 1) { skM = .9; skR = -.16; }
  else if (sk == 2) { float c = texture2D(uN, pq * .62).a, f = texture2D(uN, pq * .5 + T * .035).r, h = 1. - smoothstep(.1, .95, c); skE = mix(vec3(1.3, .12, .01), vec3(2.2, .85, .12), h * h) * h * (.25 + smoothstep(.35, .62, f)) * 2.2; diffuseColor.rgb = B * (.45 + c * .7); skR = .2; }
  else if (sk == 3) { float n = texture2D(uN, pq * .55 + vec2(T * .014, T * .006)).r, m = texture2D(uN, pq.yx * .8 - T * .011).g; vec2 g = pq * 21., i = floor(g); float r = fract(sin(dot(i, vec2(12.98, 78.23))) * 43758.5), st = step(.86, r) * smoothstep(.34, .05, length(fract(g) - .5)) * (.45 + .55 * sin(T * (1.5 + r * 3.) + r * 90.));
    skE = vec3(.62, .07, .5) * smoothstep(.44, .72, n) * .75 + vec3(.06, .3, .95) * smoothstep(.46, .74, m) * .7 + vec3(1.5, 1.6, 1.9) * max(st, 0.); diffuseColor.rgb = B * .35; skR = -.15; }
  else if (sk == 4) { float h = P.y * .55 + (P.x + P.z) * .3 - T * .22; vec3 c = .5 + .5 * cos(6.2832 * (h + vec3(0., .33, .67))); c *= c; diffuseColor.rgb = c * .75; skE = c * .16; skR = -.1; }
  else if (sk == 5) { float n = texture2D(uN, pq * .8).r, s = sin(P.y * 30. + (n - .5) * 17. + sin((P.x + P.z) * 11.) * 1.3); diffuseColor.rgb = mix(B, vec3(.018), smoothstep(.2, .42, s)); }
  else if (sk == 6) { float n = texture2D(uN, pq * .75).r, m = texture2D(uN, pq.yx * .65 + .37).g; diffuseColor.rgb = n > .54 ? B * .32 : m > .53 ? mix(B, vec3(.42, .38, .26), .65) : B * .72; skR = .25; }
  else if (sk == 7) { vec3 g = P * 5.5, w = fwidth(g); float e = max(w.x, max(w.y, w.z)); vec3 l = (1. - smoothstep(vec3(.035), vec3(.06) + w, .5 - abs(fract(g) - .5))) * step(vec3(e * .25), w); float k = max(l.x, max(l.y, l.z)), p = .5 + .5 * sin(P.y * 7. - T * 5.); skE = (B + .04) * k * (.7 + 3.2 * p * p); diffuseColor.rgb = B * .06 + .008; skR = -.1; }
  else if (sk == 8) { float c = texture2D(uN, pq * .9).a; skE = vec3(.12, .42, .7) * (1. - smoothstep(0., .35, c)) * .55; diffuseColor.rgb = mix(B * .5, B * .85, smoothstep(.2, .9, c)); skR = -.36; }
  else if (sk == 9) { float l = .5 + .5 * sin(P.y * 95. - T * 9.), z = smoothstep(.93, 1., fract(P.y * .4 - T * .45)), f = .85 + .15 * sin(T * 31.) * sin(T * 13.); skE = (B + .05) * (.2 + l * .55 + z * 1.6) * f; diffuseColor.rgb = B * .12; }
  else if (sk == 10) { vec3 c = floor(P * 7.3); diffuseColor.rgb = mod(c.x + c.y + c.z, 2.) < .5 ? B : vec3(.78); }
}`;
export const glowPatch = mat => {
  mat.onBeforeCompile = s => {
    s.uniforms.uN = G.arena.u.uN; s.uniforms.uTime = G.arena.u.uTime;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aGlow; attribute float aSkin; varying vec4 vGlow; varying vec3 vLoc; varying float vSkin;')
      .replace('#include <beginnormal_vertex>', `vec3 rs = max(vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)), vec3(1e-4)); vec3 objectNormal = normal * rs;`)
      .replace('#include <begin_vertex>', `float rr = min(${EDGE}, .46 * min(rs.x, min(rs.y, rs.z))); vec3 rc = (position - normal * ${CORNER}) / ${(.5 - CORNER).toFixed(3)}, lp = rc * (rs * .5 - rr) + normal * rr; vec3 transformed = lp / rs; vLoc = lp + rs * 7.; vSkin = aSkin; vGlow = vec4(aGlow.rgb, max(aGlow.a, 0.));`)
      .replace('#include <project_vertex>', '#include <project_vertex>\nif (aGlow.a < -.5) gl_Position = vec4(2., 2., 2., 1.);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vGlow; varying vec3 vLoc; varying float vSkin; uniform sampler2D uN; uniform float uTime;')
      .replace('#include <color_fragment>', '#include <color_fragment>\nvec4 gn = texture2D(uN, vLoc.xy * .55 + vLoc.z * .43), gf = texture2D(uN, vLoc.yz * 2.3 + vLoc.x * 1.7); diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(.3, .55, .15))), diffuseColor.rgb, .84); diffuseColor.rgb *= (.8 + gn.r * .4) * (.93 + gf.b * .14);\n' + SKINS)
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = clamp(metalness + skM, 0., 1.);')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(roughness + (gn.g - .5) * .42 + (gf.r - .5) * .16 + skR, .12, 1.);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      float fr = clamp(1. - abs(dot(normal, normalize(vViewPosition))), 0., 1.); totalEmissiveRadiance += skE + vGlow.rgb * vGlow.a * (.06 + pow(fr, 2.2) * 2.2) + diffuseColor.rgb * pow(fr, 3.) * .3;`);
  }; return mat;
};
export function bodyMesh(n, mat, shadow, round = 2) {
  const g = new THREE.RoundedBoxGeometry(1, 1, 1, round, CORNER); g.setAttribute('aSkin', new THREE.InstancedBufferAttribute(new Float32Array(n), 1).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aGlow', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage));
  const me = new THREE.InstancedMesh(g, mat, n); me.setColorAt(0, new THREE.Color(1, 1, 1)); me.instanceMatrix.setUsage(THREE.DynamicDrawUsage); me.instanceColor.setUsage(THREE.DynamicDrawUsage); me.frustumCulled = false; me.castShadow = me.receiveShadow = shadow; me.count = 0; return me;
}
