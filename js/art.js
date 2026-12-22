/* 絵の部品（全ゲーム共通）。地面や素材の質感・木・家・雲・人・金属やガラスの光り方をプログラムで描く。
   ・光は左上から。影は右下に、青みがかった暗い色でうすく落とす。
   ・動かない絵は A.layer / A.spr で1回だけ描いて使い回す（毎フレーム描き直さない）。
   ・絵の中では Math.random / E.rnd を使わない（ゲームの運に影響するため）。ばらつきは A.rng(種) で作る。 */
(function () {
  'use strict';
  var A = window.A = {}, Q = 2; // Q＝作り置きの絵の細かさ
  A.canvas = function (w, h) { var c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };
  A.layer = function (w, h, fn, q) { q = q || Q; var cv = A.canvas(w * q, h * q), c = cv.getContext('2d'); c.scale(q, q); fn(c, w, h); cv.lw = w; cv.lh = h; return cv; };
  A.put = function (c, L, x, y) { c.drawImage(L, x, y, L.lw, L.lh); };
  A.rng = function (s) { s = s >>> 0 || 1; return function () { s = (s + 0x6D2B79F5) >>> 0; var t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  function hash(x, y, s) { var n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1274126177); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; }
  A.noise = function (x, y, s) { var xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); s = s || 0; var a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  A.fbm = function (x, y, s, o) { var v = 0, a = 0.5, n = 0; for (var i = 0; i < (o || 4); i++) { v += a * A.noise(x, y, (s || 0) + i * 17); n += a; x *= 2.03; y *= 2.03; a *= 0.5; } return v / n; };
  // 1点ずつ色を決めて作る絵。fn(x, y) は [r, g, b] か [r, g, b, a]（0〜255）
  A.pixels = function (w, h, fn, q) {
    q = q || 1; var cv = A.canvas(w * q, h * q), c = cv.getContext('2d'), im = c.createImageData(cv.width, cv.height), d = im.data, i = 0;
    for (var y = 0; y < cv.height; y++) for (var x = 0; x < cv.width; x++) { var p = fn(x / q, y / q); d[i++] = p[0]; d[i++] = p[1]; d[i++] = p[2]; d[i++] = p[3] === undefined ? 255 : p[3]; }
    c.putImageData(im, 0, 0); cv.lw = w; cv.lh = h; return cv;
  };
  A.hex = function (h) { if (h.length === 4) h = '#' + h[1] + h[1] + h[2] + h[2] + h[3] + h[3]; var n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  A.mix = function (a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; };
  A.mul = function (a, k) { return [a[0] * k, a[1] * k, a[2] * k]; };
  A.css = function (a, o) { return 'rgba(' + Math.round(a[0]) + ',' + Math.round(a[1]) + ',' + Math.round(a[2]) + ',' + (o === undefined ? 1 : o) + ')'; };
  A.css2 = function (hex, k) { var b = A.mul(A.hex(hex), k); return '#' + b.map(function (v) { return ('0' + Math.max(0, Math.min(255, Math.round(v))).toString(16)).slice(-2); }).join(''); }; // 色を暗く・明るくした #rrggbb
  A.shadow = function (c, x, y, rx, ry, a) { c.fillStyle = 'rgba(15,25,35,' + (a || 0.25) + ')'; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 6.283); c.fill(); };
  // 質感を上から重ねる（木目・紙・石など）
  A.grain = function (c, w, h, seed, amt, sx, sy) { var L = A.pixels(w, h, function (x, y) { var v = A.fbm(x * (sx || 0.3), y * (sy || 0.3), seed, 3), k = (v - 0.5) * 2; return k > 0 ? [255, 255, 255, k * amt * 255] : [0, 0, 0, -k * amt * 255]; }); c.drawImage(L, 0, 0, w, h); };

  /* 丸い木（上から見た感じに少し高さ）。kind: 'round' 'pine' */
  A.tree = function (c, x, y, s, kind, seed, tone) {
    var r = A.rng(seed || 7), i;
    A.shadow(c, x + s * 0.18, y + s * 0.04, s * 0.5, s * 0.2, 0.28);
    if (kind === 'pine') {
      c.fillStyle = '#6b4a2f'; c.fillRect(x - s * 0.06, y - s * 0.2, s * 0.12, s * 0.22);
      for (i = 0; i < 4; i++) {
        var yy = y - s * (0.12 + i * 0.27), ww = s * (0.44 - i * 0.085), hh = s * 0.44, g = c.createLinearGradient(x - ww, 0, x + ww, 0), b = tone || [44, 112, 70];
        g.addColorStop(0, A.css(A.mul(b, 1.35))); g.addColorStop(0.5, A.css(b)); g.addColorStop(1, A.css(A.mul(b, 0.62)));
        c.fillStyle = g; c.beginPath(); c.moveTo(x, yy - hh); for (var k = 0; k <= 6; k++) { var px = x + ww - 2 * ww * k / 6; c.lineTo(px, yy + (k % 2 ? -s * 0.05 : s * 0.02) + r() * s * 0.02); } c.closePath(); c.fill();
      }
      return;
    }
    c.fillStyle = '#74512f'; c.fillRect(x - s * 0.06, y - s * 0.32, s * 0.12, s * 0.34);
    var base = tone || [70, 142, 58], cy = y - s * 0.62;
    for (i = 0; i < 26; i++) {
      var a = r() * 6.283, d = Math.sqrt(r()) * s * 0.36, lx = x + Math.cos(a) * d, ly = cy + Math.sin(a) * d * 0.9, lit = E.clamp(0.95 - (lx - x) / s * 0.7 - (ly - cy) / s * 1.1 + (r() - 0.5) * 0.2, 0.5, 1.5);
      if (i < 8) lit *= 0.72;
      c.fillStyle = A.css(A.mul(base, lit)); c.beginPath(); c.arc(lx, ly, s * (0.13 + r() * 0.09), 0, 6.283); c.fill();
    }
  };
  A.bush = function (c, x, y, s, seed, tone) { var r = A.rng(seed || 3), b = tone || [82, 150, 62]; A.shadow(c, x + 2, y + 1, s * 0.6, s * 0.2, 0.22); for (var i = 0; i < 12; i++) { var lx = x + (r() - 0.5) * s, ly = y - r() * s * 0.45; c.fillStyle = A.css(A.mul(b, 0.75 + (1 - (ly - y + s * 0.45) / (s * 0.45)) * 0.5 + r() * 0.15)); c.beginPath(); c.arc(lx, ly, s * (0.16 + r() * 0.1), 0, 6.283); c.fill(); } };
  A.rock = function (c, x, y, s, seed, tone) {
    var r = A.rng(seed || 5), b = tone || [142, 140, 134], n = 8, p = [], i; A.shadow(c, x + s * 0.12, y + s * 0.3, s * 0.95, s * 0.35, 0.26);
    for (i = 0; i < n; i++) { var a = i / n * 6.283, d = s * (0.78 + r() * 0.26); p.push([x + Math.cos(a) * d, y + Math.sin(a) * d * 0.72]); }
    c.fillStyle = A.css(A.mul(b, 0.7)); c.beginPath(); p.forEach(function (q, i) { c[i ? 'lineTo' : 'moveTo'](q[0], q[1]); }); c.closePath(); c.fill();
    c.fillStyle = A.css(b); c.beginPath(); p.forEach(function (q, i) { c[i ? 'lineTo' : 'moveTo'](x + (q[0] - x) * 0.82 - s * 0.08, y + (q[1] - y) * 0.76 - s * 0.14); }); c.closePath(); c.fill();
    c.fillStyle = A.css(A.mul(b, 1.24)); c.beginPath(); p.slice(3, 8).forEach(function (q, i) { c[i ? 'lineTo' : 'moveTo'](x + (q[0] - x) * 0.62 - s * 0.14, y + (q[1] - y) * 0.55 - s * 0.2); }); c.closePath(); c.fill();
  };
  // 家（少し上から見た形）。x,y は足元の中央
  A.house = function (c, x, y, s, roof, wall, o) {
    o = o || {}; var w = s, h = s * 0.5, d = s * 0.52; roof = A.hex(roof || '#c0503a'); wall = A.hex(wall || '#f3e6cf');
    A.shadow(c, x + s * 0.12, y, w * 0.62, s * 0.16, 0.28);
    var g = c.createLinearGradient(x - w / 2, 0, x + w / 2, 0); g.addColorStop(0, A.css(wall)); g.addColorStop(1, A.css(A.mul(wall, 0.82))); c.fillStyle = g; c.fillRect(x - w * 0.42, y - h, w * 0.84, h);
    c.fillStyle = 'rgba(60,40,20,.12)'; for (var i = 1; i < 5; i++) c.fillRect(x - w * 0.42, y - h + h * i / 5, w * 0.84, 0.8);
    c.fillStyle = '#6d4326'; c.fillRect(x - w * 0.07, y - h * 0.62, w * 0.15, h * 0.62); c.fillStyle = '#f7d774'; c.fillRect(x + w * 0.045, y - h * 0.32, 1.6, 1.6);
    [-0.29, 0.2].forEach(function (k) { c.fillStyle = '#fff'; c.fillRect(x + w * k - 1, y - h * 0.68 - 1, w * 0.15 + 2, h * 0.34 + 2); c.fillStyle = o.lit ? '#ffe08a' : '#6fa7c9'; c.fillRect(x + w * k, y - h * 0.68, w * 0.15, h * 0.34); c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(x + w * k, y - h * 0.68, w * 0.05, h * 0.34); });
    var ty = y - h - d * 0.62; g = c.createLinearGradient(0, ty, 0, y - h + 3); g.addColorStop(0, A.css(A.mul(roof, 1.2))); g.addColorStop(1, A.css(A.mul(roof, 0.86))); c.fillStyle = g;
    c.beginPath(); c.moveTo(x - w * 0.36, ty); c.lineTo(x + w * 0.36, ty); c.lineTo(x + w * 0.54, y - h + 3); c.lineTo(x - w * 0.54, y - h + 3); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(40,10,0,.2)'; c.lineWidth = 0.8; for (i = 1; i < 5; i++) { var k = i / 5, yy = ty + (y - h + 3 - ty) * k, ww = w * (0.36 + 0.18 * k); c.beginPath(); c.moveTo(x - ww, yy); c.lineTo(x + ww, yy); c.stroke(); }
    c.fillStyle = A.css(A.mul(roof, 1.35)); c.fillRect(x - w * 0.37, ty - 1.5, w * 0.74, 2.6);
    if (!o.noChimney) { c.fillStyle = '#9c6b55'; c.fillRect(x + w * 0.17, ty - s * 0.1, s * 0.11, s * 0.2); c.fillStyle = '#7d5140'; c.fillRect(x + w * 0.155, ty - s * 0.12, s * 0.14, s * 0.04); }
  };
  A.cloud = function (c, x, y, s, a, tone) { c.save(); c.globalAlpha = a === undefined ? 0.9 : a; var p = [[-0.62, 0.02, 0.3], [-0.28, -0.16, 0.4], [0.12, -0.24, 0.46], [0.5, -0.05, 0.34], [0.05, 0.05, 0.42], [0.76, 0.08, 0.2]]; c.fillStyle = tone === 'dark' ? '#7d8a99' : '#d3dfe9'; p.forEach(function (q) { c.beginPath(); c.arc(x + q[0] * s, y + q[1] * s + s * 0.06, q[2] * s, 0, 6.283); c.fill(); }); c.fillStyle = tone === 'dark' ? '#98a5b3' : '#fff'; p.forEach(function (q) { c.beginPath(); c.arc(x + q[0] * s - s * 0.02, y + q[1] * s - s * 0.03, q[2] * s * 0.93, 0, 6.283); c.fill(); }); c.restore(); };
  // 人（横〜正面向き）。x,y は足元、s は身長。o: { shirt, pants, hat, hair, walk, dir, pack, arms }
  A.person = function (c, x, y, s, o) {
    o = o || {}; var w = o.walk || 0, sw = Math.sin(w) * s * 0.13, d = o.dir || 1; c.save(); if (!o.noShadow) A.shadow(c, x, y, s * 0.24, s * 0.075, 0.28); c.translate(x, y - Math.abs(Math.cos(w)) * (w ? s * 0.025 : 0)); c.scale(d, 1); c.lineCap = 'round';
    c.strokeStyle = o.pants || '#3b4a63'; c.lineWidth = s * 0.105; c.beginPath(); c.moveTo(-s * 0.05, -s * 0.4); c.lineTo(-s * 0.05 - sw, -s * 0.05); c.moveTo(s * 0.05, -s * 0.4); c.lineTo(s * 0.05 + sw, -s * 0.05); c.stroke();
    c.strokeStyle = '#3a2a20'; c.lineWidth = s * 0.09; c.beginPath(); c.moveTo(-s * 0.05 - sw, -s * 0.03); c.lineTo(s * 0.01 - sw, -s * 0.03); c.moveTo(s * 0.05 + sw, -s * 0.03); c.lineTo(s * 0.11 + sw, -s * 0.03); c.stroke();
    if (o.pack) { c.fillStyle = o.pack; E.rr(c, -s * 0.27, -s * 0.72, s * 0.17, s * 0.32, s * 0.05); c.fill(); }
    var sh = A.hex(o.shirt || '#d9573f'), g = c.createLinearGradient(-s * 0.15, 0, s * 0.15, 0); g.addColorStop(0, A.css(A.mul(sh, 0.8))); g.addColorStop(0.6, A.css(A.mul(sh, 1.08))); g.addColorStop(1, A.css(sh)); c.fillStyle = g; E.rr(c, -s * 0.145, -s * 0.74, s * 0.29, s * 0.4, s * 0.09); c.fill();
    c.strokeStyle = A.css(A.mul(sh, 0.88)); c.lineWidth = s * 0.085; c.beginPath(); if (o.arms === 'up') { c.moveTo(-s * 0.12, -s * 0.66); c.lineTo(-s * 0.2, -s * 0.95); c.moveTo(s * 0.12, -s * 0.66); c.lineTo(s * 0.2, -s * 0.95); } else { c.moveTo(-s * 0.12, -s * 0.66); c.lineTo(-s * 0.15 + sw * 0.9, -s * 0.42); c.moveTo(s * 0.12, -s * 0.66); c.lineTo(s * 0.15 - sw * 0.9, -s * 0.42); } c.stroke();
    c.fillStyle = '#f0c39c'; c.beginPath(); c.arc(0, -s * 0.84, s * 0.125, 0, 6.283); c.fill();
    c.fillStyle = o.hair || '#4a3222'; c.beginPath(); c.arc(-s * 0.015, -s * 0.865, s * 0.128, 2.7, 6.1); c.closePath(); c.fill();
    if (o.hat) { c.fillStyle = o.hat; c.beginPath(); c.ellipse(0, -s * 0.9, s * 0.2, s * 0.045, 0, 0, 6.283); c.fill(); c.beginPath(); c.arc(0, -s * 0.91, s * 0.115, Math.PI, 0); c.fill(); }
    c.fillStyle = '#2a1c14'; c.beginPath(); c.arc(s * 0.055, -s * 0.835, s * 0.016, 0, 6.283); c.arc(s * 0.0, -s * 0.835, s * 0.016, 0, 6.283); c.fill(); c.restore();
  };
  // 木の板を並べた面
  A.wood = function (c, w, h, col, board, vertical, seed) {
    var b = A.hex(col), n = Math.ceil((vertical ? w : h) / board), r = A.rng(seed || 11); for (var i = 0; i < n; i++) { c.fillStyle = A.css(A.mul(b, 0.92 + r() * 0.16)); if (vertical) c.fillRect(i * board, 0, board, h); else c.fillRect(0, i * board, w, board); }
    A.grain(c, w, h, seed || 11, 0.16, vertical ? 0.35 : 0.018, vertical ? 0.018 : 0.35); c.fillStyle = 'rgba(40,20,5,.28)'; for (i = 1; i < n; i++) if (vertical) c.fillRect(i * board - 0.6, 0, 1.2, h); else c.fillRect(0, i * board - 0.6, w, 1.2);
  };
  /* ---- 素材のタイル（128×128 をくり返し並べても継ぎ目が出ない） ---- */
  function pn(x, y, p, s) { var xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi, x0 = ((xi % p) + p) % p, y0 = ((yi % p) + p) % p, x1 = (x0 + 1) % p, y1 = (y0 + 1) % p; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); var a = hash(x0, y0, s), b = hash(x1, y0, s), c = hash(x0, y1, s), d = hash(x1, y1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
  // くり返せるノイズ。x,y は 0〜1、p は1枚に入る粒の数
  function pf(x, y, p, s, o) { var v = 0, a = 0.5, n = 0; for (var i = 0; i < o; i++) { v += a * pn(x * p, y * p, p, s + i * 13); n += a; p *= 2; a *= 0.5; } return v / n; }
  // 石だたみ：いちばん近い点と2番目の差（＝目地からの近さ）と石の番号
  function cells(x, y, p, s) { var X = x * p, Y = y * p, xi = Math.floor(X), yi = Math.floor(Y), d1 = 9, d2 = 9, id = 0; for (var j = -1; j < 2; j++) for (var i = -1; i < 2; i++) { var cx = (((xi + i) % p) + p) % p, cy = (((yi + j) % p) + p) % p, px = xi + i + 0.2 + 0.6 * hash(cx, cy, s), py = yi + j + 0.2 + 0.6 * hash(cx, cy, s + 5), d = Math.hypot(px - X, py - Y); if (d < d1) { d2 = d1; d1 = d; id = cx * 31 + cy; } else if (d < d2) d2 = d; } return [d2 - d1, id]; }
  var MAT = {
    grass: function (x, y) { var n = pf(x, y, 5, 3, 4), b = pn(x * 64, y * 22, 64, 9); return 0.8 + n * 0.32 + (b - 0.5) * 0.16; },
    dirt: function (x, y) { var n = pf(x, y, 6, 21, 4), k = pn(x * 50, y * 50, 50, 23); return 0.8 + n * 0.36 + (k > 0.86 ? 0.14 : k < 0.1 ? -0.14 : 0); },
    sand: function (x, y) { return 0.93 + (pf(x, y, 4, 31, 3) - 0.5) * 0.18 + (hash(x * 256 | 0, y * 256 | 0, 33) - 0.5) * 0.1 + Math.sin((y * 14 + pf(x, y, 4, 35, 2) * 3) * 6.283) * 0.022; },
    snow: function (x, y) { return 0.95 + (pf(x, y, 4, 41, 4) - 0.5) * 0.13 + (hash(x * 256 | 0, y * 256 | 0, 43) > 0.993 ? 0.08 : 0); },
    asphalt: function (x, y) { var h = hash(x * 256 | 0, y * 256 | 0, 51); return 0.92 + (pf(x, y, 5, 53, 3) - 0.5) * 0.2 + (h - 0.5) * 0.22 + (h > 0.985 ? 0.25 : 0); },
    concrete: function (x, y) { return 0.95 + (pf(x, y, 4, 61, 5) - 0.5) * 0.2 + (hash(x * 256 | 0, y * 256 | 0, 63) - 0.5) * 0.06; },
    plaster: function (x, y) { return 0.97 + (pf(x, y, 6, 71, 5) - 0.5) * 0.12; },
    metal: function (x, y) { return 0.95 + (pn(x * 8, y * 128, 128, 81) - 0.5) * 0.13 + (pf(x, y, 3, 83, 2) - 0.5) * 0.1; },
    wood: function (x, y) { var w = pf(x, y, 4, 91, 3), g = pn(x * 6 + w * 2, y * 96, 96, 93), r = Math.sin((y * 9 + w * 2.4) * 6.283); return 0.93 + (g - 0.5) * 0.2 + r * 0.05; },
    leather: function (x, y) { var q = cells(x, y, 28, 95); return 0.9 + Math.min(0.14, q[0] * 0.34) + (pf(x, y, 4, 97, 3) - 0.5) * 0.12; },
    fabric: function (x, y) { return 0.94 + (Math.sin(x * 64 * 6.283) * Math.sin(y * 64 * 6.283)) * 0.06 + (pf(x, y, 4, 99, 3) - 0.5) * 0.08; },
    cobble: function (x, y) { var q = cells(x, y, 9, 101); return (q[0] < 0.1 ? 0.62 : 0.86 + Math.min(0.12, q[0] * 0.2)) + (hash(q[1], 7, 103) - 0.5) * 0.16 + (pf(x, y, 12, 105, 2) - 0.5) * 0.12; },
    water: function (x, y) { var n = pf(x, y, 5, 111, 3), l = Math.abs(pf(x, y, 7, 113, 3) - 0.5); return 0.9 + n * 0.18 + (l < 0.018 ? 0.2 : 0); },
    rock: function (x, y) { return 0.7 + pf(x, y, 5, 121, 5) * 0.6; },
    brick: function (x, y) { var r = y * 12, ri = Math.floor(r), bx = x * 5 + (ri % 2) * 0.5, bi = Math.floor(bx), fx = bx - bi, fy = r - ri; if (fx < 0.045 || fy < 0.12) return [205, 196, 182, 0.95 + (pf(x, y, 16, 131, 2) - 0.5) * 0.2]; return 0.86 + (hash(bi % 5, ri, 133) - 0.5) * 0.22 + (pf(x, y, 20, 135, 3) - 0.5) * 0.3 + (fy < 0.24 ? 0.08 : fy > 0.88 ? -0.1 : 0) + 0.06; }
  }, tiles = {};
  var TS = A.TILE = 128;
  // 素材のタイルを作る（色ごとに作り置き）
  A.tile = function (kind, col) {
    var key = kind + col; if (tiles[key]) return tiles[key];
    var b = A.hex(col), f = MAT[kind], n = TS * Q, cv = A.canvas(n, n), c = cv.getContext('2d'), im = c.createImageData(n, n), d = im.data, i = 0;
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) { var v = f(x / n, y / n), o = b; if (typeof v !== 'number') { o = v; v = v[3]; } d[i++] = o[0] * v; d[i++] = o[1] * v; d[i++] = o[2] * v; d[i++] = 255; }
    c.putImageData(im, 0, 0); cv.lw = cv.lh = TS;
    if (kind === 'grass') { // 草の葉を1本ずつ足す（はしは反対側にも描いて継ぎ目をなくす）
      var r = A.rng(77); c.scale(Q, Q); c.lineCap = 'round';
      for (i = 0; i < 260; i++) { var gx = r() * TS, gy = r() * TS, gl = 2 + r() * 3, gd = (r() - 0.5) * 2.4, up = r() > 0.42; c.strokeStyle = A.css(A.mul(b, up ? 1.16 + r() * 0.2 : 0.72 + r() * 0.12), 0.6); c.lineWidth = 0.7 + r() * 0.4; for (var ox = -1; ox < 2; ox++) for (var oy = -1; oy < 2; oy++) { var X = gx + ox * TS, Y = gy + oy * TS; if (X < -5 || Y < -6 || X > TS + 5 || Y > TS + 6) continue; c.beginPath(); c.moveTo(X, Y); c.lineTo(X + gd, Y - gl); c.stroke(); } }
    }
    return tiles[key] = cv;
  };
  // 素材で四角をぬる。道など四角でない形は、先に c.clip() してから使う
  A.fill = function (c, kind, col, x, y, w, h) {
    var t = A.tile(kind, col); c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
    for (var yy = Math.floor(y / TS) * TS; yy < y + h; yy += TS) for (var xx = Math.floor(x / TS) * TS; xx < x + w; xx += TS) c.drawImage(t, xx, yy, TS + 0.5, TS + 0.5); c.restore();
  };
  // 大きなむら（明るい所・暗い所）。タイルのくり返しを目立たなくする。amt 0〜1
  A.mottle = function (c, x, y, w, h, seed, amt, size) {
    var k = 8, L = A.pixels(w / k, h / k, function (px, py) { var v = (A.fbm(px * k / (size || 90), py * k / (size || 90), seed, 3) - 0.5) * 2; return v > 0 ? [255, 250, 215, v * amt * 255] : [10, 30, 40, -v * amt * 255]; }); c.save(); c.imageSmoothingEnabled = true; c.drawImage(L, x, y, w, h); c.restore();
  };

  /* ---- 使い回しの小さな絵 ---- */
  var sprs = {};
  // 真ん中が (0,0) の絵を1回だけ描いて覚える。描くときは A.stamp
  A.spr = function (key, w, h, fn, q) { var s = sprs[key]; if (s) return s; return sprs[key] = A.layer(w, h, function (c) { c.translate(w / 2, h / 2); fn(c); }, q); };
  A.stamp = function (c, s, x, y, sc, rot, a) {
    if (a !== undefined && a < 1) { var ga = c.globalAlpha; c.globalAlpha = ga * Math.max(0, a); A.stamp(c, s, x, y, sc, rot); c.globalAlpha = ga; return; }
    sc = sc === undefined ? 1 : sc; if (!rot) { c.drawImage(s, x - s.lw * sc / 2, y - s.lh * sc / 2, s.lw * sc, s.lh * sc); return; }
    c.save(); c.translate(x, y); c.rotate(rot); c.drawImage(s, -s.lw * sc / 2, -s.lh * sc / 2, s.lw * sc, s.lh * sc); c.restore();
  };
  // ふんわり光る丸（shadowBlur の代わり。軽い）
  A.glow = function (c, x, y, r, col, a) { var s = A.spr('glow' + col, 64, 64, function (k) { var b = A.hex(col), g = k.createRadialGradient(0, 0, 0, 0, 0, 32); g.addColorStop(0, A.css(b, 1)); g.addColorStop(0.35, A.css(b, 0.5)); g.addColorStop(0.7, A.css(b, 0.13)); g.addColorStop(1, A.css(b, 0)); k.fillStyle = g; k.fillRect(-32, -32, 64, 64); }, 1); A.stamp(c, s, x, y, r / 32, 0, a === undefined ? 0.6 : a); };
  // 物の下に落ちるやわらかい影
  A.soft = function (c, x, y, rx, ry, a) { var s = A.spr('soft', 64, 64, function (k) { var g = k.createRadialGradient(0, 0, 0, 0, 0, 32); g.addColorStop(0, 'rgba(14,26,40,1)'); g.addColorStop(0.55, 'rgba(14,26,40,.62)'); g.addColorStop(1, 'rgba(14,26,40,0)'); k.fillStyle = g; k.fillRect(-32, -32, 64, 64); }, 1), ga = c.globalAlpha; c.globalAlpha = ga * (a === undefined ? 0.35 : a); c.drawImage(s, x - rx, y - ry, rx * 2, ry * 2); c.globalAlpha = ga; };

  /* ---- 立体の光り方 ---- */
  // 玉。mat: 'matte' つや消し / 'gloss' つやあり / 'metal' 金属 / 'glass' ガラス
  A.ball = function (c, x, y, r, col, mat) {
    var b = typeof col === 'string' ? A.hex(col) : col, g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.08, x, y, r * 1.02); mat = mat || 'gloss';
    if (mat === 'glass') { g.addColorStop(0, A.css(A.mix(b, [255, 255, 255], 0.75), 0.75)); g.addColorStop(0.5, A.css(A.mix(b, [255, 255, 255], 0.2), 0.62)); g.addColorStop(0.88, A.css(b, 0.82)); g.addColorStop(1, A.css(A.mul(b, 0.6), 0.95)); }
    else if (mat === 'metal') { g.addColorStop(0, A.css(A.mix(b, [255, 255, 255], 0.85))); g.addColorStop(0.3, A.css(A.mix(b, [255, 255, 255], 0.2))); g.addColorStop(0.68, A.css(A.mul(b, 0.62))); g.addColorStop(0.86, A.css(A.mul(b, 0.5))); g.addColorStop(1, A.css(A.mul(b, 0.95))); }
    else { g.addColorStop(0, A.css(A.mix(b, [255, 255, 255], mat === 'matte' ? 0.28 : 0.5))); g.addColorStop(0.42, A.css(b)); g.addColorStop(1, A.css(A.mul(b, 0.52))); }
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 6.283); c.fill();
    if (mat !== 'matte') { c.fillStyle = 'rgba(255,255,255,' + (mat === 'glass' ? 0.85 : 0.7) + ')'; c.beginPath(); c.ellipse(x - r * 0.38, y - r * 0.46, r * 0.24, r * 0.14, -0.7, 0, 6.283); c.fill(); }
    if (mat === 'glass') { c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = Math.max(0.8, r * 0.07); c.beginPath(); c.arc(x, y, r * 0.8, 0.35, 1.5); c.stroke(); }
  };
  // 角の丸い四角の立体（ブロック・ボタン・板）。mat: 'matte' 'gloss' 'metal' 'glass'
  A.block = function (c, x, y, w, h, r, col, mat) {
    var b = typeof col === 'string' ? A.hex(col) : col, e = Math.min(w, h) * 0.12, g; mat = mat || 'gloss';
    c.fillStyle = A.css(A.mul(b, 0.55)); E.rr(c, x, y, w, h, r); c.fill(); // ふちの暗い面
    c.save(); E.rr(c, x, y, w, h, r); c.clip(); c.fillStyle = A.css(A.mix(b, [255, 255, 255], 0.55)); c.beginPath(); c.moveTo(x, y + h); c.lineTo(x, y); c.lineTo(x + w, y); c.lineTo(x + w - e, y + e); c.lineTo(x + e, y + e); c.lineTo(x + e, y + h - e); c.closePath(); c.fill(); c.restore();
    g = c.createLinearGradient(x, y, x + (mat === 'metal' ? w * 0.25 : 0), y + h);
    if (mat === 'metal') [[0, 1.3], [0.22, 0.95], [0.4, 1.35], [0.62, 0.8], [1, 0.68]].forEach(function (s) { g.addColorStop(s[0], A.css(A.mul(b, s[1]))); });
    else if (mat === 'glass') { g.addColorStop(0, A.css(A.mix(b, [255, 255, 255], 0.5), 0.92)); g.addColorStop(0.5, A.css(b, 0.9)); g.addColorStop(1, A.css(A.mix(b, [255, 255, 255], 0.22), 0.95)); }
    else { g.addColorStop(0, A.css(A.mul(b, 1.12))); g.addColorStop(1, A.css(A.mul(b, 0.84))); }
    c.fillStyle = g; E.rr(c, x + e, y + e, w - e * 2, h - e * 2, Math.max(0, r - e)); c.fill();
    if (mat === 'gloss' || mat === 'glass') { c.fillStyle = 'rgba(255,255,255,' + (mat === 'glass' ? 0.42 : 0.26) + ')'; E.rr(c, x + e * 1.6, y + e * 1.4, w - e * 3.2, (h - e * 2) * 0.32, Math.max(1, r - e * 1.4)); c.fill(); }
  };
  // 空（上の色→下の色）に太陽のにじみ。sun: [x, y, 半径]
  A.sky = function (c, w, h, top, bottom, sun, sunCol) { var g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, top); g.addColorStop(1, bottom); c.fillStyle = g; c.fillRect(0, 0, w, h); if (sun) { var s = A.hex(sunCol || '#fff3c0'); g = c.createRadialGradient(sun[0], sun[1], sun[2] * 0.2, sun[0], sun[1], sun[2] * 6); g.addColorStop(0, A.css(s, 0.95)); g.addColorStop(0.12, A.css(s, 0.6)); g.addColorStop(0.45, A.css(s, 0.18)); g.addColorStop(1, A.css(s, 0)); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = A.css(A.mix(s, [255, 255, 255], 0.6)); c.beginPath(); c.arc(sun[0], sun[1], sun[2], 0, 6.283); c.fill(); } };
  // 遠くの山・丘の線。y0 は平均の高さ、amp は起伏。tex を渡すと素材でぬる
  A.ridge = function (c, w, h, y0, amp, col, seed, size, tex) {
    c.save(); c.beginPath(); c.moveTo(0, h); for (var x = 0; x <= w + 4; x += 4) c.lineTo(x, y0 - (A.fbm(x / (size || 120), 0.5, seed, 4) - 0.5) * 2 * amp); c.lineTo(w + 4, h); c.closePath();
    if (tex) { c.clip(); A.fill(c, tex, col, 0, y0 - amp, w, h - y0 + amp); } else { var b = A.hex(col), g = c.createLinearGradient(0, y0 - amp, 0, h); g.addColorStop(0, A.css(A.mul(b, 1.06))); g.addColorStop(1, A.css(A.mix(b, [255, 255, 255], 0.22))); c.fillStyle = g; c.fill(); } c.restore();
  };
  // 遠くのビル街（かすんだ色で）
  A.skyline = function (c, w, base, hMax, col, seed) { var r = A.rng(seed || 9), b = A.hex(col), x = -10; while (x < w) { var bw = 22 + r() * 24, bh = hMax * (0.35 + r() * 0.65), g = c.createLinearGradient(x, 0, x + bw, 0); g.addColorStop(0, A.css(A.mul(b, 1.07))); g.addColorStop(1, A.css(A.mul(b, 0.9))); c.fillStyle = g; c.fillRect(x, base - bh, bw, bh); if (r() < 0.4) c.fillRect(x + bw * 0.3, base - bh - 8, bw * 0.3, 8); c.fillStyle = A.css(A.mix(b, [255, 255, 255], 0.4), 0.55); for (var wy = base - bh + 6; wy < base - 6; wy += 9) for (var wx = x + 4; wx < x + bw - 5; wx += 6) if (r() < 0.8) c.fillRect(wx, wy, 3, 4.5); x += bw + r() * 5; } };
  /* ---- 見やすさの部品（2026-12-22：背景に物が溶けこまないように） ----
     A.calm(L, o)：できあがった背景 L の、物が動く所だけを静かにする（ぼかす→横の模様を消す→あわくする）。景色は端や遠くに残る。
       o.y    [[y, 強さ0〜1], …] 縦のどこをどれだけ静かにするか（間はなめらか）。省くと全部
       o.x    [[x, 強さ], …] 横（左右の端に景色を残す時）
       o.blur ぼかす幅(px)  o.flat 0〜1 横の模様を消してその高さの平均の色にする  o.tint '#色' と o.a 重ねる色と濃さ
     A.rim(spr, 色, 太さ, 縮める)：絵のふちどり。縮める=true で、ふちを入れても元の大きさのまま */
  function shrink(src, w, h) { var cw = src.width, ch = src.height, s = src; while (cw > w * 2 || ch > h * 2) { cw = Math.max(w, Math.ceil(cw / 2)); ch = Math.max(h, Math.ceil(ch / 2)); var t = A.canvas(cw, ch); t.getContext('2d').drawImage(s, 0, 0, s.width, s.height, 0, 0, cw, ch); s = t; } var r = A.canvas(w, h); r.getContext('2d').drawImage(s, 0, 0, s.width, s.height, 0, 0, w, h); return r; }
  function mask(k, st, vert, n) { if (!st) return; var g = vert ? k.createLinearGradient(0, 0, 0, n) : k.createLinearGradient(0, 0, n, 0), last = -1; st.forEach(function (p) { var t = Math.max(0, Math.min(1, p[0] / n)); t = Math.max(t, last); last = t; g.addColorStop(t, 'rgba(0,0,0,' + p[1] + ')'); }); k.globalCompositeOperation = 'destination-in'; k.fillStyle = g; k.fillRect(0, 0, k.canvas.width, k.canvas.height); k.globalCompositeOperation = 'source-over'; }
  A.calm = function (L, o) {
    o = o || {}; var w = L.lw || L.width, h = L.lh || L.height, b = o.blur === undefined ? 6 : o.blur, T = A.canvas(w, h), k = T.getContext('2d'), sm = shrink(L, Math.max(2, Math.round(w / Math.max(1, b))), Math.max(2, Math.round(h / Math.max(1, b))));
    k.imageSmoothingEnabled = true; k.drawImage(sm, 0, 0, sm.width, sm.height, 0, 0, w, h);
    if (o.flat) { var row = shrink(L, 1, Math.max(2, Math.round(h / 24))); k.globalAlpha = o.flat; k.drawImage(row, 0, 0, 1, row.height, 0, 0, w, h); k.globalAlpha = 1; }
    if (o.tint) { k.globalAlpha = o.a === undefined ? 0.25 : o.a; k.fillStyle = o.tint; k.fillRect(0, 0, w, h); k.globalAlpha = 1; }
    mask(k, o.y, true, h); mask(k, o.x, false, w);
    var c = L.getContext('2d'); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.drawImage(T, 0, 0, w, h, 0, 0, L.width, L.height); c.restore(); return L;
  };
  A.rim = function (s, col, w, fit) {
    w = w || 1.5; var q = s.width / s.lw, W = s.width, H = s.height, S = A.canvas(W, H), k = S.getContext('2d'), R = A.canvas(W, H), c = R.getContext('2d'), z = fit ? 1 - 2 * w / Math.max(4, Math.min(s.lw, s.lh)) : 1, dw = W * z, dh = H * z, i;
    k.drawImage(s, (W - dw) / 2, (H - dh) / 2, dw, dh); k.globalCompositeOperation = 'source-in'; k.fillStyle = col; k.fillRect(0, 0, W, H);
    for (i = 0; i < 16; i++) c.drawImage(S, Math.cos(i * Math.PI / 8) * w * q, Math.sin(i * Math.PI / 8) * w * q);
    c.drawImage(s, (W - dw) / 2, (H - dh) / 2, dw, dh); R.lw = s.lw; R.lh = s.lh; return R;
  };
})();
