// Renderer, camera, quality levels and the final image pass.
import * as THREE from '../lib/three.js';
import { G, V, clamp, lerp } from './core.js';

export const LEVELS = {
  low: { pr: .8, shadow: 1024, bloom: 0, msaa: 0, parts: .45, crowd: 260 },
  medium: { pr: 1, shadow: 1536, bloom: 1, msaa: 2, parts: .75, crowd: 520 },
  high: { pr: 1.6, shadow: 2048, bloom: 1, msaa: 4, parts: 1, crowd: 900 },
};
const PHONE = {
  low: { pr: 1, shadow: 1024, bloom: 0, msaa: 0, parts: .35, crowd: 160 },
  medium: { pr: 1.35, shadow: 1024, bloom: 1, msaa: 0, parts: .55, crowd: 260 },
  high: { pr: 1.9, shadow: 2048, bloom: 1, msaa: 2, parts: .8, crowd: 420 },
};

const FINAL = {
  uniforms: { tDiffuse: { value: null }, uBlur: { value: 0 }, uCA: { value: 0 }, uHurt: { value: 0 }, uTime: { value: 0 }, uCenter: { value: new THREE.Vector2(.5, .5) }, uGray: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uBlur,uCA,uHurt,uTime,uGray; uniform vec2 uCenter; varying vec2 vUv;
  vec3 aces(vec3 v){ const mat3 a=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777), b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);
    v=a*v; vec3 n=v*(v+.0245786)-.000090537, d=v*(.983729*v+.432951)+.238081; return clamp(b*(n/d),0.,1.); }
  void main(){
    vec2 d=vUv-uCenter; float r=dot(d,d); vec3 c;
    if(uBlur>.002){ c=vec3(0.); for(int i=0;i<8;i++){ float k=1.-uBlur*.14*float(i)/7.*smoothstep(.0,.16,r); c+=texture2D(tDiffuse,uCenter+d*k).rgb; } c/=8.; } else c=texture2D(tDiffuse,vUv).rgb;
    if(uCA>.002){ vec2 o=d*r*uCA*.09; c.r=mix(c.r,texture2D(tDiffuse,vUv-o).r,.9); c.b=mix(c.b,texture2D(tDiffuse,vUv+o).b,.9); }
    c=min(max(c,vec3(0.)),vec3(60.))*1.12; c=aces(c);
    float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,1.1-uGray*.85); c=mix(c*vec3(.94,1.,1.07),c*vec3(1.05,1.,.94),smoothstep(.1,.75,l));
    vec2 q=vUv-.5; float v=dot(q,q); c*=1.-v*.55; c=mix(c,c*vec3(1.2,.35,.3),uHurt*smoothstep(.12,.5,v));
    c=pow(c,vec3(1./2.2)); c+=(fract(sin(dot(vUv*vec2(912.1,731.7)+fract(uTime),vec2(12.9898,78.233)))*43758.5453)-.5)*.018;
    gl_FragColor=vec4(c,1.); }`,
};

const R = G.render = { punch: 0, ca: 0, hurt: 0, trauma: 0, gray: 0, fov: 62, level: 'high', L: LEVELS.high };
R.init = canvas => {
  const r = R.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
  R.scene = new THREE.Scene(); R.camera = new THREE.PerspectiveCamera(62, 1, .12, 400); R.camera.position.set(0, 6, 18);
  const q = G.save.set.quality; R.pickLevel(q === 'auto' ? R.guess() : q); addEventListener('resize', R.resize); addEventListener('orientationchange', () => setTimeout(R.resize, 250));
};
// A first guess from the name of the graphics chip. What the last visit found out counts more.
R.guess = () => { if (LEVELS[G.save.autoL]) return G.save.autoL; if (G.mobile) return 'medium'; let s = ''; try { const c = R.r.getContext(), e = c.getExtension('WEBGL_debug_renderer_info'); s = e ? c.getParameter(e.UNMASKED_RENDERER_WEBGL) : ''; } catch { /* hidden by the browser */ } return /Intel|Radeon\S* (\d{3}M|Graphics|Vega)|SwiftShader|llvmpipe/i.test(s) ? 'medium' : 'high'; };
R.pickLevel = n => { R.level = n; R.L = (G.mobile ? PHONE : LEVELS)[n]; R.scale = 1; R.build(); G.arena?.applyLevel?.(); };
R.build = () => {
  const L = R.L; R.comp?.dispose(); R.comp = null;
  if (L.bloom) {
    const t = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: L.msaa }); R.comp = new THREE.EffectComposer(R.r, t);
    R.comp.addPass(new THREE.RenderPass(R.scene, R.camera)); R.bloom = new THREE.UnrealBloomPass(new THREE.Vector2(4, 4), .42, .55, .95); { const m = R.bloom.materialHighPassFilter || R.bloom._materialHighPassFilter; if (m) m.fragmentShader = m.fragmentShader.replace(/vec4 texel = texture2D\( tDiffuse, vUv \);/, 'vec4 texel = min(max(texture2D(tDiffuse, vUv), vec4(0.)), vec4(40.));'); } R.comp.addPass(R.bloom); R.final = new THREE.ShaderPass(FINAL); R.comp.addPass(R.final);
  }
  R.resize();
};
R.resize = () => {
  const w = innerWidth, h = innerHeight, pr = Math.min(devicePixelRatio || 1, R.L.pr) * R.scale; R.r.setPixelRatio(pr); R.r.setSize(w, h, false);
  R.camera.aspect = w / h; R.camera.updateProjectionMatrix(); if (R.comp) { R.comp.setPixelRatio(pr); R.comp.setSize(w, h); R.bloom.setSize(w * pr / 2, h * pr / 2); }
};

// ---------- camera shake and impact feel ----------
R.shake = (n, p) => { if (p && G.focus) n *= clamp(1.25 - p.distanceTo(G.focus) / 22); R.trauma = Math.min(1, R.trauma + n); };
R.hit = (n, p) => { if (p && G.focus) n *= clamp(1.25 - p.distanceTo(G.focus) / 12); if (n <= 0) return; R.punch = Math.max(R.punch, n); R.ca = Math.max(R.ca, n * 1.4); };

const up = V(), right = V();
let slow = 0, good = 0, n = 0, sum = 0;
R.frame = dt => {
  const c = R.camera; R.trauma = Math.max(0, R.trauma - dt * 1.7); R.punch *= Math.exp(-dt * 9); R.ca *= Math.exp(-dt * 6); R.hurt *= Math.exp(-dt * 2.2); R.gray = lerp(R.gray, G.me?.dead ? .75 : 0, 1 - Math.exp(-dt * 3));
  if (G.save.set.shake && R.trauma > .01) {
    const t = performance.now() / 1000, s = R.trauma * R.trauma; right.set(1, 0, 0).applyQuaternion(c.quaternion); up.set(0, 1, 0).applyQuaternion(c.quaternion);
    c.position.addScaledVector(right, Math.sin(t * 61) * s * .28).addScaledVector(up, Math.sin(t * 53 + 2) * s * .28); c.rotateZ(Math.sin(t * 47 + 1) * s * .045);
  }
  const f = R.fov - R.punch * 7; if (Math.abs(c.fov - f) > .02) { c.fov = f; c.updateProjectionMatrix(); }
  if (R.comp) {
    const u = R.final.uniforms, low = G.me && !G.me.dead && G.playing ? clamp(1 - G.me.hp / (G.me.maxHp * .3)) * (.45 + Math.sin(G.time * 5) * .12) : 0;
    u.uBlur.value = R.punch; u.uCA.value = R.ca + R.hurt * .5; u.uHurt.value = Math.max(R.hurt * .8, low); u.uTime.value = G.time; u.uGray.value = R.gray; R.comp.render(dt);
  } else R.r.render(R.scene, c);
};
// Keeps the game smooth: lowers the resolution first, then the level.
R.govern = dt => {
  if (document.hidden || dt > .2) return; sum += dt; if (++n < 60) return; const fps = n / sum; n = sum = 0; if (G.save.set.quality !== 'auto') return;
  if (fps < 46) { good = 0; if (++slow > 1) { slow = 0; if (R.scale > .72) { R.scale -= .14; R.resize(); } else if (R.level !== 'low') { R.pickLevel(R.level === 'high' ? 'medium' : 'low'); G.save.autoL = R.level; G.store(); } } } else { slow = 0; if (fps > 57 && R.scale < 1 && ++good > 12) { good = 0; R.scale = Math.min(1, R.scale + .14); R.resize(); } }
};

// Small pictures of real 3D objects for the shop.
R.snap = (obj, w = 220, h = 110) => {
  const sc = new THREE.Scene(), box = new THREE.Box3().setFromObject(obj), c = box.getCenter(V()), s = box.getSize(V()), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 50);
  const k = Math.max(s.x / w, s.y / h) * .56; cam.left = -w * k; cam.right = w * k; cam.top = h * k; cam.bottom = -h * k; cam.position.set(c.x, c.y, c.z + 10); cam.updateProjectionMatrix();
  sc.environment = R.scene.environment; const a = new THREE.DirectionalLight(0xffffff, 4), b = new THREE.DirectionalLight(0xff9a50, 3); a.position.set(-2, 4, 5); b.position.set(4, -2, 2); sc.add(obj, a, b, new THREE.AmbientLight(0x8fa5c8, 1.6));
  const pr = R.r.getPixelRatio(); R.r.setPixelRatio(1); R.r.setSize(w, h, false); R.r.setClearColor(0, 0); R.r.clear(); R.r.render(sc, cam); const url = R.r.domElement.toDataURL(); R.r.setPixelRatio(pr); R.resize(); return url;
};
