// The original game (index.html + js/, the GitHub Pages site) against the exact Arena build (arena/), side by side.
// Run: npm run test:parity   (or npm run test:arena, which runs everything)
// Two isolated pages of the same Playwright Chromium (allowed to use the graphics card: two live game pages at once on
// the processor alone make under one frame a second each and the renderer gave up once; PARITY_CLEAN=1 runs without it), 1280x720 mouse and 390x844 touch, the same saved progress,
// the same options and the same seed for chance (set by the test in both pages, so the bots are the same).
// Every scene: the menus, each shop tab and style part, the fight, emotes, chat, view, the menu in the fight, a finisher
// preview, one and the same episode, and two players. In each one checkParity (from the IU Arena instructions, unchanged)
// compares the visible controls and the live WebGL canvas, paired screenshots go to tests/out/parity, and the objects
// in the 3D scene, effects and rewards are compared through the game's own state (window.G, given on 127.0.0.1 only).
// Arena gets a LOCAL IMITATION of IUArena (storage and rooms) from the test; the original uses localStorage and PeerJS.
import { chromium } from 'playwright-core';
import { mkdirSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve } from './serve.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..'), shots = join(root, 'tests', 'out', 'parity');
rmSync(shots, { recursive: true, force: true }); mkdirSync(shots, { recursive: true });
const results = []; let failed = 0;
const ok = (name, pass, note = '') => { results.push(`${pass ? 'PASS' : 'FAIL'}  ${name}${note ? '  ' + note : ''}`); if (!pass) failed++; console.log(results.at(-1)); };
const wait = ms => new Promise(r => setTimeout(r, ms));
const until = async (fn, ms, step = 200) => { const end = Date.now() + ms; while (Date.now() < end) { if (await fn()) return true; await wait(step); } return false; };

// ---------- from the IU Arena instructions, unchanged ----------
async function checkParity(original, arena) {
  async function inspect(page) {
    const controls = await page.evaluate(() => Array.from(
      document.querySelectorAll('button,select,[role="button"]')
    ).filter(e => e.checkVisibility({visibilityProperty:true,opacityProperty:true}))
      .map(e => (e.id || e.getAttribute('aria-label') || e.innerText.trim()) +
        (e.options ? '/' + e.options.length : '') + (e.disabled ? '/disabled' : '')));
    // Observe live contexts without calling getContext() or changing the game.
    const cdp = await page.context().newCDPSession(page);
    const gl = [];
    try {
      for (const type of ['WebGLRenderingContext','WebGL2RenderingContext']) {
        const {result} = await cdp.send('Runtime.evaluate',{expression:'window.'+type+'?.prototype'});
        if (!result.objectId) continue;
        const {objects} = await cdp.send('Runtime.queryObjects',{prototypeObjectId:result.objectId});
        const list = await cdp.send('Runtime.callFunctionOn',{
          objectId:objects.objectId,returnByValue:true,
          functionDeclaration:'function(){return this.filter(g => !g.isContextLost() && g.canvas?.isConnected && g.canvas.checkVisibility({visibilityProperty:true,opacityProperty:true})).map(g => g.canvas.id || "canvas")}'
        });
        if (list.exceptionDetails) throw Error('Cannot inspect WebGL');
        gl.push(...list.result.value.map(id => type + '/' + id));
      }
    } finally { await cdp.detach(); }
    return [...gl,...controls];
  }
  const expected = await inspect(original), actual = await inspect(arena);
  if (!expected.length) throw Error('Add checks for this scene');
  const missing = expected.filter(key => {
    const i = actual.indexOf(key);
    if (i < 0) return true;
    actual.splice(i,1);
    return false;
  });
  if (missing.length) throw Error('Compare with original: ' + missing.join(', '));
}

// ---------- the two pages ----------
const srv = await serve(root), exe = process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}, browser = await chromium.launch(process.env.PARITY_CLEAN ? exe : { ...exe, args: ['--use-angle=d3d11'] });
const SAVE = { name: 'Brave Owl', lvl: 6, xp: 0, coins: 5000, set: { quality: 'medium', bots: 3, music: true, chat: true, view: 'third', shake: true } };
// the same seed for chance in both pages, and in Arena's page the IUArena imitation: storage, and rooms through the test
const setup = ({ arena, save, seed }) => {
  let a = seed; Math.random = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  if (!arena) { localStorage.setItem('combo-combat', JSON.stringify(save)); return; }
  const store = new Map([['progress.v1', JSON.stringify({ v: 1, save })]]), on = {};
  globalThis.__iuEmit = (e, p) => { for (const h of on[e] || []) h(p); };
  globalThis.IUArena = { storage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => { store.set(k, String(v)); } }, on: (e, h) => { (on[e] ||= []).push(h); }, join: () => globalThis.__iuRelay?.('join', ''), send: d => globalThis.__iuRelay?.('send', JSON.stringify(d)) };
};
async function page(kind, touch, { relay = null, online = false, room = '', save = SAVE } = {}) {
  const viewport = touch ? { width: 390, height: 844 } : { width: 1280, height: 720 }, arena = kind === 'arena';
  const ctx = await browser.newContext({ viewport, hasTouch: touch, isMobile: touch, serviceWorkers: 'block' }), p = await ctx.newPage(), errors = [];
  p.on('pageerror', e => errors.push('pageerror ' + e.message)); p.on('crash', () => errors.push('the page crashed (' + kind + ')')); p.on('console', m => { if (m.type() === 'error' && !/peerjs|websocket|ERR_|net::/i.test(m.text())) errors.push('console ' + m.text()); });
  // only this computer: nothing from outside, except the PeerJS server for the original's online scene
  // (the original site goes online at the start through the PeerJS server: expected there, blocked here, not an error of the page)
  await ctx.route('**/*', r => { const u = r.request().url(); if (u.startsWith(srv.url) || online) return r.continue(); if (!(kind === 'original' && /^https:\/\/0\.peerjs\.com\//.test(u))) errors.push('external ' + u); return r.abort(); });
  if (!online) await ctx.routeWebSocket(/.*/, ws => ws.close());
  await ctx.addInitScript(setup, { arena, save, seed: 20261221 });
  if (relay) await p.exposeBinding('__iuRelay', (src, k, d) => relay(k, d));
  await p.goto(srv.url + (arena ? 'arena/index.html' : 'index.html' + (room ? '?room=' + room : '')));
  await p.waitForFunction(() => window.G?.ready, null, { timeout: 240000, polling: 200 }).catch(async () => { throw Error(`the ${kind} page did not finish loading: ${await p.evaluate(() => document.getElementById('load').textContent).catch(() => '?')}`); });
  return { kind, touch, p, ctx, errors, viewport };
}
const G = (w, fn, arg) => w.p.evaluate(fn, arg);
// press like the player does: a tap on a phone, a click with the mouse
const press = async (w, sel) => { const l = w.p.locator(sel).first(); if (!w.touch) return l.click(); await l.waitFor(); const b = await l.boundingBox(); await w.p.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); };
// with the mouse caught, a click goes to the arena and not to a button: a player lets it go first (Escape), the test does the same
const letGo = w => w.touch ? null : G(w, () => document.exitPointerLock());
// Escape: with the mouse caught the browser lets it go (and the game opens its menu), otherwise the game gets the key
const escape = async w => (await G(w, () => !!document.pointerLockElement)) ? letGo(w) : key(w, 'Escape');
const key = (w, k) => w.p.keyboard.press(k);
// what is in the 3D scene: every object by kind and material (all of them: which are visible changes from frame to frame), the fighters, the particles, and the rewards
const world = w => G(w, () => { const kinds = {}; window.G.render.scene.traverse(o => { if (o.isMesh || o.isPoints || o.isSprite || o.isLine) { const k = o.type + '/' + [].concat(o.material).map(m => m?.type).join('+'); kinds[k] = (kinds[k] || 0) + 1; } }); const s = window.G.save; return { kinds, full: (window.G.me?.rage ?? 0) >= 100, fighters: window.G.fighters.size, parts: window.G.fx.count || 0, coins: s.coins, xp: s.xp, lvl: s.lvl, kills: s.kills }; });

let n = 0;
async function scene(o, a, name, act = async () => {}) {
  const tag = `${o.touch ? '390x844' : '1280x720'} ${name}`;
  try {
    await act(o); await act(a); await wait(500);
    const id = String(++n).padStart(2, '0') + '-' + (o.touch ? 'touch' : 'mouse') + '-' + name.replace(/[^a-z0-9]+/gi, '-').toLowerCase();
    await o.p.screenshot({ path: join(shots, id + '-original.png') }); await a.p.screenshot({ path: join(shots, id + '-arena.png') });
    await checkParity(o.p, a.p); ok(`${tag}: checkParity`, true);
  } catch (e) { ok(`${tag}: checkParity`, false, e.message.split('\n').filter((l, i) => !i || /intercepts|not visible|not stable|outside/.test(l)).slice(0, 3).join(' / ')); }
}

for (const touch of [false, true]) {
  const vp = touch ? '390x844' : '1280x720';
  const o = await page('original', touch), a = await page('arena', touch);
  try {
    // the 3D scene behind the title: the same objects, built by the same code
    const wo = await world(o), wa = await world(a), diff = Object.keys(wo.kinds).filter(k => !wa.kinds[k]), count = k => Object.values(k).reduce((x, y) => x + y);
    // the same kinds of objects; how many effect pieces exist at this moment depends on what the bots just did
    ok(`${vp} title: the same kinds of objects in the 3D scene`, !diff.length && wo.fighters === wa.fighters, diff.length ? 'missing in Arena: ' + diff.join(', ') : `${Object.keys(wo.kinds).length} kinds, ${count(wo.kinds)} / ${count(wa.kinds)} objects, ${wo.fighters} fighters in both`);
    await scene(o, a, 'title');
    await scene(o, a, 'options from the title', w => press(w, '#tmenu'));
    await scene(o, a, 'options closed', w => press(w, '#menu .x'));
    await press(o, '#tshop'); await press(a, '#tshop');
    for (const t of ['weap', 'moves', 'abil', 'fins', 'ups', 'pots', 'look']) await scene(o, a, `shop tab ${t}`, w => press(w, `#tabs [data-t=${t}]`));
    const parts = await G(o, () => [...document.querySelectorAll('#list [data-a^="part:"]')].map(b => b.dataset.a));
    for (const p of parts) await scene(o, a, `style ${p.slice(5)}`, w => press(w, `#list [data-a="${p}"]`));
    await scene(o, a, 'try on a look', w => press(w, '#list [data-a^="lk:"]'));
    await scene(o, a, 'shop closed', w => press(w, '#shop .x'));

    await scene(o, a, 'in the arena', async w => { await press(w, '#play'); await until(() => G(w, () => window.G.playing), 10000); await wait(800); });

    // on a phone the buttons, with a mouse the keys a player uses while the mouse is caught (Escape lets it go and opens the menu)
    // (a pause after closing, as a person makes: right after the chat closes the game ignores one more Escape on purpose)
    const panel = async (name, open, close) => { await scene(o, a, name, open); await Promise.all([o, a].map(close)); await wait(600); };
    await panel('emotes', w => touch ? press(w, '#emob') : key(w, 'KeyT'), w => key(w, 'Escape'));
    await panel('chat', w => touch ? press(w, '#chatb') : key(w, 'Enter'), w => key(w, 'Escape'));
    await panel('menu in the fight', w => touch ? press(w, '#menub') : escape(w), w => press(w, '#resume'));
    await panel('shop in the fight, finishers', async w => { await (touch ? press(w, '#shopb') : key(w, 'KeyB')); await press(w, '#tabs [data-t=fins]'); }, w => press(w, '#shop .x'));
    await scene(o, a, 'first person view', w => touch ? press(w, '#viewb') : key(w, 'KeyV'));
    await scene(o, a, 'back to third person', w => touch ? press(w, '#viewb') : key(w, 'KeyV'));

    // one and the same episode: lock on, run in, a string of attacks and kicks, for the same time in both
    const before = { o: await world(o), a: await world(a) };
    const fight = async w => { for (let r = 0; r < 2; r++) { if (touch) { await press(w, '#lockb'); for (let i = 0; i < 5; i++) await press(w, '#pad [data-k=L]'); await press(w, '#pad [data-k=K]'); } else { await key(w, 'KeyC'); await w.p.keyboard.down('KeyW'); for (let i = 0; i < 5; i++) { await key(w, 'KeyJ'); await wait(90); } await w.p.keyboard.up('KeyW'); await key(w, 'KeyE'); } await wait(300); } };
    // without a graphics card the game runs slowly, so both keep fighting the same way until both have earned something
    const gain = (x, y) => (y.coins - x.coins) + (y.xp - x.xp) + (y.lvl - x.lvl) * 100, t0 = Date.now();
    do await Promise.all([fight(o), fight(a)]); while (Date.now() - t0 < 120000 && !(gain(before.o, await world(o)) > 0 && gain(before.a, await world(a)) > 0));
    // a live fight does not go the same way twice: the Overdrive button shows once the bar is full and stays until it is used.
    // If only one page has filled it, the other keeps fighting until it has too, so both show the same buttons
    const full = async w => (await world(w)).full;
    while (Date.now() - t0 < 200000 && await full(o) !== await full(a)) await fight(await full(o) ? a : o);
    const bars = { o: await full(o), a: await full(a) };
    if (bars.o !== bars.a) ok(`${vp} episode: the same Overdrive state`, false, `original ${bars.o ? 'full' : 'not full'}, arena ${bars.a ? 'full' : 'not full'} after 200 s`);
    await scene(o, a, 'the same episode');
    const after = { o: await world(o), a: await world(a) };
    ok(`${vp} episode: rewards in both`, gain(before.o, after.o) > 0 && gain(before.a, after.a) > 0, `${((Date.now() - t0) / 1000).toFixed(0)} s of fighting, Overdrive bar ${after.o.full ? 'full' : 'not full'} in both; original +${after.o.coins - before.o.coins} coins +${after.o.xp - before.o.xp} xp, arena +${after.a.coins - before.a.coins} coins +${after.a.xp - before.a.xp} xp`);
    const kinds = Object.keys(after.o.kinds).filter(k => !after.a.kinds[k]);
    ok(`${vp} episode: the same kinds of objects and effects in the 3D scene`, !kinds.length && after.a.fighters === after.o.fighters, kinds.length ? 'missing in Arena: ' + kinds.join(', ') : `${Object.keys(after.o.kinds).length} kinds, ${after.o.fighters} fighters in both`);
    ok(`${vp}: no errors in either page`, !o.errors.length && !a.errors.length, [...o.errors, ...a.errors].slice(0, 3).join(' | '));
  } catch (e) { ok(`${vp} parity`, false, e.message.split('\n')[0]); } finally { await o.ctx.close(); await a.ctx.close(); }
}

// ---------- two players: the original over PeerJS (needs the internet), Arena over the LOCAL IMITATION of IU rooms ----------
{
  const room = new Map(), members = new Map();
  const emit = (w, e, p) => (w.q = (w.q || Promise.resolve()).then(() => w.p.evaluate(([e, p]) => globalThis.__iuEmit(e, p), [e, p]).catch(() => {})));
  const roster = () => { const players = [...room.keys()].map(id => ({ id })); for (const [id, w] of room) emit(w, 'room', { self: { id }, players }); };
  const relay = id => (k, d) => { const w = members.get(id); if (k === 'join') { room.set(id, w); roster(); return; } if (room.has(id)) for (const [o, ow] of room) if (o !== id) emit(ow, 'message', { from: id, data: JSON.parse(d) }); };
  const list = [];
  try {
    // four live game pages at once: the same lighter options for all four, no bots and low graphics
    const save = { ...SAVE, set: { ...SAVE.set, bots: 0, quality: 'low' } };
    // the site's public arena, the same kind of room IU gives out. Rooms with a name and a link to share exist only on the site:
    // IU rooms have neither, so that part of the site has no Arena version to compare with (see README)
    const oA = await page('original', false, { online: true, save }), oB = await page('original', false, { online: true, save }); list.push(oA, oB);
    const aA = await page('arena', false, { relay: relay('A'), save }); members.set('A', aA); const aB = await page('arena', false, { relay: relay('B'), save }); members.set('B', aB); list.push(aA, aB);
    for (const w of [aA, aB]) await press(w, '#tmenu').then(() => press(w, '#go')).then(() => press(w, '#menu .x'));
    for (const w of [oA, oB, aA, aB]) { await press(w, '#play'); await letGo(w); }
    const two = w => until(() => G(w, () => [...window.G.fighters.values()].some(f => f.kind === 'net')), 30000);
    const met = { o: await two(oA) && await two(oB), a: await two(aA) && await two(aB) };
    ok('two players: they meet (original over PeerJS, Arena over the imitation of IU rooms)', met.o && met.a, `original ${met.o ? 'met' : 'did not meet (no internet or PeerJS server?)'}, arena ${met.a ? 'met' : 'did not meet'}`);
    await scene(oA, aA, 'two players');
    // the first waves, the second must see the wave on the first's fighter
    const waved = async (A, B) => { await G(A, () => window.G.emote(window.G.me, 'wave')); const id = await G(A, () => window.G.me.id); return until(() => G(B, id => window.G.fighters.get(id)?.st === 'emo', id), 8000); };
    const wo = met.o && await waved(oA, oB), wa = met.a && await waved(aA, aB);
    ok('two players: an action of the first is seen by the second, in both', wo && wa, `original ${wo}, arena ${wa}`);
    ok('two players: no errors', list.every(w => !w.errors.length), list.flatMap(w => w.errors).slice(0, 3).join(' | '));
  } catch (e) { ok('two players', false, e.message.split('\n')[0]); } finally { for (const w of list) await w.ctx.close(); }
}

await browser.close(); await srv.close();
console.log(`\n${results.length - failed} passed, ${failed} failed. Paired screenshots: tests/out/parity`);
process.exit(failed ? 1 : 0);
