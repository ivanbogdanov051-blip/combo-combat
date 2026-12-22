// Keyboard, mouse and touch, and the camera that follows you.
import * as THREE from '../lib/three.js';
import { G, V, clamp, lerp, angDiff, $, rand } from './core.js';
import { IU } from './env.js';

const P = G.player = { joy: null }, held = {}, latch = {}, a = V(), look = V(0, 2, 0), cam = G.cam = { yaw: 0, pitch: .16, dist: 3.5, d: 3.5, fp: 0, y: 0, side: 0 };
const KEYS = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', Space: 'jump', ShiftLeft: 'dodge', ShiftRight: 'dodge', KeyJ: 'L', KeyK: 'H', KeyL: 'K', KeyE: 'K', KeyF: 'block', KeyQ: 'parry', KeyR: 'od', KeyI: 'block', KeyU: 'parry' };
const MOUSE = { 0: 'L', 2: 'H', 1: 'lock', 3: 'block', 4: 'parry' };
const press = (k, on) => { if (on) { held[k] = true; latch[k] = true; } else held[k] = false; }; P.press = press;
P.reset = () => { for (const k in held) held[k] = false; for (const k in latch) latch[k] = false; P.dropTouch?.(); P.joy = null; };
P.ability = i => { if (G.me) { G.me.inp.ab = i; P.abT = G.time; } };
P.lock = () => { if (!G.me || G.me.dead) return; if (G.lock) { G.lock = null; } else { G.lock = G.combat.target(G.me, 22); if (!G.lock) G.ui.toast('Nobody in sight to lock on to'); } G.ui.lockBtn?.(); };
// Third person over the shoulder, or first person through the eyes of the fighter.
P.view = v => { const s = G.save.set; s.view = v || (s.view === 'first' ? 'third' : 'first'); if (s.view === 'third') cam.pitch = clamp(cam.pitch, -.35, 1.1); G.store(); G.ui.viewBtn(); };
const lim = p => G.save.set.view === 'first' ? clamp(p, -1.15, 1.2) : clamp(p, -.35, 1.1);
// where the body should look while it is free to move: along the camera in a fight, otherwise where it runs to
P.facing = f => { if (f !== G.me || !G.playing) return null; if (mir > 0 && G.ui.fitting()) return P.turned(); if (G.save.set.view === 'first') return cam.yaw; if (G.lock) return Math.atan2(G.lock.pos.x - f.pos.x, G.lock.pos.z - f.pos.z); let d = 1e9; for (const q of G.fighters.values()) if (q !== f && !q.dead) d = Math.min(d, q.pos.distanceTo(f.pos)); P.near = d < (P.near ? 12 : 9); return P.near ? cam.yaw : null; };
const locked = () => document.pointerLockElement === $('view'), free = () => P.noLock && G.playing && !G.ui.open && !G.ui.saying && !G.mobile, typing = () => /INPUT|SELECT/.test(document.activeElement?.tagName);
// The mouse is caught on a click of the player. If that is refused, the mouse turns the camera as it moves and keeps
// turning at the left and right edges. A page that may never catch it (a sandbox without allow-pointer-lock: SecurityError)
// is not asked again; after any other refusal (too soon after Escape, no click) the next click tries again.
const refused = e => { P.noLock = true; if (e?.name === 'SecurityError') P.never = true; };
P.grab = () => { if (!G.mobile && G.playing && !G.ui.open && !G.demo && !P.never) { try { $('view').requestPointerLock()?.catch?.(refused); } catch (e) { refused(e); } } };

P.bind = () => {
  const c = $('view');
  addEventListener('keydown', e => {
    if (typing()) return; if (G.ui.open === 'emotes') { e.preventDefault(); if (!e.repeat) G.ui.emoKey(e.code); return; } if (!G.playing) { if (e.code === 'Enter' && !G.ui.open) G.game.play(); return; } if (e.code === 'Tab' || e.code === 'Space') e.preventDefault(); if (e.repeat) return;
    if (e.code === 'Enter' && !G.ui.open) { e.preventDefault(); G.ui.say(true); return; } if (e.code === 'KeyB' || e.code === 'KeyN') return G.ui.toggle('shop'); if (e.code === 'Escape' || e.code === 'KeyP') { if (G.ui.open) { G.ui.close(); P.grab(); } else G.ui.toggle('menu'); return; } if (G.ui.open && !e.code.startsWith('Key')) return;
    if (/^Digit[12345]$/.test(e.code)) P.ability(+e.code[5] - 1); else if (e.code === 'KeyC') P.lock(); else if (e.code === 'KeyV') P.view(); else if (e.code === 'KeyT' && !G.ui.open) G.ui.emotes(true); else if (e.code === 'Tab') $('board').classList.add('big'); else if (KEYS[e.code]) press(KEYS[e.code], true);
  });
  addEventListener('keyup', e => { if (KEYS[e.code]) press(KEYS[e.code], false); if (e.code === 'Tab') $('board').classList.remove('big'); });
  addEventListener('blur', P.reset); c.addEventListener('contextmenu', e => e.preventDefault());
  c.addEventListener('mousedown', e => { if (G.mobile || !G.playing) return; if (G.ui.saying) G.ui.say(false); if (G.ui.open) { G.ui.close(); P.grab(); return; } if (!locked()) { P.grab(); if (document.pointerLockElement !== undefined && !P.noLock) return; } e.preventDefault(); const k = MOUSE[e.button]; k === 'lock' ? P.lock() : k && press(k, true); });
  addEventListener('mouseup', e => { const k = MOUSE[e.button]; if (k && k !== 'lock') press(k, false); });
  addEventListener('mousemove', e => { P.mx = e.clientX; if (!locked() && !free()) return; const s = .0023 * G.save.set.sens; cam.yaw -= clamp(e.movementX, -250, 250) * s; cam.pitch = lim(cam.pitch + clamp(e.movementY, -250, 250) * s); P.lookT = G.time; });
  document.addEventListener('pointerlockchange', () => { if (locked()) P.noLock = false; else { P.reset(); if (G.ui.justSaid()) { if (!IU) G.ui.say(false); } else if (G.playing && !G.ui.open && !G.mobile && document.hasFocus()) G.ui.toggle('menu'); } }); document.addEventListener('pointerlockerror', () => { P.noLock = true; });
  addEventListener('wheel', e => { if (e.ctrlKey) { e.preventDefault(); return; } if (G.playing && !G.ui.open) cam.dist = clamp(cam.dist + Math.sign(e.deltaY) * .4, 2.4, 7); }, { passive: false });
  touch(c);
};

// ---------- touch ----------
// The stick appears under the left thumb. On the right, a touch goes to the nearest button if it lands on or just beside one,
// so a thumb that is a little off still hits. Everywhere else, and when you slide away from a button, the finger turns the camera.
function touch(c) {
  const stick = $('stick'), nub = $('nub'), btns = [...document.querySelectorAll('[data-k]')], fingers = new Map();
  const find = (x, y) => { let best = null, bd = 1e9; for (const b of btns) { const r = b.getBoundingClientRect(); if (!r.width) continue; const d = Math.hypot(x - r.x - r.width / 2, y - r.y - r.height / 2) - r.width / 2; if (d < 16 && d < bd) { bd = d; best = b; } } return best; };
  const drop = id => { const f = fingers.get(id); if (!f) return; fingers.delete(id); if (f.b) { f.b.classList.remove('dn'); if (f.b.dataset.k !== 'lock') press(f.b.dataset.k, false); } };
  P.dropTouch = () => { for (const id of [...fingers.keys()]) drop(id); stick.classList.remove('on'); P.joy = null; };
  c.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' || !G.playing) return; e.preventDefault(); if (document.activeElement !== document.body) document.activeElement?.blur?.(); if (G.ui.saying) { G.ui.say(false); return; } if (G.ui.open) { G.ui.close(); return; }
    const b = find(e.clientX, e.clientY); if (b) { const k = b.dataset.k; b.classList.add('dn'); fingers.set(e.pointerId, { b, x: e.clientX, y: e.clientY, far: false }); k === 'lock' ? P.lock() : press(k, true); return; }
    if (e.clientX < innerWidth * .45 && !P.joy) { P.joy = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; stick.style.left = e.clientX + 'px'; stick.style.top = e.clientY + 'px'; stick.classList.add('on'); nub.style.transform = ''; } else fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, far: true });
  });
  addEventListener('pointermove', e => {
    if (P.joy?.id === e.pointerId) { let x = e.clientX - P.joy.x, y = e.clientY - P.joy.y; const l = Math.hypot(x, y), m = 46; if (l > m) { if (l > m * 1.7) { P.joy.x += x * (1 - m * 1.7 / l); P.joy.y += y * (1 - m * 1.7 / l); stick.style.left = P.joy.x + 'px'; stick.style.top = P.joy.y + 'px'; } x *= m / l; y *= m / l; } P.joy.dx = x / m; P.joy.dy = y / m; nub.style.transform = `translate(${x}px,${y}px)`; return; }
    const f = fingers.get(e.pointerId); if (!f) return; if (!f.far) { if (Math.hypot(e.clientX - f.x, e.clientY - f.y) < 22) return; f.far = true; f.x = e.clientX; f.y = e.clientY; } const s = .0062 * G.save.set.sens; cam.yaw -= (e.clientX - f.x) * s; cam.pitch = lim(cam.pitch + (e.clientY - f.y) * s * .8); f.x = e.clientX; f.y = e.clientY; P.lookT = G.time;
  }, { passive: true });
  const up = e => { if (P.joy?.id === e.pointerId) { P.joy = null; stick.classList.remove('on'); } drop(e.pointerId); }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
  noZoom();
}

// Phones zoom into the page on a double tap, a pinch or a tap on a text field, and then the game is stuck. This stops all of it.
function noZoom() {
  const stop = e => { if (e.cancelable) e.preventDefault(); }, calm = { passive: false }, ui = t => t.closest?.('.panel,#title,#top,#abils,#od,#left,#emo'); for (const n of ['gesturestart', 'gesturechange', 'gestureend', 'dblclick']) document.addEventListener(n, stop, calm);
  document.addEventListener('touchstart', e => { if (e.touches.length > 1 && !G.playing || G.playing && !ui(e.target)) stop(e); }, calm); document.addEventListener('touchmove', e => { if (e.touches.length > 1 || G.playing && !e.target.closest?.('.panel')) stop(e); }, calm);
  let last = 0; document.addEventListener('touchend', e => { const n = performance.now(), quick = n - last < 400; last = n; if (!quick || e.target.matches?.('input')) return; stop(e); if (ui(e.target)) e.target.closest('button')?.click(); }, calm);
  // if the browser zoomed anyway, ask it to go back
  const vv = window.visualViewport, meta = document.querySelector('meta[name=viewport]'), base = meta.content; let busy = 0; vv?.addEventListener('resize', () => { if (vv.scale > 1.02 && !document.activeElement?.matches('input') && performance.now() - busy > 600) { busy = performance.now(); meta.content = base.replace('maximum-scale=1', 'maximum-scale=1.001'); setTimeout(() => { meta.content = base; scrollTo(0, 0); G.render.resize(); }, 60); } });
}

P.input = () => {                                            // once per frame, before the fighters move
  const f = G.me; if (!f) return; const I = f.inp, on = G.playing && !(G.ui.open && !G.mobile && !locked() && !Object.values(held).some(Boolean)), k = n => on && !!(held[n] || latch[n]); let x = (k('left') ? 1 : 0) - (k('right') ? 1 : 0), z = (k('up') ? 1 : 0) - (k('down') ? 1 : 0); if (P.joy && on) { x = -P.joy.dx; z = -P.joy.dy; const l = Math.hypot(x, z); if (l < .15) x = z = 0; else if (l > .8) { x /= l; z /= l; } } const l = Math.hypot(x, z); if (l > 1) { x /= l; z /= l; }
  const s = Math.sin(cam.yaw), c = Math.cos(cam.yaw); I.x = x * c + z * s; I.z = -x * s + z * c; for (const q of ['L', 'H', 'K', 'block', 'parry', 'jump', 'dodge', 'od']) I[q] = k(q); if (I.ab >= 0 && G.time - (P.abT || 0) > .35) I.ab = -1;
};
P.after = () => { for (const k in latch) latch[k] = false; };

// ---------- camera ----------
// While you try things on, the camera looks at your own fighter, beside the shop panel.
// It stands where there is room, and the fighter turns around for it.
let mir = 0, mirAt = '', mirDir = 0, mirD = 3; const mq = new THREE.Quaternion(), mp = V(), mt = V(), mm = new THREE.Matrix4();
const room = (f, an, want) => { for (let s = .6; s <= want + .3; s += .2) { const x = f.pos.x + Math.sin(an) * s, z = f.pos.z + Math.cos(an) * s; if (Math.hypot(x, z) > 30.8 || G.arena.cols.some(q => q.h > f.pos.y + .6 && Math.hypot(x - q.x, z - q.z) < q.r + .35)) return s - .4; } return want; };
P.turned = () => mirDir - (mirAt === 'back' ? 2.7 : mirAt === 'pet' ? -.25 : .35) - Math.sin(G.time * .6) * .4;
const mirror = (dt, c, f, fit, aspect) => {
  if (fit && !mir) { let best = -1; for (const o of [0, .7, -.7, 1.4, -1.4, 2.1, -2.1, 2.8, -2.8]) { const r = room(f, f.yaw + o, 4.6); if (r > best + .2) { best = r; mirDir = f.yaw + o; } if (r >= 4.6) break; } mirD = 3; }
  mir = clamp(mir + (fit ? dt * 2.5 : -dt * 4)); if (!mir) return; if (fit) { mirAt = fit; if (f.st === 'free') f.yaw = P.turned(); } const head = mirAt === 'hat' || mirAt === 'face', k = mir * mir * (3 - 2 * mir), sx = Math.sin(mirDir), sz = Math.cos(mirDir), want = (head ? 2.7 : mirAt === 'pet' ? 4.2 : 3.8) * (aspect < 1 ? 1.15 : 1); mirD = lerp(mirD, Math.max(1.5, room(f, mirDir, want)), 1 - Math.exp(-dt * 6));
  mt.copy(f.pos); mt.y += head ? 2.05 : mirAt === 'pet' ? 1 : 1.2; mp.set(mt.x + sx * mirD, Math.max(mt.y + .3, G.arena.floor(mt.x + sx * mirD, mt.z + sz * mirD) + .4), mt.z + sz * mirD); mm.lookAt(mp, mt, UP); mq.setFromRotationMatrix(mm); const r = document.getElementById('shop').getBoundingClientRect(), v = Math.tan(c.fov * Math.PI / 360);
  if (r.width) { if (r.width < innerWidth * .8) mq.multiply(q1.setFromAxisAngle(UP, -Math.atan(r.width / innerWidth * v * aspect))); else mq.multiply(q1.setFromAxisAngle(RIGHT, -Math.atan(r.height / innerHeight * v))); }
  c.position.lerp(mp, k); c.quaternion.slerp(mq, k);
};
const UP = V(0, 1, 0), RIGHT = V(1, 0, 0);
const mid2 = V(), eye = V(), third = V(), q1 = new THREE.Quaternion(), ez = new THREE.Euler(0, 0, 0, 'YXZ');
P.camera = dt => {
  const c = G.render.camera, f = G.me; if (!G.playing || !f) { const t = G.time * .07; look.lerp(a.set(0, 1.6, 0), 1 - Math.exp(-dt * 2)); c.position.set(Math.sin(t) * 14.5, 4.2 + Math.sin(t * 1.7) * 1.2, Math.cos(t) * 14.5); c.lookAt(look); G.focus = look; return; }
  if (G.lock && (G.lock.dead || G.lock.gone || G.lock.hid || !G.fighters.has(G.lock.id) || G.lock.pos.distanceTo(f.pos) > 26)) { G.lock = null; G.ui.lockBtn?.(); } const t = G.lock, calm = G.time - (P.lookT || 0), first = G.save.set.view === 'first', foe = f.st === 'atk' && f.tgt && !f.tgt.dead ? f.tgt : null;
  // without pointer lock (some embedded pages forbid it) the mouse turns the camera, and resting it at a side edge keeps turning
  if (free() && P.mx !== undefined) { const e = P.mx / innerWidth, k = e < .04 ? 1 : e > .96 ? -1 : 0; if (k) { cam.yaw += k * dt * 2.2 * G.save.set.sens; P.lookT = G.time; } }
  if (f.dead && G.killer && !G.killer.dead && G.time - f.deadT > 1.2) { G.killer.mid(a); const y = Math.atan2(a.x - f.pos.x, a.z - f.pos.z); cam.yaw += angDiff(cam.yaw, y) * Math.min(1, dt * 1.5); }
  else if (t) { const y = Math.atan2(t.pos.x - f.pos.x, t.pos.z - f.pos.z); if (t.pos.distanceTo(f.pos) > 1) cam.yaw += angDiff(cam.yaw, y) * (1 - Math.exp(-dt * 7)); cam.pitch = lerp(cam.pitch, first ? .12 : .2, 1 - Math.exp(-dt * 2)); }
  else if (foe && (first || calm > .25)) { foe.mid(a); const y = Math.atan2(a.x - f.pos.x, a.z - f.pos.z), d = Math.hypot(a.x - f.pos.x, a.z - f.pos.z), k = first ? calm > .15 ? 9 : 3.5 : G.mobile ? 4 : 2.2; if (d > .6) cam.yaw += angDiff(cam.yaw, y) * (1 - Math.exp(-dt * k)); if (first) cam.pitch = lerp(cam.pitch, clamp(Math.atan2(f.pos.y + 2.05 - a.y - .35, Math.max(1.1, d)), -.75, .7), 1 - Math.exp(-dt * 5)); }
  else if (G.mobile && calm > .5 && !f.dead && P.joy && P.joy.dy < .6) cam.yaw -= P.joy.dx * .8 * (1 - Math.exp(-dt * 1.8));
  const fit = !f.dead && !f.body.rag && G.ui.fitting?.(), aspect = G.render.aspect(), tall = aspect < 1, want1 = first && !f.dead && !f.body.rag && !f.gone && f.st !== 'emo' && !f.sc && f.body.blend < .55 && !fit; cam.fp = clamp(cam.fp + (want1 ? dt * 5 : -dt * 4)); if (first && want1 && !cam.was1) cam.fp = Math.max(cam.fp, .02); cam.was1 = want1; const fp = cam.fp * cam.fp * (3 - 2 * cam.fp);
  const sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
  // over the shoulder
  if (fp < 1) {
    f.mid(a); if (f.body.rag) a.y = Math.max(a.y, f.pos.y + .7); const near = foe || t; let extra = 0; if (near) { near.mid(mid2); const d = mid2.distanceTo(a); if (d < 9) { a.lerp(mid2, .13); extra = d * .12; } } a.y += .5; const k = 1 - Math.exp(-dt * 15); look.x = lerp(look.x, a.x, k); look.z = lerp(look.z, a.z, k); look.y = lerp(look.y, a.y, 1 - Math.exp(-dt * 9)); if (look.distanceTo(a) > 7) look.copy(a);
    cam.side = lerp(cam.side, f.dead || f.body.rag ? 0 : tall ? .28 : .62, 1 - Math.exp(-dt * 5)); const px = look.x - cy * cam.side, pz = look.z + sy * cam.side, want = (cam.dist + extra + (f.body.rag || f.dead ? 1.6 : 0)) * (tall ? 1.3 : 1), dx = -sy * cp, dz = -cy * cp; let d = want;
    for (let s = .4; s <= want; s += .2) { const x = px + dx * s, y = look.y + sp * s, z = pz + dz * s; if (Math.hypot(x, z) > 31.3 && y < 5 || G.arena.cols.some(q => y < q.h && Math.hypot(x - q.x, z - q.z) < q.r + .3) || y < G.arena.floor(x, z) + .25) { d = Math.max(1.1, s - .25); break; } }
    cam.d = d < cam.d ? lerp(cam.d, d, 1 - Math.exp(-dt * 22)) : lerp(cam.d, d, 1 - Math.exp(-dt * 4)); third.set(px + dx * cam.d, look.y + sp * cam.d, pz + dz * cam.d); third.y = Math.max(third.y, G.arena.floor(third.x, third.z) + .25);
  }
  // through the eyes. The head gives a little of its own movement, so that steps and swings can be felt
  if (fp > 0) {
    const J = f.body.J[2], ox = clamp(J.x - f.pos.x, -.5, .5) * .3, oz = clamp(J.z - f.pos.z, -.5, .5) * .3, y = f.pos.y + 2.02 + clamp(J.y - f.pos.y - 2.02, -.5, .25) * .45; cam.y = !(Math.abs(cam.y - y) < 1.5) ? y : lerp(cam.y, y, 1 - Math.exp(-dt * 24)); eye.set(f.pos.x + ox - sy * .12, cam.y, f.pos.z + oz - cy * .12);
  }
  ez.set(-cam.pitch, cam.yaw + Math.PI, 0); q1.setFromEuler(ez); c.quaternion.copy(q1); if (fp <= 0) c.position.copy(third); else if (fp >= 1) c.position.copy(eye); else c.position.lerpVectors(third, eye, fp); G.focus = f.pos; mirror(dt, c, f, fit, aspect); const cut = G.finish.camera(dt, c, f, tall);
  G.render.fov = lerp(tall ? 70 : 60, tall ? 84 : 74, fp) + clamp((f.spd || 0) / 11) * 4 + (f.st === 'dodge' ? 5 : 0) - f.charge * 5; if (cut) G.render.fov = lerp(G.render.fov, cut.fov * (tall ? 1.25 : 1), cut.k); document.body.classList.toggle('fp', fp > .5);
};
