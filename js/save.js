// Progress: checked on every load, whatever it came from (versions, types, ranges, only things that exist).
// The normal site keeps it in localStorage (see core.js). The IU Arena build keeps it in IUArena.storage under
// progress.v1, and in memory when IUArena is missing (preview, local tests).
import { G, SLOTS, clamp, xpNeed, DEF } from './core.js';
import { IU } from './env.js';
import { WEAPONS, UPS, LEARN, ABILS, FINS, COLORS } from './data.js';
import { LOOKS, SLOTL, cleanWear } from './wardrobe.js';
import { makeName, validName } from './safe.js';

export const KEY = 'progress.v1', VER = 1;
const isObj = o => !!o && typeof o === 'object' && !Array.isArray(o);
const num = (v, a, b, d) => typeof v === 'number' && Number.isFinite(v) ? clamp(v, a, b) : d;
const int = (v, a, b, d) => Math.round(num(v, a, b, d));
const bool = (v, d) => typeof v === 'boolean' ? v : d;
const oneOf = (v, list, d) => list.includes(v) ? v : d;
const flags = (o, ok) => { const r = {}; if (isObj(o)) for (const k of Object.keys(o)) if (Object.hasOwn(ok, k) && o[k]) r[k] = 1; return r; };
const text = s => typeof s === 'string' ? s.replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, '').trim().slice(0, 16) : '';

export function clean(o) {
  if (!isObj(o)) o = {}; const set = isObj(o.set) ? o.set : {}, D = DEF.set, s = {};
  s.name = IU ? (validName(o.name) ? o.name : makeName()) : text(o.name) || DEF.name;
  s.color = COLORS.includes(o.color) ? o.color : DEF.color;
  s.lvl = int(o.lvl, 1, 999, 1); s.xp = int(o.xp, 0, xpNeed(s.lvl) - 1, 0); s.coins = int(o.coins, 0, 1e9, DEF.coins);
  const own = Array.isArray(o.owned) ? o.owned : []; s.owned = ['iron', ...own].filter((k, i, a) => typeof k === 'string' && Object.hasOwn(WEAPONS, k) && a.indexOf(k) === i);
  s.weapon = s.owned.includes(o.weapon) ? o.weapon : 'iron';
  s.ups = {}; if (isObj(o.ups)) for (const k in UPS) { const l = int(o.ups[k], 0, UPS[k].max, 0); if (l) s.ups[k] = l; }
  s.moves = flags(o.moves, LEARN); s.abils = flags(o.abils, ABILS); s.looks = flags(o.looks, LOOKS); s.fins = flags(o.fins, FINS);
  const eq = Array.isArray(o.equip) ? o.equip : []; s.equip = Array.from({ length: SLOTS }, (_, i) => { const k = eq[i]; return typeof k === 'string' && Object.hasOwn(ABILS, k) && (s.abils[k] || !ABILS[k].cost) && eq.indexOf(k) === i ? k : null; });
  const w = cleanWear(o.wear); s.wear = {}; for (const sl of SLOTL) { const id = w[sl]; if (id && (s.looks[id] || !LOOKS[id].cost)) s.wear[sl] = id; }
  s.fin = typeof o.fin === 'string' && s.fins[o.fin] ? o.fin : null;
  for (const k of ['kills', 'deaths', 'bestCombo', 'bestStreak']) s[k] = int(o[k], 0, 1e9, 0); s.tips2 = int(o.tips2, 0, 9, 0);
  if (['low', 'medium', 'high'].includes(o.autoQ)) s.autoQ = o.autoQ;
  s.set = { quality: oneOf(set.quality, ['auto', 'low', 'medium', 'high'], D.quality), vol: num(set.vol, 0, 1, D.vol), music: bool(set.music, D.music), sens: num(set.sens, .3, 2.5, D.sens), shake: bool(set.shake, D.shake), bots: oneOf(set.bots, [0, 1, 3, 5, 7], D.bots), view: oneOf(set.view, ['third', 'first'], D.view), chat: bool(set.chat, D.chat) };
  return s;
}
// replace the contents of G.save in place: other modules keep a reference to it and to G.save.set
G.applySave = o => { const c = clean(o), set = G.save.set; for (const k of Object.keys(G.save)) delete G.save[k]; Object.assign(set, c.set); Object.assign(G.save, c, { set }); };

// ---------- IU Arena storage ----------
const iu = IU ? globalThis.IUArena : null, memory = new Map();
const read = key => iu ? iu.storage.getItem(key) : memory.get(key);
const write = (key, value) => iu ? iu.storage.setItem(key, value) : memory.set(key, value);
let timer = 0;
export const S = G.saves = { rev: null, at: 0 };
export async function loadArena() {
  let o = null; try { const raw = await read(KEY); o = typeof raw === 'string' ? JSON.parse(raw) : null; } catch { /* nothing usable */ }
  G.applySave(isObj(o) && o.v === VER ? o.save : {});
}
// write now. Normal saves wait a moment, so a burst of rewards makes one write
export async function flush() { if (G.demo) return; clearTimeout(timer); timer = 0; try { await write(KEY, JSON.stringify({ v: VER, save: G.save })); S.at = Date.now(); } catch (e) { console.warn('progress was not saved', e); } }
if (IU) {
  G.arenaStore = () => { if (!timer) timer = setTimeout(flush, 900); };
  iu?.on?.('saved', ({ rev } = {}) => { S.rev = rev; });
  addEventListener('pagehide', () => { if (timer) flush(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && timer) flush(); });
}
