/* ペシャンコ工場：ベルトで流れてくるスクラップをタップでプレス → 四角い素材ブロックになる → 下の設計図に積み上がって、ロボットやロケットが完成する。
   素材は 鉄（灰）・銅（オレンジ）・電子部品（緑）。設計図で足りない素材を選んでつぶすのが作戦。
   ・まとめて2個以上つぶすと、おまけブロック（いちばん足りない素材）
   ・かたいもの（エンジン・金庫）は2回プレスしないとつぶれないが、ブロック2個分
   ・爆弾をつぶすとライフ -1。時間内に完成させればクリア。流していってもペナルティなし */
(function () {
  var T = function (o) { return E.T(o); };
  var PX = 210, PW = 116;          // プレスの中心と幅
  var BELT = 540;                  // ベルトの上の面
  var TOPY = 240;                  // プレスが上がっているときの下の面
  var CELL = 13;                   // 設計図のマス
  var MAT = { I: { col: '#adb5bd', dark: '#5c636a', name: { ja: '鉄', en: 'Iron' } }, C: { col: '#f08c00', dark: '#8a4b00', name: { ja: '銅', en: 'Copper' } }, E: { col: '#40c057', dark: '#1b6b2a', name: { ja: '電子', en: 'Circuit' } } };
  var KINDS = {
    can: { m: 'I', w: 30, h: 40, n: 1 }, drum: { m: 'I', w: 40, h: 52, n: 1 }, fridge: { m: 'I', w: 44, h: 66, n: 2 },
    coil: { m: 'C', w: 40, h: 30, n: 1 }, pipe: { m: 'C', w: 56, h: 20, n: 1 },
    tv: { m: 'E', w: 48, h: 42, n: 1 }, board: { m: 'E', w: 40, h: 18, n: 1 },
    engine: { m: 'I', w: 50, h: 42, n: 2, hp: 2 }, safe: { m: 'I', w: 42, h: 46, n: 2, hp: 2 },
    bomb: { m: null, w: 36, h: 36, n: 0 }
  };
  // 設計図：上の行から。I=鉄 C=銅 E=電子 .=空き
  var STAGE_DEF = [
    { name: { ja: 'ロボット', en: 'Robot' }, time: 50, pool: ['can', 'can', 'drum', 'fridge', 'coil', 'coil', 'pipe'], bomb: 0.08, speed: 110,
      bp: ['..III..', '..ICI..', '.IIIII.', 'C.III.C', '..I.I..', '..C.C..'] },
    { name: { ja: 'ロケット', en: 'Rocket' }, time: 60, pool: ['can', 'drum', 'fridge', 'coil', 'pipe', 'tv', 'board', 'engine'], bomb: 0.11, speed: 130,
      bp: ['...E...', '..III..', '..IEI..', '..III..', '..ICI..', '.CIIIC.', 'CC.I.CC'] },
    { name: { ja: '巨大メカ', en: 'Giant Mech' }, time: 70, pool: ['can', 'drum', 'fridge', 'coil', 'pipe', 'tv', 'board', 'engine', 'safe'], bomb: 0.14, speed: 150,
      bp: ['...EEE...', '...IEI...', 'CIIIIIIIC', 'C.IIEII.C', 'E.IIIII.E', '..II.II..', '..CC.CC..'] }
  ];

  E.run({
    id: 'press', emoji: '🔨', STAGES: 3, tapStart: true,
    name: { ja: 'ペシャンコ工場', en: 'Scrap Squash' },
    howto: { ja: '流れてくるスクラップがプレスの下に来たら、タップ（スペースキー）でペシャンコに！ つぶすと素材ブロックになって、下の設計図に積み上がります。<br>鉄・銅・電子の足りない素材を選んでつぶそう。2個まとめてつぶすとおまけブロック。かたいものは2回プレス。<br>💣 爆弾はつぶさないで。時間内に完成させればクリア！',
             en: 'When scrap slides under the press, tap (or Space) to SQUASH it into a material block that builds the blueprint below.<br>Pick the materials you still need: iron, copper, circuits. Flatten two at once for a bonus block. Tough stuff takes two hits.<br>Don\'t crush the 💣 bombs. Finish the build before time runs out!' },
    newItems: function (E) {
      var k = E.stage, out = [];
      if (k === 2) out.push({ text: T({ ja: 'エンジンは2回プレス（ブロック2個）', en: 'Engines take 2 hits (2 blocks)' }), icon: function (c, x, y) { c.fillStyle = '#495057'; c.fillRect(x - 12, y - 9, 24, 18); c.fillStyle = '#868e96'; c.fillRect(x - 8, y - 13, 6, 5); c.fillRect(x + 2, y - 13, 6, 5); } }, { text: T({ ja: '電子部品（緑）が必要に', en: 'Now you need circuits (green)' }), icon: function (c, x, y) { c.fillStyle = '#40c057'; c.fillRect(x - 9, y - 9, 18, 18); } });
      if (k === 3) out.push({ text: T({ ja: '金庫も登場。ベルトも速い！', en: 'Safes appear, and the belt is faster!' }), icon: function (c, x, y) { c.fillStyle = '#343a40'; c.fillRect(x - 11, y - 11, 22, 22); c.fillStyle = '#ffd43b'; c.beginPath(); c.arc(x, y, 5, 0, 6.283); c.fill(); } });
      return out;
    },
    goalText: function (E) { var d = STAGE_DEF[E.stage - 1]; return T(d.name) + T({ ja: 'を' + d.time + '秒で完成させよう！', en: ': finish it in ' + d.time + 's!' }); },
    progress: function () { return { v: this.filled / this.cells.length, text: T({ ja: '残り ' + Math.ceil(this.time) + '秒', en: Math.ceil(this.time) + 's left' }) }; },
    hudRight: function (c, E, x, y) { E.drawHearts(c, x, y, this.lives, 3); },
    init: function () { this.lives = 3; },
    setupStage: function (E) {
      var s = this, d = STAGE_DEF[E.stage - 1]; s.def = d;
      s.items = []; s.flat = []; s.cubes = []; s.combo = 0; s.spawnT = 0.5; s.t = 0; s.n = 0; s.time = d.time; s.speed = d.speed; s.filled = 0; s.lives = 3;
      s.py = 0; s.ph = 'up'; s.pt = 0;
      // 設計図のマス（下の行から埋まる）
      var rows = d.bp.length, cols = d.bp[0].length, x0 = E.W / 2 - cols * CELL / 2, y0 = 708 - rows * CELL;
      s.cells = []; for (var r = rows - 1; r >= 0; r--) for (var c = 0; c < cols; c++) { var ch = d.bp[r][c]; if (ch !== '.') s.cells.push({ m: ch, x: x0 + c * CELL, y: y0 + r * CELL, on: false, res: false, pop: 0 }); }
    },
    need: function (m) { return this.cells.filter(function (c) { return c.m === m && !c.res; }).length; },
    onDown: function (x, y, E) { this.slam(E); },
    onKey: function (k, E) { if (k === ' ' && E.state === 'play') this.slam(E); },
    slam: function (E) { var s = this; if (s.ph !== 'up') return; s.ph = 'down'; s.pt = 0; E.sfx(180, 0.08, 'square', 0.04, 0.6); },
    pickKind: function (E) {
      var s = this, d = s.def;
      if (s.n > 2 && Math.random() < d.bomb) return 'bomb';
      // 足りない素材が少し出やすい
      var pool = d.pool.slice(); ['I', 'C', 'E'].forEach(function (m) { if (s.need(m) > 0) d.pool.forEach(function (k) { if (KINDS[k].m === m && Math.random() < 0.4) pool.push(k); }); });
      return E.pick(pool);
    },
    spawn: function (E) {
      var s = this, k = s.pickKind(E), kd = KINDS[k];
      s.items.push({ k: k, kd: kd, x: -kd.w, w: kd.w, h: kd.h, hp: kd.hp || 1 }); s.n++;
      if (s.n > 3 && Math.random() < 0.3) { var k2 = s.pickKind(E), kd2 = KINDS[k2]; s.items.push({ k: k2, kd: kd2, x: -kd.w - kd2.w - E.rnd(4, 18), w: kd2.w, h: kd2.h, hp: kd2.hp || 1 }); }
    },
    // ブロックを設計図へ飛ばす
    addCube: function (E, m, x, y, delay) {
      var s = this, cell = null;
      for (var i = 0; i < s.cells.length; i++) if (s.cells[i].m === m && !s.cells[i].res) { cell = s.cells[i]; break; }
      if (!cell) { s.cubes.push({ m: m, x: x, y: y, tx: E.W + 40, ty: y - 60, t: -(delay || 0), waste: true }); return false; }
      cell.res = true; s.cubes.push({ m: m, x: x, y: y, tx: cell.x + CELL / 2, ty: cell.y + CELL / 2, t: -(delay || 0), cell: cell }); return true;
    },
    impact: function (E) {
      var s = this, hit = [], bomb = false;
      s.items.forEach(function (it) { var cx = it.x + it.w / 2; if (Math.abs(cx - PX) < PW / 2 + it.w * 0.25) hit.push(it); });
      E.shake(hit.length ? 7 : 3); E.boom(hit.length ? 0.3 : 0.12); E.burst(PX - PW / 2, BELT, '#adb5bd', 5, 120, 3); E.burst(PX + PW / 2, BELT, '#adb5bd', 5, 120, 3);
      if (!hit.length) { s.combo = 0; E.text(PX, BELT - 90, T({ ja: 'からぶり', en: 'MISS' }), '#adb5bd', 18); return; }
      var crushed = 0, useful = 0, dly = 0;
      hit.forEach(function (it) {
        var cx = it.x + it.w / 2, kd = it.kd;
        if (it.k === 'bomb') { s.items.splice(s.items.indexOf(it), 1); bomb = true; E.burst(cx, BELT - 10, '#ff922b', 34, 360, 5); return; }
        it.hp--; if (it.hp > 0) { it.h *= 0.62; it.dent = 0.3; E.text(cx, BELT - 100, T({ ja: 'かたい！ もう1回', en: 'TOUGH! Again!' }), '#ffd43b', 20); E.sfx(900, 0.08, 'square', 0.05); E.burst(cx, BELT - it.h, '#fff', 8, 200, 2.5); return; }
        s.items.splice(s.items.indexOf(it), 1); crushed++;
        s.flat.push({ kd: kd, k: it.k, x: it.x - it.w * 0.2, w: it.w * 1.4 });
        E.burst(cx, BELT - 8, MAT[kd.m].col, 18, 320, 4); E.burst(cx, BELT - 8, '#fff', 6, 220, 2.5);
        var perfect = Math.abs(cx - PX) < 12;
        for (var q = 0; q < kd.n; q++) { if (s.addCube(E, kd.m, cx, BELT - 20, dly)) useful++; dly += 0.08; }
        if (perfect) { E.text(cx, BELT - 120, 'PERFECT!', '#ffd43b', 24); E.addScore(50); E.sfx(1320, 0.12, 'square', 0.05, 1.2); }
        E.addScore(20 * kd.n, true);
      });
      if (crushed >= 2) { // まとめてつぶした：おまけ（いちばん足りない素材）
        var best = ['I', 'C', 'E'].sort(function (a, b) { return s.need(b) - s.need(a); })[0];
        if (s.need(best) > 0) { s.addCube(E, best, PX, BELT - 30, dly); useful++; }
        E.text(PX, BELT - 170, T({ ja: crushed + '個まとめて！ おまけ', en: crushed + ' AT ONCE! Bonus' }), '#ff8ad8', 26); E.addScore(crushed * 60); E.flash('#ffd8f5', 0.2); E.shake(11);
      }
      if (crushed) { s.combo += crushed; E.pop(Math.min(20, s.combo)); E.sfx(90, 0.25, 'sawtooth', 0.06, 0.5); if (!useful) E.text(PX, BELT - 130, T({ ja: 'もう足りてる素材', en: 'Not needed' }), '#adb5bd', 16); }
      if (bomb) { s.combo = 0; E.boom(0.5); E.flash('#ff922b', 0.4); E.shake(16); E.ring(PX, BELT - 20, '#ff922b', 120); s.lives--; E.text(E.W / 2, 330, T({ ja: '爆弾！ ♥-1', en: 'BOMB! ♥-1' }), '#ff6b6b', 28); if (s.lives <= 0) E.die({ x: PX, y: BELT - 30, color: '#ff922b' }); }
    },
    update: function (dt, E) {
      var s = this, i; s.t += dt;
      if (s.ph === 'down') { s.pt += dt / 0.07; s.py = Math.min(1, s.pt); if (s.pt >= 1) { s.ph = 'hold'; s.pt = 0; s.impact(E); } }
      else if (s.ph === 'hold') { s.pt += dt; if (s.pt > 0.12) { s.ph = 'rise'; s.pt = 0; } }
      else if (s.ph === 'rise') { s.pt += dt / 0.28; s.py = 1 - Math.min(1, s.pt); if (s.pt >= 1) { s.ph = 'up'; s.py = 0; } }
      // ブロックが飛んでいって、はまる
      for (i = s.cubes.length - 1; i >= 0; i--) {
        var cb = s.cubes[i]; cb.t += dt / 0.55; if (cb.t < 0) continue;
        if (cb.t >= 1) { s.cubes.splice(i, 1); if (cb.cell) { cb.cell.on = true; cb.cell.pop = 1; s.filled++; E.sfx(700 + s.filled * 18, 0.06, 'square', 0.04); E.burst(cb.tx, cb.ty, MAT[cb.m].col, 5, 90, 2.5); } }
      }
      s.cells.forEach(function (c) { if (c.pop > 0) c.pop -= dt * 3; });
      if (E.state !== 'play') return;
      if (s.filled >= s.cells.length && !s.cubes.length) { E.text(E.W / 2, 330, T(s.def.name) + T({ ja: ' 完成！', en: ' COMPLETE!' }), '#ffd43b', 34); E.firework(E.W / 2, 640); var r = s.time > s.def.time * 0.35 ? 3 : s.time > s.def.time * 0.15 ? 2 : 1; return E.stageClear(Math.ceil(s.time) * 30 + s.lives * 200, r); }
      s.time -= dt; if (s.time <= 0) { s.time = 0; E.text(E.W / 2, 330, T({ ja: '時間切れ', en: 'TIME UP' }), '#fff', 32); return E.die({ x: E.W / 2, y: 650, color: '#adb5bd', soft: true }); }
      s.spawnT -= dt; if (s.spawnT <= 0) { s.spawn(E); s.spawnT = Math.max(0.7, 1.45 - s.filled * 0.01) * E.rnd(0.75, 1.25) * 120 / s.speed; }
      for (i = s.items.length - 1; i >= 0; i--) { var it = s.items[i]; it.x += s.speed * dt; if (it.dent > 0) it.dent -= dt; if (it.x > E.W) { s.items.splice(i, 1); } }
      for (i = s.flat.length - 1; i >= 0; i--) { var f = s.flat[i]; f.x += s.speed * dt; if (f.x > E.W + 20) s.flat.splice(i, 1); }
    },
    block: function (c, m, x, y, sz) { // 素材ブロック（中心）
      var M = MAT[m], h = sz / 2; c.fillStyle = M.dark; c.fillRect(x - h, y - h, sz, sz); c.fillStyle = M.col; c.fillRect(x - h + 1.5, y - h + 1.5, sz - 3, sz - 3);
      c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x - h + 1.5, y - h + 1.5, sz - 3, sz * 0.22);
    },
    drawItem: function (c, it, x, y) { // x,y は左下
      var w = it.w, h = it.h, cx = x + w / 2, cy = y - h / 2, k = it.k;
      c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(cx + 3, y + 2, w * 0.5, 4, 0, 0, 6.283); c.fill();
      if (it.dent > 0) { c.save(); c.translate(cx, y); c.scale(1 + it.dent, 1); c.translate(-cx, -y); }
      switch (k) {
        case 'can': c.fillStyle = '#ced4da'; c.fillRect(x, y - h, w, h); c.fillStyle = '#868e96'; c.fillRect(x, y - h, w, 4); c.fillRect(x, y - 4, w, 4); c.fillStyle = '#e03131'; c.fillRect(x + 3, cy - 7, w - 6, 14); break;
        case 'drum': c.fillStyle = '#1971c2'; c.fillRect(x, y - h, w, h); c.fillStyle = '#1864ab'; c.fillRect(x, y - h * 0.7, w, 4); c.fillRect(x, y - h * 0.35, w, 4); c.fillStyle = '#a5d8ff'; c.fillRect(x + 4, y - h + 3, 6, h - 6); break;
        case 'fridge': c.fillStyle = '#f1f3f5'; c.fillRect(x, y - h, w, h); c.strokeStyle = '#adb5bd'; c.lineWidth = 2; c.strokeRect(x, y - h, w, h); c.beginPath(); c.moveTo(x, y - h * 0.62); c.lineTo(x + w, y - h * 0.62); c.stroke(); c.fillStyle = '#868e96'; c.fillRect(x + w - 8, y - h + 8, 3, 12); c.fillRect(x + w - 8, y - h * 0.5, 3, 14); break;
        case 'coil': c.strokeStyle = '#f08c00'; c.lineWidth = 4; for (var q = 0; q < 5; q++) { c.beginPath(); c.ellipse(x + 6 + q * (w - 12) / 4, cy, 5, h / 2 - 2, 0, 0, 6.283); c.stroke(); } break;
        case 'pipe': var pg = c.createLinearGradient(0, y - h, 0, y); pg.addColorStop(0, '#ffd8a8'); pg.addColorStop(0.5, '#e8590c'); pg.addColorStop(1, '#a33f00'); c.fillStyle = pg; c.fillRect(x, y - h, w, h); c.fillStyle = '#5c2c00'; c.beginPath(); c.ellipse(x + w, cy, 4, h / 2, 0, 0, 6.283); c.fill(); break;
        case 'tv': c.fillStyle = '#495057'; c.fillRect(x, y - h, w, h); c.fillStyle = '#69db7c'; c.fillRect(x + 4, y - h + 4, w - 14, h - 8); c.fillStyle = '#212529'; c.beginPath(); c.arc(x + w - 5, cy, 2.5, 0, 6.283); c.fill(); c.strokeStyle = '#495057'; c.lineWidth = 2; c.beginPath(); c.moveTo(cx - 6, y - h); c.lineTo(cx - 12, y - h - 10); c.moveTo(cx + 6, y - h); c.lineTo(cx + 12, y - h - 10); c.stroke(); break;
        case 'board': c.fillStyle = '#2b8a3e'; c.fillRect(x, y - h, w, h); c.fillStyle = '#212529'; c.fillRect(x + 6, y - h + 4, 10, 8); c.fillRect(x + 22, y - h + 5, 12, 6); c.strokeStyle = '#ffd43b'; c.lineWidth = 1; c.beginPath(); c.moveTo(x + 2, y - 3); c.lineTo(x + w - 2, y - 3); c.stroke(); break;
        case 'engine': c.fillStyle = '#495057'; c.fillRect(x, y - h, w, h); c.fillStyle = '#868e96'; for (q = 0; q < 3; q++) c.fillRect(x + 6 + q * 14, y - h - 6, 9, 8); c.fillStyle = '#343a40'; c.fillRect(x + 4, cy, w - 8, 5); break;
        case 'safe': c.fillStyle = '#343a40'; c.fillRect(x, y - h, w, h); c.strokeStyle = '#868e96'; c.lineWidth = 2; c.strokeRect(x + 4, y - h + 4, w - 8, h - 8); c.fillStyle = '#ffd43b'; c.beginPath(); c.arc(cx, cy, 6, 0, 6.283); c.fill(); break;
        case 'bomb': c.fillStyle = '#212529'; c.beginPath(); c.arc(cx, cy + 2, w / 2, 0, 6.283); c.fill(); c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.arc(cx - 6, cy - 5, 5, 0, 6.283); c.fill(); c.strokeStyle = '#a47148'; c.lineWidth = 3; c.beginPath(); c.moveTo(cx + 6, y - h + 2); c.quadraticCurveTo(cx + 12, y - h - 8, cx + 18, y - h - 4); c.stroke(); c.fillStyle = Math.sin(E.t * 30) > 0 ? '#ffd43b' : '#ff6b6b'; c.beginPath(); c.arc(cx + 18, y - h - 4, 3.5, 0, 6.283); c.fill(); break;
      }
      if (it.dent > 0) c.restore();
      // 素材の札
      if (it.kd.m) { c.fillStyle = MAT[it.kd.m].col; c.beginPath(); c.arc(cx, y - h - (k === 'tv' ? 16 : 10), 5, 0, 6.283); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.stroke(); if (it.hp > 1) E.outlined(c, '×' + it.hp, cx + 12, y - h - 10, 11, '#ffd43b'); }
    },
    draw: function (c, E) {
      var s = this, W = E.W, H = E.H, i, x;
      var bg = c.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#343a40'); bg.addColorStop(1, '#1a1d21'); c.fillStyle = bg; c.fillRect(0, 0, W, H);
      if (!s.items) return;
      c.fillStyle = '#2b2f33'; c.fillRect(0, 140, W, 50); c.save(); c.beginPath(); c.rect(0, 180, W, 12); c.clip(); for (x = -20; x < W; x += 24) { c.fillStyle = '#fcc419'; c.beginPath(); c.moveTo(x, 192); c.lineTo(x + 12, 180); c.lineTo(x + 24, 180); c.lineTo(x + 12, 192); c.fill(); } c.restore();
      // 必要な素材の残り
      ['I', 'C', 'E'].forEach(function (m, j) { var n = s.cells.filter(function (cc) { return cc.m === m; }).length; if (!n) return; var left = s.need(m), xx = 70 + j * 140; s.block(c, m, xx - 26, 216, 16); E.outlined(c, T(MAT[m].name) + ' ' + (left ? T({ ja: 'あと', en: '' }) + left : '✓'), xx + 8, 217, 14, left ? '#fff' : '#69db7c'); });
      // ベルト
      c.fillStyle = '#212529'; c.fillRect(0, BELT, W, 46); c.fillStyle = '#495057'; var off = (s.t * s.speed) % 30; for (x = -30 + off; x < W; x += 30) c.fillRect(x, BELT + 2, 16, 6);
      c.fillStyle = '#868e96'; for (x = 20; x < W; x += 60) { c.beginPath(); c.arc(x, BELT + 30, 12, 0, 6.283); c.fill(); } c.fillStyle = '#343a40'; for (x = 20; x < W; x += 60) { c.save(); c.translate(x, BELT + 30); c.rotate(s.t * s.speed / 12); c.fillRect(-10, -1.5, 20, 3); c.restore(); }
      c.fillStyle = 'rgba(255,212,59,.25)'; c.fillRect(PX - PW / 2, BELT - 4, PW, 4); c.fillStyle = '#ffd43b'; c.fillRect(PX - 1.5, BELT - 8, 3, 8);
      s.flat.forEach(function (f) { c.fillStyle = MAT[f.kd.m] ? MAT[f.kd.m].dark : '#495057'; c.fillRect(f.x, BELT - 6, f.w, 6); c.fillStyle = MAT[f.kd.m] ? MAT[f.kd.m].col : '#868e96'; c.fillRect(f.x + 2, BELT - 6, f.w - 4, 2); });
      s.items.forEach(function (it) { s.drawItem(c, it, it.x, BELT); });
      // 設計図（下）
      c.fillStyle = '#0d2a4a'; c.fillRect(0, 590, W, H - 590); c.strokeStyle = 'rgba(165,216,255,.12)'; c.lineWidth = 1; for (x = 0; x < W; x += CELL) { c.beginPath(); c.moveTo(x, 590); c.lineTo(x, H); c.stroke(); } for (var y = 590; y < H; y += CELL) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
      E.outlined(c, T({ ja: '設計図：', en: 'BLUEPRINT: ' }) + T(s.def.name), 12, 604, 12, '#a5d8ff', 'left');
      s.cells.forEach(function (cl) {
        if (cl.on) { var sz = CELL * (1 + Math.max(0, cl.pop) * 0.4); s.block(c, cl.m, cl.x + CELL / 2, cl.y + CELL / 2, sz); }
        else { c.strokeStyle = MAT[cl.m].col; c.globalAlpha = 0.6; c.setLineDash([2, 2]); c.strokeRect(cl.x + 1, cl.y + 1, CELL - 2, CELL - 2); c.setLineDash([]); c.globalAlpha = 1; }
      });
      // 飛んでいくブロック
      s.cubes.forEach(function (cb) { if (cb.t < 0) return; var k = cb.t, x2 = cb.x + (cb.tx - cb.x) * k, y2 = cb.y + (cb.ty - cb.y) * k - Math.sin(k * Math.PI) * 90; c.save(); c.translate(x2, y2); c.rotate(k * 6); s.block(c, cb.m, 0, 0, cb.waste ? 12 : 16); c.restore(); });
      // プレス
      var face = TOPY + (BELT - 6 - TOPY) * s.py;
      c.fillStyle = '#adb5bd'; c.fillRect(PX - 14, 120, 28, face - 120 - 40);
      var pg = c.createLinearGradient(PX - PW / 2, 0, PX + PW / 2, 0); pg.addColorStop(0, '#868e96'); pg.addColorStop(0.4, '#e9ecef'); pg.addColorStop(1, '#495057');
      c.fillStyle = pg; c.fillRect(PX - PW / 2, face - 44, PW, 44); c.fillStyle = '#e03131'; c.fillRect(PX - PW / 2, face - 8, PW, 8);
      c.fillStyle = '#fcc419'; c.font = '900 13px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('PRESS', PX, face - 24);
      c.fillStyle = '#495057'; c.fillRect(PX - 70, 100, 140, 30); c.fillStyle = s.ph === 'up' ? '#51cf66' : '#ff6b6b'; c.beginPath(); c.arc(PX + 52, 115, 6, 0, 6.283); c.fill();
      if (s.combo >= 3) E.outlined(c, s.combo + ' COMBO', W - 60, 260, 16, '#ff8ad8');
      if (E.state === 'play' && s.t < 4 && E.stage === 1) E.outlined(c, T({ ja: '下に来たらタップ！', en: 'Tap when it\'s underneath!' }), W / 2, 440, 20, '#fff');
    }
  });
})();
