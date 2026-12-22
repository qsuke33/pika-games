/* 連鎖バースト：1ステージ3回のタップで爆発を起こし、ただよう玉を連鎖させて割る。全10ステージ。
   玉の形ごとに爆発の形が違う（丸＝円、十字＝縦横ビーム、星＝星形に広がる、三角＝3方向のビーム、輪＝大きな輪が外へ広がる） */
(function () {
  var KINDS = {
    circle:  { h: 335, name: { ja: '丸：まるく広がる', en: 'Circle: round blast' } },
    cross:   { h: 190, name: { ja: '十字：縦と横にビーム！', en: 'Cross: beams up, down & sideways!' } },
    star:    { h: 48,  name: { ja: '星：星の形に広がる！', en: 'Star: a star-shaped blast!' } },
    tri:     { h: 105, name: { ja: '三角：3方向にビーム', en: 'Triangle: 3-way beams' } },
    ring:    { h: 280, name: { ja: '輪：大きな輪が外へ広がる', en: 'Ring: a wide ring spreads out' } }
  };
  // ステージごとの出現割合（新しい形は少しずつ登場）
  function mix(k) {
    if (k <= 2) return { circle: 7, cross: 3 };
    if (k <= 4) return { circle: 5, cross: 3, star: 2 };
    if (k <= 6) return { circle: 4, cross: 2, star: 2, tri: 2, ring: 1 };
    return { circle: 3, cross: 2, star: 2, tri: 2, ring: 2 };
  }
  function firstStage(kind) { for (var k = 1; k <= 10; k++) if (mix(k)[kind]) return k; }
  function pickKind(k) { var m = mix(k), tot = 0, x; for (x in m) tot += m[x]; var r = Math.random() * tot; for (x in m) { r -= m[x]; if (r < 0) return x; } return 'circle'; }

  function shapePath(c, kind, x, y, r, rot) {
    c.beginPath();
    if (kind === 'circle') { c.arc(x, y, r, 0, 6.283); return; }
    if (kind === 'star') { for (var i = 0; i < 10; i++) { var a = rot + i * Math.PI / 5 - Math.PI / 2, rr = i % 2 ? r * 0.5 : r * 1.25; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath(); return; }
    if (kind === 'tri') { for (i = 0; i < 3; i++) { a = rot + i * 2.094 - Math.PI / 2; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r * 1.3, y + Math.sin(a) * r * 1.3); } c.closePath(); return; }
    if (kind === 'ring') { c.arc(x, y, r * 1.1, 0, 6.283); c.moveTo(x + r * 0.55, y); c.arc(x, y, r * 0.55, Math.PI * 2, 0, true); return; } // 真ん中に穴のある輪
    if (kind === 'cross') { var w = r * 0.42, l = r * 1.15; c.moveTo(x - w, y - l); c.lineTo(x + w, y - l); c.lineTo(x + w, y - w); c.lineTo(x + l, y - w); c.lineTo(x + l, y + w); c.lineTo(x + w, y + w); c.lineTo(x + w, y + l); c.lineTo(x - w, y + l); c.lineTo(x - w, y + w); c.lineTo(x - l, y + w); c.lineTo(x - l, y - w); c.lineTo(x - w, y - w); c.closePath(); }
  }
  var TRI_LEN = 150, STAR_R = 92, RING_R0 = 60, RING_R = 120, RING_W = 16; // 三角のビームの長さ・星の大きさ（とがった先まで）・輪の出はじめと広がりきった半径・輪の太さ
  // 星形の爆発の中にあるか（玉の半径ぶん、少し甘めに判定）
  function inStar(dx, dy, R, rot, pad) {
    var d = Math.hypot(dx, dy); if (d < R * 0.4 + pad) return true; if (d > R + pad) return false;
    var a = Math.atan2(dy, dx) - (rot - Math.PI / 2), seg = Math.PI / 5; a = ((a % (2 * seg)) + 2 * seg) % (2 * seg); // とがった先からの角度
    var f = a <= seg ? a / seg : (2 * seg - a) / seg; // 0：とがった先 → 1：へこみ
    return d < R + (R * 0.4 - R) * f + pad;
  }
  // 爆発の向き（ビーム系）
  function rays(kind, rot) {
    if (kind === 'cross') return [0, Math.PI / 2, Math.PI, Math.PI * 1.5];
    var n = kind === 'tri' ? 3 : 0, out = [];
    for (var i = 0; i < n; i++) out.push(rot - Math.PI / 2 + i * 6.283 / n);
    return out;
  }

  /* ---- 絵の部品（この中では Math.random を使わない） ----
     玉は画面のどこにでも来るので、背景は全部の高さで「ほぼ無地の空・水」＋遠くの淡い影絵だけにする（2026-12-22 見やすさ直し）。
     色は形ごとに1色：丸＝赤、十字＝青、星＝金、三角＝緑、輪＝紫。最初のタップの爆発だけ白 */
  var WHITE = [255, 255, 255], PI2 = 6.283;
  var COL = { circle: [226, 26, 62], cross: [0, 112, 222], star: [255, 178, 0], tri: [22, 160, 52], ring: [136, 44, 214], tap: [150, 170, 196] };
  var NCOL = { circle: [255, 72, 98], cross: [52, 186, 255], star: [255, 208, 40], tri: [74, 226, 96], ring: [200, 128, 255], tap: [214, 226, 246] }; // 夜の面（9・10）
  function lin(c, x0, y0, x1, y1, st) { var g = c.createLinearGradient(x0, y0, x1, y1); st.forEach(function (s) { g.addColorStop(s[0], s[1]); }); return g; }
  function rad(c, x, y, r, st) { var g = c.createRadialGradient(x, y, 0, x, y, r); st.forEach(function (s) { g.addColorStop(s[0], s[1]); }); return g; }
  function poly(c, p) { c.beginPath(); p.forEach(function (q, i) { c[i ? 'lineTo' : 'moveTo'](q[0], q[1]); }); c.closePath(); }
  function dusk(k) { return k > 8 ? 1 : 0; } // 暗い夜の面
  function tone(kind, n) { return (n ? NCOL : COL)[kind]; }
  function deep(kind, n) { return A.mul(COL[kind], n ? 0.42 : kind === 'star' ? 0.36 : 0.4); } // 濃いふちの色
  // 玉の本体。形・大きさは shapePath のまま（半径10）。昼は濃いふちどり、夜は濃いふち＋外に白いふち
  function orb(n, kind) {
    return A.spr('chain_o' + n + kind, 34, 34, function (c) {
      var b = tone(kind, n); function path(s) { shapePath(c, kind, 0, 0, 10 * s, 0); }
      c.lineJoin = 'round'; path(1); if (n) { c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 3; c.stroke(); } else { c.strokeStyle = A.css(deep(kind)); c.lineWidth = 3; c.stroke(); }
      path(1); c.fillStyle = lin(c, -5, -11, 5, 12, [[0, A.css(A.mix(b, WHITE, 0.34))], [0.42, A.css(b)], [1, A.css(A.mul(b, 0.8))]]); c.fill();
      path(1); c.strokeStyle = A.css(deep(kind, n)); c.lineWidth = n ? 1.2 : 1.5; c.stroke();
    }, 4);
  }
  // 左上のつや（本体が回っても光の向きは同じ）
  var SHINE = { circle: [-3.4, -4.2], cross: [-1, -7], star: [-1.8, -3], tri: [-1.4, -2.4], ring: [-5.4, -5.8] };
  function shine() { return A.spr('chain_shine', 10, 8, function (c) { c.rotate(-0.7); c.fillStyle = 'rgba(255,255,255,.95)'; c.beginPath(); c.ellipse(0, 0, 2.7, 1.5, 0, 0, PI2); c.fill(); }, 4); }

  /* 爆発の絵。はしは当たる所ちょうど。中は淡い色、はしは濃い線＋白い線にして、重なっても1つずつの形が読めるようにする */
  function body(c, kind, n, R) { var b = tone(kind, n); return rad(c, 0, 0, R, n ? [[0, '#fff'], [0.3, A.css(A.mix(b, WHITE, 0.45), 0.96)], [0.75, A.css(A.mul(b, 0.86), 0.92)], [1, A.css(A.mul(b, 0.72), 0.94)]] : [[0, '#fff'], [0.34, A.css(A.mix(b, WHITE, 0.74), 0.97)], [0.75, A.css(A.mix(b, WHITE, 0.5), 0.93)], [1, A.css(A.mix(b, WHITE, 0.3), 0.95)]]); }
  function edge(c, kind, n, path, k) { // path(ずらし) の線を、濃い線→白い線の順に内側へ
    c.lineJoin = 'round'; path(1.5); c.strokeStyle = n ? '#fff' : A.css(A.mul(COL[kind], kind === 'tap' ? 0.5 : 0.62)); c.lineWidth = 3 * (k || 1); c.stroke(); path(4.2); c.strokeStyle = n ? A.css(tone(kind, 1)) : 'rgba(255,255,255,.95)'; c.lineWidth = 2.4 * (k || 1); c.stroke();
  }
  function boomSpr(kind, n) { // 丸い爆発：R=64
    return A.spr('chain_b' + n + kind, 132, 132, function (c) { c.fillStyle = body(c, kind, n, 64); c.beginPath(); c.arc(0, 0, 64, 0, PI2); c.fill(); edge(c, kind, n, function (d) { c.beginPath(); c.arc(0, 0, 64 - d, 0, PI2); }); });
  }
  function starSpr(n) { // 星の爆発：とがった先まで 92
    return A.spr('chain_s' + n, 200, 200, function (c) {
      var R = STAR_R / 1.25, i, b = tone('star', n); shapePath(c, 'star', 0, 0, R, 0); c.fillStyle = body(c, 'star', n, STAR_R); c.fill();
      for (i = 0; i < 10; i++) { var a = i * Math.PI / 5 - 1.5708, a2 = a + Math.PI / 5, r1 = i % 2 ? R * 0.5 : STAR_R, r2 = i % 2 ? STAR_R : R * 0.5; c.fillStyle = i % 2 ? 'rgba(255,255,255,.28)' : A.css(b, 0.3); poly(c, [[0, 0], [Math.cos(a) * r1, Math.sin(a) * r1], [Math.cos(a2) * r2, Math.sin(a2) * r2]]); c.fill(); }
      edge(c, 'star', n, function (d) { shapePath(c, 'star', 0, 0, R - d * 1.7, 0); }, 1.15);
    });
  }
  function beamSpr(kind, n) { // 長さ120×太さ18（当たる太さと同じ）のビーム。横にのばして使う
    return A.spr('chain_l' + n + kind, 120, 26, function (c) {
      var b = tone(kind, n), e = n ? '#fff' : A.css(A.mul(COL[kind], 0.62)), m = A.css(b, 0.92); var o = n ? 0.075 : 0.11, w = n ? 0.06 : 0.08; c.fillStyle = lin(c, 0, -10, 0, 10, [[0, e], [o, e], [o + 0.02, m], [0.38 - w, m], [0.5 - w, '#fff'], [0.5 + w, '#fff'], [0.62 + w, m], [0.98 - o, m], [1 - o, e], [1, e]]); c.fillRect(-60, -10, 120, 20);
    });
  }
  function tipSpr(kind, n) { return A.spr('chain_e' + n + kind, 26, 26, function (c) { c.fillStyle = n ? '#fff' : A.css(A.mul(COL[kind], 0.62)); c.beginPath(); c.arc(0, 0, 10, 0, PI2); c.fill(); c.fillStyle = A.css(tone(kind, n)); c.beginPath(); c.arc(0, 0, 7.8, 0, PI2); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, 3.4, 0, PI2); c.fill(); }, 3); }
  function coreSpr(kind, n) { return A.spr('chain_c' + n + kind, 44, 44, function (c) { c.fillStyle = n ? '#fff' : A.css(A.mul(COL[kind], 0.62)); c.beginPath(); c.arc(0, 0, 18, 0, PI2); c.fill(); c.fillStyle = A.css(tone(kind, n)); c.beginPath(); c.arc(0, 0, 15.6, 0, PI2); c.fill(); c.fillStyle = rad(c, 0, 0, 13, [[0, '#fff'], [0.55, '#fff'], [1, 'rgba(255,255,255,0)']]); c.beginPath(); c.arc(0, 0, 13, 0, PI2); c.fill(); }); }

  /* ---- 背景：1面ごとに景色が変わる（460×760。画面より20ずつ広い） ----
     空と水のなめらかな色が主役。目印（風車・橋・塔・船・城など）は画面の下のほうに、遠くかすんだ淡い影絵で小さく置く */
  var BW = 460, BH = 760;
  function band(c, y, h, st) { c.fillStyle = typeof st === 'string' ? st : lin(c, 0, y, 0, y + h, st); c.fillRect(0, y, BW, h); }
  // ふちのない、ふんわりした光・雲
  function puff(c, x, y, rx, ry, col, a) { var b = A.hex(col); c.save(); c.translate(x, y); c.scale(1, ry / rx); c.fillStyle = rad(c, 0, 0, rx, [[0, A.css(b, a)], [0.5, A.css(b, a * 0.55)], [1, A.css(b, 0)]]); c.fillRect(-rx, -rx, rx * 2, rx * 2); c.restore(); }
  function cloud(c, x, y, s, a, col) { [[-0.9, 0.1, 0.8], [-0.3, -0.12, 1], [0.35, -0.2, 1.1], [0.95, 0.08, 0.8], [0, 0.16, 1.5]].forEach(function (p) { puff(c, x + p[0] * s, y + p[1] * s, s * p[2], s * p[2] * 0.42, col || '#ffffff', a); }); }
  // かすんだ丘・木立（下へ行くほど、もやの色 m にとける）
  function hill(c, y, amp, col, m, seed, size, lump) {
    var r = A.rng(seed), b = A.hex(col), x; c.beginPath(); c.moveTo(-10, BH);
    for (x = -10; x <= BW + 10; x += 3) { var v = y - (A.fbm(x / size, 0.5, seed, 3) - 0.5) * 2 * amp; if (lump) v -= Math.abs(Math.sin(x / lump + seed)) * lump * 0.4 + Math.abs(Math.sin(x / lump * 0.43 + seed * 2)) * lump * 0.5; c.lineTo(x, v); }
    c.lineTo(BW + 10, BH); c.closePath(); c.fillStyle = lin(c, 0, y - amp - (lump || 0), 0, y + 90, [[0, A.css(b)], [1, m]]); c.fill(); r();
  }
  function fade(c, y0, y1, col, a) { var b = A.hex(col); band(c, y0, y1 - y0, [[0, A.css(b, 0)], [1, A.css(b, a)]]); }
  function streaks(c, r, y0, y1, n, col) { for (var i = 0; i < n; i++) { var y = y0 + (y1 - y0) * (i + r() * 0.6) / n, w = 40 + r() * 90, x = r() * BW, b = A.hex(col); c.fillStyle = lin(c, x - w, 0, x + w, 0, [[0, A.css(b, 0)], [0.5, A.css(b, 0.5)], [1, A.css(b, 0)]]); c.fillRect(x - w, y, w * 2, 1.6); } }
  function shafts(c, a) { for (var i = 0; i < 5; i++) { c.fillStyle = lin(c, 0, 60, 0, 600, [[0, 'rgba(255,255,255,' + a + ')'], [1, 'rgba(255,255,255,0)']]); poly(c, [[70 + i * 84, 0], [118 + i * 84, 0], [70 + i * 104 - 40, 620], [i * 104 - 70, 620]]); c.fill(); } }
  function coral(c, x, y, s, col, r) { c.strokeStyle = col; c.lineCap = 'round'; (function br(x, y, a, l, w) { if (l < s * 0.12) return; var x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l; c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.lineTo(x2, y2); c.stroke(); br(x2, y2, a - 0.3 - r() * 0.35, l * 0.7, w * 0.76); br(x2, y2, a + 0.3 + r() * 0.35, l * 0.72, w * 0.76); })(x, y, -1.571, s * 0.4, s * 0.13); }
  function stars(c, r, y1, n) { for (var i = 0; i < n; i++) { c.fillStyle = 'rgba(200,214,255,' + (0.18 + r() * 0.3) + ')'; c.beginPath(); c.arc(r() * BW, r() * y1, 0.5 + r() * 0.5, 0, PI2); c.fill(); } }
  var SCENE = [
    // 1面：朝の公園と池
    function (c, r) {
      band(c, 0, BH, [[0, '#bfe3f5'], [0.45, '#d8eff7'], [0.78, '#eef8ee'], [1, '#d9eef2']]); puff(c, 90, 190, 230, 230, '#fff6d2', 0.8); cloud(c, 330, 250, 62, 0.3); A.cloud(c, 338, 236, 50, 0.62); A.cloud(c, 96, 392, 36, 0.5); A.cloud(c, 400, 500, 28, 0.42);
      hill(c, 590, 16, '#cfe8da', '#e6f4ec', 3, 120); hill(c, 634, 8, '#b3dbbd', '#d3ebdb', 8, 90, 26);
      band(c, 652, 108, [[0, '#d6edf0'], [1, '#bfe0ec']]); fade(c, 652, 690, '#bcdec6', 0); c.save(); c.globalAlpha = 0.45; c.translate(0, 1304); c.scale(1, -1); hill(c, 634, 8, '#b3dbbd', 'rgba(214,237,240,0)', 8, 90, 26); c.restore(); band(c, 651, 2, 'rgba(255,255,255,.7)'); band(c, 700, 60, [[0, 'rgba(196,226,238,0)'], [1, 'rgba(196,226,238,.95)']]); streaks(c, r, 662, 750, 9, '#ffffff');
      c.fillStyle = 'rgba(255,255,255,.85)'; [[318, 676, 1], [350, 684, 0.8]].forEach(function (p) { c.beginPath(); c.ellipse(p[0], p[1], 9 * p[2], 4.6 * p[2], 0, 0, PI2); c.fill(); c.beginPath(); c.arc(p[0] + 8 * p[2], p[1] - 7 * p[2], 3 * p[2], 0, PI2); c.fill(); });
    },
    // 2面：花畑と風車
    function (c, r) {
      band(c, 0, BH, [[0, '#c4e4f6'], [0.5, '#e2f2f6'], [0.8, '#fbf3e2'], [1, '#f6eede']]); puff(c, 380, 200, 220, 220, '#fff4cc', 0.8); cloud(c, 130, 270, 64, 0.3); A.cloud(c, 122, 252, 52, 0.62); A.cloud(c, 336, 408, 40, 0.5); A.cloud(c, 90, 520, 26, 0.42); hill(c, 604, 14, '#d5e9dc', '#eaf3e6', 7, 140);
      [[372, 654, 100], [300, 640, 56]].forEach(function (p) { var s = p[2], x = p[0], y = p[1], i, q = s > 80 ? '#c6d5d6' : '#d3e0df'; c.fillStyle = q; poly(c, [[x - s * 0.1, y - s * 0.72], [x + s * 0.1, y - s * 0.72], [x + s * 0.16, y], [x - s * 0.16, y]]); c.fill(); poly(c, [[x - s * 0.13, y - s * 0.7], [x, y - s * 0.92], [x + s * 0.13, y - s * 0.7]]); c.fill(); for (i = 0; i < 4; i++) { c.save(); c.translate(x, y - s * 0.7); c.rotate(0.5 + i * 1.571); c.fillRect(0, -1, s * 0.52, 2); c.globalAlpha = 0.7; c.fillRect(s * 0.1, 0, s * 0.42, s * 0.1); c.restore(); } });
      hill(c, 648, 7, '#c9e2c4', '#dcebd2', 4, 150); [['#f8dbe0', 668], ['#fbf0cd', 688], ['#eaddf2', 710], ['#f9e0d2', 734]].forEach(function (b, i) { c.beginPath(); c.moveTo(0, BH); for (var x = 0; x <= BW; x += 6) c.lineTo(x, b[1] + Math.sin(x / 120 + i) * 4); c.lineTo(BW, BH); c.closePath(); c.fillStyle = b[0]; c.fill(); }); var cs = ['#f2c4cd', '#f3e2ac', '#d9c6e8', '#f2cbb6']; for (var i = 0; i < 90; i++) { var k = i / 90, y = 674 + k * 82; c.fillStyle = cs[Math.min(3, Math.floor((y - 668) / 21.5))]; c.globalAlpha = 0.5; c.beginPath(); c.ellipse(r() * BW, y, 2 + k * 3, 1.2 + k * 1.6, 0, 0, PI2); c.fill(); } c.globalAlpha = 1;
    },
    // 3面：夕ぐれの川と太鼓橋
    function (c, r) {
      var i; band(c, 0, BH, [[0, '#cfcdee'], [0.35, '#ead5ea'], [0.62, '#fbdcd8'], [0.82, '#ffe9d2'], [1, '#f3dbe0']]); puff(c, 230, 620, 280, 150, '#fff3d6', 0.85); cloud(c, 110, 230, 66, 0.2, '#fff0ee'); cloud(c, 350, 360, 60, 0.2, '#fff0ee'); hill(c, 588, 26, '#e3cbde', '#f6dedd', 4, 120); hill(c, 622, 12, '#d9bfd6', '#efd3d8', 9, 80);
      band(c, 650, 110, [[0, '#fbe3d8'], [0.5, '#efd0dc'], [1, '#dcc7e2']]); c.strokeStyle = '#d3a9bd'; [150, 230, 310].forEach(function (x) { c.lineWidth = 5; c.beginPath(); c.moveTo(x, 636 + Math.abs(x - 230) * 0.16); c.lineTo(x, 668); c.stroke(); }); c.lineWidth = 9; c.beginPath(); c.moveTo(56, 664); c.quadraticCurveTo(230, 594, 404, 664); c.stroke(); c.lineWidth = 2.4; c.beginPath(); c.moveTo(56, 645); c.quadraticCurveTo(230, 575, 404, 645); for (i = 0; i < 11; i++) { var t = i / 10, x = 56 + 348 * t, y = 664 - 140 * t * (1 - t); c.moveTo(x, y); c.lineTo(x, y - 20); } c.stroke();
      c.save(); c.globalAlpha = 0.3; c.lineWidth = 8; c.beginPath(); c.moveTo(56, 672); c.quadraticCurveTo(230, 742, 404, 672); c.stroke(); c.restore(); streaks(c, r, 672, 752, 12, '#fff6e6');
    },
    // 4面：夕ぐれの五重の塔と桜
    function (c, r) {
      var i; band(c, 0, BH, [[0, '#d3d3f0'], [0.4, '#eed9ec'], [0.7, '#fde2e2'], [1, '#fbe6dc']]); puff(c, 330, 420, 250, 250, '#fff2d8', 0.7); c.fillStyle = 'rgba(255,250,236,.75)'; c.beginPath(); c.arc(330, 420, 42, 0, PI2); c.fill(); cloud(c, 120, 260, 60, 0.2, '#fff4f2'); hill(c, 586, 34, '#dfcbe2', '#f3dbe2', 6, 150); hill(c, 634, 14, '#d5bfd9', '#eccfdb', 2, 90);
      c.fillStyle = '#c4adce'; for (i = 0; i < 5; i++) { var y = 676 - i * 30, w = 66 - i * 8; c.fillRect(84 - w * 0.32, y - 24, w * 0.64, 26); c.beginPath(); c.moveTo(84 - w * 0.3, y - 34); c.lineTo(84 + w * 0.3, y - 34); c.quadraticCurveTo(84 + w * 0.42, y - 24, 84 + w * 0.72, y - 25); c.lineTo(84 + w * 0.64, y - 20); c.lineTo(84 - w * 0.64, y - 20); c.lineTo(84 - w * 0.72, y - 25); c.quadraticCurveTo(84 - w * 0.42, y - 24, 84 - w * 0.3, y - 34); c.fill(); } c.fillRect(83, 492, 2, 34);
      hill(c, 688, 6, '#f1cddb', '#f7dbe4', 5, 100, 22); [[24, 716, 46], [420, 700, 60], [350, 738, 48], [160, 742, 44], [262, 748, 40], [456, 742, 50]].forEach(function (p) { puff(c, p[0], p[1], p[2] * 1.3, p[2] * 0.9, '#f3bfd2', 0.75); puff(c, p[0] - 8, p[1] - 12, p[2] * 0.8, p[2] * 0.5, '#ffeaf0', 0.8); }); c.fillStyle = 'rgba(244,190,208,.55)'; for (i = 0; i < 26; i++) { c.beginPath(); c.ellipse(r() * BW, 560 + r() * 190, 2, 1.1, r() * 3, 0, PI2); c.fill(); }
    },
    // 5面：南の海のサンゴ
    function (c, r) {
      band(c, 0, BH, [[0, '#d2f5f3'], [0.4, '#b4e9ee'], [0.8, '#a5dfea'], [1, '#c5e6e2']]); shafts(c, 0.3); hill(c, 612, 22, '#9ed8e4', '#aee0e8', 3, 90); hill(c, 660, 12, '#ade0e4', '#c3e8e6', 8, 70);
      hill(c, 700, 7, '#ece8cf', '#f1ead2', 4, 90); [[30, 712, 104, '#e2c3c9'], [92, 730, 54, '#ead3b8'], [424, 712, 116, '#cfc4e2'], [364, 734, 56, '#e6c8c0']].forEach(function (p) { A.soft(c, p[0] + 4, p[1], p[2] * 0.36, 6, 0.14); coral(c, p[0], p[1], p[2], p[3], r); }); band(c, 600, 160, [[0, 'rgba(170,226,234,.0)'], [0.5, 'rgba(176,228,234,.3)'], [1, 'rgba(210,236,230,.1)']]);
    },
    // 6面：沈んだ船と海そう
    function (c, r) {
      var i, j; band(c, 0, BH, [[0, '#c3e9f6'], [0.35, '#a3d6ec'], [0.8, '#93c7e4'], [1, '#a4cbe0']]); shafts(c, 0.26); hill(c, 618, 26, '#8cc2df', '#9accE4', 12, 110);
      c.save(); c.translate(322, 690); c.rotate(-0.12); c.scale(0.62, 0.62); c.strokeStyle = c.fillStyle = '#7fb2d0'; c.lineCap = 'round'; c.lineWidth = 9; c.beginPath(); c.moveTo(-30, -20); c.lineTo(-46, -220); c.moveTo(70, -20); c.lineTo(66, -170); c.stroke(); c.lineWidth = 5; c.beginPath(); c.moveTo(-92, -160); c.lineTo(6, -168); c.moveTo(28, -126); c.lineTo(104, -130); c.stroke(); c.save(); c.globalAlpha = 0.4; poly(c, [[-88, -156], [2, -164], [-8, -100], [-30, -86], [-52, -104], [-80, -78]]); c.fill(); c.restore(); c.beginPath(); c.moveTo(-136, -52); c.lineTo(140, -34); c.quadraticCurveTo(170, -80, 160, -92); c.quadraticCurveTo(196, -20, 118, 62); c.lineTo(-104, 62); c.quadraticCurveTo(-146, 10, -136, -52); c.closePath(); c.fill(); c.fillStyle = '#96c4dd'; [-84, -40, 4, 48, 92].forEach(function (x) { c.beginPath(); c.arc(x, -8 + x * 0.05, 7, 0, PI2); c.fill(); }); c.restore();
      hill(c, 714, 7, '#c9d9d2', '#d2dfd4', 9, 90); fade(c, 600, 760, '#a9d2e4', 0.35); for (i = 0; i < 9; i++) { var x = i < 5 ? 4 + i * 16 : 392 + (i - 5) * 18, h = 70 + r() * 90, p = r() * 6; c.strokeStyle = '#86bccb'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, 760); for (j = 1; j < 9; j++) c.lineTo(x + Math.sin(j * 0.8 + p) * 6, 756 - h * j / 8); c.stroke(); }
    },
    // 7面：丘と畑の上空
    function (c, r) {
      var i; band(c, 0, BH, [[0, '#a9d6f4'], [0.45, '#cbe7f7'], [0.82, '#ecf6f3'], [1, '#e6f2e2']]); puff(c, 350, 190, 220, 220, '#fffbe6', 0.8); cloud(c, 110, 210, 74, 0.34); cloud(c, 330, 370, 80, 0.3); A.cloud(c, 116, 206, 64, 0.62); A.cloud(c, 334, 356, 72, 0.56); A.cloud(c, 84, 500, 46, 0.5); A.cloud(c, 400, 200, 26, 0.45);
      hill(c, 610, 24, '#c3dfe6', '#dceef0', 3, 130); hill(c, 646, 14, '#c5e3cf', '#d8ecd6', 8, 110); hill(c, 676, 8, '#d3e8c0', '#dcecc8', 5, 160);
      [['#e6eac0', 40, 700, 74], ['#c9e3b8', 150, 706, 82], ['#eee3c2', 330, 700, 86], ['#cde5bd', 420, 716, 70], ['#ebe8c6', 92, 740, 90], ['#d0e6c0', 260, 742, 100]].forEach(function (p) { c.save(); c.translate(p[1], p[2]); c.fillStyle = p[0]; poly(c, [[-p[3] * 0.5, -11], [p[3] * 0.46, -13], [p[3] * 0.58, 13], [-p[3] * 0.6, 14]]); c.fill(); c.restore(); });
      c.strokeStyle = '#c4e4ee'; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.moveTo(262, 684); c.bezierCurveTo(200, 704, 270, 724, 180, 770); c.stroke(); [[70, 690], [382, 688], [352, 726]].forEach(function (p, i) { c.fillStyle = '#f7f3ea'; c.fillRect(p[0] - 7, p[1] - 7, 14, 8); c.fillStyle = '#dcb9ae'; poly(c, [[p[0] - 9, p[1] - 6], [p[0], p[1] - 14], [p[0] + 9, p[1] - 6]]); c.fill(); }); for (i = 0; i < 16; i++) { c.fillStyle = '#b9dab4'; c.beginPath(); c.arc(r() * BW, 690 + r() * 66, 4 + r() * 4, 0, PI2); c.fill(); }
    },
    // 8面：朝やけの雲海
    function (c, r) {
      var i; band(c, 0, BH, [[0, '#b9d3f3'], [0.35, '#d5def4'], [0.62, '#f7e0e2'], [0.8, '#ffeeda'], [1, '#f6eef2']]); puff(c, 230, 560, 270, 220, '#fff6da', 0.9); c.fillStyle = 'rgba(255,253,240,.8)'; c.beginPath(); c.arc(230, 560, 38, 0, PI2); c.fill();
      [[78, 520, 118, '#cfc8e2'], [400, 542, 104, '#d5cce3']].forEach(function (p) { var x = p[0], y = p[1], w = p[2]; poly(c, [[x, y], [x + w * 0.2, y + w * 0.36], [x + w * 0.32, y + w * 0.44], [x + w * 0.8, y + w * 1.7], [x - w * 0.8, y + w * 1.7], [x - w * 0.3, y + w * 0.5], [x - w * 0.16, y + w * 0.3]]); c.fillStyle = lin(c, 0, y, 0, y + w * 1.5, [[0, p[3]], [1, '#f2e2e8']]); c.fill(); c.fillStyle = 'rgba(255,255,255,.6)'; poly(c, [[x, y], [x + w * 0.2, y + w * 0.36], [x + w * 0.1, y + w * 0.44], [x + w * 0.02, y + w * 0.36], [x - w * 0.08, y + w * 0.5], [x - w * 0.16, y + w * 0.3]]); c.fill(); });
      A.cloud(c, 336, 230, 46, 0.45); cloud(c, 336, 236, 60, 0.3); cloud(c, 100, 330, 54, 0.26); for (i = 0; i < 26; i++) { var k = i / 26, y = 636 + k * 116, x = r() * BW, s = 34 + k * 26; puff(c, x, y + s * 0.3, s * 1.9, s * 0.8, '#e3d3e6', 0.55); puff(c, x - 4, y - 4, s * 1.7, s * 0.8, k < 0.5 ? '#fff3ea' : '#ffffff', 0.9); }
    },
    // 9面：夜の港町
    function (c, r) {
      var i, a; band(c, 0, BH, [[0, '#1d2963'], [0.5, '#27357a'], [0.8, '#35438c'], [1, '#26336f']]); stars(c, r, 540, 60); puff(c, 96, 210, 150, 150, '#8fa2ea', 0.35); puff(c, 230, 660, 300, 90, '#6d6cc0', 0.5); c.save(); c.globalAlpha = 0.55; A.skyline(c, BW, 664, 74, '#33407f', 4); c.restore();
      c.strokeStyle = 'rgba(120,130,200,.6)'; c.lineWidth = 1.6; c.beginPath(); c.arc(372, 622, 36, 0, PI2); c.stroke(); c.lineWidth = 0.8; c.beginPath(); for (i = 0; i < 12; i++) { a = i * PI2 / 12; c.moveTo(372, 622); c.lineTo(372 + Math.cos(a) * 36, 622 + Math.sin(a) * 36); } c.stroke(); c.lineWidth = 2.4; c.beginPath(); c.moveTo(372, 622); c.lineTo(356, 666); c.moveTo(372, 622); c.lineTo(388, 666); c.stroke();
      c.fillStyle = '#28346f'; for (i = 0; i < 16; i++) c.fillRect(i * 30 - 6, 664 - 14 - r() * 22, 31, 40); for (i = 0; i < 46; i++) { c.fillStyle = ['#c9a56e', '#a08cc4', '#7fa2d0'][i % 3]; c.globalAlpha = 0.55; c.fillRect(r() * BW, 646 + r() * 17, 1.8, 2.4); } c.globalAlpha = 1;
      band(c, 666, 94, [[0, '#46509a'], [0.4, '#303d80'], [1, '#222e68']]); band(c, 665, 1.6, 'rgba(190,190,240,.4)'); streaks(c, r, 674, 752, 14, '#7f8bd0'); c.fillStyle = '#8f9ad4'; c.save(); c.globalAlpha = 0.6; poly(c, [[70, 676], [150, 676], [141, 689], [79, 689]]); c.fill(); c.fillRect(88, 666, 44, 10); c.fillRect(98, 659, 22, 7); c.restore();
    },
    // 10面：湖のお城とオーロラ
    function (c, r) {
      var i; band(c, 0, BH, [[0, '#152c62'], [0.45, '#1c4078'], [0.8, '#2f5690'], [1, '#1f3f74']]); stars(c, r, 560, 60);
      c.save(); [['#58d6b4', 250, 0.16], ['#6fa8f0', 360, 0.13]].forEach(function (p, n) { var b = A.hex(p[0]); for (i = 0; i < 116; i++) { var y = p[1] + Math.sin(i * 0.05 + n * 2) * 44, h = 150; c.fillStyle = lin(c, 0, y - h, 0, y + 34, [[0, A.css(b, 0)], [0.8, A.css(b, p[2])], [1, A.css(b, 0)]]); c.fillRect(i * 4, y - h, 4, h + 34); } }); c.restore();
      hill(c, 616, 40, '#365c98', '#2f5690', 5, 120); puff(c, 230, 640, 170, 90, '#8fa6e0', 0.4);
      function tw(x, w, h) { c.fillRect(x - w / 2, 668 - h, w, h); poly(c, [[x, 668 - h - w * 1.7], [x + w * 0.7, 668 - h + 1], [x - w * 0.7, 668 - h + 1]]); c.fill(); } c.fillStyle = '#5b7ab6'; tw(230, 20, 88); tw(200, 13, 62); tw(260, 13, 62); tw(180, 15, 42); tw(280, 15, 42); c.fillRect(178, 640, 104, 28); c.fillStyle = '#c9b98a'; c.globalAlpha = 0.6; [[229, 596], [229, 616], [199, 620], [259, 620], [205, 648], [229, 648], [253, 648]].forEach(function (p) { c.fillRect(p[0], p[1], 2.4, 5); }); c.globalAlpha = 1;
      c.fillStyle = '#2a4c82'; c.beginPath(); c.moveTo(0, 680); for (i = 0; i <= 46; i++) { c.lineTo(i * 10, 668); c.lineTo(i * 10 + 5, 668 - 10 - r() * 12 * (Math.abs(i - 23) > 6 ? 1.5 : 0.4)); } c.lineTo(BW, 680); c.closePath(); c.fill();
      band(c, 668, 92, [[0, '#4a6ea8'], [0.4, '#2f558e'], [1, '#1c3a6c']]); puff(c, 230, 690, 120, 40, '#a9bdf0', 0.3); streaks(c, r, 676, 752, 13, '#86a8dc');
    }
  ];
  function backdrop(k) { return A.layer(BW, BH, function (c) { SCENE[k - 1](c, A.rng(k * 17)); }, 2); }
  // はじけた時の粒と広がる輪（engine が描く）を、連鎖で画面がうまらない大きさにする。数・動き・寿命はそのまま
  function calmFx(E) {
    E.parts.forEach(function (p) { if (p._v || p.sq) return; p._v = 1; p.s *= 0.55; if (p.c === RED[0] || p.c === RED[1] || p.c === RED[2]) p.c = RED[3]; });
    E.rings.forEach(function (r) { if (r._v) return; r._v = 1; r.max = r.max > 75 ? 58 : 24; r.r = Math.min(r.r, r.max); });
  }
  var RED = [E.hsl(335), E.hsl(10), E.hsl(20), E.hsl(350)];

  E.run({
    id: 'chain', emoji: '💥', STAGES: 10, TAPS: 3, BR: 58,
    name: { ja: '連鎖バースト', en: 'Chain Burst' },
    howto: { ja: 'タップすると爆発！ 触れた玉も次々に爆発して連鎖します。<br>玉の形で爆発の形が変わる（十字はビーム、星は光線…）。<br>1ステージ3回タップ。ノルマを割ればクリア。全10ステージ！', en: 'Tap to set off a blast! Every orb it touches explodes too.<br>Each shape explodes differently (crosses fire beams, stars shoot rays…).<br>3 taps per stage. Pop enough to clear. 10 stages in all!' },
    init: function () {},
    look: { hud: 'light' }, // 夜の面だけ、draw の中で「すける帯・足し算の光」に切り替える
    setupStage: function (E, k) {
      k = k || E.stage;
      var n = 22 + k * 2;
      this.n = n; this.goal = Math.min(n - 3, Math.round(n * Math.min(0.93, 0.5 + k * 0.045)));
      this.orbs = []; this.blasts = []; this.popped = 0; this.taps = this.TAPS; this.chainN = 0; this.endT = 0; this.goalShown = false;
      for (var i = 0; i < n; i++) {
        var a = Math.random() * 6.283, v = E.rnd(35, 70 + k * 4), kind = pickKind(k);
        this.orbs.push({ x: E.rnd(20, E.W - 20), y: E.rnd(E.HUD_H + 20, E.H - 20), vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 10, kind: kind,
          h: kind === 'circle' ? E.pick([335, 350, 10, 20]) : KINDS[kind].h, rot: Math.random() * 6.283, vr: E.rnd(-1, 1) });
      }
    },
    newItems: function (E) {
      var out = [];
      for (var kind in KINDS) if (kind !== 'circle' && firstStage(kind) === E.stage) (function (kind) {
        out.push({ text: E.T(KINDS[kind].name), icon: function (c, x, y) { A.stamp(c, orb(0, kind), x, y); } });
      })(kind);
      return out;
    },
    goalText: function (E) { return E.T({ ja: this.n + '個中 ' + this.goal + '個 割ろう！', en: 'Pop ' + this.goal + ' of ' + this.n + '!' }); },
    progress: function (E) {
      return { v: this.popped / this.goal, text: this.popped >= this.goal ? E.T({ ja: 'ノルマ達成！', en: 'GOAL!' }) : E.T({ ja: 'あと ' + (this.goal - this.popped) + '個', en: (this.goal - this.popped) + ' to go' }) };
    },
    hudRight: function (c, E, x, y) { E.drawDots(c, x, y, this.taps, this.TAPS); },
    onDown: function (x, y, E) {
      if (this.taps <= 0) return;
      this.taps--; this.chainN = 0; this.blasts.push({ kind: 'circle', tap: true, x: x, y: y, r: 0, t: 0, h: 50, rot: 0 });
      E.sfx(180, 0.25, 'sawtooth', 0.08, 0.4); E.shake(4); E.ring(x, y, '#fff', 80);
    },
    move: function (dt, E) {
      var top = E.HUD_H + 10;
      this.orbs.forEach(function (o) {
        o.x += o.vx * dt; o.y += o.vy * dt; o.rot += o.vr * dt;
        if (o.x < o.r || o.x > E.W - o.r) { o.vx *= -1; o.x = Math.max(o.r, Math.min(E.W - o.r, o.x)); }
        if (o.y < top || o.y > E.H - o.r) { o.vy *= -1; o.y = Math.max(top, Math.min(E.H - o.r, o.y)); }
      });
    },
    // 爆発がその玉に当たっているか
    hits: function (b, o) {
      var dx = o.x - b.x, dy = o.y - b.y;
      if (b.kind === 'circle') return b.r > 4 && dx * dx + dy * dy < (b.r + o.r) * (b.r + o.r);
      if (b.kind === 'ring') return b.r > 4 && Math.abs(Math.hypot(dx, dy) - b.r) < RING_W / 2 + o.r; // 輪のふちに触れたら
      if (b.kind === 'star') return b.r > 4 && inStar(dx, dy, b.r, b.rot, o.r);
      // ビーム：中心から各方向へ長さ b.len、太さ 9
      for (var i = 0; i < b.dirs.length; i++) {
        var ux = Math.cos(b.dirs[i]), uy = Math.sin(b.dirs[i]), t = dx * ux + dy * uy;
        if (t < 0 || t > b.len) continue;
        if (Math.abs(dx * uy - dy * ux) < 9 + o.r) return true;
      }
      return Math.hypot(dx, dy) < 18 + o.r; // 中心の小さな爆発
    },
    explode: function (o, E) {
      var s = this, b = { kind: o.kind, x: o.x, y: o.y, r: 0, t: 0, h: o.h, rot: o.rot };
      if (o.kind === 'cross' || o.kind === 'tri') {
        b.dirs = rays(o.kind, o.rot); b.max = o.kind === 'cross' ? 240 : TRI_LEN; b.len = 0;
        E.sfx(o.kind === 'cross' ? 1200 : 900, 0.18, 'sawtooth', 0.04, 0.4);
      }
      s.blasts.push(b);
    },
    update: function (dt, E) {
      var s = this; s.move(dt, E);
      for (var i = s.blasts.length - 1; i >= 0; i--) {
        var b = s.blasts[i]; b.t += dt;
        if (b.dirs) { // ビーム：0.15秒で伸びて0.5秒保つ
          b.len = b.max * Math.min(1, b.t / 0.15); b.alpha = b.t < 0.65 ? 1 : 1 - (b.t - 0.65) / 0.2;
          if (b.t > 0.85) { s.blasts.splice(i, 1); continue; }
        } else {
          if (b.kind === 'ring') { // 輪：半径 RING_R0 で現れて0.7秒で外へ広がり、そのまま消える（内側の穴は当たらない）
            b.r = RING_R0 + (RING_R - RING_R0) * Math.min(1, b.t / 0.7); b.alpha = b.t < 0.7 ? 1 : 1 - (b.t - 0.7) / 0.25;
            if (b.t > 0.95) { s.blasts.splice(i, 1); continue; }
          } else {
            var R = b.kind === 'star' ? STAR_R : b.tap ? s.BR : 44;
            b.r = b.t < 0.25 ? R * (b.t / 0.25) : b.t < 1.1 ? R : R * (1 - (b.t - 1.1) / 0.35);
            if (b.t > 1.45) { s.blasts.splice(i, 1); continue; }
          }
        }
        if ((b.dirs || b.kind === 'ring') && b.alpha < 0.5) continue;
        for (var j = s.orbs.length - 1; j >= 0; j--) {
          var o = s.orbs[j];
          if (s.hits(b, o)) {
            s.orbs.splice(j, 1); s.popped++; s.chainN++;
            s.explode(o, E);
            var pts = 10 * s.chainN; E.addScore(pts);
            E.burst(o.x, o.y, E.hsl(o.h), 18, 320, 4); E.ring(o.x, o.y, E.hsl(o.h, 90, 75), 70);
            E.text(o.x, o.y - 14, '+' + pts, E.hsl(o.h, 95, 80), 16 + Math.min(14, s.chainN));
            E.pop(s.chainN); E.shake(Math.min(11, 2 + s.chainN * 0.3));
            if (s.chainN % 10 === 0) { E.text(E.W / 2, E.H / 2 - 40, s.chainN + ' CHAIN!', '#ffe066', 46); E.flash('#fff6c0', 0.25); E.sfx(880, 0.3, 'square', 0.06, 1.5); }
            if (s.popped === s.goal && !s.goalShown) { s.goalShown = true; E.text(E.W / 2, 170, E.T({ ja: 'ノルマ達成！', en: 'GOAL!' }), '#7ef0c6', 40); E.sfx(1046, 0.25, 'square', 0.06); E.confetti(40); }
          }
        }
      }
      if ((s.taps <= 0 || s.orbs.length === 0) && s.blasts.length === 0) {
        s.endT += dt;
        if (s.endT > 0.35) {
          if (s.popped >= s.goal) {
            var perfect = s.orbs.length === 0, bonus = 200 * E.stage + (perfect ? 1000 * E.stage + 500 * s.taps : 0);
            if (perfect) E.text(E.W / 2, 210, 'PERFECT!!', '#ff8ad8', 46);
            E.stageClear(bonus, perfect ? 3 : s.popped >= s.goal + (s.n - s.goal) / 2 ? 2 : 1);
          } else E.die({ x: E.W / 2, y: E.H / 2 + 40, color: '#ff8ad8', soft: true }); // ノルマ未達：しぼんで消える
        }
      }
    },
    idle: function (dt, E) { if (!this.orbs) this.setupStage(E, 7); this.move(dt, E); },
    draw: function (c, E) {
      var s = this, k = E.stage, n = dusk(k), i; if (s._bgK !== k) { s._bg = null; s._bg = backdrop(k); s._bgK = k; } s.look.hud = n ? '' : 'light'; s.look.add = !!n; A.put(c, s._bg, -20, -20); calmFx(E);
      if (!s.orbs) return;
      // 面の爆発（丸・星）→ビーム→輪の順に重ねる（連鎖で画面がうまっても、線の爆発と輪の穴が読めるように）
      [0, 1, 2].forEach(function (L) { s.blasts.forEach(function (b) {
        var kd = b.tap ? 'tap' : b.kind; if ((b.dirs ? 1 : b.kind === 'ring' ? 2 : 0) !== L) return;
        if (b.dirs) {
          c.globalAlpha = Math.max(0, b.alpha); var bm = beamSpr(kd, n), tp = tipSpr(kd, n);
          b.dirs.forEach(function (d) { c.save(); c.translate(b.x, b.y); c.rotate(d); A.stamp(c, tp, b.len, 0); c.drawImage(bm, 0, -13, b.len, 26); c.restore(); });
          A.stamp(c, coreSpr(kd, n), b.x, b.y); c.globalAlpha = 1;
        } else if (b.kind === 'star') { if (b.r > 0) A.stamp(c, starSpr(n), b.x, b.y, b.r / STAR_R, b.rot); }
        else if (b.kind === 'ring') { // 当たるのは輪の帯だけ。内側は何も描かない（背景がそのまま見える）
          var q = tone('ring', n), r = Math.max(1, b.r); c.globalAlpha = Math.max(0, b.alpha);
          [[n ? '#fff' : A.css(A.mul(COL.ring, 0.62)), RING_W + 2], [A.css(q), RING_W - 3], [A.css(A.mix(q, WHITE, 0.55)), 7], ['#fff', 3]].forEach(function (l) { c.strokeStyle = l[0]; c.lineWidth = l[1]; c.beginPath(); c.arc(b.x, b.y, r, 0, PI2); c.stroke(); }); c.globalAlpha = 1;
        } else if (b.r > 0) A.stamp(c, boomSpr(kd, n), b.x, b.y, b.r / 64);
      }); });
      if (n) c.drawImage(s._bg, 0, 0, 920, 238, -20, -20, 460, 119); // すける帯の下に爆発が見えて文字が読みにくくなるのを防ぐ（夜の面）
      var sh = shine();
      s.orbs.forEach(function (o) { A.soft(c, o.x + 2, o.y + 4, 13, 12, n ? 0.4 : 0.3); });
      s.orbs.forEach(function (o) { A.stamp(c, orb(n, o.kind), o.x, o.y, 1, o.kind === 'cross' ? 0 : o.rot); A.stamp(c, sh, o.x + SHINE[o.kind][0], o.y + SHINE[o.kind][1], 1, 0, 0.9); });
    }
  });
})();
