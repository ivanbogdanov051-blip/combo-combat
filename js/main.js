import { G, $ } from './core.js';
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

if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) window.G = G;      // for debugging on your own computer only
const say = s => { $('load').textContent = s; return new Promise(r => setTimeout(r, 20)); };
try {
  await say('Laying stone…'); G.render.init($('view')); await say('Lighting the braziers…'); G.focus = { x: 0, y: 0, z: 0 }; G.arena.build(); G.fx.init(); G.abInit(); G.finish.init(); await say('Sharpening blades…'); G.game.init(); G.ui.init(); G.ui.socialInit(); G.player.bind();
  for (let i = 0; i < Math.min(6, G.save.set.bots); i++) G.bots.make();
  G.render.r.compile(G.render.scene, G.render.camera); $('load').hidden = true; $('play').disabled = false; G.ready = true; G.game.run(); G.net.start(new URLSearchParams(location.search).get('room'));
} catch (e) { console.error(e); $('load').textContent = `Could not start: ${e.message}. The game needs WebGL 2, so check that hardware acceleration is on.`; }
