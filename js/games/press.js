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

  /* ---- 絵（面ごとの工場・プレス機・スクラップ・素材ブロック） ---- */
  function lg(c, x0, y0, x1, y1, st) { var g = c.createLinearGradient(x0, y0, x1, y1); st.forEach(function (s) { g.addColorStop(s[0], s[1]); }); return g; }
  function R(c, x, y, w, h, col) { c.fillStyle = col; c.fillRect(x, y, w, h); }
  function O(c, x, y, rx, ry, col) { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 6.283); c.fill(); }
  function L(c, p, col, w) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); p.forEach(function (q, i) { c[i ? 'lineTo' : 'moveTo'](q[0], q[1]); }); c.stroke(); }
  function P(c, p, col) { c.fillStyle = col; c.beginPath(); p.forEach(function (q, i) { c[i ? 'lineTo' : 'moveTo'](q[0], q[1]); }); c.closePath(); c.fill(); }
  function sh(col, k) { return A.css2(col, k); }
  function wh(col, k) { return A.css(A.mix(A.hex(col), [255, 255, 255], k)); }
  // 丸い筒の明るさ（v：たて置き＝左右に変わる）
  function tube(c, x, y, w, h, col, side) { R(c, x, y, w, h, lg(c, x, y, side ? x : x + w, side ? y + h : y, [[0, sh(col, 0.82)], [0.25, wh(col, 0.6)], [0.42, wh(col, 0.12)], [0.72, sh(col, 0.72)], [0.92, sh(col, 0.55)], [1, sh(col, 0.75)]])); }
  function can3(c, w, y0, h, ry, col) { c.fillStyle = lg(c, 0, 0, w, 0, [[0, sh(col, 0.78)], [0.24, wh(col, 0.55)], [0.42, sh(col, 1.02)], [0.78, sh(col, 0.66)], [1, sh(col, 0.8)]]); c.beginPath(); c.moveTo(0, y0); c.lineTo(0, y0 + h - ry); c.ellipse(w / 2, y0 + h - ry, w / 2, ry, 0, Math.PI, 0, true); c.lineTo(w, y0); c.closePath(); c.fill(); }
  function bolt(c, x, y, r) { O(c, x + 0.4, y + 0.7, r, r, 'rgba(10,20,30,.45)'); O(c, x, y, r, r, '#aab6c1'); O(c, x - r * 0.25, y - r * 0.3, r * 0.5, r * 0.45, '#f4f8fb'); }
  function hazard(c, x, y, w, h, st) { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); R(c, x, y, w, h, '#f6b91c'); for (var q = x - h - st; q < x + w; q += st) P(c, [[q, y + h], [q + h, y], [q + h + st / 2, y], [q + st / 2, y + h]], '#2a2d33'); R(c, x, y, w, 1, 'rgba(255,255,255,.4)'); R(c, x, y + h - 1.2, w, 1.2, 'rgba(0,0,0,.3)'); c.restore(); }
  function rust(c, w, h, seed, n) { var r = A.rng(seed); for (var i = 0; i < n; i++) O(c, r() * w, h * (0.3 + r() * 0.65), 0.8 + r() * 2.2, 0.6 + r() * 1.4, 'rgba(140,70,25,' + (0.18 + r() * 0.25) + ')'); }

  // スクラップの絵：左上が (0,0)、大きさ w×h（当たり判定と同じ）
  var ART = {
    can: function (c, w, h) { can3(c, w, 3, h - 3, 3, '#c3ccd4'); c.save(); c.beginPath(); c.rect(0, 9, w, h - 19); c.clip(); can3(c, w, 0, h + 4, 3, '#dc3a34'); P(c, [[0, 26], [9, 19], [20, 22], [w, 15], [w, 20], [20, 27], [9, 24], [0, 31]], '#fff3e2'); O(c, w * 0.42, 17, 4.5, 4.5, '#ffd15a'); c.restore(); c.save(); c.globalAlpha = 0.28; R(c, w * 0.62, 4, w * 0.38, h - 6, '#301018'); c.restore(); R(c, 0, 8, w, 1.2, '#eef3f6'); R(c, 0, h - 10, w, 1.2, '#eef3f6'); P(c, [[w - 1, 14], [w - 9, 20], [w - 1, 25]], 'rgba(40,10,10,.4)'); L(c, [[w - 1, 14], [w - 9, 20]], 'rgba(255,220,210,.8)', 1); O(c, w / 2, 3, w / 2, 3, '#eef2f5'); O(c, w / 2, 3.3, w / 2 - 2, 2.1, '#98a4ae'); O(c, w / 2 + 2, 3.2, 4, 1, '#dfe6eb'); },
    drum: function (c, w, h) { can3(c, w, 4, h - 4, 4, '#2478c4'); [0.36, 0.66].forEach(function (k) { var y = h * k; R(c, -0.6, y - 2, w + 1.2, 2, 'rgba(210,235,255,.55)'); R(c, -0.6, y, w + 1.2, 2.2, 'rgba(5,30,70,.5)'); }); R(c, w * 0.3, h * 0.44, w * 0.4, 8, '#ffe08a'); P(c, [[w / 2, h * 0.44 + 1], [w / 2 + 4, h * 0.44 + 7], [w / 2 - 4, h * 0.44 + 7]], '#d9480f'); rust(c, w, h, 5, 16); O(c, w / 2, 4, w / 2, 4, '#7db9ec'); O(c, w / 2, 4.5, w / 2 - 2.5, 2.8, '#1c5f9f'); O(c, w * 0.32, 4.6, 3, 1.2, '#c9d6e0'); },
    fridge: function (c, w, h) { E.rr(c, 0, 0, w, h - 2, 3); c.fillStyle = lg(c, 0, 0, w, 0, [[0, '#ffffff'], [0.7, '#e4ebf0'], [1, '#a9b8c4']]); c.fill(); R(c, w - 5, 3, 5, h - 6, 'rgba(70,95,120,.35)'); R(c, 0, 0, w, 2, '#fff'); [[2, h * 0.36], [h * 0.36 + 3, h - 6]].forEach(function (q) { E.rr(c, 1.5, q[0], w - 7, q[1] - q[0], 2); c.fillStyle = lg(c, 0, q[0], w, q[1], [[0, '#fdfefe'], [0.5, '#eaf0f4'], [1, '#c7d3dc']]); c.fill(); c.strokeStyle = '#8fa1b0'; c.lineWidth = 0.9; c.stroke(); }); E.rr(c, w - 13, 7, 3, 13, 1.5); c.fillStyle = '#6b7c8b'; c.fill(); E.rr(c, w - 13, h * 0.36 + 7, 3, 17, 1.5); c.fill(); R(c, w - 12.6, 8, 1, 11, '#eaf2f7'); R(c, w - 12.6, h * 0.36 + 8, 1, 15, '#eaf2f7'); R(c, 6, 8, 5, 5, '#f7b92a'); R(c, 13, 11, 4, 5, '#e5604d'); O(c, 9, h * 0.62, 2, 2, '#3fa7d6'); P(c, [[4, h - 8], [15, h - 20], [18, h - 12], [26, h - 8]], 'rgba(120,70,30,.2)'); R(c, 4, h - 3, 6, 3, '#3a4550'); R(c, w - 12, h - 3, 6, 3, '#3a4550'); },
    coil: function (c, w, h) { var n = 6, st = (w - 10) / (n - 1), i; c.lineCap = 'round'; for (i = 0; i < n; i++) { c.strokeStyle = '#7c3a10'; c.lineWidth = 3.4; c.beginPath(); c.ellipse(5 + i * st, h / 2, 4.4, h / 2 - 2.2, 0, Math.PI * 0.5, Math.PI * 1.5); c.stroke(); } for (i = 0; i < n; i++) { c.lineWidth = 4.4; c.strokeStyle = '#a34c12'; c.beginPath(); c.ellipse(5 + i * st, h / 2, 4.4, h / 2 - 2.2, 0, -Math.PI * 0.5, Math.PI * 0.5); c.stroke(); c.lineWidth = 2.8; c.strokeStyle = lg(c, 0, 0, 0, h, [[0, '#ffd9ae'], [0.3, '#ff9d45'], [0.7, '#e0731c'], [1, '#9a4510']]); c.stroke(); } L(c, [[1, h - 3], [5, h - 2]], '#e0731c', 3); L(c, [[w - 5, 2], [w - 1, 4]], '#ffb56b', 3); },
    pipe: function (c, w, h) { tube(c, 2, 2, w - 6, h - 4, '#e07a30', 1); [[0, 8], [w * 0.52, 7], [w - 11, 7]].forEach(function (q) { tube(c, q[0], 0, q[1], h, '#c9611f', 1); R(c, q[0], 0, 1, h, 'rgba(255,230,200,.6)'); }); O(c, w - 4, h / 2, 4, h / 2, '#ffc48c'); O(c, w - 3.6, h / 2, 2.9, h / 2 - 2.4, '#4a2008'); rust(c, w * 0.5, h, 9, 5); O(c, 20, h * 0.62, 4, 2, 'rgba(60,150,120,.45)'); },
    wire: function (c, w, h) { R(c, 5, 5, w - 10, h - 10, lg(c, 0, 5, 0, h - 5, [[0, '#a2470f'], [0.25, '#ffc48a'], [0.5, '#e8792a'], [1, '#7a340b']])); for (var i = 0; i < 9; i++) L(c, [[7 + i * 3.2, 5], [6 + i * 3.2, h - 5]], i % 2 ? 'rgba(90,35,5,.6)' : 'rgba(255,225,190,.5)', 1); [0, w - 7].forEach(function (x, k) { E.rr(c, x, 0, 7, h, 2); c.fillStyle = lg(c, x, 0, x + 7, 0, [[0, '#e0b06c'], [0.5, '#bd8443'], [1, '#7d5022']]); c.fill(); for (var j = 1; j < 4; j++) R(c, x, h * j / 4, 7, 0.9, 'rgba(70,35,10,.5)'); bolt(c, x + 3.5, h / 2, 1.6); }); L(c, [[w - 9, h - 6], [w - 4, h - 1.5], [w - 14, h - 1]], '#f08a35', 2); },
    tv: function (c, w, h) { L(c, [[w / 2 - 4, 1], [w / 2 - 12, -10]], '#7d8a97', 1.8); L(c, [[w / 2 + 4, 1], [w / 2 + 12, -10]], '#7d8a97', 1.8); O(c, w / 2 - 12, -10, 1.6, 1.6, '#e8eef3'); O(c, w / 2 + 12, -10, 1.6, 1.6, '#e8eef3'); E.rr(c, 0, 0, w, h - 2, 5); c.fillStyle = lg(c, 0, 0, 0, h, [[0, '#a8673a'], [0.12, '#8a4f28'], [1, '#54301a']]); c.fill(); E.rr(c, 3, 3.5, w - 14, h - 9, 6); c.fillStyle = '#22292f'; c.fill(); E.rr(c, 5, 5.5, w - 18, h - 13, 6); c.fillStyle = lg(c, 5, 5, w - 13, h - 8, [[0, '#b9f3cf'], [0.35, '#4fc988'], [1, '#17683f']]); c.fill(); P(c, [[9, 7], [20, 7], [11, h - 10], [7, h - 12]], 'rgba(255,255,255,.35)'); L(c, [[24, 9], [20, 18], [25, 22], [22, 30]], 'rgba(255,255,255,.6)', 0.8); O(c, w - 5.6, 9, 3, 3, '#e8d7b0'); O(c, w - 5.6, 18, 3, 3, '#e8d7b0'); for (var i = 0; i < 4; i++) R(c, w - 8.4, 25 + i * 3, 5.6, 1.2, '#2c1a0e'); R(c, 5, h - 3, 5, 3, '#2c1a0e'); R(c, w - 10, h - 3, 5, 3, '#2c1a0e'); },
    board: function (c, w, h) { E.rr(c, 0, 0, w, h, 1.5); c.fillStyle = lg(c, 0, 0, 0, h, [[0, '#46b866'], [1, '#1d7a3b']]); c.fill(); [[1, 5, 8, 5], [8, 5, 12, 2], [18, 9, 24, 9], [24, 9, 27, 14], [33, 13, 39, 13]].forEach(function (q) { L(c, [[q[0], q[1]], [q[2], q[3]]], '#d9e86a', 0.8); }); [[5, 4, 11, 8], [22, 3, 9, 6]].forEach(function (q) { for (var i = 0; i < q[2] - 2; i += 2.4) { R(c, q[0] + 1 + i, q[1] - 1.4, 1, q[3] + 2.8, '#e6edf2'); } R(c, q[0], q[1], q[2], q[3], '#22282e'); R(c, q[0], q[1], q[2], 1.2, '#5a6772'); }); [[35, 5, '#3f7fd0'], [35, 11, '#e8a22c'], [19, 13, '#d64a3a']].forEach(function (q) { O(c, q[0], q[1], 2.4, 2.4, sh(q[2], 0.6)); O(c, q[0], q[1] - 0.6, 2, 2, q[2]); }); for (var i = 0; i < 15; i++) R(c, 2 + i * 2.5, h - 3, 1.5, 3, '#ffd25a'); },
    phone: function (c, w, h) { E.rr(c, 0, 0, w, h, 4); c.fillStyle = lg(c, 0, 0, w, 0, [[0, '#8794a0'], [0.12, '#2a323a'], [1, '#14181d']]); c.fill(); E.rr(c, 2, 3, w - 4, h - 7, 2); c.fillStyle = lg(c, 0, 0, w, h, [[0, '#8fe0ff'], [0.5, '#3a8fe0'], [1, '#6a4fd0']]); c.fill(); ['#ffd43b', '#69db7c', '#ff8787', '#fff', '#ffa94d', '#66d9e8'].forEach(function (k, i) { E.rr(c, 4.2 + (i % 3) * 5.6, 8 + (i / 3 | 0) * 6.6, 4.2, 4.2, 1.2); c.fillStyle = k; c.fill(); }); L(c, [[w - 3, 5], [14, 20], [17, 24], [8, h - 5]], 'rgba(255,255,255,.75)', 0.8); L(c, [[14, 20], [3, 23]], 'rgba(255,255,255,.75)', 0.7); L(c, [[17, 24], [w - 3, 27]], 'rgba(255,255,255,.6)', 0.7); R(c, w / 2 - 3, h - 2.6, 6, 1.1, '#9aa7b2'); },
    pc: function (c, w, h) { E.rr(c, 2, 0, w - 4, h * 0.7, 3); c.fillStyle = lg(c, 0, 0, w, h * 0.7, [[0, '#f7f0de'], [0.6, '#ded3b9'], [1, '#a4987c']]); c.fill(); E.rr(c, 6, 3.5, w - 12, h * 0.7 - 9, 2.5); c.fillStyle = '#1b2a26'; c.fill(); R(c, 8, 5.5, w - 16, 1, 'rgba(255,255,255,.25)'); [[9, 14], [9, 22], [12, 12], [9, 18]].forEach(function (q, i) { R(c, q[0], 7.5 + i * 4.2, q[1], 1.9, '#62e88f'); }); P(c, [[w - 18, 4], [w - 9, 4], [w - 20, h * 0.7 - 6], [w - 27, h * 0.7 - 6]], 'rgba(255,255,255,.13)'); O(c, w - 8, h * 0.7 - 3, 1.2, 1.2, '#4fe07c'); R(c, w * 0.32, h * 0.7, w * 0.36, 3, '#8d8168'); P(c, [[2, h - 10], [w - 2, h - 10], [w, h - 1], [0, h - 1]], '#d6caae'); R(c, 0, h - 2, w, 2, '#8d8168'); for (var i = 0; i < 9; i++) for (var j = 0; j < 2; j++) R(c, 4 + i * 4.3, h - 8.6 + j * 3.2, 3.2, 2.2, j ? '#fbf7ea' : '#efe7d2'); },
    engine: function (c, w, h) { for (var i = 0; i < 4; i++) { tube(c, 9 + i * 9, -6, 5, 9, '#d8dfe5'); R(c, 10 + i * 9, -6.5, 3, 2, '#2b3138'); } E.rr(c, 5, 1, w - 9, 11, 2.5); c.fillStyle = lg(c, 0, 1, 0, 12, [[0, '#f0705a'], [0.4, '#c93a29'], [1, '#7c1c12']]); c.fill(); R(c, 9, 3, w - 17, 1.4, 'rgba(255,230,220,.65)'); R(c, 3, 11, w - 5, h - 18, lg(c, 0, 11, w, h, [[0, '#c5ced6'], [0.4, '#8d99a4'], [1, '#56616b']])); for (i = 0; i < 4; i++) { R(c, 15 + i * 8, 14, 5, 10, '#5b6670'); R(c, 15 + i * 8, 14, 1.4, 10, '#dde4ea'); } R(c, 3, 26, w - 5, 1.6, '#434d56'); P(c, [[7, h - 7], [w - 4, h - 7], [w - 8, h], [12, h]], '#39424b'); R(c, 12, h - 6, w - 24, 1.2, '#7c8893'); bolt(c, 19, 30, 1.4); bolt(c, 30, 30, 1.4); bolt(c, 41, 30, 1.4); c.strokeStyle = '#1b2026'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(3, 14); c.lineTo(1.4, 28); c.moveTo(12, 15); c.lineTo(15, 28); c.stroke(); [[7.5, 14, 5.4], [8, 28, 7.4]].forEach(function (q) { O(c, q[0], q[1], q[2], q[2], '#23292f'); O(c, q[0], q[1], q[2] - 1.6, q[2] - 1.6, '#aab6c0'); O(c, q[0] - 1, q[1] - 1, q[2] * 0.36, q[2] * 0.36, '#f3f7fa'); O(c, q[0], q[1], 1.5, 1.5, '#39424b'); }); },
    safe: function (c, w, h) { E.rr(c, 0, 0, w, h - 3, 3); c.fillStyle = lg(c, 0, 0, w, h, [[0, '#7f93a6'], [0.35, '#4c6076'], [1, '#26323f']]); c.fill(); R(c, 1, 0.6, w - 2, 1.6, '#b9c8d6'); E.rr(c, 4, 4, w - 8, h - 11, 2); c.fillStyle = lg(c, 0, 4, w, h, [[0, '#6b8097'], [1, '#33434f']]); c.fill(); c.strokeStyle = '#1b252f'; c.lineWidth = 1.6; c.stroke(); L(c, [[5.4, h - 9], [5.4, 5.4], [w - 6, 5.4]], 'rgba(220,235,248,.6)', 1); [10, h - 18].forEach(function (y) { tube(c, 1, y, 4, 7, '#c4a24a'); }); O(c, w * 0.42, h * 0.42, 8.4, 8.4, '#1f2a34'); O(c, w * 0.42, h * 0.42, 7, 7, '#e9c452'); O(c, w * 0.42 - 1.6, h * 0.42 - 2, 3.4, 2.8, '#fff0b4'); c.strokeStyle = '#5a420c'; c.lineWidth = 0.9; for (var i = 0; i < 12; i++) { var a = i / 12 * 6.283; c.beginPath(); c.moveTo(w * 0.42 + Math.cos(a) * 5.2, h * 0.42 + Math.sin(a) * 5.2); c.lineTo(w * 0.42 + Math.cos(a) * 6.8, h * 0.42 + Math.sin(a) * 6.8); c.stroke(); } O(c, w * 0.42, h * 0.42, 2, 2, '#6b5010'); L(c, [[w * 0.76, h * 0.32], [w * 0.76, h * 0.56]], '#dfe7ee', 3); O(c, w * 0.76, h * 0.44, 2.6, 2.6, '#98a5b1'); R(c, 4, h - 3, 7, 3, '#1b252f'); R(c, w - 11, h - 3, 7, 3, '#1b252f'); },
    bike: function (c, w, h) { var a = [11, h - 11], b = [w - 11, h - 11], m = w / 2, i; [a, b].forEach(function (q) { c.strokeStyle = 'rgba(200,212,222,.95)'; c.lineWidth = 0.6; for (i = 0; i < 8; i++) { var t = i / 8 * 3.1416; c.beginPath(); c.moveTo(q[0] + Math.cos(t) * 8, q[1] + Math.sin(t) * 8); c.lineTo(q[0] - Math.cos(t) * 8, q[1] - Math.sin(t) * 8); c.stroke(); } c.strokeStyle = '#1f252b'; c.lineWidth = 3; c.beginPath(); c.arc(q[0], q[1], 9.5, 0, 6.283); c.stroke(); c.strokeStyle = '#dfe7ed'; c.lineWidth = 1.2; c.beginPath(); c.arc(q[0], q[1], 7.6, 0, 6.283); c.stroke(); O(c, q[0], q[1], 2, 2, '#77848f'); }); c.lineJoin = 'round'; c.lineCap = 'round'; var f = [[a[0], a[1]], [m - 5, 9], [m + 9, 9], [m - 2, h - 10], [a[0], a[1]]]; [['#7d1717', 3.8, 0.5], ['#e8413a', 2.8, 0], ['#ffb3a8', 0.8, -0.8]].forEach(function (k) { c.save(); c.translate(0, k[2]); L(c, f, k[0], k[1]); L(c, [[m - 6, 6], [m - 2, h - 10]], k[0], k[1]); L(c, [[m + 8, 5], [b[0], b[1]]], k[0], k[1]); c.restore(); }); L(c, [[m + 5, 2], [m + 9, 3], [m + 13, 1.6]], '#c9d3db', 2.2); E.rr(c, m - 13, 2.4, 13, 4, 2); c.fillStyle = '#2a2320'; c.fill(); R(c, m - 11, 2.8, 8, 1, '#83756c'); O(c, m - 2, h - 10, 3.6, 3.6, '#aeb9c3'); O(c, m - 2, h - 10, 1.4, 1.4, '#39424b'); L(c, [[m - 2, h - 10], [m + 3, h - 4]], '#59656f', 1.8); },
    tire: function (c, w, h) { var r = w / 2, i, q; O(c, r, r, r, r, '#1d2126'); c.save(); c.translate(r, r); for (i = 0; i < 22; i++) { c.save(); c.rotate(i / 22 * 6.283); R(c, r - 3.6, -1.6, 3.8, 3, i % 2 ? '#3f474f' : '#0e1114'); c.restore(); } c.restore(); O(c, r, r, r - 3.6, r - 3.6, lg(c, 4, 4, w - 6, h - 6, [[0, '#6d7780'], [0.4, '#3b434a'], [1, '#1c2024']])); c.strokeStyle = 'rgba(200,210,220,.35)'; c.lineWidth = 0.9; c.beginPath(); c.arc(r, r, r - 7, 0, 6.283); c.stroke(); O(c, r, r, r * 0.52, r * 0.52, '#0f1215'); O(c, r + 0.8, r + 1, r * 0.44, r * 0.44, lg(c, r - 8, r - 8, r + 8, r + 8, [[0, '#15191d'], [1, '#6f6455']])); c.strokeStyle = '#8b97a2'; c.lineWidth = 1.2; c.beginPath(); c.arc(r, r, r * 0.52, 0.4, 2.4); c.stroke(); },
    crate: function (c, w, h) { R(c, 0, 0, w, h, '#5d3c1d'); for (var i = 0; i < 4; i++) { var y = 1 + i * (h - 1) / 4; R(c, 1, y, w - 2, (h - 1) / 4 - 1.2, lg(c, 0, y, 0, y + h / 4, [[0, ['#d8a869', '#c99554', '#dcae72', '#c08a4a'][i]], [1, '#9a6a36']])); L(c, [[4, y + 4], [w * 0.4, y + 5.4], [w - 5, y + 3.6]], 'rgba(90,50,15,.35)', 0.8); } c.lineCap = 'butt'; L(c, [[4, h - 4], [w - 4, 4]], '#6d451f', 7); L(c, [[4, h - 4.6], [w - 4, 3.4]], '#cf9d5c', 5); [[0, 0, w, 5], [0, h - 5, w, 5], [0, 0, 5, h], [w - 5, 0, 5, h]].forEach(function (q) { R(c, q[0], q[1], q[2], q[3], '#b98548'); R(c, q[0], q[1], q[2], 1, '#efc98f'); R(c, q[0], q[1], 1, q[3], '#efc98f'); R(c, q[0], q[1] + q[3] - 1, q[2], 1, '#6a431c'); R(c, q[0] + q[2] - 1, q[1], 1, q[3], '#6a431c'); }); [[2.6, 2.6], [w - 2.6, 2.6], [2.6, h - 2.6], [w - 2.6, h - 2.6]].forEach(function (q) { bolt(c, q[0], q[1], 1); }); },
    gold: function (c, w, h) { P(c, [[4, h], [0, h * 0.4], [w * 0.3, 0], [w * 0.75, h * 0.15], [w, h * 0.6], [w - 4, h]], '#a85f00'); [[[[2, h * 0.45], [w * 0.3, 1], [w * 0.42, h * 0.5]], '#fff6c4'], [[[w * 0.3, 1], [w * 0.74, h * 0.18], [w * 0.42, h * 0.5]], '#ffe26b'], [[[w * 0.74, h * 0.18], [w - 1, h * 0.6], [w * 0.68, h * 0.7], [w * 0.42, h * 0.5]], '#ffc928'], [[[2, h * 0.45], [w * 0.42, h * 0.5], [w * 0.3, h - 1], [5, h - 1]], '#fbbd1b'], [[[w * 0.42, h * 0.5], [w * 0.68, h * 0.7], [w * 0.62, h - 1], [w * 0.3, h - 1]], '#f09c0a'], [[[w * 0.68, h * 0.7], [w - 1, h * 0.6], [w - 5, h - 1], [w * 0.62, h - 1]], '#cf7a00']].forEach(function (q) { P(c, q[0], q[1]); }); },
    box: function (c, w, h) { A.block(c, 0, 0, w, h, 3, '#a13fc0', 'gloss'); R(c, w / 2 - 4, 1, 8, h - 2, lg(c, w / 2 - 4, 0, w / 2 + 4, 0, [[0, '#ffe08a'], [0.5, '#f5b82e'], [1, '#b87a10']])); R(c, 1, 8, w - 2, 1.2, 'rgba(50,0,70,.45)'); R(c, 1, 9.2, w - 2, 0.8, 'rgba(255,220,255,.5)'); [[4, 4], [w - 4, 4], [4, h - 4], [w - 4, h - 4]].forEach(function (q) { bolt(c, q[0], q[1], 1.7); }); O(c, w / 2, h / 2 + 2, 11.5, 11.5, '#5c1a75'); O(c, w / 2, h / 2 + 1.4, 10.4, 10.4, '#8a2fa8'); E.outlined(c, '?', w / 2, h / 2 + 2.6, 19, '#fff'); }
  };
  // スクラップの絵を1回だけ描き、暗いふちをつけて背景から浮かせる。hit：1回プレスされてへこんだ姿
  function itemSpr(k, hit) {
    var kd = KINDS[k], m = 14; return A.spr('press_' + k + (hit ? 'x' : ''), kd.w + m * 2, kd.h + m * 2, function (c) {
      var q = 2, W = kd.w + m * 2, H = kd.h + m * 2, t = A.layer(W, H, function (d) { d.translate(m, m); ART[k](d, kd.w, kd.h); if (hit) { d.globalCompositeOperation = 'source-atop'; [[0, 0.2, 0.5, 0.42, 0.3, 0.62], [1, 0.12, 0.62, 0.34, 0.8, 0.58], [0.1, 0.86, 0.45, 0.66, 0.9, 0.9]].forEach(function (z) { P(d, [[z[0] * kd.w, z[1] * kd.h], [z[2] * kd.w, z[3] * kd.h], [z[4] * kd.w, z[5] * kd.h]], 'rgba(8,14,22,.42)'); L(d, [[z[0] * kd.w, z[1] * kd.h], [z[2] * kd.w, z[3] * kd.h], [z[4] * kd.w, z[5] * kd.h]], 'rgba(255,255,255,.75)', 1.3); }); } }, q), b = A.layer(W, H, function (d) { d.drawImage(t, 0, 0, W, H); d.globalCompositeOperation = 'source-in'; d.fillStyle = '#1a2733'; d.fillRect(0, 0, W, H); }, q);
      c.globalAlpha = 0.6; [[-0.9, 0], [0.9, 0], [0, -0.9], [0, 0.9]].forEach(function (o) { c.drawImage(b, -W / 2 + o[0], -H / 2 + o[1], W, H); }); c.globalAlpha = 1; c.drawImage(t, -W / 2, -H / 2, W, H);
    });
  }
  // つぶした素材のかたまり（中心・一辺26で描いて縮める）。鉄＝しわの寄った鋼、銅＝赤がね、電子＝基板のかけら
  function cubeSpr(m, v) {
    return A.spr('press_cube' + m + (v = v || 0), 28, 28, function (c) {
      var b = { I: '#a9b4be', C: '#ee8a34', E: '#3fb563' }[m], r = A.rng((m === 'I' ? 3 : 8) + v * 5), i; c.translate(-13, -13); R(c, 0, 0, 26, 26, sh(b, 0.42)); P(c, [[0, 26], [0, 0], [26, 0], [23, 3], [3, 3], [3, 23]], wh(b, 0.62)); R(c, 3, 3, 20, 20, lg(c, 3, 3, 20, 23, [[0, wh(b, 0.25)], [0.5, b], [1, sh(b, 0.72)]]));
      c.save(); c.beginPath(); c.rect(2, 2, 22, 22); c.clip();
      if (m === 'E') { R(c, 6, 6, 9, 8, '#1f272d'); R(c, 6, 6, 9, 1.5, '#66747f'); for (i = 0; i < 4; i++) { R(c, 7 + i * 2.1, 4.6, 1, 1.6, '#eef3f6'); R(c, 7 + i * 2.1, 13.8, 1, 1.6, '#eef3f6'); } L(c, [[15, 10], [19, 10], [21, 14], [21, 23]], '#ffe27a', 1.4); L(c, [[4, 18], [10, 18], [13, 21], [22, 21]], '#ffe27a', 1.4); O(c, 19, 6.5, 2.2, 2.2, '#ff8b5c'); }
      else { for (i = 0; i < 6; i++) { var x = 3 + r() * 20, y = 3 + r() * 20, x2 = 3 + r() * 20, y2 = 3 + r() * 20, x3 = 3 + r() * 20, y3 = 3 + r() * 20; P(c, [[x, y], [x2, y2], [x3, y3]], i % 2 ? 'rgba(255,255,255,.2)' : 'rgba(20,15,20,.2)'); L(c, [[x, y], [x2, y2]], 'rgba(255,255,255,.55)', 0.9); L(c, [[x + 0.8, y + 1], [x2 + 0.8, y2 + 1]], 'rgba(10,15,25,.35)', 0.9); } }
      c.restore();
    });
  }
  var PLAN = { I: '#f1f6fa', C: '#ffb14e', E: '#7dffa0' };
  function planSpr(m) { return A.spr('press_plan' + m, 14, 14, function (c) { c.translate(-6.5, -6.5); R(c, 1, 1, 11, 11, { I: '#5f97cc', C: '#8f6a4e', E: '#2f9470' }[m]); c.strokeStyle = PLAN[m]; c.lineWidth = 1.2; c.setLineDash([2.4, 1.6]); c.strokeRect(1.2, 1.2, 10.6, 10.6); c.setLineDash([]); if (m === 'C') O(c, 6.5, 6.5, 1.5, 1.5, PLAN.C); if (m === 'E') { L(c, [[6.5, 4], [6.5, 9]], PLAN.E, 1.2); L(c, [[4, 6.5], [9, 6.5]], PLAN.E, 1.2); } }, 3); }

  // 面ごとの工場：wall=上の壁、low=腰から下の壁、win=[窓の左端・幅]、out=窓の外の景色
  var SITE = [
    { wall: ['brick', '#c98a6a'], low: '#a8bcae', win: [[14, 108], [156, 108], [298, 108]], arch: 1, out: 'town' },
    { wall: ['plaster', '#efe2c6'], low: '#a9b8c4', win: [[10, 122], [149, 122], [288, 122]], out: 'hill' },
    { wall: ['concrete', '#cdd3d6'], low: '#b9b3a2', win: [[12, 88], [112, 88], [220, 88], [320, 88]], out: 'mount' },
    { wall: ['wood', '#d7b98f'], low: '#9fb9bd', win: [[14, 180], [226, 180]], out: 'sea' },
    { wall: ['metal', '#b9cad6'], low: '#b3ab9c', win: [[8, 128], [146, 128], [284, 128]], out: 'city' },
    { wall: ['brick', '#b9705a'], low: '#b7b09a', win: [[22, 84], [118, 84], [218, 84], [314, 84]], arch: 1, out: 'autumn' },
    { wall: ['plaster', '#dfe7ea'], low: '#a6bac8', win: [[10, 194], [216, 194]], out: 'cloud' },
    { wall: ['metal', '#e2e9ee'], low: '#aeb6c6', win: [[14, 108], [156, 108], [298, 108]], out: 'snow' },
    { wall: ['brick', '#cfa184'], low: '#b6a99a', win: [[10, 122], [149, 122], [288, 122]], arch: 1, out: 'dusk' },
    { wall: ['concrete', '#c6cdd6'], low: '#a5b0b8', win: [[8, 194], [218, 194]], out: 'harbor' }
  ];
  // 窓の外の景色（420×230）
  function outside(k) {
    return A.layer(420, 230, function (c, w, h) {
      var i, dusk = k === 'dusk', sk = dusk ? ['#7f9fe0', '#ffd6a0'] : k === 'snow' ? ['#8ec4ee', '#eef8ff'] : k === 'autumn' ? ['#74bdf0', '#fdf0d6'] : ['#5fb4f2', '#dff3ff']; A.sky(c, w, h, sk[0], sk[1], dusk ? [330, 120, 16] : [60, 34, 13], dusk ? '#ffb45c' : '#fff3c0');
      [[90, 50, 34], [250, 34, 42], [370, 66, 30], [180, 84, 24]].concat(k === 'cloud' ? [[40, 120, 46], [140, 160, 60], [300, 130, 66], [400, 180, 54], [220, 200, 60]] : []).forEach(function (q) { A.cloud(c, q[0], q[1], q[2], dusk ? 0.6 : 0.92); });
      if (k === 'town') { A.skyline(c, w, 200, 70, '#a9c0d6', 4); A.ridge(c, w, h, 196, 8, '#8fc07a', 3, 90); [[60, '#c0503a'], [205, '#3f78b5'], [345, '#4d9067']].forEach(function (q) { A.house(c, q[0], 222, 52, q[1]); A.tree(c, q[0] + 40, 224, 34, 'round', q[0]); }); }
      if (k === 'hill') { A.ridge(c, w, h, 150, 34, '#a9cbb5', 5, 130); A.ridge(c, w, h, 182, 20, '#8cc070', 8, 110); for (i = 0; i < 13; i++) A.tree(c, 14 + i * 33, 214 + (i * 7) % 12, 26 + (i * 5) % 12, i % 3 ? 'round' : 'pine', i + 2); }
      if (k === 'mount' || k === 'snow') { [[70, 150, 128], [200, 190, 150], [345, 170, 138]].forEach(function (q) { var x = q[0], a = q[1] / 2, y = h - q[2]; P(c, [[x, y], [x + a, h], [x - a, h]], '#7f9bb8'); P(c, [[x, y], [x + a, h], [x + a * 0.1, h]], '#64809f'); P(c, [[x, y], [x + a * 0.42, y + q[2] * 0.42], [x + a * 0.2, y + q[2] * 0.34], [x + a * 0.04, y + q[2] * 0.46], [x - a * 0.18, y + q[2] * 0.33], [x - a * 0.4, y + q[2] * 0.4]], '#fbfdff'); P(c, [[x, y], [x + a * 0.42, y + q[2] * 0.42], [x + a * 0.2, y + q[2] * 0.34], [x + a * 0.06, y + q[2] * 0.42]], '#cfdeec'); }); A.ridge(c, w, h, 204, 8, k === 'snow' ? '#eaf3fa' : '#8cbb78', 4, 80); for (i = 0; i < 16; i++) A.tree(c, 8 + i * 27, 222, 24 + (i * 7) % 12, 'pine', i + 1, k === 'snow' ? [120, 160, 158] : null); }
      if (k === 'sea' || k === 'harbor') { A.fill(c, 'water', '#4aa8d2', 0, 150, w, 80); R(c, 0, 150, w, 2, 'rgba(255,255,255,.6)'); if (k === 'harbor') A.skyline(c, w, 152, 84, '#a6bdd2', 7); else A.ridge(c, 210, 152, 138, 14, '#a5c6bd', 6, 70); [[118, 182, 1], [330, 176, 0.9]].forEach(function (q) { c.save(); c.translate(q[0], q[1]); c.scale(q[2], q[2]); P(c, [[-46, -10], [48, -10], [38, 10], [-38, 10]], '#c8443a'); R(c, -46, -13, 94, 4, '#f4f6f8'); R(c, -36, -30, 24, 17, '#fff'); for (i = 0; i < 3; i++) R(c, -33 + i * 7, -26, 4, 5, '#4b6f8d'); ['#f2a93a', '#3f8fc8', '#4fae74', '#d86a4a'].forEach(function (z, j) { R(c, -6 + j * 12, -24, 11, 11, z); }); c.restore(); }); if (k === 'harbor') [30, 250].forEach(function (x) { L(c, [[x, 214], [x, 92], [x + 66, 92]], '#d9653a', 5); L(c, [[x + 22, 214], [x + 22, 92]], '#d9653a', 4); L(c, [[x, 150], [x + 22, 118]], '#b34f2b', 2); L(c, [[x + 58, 92], [x + 58, 130]], '#5a6773', 1.4); }); }
      if (k === 'city') { A.skyline(c, w, h, 130, '#b9cde0', 12); A.skyline(c, w, h, 84, '#93aec8', 5); for (i = 0; i < 11; i++) A.tree(c, 18 + i * 40, 230, 30, 'round', i + 3); }
      if (k === 'autumn') { A.ridge(c, w, h, 158, 26, '#d8b98a', 3, 120); A.ridge(c, w, h, 190, 12, '#b9b35c', 6, 90); for (i = 0; i < 14; i++) A.tree(c, 12 + i * 31, 208, 30 + (i * 7) % 10, 'round', i + 2, [[214, 120, 40], [226, 164, 48], [190, 78, 44]][i % 3]); R(c, 0, 216, w, 4, '#7a6a58'); }
      if (dusk) { A.ridge(c, w, h, 160, 30, '#9a8fc0', 5, 120); A.ridge(c, w, h, 190, 16, '#c08a7a', 8, 90); for (i = 0; i < 9; i++) A.tree(c, 20 + i * 48, 228, 34, 'round', i + 2, [104, 116, 84]); }
    }, 1.5);
  }
  function windowAt(c, x, w, arch, out) {
    var y = 200, h = 192, r = arch ? w / 2 : 0, ry = arch ? 28 : 0; function path(g) { c.beginPath(); c.moveTo(x - g, y + h + g); c.lineTo(x - g, y + ry); if (arch) c.ellipse(x + r, y + ry, r + g, ry + g, 0, Math.PI, 0); else { c.lineTo(x - g, y - g); c.lineTo(x + w + g, y - g); } c.lineTo(x + w + g, y + h + g); c.closePath(); }
    path(7); c.fillStyle = 'rgba(40,30,30,.3)'; c.fill(); path(5.5); c.fillStyle = lg(c, x, y, x + w, y + h, [[0, '#fbf8f0'], [1, '#c3c2ba']]); c.fill(); c.save(); path(0); c.clip(); c.drawImage(out, 0, y - 10, 420, 230); P(c, [[x, y], [x + 30, y], [x, y + 74]], 'rgba(255,255,255,.28)'); P(c, [[x + 44, y], [x + 62, y], [x, y + 152], [x, y + 108]], 'rgba(255,255,255,.2)'); R(c, x, y, w, 7, 'rgba(20,40,60,.22)'); R(c, x, y, 4, h, 'rgba(20,40,60,.2)');
    var n = Math.round(w / 32), i; c.fillStyle = '#4b5f6d'; for (i = 1; i < n; i++) c.fillRect(x + w * i / n - 1.6, y, 3.2, h); for (i = 1; i < 5; i++) c.fillRect(x, y + h * i / 5 - 1.6, w, 3.2); c.fillStyle = '#9db0bd'; for (i = 1; i < n; i++) c.fillRect(x + w * i / n - 1.6, y, 1.1, h); for (i = 1; i < 5; i++) c.fillRect(x, y + h * i / 5 - 1.6, w, 1.1); c.restore(); path(0); c.strokeStyle = '#3f525f'; c.lineWidth = 2.4; c.stroke();
    R(c, x - 9, y + h + 4, w + 18, 7, '#f1ece0'); R(c, x - 9, y + h + 10, w + 18, 2, '#a59f92'); R(c, x - 6, y + h + 12, w + 12, 5, 'rgba(30,30,40,.16)');
  }
  // 金型（ダイセット）：棚に並ぶ飾り
  function dieSet(c, x, y, w, col) { R(c, x, y - 7, w, 7, lg(c, 0, y - 7, 0, y, [[0, '#dfe6eb'], [1, '#8b98a3']])); R(c, x + 4, y - 11, w - 8, 4, col); R(c, x + 6, y - 17, w - 12, 3, '#aab6bf'); R(c, x, y - 25, w, 8, lg(c, 0, y - 25, 0, y - 17, [[0, '#e9eff3'], [1, '#97a4ae']])); [x + 3, x + w - 6].forEach(function (q) { tube(c, q, y - 17, 3, 10, '#d9b45a'); }); R(c, x + w / 2 - 3, y - 29, 6, 4, '#7d8a95'); }
  function backdrop(k) {
    var d = SITE[k - 1], out = outside(d.out); return A.layer(420, 590, function (c, W) {
      var i, x; A.fill(c, d.wall[0], d.wall[1], 0, 0, W, 470); A.mottle(c, 0, 90, W, 380, k + 3, 0.16, 120); R(c, 0, 90, W, 380, lg(c, 0, 90, 0, 470, [[0, 'rgba(40,50,70,.22)'], [0.35, 'rgba(255,250,235,.12)'], [1, 'rgba(255,250,235,.18)']]));
      d.win.forEach(function (q) { windowAt(c, q[0], q[1], d.arch, out); });
      // 腰から下の壁と床（スクラップが見やすいように、もようの少ない面）
      R(c, 0, 428, W, 84, d.low); A.mottle(c, 0, 428, W, 84, k, 0.12, 70); for (x = 0; x <= W; x += 70) { R(c, x - 0.6, 432, 1.2, 80, 'rgba(30,45,60,.16)'); R(c, x + 0.6, 432, 1, 80, 'rgba(255,255,255,.25)'); } R(c, 0, 424, W, 6, wh(d.low, 0.5)); R(c, 0, 430, W, 3, 'rgba(20,35,50,.22)'); R(c, 0, 506, W, 6, sh(d.low, 0.62));
      A.fill(c, 'concrete', '#b4bcb6', 0, 512, W, 78); R(c, 0, 512, W, 30, lg(c, 0, 512, 0, 542, [[0, 'rgba(20,35,50,.3)'], [1, 'rgba(20,35,50,.05)']]));
      // 棚：左に工具、右に金型
      [[6, 104], [312, 102]].forEach(function (q, j) { var y = 424; R(c, q[0], y, q[1], 5, '#7b8893'); R(c, q[0], y, q[1], 1.4, '#c7d2da'); [q[0] + 8, q[0] + q[1] - 12].forEach(function (z) { P(c, [[z, y + 5], [z + 4, y + 5], [z + 4, y + 16]], '#5c6872'); }); if (j) { dieSet(c, q[0] + 6, y, 40, '#7f94a8'); dieSet(c, q[0] + 54, y, 42, '#a78a5e'); } else { E.rr(c, q[0] + 8, y - 16, 32, 16, 2); c.fillStyle = '#b8514a'; c.fill(); R(c, q[0] + 8, y - 11, 32, 1.4, '#7f2f2b'); R(c, q[0] + 18, y - 19, 12, 3, '#59636c'); for (i = 0; i < 3; i++) { can3c(c, q[0] + 48 + i * 17, y - 15 - i % 2 * 3, 13, 15 + i % 2 * 3, ['#d9a83c', '#5f94b8', '#7fa06a'][i]); } } });
      // 光のすじ
      d.win.forEach(function (q) { P(c, [[q[0], 210], [q[0] + q[1], 210], [q[0] + q[1] + 120, 540], [q[0] + 90, 540]], lg(c, 0, 210, 0, 540, [[0, 'rgba(255,248,214,.30)'], [0.6, 'rgba(255,246,208,.17)'], [1, 'rgba(255,246,208,.10)']])); });
      // 天井の鉄骨：トラスと走行レール
      R(c, 0, 90, W, 66, 'rgba(38,52,68,.34)'); for (x = -20; x < W; x += 56) { L(c, [[x, 156], [x + 28, 108], [x + 56, 156]], '#5d6e7c', 5); L(c, [[x - 0.8, 155], [x + 27, 107]], '#a7b7c3', 1.4); } R(c, 0, 102, W, 8, '#73838f'); R(c, 0, 102, W, 2, '#b9c7d1'); R(c, 0, 154, W, 5, '#a9b8c3'); R(c, 0, 159, W, 13, lg(c, 0, 159, 0, 172, [[0, '#5c6d7a'], [1, '#7f909d']])); R(c, 0, 172, W, 7, '#93a3af'); for (x = 12; x < W; x += 24) bolt(c, x, 165.5, 1.7); c.globalAlpha = 0.85; hazard(c, 0, 179, W, 7, 22); c.globalAlpha = 1; R(c, 0, 186, W, 8, lg(c, 0, 186, 0, 194, [[0, 'rgba(20,30,45,.34)'], [1, 'rgba(20,30,45,0)']]));
      [60, 352].forEach(function (z) { R(c, z - 1, 110, 2, 40, '#3d4b56'); P(c, [[z - 6, 142], [z + 6, 142], [z + 17, 154], [z - 17, 154]], '#3f7a78'); O(c, z, 155, 12, 3, '#fffbe0'); A.glow(c, z, 158, 34, '#fff1b8', 0.55); });
      // プレス機の柱（奥の2本）とベッド
      [PX - 72, PX + 72].forEach(function (z) { R(c, z + 7, 150, 6, 390, 'rgba(18,30,44,.18)'); tube(c, z - 7, 146, 14, 394, '#b6c1ca'); O(c, z, 524, 13, 4, '#3f5f66'); tube(c, z - 13, 524, 26, 16, '#3a7f82'); });
    });
  }
  function can3c(c, x, y, w, h, col) { c.save(); c.translate(x, y); can3(c, w, 1.5, h - 1.5, 1.2, col); O(c, w / 2, 1.5, w / 2, 1.5, wh(col, 0.5)); c.restore(); }
  // プレスの上の梁とシリンダー（中心 = PX, 144）
  function crownSpr() {
    return A.spr('press_crown', 196, 100, function (c) {
      c.translate(0, -44); // y=0 が画面の y=100
      tube(c, -24, 44, 48, 30, '#8f9ca7'); R(c, -24, 50, 48, 1.2, 'rgba(20,30,40,.35)'); tube(c, -30, 70, 60, 8, '#76838e'); [-24, -10, 4, 18].forEach(function (x) { bolt(c, x + 3, 74, 1.8); });
      c.lineCap = 'round'; [[44, 1], [38, -1]].forEach(function (q) { c.strokeStyle = '#20262c'; c.lineWidth = 4; c.beginPath(); c.moveTo(q[0], 48); c.bezierCurveTo(q[0] + 2, 66, 40, 62 + q[1] * 4, 25, 60 + q[1] * 4); c.stroke(); c.strokeStyle = 'rgba(190,205,216,.5)'; c.lineWidth = 1; c.stroke(); }); R(c, 21, 53, 5, 14, '#c9a24a');
      E.rr(c, -86, -8, 172, 58, 5); c.fillStyle = lg(c, 0, -4, 0, 50, [[0, '#6fb7b6'], [0.25, '#3f8f91'], [0.8, '#2b6d71'], [1, '#1d4d52']]); c.fill(); R(c, -84, 40, 168, 1.4, 'rgba(255,255,255,.25)'); E.rr(c, -56, 4, 112, 33, 4); c.fillStyle = lg(c, 0, 4, 0, 37, [[0, '#24595d'], [1, '#357f82']]); c.fill(); R(c, -86, 46, 172, 4, 'rgba(8,24,30,.45)');
      [-72, 72].forEach(function (x) { P(c, [[x - 11, 50], [x - 13, 44], [x - 11, 38], [x + 11, 38], [x + 13, 44], [x + 11, 50]], '#7d8993'); R(c, x - 6, 38, 11, 12, '#c3cdd5'); R(c, x - 11, 38, 22, 1.4, '#eef3f6'); }); [[-80, 12], [80, 12], [-80, 28], [80, 28]].forEach(function (q) { bolt(c, q[0], q[1], 2.4); });
      O(c, 12, 21, 13, 13, '#20282f'); O(c, 12, 21, 11.6, 11.6, '#c4ced6'); O(c, 12, 21, 10, 10, '#fdfdf8'); c.lineCap = 'butt'; c.lineWidth = 2; [['#3aa860', 2.4, 4.4], ['#f0b429', 4.4, 5.7], ['#e0442e', 5.7, 7]].forEach(function (q) { c.strokeStyle = q[0]; c.beginPath(); c.arc(12, 21, 8, q[1], q[2]); c.stroke(); });
      E.rr(c, 42, 5, 20, 20, 4); c.fillStyle = '#20282f'; c.fill(); bolt(c, -14, 21, 3); bolt(c, 34, 31, 2);
    });
  }
  // 上下に動くスライドと上型（下の面 = y 0）
  function slideSpr() {
    return A.spr('press_slide', 200, 140, function (c) {
      c.translate(0, 0); tube(c, -24, -62, 48, 9, '#9aa7b2'); [-18, -6, 6, 18].forEach(function (x) { bolt(c, x, -57.5, 1.7); });
      [-72, 72].forEach(function (x) { E.rr(c, x - 14, -47, 28, 30, 3); c.fillStyle = lg(c, x - 14, 0, x + 14, 0, [[0, '#5fa9a9'], [0.4, '#3a8587'], [1, '#205559']]); c.fill(); tube(c, x - 10, -51, 20, 5, '#d8ac4c'); tube(c, x - 10, -18, 20, 5, '#d8ac4c'); bolt(c, x - 9, -32, 1.6); bolt(c, x + 9, -32, 1.6); });
      E.rr(c, -60, -53, 120, 39, 4); c.fillStyle = lg(c, 0, -53, 0, -14, [[0, '#79c0bf'], [0.2, '#469799'], [0.85, '#2f7377'], [1, '#1f5257']]); c.fill(); hazard(c, -58, -49, 116, 9, 16); E.rr(c, -33, -36.5, 66, 19, 3); c.fillStyle = '#18242c'; c.fill(); c.strokeStyle = '#a9b7c1'; c.lineWidth = 1.2; c.stroke(); [-49, 49].forEach(function (x) { bolt(c, x, -27, 3); });
      R(c, -58, -16, 116, 9, lg(c, -58, 0, 58, 0, [[0, '#8d99a4'], [0.25, '#f6fafc'], [0.5, '#b4c0c9'], [0.75, '#e6edf1'], [1, '#6d7984']])); R(c, -58, -8, 116, 1.2, 'rgba(15,25,35,.5)'); for (var x = -50; x <= 50; x += 20) { O(c, x, -12, 2.3, 2.3, '#4a5660'); O(c, x, -12, 1.2, 1.2, '#1c242b'); }
      R(c, -58, -7, 116, 7, lg(c, -58, 0, 58, 0, [[0, '#a82019'], [0.25, '#ff6a5a'], [0.5, '#e0352b'], [1, '#8c1610']])); R(c, -58, -7, 116, 1, 'rgba(255,220,210,.7)'); R(c, -58, -1.6, 116, 1.6, 'rgba(60,0,0,.45)');
    });
  }
  // コンベアの動かない部分（受け台・レール）
  function bedLayer() {
    return A.layer(420, 52, function (c, W) {
      R(c, 0, 10, W, 42, lg(c, 0, 10, 0, 52, [[0, '#28333d'], [0.6, '#3d4a55'], [1, '#222c35']])); for (var x = 50; x < W; x += 60) if (Math.abs(x - PX) > 100) { tube(c, x - 4, 10, 8, 30, '#8fa0ad'); }
      R(c, 124, 12, 172, 26, lg(c, 0, 12, 0, 38, [[0, '#dbe3e9'], [0.2, '#9fadb8'], [1, '#5c6974']])); R(c, 124, 12, 172, 1.6, '#f6fafc'); for (x = 0; x < 5; x++) { R(c, 142 + x * 32, 18, 9, 5, '#333f49'); R(c, 144.5 + x * 32, 22, 4, 16, '#333f49'); } hazard(c, 124, 32, 172, 6, 14);
      R(c, 0, 37, W, 13, lg(c, 0, 37, 0, 50, [[0, '#4f8f95'], [0.2, '#2f6a72'], [1, '#1d454d']])); R(c, 0, 37, W, 1.3, '#a5d6d6'); R(c, 0, 50, W, 2, 'rgba(0,0,0,.5)');
    });
  }
  function rollerSpr() { return A.spr('press_roller', 26, 26, function (c) { O(c, 0, 0, 12, 12, '#1d252c'); O(c, 0, 0, 11, 11, lg(c, -8, -8, 8, 8, [[0, '#f4f8fb'], [0.45, '#a3b0bb'], [1, '#56636e']])); O(c, 0, 0, 7, 7, '#73818d'); for (var i = 0; i < 5; i++) { var a = i / 5 * 6.283; O(c, Math.cos(a) * 4.8, Math.sin(a) * 4.8, 1.5, 1.5, '#28323b'); } O(c, 0, 0, 2.4, 2.4, '#e9eff3'); }); }
  // ゴムのベルト（30ごとのすべり止め）
  function beltLayer(ret) { return A.layer(480, 14, function (c, W) { R(c, 0, 0, W, 14, ret ? '#20262b' : lg(c, 0, 0, 0, 14, [[0, '#6b757d'], [0.16, '#4a5359'], [0.5, '#363e44'], [0.8, '#23292e'], [1, '#14181b']])); for (var x = 0; x < W; x += 30) { if (ret) { R(c, x, 0, 12, 2, '#47515a'); continue; } P(c, [[x + 2, 0], [x + 18, 0], [x + 16, 5], [x, 5]], '#7f8a93'); P(c, [[x + 2, 0], [x + 18, 0], [x + 17.8, 1], [x + 1.8, 1]], '#c0cad2'); for (var i = 0; i < 7; i++) R(c, x + 2 + i * 4, 9, 2, 3, 'rgba(255,255,255,.09)'); } }); }
  // 設計図の紙：青焼きの紙・方眼・寸法線・図面わく
  function paperLayer(bb, k) {
    return A.layer(420, 130, function (c, W, H) {
      var x, y, i, r = A.rng(k * 9); A.wood(c, W, H, '#b98a58', 26, false, 5); R(c, 0, 0, W, 9, 'rgba(20,20,30,.35)'); c.fillStyle = 'rgba(20,15,20,.35)'; c.fillRect(6, 7, 411, 123); c.save(); P(c, [[4, 4], [416, 3], [417, 127], [3, 128]], '#2a6db0'); c.clip();
      A.fill(c, 'plaster', '#2f78bd', 0, 0, W, H); A.mottle(c, 0, 0, W, H, k + 2, 0.22, 60); var ox = bb.x0 % CELL, oy = (bb.y0 - 590) % CELL; for (x = ox; x < W; x += CELL) R(c, x - 0.4, 0, 0.8, H, 'rgba(225,242,255,.2)'); for (y = oy; y < H; y += CELL) R(c, 0, y - 0.4, W, 0.8, 'rgba(225,242,255,.2)');
      [140, 280].forEach(function (z) { R(c, z, 0, 1.2, H, 'rgba(10,40,80,.35)'); R(c, z + 1.2, 0, 1.4, H, 'rgba(255,255,255,.2)'); }); var ink = 'rgba(236,247,255,.72)', thin = 'rgba(236,247,255,.42)'; c.strokeStyle = ink; c.lineWidth = 1.2; c.strokeRect(8.5, 6.5, 403, 118);
      // 部品図（左）と表題らん（右下）
      c.strokeStyle = thin; c.lineWidth = 0.9; var gx = 48, gy = 74; [26, 20, 9].forEach(function (q) { c.beginPath(); c.arc(gx, gy, q, 0, 6.283); c.stroke(); }); for (i = 0; i < 12; i++) { var a = i / 12 * 6.283; L(c, [[gx + Math.cos(a - 0.09) * 26, gy + Math.sin(a - 0.09) * 26], [gx + Math.cos(a - 0.06) * 31, gy + Math.sin(a - 0.06) * 31], [gx + Math.cos(a + 0.06) * 31, gy + Math.sin(a + 0.06) * 31], [gx + Math.cos(a + 0.09) * 26, gy + Math.sin(a + 0.09) * 26]], thin, 0.9); } c.setLineDash([7, 2, 2, 2]); L(c, [[gx - 36, gy], [gx + 36, gy]], thin, 0.7); L(c, [[gx, gy - 36], [gx, gy + 36]], thin, 0.7); c.setLineDash([]);
      c.strokeStyle = thin; c.strokeRect(324, 92, 82, 27); for (i = 1; i < 3; i++) L(c, [[324, 92 + i * 9], [406, 92 + i * 9]], thin, 0.7); L(c, [[350, 92], [350, 119]], thin, 0.7); for (i = 0; i < 3; i++) R(c, 354, 95.6 + i * 9, 18 + r() * 28, 1.6, thin); c.strokeStyle = thin; c.strokeRect(338, 24, 44, 26); c.strokeRect(346, 50, 28, 14); L(c, [[338, 24], [382, 50]], thin, 0.6); L(c, [[360, 16], [360, 72]], thin, 0.6);
      // 完成図の寸法線
      var x0 = bb.x0 - 6, x1 = bb.x1 + 6, y0 = bb.y0 - 590, y1 = bb.y1 - 590; L(c, [[bb.x0, y1 + 1], [bb.x0, y1 + 9]], ink, 0.8); L(c, [[bb.x1, y1 + 1], [bb.x1, y1 + 9]], ink, 0.8); L(c, [[bb.x0, y1 + 6], [bb.x1, y1 + 6]], ink, 0.8); L(c, [[x1, y0], [x1 + 12, y0]], ink, 0.8); L(c, [[x1, y1], [x1 + 12, y1]], ink, 0.8); L(c, [[x1 + 8, y0], [x1 + 8, y1]], ink, 0.8);
      P(c, [[bb.x0, y1 + 6], [bb.x0 + 6, y1 + 4], [bb.x0 + 6, y1 + 8]], ink); P(c, [[bb.x1, y1 + 6], [bb.x1 - 6, y1 + 4], [bb.x1 - 6, y1 + 8]], ink); P(c, [[x1 + 8, y0], [x1 + 6, y0 + 6], [x1 + 10, y0 + 6]], ink); P(c, [[x1 + 8, y1], [x1 + 6, y1 - 6], [x1 + 10, y1 - 6]], ink);
      c.restore(); L(c, [[4, 4], [416, 3]], 'rgba(255,255,255,.6)', 1); [[2, 2, -0.5], [398, 2, 0.5]].forEach(function (q) { c.save(); c.translate(q[0] + 10, q[1] + 6); c.rotate(q[2]); R(c, -13, -5, 26, 10, 'rgba(255,240,180,.75)'); c.restore(); });
    });
  }
  // 素材がそろった所につく仕上げの部品：[種類, 行, 列, 大きさ, 必要なマス…]
  var DECO = [
    [['eye', 0, 2.5, 3], ['eye', 0, 4.5, 3], ['lamp', 1, 3.5, 4]],
    [['wheel', 3.5, 2, 13], ['wheel', 3.5, 7, 13], ['lamp', 2, 8.6, 3]],
    [['port', 2, 3.5, 5], ['port', 4, 3.5, 4], ['lamp', 0, 3.5, 3]],
    [['port', 3, 2.5, 5], ['port', 3, 4.5, 5], ['port', 3, 6.5, 5], ['lamp', 0, 4.5, 3]],
    [['eye', 1, 3.5, 3.4], ['eye', 1, 5.5, 3.4], ['lamp', 3, 4.5, 5]],
    [['wheel', 4, 1.5, 8], ['wheel', 4, 3.5, 8], ['wheel', 4, 6.5, 8], ['wheel', 4, 8.5, 8], ['lamp', 2, 0.5, 4], ['port', 2, 6.5, 4]],
    [['port', 2, 3.5, 4], ['port', 2, 5, 4], ['port', 2, 6.5, 4], ['lamp', 5, 5, 3]],
    [['port', 2, 4.5, 6], ['lamp', 1, 4.5, 3]],
    [['eye', 1, 7.5, 4], ['lamp', 3, 5.5, 4]],
    [['eye', 2, 4.5, 4], ['eye', 2, 6.5, 4], ['lamp', 0, 5.5, 3.4], ['port', 4, 5.5, 5]]
  ];
  function decoSpr(t, r) {
    return A.spr('press_d' + t + r, r * 2 + 10, r * 2 + 10, function (c) {
      if (t === 'wheel') { O(c, 0, 0, r, r, '#171b1f'); O(c, 0, 0, r * 0.84, r * 0.84, '#3a424a'); O(c, 0, 0, r * 0.62, r * 0.62, lg(c, -r, -r, r, r, [[0, '#ffffff'], [0.5, '#aab6c1'], [1, '#5c6873']])); for (var i = 0; i < 5; i++) { var a = i / 5 * 6.283 - 1.57; O(c, Math.cos(a) * r * 0.36, Math.sin(a) * r * 0.36, r * 0.12, r * 0.12, '#39434c'); } O(c, 0, 0, r * 0.14, r * 0.14, '#e8413a'); }
      else if (t === 'port') { O(c, 0, 0, r + 1, r + 1, '#4a5660'); O(c, -0.3, -0.3, r + 0.2, r + 0.2, '#e6c06a'); O(c, 0, 0, r - 1.2, r - 1.2, lg(c, -r, -r, r, r, [[0, '#d8f4ff'], [0.5, '#4aa6d8'], [1, '#17486f']])); O(c, -r * 0.3, -r * 0.35, r * 0.26, r * 0.18, '#fff'); }
      else if (t === 'eye') { O(c, 0, 0, r + 1.4, r + 1.4, '#1d262d'); O(c, 0, 0, r, r, '#59f0ff'); O(c, -r * 0.2, -r * 0.2, r * 0.5, r * 0.5, '#f2ffff'); }
      else { O(c, 0, 0, r + 1, r + 1, '#5c3a08'); O(c, 0, 0, r, r, '#ffcf3f'); O(c, -r * 0.25, -r * 0.3, r * 0.45, r * 0.4, '#fffbe0'); }
    }, 3);
  }
  // つぶれて板になったもの
  function flatDraw(c, f, b) { var p = A.spr('press_flat' + b, 64, 8, function (g) { g.translate(-32, -4); P(g, [[1, 8], [0, 4], [6, 1.5], [18, 2.5], [30, 0.6], [44, 2.2], [57, 1], [64, 4.4], [62, 8]], sh(b, 0.55)); P(g, [[2, 5], [6, 2], [18, 3.2], [30, 1.2], [44, 2.9], [57, 1.6], [62, 4.4], [40, 5], [22, 4.4]], wh(b, 0.45)); R(g, 6, 6, 50, 0.9, 'rgba(255,255,255,.35)'); }); c.drawImage(p, f.x, BELT - 7, f.w, 7.5); }

  E.run({
    id: 'press', emoji: '🔨', STAGES: 10, tapStart: true, look: { hud: 'light' },
    name: { ja: 'ペシャンコ工場', en: 'Scrap Squash' },
    howto: { ja: '流れてくるスクラップがプレスの下に来たら、タップ（スペースキー）でペシャンコに！ つぶすと素材ブロックになって、下の設計図に積み上がります。<br>鉄・銅・電子の足りない素材を選んでつぶそう。2個まとめてつぶすとおまけブロック。かたいものは2回プレス。<br>💣 爆弾をつぶすとプレス回数が' + BOMB_COST + '回へります。時間内に完成させればクリア！ ロボットから要塞ロボまで10ステージ。',
             en: 'When scrap slides under the press, tap (or Space) to SQUASH it into a material block that builds the blueprint below.<br>Pick the materials you still need: iron, copper, circuits. Flatten two at once for a bonus block. Tough stuff takes two hits.<br>Crushing a 💣 bomb costs ' + BOMB_COST + ' presses. Finish the build before time runs out — 10 machines from a robot to a fortress!' },
    newItems: function (E) {
      var k = E.stage, out = [], self = this, ic = function (kind) { return function (c, x, y) { var kd = KINDS[kind], sc = 22 / Math.max(kd.w, kd.h); c.save(); c.translate(x, y + 11); c.scale(sc, sc); self.drawItem(c, { k: kind, kd: kd, w: kd.w, h: kd.h, hp: 1, noTag: true }, -kd.w / 2, 0); c.restore(); }; };
      if (k === 1) out.push({ text: T({ ja: 'プレスできる残り回数に注意（プレスの左）', en: 'Watch your presses left (next to the press)' }), icon: function (c, x, y) { E.outlined(c, String(self.pressMax || ''), x, y + 2, 16, '#ffd43b'); } }, { text: T({ ja: 'タイヤや木箱はゴミ。つぶさない', en: 'Tires and crates are junk: skip them' }), icon: ic('tire') });
      if (k === 2) out.push({ text: T({ ja: '金はブロック3個！ 小さいのでプレスのまん中で', en: 'Gold = 3 blocks! It\'s tiny: hit it dead center' }), icon: ic('gold') });
      if (k === 3) out.push({ text: T({ ja: 'エンジンは2回プレス（ブロック2個）', en: 'Engines take 2 hits (2 blocks)' }), icon: ic('engine') }, { text: T({ ja: '電子部品（緑）が必要に', en: 'Now you need circuits (green)' }), icon: function (c, x, y) { self.block(c, 'E', x, y, 20); } });
      if (k === 4) out.push({ text: T({ ja: 'ベルトの速さが波のように変わる', en: 'The belt speeds up and slows down' }), icon: function (c, x, y) { c.strokeStyle = '#74c0fc'; c.lineWidth = 3; c.beginPath(); for (var q = -12; q <= 12; q++) c.lineTo(x + q, y + Math.sin(q / 3) * 6); c.stroke(); } });
      if (k === 5) out.push({ text: T({ ja: '金庫も登場。ベルトも速い！', en: 'Safes appear, and the belt is faster!' }), icon: ic('safe') });
      if (k === 6) out.push({ text: T({ ja: 'ベルトが逆向きに！ 矢印に注意', en: 'The belt reverses! Watch the arrows' }), icon: function (c, x, y) { E.outlined(c, '⇄', x, y + 2, 22, '#ffd43b'); } });
      if (k === 7) out.push({ text: T({ ja: '爆弾ラッシュ！ まとめてつぶそう', en: 'Bomb rush! Crush in pairs' }), icon: ic('bomb') });
      if (k === 8) out.push({ text: T({ ja: '？箱：中身はつぶすまでわからない', en: '? boxes: contents are a surprise' }), icon: ic('box') });
      if (k === 9) out.push({ text: T({ ja: '速さの波と逆走がいっしょに！', en: 'Speed waves AND reversing!' }), icon: function (c, x, y) { E.outlined(c, '⇄', x, y + 2, 22, '#ffd43b'); } });
      if (k === 10) out.push({ text: T({ ja: '最後は巨大な要塞ロボ！', en: 'Finale: the giant fortress bot!' }), icon: function (c, x, y) { [-1, 0, 1].forEach(function (q) { self.block(c, 'I', x + q * 9, y + 5, 9); }); self.block(c, 'C', x - 9, y - 4, 9); self.block(c, 'I', x, y - 4, 9); self.block(c, 'C', x + 9, y - 4, 9); self.block(c, 'E', x, y - 13, 9); } });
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
    block: function (c, m, x, y, sz, v) { A.stamp(c, cubeSpr(m, v), x, y, sz / 26); }, // 素材ブロック（中心）
    drawItem: function (c, it, x, y) { // x,y は左下
      var w = it.w, h = it.h, cx = x + w / 2, cy = y - h / 2, k = it.k, kd = it.kd, d = 1 + Math.max(0, it.dent || 0), hit = it.hp < (kd.hp || 1) && !it.noTag;
      A.soft(c, cx + 4, y + 1, w * 0.62, 6, 0.6);
      if (k === 'bomb') E.drawBomb(c, cx, cy, w / 2, E.t);
      else { var s = itemSpr(k, hit), sx = w / kd.w * d, sy = h / kd.h; c.drawImage(s, cx - s.lw / 2 * sx, cy - s.lh / 2 * sy, s.lw * sx, s.lh * sy); }
      if (k === 'gold') { var tw = 0.5 + 0.5 * Math.sin(E.t * 8); A.glow(c, cx - w * 0.14, cy - h * 0.12, 8 + 5 * tw, '#fff3b0', 0.5 + 0.4 * tw); }
      // 素材の札
      if (kd.m && MAT[kd.m] && !it.noTag) { var ty = y - h - (k === 'tv' ? 16 : 10) - (k === 'engine' ? 5 : 0); A.stamp(c, A.spr('press_tag' + kd.m, 18, 18, function (g) { O(g, 0, 0, 7.4, 7.4, 'rgba(20,32,46,.7)'); O(g, 0, 0, 6.5, 6.5, '#fff'); A.ball(g, 0, 0, 5, MAT[kd.m].col); }), cx, ty); if (it.hp > 1) E.outlined(c, '×' + it.hp, cx + 15, ty, 12, '#ffd43b'); }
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
      var s = this, W = E.W, H = E.H, i, x, k = E.stage || 1;
      if (s._k !== k) { s._k = k; s._bg = backdrop(k); s._paper = null; s._bed = s._bed || bedLayer(); s._belt = s._belt || beltLayer(0); s._ret = s._ret || beltLayer(1); }
      A.put(c, s._bg, 0, 0);
      if (!s.items) { R(c, 0, 590, W, H - 590, '#2f78bd'); return; }
      if (s._pk !== s.bb) { // 設計図の紙と、仕上げの部品がつくマス
        s._pk = s.bb; s._paper = paperLayer(s.bb, k); s._deco = DECO[k - 1].map(function (d) { var dx = s.bb.x0 + d[2] * CELL, dy = s.bb.y0 + (d[1] + 0.5) * CELL, cs = s.cells.filter(function (cl) { return Math.hypot(cl.x + CELL / 2 - dx, cl.y + CELL / 2 - dy) < Math.max(6.6, d[3] * 0.8); }); return { t: d[0], r: d[3], x: dx, y: dy, cs: cs }; });
      }
      // ベルト
      var bx = s.beltX || 0, off = ((bx % 30) + 30) % 30; A.put(c, s._bed, 0, BELT); A.put(c, s._ret, -30 - off, BELT + 32);
      for (x = 20; x < W; x += 60) if (Math.abs(x - PX) > 100) A.stamp(c, rollerSpr(), x, BELT + 22, 1, bx / 12);
      A.soft(c, PX, BELT + 14, 100, 9, 0.35); A.put(c, s._belt, -30 + off, BELT - 4);
      var dirNow = s.dir || 1, warn = s.warnFlip && Math.sin(E.t * 18) > 0, ar = A.spr('press_arrow' + (warn ? 1 : 0), 26, 16, function (g) { P(g, [[-9, -6], [-2, -6], [6, 0], [-2, 6], [-9, 6], [-1, 0]], 'rgba(6,24,30,.7)'); P(g, [[-8, -4.6], [-2.6, -4.6], [4, 0], [-2.6, 4.6], [-8, 4.6], [-2, 0]], warn ? '#ff5a4a' : '#ffe27a'); });
      for (x = 30; x < W + 60; x += 45) { var ax = x + ((s.t * 40 * dirNow) % 45 + 45) % 45 - 45; c.save(); c.translate(ax, BELT + 43.5); c.scale(dirNow, 1); A.stamp(c, ar, 0, 0); c.restore(); }
      // つぶれる範囲とまん中の目印
      c.fillStyle = 'rgba(255,196,20,.55)'; c.fillRect(PX - PW / 2, BELT - 4, PW, 4); c.fillStyle = '#ffd43b'; c.fillRect(PX - PW / 2, BELT - 9, 2.5, 9); c.fillRect(PX + PW / 2 - 2.5, BELT - 9, 2.5, 9); P(c, [[PX - 6, BELT - 11], [PX + 6, BELT - 11], [PX, BELT - 2]], '#8a4b00'); P(c, [[PX - 4.4, BELT - 10], [PX + 4.4, BELT - 10], [PX, BELT - 3.6]], '#ffd43b');
      s.flat.forEach(function (f) { var m = f.kd.m, b = MAT[m] ? MAT[m].col : m === '*' ? '#ffc928' : m === '?' ? '#be4bdb' : f.k === 'crate' ? '#b98548' : '#3d444b'; flatDraw(c, f, b); });
      s.items.forEach(function (it) { s.drawItem(c, it, it.x, BELT); });
      // 設計図（下）
      A.put(c, s._paper, 0, 590);
      if (s.warnFlip) E.outlined(c, T({ ja: '⚠ まもなく逆走', en: '⚠ Reversing soon' }), W / 2, BELT + 66, 16, '#ffd43b');
      E.outlined(c, T({ ja: '設計図：', en: 'BLUEPRINT: ' }) + T(s.def.name), 12, 604, 12, '#e6f5ff', 'left');
      var ct = E.state === 'clear' ? E.phaseMax - E.phaseT : -1, an = ct >= 0 ? s.clearAnim(ct, E) : null, bb = s.bb;
      if (an) { c.save(); c.translate((bb.x0 + bb.x1) / 2 + an.gx, (bb.y0 + bb.y1) / 2 + an.gy); c.rotate(an.rot || 0); c.translate(-(bb.x0 + bb.x1) / 2, -(bb.y0 + bb.y1) / 2); }
      s.cells.forEach(function (cl) { if (cl.on && !an) { c.fillStyle = 'rgba(8,24,48,.4)'; c.fillRect(cl.x + 3, cl.y + 3, CELL, CELL); } });
      s.cells.forEach(function (cl) {
        if (an && an.per) { var o = an.per(cl); if (o) { c.save(); c.translate(o.dx || 0, o.dy || 0); s.block(c, cl.m, cl.x + CELL / 2, cl.y + CELL / 2, CELL, (cl.r * 2 + cl.c) % 3); c.restore(); return; } }
        if (cl.on) { if (cl.pop <= 0) s.block(c, cl.m, cl.x + CELL / 2, cl.y + CELL / 2, CELL, (cl.r * 2 + cl.c) % 3); }
        else A.stamp(c, planSpr(cl.m), cl.x + CELL / 2, cl.y + CELL / 2);
      });
      s.cells.forEach(function (cl) { if (cl.on && cl.pop > 0 && !(an && an.per && an.per(cl))) s.block(c, cl.m, cl.x + CELL / 2, cl.y + CELL / 2, CELL * (1 + cl.pop * 0.4), (cl.r * 2 + cl.c) % 3); });
      s._deco.forEach(function (d) { if (!d.cs.length || !d.cs.every(function (cl) { return cl.on && cl.pop <= 0; })) return; var o = an && an.per && an.per(d.cs[0]) || {}; if (d.t === 'eye' || d.t === 'lamp') A.glow(c, d.x + (o.dx || 0), d.y + (o.dy || 0), d.r * 3, d.t === 'eye' ? '#59f0ff' : '#ffd43b', 0.45 + 0.2 * Math.sin(E.t * 4)); A.stamp(c, decoSpr(d.t, d.r), d.x + (o.dx || 0), d.y + (o.dy || 0), 1, d.t === 'wheel' && an ? ct * 9 : 0); });
      if (an) c.restore();
      // 飛んでいくブロック
      s.cubes.forEach(function (cb) { if (cb.t < 0) return; var k = cb.t, x2 = cb.x + (cb.tx - cb.x) * k, y2 = cb.y + (cb.ty - cb.y) * k - Math.sin(k * Math.PI) * 90; c.save(); c.translate(x2, y2); c.rotate(k * 6); s.block(c, cb.m, 0, 0, cb.waste ? 12 : 16); c.restore(); });
      // プレス
      var face = TOPY + (BELT - 6 - TOPY) * s.py;
      A.soft(c, PX, BELT - 1, 66, 7, 0.12 + 0.5 * s.py);
      var rod = A.spr('press_rod', 28, 8, function (g) { R(g, -14, -4, 28, 8, lg(g, -14, 0, 14, 0, [[0, '#66737e'], [0.18, '#dfe8ee'], [0.32, '#ffffff'], [0.45, '#b3c0ca'], [0.62, '#e4ecf1'], [0.82, '#7a8894'], [1, '#4c5862']])); });
      c.drawImage(rod, PX - 14, 170, 28, face - 170 - 55); A.stamp(c, slideSpr(), PX, face); A.stamp(c, crownSpr(), PX, 144);
      c.fillStyle = '#fcc419'; c.font = '900 13px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('PRESS', PX, face - 26);
      var ga = 2.7 + 3.9 * (s.ph === 'hold' ? 1 : s.ph === 'down' ? s.py : s.py * 0.5); L(c, [[PX + 12 - Math.cos(ga) * 2, 121 - Math.sin(ga) * 2], [PX + 12 + Math.cos(ga) * 8, 121 + Math.sin(ga) * 8]], '#1d262d', 1.5); O(c, PX + 12, 121, 1.8, 1.8, '#c0392b');
      var up = s.ph === 'up'; A.glow(c, PX + 52, 115, 17, up ? '#51cf66' : '#ff5a4a', 0.75); A.stamp(c, A.spr('press_l' + (up ? 1 : 0), 16, 16, function (g) { A.ball(g, 0, 0, 6, up ? '#3ddc68' : '#ff5a4a'); }), PX + 52, 115);
      if (s.combo >= 3) E.outlined(c, s.combo + ' COMBO', W - 60, 260, 16, '#ff8ad8');
      if (s.pressMax) { A.stamp(c, A.spr('press_panel', 108, 52, function (g) { E.rr(g, -50, -21, 102, 46, 5); g.fillStyle = 'rgba(12,22,32,.35)'; g.fill(); E.rr(g, -51, -23, 102, 46, 5); g.fillStyle = lg(g, 0, -23, 0, 23, [[0, '#dbe3e9'], [1, '#7f8d99']]); g.fill(); E.rr(g, -48, -20, 96, 40, 3); g.fillStyle = lg(g, 0, -20, 0, 20, [[0, '#101a23'], [1, '#22323f']]); g.fill(); }), PX - 108, 122);
        var low = s.presses <= 5, pk = 1 + Math.max(0, s.pressFlash) * 0.6; c.save(); c.translate(PX - 108, 115); c.scale(pk, pk); var pn = Math.max(0, s.presses); E.outlined(c, T({ ja: '残りプレス', en: 'PRESSES LEFT' }), 0, -5, T({ ja: 12, en: 11 }), '#ced4da'); E.outlined(c, T({ ja: 'あと' + pn + '回', en: pn + ' left' }), 0, 9, 17, low ? (Math.sin(E.t * 10) > 0 ? '#ff6b6b' : '#fff') : '#ffd43b'); c.fillStyle = 'rgba(255,255,255,.2)'; c.fillRect(-38, 20, 76, 4); c.fillStyle = low ? '#ff6b6b' : '#ffd43b'; c.fillRect(-38, 20, 76 * pn / s.pressMax, 4); c.restore(); }
      if (E.state === 'play' && s.t < 4 && E.stage === 1) E.outlined(c, T({ ja: '下に来たらタップ！', en: 'Tap when it\'s underneath!' }), W / 2, 440, 20, '#fff');
    }
  });
})();
