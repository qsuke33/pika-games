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
  function recolor(src, rgb) {
    try {
      var cv = document.createElement('canvas'); cv.width = src.naturalWidth; cv.height = src.naturalHeight; var c = cv.getContext('2d'); c.drawImage(src, 0, 0);
      var d = c.getImageData(0, 0, cv.width, cv.height), p = d.data;
      for (var i = 0; i < p.length; i += 4) { if (!p[i + 3] || p[i + 2] < p[i] + 6) continue; var L = (p[i] + p[i + 1] + p[i + 2]) / 3 * 1.35 + 6; p[i] = Math.min(255, L * rgb[0]); p[i + 1] = Math.min(255, L * rgb[1]); p[i + 2] = Math.min(255, L * rgb[2]); }
      c.putImageData(d, 0, 0); cv.naturalWidth = cv.width; cv.complete = true; return cv;
    } catch (e) { return null; }
  }
  // 人間の服の色：警官の絵の青い制服をぬりかえる
  var TINT = { sol: [1.05, 1.22, 0.72], med: [1.75, 1.75, 1.72], riot: [0.5, 0.55, 0.68], fire: [1.4, 1.15, 0.7], snp: [0.8, 0.95, 0.62] };
  function troopSpr(k) { return SPR[k] ? k : 'cop'; } // 人間はそれぞれ専用の絵（歩き8コマ＋構え＋リロード）
  var SD = { walk: [40, 0.864], dog: [38, 0.679], spit: [40, 0.864], bloat: [48, 0.767], brute: [66, 0.84], cop: [40, 0.829], civ: [40, 0.777], crawl: [40, 0.70] };
  var ZSPR = ['walk', 'dog', 'spit', 'bloat', 'brute', 'crawl'];
  // c＝系統（力・酸・速）。三すくみ：力は軽装に、速は銃兵に、酸は装甲に強い（同じ色が効く）
  var ZT = [
    { k: 'walk', c: 'str', n: { ja: 'ふつう', en: 'Walker' }, d: { ja: 'つかんで止める', en: 'grabs' }, cost: 5, hp: 70, range: 58, dps: 13, sp: 55 },
    { k: 'dog', c: 'spd', n: { ja: 'ハウンド', en: 'Hound' }, d: { ja: '銃兵に飛びかかる', en: 'pounces gunners' }, cost: 8, hp: 50, range: 125, dmg: 16, rate: 0.75, sp: 240 },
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
  var CIVC = ['#c9a24a', '#a8495c', '#467f8f', '#d9d9d9', '#76609e', '#5f9a63', '#c06a34', '#9aa3ab'];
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
  function vn(x, y) { var xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, h = function (a, b) { return NP[((a * 73 + b * 151) & 511 + 512) & 511]; }; var u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf); var a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
  function fbm(x, y) { return vn(x, y) * 0.5 + vn(x * 2.1 + 17, y * 2.1 + 5) * 0.28 + vn(x * 4.3 + 3, y * 4.3 + 29) * 0.15 + vn(x * 9 + 11, y * 9 + 7) * 0.07; }

  E.run({
    id: 'zombietd', emoji: '🧟', STAGES: STAGES.length, tapStart: true,
    name: { ja: 'ぞろぞろゾンビ', en: 'Zombie Horde' },
    howto: { ja: 'あなたはゾンビ側。人間の討伐隊が道を通って「ゾンビの巣」へ攻めてきます。<br>下のボタンでゾンビを選び、道ばたの墓穴をタップして配置。肉は人間を倒すともらえます。<br>かみ殺した人間は「はぐれゾンビ」になって後ろの人間を襲う！ 置いたゾンビをタップすると強化・回収。ゾンビは力・速・酸の3タイプ。力は軽装、速は銃兵、酸は装甲によく効きます。人間の頭の上の色の点が弱点です。全5ステージ。',
             en: 'You are the zombies. Human squads march down the road to wipe out your nest.<br>Pick a zombie below and tap a grave beside the road to place it. Defeated humans give you flesh.<br>Humans bitten to death rise as stray zombies and attack the ones behind! Tap a placed zombie to upgrade or recall it. Zombies come in three types: STR beats light troops, SPD beats gunners, ACID beats armor. The colored dot over each human shows its weakness. 5 stages.' },
    newItems: function (E) {
      var self = this, k = E.stage, fr = function () { return Math.floor(E.t * 8) % 8; };
      var hi = function (kk) { return function (c, x, y) { self.icon(c, troopSpr(kk), x, y + 10, 50, 0); }; };
      var tri = function (c, x, y) { [['str', -8, 4], ['spd', 8, 4], ['acid', 0, -8]].forEach(function (q) { c.fillStyle = CLS[q[0]].col; c.beginPath(); c.arc(x + q[1], y + q[2], 5, 0, 6.283); c.fill(); }); };
      if (k === 1) return [
        { text: T({ ja: 'ゾンビを選んで墓穴をタップ', en: 'Pick a zombie, tap a grave' }), icon: function (c, x, y) { self.icon(c, 'walk0', x, y + 10, 50, fr()); } },
        { text: T({ ja: '人間の頭の点と同じ色のゾンビが効く', en: 'Match the dot color over a human' }), icon: tri },
        { text: T({ ja: 'ハウンド：銃兵に飛びかかり撃たせない', en: 'Hound pounces gunners' }), icon: function (c, x, y) { self.icon(c, 'dog', x, y + 10, 46, fr()); } },
        { text: T({ ja: 'かみ殺した人間は仲間になる', en: 'Bitten humans join you' }), icon: function (c, x, y) { self.icon(c, 'civ0', x, y + 10, 50, 16 + Math.floor(E.t * 4) % 2); } }];
      if (k === 2) return [
        { text: T({ ja: 'クローラー：隠れて待ちぶせ。撃たれない', en: 'Crawler: hidden until it strikes' }), icon: function (c, x, y) { self.icon(c, 'crawl', x, y + 6, 46, fr()); } },
        { text: T({ ja: 'スピッター：遠くから酸。足止め', en: 'Spitter: acid slows them' }), icon: function (c, x, y) { self.icon(c, 'spit', x, y + 10, 50, fr()); } },
        { text: T({ ja: '衛生兵が治す／猟師は隠れた敵も見つける', en: 'Medics heal; Hunters spot Crawlers' }), icon: hi('hunt') },
        { text: T({ ja: '咆哮：波の最中に右下で人間をすくませる', en: 'ROAR (bottom right) stuns humans' }), icon: function (c, x, y) { self.roarIcon(c, x, y, 1); } }];
      if (k === 3) return [
        { text: T({ ja: 'ブルート：道の上で通せんぼ', en: 'Brute: blocks the road' }), icon: function (c, x, y) { self.icon(c, 'brute', x, y + 12, 56, fr()); } },
        { text: T({ ja: '機動隊：盾でなぐる。酸が効く', en: 'Riot: bashes; weak to acid' }), icon: hi('riot') },
        { text: T({ ja: '重装兵・装甲車も酸と自爆で', en: 'Heavy & APC: use acid' }), icon: hi('heavy') }];
      if (k === 4) return [
        { text: T({ ja: '道が2本。両方を守ろう', en: 'Two roads: guard both' }), icon: function (c, x, y) { c.strokeStyle = '#ced4da'; c.lineWidth = 3; c.beginPath(); c.moveTo(x - 10, y + 12); c.lineTo(x, y); c.lineTo(x + 10, y + 12); c.moveTo(x, y); c.lineTo(x, y - 12); c.stroke(); } },
        { text: T({ ja: '火炎兵：近くを焼く。力で押さえろ', en: 'Flamer burns; use STR' }), icon: hi('fire') },
        { text: T({ ja: '狙撃手：強いゾンビを狙う。速で倒せ', en: 'Sniper: use SPD' }), icon: hi('snp') }];
      return [{ text: T({ ja: '最後の検問所。全部の敵が来る', en: 'Final checkpoint: everything comes' }), icon: function (c, x, y) { c.fillStyle = '#4c5a38'; c.fillRect(x - 14, y - 8, 28, 16); c.fillStyle = '#222'; c.fillRect(x - 3, y - 3, 6, 6); c.fillRect(x, y - 1, 12, 2); } }];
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
    meatIcon: function (c, x, y, k) { c.save(); c.translate(x, y); c.scale(k, k); c.rotate(-0.6); c.fillStyle = '#efe4d0'; c.fillRect(-1.5, 2, 3, 8); c.beginPath(); c.arc(-2, 10, 2.2, 0, 6.283); c.arc(2, 10, 2.2, 0, 6.283); c.fill(); var g = c.createRadialGradient(-2, -3, 1, 0, -1, 8); g.addColorStop(0, '#e8735a'); g.addColorStop(1, '#8f2a1c'); c.fillStyle = g; c.beginPath(); c.ellipse(0, -1, 6.5, 7.5, 0, 0, 6.283); c.fill(); c.restore(); },
    roarIcon: function (c, x, y, k) { c.save(); c.translate(x, y); c.scale(k, k); c.strokeStyle = '#ff8787'; c.lineWidth = 2.2; for (var i = 0; i < 3; i++) { c.globalAlpha = 1 - i * 0.28; c.beginPath(); c.arc(-6, 0, 5 + i * 5, -0.8, 0.8); c.stroke(); } c.globalAlpha = 1; c.fillStyle = '#ff8787'; c.beginPath(); c.arc(-9, 0, 3.5, 0, 6.283); c.fill(); c.restore(); },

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
    blit: function (c, im, col, r, dx, dy, d) {
      if (r <= 4) { c.drawImage(im, col * CELL, r * CELL, CELL, CELL, dx, dy, d, d); return; }
      c.save(); c.translate(dx + d, dy); c.scale(-1, 1); c.drawImage(im, col * CELL, (8 - r) * CELL, CELL, CELL, 0, 0, d, d); c.restore();
    },
    spr: function (c, name, kind, x, y, ang, col, k) { var im = SPR[name]; if (!im || !im.complete || !im.naturalWidth) return; var sd = SD[kind], d = sd[0] * (k || 1) * SK; this.blit(c, im, col, this.row(ang), x - d / 2, y - d * sd[1], d); },
    icon: function (c, name, x, y, size, col, ang) { var im = SPR[name]; if (!im || !im.naturalWidth) return; this.blit(c, im, col || 0, this.row(ang === undefined ? Math.PI / 2 : ang), x - size / 2, y - size * 0.6, size); },
    // 影：光は左上から。影は右下へ少しのびる
    shadow: function (c, x, y, rx) { rx *= SK; var g = c.createRadialGradient(x + 2.5, y + 1.5, 0, x + 2.5, y + 1.5, rx * 1.25); g.addColorStop(0, 'rgba(0,0,0,.42)'); g.addColorStop(0.6, 'rgba(0,0,0,.22)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.beginPath(); c.ellipse(x + 2.5, y + 1.5, rx * 1.25, rx * 0.6, 0.25, 0, 6.283); c.fill(); },
    frame: function (ph) { return Math.floor(((ph / 6.283 * 8) % 8 + 8) % 8); },

    // ---- 地面の材質を1ドットずつ塗る（草・土・アスファルト・縁石・歩道・コンクリ・砂利）。ノイズで自然なむらを出す ----
    THEME: {
      town: { grass: [[72, 86, 48], [96, 108, 58], [118, 104, 68]], side: 'walk', lot: null, asph: [74, 76, 80] },
      park: { grass: [[58, 92, 44], [84, 118, 56], [104, 112, 62]], side: 'gravel', lot: null, asph: [80, 80, 82] },
      hosp: { grass: [[70, 96, 52], [92, 116, 62], [110, 112, 70]], side: 'walk', lot: [92, 94, 98], asph: [70, 72, 76] },
      mall: { grass: [[72, 92, 52], [92, 110, 60], [110, 108, 70]], side: 'walk', lot: [84, 86, 90], asph: [62, 64, 68] },
      base: { grass: [[120, 108, 78], [140, 126, 90], [104, 96, 70]], side: 'gravel', lot: null, asph: [86, 84, 80] }
    },
    paintBase: function (W, H, GK, th) {
      var cv = document.createElement('canvas'); cv.width = W; cv.height = H; var g = cv.getContext('2d');
      var img = g.createImageData(W, H), px = img.data, TH = this.THEME[th], i = 0;
      // 道までの距離を粗い格子で先に計算しておく（速くするため）
      var CS = 2, cw = Math.ceil(VW / CS) + 2, ch = Math.ceil(VWH / CS) + 2, dg = new Float32Array(cw * ch);
      for (var gy = 0; gy < ch; gy++) for (var gx = 0; gx < cw; gx++) dg[gy * cw + gx] = roadDist(gx * CS, gy * CS);
      var rdAt = function (x, y) { var fx = x / CS, fy = y / CS, x0 = Math.min(cw - 2, Math.floor(fx)), y0 = Math.min(ch - 2, Math.floor(fy)), ax = fx - x0, ay = fy - y0; return (dg[y0 * cw + x0] * (1 - ax) + dg[y0 * cw + x0 + 1] * ax) * (1 - ay) + (dg[(y0 + 1) * cw + x0] * (1 - ax) + dg[(y0 + 1) * cw + x0 + 1] * ax) * ay; };
      for (var py = 0; py < H; py++) {
        var y = py / GK;
        for (var pxx = 0; pxx < W; pxx++, i += 4) {
          var x = pxx / GK, rd = rdAt(x, y), n = fbm(x * 0.06, y * 0.06), n2 = vn(x * 0.9, y * 0.9), gr = Math.random(), r, gg, b;
          if (rd < 15.2) { // アスファルト：細かい骨材＋走ってできたうっすらした筋
            var a = TH.asph, k = 0.86 + n * 0.22 + (gr - 0.5) * 0.16 + (n2 - 0.5) * 0.06; if (rd > 6 && rd < 10) k *= 0.96;
            r = a[0] * k; gg = a[1] * k; b = a[2] * k;
          } else if (rd < 17.6) { // 縁石：光の当たる面は明るく
            var cs = 1.25 - (rd - 15.2) / 2.4 * 0.35 + (gr - 0.5) * 0.08; r = 150 * cs; gg = 150 * cs; b = 146 * cs;
          } else if (rd < 26 && TH.side === 'walk') { // 歩道：タイルの目地
            var tx = (x + y * 0.0) % 7, ty = (y) % 7, joint = (tx < 0.45 || ty < 0.45) ? 0.78 : 1, ks = (0.9 + n * 0.16 + (gr - 0.5) * 0.1) * joint;
            r = 168 * ks; gg = 164 * ks; b = 156 * ks;
          } else if (rd < 24 && TH.side === 'gravel') { // 砂利道
            var kg = 0.75 + gr * 0.45 + n * 0.1; r = 140 * kg; gg = 130 * kg; b = 112 * kg;
          } else if (TH.lot) { // 駐車場・広場のコンクリート／アスファルト
            var kl = 0.88 + n * 0.2 + (gr - 0.5) * 0.12; r = TH.lot[0] * kl; gg = TH.lot[1] * kl; b = TH.lot[2] * kl;
          } else { // 草地・土：3色をノイズで混ぜ、草の細かい筋
            var c0 = TH.grass[0], c1 = TH.grass[1], c2 = TH.grass[2], m1 = Math.min(1, Math.max(0, (n - 0.35) * 2.2)), m2 = Math.min(1, Math.max(0, (fbm(x * 0.03 + 50, y * 0.03 + 9) - 0.55) * 3));
            var blade = (vn(x * 3.2, y * 1.1) - 0.5) * 0.22 + (gr - 0.5) * 0.18;
            r = (c0[0] + (c1[0] - c0[0]) * m1) * (1 - m2) + c2[0] * m2; gg = (c0[1] + (c1[1] - c0[1]) * m1) * (1 - m2) + c2[1] * m2; b = (c0[2] + (c1[2] - c0[2]) * m1) * (1 - m2) + c2[2] * m2;
            r *= 1 + blade; gg *= 1 + blade; b *= 1 + blade;
            if (rd < 21) { var ao = 0.75 + (rd - 17.6) / 3.4 * 0.25; r *= ao; gg *= ao; b *= ao; } // 縁石ぞいのかげり
          }
          px[i] = r; px[i + 1] = gg; px[i + 2] = b; px[i + 3] = 255;
        }
      }
      g.putImageData(img, 0, 0); return cv;
    },
    // 小物を描く道具
    P: {
      shade: function (g, x, y, rx, ry, a, rot) { var gr = g.createRadialGradient(x, y, 0, x, y, rx); gr.addColorStop(0, 'rgba(0,0,0,' + a + ')'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.save(); g.translate(x, y); g.rotate(rot || 0.25); g.scale(1, ry / rx); g.translate(-x, -y); g.fillStyle = gr; g.beginPath(); g.arc(x, y, rx, 0, 6.283); g.fill(); g.restore(); },
      tree: function (g, x, y, r, hue) { // 木：葉のかたまりを重ね、左上を明るく、右下を暗く
        this.shade(g, x + r * 0.55, y + r * 0.45, r * 1.25, r * 0.9, 0.5);
        var cl = [], i, n = 7 + Math.floor(srnd() * 4);
        for (i = 0; i < n; i++) { var a = srnd() * 6.283, d = srnd() * r * 0.55; cl.push([x + Math.cos(a) * d, y + Math.sin(a) * d, r * (0.42 + srnd() * 0.3)]); }
        cl.sort(function (p, q) { return (p[0] + p[1]) - (q[0] + q[1]); });
        var base = hue || [52, 82, 40];
        cl.forEach(function (c) {
          var gr = g.createRadialGradient(c[0] - c[2] * 0.4, c[1] - c[2] * 0.45, c[2] * 0.1, c[0], c[1], c[2]);
          gr.addColorStop(0, 'rgb(' + (base[0] + 60) + ',' + (base[1] + 62) + ',' + (base[2] + 30) + ')'); gr.addColorStop(0.55, 'rgb(' + base[0] + ',' + base[1] + ',' + base[2] + ')'); gr.addColorStop(1, 'rgb(' + (base[0] * 0.45 | 0) + ',' + (base[1] * 0.5 | 0) + ',' + (base[2] * 0.45 | 0) + ')');
          g.fillStyle = gr; g.beginPath(); g.arc(c[0], c[1], c[2], 0, 6.283); g.fill();
        });
        for (i = 0; i < 70; i++) { var a2 = srnd() * 6.283, d2 = Math.sqrt(srnd()) * r * 0.95, lx = x + Math.cos(a2) * d2, ly = y + Math.sin(a2) * d2, lit = (lx - x) + (ly - y) < 0; g.fillStyle = lit ? 'rgba(200,230,140,' + (0.15 + srnd() * 0.25) + ')' : 'rgba(10,25,8,' + (0.15 + srnd() * 0.25) + ')'; g.beginPath(); g.ellipse(lx, ly, 1 + srnd() * 1.4, 0.7, srnd() * 3, 0, 6.283); g.fill(); }
      },
      bush: function (g, x, y, r) { this.tree(g, x, y, r, [62, 88, 44]); },
      car: function (g, x, y, ang, col, wreck, kind) { // 車を真上から：ボディの光沢、ガラス、タイヤ、影
        var L = kind === 'van' ? 30 : 26, Wd = kind === 'van' ? 13 : 12;
        g.save(); g.translate(x, y);
        this.shade(g, 3.5, 3, L * 0.62, Wd * 0.75, 0.55, ang);
        g.rotate(ang);
        g.fillStyle = '#151515'; [[-L * 0.32, -Wd / 2 - 0.8], [L * 0.28, -Wd / 2 - 0.8], [-L * 0.32, Wd / 2 - 1.4], [L * 0.28, Wd / 2 - 1.4]].forEach(function (p) { g.fillRect(p[0] - 2.6, p[1], 5.2, 2.2); });
        var body = g.createLinearGradient(0, -Wd / 2, 0, Wd / 2); body.addColorStop(0, shadeC(col, 1.35)); body.addColorStop(0.45, col); body.addColorStop(1, shadeC(col, 0.55));
        g.fillStyle = body; rr(g, -L / 2, -Wd / 2, L, Wd, 3.6); g.fill();
        g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 0.5; g.stroke();
        if (kind === 'van') { g.fillStyle = shadeC(col, 1.12); rr(g, -L * 0.42, -Wd / 2 + 1.4, L * 0.62, Wd - 2.8, 1.5); g.fill(); g.fillStyle = 'rgba(25,35,45,.92)'; rr(g, L * 0.22, -Wd / 2 + 1.5, L * 0.13, Wd - 3, 1); g.fill(); }
        else {
          var gl = g.createLinearGradient(-L * 0.1, -Wd / 2, L * 0.25, Wd / 2); gl.addColorStop(0, 'rgba(120,150,175,.95)'); gl.addColorStop(0.5, 'rgba(25,35,45,.95)'); gl.addColorStop(1, 'rgba(60,80,100,.95)');
          g.fillStyle = gl; rr(g, L * 0.08, -Wd / 2 + 1.4, L * 0.16, Wd - 2.8, 1.2); g.fill(); // フロントガラス
          g.fillStyle = 'rgba(25,35,45,.9)'; rr(g, -L * 0.36, -Wd / 2 + 1.6, L * 0.1, Wd - 3.2, 1); g.fill(); // リアガラス
          g.fillStyle = shadeC(col, 1.12); rr(g, -L * 0.26, -Wd / 2 + 1.6, L * 0.34, Wd - 3.2, 1.6); g.fill(); // 屋根
          g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(-L * 0.24, -Wd / 2 + 2, L * 0.3, 1.1);
        }
        g.fillStyle = '#e9ecef'; g.fillRect(L / 2 - 1.3, -Wd / 2 + 1.2, 1.3, 2); g.fillRect(L / 2 - 1.3, Wd / 2 - 3.2, 1.3, 2);
        g.fillStyle = '#a61e1e'; g.fillRect(-L / 2, -Wd / 2 + 1.2, 1, 2); g.fillRect(-L / 2, Wd / 2 - 3.2, 1, 2);
        if (kind === 'amb') { g.fillStyle = '#e03131'; g.fillRect(-L * 0.1, -1, 6, 2); g.fillRect(-L * 0.1 + 2, -3, 2, 6); g.fillStyle = 'rgba(220,50,50,.9)'; g.fillRect(-L / 2 + 1, -Wd / 2, L - 2, 1.2); }
        if (kind === 'police') { g.fillStyle = '#111'; g.fillRect(-L * 0.08, -Wd / 2 + 1.6, L * 0.1, Wd - 3.2); g.fillStyle = '#e03131'; g.fillRect(-L * 0.06, -Wd / 2 + 2, 1.6, (Wd - 4) / 2); g.fillStyle = '#1c7ed6'; g.fillRect(-L * 0.06, 0, 1.6, (Wd - 4) / 2); }
        if (wreck) { // 焼けこげ・割れたガラス
          var bg = g.createRadialGradient(0, 0, 1, 0, 0, L * 0.5); bg.addColorStop(0, 'rgba(15,10,8,.85)'); bg.addColorStop(1, 'rgba(15,10,8,0)'); g.fillStyle = bg; g.fillRect(-L / 2, -Wd / 2, L, Wd);
          g.fillStyle = 'rgba(200,220,230,.6)'; for (var s2 = 0; s2 < 8; s2++) g.fillRect((srnd() - 0.5) * L * 1.3, (srnd() - 0.5) * Wd * 1.8, 0.8, 0.8);
        }
        g.restore();
      },
      house: function (g, x, y, w, h, col, ruined) { // 家：寄せ棟の屋根。左上の面は明るく
        this.shade(g, x + w * 0.62, y + h * 0.62, Math.max(w, h) * 0.75, Math.min(w, h) * 0.6, 0.55);
        var x0 = x - w / 2, y0 = y - h / 2, r = Math.min(w, h) * 0.5;
        var face = function (pts, k) { g.fillStyle = shadeC(col, k); g.beginPath(); pts.forEach(function (p, i) { g[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); g.closePath(); g.fill(); };
        var ridgeA = w > h ? [x0 + r, y] : [x, y0 + r], ridgeB = w > h ? [x0 + w - r, y] : [x, y0 + h - r];
        face([[x0, y0], [x0 + w, y0], ridgeB, ridgeA], 1.18);           // 北の面（明るい）
        face([[x0, y0], ridgeA, [x0, y0 + h]], w > h ? 1.0 : 1.25);      // 西
        face([[x0 + w, y0], [x0 + w, y0 + h], ridgeB], w > h ? 0.72 : 0.6); // 東（暗い）
        face([[x0, y0 + h], ridgeA, ridgeB, [x0 + w, y0 + h]], 0.68);    // 南（暗い）
        g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 0.4; for (var t = 2; t < Math.max(w, h); t += 2.2) { g.beginPath(); if (w > h) { g.moveTo(x0, y0 + t); g.lineTo(x0 + w, y0 + t); } else { g.moveTo(x0 + t, y0); g.lineTo(x0 + t, y0 + h); } g.stroke(); }
        g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(ridgeA[0], ridgeA[1]); g.lineTo(ridgeB[0], ridgeB[1]); g.stroke();
        g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 0.6; g.strokeRect(x0, y0, w, h);
        g.fillStyle = '#5c4a42'; g.fillRect(x0 + w * 0.7, y0 + h * 0.22, 3, 4); g.fillStyle = '#2b2320'; g.fillRect(x0 + w * 0.7 + 0.6, y0 + h * 0.22 + 0.6, 1.8, 1.8);
        if (ruined) { var hx = x0 + w * (0.3 + srnd() * 0.3), hy = y0 + h * (0.3 + srnd() * 0.3); g.fillStyle = '#16110d'; g.beginPath(); for (var k = 0; k < 9; k++) { var a = k / 9 * 6.283, d = 3 + srnd() * 4; g[k ? 'lineTo' : 'moveTo'](hx + Math.cos(a) * d, hy + Math.sin(a) * d); } g.fill(); g.strokeStyle = '#6b4b2a'; g.lineWidth = 0.6; for (k = 0; k < 5; k++) { g.beginPath(); g.moveTo(hx - 5, hy - 4 + k * 2); g.lineTo(hx + 5, hy - 3 + k * 2); g.stroke(); } }
      },
      grave: function (g, x, y) { // 墓穴：掘り返した穴（奥は暗い）＋土の山＋割れた墓石
        var hole = g.createRadialGradient(x - 1, y - 1, 1, x, y + 1, 10); hole.addColorStop(0, '#0c0806'); hole.addColorStop(0.55, '#2a1c11'); hole.addColorStop(0.85, '#5a4128'); hole.addColorStop(1, 'rgba(90,65,40,0)');
        g.fillStyle = hole; g.beginPath(); g.ellipse(x, y + 1, 11, 7, 0, 0, 6.283); g.fill();
        g.fillStyle = 'rgba(0,0,0,.5)'; g.beginPath(); g.ellipse(x - 0.8, y + 0.2, 6, 3.6, 0, 0, 6.283); g.fill();
        for (var i = 0; i < 26; i++) { var a = 0.2 + srnd() * 2.6, d = 9 + srnd() * 5; g.fillStyle = srnd() < 0.5 ? 'rgba(110,84,52,.9)' : 'rgba(70,52,32,.9)'; g.beginPath(); g.arc(x + Math.cos(a) * d * 1.2, y + 1 + Math.sin(a) * d * 0.7, 0.6 + srnd() * 1.4, 0, 6.283); g.fill(); }
        this.shade(g, x + 3, y - 10, 5, 3, 0.45);
        var sg = g.createLinearGradient(x - 3.5, 0, x + 3.5, 0); sg.addColorStop(0, '#a19d95'); sg.addColorStop(1, '#5f5c57');
        g.fillStyle = sg; g.beginPath(); g.moveTo(x - 3.6, y - 6); g.lineTo(x - 3.6, y - 13); g.quadraticCurveTo(x, y - 17, x + 3.6, y - 13); g.lineTo(x + 3.6, y - 6); g.closePath(); g.fill();
        g.fillStyle = '#4b4843'; g.fillRect(x - 3.6, y - 6.6, 7.2, 1.4);
        g.strokeStyle = 'rgba(20,20,20,.6)'; g.lineWidth = 0.4; g.beginPath(); g.moveTo(x - 1, y - 15); g.lineTo(x + 0.6, y - 11.5); g.lineTo(x - 0.4, y - 9); g.stroke();
        g.fillStyle = 'rgba(40,40,40,.55)'; g.fillRect(x - 1.8, y - 12, 3.6, 0.5); g.fillRect(x - 1.4, y - 10.6, 2.8, 0.5);
      },
      tomb: function (g, x, y) { this.shade(g, x + 3, y + 1, 5, 3, 0.4); var sg = g.createLinearGradient(x - 3, 0, x + 3, 0); sg.addColorStop(0, '#b0aca4'); sg.addColorStop(1, '#6b6862'); g.fillStyle = sg; g.beginPath(); g.moveTo(x - 3, y); g.lineTo(x - 3, y - 6); g.quadraticCurveTo(x, y - 9, x + 3, y - 6); g.lineTo(x + 3, y); g.closePath(); g.fill(); g.fillStyle = 'rgba(80,100,60,.4)'; g.fillRect(x - 3, y - 1, 6, 1); },
      sandbags: function (g, x, y, w, ang) { g.save(); g.translate(x, y); g.rotate(ang || 0); this.shade(g, 2, 3, w * 0.6, 5, 0.45); for (var r2 = 0; r2 < 2; r2++) for (var sx = -w / 2 + (r2 ? 3 : 0); sx < w / 2 - 2; sx += 6) { var gg = g.createLinearGradient(0, -3 - r2 * 3, 0, 2 - r2 * 3); gg.addColorStop(0, '#c2ad7c'); gg.addColorStop(1, '#6e6142'); g.fillStyle = gg; g.beginPath(); g.ellipse(sx + 3, -r2 * 3.2, 3.4, 2.4, 0, 0, 6.283); g.fill(); g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 0.4; g.stroke(); } g.restore(); },
      barrel: function (g, x, y, col) { this.shade(g, x + 2, y + 2, 4.5, 3, 0.45); var gg = g.createRadialGradient(x - 1.2, y - 1.2, 0.5, x, y, 3.6); gg.addColorStop(0, shadeC(col, 1.4)); gg.addColorStop(1, shadeC(col, 0.6)); g.fillStyle = gg; g.beginPath(); g.arc(x, y, 3.4, 0, 6.283); g.fill(); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 0.5; g.beginPath(); g.arc(x, y, 2.3, 0, 6.283); g.stroke(); },
      crate: function (g, x, y, s) { this.shade(g, x + 3, y + 3, s * 0.8, s * 0.6, 0.45); g.fillStyle = '#8a6a3e'; g.fillRect(x - s / 2, y - s / 2, s, s); g.fillStyle = '#a07c4a'; g.fillRect(x - s / 2, y - s / 2, s, s * 0.25); g.strokeStyle = 'rgba(40,25,10,.6)'; g.lineWidth = 0.5; g.strokeRect(x - s / 2, y - s / 2, s, s); g.beginPath(); g.moveTo(x - s / 2, y - s / 2); g.lineTo(x + s / 2, y + s / 2); g.stroke(); },
      tent: function (g, x, y, w, h) { this.shade(g, x + 5, y + 4, w * 0.7, h * 0.6, 0.5); var x0 = x - w / 2, y0 = y - h / 2; g.fillStyle = '#5a6440'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + w, y0); g.lineTo(x0 + w, y); g.lineTo(x0, y); g.fill(); g.fillStyle = '#3e462c'; g.beginPath(); g.moveTo(x0, y); g.lineTo(x0 + w, y); g.lineTo(x0 + w, y0 + h); g.lineTo(x0, y0 + h); g.fill(); g.strokeStyle = 'rgba(255,255,255,.15)'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(x0, y); g.lineTo(x0 + w, y); g.stroke(); },
      lamp: function (g, x, y) { this.shade(g, x + 4, y + 3, 6, 1.6, 0.3, 0.6); g.fillStyle = '#3d4247'; g.beginPath(); g.arc(x, y, 1.6, 0, 6.283); g.fill(); g.strokeStyle = '#4c5258'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 6, y - 4); g.stroke(); g.fillStyle = '#e8e2c8'; g.beginPath(); g.ellipse(x - 6.5, y - 4.3, 1.6, 1, 0, 0, 6.283); g.fill(); },
      pond: function (g, x, y, rx, ry) { var gg = g.createRadialGradient(x - rx * 0.3, y - ry * 0.3, 2, x, y, rx); gg.addColorStop(0, '#5b7f8f'); gg.addColorStop(0.7, '#2f4a56'); gg.addColorStop(1, '#22333a'); g.fillStyle = '#5d6b46'; g.beginPath(); g.ellipse(x, y, rx + 3, ry + 3, 0, 0, 6.283); g.fill(); g.fillStyle = gg; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 6.283); g.fill(); g.strokeStyle = 'rgba(220,235,240,.25)'; g.lineWidth = 0.6; for (var i = 0; i < 4; i++) { g.beginPath(); g.ellipse(x + (srnd() - 0.5) * rx, y + (srnd() - 0.5) * ry, 4 + srnd() * 5, 1.2, 0, 0, 6.283); g.stroke(); } for (i = 0; i < 18; i++) { var a = srnd() * 6.283; g.strokeStyle = 'rgba(60,90,40,.9)'; g.beginPath(); g.moveTo(x + Math.cos(a) * rx, y + Math.sin(a) * ry); g.lineTo(x + Math.cos(a) * rx + (srnd() - 0.5) * 2, y + Math.sin(a) * ry - 3); g.stroke(); } },
      bench: function (g, x, y, ang) { g.save(); g.translate(x, y); g.rotate(ang); this.shade(g, 2, 2, 8, 3, 0.4); g.fillStyle = '#7a5532'; for (var i = 0; i < 3; i++) g.fillRect(-7, -2.4 + i * 1.6, 14, 1.2); g.fillStyle = '#2b2b2b'; g.fillRect(-6, -3, 1, 6); g.fillRect(5, -3, 1, 6); g.restore(); },
      wire: function (g, x1, y1, x2, y2) { g.strokeStyle = 'rgba(40,40,40,.8)'; g.lineWidth = 0.4; var n = Math.hypot(x2 - x1, y2 - y1) / 2.5; for (var i = 0; i < n; i++) { var k = i / n, cx = x1 + (x2 - x1) * k, cy = y1 + (y2 - y1) * k; g.beginPath(); g.ellipse(cx, cy, 1.6, 1.4, 0, 0, 6.283); g.stroke(); } g.fillStyle = '#3a3a3a'; g.fillRect(x1 - 0.6, y1 - 3, 1.2, 4); g.fillRect(x2 - 0.6, y2 - 3, 1.2, 4); },
      trash: function (g, x, y) { for (var i = 0; i < 4; i++) { g.fillStyle = ['rgba(230,230,225,.8)', 'rgba(180,60,50,.7)', 'rgba(60,90,140,.7)', 'rgba(200,180,120,.7)'][i]; g.save(); g.translate(x + (srnd() - 0.5) * 8, y + (srnd() - 0.5) * 6); g.rotate(srnd() * 3); g.fillRect(-1.5, -1, 3, 2); g.restore(); } }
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
      var s = this, th = s.st.theme, R = srnd, i, x, y, Pd = this.P;
      g.drawImage(s.paintBase(Math.ceil(VW * GK), Math.ceil(VWH * GK), GK, th), 0, 0, VW, VWH);
      // 道の白線・センターライン（かすれ）、マンホール、ひび、油じみ、タイヤ跡
      PATHS.forEach(function (P) {
        g.save(); g.strokeStyle = th === 'base' ? 'rgba(230,230,220,.0)' : 'rgba(235,205,95,.62)'; g.lineWidth = 1.1; g.setLineDash([6, 6]); g.beginPath(); P.pts.forEach(function (p, i) { g[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); g.stroke(); g.restore();
        g.save(); g.strokeStyle = 'rgba(235,235,230,.35)'; g.lineWidth = 0.7; [-13, 13].forEach(function (o) { P.segs.forEach(function (sg, i) { var nx = -Math.sin(sg.ang) * o, ny = Math.cos(sg.ang) * o, ux = Math.cos(sg.ang), uy = Math.sin(sg.ang), a0 = i ? 14 : 0, a1 = i < P.segs.length - 1 ? 14 : 0; if (sg.len < a0 + a1 + 4) return; g.beginPath(); g.moveTo(sg.x1 + nx + ux * a0, sg.y1 + ny + uy * a0); g.lineTo(sg.x2 + nx - ux * a1, sg.y2 + ny - uy * a1); g.stroke(); }); }); g.restore();
      });
      for (i = 0; i < 26; i++) { var pi = Math.floor(R() * PATHS.length), p = pathAt(pi, R() * PATHS[pi].total); x = p.x + (R() - 0.5) * 22; y = p.y + (R() - 0.5) * 22; if (roadDist(x, y) > 14) continue;
        if (i % 5 === 0) { g.fillStyle = 'rgba(10,10,10,.28)'; g.beginPath(); g.ellipse(x, y, 4 + R() * 6, 3 + R() * 3, R() * 3, 0, 6.283); g.fill(); }
        else if (i % 7 === 1) { var mg = g.createRadialGradient(x - 1, y - 1, 0.5, x, y, 4); mg.addColorStop(0, '#4d4d4f'); mg.addColorStop(1, '#222'); g.fillStyle = mg; g.beginPath(); g.arc(x, y, 4, 0, 6.283); g.fill(); g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 0.3; for (var k = -3; k <= 3; k += 1.5) { g.beginPath(); g.moveTo(x - 3, y + k); g.lineTo(x + 3, y + k); g.stroke(); } }
        else { g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(x, y); for (var q = 0; q < 6; q++) { x += (R() - 0.5) * 7; y += (R() - 0.5) * 7; g.lineTo(x, y); } g.stroke(); } }
      if (th === 'mall' || th === 'hosp') { // 駐車場の白線
        g.strokeStyle = 'rgba(230,230,225,.45)'; g.lineWidth = 0.8;
        for (y = 50; y < VWH; y += 34) for (x = 8; x < VW; x += 13) { if (roadDist(x, y) < 24 || roadDist(x, y + 14) < 24) continue; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 14); g.stroke(); }
      }
      // 墓穴
      s.spots.forEach(function (o) { if (!o.road) Pd.grave(g, o.x, o.y); });
      // 小物（奥から順に）
      s.props = s.buildProps(th);
      s.props.slice().sort(function (a, b) { return a.y - b.y; }).forEach(function (o) {
        if (o.k === 'house') Pd.house(g, o.x, o.y, 36 + R() * 10, 28 + R() * 8, ['#6b4f45', '#5a5f66', '#7a6a55', '#4f5b4c'][Math.floor(R() * 4)], R() < 0.4);
        else if (o.k === 'car') Pd.car(g, o.x, o.y, o.ang, o.mil ? '#4c5a38' : o.amb ? '#eceef0' : o.col, o.wreck, o.amb ? 'amb' : o.mil ? 'van' : R() < 0.15 ? 'police' : R() < 0.2 ? 'van' : 'car');
        else if (o.k === 'tree') Pd.tree(g, o.x, o.y, o.r, th === 'base' ? [72, 80, 42] : null);
        else if (o.k === 'bush') Pd.bush(g, o.x, o.y, o.r);
        else if (o.k === 'lamp') Pd.lamp(g, o.x, o.y);
        else if (o.k === 'trash') Pd.trash(g, o.x, o.y);
        else if (o.k === 'pond') Pd.pond(g, o.x, o.y, 24, 15);
        else if (o.k === 'bench') Pd.bench(g, o.x, o.y, o.ang);
        else if (o.k === 'tomb') Pd.tomb(g, o.x, o.y);
        else if (o.k === 'barrel') Pd.barrel(g, o.x, o.y, R() < 0.5 ? '#3d5a3a' : '#7a3a20');
        else if (o.k === 'crate') Pd.crate(g, o.x, o.y, 7 + R() * 3);
        else if (o.k === 'tent') Pd.tent(g, o.x, o.y, 30, 20);
        else if (o.k === 'sandbags') Pd.sandbags(g, o.x, o.y, 18 + R() * 8, o.ang);
        else if (o.k === 'wire') Pd.wire(g, o.x - 10, o.y, o.x + 10, o.y + (R() - 0.5) * 6);
      });
      s.paintNest(g, th);
      // 光：左上から夕日、四すみをわずかに暗く
      var lg = g.createLinearGradient(0, 0, VW, VWH); lg.addColorStop(0, 'rgba(255,200,130,.10)'); lg.addColorStop(1, 'rgba(40,30,70,.14)'); g.fillStyle = lg; g.fillRect(0, 0, VW, VWH);
      var vg = g.createRadialGradient(VW / 2, VWH / 2, VWH * 0.35, VW / 2, VWH / 2, VWH * 0.8); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.32)'); g.fillStyle = vg; g.fillRect(0, 0, VW, VWH);
    },
    // 上の「巣」：ステージごとの建物を真上から（屋根・こわれた窓・血・入口の暗がり）
    paintNest: function (g, th) {
      var R = srnd, end = PATHS[0].pts[PATHS[0].pts.length - 1], dx = end[0], H = 32, x;
      var roof = th === 'park' ? '#5f6a62' : th === 'hosp' ? '#c9ccd0' : th === 'mall' ? '#5a5f68' : th === 'base' ? '#6a6750' : '#5f5048';
      var gg = g.createLinearGradient(0, 0, 0, H); gg.addColorStop(0, shadeC(roof, 1.15)); gg.addColorStop(1, shadeC(roof, 0.8)); g.fillStyle = gg; g.fillRect(0, -10, VW, H + 10);
      for (var i = 0; i < 1200; i++) { g.fillStyle = R() < 0.5 ? 'rgba(0,0,0,.12)' : 'rgba(255,255,255,.07)'; g.fillRect(R() * VW, R() * H, 0.6, 0.6); }
      g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 0.5; for (x = 0; x < VW; x += 18) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H - 4); g.stroke(); }
      // 屋上の設備（室外機・水そう）
      for (i = 0; i < 6; i++) { x = 10 + R() * (VW - 20); if (Math.abs(x - dx) < 26) continue; var w = 6 + R() * 6; g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(x + 1.5, 6 + 1.5, w, w * 0.7); g.fillStyle = shadeC('#9aa0a6', 0.9 + R() * 0.3); g.fillRect(x, 6, w, w * 0.7); g.strokeStyle = 'rgba(0,0,0,.3)'; g.strokeRect(x, 6, w, w * 0.7); }
      // 壁のふちと影
      g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(0, H - 4, VW, 3); var sh = g.createLinearGradient(0, H - 1, 0, H + 8); sh.addColorStop(0, 'rgba(0,0,0,.45)'); sh.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = sh; g.fillRect(0, H - 1, VW, 9);
      // 入口（それぞれの道の終わり）
      var ends = {}; PATHS.forEach(function (P) { var e = P.pts[P.pts.length - 1]; ends[e[0]] = e; });
      Object.keys(ends).forEach(function (k) { var e = ends[k], ex = e[0]; var dg = g.createLinearGradient(0, H - 12, 0, H); dg.addColorStop(0, '#050505'); dg.addColorStop(1, '#1a1210'); g.fillStyle = dg; g.fillRect(ex - 15, H - 14, 30, 12); g.fillStyle = 'rgba(120,0,0,.65)'; g.fillRect(ex - 9, H - 6, 4, 8); g.fillRect(ex + 6, H - 10, 2, 12); g.fillStyle = '#3a2a1a'; for (var j = 0; j < 4; j++) { g.save(); g.translate(ex - 18 + R() * 36, H + R() * 4); g.rotate(R() * 3); g.fillRect(-4, -0.8, 8, 1.6); g.restore(); } });
      // 血の手形・しみ
      for (i = 0; i < 10; i++) { g.fillStyle = 'rgba(110,0,0,' + (0.3 + R() * 0.4) + ')'; g.beginPath(); g.ellipse(R() * VW, H - 6 + R() * 10, 1 + R() * 3, 0.8 + R() * 1.5, R() * 3, 0, 6.283); g.fill(); }
      if (th === 'hosp') { g.fillStyle = '#e03131'; g.fillRect(36, 10, 4, 12); g.fillRect(32, 14, 12, 4); g.fillRect(VW - 40, 10, 4, 12); g.fillRect(VW - 44, 14, 12, 4); }
      if (th === 'base') { g.fillStyle = '#3c4430'; g.fillRect(20, 6, 30, 14); g.fillRect(VW - 50, 6, 30, 14); g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 0.6; g.beginPath(); g.arc(35, 13, 4, 0, 6.283); g.stroke(); }
    },
    stamp: function (c, p) {
      var R = Math.random, i;
      if (p.casing) { c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.fillStyle = '#a07a1a'; c.fillRect(-1, -0.45, 2, 0.9); c.fillStyle = '#e0bd4a'; c.fillRect(-1, -0.45, 2, 0.3); c.restore(); return; }
      if (p.scorch) { var sg = c.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.r); sg.addColorStop(0, 'rgba(10,8,6,.85)'); sg.addColorStop(1, 'rgba(10,8,6,0)'); c.fillStyle = sg; c.beginPath(); c.ellipse(p.x, p.y, p.r, p.r * 0.7, 0, 0, 6.283); c.fill(); return; }
      if (p.drop) { c.fillStyle = 'rgba(90,0,0,.6)'; c.beginPath(); c.arc(p.x, p.y, p.r * 0.6, 0, 6.283); c.fill(); return; }
      var col = p.acid ? '80,110,20' : '95,4,6';
      for (i = 0; i < 4; i++) { var bx = p.x + (R() - 0.5) * p.r * 0.8, by = p.y + (R() - 0.5) * p.r * 0.5, br = p.r * (0.45 + R() * 0.45); var g = c.createRadialGradient(bx, by, 0, bx, by, br); g.addColorStop(0, 'rgba(' + (p.acid ? '60,80,10' : '55,0,2') + ',.75)'); g.addColorStop(0.7, 'rgba(' + col + ',.55)'); g.addColorStop(1, 'rgba(' + col + ',0)'); c.fillStyle = g; c.beginPath(); c.ellipse(bx, by, br, br * 0.7, i, 0, 6.283); c.fill(); }
      c.fillStyle = 'rgba(255,150,150,.12)'; c.beginPath(); c.ellipse(p.x - p.r * 0.2, p.y - p.r * 0.15, p.r * 0.25, p.r * 0.12, 0, 0, 6.283); c.fill();
      for (i = 0; i < 7; i++) { var a = R() * 6.283, d = p.r * (1 + R() * 0.9), sz = 0.35 + R() * 0.6; c.fillStyle = 'rgba(' + col + ',.8)'; c.beginPath(); c.ellipse(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d * 0.75, sz * 1.6, sz, a, 0, 6.283); c.fill(); }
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
      var hid = u.ti === 5 && !u.tgt; if (hid) c.globalAlpha = 0.45;
      if (u.hit > 0) c.filter = 'brightness(2.2)';
      var jit = u.ti === 4 && u.swing > 0 ? Math.sin(u.swing * 60) * 1.5 : 0;
      this.spr(c, name, kind, u.x + jit, u.y, u.ang, this.frame(u.ph), k);
      if (u.hit > 0) c.filter = 'none';
      if (u.rise > 0) c.restore();
      c.globalAlpha = 1;
      if (u.burn > 0) this.burnFx(c, u.x, u.y);
      if (u.ti === 2 && u.spitT > 0) { c.fillStyle = 'rgba(169,227,75,.7)'; c.beginPath(); c.arc(u.x + Math.cos(u.ang) * 6, u.y - 18, 4, 0, 6.283); c.fill(); }
      if (u.ti === 3) { var sw = u.fuse > 0 ? 0.5 + 0.5 * Math.sin(E.t * 30) : 0; if (sw) { c.fillStyle = 'rgba(200,240,90,' + (0.35 * sw) + ')'; c.beginPath(); c.arc(u.x, u.y - 18, 15, 0, 6.283); c.fill(); } }
    },
    burnFx: function (c, x, y) { for (var i = 0; i < 3; i++) { var fy = y - 10 - Math.random() * 16, fx = x + (Math.random() - 0.5) * 10; var g = c.createRadialGradient(fx, fy, 0, fx, fy, 5); g.addColorStop(0, 'rgba(255,230,140,.9)'); g.addColorStop(0.5, 'rgba(255,120,30,.6)'); g.addColorStop(1, 'rgba(200,40,0,0)'); c.fillStyle = g; c.beginPath(); c.arc(fx, fy, 5, 0, 6.283); c.fill(); } },
    drawH: function (c, h, E) {
      if (h.k === 'apc') return this.drawApc(c, h, E);
      this.shadow(c, h.x, h.y, 7);
      if (h.k === 'med' && h.healFx > 0) { c.strokeStyle = 'rgba(120,255,160,' + h.healFx + ')'; c.lineWidth = 1.2; c.beginPath(); c.arc(h.x, h.y, h.ht.healR * (1.2 - h.healFx), 0, 6.283); c.stroke(); }
      if (h.k === 'fire') { var bx = h.x - Math.cos(h.ang) * 5, by = h.y - 15 - Math.sin(h.ang) * 3; c.fillStyle = '#7a1c12'; c.beginPath(); rr(c, bx - 3.4, by - 5, 6.8, 10, 2.5); c.fill(); c.fillStyle = '#d9480f'; c.fillRect(bx - 2.2, by - 4, 1.6, 8); }
      if (h.hit > 0) c.filter = 'brightness(1.8)';
      if (h.k === 'civ') { var f = this.frame(h.ph), col = h.held ? 16 + (Math.floor(E.t * 4) % 2) : h.run || h.stun > 0 ? 8 + f : f; this.spr(c, 'civ' + h.v, 'civ', h.x + (h.held || h.stun > 0 ? E.rnd(-0.6, 0.6) : 0), h.y, h.ang, col); }
      else { if (h.held) c.filter = 'sepia(1) saturate(4) hue-rotate(-30deg)'; var aiming = h.shooting, tcol = h.held || h.stun > 0 || h.rl > 0 ? 9 : aiming || h.block ? 8 : this.frame(h.ph); this.spr(c, troopSpr(h.k), 'cop', h.x + (h.held || h.stun > 0 ? E.rnd(-0.6, 0.6) : 0), h.y, h.ang, tcol); }
      c.filter = 'none';
      if (h.k === 'med') { c.fillStyle = '#fff'; c.fillRect(h.x - 3, h.y - 36, 6, 6); c.fillStyle = '#e03131'; c.fillRect(h.x - 0.8, h.y - 35.4, 1.6, 4.8); c.fillRect(h.x - 2.4, h.y - 33.8, 4.8, 1.6); }
      if (h.k === 'riot') { c.save(); c.translate(h.x + Math.cos(h.ang) * 8, h.y - 10 + Math.sin(h.ang) * 5); c.rotate(h.ang + Math.PI / 2); var sg = c.createLinearGradient(-8, 0, 8, 0); sg.addColorStop(0, 'rgba(200,215,230,.55)'); sg.addColorStop(0.5, 'rgba(240,248,255,.75)'); sg.addColorStop(1, 'rgba(160,175,190,.55)'); c.fillStyle = sg; rr(c, -8, -2.2, 16, 4.4, 1.5); c.fill(); c.strokeStyle = 'rgba(30,40,50,.7)'; c.lineWidth = 0.6; c.stroke(); c.restore(); }
      if (h.k === 'snp' && h.tgt && !h.tgt.gone && h.rl <= 0 && h.stun <= 0 && !h.held) { var a = Math.min(1, h.aimT / h.ht.aimT); c.strokeStyle = 'rgba(255,40,40,' + (0.25 + a * 0.6) + ')'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(h.x + Math.cos(h.aim) * 12, h.y - 15); c.lineTo(h.tgt.x, h.tgt.y - 12); c.stroke(); c.fillStyle = 'rgba(255,40,40,.9)'; c.beginPath(); c.arc(h.tgt.x, h.tgt.y - 12, 1.4, 0, 6.283); c.fill(); }
      if (h.stun > 0) { c.fillStyle = 'rgba(255,255,255,.9)'; for (var q = 0; q < 3; q++) { var aa = E.t * 6 + q * 2.1; c.beginPath(); c.arc(h.x + Math.cos(aa) * 6, h.y - 36 + Math.sin(aa) * 2, 1.1, 0, 6.283); c.fill(); } }
      if (h.flash > 0) { var mx = h.x + Math.cos(h.aim) * 16, my = h.y - 19 + Math.sin(h.aim) * 11, mg = c.createRadialGradient(mx, my, 0, mx, my, 7); mg.addColorStop(0, 'rgba(255,250,200,1)'); mg.addColorStop(0.4, 'rgba(255,200,80,.8)'); mg.addColorStop(1, 'rgba(255,150,40,0)'); c.fillStyle = mg; c.beginPath(); c.arc(mx, my, 7, 0, 6.283); c.fill(); }
      if (h.healT > 0) { h.healT -= 1 / 60; c.fillStyle = 'rgba(120,255,160,.85)'; c.fillRect(h.x + 5, h.y - 33, 1.4, 4); c.fillRect(h.x + 3.7, h.y - 31.7, 4, 1.4); }
    },
    drawW: function (c, w, E) {
      var name = w.cop ? 'zcop' : 'walk' + w.v;
      this.shadow(c, w.x, w.y, 7);
      if (w.rise > 0) c.globalAlpha = 1 - w.rise * 0.7;
      if (w.hit > 0) c.filter = 'brightness(2.2)';
      this.spr(c, name, 'walk', w.x, w.y, w.ang, this.frame(w.ph), 0.92);
      c.filter = 'none'; c.globalAlpha = 1;
      if (w.burn > 0) this.burnFx(c, w.x, w.y);
    },
    drawApc: function (c, a, E) { // 装甲車：8輪、角ばった車体、上から見たハッチと砲塔
      var jx = a.hit > 0 ? E.rnd(-1.2, 1.2) : 0, L = 44, Wd = 24, x = a.x + jx, y = a.y - 4;
      c.save(); c.translate(x, y);
      this.P.shade(c, 4, 4, L * 0.65, Wd * 0.7, 0.55, a.ang);
      c.rotate(a.ang);
      c.fillStyle = '#121212'; for (var i = 0; i < 4; i++) { var wx = -L * 0.36 + i * L * 0.24; c.fillRect(wx - 3.4, -Wd / 2 - 2.4, 6.8, 4); c.fillRect(wx - 3.4, Wd / 2 - 1.6, 6.8, 4); }
      var g = c.createLinearGradient(0, -Wd / 2, 0, Wd / 2); g.addColorStop(0, '#7d8d5c'); g.addColorStop(0.5, '#56663e'); g.addColorStop(1, '#333d24');
      c.fillStyle = g; c.beginPath(); c.moveTo(-L / 2, -Wd / 2 + 2); c.lineTo(L / 2 - 7, -Wd / 2); c.lineTo(L / 2, -Wd / 2 + 6); c.lineTo(L / 2, Wd / 2 - 6); c.lineTo(L / 2 - 7, Wd / 2); c.lineTo(-L / 2, Wd / 2 - 2); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 0.7; c.stroke();
      c.strokeStyle = 'rgba(0,0,0,.25)'; c.strokeRect(-L / 2 + 5, -Wd / 2 + 4, L - 16, Wd - 8);
      c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(-L / 2 + 2, -Wd / 2 + 2, L - 10, 2);
      c.fillStyle = '#3c4a2c'; c.beginPath(); c.arc(-L * 0.28, -4, 2.6, 0, 6.283); c.arc(-L * 0.28, 4, 2.6, 0, 6.283); c.fill();
      c.fillStyle = 'rgba(160,200,220,.55)'; c.fillRect(L / 2 - 6, -Wd / 2 + 5, 2.2, Wd - 10);
      c.restore();
      c.save(); c.translate(x - Math.cos(a.ang) * 4, y - 2); c.rotate(a.aim);
      var tg = c.createRadialGradient(-2, -2, 1, 0, 0, 8); tg.addColorStop(0, '#6a7a4c'); tg.addColorStop(1, '#2b3420'); c.fillStyle = tg; c.beginPath(); c.arc(0, 0, 7.5, 0, 6.283); c.fill();
      c.fillStyle = '#111'; c.fillRect(5, -1.4, 18, 2.8); c.fillStyle = '#2a2a2a'; c.fillRect(20, -1.8, 4, 3.6);
      if (a.flash > 0) { var mg = c.createRadialGradient(26, 0, 0, 26, 0, 8); mg.addColorStop(0, 'rgba(255,250,200,1)'); mg.addColorStop(1, 'rgba(255,150,40,0)'); c.fillStyle = mg; c.beginPath(); c.arc(26, 0, 8, 0, 6.283); c.fill(); }
      c.restore();
    },
    drawBody: function (c, b) {
      c.fillStyle = 'rgba(95,0,0,.5)'; c.beginPath(); c.ellipse(b.x + 2, b.y + 2, 5 + b.pool * 8, 3 + b.pool * 5, b.rot, 0, 6.283); c.fill();
      var im = SPR.dead; if (!im.naturalWidth) return; c.save(); c.globalAlpha = Math.min(1, (25 - b.age) / 3); c.translate(b.x, b.y); c.rotate(b.rot); c.drawImage(im, (b.dv || 0) * CELL, 0, CELL, CELL, -22, -22, 44, 44); c.restore();
    },
    draw: function (c, E) {
      var s = this; if (!s.units || !s.st) return;
      c.fillStyle = '#16181b'; c.fillRect(0, 0, 420, 720);
      c.save(); c.beginPath(); c.rect(0, VT, 420, VH); c.clip(); c.translate(0, VT); c.scale(ZM, ZM);
      s.drawGround(c);
      E.outlined(c, T({ ja: 'ゾンビの巣', en: 'ZOMBIE NEST' }), VW - 28, 5, 7, '#c0eb75');
      if (s.sel >= 0) {
        var pulse = 0.5 + 0.5 * Math.sin(E.t * 6), can = s.meat >= ZT[s.sel].cost;
        s.spots.forEach(function (o) { if (o.u || o.road !== (s.sel === 4)) return; c.strokeStyle = can ? 'rgba(169,227,75,' + (0.5 + 0.5 * pulse) + ')' : 'rgba(200,200,200,.4)'; c.lineWidth = 1.6; c.setLineDash([3, 2]); c.beginPath(); c.arc(o.x, o.y, 13 + pulse * 2, 0, 6.283); c.stroke(); c.setLineDash([]); c.fillStyle = 'rgba(169,227,75,' + (0.12 * pulse) + ')'; c.fill();
          if (can) { var rr2 = ZT[s.sel].range; c.strokeStyle = 'rgba(169,227,75,.12)'; c.lineWidth = 1; c.beginPath(); c.arc(o.x, o.y, rr2, 0, 6.283); c.stroke(); } });
      }
      s.acid.forEach(function (a) { var ag = c.createRadialGradient(a.x, a.y, 1, a.x, a.y, a.r); ag.addColorStop(0, 'rgba(180,235,80,' + Math.min(0.55, a.t * 0.25) + ')'); ag.addColorStop(1, 'rgba(120,180,40,0)'); c.fillStyle = ag; c.beginPath(); c.ellipse(a.x, a.y, a.r, a.r * 0.7, 0, 0, 6.283); c.fill(); });
      s.bodies.forEach(function (b) { s.drawBody(c, b); });
      var ents = [];
      s.units.forEach(function (u) { ents.push({ y: u.y, u: u }); });
      s.hums.forEach(function (h) { ents.push({ y: h.y, h: h }); });
      s.wands.forEach(function (w) { ents.push({ y: w.y, w: w }); });
      ents.sort(function (a, b) { return a.y - b.y; });
      ents.forEach(function (e) { if (e.u) s.drawUnit(c, e.u, E); else if (e.h) s.drawH(c, e.h, E); else s.drawW(c, e.w, E); });
      s.globs.forEach(function (g) { var k = g.t / g.dur, x = g.x + (g.tx - g.x) * k, y = g.y + (g.ty - g.y) * k - Math.sin(k * Math.PI) * 22; c.fillStyle = '#b5e655'; c.beginPath(); c.arc(x, y, 2.4, 0, 6.283); c.fill(); c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(g.x + (g.tx - g.x) * k, g.y + 14 + (g.ty - g.y) * k, 2, 1, 0, 0, 6.283); c.fill(); });
      s.tracers.forEach(function (t) { c.strokeStyle = 'rgba(255,230,140,' + Math.min(1, t.life * 14) + ')'; c.lineWidth = t.w * 0.7; c.beginPath(); c.moveTo(t.x1, t.y1); c.lineTo(t.x2, t.y2); c.stroke(); });
      c.globalCompositeOperation = 'lighter';
      s.flames.forEach(function (f) { var k = f.life / f.max, fg = c.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r + 2); fg.addColorStop(0, 'rgba(255,240,170,' + (0.8 * k) + ')'); fg.addColorStop(0.5, 'rgba(255,130,30,' + (0.6 * k) + ')'); fg.addColorStop(1, 'rgba(180,30,0,0)'); c.fillStyle = fg; c.beginPath(); c.arc(f.x, f.y, f.r + 2, 0, 6.283); c.fill(); });
      c.globalCompositeOperation = 'source-over';
      s.parts.forEach(function (p) { c.globalAlpha = Math.min(1, p.life * 2.5); c.fillStyle = p.c; c.fillRect(p.x, p.y - 6, p.sz * 0.6, p.sz * 0.6); }); c.globalAlpha = 1;
      s.gas.forEach(function (g) { var k = g.t / 1.4; c.fillStyle = 'rgba(160,200,70,' + (0.45 * (1 - k)) + ')'; c.beginPath(); c.arc(g.x, g.y - 6, g.r * (0.4 + k * 0.7), 0, 6.283); c.fill(); });
      s.smoke.forEach(function (m) { var sg = c.createRadialGradient(m.x, m.y - 10, 0, m.x, m.y - 10, m.r); sg.addColorStop(0, 'rgba(60,60,64,' + m.a + ')'); sg.addColorStop(1, 'rgba(60,60,64,0)'); c.fillStyle = sg; c.beginPath(); c.arc(m.x, m.y - 10, m.r, 0, 6.283); c.fill(); });
      c.fillStyle = 'rgba(255,235,200,.35)'; s.dust.forEach(function (d) { c.fillRect(d.x, d.y, 0.6, 0.6); });
      s.units.forEach(function (u) {
        var top = u.y - SD[ZSPR[u.ti]][0] * 0.9 * SK;
        if (u.hp < u.max) { c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(u.x - 8, top, 16, 2); c.fillStyle = '#82c91e'; c.fillRect(u.x - 8, top, 16 * Math.max(0, u.hp / u.max), 2); }
        for (var l = 1; l < u.lv; l++) { c.fillStyle = '#ffd43b'; c.beginPath(); var cx = u.hx - 4 + (l - 1) * 8, cy = u.hy + 8; c.moveTo(cx - 3, cy + 2); c.lineTo(cx, cy - 1); c.lineTo(cx + 3, cy + 2); c.lineTo(cx + 3, cy + 3.5); c.lineTo(cx, cy + 0.5); c.lineTo(cx - 3, cy + 3.5); c.fill(); }
      });
      s.hums.forEach(function (h) {
        var top = h.y - (h.k === 'apc' ? 30 : 39);
        if (h.hp < h.max) { var bw = h.k === 'apc' ? 36 : 14; c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(h.x - bw / 2, top, bw, 2); c.fillStyle = '#ff6b6b'; c.fillRect(h.x - bw / 2, top, bw * Math.max(0, h.hp / h.max), 2); }
        if (h.rl > 0 && h.k !== 'snp') E.outlined(c, T({ ja: 'リロード', en: 'RELOAD' }), h.x, top - 5, 6, '#ffd43b');
        var wc = CLS[WEAK[h.ht.c]].col; c.fillStyle = 'rgba(0,0,0,.6)'; c.beginPath(); c.arc(h.x + (h.k === 'apc' ? 22 : 10), top + 1, 2.9, 0, 6.283); c.fill(); c.fillStyle = wc; c.beginPath(); c.arc(h.x + (h.k === 'apc' ? 22 : 10), top + 1, 2.2, 0, 6.283); c.fill(); // 弱点の色
      });
      s.wands.forEach(function (w) { if (w.hp < w.max) { c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(w.x - 6, w.y - 36, 12, 1.6); c.fillStyle = '#82c91e'; c.fillRect(w.x - 6, w.y - 36, 12 * Math.max(0, w.hp / w.max), 1.6); } });
      var ru = s.pop || (s.ring && s.ring.u); if (ru && !ru.gone) { var rr3 = ru.t.range * LV.range[ru.lv - 1]; c.strokeStyle = 'rgba(169,227,75,.6)'; c.lineWidth = 1; c.setLineDash([4, 3]); c.beginPath(); c.arc(ru.hx, ru.hy, rr3, 0, 6.283); c.stroke(); c.setLineDash([]); c.fillStyle = 'rgba(169,227,75,.06)'; c.fill(); }
      c.restore();
      if (s.roar > 0) { c.fillStyle = 'rgba(90,0,0,' + (0.18 * s.roar / ROAR_T) + ')'; c.fillRect(0, VT, 420, VH); }
      if (s.isBreak() && s.breakT > 0) E.outlined(c, T({ ja: '次の波まで ', en: 'Next wave in ' }) + Math.ceil(s.breakT) + T({ ja: '秒', en: 's' }), 210, BAR - 16, 14, '#fff');
      s.drawLegend(c);
      s.drawPop(c, E);
      s.drawBar(c, E);
    },
    drawPop: function (c, E) {
      var s = this, u = s.pop; if (!u || u.gone) { s.pop = null; return; }
      var b = s.popBtns(), box = b[2], uc = s.upCost(u);
      c.fillStyle = 'rgba(12,14,18,.92)'; rr(c, box.x - 4, box.y, box.w + 8, box.h + 4, 10); c.fill(); c.strokeStyle = 'rgba(169,227,75,.6)'; c.lineWidth = 1.5; c.stroke();
      E.outlined(c, T(u.t.n) + ' Lv' + u.lv, box.x + 6, box.y + 13, 13, '#fff', 'left');
      var up = b[0], can = uc && s.meat >= uc;
      c.fillStyle = !uc ? '#2a2e35' : can ? '#2b6a1c' : '#3a3030'; rr(c, up.x, up.y, up.w, up.h, 8); c.fill();
      if (uc) { E.outlined(c, T({ ja: '強化', en: 'Upgrade' }), up.x + up.w / 2, up.y + 13, 13, can ? '#fff' : '#aaa'); s.meatIcon(c, up.x + up.w / 2 - 12, up.y + 31, 0.8); E.outlined(c, uc + '', up.x + up.w / 2 + 4, up.y + 31, 13, '#ffa8a8', 'left'); }
      else E.outlined(c, T({ ja: '最大', en: 'MAX' }), up.x + up.w / 2, up.y + up.h / 2, 14, '#ffd43b');
      var sl = b[1]; c.fillStyle = '#4a2a20'; rr(c, sl.x, sl.y, sl.w, sl.h, 8); c.fill();
      E.outlined(c, T({ ja: '回収', en: 'Recall' }), sl.x + sl.w / 2, sl.y + 13, 13, '#fff'); E.outlined(c, '+' + Math.floor(u.spent * 0.6), sl.x + sl.w / 2, sl.y + 31, 13, '#ffa8a8');
    },
    drawBar: function (c, E) {
      var s = this; c.fillStyle = '#0d0f12'; c.fillRect(0, BAR, 420, 80);
      for (var i = 0; i < 7; i++) {
        var x = 2 + i * BW, y = BAR + 5, w = BW - 3, h = 70;
        if (i < 6) {
          var t = ZT[i], lock = s.st.unlock.indexOf(i) < 0, can = !lock && s.meat >= t.cost, on = s.sel === i, cl = CLS[t.c];
          c.fillStyle = on ? '#2f4a1e' : '#1a1e24'; rr(c, x, y, w, h, 8); c.fill();
          c.fillStyle = cl.col; c.globalAlpha = lock ? 0.25 : 0.9; c.fillRect(x + 4, y + 2, w - 8, 3); c.globalAlpha = 1; // 系統の色
          if (on) { c.strokeStyle = '#a9e34b'; c.lineWidth = 2; rr(c, x, y, w, h, 8); c.stroke(); }
          c.globalAlpha = lock ? 0.22 : can ? 1 : 0.45;
          s.icon(c, i === 0 ? 'walk0' : ZSPR[i], x + w / 2, y + 38, i === 4 ? 48 : i === 5 ? 44 : 44, Math.floor(E.t * 8 + i) % 8);
          E.outlined(c, T(t.n), x + w / 2, y + 12, 9.5, '#fff');
          E.outlined(c, T(cl.n), x + 9, y + 24, 9, cl.col, 'left');
          s.meatIcon(c, x + w / 2 - 9, y + 52, 0.7); E.outlined(c, t.cost + '', x + w / 2 + 2, y + 52, 12, '#ffa8a8', 'left');
          E.outlined(c, T(t.d), x + w / 2, y + 64, 8, '#ced4da');
          c.globalAlpha = 1;
          if (lock) { var from = STAGES.findIndex(function (st) { return st.unlock.indexOf(i) >= 0; }) + 1; E.outlined(c, T({ ja: from + '面から', en: 'Stage ' + from }), x + w / 2, y + 36, 10.5, '#adb5bd'); }
        } else if (s.isBreak()) {
          c.fillStyle = '#5a3a10'; rr(c, x, y, w, h, 8); c.fill(); c.strokeStyle = '#ffd166'; c.lineWidth = 2; c.stroke();
          E.outlined(c, T({ ja: '次の波', en: 'Next' }), x + w / 2, y + 22, 13, '#ffd166'); E.outlined(c, T({ ja: '今すぐ▶', en: 'Now ▶' }), x + w / 2, y + 42, 11, '#fff'); if (s.wave > 0 && s.breakT >= 2) E.outlined(c, '+' + Math.floor(s.breakT / 2), x + w / 2, y + 58, 11, '#ffa8a8');
        } else {
          var ready = s.roarCd <= 0;
          c.fillStyle = ready ? '#4a1414' : '#1a1e24'; rr(c, x, y, w, h, 8); c.fill(); if (ready) { c.strokeStyle = '#ff6b6b'; c.lineWidth = 2; c.stroke(); }
          c.globalAlpha = ready ? 1 : 0.45; s.roarIcon(c, x + w / 2 + 2, y + 24, 1.1); c.globalAlpha = 1;
          E.outlined(c, T({ ja: '咆哮', en: 'ROAR' }), x + w / 2, y + 46, 13, ready ? '#ff8787' : '#868e96');
          E.outlined(c, ready ? T({ ja: 'すくませる', en: 'stun all' }) : Math.ceil(s.roarCd) + T({ ja: '秒', en: 's' }), x + w / 2, y + 61, 8.5, '#ced4da');
          if (!ready) { c.fillStyle = 'rgba(255,107,107,.5)'; c.fillRect(x + 6, y + h - 4, (w - 12) * (1 - s.roarCd / ROAR_CD), 2); }
        }
      }
    },
    // 三すくみの早見表（画面の上）
    drawLegend: function (c) {
      var x = 6, y = VT + 10; c.fillStyle = 'rgba(0,0,0,.55)'; rr(c, 2, VT + 2, 238, 17, 6); c.fill();
      E.outlined(c, T({ ja: '効く：', en: 'Beats:' }), x, y, 10, '#fff', 'left'); x += 32;
      [['str', { ja: '軽装', en: 'light' }], ['spd', { ja: '銃兵', en: 'guns' }], ['acid', { ja: '装甲', en: 'armor' }]].forEach(function (p) { var cl = CLS[p[0]]; c.fillStyle = cl.col; c.beginPath(); c.arc(x + 4, y, 4, 0, 6.283); c.fill(); E.outlined(c, T(cl.n) + '▶' + T(p[1]), x + 11, y, 10, cl.col, 'left'); x += 67; });
    }
  });
  function rr(c, x, y, w, h, r) { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); }
  function shadeC(hex, k) { var n = parseInt(hex.slice(1), 16), r = Math.min(255, ((n >> 16) & 255) * k) | 0, g = Math.min(255, ((n >> 8) & 255) * k) | 0, b = Math.min(255, (n & 255) * k) | 0; return 'rgb(' + r + ',' + g + ',' + b + ')'; }
})();
