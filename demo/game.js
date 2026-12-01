// Fablemon: Wild Roots — the starting farm in the Modern Farm art direction (rebuild, 30 Nov 2026).
// Rules carried over from the original game: 6am start, 0.7s per game minute, pass out at 2am (wake on 75% energy),
// 270 energy with 2 per tool swing (scythe free), 28-day seasons, crops grow one day per watered night and die out of
// season, the watering can holds 40 and refills at water, the shipping bin pays the next morning, debris HP and drops,
// Ember Fablemon warm crops in their 7x7 work area (half a day of extra growth per day). Built by tools/demo/build_demo.py.
'use strict';
const T = 16, W = 56, H = 44, SAVE = 'fmFarm2';
const $ = id => document.getElementById(id);
const DPR = () => { let d = Math.max(1, Math.min(3, Math.round(window.devicePixelRatio || 1))); while (d > 1 && innerWidth * innerHeight * d * d > 6e6) d--; return d; };
const rnd = (a, b) => a + Math.random() * (b - a);
const SEASONS = ['Spring', 'Summer', 'Fall', 'Winter'], WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const seasonIdx = d => Math.floor((d - 1) / 28) % 4;
// crop: growth sheet row, days, seasons, seed price, sell price (the original game's numbers)
const CROPS = {
  turnip: { row: 0, name: 'Turnip', days: 4, seasons: [0], seed: 20, sell: 45 },
  carrot: { row: 1, name: 'Carrot', days: 5, seasons: [0], seed: 35, sell: 80 },
  tomato: { row: 2, name: 'Tomato', days: 7, seasons: [1], seed: 50, sell: 125 },
  corn: { row: 3, name: 'Corn', days: 10, seasons: [1, 2], seed: 80, sell: 220 },
  pumpkin: { row: 4, name: 'Pumpkin', days: 10, seasons: [2], seed: 100, sell: 380 },
};
const MATS = { wood: { name: 'Wood', sell: 2, icon: 'i_wood' }, stone: { name: 'Stone', sell: 2, icon: 'i_stone' }, fiber: { name: 'Fiber', sell: 1, icon: 'i_fiber' } };
const itemName = id => (MATS[id] || CROPS[id]).name, itemSell = id => (MATS[id] || CROPS[id]).sell, itemIcon = id => MATS[id] ? MATS[id].icon : 'i_' + id;
const STAGE_FRAME = [0, 2, 4, 6];
const cropStage = c => c.g >= CROPS[c.t].days ? 3 : Math.min(2, Math.floor(c.g * 3 / CROPS[c.t].days));
const cropRipe = c => c && c.g >= CROPS[c.t].days;
const DEBRIS = {
  weeds: { tex: ['tuft2', 'tuft3', 'tuft6', 'tuft7'], hp: 1, tool: 'scythe', drop: () => ({ fiber: Math.random() < .3 ? 2 : 1 }) },
  pebble: { tex: ['pebble'], hp: 1, tool: 'pickaxe', drop: () => ({ stone: 1 }) },
  rocks: { tex: ['rocks'], hp: 2, tool: 'pickaxe', drop: () => ({ stone: 2 }) },
  boulder: { tex: ['boulder'], hp: 6, tool: 'pickaxe', drop: () => ({ stone: 8 }) },
  bush: { tex: ['bush'], hp: 3, tool: 'axe', drop: () => ({ fiber: 2, wood: 1 }) },
  stump: { tex: ['stump'], hp: 4, tool: 'axe', drop: () => ({ wood: 4 }) },
  oak: { tex: ['oak'], hp: 8, tool: 'axe', tree: 'stump_oak', drop: () => ({ wood: 10 }) },
  pine: { tex: ['pine'], hp: 8, tool: 'axe', tree: 'stump_pine', drop: () => ({ wood: 10 }) },
  birch: { tex: ['birch'], hp: 8, tool: 'axe', tree: 'stump_birch', drop: () => ({ wood: 8 }) },
};
const TOOLS = [
  { id: 'hoe', icon: 'i_shovel', name: 'Hoe' }, { id: 'can', icon: 'i_can', name: 'Watering can' }, { id: 'axe', icon: 'i_axe', name: 'Axe' },
  { id: 'pickaxe', icon: 'i_pickaxe', name: 'Pickaxe' }, { id: 'scythe', icon: 'i_scythe', name: 'Scythe' }, { id: 'seeds', name: 'Seeds' },
];
const MAX_EN = 270, CAN_MAX = 40;

// ---------- save (the older test-farm save carries its Fablemon across) ----------
const fresh = () => ({ v: 2, day: 1, time: 360, energy: MAX_EN, gold: 500, slot: 0, seed: 'turnip', water: CAN_MAX, rain: false,
  seeds: { turnip: 6 }, bag: {}, ship: {}, soil: {}, cleared: {}, extra: [], mon: { name: 'Emberkin', lv: 5, xp: 0, hp: 50, job: null }, named: false });
let S = fresh();
try {
  const s = JSON.parse(localStorage.getItem(SAVE));
  if (s && s.v === 2) { S = Object.assign(fresh(), s); S.mon = Object.assign(fresh().mon, s.mon); }
  else { const o = JSON.parse(localStorage.getItem('fmTestFarm1')); if (o && o.mon) { Object.assign(S.mon, { name: o.mon.name || 'Emberkin', lv: o.mon.lv || 5, xp: o.mon.xp || 0 }); S.named = !!o.named; } }
} catch (e) {}
const save = () => { try { localStorage.setItem(SAVE, JSON.stringify(S)); } catch (e) {} };
const monMax = () => 30 + S.mon.lv * 4, monNext = () => S.mon.lv * 20;
const addItem = (id, n) => { S.bag[id] = (S.bag[id] || 0) + n; };

// ---------- map ----------
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const ter = Array.from({ length: H }, () => new Array(W).fill(0));      // 0 grass, 1 path, 2 water
const solid = Array.from({ length: H }, () => new Array(W).fill(false));
const rect = (g, x, y, w, h, v) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (j >= 0 && j < H && i >= 0 && i < W) g[j][i] = v; };
const HOUSE = { x: 24, y: 3 }, DOOR = { x: 29, y: 12 }, BIN = { x: 32, y: 12 }, WELL = { x: 36, y: 10 }, STAND = { x: 18, y: 11 };
const MEADOW = { x0: 44, y0: 22, x1: 53, y1: 40 };
rect(ter, 28, 13, 2, 6, 1); rect(ter, 2, 18, 54, 2, 1);
rect(ter, 7, 27, 7, 6, 2); rect(ter, 10, 30, 6, 6, 2); rect(ter, 6, 29, 3, 3, 2);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (ter[y][x] === 2) solid[y][x] = true;
rect(solid, HOUSE.x, HOUSE.y + 1, 8, 9, true); rect(solid, BIN.x, BIN.y, 2, 1, true); rect(solid, WELL.x, WELL.y + 1, 3, 1, true); rect(solid, STAND.x, STAND.y + 1, 3, 1, true);
const BORDER = [];
{ const R = mulberry(5150);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const d = Math.min(x, y, W - 1 - x, H - 1 - y);
    if (d < 2) { solid[y][x] = true; if ((x + y) % 2 === 0) BORDER.push([x, y, R() < .5 ? 'treeP' : 'treeC']); }
  } }
// debris: the original game's noise placement (clumps of trees and weeds, scattered rocks, bushes and stumps)
const DEB = []; const occ = Array.from({ length: H }, () => new Array(W).fill(-1));
{ const R = mulberry(20261130), G = 8, lat = [];
  for (let j = 0; j <= H / G + 2; j++) { lat.push([]); for (let i = 0; i <= W / G + 2; i++) lat[j].push(R()); }
  const noise = (x, y) => { const gx = x / G, gy = y / G, i = Math.floor(gx), j = Math.floor(gy), fx = gx - i, fy = gy - j, s = t => t * t * (3 - 2 * t);
    const a = lat[j][i], b = lat[j][i + 1], c = lat[j + 1][i], d = lat[j + 1][i + 1]; return a + (b - a) * s(fx) + (c - a) * s(fy) + (a - b - c + d) * s(fx) * s(fy); };
  const free = (x, y) => x > 2 && y > 2 && x < W - 3 && y < H - 3 && !solid[y][x] && !ter[y][x] && occ[y][x] < 0;
  const near = (x, y) => Math.hypot(x - 29, (y - 13) * 1.1) < 8.5 || (x >= MEADOW.x0 - 1 && y >= MEADOW.y0 - 1) || (y >= 16 && y <= 21) || (x >= 26 && x <= 31 && y < 20) || Math.hypot(x - 19, y - 12) < 3.5;
  const add = (k, x, y) => { occ[y][x] = DEB.length; DEB.push({ k, x, y, hp: DEBRIS[k].hp, v: Math.floor(R() * 4) }); };
  for (let y = 3; y < H - 3; y++) for (let x = 3; x < W - 3; x++) {
    if (!free(x, y) || near(x, y)) continue;
    const n = noise(x, y), r = R();
    if (n > .62) { let crowded = false; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const o = occ[y + dy] && occ[y + dy][x + dx]; if (o >= 0 && DEBRIS[DEB[o].k].tree) crowded = true; }
      if (!crowded && r < .5) { add(r < .2 ? 'pine' : r < .4 ? 'oak' : 'birch', x, y); continue; } if (r < .8) add('weeds', x, y); continue; }
    if (r < .13) add('weeds', x, y); else if (r < .175) add('pebble', x, y); else if (r < .195) add('rocks', x, y); else if (r < .202) add('boulder', x, y);
    else if (r < .216) add('bush', x, y); else if (r < .228) add('stump', x, y); else if (r < .24) add(R() < .5 ? 'oak' : 'pine', x, y);
  } }
const debAt = (x, y) => { if (x < 0 || y < 0 || x >= W || y >= H) return null; const i = occ[y][x]; if (i < 0) return null; const d = DEB[i]; return d && !d.gone ? d : null; };
const blocked = (tx, ty) => tx < 0 || ty < 0 || tx >= W || ty >= H || solid[ty][tx] || !!debAt(tx, ty);
// apply saved clearings once (a felled tree leaves its matching stump)
for (const k of Object.keys(S.cleared)) { const [x, y] = k.split(',').map(Number), d = debAt(x, y); if (!d) continue; const v = S.cleared[k];
  if (v === 'gone') d.gone = true; else { d.k = 'stump'; d.hp = DEBRIS.stump.hp; d.tex = v.startsWith('stump_') ? v : null; } }

class Farm extends Phaser.Scene {
  constructor() { super('farm'); }
  preload() {
    for (const [k, v] of Object.entries(ASSETS)) {
      if (k === 'terrain') this.load.spritesheet(k, v, { frameWidth: 16, frameHeight: 16 });
      else if (k === 'farmer_mine') this.load.spritesheet(k, v, { frameWidth: 48, frameHeight: 64 });
      else if (k === 'farmer') this.load.spritesheet(k, v, { frameWidth: 48, frameHeight: 64 });
      else if (k === 'cow') this.load.spritesheet(k, v, { frameWidth: 48, frameHeight: 48 });
      else if (k === 'henW' || k === 'henB') this.load.spritesheet(k, v, { frameWidth: 16, frameHeight: 16 });
      else if (k === 'crops') this.load.spritesheet(k, v, { frameWidth: 16, frameHeight: 32 });
      else if (k === 'ember') this.load.spritesheet(k, v, { frameWidth: 32, frameHeight: 32 });
      else this.load.image(k, v);
    }
  }
  create() {
    window.scene = this; this.sleeping = false;
    const tt = this.textures.get('terrain'); if (!tt.has('soil_d')) { tt.add('soil_d', 0, 331, 140, 26, 25); tt.add('soil_w', 0, 331, 204, 26, 25); }
    if (!this.textures.exists('ground')) this.makeGround(); this.add.image(0, 0, 'ground').setOrigin(0).setDepth(-10);
    if (!this.anims.exists('f_idle_down')) this.makeAnims();
    this.makeProps();
    for (const [x, y] of S.extra) if (occ[y][x] < 0 || DEB[occ[y][x]].gone) { occ[y][x] = DEB.length; DEB.push({ k: 'weeds', x, y, hp: 1, v: (x + y) % 4, extra: 1 }); }
    for (const d of DEB) { d.spr = null; if (!d.gone) this.drawDeb(d); }
    this.soilSpr = {}; for (const k of Object.keys(S.soil)) this.drawSoil(k);
    this.p = { x: (DOOR.x + .5) * T, y: (DOOR.y + 2) * T, dir: 'down', act: null };
    this.pspr = this.add.sprite(0, 0, 'farmer', 0).setOrigin(.5, 1); this.trail = Array.from({ length: 20 }, (_, i) => [this.p.x, this.p.y + 19 - i]);
    this.mon = { x: this.p.x, y: this.p.y + 18, dir: 'down', act: null, inv: 0, t: 0 };
    if (S.mon.job) { this.mon.x = S.mon.job.x * T + 8; this.mon.y = S.mon.job.y * T + 12; }
    this.mspr = this.add.sprite(0, 0, 'ember', 1).setOrigin(.5, 30 / 32);
    this.wilds = []; this.spawnWild(); this.spawnWild();
    this.night = this.add.rectangle(0, 0, 10, 10, 0x1a1f4a).setOrigin(0).setScrollFactor(0).setDepth(9000).setAlpha(0);
    this.rainG = this.add.graphics().setScrollFactor(0).setDepth(9001); this.drops = Array.from({ length: 70 }, () => [Math.random() * 1.2, Math.random()]);
    this.cam = this.cameras.main; this.cam.setBounds(0, 0, W * T, H * T); this.cam.setRoundPixels(true);
    this.applyZoom(); this.cam.startFollow(this.pspr, true, .2, .2);
    this.keys = this.input.keyboard.addKeys('UP,DOWN,LEFT,RIGHT,W,A,S,D');
    this.input.keyboard.on('keydown', ev => {
      if (modalOpen()) return;
      const n = '123456'.indexOf(ev.key); if (n >= 0) pickSlot(n);
      if (ev.key === ' ' || ev.key === 'e' || ev.key === 'E') { if (this.battle) this.attack(); else this.use(); }
      if (ev.key === 'j' || ev.key === 'J') this.attack();
      if (ev.key === 'k' || ev.key === 'K') this.dodge();
    });
    this.clockAcc = 0; this.placeAll(); battleUi(false); ui(); this.light();
    if (window._morning) { const [paid, died, ns, po] = window._morning; window._morning = null; const msg = [dateStr() + (S.rain ? '. It\'s raining, so the crops are watered.' : '.')];
      if (po) msg.unshift('You passed out and woke up at home.'); if (ns) msg.push('A new season has started.'); if (died) msg.push(died + ' crop' + (died > 1 ? 's' : '') + ' withered with the season.'); if (paid) msg.push('The shipping bin paid you ' + paid + 'g.');
      this.time.delayedCall(500, () => toast(msg.join(' '), 3600)); }
    else if (!S.named) nameMon(); else toast(dateStr());
  }
  applyZoom() { const w = this.scale.width, h = this.scale.height; this.cam.setZoom(Math.max(1, Math.round(Math.min(w, h) / (T * 13)))); this.night.setSize(w, h); }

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
    cv.refresh();
  }
  makeProps() {
    const prop = (key, tx, ty) => this.add.image((tx + .5) * T, (ty + 1) * T, key).setOrigin(.5, 1).setDepth((ty + 1) * T - 1);
    this.add.image(HOUSE.x * T, (HOUSE.y + 10) * T, 'house').setOrigin(0, 1).setDepth((HOUSE.y + 10) * T - 1);
    this.add.image(BIN.x * T, (BIN.y + 1) * T + 1, 'chest').setOrigin(0, 1).setDepth((BIN.y + 1) * T - 1);
    this.add.image(WELL.x * T, (WELL.y + 2) * T, 'well').setOrigin(0, 1).setDepth((WELL.y + 2) * T - 1);
    this.add.image(STAND.x * T, (STAND.y + 2) * T, 'stand').setOrigin(0, 1).setDepth((STAND.y + 2) * T - 1);
    for (const [x, y, k] of BORDER) prop(k, x, y);
    const R = mulberry(77);
    for (let i = 0; i < 90; i++) { const x = Math.floor(R() * W), y = Math.floor(R() * H), k = 'tuft' + [1, 4, 5, 8, 9, 10, 11][Math.floor(R() * 7)]; if (ter[y][x] || solid[y][x] || occ[y][x] >= 0) continue; this.add.image(x * T + 8, y * T + 12, k).setDepth(-6); }
  }
  makeAnims() {
    const A = this.anims, DIR = { right: 0, up: 1, left: 2, down: 3 };
    const fr = (row, dir, n) => Array.from({ length: n }, (_, i) => ({ key: 'farmer', frame: row * 56 + DIR[dir] * n + i }));
    for (const d of Object.keys(DIR)) {
      A.create({ key: 'f_idle_' + d, frames: fr(1, d, 6), frameRate: 6, repeat: -1 });
      A.create({ key: 'f_walk_' + d, frames: fr(2, d, 6), frameRate: 10, repeat: -1 });
      A.create({ key: 'f_pick_' + d, frames: fr(3, d, 9), frameRate: 20, repeat: 0 });
      A.create({ key: 'f_dig_' + d, frames: fr(5, d, 9), frameRate: 17, repeat: 0 });
      A.create({ key: 'f_water_' + d, frames: fr(7, d, 14), frameRate: 24, repeat: 0 });
      A.create({ key: 'f_chop_' + d, frames: fr(9, d, 10), frameRate: 20, repeat: 0 });
      A.create({ key: 'f_mine_' + d, frames: Array.from({ length: 10 }, (_, i) => ({ key: 'farmer_mine', frame: DIR[d] * 10 + i })), frameRate: 20, repeat: 0 });
    }
    const ER = { down: 0, left: 1, right: 2, up: 3 }, ef = (row, n = 4) => Array.from({ length: n }, (_, i) => ({ key: 'ember', frame: row * 4 + i }));
    for (const d of Object.keys(ER)) { A.create({ key: 'e_walk_' + d, frames: ef(ER[d]), frameRate: 7, repeat: -1 }); A.create({ key: 'e_atk_' + d, frames: ef(4 + ER[d]), frameRate: 12, repeat: 0 }); }
    A.create({ key: 'e_hit', frames: ef(8, 2), frameRate: 8, repeat: 0 }); A.create({ key: 'e_faint', frames: ef(9), frameRate: 5, repeat: 0 });
  }
  drawDeb(d) {
    const D = DEBRIS[d.k], key = d.tex || D.tex[d.v % D.tex.length];
    if (d.spr) d.spr.destroy();
    d.spr = this.add.image(d.x * T + 8, (d.y + 1) * T - (d.k === 'weeds' ? 3 : 0), key).setOrigin(.5, 1).setDepth((d.y + 1) * T - 2);
  }
  drawSoil(k) {
    const [x, y] = k.split(',').map(Number), s = S.soil[k]; let o = this.soilSpr[k];
    if (!s) { if (o) { o.soil.destroy(); if (o.crop) o.crop.destroy(); if (o.heat) o.heat.destroy(); delete this.soilSpr[k]; } return; }
    if (!o) o = this.soilSpr[k] = { soil: this.add.image(x * T + 8, y * T + 8, 'terrain', 'soil_d').setDepth(-4) };
    o.soil.setFrame(s.w ? 'soil_w' : 'soil_d');
    if (s.c) { if (!o.crop) o.crop = this.add.sprite(x * T + 8, y * T + 15, 'crops', 0).setOrigin(.5, 1); o.crop.setFrame(CROPS[s.c.t].row * 7 + STAGE_FRAME[cropStage(s.c)]).setDepth(y * T + 12); }
    else if (o.crop) { o.crop.destroy(); o.crop = null; }
    if (s.heat && s.c && !o.heat) o.heat = this.add.ellipse(x * T + 8, y * T + 12, 12, 5, 0xF2B22B, .35).setDepth(-3);
    if ((!s.heat || !s.c) && o.heat) { o.heat.destroy(); o.heat = null; }
  }

  // ---------- helpers ----------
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
  pop(x, y, items) { let i = 0; for (const id of Object.keys(items)) {
    const im = this.add.image(x * T + 8 + (i - .5) * 9, y * T + 4, itemIcon(id)).setDisplaySize(10, 10).setDepth(9990);
    this.tweens.add({ targets: im, y: im.y - 14, alpha: 0, duration: 900, delay: i * 80, onComplete: () => im.destroy() }); i++; } }
  chips(x, y, col) { for (let i = 0; i < 5; i++) { const c = this.add.rectangle(x, y, 2, 2, col).setDepth(9990); this.tweens.add({ targets: c, x: x + rnd(-10, 10), y: y + rnd(-12, 2), alpha: 0, duration: 380, onComplete: () => c.destroy() }); } }

  // ---------- actions ----------
  use() {
    if (this.p.act || this.battle || this.sleeping) return;
    const [fx, fy] = this.front(this.p), k = fx + ',' + fy, s = S.soil[k], tool = TOOLS[S.slot].id;
    if (fy === DOOR.y && fx >= DOOR.x - 1 && fx <= DOOR.x) return sleepAsk();
    if (fy === BIN.y && fx >= BIN.x && fx <= BIN.x + 1) return openBin();
    if (fy === STAND.y + 1 && fx >= STAND.x && fx <= STAND.x + 2) return openShop();
    if (Math.hypot(this.mon.x - (fx * T + 8), this.mon.y - (fy * T + 10)) < 12) return monMenu();
    if (s && s.c && cropRipe(s.c)) return this.act('pick', 0, () => { addItem(s.c.t, 1); this.pop(fx, fy, { [s.c.t]: 1 }); toast('+1 ' + CROPS[s.c.t].name); s.c = null; s.heat = 0; this.drawSoil(k); ui(); save(); });
    const d = debAt(fx, fy);
    const atWater = (ter[fy] && ter[fy][fx] === 2) || (fy === WELL.y + 1 && fx >= WELL.x && fx <= WELL.x + 2);
    if (tool === 'can' && atWater) {
      if (S.water >= CAN_MAX) return toast('Your watering can is already full'); return this.act('water', 0, () => { S.water = CAN_MAX; toast('Filled your watering can'); ui(); save(); }); }
    if (d) {
      const D = DEBRIS[d.k];
      if (tool !== D.tool) return toast({ axe: 'Use the axe on that', pickaxe: 'Use the pickaxe on that', scythe: 'Use the scythe on that' }[D.tool]);
      return this.act(tool === 'scythe' ? 'pick' : tool === 'pickaxe' ? 'mine' : 'chop', tool === 'scythe' ? 0 : 2, () => this.hit(d));
    }
    if (tool === 'hoe') {
      if (s) return toast('This soil is already dug');
      if (blocked(fx, fy) || ter[fy][fx] || (fx >= MEADOW.x0 && fy >= MEADOW.y0)) return toast('You can only dig the grass on your farm');
      return this.act('dig', 2, () => { S.soil[k] = { w: S.rain, c: null }; this.drawSoil(k); save(); });
    }
    if (tool === 'pickaxe' && s && !s.c) return this.act('mine', 2, () => { delete S.soil[k]; this.drawSoil(k); save(); });
    if (tool === 'can') {
      if (!s) return toast('Water dug soil');
      if (!S.water) return toast('Your can is empty. Fill it at the pond or the well');
      return this.act('water', 2, () => { S.water--; s.w = true; this.drawSoil(k); ui(); save(); });
    }
    if (tool === 'seeds') {
      const c = S.seed;
      if (!s) return toast('Dig the soil with your hoe first');
      if (s.c) return toast('Something is already growing here');
      if (!S.seeds[c]) return toast('No seeds left. Buy more at the seed stall');
      if (!CROPS[c].seasons.includes(seasonIdx(S.day))) return toast(CROPS[c].name + ' won\'t grow in ' + SEASONS[seasonIdx(S.day)]);
      return this.act('pick', 0, () => { S.seeds[c]--; if (!S.seeds[c]) delete S.seeds[c]; s.c = { t: c, g: 0 }; this.drawSoil(k); ui(); save(); });
    }
    return this.act(tool === 'scythe' ? 'pick' : tool === 'can' ? 'water' : tool === 'hoe' ? 'dig' : tool === 'pickaxe' ? 'mine' : 'chop', 0, () => {});
  }
  act(kind, cost, done) {
    const p = this.p;
    if (cost && S.energy < cost) return toast("You're exhausted. Go to bed to recover.");
    S.energy -= cost; ui(); p.act = kind; this.pspr.play('f_' + kind + '_' + p.dir);
    this.pspr.once('animationcomplete', () => { p.act = null; done(); });
  }
  hit(d) {
    const D = DEBRIS[d.k]; d.hp--;
    this.chips(d.x * T + 8, d.y * T + 6, D.tool === 'pickaxe' ? 0x978072 : D.tool === 'scythe' ? 0x64B63B : 0xB5754D);
    if (d.hp > 0) { const x0 = d.x * T + 8; this.tweens.add({ targets: d.spr, x: x0 + 1.5, duration: 45, yoyo: true, repeat: 1, onComplete: () => d.spr && d.spr.setX(x0) }); return; }
    const items = D.drop(); for (const [id, n] of Object.entries(items)) addItem(id, n);
    this.pop(d.x, d.y, items); toast(Object.entries(items).map(([id, n]) => `+${n} ${itemName(id)}`).join('   '));
    const key = d.x + ',' + d.y;
    if (D.tree) {
      const old = d.spr; this.tweens.add({ targets: old, angle: 75, alpha: 0, duration: 550, onComplete: () => old.destroy() });
      d.spr = null; d.k = 'stump'; d.hp = DEBRIS.stump.hp; d.tex = D.tree; S.cleared[key] = D.tree; this.drawDeb(d);
    } else {
      d.gone = true; d.spr.destroy(); d.spr = null;
      if (d.extra) S.extra = S.extra.filter(([x, y]) => x !== d.x || y !== d.y); else S.cleared[key] = 'gone';
    }
    ui(); save();
  }
  newDay(passedOut) {
    const prevSeason = seasonIdx(S.day);
    let paid = 0; for (const [id, n] of Object.entries(S.ship)) paid += itemSell(id) * n; S.ship = {}; S.gold += paid;
    S.day++; S.time = 360; S.energy = passedOut ? Math.round(MAX_EN * .75) : MAX_EN; S.mon.hp = monMax();
    const si = seasonIdx(S.day), newSeason = si !== prevSeason; let died = 0;
    for (const s of Object.values(S.soil)) {
      if (s.c && s.w && !cropRipe(s.c)) { s.c.g++;
        if (s.heat && !cropRipe(s.c)) { s.c.warm = (s.c.warm || 0) + .5; if (s.c.warm >= 1) { s.c.g++; s.c.warm -= 1; } } }
      s.heat = 0; s.w = false;
      if (newSeason && s.c && !CROPS[s.c.t].seasons.includes(si)) { s.c = null; died++; }
    }
    S.rain = si !== 3 && Math.random() < .2; if (S.rain) for (const s of Object.values(S.soil)) s.w = true;
    // Ember helper: warms the growing crops in its work area (7x7 for a first form); the warmth counts at the next night
    if (S.mon.job) { const { x, y } = S.mon.job; for (let j = y - 3; j <= y + 3; j++) for (let i = x - 3; i <= x + 3; i++) { const s = S.soil[i + ',' + j]; if (s && s.c && !cropRipe(s.c)) s.heat = 1; } }
    // a few weeds creep back onto open grass
    for (let n = 0, tries = 0; n < 4 && tries < 300; tries++) { const x = 3 + Math.floor(Math.random() * (W - 6)), y = 3 + Math.floor(Math.random() * (H - 6));
      if (blocked(x, y) || ter[y][x] || S.soil[x + ',' + y] || (x >= MEADOW.x0 && y >= MEADOW.y0) || Math.hypot(x - 29, y - 13) < 6 || S.extra.some(([a, b]) => a === x && b === y)) continue;
      S.extra.push([x, y]); n++; }
    save();
    return [paid, died, newSeason];
  }
  sleep(passedOut) {
    if (this.sleeping) return; this.sleeping = true;
    fadeThen(() => { window._morning = [...this.newDay(passedOut), passedOut]; this.scene.restart(); });
  }

  // ---------- battle ----------
  startBattle(w) {
    if (this.battle || w.cool > 0) return;
    if (S.mon.job) { w.cool = 4; return toast(S.mon.name + ' is working on the farm. Call it back to battle.'); }
    this.battle = { foe: w, atkCd: 0, dodgeCd: 0, ending: false }; w.act = null; w.t = .6;
    this.tweens.add({ targets: this.pspr, alpha: 0, duration: 250 }); this.cam.startFollow(this.mspr, true, .2, .2); battleUi(true); toast('A wild Emberkin appeared!');
    this.rings = [this.add.ellipse(0, 0, 20, 7).setStrokeStyle(1.5, 0x53A65D).setFillStyle(0x53A65D, .25), this.add.ellipse(0, 0, 20, 7).setStrokeStyle(1.5, 0xCB2A2A).setFillStyle(0xCB2A2A, .2)];
  }
  endBattle(msg) {
    const b = this.battle; if (!b) return; this.battle = null; if (this.rings) { this.rings.forEach(r => r.destroy()); this.rings = null; }
    this.p.x = this.mon.x + 10; this.p.y = this.mon.y + 2; if (!this.free(this.p.x, this.p.y)) this.p.x = this.mon.x; this.trail = [];
    this.tweens.add({ targets: this.pspr, alpha: 1, duration: 300 }); this.cam.startFollow(this.pspr, true, .2, .2); battleUi(false); if (msg) toast(msg); ui(); save();
  }
  attack() {
    const b = this.battle, m = this.mon; if (!b || b.ending || m.act || b.atkCd > 0) return;
    b.atkCd = .55; m.act = 'atk'; this.mspr.play('e_atk_' + m.dir);
    this.time.delayedCall(170, () => { if (!this.battle) return; const f = b.foe, dx = f.x - m.x, dy = f.y - m.y, d = Math.hypot(dx, dy) || 1, fv = { right: [1, 0], left: [-1, 0], up: [0, -1], down: [0, 1] }[m.dir];
      if (d < 30 && (dx * fv[0] + dy * fv[1]) / d > .15) this.hurt(f, 6 + S.mon.lv * 2 + Math.floor(rnd(0, 4)), m); });
    this.mspr.once('animationcomplete', () => { if (m.act === 'atk') m.act = null; });
  }
  dodge() {
    const b = this.battle, m = this.mon; if (!b || b.ending || b.dodgeCd > 0) return;
    let [vx, vy] = stickVec(this); if (!vx && !vy) [vx, vy] = { right: [-1, 0], left: [1, 0], up: [0, 1], down: [0, -1] }[m.dir];
    const n = Math.hypot(vx, vy) || 1; b.dodgeCd = 1.1; m.inv = .4; m.dash = { vx: vx / n * 240, vy: vy / n * 240, t: .15 };
    this.mspr.setAlpha(.6); this.time.delayedCall(350, () => this.mspr.setAlpha(1));
  }
  hurt(t, dmg, from) {
    const isMon = t === this.mon, spr = isMon ? this.mspr : t.spr, b = this.battle; if (!b) return;
    if (isMon) { if (t.inv > 0) return; S.mon.hp = Math.max(0, S.mon.hp - dmg); t.inv = .5; } else t.hp = Math.max(0, t.hp - dmg);
    const dx = t.x - from.x, dy = t.y - from.y, d = Math.hypot(dx, dy) || 1; for (let i = 0; i < 4; i++) this.moveBy(t, dx / d * 3, dy / d * 3);
    t.act = 'hit'; spr.play('e_hit'); spr.once('animationcomplete', () => { if (t.act === 'hit') t.act = null; });
    const n = this.add.text(t.x, t.y - 30, '-' + dmg, { fontFamily: 'Fable, Georgia, serif', fontStyle: 'bold', fontSize: '11px', color: '#fff', stroke: '#3A3A50', strokeThickness: 3 }).setOrigin(.5).setDepth(9999).setResolution(4);
    this.tweens.add({ targets: n, y: n.y - 10, alpha: 0, duration: 700, onComplete: () => n.destroy() }); this.cam.shake(80, .004); battleUi(true);
    if (!isMon && t.hp <= 0 && !b.ending) { b.ending = true; t.act = 'faint'; t.spr.play('e_faint');
      t.spr.once('animationcomplete', () => this.tweens.add({ targets: t.spr, alpha: 0, duration: 500, onComplete: () => {
        t.spr.destroy(); this.wilds.splice(this.wilds.indexOf(t), 1); this.time.delayedCall(20000, () => this.spawnWild());
        const xp = 10 + t.lv * 3; S.mon.xp += xp; let msg = S.mon.name + ' won and gained ' + xp + ' XP!';
        while (S.mon.xp >= monNext()) { S.mon.xp -= monNext(); S.mon.lv++; S.mon.hp = monMax(); msg = S.mon.name + ' grew to level ' + S.mon.lv + '!'; }
        this.endBattle(msg); } })); }
    if (isMon && S.mon.hp <= 0 && !b.ending) { b.ending = true; t.act = 'faint'; this.mspr.play('e_faint');
      this.time.delayedCall(1200, () => fadeThen(() => {
        b.foe.cool = 4; S.mon.hp = monMax(); this.mon.act = null; this.mon.x = (DOOR.x - .5) * T; this.mon.y = (DOOR.y + 2) * T;
        this.battle = null; if (this.rings) { this.rings.forEach(r => r.destroy()); this.rings = null; } this.p.x = (DOOR.x + .5) * T; this.p.y = (DOOR.y + 2) * T; this.pspr.setAlpha(1); this.trail = [];
        this.cam.startFollow(this.pspr, true, .2, .2); battleUi(false); save(); ui();
      }, () => toast(S.mon.name + ' needed a rest at home'))); }
  }
  foeAI(w, dt) {
    const m = this.mon, dx = m.x - w.x, dy = m.y - w.y, d = Math.hypot(dx, dy) || 1, DI = { down: 0, left: 1, right: 2, up: 3 };
    if (w.act === 'hit' || w.act === 'faint') return;
    w.t -= dt;
    if (w.act === 'wind') { if (w.t <= 0) { w.act = 'strike'; w.spr.play('e_atk_' + w.dir);
      this.time.delayedCall(170, () => { if (this.battle && Math.hypot(m.x - w.x, m.y - w.y) < 28) this.hurt(m, 4 + w.lv * 2 + Math.floor(rnd(0, 3)), w); });
      w.spr.once('animationcomplete', () => { if (w.act === 'strike') { w.act = null; w.t = rnd(.7, 1.2); } }); } return; }
    if (w.act === 'strike') return;
    w.dir = this.dirOf(dx, dy, w.dir);
    if (d > 22) { this.moveBy(w, dx / d * 48 * dt, dy / d * 48 * dt); w.spr.play('e_walk_' + w.dir, true); }
    else { w.spr.anims.stop(); w.spr.setFrame(DI[w.dir] * 4 + 1);
      if (w.t <= 0) { w.act = 'wind'; w.t = .5; w.spr.setFrame((4 + DI[w.dir]) * 4);
        const ex = this.add.text(w.x, w.y - 32, '!', { fontFamily: 'Fable, Georgia, serif', fontStyle: 'bold', fontSize: '14px', color: '#F2B22B', stroke: '#3A3A50', strokeThickness: 3 }).setOrigin(.5).setDepth(9999).setResolution(4);
        this.time.delayedCall(450, () => ex.destroy()); } }
  }

  // ---------- frame ----------
  update(_, ms) {
    const dt = Math.min(.05, ms / 1000), p = this.p, m = this.mon, b = this.battle;
    const [vx, vy] = modalOpen() || this.sleeping ? [0, 0] : stickVec(this);
    if (!modalOpen() && !b && !this.sleeping) { this.clockAcc += dt;
      while (this.clockAcc >= .7) { this.clockAcc -= .7; S.time++; if (S.time % 10 === 0) { ui(); this.light(); if (S.time % 60 === 0) save(); }
        if (S.time >= 26 * 60) { this.sleep(true); break; } } }
    if (!b) {
      if (!p.act && (vx || vy)) { const sp = 72 * dt; this.moveBy(p, vx * sp, vy * sp); p.dir = this.dirOf(vx, vy, p.dir); this.pspr.play('f_walk_' + p.dir, true); }
      else if (!p.act) this.pspr.play('f_idle_' + p.dir, true);
      // breadcrumb trail of where the farmer has walked, one point per pixel travelled
      const last = this.trail[this.trail.length - 1];
      if (!last || Math.hypot(p.x - last[0], p.y - last[1]) >= 1) { this.trail.push([p.x, p.y]); if (this.trail.length > 120) this.trail.shift(); }
      if (S.mon.job) this.workMon(dt);
      else this.followMon(dt);
      for (const w of this.wilds) { if (w.cool > 0) w.cool -= dt; this.wander(w, dt, MEADOW, 22);
        if (w.cool <= 0 && (Math.hypot(w.x - p.x, w.y - p.y) < 20 || (!S.mon.job && Math.hypot(w.x - m.x, w.y - m.y) < 18))) { this.startBattle(w); break; } }
    } else {
      b.atkCd -= dt; b.dodgeCd -= dt; m.inv -= dt;
      if (m.dash) { this.moveBy(m, m.dash.vx * dt, m.dash.vy * dt); if ((m.dash.t -= dt) <= 0) m.dash = null; }
      else if (!m.act) { if (vx || vy) { const sp = 85 * dt; this.moveBy(m, vx * sp, vy * sp); m.dir = this.dirOf(vx, vy, m.dir); this.mspr.play('e_walk_' + m.dir, true); } else this.idleMon(m, this.mspr); }
      if (!b.ending) this.foeAI(b.foe, dt);
      for (const w of this.wilds) if (w !== b.foe) this.wander(w, dt, MEADOW, 22);
      btnCool();
    }
    this.rainG.clear(); if (S.rain) this.drawRain(dt);
    this.placeAll();
  }
  followMon(dt) {
    // walk the farmer's own path and stay about 22px behind it, so it never lands on top of the farmer
    const m = this.mon, p = this.p, tr = this.trail; let tx = m.x, ty = m.y;
    if (Math.hypot(p.x - m.x, p.y - m.y) > 110) { m.x = p.x; m.y = p.y + 14; tx = m.x; ty = m.y; }
    let acc = 0;
    for (let i = tr.length - 1; i > 0; i--) { acc += Math.hypot(tr[i][0] - tr[i - 1][0], tr[i][1] - tr[i - 1][1]); if (acc >= 22) { tx = tr[i - 1][0]; ty = tr[i - 1][1]; break; } }
    if (acc < 22) { tx = m.x; ty = m.y; }
    const dx = tx - m.x, dy = ty - m.y, d = Math.hypot(dx, dy);
    if (d > .6) { const st = Math.min(d, (d > 8 ? 95 : 72) * dt); m.x += dx / d * st; m.y += dy / d * st;
      if (d > 1.5) m.dir = this.dirOf(dx, dy, m.dir); this.mspr.play('e_walk_' + m.dir, true); }
    else this.idleMon(m, this.mspr);
  }
  workMon(dt) { const j = S.mon.job; this.wander(this.mon, dt, { x0: j.x - 3, y0: j.y - 3, x1: j.x + 3, y1: j.y + 3 }, 14, this.mspr); }
  idleMon(m, spr) { spr.anims.stop(); if (!m.act) spr.setFrame({ down: 0, left: 1, right: 2, up: 3 }[m.dir] * 4 + 1); }
  wander(a, dt, R, speed, spr) {
    spr = spr || a.spr; if (a.act) return;
    a.t -= dt;
    if (a.t <= 0) { a.t = rnd(1.5, 4); a.goal = Math.random() < .55 ? [(rnd(R.x0, R.x1 + 1)) * T, (rnd(R.y0, R.y1 + 1)) * T] : null; }
    if (a.goal) { const dx = a.goal[0] - a.x, dy = a.goal[1] - a.y, d = Math.hypot(dx, dy);
      if (d < 2) a.goal = null; else { const bx = a.x, by = a.y; this.moveBy(a, dx / d * speed * dt, dy / d * speed * dt); if (a.x === bx && a.y === by) a.goal = null; a.dir = this.dirOf(dx, dy, a.dir); spr.play('e_walk_' + a.dir, true); return; } }
    this.idleMon(a, spr);
  }
  light() {
    const t = S.time, a = t < 18 * 60 ? 0 : t < 20 * 60 ? (t - 18 * 60) / 120 * .42 : Math.min(.55, .42 + (t - 20 * 60) / 240 * .13);
    this.night.setAlpha(a + (S.rain ? .12 : 0));
  }
  drawRain(dt) {
    // the rain layer ignores scrolling but is still zoomed about the screen centre, so draw in that space
    const g = this.rainG, w = this.scale.width, h = this.scale.height, z = this.cam.zoom, cx = w / 2, cy = h / 2;
    g.lineStyle(1, 0x9DB8D8, .55);
    for (const d of this.drops) { d[1] += dt * 1.6; d[0] -= dt * .25; if (d[1] > 1) { d[1] -= 1; d[0] = Math.random() * 1.2; } if (d[0] < 0) d[0] += 1.2;
      const X = cx + (d[0] * w - cx) / z, Y = cy + (d[1] * h - cy) / z; g.lineBetween(X, Y, X - 3, Y + 8); }
  }
  placeAll() {
    const p = this.p, m = this.mon;
    this.pspr.setPosition(Math.round(p.x), Math.round(p.y) + 1).setDepth(p.y);
    this.mspr.setPosition(Math.round(m.x), Math.round(m.y)).setDepth(m.y);
    for (const w of this.wilds) w.spr.setPosition(Math.round(w.x), Math.round(w.y)).setDepth(w.y);
    if (this.rings && this.battle) { const f = this.battle.foe; this.rings[0].setPosition(Math.round(m.x), Math.round(m.y) - 2).setDepth(m.y - 1); this.rings[1].setPosition(Math.round(f.x), Math.round(f.y) - 2).setDepth(f.y - 1).setVisible(f.hp > 0); }
  }
  showArea() { const j = S.mon.job; if (!j) return; const r = this.add.rectangle((j.x - 3) * T, (j.y - 3) * T, 7 * T, 7 * T).setOrigin(0).setStrokeStyle(1, 0xF2B22B).setFillStyle(0xF2B22B, .12).setDepth(9500);
    this.tweens.add({ targets: r, alpha: 0, delay: 1400, duration: 600, onComplete: () => r.destroy() }); }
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
  $('bInfo').addEventListener('click', info); $('bBag').addEventListener('click', openBag);
})();
function stickVec(sc) {
  let x = stick.x, y = stick.y; const k = sc.keys;
  if (k) { if (k.LEFT.isDown || k.A.isDown) x = -1; if (k.RIGHT.isDown || k.D.isDown) x = 1; if (k.UP.isDown || k.W.isDown) y = -1; if (k.DOWN.isDown || k.S.isDown) y = 1; }
  const n = Math.hypot(x, y); if (n < .2) return [0, 0]; return n > 1 ? [x / n, y / n] : [x, y];
}

// ---------- UI ----------
let toastT;
function toast(t, ms = 1800) { const el = $('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), ms); }
function dateStr() { const d = S.day - 1; return `${WEEK[d % 7]} ${d % 28 + 1} ${SEASONS[seasonIdx(S.day)]}, Year ${Math.floor(d / 112) + 1}`; }
function timeStr() { const t = S.time % (24 * 60), h = Math.floor(t / 60), m = t % 60; return `${(h + 11) % 12 + 1}:${String(m - m % 10).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; }
function pickSlot(i) { if (i === 5 && S.slot === 5) return seedPicker(); S.slot = i; ui(); toast(i === 5 ? (S.seeds[S.seed] ? CROPS[S.seed].name + ' seeds. Tap again to choose' : 'No seeds. Buy some at the seed stall') : TOOLS[i].name); }
function ui() {
  $('goldN').textContent = S.gold.toLocaleString() + 'g'; $('dateT').textContent = (S.rain ? '🌧 ' : '☀ ') + dateStr(); $('timeT').textContent = timeStr();
  $('enFill').style.height = (S.energy / MAX_EN * 100) + '%';
  if (!S.seeds[S.seed]) { const k = Object.keys(S.seeds)[0]; if (k) S.seed = k; }
  $('hotbar').innerHTML = TOOLS.map((t, i) => {
    const icon = t.id === 'seeds' ? ASSETS['i_s_' + S.seed] : ASSETS[t.icon], n = t.id === 'seeds' ? `<b>${S.seeds[S.seed] || 0}</b>` : '';
    const wb = t.id === 'can' ? `<span class="wb"><i style="width:${S.water / CAN_MAX * 100}%"></i></span>` : '';
    return `<div class="slot${i === S.slot ? ' on' : ''}" data-i="${i}"><small>${i + 1}</small><img src="${icon}">${n}${wb}</div>`; }).join('');
  for (const el of document.querySelectorAll('.slot')) el.onclick = () => pickSlot(+el.dataset.i);
}
function battleUi(on) {
  $('battle').style.display = on ? 'flex' : 'none';
  for (const id of ['atk', 'dodge', 'run']) $(id).style.display = on ? 'grid' : 'none';
  $('use').style.display = on ? 'none' : 'grid'; $('hotbar').style.display = on ? 'none' : 'flex';
  for (const id of ['top', 'topR', 'energy']) if ($(id)) $(id).style.visibility = on ? 'hidden' : 'visible';
  if (!on || !scene.battle) return;
  const f = scene.battle.foe;
  $('myName').textContent = `${S.mon.name}  Lv ${S.mon.lv}`; $('myHp').style.width = (S.mon.hp / monMax() * 100) + '%'; $('myXp').style.width = (S.mon.xp / monNext() * 100) + '%';
  $('foeName').textContent = `Wild Emberkin  Lv ${f.lv}`; $('foeHp').style.width = (f.hp / f.max * 100) + '%';
}
function btnCool() { const b = scene.battle; if (!b) return; $('atk').classList.toggle('cool', b.atkCd > 0); $('dodge').classList.toggle('cool', b.dodgeCd > 0); }
const modalOpen = () => $('modal').style.display === 'flex';
function modal(html, wire) { $('mbox').innerHTML = html; $('modal').style.display = 'flex'; if (wire) wire(); }
function closeModal() { $('modal').style.display = 'none'; }
function fadeThen(mid, after) { const f = $('fade'); f.classList.add('on'); setTimeout(() => { mid(); setTimeout(() => { f.classList.remove('on'); setTimeout(() => after && after(), 400); }, 150); }, 600); }
const closeBtn = '<div class="row" style="justify-content:flex-end"><button class="mbtn" id="mClose">Close</button></div>';
function sleepAsk() {
  modal(`<h2>Go to bed?</h2><p>A new day starts at 6am. Watered crops grow, your energy comes back, and anything in the shipping bin is paid for.</p>
    <div class="row" style="justify-content:flex-end"><button class="mbtn" id="mNo">Not yet</button><button class="mbtn go" id="mYes">Sleep</button></div>`,
  () => { $('mNo').onclick = closeModal; $('mYes').onclick = () => { closeModal(); scene.sleep(false); }; });
}
function itemRows(src, sell) { const ids = Object.keys(src).filter(id => src[id] > 0); if (!ids.length) return '<p style="opacity:.7">Nothing here yet.</p>';
  return '<div class="grid">' + ids.map(id => `<div class="cell" data-id="${id}"><img src="${ASSETS[itemIcon(id)]}">${itemName(id)} ×${src[id]}${sell ? `<small>${itemSell(id)}g each</small>` : ''}</div>`).join('') + '</div>'; }
function openBin() {
  const shipVal = Object.entries(S.ship).reduce((t, [id, n]) => t + itemSell(id) * n, 0);
  modal(`<h2>Shipping bin</h2><p>Tap an item to put them all in. You're paid the next morning.</p>${itemRows(S.bag, true)}
    <p><b>In the bin:</b> ${Object.entries(S.ship).map(([id, n]) => `${itemName(id)} ×${n}`).join(', ') || 'nothing'}${shipVal ? ` (${shipVal}g tomorrow)` : ''}</p>${closeBtn}`, () => {
    $('mClose').onclick = closeModal;
    for (const c of document.querySelectorAll('.cell[data-id]')) c.onclick = () => { const id = c.dataset.id; S.ship[id] = (S.ship[id] || 0) + S.bag[id]; delete S.bag[id]; save(); ui(); openBin(); };
  });
}
function openShop() {
  const si = seasonIdx(S.day);
  const rows = Object.entries(CROPS).map(([c, d]) => { const ok = d.seasons.includes(si);
    return `<div class="row shop"><img src="${ASSETS['i_s_' + c]}"><span>${d.name} seeds<br><small>${d.seasons.map(s => SEASONS[s]).join(' & ')}. Ready in ${d.days} days. Sells for ${d.sell}g.</small></span><button class="mbtn" data-buy="${c}" ${ok ? '' : 'disabled'}>${d.seed}g</button></div>`; }).join('');
  modal(`<h2>Seed stall</h2><p>You have ${S.gold.toLocaleString()}g. Seeds are only sold in their season.</p>${rows}${closeBtn}`, () => {
    $('mClose').onclick = closeModal;
    for (const b of document.querySelectorAll('[data-buy]')) b.onclick = () => { const c = b.dataset.buy, d = CROPS[c]; if (S.gold < d.seed) return toast('Not enough gold'); S.gold -= d.seed; S.seeds[c] = (S.seeds[c] || 0) + 1; S.seed = c; save(); ui(); openShop(); };
  });
}
function seedPicker() {
  const ids = Object.keys(S.seeds).filter(c => S.seeds[c] > 0);
  modal(`<h2>Choose seeds</h2>${ids.length ? '<div class="grid">' + ids.map(c => `<div class="cell${c === S.seed ? ' on' : ''}" data-c="${c}"><img src="${ASSETS['i_s_' + c]}">${CROPS[c].name} ×${S.seeds[c]}</div>`).join('') + '</div>' : '<p>No seeds. Buy some at the seed stall.</p>'}${closeBtn}`, () => {
    $('mClose').onclick = closeModal; for (const el of document.querySelectorAll('[data-c]')) el.onclick = () => { S.seed = el.dataset.c; S.slot = 5; ui(); closeModal(); };
  });
}
function openBag() { modal(`<h2>Bag</h2>${itemRows(S.bag)}<p style="font-size:13px;opacity:.8">Seeds: ${Object.entries(S.seeds).map(([c, n]) => `${CROPS[c].name} ×${n}`).join(', ') || 'none'}</p>${closeBtn}`, () => { $('mClose').onclick = closeModal; }); }
function monMenu() {
  const j = S.mon.job;
  modal(`<h2>${S.mon.name}</h2><p>Level ${S.mon.lv} Ember Fablemon. ${j ? 'It is working here, warming the crops around it.' : 'It follows you, and fights for you in the meadow.'}</p>
    <p style="font-size:13px;opacity:.8">An Ember Fablemon left to work warms every growing crop in a 7×7 area around it, so they grow faster (half a day extra each day). The area grows when it evolves.</p>
    <div class="row" style="justify-content:flex-end"><button class="mbtn" id="mClose">Close</button><button class="mbtn go" id="mJob">${j ? 'Come with me' : 'Work here'}</button></div>`, () => {
    $('mClose').onclick = closeModal;
    $('mJob').onclick = () => { if (j) { S.mon.job = null; toast(S.mon.name + ' is following you again'); }
      else { S.mon.job = { x: Math.floor(scene.mon.x / T), y: Math.floor((scene.mon.y - 4) / T) }; toast(S.mon.name + ' will warm the crops here'); scene.showArea(); } save(); closeModal(); };
  });
}
function nameMon() {
  modal(`<h2>Welcome to your farm</h2><p>The old farm is overgrown, but it's yours now. This little Fablemon has decided to stay with you. What will you call it?</p>
    <input class="name" id="mName" maxlength="12" value="${S.mon.name}"><p style="font-size:13px;opacity:.8">Clear the land with your tools, dig and plant, water every day, then sleep. Sell in the shipping bin by the house, and buy seeds at the stall.</p>
    <div class="row" style="justify-content:flex-end"><button class="mbtn go" id="mGo">Start</button></div>`, () => {
    $('mGo').onclick = () => { S.mon.name = ($('mName').value.trim() || 'Emberkin').slice(0, 12); S.named = true; save(); closeModal(); toast(dateStr()); };
  });
}
function info() {
  modal(`<h2>Your farm</h2>
    <p><b>Tools:</b> pick one on the bar (or 1–6), face a tile and press USE. The hoe digs soil, the watering can waters it (refill at the pond or well), the axe chops trees, stumps and bushes for wood, the pickaxe breaks rocks for stone, and the scythe cuts weeds for fiber. Tap the seed slot twice to choose seeds.</p>
    <p><b>Days:</b> each swing uses 2 energy (the scythe is free). Go to bed before 2am. Watered crops grow one day each night, and die when their season ends. Rain waters everything for you.</p>
    <p><b>${S.mon.name}:</b> press USE facing it to give it a job. Walk into a wild Fablemon in the meadow (east) to battle.</p>
    <p style="font-size:13px">Farm, character and animal art: <b>Modern Farm</b> by LimeZu (limezu.itch.io).</p>
    <div class="row" style="justify-content:space-between"><button class="mbtn" id="mReset">Start over</button><button class="mbtn go" id="mClose">Close</button></div>`, () => {
    $('mClose').onclick = closeModal; $('mReset').onclick = () => { const b = $('mReset'); if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Tap again to wipe'; return; } localStorage.removeItem(SAVE); location.reload(); };
  });
}

// ---------- boot ----------
const game = new Phaser.Game({
  type: Phaser.AUTO, backgroundColor: '#47975a', pixelArt: true, roundPixels: true,
  scale: { mode: Phaser.Scale.NONE, width: Math.round(innerWidth * DPR()), height: Math.round(innerHeight * DPR()), zoom: 1 / DPR() },
  scene: [Farm],
});
addEventListener('resize', () => { game.scale.resize(Math.round(innerWidth * DPR()), Math.round(innerHeight * DPR())); game.scale.setZoom(1 / DPR()); if (window.scene && scene.cam) scene.applyZoom(); });
