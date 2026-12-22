// Renderer, camera, quality levels and the final image pass.
import * as THREE from '../lib/three.js';
import { G, V, clamp, lerp } from './core.js';

// out: sharpness of the final image, s: size of the 3D picture compared to it (the passes below bring it back up smoothly)
export const LEVELS = {
  low: { out: 1, s: .74, shadow: 1024, ao: 0, bloom: 4, dof: 0, parts: .45, crowd: 260 },
  medium: { out: 1, s: .83, shadow: 1536, ao: 6, bloom: 5, dof: 1, parts: .75, crowd: 520 },
  high: { out: 2, s: .9, shadow: 2048, ao: 10, bloom: 5, dof: 1, parts: 1, crowd: 900 },
};
const PHONE = {
  low: { out: 1.2, s: .7, shadow: 1024, ao: 0, bloom: 4, dof: 0, parts: .35, crowd: 160 },
  medium: { out: 1.6, s: .74, shadow: 1024, ao: 0, bloom: 4, dof: 1, parts: .55, crowd: 260 },
  high: { out: 2, s: .85, shadow: 2048, ao: 6, bloom: 5, dof: 1, parts: .8, crowd: 420 },
};

// ---------- full screen passes ----------
const VERT = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
const pass = (frag, u, defines = {}) => { const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: 'varying vec2 vUv; ' + frag, uniforms: Object.fromEntries(Object.entries(u).map(([k, v]) => [k, { value: v }])), defines, depthTest: false, depthWrite: false, toneMapped: false }); m.blending = THREE.NoBlending; return m; };
const V2 = (x = 0, y = 0) => new THREE.Vector2(x, y), M4 = () => new THREE.Matrix4();
const VIEWZ = 'uniform sampler2D tDepth; uniform vec2 uNF; float vz(vec2 u){ float d=textureLod(tDepth,u,0.).r; return uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x)); }';

// Soft shade where things touch or meet, found from the depth of the picture.
const AO = n => pass(`${VIEWZ} uniform vec2 uPx,uTan; uniform float uF;
  vec3 at(vec2 u){ return vec3((u*2.-1.)*uTan,-1.)*vz(u); }
  void main(){ vec3 p=at(vUv); if(-p.z>45.){ gl_FragColor=vec4(1.); return; }
    vec3 r=at(vUv+vec2(uPx.x,0.))-p,l=p-at(vUv-vec2(uPx.x,0.)),t=at(vUv+vec2(0.,uPx.y))-p,b=p-at(vUv-vec2(0.,uPx.y));
    vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(t.z)<abs(b.z)?t:b)); vec2 g=mod(floor(gl_FragCoord.xy),4.); float id=mod(g.x*5.+g.y*4.+mod(g.y,2.)*7.+uF*5.,16.), ph=(id+.5)/16.*6.2832, off=(mod(id*7.+uF*3.,16.)+.5)/16.;
    float R=.85, rad=min(R/(-p.z*uTan.y*2.),.16), s=0.; vec2 as=vec2(uTan.y/uTan.x,1.);
    for(int i=0;i<N;i++){ float k=(float(i)+off)/float(N), a=ph+float(i)*2.4; vec3 v=at(vUv+vec2(cos(a),sin(a))*as*rad*k)-p; float d=dot(v,v); s+=max(0.,dot(v,n)-.012+p.z*.0016)/(d+.03)*max(0.,1.-d/(R*R)); }
    float ao=clamp(1.-s*.95/float(N),0.,1.); gl_FragColor=vec4(mix(ao,1.,smoothstep(25.,45.,-p.z))); }`, { tDepth: null, uNF: V2(), uPx: V2(), uTan: V2(), uF: 0 }, { N: n });
const SMOOTH = pass('uniform sampler2D t; uniform vec2 uPx; void main(){ gl_FragColor=vec4((texture2D(t,vUv+uPx*vec2(-1.5,-1.5)).r+texture2D(t,vUv+uPx*vec2(.5,-1.5)).r+texture2D(t,vUv+uPx*vec2(-1.5,.5)).r+texture2D(t,vUv+uPx*.5).r)*.25); }', { t: null, uPx: V2() });

// Blends every picture with the ones before it. Removes jagged edges, flicker and noise.
const BLEND = ao => pass(`uniform sampler2D tCur,tHist,tDepth,tAO; uniform mat4 uInv,uPrev; uniform vec2 uPx,uAPx,uJit; uniform float uCut;
  vec3 tm(vec3 c){ c=min(max(c,vec3(0.)),vec3(50.)); return c/(1.+max(c.r,max(c.g,c.b))); }
  vec3 un(vec3 c){ return c/max(.015,1.-max(c.r,max(c.g,c.b))); }
  vec3 S(vec2 o){ return tm(texture2D(tCur,vUv-uJit+o*uPx).rgb); }
  void main(){ vec2 u=vUv-uJit; vec3 c=S(vec2(0.)),a=S(vec2(1.,0.)),b=S(vec2(-1.,0.)),d=S(vec2(0.,1.)),e=S(vec2(0.,-1.)),f=S(vec2(1.,1.)),g=S(vec2(-1.,1.)),h=S(vec2(1.,-1.)),i=S(vec2(-1.,-1.));
    vec3 m=(a+b+c+d+e+f+g+h+i)/9., q=sqrt(max((a*a+b*b+c*c+d*d+e*e+f*f+g*g+h*h+i*i)/9.-m*m,vec3(0.)))*1.25+.002;
    c=mix(c,(a+b+d+e)*.25,.22); float z=texture2D(tDepth,u).r; z=min(z,min(min(texture2D(tDepth,u+uPx).r,texture2D(tDepth,u-uPx).r),min(texture2D(tDepth,u+vec2(uPx.x,-uPx.y)).r,texture2D(tDepth,u+vec2(-uPx.x,uPx.y)).r)));
    vec4 w=uInv*vec4(vUv*2.-1.,z*2.-1.,1.); w=uPrev*vec4(w.xyz/w.w,1.); vec2 p=w.xy/w.w*.5+.5;
    float sh=1.;
    #ifdef USE_AO
      sh=texture2D(tAO,u+uAPx*.5).r; sh=mix(sh,1.,smoothstep(.45,.8,max(c.r,max(c.g,c.b)))); c*=sh; m*=sh; q*=sh;
    #endif
    vec3 o=tm(texture2D(tHist,p).rgb); o=clamp(o,m-q,m+q); float k=mix(.1,.22,smoothstep(0.,.03,length(p-vUv))); if(uCut>.5||w.w<=0.||p.x<0.||p.y<0.||p.x>1.||p.y>1.) k=1.;
    gl_FragColor=vec4(un(mix(o,c,k)),1.); }`, { tCur: null, tHist: null, tDepth: null, tAO: null, uInv: M4(), uPrev: M4(), uPx: V2(), uAPx: V2(), uJit: V2(), uCut: 1 }, ao ? { USE_AO: '' } : {});
// glow: shrink step by step, then grow again
const DOWN = pass(`uniform sampler2D t; uniform vec2 uPx; uniform float uCutoff; void main(){ vec3 c=texture2D(t,vUv).rgb*4.; c+=texture2D(t,vUv+uPx).rgb+texture2D(t,vUv-uPx).rgb+texture2D(t,vUv+vec2(uPx.x,-uPx.y)).rgb+texture2D(t,vUv+vec2(-uPx.x,uPx.y)).rgb; c/=8.; if(uCutoff>0.){ float l=max(c.r,max(c.g,c.b)); c=min(c,vec3(24.))*smoothstep(uCutoff*.6,uCutoff*1.7,l); } gl_FragColor=vec4(c,1.); }`, { t: null, uPx: V2(), uCutoff: 0 });
const UP = pass(`uniform sampler2D t,t2; uniform vec2 uPx; void main(){ vec3 c=texture2D(t,vUv+vec2(uPx.x*2.,0.)).rgb+texture2D(t,vUv-vec2(uPx.x*2.,0.)).rgb+texture2D(t,vUv+vec2(0.,uPx.y*2.)).rgb+texture2D(t,vUv-vec2(0.,uPx.y*2.)).rgb; c+=2.*(texture2D(t,vUv+uPx).rgb+texture2D(t,vUv-uPx).rgb+texture2D(t,vUv+vec2(uPx.x,-uPx.y)).rgb+texture2D(t,vUv+vec2(-uPx.x,uPx.y)).rgb); gl_FragColor=vec4(c/12.*.95+texture2D(t2,vUv).rgb,1.); }`, { t: null, t2: null, uPx: V2() });

const FINAL = dof => pass(`uniform sampler2D tDiffuse,tBloom,tSoft; uniform float uBlur,uCA,uHurt,uTime,uGray,uGlow,uAsp,uVig; uniform vec2 uCenter,uSPx; uniform vec4 uWv[3]; ${VIEWZ}
  vec3 aces(vec3 v){ const mat3 a=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777), b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);
    v=a*v; vec3 n=v*(v+.0245786)-.000090537, d=v*(.983729*v+.432951)+.238081; return clamp(b*(n/d),0.,1.); }
  void main(){
    // the air bends where a shock wave runs (w > 0), and around something heavy (radius below 0)
    vec2 U=vUv; for(int i=0;i<3;i++){ vec4 w=uWv[i]; if(w.w==0.) continue; vec2 e=(vUv-w.xy)*vec2(uAsp,1.); float l=length(e)+1e-4; vec2 n=e/l/vec2(uAsp,1.);
      if(w.z>0.){ float k=(l-w.z)/(w.z*.2+.012); U+=n*k*exp(-k*k)*w.w*2.; } else { float R=-w.z; U-=n*w.w*R*R/(l+R*.3)*smoothstep(R*5.,R*1.2,l); } }
    vec2 d=U-uCenter; float r=dot(d,d); vec3 c;
    if(uBlur>.002){ c=vec3(0.); for(int i=0;i<8;i++){ float k=1.-uBlur*.12*float(i)/7.*smoothstep(.0,.16,r); c+=texture2D(tDiffuse,uCenter+d*k).rgb; } c/=8.; } else c=texture2D(tDiffuse,U).rgb;
    if(uCA>.002){ vec2 o=d*r*uCA*.04; c.r=mix(c.r,texture2D(tDiffuse,U-o).r,.9); c.b=mix(c.b,texture2D(tDiffuse,U+o).b,.9); }
    #ifdef USE_DOF
      float z=vz(vUv), far=smoothstep(16.,60.,z); if(far>.01){ vec2 s=uSPx*(.45+far*.55); vec3 b=texture2D(tSoft,vUv+s).rgb+texture2D(tSoft,vUv-s).rgb+texture2D(tSoft,vUv+vec2(s.x,-s.y)).rgb+texture2D(tSoft,vUv+vec2(-s.x,s.y)).rgb; c=mix(c,b*.25,min(1.,far*1.5)); }
    #endif
    c+=texture2D(tBloom,U).rgb*uGlow;
    c=min(max(c,vec3(0.)),vec3(60.))*1.26; c=aces(c);
    float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,1.08-uGray*.85); c=mix(c*vec3(.95,1.,1.06),c*vec3(1.05,1.,.95),smoothstep(.1,.75,l)); c=mix(c,c*c*(3.-2.*c),.12);
    vec2 q=vUv-.5; float v=dot(q,q); c*=1.-v*uVig; c=mix(c,c*vec3(1.2,.35,.3),uHurt*smoothstep(.12,.5,v));
    c=pow(c,vec3(1./2.2)); c+=(fract(sin(dot(vUv*vec2(912.1,731.7)+fract(uTime),vec2(12.9898,78.233)))*43758.5453)-.5)*.011;
    gl_FragColor=vec4(c,1.); }`, { tDiffuse: null, tBloom: null, tSoft: null, tDepth: null, uNF: V2(), uBlur: 0, uCA: 0, uHurt: 0, uTime: 0, uGray: 0, uGlow: .3, uAsp: 1, uVig: .5, uWv: [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()], uCenter: V2(.5, .5), uSPx: V2() }, dof ? { USE_DOF: '' } : {});

const R = G.render = { punch: 0, ca: 0, hurt: 0, trauma: 0, gray: 0, cine: 0, mono: 0, fov: 62, level: 'high', L: LEVELS.high, cut: true, n: 0, now: 0, fixed: null };
// the shape of the picture: the window, or a fixed size for the demo video (demo.js)
R.aspect = () => R.fixed ? R.fixed.w / R.fixed.h : innerWidth / innerHeight;
R.init = canvas => {
  const r = R.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
  R.scene = new THREE.Scene(); R.camera = new THREE.PerspectiveCamera(62, 1, .1, 400); R.camera.position.set(0, 6, 18);
  R.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); R.quad.frustumCulled = false; R.qs = new THREE.Scene(); R.qs.add(R.quad); R.qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const q = G.save.set.quality; R.pickLevel(q === 'auto' ? R.guess() : q); addEventListener('resize', R.resize); addEventListener('orientationchange', () => setTimeout(R.resize, 250));
};
// A first guess from the name of the graphics chip. What the last visit found out counts more.
R.guess = () => { if (LEVELS[G.save.autoQ]) return G.save.autoQ; if (G.mobile) return 'medium'; let s = ''; try { const c = R.r.getContext(), e = c.getExtension('WEBGL_debug_renderer_info'); s = e ? c.getParameter(e.UNMASKED_RENDERER_WEBGL) : ''; } catch { /* hidden by the browser */ } return /Intel|Radeon\S* (\d{3}M|Graphics|Vega)|SwiftShader|llvmpipe/i.test(s) ? 'medium' : 'high'; };
R.pickLevel = n => { R.level = n; R.L = (G.mobile ? PHONE : LEVELS)[n]; R.scale = 1; R.build(); G.arena?.applyLevel?.(); };
const target = (depth, type = THREE.HalfFloatType) => { const t = new THREE.WebGLRenderTarget(4, 4, { type, depthBuffer: !!depth, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); if (depth) t.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType); return t; };
R.build = () => {
  const L = R.L; if (R.t) { for (const t of [R.t.scene, R.t.ao, R.t.ao2, ...R.t.hist, R.t.soft, ...R.t.down, ...R.t.up]) if (t) { t.depthTexture?.dispose(); t.dispose(); } for (const m of [R.ao, R.blend, R.final]) m?.dispose(); }
  R.t = { scene: target(1), ao: L.ao ? target(0, THREE.UnsignedByteType) : null, ao2: L.ao ? target(0, THREE.UnsignedByteType) : null, hist: [target(), target()], soft: target(), down: Array.from({ length: L.bloom }, () => target()), up: Array.from({ length: L.bloom - 1 }, () => target()) };
  R.ao = L.ao ? AO(L.ao) : null; R.blend = BLEND(L.ao); R.final = FINAL(L.dof); R.resize();
};
R.resize = () => {
  const w = R.fixed?.w ?? innerWidth, h = R.fixed?.h ?? innerHeight, L = R.L, pr = R.fixed ? 1 : Math.min(devicePixelRatio || 1, L.out), W = Math.max(2, Math.round(w * pr)), H = Math.max(2, Math.round(h * pr)), k = L.s * R.scale, sz = (t, q) => t.setSize(Math.max(2, Math.round(W * q)), Math.max(2, Math.round(H * q)));
  R.r.setPixelRatio(pr); R.r.setSize(w, h, false); R.camera.aspect = w / h; R.camera.updateProjectionMatrix(); if (!R.t) return;
  sz(R.t.scene, k); if (R.t.ao) { sz(R.t.ao, k / 2); sz(R.t.ao2, k / 2); } R.t.hist.forEach(t => sz(t, 1)); sz(R.t.soft, .5); R.t.down.forEach((t, i) => sz(t, .25 / 2 ** i)); R.t.up.forEach((t, i) => sz(t, .25 / 2 ** i)); R.cut = true;
};

const draw = (m, t) => { R.quad.material = m; R.r.setRenderTarget(t); R.r.render(R.qs, R.qc); }, px = (v, t) => v.set(1 / t.width, 1 / t.height), vp = M4(), prevVP = M4(), jx = [0, -.25, .25, -.375, .125, -.125, .375, -.4375], jy = [-.1667, .1667, -.3889, -.0556, .2778, -.2778, .0556, .3889], lastPos = V();
R.paint = () => {
  const c = R.camera, T = R.t, r = R.r, n = R.n++, S = T.scene; if (c.position.distanceToSquared(lastPos) > 16) R.cut = true; lastPos.copy(c.position); c.updateMatrixWorld();
  // the picture moves by less than a pixel every frame, so that the blend sees what lies between the pixels
  const ox = jx[n % 8], oy = jy[n % 8], P = c.projectionMatrix.elements, p8 = P[8], p9 = P[9]; vp.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); P[8] += ox * 2 / S.width; P[9] += oy * 2 / S.height; c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
  r.setRenderTarget(S); r.render(R.scene, c); P[8] = p8; P[9] = p9; c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
  const depth = S.depthTexture, nf = u => { u.tDepth.value = depth; u.uNF?.value.set(c.near, c.far); };
  if (T.ao) { const u = R.ao.uniforms; nf(u); px(u.uPx.value, T.ao); u.uTan.value.set(1 / P[0], 1 / P[5]); u.uF.value = n % 16; draw(R.ao, T.ao); SMOOTH.uniforms.t.value = T.ao.texture; px(SMOOTH.uniforms.uPx.value, T.ao); draw(SMOOTH, T.ao2); }
  const cur = T.hist[n & 1], old = T.hist[n & 1 ^ 1], b = R.blend.uniforms; nf(b); b.tCur.value = S.texture; b.tHist.value = old.texture; b.tAO.value = T.ao2?.texture || null; if (T.ao) px(b.uAPx.value, T.ao); px(b.uPx.value, S); b.uJit.value.set(ox / S.width, oy / S.height); b.uInv.value.copy(vp).invert(); b.uPrev.value.copy(prevVP); b.uCut.value = R.cut ? 1 : 0; R.cut = false; prevVP.copy(vp); draw(R.blend, cur);
  const d = DOWN.uniforms, u = UP.uniforms; let from = cur; for (const [i, t] of [T.soft, ...T.down].entries()) { d.t.value = from.texture; px(d.uPx.value, from); d.uCutoff.value = i === 1 ? .95 : 0; draw(DOWN, t); from = t; }
  for (let i = T.up.length - 1; i >= 0; i--) { u.t.value = from.texture; u.t2.value = T.down[i].texture; px(u.uPx.value, from); u.uPx.value.multiplyScalar(.5); draw(UP, T.up[i]); from = T.up[i]; }
  const f = R.final.uniforms; nf(f); f.tDiffuse.value = cur.texture; f.tBloom.value = from.texture; f.tSoft.value = T.soft.texture; px(f.uSPx.value, T.soft); f.uGlow.value = 1 / T.down.length * .62; draw(R.final, null);
};

// Without a graphics card (SwiftShader) the browser builds every shader the first time it draws, and the first frame
// can freeze the page for many seconds. So before the game starts, draw each new material on its own and give the page
// a breath whenever a step took long. With a graphics card this is quick.
R.warm = async pause => {
  const r = R.r, gl = r.getContext(), list = [], seen = new Set(); R.scene.traverseVisible(o => { if (o.isMesh || o.isPoints || o.isLine || o.isSprite) list.push(o); }); for (const o of list) o.visible = false;
  // drawing only queues the work: wait until the graphics side has done it, without holding the page
  // when the browser shares the graphics card with other busy pages, a fence may never report back: after the first one that
  // stays silent for 3 s, just give the page a breath after each step
  let trust = true;
  const settle = async () => { const f = trust && gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); if (!f) return pause(); const end = performance.now() + 3000; do await pause(); while (gl.getSyncParameter(f, gl.SYNC_STATUS) !== gl.SIGNALED && (trust = performance.now() < end)); gl.deleteSync(f); };
  r.setRenderTarget(R.t.scene); R.camera.updateMatrixWorld(); let t = performance.now();
  try {
    for (const o of list) {
      const key = [].concat(o.material).map(m => m?.uuid).join(); if (seen.has(key)) continue; seen.add(key);
      o.visible = true; r.render(R.scene, R.camera); o.visible = false; await settle();
    }
  } finally { for (const o of list) o.visible = true; r.setRenderTarget(null); }
  R.paint(); await settle();                                  // and the passes that make the final picture
};

// ---------- camera shake and impact feel ----------
R.shake = (n, p) => { if (p && G.focus) n *= clamp(1.25 - p.distanceTo(G.focus) / 22); R.trauma = Math.min(1, R.trauma + n); };
R.hit = (n, p) => { if (p && G.focus) n *= clamp(1.25 - p.distanceTo(G.focus) / 12); if (n <= 0) return; R.punch = Math.max(R.punch, n); R.ca = Math.max(R.ca, n * 1.4); };

const up = V(), right = V();
let slow = 0, good = 0, n = 0, sum = 0;
R.frame = dt => {
  R.dtw = dt; R.now += dt;
  const c = R.camera; R.trauma = Math.max(0, R.trauma - dt * 1.7); R.punch *= Math.exp(-dt * 9); R.ca *= Math.exp(-dt * 6); R.hurt *= Math.exp(-dt * 2.2); R.gray = lerp(R.gray, R.cine > .3 ? R.mono : G.me?.dead ? .75 : 0, 1 - Math.exp(-dt * (R.cine > .3 ? 7 : 3)));
  if (G.save.set.shake && R.trauma > .01) {
    const t = R.now, s = R.trauma * R.trauma; right.set(1, 0, 0).applyQuaternion(c.quaternion); up.set(0, 1, 0).applyQuaternion(c.quaternion);
    c.position.addScaledVector(right, Math.sin(t * 61) * s * .28).addScaledVector(up, Math.sin(t * 53 + 2) * s * .28); c.rotateZ(Math.sin(t * 47 + 1) * s * .045);
  }
  const f = R.fov - R.punch * 7; if (Math.abs(c.fov - f) > .02) { c.fov = f; c.updateProjectionMatrix(); }
  const u = R.final.uniforms, low = G.me && !G.me.dead && G.playing ? clamp(1 - G.me.hp / (G.me.maxHp * .3)) * (.45 + Math.sin(G.time * 5) * .12) : 0;
  u.uBlur.value = R.punch; u.uCA.value = R.ca + R.hurt * .5; u.uHurt.value = Math.max(R.hurt * .8, low); u.uTime.value = G.time; u.uGray.value = R.gray; u.uAsp.value = c.aspect; u.uVig.value = .5 + R.cine * .55; bend(c, u.uWv.value); R.paint();
};
// a new shot of the demo starts clean: no shake, flashes, bent air or blend with the frame before
R.calm = () => { R.trauma = R.punch = R.ca = R.hurt = R.gray = R.cine = R.mono = 0; R.n = 0; R.now = 0; R.cut = true; waves.length = 0; };
// ---------- bent air ----------
// a ring that runs outwards from p (size: radius in metres), or with lens: something heavy that pulls the picture towards itself
const waves = [], wq = V(), wr = V();
R.warp = (p, size, life = .55, str = 1, lens = false) => { if (G.save.set.shake === false && !lens) str *= .5; const w = waves.length < 3 ? (waves.push({}), waves.at(-1)) : waves.reduce((x, y) => y.t / y.life > x.t / x.life ? y : x); Object.assign(w, { p: p.clone ? p.clone() : V(p.x, p.y, p.z), size, life, str, lens, t: 0 }); return w; };
const bend = (c, out) => {
  const dt = Math.min(.05, R.dtw || .016); for (let i = 0; i < 3; i++) { const w = waves[i], o = out[i]; o.set(0, 0, 0, 0); if (!w) continue; w.t += dt; const k = w.t / w.life; if (k >= 1) { waves.splice(i, 1); i--; continue; }
    wq.copy(w.p).project(c); if (wq.z > 1 || Math.abs(wq.x) > 2.5 || Math.abs(wq.y) > 2.5) continue; wr.setFromMatrixColumn(c.matrixWorld, 0).multiplyScalar(w.lens ? w.size : w.size * (.15 + .85 * (1 - (1 - k) ** 2))).add(w.p).project(c); const r = Math.abs(wr.x - wq.x) * .5 * c.aspect;
    o.set(wq.x * .5 + .5, wq.y * .5 + .5, w.lens ? -Math.min(.25, r) : Math.min(1.2, r), w.lens ? w.str * .5 * Math.min(1, k * 6, (1 - k) * 6) : w.str * .022 * (1 - k) ** 1.5); }
  for (let i = 0; i < 3; i++) if (!waves[i]) out[i].set(0, 0, 0, 0);
};
// Keeps the game smooth: lowers the resolution first, then the level.
R.govern = dt => {
  if (document.hidden || dt > .2) return; sum += dt; if (++n < 60) return; const fps = n / sum; n = sum = 0; if (G.save.set.quality !== 'auto') return;
  if (fps < 46) { good = 0; if (++slow > 1) { slow = 0; if (R.scale > .8) { R.scale -= .12; R.resize(); } else if (R.level !== 'low') { R.pickLevel(R.level === 'high' ? 'medium' : 'low'); G.save.autoQ = R.level; G.store(); } } } else { slow = 0; if (fps > 57 && R.scale < 1 && ++good > 12) { good = 0; R.scale = Math.min(1, R.scale + .12); R.resize(); } }
};

// Small pictures of real 3D objects for the shop: a canvas with a copy of one frame, no image files or addresses.
R.snap = (obj, w = 220, h = 110, light = 1) => {
  const sc = new THREE.Scene(), box = new THREE.Box3().setFromObject(obj), c = box.getCenter(V()), s = box.getSize(V()), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 50);
  const k = Math.max(s.x / w, s.y / h) * .56; cam.left = -w * k; cam.right = w * k; cam.top = h * k; cam.bottom = -h * k; cam.position.set(c.x, c.y, c.z + 10); cam.updateProjectionMatrix();
  sc.environment = R.scene.environment; const a = new THREE.DirectionalLight(0xffffff, 4 * light), b = new THREE.DirectionalLight(0xff9a50, 3 * light * light); a.position.set(-2, 4, 5); b.position.set(4, -2, 2); sc.add(obj, a, b, new THREE.AmbientLight(0x8fa5c8, 1.6 * light));
  const pr = R.r.getPixelRatio(); R.r.setPixelRatio(1); R.r.setSize(w, h, false); R.r.setRenderTarget(null); R.r.setClearColor(0, 0); R.r.clear(); R.r.render(sc, cam); const pic = document.createElement('canvas'); pic.width = w; pic.height = h; pic.getContext('2d').drawImage(R.r.domElement, 0, 0); R.r.setPixelRatio(pr); R.resize(); return pic;
};
