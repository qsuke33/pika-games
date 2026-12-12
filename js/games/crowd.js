/* ぞろぞろゾンビ：夜の街で、ゾンビの群れを旗で動かして人間の避難所を攻め落とす（逆タワーディフェンス）。
   画面をなぞると旗が動き、群れが旗に集まる。旗の近くの人間を襲い、かまれた人間はゾンビになって仲間が増える。
   人間側は銃で撃ち返してくる：弾切れのリロード中がチャンス、土のうの兵士は正面しか撃てない（横・後ろから回り込む）、
   暗い場所のゾンビは撃たれにくい（ブルートは街灯をこわせる）、サーチライトに照らされると狙撃される。
   下のボタンで「肉」を使って援軍（ふつう・ランナー・ブルート・タンク）、または突撃（一定時間 速く・強く）。
   夜明けまでに避難所のドアを壊せばクリア。3ステージ（住宅街・病院・ショッピングモール）。 */
(function () {
  var T = function (o) { return E.T(o); };
  var VT = 100, VH = 540, BAR = 640;  // 見える範囲（画面のy）と下のボタン帯
  var ZT = [
    { n: { ja: 'ふつう', en: 'Walker' }, d: { ja: 'ふつう', en: 'basic' }, hp: 30, sp: 26, dps: 12, bar: 1, cost: 3, r: 8, skin: '#8fa67c', cloth: '#55506a' },
    { n: { ja: 'ランナー', en: 'Runner' }, d: { ja: '速い', en: 'fast' }, hp: 18, sp: 54, dps: 9, bar: 1, cost: 4, r: 7, skin: '#a3b98a', cloth: '#7d3a3a' },
    { n: { ja: 'ブルート', en: 'Brute' }, d: { ja: '壁こわし', en: 'smasher' }, hp: 65, sp: 20, dps: 12, bar: 4, cost: 6, r: 10, skin: '#7a9468', cloth: '#3d4f6b' },
    { n: { ja: 'タンク', en: 'Tank' }, d: { ja: '盾になる', en: 'decoy' }, hp: 150, sp: 14, dps: 14, bar: 2, cost: 8, r: 13, skin: '#6e865d', cloth: '#4a3a2a' }
  ];
  var CHARGE_T = 4, CHARGE_CD = 16;
  var CIVC = ['#d9a441', '#c2566b', '#4f9fb0', '#e6e6e6', '#8a6fc0', '#6fbf73', '#e07a3a', '#b0b8c0'];
  var HAIR = ['#2b1d14', '#6b4a2b', '#d8c070', '#111', '#888'];
  var GUN = {
    cop: { hp: 35, range: 130, dmg: 8, rate: 0.45, mag: 6, reload: 2.2, cloth: '#24324a', helmet: '#151d2b' },
    sol: { hp: 45, range: 150, dmg: 9, rate: 0.4, mag: 8, reload: 2.6, cloth: '#4b5a3a', helmet: '#3a4630' },
    snp: { hp: 40, range: 290, dmg: 45, rate: 3.0, mag: 4, reload: 3.5, cloth: '#3f4a36', helmet: '#2e3626', litOnly: true },
    fire: { hp: 50, range: 80, dmg: 0, rate: 0, mag: 1, reload: 1.6, cloth: '#5a4a2a', helmet: '#333' }
  };
  var rs = 1; function srnd() { rs = (rs * 16807) % 2147483647; return (rs - 1) / 2147483646; }

  // ---- ステージの組み立て ----
  function car(s, cx, cy, w, h, kind, col) { s.obs.push({ x: cx - w / 2, y: cy - h / 2, w: w, h: h, kind: kind || 'car', col: col || E.pick(['#7a2f2f', '#3d5a80', '#6b6b6b', '#c9c9c9', '#2f2f2f']), hp: 0 }); }
  function wall(s, x1, x2, y, kind, hp) { s.obs.push({ x: x1, y: y - 8, w: x2 - x1, h: 16, kind: kind, hp: hp, max: hp }); }
  function nest(s, cx, cy, n) { // 土のうの陣地：前と横に土のう、中に兵士（正面を向く）
    s.obs.push({ x: cx - 44, y: cy - 8, w: 88, h: 16, kind: 'sand', hp: 0 });
    s.obs.push({ x: cx - 52, y: cy - 34, w: 14, h: 34, kind: 'sand', hp: 0 }); s.obs.push({ x: cx + 38, y: cy - 34, w: 14, h: 34, kind: 'sand', hp: 0 });
    for (var i = 0; i < (n || 2); i++) gun(s, 'sol', cx + (i - ((n || 2) - 1) / 2) * 26, cy - 20, Math.PI / 2, 0.6);
  }
  function gun(s, k, x, y, face, arc) { var g = GUN[k], h = { k: k, x: x, y: y, hp: g.hp, max: g.hp, g: g, mag: g.mag, cd: Math.random() * 0.5, rl: 0, ang: Math.PI / 2, face: face, arc: arc || 0, r: 8, flash: 0 }; s.hs.push(h); return h; }
  function civs(s, x, y, n, pal) { for (var i = 0; i < n; i++) s.hs.push({ k: 'civ', x: x + E.rnd(-40, 40), y: y + E.rnd(-30, 30), hp: 20, max: 20, r: 7, vx: 0, vy: 0, wt: 0, ph: Math.random() * 6, trip: 0, cloth: E.pick(pal || CIVC), hair: E.pick(HAIR) }); }
  function tower(s, x, y, base) { var h = gun(s, 'snp', x, y, 0, 0); h.tower = true; h.sl = { a: base, base: base, sw: 0.95, t: Math.random() * 6, lock: null }; }
  var STAGES = [
    { name: { ja: '住宅街', en: 'Suburbs' }, theme: 'town', MH: 1500, dawn: 170, pts: 9, start: [12, 0, 0, 0], x0: 44, x1: 376,
      bld: { ja: '避難所（体育館）', en: 'SHELTER (GYM)' },
      build: function (s) {
        s.door = { x: 160, y: 170, w: 100, h: 16, kind: 'door', hp: 380, max: 380 }; s.obs.push(s.door);
        car(s, 330, 1190, 34, 60); car(s, 92, 780, 34, 60); car(s, 120, 1010, 60, 32, 'police'); car(s, 300, 1000, 60, 32, 'police');
        wall(s, 40, 155, 600, 'bar', 130); wall(s, 155, 265, 600, 'bar', 130); wall(s, 265, 380, 600, 'bar', 130);
        [[52, 1300], [368, 1120], [52, 920], [368, 740], [52, 540], [368, 380], [52, 260]].forEach(function (p) { s.lamps.push({ x: p[0], y: p[1], hp: 30, on: true }); });
        [[150, 1250, 5], [290, 1140, 5], [200, 900, 6], [120, 820, 4], [300, 700, 4], [210, 450, 6], [120, 300, 3], [300, 280, 3]].forEach(function (p) { civs(s, p[0], p[1], p[2]); });
        [[130, 1040], [300, 1030], [120, 565], [210, 560], [300, 565], [140, 250], [280, 250]].forEach(function (p) { gun(s, 'cop', p[0], p[1], 0, 0); });
      } },
    { name: { ja: '病院', en: 'Hospital' }, theme: 'hosp', MH: 1700, dawn: 200, pts: 10, start: [14, 2, 1, 0], x0: 20, x1: 400,
      bld: { ja: '中央病院', en: 'CENTRAL HOSPITAL' },
      build: function (s) {
        s.door = { x: 165, y: 182, w: 90, h: 16, kind: 'door', hp: 550, max: 550 }; s.obs.push(s.door);
        car(s, 90, 1350, 36, 70, 'amb'); car(s, 330, 1290, 36, 70, 'amb'); car(s, 360, 560, 36, 70, 'amb');
        nest(s, 110, 1150); nest(s, 310, 1150); nest(s, 90, 800); nest(s, 330, 800);
        wall(s, 20, 150, 450, 'fence', 200); wall(s, 150, 270, 450, 'fence', 200); wall(s, 270, 400, 450, 'fence', 200);
        gun(s, 'sol', 120, 412, Math.PI / 2, 0.9); gun(s, 'sol', 300, 412, Math.PI / 2, 0.9);
        nest(s, 210, 300, 3);
        tower(s, 210, 620, Math.PI / 2);
        [[36, 1450], [384, 1250], [36, 1000], [384, 950], [36, 650], [384, 640], [36, 300], [384, 300]].forEach(function (p) { s.lamps.push({ x: p[0], y: p[1], hp: 30, on: true }); });
        var pal = ['#e9ecef', '#a5d8ff', '#dee2e6', '#99e9f2', '#ffc9c9'];
        [[200, 1450, 6], [320, 1040, 5], [100, 950, 5], [210, 600, 6], [110, 300, 5], [310, 280, 5]].forEach(function (p) { civs(s, p[0], p[1], p[2], pal); });
      } },
    { name: { ja: 'ショッピングモール', en: 'Shopping Mall' }, theme: 'mall', MH: 1900, dawn: 240, pts: 12, start: [16, 2, 2, 1], x0: 20, x1: 400,
      bld: { ja: 'ショッピングモール', en: 'SHOPPING MALL' },
      build: function (s) {
        s.door = { x: 150, y: 192, w: 120, h: 16, kind: 'shutter', hp: 700, max: 700 }; s.obs.push(s.door);
        [[80, 1600], [150, 1560], [300, 1620], [350, 1450], [90, 1300], [250, 1350], [340, 1150], [120, 1110]].forEach(function (p) { car(s, p[0], p[1], 34, 60); });
        nest(s, 210, 1250, 1);
        var f1 = gun(s, 'fire', 100, 1000, 0, 0), f2 = gun(s, 'fire', 320, 1000, 0, 0); f1.fuel = f2.fuel = 2;
        s.apc = { apc: true, x: 210, y: 860, w: 76, h: 42, x0: 90, x1: 330, dir: 1, hp: 520, max: 520, mag: 30, cd: 0, rl: 0, ang: Math.PI / 2, flash: 0, range: 170, dmg: 6, rate: 0.12 };
        nest(s, 110, 600); nest(s, 310, 600);
        tower(s, 64, 700, Math.PI * 0.4); tower(s, 356, 700, Math.PI * 0.6);
        wall(s, 20, 150, 390, 'mbar', 220); wall(s, 150, 270, 390, 'mbar', 220); wall(s, 270, 400, 390, 'mbar', 220);
        gun(s, 'sol', 140, 350, Math.PI / 2, 0.9); gun(s, 'sol', 280, 350, Math.PI / 2, 0.9); var f3 = gun(s, 'fire', 210, 300, 0, 0); f3.fuel = 2;
        [[40, 1700], [380, 1500], [40, 1300], [380, 1100], [40, 900], [380, 800], [40, 500], [380, 450]].forEach(function (p) { s.lamps.push({ x: p[0], y: p[1], hp: 30, on: true }); });
        [[300, 1700, 5], [110, 1450, 6], [260, 1200, 5], [330, 950, 5], [100, 800, 4], [210, 500, 6], [120, 260, 4], [300, 250, 4]].forEach(function (p) { civs(s, p[0], p[1], p[2]); });
      } }
  ];

  E.run({
    id: 'crowd', emoji: '🧟', STAGES: 3, tapStart: true,
    name: { ja: 'ぞろぞろゾンビ', en: 'Zombie Horde' },
    howto: { ja: '画面をなぞって旗を動かすと、ゾンビの群れが旗に集まります。旗の近くの人間を襲い、かまれた人間はゾンビになって仲間に！<br>人間は銃で撃ち返してきます。弾切れのリロード中をねらい、土のうの兵士は横や後ろから回り込もう。暗い所のゾンビは撃たれにくい。<br>下のボタンで「肉」を使って援軍を呼んだり、突撃したり。夜明けまでに避難所のドアを壊せばクリア！',
             en: 'Drag to move the flag — your zombie horde gathers at it, attacks nearby humans, and every bitten human joins the horde!<br>Humans shoot back. Strike while they reload, and flank sandbagged soldiers from the side or behind. Zombies in the dark are harder to hit.<br>Spend "flesh" on reinforcements or a charge with the buttons below. Break the shelter door before dawn to win!' },
    newItems: function (E) {
      var k = E.stage, self = this, out = [];
      var zi = function (ti) { return function (c, x, y) { self.person(c, x, y + 4, { s: ZT[ti].r / 8, cloth: ZT[ti].cloth, skin: ZT[ti].skin, arms: [0, -1], z: 1 }); }; };
      var gi = function (k2) { return function (c, x, y) { self.person(c, x, y + 4, { s: 1, cloth: GUN[k2].cloth, skin: '#e8c4a0', helmet: GUN[k2].helmet }); c.strokeStyle = '#111'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x, y + 1); c.lineTo(x, y + 13); c.stroke(); }; };
      if (k === 1) out.push(
        { text: T({ ja: '旗をなぞって動かし、人間を襲え', en: 'Drag the flag to lead the horde' }), icon: function (c, x, y) { self.drawFlag(c, x - 4, y + 8); } },
        { text: T({ ja: 'リロード中の警官は撃てない', en: 'Reloading police can\'t shoot' }), icon: gi('cop') },
        { text: T({ ja: '下のボタン：肉で援軍・突撃', en: 'Spend flesh on backup or a charge' }), icon: zi(1) });
      if (k === 2) out.push(
        { text: T({ ja: '土のうの兵士は横と後ろが弱い', en: 'Sandbagged troops: hit their flanks' }), icon: gi('sol') },
        { text: T({ ja: 'サーチライトに照らされると狙撃', en: 'Searchlights call a sniper' }), icon: function (c, x, y) { c.fillStyle = 'rgba(255,245,200,.6)'; c.beginPath(); c.moveTo(x - 8, y - 8); c.lineTo(x - 2, y + 12); c.lineTo(x + 14, y + 12); c.fill(); c.fillStyle = '#ddd'; c.fillRect(x - 12, y - 12, 8, 8); } },
        { text: T({ ja: 'ブルートは街灯をこわせる', en: 'Brutes smash street lamps' }), icon: zi(2) });
      if (k === 3) out.push(
        { text: T({ ja: '火炎兵は正面を焼く。倒すと爆発', en: 'Flamers burn ahead, then explode' }), icon: gi('fire') },
        { text: T({ ja: '装甲車は大群で取りついてこわせ', en: 'Swarm the armored car' }), icon: function (c, x, y) { c.fillStyle = '#3d4a2e'; c.fillRect(x - 14, y - 8, 28, 16); c.fillStyle = '#222'; c.fillRect(x - 4, y - 4, 8, 8); c.fillRect(x - 1, y, 2, 12); } },
        { text: T({ ja: 'タンクは弾を引きつける', en: 'Tanks draw enemy fire' }), icon: zi(3) });
      return out;
    },
    goalText: function (E) { return T(STAGES[E.stage - 1].name) + T({ ja: '：ドアを破れ！', en: ': break in!' }); },
    progress: function (E) { if (!this.st) return { v: 0, text: '' }; var s = this, left = Math.max(0, s.dawn - s.t), m = Math.floor(left / 60), sec = ('0' + Math.floor(left % 60)).slice(-2); return { v: s.door ? 1 - Math.max(0, s.door.hp) / s.door.max : 0, text: T({ ja: '夜明けまで ' + m + ':' + sec, en: 'Dawn in ' + m + ':' + sec }) }; },
    hudRight: function (c, E, x, y) { var n = this.zs ? this.zs.length : 0; E.outlined(c, n + '', x, y + 4, 20, '#a9e34b', 'right'); c.font = '900 20px system-ui, sans-serif'; var w = c.measureText(n + '').width; this.person(c, x - w - 14, y + 4, { s: 0.75, cloth: '#55506a', skin: '#8fa67c', arms: [0, -1], z: 1 }); },
    init: function () {},
    setupStage: function (E) {
      var s = this, st = STAGES[E.stage - 1]; s.st = st; rs = E.stage * 7919;
      s.MH = st.MH; s.dawn = st.dawn; s.pts = st.pts; s.t = 0; s.obs = []; s.hs = []; s.zs = []; s.lamps = []; s.apc = null; s.parts = []; s.splats = []; s.bodies = []; s.tracers = []; s.fires = [];
      s.charge = 0; s.chargeCd = 0; s.inf = 0; s.saved = 0; s.won = false; s.drag = false; s.sfxT = 0; s.deco = [];
      st.build(s); s.total = s.hs.length;
      s.flag = { x: 210, y: s.MH - 90 }; s.camY = s.MH - VH;
      st.start.forEach(function (n, ti) { for (var i = 0; i < n; i++) s.addZ(ti, 210 + E.rnd(-50, 50), s.MH - E.rnd(30, 80)); });
      s.slots();
      // 背景の飾り（同じステージは毎回同じ並び）
      for (var y = 220; y < s.MH; y += 110) { s.deco.push({ t: 'side', y: y + srnd() * 30, l: srnd(), r: srnd() }); }
      for (var j = 0; j < 26; j++) s.deco.push({ t: 'junk', x: 40 + srnd() * 340, y: 260 + srnd() * (s.MH - 300), k: Math.floor(srnd() * 3), a: srnd() * 6 });
    },
    addZ: function (ti, x, y, from) {
      var t = ZT[ti], z = { ti: ti, t: t, x: x, y: y, hp: t.hp, max: t.hp, r: t.r, bite: null, ph: Math.random() * 6, hit: 0, dx: 0, dy: -1, cloth: from ? from.cloth : t.cloth, rise: 0, ox: 0, oy: 0, helmet: from && from.helmet, gone: false, limb: Math.random() < 0.25 };
      this.zs.push(z); return z;
    },
    slots: function () { // 群れの並び（旗のまわりにうずまき状）
      var zs = this.zs.slice().sort(function (a, b) { return b.t.hp - a.t.hp; });
      zs.forEach(function (z, i) { var r = 11 * Math.sqrt(i), a = i * 2.39996; z.ox = Math.cos(a) * r; z.oy = Math.sin(a) * r * 0.8; });
    },
    sy: function (wy) { return wy - this.camY + VT; },
    onDown: function (x, y, E) {
      var s = this;
      if (y >= BAR) { var i = Math.floor((x - 4) / 83); if (i >= 0 && i < 5) s.button(i, E); return; }
      s.drag = true; s.setFlag(x, y);
    },
    onMove: function (x, y, E) { if (this.drag && E.down && y < BAR) this.setFlag(x, y); },
    onUp: function () { this.drag = false; },
    setFlag: function (x, y) { var s = this; s.flag.x = Math.max(s.st.x0 + 6, Math.min(s.st.x1 - 6, x)); s.flag.y = Math.max(s.door.y + 34, Math.min(s.MH - 20, y - VT + s.camY)); },
    button: function (i, E) {
      var s = this;
      if (i === 4) { if (s.chargeCd <= 0 && s.zs.length) { s.charge = CHARGE_T; s.chargeCd = CHARGE_CD; E.sfx(110, 0.5, 'sawtooth', 0.07, 0.6); E.sfx(80, 0.6, 'sawtooth', 0.06, 0.8, 0.1); E.shake(4); E.text(210, BAR - 40, T({ ja: '突撃！', en: 'CHARGE!' }), '#ff6b6b', 30); } return; }
      var t = ZT[i];
      if (s.pts < t.cost) { E.text(4 + i * 83 + 40, BAR - 12, T({ ja: '肉が足りない', en: 'Need flesh' }), '#adb5bd', 15); return; }
      s.pts -= t.cost; var x = Math.max(s.st.x0 + 10, Math.min(s.st.x1 - 10, s.flag.x + E.rnd(-30, 30))), y = Math.min(s.MH - 10, s.camY + VH + 14);
      s.addZ(i, x, y); s.slots(); E.sfx(180, 0.18, 'sawtooth', 0.05, 0.7);
      E.text(x, s.sy(y) - 30, T({ ja: '援軍！', en: 'Backup!' }), '#a9e34b', 18);
    },
    // ---- 明るさ：街灯・サーチライト・火・パトカーの灯り ----
    lit: function (x, y) {
      var s = this, i;
      for (i = 0; i < s.lamps.length; i++) { var l = s.lamps[i]; if (l.on && (l.x - x) * (l.x - x) + (l.y - y) * (l.y - y) < 95 * 95) return true; }
      for (i = 0; i < s.fires.length; i++) { var f = s.fires[i]; if ((f.x - x) * (f.x - x) + (f.y - y) * (f.y - y) < 80 * 80) return true; }
      for (i = 0; i < s.hs.length; i++) { var h = s.hs[i]; if (h.sl && s.inBeam(h, x, y)) return true; if (h.burnT > 0 && Math.hypot(h.x - x, h.y - y) < 100) return true; }
      return false;
    },
    inBeam: function (h, x, y) { var dx = x - h.x, dy = y - h.y, d = Math.hypot(dx, dy); if (d > 290 || d < 1) return false; var da = Math.atan2(dy, dx) - h.sl.a; while (da > Math.PI) da -= 6.283; while (da < -Math.PI) da += 6.283; return Math.abs(da) < 0.16 + 10 / d; },
    blood: function (x, y, n, sp) { for (var i = 0; i < n; i++) { var a = Math.random() * 6.283, v = E.rnd(15, sp || 70); this.parts.push({ x: x, y: y - 4, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: E.rnd(0.3, 0.7), sz: E.rnd(1.5, 3), c: Math.random() < 0.5 ? '#8a0000' : '#b3121b' }); } },
    debris: function (x, y, n, col) { for (var i = 0; i < n; i++) { var a = Math.random() * 6.283, v = E.rnd(20, 120); this.parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: E.rnd(0.4, 0.8), sz: E.rnd(2, 4), c: col }); } },
    splat: function (x, y, r) { this.splats.push({ x: x, y: y, r: r, rot: Math.random() * 3, n: E.irnd(3, 6) }); if (this.splats.length > 140) this.splats.shift(); },
    body: function (o, zombie) { this.bodies.push({ x: o.x, y: o.y, cloth: o.cloth, skin: zombie ? o.t.skin : '#d8b898', s: o.r / 8, rot: Math.random() * 6.283 }); if (this.bodies.length > 70) this.bodies.shift(); },
    convert: function (h, E) {
      var s = this; if (h.dead) return; h.dead = true; s.inf++;
      var gain = h.k === 'civ' ? 3 : 5; s.pts = Math.min(60, s.pts + gain); E.addScore(h.k === 'civ' ? 100 : 250);
      s.blood(h.x, h.y, 18, 90); s.splat(h.x, h.y, 10);
      var z = s.addZ(h.k === 'civ' ? 0 : 2, h.x, h.y, h); z.rise = 0.9; if (h.k !== 'civ') { z.cloth = h.g.cloth; z.helmet = h.g.helmet; }
      s.slots();
      E.text(h.x, s.sy(h.y) - 22, (h.k === 'civ' ? T({ ja: 'かみついた！', en: 'Bitten!' }) : T({ ja: '兵士がゾンビに！', en: 'Soldier turned!' })) + ' +' + gain, '#ff6b6b', 16);
      E.sfx(140, 0.25, 'sawtooth', 0.06, 0.5); E.sfx(90, 0.3, 'square', 0.04, 0.6, 0.08);
      if (h.k === 'fire') s.explode(h.x, h.y, E);
    },
    explode: function (x, y, E) {
      var s = this; E.boom(0.45); E.shake(12); s.fires.push({ x: x, y: y, t: 6 });
      s.debris(x, y, 30, '#ffa94d'); s.debris(x, y, 20, '#ffe066');
      s.zs.forEach(function (z) { if (Math.hypot(z.x - x, z.y - y) < 75) { z.hp -= 60; z.hit = 0.2; } });
      s.hs.forEach(function (h) { if (!h.dead && !h.tower && Math.hypot(h.x - x, h.y - y) < 75) { h.dead = true; s.body(h); s.blood(h.x, h.y, 10); } });
      E.text(x, s.sy(y) - 30, T({ ja: '燃料タンク爆発！', en: 'Fuel tank blast!' }), '#ffa94d', 18);
    },
    killZ: function (z) { z.gone = true; this.blood(z.x, z.y, 14, 80); this.splat(z.x, z.y, z.r + 2); this.body(z, true); },
    shoot: function (h, z, dmg, E) {
      var s = this, hit = Math.random() < (h.k === 'snp' ? 0.95 : 0.85);
      var tx = z.x + (hit ? 0 : E.rnd(-18, 18)), ty = z.y + (hit ? 0 : E.rnd(-18, 18));
      s.tracers.push({ x1: h.x + Math.cos(h.ang) * 12, y1: h.y + Math.sin(h.ang) * 12, x2: tx, y2: ty, life: h.k === 'snp' ? 0.18 : 0.07, w: h.k === 'snp' ? 2.2 : 1.3 });
      h.flash = 0.06; s.parts.push({ x: h.x, y: h.y, vx: E.rnd(-40, 40), vy: E.rnd(-40, 0), life: 0.4, sz: 1.5, c: '#d4a017' });
      if (s.sfxT <= 0) { s.sfxT = 0.06; E.sfx(h.k === 'snp' ? 300 : E.rnd(800, 1200), h.k === 'snp' ? 0.25 : 0.04, h.k === 'snp' ? 'sawtooth' : 'square', h.k === 'snp' ? 0.06 : 0.02, 0.3); }
      if (hit) { z.hp -= dmg; z.hit = 0.15; s.blood(z.x, z.y, 4, 50); if (z.hp <= 0 && !z.gone) s.killZ(z); }
    },
    update: function (dt, E) {
      var s = this, i, j;
      s.t += dt; s.sfxT -= dt; s.pts = Math.min(60, s.pts + dt * 0.6);
      if (s.charge > 0) s.charge -= dt; if (s.chargeCd > 0) s.chargeCd -= dt;
      if (s.drag && E.down && E.py < BAR) s.setFlag(E.px, E.py);
      // カメラ：群れの中心が画面の下寄りに来るように
      var cy = 0, n = s.zs.length; s.zs.forEach(function (z) { cy += z.y; }); cy = n ? cy / n : s.flag.y;
      var target = Math.max(0, Math.min(s.MH - VH, Math.min(cy, s.flag.y + 120) - VH * 0.62)); s.camY += (target - s.camY) * Math.min(1, dt * 2.5);
      // ゾンビ
      for (i = 0; i < s.zs.length; i++) s.updZ(s.zs[i], dt, E);
      for (i = 0; i < s.zs.length; i++) { var a = s.zs[i]; for (j = i + 1; j < s.zs.length; j++) { var b = s.zs[j], dx = b.x - a.x, dy = b.y - a.y, rr = a.r + b.r - 3, d2 = dx * dx + dy * dy; if (d2 < rr * rr && d2 > 0.01) { var d = Math.sqrt(d2), p = (rr - d) / 2; a.x -= dx / d * p; a.y -= dy / d * p; b.x += dx / d * p; b.y += dy / d * p; } } }
      // 人間
      for (i = 0; i < s.hs.length; i++) if (!s.hs[i].dead) s.updH(s.hs[i], dt, E);
      if (s.apc && s.apc.hp > 0) s.updApc(s.apc, dt, E);
      var before = s.zs.length; s.zs = s.zs.filter(function (z) { return !z.gone; }); if (s.zs.length !== before) s.slots();
      s.hs = s.hs.filter(function (h) { return !h.dead; });
      s.parts.forEach(function (p) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.9; p.vy *= 0.9; }); s.parts = s.parts.filter(function (p) { return p.life > 0; }); if (s.parts.length > 500) s.parts.splice(0, s.parts.length - 500);
      s.tracers.forEach(function (t) { t.life -= dt; }); s.tracers = s.tracers.filter(function (t) { return t.life > 0; });
      s.fires.forEach(function (f) { f.t -= dt; if (Math.random() < dt * 20) s.parts.push({ x: f.x + E.rnd(-12, 12), y: f.y + E.rnd(-6, 6), vx: E.rnd(-8, 8), vy: E.rnd(-40, -20), life: 0.5, sz: E.rnd(2, 4), c: E.pick(['#ff922b', '#ffd43b', '#fa5252']) }); }); s.fires = s.fires.filter(function (f) { return f.t > 0; });
      // 勝ち負け
      if (s.door.hp <= 0 && !s.won) {
        s.won = true; E.boom(0.5); E.shake(16); E.flash('#fff3b0', 0.4); s.debris(s.door.x + s.door.w / 2, s.door.y, 40, '#8a6a44');
        var ratio = s.inf / s.total, r = ratio >= 0.55 ? 3 : ratio >= 0.3 ? 2 : 1;
        E.text(210, 330, T({ ja: '避難所 陥落！', en: 'SHELTER OVERRUN!' }), '#a9e34b', 34);
        return E.stageClear(s.inf * 50 + Math.floor(Math.max(0, s.dawn - s.t)) * 10, r);
      }
      if (s.t >= s.dawn) { E.text(210, 330, T({ ja: '夜が明けた…', en: 'Dawn has come…' }), '#ffa94d', 30); return E.die({ x: 210, y: 400, color: '#ffa94d', soft: true }); }
      if (!s.zs.length && s.pts < 3) { var dy2 = s.sy(s.flag.y); return E.die({ x: s.flag.x, y: Math.max(VT + 40, Math.min(BAR - 40, dy2)), color: '#82c91e', soft: true }); }
    },
    blocked: function (z, py, px) { // 障害物から押し出す。ぶつかった物を返す
      var s = this, hit = null, list = s.obs, k;
      for (k = 0; k <= list.length; k++) {
        var o = k < list.length ? list[k] : (s.apc && s.apc.hp > 0 ? { x: s.apc.x - s.apc.w / 2, y: s.apc.y - s.apc.h / 2, w: s.apc.w, h: s.apc.h, apc: s.apc } : null);
        if (!o || (o.max && o.hp <= 0)) continue;
        var nx = Math.max(o.x, Math.min(o.x + o.w, z.x)), ny = Math.max(o.y, Math.min(o.y + o.h, z.y)), dx = z.x - nx, dy = z.y - ny, d2 = dx * dx + dy * dy;
        if (d2 >= z.r * z.r) continue;
        if (d2 > 0.0001) { var d = Math.sqrt(d2); z.x = nx + dx / d * z.r; z.y = ny + dy / d * z.r; }
        else { // 中に入った：来た方向へ戻す
          if (py <= o.y) z.y = o.y - z.r; else if (py >= o.y + o.h) z.y = o.y + o.h + z.r; else if (px <= o.x) z.x = o.x - z.r; else z.x = o.x + o.w + z.r;
        }
        hit = o.apc ? o.apc : o;
      }
      return hit;
    },
    updZ: function (z, dt, E) {
      var s = this; z.ph += dt * 7; if (z.hit > 0) z.hit -= dt;
      if (z.rise > 0) { z.rise -= dt; return; }
      var ch = s.charge > 0 ? 1.5 : 1;
      if (z.bite) { var h = z.bite; if (h.dead || Math.hypot(z.x - h.x, z.y - h.y) > z.r + h.r + 8) z.bite = null; else { h.hp -= z.t.dps * ch * dt; h.bitten = 0.25; if (Math.random() < dt * 8) s.blood(h.x, h.y, 2, 40); if (h.hp <= 0) s.convert(h, E); return; } }
      // 旗の近くにいる人間だけ襲う
      var fx = s.flag.x + z.ox, fy = s.flag.y + z.oy, tgt = null, bd = s.charge > 0 ? 85 : 60, i;
      for (i = 0; i < s.hs.length; i++) { var hh = s.hs[i]; if (hh.dead) continue; var d = Math.hypot(z.x - hh.x, z.y - hh.y); if (d < bd && Math.hypot(hh.x - s.flag.x, hh.y - s.flag.y) < 130) { bd = d; tgt = hh; } }
      var gx = fx, gy = fy, dr = s.door;
      if (dr.hp > 0 && z.y < dr.y + dr.h + z.r + 14 && z.x > dr.x - 8 && z.x < dr.x + dr.w + 8 && Math.hypot(s.flag.x - dr.x - dr.w / 2, s.flag.y - dr.y) < 120) { dr.hp -= z.t.dps * z.t.bar * ch * dt; dr.hurt = 0.12; if (Math.random() < dt * 3) s.debris(z.x, dr.y + dr.h, 1, dr.kind === 'shutter' ? '#adb5bd' : '#8a6a44'); if (Math.random() < dt * 0.8) E.shake(2); return; }
      if (tgt) { if (bd < z.r + tgt.r + 3) { z.bite = tgt; return; } gx = tgt.x; gy = tgt.y; }
      // ブルートは近くの街灯をこわす
      if (z.ti === 2) for (i = 0; i < s.lamps.length; i++) { var l = s.lamps[i]; if (l.on && Math.hypot(l.x - z.x, l.y - z.y) < z.r + 8) { l.hp -= z.t.dps * dt * 3; if (l.hp <= 0) { l.on = false; s.debris(l.x, l.y, 12, '#e9ecef'); E.sfx(1400, 0.12, 'square', 0.03, 0.3); E.text(l.x, s.sy(l.y) - 20, T({ ja: '街灯をこわした', en: 'Lamp smashed' }), '#ced4da', 14); } } }
      var dx = gx - z.x, dy = gy - z.y, dd = Math.hypot(dx, dy);
      if (dd < 3) return;
      dx /= dd; dy /= dd; z.dx = dx; z.dy = dy;
      var sp = z.t.sp * (z.hit > 0 ? 0.45 : 1) * (s.charge > 0 ? 1.7 : 1) * Math.min(1, dd / 14 + 0.25);
      var px = z.x, py = z.y;
      z.x += (dx * sp + Math.sin(z.ph) * sp * 0.2) * dt; z.y += dy * sp * dt;
      var o = s.blocked(z, py, px);
      if (o && o.max && dd > 20) { // 行く手をふさぐ物は、こわせる物ならたたく
        o.hp -= z.t.dps * z.t.bar * ch * dt; o.hurt = 0.12;
        if (Math.random() < dt * 4) s.debris(z.x, z.y - 4, 1, o.kind === 'fence' ? '#adb5bd' : o.apc ? '#495057' : '#8a6a44');
        if (o.hp <= 0) s.broke(o, E);
      }
      z.x = Math.max(s.st.x0, Math.min(s.st.x1, z.x)); z.y = Math.max(s.door.y + s.door.h + z.r, Math.min(s.MH - 6, z.y));
    },
    broke: function (o, E) {
      var s = this, cx = o.apc ? o.x : o.x + o.w / 2, cy = o.apc ? o.y : o.y;
      if (o.apc) { E.boom(0.6); E.shake(16); s.fires.push({ x: o.x, y: o.y, t: 12 }); s.debris(o.x, o.y, 40, '#ffa94d'); s.obs.push({ x: o.x - o.w / 2, y: o.y - o.h / 2, w: o.w, h: o.h, kind: 'wreck', hp: 0 }); E.text(o.x, s.sy(o.y) - 30, T({ ja: '装甲車を破壊！', en: 'Armored car wrecked!' }), '#ffd43b', 22); E.addScore(1000); return; }
      if (o === s.door) return;
      E.shake(8); E.boom(0.3); s.debris(cx, cy, 24, o.kind === 'fence' ? '#adb5bd' : '#8a6a44');
      E.text(cx, s.sy(cy) - 20, T(o.kind === 'fence' ? { ja: 'フェンス突破！', en: 'Fence down!' } : { ja: 'バリケード突破！', en: 'Barricade down!' }), '#ffd43b', 18); E.addScore(300);
    },
    updH: function (h, dt, E) {
      var s = this; if (h.bitten > 0) h.bitten -= dt; if (h.flash > 0) h.flash -= dt;
      if (h.k === 'civ') return s.updCiv(h, dt, E);
      // サーチライト：見つけたゾンビを追いかける
      if (h.sl) {
        var sl = h.sl; sl.t += dt;
        if (sl.lock && (sl.lock.gone || !s.inBeam(h, sl.lock.x, sl.lock.y) && Math.hypot(sl.lock.x - h.x, sl.lock.y - h.y) > 290)) sl.lock = null;
        if (sl.lock) { var ta = Math.atan2(sl.lock.y - h.y, sl.lock.x - h.x), da = ta - sl.a; while (da > Math.PI) da -= 6.283; while (da < -Math.PI) da += 6.283; sl.a += Math.max(-0.9 * dt, Math.min(0.9 * dt, da)); if (Math.abs(da) > 0.5) sl.lock = null; }
        else { sl.a = sl.base + Math.sin(sl.t * 0.55) * sl.sw; for (var q = 0; q < s.zs.length; q++) if (s.inBeam(h, s.zs[q].x, s.zs[q].y)) { sl.lock = s.zs[q]; break; } }
      }
      if (h.k === 'fire') return s.updFire(h, dt, E);
      if (h.rl > 0) { h.rl -= dt; if (h.rl <= 0) h.mag = h.g.mag; return; }
      h.cd -= dt;
      var best = null, bs = 1e9, i;
      for (i = 0; i < s.zs.length; i++) {
        var z = s.zs[i]; if (z.rise > 0) continue;
        var d = Math.hypot(z.x - h.x, z.y - h.y), lit = s.lit(z.x, z.y), R = h.g.range * (lit ? 1 : 0.7);
        if (h.g.litOnly && !lit) continue;
        if (d > R) continue;
        if (h.arc) { var da2 = Math.atan2(z.y - h.y, z.x - h.x) - h.face; while (da2 > Math.PI) da2 -= 6.283; while (da2 < -Math.PI) da2 += 6.283; if (Math.abs(da2) > h.arc) continue; }
        var sc = d - (z.ti === 3 ? 90 : 0); if (sc < bs) { bs = sc; best = z; }
      }
      if (!best) return;
      var want = Math.atan2(best.y - h.y, best.x - h.x); h.ang = want;
      if (h.cd <= 0) { h.cd = h.g.rate * E.rnd(0.85, 1.15); s.shoot(h, best, h.g.dmg, E); h.mag--; if (h.mag <= 0) h.rl = h.g.reload; }
    },
    updFire: function (h, dt, E) {
      var s = this, best = null, bd = 95, i;
      for (i = 0; i < s.zs.length; i++) { var z = s.zs[i], d = Math.hypot(z.x - h.x, z.y - h.y); if (d < bd && z.rise <= 0) { bd = d; best = z; } }
      if (h.burnT > 0) {
        h.burnT -= dt; if (best) { var w = Math.atan2(best.y - h.y, best.x - h.x), da = w - h.ang; while (da > Math.PI) da -= 6.283; while (da < -Math.PI) da += 6.283; h.ang += Math.max(-2 * dt, Math.min(2 * dt, da)); }
        for (i = 0; i < 3; i++) { var a = h.ang + E.rnd(-0.35, 0.35), v = E.rnd(120, 190); s.parts.push({ x: h.x + Math.cos(h.ang) * 10, y: h.y + Math.sin(h.ang) * 10 - 3, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.45, sz: E.rnd(3, 6), c: E.pick(['#ff922b', '#ffd43b', '#fa5252', '#fff3bf']), fire: 1 }); }
        s.zs.forEach(function (z) { var d2 = Math.hypot(z.x - h.x, z.y - h.y); if (d2 > 82) return; var dd = Math.atan2(z.y - h.y, z.x - h.x) - h.ang; while (dd > Math.PI) dd -= 6.283; while (dd < -Math.PI) dd += 6.283; if (Math.abs(dd) < 0.4) { z.hp -= 22 * dt; z.hit = 0.1; z.burn = 0.3; if (z.hp <= 0 && !z.gone) s.killZ(z); } });
        if (s.sfxT <= 0) { s.sfxT = 0.12; E.sfx(E.rnd(80, 140), 0.12, 'sawtooth', 0.025, 1.2); }
        if (h.burnT <= 0) h.rl = h.g.reload;
        return;
      }
      if (h.rl > 0) { h.rl -= dt; return; }
      if (best && bd < 82) { h.ang = Math.atan2(best.y - h.y, best.x - h.x); h.burnT = 1.6; }
    },
    updApc: function (a, dt, E) {
      var s = this; if (a.flash > 0) a.flash -= dt;
      var touching = 0; s.zs.forEach(function (z) { if (Math.abs(z.x - a.x) < a.w / 2 + z.r + 2 && Math.abs(z.y - a.y) < a.h / 2 + z.r + 2) touching++; });
      if (!touching) { a.x += a.dir * 28 * dt; if (a.x > a.x1) a.dir = -1; if (a.x < a.x0) a.dir = 1; }
      else { a.hp -= touching * 3 * (s.charge > 0 ? 1.5 : 1) * dt; a.hurt = 0.1; if (Math.random() < dt * 6) s.debris(a.x + E.rnd(-30, 30), a.y + E.rnd(-15, 15), 1, '#495057'); if (a.hp <= 0) return s.broke(a, E); }
      if (a.rl > 0) { a.rl -= dt; if (a.rl <= 0) a.mag = 30; return; }
      a.cd -= dt; var best = null, bd = 1e9;
      s.zs.forEach(function (z) { if (z.rise > 0) return; var d = Math.hypot(z.x - a.x, z.y - a.y), R = a.range * (s.lit(z.x, z.y) ? 1 : 0.6), sc = d - (z.ti === 3 ? 90 : 0); if (d < R && sc < bd) { bd = sc; best = z; } });
      if (best) { a.ang = Math.atan2(best.y - a.y, best.x - a.x); if (a.cd <= 0) { a.cd = a.rate; s.shoot({ x: a.x, y: a.y, ang: a.ang, k: 'apc' }, best, a.dmg, E); a.flash = 0.05; a.mag--; if (a.mag <= 0) a.rl = 3; } }
    },
    updCiv: function (h, dt, E) {
      var s = this; h.ph += dt * 8; if (h.bitten > 0) return;
      var nz = null, bd = 90; s.zs.forEach(function (z) { var d = Math.hypot(z.x - h.x, z.y - h.y); if (d < bd) { bd = d; nz = z; } });
      if (nz) {
        var dx = s.door.x + s.door.w / 2 - h.x, dy = s.door.y + s.door.h + 6 - h.y, d = Math.hypot(dx, dy) || 1, ax = (h.x - nz.x) / bd, ay = (h.y - nz.y) / bd;
        dx = dx / d * 0.7 + ax * 0.6; dy = dy / d * 0.7 + ay * 0.6; var m = Math.hypot(dx, dy) || 1;
        h.trip -= dt; if (h.trip < -1.4 && Math.random() < dt * 0.7) h.trip = 0.6;
        var fs = h.trip > 0 ? 4 : 21; h.x += dx / m * fs * dt; h.y += dy / m * fs * dt; h.run = 1;
        if (Math.hypot(h.x - s.door.x - s.door.w / 2, h.y - s.door.y - s.door.h - 6) < 14) { h.dead = true; s.saved++; E.text(h.x, s.sy(h.y) - 14, T({ ja: '逃げこまれた', en: 'Escaped' }), '#adb5bd', 13); }
      } else { h.run = 0; h.wt -= dt; if (h.wt <= 0) { h.wt = E.rnd(1, 3); var a = Math.random() * 6.283; h.vx = Math.cos(a) * 9; h.vy = Math.sin(a) * 9; } h.x += h.vx * dt; h.y += h.vy * dt; }
      h.x = Math.max(s.st.x0, Math.min(s.st.x1, h.x)); h.y = Math.max(s.door.y + 24, Math.min(s.MH - 10, h.y));
    },

    // ---------- 描画 ----------
    person: function (c, x, y, o) {
      var s = o.s || 1, walk = Math.sin(o.ph || 0) * 2 * s;
      c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(x, y + 7 * s, 6.5 * s, 2.6 * s, 0, 0, 6.283); c.fill();
      c.fillStyle = o.pants || '#26242c'; c.fillRect(x - 3.6 * s, y + 1 * s + walk * 0.3, 2.8 * s, 6 * s); c.fillRect(x + 0.8 * s, y + 1 * s - walk * 0.3, 2.8 * s, 6 * s);
      c.fillStyle = o.cloth; c.beginPath(); c.roundRect(x - 5.2 * s, y - 5.5 * s, 10.4 * s, 8.5 * s, 2.6 * s); c.fill();
      c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(x - 5.2 * s, y + 0.5 * s, 10.4 * s, 2.5 * s);
      if (o.z) { c.fillStyle = 'rgba(110,0,0,.8)'; c.fillRect(x - 2.5 * s, y - 3 * s, 3 * s, 2.2 * s); c.fillRect(x + 1.5 * s, y - 0.5 * s, 2 * s, 2.5 * s); c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(x + 2 * s, y - 5.5 * s, 2 * s, 3 * s); }
      if (o.arms) { c.strokeStyle = o.skin; c.lineWidth = 2.3 * s; c.lineCap = 'round'; var ax = o.arms[0], ay = o.arms[1]; c.beginPath(); c.moveTo(x - 4.2 * s, y - 3.5 * s); c.lineTo(x - 4.2 * s + ax * 8 * s, y - 3.5 * s + ay * 8 * s + walk * 0.4); if (!o.oneArm) { c.moveTo(x + 4.2 * s, y - 3.5 * s); c.lineTo(x + 4.2 * s + ax * 8 * s, y - 3.5 * s + ay * 8 * s - walk * 0.4); } c.stroke(); }
      c.fillStyle = o.skin; c.beginPath(); c.arc(x, y - 9.5 * s, 4.3 * s, 0, 6.283); c.fill();
      c.fillStyle = 'rgba(0,0,0,.15)'; c.beginPath(); c.arc(x + 1.2 * s, y - 8.5 * s, 3.2 * s, 0, 6.283); c.fill();
      if (o.hair) { c.fillStyle = o.hair; c.beginPath(); c.arc(x, y - 10.5 * s, 4.5 * s, Math.PI * 1.05, Math.PI * 1.95); c.fill(); }
      if (o.helmet) { c.fillStyle = o.helmet; c.beginPath(); c.arc(x, y - 10.5 * s, 5 * s, Math.PI, 0); c.fill(); c.fillRect(x - 5.6 * s, y - 11 * s, 11.2 * s, 1.8 * s); }
      if (o.z) { c.fillStyle = '#ff2a2a'; c.fillRect(x - 2.4 * s, y - 10.5 * s, 1.5 * s, 1.5 * s); c.fillRect(x + 0.9 * s, y - 10.5 * s, 1.5 * s, 1.5 * s); c.fillStyle = 'rgba(90,0,0,.9)'; c.fillRect(x - 1.5 * s, y - 7.4 * s, 3 * s, 1.4 * s); }
    },
    drawFlag: function (c, x, y) { c.strokeStyle = '#e9ecef'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 24); c.stroke(); c.fillStyle = '#c92a2a'; c.beginPath(); c.moveTo(x, y - 24); c.lineTo(x + 17, y - 19); c.lineTo(x + 2, y - 13); c.lineTo(x, y - 13); c.fill(); c.fillStyle = '#300'; c.fillRect(x + 4, y - 21, 3, 3); },
    drawGround: function (c, E) {
      var s = this, th = s.st.theme, y0 = s.camY - 20, y1 = s.camY + VH + 20, y;
      if (th === 'town') {
        c.fillStyle = '#1b231c'; c.fillRect(0, y0, 420, y1 - y0);
        c.fillStyle = '#2a2d31'; c.fillRect(60, y0, 300, y1 - y0);
        c.fillStyle = '#3a3d41'; c.fillRect(40, y0, 20, y1 - y0); c.fillRect(360, y0, 20, y1 - y0);
        c.fillStyle = 'rgba(230,190,60,.25)'; for (y = Math.floor(y0 / 40) * 40; y < y1; y += 40) c.fillRect(208, y, 4, 22);
        c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 1; for (y = Math.floor(y0 / 30) * 30; y < y1; y += 30) { c.beginPath(); c.moveTo(40, y); c.lineTo(60, y); c.moveTo(360, y); c.lineTo(380, y); c.stroke(); }
      } else if (th === 'hosp') {
        c.fillStyle = '#262b31'; c.fillRect(0, y0, 420, y1 - y0);
        c.strokeStyle = 'rgba(255,255,255,.05)'; c.lineWidth = 1; for (y = Math.floor(y0 / 28) * 28; y < y1; y += 28) { c.beginPath(); c.moveTo(0, y); c.lineTo(420, y); c.stroke(); } for (var x = 0; x < 420; x += 28) { c.beginPath(); c.moveTo(x, y0); c.lineTo(x, y1); c.stroke(); }
        c.fillStyle = 'rgba(255,255,255,.12)'; for (y = Math.floor(y0 / 300) * 300 + 120; y < y1; y += 300) { c.fillRect(200, y, 20, 60); c.fillRect(180, y + 20, 60, 20); }
      } else {
        c.fillStyle = '#232529'; c.fillRect(0, y0, 420, y1 - y0);
        c.strokeStyle = 'rgba(255,255,255,.13)'; c.lineWidth = 1.5;
        for (y = Math.floor(y0 / 140) * 140; y < y1; y += 140) { for (var px = 30; px < 400; px += 42) { c.beginPath(); c.moveTo(px, y); c.lineTo(px, y + 50); c.stroke(); } c.beginPath(); c.moveTo(30, y + 50); c.lineTo(400, y + 50); c.stroke(); }
      }
      // 道ばたの家・植え込み
      s.deco.forEach(function (d) {
        if (d.y < y0 - 120 || d.y > y1 + 20) return;
        if (d.t === 'side' && th === 'town') {
          [[0, d.l], [380, d.r]].forEach(function (p) { var col = ['#5b3a35', '#3d4a5c', '#4d4a3a', '#2f3e3a'][Math.floor(p[1] * 4)]; c.fillStyle = col; c.fillRect(p[0], d.y, 40, 80); c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(p[0] + 19, d.y, 2, 80); if (p[1] > 0.5) { c.fillStyle = 'rgba(255,214,102,.5)'; c.fillRect(p[0] + (p[0] ? 4 : 30), d.y + 30, 6, 10); } });
          c.fillStyle = '#1f3a24'; c.beginPath(); c.arc(20, d.y + 95, 9, 0, 6.283); c.arc(400, d.y + 98, 9, 0, 6.283); c.fill();
        } else if (d.t === 'side') {
          c.fillStyle = th === 'hosp' ? '#1f3326' : '#2b2d33'; c.fillRect(0, d.y, 16, 60); c.fillRect(404, d.y, 16, 60);
        } else if (d.t === 'junk') {
          c.save(); c.translate(d.x, d.y); c.rotate(d.a); c.fillStyle = ['rgba(200,200,200,.25)', 'rgba(120,80,40,.35)', 'rgba(60,60,60,.5)'][d.k]; c.fillRect(-6, -3, 12, 6); c.restore();
        }
      });
      // 建物（避難所）
      if (y0 < 230) {
        var st = s.st, dr = s.door;
        c.fillStyle = '#0f1114'; c.fillRect(0, 0, 420, dr.y);
        var bc = st.theme === 'hosp' ? '#c9ced3' : st.theme === 'mall' ? '#3a3f4a' : '#5c626b';
        c.fillStyle = bc; c.fillRect(30, 20, 360, dr.y - 20); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(30, dr.y - 24, 360, 24);
        c.fillStyle = 'rgba(255,214,102,.55)'; for (var wx = 50; wx < 380; wx += 34) { if (wx > dr.x - 20 && wx < dr.x + dr.w + 10) continue; c.fillRect(wx, 60, 16, 18); c.fillRect(wx, 104, 16, 18); }
        if (st.theme === 'hosp') { c.fillStyle = '#e03131'; c.fillRect(202, 34, 16, 44); c.fillRect(188, 48, 44, 16); }
        if (st.theme === 'mall') { c.fillStyle = '#ff6b9a'; c.shadowColor = '#ff6b9a'; c.shadowBlur = 12; E.outlined(c, 'MALL', 210, 56, 30, '#ff8fb1'); c.shadowBlur = 0; }
        E.outlined(c, T(st.bld), 210, st.theme === 'mall' ? 92 : st.theme === 'hosp' ? 100 : 60, 15, '#fff');
        var k = Math.max(0, dr.hp) / dr.max;
        if (dr.hp > 0) {
          c.fillStyle = dr.kind === 'shutter' ? '#6c757d' : k > 0.5 ? '#7a5a3a' : k > 0.25 ? '#6a4a2a' : '#4a3520'; c.fillRect(dr.x + (dr.hurt > 0 ? E.rnd(-1, 1) : 0), dr.y - 30, dr.w, 30 + dr.h);
          c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 1.5; for (var ly = dr.y - 24; ly < dr.y + dr.h; ly += dr.kind === 'shutter' ? 5 : 10) { c.beginPath(); c.moveTo(dr.x, ly); c.lineTo(dr.x + dr.w, ly); c.stroke(); }
          if (k < 0.6) { c.strokeStyle = '#111'; c.lineWidth = 2; c.beginPath(); c.moveTo(dr.x + 20, dr.y - 20); c.lineTo(dr.x + 35, dr.y - 5); c.lineTo(dr.x + 28, dr.y + 8); c.stroke(); }
          if (dr.hurt > 0) dr.hurt -= 1 / 60;
        } else { c.fillStyle = '#000'; c.fillRect(dr.x, dr.y - 30, dr.w, 30 + dr.h); }
      }
    },
    drawObs: function (c, o, E) {
      var s = this;
      if (o.max && o.hp <= 0) { if (o === s.door) return; c.fillStyle = 'rgba(60,40,25,.8)'; for (var bx = o.x; bx < o.x + o.w; bx += 14) { c.save(); c.translate(bx + 6, o.y + 8 + (bx % 3) * 2); c.rotate((bx % 5) - 2); c.fillRect(-6, -2, 12, 4); c.restore(); } return; }
      if (o === s.door) return;
      var jx = o.hurt > 0 ? E.rnd(-1, 1) : 0; if (o.hurt > 0) o.hurt -= 1 / 60;
      c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(o.x + 3, o.y + 4, o.w, o.h);
      if (o.kind === 'car' || o.kind === 'police' || o.kind === 'amb' || o.kind === 'wreck') {
        var col = o.kind === 'police' ? '#e9ecef' : o.kind === 'amb' ? '#f1f3f5' : o.kind === 'wreck' ? '#2a2420' : o.col, vert = o.h > o.w;
        c.fillStyle = col; c.beginPath(); c.roundRect(o.x, o.y, o.w, o.h, 5); c.fill();
        c.fillStyle = o.kind === 'wreck' ? '#111' : '#14202a';
        if (vert) { c.fillRect(o.x + 4, o.y + o.h * 0.22, o.w - 8, o.h * 0.2); c.fillRect(o.x + 4, o.y + o.h * 0.68, o.w - 8, o.h * 0.13); } else { c.fillRect(o.x + o.w * 0.22, o.y + 4, o.w * 0.2, o.h - 8); c.fillRect(o.x + o.w * 0.68, o.y + 4, o.w * 0.13, o.h - 8); }
        if (o.kind === 'police') { c.fillStyle = '#111'; c.fillRect(o.x + o.w * 0.45, o.y, o.w * 0.12, o.h); var on = Math.sin(E.t * 14) > 0; c.fillStyle = on ? '#ff3b3b' : '#3b6bff'; c.fillRect(o.x + o.w * 0.47, o.y + 3, 4, o.h / 2 - 3); c.fillStyle = on ? '#3b6bff' : '#ff3b3b'; c.fillRect(o.x + o.w * 0.47, o.y + o.h / 2, 4, o.h / 2 - 3); }
        if (o.kind === 'amb') { c.fillStyle = '#e03131'; c.fillRect(o.x + o.w / 2 - 2, o.y + o.h * 0.45, 4, 12); c.fillRect(o.x + o.w / 2 - 6, o.y + o.h * 0.45 + 4, 12, 4); }
      } else if (o.kind === 'sand') {
        c.fillStyle = '#9c8a5e'; for (var sy = o.y; sy < o.y + o.h - 2; sy += 8) for (var sx = o.x + ((sy - o.y) % 16 ? 6 : 0); sx < o.x + o.w - 4; sx += 12) { c.beginPath(); c.ellipse(sx + 6, sy + 4, 6.5, 4.5, 0, 0, 6.283); c.fill(); c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 1; c.stroke(); }
      } else if (o.kind === 'fence') {
        c.strokeStyle = '#8d959c'; c.lineWidth = 1; c.beginPath(); for (var fx = o.x; fx < o.x + o.w; fx += 7) { c.moveTo(fx + jx, o.y); c.lineTo(fx + 7 + jx, o.y + o.h); c.moveTo(fx + 7 + jx, o.y); c.lineTo(fx + jx, o.y + o.h); } c.stroke(); c.fillStyle = '#6c757d'; for (var pf = o.x; pf <= o.x + o.w; pf += 40) c.fillRect(pf - 2, o.y - 2, 4, o.h + 4);
      } else { // bar / mbar：木の板と有刺鉄線（mbar は鉄板）
        var mb = o.kind === 'mbar'; c.fillStyle = mb ? '#495057' : '#6b5034'; c.fillRect(o.x + jx, o.y, o.w, o.h);
        c.fillStyle = mb ? '#5c636a' : '#8a6a44'; for (var px = o.x + 2; px < o.x + o.w - 2; px += 12) c.fillRect(px + jx, o.y - 3, 8, o.h + 6);
        c.strokeStyle = '#c9c9c9'; c.lineWidth = 1; c.beginPath(); for (var wx = o.x; wx < o.x + o.w; wx += 6) { c.moveTo(wx + jx, o.y - 4); c.lineTo(wx + 3 + jx, o.y - 7); } c.stroke();
      }
      if (o.max && o.hp < o.max) { c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(o.x + 10, o.y + o.h + 3, o.w - 20, 3); c.fillStyle = o.hp / o.max > 0.5 ? '#ffd43b' : '#ff922b'; c.fillRect(o.x + 10, o.y + o.h + 3, (o.w - 20) * o.hp / o.max, 3); }
    },
    drawZ: function (c, z) {
      var s = this, sc = z.r / 8; if (z.rise > 0) c.globalAlpha = 1 - z.rise / 0.9 * 0.7;
      var w = z.hit > 0 ? '#fff' : null;
      s.person(c, z.x, z.y, { s: sc, ph: z.ph, cloth: w || z.cloth, skin: w || z.t.skin, arms: [z.dx * 0.9, z.dy * 0.9], z: 1, helmet: z.helmet, oneArm: z.limb });
      if (z.ti === 2) { c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(z.x - 6 * sc, z.y - 5 * sc, 2 * sc, 7 * sc); c.fillRect(z.x + 4 * sc, z.y - 5 * sc, 2 * sc, 7 * sc); }
      if (z.ti === 3) { c.strokeStyle = 'rgba(30,20,10,.6)'; c.lineWidth = 2; c.beginPath(); c.arc(z.x, z.y - 1, 6 * sc, 0.3, 2.8); c.stroke(); }
      if (z.burn > 0) { z.burn -= 1 / 60; c.fillStyle = 'rgba(255,146,43,.7)'; c.beginPath(); c.arc(z.x, z.y - 6 * sc, 6 * sc, 0, 6.283); c.fill(); }
      if (z.bite) { c.fillStyle = '#c92a2a'; c.beginPath(); c.arc(z.x + z.dx * 4, z.y - 7 * sc, 2 * sc, 0, 6.283); c.fill(); }
      c.globalAlpha = 1;
    },
    drawH: function (c, h, E) {
      var s = this;
      if (h.k === 'civ') {
        var sc2 = h.run || h.bitten > 0;
        s.person(c, h.x + (h.bitten > 0 ? E.rnd(-1, 1) : 0), h.y, { ph: h.run ? h.ph * 1.8 : h.ph * 0.25, cloth: h.cloth, skin: '#f0cfae', hair: h.hair, arms: sc2 ? [0, -1] : null });
        if (sc2 && !h.bitten) E.outlined(c, '!', h.x + 8, h.y - 18, 11, '#fff');
      } else {
        if (h.tower) { c.fillStyle = '#3b3f47'; c.fillRect(h.x - 4, h.y + 6, 3, 18); c.fillRect(h.x + 1, h.y + 6, 3, 18); c.fillStyle = '#565c66'; c.fillRect(h.x - 16, h.y - 6, 32, 14); c.fillStyle = '#777e88'; c.fillRect(h.x - 18, h.y - 8, 36, 3); }
        s.person(c, h.x, h.y, { cloth: h.bitten > 0 ? '#c55' : h.g.cloth, skin: '#e8c4a0', pants: '#1c2430', helmet: h.g.helmet });
        if (h.k === 'fire') { c.fillStyle = '#c92a2a'; c.beginPath(); c.roundRect(h.x - 4, h.y + 1, 8, 7, 2); c.fill(); }
        c.strokeStyle = '#111'; c.lineWidth = h.k === 'snp' ? 2 : 2.8; c.beginPath(); c.moveTo(h.x, h.y - 3); c.lineTo(h.x + Math.cos(h.ang) * (h.k === 'snp' ? 16 : 12), h.y - 3 + Math.sin(h.ang) * (h.k === 'snp' ? 16 : 12)); c.stroke();
        if (h.flash > 0) { c.fillStyle = '#ffe27a'; c.beginPath(); c.arc(h.x + Math.cos(h.ang) * 14, h.y - 3 + Math.sin(h.ang) * 14, 4.5, 0, 6.283); c.fill(); }
        if (h.rl > 0 && h.k !== 'fire') { c.strokeStyle = '#ffd43b'; c.lineWidth = 2.5; c.beginPath(); c.arc(h.x, h.y - 24, 6, -Math.PI / 2, -Math.PI / 2 + 6.283 * (1 - h.rl / h.g.reload)); c.stroke(); }
      }
      if (h.hp < h.max) { c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(h.x - 9, h.y - 21, 18, 3); c.fillStyle = '#ff6b6b'; c.fillRect(h.x - 9, h.y - 21, 18 * Math.max(0, h.hp / h.max), 3); }
    },
    drawApc: function (c, a, E) {
      var jx = a.hurt > 0 ? E.rnd(-1.5, 1.5) : 0; if (a.hurt > 0) a.hurt -= 1 / 60;
      c.save(); c.translate(a.x + jx, a.y);
      c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(-a.w / 2 + 4, -a.h / 2 + 5, a.w, a.h);
      c.fillStyle = '#222'; for (var i = -1; i <= 1; i++) { c.fillRect(i * 24 - 6, -a.h / 2 - 4, 12, 6); c.fillRect(i * 24 - 6, a.h / 2 - 2, 12, 6); }
      c.fillStyle = '#4a5a36'; c.beginPath(); c.roundRect(-a.w / 2, -a.h / 2, a.w, a.h, 6); c.fill();
      c.fillStyle = '#3d4a2e'; c.fillRect(-a.w / 2 + 6, -a.h / 2 + 6, a.w - 12, a.h - 12);
      c.rotate(a.ang); c.fillStyle = '#2b3420'; c.beginPath(); c.arc(0, 0, 11, 0, 6.283); c.fill(); c.fillStyle = '#111'; c.fillRect(6, -2, 22, 4);
      if (a.flash > 0) { c.fillStyle = '#ffe27a'; c.beginPath(); c.arc(30, 0, 5, 0, 6.283); c.fill(); }
      c.restore();
      c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(a.x - 34, a.y - a.h / 2 - 12, 68, 4); c.fillStyle = '#ff922b'; c.fillRect(a.x - 34, a.y - a.h / 2 - 12, 68 * a.hp / a.max, 4);
      if (a.rl > 0) E.outlined(c, T({ ja: 'リロード', en: 'RELOAD' }), a.x, a.y - a.h / 2 - 22, 11, '#ffd43b');
    },
    darkness: function (c, E) {
      var s = this; if (!s.dk) { s.dk = document.createElement('canvas'); s.dk.width = 420; s.dk.height = VH; s.dc = s.dk.getContext('2d'); }
      var d = s.dc, left = s.dawn - s.t, base = left < 30 ? 0.35 + 0.2 * left / 30 : 0.55;
      d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, 420, VH); d.fillStyle = 'rgba(3,6,18,' + base + ')'; d.fillRect(0, 0, 420, VH);
      d.globalCompositeOperation = 'destination-out';
      var hole = function (x, y, r, a) { var yy = y - s.camY; if (yy < -r || yy > VH + r) return; var g = d.createRadialGradient(x, yy, 2, x, yy, r); g.addColorStop(0, 'rgba(0,0,0,' + a + ')'); g.addColorStop(1, 'rgba(0,0,0,0)'); d.fillStyle = g; d.fillRect(x - r, yy - r, r * 2, r * 2); };
      s.lamps.forEach(function (l) { if (l.on) hole(l.x, l.y, 105, 0.85); });
      s.fires.forEach(function (f) { hole(f.x, f.y, 95 + Math.sin(E.t * 20) * 5, 0.85); });
      s.obs.forEach(function (o) { if (o.kind === 'police') hole(o.x + o.w / 2, o.y + o.h / 2, 70, 0.5); });
      s.hs.forEach(function (h) {
        if (h.flash > 0 || h.burnT > 0) hole(h.x, h.y, h.burnT > 0 ? 110 : 60, 0.7);
        if (h.sl) { var yy = h.y - s.camY; d.save(); d.beginPath(); d.moveTo(h.x, yy); d.arc(h.x, yy, 300, h.sl.a - 0.17, h.sl.a + 0.17); d.closePath(); d.clip(); var g = d.createRadialGradient(h.x, yy, 10, h.x, yy, 340); g.addColorStop(0, 'rgba(0,0,0,.95)'); g.addColorStop(1, 'rgba(0,0,0,.35)'); d.fillStyle = g; d.fillRect(h.x - 340, yy - 340, 680, 680); d.restore(); }
      });
      if (s.apc && s.apc.hp > 0 && s.apc.flash > 0) hole(s.apc.x, s.apc.y, 70, 0.6);
      hole(s.door.x + s.door.w / 2, s.door.y - 40, 140, 0.6);
      c.drawImage(s.dk, 0, VT, 420, VH);
      if (left < 40) { c.fillStyle = 'rgba(255,150,80,' + (0.18 * (1 - left / 40)) + ')'; c.fillRect(0, VT, 420, VH); }
      // 明るい所にいる人の目印：サーチライトの光の筋
      s.hs.forEach(function (h) { if (!h.sl) return; var yy = h.y - s.camY + VT; c.save(); c.globalCompositeOperation = 'lighter'; c.beginPath(); c.moveTo(h.x, yy); c.arc(h.x, yy, 290, h.sl.a - 0.16, h.sl.a + 0.16); c.closePath(); c.fillStyle = h.sl.lock ? 'rgba(255,120,90,.12)' : 'rgba(255,245,200,.08)'; c.fill(); c.restore(); });
    },
    draw: function (c, E) {
      var s = this; if (!s.st) return;
      c.fillStyle = '#0b0d10'; c.fillRect(0, 0, 420, 720);
      c.save(); c.beginPath(); c.rect(0, VT, 420, VH); c.clip();
      c.translate(0, VT - s.camY);
      s.drawGround(c, E);
      s.splats.forEach(function (p) { c.fillStyle = 'rgba(105,0,0,.6)'; c.beginPath(); c.ellipse(p.x, p.y + 4, p.r, p.r * 0.6, p.rot, 0, 6.283); c.fill(); for (var i = 0; i < p.n; i++) { var a = p.rot + i * 1.7; c.beginPath(); c.arc(p.x + Math.cos(a) * p.r * 1.3, p.y + 4 + Math.sin(a) * p.r * 0.8, 1.7, 0, 6.283); c.fill(); } });
      s.bodies.forEach(function (b) { c.save(); c.translate(b.x, b.y + 3); c.rotate(b.rot); c.scale(b.s, b.s); c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(-7, -4, 16, 9); c.fillStyle = b.cloth; c.fillRect(-6, -4, 10, 8); c.fillStyle = '#26242c'; c.fillRect(4, -3, 6, 6); c.fillStyle = b.skin; c.beginPath(); c.arc(-9, 0, 3.8, 0, 6.283); c.fill(); c.restore(); });
      s.fires.forEach(function (f) { c.fillStyle = 'rgba(20,10,5,.7)'; c.beginPath(); c.ellipse(f.x, f.y + 4, 22, 12, 0, 0, 6.283); c.fill(); });
      s.lamps.forEach(function (l) { c.fillStyle = '#495057'; c.fillRect(l.x - 2, l.y - 2, 4, 12); c.fillStyle = l.on ? '#fff3bf' : '#343a40'; c.beginPath(); c.arc(l.x, l.y - 3, 4, 0, 6.283); c.fill(); });
      s.obs.forEach(function (o) { if (o.y + o.h > s.camY - 40 && o.y < s.camY + VH + 40) s.drawObs(c, o, E); });
      var ents = [];
      s.hs.forEach(function (h) { if (h.y > s.camY - 40 && h.y < s.camY + VH + 40) ents.push({ y: h.y, h: h }); });
      s.zs.forEach(function (z) { if (z.y > s.camY - 40 && z.y < s.camY + VH + 40) ents.push({ y: z.y, z: z }); });
      if (s.apc && s.apc.hp > 0) ents.push({ y: s.apc.y, a: s.apc });
      ents.sort(function (a, b) { return a.y - b.y; });
      ents.forEach(function (e) { if (e.h) s.drawH(c, e.h, E); else if (e.z) s.drawZ(c, e.z); else s.drawApc(c, e.a, E); });
      s.tracers.forEach(function (t) { c.strokeStyle = 'rgba(255,230,120,' + Math.min(1, t.life * 12) + ')'; c.lineWidth = t.w; c.beginPath(); c.moveTo(t.x1, t.y1 - 3); c.lineTo(t.x2, t.y2 - 3); c.stroke(); });
      s.parts.forEach(function (p) { c.globalAlpha = Math.min(1, p.life * 2.5); c.fillStyle = p.c; if (p.fire) { c.beginPath(); c.arc(p.x, p.y, p.sz, 0, 6.283); c.fill(); } else c.fillRect(p.x, p.y, p.sz, p.sz); }); c.globalAlpha = 1;
      c.restore();
      s.darkness(c, E);
      // 暗やみでも見えるもの：ゾンビの赤い目・旗・人間の頭上の表示
      c.save(); c.beginPath(); c.rect(0, VT, 420, VH); c.clip(); c.translate(0, VT - s.camY);
      c.fillStyle = 'rgba(255,40,40,.85)'; s.zs.forEach(function (z) { var k = z.r / 8; c.fillRect(z.x - 2.4 * k, z.y - 10.5 * k, 1.5 * k, 1.5 * k); c.fillRect(z.x + 0.9 * k, z.y - 10.5 * k, 1.5 * k, 1.5 * k); if (z.hp < z.max) { c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(z.x - 8, z.y - 20 * k, 16, 2.5); c.fillStyle = '#82c91e'; c.fillRect(z.x - 8, z.y - 20 * k, 16 * Math.max(0, z.hp / z.max), 2.5); c.fillStyle = 'rgba(255,40,40,.85)'; } });
      s.hs.forEach(function (h) { if (h.k !== 'civ' && h.rl > 0 && h.k !== 'fire') E.outlined(c, T({ ja: 'リロード', en: 'RELOAD' }), h.x, h.y - 34, 10, '#ffd43b'); if (h.sl && h.sl.lock) E.outlined(c, T({ ja: '狙撃', en: 'SNIPER' }), h.x, h.y - 46, 10, '#ff8787'); });
      c.globalAlpha = 0.9; s.drawFlag(c, s.flag.x, s.flag.y + 6); c.strokeStyle = 'rgba(201,42,42,.45)'; c.lineWidth = 1.5; c.setLineDash([4, 4]); c.beginPath(); c.arc(s.flag.x, s.flag.y, 130, 0, 6.283); c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
      c.restore();
      // 旗が画面外：矢印
      var fy = s.sy(s.flag.y); if (fy < VT + 6 || fy > BAR - 6) E.outlined(c, fy < VT ? '▲' : '▼', s.flag.x, fy < VT ? VT + 14 : BAR - 14, 16, '#ff6b6b');
      if (s.st.theme === 'town') { c.strokeStyle = 'rgba(160,180,220,.18)'; c.lineWidth = 1; c.beginPath(); for (var r = 0; r < 40; r++) { var rx = (r * 97 + E.t * 60) % 440 - 10, ry = VT + (r * 131 + E.t * 520) % VH; c.moveTo(rx, ry); c.lineTo(rx - 3, ry + 10); } c.stroke(); }
      s.drawBar(c, E);
    },
    drawBar: function (c, E) {
      var s = this; c.fillStyle = '#0b0d10'; c.fillRect(0, BAR, 420, 80);
      E.outlined(c, T({ ja: '肉 ', en: 'Flesh ' }) + Math.floor(s.pts), 10, BAR - 14, 15, '#ff8787', 'left');
      for (var i = 0; i < 5; i++) {
        var x = 4 + i * 83, y = BAR + 6, w = 80, h = 68;
        if (i < 4) {
          var t = ZT[i], can = s.pts >= t.cost;
          c.fillStyle = '#1a1e24'; c.beginPath(); c.roundRect(x, y, w, h, 10); c.fill();
          c.globalAlpha = can ? 1 : 0.4;
          s.person(c, x + 18, y + 40, { s: t.r / 8 * 1.05, cloth: t.cloth, skin: t.skin, arms: [0, -0.9], ph: E.t * 6, z: 1 });
          E.outlined(c, T(t.n), x + 50, y + 16, 12, '#fff'); E.outlined(c, T({ ja: '肉', en: '' }) + t.cost, x + 52, y + 38, 15, '#ff8787'); E.outlined(c, T(t.d), x + 50, y + 57, 10, '#adb5bd');
          c.globalAlpha = 1;
        } else {
          var ready = s.chargeCd <= 0;
          c.fillStyle = s.charge > 0 ? '#7a1a1a' : ready ? '#4a1414' : '#1a1e24'; c.beginPath(); c.roundRect(x, y, w, h, 10); c.fill();
          if (ready) { c.strokeStyle = '#ff6b6b'; c.lineWidth = 2; c.stroke(); }
          E.outlined(c, T({ ja: '突撃', en: 'CHARGE' }), x + w / 2, y + 26, 17, ready ? '#ff8787' : '#868e96');
          E.outlined(c, ready ? T({ ja: '速く・強く', en: 'fast+strong' }) : Math.ceil(s.chargeCd) + T({ ja: '秒', en: 's' }), x + w / 2, y + 50, 11, '#ced4da');
          if (!ready) { c.fillStyle = 'rgba(255,107,107,.5)'; c.fillRect(x + 8, y + h - 8, (w - 16) * (1 - s.chargeCd / CHARGE_CD), 3); }
        }
      }
    }
  });
})();
