// Ten more finishers. Same rules as in finishers.js: the victim stands at 0, z points from the killer to the victim, x to the side, y up.
import * as THREE from '../lib/three.js';
import { G, V, clamp, lerp, rand, smooth } from './core.js';
import { Q, F, K, pz, track, EASE, D0, beat, charge, punchFx, boom, sonic, aura, rush, cut, rocks, SCENES, PR, pools, take } from './finishers.js';

const PI = Math.PI, sin = Math.sin, cos = Math.cos, WHITE = 0xffffff, UP = V(0, 1, 0), a = V(), b = V(), c = V();

// ---------- poses ----------
Object.assign(K, {
  bat0: pz({ hip: [0, .84, 0], hr: [0, -.45, 0], c: [.05, -.9, 0], h: [0, .8], R: [-.15, .2, -.1], b: [-.35, .75, -.55], two: 1, fL: [.22, .15, .2], fR: [-.22, .07, -.2] }),
  batW: pz({ hip: [0, .8, -.05], hr: [0, -.65, 0], c: [.1, -1.15, 0], h: [0, 1.05], R: [-.25, .15, -.2], b: [-.55, .55, -.6], two: 1, fL: [.22, .3, .12], fR: [-.24, .07, -.22] }),
  bat1: pz({ hip: [0, .78, .08], hr: [0, .25, 0], c: [.12, .15, 0], h: [0, -.1], R: [-.02, -.02, .52], b: [1, .05, .25], two: 1, fL: [.24, .07, .3], fR: [-.24, .07, -.25] }),
  bat2: pz({ hip: [0, .82, .06], hr: [0, .6, 0], c: [.05, 1.15, 0], h: [0, -1], R: [.3, .2, .2], b: [.4, .5, -.75], two: 1, fL: [.22, .07, .28], fR: [-.18, .15, -.2] }),
  batrest: pz({ hip: [0, .92, 0], c: [-.05, .15, 0], R: [-.32, .25, 0], b: [-.15, .3, -.95], fL: [.17, .07, .03], fR: [-.17, .07, -.03] }),
  point: pz({ hip: [0, .92, 0], c: [-.1, .1, 0], h: [-.35, 0], R: [-.32, .25, 0], b: [-.15, .3, -.95], L: [.22, .62, .42], fL: [.17, .07, .1], fR: [-.17, .07, -.08] }),
  skick: pz({ hip: [0, .92, -.08], hr: [-.25, 0, 0], c: [-.3, .4, 0], h: [.2, -.3], R: [-.45, .05, -.15], L: [.45, .15, .2], fL: [.13, .07, -.12], fR: [-.06, 1.15, .82] }),
  iai0: pz({ hip: [0, .6, -.1], hr: [.1, .45, 0], c: [.45, .5, 0], h: [-.45, -.45], R: [.22, -.22, .3], L: [.32, -.3, .12], fL: [.24, .07, .5], fR: [-.26, .07, -.5] }),
  iai1: pz({ hip: [0, .62, .2], hr: [.1, -.3, 0], c: [.35, -.45, 0], h: [-.3, .3], R: [-.78, .02, .18], L: [.4, -.25, -.25], fL: [.3, .07, .62], fR: [-.3, .07, -.66] }),
  iai3: pz({ hip: [0, .7, .1], c: [.25, -.3, 0], h: [-.2, .2], R: [-.7, -.3, .25], L: [.4, -.25, -.1], fL: [.28, .07, .5], fR: [-.28, .07, -.5] }),
  iai2: pz({ hip: [0, .86, 0], c: [.05, .25, 0], h: [.05, 0], R: [.18, -.18, .3], L: [.27, -.3, .1], fL: [.2, .07, .12], fR: [-.2, .07, -.1] }),
  grab: pz({ hip: [0, .8, .05], c: [.3, 0, 0], h: [-.2, 0], R: [-.18, 0, .5], L: [.18, 0, .5], fL: [.18, .07, .3], fR: [-.2, .07, -.35] }),
  hugup: pz({ hip: [0, .9, 0], c: [-.1, 0, 0], h: [-.2, 0], R: [-.2, .3, .42], L: [.2, .3, .42], fL: [.15, .4, .15], fR: [-.15, .25, -.15], pL: .5, pR: .5 }),
  sign: pz({ hip: [0, .86, 0], c: [.05, 0, 0], h: [.12, 0], R: [-.03, .08, .34], L: [.03, .08, .34], fL: [.24, .07, .1], fR: [-.24, .07, -.1] }),
  beam0: pz({ hip: [0, .72, -.05], hr: [0, -.5, 0], c: [.1, -.8, 0], h: [0, .75], R: [-.42, -.2, -.12], L: [-.3, -.1, -.02], fL: [.28, .07, .4], fR: [-.28, .07, -.45] }),
  beam1: pz({ hip: [0, .74, .12], c: [.15, 0, 0], h: [-.05, 0], R: [-.07, .12, .66], L: [.07, .12, .66], fL: [.25, .07, .55], fR: [-.28, .07, -.55] }),
  raise: pz({ hip: [0, .9, 0], c: [-.15, .2, 0], h: [-.35, 0], R: [-.25, .7, .25], L: [.35, -.2, .25], fL: [.2, .07, .15], fR: [-.2, .07, -.12] }),
  clench: pz({ hip: [0, .86, .05], c: [.12, .15, 0], h: [-.05, 0], R: [-.12, .18, .58], L: [.38, -.25, .05], fL: [.22, .07, .3], fR: [-.22, .07, -.3] }),
  stomp: pz({ hip: [0, .92, 0], c: [-.1, 0, 0], h: [.1, 0], R: [-.45, .1, .1], L: [.45, .1, .1], fL: [.17, .07, 0], fR: [-.2, .55, .12] }),
});

// ---------- helpers ----------
// a prop in the killer's right hand, pointing where the pose points the blade, until the scene reaches t1
const hold = (S, k, s, col, t1, o = {}) => F.blade({ k, p: V(), d: V(0, 1, 0), s, c: col, g: o.g ?? .35, grow: o.grow ?? .3, burn: .3, life: 99, move(q) { if (S.f.sc !== S || S.age > t1) { q.life = Math.min(q.life, q.t + .3); return; } q.d.copy(S.f.body.bladeR); q.p.copy(S.f.body.J[8]).addScaledVector(q.d, .43 * s); } });
// a smooth path through keys [time, x, y, z] in scene space
const spline = (L, t, out) => {
  let i = 0; while (i < L.length - 2 && L[i + 1][0] <= t) i++; const A = L[Math.max(0, i - 1)], B = L[i], C = L[i + 1], D = L[Math.min(L.length - 1, i + 2)], u = clamp((t - B[0]) / (C[0] - B[0])), u2 = u * u, u3 = u2 * u;
  const f = k => .5 * (2 * B[k] + (C[k] - A[k]) * u + (2 * A[k] - 5 * B[k] + 4 * C[k] - D[k]) * u2 + (3 * B[k] - A[k] - 3 * C[k] + D[k]) * u3); return out.set(f(1), f(2), f(3));
};
const sp = (S, p) => S.at(p.z, p.x, p.y), done = (S, q) => { if (S.f.sc === S) return false; q.life = Math.min(q.life, q.t + .3); return true; };
const orbit = (r, h, w0, sp1) => (S, t) => [r * sin(w0 + t * sp1), h, -r * cos(w0 + t * sp1)];

// ---------- props ----------
let HAND, DRAGON;
const stone = () => new THREE.MeshStandardMaterial({ color: 0x5c6169, roughness: .9, flatShading: true }), hot = () => new THREE.MeshStandardMaterial({ color: 0x1a0a04, emissive: 0xff5a10, emissiveIntensity: 2.4, roughness: 1 });
const bx = (p, w, h, d, x, y, z, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
Q.inits.push(() => {
  // a ball of light for the cannon
  pools.orb = [0, 1].map(() => PR('orb', new THREE.SphereGeometry(1, 24, 16), new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uN: G.arena.u.uN }, vertexShader: 'varying vec3 n,e,o; void main(){ o=position; vec4 q=modelViewMatrix*vec4(position,1.); n=normalize(normalMatrix*normal); e=normalize(-q.xyz); gl_Position=projectionMatrix*q; }', fragmentShader: 'uniform float uT; uniform sampler2D uN; varying vec3 n,e,o; void main(){ float f=clamp(dot(n,e),0.,1.); float k=texture2D(uN,o.xy*.6+o.z*.4+uT*.4).r; vec3 c=mix(vec3(.45,1.,2.3),vec3(2.6,2.8,3.),pow(f,1.6))*(.8+k*.5); c+=vec3(.4,.8,1.7)*pow(1.-f,2.)*1.6; gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })));
  // a stone hand: palm, four fingers of three parts, a thumb, the forearm. Glowing cracks between the stones
  { const M = stone(), L = hot(), g = new THREE.Group(), arm = new THREE.Group(); bx(g, 2.3, .8, 2.2, 0, 0, 0, M); bx(g, 2.34, .07, .07, 0, .25, .35, L); bx(g, .07, .7, 1.7, .45, .05, -.2, L); bx(g, .07, .82, .07, -.6, 0, -.6, L); g.add(arm); bx(arm, 1.8, 6, 1.6, 0, -3.1, -1.3, M); bx(arm, 1.86, .12, 1.66, 0, -.9, -1.3, L); bx(arm, 1.86, .12, 1.66, 0, -2.6, -1.3, L);
    const fingers = []; for (let i = 0; i < 4; i++) { let par = g; const len = [.95 - Math.abs(i - 1.5) * .12, .72, .56], segs = []; for (let k = 0; k < 3; k++) { const j = new THREE.Group(); j.position.set(k ? 0 : -.8 + i * .53, 0, k ? len[k - 1] : 1.1); par.add(j); bx(j, .46 - k * .04, .52 - k * .05, len[k] * .94, 0, 0, len[k] / 2, M); if (k < 2) bx(j, .49, .07, .07, 0, .22, len[k], L); segs.push(j); par = j; } fingers.push(segs); }
    const th = []; let par = g; for (let k = 0; k < 2; k++) { const j = new THREE.Group(); j.position.set(k ? .62 : 1.12, 0, k ? 0 : .2); if (!k) j.rotation.y = -.45; par.add(j); bx(j, .64, .52, .52, .31, 0, 0, M); th.push(j); par = j; }
    g.visible = false; G.render.scene.add(g); HAND = { g, fingers, th, arm }; pools.hand = [g]; }
  // a dragon: a row of scaled body parts drawn at once, and a head
  { const NS = 34, part = (geo, col) => { geo = geo.toNonIndexed(); const n = geo.attributes.position.count, cl = new Float32Array(n * 3); for (let i = 0; i < n; i++) cl.set(col, i * 3); geo.setAttribute('color', new THREE.BufferAttribute(cl, 3)); geo.deleteAttribute('uv'); return geo; };
    const seg = THREE.mergeGeometries([part(new THREE.BoxGeometry(1, .9, 1.25), [1, 1, 1]), part(new THREE.ConeGeometry(.22, .7, 4).translate(0, .75, -.1).rotateX(-.35), [1.6, 1.1, .3]), part(new THREE.BoxGeometry(.8, .3, 1.1).translate(0, -.42, 0), [1.7, 1.25, .45]), part(new THREE.ConeGeometry(.12, .5, 4).rotateZ(1.2).translate(.55, .1, 0), [1.5, 1, .3]), part(new THREE.ConeGeometry(.12, .5, 4).rotateZ(-1.2).translate(-.55, .1, 0), [1.5, 1, .3])]); seg.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, color: 0x8a1a0c, emissive: 0xff3a08, emissiveIntensity: .5, roughness: .42, metalness: .35, flatShading: true }), body = new THREE.InstancedMesh(seg, mat, NS); body.castShadow = true; body.frustumCulled = false; body.visible = false; G.render.scene.add(body);
    const gold = new THREE.MeshStandardMaterial({ color: 0xd89a3a, metalness: 1, roughness: .3, emissive: 0x6a2a00 }), eye = new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 3.2, .6) }), tooth = new THREE.MeshStandardMaterial({ color: 0xf2ead8, roughness: .4 });
    const h = new THREE.Group(); bx(h, 1.05, .8, 1.15, 0, 0, 0, mat); bx(h, .78, .45, 1.05, 0, -.06, .95, mat); bx(h, .8, .14, .14, 0, .2, 1.3, gold); for (const s of [1, -1]) { bx(h, .14, .12, .14, s * .45, .15, .45, eye); const horn = new THREE.Mesh(new THREE.ConeGeometry(.11, .95, 5), gold); horn.position.set(s * .32, .5, -.55); horn.rotation.set(-1.1, 0, s * -.3); h.add(horn); for (let k = 0; k < 3; k++) { const t = new THREE.Mesh(new THREE.ConeGeometry(.05, .16, 4), tooth); t.position.set(s * (.18 + k * .1), -.32, 1.15 - k * .2); t.rotation.x = PI; h.add(t); } }
    const jaw = new THREE.Group(); jaw.position.set(0, -.3, .35); h.add(jaw); bx(jaw, .7, .18, 1.0, 0, -.05, .5, mat); h.visible = false; G.render.scene.add(h); DRAGON = { h, jaw, body, NS }; pools.dragon = [h]; pools.dbody = [body]; }
});

// ---------- the scenes ----------
const PB = [[0, 0], [2.6, 2.2], [-2.7, 2.6], [2.2, -1.6], [-2.4, -1.2], [0, .4]], PT = [.55, .95, 1.27, 1.53, 1.73, 1.9];
const TS = [0, 1, 2, 3, 4].map(k => { const w = -PI * .8 + k * 1.15, x = sin(w) * 1.9, z = cos(w) * 1.9; return { t: 1.25 + k * .48, x, z, r: Math.atan2(-x, -z) }; });
const DK = [[1, -1.2, -2.5, -6], [1.25, -2.1, .9, -5.6], [1.5, 0, 2.6, -2.9], [1.75, 2.3, 3.8, -5], [2, 0, 5, -7.2], [2.3, -3.6, 6.4, -4], [2.65, -6, 7.5, 1], [3, -1, 8.5, 6], [3.35, 5, 9, 2], [3.7, 3, 11, -4], [3.95, 0, 13, -3], [4.4, 0, 1, 0], [4.7, 0, -5, 3], [5.0, 0, -9, 6]];

Object.assign(SCENES, {
  homer: { col: 0xfff0c0, end: 3.8, boom: 2.62, slow: [[2.45, 2.62, .3]],
    K: track([[0, 'guard', -1.6], [.3, 'walkA', -1.8], [.6, 'batrest', -2.0], [.95, 'point', -2.0], [1.4, 'point', -2.0], [1.6, 'bat0', -1.95], [1.78, 'batW', -1.95], [1.95, 'bat0', -1.95], [2.32, 'batW', -2.0], [2.52, 'bat1', -1.9, { e: 'i' }], [2.66, 'bat1', -1.9], [2.85, 'bat2', -1.9], [3.25, 'bat2', -1.9], [3.8, 'batrest', -1.95]]),
    V: track([D0(), [2.4, 'daze', 0], [2.6, 'shock', 0]]),
    cam: [[0, [3, 1.5, -1.6], 'm', 52], [.9, [1.4, 2, -3.4], 'k', 44], [1.4, [1.3, 1.9, -3.2], [-1, 7, 5], 50], [1.55, [3.2, 1.1, -1.2], 'm', 50, 1], [2.4, [2.6, .9, -1], 'm', 46], [2.6, [2.4, 1, -.9], 'v', 42, 0, .06], [2.64, [1.2, 1.4, -5], [0, 5, 10], 66, 1, .15], [3.8, [1.6, 2, -5.5], [0, 10, 18], 70]],
    live(S, t) { if (t > 1.95 && t < 2.5) charge(S, S.f.body.J[8], 0xfff0c0, 1, 1.2); if (t > 1 && t < 1.35 && beat(S, .3)) F.flare(S.hand(1), 0xfff0c0, .6, .12); },
    E: [[.45, S => { hold(S, 'bat', 1.15, 0xfff0c0, 3.75, { g: .15, grow: .2 }); G.sfx('draw', S.f.pos, .6, .6); }], [1, S => { G.sfx('cheer', null, .6); G.ui.feed && S.f === G.me && F.num(S.hand(1), 'Calling it', 'word'); }],
      [2.6, S => { S.freeze(.18, .9); const q = S.vic(); G.sfx('bat', q, 1.4); G.sfx('cheer', null, 1); punchFx(S, q, 0xfff0c0, 1.3); S.launch(30, 26, { star: 1 }); sonic(S, q, 0xfff0c0, 6, 22); boom(S, 0, S.I.R, 0xffe6a0, .8); S.blast(); }]] },

  pinball: { col: 0x7dffb0, end: 4.3, boom: 3.0, wide: 3, far: 3.2, slow: [[2.45, 2.74, .35]],
    K: track([[0, 'guard', -1.6], [.3, 'low', -1.3], [.5, 'skick', -1.0, { e: 'i' }], [.58, 'skick', -1.0], [.6, S => S.kp || 'low', -1.0], [1.9, S => S.kp || 'low', -1.0], [1.95, 'low', -1.1], [2.05, 'kickup', -.9, { e: 'i' }], [2.2, 'tuck', -.6, { y: 3, e: 'o', fl: -PI }], [2.55, 'tuck', -.3, { y: 5.6, fl: -PI * 2, e: 'o' }], [2.7, 'kickup', -.1, { y: 5.6, fl: -PI * 2.8, e: 'i' }], [2.9, 'kickup', -.1, { y: 5.3, fl: -PI * 2.95 }], [3.2, 'tuck', -1.2, { y: 1, fl: -PI * 4, e: 'i' }], [3.4, 'low', -1.6, { y: 0, fl: -PI * 4 }], [3.401, 'low', -1.6, { fl: 0 }], [4, 'stand', -1.6]]),
    V: track([D0(), [.5, 'daze', 0], [.58, 'jerk', 0], [1.9, S => S.n & 1 ? 'jerk' : 'float', 0], [1.95, 'daze', .4], [2.05, 'float', .4, { y: .3 }], [2.45, 'float', .4, { y: 4.7, e: 'o', fl: -1 }], [2.7, 'float', .3, { y: 5, fl: -1.4 }], [2.74, 'fold', .3, { y: 4.7, fl: -1.4, e: 'l' }], [2.98, 'flat', .3, { y: -.2, fl: -1.5, e: 'i' }]]),
    over(S, t) {
      if (t < PT[0] || t >= PT[5]) return; let i = 0; while (i < 4 && t >= PT[i + 1]) i++; const [x0, z0] = PB[i], [x1, z1] = PB[i + 1], L = PT[i + 1] - PT[i], u = (t - PT[i]) / L;
      S.v.x = lerp(x0, x1, u); S.v.z = lerp(z0, z1, u); S.v.y = .3 + sin(u * PI) * .8; S.v.fl = -t * 9; S.v.r = Math.atan2(x0 - x1, z0 - z1);
      // the killer is already waiting where they come down next
      const j = u < .4 ? i : i + 1, [kx, kz] = PB[j], [nx, nz] = PB[Math.min(5, j + 1)], dx = nx - kx, dz = nz - kz, l = Math.hypot(dx, dz) || 1; S.k.x = j === 5 ? 0 : kx - dx / l * 1.0; S.k.z = j === 5 ? -.7 : kz - dz / l * 1.0; S.k.r = j === 5 ? 0 : Math.atan2(dx, dz); S.k.y = 0;
      S.kp = u < .14 ? 'skick' : j > i && PT[i + 1] - t < .07 && j < 5 ? 'skick' : 'low'; if (j !== S.kj) { S.kj = j; F.magic(S.f.mid(b), 12, 0x7dffb0, .5, 2); G.sfx('blink', S.f.pos, .4, 1.3); }
    },
    live(S, t) {
      if (t >= PT[0] && t < PT[5]) { let i = 0; while (i < 4 && t >= PT[i + 1]) i++; if (i !== S.leg) { S.leg = i; S.n++; const q = S.vic(); punchFx(S, q, 0x7dffb0, .8 + i * .12); G.sfx('kick', q, 1, 1 + i * .08); G.render.warp(q, 2.5, .35, 1.2); S.freeze(.05, .3); F.ring(q, 2.5, 0x7dffb0, .3); G.arena.thrill(.2); } const q = S.vic(); F.sparks(q, 2, 0x7dffb0, 3); if (beat(S, .035)) F.ghost(S.t, 0x7dffb0, .25); }
    },
    cam: [[0, [3, 1.6, -2.2], 'm', 52], [.5, [2.6, 1.2, -2.2], 'v', 52], [.6, orbit(4.6, 4, 1.3, .7), [0, .8, .5], 62, 1], [1.9, orbit(4.6, 4, 1.3, .7), [0, .8, .5], 62], [1.95, [3.2, .6, -1.5], 'v', 58, 1], [2.5, [3.6, 4, -2.4], 'v', 56], [2.7, [3.2, 6.3, -1.4], 'v', 50, 0, .1], [2.75, [5, 1, -5], 'v', 70, 1, -.12], [4.3, [3.4, 1.6, -4], 'k', 56]],
    E: [[2.05, S => { const q = S.vic(); punchFx(S, q, 0x7dffb0, 1); G.sfx('kick', q, 1.1); G.sfx('launch', q, .9); F.ringDust(S.at(.4), 14, 2.4); }], [2.4, S => G.sfx('riser', S.f.pos, .8, 1.3)],
      [2.72, S => { S.freeze(.14, .8); const q = S.vic(); punchFx(S, q, 0x7dffb0, 1.5); G.sfx('punch2', q, 1.2, .8); G.render.warp(q, 4, .5, 2); F.wave('beam', S.at(.3), 1, .5, 0x7dffb0); }],
      [3.0, S => { S.freeze(.12); S.launch(2, 26, { star: 1 }); boom(S, .3, S.I.R, 0x7dffb0, 1.2); S.blast({ z: .3 }); }]] },

  iai: { col: 0xff5a7a, end: 4.6, boom: 3.4, far: 4.2,
    K: track([[0, 'guard', -1.5], [.35, 'slide', -4.6, { e: 'o' }], [.7, 'iai0', -4.6], [1.58, 'iai0', -4.65], [1.6, 'iai0', -4.6], [1.67, 'iai1', 3.4, { e: 'l' }], [2.4, 'iai1', 3.5], [2.85, 'iai3', 3.5], [3.2, 'iai2', 3.5], [4.6, 'iai2', 3.5]]),
    V: track([D0(), [1.6, 'daze', 0], [1.66, 'shock', 0], [3.4, 'shock', 0]]),
    cam: [[0, [2.8, 1.5, -2], 'm', 52], [.7, [2.2, .7, -3.6], 'k', 48], [1.4, [1.8, 1.3, -2.7], 'k', 42], [1.58, [1.7, 1.3, -2.8], 'k', 38], [1.62, [5.5, 1.3, -.2], 'm', 72, 1, .1], [2.4, [4.8, 1.2, -.1], 'm', 64, 0, .04], [2.45, [1.2, 1.5, 5.6], [0, 1.3, 3.5], 46, 1], [3.2, [1.1, 1.4, 5.2], [0, 1.4, 3.2], 42], [3.3, [3, 1.2, -2.6], 'v', 58, 1, .12], [4.6, [3.6, 1.6, -2], 'm', 60]],
    live(S, t) {
      S.mono = t > 1.66 && t < 3.32 ? .85 : 0; if (t > .7 && t < 1.58) { charge(S, S.f.body.J[0], 0xff5a7a, 1, 1.8); if (beat(S, .45)) { F.ring(S.f.pos, 2 + t, 0xff5a7a, .4); G.render.shake(.05, S.f.pos); } }
      if (t > 1.67 && t < 3.3 && S.held && beat(S, .05, 1)) { const q = S.vic(); a.copy(S.x).multiplyScalar(.6).addScaledVector(UP, .3); F.part(q.x - a.x * .5, q.y - a.y * .5, q.z - a.z * .5, a.x, a.y, a.z, .07, 4, 1.4, 1.8, 1, .012, 0, 0, 0, 1, 1, 1.2); }
    },
    E: [[.1, S => { S.kat = F.blade({ k: 'katana', p: V(), d: V(0, 1, 0), w: V(), s: 1, c: 0xff5a7a, g: .55, grow: .25, burn: .4, life: 99, move(q) { if (done(S, q)) return; const t = S.age, J = S.f.body.J, y = S.f.dyaw, fd = a.set(sin(y), 0, cos(y)), lf = b.set(cos(y), 0, -sin(y)), sh = c.copy(fd).multiplyScalar(-.8).addScaledVector(UP, -.5).addScaledVector(lf, .15).normalize(), out = V().copy(lf).multiplyScalar(-.85).addScaledVector(fd, .35).addScaledVector(UP, -.25).normalize();
        const hip = V().copy(J[0]).addScaledVector(lf, .3).addScaledVector(fd, .28).addScaledVector(UP, .05); let grip = hip; if (t < 1.6 || t > 3.2) q.d.copy(sh); else if (t < 1.67) { q.d.copy(sh).lerp(out, (t - 1.6) / .07).normalize(); grip = J[8]; } else if (t < 2.4) { q.d.copy(out); grip = J[8]; } else if (t < 2.85) { const k = sin((t - 2.4) / .45 * PI); q.d.copy(out).addScaledVector(UP, -k * .8).normalize(); grip = J[8]; } else { const k = smooth((t - 2.85) / .35); q.d.copy(out).lerp(sh, k).normalize(); grip = V().copy(J[8]).lerp(hip, k); }
        q.w.copy(fd); q.p.copy(grip).addScaledVector(q.d, .43); } }); }],
      [.75, S => G.sfx('draw', S.f.pos, .4, .7)], [1.58, S => G.sfx('riser', S.f.pos, .5, 2)],
      [1.62, S => { const p = S.at(-4.6, 0, 1.15); cut(p, S.d, 8.2, WHITE, .05, .7); cut(V().copy(p).addScaledVector(UP, .05), S.d, 8.2, 0xff5a7a, .02, .9); G.sfx('blink', S.f.pos, 1, .8); G.sfx('swing2', S.vic(), 1.2, 1.5); F.ringDust(S.at(-2), 16, 3); for (let i = 0; i < 12; i++) F.part(p.x + S.d.x * i * .7, p.y - .9, p.z + S.d.z * i * .7, rand(-1, 1), rand(1, 3), rand(-1, 1), .8, 1.2, 1.2, 1.3, .4, .5, .6, -.3, 2, 2, 0); }],
      [1.66, S => { S.freeze(.06, .4); G.render.warp(S.vic(), 3, .4, 1); }], [3.18, S => { G.sfx('ting', S.f.pos, .9); G.sfx('guard', S.f.pos, 1, .8); }],
      [3.3, S => { const q = S.vic(); for (let i = 0; i < 9; i++) { const w = i * 1.94, d = V().copy(S.x).multiplyScalar(cos(w)).addScaledVector(UP, sin(w)).addScaledVector(S.d, rand(-.3, .3)).normalize(); cut(V().copy(q).addScaledVector(d, -1.6), d, 3.2, i % 2 ? WHITE : 0xff5a7a, .04, .5); } F.flare(q, WHITE, 3, .2); G.sfx('zap', q, 1, 1.5); G.sfx('hit2', q, 1, 1.4); }],
      [3.4, S => { S.freeze(.12, .9); const q = S.vic(); punchFx(S, q, 0xff5a7a, 1.4); S.launch(-3, 16); boom(S, 0, S.I.R, 0xff5a7a, 1.1); for (let i = 0; i < 30; i++) F.part(q.x, q.y, q.z, rand(-6, 6), rand(1, 7), rand(-6, 6), rand(.5, 1.2), 2.4, .3, .5, 1, rand(.03, .07), 0, 9, .5, 0, 1); S.blast(); }]] },

  driver: { col: 0xff7a5a, end: 4.3, boom: 2.2, slow: [[1.5, 1.8, .45]],
    K: track([[0, 'guard', -1.6], [.25, 'low', -1.2], [.38, 'grab', -.55, { e: 'i' }], [.6, 'grab', -.55], [.72, 'low', -.55], [1.4, 'hugup', -.55, { y: 9, e: 'o', r: PI * 2 }], [1.65, 'hugup', -.55, { y: 9.5, r: PI * 2.4, e: 'o' }], [1.78, 'hugup', -.55, { y: 9.4, r: PI * 2.5 }], [2.2, 'hugup', -.55, { y: .35, r: PI * 6, e: 'i' }], [2.25, 'low', -.6, { y: 0 }], [2.6, 'low', -.6], [2.9, 'tuck', -2.4, { y: 1.8, fl: -PI, e: 'o' }], [3.2, 'low', -3.4, { y: 0, fl: -PI * 2, e: 'i' }], [3.201, 'low', -3.4, { fl: 0 }], [3.6, 'cool', -3.4], [4.3, 'cool', -3.4]]),
    V: track([D0(), [.38, 'daze', 0], [.45, 'float', 0], [2.2, 'float', 0], [2.25, 'flat', 0, { y: -.45, fl: PI }], [2.9, S => S.n & 1 ? 'jerk' : 'flat', 0, { y: -.45, fl: PI }], [3.3, 'jerk', 0, { y: -.45, fl: PI }]]),
    over(S, t) { if (t < .4 || t >= 2.25) return; const k = S.k, u = smooth(clamp((t - .4) / .3)); S.v.x = k.x + sin(k.r) * .55; S.v.z = k.z + cos(k.r) * .55; S.v.r = k.r + PI; S.v.y = k.y + u * .75; S.v.fl = u * PI; },
    cam: [[0, [2.8, 1.4, -1.8], 'm', 52], [.4, [2, 1, -1.4], 'm', 48], [.7, [3.4, .4, -1.8], 'm', 62, 1], [1.35, [4.5, 4, -3], 'm', 62], [1.6, [2.6, 11, -2.8], 'm', 50, 0, .15], [1.78, [3, 10.5, -2.4], 'm', 52], [1.8, [4.4, 1.2, -4.4], [0, 4, 0], 70, 1, -.1], [2.2, [4.4, 2.4, -4.4], [0, .8, 0], 66], [2.6, [3, 2.8, -3.4], [0, .6, -.5], 58], [4.3, [3.4, 3, -4.6], [0, .8, -1.2], 60]],
    live(S, t) { if (t > .72 && t < 1.4) F.dust(S.f.pos, 2, .8, 2); if (t > 1.8 && t < 2.2) { const p = S.f.mid(b); for (let i = 0; i < 4; i++) F.part(p.x + rand(-1.5, 1.5), p.y + rand(-1, 2), p.z + rand(-1.5, 1.5), 0, 40, 0, .12, 1.4, 1.4, 1.5, .5, .025, 0, 0, 0, 1, 1, 1.6); F.fire(S.vic(), 4, 1.2, 0xff6a2a, -2); if (beat(S, .06)) F.ring(S.f.pos, 2, 0xff7a5a, .25); } if (t > 2.6 && t < 3.3 && beat(S, .16)) { S.n++; F.dust(S.at(0), 3, 1, 2); } },
    E: [[.38, S => { const q = S.vic(); G.sfx('punch2', q, .8); F.wave('dome', q, 1.4, .25, 0xff7a5a); }], [.72, S => { G.sfx('jump', S.f.pos, 1); G.sfx('launch', S.f.pos, 1, .8); F.crack(S.f.pos, 2.2, 0xff7a5a); F.ringDust(S.f.pos, 20, 3); rocks.ring(S.f.pos, 1.6, 7, .45); G.render.warp(S.f.mid(b), 3, .5, 1); }], [1.6, S => G.sfx('riser', S.f.pos, 1, 1.1)], [1.8, S => G.sfx('wave', S.f.pos, 1.2, .6)],
      [2.2, S => { S.freeze(.16, 1); const g = boom(S, 0, S.I.R, 0xff7a5a, 1.5); F.crack(g, 5, 0xff5a20); F.sparks(V().copy(g).setY(g.y + .5), 90, 0xffa070, 20); G.sfx('slam', g, 1.3); G.sfx('sonic', g, .7, 1.2); S.blast(); }], [3.3, S => { G.sfx('thud', S.vic(), .8); S.launch(1, 5); }]] },

  six: { col: 0x9a6cff, end: 4.4, boom: 3.3, wide: 2.6,
    clones: (S, t) => { if (t < .9 || t > 3.34) return null; const k = smooth(clamp((t - .9) / .45)), f = t > 3.1 ? clamp((3.34 - t) / .24) : 1; return [1, 2, 3, 4, 5].map(i => ({ a: k * i * PI / 3, g: 1.5 * f + .2 })); },
    K: track([[0, 'guard', -1.5], [.3, 'slide', -3.2, { e: 'o' }], [.6, 'sign', -3.2], [1.3, 'sign', -3.2], [1.42, 'low', -3], [1.52, 'jabR', -1, { e: 'i' }], [1.62, 'jabR', -.95], [1.78, 'low', -2.6, { e: 'o' }], [1.9, 'jabL', -1, { e: 'i' }], [2, 'jabL', -.95], [2.15, 'low', -2.2, { e: 'o' }], [2.28, 'kickup', -1.05, { e: 'i' }], [2.45, 'kickup', -1.05], [2.55, 'low', -1.6], [2.85, 'tuck', -1.6, { y: 5.2, e: 'o', fl: -PI * 2 }], [3, 'dive', -1.4, { y: 5.6, e: 'o' }], [3.05, 'dive', -1.3, { y: 5.6 }], [3.3, 'dive', -.5, { y: .4, e: 'i' }], [3.35, 'fists', -.7, { y: 0 }], [3.9, 'fists', -.7], [4.4, 'stand', -.9]]),
    V: track([D0(), [1.5, 'daze', 0], [1.52, 'jerk', 0, { y: .1 }], [1.9, 'float', 0, { y: .2 }], [2.28, 'jerk', 0], [2.3, 'float', 0, { y: .5, e: 'i' }], [2.9, 'float', 0, { y: 4.5, e: 'o', fl: -1 }], [3.05, 'float', 0, { y: 4.8, fl: -1.3 }], [3.15, 'fold', 0, { y: 3.6, fl: -1.2, e: 'i' }], [3.3, 'flat', 0, { y: -.2, fl: -1.5, e: 'i' }]]),
    cam: [[0, [3, 1.5, -2], 'm', 52], [.6, [2, 1.1, -4.5], 'k', 44], [1.25, [1.4, 1.2, -4.6], 'k', 40], [1.3, orbit(4.4, 3.2, .4, .9), [0, 1, 0], 62, 1], [2.5, orbit(4.4, 3.2, .4, .9), [0, 1.5, 0], 62], [2.55, [4.5, .6, -3.5], [0, 3, 0], 66, 1], [3, [4.5, .7, -3.5], [0, 4.5, 0], 62, 0, .1], [3.32, [5.5, 1.5, -5.5], 'v', 68, 1, -.12], [4.4, [3.8, 1.7, -4], 'k', 56]],
    live(S, t) { if (t > .6 && t < 1.3) { charge(S, S.hand(), 0x9a6cff, 2, 1.4); aura(S, 0x9a6cff, 1); } if (t > .9 && t < 1.35 && beat(S, .08)) for (let i = 1; i < 6; i++) { const w = i * PI / 3 * smooth(clamp((t - .9) / .45)), r = 3.2; F.part(S.o.x + sin(S.yaw + PI + w) * r, S.f.pos.y + .2, S.o.z + cos(S.yaw + PI + w) * r, 0, 1.2, 0, .9, .25, .12, .4, .5, .7, .9, -.2, 1, 2, 0); } },
    E: [[.95, S => { G.sfx('blink', S.f.pos, 1, .7); G.sfx('wave', S.f.pos, .7, .5); }], ...[1.52, 1.9, 2.28].map((t, i) => [t, S => { const q = S.vic(); punchFx(S, q, 0x9a6cff, .9 + i * .25); for (let k = 0; k < 6; k++) { const w = k * PI / 3 + S.yaw + PI, p = V(q.x + sin(w) * .5, q.y + rand(-.3, .3), q.z + cos(w) * .5); F.flare(p, k % 2 ? WHITE : 0x9a6cff, .8, .1); F.sparks(p, 8, 0xc9a8ff, 9); } G.sfx(i === 2 ? 'kick' : 'punch2', q, 1.1, 1 - i * .1); G.render.warp(q, 3, .4, 1.3); S.freeze(.07, .5); }]),
      [2.4, S => G.sfx('riser', S.f.pos, .9, 1)], [3.12, S => { S.freeze(.1); const q = S.vic(); punchFx(S, q, 0x9a6cff, 1.3); G.sfx('punch2', q, 1.2, .7); }],
      [3.3, S => { S.freeze(.12, .9); S.launch(2, 28, { star: 1 }); const g = boom(S, 0, S.I.R, 0x9a6cff, 1.4); for (let k = 0; k < 6; k++) { const w = k * PI / 3 + S.yaw + PI; F.crack(V(g.x + sin(w) * .6, g.y, g.z + cos(w) * .6), 2.2, 0x9a6cff); } S.blast(); }]] },

  storm: { col: 0x8fc8ff, end: 4.9, boom: 3.75, wide: 2, slow: [[3.55, 3.75, .4]],
    K: track([[0, 'guard', -1.5], [.35, 'slide', -5, { e: 'o' }], [.7, 'sky', -5], [2.42, 'sky', -5.05], [2.52, 'clench', -5, { e: 'i' }], [3.4, 'clench', -5], [3.55, 'chop', -4.8, { e: 'i' }], [4.2, 'chop', -4.8], [4.9, 'stand', -4.9]]),
    V: track([D0(), [1.2, 'daze2', 0], [2.6, 'shock', 0], [3.1, S => S.n & 1 ? 'jerk' : 'shock', 0], [3.75, 'shock', 0]]),
    cam: [[0, [3, 1.5, -2], 'm', 52], [.7, [2.6, 1, -5.5], 'k', 50], [1.2, [5.5, 1.4, -3], [0, 3.6, 0], 62], [2.4, [5, 1, -2], [0, 3.2, 0], 58], [2.55, [2.2, 1.6, -6.8], [0, 2.6, 0], 52, 1], [3.35, [3.5, 1.2, -4], [0, 2, 0], 60, 1], [3.5, [4.4, 1, -4.4], [0, 7, 0], 68, 0, .1], [3.78, [6, 2, -6.5], 'v', 70, 1, -.1], [4.9, [4.4, 1.8, -6.5], 'm', 60]],
    live(S, t) { if (t > .7 && t < 2.5) { aura(S, 0x8fc8ff, 2); if (beat(S, .4)) F.ring(S.f.pos, 3, 0x8fc8ff, .4); } if (t > 2.9 && t < 3.55) { const g = S.at(0, 0, 14); F.suck(g, 5, 0xbfe2ff, 3); } },
    E: [[.8, S => { G.sfx('riser', S.f.pos, 1, .7); for (let i = 0; i < 24; i++) G.after(i * .045, () => { if (S.f.sc !== S) return; const w = i * 2.39996, o = { w, h: 2.3 + (i % 4) * 1.15, R: 3.4 + (i % 3) * .6, lx: sin(w * 1.7) * rand(.9, 2.3), lz: cos(w * 1.7) * rand(.9, 2.3), fire: 2.62 + i * .028 }; const p = S.at(cos(w) * o.R, sin(w) * o.R, o.h); F.magic(p, 6, 0xbfe2ff, .3, 1); if (i % 3 === 0) G.sfx('draw', p, .35, 1.4);
        F.blade({ k: 'sword', p: V(), d: V(0, 1, 0), r: rand(6.28), s: 1.15, c: 0x8fc8ff, g: .9, grow: .3, burn: .3, life: 99, move(q, dt) { if (done(S, q)) return; const t = S.age, sp1 = t * .3;
          if (t < o.fire) { q.p.copy(S.at(cos(o.w + sp1) * o.R, sin(o.w + sp1) * o.R, o.h + sin(t * 2 + o.w) * .12)); q.d.subVectors(S.at(0, 0, 1.1), q.p).normalize(); if (t > 2.45) q.p.x += rand(-.03, .03); }
          else if (t < 3.75) { if (!o.from) o.from = q.p.clone(); const end = S.at(o.lz, o.lx, 0), k = clamp((t - o.fire) / .13); q.d.subVectors(end, o.from).normalize(); q.p.lerpVectors(o.from, end, k * k).addScaledVector(q.d, .3 - .69); if (k >= 1 && !o.hit) { o.hit = 1; F.sparks(end, 14, 0xcfe8ff, 9); F.dust(end, 3, .7); G.sfx(Math.random() < .5 ? 'hit' : 'block', end, .5, rand(.8, 1.3)); if (Math.hypot(o.lx, o.lz) < 1.5) { S.n++; S.t.flash = .8; } } }
          else { if (!o.v) { o.v = V(q.p.x - S.o.x, 0, q.p.z - S.o.z).normalize().multiplyScalar(rand(9, 15)).setY(rand(5, 9)); q.life = q.t + .8; q.burn = .5; } o.v.y -= 20 * dt; q.p.addScaledVector(o.v, dt); q.d.applyAxisAngle(UP, dt * 9).y += dt * 3; q.d.normalize(); } } }); }); }],
      [2.5, S => { G.sfx('clash', S.f.pos, 1); G.render.shake(.3, S.f.pos); }], [2.62, S => G.sfx('swing2', S.vic(), 1.2, .8)],
      [2.9, S => { G.sfx('riser', S.at(0, 0, 14), 1, .6); F.blade({ k: 'great', p: S.at(0, 0, 16), d: V(0, -1, 0), w: S.x.clone(), s: 7, c: 0x9fd8ff, g: 1.6, grow: .55, burn: .6, life: 99, move(q) { if (done(S, q)) return; const t = S.age, k = EASE.i(clamp((t - 3.55) / .2)); q.p.copy(S.at(0, 0, lerp(16, 3.3, k))); if (t > 4.4) q.life = Math.min(q.life, q.t + .5); } }); }],
      [3.55, S => G.sfx('wave', S.vic(), 1.2, .6)],
      [3.75, S => { S.freeze(.15, 1); const q = S.vic(); S.launch(4, 28, { star: 1 }); boom(S, 0, S.I.R, 0x8fc8ff, 1.5); punchFx(S, q, 0xbfe2ff, 1.5); G.sfx('slam', q, 1.2); G.sfx('break', q, 1); F.wave('beam', S.at(0), 1.6, .7, 0x8fc8ff); S.blast(); }]] },

  cannon: { col: 0x7fc8ff, end: 4.8, boom: 3.3, far: 6.5, slow: [[2.5, 2.66, .35]],
    K: track([[0, 'guard', -1.5], [.18, 'shove', -1.15, { e: 'i' }], [.32, 'shove', -1.15], [.6, 'slide', -4.8, { e: 'o' }], [.9, 'beam0', -4.8], [2.55, 'beam0', -4.9], [2.65, 'beam1', -4.7, { e: 'i' }], [3.6, 'beam1', -4.75], [4.2, 'stand', -4.8]]),
    V: track([D0(), [.18, 'daze', 0], [.4, 'shock', .5, { e: 'o' }], [1, 'daze', .5], [2.65, 'daze', .5], [2.7, 'fold', .8, { e: 'l' }], [3.3, 'fold', 6, { y: .6, e: 'i' }]]),
    cam: [[0, [2.8, 1.5, -1.2], 'm', 50], [.4, [2.8, 1.4, -2], 'm', 52], [.9, [2, 1, -6.2], 'k', 48, 1], [2, [1.4, 1.1, -5.8], [0, 1.2, -4.7], 40], [2.55, [1.3, 1.1, -5.8], [0, 1.2, -4.6], 36], [2.6, [3.5, .8, -7.5], [0, 1.2, 2], 64, 1, .08], [3.2, [4, 1, -6], [0, 1.2, 4], 66], [3.3, [5.5, 1.6, 3], 'v', 70, 1, -.1], [4.8, [4, 1.8, -6], 'k', 58]],
    ball: S => { const J = S.f.body.J; return V().addVectors(J[5], J[8]).multiplyScalar(.5).addScaledVector(S.d, .25); },
    live(S, t) {
      if (S.orb) { const p = this.ball(S), k = smooth(clamp((t - .9) / 1.6)), R = t < 2.65 ? .08 + k * .42 : lerp(.5, .05, clamp((t - 2.65) / .2)); S.orb.position.copy(p); S.orb.scale.setScalar(Math.max(.02, R * (1 + sin(t * 40) * .05))); S.orb.material.uniforms.uT.value = t; if (t < 2.65) { charge(S, p, 0x9fd8ff, 3 + k * 4, 2 + k); if (Math.random() < .3) F.bolt(p, V(p.x + rand(-1.3, 1.3), p.y + rand(-1, 1.3), p.z + rand(-1.3, 1.3)), 0x9fd8ff, .02, .25); aura(S, 0x7fc8ff, 1); if (beat(S, .3)) { F.light(p, 0x9fd8ff, 100, .3); G.render.shake(.05 + k * .1, p); } } else if (t > 2.9) { S.orb.visible = false; S.orb = null; } }
      if (t > 2.65 && t < 3.55) { const p = this.ball(S); for (let i = 0; i < 3; i++) { const z = rand(1, 20), w = rand(6.28), r = rand(.6, 1.6); a.copy(p).addScaledVector(S.d, z).addScaledVector(S.x, cos(w) * r).addScaledVector(UP, sin(w) * r); F.part(a.x, a.y, a.z, S.d.x * 30, 0, S.d.z * 30, .15, 1.2, 2, 3, .7, .03, 0, 0, 0, 1, 1, 1.5); } if (beat(S, .1)) { const r = F.wave('ring', p, 2.4, .5, 0x9fd8ff, S.q, .5); if (r) r.v = S.d.clone().multiplyScalar(26); F.light(V().copy(p).addScaledVector(S.d, 4), 0x9fd8ff, 160, .2); G.render.shake(.18, p); } if (beat(S, .05, 1) && S.held) { F.sparks(S.vic(), 10, 0xcfe8ff, 10, S.d); S.n++; S.t.flash = 1; } }
    },
    E: [[.18, S => { const q = S.vic(); G.sfx('punch2', q, .8); F.wave('dome', q, 1.3, .25, 0x7fc8ff); }], [.9, S => { S.orb = take('orb', S); G.sfx('riser', S.f.pos, 1, .5); rocks.lift(S, S.f.pos, 14, 1, 4, 2.6); }], [1.8, S => G.sfx('riser', S.f.pos, 1, 1)],
      [2.65, S => { const p = this_ball(S); G.sfx('beam', p, 1.4); G.sfx('sonic', p, 1, 1.2); F.shape('ray', p, 1.15, 28, 1, 0x7fc8ff, S.q); F.shape('ray', p, .5, 28, 1, WHITE, S.q); F.flare(p, WHITE, 4, .25); G.render.warp(p, 5, .6, 2); F.ringDust(S.f.pos, 24, 3); F.crack(S.f.pos, 2.4, 0x7fc8ff); rocks.line(S.at(-4), S.at(9), 14, .6); for (let i = 1; i < 6; i++) G.after(i * .05, () => F.crack(S.at(-4 + i * 2.6), 1.8, 0x7fc8ff)); }],
      [3.3, S => { S.freeze(.12, .9); S.launch(26, 12, { star: 1 }); boom(S, 4, S.I.R, 0x7fc8ff, 1.3); S.blast({ z: 3.5 }); }]] },

  time: { col: 0xbfd0ff, end: 5.4, boom: 4.5, wide: 2.4,
    tempo: (S, t) => t > .78 && t < 4.05 ? .04 : 1,
    K: track([[0, 'guard', -1.5], [.3, 'stand', -1.6], [.6, 'snap', -1.6], [1.24, 'snap', -1.6], ...TS.flatMap((s, k) => [[s.t, 'stand', s.z, { x: s.x, r: s.r }], [s.t + .16, 'cast', s.z, { x: s.x, r: s.r, e: 'i' }], [s.t + .46, 'cast', s.z, { x: s.x, r: s.r }]]), [3.6, 'cool', -3.6, { x: 0, r: PI }], [3.92, 'cool', -3.6, { r: PI }], [4, 'snap', -3.6, { r: PI }], [4.6, 'snap', -3.6, { r: PI }], [5.4, 'cool', -3.6, { r: PI }]]),
    V: track([D0(), [.6, 'daze', 0], [.76, 'jerk', 0, { y: .25 }], [4.05, 'jerk', 0, { y: .25 }], [4.1, 'fold', .2, { y: .3 }], [4.5, S => S.n & 1 ? 'jerk' : 'fold', .3, { y: .3 }]]),
    cam: [[0, [3, 1.5, -1.6], 'm', 52], [.55, [1.3, 1.5, -3.6], 'k', 40], [.76, [1.4, 1.5, -3.7], 'k', 38], [.8, orbit(4.6, 2.2, .8, .5), [0, 1.2, 0], 58, 1], [3.55, orbit(4.6, 2.2, .8, .5), [0, 1.2, 0], 58], [3.6, [1.5, 1.6, -6.4], 'k', 44, 1], [4.02, [1.4, 1.6, -6.2], 'k', 40], [4.06, [3.5, 1.3, -1.5], 'v', 60, 1, .12], [4.6, [5, 1.4, -4.5], 'v', 68, 1], [5.4, [3.8, 1.7, -4.6], 'k', 56]],
    live(S, t) {
      S.mono = t > .78 && t < 4.05 ? .95 : 0; if (t > .78 && t < 4.05 && beat(S, .5)) G.sfx('tick', S.vic(), .8);
      const k = TS.findIndex(s => t >= s.t && t < s.t + .48); if (k >= 0 && k !== S.spot) { S.spot = k; F.magic(S.f.mid(b), 14, 0xbfd0ff, .5, 2); G.sfx('blink', S.f.pos, .5, 1.4); }
    },
    E: [[.74, S => { const q = S.vic(); G.sfx('clap', S.hand(), 1.2, 1.4); G.sfx('slow', q, 1, .5); F.wave('dome', q, 14, 1.4, 0x9fb8ff); F.ring(S.at(0), 9, 0xbfd0ff, 1.4); G.render.warp(q, 9, .9, 1.6); for (let i = 0; i < 12; i++) { const w = i / 12 * PI * 2; F.blade({ p: S.at(cos(w) * 5, sin(w) * 5, .08), d: V().copy(S.d).multiplyScalar(cos(w)).addScaledVector(S.x, sin(w)), s: i % 3 ? .35 : .6, c: 0xbfd0ff, life: 3.3 }); } for (const [n, s] of [[0, 3.4], [1, 2.2]]) F.blade({ p: V(), d: V(), s, c: WHITE, life: 3.3, move: q => { const w = n ? 2.2 : (S.age - .74) * .05; q.d.copy(S.d).multiplyScalar(cos(w)).addScaledVector(S.x, sin(w)); q.p.copy(S.at(0, 0, .1)).addScaledVector(q.d, s * .5); } }); }],
      ...TS.map((s, k) => [s.t + .16, S => { const h = S.hand(), q = S.vic(); G.sfx('swing', h, .6, 1.5); for (let i = 0; i < 6; i++) { const w = Math.atan2(s.x, s.z) + (i - 2.5) * .32, y = (i % 3 - 1) * .5, end = V(q.x + sin(S.yaw + w) * 1.25, q.y + y, q.z + cos(S.yaw + w) * 1.25), from = h.clone(), o = { at: rand(0, .12) };
        F.blade({ k: 'knife', p: from.clone(), d: V().subVectors(q, end).normalize(), s: .45, c: 0xbfd0ff, g: .6, grow: .05, burn: .15, life: 99, move(m) { if (done(S, m)) return; const t = S.age; if (t < 4.05 + o.at) { const u = smooth(clamp((t - s.t - .16) / .2)); m.p.lerpVectors(from, end, u); } else { const u = clamp((t - 4.05 - o.at) / .12); m.p.lerpVectors(end, q, u * u); if (u >= 1) { m.life = 0; F.sparks(q, 6, 0xdfe8ff, 8); S.n++; S.t.flash = 1; G.sfx('hit', q, .5, rand(.9, 1.4)); } } } }); } }]),
      [4.02, S => { G.sfx('clap', S.hand(), 1.3, 1.2); G.render.warp(S.vic(), 7, .6, 1.5); F.wave('dome', S.vic(), 8, .5, WHITE); }], [4.2, S => { S.freeze(.1); punchFx(S, S.vic(), 0xbfd0ff, 1.2); }],
      [4.5, S => { S.freeze(.12, .9); S.launch(3, 28, { star: 1 }); boom(S, 0, S.I.R, 0xbfd0ff, 1.3); G.sfx('sonic', S.vic(), 1, 1.1); S.blast({ m: { slow: 3 } }); }]] },

  titan: { col: 0xff7a30, end: 5, boom: 3.9, wide: 1.6, slow: [[3.55, 3.85, .5]],
    K: track([[0, 'guard', -1.5], [.35, 'slide', -4.5, { e: 'o' }], [.7, 'stomp', -4.5], [.85, 'fists', -4.4, { e: 'i' }], [1.3, 'fists', -4.4], [1.6, 'raise', -4.5], [2.2, 'raise', -4.5], [2.4, 'clench', -4.4], [3, 'clench', -4.4], [3.15, 'sky', -4.5], [3.5, 'sky', -4.5], [3.75, 'fists', -4.3, { e: 'i' }], [4.4, 'fists', -4.3], [5, 'stand', -4.4]]),
    V: track([D0(), [1.2, 'daze', 0], [1.35, 'shock', 0], [2.2, 'float', 0], [2.6, S => S.n & 1 ? 'jerk' : 'fold', 0], [3.9, 'fold', 0]]),
    over(S, t) { if (t > 1.3 && S.hrel != null) S.v.y = t < 3 ? S.hrel + .42 : S.hrel - 1; },
    cam: [[0, [3, 1.5, -2], 'm', 52], [.7, [2.4, .6, -3.6], 'k', 50], [1, [4.5, .6, -1], [0, 1.5, 0], 62, 1], [2.2, [5.5, 1, -1.5], [0, 3.4, 0], 64], [2.5, [3.4, 2.6, -1.8], [0, 3.6, 0], 50], [3, [3.6, 2.5, -2], [0, 3.6, 0], 52], [3.05, [6, .8, -6], [0, 4.5, 0], 70, 1, .08], [3.5, [6.2, .8, -6.2], [0, 6.5, 0], 72], [3.92, [6.5, 2, -7], [0, 1, 0], 72, 1, -.12], [5, [4.5, 1.8, -6.5], 'm', 60]],
    live(S, t) {
      if (!S.tg) return; const H = HAND, g = H.g; let y = -4.2, roll = 0, cl = 0, sh = 0;
      if (t < 1.6) y = lerp(-4.2, -.1, EASE.o(clamp((t - 1.3) / .3))); else if (t < 2.2) y = lerp(-.1, 2.8, smooth((t - 1.6) / .6)); else if (t < 3) { y = 2.8; cl = smooth(clamp((t - 2.2) / .35)); sh = t > 2.6 ? .07 : 0; } else if (t < 3.5) { const k = smooth((t - 3) / .5); y = lerp(2.8, 7.6, k); roll = PI * k; cl = 1; } else if (t < 3.85) { y = lerp(7.6, 1.25, EASE.i((t - 3.5) / .35)); roll = PI; cl = 1; } else { y = 1.25; roll = PI; cl = 1; }
      S.hrel = y; const p = S.at(0, 0, y); g.position.set(p.x + rand(-sh, sh), p.y, p.z + rand(-sh, sh)); g.rotation.set(0, S.yaw, roll); g.scale.setScalar(1); H.arm.visible = t < 3; for (const f of H.fingers) f.forEach((j, k) => { j.rotation.x = -cl * (k ? 1.45 : 1.15); }); H.th.forEach(j => { j.rotation.z = cl * 1.2; });
      if (t > 1.3 && t < 1.7) { F.dust(S.at(0), 5, 2, 5); if (beat(S, .05)) F.chunk(p.x + rand(-1.5, 1.5), S.at(0).y + .2, p.z + rand(-1.5, 1.5), .3, 0x666c76, 9); }
      if (t > 2.6 && t < 3 && beat(S, .1)) { S.n++; F.chunk(p.x, p.y + .5, p.z, .16, 0x5c6169, 6); G.sfx('wall', p, .6, .8); G.render.shake(.15, p); F.sparks(p, 6, 0xff7a30, 6); }
      if (t > 3.5 && t < 3.85) { F.fire(V(p.x, p.y + .4, p.z), 3, 1.4, 0xff6a20, 3); F.part(p.x + rand(-1.5, 1.5), p.y + rand(0, 2), p.z + rand(-1.5, 1.5), 0, 40, 0, .1, 1.4, 1.2, 1, .5, .04, 0, 0, 0, 1, 1, 1.5); }
    },
    E: [[.7, S => G.sfx('jump', S.f.pos, .8)], [.86, S => { const g = S.f.pos; G.sfx('slam', g, 1); F.crack(g, 3, 0xff7a30); F.ringDust(g, 20, 3); rocks.ring(g, 1.6, 7, .5); G.render.shake(.4, g); for (let i = 1; i < 6; i++) G.after(i * .07, () => { F.crack(S.at(-4.4 + i * .9), 1.6, 0xff7a30); F.dust(S.at(-4.4 + i * .9), 4, 1, 3); }); }],
      [1.3, S => { S.tg = take('hand', S); G.sfx('stone', S.at(0), 1.3); F.crack(S.at(0), 5, 0xff7a30); rocks.ring(S.at(0), 2.6, 12, .8); G.render.warp(S.at(0, 0, 1), 6, .6, 1.4); G.render.shake(.7, S.at(0)); }], [2.25, S => G.sfx('stone', S.vic(), .7, 1.5)], [3, S => { const p = S.at(-1.3, 0, -1); for (let i = 0; i < 26; i++) F.chunk(p.x + rand(-1, 1), p.y + rand(-3, 2), p.z + rand(-1, 1), .4, 0x5c6169, 7); F.dust(p, 14, 2, 4); G.sfx('break', p, 1); }], [3.5, S => G.sfx('wave', S.f.pos, 1.2, .5)],
      [3.9, S => { S.freeze(.16, 1); S.launch(4, 30, { star: 1 }); const g = boom(S, 0, S.I.R, 0xff7a30, 1.8); F.crack(g, 6, 0xff5a10); G.sfx('stone', g, 1.4); G.sfx('slam', g, 1.3); S.blast(); }],
      [4.6, S => { if (!S.tg) return; const g = HAND.g, p = g.position; for (let i = 0; i < 50; i++) F.chunk(p.x + rand(-1.4, 1.4), p.y + rand(-.5, 1.5), p.z + rand(-1.4, 1.4), rand(.25, .55), 0x5c6169, 8); F.dust(p, 20, 2.4, 5); G.sfx('break', p, 1.2, .7); g.visible = false; S.tg = null; }]] },

  dragon: { col: 0xff6a20, end: 5.6, boom: 4.4, slow: [[3.55, 3.95, .5]],
    K: track([[0, 'guard', -1.5], [.35, 'slide', -4.8, { e: 'o' }], [.75, 'cast', -4.8], [.95, 'sky', -4.8], [1.9, 'sky', -4.8], [2.1, 'cast', -4.7], [3.85, 'cast', -4.7], [3.95, 'chop', -4.5, { e: 'i' }], [4.6, 'chop', -4.5], [5.6, 'stand', -4.6]]),
    V: track([D0(), [1.6, 'daze2', 0], [2.2, 'shock', 0], [4.4, 'shock', 0]]),
    head: S => { spline(DK, clamp(S.age, 1, 5), a); return S.at(a.z, a.x, a.y); },
    cam: [[0, [3, 1.5, -2], 'm', 52], [.75, [2.6, 1, -5.6], 'k', 50], [1.05, [5, 1.2, -8.5], [0, 2, -5], 62, 1], [2, [5.5, 1.6, -9], [0, 4.5, -5], 64], [2.1, [0, 1.4, -9.5], [0, 6.5, -2], 74, 1], [3.35, [0, 1.4, -9.6], [0, 8.5, -2], 74], [3.45, [2.6, 9, -7.5], S => { spline(DK, S.age, a); return [a.x * S.side, a.y, a.z]; }, 58, 1, .1], [3.9, [3.4, 10.5, -8], S => { spline(DK, S.age, a); return [a.x * S.side, a.y, a.z]; }, 54, 0, .1], [3.93, [6.5, 1.2, -6.5], 'v', 72, 1, -.1], [4.45, [6.5, 1.4, -6.5], 'v', 72], [5.6, [4.5, 1.8, -7], 'm', 60]],
    live(S, t) {
      if (t > .95 && t < 3.9) aura(S, 0xff6a20, 2); if (!S.dh || t < 1) return; const D = DRAGON, h = this.head(S), H = S.hist || (S.hist = [h.clone()]), last = H[H.length - 1]; if (h.distanceTo(last) > .12) { H.push(h.clone()); if (H.length > 600) H.shift(); }
      D.h.position.copy(h); D.h.scale.setScalar(1.25); a.subVectors(h, H[Math.max(0, H.length - 3)]); if (a.lengthSq() > 1e-4) D.h.lookAt(b.copy(h).add(a)); const open = t > 3.5 && t < 4.4 ? .7 : .12 + sin(t * 7) * .06; D.jaw.rotation.x = open;
      // the body follows the path the head took
      let i = H.length - 1, acc = 0; const o = new THREE.Object3D(), pts = []; for (let n = 0; n < D.NS; n++) { const want = .9 + n * .55; while (i > 0 && acc + H[i].distanceTo(H[i - 1]) < want) { acc += H[i].distanceTo(H[i - 1]); i--; } const A = H[i], B = H[Math.max(0, i - 1)], seg = A.distanceTo(B) || 1, k = clamp((want - acc) / seg); pts.push(V().lerpVectors(A, B, k)); }
      pts.forEach((p, n) => { o.position.copy(p); o.lookAt(n ? pts[n - 1] : h); o.scale.setScalar(.95 * Math.pow(1 - n / D.NS, .7) + .18); o.updateMatrix(); D.body.setMatrixAt(n, o.matrix); }); D.body.instanceMatrix.needsUpdate = true; D.body.scale.setScalar(1);
      for (let k = 0; k < 3; k++) { const p = pts[Math.floor(rand(D.NS))]; if (p.y > G.arena.floor(p.x, p.z)) F.fire(p, 1, .7, 0xff6a20, 2); } if (beat(S, .12)) F.light(h, 0xff7a30, 90, .2); if (open > .5) { a.subVectors(h, H[Math.max(0, H.length - 3)]).normalize(); F.fire(V().copy(h).addScaledVector(a, 1.2), 4, 1.3, 0xff7a20, 1); }
      if (t > 4.4 && t < 5) { F.fire(S.at(0, 0, .5), 8, 2.4, 0xff6a20, 8); F.sparks(S.at(0, 0, .5), 4, 0xffa040, 12, UP); }
    },
    E: [[.75, S => { G.sfx('riser', S.f.pos, 1, .5); }], [1, S => { S.dh = take('dragon', S); take('dbody', S); S.hist = null; const g = S.at(-6, -1.2); F.crack(g, 4, 0xff5a10); rocks.ring(g, 2, 10, .7); F.ringDust(g, 30, 3); G.sfx('stone', g, 1.2); G.sfx('roar', g, 1.2, .55); G.render.shake(.6, g); rocks.lift(S, S.at(-3), 16, 2, 7, 3.4); }], [2, S => G.sfx('roar', S.f.pos, .8, .7)], [3.5, S => { G.sfx('roar', S.at(0, 0, 12), 1.4, .45); G.render.shake(.4, S.at(0)); }], [3.95, S => G.sfx('wave', S.vic(), 1.2, .5)],
      [4.4, S => { S.freeze(.16, 1); S.launch(2, 30, { star: 1 }); const g = boom(S, 0, S.I.R, 0xff6a20, 2); F.crack(g, 6.5, 0xff4a10, 9); F.wave('beam', g, 3, 1, 0xff6a20); for (let i = 0; i < 24; i++) { const w = i / 24 * 6.283, r = rand(1, 6); F.fire(S.at(cos(w) * r, sin(w) * r, .5), 4, 2.2, 0xff6a1c, 6); } G.sfx('explode', g, 1.3); S.blast({ m: { fx: 'burn', kb: 14, up: 11 } }); }]] },
});
// the cannon's events need its hands
const this_ball = S => SCENES.cannon.ball(S);
