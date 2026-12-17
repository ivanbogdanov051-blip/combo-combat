// One fighter: me, a bot or another player. `sim` fighters are controlled on this machine, the others follow messages.
import * as THREE from '../lib/three.js';
import { G, S, GRAV, V, clamp, lerp, rand, angDiff } from './core.js';
import { MOVES, TREE, NEXT, LEARN, WEAPONS, UPS, BOT } from './data.js';
import { EMO } from './emotes.js';
import { N, clip, attackPose, movePose, stunPose, dodgePose, LEFTY, BOTH, SPINS } from './anim.js';
import { Body, PER, MAXF } from './rig.js';
import { weaponModel } from './weapons.js';

const DEG = Math.PI / 180, a = V(), b = V(), c = V(), X = V(), Y = V(), Z = V(), m4 = new THREE.Matrix4(), tmp = new Float32Array(N), white = new THREE.Color(1, 1, 1);
const FALLBACK = { SW: 'K1', KM: 'K3', KT: 'K3', KH: 'H1', LLLH: 'H1', DH: 'H1', AH: 'A3', XA: 'H1', XC: 'H1', XE: 'L1', XF: 'H1', XG: 'K1', XH: 'L1', XI: 'K1', XJ: 'H1', XM: 'K3', XN: 'H2', XR: 'H2', XT: 'UP', YB: 'H1', YD: 'H1', YE: 'K1', YG: 'L1', YH: 'H1', YI: 'H1', YK: 'L1', YL: 'K1', YM: 'H1', YN: 'L1', YO: 'H1', YR: 'AK', YS: 'H1', YT: 'L1' };
// what the eyes must not see of their own body: head, upper arms, face
const HIDE = { 1: 1, 2: 1, 3: 1, 5: 1 }, FP = [.3, .2], BACK = -.12, fq = new THREE.Quaternion();
const TOK = { L: 'L', H: 'H', K: 'K' };

export class Fighter {
  constructor(o) {
    Object.assign(this, {
      id: '', owner: '', name: '?', color: '#2fb8b0', lvl: 1, weapon: 'iron', kind: 'net', sim: false, pos: V(), vel: V(), yaw: 0, dyaw: 0, hp: 100, maxHp: 100, guard: 100, rage: 0, st: 'free', stT: 0, dead: false, grounded: true, inp: {}, pv: {}, was: {}, ups: {}, moves: null, streak: 0, kills: 0,
      mv: null, mvId: '', mt: 0, T: [0, 0, 0, 0], str: '', hs: 0, flash: 0, ph: rand(6), block: false, blockT: -9, blockK: 0, stam: 2, dodgeT: -9, inv: 0, charge: 0, buf: null, taps: { L: [], K: [] }, jug: 0, pots: {}, dots: {}, cds: {}, hits: new Set(), dmgBy: new Map(), odT: 0, cryT: 0, ripT: 0, loops: 0, slot: -1, lastHurt: -9, slowT: 0, net: null, parryT: -9, parryCd: 0, ward: 0, wardT: 0, thornT: 0, hasteT: 0, hidT: 0, iceT: 0, fogT: 0, undieT: 0, pactT: 0, emo: '', emoT: 0, thrownT: 0,
    }, o);
    this.body = new Body(); this.pose = new Float32Array(N); this.fromP = new Float32Array(N); this.fade = 0; this.key = ''; this.tr = [{}, {}, {}];
    this.col = new THREE.Color(this.color); this.dark = this.col.clone().multiplyScalar(.42); this.glow = [0, 0, 0, 0]; this.ragAcc = 0; this.netP = this.pos.clone(); this.netV = V(); this.dx = 0; this.dz = 0; this.hx = 0; this.hz = 0;
    G.looks.setup(this); this.setWeapon(this.weapon); this.refit(); this.hp = o.hp ?? this.maxHp; this.makeTag(); this.stepAnim(0.016); this.draw(.016);
  }
  get W() { return WEAPONS[this.weapon]; }
  get od() { return this.odT > G.time; }
  mid(out) { return this.body.rag ? out.copy(this.body.J[0]) : out.copy(this.pos).setY(this.pos.y + 1.15); }
  setColor(h) { this.color = h; this.col.set(h); this.dark.copy(this.col).multiplyScalar(.42); G.looks.setup(this); this.drawTag(); }
  setWear(w) { this.wear = w; G.looks.setup(this); }
  setWeapon(id) { if (!WEAPONS[id]) id = 'iron'; this.weapon = id; if (this.wm) for (const g of this.wm) G.render.scene.remove(g); this.wm = weaponModel(id); for (const g of this.wm) G.render.scene.add(g); }
  up(k) { return (this.ups[k] || 0) * UPS[k].k; }
  has(p) { return this.pots[p] > G.time; }
  refit() { const old = this.maxHp; this.maxHp = Math.round((100 + (this.lvl - 1) * 3 + this.up('vital')) * (this.kind === 'bot' ? BOT.hp(this.lvl) : 1)); this.hp = this.dead ? 0 : Math.min(this.maxHp, this.hp + Math.max(0, this.maxHp - old)); this.maxGuard = 160 * (1 + this.up('guard')) * this.W.guard; this.guard = Math.min(this.guard, this.maxGuard); }
  speed() { return 10.6 * (1 + this.up('step')) * (this.has('swift') ? 1.18 : 1) * (this.od ? 1.12 : 1) * (this.hasteT > G.time ? 1.3 : 1) * (this.slowT > G.time ? .62 : 1); }
  power() { const bot = this.kind === 'bot'; let p = (bot ? (1 + (this.W.dmg - 1) * .25) * BOT.dmg(this.lvl) : this.W.dmg) * (1 + this.up('power')); if (this.W.fist && !bot) p *= 1 + Math.max(0, this.lvl - 5) * .03; if (this.has('rage')) p *= 1.25; if (this.od) p *= 1.3; if (this.cryT > G.time) p *= 1.25; if (this.pactT > G.time) p *= 1.35; return p; }
  get hid() { return this.hidT > G.time || this.fogT > G.time; }
  knows(id) { return !LEARN[id] || !this.moves || this.moves[id]; }
  free() { for (const g of this.wm) G.render.scene.remove(g); G.render.scene.remove(this.tag); this.tag.material.map.dispose(); this.tag.material.dispose(); }

  // ---------- name and health over the head ----------
  makeTag() { const k = this.tc = document.createElement('canvas'); k.width = 256; k.height = 72; const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; this.tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, alphaTest: .35, fog: false, toneMapped: false })); this.tag.scale.set(1.9, .535, 1); this.tag.renderOrder = 20; G.render.scene.add(this.tag); this.drawTag(); }
  drawTag() {
    if (!this.tc) return; const x = this.tc.getContext('2d'), p = clamp(this.hp / this.maxHp); x.clearRect(0, 0, 256, 72); x.textAlign = 'center'; x.lineJoin = 'round'; x.font = '700 25px "Segoe UI",system-ui,sans-serif'; x.lineWidth = 5; x.strokeStyle = 'rgba(10,12,16,.8)'; const s = `${this.lvl}  ${this.name}`; x.strokeText(s, 128, 30, 246); x.fillStyle = G.leader === this.id ? '#ffcf5a' : '#f2f4f6'; x.fillText(s, 128, 30, 246);
    x.fillStyle = 'rgba(10,12,16,.75)'; x.fillRect(40, 42, 176, 13); x.fillStyle = p > .5 ? '#7bd35f' : p > .25 ? '#ffb52e' : '#f2472f'; x.fillRect(42, 44, 172 * p, 9); this.tag.material.map.needsUpdate = true; this.tagHp = Math.round(this.hp);
  }

  // ---------- starting things ----------
  go(st, t = 0) { this.st = st; this.stT = t; if (st !== 'atk') { this.mv = null; this.charge = 0; } if (st !== 'free') this.setBlock(false); }
  setBlock(v) { if (v === this.block) return; this.block = v; if (v) { this.blockT = G.time; G.sfx('guard', this.pos, .35); } }
  timing(m) { const k = 1 / ((m.ab ? 1 : m.kick ? 1.12 : this.W.spd) * (this.od ? 1.12 : 1) * (this.hasteT > G.time && !m.parry ? 1.25 : 1) * (this.slowT > G.time && !m.parry ? .84 : 1)); return m.t.map(t => t * k); }
  // plays a move. Also called for other players when their message arrives
  start(id, o = {}) {
    const m = MOVES[id]; if (!m) return; this.go('atk'); this.mv = m; this.mvId = id; this.mt = o.late || 0; this.T = this.timing(m); this.hits.clear(); this.sub = -1; this.charge = 0; this.holding = !!m.hold && (o.hold ?? true); this.released = !m.hold; this.n = (this.n || 0) + 1; this.sw = false; this.lv = 0; this.cl = clip(this.W.style, m.an, this.n); this.landed = false; this.ended = false; if (o.yaw !== undefined) this.yaw = o.yaw; if (!this.sim) this.holding = !!m.hold; G.combat.fire(this, 'w');
  }
  attack(id) {                                              // my own machine decides to attack
    if (!this.knows(id)) { id = FALLBACK[id]; if (!id || (id === 'A3' && this.str === 'AAA')) return false; }
    const m = MOVES[id], t = G.combat.target(this, m.chase ? 13 : m.lg > 10 ? 9 : 6.5), i = this.inp, mag = Math.hypot(i.x || 0, i.z || 0); this.loops = this.mvId === id && m.loop || id === 'CY' && this.mvId === 'CY' ? this.loops + 1 : 0;
    this.tgt = t; if (t) { t.mid(a); this.yaw = Math.atan2(a.x - this.pos.x, a.z - this.pos.z); } else { const q = G.player?.facing(this); if (q !== null && q !== undefined) this.yaw = q; else if (mag > .3) this.yaw = Math.atan2(i.x, i.z); else if (this === G.me && G.cam) this.yaw = G.cam.yaw; }
    this.start(id); this.str = NEXT[id] || '';
    if (t) { const d = Math.hypot(a.x - this.pos.x, a.z - this.pos.z), fp = this === G.me && G.save.set.view === 'first', want = m.kick ? (fp ? 1.75 : 1.35) : fp ? clamp(this.W.reach * m.r - .25, 1.7, 2.3) : Math.min(1.9, this.W.reach * .62); this.want = want; this.lv = clamp((d - want) / Math.max(.09, this.T[0] + (this.T[1] - this.T[0]) * .3), 0, m.lg * 2.1); } else this.lv = m.lg * (mag > .3 ? 1 : .45);
    if (m.hop && this.grounded) { this.vel.y = m.hop; this.grounded = false; } if (m.air && m.hang) this.vel.y = Math.max(this.vel.y, 1.5); if (m.slam) this.vel.y = Math.max(this.vel.y, 5);
    this.log(id); G.net.cast({ k: 'a', i: this.id, m: id, y: this.yaw }); return true;
  }
  log(id) { if (this === G.me) G.ui.move(id); }
  release() { if (!this.holding) return; this.holding = false; if (this.sim) G.net.cast({ k: 'c', i: this.id, c: this.charge }); }
  jump() { this.vel.y = 10.2; this.grounded = false; this.airT = 0; G.sfx('jump', this.pos, .5); G.fx.dust(this.pos, 4, .6); }
  dodge() {
    const i = this.inp, mag = Math.hypot(i.x || 0, i.z || 0); if (mag > .2) { this.dx = i.x / mag; this.dz = i.z / mag; } else { this.dx = -Math.sin(this.yaw); this.dz = -Math.cos(this.yaw); }
    this.stam -= 1; this.roll(this.dx, this.dz); G.net.cast({ k: 'd', i: this.id, x: this.dx, z: this.dz });
  }
  roll(x, z) { this.dx = x; this.dz = z; this.go('dodge', .3); this.dodgeT = G.time; this.inv = Math.max(this.inv, G.time + .24); this.str = ''; G.sfx('dodge', this.pos, .6); G.fx.dust(this.pos, 7, .8, 3); this.ghostT = 0; }
  parry() {                                                 // catches any hit for a moment. Missing it leaves you open for a short while
    const t = G.combat.target(this, 5), fp = this === G.me && G.cam.fp > .5; if (fp) this.yaw = G.cam.yaw; else if (t) this.yaw = Math.atan2(t.pos.x - this.pos.x, t.pos.z - this.pos.z);
    this.str = ''; this.buf = null; this.showParry(); this.parryCd = G.time + .95; G.net.cast({ k: 'pa', i: this.id, y: this.yaw });
  }
  showParry() { this.start('PA'); this.parryT = G.time; G.sfx('guard', this.pos, .8, 1.3); this.mid(a); a.x += Math.sin(this.yaw) * .6; a.z += Math.cos(this.yaw) * .6; a.y += .2; G.fx.flare(a, 0xfff0c8, .55, .12); }
  burst() { this.stam = 0; this.go('free'); this.inv = G.time + .35; G.net.cast({ k: 'bu', i: this.id }); G.combat.burst(this); }

  emote(id) { const E = EMO[id]; if (!E) return false; this.go('emo', E.dur || 1e6); this.emo = id; this.emoT = 0; this.emoN = -1; this.n = (this.n || 0) + 1; this.str = ''; this.buf = null; return true; }

  // ---------- what the buttons mean right now ----------
  think(dt) {
    const i = this.inp, w = this.was, t = G.time, tap = k => { if (i[k] && !w[k]) { this.buf = { k, t }; this['dn' + k] = t; this.taps[k]?.push(t); this.taps[k]?.length > 6 && this.taps[k].shift(); } }; tap('L'); tap('H'); tap('K'); const jumped = i.jump && !w.jump, dod = i.dodge && !w.dodge; if (i.parry && !w.parry) this.wantP = t; const par = t - (this.wantP ?? -9) < .22 && t >= this.parryCd; Object.assign(w, { parry: i.parry, L: i.L, H: i.H, K: i.K, jump: i.jump, dodge: i.dodge });
    const mash = k => this.taps[k].filter(q => t - q < .68).length >= 4 && t - this.taps[k].at(-1) < .3;
    if (this.buf && t - this.buf.t > .38) this.buf = null;
    if (i.od && this.rage >= 100 && !this.od) { this.rage = 0; G.combat.overdrive(this); G.net.cast({ k: 'od', i: this.id }); }
    if (this.st === 'stun') { if (dod && this.stam >= 2) this.burst(); return; }
    if (this.st === 'emo') { if (this.emoT > .15 && (this.buf || jumped || dod || i.block || par || i.ab >= 0 && i.ab !== null || Math.hypot(i.x || 0, i.z || 0) > .35)) this.go('free'); else return; }
    const atk = this.st === 'atk', m = this.mv; let ready = this.st === 'free' || (this.st === 'dodge' && t - this.dodgeT > .08);
    if (atk) {
      if (m.hold && this.holding) { const btn = this.mvId === 'TH' ? 'L' : 'H'; if (!i[btn] || this.charge >= 1) this.release(); }
      ready = this.mt >= this.T[2] && !m.ab && (!m.slam || this.landed); const past = this.mt > this.T[1] + .03 || (this.mt < this.T[0] * .6 && m.w === 1) || this.holding;
      if (past && !m.ab && !m.slam) { if (par) { this.wantP = -9; this.parry(); return; } if (dod && this.stam >= 1) { this.dodge(); return; } if (i.block && this.mt > this.T[1] + .05 && this.grounded && !i.L && !i.K) { this.go('free'); } }
    } else if (par && (this.st === 'free' || this.st === 'dodge' && t - this.dodgeT > .16)) { this.wantP = -9; this.parry(); return; }
    else if (dod && this.stam >= 1 && this.st === 'free') { this.dodge(); return; }
    if (jumped && (this.st === 'free' || (atk && this.mt > this.T[1]) || this.st === 'dodge')) { if (this.grounded) { this.go('free'); this.jump(); } else if (this.ups.air && !this.jumped2) { this.jumped2 = true; this.jump(); this.vel.y = 9; G.fx.ring(this.pos, 1.6, 0xbfe6ff, .35); } }
    if (i.ab >= 0 && i.ab !== null && (this.st === 'free' || ready)) { if (G.combat.useAbility(this, i.ab)) { i.ab = -1; return; } i.ab = -1; }
    if (ready) {
      const air = !this.grounded && this.pos.y - G.arena.support(this.pos.x, this.pos.z, this.pos.y) > .5, dash = t - this.dodgeT < .42 && !air && !atk, s = this.block && this.st === 'free' ? 'guard' : air ? (/^A/.test(this.str) || this.str === 'DK' && this.buf?.k === 'K' ? this.str : 'air') : dash ? 'dash' : /^A/.test(this.str) && !(this.str === 'AK' && this.buf?.k !== 'H') ? '' : this.str, node = TREE[s] || TREE[''], B = this.buf; let id = null;
      const heldL = i.L && t - (this.dnL || 0) > .17, heldK = i.K && t - (this.dnK || 0) > .17;
      if (B && this.ripT > t && (B.k === 'L' || !atk && this.knows(B.k === 'H' ? 'YD' : 'YE'))) { id = B.k === 'L' ? 'RP' : B.k === 'H' ? 'YD' : 'YE'; this.ripT = 0; }
      else if (atk && m.loop) { const k = this.mvId === 'FL' ? 'L' : 'K'; if (B && B.k !== k) id = node[B.k]; else if (t - (this.taps[k].at(-1) || 0) < .34 && this.loops < 6) id = this.mvId; else id = node.end; }
      else if (atk && this.mvId === 'CY') id = B?.k === 'H' && this.knows(node.H) ? node.H : i.L && this.loops < 5 ? 'CY' : node.end;
      else if (B) { if (B.k === 'L' && node.m && mash('L')) id = node.m; else if (B.k === 'K' && node.n && mash('K') && this.knows(node.n)) id = node.n; else id = node[B.k] || (air ? null : TREE[''][B.k]); }
      else if (atk && heldL && node.l && this.knows(node.l)) id = node.l; else if (atk && heldK && node.k && this.knows(node.k)) id = node.k;
      if (id) { if (this.attack(id)) { this.buf = null; return; } this.buf = null; }
    }
    if (this.st === 'free') this.setBlock(!!i.block && this.grounded);
    if (this.str && this.st === 'free' && t - (this.endT || 0) > .28) this.str = '';
  }

  // ---------- one step ----------
  step(dt) {
    const t = G.time; this.flash = Math.max(0, this.flash - dt * 7); if (this.sc) { G.finish.tick(this, dt); return; } if (this.hs > 0) { this.hs -= dt; dt *= .05; }
    if (this.sim && !this.dead) this.tickStats(dt);
    if (this.body.rag) { this.ragStep(dt); if (this.sim) { const w = this.was, i = this.inp; w.L = i.L; w.K = i.K; w.H = i.H; } return; }
    if (this.dead) return;
    if (this.sim) this.think(dt); const m = this.mv, p = this.pos, v = this.vel;
    // timers
    if (this.st === 'atk') {
      if (this.holding && this.mt >= this.T[0] * .92) { this.mt = this.T[0] * .92; this.charge = Math.min(1, this.charge + dt / .75); if (Math.random() < .6) { this.weaponTip(a); G.fx.suck(a, 2, this.W.col, .9); } if (this.charge >= 1 && !this.fullC) { this.fullC = true; G.sfx('full', p, .6); G.fx.flare(a, 0xffffff, 1.4, .15); } } else { this.mt += dt; this.fullC = false; }
      if (!this.sw && this.mt >= this.T[0] - .03) { this.sw = true; G.sfx(m.kick ? 'kswing' : m.w > 1 ? 'swing2' : 'swing', p, .5 + this.charge * .4, rand(.92, 1.1) * this.W.spd); if (this.charge > .4) { G.fx.ring(p, 2 + this.charge * 1.6, this.W.col, .4); G.fx.dust(p, 8, 1, 4); } if (this.sim && m.launch && this.inp.H) { v.y = 12.6; this.grounded = false; this.follow = true; } G.combat.fire(this, 's'); }
      if (this.sim && !m.ab) G.combat.strike(this, dt); if (this.mv === m && !this.ended && this.mt >= this.T[1]) { this.ended = true; G.combat.fire(this, 'e'); }
      if (this.mv === m && this.mt >= this.T[3]) { if (!m.slam || this.landed) { this.endT = t; this.go('free'); } }
    } else if (this.st === 'emo') { this.emoT += dt; this.stT -= dt; EMO[this.emo].fx?.(this, this.emoT, dt); if (this.stT <= 0) this.go('free'); }
    else if (this.st !== 'free') { this.stT -= dt; if (this.st === 'dodge') { if ((this.ghostT -= dt) < 0) { this.ghostT = .045; G.fx.ghost(this, this.color, .28); } } if (this.stT <= 0) { this.go('free'); this.broken = false; } }
    if (!this.sim) { this.follow2(dt); return; }
    // moving
    const i = this.inp, mag = Math.min(1, Math.hypot(i.x || 0, i.z || 0)), sp = this.speed(); let tx = 0, tz = 0, ac = 80;
    if (this.st === 'free') { const k = this.block ? .55 : 1; tx = (i.x || 0) * sp * k; tz = (i.z || 0) * sp * k; ac = this.grounded ? 95 : 34; const look = G.player.facing(this), fp = this === G.me && G.cam.fp > .5; if (fp) this.yaw = this.dyaw = G.cam.yaw; else if (this.block) { const q = G.combat.target(this, 9); if (q) this.turn(Math.atan2(q.pos.x - p.x, q.pos.z - p.z), dt * 14); } else if (look !== null) this.turn(look, dt * 16); else if (mag > .1) this.turn(Math.atan2(i.x, i.z), dt * 15); }
    else if (this.st === 'dodge') { const k = clamp(this.stT / .3); const s = 21 * (1 + this.up('step') * .8) * (.45 + k * .55); v.x = this.dx * s; v.z = this.dz * s; tx = v.x; tz = v.z; }
    else if (this.st === 'atk') {
      if (this.mt < this.T[0] && this.tgt && !this.tgt.dead) { this.tgt.mid(a); this.turn(Math.atan2(a.x - p.x, a.z - p.z), dt * 12); }
      const on = this.mt < this.T[0] + (this.T[1] - this.T[0]) * (m.pierce ? 1 : m.chase ? .9 : .7), k = this.holding ? 0 : on ? 1 : 0; if (m.chase && on && this.tgt && !this.tgt.dead && this.mvId !== 'XR') { this.tgt.mid(a); const x = a.x - p.x, z = a.z - p.z, left = this.T[0] + (this.T[1] - this.T[0]) * .3 - this.mt; this.turn(Math.atan2(x, z), dt * 14); const l = Math.hypot(x, z) || 1, tv = this.tgt.vel, away = (tv.x * x + tv.z * z) / l; this.lv = clamp((l - this.want) / Math.max(.07, left) + Math.max(0, away), 0, 36); if (this.mt > this.T[0] && a.y - p.y < -.2 && !this.grounded) v.y = Math.min(v.y, -5); } let s = this.lv * k * (m.pierce ? 1 + this.charge * 1.4 : 1); if (m.ab && m.still) s = 0; tx = Math.sin(this.yaw) * s; tz = Math.cos(this.yaw) * s; ac = on ? 260 : 45; if (m.keep && (mag > .2 || !m.chase)) { tx = (i.x || 0) * m.keep; tz = (i.z || 0) * m.keep; } if (m.slam && !this.grounded) { ac = 20; tx = v.x * .9; tz = v.z * .9; }
    } else ac = this.st === 'stun' ? 22 : 40;
    const ddx = tx - v.x, ddz = tz - v.z, d = Math.hypot(ddx, ddz); if (d > 0) { const k = Math.min(1, ac * dt / d); v.x += ddx * k; v.z += ddz * k; }
    const g = this.st === 'atk' && m.hang ? 9 : this.st === 'atk' && m.slam ? (this.mt > this.T[0] ? 120 : 10) : GRAV; v.y -= g * dt; p.x += v.x * dt; p.y += v.y * dt; p.z += v.z * dt;
    for (const f of G.fighters.values()) if (f !== this && f.sc && !f.sc.show) { const x = p.x - f.pos.x, z = p.z - f.pos.z, l = Math.hypot(x, z); if (l < 3 && l > .01) { const k = Math.min(.14, (3 - l) * 7 * dt) / l; p.x += x * k; p.z += z * k; } } else if (f !== this && !f.dead && !f.body.rag && Math.abs(f.pos.y - p.y) < 1.6) { const x = p.x - f.pos.x, z = p.z - f.pos.z, q = x * x + z * z; const R = this === G.me && G.cam.fp > .5 ? 1.45 : .85; if (q < R * R && q > 1e-5 && this.st !== 'dodge' && !m?.thru) { const l = Math.sqrt(q), k = (R - l) * .5 / l; p.x += x * k; p.z += z * k; } }
    G.arena.collide(p, .42); const fl = G.arena.support(p.x, p.z, p.y), was = this.grounded;
    if (p.y <= fl + (was && v.y <= 0 ? .4 : 0)) { if (!was) { G.sfx('land', p, clamp(-v.y / 20, .1, .7)); G.fx.dust(p, -v.y * .4, .8, 2.4); this.jumped2 = false; if (m?.air && !m.slam) this.go('free'); } p.y = fl; v.y = Math.max(0, v.y); if (v.y === 0) this.grounded = true; if (m?.slam && !this.landed && this.mt > this.T[0]) { this.landed = true; G.combat.slamLand(this); G.net.cast({ k: 'sl', i: this.id, x: p.x, y: p.y, z: p.z }); this.T = this.T.slice(); this.T[1] = this.mt; this.T[2] = this.mt + .22; this.T[3] = this.mt + .42; } } else { this.grounded = false; this.airT = (this.airT || 0) + dt; }
    this.after(dt);
  }
  after(dt) {                                               // foot steps, for everybody
    const v = this.vel, sp = Math.hypot(v.x, v.z); this.spd = sp; const o = this.ph; this.ph += (sp > .4 && this.grounded ? 1.15 * sp + 3 : 0) * dt; if (this.st === 'free' && this.grounded && sp > 3 && Math.floor(o / Math.PI) !== Math.floor(this.ph / Math.PI)) { G.sfx('step', this.pos, .22); if (sp > 8) G.fx.dust(this.pos, 1.2, .45, 1.2); }
  }
  turn(y, k) { this.yaw += angDiff(this.yaw, y) * Math.min(1, k); }
  tickStats(dt) {
    const t = G.time; this.stam = Math.min(2, this.stam + dt / (1.5 - this.up('step') * 2)); if (!this.block && t - this.lastHurt > .8) this.guard = Math.min(this.maxGuard, this.guard + dt * 48); if (this.has('regen')) this.hp = Math.min(this.maxHp, this.hp + 3 * dt); if (t - this.lastHurt > 7) this.hp = Math.min(this.maxHp, this.hp + 5 * dt);
    for (const k in this.dots) { const q = this.dots[k]; if (q.t < t) { delete this.dots[k]; continue; } this.hp -= (k === 'burn' ? 4.5 : k === 'poison' ? 5 : 3.5) * dt; if (Math.random() < dt * 18) { this.mid(a); k === 'burn' ? G.fx.fire(a, 1, .7) : k === 'poison' ? G.fx.magic(a, 1, 0x7dff4a, .4, 1.2) : G.fx.part(a.x, a.y, a.z, rand(-1, 1), 1, rand(-1, 1), .6, .7, .04, .06, 1, .05, 0, 12, 0, 0, 0); } if (this.hp <= 0) { G.combat.die(this, q.by, { burn: 'fire', poison: 'poison' }[k] || 'bleeding', a.set(0, 3, 0)); return; } }
  }
  // ---------- limp ----------
  limp(v, dur, at) { this.go('rag'); this.grounded = false; if (!this.body.rag) this.body.limp(v, at, null); else this.body.setVel(v); if (at) this.body.shove(null, at, a.copy(v).multiplyScalar(.5)); this.ragT = Math.max(dur || 1, .5); this.ragAge = 0; this.ragAcc = 0; this.vel.copy(v); this.splat = 0; }
  ragStep(dt) {
    const B = this.body, t = G.time; this.ragAcc = Math.min(this.ragAcc + dt, .06); this.ragAge += dt; let land = 0, wall = 0;
    while (this.ragAcc >= 1 / 60) { this.ragAcc -= 1 / 60; B.ragStep(); land = Math.max(land, B.rag.land); if (B.rag.wall > wall) { wall = B.rag.wall; this.wx = B.rag.wx; this.wz = B.rag.wz; } }
    const q = B.J[0]; if (!this.sim && this.netRag) { const k = Math.min(1, dt * 7); a.subVectors(this.netP, q); if (a.lengthSq() < 60) B.move(a.x * k, a.y * k, a.z * k); else B.move(a.x, a.y, a.z); }
    this.pos.set(q.x, Math.max(G.arena.support(q.x, q.z, q.y), q.y - 1.1), q.z); B.vel(this.vel);
    if (land > 8 && t - (this.landT || 0) > .25) { this.landT = t; G.sfx('thud', q, clamp(land / 18, .25, 1)); G.fx.dust(this.pos, land * .7, 1.1, 3); if (land > 15) { G.fx.ring(this.pos, 1.8, 0xb9c0cc, .35); G.render.shake(.22, q); } }
    if (wall > 9 && t - (this.splatT || 0) > .5 && this.ragAge < 1.4) { this.splatT = t; if (this.sim && !this.dead) G.combat.splat(this, wall); else G.combat.splatFx(this, q); }
    if (!this.sim || this.dead) return;
    if (!B.rag.down && this.ragAge < 1.2 && this.vel.lengthSq() > 110) G.combat.bowl(this);
    const i = this.inp, tech = (i.jump || i.dodge) && this.ragAge > .45, done = this.ragAge > this.ragT && B.rag.rest > .12 || this.ragAge > this.ragT + 2.2 || (tech && (B.rag.down || this.ragAge > .9)); if (done) { this.rise(tech ? .5 : .4); this.was.dodge = this.was.jump = true; }
  }
  rise(inv = .4) { if (!this.body.rag) return; const q = this.body.J[0], up = !this.body.rag.down && q.y - G.arena.support(q.x, q.z, q.y) > 1.6; this.body.rise(); this.pos.set(q.x, up ? q.y - 1 : G.arena.support(q.x, q.z, q.y), q.z); G.arena.collide(this.pos, .42); this.vel.set(0, 0, 0); this.grounded = !up; this.go('free'); this.inv = G.time + inv; this.jug = 0; this.str = ''; this.dyaw = this.yaw; }

  // other players: glide towards what they reported
  follow2(dt) { const p = this.pos; this.netP.addScaledVector(this.netV, dt); const k = 1 - Math.exp(-dt * 14); a.copy(p); p.lerp(this.netP, p.distanceToSquared(this.netP) > 64 ? 1 : k); this.vel.lerp(this.netV, k); this.turn(this.netYaw ?? this.yaw, dt * 14); this.after(dt); }

  // ---------- picture ----------
  weaponTip(out) { const J = this.body.J; return this.W.len ? out.copy(J[8]).addScaledVector(this.body.bladeR, this.W.len) : out.copy(J[8]); }
  stepAnim(dt) {
    const P = this.pose, B = this.body, t = G.time; if (B.rag) return; const s = this.sc ? 'fin' : this.st, style = this.W.style; this.blockK += ((this.block ? 1 : 0) - this.blockK) * Math.min(1, dt * 22);
    const cy = Math.cos(this.dyaw), sy = Math.sin(this.dyaw), sp = this.spd || 0, vx = sp > .2 ? this.vel.x / sp : 0, vz = sp > .2 ? this.vel.z / sp : 0;
    const key = s === 'atk' ? 'a' + this.n : s === 'emo' ? 'e' + this.n : s; if (key !== this.key) { this.fromP.set(P); let q = this.fromP[31] % (Math.PI * 2); if (q > Math.PI) q -= Math.PI * 2; if (q < -Math.PI) q += Math.PI * 2; this.fromP[31] = q; for (const j of [4, 32]) this.fromP[j] -= Math.round(this.fromP[j] / (Math.PI * 2)) * Math.PI * 2; this.fade = 1; this.fadeS = s === 'atk' ? (this.mv.loop || this.mvId === 'CY' ? 26 : 13) : s === 'stun' ? 18 : 9; this.key = key; }
    movePose(tmp, { v: sp, lx: vx * cy - vz * sy, lz: vx * sy + vz * cy, ph: this.ph, air: !this.grounded, vy: this.vel.y, block: this.blockK, t: t + this.slot, style });
    if (s === 'atk') { if (this.mv.slam && this.landed) { P.set(this.cl.e); const k = clamp((this.mt - this.T[2] + .1) / .3); for (let i = 0; i < N; i++) P[i] = lerp(P[i], tmp[i], k); } else if (this.mv.slam && this.mt > this.T[0]) { const k = clamp((this.mt - this.T[0]) / .14); for (let i = 0; i < N; i++) P[i] = lerp(this.cl.w[i], this.cl.s[i], k); } else attackPose(P, this.cl, this.mt, this.T, tmp, this.mv.n); if (this.holding) { const j = this.charge * .02; P[14] += rand(-j, j); P[15] += rand(-j, j); P[1] -= this.charge * .05; } }
    else if (s === 'fin') G.finish.pose(this, P);
    else if (s === 'emo') EMO[this.emo].pose(P, this.emoT, t);
    else if (s === 'stun') stunPose(P, style, t, clamp(this.stT * 5), this.hx * cy - this.hz * sy, this.hx * sy + this.hz * cy, this.broken);
    else if (s === 'dodge') dodgePose(P, style, 1 - this.stT / .3, this.dx * cy - this.dz * sy, this.dx * sy + this.dz * cy); else P.set(tmp);
    if (this.fade > 0) { this.fade = Math.max(0, this.fade - dt * this.fadeS); const k = this.fade * this.fade * (3 - 2 * this.fade); for (let i = 0; i < N; i++) P[i] += (this.fromP[i] - P[i]) * k; }
    if (this === G.me && G.cam.fp > .5) P[32] = 0; this.dyaw += angDiff(this.dyaw, this.yaw) * Math.min(1, dt * 24); B.pose(P, this.pos, this.dyaw, dt);
  }
  // First person: arms and weapon move up in front of the eyes and follow the look up and down.
  eyes() {
    const J = this.body.J, c = G.cam, s = Math.sin(c.yaw), k = Math.cos(c.yaw), q = fq.setFromAxisAngle(a.set(k, 0, -s), clamp(c.pitch, -1, 1) * .85), ex = this.pos.x + s * BACK, ey = c.y || this.pos.y + 2, ez = this.pos.z + k * BACK;
    for (let i = 3; i < 9; i++) { b.set(J[i].x - ex + s * FP[0], J[i].y - ey + FP[1], J[i].z - ez + k * FP[0]).applyQuaternion(q); J[i].set(b.x + ex, b.y + ey, b.z + ez); } this.body.bladeR.applyQuaternion(q); this.body.bladeL.applyQuaternion(q);
  }
  draw(dt) {
    const B = this.body, J = B.J, t = G.time; if (!B.rag && (!this.dead || this.sc)) this.stepAnim(this.hs > 0 ? dt * .05 : dt); const fp = this === G.me && G.cam.fp > .5 && !B.rag; if (fp) this.eyes(); B.boxes(dt);
    // weapons sit in the hands
    const put = (g, hand, el, dir) => { Y.copy(dir); Z.subVectors(J[hand], J[el]).normalize(); X.crossVectors(Y, Z); if (X.lengthSq() < .02) X.set(Y.z, 0, -Y.x); X.normalize(); Z.crossVectors(X, Y); m4.makeBasis(X, Y, Z); g.quaternion.setFromRotationMatrix(m4); g.position.copy(J[hand]); };
    const un = this.hid && this !== G.me || G.finish.inway(this), vis = !this.gone && !un; if (un && this.hid && Math.random() < .08) { this.mid(a); G.fx.magic(a, 1, 0x9fb4d8, .5, .8, .04); } const bare = this.thrownT > t || this.sc && !this.W.fist || this.st === 'emo' && !this.W.fist && !EMO[this.emo].w; for (const g of this.wm) g.visible = vis && !bare;
    if (this.W.fist) { for (const [g, k] of [[this.wm[0], 6], [this.wm[1], 4]]) { g.quaternion.copy(B.wq[k]); g.position.copy(J[k === 6 ? 8 : 5]).addScaledVector(a.set(0, 1, 0).applyQuaternion(g.quaternion), .02); } } else { put(this.wm[0], 8, 7, B.bladeR); if (this.wm[1]) put(this.wm[1], 5, 4, B.bladeL); }
    // trails
    const m = this.mv; if (m && this.st === 'atk' && !m.ab && this.mt > this.T[0] - .05 && (this.mt < this.T[1] + .04 || m.slam && !this.landed) && this.hs <= 0) {
      const A = this.cl.a, col = this.od ? 0xffb040 : this.W.col, life = m.w > 1 ? .26 : .18;
      if (m.kick) { a.copy(J[14]); b.copy(J[13]).lerp(J[14], .35); c.subVectors(J[14], J[13]).normalize(); a.addScaledVector(c, .16); G.fx.trail(this.tr[2], b, a, this.od ? 0xffb040 : this.color, life); }
      else if (this.W.fist) { if (!LEFTY[A]) { b.copy(J[7]).lerp(J[8], .55); G.fx.trail(this.tr[0], b, a.subVectors(J[8], J[7]).multiplyScalar(.5).add(J[8]), col, life); } if (LEFTY[A] || BOTH[A]) { b.copy(J[4]).lerp(J[5], .55); G.fx.trail(this.tr[1], b, a.subVectors(J[5], J[4]).multiplyScalar(.5).add(J[5]), col, life); } }
      else { const L = this.W.len * 1.18; if (!LEFTY[A]) G.fx.trail(this.tr[0], b.copy(J[8]).addScaledVector(B.bladeR, L * .25), a.copy(J[8]).addScaledVector(B.bladeR, L), col, life); if (this.wm[1] && (LEFTY[A] || BOTH[A] || SPINS[A])) G.fx.trail(this.tr[1], b.copy(J[5]).addScaledVector(B.bladeL, L * .25), a.copy(J[5]).addScaledVector(B.bladeL, L), col, life); }
    }
    const am = vis && !bare && this.W.amb; if (am && Math.random() < (am === 'bolt' ? .06 : am === 'fire' ? .35 : .22)) {
      const two = this.wm[1] && Math.random() < .5; if (this.W.fist) a.copy(J[two ? 5 : 8]); else a.copy(J[two ? 5 : 8]).addScaledVector(two ? B.bladeL : B.bladeR, rand(.2, this.W.len));
      if (am === 'fire') G.fx.fire(a, 1, this.W.len > 1.8 ? .5 : .35); else if (am === 'bolt') { const h = two ? 5 : 8; b.copy(J[h]).addScaledVector(two ? B.bladeL : B.bladeR, this.W.len); G.fx.bolt(c.copy(J[h]).lerp(b, .4), b, this.W.col, .02, .12); }
      else if (am === 'ice') G.fx.part(a.x, a.y, a.z, rand(-.2, .2), -.5, rand(-.2, .2), .8, .5, .75, .9, .3, .14, .2, 0, 1, 2, 0); else if (am === 'venom') G.fx.part(a.x, a.y, a.z, 0, -.3, 0, .6, .4, 1.6, .2, 1, .035, 0, 9, 0, 0, 1); else G.fx.magic(a, 1, am === 'light' ? 0xffd870 : this.W.col, .08, am === 'light' ? 1.2 : -.6, .05);
    }
    if (this.od && Math.random() < (fp ? .12 : .7)) { this.mid(a); G.fx.magic(a, 1, 0xffa030, .7, 3, .05); if (Math.random() < .3) G.fx.ghost(this, 0xff9030, .22); }
    if (this.hasteT > t && Math.random() < .3 && (this.spd || 0) > 3) G.fx.ghost(this, 0x7dffb0, .22);
    const g = this.glow, set = (h, k) => { X.set((h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255); g[0] = X.x * X.x; g[1] = X.y * X.y; g[2] = X.z * X.z; g[3] = k; };
    if (this.holding && this.charge > 0) set(this.W.col, .5 + this.charge * 1.6); else if (this.iceT > t) set(0x7fd0ff, 1.5); else if (this.mv?.parry && t - this.parryT < .24) set(0xffe6b0, .7); else if (this.od) set(0xff9020, 1.5 + Math.sin(t * 14) * .3); else if (this.undieT > t) set(0xffd870, 1.5 + Math.sin(t * 10) * .4); else if (this.pactT > t) set(0xff1030, 1.2); else if (this.cryT > t) set(0xff4030, 1); else if (this.hid) set(0x8fa8e0, 1.1); else if (this.thornT > t) set(0x58d040, .8); else if (this.wardT > t) set(0x5aa8ff, .6); else if (this.hasteT > t) set(0x50e090, .6); else if (this.inv > t && this.st !== 'dodge') set(0xcfe8ff, .4); else if (this.has('stone')) set(0xc9b48a, .5); else g[3] *= .85;
    const i = G.drawn++; this.slot = i; const size = vis ? this.dissolve ? 1 - this.dissolve : 1 : 0; if (i < MAXF) { B.write(G.bodies, i * PER, this.bcol, this.bdark, g, this.flash, size, fp ? HIDE : null, this.bskin, this.beye, this.eyeGlow); G.looks.draw(this, dt, size, fp); }
    if (this.tagHp !== Math.round(this.hp)) this.drawTag(); this.tag.position.set(J[2].x, J[2].y + .62 + this.hatH, J[2].z); const d = this.tag.position.distanceTo(G.render.camera.position); this.tag.visible = this !== G.me && !this.dead && !un && d < 34 && d > 1.5; const k = Math.min(clamp(d / 9, .8, 1.7), d * .22); this.tag.scale.set(1.9 * k, .535 * k, 1);
  }
}
