// The demo for the IU Arena video (demo.js) has to give the same pictures every time it runs. It is wanted only when
// globalThis.IUArenaRecording === true was set before the game started, and then chance comes from a fixed seed from
// the very first line on, before any other part of the game runs. Normal play never changes anything here.
export const DEMO = globalThis.IUArenaRecording === true;
const mulberry = a => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const reseed = n => { if (DEMO) Math.random = mulberry(n); };
reseed(20261221);
