// 3D models of the weapons. Blades point along +y, the cutting edge looks to +z, the hand is at the origin.
import * as THREE from '../lib/three.js';
import { WEAPONS } from './data.js';

const flat = g => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); g.computeVertexNormals(); return g; };
const box = (x, y, z, px = 0, py = 0, pz = 0, rx = 0) => { const g = new THREE.BoxGeometry(x, y, z); if (rx) g.rotateX(rx); return flat(g.translate(px, py, pz)); };
const cyl = (a, b, h, y, n = 8) => flat(new THREE.CylinderGeometry(a, b, h, n).translate(0, y, 0));
// a blade with a diamond shaped cut. w(t) is the width at t = 0..1, bend pushes the middle line sideways
function blade(len, y0, w, th, bend = () => 0, n = 14) {
  const p = [], at = t => { const y = y0 + len * t, W = Math.max(.002, w(t) || 0), z = bend(t), T = Math.max(.001, th * Math.min(1, W / .05)); return [[T, y, z], [0, y, z + W], [-T, y, z], [0, y, z - W * .8]]; };
  for (let i = 0; i < n; i++) { const a = at(i / n), b = at((i + 1) / n); for (let k = 0; k < 4; k++) { const j = (k + 1) % 4; p.push(...a[k], ...b[j], ...b[k], ...a[k], ...a[j], ...b[j]); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g;
}
const taper = (w, tip = .86) => t => t < tip ? w * (1 - t * .25) : w * (1 - tip * .25) * Math.max(0, 1 - (t - tip) / (1 - tip));

const M = {
  steel: new THREE.MeshStandardMaterial({ color: 0xdde5ee, metalness: .95, roughness: .26, envMapIntensity: 2.2, side: THREE.DoubleSide }), dark: new THREE.MeshStandardMaterial({ color: 0x24262b, metalness: .5, roughness: .55, side: THREE.DoubleSide }),
  gold: new THREE.MeshStandardMaterial({ color: 0xc99745, metalness: 1, roughness: .32 }), grip: new THREE.MeshStandardMaterial({ color: 0x4a2c1e, roughness: .9 }),
};
const glow = (c, k = 2.2) => new THREE.MeshStandardMaterial({ color: 0x111111, emissive: c, emissiveIntensity: k, roughness: .4 });

// returns lists of geometry per material, for the right hand and (if it has one) the left hand
const PLANS = {
  iron: c => [{ steel: [blade(.98, .1, taper(.06), .016)], gold: [box(.07, .05, .34, 0, .08), cyl(.04, .05, .07, -.2)], grip: [cyl(.028, .03, .24, -.06)] }],
  katana: c => { const b = t => -.11 * t * t; return [{ steel: [blade(1.12, .12, t => t < .92 ? .04 : .04 * (1 - (t - .92) / .08), .013, b, 18)], glow: [blade(1.02, .14, t => .009, .0155, t => .022 + b(t * .91), 18)], gold: [cyl(.085, .085, .022, .1, 12)], dark: [cyl(.027, .03, .34, -.07), cyl(.032, .032, .03, -.25)] }]; },
  twins: c => { const one = { steel: [blade(.68, .08, t => t < .6 ? .055 + .02 * Math.sin(t * 5) : .07 * (1 - (t - .6) / .4), .014, t => .16 * t * t)], glow: [blade(.5, .1, t => .012, .0165, t => .13 * t * t)], dark: [cyl(.028, .03, .2, -.04), box(.05, .05, .2, 0, .07, .03, .3)], gold: [cyl(.035, .02, .06, -.16, 6)] }; return [one, one]; },
  claymore: c => [{ steel: [blade(1.5, .16, taper(.105, .88), .026)], glow: [box(.056, 1.05, .018, 0, .75)], gold: [box(.09, .085, .56, 0, .12), box(.07, .07, .1, 0, .17, .27, .5), box(.07, .07, .1, 0, .17, -.27, -.5), flat(new THREE.IcosahedronGeometry(.065, 0).translate(0, -.46, 0))], grip: [cyl(.032, .036, .54, -.17)] }],
  scythe: c => { const g = blade(.92, 0, t => .12 * (1 - t) ** .7 + .004, .02, t => .34 * t * t, 18); g.rotateX(Math.PI / 2 - .12).translate(0, 1.22, .02); const e = blade(.85, .02, t => .012, .024, t => .34 * t * t + .085 * (1 - t) ** .7, 18); e.rotateX(Math.PI / 2 - .12).translate(0, 1.22, .02); return [{ dark: [cyl(.03, .036, 1.85, .33), box(.1, .2, .16, 0, 1.22)], steel: [g], glow: [e, flat(new THREE.OctahedronGeometry(.055).translate(0, 1.4, 0))], gold: [cyl(.045, .02, .12, -.62, 6)] }]; },
  ember: c => [{ dark: [blade(1.16, .1, t => t < .8 ? .07 + (Math.floor(t * 9) % 2) * .014 : .07 * (1 - (t - .8) / .2), .02)], glow: [blade(1.0, .13, t => .022, .0235), box(.06, .03, .3, 0, .1)], gold: [box(.075, .06, .36, 0, .065), cyl(.045, .03, .08, -.22, 6)], grip: [cyl(.028, .03, .24, -.06)] }],
  storm: c => [{ dark: [cyl(.028, .032, 1.5, .0)], steel: [blade(.82, .72, t => t < .35 ? .07 + t * .12 : .112 * (1 - (t - .35) / .65), .02, t => -.1 * t), blade(.24, -.98, taper(.045, .3), .014).rotateY(0)], glow: [blade(.66, .76, t => .016, .0245, t => -.08 * t), cyl(.042, .042, .04, .68, 8), cyl(.04, .04, .03, -.7, 8)], gold: [box(.06, .07, .2, 0, .72)] }],
  fists: c => { const one = { dark: [box(.2, .07, .215, 0, 0, 0)], glow: [box(.212, .02, .2, 0, .045, 0)] }; return [one, one]; },
  titan: c => { const one = { dark: [box(.24, .2, .25, 0, -.02, 0), box(.21, .12, .22, 0, .17, 0)], gold: [box(.06, .07, .06, -.07, -.1, .13), box(.06, .07, .06, 0, -.1, .13), box(.06, .07, .06, .07, -.1, .13)], glow: [box(.25, .03, .26, 0, .085, 0), box(.1, .1, .262, 0, -.01, 0)] }; return [one, one]; },
};
const cache = {};
export function weaponModel(id) {
  if (!cache[id]) cache[id] = PLANS[id](WEAPONS[id].col).map(side => Object.entries(side).map(([k, gs]) => [THREE.mergeGeometries(gs), k === 'glow' ? glow(WEAPONS[id].col) : M[k]]));
  return cache[id].map(side => { const g = new THREE.Group(); for (const [geo, mat] of side) { const m = new THREE.Mesh(geo, mat); m.castShadow = true; g.add(m); } g.scale.setScalar(1.22); return g; });
}
