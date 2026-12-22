// Records the demo for the IU Arena video on this computer: every frame of arena/ as a PNG, in video/frames/.
// Run: npm run record:demo        Then put the frames and your music together with ffmpeg (the command is printed at the end).
// It opens the Arena build in Playwright's Chromium with globalThis.IUArenaRecording = true, so the game builds
// IUArenaDemo instead of the normal start, and calls draw() for every scene and frame in order. Nothing is saved,
// nothing goes online. The video/ folder is not committed (.gitignore). See IU-VIDEO.md.
import { chromium } from 'playwright-core';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve } from '../tests/serve.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..'), out = join(root, 'video', 'frames');
rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
const srv = await serve(root), b = await chromium.launch({ args: process.env.NO_GPU ? [] : ['--use-angle=d3d11'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
await p.route('**/*', r => r.request().url().startsWith(srv.url) ? r.continue() : r.abort());
await p.addInitScript(() => { globalThis.IUArenaRecording = true; });
await p.goto(srv.url + 'arena/index.html'); await p.waitForFunction(() => globalThis.IUArenaDemo, null, { timeout: 5000, polling: 50 });
const D = await p.evaluate(() => ({ bpm: IUArenaDemo.bpm, music: IUArenaDemo.music, scenes: IUArenaDemo.scenes }));
let edge = 0, k = 0; const cues = [], t0 = Date.now();
for (const [i, s] of D.scenes.entries()) {
  const a = Math.round(edge * 1800 / D.bpm); for (const [beat, fx] of s.cues) cues.push(`${((edge + beat) * 60 / D.bpm).toFixed(2)} s  ${fx}  (${s.tag})`); edge += s.beats; const n = Math.round(edge * 1800 / D.bpm) - a;
  for (let f = 0; f < n; f++) {
    const url = await p.evaluate(async ([i, f, n]) => (await IUArenaDemo.draw(i, f, n)).toDataURL('image/png'), [i, f, n]);
    writeFileSync(join(out, String(k++).padStart(4, '0') + '.png'), Buffer.from(url.split(',')[1], 'base64'));
  }
  console.log(`scene ${i + 1}/${D.scenes.length} ${s.tag}: ${n} frames`);
}
writeFileSync(join(root, 'video', 'cues.txt'), `${D.bpm} BPM. Music: ${D.music}\n\n` + cues.join('\n') + '\n');
await b.close(); await srv.close();
console.log(`\n${k} frames (${(k / 30).toFixed(1)} s) in video/frames, ${((Date.now() - t0) / 1000).toFixed(0)} s. Sound accents: video/cues.txt`);
console.log('Video with your music (music.wav next to package.json):\n  ffmpeg -framerate 30 -i video/frames/%04d.png -i music.wav -c:v libx264 -preset slow -crf 18 -pix_fmt yuv420p -r 30 -c:a aac -b:a 192k -ac 2 -ar 48000 -shortest -movflags +faststart video/trailer.mp4');
