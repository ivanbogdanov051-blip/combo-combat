// Particles, weapon trails, shock waves, floor cracks, lightning, afterimages, rubble, coins and damage numbers.
import * as THREE from '../lib/three.js';
import { G, V, rand, clamp, lerp, $ } from './core.js';
import { PER, bodyMesh } from './rig.js';
import { steel } from './steel.js';

const F = G.fx = { tempo: 1 }, col = new THREE.Color(), a = V(), b = V(), c = V(), o3 = new THREE.Object3D();
const rgb = h => { col.set(h); return [col.r, col.g, col.b]; };

// ---------- particles: one draw call, simulated here ----------
const MAX = 5200, ST = 20, P = new Float32Array(MAX * ST); let head = 0, pm, geo;
// 0-2 pos, 3-5 vel, 6 life, 7 max life, 8-10 colour, 11 alpha, 12 size, 13 growth, 14 gravity, 15 drag, 16 kind, 17 additive, 18 rotation, 19 still
// kinds: 0 glow, 1 streak, 2 smoke, 3 flare, 4 flame
F.part = (x, y, z, vx, vy, vz, life, cr, cg, cb, al, size, grow, grav, drag, kind, add, still = 0) => {
  const i = head * ST; head = (head + 1) % MAX; P[i] = x; P[i + 1] = y; P[i + 2] = z; P[i + 3] = vx; P[i + 4] = vy; P[i + 5] = vz; P[i + 6] = P[i + 7] = life; P[i + 8] = cr; P[i + 9] = cg; P[i + 10] = cb; P[i + 11] = al; P[i + 12] = size; P[i + 13] = grow; P[i + 14] = grav; P[i + 15] = drag; P[i + 16] = kind; P[i + 17] = add; P[i + 18] = rand(6.28); P[i + 19] = still;
};
const cnt = n => { if (!(n > 0)) return 0; const k = n * G.render.L.parts; return Math.floor(k) + (Math.random() < k % 1 ? 1 : 0); };

function initParts(sc) {
  geo = new THREE.InstancedBufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); geo.setIndex([0, 1, 2, 0, 2, 3]);
  for (const [n, s] of [['iP', 4], ['iV', 4], ['iC', 4], ['iM', 2]]) geo.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(MAX * s), s).setUsage(THREE.DynamicDrawUsage));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uN: G.arena.u.uN },
    vertexShader: `attribute vec4 iP,iV,iC; attribute vec2 iM; varying vec2 vU; varying vec4 vC; varying vec3 vM;
      void main(){ vec4 c=viewMatrix*vec4(iP.xyz,1.); vec2 q=position.xy; vU=q; vC=iC; vM=vec3(iM,iP.x+iP.z); vec2 o;
        if(iM.x>.5&&iM.x<1.5){ vec3 d=mat3(viewMatrix)*iV.xyz; float l=length(d.xy); vec2 u=l>1e-4?d.xy/l:vec2(0.,1.); float len=iP.w+l*iV.w; o=u*q.y*len+vec2(-u.y,u.x)*q.x*iP.w; }
        else { float s=sin(iV.x),k=cos(iV.x); o=vec2(q.x*k-q.y*s,q.x*s+q.y*k)*iP.w; }
        vC.a*=iM.x>.5&&iM.x<1.5?smoothstep(.15,.7,-c.z):smoothstep(.35,1.9,-c.z); c.xy+=o; gl_Position=projectionMatrix*c; }`,
    fragmentShader: `uniform sampler2D uN; varying vec2 vU; varying vec4 vC; varying vec3 vM;
      void main(){ float r=length(vU),a; vec3 c=vC.rgb;
        if(vM.x<.5){ a=pow(max(0.,1.-r),2.); }
        else if(vM.x<1.5){ a=max(0.,1.-abs(vU.x))*smoothstep(1.,.1,abs(vU.y)); a*=a; c+=a*a*c*1.5; }
        else if(vM.x<2.5){ float n=texture2D(uN,vU*.16+vM.z*.37).r; a=smoothstep(1.,.15,r+(n-.5)*1.1); }
        else if(vM.x<3.5){ a=pow(max(0.,1.-r),3.)+max(0.,1.-abs(vU.x)*14.-abs(vU.y))*.8+max(0.,1.-abs(vU.y)*14.-abs(vU.x))*.8; }
        else { float n=texture2D(uN,vec2(vU.x*.13,vU.y*.13-vM.z)+vM.z*.3).g; a=smoothstep(.95,.1,r+(n-.45)*1.3); c=mix(c,c*vec3(1.5,1.9,2.6),smoothstep(.55,.0,r)); }
        a*=vC.a; if(a<.004) discard; gl_FragColor=vec4(c*a,a*(1.-vM.y));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  pm = new THREE.Mesh(geo, m); pm.frustumCulled = false; pm.renderOrder = 10; sc.add(pm);
}
function stepParts(dt) {
  const ip = geo.attributes.iP, iv = geo.attributes.iV, ic = geo.attributes.iC, im = geo.attributes.iM, A = ip.array, B = iv.array, C = ic.array, M = im.array; let n = 0;
  for (let k = 0; k < MAX; k++) {
    const i = k * ST; if (P[i + 6] <= 0) continue; P[i + 6] -= dt; if (P[i + 6] <= 0) continue; const kind = P[i + 16];
    if (!P[i + 19]) { const d = Math.exp(-P[i + 15] * dt); P[i + 3] *= d; P[i + 4] = P[i + 4] * d - P[i + 14] * dt; P[i + 5] *= d; P[i] += P[i + 3] * dt; P[i + 1] += P[i + 4] * dt; P[i + 2] += P[i + 5] * dt; if (P[i + 1] < .04 && kind < 2 && P[i + 14] > 0) { P[i + 1] = .04; P[i + 4] *= -.45; P[i + 3] *= .7; P[i + 5] *= .7; } }
    P[i + 12] += P[i + 13] * dt; const t = P[i + 6] / P[i + 7], w = n * 4, al = kind === 2 ? Math.min(1, (1 - t) * 6) * t : kind === 4 ? Math.min(1, (1 - t) * 8) * t : Math.min(1, t * 1.8);
    A[w] = P[i]; A[w + 1] = P[i + 1]; A[w + 2] = P[i + 2]; A[w + 3] = P[i + 12] * (kind === 1 || kind === 3 ? .35 + t * .65 : 1); if (kind === 1) { B[w] = P[i + 3]; B[w + 1] = P[i + 4]; B[w + 2] = P[i + 5]; B[w + 3] = P[i + 19] || .022; } else B[w] = P[i + 18] + (1 - t) * (kind === 2 ? .8 : 0);
    C[w] = P[i + 8]; C[w + 1] = P[i + 9]; C[w + 2] = P[i + 10]; C[w + 3] = P[i + 11] * al; M[n * 2] = kind; M[n * 2 + 1] = P[i + 17]; n++;
  }
  geo.instanceCount = n; F.count = n; for (const q of [ip, iv, ic, im]) { q.clearUpdateRanges(); q.addUpdateRange(0, n * q.itemSize); q.needsUpdate = true; }
}

// ---------- ready made bursts ----------
F.sparks = (p, n, color, sp = 9, dir, spread = .8, size = .035) => { const [r, g, l] = rgb(color); for (let i = cnt(n); i--;) { a.set(rand(-1, 1), rand(-.6, 1), rand(-1, 1)).normalize().multiplyScalar(spread); if (dir) a.add(dir); a.multiplyScalar(sp * rand(.25, 1.2)); F.part(p.x, p.y, p.z, a.x, a.y, a.z, rand(.18, .6), r * 4, g * 4, l * 4, 1, size * rand(.6, 1.5), 0, 16, 1.6, 1, 1); } };
F.flare = (p, color, size = 1, life = .13) => { const [r, g, l] = rgb(color); F.part(p.x, p.y, p.z, 0, 0, 0, life, r * 3 + .5, g * 3 + .5, l * 3 + .5, 1, size, 0, 0, 0, 3, 1); F.part(p.x, p.y, p.z, 0, 0, 0, life * 1.4, r * 1.2, g * 1.2, l * 1.2, .6, size * .9, size * 2, 0, 0, 0, 1); };
F.dust = (p, n, size = 1, sp = 2.2, color = 0x777b83) => { const [r, g, l] = rgb(color); for (let i = cnt(n); i--;) { const t = rand(6.28), s = rand(.3, 1) * sp; F.part(p.x + Math.sin(t) * .2, p.y + rand(.05, .3), p.z + Math.cos(t) * .2, Math.sin(t) * s, rand(.2, 1.1), Math.cos(t) * s, rand(.5, 1.3), r, g, l, .32, size * rand(.3, .7), size * .9, -.3, 2.2, 2, 0); } };
F.ringDust = (p, n, R, color = 0x8a8d94) => { const [r, g, l] = rgb(color); for (let i = cnt(n); i--;) { const t = rand(6.28), s = R * rand(1.6, 2.8); F.part(p.x + Math.sin(t) * .4, p.y + .15, p.z + Math.cos(t) * .4, Math.sin(t) * s, rand(.3, 1.8), Math.cos(t) * s, rand(.6, 1.3), r, g, l, .36, rand(.35, .8), 1.4, -.2, 3.2, 2, 0); } };
F.fire = (p, n, size = 1, color = 0xff6a1c, up = 2.4) => { const [r, g, l] = rgb(color); for (let i = cnt(n); i--;) F.part(p.x + rand(-.3, .3) * size, p.y + rand(-.2, .2) * size, p.z + rand(-.3, .3) * size, rand(-.4, .4), up * rand(.6, 1.3), rand(-.4, .4), rand(.3, .7), r * 1.5, g * 1.5, l * 1.5, .5, .42 * size * rand(.7, 1.3), -.3 * size, 0, .6, 4, 1); };
F.magic = (p, n, color, R = .6, up = 1.5, size = .07) => { const [r, g, l] = rgb(color); for (let i = cnt(n); i--;) { const t = rand(6.28); F.part(p.x + Math.sin(t) * R * rand(.4, 1), p.y + rand(-.8, .8), p.z + Math.cos(t) * R * rand(.4, 1), Math.sin(t) * .4, rand(.3, 1) * up, Math.cos(t) * .4, rand(.4, 1), r * 2.6, g * 2.6, l * 2.6, 1, size * rand(.6, 1.4), 0, -.8, .8, 0, 1); } };
F.suck = (p, n, color, R = 1.5) => { const [r, g, l] = rgb(color); for (let i = cnt(n); i--;) { a.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize().multiplyScalar(R * rand(.7, 1.2)); F.part(p.x + a.x, p.y + a.y, p.z + a.z, -a.x * 3.6, -a.y * 3.6, -a.z * 3.6, .26, r * 3, g * 3, l * 3, 1, .028, 0, 0, 0, 1, 1); } };

// ---------- rubble and coins ----------
const CN = 260, ch = Array.from({ length: CN }, () => ({ t: 0 })), GN = 70, cs = Array.from({ length: GN }, () => ({ t: 0 })); let cm, gm, ci = 0, gi = 0;
F.chunk = (x, y, z, s, color, sp = 6, vx = 0, vz = 0) => { if (Math.random() > G.render.L.parts + .25) return; const q = ch[ci]; q.i = ci; ci = (ci + 1) % CN; Object.assign(q, { t: rand(1.6, 3), x, y, z, vx: vx + rand(-sp, sp) * .7, vy: rand(.3, 1) * sp, vz: vz + rand(-sp, sp) * .7, s: s * rand(.5, 1.3), rx: rand(6), ry: rand(6), wx: rand(-14, 14), wy: rand(-14, 14), f: [rand(.6, 1.3), rand(.5, 1.1), rand(.6, 1.3)] }); cm.setColorAt(q.i, col.set(color)); cm.instanceColor.needsUpdate = true; };
F.coins = (p, n, who) => { for (let i = 0; i < n; i++) { const q = cs[gi]; gi = (gi + 1) % GN; Object.assign(q, { t: 3, x: p.x, y: p.y + .8, z: p.z, vx: rand(-5, 5), vy: rand(4, 9), vz: rand(-5, 5), r: rand(6), w: who, d: rand(.5, .9) }); } };
function stepBits(dt) {
  for (let i = 0; i < CN; i++) { const q = ch[i]; if (q.t <= 0) { if (q.on) { q.on = 0; o3.scale.setScalar(0); o3.updateMatrix(); cm.setMatrixAt(i, o3.matrix); } continue; } q.on = 1; q.t -= dt; q.vy -= 24 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; const fl = G.arena.floor(q.x, q.z) + q.s * .4; if (q.y < fl) { q.y = fl; q.vy *= -.38; q.vx *= .6; q.vz *= .6; q.wx *= .5; q.wy *= .5; } q.rx += q.wx * dt; q.ry += q.wy * dt; o3.position.set(q.x, q.y, q.z); o3.rotation.set(q.rx, q.ry, 0); const s = q.s * Math.min(1, q.t * 3); o3.scale.set(s * q.f[0], s * q.f[1], s * q.f[2]); o3.updateMatrix(); cm.setMatrixAt(i, o3.matrix); }
  cm.instanceMatrix.needsUpdate = true; o3.rotation.set(0, 0, 0);
  for (let i = 0; i < GN; i++) { const q = cs[i]; if (q.t <= 0) { o3.scale.setScalar(0); o3.updateMatrix(); gm.setMatrixAt(i, o3.matrix); continue; } q.t -= dt; q.d -= dt; q.r += dt * 9;
    if (q.d < 0 && q.w) { a.set(q.w.pos.x - q.x, q.w.pos.y + 1.2 - q.y, q.w.pos.z - q.z); const d = a.length(); if (d < .7) { q.t = 0; if (q.w === G.me) G.sfx('coin', null, .5); F.flare(a.set(q.x, q.y, q.z), 0xffc040, .3, .1); } else { a.multiplyScalar(Math.min(1, dt * (8 - q.d * 10)) * 26 / d); q.vx = lerp(q.vx, a.x * 1 / dt * .05 + a.x * 2, .25); q.x += a.x * .5; q.y += a.y * .5; q.z += a.z * .5; q.vy = 0; } } else { q.vy -= 22 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; const fl = G.arena.floor(q.x, q.z) + .15; if (q.y < fl) { q.y = fl; q.vy *= -.5; q.vx *= .7; q.vz *= .7; } }
    o3.position.set(q.x, q.y, q.z); o3.rotation.set(Math.PI / 2, 0, q.r); o3.scale.setScalar(1); o3.updateMatrix(); gm.setMatrixAt(i, o3.matrix); } gm.instanceMatrix.needsUpdate = true; o3.rotation.set(0, 0, 0);
}

// ---------- shock waves and slash crescents ----------
const rings = [], decals = [], flashes = []; let decalMat;
const VS = 'varying vec2 vU; varying vec3 vN2,vE; varying float vD; void main(){ vU=uv; vec4 p=modelViewMatrix*vec4(position,1.); vD=-p.z; vE=normalize(-p.xyz); vN2=normalize(normalMatrix*normal); gl_Position=projectionMatrix*p; }', END = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}';
const fxMat = (fs, o = {}, near = '1.2,6.') => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uC: { value: new THREE.Color() }, uN: G.arena.u.uN }, vertexShader: VS, fragmentShader: 'uniform float uT; uniform vec3 uC; uniform sampler2D uN; varying vec2 vU; varying vec3 vN2,vE; varying float vD; void main(){ ' + fs + ' gl_FragColor.rgb*=smoothstep(' + near + ',vD);' + END, ...o });
const KINDS = {
  ring: [() => new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), 'vec2 p=vU*2.-1.; float r=length(p), n=texture2D(uN,vec2(atan(p.y,p.x)*.5,r*.4)).r; float w=mix(.3,.06,uT); float a=smoothstep(w,0.,abs(r-.86+(n-.5)*.12))*(1.-uT)*(1.-uT); a+=smoothstep(.3,.86,r)*step(r,.86)*.05*(1.-uT); gl_FragColor=vec4(uC*a*1.7,1.);'],
  dome: [() => new THREE.SphereGeometry(1, 24, 14), 'float f=pow(clamp(1.-abs(dot(vN2,vE)),0.,1.),2.6); float n=texture2D(uN,vU*vec2(2.,1.)).r; gl_FragColor=vec4(uC*f*(.4+n)*(1.-uT)*.62,1.);'],
  slash: [() => new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), 'vec2 p=vU*2.-1.; float r=length(p), an=atan(p.x,-p.y)/2.2; float head=mix(-1.,1.6,uT*1.5), n=texture2D(uN,vec2(an*.6,r*3.)).r; float tail=smoothstep(head-1.5,head,an)*step(an,head)*smoothstep(1.,.75,abs(an)); float th=.34*tail; float a=smoothstep(.96-th,.95,r)*smoothstep(1.,.965,r)*tail; a*=smoothstep(uT*1.2-.3,uT*1.2,n+.25); gl_FragColor=vec4(mix(uC,vec3(1.),a*a*a*.6)*a*3.*(1.-uT*.6),1.);'],
  // a whirlwind and a beam of light. Both keep the size they are given
  funnel: [() => new THREE.CylinderGeometry(1, .22, 1, 24, 8, true).translate(0, .5, 0), 'float f=abs(dot(vN2,vE)); float n=texture2D(uN,vec2(vU.x+uT*8.+vU.y*.8,vU.y*2.6-uT*2.)).r, s=.5+.5*sin(6.2832*(vU.x*2.+uT*16.+vU.y*3.)); float a=smoothstep(.42,.8,n*.7+s*.35)*(.15+(1.-f)*.85)*.5*smoothstep(0.,.12,vU.y)*smoothstep(1.,.6,vU.y)*smoothstep(0.,.08,uT)*smoothstep(1.,.85,uT); gl_FragColor=vec4(uC*a*1.1,1.);'],
  ray: [() => new THREE.CylinderGeometry(1, 1, 1, 16, 1, true).translate(0, .5, 0), 'float f=abs(dot(vN2,vE)); float n=texture2D(uN,vec2(vU.x,vU.y*2.-uT*14.)).r; float a=f*f*smoothstep(0.,.06,uT)*smoothstep(1.,.88,uT)*smoothstep(1.,.9,vU.y); gl_FragColor=vec4(mix(uC,vec3(1.),f*f*f*.7)*a*(.7+n*.7)*1.5,1.);'],
  beam: [() => new THREE.CylinderGeometry(1, 1, 1, 18, 1, true).translate(0, .5, 0), 'float f=abs(dot(vN2,vE)); float n=texture2D(uN,vec2(vU.x*2.,vU.y*.5-uT)).r; gl_FragColor=vec4(uC*f*f*(1.-vU.y)*(1.-uT)*(.4+n)*1.1,1.);'],
};
F.wave = (kind, p, size, life, color, q, s0 = .15) => { let r = rings.find(x => x.kind === kind && !x.m.visible); if (!r) { if (rings.filter(x => x.kind === kind).length > 11) return null; const K = KINDS[kind]; K.g = K.g || K[0](); r = { kind, m: new THREE.Mesh(K.g, fxMat(K[1])) }; r.m.renderOrder = 9; G.render.scene.add(r.m); rings.push(r); } r.t = 0; r.life = life; r.size = size; r.s0 = s0; r.m.visible = true; r.m.position.copy(p); q ? r.m.quaternion.copy(q) : r.m.quaternion.identity(); r.m.material.uniforms.uC.value.set(color).multiplyScalar(1.4); r.y = kind === 'beam' ? 1 : 0; r.v = r.fix = r.f = null; stepRing(r, 0); return r; };
F.shape = (kind, p, x, y, life, color, q) => { const r = F.wave(kind, p, 1, life, color, q, 1); if (r) { r.fix = V(x, y, x); stepRing(r, 0); } return r; };
F.ring = (p, size, color, life = .5) => F.wave('ring', a.set(p.x, G.arena.support(p.x, p.z, p.y + .3) + .06, p.z), size, life, color);
const stepRing = (r, dt) => { r.t += dt / r.life; if (r.t >= 1) { r.m.visible = false; return; } if (r.f) r.f.mid(r.m.position); const k = r.s0 >= 1 ? 1 : lerp(r.s0, 1, 1 - Math.pow(1 - r.t, 3)), s = r.size * k; r.fix ? r.m.scale.copy(r.fix) : r.y ? r.m.scale.set(r.size * (1 - r.t * .5), 14, r.size * (1 - r.t * .5)) : r.m.scale.setScalar(s); r.m.material.uniforms.uT.value = r.t; if (r.v) r.m.position.addScaledVector(r.v, dt); };

// ---------- cracked floor ----------
function crackTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 512, 512); x.lineCap = 'round';
  const g = x.createRadialGradient(256, 256, 0, 256, 256, 250); g.addColorStop(0, 'rgba(0,0,255,.95)'); g.addColorStop(.35, 'rgba(0,0,255,.4)'); g.addColorStop(1, 'rgba(0,0,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 512, 512); x.globalCompositeOperation = 'lighter';
  const arm = (px, py, an, len, w) => { while (len > 0 && w > .6) { const s = rand(10, 24), nx = px + Math.cos(an) * s, ny = py + Math.sin(an) * s; x.strokeStyle = 'rgba(255,0,0,1)'; x.lineWidth = w; x.beginPath(); x.moveTo(px, py); x.lineTo(nx, ny); x.stroke(); x.strokeStyle = 'rgba(0,120,0,1)'; x.lineWidth = w * 3.4; x.stroke(); px = nx; py = ny; an += rand(-.55, .55); w *= .9; len -= s; if (Math.random() < .28) arm(px, py, an + rand(.4, 1) * (Math.random() < .5 ? 1 : -1), len * .55, w * .7); } };
  for (let i = 0; i < 11; i++) arm(256, 256, i / 11 * 6.28 + rand(-.2, .2), rand(150, 235), rand(7, 12)); return new THREE.CanvasTexture(c);
}
F.crack = (p, size, color = 0xff6a20, life = 7) => {
  let d = decals.find(x => !x.m.visible) || (decals.length > 15 ? decals.reduce((q, w) => w.t > q.t ? w : q) : null);
  if (!d) { d = { m: new THREE.Mesh(F.decalGeo = F.decalGeo || new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), decalMat.clone()) }; d.m.material.uniforms.uM.value = F.crackTex; d.m.renderOrder = 2; G.render.scene.add(d.m); decals.push(d); }
  d.t = 0; d.life = life; d.m.visible = true; d.m.position.set(p.x, G.arena.support(p.x, p.z, p.y + .3) + .025 + decals.indexOf(d) * .0012, p.z); d.m.rotation.y = rand(6.28); d.size = size; d.m.material.uniforms.uC.value.set(color); d.m.scale.setScalar(size);
};

// ---------- lightning ----------
F.bolt = (p, q, color = 0x8ac8ff, w = .07, jag = .5) => {
  const [r, g, l] = rgb(color), n = Math.max(5, Math.round(p.distanceTo(q) / .6)); b.copy(p);
  for (let i = 1; i <= n; i++) { c.copy(p).lerp(q, i / n); if (i < n) { c.x += rand(-jag, jag); c.y += rand(-jag, jag) * .5; c.z += rand(-jag, jag); } const dx = c.x - b.x, dy = c.y - b.y, dz = c.z - b.z, L = rand(.1, .22); for (const k of [1, 3]) F.part((b.x + c.x) / 2, (b.y + c.y) / 2, (b.z + c.z) / 2, dx, dy, dz, L, r * 5 / k, g * 5 / k, l * 5 / k, 1 / k, w * k, 0, 0, 0, 1, 1, .62); if (Math.random() < .25) F.sparks(c, 2, color, 5); b.copy(c); }
};

// ---------- short lights ----------
F.light = (p, color, power = 60, life = .25) => { const l = flashes.reduce((x, y) => y.k < x.k ? y : x); if (l.k > power) return; power = Math.min(62, power * .5); l.k = power; l.d = power / life; l.l.color.set(color); l.l.position.copy(p); };

// ---------- trails behind weapons, fists and feet ----------
const TN = 14, SUB = 3, TV = (TN - 1) * SUB + 1, trails = [];
class Trail {
  constructor() { const g = new THREE.BufferGeometry(); this.p = new Float32Array(TV * 6); this.u = new Float32Array(TV * 4); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.BufferAttribute(this.u, 2).setUsage(THREE.DynamicDrawUsage)); const ix = []; for (let i = 0; i < TV - 1; i++) { const k = i * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } g.setIndex(ix);
    this.m = new THREE.Mesh(g, fxMat('float n=texture2D(uN,vec2(vU.x*.5-uT,vU.y*1.7)).r; float k=clamp(1.-vU.x,0.,1.); float a=pow(k,1.4)*smoothstep(0.,.5,vU.y)*(.35+.65*smoothstep(.3,.7,n+k*.35)); float e=smoothstep(.8,.97,vU.y)*k*k; gl_FragColor=vec4(uC*a*.5+mix(uC,vec3(1.),.5)*e*.9,1.); gl_FragColor.rgb*=.8;', {}, '.3,2.4')); this.m.frustumCulled = false; this.m.renderOrder = 9; this.m.visible = false; this.s = []; G.render.scene.add(this.m); }
  add(base, tip, color, life) { if (!this.s.length) this.m.material.uniforms.uT.value = rand(9); this.m.material.uniforms.uC.value.set(color); this.life = life; this.s.unshift({ b: base.clone(), t: tip.clone(), a: 0 }); if (this.s.length > TN) this.s.pop(); this.used = G.time; }
  step(dt) {
    const s = this.s; for (const q of s) q.a += dt / this.life; while (s.length && s[s.length - 1].a >= 1) s.pop(); this.m.visible = s.length > 1; if (!this.m.visible) { if (s.length && G.time - this.used > .1) s.length = 0; return; }
    let v = 0; const put = (A, B, C, D, t, off) => { const t2 = t * t, t3 = t2 * t, f = k => .5 * (2 * B[k] + (C[k] - A[k]) * t + (2 * A[k] - 5 * B[k] + 4 * C[k] - D[k]) * t2 + (3 * B[k] - A[k] - 3 * C[k] + D[k]) * t3); this.p[off] = f('x'); this.p[off + 1] = f('y'); this.p[off + 2] = f('z'); };
    for (let i = 0; i < s.length - 1; i++) for (let j = 0; j < SUB; j++) { const A = s[Math.max(0, i - 1)], B = s[i], C = s[i + 1], D = s[Math.min(s.length - 1, i + 2)], t = j / SUB; put(A.b, B.b, C.b, D.b, t, v * 6); put(A.t, B.t, C.t, D.t, t, v * 6 + 3); const u = clamp(lerp(B.a, C.a, t)); this.u[v * 4] = this.u[v * 4 + 2] = u; this.u[v * 4 + 1] = 0; this.u[v * 4 + 3] = 1; v++; }
    this.m.geometry.setDrawRange(0, Math.max(0, v - 1) * 6); this.m.geometry.attributes.position.needsUpdate = this.m.geometry.attributes.uv.needsUpdate = true;
  }
}
F.trail = (slot, base, tip, color, life = .22) => { const t = trails[slot.i ?? (slot.i = grab(slot))]; if (t.slot !== slot) { slot.i = grab(slot); return F.trail(slot, base, tip, color, life); } t.add(base, tip, color, life); };
const grab = slot => { let i = trails.findIndex(t => !t.s.length); if (i < 0) { if (trails.length < 26) { trails.push(new Trail()); i = trails.length - 1; } else i = trails.reduce((m, t, k) => t.used < trails[m].used ? k : m, 0); } trails[i].slot = slot; trails[i].s.length = 0; return i; };

// ---------- afterimages ----------
const GH = 22, gh = Array.from({ length: GH }, () => ({ t: 0 })); let gmesh, ghi = 0;
F.ghost = (f, color, life = .3, off = null) => { if (f.slot < 0 || f === G.me && G.cam.fp > .4) return; const q = gh[ghi]; q.i = ghi; ghi = (ghi + 1) % GH; q.t = q.life = life; q.c = rgb(color); const src = G.bodies.instanceMatrix.array; gmesh.instanceMatrix.array.set(src.subarray(f.slot * PER * 16, (f.slot + 1) * PER * 16), q.i * PER * 16); if (off) for (let k = 0, A = gmesh.instanceMatrix.array; k < PER; k++) { const w = (q.i * PER + k) * 16; A[w + 12] += off.x; A[w + 13] += off.y; A[w + 14] += off.z; } gmesh.instanceMatrix.needsUpdate = true; };
function stepGhosts(dt) { const A = gmesh.instanceColor.array; let on = false; for (let i = 0; i < GH; i++) { const q = gh[i]; if (q.t <= 0 && !q.live) continue; q.t -= dt; q.live = q.t > 0; on = true; const k = Math.max(0, q.t / q.life), n = k * k * .8; for (let j = 0; j < PER; j++) { const w = (i * PER + j) * 3; A[w] = q.c ? q.c[0] * n : 0; A[w + 1] = q.c ? q.c[1] * n : 0; A[w + 2] = q.c ? q.c[2] * n : 0; } } gmesh.visible = on; if (on) gmesh.instanceColor.needsUpdate = true; }

// ---------- flying blades of light: daggers, lances, swords from the sky ----------
// q: { p: position, d: where it points, s: size, c: color, life, move(q, dt, age) }
// k: a real one (sword, knife, katana, great, star, bat) instead of a shard of light. w: where its edge should look, r: turn around itself,
// g: how much it glows, grow: how long it takes to form, burn: how long it takes to burn away, form(q): or how far it is made right now
const BN = 72, blades = []; let bmesh, sm; const up = V(0, 1, 0), mx = new THREE.Matrix4(), X = V(), Y = V(), Z = V(), last = V();
F.blade = q => { if (blades.length >= BN) blades.shift(); q.t = 0; q.c = rgb(q.c); blades.push(q); return q; };
function stepBlades(dt) { let n = 0; for (let i = blades.length - 1; i >= 0; i--) { const q = blades[i]; q.t += dt; last.copy(q.p); q.move?.(q, dt, q.t); if (q.t >= q.life) { blades.splice(i, 1); continue; } if (q.k) { real(q, dt); continue; } o3.position.copy(q.p); o3.quaternion.setFromUnitVectors(up, a.copy(q.d).normalize()); const s = q.s * Math.min(1, q.t * 12 + .2) * Math.min(1, (q.life - q.t) * 8); o3.scale.setScalar(Math.max(.001, s)); o3.updateMatrix(); bmesh.setMatrixAt(n, o3.matrix); bmesh.instanceColor.setXYZ(n++, ...q.c); } bmesh.count = n; bmesh.visible = n > 0; bmesh.instanceMatrix.needsUpdate = bmesh.instanceColor.needsUpdate = true; o3.rotation.set(0, 0, 0); o3.scale.setScalar(1); sm.done(); }
const real = (q, dt) => {
  Y.copy(q.d).normalize(); if (q.w) Z.copy(q.w); else Z.set(Y.z + .31, .17, -Y.x + .05); X.crossVectors(Y, Z); if (X.lengthSq() < 1e-6) X.set(1, 0, 0).cross(Y); X.normalize(); Z.crossVectors(X, Y); if (q.r) { const c = Math.cos(q.r), s = Math.sin(q.r); a.copy(X).multiplyScalar(c).addScaledVector(Z, -s); Z.multiplyScalar(c).addScaledVector(X, s); X.copy(a); }
  const s = q.s; mx.makeBasis(X.multiplyScalar(s), Y.multiplyScalar(s), Z.multiplyScalar(s)).setPosition(q.p); const made = q.form ? q.form(q) : Math.min(1, q.t / (q.grow ?? .16), (q.life - q.t) / (q.burn ?? .22)); sm.add(q.k, mx, q.c, clamp(made), q.g ?? 1);
  // fast ones leave a streak of light behind
  const l = q.p.distanceTo(last); if (q.t > .02 && l > dt * 9 && l < 4) { a.subVectors(q.p, last); F.part(q.p.x, q.p.y, q.p.z, a.x, a.y, a.z, .12, q.c[0] * 2, q.c[1] * 2, q.c[2] * 2, .55, .05 * Math.min(3, s), 0, 0, 0, 1, 1, Math.min(2.5, l * 4)); }
};

// ---------- damage numbers ----------
const nums = []; let ni = 0;
F.num = (p, text, cls = '') => { const n = nums[ni]; ni = (ni + 1) % nums.length; n.t = 0; n.life = cls.includes('big') || cls.includes('word') ? .95 : .7; n.p = V(p.x + rand(-.25, .25), p.y, p.z + rand(-.25, .25)); n.vx = rand(-1, 1); n.e.textContent = text; n.e.className = 'num ' + cls; n.on = true; };
function stepNums(dt) { const cam = G.render.camera; for (const n of nums) { if (!n.on) continue; n.t += dt / n.life; if (n.t >= 1) { n.on = false; n.e.style.opacity = 0; continue; } n.p.y += dt * (1 - n.t) * 2.4; a.copy(n.p).project(cam); if (a.z > 1) { n.e.style.opacity = 0; continue; } const s = n.t < .18 ? lerp(1.7, 1, n.t / .18) : 1; n.e.style.transform = `translate(${((a.x * .5 + .5) * innerWidth + n.vx * n.t * 30).toFixed(1)}px,${((-a.y * .5 + .5) * innerHeight).toFixed(1)}px) translate(-50%,-50%) scale(${s.toFixed(2)})`; n.e.style.opacity = n.t > .6 ? (1 - n.t) / .4 : 1; } }

// ---------- setup and frame ----------
F.init = () => {
  const sc = G.render.scene; initParts(sc);
  cm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: .75 }), CN); cm.setColorAt(0, col.set(0xffffff)); cm.castShadow = true; cm.receiveShadow = true; cm.frustumCulled = false; sc.add(cm);
  gm = new THREE.InstancedMesh(new THREE.CylinderGeometry(.15, .15, .04, 14), new THREE.MeshStandardMaterial({ color: 0xffc23a, metalness: .9, roughness: .25, emissive: 0x7a4a00 }), GN); gm.frustumCulled = false; sc.add(gm);
  o3.scale.setScalar(0); o3.updateMatrix(); for (let i = 0; i < CN; i++) cm.setMatrixAt(i, o3.matrix); for (let i = 0; i < GN; i++) gm.setMatrixAt(i, o3.matrix); o3.scale.setScalar(1);
  F.crackTex = crackTexture(); decalMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uT: { value: 0 }, uC: { value: new THREE.Color() }, uM: { value: null } }, vertexShader: VS, fragmentShader: 'uniform float uT; uniform vec3 uC; uniform sampler2D uM; varying vec2 vU; void main(){ vec4 t=texture2D(uM,vU); float f=smoothstep(1.,.7,uT), open=smoothstep(0.,.03,uT); float heat=exp(-uT*9.); float d=clamp(t.r+t.g*.6+t.b*.45,0.,1.)*.82*f*open; gl_FragColor=vec4(uC*(t.r*1.8+t.g*.3)*heat*open,d);' + END });
  for (let i = 0; i < 2; i++) { const l = new THREE.PointLight(0xffffff, 0, 14, 1.8); sc.add(l); flashes.push({ l, k: 0, d: 1 }); }
  gmesh = bodyMesh(PER * GH, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec3 vN2,vE,vC; void main(){ vC=instanceColor; vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.); vE=normalize(-p.xyz); vN2=normalize(normalMatrix*mat3(instanceMatrix)*normal); gl_Position=projectionMatrix*p; }', fragmentShader: 'varying vec3 vN2,vE,vC; void main(){ float f=pow(clamp(1.-abs(dot(vN2,vE)),0.,1.),1.5); gl_FragColor=vec4(vC*(.18+f*1.3),1.);' + END }), false); gmesh.count = PER * GH; gmesh.instanceColor.array.fill(0); gmesh.visible = false; sc.add(gmesh);
  bmesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0).scale(.07, .6, .13), new THREE.ShaderMaterial({ vertexShader: 'varying vec3 vN2,vE,vC; void main(){ vC=instanceColor; vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.); vE=normalize(-p.xyz); vN2=normalize(normalMatrix*mat3(instanceMatrix)*normal); gl_Position=projectionMatrix*p; }', fragmentShader: 'varying vec3 vN2,vE,vC; void main(){ float f=abs(dot(normalize(vN2),vE)); gl_FragColor=vec4(mix(vC*1.5,vec3(1.),f*f*f*.3)*(.55+f*1.1),1.);' + END }), BN); bmesh.setColorAt(0, col.set(0xffffff)); bmesh.geometry.computeVertexNormals(); bmesh.frustumCulled = false; bmesh.count = 0; sc.add(bmesh); sm = F.steel = steel(sc, 40);
  const box = $('nums'); for (let i = 0; i < 26; i++) { const e = document.createElement('div'); e.className = 'num'; box.append(e); nums.push({ e }); }
};
let fire = 0;
F.frame = dt => {
  fire += dt; while (fire > .05) { fire -= .05; for (const f of G.arena.fires) { if (G.focus && f.distanceToSquared(G.focus) > 45 * 45) continue; F.part(f.x + rand(-.4, .4), f.y, f.z + rand(-.4, .4), rand(-.2, .2), rand(1.6, 3.2), rand(-.2, .2), rand(.45, .95), 2.5, .72, .14, .6, rand(.4, .75), -.45, 0, .3, 4, 1); if (Math.random() < .25) F.part(f.x, f.y + .3, f.z, rand(-.8, .8), rand(2, 5), rand(-.8, .8), rand(.8, 2), 4, 1.4, .35, 1, .022, 0, -1, .6, 1, 1); if (Math.random() < .1) F.part(f.x, f.y + 1, f.z, rand(-.2, .2), 1.6, rand(-.2, .2), 2, .05, .05, .06, .3, .5, .7, -.3, .4, 2, 0); }
    const q = G.focus; if (q && Math.random() < .7 * G.render.L.parts) F.part(q.x + rand(-16, 16), rand(.2, 7), q.z + rand(-16, 16), rand(-.5, .5), rand(.1, .6), rand(-.5, .5), rand(2, 5), 2.4, .9, .3, .8, rand(.012, .03), 0, 0, 0, 0, 1); }
  const real = dt; dt *= F.tempo; for (const r of rings) if (r.m.visible) stepRing(r, dt); for (const d of decals) if (d.m.visible) { d.t += dt / d.life; d.m.material.uniforms.uT.value = d.t; if (d.t >= 1) d.m.visible = false; } for (const l of flashes) { l.k = Math.max(0, l.k - l.d * dt); l.l.intensity = l.k; }
  for (const t of trails) if (t.s.length || t.m.visible) t.step(real); stepBits(dt); stepBlades(real); stepGhosts(dt); stepParts(dt); stepNums(dt);
};
