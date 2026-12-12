/* ぞろぞろゾンビ：夜の街で、ゾンビの群れを旗で動かして人間の避難所を攻め落とす（逆タワーディフェンス）。
   画面をなぞると旗が動き、群れが障害物をよけて旗へ向かう（経路探索）。旗の近くの人間を襲い、かまれた人間はゾンビになる。
   ゾンビは5種類：ふつう／ハウンド（犬・速い）／スピッター（離れて酸をはく）／ブローター（ふくらんで自爆）／ブルート（巨体・壁こわし）。
   人間側：弾切れのリロード中は撃てない、土のうの兵士は正面だけ、懐中電灯やサーチライトに照らされると狙われる、火炎兵、装甲車。
   下のボタンで「肉」を使って援軍、または突撃。夜明けまでに避難所のドアを壊せばクリア。3ステージ（住宅街・病院・ショッピングモール）。 */
(function () {
  var T = function (o) { return E.T(o); };
  var VT = 100, VH = 540, BAR = 640, GS = 10;
  var ZT = [
    { k: 'walk', n: { ja: 'ふつう', en: 'Walker' }, d: { ja: '数で押す', en: 'cheap' }, hp: 30, sp: 25, dps: 12, bar: 1, cost: 3, r: 8, skin: '#8c9a86', cloth: '#4a4658' },
    { k: 'dog', n: { ja: 'ハウンド', en: 'Hound' }, d: { ja: '犬・速い', en: 'fast dog' }, hp: 22, sp: 68, dps: 11, bar: 0.2, cost: 4, r: 7, skin: '#5a4d44', cloth: '#5a4d44' },
    { k: 'spit', n: { ja: 'スピッター', en: 'Spitter' }, d: { ja: '遠くから酸', en: 'ranged acid' }, hp: 34, sp: 20, dps: 8, bar: 0.5, cost: 6, r: 8, skin: '#7f9a5a', cloth: '#3f4a3a' },
    { k: 'bloat', n: { ja: 'ブローター', en: 'Bloater' }, d: { ja: '自爆で感染', en: 'explodes' }, hp: 46, sp: 21, dps: 6, bar: 1, cost: 5, r: 10, skin: '#a7a35e', cloth: '#6b5a3a' },
    { k: 'brute', n: { ja: 'ブルート', en: 'Brute' }, d: { ja: '巨体・壁こわし', en: 'tank, smasher' }, hp: 170, sp: 15, dps: 16, bar: 5, cost: 9, r: 13, skin: '#6d7768', cloth: '#2f3640' }
  ];
  var CHARGE_T = 4, CHARGE_CD = 16;
  var CIVC = ['#c9a24a', '#a8495c', '#467f8f', '#d9d9d9', '#76609e', '#5f9a63', '#c06a34', '#9aa3ab'];
  var HAIR = ['#2b1d14', '#5b3e24', '#c9b26a', '#141414', '#777'];
  var GUN = {
    cop: { hp: 35, range: 130, dmg: 8, rate: 0.45, mag: 6, reload: 2.2, cloth: '#1f2c44', cap: '#121a2a', light: 105 },
    sol: { hp: 45, range: 150, dmg: 9, rate: 0.4, mag: 8, reload: 2.6, cloth: '#4b5a3a', helmet: '#3a4630', light: 125 },
    snp: { hp: 40, range: 290, dmg: 45, rate: 3.0, mag: 4, reload: 3.5, cloth: '#3f4a36', helmet: '#2e3626', litOnly: true },
    fire: { hp: 50, range: 80, dmg: 0, rate: 0, mag: 1, reload: 1.6, cloth: '#5a4a2a', helmet: '#333' }
  };
  var rs = 1; function srnd() { rs = (rs * 16807) % 2147483647; return (rs - 1) / 2147483646; }
  function angd(a, b) { var d = a - b; while (d > Math.PI) d -= 6.283; while (d < -Math.PI) d += 6.283; return d; }

  // ---- ステージの組み立て ----
  function car(s, cx, cy, w, h, kind, col) { s.obs.push({ x: cx - w / 2, y: cy - h / 2, w: w, h: h, kind: kind || 'car', col: col || E.pick(['#6e2a2a', '#34506f', '#5d5f63', '#b9bcbf', '#2a2b2e']), hp: 0 }); }
  function wall(s, x1, x2, y, kind, hp) { s.obs.push({ x: x1, y: y - 8, w: x2 - x1, h: 16, kind: kind, hp: hp, max: hp }); }
  function nest(s, cx, cy, n) { // 土のうの陣地：前と横に土のう、中に兵士（正面を向く）
    s.obs.push({ x: cx - 44, y: cy - 8, w: 88, h: 16, kind: 'sand', hp: 0 });
    s.obs.push({ x: cx - 52, y: cy - 34, w: 14, h: 34, kind: 'sand', hp: 0 }); s.obs.push({ x: cx + 38, y: cy - 34, w: 14, h: 34, kind: 'sand', hp: 0 });
    for (var i = 0; i < (n || 2); i++) gun(s, 'sol', cx + (i - ((n || 2) - 1) / 2) * 26, cy - 20, Math.PI / 2, 0.6);
  }
  function gun(s, k, x, y, face, arc) { var g = GUN[k], h = { k: k, x: x, y: y, hp: g.hp, max: g.hp, g: g, mag: g.mag, cd: Math.random() * 0.5, rl: 0, ang: Math.PI / 2, face: face, arc: arc || 0, r: 8, flash: 0, sweep: Math.random() * 6 }; s.hs.push(h); return h; }
  function civs(s, x, y, n, pal) { for (var i = 0; i < n; i++) s.hs.push({ k: 'civ', x: x + E.rnd(-40, 40), y: y + E.rnd(-30, 30), hp: 20, max: 20, r: 7, vx: 0, vy: 0, wt: 0, ph: Math.random() * 6, trip: 0, ang: Math.random() * 6.283, cloth: E.pick(pal || CIVC), hair: E.pick(HAIR) }); }
  function tower(s, x, y, base) { var h = gun(s, 'snp', x, y, 0, 0); h.tower = true; h.sl = { a: base, base: base, sw: 0.95, t: Math.random() * 6, lock: null }; }
  function lamps(s, list) { list.forEach(function (p) { s.lamps.push({ x: p[0], y: p[1], hp: 30, on: true }); }); }
  var STAGES = [
    { name: { ja: '住宅街', en: 'Suburbs' }, theme: 'town', MH: 1500, dawn: 170, pts: 10, start: [12, 2, 0, 0, 0], unlock: [0, 1, 3], x0: 20, x1: 400,
      bld: { ja: '避難所（体育館）', en: 'SHELTER (GYM)' },
      build: function (s) {
        s.door = { x: 160, y: 170, w: 100, h: 16, kind: 'door', hp: 420, max: 420 }; s.obs.push(s.door);
        for (var y = 230; y < s.MH - 120; y += 125) { s.obs.push({ x: 0, y: y, w: 44, h: 86, kind: 'house', hp: 0, col: ['#5b3a35', '#3d4a5c', '#4d4a3a', '#2f3e3a'][Math.floor(srnd() * 4)] }); s.obs.push({ x: 376, y: y + 40, w: 44, h: 86, kind: 'house', hp: 0, col: ['#5b3a35', '#3d4a5c', '#4d4a3a', '#2f3e3a'][Math.floor(srnd() * 4)] }); }
        car(s, 330, 1190, 34, 60); car(s, 100, 780, 34, 60); car(s, 130, 1010, 60, 32, 'police'); car(s, 290, 1000, 60, 32, 'police');
        wall(s, 70, 163, 600, 'bar', 140); wall(s, 163, 257, 600, 'bar', 140); wall(s, 257, 350, 600, 'bar', 140);
        lamps(s, [[54, 1300], [366, 1120], [54, 920], [366, 740], [54, 540], [366, 380], [54, 260]]);
        [[150, 1250, 5], [290, 1140, 5], [200, 900, 6], [130, 820, 4], [290, 700, 4], [210, 450, 6], [130, 300, 3], [290, 280, 3]].forEach(function (p) { civs(s, p[0], p[1], p[2]); });
        [[130, 1040], [290, 1030], [110, 565], [210, 560], [310, 565], [140, 250], [280, 250]].forEach(function (p) { gun(s, 'cop', p[0], p[1], 0, 0); });
      } },
    { name: { ja: '病院', en: 'Hospital' }, theme: 'hosp', MH: 1700, dawn: 200, pts: 10, start: [14, 3, 0, 1, 0], unlock: [0, 1, 2, 3], x0: 20, x1: 400,
      bld: { ja: '中央病院', en: 'CENTRAL HOSPITAL' },
      build: function (s) {
        s.door = { x: 165, y: 182, w: 90, h: 16, kind: 'door', hp: 720, max: 720 }; s.obs.push(s.door);
        car(s, 90, 1350, 36, 70, 'amb'); car(s, 330, 1290, 36, 70, 'amb'); car(s, 360, 560, 36, 70, 'amb');
        nest(s, 110, 1150); nest(s, 310, 1150); nest(s, 90, 800); nest(s, 330, 800);
        wall(s, 20, 95, 450, 'fence', 220); wall(s, 95, 170, 450, 'fence', 220); wall(s, 250, 325, 450, 'fence', 220); wall(s, 325, 400, 450, 'fence', 220);
        gun(s, 'sol', 120, 412, Math.PI / 2, 0.9); gun(s, 'sol', 300, 412, Math.PI / 2, 0.9);
        nest(s, 210, 300, 3); gun(s, 'cop', 120, 250, 0, 0); gun(s, 'cop', 300, 250, 0, 0);
        tower(s, 210, 620, Math.PI / 2);
        lamps(s, [[36, 1450], [384, 1250], [36, 1000], [384, 950], [36, 650], [384, 640], [36, 300], [384, 300]]);
        var pal = ['#e9ecef', '#a5d8ff', '#dee2e6', '#99e9f2', '#ffc9c9'];
        [[200, 1450, 6], [320, 1040, 5], [100, 950, 5], [210, 600, 6], [110, 300, 5], [310, 280, 5]].forEach(function (p) { civs(s, p[0], p[1], p[2], pal); });
      } },
    { name: { ja: 'ショッピングモール', en: 'Shopping Mall' }, theme: 'mall', MH: 1900, dawn: 240, pts: 12, start: [16, 2, 2, 0, 1], unlock: [0, 1, 2, 3, 4], x0: 20, x1: 400,
      bld: { ja: 'ショッピングモール', en: 'SHOPPING MALL' },
      build: function (s) {
        s.door = { x: 150, y: 192, w: 120, h: 16, kind: 'shutter', hp: 760, max: 760 }; s.obs.push(s.door);
        [[80, 1600], [150, 1560], [300, 1620], [350, 1450], [90, 1300], [250, 1350], [340, 1150], [120, 1110]].forEach(function (p) { car(s, p[0], p[1], 34, 60); });
        nest(s, 210, 1250, 1);
        var f1 = gun(s, 'fire', 100, 1000, 0, 0), f2 = gun(s, 'fire', 320, 1000, 0, 0);
        s.apc = { apc: true, x: 210, y: 860, w: 76, h: 42, x0: 90, x1: 330, dir: 1, hp: 520, max: 520, mag: 30, cd: 0, rl: 0, ang: Math.PI / 2, flash: 0, range: 170, dmg: 6, rate: 0.12 };
        nest(s, 110, 600); nest(s, 310, 600);
        tower(s, 64, 700, Math.PI * 0.4); tower(s, 356, 700, Math.PI * 0.6);
        wall(s, 60, 160, 390, 'mbar', 240); wall(s, 160, 260, 390, 'mbar', 240); wall(s, 260, 360, 390, 'mbar', 240);
        gun(s, 'sol', 140, 350, Math.PI / 2, 0.9); gun(s, 'sol', 280, 350, Math.PI / 2, 0.9); gun(s, 'fire', 210, 300, 0, 0);
        lamps(s, [[40, 1700], [380, 1500], [40, 1300], [380, 1100], [40, 900], [380, 800], [40, 500], [380, 450]]);
        [[300, 1700, 5], [110, 1450, 6], [260, 1200, 5], [330, 950, 5], [100, 800, 4], [210, 500, 6], [120, 260, 4], [300, 250, 4]].forEach(function (p) { civs(s, p[0], p[1], p[2]); });
      } }
  ];

  E.run({
    id: 'crowd', emoji: '🧟', STAGES: 3, tapStart: true,
    name: { ja: 'ぞろぞろゾンビ', en: 'Zombie Horde' },
    howto: { ja: '画面をなぞって旗を動かすと、ゾンビの群れが障害物をよけて旗に集まります。旗の近くの人間を襲い、かまれた人間はゾンビになって仲間に！<br>ゾンビは5種類：犬のハウンドは速い、スピッターは離れて酸をはく、ブローターは近づいて自爆、ブルートは壁をこわす。<br>人間は銃で撃ち返してきます。リロード中をねらい、土のうの兵士は横から回り込もう。光に照らされると狙われる。夜明けまでに避難所のドアを壊せばクリア！',
             en: 'Drag to move the flag — the horde paths around obstacles to it, attacks nearby humans, and every bitten human joins you!<br>Five zombie types: fast Hounds, Spitters that spit acid from range, Bloaters that walk up and burst, and wall-smashing Brutes.<br>Humans shoot back. Strike while they reload, flank sandbagged troops, and stay out of the light. Break the shelter door before dawn!' },
    newItems: function (E) {
      var k = E.stage, self = this, out = [];
      var zi = function (ti) { return function (c, x, y) { self.drawZType(c, ti, x, y + 2, -Math.PI / 2, E.t * 6, 1.15); }; };
      if (k === 1) out.push(
        { text: T({ ja: '旗をなぞって動かす。群れは回り込む', en: 'Drag the flag; the horde finds a way' }), icon: function (c, x, y) { self.drawFlag(c, x - 4, y + 10); } },
        { text: T({ ja: 'ハウンド：犬ゾンビ。速いが壁に弱い', en: 'Hound: fast, weak against walls' }), icon: zi(1) },
        { text: T({ ja: 'ブローター：人間のそばで自爆', en: 'Bloater: bursts next to humans' }), icon: zi(3) });
      if (k === 2) out.push(
        { text: T({ ja: 'スピッター：離れた所から酸をはく', en: 'Spitter: spits acid from range' }), icon: zi(2) },
        { text: T({ ja: '土のうの兵士は横と後ろが弱い', en: 'Sandbagged troops: hit their flanks' }), icon: function (c, x, y) { self.drawHuman(c, { k: 'sol', g: GUN.sol, x: x, y: y + 2, ang: Math.PI / 2, ph: 0 }, E); } },
        { text: T({ ja: 'サーチライトに照らされると狙撃', en: 'Searchlights call a sniper' }), icon: function (c, x, y) { c.fillStyle = 'rgba(255,245,200,.6)'; c.beginPath(); c.moveTo(x - 8, y - 8); c.lineTo(x - 2, y + 12); c.lineTo(x + 14, y + 12); c.fill(); c.fillStyle = '#ddd'; c.fillRect(x - 12, y - 12, 8, 8); } });
      if (k === 3) out.push(
        { text: T({ ja: 'ブルート：巨体で壁と街灯をこわす', en: 'Brute: smashes walls and lamps' }), icon: zi(4) },
        { text: T({ ja: '火炎兵は正面を焼く。倒すと爆発', en: 'Flamers burn ahead, then explode' }), icon: function (c, x, y) { self.drawHuman(c, { k: 'fire', g: GUN.fire, x: x, y: y + 2, ang: Math.PI / 2, ph: 0 }, E); } },
        { text: T({ ja: '装甲車は大群で取りついてこわせ', en: 'Swarm the armored car' }), icon: function (c, x, y) { c.fillStyle = '#3d4a2e'; c.fillRect(x - 14, y - 8, 28, 16); c.fillStyle = '#222'; c.fillRect(x - 4, y - 4, 8, 8); c.fillRect(x - 1, y, 2, 12); } });
      return out;
    },
    goalText: function (E) { return T(STAGES[E.stage - 1].name) + T({ ja: '：ドアを破れ！', en: ': break in!' }); },
    progress: function (E) { if (!this.st) return { v: 0, text: '' }; var s = this, left = Math.max(0, s.dawn - s.t), m = Math.floor(left / 60), sec = ('0' + Math.floor(left % 60)).slice(-2); return { v: s.door ? 1 - Math.max(0, s.door.hp) / s.door.max : 0, text: T({ ja: '夜明けまで ' + m + ':' + sec, en: 'Dawn in ' + m + ':' + sec }) }; },
    hudRight: function (c, E, x, y) { var n = this.zs ? this.zs.length : 0; E.outlined(c, n + '', x, y + 4, 20, '#a9e34b', 'right'); c.font = '900 20px system-ui, sans-serif'; var w = c.measureText(n + '').width; this.drawZType(c, 0, x - w - 14, y + 4, -Math.PI / 2, E.t * 5, 0.8); },
    init: function () {},
    setupStage: function (E) {
      var s = this, st = STAGES[E.stage - 1]; s.st = st; rs = E.stage * 7919;
      s.MH = st.MH; s.dawn = st.dawn; s.pts = st.pts; s.t = 0; s.obs = []; s.hs = []; s.zs = []; s.lamps = []; s.apc = null; s.parts = []; s.splats = []; s.bodies = []; s.tracers = []; s.fires = []; s.globs = []; s.acid = []; s.gas = []; s.smoke = [];
      s.charge = 0; s.chargeCd = 0; s.inf = 0; s.saved = 0; s.won = false; s.drag = false; s.sfxT = 0; s.deco = []; s.flowT = 0; s.dirty = true; s.lastFlag = null;
      st.build(s); s.total = s.hs.length;
      s.flag = { x: 210, y: s.MH - 90 }; s.camY = s.MH - VH;
      st.start.forEach(function (n, ti) { for (var i = 0; i < n; i++) s.addZ(ti, 210 + E.rnd(-50, 50), s.MH - E.rnd(30, 80)); });
      s.slots();
      for (var j = 0; j < 40; j++) s.deco.push({ x: 30 + srnd() * 360, y: 240 + srnd() * (s.MH - 280), k: Math.floor(srnd() * 5), a: srnd() * 6.283, r: 6 + srnd() * 14 });
      s.tex = s.makeTex(st.theme);
      s.buildGrid(); s.flow();
    },
    // ---- 地面の質感（ノイズを焼き込んだ模様） ----
    makeTex: function (th) {
      var cv = document.createElement('canvas'); cv.width = cv.height = 128; var c = cv.getContext('2d'), i;
      var base = th === 'hosp' ? '#4a4f55' : th === 'mall' ? '#2f3134' : '#303337';
      c.fillStyle = base; c.fillRect(0, 0, 128, 128);
      for (i = 0; i < 1400; i++) { var v = Math.random(); c.fillStyle = v < 0.5 ? 'rgba(0,0,0,' + (0.08 + Math.random() * 0.12) + ')' : 'rgba(255,255,255,' + (0.03 + Math.random() * 0.06) + ')'; c.fillRect(Math.random() * 128, Math.random() * 128, 1 + Math.random() * 1.5, 1 + Math.random() * 1.5); }
      if (th === 'hosp') { c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1.5; for (i = 0; i <= 128; i += 32) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 128); c.moveTo(0, i); c.lineTo(128, i); c.stroke(); } }
      c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1; for (i = 0; i < 3; i++) { c.beginPath(); var x = Math.random() * 128, y = Math.random() * 128; c.moveTo(x, y); for (var q = 0; q < 5; q++) { x += Math.random() * 16 - 8; y += Math.random() * 16 - 4; c.lineTo(x, y); } c.stroke(); }
      var g = document.createElement('canvas'); g.width = g.height = 64; var gc = g.getContext('2d'); gc.fillStyle = '#1f2b1f'; gc.fillRect(0, 0, 64, 64); for (i = 0; i < 500; i++) { gc.fillStyle = Math.random() < 0.5 ? 'rgba(80,120,60,.35)' : 'rgba(0,0,0,.25)'; gc.fillRect(Math.random() * 64, Math.random() * 64, 1, 2 + Math.random() * 2); }
      var ctx = document.createElement('canvas').getContext('2d');
      return { ground: ctx.createPattern(cv, 'repeat'), grass: ctx.createPattern(g, 'repeat') };
    },
    addZ: function (ti, x, y, from) {
      var t = ZT[ti], z = { ti: ti, t: t, x: x, y: y, hp: t.hp, max: t.hp, r: t.r, bite: null, ph: Math.random() * 6, hit: 0, ang: -Math.PI / 2, cloth: from ? from.cloth : t.cloth, rise: 0, ox: 0, oy: 0, dev: (Math.random() - 0.5) * 0.9, helmet: from && from.helmet, cap: from && from.cap, gone: false, cd: Math.random(), stains: [] };
      for (var i = 0; i < 3; i++) z.stains.push([E.rnd(-3, 3), E.rnd(-5, 5), E.rnd(1.2, 2.6)]);
      this.zs.push(z); return z;
    },
    slots: function () {
      var zs = this.zs.slice().sort(function (a, b) { return b.t.hp - a.t.hp; });
      zs.forEach(function (z, i) { var r = 11 * Math.sqrt(i), a = i * 2.39996; z.ox = Math.cos(a) * r; z.oy = Math.sin(a) * r * 0.8; });
    },
    sy: function (wy) { return wy - this.camY + VT; },
    onDown: function (x, y, E) {
      var s = this;
      if (y >= BAR) { var i = Math.floor((x - 3) / 69.2); if (i >= 0 && i < 6) s.button(i, E); return; }
      s.drag = true; s.setFlag(x, y);
    },
    onMove: function (x, y, E) { if (this.drag && E.down && y < BAR) this.setFlag(x, y); },
    onUp: function () { this.drag = false; },
    setFlag: function (x, y) { var s = this; s.flag.x = Math.max(s.st.x0 + 6, Math.min(s.st.x1 - 6, x)); s.flag.y = Math.max(s.door.y + 34, Math.min(s.MH - 20, y - VT + s.camY)); },
    button: function (i, E) {
      var s = this;
      if (i === 5) { if (s.chargeCd <= 0 && s.zs.length) { s.charge = CHARGE_T; s.chargeCd = CHARGE_CD; E.sfx(110, 0.5, 'sawtooth', 0.07, 0.6); E.sfx(80, 0.6, 'sawtooth', 0.06, 0.8, 0.1); E.shake(4); E.text(210, BAR - 40, T({ ja: '突撃！', en: 'CHARGE!' }), '#ff6b6b', 30); } return; }
      var t = ZT[i];
      if (s.st.unlock.indexOf(i) < 0) { E.text(3 + i * 69.2 + 34, BAR - 12, T({ ja: 'まだ使えない', en: 'Locked' }), '#adb5bd', 14); return; }
      if (s.pts < t.cost) { E.text(3 + i * 69.2 + 34, BAR - 12, T({ ja: '肉が足りない', en: 'Need flesh' }), '#adb5bd', 14); return; }
      s.pts -= t.cost; var x = Math.max(s.st.x0 + 30, Math.min(s.st.x1 - 30, s.flag.x + E.rnd(-30, 30))), y = Math.min(s.MH - 10, s.camY + VH + 14);
      s.addZ(i, x, y); s.slots(); E.sfx(180, 0.18, 'sawtooth', 0.05, 0.7);
      E.text(x, s.sy(y) - 30, T({ ja: '援軍！', en: 'Backup!' }), '#a9e34b', 18);
    },
    // ---- 経路探索：旗までの距離の地図（障害物はよけ、こわせる物は遠回りより高くつく） ----
    buildGrid: function () {
      var s = this, C = Math.ceil(420 / GS), R = Math.ceil(s.MH / GS), cost = new Uint8Array(C * R), r, c, i, k;
      s.gc = C; s.gr = R;
      for (r = 0; r < R; r++) for (c = 0; c < C; c++) { var x = c * GS + 5, y = r * GS + 5; cost[r * C + c] = (x < s.st.x0 - 2 || x > s.st.x1 + 2 || y < s.door.y + s.door.h + 4) ? 0 : 1; }
      for (k = 0; k < s.obs.length; k++) {
        var o = s.obs[k]; if (o === s.door || (o.max && o.hp <= 0)) continue;
        var pad = 6, c0 = Math.max(0, Math.floor((o.x - pad) / GS)), c1 = Math.min(C - 1, Math.floor((o.x + o.w + pad) / GS)), r0 = Math.max(0, Math.floor((o.y - pad) / GS)), r1 = Math.min(R - 1, Math.floor((o.y + o.h + pad) / GS));
        for (r = r0; r <= r1; r++) for (c = c0; c <= c1; c++) { i = r * C + c; if (cost[i]) cost[i] = o.max ? 30 : 0; }
      }
      s.cost = cost; s.dirty = false;
    },
    flow: function () {
      var s = this, C = s.gc, R = s.gr, N = C * R, d = s.dist && s.dist.length === N ? s.dist : (s.dist = new Float64Array(N)), cost = s.cost; d.fill(1e9);
      var fc = Math.max(0, Math.min(C - 1, Math.floor(s.flag.x / GS))), fr = Math.max(0, Math.min(R - 1, Math.floor(s.flag.y / GS))), st = fr * C + fc;
      if (!cost[st]) { var best = -1, bd = 1e9; for (var rr = Math.max(0, fr - 6); rr <= Math.min(R - 1, fr + 6); rr++) for (var cc = Math.max(0, fc - 6); cc <= Math.min(C - 1, fc + 6); cc++) { var ii = rr * C + cc; if (cost[ii] === 1) { var dd = (rr - fr) * (rr - fr) + (cc - fc) * (cc - fc); if (dd < bd) { bd = dd; best = ii; } } } if (best < 0) return; st = best; }
      var hi = [], hv = [];
      var push = function (i, v) { hi.push(i); hv.push(v); var n = hi.length - 1; while (n > 0) { var p = (n - 1) >> 1; if (hv[p] <= hv[n]) break; var ti = hi[p], tv = hv[p]; hi[p] = hi[n]; hv[p] = hv[n]; hi[n] = ti; hv[n] = tv; n = p; } };
      var pop = function () { var top = hi[0], li = hi.pop(), lv = hv.pop(); if (hi.length) { hi[0] = li; hv[0] = lv; var n = 0, L = hi.length; for (;;) { var a = 2 * n + 1, b = a + 1, m = n; if (a < L && hv[a] < hv[m]) m = a; if (b < L && hv[b] < hv[m]) m = b; if (m === n) break; var ti = hi[m], tv = hv[m]; hi[m] = hi[n]; hv[m] = hv[n]; hi[n] = ti; hv[n] = tv; n = m; } } return top; };
      d[st] = 0; push(st, 0);
      var DX = [1, -1, 0, 0, 1, 1, -1, -1], DY = [0, 0, 1, -1, 1, -1, 1, -1];
      while (hi.length) {
        var cv = hv[0], i = pop(); if (cv > d[i]) continue;
        var r = (i / C) | 0, c = i - r * C;
        for (var k = 0; k < 8; k++) {
          var nr = r + DY[k], nc = c + DX[k]; if (nr < 0 || nr >= R || nc < 0 || nc >= C) continue;
          var ni = nr * C + nc, w = cost[ni]; if (!w) continue;
          if (k >= 4 && (!cost[r * C + nc] || !cost[nr * C + c])) continue;
          var nd = cv + (k >= 4 ? 1.414 : 1) * w; if (nd < d[ni]) { d[ni] = nd; push(ni, nd); }
        }
      }
    },
    // 旗へ向かう次の一歩の方向
    stepDir: function (z) {
      var s = this, C = s.gc, R = s.gr, c = Math.floor(z.x / GS), r = Math.floor(z.y / GS);
      if (c < 0 || r < 0 || c >= C || r >= R) return null;
      var d = s.dist, here = d[r * C + c], best = here, bx = 0, by = 0;
      if (here >= 1e9) { // いるマスが障害物の中：まわりで一番近いマス
        for (var rr = r - 2; rr <= r + 2; rr++) for (var cc = c - 2; cc <= c + 2; cc++) { if (rr < 0 || cc < 0 || rr >= R || cc >= C) continue; var v = d[rr * C + cc]; if (v < best) { best = v; bx = cc - c; by = rr - r; } }
        if (best >= 1e9) return null;
      } else {
        for (var k = -1; k <= 1; k++) for (var q = -1; q <= 1; q++) { if (!k && !q) continue; var nr = r + k, nc = c + q; if (nr < 0 || nc < 0 || nr >= R || nc >= C) continue; var w = d[nr * C + nc]; if (w < best) { best = w; bx = q; by = k; } }
        if (!bx && !by) return null;
      }
      var tx = (c + bx) * GS + 5 - z.x, ty = (r + by) * GS + 5 - z.y, m = Math.hypot(tx, ty) || 1;
      return { x: tx / m, y: ty / m, d: here };
    },
    // ---- 明るさ：街灯・懐中電灯・サーチライト・火・パトカーの灯り ----
    lit: function (x, y) {
      var s = this, i;
      for (i = 0; i < s.lamps.length; i++) { var l = s.lamps[i]; if (l.on && (l.x - x) * (l.x - x) + (l.y - y) * (l.y - y) < 95 * 95) return true; }
      for (i = 0; i < s.fires.length; i++) { var f = s.fires[i]; if ((f.x - x) * (f.x - x) + (f.y - y) * (f.y - y) < 80 * 80) return true; }
      for (i = 0; i < s.hs.length; i++) {
        var h = s.hs[i]; if (h.sl && s.inBeam(h, x, y)) return true; if (h.burnT > 0 && Math.hypot(h.x - x, h.y - y) < 100) return true;
        if (h.g && h.g.light && !(h.rl > 0)) { var d = Math.hypot(x - h.x, y - h.y); if (d < h.g.light && Math.abs(angd(Math.atan2(y - h.y, x - h.x), h.ang)) < 0.4) return true; }
      }
      return false;
    },
    inBeam: function (h, x, y) { var dx = x - h.x, dy = y - h.y, d = Math.hypot(dx, dy); if (d > 290 || d < 1) return false; return Math.abs(angd(Math.atan2(dy, dx), h.sl.a)) < 0.16 + 10 / d; },
    blood: function (x, y, n, sp) { for (var i = 0; i < n; i++) { var a = Math.random() * 6.283, v = E.rnd(15, sp || 70); this.parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: E.rnd(0.3, 0.7), sz: E.rnd(1.3, 2.8), c: Math.random() < 0.5 ? '#6e0000' : '#9c0f17', drop: 1 }); } },
    debris: function (x, y, n, col) { for (var i = 0; i < n; i++) { var a = Math.random() * 6.283, v = E.rnd(20, 120); this.parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: E.rnd(0.4, 0.8), sz: E.rnd(2, 4), c: col }); } },
    splat: function (x, y, r) { this.splats.push({ x: x, y: y, r: r, rot: Math.random() * 3, n: E.irnd(3, 7), seed: Math.random() * 10 }); if (this.splats.length > 160) this.splats.shift(); },
    body: function (o, zombie) { this.bodies.push({ x: o.x, y: o.y, ti: zombie ? o.ti : -1, cloth: o.cloth, skin: zombie ? o.t.skin : '#c9a789', hair: o.hair, s: o.r / 8, rot: Math.random() * 6.283, pool: 0 }); if (this.bodies.length > 80) this.bodies.shift(); },
    convert: function (h, E, quiet) {
      var s = this; if (h.dead) return; h.dead = true; s.inf++;
      var gain = h.k === 'civ' ? 3 : 5; s.pts = Math.min(60, s.pts + gain); E.addScore(h.k === 'civ' ? 100 : 250);
      s.blood(h.x, h.y, 18, 90); s.splat(h.x, h.y, 10);
      var z = s.addZ(0, h.x, h.y, h); z.rise = 0.9; if (h.k !== 'civ') { z.cloth = h.g.cloth; z.helmet = h.g.helmet; z.cap = h.g.cap; z.hp = z.max = 45; }
      s.slots();
      if (!quiet) E.text(h.x, s.sy(h.y) - 22, (h.k === 'civ' ? T({ ja: 'かみついた！', en: 'Bitten!' }) : T({ ja: '兵士がゾンビに！', en: 'Soldier turned!' })) + ' +' + gain, '#ff6b6b', 16);
      if (s.sfxT <= 0) { s.sfxT = 0.1; E.sfx(140, 0.25, 'sawtooth', 0.06, 0.5); E.sfx(90, 0.3, 'square', 0.04, 0.6, 0.08); }
      if (h.k === 'fire') s.explode(h.x, h.y, E);
    },
    explode: function (x, y, E) { // 火炎兵の燃料タンク
      var s = this; E.boom(0.45); E.shake(12); s.fires.push({ x: x, y: y, t: 6 });
      s.debris(x, y, 30, '#ffa94d'); s.debris(x, y, 20, '#ffe066');
      s.zs.forEach(function (z) { if (Math.hypot(z.x - x, z.y - y) < 75) { z.hp -= 60; z.hit = 0.2; if (z.hp <= 0 && !z.gone) s.killZ(z, E); } });
      s.hs.forEach(function (h) { if (!h.dead && !h.tower && Math.hypot(h.x - x, h.y - y) < 75) { h.dead = true; s.body(h); s.blood(h.x, h.y, 10); } });
      E.text(x, s.sy(y) - 30, T({ ja: '燃料タンク爆発！', en: 'Fuel tank blast!' }), '#ffa94d', 18);
    },
    burst: function (z, E) { // ブローターの破裂：感染ガスで人間をゾンビに、壁にも大ダメージ
      var s = this; if (z.gone) return; z.gone = true; E.boom(0.35); E.shake(9);
      s.gas.push({ x: z.x, y: z.y, t: 1.4 }); s.blood(z.x, z.y, 26, 150); s.splat(z.x, z.y, 18);
      for (var i = 0; i < 24; i++) { var a = Math.random() * 6.283, v = E.rnd(30, 140); s.parts.push({ x: z.x, y: z.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: E.rnd(0.5, 1), sz: E.rnd(3, 6), c: 'rgba(170,200,80,.7)', fire: 1 }); }
      var hit = 0; s.hs.forEach(function (h) { if (h.dead || h.tower) return; var d = Math.hypot(h.x - z.x, h.y - z.y); if (d < 72) { h.hp -= 75 * (1 - d / 140); h.bitten = 0.3; if (h.hp <= 0) { s.convert(h, E, true); hit++; } } });
      s.obs.forEach(function (o) { if (!o.max || o.hp <= 0) return; var nx = Math.max(o.x, Math.min(o.x + o.w, z.x)), ny = Math.max(o.y, Math.min(o.y + o.h, z.y)); if (Math.hypot(nx - z.x, ny - z.y) < 60) { o.hp -= 170; o.hurt = 0.3; if (o.hp <= 0) s.broke(o, E); } });
      if (s.apc && s.apc.hp > 0 && Math.hypot(s.apc.x - z.x, s.apc.y - z.y) < 70) { s.apc.hp -= 120; if (s.apc.hp <= 0) s.broke(s.apc, E); }
      E.text(z.x, s.sy(z.y) - 26, hit ? T({ ja: '破裂！ ', en: 'Burst! ' }) + hit + T({ ja: '人感染', en: ' infected' }) : T({ ja: '破裂！', en: 'Burst!' }), '#c0eb75', 17);
    },
    killZ: function (z, E) { if (z.gone) return; if (z.ti === 3) return this.burst(z, E); z.gone = true; this.blood(z.x, z.y, 14, 80); this.splat(z.x, z.y, z.r + 2); this.body(z, true); },
    shoot: function (h, z, dmg, E) {
      var s = this, hit = Math.random() < (h.k === 'snp' ? 0.95 : 0.85);
      var tx = z.x + (hit ? 0 : E.rnd(-18, 18)), ty = z.y + (hit ? 0 : E.rnd(-18, 18));
      s.tracers.push({ x1: h.x + Math.cos(h.ang) * 13, y1: h.y + Math.sin(h.ang) * 13, x2: tx, y2: ty, life: h.k === 'snp' ? 0.18 : 0.07, w: h.k === 'snp' ? 2.2 : 1.3 });
      h.flash = 0.06; s.parts.push({ x: h.x, y: h.y, vx: Math.cos(h.ang + 1.6) * E.rnd(30, 60), vy: Math.sin(h.ang + 1.6) * E.rnd(30, 60), life: 0.35, sz: 1.6, c: '#d4a017', casing: 1 });
      if (!hit) { for (var i = 0; i < 3; i++) s.parts.push({ x: tx, y: ty, vx: E.rnd(-50, 50), vy: E.rnd(-50, 50), life: 0.2, sz: 1.5, c: '#ffe8a3' }); }
      if (s.sfxT <= 0) { s.sfxT = 0.06; E.sfx(h.k === 'snp' ? 300 : E.rnd(800, 1200), h.k === 'snp' ? 0.25 : 0.04, h.k === 'snp' ? 'sawtooth' : 'square', h.k === 'snp' ? 0.06 : 0.02, 0.3); }
      if (hit) { z.hp -= dmg; z.hit = 0.15; s.blood(z.x, z.y, 4, 50); if (z.hp <= 0 && !z.gone) s.killZ(z, E); }
    },
    update: function (dt, E) {
      var s = this, i, j;
      s.t += dt; s.sfxT -= dt; s.pts = Math.min(60, s.pts + dt * 0.6);
      if (s.charge > 0) s.charge -= dt; if (s.chargeCd > 0) s.chargeCd -= dt;
      if (s.drag && E.down && E.py < BAR) s.setFlag(E.px, E.py);
      // 経路の地図を作り直す（旗が動いた・壁がこわれた）
      s.flowT -= dt;
      if (s.dirty) s.buildGrid();
      if (s.flowT <= 0 && (!s.lastFlag || Math.abs(s.lastFlag.x - s.flag.x) + Math.abs(s.lastFlag.y - s.flag.y) > 6 || s.reflow)) { s.flow(); s.flowT = 0.12; s.lastFlag = { x: s.flag.x, y: s.flag.y }; s.reflow = false; }
      // カメラ
      var cy = 0, n = s.zs.length; s.zs.forEach(function (z) { cy += z.y; }); cy = n ? cy / n : s.flag.y;
      var target = Math.max(0, Math.min(s.MH - VH, Math.min(cy, s.flag.y + 120) - VH * 0.62)); s.camY += (target - s.camY) * Math.min(1, dt * 2.5);
      for (i = 0; i < s.zs.length; i++) s.updZ(s.zs[i], dt, E);
      for (i = 0; i < s.zs.length; i++) { var a = s.zs[i]; if (a.gone) continue; for (j = i + 1; j < s.zs.length; j++) { var b = s.zs[j], dx = b.x - a.x, dy = b.y - a.y, rr = a.r + b.r - 3, d2 = dx * dx + dy * dy; if (d2 < rr * rr && d2 > 0.01) { var d = Math.sqrt(d2), p = (rr - d) / 2; a.x -= dx / d * p; a.y -= dy / d * p; b.x += dx / d * p; b.y += dy / d * p; } } }
      for (i = 0; i < s.hs.length; i++) if (!s.hs[i].dead) s.updH(s.hs[i], dt, E);
      if (s.apc && s.apc.hp > 0) s.updApc(s.apc, dt, E);
      // 酸の玉・酸だまり・ガス
      s.globs.forEach(function (g) {
        g.t += dt; if (g.t < g.dur) return; g.done = true;
        s.acid.push({ x: g.tx, y: g.ty, t: 3.5 }); for (var q = 0; q < 10; q++) s.parts.push({ x: g.tx, y: g.ty, vx: E.rnd(-60, 60), vy: E.rnd(-60, 60), life: 0.4, sz: 2.5, c: '#a9e34b' });
        s.hs.forEach(function (h) { if (!h.dead && Math.hypot(h.x - g.tx, h.y - g.ty) < 16) { h.hp -= 14; h.bitten = 0.2; if (h.hp <= 0) s.convert(h, E); } });
      }); s.globs = s.globs.filter(function (g) { return !g.done; });
      s.acid.forEach(function (a2) { a2.t -= dt; s.hs.forEach(function (h) { if (!h.dead && !h.tower && Math.hypot(h.x - a2.x, h.y - a2.y) < 20) { h.hp -= 7 * dt; h.bitten = 0.1; if (h.hp <= 0) s.convert(h, E); } }); }); s.acid = s.acid.filter(function (a2) { return a2.t > 0; });
      s.gas.forEach(function (g) { g.t -= dt; }); s.gas = s.gas.filter(function (g) { return g.t > 0; });
      var before = s.zs.length; s.zs = s.zs.filter(function (z) { return !z.gone; }); if (s.zs.length !== before) s.slots();
      s.hs = s.hs.filter(function (h) { return !h.dead; });
      s.bodies.forEach(function (b2) { if (b2.pool < 1) b2.pool += dt * 0.4; });
      s.parts.forEach(function (p) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.9; p.vy *= 0.9; if (p.life <= 0 && p.casing && s.splats.length < 160) s.splats.push({ x: p.x, y: p.y, casing: 1, rot: Math.random() * 3 }); }); s.parts = s.parts.filter(function (p) { return p.life > 0; }); if (s.parts.length > 600) s.parts.splice(0, s.parts.length - 600);
      s.tracers.forEach(function (t) { t.life -= dt; }); s.tracers = s.tracers.filter(function (t) { return t.life > 0; });
      s.fires.forEach(function (f) { f.t -= dt; if (Math.random() < dt * 20) s.parts.push({ x: f.x + E.rnd(-12, 12), y: f.y + E.rnd(-6, 6), vx: E.rnd(-8, 8), vy: E.rnd(-40, -20), life: 0.5, sz: E.rnd(2, 4), c: E.pick(['#ff922b', '#ffd43b', '#fa5252']), fire: 1 }); if (Math.random() < dt * 6) s.smoke.push({ x: f.x + E.rnd(-8, 8), y: f.y, r: 6, a: 0.35, vx: E.rnd(-6, 6) }); }); s.fires = s.fires.filter(function (f) { return f.t > 0; });
      s.smoke.forEach(function (m) { m.y -= 22 * dt; m.x += m.vx * dt; m.r += 14 * dt; m.a -= 0.12 * dt; }); s.smoke = s.smoke.filter(function (m) { return m.a > 0; });
      if (s.door.hp <= 0 && !s.won) {
        s.won = true; E.boom(0.5); E.shake(16); E.flash('#fff3b0', 0.4); s.debris(s.door.x + s.door.w / 2, s.door.y, 40, '#8a6a44');
        var ratio = s.inf / s.total, r = ratio >= 0.55 ? 3 : ratio >= 0.3 ? 2 : 1;
        E.text(210, 330, T({ ja: '避難所 陥落！', en: 'SHELTER OVERRUN!' }), '#a9e34b', 34);
        return E.stageClear(s.inf * 50 + Math.floor(Math.max(0, s.dawn - s.t)) * 10, r);
      }
      if (s.t >= s.dawn) { E.text(210, 330, T({ ja: '夜が明けた…', en: 'Dawn has come…' }), '#ffa94d', 30); return E.die({ x: 210, y: 400, color: '#ffa94d', soft: true }); }
      if (!s.zs.length && s.pts < 3) { var dy2 = s.sy(s.flag.y); return E.die({ x: s.flag.x, y: Math.max(VT + 40, Math.min(BAR - 40, dy2)), color: '#82c91e', soft: true }); }
    },
    blocked: function (z, py, px) {
      var s = this, hit = null, list = s.obs, k;
      for (k = 0; k <= list.length; k++) {
        var o = k < list.length ? list[k] : (s.apc && s.apc.hp > 0 ? { x: s.apc.x - s.apc.w / 2, y: s.apc.y - s.apc.h / 2, w: s.apc.w, h: s.apc.h, apc: s.apc } : null);
        if (!o || (o.max && o.hp <= 0)) continue;
        var nx = Math.max(o.x, Math.min(o.x + o.w, z.x)), ny = Math.max(o.y, Math.min(o.y + o.h, z.y)), dx = z.x - nx, dy = z.y - ny, d2 = dx * dx + dy * dy;
        if (d2 >= z.r * z.r) continue;
        if (d2 > 0.0001) { var d = Math.sqrt(d2); z.x = nx + dx / d * z.r; z.y = ny + dy / d * z.r; z.nx = dx / d; z.ny = dy / d; }
        else { z.nx = 0; z.ny = py <= o.y ? -1 : 1; if (py <= o.y) z.y = o.y - z.r; else if (py >= o.y + o.h) z.y = o.y + o.h + z.r; else if (px <= o.x) z.x = o.x - z.r; else z.x = o.x + o.w + z.r; }
        hit = o.apc ? o.apc : o;
      }
      return hit;
    },
    updZ: function (z, dt, E) {
      var s = this; if (z.gone) return; if (z.hit > 0) z.hit -= dt;
      if (z.rise > 0) { z.rise -= dt; return; }
      var t = z.t, ch = s.charge > 0 ? 1.5 : 1, dr = s.door, i;
      z.cd -= dt;
      if (z.bite) { var h = z.bite; if (h.dead || Math.hypot(z.x - h.x, z.y - h.y) > z.r + h.r + 8) z.bite = null; else { z.ph += dt * 4; z.ang = Math.atan2(h.y - z.y, h.x - z.x); h.hp -= t.dps * ch * dt; h.bitten = 0.25; if (Math.random() < dt * 8) s.blood(h.x, h.y, 2, 40); if (h.hp <= 0) s.convert(h, E); return; } }
      // 旗の近くにいる人間だけ襲う
      var leash = t.k === 'dog' ? 160 : t.k === 'spit' ? 170 : 130, sight = (t.k === 'spit' ? 130 : t.k === 'dog' ? 80 : 60) * (s.charge > 0 ? 1.4 : 1), tgt = null, bd = sight;
      for (i = 0; i < s.hs.length; i++) { var hh = s.hs[i]; if (hh.dead) continue; var d = Math.hypot(z.x - hh.x, z.y - hh.y), pref = t.k === 'spit' && hh.k !== 'civ' ? -40 : 0; if (d + pref < bd && Math.hypot(hh.x - s.flag.x, hh.y - s.flag.y) < leash) { bd = d + pref; tgt = hh; } }
      // スピッター：離れて酸をはく（近づきすぎない）
      if (t.k === 'spit' && tgt) {
        var dd0 = Math.hypot(tgt.x - z.x, tgt.y - z.y); z.ang = Math.atan2(tgt.y - z.y, tgt.x - z.x);
        if (z.cd <= 0 && dd0 < 130) { z.cd = 2.3 / ch; z.spitT = 0.25; s.globs.push({ x: z.x, y: z.y, tx: tgt.x + E.rnd(-6, 6), ty: tgt.y + E.rnd(-6, 6), t: 0, dur: Math.max(0.25, dd0 / 260) }); E.sfx(240, 0.12, 'sawtooth', 0.03, 1.6); }
        if (dd0 < 95) { z.ph += dt * 2; return; }
      }
      // ブローター：人間のそばで破裂
      if (t.k === 'bloat' && tgt && Math.hypot(tgt.x - z.x, tgt.y - z.y) < z.r + 16) return s.burst(z, E);
      var gx, gy, dir = null;
      if (tgt && t.k !== 'spit') {
        if (Math.hypot(tgt.x - z.x, tgt.y - z.y) < z.r + tgt.r + 3) { z.bite = tgt; return; }
        gx = tgt.x; gy = tgt.y;
      } else {
        gx = s.flag.x + z.ox; gy = s.flag.y + z.oy;
        if (Math.hypot(s.flag.x - z.x, s.flag.y - z.y) > 40) dir = s.stepDir(z);
      }
      // ドアをたたく
      if (dr.hp > 0 && z.y < dr.y + dr.h + z.r + 14 && z.x > dr.x - 8 && z.x < dr.x + dr.w + 8 && Math.hypot(s.flag.x - dr.x - dr.w / 2, s.flag.y - dr.y) < 120) {
        if (t.k === 'bloat') { dr.hp -= 170; return s.burst(z, E); }
        dr.hp -= t.dps * t.bar * ch * dt; dr.hurt = 0.12; z.ph += dt * 6; z.ang = -Math.PI / 2; if (Math.random() < dt * 3) s.debris(z.x, dr.y + dr.h, 1, dr.kind === 'shutter' ? '#adb5bd' : '#8a6a44'); if (Math.random() < dt * 0.8) E.shake(2); return;
      }
      // ブルートは近くの街灯をこわす
      if (t.k === 'brute') for (i = 0; i < s.lamps.length; i++) { var l = s.lamps[i]; if (l.on && Math.hypot(l.x - z.x, l.y - z.y) < z.r + 10) { l.hp -= t.dps * dt * 3; if (l.hp <= 0) { l.on = false; s.debris(l.x, l.y, 12, '#e9ecef'); E.sfx(1400, 0.12, 'square', 0.03, 0.3); E.text(l.x, s.sy(l.y) - 20, T({ ja: '街灯をこわした', en: 'Lamp smashed' }), '#ced4da', 14); } } }
      var dx, dy, dd;
      if (dir) { var dv = dir.d > 60 ? z.dev : 0, cs = Math.cos(dv), sn = Math.sin(dv); dx = dir.x * cs - dir.y * sn; dy = dir.x * sn + dir.y * cs; dd = 99; } // 一列にならないよう少しずつばらける
      else { dx = gx - z.x; dy = gy - z.y; dd = Math.hypot(dx, dy); if (dd < 3) { z.ph += dt * 1.5; return; } dx /= dd; dy /= dd; }
      var want = Math.atan2(dy, dx); z.ang += angd(want, z.ang) * Math.min(1, dt * 8);
      var sp = t.sp * (z.hit > 0 ? 0.45 : 1) * (s.charge > 0 ? 1.7 : 1) * Math.min(1, dd / 14 + 0.25);
      var px = z.x, py = z.y;
      z.x += dx * sp * dt; z.y += dy * sp * dt; z.ph += dt * sp * 0.28;
      var o = s.blocked(z, py, px);
      if (o && o.max && (dir ? dx * z.nx + dy * z.ny < -0.6 : dd > 20)) {
        if (t.k === 'bloat') return s.burst(z, E);
        o.hp -= t.dps * t.bar * ch * dt; o.hurt = 0.12;
        if (Math.random() < dt * 4) s.debris(z.x, z.y - 4, 1, o.kind === 'fence' ? '#adb5bd' : o.apc ? '#495057' : '#8a6a44');
        if (o.hp <= 0) s.broke(o, E);
      }
      z.x = Math.max(s.st.x0, Math.min(s.st.x1, z.x)); z.y = Math.max(dr.y + dr.h + z.r, Math.min(s.MH - 6, z.y));
    },
    broke: function (o, E) {
      var s = this;
      if (o.apc) { if (o.dead) return; o.dead = true; o.hp = 0; E.boom(0.6); E.shake(16); s.fires.push({ x: o.x, y: o.y, t: 12 }); s.debris(o.x, o.y, 40, '#ffa94d'); s.obs.push({ x: o.x - o.w / 2, y: o.y - o.h / 2, w: o.w, h: o.h, kind: 'wreck', hp: 0 }); s.dirty = true; s.reflow = true; E.text(o.x, s.sy(o.y) - 30, T({ ja: '装甲車を破壊！', en: 'Armored car wrecked!' }), '#ffd43b', 22); E.addScore(1000); return; }
      if (o === s.door || o.brk) return; o.brk = true;
      var cx = o.x + o.w / 2, cy = o.y; s.dirty = true; s.reflow = true;
      E.shake(8); E.boom(0.3); s.debris(cx, cy, 24, o.kind === 'fence' ? '#adb5bd' : '#8a6a44');
      E.text(cx, s.sy(cy) - 20, T(o.kind === 'fence' ? { ja: 'フェンス突破！', en: 'Fence down!' } : { ja: 'バリケード突破！', en: 'Barricade down!' }), '#ffd43b', 18); E.addScore(300);
    },
    updH: function (h, dt, E) {
      var s = this; if (h.bitten > 0) h.bitten -= dt; if (h.flash > 0) h.flash -= dt;
      if (h.k === 'civ') return s.updCiv(h, dt, E);
      if (h.sl) {
        var sl = h.sl; sl.t += dt;
        if (sl.lock && (sl.lock.gone || !s.inBeam(h, sl.lock.x, sl.lock.y) && Math.hypot(sl.lock.x - h.x, sl.lock.y - h.y) > 290)) sl.lock = null;
        if (sl.lock) { var da = angd(Math.atan2(sl.lock.y - h.y, sl.lock.x - h.x), sl.a); sl.a += Math.max(-0.9 * dt, Math.min(0.9 * dt, da)); if (Math.abs(da) > 0.5) sl.lock = null; }
        else { sl.a = sl.base + Math.sin(sl.t * 0.55) * sl.sw; for (var q = 0; q < s.zs.length; q++) if (s.inBeam(h, s.zs[q].x, s.zs[q].y)) { sl.lock = s.zs[q]; break; } }
      }
      if (h.k === 'fire') return s.updFire(h, dt, E);
      if (h.rl > 0) { h.rl -= dt; if (h.rl <= 0) h.mag = h.g.mag; return; }
      h.cd -= dt;
      var best = null, bs = 1e9, i;
      for (i = 0; i < s.zs.length; i++) {
        var z = s.zs[i]; if (z.rise > 0 || z.gone) continue;
        var d = Math.hypot(z.x - h.x, z.y - h.y); if (d > h.g.range) continue;
        var lit = s.lit(z.x, z.y), R = h.g.range * (lit ? 1 : 0.7);
        if (h.g.litOnly && !lit) continue;
        if (d > R) continue;
        if (h.arc && Math.abs(angd(Math.atan2(z.y - h.y, z.x - h.x), h.face)) > h.arc) continue;
        var sc = d - (z.ti === 4 ? 90 : 0); if (sc < bs) { bs = sc; best = z; }
      }
      if (!best) { if (!h.tower) { h.sweep += dt * 0.7; var base = h.arc ? h.face : Math.PI / 2; h.ang = base + Math.sin(h.sweep) * (h.arc ? h.arc * 0.8 : 1.2); } return; }
      h.ang = Math.atan2(best.y - h.y, best.x - h.x);
      if (h.cd <= 0) { h.cd = h.g.rate * E.rnd(0.85, 1.15); s.shoot(h, best, h.g.dmg, E); h.mag--; if (h.mag <= 0) h.rl = h.g.reload; }
    },
    updFire: function (h, dt, E) {
      var s = this, best = null, bd = 95, i;
      for (i = 0; i < s.zs.length; i++) { var z = s.zs[i], d = Math.hypot(z.x - h.x, z.y - h.y); if (d < bd && z.rise <= 0) { bd = d; best = z; } }
      if (h.burnT > 0) {
        h.burnT -= dt; if (best) { var da = angd(Math.atan2(best.y - h.y, best.x - h.x), h.ang); h.ang += Math.max(-2 * dt, Math.min(2 * dt, da)); }
        for (i = 0; i < 3; i++) { var a = h.ang + E.rnd(-0.35, 0.35), v = E.rnd(120, 190); s.parts.push({ x: h.x + Math.cos(h.ang) * 12, y: h.y + Math.sin(h.ang) * 12, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.45, sz: E.rnd(3, 6), c: E.pick(['#ff922b', '#ffd43b', '#fa5252', '#fff3bf']), fire: 1 }); }
        if (Math.random() < dt * 10) s.smoke.push({ x: h.x + Math.cos(h.ang) * 60, y: h.y + Math.sin(h.ang) * 60, r: 8, a: 0.25, vx: E.rnd(-6, 6) });
        s.zs.forEach(function (z) { var d2 = Math.hypot(z.x - h.x, z.y - h.y); if (d2 > 82) return; if (Math.abs(angd(Math.atan2(z.y - h.y, z.x - h.x), h.ang)) < 0.4) { z.hp -= 22 * dt; z.hit = 0.1; z.burn = 0.3; if (z.hp <= 0 && !z.gone) s.killZ(z, E); } });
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
      s.zs.forEach(function (z) { if (z.rise > 0 || z.gone) return; var d = Math.hypot(z.x - a.x, z.y - a.y), R = a.range * (s.lit(z.x, z.y) ? 1 : 0.6), sc = d - (z.ti === 4 ? 90 : 0); if (d < R && sc < bd) { bd = sc; best = z; } });
      if (best) { a.ang = Math.atan2(best.y - a.y, best.x - a.x); if (a.cd <= 0) { a.cd = a.rate; s.shoot({ x: a.x, y: a.y, ang: a.ang, k: 'apc' }, best, a.dmg, E); a.flash = 0.05; a.mag--; if (a.mag <= 0) a.rl = 3; } }
    },
    updCiv: function (h, dt, E) {
      var s = this; if (h.bitten > 0) { h.ph += dt * 10; return; }
      var nz = null, bd = 90; s.zs.forEach(function (z) { var d = Math.hypot(z.x - h.x, z.y - h.y); if (d < bd) { bd = d; nz = z; } });
      if (nz) {
        var dx = s.door.x + s.door.w / 2 - h.x, dy = s.door.y + s.door.h + 6 - h.y, d = Math.hypot(dx, dy) || 1, ax = (h.x - nz.x) / bd, ay = (h.y - nz.y) / bd;
        dx = dx / d * 0.7 + ax * 0.6; dy = dy / d * 0.7 + ay * 0.6; var m = Math.hypot(dx, dy) || 1;
        h.trip -= dt; if (h.trip < -1.4 && Math.random() < dt * 0.7) h.trip = 0.6;
        var fs = h.trip > 0 ? 4 : 21; h.x += dx / m * fs * dt; h.y += dy / m * fs * dt; h.run = 1; h.ph += dt * fs * 0.35; h.ang = Math.atan2(dy, dx);
        if (Math.hypot(h.x - s.door.x - s.door.w / 2, h.y - s.door.y - s.door.h - 6) < 14) { h.dead = true; s.saved++; E.text(h.x, s.sy(h.y) - 14, T({ ja: '逃げこまれた', en: 'Escaped' }), '#adb5bd', 13); }
      } else { h.run = 0; h.wt -= dt; if (h.wt <= 0) { h.wt = E.rnd(1, 3); var a = Math.random() * 6.283; h.vx = Math.cos(a) * 9; h.vy = Math.sin(a) * 9; h.ang = a; } h.x += h.vx * dt; h.y += h.vy * dt; h.ph += dt * 3; }
      h.x = Math.max(s.st.x0, Math.min(s.st.x1, h.x)); h.y = Math.max(s.door.y + 24, Math.min(s.MH - 10, h.y));
    },

    // ---------- 描画（真上から見た姿。体は向きに合わせて回る） ----------
    // 人の形：脚→胴（肩）→腕→頭。o: s（大きさ）, cloth, skin, hair, helmet, cap, pants, arms（'z'=前へのばす, 'gun', 'up', 'side'）, stains
    figure: function (c, x, y, ang, ph, o) {
      var s = o.s || 1, sw = Math.sin(ph) * 3.2 * s;
      c.save(); c.translate(x, y);
      c.fillStyle = 'rgba(0,0,0,.32)'; c.beginPath(); c.ellipse(2.5 * s, 3 * s, 8 * s, 7 * s, 0, 0, 6.283); c.fill();
      c.rotate(ang);
      c.fillStyle = o.pants || '#25232b'; c.beginPath(); c.ellipse(sw, -3 * s, 3.2 * s, 2.2 * s, 0, 0, 6.283); c.ellipse(-sw, 3 * s, 3.2 * s, 2.2 * s, 0, 0, 6.283); c.fill();
      var w = (o.wide || 1) * 7 * s;
      var arm = function (ax, ay, bx, by) { c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke(); };
      c.strokeStyle = o.skin; c.lineCap = 'round'; c.lineWidth = 2.6 * s * (o.wide || 1);
      if (o.arms === 'z') { arm(1 * s, -w + 1.5 * s, 10 * s + sw * 0.4, -w * 0.55); if (!o.oneArm) arm(1 * s, w - 1.5 * s, 10 * s - sw * 0.4, w * 0.55); }
      else if (o.arms === 'up') { arm(0, -w + 1.5 * s, 5 * s, -w - 3 * s + sw * 0.5); arm(0, w - 1.5 * s, 5 * s, w + 3 * s - sw * 0.5); }
      else if (o.arms === 'gun') { c.strokeStyle = o.cloth; arm(0, -w + 2 * s, 7 * s, -1.5 * s); arm(0, w - 2 * s, 9 * s, 1 * s); c.strokeStyle = '#141414'; c.lineWidth = 2.4 * s; arm(3 * s, 0.5 * s, (o.gunLen || 15) * s, 0.5 * s); }
      else { arm(-sw * 0.5, -w + 1 * s, -sw * 0.5 - 1 * s, -w - 1 * s); arm(sw * 0.5, w - 1 * s, sw * 0.5 - 1 * s, w + 1 * s); }
      var g = c.createLinearGradient(-4 * s, -w, 4 * s, w); g.addColorStop(0, o.cloth); g.addColorStop(1, 'rgba(0,0,0,.35)');
      c.fillStyle = o.cloth; c.beginPath(); c.ellipse(-0.5 * s, 0, 4.4 * s, w, 0, 0, 6.283); c.fill(); c.fillStyle = g; c.fill();
      if (o.vest) { c.fillStyle = o.vest; c.beginPath(); c.ellipse(-0.5 * s, 0, 3.4 * s, w * 0.72, 0, 0, 6.283); c.fill(); }
      if (o.tank) { c.fillStyle = '#7a2a1a'; c.beginPath(); c.roundRect(-8 * s, -4.5 * s, 4 * s, 4 * s, 1.5 * s); c.roundRect(-8 * s, 0.5 * s, 4 * s, 4 * s, 1.5 * s); c.fill(); }
      if (o.stains) { c.fillStyle = 'rgba(80,0,0,.75)'; o.stains.forEach(function (st) { c.beginPath(); c.arc(st[0] * s, st[1] * s, st[2] * s, 0, 6.283); c.fill(); }); }
      c.fillStyle = o.skin; c.beginPath(); c.arc(1 * s, 0, 3.9 * s, 0, 6.283); c.fill();
      if (o.hair) { c.fillStyle = o.hair; c.beginPath(); c.arc(0.2 * s, 0, 4 * s, Math.PI * 0.55, Math.PI * 1.45); c.fill(); }
      if (o.helmet) { c.fillStyle = o.helmet; c.beginPath(); c.arc(0.6 * s, 0, 4.6 * s, 0, 6.283); c.fill(); c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 1; c.stroke(); c.fillStyle = 'rgba(255,255,255,.12)'; c.beginPath(); c.arc(-0.6 * s, -1.4 * s, 2 * s, 0, 6.283); c.fill(); }
      if (o.cap) { c.fillStyle = o.cap; c.beginPath(); c.arc(0.4 * s, 0, 4.2 * s, 0, 6.283); c.fill(); c.fillRect(3 * s, -2.6 * s, 2.6 * s, 5.2 * s); }
      if (o.eyes) { c.fillStyle = '#ff2a2a'; c.fillRect(3.2 * s, -2 * s, 1.3 * s, 1.3 * s); c.fillRect(3.2 * s, 0.8 * s, 1.3 * s, 1.3 * s); }
      c.restore();
    },
    drawZType: function (c, ti, x, y, ang, ph, sc, z) {
      var t = ZT[ti], s = (sc || 1) * t.r / 8, white = z && z.hit > 0, skin = white ? '#fff' : t.skin, cloth = white ? '#fff' : (z ? z.cloth : t.cloth);
      if (t.k === 'dog') { // 犬：四つ足
        var sw = Math.sin(ph * 1.4) * 2.5 * s;
        c.save(); c.translate(x, y); c.fillStyle = 'rgba(0,0,0,.32)'; c.beginPath(); c.ellipse(2 * s, 3 * s, 11 * s, 5 * s, ang, 0, 6.283); c.fill(); c.rotate(ang);
        c.fillStyle = '#2b231e'; [[5, -3.6, 1], [5, 3.6, -1], [-5, -3.6, -1], [-5, 3.6, 1]].forEach(function (l) { c.beginPath(); c.ellipse((l[0] + sw * l[2]) * s, l[1] * s, 2.2 * s, 1.5 * s, 0, 0, 6.283); c.fill(); });
        c.strokeStyle = skin; c.lineWidth = 1.8 * s; c.beginPath(); c.moveTo(-8 * s, 0); c.quadraticCurveTo(-12 * s, Math.sin(ph * 2) * 3 * s, -14 * s, Math.sin(ph * 2) * 4 * s); c.stroke();
        c.fillStyle = skin; c.beginPath(); c.ellipse(0, 0, 8.5 * s, 3.6 * s, 0, 0, 6.283); c.fill();
        c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(0, 1 * s, 8 * s, 2 * s, 0, 0, 6.283); c.fill();
        c.fillStyle = '#d9d2c2'; for (var rb = -3; rb <= 3; rb += 2) c.fillRect(rb * s, -2.6 * s, 0.8 * s, 2.2 * s); // あばら
        c.fillStyle = 'rgba(120,0,0,.8)'; c.beginPath(); c.arc(-2 * s, 1 * s, 1.8 * s, 0, 6.283); c.fill();
        c.fillStyle = skin; c.beginPath(); c.arc(9 * s, 0, 3.4 * s, 0, 6.283); c.fill(); c.beginPath(); c.ellipse(12.5 * s, 0, 2.6 * s, 1.7 * s, 0, 0, 6.283); c.fill();
        c.beginPath(); c.moveTo(8 * s, -2.5 * s); c.lineTo(6 * s, -5 * s); c.lineTo(9.5 * s, -3 * s); c.moveTo(8 * s, 2.5 * s); c.lineTo(6 * s, 5 * s); c.lineTo(9.5 * s, 3 * s); c.fill();
        c.fillStyle = '#ff2a2a'; c.fillRect(10 * s, -1.8 * s, 1.2 * s, 1.2 * s); c.fillRect(10 * s, 0.7 * s, 1.2 * s, 1.2 * s);
        c.restore(); return;
      }
      if (t.k === 'bloat') { // ふくれた体：おおきな腹とできもの
        var pulse = 1 + Math.sin(ph * 0.8) * 0.05;
        this.figure(c, x, y, ang, ph, { s: s * 0.8, cloth: cloth, skin: skin, arms: 'side', pants: '#2b2a22' });
        c.save(); c.translate(x, y); c.rotate(ang);
        var gg = c.createRadialGradient(-1 * s, -2 * s, 1, 0, 0, 9 * s * pulse); gg.addColorStop(0, white ? '#fff' : '#d4cf86'); gg.addColorStop(1, white ? '#fff' : '#7d7a3e');
        c.fillStyle = gg; c.beginPath(); c.arc(-0.5 * s, 0, 8.6 * s * pulse, 0, 6.283); c.fill();
        c.fillStyle = 'rgba(190,220,90,.75)'; [[-3, -4, 1.8], [2, 4, 1.4], [-4, 3, 1.2], [1, -5, 1.1], [3, 0, 1.6]].forEach(function (p) { c.beginPath(); c.arc(p[0] * s, p[1] * s, p[2] * s, 0, 6.283); c.fill(); });
        c.fillStyle = skin; c.beginPath(); c.arc(6.5 * s, 0, 3 * s, 0, 6.283); c.fill(); c.fillStyle = '#ff2a2a'; c.fillRect(8 * s, -1.6 * s, 1.1 * s, 1.1 * s); c.fillRect(8 * s, 0.6 * s, 1.1 * s, 1.1 * s);
        c.restore(); return;
      }
      if (t.k === 'spit') { // 前かがみ・のどが緑に光る
        this.figure(c, x, y, ang, ph, { s: s, cloth: cloth, skin: skin, arms: 'side', eyes: 1, stains: z && z.stains, pants: '#23281f' });
        c.save(); c.translate(x, y); c.rotate(ang);
        var glow = (z && z.spitT > 0) ? 1 : 0.55 + Math.sin(ph) * 0.2; if (z && z.spitT > 0) z.spitT -= 1 / 60;
        c.fillStyle = 'rgba(169,227,75,' + (0.35 * glow) + ')'; c.beginPath(); c.arc(4 * s, 0, 6 * s, 0, 6.283); c.fill();
        c.fillStyle = 'rgba(192,235,117,' + glow + ')'; c.beginPath(); c.arc(3.8 * s, 0, 2.2 * s, 0, 6.283); c.fill();
        c.fillStyle = '#a9e34b'; c.fillRect(6.5 * s, -0.5 * s, 2.5 * s + Math.sin(ph * 2) * s, 1 * s);
        c.restore(); return;
      }
      if (t.k === 'brute') {
        this.figure(c, x, y, ang, ph, { s: s * 0.95, wide: 1.45, cloth: cloth, skin: skin, arms: 'z', eyes: 1, stains: z && z.stains, pants: '#1d1f24' });
        c.save(); c.translate(x, y); c.rotate(ang); c.strokeStyle = 'rgba(140,20,20,.8)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-3 * s, -6 * s); c.lineTo(1 * s, -3 * s); c.moveTo(-2 * s, 5 * s); c.lineTo(2 * s, 7 * s); c.stroke(); c.restore(); return;
      }
      this.figure(c, x, y, ang, ph, { s: s, cloth: cloth, skin: skin, arms: 'z', eyes: 1, stains: z && z.stains, oneArm: z && z.limb, helmet: z && z.helmet, cap: z && z.cap, pants: '#25232b' });
    },
    drawFlag: function (c, x, y) { c.strokeStyle = '#e9ecef'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 24); c.stroke(); c.fillStyle = '#c92a2a'; c.beginPath(); c.moveTo(x, y - 24); c.lineTo(x + 17, y - 19); c.lineTo(x + 2, y - 13); c.lineTo(x, y - 13); c.fill(); c.fillStyle = '#300'; c.fillRect(x + 4, y - 21, 3, 3); },
    drawHuman: function (c, h, E) {
      var s = this, k = h.k;
      if (k === 'civ') { s.figure(c, h.x + (h.bitten > 0 ? E.rnd(-1, 1) : 0), h.y, h.ang || 0, h.ph || 0, { cloth: h.cloth, skin: '#e0bc98', hair: h.hair, arms: h.run || h.bitten > 0 ? 'up' : 'side', pants: '#2c3440' }); return; }
      if (h.tower) { c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(h.x - 15, h.y - 11, 34, 30); c.fillStyle = '#4a4f58'; c.fillRect(h.x - 18, h.y - 14, 36, 30); c.strokeStyle = '#6c727c'; c.lineWidth = 2; c.strokeRect(h.x - 18, h.y - 14, 36, 30); c.fillStyle = '#e9ecef'; c.beginPath(); c.arc(h.x + Math.cos(h.sl.a) * 12, h.y + Math.sin(h.sl.a) * 12, 4, 0, 6.283); c.fill(); }
      var g = h.g;
      s.figure(c, h.x, h.y, h.ang, h.ph || 0, { cloth: h.bitten > 0 ? '#b54a4a' : g.cloth, skin: '#d9b08c', helmet: g.helmet, cap: g.cap, arms: k === 'fire' ? 'gun' : 'gun', gunLen: k === 'snp' ? 19 : k === 'fire' ? 12 : 14, vest: k === 'sol' || k === 'snp' ? '#2f3a26' : k === 'cop' ? '#11151d' : null, tank: k === 'fire', pants: '#1c2430' });
      if (h.flash > 0) { c.fillStyle = '#ffe27a'; c.beginPath(); c.arc(h.x + Math.cos(h.ang) * 16, h.y + Math.sin(h.ang) * 16, 4.5, 0, 6.283); c.fill(); }
      if (k !== 'civ' && h.rl > 0 && k !== 'fire' && g.reload) { c.strokeStyle = '#ffd43b'; c.lineWidth = 2.5; c.beginPath(); c.arc(h.x, h.y - 18, 6, -Math.PI / 2, -Math.PI / 2 + 6.283 * (1 - h.rl / g.reload)); c.stroke(); }
    },
    drawGround: function (c, E) {
      var s = this, th = s.st.theme, y0 = s.camY - 20, y1 = s.camY + VH + 20, y;
      c.fillStyle = s.tex.ground; c.fillRect(0, y0, 420, y1 - y0);
      if (th === 'town') {
        c.fillStyle = s.tex.grass; c.fillRect(0, y0, 44, y1 - y0); c.fillRect(376, y0, 44, y1 - y0);
        c.fillStyle = 'rgba(120,120,120,.35)'; c.fillRect(44, y0, 16, y1 - y0); c.fillRect(360, y0, 16, y1 - y0);
        c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1; for (y = Math.floor(y0 / 24) * 24; y < y1; y += 24) { c.beginPath(); c.moveTo(44, y); c.lineTo(60, y); c.moveTo(360, y); c.lineTo(376, y); c.stroke(); }
        c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(60, y0, 3, y1 - y0); c.fillRect(357, y0, 3, y1 - y0);
        c.fillStyle = 'rgba(215,180,70,.35)'; for (y = Math.floor(y0 / 46) * 46; y < y1; y += 46) c.fillRect(208, y, 4, 24);
      } else if (th === 'hosp') {
        c.fillStyle = 'rgba(255,255,255,.1)'; for (y = Math.floor(y0 / 300) * 300 + 120; y < y1; y += 300) { c.fillRect(200, y, 20, 60); c.fillRect(180, y + 20, 60, 20); }
        c.fillStyle = s.tex.grass; c.fillRect(0, y0, 18, y1 - y0); c.fillRect(402, y0, 18, y1 - y0);
      } else {
        c.strokeStyle = 'rgba(235,235,220,.28)'; c.lineWidth = 1.5;
        for (y = Math.floor(y0 / 140) * 140; y < y1; y += 140) { for (var px = 30; px < 400; px += 42) { c.beginPath(); c.moveTo(px, y); c.lineTo(px, y + 50); c.stroke(); } c.beginPath(); c.moveTo(30, y + 50); c.lineTo(400, y + 50); c.stroke(); }
      }
      s.deco.forEach(function (d) {
        if (d.y < y0 - 30 || d.y > y1 + 30) return;
        c.save(); c.translate(d.x, d.y); c.rotate(d.a);
        if (d.k === 0) { c.fillStyle = 'rgba(10,10,10,.35)'; c.beginPath(); c.ellipse(0, 0, d.r, d.r * 0.6, 0, 0, 6.283); c.fill(); }      // 油じみ
        else if (d.k === 1) { c.fillStyle = 'rgba(230,230,230,.35)'; c.fillRect(-5, -3, 10, 6); }                                         // 紙くず
        else if (d.k === 2) { c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 1; c.beginPath(); c.moveTo(-d.r, 0); c.lineTo(-d.r / 3, 3); c.lineTo(d.r / 3, -2); c.lineTo(d.r, 2); c.stroke(); } // ひび
        else if (d.k === 3 && s.st.theme !== 'hosp') { c.fillStyle = '#2a2c30'; c.beginPath(); c.arc(0, 0, 7, 0, 6.283); c.fill(); c.strokeStyle = 'rgba(255,255,255,.12)'; c.stroke(); } // マンホール
        else { c.fillStyle = 'rgba(110,80,50,.45)'; c.fillRect(-7, -2, 14, 4); }
        c.restore();
      });
      if (y0 < 230) {
        var st = s.st, dr = s.door;
        c.fillStyle = '#0f1114'; c.fillRect(0, 0, 420, dr.y);
        var bc = st.theme === 'hosp' ? '#bfc5cb' : st.theme === 'mall' ? '#3a3f4a' : '#585e66';
        c.fillStyle = bc; c.fillRect(30, 20, 360, dr.y - 20); c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(30, dr.y - 24, 360, 24);
        c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = 1; for (var by = 26; by < dr.y - 24; by += 8) { c.beginPath(); c.moveTo(30, by); c.lineTo(390, by); c.stroke(); }
        c.fillStyle = 'rgba(255,214,102,.55)'; for (var wx = 50; wx < 380; wx += 34) { if (wx > dr.x - 20 && wx < dr.x + dr.w + 10) continue; c.fillRect(wx, 60, 16, 18); c.fillRect(wx, 104, 16, 18); }
        if (st.theme === 'hosp') { c.fillStyle = '#e03131'; c.fillRect(202, 34, 16, 44); c.fillRect(188, 48, 44, 16); }
        if (st.theme === 'mall') { c.shadowColor = '#ff6b9a'; c.shadowBlur = 12; E.outlined(c, 'MALL', 210, 56, 30, '#ff8fb1'); c.shadowBlur = 0; }
        E.outlined(c, T(st.bld), 210, st.theme === 'mall' ? 92 : st.theme === 'hosp' ? 100 : 60, 15, '#fff');
        var k = Math.max(0, dr.hp) / dr.max;
        if (dr.hp > 0) {
          c.fillStyle = dr.kind === 'shutter' ? '#6c757d' : k > 0.5 ? '#6e5034' : k > 0.25 ? '#5e4228' : '#43301e'; c.fillRect(dr.x + (dr.hurt > 0 ? E.rnd(-1, 1) : 0), dr.y - 30, dr.w, 30 + dr.h);
          c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 1.5; for (var ly = dr.y - 24; ly < dr.y + dr.h; ly += dr.kind === 'shutter' ? 5 : 10) { c.beginPath(); c.moveTo(dr.x, ly); c.lineTo(dr.x + dr.w, ly); c.stroke(); }
          if (k < 0.6) { c.strokeStyle = '#111'; c.lineWidth = 2; c.beginPath(); c.moveTo(dr.x + 20, dr.y - 20); c.lineTo(dr.x + 35, dr.y - 5); c.lineTo(dr.x + 28, dr.y + 8); c.stroke(); }
          if (k < 0.85) { c.fillStyle = 'rgba(90,0,0,.6)'; c.fillRect(dr.x + dr.w * 0.6, dr.y - 6, 10, 18); }
          if (dr.hurt > 0) dr.hurt -= 1 / 60;
        } else { c.fillStyle = '#000'; c.fillRect(dr.x, dr.y - 30, dr.w, 30 + dr.h); }
      }
    },
    drawObs: function (c, o, E) {
      var s = this;
      if (o.max && o.hp <= 0) { if (o === s.door) return; c.fillStyle = 'rgba(60,40,25,.8)'; for (var bx = o.x; bx < o.x + o.w; bx += 14) { c.save(); c.translate(bx + 6, o.y + 8 + (bx % 3) * 2); c.rotate((bx % 5) - 2); c.fillRect(-6, -2, 12, 4); c.restore(); } return; }
      if (o === s.door) return;
      var jx = o.hurt > 0 ? E.rnd(-1, 1) : 0; if (o.hurt > 0) o.hurt -= 1 / 60;
      c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(o.x + 4, o.y + 5, o.w, o.h);
      if (o.kind === 'house') {
        c.fillStyle = o.col; c.fillRect(o.x, o.y, o.w, o.h); c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(o.x, o.y, o.w / 2, o.h);
        c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1; for (var ry = o.y + 4; ry < o.y + o.h; ry += 6) { c.beginPath(); c.moveTo(o.x, ry); c.lineTo(o.x + o.w, ry); c.stroke(); }
        c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(o.x + o.w / 2 - 1, o.y, 2, o.h);
      } else if (o.kind === 'car' || o.kind === 'police' || o.kind === 'amb' || o.kind === 'wreck') {
        var col = o.kind === 'police' ? '#e9ecef' : o.kind === 'amb' ? '#f1f3f5' : o.kind === 'wreck' ? '#2a2420' : o.col, vert = o.h > o.w;
        var g = vert ? c.createLinearGradient(o.x, 0, o.x + o.w, 0) : c.createLinearGradient(0, o.y, 0, o.y + o.h); g.addColorStop(0, col); g.addColorStop(0.5, 'rgba(255,255,255,.25)'); g.addColorStop(1, col);
        c.fillStyle = col; c.beginPath(); c.roundRect(o.x, o.y, o.w, o.h, 6); c.fill(); c.fillStyle = g; c.globalAlpha = 0.35; c.fill(); c.globalAlpha = 1;
        c.fillStyle = o.kind === 'wreck' ? '#111' : '#16222c';
        if (vert) { c.fillRect(o.x + 4, o.y + o.h * 0.2, o.w - 8, o.h * 0.2); c.fillRect(o.x + 4, o.y + o.h * 0.7, o.w - 8, o.h * 0.12); } else { c.fillRect(o.x + o.w * 0.2, o.y + 4, o.w * 0.2, o.h - 8); c.fillRect(o.x + o.w * 0.7, o.y + 4, o.w * 0.12, o.h - 8); }
        if (o.kind === 'police') { c.fillStyle = '#111'; c.fillRect(o.x + o.w * 0.45, o.y, o.w * 0.12, o.h); var on = Math.sin(E.t * 14) > 0; c.fillStyle = on ? '#ff3b3b' : '#3b6bff'; c.fillRect(o.x + o.w * 0.47, o.y + 3, 4, o.h / 2 - 3); c.fillStyle = on ? '#3b6bff' : '#ff3b3b'; c.fillRect(o.x + o.w * 0.47, o.y + o.h / 2, 4, o.h / 2 - 3); }
        if (o.kind === 'amb') { c.fillStyle = '#e03131'; c.fillRect(o.x + o.w / 2 - 2, o.y + o.h * 0.45, 4, 12); c.fillRect(o.x + o.w / 2 - 6, o.y + o.h * 0.45 + 4, 12, 4); }
      } else if (o.kind === 'sand') {
        for (var sy = o.y; sy < o.y + o.h - 2; sy += 8) for (var sx = o.x + ((sy - o.y) % 16 ? 6 : 0); sx < o.x + o.w - 4; sx += 12) { var sg = c.createLinearGradient(0, sy, 0, sy + 9); sg.addColorStop(0, '#b3a06d'); sg.addColorStop(1, '#6f6240'); c.fillStyle = sg; c.beginPath(); c.ellipse(sx + 6, sy + 4, 6.5, 4.5, 0, 0, 6.283); c.fill(); c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1; c.stroke(); }
      } else if (o.kind === 'fence') {
        c.strokeStyle = '#8d959c'; c.lineWidth = 1; c.beginPath(); for (var fx = o.x; fx < o.x + o.w; fx += 7) { c.moveTo(fx + jx, o.y); c.lineTo(fx + 7 + jx, o.y + o.h); c.moveTo(fx + 7 + jx, o.y); c.lineTo(fx + jx, o.y + o.h); } c.stroke(); c.fillStyle = '#6c757d'; for (var pf = o.x; pf <= o.x + o.w; pf += 38) c.fillRect(pf - 2, o.y - 2, 4, o.h + 4);
      } else {
        var mb = o.kind === 'mbar'; c.fillStyle = mb ? '#495057' : '#5e4630'; c.fillRect(o.x + jx, o.y, o.w, o.h);
        c.fillStyle = mb ? '#5c636a' : '#7d5f3e'; for (var px = o.x + 2; px < o.x + o.w - 2; px += 12) c.fillRect(px + jx, o.y - 3, 8, o.h + 6);
        c.strokeStyle = '#bdbdbd'; c.lineWidth = 1; c.beginPath(); for (var wx = o.x; wx < o.x + o.w; wx += 6) { c.moveTo(wx + jx, o.y - 4); c.lineTo(wx + 3 + jx, o.y - 7); } c.stroke();
      }
      if (o.max && o.hp < o.max) { c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(o.x + 10, o.y + o.h + 3, o.w - 20, 3); c.fillStyle = o.hp / o.max > 0.5 ? '#ffd43b' : '#ff922b'; c.fillRect(o.x + 10, o.y + o.h + 3, (o.w - 20) * o.hp / o.max, 3); }
    },
    drawApc: function (c, a, E) {
      var jx = a.hurt > 0 ? E.rnd(-1.5, 1.5) : 0; if (a.hurt > 0) a.hurt -= 1 / 60;
      c.save(); c.translate(a.x + jx, a.y);
      c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(-a.w / 2 + 5, -a.h / 2 + 6, a.w, a.h);
      c.fillStyle = '#1b1b1b'; for (var i = -1; i <= 1; i++) { c.fillRect(i * 24 - 7, -a.h / 2 - 4, 14, 7); c.fillRect(i * 24 - 7, a.h / 2 - 3, 14, 7); }
      var g = c.createLinearGradient(0, -a.h / 2, 0, a.h / 2); g.addColorStop(0, '#5d6e44'); g.addColorStop(1, '#3a4630');
      c.fillStyle = g; c.beginPath(); c.roundRect(-a.w / 2, -a.h / 2, a.w, a.h, 6); c.fill();
      c.strokeStyle = 'rgba(0,0,0,.4)'; c.strokeRect(-a.w / 2 + 6, -a.h / 2 + 6, a.w - 12, a.h - 12);
      c.rotate(a.ang); c.fillStyle = '#2b3420'; c.beginPath(); c.arc(0, 0, 11, 0, 6.283); c.fill(); c.fillStyle = '#111'; c.fillRect(6, -2, 24, 4);
      if (a.flash > 0) { c.fillStyle = '#ffe27a'; c.beginPath(); c.arc(32, 0, 5, 0, 6.283); c.fill(); }
      c.restore();
      c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(a.x - 34, a.y - a.h / 2 - 12, 68, 4); c.fillStyle = '#ff922b'; c.fillRect(a.x - 34, a.y - a.h / 2 - 12, 68 * a.hp / a.max, 4);
    },
    darkness: function (c, E) {
      var s = this; if (!s.dk) { s.dk = document.createElement('canvas'); s.dk.width = 420; s.dk.height = VH; s.dc = s.dk.getContext('2d'); }
      var d = s.dc, left = s.dawn - s.t, base = left < 30 ? 0.35 + 0.22 * left / 30 : 0.57;
      d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, 420, VH); d.fillStyle = 'rgba(3,6,18,' + base + ')'; d.fillRect(0, 0, 420, VH);
      d.globalCompositeOperation = 'destination-out';
      var hole = function (x, y, r, a) { var yy = y - s.camY; if (yy < -r || yy > VH + r) return; var g = d.createRadialGradient(x, yy, 2, x, yy, r); g.addColorStop(0, 'rgba(0,0,0,' + a + ')'); g.addColorStop(1, 'rgba(0,0,0,0)'); d.fillStyle = g; d.fillRect(x - r, yy - r, r * 2, r * 2); };
      var cone = function (x, y, a, r, w, al) { var yy = y - s.camY; if (yy < -r || yy > VH + r) return; d.save(); d.beginPath(); d.moveTo(x, yy); d.arc(x, yy, r, a - w, a + w); d.closePath(); d.clip(); var g = d.createRadialGradient(x, yy, 6, x, yy, r); g.addColorStop(0, 'rgba(0,0,0,' + al + ')'); g.addColorStop(1, 'rgba(0,0,0,0)'); d.fillStyle = g; d.fillRect(x - r, yy - r, r * 2, r * 2); d.restore(); };
      s.lamps.forEach(function (l) { if (l.on) hole(l.x, l.y, 105, 0.85); });
      s.fires.forEach(function (f) { hole(f.x, f.y, 95 + Math.sin(E.t * 20) * 5, 0.85); });
      s.obs.forEach(function (o) { if (o.kind === 'police') hole(o.x + o.w / 2, o.y + o.h / 2, 70, 0.5); });
      s.acid.forEach(function (a) { hole(a.x, a.y, 30, 0.35); });
      s.hs.forEach(function (h) {
        if (h.flash > 0 || h.burnT > 0) hole(h.x, h.y, h.burnT > 0 ? 110 : 60, 0.7);
        if (h.g && h.g.light && !(h.rl > 0)) cone(h.x, h.y, h.ang, h.g.light, 0.4, 0.75);
        if (h.sl) cone(h.x, h.y, h.sl.a, 300, 0.17, 0.95);
      });
      if (s.apc && s.apc.hp > 0) cone(s.apc.x, s.apc.y, s.apc.ang, 150, 0.3, 0.6);
      hole(s.door.x + s.door.w / 2, s.door.y - 40, 140, 0.6);
      c.drawImage(s.dk, 0, VT, 420, VH);
      if (left < 40) { c.fillStyle = 'rgba(255,150,80,' + (0.18 * (1 - left / 40)) + ')'; c.fillRect(0, VT, 420, VH); }
      s.hs.forEach(function (h) { if (!h.sl) return; var yy = h.y - s.camY + VT; c.save(); c.globalCompositeOperation = 'lighter'; c.beginPath(); c.moveTo(h.x, yy); c.arc(h.x, yy, 290, h.sl.a - 0.16, h.sl.a + 0.16); c.closePath(); c.fillStyle = h.sl.lock ? 'rgba(255,120,90,.12)' : 'rgba(255,245,200,.08)'; c.fill(); c.restore(); });
    },
    draw: function (c, E) {
      var s = this; if (!s.st) return;
      c.fillStyle = '#0b0d10'; c.fillRect(0, 0, 420, 720);
      c.save(); c.beginPath(); c.rect(0, VT, 420, VH); c.clip();
      c.translate(0, VT - s.camY);
      s.drawGround(c, E);
      s.splats.forEach(function (p) {
        if (p.casing) { c.fillStyle = '#b8901a'; c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.fillRect(-1.5, -0.7, 3, 1.4); c.restore(); return; }
        c.fillStyle = 'rgba(85,0,0,.62)'; c.beginPath(); c.ellipse(p.x, p.y + 3, p.r, p.r * 0.7, p.rot, 0, 6.283); c.fill();
        for (var i = 0; i < p.n; i++) { var a = p.rot + i * 1.7 + p.seed, rr = p.r * (1.1 + (i % 3) * 0.25); c.beginPath(); c.arc(p.x + Math.cos(a) * rr, p.y + 3 + Math.sin(a) * rr * 0.8, 1.2 + (i % 2), 0, 6.283); c.fill(); }
      });
      s.acid.forEach(function (a) { c.fillStyle = 'rgba(150,210,60,' + Math.min(0.5, a.t * 0.2) + ')'; c.beginPath(); c.ellipse(a.x, a.y, 18, 13, 0, 0, 6.283); c.fill(); });
      s.bodies.forEach(function (b) {
        c.fillStyle = 'rgba(80,0,0,.55)'; c.beginPath(); c.ellipse(b.x + 2, b.y + 2, 6 + b.pool * 9 * b.s, 4 + b.pool * 6 * b.s, b.rot, 0, 6.283); c.fill();
        c.save(); c.translate(b.x, b.y); c.rotate(b.rot); c.scale(b.s, b.s); c.globalAlpha = 0.9;
        if (b.ti === 1) { c.fillStyle = b.skin; c.beginPath(); c.ellipse(0, 0, 8, 3.5, 0, 0, 6.283); c.fill(); c.beginPath(); c.arc(9, 2, 3, 0, 6.283); c.fill(); }
        else { c.fillStyle = '#25232b'; c.fillRect(-11, -3, 6, 2.5); c.fillRect(-11, 1, 7, 2.5); c.fillStyle = b.cloth; c.beginPath(); c.ellipse(-2, 0, 6.5, 4.6, 0, 0, 6.283); c.fill(); c.strokeStyle = b.skin; c.lineWidth = 2.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -4); c.lineTo(4, -8); c.moveTo(1, 4); c.lineTo(7, 5); c.stroke(); c.fillStyle = b.skin; c.beginPath(); c.arc(6, 0, 3.6, 0, 6.283); c.fill(); if (b.hair) { c.fillStyle = b.hair; c.beginPath(); c.arc(6.5, 0, 3.7, -1.2, 1.2); c.fill(); } }
        c.restore();
      });
      s.fires.forEach(function (f) { c.fillStyle = 'rgba(20,10,5,.7)'; c.beginPath(); c.ellipse(f.x, f.y + 4, 22, 12, 0, 0, 6.283); c.fill(); });
      s.lamps.forEach(function (l) { c.fillStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.arc(l.x + 2, l.y + 2, 4, 0, 6.283); c.fill(); c.fillStyle = '#5c636a'; c.beginPath(); c.arc(l.x, l.y, 3.5, 0, 6.283); c.fill(); c.fillStyle = l.on ? '#fff3bf' : '#343a40'; c.beginPath(); c.arc(l.x, l.y, 2, 0, 6.283); c.fill(); if (!l.on) { c.fillStyle = 'rgba(220,220,220,.4)'; c.fillRect(l.x - 6, l.y + 4, 3, 2); c.fillRect(l.x + 4, l.y - 5, 2, 2); } });
      s.obs.forEach(function (o) { if (o.y + o.h > s.camY - 40 && o.y < s.camY + VH + 40) s.drawObs(c, o, E); });
      var ents = [];
      s.hs.forEach(function (h) { if (h.y > s.camY - 40 && h.y < s.camY + VH + 40) ents.push({ y: h.y, h: h }); });
      s.zs.forEach(function (z) { if (z.y > s.camY - 40 && z.y < s.camY + VH + 40) ents.push({ y: z.y, z: z }); });
      if (s.apc && s.apc.hp > 0) ents.push({ y: s.apc.y, a: s.apc });
      ents.sort(function (a, b) { return a.y - b.y; });
      ents.forEach(function (e) {
        if (e.h) s.drawHuman(c, e.h, E);
        else if (e.z) { var z = e.z; if (z.rise > 0) c.globalAlpha = 1 - z.rise / 0.9 * 0.7; s.drawZType(c, z.ti, z.x, z.y, z.ang, z.ph, 1, z); c.globalAlpha = 1; if (z.burn > 0) { z.burn -= 1 / 60; c.fillStyle = 'rgba(255,146,43,.65)'; c.beginPath(); c.arc(z.x, z.y, z.r, 0, 6.283); c.fill(); } }
        else s.drawApc(c, e.a, E);
      });
      s.globs.forEach(function (g) { var k = g.t / g.dur, x = g.x + (g.tx - g.x) * k, y = g.y + (g.ty - g.y) * k - Math.sin(k * Math.PI) * 26; c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.arc(g.x + (g.tx - g.x) * k, g.y + (g.ty - g.y) * k, 2.5, 0, 6.283); c.fill(); c.fillStyle = '#b5e655'; c.beginPath(); c.arc(x, y, 3.5, 0, 6.283); c.fill(); });
      s.tracers.forEach(function (t) { c.strokeStyle = 'rgba(255,230,140,' + Math.min(1, t.life * 12) + ')'; c.lineWidth = t.w; c.beginPath(); c.moveTo(t.x1, t.y1); c.lineTo(t.x2, t.y2); c.stroke(); });
      s.parts.forEach(function (p) { c.globalAlpha = Math.min(1, p.life * 2.5); c.fillStyle = p.c; if (p.fire) { c.beginPath(); c.arc(p.x, p.y, p.sz, 0, 6.283); c.fill(); } else c.fillRect(p.x, p.y, p.sz, p.sz); }); c.globalAlpha = 1;
      s.gas.forEach(function (g) { var k = 1 - g.t / 1.4; c.fillStyle = 'rgba(160,200,70,' + (0.4 * (1 - k)) + ')'; c.beginPath(); c.arc(g.x, g.y, 20 + k * 55, 0, 6.283); c.fill(); });
      s.smoke.forEach(function (m) { c.fillStyle = 'rgba(70,70,75,' + m.a + ')'; c.beginPath(); c.arc(m.x, m.y, m.r, 0, 6.283); c.fill(); });
      c.restore();
      s.darkness(c, E);
      // 暗やみでも見えるもの：ゾンビの赤い目・体力・旗・表示
      c.save(); c.beginPath(); c.rect(0, VT, 420, VH); c.clip(); c.translate(0, VT - s.camY);
      s.zs.forEach(function (z) {
        var ex = z.x + Math.cos(z.ang) * (z.ti === 1 ? 10 : 4) * z.r / 8, ey = z.y + Math.sin(z.ang) * (z.ti === 1 ? 10 : 4) * z.r / 8;
        c.fillStyle = 'rgba(255,40,40,.75)'; c.beginPath(); c.arc(ex, ey, 1.4, 0, 6.283); c.fill();
        if (z.hp < z.max) { var bw = 14 + z.r; c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(z.x - bw / 2, z.y - z.r - 9, bw, 2.5); c.fillStyle = '#82c91e'; c.fillRect(z.x - bw / 2, z.y - z.r - 9, bw * Math.max(0, z.hp / z.max), 2.5); }
      });
      s.hs.forEach(function (h) { if (h.hp < h.max) { c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(h.x - 9, h.y - 17, 18, 3); c.fillStyle = '#ff6b6b'; c.fillRect(h.x - 9, h.y - 17, 18 * Math.max(0, h.hp / h.max), 3); } if (h.k !== 'civ' && h.rl > 0 && h.k !== 'fire') E.outlined(c, T({ ja: 'リロード', en: 'RELOAD' }), h.x, h.y - 30, 10, '#ffd43b'); if (h.sl && h.sl.lock) E.outlined(c, T({ ja: '狙撃', en: 'SNIPER' }), h.x, h.y - 44, 10, '#ff8787'); if (h.k === 'civ' && h.run && !h.bitten) E.outlined(c, '!', h.x + 8, h.y - 12, 11, '#fff'); });
      if (s.apc && s.apc.hp > 0 && s.apc.rl > 0) E.outlined(c, T({ ja: 'リロード', en: 'RELOAD' }), s.apc.x, s.apc.y - 34, 11, '#ffd43b');
      c.globalAlpha = 0.9; s.drawFlag(c, s.flag.x, s.flag.y + 6); c.strokeStyle = 'rgba(201,42,42,.45)'; c.lineWidth = 1.5; c.setLineDash([4, 4]); c.beginPath(); c.arc(s.flag.x, s.flag.y, 130, 0, 6.283); c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
      c.restore();
      var fy = s.sy(s.flag.y); if (fy < VT + 6 || fy > BAR - 6) E.outlined(c, fy < VT ? '▲' : '▼', s.flag.x, fy < VT ? VT + 14 : BAR - 14, 16, '#ff6b6b');
      if (s.st.theme === 'town') { c.strokeStyle = 'rgba(160,180,220,.18)'; c.lineWidth = 1; c.beginPath(); for (var r = 0; r < 40; r++) { var rx = (r * 97 + E.t * 60) % 440 - 10, ry = VT + (r * 131 + E.t * 520) % VH; c.moveTo(rx, ry); c.lineTo(rx - 3, ry + 10); } c.stroke(); }
      s.drawBar(c, E);
    },
    drawBar: function (c, E) {
      var s = this; c.fillStyle = '#0b0d10'; c.fillRect(0, BAR, 420, 80);
      E.outlined(c, T({ ja: '肉 ', en: 'Flesh ' }) + Math.floor(s.pts), 10, BAR - 14, 15, '#ff8787', 'left');
      for (var i = 0; i < 6; i++) {
        var x = 3 + i * 69.2, y = BAR + 6, w = 66, h = 68;
        if (i < 5) {
          var t = ZT[i], lock = s.st.unlock.indexOf(i) < 0, can = !lock && s.pts >= t.cost;
          c.fillStyle = '#1a1e24'; c.beginPath(); c.roundRect(x, y, w, h, 9); c.fill();
          c.globalAlpha = lock ? 0.25 : can ? 1 : 0.45;
          s.drawZType(c, i, x + w / 2, y + 30, -Math.PI / 2, E.t * 6 + i, i === 4 ? 0.75 : i === 3 ? 0.9 : 1);
          E.outlined(c, T(t.n), x + w / 2, y + 9, 10.5, '#fff'); E.outlined(c, T({ ja: '肉', en: '' }) + t.cost, x + w / 2, y + 50, 13, '#ff8787'); E.outlined(c, T(t.d), x + w / 2, y + 62, 9, '#ced4da');
          c.globalAlpha = 1;
          if (lock) { c.fillStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.roundRect(x, y, w, h, 9); c.fill(); E.outlined(c, T({ ja: (i === 2 ? '2' : '3') + '面から', en: 'Stage ' + (i === 2 ? '2' : '3') }), x + w / 2, y + 32, 11, '#adb5bd'); }
        } else {
          var ready = s.chargeCd <= 0;
          c.fillStyle = s.charge > 0 ? '#7a1a1a' : ready ? '#4a1414' : '#1a1e24'; c.beginPath(); c.roundRect(x, y, w, h, 9); c.fill();
          if (ready) { c.strokeStyle = '#ff6b6b'; c.lineWidth = 2; c.stroke(); }
          E.outlined(c, T({ ja: '突撃', en: 'CHARGE' }), x + w / 2, y + 26, 15, ready ? '#ff8787' : '#868e96');
          E.outlined(c, ready ? T({ ja: '速く強く', en: 'fast+strong' }) : Math.ceil(s.chargeCd) + T({ ja: '秒', en: 's' }), x + w / 2, y + 50, 10, '#ced4da');
          if (!ready) { c.fillStyle = 'rgba(255,107,107,.5)'; c.fillRect(x + 6, y + h - 8, (w - 12) * (1 - s.chargeCd / CHARGE_CD), 3); }
        }
      }
    }
  });
})();
