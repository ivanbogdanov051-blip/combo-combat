// The demo for the IU Arena video, in the exact Arena build (arena/). Run: npm run test:demo  (or npm run test:arena)
//  - with globalThis.IUArenaRecording === true set before the start, IUArenaDemo appears within 5 s and follows the scheme
//  - draw() goes through every scene from frame 0 and every frame in order; each call gives an opaque 1280x720 canvas
//  - two runs in two fresh browsers give the same frames (a hash of every pixel of every frame)
//  - nothing is saved, nothing goes online; without the flag there is no demo and the game starts as always
// Frames at the start, middle and end of each scene are kept in tests/out/demo to look at the cuts.
// Drawing all 840 frames twice on the processor (SwiftShader) takes about an hour, so the two full runs use the same
// Playwright Chromium with this computer's graphics card, as a recording machine would. DEMO_CLEAN=1 runs them without it.
// Each full run gets a browser of its own: a graphics card may round a shader it has just compiled one level
// differently from the same shader taken from the browser's cache, so two runs in one browser can differ by 1 in a channel.
// The schema checks, the 5 s, the normal start and a short run of every scene always use the clean Chromium.
import { chromium } from 'playwright-core';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve } from './serve.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..'), shots = join(root, 'tests', 'out', 'demo');
rmSync(shots, { recursive: true, force: true }); mkdirSync(shots, { recursive: true });
const results = []; let failed = 0;
const ok = (name, pass, note = '') => { results.push(`${pass ? 'PASS' : 'FAIL'}  ${name}${note ? '  ' + note : ''}`); if (!pass) failed++; console.log(results.at(-1)); };
const EFFECTS = ['engine', 'pass', 'boost', 'switch', 'ring', 'jump', 'hit', 'finish', 'skid', 'lift', 'block', 'bridge', 'blade'];

const srv = await serve(root), exe = process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {};
const clean = await chromium.launch(exe), fresh = () => chromium.launch(process.env.DEMO_CLEAN ? exe : { ...exe, args: ['--use-angle=d3d11'] });
// the IUArena imitation counts writes: the demo must not make any
const setup = rec => {
  if (rec) globalThis.IUArenaRecording = true;
  const store = new Map([['progress.v1', JSON.stringify({ v: 1, save: { coins: 123, lvl: 2 } })]]);
  globalThis.__iu = { store, writes: 0, joins: 0, sends: 0 };
  globalThis.IUArena = { storage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => { globalThis.__iu.writes++; store.set(k, String(v)); } }, on: () => {}, join: () => { globalThis.__iu.joins++; }, send: () => { globalThis.__iu.sends++; } };
};
async function open(b, rec = true) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, serviceWorkers: 'block' }), p = await ctx.newPage(), errors = [];
  p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await ctx.route('**/*', r => r.request().url().startsWith(srv.url) ? r.continue() : (errors.push('external ' + r.request().url()), r.abort()));
  await ctx.addInitScript(setup, rec); const t0 = Date.now(); await p.goto(srv.url + 'arena/index.html', { waitUntil: 'commit' });
  const found = await p.waitForFunction(() => !!globalThis.IUArenaDemo, null, { timeout: rec ? 5000 : 3000, polling: 50 }).then(() => Date.now() - t0, () => -1);
  return { ctx, p, errors, found };
}
// frames of one run: a hash of all pixels of each, opaque or not, size
const run = (w, plan, keep) => w.p.evaluate(async ([plan, keep]) => {
  const out = [], D = globalThis.IUArenaDemo;
  for (const [s, count, n] of plan) for (let f = 0; f < n; f++) {
    const c = await D.draw(s, f, count), x = document.createElement('canvas'); x.width = c.width; x.height = c.height; const g = x.getContext('2d'); g.drawImage(c, 0, 0);
    const d = new Uint32Array(g.getImageData(0, 0, x.width, x.height).data.buffer); let h = 2166136261, opaque = true; for (let i = 0; i < d.length; i++) { h = Math.imul(h ^ d[i], 16777619); if (d[i] >>> 24 !== 255) opaque = false; }
    out.push({ s, f, h: h >>> 0, opaque, canvas: c instanceof HTMLCanvasElement, w: c.width, ht: c.height, png: keep.some(([a, b]) => a === s && b === f) ? x.toDataURL('image/png') : null });
  }
  return out;
}, [plan, keep]);

// ---------- the scheme ----------
const a = await open(clean);
ok('IUArenaDemo is there within 5 s of the start', a.found >= 0 && a.found <= 5000, a.found < 0 ? 'not found' : `${a.found} ms`);
const D = await a.p.evaluate(() => JSON.parse(JSON.stringify({ ...globalThis.IUArenaDemo, draw: typeof globalThis.IUArenaDemo.draw })));
const scenes = D.scenes || [], beats = scenes.reduce((s, q) => s + q.beats, 0), frames = Math.round(beats * 1800 / D.bpm);
ok('bpm is a whole number from 96 to 182, music is described', Number.isInteger(D.bpm) && D.bpm >= 96 && D.bpm <= 182 && typeof D.music === 'string' && D.music.length > 10, `${D.bpm} BPM`);
ok('5 to 32 scenes, acts 0 to 3 in order and all four', scenes.length >= 5 && scenes.length <= 32 && scenes.every((q, i) => i === 0 || q.act >= scenes[i - 1].act) && [0, 1, 2, 3].every(x => scenes.some(q => q.act === x)) && scenes[0].act === 0, scenes.map(q => q.act).join(''));
const bad = scenes.filter(q => !/^[a-z0-9-]{1,28}$/.test(q.tag) || !Number.isInteger(q.beats) || q.beats < 1 || q.beats > 24 || typeof q.action !== 'string' || !q.action || !Array.isArray(q.cues) || q.cues.length > 15 || q.cues.some(c => !Array.isArray(c) || c.length !== 2 || !(c[0] >= 0 && c[0] < q.beats) || !EFFECTS.includes(c[1])));
ok('every scene: tag, beats 1-24, action, at most 15 cues inside the scene with known effects', !bad.length && D.draw === 'function', bad.map(q => q.tag).join(', ') || scenes.map(q => `${q.tag} ${q.beats}`).join(', '));
ok('25 to 30 seconds at 30 frames a second', frames >= 750 && frames <= 900, `${beats} beats, ${frames} frames, ${(frames / 30).toFixed(1)} s`);
let edge = 0; const plan = scenes.map((q, i) => { const s = Math.round(edge * 1800 / D.bpm); edge += q.beats; const n = Math.round(edge * 1800 / D.bpm) - s; return [i, n, n]; });

// ---------- a short run of every scene in the clean browser ----------
const short = plan.map(([i, count]) => [i, count, 4]), r0 = await run(a, short, []);
ok('clean Chromium: every scene draws opaque 1280x720 canvases', r0.every(x => x.canvas && x.opaque && x.w === 1280 && x.ht === 720), `${r0.length} frames, ${new Set(r0.map(x => x.h)).size} different`);
const saved = await a.p.evaluate(() => [globalThis.__iu.writes, globalThis.__iu.joins, globalThis.__iu.sends, globalThis.__iu.store.get('progress.v1')]);
ok('the demo saves nothing and goes nowhere online', saved[0] === 0 && saved[1] === 0 && saved[2] === 0 && JSON.parse(saved[3]).save.coins === 123, `writes ${saved[0]}, joins ${saved[1]}, sends ${saved[2]}`);
ok('no errors in the clean run', !a.errors.length, a.errors.slice(0, 3).join(' | ')); await a.ctx.close();

// ---------- without the flag: no demo, the normal game ----------
const nf = await open(clean, false); await nf.p.waitForFunction(() => document.getElementById('load').hidden, null, { timeout: 120000, polling: 200 }).catch(() => {});
const normal = await nf.p.evaluate(async () => ({ demo: 'IUArenaDemo' in globalThis, title: !document.getElementById('title').hidden && !document.body.classList.contains('demo'), state: globalThis.IUArenaTest.state(), coins: await globalThis.IUArenaTest.progress() }));
ok('without the flag there is no demo and the game starts as always', !normal.demo && normal.title && normal.state === 'title', `${normal.state}, ${normal.coins}`);
await nf.ctx.close();

// ---------- two full runs, every frame of every scene in order ----------
const keep = plan.flatMap(([i, n]) => [[i, 0], [i, n >> 1], [i, n - 1]]), t0 = Date.now();
let full = await fresh(); const b1 = await open(full), run1 = await run(b1, plan, keep), e1 = b1.errors; await b1.ctx.close(); await full.close();
full = await fresh(); const b2 = await open(full), run2 = await run(b2, plan, []), e2 = b2.errors; await b2.ctx.close(); await full.close();
for (const x of run1) if (x.png) writeFileSync(join(shots, `scene${x.s}-${scenes[x.s].tag}-${String(x.f).padStart(3, '0')}.png`), Buffer.from(x.png.split(',')[1], 'base64'));
ok(`full run: ${frames} frames, all opaque HTMLCanvasElement 1280x720`, run1.length === frames && run1.every(x => x.canvas && x.opaque && x.w === 1280 && x.ht === 720), `${run1.length} frames in ${((Date.now() - t0) / 1000).toFixed(0)} s for two runs${process.env.DEMO_CLEAN ? '' : ' (graphics card)'}`);
const same = run1.filter((x, i) => run2[i] && run2[i].h === x.h).length;
ok('two runs give the same frames', same === run1.length, `${same} of ${run1.length} frames identical`);
const still = run1.filter((x, i) => i && x.s === run1[i - 1].s && x.h === run1[i - 1].h).length;
ok('the picture moves: almost no frame repeats the one before', still < frames * .02, `${still} repeated frames`);
ok('no errors in the full runs', !e1.length && !e2.length, [...e1, ...e2].slice(0, 3).join(' | '));

await clean.close(); await srv.close();
console.log(`\n${results.length - failed} passed, ${failed} failed. Frames at the cuts: tests/out/demo`);
process.exit(failed ? 1 : 0);
