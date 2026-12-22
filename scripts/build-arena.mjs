// Builds the IU Arena version into arena/: index.html, style.css and one game.js without imports.
// The normal site (index.html + js/ modules, GitHub Pages) stays as it is. Run: npm run build:arena
// Differences in the Arena build (see js/env.js, IU = true):
// - multiplayer through IUArena rooms (js/net-iu.js) instead of PeerJS, and only when the player picks it
// - progress in IUArena.storage (progress.v1) instead of localStorage
// - no typing: a name from word lists, ready chat phrases, no room names or share links
// - no favicon, no background worker, no fullscreen request, no reading or changing the address
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..'), out = join(root, 'arena');
mkdirSync(out, { recursive: true });

// ---------- script ----------
// net.js (PeerJS) becomes net-iu.js, and env.js says IU = true, so the parts for the normal site drop out of the bundle
const swap = { name: 'arena', setup(b) { b.onResolve({ filter: /^\.\/net\.js$/ }, () => ({ path: join(root, 'js', 'net-iu.js') })); b.onLoad({ filter: /[\\/]js[\\/][\w-]+\.js$/ }, a => ({ contents: readFileSync(a.path, 'utf8').replace("import { IU } from './env.js';", ''), loader: 'js' })); } };
await build({ entryPoints: [join(root, 'js', 'main.js')], bundle: true, format: 'iife', target: 'es2022', minify: true, legalComments: 'none', charset: 'utf8', define: { IU: 'true' }, plugins: [swap], outfile: join(out, 'game.js'), logLevel: 'warning' });
const js = readFileSync(join(out, 'game.js'), 'utf8');

// ---------- page ----------
let html = readFileSync(join(root, 'index.html'), 'utf8');
const swaps = [
  [/<link rel="icon".*\r?\n/, ''],
  [/<label class="nm">Name<input id="name"[^>]*><\/label>/, '<div class="nm">Name<button id="nameb" type="button" title="Pick another name"></button></div>'],
  ['<button id="play" class="main">Enter the arena</button>', '<button id="play" class="main" type="button" data-iu-start>Enter the arena</button>\n  <button class="onl alt" type="button">Play online</button>'],
  [/<form id="say" hidden>.*?<\/form>/, '<div id="say" class="quick" hidden></div>'],
  [/<h5>Play with friends<\/h5>.*?<\/div>/s, '<h5>Play online</h5><p class="lead">Online rooms come from IU Arena and hold up to 8 players. Chat there is made of ready phrases. Until somebody comes, the bots fight you.</p>\n  <div class="room"><button id="go" class="onl" type="button">Play online</button></div>'],
  ['<script type="module" src="js/main.js"></script>', '<script src="game.js"></script>'],
];
for (const [a, b] of swaps) { const n = html.replace(a, b); if (n === html) throw new Error('index.html changed, the Arena build does not know this part any more: ' + a); html = n; }
writeFileSync(join(out, 'index.html'), html);
writeFileSync(join(out, 'style.css'), readFileSync(join(root, 'style.css')));

// ---------- what Arena does not allow ----------
const css = readFileSync(join(out, 'style.css'), 'utf8'), bad = [];
const rules = [
  [/<form|<input|<iframe|<textarea|<select|<a\s|<link rel="(?:icon|manifest|preconnect)|type="module"|\basync\b/i, html, 'index.html'],
  [/https?:\/\//, html, 'index.html'], [/@import|url\((?!["']?data:)/, css, 'style.css'],
  [/\bimport\s*\(|\bimport\s+[\w{*]|\beval\s*\(|new Function|\bWebSocket\b|\bfetch\s*\(|XMLHttpRequest|sendBeacon|\bWorker\s*\(|importScripts|\.src\s*=|src="\$\{|new Image\b|localStorage|sessionStorage|indexedDB|\blocation\.|history\.|window\.open|\.open\(|clipboard|requestFullscreen|\bpeerjs\b/i, js, 'game.js'],
];
for (const [re, text, file] of rules) { const m = text.match(re); if (m) bad.push(`${file}: ${m[0]} … ${text.slice(Math.max(0, m.index - 60), m.index + 60).replace(/\s+/g, ' ')}`); }
const size = ['index.html', 'style.css', 'game.js'].reduce((s, f) => s + statSync(join(out, f)).size, 0);
console.log(`arena/: 3 files, ${(size / 1024 / 1024).toFixed(2)} MiB`);
if (bad.length) { console.error('Not allowed in the Arena build:\n' + bad.join('\n')); process.exit(1); }
