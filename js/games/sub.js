/* 闇の潜水艦（全10面）：暗い海で「音を出す」と敵が見えるが、駆逐艦が音の場所へ集まる。
   音を出す → 静かにはなれる → 集まった所や、見えなくなった船の行く先へ魚雷。爆発の光で海ぜんたいが見える。
   面ごとに決まりが1つふえる：1 基本／2 サーチライト艦と岩かげ／3 機雷／4 敵の探信音と停止／5 戦艦／6 海流／7 敵の潜水艦／8 氷山／9 港の門／10 空母と飛行機。
   船の来る順番・道・見回りの道は面ごとに決まっていて（STG）、毎回かわるのは左右の向きだけ。見つかる・見つからないに運のくじは使わない。 */
(function () {
  'use strict';
  var W = 420, H = 720, Y0 = 60, Y1 = 626, S = K.S, G, TAU = 6.283185;
  var HEAR = 150, FAST = 84, SLOW = 42, TV = 172, SHADE = 85, LR = 128, LW = 0.33, PB = { x: 58, y: 672, r: 41 }, TB = { x: 362, y: 672, r: 41 };
  // 船：hl・hw＝長さと幅の半分（絵と同じ大きさ）、p＝点、ch＝誘爆の広さ
  var KD = {
    m: { hl: 29, hw: 8, v: 19, p: 200, ch: 0, n: L('輸送船', 'Cargo ship') },
    t: { hl: 32, hw: 9.5, v: 19, p: 300, ch: 82, n: L('油の船', 'Oil tanker') },
    f: { hl: 27, hw: 7, v: 40, p: 300, ch: 0, n: L('高速船', 'Fast ship') },
    n: { hl: 27, hw: 8, v: 24, p: 300, ch: 60, n: L('機雷をまく船', 'Minelayer') },
    a: { hl: 40, hw: 12, v: 0, p: 800, ch: 92, n: L('弾薬船', 'Ammo ship') },
    d: { hl: 24, hw: 6, v: 34, p: 100, ch: 56, n: L('駆逐艦', 'Destroyer') },
    u: { hl: 21, hw: 5.5, v: 24, p: 600, ch: 0, n: L('敵の潜水艦', 'Enemy sub') },
    b: { hl: 80, hw: 17, v: 15, p: 2500, ch: 0, n: L('戦艦', 'Battleship') },
    c: { hl: 76, hw: 18, v: 13, p: 2500, ch: 0, n: L('大型空母', 'Carrier') } };
  // 海の色：d＝暗い時の上・中・下、l＝爆発で照らされた時、w＝波のすじの色
  var PAL = {
    navy: { d: ['#15465c', '#103a4f', '#0c2d40'], l: ['#3aa0ad', '#2b8799', '#22738a'] },
    green: { d: ['#155a50', '#114a45', '#0c3a39'], l: ['#4fb890', '#389d7c', '#288571'] },
    moon: { d: ['#3a5a7e', '#2d4a6c', '#223b5a'], l: ['#8cbcd6', '#6ea2c2', '#568aae'] },
    indigo: { d: ['#363c7c', '#2c3168', '#232757'], l: ['#7f8fdc', '#6675c4', '#525fac'] },
    dusk: { d: ['#6a3c4c', '#523450', '#372c4c'], l: ['#e6a472', '#c47e70', '#8c6078'] },
    teal: { d: ['#16707a', '#125f6c', '#0f505f'], l: ['#62d2c4', '#44b9b3', '#319fa2'] },
    violet: { d: ['#573a74', '#473166', '#372a57'], l: ['#c096d2', '#a07ec0', '#8068a8'] },
    ice: { d: ['#467fa2', '#397092', '#2f6080'], l: ['#c0e4f2', '#a0cee4', '#84b8d4'] },
    port: { d: ['#24425f', '#1d3854', '#172d47'], l: ['#86b0c2', '#668fa8', '#4e7892'] },
    gold: { d: ['#7a5458', '#594a62', '#38446a'], l: ['#f4c284', '#d0a08e', '#929ab0'] } };
  /* 面の決まり：t 制限の秒、g 目標（k 船の種類、n 数）、cv 船団の順（l 道、s 船、e 護衛 d ふつう・so 探信音・lt 明かり）、lp くり返しの始まり、
     ds 見回りの駆逐艦（t 出る時刻、r 道、re 沈めてから次が来るまで）、mx 同時の駆逐艦、dd 爆雷を2つずつ、s3 星3つの残り時間 */
  var STG = [
    { pal: 'navy', t: 140, g: { k: 'mt', n: 9 }, s3: 45, gap: 24,
      lanes: [[[-70, 190], [100, 150], [230, 180], [340, 150], [490, 185]], [[490, 320], [330, 300], [200, 345], [90, 315], [-70, 340]]],
      rocks: [[62, 440, 34, 11], [352, 432, 31, 12], [205, 252, 23, 13]],
      rt: [[[450, 250], [350, 235], [130, 235], [70, 370], [330, 370]]],
      cv: [{ l: 0, s: 'mm' }, { l: 1, s: 'mm' }, { l: 0, s: 'mtm' }, { l: 1, s: 'mtm' }], lp: 1, ds: [{ t: 11, r: 0, re: 12 }], mx: 1 },
    { pal: 'green', t: 160, g: { k: 'mt', n: 9 }, s3: 45, gap: 24,
      lanes: [[[-70, 130], [90, 148], [220, 118], [330, 150], [490, 128]], [[305, -20], [262, 130], [212, 240], [206, 350], [120, 402], [-70, 385]]],
      rocks: [[112, 268, 40, 21], [318, 292, 43, 22], [292, 468, 33, 23], [96, 498, 33, 24]],
      rt: [[[450, 200], [385, 205], [238, 212], [242, 385], [372, 392]], [[-30, 200], [55, 205], [168, 206], [172, 345], [50, 350]]],
      cv: [{ l: 0, s: 'mm' }, { l: 1, s: 'mm' }, { l: 0, s: 'mtm' }, { l: 1, s: 'mm' }, { l: 0, s: 'tmm' }, { l: 1, s: 'mtm' }], lp: 2, ds: [{ t: 9, r: 0, lt: 1, re: 18 }, { t: 55, r: 1, lt: 1, re: 18 }], mx: 2 },
    { pal: 'moon', t: 170, g: { k: 'd', n: 10 }, s3: 50, gap: 34, amm: 3, rl: 11, mines: 13,
      lanes: [[[490, 112], [330, 132], [200, 108], [80, 130], [-70, 112]]],
      rocks: [[60, 372, 30, 31], [362, 392, 32, 32], [212, 312, 22, 33]],
      mine: [[78, 178], [150, 206], [214, 172], [282, 208], [350, 180], [40, 268], [124, 292], [302, 290], [384, 282], [140, 400], [280, 398], [212, 432], [56, 470], [368, 478]],
      rt: [[[450, 240], [332, 244], [90, 240], [170, 350], [260, 350]], [[-30, 230], [84, 236], [330, 240], [262, 350], [168, 350]], [[210, 40], [180, 140], [90, 240], [330, 242]]],
      cv: [{ l: 0, s: 'n' }], lp: 0, t0: 24, ds: [{ t: 1.5, r: 0, re: 7 }, { t: 16, r: 1, re: 9 }, { t: 36, r: 2, re: 10, lt: 1 }], mx: 3 },
    { pal: 'indigo', t: 190, g: { k: 'mt', n: 14 }, s3: 50, gap: 26,
      lanes: [[[490, 165], [340, 140], [210, 175], [90, 145], [-70, 170]], [[-70, 345], [90, 320], [210, 358], [330, 322], [490, 350]]],
      rocks: [[118, 246, 30, 41], [306, 246, 31, 42], [206, 446, 32, 43], [48, 476, 26, 44], [374, 474, 27, 45]],
      rt: [[[-30, 250], [60, 245], [210, 240], [365, 250], [290, 400], [120, 400]]],
      cv: [{ l: 0, s: 'mm', e: ['so'] }, { l: 1, s: 'mm', e: ['so', 'd'] }, { l: 0, s: 'mtm', e: ['so', 'so'] }, { l: 1, s: 'mmm', e: ['so', 'so'] }], lp: 1, ds: [{ t: 3, r: 0, re: 9, so: 1 }, { t: 40, r: 0, re: 16, lt: 1 }], mx: 4 },
    { pal: 'dusk', t: 180, tl: 1, rl: 4.5, g: { k: '', n: 0 }, boss: { k: 'b', l: 0, hp: 16, t: 1.5 }, s3: 50,
      lanes: [[[-110, 250], [58, 185], [205, 132], [350, 185], [366, 330], [262, 428], [130, 408], [56, 300], [58, 185]]], loop: 1,
      rocks: [[158, 272, 33, 51], [272, 296, 31, 52], [52, 512, 28, 53], [366, 516, 29, 54]],
      rt: [[[450, 470], [300, 500], [212, 350], [212, 210], [330, 250]], [[-30, 400], [90, 470], [210, 480], [212, 350], [90, 350]], [[450, 400], [310, 470], [210, 480], [212, 350], [320, 360]]], cv: [], ds: [{ t: 20, r: 0, re: 14 }], mx: 3 },
    { pal: 'teal', t: 180, g: { k: 'ft', n: 16 }, s3: 45, gap: 17,
      lanes: [[[490, 135], [330, 160], [200, 130], [80, 158], [-70, 138]], [[-70, 362], [90, 348], [210, 372], [330, 352], [490, 368]]],
      flow: [[[-60, 232], [90, 226], [220, 262], [330, 250], [480, 262]], [[480, 462], [330, 482], [200, 446], [90, 470], [-60, 450]]],
      rocks: [[38, 300, 22, 61], [388, 312, 23, 62], [128, 560, 26, 63], [318, 566, 27, 64]],
      rt: [[[450, 205], [340, 205], [90, 185], [90, 300], [300, 312]], [[-30, 410], [80, 408], [330, 415], [330, 310], [100, 300]]],
      cv: [{ l: 0, s: 'ff' }, { l: 1, s: 'ff', e: ['d'] }, { l: 0, s: 'ftf', e: ['d'] }, { l: 1, s: 'fff', e: ['so'] }], lp: 1, ds: [{ t: 9, r: 0, re: 9 }, { t: 26, r: 1, re: 10, so: 1 }, { t: 48, r: 0, re: 14, lt: 1 }], mx: 4 },
    { pal: 'violet', t: 200, g: { k: 'u', n: 9 }, s3: 50, lanes: [], cv: [],
      rocks: [[108, 208, 31, 71], [306, 226, 33, 72], [206, 348, 29, 73], [70, 410, 27, 74], [352, 432, 29, 75]],
      us: [[0], [1], [2, 3], [0, 1], [1, 2, 3]],
      rt: [[[210, 30], [210, 150], [210, 268], [130, 300], [40, 270], [44, 130]], [[450, 330], [372, 330], [270, 300], [210, 200], [240, 120], [380, 130]], [[-30, 300], [60, 300], [150, 292], [206, 210], [190, 120], [44, 130]], [[450, 150], [370, 140], [240, 150], [216, 268], [286, 330], [380, 330]]], ds: [], mx: 0 },
    { pal: 'ice', t: 190, g: { k: '*', n: 26 }, s3: 45, gap: 24, snow: 1,
      lanes: [[[-70, 140], [90, 158], [220, 132], [330, 156], [490, 138]], [[490, 352], [330, 368], [200, 340], [90, 364], [-70, 348]]],
      rocks: [[50, 556, 28, 81], [372, 560, 28, 82]],
      ice: [{ y: 250, v: 6, x: [70, 212, 352], r: [35, 38, 34] }, { y: 448, v: -5, x: [150, 290], r: [33, 35] }],
      rt: [[[450, 205], [350, 200], [70, 202], [66, 300], [350, 304]], [[-30, 400], [70, 400], [350, 402], [350, 306], [80, 300]]],
      cv: [{ l: 0, s: 'mm' }, { l: 1, s: 'mm', e: ['d'] }, { l: 0, s: 'mmm', e: ['so'] }, { l: 1, s: 'mtm', e: ['d', 'so'] }], lp: 1, ds: [{ t: 7, r: 0, re: 8 }, { t: 22, r: 1, re: 9, so: 1 }, { t: 42, r: 0, re: 12, lt: 1 }], mx: 5 },
    { pal: 'port', t: 200, g: { k: 'a', n: 3 }, s3: 70, gap: 19, vk: 1.35, port: 1,
      lanes: [[[-70, 520], [70, 528], [166, 470], [197, 385], [198, 300], [194, 225], [148, 158], [134, 60], [134, 0]], [[286, 0], [286, 70], [274, 158], [228, 225], [223, 300], [223, 385], [256, 470], [350, 528], [490, 520]]],
      rocks: [[92, 412, 27, 91], [330, 412, 27, 92]],
      wall: [[-10, 308, 188, 18], [242, 308, 188, 18], [96, 172, 15, 74], [309, 172, 15, 74]], gate: { x: 178, y: 312, w: 64, h: 10 },
      moor: [[52, 178, 1.571], [210, 92, 0], [368, 178, 1.571]],
      tw: [[166, 332, 1.95, 2.75, 7.5, 0], [254, 332, 0.39, 1.19, 7.5, 2]],
      rt: [[[210, 130], [270, 200], [270, 268], [150, 268], [150, 200], [180, 135], [240, 135]], [[286, 0], [285, 110], [150, 116], [150, 268], [270, 268], [270, 130]], [[460, 590], [300, 560], [300, 500], [380, 480]]],
      cv: [{ l: 0, s: 'm' }, { l: 1, s: 'm' }], lp: 0, ds: [{ t: 0, r: 0, lt: 1, re: 45, at: 1 }], mx: 3 },
    { pal: 'gold', t: 240, rl: 4.5, g: { k: 'mt', n: 8 }, boss: { k: 'c', l: 1, hp: 10 }, s3: 50, gap: 24, plane: 16,
      lanes: [[[-70, 148], [90, 170], [220, 138], [340, 168], [490, 145]], [[490, 300], [350, 322], [215, 285], [90, 318], [-70, 295]]],
      flow: [[[480, 470], [340, 492], [210, 458], [90, 486], [-60, 462]]],
      rocks: [[112, 236, 29, 101], [322, 238, 30, 102], [196, 392, 28, 103], [64, 560, 25, 104], [352, 566, 26, 105]],
      pl: [[100, 200], [330, 200], [345, 380], [210, 520], [80, 390]],
      rt: [[[-30, 390], [70, 385], [270, 380], [350, 250], [215, 215], [60, 235]], [[450, 400], [350, 395], [130, 400], [60, 260], [215, 215], [380, 235]], [[-30, 440], [60, 430], [130, 440], [270, 430], [380, 400], [250, 340]]],
      cv: [{ l: 0, s: 'mm', e: ['so'] }, { l: 1, s: 'mm', e: ['lt'] }, { l: 0, s: 'mtm', e: ['so', 'd'] }, { l: 1, s: 'mmm', e: ['lt'] }], lp: 0, ds: [{ t: 26, r: 0, re: 17 }, { t: 80, r: 1, re: 19 }], mx: 3 }];
  function C() { return G.demo ? STG[0] : STG[K.sg - 1]; }
  var cl = K.clamp;
  function hyp(a, b) { return Math.sqrt(a * a + b * b); }
  function snd(f) { if (!G.demo && K.state === 'play') f(); }

  /* ---- 海と岩 ---- */
  function smooth(r) {
    var pts = [], i, k; for (i = 0; i < r.length - 1; i++) { var a = r[Math.max(0, i - 1)], b = r[i], c = r[i + 1], d = r[Math.min(r.length - 1, i + 2)]; for (k = 0; k < 16; k++) { var t = k / 16, t2 = t * t, t3 = t2 * t; pts.push([0.5 * (2 * b[0] + (c[0] - a[0]) * t + (2 * a[0] - 5 * b[0] + 4 * c[0] - d[0]) * t2 + (3 * b[0] - a[0] - 3 * c[0] + d[0]) * t3), 0.5 * (2 * b[1] + (c[1] - a[1]) * t + (2 * a[1] - 5 * b[1] + 4 * c[1] - d[1]) * t2 + (3 * b[1] - a[1] - 3 * c[1] + d[1]) * t3)]); } }
    pts.push(r[r.length - 1].slice()); var len = 0; pts.forEach(function (p, i) { if (i) len += hyp(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]); p[2] = len; }); return { p: pts, len: len };
  }
  function at(l, s) { var p = l.p, i = 1; s = cl(s, 0, l.len); while (i < p.length - 1 && p[i][2] < s) i++; var a = p[i - 1], b = p[i], k = (s - a[2]) / Math.max(0.01, b[2] - a[2]); return { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, a: Math.atan2(b[1] - a[1], b[0] - a[0]) }; }
  function laneD(l, x, y) { var m = 999; l.p.forEach(function (p) { var d = hyp(p[0] - x, p[1] - y); if (d < m) m = d; }); return m; }
  function rad(q, a) { var n = q.rs.length, u = ((a / TAU) % 1 + 1) % 1 * n, i = Math.floor(u), f = u - i; return q.rs[i % n] * (1 - f) + q.rs[(i + 1) % n] * f; }
  // ふさぐ物：岩 G.rocks（氷山は ice:1 で動く）と、港の壁 G.walls（門は開いている間は通れる）
  function shut(w) { return !w.gate || G.gate < 0.55; }
  function inWall(x, y, m) { for (var i = 0; i < G.walls.length; i++) { var w = G.walls[i]; if (shut(w) && x > w.x - m && x < w.x + w.w + m && y > w.y - m && y < w.y + w.h + m) return w; } return null; }
  function inRock(x, y, m) { for (var i = 0; i < G.rocks.length; i++) { var q = G.rocks[i], dx = x - q.x, dy = y - q.y, d = hyp(dx, dy); if (d < q.R + m && d < rad(q, Math.atan2(dy, dx)) + m) return q; } return G.walls.length ? inWall(x, y, m) : null; }
  // 岩や壁から押し出す。ぶつかった物を返す
  function pushOut(o, m) {
    var q = inRock(o.x, o.y, m); if (!q) return null; if (q.w) { var a = o.x - q.x + m, b = q.x + q.w + m - o.x, c = o.y - q.y + m, d = q.y + q.h + m - o.y, z = q.gate ? Math.min(c, d) : Math.min(a, b, c, d); if (z === c) o.y = q.y - m; else if (z === d) o.y = q.y + q.h + m; else if (z === a) o.x = q.x - m; else o.x = q.x + q.w + m; return q; }
    var ra = Math.atan2(o.y - q.y, o.x - q.x), rr = rad(q, ra) + m; o.x = q.x + Math.cos(ra) * rr; o.y = q.y + Math.sin(ra) * rr; return q;
  }
  var rayQ = 0, rayO = null, RL = null; // RL＝札の絵の中だけで使う岩
  function ray(x, y, a, max, skip) {
    var cx = Math.cos(a), cy = Math.sin(a), best = max; rayO = null;
    (RL || G.rocks).forEach(function (q) { if (q === skip) return; var dx = q.x - x, dy = q.y - y, u = dx * cx + dy * cy, w = Math.abs(dx * cy - dy * cx); if (u < -q.R || w > q.R) return; var h = Math.sqrt(q.R * q.R - w * w), s = Math.max(0, u - h); for (; s < Math.min(best, u + h); s += 4) { var px = x + cx * s - q.x, py = y + cy * s - q.y; if (hyp(px, py) < rad(q, Math.atan2(py, px))) { best = s; rayO = q; rayQ = hyp(q.x - x, q.y - y) + q.R + SHADE; break; } } });
    if (!RL) G.walls.forEach(function (w) { if (!shut(w)) return; var t0 = 0, t1 = best, k; k = [(w.x - x) / (cx || 1e-6), (w.x + w.w - x) / (cx || 1e-6)]; t0 = Math.max(t0, Math.min(k[0], k[1])); t1 = Math.min(t1, Math.max(k[0], k[1])); k = [(w.y - y) / (cy || 1e-6), (w.y + w.h - y) / (cy || 1e-6)]; t0 = Math.max(t0, Math.min(k[0], k[1])); t1 = Math.min(t1, Math.max(k[0], k[1])); if (t0 < t1 && t0 < best) { best = t0; rayO = w; rayQ = 9999; } });
    return best;
  }
  function los(x, y, X, Y) { var d = hyp(X - x, Y - y); return ray(x, y, Math.atan2(Y - y, X - x), d) >= d - 5; }
  // 海流：帯の中では、艦も魚雷も流される
  function flow(x, y) { var i, j, r = null, b = 999; for (i = 0; i < G.flow.length; i++) { var f = G.flow[i]; for (j = 0; j < f.pt.length; j++) { var p = f.pt[j], d = hyp(p.x - x, p.y - y); if (d < b) { b = d; r = p; } } } if (!r || b > 38) return null; var v = 64 * cl((38 - b) / 10, 0, 1); return { x: Math.cos(r.a) * v, y: Math.sin(r.a) * v, v: v }; }
  function mkRock(x, y, R, sd) { var rs = [], mx = 0; for (var k = 0; k < 26; k++) { var a = k / 26 * TAU, v = R * (0.66 + 0.5 * A.fbm(Math.cos(a) * 1.7 + 5, Math.sin(a) * 1.7 + 5, sd, 3)); rs.push(v); mx = Math.max(mx, v); } return { x: x, y: y, R: mx + 1, rs: rs, s: sd, lit: 0 }; }
  function mir(a) { return a.map(function (p) { return G.mir ? [W - p[0]].concat(p.slice(1)) : p; }); }
  function mkMap(m0) {
    var o = C(), m = G.mir = G.demo ? 0 : m0 !== undefined ? m0 : Math.random() < 0.5 ? 1 : 0; G.walls = []; G.flow = []; G.gate = 0;
    G.lanes = G.demo ? [smooth([[-70, 122], [100, 104], [220, 128], [330, 108], [490, 122]])] : o.lanes.map(function (l) { return smooth(mir(l)); }); if (o.loop && !G.demo) G.lanes[0].l0 = G.lanes[0].p[16][2];
    G.rocks = G.demo ? [mkRock(30, 226, 30, 3), mkRock(392, 200, 34, 4), mkRock(90, 590, 28, 5), mkRock(330, 580, 30, 6)] : mir(o.rocks).map(function (r) { return mkRock(r[0], r[1], r[2], r[3]); });
    if (!G.demo) {
      (o.wall || []).forEach(function (w) { G.walls.push({ x: m ? W - w[0] - w[2] : w[0], y: w[1], w: w[2], h: w[3] }); }); if (o.gate) G.walls.push({ x: o.gate.x, y: o.gate.y, w: o.gate.w, h: o.gate.h, gate: 1 });
      (o.flow || []).forEach(function (f) { var l = smooth(mir(f)), a = [], s; for (s = 0; s < l.len; s += 9) a.push(at(l, s)); l.pt = a; G.flow.push(l); });
      (o.ice || []).forEach(function (r) { r.x.forEach(function (x, i) { G.rocks.push(mkIce(m ? W - x : x, r.y, r.r[i], (m ? -1 : 1) * r.v, i)); }); });
    }
    G.rts = (o.rt || []).map(mir); G.tw = (o.tw || []).map(function (t) { return m ? { x: W - t[0], y: t[1], a0: Math.PI - t[2], a1: Math.PI - t[3], T: t[4], ph: t[5] } : { x: t[0], y: t[1], a0: t[2], a1: t[3], T: t[4], ph: t[5] }; }); if (G.demo) G.tw = [];
    G.pal = PAL[o.pal]; var key = (G.demo ? 'demo' : K.sg) + '/' + m; if (G.key !== key) { G.key = key; G.seed = K.sg * 37 + 5; paint(); }
  }
  function mkIce(x, y, R, v, i) { var q = mkRock(x, y, R, 200 + i * 7 + Math.round(y)); q.ice = 1; q.v = v; q.y0 = y; q.r0 = R; q.i = i; return q; }
  function rockPath(c, q, k, ox, oy) { var n = q.rs.length, i, P = []; for (i = 0; i < n; i++) { var a = i / n * TAU, r = q.rs[i] * k; P.push([q.x + Math.cos(a) * r + (ox || 0), q.y + Math.sin(a) * r + (oy || 0)]); } c.beginPath(); c.moveTo((P[0][0] + P[n - 1][0]) / 2, (P[0][1] + P[n - 1][1]) / 2); for (i = 0; i < n; i++) { var b = P[(i + 1) % n]; c.quadraticCurveTo(P[i][0], P[i][1], (P[i][0] + b[0]) / 2, (P[i][1] + b[1]) / 2); } c.closePath(); }
  function island(c, q, dark) {
    var r = A.rng(q.s), sn = C().snow, i, g; c.lineJoin = 'round'; c.strokeStyle = dark ? 'rgba(90,170,190,.10)' : 'rgba(150,235,235,.35)'; c.lineWidth = 15; rockPath(c, q, 1); c.stroke(); c.lineWidth = 7; c.strokeStyle = dark ? 'rgba(110,190,205,.13)' : 'rgba(210,255,250,.55)'; c.stroke();
    c.save(); rockPath(c, q, 1); c.clip(); c.fillStyle = '#cdb98c'; c.fillRect(q.x - 60, q.y - 60, 120, 120); rockPath(c, q, 0.86, -1, -2); c.fillStyle = '#6f756f'; c.fill(); g = c.createLinearGradient(q.x - 20, q.y - q.R, q.x + 15, q.y + q.R); g.addColorStop(0, '#a9ada2'); g.addColorStop(1, '#5a625f'); rockPath(c, q, 0.74, -2, -4); c.fillStyle = g; c.fill(); rockPath(c, q, 0.48, -4, -7); c.fillStyle = sn ? '#fbfeff' : '#c3c6ba'; c.fill(); rockPath(c, q, 0.36, -3, -5); c.fillStyle = '#8f968d'; c.fill();
    c.strokeStyle = 'rgba(40,48,50,.45)'; c.lineWidth = 1.2; for (i = 0; i < 7; i++) { var a = r() * TAU, d = q.R * 0.35; c.beginPath(); c.moveTo(q.x + Math.cos(a) * d, q.y - 4 + Math.sin(a) * d); c.lineTo(q.x + Math.cos(a + 0.2) * d * 1.9, q.y - 3 + Math.sin(a + 0.2) * d * 1.9); c.stroke(); }
    for (i = 0; i < 16; i++) { a = r() * TAU; d = q.R * (0.42 + r() * 0.3); c.fillStyle = sn ? (r() < 0.5 ? '#f4fbff' : '#dcebf4') : r() < 0.5 ? '#4f8a4c' : '#6aa557'; c.beginPath(); c.arc(q.x + Math.cos(a) * d, q.y + Math.sin(a) * d - 2, 2 + r() * 3, 0, TAU); c.fill(); }
    if (dark) { c.fillStyle = 'rgba(12,30,48,.6)'; c.fillRect(q.x - 60, q.y - 60, 120, 120); } c.restore(); rockPath(c, q, 1); c.strokeStyle = dark ? 'rgba(125,190,200,.5)' : '#f4f2dc'; c.lineWidth = 1.3; c.stroke();
  }
  // 海は2枚：暗い海と、爆発に照らされた海。照らされた分だけ重ねる
  function paint() {
    var sd = G.seed, P = G.pal, f = A.pixels(W / 2, (H - 60) / 2, function (x, y) { var v = A.fbm(x / 62, y / 62, sd, 3), q = v * 13, e = Math.abs(q - Math.round(q)), l = e < 0.07 ? 1 - e / 0.07 : 0; return [190, 232, 238, l * 17 + Math.max(0, v - 0.5) * 55]; });
    var cs = A.pixels(W / 2, (H - 60) / 2, function (x, y) { var v = Math.abs(A.fbm(x / 15, y / 11, sd + 7, 2) - 0.5); return [235, 255, 250, v < 0.05 ? (1 - v / 0.05) * 58 : 0]; });
    function base(c, k) { var g = c.createLinearGradient(0, 60, 0, 640); g.addColorStop(0, k[0]); g.addColorStop(0.55, k[1]); g.addColorStop(1, k[2]); c.fillStyle = g; c.fillRect(0, 0, W, H); c.imageSmoothingEnabled = true; }
    function band(c, a) { G.flow.forEach(function (l) { c.lineCap = 'round'; c.lineJoin = 'round'; [[74, 0.5], [60, 0.6], [42, 0.7]].forEach(function (q) { c.strokeStyle = 'rgba(190,255,246,' + a * q[1] + ')'; c.lineWidth = q[0]; c.beginPath(); l.p.forEach(function (p, i) { c[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); c.stroke(); }); }); }
    var fix = G.rocks.filter(function (q) { return !q.ice; });
    G.bgD = A.layer(W, H, function (c) { base(c, P.d); c.drawImage(f, 0, 60, W, H - 60); band(c, 0.13); port(c, 1); fix.forEach(function (q) { island(c, q, 1); }); });
    G.bgL = A.layer(W, H, function (c) { base(c, P.l); A.mottle(c, 0, 60, W, 580, sd, 0.24, 80); c.imageSmoothingEnabled = true; c.drawImage(cs, 0, 60, W, H - 60); c.globalAlpha = 0.5; c.drawImage(f, 0, 60, W, H - 60); c.globalAlpha = 1; band(c, 0.2); var r = A.rng(sd); c.lineCap = 'round'; for (var i = 0; i < 150; i++) { var x = r() * W, y = 66 + r() * 560, w = 4 + r() * 9; c.strokeStyle = 'rgba(240,255,252,' + (0.12 + r() * 0.2) + ')'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + w / 2, y - 3, x + w, y); c.stroke(); } port(c, 0); fix.forEach(function (q) { island(c, q, 0); }); });
  }
  // 港：岸壁・倉庫・街灯・防波堤（動かない所だけ）
  function port(c, dark) {
    if (!G.walls.length) return; var i, r = A.rng(9), x; c.fillStyle = dark ? '#3a4756' : '#8f9aa0'; c.fillRect(0, 58, W, 14); c.fillStyle = dark ? '#55657a' : '#c4ccc8'; c.fillRect(0, 70, W, 3);
    G.walls.forEach(function (w) { if (w.gate) return; var g = c.createLinearGradient(0, w.y, 0, w.y + w.h); g.addColorStop(0, dark ? '#6d7f92' : '#dfe2da'); g.addColorStop(1, dark ? '#3e4d60' : '#939a98'); c.fillStyle = 'rgba(8,18,32,.35)'; K.rr(c, w.x + 2, w.y + 5, w.w, w.h, 4); c.fill(); c.fillStyle = g; K.rr(c, w.x, w.y, w.w, w.h, 4); c.fill(); c.strokeStyle = dark ? '#9fb2c4' : '#fbfaf0'; c.lineWidth = 1.2; c.stroke(); c.strokeStyle = 'rgba(20,34,50,.35)'; c.lineWidth = 1; for (i = 16; i < Math.max(w.w, w.h); i += 16) { c.beginPath(); if (w.w > w.h) { c.moveTo(w.x + i, w.y + 2); c.lineTo(w.x + i, w.y + w.h - 2); } else { c.moveTo(w.x + 2, w.y + i); c.lineTo(w.x + w.w - 2, w.y + i); } c.stroke(); } });
    [[34, 316], [104, 316], [316, 316], [386, 316], [103, 186], [103, 234], [317, 186], [317, 234], [60, 66], [360, 66]].forEach(function (p) { A.glow(c, p[0], p[1], 46, '#ffcf80', dark ? 0.55 : 0.35); A.glow(c, p[0], p[1], 11, '#fff3c8', 1); });
    [178, 242].forEach(function (x) { A.block(c, x - 8, 303, 16, 28, 3, dark ? '#8a6a4a' : '#d8a060', 'matte'); });
  }

  /* ---- 始まり ---- */
  function world(demo, m) {
    G.demo = demo; G.live = 0; mkMap(m); var o = C(), st = G.port0 = !demo && o.port; G.sub = { x: 210, y: o.port && !demo ? 560 : 552, a: -1.571, v: 0, hp: 4, inv: 0, dest: null, f: 0 };
    G.en = []; G.tor = []; G.et = []; G.ch = []; G.sh = []; G.mine = []; G.pg = []; G.rip = []; G.bq = []; G.wr = []; G.fl = []; G.pn = []; G.foam = []; G.bub = []; G.pop3 = []; G.icq = []; G.bits = [];
    G.mxA = o.amm || 4; G.rlT = o.rl || 7; G.t = 0; G.now = 0; G.score = 0; G.cnt = 0; G.sunk = 0; G.amm = G.mxA; G.rl = 0; G.pcd = 0; G.light = 0; G.lh = 0; G.lx = 210; G.ly = 300; G.pl = 0; G.aim = null; G.mv = false; G.fast = false; G.cv = 0; G.nextC = o.t0 || 0.6; G.lastC = 0; G.say = null; G.cmb = null; G.chn = {}; G.cid = 0; G.boss = 0; G.won = 0; G.over = 0; G.maxN = 0; G.shots = 0; G.hits = 0; G.lure = 0; G.pings = 0; G.lastPing = null; G.dem = 1.5; G.why = ''; G.disp = 0; G.tips = {}; G.uw = 0; G.ut = 1.6; G.pass = 0; G.lost = 0; G.quiet = 0; G.hid = 0; G.esc = 0; G.fixT = -99;
    G.slot = demo ? [] : (o.ds || []).map(function (d) { return { d: d, t: d.t, e: null }; });
    if (!demo) { mir(o.mine || []).forEach(function (p) { G.mine.push({ x: p[0], y: p[1] }); }); mir(o.moor || []).forEach(function (p) { ship('a', { x: p[0], y: p[1], a: p[2] }); }); }
  }
  function ship(k, o) { var d = KD[k], e = { k: k, x: 0, y: 0, a: 0, v: d.v, hl: d.hl, hw: d.hw, hp: 1, vis: 0, seen: -99, gh: null, off: 0, fl: 0, id: ++G.cid, rt: (G.cid * 0.37) % 1.5 }; for (var i in o) e[i] = o[i]; G.en.push(e); return e; }
  function mer(e) { return e.k === 'm' || e.k === 't' || e.k === 'f' || e.k === 'n'; }
  function boss() { return G.en.filter(function (e) { return e.k === 'b' || e.k === 'c'; })[0]; }
  function convoy() {
    var o = C(), i = G.cv++, n = o.cv.length, q = G.esc ? { l: 1, s: 'm' } : o.cv[i < n ? i : o.lp + (i - n) % (n - o.lp)], l = G.lanes[q.l], lead; G.lastC = G.t;
    q.s.split('').forEach(function (k, j) { var e = ship(k, { lane: l, s: 34 - j * 80 }); place(e); if (!j) lead = e; });
    var p = at(l, 0); (q.e || []).forEach(function (w, j) { ship('d', { st: 'escort', ld: lead, ox: j ? -70 : 4, oy: j ? -30 : 34, so: w === 'so', sot: 3.4 + j * 1.6, lt: w === 'lt', x: p.x - Math.cos(p.a) * 20, y: p.y - Math.sin(p.a) * 20, a: p.a }); });
    entryOf(l); if (i === 0 && G.entry) G.entry.t = 4; if (K.sg === 1 && i === 0) say(L('輸送船が来る。点線が船の通り道', 'Cargo ships coming. Dots show their route'), 4); if (K.sg === 1 && i === 1) say(L('丸いタンクの船は、まわりの船ごと爆発する', 'Round-tank ships blow up their neighbors'), 4);
  }
  function place(e) { var p = at(e.lane, e.s), z = Math.sin(e.s * 0.045 + e.id) * e.off; e.x = p.x - Math.sin(p.a) * z; e.y = p.y + Math.cos(p.a) * z; e.a = p.a + Math.cos(e.s * 0.045 + e.id) * e.off * 0.045; if (e.s < 0) { e.x -= Math.cos(p.a) * -e.s; e.y -= Math.sin(p.a) * -e.s; } }
  function entryOf(l, big) { for (var s = 0, p; s < l.len; s += 6) { p = at(l, s); if (p.x > 14 && p.x < W - 14 && p.y > 78) break; } G.entry = { x: cl(p.x, 26, W - 26), y: cl(p.y, 92, Y1 - 30), a: p.a, t: big ? 5 : 3, big: big }; }
  function patrol(q) { var d = q.d, r = G.rts[d.r], b = r[1], i = d.at || 0; q.e = ship('d', { x: r[i][0], y: r[i][1], a: Math.atan2(r[i + 1][1] - r[i][1], r[i + 1][0] - r[i][0]), st: 'patrol', rte: r, ri: i + 1, r1: d.at ? 0 : 1, so: d.so, sot: 4, lt: d.lt, vis: 0 }); return q.e; }
  function say(s, t) { if (!G.demo) G.say = { s: s, t: t || 3, T: t || 3 }; }
  function once(k, s, t) { if (G.tips[k] || G.demo || K.gd) return; G.tips[k] = 1; say(s, t); }
  // 手本の間、敵を止めておくか（live の手本では本番と同じに動く）
  function hold() { return K.gd && !G.live; }

  /* ---- 音 ---- */
  function ping() {
    if (G.pcd > 0 || G.over || G.won) return; var s = G.sub, ic = null, b = 235; G.pcd = 1.7; G.pings++; wave(s.x, s.y, 0, 760, 275); G.pl = 1; K.ring(s.x, s.y, '#d8fff0', 46, 5, 0.4);
    // 氷の近くで出した音は、いちばん近い氷ではね返る。敵はその氷へ集まる
    G.rocks.forEach(function (q) { if (!q.ice || q.brk) return; var d = hyp(q.x - s.x, q.y - s.y) - q.R; if (d < b && los(s.x, s.y, q.x - (q.x - s.x) / (d + q.R) * (q.R + 7), q.y - (q.y - s.y) / (d + q.R) * (q.R + 7))) { b = d; ic = q; } }); var P = G.pg[G.pg.length - 1]; if (ic) { P.ice = ic; ic.mk = 5; ic.ech = b / 275; }
    G.lastPing = { x: ic ? ic.x : s.x, y: ic ? ic.y : s.y, t: G.now, r: ic ? ic.R + 60 : 72 };
    snd(function () { S.tone(1180, 1.5, 'sine', 0.2, 0.985); S.tone(1184, 0.9, 'triangle', 0.05, 0.98); S.tone(1180, 1.1, 'sine', 0.05, 0.985, 0.42); S.tone(1180, 0.9, 'sine', 0.02, 0.985, 0.85); });
  }
  function wave(x, y, red, max, sp, src, skip) { var r = new Float32Array(180), r2 = new Float32Array(180); for (var i = 0; i < 180; i++) { r[i] = ray(x, y, i / 180 * TAU, max, skip); r2[i] = r[i] < max - 1 ? rayQ : max; } G.pg.push({ x: x, y: y, r: skip ? skip.R : 6, red: red, max: max, sp: sp, ray: r, ray2: r2, hit: {}, src: src, ec: skip ? 1 : 0 }); }
  function reach(p, x, y) { var d = hyp(x - p.x, y - p.y), i = Math.round((Math.atan2(y - p.y, x - p.x) / TAU + 1) * 180) % 180; return [i, (i + 1) % 180, (i + 179) % 180].some(function (j) { return p.ray[j] >= d - 8 || p.ray2[j] <= d; }); }
  // 港の中と外では、おたがいの所へ行けない
  function apart(e, y) { return G.port0 && (e.y < 317) !== (y < 317); }
  // 敵が (x,y) の音に気づく：駆逐艦は来る、潜水艦は撃ち返す、戦艦は大砲を向ける
  function hear(e, x, y, ice) {
    if (e.dead || G.won) return; if (e.k === 'u') return uHear(e, x, y); if (e.k === 'b') { if (G.now - (e.kt || -9) > 6) e.ex = 1; e.kt = G.now; e.kx = x; e.ky = y; return; } if (e.k !== 'd' || apart(e, y) || e.st === 'chase') return;
    var nw = e.st !== 'alert' && e.st !== 'search'; e.st = 'alert'; e.ic = ice || null; e.tx = x + (e.id % 3 - 1) * 9; e.ty = y + (e.id % 2 ? 7 : -7); if (nw) { e.ex = 1; snd(function () { S.tone(340, 0.12, 'square', 0.05, 1.3); }); }
  }
  function noise(x, y, r) { G.en.slice().forEach(function (e) { if ((e.k === 'd' || e.k === 'u' || e.k === 'b') && hyp(e.x - x, e.y - y) < r && los(e.x, e.y, x, y)) hear(e, x, y); }); }
  function rip(x, y, R, c, w) { if (G.rip.length < 40) G.rip.push({ x: x, y: y, R: R, c: c, t: 0, w: w || 1.6 }); }
  function ghost(e) { e.gh = { x: e.x, y: e.y, a: e.a, v: e.v0 || e.v, t: 0, T: e.k === 'u' ? 3 : 7 }; e.seen = G.now; }
  function light(x, y, v, h) { if (v >= G.light - 0.1) { G.lx = x; G.ly = y; } G.light = Math.max(G.light, v); G.lh = Math.max(G.lh, h || 0); }
  function lampAt(x, y) { var m = 0; G.wr.forEach(function (w) { if (w.burn > 0) { var d = hyp(w.x - x, w.y - y); m = Math.max(m, cl((96 - d) / 45, 0, 1) * Math.min(1, w.burn)); } }); G.pn.forEach(function (f) { m = Math.max(m, cl((f.r + 10 - hyp(f.x - x, f.y - y)) / 14, 0, 1)); }); G.en.forEach(function (e) { if ((e.k === 'c' || e.k === 'b') && e.fire) m = Math.max(m, cl((104 - hyp(e.x - x, e.y - y)) / 40, 0, 1)); }); return m; }
  // 止まっているか、船のかげなら、赤い輪にも明かりにも見つからない
  function still() { var s = G.sub; return s.v < 10 && !s.dest || G.hid; }
  function spotted(p) { var s = G.sub, e = p.src; K.ring(s.x, s.y, '#ff6a4a', 40, 5, 0.5); snd(S.alert); if (K.gd) { G.sp0 = 1; return; } say(L('見つかった！ はなれろ', 'Spotted! Move away'), 1.6); if (e) hear(e, s.x, s.y); G.en.forEach(function (o) { if (o.k === 'd' && o !== e && hyp(o.x - e.x, o.y - e.y) < 90) hear(o, s.x, s.y); }); }

  /* ---- 魚雷と爆発 ---- */
  function fire(a) {
    if (G.over || G.won) return; if (G.amm < 1) { S.bad(); say(L('魚雷なし。補充を待とう', 'No torpedoes. Wait for a reload'), 1.6); return; } var s = G.sub; G.amm--; G.shots++; G.tor.push({ x: s.x + Math.cos(a) * 12, y: s.y + Math.sin(a) * 12, a: a, t: 0, id: ++G.cid, near: null }); K.ring(s.x + Math.cos(a) * 16, s.y + Math.sin(a) * 16, '#ffe9a8', 30, 4, 0.3); K.puff(s.x + Math.cos(a) * 14, s.y + Math.sin(a) * 14, 'rgba(200,240,250,.7)', 6, 50, 4, 0.5);
    snd(function () { S.noise(500, 0.5, 0.3, 3); S.tone(90, 0.3, 'sine', 0.3, 0.5); S.noise(1800, 1.1, 0.05, 0.6, 'bandpass', 2, 0.15); }); var R = G.port0 ? 170 : K.sg < 2 ? 210 : Math.min(330, 235 + K.sg * 12); rip(s.x, s.y, R, '255,190,90', 2); if (!K.gd) noise(s.x, s.y, R);
  }
  function capd(e, x, y) { var dx = x - e.x, dy = y - e.y, c = Math.cos(e.a), s = Math.sin(e.a), u = dx * c + dy * s, w = -dx * s + dy * c, m = e.hl - e.hw; return hyp(u - cl(u, -m, m), w) - e.hw; }
  // q：{ x,y,r 広さ, id 連鎖の番号, src 't'魚雷 'd'爆雷 'g'砲弾 'e'敵の魚雷 'm'機雷 'i'氷 's'船の誘爆, d おくれ }
  function boom(x, y, r, id, src, d) { G.bq.push({ x: x, y: y, r: r, id: id, src: src, d: d || 0 }); }
  function burst(q) {
    var s = G.sub, small = q.src === 'd' || q.src === 'g' || q.src === 'e', big = !small, x = q.x, y = q.y, R = q.r; G.foam.push({ x: x, y: y, R: R * 0.9, t: 0 }); var many = G.fl.filter(function (f) { return f.t < 0.6 && hyp(f.x - x, f.y - y) < 90; }).length; if (many < 3) K.ring(x, y, '#ffffff', R * 1.25, 6, 0.4); if (big && !many) K.ring(x, y, 'rgba(170,240,255,.8)', R * 2.6, 5, 0.95);
    if (q.src !== 'i') { K.sparks(x, y, '#ffe9a0', big ? 20 : 7, big ? 330 : 190, null, 0, 0.5); K.puff(x, y, '#ff9a3c', big ? 9 : 4, 110, R * 0.2, 0.5); } K.puff(x, y, 'rgba(235,250,255,.85)', big ? 9 : 7, 90, R * 0.17, 0.8); if (big && q.src !== 'i') K.puff(x, y, 'rgba(40,48,58,.75)', 6, 60, R * 0.2, 1.1);
    G.fl.push({ x: x, y: y, r: R, t: 0, T: big ? 0.75 : 0.45, c: q.src === 'i' ? 1 : 0 }); if (G.fl.length > 14) G.fl.shift(); light(x, y, big ? 1 : 0.26, big ? 0.5 : 0.05); K.shake(big ? 6 + R * 0.06 : 3.5); snd(function () { S.boom(big ? 1.15 : 0.6); if (big) S.noise(240, 1.4, 0.3, 0.3, 'lowpass'); });
    if (q.src !== 'x') G.en.slice().forEach(function (e) { if (!e.dead && e.id !== q.own && capd(e, x, y) <= (small ? 13 : R) && !(q.src === 'd' && e.k === 'd') && !(small && (e.k === 'c' || e.k === 'b')) && !(q.src !== 't' && q.src !== 's' && e.k === 'a')) damage(e, q); });
    G.mine.forEach(function (m) { if (!m.x2 && hyp(m.x - x, m.y - y) < R + 7) { m.x2 = 1; boom(m.x, m.y, 54, q.id, 'm', 0.16); } }); if (big) G.ch.forEach(function (h) { if (!h.x2 && hyp(h.x - x, h.y - y) < R) h.t = Math.min(h.t, 0.12); });
    if (big && q.src !== 'i') G.rocks.slice().forEach(function (o) { if (o.ice && !o.brk && hyp(o.x - x, o.y - y) < R + o.R * 0.7) crack(o, q.id, 0.12); });
    if ((small || q.src === 'm') && !K.gd && !G.demo && hyp(s.x - x, s.y - y) < R + 5) hurt(q);
  }
  // 氷山がくずれる：広い波で、まわりの船をまとめて沈める
  function crack(o, id, d) { if (o.brk) return; o.brk = 1; boom(o.x, o.y, o.r0 + 58, id, 'i', d); G.icq.push({ y: o.y0, v: o.v, r: o.r0, t: 13, i: o.i }); snd(function () { S.noise(3800, 0.5, 0.35, 0.3); S.tone(700, 0.4, 'triangle', 0.12, 0.3); }); }
  function shatter(o) { G.rocks.splice(G.rocks.indexOf(o), 1); K.chunks(o.x, o.y, ['#ffffff', '#d4f0fb', '#9fd6ec', '#6fb8d8'], 34, 260, 10); K.puff(o.x, o.y, 'rgba(245,252,255,.9)', 14, 150, 14, 0.9); for (var i = 0; i < 5; i++) { var a = i * 1.257 + 0.4; G.bits.push({ x: o.x + Math.cos(a) * 22, y: o.y + Math.sin(a) * 22, vx: Math.cos(a) * 26, vy: Math.sin(a) * 26, a: a, t: 0, r: 7 + (i % 3) * 3 }); } }
  function hurt(q) { var s = G.sub; if (s.inv > 0 || G.over > 0 || G.won || K.state !== 'play') return; s.hp--; s.inv = 3.2; G.why = q.src; var a = Math.atan2(s.y - q.y, s.x - q.x); s.kx = Math.cos(a) * 120; s.ky = Math.sin(a) * 120; S.hurt(); S.clang(); K.stop(0.1); K.shake(13); K.flash('#ff3a2a', 0.28); K.num(s.x, s.y - 26, L('船体にあな！', 'Hull hit!'), '#ff9a8a', 18, 1.1); if (s.hp <= 0) { G.over = 2; G.aim = null; boom(s.x, s.y, 40, 0, 'x', 0.3); boom(s.x + 8, s.y - 6, 50, 0, 'x', 0.7); K.slow(0.45, 1.2); } }
  function chain(id) { return G.chn[id] || (G.chn[id] = { n: 0, p: 0, o: {} }); }
  function hitB(e, q, C0, p, a, b) { e.hp -= p; e.fire = (e.fire || 0) + 1; e.fx = e.fx || []; if (e.fx.length < 4) e.fx.push(cl((q.x - e.x) * Math.cos(e.a) + (q.y - e.y) * Math.sin(e.a), -58, 58)); add(100 * p, C0); G.cmb = { a: a, b: b || L('あと', '') + Math.max(0, e.hp) + L('で沈む', ' more to sink'), t: 0, n: 2 }; K.stop(0.09); K.slow(0.35, 0.6); K.chunks(q.x, q.y, ['#8f9aa5', '#5a6670', '#d8b25a'], 14, 190, 6); snd(S.crit); }
  // 戦艦：前と中ほどは装甲。後ろのエンジンはむき出しで、2倍きいて足も止まる
  function hitShip(e, q, C0) {
    var u = (q.x - e.x) * Math.cos(e.a) + (q.y - e.y) * Math.sin(e.a), i = u > 24 ? 0 : 1, arm = e.arm;
    if (q.src !== 't') hitB(e, q, C0, 1, L('戦艦にひびいた！', 'It shook the battleship!'));
    else if (u < -30 && e.shd > 0) { e.nr = 1; G.cmb = { a: L('ふたが閉まっている！', 'The shutter is closed!'), b: L('光るまで待とう', 'Wait until it glows'), t: 0, n: 1 }; K.chunks(q.x, q.y, ['#c4d0da', '#8f9fae'], 8, 160, 5); snd(S.clang); }
    else if (u < -30) { e.stp = 3; e.shd = 6; e.eng = (e.eng || 0) + 1; hitB(e, q, C0, 2, L('エンジンに命中！ 2倍！', 'Engine hit! Double!')); boom(e.x - Math.cos(e.a) * 62, e.y - Math.sin(e.a) * 62, 26, q.id + 0.5, 'x', 0.2); }
    else if (arm[i]) { arm[i] = 0; e.nr = 1; G.cmb = { a: L('装甲をはがした！', 'Armor stripped!'), b: L('同じ所か、後ろをねらえ', 'Hit there again, or the stern'), t: 0, n: 1 }; add(50, C0); K.chunks(q.x, q.y, ['#c4d0da', '#8f9fae', '#5f6e7c'], 16, 210, 8); K.stop(0.06); snd(S.clang); snd(S.crit); }
    else { e.gun[i] = 0; hitB(e, q, C0, 1, e['g' + i] ? L('命中！', 'Hit!') : L('主砲をこわした！', 'Gun destroyed!')); e['g' + i] = 1; }
    if (e.hp <= 5 && !e.mad && e.hp > 0) { e.mad = 1; say(L('戦艦がおこった！ 砲撃が速くなる', 'It is furious! Faster shelling'), 3); } if (e.hp <= 9 && !e.cal && e.hp > 0) { e.cal = 1; say(L('駆逐艦がたすけに来た！', 'Destroyers come to help!'), 2.6); [0, 1].forEach(function (i) { var d = patrol({ d: { r: 1 + i, lt: i } }); hear(d, G.sub.x, G.sub.y); }); }
  }
  function kinds(k) { var g = C().g; return g.k === '*' ? true : g.k.indexOf(k) >= 0; }
  function damage(e, q) {
    var bs = e.k === 'c' || e.k === 'b'; if (bs && (e.last === q.id && G.now - e.lt0 < 0.6)) return; e.last = q.id; e.lt0 = G.now; var C0 = chain(q.id), un = G.now - e.seen, lp = G.lastPing, s = G.sub;
    if (e.k === 'b') { hitShip(e, q, C0); if (e.hp > 0) return; } else if (e.k === 'c') { hitB(e, q, C0, 1, L('空母に命中！', 'Carrier hit!')); if (e.hp === 7 && !G.demo) half(e); if (e.hp === 4 && !G.demo) { addPlane(0.5); say(L('飛行機がふえた！ あと少しだ', 'Another plane! Almost there'), 3); } if (e.hp > 0) return; }
    e.dead = 1; G.en.splice(G.en.indexOf(e), 1); C0.n++; var D = KD[e.k], o = C0.o; if (un > 2.4 && q.src === 't' && !K.gd && e.k !== 'a') o.dark = 1; if (e.k === 'd' && lp && G.now - lp.t < 14 && hyp(e.x - lp.x, e.y - lp.y) < lp.r && hyp(s.x - lp.x, s.y - lp.y) > 60) { o.lure = 1; G.lure++; } if (q.src === 'd' || q.src === 'e' || q.src === 'g') o.own = 1; if (q.src === 'm') o.mine = 1; if (q.src === 'i') o.ice = 1;
    var pt = D.p * Math.min(3, C0.n) + (o.dark && !o.dk ? 100 : 0) + (o.lure && !o.lk ? 200 : 0); if (o.dark) o.dk = 1; if (o.lure && !o.lk) { o.lk = 1; if (s.hp < 4 && !K.gd && (K.sg < 4 || G.now - (G.fixT || -99) > 30)) { s.hp++; o.fix = 1; G.fixT = G.now; } } add(pt, C0); G.maxN = Math.max(G.maxN, C0.n); if (!K.gd && kinds(e.k)) { G.cnt++; G.pop = 0.5; if (e.k === 'a' && G.cnt === 2) { patrol({ d: { r: 1, lt: 1 } }); say(L('警報だ！ 見回りの艦がふえた', 'Alarm! Another guard is coming'), 3); } } if (mer(e)) G.sunk++;
    if (!(G.won && !bs)) G.cmb = { a: C0.n >= 2 ? C0.n + L('隻まとめて撃沈！', ' ships at once!') : D.n + L(' 撃沈！', ' sunk!'), b: (o.ice ? L('氷くずし　', 'Ice fall!  ') : o.mine ? L('機雷にぶつけた　', 'Mine trap!  ') : o.lure ? (o.fix ? L('おとり成功　船体+1　', 'Decoy! Hull +1  ') : L('おとり成功　', 'Decoy!  ')) : o.own ? L('同士討ち　', 'Friendly fire!  ') : o.dark ? L('暗闇の一撃　', 'Blind shot!  ') : '') + '+' + C0.p, t: 0, n: C0.n };
    G.wr.push({ k: e.k, x: e.x, y: e.y, a: e.a, t: 0, burn: 5.5, s: e.id % 2 ? 1 : -1, v: e.v }); if (G.wr.length > 12) G.wr.shift(); K.chunks(e.x, e.y, e.k === 'd' || e.k === 'u' ? ['#9aa8b4', '#5f6d79', '#c33a2c'] : ['#d8b070', '#c4552a', '#4a86b8', '#e8e2d0'], 14 + C0.n * 3, 200, 6);
    if (!G.demo) { K.stop(Math.min(0.13, 0.05 + C0.n * 0.03)); K.slow(C0.n > 1 ? 0.25 : 0.4, Math.min(1, 0.4 + C0.n * 0.18)); if (C0.n > 1) { K.shake(8 + C0.n * 2); S.gem(); } } if (D.ch) boom(e.x, e.y, D.ch, q.id, 's', 0.2);
    if (!bs) G.en.forEach(function (o) { if (mer(o) && o.lane === e.lane && !o.fl && !hold()) o.fl = 1; });
    if (bs) bossDown(e); else if (G.port0 && !K.gd && G.cnt >= C().g.n) { if (!G.esc) { G.esc = 1; G.nextC = 1; G.lastC = -99; say(L('やった！ 出ていく船について、外へ逃げろ', 'Now escape! Follow a ship out the gate'), 5); snd(S.up); } }
    else if (!K.gd && !G.demo && !C().boss && G.cnt >= C().g.n && !G.won) { G.won = 2.6; G.ch = []; G.sh = []; G.et = []; G.aim = null; K.slow(0.3, 1.2); }
  }
  function add(p, C0) { G.score += p; C0.p += p; }
  function half(e) { say(L('敵の潜水艦がまもりに来た。あわに注意！', 'An enemy sub joins! Watch for bubbles'), 3.6); sub2(2); }
  function bossDown(e) { G.won = 4.2; G.ch = []; G.sh = []; G.et = []; G.aim = null; G.pn = []; G.en.forEach(function (o) { if (o.k === 'd') { o.st = 'patrol'; o.lt = 0; o.so = 0; } }); G.cmb = { a: KD[e.k].n + L(' 撃沈！', ' sunk!'), b: '+' + KD[e.k].p, t: 0, n: 5, hold: 4 }; K.slow(0.22, 1.5); K.stop(0.16); for (var i = 0; i < 9; i++) { var u = (Math.random() - 0.5) * 140, w = (Math.random() - 0.5) * 26; boom(e.x + Math.cos(e.a) * u - Math.sin(e.a) * w, e.y + Math.sin(e.a) * u + Math.cos(e.a) * w, 34 + i * 5, -1, 's', 0.25 + i * 0.3); } }

  /* ---- 進める ---- */
  function drift(o, dt, k) { if (!G.flow.length) return; var f = flow(o.x, o.y); if (f) { o.x += f.x * dt * (k || 1); o.y += f.y * dt * (k || 1); } return f; }
  function step(dt) {
    var s = G.sub, i, e, p, q; G.now += dt; G.pcd = Math.max(0, G.pcd - dt); G.lh -= dt; if (G.lh <= 0) G.light = Math.max(0, G.light - dt * 0.75); G.pl = Math.max(0, G.pl - dt * 0.42); s.inv = Math.max(0, s.inv - dt); G.rocks.forEach(function (r) { r.lit = Math.max(0, r.lit - dt * 0.5); });
    if (G.amm < G.mxA && !G.over) { G.rl += dt / G.rlT; if (G.rl >= 1) { G.rl = 0; G.amm++; snd(function () { S.tone(300, 0.06, 'square', 0.04); S.tone(450, 0.08, 'square', 0.04, 0, 0.07); }); } }
    if (G.port0) { var gt = G.en.some(function (e) { return mer(e) && Math.abs(e.y - 317) < 74 && Math.abs(e.x - 210) < 40; }); G.gate = cl(G.gate + (gt ? 1 : -0.8) * dt, 0, 1); G.hid = !G.over && G.en.some(function (e) { return mer(e) && capd(e, s.x, s.y) < 46; }) ? 1 : 0; }
    stepIce(dt);
    // 自分：目的地が遠いと全速（うるさい）、近いとゆっくり（静か）
    var sp = 0, dd = 0; if (s.dest && !G.over) { var dx = s.dest.x - s.x, dy = s.dest.y - s.y; dd = hyp(dx, dy); if (dd < 4) s.dest = G.mv ? s.dest : null; else { sp = dd > 105 ? FAST : Math.min(SLOW, dd * 3 + 8); var ta = Math.atan2(dy, dx), da = K.angd(s.a, ta); s.a += cl(da, -5.5 * dt, 5.5 * dt); } } G.fast = sp > SLOW + 1; s.v += (sp - s.v) * Math.min(1, dt * 7);
    if (s.dest && dd > 4) { var ma = Math.atan2(s.dest.y - s.y, s.dest.x - s.x); s.x += Math.cos(ma) * Math.min(s.v * dt, dd); s.y += Math.sin(ma) * Math.min(s.v * dt, dd); } if (s.kx) { s.x += s.kx * dt; s.y += s.ky * dt; s.kx *= Math.pow(0.01, dt); s.ky *= Math.pow(0.01, dt); }
    G.inF = !G.over && drift(s, dt); q = pushOut(s, 8); if (q && s.dest && !q.w) { var ra = Math.atan2(s.y - q.y, s.x - q.x), ta2 = Math.atan2(s.dest.y - s.y, s.dest.x - s.x), side = K.angd(ra, ta2) > 0 ? 1 : -1; s.x += Math.cos(ra + side * 1.571) * s.v * 0.7 * dt; s.y += Math.sin(ra + side * 1.571) * s.v * 0.7 * dt; if (inRock(s.dest.x, s.dest.y, 8) === q && dd < q.R + 24) s.dest = null; } if (G.port0 && q && q.w && !q.gate && s.dest && Math.abs(s.dest.x - s.x) < 5 && Math.abs(s.dest.y - s.y) < 60) s.dest = null; s.x = cl(s.x, 14, W - 14); s.y = cl(s.y, Y0 + 16, Y1 - 12);
    G.bubT = (G.bubT || 0) - dt * (0.3 + s.v / 26); if (G.bubT <= 0 && s.v > 6) { G.bubT = 0.22; G.bub.push({ x: s.x - Math.cos(s.a) * 18 + K.rnd(-2, 2), y: s.y - Math.sin(s.a) * 18 + K.rnd(-2, 2), t: 0, r: G.fast ? 3.4 : 2 }); } for (i = G.bub.length - 1; i >= 0; i--) { G.bub[i].t += dt; if (G.bub[i].t > 1.5) G.bub.splice(i, 1); }
    G.nz = (G.nz || 0) - dt; if (G.fast && G.nz <= 0) { G.nz = 0.75; rip(s.x, s.y, HEAR, '255,170,80', 2); snd(function () { S.noise(140, 0.3, 0.1, 0.8, 'lowpass'); }); } if (G.fast && !K.gd) noise(s.x, s.y, HEAR);
    for (i = G.pg.length - 1; i >= 0; i--) { p = G.pg[i]; p.r += p.sp * dt; if (p.r > p.max) { G.pg.splice(i, 1); continue; } stepWave(p); }
    for (i = G.rip.length - 1; i >= 0; i--) { G.rip[i].t += dt / 1.15; if (G.rip[i].t >= 1) G.rip.splice(i, 1); }
    G.en.slice().forEach(function (e) { if (!e.dead) moveShip(e, dt); });
    for (i = G.tor.length - 1; i >= 0; i--) stepTor(i, dt); for (i = G.et.length - 1; i >= 0; i--) stepEt(i, dt); stepShell(dt); stepPlane(dt); stepTower(dt);
    for (i = G.ch.length - 1; i >= 0; i--) { q = G.ch[i]; q.t -= dt; if (q.t <= 0) { G.ch.splice(i, 1); boom(q.x, q.y, 38, q.id, 'd'); } }
    for (i = G.bq.length - 1; i >= 0; i--) { q = G.bq[i]; q.d -= dt; if (q.d <= 0) { G.bq.splice(i, 1); if (q.src === 'i') { var o = G.rocks.filter(function (r) { return r.brk && hyp(r.x - q.x, r.y - q.y) < 14; })[0]; if (o) shatter(o); } burst(q); } } G.mine = G.mine.filter(function (m) { return !m.x2; });
    stepMine(dt);
    for (i = G.wr.length - 1; i >= 0; i--) { q = G.wr[i]; q.t += dt; q.burn -= dt; if (q.t < 2.4) { q.x += Math.cos(q.a) * q.v * 0.3 * dt; q.y += Math.sin(q.a) * q.v * 0.3 * dt; } if (q.burn > 0 && Math.random() < dt * 8) K.puff(q.x + K.rnd(-14, 14), q.y + K.rnd(-6, 6), Math.random() < 0.55 ? '#ff9a3c' : 'rgba(50,56,66,.7)', 1, 22, 5, 0.9); if (q.t > 8) G.wr.splice(i, 1); }
    for (i = G.foam.length - 1; i >= 0; i--) { G.foam[i].t += dt / 2.6; if (G.foam[i].t >= 1) G.foam.splice(i, 1); } for (i = G.fl.length - 1; i >= 0; i--) { G.fl[i].t += dt / G.fl[i].T; if (G.fl[i].t >= 1) G.fl.splice(i, 1); } for (i = G.pop3.length - 1; i >= 0; i--) { G.pop3[i].t += dt; if (G.pop3[i].t > 1.9) G.pop3.splice(i, 1); }
    if (G.entry) { G.entry.t -= dt; if (G.entry.t <= 0) G.entry = null; } if (G.cmb) { G.cmb.t += dt; if (G.cmb.t > (G.cmb.hold || 1.7)) G.cmb = null; } if (G.pop > 0) G.pop -= dt; if (G.back > 0) G.back -= dt; if (G.okT > 0) G.okT -= dt;
  }
  // 音の輪。緑＝自分、氷の色＝氷からはね返った音、赤＝敵の探信音
  function stepWave(p) {
    var s = G.sub; if (p.red) { if (!p.hit.s && hyp(s.x - p.x, s.y - p.y) < p.r) { p.hit.s = 1; if (!G.over && !G.won && p.src && !p.src.dead) { if (!reach(p, s.x, s.y) || still()) { if (hyp(s.x - p.x, s.y - p.y) < p.max - 8) { G.pass++; G.okT = 0.9; K.ring(s.x, s.y, '#8dffc8', 26, 4, 0.5); snd(function () { S.tone(700, 0.12, 'sine', 0.06, 1.3); }); } } else spotted(p); } } return; }
    if (p.ice && p.ice.ech !== undefined && p.r > p.ice.ech * 275) { var ic = p.ice; if (!ic.brk) { ic.lit = 1; K.ring(ic.x, ic.y, '#e8fbff', ic.R + 30, 6, 0.6); wave(ic.x, ic.y, 0, 215, 190, null, ic); once('ic', L('音が氷ではねた！ 敵はあの氷へ来る', 'It bounced! They will rush to that ice'), 3.5); snd(function () { S.tone(1580, 0.9, 'sine', 0.09, 0.97); }); } delete ic.ech; }
    G.en.forEach(function (e) { if (p.hit[e.id] || hyp(e.x - p.x, e.y - p.y) > p.r) return; p.hit[e.id] = 1; if (!reach(p, e.x, e.y) || e.y < 40 || e.x < -30 || e.x > W + 30) return; var d = e.k === 'd' || e.k === 'u'; ghost(e); e.pop = 0.35; K.ring(e.x, e.y, d ? '#ffb09a' : '#b8ffd8', 34, 3, 0.5); snd(function () { S.tone(d ? 420 : e.k === 'c' || e.k === 'b' ? 260 : e.k === 't' ? 990 : 830, 0.22, 'sine', 0.1, 0.96); S.tone(d ? 210 : 1660, 0.12, 'triangle', 0.04, 0.9); }); if (hold() || p.ec) return; if (p.ice && !p.ice.brk && e.k === 'd') hear(e, p.ice.x, p.ice.y, p.ice); else hear(e, p.x, p.y); });
    G.mine.forEach(function (m) { if (!m.kn && hyp(m.x - p.x, m.y - p.y) < p.r && reach(p, m.x, m.y)) { m.kn = 1; m.pop = 0.35; K.ring(m.x, m.y, '#ffb09a', 24, 3, 0.4); snd(function () { S.tone(620, 0.08, 'square', 0.03); }); } }); G.rocks.forEach(function (r) { if (!p.hit['r' + r.s] && hyp(r.x - p.x, r.y - p.y) - r.R < p.r) { p.hit['r' + r.s] = 1; r.lit = 1; } });
  }
  function stepTor(i, dt) {
    var o = G.tor[i], hit = null, r; o.t += dt; o.x += Math.cos(o.a) * TV * dt; o.y += Math.sin(o.a) * TV * dt; drift(o, dt); o.bt = (o.bt || 0) - dt; if (o.bt <= 0) { o.bt = 0.035; G.bub.push({ x: o.x - Math.cos(o.a) * 9, y: o.y - Math.sin(o.a) * 9, t: 0.35, r: 2.3, w: 1 }); }
    G.en.forEach(function (e) { if (hit) return; var d = capd(e, o.x, o.y); if (d < 3) hit = e; else if (d < 26 && !e.vis && (!o.near || o.near.d > d)) o.near = { d: d, e: e, x: e.x, y: e.y }; }); G.mine.forEach(function (m) { if (!hit && !m.x2 && hyp(m.x - o.x, m.y - o.y) < 9) hit = m; });
    if (hit) { G.tor.splice(i, 1); hit.nr = 0; if (hit.k) { G.hits++; G.hitE = hit; } boom(o.x, o.y, 36, o.id, 't'); if (hit.k && G.amm < G.mxA && !K.gd && hit.k !== 'b' && hit.k !== 'c') { G.amm++; G.back = 0.8; } return; }
    if (r = inRock(o.x, o.y, 1)) { G.tor.splice(i, 1); if (r.ice) { crack(r, o.id, 0); return; } boom(o.x, o.y, 26, o.id, 't'); return; }
    if (o.x < -8 || o.x > W + 8 || o.y < Y0 - 6 || o.y > Y1 + 8) { G.tor.splice(i, 1); if (o.near && !G.demo && !K.gd) say(L('おしい！ すぐ横を通った', 'So close! It just missed'), 1.6); } else if (o.near && !o.nd && capd(o.near.e, o.x, o.y) > o.near.d + 6) { o.nd = 1; rip(o.near.e.x, o.near.e.y, 34, '255,255,255', 2); }
  }
  // 敵の魚雷：赤い筋。岩でふせげる。味方どうしにも当たる
  function stepEt(i, dt) {
    var o = G.et[i], s = G.sub, hit; o.t += dt; o.x += Math.cos(o.a) * 142 * dt; o.y += Math.sin(o.a) * 142 * dt; o.bt = (o.bt || 0) - dt; if (o.bt <= 0) { o.bt = 0.04; o.tr.push([o.x, o.y]); if (o.tr.length > 46) o.tr.shift(); }
    hit = hyp(o.x - s.x, o.y - s.y) < 14 && !G.over && s.inv <= 0; if (!hit && o.t > 0.5) G.en.forEach(function (e) { if (e.id !== o.own && capd(e, o.x, o.y) < 3) hit = true; }); if (hit || inRock(o.x, o.y, 1)) { G.et.splice(i, 1); boom(o.x, o.y, 30, o.id, 'e'); return; } if (o.x < -20 || o.x > W + 20 || o.y < Y0 - 10 || o.y > Y1 + 10) G.et.splice(i, 1);
  }
  function stepMine(dt) {
    var s = G.sub; G.mine.forEach(function (m) { var d = hyp(m.x - s.x, m.y - s.y); m.pop = Math.max(0, (m.pop || 0) - dt); if (!m.kn && d < (G.fast ? 46 : 80)) { m.kn = 1; m.pop = 0.35; snd(function () { S.tone(620, 0.08, 'square', 0.04); }); } if (d < 15 && !G.over && !G.won && s.inv <= 0) { m.x2 = 1; boom(m.x, m.y, 50, ++G.cid, 'm'); return; }
      G.en.forEach(function (e) { if (!m.x2 && e.k !== 'n' && capd(e, m.x, m.y) < 6) { m.x2 = 1; boom(m.x, m.y, 50, ++G.cid, 'm'); } }); });
  }
  // 氷山：ゆっくり流れ、画面のはしまで行くと反対から戻る。割れたら、しばらくして新しいのが来る
  function stepIce(dt) {
    var i; if (G.bits.length) for (i = G.bits.length - 1; i >= 0; i--) { var b = G.bits[i]; b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vx *= Math.pow(0.4, dt); b.vy *= Math.pow(0.4, dt); if (b.t > 4) G.bits.splice(i, 1); }
    if (!C().ice || G.demo) return; G.rocks.forEach(function (q) { if (!q.ice || q.brk) return; if (q.mk > 0) q.mk -= dt; var d = q.v > 0 ? 1 : -1, x = d > 0 ? q.x : W - q.x; q.x += (x < 34 && !G.rocks.some(function (o) { return o !== q && o.ice && o.y0 === q.y0 && (o.x - q.x) * d > 0 && Math.abs(o.x - q.x) < 88; }) ? 26 * d : q.v) * dt; if (d > 0 && q.x > W + 52) q.x = -52; if (d < 0 && q.x < -52) q.x = W + 52; });
    for (i = G.icq.length - 1; i >= 0; i--) { var n = G.icq[i]; n.t -= dt; if (n.t <= 0) { var x = n.v > 0 ? -50 : W + 50; if (G.rocks.some(function (q) { return q.ice && q.y0 === n.y && Math.abs(q.x - x) < 86; })) continue; G.icq.splice(i, 1); G.rocks.push(mkIce(x, n.y, n.r, n.v, n.i)); } }
  }
  function moveShip(e, dt) {
    var s = G.sub, d = hyp(e.x - s.x, e.y - s.y), st = hold(), f; e.pop = Math.max(0, (e.pop || 0) - dt); e.ex = Math.max(0, (e.ex || 0) - dt * 0.8); e.lon = 0;
    if (e.k === 'd') { if (!st) moveD(e, dt, d); } else if (e.k === 'u') { if (!st) moveU(e, dt, d); }
    else if (e.lane && !st) {
      e.stp = Math.max(0, (e.stp || 0) - dt); e.shd = Math.max(0, (e.shd || 0) - dt); e.v0 = KD[e.k].v * (C().vk || 1) * (e.fl ? 1.35 : 1) * ((e.k === 'c' || e.k === 'b') && e.s < 95 ? 3 : 1) * (e.mad ? 1.3 : 1); if (e.stp > 0) e.v0 = 0; e.v += (e.v0 - e.v) * Math.min(1, dt * (e.k === 'b' ? 1.2 : 9)); if (e.fl) e.off = Math.min(12, e.off + dt * 6); f = G.flow.length && flow(e.x, e.y); e.s += (e.v + (f ? f.x * Math.cos(e.a) + f.y * Math.sin(e.a) : 0)) * dt; place(e);
      if (e.s > e.lane.len && e.lane.l0) e.s = e.lane.l0; else if (e.s > e.lane.len + 30) { if (e.k === 'c') { e.lane = G.lanes[(G.lanes.indexOf(e.lane) + 1) % G.lanes.length]; e.s = -60; e.gh = null; place(e); say(L('空母が引き返してきた！', 'The carrier is coming back!'), 3); entryOf(e.lane, 1); } else { G.en.splice(G.en.indexOf(e), 1); e.dead = 1; return; } }
      if (e.k === 'b') stepBattle(e, dt); if (e.k === 'n') { e.mt = (e.mt === undefined ? 2.5 : e.mt) - dt; if (e.mt <= 0 && e.x > 30 && e.x < W - 30) { e.mt = 2.6; if (G.mine.length < C().mines) { G.mine.push({ x: e.x - Math.cos(e.a) * 24, y: e.y + (e.id % 2 ? 34 : 62) + 14 * Math.sin(e.s) }); rip(e.x, e.y, 26, '255,160,130', 1.8); } } }
    }
    if (e.dead) return; var v = Math.max(G.light, lampAt(e.x, e.y), cl((52 - d) / 14, 0, 1)), dawn = G.demo ? 0 : cl((G.t - (C().t - 34)) / 34, 0, 1) * 0.5; if ((e.k === 'c' || e.k === 'b') && e.fire) v = 1; if (e.lt) v = Math.max(v, 0.75); if (e.k === 'a' || G.port0 && mer(e)) v = 1; v = Math.max(v, dawn); if (e.vis > 0.32 && v <= 0.32) ghost(e); e.vis = v; if (v > 0.32) { e.seen = G.now; e.gh = null; } if (e.gh) { e.gh.t += dt; if (e.gh.t > e.gh.T) e.gh = null; }
    // 静かにしていると、近くの船の音が聞こえる。爆走する駆逐艦の音はどこでも聞こえる
    e.rt -= dt; if (e.rt <= 0 && e.k !== 'u') { var run = e.k === 'd' && e.st === 'alert'; e.rt = run ? 0.55 : 1.8; if (v < 0.5 && (run || !G.fast && d < HEAR)) { rip(e.x, e.y, run ? 28 : e.k === 'c' || e.k === 'b' ? 60 : 24, run ? '255,120,90' : e.k === 'd' ? '255,160,130' : '150,240,230', run ? 2.2 : 1.6); if (!run) snd(function () { S.tone(e.k === 'd' ? 95 : 68, 0.16, 'triangle', 0.06, 0.8); }); } }
  }
  // サーチライトに照らされているか（岩・壁・船のかげは見えない）
  function litBy(x, y, a, len, w) { var s = G.sub, d = hyp(s.x - x, s.y - y); return d < len && !G.hid && !G.over && Math.abs(K.angd(a, Math.atan2(s.y - y, s.x - x))) < w && los(x, y, s.x, s.y); }
  function moveD(e, dt, d) {
    var s = G.sub, tx, ty, sp = 34, dd; if (e.gd) return; e.dc = Math.max(0, (e.dc || 0) - dt); e.lt0 = e.lt0 || 0;
    if (e.lt) { var la = e.a + 0.5 * Math.sin(G.now * 1.1 + e.id); if (e.st === 'chase') la = Math.atan2(s.y - e.y, s.x - e.x); e.la = (e.la === undefined ? la : e.la) + cl(K.angd(e.la === undefined ? la : e.la, la), -2.6 * dt, 2.6 * dt); var see = !G.won && litBy(e.x, e.y, e.la, LR, LW + 0.06); e.lit = cl((e.lit || 0) + (see ? dt : -dt), 0, 0.5);
      e.bl = Math.max(0, (e.bl || 0) - dt); if (see && e.lit > 0.36 && !(e.bl > 0) && e.st !== 'chase' && !K.gd) { e.st = 'chase'; e.los = 0; e.cht = 0; e.ex = 1; e.dc = 0.7; say(G.port0 ? L('見つかった！ 岸壁か船のかげへ', 'Seen! Hide by a pier or a ship') : L('見つかった！ 岩のうしろへ', 'Seen! Get behind a rock'), 2); snd(S.alert); } }
    if (e.st === 'chase') { e.cht += dt; if (los(e.x, e.y, s.x, s.y) && d < 150 && !G.hid && !G.won && !G.over && e.cht < (G.port0 ? 5.5 : 7.5)) { e.los = 0; e.tx = s.x; e.ty = s.y; } else { e.los += dt; if (e.los > 1) { e.bl = 5; e.st = 'search'; e.n = 3; e.sx = e.tx; e.sy = e.ty; e.dt = 0.5; e.ic = null; e.oa = Math.atan2(e.y - e.sy, e.x - e.sx); if (!G.over && !G.won) { G.lost++; add(50, chain('l' + e.id)); say(L('まいた！', 'You lost them!'), 1.4); snd(S.up); } } } tx = e.tx; ty = e.ty; sp = e.dc > 1.1 ? 14 : 56; if (d < 46 && !(e.dc > 0) && e.los === 0) { e.dc = G.port0 ? 2.8 : 2.2; drop(e, s.x, s.y); } }
    else if (e.st === 'patrol') { if (!e.rte) { e.rte = G.rts[0]; e.ri = 1; e.r1 = 1; } var w = e.rte[e.ri]; if (hyp(w[0] - e.x, w[1] - e.y) < 24) { e.ri = e.ri + 1 < e.rte.length ? e.ri + 1 : e.r1; w = e.rte[e.ri]; } tx = w[0]; ty = w[1]; }
    else if (e.st === 'escort') { var q = e.ld; if (!q || q.dead) { e.st = 'patrol'; e.ld = null; return; } tx = q.x + Math.cos(q.a) * (e.ox + 20) - Math.sin(q.a) * e.oy; ty = q.y + Math.sin(q.a) * (e.ox + 20) + Math.cos(q.a) * e.oy; dd = hyp(tx - e.x, ty - e.y); sp = cl(dd * 0.9, q.v * 0.8, 46); }
    else if (e.st === 'alert') { if (e.ic) { if (e.ic.brk) { e.ic = null; } else { e.tx = e.ic.x; e.ty = e.ic.y; } } tx = e.tx; ty = e.ty; sp = 88 + K.sg * 1.2; dd = hyp(tx - e.x, ty - e.y); if (K.sg > 1 && dd > 70) { var zz = Math.sin(G.now * 2.6 + e.id) * dd * 0.55, za = Math.atan2(ty - e.y, tx - e.x) + 1.571; tx += Math.cos(za) * zz; ty += Math.sin(za) * zz; } if (dd < (e.ic ? e.ic.R + 22 : 20) && !(e.dc > 0)) { e.dc = 1.3; e.sr = e.ic ? e.ic.R + 20 : 34; e.oa = Math.atan2(e.y - e.ty, e.x - e.tx); if (e.ic) drop(e, e.tx + Math.cos(e.oa) * e.sr, e.ty + Math.sin(e.oa) * e.sr); else drop(e, e.tx, e.ty); if (K.sg > 6) drop(e, e.tx + Math.cos(e.oa + 2) * (e.sr + 12), e.ty + Math.sin(e.oa + 2) * (e.sr + 12)); e.st = 'search'; e.n = 0; e.sx = e.tx; e.sy = e.ty; e.dt = 1.15; } }
    else if (e.st === 'search') { var R = e.sr || 34; if (e.ic && !e.ic.brk) { e.sx = e.ic.x; e.sy = e.ic.y; } e.oa += dt * (R > 40 ? 0.7 : 1.25); tx = e.sx + Math.cos(e.oa) * R; ty = e.sy + Math.sin(e.oa) * R; sp = 46; e.dt -= dt; if (e.dt <= 0) { e.dt = 1.25; if (++e.n < (K.sg > 5 ? 6 : 4)) { e.dc = 1.2; var a = e.n * 2.3 + e.id, r = 14 + e.n * (K.sg > 5 ? 15 : 11) + (e.ic ? R - 14 : 0); drop(e, e.sx + Math.cos(a) * r, e.sy + Math.sin(a) * r); } else if (e.n >= (K.sg > 5 ? 7 : 6)) { e.st = e.ld && !e.ld.dead ? 'escort' : 'patrol'; e.ic = null; e.sr = 0; } } }
    if (e.so) sonar(e, dt, d, K.sg === 4 ? 330 : 240, K.sg === 4 ? 5 : 4.3); if (e.dead) return;
    // 真上に来られたら、静かでも見つかる
    if (!G.over && !K.gd && !G.demo && !G.hid && e.st !== 'alert' && e.st !== 'chase' && d < (s.v > 8 ? 38 : 22)) hear(e, s.x, s.y);
    steer(e, tx, ty, sp, dt); G.en.forEach(function (o) { if (o === e || o.k !== 'd') return; var x = e.x - o.x, y = e.y - o.y, m = hyp(x, y) || 1; if (m < 30) { e.x += x / m * 26 * dt; e.y += y / m * 26 * dt; } });
  }
  // ふだんの駆逐艦は機雷をよける。音へ急ぐ時（alert・chase）は、よけない
  function steer(e, tx, ty, sp, dt) {
    var see = e.st !== 'alert' && e.st !== 'chase', want = Math.atan2(ty - e.y, tx - e.x), best = want, i, off = [0, 0.5, -0.5, 1, -1, 1.5, -1.5, 2, -2]; function bad(x, y) { if (e.ic && inRock(x, y, 11) === e.ic) return false; if (inRock(x, y, 11)) return true; return see && G.mine.some(function (m) { return hyp(m.x - x, m.y - y) < 22; }); }
    for (i = 0; i < off.length; i++) { var w = want + off[i]; if (!bad(e.x + Math.cos(w) * 22, e.y + Math.sin(w) * 22) && !bad(e.x + Math.cos(w) * 44, e.y + Math.sin(w) * 44)) { best = w; break; } }
    e.a += cl(K.angd(e.a, best), -3.2 * dt, 3.2 * dt); e.v += (sp - e.v) * Math.min(1, dt * 3); var tk = Math.max(0.25, Math.cos(K.angd(e.a, best))); e.x += Math.cos(e.a) * e.v * tk * dt; e.y += Math.sin(e.a) * e.v * tk * dt; if (G.flow.length) drift(e, dt, 0.5); pushOut(e, 9);
  }
  // 敵の探信音：1秒前に赤い丸がふくらむ → 赤い輪が広がる。動いていると見つかる
  function sonar(e, dt, d, max, T) { if (G.demo || G.won || e.st === 'alert' || e.st === 'chase') return; if (e.x < -10 || e.x > W + 10) return; e.sot -= dt; e.sw = e.sot < 1 ? 1 - e.sot : 0; if (e.sot <= 0) { e.sot = T; e.sw = 0; wave(e.x, e.y, 1, max, 105, e); snd(function () { S.tone(560, 0.7, 'sine', 0.09, 0.97); }); } }
  // 敵の潜水艦：あわだけ見える。音を聞くと、そこへ魚雷を撃って場所をかえる
  function sub2(i) { var r = G.rts[i]; return ship('u', { x: r[0][0], y: r[0][1], a: Math.atan2(r[1][1] - r[0][1], r[1][0] - r[0][0]), st: 'lurk', rte: r, ri: 1, r1: 1, sot: 5 + (i % 3) * 2.2, cd: 2, go: 0, bt: 0.4 }); }
  function uHear(e, x, y) { if (e.cd > 0 || e.aim) return; e.aim = { x: x, y: y, t: 0.75 }; e.ex = 1; snd(function () { S.tone(240, 0.3, 'triangle', 0.09, 1.5); }); }
  function moveU(e, dt, d) {
    var s = G.sub, w = e.rte[e.ri]; e.cd = Math.max(0, e.cd - dt); e.go = Math.max(0, e.go - dt); if (e.aim) { e.aim.t -= dt; if (e.aim.t <= 0 && !G.won) { var a = Math.atan2(e.aim.y - e.y, e.aim.x - e.x); e.aim = null; e.cd = 3.5; e.go = 1.8; if (!G.over) { (e.tw ? [-0.13, 0.13] : [0]).forEach(function (z) { G.et.push({ x: e.x + Math.cos(a + z) * 24, y: e.y + Math.sin(a + z) * 24, a: a + z, t: 0, id: ++G.cid, own: e.id, tr: [] }); }); rip(e.x, e.y, 40, '255,120,90', 2.4); K.ring(e.x, e.y, '#ff8a6a', 30, 4, 0.4); snd(function () { S.noise(420, 0.5, 0.22, 2.4); }); once('et', L('赤い筋は敵の魚雷。横へよけろ！', 'Red trail = enemy torpedo. Dodge sideways!'), 3); } } }
    if (hyp(w[0] - e.x, w[1] - e.y) < 20) { e.ri = e.ri + 1 < e.rte.length ? e.ri + 1 : e.r1; w = e.rte[e.ri]; } steer(e, w[0], w[1], e.aim ? 8 : e.go > 0 ? 62 : 25, dt); e.v0 = e.v;
    e.bt -= dt; if (e.bt <= 0) { e.bt = e.go > 0 ? 0.35 : 0.95; if (G.pop3.length < 14) G.pop3.push({ x: e.x - Math.cos(e.a) * 14, y: e.y - Math.sin(e.a) * 14, t: 0 }); if (d < 200) snd(function () { S.tone(520, 0.07, 'sine', 0.03, 1.8); }); }
    sonar(e, dt, d, 235, 7);
  }
  // 戦艦：聞こえた場所へ大砲。撃つ光で自分の姿も見える。岩のかげには砲弾が届かない
  function stepBattle(e, dt) {
    var s = G.sub; if (!e.arm) { e.arm = [1, 1]; e.gun = [1, 1]; e.sot = 7; e.gt = 3; e.ta = e.a; } sonar(e, dt, 0, 250, 9); var kn = G.now - (e.kt || -99) < 7.5; if (kn) e.ta += cl(K.angd(e.ta, Math.atan2(e.ky - e.y, e.kx - e.x)), -2.4 * dt, 2.4 * dt); e.gt -= dt; if (e.gt > 0 || !kn || G.over || G.won) return;
    e.gt = e.mad ? 3 : 4; var n = 0; [0, 1].forEach(function (i) { if (!e.gun[i]) return; var gx = e.x + Math.cos(e.a) * (i ? 4 : 46), gy = e.y + Math.sin(e.a) * (i ? 4 : 46), x = e.kx + (n ? Math.cos(s.a) * 44 : 0), y = e.ky + (n ? Math.sin(s.a) * 44 : 0), a = Math.atan2(y - gy, x - gx), dd = hyp(x - gx, y - gy), r = ray(gx, gy, a, dd); if (r < dd - 24) { x = gx + Math.cos(a) * (r + 4); y = gy + Math.sin(a) * (r + 4); } n++; G.sh.push({ x0: gx, y0: gy, x: cl(x, 12, W - 12), y: cl(y, Y0 + 14, Y1 - 10), t: -0.3 * i, T: 1.9, id: ++G.cid }); });
    if (!n) return; light(e.x, e.y, 0.42, 0.3); snd(function () { S.boom(0.8); S.noise(300, 0.7, 0.3, 0.4, 'lowpass'); }); K.shake(5);
  }
  function stepShell(dt) { for (var i = G.sh.length - 1; i >= 0; i--) { var q = G.sh[i], a = q.t; q.t += dt; if (a <= 0 && q.t > 0) { K.puff(q.x0, q.y0, '#ffd08a', 6, 90, 7, 0.4); K.ring(q.x0, q.y0, '#ffe9a8', 30, 5, 0.3); } if (q.t >= q.T) { G.sh.splice(i, 1); boom(q.x, q.y, 40, q.id, 'g'); } } }
  // 飛行機：決まった道をまわり、光の輪で下を照らす
  function stepPlane(dt) { var s = G.sub; G.pn.forEach(function (f) { f.s = (f.s + 52 * dt) % f.l.len; var p = at(f.l, f.s); f.x = p.x; f.y = p.y; f.a = p.a; if (hyp(f.x - s.x, f.y - s.y) < f.r && !G.over && !G.won) { f.in = (f.in || 0) + dt; if (f.in > 0.5) { f.in = -1.6; say(L('照らされた！ 光の輪から出ろ', 'You are lit up! Get out of the light'), 1.8); snd(S.alert); G.en.slice().forEach(function (e) { if (e.k === 'd' || e.k === 'u') hear(e, s.x, s.y); }); } } else f.in = Math.min(f.in || 0, 0); }); }
  function addPlane(u) { var r = mir(C().pl), l = smooth(r.concat([r[0]])); G.pn.push({ l: l, s: l.len * (u || 0), r: 42, x: l.p[0][0], y: l.p[0][1], a: 0 }); }
  // 港の入口の明かり：決まった間で首をふる
  function towA(t) { return t.a0 + (t.a1 - t.a0) * (0.5 + 0.5 * Math.sin(G.now / t.T * TAU + t.ph)); }
  function stepTower(dt) { if (!G.tw.length || K.gd || G.won) return; var s = G.sub; G.tw.forEach(function (t) { var see = litBy(t.x, t.y, towA(t), 165, 0.2); t.lit = cl((t.lit || 0) + (see ? dt : -dt), 0, 0.5); if (t.lit > 0.4 && !(G.now - (t.al || -9) < 4)) { t.al = G.now; say(L('明かりに見つかった！', 'The lamp found you!'), 1.6); snd(S.alert); if (!G.en.some(function (e) { return e.k === 'd' && e.y > 330; })) patrol({ d: { r: 2, lt: 1 } }); G.en.forEach(function (e) { hear(e, s.x, s.y); }); } }); }
  function drop(e, x, y) { x = cl(x, 12, W - 12); y = cl(y, Y0 + 12, Y1 - 8); G.ch.push({ x: x, y: y, t: 1.35, T: 1.35, id: ++G.cid }); K.ring(x, y, '#ffd0c0', 18, 3, 0.3); snd(function () { S.noise(700, 0.18, 0.16, 0.5); S.tone(180, 0.16, 'sine', 0.12, 0.6); }); }

  function update(dt) {
    var s = G.sub, o = C(); if (G.aim) dt *= 0.14; if (G.say) { G.say.t -= dt; if (G.say.t <= 0) G.say = null; }
    var k = K.keys, kx = (k.ArrowRight || k.d ? 1 : 0) - (k.ArrowLeft || k.a ? 1 : 0), ky = (k.ArrowDown || k.s ? 1 : 0) - (k.ArrowUp || k.w ? 1 : 0); if (kx || ky) { var m = hyp(kx, ky), r = k.Shift ? 150 : 70; s.dest = { x: cl(s.x + kx / m * r, 14, W - 14), y: cl(s.y + ky / m * r, Y0 + 16, Y1 - 12) }; G.kd = 1; } else if (G.kd) { G.kd = 0; s.dest = null; }
    step(dt); var al = G.en.some(function (e) { return e.st === 'alert' || e.st === 'search' || e.st === 'chase'; }); K.heat += ((al ? 0.9 : G.boss ? 0.6 : 0.2) - K.heat) * Math.min(1, dt * 2); G.disp += (G.score - G.disp) * Math.min(1, dt * 9);
    if (G.over) { G.over -= dt; if (G.over <= 0) finish(false); return; } if (G.won) { G.won -= dt; if (G.won <= 0) finish(true); return; } if (K.gd) { if (hold()) guideStep(dt); else live9(); return; }
    G.t += dt; if (G.t >= o.t) { G.why = 'dawn'; return finish(false); } if (G.t > o.t - 34) once('dw', o.tl ? L('敵の援軍が近い！ 急げ', 'Enemy backup is near! Hurry') : L('夜が明けはじめた！ 急げ', 'Dawn is breaking! Hurry'), 3.5);
    var ms = G.en.filter(mer).length, ds = G.en.filter(function (e) { return e.k === 'd'; }).length, more = o.cv.length && (G.cnt < o.g.n || G.esc), gap = G.esc ? 13 : o.gap;
    if (G.esc && s.y > 352 && !G.won) { G.won = 3; G.ch = []; G.aim = null; G.cmb = { a: L('脱出成功！', 'You escaped!'), b: '+1000', t: 0, n: 4, hold: 3 }; G.score += 1000; K.slow(0.4, 0.8); for (var bi2 = 0; bi2 < 6; bi2++) boom(70 + bi2 * 56, 120 + (bi2 % 3) * 60, 44, -2, 's', 0.2 + bi2 * 0.32); return; }
    if (more) { if (!ms) G.nextC -= dt; if (G.nextC <= 0 || G.cv && ms && ms < 5 && G.t - G.lastC > gap) { convoy(); G.nextC = 3.5; } }
    if (o.boss && !G.boss && G.cnt >= o.g.n) { G.boss = 1; G.bt = o.boss.t || 3.2; if (o.boss.k === 'c') { say(L('大型空母が近づいてくる…', 'A giant carrier is approaching…'), 3.2); snd(function () { [110, 98, 82].forEach(function (f, i) { S.tone(f, 1, 'sawtooth', 0.09, 0.9, i * 0.6); }); }); } }
    else if (G.boss === 1) { G.bt -= dt; if (G.bt <= 0) bossIn(o); }
    G.slot.forEach(function (q) { if (q.e && q.e.dead) { q.e = null; q.t = Math.max(q.t, G.t + q.d.re); } if (!q.e && G.t >= q.t && ds < o.mx) { patrol(q); ds++; } });
    if (o.us && G.uw < o.us.length && !G.en.some(function (e) { return e.k === 'u'; })) { G.ut -= dt; if (G.ut <= 0) { G.ut = 2.4; o.us[G.uw].forEach(function (i, j) { var e = sub2(i); e.tw = G.uw > 0 && !j; }); G.uw++; if (G.uw > 1) say(G.uw > 4 ? L('最後は3隻だ！', 'Three of them, the last!') : G.uw > 2 ? L('2隻いっしょだ！', 'Two at once now!') : L('次の潜水艦が来た', 'Another sub is here'), 2.6); } }
    if (o.plane && G.t > o.plane && !G.pn.length) { addPlane(0); say(L('飛行機だ！ 光の輪をよけろ', 'A search plane! Dodge the light'), 3.2); }

  }
  function bossIn(o) {
    G.boss = 2; var l = G.lanes[o.boss.l], c = ship(o.boss.k, { lane: l, s: -50, hp: o.boss.hp }); place(c); entryOf(l, 1);
    if (o.boss.k === 'c') { [[60, 40, 'so'], [-70, 38, 'lt']].forEach(function (q, i) { var p = at(l, 0); ship('d', { st: 'escort', ld: c, ox: q[0], oy: q[1], so: q[2] === 'so', sot: 4, lt: q[2] === 'lt', x: p.x - Math.cos(p.a) * i * 24, y: p.y - Math.sin(p.a) * i * 24, a: p.a }); }); say(L('大型空母が来た！ 魚雷10本で沈む', 'The carrier! 10 torpedoes to sink it'), 4); }
    else say(L('戦艦だ！ 光る後ろのエンジンをねらえ', 'Battleship! Aim at the glowing stern'), 4.5);
  }
  function finish(w) {
    var s = G.sub, o = C(), sc = G.score, acc = G.shots ? Math.round(G.hits / G.shots * 100) : 0, tl = Math.max(0, o.t - G.t), left = Math.max(0, o.g.n - G.cnt), c = boss(), nm = goalName(o.g.k); if (w) sc += 2000 + s.hp * 300 + Math.round(tl * 10); G.score = sc;
    K.end({ win: w, stars: s.hp >= 3 ? (tl >= o.s3 ? 3 : 2) : 1, title: w ? (K.sg === 10 ? L('海の王者！', 'King of the deep!') : L('作戦成功！', 'Mission complete!')) : G.why === 'dawn' ? (o.tl ? L('援軍が来た…', 'Backup arrived…') : L('夜が明けた…', 'Dawn has come…')) : L('潜水艦 沈没…', 'Your sub went down…'), sub: G.esc && !w ? L('あとは逃げるだけだった！', 'All that was left was to escape!') : w ? L('船体 ', 'Hull ') + s.hp + L('、残り ', ', ') + Math.floor(tl) + L('秒', 's left') : left ? nm + L(' あと', ': ') + left + L('隻だった', ' to go') : c ? KD[c.k].n + L('は、あと', ' needed ') + c.hp + L('で沈んだ！', ' more!') : L('あと一歩だった！', 'So close!'), score: sc,
      lines: [[o.g.n ? L('沈めた', 'Sunk: ') + nm : L('命中した魚雷', 'Torpedo hits'), o.g.n ? G.cnt : G.hits], [L('1本でまとめて', 'Best single shot'), G.maxN + L('隻', '')], [L('魚雷の命中', 'Torpedo accuracy'), acc + '%']], tip: w && s.hp >= 3 && tl >= o.s3 ? '' : TIP[K.sg - 1][G.why === 'dawn' ? 1 : 0] });
  }
  function goalName(k) { return k === 'd' ? L('駆逐艦', 'Destroyers') : k === 'u' ? L('敵の潜水艦', 'Enemy subs') : k === 'a' ? L('弾薬船', 'Ammo ships') : k === '*' ? L('敵の船', 'Enemy ships') : L('輸送船', 'Cargo ships'); }
  // 面ごとのコツ：[沈んだ時・ふだん, 時間切れの時]
  var TIP = [
    [L('音を出したら、すぐ静かにはなれる。近くを押すと静か', 'Ping, then slip away. Press close by to stay quiet'), L('丸いタンクの船をねらうと、まわりごと沈む', 'Hit round-tank ships to sink their neighbors')],
    [L('照らされたら、岩をはさんで反対がわへ', 'When lit, put a rock between you and the light'), L('追われていない間に、点線の先へ魚雷を', 'Between chases, fire ahead along the dots')],
    [L('機雷をはさんで音を出す。近い敵は魚雷で', 'Ping with mines in between. Torpedo the close ones'), L('音を出すほど駆逐艦が来て、機雷にぶつかる', 'The more you ping, the more they hit mines')],
    [L('赤い丸がふくらんだら止まる。岩のかげなら動ける', 'Stop when the red dot swells. Behind rocks you may move'), L('音を出す船から沈めると、動きやすくなる', 'Sink the pinging escort first to move freely')],
    [L('撃ったらすぐ動く。岩のかげに砲弾は届かない', 'Move right after firing. Shells can\'t pass rocks'), L('うしろのエンジンは2倍きく。戦艦のあとを追おう', 'The stern takes double. Follow behind the ship')],
    [L('追われたら海流に乗る。静かなまま速い', 'Ride the current to escape: fast and silent'), L('流れに乗って、船の先まわりをしよう', 'Ride the current to get ahead of the ships')],
    [L('音を出したら、すぐ横へ。敵はその場所を撃つ', 'Ping, then sidestep. They shoot at that spot'), L('赤い筋の始まりに敵がいる。撃ち返そう', 'The enemy is where the red trail starts')],
    [L('氷の近くで音を出すと、敵は氷へ行く', 'Ping near ice and they go to the ice, not you'), L('船が氷の横を通る時に、氷を撃とう', 'Shoot the ice as ships pass beside it')],
    [L('船のすぐうしろなら、明かりにも見つからない', 'Right behind a ship, no light can see you'), L('船のうしろについて門へ。中では岸壁のかげへ', 'Follow a ship in, then hide behind the piers')],
    [L('光の輪と赤い輪を先によける。攻めるのはそのあと', 'Dodge the lights and red rings first, then attack'), L('空母は大きい。横から続けて撃とう', 'The carrier is huge. Fire broadside in a row')]];

  /* ---- 手本 ---- */
  function guide() {
    function tgt() { return G.en.filter(function (e) { return e.k === 'm' || e.gd; }); }
    function drag() { var s = G.sub, t = G.gt || { x: 210, y: 300 }, a = Math.atan2(t.y - s.y, t.x - s.x); return { k: 'drag', p: [[TB.x, TB.y], [TB.x + Math.cos(a) * 118, TB.y + Math.sin(a) * 118]], v: 0.55 }; }
    return [
      { say: L('真っ暗だ。音を出そう', 'Pitch dark. Send a ping'), y: 66, enter: function () { G.en = []; var s = G.sub; s.x = 210; s.y = 520; s.dest = null; var P = spot(s, 250, 1.35, 2.0); G.gt = P; var e = ship('m', { x: P.x, y: P.y, a: 0.15 }); e.fix = 1; }, hand: function () { return { k: 'tap', p: [[PB.x, PB.y]] }; }, done: function () { return G.pings && tgt().some(function (e) { return e.gh && e.gh.t > 0.5; }); }, ok: L('船が見えた！', 'There\'s a ship!') },
      { say: L('押したまま、船の向きへ引いて離す', 'Hold, drag toward the ship, let go'), y: 66, enter: function () { G.amm = 4; G.kc = 0; }, hand: drag, mark: function () { return [G.gt.x, G.gt.y]; }, done: function () { return !G.en.length && G.light < 0.6; }, ok: L('光で海が見える！', 'The blast lights the sea!') },
      { say: L('敵が音の所へ来る。海を押して逃げろ', 'They come to the sound. Press to flee'), y: 66, enter: function () { var s = G.sub, x = s.x > 210 ? s.x - 128 : s.x + 128; G.go = { x: cl(x, 40, 380), y: s.y + 22 }; if (inRock(G.go.x, G.go.y, 20)) G.go = { x: s.x > 210 ? s.x - 100 : s.x + 100, y: s.y - 60 }; G.gp = { x: s.x, y: s.y - 8 }; [[-40, 110], [460, 130]].forEach(function (p, i) { var e = ship('d', { x: p[0], y: p[1], a: 1.2, gd: 1 }); e.st = 'g'; e.i = i; }); }, hand: function () { return { k: 'hold', p: [[G.go.x, G.go.y]] }; }, mark: function () { return [G.go.x, G.go.y]; }, done: function () { return hyp(G.sub.x - G.gp.x, G.sub.y - G.gp.y) > 84 && G.en.every(function (e) { return e.here; }); }, ok: L('うまくおびきよせた！', 'You lured them in!') },
      { say: L('集まった所へ魚雷！', 'Fire where they gathered!'), y: 66, last: 1, enter: function () { G.amm = 4; G.gt = { x: G.gp.x, y: G.gp.y }; }, hand: drag, mark: function () { return [G.gt.x, G.gt.y]; }, done: function () { return !G.en.length; }, ok: L('さあ本番。輸送船と空母を沈めよう', 'Now sink the cargo ships and carrier!') }];
  }
  function spot(s, d, a0, a1) { for (var i = 0; i < 60; i++) { var a = -K.rnd(a0, a1), x = s.x + Math.cos(a) * d, y = s.y + Math.sin(a) * d; if (!inRock(x, y, 34) && los(s.x, s.y, x, y)) return { x: x, y: y }; if (i > 30) d -= 5; } G.rocks = G.rocks.filter(function (q) { return hyp(q.x - 210, q.y - 270) > q.R + 40 && Math.abs(q.x - 210) > q.R + 20; }); paint(); return { x: 210, y: 270 }; }
  function guideStep(dt) {
    var i = K.gd.i; if (K.sg === 4) { var s4 = G.sub; if (i === 1 && s4.dest && !G.mv) { if (s4.y < 190) G.gup = 1; if (s4.y > 540) G.gup = -1; s4.dest = { x: s4.x, y: s4.y + 90 * G.gup }; } G.en.forEach(function (e) { sonar(e, dt, 0, 230, 3.4); if (!e.gh || e.gh.t > 1) ghost(e); }); return; } G.pcd = Math.min(G.pcd, 0.8); if (G.amm < 1) G.amm = 1; G.sub.hp = 4; if (i > 0) G.en.forEach(function (e) { if (e.gh) e.gh.t = Math.min(e.gh.t, 2.5); });
    G.en.forEach(function (e) { if (!e.gd) return; var h = { x: G.gp.x + (e.i ? 24 : 0), y: G.gp.y + (e.i ? -20 : 0) }, d = hyp(h.x - e.x, h.y - e.y); if (d > 6) { e.a = Math.atan2(h.y - e.y, h.x - e.x); var v = Math.min(120, d * 2 + 14); e.x += Math.cos(e.a) * v * dt; e.y += Math.sin(e.a) * v * dt; if (!e.gh || e.gh.t > 0.6) ghost(e); } else if (!e.here) { e.here = 1; ghost(e); e.pop = 0.35; } if (e.here && (!e.gh || e.gh.t > 1)) ghost(e); if (e.here && G.ch.length < 2 && Math.random() < dt * 0.8) drop(e, G.gp.x + K.rnd(-24, 24), G.gp.y + K.rnd(-20, 20)); });
  }
  function begin2() { var s = G.sub; G.en = []; G.ch = []; G.bq = []; G.tor = []; G.score = G.disp = G.sunk = G.cnt = G.shots = G.hits = G.pings = G.lure = G.maxN = 0; G.lastPing = null; G.amm = 4; G.t = 0; s.hp = 4; G.slot.forEach(function (q) { q.e = null; q.t = q.d.t; }); G.nextC = 0.5; G.cv = 0; G.cmb = null; }
  // 4面の手本：赤い輪が来たら止まる。真ん中のボタンで、いつでも止まれる
  function guide4() {
    return [
      { say: L('海を押して、進もう', 'Press the sea to move'), y: 66, enter: function () { G.en = []; G.pass = 0; G.sp0 = 0; G.gp = { x: G.sub.x, y: G.sub.y }; }, hand: function () { return { k: 'hold', p: [[272, 488]] }; }, done: function () { return hyp(G.sub.x - G.gp.x, G.sub.y - G.gp.y) > 46; }, ok: L('そのまま進もう', 'Keep going') },
      { say: function () { return G.sp0 ? L('動くと見つかる。輪が来たら止まれ', 'Moving gets you seen. Stop for the ring') : L('赤い輪だ！ 真ん中を押して止まれ', 'Red ring! Press the middle to stop'); }, y: 66, last: 1, enter: function () { var s = G.sub, x = s.x > 210 ? s.x - 110 : s.x + 110; G.pass = 0; var e = ship('d', { x: x, y: s.y - 118, a: s.x > 210 ? 0.4 : 2.7, gd: 1, st: 'g', so: 1, sot: 1.6 }); e.fix = 1; G.gup = -1; s.dest = { x: s.x, y: s.y - 90 }; }, hand: function () { return { k: 'tap', p: [[254, 691]] }; }, done: function () { return G.pass > 0; }, ok: L('やりすごした！ さあ本番', 'It passed you! Now for real') }];
  }
  // 9面の手本：船のすぐうしろについて、門をくぐる
  function guide9() {
    function lead() { return G.en.filter(mer)[0]; }
    return [{ say: L('船のすぐうしろを、ついて行け', 'Stay right behind the ship'), y: 66, last: 1, enter: function () { G.live = 1; G.en = G.en.filter(function (e) { return e.k === 'a'; }); var l = G.lanes[0], s = 0; while (at(l, s).y > 505 || s < 200) s += 4; var e = ship('m', { lane: l, s: s }); place(e); G.sub.x = e.x - Math.cos(e.a) * 62; G.sub.y = e.y - Math.sin(e.a) * 62; G.sub.dest = null; }, hand: function () { var e = lead(); return e ? { k: 'hold', p: [[e.x - Math.cos(e.a) * 40, e.y - Math.sin(e.a) * 40]] } : null; }, done: function () { return G.sub.y < 284; }, ok: L('門をくぐれた！ さあ本番', 'You are in! Now for real') }];
  }
  function live9() { var e = G.en.filter(mer)[0]; if (!e) return; if (e.s > e.lane.len - 90 || !G.hid && e.y < 270 && G.sub.y > 330) { var s = 0; while (at(e.lane, s).y > 505 || s < 200) s += 4; e.s = s; place(e); } }
  function guided() { if (K.sg > 1) { world(false, G.mir); return; } begin2(); }
  /* ---- 題の画面の見本：自分で音を出し、撃つ ---- */
  function idle(dt) {
    if (!G.demo) { if (G.sub) { G.aim = null; step(dt); if (G.disp !== undefined) G.disp = G.score; } return; } G.t += dt; var s = G.sub; s.x = 128 + Math.sin(G.t * 0.25) * 30; s.y = 200; s.a = Math.cos(G.t * 0.25) >= 0 ? -0.2 : -2.9; if (G.en.length < 3 && !(G.nextC > 0)) { var l = G.lanes[0]; [0, 1, 2].forEach(function (j) { place(ship(j === 1 ? 't' : 'm', { lane: l, s: 210 - j * 80 })); }); G.nextC = 9; } G.nextC -= dt; G.dem -= dt; if (G.dem <= 0) { G.dem = 6.5; G.pcd = 0; ping(); G.df = 2.4; } if (G.df > 0) { G.df -= dt; if (G.df <= 0) { var e = G.en.filter(function (q) { return q.y > 90 && q.x > 30 && q.x < 390; })[0]; if (e) { var t = hyp(e.x - s.x, e.y - s.y) / TV, p = at(e.lane, e.s + e.v * t); G.amm = 4; fire(Math.atan2(p.y - s.y, p.x - s.x)); } } } step(dt); G.say = null; G.cmb = null;
  }

  /* ---- 絵：船（右向き） ---- */
  function hull(c, l, w, col, st) { var b = A.hex(col), g = c.createLinearGradient(0, -w, 0, w); g.addColorStop(0, A.css(A.mix(b, [255, 255, 255], 0.35))); g.addColorStop(0.5, A.css(b)); g.addColorStop(1, A.css(A.mul(b, 0.55))); c.fillStyle = g; c.beginPath(); c.moveTo(l, 0); c.quadraticCurveTo(l * 0.8, -w, l * 0.45, -w); c.lineTo(-l * 0.86, -w * (st || 0.92)); c.quadraticCurveTo(-l, -w * 0.8, -l, 0); c.quadraticCurveTo(-l, w * 0.8, -l * 0.86, w * (st || 0.92)); c.lineTo(l * 0.45, w); c.quadraticCurveTo(l * 0.8, w, l, 0); c.closePath(); c.fill(); }
  var ART = {
    m: function (c) { hull(c, 29, 8, '#8a4a34'); c.save(); c.scale(0.9, 0.78); hull(c, 29, 8, '#c9b48c'); c.restore(); var col = ['#d8502f', '#2f7fc0', '#e8a92c', '#3f9a5f', '#d8502f', '#e6e2d4', '#2f7fc0', '#d8502f']; for (var i = 0; i < 4; i++) for (var j = 0; j < 2; j++) A.block(c, -12 + i * 8.2, -5.6 + j * 5.8, 7.4, 5.2, 0.8, col[i * 2 + j], 'matte'); A.block(c, -25, -5.4, 9.5, 10.8, 1.5, '#f4f2ea', 'matte'); c.fillStyle = '#2a4458'; c.fillRect(-17.6, -4, 1.8, 8); A.ball(c, -21.5, 0, 2.2, '#d8502f', 'matte'); },
    t: function (c) { hull(c, 32, 9.5, '#a03a26'); c.save(); c.scale(0.92, 0.8); hull(c, 32, 9.5, '#6f3a30'); c.restore(); [-9, 4, 17].forEach(function (x) { A.ball(c, x, 0, 6.4, '#ffb52e'); }); c.strokeStyle = '#f7e2b4'; c.lineWidth = 1; c.beginPath(); c.moveTo(-15, 0); c.lineTo(25, 0); c.stroke(); A.block(c, -28, -6, 10, 12, 1.5, '#f4f2ea', 'matte'); c.fillStyle = '#2a4458'; c.fillRect(-20.4, -4.4, 1.8, 8.8); },
    d: function (c) { hull(c, 24, 6, '#7d8c9a'); c.save(); c.scale(0.9, 0.72); hull(c, 24, 6, '#a9b7c3'); c.restore(); A.block(c, -7, -4, 12, 8, 1.5, '#dfe7ee', 'matte'); c.fillStyle = '#26384a'; c.fillRect(3, -3, 1.6, 6); A.ball(c, 11, 0, 2.9, '#5f6d7a', 'matte'); A.ball(c, -13, 0, 2.6, '#5f6d7a', 'matte'); c.strokeStyle = '#3a4652'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(12, 0); c.lineTo(18, 0); c.moveTo(-14, 0); c.lineTo(-20, 0); c.stroke(); c.fillStyle = '#d8402a'; c.fillRect(-3.4, -4, 2.6, 8); },
    c: function (c) { var g = c.createLinearGradient(0, -18, 0, 18); g.addColorStop(0, '#8b98a4'); g.addColorStop(1, '#4d5a66'); c.fillStyle = g; c.beginPath(); c.moveTo(76, -4); c.lineTo(70, -10); c.lineTo(28, -11); c.lineTo(10, -18); c.lineTo(-44, -18); c.lineTo(-56, -11); c.lineTo(-74, -10); c.lineTo(-76, 9); c.lineTo(-40, 12); c.lineTo(-30, 17); c.lineTo(30, 17); c.lineTo(40, 11); c.lineTo(72, 9); c.closePath(); c.fill(); c.fillStyle = '#5f6e7b'; c.beginPath(); c.moveTo(73, -3); c.lineTo(68, -8); c.lineTo(28, -9); c.lineTo(9, -15.5); c.lineTo(-43, -15.5); c.lineTo(-55, -8.6); c.lineTo(-72, -8); c.lineTo(-73, 7); c.lineTo(-38, 9.6); c.lineTo(-28, 14); c.lineTo(28, 14); c.lineTo(38, 8.8); c.lineTo(69, 7); c.closePath(); c.fill(); c.strokeStyle = '#f2ead0'; c.lineWidth = 1.4; c.setLineDash([7, 5]); c.beginPath(); c.moveTo(-68, 0); c.lineTo(68, 0); c.stroke(); c.setLineDash([]); c.strokeStyle = 'rgba(255,206,80,.9)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-64, 5); c.lineTo(8, -13); c.stroke(); A.block(c, -6, 6, 24, 9, 2, '#dfe7ee', 'matte'); c.fillStyle = '#26384a'; c.fillRect(14, 7.5, 2, 6); A.ball(c, 2, 10.4, 2.6, '#d8402a', 'matte'); [[-50, -6], [-38, -11], [-24, -11], [40, -5], [52, -4], [-52, 5], [-22, 10]].forEach(function (p, i) { plane(c, p[0], p[1], 0.52, i % 2 ? 0.5 : -0.4, '#e8eef2'); }); },
    f: function (c) { hull(c, 27, 7, '#1f7f8c'); c.save(); c.scale(0.9, 0.74); hull(c, 27, 7, '#e9efe9'); c.restore(); A.block(c, -12, -4, 15, 8, 2, '#f7f6ee', 'matte'); c.fillStyle = '#24506a'; c.fillRect(1, -3.2, 2.2, 6.4); A.ball(c, -16.5, -2.2, 2, '#ff9a2e', 'matte'); A.ball(c, -16.5, 2.2, 2, '#ff9a2e', 'matte'); c.fillStyle = '#ff9a2e'; c.beginPath(); c.moveTo(22, 0); c.lineTo(8, -2.4); c.lineTo(8, 2.4); c.closePath(); c.fill(); },
    n: function (c) { hull(c, 27, 8, '#5a5240'); c.save(); c.scale(0.9, 0.78); hull(c, 27, 8, '#b3a676'); c.restore(); A.block(c, 1, -5, 11, 10, 1.5, '#ece6cf', 'matte'); c.fillStyle = '#2a4458'; c.fillRect(9.6, -4, 1.8, 8); [[-20, 0], [-13, -3.6], [-13, 3.6], [-6, -3.6], [-6, 3.6]].forEach(function (p) { A.ball(c, p[0], p[1], 2.9, '#d8402a'); }); },
    a: function (c) { hull(c, 40, 12, '#6a4a2c'); c.save(); c.scale(0.92, 0.82); hull(c, 40, 12, '#c8a868'); c.restore(); for (var i = 0; i < 4; i++) for (var j = 0; j < 2; j++) A.block(c, -20 + i * 11, -8 + j * 8.4, 9.6, 7.4, 1, (i + j) % 2 ? '#e8b02c' : '#d8402a', 'matte'); A.block(c, -35, -8, 12, 16, 2, '#f4f2ea', 'matte'); c.fillStyle = '#2a4458'; c.fillRect(-25.4, -6, 2, 12); A.ball(c, 30, 0, 3, '#5a6670', 'matte'); },
    u: function (c) { c.fillStyle = '#5a1f22'; c.beginPath(); c.moveTo(-16, 0); c.lineTo(-21, -5.5); c.lineTo(-17, -5.5); c.lineTo(-11, -1.6); c.lineTo(-11, 1.6); c.lineTo(-17, 5.5); c.lineTo(-21, 5.5); c.closePath(); c.fill(); var g = c.createLinearGradient(0, -5.5, 0, 5.5); g.addColorStop(0, '#e08a7a'); g.addColorStop(0.4, '#a8433c'); g.addColorStop(1, '#5a1f22'); c.fillStyle = g; c.beginPath(); c.moveTo(-19, 0); c.bezierCurveTo(-10, -5.6, 6, -5.6, 14, -4.6); c.bezierCurveTo(20, -3, 21, -1, 21, 0); c.bezierCurveTo(21, 1, 20, 3, 14, 4.6); c.bezierCurveTo(6, 5.6, -10, 5.6, -19, 0); c.fill(); A.block(c, -4, -2.4, 10, 4.8, 2.2, '#3a1416', 'matte'); c.fillStyle = '#ffce5a'; c.fillRect(3, -1.4, 1.6, 2.8); },
    b: function (c) {
      hull(c, 80, 17, '#46525e'); c.save(); c.scale(0.95, 0.84); hull(c, 80, 17, '#9c8a68'); c.restore(); c.strokeStyle = 'rgba(60,44,24,.35)'; c.lineWidth = 0.7; for (var i = -5; i < 6; i++) { c.beginPath(); c.moveTo(-68, i * 2.4); c.lineTo(60 - Math.abs(i) * 3.4, i * 2.4); c.stroke(); }
      A.block(c, -46, -11, 40, 22, 4, '#6b7885', 'matte'); A.block(c, -40, -8, 26, 16, 3, '#93a1ae', 'matte'); A.ball(c, -34, 0, 5, '#3c4650', 'matte'); A.ball(c, -22, 0, 5, '#3c4650', 'matte'); A.block(c, -12, -5, 10, 10, 2, '#c4ced6', 'matte'); c.fillStyle = '#26384a'; c.fillRect(-4.4, -4, 2, 8);
      [[-30, -13], [-16, -13], [-30, 13], [-16, 13], [22, -11], [22, 11]].forEach(function (p) { A.ball(c, p[0], p[1], 2.4, '#5f6d7a', 'matte'); c.strokeStyle = '#2f3942'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(p[0] + 5, p[1] * 1.2); c.stroke(); });
      A.block(c, -72, -9, 20, 18, 4, '#7a3a1c', 'matte'); for (i = 0; i < 4; i++) { c.fillStyle = '#ffb02e'; c.fillRect(-69 + i * 4.4, -6.5, 2.6, 13); c.fillStyle = '#fff0b0'; c.fillRect(-68.4 + i * 4.4, -4, 1.2, 8); } c.fillStyle = '#d8402a'; c.fillRect(60, -2, 8, 4);
    },
    s: function (c) { c.fillStyle = '#1d6a78'; c.beginPath(); c.moveTo(-16, 0); c.lineTo(-20, -6); c.lineTo(-16.5, -6); c.lineTo(-11, -2); c.lineTo(-11, 2); c.lineTo(-16.5, 6); c.lineTo(-20, 6); c.closePath(); c.fill(); c.beginPath(); c.moveTo(8, -3); c.lineTo(5, -8); c.lineTo(9, -8); c.lineTo(12, -3); c.moveTo(8, 3); c.lineTo(5, 8); c.lineTo(9, 8); c.lineTo(12, 3); c.fill(); var g = c.createLinearGradient(0, -5.5, 0, 5.5); g.addColorStop(0, '#c9fff2'); g.addColorStop(0.35, '#4fc7c0'); g.addColorStop(1, '#15606e'); c.fillStyle = g; c.beginPath(); c.moveTo(-18, 0); c.bezierCurveTo(-10, -6, 0, -5.6, 8, -5.2); c.bezierCurveTo(17, -4.4, 19, -2, 19, 0); c.bezierCurveTo(19, 2, 17, 4.4, 8, 5.2); c.bezierCurveTo(0, 5.6, -10, 6, -18, 0); c.fill(); c.fillStyle = '#0f4450'; c.beginPath(); c.ellipse(1.5, 0, 6, 2.7, 0, 0, TAU); c.fill(); c.fillStyle = '#ffe27a'; c.beginPath(); c.arc(3.4, 0, 1.6, 0, TAU); c.fill(); }
  };
  function plane(c, x, y, s, a, col) { c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s); c.fillStyle = col; c.beginPath(); c.moveTo(11, 0); c.lineTo(4, -2); c.lineTo(1, -11); c.lineTo(-3, -11); c.lineTo(-2, -2); c.lineTo(-8, -1.4); c.lineTo(-10, -5); c.lineTo(-12, -5); c.lineTo(-11, 0); c.lineTo(-12, 5); c.lineTo(-10, 5); c.lineTo(-8, 1.4); c.lineTo(-2, 2); c.lineTo(-3, 11); c.lineTo(1, 11); c.lineTo(4, 2); c.closePath(); c.fill(); c.restore(); }
  var SZ = { m: [66, 24], t: [72, 28], f: [62, 22], n: [62, 24], a: [88, 32], d: [56, 20], u: [52, 20], b: [168, 42], c: [160, 46], s: [48, 24] };
  function sp(k) { return K.spr('sb' + k, SZ[k][0], SZ[k][1], ART[k], k === 's' ? '#eafffa' : '#0b1a26', k === 's' ? 1 : 1.2); }
  // 音で見えた姿：光る輪郭。味方のねらい＝緑・金、危ない物＝赤
  function gcol(k) { return k === 'd' || k === 'u' ? '#ff7a5c' : k === 't' ? '#ffd35a' : k === 'c' || k === 'b' || k === 'a' ? '#ffb45a' : '#7dffc0'; }
  function gsp(k) { return K.spr('gh' + k, SZ[k][0], SZ[k][1], function (c) { ART[k](c); c.globalCompositeOperation = 'source-atop'; c.fillStyle = gcol(k); c.globalAlpha = 0.6; c.fillRect(-90, -40, 180, 80); }, gcol(k), 1.1); }
  function mineSpr(kn) { return K.spr('mine' + kn, 28, 28, function (c) { c.strokeStyle = '#ff8a6a'; c.lineWidth = 2.4; c.lineCap = 'round'; for (var i = 0; i < 8; i++) { var a = i * 0.7854; c.beginPath(); c.moveTo(Math.cos(a) * 5, Math.sin(a) * 5); c.lineTo(Math.cos(a) * 9.5, Math.sin(a) * 9.5); c.stroke(); } A.ball(c, 0, 0, 6.8, '#d8402a'); }, '#2a0a08', 1.1); }
  // 戦艦の回る砲塔と、はがれる装甲
  function gunSpr(on) { return K.spr('gun' + on, 48, 26, function (c) { c.strokeStyle = on ? '#4a5662' : '#2a2422'; c.lineWidth = 2.6; c.lineCap = 'round'; if (on) [-4, 0, 4].forEach(function (y) { c.beginPath(); c.moveTo(6, y); c.lineTo(21, y); c.stroke(); }); A.block(c, -10, -8, 19, 16, 5, on ? '#b9c6d1' : '#4a3c36', 'matte'); if (on) { c.fillStyle = '#d8402a'; c.fillRect(-6, -8, 3, 16); } }, '#0b1a26', 1); }
  function armSpr() { return K.spr('armor', 50, 42, function (c) { [-1, 1].forEach(function (s) { A.block(c, -22, s > 0 ? 9.6 : -16.6, 44, 7, 2, '#c6d6e4', 'metal'); c.fillStyle = '#4c6072'; for (var i = 0; i < 6; i++) { c.beginPath(); c.arc(-18.5 + i * 7.4, s * 13.1, 1.1, 0, TAU); c.fill(); } }); }, '#0b1a26', 1); }
  function shutSpr() { return K.spr('shut', 34, 34, function (c) { for (var i = 0; i < 4; i++) A.block(c, -11 + i * 5.4, -10, 5.2, 20, 1, i % 2 ? '#9fb0bf' : '#bccbd8', 'metal'); }, '#0b1a26', 1); }
  function drawBattle(c, e) {
    if (!e.arm) return; var cs = Math.cos(e.a), sn = Math.sin(e.a); [46, 2].forEach(function (u, i) { if (e.arm[i]) K.stamp(c, armSpr(), e.x + cs * u, e.y + sn * u, 1, 1, e.a); K.stamp(c, gunSpr(e.gun[i]), e.x + cs * (i ? 6 : 42), e.y + sn * (i ? 6 : 42), 0.92, 0.92, e.gun[i] ? e.ta : e.a + 0.4); });
    if (e.shd > 0.4) K.stamp(c, shutSpr(), e.x - cs * 62, e.y - sn * 62, 1, 1, e.a); else A.glow(c, e.x - cs * 62, e.y - sn * 62, 23, '#ffa02e', 0.75 + 0.2 * Math.sin(K.t * 5));
  }
  // 氷山：形は当たり判定と同じ。水の下は青緑にすける
  function iceSpr(q) {
    return K.spr('ice' + q.s, 116, 116, function (c) {
      var o = { x: 0, y: 0, rs: q.rs }, r = A.rng(q.s), i, g; g = c.createLinearGradient(-20, -q.R, 20, q.R); g.addColorStop(0, '#f6fdff'); g.addColorStop(0.55, '#c9e9f6'); g.addColorStop(1, '#7fbcd8'); rockPath(c, o, 1); c.fillStyle = '#5fb4cc'; c.fill(); rockPath(c, o, 0.93, -1, -2); c.fillStyle = g; c.fill(); c.save(); rockPath(c, o, 0.93, -1, -2); c.clip();
      for (i = 0; i < 7; i++) { var a = i * 0.9 + r() * 0.4, R = q.R; c.fillStyle = i % 2 ? 'rgba(255,255,255,.75)' : 'rgba(110,176,206,.45)'; c.beginPath(); c.moveTo(-4, -6); c.lineTo(Math.cos(a) * R * 1.2, Math.sin(a) * R * 1.2); c.lineTo(Math.cos(a + 0.45) * R * 1.2, Math.sin(a + 0.45) * R * 1.2); c.closePath(); c.fill(); }
      rockPath(c, o, 0.42, -4, -7); c.fillStyle = '#ffffff'; c.fill(); c.strokeStyle = 'rgba(70,140,176,.75)'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(-q.R * 0.7, q.R * 0.2); c.lineTo(-q.R * 0.2, q.R * 0.34); c.lineTo(q.R * 0.1, q.R * 0.1); c.lineTo(q.R * 0.62, q.R * 0.3); c.stroke(); c.restore();
    }, '#1d5674', 1.2);
  }
  function drawIce(c, q) { if (q.brk) { var j = Math.sin(K.t * 60) * 1.6; K.stamp(c, iceSpr(q), q.x + j, q.y, 1); return; } if (q.mk > 0) A.glow(c, q.x, q.y, q.R + 26, '#ffffff', 0.5 * Math.min(1, q.mk)); K.stamp(c, iceSpr(q), q.x, q.y, 1); if (q.mk > 0 && !K.gd) { var z = q.R + 9 + 2 * Math.sin(K.t * 6); c.strokeStyle = 'rgba(255,122,85,' + Math.min(0.95, q.mk) + ')'; c.lineWidth = 2.4; c.setLineDash([8, 7]); c.beginPath(); c.arc(q.x, q.y, z, 0, TAU); c.stroke(); c.setLineDash([]); } }
  // 明かりの扇。岩にさえぎられた所は暗い
  function cone(c, x, y, a, len, w, col, on) {
    var i, n = 13, P = []; for (i = 0; i <= n; i++) { var b = a - w + 2 * w * i / n; P.push([Math.cos(b), Math.sin(b), ray(x, y, b, len)]); }
    [[1, 0.17], [0.72, 0.15], [0.42, 0.16]].forEach(function (k) { c.fillStyle = 'rgba(' + col + ',' + k[1] * (on ? 1.5 : 1) + ')'; c.beginPath(); c.moveTo(x, y); P.forEach(function (p) { var r = Math.min(p[2], len * k[0]); c.lineTo(x + p[0] * r, y + p[1] * r); }); c.closePath(); c.fill(); });
  }

  /* ---- 描く ---- */
  var BANDS = [[-1.5, 5, 0.5], [-7, 7, 0.36]]; for (var bi = 0; bi < 10; bi++) BANDS.push([-13 - bi * 6.5, 6.8, 0.3 * Math.pow(1 - bi / 10, 1.5)]); BANDS.push([0, 2.6, 1, '235,255,245']);
  function drawWave(c, p) {
    var base = p.red ? '255,110,80' : p.ec ? '205,240,255' : '120,255,205', fade = Math.pow(1 - p.r / p.max, 0.55), i, k, n = 180, st = TAU / n; c.lineCap = 'butt'; BANDS.forEach(function (b) { var r = p.r + b[0]; if (r < 2) return; c.strokeStyle = 'rgba(' + (b[3] && !p.red ? b[3] : base) + ',' + (b[2] * fade).toFixed(3) + ')'; c.lineWidth = b[1]; c.beginPath(); var on = -1; for (i = 0; i <= n; i++) { k = i < n && (p.ray[i] >= r || p.ray2[i] <= r); if (k && on < 0) on = i; if (!k && on >= 0) { c.moveTo(p.x + Math.cos((on - 0.5) * st) * r, p.y + Math.sin((on - 0.5) * st) * r); c.arc(p.x, p.y, r, (on - 0.5) * st, (i - 0.5) * st); on = -1; } } c.stroke(); });
  }
  function drawShip(c, e) {
    var g = e.gh, z; if (e.vis > 0.05) { if (e.sw > 0) swell(c, e.x, e.y, e.sw); c.globalAlpha = Math.min(1, e.vis * 1.5); if (e.v > 5) wake(c, e.x, e.y, e.a, e.hl, e.hw); K.stamp(c, sp(e.k), e.x, e.y, 1, 1, e.a); if (e.k === 'b') drawBattle(c, e); if (e.lt) A.glow(c, e.x + Math.cos(e.a) * 6, e.y + Math.sin(e.a) * 6, 13, '#fff3b0', 0.95); if (e.fx) e.fx.forEach(function (u, i) { var x = e.x + Math.cos(e.a) * u, y = e.y + Math.sin(e.a) * u; A.glow(c, x, y, 26 + 3 * Math.sin(K.t * 9 + i), '#ff9a3c', 0.95); A.glow(c, x, y - 2, 11, '#fff2b0', 1); }); c.globalAlpha = 1; }
    if (g && e.vis <= 0.32) { var a = Math.pow(1 - g.t / g.T, 0.8), i, nd = e.k === 'd' || e.k === 'u' ? 4 : 6; z = e.pop > 0 ? 1 + e.pop * 0.7 : 1; c.globalAlpha = a; var cs = Math.cos(g.a), sn = Math.sin(g.a); if (e.pop > 0) A.glow(c, g.x, g.y, 46, gcol(e.k), e.pop * 2); K.stamp(c, gsp(e.k), g.x, g.y, z, z, g.a, e.pop > 0.22); if (e.k === 'b') A.glow(c, g.x - cs * 62, g.y - sn * 62, 24, '#ffa02e', 0.9); if (!K.gd && g.v > 4) { c.fillStyle = gcol(e.k); for (i = 1; i < nd; i++) { var u = e.hl + 2 + i * Math.max(9, g.v * 0.5); c.globalAlpha = a * (1.05 - i * 0.15); c.beginPath(); c.arc(g.x + cs * u, g.y + sn * u, 2, 0, TAU); c.fill(); } u += 9; c.beginPath(); c.moveTo(g.x + cs * (u + 5), g.y + sn * (u + 5)); c.lineTo(g.x + cs * (u - 4) - sn * 5, g.y + sn * (u - 4) + cs * 5); c.lineTo(g.x + cs * (u - 4) + sn * 5, g.y + sn * (u - 4) - cs * 5); c.closePath(); c.fill(); } c.globalAlpha = 1; }
    if (e.vis <= 0.05 && e.sw > 0) swell(c, e.x, e.y, e.sw); if (e.ex > 0 && (g || e.vis > 0.2)) K.text(c, '!', e.x, e.y - 22, 22, '#ff6a4a', 'center', '#fff');
  }
  // 敵が探信音を出す前ぶれ：赤い丸がふくらむ
  function swell(c, x, y, k) { c.fillStyle = 'rgba(255,96,64,' + (0.25 + 0.45 * k) + ')'; c.beginPath(); c.arc(x, y, 5 + 13 * k, 0, TAU); c.fill(); c.strokeStyle = '#ffb09a'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 30 - 12 * k, 0, TAU); c.stroke(); }
  function wake(c, x, y, a, hl, hw) { var cs = Math.cos(a), sn = Math.sin(a); c.strokeStyle = 'rgba(230,255,255,.55)'; c.lineWidth = 1.6; c.beginPath(); [-1, 1].forEach(function (s) { c.moveTo(x + cs * hl * 0.9 - sn * s * 2, y + sn * hl * 0.9 + cs * s * 2); c.quadraticCurveTo(x - sn * s * (hw + 3), y + cs * s * (hw + 3), x - cs * (hl + 14) - sn * s * (hw + 9), y - sn * (hl + 14) + cs * s * (hw + 9)); }); c.stroke(); }
  function drawWreck(c, w) { var k = w.t, al = cl(1 - (k - (w.k === 'c' || w.k === 'b' ? 3 : 1.2)) / 2.2, 0, 1), s = sp(w.k), hw = s.width / 2, u = Math.min(1, k / 1.4); if (w.burn > 0) { A.glow(c, w.x, w.y, 74, '#ff8a3a', 0.42 * Math.min(1, w.burn)); A.glow(c, w.x, w.y, 20 + Math.sin(K.t * 11) * 2, '#ffe08a', 0.7 * Math.min(1, w.burn)); } if (al <= 0) return; c.save(); c.globalAlpha = al; c.translate(w.x, w.y); c.rotate(w.a); [-1, 1].forEach(function (d) { c.save(); c.translate(d * u * 7, u * 3 * w.s); c.rotate(d * w.s * u * 0.42); c.scale(1 - u * 0.12, 1 - u * 0.25); c.drawImage(s, d < 0 ? 0 : hw, 0, hw, s.height, d < 0 ? -s.lw / 2 : 0, -s.lh / 2, s.lw / 2, s.lh); c.restore(); }); c.restore(); }
  function laneDraw(c) { G.lanes.forEach(function (l) { var on = G.en.some(function (e) { return e.lane === l; }); if (!on || hold()) return; c.strokeStyle = 'rgba(190,245,238,.5)'; c.lineWidth = 1.8; c.setLineDash([2, 10]); c.lineCap = 'round'; c.beginPath(); l.p.forEach(function (p, i) { c[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); c.stroke(); c.setLineDash([]); c.lineCap = 'butt'; }); var q = G.entry; if (q && !G.demo) { var f = 5 * Math.sin(K.t * 5), cs = Math.cos(q.a), sn = Math.sin(q.a), z = q.big ? 1.5 : 1; c.globalAlpha = Math.min(1, q.t); c.fillStyle = q.big ? '#ffb45a' : '#9dffd2'; c.strokeStyle = '#06202c'; c.lineWidth = 3; for (var i = 0; i < 3; i++) { var x = q.x + cs * (i * 12 * z + f), y = q.y + sn * (i * 12 * z + f); c.beginPath(); c.moveTo(x + cs * 8 * z, y + sn * 8 * z); c.lineTo(x - cs * 3 * z - sn * 8 * z, y - sn * 3 * z + cs * 8 * z); c.lineTo(x - sn * 0 + cs * 1, y + sn * 1); c.lineTo(x - cs * 3 * z + sn * 8 * z, y - sn * 3 * z - cs * 8 * z); c.closePath(); c.stroke(); c.fill(); } c.globalAlpha = 1; } }
  function drawSub(c) {
    var s = G.sub; if (G.over && G.over < 1.3) return; var q = G.fast, d = s.dest, i; if (d && !G.over) { var dx = d.x - s.x, dy = d.y - s.y, dd = hyp(dx, dy); if (dd > 12) { c.lineWidth = 2.6; c.setLineDash([6, 6]); var k = Math.max(0, 1 - 105 / dd), mx = s.x + dx * k, my = s.y + dy * k; if (k > 0) { c.strokeStyle = 'rgba(255,170,80,.85)'; c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(mx, my); c.stroke(); } c.strokeStyle = 'rgba(130,235,255,.8)'; c.beginPath(); c.moveTo(mx, my); c.lineTo(d.x, d.y); c.stroke(); c.setLineDash([]); c.strokeStyle = q ? '#ffb45a' : '#9fefff'; c.lineWidth = 2.4; c.beginPath(); c.arc(d.x, d.y, 9 + Math.sin(K.t * 5) * 1.5, 0, TAU); c.stroke(); } }
    if (!G.demo && !G.over) { if (q) { c.strokeStyle = 'rgba(255,160,70,.65)'; c.lineWidth = 2; c.beginPath(); c.arc(s.x, s.y, HEAR, 0, TAU); c.stroke(); } if (G.hid || G.okT > 0) { c.strokeStyle = 'rgba(141,255,200,.9)'; c.lineWidth = 2.6; c.beginPath(); c.arc(s.x, s.y, 25, 0, TAU); c.stroke(); K.text(c, G.hid ? L('船のかげ', 'Hidden') : L('セーフ', 'Safe'), cl(s.x, 40, W - 40), s.y + 38, 14, '#c9ffe4', 'center', '#06202c'); } }
    A.glow(c, s.x, s.y, 44, '#5fe8e0', 0.5); K.stamp(c, sp('s'), s.x, s.y, 1, 1, s.a, s.inv > 2.9, s.inv > 0 ? 0.7 + 0.3 * Math.sin(K.t * 9) : 1);
  }
  // ねらいの線。海流の中では、実際に進む道のとおりに曲げて見せる
  function drawAim(c) {
    var a = G.aim; if (!a || !a.on) return; var s = G.sub, cs = Math.cos(a.a), sn = Math.sin(a.a), o = { x: s.x + cs * 12, y: s.y + sn * 12 }, P = [], T = [], t = 0, dt = 0.045, i, ok = G.amm > 0; for (i = 0; i < 90; i++) { if (i > 2) P.push([o.x, o.y]); var m = Math.floor(t); o.x += cs * TV * dt; o.y += sn * TV * dt; drift(o, dt); t += dt; if (Math.floor(t) > m) T.push([o.x, o.y]); if (o.x < 0 || o.x > W || o.y < Y0 || o.y > Y1 || inRock(o.x, o.y, 1)) break; } if (P.length < 2) return;
    c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = 'rgba(4,16,24,.55)'; c.lineWidth = 7; c.beginPath(); P.forEach(function (p, i) { c[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); c.stroke(); c.strokeStyle = ok ? '#ffe27a' : '#a8a8a8'; c.lineWidth = 3; c.setLineDash([9, 7]); c.lineDashOffset = -K.t * 40; c.stroke(); c.setLineDash([]); c.lineDashOffset = 0; c.lineCap = 'butt';
    T.forEach(function (p, i) { c.strokeStyle = '#ffe27a'; c.lineWidth = 3; c.beginPath(); c.moveTo(p[0] - sn * 9, p[1] + cs * 9); c.lineTo(p[0] + sn * 9, p[1] - cs * 9); c.stroke(); K.text(c, i + 1 + L('秒', 's'), cl(p[0] - sn * 24, 20, W - 20), p[1] + cs * 18, 13, '#ffe9a8', 'center', '#0a1c28'); });
  }
  function draw(c) {
    if (!G.sub) return; var i, o = C(), dawn = G.demo ? 0 : cl((G.t - (o.t - 34)) / 34, 0, 1); A.put(c, G.bgD, 0, 0); var la = Math.min(0.9, Math.max(G.light * 0.86, G.pl * 0.2, dawn * 0.42, K.sg === 10 && G.won && !G.demo ? cl((4.2 - G.won) / 2, 0, 1) * 0.8 : 0)); if (la > 0.01) { c.globalAlpha = la; A.put(c, G.bgL, 0, 0); c.globalAlpha = 1; } if (G.light > 0.05) A.glow(c, G.lx, G.ly, 235, '#ffb868', 0.72 * G.light); if (dawn > 0) A.glow(c, W * 0.8, 40, 360, '#ff9a5a', 0.45 * dawn);
    K.cam(c); drawFlow(c); G.rocks.forEach(function (q) { if (q.ice) { drawIce(c, q); return; } if (q.lit > 0) { rockPath(c, q, 1.02); c.strokeStyle = 'rgba(150,255,215,' + q.lit.toFixed(2) + ')'; c.lineWidth = 3; c.stroke(); } }); G.bits.forEach(function (b) { c.globalAlpha = Math.min(1, 4 - b.t) * 0.95; c.save(); c.translate(b.x, b.y); c.rotate(b.a + b.t * 0.3); A.block(c, -b.r, -b.r * 0.7, b.r * 2, b.r * 1.4, 3, '#dff3fb', 'matte'); c.restore(); }); c.globalAlpha = 1;
    drawGate(c); laneDraw(c); if (G.esc && !G.won) { var ey = 352 + 8 * Math.sin(K.t * 5); c.fillStyle = '#8dffc8'; c.strokeStyle = '#06202c'; c.lineWidth = 3; c.beginPath(); c.moveTo(196, ey); c.lineTo(224, ey); c.lineTo(224, ey + 14); c.lineTo(236, ey + 14); c.lineTo(210, ey + 38); c.lineTo(184, ey + 14); c.lineTo(196, ey + 14); c.closePath(); c.stroke(); c.fill(); }
    G.foam.forEach(function (f) { c.globalAlpha = 0.5 * (1 - f.t); A.glow(c, f.x, f.y, f.R * (0.75 + 0.5 * Math.sqrt(f.t)), '#d8f6f8', 1); }); c.fillStyle = '#c8f4f4'; G.bub.forEach(function (b) { c.globalAlpha = (b.w ? 0.75 : 0.4) * (1 - b.t / 1.5); c.beginPath(); c.arc(b.x, b.y, b.r * (0.6 + b.t), 0, TAU); c.fill(); }); c.globalAlpha = 1;
    if (!G.won) { G.en.forEach(function (e) { if (e.lt && e.la !== undefined) cone(c, e.x, e.y, e.la, LR, LW, e.st === 'chase' ? '255,150,96' : '255,238,150', e.st === 'chase'); }); G.tw.forEach(function (t) { cone(c, t.x, t.y, towA(t), 165, 0.17, '255,238,150', t.lit > 0.2); A.glow(c, t.x, t.y, 17, '#fff3b0', 1); }); }
    G.pn.forEach(function (f) { c.strokeStyle = 'rgba(255,236,160,.55)'; c.lineWidth = 2; c.setLineDash([2, 9]); c.lineCap = 'round'; c.beginPath(); for (var j = 5; j < 13; j++) { var z = at(f.l, (f.s + j * 11) % f.l.len); c[j > 5 ? 'lineTo' : 'moveTo'](z.x, z.y); } c.stroke(); c.setLineDash([]); c.lineCap = 'butt'; c.fillStyle = 'rgba(255,236,160,.36)'; c.beginPath(); c.arc(f.x, f.y, f.r, 0, TAU); c.fill(); c.strokeStyle = '#ffd35a'; c.lineWidth = 2.4; c.stroke(); });
    G.wr.forEach(function (w) { drawWreck(c, w); }); G.mine.forEach(function (m) { if (!m.kn && G.light < 0.4) return; if (m.pop > 0) A.glow(c, m.x, m.y, 30, '#ff8a6a', m.pop * 2.4); K.stamp(c, mineSpr(1), m.x, m.y + Math.sin(K.t * 1.6 + m.x) * 1.2, 1); });
    G.rip.forEach(function (r) { var k = 1 - (1 - r.t) * (1 - r.t); c.strokeStyle = 'rgba(' + r.c + ',' + (0.85 * (1 - r.t)).toFixed(3) + ')'; c.lineWidth = r.w; c.beginPath(); c.arc(r.x, r.y, 3 + r.R * k, 0, TAU); c.stroke(); if (r.R < 70) { c.beginPath(); c.arc(r.x, r.y, 1 + r.R * k * 0.5, 0, TAU); c.stroke(); } });
    G.pg.forEach(function (p) { drawWave(c, p); }); G.en.forEach(function (e) { drawShip(c, e); });
    G.ch.forEach(function (q) { var k = q.t / q.T; c.fillStyle = 'rgba(255,70,40,' + (0.12 + 0.2 * (1 - k)).toFixed(3) + ')'; c.beginPath(); c.arc(q.x, q.y, 38, 0, TAU); c.fill(); c.strokeStyle = '#ff7a55'; c.lineWidth = 2; c.stroke(); c.strokeStyle = '#ffd0b8'; c.lineWidth = 2.4; c.beginPath(); c.arc(q.x, q.y, Math.max(1, 38 * k), 0, TAU); c.stroke(); A.ball(c, q.x, q.y, 4.4, '#5a2a22', 'matte'); });
    G.et.forEach(function (o) { c.strokeStyle = '#ff9a7a'; c.lineCap = 'round'; for (var j = 1; j < o.tr.length; j += 2) { c.globalAlpha = 0.75 * j / o.tr.length; c.lineWidth = 1.5 + 2.5 * j / o.tr.length; c.beginPath(); c.moveTo(o.tr[j - 1][0], o.tr[j - 1][1]); c.lineTo(o.tr[j][0], o.tr[j][1]); c.stroke(); } c.globalAlpha = 1; c.lineCap = 'butt'; A.glow(c, o.x, o.y, 19, '#ff5a3c', 0.9); K.stamp(c, etSpr(), o.x, o.y, 1, 1, o.a); });
    G.pop3.forEach(function (b) { var k = b.t / 1.9; c.fillStyle = 'rgba(240,255,255,' + (0.95 * (1 - k)).toFixed(2) + ')'; [[0, 0, 3.4], [5, -5, 2.4], [-5, -3, 2.6]].forEach(function (q, j) { c.beginPath(); c.arc(b.x + q[0] * (1 + k), b.y + q[1] * (1 + k) - k * 9, q[2] * (0.7 + k * 0.7), 0, TAU); c.fill(); }); });
    drawSub(c); G.tor.forEach(function (o) { A.glow(c, o.x, o.y, 17, '#ffe08a', 0.7); K.stamp(c, torSpr(), o.x, o.y, 1, 1, o.a); }); G.pn.forEach(function (p) { A.soft(c, p.x + 12, p.y + 20, 15, 10, 0.5); plane(c, p.x, p.y, 1.3, p.a, '#0b1a26'); plane(c, p.x, p.y, 1.08, p.a, '#ffb9a0'); });
    G.sh.forEach(function (q) { shell(c, q); }); K.drawDebris(c); if (G.fl) G.fl.forEach(function (f) { var k = f.t, r = f.r * (0.7 + 0.9 * Math.sqrt(k)); A.glow(c, f.x, f.y, r * 1.25, f.c ? '#bfeaff' : '#ff9a3c', 1 - k); if (k < 0.6) A.glow(c, f.x, f.y, r * 0.75, '#fffbe0', 1 - k / 0.6); }); K.drawFx(c); drawAim(c); K.drawNums(c); if (!G.demo) banner(c);
  }
  // 砲弾：落ちる所に赤い丸。弾は弧をえがいて飛ぶ
  function shell(c, q) { if (q.t <= 0) return; var k = cl(q.t / q.T, 0, 1), x = q.x0 + (q.x - q.x0) * k, y = q.y0 + (q.y - q.y0) * k, h = Math.sin(k * 3.1416) * 60; c.fillStyle = 'rgba(255,70,40,' + (0.12 + 0.2 * k).toFixed(3) + ')'; c.beginPath(); c.arc(q.x, q.y, 40, 0, TAU); c.fill(); c.strokeStyle = '#ff7a55'; c.lineWidth = 2.4; c.stroke(); c.strokeStyle = '#ffd0b8'; c.lineWidth = 2.4; c.beginPath(); c.arc(q.x, q.y, Math.max(1, 40 * (1 - k)), 0, TAU); c.stroke(); A.soft(c, x, y, 7, 4, 0.5); A.glow(c, x, y - h, 14, '#ffb04a', 0.9); A.ball(c, x, y - h, 4 + h * 0.03, '#ffd98a', 'matte'); }
  // 海流のすじ：流れる向きへ動く
  function drawFlow(c) { if (!G.flow.length || G.demo) return; c.lineCap = 'round'; c.lineWidth = 2; G.flow.forEach(function (l, n) { for (var i = 0; i < 15; i++) { var s = (i * l.len / 15 + K.t * 64) % l.len, p = l.pt[Math.min(l.pt.length - 1, Math.floor(s / 9))], o = ((i * 7 + n * 3) % 9 - 4) * 6.4, u = (s % 9), x = p.x + Math.cos(p.a) * u - Math.sin(p.a) * o, y = p.y + Math.sin(p.a) * u + Math.cos(p.a) * o, cs = Math.cos(p.a), sn = Math.sin(p.a); c.strokeStyle = 'rgba(225,255,250,' + (i % 3 ? 0.5 : 0.85) + ')'; c.beginPath(); c.moveTo(x - cs * 17, y - sn * 17); c.lineTo(x, y); if (i % 3 === 0) { c.moveTo(x - cs * 6 - sn * 5, y - sn * 6 + cs * 5); c.lineTo(x, y); c.lineTo(x - cs * 6 + sn * 5, y - sn * 6 - cs * 5); } c.stroke(); } }); c.lineCap = 'butt'; }
  // 港の門：左右へ開く網
  function drawGate(c) { if (!G.port0 || G.demo) return; var o = C().gate, k = G.gate; gate(c, o.x, o.y, o.w, k); }
  function gate(c, x0, y0, w, k) { [0, 1].forEach(function (s) { var l = w / 2 * (1 - 0.86 * k), x = s ? x0 + w - l : x0, i; c.strokeStyle = 'rgba(12,20,32,.6)'; c.lineWidth = 9; c.beginPath(); c.moveTo(x, y0 + 5); c.lineTo(x + l, y0 + 5); c.stroke(); c.strokeStyle = '#e8d9a8'; c.lineWidth = 1.5; c.beginPath(); for (i = 0; i <= l; i += 6) { c.moveTo(x + i, y0); c.lineTo(Math.min(x + l, x + i + 6), y0 + 10); c.moveTo(Math.min(x + l, x + i + 6), y0); c.lineTo(x + i, y0 + 10); } c.stroke(); for (i = 4; i < l; i += 11) A.ball(c, x + i, y0 + 5, 3.4, '#ff7a3a', 'matte'); }); }
  function banner(c) {
    var b = G.cmb; if (b) { var k = Math.min(1, b.t / 0.12), out = cl(((b.hold || 1.7) - b.t) / 0.3, 0, 1), z = (b.n > 3 ? 40 : b.n > 2 ? 36 : b.n > 1 ? 32 : 25) * (1.35 - 0.35 * k), y = K.gd ? 152 : 134; c.globalAlpha = out; K.text(c, b.a, W / 2, y, z, b.n > 1 ? '#ffe27a' : '#fff6da', 'center', '#3a1408', W - 30); K.text(c, b.b, W / 2, y + 17 + z * 0.5, b.n > 1 ? 20 : 17, '#9dffd2', 'center', '#06202c', W - 40); c.globalAlpha = 1; }
    if (G.say && !K.gd && K.state === 'play') { var a = Math.min(1, G.say.t * 3, (G.say.T - G.say.t) * 6 + 0.2); c.globalAlpha = a; K.font(c, 16, 900); var w = Math.min(W - 24, c.measureText(G.say.s).width + 30); c.fillStyle = 'rgba(4,18,28,.82)'; K.rr(c, W / 2 - w / 2, 66, w, 30, 15); c.fill(); c.strokeStyle = 'rgba(150,235,225,.5)'; c.lineWidth = 1.2; c.stroke(); K.text(c, G.say.s, W / 2, 82, 16, '#eafffa', 'center', null, W - 44); c.globalAlpha = 1; }
  }
  function torSpr() { return K.spr('tor', 26, 12, function (c) { c.fillStyle = '#d8502f'; c.fillRect(-10, -3.6, 3, 7.2); var g = c.createLinearGradient(0, -3, 0, 3); g.addColorStop(0, '#fff6d0'); g.addColorStop(1, '#d8962a'); c.fillStyle = g; c.beginPath(); c.moveTo(-9, -2.6); c.lineTo(5, -2.6); c.quadraticCurveTo(10, -2, 10, 0); c.quadraticCurveTo(10, 2, 5, 2.6); c.lineTo(-9, 2.6); c.closePath(); c.fill(); }, '#2a1206', 1); }
  function etSpr() { return K.spr('etor', 26, 12, function (c) { c.fillStyle = '#5a1614'; c.fillRect(-10, -3.6, 3, 7.2); c.fillStyle = '#ff6a4a'; c.beginPath(); c.moveTo(-9, -2.6); c.lineTo(5, -2.6); c.quadraticCurveTo(10, -2, 10, 0); c.quadraticCurveTo(10, 2, 5, 2.6); c.lineTo(-9, 2.6); c.closePath(); c.fill(); }, '#ffe3d6', 1); }

  /* ---- 上の帯と、下の操作盤 ---- */
  function icoShip(c, x, y, on, big) { c.fillStyle = on ? '#ffd35a' : '#2f5568'; c.strokeStyle = on ? '#fff3c4' : '#86b2c2'; c.lineWidth = 1; var w = big ? 17 : 7.4, h = big ? 5.5 : 4.4; c.beginPath(); c.moveTo(x - w, y); c.lineTo(x + w, y); c.lineTo(x + w - 3.5, y + h); c.lineTo(x - w + 2.5, y + h); c.closePath(); c.fill(); c.stroke(); c.beginPath(); if (big) { c.rect(x + 2, y - 5, 7, 5); } else { c.rect(x - 5, y - 4.4, 3.4, 4.4); c.rect(x - 0.5, y - 2.8, 4.6, 2.8); } c.fill(); c.stroke(); }
  function icoSub(c, x, y, on) { c.fillStyle = on ? '#ffd35a' : '#3a4f66'; c.strokeStyle = on ? '#fff3c4' : '#a8b8d0'; c.lineWidth = 1; c.beginPath(); c.ellipse(x, y + 1, 10, 4, 0, 0, TAU); c.fill(); c.stroke(); c.beginPath(); c.rect(x - 3, y - 6, 6, 4); c.fill(); c.stroke(); }
  function hud(c) {
    var s = G.sub, o = C(), i, left = Math.max(0, o.t - G.t), n = o.g.n, x0 = 98; if (!s) return; A.put(c, plate(), 0, 0); for (i = 0; i < 4; i++) { c.fillStyle = i < s.hp ? (s.hp === 1 ? '#ff6a4a' : '#5fe8c8') : '#22404f'; K.rr(c, 14 + i * 17, 32, 14, 13, 3); c.fill(); c.strokeStyle = i < s.hp ? '#eafffa' : '#4a6a7a'; c.lineWidth = 1.2; c.stroke(); } K.text(c, L('船体', 'Hull'), 14, 18, 13, '#a9cfd8', 'left');
    if (n) { K.text(c, G.esc ? L('門から外へ逃げろ！', 'Escape through the gate!') : goalName(o.g.k) + ' ' + Math.min(n, G.cnt) + '/' + n, x0, 18, 13, G.esc ? '#8dffc8' : '#cfeaf0', 'left', null, 150); var gp = o.g.k === 'u' || o.g.k === 'a' ? 24 : n > 11 ? 14.6 : n > 7 && o.boss ? 15.4 : n > 6 ? 16.4 : 18; if (n > 12 || o.g.k === 'u') { c.fillStyle = '#22404f'; K.rr(c, x0, 32, 150, 13, 4); c.fill(); c.fillStyle = '#ffd35a'; K.rr(c, x0 + 2, 34, Math.max(4, 146 * Math.min(1, G.cnt / n)), 9, 3); c.fill(); } else for (i = 0; i < n; i++) { if (o.g.k === 'u') icoSub(c, x0 + 10 + i * gp, 38, i < G.cnt); else icoShip(c, x0 + 7 + i * gp, 38, i < G.cnt, 0); } if (G.pop > 0 && G.cnt <= n) A.glow(c, x0 + (n > 12 || o.g.k === 'u' ? 146 * G.cnt / n : 7 + (G.cnt - 1) * gp), 38, 24, '#ffe27a', G.pop * 2); x0 += n * gp + 16; }
    if (o.boss) { var bs = boss(), hp = bs ? bs.hp : G.won ? 0 : o.boss.hp, bw = o.boss.k === 'b' ? 130 : 62; if (!n) { K.text(c, KD.b.n, x0, 18, 13, '#ffb45a', 'left'); K.text(c, L('あと ', '') + hp + L('', ' left'), x0 + bw, 18, 13, '#ffd9a8', 'right'); c.fillStyle = '#22404f'; K.rr(c, x0, 32, bw, 13, 4); c.fill(); for (i = 0; i < hp; i++) { c.fillStyle = '#ff8a5a'; c.fillRect(x0 + 2 + i * (bw - 3) / o.boss.hp, 34, (bw - 3) / o.boss.hp - 2, 9); } } else { K.text(c, L('空母', 'Carrier'), x0 + 16, 18, 13, G.boss ? '#ffb45a' : '#a9cfd8', 'center'); icoShip(c, x0 + 16, 36, !!G.won, 1); if (bs) for (i = 0; i < 10; i++) { c.fillStyle = i < bs.hp ? '#ff8a5a' : '#2c4b5c'; c.fillRect(x0 - 5 + i * 4.3, 46, 3.4, 5); } } }
    K.text(c, (o.tl ? L('援軍まで ', 'Backup ') : L('夜明けまで ', 'Dawn ')) + Math.floor(left / 60) + ':' + ('0' + Math.floor(left % 60)).slice(-2), W - 12, 18, 13, left < 34 ? '#ffb07a' : '#a9cfd8', 'right'); K.text(c, Math.round(G.disp || 0).toLocaleString(), W - 12, 40, 23, '#ffe27a', 'right', '#1a2a18', 96);
    // 音を出す
    var rdy = G.pcd <= 0, pr = G.pr === 'p', y = PB.y + (pr ? 2 : 0); round(c, PB.x, y, PB.r, rdy ? '#1f9a7a' : '#2a5a5c'); c.strokeStyle = rdy ? '#eafff6' : '#8fb8b4'; c.lineWidth = 3; for (i = 0; i < 3; i++) { c.globalAlpha = rdy ? 1 - i * 0.25 : 0.6; c.beginPath(); c.arc(PB.x, y - 5, 5 + i * 7, -2.5, -0.64); c.stroke(); } c.globalAlpha = 1; c.fillStyle = c.strokeStyle; c.beginPath(); c.arc(PB.x, y - 5, 3, 0, TAU); c.fill(); K.text(c, L('音を出す', 'Ping'), PB.x, y + 17, 15, '#fff', 'center', '#07342c', 72); if (!rdy) { c.strokeStyle = '#9dffd2'; c.lineWidth = 4; c.beginPath(); c.arc(PB.x, y, PB.r - 1, -1.571, -1.571 + TAU * (1 - G.pcd / 1.7)); c.stroke(); } else if (!K.gd && G.now - ((G.lastPing || { t: 0 }).t) > 9) { c.strokeStyle = 'rgba(157,255,210,' + (0.5 + 0.4 * Math.sin(K.t * 4)) + ')'; c.lineWidth = 3; c.beginPath(); c.arc(PB.x, y, PB.r + 4, 0, TAU); c.stroke(); }
    // 魚雷
    var am = G.aim, ok = G.amm > 0; y = TB.y + (am ? 2 : 0); round(c, TB.x, y, TB.r, !ok ? '#5a5048' : am && !am.on ? '#5a6478' : '#d8782a'); if (am && !am.on) { K.text(c, L('すべらせて', 'Slide to'), TB.x, y - 8, 14, '#fff', 'center', '#1a2030', 74); K.text(c, L('ねらう', 'aim'), TB.x, y + 11, 15, '#fff', 'center', '#1a2030'); } else { K.stamp(c, torSpr(), TB.x, y - 11, 1.9, 1.9, -0.5); K.text(c, am ? L('戻すと中止', 'Back: cancel') : L('魚雷', 'Torpedo'), TB.x, y + 17, am ? 13 : 16, '#fff', 'center', '#4a1c04', 74); }
    if (am) { c.strokeStyle = '#ffe27a'; c.lineWidth = 3; c.beginPath(); c.arc(TB.x, y, TB.r + 3, 0, TAU); c.stroke(); if (am.on) { c.fillStyle = 'rgba(255,226,122,.9)'; c.beginPath(); c.arc(K.px, K.py, 7, 0, TAU); c.fill(); c.strokeStyle = 'rgba(255,226,122,.7)'; c.lineWidth = 3; c.beginPath(); c.moveTo(am.x, am.y); c.lineTo(K.px, K.py); c.stroke(); } }
    // 残りの魚雷と、いまの音
    K.text(c, L('のこり', 'Left'), 133, 655, 13, '#a9cfd8', 'center'); for (i = 0; i < G.mxA; i++) { var x = 172 + i * 31; c.fillStyle = '#123040'; K.rr(c, x - 14, 644, 28, 22, 5); c.fill(); if (G.back > 0 && i === G.amm - 1) { c.strokeStyle = 'rgba(255,226,122,' + Math.min(1, G.back * 2) + ')'; c.lineWidth = 2.5; c.stroke(); } if (i < G.amm) K.stamp(c, torSpr(), x, 655, 1.05); else if (i === G.amm) { c.fillStyle = '#3f6a78'; K.rr(c, x - 12, 660, 24 * G.rl, 4, 2); c.fill(); } }
    // 今の音と、止まるボタン
    var q = G.fast, mv = s.dest || s.v > 9; if (G.hid) mv = mv && 1; c.fillStyle = q ? '#7a3f14' : '#124052'; K.rr(c, 112, 673, 196, 37, 11); c.fill(); c.strokeStyle = q ? '#ffb45a' : '#4aa0b8'; c.lineWidth = 1.4; c.stroke(); if (!mv) { K.text(c, L('停止：近くの音が聞こえる', 'Stopped: you hear nearby'), 210, 692, 14, '#c8f4ff', 'center', null, 182); return; }
    K.text(c, q ? L('全速：うるさい', 'Fast: noisy') : L('ゆっくり：静か', 'Slow: quiet'), 119, 692, 13, q ? '#ffd9a8' : '#c8f4ff', 'left', null, 92); var pr2 = G.pr === 's'; c.fillStyle = pr2 ? '#5fa8b8' : '#3f8ca0'; K.rr(c, 214, 676, 91, 31, 9); c.fill(); c.strokeStyle = '#c8f4ff'; c.lineWidth = 1.3; c.stroke(); c.fillStyle = '#fff'; c.fillRect(226, 686, 11, 11); K.text(c, L('止まる', 'Stop'), 270, 692, 15, '#fff', 'center', '#0c3040', 58);
  }
  function round(c, x, y, r, col) { var s = K.spr('rb' + col, 100, 100, function (c) { c.fillStyle = A.css2(col, 0.45); c.beginPath(); c.arc(0, 4, r, 0, TAU); c.fill(); var g = c.createRadialGradient(-12, -18, 4, 0, 0, r); g.addColorStop(0, A.css(A.mix(A.hex(col), [255, 255, 255], 0.45))); g.addColorStop(0.55, col); g.addColorStop(1, A.css2(col, 0.72)); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1.6; c.beginPath(); c.arc(0, 0, r - 2, 0, TAU); c.stroke(); }); K.stamp(c, s, x, y, 1); }
  function plate() { return A.spr0 || (A.spr0 = A.layer(W, H, function (c) { var g = c.createLinearGradient(0, 0, 0, 60); g.addColorStop(0, '#16323f'); g.addColorStop(1, '#0c222d'); c.fillStyle = g; c.fillRect(0, 0, W, 59); c.fillStyle = '#4f8a98'; c.fillRect(0, 58, W, 1.6); g = c.createLinearGradient(0, 626, 0, 720); g.addColorStop(0, '#1d3f4e'); g.addColorStop(0.15, '#16323f'); g.addColorStop(1, '#0a1c26'); c.fillStyle = g; c.fillRect(0, 627, W, 93); c.fillStyle = '#5d98a6'; c.fillRect(0, 626, W, 1.8); c.fillStyle = 'rgba(200,240,250,.3)'; [[8, 634], [412, 634], [8, 712], [412, 712], [110, 634], [310, 634]].forEach(function (p) { c.beginPath(); c.arc(p[0], p[1], 2, 0, TAU); c.fill(); }); [PB, TB].forEach(function (b) { c.fillStyle = '#071820'; c.beginPath(); c.arc(b.x, b.y, b.r + 6, 0, TAU); c.fill(); }); })); }

  /* ---- 新登場の札の動く絵（330×150、4秒ほどの輪） ---- */
  var DR = {}; function dRock(x, y, R, sd) { return DR[sd] || (DR[sd] = mkRock(x, y, R, sd)); }
  function sea(c, pal, flow) { var P = PAL[pal], k = 'dsea' + pal; c.drawImage(A.spr(k, 330, 150, function (q) { var g = q.createLinearGradient(0, -75, 0, 75), r = A.rng(5), i; g.addColorStop(0, A.css(A.mix(A.hex(P.d[0]), A.hex(P.l[0]), 0.16))); g.addColorStop(1, P.d[1]); q.fillStyle = g; q.fillRect(-165, -75, 330, 150); q.lineCap = 'round'; for (i = 0; i < 26; i++) { var x = r() * 330 - 165, y = r() * 150 - 75; q.strokeStyle = 'rgba(235,255,252,.12)'; q.lineWidth = 1.2; q.beginPath(); q.moveTo(x, y); q.quadraticCurveTo(x + 6, y - 3, x + 12, y); q.stroke(); } }), 0, 0, 330, 150); }
  function dSub(c, x, y, a) { A.glow(c, x, y, 36, '#5fe8e0', 0.5); K.stamp(c, sp('s'), x, y, 1, 1, a || 0); }
  function dRing(c, x, y, r, max, col) { if (r < 2 || r > max) return; var a = Math.pow(1 - r / max, 0.5); c.strokeStyle = 'rgba(' + col + ',' + (0.28 * a).toFixed(3) + ')'; c.lineWidth = 16; c.beginPath(); c.arc(x, y, Math.max(1, r - 8), 0, TAU); c.stroke(); c.strokeStyle = 'rgba(' + col + ',' + a.toFixed(3) + ')'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); }
  function dBoom(c, x, y, k, R, ice) { if (k < 0 || k > 1) return; var r = R * (0.7 + 0.9 * Math.sqrt(k)); A.glow(c, x, y, r * 1.5, ice ? '#dff6ff' : '#ff9a3c', 1 - k); if (k < 0.6) A.glow(c, x, y, r * 0.8, '#fffbe0', 1 - k / 0.6); c.fillStyle = ice ? '#f2fcff' : '#ffd08a'; for (var i = 0; i < 9; i++) { var a = i * 0.7 + 0.3, d = R * (0.3 + 1.3 * k) * (0.7 + (i % 3) * 0.2); c.globalAlpha = 1 - k; c.fillRect(x + Math.cos(a) * d - 3, y + Math.sin(a) * d - 3, ice ? 8 : 5, ice ? 7 : 5); } c.globalAlpha = 1; }
  function dTor(c, x, y, a, red) { A.glow(c, x, y, 16, red ? '#ff5a3c' : '#ffe08a', 0.8); c.strokeStyle = red ? 'rgba(255,154,122,.8)' : 'rgba(225,255,250,.7)'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - Math.cos(a) * 12, y - Math.sin(a) * 12); c.lineTo(x - Math.cos(a) * 44, y - Math.sin(a) * 44); c.stroke(); c.lineCap = 'butt'; K.stamp(c, red ? etSpr() : torSpr(), x, y, 1, 1, a); }
  function lerp(t, a, b, x, y) { var k = cl((t - a) / (b - a), 0, 1); return x + (y - x) * k; }
  function tag(c, s, x, y, col) { K.text(c, s, x, y, 15, col || '#fff', 'center', '#0a1a28'); }
  function demo2(c, t) { t %= 4.6; sea(c, 'green'); var r = dRock(176, 70, 34, 21), bx = lerp(t, 0, 4.6, 50, 92), by = 56, sx = lerp(t, 0.5, 2.2, 118, 236), sy = lerp(t, 0.5, 2.2, 112, 100), a = Math.atan2(sy - by, sx - bx), see = t < 1.5; RL = [r]; cone(c, bx, by, a, 215, 0.26, '255,238,150', see); RL = null; island(c, r, 0); K.stamp(c, sp('d'), bx, by, 1, 1, a * 0.6); A.glow(c, bx + 6, by + 4, 14, '#fff3b0', 1); dSub(c, sx, sy, -0.1); if (see && t > 0.3) K.text(c, '!', bx + 32, by - 22, 24, '#ff6a4a', 'center', '#fff'); if (t > 2.3) tag(c, L('見えない', 'Hidden'), 262, 134, '#a8ffd0'); }
  function demo3(c, t) { t %= 4.6; sea(c, 'moon'); var bx = lerp(t, 1.1, 2.6, -30, 152), hit = 2.6; dRing(c, 276, 84, (t - 0.4) * 190, 330, '120,255,205'); [[178, 78], [128, 122], [196, 24]].forEach(function (p, i) { if (i || t < hit) { c.globalAlpha = cl((t - 0.7) * 3, 0.15, 1); K.stamp(c, mineSpr(1), p[0], p[1], 1); c.globalAlpha = 1; } }); if (t < hit) { if (t > 1) { K.stamp(c, sp('d'), bx, 78, 1, 1, 0); if (t < 1.9) K.text(c, '!', bx + 30, 56, 22, '#ff6a4a', 'center', '#fff'); } } else dBoom(c, 172, 78, (t - hit) / 1.1, 46); dSub(c, 276, 84, 3.14); }
  function demo4(c, t) { t %= 4.8; sea(c, 'indigo'); var go = t < 1.4 || t > 3.1, sx = t < 1.4 ? 180 + t * 32 : t < 3.1 ? 225 : 225 + (t - 3.1) * 32, r = (t - 1) * 120; K.stamp(c, sp('d'), 62, 66, 1, 1, 0.2); if (t < 1) swell(c, 62, 66, t); dRing(c, 62, 66, r, 330, '255,110,80'); dSub(c, sx, 92, 0); if (go) { c.fillStyle = 'rgba(225,255,250,.7)'; for (var i = 0; i < 3; i++) { c.beginPath(); c.arc(sx - 26 - i * 9, 92 + (i % 2 ? 3 : -2), 2.6, 0, TAU); c.fill(); } } c.fillStyle = go ? '#1b3f56' : '#2f9a5a'; K.rr(c, 230, 116, 90, 26, 9); c.fill(); c.strokeStyle = '#c8f4ff'; c.lineWidth = 1.3; c.stroke(); tag(c, go ? L('進む', 'Move') : L('止まる', 'Stop'), 275, 130, '#fff'); if (t > 2.3 && t < 3.6) tag(c, L('セーフ', 'Safe'), 225, 60, '#a8ffd0'); }
  function demo5(c, t) { t %= 5; sea(c, 'dusk'); var e = { x: 172, y: 58, a: 0, arm: [t < 1.3 ? 1 : 0, 1], gun: [1, 1], ta: 1.6 }; K.stamp(c, sp('b'), e.x, e.y, 1.0, 1.0, 0); drawBattle(c, e); if (t > 0.5 && t < 1.3) dTor(c, 218, lerp(t, 0.5, 1.3, 150, 74), -1.571); if (t >= 1.3 && t < 2.2) { tag(c, L('カーン！', 'Clang!'), 236, 98, '#d8e8f4'); dBoom(c, 218, 74, (t - 1.3) / 0.5, 14); } if (t > 2.3 && t < 3.1) dTor(c, 108, lerp(t, 2.3, 3.1, 150, 74), -1.571); if (t >= 3.1) { dBoom(c, 108, 62, (t - 3.1) / 1.3, 44); if (t < 4.6) tag(c, L('2倍！', 'x2!'), 108, 116, '#ffe27a'); } }
  function demo6(c, t) { t %= 4.4; sea(c, 'teal'); c.fillStyle = 'rgba(200,255,248,.2)'; c.fillRect(0, 38, 330, 62); c.lineCap = 'round'; c.lineWidth = 2.2; for (var i = 0; i < 9; i++) { var x = (i * 41 + t * 75) % 360 - 10, y = 46 + (i * 23) % 48; c.strokeStyle = 'rgba(235,255,252,.75)'; c.beginPath(); c.moveTo(x - 20, y); c.lineTo(x, y); c.moveTo(x - 6, y - 5); c.lineTo(x, y); c.lineTo(x - 6, y + 5); c.stroke(); } c.lineCap = 'butt'; var k = cl(t / 0.9, 0, 1), sx = t < 0.9 ? 40 + 8 * k : 48 + (t - 0.9) * 86, sy = 128 - 58 * k, dx = 96 + t * 30; K.stamp(c, sp('d'), Math.min(dx, 220), 18, 1, 1, 0); dSub(c, sx, sy, k < 1 ? -1.2 : 0); if (t > 1.6) tag(c, L('静かで速い', 'Silent, fast'), 250, 126, '#a8ffd0'); }
  function demo7(c, t) { t %= 5.2; sea(c, 'violet'); var ux = 262, uy = 42, sy = lerp(t, 0.9, 2.2, 52, 116), i; for (i = 0; i < 4; i++) { var b = (t * 1.1 + i * 0.25) % 1; c.fillStyle = 'rgba(240,255,255,' + (0.9 * (1 - b)) + ')'; if (t < 4.2) { c.beginPath(); c.arc(ux + 22 + (i % 2) * 7, uy + 4 - b * 16, 2 + b * 3, 0, TAU); c.fill(); } } dRing(c, 66, 52, (t - 0.3) * 200, 330, '120,255,205'); if (t > 1.2 && t < 4.2) { c.globalAlpha = t < 2.4 ? 0.9 : 0.5; K.stamp(c, gsp('u'), ux, uy, 1, 1, 3.14); c.globalAlpha = 1; } if (t > 1.7 && t < 3.6) dTor(c, lerp(t, 1.7, 3.6, 238, -50), lerp(t, 1.7, 3.6, 43, 58), 3.09, 1); dSub(c, 66, sy, 0); if (t > 2.9 && t < 4.2) dTor(c, lerp(t, 2.9, 4.2, 84, 250), lerp(t, 2.9, 4.2, 112, 48), -0.36); if (t >= 4.2) dBoom(c, ux, uy, (t - 4.2) / 0.95, 40); }
  function demo8(c, t) { t %= 5.4; sea(c, 'ice'); var q = dRock(176, 70, 34, 311), i, f = 3.9; q.ice = 1; dRing(c, 286, 108, (t - 0.3) * 190, 330, '120,255,205'); if (t > 0.9) dRing(c, 176, 70, (t - 0.9) * 150, 220, '215,244,255'); if (t < f) { q.mk = t > 0.9 ? 3 : 0; drawIce(c, q); } [[-30, 26, 118, 36], [-34, 128, 122, 108]].forEach(function (p, j) { if (t >= f) return; var x = lerp(t, 1.4, 3, p[0], p[2]), y = lerp(t, 1.4, 3, p[1], p[3]); K.stamp(c, sp('d'), x, y, 1, 1, j ? -0.13 : 0.07); if (t > 1.2 && t < 2.6) K.text(c, '!', x + 36, y - 6, 20, '#ff6a4a', 'center', '#fff'); }); if (t > 3.2 && t < f) dTor(c, lerp(t, 3.2, f, 268, 208), lerp(t, 3.2, f, 102, 80), Math.PI + 0.35); if (t >= f) { dBoom(c, 176, 70, (t - f) / 1.3, 78, 1); dBoom(c, 122, 40, (t - f - 0.2) / 1.1, 34); dBoom(c, 124, 106, (t - f - 0.3) / 1.1, 34); } dSub(c, 286, 108, 3.3); }
  function demo9(c, t) { t %= 5.2; sea(c, 'port'); var x = 20 + t * 62, k = cl((x - 70) / 40, 0, 1) * cl((290 - x) / 40, 0, 1), sx = x - 58; c.fillStyle = '#93a3b2'; c.strokeStyle = '#e4ecf0'; c.lineWidth = 1.2; [[158, -8, 17, 48], [158, 110, 17, 48]].forEach(function (w) { K.rr(c, w[0], w[1], w[2], w[3], 4); c.fill(); c.stroke(); }); c.save(); c.translate(171, 40); c.rotate(1.571); gate(c, 0, 0, 70, k); c.restore(); RL = []; cone(c, 150, 20, 1.75 + 0.35 * Math.sin(t * 1.6), 120, 0.16, '255,238,150'); RL = null; A.glow(c, 150, 20, 14, '#fff3b0', 1); K.stamp(c, sp('m'), x, 75, 1, 1, 0); if (sx > -20) { dSub(c, sx, 75, 0); c.strokeStyle = 'rgba(141,255,200,.9)'; c.lineWidth = 2.4; c.beginPath(); c.arc(sx, 75, 24, 0, TAU); c.stroke(); } if (sx > 30) tag(c, L('船のかげ', 'Hidden'), cl(sx, 50, 280), 116, '#a8ffd0'); }
  function demo10(c, t) { t %= 5; sea(c, 'gold'); K.stamp(c, sp('c'), 118, 42, 1, 1, 0.03); var px = -30 + t * 84, py = 104, sx = 226, sy = t < 1.6 ? 104 : t < 3.4 ? lerp(t, 1.6, 2.4, 104, 40) : lerp(t, 3.6, 4.4, 40, 104); c.fillStyle = 'rgba(255,236,160,.36)'; c.beginPath(); c.arc(px, py, 38, 0, TAU); c.fill(); c.strokeStyle = '#ffd35a'; c.lineWidth = 2.4; c.stroke(); dSub(c, sx, sy, t < 3.4 ? -1.2 : 1.2); plane(c, px, py, 1.3, 0, '#0b1a26'); plane(c, px, py, 1.08, 0, '#ffb9a0'); }

  /* ---- 指 ---- */
  function near(b, x, y) { return hyp(x - b.x, y - b.y) < b.r + 9; }
  function press(x, y) { if (near(PB, x, y)) { G.pr = 'p'; ping(); return 1; } if (near(TB, x, y)) { startAim(x, y); return 1; } if (y > Y1 + 6 && x > 106 && x < 314) { G.pr = 's'; G.sub.dest = null; G.mv = false; S.tone(260, 0.1, 'triangle', 0.09, 0.6); return 1; } return 0; }
  function startAim(x, y) { if (G.over || G.won) return; G.mv = false; if (G.amm < 1) { S.bad(); say(L('魚雷なし。補充を待とう', 'No torpedoes. Wait for a reload'), 1.6); } G.aim = { x: x, y: y, a: -1.571, on: false }; S.tone(240, 0.12, 'triangle', 0.1, 0.6); }
  function goTo(x, y) { var s = G.sub; if (G.over) return; y = Math.min(y, Y1 - 12); if (hyp(x - s.x, y - s.y) < 14) { s.dest = null; return; } s.dest = { x: cl(x, 14, W - 14), y: cl(y, Y0 + 16, Y1 - 12) }; }
  var lastId; try { window.addEventListener('pointerdown', function (e) { lastId = e.pointerId; }, true); } catch (e) {}

  /* ---- 登録 ---- */
  function hs(k, t, a) { return function (c) { K.stamp(c, sp(k), 0, 0, t, t, a === undefined ? -0.3 : a); }; }
  function iring(c, col) { c.strokeStyle = col; c.lineWidth = 4; [8, 16, 24].forEach(function (r) { c.beginPath(); c.arc(0, 8, r, -2.5, -0.64); c.stroke(); }); }
  var HP = [
    { t: L('海を押すと進む。遠くを押すと速いが、うるさい', 'Press the sea to move. Far = fast but noisy'), icon: function (c) { A.glow(c, 0, 0, 26, '#1f6a78', 1); K.stamp(c, sp('s'), 0, 0, 1, 1, -0.5); } },
    { t: L('音を出すと敵が見える。駆逐艦はその場所へ来る', 'Ping shows enemies. Destroyers rush to that spot'), icon: function (c) { iring(c, '#1f9a7a'); } },
    { t: L('魚雷は、押したまま引いて離す。船の行く先をねらう', 'Hold, drag, release. Aim ahead of the ship'), icon: function (c) { K.stamp(c, torSpr(), 0, 0, 2, 2, -0.5); } },
    { t: L('当たると魚雷が1本もどる。丸いタンクは大爆発', 'A hit returns a torpedo. Round tanks blow up big'), icon: hs('t', 0.75) },
    { t: L('赤い丸は爆雷。離れろ。岩は音をさえぎる', 'Red circles are depth charges. Rocks block sound'), icon: function (c) { c.fillStyle = 'rgba(255,70,40,.35)'; c.beginPath(); c.arc(0, 0, 22, 0, TAU); c.fill(); c.strokeStyle = '#e0502f'; c.lineWidth = 3; c.stroke(); A.ball(c, 0, 0, 5, '#5a2a22', 'matte'); } }];
  var H4 = { t: L('赤い輪が来たら「止まる」。岩のかげなら動いてよい', 'Press Stop for red rings. Behind rocks you may move'), icon: function (c) { iring(c, '#e0502f'); } }, H2 = { t: L('明かりの艦に追われたら、岩のうしろへまわる', 'If a light chases you, slip behind a rock'), icon: function (c) { c.fillStyle = 'rgba(240,180,40,.6)'; c.beginPath(); c.moveTo(-14, 0); c.lineTo(24, -13); c.lineTo(24, 13); c.closePath(); c.fill(); K.stamp(c, sp('d'), -8, 0, 0.6, 0.6, 0); } };
  var HX = { 2: [H2], 3: [{ t: L('音へ急ぐ駆逐艦は、機雷に気づかない', 'Rushing destroyers don\'t notice mines'), icon: function (c) { K.stamp(c, mineSpr(1), 0, 0, 1.6); } }], 4: [H4], 5: [{ t: L('光る後ろのエンジンは2倍きく。前と中は装甲', 'The glowing stern takes double. The rest is armored'), icon: hs('b', 0.36) }, H4], 6: [{ t: L('海流に乗ると、静かなまま速い。魚雷も流される', 'Currents carry you fast and silent. Torpedoes too'), icon: function (c) { c.strokeStyle = '#1f9fa8'; c.lineWidth = 3.5; c.lineCap = 'round'; [-10, 0, 10].forEach(function (y) { c.beginPath(); c.moveTo(-18, y); c.lineTo(14, y); c.moveTo(7, y - 5); c.lineTo(14, y); c.lineTo(7, y + 5); c.stroke(); }); } }],
    7: [{ t: L('敵の潜水艦は、音のした所へ魚雷を撃つ', 'Enemy subs fire at the last sound'), icon: hs('u', 1) }, H4], 8: [{ t: L('氷の近くで音を出すと、敵は氷へ集まる', 'Ping near ice and they gather at the ice'), icon: function (c) { var q = dRock(176, 70, 34, 311); K.stamp(c, iceSpr(q), 0, 0, 0.6); } }, H4], 9: [{ t: L('船のすぐうしろなら見つからない。門も通れる', 'Right behind a ship you are hidden, even at the gate'), icon: hs('m', 0.8) }, H2], 10: [{ t: L('飛行機の光の輪に入ると、敵が集まる', 'In the plane\'s light, enemies come for you'), icon: function (c) { c.fillStyle = 'rgba(240,190,60,.6)'; c.beginPath(); c.arc(0, 0, 23, 0, TAU); c.fill(); plane(c, 0, 0, 1.3, -0.5, '#8a3a2a'); } }, H4] };
  function star(s) { return L('船体3つ以上で2つ、残り' + s + '秒以上なら3つ', 'Hull 3+ for 2, with ' + s + 's left for 3'); }
  var SN = [
    { n: L('真夜中の海', 'Midnight Sea'), goal: L('輸送船を9隻沈める', 'Sink 9 cargo ships') },
    { n: L('島の海峡', 'Island Strait'), goal: L('輸送船を9隻沈める', 'Sink 9 cargo ships'), nw: { t: L('明かりの艦と、岩かげ', 'Searchlights'), d: L('照らされると追ってくる。\n岩のうしろへまわれば、見失う。', 'Lit up, you get chased. Slip behind a rock to lose them.'), demo: demo2 } },
    { n: L('機雷の海', 'Minefield'), goal: L('駆逐艦を10隻沈める', 'Sink 10 destroyers'), nw: { t: L('かくれた機雷', 'Hidden mines'), d: L('機雷をはさんで音を出せ。\n急いで来た敵がぶつかる。', 'Ping from behind the mines. Rushing enemies run into them.'), demo: demo3 } },
    { n: L('敵の音', 'Enemy Sonar'), goal: L('輸送船を14隻沈める', 'Sink 14 cargo ships'), guide: guide4, nw: { t: L('敵の出す赤い音', 'Red sonar rings'), d: L('動いていると見つかる。\n輪が来たら、止まってやりすごす。', 'Moving gets you caught. Stop and let the ring pass.'), demo: demo4 } },
    { n: L('夕やけの戦艦', 'Sunset Battleship'), goal: L('戦艦を沈める', 'Sink the battleship'), nw: { t: L('大物・戦艦', 'The Battleship'), d: L('前と中は装甲。光る後ろのエンジンは2倍きく。', 'Armored in front. Its glowing stern takes double.'), demo: demo5 } },
    { n: L('流れの速い海', 'Swift Currents'), goal: L('高速船と油の船を16隻沈める', 'Sink 16 fast ships or tankers'), nw: { t: L('海流', 'Sea currents'), d: L('乗れば、静かなまま速い。魚雷も流される。', 'Ride them: fast and silent. Torpedoes drift too.'), demo: demo6 } },
    { n: L('見えない敵', 'Unseen Enemy'), goal: L('敵の潜水艦を9隻沈める', 'Sink 9 enemy subs'), nw: { t: L('敵の潜水艦', 'Enemy subs'), d: L('あわが目じるし。音を出したら、すぐよけて撃ち返せ。', 'Watch for bubbles. Ping, dodge, then fire back.'), demo: demo7 } },
    { n: L('氷の海', 'Frozen Sea'), goal: L('敵の船を26隻沈める', 'Sink 26 enemy ships'), nw: { t: L('氷山', 'Icebergs'), d: L('近くで音を出すと、敵は氷へ集まる。\n氷を撃ってくずせ。', 'Ping nearby: they rush to the ice. Shoot it down on them.'), demo: demo8 } },
    { n: L('夜の港', 'Night Harbor'), goal: L('弾薬船を3隻沈めて、外へ逃げる', 'Sink 3 ammo ships, then escape'), guide: guide9, nw: { t: L('港の門', 'The harbor gate'), d: L('船が通る時だけ開く。\nすぐうしろについて、しのびこめ。', 'It opens only for ships. Slip in right behind one.'), demo: demo9 } },
    { n: L('夜明けの大艦隊', 'Dawn Armada'), goal: L('輸送船8隻と、大型空母を沈める', 'Sink 8 cargo ships and the carrier'), nw: { t: L('さがす飛行機', 'Search planes'), d: L('光の輪に入ると、敵がみんな来る。\n先に動いてよけろ。', 'In its light, everyone comes. Move out of the way early.'), demo: demo10 } }];
  SN.forEach(function (s, i) { s.star = star(STG[i].s3); });
  function tune() { K.music({ bpm: [74, 78, 80, 76, 92, 88, 72, 78, 74, 96][K.sg - 1], root: [49, 46, 52, 44, 41, 55, 43, 58, 49, 46][K.sg - 1], bass: [0, null, null, null, null, null, 0, null, -5, null, null, null, null, null, null, null], arp: [0, null, 7, null, 3, null, 10, null, 7, null, 3, null, 12, null, 10, null], kick: [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0], hat: [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0], prog: [0, 0, -4, -2] }); }
  G = {
    id: 'sub', name: L('闇の潜水艦', 'Silent Depths'), pitch: L('音を出すと敵が見える。でも、ばれる。\n暗やみの先を読んで、魚雷を撃て！', 'A ping shows enemies, and you.\nRead the dark and fire!'), unit: '', stages: SN, guide: guide, onGuided: guided, onGo: function () { if (K.sg === 1) begin2(); },
    setup: function () { Object.keys(KD).concat('s').forEach(function (k) { sp(k); if (k !== 's') gsp(k); }); torSpr(); etSpr(); mineSpr(1); world(true); tune(); },
    reset: function () { world(false); tune(); }, toTitle: function () { world(true); }, update: update, idle: idle, draw: draw, hud: hud,
    onDown: function (x, y) { G.pr = null; if (press(x, y)) return; if (y > Y1 + 6) return; G.mv = true; goTo(x, y); K.ring(x, Math.min(y, Y1 - 12), '#9fefff', 20, 3, 0.3); },
    onMove: function (x, y) { var a = G.aim; if (a) { var d = hyp(x - a.x, y - a.y); a.on = d > 22; if (d > 8) a.a = Math.atan2(y - a.y, x - a.x); return; } if (G.mv) goTo(x, y); },
    onUp: function () { var a = G.aim; G.pr = null; G.mv = false; if (a) { G.aim = null; if (a.on) fire(a.a); else S.click(); } },
    onCancel: function () { G.aim = null; G.mv = false; G.pr = null; },
    // 動かしている指とは別の指でも、ボタンを使える（魚雷は、その指にねらいをまかせる）
    onSecond: function (x, y) { if (near(TB, x, y)) { if (!G.aim) { startAim(x, y); if (lastId !== undefined) { K.pid = lastId; K.px = x; K.py = y; } } } else if (y > Y1 + 6) { press(x, y); G.pr = null; } },
    onKey: function (k) { if (k === ' ') ping(); if (k === 'x') G.sub.dest = null; }
  };
  // やり方の札：いつもの5行＋その面の新しい物
  Object.defineProperty(G, 'help', { get: function () { var n = K.state === 'help' && K.hp0 === 'title' ? K.sel : K.sg; return HP.concat(HX[n] || []).map(function (h) { return { s: 1, t: h.t, icon: h.icon }; }); } });
  G.dbg = { at: at, inRock: inRock, los: los, ray: ray, flow: flow, capd: capd, TV: TV, LR: LR, PB: PB, TB: TB, ship: ship, step: step, KD: KD, boom: boom, C: C, still: still, towA: towA, sub2: sub2, crack: crack, addPlane: addPlane, world: world }; K.run(G);
})();
