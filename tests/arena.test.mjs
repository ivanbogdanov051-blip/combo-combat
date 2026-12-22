// Tests for the IU Arena build (arena/). Run: npm run test:arena   (builds first)
// Uses playwright-core and its Chromium: once, npx playwright-core install chromium. CHROME_PATH picks another Chromium.
// What it does:
//  1. files: paths, letter case, sizes, nothing loaded from outside, one HTML with everything inlined for offline tests
//  2. the launch check from the IU Arena instructions, unchanged, at 1280x720 (mouse) and 390x844 (touch)
//  3. the mouse: caught on a click, the camera turns both ways past the screen edges, Escape, caught again; and a page that refuses
//  4. a real round on both screens: start, fight, sound, rewards, knocked out, back in the fight, no console errors
//     (in Chromium allowed to use the graphics card: see "browser" below)
//  5. progress: change it, save(), open a clean window, compare progress() before the first press
//  6. online play against a LOCAL IMITATION of IUArena rooms (not the IU servers): two players, an action of the first
//     reaches the second, a repeated pack is ignored, leaving and coming back
// The test code and the IUArena imitation stay here; nothing of it goes into the game.
import { chromium } from 'playwright-core';
import { readFileSync, statSync, existsSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..'), dir = join(root, 'arena');
const results = []; let failed = 0;
const ok = (name, pass, note = '') => { results.push(`${pass ? 'PASS' : 'FAIL'}  ${name}${note ? '  ' + note : ''}`); if (!pass) failed++; console.log(results.at(-1)); };
const wait = ms => new Promise(r => setTimeout(r, ms));
const limit = (p, ms, what) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(Error(`${what}: more than ${ms / 1000} s`)), ms))]);

// ---------- 1. files ----------
const html0 = readFileSync(join(dir, 'index.html'), 'utf8');
const refs = [...html0.matchAll(/(?:href|src)="([^"]+)"/g)].map(m => m[1]);
let filesOk = true; const names = ['index.html'];
for (const r of refs) { if (/^(https?:|\/\/|\/|data:)/.test(r)) { filesOk = false; ok('relative local link', false, r); continue; } const p = join(dir, r); if (!existsSync(p)) { filesOk = false; ok('file exists', false, r); continue; } names.push(r); }
const caseOk = names.every(n => n.split('/').every((part, i, a) => readdirSync(join(dir, ...a.slice(0, i))).includes(part)));   // exact letter case, also on Windows
const total = names.reduce((s, n) => s + statSync(join(dir, n)).size, 0);
ok('arena files exist, relative paths, exact letter case', filesOk && caseOk && refs.includes('style.css') && refs.includes('game.js'), names.join(', '));
ok('at most 96 files and 16 MiB', names.length <= 96 && total < 16 * 1024 * 1024, `${names.length} files, ${(total / 1048576).toFixed(2)} MiB`);
ok('UTF-8 page with a start button marked data-iu-start', /<meta charset="utf-8">/i.test(html0) && /<button id="play"[^>]*data-iu-start/.test(html0));
ok('stylesheet and plain script at the end of body', html0.includes('<link rel="stylesheet" href="style.css">') && /<script src="game.js"><\/script>\s*<\/body>/.test(html0));
const css = readFileSync(join(dir, 'style.css'), 'utf8'), js = readFileSync(join(dir, 'game.js'), 'utf8');
ok('no form, text input, iframe, link out, favicon, manifest or preconnect in the page', !/<form|<input|<iframe|<textarea|<a\s|rel="(icon|manifest|preconnect)"/i.test(html0));
ok('no imports, eval, network, workers, storage, other windows or address changes in game.js', !/\bimport\s*\(|\bimport\s+[\w{*]|\beval\s*\(|new Function|WebSocket|\bfetch\s*\(|XMLHttpRequest|sendBeacon|\bWorker\s*\(|\.src\s*=|src="\$\{|new Image\b|localStorage|sessionStorage|indexedDB|\blocation\.|history\.|window\.open|\.reload\(|requestFullscreen|clipboard/.test(js));
ok('no outside fonts or files in style.css', !/@import|@font-face|url\((?!["']?data:)/.test(css));
// one HTML with everything inside, as Arena puts it together
const html = html0.replace('<link rel="stylesheet" href="style.css">', () => `<style>${css}</style>`).replace('<script src="game.js"></script>', () => `<script>${js.replace(/<\/script/gi, '<\\/script')}</script>`);
ok('inlined page is under 16 MiB', html.length < 16 * 1024 * 1024, `${(html.length / 1048576).toFixed(2)} MiB`);

// ---------- browser ----------
// a clean Chromium from Playwright (npx playwright-core install chromium). Installed Chrome 159 crashes on a sandboxed srcdoc frame by itself
// clean, no flags: it draws on the processor (SwiftShader), like a test machine without a graphics card. Every test runs in
// it except the real rounds: there it makes 1.4 frames a second at 1280x720 (the game runs at a seventh of its speed), so
// the rounds use the same Playwright Chromium allowed to use this computer's graphics card, like a player's browser
const exe = process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {};
const browser = await chromium.launch(exe), gpu = await chromium.launch({ ...exe, args: ['--use-angle=d3d11'] });

// ---------- 2. the launch check from the IU Arena instructions (unchanged) ----------
async function checkLaunch(browser, html, touch) {
  const viewport = touch ? {width:390,height:844} : {width:1280,height:720}
  const ctx = await browser.newContext({viewport, hasTouch:touch, isMobile:touch, offline:true, serviceWorkers:'block'})
  try {
    const page = await ctx.newPage(), issues = []
    page.setDefaultTimeout(5000)
    page.on('pageerror', e => issues.push(e.name))
    page.on('dialog', d => { issues.push('dialog'); d.dismiss().catch(()=>{}) })
    await ctx.route('**/*', route => { issues.push('external'); return route.abort() })
    await page.setContent('<meta name="viewport" content="width=device-width, initial-scale=1"><body style="margin:0"><iframe sandbox="allow-scripts allow-pointer-lock" style="border:0;width:100vw;height:100vh"></iframe>')
    const [f] = await Promise.all([
      page.waitForEvent('framenavigated', {predicate: frame => frame.url()==='about:srcdoc'}),
      page.locator('iframe').evaluate((f, code) => { f.srcdoc = code }, html)
    ])
    await f.waitForLoadState()
    const state = () => f.evaluate(async () => {
      const value = await globalThis.IUArenaTest.state()
      if (!['string','number','boolean'].includes(typeof value)) throw Error('state')
      return String(value).slice(0,512)
    })
    const before = await state()
    const start = f.locator('[data-iu-start]').first()
    const r = await start.count() ? await start.boundingBox() : null
    const x = r ? r.x+r.width/2 : viewport.width/2
    const y = r ? r.y+r.height/2 : viewport.height/2
    if (touch) await page.touchscreen.tap(x,y)
    else { await page.mouse.click(x,y); await page.keyboard.press('ArrowRight') }
    await page.waitForTimeout(700)
    if (before === await state()) issues.push('input')
    if (await f.evaluate(() => document.documentElement.scrollWidth > innerWidth+5)) issues.push('width')
    if (issues.length) throw Error(viewport.width+' '+issues.join(', '))
  } finally { await ctx.close() }
}
// the page must answer at any moment while it loads: Arena gives each step 5 s
async function loading(touch) {
  const viewport = touch ? { width: 390, height: 844 } : { width: 1280, height: 720 }, ctx = await browser.newContext({ viewport, hasTouch: touch, isMobile: touch, offline: true });
  try {
    const page = await ctx.newPage(); await page.setContent('<body style="margin:0"><iframe sandbox="allow-scripts allow-pointer-lock" style="border:0;width:100vw;height:100vh"></iframe>');
    const [f] = await Promise.all([page.waitForEvent('framenavigated', { predicate: fr => fr.url() === 'about:srcdoc' }), page.locator('iframe').evaluate((el, code) => { el.srcdoc = code; }, html)]); await f.waitForLoadState();
    let worst = 0; const t0 = Date.now(); while (Date.now() - t0 < 30000) { const t = Date.now(); const done = await f.evaluate(() => document.getElementById('load').hidden); worst = Math.max(worst, Date.now() - t); if (done) break; await wait(50); }
    for (let i = 0; i < 10; i++) { const t = Date.now(); await f.evaluate(() => 1); worst = Math.max(worst, Date.now() - t); await wait(100); }   // and the first frames
    return worst;
  } finally { await ctx.close(); }
}
for (const touch of [false, true]) { const ms = await limit(loading(touch), 60000, 'loading').catch(e => (ok('loading', false, e.message), 99999)); ok(`page answers while loading, ${touch ? '390x844' : '1280x720'}, no graphics card`, ms < 2500, `longest wait ${ms} ms`); }
for (const touch of [false, true]) { try { await limit(checkLaunch(browser, html, touch), 60000, 'launch'); ok(`checkLaunch ${touch ? '390x844 touch' : '1280x720 mouse'}`, true); } catch (e) { ok(`checkLaunch ${touch ? '390x844 touch' : '1280x720 mouse'}`, false, e.message); } }

// ---------- helpers for the longer tests: the same sandboxed, offline frame, plus probes ----------
// IUArena imitation and a sound probe, installed only inside the game frame by the test
const probe = seed => {
  if (location.href !== 'about:srcdoc') return;
  const AC = globalThis.AudioContext; if (AC) for (const k of ['createOscillator', 'createBufferSource']) { const o = AC.prototype[k]; AC.prototype[k] = function (...a) { globalThis.__snd = (globalThis.__snd || 0) + 1; globalThis.__acState = this.state; return o.apply(this, a); }; }
  if (!seed) return;
  const store = new Map(Object.entries(seed.store || {})), on = {};
  globalThis.__iu = { store, writes: 0 };
  globalThis.__iuEmit = (e, p) => { for (const h of on[e] || []) h(p); };
  globalThis.IUArena = {
    storage: { getItem: k => { const v = store.has(k) ? store.get(k) : null; return seed.async ? Promise.resolve(v) : v; }, setItem: (k, v) => { store.set(k, String(v)); globalThis.__iu.writes++; setTimeout(() => globalThis.__iuEmit('saved', { rev: globalThis.__iu.writes }), 0); return seed.async ? Promise.resolve() : undefined; } },
    on: (e, h) => { (on[e] ||= []).push(h); },
    join: () => globalThis.__iuRelay?.('join', ''),
    send: d => globalThis.__iuRelay?.('send', JSON.stringify(d)),
  };
};
async function open(touch, seed = null, relay = null, sandbox = 'allow-scripts allow-pointer-lock', b = browser) {
  const viewport = touch ? { width: 390, height: 844 } : { width: 1280, height: 720 };
  const ctx = await b.newContext({ viewport, hasTouch: touch, isMobile: touch, offline: true, serviceWorkers: 'block' });
  const page = await ctx.newPage(), errors = [];
  page.setDefaultTimeout(15000);
  page.on('pageerror', e => errors.push('pageerror ' + e.message)); page.on('console', m => { if (m.type() === 'error') errors.push('console ' + m.text()); });
  page.on('dialog', d => { errors.push('dialog'); d.dismiss().catch(() => {}); });
  await ctx.route('**/*', route => { errors.push('external ' + route.request().url()); return route.abort(); });
  await ctx.addInitScript(probe, seed);
  if (relay) await page.exposeBinding('__iuRelay', (src, kind, data) => relay(kind, data));
  await page.setContent(`<meta name="viewport" content="width=device-width, initial-scale=1"><body style="margin:0"><iframe sandbox="${sandbox}" style="border:0;width:100vw;height:100vh"></iframe>`);
  const [f] = await Promise.all([page.waitForEvent('framenavigated', { predicate: fr => fr.url() === 'about:srcdoc' }), page.locator('iframe').evaluate((el, code) => { el.srcdoc = code; }, html)]);
  await f.waitForLoadState();
  const T = (m, ...a) => f.evaluate(([m, a]) => globalThis.IUArenaTest[m](...a), [m, a]);
  return { ctx, page, f, errors, T, viewport, touch };
}
const until = async (fn, ms, step = 250) => { const end = Date.now() + ms; while (Date.now() < end) { if (await fn()) return true; await wait(step); } return false; };
const ready = w => until(async () => !(await w.f.evaluate(() => { const l = document.getElementById('load'); return l && !l.hidden; })), 60000);
const tap = async (w, sel) => { const b = await w.f.locator(sel).first().boundingBox(); if (!b) return false; const x = b.x + b.width / 2, y = b.y + b.height / 2; if (w.touch) await w.page.touchscreen.tap(x, y); else await w.page.mouse.click(x, y); return true; };
const visible = (w, sel) => w.f.evaluate(sel => { const e = document.querySelector(sel); if (!e) return false; const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && r.left >= -1 && r.top >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1; }, sel);
const num = s => Object.fromEntries([...String(s).matchAll(/(\w+) (\d+)/g)].map(m => [m[1], +m[2]]));

// ---------- 3. the mouse: caught on a click, turning past both screen edges, Escape, caught again ----------
const yaw = async w => +String(await w.T('view')).match(/-?\d+\.\d+/)[0];
async function mouse(sandbox) {
  const refused = !sandbox.includes('allow-pointer-lock'), name = refused ? 'page that refuses the mouse catch' : 'mouse catch';
  const w = await open(false, { store: { 'progress.v1': JSON.stringify({ v: 1, save: { set: { bots: 0 } } }) } }, null, sandbox);
  try {
    await ready(w); await tap(w, '#play'); await until(async () => (await w.T('state')).startsWith('arena'), 15000); await wait(600);
    const v0 = await w.T('view'); ok(`${name}: a click on the start button ${refused ? 'leaves the mouse free' : 'catches the mouse'}`, refused ? /free, the page may not/.test(v0) : /caught/.test(v0), v0);
    const { width: W, height: H } = w.viewport;
    // caught: the mouse moves on past the edge of the screen. Free: it rests at the edge, which keeps turning
    const sweep = async dir => { const a = await yaw(w); await w.page.mouse.move(W / 2, H / 2); for (let i = 1; i <= 12; i++) { await w.page.mouse.move(refused ? clampX(W / 2 + dir * i * 60, W) : W / 2 + dir * i * 160, H / 2); await wait(30); } if (refused) await wait(1500); return (await yaw(w)) - a; };
    const clampX = (x, W) => Math.max(1, Math.min(W - 2, x));
    const right = await sweep(1), left = await sweep(-1), edge = W / 2 * .0023;      // how far half a screen of mouse turns the camera
    ok(`${name}: the camera turns both ways, further than the screen edge`, right < -edge && left > edge, `right ${right.toFixed(2)}, left ${left.toFixed(2)} (half a screen is ${edge.toFixed(2)})`);
    await w.page.keyboard.press('Escape'); await wait(500);
    const s1 = await w.T('state'), v1 = await w.T('view'); ok(`${name}: Escape lets the mouse go and opens the menu`, s1 === 'arena, menu' && /free/.test(v1), `${s1}; ${v1}`);
    await w.page.mouse.click(40, H / 2); await wait(600);
    const s2 = await w.T('state'), v2 = await w.T('view'); ok(`${name}: a click in the arena goes back to the fight${refused ? '' : ' and catches the mouse again'}`, s2 === 'arena' && (refused || /caught/.test(v2)), `${s2}; ${v2}`);
    // the browser itself reports the refusal once in the console; the game must not ask again and again
    const own = w.errors.filter(e => /Blocked pointer lock/.test(e)), other = w.errors.filter(e => !own.includes(e));
    ok(`${name}: no errors`, !other.length && own.length <= (refused ? 1 : 0), other.length ? other.slice(0, 3).join(' | ') : refused ? `the browser's own refusal message ${own.length} time(s), asked once` : '');
  } catch (e) { ok(name, false, e.message); } finally { await w.ctx.close(); }
}
await limit(mouse('allow-scripts allow-pointer-lock'), 120000, 'mouse').catch(e => ok('mouse catch', false, e.message));
await limit(mouse('allow-scripts'), 120000, 'mouse refused').catch(e => ok('mouse refused', false, e.message));

// ---------- 4. a real round on both screens ----------
async function round(touch) {
  const name = touch ? '390x844 touch' : '1280x720 mouse', w = await open(touch, { store: {} }, null, undefined, gpu);
  try {
    await ready(w); const p0 = num(await w.T('progress'));
    ok(`${name}: title buttons visible`, await visible(w, '#play') && await visible(w, '#tshop') && await visible(w, '.onl'));
    await tap(w, '#play'); await until(async () => (await w.T('state')).startsWith('arena'), 15000);
    ok(`${name}: start button enters the arena`, (await w.T('state')).startsWith('arena'), await w.T('state'));
    const need = touch ? ['#pad [data-k=L]', '#pad [data-k=block]', '#pad [data-k=jump]', '#shopb', '#menub', '#lockb'] : ['#shopb', '#menub', '#hud'];
    const hidden = []; for (const s of need) if (!(await visible(w, s))) hidden.push(s); ok(`${name}: game buttons on screen`, !hidden.length, hidden.join(' '));
    // fight: lock on to the nearest fighter, walk at them, attack. Bots wander, so it can take a while to reach one
    const t0 = Date.now(); let lastS = 0;
    while (Date.now() - t0 < 90000) {
      if (touch) { await tap(w, '#lockb'); for (let i = 0; i < 6; i++) { await tap(w, '#pad [data-k=L]'); await wait(120); } await tap(w, '#pad [data-k=K]'); }
      else { await w.page.keyboard.press('KeyC'); await w.page.keyboard.down('KeyW'); for (let i = 0; i < 6; i++) { await w.page.keyboard.press('KeyJ'); await wait(110); } await w.page.keyboard.up('KeyW'); await w.page.keyboard.press('KeyE'); }
      const p = num(await w.T('progress')); if (p.xp !== p0.xp || p.level !== p0.level || p.coins !== p0.coins) { lastS = Date.now() - t0; break; }
    }
    const p1 = num(await w.T('progress'));
    ok(`${name}: hits pay xp or coins`, p1.xp !== p0.xp || p1.level !== p0.level || p1.coins !== p0.coins, `before ${JSON.stringify(p0)} after ${JSON.stringify(p1)}${lastS ? `, after ${(lastS / 1000).toFixed(1)} s` : ', nothing in 90 s'}`);
    const snd = await w.f.evaluate(() => [globalThis.__snd || 0, globalThis.__acState || 'none']);
    ok(`${name}: sound plays`, snd[0] > 0 && snd[1] === 'running', `${snd[0]} sounds, audio ${snd[1]}`);
    // stand still until a bot knocks us out, then the game must put us back in by itself
    let ko = false, back = false; const t1 = Date.now();
    while (Date.now() - t1 < 150000 && !back) { const s = await w.T('state'); if (s === 'knocked out') ko = true; else if (ko && s.startsWith('arena')) back = true; await wait(400); }
    ok(`${name}: knocked out, then back in the fight`, ko && back, ko ? back ? `${((Date.now() - t1) / 1000).toFixed(0)} s` : 'did not come back' : 'nobody knocked us out within 150 s');
    ok(`${name}: page no wider than the screen`, !(await w.f.evaluate(() => document.documentElement.scrollWidth > innerWidth + 5)));
    const saved = w.f.evaluate(() => globalThis.__iu.writes); ok(`${name}: progress written to IUArena.storage`, (await saved) > 0, `${await saved} writes`);
    ok(`${name}: no errors, dialogs or outside requests`, !w.errors.length, w.errors.slice(0, 3).join(' | '));
  } catch (e) { ok(`${name}: round`, false, e.message); } finally { await w.ctx.close(); }
}
await limit(round(false), 320000, 'round 1280').catch(e => ok('round 1280', false, e.message));
await limit(round(true), 320000, 'round 390').catch(e => ok('round 390', false, e.message));

// ---------- 5. progress survives a new window ----------
for (const async of [false, true]) {
  const tag = async ? 'storage answering with promises' : 'storage answering at once';
  try {
    const rich = JSON.stringify({ v: 1, save: { coins: 5000, set: { bots: 0 } } });   // enough coins to buy something
    const a = await open(false, { store: { 'progress.v1': rich }, async }); await ready(a); const p0 = await a.T('progress');
    await tap(a, '#play'); await until(async () => (await a.T('state')).startsWith('arena'), 15000);
    await a.f.evaluate(() => document.querySelector('#shopb').click()); await wait(400);
    // buy the first weapon the coins can pay for, the way a player does
    const bought = await a.f.evaluate(() => { const b = [...document.querySelectorAll('#list [data-a^="weap:"]')].find(b => !b.disabled); if (!b) return ''; b.click(); return b.dataset.a; });
    await a.f.evaluate(() => document.querySelector('#shop .x').click());
    const pa = await a.T('progress'); await a.T('save'); const raw = await a.f.evaluate(() => globalThis.__iu.store.get('progress.v1')); await a.ctx.close();
    const b = await open(false, { store: { 'progress.v1': raw }, async }); const pb = await b.T('progress');
    ok(`progress changed by a purchase (${tag})`, !!bought && pa !== p0, `${p0} -> ${pa}`);
    ok(`progress back in a clean window (${tag})`, pa === pb && !!raw, `${bought ? 'bought ' + bought.slice(5) + ', ' : ''}saved "${pa}", new window "${pb}"`);
    ok(`progress.v1 is versioned JSON (${tag})`, (() => { try { const o = JSON.parse(raw); return o.v === 1 && typeof o.save === 'object'; } catch { return false; } })());
    await b.ctx.close();
  } catch (e) { ok(`progress (${tag})`, false, e.message); }
}
// broken or forged progress is checked on load
try {
  const forged = JSON.stringify({ v: 1, save: { lvl: -5, xp: 'x', coins: 1e99, owned: ['nope', 'katana'], weapon: 'nope', ups: { power: 999 }, name: '<b>bad</b>', set: { bots: 99 } } });
  const c = await open(false, { store: { 'progress.v1': forged } }); const pc = num(await c.T('progress'));
  ok('forged progress is cleaned on load', pc.level === 1 && pc.xp === 0 && pc.coins <= 1e9 && pc.weapons === 2, JSON.stringify(pc)); await c.ctx.close();
  const d = await open(false, { store: { 'progress.v1': '{oops' } }); ok('broken progress starts fresh', num(await d.T('progress')).level === 1); await d.ctx.close();
} catch (e) { ok('forged progress', false, e.message); }

// ---------- 6. online play, against a LOCAL IMITATION of IUArena rooms ----------
try {
  const room = new Map(), packs = [], sizes = [], times = new Map(); let replayB = null;
  const emit = async (w, e, p) => { w.q = (w.q || Promise.resolve()).then(() => w.f.evaluate(([e, p]) => globalThis.__iuEmit(e, p), [e, p]).catch(() => {})); return w.q; };
  const roster = () => { const players = [...room.keys()].map(id => ({ id })); for (const [id, w] of room) emit(w, 'room', { self: { id }, players }); };
  const relay = id => (kind, data) => {
    const w = members.get(id); if (kind === 'join') { room.set(id, w); roster(); return; }
    if (!room.has(id)) return; sizes.push(data.length); const t = times.get(id) || []; t.push(Date.now()); times.set(id, t); packs.push({ from: id, data });
    for (const [o, ow] of room) if (o !== id) emit(ow, 'message', { from: id, data: JSON.parse(data) });
  };
  const members = new Map(), quiet = { 'progress.v1': JSON.stringify({ v: 1, save: { set: { bots: 0 } } }) };
  const A = await open(false, { store: quiet }, relay('A')); members.set('A', A); const B = await open(false, { store: quiet }, relay('B')); members.set('B', B);
  await ready(A); await ready(B);
  await A.T('join'); await B.T('join'); await wait(2500);
  const seen = w => w.f.evaluate(() => document.getElementById('net').textContent);
  ok('[imitation] two players see each other', /2 players/.test(await seen(A)) && /2 players/.test(await seen(B)), `A: "${await seen(A)}", B: "${await seen(B)}"`);
  const r0 = await B.T('received'); await wait(1500); const sent = await A.T('send'); await until(async () => (await B.T('received')) > r0, 5000);
  const r1 = await B.T('received'); ok('[imitation] an action of the first reaches the second', sent && r1 > r0, `received ${r0} -> ${r1}`);
  // send every pack from A again: nothing may count twice
  for (const p of packs.filter(p => p.from === 'A')) await emit(B, 'message', { from: 'A', data: JSON.parse(p.data) }); await wait(800);
  const r2 = await B.T('received'); ok('[imitation] repeated packs are ignored', r2 === r1, `received ${r1} -> ${r2}`);
  const rate = Math.max(...[...times.values()].map(t => { let best = 0; for (let i = 0; i < t.length; i++) { let n = 0; for (let j = i; j < t.length && t[j] - t[i] < 1000; j++) n++; best = Math.max(best, n); } return best; }));
  ok('[imitation] at most 20 messages a second, each under 4 KiB', rate <= 20 && Math.max(...sizes) < 4096, `busiest second ${rate}, biggest ${Math.max(...sizes)} bytes, ${sizes.length} packs`);
  // A leaves, then comes back in a new window (new session)
  room.delete('A'); roster(); await until(async () => !/2 players/.test(await seen(B)), 20000); ok('[imitation] the second sees the first leave', !/2 players/.test(await seen(B)), `B: "${await seen(B)}"`);
  await A.ctx.close(); const A2 = await open(false, { store: quiet }, relay('A')); members.set('A', A2); await ready(A2); await A2.T('join'); await wait(2500);
  ok('[imitation] the first comes back', /2 players/.test(await seen(B)) && /2 players/.test(await seen(A2)), `B: "${await seen(B)}"`);
  const r3 = await B.T('received'); await A2.T('send'); await until(async () => (await B.T('received')) > r3, 5000); ok('[imitation] actions after coming back arrive', (await B.T('received')) > r3);
  const errs = [...A2.errors, ...B.errors]; ok('[imitation] no errors', !errs.length, errs.slice(0, 3).join(' | '));
  await A2.ctx.close(); await B.ctx.close();
} catch (e) { ok('[imitation] online play', false, e.message); }

await browser.close(); await gpu.close();
console.log(`\n${results.length - failed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
