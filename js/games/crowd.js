/* ぞろぞろゾンビ：夜の街で、ゾンビの群れを旗で動かして人間の避難所を攻め落とす（逆タワーディフェンス）。
   画面をなぞると旗が動き、群れが障害物をよけて旗へ向かう（経路探索）。旗の近くの人間を襲い、かまれた人間はゾンビになる。
   ゾンビは5種類：ふつう／ハウンド（犬・速い）／スピッター（離れて酸をはく）／ブローター（ふくらんで自爆）／ブルート（巨体・壁こわし）。
   人間側：弾切れのリロード中は撃てない、土のうの兵士は正面だけ、懐中電灯やサーチライトに照らされると狙われる、火炎兵、装甲車。
   下のボタンで「肉」を使って援軍、または突撃。夜明けまでに避難所のドアを壊せばクリア。3ステージ（住宅街・病院・ショッピングモール）。 */
(function () {
  var T = function (o) { return E.T(o); };
  var VT = 100, VH = 540, BAR = 640, GS = 10;
  var ZM = 1.6, VW = 420 / ZM, VWH = VH / ZM, CELL = 144;    // ZM＝拡大率。VW/VWH＝見えている世界の幅と高さ（＝ステージ全体。1画面制）
  var SLOW = 0.65;                                          // 全体をゆったり動かす（ゲーム内の時間の進み方）
  // 3Dで作ったキャラを前もって絵にしたもの（5方向。行0＝手前向き、反時計回り。左向きは反転して使う）
  var SRC = (document.currentScript && document.currentScript.src) || 'js/games/crowd.js', BASE = SRC.replace(/[^\/]*$/, '') + 'crowd/', QV = (SRC.match(/\?v=\w+/) || [''])[0]; // QV＝絵を作り直したとき古い絵が残らないように
  var SPR = {};
  'walk0 walk1 walk2 walk3 zcop dog spit bloat brute cop civ0 civ1 civ2 dead police car0 car1 carh amb ambh house0 house1 house2 house3'.split(' ').forEach(function (n) { var im = new Image(); im.src = BASE + n + '.png' + QV; SPR[n] = im; });
  // 兵士・火炎兵の絵：警官の絵の青い制服を、オリーブ色（兵士）・カーキ色（火炎兵）にぬりかえて作る（肌はそのまま）
  function recolor(src, rgb) {
    try {
      var cv = document.createElement('canvas'); cv.width = src.naturalWidth; cv.height = src.naturalHeight; var c = cv.getContext('2d'); c.drawImage(src, 0, 0);
      var d = c.getImageData(0, 0, cv.width, cv.height), p = d.data;
      for (var i = 0; i < p.length; i += 4) { if (!p[i + 3] || p[i + 2] < p[i] + 6) continue; var L = (p[i] + p[i + 1] + p[i + 2]) / 3 * 1.35 + 6; p[i] = Math.min(255, L * rgb[0]); p[i + 1] = Math.min(255, L * rgb[1]); p[i + 2] = Math.min(255, L * rgb[2]); }
      c.putImageData(d, 0, 0); cv.naturalWidth = cv.width; cv.complete = true; return cv;
    } catch (e) { return null; } // 別のドメインから読んだ絵などで色を変えられないときは警官の絵のまま
  }
  function troopSpr(k) { if (k === 'cop') return 'cop'; var n = k === 'fire' ? 'fire' : 'sol'; if (!SPR[n] && SPR.cop.complete && SPR.cop.naturalWidth) SPR[n] = recolor(SPR.cop, n === 'fire' ? [1.4, 1.15, 0.7] : [1.05, 1.22, 0.72]) || SPR.cop; return SPR[n] ? n : 'cop'; }
  // 絵ごとの大きさ（世界の座標）と、足もとの位置（絵の高さの何割か）
  var SD = { walk: [40, 0.864], dog: [38, 0.679], spit: [40, 0.864], bloat: [48, 0.767], brute: [66, 0.84], cop: [40, 0.829], civ: [40, 0.777] }; // 絵の大きさ（世界）と足もとの位置（絵の上から何割）
  var ZSPR = ['walk', 'dog', 'spit', 'bloat', 'brute'];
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
  function nest(s, cx, cy, n, w) { // 土のうの陣地：前と横に土のう、中に兵士（正面＝下だけを向く。横と後ろが弱い）
    n = n || 2; w = w || 64; var hw = w / 2;
    s.obs.push({ x: cx - hw, y: cy - 7, w: w, h: 14, kind: 'sand', hp: 0 });
    s.obs.push({ x: cx - hw - 8, y: cy - 30, w: 12, h: 30, kind: 'sand', hp: 0 }); s.obs.push({ x: cx + hw - 4, y: cy - 30, w: 12, h: 30, kind: 'sand', hp: 0 });
    for (var i = 0; i < n; i++) gun(s, 'sol', cx + (i - (n - 1) / 2) * 22, cy - 17, Math.PI / 2, 0.6);
  }
  function gun(s, k, x, y, face, arc) { var g = GUN[k], h = { k: k, x: x, y: y, hp: g.hp, max: g.hp, g: g, mag: g.mag, cd: Math.random() * 0.5, rl: 0, ang: Math.PI / 2, face: face, arc: arc || 0, r: 8, flash: 0, sweep: Math.random() * 6 }; s.hs.push(h); return h; }
  function civs(s, x, y, n, pal) { for (var i = 0; i < n; i++) s.hs.push({ k: 'civ', x: x + E.rnd(-18, 18), y: y + E.rnd(-12, 12), hp: 20, max: 20, r: 7, v: Math.floor(Math.random() * 3), vx: 0, vy: 0, wt: 0, ph: Math.random() * 6, trip: 0, ang: Math.random() * 6.283, cloth: E.pick(pal || CIVC), hair: E.pick(HAIR) }); }
  function tower(s, x, y, base) { var h = gun(s, 'snp', x, y, 0, 0); h.tower = true; h.sl = { a: base, base: base, sw: 0.95, t: Math.random() * 6, lock: null }; }
  function lamps(s, list) { list.forEach(function (p) { s.lamps.push({ x: p[0], y: p[1], hp: 30, on: true }); }); }
  var STAGES = [
    { name: { ja: '住宅街', en: 'Suburbs' }, theme: 'town', MH: VWH, dawn: 150, pts: 10, start: [10, 1, 0, 0, 0], unlock: [0, 1, 3], x0: 10, x1: VW - 10,
      bld: { ja: '避難所', en: 'SHELTER' },
      build: function (s) { // 1画面：下から群れが入り、両はしのすき間を回ってバリケードの裏のドアへ
        var M = VW / 2;
        s.door = { x: M - 25, y: 52, w: 50, h: 12, kind: 'door', hp: 900, max: 900 }; s.obs.push(s.door);
        wall(s, 36, M - 32, 128, 'bar', 180); wall(s, M - 32, M + 32, 128, 'bar', 180); wall(s, M + 32, VW - 36, 128, 'bar', 180);
        s.obs.push({ x: 0, y: 180, w: 30, h: 58, kind: 'house', hv: 1, hp: 0 });
        car(s, VW - 58, 212, 52, 28, 'police'); car(s, 74, 286, 24, 42);
        lamps(s, [[20, 150], [VW - 20, 268]]);
        [[M - 40, 112], [M, 110], [M + 40, 112], [24, 100], [VW - 24, 100], [VW - 58, 240]].forEach(function (p) { gun(s, 'cop', p[0], p[1], 0, 0); });
        [[M + 50, 290, 4], [M - 40, 230, 4], [M + 30, 178, 4], [60, 158, 3]].forEach(function (p) { civs(s, p[0], p[1], p[2]); });
      } },
    { name: { ja: '病院', en: 'Hospital' }, theme: 'hosp', MH: VWH, dawn: 180, pts: 6, start: [9, 2, 1, 1, 0], unlock: [0, 1, 2, 3], x0: 10, x1: VW - 10,
      bld: { ja: '中央病院', en: 'CENTRAL HOSPITAL' },
      build: function (s) { // 1画面：玄関前に土のう陣地（正面だけ撃つ）。まっすぐ進むと陣地の正面でフェンスを破ることになり撃たれる。横のフェンスを破って回り込む
        var M = VW / 2;
        s.door = { x: M - 30, y: 52, w: 60, h: 12, kind: 'door', hp: 1400, max: 1400 }; s.obs.push(s.door);
        nest(s, M, 126, 3, 72);
        [[M - 56, 80], [M + 56, 80], [M, 72], [40, 140], [VW - 40, 140]].forEach(function (p) { gun(s, 'cop', p[0], p[1], 0, 0); });   // 玄関の警備員（懐中電灯）
        tower(s, 28, 96, Math.PI * 0.3);                                                          // サーチライトの狙撃塔（左上）
        wall(s, 10, 64, 168, 'fence', 260); wall(s, 64, M - 24, 168, 'fence', 260); wall(s, M - 24, M + 24, 168, 'fence', 260); wall(s, M + 24, VW - 64, 168, 'fence', 260); wall(s, VW - 64, VW - 10, 168, 'fence', 260);
        car(s, 30, 214, 24, 46, 'amb'); car(s, VW - 24, 286, 24, 46, 'amb'); car(s, M + 4, 212, 46, 22, 'amb');
        nest(s, M + 70, 214, 1, 40);                                                              // 右の見張り（1人）
        lamps(s, [[VW - 20, 150], [20, 300], [M - 60, 196]]);
        var pal = ['#e9ecef', '#a5d8ff', '#dee2e6', '#99e9f2', '#ffc9c9'];
        [[M - 66, 104, 3], [M + 72, 112, 3], [M + 56, 270, 4], [96, 204, 4], [VW - 30, 186, 3], [M - 10, 250, 3]].forEach(function (p) { civs(s, p[0], p[1], p[2], pal); });
      } },
    { name: { ja: 'ショッピングモール', en: 'Shopping Mall' }, theme: 'mall', MH: VWH, dawn: 210, pts: 10, start: [12, 2, 2, 1, 1], unlock: [0, 1, 2, 3, 4], x0: 10, x1: VW - 10,
      bld: { ja: 'ショッピングモール', en: 'SHOPPING MALL' },
      build: function (s) { // 1画面：入口のシャッター前は鉄のバリケードで全部ふさがれている（こわすしかない）。後ろに兵士と火炎兵、中ほどを装甲車が行き来する
        var M = VW / 2;
        s.door = { x: M - 36, y: 52, w: 72, h: 12, kind: 'shutter', hp: 1700, max: 1700 }; s.obs.push(s.door);
        wall(s, 10, M - 44, 118, 'mbar', 240); wall(s, M - 44, M + 44, 118, 'mbar', 300); wall(s, M + 44, VW - 10, 118, 'mbar', 240);
        gun(s, 'sol', M - 70, 98, Math.PI / 2, 0.9); gun(s, 'sol', M - 34, 96, Math.PI / 2, 0.9); gun(s, 'sol', M + 34, 96, Math.PI / 2, 0.9); gun(s, 'sol', M + 70, 98, Math.PI / 2, 0.9); gun(s, 'fire', M, 90, 0, 0);
        tower(s, 22, 160, Math.PI * 0.25); tower(s, VW - 22, 160, Math.PI * 0.75);
        s.apc = { apc: true, x: M, y: 198, w: 56, h: 30, x0: 62, x1: VW - 62, dir: 1, hp: 480, max: 480, mag: 30, cd: 0, rl: 0, ang: Math.PI / 2, flash: 0, range: 150, dmg: 6, rate: 0.12 };
        gun(s, 'fire', 88, 148, 0, 0);
        car(s, 32, 250, 24, 42); car(s, 74, 292, 24, 42); car(s, 196, 298, 24, 42); car(s, VW - 30, 232, 24, 42);
        lamps(s, [[M, 150], [20, 300], [VW - 20, 290]]);
        [[M - 72, 82, 3], [M + 74, 84, 3], [56, 180, 3], [M + 62, 166, 3], [M - 40, 248, 4], [M + 44, 252, 4], [40, 306, 3]].forEach(function (p) { civs(s, p[0], p[1], p[2]); });
      } }
  ];

  E.run({
    id: 'crowd', emoji: '🧟', STAGES: 3, tapStart: true,
    name: { ja: 'ぞろぞろゾンビ', en: 'Zombie Horde' },
    howto: { ja: '画面をなぞって旗を動かすと、ゾンビの群れが障害物をよけて旗に集まります。旗の近くの人間を襲い、かまれた人間はゾンビになって仲間に！<br>ゾンビは5種類：犬のハウンドは速い、スピッターは離れて酸をはく、ブローターは近づいて自爆、ブルートは壁をこわす。<br>人間は銃で撃ち返してきます。リロード中をねらい、土のうの兵士は横から回り込もう。光に照らされると狙われる。夜明けまでに避難所のドアを壊せばクリア！',
             en: 'Drag to move the flag — the horde paths around obstacles to it, attacks nearby humans, and every bitten human joins you!<br>Five zombie types: fast Hounds, Spitters that spit acid from range, Bloaters that walk up and burst, and wall-smashing Brutes.<br>Humans shoot back. Strike while they reload, flank sandbagged troops, and stay out of the light. Break the shelter door before dawn!' },
    newItems: function (E) {
      var k = E.stage, self = this, out = [];
      var zi = function (ti) { return function (c, x, y) { self.icon(c, ti === 0 ? 'walk0' : ZSPR[ti], ZSPR[ti], x, y + 6, ti === 4 ? 40 : 34, Math.floor(E.t * 8) % 8); }; };
      if (k === 1) out.push(
        { text: T({ ja: '旗をなぞって動かす。群れは回り込む', en: 'Drag the flag; the horde finds a way' }), icon: function (c, x, y) { self.drawFlag(c, x - 4, y + 10); } },
        { text: T({ ja: 'ハウンド：犬ゾンビ。速いが壁に弱い', en: 'Hound: fast, weak against walls' }), icon: zi(1) },
        { text: T({ ja: 'ブローター：人間のそばで自爆', en: 'Bloater: bursts next to humans' }), icon: zi(3) });
      if (k === 2) out.push(
        { text: T({ ja: 'スピッター：離れた所から酸をはく', en: 'Spitter: spits acid from range' }), icon: zi(2) },
        { text: T({ ja: '土のうの兵士は横と後ろが弱い', en: 'Sandbagged troops: hit their flanks' }), icon: function (c, x, y) { self.icon(c, 'cop', 'cop', x, y + 6, 34, 0); } },
        { text: T({ ja: 'サーチライトに照らされると狙撃', en: 'Searchlights call a sniper' }), icon: function (c, x, y) { c.fillStyle = 'rgba(255,245,200,.6)'; c.beginPath(); c.moveTo(x - 8, y - 8); c.lineTo(x - 2, y + 12); c.lineTo(x + 14, y + 12); c.fill(); c.fillStyle = '#ddd'; c.fillRect(x - 12, y - 12, 8, 8); } });
      if (k === 3) out.push(
        { text: T({ ja: 'ブルート：巨体で壁と街灯をこわす', en: 'Brute: smashes walls and lamps' }), icon: zi(4) },
        { text: T({ ja: '火炎兵は正面を焼く。倒すと爆発', en: 'Flamers burn ahead, then explode' }), icon: function (c, x, y) { self.icon(c, 'cop', 'cop', x, y + 6, 34, 0); } },
        { text: T({ ja: '装甲車は大群で取りついてこわせ', en: 'Swarm the armored car' }), icon: function (c, x, y) { c.fillStyle = '#3d4a2e'; c.fillRect(x - 14, y - 8, 28, 16); c.fillStyle = '#222'; c.fillRect(x - 4, y - 4, 8, 8); c.fillRect(x - 1, y, 2, 12); } });
      return out;
    },
    goalText: function (E) { return T(STAGES[E.stage - 1].name) + T({ ja: '：ドアを破れ！', en: ': break in!' }); },
    progress: function (E) { if (!this.st) return { v: 0, text: '' }; var s = this, left = Math.max(0, s.dawn - s.t), m = Math.floor(left / 60), sec = ('0' + Math.floor(left % 60)).slice(-2); return { v: s.door ? 1 - Math.max(0, s.door.hp) / s.door.max : 0, text: T({ ja: '夜明けまで ' + m + ':' + sec, en: 'Dawn in ' + m + ':' + sec }) }; },
    hudRight: function (c, E, x, y) { var n = this.zs ? this.zs.length : 0; E.outlined(c, n + '', x, y + 4, 20, '#a9e34b', 'right'); c.font = '900 20px system-ui, sans-serif'; var w = c.measureText(n + '').width; this.icon(c, 'walk0', 'walk', x - w - 14, y + 8, 30, Math.floor(E.t * 8) % 8); },
    init: function () {},
    setupStage: function (E) {
      var s = this, st = STAGES[E.stage - 1]; s.st = st; rs = E.stage * 7919;
      s.MH = st.MH; s.dawn = st.dawn; s.pts = st.pts; s.t = 0; s.obs = []; s.hs = []; s.zs = []; s.lamps = []; s.apc = null; s.parts = []; s.splats = []; s.bodies = []; s.tracers = []; s.fires = []; s.globs = []; s.acid = []; s.gas = []; s.smoke = [];
      s.charge = 0; s.chargeCd = 0; s.inf = 0; s.saved = 0; s.won = false; s.drag = false; s.sfxT = 0; s.deco = []; s.flowT = 0; s.dirty = true; s.lastFlag = null;
      st.build(s); s.total = s.hs.length;
      s.flag = { x: VW / 2, y: s.MH - 40 }; s.camY = 0; s.camX = 0;
      st.start.forEach(function (n, ti) { for (var i = 0; i < n; i++) s.addZ(ti, VW / 2 + E.rnd(-40, 40), s.MH - E.rnd(10, 32)); });
      s.slots();
      for (var j = 0; j < 14; j++) s.deco.push({ x: 20 + srnd() * (VW - 40), y: 80 + srnd() * (s.MH - 90), k: Math.floor(srnd() * 5), a: srnd() * 6.283, r: 6 + srnd() * 14 });
      s.tex = s.makeTex(st.theme);
      s.buildGrid(); s.flow();
    },
    // ---- 地面の質感（ノイズを焼き込んだ模様） ----
    makeTex: function (th) {
      var cv = document.createElement('canvas'); cv.width = cv.height = 128; var c = cv.getContext('2d'), i;
      var base = th === 'hosp' ? '#4a4f55' : th === 'mall' ? '#3c3f43' : '#44484e';
      c.fillStyle = base; c.fillRect(0, 0, 128, 128);
      for (i = 0; i < 1400; i++) { var v = Math.random(); c.fillStyle = v < 0.5 ? 'rgba(0,0,0,' + (0.08 + Math.random() * 0.12) + ')' : 'rgba(255,255,255,' + (0.03 + Math.random() * 0.06) + ')'; c.fillRect(Math.random() * 128, Math.random() * 128, 1 + Math.random() * 1.5, 1 + Math.random() * 1.5); }
      if (th === 'hosp') { c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1.5; for (i = 0; i <= 128; i += 32) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 128); c.moveTo(0, i); c.lineTo(128, i); c.stroke(); } }
      c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1; for (i = 0; i < 3; i++) { c.beginPath(); var x = Math.random() * 128, y = Math.random() * 128; c.moveTo(x, y); for (var q = 0; q < 5; q++) { x += Math.random() * 16 - 8; y += Math.random() * 16 - 4; c.lineTo(x, y); } c.stroke(); }
      var g = document.createElement('canvas'); g.width = g.height = 64; var gc = g.getContext('2d'); gc.fillStyle = '#1f2b1f'; gc.fillRect(0, 0, 64, 64); for (i = 0; i < 500; i++) { gc.fillStyle = Math.random() < 0.5 ? 'rgba(80,120,60,.35)' : 'rgba(0,0,0,.25)'; gc.fillRect(Math.random() * 64, Math.random() * 64, 1, 2 + Math.random() * 2); }
      var ctx = document.createElement('canvas').getContext('2d');
      return { ground: ctx.createPattern(cv, 'repeat'), grass: ctx.createPattern(g, 'repeat') };
    },
    addZ: function (ti, x, y, from) {
      var t = ZT[ti], z = { ti: ti, t: t, x: x, y: y, v: Math.floor(Math.random() * 4), cop: !!(from && from.k !== 'civ'), hp: t.hp, max: t.hp, r: t.r, bite: null, ph: Math.random() * 6, hit: 0, ang: -Math.PI / 2, cloth: from ? from.cloth : t.cloth, rise: 0, ox: 0, oy: 0, dev: (Math.random() - 0.5) * 0.9, helmet: from && from.helmet, cap: from && from.cap, gone: false, cd: Math.random(), stains: [] };
      for (var i = 0; i < 3; i++) z.stains.push([E.rnd(-3, 3), E.rnd(-5, 5), E.rnd(1.2, 2.6)]);
      this.zs.push(z); return z;
    },
    slots: function () {
      var zs = this.zs.slice().sort(function (a, b) { return b.t.hp - a.t.hp; });
      zs.forEach(function (z, i) { var r = 11 * Math.sqrt(i), a = i * 2.39996; z.ox = Math.cos(a) * r; z.oy = Math.sin(a) * r * 0.8; });
    },
    sy: function (wy) { return (wy - this.camY) * ZM + VT; },
    sx: function (wx) { return (wx - this.camX) * ZM; },
    onDown: function (x, y, E) {
      var s = this;
      if (y >= BAR) { var i = Math.floor((x - 3) / 69.2); if (i >= 0 && i < 6) s.button(i, E); return; }
      s.drag = true; s.setFlag(x, y);
    },
    onMove: function (x, y, E) { if (this.drag && E.down && y < BAR) this.setFlag(x, y); },
    onUp: function () { this.drag = false; },
    setFlag: function (x, y) { var s = this; s.flag.x = Math.max(s.st.x0 + 6, Math.min(s.st.x1 - 6, s.camX + x / ZM)); s.flag.y = Math.max(s.door.y + 34, Math.min(s.MH - 20, s.camY + (y - VT) / ZM)); },
    button: function (i, E) {
      var s = this;
      if (i === 5) { if (s.chargeCd <= 0 && s.zs.length) { s.charge = CHARGE_T; s.chargeCd = CHARGE_CD; E.sfx(110, 0.5, 'sawtooth', 0.07, 0.6); E.sfx(80, 0.6, 'sawtooth', 0.06, 0.8, 0.1); E.shake(4); E.text(210, BAR - 40, T({ ja: '突撃！', en: 'CHARGE!' }), '#ff6b6b', 30); } return; }
      var t = ZT[i];
      if (s.st.unlock.indexOf(i) < 0) { E.text(3 + i * 69.2 + 34, BAR - 12, T({ ja: 'まだ使えない', en: 'Locked' }), '#adb5bd', 14); return; }
      if (s.pts < t.cost) { E.text(3 + i * 69.2 + 34, BAR - 12, T({ ja: '肉が足りない', en: 'Need flesh' }), '#adb5bd', 14); return; }
      s.pts -= t.cost; var x = Math.max(s.st.x0 + 30, Math.min(s.st.x1 - 30, s.flag.x + E.rnd(-30, 30))), y = s.MH - 6;
      s.addZ(i, x, y); s.slots(); E.sfx(180, 0.18, 'sawtooth', 0.05, 0.7);
      E.text(s.sx(x), s.sy(y) - 30, T({ ja: '援軍！', en: 'Backup!' }), '#a9e34b', 18);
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
    body: function (o, zombie) { this.bodies.push({ x: o.x, y: o.y, dv: zombie ? (o.ti === 1 ? 7 : o.cop ? 6 : o.v % 3) : (o.k === 'civ' ? 3 + (o.v || 0) : 6), ti: zombie ? o.ti : -1, cloth: o.cloth, skin: zombie ? o.t.skin : '#c9a789', hair: o.hair, s: o.r / 8, rot: Math.random() * 6.283, pool: 0 }); if (this.bodies.length > 80) this.bodies.shift(); },
    convert: function (h, E, quiet) {
      var s = this; if (h.dead) return; h.dead = true; s.inf++;
      var gain = h.k === 'civ' ? 3 : 5; s.pts = Math.min(60, s.pts + gain); E.addScore(h.k === 'civ' ? 100 : 250);
      s.blood(h.x, h.y, 18, 90); s.splat(h.x, h.y, 10);
      var z = s.addZ(0, h.x, h.y, h); z.rise = 0.9; if (h.k !== 'civ') { z.cloth = h.g.cloth; z.helmet = h.g.helmet; z.cap = h.g.cap; z.hp = z.max = 45; }
      s.slots();
      if (!quiet) E.text(Math.max(80, Math.min(340, s.sx(h.x))), s.sy(h.y) - 22, (h.k === 'civ' ? T({ ja: 'かみついた！', en: 'Bitten!' }) : h.k === 'cop' ? T({ ja: '警官がゾンビに！', en: 'Cop turned!' }) : T({ ja: '兵士がゾンビに！', en: 'Soldier turned!' })) + ' +' + gain, '#ff6b6b', 16);
      if (s.sfxT <= 0) { s.sfxT = 0.1; E.sfx(140, 0.25, 'sawtooth', 0.06, 0.5); E.sfx(90, 0.3, 'square', 0.04, 0.6, 0.08); }
      if (h.k === 'fire') s.explode(h.x, h.y, E);
    },
    explode: function (x, y, E) { // 火炎兵の燃料タンク
      var s = this; E.boom(0.45); E.shake(12); s.fires.push({ x: x, y: y, t: 6 });
      s.debris(x, y, 30, '#ffa94d'); s.debris(x, y, 20, '#ffe066');
      s.zs.forEach(function (z) { if (Math.hypot(z.x - x, z.y - y) < 75) { z.hp -= 60; z.hit = 0.2; if (z.hp <= 0 && !z.gone) s.killZ(z, E); } });
      s.hs.forEach(function (h) { if (!h.dead && !h.tower && Math.hypot(h.x - x, h.y - y) < 75) { h.dead = true; s.body(h); s.blood(h.x, h.y, 10); } });
      E.text(s.sx(x), s.sy(y) - 30, T({ ja: '燃料タンク爆発！', en: 'Fuel tank blast!' }), '#ffa94d', 18);
    },
    burst: function (z, E) { // ブローターの破裂：感染ガスで人間をゾンビに、壁にも大ダメージ
      var s = this; if (z.gone) return; z.gone = true; E.boom(0.35); E.shake(9);
      s.gas.push({ x: z.x, y: z.y, t: 1.4 }); s.blood(z.x, z.y, 26, 150); s.splat(z.x, z.y, 18);
      for (var i = 0; i < 24; i++) { var a = Math.random() * 6.283, v = E.rnd(30, 140); s.parts.push({ x: z.x, y: z.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: E.rnd(0.5, 1), sz: E.rnd(3, 6), c: 'rgba(170,200,80,.7)', fire: 1 }); }
      var hit = 0; s.hs.forEach(function (h) { if (h.dead || h.tower) return; var d = Math.hypot(h.x - z.x, h.y - z.y); if (d < 72) { h.hp -= 75 * (1 - d / 140); h.bitten = 0.3; if (h.hp <= 0) { s.convert(h, E, true); hit++; } } });
      s.obs.forEach(function (o) { if (!o.max || o.hp <= 0) return; var nx = Math.max(o.x, Math.min(o.x + o.w, z.x)), ny = Math.max(o.y, Math.min(o.y + o.h, z.y)); if (Math.hypot(nx - z.x, ny - z.y) < 60) { o.hp -= 170; o.hurt = 0.3; if (o.hp <= 0) s.broke(o, E); } });
      if (s.apc && s.apc.hp > 0 && Math.hypot(s.apc.x - z.x, s.apc.y - z.y) < 70) { s.apc.hp -= 120; if (s.apc.hp <= 0) s.broke(s.apc, E); }
      E.text(s.sx(z.x), s.sy(z.y) - 26, hit ? T({ ja: '破裂！ ', en: 'Burst! ' }) + hit + T({ ja: '人感染', en: ' infected' }) : T({ ja: '破裂！', en: 'Burst!' }), '#c0eb75', 17);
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
      s.t += dt; if (s.charge > 0) s.charge -= dt; if (s.chargeCd > 0) s.chargeCd -= dt;
      dt *= SLOW; s.sfxT -= dt; s.pts = Math.min(60, s.pts + dt * 0.6);
      if (s.drag && E.down && E.py < BAR) s.setFlag(E.px, E.py);
      // 経路の地図を作り直す（旗が動いた・壁がこわれた）
      s.flowT -= dt;
      if (s.dirty) s.buildGrid();
      if (s.flowT <= 0 && (!s.lastFlag || Math.abs(s.lastFlag.x - s.flag.x) + Math.abs(s.lastFlag.y - s.flag.y) > 6 || s.reflow)) { s.flow(); s.flowT = 0.12; s.lastFlag = { x: s.flag.x, y: s.flag.y }; s.reflow = false; }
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
      if (!s.zs.length && s.pts < 3) { var dy2 = s.sy(s.flag.y); return E.die({ x: Math.max(20, Math.min(400, s.sx(s.flag.x))), y: Math.max(VT + 40, Math.min(BAR - 40, dy2)), color: '#82c91e', soft: true }); }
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
      var leash = t.k === 'dog' ? 110 : t.k === 'spit' ? 120 : 90, sight = (t.k === 'spit' ? 130 : t.k === 'dog' ? 80 : 60) * (s.charge > 0 ? 1.4 : 1), tgt = null, bd = sight;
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
      if (t.k === 'brute') for (i = 0; i < s.lamps.length; i++) { var l = s.lamps[i]; if (l.on && Math.hypot(l.x - z.x, l.y - z.y) < z.r + 10) { l.hp -= t.dps * dt * 3; if (l.hp <= 0) { l.on = false; s.debris(l.x, l.y, 12, '#e9ecef'); E.sfx(1400, 0.12, 'square', 0.03, 0.3); E.text(s.sx(l.x), s.sy(l.y) - 20, T({ ja: '街灯をこわした', en: 'Lamp smashed' }), '#ced4da', 14); } } }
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
      if (o.apc) { if (o.dead) return; o.dead = true; o.hp = 0; E.boom(0.6); E.shake(16); s.fires.push({ x: o.x, y: o.y, t: 12 }); s.debris(o.x, o.y, 40, '#ffa94d'); s.obs.push({ x: o.x - o.w / 2, y: o.y - o.h / 2, w: o.w, h: o.h, kind: 'wreck', hp: 0 }); s.dirty = true; s.reflow = true; E.text(s.sx(o.x), s.sy(o.y) - 30, T({ ja: '装甲車を破壊！', en: 'Armored car wrecked!' }), '#ffd43b', 22); E.addScore(1000); return; }
      if (o === s.door || o.brk) return; o.brk = true;
      var cx = o.x + o.w / 2, cy = o.y; s.dirty = true; s.reflow = true;
      E.shake(8); E.boom(0.3); s.debris(cx, cy, 24, o.kind === 'fence' ? '#adb5bd' : '#8a6a44');
      E.text(s.sx(cx), s.sy(cy) - 20, T(o.kind === 'fence' ? { ja: 'フェンス突破！', en: 'Fence down!' } : { ja: 'バリケード突破！', en: 'Barricade down!' }), '#ffd43b', 18); E.addScore(300);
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
        if (Math.hypot(h.x - s.door.x - s.door.w / 2, h.y - s.door.y - s.door.h - 6) < 14) { h.dead = true; s.saved++; E.text(s.sx(h.x), s.sy(h.y) - 14, T({ ja: '逃げこまれた', en: 'Escaped' }), '#adb5bd', 13); }
      } else { h.run = 0; h.wt -= dt; if (h.wt <= 0) { h.wt = E.rnd(1, 3); var a = Math.random() * 6.283; h.vx = Math.cos(a) * 9; h.vy = Math.sin(a) * 9; h.ang = a; } h.x += h.vx * dt; h.y += h.vy * dt; h.ph += dt * 3; }
      h.x = Math.max(s.st.x0, Math.min(s.st.x1, h.x)); h.y = Math.max(s.door.y + 24, Math.min(s.MH - 10, h.y));
    },

    drawFlag: function (c, x, y) { c.strokeStyle = '#e9ecef'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 24); c.stroke(); c.fillStyle = '#c92a2a'; c.beginPath(); c.moveTo(x, y - 24); c.lineTo(x + 17, y - 19); c.lineTo(x + 2, y - 13); c.lineTo(x, y - 13); c.fill(); c.fillStyle = '#300'; c.fillRect(x + 4, y - 21, 3, 3); },
    // 地面は動かないので、ステージの始めに細かく描き込んだ1枚の絵にしておき、毎フレームはそれを貼るだけ（軽くて細かい）
    drawGround: function (c, E) {
      var s = this, GK = 3;
      if (!s.gcv || s.gcvSt !== s.st) {
        var cv = document.createElement('canvas'); cv.width = Math.ceil(VW * GK); cv.height = Math.ceil(VWH * GK); var g = cv.getContext('2d');
        g.scale(GK, GK); s.paintGround(g, E); s.gcv = cv; s.gcvSt = s.st; s.gctx = g;
      }
      if (s.splats.length) { s.splats.forEach(function (p) { s.stamp(s.gctx, p); }); s.splats.length = 0; } // 血しぶき・薬きょうは地面の絵に焼き付ける（消えずに積もる・毎フレームの負担なし）
      c.drawImage(s.gcv, 0, 0, VW, VWH);
      s.drawShelter(c, E);
    },
    stamp: function (c, p) {
      var R = Math.random, i;
      if (p.casing) { c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.fillStyle = '#8a6a14'; c.fillRect(-1, -0.45, 2, 0.9); c.fillStyle = '#e0bd4a'; c.fillRect(-1, -0.45, 2, 0.3); c.restore(); return; }
      var x = p.x, y = p.y + 3, r = p.r;
      for (i = 0; i < 4; i++) { // 形のくずれた血だまり（ふちは明るめ、中は黒っぽい）
        var bx = x + (R() - 0.5) * r * 0.8, by = y + (R() - 0.5) * r * 0.5, br = r * (0.45 + R() * 0.45);
        var g = c.createRadialGradient(bx, by, 0, bx, by, br); g.addColorStop(0, 'rgba(55,0,2,.75)'); g.addColorStop(0.7, 'rgba(95,4,6,.6)'); g.addColorStop(1, 'rgba(120,10,10,0)');
        c.fillStyle = g; c.beginPath(); c.ellipse(bx, by, br, br * 0.7, p.rot + i, 0, 6.283); c.fill();
      }
      c.fillStyle = 'rgba(255,140,140,.1)'; c.beginPath(); c.ellipse(x - r * 0.2, y - r * 0.15, r * 0.25, r * 0.12, p.rot, 0, 6.283); c.fill(); // ぬれたつや
      for (i = 0; i < p.n + 4; i++) { // 飛びちったしずく（外向きに細長い）
        var a = p.rot + i * 1.7 + p.seed + R() * 0.5, d = r * (1 + R() * 0.9), sz = 0.35 + R() * 0.7;
        c.save(); c.translate(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.75); c.rotate(a); c.fillStyle = 'rgba(90,0,0,.8)'; c.beginPath(); c.ellipse(0, 0, sz * (1.4 + R()), sz, 0, 0, 6.283); c.fill(); c.restore();
      }
    },
    // 細かいアスファルト：つぎはぎの濃淡・細かい粒・ひびの網・タイヤ跡・水たまり・落ち葉
    groundDetail: function (c, th) {
      var W = VW, H = VWH, i, x, y, R = Math.random;
      var lo = document.createElement('canvas'); lo.width = 24; lo.height = 42; var lc = lo.getContext('2d');
      for (i = 0; i < 24 * 42; i++) { var v = R(); lc.fillStyle = v < 0.5 ? 'rgba(0,0,0,' + (v * 0.5) + ')' : 'rgba(255,255,255,' + ((v - 0.5) * 0.22) + ')'; lc.fillRect(i % 24, Math.floor(i / 24), 1, 1); }
      c.save(); c.imageSmoothingEnabled = true; c.globalAlpha = 0.55; c.drawImage(lo, 0, 0, W, H); c.restore(); // 大きなむら
      for (i = 0; i < 5; i++) { x = 20 + R() * (W - 60); y = 60 + R() * (H - 120); c.fillStyle = th === 'mall' ? 'rgba(0,0,0,.16)' : 'rgba(20,20,22,.2)'; var pw = 18 + R() * 40, ph = 12 + R() * 30; c.beginPath(); c.moveTo(x, y); c.lineTo(x + pw * (0.9 + R() * 0.1), y + R() * 3); c.lineTo(x + pw, y + ph * (0.85 + R() * 0.15)); c.lineTo(x + R() * 4, y + ph); c.closePath(); c.fill(); c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = 0.4; c.stroke(); } // 補修したつぎはぎ
      for (i = 0; i < 9000; i++) { c.fillStyle = R() < 0.55 ? 'rgba(0,0,0,' + (0.1 + R() * 0.2) + ')' : 'rgba(210,215,225,' + (0.04 + R() * 0.1) + ')'; c.fillRect(R() * W, R() * H, 0.35 + R() * 0.5, 0.35 + R() * 0.5); } // 粒
      var crack = function (x, y, a, len, w, depth) { // 枝分かれするひび（暗い線＋下側の明るいふち）
        var px = x, py = y, k; c.lineCap = 'round';
        for (k = 0; k < len; k++) { a += (R() - 0.5) * 0.9; var nx = px + Math.cos(a) * 3, ny = py + Math.sin(a) * 3;
          c.strokeStyle = 'rgba(0,0,0,.42)'; c.lineWidth = w; c.beginPath(); c.moveTo(px, py); c.lineTo(nx, ny); c.stroke();
          c.strokeStyle = 'rgba(200,205,215,.1)'; c.lineWidth = w * 0.6; c.beginPath(); c.moveTo(px, py + 0.5); c.lineTo(nx, ny + 0.5); c.stroke();
          if (depth < 2 && R() < 0.12) crack(nx, ny, a + (R() < 0.5 ? 1 : -1) * (0.6 + R() * 0.6), len * 0.5, w * 0.7, depth + 1);
          px = nx; py = ny; w *= 0.97; }
      };
      for (i = 0; i < 7; i++) crack(R() * W, 60 + R() * (H - 70), R() * 6.283, 8 + R() * 10, 0.9, 0);
      c.lineCap = 'round'; for (i = 0; i < 4; i++) { x = 40 + R() * (W - 80); y = 120 + R() * (H - 180); var a2 = (R() - 0.5) * 0.8 - Math.PI / 2; c.strokeStyle = 'rgba(8,8,10,.14)'; c.lineWidth = 2.4; for (var t2 = -1; t2 <= 1; t2 += 2) { c.beginPath(); c.moveTo(x + t2 * 5, y); c.quadraticCurveTo(x + t2 * 5 + (R() - 0.5) * 30, y - 40, x + t2 * 5 + Math.cos(a2) * 70, y + Math.sin(a2) * 70); c.stroke(); } } // タイヤ跡
      for (i = 0; i < 3; i++) { x = 30 + R() * (W - 60); y = 140 + R() * (H - 200); var rw = 10 + R() * 14, rh = rw * (0.45 + R() * 0.2); // 水たまり：暗い水面に空の光がうっすら
        var pg = c.createRadialGradient(x - rw * 0.3, y - rh * 0.3, 1, x, y, rw); pg.addColorStop(0, 'rgba(120,140,175,.22)'); pg.addColorStop(0.6, 'rgba(25,30,40,.4)'); pg.addColorStop(1, 'rgba(10,12,16,.25)');
        c.fillStyle = pg; c.beginPath(); c.ellipse(x, y, rw, rh, R() * 0.6, 0, 6.283); c.fill(); c.strokeStyle = 'rgba(170,185,210,.18)'; c.lineWidth = 0.4; c.stroke(); }
      for (i = 0; i < 60; i++) { x = R() * W; y = 50 + R() * (H - 50); c.fillStyle = ['rgba(120,80,40,.5)', 'rgba(150,110,50,.45)', 'rgba(90,60,35,.5)', 'rgba(70,80,40,.45)'][i % 4]; c.save(); c.translate(x, y); c.rotate(R() * 6.283); c.beginPath(); c.ellipse(0, 0, 1.4, 0.7, 0, 0, 6.283); c.fill(); c.restore(); } // 落ち葉
    },
    paintGround: function (c, E) {
      var s = this, th = s.st.theme, y0 = -20, y1 = VWH + 20, y;
      c.fillStyle = s.tex.ground; c.fillRect(0, y0, 420, y1 - y0);
      s.groundDetail(c, th);
      if (th === 'town') {
        c.fillStyle = s.tex.grass; c.fillRect(0, y0, 8, y1 - y0); c.fillRect(VW - 8, y0, 8, y1 - y0);
        c.fillStyle = 'rgba(150,150,150,.4)'; c.fillRect(8, y0, 9, y1 - y0); c.fillRect(VW - 17, y0, 9, y1 - y0);
        c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 0.6; for (y = Math.floor(y0 / 14) * 14; y < y1; y += 14) { c.beginPath(); c.moveTo(8, y); c.lineTo(17, y); c.moveTo(VW - 17, y); c.lineTo(VW - 8, y); c.stroke(); }
        c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(17, y0, 1.5, y1 - y0); c.fillRect(VW - 18.5, y0, 1.5, y1 - y0);
        c.fillStyle = 'rgba(215,180,70,.4)'; for (y = 70; y < y1; y += 30) c.fillRect(VW / 2 - 1.2, y, 2.4, 15);
      } else if (th === 'hosp') { // 病院：両はしの植えこみ、救急車の乗り場（黄色のしま）、駐車場の白線、地面の赤十字
        c.fillStyle = s.tex.grass; c.fillRect(0, y0, 9, y1 - y0); c.fillRect(VW - 9, y0, 9, y1 - y0);
        c.fillStyle = 'rgba(150,150,150,.35)'; c.fillRect(9, 64, VW - 18, 20);
        c.strokeStyle = 'rgba(230,190,60,.35)'; c.lineWidth = 2; c.beginPath(); for (var hx = 20; hx < VW - 20; hx += 9) { c.moveTo(hx, 186); c.lineTo(hx + 6, 180); } c.stroke();
        c.strokeStyle = 'rgba(235,235,235,.3)'; c.lineWidth = 1; c.beginPath(); for (y = 200; y < 320; y += 30) { c.moveTo(9, y); c.lineTo(58, y); c.moveTo(VW - 58, y); c.lineTo(VW - 9, y); } c.stroke();
        c.fillStyle = 'rgba(220,40,40,.22)'; c.fillRect(VW / 2 - 4, 262, 8, 26); c.fillRect(VW / 2 - 13, 271, 26, 8);
      } else { // モール：入口前のタイル、駐車場の白線、横断歩道
        c.fillStyle = 'rgba(200,190,170,.12)'; c.fillRect(0, 64, VW, 64); c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 0.6; c.beginPath(); for (var tx = 0; tx < VW; tx += 16) { c.moveTo(tx, 64); c.lineTo(tx, 128); } for (y = 64; y <= 128; y += 16) { c.moveTo(0, y); c.lineTo(VW, y); } c.stroke();
        c.strokeStyle = 'rgba(235,235,220,.28)'; c.lineWidth = 1.2; c.beginPath(); [226, 282].forEach(function (ry) { for (var px = 14; px < VW - 10; px += 30) { c.moveTo(px, ry - 22); c.lineTo(px, ry + 22); } }); c.stroke();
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
      // 道のはしの影（縁石・植えこみの段差）と全体のふちのかげり
      var eg = c.createLinearGradient(0, 0, 26, 0); eg.addColorStop(0, 'rgba(0,0,0,.35)'); eg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = eg; c.fillRect(0, 0, 26, VWH);
      eg = c.createLinearGradient(VW, 0, VW - 26, 0); eg.addColorStop(0, 'rgba(0,0,0,.35)'); eg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = eg; c.fillRect(VW - 26, 0, 26, VWH);
    },
    drawShelter: function (c, E) {
      var s = this, y0 = s.camY - 20;
      if (y0 < 230) { // 奥の避難所（1画面の上はし）
        var st = s.st, dr = s.door, bw = VW - 12;
        c.fillStyle = '#0f1114'; c.fillRect(0, 0, VW, dr.y);
        var bc = st.theme === 'hosp' ? '#bfc5cb' : st.theme === 'mall' ? '#3a3f4a' : '#5f656d';
        var bg = c.createLinearGradient(0, 0, 0, dr.y); bg.addColorStop(0, bc); bg.addColorStop(1, '#474c53'); c.fillStyle = bg; c.fillRect(6, 0, bw, dr.y);
        c.fillStyle = '#2b2f35'; c.fillRect(6, 0, bw, 5); c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(6, dr.y - 12, bw, 12);
        c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = 0.6; for (var by = 8; by < dr.y - 12; by += 5) { c.beginPath(); c.moveTo(6, by); c.lineTo(6 + bw, by); c.stroke(); }
        c.fillStyle = 'rgba(255,214,102,.6)'; for (var wx = 16; wx < VW - 20; wx += 22) { if (wx > dr.x - 16 && wx < dr.x + dr.w + 6) continue; c.fillRect(wx, 12, 10, 11); c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(wx + 4.5, 12, 1, 11); c.fillStyle = 'rgba(255,214,102,.6)'; }
        c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(dr.x - 6, dr.y - 34, dr.w + 12, 6);
        E.outlined(c, T(st.bld), VW / 2, dr.y - 40, 9, '#fff');
        if (st.theme === 'hosp') { c.fillStyle = '#e03131'; c.fillRect(dr.x - 14, 7, 4, 12); c.fillRect(dr.x - 18, 11, 12, 4); c.fillRect(dr.x + dr.w + 10, 7, 4, 12); c.fillRect(dr.x + dr.w + 6, 11, 12, 4); }
        if (st.theme === 'mall') { var ng = Math.sin(E.t * 3) > -0.6; c.fillStyle = ng ? 'rgba(255,120,200,.85)' : 'rgba(255,120,200,.3)'; c.fillRect(dr.x - 6, dr.y - 31, dr.w + 12, 2); c.fillStyle = ng ? 'rgba(120,220,255,.85)' : 'rgba(120,220,255,.3)'; c.fillRect(dr.x - 6, dr.y - 28, dr.w + 12, 1.5); }
        var k = Math.max(0, dr.hp) / dr.max;
        if (dr.hp > 0) {
          c.fillStyle = dr.kind === 'shutter' ? '#6c757d' : k > 0.5 ? '#6e5034' : k > 0.25 ? '#5e4228' : '#43301e'; c.fillRect(dr.x + (dr.hurt > 0 ? E.rnd(-1, 1) : 0), dr.y - 26, dr.w, 26 + dr.h);
          c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 1.5; for (var ly = dr.y - 22; ly < dr.y + dr.h; ly += dr.kind === 'shutter' ? 5 : 10) { c.beginPath(); c.moveTo(dr.x, ly); c.lineTo(dr.x + dr.w, ly); c.stroke(); }
          if (k < 0.6) { c.strokeStyle = '#111'; c.lineWidth = 2; c.beginPath(); c.moveTo(dr.x + 20, dr.y - 20); c.lineTo(dr.x + 35, dr.y - 5); c.lineTo(dr.x + 28, dr.y + 8); c.stroke(); }
          if (k < 0.85) { c.fillStyle = 'rgba(90,0,0,.6)'; c.fillRect(dr.x + dr.w * 0.6, dr.y - 6, 10, 18); }
          if (dr.hurt > 0) dr.hurt -= 1 / 60;
        } else { c.fillStyle = '#000'; c.fillRect(dr.x, dr.y - 26, dr.w, 26 + dr.h); }
      }
    },
    drawObs: function (c, o, E) {
      var s = this;
      if (o.max && o.hp <= 0) { if (o === s.door) return; c.fillStyle = 'rgba(60,40,25,.8)'; for (var bx = o.x; bx < o.x + o.w; bx += 14) { c.save(); c.translate(bx + 6, o.y + 8 + (bx % 3) * 2); c.rotate((bx % 5) - 2); c.fillRect(-6, -2, 12, 4); c.restore(); } return; }
      if (o === s.door) return;
      var jx = o.hurt > 0 ? E.rnd(-1, 1) : 0; if (o.hurt > 0) o.hurt -= 1 / 60;
      var vt = o.h > o.w, sp = o.kind === 'house' ? SPR['house' + (o.hv || 0)] : o.kind === 'police' ? SPR.police : o.kind === 'car' ? SPR[vt ? (o.col === '#34506f' || o.col === '#2a2b2e' ? 'car1' : 'car0') : 'carh'] : o.kind === 'amb' ? SPR[vt ? 'amb' : 'ambh'] : null;
      if (sp && sp.naturalWidth) {
        var cx = o.x + o.w / 2, cy = o.y + o.h / 2;
        if (o.kind === 'house') { var hw = o.w * 60 / 44; c.drawImage(sp, cx - hw / 2 + jx, cy - hw - hw * 0.24, hw, hw * 2); }
        else { var cw = Math.max(o.w, o.h) * 70 / 60; c.drawImage(sp, cx - cw / 2 + jx, cy - cw / 2 - cw * 0.1, cw, cw); }
        return;
      }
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
      } else if (o.kind === 'bar') { s.barricade(c, o, jx);
      } else if (o.kind === 'mbar') { // 鉄のバリケード：鉄板＋黄色と黒のしま
        var mx = o.x + jx, k2 = Math.max(0, o.hp) / o.max;
        c.fillStyle = '#2b2f33'; c.fillRect(mx, o.y - 6, o.w, o.h + 6);
        var mg = c.createLinearGradient(0, o.y - 6, 0, o.y + 2); mg.addColorStop(0, '#8a9198'); mg.addColorStop(1, '#4a5056'); c.fillStyle = mg; c.fillRect(mx, o.y - 6, o.w, 8);
        c.save(); c.beginPath(); c.rect(mx, o.y + 2, o.w, o.h - 4); c.clip(); c.fillStyle = '#e0b81f'; c.fillRect(mx, o.y + 2, o.w, o.h - 4); c.fillStyle = '#1b1b1b'; for (var hz = mx - 12; hz < mx + o.w; hz += 12) { c.beginPath(); c.moveTo(hz, o.y + o.h - 2); c.lineTo(hz + 6, o.y + 2); c.lineTo(hz + 12, o.y + 2); c.lineTo(hz + 6, o.y + o.h - 2); c.fill(); } c.restore();
        c.fillStyle = '#1e2226'; for (var mp = mx + 3; mp < mx + o.w; mp += 22) c.fillRect(mp, o.y - 8, 3, o.h + 9);
        if (k2 < 0.6) { c.strokeStyle = '#111'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(mx + o.w * 0.3, o.y - 5); c.lineTo(mx + o.w * 0.36, o.y + 4); c.lineTo(mx + o.w * 0.32, o.y + 8); c.stroke(); }
      } else {
        var mb = false; c.fillStyle = mb ? '#495057' : '#5e4630'; c.fillRect(o.x + jx, o.y, o.w, o.h);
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
    // ---------- 描画（3Dで作った絵を並べる。斜め上から見た姿） ----------
    // 向き（0＝右、π/2＝下）→ 絵の行
    row: function (a) { var r = Math.round(Math.atan2(Math.cos(a), Math.sin(a)) / (Math.PI / 4)); return ((r % 8) + 8) % 8; },
    spr: function (c, name, kind, x, y, ang, col, k) {
      var im = SPR[name]; if (!im || !im.complete || !im.naturalWidth) return false;
      var sd = SD[kind], d = sd[0] * (k || 1);
      this.blit(c, im, col, this.row(ang), x - d / 2, y - d * sd[1], d); return true;
    },
    // 絵は5方向（下〜右〜上）だけ。左向きの3方向は右向きの絵を左右反転して使う（光は左右対称なので反転しても自然）
    blit: function (c, im, col, r, dx, dy, d) {
      if (r <= 4) { c.drawImage(im, col * CELL, r * CELL, CELL, CELL, dx, dy, d, d); return; }
      c.save(); c.translate(dx + d, dy); c.scale(-1, 1); c.drawImage(im, col * CELL, (8 - r) * CELL, CELL, CELL, 0, 0, d, d); c.restore();
    },
    shadow: function (c, x, y, rx) { c.fillStyle = 'rgba(0,0,0,.32)'; c.beginPath(); c.ellipse(x + 1.5, y + 1, rx, rx * 0.45, 0, 0, 6.283); c.fill(); },
    icon: function (c, name, kind, x, y, size, col, ang) { var im = SPR[name]; if (!im || !im.naturalWidth) return; this.blit(c, im, col || 0, this.row(ang === undefined ? Math.PI / 2 : ang), x - size / 2, y - size * 0.6, size); },
    zName: function (z) { return z.ti === 0 ? (z.cop ? 'zcop' : 'walk' + z.v) : ZSPR[z.ti]; },
    drawZ: function (c, z) {
      var kind = ZSPR[z.ti], fr = Math.floor(((z.ph / 6.283 * 8) % 8 + 8) % 8), jit = z.bite ? Math.sin(z.ph * 9) * 0.8 : 0;
      this.shadow(c, z.x, z.y, z.ti === 4 ? 12 : z.ti === 3 ? 10 : z.ti === 1 ? 9 : 7);
      if (z.hit > 0) c.filter = 'brightness(2.2)';
      this.spr(c, this.zName(z), kind, z.x + jit, z.y, z.ang, fr);
      if (z.hit > 0) c.filter = 'none';
      if (z.burn > 0) { z.burn -= 1 / 60; c.fillStyle = 'rgba(255,146,43,.55)'; c.beginPath(); c.arc(z.x, z.y - 10, z.r + 2, 0, 6.283); c.fill(); }
      if (z.ti === 2 && z.spitT > 0) { z.spitT -= 1 / 60; c.fillStyle = 'rgba(169,227,75,.7)'; c.beginPath(); c.arc(z.x + Math.cos(z.ang) * 6, z.y - 16, 4, 0, 6.283); c.fill(); }
    },
    drawH: function (c, h, E) {
      if (h.tower) { c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(h.x - 15, h.y - 11, 34, 30); c.fillStyle = '#4a4f58'; c.fillRect(h.x - 18, h.y - 14, 36, 30); c.strokeStyle = '#6c727c'; c.lineWidth = 2; c.strokeRect(h.x - 18, h.y - 14, 36, 30); }
      this.shadow(c, h.x, h.y, h.k === 'civ' && h.bitten > 0 ? 8 : 7);
      if (h.k === 'civ') {
        var col, ph = h.ph || 0, f8 = Math.floor(((ph / 6.283 * 8) % 8 + 8) % 8);
        if (h.bitten > 0) col = 16 + (Math.floor(E.t * 4) % 2); else if (h.run) col = 8 + f8; else col = f8;
        this.spr(c, 'civ' + (h.v || 0), 'civ', h.x + (h.bitten > 0 ? E.rnd(-0.6, 0.6) : 0), h.y, h.ang || 0, col);
        return;
      }
      if (h.bitten > 0) c.filter = 'sepia(1) saturate(4) hue-rotate(-30deg)';
      var sn = troopSpr(h.k);
      if (h.k === 'fire') { var bx = h.x - Math.cos(h.ang) * 4.5, by = h.y - 12 - Math.sin(h.ang) * 2.5; c.fillStyle = '#7a1c12'; c.beginPath(); c.roundRect(bx - 3.2, by - 5, 6.4, 10, 2.5); c.fill(); c.fillStyle = '#d9480f'; c.fillRect(bx - 2.2, by - 4, 1.6, 8); } // 背中の燃料タンク
      this.spr(c, sn, 'cop', h.x, h.y, h.ang, h.k === 'fire' ? (h.burnT > 0 ? 0 : h.rl > 0 ? 1 : 0) : h.rl > 0 ? 1 : 0);
      c.filter = 'none';
      if (h.flash > 0) { c.fillStyle = '#ffe27a'; c.beginPath(); c.arc(h.x + Math.cos(h.ang) * 13, h.y - 15 + Math.sin(h.ang) * 9, 3.5, 0, 6.283); c.fill(); }
    },
    drawBody: function (c, b) {
      c.fillStyle = 'rgba(95,0,0,.55)'; c.beginPath(); c.ellipse(b.x + 2, b.y + 2, 6 + b.pool * 10, 4 + b.pool * 7, b.rot, 0, 6.283); c.fill();
      var im = SPR.dead; if (!im.naturalWidth) return; c.save(); c.translate(b.x, b.y); c.rotate(b.rot); c.globalAlpha = 0.95; c.drawImage(im, (b.dv || 0) * CELL, 0, CELL, CELL, -20, -20, 40, 40); c.restore();
    },
    barricade: function (c, o, jx) {
      var x = o.x + jx, y = o.y, w = o.w, k = Math.max(0, o.hp) / o.max;
      c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(x + 3, y + 9, w, 6);
      for (var i = 0; i < 3; i++) { if (k < 0.33 * i) continue; var yy = y + 8 - i * 5; c.save(); c.translate(x + w / 2, yy); c.rotate(Math.sin(o.x + i) * 0.02); var g = c.createLinearGradient(0, -3, 0, 3); g.addColorStop(0, '#9a7048'); g.addColorStop(1, '#5c3f24'); c.fillStyle = g; c.fillRect(-w / 2, -2.5, w, 5); c.strokeStyle = 'rgba(30,15,5,.6)'; c.lineWidth = 0.6; c.strokeRect(-w / 2, -2.5, w, 5); c.restore(); }
      c.fillStyle = '#4e3621'; for (var px = x + 6; px < x + w; px += 30) c.fillRect(px, y - 10, 3, 22);
      c.strokeStyle = 'rgba(200,200,200,.75)'; c.lineWidth = 0.6; c.beginPath(); for (var wx = x; wx < x + w - 2; wx += 3) { c.moveTo(wx, y - 9); c.quadraticCurveTo(wx + 1.5, y - 13, wx + 3, y - 9); } c.stroke();
    },
    lampPost: function (c, l) {
      var side = l.x < VW / 2 ? 1 : -1; c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(l.x + 3, l.y + 2, 4, 2, 0, 0, 6.283); c.fill();
      c.fillStyle = '#4c5258'; c.fillRect(l.x - 1.2, l.y - 30, 2.4, 30); c.fillRect(side > 0 ? l.x : l.x - 11, l.y - 31, 11, 2);
      c.fillStyle = l.on ? '#fff4d0' : '#343a40'; c.beginPath(); c.arc(l.x + side * 10, l.y - 28.5, 2.2, 0, 6.283); c.fill();
    },
    // ---------- 光：明るめの夜（暗くしすぎない） ----------
    lights: function (c, E) {
      var s = this, left = s.dawn - s.t;
      c.fillStyle = 'rgba(10,18,45,' + (left < 30 ? 0.12 + 0.16 * left / 30 : 0.28) + ')'; c.fillRect(0, VT, 420, VH);
      c.save(); c.globalCompositeOperation = 'lighter';
      var pool = function (x, y, r, rgb, a) { var X = s.sx(x), Y = s.sy(y), R = r * ZM; if (Y < VT - R || Y > BAR + R || X < -R || X > 420 + R) return; var g = c.createRadialGradient(X, Y, 2, X, Y, R); g.addColorStop(0, 'rgba(' + rgb + ',' + a + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)'); c.fillStyle = g; c.fillRect(X - R, Y - R, R * 2, R * 2); };
      var cone = function (x, y, ang, r, w, rgb, a) { var X = s.sx(x), Y = s.sy(y), R = r * ZM; if (Y < VT - R || Y > BAR + R) return; c.beginPath(); c.moveTo(X, Y); c.arc(X, Y, R, ang - w, ang + w); c.closePath(); var g = c.createRadialGradient(X, Y, 4, X, Y, R); g.addColorStop(0, 'rgba(' + rgb + ',' + a + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)'); c.fillStyle = g; c.fill(); };
      s.lamps.forEach(function (l) { if (l.on) pool(l.x + (l.x < VW / 2 ? 10 : -10), l.y - 10, 85, '255,190,110', 0.30); });
      var on = Math.sin(E.t * 12) > 0; s.obs.forEach(function (o) { if (o.kind === 'police') pool(o.x + o.w / 2, o.y + o.h / 2, 60, on ? '255,40,40' : '40,90,255', 0.30); });
      s.fires.forEach(function (f) { pool(f.x, f.y, 70 + Math.sin(E.t * 20) * 4, '255,140,50', 0.45); });
      s.acid.forEach(function (a) { pool(a.x, a.y, 22, '150,230,60', 0.25); });
      s.hs.forEach(function (h) {
        if (h.flash > 0) pool(h.x + Math.cos(h.ang) * 13, h.y - 15, 30, '255,200,90', 0.55);
        if (h.burnT > 0) pool(h.x, h.y, 70, '255,140,50', 0.4);
        if (h.g && h.g.light && !(h.rl > 0)) cone(h.x, h.y - 12, h.ang, h.g.light, 0.4, '235,242,255', 0.26);
        if (h.sl) cone(h.x, h.y, h.sl.a, 290, 0.17, h.sl.lock ? '255,140,110' : '255,245,210', 0.32);
      });
      if (s.apc && s.apc.hp > 0) cone(s.apc.x, s.apc.y, s.apc.ang, 150, 0.3, '235,242,255', 0.22);
      c.restore();
      if (left < 40) { c.fillStyle = 'rgba(255,150,80,' + (0.18 * (1 - left / 40)) + ')'; c.fillRect(0, VT, 420, VH); }
    },
    draw: function (c, E) {
      var s = this; if (!s.st) return;
      var x0 = s.camX - 30, x1 = s.camX + VW + 30, y0 = s.camY - 40, y1 = s.camY + VWH + 60, vis = function (x, y) { return x > x0 && x < x1 && y > y0 && y < y1; };
      c.fillStyle = '#0b0d10'; c.fillRect(0, 0, 420, 720);
      c.save(); c.beginPath(); c.rect(0, VT, 420, VH); c.clip();
      c.translate(0, VT); c.scale(ZM, ZM); c.translate(-s.camX, -s.camY);
      s.drawGround(c, E);
      s.acid.forEach(function (a) { c.fillStyle = 'rgba(150,210,60,' + Math.min(0.5, a.t * 0.2) + ')'; c.beginPath(); c.ellipse(a.x, a.y, 18, 13, 0, 0, 6.283); c.fill(); });
      s.bodies.forEach(function (b) { if (vis(b.x, b.y)) s.drawBody(c, b); });
      s.fires.forEach(function (f) { c.fillStyle = 'rgba(20,10,5,.7)'; c.beginPath(); c.ellipse(f.x, f.y + 4, 22, 12, 0, 0, 6.283); c.fill(); });
      // 立っているものは奥から順に（足もとのyで並べる）
      var ents = [];
      s.obs.forEach(function (o) { if (o.y + o.h > y0 - 60 && o.y < y1 + 20 && o.x + o.w > x0 - 60 && o.x < x1 + 60) ents.push({ y: o.y + o.h, o: o }); });
      s.lamps.forEach(function (l) { if (vis(l.x, l.y)) ents.push({ y: l.y, l: l }); });
      s.hs.forEach(function (h) { if (vis(h.x, h.y)) ents.push({ y: h.y, h: h }); });
      s.zs.forEach(function (z) { if (vis(z.x, z.y)) ents.push({ y: z.y, z: z }); });
      if (s.apc && s.apc.hp > 0) ents.push({ y: s.apc.y, a: s.apc });
      ents.sort(function (a, b) { return a.y - b.y; });
      ents.forEach(function (e) {
        if (e.o) s.drawObs(c, e.o, E);
        else if (e.l) s.lampPost(c, e.l);
        else if (e.h) s.drawH(c, e.h, E);
        else if (e.z) { var z = e.z; if (z.rise > 0) c.globalAlpha = 1 - z.rise / 0.9 * 0.7; s.drawZ(c, z); c.globalAlpha = 1; }
        else s.drawApc(c, e.a, E);
      });
      s.globs.forEach(function (g) { var k = g.t / g.dur, x = g.x + (g.tx - g.x) * k, y = g.y + (g.ty - g.y) * k - Math.sin(k * Math.PI) * 26 - 12; c.fillStyle = '#b5e655'; c.beginPath(); c.arc(x, y, 2.5, 0, 6.283); c.fill(); });
      s.tracers.forEach(function (t) { c.strokeStyle = 'rgba(255,230,140,' + Math.min(1, t.life * 12) + ')'; c.lineWidth = t.w * 0.6; c.beginPath(); c.moveTo(t.x1, t.y1 - 14); c.lineTo(t.x2, t.y2 - 12); c.stroke(); });
      s.parts.forEach(function (p) { c.globalAlpha = Math.min(1, p.life * 2.5); c.fillStyle = p.c; if (p.fire) { c.beginPath(); c.arc(p.x, p.y - 6, p.sz * 0.7, 0, 6.283); c.fill(); } else c.fillRect(p.x, p.y - 6, p.sz * 0.6, p.sz * 0.6); }); c.globalAlpha = 1;
      s.gas.forEach(function (g) { var k = 1 - g.t / 1.4; c.fillStyle = 'rgba(160,200,70,' + (0.4 * (1 - k)) + ')'; c.beginPath(); c.arc(g.x, g.y - 6, 20 + k * 55, 0, 6.283); c.fill(); });
      s.smoke.forEach(function (m) { c.fillStyle = 'rgba(70,70,75,' + m.a + ')'; c.beginPath(); c.arc(m.x, m.y - 10, m.r, 0, 6.283); c.fill(); });
      c.restore();
      c.save(); c.beginPath(); c.rect(0, VT, 420, VH); c.clip(); s.lights(c, E); c.restore();
      // 光の上に重ねる表示：旗・体力・リロード
      c.save(); c.beginPath(); c.rect(0, VT, 420, VH); c.clip(); c.translate(0, VT); c.scale(ZM, ZM); c.translate(-s.camX, -s.camY);
      s.zs.forEach(function (z) { if (z.hp < z.max && vis(z.x, z.y)) { var bw = 10 + z.r * 0.6, hy = z.y - SD[ZSPR[z.ti]][0] * 0.62; c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(z.x - bw / 2, hy, bw, 1.6); c.fillStyle = '#82c91e'; c.fillRect(z.x - bw / 2, hy, bw * Math.max(0, z.hp / z.max), 1.6); } });
      s.hs.forEach(function (h) {
        if (!vis(h.x, h.y)) return;
        if (h.hp < h.max) { c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(h.x - 7, h.y - 29, 14, 1.8); c.fillStyle = '#ff6b6b'; c.fillRect(h.x - 7, h.y - 29, 14 * Math.max(0, h.hp / h.max), 1.8); }
        if (h.k !== 'civ' && h.rl > 0 && h.k !== 'fire') { E.outlined(c, T({ ja: 'リロード', en: 'RELOAD' }), h.x, h.y - 36, 6.5, '#ffd43b'); if (h.g.reload) { c.strokeStyle = '#ffd43b'; c.lineWidth = 1.2; c.beginPath(); c.arc(h.x, h.y - 44, 3, -Math.PI / 2, -Math.PI / 2 + 6.283 * (1 - h.rl / h.g.reload)); c.stroke(); } }
        if (h.sl && h.sl.lock) E.outlined(c, T({ ja: '狙撃', en: 'SNIPER' }), h.x, h.y - 30, 6.5, '#ff8787');
      });
      if (s.apc && s.apc.hp > 0 && s.apc.rl > 0) E.outlined(c, T({ ja: 'リロード', en: 'RELOAD' }), s.apc.x, s.apc.y - 34, 7, '#ffd43b');
      c.strokeStyle = 'rgba(201,42,42,.5)'; c.lineWidth = 0.8; c.setLineDash([3, 3]); c.beginPath(); c.arc(s.flag.x, s.flag.y, 90, 0, 6.283); c.stroke(); c.setLineDash([]);
      s.drawFlag(c, s.flag.x, s.flag.y + 4);
      c.restore();
      if (s.st.theme === 'town') { c.strokeStyle = 'rgba(170,190,230,.16)'; c.lineWidth = 1; c.beginPath(); for (var r = 0; r < 40; r++) { var rx = (r * 97 + E.t * 60) % 440 - 10, ry = VT + (r * 131 + E.t * 520) % VH; c.moveTo(rx, ry); c.lineTo(rx - 3, ry + 10); } c.stroke(); }
      s.drawBar(c, E);
    },
    drawMap: function (c) { // 右上の全体マップ
      var s = this, mw = 52, mh = Math.min(150, mw * s.MH / 420), mx = 420 - mw - 8, my = VT + 8, kx = mw / 420, ky = mh / s.MH;
      c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(mx, my, mw, mh); c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = 1; c.strokeRect(mx, my, mw, mh);
      c.fillStyle = 'rgba(160,160,170,.25)'; c.fillRect(mx + s.st.x0 * kx, my, (s.st.x1 - s.st.x0) * kx, mh);
      c.fillStyle = '#d0b48a'; c.fillRect(mx + s.door.x * kx, my + s.door.y * ky, s.door.w * kx, 2);
      s.obs.forEach(function (o) { if (o.max && o.hp > 0 && o !== s.door) { c.fillStyle = '#a0784a'; c.fillRect(mx + o.x * kx, my + o.y * ky, Math.max(1, o.w * kx), 1.5); } });
      c.fillStyle = '#ff6b6b'; s.hs.forEach(function (h) { c.fillRect(mx + h.x * kx - 0.75, my + h.y * ky - 0.75, 1.5, 1.5); });
      c.fillStyle = '#a9e34b'; s.zs.forEach(function (z) { c.fillRect(mx + z.x * kx - 0.75, my + z.y * ky - 0.75, 1.5, 1.5); });
      c.fillStyle = '#ff3b3b'; c.fillRect(mx + s.flag.x * kx - 1.5, my + s.flag.y * ky - 1.5, 3, 3);
      c.strokeStyle = '#fff'; c.strokeRect(mx + s.camX * kx, my + s.camY * ky, VW * kx, VWH * ky);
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
          s.icon(c, i === 0 ? 'walk0' : ZSPR[i], ZSPR[i], x + w / 2, y + 36, i === 4 ? 52 : i === 1 ? 46 : 50, Math.floor(E.t * 8 + i) % 8);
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
