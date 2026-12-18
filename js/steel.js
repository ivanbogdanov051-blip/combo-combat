// Real swords for everything that is thrown, summoned or falls out of the sky: ground steel with a groove, guard, grip and pommel.
// Every model is 1.2 long, points along +y, the cutting edges look to +z and -z, and the middle is at the origin.
import * as THREE from '../lib/three.js';
import { G } from './core.js';

const STEEL = [.80, .84, .90], EDGE = [.97, .98, 1], DARK = [.10, .105, .13], GOLD = [.86, .58, .20], HIDE = [.20, .085, .045], CORD = [.12, .12, .16], WOOD = [.72, .44, .20], TAPE = [.16, .13, .12];
// colour, metal, roughness and how much a part takes the colour of the attack (1: runes, below .9: plain shine)
const dress = (g, col, metal = 0, rough = .7, glow = 0) => {
  g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); g.computeVertexNormals(); const n = g.attributes.position.count, c = new Float32Array(n * 3), s = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { c.set(col, i * 3); s.set([metal, rough, glow], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('aS', new THREE.BufferAttribute(s, 3)); return g;
};
const quads = p => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); return g; };
// a blade from y0 to y1: two ground edges, flat shoulders and a groove in the middle. w(t): half width, th: half thickness
function blade(y0, y1, w, th, { bend = () => 0, n = 20, groove = .42, rune = 1, steel = STEEL, back = 1, end = .82 } = {}) {
  const ring = t => { const y = y0 + (y1 - y0) * t, W = Math.max(.0008, w(t)), T = Math.max(.0006, th * Math.min(1, W / .02)), z = bend(t), g = t < end ? groove : 1 - (1 - groove) * Math.max(0, 1 - (t - end) * 12), P = [[0, W], [T * .72, W * .62], [T, W * .3], [T * g, 0], [T, -W * .3], [T * .72, -W * .62], [0, -W * back]]; return [...P, ...P.slice(1, 6).reverse().map(([x, q]) => [-x, q])].map(([x, q]) => [x, y, z + q]); };
  const kinds = { edge: [], flat: [], groove: [] }, at = i => { const k = i % 6; return k === 0 || k === 5 ? 'edge' : k === 1 || k === 4 ? 'flat' : 'groove'; };
  for (let i = 0; i < n; i++) { const a = ring(i / n), b = ring((i + 1) / n); for (let k = 0; k < 12; k++) { const j = (k + 1) % 12; kinds[at(k)].push(...a[k], ...b[k], ...b[j], ...a[k], ...b[j], ...a[j]); } }
  return [dress(quads(kinds.edge), EDGE, 1, .16, .07), dress(quads(kinds.flat), steel, 1, .27, .03), dress(quads(kinds.groove), steel.map(v => v * .62), 1, .4, rune)];
}
const box = (x, y, z, px, py, pz, rx = 0) => { const g = new THREE.BoxGeometry(x, y, z); if (rx) g.rotateX(rx); return g.translate(px, py, pz); }, cyl = (a, b, h, y, n = 10) => new THREE.CylinderGeometry(a, b, h, n).translate(0, y, 0), ball = (r, y, d = 1) => new THREE.IcosahedronGeometry(r, d).translate(0, y, 0);
const wrap = (y0, y1, n, r, a, b, flat = .8) => Array.from({ length: n }, (_, i) => dress(new THREE.CylinderGeometry(r * (i % 2 ? .9 : 1), r * (i % 2 ? .9 : 1), (y1 - y0) / n * 1.02, 10).scale(flat, 1, 1).translate(0, y0 + (y1 - y0) * (i + .5) / n, 0), i % 2 ? a : b, 0, .85));
const taper = (w, tip) => t => t < tip ? w * (1 - t * .22) : w * (1 - tip * .22) * Math.pow(Math.max(0, 1 - (t - tip) / (1 - tip)), .8);
// an arm of the guard: a bow of small blocks that gets thinner
const arm = (k, len, up, th, n = 5) => Array.from({ length: n }, (_, i) => { const t = (i + .5) / n, z = k * len * t, y = -.3 + up * t * t; return box(th * (1.15 - t * .4), th * (1.3 - t * .5), len / n * 1.12, 0, y, z, -k * Math.atan(2 * up * t / len)); });

const MODELS = {
  sword: () => [...blade(-.3, .6, taper(.043, .84), .0125), ...[1, -1].flatMap(k => [...arm(k, .155, .035, .034), ball(.021, -.264, 1).translate(0, 0, k * .155)]).map(g => dress(g, GOLD, 1, .28)), dress(box(.052, .05, .075, 0, -.3, 0), GOLD, 1, .25), ...wrap(-.53, -.325, 9, .0205, HIDE, HIDE.map(v => v * .55)), dress(ball(.034, -.558), GOLD, 1, .24), dress(new THREE.CylinderGeometry(.016, .016, .07, 10).rotateZ(Math.PI / 2).translate(0, -.558, 0), DARK, 0, .3, .8)],
  knife: () => [...blade(-.2, .6, t => t < .18 ? .03 + t * .28 : .0804 * Math.pow(Math.max(0, 1 - (t - .18) / .82), .85), .02, { groove: .7, end: .6, steel: [.42, .45, .52], rune: .5 }), dress(cyl(.02, .034, .05, -.205, 6), DARK, 1, .4), ...wrap(-.47, -.22, 8, .019, [.5, .09, .07], [.34, .05, .04], 1), dress(new THREE.TorusGeometry(.048, .0135, 6, 14).rotateY(Math.PI / 2).translate(0, -.53, 0), [.36, .38, .44], 1, .3)],
  katana: () => { const b = t => -.075 * t * t; return [...blade(-.28, .6, t => t < .93 ? .0255 : .0255 * (1 - (t - .93) / .07), .0075, { bend: b, n: 26, groove: .8, back: .85, rune: .25 }), dress(cyl(.026, .026, .022, -.285), GOLD, 1, .3), dress(cyl(.064, .064, .013, -.302, 16), DARK, 1, .35), ...wrap(-.565, -.31, 13, .0185, [.75, .72, .64], CORD, .75), dress(cyl(.021, .021, .022, -.575), GOLD, 1, .3)]; },
  great: () => [...blade(-.28, .6, t => t < .08 ? .05 + t * .34 : t < .8 ? .0772 - .012 * Math.sin((t - .08) * 4.36) : .0772 * Math.pow(Math.max(0, 1 - (t - .8) / .2), .75), .019, { n: 34, groove: .3 }),
    ...[1, -1].flatMap(k => [...arm(k, .2, .085, .04, 7), ...arm(k, .12, -.05, .03, 4), new THREE.ConeGeometry(.018, .07, 6).rotateX(k * .9).translate(0, -.2, k * .214)]).map(g => dress(g, GOLD, 1, .26)), dress(box(.066, .075, .1, 0, -.3, 0), GOLD, 1, .22), dress(new THREE.OctahedronGeometry(.032).scale(1.35, 1, 1).translate(0, -.298, 0), DARK, 0, .12, .85), ...wrap(-.525, -.34, 9, .022, HIDE, HIDE.map(v => v * .5)), dress(cyl(.03, .024, .02, -.335), GOLD, 1, .3), dress(new THREE.OctahedronGeometry(.044).translate(0, -.557, 0), GOLD, 1, .2)],
  star: () => [...[0, 1, 2, 3].flatMap(k => blade(.06, .6, t => .1 * (1 - t) ** .8 + .002, .022, { n: 8, groove: .85, rune: .35, end: .4, steel: [.5, .54, .62], bend: t => .12 * t * t }).map(g => g.rotateZ(Math.PI / 2).rotateY(k * Math.PI / 2))), dress(new THREE.TorusGeometry(.085, .03, 6, 16).rotateX(Math.PI / 2), DARK, 1, .35, .3)],
  bat: () => [dress(cyl(.046, .046, .02, .59, 14), WOOD, 0, .42), dress(cyl(.052, .05, .34, .41, 14), WOOD, 0, .38), dress(cyl(.05, .022, .4, .04, 14), WOOD, 0, .4), dress(cyl(.022, .017, .16, -.24, 12), WOOD, 0, .42), ...wrap(-.555, -.3, 10, .0195, TAPE, TAPE.map(v => v * .6), 1), dress(cyl(.032, .03, .03, -.57, 12), WOOD, 0, .45), dress(cyl(.0525, .0525, .012, .3, 14), DARK, 0, .5), dress(cyl(.0515, .0515, .012, .26, 14), DARK, 0, .5)],
};

const VP = 'attribute vec3 aS; attribute vec4 iC; attribute float iG; varying vec3 vS,vP; varying vec4 vI; varying float vG;';
export const KINDS = Object.keys(MODELS);
// One material for all of them. The colour of the attack runs through the runes in the groove, along the edges and around a blade that is
// just being made: it grows out of the hilt and burns away again at the end.
function material() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 1, roughness: 1, envMapIntensity: 2.1 });
  m.onBeforeCompile = s => {
    s.uniforms.uN = G.arena.u.uN; s.uniforms.uTime = G.arena.u.uTime;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VP).replace('#include <begin_vertex>', '#include <begin_vertex>\nvS=aS; vP=position; vI=iC; vG=iG;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vS,vP; varying vec4 vI; varying float vG; uniform sampler2D uN; uniform float uTime;
      float hh(float n){ return fract(sin(n*91.7)*4373.3); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec4 gr=texture2D(uN,vec2(vP.z*9.+vP.x*7.,vP.y*.35)), gs=texture2D(uN,vP.yz*2.6+vP.x);
      float fr0=(vP.y+.6)/1.2+(gs.r-.5)*.3, open=vI.w*1.36-.18-fr0; if(open<0.) discard; float seam=smoothstep(.13,0.,open)*step(vI.w,.999);
      diffuseColor.rgb*=mix(1.,.78+gr.b*.2+gs.g*.3,vS.x);`)
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vS.x;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(vS.y+(gs.g-.5)*.3*vS.x+(gr.b-.5)*.12,.08,1.);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      float gk=vS.z; if(vS.z>.9){ float c=vP.y*24., i=floor(c), f=fract(c)-.5, u=vP.z*46., h=hh(i+3.), w=.1+fwidth(c)*.7; float q=min(abs(u+(h>.4?f*1.5*sign(h-.7):0.)),h>.55?max(abs(f-(h-.75)*1.2),abs(u)-.55):9.); q=max(q,abs(f)-.38); float on=smoothstep(w+.06,w-.05,q)*smoothstep(.95,.3,fwidth(c)); gk=mix(.22,1.5,on)*(.8+.2*sin(uTime*5.-vP.y*14.))*smoothstep(.5,.42,vP.y); }
      float ff=clamp(1.-abs(dot(normal,normalize(vViewPosition))),0.,1.);
      totalEmissiveRadiance+=vI.rgb*(gk*vG*2.4+pow(ff,3.)*.25*vG+seam*5.);`);
  };
  return m;
}
// room for n of each. set(kind, i, matrix, [r, g, b], made, glow), then done()
export function steel(scene, n) {
  const mat = material(), all = {}, count = {};
  for (const k of KINDS) { const g = THREE.mergeGeometries(MODELS[k]()); g.setAttribute('iC', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('iG', new THREE.InstancedBufferAttribute(new Float32Array(n), 1).setUsage(THREE.DynamicDrawUsage)); const m = all[k] = new THREE.InstancedMesh(g, mat, n); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = true; m.count = 0; m.visible = false; scene.add(m); count[k] = 0; }
  return {
    all, add(k, mx, c, made, glow) { const m = all[k], i = count[k]; if (i >= n) return; count[k]++; m.setMatrixAt(i, mx); m.geometry.attributes.iC.setXYZW(i, c[0], c[1], c[2], made); m.geometry.attributes.iG.setX(i, glow); },
    done() { for (const k of KINDS) { const m = all[k]; m.count = count[k]; m.visible = count[k] > 0; if (m.visible) m.instanceMatrix.needsUpdate = m.geometry.attributes.iC.needsUpdate = m.geometry.attributes.iG.needsUpdate = true; count[k] = 0; } },
  };
}
