// Chat, speech bubbles over the heads, and the emote menu.
import { G, $, V, clamp } from './core.js';
import { EMO, ELIST } from './emotes.js';
import { IU } from './env.js';
import { PHRASES, safeLine } from './safe.js';

const U = G.ui, sv = G.save, tmp = V(), bubbles = new Map(), KEYS = [...'1234567890QWERYUIOP'].concat('A'); let lastSent = 0, shut = 0;
const clean = s => String(s ?? '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, ' ').replace(/(\p{M}{2})\p{M}+/gu, '$1').replace(/\s+/g, ' ').trim().slice(0, 120);

// ---------- chat ----------
// a line in the log and a bubble over the head of whoever said it
U.heard = (f, name, text) => {
  text = clean(text); if (!text || !sv.set.chat) return; const L = $('log'), e = document.createElement('div'), b = document.createElement('b'); b.textContent = name; b.style.setProperty('--c', f?.color || '#a3adba'); e.append(b, ' ' + text); L.append(e); setTimeout(() => e.classList.add('old'), 11000); while (L.children.length > 30) L.firstChild.remove(); L.scrollTop = 1e6;
  if (f !== G.me) G.sfx('msg', null, .6); if (!f) return; bubbles.get(f)?.e.remove(); const q = document.createElement('div'); q.className = 'bub'; q.textContent = text; $('nums').append(q); bubbles.set(f, { e: q, end: performance.now() + 3200 + text.length * 55 });
};
U.send = text => { text = clean(text); if (!text || !G.me || IU && !safeLine(text)) return false; const n = performance.now(); if (n - lastSent < 700) { U.toast('Not so fast'); return false; } lastSent = n; G.net.cast({ k: 'ch', i: G.me.id, t: text }); U.heard(G.me, G.me.name, text); G.bots.hear?.(G.me, text); };
U.say = on => {
  if (on === U.saying || on && (!G.playing || !sv.set.chat)) return; if (on && U.open) U.close(); U.saying = on; $('say').hidden = !on; document.body.classList.toggle('saying', on); $('log').scrollTop = 1e6; G.player.reset(); if (!on) shut = performance.now(); if (IU) { if (on) { U.sayOpened?.(); if (document.pointerLockElement) document.exitPointerLock(); } return; } const m = $('msg'); if (on) { m.value = ''; m.focus(); } else m.blur();
};
U.justSaid = () => U.saying || performance.now() - shut < 250;
U.chatOn = () => { document.body.classList.toggle('nochat', !sv.set.chat); if (!sv.set.chat) { U.say(false); for (const b of bubbles.values()) b.e.remove(); bubbles.clear(); } };

// ---------- emotes ----------
// T opens the menu, a key or a click picks one. T again repeats the last one.
U.emotes = on => { if (on === (U.open === 'emotes')) return; if (!on) { U.close(); G.player.grab(); return; } if (!G.playing || !G.me || G.me.dead) return; if (U.open) U.close(); U.say(false); U.open = 'emotes'; document.body.classList.add('pan'); $('emo').hidden = false; G.player.reset(); G.sfx('ui'); if (document.pointerLockElement) document.exitPointerLock(); };
const play = id => { U.emotes(false); if (!G.emote(G.me, id)) U.toast(G.me.dead ? 'Wait until you are back' : 'Stand still on the ground first'); };
U.emoKey = c => { if (c === 'Escape') return U.emotes(false); if (c === 'KeyT') return play(G.lastEmo || 'wave'); const i = KEYS.indexOf(c.replace(/^(Key|Digit)/, '')); if (i >= 0 && ELIST[i]) play(ELIST[i]); };

// ---------- every frame ----------
const v = V();
U.social = () => {
  if (!bubbles.size) return; const n = performance.now(), cam = G.render.camera, W = innerWidth, put = []; for (const [f, b] of [...bubbles].reverse()) {
    if (n > b.end || G.fighters.get(f.id) !== f) { b.e.remove(); bubbles.delete(f); continue; } v.copy(f.body.J[2]); v.y += (f === G.me ? .5 : .95) + f.hatH; const d = v.distanceTo(cam.position); tmp.copy(v).project(cam); const off = tmp.z > 1 || d > 32 || f.dead && f.gone || f === G.me && G.cam.fp > .5 || f.hid && f !== G.me;
    b.e.style.opacity = off ? 0 : clamp((b.end - n) / 300); if (off) continue; b.w ||= b.e.offsetWidth; b.h ||= b.e.offsetHeight + 8; const k = clamp(1.15 - d / 60, .7, 1), w = b.w * k / 2, h = b.h * k, x = clamp(tmp.x * .5 + .5, (w + 8) / W, 1 - (w + 8) / W) * W; let y = Math.max(92 + h, (-tmp.y * .5 + .5) * innerHeight);
    // the newest keeps its place, older ones make room
    for (let m = 0; m < 4; m++) { const o = put.find(o => Math.abs(o.x - x) < o.w + w && y > o.y - o.h && y - h < o.y); if (!o) break; y = o.y - o.h - h > 80 ? o.y - o.h : o.y + h; } put.push({ x, y, w, h }); b.e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%) scale(${k.toFixed(2)})`;
  }
};
U.socialInit = () => {
  if (IU) quickInit(); else $('say').onsubmit = e => { e.preventDefault(); if (U.send($('msg').value) !== false) U.say(false); }; if (!IU) $('msg').onkeydown = e => { if (e.key === 'Escape') { e.preventDefault(); U.say(false); } e.stopPropagation(); };
  $('chatb').onclick = () => { $('chatb').blur(); U.say(!U.saying); }; $('emob').onclick = () => { $('emob').blur(); U.emotes(U.open !== 'emotes'); };
  $('emo').innerHTML = '<div>' + ELIST.map((k, i) => `<button data-e="${k}" class="${EMO[k].dance ? 'dan' : ''}"><kbd>${KEYS[i]}</kbd>${EMO[k].name}</button>`).join('') + '</div>'; $('emo').onclick = e => { const b = e.target.closest('[data-e]'); if (b) play(b.dataset.e); else U.emotes(false); }; U.chatOn();
};

// the IU Arena build: ready phrases instead of typing, the same steps as typing a line and sending it.
// A click or 1 to 0 picks a phrase, Send, Enter or a second click on it says it, Escape closes
function quickInit() {
  const q = $('say'); let pick = -1;
  q.innerHTML = '<div class="ph">' + PHRASES.map((p, i) => `<button type="button" data-p="${i}">${i < 10 ? `<kbd>${(i + 1) % 10}</kbd>` : ''}${p}</button>`).join('') + '</div><div class="line"><span id="line">Pick a phrase</span><button type="button" class="send">Send</button></div>';
  const choose = i => { pick = i; for (const b of q.querySelectorAll('[data-p]')) b.classList.toggle('on', +b.dataset.p === i); $('line').textContent = PHRASES[i] ?? 'Pick a phrase'; q.classList.toggle('picked', i >= 0); };
  const send = () => { if (pick < 0) { G.sfx('no'); U.toast('Pick a phrase first'); return; } if (U.send(PHRASES[pick]) !== false) U.say(false); };
  U.sayOpened = () => choose(-1);
  q.onclick = e => { e.stopPropagation(); const b = e.target.closest('[data-p]'); if (b) { +b.dataset.p === pick ? send() : choose(+b.dataset.p); } else if (e.target.closest('.send')) send(); };
  addEventListener('keydown', e => { if (!U.saying) return; const d = /^Digit(\d)$/.exec(e.code); if (d) choose((+d[1] + 9) % 10); else if (e.code === 'Enter') send(); else if (e.code === 'Escape') U.say(false); else return; e.preventDefault(); e.stopImmediatePropagation(); }, true);
}
