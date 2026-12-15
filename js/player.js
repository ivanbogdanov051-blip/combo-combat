// Keyboard, mouse and touch, and the camera that follows you.
import { G, V, clamp, lerp, angDiff, $, rand } from './core.js';

const P = G.player = { joy: null }, held = {}, latch = {}, a = V(), look = V(0, 2, 0), cam = G.cam = { yaw: 0, pitch: .2, dist: 5.4, d: 5.4 };
const KEYS = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', Space: 'jump', ShiftLeft: 'dodge', ShiftRight: 'dodge', KeyJ: 'L', KeyK: 'H', KeyL: 'K', KeyE: 'K', KeyF: 'block', KeyQ: 'block', KeyR: 'od', KeyI: 'block' };
const MOUSE = { 0: 'L', 2: 'H', 1: 'lock', 3: 'block', 4: 'block' };
const press = (k, on) => { if (on) { held[k] = true; latch[k] = true; } else held[k] = false; }; P.press = press;
P.reset = () => { for (const k in held) held[k] = false; for (const k in latch) latch[k] = false; P.joy = null; };
P.ability = i => { if (G.me) { G.me.inp.ab = i; P.abT = G.time; } };
P.lock = () => { if (!G.me || G.me.dead) return; if (G.lock) { G.lock = null; } else { G.lock = G.combat.target(G.me, 22); if (!G.lock) G.ui.toast('Nobody in sight to lock on to'); } G.ui.lockBtn?.(); };
const locked = () => document.pointerLockElement === $('view'), typing = () => /INPUT|SELECT/.test(document.activeElement?.tagName);
P.grab = () => { if (!G.mobile && G.playing && !G.ui.open) { try { $('view').requestPointerLock()?.catch?.(() => {}); } catch { /* needs a click */ } } };

P.bind = () => {
  const c = $('view');
  addEventListener('keydown', e => {
    if (typing()) return; if (!G.playing) { if (e.code === 'Enter' && !G.ui.open) G.game.play(); return; } if (e.code === 'Tab' || e.code === 'Space') e.preventDefault(); if (e.repeat) return;
    if (e.code === 'KeyB' || e.code === 'KeyN') return G.ui.toggle('shop'); if (e.code === 'Escape' || e.code === 'KeyP') { if (G.ui.open) { G.ui.close(); P.grab(); } else G.ui.toggle('menu'); return; } if (G.ui.open && !e.code.startsWith('Key')) return;
    if (/^Digit[123]$/.test(e.code)) P.ability(+e.code[5] - 1); else if (e.code === 'KeyC') P.lock(); else if (e.code === 'KeyT') G.game.taunt(G.me, true); else if (e.code === 'Tab') $('board').classList.add('big'); else if (KEYS[e.code]) press(KEYS[e.code], true);
  });
  addEventListener('keyup', e => { if (KEYS[e.code]) press(KEYS[e.code], false); if (e.code === 'Tab') $('board').classList.remove('big'); });
  addEventListener('blur', P.reset); c.addEventListener('contextmenu', e => e.preventDefault());
  c.addEventListener('mousedown', e => { if (G.mobile || !G.playing) return; if (G.ui.open) { G.ui.close(); P.grab(); return; } if (!locked()) { P.grab(); if (document.pointerLockElement !== undefined && !P.noLock) return; } e.preventDefault(); const k = MOUSE[e.button]; k === 'lock' ? P.lock() : k && press(k, true); });
  addEventListener('mouseup', e => { const k = MOUSE[e.button]; if (k && k !== 'lock') press(k, false); });
  addEventListener('mousemove', e => { if (!locked()) return; const s = .0023 * G.save.set.sens; cam.yaw -= clamp(e.movementX, -250, 250) * s; cam.pitch = clamp(cam.pitch + clamp(e.movementY, -250, 250) * s, -.35, 1.1); P.lookT = G.time; });
  document.addEventListener('pointerlockchange', () => { if (!locked()) { P.reset(); if (G.playing && !G.ui.open && !G.mobile && document.hasFocus()) G.ui.toggle('menu'); } }); document.addEventListener('pointerlockerror', () => { P.noLock = true; });
  addEventListener('wheel', e => { if (G.playing && !G.ui.open) cam.dist = clamp(cam.dist + Math.sign(e.deltaY) * .5, 3.6, 8.5); }, { passive: true });
  touch(c);
};

// ---------- touch: the stick appears under the left thumb, drag anywhere on the right to look around ----------
function touch(c) {
  const stick = $('stick'), nub = $('nub'); let lookId = null, lx = 0, ly = 0;
  c.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' || !G.playing) return; e.preventDefault(); if (G.ui.open) { G.ui.close(); return; } if (e.clientX < innerWidth * .45 && !P.joy) { P.joy = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; stick.style.left = e.clientX + 'px'; stick.style.top = e.clientY + 'px'; stick.classList.add('on'); nub.style.transform = ''; } else if (lookId === null) { lookId = e.pointerId; lx = e.clientX; ly = e.clientY; } });
  addEventListener('pointermove', e => {
    if (P.joy?.id === e.pointerId) { let x = e.clientX - P.joy.x, y = e.clientY - P.joy.y; const l = Math.hypot(x, y), m = 46; if (l > m) { if (l > m * 1.7) { P.joy.x += x * (1 - m * 1.7 / l); P.joy.y += y * (1 - m * 1.7 / l); stick.style.left = P.joy.x + 'px'; stick.style.top = P.joy.y + 'px'; } x *= m / l; y *= m / l; } P.joy.dx = x / m; P.joy.dy = y / m; nub.style.transform = `translate(${x}px,${y}px)`; }
    else if (lookId === e.pointerId) { const s = .0062 * G.save.set.sens; cam.yaw -= (e.clientX - lx) * s; cam.pitch = clamp(cam.pitch + (e.clientY - ly) * s * .8, -.35, 1.1); lx = e.clientX; ly = e.clientY; P.lookT = G.time; }
  }, { passive: true });
  const up = e => { if (P.joy?.id === e.pointerId) { P.joy = null; stick.classList.remove('on'); } if (lookId === e.pointerId) lookId = null; }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
  for (const b of document.querySelectorAll('[data-k]')) { const k = b.dataset.k, dn = e => { e.preventDefault(); e.stopPropagation(); try { b.setPointerCapture(e.pointerId); } catch { /* */ } b.classList.add('dn'); if (k === 'lock') P.lock(); else press(k, true); }, rl = () => { b.classList.remove('dn'); if (k !== 'lock') press(k, false); }; b.addEventListener('pointerdown', dn); b.addEventListener('pointerup', rl); b.addEventListener('pointercancel', rl); b.addEventListener('contextmenu', e => e.preventDefault()); }
}

P.input = () => {                                            // once per frame, before the fighters move
  const f = G.me; if (!f) return; const I = f.inp, on = G.playing && !(G.ui.open && !G.mobile && !locked() && !Object.values(held).some(Boolean)), k = n => on && !!(held[n] || latch[n]); let x = (k('left') ? 1 : 0) - (k('right') ? 1 : 0), z = (k('up') ? 1 : 0) - (k('down') ? 1 : 0); if (P.joy && on) { x = -P.joy.dx; z = -P.joy.dy; const l = Math.hypot(x, z); if (l < .15) x = z = 0; else if (l > .8) { x /= l; z /= l; } } const l = Math.hypot(x, z); if (l > 1) { x /= l; z /= l; }
  const s = Math.sin(cam.yaw), c = Math.cos(cam.yaw); I.x = x * c + z * s; I.z = -x * s + z * c; for (const q of ['L', 'H', 'K', 'block', 'jump', 'dodge', 'od']) I[q] = k(q); if (I.ab >= 0 && G.time - (P.abT || 0) > .35) I.ab = -1;
};
P.after = () => { for (const k in latch) latch[k] = false; };

// ---------- camera ----------
P.camera = dt => {
  const c = G.render.camera, f = G.me; if (!G.playing || !f) { const t = G.time * .07; look.lerp(a.set(0, 1.6, 0), 1 - Math.exp(-dt * 2)); c.position.set(Math.sin(t) * 14.5, 4.6 + Math.sin(t * 1.7) * 1.2, Math.cos(t) * 14.5); c.lookAt(look); G.focus = look; return; }
  if (G.lock && (G.lock.dead || G.lock.gone || !G.fighters.has(G.lock.id) || G.lock.pos.distanceTo(f.pos) > 26)) { G.lock = null; G.ui.lockBtn?.(); } const t = G.lock, calm = G.time - (P.lookT || 0);
  if (f.dead && G.killer && !G.killer.dead && G.time - f.deadT > 1.2) { G.killer.mid(a); const y = Math.atan2(a.x - f.pos.x, a.z - f.pos.z); cam.yaw += angDiff(cam.yaw, y) * Math.min(1, dt * 1.5); }
  else if (t) { const y = Math.atan2(t.pos.x - f.pos.x, t.pos.z - f.pos.z); if (t.pos.distanceTo(f.pos) > 1) cam.yaw += angDiff(cam.yaw, y) * (1 - Math.exp(-dt * 7)); cam.pitch = lerp(cam.pitch, .24, 1 - Math.exp(-dt * 2)); }
  else if (G.mobile && calm > .5 && !f.dead) { const e = f.st === 'atk' && f.tgt && !f.tgt.dead ? Math.atan2(f.tgt.pos.x - f.pos.x, f.tgt.pos.z - f.pos.z) : P.joy && P.joy.dy < .6 ? cam.yaw - P.joy.dx * .8 : cam.yaw; cam.yaw += angDiff(cam.yaw, e) * (1 - Math.exp(-dt * (f.st === 'atk' ? 2.6 : 1.8))); }
  f.mid(a); if (f.body.rag) a.y = Math.max(a.y, f.pos.y + .7); const near = f.st === 'atk' && f.tgt && !f.tgt.dead ? f.tgt : t; let extra = 0; if (near) { near.mid(V2); const d = V2.distanceTo(a); if (d < 9) { a.lerp(V2, .2); extra = d * .16; } } a.y += .42; const k = 1 - Math.exp(-dt * 11); look.x = lerp(look.x, a.x, k); look.z = lerp(look.z, a.z, k); look.y = lerp(look.y, a.y, 1 - Math.exp(-dt * 7));
  if (look.distanceTo(a) > 7) look.copy(a); const aspect = innerWidth / innerHeight, want = (cam.dist + extra + (f.body.rag ? .8 : 0)) * (aspect < 1 ? 1.22 : 1), cp = Math.cos(cam.pitch), dx = -Math.sin(cam.yaw) * cp, dy = Math.sin(cam.pitch), dz = -Math.cos(cam.yaw) * cp; let d = want;
  for (let s = .6; s <= want; s += .25) { const x = look.x + dx * s, y = look.y + dy * s, z = look.z + dz * s; if (Math.hypot(x, z) > 31.3 && y < 5 || G.arena.cols.some(q => y < q.h && Math.hypot(x - q.x, z - q.z) < q.r + .3) || y < G.arena.floor(x, z) + .3) { d = Math.max(1.4, s - .3); break; } }
  cam.d = d < cam.d ? lerp(cam.d, d, 1 - Math.exp(-dt * 22)) : lerp(cam.d, d, 1 - Math.exp(-dt * 4)); c.position.set(look.x + dx * cam.d, Math.max(look.y + dy * cam.d, G.arena.floor(look.x + dx * cam.d, look.z + dz * cam.d) + .3), look.z + dz * cam.d); c.lookAt(look.x, look.y + .12, look.z); G.focus = f.pos;
  G.render.fov = (aspect < 1 ? 72 : 63) + clamp((f.spd || 0) / 11) * 4 + (f.st === 'dodge' ? 5 : 0) - f.charge * 5;
};
const V2 = V();
