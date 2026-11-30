// Fablemon: Wild Roots — test farm (Modern Farm art direction, 30 Nov 2026).
// One small, complete slice: farm loop (till, plant, water, sleep, harvest, sell), animals, a Fablemon
// companion, and real-time battles with wild Fablemon in the meadow. Built by tools/demo/build_demo.py.
'use strict';
const T = 16, W = 40, H = 30, SAVE = 'fmTestFarm1';
const $ = id => document.getElementById(id);
const DPR = () => { let d = Math.max(1, Math.min(3, Math.round(window.devicePixelRatio || 1))); while (d > 1 && innerWidth * innerHeight * d * d > 6e6) d--; return d; };
const rnd = (a, b) => a + Math.random() * (b - a);
const CROPS = {
  carrot: { row: 0, name: 'Carrot', seed: 15, sell: 35 },
  tomato: { row: 1, name: 'Tomato', seed: 25, sell: 60 },
  pumpkin: { row: 2, name: 'Pumpkin', seed: 45, sell: 110 },
};
const STAGE_FRAME = [0, 2, 4, 6];
const SLOTS = [
  { id: 'shovel', icon: 'i_shovel', name: 'Shovel' },
  { id: 'can', icon: 'i_can', name: 'Watering can' },
  { id: 'carrot', icon: 'i_s_carrot', seed: true, name: 'Carrot seeds' },
  { id: 'tomato', icon: 'i_s_tomato', seed: true, name: 'Tomato seeds' },
  { id: 'pumpkin', icon: 'i_s_pumpkin', seed: true, name: 'Pumpkin seeds' },
];

// ---------- save ----------
const fresh = () => ({ v: 1, day: 1, gold: 120, slot: 0, seeds: { carrot: 6, tomato: 4, pumpkin: 2 }, bag: { carrot: 0, tomato: 0, pumpkin: 0 },
  soil: {}, mon: { name: 'Emberkin', lv: 5, xp: 0, hp: 50 }, named: false });
let S = fresh();
try { const s = JSON.parse(localStorage.getItem(SAVE)); if (s && s.v === 1) S = Object.assign(fresh(), s); } catch (e) {}
const save = () => { try { localStorage.setItem(SAVE, JSON.stringify(S)); } catch (e) {} };
const monMax = () => 30 + S.mon.lv * 4;
const monNext = () => S.mon.lv * 20;

// ---------- map ----------
const ter = Array.from({ length: H }, () => new Array(W).fill(0));      // 0 grass, 1 path, 2 water
const solid = Array.from({ length: H }, () => new Array(W).fill(false));
const rect = (g, x, y, w, h, v) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (j >= 0 && j < H && i >= 0 && i < W) g[j][i] = v; };
rect(ter, 7, 11, 2, 6, 1); rect(ter, 3, 16, 33, 2, 1); rect(ter, 34, 10, 2, 8, 1);
rect(ter, 18, 20, 6, 6, 2); rect(ter, 21, 23, 5, 5, 2);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (ter[y][x] === 2) solid[y][x] = true;
rect(solid, 0, 0, W, 1, true); rect(solid, 0, H - 1, W, 1, true); rect(solid, 0, 0, 1, H, true); rect(solid, W - 1, 0, 1, H, true);
const HOUSE = { x: 3, y: 1 }, DOOR = { x: 8, y: 10 }, CHEST = { x: 11, y: 10 }, WELL = { x: 13, y: 9 }, SCARE = { x: 9, y: 21 };
rect(solid, 3, 2, 8, 9, true); rect(solid, CHEST.x, CHEST.y, 2, 1, true); rect(solid, WELL.x, WELL.y + 1, 3, 1, true); solid[SCARE.y][SCARE.x] = true;
const TREES = [];
for (let x = 13; x < W - 1; x += 3) TREES.push([x + (x % 2), 2, 'treeA']);
for (let y = 6; y < H - 1; y += 4) TREES.push([1, y, 'treeC']), TREES.push([W - 2, y + 1, 'treeA']);
for (let x = 4; x < W - 2; x += 4) TREES.push([x, H - 2, x % 8 ? 'treeC' : 'treeB']);
TREES.push([27, 21, 'treeB'], [16, 25, 'treeB'], [27, 7, 'treeC'], [31, 13, 'treeB'], [37, 22, 'treeC']);
const ROCKS = [[30, 25], [36, 6], [33, 20], [16, 7]];
for (const [x, y] of TREES) solid[y][x] = true;
for (const [x, y] of ROCKS) solid[y][x] = true;
const MEADOW = { x0: 29, y0: 4, x1: 37, y1: 26 }, PEN = { x0: 17, y0: 9, x1: 25, y1: 14 };
const isSoil = (x, y) => !!S.soil[x + ',' + y];
const blocked = (tx, ty) => tx < 0 || ty < 0 || tx >= W || ty >= H || solid[ty][tx];

class Farm extends Phaser.Scene {
  constructor() { super('farm'); }
  preload() {
    for (const [k, v] of Object.entries(ASSETS)) {
      if (k === 'terrain') this.load.spritesheet(k, v, { frameWidth: 16, frameHeight: 16 });
      else if (k === 'farmer') this.load.spritesheet(k, v, { frameWidth: 48, frameHeight: 64 });
      else if (k === 'cow') this.load.spritesheet(k, v, { frameWidth: 48, frameHeight: 48 });
      else if (k === 'henW' || k === 'henB') this.load.spritesheet(k, v, { frameWidth: 16, frameHeight: 16 });
      else if (k === 'crops') this.load.spritesheet(k, v, { frameWidth: 16, frameHeight: 32 });
      else if (k === 'ember') this.load.spritesheet(k, v, { frameWidth: 32, frameHeight: 32 });
      else this.load.image(k, v);
    }
  }
  create() {
    window.scene = this;
    const tt = this.textures.get('terrain');
    tt.add('soil_d', 0, 331, 140, 26, 25); tt.add('soil_w', 0, 331, 204, 26, 25);
    this.makeGround(); this.makeAnims(); this.makeProps();
    this.soilSpr = {}; for (const k of Object.keys(S.soil)) this.drawSoil(k);
    // player
    this.p = { x: (DOOR.x + .5) * T, y: (DOOR.y + 2) * T, dir: 'down', act: null, hidden: false };
    this.pspr = this.add.sprite(0, 0, 'farmer', 0).setOrigin(.5, 1);
    this.trail = [];
    // companion
    this.mon = { x: this.p.x - 14, y: this.p.y + 4, dir: 'down', act: null, inv: 0 };
    this.mspr = this.add.sprite(0, 0, 'ember', 1).setOrigin(.5, 30 / 32);
    // animals and wild Fablemon
    this.animals = [];
    this.addAnimal('cow', 'Daisy', 20, 11, 'cow'); this.addAnimal('cow', 'Bluebell', 23, 12, 'cow');
    for (const [k, n, x, y] of [['henW', 'Pip', 18, 13], ['henB', 'Clover', 19, 10], ['henW', 'Nugget', 22, 14]]) this.addAnimal('hen', n, x, y, k);
    this.wilds = []; this.spawnWild(); this.spawnWild();
    // camera, input
    this.cam = this.cameras.main; this.cam.setBounds(0, 0, W * T, H * T); this.cam.setRoundPixels(true);
    this.applyZoom(); this.cam.startFollow(this.pspr, true, .2, .2);
    this.keys = this.input.keyboard.addKeys('UP,DOWN,LEFT,RIGHT,W,A,S,D,SPACE,E,J,K,ONE,TWO,THREE,FOUR,FIVE');
    this.input.keyboard.on('keydown', ev => {
      if ($('modal').style.display === 'flex') return;
      const n = '12345'.indexOf(ev.key); if (n >= 0) pickSlot(n);
      if (ev.key === ' ' || ev.key === 'e' || ev.key === 'E') { if (this.battle) this.attack(); else this.use(); }
      if (ev.key === 'j' || ev.key === 'J') this.attack();
      if (ev.key === 'k' || ev.key === 'K') this.dodge();
    });
    this.placeAll(); ui();
    if (!S.named) nameMon(); else toast('Day ' + S.day + ' on the farm');
  }
  applyZoom() {
    const w = this.scale.width, h = this.scale.height;
    this.cam.setZoom(Math.max(1, Math.round(Math.min(w, h) / (T * 13))));
  }

  // ---------- world ----------
  makeGround() {
    const img = this.textures.get('terrain').getSourceImage();
    const cv = this.textures.createCanvas('ground', W * T, H * T), g = cv.context; g.imageSmoothingEnabled = false;
    const tile = (tx, ty, x, y) => g.drawImage(img, tx * T, ty * T, T, T, x * T, y * T, T, T);
    const SETS = { 1: [0, 0], 2: [16, 0] };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      tile(3, 2, x, y);
      const v = ter[y][x]; if (!v) continue;
      const same = (i, j) => i < 0 || j < 0 || i >= W || j >= H || ter[j][i] === v;
      const n = same(x, y - 1), s = same(x, y + 1), e = same(x + 1, y), w = same(x - 1, y);
      const [ox, oy] = SETS[v]; let px = 1, py = 1;
      if (!n && !w) [px, py] = [0, 0]; else if (!n && !e) [px, py] = [2, 0]; else if (!s && !w) [px, py] = [0, 2]; else if (!s && !e) [px, py] = [2, 2];
      else if (!n) [px, py] = [1, 0]; else if (!s) [px, py] = [1, 2]; else if (!w) [px, py] = [0, 1]; else if (!e) [px, py] = [2, 1];
      else if (!same(x + 1, y + 1)) [px, py] = [3, 0]; else if (!same(x - 1, y + 1)) [px, py] = [4, 0];
      else if (!same(x + 1, y - 1)) [px, py] = [3, 1]; else if (!same(x - 1, y - 1)) [px, py] = [4, 1];
      tile(ox + px, oy + py, x, y);
    }
    cv.refresh(); this.add.image(0, 0, 'ground').setOrigin(0).setDepth(-10);
  }
  makeProps() {
    const prop = (key, tx, ty, ox = .5) => this.add.image((tx + .5) * T, (ty + 1) * T, key).setOrigin(ox, 1).setDepth((ty + 1) * T - 1);
    this.add.image(HOUSE.x * T, (HOUSE.y + 10) * T, 'house').setOrigin(0, 1).setDepth((HOUSE.y + 10) * T - 1);
    this.add.image(CHEST.x * T, (CHEST.y + 1) * T + 1, 'chest').setOrigin(0, 1).setDepth((CHEST.y + 1) * T - 1);
    this.add.image(WELL.x * T, (WELL.y + 2) * T, 'well').setOrigin(0, 1).setDepth((WELL.y + 2) * T - 1);
    prop('scarecrow', SCARE.x, SCARE.y); prop('hay', 24, 9);
    for (const [x, y, k] of TREES) prop(k, x, y);
    for (const [x, y] of ROCKS) prop('rock', x, y);
    let seed = 7; const r = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    for (let i = 0; i < 70; i++) {
      const x = 2 + Math.floor(r() * (W - 4)), y = 3 + Math.floor(r() * (H - 5));
      if (ter[y][x] || solid[y][x] || (x < 16 && y > 17) || (x >= 2 && x <= 12 && y <= 12)) continue;
      this.add.image(x * T + 8, y * T + 12, 'tuft' + (1 + Math.floor(r() * 11))).setDepth(-5);
    }
  }
  makeAnims() {
    const A = this.anims, DIR = { right: 0, up: 1, left: 2, down: 3 };
    const fr = (row, dir, n, k = 'farmer', cols = 56) => Array.from({ length: n }, (_, i) => ({ key: k, frame: row * cols + DIR[dir] * n + i }));
    for (const d of Object.keys(DIR)) {
      A.create({ key: 'f_idle_' + d, frames: fr(1, d, 6), frameRate: 6, repeat: -1 });
      A.create({ key: 'f_walk_' + d, frames: fr(2, d, 6), frameRate: 10, repeat: -1 });
      A.create({ key: 'f_pick_' + d, frames: fr(3, d, 9), frameRate: 18, repeat: 0 });
      A.create({ key: 'f_dig_' + d, frames: fr(5, d, 9), frameRate: 15, repeat: 0 });
      A.create({ key: 'f_water_' + d, frames: fr(7, d, 14), frameRate: 20, repeat: 0 });
      for (const [k, cols] of [['cow', 24], ['henW', 24], ['henB', 24]]) {
        A.create({ key: k + '_idle_' + d, frames: fr(1, d, 6, k, cols), frameRate: 5, repeat: -1 });
        A.create({ key: k + '_walk_' + d, frames: fr(2, d, 6, k, cols), frameRate: 8, repeat: -1 });
      }
    }
    const ER = { down: 0, left: 1, right: 2, up: 3 }, ef = (row, n = 4) => Array.from({ length: n }, (_, i) => ({ key: 'ember', frame: row * 4 + i }));
    for (const d of Object.keys(ER)) {
      A.create({ key: 'e_walk_' + d, frames: ef(ER[d]), frameRate: 7, repeat: -1 });
      A.create({ key: 'e_atk_' + d, frames: ef(4 + ER[d]), frameRate: 12, repeat: 0 });
    }
    A.create({ key: 'e_hit', frames: ef(8, 2), frameRate: 8, repeat: 0 });
    A.create({ key: 'e_faint', frames: ef(9), frameRate: 5, repeat: 0 });
  }
  drawSoil(k) {
    const [x, y] = k.split(',').map(Number), s = S.soil[k];
    let o = this.soilSpr[k];
    if (!o) o = this.soilSpr[k] = { soil: this.add.image(x * T + 8, y * T + 8, 'terrain', 'soil_d').setDepth(-4) };
    o.soil.setFrame(s.w ? 'soil_w' : 'soil_d');
    if (s.c) {
      if (!o.crop) o.crop = this.add.sprite(x * T + 8, y * T + 15, 'crops', 0).setOrigin(.5, 1);
      o.crop.setFrame(CROPS[s.c].row * 7 + STAGE_FRAME[s.st]).setDepth(y * T + 12);
    } else if (o.crop) { o.crop.destroy(); o.crop = null; }
  }

  // ---------- creatures ----------
  addAnimal(kind, name, tx, ty, tex) { const a = { kind, name, tex, x: tx * T + 8, y: ty * T + 12, dir: 'down', t: rnd(0, 2), tx: null }; a.spr = this.add.sprite(a.x, a.y, tex, 0).setOrigin(.5, kind === 'cow' ? 40 / 48 : 15 / 16); this.animals.push(a); }
  spawnWild() {
    for (let k = 0; k < 40; k++) {
      const tx = Math.floor(rnd(MEADOW.x0, MEADOW.x1 + 1)), ty = Math.floor(rnd(MEADOW.y0, MEADOW.y1 + 1));
      if (blocked(tx, ty) || ter[ty][tx]) continue;
      const lv = 3 + Math.floor(Math.random() * 3), w = { x: tx * T + 8, y: ty * T + 12, dir: 'down', t: 0, lv, max: 26 + lv * 3, cool: 0, act: null };
      w.hp = w.max; w.spr = this.add.sprite(w.x, w.y, 'ember', 1).setOrigin(.5, 30 / 32); this.wilds.push(w); return;
    }
  }
  free(px, py) { for (const [dx, dy] of [[-5, -5], [5, -5], [-5, -1], [5, -1]]) if (blocked(Math.floor((px + dx) / T), Math.floor((py + dy) / T))) return false; return true; }
  moveBy(o, vx, vy) { if (vx && this.free(o.x + vx, o.y)) o.x += vx; if (vy && this.free(o.x, o.y + vy)) o.y += vy; }
  dirOf(vx, vy, cur) { if (!vx && !vy) return cur; return Math.abs(vx) > Math.abs(vy) ? (vx > 0 ? 'right' : 'left') : (vy > 0 ? 'down' : 'up'); }
  front(o) { const d = { right: [1, 0], left: [-1, 0], up: [0, -1], down: [0, 1] }[o.dir]; return [Math.floor((o.x + d[0] * 12) / T), Math.floor((o.y - 6 + d[1] * 12) / T)]; }

  // ---------- farming ----------
  use() {
    if (this.p.act || this.battle) return;
    const [fx, fy] = this.front(this.p), k = fx + ',' + fy, s = S.soil[k], slot = SLOTS[S.slot];
    if (fx === DOOR.x && fy === DOOR.y || (fx >= DOOR.x - 1 && fx <= DOOR.x && fy === DOOR.y)) return sleepAsk();
    if (fy === CHEST.y && fx >= CHEST.x && fx <= CHEST.x + 1) return openChest();
    for (const a of this.animals) if (Math.hypot(a.x - (fx * T + 8), a.y - (fy * T + 10)) < 14) return this.pet(a);
    if (s && s.c && s.st >= 3) return this.act('pick', () => { S.bag[s.c]++; toast('+1 ' + CROPS[s.c].name); s.c = null; s.st = 0; this.drawSoil(k); ui(); save(); });
    if (slot.id === 'shovel') {
      if (s) return toast('Already dug');
      if (blocked(fx, fy) || ter[fy][fx] || fx > 27) return toast('You can only dig the grass on your farm');
      return this.act('dig', () => { S.soil[k] = { w: false, c: null, st: 0 }; this.drawSoil(k); save(); });
    }
    if (slot.id === 'can') {
      if (!s) return toast('Water dug soil');
      return this.act('water', () => { s.w = true; this.drawSoil(k); save(); });
    }
    if (slot.seed) {
      if (!s) return toast('Dig the soil first');
      if (s.c) return toast('Something is already growing');
      if (!S.seeds[slot.id]) return toast('Out of ' + slot.name.toLowerCase() + ', buy more at the chest');
      return this.act('pick', () => { S.seeds[slot.id]--; s.c = slot.id; s.st = 0; this.drawSoil(k); ui(); save(); });
    }
  }
  act(kind, done) { const p = this.p; p.act = kind; this.pspr.play('f_' + kind + '_' + p.dir); this.pspr.once('animationcomplete', () => { p.act = null; done(); }); }
  pet(a) { const h = this.add.text(a.x, a.y - (a.kind === 'cow' ? 30 : 16), '♥', { fontFamily: 'Fable, Georgia, serif', fontSize: '14px', color: '#e0525e', stroke: '#3A3A50', strokeThickness: 3 }).setOrigin(.5).setDepth(9999).setResolution(4);
    this.tweens.add({ targets: h, y: h.y - 12, alpha: 0, duration: 900, onComplete: () => h.destroy() });
    toast(a.name + (a.kind === 'cow' ? ' moos happily' : ' clucks at you')); }
  sleep() {
    fadeThen(() => {
      S.day++; for (const [k, s] of Object.entries(S.soil)) { if (s.w && s.c && s.st < 3) s.st++; s.w = false; this.drawSoil(k); }
      S.mon.hp = monMax(); this.p.x = (DOOR.x + .5) * T; this.p.y = (DOOR.y + 2) * T; this.p.dir = 'down'; save(); ui();
    }, () => toast('Day ' + S.day + '. Your watered crops grew!'));
  }

  // ---------- battle ----------
  startBattle(w) {
    if (this.battle || w.cool > 0) return;
    this.battle = { foe: w, atkCd: 0, dodgeCd: 0, ending: false }; w.act = null; w.t = .6;
    this.tweens.add({ targets: this.pspr, alpha: 0, duration: 250 }); this.p.hidden = true;
    this.cam.startFollow(this.mspr, true, .2, .2); battleUi(true); toast('A wild Emberkin appeared!');
    this.rings = [this.add.ellipse(0, 0, 20, 7).setStrokeStyle(1.5, 0x53A65D).setFillStyle(0x53A65D, .25), this.add.ellipse(0, 0, 20, 7).setStrokeStyle(1.5, 0xCB2A2A).setFillStyle(0xCB2A2A, .2)];
  }
  endBattle(msg) {
    const b = this.battle; if (!b) return; this.battle = null; if (this.rings) { this.rings.forEach(r => r.destroy()); this.rings = null; }
    this.p.x = this.mon.x + 10; this.p.y = this.mon.y + 2; this.trail = []; this.p.hidden = false;
    this.tweens.add({ targets: this.pspr, alpha: 1, duration: 300 }); this.cam.startFollow(this.pspr, true, .2, .2); battleUi(false); if (msg) toast(msg); ui(); save();
  }
  attack() {
    const b = this.battle, m = this.mon; if (!b || b.ending || m.act || b.atkCd > 0) return;
    b.atkCd = .55; m.act = 'atk'; this.mspr.play('e_atk_' + m.dir);
    this.time.delayedCall(170, () => {
      const f = b.foe, dx = f.x - m.x, dy = f.y - m.y, d = Math.hypot(dx, dy) || 1, fv = { right: [1, 0], left: [-1, 0], up: [0, -1], down: [0, 1] }[m.dir];
      if (d < 30 && (dx * fv[0] + dy * fv[1]) / d > .15) this.hurt(f, 6 + S.mon.lv * 2 + Math.floor(rnd(0, 4)), m);
    });
    this.mspr.once('animationcomplete', () => { m.act = null; });
  }
  dodge() {
    const b = this.battle, m = this.mon; if (!b || b.ending || b.dodgeCd > 0) return;
    let [vx, vy] = stickVec(this); if (!vx && !vy) [vx, vy] = { right: [-1, 0], left: [1, 0], up: [0, 1], down: [0, -1] }[m.dir];
    const n = Math.hypot(vx, vy) || 1; b.dodgeCd = 1.1; m.inv = .4; m.dash = { vx: vx / n * 240, vy: vy / n * 240, t: .15 };
    this.mspr.setAlpha(.6); this.time.delayedCall(350, () => this.mspr.setAlpha(1));
  }
  hurt(t, dmg, from) {
    const isMon = t === this.mon, spr = isMon ? this.mspr : t.spr;
    if (isMon) { if (t.inv > 0) return; S.mon.hp = Math.max(0, S.mon.hp - dmg); t.inv = .5; } else t.hp = Math.max(0, t.hp - dmg);
    const dx = t.x - from.x, dy = t.y - from.y, d = Math.hypot(dx, dy) || 1; for (let i = 0; i < 4; i++) this.moveBy(t, dx / d * 3, dy / d * 3);
    t.act = 'hit'; spr.play('e_hit'); spr.once('animationcomplete', () => { if (t.act === 'hit') t.act = null; });
    const n = this.add.text(t.x, t.y - 30, '-' + dmg, { fontFamily: 'Fable, Georgia, serif', fontStyle: 'bold', fontSize: '11px', color: '#fff', stroke: '#3A3A50', strokeThickness: 3 }).setOrigin(.5).setDepth(9999).setResolution(4);
    this.tweens.add({ targets: n, y: n.y - 10, alpha: 0, duration: 700, onComplete: () => n.destroy() });
    this.cam.shake(80, .004); battleUi(true);
    const b = this.battle;
    if (!isMon && t.hp <= 0 && !b.ending) { b.ending = true; t.act = 'faint'; t.spr.play('e_faint');
      t.spr.once('animationcomplete', () => this.tweens.add({ targets: t.spr, alpha: 0, duration: 500, onComplete: () => {
        t.spr.destroy(); this.wilds.splice(this.wilds.indexOf(t), 1); this.time.delayedCall(20000, () => this.spawnWild());
        const xp = 10 + t.lv * 3; S.mon.xp += xp; let msg = S.mon.name + ' won and gained ' + xp + ' XP!';
        while (S.mon.xp >= monNext()) { S.mon.xp -= monNext(); S.mon.lv++; S.mon.hp = monMax(); msg = S.mon.name + ' grew to level ' + S.mon.lv + '!'; }
        this.endBattle(msg);
      } })); }
    if (isMon && S.mon.hp <= 0 && !b.ending) { b.ending = true; t.act = 'faint'; this.mspr.play('e_faint');
      this.time.delayedCall(1200, () => fadeThen(() => {
        b.foe.cool = 4; S.mon.hp = monMax(); this.mon.act = null; this.mon.x = (DOOR.x - .5) * T; this.mon.y = (DOOR.y + 2) * T; this.mspr.play('e_walk_down').stop();
        this.battle = null; if (this.rings) { this.rings.forEach(r => r.destroy()); this.rings = null; } this.p.x = (DOOR.x + .5) * T; this.p.y = (DOOR.y + 2) * T; this.p.hidden = false; this.pspr.setAlpha(1); this.trail = [];
        this.cam.startFollow(this.pspr, true, .2, .2); battleUi(false); save(); ui();
      }, () => toast(S.mon.name + ' needed a rest at home'))); }
  }
  foeAI(w, dt) {
    const m = this.mon, dx = m.x - w.x, dy = m.y - w.y, d = Math.hypot(dx, dy) || 1;
    if (w.act === 'hit' || w.act === 'faint') return;
    w.t -= dt;
    if (w.act === 'wind') { if (w.t <= 0) { w.act = 'strike'; w.spr.play('e_atk_' + w.dir);
      this.time.delayedCall(170, () => { const ex = m.x - w.x, ey = m.y - w.y; if (this.battle && Math.hypot(ex, ey) < 28) this.hurt(m, 4 + w.lv * 2 + Math.floor(rnd(0, 3)), w); });
      w.spr.once('animationcomplete', () => { if (w.act === 'strike') { w.act = null; w.t = rnd(.7, 1.2); } }); } return; }
    if (w.act === 'strike') return;
    w.dir = this.dirOf(dx, dy, w.dir);
    if (d > 22) { this.moveBy(w, dx / d * 48 * dt, dy / d * 48 * dt); w.spr.play('e_walk_' + w.dir, true); }
    else { w.spr.play('e_walk_' + w.dir, true); w.spr.anims.stop(); w.spr.setFrame({ down: 0, left: 1, right: 2, up: 3 }[w.dir] * 4 + 1);
      if (w.t <= 0) { w.act = 'wind'; w.t = .5; w.spr.setFrame((4 + { down: 0, left: 1, right: 2, up: 3 }[w.dir]) * 4);
        const ex = this.add.text(w.x, w.y - 32, '!', { fontFamily: 'Fable, Georgia, serif', fontStyle: 'bold', fontSize: '14px', color: '#F2B22B', stroke: '#3A3A50', strokeThickness: 3 }).setOrigin(.5).setDepth(9999).setResolution(4);
        this.time.delayedCall(450, () => ex.destroy()); } }
  }

  // ---------- frame ----------
  update(_, ms) {
    const dt = Math.min(.05, ms / 1000), p = this.p, m = this.mon, b = this.battle;
    const [vx, vy] = modalOpen() ? [0, 0] : stickVec(this);
    if (!b) {
      if (!p.act && (vx || vy)) { const sp = 72 * dt; this.moveBy(p, vx * sp, vy * sp); p.dir = this.dirOf(vx, vy, p.dir); this.pspr.play('f_walk_' + p.dir, true); this.trail.push([p.x, p.y]); if (this.trail.length > 60) this.trail.shift(); }
      else if (!p.act) this.pspr.play('f_idle_' + p.dir, true);
      // companion follows the trail
      const tgt = this.trail.length > 9 ? this.trail[this.trail.length - 10] : null;
      if (tgt) { const dx = tgt[0] - m.x, dy = tgt[1] - m.y, d = Math.hypot(dx, dy);
        if (d > 3) { const sp = Math.min(d, 80 * dt); m.x += dx / d * sp; m.y += dy / d * sp; m.dir = this.dirOf(dx, dy, m.dir); this.mspr.play('e_walk_' + m.dir, true); }
        else this.idleMon(m, this.mspr); }
      else { const dx = p.x - m.x, dy = p.y - m.y, d = Math.hypot(dx, dy);   // (no trail yet: catch up if left behind)
        if (d > 26) { const sp = Math.min(d - 20, 80 * dt); m.x += dx / d * sp; m.y += dy / d * sp; m.dir = this.dirOf(dx, dy, m.dir); this.mspr.play('e_walk_' + m.dir, true); } else this.idleMon(m, this.mspr); }
      for (const w of this.wilds) { if (w.cool > 0) w.cool -= dt; this.wander(w, dt, MEADOW, 22, 'ember');
        if (w.cool <= 0 && (Math.hypot(w.x - p.x, w.y - p.y) < 20 || Math.hypot(w.x - m.x, w.y - m.y) < 18)) { this.startBattle(w); break; } }
    } else {
      b.atkCd -= dt; b.dodgeCd -= dt; m.inv -= dt;
      if (m.dash) { this.moveBy(m, m.dash.vx * dt, m.dash.vy * dt); if ((m.dash.t -= dt) <= 0) m.dash = null; }
      else if (!m.act) { if (vx || vy) { const sp = 85 * dt; this.moveBy(m, vx * sp, vy * sp); m.dir = this.dirOf(vx, vy, m.dir); this.mspr.play('e_walk_' + m.dir, true); } else this.idleMon(m, this.mspr); }
      if (!b.ending) this.foeAI(b.foe, dt);
      for (const w of this.wilds) if (w !== b.foe) this.wander(w, dt, MEADOW, 22, 'ember');
      btnCool();
    }
    for (const a of this.animals) this.wander(a, dt, PEN, a.kind === 'cow' ? 12 : 18, a.tex);
    this.placeAll();
  }
  idleMon(m, spr) { spr.anims.stop(); if (!m.act) spr.setFrame({ down: 0, left: 1, right: 2, up: 3 }[m.dir] * 4 + 1); }
  wander(a, dt, R, speed, tex) {
    if (a.act) return;
    a.t -= dt;
    if (a.t <= 0) { a.t = rnd(1.5, 4); a.goal = Math.random() < .55 ? [rnd(R.x0, R.x1 + 1) * T, rnd(R.y0, R.y1 + 1) * T] : null; }
    const isMon = tex === 'ember';
    if (a.goal) { const dx = a.goal[0] - a.x, dy = a.goal[1] - a.y, d = Math.hypot(dx, dy);
      if (d < 2) a.goal = null; else { const bx = a.x, by = a.y; this.moveBy(a, dx / d * speed * dt, dy / d * speed * dt); if (a.x === bx && a.y === by) a.goal = null; a.dir = this.dirOf(dx, dy, a.dir); (isMon ? a.spr.play('e_walk_' + a.dir, true) : a.spr.play(tex + '_walk_' + a.dir, true)); return; } }
    if (isMon) this.idleMon(a, a.spr); else a.spr.play(tex + '_idle_' + a.dir, true);
  }
  placeAll() {
    const p = this.p, m = this.mon;
    this.pspr.setPosition(Math.round(p.x), Math.round(p.y) + 1).setDepth(p.y);
    this.mspr.setPosition(Math.round(m.x), Math.round(m.y)).setDepth(m.y);
    for (const a of this.animals) a.spr.setPosition(Math.round(a.x), Math.round(a.y)).setDepth(a.y);
    for (const w of this.wilds) w.spr.setPosition(Math.round(w.x), Math.round(w.y)).setDepth(w.y);
    if (this.rings && this.battle) { const f = this.battle.foe; this.rings[0].setPosition(Math.round(m.x), Math.round(m.y) - 2).setDepth(m.y - 1); this.rings[1].setPosition(Math.round(f.x), Math.round(f.y) - 2).setDepth(f.y - 1).setVisible(f.hp > 0); }
  }
}

// ---------- input ----------
const stick = { x: 0, y: 0, id: null };
(() => {
  const el = $('stick'), knob = $('knob');
  const set = (cx, cy) => { const r = el.getBoundingClientRect(), dx = cx - (r.left + r.width / 2), dy = cy - (r.top + r.height / 2), d = Math.hypot(dx, dy), m = r.width / 2 - 10, k = d > m ? m / d : 1;
    stick.x = dx * k / m; stick.y = dy * k / m; knob.style.transform = `translate(${dx * k}px,${dy * k}px)`; };
  el.addEventListener('pointerdown', e => { stick.id = e.pointerId; el.setPointerCapture(e.pointerId); set(e.clientX, e.clientY); });
  el.addEventListener('pointermove', e => { if (e.pointerId === stick.id) set(e.clientX, e.clientY); });
  const up = e => { if (e.pointerId !== stick.id) return; stick.id = null; stick.x = stick.y = 0; knob.style.transform = ''; };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  const tap = (id, f) => $(id).addEventListener('pointerdown', e => { e.preventDefault(); if (window.scene && !modalOpen()) f(); });
  tap('use', () => scene.use()); tap('atk', () => scene.attack()); tap('dodge', () => scene.dodge());
  tap('run', () => { const b = scene.battle; if (b && !b.ending) { b.foe.cool = 5; b.foe.act = null; scene.endBattle('Got away safely'); } });
  $('bInfo').addEventListener('click', info);
})();
function stickVec(sc) {
  let x = stick.x, y = stick.y; const k = sc.keys;
  if (k) { if (k.LEFT.isDown || k.A.isDown) x = -1; if (k.RIGHT.isDown || k.D.isDown) x = 1; if (k.UP.isDown || k.W.isDown) y = -1; if (k.DOWN.isDown || k.S.isDown) y = 1; }
  const n = Math.hypot(x, y); if (n < .2) return [0, 0]; return n > 1 ? [x / n, y / n] : [x, y];
}

// ---------- UI ----------
let toastT;
function toast(t) { const el = $('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 1800); }
function pickSlot(i) { S.slot = i; ui(); toast(SLOTS[i].name); }
function ui() {
  $('goldN').textContent = S.gold + 'g';
  $('bagline').innerHTML = Object.keys(CROPS).filter(c => S.bag[c]).map(c => `<img src="${ASSETS['i_' + c]}"><span>${S.bag[c]}</span>`).join('');
  $('hotbar').innerHTML = SLOTS.map((s, i) => `<div class="slot${i === S.slot ? ' on' : ''}" data-i="${i}"><small>${i + 1}</small><img src="${ASSETS[s.icon]}">${s.seed ? `<b>${S.seeds[s.id]}</b>` : ''}</div>`).join('');
  for (const el of document.querySelectorAll('.slot')) el.onclick = () => pickSlot(+el.dataset.i);
}
function battleUi(on) {
  $('battle').style.display = on ? 'flex' : 'none';
  for (const id of ['atk', 'dodge', 'run']) $(id).style.display = on ? 'grid' : 'none';
  $('use').style.display = on ? 'none' : 'grid'; $('hotbar').style.display = on ? 'none' : 'flex'; $('top').style.display = $('topR').style.display = on ? 'none' : 'flex';
  if (!on || !scene.battle) return;
  const f = scene.battle.foe;
  $('myName').textContent = `${S.mon.name}  Lv ${S.mon.lv}`; $('myHp').style.width = (S.mon.hp / monMax() * 100) + '%'; $('myXp').style.width = (S.mon.xp / monNext() * 100) + '%';
  $('foeName').textContent = `Wild Emberkin  Lv ${f.lv}`; $('foeHp').style.width = (f.hp / f.max * 100) + '%';
}
function btnCool() { const b = scene.battle; if (!b) return; $('atk').classList.toggle('cool', b.atkCd > 0); $('dodge').classList.toggle('cool', b.dodgeCd > 0); }
const modalOpen = () => $('modal').style.display === 'flex';
function modal(html, wire) { $('mbox').innerHTML = html; $('modal').style.display = 'flex'; if (wire) wire(); }
function closeModal() { $('modal').style.display = 'none'; }
function fadeThen(mid, after) { const f = $('fade'); f.classList.add('on'); setTimeout(() => { mid(); f.classList.remove('on'); setTimeout(() => after && after(), 400); }, 600); }
function sleepAsk() {
  modal(`<h2>Go to bed?</h2><p>A new day will start. Every crop you watered today grows one stage, and ${S.mon.name} gets a full rest.</p>
    <div class="row" style="justify-content:flex-end"><button class="mbtn" id="mNo">Not yet</button><button class="mbtn go" id="mYes">Sleep</button></div>`,
  () => { $('mNo').onclick = closeModal; $('mYes').onclick = () => { closeModal(); scene.sleep(); }; });
}
function openChest() {
  const rows = Object.entries(CROPS).map(([c, d]) => `<div class="row"><img src="${ASSETS['i_s_' + c]}"><span>${d.name} seeds (${S.seeds[c]})</span><button class="mbtn" data-buy="${c}">Buy ${d.seed}g</button></div>`).join('');
  const total = Object.entries(CROPS).reduce((t, [c, d]) => t + S.bag[c] * d.sell, 0);
  modal(`<h2>Shipping chest</h2><p>Put your harvest in to sell it, or buy seeds.</p>
    <div class="row"><span><b>Sell your harvest</b><br>${Object.entries(CROPS).map(([c, d]) => `${d.name} ×${S.bag[c]} (${d.sell}g)`).join(', ')}</span><button class="mbtn go" id="mSell" ${total ? '' : 'disabled'}>Sell ${total}g</button></div>
    <hr style="border:0;border-top:2px dashed #B5754D">${rows}
    <div class="row" style="justify-content:flex-end"><button class="mbtn" id="mClose">Close</button></div>`, () => {
    $('mClose').onclick = closeModal;
    $('mSell').onclick = () => { S.gold += total; for (const c of Object.keys(CROPS)) S.bag[c] = 0; save(); ui(); closeModal(); toast('Sold for ' + total + 'g'); };
    for (const b of document.querySelectorAll('[data-buy]')) b.onclick = () => { const c = b.dataset.buy, d = CROPS[c]; if (S.gold < d.seed) return toast('Not enough gold'); S.gold -= d.seed; S.seeds[c]++; save(); ui(); openChest(); };
  });
}
function nameMon() {
  modal(`<h2>Welcome to your farm</h2><p>This little Fablemon has decided to stay with you. What will you call it?</p>
    <input class="name" id="mName" maxlength="12" value="${S.mon.name}"><p style="font-size:13px;opacity:.8">Dig, plant and water in the field below the house, then sleep to make crops grow. Wild Fablemon live in the meadow to the east.</p>
    <div class="row" style="justify-content:flex-end"><button class="mbtn go" id="mGo">Start</button></div>`, () => {
    $('mGo').onclick = () => { S.mon.name = ($('mName').value.trim() || 'Emberkin').slice(0, 12); S.named = true; save(); closeModal(); toast('Day 1 on the farm'); };
  });
}
function info() {
  modal(`<h2>Test farm</h2><p>A first slice of Fablemon in its new art style.</p>
    <p><b>Farm:</b> pick a tool on the bar, face a tile and press USE. Dig, plant, water, then sleep in the house. Harvest ripe crops with USE and sell them at the chest.</p>
    <p><b>Battles:</b> walk into a wild Fablemon in the meadow. Move with the stick, ATTACK when close, DODGE when it flashes "!".</p>
    <p><b>Keys:</b> WASD/arrows move, Space use/attack, K dodge, 1–5 tools.</p>
    <p style="font-size:13px">Farm, character and animal art: <b>Modern Farm</b> by LimeZu (limezu.itch.io).</p>
    <div class="row" style="justify-content:space-between"><button class="mbtn" id="mReset">Start over</button><button class="mbtn go" id="mClose">Close</button></div>`, () => {
    $('mClose').onclick = closeModal; $('mReset').onclick = () => { if (confirmReset()) { localStorage.removeItem(SAVE); location.reload(); } };
  });
}
function confirmReset() { return $('mReset').dataset.sure ? true : ($('mReset').dataset.sure = 1, $('mReset').textContent = 'Tap again to wipe', false); }

// ---------- boot ----------
const game = new Phaser.Game({
  type: Phaser.AUTO, backgroundColor: '#47975a', pixelArt: true, roundPixels: true,
  scale: { mode: Phaser.Scale.NONE, width: Math.round(innerWidth * DPR()), height: Math.round(innerHeight * DPR()), zoom: 1 / DPR() },
  scene: [Farm],
});
addEventListener('resize', () => { game.scale.resize(Math.round(innerWidth * DPR()), Math.round(innerHeight * DPR())); game.scale.setZoom(1 / DPR()); if (window.scene && scene.cam) scene.applyZoom(); });
