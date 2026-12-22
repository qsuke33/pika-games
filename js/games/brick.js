/* ブロッククラッシュ：パドルで玉を打ち返してブロックを全部こわすとステージクリア。全10ステージ（形がステージごとに変わる） */
(function () {
  /* ---- 絵の部品（この中では Math.random を使わない） ---- */
  function hsl(h, s, l) { s /= 100; l /= 100; var a = s * Math.min(l, 1 - l), f = function (n) { var k = (n + h / 30) % 12; return 255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))); }; return [f(0), f(8), f(4)]; }
  var WHITE = [255, 255, 255];
  function lin(c, x0, y0, x1, y1, st) { var g = c.createLinearGradient(x0, y0, x1, y1); st.forEach(function (s) { g.addColorStop(s[0], s[1]); }); return g; }
  function poly(c, p) { c.beginPath(); p.forEach(function (q, i) { c[i ? 'lineTo' : 'moveTo'](q[0], q[1]); }); c.closePath(); }

  /* 1発でこわれるブロックの素材（x,y,w,h の四角ぴったり）。場所ごとに 0 焼き物 1 ステンドグラス 2 ペンキの板 3 宝石 4 大理石 */
  function material(c, m, b, x, y, w, h, r) {
    var i, g, hi = A.mix(b, WHITE, 0.55), lo = A.mul(b, 0.55);
    c.save(); E.rr(c, x, y, w, h, m === 2 ? 1.5 : 3); c.clip();
    if (m === 0) {
      c.fillStyle = lin(c, 0, y, 0, y + h, [[0, A.css(A.mix(b, WHITE, 0.24))], [0.5, A.css(b)], [1, A.css(A.mul(b, 0.72))]]); c.fillRect(x, y, w, h);
      c.strokeStyle = A.css(A.mix(b, WHITE, 0.8), 0.85); c.lineWidth = 1.1; for (i = 0; i < 3; i++) { var fx = x + w * (0.22 + i * 0.28), fy = y + h * 0.54, k; c.beginPath(); for (k = 0; k < 4; k++) { var a = k * 1.571 + 0.785; c.moveTo(fx, fy); c.quadraticCurveTo(fx + Math.cos(a - 0.6) * 5, fy + Math.sin(a - 0.6) * 5, fx + Math.cos(a) * 5.6, fy + Math.sin(a) * 5.6); c.quadraticCurveTo(fx + Math.cos(a + 0.6) * 5, fy + Math.sin(a + 0.6) * 5, fx, fy); } c.stroke(); }
      c.fillStyle = 'rgba(255,255,255,.5)'; E.rr(c, x + 2.5, y + 2, w - 5, h * 0.24, 2.4); c.fill();
    } else if (m === 1) {
      var xs = [0, 0.26 + r() * 0.1, 0.55 + r() * 0.1, 1]; for (i = 0; i < 3; i++) { var x0 = x + w * xs[i], x1 = x + w * xs[i + 1], sl = i < 2 ? 5 : 0, sp = i ? 5 : 0; c.fillStyle = lin(c, x0, y, x1, y + h, [[0, A.css(A.mix(b, WHITE, 0.62 - i * 0.12))], [0.55, A.css(A.mul(b, 1.02))], [1, A.css(A.mul(b, 0.7 + i * 0.1))]]); poly(c, [[x0 + sp, y], [x1 + sl, y], [x1 - sl, y + h], [x0 - sp, y + h]]); c.fill(); }
      c.strokeStyle = '#39424f'; c.lineWidth = 2; c.beginPath(); for (i = 1; i < 3; i++) { c.moveTo(x + w * xs[i] + 5, y); c.lineTo(x + w * xs[i] - 5, y + h); } c.stroke(); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 0.6; c.stroke();
      c.fillStyle = 'rgba(255,255,255,.5)'; poly(c, [[x + 5, y + 3], [x + 12, y + 3], [x + 7, y + h - 4], [x + 3, y + h - 4]]); c.fill();
      c.strokeStyle = '#39424f'; c.lineWidth = 3.4; c.strokeRect(x, y, w, h); c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(x + 0.8, y + h); c.lineTo(x + 0.8, y + 0.8); c.lineTo(x + w, y + 0.8); c.stroke();
    } else if (m === 2) {
      [0, 0.5].forEach(function (k) { c.fillStyle = lin(c, 0, y + h * k, 0, y + h * (k + 0.5), [[0, A.css(A.mix(b, WHITE, 0.34))], [0.18, A.css(b)], [1, A.css(A.mul(b, 0.78))]]); c.fillRect(x, y + h * k, w, h / 2); });
      for (i = 0; i < 11; i++) { var gy = y + 1.5 + r() * (h - 3), gx = x + r() * w * 0.7; c.strokeStyle = i % 3 ? A.css(lo, 0.38) : A.css(hi, 0.6); c.lineWidth = 0.7; c.beginPath(); c.moveTo(gx, gy); c.quadraticCurveTo(gx + 8, gy + (r() - 0.5) * 2, gx + 8 + r() * 14, gy); c.stroke(); }
      c.fillStyle = A.css(A.mul(b, 0.42)); c.fillRect(x, y + h / 2 - 0.7, w, 1.4); c.fillStyle = '#c79a66'; for (i = 0; i < 4; i++) { c.beginPath(); c.ellipse(x + (i % 2 ? w - 2 : 2) + (r() - 0.5) * 3, y + (i < 2 ? 1 : h - 1), 2.4 + r() * 2, 1.4, 0, 0, 6.283); c.fill(); }
      [[4, 5], [w - 4, 5], [4, h - 5], [w - 4, h - 5]].forEach(function (p) { c.fillStyle = '#4b5563'; c.beginPath(); c.arc(x + p[0], y + p[1], 1.5, 0, 6.283); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x + p[0] - 0.5, y + p[1] - 0.5, 0.55, 0, 6.283); c.fill(); });
      c.strokeStyle = A.css(A.mul(b, 0.5)); c.lineWidth = 1; c.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    } else if (m === 3) {
      var e = 6, X = x + w, Y = y + h, ix = x + e + 2, iX = X - e - 2, iy = y + e, iY = Y - e;
      [[1.0, 0.5, [[x, y], [X, y], [iX, iy], [ix, iy]]], [1.0, 0.2, [[x, y], [ix, iy], [ix, iY], [x, Y]]], [0.72, 0, [[X, y], [X, Y], [iX, iY], [iX, iy]]], [0.55, 0, [[x, Y], [ix, iY], [iX, iY], [X, Y]]]].forEach(function (f) { c.fillStyle = A.css(A.mix(A.mul(b, f[0]), WHITE, f[1])); poly(c, f[2]); c.fill(); });
      c.fillStyle = lin(c, ix, iy, iX, iY, [[0, A.css(A.mix(b, WHITE, 0.7))], [0.35, A.css(A.mix(b, WHITE, 0.1))], [0.55, A.css(A.mul(b, 0.84))], [0.78, A.css(A.mix(b, WHITE, 0.4))], [1, A.css(b)]]); c.fillRect(ix, iy, iX - ix, iY - iy);
      c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 0.8; c.strokeRect(ix, iy, iX - ix, iY - iy); c.beginPath(); [[x, y, ix, iy], [X, y, iX, iy], [x, Y, ix, iY], [X, Y, iX, iY], [x + w * 0.5, y, x + w * 0.42, iy], [x + w * 0.5, Y, x + w * 0.58, iY]].forEach(function (l) { c.moveTo(l[0], l[1]); c.lineTo(l[2], l[3]); }); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.95)'; poly(c, [[x + 9, y + 2], [x + 10.2, y + 4.8], [x + 13, y + 6], [x + 10.2, y + 7.2], [x + 9, y + 10], [x + 7.8, y + 7.2], [x + 5, y + 6], [x + 7.8, y + 4.8]]); c.fill();
    } else {
      c.fillStyle = lin(c, x, y, x + w * 0.4, y + h, [[0, A.css(A.mix(b, WHITE, 0.3))], [0.5, A.css(b)], [1, A.css(A.mul(b, 0.8))]]); c.fillRect(x, y, w, h);
      for (i = 0; i < 5; i++) { var vx = x + r() * w, vy = y - 1; c.strokeStyle = i % 2 ? A.css(lo, 0.45) : A.css(A.mix(b, WHITE, 0.75), 0.75); c.lineWidth = 0.6 + r() * 0.9; c.beginPath(); c.moveTo(vx, vy); for (var j = 0; j < 4; j++) { vx += (r() - 0.35) * 11; vy += h * 0.28; c.lineTo(vx, vy); } c.stroke(); }
      c.fillStyle = A.css(A.mix(b, WHITE, 0.7), 0.9); poly(c, [[x, y], [x + w, y], [x + w - 3, y + 2.6], [x + 3, y + 2.6], [x + 3, y + h - 3], [x, y + h]]); c.fill(); c.fillStyle = A.css(A.mul(b, 0.48), 0.9); poly(c, [[x + w, y], [x + w, y + h], [x, y + h], [x + 3, y + h - 2.6], [x + w - 3, y + h - 2.6], [x + w - 3, y + 2.6]]); c.fill();
    }
    c.restore();
  }
  function tone(h, m) { return hsl(h, m === 4 ? 78 : 88, h > 80 && h < 190 ? 46 : h > 35 && h <= 80 ? 51 : 58); }
  function rivet(c, x, y, r) { c.fillStyle = 'rgba(20,28,40,.65)'; c.beginPath(); c.arc(x + 0.4, y + 0.6, r + 0.5, 0, 6.283); c.fill(); A.ball(c, x, y, r, '#dfe6ec', 'metal'); }
  function steel(c, x, y, w, h, k) { c.fillStyle = lin(c, x, y, x + w * 0.2, y + h, [[0, A.css(A.mul([214, 224, 234], k))], [0.25, A.css(A.mul([150, 162, 176], k))], [0.45, A.css(A.mul([198, 209, 220], k))], [0.75, A.css(A.mul([112, 124, 140], k))], [1, A.css(A.mul([84, 94, 110], k))]]); E.rr(c, x, y, w, h, 2.5); c.fill(); }
  function crack(c, r, x, y, w, h, n, col) { for (var i = 0; i < n; i++) { var px = x + w * (0.2 + 0.6 * r()), py = r() < 0.5 ? y : y + h, d = py > y ? -1 : 1, p = [[px, py]]; for (var j = 0; j < 4; j++) { px += (r() - 0.5) * 15; py += d * h * 0.27; p.push([px, py]); } [[0.9, 'rgba(255,255,255,.7)', 0.8], [0, col, 1.7]].forEach(function (s) { c.strokeStyle = s[1]; c.lineWidth = s[2]; c.beginPath(); p.forEach(function (q, j) { c[j ? 'lineTo' : 'moveTo'](q[0] + s[0], q[1] + s[0]); }); c.moveTo(p[2][0] + s[0], p[2][1] + s[0]); c.lineTo(p[2][0] + (r() - 0.5) * 16, p[2][1] + d * 5); c.stroke(); }); } }
  // ブロック1個。残り1発＝素材そのもの、2発＝鉄わくとびょう、3発＝二重の鉄板。たたかれた分だけヒビ・へこみ
  function paintBrick(c, m, h0, hp, max, seed) {
    var r = A.rng(seed * 97 + h0), w = 46, h = 20, x = -23, y = -10, b = tone(h0, m);
    c.save(); c.globalAlpha = 0.28; c.fillStyle = '#142036'; E.rr(c, x + 1.5, y + 3, w, h, 3); c.fill(); c.globalAlpha = 0.14; E.rr(c, x, y + 1.5, w + 4, h + 3.5, 4); c.fill(); c.restore();
    if (hp === 1) { material(c, m, b, x, y, w, h, r); if (max > 1) { c.save(); E.rr(c, x, y, w, h, 3); c.clip(); crack(c, r, x, y, w, h, max > 2 ? 3 : 2, 'rgba(28,22,36,.85)'); c.restore(); } return; }
    steel(c, x, y, w, h, hp > 2 ? 0.72 : 1); c.strokeStyle = 'rgba(28,38,52,.8)'; c.lineWidth = 1; E.rr(c, x + 0.5, y + 0.5, w - 1, h - 1, 2.5); c.stroke();
    if (hp === 2) {
      c.fillStyle = '#2b3646'; c.fillRect(x + 5.6, y + 2.8, w - 11.2, h - 5.6); material(c, m, A.mix(b, WHITE, 0.08), x + 6.4, y + 3.5, w - 12.8, h - 7, r);
      [[3, 3.6], [w - 3, 3.6], [3, h - 3.6], [w - 3, h - 3.6]].forEach(function (p) { rivet(c, x + p[0], y + p[1], 1.7); });
      if (max > 2) { c.save(); E.rr(c, x, y, w, h, 2.5); c.clip(); crack(c, r, x, y, w, h, 2, 'rgba(24,26,38,.9)'); c.restore(); }
    } else {
      c.strokeStyle = 'rgba(235,243,250,.75)'; c.lineWidth = 1; E.rr(c, x + 2.4, y + 2.4, w - 4.8, h - 4.8, 1.5); c.stroke(); steel(c, x + 8, y + 3.6, w - 16, h - 7.2, 1.12); c.strokeStyle = 'rgba(24,34,48,.9)'; c.lineWidth = 1; c.strokeRect(x + 8, y + 3.6, w - 16, h - 7.2);
      c.fillStyle = '#1e2836'; c.fillRect(x + 12.4, y + 6, w - 24.8, h - 12); c.fillStyle = lin(c, 0, y + 6.6, 0, y + h - 6.6, [[0, A.css(A.mix(b, WHITE, 0.45))], [0.5, A.css(b)], [1, A.css(A.mul(b, 0.75))]]); c.fillRect(x + 13.2, y + 6.8, w - 26.4, h - 13.6);
      [3.2, 10, h - 3.2].forEach(function (yy) { rivet(c, x + 4.4, y + yy, 1.9); rivet(c, x + w - 4.4, y + yy, 1.9); });
    }
  }

  /* ---- 背景：2面ごとに場所が変わる（461×760 の絵。画面より20ずつ広い） ---- */
  var BW = 460, BH = 760;
  function flowers(c, r, x0, x1, y0, y1, n, cols) { for (var i = 0; i < n; i++) { var x = x0 + r() * (x1 - x0), y = y0 + (y1 - y0) * i / n, s = 2.2 + r() * 1.6; c.strokeStyle = 'rgba(50,110,50,.8)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 1, y + s * 3); c.stroke(); c.fillStyle = cols[i % cols.length]; for (var k = 0; k < 5; k++) { c.beginPath(); c.arc(x + Math.cos(k * 1.257) * s, y + Math.sin(k * 1.257) * s, s * 0.72, 0, 6.283); c.fill(); } c.fillStyle = '#ffd85a'; c.beginPath(); c.arc(x, y, s * 0.55, 0, 6.283); c.fill(); } }
  function pot(c, x, y, s, r, cols) { A.soft(c, x + 4, y, s * 0.8, s * 0.22, 0.4); c.fillStyle = lin(c, x - s / 2, 0, x + s / 2, 0, [[0, '#d98b5c'], [0.35, '#eaa677'], [1, '#a4583a']]); poly(c, [[x - s * 0.44, y - s * 0.7], [x + s * 0.44, y - s * 0.7], [x + s * 0.3, y], [x - s * 0.3, y]]); c.fill(); c.fillStyle = '#c97650'; c.fillRect(x - s * 0.5, y - s * 0.82, s, s * 0.17); A.bush(c, x, y - s * 0.72, s * 1.15, (x | 0) + 3); flowers(c, r, x - s * 0.55, x + s * 0.5, y - s * 1.35, y - s * 0.85, 9, cols); }
  function vase(c, x, y, s, col, k) { var b = A.hex(col); A.soft(c, x + 2, y, s * 0.42, s * 0.1, 0.4); c.beginPath(); if (k) { c.moveTo(x - s * 0.1, y - s); c.bezierCurveTo(x - s * 0.1, y - s * 0.6, x - s * 0.36, y - s * 0.55, x - s * 0.32, y - s * 0.24); c.quadraticCurveTo(x - s * 0.28, y, x, y); c.quadraticCurveTo(x + s * 0.28, y, x + s * 0.32, y - s * 0.24); c.bezierCurveTo(x + s * 0.36, y - s * 0.55, x + s * 0.1, y - s * 0.6, x + s * 0.1, y - s); } else { c.moveTo(x - s * 0.3, y - s * 0.8); c.quadraticCurveTo(x - s * 0.12, y - s * 0.4, x - s * 0.24, y); c.lineTo(x + s * 0.24, y); c.quadraticCurveTo(x + s * 0.12, y - s * 0.4, x + s * 0.3, y - s * 0.8); } c.closePath(); c.fillStyle = lin(c, x - s * 0.34, 0, x + s * 0.34, 0, [[0, A.css(A.mul(b, 0.8), 0.9)], [0.3, A.css(A.mix(b, WHITE, 0.65), 0.85)], [0.6, A.css(b, 0.85)], [1, A.css(A.mul(b, 0.6), 0.95)]]); c.fill(); c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.ellipse(x - s * 0.13, y - s * 0.3, s * 0.04, s * 0.15, 0.1, 0, 6.283); c.fill(); }
  function shelf(c, x, y, w, col) { c.fillStyle = 'rgba(30,20,20,.2)'; c.fillRect(x + 4, y + 8, w, 7); c.fillStyle = col || '#a8703f'; c.fillRect(x, y, w, 9); c.fillStyle = 'rgba(255,240,210,.45)'; c.fillRect(x, y, w, 2); c.fillStyle = 'rgba(50,20,0,.35)'; c.fillRect(x, y + 7.5, w, 1.5); }
  function boat(c, x, y, s, col) { c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.ellipse(x, y + s * 0.13, s * 0.6, s * 0.05, 0, 0, 6.283); c.fill(); c.fillStyle = '#fff'; poly(c, [[x - 1, y - s], [x - 1, y - s * 0.12], [x - s * 0.42, y - s * 0.12]]); c.fill(); c.fillStyle = col; poly(c, [[x + 2, y - s * 0.86], [x + 2, y - s * 0.12], [x + s * 0.34, y - s * 0.12]]); c.fill(); c.fillStyle = '#8a4f2c'; poly(c, [[x - s * 0.48, y - s * 0.06], [x + s * 0.46, y - s * 0.06], [x + s * 0.3, y + s * 0.13], [x - s * 0.34, y + s * 0.13]]); c.fill(); }
  function tower(c, x, y, w, h, roof, wall) { A.soft(c, x + w * 0.5, y, w * 0.9, 9, 0.35); c.save(); c.beginPath(); c.rect(x - w / 2, y - h, w, h); c.clip(); A.fill(c, 'brick', wall, x - w / 2, y - h, w, h); c.fillStyle = lin(c, x - w / 2, 0, x + w / 2, 0, [[0, 'rgba(255,248,225,.36)'], [0.4, 'rgba(255,255,255,0)'], [1, 'rgba(35,40,75,.42)']]); c.fillRect(x - w / 2, y - h, w, h); c.restore(); var t = y - h; for (var i = 0; i < 5; i++) { c.fillStyle = A.css(A.mul(A.hex(wall), i < 2 ? 1.05 : 0.86)); c.fillRect(x - w * 0.6 + i * w * 0.255, t - 9, w * 0.18, 10); } c.fillRect(x - w * 0.6, t - 1, w * 1.2, 7);
    if (roof) { c.fillStyle = lin(c, x - w * 0.6, 0, x + w * 0.6, 0, [[0, A.css2(roof, 1.25)], [0.45, roof], [1, A.css2(roof, 0.6)]]); poly(c, [[x, t - w * 1.25], [x + w * 0.62, t - 6], [x - w * 0.62, t - 6]]); c.fill(); c.strokeStyle = '#6b5a4a'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x, t - w * 1.25); c.lineTo(x, t - w * 1.25 - 20); c.stroke(); c.fillStyle = '#ffd24d'; poly(c, [[x, t - w * 1.25 - 20], [x + 17, t - w * 1.25 - 15], [x, t - w * 1.25 - 10]]); c.fill(); }
    [0.32, 0.62].forEach(function (k) { c.fillStyle = '#4a4a5c'; E.rr(c, x - 4, y - h * (1 - k) - 10, 8, 17, 4); c.fill(); c.fillStyle = 'rgba(255,220,150,.55)'; c.fillRect(x - 3, y - h * (1 - k) - 5, 3, 11); }); }
  function banner(c, x, y, w, h, col) { c.fillStyle = 'rgba(20,20,40,.22)'; c.fillRect(x + 4, y + 4, w, h * 0.9); c.fillStyle = lin(c, x, 0, x + w, 0, [[0, A.css2(col, 1.15)], [0.3, A.css2(col, 0.88)], [0.55, A.css2(col, 1.1)], [1, A.css2(col, 0.76)]]); poly(c, [[x, y], [x + w, y], [x + w, y + h], [x + w / 2, y + h - w * 0.45], [x, y + h]]); c.fill(); c.strokeStyle = '#f2cf6a'; c.lineWidth = 2; c.stroke(); c.fillStyle = 'rgba(255,240,200,.6)'; [0.28, 0.44].forEach(function (k) { poly(c, [[x, y + h * k], [x + w / 2, y + h * k + w * 0.3], [x + w, y + h * k], [x + w, y + h * k + 6], [x + w / 2, y + h * k + w * 0.3 + 6], [x, y + h * k + 6]]); c.fill(); }); c.fillStyle = '#7a5a36'; c.fillRect(x - 5, y - 4, w + 10, 5); }
  var SCENE = [
    // 1・2面：日のあたる庭（2面は桜の庭）
    function (c, v) {
      var r = A.rng(11 + v), i; A.sky(c, BW, 430, '#7cc4ee', '#e4f5fc', [370, 150, 24]); [[80, 160, 34], [250, 300, 26], [400, 260, 30], [140, 235, 22]].forEach(function (p) { A.cloud(c, p[0], p[1], p[2], 0.85); });
      A.ridge(c, BW, 470, 370, 34, '#a9cfc2', 3, 150); A.ridge(c, BW, 480, 405, 26, '#8fc08c', 8, 90); for (i = 0; i < 26; i++) A.tree(c, (i % 13) * 38 + (i > 12 ? 18 : 0), 436 + (i > 12 ? 22 : 0) + r() * 6, 46 + r() * 20, 'round', 20 + i, v ? (i % 4 ? [214, 138, 168] : [128, 172, 96]) : i % 3 ? [84, 148, 76] : [112, 162, 70]);
      A.fill(c, 'grass', '#7dbb58', 0, 456, BW, 304); A.mottle(c, 0, 456, BW, 304, 5, 0.22, 90);
      for (i = 0; i < 16; i++) { var x = i * 31 - 4; c.fillStyle = 'rgba(40,70,60,.2)'; c.fillRect(x + 4, 452, 20, 40); c.fillStyle = lin(c, x, 0, x + 20, 0, [[0, '#ffffff'], [1, '#dfe6e6']]); poly(c, [[x, 440], [x + 10, 428], [x + 20, 440], [x + 20, 486], [x, 486]]); c.fill(); } c.fillStyle = '#eef3f2'; c.fillRect(0, 446, BW, 6); c.fillRect(0, 470, BW, 6); c.fillStyle = 'rgba(60,80,90,.2)'; c.fillRect(0, 452, BW, 1.5); c.fillRect(0, 476, BW, 1.5);
      c.save(); poly(c, [[195, 488], [265, 488], [330, 760], [130, 760]]); c.clip(); A.fill(c, 'cobble', '#e2d3b4', 120, 488, 220, 272); c.restore();
      var cols = v ? ['#fff', '#ffb3cf', '#c9a2f5'] : ['#ff8b8b', '#fff3b8', '#ffffff', '#ffb35c']; flowers(c, r, 6, 150, 490, 612, 54, cols); flowers(c, r, 300, 456, 490, 612, 54, cols); A.bush(c, 44, 600, 60, 4); A.bush(c, 420, 598, 64, 6);
    },
    // 3・4面：ガラス工房（4面は夕日）
    function (c, v) {
      var r = A.rng(31 + v), i, k; A.fill(c, 'plaster', v ? '#ead0b2' : '#ece2cd', 0, 0, BW, 590); A.mottle(c, 0, 0, BW, 590, 7, 0.14, 120);
      [36, 264].forEach(function (p, n) { var x = p, y = 128, w = 160, h = 268; c.fillStyle = 'rgba(60,40,30,.25)'; c.fillRect(x + 5, y + 7, w, h); c.fillStyle = '#a5774c'; c.fillRect(x - 8, y - 8, w + 16, h + 16); c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(x, y); A.sky(c, w, h, v ? '#f4a36a' : '#8ecdf0', v ? '#ffe7ba' : '#eaf7fc', v ? [n ? 50 : 118, 150, 17] : null, '#ffe9a8'); A.cloud(c, 60 + n * 40, 60, 24, 0.8); A.ridge(c, w, h, 210, 22, v ? '#c99a86' : '#9cc7a4', 4 + n, 70); for (var q = 0; q < 7; q++) A.tree(c, q * 27, 254 + (q % 2) * 10, 44 + r() * 26, q % 3 === 1 ? 'pine' : 'round', 5 + n + q, v ? [176, 132, 76] : [92, 154, 80]); c.restore(); c.fillStyle = '#b98a5c'; c.fillRect(x + w / 2 - 4, y, 8, h); [0.33, 0.66].forEach(function (q) { c.fillRect(x, y + h * q - 3, w, 6); }); c.fillStyle = 'rgba(255,240,210,.5)'; c.fillRect(x - 8, y - 8, w + 16, 2); shelf(c, x - 14, y + h + 6, w + 28); });
      for (i = 0; i < 9; i++) vase(c, 40 + i * 47 + (i > 3 ? 8 : 0), 402, 30 + r() * 16, ['#5ab7d6', '#e88a9a', '#8fc96a', '#f2b34c', '#a78be0'][i % 5], i % 2);
      c.fillStyle = 'rgba(60,40,30,.2)'; c.fillRect(0, 516, BW, 20); [[16, 100], [350, 100]].forEach(function (p) { c.fillStyle = '#7f5330'; c.fillRect(p[0] + 6, 500, 9, 100); c.fillRect(p[0] + p[1] - 14, 500, 9, 100); }); shelf(c, 6, 490, 122, '#b57f4c'); shelf(c, 336, 490, 122, '#b57f4c'); [[28, '#e88a9a', 1, 58], [66, '#f2b34c', 0, 44], [104, '#5ab7d6', 1, 50], [358, '#8fc96a', 0, 46], [396, '#a78be0', 1, 62], [434, '#5ab7d6', 0, 40]].forEach(function (p) { vase(c, p[0], 490, p[3], p[1], p[2]); });
      // 炉
      A.soft(c, 236, 592, 96, 16, 0.4); c.save(); c.beginPath(); c.moveTo(166, 590); c.lineTo(166, 500); c.quadraticCurveTo(230, 412, 294, 500); c.lineTo(294, 590); c.closePath(); c.clip(); A.fill(c, 'brick', '#cf9679', 160, 430, 140, 162); c.fillStyle = lin(c, 166, 0, 294, 0, [[0, 'rgba(255,240,210,.35)'], [0.5, 'rgba(255,255,255,0)'], [1, 'rgba(60,30,40,.35)']]); c.fillRect(160, 430, 140, 162); c.restore(); c.fillStyle = '#6e3a2c'; E.rr(c, 200, 506, 60, 52, 24); c.fill(); A.glow(c, 230, 536, 46, '#ffb347', 0.95); c.fillStyle = '#ffe9a6'; c.beginPath(); c.ellipse(230, 544, 19, 9, 0, 0, 6.283); c.fill();
      c.save(); c.translate(0, 590); A.wood(c, BW, 170, '#c49a6c', 22, false, 5); c.restore(); c.save(); c.globalAlpha = 0.28; c.fillStyle = v ? '#ffcf8a' : '#fffbe6'; [0, 1].forEach(function (n) { poly(c, [[40 + n * 230, 590], [170 + n * 230, 590], [230 + n * 230, 760], [70 + n * 230, 760]]); c.fill(); }); c.restore();
    },
    // 5・6面：海のテラス（6面は夕焼け）
    function (c, v) {
      var r = A.rng(51 + v), i; A.sky(c, BW, 350, v ? '#7fa9e0' : '#63b9ec', v ? '#ffd9b0' : '#dff4fb', v ? [230, 318, 26] : [90, 170, 22], v ? '#ffdf9a' : '#fff3c0'); [[330, 190, 36], [190, 260, 28], [60, 300, 24], [420, 310, 26]].forEach(function (p) { A.cloud(c, p[0], p[1], p[2], 0.85); });
      A.ridge(c, BW, 352, 340, 26, v ? '#b39ab8' : '#9dc3cf', 13, 120); A.fill(c, 'water', v ? '#6fa3c4' : '#4fb3d4', 0, 346, BW, 180); c.fillStyle = lin(c, 0, 346, 0, 526, [[0, v ? 'rgba(255,214,160,.75)' : 'rgba(225,246,252,.7)'], [0.6, 'rgba(255,255,255,.08)'], [1, 'rgba(10,80,120,.12)']]); c.fillRect(0, 346, BW, 180);
      for (i = 0; i < 34; i++) { var y = 356 + i * 4.6; c.fillStyle = v ? 'rgba(255,238,200,.75)' : 'rgba(255,255,255,.6)'; c.fillRect((v ? 230 : r() * BW) + (r() - 0.5) * (v ? 60 + i * 3 : 1), y, 6 + r() * 18, 1.4); }
      boat(c, 92, 400, 50, '#f58b6c'); boat(c, 352, 376, 32, '#6fb6e8'); boat(c, 400, 446, 66, v ? '#ffd166' : '#f7c948');
      A.fill(c, 'plaster', '#f2ede2', 0, 556, BW, 24); for (i = 0; i < 16; i++) { var x = 14 + i * 29; c.fillStyle = lin(c, x - 8, 0, x + 8, 0, [[0, '#fffdf8'], [0.5, '#f0ebe0'], [1, '#c9c3bb']]); c.beginPath(); c.moveTo(x - 4, 502); c.bezierCurveTo(x - 4, 520, x - 10, 526, x - 9, 538); c.quadraticCurveTo(x - 8, 550, x - 4, 558); c.lineTo(x + 4, 558); c.quadraticCurveTo(x + 8, 550, x + 9, 538); c.bezierCurveTo(x + 10, 526, x + 4, 520, x + 4, 502); c.closePath(); c.fill(); }
      c.fillStyle = '#fffdf7'; c.fillRect(0, 490, BW, 13); c.fillStyle = 'rgba(90,90,110,.28)'; c.fillRect(0, 502, BW, 2.5); c.fillStyle = '#f6f2e8'; c.fillRect(0, 556, BW, 10); c.fillStyle = 'rgba(90,90,110,.22)'; c.fillRect(0, 565, BW, 3);
      A.fill(c, 'concrete', '#dfa27c', 0, 578, BW, 182); c.strokeStyle = 'rgba(255,240,220,.75)'; c.lineWidth = 2; c.beginPath(); for (i = 0; i < 5; i++) { var yy = 578 + i * i * 7 + i * 10; c.moveTo(0, yy); c.lineTo(BW, yy); } for (i = -6; i < 18; i++) { c.moveTo(230 + (i - 6) * 34, 578); c.lineTo(230 + (i - 6) * 66, 760); } c.stroke();
      pot(c, 38, 606, 40, r, ['#ff7f9f', '#ffd1dc', '#fff']); pot(c, 424, 606, 42, r, ['#ffb35c', '#fff0b3', '#ff8f70']); c.fillStyle = 'rgba(80,40,50,.16)'; c.fillRect(0, 578, BW, 8);
    },
    // 7・8面：石切り場（8面は水晶のほら穴）
    function (c, v) {
      var r = A.rng(71 + v), i, k;
      if (!v) {
        A.sky(c, BW, 400, '#86c6ec', '#f6eedc', [110, 160, 22]); A.cloud(c, 300, 180, 34, 0.85); A.cloud(c, 200, 270, 24, 0.8);
        A.ridge(c, BW, 420, 330, 26, '#d8c0a0', 5, 110); [[350, '#e3c9a0', 60, 0], [430, '#d9b98c', 130, 1], [505, '#cfae80', 90, 2]].forEach(function (p) { c.save(); c.beginPath(); c.moveTo(0, p[0]); var x = 0, y = p[0]; while (x < BW) { x += 40 + r() * p[2]; c.lineTo(Math.min(x, BW), y); y = p[0] + (r() - 0.5) * 40; c.lineTo(Math.min(x, BW), y); } c.lineTo(BW, 640); c.lineTo(0, 640); c.closePath(); c.fillStyle = 'rgba(80,60,60,.22)'; c.fill(); c.translate(0, 7); c.clip(); A.fill(c, 'rock', p[1], 0, p[0] - 40, BW, 260); for (i = 0; i < 9; i++) { var by = p[0] - 20 + i * 24, bx = -r() * 50; while (bx < BW) { var bw = 34 + r() * 46; c.fillStyle = r() < 0.5 ? 'rgba(255,246,222,' + r() * 0.3 + ')' : 'rgba(110,70,50,' + r() * 0.2 + ')'; c.fillRect(bx, by, bw, 24); c.fillStyle = 'rgba(255,250,232,.5)'; c.fillRect(bx, by, bw - 2, 2); c.fillStyle = 'rgba(90,58,46,.34)'; c.fillRect(bx, by + 22, bw, 2); c.fillRect(bx + bw - 1.6, by, 1.6, 24); bx += bw; } } c.restore(); });
        // 木のクレーン
        c.strokeStyle = '#8f6036'; c.lineWidth = 8; c.beginPath(); c.moveTo(52, 520); c.lineTo(78, 370); c.lineTo(104, 520); c.moveTo(62, 462); c.lineTo(94, 462); c.stroke(); c.lineWidth = 7; c.strokeStyle = '#a87443'; c.beginPath(); c.moveTo(34, 404); c.lineTo(180, 362); c.stroke(); c.strokeStyle = '#6a5a48'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(172, 364); c.lineTo(172, 424); c.stroke(); A.block(c, 152, 424, 40, 26, 2, '#e9dcc2', 'matte');
        A.fill(c, 'dirt', '#d6b98f', 0, 556, BW, 204); A.mottle(c, 0, 556, BW, 204, 9, 0.2, 80);
        c.strokeStyle = '#8a6a48'; c.lineWidth = 5; for (i = 0; i < 24; i++) { c.beginPath(); c.moveTo(i * 20, 590); c.lineTo(i * 20 - 6, 604); c.stroke(); } c.strokeStyle = '#8c97a3'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(0, 592); c.lineTo(BW, 592); c.moveTo(0, 602); c.lineTo(BW, 602); c.stroke();
        A.soft(c, 386, 602, 48, 9, 0.4); for (i = 0; i < 9; i++) { k = 352 + i * 8; A.rock(c, k, 556 - (i % 3) * 5, 10, i + 3, [[120, 190, 230], [240, 170, 200], [250, 214, 120]][i % 3]); } c.fillStyle = lin(c, 340, 0, 432, 0, [[0, '#9aa5b0'], [0.4, '#c5ced6'], [1, '#66717d']]); poly(c, [[338, 556], [434, 556], [422, 592], [350, 592]]); c.fill(); [364, 408].forEach(function (x) { A.ball(c, x, 596, 9, '#6d7884', 'metal'); });
        A.rock(c, 40, 590, 34, 3, [206, 184, 150]); A.rock(c, 262, 566, 20, 8, [214, 192, 158]); A.rock(c, 90, 604, 18, 9, [196, 172, 140]);
      } else {
        A.fill(c, 'rock', '#9a90b8', 0, 0, BW, BH); A.mottle(c, 0, 0, BW, BH, 3, 0.4, 130); c.save(); c.beginPath(); c.moveTo(60, 560); c.bezierCurveTo(20, 330, 110, 130, 240, 140); c.bezierCurveTo(380, 150, 440, 360, 392, 560); c.closePath(); c.fillStyle = 'rgba(70,56,104,.35)'; c.save(); c.translate(-6, -8); c.fill(); c.restore(); c.clip(); A.sky(c, BW, 560, '#8fd0ee', '#eafaf6', [240, 300, 30], '#fffbe0'); A.cloud(c, 130, 250, 30, 0.8); A.cloud(c, 330, 330, 34, 0.85); A.ridge(c, BW, 560, 450, 40, '#a9cbd0', 6, 120); for (i = 0; i < 22; i++) A.tree(c, 40 + i * 19, 496 + r() * 10, 30 + r() * 26, i % 3 ? 'pine' : 'round', 40 + i, [92, 156, 108]); c.save(); c.beginPath(); c.moveTo(40, 505); c.lineTo(40, 300); [[96, 292], [128, 300], [176, 296], [196, 330], [214, 372], [222, 440], [236, 505]].forEach(function (q) { c.lineTo(q[0], q[1]); }); c.moveTo(262, 505); [[276, 452], [292, 404], [318, 372], [352, 366], [372, 350], [420, 344], [420, 505]].forEach(function (q) { c.lineTo(q[0], q[1]); }); c.clip(); A.fill(c, 'rock', '#c3b6b4', 40, 280, 380, 226); c.fillStyle = 'rgba(190,225,235,.3)'; c.fillRect(40, 280, 380, 226); c.restore(); [[60, 300], [98, 294], [186, 318], [206, 356], [290, 408], [312, 380], [378, 352], [404, 348]].forEach(function (q, n) { A.bush(c, q[0], q[1] + 6, 32, n + 4, [104, 170, 98]); });
        [[150, 300, 24], [344, 366, 18]].forEach(function (p) { var h = 503 - p[1]; c.fillStyle = lin(c, 0, p[1], 0, 503, [[0, '#f2fcff'], [1, '#a9dcf0']]); poly(c, [[p[0] - p[2] / 2, p[1]], [p[0] + p[2] / 2, p[1]], [p[0] + p[2] * 0.75, 503], [p[0] - p[2] * 0.75, 503]]); c.fill(); for (var n = 0; n < 18; n++) { c.fillStyle = n % 2 ? 'rgba(255,255,255,.85)' : 'rgba(110,180,215,.55)'; c.fillRect(p[0] - p[2] / 2 + r() * p[2], p[1] + r() * h * 0.75, 1.5, 14 + r() * h * 0.2); } A.glow(c, p[0], 500, 34, '#ffffff', 0.9); }); A.fill(c, 'water', '#6cc0dc', 0, 500, BW, 62); c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(0, 500, BW, 5); c.restore();
        A.fill(c, 'rock', '#b0a4c6', 0, 556, BW, 204); A.mottle(c, 0, 556, BW, 204, 5, 0.25, 90); c.fillStyle = 'rgba(255,250,225,.3)'; c.beginPath(); c.ellipse(230, 570, 170, 16, 0, 0, 6.283); c.fill();
        var gem = function (x, y, a, l, w, col) { var b = A.hex(col); c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = A.css(A.mix(b, WHITE, 0.45)); poly(c, [[-w, 0], [-w, -l], [0, -l - w * 1.4], [-w * 0.15, 0]]); c.fill(); c.fillStyle = A.css(b); poly(c, [[-w * 0.15, 0], [0, -l - w * 1.4], [w * 0.5, -l], [w * 0.5, 0]]); c.fill(); c.fillStyle = A.css(A.mul(b, 0.7)); poly(c, [[w * 0.5, 0], [w * 0.5, -l], [0, -l - w * 1.4], [w, -l], [w, 0]]); c.fill(); c.fillStyle = 'rgba(255,255,255,.6)'; c.fillRect(-w * 0.75, -l * 0.9, w * 0.16, l * 0.6); c.restore(); };
        [[30, 0], [428, 1]].forEach(function (p) { A.glow(c, p[0], 540, 110, p[1] ? '#8fe0f0' : '#e6b0f5', 0.5); [-0.55, 0.5, -0.25, 0.2, 0].forEach(function (a, n) { gem(p[0] + a * 34, 604, a, 40 + n * 15 + r() * 12, 9 + n * 1.6, p[1] ? '#74c3dc' : '#c08be0'); }); }); [[70, 330, 2.6], [404, 300, -2.7], [48, 210, 2.2], [424, 190, -2.2]].forEach(function (p, n) { gem(p[0], p[1], p[2], 26, 7, n % 2 ? '#8fd0e6' : '#d3a4ea'); gem(p[0] + 8, p[1] + 6, p[2] + 0.5, 18, 5, n % 2 ? '#8fd0e6' : '#d3a4ea'); }); A.rock(c, 150, 598, 20, 3, [176, 164, 198]); A.rock(c, 320, 604, 16, 5, [170, 158, 192]);
      }
    },
    // 9・10面：お城の中庭（10面は夕日の祝祭）
    function (c, v) {
      var r = A.rng(91 + v), i, wall = v ? '#dcc0a4' : '#d3cfc4', roof = v ? '#c25a4a' : '#5f86c4', f = v ? '#c0473f' : '#4a74bf'; A.sky(c, BW, 470, v ? '#7e9fdc' : '#74bfee', v ? '#ffdcaa' : '#e6f5fc', v ? [230, 300, 26] : [380, 160, 22], v ? '#ffe2a0' : '#fff3c0'); [[110, 190, 30], [300, 240, 36], [190, 320, 24]].forEach(function (p) { A.cloud(c, p[0], p[1], p[2], 0.85); }); A.ridge(c, BW, 480, 420, 30, v ? '#c7a6ac' : '#a5c8bd', 4, 100);
      tower(c, 156, 560, 44, 230, roof, wall); tower(c, 304, 560, 44, 230, roof, wall); tower(c, 230, 560, 70, 262, roof, wall);
      A.fill(c, 'brick', wall, 0, 430, BW, 130); c.fillStyle = lin(c, 0, 430, 0, 560, [[0, 'rgba(255,250,230,.25)'], [1, 'rgba(50,45,80,.2)']]); c.fillRect(0, 430, BW, 130); for (i = 0; i < 14; i++) { A.fill(c, 'brick', wall, i * 36 - 8, 414, 22, 17); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(i * 36 - 8, 414, 22, 2); }
      tower(c, 34, 580, 78, 280, roof, wall); tower(c, 426, 580, 78, 280, roof, wall);
      c.fillStyle = A.css2(wall, 0.72); c.beginPath(); c.arc(230, 502, 40, Math.PI, 0); c.lineTo(270, 562); c.lineTo(190, 562); c.closePath(); c.fill(); c.save(); c.beginPath(); c.arc(230, 502, 33, Math.PI, 0); c.lineTo(263, 562); c.lineTo(197, 562); c.closePath(); c.clip(); A.fill(c, 'wood', '#96633a', 190, 460, 80, 104); c.fillStyle = 'rgba(50,25,10,.5)'; for (i = 0; i < 6; i++) c.fillRect(197 + i * 13, 460, 1.5, 104); c.fillStyle = '#59616c'; c.fillRect(190, 500, 80, 4); c.fillRect(190, 536, 80, 4); c.restore();
      [104, 330].forEach(function (x) { banner(c, x, 446, 26, 74, f); }); banner(c, 20, 380, 28, 84, f); banner(c, 412, 380, 28, 84, f);
      A.fill(c, 'cobble', v ? '#dcc6a8' : '#cfcabb', 0, 560, BW, 200); c.fillStyle = 'rgba(50,45,80,.2)'; c.fillRect(0, 560, BW, 7); c.fillStyle = v ? 'rgba(200,70,70,.75)' : 'rgba(80,120,190,.7)'; poly(c, [[200, 562], [260, 562], [300, 760], [160, 760]]); c.fill(); c.strokeStyle = '#f2d58a'; c.lineWidth = 3; c.beginPath(); c.moveTo(203, 562); c.lineTo(166, 760); c.moveTo(257, 562); c.lineTo(294, 760); c.stroke();
      pot(c, 148, 590, 28, r, ['#fff', '#ffd166', '#ff9fb0']); pot(c, 314, 590, 28, r, ['#fff', '#ffd166', '#ff9fb0']);
      if (v) for (i = 0; i < 2; i++) { c.strokeStyle = 'rgba(110,80,70,.7)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(0, 350 + i * 34); c.quadraticCurveTo(230, 420 + i * 30, BW, 350 + i * 34); c.stroke(); for (var j = 1; j < 14; j++) { var q = j / 14, fx = q * BW, fy = 350 + i * 34 + 2 * q * (1 - q) * (70 - i * 4); c.fillStyle = ['#eba79c', '#f3dca0', '#a9cbe0', '#b3d8b2'][j % 4]; poly(c, [[fx - 8, fy], [fx + 8, fy], [fx, fy + 15]]); c.fill(); } }
    }
  ];
  // 背景はブロックや玉より一歩ひいて見えるよう、白いかすみをかける
  function backdrop(k) { return A.layer(BW, BH, function (c) { c.save(); SCENE[(k - 1) >> 1](c, (k - 1) % 2); c.restore(); c.fillStyle = lin(c, 0, 100, 0, 640, [[0, 'rgba(238,246,250,.34)'], [0.5, 'rgba(238,246,250,.24)'], [0.85, 'rgba(238,246,250,.14)'], [1, 'rgba(238,246,250,.05)']]); c.fillRect(0, 0, BW, BH); }, 2); }

  // バー：木の胴に真ちゅうの口金、色のほうろう線（緑＝ふつう、青＝ロング、赤＝レーザー）
  function barBody(col) { return A.spr('brick_bar' + col, 100, 20, function (c) { c.fillStyle = lin(c, 0, -7, 0, 7, [[0, '#e7b980'], [0.3, '#c98a4c'], [1, '#7d4a24']]); c.fillRect(-50, -7, 100, 14); var r = A.rng(5); for (var i = 0; i < 16; i++) { c.fillStyle = i % 2 ? 'rgba(70,30,5,.3)' : 'rgba(255,230,180,.35)'; c.fillRect(-50 + r() * 70, -6 + r() * 12, 14 + r() * 30, 0.7); } c.fillStyle = 'rgba(40,20,10,.6)'; c.fillRect(-50, -3.6, 100, 7.2); c.fillStyle = lin(c, 0, -3, 0, 3, [[0, A.css(A.mix(A.hex(col), WHITE, 0.55))], [0.4, col], [1, A.css2(col, 0.7)]]); c.fillRect(-50, -2.8, 100, 5.6); c.fillStyle = 'rgba(50,25,10,.75)'; c.fillRect(-50, 6.2, 100, 0.9); c.fillStyle = 'rgba(255,245,220,.8)'; c.fillRect(-50, -7, 100, 1); }, 3); }
  function barCap() { return A.spr('brick_cap', 20, 20, function (c) { c.beginPath(); c.moveTo(7, -7); c.lineTo(0, -7); c.arc(0, 0, 7, -1.571, 1.571, true); c.lineTo(7, 7); c.closePath(); c.fillStyle = lin(c, 0, -7, 0, 7, [[0, '#fff0b8'], [0.22, '#e0b04a'], [0.42, '#ffe79a'], [0.7, '#b57d22'], [1, '#7a4e12']]); c.fill(); c.strokeStyle = '#6a430f'; c.lineWidth = 0.9; c.stroke(); c.fillStyle = 'rgba(90,55,10,.7)'; c.fillRect(4.6, -7, 1, 14); A.ball(c, -0.4, 0, 2, '#fff1c4', 'metal'); }, 3); }
  var PCOL = { triple: '#ffd43b', heart: '#ff5d7a', wide: '#2f8fe8', fire: '#f2711c', slow: '#8a5cf0', laser: '#e8384a' };
  function pill(type) { // 落ちてくるカプセル（34×20）：両はしに金属の口金、まん中のガラスにマーク
    return A.spr('brick_it_' + type, 44, 30, function (c) {
      var col = PCOL[type]; c.fillStyle = 'rgba(16,26,46,.3)'; E.rr(c, -16, -7, 35, 20, 10); c.fill(); A.block(c, -17, -10, 34, 20, 10, col, 'gloss');
      c.save(); E.rr(c, -17, -10, 34, 20, 10); c.clip(); [-17, 11.5].forEach(function (x) { c.fillStyle = lin(c, 0, -10, 0, 10, [[0, '#ffffff'], [0.3, '#b9c4d0'], [0.5, '#f4f8fb'], [1, '#6d7988']]); c.fillRect(x, -10, 5.5, 20); }); c.restore(); c.strokeStyle = 'rgba(20,28,48,.75)'; c.lineWidth = 1.2; E.rr(c, -17, -10, 34, 20, 10); c.stroke();
      function mark() { c.beginPath(); if (type === 'wide') { c.moveTo(-9, 0); c.lineTo(9, 0); c.moveTo(-5, -4); c.lineTo(-9, 0); c.lineTo(-5, 4); c.moveTo(5, -4); c.lineTo(9, 0); c.lineTo(5, 4); } else if (type === 'slow') { c.arc(0, 0, 6.6, 0, 6.283); c.moveTo(0, 0); c.lineTo(0, -4.4); c.moveTo(0, 0); c.lineTo(3.4, 1.5); } else if (type === 'laser') { c.moveTo(-4.5, 6); c.lineTo(-4.5, -6); c.moveTo(4.5, 6); c.lineTo(4.5, -6); } }
      c.lineCap = c.lineJoin = 'round';
      if (type === 'fire') { [['#7a2300', 1.16], ['#fff2b0', 1], ['#ffb02e', 0.55]].forEach(function (f, i) { c.save(); c.translate(0, i === 2 ? 2.6 : 0); c.scale(f[1], f[1]); c.fillStyle = f[0]; c.beginPath(); c.moveTo(0.5, -8.4); c.quadraticCurveTo(7.5, -1, 5.4, 4); c.quadraticCurveTo(3, 8, 0, 8); c.quadraticCurveTo(-3, 8, -5.4, 4); c.quadraticCurveTo(-6.6, 0, -3.4, -3); c.quadraticCurveTo(-1, -5, 0.5, -8.4); c.fill(); c.restore(); }); return; }
      c.strokeStyle = 'rgba(20,20,60,.55)'; c.lineWidth = 4.6; mark(); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 2.4; mark(); c.stroke();
    }, 3);
  }

E.run({
  id: 'brick', emoji: '🧱', STAGES: 10,
  name: { ja: 'ブロッククラッシュ', en: 'Brick Crush' },
  howto: { ja: 'バーの下の操作エリアを指で左右になぞってバーを動かします（マウスでもOK）。<br>ブロックを全部こわすとステージクリア！ 落ちてくるアイテムを取ると、玉が3倍・バーが長く・貫通ファイアなどパワーアップ。<br>玉を全部落とすとライフが減ります。全10ステージ！', en: 'Slide your finger left and right in the control strip below the bar (a mouse works too).<br>Break every brick to clear the stage! Catch falling items to power up: triple balls, a longer bar, fireballs and more.<br>Lose all balls and you lose a life. 10 stages in all!' },
  tapStart: true,
  look: { hud: 'light' },
  // ステージの形（8列）。. = なし、1〜3 = かたさ
  MAPS: [
    ['11111111', '11111111', '11111111', '11111111'],
    ['11111111', '12111121', '11111111', '12111121', '11111111'],
    ['...11...', '..1111..', '.111111.', '11122111', '11111111'],
    ['...22...', '..2112..', '.211112.', '21111112', '.211112.', '..2112..', '...22...'],
    ['22222222', '........', '11111111', '11111111', '........', '22222222'],
    ['.11..11.', '11111111', '11122111', '11111111', '.111111.', '..1111..', '...11...'],
    ['22....22', '21....12', '21.11.12', '21.11.12', '21....12', '22222222'],
    ['.111111.', '11211211', '11111111', '12111121', '11222211', '.111111.'],
    ['22222222', '21111112', '21133112', '21133112', '21111112', '22222222'],
    ['33222233', '32111123', '21111112', '11133111', '21111112', '32111123', '33222233', '11111111']
  ],
  init: function (E) { this.lives = 3; this.px = E.W / 2; this.pw = 92; },
  PY: 560,            // バーの高さ（指で隠れないよう高めに置き、下は操作エリア）
  // アイテム：出始めるステージと出やすさ
  ITEMS: {
    triple: { from: 1, w: 3, ja: '玉が3倍！', en: 'TRIPLE!', note: { ja: '星：玉が3倍に増える', en: 'Star: triple your balls' } },
    wide: { from: 2, w: 2, ja: 'ロングバー！', en: 'LONG BAR!', note: { ja: 'ロングバー：バーが長くなる', en: 'Long bar: a wider paddle' } },
    fire: { from: 3, w: 1.6, ja: '貫通ファイア！', en: 'FIREBALL!', note: { ja: 'ファイア：ブロックを貫通して一撃', en: 'Fire: smash straight through bricks' } },
    slow: { from: 4, w: 1.4, ja: 'スロー！', en: 'SLOW!', note: { ja: 'スロー：玉がゆっくりに', en: 'Slow: balls slow down' } },
    heart: { from: 5, w: 0.6, ja: 'ライフ +1', en: 'LIFE +1', note: { ja: 'ハート：ライフ+1（満タンなら得点）', en: 'Heart: +1 life (points if full)' } },
    laser: { from: 6, w: 1.5, ja: 'レーザー！', en: 'LASER!', note: { ja: 'レーザー：バーからビームを自動発射', en: 'Laser: the bar fires beams' } }
  },
  newItems: function (E) {
    var self = this, out = [];
    Object.keys(this.ITEMS).forEach(function (k) { var d = self.ITEMS[k]; if (d.from === E.stage) out.push({ text: E.T(d.note), icon: function (c, x, y) { self.drawItem(c, E, k, x, y, 0.85); } }); });
    return out;
  },
  setupStage: function (E) {
    var k = E.stage, map = this.MAPS[k - 1], bw = (E.W - 20) / 8;
    this.bricks = []; this.items = []; this.shots = []; this.combo = 0; this.lostHere = 0;
    for (var r = 0; r < map.length; r++) for (var c = 0; c < 8; c++) {
      var hp = Number(map[r][c]) || 0; if (!hp) continue;
      this.bricks.push({ x: 10 + c * bw, y: E.HUD_H + 30 + r * 24, w: bw - 4, h: 20, hp: hp, max: hp, h0: (r * 30 + k * 37) % 360, hit: 0 });
    }
    this.total = this.bricks.length; this.squash = 0;
    this.serve(E);
  },
  clearPowers: function () { this.wideT = 0; this.fireT = 0; this.slowT = 0; this.laserT = 0; this.laserCd = 0; this.shots = []; },
  goalText: function (E) { return E.T({ ja: 'ブロックを全部こわそう！', en: 'Break all the bricks!' }); },
  progress: function (E) { var left = this.bricks.length; return { v: 1 - left / this.total, text: E.T({ ja: 'あと ' + left + '個', en: left + ' left' }) }; },
  hudRight: function (c, E, x, y) { E.drawHearts(c, x, y, this.lives, 3); },
  serve: function (E) { this.clearPowers(); this.balls = [{ x: this.px, y: this.PY - 12, vx: 0, vy: 0, stuck: true }]; this.speed = 370 + E.stage * 20; },
  launch: function (E) { var s = this; s.balls.forEach(function (b) { if (b.stuck) { b.stuck = false; var a = -Math.PI / 2 + (Math.random() - 0.5) * 0.6; b.vx = Math.cos(a) * s.speed; b.vy = Math.sin(a) * s.speed; E.sfx(500, 0.08, 'square', 0.05, 1.5); } }); },
  onDown: function (x, y, E) { this.px = x; this.launch(E); },
  onMove: function (x) { if (this.balls) this.px = x; },
  onKey: function (k, E) { if (k === ' ' || k === 'ArrowUp') this.launch(E); },
  pickItem: function (E) {
    var self = this, list = [], sum = 0;
    Object.keys(this.ITEMS).forEach(function (k) { var d = self.ITEMS[k]; if (d.from <= E.stage) { list.push(k); sum += d.w; } });
    var r = Math.random() * sum;
    for (var i = 0; i < list.length; i++) { r -= this.ITEMS[list[i]].w; if (r <= 0) return list[i]; }
    return list[0];
  },
  // ブロックを1回たたく（こわれたら演出・得点・アイテム）
  hitBrick: function (E, j, power) {
    var s = this, r = s.bricks[j];
    r.hp -= power; r.hit = 1; s.combo++;
    if (r.hp > 0) { E.burst(r.x + r.w / 2, r.y + r.h / 2, '#fff', 8, 160, 3); E.sfx(520, 0.05, 'square', 0.04); return; }
    s.bricks.splice(j, 1); var cx = r.x + r.w / 2, cy = r.y + r.h / 2, col = E.hsl(r.h0, 90, 62);
    E.burst(cx, cy, col, 22, 300, 4.5); E.ring(cx, cy, col, 40); E.shake(4); E.pop(s.combo);
    if (s.fireT > 0) E.burst(cx, cy, '#ff9f43', 12, 220, 4);
    var pts = 10 * s.combo * r.max; E.addScore(pts); if (s.combo > 2) E.text(cx, cy, '+' + pts, '#fff', 14 + Math.min(16, s.combo));
    if (s.combo === 10 || s.combo === 20 || s.combo === 30) { E.text(E.W / 2, E.H / 2 - 60, s.combo + ' COMBO!', '#ffe066', 40); E.flash('#fff6c0', 0.2); }
    if (Math.random() < 0.2) s.items.push({ x: cx, y: cy, type: s.pickItem(E) });
  },
  getItem: function (E, it) {
    var s = this, py = s.PY, d = s.ITEMS[it.type], col = '#ffe066';
    if (it.type === 'triple') {
      var add = [];
      s.balls.forEach(function (b) { if (b.stuck) return; var sp = Math.hypot(b.vx, b.vy), a0 = Math.atan2(b.vy, b.vx);
        [-0.5, 0.5].forEach(function (dd) { add.push({ x: b.x, y: b.y, vx: Math.cos(a0 + dd) * sp, vy: Math.sin(a0 + dd) * sp }); }); });
      s.balls = s.balls.concat(add.slice(0, 60));
    } else if (it.type === 'wide') { s.wideT = 12; col = '#74c0fc'; }
    else if (it.type === 'fire') { s.fireT = 7; col = '#ff9f43'; }
    else if (it.type === 'slow') { s.slowT = 9; col = '#b197fc'; }
    else if (it.type === 'laser') { s.laserT = 7; s.laserCd = 0; col = '#ff6b6b'; }
    else if (it.type === 'heart') {
      col = '#ff8aa0';
      if (s.lives < 3) s.lives++; else { E.addScore(500); E.text(it.x, py - 70, '+500', '#fff', 22); }
    }
    E.text(it.x, py - 40, E.T(d), col, 26);
    E.flash('#fff3b0', 0.2); E.sfx(660, 0.2, 'triangle', 0.08, 2); E.burst(it.x, py, col, 20, 260, 3.5); E.ring(it.x, py, col, 60);
  },
  update: function (dt, E) {
    var s = this, py = s.PY, top = E.HUD_H + 6;
    if (E.keys.ArrowLeft) s.px -= 520 * dt; if (E.keys.ArrowRight) s.px += 520 * dt;
    ['wideT', 'fireT', 'slowT', 'laserT'].forEach(function (k) { if (s[k] > 0) s[k] -= dt; });
    s.pw += ((s.wideT > 0 ? 150 : 92) - s.pw) * Math.min(1, dt * 8);
    s.px = Math.max(s.pw / 2, Math.min(E.W - s.pw / 2, s.px));
    if (s.squash > 0) s.squash -= dt * 4;
    s.bricks.forEach(function (r) { if (r.hit > 0) r.hit -= dt * 5; });
    var mul = s.slowT > 0 ? 0.62 : 1;
    for (var i = s.balls.length - 1; i >= 0; i--) {
      var b = s.balls[i];
      if (b.stuck) { b.x = s.px; b.y = py - 12; continue; }
      if (s.fireT > 0 && Math.random() < dt * 30) E.parts.push({ x: b.x, y: b.y, vx: E.rnd(-30, 30), vy: E.rnd(-30, 30), life: 0.3, max: 0.3, c: Math.random() < 0.5 ? '#ff9f43' : '#ffd43b', s: 5, g: 0 });
      for (var k = 0; k < 3; k++) {
        b.x += b.vx * mul * dt / 3; b.y += b.vy * mul * dt / 3;
        if (b.x < 7) { b.x = 7; b.vx = Math.abs(b.vx); } if (b.x > E.W - 7) { b.x = E.W - 7; b.vx = -Math.abs(b.vx); }
        if (b.y < top) { b.y = top; b.vy = Math.abs(b.vy); }
        if (b.vy > 0 && b.y > py - 7 && b.y < py + 10 && Math.abs(b.x - s.px) < s.pw / 2 + 6) {
          var off = (b.x - s.px) / (s.pw / 2), a = -Math.PI / 2 + off * 1.05, sp = Math.hypot(b.vx, b.vy);
          b.vx = Math.cos(a) * sp; b.vy = Math.sin(a) * sp; b.y = py - 7; s.combo = 0; s.squash = 1; E.sfx(300, 0.05, 'square', 0.05);
        }
        for (var j = s.bricks.length - 1; j >= 0; j--) {
          var r = s.bricks[j];
          if (b.x > r.x - 6 && b.x < r.x + r.w + 6 && b.y > r.y - 6 && b.y < r.y + r.h + 6) {
            if (s.fireT > 0) { s.hitBrick(E, j, 9); continue; } // ファイア：はね返らずに突き抜ける
            var ox = Math.min(b.x - (r.x - 6), r.x + r.w + 6 - b.x), oy = Math.min(b.y - (r.y - 6), r.y + r.h + 6 - b.y);
            if (ox < oy) b.vx *= -1; else b.vy *= -1;
            s.hitBrick(E, j, 1);
            break;
          }
        }
      }
      if (b.y > py + 40) { E.burst(b.x, py + 40, '#bfefff', 8, 140, 3); s.balls.splice(i, 1); }
    }
    // レーザー：バーの両端から自動で発射
    if (s.laserT > 0) {
      s.laserCd -= dt;
      if (s.laserCd <= 0) { s.laserCd = 0.28; [-1, 1].forEach(function (d) { s.shots.push({ x: s.px + d * (s.pw / 2 - 8), y: py - 4 }); }); E.sfx(900, 0.05, 'square', 0.03, 0.6); }
    }
    for (i = s.shots.length - 1; i >= 0; i--) {
      var sh = s.shots[i], gone = false; sh.y -= 760 * dt;
      for (j = s.bricks.length - 1; j >= 0; j--) { r = s.bricks[j]; if (sh.x > r.x && sh.x < r.x + r.w && sh.y > r.y && sh.y < r.y + r.h) { s.hitBrick(E, j, 1); gone = true; break; } }
      if (gone || sh.y < top) s.shots.splice(i, 1);
    }
    for (i = s.items.length - 1; i >= 0; i--) {
      var it = s.items[i]; it.y += 170 * dt;
      if (it.y > py - 12 && it.y < py + 14 && Math.abs(it.x - s.px) < s.pw / 2 + 12) { s.items.splice(i, 1); s.getItem(E, it); }
      else if (it.y > py + 40) s.items.splice(i, 1);
    }
    if (s.bricks.length === 0) {
      var rating = s.lostHere === 0 ? 3 : s.lostHere === 1 ? 2 : 1;
      var fb = 0;
      if (s.lives < 3) { s.lives++; E.text(E.W / 2, py - 60, E.T({ ja: 'ライフ +1', en: 'LIFE +1' }), '#ff8aa0', 26); }
      else { fb = 500 * E.stage; E.text(E.W / 2, py - 60, E.T({ ja: 'ライフ満タンボーナス！', en: 'FULL LIFE BONUS!' }), '#ff8aa0', 24); }
      s.balls.forEach(function (b) { E.burst(b.x, b.y, '#bfefff', 14, 240, 3); });
      s.clearPowers();
      return E.stageClear(300 * E.stage + 100 * s.balls.length + fb, rating);
    }
    if (s.balls.length === 0) {
      s.lives--; s.lostHere++;
      if (s.lives <= 0) return E.die({ x: s.px, y: s.PY, color: '#7ef0c6' }); // 最後のボールを落としたらやられ演出
      E.shake(10); E.boom(0.2); E.flash('#ff4d4d', 0.25);
      s.items = []; s.serve(E);
    }
  },
  // アイテムの絵（絵文字は使わず図形で描く）
  drawItem: function (c, E, type, x, y, sc) {
    sc = sc || 1; A.glow(c, x, y, 25 * sc, '#ffffff', 0.75);
    if (type === 'triple') return E.drawStar(c, x, y, 13 * sc);
    if (type === 'heart') return E.drawHeart(c, x, y + 2 * sc, 26 * sc, true);
    A.stamp(c, pill(type), x, y, sc);
  },
  // こわれたブロックのかけら（絵だけ。前のコマとくらべて、なくなったブロックから飛ばす）
  drawDebris: function (c, E, m) {
    var s = this, dt = Math.max(0, Math.min(0.05, E.t - (s._t || 0))), i, j; s._t = E.t;
    if (s._src !== s.bricks) { s._src = s.bricks; s._seen = s.bricks.slice(); s._deb = []; }
    if (s._seen.length !== s.bricks.length) {
      s._seen.forEach(function (b) { if (s.bricks.indexOf(b) >= 0) return; var r = A.rng((b.x * 7 + b.y * 131) | 0), col = tone(b.h0, m); for (j = 0; j < 8; j++) s._deb.push({ x: b.x + b.w * (0.1 + 0.8 * r()), y: b.y + b.h * r(), vx: (r() - 0.5) * 260, vy: -40 - r() * 170, a: r() * 6, va: (r() - 0.5) * 16, s: 3 + r() * 4.5, t: 0.75 + r() * 0.35, c: A.css(j % 3 ? A.mul(col, 0.75 + r() * 0.35) : A.mix(col, WHITE, 0.6)), k: b.max > 1 && j < 3 }); });
      if (s._deb.length > 160) s._deb.splice(0, s._deb.length - 160); s._seen = s.bricks.slice();
    }
    for (i = s._deb.length - 1; i >= 0; i--) {
      var d = s._deb[i]; d.t -= dt; if (d.t <= 0) { s._deb.splice(i, 1); continue; } d.vy += 620 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.a += d.va * dt;
      var q = d.s, ca = Math.cos(d.a) * q, sa = Math.sin(d.a) * q; c.globalAlpha = Math.min(1, d.t * 3); c.fillStyle = d.k ? '#8f9bab' : d.c; c.beginPath(); c.moveTo(d.x + ca, d.y + sa); c.lineTo(d.x - sa * 0.7, d.y + ca * 0.7); c.lineTo(d.x - ca * 0.8, d.y - sa * 0.8); c.lineTo(d.x + sa * 0.5, d.y - ca * 0.5); c.closePath(); c.fill(); c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.moveTo(d.x + ca, d.y + sa); c.lineTo(d.x - ca * 0.8, d.y - sa * 0.8); c.lineTo(d.x + sa * 0.5, d.y - ca * 0.5); c.closePath(); c.fill();
    }
    c.globalAlpha = 1;
  },
  draw: function (c, E) {
    var s = this, k = E.stage, m = (k - 1) >> 1; if (s._bgK !== k) { s._bg = backdrop(k); s._bgK = k; s._bs = {}; } A.put(c, s._bg, -20, -20);
    if (!s.bricks) return;
    var few = s.bricks.length <= 4, py = s.PY, i;
    s.bricks.forEach(function (r) {
      var v = Math.round(r.x / 50 + r.y / 24) % 3, key = r.h0 + '_' + r.hp + r.max + v, sp = s._bs[key] || (s._bs[key] = A.layer(54, 28, function (g) { g.translate(27, 14); paintBrick(g, m, r.h0, r.hp, r.max, v + 1); }));
      A.stamp(c, sp, r.x + r.w / 2, r.y + r.h / 2);
      if (r.hit > 0) { c.globalAlpha = Math.min(1, r.hit * 1.4); c.fillStyle = '#fff'; c.fillRect(r.x, r.y, r.w, r.h); c.globalAlpha = 1; }
      if (few) { var a = 0.5 + 0.5 * Math.sin(E.t * 8); c.strokeStyle = 'rgba(150,60,0,' + a + ')'; c.lineWidth = 5; c.strokeRect(r.x - 2, r.y - 2, r.w + 4, r.h + 4); c.strokeStyle = 'rgba(255,226,70,' + a + ')'; c.lineWidth = 2.6; c.strokeRect(r.x - 2, r.y - 2, r.w + 4, r.h + 4); }
    });
    s.drawDebris(c, E, m);
    s.items.forEach(function (it) { s.drawItem(c, E, it.type, it.x, it.y, 1); });
    s.shots.forEach(function (sh) { A.glow(c, sh.x, sh.y - 5, 13, '#ff4a4a', 0.8); c.fillStyle = '#e01f35'; c.fillRect(sh.x - 2, sh.y - 12, 4, 14); c.fillStyle = '#fff'; c.fillRect(sh.x - 0.8, sh.y - 11, 1.6, 12); });
    // 玉：みがいた鉄の玉。通ったあとに光のすじ
    var fire = s.fireT > 0, tn = s.balls.length > 24 ? 4 : 9, tc = fire ? '#ff7a1a' : '#2f7fd0', dot = A.spr('brick_tr' + tc, 16, 16, function (g) { var q = g.createRadialGradient(0, 0, 0, 0, 0, 8), b = A.hex(tc); q.addColorStop(0, A.css(A.mix(b, WHITE, 0.5))); q.addColorStop(0.6, A.css(b, 0.8)); q.addColorStop(1, A.css(b, 0)); g.fillStyle = q; g.fillRect(-8, -8, 16, 16); });
    s.balls.forEach(function (b) {
      var t = b._tr || (b._tr = []); if (b.stuck) t.length = 0; else { t.push([b.x, b.y]); while (t.length > tn) t.shift(); }
      for (i = 0; i < t.length; i++) A.stamp(c, dot, t[i][0], t[i][1], 0.35 + 0.6 * i / tn, 0, 0.12 + 0.5 * i / tn);
      A.glow(c, b.x, b.y, fire ? 21 : 15, fire ? '#ff8a1f' : '#ffffff', fire ? 0.95 : 0.9);
      A.stamp(c, A.spr('brick_ball' + fire, 20, 20, function (g) { if (fire) A.ball(g, 0, 0, 6, '#ff9d2e'); else A.ball(g, 0, 0, 6, '#b9c6d4', 'metal'); g.strokeStyle = fire ? '#a12a00' : '#1d3350'; g.lineWidth = 1.5; g.beginPath(); g.arc(0, 0, 5.9, 0, 6.283); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(-2, -2.4, 1.6, 0, 6.283); g.fill(); }, 4), b.x, b.y);
    });
    if (!(E.death && E.death.blown)) { var sq = Math.max(0, s.squash), w = s.pw * (1 + sq * 0.12), h = 14 * (1 - sq * 0.25), by = py + 14 - h, vs = h / 14 * 20, bod = barBody(s.laserT > 0 ? '#ff5a5a' : s.wideT > 0 ? '#3fa9ff' : '#2fdca0'), cap = barCap();
    A.soft(c, s.px + 4, py + 19, w * 0.56, 8, 0.5); c.drawImage(bod, s.px - w / 2 + 6, by + h / 2 - vs / 2, w - 12, vs);
    c.save(); c.translate(s.px, by + h / 2); c.scale(1, h / 14); c.drawImage(cap, -w / 2 - 3, -10, 20, 20); c.scale(-1, 1); c.drawImage(cap, -w / 2 - 3, -10, 20, 20); c.restore();
    if (s.laserT > 0) { var gun = A.spr('brick_gun', 14, 16, function (g) { A.block(g, -4, -5, 8, 10, 2, '#d9384a', 'metal'); A.block(g, -2.4, -7, 4.8, 5, 1, '#e4ebf2', 'metal'); }, 3); A.stamp(c, gun, s.px - w / 2 + 8, py - 2); A.stamp(c, gun, s.px + w / 2 - 8, py - 2); } }
    E.drawTouchZone(c, py + 44, E.down);
    // 効いているパワーアップと残り時間
    var pw = [['wide', s.wideT, 12], ['fire', s.fireT, 7], ['slow', s.slowT, 9], ['laser', s.laserT, 7]].filter(function (p) { return p[1] > 0; });
    pw.forEach(function (p, i) { var x = E.W - 28 - i * 46, y = E.HUD_H + 16; s.drawItem(c, E, p[0], x, y, 0.75); c.fillStyle = 'rgba(20,34,56,.55)'; c.fillRect(x - 14, y + 10, 28, 5); c.fillStyle = '#fff'; c.fillRect(x - 13, y + 11, 26 * p[1] / p[2], 3); });
    if (E.state === 'play' || E.state === 'intro') {
      if (s.balls.length && s.balls[0].stuck && E.state === 'play') E.outlined(c, E.T({ ja: 'タップで発射', en: 'Tap to launch' }), E.W / 2, py - 90, 18, '#fff');
      if (s.balls.length > 1) E.outlined(c, '× ' + s.balls.length, 30, E.HUD_H + 18, 16, '#ffe066', 'left');
    }
  }
});

})();
