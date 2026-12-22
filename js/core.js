// Shared state and small helpers. Every module hangs its public API on G.
import * as THREE from '../lib/three.js';
import { IU } from './env.js';
import { DEMO } from './seed.js';

export const G = {
  mobile: matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches || /Android|iPhone|iPad/i.test(navigator.userAgent),
  time: 0, fighters: new Map(), me: null, playing: false, slow: 0, owner: true, drawn: 0,
};
export const S = 1.2;                       // how tall the character is compared to the original one
export const ARENA = 32, GRAV = 26, SLOTS = 5;
export const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const rand = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const pick = a => a[Math.random() * a.length | 0];
export const smooth = t => t * t * (3 - 2 * t);
export const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
export const r2 = v => Math.round(v * 100) / 100;
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const $ = id => document.getElementById(id);
export function rng(a) { return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// Delayed work that runs on game time, so slow motion also slows it down.
const tasks = [];
G.after = (s, fn) => tasks.push({ t: G.time + s, fn });
G.clearTasks = () => { tasks.length = 0; };
G.runTasks = () => { for (let i = tasks.length - 1; i >= 0; i--) if (tasks[i].t <= G.time) tasks.splice(i, 1)[0].fn(); };

const DEF = {
  name: 'Fighter' + (100 + Math.random() * 900 | 0), color: '#2fb8b0', xp: 0, lvl: 1, coins: 60, weapon: 'iron', owned: ['iron'], ups: {}, moves: {}, abils: {}, equip: [], looks: {}, wear: {}, fins: {}, fin: null,
  kills: 0, deaths: 0, bestCombo: 0, bestStreak: 0, tips2: 0,
  set: { quality: 'auto', vol: .7, music: true, sens: 1, shake: true, bots: 5, view: 'third', chat: true },
};
// On the normal site progress lives in localStorage. The Arena build never touches browser storage: js/save.js loads it from IUArena.storage
let saved = {}; if (!IU && !DEMO) try { saved = JSON.parse(localStorage.getItem('combo-combat') || '{}'); } catch { /* broken or blocked storage: start fresh */ }
export { DEF };
G.save = { ...DEF, ...saved, set: { ...DEF.set, ...saved.set } };
G.save.equip = Array.from({ length: SLOTS }, (_, i) => G.save.equip[i] || null);
G.store = () => { if (G.demo) return; if (IU) { G.arenaStore?.(); return; } try { localStorage.setItem('combo-combat', JSON.stringify(G.save)); } catch { /* private mode */ } };
export const xpNeed = l => 90 + (l - 1) * 55;
