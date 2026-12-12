/* ペシャンコ工場：ベルトで流れてくるスクラップをタップでプレス → 四角い素材ブロックになる → 下の設計図に積み上がって、ロボットやロケットが完成する。
   素材は 鉄（灰）・銅（オレンジ）・電子部品（緑）。設計図で足りない素材を選んでつぶすのが作戦。
   ・まとめて2個以上つぶすと、おまけブロック（いちばん足りない素材）
   ・かたいもの（エンジン・金庫）は2回プレスしないとつぶれないが、ブロック2個分
   ・爆弾をつぶすとライフ -1。時間内に完成させればクリア。流していってもペナルティなし
   10ステージ：ロボット → 車（金のスクラップ）→ ロケット（エンジン・電子）→ 潜水艦（ベルトの速さが波打つ）→ 巨大メカ（金庫）
   → 機関車（ベルトが逆走）→ 飛行船（爆弾ラッシュ）→ 人工衛星（？箱）→ ドラゴンロボ（波＋逆走）→ 要塞ロボ（ぜんぶ） */
(function () {
  var T = function (o) { return E.T(o); };
  var PX = 210, PW = 116;          // プレスの中心と幅
  var BELT = 540;                  // ベルトの上の面
  var TOPY = 240;                  // プレスが上がっているときの下の面
  var CELL = 13;
  var PRESS_K = 0.75;              // プレス回数の余裕（必要回数の何倍か）                   // 設計図のマス
  var GOLD_HIT = 24;               // 金のスクラップがつぶれる範囲（プレスの中心から左右この幅。ふつうのものは約70）
  var BOMB_COST = 3;               // 爆弾をつぶしたときに減るプレス回数（そのプレス1回とは別）
  var MAT = { I: { col: '#adb5bd', dark: '#5c636a', name: { ja: '鉄', en: 'Iron' } }, C: { col: '#f08c00', dark: '#8a4b00', name: { ja: '銅', en: 'Copper' } }, E: { col: '#40c057', dark: '#1b6b2a', name: { ja: '電子', en: 'Circuit' } } };
  var KINDS = {
    can: { m: 'I', w: 30, h: 40, n: 1 }, drum: { m: 'I', w: 40, h: 52, n: 1 }, fridge: { m: 'I', w: 44, h: 66, n: 2 },
    coil: { m: 'C', w: 40, h: 30, n: 1 }, pipe: { m: 'C', w: 56, h: 20, n: 1 },
    tv: { m: 'E', w: 48, h: 42, n: 1 }, board: { m: 'E', w: 40, h: 18, n: 1 },
    engine: { m: 'I', w: 50, h: 42, n: 2, hp: 2 }, safe: { m: 'I', w: 42, h: 46, n: 2, hp: 2 },
    bike: { m: 'I', w: 54, h: 34, n: 1 }, wire: { m: 'C', w: 40, h: 32, n: 1 }, phone: { m: 'E', w: 24, h: 38, n: 1 }, pc: { m: 'E', w: 46, h: 44, n: 2 },
    tire: { m: '-', w: 44, h: 44, n: 0 }, crate: { m: '-', w: 46, h: 38, n: 0 }, gold: { m: '*', w: 22, h: 19, n: 3 }, box: { m: '?', w: 40, h: 40, n: 2 },
    bomb: { m: null, w: 36, h: 36, n: 0 }
  };
  var BASIC = ['can', 'can', 'drum', 'fridge', 'bike', 'coil', 'coil', 'pipe', 'wire'], ELEC = ['tv', 'board', 'phone', 'pc'];
  // 設計図：上の行から。I=鉄 C=銅 E=電子 .=空き
  // gold/box=出る確率、wave=ベルトの速さの波（0〜）、flip=逆走する間隔（秒）、cluster=2個つづきで来る確率
  var STAGE_DEF = [
    { name: { ja: 'ロボット', en: 'Robot' }, time: 50, pool: ['can', 'can', 'drum', 'fridge', 'coil', 'coil', 'pipe'], bomb: 0.08, speed: 110,
      bp: ['..III..', '..ICI..', '.IIIII.', 'C.III.C', '..I.I..', '..C.C..'] },
    { name: { ja: '車', en: 'Car' }, time: 50, pool: ['can', 'drum', 'bike', 'coil', 'pipe', 'wire'], bomb: 0.08, speed: 120, gold: 0.07,
      bp: ['...CCC...', '..CC.CC..', 'CCCCCCCCC', '.II...II.', '.II...II.'] },
    { name: { ja: 'ロケット', en: 'Rocket' }, time: 55, pool: ['can', 'drum', 'fridge', 'coil', 'pipe', 'tv', 'board', 'engine'], bomb: 0.1, speed: 130, gold: 0.04,
      bp: ['...E...', '..III..', '..IEI..', '..III..', '..ICI..', '.CIIIC.', 'CC.I.CC'] },
    { name: { ja: '潜水艦', en: 'Submarine' }, time: 55, pool: BASIC.concat(['tv', 'phone', 'engine']), bomb: 0.1, speed: 125, gold: 0.05, wave: 0.5,
      bp: ['....E....', '...III...', '.IIIIIII.', 'CIEIEIEIC', '.IIIIIII.'] },
    { name: { ja: '巨大メカ', en: 'Giant Mech' }, time: 65, pool: ['can', 'drum', 'fridge', 'coil', 'pipe', 'tv', 'board', 'engine', 'safe'], bomb: 0.12, speed: 145, gold: 0.05,
      bp: ['...EEE...', '...IEI...', 'CIIIIIIIC', 'C.IIEII.C', 'E.IIIII.E', '..II.II..', '..CC.CC..'] },
    { name: { ja: '機関車', en: 'Locomotive' }, time: 60, pool: BASIC.concat(['board', 'engine', 'safe']), bomb: 0.1, speed: 135, gold: 0.05, flip: 9,
      bp: ['.I.......', '.I..CCCC.', 'IIIIICECI', 'IIIIIIIII', '.C.C..C.C'] },
    { name: { ja: '飛行船', en: 'Airship' }, time: 60, pool: BASIC.concat(['wire', 'coil', 'pipe', 'board']), bomb: 0.2, speed: 140, gold: 0.06, cluster: 0.6, junk: 0.42, padj: -7,
      bp: ['..CCCCCC..', '.CCCCCCCC.', 'CCIIIIIICC', '.CCCCCCCC.', '....EE....', '....II....'] },
    { name: { ja: '人工衛星', en: 'Satellite' }, time: 55, pool: ['can', 'drum', 'coil', 'pipe'].concat(ELEC, ELEC), bomb: 0.12, speed: 140, gold: 0.05, box: 0.15, junk: 0.42,
      bp: ['EE.....EE', 'EEE.I.EEE', 'EEEIIIEEE', 'EEE.C.EEE', 'EE..C..EE'] },
    { name: { ja: 'ドラゴンロボ', en: 'Dragon Bot' }, time: 70, pool: BASIC.concat(ELEC, ['engine', 'safe']), bomb: 0.13, speed: 145, gold: 0.06, wave: 0.4, flip: 10, box: 0.06,
      bp: ['......II..', 'C....IIEI.', 'CC..IIIII.', '.CCIIIIC..', '..IIIIII..', '.CII..IIC.', '.I......I.'] },
    { name: { ja: '要塞ロボ', en: 'Fortress Bot' }, time: 75, pool: BASIC.concat(ELEC, ['engine', 'safe']), bomb: 0.15, speed: 150, gold: 0.07, wave: 0.4, flip: 11, box: 0.08, cluster: 0.45, junk: 0.5, padj: -12,
      bp: ['....EEE....', '...IIIII...', 'CC.IEIEI.CC', 'CCIIIIIIICC', 'E.IICCCII.E', '..IIIIIII..', '..II...II..', '.CCC...CCC.'] }
  ];

  E.run({
    id: 'press', emoji: '🔨', STAGES: 10, tapStart: true,
    name: { ja: 'ペシャンコ工場', en: 'Scrap Squash' },
    howto: { ja: '流れてくるスクラップがプレスの下に来たら、タップ（スペースキー）でペシャンコに！ つぶすと素材ブロックになって、下の設計図に積み上がります。<br>鉄・銅・電子の足りない素材を選んでつぶそう。2個まとめてつぶすとおまけブロック。かたいものは2回プレス。<br>💣 爆弾をつぶすとプレス回数が' + BOMB_COST + '回へります。時間内に完成させればクリア！ ロボットから要塞ロボまで10ステージ。',
             en: 'When scrap slides under the press, tap (or Space) to SQUASH it into a material block that builds the blueprint below.<br>Pick the materials you still need: iron, copper, circuits. Flatten two at once for a bonus block. Tough stuff takes two hits.<br>Crushing a 💣 bomb costs ' + BOMB_COST + ' presses. Finish the build before time runs out — 10 machines from a robot to a fortress!' },
    newItems: function (E) {
      var k = E.stage, out = [], self = this, ic = function (kind) { return function (c, x, y) { var kd = KINDS[kind], sc = 22 / Math.max(kd.w, kd.h); c.save(); c.translate(x, y + 11); c.scale(sc, sc); self.drawItem(c, { k: kind, kd: kd, w: kd.w, h: kd.h, hp: 1, noTag: true }, -kd.w / 2, 0); c.restore(); }; };
      if (k === 1) out.push({ text: T({ ja: 'プレスできる残り回数に注意（プレスの左）', en: 'Watch your presses left (next to the press)' }), icon: function (c, x, y) { E.outlined(c, String(self.pressMax || ''), x, y + 2, 16, '#ffd43b'); } }, { text: T({ ja: 'タイヤや木箱はゴミ。つぶさない', en: 'Tires and crates are junk: skip them' }), icon: ic('tire') });
      if (k === 2) out.push({ text: T({ ja: '金はブロック3個！ 小さいのでプレスのまん中で', en: 'Gold = 3 blocks! It\'s tiny: hit it dead center' }), icon: ic('gold') });
      if (k === 3) out.push({ text: T({ ja: 'エンジンは2回プレス（ブロック2個）', en: 'Engines take 2 hits (2 blocks)' }), icon: ic('engine') }, { text: T({ ja: '電子部品（緑）が必要に', en: 'Now you need circuits (green)' }), icon: function (c, x, y) { c.fillStyle = '#40c057'; c.fillRect(x - 9, y - 9, 18, 18); } });
      if (k === 4) out.push({ text: T({ ja: 'ベルトの速さが波のように変わる', en: 'The belt speeds up and slows down' }), icon: function (c, x, y) { c.strokeStyle = '#74c0fc'; c.lineWidth = 3; c.beginPath(); for (var q = -12; q <= 12; q++) c.lineTo(x + q, y + Math.sin(q / 3) * 6); c.stroke(); } });
      if (k === 5) out.push({ text: T({ ja: '金庫も登場。ベルトも速い！', en: 'Safes appear, and the belt is faster!' }), icon: ic('safe') });
      if (k === 6) out.push({ text: T({ ja: 'ベルトが逆向きに！ 矢印に注意', en: 'The belt reverses! Watch the arrows' }), icon: function (c, x, y) { E.outlined(c, '⇄', x, y + 2, 22, '#ffd43b'); } });
      if (k === 7) out.push({ text: T({ ja: '爆弾ラッシュ！ まとめてつぶそう', en: 'Bomb rush! Crush in pairs' }), icon: ic('bomb') });
      if (k === 8) out.push({ text: T({ ja: '？箱：中身はつぶすまでわからない', en: '? boxes: contents are a surprise' }), icon: ic('box') });
      if (k === 9) out.push({ text: T({ ja: '速さの波と逆走がいっしょに！', en: 'Speed waves AND reversing!' }), icon: function (c, x, y) { E.outlined(c, '⇄', x, y + 2, 22, '#ffd43b'); } });
      if (k === 10) out.push({ text: T({ ja: '最後は巨大な要塞ロボ！', en: 'Finale: the giant fortress bot!' }), icon: function (c, x, y) { c.fillStyle = '#adb5bd'; c.fillRect(x - 10, y - 10, 20, 20); c.fillStyle = '#40c057'; c.fillRect(x - 4, y - 14, 8, 6); } });
      return out;
    },
    goalText: function (E) { var d = STAGE_DEF[E.stage - 1]; return T(d.name) + T({ ja: 'を' + d.time + '秒で完成させよう！', en: ': finish it in ' + d.time + 's!' }); },
    progress: function () { return { v: this.filled / this.cells.length, text: T({ ja: '残り ' + Math.ceil(this.time) + '秒', en: Math.ceil(this.time) + 's left' }) }; },
    hudRight: function () {},
    init: function () { this.lives = 3; },
    setupStage: function (E) {
      var s = this, d = STAGE_DEF[E.stage - 1]; s.def = d;
      s.items = []; s.flat = []; s.cubes = []; s.combo = 0; s.spawnT = 0.5; s.t = 0; s.n = 0; s.time = d.time; s.speed = d.speed; s.filled = 0; s.lives = 3;
      s.py = 0; s.ph = 'up'; s.pt = 0; s.dir = 1; s.vel = d.speed; s.flipT = d.flip || 0; s.warnFlip = false;
      // 設計図のマス（下の行から埋まる）
      var rows = d.bp.length, cols = d.bp[0].length, x0 = E.W / 2 - cols * CELL / 2, y0 = 708 - rows * CELL;
      s.cells = []; for (var r = rows - 1; r >= 0; r--) for (var c = 0; c < cols; c++) { var ch = d.bp[r][c]; if (ch !== '.') s.cells.push({ m: ch, x: x0 + c * CELL, y: y0 + r * CELL, r: r, c: c, on: false, res: false, pop: 0 }); }
      // プレスできる回数：必要な素材を集めるのに要る回数の約1.5倍＋少し（何でもつぶすと足りなくなる）
      var est = 0; ['I', 'C', 'E'].forEach(function (m) { var k = s.cells.filter(function (cl) { return cl.m === m; }).length; if (!k) return; var ks = d.pool.filter(function (q) { return KINDS[q].m === m; }), y = 0, hh = 0; if (!ks.length) { est += k; return; } ks.forEach(function (q) { y += KINDS[q].n; hh += KINDS[q].hp || 1; }); est += k / (y / ks.length) * (hh / ks.length); });
      s.presses = s.pressMax = Math.ceil(est * PRESS_K) + 5 + (d.padj || 0); s.pressFlash = 0; s.outT = 0; s.warned = false;
      s.bb = { x0: x0, x1: x0 + cols * CELL, y0: y0, y1: y0 + rows * CELL, rows: rows, cols: cols }; s.fxT = 0;
    },
    need: function (m) { return this.cells.filter(function (c) { return c.m === m && !c.res; }).length; },
    mostNeeded: function () { var s = this; return ['I', 'C', 'E'].sort(function (a, b) { return s.need(b) - s.need(a); })[0]; },
    randomNeeded: function (E) { var s = this, ms = ['I', 'C', 'E'].filter(function (m) { return s.need(m) > 0; }); return ms.length ? E.pick(ms) : 'I'; },
    onDown: function (x, y, E) { this.slam(E); },
    onKey: function (k, E) { if (k === ' ' && E.state === 'play') this.slam(E); },
    slam: function (E) { var s = this; if (s.ph !== 'up' || s.presses <= 0) return; s.ph = 'down'; s.pt = 0; E.sfx(180, 0.08, 'square', 0.04, 0.6); },
    pickKind: function (E) {
      var s = this, d = s.def;
      if (s.n > 2 && Math.random() < d.bomb) return 'bomb';
      if (s.n > 2 && d.gold && Math.random() < d.gold) return 'gold';
      if (s.n > 1 && d.box && Math.random() < d.box) return 'box';
      if (s.n > 1 && Math.random() < (d.junk || 0.33)) return E.pick(['tire', 'crate']); // ゴミ：つぶしても素材にならない
      // 足りない素材が少し出やすい
      var pool = d.pool.slice(); ['I', 'C', 'E'].forEach(function (m) { if (s.need(m) > 0) d.pool.forEach(function (k) { if (KINDS[k].m === m && Math.random() < 0.2) pool.push(k); }); });
      return E.pick(pool);
    },
    spawn: function (E) {
      var s = this, k = s.pickKind(E), kd = KINDS[k];
      var x0 = s.dir > 0 ? -kd.w : E.W; s.items.push({ k: k, kd: kd, x: x0, w: kd.w, h: kd.h, hp: kd.hp || 1 }); s.n++;
      if (s.n > 3 && Math.random() < (s.def.cluster || 0.3)) { var k2 = s.pickKind(E), kd2 = KINDS[k2], gap = E.rnd(4, 18); s.items.push({ k: k2, kd: kd2, x: s.dir > 0 ? x0 - kd2.w - gap : x0 + kd.w + gap, w: kd2.w, h: kd2.h, hp: kd2.hp || 1 }); }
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
      s.items.forEach(function (it) { var cx = it.x + it.w / 2; if (Math.abs(cx - PX) < (it.k === 'gold' ? GOLD_HIT : PW / 2 + it.w * 0.25)) hit.push(it); }); // 金は小さいので、プレスのまん中（黄色い目印）の近くでないとつぶれない
      E.shake(hit.length ? 7 : 3); E.boom(hit.length ? 0.3 : 0.12); E.burst(PX - PW / 2, BELT, '#adb5bd', 5, 120, 3); E.burst(PX + PW / 2, BELT, '#adb5bd', 5, 120, 3);
      if (!hit.length) { s.combo = 0; E.text(PX, BELT - 90, T({ ja: 'からぶり', en: 'MISS' }), '#adb5bd', 18); return; }
      s.presses--; s.pressFlash = 0.3; E.text(PX - 108, 152, '-1', '#ffd43b', 15);
      var crushed = 0, useful = 0, dly = 0, junk = false;
      hit.forEach(function (it) {
        var cx = it.x + it.w / 2, kd = it.kd;
        if (it.k === 'bomb') { s.items.splice(s.items.indexOf(it), 1); bomb = true; E.burst(cx, BELT - 10, '#ff922b', 34, 360, 5); return; }
        it.hp--; if (it.hp > 0) { it.h *= 0.62; it.dent = 0.3; E.text(cx, BELT - 100, T({ ja: 'かたい！ もう1回', en: 'TOUGH! Again!' }), '#ffd43b', 20); E.sfx(900, 0.08, 'square', 0.05); E.burst(cx, BELT - it.h, '#fff', 8, 200, 2.5); return; }
        s.items.splice(s.items.indexOf(it), 1); crushed++;
        s.flat.push({ kd: kd, k: it.k, x: it.x - it.w * 0.2, w: it.w * 1.4 });
        if (kd.m === '?' ) E.text(cx, BELT - 140, '?', '#e599f7', 28);
        if (kd.m === '-') { E.burst(cx, BELT - 8, '#868e96', 14, 220, 4); E.text(cx, BELT - 120, T({ ja: 'ゴミだった…', en: 'Just junk…' }), '#adb5bd', 18); junk = true; return; }
        E.burst(cx, BELT - 8, MAT[kd.m] ? MAT[kd.m].col : kd.m === '*' ? '#ffd43b' : '#e599f7', 18, 320, 4); E.burst(cx, BELT - 8, '#fff', 6, 220, 2.5);
        var perfect = Math.abs(cx - PX) < 12;
        if (kd.m === '*') { E.text(cx, BELT - 140, T({ ja: '金のスクラップ！ +3秒', en: 'GOLD! +3s' }), '#ffd43b', 24); s.time += 3; E.flash('#fff3b0', 0.25); E.sfx(1046, 0.1, 'square', 0.05); E.sfx(1568, 0.2, 'square', 0.05, 0, 0.1); }
        for (var q = 0; q < kd.n; q++) { var mm = kd.m === '*' ? s.mostNeeded() : kd.m === '?' ? s.randomNeeded(E) : kd.m; if (s.addCube(E, mm, cx, BELT - 20, dly)) useful++; dly += 0.08; }
        if (perfect) { E.text(cx, BELT - 120, 'PERFECT!', '#ffd43b', 24); E.addScore(50); E.sfx(1320, 0.12, 'square', 0.05, 1.2); }
        E.addScore(20 * kd.n, true);
      });
      if (crushed >= 2) { // まとめてつぶした：おまけ（いちばん足りない素材）
        var best = ['I', 'C', 'E'].sort(function (a, b) { return s.need(b) - s.need(a); })[0];
        if (s.need(best) > 0) { s.addCube(E, best, PX, BELT - 30, dly); useful++; }
        E.text(PX, BELT - 170, T({ ja: crushed + '個まとめて！ おまけ', en: crushed + ' AT ONCE! Bonus' }), '#ff8ad8', 26); E.addScore(crushed * 60); E.flash('#ffd8f5', 0.2); E.shake(11);
      }
      if (crushed) { s.combo += crushed; E.pop(Math.min(20, s.combo)); E.sfx(90, 0.25, 'sawtooth', 0.06, 0.5); if (!useful && !junk) E.text(PX, BELT - 130, T({ ja: 'もう足りてる素材', en: 'Not needed' }), '#adb5bd', 16); }
      if (bomb) { s.combo = 0; E.boom(0.5); E.flash('#ff922b', 0.4); E.shake(16); E.ring(PX, BELT - 20, '#ff922b', 120); s.presses = Math.max(0, s.presses - BOMB_COST); s.pressFlash = 0.6; E.text(E.W / 2, 330, T({ ja: '爆弾！ プレス-' + BOMB_COST, en: 'BOMB! Presses -' + BOMB_COST }), '#ff6b6b', 28); }
      if (s.presses <= 0 && E.state === 'play') s.outT = 1.2; // 最後のブロックが届くのを少し待ってから判定
      else if (s.presses <= 5 && !s.warned) s.warned = true, E.text(E.W / 2, 300, T({ ja: 'プレスあと5回！', en: '5 presses left!' }), '#ff8787', 22);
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
      if (s.outT > 0) { s.outT -= dt; if (s.outT <= 0 && !s.cubes.length) { E.text(E.W / 2, 330, T({ ja: 'プレス回数切れ…', en: 'Out of presses…' }), '#ff6b6b', 28); return E.die({ x: PX, y: BELT - 30, color: '#adb5bd', soft: true }); } else if (s.outT <= 0) s.outT = 0.1; }
      if (s.pressFlash > 0) s.pressFlash -= dt;
      s.time -= dt; if (s.time <= 0) { s.time = 0; E.text(E.W / 2, 330, T({ ja: '時間切れ', en: 'TIME UP' }), '#fff', 32); return E.die({ x: E.W / 2, y: 650, color: '#adb5bd', soft: true }); }
      // ベルトの速さ（波）と向き（逆走）
      var d = s.def; s.vel = s.dir * s.speed * (d.wave ? 1 + d.wave * Math.sin(s.t * 1.4) : 1);
      s.beltX = (s.beltX || 0) + s.vel * dt;
      if (d.flip) { s.flipT -= dt; s.warnFlip = s.flipT < 1.6; if (s.flipT <= 0) { s.dir *= -1; s.flipT = d.flip; s.warnFlip = false; E.text(E.W / 2, BELT - 200, T({ ja: '逆走！', en: 'REVERSE!' }), '#ffd43b', 30); E.sfx(300, 0.15, 'square', 0.05, 2); E.shake(4); } }
      s.spawnT -= dt; if (s.spawnT <= 0) { s.spawn(E); s.spawnT = Math.max(0.6, 1.2 - s.filled * 0.01) * E.rnd(0.75, 1.25) * 120 / s.speed; }
      for (i = s.items.length - 1; i >= 0; i--) { var it = s.items[i]; it.x += s.vel * dt; if (it.dent > 0) it.dent -= dt; if (it.x > E.W + 60 || it.x < -it.w - 60) { s.items.splice(i, 1); } }
      for (i = s.flat.length - 1; i >= 0; i--) { var f = s.flat[i]; f.x += s.vel * dt; if (f.x > E.W + 60 || f.x < -f.w - 60) s.flat.splice(i, 1); }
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
        case 'bike': c.strokeStyle = '#495057'; c.lineWidth = 3; c.beginPath(); c.arc(x + 11, y - 11, 10, 0, 6.283); c.arc(x + w - 11, y - 11, 10, 0, 6.283); c.stroke(); c.strokeStyle = '#e03131'; c.beginPath(); c.moveTo(x + 11, y - 11); c.lineTo(cx, y - h + 6); c.lineTo(x + w - 11, y - 11); c.lineTo(cx - 4, y - 12); c.closePath(); c.stroke(); c.fillStyle = '#212529'; c.fillRect(cx - 8, y - h + 2, 12, 4); break;
        case 'wire': c.fillStyle = '#8b5a2b'; c.fillRect(x, y - h, 6, h); c.fillRect(x + w - 6, y - h, 6, h); c.fillStyle = '#e8590c'; c.fillRect(x + 6, y - h + 4, w - 12, h - 8); c.strokeStyle = '#ffa94d'; c.lineWidth = 1.5; for (q = 0; q < 6; q++) { c.beginPath(); c.moveTo(x + 8 + q * (w - 16) / 5, y - h + 4); c.lineTo(x + 8 + q * (w - 16) / 5, y - 4); c.stroke(); } break;
        case 'phone': c.fillStyle = '#212529'; c.fillRect(x, y - h, w, h); c.fillStyle = '#4dabf7'; c.fillRect(x + 3, y - h + 4, w - 6, h - 10); c.fillStyle = '#868e96'; c.fillRect(cx - 3, y - 4, 6, 2); break;
        case 'pc': c.fillStyle = '#ced4da'; c.fillRect(x, y - h, w, h); c.fillStyle = '#343a40'; c.fillRect(x + 4, y - h + 4, w - 8, h * 0.55); c.fillStyle = '#69db7c'; c.fillRect(x + 7, y - h + 7, w - 14, 3); c.fillRect(x + 7, y - h + 13, w - 22, 3); c.fillStyle = '#868e96'; for (q = 0; q < 4; q++) c.fillRect(x + 6 + q * 9, y - 12, 6, 6); break;
        case 'gold': var gg = c.createLinearGradient(x, y - h, x + w, y); gg.addColorStop(0, '#fff3bf'); gg.addColorStop(0.5, '#fcc419'); gg.addColorStop(1, '#e67700'); c.fillStyle = gg; c.beginPath(); c.moveTo(x + 4, y); c.lineTo(x, y - h * 0.6); c.lineTo(x + w * 0.3, y - h); c.lineTo(x + w * 0.75, y - h * 0.85); c.lineTo(x + w, y - h * 0.4); c.lineTo(x + w - 4, y); c.closePath(); c.fill(); c.fillStyle = '#fff'; var tw = Math.sin(E.t * 8); c.globalAlpha = 0.5 + 0.5 * tw; c.beginPath(); c.arc(x + w * 0.35, y - h * 0.6, 3, 0, 6.283); c.fill(); c.globalAlpha = 1; break;
        case 'box': c.fillStyle = '#9c36b5'; c.fillRect(x, y - h, w, h); c.fillStyle = '#be4bdb'; c.fillRect(x + 3, y - h + 3, w - 6, h - 6); c.fillStyle = '#862e9c'; c.fillRect(cx - 3, y - h, 6, h); E.outlined(c, '?', cx, cy + 1, 22, '#fff'); break;
        case 'tire': c.fillStyle = '#212529'; c.beginPath(); c.arc(cx, cy, w / 2, 0, 6.283); c.fill(); c.fillStyle = '#495057'; c.beginPath(); c.arc(cx, cy, w / 4, 0, 6.283); c.fill(); c.strokeStyle = '#343a40'; c.lineWidth = 3; for (q = 0; q < 8; q++) { var ta = q / 8 * 6.283; c.beginPath(); c.moveTo(cx + Math.cos(ta) * w * 0.32, cy + Math.sin(ta) * w * 0.32); c.lineTo(cx + Math.cos(ta) * w * 0.48, cy + Math.sin(ta) * w * 0.48); c.stroke(); } break;
        case 'crate': c.fillStyle = '#a47148'; c.fillRect(x, y - h, w, h); c.strokeStyle = '#6f4518'; c.lineWidth = 3; c.strokeRect(x + 2, y - h + 2, w - 4, h - 4); c.beginPath(); c.moveTo(x + 3, y - h + 3); c.lineTo(x + w - 3, y - 3); c.moveTo(x + w - 3, y - h + 3); c.lineTo(x + 3, y - 3); c.stroke(); break;
        case 'bomb': c.fillStyle = '#212529'; c.beginPath(); c.arc(cx, cy + 2, w / 2, 0, 6.283); c.fill(); c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.arc(cx - 6, cy - 5, 5, 0, 6.283); c.fill(); c.strokeStyle = '#a47148'; c.lineWidth = 3; c.beginPath(); c.moveTo(cx + 6, y - h + 2); c.quadraticCurveTo(cx + 12, y - h - 8, cx + 18, y - h - 4); c.stroke(); c.fillStyle = Math.sin(E.t * 30) > 0 ? '#ffd43b' : '#ff6b6b'; c.beginPath(); c.arc(cx + 18, y - h - 4, 3.5, 0, 6.283); c.fill(); break;
      }
      if (it.dent > 0) c.restore();
      // 素材の札
      if (it.kd.m && MAT[it.kd.m] && !it.noTag) { c.fillStyle = MAT[it.kd.m].col; c.beginPath(); c.arc(cx, y - h - (k === 'tv' ? 16 : 10), 5, 0, 6.283); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.stroke(); if (it.hp > 1) E.outlined(c, '×' + it.hp, cx + 12, y - h - 10, 11, '#ffd43b'); }
    },
    // クリア後：完成した機械がちょっと動く（ステージごとにちがう動き）
    clearAnim: function (t, E) {
      var s = this, b = s.bb, cx = (b.x0 + b.x1) / 2, W = E.W, gx = 0, gy = 0, rot = 0, per = null, k = E.stage;
      var fr = function (p) { s.fxT -= 1 / 60; if (s.fxT > 0) return false; s.fxT = p; return true; };
      var puff = function (x, y, vx, vy, col, sz, life) { E.parts.push({ x: x, y: y, vx: vx + E.rnd(-15, 15), vy: vy + E.rnd(-15, 15), life: life || 0.6, max: life || 0.6, c: col, s: sz || 4, g: -0.05 }); };
      var wrap = function (x) { var span = W + (b.x1 - b.x0); return ((x + b.x1) % span + span) % span - b.x1; };
      if (k === 1) { // ロボット：ジャンプして両腕をふる
        gy = -Math.abs(Math.sin(t * 6)) * 16;
        per = function (cl) { return cl.m === 'C' && cl.r === 3 ? { dy: -Math.abs(Math.sin(t * 12)) * 12 } : null; };
      } else if (k === 2) { // 車：走り出して画面をひとまわり
        gx = t < 0.3 ? E.rnd(-1, 1) : wrap((t - 0.3) * (t - 0.3) * 110 + (t - 0.3) * 40);
        per = function (cl) { return cl.m === 'I' ? { dy: Math.sin(t * 40 + cl.c) * 1.5 } : null; };
        if (fr(0.05)) puff(b.x0 + gx - 4, b.y1 - 8, -60, -10, '#adb5bd', 5);
      } else if (k === 3) { // ロケット：ふるえてから発射
        if (t < 0.5) gx = E.rnd(-2, 2); else gy = -(t - 0.5) * (t - 0.5) * 480;
        for (var i = 0; i < 3; i++) puff(cx + E.rnd(-8, 8), b.y1 + gy, 0, E.rnd(80, 200), E.pick(['#ff922b', '#ffd43b', '#fa5252']), 5, 0.4);
        if (t < 0.5 && fr(0.1)) E.shake(2);
      } else if (k === 4) { // 潜水艦：ゆらゆら、泡
        gy = Math.sin(t * 3) * 6; rot = Math.sin(t * 3) * 0.06; gx = t * 30;
        if (fr(0.08)) puff(b.x1 + gx - 10, b.y0 + 10 + gy, 0, -60, 'rgba(165,216,255,.9)', 3, 0.8);
      } else if (k === 5 || k === 10) { // 巨大メカ・要塞ロボ：ズシンと歩く
        var p = (t * 1.8) % 1; gy = -Math.sin(p * Math.PI) * (k === 5 ? 22 : 12);
        if (p < (s.lastP || 0)) { E.shake(5); E.boom(0.15); for (var j = 0; j < 8; j++) puff(cx + E.rnd(-50, 50), b.y1, E.rnd(-60, 60), -20, '#868e96', 5); }
        s.lastP = p;
        if (k === 10) { // 肩の砲台から発射
          per = function (cl) { return cl.m === 'C' && cl.r <= 3 ? { dx: (cl.c < 5 ? 1 : -1) * Math.max(0, Math.sin(t * 10)) * 4 } : null; };
          if (fr(0.35)) { [b.x0 - 4, b.x1 + 4].forEach(function (x, q) { E.burst(x, b.y0 + 3 * CELL + gy, '#ffd43b', 8, 160, 3, 0.2); for (var m = 0; m < 5; m++) puff(x, b.y0 + 3 * CELL + gy, (q ? 1 : -1) * E.rnd(150, 260), 0, '#ff922b', 4, 0.35); }); E.sfx(160, 0.15, 'square', 0.04, 0.5); }
        }
      } else if (k === 6) { // 機関車：走りながら煙をはく
        gx = wrap(t * t * 50 + t * 30);
        per = function (cl) { return cl.r === b.rows - 1 ? { dy: Math.sin(t * 30 + cl.c) * 1.5 } : null; };
        if (fr(0.09)) puff(b.x0 + CELL * 1.5 + gx, b.y0, -30, -70, '#ced4da', 7, 0.9);
      } else if (k === 7) { // 飛行船：ふわっと浮かんで、プロペラが回る
        gy = -t * 28 + Math.sin(t * 2.5) * 4; gx = t * 22;
        per = function (cl) { return cl.r >= 4 ? { dx: Math.sin(t * 50) * 2 } : null; };
      } else if (k === 8) { // 人工衛星：ゆっくり回って、パネルがきらきら
        rot = t * 0.7; gy = -t * 10;
        if (fr(0.06)) { var e = s.cells[E.irnd(0, s.cells.length - 1)]; if (e.m === 'E') E.burst(e.x + CELL / 2, e.y + CELL / 2 + gy, '#fff', 3, 60, 2, 0); }
      } else if (k === 9) { // ドラゴンロボ：つばさをはばたいて、火をはく
        gy = -Math.abs(Math.sin(t * 5)) * 8;
        per = function (cl) { return cl.c <= 3 && cl.m === 'C' ? { dy: Math.sin(t * 12) * (5 - cl.c) * 2.2 } : null; };
        var hx = b.x0 + 7.5 * CELL, hy = b.y0 + 1.5 * CELL + gy;
        if (t > 0.5) for (var f = 0; f < 3; f++) puff(hx + 6, hy, E.rnd(180, 260), E.rnd(-20, 30), E.pick(['#ff922b', '#ffd43b', '#fa5252']), 5, 0.45);
      }
      return { gx: gx, gy: gy, rot: rot, per: per };
    },
    draw: function (c, E) {
      var s = this, W = E.W, H = E.H, i, x;
      var bg = c.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#343a40'); bg.addColorStop(1, '#1a1d21'); c.fillStyle = bg; c.fillRect(0, 0, W, H);
      if (!s.items) return;
      c.fillStyle = '#2b2f33'; c.fillRect(0, 140, W, 50); c.save(); c.beginPath(); c.rect(0, 180, W, 12); c.clip(); for (x = -20; x < W; x += 24) { c.fillStyle = '#fcc419'; c.beginPath(); c.moveTo(x, 192); c.lineTo(x + 12, 180); c.lineTo(x + 24, 180); c.lineTo(x + 12, 192); c.fill(); } c.restore();
      // 必要な素材の残り
      var mats = ['I', 'C', 'E'].filter(function (m) { return s.cells.some(function (cc) { return cc.m === m; }); }); c.fillStyle = 'rgba(15,18,24,.82)'; c.beginPath(); c.roundRect(288, 140, 126, mats.length * 28 + 4, 8); c.fill();
      var row = 0; ['I', 'C', 'E'].forEach(function (m) { var n = s.cells.filter(function (cc) { return cc.m === m; }).length; if (!n) return; var left = s.need(m), yy = 156 + row * 28; row++; s.block(c, m, 300, yy - 1, 16); E.outlined(c, T(MAT[m].name) + ' ' + (left ? T({ ja: 'あと', en: '' }) + left : '✓'), 314, yy, 14, left ? '#fff' : '#69db7c', 'left'); }); // 必要な素材の残り（プレスの右に縦に並べる。プレスの柱に隠れないように）
      // ベルト
      c.fillStyle = '#212529'; c.fillRect(0, BELT, W, 46); c.fillStyle = '#495057'; var off = (((s.beltX || 0) % 30) + 30) % 30; for (x = -30 + off; x < W; x += 30) c.fillRect(x, BELT + 2, 16, 6);
      c.fillStyle = '#868e96'; for (x = 20; x < W; x += 60) { c.beginPath(); c.arc(x, BELT + 30, 12, 0, 6.283); c.fill(); } c.fillStyle = '#343a40'; for (x = 20; x < W; x += 60) { c.save(); c.translate(x, BELT + 30); c.rotate((s.beltX || 0) / 12); c.fillRect(-10, -1.5, 20, 3); c.restore(); }
      var dirNow = s.dir || 1, warn = s.warnFlip && Math.sin(E.t * 18) > 0;
      c.fillStyle = warn ? '#ff6b6b' : 'rgba(255,255,255,.35)'; for (x = 30; x < W; x += 90) { var ax = x + ((s.t * 40 * dirNow) % 90 + 90) % 90 - 45; c.beginPath(); c.moveTo(ax + 7 * dirNow, BELT + 22); c.lineTo(ax - 5 * dirNow, BELT + 15); c.lineTo(ax - 5 * dirNow, BELT + 29); c.fill(); }
      if (s.warnFlip) E.outlined(c, T({ ja: '⚠ まもなく逆走', en: '⚠ Reversing soon' }), W / 2, BELT + 66, 16, '#ffd43b');
      c.fillStyle = 'rgba(255,212,59,.25)'; c.fillRect(PX - PW / 2, BELT - 4, PW, 4); c.fillStyle = '#ffd43b'; c.fillRect(PX - 1.5, BELT - 8, 3, 8);
      s.flat.forEach(function (f) { c.fillStyle = MAT[f.kd.m] ? MAT[f.kd.m].dark : '#495057'; c.fillRect(f.x, BELT - 6, f.w, 6); c.fillStyle = MAT[f.kd.m] ? MAT[f.kd.m].col : '#868e96'; c.fillRect(f.x + 2, BELT - 6, f.w - 4, 2); });
      s.items.forEach(function (it) { s.drawItem(c, it, it.x, BELT); });
      // 設計図（下）
      c.fillStyle = '#0d2a4a'; c.fillRect(0, 590, W, H - 590); c.strokeStyle = 'rgba(165,216,255,.12)'; c.lineWidth = 1; for (x = 0; x < W; x += CELL) { c.beginPath(); c.moveTo(x, 590); c.lineTo(x, H); c.stroke(); } for (var y = 590; y < H; y += CELL) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
      E.outlined(c, T({ ja: '設計図：', en: 'BLUEPRINT: ' }) + T(s.def.name), 12, 604, 12, '#a5d8ff', 'left');
      var ct = E.state === 'clear' ? E.phaseMax - E.phaseT : -1, an = ct >= 0 ? s.clearAnim(ct, E) : null, bb = s.bb;
      if (an) { c.save(); c.translate((bb.x0 + bb.x1) / 2 + an.gx, (bb.y0 + bb.y1) / 2 + an.gy); c.rotate(an.rot || 0); c.translate(-(bb.x0 + bb.x1) / 2, -(bb.y0 + bb.y1) / 2); }
      s.cells.forEach(function (cl) {
        if (an && an.per) { var o = an.per(cl); if (o) { c.save(); c.translate(o.dx || 0, o.dy || 0); s.block(c, cl.m, cl.x + CELL / 2, cl.y + CELL / 2, CELL); c.restore(); return; } }
        if (cl.on) { var sz = CELL * (1 + Math.max(0, cl.pop) * 0.4); s.block(c, cl.m, cl.x + CELL / 2, cl.y + CELL / 2, sz); }
        else { c.strokeStyle = MAT[cl.m].col; c.globalAlpha = 0.6; c.setLineDash([2, 2]); c.strokeRect(cl.x + 1, cl.y + 1, CELL - 2, CELL - 2); c.setLineDash([]); c.globalAlpha = 1; }
      });
      if (an) c.restore();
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
      if (s.pressMax) { var low = s.presses <= 5, pk = 1 + Math.max(0, s.pressFlash) * 0.6; c.save(); c.translate(PX - 108, 115); c.scale(pk, pk); var pn = Math.max(0, s.presses); E.outlined(c, T({ ja: '残りプレス', en: 'PRESSES LEFT' }), 0, -12, 12, '#ced4da'); E.outlined(c, T({ ja: 'あと' + pn + '回', en: pn + ' left' }), 0, 6, 19, low ? (Math.sin(E.t * 10) > 0 ? '#ff6b6b' : '#fff') : '#ffd43b'); c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(-30, 19, 60, 5); c.fillStyle = low ? '#ff6b6b' : '#ffd43b'; c.fillRect(-30, 19, 60 * pn / s.pressMax, 5); c.restore(); }
      if (E.state === 'play' && s.t < 4 && E.stage === 1) E.outlined(c, T({ ja: '下に来たらタップ！', en: 'Tap when it\'s underneath!' }), W / 2, 440, 20, '#fff');
    }
  });
})();
