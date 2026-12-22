import { DEMO } from './seed.js';            // first: the demo for the video needs its fixed seed before anything else runs
import { G, $ } from './core.js';
import { IU } from './env.js';
import { loadArena, flush } from './save.js';
import './render.js';
import './arena.js';
import './fx.js';
import './audio.js';
import './looks.js';
import './combat.js';
import './abilities.js';
import './combos.js';
import './finishers.js';
import './scenes.js';
import './game.js';
import './net.js';
import './bots.js';
import './player.js';
import './ui.js';
import './emotes.js';
import './social.js';
import { startDemo, DEMO_SAVE } from './demo.js';

// the demo for the IU Arena video (demo.js): only when globalThis.IUArenaRecording === true was set before the start.
// Nothing of it is in the menus, and it never saves, goes online or plays sound
if (DEMO) { G.demo = true; G.mobile = false; G.audioStart = () => {}; document.body.classList.add('demo'); }

// The IU Arena build: the checks Arena runs. Each one calls the game's own functions
if (IU) {
  const ready = new Promise(r => { G.whenLoaded = r; });
  globalThis.IUArenaTest = {
    state: () => G.playing ? (G.me?.dead ? 'knocked out' : G.ui.open ? 'arena, ' + G.ui.open : 'arena') : G.wantPlay ? 'entering' : 'title',
    save: async () => { await ready; await flush(); return true; },
    progress: async () => { await ready; const s = G.save; return `level ${s.lvl}, xp ${s.xp}, coins ${s.coins}, knockouts ${s.kills}, weapons ${s.owned.length}`; },
    join: async () => { await ready; const on = G.net.start(); if (!G.playing) G.game.play(); return on; },
    send: async () => { await ready; if (!G.me) G.game.play(); return G.emote(G.me, 'wave') || G.ui.send('Hi') !== false; },
    received: () => G.net.acts,
    view: () => `turned ${G.cam.yaw.toFixed(2)}, ${document.pointerLockElement ? 'mouse caught' : G.player.noLock ? 'mouse free, the page may not catch it' : 'mouse free'}`,
  };
}
if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(self.origin)) window.G = G;      // for debugging and the tests on your own computer only (never in Arena, whose page has no such origin)
const say = s => { $('load').textContent = s; return new Promise(r => setTimeout(r, 20)); };
// The start button works at once: pressed while the arena is still being built, it says so and goes in when ready
$('play').disabled = false; $('play').onclick = () => { if (G.ready) return G.game.play(); G.wantPlay = true; $('play').textContent = 'Entering…'; G.audioStart?.(); };
(async () => {
  try {
    if (G.demo) G.applySave(DEMO_SAVE); else if (IU) await loadArena(); else G.applySave(G.save);       // progress is checked before anything uses it
    await say('Laying stone…'); G.render.init($('view')); await say('Lighting the braziers…'); G.focus = { x: 0, y: 0, z: 0 }; G.arena.build(); G.fx.init(); G.abInit(); G.finish.init(); await say('Sharpening blades…'); G.game.init(); G.ui.init(); G.ui.socialInit(); G.player.bind();
    for (let i = 0; i < Math.min(6, G.save.set.bots); i++) G.bots.make();
    // shaders are built a few at a time, so the page never freezes for long (see render.js)
    await say('Warming up…'); await G.render.warm(() => new Promise(r => setTimeout(r, 0))); $('load').hidden = true; G.ready = true; if (G.demo) { startDemo(); return; } G.game.run(); G.whenLoaded?.();
    if (!IU) G.net.start(new URLSearchParams(location.search).get('room'));   // the Arena build goes online only when the player picks it
    if (G.wantPlay) { $('play').textContent = 'Enter the arena'; G.game.play(); }
  } catch (e) { console.error(e); $('load').textContent = `Could not start: ${e.message}. The game needs WebGL 2, so check that hardware acceleration is on.`; G.whenLoaded?.(); }
})();
