/* ぞろぞろゾンビ TD（試作）：プレイヤーはゾンビ側。人間の討伐隊が道を進んで「ゾンビの巣」へ攻めてくるので、
   道ばたの墓穴にゾンビを配置して迎え撃つタワーディフェンス。全5ステージ（住宅街・公園・病院・モール駐車場・軍の検問所）。
   ・かみ殺した人間は「はぐれゾンビ」になって起き上がり、道を逆にたどって後ろの人間を襲う（群れがぞろぞろ増える）。
   ・人間は撃ち返してくる。衛生兵は仲間を治す、機動隊は盾でつかめない、火炎兵は前を焼く、狙撃手は強いゾンビを遠くから狙う、装甲車。
   ・ゾンビ5種：ふつう（つかんで止める）／ハウンド（速く広く）／スピッター（遠くから酸、水たまりで足止め）／ブローター（自爆で周りをゾンビ化）／ブルート（道の上で通せんぼ）。
   ・肉（倒すともらえる）で配置・強化。置いたゾンビをタップすると強化・回収。波の間は「咆哮」で人間をすくませる。
   地面・建物・木・車などは描き込んだ1枚の絵として始めに作り（光と影つき）、人物の絵は crowd/ の素材（3Dで自作してレンダリングした絵）を流用する。 */
(function () {
  var T = function (o) { return E.T(o); };
  var VT = 100, VH = 540, BAR = 640;
  var ZM = 1.4, VW = 420 / ZM, VWH = VH / ZM, CELL = 144, SK = 1.35; // SK＝キャラの絵の大きさ
  var SRC = (document.currentScript && document.currentScript.src) || 'js/games/crowd.js', BASE = SRC.replace(/[^\/]*$/, '') + 'ztd/', QV = (SRC.match(/\?v=\w+/) || [''])[0];
  var SPR = {};
  'walk0 walk1 walk2 walk3 zcop dog spit bloat brute crawl cop sol med riot fire snp heavy hunt civ0 civ1 civ2 dead'.split(' ').forEach(function (n) { var im = new Image(); im.src = BASE + n + '.png' + QV; SPR[n] = im; });
  function troopSpr(k) { return SPR[k] ? k : 'cop'; } // 人間はそれぞれ専用の絵（歩き8コマ＋構え＋リロード）
  var SD = { walk: [40, 0.864], dog: [38, 0.679], spit: [40, 0.864], bloat: [48, 0.767], brute: [66, 0.84], cop: [40, 0.829], civ: [40, 0.777], crawl: [40, 0.70] };
  var ZSPR = ['walk', 'dog', 'spit', 'bloat', 'brute', 'crawl'];
  // c＝系統（力・酸・速）。三すくみ：力は軽装に、速は銃兵に、酸は装甲に強い（同じ色が効く）
  var ZT = [
    { k: 'walk', c: 'str', n: { ja: 'ふつう', en: 'Walker' }, d: { ja: 'つかんで止める', en: 'grabs' }, cost: 5, hp: 70, range: 58, dps: 13, sp: 55 },
    { k: 'dog', c: 'spd', n: { ja: 'ハウンド', en: 'Hound' }, d: { ja: '銃兵に飛びかかる', en: 'jumps guns' }, cost: 8, hp: 50, range: 125, dmg: 16, rate: 0.75, sp: 240 },
    { k: 'spit', c: 'acid', n: { ja: 'スピッター', en: 'Spitter' }, d: { ja: '遠くから酸', en: 'ranged acid' }, cost: 10, hp: 45, range: 100, dmg: 13, rate: 1.4 },
    { k: 'bloat', c: 'acid', n: { ja: 'ブローター', en: 'Bloater' }, d: { ja: '自爆で仲間に', en: 'bursts' }, cost: 7, hp: 60, range: 56, dmg: 60, rad: 44, sp: 40 },
    { k: 'brute', c: 'str', n: { ja: 'ブルート', en: 'Brute' }, d: { ja: '道で通せんぼ', en: 'blocks road' }, cost: 15, hp: 300, range: 24, dmg: 26, rate: 1.1, cap: 3 },
    { k: 'crawl', c: 'spd', n: { ja: 'クローラー', en: 'Crawler' }, d: { ja: '隠れて待ちぶせ', en: 'hidden ambush' }, cost: 8, hp: 55, range: 52, dps: 16, sp: 60 }
  ];
  var CLS = { str: { n: { ja: '力', en: 'STR' }, col: '#ff6b6b' }, acid: { n: { ja: '酸', en: 'ACID' }, col: '#94d82d' }, spd: { n: { ja: '速', en: 'SPD' }, col: '#4dabf7' } };
  // 人間の系統：light（軽装）・gun（銃兵）・armor（装甲）。弱点＝効くゾンビの系統
  var WEAK = { light: 'str', gun: 'spd', armor: 'acid' }, HUMAN_BEATS = { gun: 'acid', armor: 'str', light: 'spd' };
  function zMul(zc, hc) { return WEAK[hc] === zc ? 1.8 : HUMAN_BEATS[hc] === zc ? 0.55 : 1; } // ゾンビ→人間
  function hMul(hc, zc) { return HUMAN_BEATS[hc] === zc ? 1.7 : WEAK[hc] === zc ? 0.6 : 1; } // 人間→ゾンビ
  var LV = { dmg: [1, 1.45, 2], range: [1, 1.12, 1.25], hp: [1, 1.35, 1.7] };
  // 人間（攻めてくる側）
  var HT = {
    civ: { c: 'light', n: { ja: '民間人', en: 'Civilian' }, hp: 26, sp: 21, meat: 2, life: 1, score: 100 },
    med: { c: 'light', n: { ja: '衛生兵', en: 'Medic' }, hp: 48, sp: 18, meat: 6, life: 1, score: 400, heal: 9, healR: 44 },
    fire: { c: 'light', n: { ja: '火炎兵', en: 'Flamer' }, hp: 80, sp: 16, meat: 7, life: 2, score: 500, flame: true, range: 50, dps: 30 },
    cop: { c: 'gun', n: { ja: '警官', en: 'Cop' }, hp: 52, sp: 18, meat: 4, life: 1, score: 250, range: 86, dmg: 7, rate: 0.5, mag: 6, reload: 2.2 },
    sol: { c: 'gun', n: { ja: '兵士', en: 'Soldier' }, hp: 84, sp: 17, meat: 6, life: 2, score: 400, range: 100, dmg: 7, rate: 0.4, mag: 8, reload: 2.6 },
    hunt: { c: 'gun', n: { ja: '猟師', en: 'Hunter' }, hp: 64, sp: 17, meat: 6, life: 1, score: 400, range: 76, dmg: 15, rate: 0.9, mag: 2, reload: 1.8, hunter: true },
    snp: { c: 'gun', n: { ja: '狙撃手', en: 'Sniper' }, hp: 50, sp: 13, meat: 8, life: 2, score: 600, range: 215, dmg: 46, rate: 3.2, mag: 1, reload: 0.01, aimT: 1.1 },
    riot: { c: 'armor', n: { ja: '機動隊', en: 'Riot' }, hp: 120, sp: 15, meat: 7, life: 2, score: 500, shield: true, bash: 9 },
    heavy: { c: 'armor', n: { ja: '重装兵', en: 'Heavy' }, hp: 210, sp: 11, meat: 10, life: 3, score: 800, shield: true, range: 90, dmg: 4, rate: 0.11, mag: 36, reload: 3.4 },
    apc: { c: 'armor', n: { ja: '装甲車', en: 'APC' }, hp: 800, sp: 11, meat: 40, life: 5, score: 3000, range: 100, dmg: 4, rate: 0.16, mag: 30, reload: 3 }
  };
  function angd(a, b) { var d = a - b; while (d > Math.PI) d -= 6.283; while (d < -Math.PI) d += 6.283; return d; }
  var ROAR_CD = 30, ROAR_T = 2.6, ACID = { c: 'acid', noTurn: true };

  // ---- 5つのステージ。道（paths）は下の画面のはしから上の「巣」へ。分かれ道のある面は2本 ----
  var STAGES = [
    { name: { ja: '住宅街', en: 'Suburbs' }, theme: 'town', meat: 18, unlock: [0, 1, 3], nspot: 14,
      paths: [[[225, 394], [225, 300], [70, 300], [70, 195], [230, 195], [230, 95], [150, 95], [150, 34]]],
      waves: [[['civ', 8, 1.2]], [['civ', 8, 1], ['cop', 3, 1.5]], [['cop', 4, 1.5], ['civ', 8, 0.7]], [['civ', 8, 0.6], ['cop', 5, 1.4]], [['cop', 4, 1.3], ['civ', 10, 0.5], ['cop', 3, 1.3]], [['cop', 5, 1.3], ['sol', 4, 1.7]]] },
    { name: { ja: '公園', en: 'City Park' }, theme: 'park', meat: 22, unlock: [0, 1, 2, 3, 5], nspot: 14,
      paths: [[[40, 394], [40, 305], [255, 305], [255, 215], [130, 215], [130, 140], [45, 140], [45, 75], [200, 75], [200, 34]]],
      waves: [[['civ', 10, 0.9], ['cop', 2, 1.6]], [['cop', 3, 1.6], ['med', 1, 1], ['hunt', 1, 1]], [['civ', 12, 0.55], ['cop', 3, 1.6]], [['sol', 3, 2], ['med', 1, 1], ['cop', 3, 1.6]], [['hunt', 2, 1.8], ['civ', 10, 0.5], ['sol', 2, 2], ['med', 1, 1]], [['cop', 5, 1.3], ['sol', 3, 1.8], ['med', 2, 1.4]], [['sol', 4, 1.6], ['hunt', 2, 1.6], ['med', 2, 1.4], ['cop', 3, 1.4]]] },
    { name: { ja: '中央病院', en: 'Hospital' }, theme: 'hosp', meat: 28, unlock: [0, 1, 2, 3, 4, 5], nspot: 15,
      paths: [[[150, 394], [150, 322], [40, 322], [40, 236], [258, 236], [258, 148], [42, 148], [42, 72], [150, 72], [150, 34]]],
      waves: [[['civ', 10, 0.9], ['cop', 3, 1.6]], [['riot', 3, 2.2], ['cop', 3, 1.6]], [['civ', 12, 0.5], ['med', 2, 1], ['hunt', 2, 1.6]], [['riot', 3, 2], ['sol', 3, 1.8], ['med', 1, 1]], [['cop', 5, 1.3], ['riot', 3, 2], ['sol', 2, 1.8]], [['civ', 14, 0.45], ['riot', 3, 2], ['sol', 3, 1.8]], [['heavy', 1, 1], ['sol', 4, 1.6], ['med', 2, 1.4], ['riot', 3, 2]], [['riot', 4, 1.8], ['sol', 3, 1.8], ['apc', 1, 1], ['med', 2, 1.4], ['hunt', 2, 1.6]]] },
    { name: { ja: 'モール駐車場', en: 'Mall Parking' }, theme: 'mall', meat: 38, unlock: [0, 1, 2, 3, 4, 5], nspot: 16,
      paths: [[[28, 394], [28, 300], [150, 300], [150, 212], [62, 212], [62, 112], [238, 112], [238, 34]],
              [[272, 394], [272, 300], [150, 300], [150, 212], [62, 212], [62, 112], [238, 112], [238, 34]]],
      waves: [[['cop', 5, 1.3], ['civ', 8, 0.7]], [['cop', 4, 1.6], ['fire', 1, 1], ['civ', 8, 0.6]], [['snp', 1, 1], ['cop', 3, 1.6], ['sol', 2, 1.6]], [['riot', 3, 2.2], ['fire', 1, 1], ['med', 1, 1]], [['civ', 16, 0.4], ['snp', 2, 2], ['sol', 4, 1.6], ['hunt', 2, 1.6]], [['fire', 3, 1.8], ['riot', 4, 2], ['heavy', 1, 1], ['med', 2, 1.4]], [['sol', 6, 1.3], ['fire', 3, 1.8], ['med', 2, 1.4], ['snp', 1, 1]], [['riot', 4, 1.8], ['heavy', 2, 2.4], ['snp', 2, 2], ['fire', 2, 1.8], ['apc', 1, 1]]] },
    { name: { ja: '軍の検問所', en: 'Army Checkpoint' }, theme: 'base', meat: 38, unlock: [0, 1, 2, 3, 4, 5], nspot: 18,
      paths: [[[24, 394], [24, 262], [112, 262], [112, 160], [58, 160], [58, 72], [150, 72], [150, 34]],
              [[276, 394], [276, 292], [190, 292], [190, 182], [244, 182], [244, 72], [150, 72], [150, 34]]],
      waves: [[['sol', 4, 1.6], ['civ', 10, 0.6]], [['cop', 5, 1.2], ['med', 2, 1.4], ['riot', 3, 1.8]], [['fire', 3, 1.8], ['sol', 4, 1.6], ['hunt', 2, 1.6]], [['snp', 2, 2.2], ['riot', 4, 1.8], ['heavy', 1, 1]], [['civ', 18, 0.35], ['sol', 5, 1.4], ['med', 2, 1.3]], [['apc', 1, 1], ['sol', 4, 1.6], ['med', 2, 1], ['hunt', 2, 1.4]], [['riot', 5, 1.6], ['fire', 4, 1.6], ['snp', 2, 2], ['heavy', 1, 1]], [['sol', 7, 1.2], ['med', 3, 1.2], ['snp', 2, 1.8], ['hunt', 3, 1.4]], [['fire', 4, 1.5], ['riot', 5, 1.6], ['apc', 1, 1], ['heavy', 2, 2], ['sol', 3, 1.5]], [['apc', 1, 1], ['sol', 5, 1.3], ['riot', 5, 1.5], ['heavy', 2, 2], ['fire', 3, 1.6], ['snp', 2, 1.8], ['med', 3, 1.1], ['apc', 1, 1]]] }
  ];
  var BW = 59.4; // 下のボタンの幅（7つ）
  var LIVES = 20, BREAK = 14, FIRST_BREAK = 22, HPMUL = [1.55, 1.45, 1.55, 1.45, 1.65], DMGMUL = [1.3, 1.15, 1.15, 1.05, 1.05]; // HPMUL＝面ごとの人間の体力の倍率
  // 確認用：?auto=1 で自動配置、?speed=3 で早送り、?stage=n でその面から、?wave=n でその波から、?pop=1 で強化の小窓
  var QS = (typeof location !== 'undefined' && location.search) || '', AUTO = /auto=1/.test(QS), DBG_POP = /pop=1/.test(QS), DBG_WAVE = +((QS.match(/wave=(\d+)/) || [])[1] || 0), DBG_STAGE = +((QS.match(/stage=(\d)/) || [])[1] || 0), SPEED = +((QS.match(/speed=(\d)/) || [])[1] || 1);

  // ---- 道の計算（ステージごとに作り直す） ----
  var PATHS = [];
  function mkPath(pts) { var segs = [], tot = 0; for (var i = 0; i < pts.length - 1; i++) { var a = pts[i], b = pts[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); segs.push({ x1: a[0], y1: a[1], x2: b[0], y2: b[1], len: l, cum: tot, ang: Math.atan2(b[1] - a[1], b[0] - a[0]) }); tot += l; } return { pts: pts, segs: segs, total: tot }; }
  function pathAt(pi, d) {
    var P = PATHS[pi]; d = Math.max(0, Math.min(P.total, d));
    for (var i = 0; i < P.segs.length; i++) { var s = P.segs[i]; if (d <= s.cum + s.len || i === P.segs.length - 1) { var k = (d - s.cum) / s.len; return { x: s.x1 + (s.x2 - s.x1) * k, y: s.y1 + (s.y2 - s.y1) * k, ang: s.ang }; } }
  }
  function nearOnPath(pi, x, y) { var best = 1e9, bd = 0; PATHS[pi].segs.forEach(function (s) { var dx = s.x2 - s.x1, dy = s.y2 - s.y1, k = Math.max(0, Math.min(1, ((x - s.x1) * dx + (y - s.y1) * dy) / (s.len * s.len))), dd = Math.hypot(x - s.x1 - dx * k, y - s.y1 - dy * k); if (dd < best) { best = dd; bd = s.cum + k * s.len; } }); return { dist: best, d: bd }; }
  function roadDist(x, y) { var m = 1e9; for (var i = 0; i < PATHS.length; i++) m = Math.min(m, nearOnPath(i, x, y).dist); return m; }
  // 墓穴（ゾンビを置く場所）を自動で選ぶ：道から34〜46の所で、道をたくさん見わたせる場所から順に
  function makeSpots(n) {
    var samples = [], c, i, j;
    PATHS.forEach(function (P, pi) { for (var d = 0; d < P.total; d += 6) { var p = pathAt(pi, d); if (p.y < VWH + 2) samples.push(p); } });
    var cand = [];
    for (var y = 52; y < VWH - 10; y += 5) for (var x = 14; x < VW - 14; x += 5) { var rd = roadDist(x, y); if (rd < 36 || rd > 47) continue; var sc = 0; for (i = 0; i < samples.length; i++) { var dd = Math.hypot(samples[i].x - x, samples[i].y - y); if (dd < 62) sc += 1 - dd / 90; } cand.push({ x: x, y: y, sc: sc }); }
    cand.sort(function (a, b) { return b.sc - a.sc; });
    var out = [];
    for (i = 0; i < cand.length && out.length < n; i++) { c = cand[i]; var ok = true; for (j = 0; j < out.length; j++) if (Math.hypot(out[j].x - c.x, out[j].y - c.y) < 40) { ok = false; break; } if (ok) out.push(c); }
    return out;
  }
  // 道の上の、ブルートを置ける場所（曲がり角をさけた直線の途中）
  function makeRoad() {
    var out = [];
    PATHS.forEach(function (P, pi) {
      P.segs.forEach(function (s, si) { if (s.len < 70 || si === 0 && pi > 0) return; var mx = (s.x1 + s.x2) / 2, my = (s.y1 + s.y2) / 2; if (my > VWH - 20 || my < 45) return; for (var k = 0; k < out.length; k++) if (Math.hypot(out[k].x - mx, out[k].y - my) < 30) return; out.push({ x: mx, y: my }); });
    });
    return out.slice(0, 6);
  }
  // 決まった乱数（ステージの絵が毎回同じになるように）
  var rs = 1; function srnd() { rs = (rs * 16807) % 2147483647; return (rs - 1) / 2147483646; }
  // なめらかなノイズ（地面の質感用）
  var NP = new Float32Array(512); function noiseSeed() { for (var i = 0; i < 512; i++) NP[i] = srnd(); }
  function vn(x, y) { var xi = x | 0, yi = y | 0, xf = x - xi, yf = y - yi, p = xi * 73 + yi * 151, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), a = NP[p & 511], b = NP[(p + 73) & 511], c = NP[(p + 151) & 511], d = NP[(p + 224) & 511]; return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
  function fbm(x, y) { return vn(x, y) * 0.5 + vn(x * 2.1 + 17, y * 2.1 + 5) * 0.28 + vn(x * 4.3 + 3, y * 4.3 + 29) * 0.15 + vn(x * 9 + 11, y * 9 + 7) * 0.07; }

  /* ==== 絵の部品（見た目だけ。ゲームの論理には関係しない） ==== */
  // 影の色は青みの暗い色、光は左上から
  function grd(g, x, y, r, st) { var o = g.createRadialGradient(x, y, 0, x, y, r); st.forEach(function (q) { o.addColorStop(q[0], q[1]); }); return o; }
  function lnr(g, x0, y0, x1, y1, st) { var o = g.createLinearGradient(x0, y0, x1, y1); st.forEach(function (q) { o.addColorStop(q[0], q[1]); }); return o; }
  function pol(g, p, col) { g.beginPath(); p.forEach(function (q, i) { g[i ? 'lineTo' : 'moveTo'](q[0], q[1]); }); g.closePath(); if (col) { g.fillStyle = col; g.fill(); } }
  function Z(key, w, h, fn, q) { return A.spr('ztd_' + key, w, h, fn, q || 4); }
  /* 人物の絵：元の絵は暗く、輪郭がにじんで地面に沈むので、使うコマだけ取り出して
     「暗いふち＋左上の光のふち＋明るさの底上げ」をつけた絵を作り置く。大きく出すキャラは細かく作る。v：h＝撃たれた白、r＝つかまれた赤 */
  var CM = 4, CELLQ = { brute: 1.8, bloat: 1.3, dead: 1.2 }, cells = {}, cellQ = [], tmpC = null, HUMAN = { cop: 1, sol: 1, med: 1, riot: 1, fire: 1, snp: 1, heavy: 1, hunt: 1, civ0: 1, civ1: 1, civ2: 1 };
  function cell(name, col, row, v) {
    var key = name + '/' + col + '/' + row + (v || ''), cv = cells[key]; if (cv) return cv;
    var q = CELLQ[name] || 1.1, S = CELL + CM * 2, n = Math.ceil(S * q), im = SPR[name], i, x, t;
    if (cellQ.length >= 380) { var old = cellQ.shift(); cv = cells[old]; delete cells[old]; cv.width = cv.height = n; } else cv = A.canvas(n, n);
    cells[key] = cv; cellQ.push(key); if (!tmpC) tmpC = A.canvas(4, 4); tmpC.width = tmpC.height = n; t = tmpC.getContext('2d'); x = cv.getContext('2d'); x.imageSmoothingQuality = t.imageSmoothingQuality = 'high';
    var put = function (k, dx, dy) { k.drawImage(im, col * CELL, row * CELL, CELL, CELL, (CM + (dx || 0)) * q, (CM + (dy || 0)) * q, CELL * q, CELL * q); };
    put(t); t.globalCompositeOperation = 'source-in'; t.fillStyle = 'rgba(14,16,32,.92)'; t.fillRect(0, 0, n, n); for (i = 0; i < 8; i++) x.drawImage(tmpC, Math.cos(i * 0.785) * 1.5 * q, Math.sin(i * 0.785) * 1.5 * q);
    t.fillStyle = HUMAN[name] ? '#fff2d2' : '#e2f7a4'; t.fillRect(0, 0, n, n); if (name !== 'dead') x.drawImage(tmpC, -0.95 * q, -0.95 * q);
    put(x); x.globalCompositeOperation = 'lighter'; x.globalAlpha = name === 'med' || name === 'civ0' ? 0.1 : name === 'civ1' || name === 'civ2' ? 0.22 : 0.5; put(x); x.globalAlpha = 1;
    x.globalCompositeOperation = 'source-atop'; x.fillStyle = lnr(x, n * 0.3, n * 0.15, n * 0.72, n * 0.85, [[0, 'rgba(255,240,205,.24)'], [0.5, 'rgba(235,225,215,.1)'], [1, 'rgba(70,90,150,.12)']]); x.fillRect(0, 0, n, n);
    if (v) { x.fillStyle = v === 'h' ? 'rgba(255,244,226,.4)' : 'rgba(255,40,30,.3)'; x.fillRect(0, 0, n, n); }
    x.globalCompositeOperation = 'source-over'; return cv;
  }
  var CLSD = { str: '#d8434b', acid: '#5c971b', spd: '#2777cb' }; // 白地に置く時の系統の色（こい目）
  // 影つきの白い札
  function paper(c, x, y, w, h, r) { c.fillStyle = 'rgba(15,28,45,.35)'; rr(c, x, y + 2, w, h, r); c.fill(); c.fillStyle = 'rgba(252,251,246,.96)'; rr(c, x, y, w, h, r); c.fill(); }
  // 札の幅に収める字（はみ出す分だけ横に細くする）
  function fitL(c, s, x, y, size, col, max, al) { c.font = '900 ' + size + 'px system-ui, sans-serif'; c.textAlign = al || 'center'; c.textBaseline = 'middle'; var w = c.measureText(s).width; c.fillStyle = col; if (w <= max) { c.fillText(s, x, y); return; } c.save(); c.translate(x, y); c.scale(max / w, 1); c.fillText(s, 0, 0); c.restore(); }
  // 下のカードの地。st：on 選択中 / ok 置ける / no 肉が足りない / lock まだ
  function cardSpr(cl, st) {
    return Z('card' + cl + st, BW + 3, 76, function (g) {
      var w = BW - 3, h = 70, x = -w / 2, y = -h / 2, b = A.hex(st === 'lock' ? '#59636f' : CLSD[cl]), lo = st === 'lock' ? ['#7b8592', '#5e6874'] : st === 'no' ? ['#d6d5cf', '#b9b9b4'] : st === 'on' ? ['#fbffe2', '#cfee9a'] : ['#fffdf3', '#e9e0c8'];
      if (st === 'no') b = A.mix(b, [150, 150, 150], 0.35);
      g.fillStyle = 'rgba(0,0,0,.4)'; rr(g, x, y + 2, w, h, 8); g.fill(); g.fillStyle = lnr(g, 0, y, 0, y + h, [[0, lo[0]], [1, lo[1]]]); rr(g, x, y, w, h, 8); g.fill();
      g.save(); g.clip(); g.fillStyle = lnr(g, 0, y, 0, y + 20, [[0, A.css(A.mix(b, [255, 255, 255], 0.28))], [1, A.css(A.mul(b, 0.88))]]); g.fillRect(x, y, w, 20); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x, y, w, 1.4); g.fillStyle = 'rgba(20,30,40,.25)'; g.fillRect(x, y + 20, w, 1);
      if (st !== 'lock') { g.fillStyle = grd(g, 0, y + 40, 26, [[0, A.css(b, 0.3)], [1, A.css(b, 0)]]); g.fillRect(x, y + 21, w, 38); g.save(); g.translate(0, y + 46); g.scale(1, 0.3); g.fillStyle = grd(g, 0, 0, 17, [[0, 'rgba(20,30,40,.4)'], [1, 'rgba(20,30,40,0)']]); g.fillRect(-18, -18, 36, 36); g.restore(); } g.restore();
      g.lineWidth = st === 'on' ? 3 : 1; g.strokeStyle = st === 'on' ? '#7ed321' : 'rgba(20,30,40,.4)'; rr(g, x, y, w, h, 8); g.stroke();
    }, 3);
  }

  E.run({
    id: 'zombietd', emoji: '🧟', STAGES: STAGES.length, tapStart: true, look: { hud: 'light' },
    name: { ja: 'ぞろぞろゾンビ', en: 'Zombie Horde' },
    howto: { ja: 'あなたはゾンビ側。人間の討伐隊が道を通って「ゾンビの巣」へ攻めてきます。<br>下のボタンでゾンビを選び、道ばたの墓穴をタップして配置。肉は人間を倒すともらえます。<br>かみ殺した人間は「はぐれゾンビ」になって後ろの人間を襲う！ 置いたゾンビをタップすると強化・回収。ゾンビは力・速・酸の3タイプ。力は軽装、速は銃兵、酸は装甲によく効きます。人間の頭の上の色の点が弱点です。全5ステージ。',
             en: 'You are the zombies. Human squads march down the road to wipe out your nest.<br>Pick a zombie below and tap a grave beside the road to place it. Defeated humans give you flesh.<br>Humans bitten to death rise as stray zombies and attack the ones behind! Tap a placed zombie to upgrade or recall it. Zombies come in three types: STR beats light troops, SPD beats gunners, ACID beats armor. The colored dot over each human shows its weakness. 5 stages.' },
    newItems: function (E) {
      var self = this, k = E.stage, fr = function () { return Math.floor(E.t * 8) % 8; };
      var hi = function (kk) { return function (c, x, y) { self.icon(c, troopSpr(kk), x, y + 3, 50, 0); }; };
      var tri = function (c, x, y) { [['str', -8, 4], ['spd', 8, 4], ['acid', 0, -8]].forEach(function (q) { A.ball(c, x + q[1], y + q[2], 5.4, CLS[q[0]].col); }); };
      if (k === 1) return [
        { text: T({ ja: 'ゾンビを選んで墓穴をタップ', en: 'Pick a zombie, tap a grave' }), icon: function (c, x, y) { self.icon(c, 'walk0', x, y + 3, 50, fr()); } },
        { text: T({ ja: '人間の頭の点と同じ色のゾンビが効く', en: 'Match the dot color over a human' }), icon: tri },
        { text: T({ ja: 'ハウンド：銃兵に飛びかかり撃たせない', en: 'Hound pounces gunners' }), icon: function (c, x, y) { self.icon(c, 'dog', x, y + 3, 46, fr()); } },
        { text: T({ ja: 'かみ殺した人間は仲間になる', en: 'Bitten humans join you' }), icon: function (c, x, y) { self.icon(c, 'civ0', x, y + 3, 50, 16 + Math.floor(E.t * 4) % 2); } }];
      if (k === 2) return [
        { text: T({ ja: 'クローラー：隠れて待ちぶせ。撃たれない', en: 'Crawler: hidden until it strikes' }), icon: function (c, x, y) { self.icon(c, 'crawl', x, y, 46, fr()); } },
        { text: T({ ja: 'スピッター：遠くから酸。足止め', en: 'Spitter: acid slows them' }), icon: function (c, x, y) { self.icon(c, 'spit', x, y + 3, 50, fr()); } },
        { text: T({ ja: '衛生兵が治す／猟師は隠れた敵も見つける', en: 'Medics heal; Hunters spot Crawlers' }), icon: hi('hunt') },
        { text: T({ ja: '咆哮：波の最中に右下で人間をすくませる', en: 'ROAR (bottom right) stuns humans' }), icon: function (c, x, y) { self.roarIcon(c, x, y, 1); } }];
      if (k === 3) return [
        { text: T({ ja: 'ブルート：道の上で通せんぼ', en: 'Brute: blocks the road' }), icon: function (c, x, y) { self.icon(c, 'brute', x, y + 4, 56, fr()); } },
        { text: T({ ja: '機動隊：盾でなぐる。酸が効く', en: 'Riot: bashes; weak to acid' }), icon: hi('riot') },
        { text: T({ ja: '重装兵・装甲車も酸と自爆で', en: 'Heavy & APC: use acid' }), icon: hi('heavy') }];
      if (k === 4) return [
        { text: T({ ja: '道が2本。両方を守ろう', en: 'Two roads: guard both' }), icon: function (c, x, y) { c.strokeStyle = '#5b6b7c'; c.lineWidth = 3.4; c.lineJoin = 'round'; c.beginPath(); c.moveTo(x - 10, y + 12); c.lineTo(x, y); c.lineTo(x + 10, y + 12); c.moveTo(x, y); c.lineTo(x, y - 12); c.stroke(); } },
        { text: T({ ja: '火炎兵：近くを焼く。力で押さえろ', en: 'Flamer burns; use STR' }), icon: hi('fire') },
        { text: T({ ja: '狙撃手：強いゾンビを狙う。速で倒せ', en: 'Sniper: use SPD' }), icon: hi('snp') }];
      return [{ text: T({ ja: '最後の検問所。全部の敵が来る', en: 'Final checkpoint: everything comes' }), icon: function (c, x, y) { A.block(c, x - 15, y - 9, 30, 18, 4, '#7f9256', 'metal'); A.ball(c, x - 3, y, 5, '#9db06a', 'matte'); c.fillStyle = '#23262e'; c.fillRect(x + 1, y - 1.4, 15, 2.8); } }];
    },
    goalText: function (E) { var st = STAGES[E.stage - 1]; return T(st.name) + T({ ja: '：' + st.waves.length + '波を食い止めろ！', en: ': hold off ' + st.waves.length + ' waves!' }); },
    progress: function () {
      var s = this; if (!s.units || !s.st) return { v: 0, text: '' };
      var N = s.st.waves.length, done = s.wave - (s.spawning || s.hums.length ? 1 : 0);
      var txt = s.wave === 0 ? T({ ja: '準備 ', en: 'Ready ' }) + Math.ceil(s.breakT) + T({ ja: '秒', en: 's' }) : T({ ja: '波 ', en: 'Wave ' }) + Math.min(s.wave, N) + ' / ' + N;
      return { v: Math.max(0, done) / N, text: txt };
    },
    hudRight: function (c, E, x, y) {
      var s = this; if (!s.units) return;
      E.outlined(c, s.lives + '', x, y + 1, 19, s.lives <= 5 ? '#ff6b6b' : '#fff', 'right'); c.font = '900 19px system-ui, sans-serif'; var w = c.measureText(s.lives + '').width;
      E.drawHeart(c, x - w - 13, y + 1, 18, true);
      var mx = x - w - 34; E.outlined(c, Math.floor(s.meat) + '', mx, y + 1, 19, '#ffa8a8', 'right'); var w2 = c.measureText(Math.floor(s.meat) + '').width;
      this.meatIcon(c, mx - w2 - 12, y + 1, 1);
    },
    init: function (E) { if (DBG_STAGE > 1 && DBG_STAGE <= STAGES.length && !this._dbgDone) { E.stage = DBG_STAGE; this._dbgDone = true; } },
    setupStage: function (E) {
      var s = this, st = STAGES[E.stage - 1]; s.st = st; rs = E.stage * 7919 + 13; noiseSeed();
      PATHS = st.paths.map(mkPath);
      s.t = 0; s.lives = LIVES; s.meat = st.meat; s.wave = 0; s.breakT = FIRST_BREAK; s.queue = []; s.spawning = false; s.restT = 0; s.spawnN = 0;
      s.units = []; s.hums = []; s.wands = []; s.parts = []; s.globs = []; s.acid = []; s.tracers = []; s.bodies = []; s.splats = []; s.gas = []; s.smoke = []; s.flames = []; s.dust = [];
      s.sel = -1; s.pop = null; s.ring = null; s.won = false; s.kills = 0; s.turned = 0; s.roar = 0; s.roarCd = 0;
      var sp = makeSpots(st.nspot), rd = makeRoad();
      s.spots = sp.map(function (p) { return { x: p.x, y: p.y, road: false, u: null }; }).concat(rd.map(function (p) { var o = { x: p.x, y: p.y, road: true, u: null, pd: [] }; PATHS.forEach(function (P, pi) { var n = nearOnPath(pi, p.x, p.y); o.pd[pi] = n.dist < 4 ? n.d : null; }); return o; }));
      for (var i = 0; i < 30; i++) s.dust.push({ x: Math.random() * VW, y: Math.random() * VWH, vx: 3 + Math.random() * 4, vy: -1 + Math.random() * 2, a: Math.random() * 6 });
      s.gcv = null; s.props = null;
      if (DBG_WAVE > 1) { s.wave = Math.min(st.waves.length, DBG_WAVE) - 1; s.meat += 150; s.breakT = 8; s.restT = 1; }
    },
    meatIcon: function (c, x, y, k) { A.stamp(c, Z('meat', 26, 30, function (g) { g.rotate(-0.6); g.lineJoin = 'round'; var bone = function () { g.beginPath(); g.moveTo(-1.6, 3); g.lineTo(-1.6, 8.4); g.arc(-2.1, 10, 2.3, 5, 1.2, true); g.arc(2.1, 10, 2.3, 1.9, 4.4, true); g.lineTo(1.6, 3); g.closePath(); }; bone(); g.strokeStyle = 'rgba(40,14,14,.8)'; g.lineWidth = 1.6; g.stroke(); g.fillStyle = '#fff6e2'; g.fill(); g.beginPath(); g.ellipse(0, -1.4, 7, 8, 0, 0, 6.283); g.lineWidth = 1.2; g.stroke(); g.fillStyle = grd(g, -2.6, -4.4, 11, [[0, '#ffb39a'], [0.4, '#e4523c'], [1, '#971f1a']]); g.fill(); g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.ellipse(-2.8, -5, 1.8, 1.1, -0.6, 0, 6.283); g.fill(); }, 6), x, y, k); },
    roarIcon: function (c, x, y, k, col) { c.save(); c.translate(x, y); c.scale(k, k); c.lineCap = 'round'; c.fillStyle = c.strokeStyle = col || '#e0353a'; c.lineWidth = 2.6; var ga = c.globalAlpha; for (var i = 0; i < 3; i++) { c.globalAlpha = ga * (1 - i * 0.22); c.beginPath(); c.arc(-6, 0, 5 + i * 5, -0.8, 0.8); c.stroke(); } c.globalAlpha = ga; c.beginPath(); c.arc(-9, 0, 3.8, 0, 6.283); c.fill(); c.restore(); },

    // ---------- 入力 ----------
    w: function (x, y) { return { x: x / ZM, y: (y - VT) / ZM }; },
    onDown: function (x, y, E) {
      var s = this;
      if (y >= BAR) {
        var i = Math.floor((x - 2) / BW); if (i < 0 || i > 6) return;
        s.pop = null;
        if (i === 6) { if (s.isBreak()) s.callWave(E); else s.doRoar(E); return; }
        if (s.st.unlock.indexOf(i) < 0) { E.text(2 + i * BW + BW / 2, BAR - 12, T({ ja: 'まだ使えない', en: 'Locked' }), '#adb5bd', 14); return; }
        s.sel = s.sel === i ? -1 : i; E.sfx(520, 0.06, 'square', 0.04);
        if (s.sel >= 0 && s.meat < ZT[i].cost) E.text(2 + i * BW + BW / 2, BAR - 12, T({ ja: '肉が足りない', en: 'Need flesh' }), '#adb5bd', 14);
        return;
      }
      if (y < VT) return;
      var p = s.w(x, y);
      if (s.pop) {
        var b = s.popBtns();
        for (var k = 0; k < 2; k++) if (x > b[k].x && x < b[k].x + b[k].w && y > b[k].y && y < b[k].y + b[k].h) { s.popAct(b[k].act, E); return; }
        s.pop = null;
      }
      var sp = null, bd = 18;
      s.spots.forEach(function (o) { var d = Math.hypot(o.x - p.x, o.y - p.y); if (d < bd && (s.sel < 0 ? o.u : (s.sel === 4) === o.road)) { bd = d; sp = o; } });
      if (s.sel >= 0) {
        if (sp && !sp.u) s.place(sp, s.sel, E);
        else { var any = s.unitAt(p); s.sel = -1; if (any) s.pop = any; }
        return;
      }
      var u = s.unitAt(p); if (u) { s.pop = u; E.sfx(600, 0.05, 'triangle', 0.04); }
    },
    isBreak: function () { return !this.spawning && !this.hums.length && this.wave < this.st.waves.length; },
    unitAt: function (p) { var best = null, bd = 18; this.units.forEach(function (u) { var d = Math.hypot(u.hx - p.x, u.hy - p.y); if (d < bd) { bd = d; best = u; } }); return best; },
    place: function (sp, ti, E) {
      var s = this, t = ZT[ti];
      if (s.meat < t.cost) { E.text(sp.x * ZM, sp.y * ZM + VT - 26, T({ ja: '肉が足りない', en: 'Need flesh' }), '#adb5bd', 14); E.sfx(150, 0.12, 'square', 0.04); return; }
      s.meat -= t.cost;
      var u = { ti: ti, t: t, lv: 1, spent: t.cost, hx: sp.x, hy: sp.y, x: sp.x, y: sp.y, spot: sp, hp: t.hp, max: t.hp, cd: 0, tgt: null, ph: Math.random() * 6, ang: Math.PI / 2, hit: 0, calm: 0, rise: 0.6, v: Math.floor(Math.random() * 4), pd: sp.pd, burn: 0 };
      sp.u = u; s.units.push(u); s.sel = -1; s.ring = { u: u, t: 1.6 };
      E.sfx(160, 0.25, 'sawtooth', 0.06, 0.6); s.debris(sp.x, sp.y, 12, '#6b5236');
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
      var s = this; if (!s.isBreak()) return;
      if (s.wave > 0) { var bonus = Math.floor(s.breakT / 2); if (bonus > 0) { s.meat += bonus; E.text(385, BAR - 14, '+' + bonus, '#ffa8a8', 15); } }
      s.startWave(E);
    },
    doRoar: function (E) {
      var s = this; if (s.roarCd > 0 || !s.hums.length) return;
      s.roarCd = ROAR_CD; s.roar = ROAR_T;
      s.hums.forEach(function (h) { if (h.k !== 'apc') { h.stun = ROAR_T; h.aimT = 0; } });
      E.sfx(90, 0.7, 'sawtooth', 0.08, 0.5); E.sfx(70, 0.8, 'sawtooth', 0.07, 0.7, 0.1); E.shake(8); E.flash('#5a0000', 0.25);
      E.text(210, VT + 90, T({ ja: '咆哮！', en: 'ROAR!' }), '#ff6b6b', 34);
    },
    startWave: function (E) {
      var s = this, w = s.st.waves[s.wave], t = 0.5;
      s.queue = []; w.forEach(function (g) { for (var i = 0; i < g[1]; i++) { s.queue.push({ k: g[0], t: t }); t += g[2]; } t += 1.5; });
      s.wt = 0; s.spawning = true; s.wave++; s.breakT = 0;
      var fin = s.wave === s.st.waves.length;
      E.text(210, VT + 70, fin ? T({ ja: '最後の波！', en: 'FINAL WAVE!' }) : T({ ja: '第' + s.wave + '波 襲来！', en: 'WAVE ' + s.wave + '!' }), fin ? '#ff6b6b' : '#ffd166', 30);
      E.sfx(220, 0.3, 'sawtooth', 0.05, 1.5); E.sfx(330, 0.3, 'sawtooth', 0.05, 1.5, 0.15);
    },
    spawn: function (k) {
      var s = this, h = HT[k], pi = PATHS.length > 1 ? s.spawnN++ % PATHS.length : 0;
      var hm = h.hp * HPMUL[E.stage - 1], o = { k: k, ht: h, pi: pi, d: 0, off: k === 'apc' ? 0 : E.rnd(-8, 8), hp: hm, max: hm, sp: h.sp * E.rnd(0.92, 1.08), x: 0, y: 0, ang: -Math.PI / 2, ph: Math.random() * 6, v: Math.floor(Math.random() * 3), held: null, slow: 0, cd: E.rnd(0, 0.5), mag: h.mag || 0, rl: 0, flash: 0, hit: 0, run: false, stun: 0, aimT: 0 };
      var p = pathAt(pi, 0); o.x = p.x + o.off; o.y = p.y; o.aim = o.ang; s.hums.push(o); return o;
    },

    // ---------- 更新 ----------
    update: function (dt, E) {
      var s = this, i, N = s.st.waves.length;
      if (AUTO) s.autoPlay(E);
      if (DBG_POP && !s._sp) { if (s.wave === 0 && s.units.length >= 3) s.sel = 0; else if (s.wave >= 1 && s.units[0]) { s.sel = -1; s.pop = s.units[0]; } }
      if (SPEED > 1 && !s._sp) { s._sp = 1; for (var q = 1; q < SPEED; q++) { s.update(dt, E); if (E.state !== 'play') { s._sp = 0; return; } } s._sp = 0; }
      s.t += dt;
      if (s.ring) { s.ring.t -= dt; if (s.ring.t <= 0) s.ring = null; }
      s.roarCd = Math.max(0, s.roarCd - dt); s.roar = Math.max(0, s.roar - dt);
      if (s.spawning) {
        s.wt += dt; while (s.queue.length && s.queue[0].t <= s.wt) s.spawn(s.queue.shift().k);
        if (!s.queue.length) s.spawning = false;
      } else if (s.wave < N && !s.hums.length) {
        if (s.breakT <= 0 && s.wave > 0 && !s.restT) { s.breakT = BREAK; s.restT = 1; var wb = 4 + s.wave; s.meat += wb; E.text(385, VT + 100, '+' + wb, '#ffa8a8', 18); E.text(210, VT + 70, T({ ja: '第' + s.wave + '波 撃退！', en: 'WAVE ' + s.wave + ' CLEARED!' }), '#a9e34b', 26); E.sfx(523, 0.1, 'square', 0.05); E.sfx(784, 0.2, 'square', 0.05, 0, 0.1); }
        s.breakT -= dt; if (s.breakT <= 0) { s.restT = 0; s.startWave(E); }
      } else if (s.wave >= N && !s.hums.length && !s.won) {
        s.won = true; var r = s.lives >= LIVES - 2 ? 3 : s.lives >= 10 ? 2 : 1; E.stageClear(s.lives * 200 + s.turned * 50, r); return;
      }
      if (s.hums.length) s.restT = 0;
      s.hums.sort(function (a, b) { return b.d - a.d; });
      s.units.forEach(function (u) { u.blockN = 0; });
      for (i = 0; i < s.hums.length; i++) s.updH(s.hums[i], dt, E);
      for (i = s.units.length - 1; i >= 0; i--) s.updU(s.units[i], dt, E);
      for (i = s.wands.length - 1; i >= 0; i--) s.updW(s.wands[i], dt, E);
      s.hums = s.hums.filter(function (h) { return !h.gone; });
      s.wands = s.wands.filter(function (w) { return !w.gone; });
      for (i = s.globs.length - 1; i >= 0; i--) { var g = s.globs[i]; g.t += dt; if (g.t >= g.dur) { s.globs.splice(i, 1); s.splash(g, E); } }
      for (i = s.acid.length - 1; i >= 0; i--) { var a = s.acid[i]; a.t -= dt; if (a.t <= 0) { s.acid.splice(i, 1); continue; } s.hums.forEach(function (h) { if (h.k !== 'apc' && Math.hypot(h.x - a.x, h.y - a.y) < a.r) { h.slow = Math.max(h.slow, 0.3); s.hurt(h, a.dps * dt, ACID, E); } }); }
      for (i = s.tracers.length - 1; i >= 0; i--) { s.tracers[i].life -= dt; if (s.tracers[i].life <= 0) s.tracers.splice(i, 1); }
      for (i = s.parts.length - 1; i >= 0; i--) { var p = s.parts[i]; p.life -= dt; if (p.life <= 0) { s.parts.splice(i, 1); continue; } p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.9; p.vy *= 0.9; if (p.drop && p.life < 0.15 && Math.random() < 0.3) s.splats.push({ x: p.x, y: p.y, r: 1.2, drop: true }); }
      for (i = s.flames.length - 1; i >= 0; i--) { var f = s.flames[i]; f.life -= dt; if (f.life <= 0) { s.flames.splice(i, 1); continue; } f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= 0.92; f.vy *= 0.92; f.r += dt * 10; }
      for (i = s.gas.length - 1; i >= 0; i--) { s.gas[i].t += dt; if (s.gas[i].t > 1.4) s.gas.splice(i, 1); }
      for (i = s.smoke.length - 1; i >= 0; i--) { var m = s.smoke[i]; m.a -= dt * 0.22; m.r += dt * 6; m.y -= dt * 9; m.x += dt * 4; if (m.a <= 0) s.smoke.splice(i, 1); }
      if (s.props) s.props.forEach(function (pr) { if (pr.burning && Math.random() < dt * 3 && s.smoke.length < 60) s.smoke.push({ x: pr.x + E.rnd(-4, 4), y: pr.y - 4, r: E.rnd(3, 6), a: 0.45 }); });
      s.dust.forEach(function (d) { d.x += d.vx * dt; d.y += d.vy * dt + Math.sin(s.t + d.a) * dt * 2; if (d.x > VW + 4) { d.x = -4; d.y = Math.random() * VWH; } });
      s.bodies.forEach(function (b) { b.pool = Math.min(1, b.pool + dt * 0.25); b.age += dt; });
      s.bodies = s.bodies.filter(function (b) { return b.age < 25; });
      if (s.lives <= 0 && E.state === 'play') { E.flash('#ff2020', 0.4); E.gameOver(); }
    },
    // 確認用の自動プレイ：よく見える墓穴から順に置き、こわされたら置き直し、余った肉で強化する
    autoPlay: function (E) {
      var s = this, un = s.st.unlock, cyc = [0, 1, 0, 2, 5, 3, 0, 1, 2, 5].filter(function (t) { return un.indexOf(t) >= 0; });
      var free = s.spots.filter(function (o) { return !o.u && !o.road; }), freeR = s.spots.filter(function (o) { return !o.u && o.road; });
      var placed = s.units.length;
      if (un.indexOf(4) >= 0 && freeR.length && placed >= 4 && placed % 3 === 1 && s.meat >= 14) return s.place(freeR[0], 4, E);
      if (free.length) { var t = cyc[placed % cyc.length]; if (s.meat >= ZT[t].cost) s.place(free[0], t, E); return; }
      var u = s.units.filter(function (u) { return u.lv < 3; }).sort(function (a, b) { return a.lv - b.lv; })[0];
      if (u && s.meat >= s.upCost(u) + 4) { s.pop = u; s.popAct('up', E); s.pop = null; }
      if (s.wave > 0 && s.isBreak() && s.units.length >= s.spots.length - 2) s.callWave(E);
      if (!s.isBreak() && s.roarCd <= 0 && s.hums.filter(function (h) { return h.d > PATHS[h.pi].total * 0.7; }).length >= 2) s.doRoar(E);
    },
    hidden: function (u, h) { return u.ti === 5 && !u.tgt && !h.ht.hunter; }, // クローラーは襲うまで見つからない（猟師だけは見つける）
    blockerAhead: function (h) {
      for (var i = 0; i < this.units.length; i++) { var u = this.units[i]; if (u.ti !== 4 || u.rise > 0 || u.pd[h.pi] == null) continue; var gap = u.pd[h.pi] - h.d; if (gap > -4 && gap < 13 && (u.blockN < u.t.cap + (u.lv - 1) || h.block === u)) return u; }
      return null;
    },
    updH: function (h, dt, E) {
      var s = this, t = h.ht, P = PATHS[h.pi];
      h.flash -= dt; h.hit -= dt; h.slow = Math.max(0, h.slow - dt * 0.6); h.stun = Math.max(0, h.stun - dt);
      if (h.held && (h.held.gone || h.held.hp <= 0)) h.held = null;
      if (t.shield) h.held = null; // 機動隊は盾があるのでつかめない
      if (h.k === 'civ') { var near = false; s.units.forEach(function (u) { if (Math.hypot(u.x - h.x, u.y - h.y) < 42) near = true; }); s.wands.forEach(function (w) { if (Math.hypot(w.x - h.x, w.y - h.y) < 38) near = true; }); h.run = near; }
      var blk = h.held ? null : s.blockerAhead(h); if (h.block && h.block !== blk) h.block = null; if (blk) { h.block = blk; blk.blockN++; }
      var moving = !h.held && !blk && h.stun <= 0, shooting = false;
      if (t.heal && !h.held && h.stun <= 0) { h.cd -= dt; if (h.cd <= 0) { h.cd = 0.5; var healed = false; s.hums.forEach(function (o) { if (o !== h && o.k !== 'apc' && !o.dead && o.hp < o.max && Math.hypot(o.x - h.x, o.y - h.y) < t.healR) { o.hp = Math.min(o.max, o.hp + t.heal * 0.5); healed = true; o.healT = 0.4; } }); if (healed) h.healFx = 0.4; } h.healFx = (h.healFx || 0) - dt; }
      if (t.flame && !h.held && h.stun <= 0) { // 火炎兵：前方の扇形を焼く
        var ft = null, fd = t.range; s.units.forEach(function (u) { if (u.rise > 0 || s.hidden(u, h)) return; var d = Math.hypot(u.x - h.x, u.y - h.y); if (d < fd) { fd = d; ft = u; } }); s.wands.forEach(function (w) { var d = Math.hypot(w.x - h.x, w.y - h.y); if (d < fd) { fd = d; ft = w; } });
        if (ft) { shooting = true; var wa = Math.atan2(ft.y - h.y, ft.x - h.x); h.aim += angd(wa, h.aim) * Math.min(1, dt * 6);
          var burnAt = function (z) { var d = Math.hypot(z.x - h.x, z.y - h.y); if (d < t.range + 6 && Math.abs(angd(Math.atan2(z.y - h.y, z.x - h.x), h.aim)) < 0.55) { z.hp -= t.dps * dt * hMul(t.c, z.wand ? 'str' : z.t.c); z.hit = 0.05; z.calm = 0; z.burn = 0.3; if (z.hp <= 0) { if (z.wand) s.killW(z, E); else s.killU(z, E); } } };
          s.units.slice().forEach(burnAt); s.wands.slice().forEach(burnAt);
          if (s.flames.length < 90) for (var fi = 0; fi < 2; fi++) { var fa = h.aim + E.rnd(-0.35, 0.35), fv = E.rnd(70, 110); s.flames.push({ x: h.x + Math.cos(h.aim) * 10, y: h.y - 12 + Math.sin(h.aim) * 6, vx: Math.cos(fa) * fv, vy: Math.sin(fa) * fv * 0.8, life: E.rnd(0.35, 0.5), max: 0.5, r: 2 }); }
          if (Math.random() < dt * 8) E.sfx(120 + Math.random() * 80, 0.08, 'sawtooth', 0.015, 0.7); }
      } else if (t.range && !h.held && h.stun <= 0) { // 撃つ
        if (h.rl > 0) { h.rl -= dt; if (h.rl <= 0) h.mag = t.mag; }
        else {
          var tg = null, bd = t.range;
          if (h.k === 'snp') { var bm = 0; s.units.forEach(function (u) { if (u.rise > 0 || s.hidden(u, h)) return; var d = Math.hypot(u.x - h.x, u.y - h.y); if (d < t.range && u.max > bm) { bm = u.max; tg = u; } }); }
          else { s.units.forEach(function (u) { if (u.rise > 0 || s.hidden(u, h)) return; var d = Math.hypot(u.x - h.x, u.y - h.y), sc = d - (t.hunter && u.t.c === 'spd' ? 60 : 0); if (d < t.range && sc < bd) { bd = sc; tg = u; } }); s.wands.forEach(function (w) { if (w.rise > 0) return; var d = Math.hypot(w.x - h.x, w.y - h.y); if (d < bd - 10) { bd = d; tg = w; } }); }
          if (h.tgt !== tg) { h.tgt = tg; h.aimT = 0; }
          if (tg) {
            shooting = true; var want = Math.atan2(tg.y - h.y, tg.x - h.x); h.aim += angd(want, h.aim) * Math.min(1, dt * 10);
            h.cd -= dt; h.aimT += dt;
            if (h.cd <= 0 && Math.abs(angd(want, h.aim)) < 0.3 && (!t.aimT || h.aimT > t.aimT)) {
              h.cd = t.rate * E.rnd(0.85, 1.15); h.mag--; h.flash = 0.06; h.aimT = 0;
              var hitp = h.k === 'apc' ? 0.7 : h.k === 'snp' ? 0.95 : 0.82;
              if (Math.random() < hitp) { tg.hp -= t.dmg * DMGMUL[E.stage - 1] * hMul(t.c, tg.wand ? 'str' : tg.t.c); tg.hit = 0.08; tg.calm = 0; s.blood(tg.x, tg.y - 8, h.k === 'snp' ? 10 : 3, h.k === 'snp' ? 90 : 50); if (tg.hp <= 0) { if (tg.wand) s.killW(tg, E); else s.killU(tg, E); } }
              s.tracers.push({ x1: h.x + Math.cos(h.aim) * 12, y1: h.y - 15, x2: tg.x + E.rnd(-3, 3), y2: tg.y - 12 + E.rnd(-3, 3), life: h.k === 'snp' ? 0.12 : 0.06, w: h.k === 'apc' ? 1.6 : h.k === 'snp' ? 1.8 : 1 });
              E.sfx(h.k === 'snp' ? 90 : h.k === 'apc' ? 140 : 210 + Math.random() * 40, h.k === 'snp' ? 0.25 : 0.05, 'square', h.k === 'snp' ? 0.05 : h.k === 'apc' ? 0.025 : 0.018, 0.4);
              if (Math.random() < 0.5) s.splats.push({ x: h.x + E.rnd(-6, 6), y: h.y + E.rnd(-2, 4), casing: true, rot: Math.random() * 3 });
              if (h.mag <= 0) h.rl = t.reload;
            }
          }
        }
      }
      if (t.bash && h.stun <= 0) { var bashAt = function (z) { if (Math.hypot(z.x - h.x, z.y - h.y) < 17) { z.hp -= t.bash * dt * hMul('armor', z.wand ? 'str' : z.t.c); z.calm = 0; if (Math.random() < dt * 3) z.hit = 0.06; if (z.hp <= 0) { if (z.wand) s.killW(z, E); else s.killU(z, E); } } }; s.units.slice().forEach(bashAt); s.wands.slice().forEach(bashAt); } // 機動隊：盾でなぐる
      if (blk) { if (h.k === 'civ' || h.k === 'med') { blk.hp -= 2 * dt; blk.calm = 0; } else if (h.k === 'apc') { blk.hp -= 22 * dt; blk.calm = 0; if (Math.random() < dt * 4) s.debris(blk.x, blk.y - 6, 2, '#5a5a5a'); } if (blk.hp <= 0) s.killU(blk, E); }
      if (moving) { var sp = h.sp * (h.run ? 1.75 : 1) * (1 - h.slow) * (shooting ? 0.55 : 1); h.d += sp * dt; h.ph += sp * dt * 0.25; }
      else if (h.held || h.stun > 0) h.ph += dt * 3;
      var p = pathAt(h.pi, h.d), nx = -Math.sin(p.ang), ny = Math.cos(p.ang), tx = p.x + nx * h.off, ty = p.y + ny * h.off;
      if (h.held) { h.x += (h.held.x + Math.cos(h.held.ang) * 7 - h.x) * Math.min(1, dt * 3); h.y += (h.held.y + Math.sin(h.held.ang) * 5 + 1 - h.y) * Math.min(1, dt * 3); }
      else { h.x += (tx - h.x) * Math.min(1, dt * 8); h.y += (ty - h.y) * Math.min(1, dt * 8); }
      h.shooting = shooting; h.ang = shooting ? h.aim : p.ang; if (!shooting) h.aim = h.ang;
      if (h.d >= P.total - 2) {
        h.gone = true; s.lives -= t.life; E.shake(8); E.flash('#ff3030', 0.3); E.sfx(120, 0.4, 'sawtooth', 0.07, 0.5);
        E.text(Math.max(110, Math.min(310, p.x * ZM)), VT + 70, T({ ja: '巣に侵入された！ -', en: 'Nest breached! -' }) + t.life, '#ff6b6b', 20);
      }
    },
    hurt: function (h, dmg, by, E) {
      var s = this; if (h.gone || h.dead) return;
      var zc = by ? (by.wand ? 'str' : by.t ? by.t.c : by.c) : null; if (zc) dmg *= zMul(zc, h.ht.c); // 三すくみ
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
        E.text(210, VT + 110, T({ ja: '装甲車を撃破！', en: 'APC destroyed!' }), '#ffd166', 26);
        return;
      }
      if (h.k === 'fire') { // 燃料タンクが爆発：まわりの人間も巻きこむ
        E.boom(0.3); E.shake(6); E.burst(h.x * ZM, h.y * ZM + VT - 10, '#ff922b', 30, 280, 4); s.splats.push({ x: h.x, y: h.y, r: 14, scorch: true });
        for (var j = 0; j < 20; j++) s.flames.push({ x: h.x, y: h.y - 8, vx: E.rnd(-90, 90), vy: E.rnd(-70, 70), life: E.rnd(0.4, 0.7), max: 0.7, r: 3 });
        s.hums.slice().forEach(function (o) { if (o !== h && !o.dead && Math.hypot(o.x - h.x, o.y - h.y) < 42) s.hurt(o, 50, null, E); });
        E.text(h.x * ZM, h.y * ZM + VT - 46, T({ ja: 'タンク爆発！', en: 'Tank blast!' }), '#ffa94d', 16);
        s.body(h); return;
      }
      s.blood(h.x, h.y - 6, 16, 80); s.splats.push({ x: h.x, y: h.y, r: 6 + Math.random() * 3 });
      if (by && !by.noTurn) {
        if (s.wands.length < 14) { s.turned++; var tough = h.k !== 'civ' && h.k !== 'med'; s.wands.push({ wand: true, pi: h.pi, x: h.x, y: h.y, d: h.d, hp: tough ? 34 : 24, max: tough ? 34 : 24, rise: 1, cop: h.k !== 'civ', v: Math.floor(Math.random() * 4), ph: Math.random() * 6, ang: h.ang + Math.PI, tgt: null, hit: 0, cd: 0, off: h.off, burn: 0 });
          E.text(h.x * ZM, h.y * ZM + VT - 46, T({ ja: 'ゾンビに！', en: 'Turned!' }), '#a9e34b', 14); }
        else s.body(h);
      } else s.body(h);
      E.sfx(330, 0.12, 'sawtooth', 0.04, 0.5);
    },
    body: function (h) { this.bodies.push({ x: h.x, y: h.y, dv: h.k === 'civ' ? 3 + (h.v || 0) : ({ cop: 6, sol: 8, snp: 8, riot: 9, med: 10, fire: 11, heavy: 12, hunt: 13 })[h.k] || 6, rot: Math.random() * 6.283, pool: 0, age: 0 }); if (this.bodies.length > 40) this.bodies.shift(); },
    killU: function (u, E) {
      var s = this; if (u.gone) return;
      if (u.ti === 3 && !u.burst) return s.burst(u, E);
      s.blood(u.x, u.y - 8, 16, 80); s.splats.push({ x: u.x, y: u.y, r: 7 });
      s.bodies.push({ x: u.x, y: u.y, dv: u.ti === 1 ? 7 : u.ti === 5 ? 14 : u.v % 3, rot: Math.random() * 6.283, pool: 0, age: 0 });
      E.text(u.hx * ZM, u.hy * ZM + VT - 30, T({ ja: 'やられた…', en: 'Down…' }), '#adb5bd', 14); E.sfx(140, 0.3, 'sawtooth', 0.05, 0.5);
      s.removeUnit(u);
    },
    killW: function (w, E) { if (w.gone) return; w.gone = true; if (w.tgt && w.tgt.held === w) w.tgt.held = null; this.blood(w.x, w.y - 6, 10, 70); this.splats.push({ x: w.x, y: w.y, r: 5 }); this.bodies.push({ x: w.x, y: w.y, dv: w.cop ? 6 : w.v % 3, rot: Math.random() * 6.283, pool: 0, age: 0 }); },
    burst: function (u, E) {
      var s = this, rad = u.t.rad * LV.range[u.lv - 1], dmg = u.t.dmg * LV.dmg[u.lv - 1]; u.burst = true;
      s.gas.push({ x: u.x, y: u.y, t: 0, r: rad }); E.boom(0.3); E.shake(7); E.sfx(90, 0.5, 'sawtooth', 0.06, 0.5);
      E.burst(u.x * ZM, u.y * ZM + VT - 10, '#a9c94a', 34, 280, 4, 0.4); s.blood(u.x, u.y - 8, 24, 120); s.splats.push({ x: u.x, y: u.y, r: 12, acid: true });
      s.hums.slice().forEach(function (h) { var d = Math.hypot(h.x - u.x, h.y - u.y); if (d > rad) return; if (h.k === 'civ' || h.k === 'med') s.killH(h, u, E); else s.hurt(h, dmg * (1 - d / rad * 0.4), u, E); });
      E.text(u.x * ZM, u.y * ZM + VT - 40, T({ ja: 'ドカン！', en: 'BURST!' }), '#c0eb75', 20);
      s.removeUnit(u);
    },
    splash: function (g, E) {
      var s = this, dmg = g.dmg;
      s.hums.slice().forEach(function (h) { var d = Math.hypot(h.x - g.tx, h.y - g.ty); if (d < 18) { s.hurt(h, dmg, ACID, E); h.slow = Math.max(h.slow, 0.45); } });
      s.acid.push({ x: g.tx, y: g.ty, r: 15, t: 2.6, dps: 3 * (g.lv || 1) });
      for (var i = 0; i < 6; i++) s.parts.push({ x: g.tx, y: g.ty, vx: E.rnd(-60, 60), vy: E.rnd(-60, 60), life: E.rnd(0.2, 0.4), sz: 2, c: '#b5e655' });
      E.sfx(260, 0.08, 'triangle', 0.03, 0.5);
    },
    updU: function (u, dt, E) {
      var s = this, t = u.t, rng = t.range * LV.range[u.lv - 1], m = LV.dmg[u.lv - 1];
      u.hit -= dt; u.calm += dt; u.burn = Math.max(0, u.burn - dt); if (u.rise > 0) { u.rise -= dt; return; }
      if (u.calm > 2.5 && u.hp < u.max) u.hp = Math.min(u.max, u.hp + 3 * dt);
      if (u.tgt && (u.tgt.gone || u.tgt.dead)) u.tgt = null;
      var inR = function (h) { return Math.hypot(h.x - u.hx, h.y - u.hy) < rng; };
      var pickT = function (filter) { var best = null, bd = -1e9; s.hums.forEach(function (h) { if (h.dead || !inR(h) || (filter && !filter(h))) return; var sc = h.d / PATHS[h.pi].total * 1000 + (h.held ? -500 : 0) + (h.k === 'med' ? 300 : 0) + (WEAK[h.ht.c] === t.c ? 250 : 0); if (sc > bd) { bd = sc; best = h; } }); return best; };
      var goHome = function (sp) { var d = Math.hypot(u.hx - u.x, u.hy - u.y); if (d > 1) { var k = Math.min(1, sp * dt / d); u.x += (u.hx - u.x) * k; u.y += (u.hy - u.y) * k; u.ang = Math.atan2(u.hy - u.y, u.hx - u.x); u.ph += sp * dt * 0.25; } else if (!u.tgt) { u.ph += dt * 1.2; } };
      if (u.ti === 0 || u.ti === 5) { // ふつう・クローラー：近づいてつかみ、かみつく
        if (u.tgt && Math.hypot(u.tgt.x - u.hx, u.tgt.y - u.hy) > rng + 16) { if (u.tgt.held === u) u.tgt.held = null; u.tgt = null; }
        if (!u.tgt) u.tgt = pickT(function (h) { return !h.held || h.held === u; });
        if (u.tgt) {
          var h = u.tgt, d = Math.hypot(h.x - u.x, h.y - u.y); u.ang = Math.atan2(h.y - u.y, h.x - u.x);
          if (d > 8) { var k = Math.min(1, t.sp * dt / d); u.x += (h.x - u.x) * k; u.y += (h.y - u.y) * k; u.ph += t.sp * dt * 0.25; }
          else { if (h.k !== 'apc' && !h.ht.shield && !h.held) h.held = u; u.ph += dt * 6; if (Math.random() < dt * 6) s.blood(h.x, h.y - 10, 2, 40); s.hurt(h, t.dps * m * dt, u, E); if (Math.random() < dt * 1.5) E.sfx(180 + Math.random() * 60, 0.08, 'sawtooth', 0.025, 0.6); }
        } else goHome(40);
      } else if (u.ti === 1) { // ハウンド：遠くの銃兵に飛びかかって押し倒す（撃てなくする）
        u.cd -= dt;
        if (u.tgt && Math.hypot(u.tgt.x - u.hx, u.tgt.y - u.hy) > rng + 20) u.tgt = null;
        if (!u.tgt && u.cd <= 0.3) { var bestD = null, bsD = -1e9; s.hums.forEach(function (h) { if (h.dead || !inR(h)) return; var sc = (h.ht.c === 'gun' ? 2000 : 0) + (h.k === 'snp' ? 500 : 0) + h.d / PATHS[h.pi].total * 1000; if (sc > bsD) { bsD = sc; bestD = h; } }); u.tgt = bestD; }
        if (u.tgt) {
          var h2 = u.tgt, d2 = Math.hypot(h2.x - u.x, h2.y - u.y); u.ang = Math.atan2(h2.y - u.y, h2.x - u.x);
          if (d2 > 9) { var k2 = Math.min(1, t.sp * dt / d2); u.x += (h2.x - u.x) * k2; u.y += (h2.y - u.y) * k2; u.ph += t.sp * dt * 0.1; u.leap = 1; }
          else { u.leap = 0; h2.stun = Math.max(h2.stun, 0.35); if (u.cd <= 0) { u.cd = t.rate; s.hurt(h2, t.dmg * m, u, E); h2.stun = Math.max(h2.stun, 0.8); s.blood(h2.x, h2.y - 8, 6, 70); E.sfx(320, 0.06, 'square', 0.03, 0.5); } u.ph += dt * 8; }
        } else { u.leap = 0; goHome(120); }
      } else if (u.ti === 2) {
        u.cd -= dt; goHome(30);
        var h3 = pickT();
        if (h3) { u.ang = Math.atan2(h3.y - u.y, h3.x - u.x); if (u.cd <= 0) { u.cd = t.rate; var st3 = h3.held || h3.block || h3.stun > 0, lead = st3 ? 0 : h3.sp * 0.5, p0 = pathAt(h3.pi, h3.d), pp = pathAt(h3.pi, h3.d + lead); s.globs.push({ x: u.x, y: u.y - 14, tx: st3 ? h3.x : pp.x + (h3.x - p0.x), ty: st3 ? h3.y : pp.y + (h3.y - p0.y), t: 0, dur: 0.5, dmg: t.dmg * m, lv: u.lv }); u.spitT = 0.25; E.sfx(420, 0.1, 'triangle', 0.03, 0.4); } }
        if (u.spitT > 0) u.spitT -= dt;
      } else if (u.ti === 3) {
        var h4 = u.tgt || pickT(); u.tgt = h4;
        if (h4) { var d4 = Math.hypot(h4.x - u.x, h4.y - u.y); u.ang = Math.atan2(h4.y - u.y, h4.x - u.x); u.fuse = (u.fuse || 0) + dt; if (d4 > 10 && u.fuse < 1.6) { var k4 = Math.min(1, t.sp * dt / d4); u.x += (h4.x - u.x) * k4; u.y += (h4.y - u.y) * k4; u.ph += t.sp * dt * 0.25; } else s.burst(u, E); }
        else { u.fuse = 0; goHome(30); }
      } else {
        u.cd -= dt;
        var pi0 = u.pd[0] != null ? 0 : 1, ph = pathAt(pi0, u.pd[pi0] - 10); u.ang = Math.atan2(ph.y - u.y, ph.x - u.x);
        var hitList = s.hums.filter(function (h) { return !h.dead && (h.block === u || Math.hypot(h.x - u.x, h.y - u.y) < 24); });
        if (hitList.length) { u.ph += dt * 5; if (u.cd <= 0) { u.cd = t.rate; hitList.slice(0, 3).forEach(function (h) { s.hurt(h, t.dmg * m, u, E); s.blood(h.x, h.y - 8, 6, 90); }); E.shake(3); E.sfx(100, 0.15, 'square', 0.05, 0.5); u.swing = 0.25; } }
        else u.ph += dt * 1.2;
        if (u.swing > 0) u.swing -= dt;
      }
    },
    updW: function (w, dt, E) {
      var s = this; w.hit -= dt; w.burn = Math.max(0, w.burn - dt);
      if (w.rise > 0) { w.rise -= dt; return; }
      w.hp -= 2.5 * dt; if (w.hp <= 0) { s.killW(w, E); return; } // はぐれは長くもたない
      if (w.tgt && (w.tgt.dead || w.tgt.gone)) w.tgt = null;
      if (!w.tgt) { var bd = 30; s.hums.forEach(function (h) { if (h.dead || h.k === 'apc' || (h.held && h.held !== w)) return; var d = Math.hypot(h.x - w.x, h.y - w.y); if (d < bd) { bd = d; w.tgt = h; } }); }
      if (w.tgt) {
        var h = w.tgt, d = Math.hypot(h.x - w.x, h.y - w.y); w.ang = Math.atan2(h.y - w.y, h.x - w.x);
        if (d > 7) { var k = Math.min(1, 34 * dt / d); w.x += (h.x - w.x) * k; w.y += (h.y - w.y) * k; w.ph += 34 * dt * 0.25; if (d > 50) w.tgt = null; }
        else { if (!h.held && !h.ht.shield) h.held = w; w.ph += dt * 6; s.hurt(h, 9 * dt, w, E); if (Math.random() < dt * 5) s.blood(h.x, h.y - 10, 2, 40); }
        w.d = nearOnPath(w.pi, w.x, w.y).d;
      } else {
        w.d -= 20 * dt; w.ph += 20 * dt * 0.25;
        var p = pathAt(w.pi, w.d), nx = -Math.sin(p.ang), ny = Math.cos(p.ang), tx = p.x + nx * w.off, ty = p.y + ny * w.off;
        w.ang = Math.atan2(ty - w.y, tx - w.x); w.x += (tx - w.x) * Math.min(1, dt * 5); w.y += (ty - w.y) * Math.min(1, dt * 5);
        if (w.d <= 0) w.gone = true;
      }
    },
    blood: function (x, y, n, sp) { for (var i = 0; i < n; i++) { var a = Math.random() * 6.283, v = E.rnd(15, sp || 70); this.parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: E.rnd(0.3, 0.7), sz: E.rnd(1.3, 2.8), c: Math.random() < 0.5 ? '#6e0000' : '#9c0f17', drop: 1 }); } },
    debris: function (x, y, n, col) { for (var i = 0; i < n; i++) { var a = Math.random() * 6.283, v = E.rnd(20, 120); this.parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: E.rnd(0.4, 0.8), sz: E.rnd(2, 4), c: col }); } },

    // ================= 絵 =================
    row: function (a) { var r = Math.round(Math.atan2(Math.cos(a), Math.sin(a)) / (Math.PI / 4)); return ((r % 8) + 8) % 8; },
    blit: function (c, name, col, r, dx, dy, d, v) {
      var m = CM * d / CELL, cv = cell(name, col, r <= 4 ? r : 8 - r, v); if (r <= 4) { c.drawImage(cv, dx - m, dy - m, d + m * 2, d + m * 2); return; }
      c.save(); c.translate(dx + d, dy); c.scale(-1, 1); c.drawImage(cv, -m, -m, d + m * 2, d + m * 2); c.restore();
    },
    spr: function (c, name, kind, x, y, ang, col, k, v) { var im = SPR[name]; if (!im || !im.complete || !im.naturalWidth) return; var sd = SD[kind], d = sd[0] * (k || 1) * SK; this.blit(c, name, col, this.row(ang), x - d / 2, y - d * sd[1], d, v); },
    icon: function (c, name, x, y, size, col, ang) { var im = SPR[name]; if (!im || !im.naturalWidth) return; this.blit(c, name, col || 0, this.row(ang === undefined ? Math.PI / 2 : ang), x - size / 2, y - size * 0.6, size); },
    // 影：足もとの濃い影と、右下へのびるうすい影
    shadow: function (c, x, y, rx) {
      rx *= SK; A.stamp(c, Z('cast', 64, 40, function (g) { g.rotate(0.42); g.scale(1, 0.36); g.fillStyle = grd(g, 0, 0, 28, [[0, 'rgba(14,20,44,.55)'], [0.6, 'rgba(14,20,44,.3)'], [1, 'rgba(14,20,44,0)']]); g.fillRect(-30, -40, 60, 80); }, 2), x + rx * 1.05, y + rx * 0.42, rx / 15); A.soft(c, x + 0.6, y + 0.4, rx * 0.95, rx * 0.46, 0.62);
    },
    frame: function (ph) { return Math.floor(((ph / 6.283 * 8) % 8 + 8) % 8); },

    // ---- 地面の材質を1ドットずつ塗る（草・土・アスファルト・縁石・歩道・コンクリ・砂利）。ノイズで自然なむらを出す ----
    // light：左上の光の色と右下の影の色。lamp：街灯がついている面
    _THEME: {
      town: { grass: [[92, 134, 54], [130, 164, 70], [172, 154, 96]], side: 'walk', walk: [214, 204, 184], lot: null, asph: [104, 106, 114], light: ['rgba(255,214,130,.24)', 'rgba(64,60,130,.2)'] },
      park: { grass: [[70, 134, 56], [112, 168, 66], [150, 164, 82]], side: 'gravel', walk: [206, 184, 140], lot: null, asph: [128, 122, 116], light: ['rgba(255,246,180,.2)', 'rgba(20,70,110,.16)'] },
      hosp: { grass: [[84, 128, 92], [108, 148, 104], [130, 146, 120]], side: 'walk', walk: [196, 206, 222], lot: [140, 152, 176], asph: [78, 86, 112], light: ['rgba(190,214,255,.12)', 'rgba(50,40,130,.2)'], lamp: true },
      mall: { grass: [[96, 130, 62], [126, 154, 72], [150, 146, 92]], side: 'walk', walk: [230, 208, 178], lot: [178, 156, 136], asph: [98, 94, 106], light: ['rgba(255,186,110,.26)', 'rgba(90,50,130,.2)'] },
      base: { grass: [[188, 162, 108], [212, 186, 128], [166, 146, 98]], side: 'gravel', walk: [206, 190, 156], lot: null, asph: [122, 118, 114], light: ['rgba(255,228,160,.18)', 'rgba(80,60,110,.18)'] }
    },
    paintBase: function (W, H, GK, th) {
      var cv = document.createElement('canvas'); cv.width = W; cv.height = H; var g = cv.getContext('2d');
      var img = g.createImageData(W, H), px = img.data, TH = this._THEME[th], i = 0, sd = 12345, mx = [0, 0, 0];
      // 道までの距離を粗い格子で先に計算しておく（速くするため）
      var CS = 2, cw = Math.ceil(VW / CS) + 2, ch = Math.ceil(VWH / CS) + 2, dg = new Float32Array(cw * ch);
      for (var gy = 0; gy < ch; gy++) for (var gx = 0; gx < cw; gx++) dg[gy * cw + gx] = roadDist(gx * CS, gy * CS);
      var rdAt = function (x, y) { var fx = x > 0 ? x / CS : 0, fy = y > 0 ? y / CS : 0, x0 = fx | 0, y0 = fy | 0; if (x0 > cw - 2) x0 = cw - 2; if (y0 > ch - 2) y0 = ch - 2; var ax = fx - x0, ay = fy - y0, q = y0 * cw + x0; return (dg[q] * (1 - ax) + dg[q + 1] * ax) * (1 - ay) + (dg[q + cw] * (1 - ax) + dg[q + cw + 1] * ax) * ay; };
      for (var py = 0; py < H; py++) {
        var y = py / GK, n0 = 0, n9 = fbm(50, y * 0.03 + 9);
        for (var pxx = 0; pxx < W; pxx++, i += 4) {
          sd = (sd * 1664525 + 1013904223) >>> 0; var x = pxx / GK, rd = rdAt(x, y), n = pxx & 1 ? n0 : (n0 = fbm(x * 0.06, y * 0.06)), n2 = vn(x * 0.9, y * 0.9), gr = sd / 4294967296, r, gg, b, k, o, face = 0;
          if (rd > 9 && rd < 23) { face = (rdAt(x + 1.4, y + 1.4) - rdAt(x - 1.4, y - 1.4)) / 2.8; face = face < -1 ? -1 : face > 1 ? 1 : face; } // ＋：右下側の縁、−：左上側の縁
          if (rd < 15.2) { // アスファルト：骨材の粒、タイヤの筋。左上の縁石の影が道に落ちる
            o = TH.asph; k = 0.9 + n * 0.2 + (gr - 0.5) * 0.17 + (n2 - 0.5) * 0.06; if (rd > 5 && rd < 9.5) k *= 0.94; if (face < 0 && rd > 11) k *= 1 + face * 0.42 * Math.min(1, (rd - 11) / 1.6); else if (rd > 14) k *= 0.86;
          } else if (rd < 17.8) { o = [226, 224, 216]; k = 0.95 + (gr - 0.5) * 0.07; if (rd < 16.1) k *= 0.82 + face * 0.2; else if (rd > 17.3) k *= 0.84; if ((x * 0.7 + y * 0.7) % 9 < 0.5) k *= 0.8; // 縁石
          } else if (rd < 26 && TH.side === 'walk') { // 歩道：1枚ずつ明るさがちがうタイル
            var tx = x / 7, ty = y / 7, fx = tx % 1, fy = ty % 1, id = NP[((tx | 0) * 37 + (ty | 0) * 101) & 511]; o = TH.walk; k = (fx < 0.07 || fy < 0.07) ? 0.74 : (0.92 + id * 0.12 + (fx < 0.16 || fy < 0.16 ? 0.07 : 0)); k *= 0.93 + n * 0.12 + (gr - 0.5) * 0.08; if (rd > 25.2) k *= 0.8; if (face > 0 && rd < 19) k *= 0.9;
          } else if (rd < 24 && TH.side === 'gravel') { o = TH.walk; k = 0.74 + gr * 0.36 + n2 * 0.12 + (gr > 0.93 ? 0.14 : 0); // 砂利道
          } else if (TH.lot) { // 広場：大きな石板の目地
            var lx = x % 30, ly = y % 34; o = TH.lot; k = 0.9 + n * 0.18 + (gr - 0.5) * 0.1; if (lx < 0.5 || ly < 0.5) k *= 0.82; else if (lx < 1 || ly < 1) k *= 1.07; if (rd < 27.6) k *= 0.84;
          } else { // 草地・砂地：3色をノイズで混ぜ、草の細かい筋
            var c0 = TH.grass[0], c1 = TH.grass[1], c2 = TH.grass[2], m1 = (n - 0.32) * 2.4, m2 = ((pxx & 3 ? n9 : (n9 = fbm(x * 0.03 + 50, y * 0.03 + 9))) - 0.56) * 3.4; m1 = m1 < 0 ? 0 : m1 > 1 ? 1 : m1; m2 = m2 < 0 ? 0 : m2 > 1 ? 1 : m2;
            o = mx; for (var q = 0; q < 3; q++) mx[q] = (c0[q] + (c1[q] - c0[q]) * m1) * (1 - m2) + c2[q] * m2; k = 1 + (vn(x * 3.2, y * 1.1) - 0.5) * 0.26 + (gr - 0.5) * 0.14; if (rd < 28) k *= rd > 24 ? 0.8 + (rd - 24) * 0.05 : 0.8;
          }
          r = o[0] * k; gg = o[1] * k; b = o[2] * k; px[i] = r; px[i + 1] = gg; px[i + 2] = b; px[i + 3] = 255;
        }
      }
      g.putImageData(img, 0, 0); return cv;
    },
    // 小物を描く道具
    P: {
      shade: function (g, x, y, rx, ry, a, rot) { g.save(); g.translate(x, y); g.rotate(rot === undefined ? 0.25 : rot); g.scale(1, ry / rx); g.fillStyle = grd(g, 0, 0, rx, [[0, 'rgba(14,22,48,' + a + ')'], [0.6, 'rgba(14,22,48,' + a * 0.6 + ')'], [1, 'rgba(14,22,48,0)']]); g.beginPath(); g.arc(0, 0, rx, 0, 6.283); g.fill(); g.restore(); },
      tree: function (g, x, y, r, hue) { // 木：葉のかたまりを重ね、左上を明るく、右下を暗く
        this.shade(g, x + r * 0.7, y + r * 0.6, r * 1.35, r * 0.95, 0.6);
        var cl = [], i, n = 13, base = hue || [78, 146, 58];
        for (i = 0; i < n; i++) { var a = i / n * 6.283 + srnd() * 0.4, d = i < 8 ? r * (0.5 + srnd() * 0.14) : srnd() * r * 0.35; cl.push([x + Math.cos(a) * d, y + Math.sin(a) * d, r * (0.36 + srnd() * 0.14)]); }
        g.fillStyle = A.css(A.mul(base, 0.42)); g.beginPath(); g.arc(x + r * 0.06, y + r * 0.08, r * 0.84, 0, 6.283); g.fill();
        cl.sort(function (p, q) { return (q[0] + q[1]) - (p[0] + p[1]); });
        cl.forEach(function (c) { var l = 1 - ((c[0] - x) + (c[1] - y)) / r * 0.24; g.fillStyle = grd(g, c[0] - c[2] * 0.35, c[1] - c[2] * 0.4, c[2] * 1.35, [[0, A.css(A.mix(A.mul(base, 1.25 * l), [255, 250, 170], 0.18))], [0.5, A.css(A.mul(base, l))], [1, A.css(A.mul(base, 0.5 * l))]]); g.beginPath(); g.arc(c[0], c[1], c[2], 0, 6.283); g.fill(); });
        for (i = 0; i < 40 + r * 7; i++) { var a2 = srnd() * 6.283, d2 = Math.sqrt(srnd()) * r * 0.95, lx = x + Math.cos(a2) * d2, ly = y + Math.sin(a2) * d2, lit = (lx - x) + (ly - y) < r * 0.1; g.fillStyle = lit ? 'rgba(226,246,140,' + (0.25 + srnd() * 0.35) + ')' : 'rgba(14,50,34,' + (0.2 + srnd() * 0.3) + ')'; g.beginPath(); g.ellipse(lx, ly, 0.6 + srnd() * 0.9, 0.5, srnd() * 3, 0, 6.283); g.fill(); }
      },
      bush: function (g, x, y, r, hue) { this.tree(g, x, y, r, hue || [96, 156, 66]); if (srnd() < 0.45) for (var i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#ffe9f0' : '#ff9fb8'; g.beginPath(); g.arc(x + (srnd() - 0.5) * r * 1.3, y + (srnd() - 0.6) * r * 1.2, 0.6, 0, 6.283); g.fill(); } },
      car: function (g, x, y, ang, col, wreck, kind) { // 車を真上から：ボディの光沢、ガラス、タイヤ、影
        var L = kind === 'van' ? 30 : 26, Wd = kind === 'van' ? 13 : 12, b = A.mix(A.hex(col), [255, 255, 255], 0.08), i, s2; if (!wreck) b = A.mul(b, 1.35).map(function (v) { return Math.min(248, v); });
        g.save(); g.translate(x, y); this.shade(g, 3.4, 3.4, L * 0.66, Wd * 0.85, 0.75, ang); g.rotate(ang); var lit = Math.cos(ang) - Math.sin(ang) >= 0 ? 1 : -1, S = function (k, m) { return A.css(m ? A.mix(b, [255, 255, 255], m) : A.mul(b, k)); };
        g.fillStyle = '#1a1c22'; [[-L * 0.32, -Wd / 2 - 0.8], [L * 0.28, -Wd / 2 - 0.8], [-L * 0.32, Wd / 2 - 1.4], [L * 0.28, Wd / 2 - 1.4]].forEach(function (p) { g.fillRect(p[0] - 2.6, p[1], 5.2, 2.2); });
        g.fillStyle = lnr(g, 0, -Wd / 2 * lit, 0, Wd / 2 * lit, [[0, S(0, 0.5)], [0.2, S(1.05)], [0.55, S(0.95)], [1, S(0.55)]]); rr(g, -L / 2, -Wd / 2, L, Wd, 3.6); g.fill(); g.strokeStyle = 'rgba(12,16,30,.7)'; g.lineWidth = 0.6; g.stroke();
        var glz = function (x0, w0) { g.fillStyle = lnr(g, x0, -Wd / 2, x0 + w0, Wd / 2, [[0, '#cfe9f7'], [0.35, '#4f7590'], [0.36, '#2b4356'], [1, '#54788f']]); rr(g, x0, -Wd / 2 + 1.4, w0, Wd - 2.8, 1.2); g.fill(); };
        if (kind === 'van') { g.fillStyle = lnr(g, 0, -Wd / 2 * lit, 0, Wd / 2 * lit, [[0, S(0, 0.38)], [1, S(0.82)]]); rr(g, -L * 0.42, -Wd / 2 + 1.4, L * 0.62, Wd - 2.8, 1.5); g.fill(); g.strokeStyle = 'rgba(12,16,30,.3)'; g.lineWidth = 0.4; for (i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-L * 0.34 + i * 4.4, -Wd / 2 + 2); g.lineTo(-L * 0.34 + i * 4.4, Wd / 2 - 2); g.stroke(); } glz(L * 0.22, L * 0.13); }
        else { glz(L * 0.08, L * 0.16); glz(-L * 0.37, L * 0.1); g.fillStyle = lnr(g, 0, -Wd / 2 * lit, 0, Wd / 2 * lit, [[0, S(0, 0.55)], [0.4, S(1.12)], [1, S(0.78)]]); rr(g, -L * 0.27, -Wd / 2 + 1.6, L * 0.35, Wd - 3.2, 1.6); g.fill(); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(-L * 0.23, -Wd / 2 * lit + 2.4 * lit, L * 0.26, 1 * lit); g.strokeStyle = 'rgba(12,16,30,.3)'; g.lineWidth = 0.4; g.strokeRect(L * 0.27, -Wd / 2 + 2.2, L * 0.17, Wd - 4.4); }
        g.fillStyle = '#fffbe0'; g.fillRect(L / 2 - 1.5, -Wd / 2 + 1.2, 1.5, 2.2); g.fillRect(L / 2 - 1.5, Wd / 2 - 3.4, 1.5, 2.2); g.fillStyle = '#e0332e'; g.fillRect(-L / 2, -Wd / 2 + 1.2, 1.2, 2.2); g.fillRect(-L / 2, Wd / 2 - 3.4, 1.2, 2.2);
        if (kind === 'amb') { g.fillStyle = '#e8322f'; g.fillRect(-L * 0.13, -1.2, 7, 2.4); g.fillRect(-L * 0.13 + 2.3, -3.5, 2.4, 7); g.fillRect(-L / 2 + 2, -Wd / 2 + 0.4, L - 4, 1.1); g.fillRect(-L / 2 + 2, Wd / 2 - 1.5, L - 4, 1.1); }
        if (kind === 'police') { g.fillStyle = '#23262e'; g.fillRect(-L * 0.08, -Wd / 2 + 1.6, L * 0.1, Wd - 3.2); g.fillStyle = '#ff4a45'; g.fillRect(-L * 0.06, -Wd / 2 + 2, 1.8, (Wd - 4) / 2); g.fillStyle = '#3f9bff'; g.fillRect(-L * 0.06, 0, 1.8, (Wd - 4) / 2); }
        if (wreck) { // 焼けこげ・割れたガラス
          g.fillStyle = grd(g, L * 0.2, 0, L * 0.42, [[0, 'rgba(24,18,20,.9)'], [0.6, 'rgba(40,28,24,.5)'], [1, 'rgba(40,28,24,0)']]); rr(g, -L / 2, -Wd / 2, L, Wd, 3.6); g.fill(); g.fillStyle = 'rgba(150,76,36,.7)'; for (s2 = 0; s2 < 6; s2++) { g.beginPath(); g.ellipse((srnd() - 0.5) * L * 0.8, (srnd() - 0.5) * Wd * 0.8, 0.8 + srnd() * 1.4, 0.6, srnd() * 3, 0, 6.283); g.fill(); }
          g.fillStyle = 'rgba(225,242,250,.85)'; for (s2 = 0; s2 < 9; s2++) g.fillRect((srnd() - 0.5) * L * 1.3, (srnd() - 0.5) * Wd * 1.8, 0.8, 0.8);
        }
        g.restore();
      },
      house: function (g, x, y, w, h, col, ruined) { // 家：寄せ棟の屋根と、手前の壁（窓・ドア）
        var x0 = x - w / 2, y0 = y - h / 2, rh = h * 0.74, wy = y0 + rh, b = A.hex(col), i, k, self = this; pol(g, [[x0 + 2, y0 + h], [x0 + w, y0 + 3], [x0 + w + 9, y0 + 11], [x0 + w + 9, y0 + h + 6], [x0 + 8, y0 + h + 6]], 'rgba(14,22,48,.36)'); this.shade(g, x + 3, y0 + h, w * 0.6, 5, 0.5, 0);
        g.fillStyle = lnr(g, x0, 0, x0 + w, 0, [[0, '#f3e6cb'], [1, '#c4b296']]); g.fillRect(x0 + 2, wy - 1, w - 4, h - rh + 1); g.fillStyle = 'rgba(60,40,40,.45)'; g.fillRect(x0 + 2, wy - 1, w - 4, 2.2); g.fillStyle = 'rgba(90,70,50,.18)'; for (i = 1; i < 4; i++) g.fillRect(x0 + 2, wy + i * 2, w - 4, 0.4);
        g.fillStyle = '#6b3b26'; g.fillRect(x - 2.4, y0 + h - 6.6, 4.8, 6.6); g.fillStyle = '#2b1712'; g.fillRect(x - 1.6, y0 + h - 5.8, 3.2, 5.8); [-0.33, 0.25].forEach(function (q, j) { var wx = x + w * q; g.fillStyle = '#fffaf0'; g.fillRect(wx - 0.5, wy + 1.8, 6, 4.4); g.fillStyle = ruined && j ? '#241b22' : '#6fa9c8'; g.fillRect(wx, wy + 2.3, 5, 3.4); if (ruined) { g.fillStyle = '#a2743f'; g.save(); g.translate(wx + 2.5, wy + 4); g.rotate(0.3); g.fillRect(-4, -0.7, 8, 1.4); g.rotate(-0.65); g.fillRect(-4, -0.7, 8, 1.4); g.restore(); } else { g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(wx, wy + 2.3, 1.6, 3.4); } });
        var r = rh * 0.5, ex = 1.6, L = x0 - ex, R = x0 + w + ex, T0 = y0 - 1, B = wy + 1, ra = [L + r, y0 + rh / 2 - 1], rb = [R - r, ra[1]];
        var face = function (p, kk) { g.save(); pol(g, p, A.css(A.mul(b, kk))); g.clip(); g.lineWidth = 0.45; for (var t = T0; t < B; t += 2.1) { g.strokeStyle = 'rgba(30,14,20,.32)'; g.beginPath(); g.moveTo(L, t); g.lineTo(R, t); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.2)'; g.beginPath(); g.moveTo(L, t + 0.5); g.lineTo(R, t + 0.5); g.stroke(); } g.strokeStyle = 'rgba(30,14,20,.16)'; for (t = L; t < R; t += 2.6) { g.beginPath(); g.moveTo(t, T0); g.lineTo(t, B); g.stroke(); } g.restore(); };
        face([[L, T0], [R, T0], rb, ra], 1.34); face([[L, T0], ra, [L, B]], 1.2); face([[R, T0], [R, B], rb], 0.66); face([[L, B], ra, rb, [R, B]], 0.96);
        g.strokeStyle = 'rgba(255,240,215,.75)'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(L, T0); g.lineTo(ra[0], ra[1]); g.lineTo(rb[0], rb[1]); g.moveTo(L, B); g.lineTo(ra[0], ra[1]); g.stroke(); g.strokeStyle = 'rgba(30,16,24,.65)'; g.lineWidth = 0.7; g.strokeRect(L, T0, R - L, B - T0); g.fillStyle = '#efe7d8'; g.fillRect(L, B - 0.4, R - L, 1);
        var cx = x0 + w * 0.7, cy = y0 + rh * 0.24; pol(g, [[cx + 4, cy], [cx + 9, cy + 4], [cx + 9, cy + 8], [cx, cy + 5.4]], 'rgba(14,22,48,.4)'); g.fillStyle = '#b06a50'; g.fillRect(cx, cy - 1.4, 4.4, 6); g.fillStyle = '#d99a7e'; g.fillRect(cx, cy - 1.4, 4.4, 1.6); g.fillStyle = '#3a2420'; g.fillRect(cx + 0.9, cy - 1, 2.6, 1);
        if (ruined) { var hx = x0 + w * (0.26 + srnd() * 0.24), hy = y0 + rh * 0.55; g.beginPath(); for (k = 0; k < 9; k++) { var a = k / 9 * 6.283, d = 3 + srnd() * 3; g[k ? 'lineTo' : 'moveTo'](hx + Math.cos(a) * d * 1.3, hy + Math.sin(a) * d); } g.closePath(); g.fillStyle = '#1b1220'; g.fill(); g.strokeStyle = 'rgba(255,225,180,.45)'; g.lineWidth = 0.7; g.stroke(); g.save(); g.clip(); g.strokeStyle = '#b98a52'; g.lineWidth = 1.1; for (k = 0; k < 4; k++) { g.beginPath(); g.moveTo(hx - 7, hy - 5 + k * 3.2); g.lineTo(hx + 7, hy - 3 + k * 3.2); g.stroke(); } g.restore(); }
      },
      grave: function (g, x, y) { // 墓穴：盛り土の輪、奥が暗い穴、明るい墓石
        var i, rs0 = []; for (i = 0; i < 26; i++) rs0.push([0.2 + srnd() * 2.6, 9 + srnd() * 5, srnd(), 0.6 + srnd() * 1.4]);
        this.shade(g, x + 3, y + 4, 17, 9, 0.42, 0.1);
        g.fillStyle = grd(g, x - 4, y - 3, 18, [[0, '#c08a56'], [0.6, '#97683c'], [1, '#6d4828']]); g.beginPath(); for (i = 0; i < 18; i++) { var a = i / 18 * 6.283, q = 1 + 0.1 * Math.sin(i * 2.4 + x) + 0.06 * Math.sin(i * 5.1 + y); g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * 14.4 * q, y + 1.4 + Math.sin(a) * 9.4 * q); } g.closePath(); g.fill();
        rs0.forEach(function (p) { var px = x + Math.cos(p[0]) * p[1] * 1.15, py = y + 1.6 + Math.sin(p[0]) * p[1] * 0.74; g.fillStyle = '#5d3c22'; g.beginPath(); g.arc(px + 0.4, py + 0.5, p[3], 0, 6.283); g.fill(); g.fillStyle = p[2] < 0.5 ? '#c4935f' : '#a5764a'; g.beginPath(); g.arc(px, py, p[3] * 0.86, 0, 6.283); g.fill(); });
        g.fillStyle = '#3a2415'; g.beginPath(); g.ellipse(x, y + 0.6, 10.4, 6.2, 0, 0, 6.283); g.fill(); g.fillStyle = lnr(g, 0, y - 5, 0, y + 7, [[0, '#120a0c'], [0.6, '#2a1712'], [1, '#6e4526']]); g.beginPath(); g.ellipse(x, y + 1.2, 9.4, 5.2, 0, 0, 6.283); g.fill(); g.strokeStyle = 'rgba(255,214,160,.55)'; g.lineWidth = 0.7; g.beginPath(); g.ellipse(x, y + 0.8, 10.6, 6.4, 0, 0.5, 2.7); g.stroke();
        pol(g, [[x + 4, y - 6], [x + 4, y - 14], [x + 11, y - 9], [x + 11, y - 4]], 'rgba(14,22,48,.3)');
        var st = function (dx, c0, c1) { g.fillStyle = lnr(g, x - 4, 0, x + 5, 0, [[0, c0], [1, c1]]); g.beginPath(); g.moveTo(x - 4.2 + dx, y - 5.4); g.lineTo(x - 4.2 + dx, y - 13); g.quadraticCurveTo(x + dx, y - 19, x + 4.2 + dx, y - 13); g.lineTo(x + 4.2 + dx, y - 5.4); g.closePath(); g.fill(); }; st(1.1, '#5d6170', '#474b5a'); st(0, '#f0ede4', '#a9a8a4'); g.strokeStyle = 'rgba(24,28,44,.6)'; g.lineWidth = 0.5; g.stroke();
        g.fillStyle = '#6a6b74'; g.fillRect(x - 0.6, y - 14.6, 1.2, 5.4); g.fillRect(x - 2.1, y - 13.2, 4.2, 1.2); g.fillStyle = '#7f807f'; g.fillRect(x - 5, y - 6.4, 10.2, 1.8); g.fillStyle = '#d9d6cc'; g.fillRect(x - 5, y - 6.4, 10.2, 0.6); g.fillStyle = 'rgba(96,140,60,.75)'; g.beginPath(); g.ellipse(x - 3, y - 6.8, 1.8, 0.9, 0, 0, 6.283); g.ellipse(x + 3.4, y - 7, 1, 0.8, 0, 0, 6.283); g.fill();
      },
      tomb: function (g, x, y) { this.shade(g, x + 4, y + 1, 6, 3, 0.5); g.fillStyle = lnr(g, x - 3, 0, x + 3, 0, [[0, '#dcdad2'], [1, '#93938f']]); g.beginPath(); g.moveTo(x - 3, y); g.lineTo(x - 3, y - 6); g.quadraticCurveTo(x, y - 9.4, x + 3, y - 6); g.lineTo(x + 3, y); g.closePath(); g.fill(); g.strokeStyle = 'rgba(24,28,44,.5)'; g.lineWidth = 0.4; g.stroke(); g.fillStyle = '#7d7e80'; g.fillRect(x - 1.6, y - 5, 3.2, 0.6); g.fillRect(x - 1.2, y - 3.6, 2.4, 0.6); g.fillStyle = 'rgba(96,140,60,.7)'; g.fillRect(x - 3, y - 1, 6, 1.2); },
      sandbags: function (g, x, y, w, ang) { g.save(); g.translate(x, y); g.rotate(ang || 0); this.shade(g, 3, 4, w * 0.62, 6, 0.6, 0); for (var r2 = 0; r2 < 2; r2++) for (var sx = -w / 2 + (r2 ? 3 : 0); sx < w / 2 - 2; sx += 6) { g.fillStyle = lnr(g, 0, -3 - r2 * 3, 0, 2.6 - r2 * 3, [[0, '#f0dba6'], [0.6, '#c9ac74'], [1, '#8a7148']]); g.beginPath(); g.ellipse(sx + 3, -r2 * 3.2, 3.5, 2.5, 0, 0, 6.283); g.fill(); g.strokeStyle = 'rgba(40,28,20,.5)'; g.lineWidth = 0.4; g.stroke(); g.beginPath(); g.moveTo(sx + 1, -r2 * 3.2 + 0.4); g.lineTo(sx + 5, -r2 * 3.2 + 0.4); g.stroke(); } g.restore(); },
      barrel: function (g, x, y, col) { // ドラム缶：横の面と、ふちのある上の面
        this.shade(g, x + 4, y + 3.6, 7, 3.2, 0.6); g.fillStyle = lnr(g, x - 3.6, 0, x + 3.6, 0, [[0, shadeC(col, 1.1)], [0.3, shadeC(col, 1.9)], [1, shadeC(col, 0.55)]]); g.fillRect(x - 3.6, y - 3.4, 7.2, 6.6); g.beginPath(); g.ellipse(x, y + 3.2, 3.6, 1.8, 0, 0, 6.283); g.fill(); g.fillStyle = 'rgba(255,214,70,.95)'; g.fillRect(x - 3.6, y - 0.6, 7.2, 1.7); g.strokeStyle = 'rgba(12,16,30,.55)'; g.lineWidth = 0.4; g.strokeRect(x - 3.6, y - 3.4, 7.2, 7); g.fillStyle = shadeC(col, 1.5); g.beginPath(); g.ellipse(x, y - 3.4, 3.7, 2.1, 0, 0, 6.283); g.fill(); g.stroke(); g.fillStyle = shadeC(col, 0.85); g.beginPath(); g.ellipse(x + 0.2, y - 3.2, 2.7, 1.4, 0, 0, 6.283); g.fill(); },
      crate: function (g, x, y, s) { this.shade(g, x + 3.4, y + 3.4, s * 0.95, s * 0.75, 0.6); var a = x - s / 2, b = y - s / 2, i; g.fillStyle = '#8a5f33'; g.fillRect(a, b + s * 0.9, s, s * 0.32); g.fillStyle = lnr(g, a, b, a + s, b + s, [[0, '#edc48a'], [1, '#b9874e']]); g.fillRect(a, b, s, s); g.strokeStyle = 'rgba(74,44,18,.55)'; g.lineWidth = 0.4; for (i = 1; i < 4; i++) { g.beginPath(); g.moveTo(a, b + s * i / 4); g.lineTo(a + s, b + s * i / 4); g.stroke(); } g.strokeStyle = '#94663a'; g.lineWidth = 1; g.strokeRect(a + 0.5, b + 0.5, s - 1, s - 1); g.beginPath(); g.moveTo(a + 0.6, b + s - 0.6); g.lineTo(a + s - 0.6, b + 0.6); g.stroke(); g.strokeStyle = 'rgba(40,24,14,.6)'; g.lineWidth = 0.4; g.strokeRect(a, b, s, s); },
      tent: function (g, x, y, w, h) { var x0 = x - w / 2, y0 = y - h / 2, i; pol(g, [[x0, y0 + h], [x0 + w, y0 + 3], [x0 + w + 7, y0 + 9], [x0 + w + 7, y0 + h + 6], [x0 + 7, y0 + h + 6]], 'rgba(14,22,48,.36)'); g.fillStyle = lnr(g, 0, y0, 0, y, [[0, '#8fa35f'], [1, '#b4c47e']]); g.fillRect(x0, y0, w, h / 2); g.fillStyle = lnr(g, 0, y, 0, y0 + h, [[0, '#7d9150'], [1, '#5b6d38']]); g.fillRect(x0, y, w, h / 2); g.strokeStyle = 'rgba(30,40,20,.35)'; g.lineWidth = 0.6; for (i = 1; i < 4; i++) { g.beginPath(); g.moveTo(x0 + w * i / 4, y0); g.lineTo(x0 + w * i / 4, y0 + h); g.stroke(); } g.strokeStyle = 'rgba(255,255,230,.7)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(x0, y); g.lineTo(x0 + w, y); g.stroke(); g.fillStyle = '#23301c'; pol(g, [[x0 + w / 2 - 4, y0 + h], [x0 + w / 2, y0 + h - 6], [x0 + w / 2 + 4, y0 + h]], '#23301c'); g.strokeStyle = 'rgba(30,36,24,.7)'; g.lineWidth = 0.6; g.strokeRect(x0, y0, w, h); g.fillStyle = '#f4f1e4'; g.beginPath(); g.arc(x0 + 6, y0 + 5, 3, 0, 6.283); g.fill(); g.fillStyle = '#d8332e'; g.fillRect(x0 + 5.4, y0 + 3, 1.2, 4); g.fillRect(x0 + 4, y0 + 4.4, 4, 1.2); },
      lamp: function (g, x, y, on) { this.shade(g, x + 6, y + 4, 9, 1.6, 0.45, 0.6); g.strokeStyle = '#3b4250'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 6, y - 4); g.stroke(); g.strokeStyle = '#a9b3c2'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(x - 0.4, y - 0.6); g.lineTo(x - 6.2, y - 4.5); g.stroke(); g.fillStyle = '#4c5566'; g.beginPath(); g.arc(x, y, 2, 0, 6.283); g.fill(); g.fillStyle = '#aab4c4'; g.beginPath(); g.arc(x - 0.5, y - 0.5, 1, 0, 6.283); g.fill(); if (on) { A.glow(g, x - 6.5, y - 4, 46, '#ffd98a', 0.62); A.glow(g, x - 6.5, y - 4, 12, '#fff3cc', 1); } g.fillStyle = '#fff6d2'; g.beginPath(); g.ellipse(x - 6.5, y - 4.3, 2, 1.3, 0.5, 0, 6.283); g.fill(); g.strokeStyle = 'rgba(30,36,50,.7)'; g.lineWidth = 0.4; g.stroke(); },
      pond: function (g, x, y, rx, ry) { var i, a; g.fillStyle = '#c9b184'; g.beginPath(); g.ellipse(x, y, rx + 3.4, ry + 3.2, 0, 0, 6.283); g.fill(); for (i = 0; i < 26; i++) { a = i / 26 * 6.283; g.fillStyle = ['#e4e0d4', '#bdb8ac', '#a29d92'][i % 3]; g.beginPath(); g.ellipse(x + Math.cos(a) * (rx + 2.2), y + Math.sin(a) * (ry + 2), 2, 1.5, a, 0, 6.283); g.fill(); g.strokeStyle = 'rgba(40,40,50,.35)'; g.lineWidth = 0.3; g.stroke(); } g.fillStyle = lnr(g, x - rx, y - ry, x + rx, y + ry, [[0, '#9be0ee'], [0.4, '#3fa3c8'], [1, '#1f638f']]); g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 6.283); g.fill(); g.strokeStyle = 'rgba(10,50,80,.5)'; g.lineWidth = 1.2; g.beginPath(); g.ellipse(x, y + 0.6, rx, ry, 0, 3.3, 6.1); g.stroke(); g.strokeStyle = 'rgba(240,252,255,.65)'; g.lineWidth = 0.7; for (i = 0; i < 6; i++) { g.beginPath(); g.ellipse(x + (srnd() - 0.5) * rx * 1.1, y + (srnd() - 0.5) * ry * 1.1, 3 + srnd() * 4, 1, 0, 3.4, 6); g.stroke(); } for (i = 0; i < 4; i++) { a = srnd() * 6.283; var px = x + Math.cos(a) * rx * 0.62, py = y + Math.sin(a) * ry * 0.6; g.fillStyle = '#5fae52'; g.beginPath(); g.ellipse(px, py, 2.6, 1.7, 0, 0.4, 5.9); g.lineTo(px, py); g.fill(); if (i % 2) { g.fillStyle = '#ffc4de'; g.beginPath(); g.arc(px, py - 0.4, 0.9, 0, 6.283); g.fill(); } } },
      bench: function (g, x, y, ang) { g.save(); g.translate(x, y); g.rotate(ang); this.shade(g, 2, 2.6, 9.4, 4, 0.55, 0); g.fillStyle = '#3a3f4a'; g.fillRect(-6.4, -3.4, 1.4, 7); g.fillRect(5, -3.4, 1.4, 7); for (var i = 0; i < 3; i++) { g.fillStyle = '#e0a263'; g.fillRect(-8, -2.9 + i * 2, 16, 1.6); g.fillStyle = 'rgba(255,240,200,.5)'; g.fillRect(-8, -2.9 + i * 2, 16, 0.5); } g.restore(); },
      wire: function (g, x1, y1, x2, y2) { this.shade(g, (x1 + x2) / 2 + 1, y1 + 3, 13, 3, 0.4, 0); var n = Math.hypot(x2 - x1, y2 - y1) / 2.2; [['rgba(40,44,56,.9)', 0], ['rgba(225,232,240,.8)', -0.35]].forEach(function (q) { g.strokeStyle = q[0]; g.lineWidth = 0.45; for (var i = 0; i < n; i++) { var k = i / n; g.beginPath(); g.ellipse(x1 + (x2 - x1) * k + q[1], y1 + (y2 - y1) * k + q[1], 1.9, 1.7, 0, 0, 6.283); g.stroke(); } }); g.fillStyle = '#7a5b3a'; g.fillRect(x1 - 0.8, y1 - 3.4, 1.6, 5.4); g.fillRect(x2 - 0.8, y2 - 3.4, 1.6, 5.4); },
      trash: function (g, x, y) { for (var i = 0; i < 4; i++) { g.save(); g.translate(x + (srnd() - 0.5) * 8, y + (srnd() - 0.5) * 6); g.rotate(srnd() * 3); g.fillStyle = 'rgba(14,22,48,.35)'; g.fillRect(-1.2, -0.6, 3.2, 2.2); g.fillStyle = ['#f6f4ec', '#d9604f', '#5f8fc4', '#e2c98c'][i]; g.fillRect(-1.6, -1, 3.2, 2); g.restore(); } }
    },
    // ステージごとの景色（小物の置き場所）。墓穴・道とかぶらない所に置く
    buildProps: function (th) {
      var s = this, P = [], tries = 0;
      var free = function (x, y, r) { if (x < 4 || x > VW - 4 || y < 40 || y > VWH + 8) return false; if (roadDist(x, y) < 18 + r) return false; for (var i = 0; i < s.spots.length; i++) if (Math.hypot(s.spots[i].x - x, s.spots[i].y - y) < 14 + r) return false; for (i = 0; i < P.length; i++) if (Math.hypot(P[i].x - x, P[i].y - y) < (P[i].r + r) * 0.9) return false; return true; };
      var add = function (k, r, n, opt) { for (var i = 0; i < n * 30 && n > 0; i++) { var x = srnd() * VW, y = 40 + srnd() * (VWH - 30); if (free(x, y, r)) { var o = { k: k, x: x, y: y, r: r }; for (var q in opt) o[q] = opt[q]; P.push(o); n--; } } };
      var CC = ['#7d2c2c', '#2f4f73', '#5f6266', '#c3c6c9', '#24262a', '#6e6a3c', '#3c5e46'];
      if (th === 'town') { add('house', 26, 5, {}); add('car', 14, 4, {}); add('tree', 9, 6, {}); add('bush', 5, 10, {}); add('lamp', 4, 4, {}); add('trash', 4, 6, {}); }
      else if (th === 'park') { add('pond', 26, 1, {}); add('tree', 11, 12, {}); add('bush', 5, 12, {}); add('bench', 7, 4, {}); add('tomb', 4, 10, {}); add('lamp', 4, 3, {}); }
      else if (th === 'hosp') { add('car', 14, 5, { amb: true }); add('car', 14, 4, {}); add('bush', 5, 10, {}); add('tree', 8, 4, {}); add('barrel', 4, 4, {}); add('trash', 4, 6, {}); add('lamp', 4, 4, {}); }
      else if (th === 'mall') { add('car', 14, 12, {}); add('bush', 5, 6, {}); add('lamp', 4, 6, {}); add('trash', 4, 8, {}); add('crate', 5, 3, {}); }
      else { add('tent', 18, 4, {}); add('sandbags', 12, 6, {}); add('crate', 5, 8, {}); add('barrel', 4, 8, {}); add('car', 14, 2, { mil: true }); add('wire', 10, 4, {}); add('bush', 5, 5, {}); }
      P.forEach(function (o) { o.col = CC[Math.floor(srnd() * CC.length)]; o.ang = srnd() < 0.5 ? 0 : Math.PI / 2; if (srnd() < 0.3) o.ang += (srnd() - 0.5) * 0.6; o.wreck = srnd() < 0.35; if (o.k === 'car' && o.wreck && srnd() < 0.5) o.burning = true; });
      return P;
    },
    paintGround: function (g, GK) {
      var s = this, th = s.st.theme, TH = s._THEME[th], R = srnd, i, x, y, Pd = this.P, q2 = A.rng(E.stage * 31 + 7);
      g.drawImage(s.paintBase(Math.ceil(VW * GK), Math.ceil(VWH * GK), GK, th), 0, 0, VW, VWH);
      // 道の白線・センターライン（かすれ）、マンホール、ひび、油じみ
      PATHS.forEach(function (P) {
        if (th !== 'base') { g.save(); g.lineWidth = 1.5; g.setLineDash([6, 6]); [['rgba(20,24,40,.25)', 0.5], ['rgba(255,214,84,.92)', 0]].forEach(function (q) { g.strokeStyle = q[0]; g.beginPath(); P.pts.forEach(function (p, i) { g[i ? 'lineTo' : 'moveTo'](p[0] + q[1], p[1] + q[1]); }); g.stroke(); }); g.restore(); }
        g.save(); g.strokeStyle = 'rgba(250,250,244,.62)'; g.lineWidth = 0.8; [-13, 13].forEach(function (o) { P.segs.forEach(function (sg, i) { var nx = -Math.sin(sg.ang) * o, ny = Math.cos(sg.ang) * o, ux = Math.cos(sg.ang), uy = Math.sin(sg.ang), a0 = i ? 14 : 0, a1 = i < P.segs.length - 1 ? 14 : 0; if (sg.len < a0 + a1 + 4) return; g.beginPath(); g.moveTo(sg.x1 + nx + ux * a0, sg.y1 + ny + uy * a0); g.lineTo(sg.x2 + nx - ux * a1, sg.y2 + ny - uy * a1); g.stroke(); }); }); g.restore();
      });
      for (i = 0; i < 26; i++) { var pi = Math.floor(R() * PATHS.length), p = pathAt(pi, R() * PATHS[pi].total); x = p.x + (R() - 0.5) * 22; y = p.y + (R() - 0.5) * 22; if (roadDist(x, y) > 14) continue; // この並びの乱数の数は、あとの小物の位置を変えないため動かさない
        if (i % 5 === 0) { var rx = 4 + R() * 6, ry = 3 + R() * 3; Pd.shade(g, x, y, rx * 1.2, ry * 1.1, 0.3, R() * 3); }
        else if (i % 7 === 1) { g.fillStyle = 'rgba(14,22,48,.45)'; g.beginPath(); g.arc(x + 0.5, y + 0.6, 4.4, 0, 6.283); g.fill(); g.fillStyle = grd(g, x - 1.4, y - 1.4, 5.6, [[0, '#a4a9b3'], [1, '#565b68']]); g.beginPath(); g.arc(x, y, 4, 0, 6.283); g.fill(); g.strokeStyle = 'rgba(20,24,36,.7)'; g.lineWidth = 0.4; for (var k = -3; k <= 3; k += 1.5) { g.beginPath(); g.moveTo(x - Math.sqrt(13 - k * k), y + k); g.lineTo(x + Math.sqrt(13 - k * k), y + k); g.stroke(); } }
        else { var cr = [[x, y]]; for (var q = 0; q < 6; q++) { x += (R() - 0.5) * 7; y += (R() - 0.5) * 7; cr.push([x, y]); } [['rgba(255,255,255,.2)', 0.5], ['rgba(24,28,42,.55)', 0]].forEach(function (z) { g.strokeStyle = z[0]; g.lineWidth = 0.5; g.beginPath(); cr.forEach(function (v, j) { g[j ? 'lineTo' : 'moveTo'](v[0] + z[1], v[1] + z[1]); }); g.stroke(); }); } }
      if (TH.lot) { // 駐車場の白線
        g.strokeStyle = 'rgba(255,255,250,.72)'; g.lineWidth = 1;
        for (y = 50; y < VWH; y += 34) for (x = 8; x < VW; x += 13) { if (roadDist(x, y) < 28 || roadDist(x, y + 14) < 28) continue; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 14); g.stroke(); }
      } else { // 草の束・小石・小さな花
        for (i = 0; i < 620; i++) { x = q2() * VW; y = 34 + q2() * (VWH - 34); var t = q2(); if (roadDist(x, y) < (TH.side === 'walk' ? 28 : 26)) continue;
          if (t < 0.84) { var l = th === 'base' ? 2 + q2() * 1.6 : 2.4 + q2() * 2.6; if (th === 'base' && t > 0.3) continue; g.lineWidth = 0.55; for (var bl = -1; bl < 2; bl++) { g.strokeStyle = bl < 0 ? 'rgba(20,60,34,.45)' : th === 'base' ? 'rgba(160,140,70,.85)' : 'rgba(' + (176 + bl * 24) + ',214,104,.75)'; g.beginPath(); g.moveTo(x + bl * 0.6, y); g.quadraticCurveTo(x + bl * 0.8, y - l * 0.6, x + bl * 1.7, y - l); g.stroke(); } }
          else if (t < 0.93) { g.fillStyle = 'rgba(14,22,48,.3)'; g.beginPath(); g.ellipse(x + 0.6, y + 0.5, 1.6, 1, 0, 0, 6.283); g.fill(); g.fillStyle = '#cfc9bb'; g.beginPath(); g.ellipse(x, y, 1.4, 1, 0, 0, 6.283); g.fill(); }
          else if (th !== 'base') { g.fillStyle = t < 0.965 ? '#fff7d8' : '#ffd24d'; for (bl = 0; bl < 3; bl++) { g.beginPath(); g.arc(x + q2() * 4, y + q2() * 3, 0.7, 0, 6.283); g.fill(); } } }
      }
      // 墓穴
      s.spots.forEach(function (o) { if (!o.road) Pd.grave(g, o.x, o.y); });
      // 小物（奥から順に）
      s.props = s.buildProps(th);
      var tint = th === 'base' ? [128, 142, 74] : th === 'hosp' ? [74, 134, 92] : null;
      s.props.slice().sort(function (a, b) { return a.y - b.y; }).forEach(function (o) {
        if (o.k === 'house') Pd.house(g, o.x, o.y, 36 + R() * 10, 28 + R() * 8, ['#c05a40', '#5b82a8', '#c98a48', '#6f9a62'][Math.floor(R() * 4)], R() < 0.4);
        else if (o.k === 'car') Pd.car(g, o.x, o.y, o.ang, o.mil ? '#6f8350' : o.amb ? '#eceef0' : o.col, o.wreck, o.amb ? 'amb' : o.mil ? 'van' : R() < 0.15 ? 'police' : R() < 0.2 ? 'van' : 'car');
        else if (o.k === 'tree') Pd.tree(g, o.x, o.y, o.r, tint);
        else if (o.k === 'bush') Pd.bush(g, o.x, o.y, o.r, tint);
        else if (o.k === 'lamp') Pd.lamp(g, o.x, o.y, TH.lamp);
        else if (o.k === 'trash') Pd.trash(g, o.x, o.y);
        else if (o.k === 'pond') Pd.pond(g, o.x, o.y, 24, 15);
        else if (o.k === 'bench') Pd.bench(g, o.x, o.y, o.ang);
        else if (o.k === 'tomb') Pd.tomb(g, o.x, o.y);
        else if (o.k === 'barrel') Pd.barrel(g, o.x, o.y, R() < 0.5 ? '#3f7a4c' : '#a24a26');
        else if (o.k === 'crate') Pd.crate(g, o.x, o.y, 7 + R() * 3);
        else if (o.k === 'tent') Pd.tent(g, o.x, o.y, 30, 20);
        else if (o.k === 'sandbags') Pd.sandbags(g, o.x, o.y, 18 + R() * 8, o.ang);
        else if (o.k === 'wire') Pd.wire(g, o.x - 10, o.y, o.x + 10, o.y + (R() - 0.5) * 6);
      });
      s.paintNest(g, th);
      // 光：左上から差す光と、右下の青みの影
      g.fillStyle = lnr(g, 0, 0, VW, VWH, [[0, TH.light[0]], [0.45, 'rgba(255,255,255,0)'], [1, TH.light[1]]]); g.fillRect(0, 0, VW, VWH);
      if (!TH.lamp) for (i = 0; i < 3; i++) { pol(g, [[-20, 60 + i * 120], [-20, 96 + i * 120], [VW + 20, 330 + i * 120], [VW + 20, 280 + i * 120]]); g.fillStyle = 'rgba(255,236,176,.055)'; g.fill(); }
    },
    // 上の「巣」：ステージごとの建物。屋根・壁・ふさいだ窓と、緑に光る入口
    paintNest: function (g, th) {
      var q = A.rng(E.stage * 77 + 3), H = 32, W = 15, x, i, end = PATHS[0].pts[PATHS[0].pts.length - 1][0];
      var D = { town: ['#a8553c', '#d9a274', 'brick'], park: ['#7d8c86', '#b9b9a6', 'concrete'], hosp: ['#8fa3bd', '#e6ebf2', 'plaster'], mall: ['#5f7f9c', '#cfb496', 'concrete'], base: ['#8a8358', '#c2b488', 'concrete'] }[th];
      // 屋根（上）と壁（下）
      g.save(); g.translate(0, -14); g.scale(0.5, 0.5); A.fill(g, D[2], D[1], 0, 28, VW * 2, 66); g.restore(); g.fillStyle = lnr(g, 0, W, 0, H, [[0, 'rgba(20,20,50,.42)'], [0.35, 'rgba(20,20,50,.08)'], [1, 'rgba(20,20,50,.22)']]); g.fillRect(0, W, VW, H - W);
      g.fillStyle = lnr(g, 0, -4, 0, W, [[0, shadeC(D[0], 0.8)], [1, shadeC(D[0], 1.25)]]); g.fillRect(0, -10, VW, W + 10); g.lineWidth = 0.6; for (i = 0; i < 4; i++) { g.strokeStyle = 'rgba(20,16,36,.28)'; g.beginPath(); g.moveTo(0, 1 + i * 4); g.lineTo(VW, 1 + i * 4); g.stroke(); } for (x = 0; x < VW; x += 7) { g.beginPath(); g.moveTo(x + (x % 2) * 3, 0); g.lineTo(x + (x % 2) * 3, W); g.stroke(); }
      g.fillStyle = '#efe8d8'; g.fillRect(0, W - 1.6, VW, 1.6); g.fillStyle = 'rgba(20,20,50,.5)'; g.fillRect(0, W, VW, 1.2);
      // 窓：板でふさぎ、すき間から緑の光
      for (x = 9; x < VW - 12; x += 21) { if (Math.abs(x + 6 - end) < 29) continue; var lit = q() < 0.6; g.fillStyle = shadeC(D[1], 1.18); g.fillRect(x - 1, W + 3, 14, 11); g.fillStyle = lit ? '#a7e04c' : '#27303f'; g.fillRect(x, W + 4, 12, 9); g.fillStyle = 'rgba(16,30,30,.35)'; g.fillRect(x, W + 4, 12, 2); if (q() < 0.8) { [[0.22, 6], [-0.2, 10]].forEach(function (b) { g.save(); g.translate(x + 6, W + b[1]); g.rotate(b[0]); g.fillStyle = 'rgba(20,16,30,.5)'; g.fillRect(-8, -0.6, 16, 2.4); g.fillStyle = '#b98650'; g.fillRect(-8, -1.2, 16, 2.4); g.fillStyle = 'rgba(255,236,196,.5)'; g.fillRect(-8, -1.2, 16, 0.6); g.restore(); }); } if (lit) A.glow(g, x + 6, W + 8, 13, '#b8f05a', 0.4); }
      if (th === 'hosp') [38, VW - 38].forEach(function (cx) { g.fillStyle = '#fff'; g.beginPath(); g.arc(cx, 23, 7.4, 0, 6.283); g.fill(); g.strokeStyle = 'rgba(30,40,70,.5)'; g.lineWidth = 0.6; g.stroke(); g.fillStyle = '#e02f33'; g.fillRect(cx - 1.6, 17.8, 3.2, 10.4); g.fillRect(cx - 5.2, 21.4, 10.4, 3.2); });
      if (th === 'base') for (x = 0; x < VW; x += 8) pol(g, [[x, H - 4], [x + 4, H - 4], [x + 8, H], [x + 4, H]], x % 16 ? '#2b2c30' : '#f2c230');
      if (th === 'mall') for (x = 0; x < VW; x += 10) { g.fillStyle = (x / 10) % 2 ? '#f7f1e4' : '#d9483e'; g.fillRect(x, W, 10, 3); }
      g.fillStyle = lnr(g, 0, H, 0, H + 11, [[0, 'rgba(14,18,44,.5)'], [1, 'rgba(14,18,44,0)']]); g.fillRect(0, H, VW, 11);
      // 入口（それぞれの道の終わり）
      var ends = {}; PATHS.forEach(function (P) { var e = P.pts[P.pts.length - 1]; ends[e[0]] = e; });
      Object.keys(ends).forEach(function (k) {
        var ex = ends[k][0], j; g.fillStyle = shadeC(D[1], 1.2); g.fillRect(ex - 18.6, W - 4, 37.2, H - W + 4); g.strokeStyle = 'rgba(20,20,46,.55)'; g.lineWidth = 0.7; g.strokeRect(ex - 18.6, W - 4, 37.2, H - W + 4); for (j = 0; j < 4; j++) { g.fillStyle = 'rgba(20,20,46,.2)'; g.fillRect(ex - 18.6, W + j * 5, 3.6, 0.7); g.fillRect(ex + 15, W + j * 5, 3.6, 0.7); }
        g.beginPath(); g.moveTo(ex - 15, H + 1); g.lineTo(ex - 15, W + 5); g.quadraticCurveTo(ex, W - 6, ex + 15, W + 5); g.lineTo(ex + 15, H + 1); g.closePath(); g.save(); g.clip(); g.fillStyle = lnr(g, 0, W - 4, 0, H, [[0, '#0b1210'], [0.6, '#1c3a1c'], [1, '#5f9a2e']]); g.fillRect(ex - 16, W - 6, 32, H - W + 8); A.glow(g, ex, H, 21, '#a8ee4a', 0.8); g.restore();
        [[-7, 21], [6, 20], [0, 24.6]].forEach(function (e, n) { g.fillStyle = '#0a120c'; g.beginPath(); g.arc(ex + e[0], e[1] + 1, 3.4, 0, 6.283); g.fill(); g.fillRect(ex + e[0] - 4, e[1] + 4, 8, 8); g.fillStyle = n % 2 ? '#ffe45c' : '#ff5a48'; g.beginPath(); g.arc(ex + e[0] - 1.2, e[1] + 0.6, 0.75, 0, 6.283); g.arc(ex + e[0] + 1.2, e[1] + 0.6, 0.75, 0, 6.283); g.fill(); }); // 奥にひそむゾンビの目
        g.strokeStyle = 'rgba(214,255,150,.7)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(ex - 15, H); g.lineTo(ex - 15, W + 5); g.quadraticCurveTo(ex, W - 6, ex + 15, W + 5); g.lineTo(ex + 15, H); g.stroke();
        [-17, 17].forEach(function (dx) { var sx = ex + dx, sy = H + 2; g.fillStyle = 'rgba(14,22,48,.4)'; g.beginPath(); g.ellipse(sx + 1.4, sy + 1.8, 4, 1.8, 0, 0, 6.283); g.fill(); g.fillStyle = grd(g, sx - 1, sy - 2, 5, [[0, '#fffdf0'], [1, '#b8ad92']]); g.beginPath(); g.arc(sx, sy - 1.4, 3, 0, 6.283); g.fill(); g.fillRect(sx - 1.7, sy, 3.4, 2); g.fillStyle = '#2a1c20'; g.beginPath(); g.arc(sx - 1.1, sy - 1.2, 0.8, 0, 6.283); g.arc(sx + 1.1, sy - 1.2, 0.8, 0, 6.283); g.fill(); g.fillRect(sx - 0.3, sy + 0.1, 0.6, 1.2); }); // どくろ
      });
      // 血のあと
      for (i = 0; i < 14; i++) { g.fillStyle = 'rgba(158,16,22,' + (0.4 + q() * 0.4) + ')'; var bx = q() * VW, by = W + 3 + q() * 14; g.beginPath(); g.ellipse(bx, by, 0.8 + q() * 2, 0.8 + q() * 1.4, 0, 0, 6.283); g.fill(); if (i % 2) g.fillRect(bx - 0.4, by, 0.9, 2 + q() * 5); }
    },
    stamp: function (c, p) {
      var R = A.rng((p.x * 91 | 0) * 131 + (p.y * 57 | 0) + 1), i;
      if (p.casing) { c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.fillStyle = 'rgba(14,22,48,.4)'; c.fillRect(-0.8, -0.1, 2.4, 1); c.fillStyle = '#d99f2a'; c.fillRect(-1.1, -0.5, 2.2, 1); c.fillStyle = '#fff0a8'; c.fillRect(-1.1, -0.5, 2.2, 0.35); c.restore(); return; }
      if (p.scorch) { c.save(); c.translate(p.x, p.y); c.scale(1, 0.7); c.fillStyle = grd(c, 0, 0, p.r, [[0, 'rgba(26,18,20,.85)'], [0.55, 'rgba(40,26,24,.55)'], [1, 'rgba(40,26,24,0)']]); c.fillRect(-p.r, -p.r, p.r * 2, p.r * 2); c.restore(); return; }
      if (p.drop) { c.fillStyle = 'rgba(150,12,18,.75)'; c.beginPath(); c.arc(p.x, p.y, p.r * 0.6, 0, 6.283); c.fill(); return; }
      var col = p.acid ? [118, 168, 30] : [164, 14, 20], dk = A.css(A.mul(col, 0.62), 0.8), md = A.css(col, 0.85);
      c.fillStyle = dk; for (i = 0; i < 5; i++) { var a0 = R() * 6.283, d0 = p.r * R() * 0.45, br = p.r * (0.38 + R() * 0.34); c.beginPath(); c.ellipse(p.x + Math.cos(a0) * d0, p.y + Math.sin(a0) * d0 * 0.7, br, br * 0.68, a0, 0, 6.283); c.fill(); c.fillStyle = md; }
      for (i = 0; i < 9; i++) { var a = R() * 6.283, d = p.r * (0.9 + R()), sz = 0.4 + R() * 0.8; c.beginPath(); c.ellipse(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d * 0.75, sz * 1.9, sz * 0.8, a, 0, 6.283); c.fill(); }
      c.fillStyle = 'rgba(255,190,180,.45)'; c.beginPath(); c.ellipse(p.x - p.r * 0.22, p.y - p.r * 0.18, p.r * 0.2, p.r * 0.07, -0.4, 0, 6.283); c.fill();
    },
    drawGround: function (c) {
      var s = this, GK = 3;
      if (!s.gcv) { var cv = document.createElement('canvas'); cv.width = Math.ceil(VW * GK); cv.height = Math.ceil(VWH * GK); var g = cv.getContext('2d'); g.scale(GK, GK); rs = E.stage * 7919 + 13; noiseSeed(); s.paintGround(g, GK); s.gcv = cv; s.gctx = g; }
      if (s.splats.length) { s.splats.forEach(function (p) { s.stamp(s.gctx, p); }); s.splats.length = 0; }
      c.drawImage(s.gcv, 0, 0, VW, VWH);
    },
    drawUnit: function (c, u, E) {
      var kind = ZSPR[u.ti], name = u.ti === 0 ? 'walk' + u.v : kind, k = 1 + (u.lv - 1) * 0.07;
      this.shadow(c, u.x, u.y, (u.ti === 4 ? 12 : u.ti === 3 ? 10 : u.ti === 5 ? 9 : 7) * k);
      if (u.rise > 0) { c.save(); c.beginPath(); c.rect(u.x - 30, u.y - 80, 60, 80); c.clip(); c.translate(0, u.rise / 0.6 * 30); }
      var hid = u.ti === 5 && !u.tgt; if (hid) c.globalAlpha = 0.5;
      var jit = u.ti === 4 && u.swing > 0 ? Math.sin(u.swing * 60) * 1.5 : 0;
      this.spr(c, name, kind, u.x + jit, u.y, u.ang, this.frame(u.ph), k, u.hit > 0 ? 'h' : '');
      if (u.rise > 0) c.restore();
      c.globalAlpha = 1;
      if (u.burn > 0) this.burnFx(c, u.x, u.y);
      if (u.ti === 2 && u.spitT > 0) { A.glow(c, u.x + Math.cos(u.ang) * 6, u.y - 18, 10, '#b8f03c', 0.8); this.acidDrop(c, u.x + Math.cos(u.ang) * 6, u.y - 18, 4); }
      if (u.ti === 3) { var sw = u.fuse > 0 ? 0.5 + 0.5 * Math.sin(E.t * 30) : 0; if (sw) A.glow(c, u.x, u.y - 18, 28, '#d4ff4a', 0.8 * sw); }
    },
    acidDrop: function (c, x, y, r) { A.stamp(c, Z('acd', 12, 12, function (g) { A.ball(g, 0, 0, 5, '#a4dc34'); }), x, y, r / 5); },
    fire: function (c, x, y, h) { A.stamp(c, Z('fire', 20, 30, function (g) { [['rgba(255,84,20,.75)', 8, 26], ['rgba(255,160,40,.95)', 5.4, 19], ['#fff2a8', 2.8, 11]].forEach(function (q) { g.fillStyle = q[0]; g.beginPath(); g.moveTo(0, 13 - q[2]); g.bezierCurveTo(q[1] * 0.4, 13 - q[2] * 0.6, q[1], 8, q[1] * 0.75, 11); g.quadraticCurveTo(0, 16, -q[1] * 0.75, 11); g.bezierCurveTo(-q[1], 7, -q[1] * 0.2, 13 - q[2] * 0.7, 0, 13 - q[2]); g.fill(); }); }), x, y - h / 2, h / 30); },
    burnFx: function (c, x, y) { var t = E.t; A.glow(c, x, y - 16, 22, '#ff7a1e', 0.6); for (var i = 0; i < 3; i++) this.fire(c, x + (i - 1) * 5 + Math.sin(t * 19 + i * 2) * 1.6, y - 4 - i % 2 * 8 + Math.sin(t * 23 + i) * 1.5, 13 + 3 * Math.sin(t * 31 + i * 1.7)); },
    muzzle: function (c, x, y, a, k) { A.glow(c, x, y, 13 * k, '#ffc040', 0.9); A.stamp(c, Z('muz', 30, 20, function (g) { g.fillStyle = '#ffb52e'; pol(g, [[-3, -2], [2, -7], [3.4, -2.6], [13, 0], [3.4, 2.6], [2, 7], [-3, 2]], '#ffb52e'); pol(g, [[-3, -1.4], [3, -2.4], [9, 0], [3, 2.4], [-3, 1.4]], '#fffbe0'); }), x, y, k, a); },
    drawH: function (c, h, E) {
      if (h.k === 'apc') return this.drawApc(c, h, E);
      this.shadow(c, h.x, h.y, 7);
      var wob = h.held || h.stun > 0 ? Math.sin(E.t * 41 + h.ph) * 0.6 : 0, v = h.hit > 0 ? 'h' : '';
      if (h.k === 'med' && h.healFx > 0) { c.strokeStyle = 'rgba(40,190,100,' + h.healFx * 1.6 + ')'; c.lineWidth = 1.8; c.beginPath(); c.arc(h.x, h.y, h.ht.healR * (1.2 - h.healFx), 0, 6.283); c.stroke(); c.fillStyle = 'rgba(120,255,170,' + h.healFx * 0.25 + ')'; c.fill(); }
      if (h.k === 'fire') A.stamp(c, Z('tank', 12, 16, function (g) { [-1.8, 1.8].forEach(function (x) { g.fillStyle = lnr(g, x - 2, 0, x + 2, 0, [[0, '#ff9a5c'], [0.4, '#e2451c'], [1, '#7c1c0c']]); rr(g, x - 1.9, -5, 3.8, 10, 1.8); g.fill(); g.strokeStyle = 'rgba(20,10,16,.8)'; g.lineWidth = 0.6; g.stroke(); }); g.fillStyle = '#ffd34d'; g.fillRect(-3.6, -1, 7.2, 1.6); }), h.x - Math.cos(h.ang) * 5, h.y - 15 - Math.sin(h.ang) * 3);
      if (h.k === 'civ') { var f = this.frame(h.ph), col = h.held ? 16 + (Math.floor(E.t * 4) % 2) : h.run || h.stun > 0 ? 8 + f : f; this.spr(c, 'civ' + h.v, 'civ', h.x + wob, h.y, h.ang, col, 1, v); }
      else { var aiming = h.shooting, tcol = h.held || h.stun > 0 || h.rl > 0 ? 9 : aiming || h.block ? 8 : this.frame(h.ph); this.spr(c, troopSpr(h.k), 'cop', h.x + wob, h.y, h.ang, tcol, 1, h.held ? 'r' : v); }
      if (h.k === 'med') A.stamp(c, Z('medb', 12, 12, function (g) { g.fillStyle = 'rgba(14,22,48,.55)'; g.beginPath(); g.arc(0.3, 0.5, 4.9, 0, 6.283); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 4.4, 0, 6.283); g.fill(); g.fillStyle = '#e02f33'; g.fillRect(-1, -3, 2, 6); g.fillRect(-3, -1, 6, 2); }), h.x, h.y - 33);
      if (h.k === 'riot') A.stamp(c, Z('shd', 22, 10, function (g) { g.fillStyle = 'rgba(14,22,48,.35)'; rr(g, -7.4, -0.8, 17, 4.8, 1.6); g.fill(); g.fillStyle = lnr(g, -8, 0, 8, 0, [[0, 'rgba(150,196,232,.95)'], [0.35, '#f4fbff'], [0.6, 'rgba(176,212,238,.95)'], [1, 'rgba(110,150,190,.95)']]); rr(g, -8.2, -2.4, 16.4, 4.8, 1.6); g.fill(); g.strokeStyle = '#26344c'; g.lineWidth = 0.8; g.stroke(); }), h.x + Math.cos(h.ang) * 8, h.y - 10 + Math.sin(h.ang) * 5, 1, h.ang + Math.PI / 2);
      if (h.k === 'snp' && h.tgt && !h.tgt.gone && h.rl <= 0 && h.stun <= 0 && !h.held) { var a = Math.min(1, h.aimT / h.ht.aimT), tx = h.tgt.x, ty = h.tgt.y - 12; c.strokeStyle = 'rgba(255,30,40,' + (0.35 + a * 0.6) + ')'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(h.x + Math.cos(h.aim) * 12, h.y - 15); c.lineTo(tx, ty); c.stroke(); c.lineWidth = 1; c.beginPath(); c.arc(tx, ty, 8 - 4 * a, 0, 6.283); c.stroke(); A.glow(c, tx, ty, 5, '#ff2a30', 0.9); c.fillStyle = '#fff'; c.beginPath(); c.arc(tx, ty, 1.1, 0, 6.283); c.fill(); }
      if (h.stun > 0) for (var q = 0; q < 3; q++) { var aa = E.t * 6 + q * 2.1; E.drawStar(c, h.x + Math.cos(aa) * 7, h.y - 37 + Math.sin(aa) * 2.4, 2.4, '#ffd43b'); }
      if (h.flash > 0) this.muzzle(c, h.x + Math.cos(h.aim) * 16, h.y - 19 + Math.sin(h.aim) * 11, h.aim, 0.75);
      if (h.healT > 0) { h.healT -= 1 / 60; c.fillStyle = '#0d6b3a'; c.fillRect(h.x + 4.4, h.y - 33.6, 2.6, 5.2); c.fillRect(h.x + 3.1, h.y - 32.3, 5.2, 2.6); c.fillStyle = '#7dffb0'; c.fillRect(h.x + 5, h.y - 33, 1.4, 4); c.fillRect(h.x + 3.7, h.y - 31.7, 4, 1.4); }
    },
    drawW: function (c, w, E) {
      var name = w.cop ? 'zcop' : 'walk' + w.v;
      this.shadow(c, w.x, w.y, 7);
      if (w.rise > 0) c.globalAlpha = 1 - w.rise * 0.7;
      this.spr(c, name, 'walk', w.x, w.y, w.ang, this.frame(w.ph), 0.92, w.hit > 0 ? 'h' : '');
      c.globalAlpha = 1;
      if (w.burn > 0) this.burnFx(c, w.x, w.y);
    },
    drawApc: function (c, a, E) { // 装甲車：8輪、角ばった車体、上から見たハッチと砲塔
      var jx = a.hit > 0 ? Math.sin(E.t * 70) * 1.2 : 0, L = 44, Wd = 24, x = a.x + jx, y = a.y - 4, up = Math.cos(a.ang) - Math.sin(a.ang) >= 0 ? 1 : -1;
      A.stamp(c, Z('apcs', 70, 50, function (g) { g.scale(1, 0.62); g.fillStyle = grd(g, 0, 0, 34, [[0, 'rgba(14,22,48,.75)'], [0.7, 'rgba(14,22,48,.5)'], [1, 'rgba(14,22,48,0)']]); g.fillRect(-35, -40, 70, 80); }, 2), x + 5, y + 6, 1, a.ang);
      A.stamp(c, Z('apcb' + up, 54, 36, function (g) {
        var i, hull = [[-L / 2, -Wd / 2 + 2], [L / 2 - 7, -Wd / 2], [L / 2, -Wd / 2 + 6], [L / 2, Wd / 2 - 6], [L / 2 - 7, Wd / 2], [-L / 2, Wd / 2 - 2]]; for (i = 0; i < 4; i++) { var wx = -L * 0.36 + i * L * 0.24; g.fillStyle = '#1b1e26'; rr(g, wx - 3.8, -Wd / 2 - 2.8, 7.6, 4.8, 1.2); g.fill(); rr(g, wx - 3.8, Wd / 2 - 2, 7.6, 4.8, 1.2); g.fill(); g.fillStyle = 'rgba(190,200,215,.4)'; for (var k = 0; k < 3; k++) { g.fillRect(wx - 2.8 + k * 2.2, -Wd / 2 - 2.6, 0.7, 1.8); g.fillRect(wx - 2.8 + k * 2.2, Wd / 2 + 0.8, 0.7, 1.8); } }
        pol(g, hull, lnr(g, 0, -Wd / 2 * up, 0, Wd / 2 * up, [[0, '#b4c680'], [0.5, '#84975a'], [1, '#52633a']])); g.strokeStyle = 'rgba(16,20,24,.85)'; g.lineWidth = 1; g.stroke(); g.save(); g.clip(); [[-14, -5, 9, 5], [4, 6, 10, 4], [-2, -9, 7, 4]].forEach(function (m) { g.fillStyle = 'rgba(74,84,46,.6)'; g.beginPath(); g.ellipse(m[0], m[1], m[2], m[3], 0.5, 0, 6.283); g.fill(); }); g.restore();
        g.fillStyle = lnr(g, 0, -8 * up, 0, 8 * up, [[0, '#c3d490'], [1, '#7f9256']]); g.fillRect(-L / 2 + 5, -Wd / 2 + 4, L - 16, Wd - 8); g.strokeStyle = 'rgba(24,32,20,.55)'; g.lineWidth = 0.6; g.strokeRect(-L / 2 + 5, -Wd / 2 + 4, L - 16, Wd - 8); [-4, 4].forEach(function (yy) { A.ball(g, -L * 0.28, yy, 2.8, '#6a7d48', 'metal'); }); g.fillStyle = '#a7dcf2'; g.fillRect(L / 2 - 6.4, -Wd / 2 + 5, 2.6, Wd - 10); g.fillStyle = '#2e4354'; g.fillRect(L / 2 - 6.4, -0.6, 2.6, 1.2); g.fillStyle = '#fff6c8'; g.fillRect(L / 2 - 1.6, -5.4, 1.6, 2.4); g.fillRect(L / 2 - 1.6, 3, 1.6, 2.4);
      }), x, y, 1, a.ang);
      c.save(); c.translate(x - Math.cos(a.ang) * 4, y - 2); c.rotate(a.aim); A.soft(c, 1.5, 1.8, 10, 9, 0.5);
      A.stamp(c, Z('apct', 56, 20, function (g) { g.fillStyle = lnr(g, 0, -1.8, 0, 1.8, [[0, '#9aa2ae'], [1, '#2a2e38']]); g.fillRect(5, -1.6, 19, 3.2); g.fillStyle = '#23262e'; g.fillRect(20, -2.2, 5, 4.4); g.strokeStyle = 'rgba(16,20,24,.8)'; g.lineWidth = 0.5; g.strokeRect(5, -1.6, 19, 3.2); A.ball(g, 0, 0, 7.8, '#9db06a', 'matte'); g.lineWidth = 0.9; g.beginPath(); g.arc(0, 0, 7.8, 0, 6.283); g.stroke(); A.ball(g, -2, 1.6, 2.6, '#5e7040', 'metal'); }), 0, 0);
      c.restore(); if (a.flash > 0) this.muzzle(c, x - Math.cos(a.ang) * 4 + Math.cos(a.aim) * 27, y - 2 + Math.sin(a.aim) * 27, a.aim, 0.9);
    },
    drawBody: function (c, b) {
      var al = Math.min(1, (25 - b.age) / 3), im = SPR.dead; A.stamp(c, Z('pool', 44, 34, function (g) { var q = A.rng(5), i, a, d, r; [['rgba(92,6,12,.42)', 1.1], ['rgba(140,10,18,.62)', 0.9]].forEach(function (o) { g.fillStyle = o[0]; g.beginPath(); for (i = 0; i <= 40; i++) { a = i / 40 * 6.283; r = o[1] * (1 + 0.13 * Math.sin(a * 3 + 1) + 0.1 * Math.sin(a * 5) + 0.06 * Math.sin(a * 11)); g.lineTo(Math.cos(a) * 14 * r, Math.sin(a) * 9 * r); } g.fill(); }); g.fillStyle = 'rgba(140,10,18,.7)'; for (i = 0; i < 16; i++) { a = q() * 6.283; d = 15 + q() * 5; g.beginPath(); g.ellipse(Math.cos(a) * d, Math.sin(a) * d * 0.68, 0.6 + q() * 1.3, 0.5 + q() * 0.6, a, 0, 6.283); g.fill(); } g.strokeStyle = 'rgba(255,170,160,.45)'; g.lineWidth = 0.9; g.beginPath(); g.ellipse(-2, -1, 10, 5.6, 0, 3.5, 4.5); g.stroke(); }), b.x + 2, b.y + 2, (5 + b.pool * 8) / 15, b.rot, al);
      if (!im.naturalWidth) return; c.save(); c.globalAlpha = al; c.translate(b.x, b.y); A.soft(c, 1.5, 2, 17, 13, 0.35); c.rotate(b.rot); this.blit(c, 'dead', b.dv || 0, 0, -22, -22, 44); c.restore();
    },
    draw: function (c, E) {
      var s = this, sq = c.imageSmoothingQuality; if (!s.units || !s.st) { if (!s._title) s._title = A.layer(420, 720, function (g) { A.fill(g, 'grass', '#6f9a4c', 0, 0, 420, 720); A.mottle(g, 0, 0, 420, 720, 9, 0.35, 80); }, 1); A.put(c, s._title, 0, 0); return; }
      c.fillStyle = '#2b333d'; c.fillRect(0, 0, 420, 720);
      c.save(); c.beginPath(); c.rect(0, VT, 420, VH); c.clip(); c.translate(0, VT); c.scale(ZM, ZM);
      s.drawGround(c); c.imageSmoothingQuality = 'high';
      E.outlined(c, T({ ja: 'ゾンビの巣', en: 'ZOMBIE NEST' }), VW - 28, 5, 7, '#d8ff8a');
      if (s.sel >= 0) {
        var pulse = 0.5 + 0.5 * Math.sin(E.t * 6), can = s.meat >= ZT[s.sel].cost;
        s.spots.forEach(function (o) { if (o.u || o.road !== (s.sel === 4)) return; if (can) A.glow(c, o.x, o.y, 24 + pulse * 5, '#b6ff3c', 0.55 + 0.3 * pulse);
          c.beginPath(); c.arc(o.x, o.y, 13 + pulse * 2, 0, 6.283); c.strokeStyle = 'rgba(16,30,20,.75)'; c.lineWidth = 3.4; c.stroke(); c.strokeStyle = can ? '#c8ff5a' : '#c9cdd2'; c.lineWidth = 1.8; c.setLineDash([3, 2]); c.stroke(); c.setLineDash([]);
          if (can) { c.strokeStyle = 'rgba(240,255,200,.22)'; c.lineWidth = 1; c.beginPath(); c.arc(o.x, o.y, ZT[s.sel].range, 0, 6.283); c.stroke(); } });
      }
      s.acid.forEach(function (a) { A.stamp(c, Z('pud', 36, 28, function (g) { g.fillStyle = 'rgba(70,120,10,.55)'; g.beginPath(); for (var i = 0; i <= 30; i++) { var t = i / 30 * 6.283, r = 1 + 0.1 * Math.sin(t * 4) + 0.07 * Math.sin(t * 7 + 1); g.lineTo(Math.cos(t) * 15 * r, Math.sin(t) * 10.4 * r); } g.fill(); g.save(); g.scale(1, 0.7); g.fillStyle = grd(g, -3, -3, 15, [[0, '#dcff70'], [0.6, 'rgba(158,216,48,.95)'], [1, 'rgba(120,184,30,.7)']]); g.beginPath(); g.arc(0, 0, 13.4, 0, 6.283); g.fill(); g.restore(); [[-6, -2, 1.8], [4, 3, 2.2], [7, -3, 1.2], [-1, 4, 1.2]].forEach(function (b) { g.strokeStyle = 'rgba(250,255,220,.9)'; g.lineWidth = 0.6; g.beginPath(); g.arc(b[0], b[1], b[2], 0, 6.283); g.stroke(); }); }), a.x, a.y, a.r / 15, 0, Math.min(0.9, a.t * 0.5)); });
      s.bodies.forEach(function (b) { s.drawBody(c, b); });
      var ents = [];
      s.units.forEach(function (u) { ents.push({ y: u.y, u: u }); });
      s.hums.forEach(function (h) { ents.push({ y: h.y, h: h }); });
      s.wands.forEach(function (w) { ents.push({ y: w.y, w: w }); });
      ents.sort(function (a, b) { return a.y - b.y; });
      ents.forEach(function (e) { if (e.u) s.drawUnit(c, e.u, E); else if (e.h) s.drawH(c, e.h, E); else s.drawW(c, e.w, E); });
      s.globs.forEach(function (g) { var k = g.t / g.dur, x = g.x + (g.tx - g.x) * k, y0 = g.y + (g.ty - g.y) * k, y = y0 - Math.sin(k * Math.PI) * 22; A.soft(c, x, y0 + 14 * (1 - k), 4, 2, 0.5); A.glow(c, x, y, 9, '#c4ff46', 0.7); s.acidDrop(c, x, y, 3); });
      s.tracers.forEach(function (t) { var al = Math.min(1, t.life * 14); c.beginPath(); c.moveTo(t.x1, t.y1); c.lineTo(t.x2, t.y2); c.strokeStyle = 'rgba(255,150,30,' + al * 0.55 + ')'; c.lineWidth = t.w * 2.2; c.stroke(); c.strokeStyle = 'rgba(255,250,214,' + al + ')'; c.lineWidth = t.w * 0.9; c.stroke(); });
      s.flames.forEach(function (f) { var k = f.life / f.max, r = f.r + 3; A.glow(c, f.x, f.y, r * 1.7, '#ff5a14', 0.7 * k); A.glow(c, f.x, f.y, r, '#ffd24a', k); });
      s.parts.forEach(function (p) { c.globalAlpha = Math.min(1, p.life * 2.5); c.fillStyle = p.drop ? (p.c === '#6e0000' ? '#a80e16' : '#e0222c') : p.c; c.beginPath(); c.arc(p.x, p.y - 6, p.sz * 0.42, 0, 6.283); c.fill(); }); c.globalAlpha = 1;
      s.gas.forEach(function (g) { var k = g.t / 1.4, R = g.r * (0.4 + k * 0.7), pf = Z('gasp', 48, 48, function (q) { q.fillStyle = grd(q, -4, -5, 24, [[0, 'rgba(232,255,140,.95)'], [0.5, 'rgba(166,214,60,.7)'], [1, 'rgba(110,160,30,0)']]); q.fillRect(-24, -24, 48, 48); }, 2); for (var i = 0; i < 7; i++) { var a = i * 1.047 + k * 0.6, d = i === 6 ? 0 : R * 0.55; A.stamp(c, pf, g.x + Math.cos(a) * d, g.y - 6 + Math.sin(a) * d * 0.85, R / 34, 0, 0.8 * (1 - k)); } });
      s.smoke.forEach(function (m) { A.stamp(c, Z('smk', 48, 48, function (q) { q.fillStyle = grd(q, 3, 3, 24, [[0, 'rgba(72,74,88,.95)'], [0.55, 'rgba(84,86,100,.6)'], [1, 'rgba(90,92,108,0)']]); q.fillRect(-24, -24, 48, 48); q.fillStyle = grd(q, -6, -7, 14, [[0, 'rgba(206,206,214,.6)'], [1, 'rgba(206,206,214,0)']]); q.fillRect(-24, -24, 48, 48); }, 2), m.x, m.y - 10, m.r / 22, 0, m.a); });
      c.fillStyle = 'rgba(255,246,214,.55)'; s.dust.forEach(function (d) { c.fillRect(d.x, d.y, 0.7, 0.7); });
      var bar = function (x, y, w, h, v, col, hi) { c.fillStyle = 'rgba(16,20,32,.85)'; c.fillRect(x - w / 2 - 0.7, y - 0.7, w + 1.4, h + 1.4); v = Math.max(0, v); c.fillStyle = col; c.fillRect(x - w / 2, y, w * v, h); c.fillStyle = hi; c.fillRect(x - w / 2, y, w * v, h * 0.4); };
      s.units.forEach(function (u) {
        if (u.hp < u.max) bar(u.x, u.y - SD[ZSPR[u.ti]][0] * 0.9 * SK, 16, 2.2, u.hp / u.max, '#6cc414', '#c0f27a');
        for (var l = 1; l < u.lv; l++) { var cx = u.hx - 4 + (l - 1) * 8, cy = u.hy + 8; c.beginPath(); c.moveTo(cx - 3, cy + 2); c.lineTo(cx, cy - 1); c.lineTo(cx + 3, cy + 2); c.lineTo(cx + 3, cy + 3.5); c.lineTo(cx, cy + 0.5); c.lineTo(cx - 3, cy + 3.5); c.closePath(); c.lineJoin = 'round'; c.strokeStyle = 'rgba(40,24,0,.9)'; c.lineWidth = 1.4; c.stroke(); c.fillStyle = '#ffd93b'; c.fill(); }
      });
      s.hums.forEach(function (h) {
        var apc = h.k === 'apc', top = h.y - (apc ? 30 : 39), wk = WEAK[h.ht.c], col = CLS[wk].col;
        if (h.hp < h.max) bar(h.x, top, apc ? 36 : 14, 2.2, h.hp / h.max, '#e23a3f', '#ff9a92');
        if (h.rl > 0 && h.k !== 'snp') E.outlined(c, T({ ja: 'リロード', en: 'RELOAD' }), h.x, top - 5, 6, '#ffd43b');
        A.stamp(c, Z('weak' + wk, 9, 9, function (g) { g.fillStyle = 'rgba(14,18,34,.9)'; g.beginPath(); g.arc(0, 0, 3.7, 0, 6.283); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 3.1, 0, 6.283); g.fill(); g.fillStyle = grd(g, -0.6, -0.7, 2.9, [[0, A.css(A.mix(A.hex(col), [255, 255, 255], 0.35))], [0.5, col], [1, A.css2(col, 0.8)]]); g.beginPath(); g.arc(0, 0, 2.4, 0, 6.283); g.fill(); }), h.x + (apc ? 22 : 10), top + 1); // 弱点の色
      });
      s.wands.forEach(function (w) { if (w.hp < w.max) bar(w.x, w.y - 36, 12, 1.8, w.hp / w.max, '#6cc414', '#c0f27a'); });
      var ru = s.pop || (s.ring && s.ring.u); if (ru && !ru.gone) { c.beginPath(); c.arc(ru.hx, ru.hy, ru.t.range * LV.range[ru.lv - 1], 0, 6.283); c.fillStyle = 'rgba(214,255,120,.13)'; c.fill(); c.strokeStyle = 'rgba(18,40,16,.6)'; c.lineWidth = 2.4; c.stroke(); c.strokeStyle = '#d2ff70'; c.lineWidth = 1.3; c.setLineDash([4, 3]); c.stroke(); c.setLineDash([]); }
      c.restore(); c.imageSmoothingQuality = sq;
      if (s.roar > 0) { c.fillStyle = 'rgba(170,10,20,' + (0.18 * s.roar / ROAR_T) + ')'; c.fillRect(0, VT, 420, VH); }
      if (s.isBreak() && s.breakT > 0) E.outlined(c, T({ ja: '次の波まで ', en: 'Next wave in ' }) + Math.ceil(s.breakT) + T({ ja: '秒', en: 's' }), 210, BAR - 16, 14, '#fff');
      s.drawLegend(c);
      s.drawPop(c, E);
      s.drawBar(c, E);
    },
    // 立体のボタン
    btn: function (c, x, y, w, h, col) { A.stamp(c, Z('btn' + col + w + h, w + 6, h + 8, function (g) { var b = A.hex(col), X = -w / 2, Y = -h / 2; g.fillStyle = A.css(A.mul(b, 0.45)); rr(g, X, Y + 2.6, w, h, 9); g.fill(); g.fillStyle = lnr(g, 0, Y, 0, -Y, [[0, A.css(A.mix(b, [255, 255, 255], 0.3))], [0.5, col], [1, A.css(A.mul(b, 0.78))]]); rr(g, X, Y, w, h, 9); g.fill(); g.strokeStyle = 'rgba(255,255,255,.65)'; g.lineWidth = 1.4; rr(g, X + 1.6, Y + 1.6, w - 3.2, h - 3.2, 7.6); g.stroke(); g.fillStyle = 'rgba(255,255,255,.16)'; rr(g, X + 3, Y + 3, w - 6, h * 0.36, 6); g.fill(); }, 3), x + w / 2, y + h / 2); },
    drawPop: function (c, E) {
      var s = this, u = s.pop; if (!u || u.gone) { s.pop = null; return; }
      var b = s.popBtns(), box = b[2], uc = s.upCost(u);
      paper(c, box.x - 4, box.y, box.w + 8, box.h + 4, 10); c.strokeStyle = CLSD[u.t.c]; c.lineWidth = 2; c.stroke();
      E.label(c, T(u.t.n) + ' Lv' + u.lv, box.x + 6, box.y + 13, 13, '#1b2a38', 'left', 900);
      var up = b[0], can = uc && s.meat >= uc;
      s.btn(c, up.x, up.y, up.w, up.h, !uc ? '#7d8a98' : can ? '#4d9a1e' : '#9a9a98');
      if (uc) { E.outlined(c, T({ ja: '強化', en: 'Upgrade' }), up.x + up.w / 2, up.y + 13, 13, can ? '#fff' : '#dcdcdc'); s.meatIcon(c, up.x + up.w / 2 - 12, up.y + 31, 0.8); E.outlined(c, uc + '', up.x + up.w / 2 + 4, up.y + 31, 13, can ? '#fff' : '#ffb3b3', 'left'); }
      else E.outlined(c, T({ ja: '最大', en: 'MAX' }), up.x + up.w / 2, up.y + up.h / 2, 14, '#ffd43b');
      var sl = b[1]; s.btn(c, sl.x, sl.y, sl.w, sl.h, '#c0653a');
      E.outlined(c, T({ ja: '回収', en: 'Recall' }), sl.x + sl.w / 2, sl.y + 13, 13, '#fff'); E.outlined(c, '+' + Math.floor(u.spent * 0.6), sl.x + sl.w / 2, sl.y + 31, 13, '#fff');
    },
    drawBar: function (c, E) {
      var s = this; A.stamp(c, Z('barbg', 420, 80, function (g) { g.fillStyle = lnr(g, 0, -40, 0, 40, [[0, '#6d5a48'], [1, '#3f332c']]); g.fillRect(-210, -40, 420, 80); g.save(); g.translate(-210, -40); g.globalAlpha = 0.35; A.fill(g, 'wood', '#8a6e52', 0, 0, 420, 80); g.restore(); g.fillStyle = 'rgba(255,240,210,.5)'; g.fillRect(-210, -40, 420, 1.5); g.fillStyle = 'rgba(20,14,16,.4)'; g.fillRect(-210, -38.5, 420, 2); }, 2), 210, BAR + 40);
      for (var i = 0; i < 7; i++) {
        var x = 2 + i * BW, y = BAR + 5, w = BW - 3, h = 70, cx = x + w / 2;
        if (i < 6) {
          var t = ZT[i], lock = s.st.unlock.indexOf(i) < 0, can = !lock && s.meat >= t.cost, on = s.sel === i, cl = CLS[t.c], cd = can || on ? CLSD[t.c] : '#5d636b';
          if (on) A.glow(c, cx, y + h / 2, 48, '#c8ff5a', 0.9); A.stamp(c, cardSpr(t.c, lock ? 'lock' : on ? 'on' : can ? 'ok' : 'no'), cx, y + h / 2);
          c.globalAlpha = lock ? 0.35 : can ? 1 : 0.6;
          s.icon(c, i === 0 ? 'walk0' : ZSPR[i], cx, y + 38, i === 4 ? 48 : i === 5 ? 44 : 44, Math.floor(E.t * 8 + i) % 8); c.globalAlpha = lock ? 0.6 : 1;
          E.outlined(c, T(t.n), cx, y + 11, 9.5, '#fff');
          if (!lock) { E.label(c, T(cl.n), x + 5, y + 28, 10, cd, 'left', 900); c.fillStyle = 'rgba(255,255,255,.75)'; rr(c, cx - 17, y + 45, 34, 14, 7); c.fill(); s.meatIcon(c, cx - 9, y + 51, 0.7); E.label(c, t.cost + '', cx + 1, y + 52.5, 13, can ? '#a01c1c' : '#c22', 'left', 900); fitL(c, T(t.d), cx, y + 64, 8.5, can ? '#2b2a26' : '#4a4d52', w - 3); }
          c.globalAlpha = 1;
          if (lock) { var from = STAGES.findIndex(function (st) { return st.unlock.indexOf(i) >= 0; }) + 1; E.outlined(c, T({ ja: from + '面から', en: 'Stage ' + from }), cx, y + 36, 10.5, '#fff'); }
        } else if (s.isBreak()) {
          s.btn(c, x, y, w, h, '#f0a020');
          E.outlined(c, T({ ja: '次の波', en: 'Next' }), cx, y + 22, 13, '#fff'); E.outlined(c, T({ ja: '今すぐ▶', en: 'Now ▶' }), cx, y + 42, 11, '#fff'); if (s.wave > 0 && s.breakT >= 2) E.outlined(c, '+' + Math.floor(s.breakT / 2), cx, y + 58, 11, '#ffe08a');
        } else {
          var ready = s.roarCd <= 0; if (ready) A.glow(c, cx, y + h / 2, 46 + 4 * Math.sin(E.t * 5), '#ff4a3a', 0.8);
          s.btn(c, x, y, w, h, ready ? '#d8323a' : '#77818c');
          c.globalAlpha = ready ? 1 : 0.6; s.roarIcon(c, cx + 2, y + 24, 1.1, '#fff'); c.globalAlpha = 1;
          E.outlined(c, T({ ja: '咆哮', en: 'ROAR' }), cx, y + 46, 13, '#fff');
          E.outlined(c, ready ? T({ ja: 'すくませる', en: 'stun all' }) : Math.ceil(s.roarCd) + T({ ja: '秒', en: 's' }), cx, y + 61, 8.5, '#fff');
          if (!ready) { c.fillStyle = 'rgba(20,24,34,.5)'; c.fillRect(x + 6, y + h - 5, w - 12, 3); c.fillStyle = '#ffd24a'; c.fillRect(x + 6, y + h - 5, (w - 12) * (1 - s.roarCd / ROAR_CD), 3); }
        }
      }
    },
    // 三すくみの早見表（画面の上）
    drawLegend: function (c) {
      var x = 6, y = VT + 10; paper(c, 2, VT + 2, 238, 17, 6);
      fitL(c, T({ ja: '効く：', en: 'Beats:' }), x, y + 0.5, 10, '#1b2a38', 30, 'left'); x += 32;
      [['str', { ja: '軽装', en: 'light' }], ['spd', { ja: '銃兵', en: 'guns' }], ['acid', { ja: '装甲', en: 'armor' }]].forEach(function (p) { var cl = CLS[p[0]]; A.stamp(c, Z('leg' + p[0], 12, 12, function (g) { A.ball(g, 0, 0, 4.6, cl.col); g.strokeStyle = 'rgba(20,30,40,.6)'; g.lineWidth = 0.7; g.stroke(); }), x + 4, y); fitL(c, T(cl.n) + '▶' + T(p[1]), x + 11, y + 0.5, 10, CLSD[p[0]], 54, 'left'); x += 67; });
    }
  });
  function rr(c, x, y, w, h, r) { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); }
  function shadeC(hex, k) { var n = parseInt(hex.slice(1), 16), r = Math.min(255, ((n >> 16) & 255) * k) | 0, g = Math.min(255, ((n >> 8) & 255) * k) | 0, b = Math.min(255, (n & 255) * k) | 0; return 'rgb(' + r + ',' + g + ',' + b + ')'; }
})();
