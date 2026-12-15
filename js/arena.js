// The arena: a wet stone pit at night, lit by braziers, with a crowd on the stands.
import * as THREE from '../lib/three.js';
import { G, ARENA, V, rng, clamp, lerp } from './core.js';

const A = G.arena = { cols: [], fires: [], urns: [], pulse: 0, cheer: 0 };
const TOP = .9, R1 = 8, R2 = 10.1, WALL = 4.2, MOON = V(-.52, .62, -.58).normalize();
A.TOP = TOP;

// ---------- collision: a round floor with a raised middle, pillars and the wall ----------
A.floor = (x, z) => { const r = Math.hypot(x, z); return r < R1 ? TOP : r > R2 ? 0 : TOP * (R2 - r) / (R2 - R1); };
A.support = (x, z, y) => { let h = A.floor(x, z); for (const c of A.cols) if (c.h > h && y >= c.h - .35) { const dx = x - c.x, dz = z - c.z; if (dx * dx + dz * dz < c.r * c.r) h = c.h; } return h; };
const N = { x: 0, z: 0 };
A.collide = (p, r) => {                        // pushes p out of everything solid, returns the direction it was pushed in
  let hit = null; const d = Math.hypot(p.x, p.z), m = ARENA - r; if (d > m) { N.x = -p.x / d; N.z = -p.z / d; p.x *= m / d; p.z *= m / d; hit = N; }
  for (const c of A.cols) { if (p.y > c.h - .3) continue; const dx = p.x - c.x, dz = p.z - c.z, l = dx * dx + dz * dz, R = c.r + r; if (l < R * R) { const q = Math.sqrt(l) || .01; N.x = dx / q; N.z = dz / q; p.x = c.x + N.x * R; p.z = c.z + N.z * R; hit = N; } }
  return hit;
};
A.spawn = () => {                              // the spot furthest away from everybody
  let best = null, bd = -1; for (let i = 0; i < 14; i++) { const a = Math.random() * 6.283, r = 13 + Math.random() * 12, p = V(Math.sin(a) * r, 0, Math.cos(a) * r); let d = 99; for (const f of G.fighters.values()) if (!f.dead) d = Math.min(d, f.pos.distanceTo(p)); for (const c of A.cols) if (Math.hypot(c.x - p.x, c.z - p.z) < c.r + 1) d = 0; if (d > bd) { bd = d; best = p; } } return best;
};

// ---------- textures ----------
function noiseTexture() {                      // r: clouds, g: clouds 2, b: grain, a: cracks. Repeats without seams
  const n = 256, rnd = rng(7), L = 64, lat = Float32Array.from({ length: L * L }, rnd), data = new Uint8Array(n * n * 4);
  const v = (x, y, f, o) => { x *= f; y *= f; const xi = Math.floor(x), yi = Math.floor(y); let a = x - xi, b = y - yi; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); const g = (i, j) => lat[((((j % f) + f) % f + o * 5) % L) * L + (((i % f) + f) % f + o * 11) % L]; return lerp(lerp(g(xi, yi), g(xi + 1, yi), a), lerp(g(xi, yi + 1), g(xi + 1, yi + 1), a), b); };
  const fb = (x, y, f, o) => v(x, y, f, o) * .5 + v(x, y, f * 2, o + 1) * .27 + v(x, y, f * 4, o + 2) * .15 + v(x, y, f * 8, o + 3) * .08;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = i / n, y = j / n, k = (j * n + i) * 4; data[k] = fb(x, y, 4, 0) * 255; data[k + 1] = fb(x, y, 6, 4) * 255; data[k + 2] = (v(x, y, 64, 1) * .5 + rnd() * .5) * 255;
    let a = 9, b = 9; const wx = x * 5 + fb(x, y, 5, 2) * .6, wy = y * 5 + fb(x, y, 5, 6) * .6, cx = Math.floor(wx), cy = Math.floor(wy); for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const gx = ((cx + p) % 5 + 5) % 5, gy = ((cy + q) % 5 + 5) % 5, d = Math.hypot(cx + p + lat[gx * 7 + gy * 131] - wx, cy + q + lat[gx * 17 + gy * 61 + 900] - wy); if (d < a) { b = a; a = d; } else if (d < b) b = d; }
    data[k + 3] = clamp((b - a) * 9) * 255;
  }
  const t = new THREE.DataTexture(data, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
const U = A.u = { uN: { value: null }, uTime: { value: 0 }, uPulse: { value: 0 }, uCheer: { value: 0 } };

// One stone shader for everything. mode 0: paved floor, 1: round block wall, 2: plain stone with rings of joints
function stone(mode, color, o = {}) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: .85, metalness: 0, ...o });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec3 vWN;').replace('#include <fog_vertex>', `#include <fog_vertex>
      vec4 wp4=vec4(transformed,1.); vec3 wn=objectNormal;
      #ifdef USE_INSTANCING
        wp4=instanceMatrix*wp4; wn=mat3(instanceMatrix)*wn;
      #endif
      vW=(modelMatrix*wp4).xyz; vWN=normalize(mat3(modelMatrix)*wn);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vW; varying vec3 vWN; uniform sampler2D uN; uniform float uPulse,uTime;
      float hs(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      #if ${mode} == 0
      vec2 slab(vec2 p){ float r=length(p),w=1.7,k=floor(r/w),f=r/w-k,n=max(5.,floor(6.2832*(k+.5)*w/2.3)),a=atan(p.y,p.x)/6.2832+.5+fract(k*.377),s=a*n,g=fract(s),l=6.2832*r/n; return vec2(min(min(f,1.-f)*w,min(g,1.-g)*l),hs(vec2(k,mod(floor(s),n)))); }
      float hgt(vec2 p){ vec2 s=slab(p); vec4 t=texture2D(uN,p*.21+s.y); return smoothstep(-.01,.13,s.x)*.06+t.r*.06+t.b*.005-(1.-smoothstep(.0,.6,t.a))*.016*step(.6,s.y); }
      #else
      vec2 uvw(){ vec3 n=abs(vWN); if(n.y>.65) return vW.xz; ${mode === 1 ? 'return vec2(atan(vW.z,vW.x)*32.,vW.y);' : 'return n.x>n.z?vW.zy:vW.xy;'} }
      vec2 slab(vec2 p){ ${mode === 1 ? 'float k=floor(p.y/.85),x=p.x/1.9+k*.5; vec2 f=vec2(fract(x),fract(p.y/.85)); return vec2(min(min(f.x,1.-f.x)*1.9,min(f.y,1.-f.y)*.85),hs(vec2(floor(x),k)));' : 'float k=floor(vW.y/1.5); float f=fract(vW.y/1.5); return vec2(abs(vWN.y)>.65?1.:min(f,1.-f)*1.5,hs(vec2(k,floor(vW.x*.05)+floor(vW.z*.05))));'} }
      float hgt(vec2 p){ vec2 s=slab(p); vec4 t=texture2D(uN,p*.23+s.y); return smoothstep(-.01,.14,s.x)*.07+t.r*.075+t.b*.006-(1.-smoothstep(.0,.6,t.a))*.016*step(.6,s.y); }
      #endif
      float wet=0.,gl=0.; vec2 grd; vec3 pT,pB;`)
      .replace('#include <map_fragment>', `
      vec2 P=${mode === 0 ? 'vW.xz' : 'uvw()'}; vec2 sl=slab(P); vec4 tx=texture2D(uN,P*.21+sl.y), t2=texture2D(uN,P*.037); float e=.035, h0=hgt(P); grd=vec2(hgt(P+vec2(e,0.))-h0,hgt(P+vec2(0.,e))-h0)/e;
      float far=smoothstep(45.,8.,length(vViewPosition)); grd*=(.3+.7*far)*.85; vec2 fw2=fwidth(P); float fw=max(fw2.x,fw2.y), joint=smoothstep(-.015-fw,.085+fw,sl.x), crack=(1.-smoothstep(.0,.55,tx.a))*step(.6,sl.y); joint=mix(joint,.9,smoothstep(.04,.25,fw));
      vec3 c0=diffuseColor.rgb*(.62+sl.y*.34)*(.62+tx.r*.75)*(.8+t2.g*.45); c0=mix(c0,c0*vec3(1.16,1.,.82),smoothstep(.45,.65,t2.r)); c0*=mix(.42,1.,joint)*(1.-crack*.26);
      ${mode === 0 ? `wet=smoothstep(.5,.6,texture2D(uN,vW.xz*.026+.31).r+(1.-joint)*.07)*step(.5,vWN.y); c0*=mix(1.,.5,wet); grd*=1.-wet*.93; grd+=wet*(vec2(texture2D(uN,vW.xz*.4+uTime*.03).r,texture2D(uN,vW.zx*.4-uTime*.027).g)-.5)*.02;
      float r=length(vW.xz), an=atan(vW.z,vW.x), wd=fwidth(r); float ln=min(abs(r-13.2),abs(r-6.1)); float sp=abs(fract(an/6.2832*8.)-.5)/8.*6.2832*r; if(r>13.2&&r<21.) ln=min(ln,sp); ln=min(ln,abs(r-21.));
      float tri=abs(fract(an/6.2832*24.)-.5)*2.; if(r>6.1&&r<7.2) ln=min(ln,abs((r-6.1)-tri*1.1)*.6); wd=min(wd,.3); gl=smoothstep(.07+wd*1.5,.0,ln)+exp(-ln*5.)*.16; c0*=1.-min(gl,1.)*.5; c0*=.75+.25*smoothstep(33.,28.,r);` : 'c0*=.45+.55*smoothstep(-.2,2.4,vW.y+t2.g); c0=mix(c0,c0*vec3(.55,.75,.5),smoothstep(.55,.7,t2.r)*smoothstep(3.,.0,vW.y)*.7);'}
      diffuseColor.rgb=c0;`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor=${mode === 0 ? 'mix(.62+tx.g*.3,.12,wet)' : '.7+tx.g*.25'};`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      ${mode === 0 ? 'pT=vec3(1.,0.,0.); pB=vec3(0.,0.,1.);' : `pT=abs(vWN.y)>.65?vec3(1.,0.,0.):${mode === 1 ? 'vec3(-vW.z,0.,vW.x)/max(.1,length(vW.xz))' : '(abs(vWN.x)>abs(vWN.z)?vec3(0.,0.,1.):vec3(1.,0.,0.))'}; pB=abs(vWN.y)>.65?vec3(0.,0.,1.):vec3(0.,1.,0.);`}
      normal=normalize(normal-(viewMatrix*vec4(pT*grd.x+pB*grd.y,0.)).xyz*.9);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      ${mode === 0 ? 'totalEmissiveRadiance+=mix(vec3(.9,.34,.08),vec3(1.,.62,.25),uPulse)*gl*(.32+.1*sin(uTime*1.3+length(vW.xz)*.7)+uPulse*2.2);' : ''}`);
  };
  m.customProgramCacheKey = () => 'stone' + mode; return m;
}

// ---------- building ----------
const place = (g, x, y, z, ry = 0, rx = 0, rz = 0) => g.applyMatrix4(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), V(1, 1, 1)));
const flat = g => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); g.computeVertexNormals(); return g; };
const round = g => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); return g; };
const slabs = (x, y, z, r = .07) => { const g = new THREE.RoundedBoxGeometry(x, y, z, 1, Math.min(r, x * .3, y * .3, z * .3)); g.deleteAttribute('uv'); return g; };      // a block with worn edges
const add = (geos, mat, cast = true, recv = true) => { const m = new THREE.Mesh(THREE.mergeGeometries(geos), mat); m.castShadow = cast; m.receiveShadow = recv; m.matrixAutoUpdate = false; G.render.scene.add(m); return m; };

A.build = () => {
  const sc = G.render.scene, rnd = rng(21), rr = (a, b) => a + rnd() * (b - a); U.uN.value = noiseTexture();
  sc.fog = new THREE.FogExp2(0x1d2531, .0115);
  // floor in one piece, steps included
  const H = TOP / 3, E = .05, step = (r, y) => [[r - E, y], [r - E * .3, y - E * .3], [r, y - E]], pts = [[0, TOP], ...step(R1, TOP), [R1, TOP - H], ...step(R1 + .9, TOP - H), [R1 + .9, TOP - 2 * H], ...step(R1 + 1.8, TOP - 2 * H), [R1 + 1.8, 0], [ARENA + .4, 0]].reverse().map(p => new THREE.Vector2(...p));
  const floor = add([flat(new THREE.LatheGeometry(pts, 128))], stone(0, 0x7f8792, { envMapIntensity: 1.15 }), false); floor.name = 'floor';
  // pillars: whole, broken and lying
  const dark = stone(2, 0x8b8f98), P = [], tall = [], rings = (x, z, h, r) => { P.push(place(slabs(r * 2.7, .5, r * 2.7), x, .25, z, rnd() * 3)); P.push(place(round(new THREE.CylinderGeometry(r * .94, r, h, 22, 1)), x, h / 2, z)); P.push(place(round(new THREE.TorusGeometry(r * 1.04, .12, 6, 22)), x, .62, z, 0, Math.PI / 2)); };
  for (let i = 0; i < 8; i++) {
    const a = (i + .5) / 8 * Math.PI * 2, x = Math.sin(a) * 18.6, z = Math.cos(a) * 18.6, r = 1.05;
    if (i % 2) { const h = [1.9, 2.5, 1.5, 2.2][i >> 1]; rings(x, z, h - .1, r); P.push(place(flat(new THREE.CylinderGeometry(r * .5, r * .93, .3, 9)), x, h, z, rnd() * 3, .08)); A.cols.push({ x, z, r: r + .12, h }); for (let k = 0; k < 5; k++) { const s = rr(.16, .42), b = rnd() * 7, d = rr(1.6, 2.7); P.push(place(flat(new THREE.DodecahedronGeometry(s, 0)), x + Math.sin(b) * d, s * .45, z + Math.cos(b) * d, rnd() * 6, rnd() * 6)); } }
    else { rings(x, z, 10, r); P.push(place(flat(new THREE.CylinderGeometry(1.75, 1.02, .7, 8)), x, 10.2, z), place(slabs(3.3, .6, 3.3), x, 10.85, z, a)); A.cols.push({ x, z, r: r + .08, h: 99 }); tall.push([x, z, a]); }
  }
  add(P, dark);
  // ring on top of the tall pillars, broken in two places
  const T = []; for (const [i, j] of [[0, 1], [2, 3]]) { const a0 = tall[i][2], a1 = tall[j][2]; for (let k = 0; k < 9; k++) { const a = lerp(a0, a1, (k + .5) / 9); if (i && k > 5) break; T.push(place(slabs(3.3, 1.15, 2.1), Math.sin(a) * 18.6, 11.7 + rnd() * .05, Math.cos(a) * 18.6, a)); } } add(T, dark);
  // wall, parapet and stands
  const W = [round(new THREE.CylinderGeometry(ARENA + .3, ARENA + .3, WALL, 96, 1, true).scale(-1, 1, 1).translate(0, WALL / 2, 0))]; W[0].computeVertexNormals();
  for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2; if (i % 3) W.push(place(slabs(2.6, .7, .8), Math.sin(a) * (ARENA + .55), WALL + .2, Math.cos(a) * (ARENA + .55), a)); else W.push(place(slabs(1.1, WALL + 1.5, .9), Math.sin(a) * (ARENA + .35), (WALL + 1.5) / 2, Math.cos(a) * (ARENA + .35), a)); }
  const rows = 6, tier = [[ARENA + .3, WALL]]; for (let i = 0; i < rows; i++) { const r = ARENA + 2.4 + i * 1.9, y = WALL + i * 1.15; tier.push([r, y], [r, y + 1.15]); } tier.push([ARENA + 2.4 + rows * 1.9 + 2, WALL + rows * 1.15]);
  W.push(flat(new THREE.LatheGeometry(tier.map(p => new THREE.Vector2(...p)).reverse(), 72))); add(W, stone(1, 0x757c88), false);
  // arches around the top, partly collapsed
  const C = [], n = 36, rad = ARENA + 2.4 + rows * 1.9 + 1.4, base = WALL + rows * 1.15;
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2, b = (i + .5) / n * Math.PI * 2, gone = Math.sin(a * 2 + 1) + Math.sin(a * 5) * .6; const h = gone > 1 ? rr(1.5, 4) : 7.5;
    C.push(place(slabs(2, h, 2), Math.sin(a) * rad, base + h / 2, Math.cos(a) * rad, a)); if (gone > 1) continue;
    const w = 2 * Math.PI * rad / n; C.push(place(slabs(w + .6, 1.5, 2.2), Math.sin(b) * rad, base + 8.1, Math.cos(b) * rad, b)); C.push(place(slabs(w * .34, 1.2, 1.7), Math.sin(a) * rad, base + 6.9, Math.cos(a) * rad, a));
    if (gone < .1) { C.push(place(slabs(1.7, 5, 1.7), Math.sin(a) * rad, base + 11.3, Math.cos(a) * rad, a), place(slabs(w + .4, 1.3, 2.1), Math.sin(b) * rad, base + 14.4, Math.cos(b) * rad, b)); }
  }
  add(C, dark, false);
  // giant swords rammed into the stands
  const steel = new THREE.MeshStandardMaterial({ color: 0x59636f, roughness: .42, metalness: .85 }), GS = [];
  for (let i = 0; i < 6; i++) {
    const a = (i + .25) / 6 * Math.PI * 2, r = ARENA + 8, x = Math.sin(a) * r, z = Math.cos(a) * r, tilt = [.12, -.18, .06, .22, -.1, .16][i], g = [];
    const bl = new THREE.CylinderGeometry(.5, 1.25, 15, 4); bl.scale(1, 1, .28); bl.rotateX(Math.PI); g.push(bl.translate(0, 8, 0)); g.push(new THREE.BoxGeometry(6.4, .8, 1).translate(0, 15.8, 0), new THREE.CylinderGeometry(.36, .4, 4, 8).translate(0, 18, 0), new THREE.OctahedronGeometry(.85).translate(0, 20.6, 0));
    for (const q of g) GS.push(place(flat(q), x, 4, z, a, -tilt * .6, tilt));
  }
  add(GS, steel, false);
  // braziers
  const B = [], coal = [], iron = new THREE.MeshStandardMaterial({ color: 0x2c2a2a, roughness: .5, metalness: .8 });
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2, x = Math.sin(a) * 27.4, z = Math.cos(a) * 27.4; B.push(place(round(new THREE.CylinderGeometry(.85, .42, .55, 12, 1, true)), x, 1.5, z), place(round(new THREE.CylinderGeometry(.42, .42, .08, 12)), x, 1.25, z), place(round(new THREE.TorusGeometry(.86, .06, 6, 18)), x, 1.77, z, 0, Math.PI / 2));
    for (let k = 0; k < 3; k++) { const b = k / 3 * 6.283; B.push(place(flat(new THREE.BoxGeometry(.11, 1.45, .11)), x + Math.sin(b) * .42, .68, z + Math.cos(b) * .42, b, -.22)); }
    coal.push(place(flat(new THREE.CylinderGeometry(.74, .5, .18, 9)), x, 1.66, z)); A.cols.push({ x, z, r: .62, h: 1.75 }); A.fires.push(V(x, 1.8, z));
  }
  iron.side = THREE.DoubleSide; add(B, iron); const cm = add(coal, A.coal = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, .95, .2) }), false, false); cm.name = 'coal';
  banners(sc); sky(sc); crowd(sc, rows); lights(sc); urns(sc);
  A.applyLevel();
  // reflections come from the finished scene itself
  const pm = new THREE.PMREMGenerator(G.render.r), cam = V(0, 2.2, 0); const rt = pm.fromScene(sc, .02, .1, 200, { position: cam }); sc.environment = rt.texture; sc.environmentIntensity = .85; pm.dispose();
};

// Soft shadow edges: the radius also carries the number of the frame (in its fraction), so the grain changes and blends away.
THREE.ShaderChunk.shadowmap_pars_fragment = THREE.ShaderChunk.shadowmap_pars_fragment.replace('vec2 radius = shadowRadius * texelSize;', 'vec2 radius = floor(shadowRadius) * texelSize;').replace('interleavedGradientNoise( gl_FragCoord.xy )', 'interleavedGradientNoise( gl_FragCoord.xy + fract(shadowRadius) * 357.6 )');
// The eight braziers stand evenly in a circle, so every pixel only looks at the two nearest ones. That makes all of them
// together as cheap as two lamps. The ambient light is nearly black and only carries the flicker of the flames.
THREE.ShaderChunk.lights_fragment_begin += `
#if defined( RE_Direct )
{ vec3 wpF = cameraPosition + transpose(mat3(viewMatrix)) * geometryPosition; float seg = .7853982, af = atan(wpF.x, wpF.z) / seg, kf = floor(af);
  vec3 fk = clamp(ambientLightColor * 1000., 0., 1.3);
  for (int i = 0; i < 2; i++) { float k = kf + float(i), an = k * seg; vec3 lp = (viewMatrix * vec4(sin(an) * 26.8, 2.9, cos(an) * 26.8, 1.)).xyz - geometryPosition; float dF = length(lp); if (dF < 32.) {
    float wn = 1. - pow(dF / 32., 4.); IncidentLight fl;
#ifdef USE_SOFTFIRE
    wn *= .62;
#endif
 fl.direction = lp / dF; fl.visible = true; fl.color = vec3(1., .26, .05) * (190. * wn * wn / max(dF * dF, 1.)) * (mod(k, 3.) < .5 ? fk.r : mod(k, 3.) < 1.5 ? fk.g : fk.b);
    RE_Direct( fl, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight ); } } }
#endif
`;
function lights(sc) {
  const s = A.sun = new THREE.DirectionalLight(0xbccdf0, 2.8); s.castShadow = true; const c = s.shadow.camera; c.left = c.bottom = -21; c.right = c.top = 21; c.near = 1; c.far = 90; s.shadow.bias = -.0004; s.shadow.normalBias = .035; s.shadow.radius = 4; sc.add(s, s.target);
  sc.add(new THREE.HemisphereLight(0x7d8dab, 0x54402f, 1.35)); sc.add(A.flick = new THREE.AmbientLight(0xffffff, .001));
}
A.applyLevel = () => {
  const L = G.render.L; if (!A.sun) return; if (A.sun.shadow.mapSize.x !== L.shadow) { A.sun.shadow.mapSize.set(L.shadow, L.shadow); A.sun.shadow.map?.dispose(); A.sun.shadow.map = null; }
  A.crowd.count = L.crowd;
};

function banners(sc) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 320; const x = c.getContext('2d'); x.fillStyle = '#641d1a'; x.fillRect(0, 0, 128, 320); x.fillStyle = '#451110'; x.fillRect(0, 0, 14, 320); x.fillRect(114, 0, 14, 320); x.strokeStyle = '#d19a4a'; x.lineWidth = 4; x.strokeRect(16, 8, 96, 290);
  x.fillStyle = '#d9a552'; for (const s of [-1, 1]) { x.save(); x.translate(64, 140); x.rotate(s * .6); x.fillRect(-5, -80, 10, 118); x.beginPath(); x.moveTo(-5, -80); x.lineTo(0, -98); x.lineTo(5, -80); x.fill(); x.fillRect(-20, 36, 40, 7); x.fillRect(-4, 40, 8, 26); x.restore(); }
  x.fillStyle = '#641d1a'; for (let i = 0; i < 1600; i++) { x.globalAlpha = .12; x.fillStyle = Math.random() < .5 ? '#000' : '#a04030'; x.fillRect(Math.random() * 128, Math.random() * 320, 2, Math.random() * 14); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const g = new THREE.PlaneGeometry(2.1, 5.2, 6, 14).translate(0, -2.6, 0), m = new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: .95 });
  m.onBeforeCompile = s => { s.uniforms.uTime = U.uTime; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat bw=-position.y*.2; float bp=instanceMatrix[3][0]*.7+instanceMatrix[3][2]; transformed.z+=(sin(uTime*1.7+position.y*1.3+bp)*.13+sin(uTime*.9+bp*2.)*.2+.12)*bw; transformed.x+=sin(uTime*1.1+position.y+bp)*.05*bw;'); };
  const im = new THREE.InstancedMesh(g, m, 20), o = new THREE.Object3D(); let k = 0;
  for (let i = 0; i < 16; i++) { const a = (i + .5) / 16 * Math.PI * 2, r = ARENA - .28; o.position.set(Math.sin(a) * r, WALL + .35, Math.cos(a) * r); o.rotation.y = a + Math.PI; o.scale.set(1, .78, 1); o.updateMatrix(); im.setMatrixAt(k++, o.matrix); }
  for (let i = 0; i < 4; i++) { const a = (i * 2 + .5) / 8 * Math.PI * 2, r = 17.4; o.position.set(Math.sin(a) * r, 9.4, Math.cos(a) * r); o.rotation.y = a + Math.PI; o.scale.set(.95, 1, 1); o.updateMatrix(); im.setMatrixAt(k++, o.matrix); }
  im.receiveShadow = true; sc.add(im);
}

function sky(sc) {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uN: U.uN, uTime: U.uTime, uM: { value: MOON } }, vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 vD; uniform sampler2D uN; uniform float uTime; uniform vec3 uM;
    void main(){ vec3 d=normalize(vD); float h=max(d.y,0.); vec3 c=mix(vec3(.075,.085,.11),vec3(.012,.018,.04),pow(h,.55)); float g=max(dot(d,uM),0.);
      vec2 u=d.xz/(d.y+.22)*.11; float n=texture2D(uN,u+uTime*.0012).r*.62+texture2D(uN,u*2.7-uTime*.002).g*.38; float cl=smoothstep(.42,.72,n)*smoothstep(.0,.2,d.y);
      vec2 sg=floor(d.xz/(d.y+.3)*130.); float st=fract(sin(dot(sg,vec2(12.98,78.23)))*43758.5); c+=step(.9965,st)*smoothstep(.1,.4,d.y)*.55*(1.-cl)*(.7+.3*sin(uTime*2.+st*900.));
      float disc=smoothstep(.9972,.9978,g); vec2 mp=(d-uM*g).xy*9.; c=mix(c,vec3(1.35,1.5,1.75)*(.62+texture2D(uN,mp*.7+.2).r*.65),disc);
      c+=vec3(.2,.26,.4)*pow(g,24.)*.55+vec3(.5,.6,.85)*pow(g,300.)*.5; vec3 cc=mix(vec3(.03,.036,.052),vec3(.3,.36,.5),pow(g,7.)*(1.-smoothstep(.55,.85,n)*.7)+.07); c=mix(c,cc,cl*.9);
      c+=vec3(.16,.07,.03)*pow(1.-h,10.)*.6; gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  const s = new THREE.Mesh(new THREE.SphereGeometry(220, 32, 20), m); s.frustumCulled = false; s.renderOrder = -5; sc.add(s);
  // moonlight falling through the arches
  const ray = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uN: U.uN, uTime: U.uTime }, vertexShader: 'varying vec2 vUv; varying vec3 vP; void main(){ vUv=uv; vec4 p=modelViewMatrix*vec4(position,1.); vP=p.xyz; gl_Position=projectionMatrix*p; }', fragmentShader: 'varying vec2 vUv; varying vec3 vP; uniform sampler2D uN; uniform float uTime; void main(){ float a=smoothstep(0.,.5,vUv.x)*smoothstep(1.,.5,vUv.x)*smoothstep(0.,.25,vUv.y)*smoothstep(1.,.6,vUv.y); a*=.35+texture2D(uN,vec2(vUv.x*.35+uTime*.006,vUv.y*.06)).r; a*=smoothstep(4.,16.,-vP.z); gl_FragColor=vec4(vec3(.42,.55,.85)*a*.075,1.); }' });
  for (const [x, z, w] of [[-9, -11, 5], [4, -16, 7], [12, 4, 5], [-14, 6, 6], [2, 8, 4]]) { const g = new THREE.PlaneGeometry(w, 42), q = new THREE.Mesh(g, ray); q.position.set(x, 0, z).addScaledVector(MOON, 18); q.quaternion.setFromUnitVectors(V(0, 1, 0), MOON); q.rotateY(x); q.renderOrder = 8; sc.add(q); }
}

function crowd(sc, rows) {
  const g = THREE.mergeGeometries([round(new THREE.BoxGeometry(.58, .7, .36).translate(0, .35, 0)), round(new THREE.BoxGeometry(.36, .36, .36).translate(0, .94, 0)), round(new THREE.BoxGeometry(.15, .6, .15).translate(.38, .55, .05)), round(new THREE.BoxGeometry(.15, .6, .15).translate(-.38, .55, .05))]);
  const m = new THREE.MeshLambertMaterial({ color: 0xffffff }); m.onBeforeCompile = s => { Object.assign(s.uniforms, { uTime: U.uTime, uCheer: U.uCheer }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime,uCheer;').replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat cp=fract(sin(instanceMatrix[3][0]*12.9+instanceMatrix[3][2]*78.2)*4375.5)*6.283; float cj=abs(sin(uTime*(4.+cp*.3)+cp)); transformed.y+=cj*(.03+uCheer*.45); if(abs(position.x)>.29) transformed.y+=uCheer*(.35+.2*sin(uTime*9.+cp)); transformed.x+=sin(uTime*1.2+cp)*.04;'); };
  const n = 900, im = A.crowd = new THREE.InstancedMesh(g, m, n), o = new THREE.Object3D(), r = rng(5), c = new THREE.Color(), pal = [0x2fb8b0, 0xa03a2c, 0x46598c, 0x8c6a34, 0x574a7a, 0x4a6b42, 0x6c7078, 0x8a4a62];
  for (let i = 0; i < n; i++) { const t = Math.floor(r() * rows), a = r() * Math.PI * 2, d = ARENA + 2.4 + t * 1.9 + .95; o.position.set(Math.sin(a) * d, WALL + (t + 1) * 1.15, Math.cos(a) * d); o.rotation.y = a + Math.PI + (r() - .5) * .5; const s = 1.15 + r() * .3; o.scale.set(s, s, s); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.setHex(pal[r() * pal.length | 0]).lerp(new THREE.Color(0x3a3d46), .55).multiplyScalar(.6 + r() * .4)); }
  im.frustumCulled = false; sc.add(im);
}

// Clay jars that shatter when something hits them and hold a few coins.
function urns(sc) {
  const p = [[0, 0], [.2, 0], [.36, .25], [.4, .5], [.27, .8], [.17, .9], [.24, 1.0], [.2, 1.0], [.12, .88]].map(q => new THREE.Vector2(...q)), im = A.urnMesh = new THREE.InstancedMesh(new THREE.LatheGeometry(p, 14), new THREE.MeshStandardMaterial({ color: 0xa5623c, roughness: .7, side: THREE.DoubleSide }), 12), o = new THREE.Object3D();
  for (let i = 0; i < 12; i++) { const a = (Math.floor(i / 3) * 2 + 1.5 + (i % 3) * .11) / 8 * Math.PI * 2 + .12, r = 23.6 + (i % 3) * .9; A.urns.push({ i, p: V(Math.sin(a) * r, 0, Math.cos(a) * r), up: 0 }); } im.castShadow = im.receiveShadow = true; im.frustumCulled = false; sc.add(im);
  A.urnDraw = u => { o.position.copy(u.p); o.rotation.y = u.i * 2; o.scale.setScalar(u.up > G.time ? .0001 : .95 + (u.i % 3) * .12); o.updateMatrix(); im.setMatrixAt(u.i, o.matrix); im.instanceMatrix.needsUpdate = true; }; A.urns.forEach(A.urnDraw);
}
A.smash = (p, r, by) => {
  for (const u of A.urns) if (u.up <= G.time && Math.hypot(u.p.x - p.x, u.p.z - p.z) < r && p.y < 1.6) {
    u.up = G.time + 25; A.urnDraw(u); G.after(25.1, () => { A.urnDraw(u); G.fx.dust(u.p, 6, .6); }); G.sfx('urn', u.p); for (let i = 0; i < 12; i++) G.fx.chunk(u.p.x, .3 + Math.random() * .6, u.p.z, .16, 0xa5623c, 5); G.fx.dust(u.p, 6, .8);
    if (by === G.me && by) { G.fx.coins(u.p, 4, by); G.game.gain(0, 4); }
  }
};

A.frame = dt => {
  const t = U.uTime.value = G.time; A.pulse *= Math.exp(-dt * 2.4); A.cheer *= Math.exp(-dt * .7); U.uPulse.value = A.pulse; U.uCheer.value = Math.min(1, A.cheer);
  const fl = i => .85 + Math.sin(t * 11 + i * 3) * .07 + Math.sin(t * 23 + i * 7) * .06 + Math.sin(t * 5 + i) * .07; A.flick.color.setRGB(fl(0), fl(1), fl(2), THREE.LinearSRGBColorSpace);
  A.sun.shadow.radius = 4 + (G.render.n % 64) / 64; const f = G.focus, s = A.sun, k = 42 / s.shadow.mapSize.x; if (f) { const x = Math.round(f.x / k) * k, z = Math.round(f.z / k) * k; s.target.position.set(x, 0, z); s.position.set(x, 0, z).addScaledVector(MOON, 45); }
};
A.thrill = n => { A.cheer = Math.min(1, A.cheer + n); A.pulse = Math.min(1, A.pulse + n); };
