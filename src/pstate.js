/* ===== The farmer's states (29 Nov 2026)
   One place owns the farmer's look: which animation plays, which way they face, and whether they can be seen.
   Everything else asks for a state instead of changing the sprite itself:
     PS.walk(sc, speed)   walking (or riding, when a mount is on): the legs keep pace with the ground
     PS.settle(sc)        each still frame: a finished walk or pose becomes a stand
     PS.stand(sc, dir)    standing still; after a few seconds an idle animation plays, if the art has one ('idle_<dir>')
     PS.pose(sc, frame)   a held frame (mount hops, ledge jumps)
     PS.tool(sc, on)      using a tool: the farmer is swapped for the tool-swing sprite
     PS.battle(sc, on, at) a live battle: they stop, face the fight, and step out of sight until it ends
     PS.hide/PS.show(sc, why)  anything else that hides them (the boat); they're seen only when nothing is hiding them
     PS.ride(sc, key)     getting on (texture key) or off (null) a mount
     PS.act(sc, name)     a short extra action (plant, pick, eat, pet, cheer...) from the HD farmer's sheet
   State lives on the scene (sc.pst), so it starts fresh with every area. */
const PS = {
  HIDE: { tool: {}, act: {}, battle: { mount: 1 }, boat: { mount: 1 }, cutscene: { mount: 1 } },
  st(sc) { return sc.pst || (sc.pst = { state: 'idle', dir: null, hide: new Set(), idleT: 0 }); },
  get(sc) { return PS.st(sc).state; },
  ok(sc) { return sc && sc.player && sc.player.active; },

  // ---- seen or not
  hide(sc, why) { const s = PS.st(sc); if (s.hide.has(why)) return; s.hide.add(why); PS._vis(sc); },
  show(sc, why) { const s = PS.st(sc); if (!s.hide.has(why)) return; s.hide.delete(why); PS._vis(sc); },
  hidden(sc) { return PS.st(sc).hide.size > 0; },
  _vis(sc) {
    if (!PS.ok(sc)) return; const s = PS.st(sc), on = !s.hide.size, mt = [...s.hide].some(w => (PS.HIDE[w] || {}).mount);
    sc.player.setVisible(on);
    for (const o of sc.mtSprs || []) {   // a mount's own sprites go with the rider for hides that ask for it
      if (!o || !o.active || !o.setVisible) continue;
      if (mt && o._psVis === undefined) { o._psVis = o.visible; o.setVisible(false); }
      else if (!mt && o._psVis !== undefined) { o.setVisible(o._psVis); delete o._psVis; }
    }
    if (sc.syncShadows) sc.syncShadows();
  },

  // ---- moving and standing
  walk(sc, speed = 1) {
    if (!PS.ok(sc)) return; const pl = sc.player, s = PS.st(sc), d = sc.p.dir, k = (sc.rideKey || 'walk_') + d;
    if (pl.anims.currentAnim?.key !== k || !pl.anims.isPlaying) pl.play(k);
    pl.anims.timeScale = Math.min(2.6, speed);   // legs keep pace with the ground (boots, mounts)
    s.state = 'walk'; s.dir = d; s.idleT = 0;
  },
  stand(sc, dir) {
    if (!PS.ok(sc)) return; const pl = sc.player, s = PS.st(sc); dir = dir || sc.p.dir; sc.p.dir = dir;
    const cur = pl.anims.isPlaying && pl.anims.currentAnim ? pl.anims.currentAnim.key : '';
    if (s.state === 'idle' && s.dir === dir && (!cur || cur.startsWith('idle_'))) return;   // already standing (or idling) this way
    if (cur) pl.stop();
    if (pl.texture.key === 'fidle') pl.setTexture('walk');   // back from the idle sheet
    pl.setFrame(sc.standF(dir)); s.state = 'idle'; s.dir = dir; s.idleT = 0;
  },
  // called every frame the farmer isn't moving: a walk ends in a stand, a held pose ends once the hop or task is over
  settle(sc) {
    if (!PS.ok(sc)) return; const s = PS.st(sc);
    if (s.state === 'walk' || (s.state === 'pose' && !sc.hopping && !(sc.p.busy > 0)) || (s.state === 'idle' && s.dir !== sc.p.dir)) PS.stand(sc);
  },
  pose(sc, frame) { if (!PS.ok(sc)) return; const s = PS.st(sc); sc.player.stop(); if (sc.player.texture.key === 'fidle') sc.player.setTexture('walk'); sc.player.setFrame(frame); s.state = 'pose'; s.dir = null; },
  // called every frame by the world: standing still for a while plays the idle animation when the art has one
  tick(sc, dt) {
    if (!PS.ok(sc)) return; const s = PS.st(sc), pl = sc.player;
    if (s.state !== 'idle' || sc.rideKey) return;
    s.idleT += dt; const k = 'idle_' + s.dir;
    if (s.idleT > 2.5 && sc.anims.exists(k) && pl.anims.currentAnim?.key !== k) pl.play(k);
  },

  // ---- doing things
  // a short extra action from the HD farmer's sheet (planting, picking, eating, petting, a cheer...): the farmer is swapped
  // for the action sprite for its 4 frames, then stands again. Farmers without the sheet just carry on as before.
  FX: ['item', 'eat', 'cast', 'reel', 'cheer', 'plant_d', 'plant_s', 'plant_u', 'pick_d', 'pick_s', 'pick_u', 'pet', 'wave'],
  act(sc, name, ms = 520) {
    if (!PS.ok(sc) || !sc.fxSpr || sc.rideKey || PS.hidden(sc)) return false;
    const d = sc.p.dir, side = d === 'left' || d === 'right';
    const n = PS.FX.includes(name) ? name : PS.FX.includes(name + '_' + (side ? 's' : d === 'up' ? 'u' : 'd')) ? name + '_' + (side ? 's' : d === 'up' ? 'u' : 'd') : null;
    if (!n) return false;
    const base = PS.FX.indexOf(n) * 4, f = sc.fxSpr, pl = sc.player, s = PS.st(sc);
    f.setFlipX(d === 'left' && (side || ['cast', 'reel', 'pet'].includes(n))).setFrame(base).setPosition(pl.x, pl.y).setDepth(pl.depth).setVisible(true);
    sc.p.busy = Math.max(sc.p.busy || 0, ms / 1000);
    PS.hide(sc, 'act'); s.state = 'act';
    for (let i = 1; i < 4; i++) sc.time.delayedCall(ms * i / 4, () => { if (f.active) f.setFrame(base + i); });
    sc.time.delayedCall(ms, () => { if (!f.active) return; f.setVisible(false); PS.show(sc, 'act'); if (PS.st(sc).state === 'act') { s.state = 'pose'; PS.stand(sc); } });
    return true;
  },
  tool(sc, on) { const s = PS.st(sc); if (on) { PS.hide(sc, 'tool'); s.state = 'tool'; } else { PS.show(sc, 'tool'); s.state = 'pose'; PS.stand(sc); } },
  battle(sc, on, at) {
    if (!PS.ok(sc)) return; const pl = sc.player, s = PS.st(sc);
    if (on) {
      const ax = at.x - pl.x, ay = at.y - pl.y, fd = Math.abs(ax) > Math.abs(ay) ? (ax > 0 ? 'right' : 'left') : (ay > 0 ? 'down' : 'up');
      s.state = 'pose'; PS.stand(sc, fd); s.state = 'battle';
      if (sc.toolSpr) sc.toolSpr.setVisible(false); if (sc.fxSpr) sc.fxSpr.setVisible(false); PS.show(sc, 'act');
      PS.hide(sc, 'battle');
    } else { PS.show(sc, 'battle'); s.state = 'pose'; PS.stand(sc); }
  },
  ride(sc, key) {
    if (!PS.ok(sc)) return; const pl = sc.player, sh = (sc.shadows || []).find(x => x.spr === pl);
    pl.stop();
    if (key) { pl.setTexture(key, DIRS.indexOf(sc.p.dir) * 4).setScale(1 / MT_R); if (sh) sh.e.setDisplaySize(30, 9); }
    else { pl.setTexture('walk', sc.standF(sc.p.dir)).setScale(1); if (sh) sh.e.setDisplaySize(14, 6); }
    const s = PS.st(sc); s.state = 'pose'; s.dir = null;
  },
};
