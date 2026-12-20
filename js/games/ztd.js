/* ぞろぞろゾンビ TD（試作）：プレイヤーはゾンビ側。人間の討伐隊が道を進んで「ゾンビの巣」へ攻めてくるので、
   道ばたの墓穴にゾンビを配置して迎え撃つタワーディフェンス。
   ・かみ殺した人間は「はぐれゾンビ」になって起き上がり、道を逆にたどって後ろの人間を襲う（群れがぞろぞろ増える）。
   ・人間は撃ち返してくる（警官・兵士・装甲車）。リロード中はスキ。民間人はゾンビを見ると走って逃げる。
   ・ゾンビ5種：ふつう（つかんで止める）／ハウンド（速く広く）／スピッター（遠くから酸、水たまりで足止め）／ブローター（自爆で周りをゾンビ化）／ブルート（道の上に立って通せんぼ）。
   ・肉（倒すともらえる）で配置・強化。置いたゾンビをタップすると強化・回収。
   絵は crowd/ の素材（3Dで自作してレンダリングした絵）を流用する。 */
(function () {
  var T = function (o) { return E.T(o); };
  var VT = 100, VH = 540, BAR = 640;
  var ZM = 1.4, VW = 420 / ZM, VWH = VH / ZM, CELL = 144, SK = 1.25; // SK＝キャラの絵の大きさ
  var SRC = (document.currentScript && document.currentScript.src) || 'js/games/ztd.js', BASE = SRC.replace(/[^\/]*$/, '') + 'crowd/', QV = (SRC.match(/\?v=\w+/) || [''])[0];
  var SPR = {};
  'walk0 walk1 walk2 walk3 zcop dog spit bloat brute cop civ0 civ1 civ2 dead'.split(' ').forEach(function (n) { var im = new Image(); im.src = BASE + n + '.png' + QV; SPR[n] = im; });
  function recolor(src, rgb) {
    try {
      var cv = document.createElement('canvas'); cv.width = src.naturalWidth; cv.height = src.naturalHeight; var c = cv.getContext('2d'); c.drawImage(src, 0, 0);
      var d = c.getImageData(0, 0, cv.width, cv.height), p = d.data;
      for (var i = 0; i < p.length; i += 4) { if (!p[i + 3] || p[i + 2] < p[i] + 6) continue; var L = (p[i] + p[i + 1] + p[i + 2]) / 3 * 1.35 + 6; p[i] = Math.min(255, L * rgb[0]); p[i + 1] = Math.min(255, L * rgb[1]); p[i + 2] = Math.min(255, L * rgb[2]); }
      c.putImageData(d, 0, 0); cv.naturalWidth = cv.width; cv.complete = true; return cv;
    } catch (e) { return null; }
  }
  function troopSpr(k) { if (k === 'cop') return 'cop'; if (!SPR.sol && SPR.cop.complete && SPR.cop.naturalWidth) SPR.sol = recolor(SPR.cop, [1.05, 1.22, 0.72]) || SPR.cop; return SPR.sol ? 'sol' : 'cop'; }
  var SD = { walk: [40, 0.864], dog: [38, 0.679], spit: [40, 0.864], bloat: [48, 0.767], brute: [66, 0.84], cop: [40, 0.829], civ: [40, 0.777] };
  var ZSPR = ['walk', 'dog', 'spit', 'bloat', 'brute'];
  // ゾンビ（配置する側）。range＝届く距離（墓穴から）、cost＝肉
  var ZT = [
    { k: 'walk', n: { ja: 'ふつう', en: 'Walker' }, d: { ja: 'つかんで止める', en: 'grabs' }, cost: 5, hp: 70, range: 58, dps: 14, sp: 55 },
    { k: 'dog', n: { ja: 'ハウンド', en: 'Hound' }, d: { ja: '速い・広い', en: 'fast, wide' }, cost: 7, hp: 45, range: 78, dmg: 9, rate: 0.5, sp: 170 },
    { k: 'spit', n: { ja: 'スピッター', en: 'Spitter' }, d: { ja: '遠くから酸', en: 'ranged acid' }, cost: 10, hp: 45, range: 100, dmg: 13, rate: 1.4 },
    { k: 'bloat', n: { ja: 'ブローター', en: 'Bloater' }, d: { ja: '自爆で仲間に', en: 'bursts' }, cost: 6, hp: 60, range: 56, dmg: 60, rad: 44, sp: 40 },
    { k: 'brute', n: { ja: 'ブルート', en: 'Brute' }, d: { ja: '道で通せんぼ', en: 'blocks road' }, cost: 14, hp: 300, range: 24, dmg: 26, rate: 1.1, cap: 3 }
  ];
  var LV = { dmg: [1, 1.45, 2], range: [1, 1.12, 1.25], hp: [1, 1.35, 1.7] };
  // 人間（攻めてくる側）
  var HT = {
    civ: { hp: 26, sp: 21, meat: 2, life: 1, score: 100 },
    cop: { hp: 52, sp: 18, meat: 4, life: 1, score: 250, range: 86, dmg: 7, rate: 0.5, mag: 6, reload: 2.2, cloth: '#1f2c44' },
    sol: { hp: 84, sp: 17, meat: 6, life: 2, score: 400, range: 100, dmg: 9, rate: 0.36, mag: 10, reload: 2.6, cloth: '#4b5a3a' },
    apc: { hp: 800, sp: 11, meat: 40, life: 5, score: 3000, range: 100, dmg: 4, rate: 0.16, mag: 30, reload: 3 }
  };
  var CIVC = ['#c9a24a', '#a8495c', '#467f8f', '#d9d9d9', '#76609e', '#5f9a63', '#c06a34', '#9aa3ab'];
  function angd(a, b) { var d = a - b; while (d > Math.PI) d -= 6.283; while (d < -Math.PI) d += 6.283; return d; }

  // ---- 1面：住宅街の道。人間は下から入り、S字の道を通って上の「巣」へ ----
  var PATH = [[225, 394], [225, 300], [70, 300], [70, 195], [230, 195], [230, 95], [150, 95], [150, 34]];
  var SPOTS = [[270, 345], [180, 345], [125, 345], [30, 345], [110, 250], [190, 250], [25, 250], [275, 250], [110, 145], [185, 145], [275, 145], [40, 145], [105, 55], [195, 55]];
  var ROAD = [[150, 300], [70, 248], [150, 195], [230, 145], [190, 95]];
  // 波：[種類, 人数, 間隔(秒)] の並び
  var WAVES = [
    [['civ', 6, 1.7]],
    [['civ', 8, 1.3], ['cop', 1, 1]],
    [['civ', 4, 1.4], ['cop', 3, 2.2]],
    [['cop', 3, 2], ['civ', 7, 0.9]],
    [['civ', 5, 1.2], ['sol', 2, 2.4], ['cop', 2, 2]],
    [['cop', 4, 1.8], ['sol', 3, 2.2]],
    [['civ', 12, 0.6], ['sol', 3, 2]],
    [['cop', 3, 1.6], ['sol', 2, 2], ['apc', 1, 1], ['sol', 2, 2]]
  ];
  var LIVES = 20, START_MEAT = 18, BREAK = 14, FIRST_BREAK = 20;

  // 確認用：?auto=1 で自動配置、?speed=3 で早送り
  var QS = (typeof location !== 'undefined' && location.search) || '', AUTO = /auto=1/.test(QS), DBG_POP = /pop=1/.test(QS), DBG_WAVE = +((QS.match(/wave=(\d)/) || [])[1] || 0), SPEED = +((QS.match(/speed=(\d)/) || [])[1] || 1);
  var AUTO_ORDER = [[0, 5], [0, 4], [1, 1], [2, 9], [0, 8], [4, 15], [2, 2], [1, 10], [0, 12], [3, 13], [2, 7], [4, 17], [0, 0], [0, 3], [1, 6], [2, 11]];
  var segs = [], TOTAL = 0;
  (function () { for (var i = 0; i < PATH.length - 1; i++) { var a = PATH[i], b = PATH[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); segs.push({ x1: a[0], y1: a[1], x2: b[0], y2: b[1], len: l, cum: TOTAL, ang: Math.atan2(b[1] - a[1], b[0] - a[0]) }); TOTAL += l; } })();
  function pathAt(d) {
    d = Math.max(0, Math.min(TOTAL, d));
    for (var i = 0; i < segs.length; i++) { var s = segs[i]; if (d <= s.cum + s.len || i === segs.length - 1) { var k = (d - s.cum) / s.len; return { x: s.x1 + (s.x2 - s.x1) * k, y: s.y1 + (s.y2 - s.y1) * k, ang: s.ang }; } }
  }
  function nearestD(x, y) {
    var best = 1e9, bd = 0;
    segs.forEach(function (s) { var dx = s.x2 - s.x1, dy = s.y2 - s.y1, k = Math.max(0, Math.min(1, ((x - s.x1) * dx + (y - s.y1) * dy) / (s.len * s.len))), px = s.x1 + dx * k, py = s.y1 + dy * k, dd = Math.hypot(x - px, y - py); if (dd < best) { best = dd; bd = s.cum + k * s.len; } });
    return bd;
  }

  E.run({
    id: 'ztd', emoji: '🧟', STAGES: 1, tapStart: true,
    name: { ja: 'ぞろぞろゾンビ TD（試作）', en: 'Zombie Horde TD (prototype)' },
    howto: { ja: 'あなたはゾンビ側。人間の討伐隊が道を通って「ゾンビの巣」へ攻めてきます。<br>下のボタンでゾンビを選び、道ばたの墓穴をタップして配置。肉は人間を倒すともらえます。<br>かみ殺した人間は「はぐれゾンビ」になって後ろの人間を襲う！ 置いたゾンビをタップすると強化・回収。人間を巣に入れずに全部の波を食い止めればクリア。',
             en: 'You are the zombies. Human squads march down the road to wipe out your nest.<br>Pick a zombie below and tap a grave beside the road to place it. Defeated humans give you flesh.<br>Humans bitten to death rise as stray zombies and attack the ones behind! Tap a placed zombie to upgrade or recall it. Hold off every wave to win.' },
    newItems: function (E) {
      var self = this;
      return [
        { text: T({ ja: 'ゾンビを選んで墓穴をタップ', en: 'Pick a zombie, tap a grave' }), icon: function (c, x, y) { self.icon(c, 'walk0', x, y + 10, 50, Math.floor(E.t * 8) % 8); } },
        { text: T({ ja: 'かみ殺した人間は仲間になる', en: 'Bitten humans join you' }), icon: function (c, x, y) { self.icon(c, 'civ0', x, y + 10, 50, 16 + Math.floor(E.t * 4) % 2); } },
        { text: T({ ja: '警官・兵士は撃ち返してくる', en: 'Cops and soldiers shoot back' }), icon: function (c, x, y) { self.icon(c, 'cop', x, y + 10, 50, 0); } },
        { text: T({ ja: 'ブルートは道の上で通せんぼ', en: 'Brutes block the road' }), icon: function (c, x, y) { self.icon(c, 'brute', x, y + 12, 56, Math.floor(E.t * 8) % 8); } }
      ];
    },
    goalText: function () { return T({ ja: '討伐隊を' + WAVES.length + '波食い止めろ！', en: 'Hold off ' + WAVES.length + ' waves!' }); },
    progress: function () {
      var s = this; if (!s.units) return { v: 0, text: '' };
      var done = s.wave - (s.spawning || s.hums.length ? 1 : 0);
      var v = Math.max(0, done) / WAVES.length;
      var txt = s.wave === 0 ? T({ ja: '準備 ', en: 'Ready ' }) + Math.ceil(s.breakT) + T({ ja: '秒', en: 's' }) : T({ ja: '波 ', en: 'Wave ' }) + Math.min(s.wave, WAVES.length) + ' / ' + WAVES.length;
      return { v: v, text: txt };
    },
    hudRight: function (c, E, x, y) {
      var s = this; if (!s.units) return;
      E.outlined(c, s.lives + '', x, y + 1, 19, s.lives <= 5 ? '#ff6b6b' : '#fff', 'right'); c.font = '900 19px system-ui, sans-serif'; var w = c.measureText(s.lives + '').width;
      E.drawHeart(c, x - w - 13, y + 1, 18, true);
      var mx = x - w - 34; E.outlined(c, Math.floor(s.meat) + '', mx, y + 1, 19, '#ffa8a8', 'right'); var w2 = c.measureText(Math.floor(s.meat) + '').width;
      this.meatIcon(c, mx - w2 - 12, y + 1, 1);
    },
    init: function () {},
    setupStage: function () {
      var s = this;
      s.t = 0; s.lives = LIVES; s.meat = START_MEAT; s.wave = 0; s.breakT = FIRST_BREAK; s.queue = []; s.spawning = false;
      s.units = []; s.hums = []; s.wands = []; s.parts = []; s.globs = []; s.acid = []; s.tracers = []; s.bodies = []; s.splats = []; s.gas = []; s.smoke = [];
      s.sel = -1; s.pop = null; s.ring = null; s.won = false; s.kills = 0; s.turned = 0;
      s.spots = SPOTS.map(function (p) { return { x: p[0], y: p[1], road: false, u: null }; }).concat(ROAD.map(function (p) { return { x: p[0], y: p[1], road: true, u: null, pd: nearestD(p[0], p[1]) }; }));
      s.gcv = null;
      if (DBG_WAVE > 1) { s.wave = DBG_WAVE - 1; s.meat += 120; s.breakT = 8; s.restT = 1; }
    },
    meatIcon: function (c, x, y, k) { c.save(); c.translate(x, y); c.scale(k, k); c.rotate(-0.6); c.fillStyle = '#efe4d0'; c.fillRect(-1.5, 2, 3, 8); c.beginPath(); c.arc(-2, 10, 2.2, 0, 6.283); c.arc(2, 10, 2.2, 0, 6.283); c.fill(); var g = c.createRadialGradient(-2, -3, 1, 0, -1, 8); g.addColorStop(0, '#e8735a'); g.addColorStop(1, '#8f2a1c'); c.fillStyle = g; c.beginPath(); c.ellipse(0, -1, 6.5, 7.5, 0, 0, 6.283); c.fill(); c.restore(); },

    // ---------- 入力 ----------
    w: function (x, y) { return { x: x / ZM, y: (y - VT) / ZM }; },
    onDown: function (x, y, E) {
      var s = this;
      if (y >= BAR) { // 下のボタン
        var i = Math.floor((x - 3) / 69.2); if (i < 0 || i > 5) return;
        s.pop = null;
        if (i === 5) { s.callWave(E); return; }
        s.sel = s.sel === i ? -1 : i; E.sfx(520, 0.06, 'square', 0.04);
        if (s.sel >= 0 && s.meat < ZT[i].cost) E.text(3 + i * 69.2 + 34, BAR - 12, T({ ja: '肉が足りない', en: 'Need flesh' }), '#adb5bd', 14);
        return;
      }
      if (y < VT) return;
      var p = s.w(x, y);
      if (s.pop) { // 強化・回収の小窓
        var b = s.popBtns();
        for (var k = 0; k < b.length; k++) if (x > b[k].x && x < b[k].x + b[k].w && y > b[k].y && y < b[k].y + b[k].h) { s.popAct(b[k].act, E); return; }
        s.pop = null;
      }
      var sp = null, bd = 18;
      s.spots.forEach(function (o) { var d = Math.hypot(o.x - p.x, o.y - p.y); if (d < bd && (s.sel < 0 ? o.u : (s.sel === 4) === o.road)) { bd = d; sp = o; } });
      if (s.sel >= 0) {
        if (sp && !sp.u) s.place(sp, s.sel, E);
        else if (sp && sp.u) { s.sel = -1; s.pop = sp.u; }
        else { var any = s.unitAt(p); if (any) { s.sel = -1; s.pop = any; } else s.sel = -1; }
        return;
      }
      var u = s.unitAt(p); if (u) { s.pop = u; E.sfx(600, 0.05, 'triangle', 0.04); }
    },
    unitAt: function (p) { var best = null, bd = 18; this.units.forEach(function (u) { var d = Math.hypot(u.hx - p.x, u.hy - p.y); if (d < bd) { bd = d; best = u; } }); return best; },
    place: function (sp, ti, E) {
      var s = this, t = ZT[ti];
      if (s.meat < t.cost) { E.text(sp.x * ZM, sp.y * ZM + VT - 26, T({ ja: '肉が足りない', en: 'Need flesh' }), '#adb5bd', 14); E.sfx(150, 0.12, 'square', 0.04); return; }
      s.meat -= t.cost;
      var u = { ti: ti, t: t, lv: 1, spent: t.cost, hx: sp.x, hy: sp.y, x: sp.x, y: sp.y + 30, spot: sp, hp: t.hp, max: t.hp, cd: 0, tgt: null, ph: Math.random() * 6, ang: Math.PI / 2, hit: 0, calm: 0, rise: 0.6, v: Math.floor(Math.random() * 4), pd: sp.pd };
      u.x = sp.x; u.y = sp.y; sp.u = u; s.units.push(u); s.sel = -1;
      s.ring = { u: u, t: 1.6 };
      E.sfx(160, 0.25, 'sawtooth', 0.06, 0.6); s.dirt(sp.x, sp.y, 12);
    },
    popBtns: function () {
      var u = this.pop; if (!u) return [];
      var sx = u.hx * ZM, sy = u.hy * ZM + VT, bx = Math.max(6, Math.min(420 - 186, sx - 90)), by = sy - 104 < VT + 4 ? sy + 30 : sy - 104;
      return [{ act: 'up', x: bx, y: by + 26, w: 96, h: 44 }, { act: 'sell', x: bx + 100, y: by + 26, w: 80, h: 44 }, { box: true, x: bx, y: by, w: 180, h: 72 }];
    },
    upCost: function (u) { return u.lv >= 3 ? 0 : Math.round(u.t.cost * (u.lv === 1 ? 1 : 1.6)); },
    popAct: function (act, E) {
      var s = this, u = s.pop; if (!u) return;
      if (act === 'up') {
        var c = s.upCost(u); if (!c) return;
        if (s.meat < c) { E.sfx(150, 0.12, 'square', 0.04); return; }
        s.meat -= c; u.spent += c; u.lv++; var nm = u.t.hp * LV.hp[u.lv - 1]; u.hp += nm - u.max; u.max = nm;
        E.sfx(660, 0.08, 'square', 0.05); E.sfx(990, 0.12, 'square', 0.05, 0, 0.08); E.burst(u.hx * ZM, u.hy * ZM + VT - 20, '#a9e34b', 16, 160, 3);
        s.ring = { u: u, t: 1.2 };
      } else if (act === 'sell') {
        var back = Math.floor(u.spent * 0.6); s.meat += back; s.removeUnit(u); E.sfx(300, 0.12, 'triangle', 0.05, 0.6);
        E.text(u.hx * ZM, u.hy * ZM + VT - 26, '+' + back, '#ffa8a8', 16); s.pop = null;
      }
    },
    removeUnit: function (u) { u.gone = true; if (u.spot) u.spot.u = null; if (u.tgt && u.tgt.held === u) u.tgt.held = null; this.units = this.units.filter(function (o) { return o !== u; }); if (this.pop === u) this.pop = null; },
    callWave: function (E) {
      var s = this;
      if (s.spawning || s.wave >= WAVES.length) return;
      if (s.wave > 0 || s.breakT > 0) { var bonus = s.wave > 0 ? Math.floor(s.breakT / 2) : 0; if (bonus > 0) { s.meat += bonus; E.text(385, BAR - 14, '+' + bonus, '#ffa8a8', 15); } }
      s.startWave(E);
    },
    startWave: function (E) {
      var s = this, w = WAVES[s.wave], t = 0.5;
      s.queue = []; w.forEach(function (g) { for (var i = 0; i < g[1]; i++) { s.queue.push({ k: g[0], t: t }); t += g[2]; } t += 1.5; });
      s.wt = 0; s.spawning = true; s.wave++; s.breakT = 0;
      E.text(210, VT + 70, T({ ja: '第' + s.wave + '波 襲来！', en: 'WAVE ' + s.wave + '!' }), s.wave === WAVES.length ? '#ff6b6b' : '#ffd166', 30);
      E.sfx(220, 0.3, 'sawtooth', 0.05, 1.5); E.sfx(330, 0.3, 'sawtooth', 0.05, 1.5, 0.15);
    },
    spawn: function (k) {
      var s = this, h = HT[k], o = { k: k, ht: h, d: 0, off: k === 'apc' ? 0 : E.rnd(-8, 8), hp: h.hp, max: h.hp, sp: h.sp * E.rnd(0.92, 1.08), x: 0, y: 0, ang: -Math.PI / 2, ph: Math.random() * 6, v: Math.floor(Math.random() * 3), held: null, slow: 0, cd: E.rnd(0, 0.5), mag: h.mag || 0, rl: 0, flash: 0, hit: 0, run: false, cloth: E.pick(CIVC) };
      var p = pathAt(0); o.x = p.x + o.off; o.y = p.y; o.aim = o.ang; s.hums.push(o); return o;
    },

    // ---------- 更新 ----------
    update: function (dt, E) {
      var s = this, i;
      if (AUTO) { var fr = AUTO_ORDER.filter(function (o) { return !s.spots[o[1]].u; })[0]; if (fr && s.meat >= ZT[fr[0]].cost) s.place(s.spots[fr[1]], fr[0], E); else if (!fr && s.wave > 0 && !s.spawning && s.hums.length === 0) s.callWave(E); }
      if (DBG_POP && !s._sp) { if (s.wave === 0 && s.units.length >= 3) s.sel = 0; else if (s.wave >= 1 && s.units[0]) { s.sel = -1; s.pop = s.units[0]; } }
      if (SPEED > 1 && !s._sp) { s._sp = 1; for (var q = 1; q < SPEED; q++) { s.update(dt, E); if (E.state !== 'play') { s._sp = 0; return; } } s._sp = 0; }
      s.t += dt;
      if (s.ring) { s.ring.t -= dt; if (s.ring.t <= 0) s.ring = null; }
      // 波の進行
      if (s.spawning) {
        s.wt += dt; while (s.queue.length && s.queue[0].t <= s.wt) s.spawn(s.queue.shift().k);
        if (!s.queue.length) s.spawning = false;
      } else if (s.wave < WAVES.length && !s.hums.length) {
        if (s.breakT <= 0 && s.wave > 0 && !s.restT) { s.breakT = BREAK; s.restT = 1; E.text(210, VT + 70, T({ ja: '第' + s.wave + '波 撃退！', en: 'WAVE ' + s.wave + ' CLEARED!' }), '#a9e34b', 26); E.sfx(523, 0.1, 'square', 0.05); E.sfx(784, 0.2, 'square', 0.05, 0, 0.1); }
        s.breakT -= dt; if (s.breakT <= 0) { s.restT = 0; s.startWave(E); }
      } else if (s.wave >= WAVES.length && !s.hums.length && !s.won) {
        s.won = true; var r = s.lives >= LIVES - 2 ? 3 : s.lives >= 10 ? 2 : 1; E.stageClear(s.lives * 200 + s.turned * 50, r); return;
      }
      if (s.hums.length) s.restT = 0;
      // 人間：前にいる順に動かす（ブルートの通せんぼの人数を数えるため）
      s.hums.sort(function (a, b) { return b.d - a.d; });
      s.units.forEach(function (u) { u.blockN = 0; });
      for (i = 0; i < s.hums.length; i++) s.updH(s.hums[i], dt, E);
      for (i = s.units.length - 1; i >= 0; i--) s.updU(s.units[i], dt, E);
      for (i = s.wands.length - 1; i >= 0; i--) s.updW(s.wands[i], dt, E);
      s.hums = s.hums.filter(function (h) { return !h.gone; });
      s.wands = s.wands.filter(function (w) { return !w.gone; });
      // 酸の水たまり・酸の玉
      for (i = s.globs.length - 1; i >= 0; i--) { var g = s.globs[i]; g.t += dt; if (g.t >= g.dur) { s.globs.splice(i, 1); s.splash(g, E); } }
      for (i = s.acid.length - 1; i >= 0; i--) { var a = s.acid[i]; a.t -= dt; if (a.t <= 0) { s.acid.splice(i, 1); continue; } s.hums.forEach(function (h) { if (h.k !== 'apc' && Math.hypot(h.x - a.x, h.y - a.y) < a.r) { h.slow = Math.max(h.slow, 0.3); s.hurt(h, a.dps * dt, null, E); } }); }
      for (i = s.tracers.length - 1; i >= 0; i--) { s.tracers[i].life -= dt; if (s.tracers[i].life <= 0) s.tracers.splice(i, 1); }
      for (i = s.parts.length - 1; i >= 0; i--) { var p = s.parts[i]; p.life -= dt; if (p.life <= 0) { s.parts.splice(i, 1); continue; } p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.9; p.vy *= 0.9; if (p.drop && p.life < 0.15 && Math.random() < 0.3) s.splats.push({ x: p.x, y: p.y, r: 1.2, drop: true }); }
      for (i = s.gas.length - 1; i >= 0; i--) { s.gas[i].t += dt; if (s.gas[i].t > 1.4) s.gas.splice(i, 1); }
      for (i = s.smoke.length - 1; i >= 0; i--) { var m = s.smoke[i]; m.a -= dt * 0.25; m.r += dt * 6; m.y -= dt * 8; if (m.a <= 0) s.smoke.splice(i, 1); }
      s.bodies.forEach(function (b) { b.pool = Math.min(1, b.pool + dt * 0.25); b.age += dt; });
      s.bodies = s.bodies.filter(function (b) { return b.age < 25; });
      if (s.lives <= 0 && E.state === 'play') { E.flash('#ff2020', 0.4); E.gameOver(); }
    },
    blockerAhead: function (h) {
      if (h.k === 'apc' && false) return null;
      for (var i = 0; i < this.units.length; i++) { var u = this.units[i]; if (u.ti !== 4 || u.rise > 0) continue; var gap = u.pd - h.d; if (gap > -4 && gap < 13 && (u.blockN < u.t.cap + (u.lv - 1) || h.block === u)) return u; }
      return null;
    },
    updH: function (h, dt, E) {
      var s = this, t = h.ht;
      h.flash -= dt; h.hit -= dt; h.slow = Math.max(0, h.slow - dt * 0.6);
      if (h.held && (h.held.gone || h.held.hp <= 0)) h.held = null;
      // 走って逃げる（民間人）
      if (h.k === 'civ') { var near = false; s.units.forEach(function (u) { if (Math.hypot(u.x - h.x, u.y - h.y) < 42) near = true; }); s.wands.forEach(function (w) { if (Math.hypot(w.x - h.x, w.y - h.y) < 38) near = true; }); h.run = near; }
      var blk = h.held ? null : s.blockerAhead(h); if (h.block && h.block !== blk) h.block = null; if (blk) { h.block = blk; blk.blockN++; }
      var moving = !h.held && !blk;
      var shooting = false;
      // 撃つ（警官・兵士・装甲車）
      if (t.range && !h.held) {
        if (h.rl > 0) { h.rl -= dt; if (h.rl <= 0) h.mag = t.mag; }
        else {
          var tg = null, bd = t.range;
          s.units.forEach(function (u) { if (u.rise > 0) return; var d = Math.hypot(u.x - h.x, u.y - h.y); if (d < bd) { bd = d; tg = u; } });
          s.wands.forEach(function (w) { if (w.rise > 0) return; var d = Math.hypot(w.x - h.x, w.y - h.y); if (d < bd - 10) { bd = d; tg = w; } });
          if (tg) {
            shooting = true; var want = Math.atan2(tg.y - h.y, tg.x - h.x); h.aim += angd(want, h.aim) * Math.min(1, dt * 10);
            h.cd -= dt;
            if (h.cd <= 0 && Math.abs(angd(want, h.aim)) < 0.3) {
              h.cd = t.rate * E.rnd(0.85, 1.15); h.mag--; h.flash = 0.06;
              var hitp = h.k === 'apc' ? 0.7 : 0.82;
              if (Math.random() < hitp) { tg.hp -= t.dmg; tg.hit = 0.08; tg.calm = 0; s.blood(tg.x, tg.y - 8, 3, 50); if (tg.hp <= 0) { if (tg.wand) s.killW(tg, E); else s.killU(tg, E); } }
              s.tracers.push({ x1: h.x + Math.cos(h.aim) * 10, y1: h.y - 13, x2: tg.x + E.rnd(-3, 3), y2: tg.y - 10 + E.rnd(-3, 3), life: 0.06, w: h.k === 'apc' ? 1.6 : 1 });
              E.sfx(h.k === 'apc' ? 140 : 210 + Math.random() * 40, 0.05, 'square', h.k === 'apc' ? 0.025 : 0.018, 0.4);
              if (Math.random() < 0.5) s.splats.push({ x: h.x + E.rnd(-6, 6), y: h.y + E.rnd(-2, 4), casing: true, rot: Math.random() * 3 });
              if (h.mag <= 0) h.rl = t.reload;
            }
          }
        }
      }
      // ブルートの前で止まった人：民間人はなぐる、装甲車は体当たり
      if (blk) { if (h.k === 'civ') { blk.hp -= 2 * dt; blk.calm = 0; } else if (h.k === 'apc') { blk.hp -= 22 * dt; blk.calm = 0; if (Math.random() < dt * 4) s.debris(blk.x, blk.y - 6, 2, '#5a5a5a'); } if (blk.hp <= 0) s.killU(blk, E); }
      if (moving) {
        var sp = h.sp * (h.run ? 1.75 : 1) * (1 - h.slow) * (shooting ? 0.55 : 1);
        h.d += sp * dt; h.ph += sp * dt * 0.25;
      } else if (h.held) h.ph += dt * 3;
      var p = pathAt(h.d), nx = -Math.sin(p.ang), ny = Math.cos(p.ang), tx = p.x + nx * h.off, ty = p.y + ny * h.off;
      if (h.held) { h.x += (h.held.x + Math.cos(h.held.ang) * 7 - h.x) * Math.min(1, dt * 3); h.y += (h.held.y + Math.sin(h.held.ang) * 5 + 1 - h.y) * Math.min(1, dt * 3); }
      else { h.x += (tx - h.x) * Math.min(1, dt * 8); h.y += (ty - h.y) * Math.min(1, dt * 8); }
      h.ang = shooting ? h.aim : p.ang; if (!shooting) h.aim = h.ang;
      if (h.d >= TOTAL - 2) { // 巣に入られた
        h.gone = true; s.lives -= t.life; E.shake(8); E.flash('#ff3030', 0.3); E.sfx(120, 0.4, 'sawtooth', 0.07, 0.5);
        E.text(150 * ZM, VT + 70, T({ ja: '巣に侵入された！ -', en: 'Nest breached! -' }) + t.life, '#ff6b6b', 20);
        if (s.pop && s.pop.tgt === h) s.pop.tgt = null;
      }
    },
    hurt: function (h, dmg, by, E) {
      var s = this; if (h.gone || h.dead) return;
      h.hp -= dmg; h.hit = 0.06;
      if (h.hp <= 0) s.killH(h, by, E);
    },
    killH: function (h, by, E) {
      var s = this; if (h.dead) return; h.dead = true; h.gone = true; s.kills++;
      var t = h.ht; s.meat += t.meat; E.addScore(t.score);
      E.text(h.x * ZM, h.y * ZM + VT - 30, '+' + t.meat, '#ffa8a8', 15);
      s.units.forEach(function (u) { if (u.tgt === h) u.tgt = null; }); s.wands.forEach(function (w) { if (w.tgt === h) w.tgt = null; });
      if (h.k === 'apc') {
        E.boom(0.45); E.shake(14); E.flash('#ffe0b0', 0.4); E.burst(h.x * ZM, h.y * ZM + VT, '#ffd43b', 50, 420, 5); E.burst(h.x * ZM, h.y * ZM + VT, '#ff6b2b', 30, 300, 4);
        for (var i = 0; i < 14; i++) s.smoke.push({ x: h.x + E.rnd(-20, 20), y: h.y + E.rnd(-10, 10), r: E.rnd(6, 12), a: 0.7 });
        s.splats.push({ x: h.x, y: h.y, r: 22, scorch: true }); s.debris(h.x, h.y, 20, '#3d4a2e');
        E.text(210, VT + 110, T({ ja: '装甲車を撃破！', en: 'Armored car destroyed!' }), '#ffd166', 26);
        return;
      }
      s.blood(h.x, h.y - 6, 16, 80); s.splats.push({ x: h.x, y: h.y, r: 6 + Math.random() * 3 });
      if (by && h.k !== 'apc') { // かみ殺された → はぐれゾンビとして起き上がる
        if (s.wands.length < 36) { s.turned++; s.wands.push({ wand: true, x: h.x, y: h.y, d: h.d, hp: h.k === 'civ' ? 34 : 50, max: h.k === 'civ' ? 34 : 50, rise: 1, cop: h.k !== 'civ', solid: h.k === 'sol', v: Math.floor(Math.random() * 4), ph: Math.random() * 6, ang: h.ang + Math.PI, tgt: null, hit: 0, cd: 0, off: h.off });
          E.text(h.x * ZM, h.y * ZM + VT - 46, T({ ja: 'ゾンビに！', en: 'Turned!' }), '#a9e34b', 14); }
        else s.body(h);
      } else s.body(h);
      E.sfx(330, 0.12, 'sawtooth', 0.04, 0.5);
    },
    body: function (h) { this.bodies.push({ x: h.x, y: h.y, dv: h.k === 'civ' ? 3 + (h.v || 0) : 6, rot: Math.random() * 6.283, pool: 0, age: 0 }); if (this.bodies.length > 40) this.bodies.shift(); },
    killU: function (u, E) {
      var s = this; if (u.gone) return;
      if (u.ti === 3 && !u.burst) return s.burst(u, E);
      s.blood(u.x, u.y - 8, 16, 80); s.splats.push({ x: u.x, y: u.y, r: 7 });
      s.bodies.push({ x: u.x, y: u.y, dv: u.ti === 1 ? 7 : u.v % 3, rot: Math.random() * 6.283, pool: 0, age: 0 });
      E.text(u.hx * ZM, u.hy * ZM + VT - 30, T({ ja: 'やられた…', en: 'Down…' }), '#adb5bd', 14); E.sfx(140, 0.3, 'sawtooth', 0.05, 0.5);
      s.removeUnit(u);
    },
    killW: function (w, E) { if (w.gone) return; w.gone = true; if (w.tgt && w.tgt.held === w) w.tgt.held = null; this.blood(w.x, w.y - 6, 10, 70); this.splats.push({ x: w.x, y: w.y, r: 5 }); this.bodies.push({ x: w.x, y: w.y, dv: w.cop ? 6 : w.v % 3, rot: Math.random() * 6.283, pool: 0, age: 0 }); },
    burst: function (u, E) { // ブローターの破裂：まわりの民間人はゾンビ化、それ以外も大ダメージ
      var s = this, rad = u.t.rad * LV.range[u.lv - 1], dmg = u.t.dmg * LV.dmg[u.lv - 1]; u.burst = true;
      s.gas.push({ x: u.x, y: u.y, t: 0, r: rad }); E.boom(0.3); E.shake(7); E.sfx(90, 0.5, 'sawtooth', 0.06, 0.5);
      E.burst(u.x * ZM, u.y * ZM + VT - 10, '#a9c94a', 34, 280, 4, 0.4); s.blood(u.x, u.y - 8, 24, 120); s.splats.push({ x: u.x, y: u.y, r: 12, acid: true });
      s.hums.slice().forEach(function (h) { var d = Math.hypot(h.x - u.x, h.y - u.y); if (d > rad) return; if (h.k === 'civ') s.killH(h, u, E); else s.hurt(h, h.k === 'apc' ? dmg * 1.3 : dmg * (1 - d / rad * 0.4), u, E); });
      E.text(u.x * ZM, u.y * ZM + VT - 40, T({ ja: 'ドカン！', en: 'BURST!' }), '#c0eb75', 20);
      s.removeUnit(u);
    },
    splash: function (g, E) {
      var s = this, u = g.u, dmg = g.dmg;
      s.hums.slice().forEach(function (h) { var d = Math.hypot(h.x - g.tx, h.y - g.ty); if (d < 18) { s.hurt(h, h.k === 'apc' ? dmg * 0.6 : dmg, null, E); h.slow = Math.max(h.slow, 0.45); } });
      s.acid.push({ x: g.tx, y: g.ty, r: 15, t: 2.6, dps: 3 * (g.lv || 1) });
      for (var i = 0; i < 6; i++) s.parts.push({ x: g.tx, y: g.ty, vx: E.rnd(-60, 60), vy: E.rnd(-60, 60), life: E.rnd(0.2, 0.4), sz: 2, c: '#b5e655' });
      E.sfx(260, 0.08, 'triangle', 0.03, 0.5);
    },
    updU: function (u, dt, E) {
      var s = this, t = u.t, rng = t.range * LV.range[u.lv - 1], m = LV.dmg[u.lv - 1];
      u.hit -= dt; u.calm += dt; if (u.rise > 0) { u.rise -= dt; return; }
      if (u.calm > 2.5 && u.hp < u.max) u.hp = Math.min(u.max, u.hp + 5 * dt);
      if (u.tgt && (u.tgt.gone || u.tgt.dead)) u.tgt = null;
      var inR = function (h) { return Math.hypot(h.x - u.hx, h.y - u.hy) < rng; };
      var pickT = function (filter) { var best = null, bd = -1; s.hums.forEach(function (h) { if (h.dead || !inR(h) || (filter && !filter(h))) return; var sc = h.d + (h.held ? -200 : 0); if (sc > bd) { bd = sc; best = h; } }); return best; };
      var goHome = function (sp) { var d = Math.hypot(u.hx - u.x, u.hy - u.y); if (d > 1) { var k = Math.min(1, sp * dt / d); u.x += (u.hx - u.x) * k; u.y += (u.hy - u.y) * k; u.ang = Math.atan2(u.hy - u.y, u.hx - u.x); u.ph += sp * dt * 0.25; } else if (!u.tgt) { u.ph += dt * 1.2; } };
      if (u.ti === 0) { // ふつう：近づいてつかみ、かみつく（つかんでいる間、その人間は止まる）
        if (u.tgt && Math.hypot(u.tgt.x - u.hx, u.tgt.y - u.hy) > rng + 16) { if (u.tgt.held === u) u.tgt.held = null; u.tgt = null; }
        if (!u.tgt) u.tgt = pickT(function (h) { return !h.held || h.held === u; });
        if (u.tgt) {
          var h = u.tgt, d = Math.hypot(h.x - u.x, h.y - u.y); u.ang = Math.atan2(h.y - u.y, h.x - u.x);
          if (d > 8) { var k = Math.min(1, t.sp * dt / d); u.x += (h.x - u.x) * k; u.y += (h.y - u.y) * k; u.ph += t.sp * dt * 0.25; }
          else { if (h.k !== 'apc' && !h.held) h.held = u; u.ph += dt * 6; if (Math.random() < dt * 6) s.blood(h.x, h.y - 10, 2, 40); s.hurt(h, t.dps * m * dt * (h.k === 'apc' ? 0.5 : 1), u, E); if (Math.random() < dt * 1.5) E.sfx(180 + Math.random() * 60, 0.08, 'sawtooth', 0.025, 0.6); }
        } else goHome(40);
      } else if (u.ti === 1) { // ハウンド：飛びかかってかみ、すぐ次へ（つかまない）
        u.cd -= dt;
        if (u.tgt && Math.hypot(u.tgt.x - u.hx, u.tgt.y - u.hy) > rng + 14) u.tgt = null;
        if (!u.tgt) u.tgt = pickT();
        if (u.tgt) {
          var h2 = u.tgt, d2 = Math.hypot(h2.x - u.x, h2.y - u.y); u.ang = Math.atan2(h2.y - u.y, h2.x - u.x);
          if (d2 > 8) { var k2 = Math.min(1, t.sp * dt / d2); u.x += (h2.x - u.x) * k2; u.y += (h2.y - u.y) * k2; u.ph += t.sp * dt * 0.12; }
          else { h2.slow = Math.max(h2.slow, 0.35); if (u.cd <= 0) { u.cd = t.rate; s.hurt(h2, t.dmg * m * (h2.k === 'apc' ? 0.5 : 1), u, E); s.blood(h2.x, h2.y - 8, 4, 60); E.sfx(320, 0.06, 'square', 0.025, 0.5); } u.ph += dt * 8; }
        } else goHome(90);
      } else if (u.ti === 2) { // スピッター：酸の玉。当たった所に水たまりができて足が遅くなる
        u.cd -= dt; goHome(30);
        var h3 = pickT();
        if (h3) { u.ang = Math.atan2(h3.y - u.y, h3.x - u.x); if (u.cd <= 0) { u.cd = t.rate; var lead = (h3.held || h3.block) ? 0 : h3.sp * 0.5, pp = pathAt(h3.d + lead); s.globs.push({ x: u.x, y: u.y - 14, tx: h3.held ? h3.x : pp.x + (h3.x - pathAt(h3.d).x), ty: h3.held ? h3.y : pp.y + (h3.y - pathAt(h3.d).y), t: 0, dur: 0.5, dmg: t.dmg * m, lv: u.lv, u: u }); u.spitT = 0.25; E.sfx(420, 0.1, 'triangle', 0.03, 0.4); } }
        if (u.spitT > 0) u.spitT -= dt;
      } else if (u.ti === 3) { // ブローター：近くに来たら歩いていって破裂
        var h4 = u.tgt || pickT(); u.tgt = h4;
        if (h4) { var d4 = Math.hypot(h4.x - u.x, h4.y - u.y); u.ang = Math.atan2(h4.y - u.y, h4.x - u.x); u.fuse = (u.fuse || 0) + dt; if (d4 > 10 && u.fuse < 1.6) { var k4 = Math.min(1, t.sp * dt / d4); u.x += (h4.x - u.x) * k4; u.y += (h4.y - u.y) * k4; u.ph += t.sp * dt * 0.25; } else s.burst(u, E); }
        else { u.fuse = 0; goHome(30); }
      } else { // ブルート：道の上で通せんぼ。前で止まった人間をなぎはらう
        u.cd -= dt; u.ang = -Math.PI / 2 + Math.PI; // 道の下（人間が来る方）を向く
        var ph = pathAt(u.pd - 10); u.ang = Math.atan2(ph.y - u.y, ph.x - u.x);
        var hitList = s.hums.filter(function (h) { return !h.dead && (h.block === u || Math.hypot(h.x - u.x, h.y - u.y) < 24); });
        if (hitList.length) { u.ph += dt * 5; if (u.cd <= 0) { u.cd = t.rate; hitList.slice(0, 3).forEach(function (h) { s.hurt(h, t.dmg * m * (h.k === 'apc' ? 0.6 : 1), u, E); s.blood(h.x, h.y - 8, 6, 90); }); E.shake(3); E.sfx(100, 0.15, 'square', 0.05, 0.5); s.swingT = 0.2; u.swing = 0.25; } }
        else u.ph += dt * 1.2;
        if (u.swing > 0) u.swing -= dt;
      }
    },
    updW: function (w, dt, E) { // はぐれゾンビ：道を逆にたどり、出会った人間をつかんでかむ
      var s = this; w.hit -= dt;
      if (w.rise > 0) { w.rise -= dt; return; }
      if (w.tgt && (w.tgt.dead || w.tgt.gone)) w.tgt = null;
      if (!w.tgt) { var bd = 30; s.hums.forEach(function (h) { if (h.dead || h.k === 'apc' || (h.held && h.held !== w)) return; var d = Math.hypot(h.x - w.x, h.y - w.y); if (d < bd) { bd = d; w.tgt = h; } }); }
      if (w.tgt) {
        var h = w.tgt, d = Math.hypot(h.x - w.x, h.y - w.y); w.ang = Math.atan2(h.y - w.y, h.x - w.x);
        if (d > 7) { var k = Math.min(1, 34 * dt / d); w.x += (h.x - w.x) * k; w.y += (h.y - w.y) * k; w.ph += 34 * dt * 0.25; if (d > 50) w.tgt = null; }
        else { if (!h.held) h.held = w; w.ph += dt * 6; s.hurt(h, 9 * dt, w, E); if (Math.random() < dt * 5) s.blood(h.x, h.y - 10, 2, 40); }
        w.d = nearestD(w.x, w.y);
      } else {
        w.d -= 20 * dt; w.ph += 20 * dt * 0.25;
        var p = pathAt(w.d), nx = -Math.sin(p.ang), ny = Math.cos(p.ang), tx = p.x + nx * w.off, ty = p.y + ny * w.off;
        w.ang = Math.atan2(ty - w.y, tx - w.x); w.x += (tx - w.x) * Math.min(1, dt * 5); w.y += (ty - w.y) * Math.min(1, dt * 5);
        if (w.d <= 0) w.gone = true;
      }
    },
    blood: function (x, y, n, sp) { for (var i = 0; i < n; i++) { var a = Math.random() * 6.283, v = E.rnd(15, sp || 70); this.parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: E.rnd(0.3, 0.7), sz: E.rnd(1.3, 2.8), c: Math.random() < 0.5 ? '#6e0000' : '#9c0f17', drop: 1 }); } },
    debris: function (x, y, n, col) { for (var i = 0; i < n; i++) { var a = Math.random() * 6.283, v = E.rnd(20, 120); this.parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: E.rnd(0.4, 0.8), sz: E.rnd(2, 4), c: col }); } },
    dirt: function (x, y, n) { this.debris(x, y, n, '#6b5236'); },

    // ---------- 絵 ----------
    row: function (a) { var r = Math.round(Math.atan2(Math.cos(a), Math.sin(a)) / (Math.PI / 4)); return ((r % 8) + 8) % 8; },
    blit: function (c, im, col, r, dx, dy, d) {
      if (r <= 4) { c.drawImage(im, col * CELL, r * CELL, CELL, CELL, dx, dy, d, d); return; }
      c.save(); c.translate(dx + d, dy); c.scale(-1, 1); c.drawImage(im, col * CELL, (8 - r) * CELL, CELL, CELL, 0, 0, d, d); c.restore();
    },
    spr: function (c, name, kind, x, y, ang, col, k) { var im = SPR[name]; if (!im || !im.complete || !im.naturalWidth) return; var sd = SD[kind], d = sd[0] * (k || 1) * SK; this.blit(c, im, col, this.row(ang), x - d / 2, y - d * sd[1], d); },
    icon: function (c, name, x, y, size, col, ang) { var im = SPR[name]; if (!im || !im.naturalWidth) return; this.blit(c, im, col || 0, this.row(ang === undefined ? Math.PI / 2 : ang), x - size / 2, y - size * 0.6, size); },
    shadow: function (c, x, y, rx) { rx *= SK; c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(x + 1.5, y + 1, rx, rx * 0.45, 0, 0, 6.283); c.fill(); },
    frame: function (ph) { return Math.floor(((ph / 6.283 * 8) % 8 + 8) % 8); },
    // 地面は始めに細かく描いた1枚の絵にしておく（血しぶきは焼き付ける）
    paintGround: function (g) {
      var R = Math.random, i, x, y;
      // 草地（枯れかけた芝）
      g.fillStyle = '#4d5a37'; g.fillRect(0, -10, VW, VWH + 20);
      for (i = 0; i < 9000; i++) { var v = R(); g.fillStyle = v < 0.4 ? 'rgba(30,40,20,' + (0.15 + R() * 0.25) + ')' : v < 0.75 ? 'rgba(120,140,70,' + (0.12 + R() * 0.2) + ')' : 'rgba(150,130,80,' + (0.1 + R() * 0.2) + ')'; g.fillRect(R() * VW, R() * VWH, 0.4 + R() * 0.6, 0.8 + R() * 1.6); }
      for (i = 0; i < 18; i++) { x = R() * VW; y = R() * VWH; var rg = g.createRadialGradient(x, y, 1, x, y, 10 + R() * 18); rg.addColorStop(0, 'rgba(110,90,55,.35)'); rg.addColorStop(1, 'rgba(110,90,55,0)'); g.fillStyle = rg; g.fillRect(x - 30, y - 30, 60, 60); }
      // 道：歩道のふち → アスファルト → センターライン
      var line = function (w, col, dash) { g.strokeStyle = col; g.lineWidth = w; g.lineJoin = 'round'; g.lineCap = 'butt'; if (dash) g.setLineDash(dash); g.beginPath(); PATH.forEach(function (p, i) { g[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); g.stroke(); g.setLineDash([]); };
      line(40, 'rgba(0,0,0,.28)'); line(38, '#8f8f8a'); line(34, '#5d6066'); line(31, '#4f5258');
      g.save(); g.beginPath(); g.strokeStyle = '#000'; g.lineWidth = 31; PATH.forEach(function (p, i) { g[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); g.lineJoin = 'round';
      // アスファルトの粒とひび（道の形で切り抜く）
      var cv2 = document.createElement('canvas'); cv2.width = Math.ceil(VW * 3); cv2.height = Math.ceil(VWH * 3); var m = cv2.getContext('2d'); m.scale(3, 3);
      m.strokeStyle = '#fff'; m.lineWidth = 31; m.lineJoin = 'round'; m.beginPath(); PATH.forEach(function (p, i) { m[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); m.stroke(); m.globalCompositeOperation = 'source-in';
      for (i = 0; i < 6000; i++) { m.fillStyle = R() < 0.55 ? 'rgba(0,0,0,' + (0.1 + R() * 0.2) + ')' : 'rgba(210,215,225,' + (0.05 + R() * 0.1) + ')'; m.fillRect(R() * VW, R() * VWH, 0.35 + R() * 0.5, 0.35 + R() * 0.5); }
      m.strokeStyle = 'rgba(0,0,0,.4)'; m.lineWidth = 0.7; for (i = 0; i < 14; i++) { m.beginPath(); x = R() * VW; y = R() * VWH; m.moveTo(x, y); for (var q = 0; q < 6; q++) { x += R() * 8 - 4; y += R() * 8 - 4; m.lineTo(x, y); } m.stroke(); }
      for (i = 0; i < 5; i++) { x = R() * VW; y = R() * VWH; m.fillStyle = 'rgba(20,20,22,.25)'; m.fillRect(x, y, 10 + R() * 20, 6 + R() * 14); }
      g.restore(); g.drawImage(cv2, 0, 0, VW, VWH);
      line(1.3, 'rgba(230,200,90,.55)', [7, 7]);
      // 道のはしの縁石の線
      // 墓穴の土
      SPOTS.forEach(function (p) { var gg = g.createRadialGradient(p[0], p[1] + 1, 2, p[0], p[1] + 1, 15); gg.addColorStop(0, '#2a1f14'); gg.addColorStop(0.6, '#4a3825'); gg.addColorStop(1, 'rgba(90,70,45,0)'); g.fillStyle = gg; g.beginPath(); g.ellipse(p[0], p[1] + 1, 15, 10, 0, 0, 6.283); g.fill(); for (var k = 0; k < 10; k++) { g.fillStyle = 'rgba(120,95,60,.7)'; g.fillRect(p[0] + (R() - 0.5) * 26, p[1] + (R() - 0.5) * 16, 1.2, 1.2); } g.fillStyle = '#6d6a63'; g.fillRect(p[0] - 3, p[1] - 15, 6, 8); g.fillStyle = '#8a877f'; g.fillRect(p[0] - 3, p[1] - 15, 6, 2); });
      // 巣（上の廃病院）
      var bg = g.createLinearGradient(0, 0, 0, 30); bg.addColorStop(0, '#6b6f73'); bg.addColorStop(1, '#3d4044'); g.fillStyle = bg; g.fillRect(0, -10, VW, 40);
      g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(0, 26, VW, 4);
      for (x = 8; x < VW - 8; x += 20) { if (Math.abs(x + 5 - 150) < 24) continue; g.fillStyle = R() < 0.4 ? '#1c1d1f' : 'rgba(150,170,180,.35)'; g.fillRect(x, 4, 10, 10); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(x + 4.5, 4, 1, 10); if (R() < 0.3) { g.fillStyle = 'rgba(110,0,0,.6)'; g.fillRect(x + R() * 8, 14, 2, 6 + R() * 8); } }
      g.fillStyle = '#121212'; g.fillRect(134, 6, 32, 26); g.fillStyle = 'rgba(120,0,0,.5)'; g.fillRect(140, 20, 6, 12); g.fillRect(156, 14, 3, 18);
      // ひっくり返った車・家・植えこみ（墓穴と道をよける）
      for (i = 0; i < 26; i++) { x = R() * VW; y = 40 + R() * (VWH - 40); var ok = true; SPOTS.concat(ROAD).forEach(function (p) { if (Math.hypot(p[0] - x, p[1] - y) < 20) ok = false; }); if (Math.abs(nearestD(x, y) - 0) >= 0) { var dd = 1e9; segs.forEach(function (s2) { var dx = s2.x2 - s2.x1, dy = s2.y2 - s2.y1, k = Math.max(0, Math.min(1, ((x - s2.x1) * dx + (y - s2.y1) * dy) / (s2.len * s2.len))); dd = Math.min(dd, Math.hypot(x - s2.x1 - dx * k, y - s2.y1 - dy * k)); }); if (dd < 24) ok = false; } if (!ok) continue; g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(x + 2, y + 2, 7, 4, 0, 0, 6.283); g.fill(); g.fillStyle = R() < 0.5 ? '#3c4a2a' : '#56602f'; g.beginPath(); g.arc(x, y, 5 + R() * 3, 0, 6.283); g.arc(x + 4, y + 1, 4 + R() * 2, 0, 6.283); g.fill(); g.fillStyle = 'rgba(160,190,100,.25)'; g.beginPath(); g.arc(x - 1, y - 2, 2.5, 0, 6.283); g.fill(); }
      for (i = 0; i < 40; i++) { x = R() * VW; y = 30 + R() * (VWH - 30); g.fillStyle = ['rgba(120,80,40,.5)', 'rgba(150,110,50,.45)', 'rgba(90,60,35,.5)'][i % 3]; g.save(); g.translate(x, y); g.rotate(R() * 6.283); g.beginPath(); g.ellipse(0, 0, 1.4, 0.7, 0, 0, 6.283); g.fill(); g.restore(); }
    },
    stamp: function (c, p) {
      var R = Math.random, i;
      if (p.casing) { c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.fillStyle = '#8a6a14'; c.fillRect(-1, -0.45, 2, 0.9); c.restore(); return; }
      if (p.scorch) { var sg = c.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.r); sg.addColorStop(0, 'rgba(10,8,6,.85)'); sg.addColorStop(1, 'rgba(10,8,6,0)'); c.fillStyle = sg; c.beginPath(); c.ellipse(p.x, p.y, p.r, p.r * 0.7, 0, 0, 6.283); c.fill(); return; }
      if (p.drop) { c.fillStyle = 'rgba(90,0,0,.6)'; c.beginPath(); c.arc(p.x, p.y, p.r * 0.6, 0, 6.283); c.fill(); return; }
      var col = p.acid ? '80,110,20' : '95,4,6';
      for (i = 0; i < 4; i++) { var bx = p.x + (R() - 0.5) * p.r * 0.8, by = p.y + (R() - 0.5) * p.r * 0.5, br = p.r * (0.45 + R() * 0.45); var g = c.createRadialGradient(bx, by, 0, bx, by, br); g.addColorStop(0, 'rgba(' + (p.acid ? '60,80,10' : '55,0,2') + ',.75)'); g.addColorStop(0.7, 'rgba(' + col + ',.55)'); g.addColorStop(1, 'rgba(' + col + ',0)'); c.fillStyle = g; c.beginPath(); c.ellipse(bx, by, br, br * 0.7, i, 0, 6.283); c.fill(); }
      for (i = 0; i < 7; i++) { var a = R() * 6.283, d = p.r * (1 + R() * 0.9), sz = 0.35 + R() * 0.6; c.fillStyle = 'rgba(' + col + ',.8)'; c.beginPath(); c.arc(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d * 0.75, sz, 0, 6.283); c.fill(); }
    },
    drawGround: function (c) {
      var s = this, GK = 3;
      if (!s.gcv) { var cv = document.createElement('canvas'); cv.width = Math.ceil(VW * GK); cv.height = Math.ceil(VWH * GK); var g = cv.getContext('2d'); g.scale(GK, GK); s.paintGround(g); s.gcv = cv; s.gctx = g; }
      if (s.splats.length) { s.splats.forEach(function (p) { s.stamp(s.gctx, p); }); s.splats.length = 0; }
      c.drawImage(s.gcv, 0, 0, VW, VWH);
    },
    drawUnit: function (c, u, E) {
      var kind = ZSPR[u.ti], name = u.ti === 0 ? 'walk' + u.v : kind, k = 1 + (u.lv - 1) * 0.07;
      this.shadow(c, u.x, u.y, (u.ti === 4 ? 12 : u.ti === 3 ? 10 : 7) * k);
      if (u.rise > 0) { c.save(); c.beginPath(); c.rect(u.x - 30, u.y - 80, 60, 80); c.clip(); c.translate(0, u.rise / 0.6 * 30); }
      if (u.hit > 0) c.filter = 'brightness(2.2)';
      var jit = u.ti === 4 && u.swing > 0 ? Math.sin(u.swing * 60) * 1.5 : 0;
      this.spr(c, name, kind, u.x + jit, u.y, u.ang, this.frame(u.ph), k);
      if (u.hit > 0) c.filter = 'none';
      if (u.rise > 0) c.restore();
      if (u.ti === 2 && u.spitT > 0) { c.fillStyle = 'rgba(169,227,75,.7)'; c.beginPath(); c.arc(u.x + Math.cos(u.ang) * 6, u.y - 16, 4, 0, 6.283); c.fill(); }
      if (u.ti === 3) { var sw = u.fuse > 0 ? 0.5 + 0.5 * Math.sin(E.t * 30) : 0; if (sw) { c.fillStyle = 'rgba(200,240,90,' + (0.35 * sw) + ')'; c.beginPath(); c.arc(u.x, u.y - 16, 14, 0, 6.283); c.fill(); } }
    },
    drawH: function (c, h, E) {
      if (h.k === 'apc') return this.drawApc(c, h, E);
      this.shadow(c, h.x, h.y, 7);
      if (h.hit > 0) c.filter = 'brightness(1.8)';
      if (h.k === 'civ') { var f = this.frame(h.ph), col = h.held ? 16 + (Math.floor(E.t * 4) % 2) : h.run ? 8 + f : f; this.spr(c, 'civ' + h.v, 'civ', h.x + (h.held ? E.rnd(-0.6, 0.6) : 0), h.y + Math.abs(Math.sin(h.ph * 2)) * 0, h.ang, col); }
      else { if (h.held) c.filter = 'sepia(1) saturate(4) hue-rotate(-30deg)'; var bob = h.held ? 0 : Math.abs(Math.sin(h.ph * 1.6)) * 1.1; this.spr(c, troopSpr(h.k), 'cop', h.x + (h.held ? E.rnd(-0.6, 0.6) : 0), h.y - bob, h.ang, h.rl > 0 ? 1 : 0); }
      c.filter = 'none';
      if (h.flash > 0) { c.fillStyle = '#ffe27a'; c.beginPath(); c.arc(h.x + Math.cos(h.aim) * 16, h.y - 19 + Math.sin(h.aim) * 11, 3.5, 0, 6.283); c.fill(); }
    },
    drawW: function (c, w, E) {
      var name = w.cop ? 'zcop' : 'walk' + w.v;
      this.shadow(c, w.x, w.y, 7);
      if (w.rise > 0) c.globalAlpha = 1 - w.rise * 0.7;
      if (w.hit > 0) c.filter = 'brightness(2.2)';
      this.spr(c, name, 'walk', w.x, w.y, w.ang, this.frame(w.ph), 0.92);
      c.filter = 'none'; c.globalAlpha = 1;
    },
    drawApc: function (c, a, E) {
      var jx = a.hit > 0 ? E.rnd(-1.2, 1.2) : 0, W2 = 46, H2 = 26;
      c.save(); c.translate(a.x + jx, a.y - 4); c.rotate(a.ang);
      c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(-W2 / 2 + 4, -H2 / 2 + 5, W2, H2);
      c.fillStyle = '#1b1b1b'; for (var i = -1; i <= 1; i++) { c.fillRect(i * 16 - 6, -H2 / 2 - 3, 12, 6); c.fillRect(i * 16 - 6, H2 / 2 - 3, 12, 6); }
      var g = c.createLinearGradient(0, -H2 / 2, 0, H2 / 2); g.addColorStop(0, '#6d7f52'); g.addColorStop(1, '#3a4630');
      c.fillStyle = g; c.beginPath(); if (c.roundRect) c.roundRect(-W2 / 2, -H2 / 2, W2, H2, 5); else c.rect(-W2 / 2, -H2 / 2, W2, H2); c.fill();
      c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 1; c.strokeRect(-W2 / 2 + 5, -H2 / 2 + 5, W2 - 10, H2 - 10);
      c.fillStyle = 'rgba(180,210,230,.5)'; c.fillRect(W2 / 2 - 6, -H2 / 2 + 5, 3, H2 - 10);
      c.restore();
      c.save(); c.translate(a.x + jx, a.y - 6); c.rotate(a.aim); c.fillStyle = '#2b3420'; c.beginPath(); c.arc(0, 0, 8, 0, 6.283); c.fill(); c.fillStyle = '#111'; c.fillRect(5, -1.5, 18, 3);
      if (a.flash > 0) { c.fillStyle = '#ffe27a'; c.beginPath(); c.arc(25, 0, 4, 0, 6.283); c.fill(); }
      c.restore();
    },
    drawBody: function (c, b) {
      c.fillStyle = 'rgba(95,0,0,.5)'; c.beginPath(); c.ellipse(b.x + 2, b.y + 2, 5 + b.pool * 8, 3 + b.pool * 5, b.rot, 0, 6.283); c.fill();
      var im = SPR.dead; if (!im.naturalWidth) return; c.save(); c.globalAlpha = Math.min(1, (25 - b.age) / 3); c.translate(b.x, b.y); c.rotate(b.rot); c.drawImage(im, (b.dv || 0) * CELL, 0, CELL, CELL, -22, -22, 44, 44); c.restore();
    },
    draw: function (c, E) {
      var s = this; if (!s.units) return;
      c.fillStyle = '#16181b'; c.fillRect(0, 0, 420, 720);
      c.save(); c.beginPath(); c.rect(0, VT, 420, VH); c.clip(); c.translate(0, VT); c.scale(ZM, ZM);
      s.drawGround(c);
      E.outlined(c, T({ ja: 'ゾンビの巣', en: 'ZOMBIE NEST' }), 150, 3.5, 7, '#c0eb75');
      // 置ける場所（選んでいるとき）
      if (s.sel >= 0) {
        var pulse = 0.5 + 0.5 * Math.sin(E.t * 6), can = s.meat >= ZT[s.sel].cost;
        s.spots.forEach(function (o) { if (o.u || o.road !== (s.sel === 4)) return; c.strokeStyle = can ? 'rgba(169,227,75,' + (0.5 + 0.5 * pulse) + ')' : 'rgba(200,200,200,.4)'; c.lineWidth = 1.6; c.setLineDash([3, 2]); c.beginPath(); c.arc(o.x, o.y, 13 + pulse * 2, 0, 6.283); c.stroke(); c.setLineDash([]); c.fillStyle = 'rgba(169,227,75,' + (0.12 * pulse) + ')'; c.fill();
          if (can) { var rr = ZT[s.sel].range; c.strokeStyle = 'rgba(169,227,75,.12)'; c.lineWidth = 1; c.beginPath(); c.arc(o.x, o.y, rr, 0, 6.283); c.stroke(); } });
      }
      s.acid.forEach(function (a) { c.fillStyle = 'rgba(150,210,60,' + Math.min(0.45, a.t * 0.2) + ')'; c.beginPath(); c.ellipse(a.x, a.y, a.r, a.r * 0.7, 0, 0, 6.283); c.fill(); });
      s.bodies.forEach(function (b) { s.drawBody(c, b); });
      var ents = [];
      s.units.forEach(function (u) { ents.push({ y: u.y, u: u }); });
      s.hums.forEach(function (h) { ents.push({ y: h.y, h: h }); });
      s.wands.forEach(function (w) { ents.push({ y: w.y, w: w }); });
      ents.sort(function (a, b) { return a.y - b.y; });
      ents.forEach(function (e) { if (e.u) s.drawUnit(c, e.u, E); else if (e.h) s.drawH(c, e.h, E); else s.drawW(c, e.w, E); });
      s.globs.forEach(function (g) { var k = g.t / g.dur, x = g.x + (g.tx - g.x) * k, y = g.y + (g.ty - g.y) * k - Math.sin(k * Math.PI) * 22; c.fillStyle = '#b5e655'; c.beginPath(); c.arc(x, y, 2.4, 0, 6.283); c.fill(); });
      s.tracers.forEach(function (t) { c.strokeStyle = 'rgba(255,230,140,' + Math.min(1, t.life * 14) + ')'; c.lineWidth = t.w * 0.7; c.beginPath(); c.moveTo(t.x1, t.y1); c.lineTo(t.x2, t.y2); c.stroke(); });
      s.parts.forEach(function (p) { c.globalAlpha = Math.min(1, p.life * 2.5); c.fillStyle = p.c; c.fillRect(p.x, p.y - 6, p.sz * 0.6, p.sz * 0.6); }); c.globalAlpha = 1;
      s.gas.forEach(function (g) { var k = g.t / 1.4; c.fillStyle = 'rgba(160,200,70,' + (0.45 * (1 - k)) + ')'; c.beginPath(); c.arc(g.x, g.y - 6, g.r * (0.4 + k * 0.7), 0, 6.283); c.fill(); });
      s.smoke.forEach(function (m) { c.fillStyle = 'rgba(70,70,75,' + m.a + ')'; c.beginPath(); c.arc(m.x, m.y - 10, m.r, 0, 6.283); c.fill(); });
      // 体力・リロード・強化の印
      s.units.forEach(function (u) {
        var top = u.y - SD[ZSPR[u.ti]][0] * 0.9 * SK;
        if (u.hp < u.max) { c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(u.x - 8, top, 16, 2); c.fillStyle = '#82c91e'; c.fillRect(u.x - 8, top, 16 * Math.max(0, u.hp / u.max), 2); }
        for (var l = 1; l < u.lv; l++) { c.fillStyle = '#ffd43b'; c.beginPath(); var cx = u.hx - 4 + (l - 1) * 8, cy = u.hy + 8; c.moveTo(cx - 3, cy + 2); c.lineTo(cx, cy - 1); c.lineTo(cx + 3, cy + 2); c.lineTo(cx + 3, cy + 3.5); c.lineTo(cx, cy + 0.5); c.lineTo(cx - 3, cy + 3.5); c.fill(); }
      });
      s.hums.forEach(function (h) {
        var top = h.y - (h.k === 'apc' ? 30 : 37);
        if (h.hp < h.max) { var bw = h.k === 'apc' ? 36 : 14; c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(h.x - bw / 2, top, bw, 2); c.fillStyle = '#ff6b6b'; c.fillRect(h.x - bw / 2, top, bw * Math.max(0, h.hp / h.max), 2); }
        if (h.rl > 0) E.outlined(c, T({ ja: 'リロード', en: 'RELOAD' }), h.x, top - 5, 6, '#ffd43b');
      });
      s.wands.forEach(function (w) { if (w.hp < w.max) { c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(w.x - 6, w.y - 36, 12, 1.6); c.fillStyle = '#82c91e'; c.fillRect(w.x - 6, w.y - 36, 12 * Math.max(0, w.hp / w.max), 1.6); } });
      var ru = s.pop || (s.ring && s.ring.u); if (ru && !ru.gone) { var rr2 = ru.t.range * LV.range[ru.lv - 1]; c.strokeStyle = 'rgba(169,227,75,.6)'; c.lineWidth = 1; c.setLineDash([4, 3]); c.beginPath(); c.arc(ru.hx, ru.hy, ru.ti === 3 ? rr2 : rr2, 0, 6.283); c.stroke(); c.setLineDash([]); c.fillStyle = 'rgba(169,227,75,.06)'; c.fill(); }
      c.restore();
      // 夕方の光（明るめ）
      var lg = c.createLinearGradient(0, VT, 0, BAR); lg.addColorStop(0, 'rgba(255,170,90,.10)'); lg.addColorStop(1, 'rgba(60,40,90,.10)'); c.fillStyle = lg; c.fillRect(0, VT, 420, VH);
      if (s.wave === 0 || (!s.spawning && !s.hums.length && s.wave < WAVES.length && s.breakT > 0)) {
        E.outlined(c, T({ ja: '次の波まで ', en: 'Next wave in ' }) + Math.ceil(s.breakT) + T({ ja: '秒', en: 's' }), 210, BAR - 16, 14, '#fff');
      }
      s.drawPop(c, E);
      s.drawBar(c, E);
    },
    drawPop: function (c, E) {
      var s = this, u = s.pop; if (!u || u.gone) { s.pop = null; return; }
      var b = s.popBtns(), box = b[2], uc = s.upCost(u);
      c.fillStyle = 'rgba(12,14,18,.92)'; c.beginPath(); if (c.roundRect) c.roundRect(box.x - 4, box.y, box.w + 8, box.h + 4, 10); else c.rect(box.x - 4, box.y, box.w + 8, box.h + 4); c.fill(); c.strokeStyle = 'rgba(169,227,75,.6)'; c.lineWidth = 1.5; c.stroke();
      E.outlined(c, T(u.t.n) + ' Lv' + u.lv, box.x + 6, box.y + 13, 13, '#fff', 'left');
      var up = b[0], can = uc && s.meat >= uc;
      c.fillStyle = !uc ? '#2a2e35' : can ? '#2b6a1c' : '#3a3030'; c.beginPath(); if (c.roundRect) c.roundRect(up.x, up.y, up.w, up.h, 8); else c.rect(up.x, up.y, up.w, up.h); c.fill();
      if (uc) { E.outlined(c, T({ ja: '強化', en: 'Upgrade' }), up.x + up.w / 2, up.y + 13, 13, can ? '#fff' : '#aaa'); s.meatIcon(c, up.x + up.w / 2 - 12, up.y + 31, 0.8); E.outlined(c, uc + '', up.x + up.w / 2 + 4, up.y + 31, 13, '#ffa8a8', 'left'); }
      else E.outlined(c, T({ ja: '最大', en: 'MAX' }), up.x + up.w / 2, up.y + up.h / 2, 14, '#ffd43b');
      var sl = b[1]; c.fillStyle = '#4a2a20'; c.beginPath(); if (c.roundRect) c.roundRect(sl.x, sl.y, sl.w, sl.h, 8); else c.rect(sl.x, sl.y, sl.w, sl.h); c.fill();
      E.outlined(c, T({ ja: '回収', en: 'Recall' }), sl.x + sl.w / 2, sl.y + 13, 13, '#fff'); E.outlined(c, '+' + Math.floor(u.spent * 0.6), sl.x + sl.w / 2, sl.y + 31, 13, '#ffa8a8');
    },
    drawBar: function (c, E) {
      var s = this; c.fillStyle = '#0d0f12'; c.fillRect(0, BAR, 420, 80);
      for (var i = 0; i < 6; i++) {
        var x = 3 + i * 69.2, y = BAR + 6, w = 66, h = 68;
        if (i < 5) {
          var t = ZT[i], can = s.meat >= t.cost, on = s.sel === i;
          c.fillStyle = on ? '#2f4a1e' : '#1a1e24'; c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, 9); else c.rect(x, y, w, h); c.fill();
          if (on) { c.strokeStyle = '#a9e34b'; c.lineWidth = 2; c.stroke(); }
          c.globalAlpha = can ? 1 : 0.45;
          s.icon(c, i === 0 ? 'walk0' : ZSPR[i], x + w / 2, y + 36, i === 4 ? 52 : i === 1 ? 46 : 50, Math.floor(E.t * 8 + i) % 8);
          E.outlined(c, T(t.n), x + w / 2, y + 9, 10.5, '#fff');
          s.meatIcon(c, x + w / 2 - 10, y + 50, 0.75); E.outlined(c, t.cost + '', x + w / 2 + 2, y + 50, 13, '#ffa8a8', 'left');
          E.outlined(c, T(t.d), x + w / 2, y + 62, 9, '#ced4da');
          c.globalAlpha = 1;
        } else {
          var waiting = !s.spawning && !s.hums.length && s.wave < WAVES.length, last = s.wave >= WAVES.length;
          c.fillStyle = waiting ? '#5a3a10' : '#1a1e24'; c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, 9); else c.rect(x, y, w, h); c.fill();
          if (waiting) { c.strokeStyle = '#ffd166'; c.lineWidth = 2; c.stroke(); }
          if (waiting) { E.outlined(c, T({ ja: '次の波', en: 'Next' }), x + w / 2, y + 22, 14, '#ffd166'); E.outlined(c, T({ ja: '今すぐ ▶', en: 'Now ▶' }), x + w / 2, y + 42, 12, '#fff'); if (s.wave > 0 && s.breakT >= 2) E.outlined(c, '+' + Math.floor(s.breakT / 2), x + w / 2, y + 58, 11, '#ffa8a8'); }
          else { E.outlined(c, last ? T({ ja: '最後の波', en: 'Final' }) : T({ ja: '波 ', en: 'Wave ' }) + s.wave, x + w / 2, y + 26, 13, '#adb5bd'); E.outlined(c, T({ ja: '襲来中', en: 'incoming' }), x + w / 2, y + 46, 11, '#868e96'); }
        }
      }
    }
  });
})();
