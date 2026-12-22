/* 絵の部品（試作10本で共通）。地形の質感・木・家・雲・人などをプログラムで描く。
   重い絵は A.layer で最初に1回だけ描いて使い回す。 */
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
  A.shadow = function (c, x, y, rx, ry, a) { c.fillStyle = 'rgba(15,25,35,' + (a || 0.25) + ')'; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 6.283); c.fill(); };
  // 質感を上から重ねる（木目・紙・石など）
  A.grain = function (c, w, h, seed, amt, sx, sy) { var L = A.pixels(w, h, function (x, y) { var v = A.fbm(x * (sx || 0.3), y * (sy || 0.3), seed, 4), k = (v - 0.5) * 2; return k > 0 ? [255, 255, 255, k * amt * 255] : [0, 0, 0, -k * amt * 255]; }); c.drawImage(L, 0, 0, w, h); };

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
})();
