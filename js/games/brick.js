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
      c.strokeStyle = A.css(A.mix(b, WHITE, 0.6), 0.55); c.lineWidth = 1; E.rr(c, x + 5, y + 5.5, w - 10, h - 10, 3); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.5)'; E.rr(c, x + 2.5, y + 2, w - 5, h * 0.24, 2.4); c.fill();
    } else if (m === 1) {
      var xs = [0, 0.26 + r() * 0.1, 0.55 + r() * 0.1, 1]; for (i = 0; i < 3; i++) { var x0 = x + w * xs[i], x1 = x + w * xs[i + 1], sl = i < 2 ? 5 : 0, sp = i ? 5 : 0; c.fillStyle = lin(c, x0, y, x1, y + h, [[0, A.css(A.mix(b, WHITE, 0.4 - i * 0.12))], [0.5, A.css(b)], [1, A.css(A.mul(b, 0.8))]]); poly(c, [[x0 + sp, y], [x1 + sl, y], [x1 - sl, y + h], [x0 - sp, y + h]]); c.fill(); }
      c.strokeStyle = 'rgba(38,48,64,.75)'; c.lineWidth = 1.4; c.beginPath(); for (i = 1; i < 3; i++) { c.moveTo(x + w * xs[i] + 5, y); c.lineTo(x + w * xs[i] - 5, y + h); } c.stroke();
      c.fillStyle = 'rgba(255,255,255,.5)'; poly(c, [[x + 5, y + 3], [x + 12, y + 3], [x + 7, y + h - 4], [x + 3, y + h - 4]]); c.fill();
      c.strokeStyle = '#39424f'; c.lineWidth = 3.4; c.strokeRect(x, y, w, h); c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(x + 0.8, y + h); c.lineTo(x + 0.8, y + 0.8); c.lineTo(x + w, y + 0.8); c.stroke();
    } else if (m === 2) {
      [0, 0.5].forEach(function (k) { c.fillStyle = lin(c, 0, y + h * k, 0, y + h * (k + 0.5), [[0, A.css(A.mix(b, WHITE, 0.34))], [0.18, A.css(b)], [1, A.css(A.mul(b, 0.78))]]); c.fillRect(x, y + h * k, w, h / 2); });
      for (i = 0; i < 5; i++) { var gy = y + 3 + r() * (h - 6), gx = x + 5 + r() * w * 0.5; c.strokeStyle = A.css(lo, 0.28); c.lineWidth = 0.8; c.beginPath(); c.moveTo(gx, gy); c.quadraticCurveTo(gx + 8, gy + (r() - 0.5) * 2, gx + 10 + r() * 10, gy); c.stroke(); }
      c.fillStyle = A.css(A.mul(b, 0.42)); c.fillRect(x, y + h / 2 - 0.7, w, 1.4);
      [[4, 5], [w - 4, 5], [4, h - 5], [w - 4, h - 5]].forEach(function (p) { c.fillStyle = '#4b5563'; c.beginPath(); c.arc(x + p[0], y + p[1], 1.5, 0, 6.283); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x + p[0] - 0.5, y + p[1] - 0.5, 0.55, 0, 6.283); c.fill(); });
      c.strokeStyle = A.css(A.mul(b, 0.5)); c.lineWidth = 1; c.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    } else if (m === 3) {
      var e = 6, X = x + w, Y = y + h, ix = x + e + 2, iX = X - e - 2, iy = y + e, iY = Y - e;
      [[1.0, 0.5, [[x, y], [X, y], [iX, iy], [ix, iy]]], [1.0, 0.2, [[x, y], [ix, iy], [ix, iY], [x, Y]]], [0.72, 0, [[X, y], [X, Y], [iX, iY], [iX, iy]]], [0.55, 0, [[x, Y], [ix, iY], [iX, iY], [X, Y]]]].forEach(function (f) { c.fillStyle = A.css(A.mix(A.mul(b, f[0]), WHITE, f[1])); poly(c, f[2]); c.fill(); });
      c.fillStyle = lin(c, ix, iy, iX, iY, [[0, A.css(A.mix(b, WHITE, 0.45))], [0.45, A.css(b)], [1, A.css(A.mul(b, 0.9))]]); c.fillRect(ix, iy, iX - ix, iY - iy);
      c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 0.8; c.strokeRect(ix, iy, iX - ix, iY - iy); c.beginPath(); [[x, y, ix, iy], [X, y, iX, iy], [x, Y, ix, iY], [X, Y, iX, iY], [x + w * 0.5, y, x + w * 0.42, iy], [x + w * 0.5, Y, x + w * 0.58, iY]].forEach(function (l) { c.moveTo(l[0], l[1]); c.lineTo(l[2], l[3]); }); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.95)'; poly(c, [[x + 9, y + 2], [x + 10.2, y + 4.8], [x + 13, y + 6], [x + 10.2, y + 7.2], [x + 9, y + 10], [x + 7.8, y + 7.2], [x + 5, y + 6], [x + 7.8, y + 4.8]]); c.fill();
    } else {
      c.fillStyle = lin(c, x, y, x + w * 0.4, y + h, [[0, A.css(A.mix(b, WHITE, 0.3))], [0.5, A.css(b)], [1, A.css(A.mul(b, 0.8))]]); c.fillRect(x, y, w, h);
      for (i = 0; i < 3; i++) { var vx = x + r() * w, vy = y - 1; c.strokeStyle = i % 2 ? A.css(lo, 0.25) : A.css(A.mix(b, WHITE, 0.6), 0.5); c.lineWidth = 0.6 + r() * 0.9; c.beginPath(); c.moveTo(vx, vy); for (var j = 0; j < 4; j++) { vx += (r() - 0.35) * 11; vy += h * 0.28; c.lineTo(vx, vy); } c.stroke(); }
      c.fillStyle = A.css(A.mix(b, WHITE, 0.7), 0.9); poly(c, [[x, y], [x + w, y], [x + w - 3, y + 2.6], [x + 3, y + 2.6], [x + 3, y + h - 3], [x, y + h]]); c.fill(); c.fillStyle = A.css(A.mul(b, 0.48), 0.9); poly(c, [[x + w, y], [x + w, y + h], [x, y + h], [x + 3, y + h - 2.6], [x + w - 3, y + h - 2.6], [x + w - 3, y + 2.6]]); c.fill();
    }
    c.restore();
  }
  function tone(h, m) { return hsl(h, m === 4 ? 78 : 88, h > 80 && h < 190 ? 41 : h > 35 && h <= 80 ? 48 : 56); }
  function rivet(c, x, y, r) { c.fillStyle = 'rgba(20,28,40,.65)'; c.beginPath(); c.arc(x + 0.4, y + 0.6, r + 0.5, 0, 6.283); c.fill(); A.ball(c, x, y, r, '#dfe6ec', 'metal'); }
  function steel(c, x, y, w, h, k) { c.fillStyle = lin(c, x, y, x + w * 0.2, y + h, [[0, A.css(A.mul([214, 224, 234], k))], [0.25, A.css(A.mul([150, 162, 176], k))], [0.45, A.css(A.mul([198, 209, 220], k))], [0.75, A.css(A.mul([112, 124, 140], k))], [1, A.css(A.mul([84, 94, 110], k))]]); E.rr(c, x, y, w, h, 2.5); c.fill(); }
  function crack(c, r, x, y, w, h, n, col) { for (var i = 0; i < n; i++) { var px = x + w * (0.2 + 0.6 * r()), py = r() < 0.5 ? y : y + h, d = py > y ? -1 : 1, p = [[px, py]]; for (var j = 0; j < 4; j++) { px += (r() - 0.5) * 15; py += d * h * 0.27; p.push([px, py]); } [[0.9, 'rgba(255,255,255,.7)', 0.8], [0, col, 1.7]].forEach(function (s) { c.strokeStyle = s[1]; c.lineWidth = s[2]; c.beginPath(); p.forEach(function (q, j) { c[j ? 'lineTo' : 'moveTo'](q[0] + s[0], q[1] + s[0]); }); c.moveTo(p[2][0] + s[0], p[2][1] + s[0]); c.lineTo(p[2][0] + (r() - 0.5) * 16, p[2][1] + d * 5); c.stroke(); }); } }
  // ブロック1個。残り1発＝素材そのもの、2発＝鉄わくとびょう、3発＝二重の鉄板。たたかれた分だけヒビ・へこみ
  function paintBrick(c, m, h0, hp, max, seed) {
    var r = A.rng(seed * 97 + h0), w = 46, h = 20, x = -23, y = -10, b = tone(h0, m);
    c.save(); c.globalAlpha = 0.28; c.fillStyle = '#142036'; E.rr(c, x + 1.5, y + 3, w, h, 3); c.fill(); c.globalAlpha = 0.14; E.rr(c, x, y + 1.5, w + 4, h + 3.5, 4); c.fill(); c.restore();
    if (hp === 1) { material(c, m, b, x, y, w, h, r); if (max > 1) { c.save(); E.rr(c, x, y, w, h, 3); c.clip(); crack(c, r, x, y, w, h, max > 2 ? 3 : 2, 'rgba(28,22,36,.85)'); c.restore(); } c.strokeStyle = A.css(A.mix(A.mul(b, 0.3), [16, 28, 50], 0.45)); c.lineWidth = 1.5; E.rr(c, x + 0.7, y + 0.7, w - 1.4, h - 1.4, 2.8); c.stroke(); return; }
    steel(c, x, y, w, h, hp > 2 ? 0.72 : 1); c.strokeStyle = '#17243a'; c.lineWidth = 1.5; E.rr(c, x + 0.7, y + 0.7, w - 1.4, h - 1.4, 2.5); c.stroke();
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

  /* ---- 背景：2面ごとに場所が変わる（460×760 の絵。画面より20ずつ広い＝画面の y+20） ----
     玉が動く所（y<600）は空・壁・海・岩はだだけのほぼ無地。くっきりした景色は操作エリアの高さ（y>602）に置き、
     間に見える遠くの物は far() で空気の色にかすませる（明暗の差をせまくする） */
  var BW = 460, BH = 760, GY = 604;
  // 遠くの物：fn で描いた絵の全体を、空気の色 haze に k だけ近づけて重ねる
  function far(c, haze, k, fn) { var L = A.layer(BW, BH, fn, 1), g = L.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = k; g.globalCompositeOperation = 'source-atop'; g.fillStyle = haze; g.fillRect(0, 0, BW, BH); c.drawImage(L, 0, 0, BW, BH); }
  function flowers(c, r, x0, x1, y0, y1, n, cols, sz) { for (var i = 0; i < n; i++) { var x = x0 + r() * (x1 - x0), y = y0 + (y1 - y0) * i / n, s = (sz || 2.4) + r() * 1.8; c.strokeStyle = 'rgba(50,110,50,.8)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 1, y + s * 3); c.stroke(); c.fillStyle = cols[i % cols.length]; for (var k = 0; k < 5; k++) { c.beginPath(); c.arc(x + Math.cos(k * 1.257) * s, y + Math.sin(k * 1.257) * s, s * 0.72, 0, 6.283); c.fill(); } c.fillStyle = '#ffd85a'; c.beginPath(); c.arc(x, y, s * 0.55, 0, 6.283); c.fill(); } }
  function pot(c, x, y, s, r, cols) { A.soft(c, x + 4, y, s * 0.8, s * 0.22, 0.4); c.fillStyle = lin(c, x - s / 2, 0, x + s / 2, 0, [[0, '#d98b5c'], [0.35, '#eaa677'], [1, '#a4583a']]); poly(c, [[x - s * 0.44, y - s * 0.7], [x + s * 0.44, y - s * 0.7], [x + s * 0.3, y], [x - s * 0.3, y]]); c.fill(); c.fillStyle = '#c97650'; c.fillRect(x - s * 0.5, y - s * 0.82, s, s * 0.17); A.bush(c, x, y - s * 0.72, s * 1.15, (x | 0) + 3); flowers(c, r, x - s * 0.55, x + s * 0.5, y - s * 1.3, y - s * 0.85, 9, cols); }
  function vase(c, x, y, s, col, k) { var b = A.hex(col); A.soft(c, x + 2, y, s * 0.42, s * 0.1, 0.4); c.beginPath(); if (k) { c.moveTo(x - s * 0.1, y - s); c.bezierCurveTo(x - s * 0.1, y - s * 0.6, x - s * 0.36, y - s * 0.55, x - s * 0.32, y - s * 0.24); c.quadraticCurveTo(x - s * 0.28, y, x, y); c.quadraticCurveTo(x + s * 0.28, y, x + s * 0.32, y - s * 0.24); c.bezierCurveTo(x + s * 0.36, y - s * 0.55, x + s * 0.1, y - s * 0.6, x + s * 0.1, y - s); } else { c.moveTo(x - s * 0.3, y - s * 0.8); c.quadraticCurveTo(x - s * 0.12, y - s * 0.4, x - s * 0.24, y); c.lineTo(x + s * 0.24, y); c.quadraticCurveTo(x + s * 0.12, y - s * 0.4, x + s * 0.3, y - s * 0.8); } c.closePath(); c.fillStyle = lin(c, x - s * 0.34, 0, x + s * 0.34, 0, [[0, A.css(A.mul(b, 0.8), 0.9)], [0.3, A.css(A.mix(b, WHITE, 0.65), 0.85)], [0.6, A.css(b, 0.85)], [1, A.css(A.mul(b, 0.6), 0.95)]]); c.fill(); c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.ellipse(x - s * 0.13, y - s * 0.3, s * 0.04, s * 0.15, 0.1, 0, 6.283); c.fill(); }
  function boat(c, x, y, s, col) { c.fillStyle = '#fff'; poly(c, [[x - 1, y - s], [x - 1, y - s * 0.12], [x - s * 0.42, y - s * 0.12]]); c.fill(); c.fillStyle = col; poly(c, [[x + 2, y - s * 0.86], [x + 2, y - s * 0.12], [x + s * 0.34, y - s * 0.12]]); c.fill(); c.fillStyle = '#8a4f2c'; poly(c, [[x - s * 0.48, y - s * 0.06], [x + s * 0.46, y - s * 0.06], [x + s * 0.3, y + s * 0.13], [x - s * 0.34, y + s * 0.13]]); c.fill(); }
  function tower(c, x, y, w, h, roof, wall) { c.fillStyle = lin(c, x - w / 2, 0, x + w / 2, 0, [[0, A.css2(wall, 1.12)], [0.45, wall], [1, A.css2(wall, 0.7)]]); c.fillRect(x - w / 2, y - h, w, h); var t = y - h; for (var i = 0; i < 5; i++) c.fillRect(x - w * 0.6 + i * w * 0.255, t - 6, w * 0.18, 8); c.fillRect(x - w * 0.6, t, w * 1.2, 5);
    c.fillStyle = lin(c, x - w * 0.6, 0, x + w * 0.6, 0, [[0, A.css2(roof, 1.25)], [0.45, roof], [1, A.css2(roof, 0.6)]]); poly(c, [[x, t - w * 1.5], [x + w * 0.58, t - 3], [x - w * 0.58, t - 3]]); c.fill(); c.strokeStyle = '#6b5a4a'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x, t - w * 1.5); c.lineTo(x, t - w * 1.5 - 15); c.stroke(); c.fillStyle = roof; poly(c, [[x, t - w * 1.5 - 15], [x + 13, t - w * 1.5 - 11], [x, t - w * 1.5 - 7]]); c.fill();
    c.fillStyle = '#5a5a70'; E.rr(c, x - 3, y - h * 0.72, 6, 13, 3); c.fill(); }
  function banner(c, x, y, w, h, col) { c.fillStyle = 'rgba(20,20,40,.22)'; c.fillRect(x + 4, y + 4, w, h * 0.9); c.fillStyle = lin(c, x, 0, x + w, 0, [[0, A.css2(col, 1.15)], [0.3, A.css2(col, 0.88)], [0.55, A.css2(col, 1.1)], [1, A.css2(col, 0.76)]]); poly(c, [[x, y], [x + w, y], [x + w, y + h], [x + w / 2, y + h - w * 0.45], [x, y + h]]); c.fill(); c.strokeStyle = '#f2cf6a'; c.lineWidth = 2; c.stroke(); c.fillStyle = 'rgba(255,240,200,.6)'; poly(c, [[x, y + h * 0.3], [x + w / 2, y + h * 0.3 + w * 0.3], [x + w, y + h * 0.3], [x + w, y + h * 0.3 + 7], [x + w / 2, y + h * 0.3 + w * 0.3 + 7], [x, y + h * 0.3 + 7]]); c.fill(); c.fillStyle = '#7a5a36'; c.fillRect(x - 5, y - 4, w + 10, 5); }
  // 広い空：上の色→まん中→地平線の色。太陽はにじみだけ、雲は大きくやわらかく
  function air(c, st, y1, sun, col) { c.fillStyle = lin(c, 0, 60, 0, y1, st.map(function (s, i) { return [i / (st.length - 1), s]; })); c.fillRect(0, 0, BW, BH); if (sun) { A.glow(c, sun[0], sun[1], sun[2], col, 0.75); A.glow(c, sun[0], sun[1], sun[2] * 0.45, '#ffffff', 0.7); } }
  function puffs(c, list, haze, k) { far(c, haze, k, function (g) { list.forEach(function (p) { A.cloud(g, p[0], p[1], p[2], 1); A.cloud(g, p[0] - p[2] * 0.9, p[1] + p[2] * 0.22, p[2] * 0.6, 1); A.cloud(g, p[0] + p[2] * 0.95, p[1] + p[2] * 0.26, p[2] * 0.5, 1); }); }); }
  var SCENE = [
    // 1・2面：日のあたる庭（2面は桜の庭）
    function (c, v) {
      var r = A.rng(11 + v), i, x; air(c, v ? ['#8cc6ee', '#cde6f7', '#fbeef2'] : ['#7fc4f0', '#c4e6f9', '#f1f8ea'], 560, [330, 170, 170], '#fff6d2');
      puffs(c, [[120, 350, 62], [360, 424, 50]], v ? '#e2eff9' : '#dcf0fb', 0.5);
      A.ridge(c, BW, 640, 500, 26, '#c4dfe6', 3, 150); A.ridge(c, BW, 640, 536, 20, v ? '#dcd8dc' : '#bfddcb', 8, 110);
      far(c, v ? '#f2dbe3' : '#c6e0c0', 0.72, function (g) { for (i = 0; i < 17; i++) A.tree(g, i * 29 - 4, 600 + r() * 4, 36 + r() * 16, 'round', 20 + i, v ? (i % 4 ? [226, 140, 172] : [128, 172, 96]) : i % 3 ? [84, 148, 76] : [112, 162, 70]); });
      A.fill(c, 'grass', '#86c25c', 0, GY - 4, BW, 170); A.mottle(c, 0, GY - 4, BW, 170, 5, 0.2, 90); c.fillStyle = lin(c, 0, GY - 5, 0, GY + 16, [[0, 'rgba(235,250,215,.55)'], [1, 'rgba(235,250,215,0)']]); c.fillRect(0, GY - 4, BW, 22);
      c.save(); poly(c, [[190, 640], [270, 640], [330, 760], [130, 760]]); c.clip(); A.fill(c, 'cobble', '#e2d3b4', 120, 640, 220, 120); c.restore();
      for (i = 0; i < 16; i++) { x = i * 31 - 4; c.fillStyle = 'rgba(40,70,60,.22)'; c.fillRect(x + 4, 616, 20, 34); c.fillStyle = lin(c, x, 0, x + 20, 0, [[0, '#ffffff'], [1, '#d5dfe2']]); poly(c, [[x, 616], [x + 10, 605], [x + 20, 616], [x + 20, 648], [x, 648]]); c.fill(); } c.fillStyle = '#eef3f2'; c.fillRect(0, 620, BW, 5); c.fillRect(0, 637, BW, 5); c.fillStyle = 'rgba(60,80,90,.25)'; c.fillRect(0, 625, BW, 1.5); c.fillRect(0, 642, BW, 1.5);
      var cols = v ? ['#fff', '#ffb3cf', '#d9a6ff'] : ['#ff8b8b', '#fff3b8', '#ffffff', '#ffb35c']; flowers(c, r, 6, 140, 662, 752, 40, cols, 3); flowers(c, r, 320, 456, 662, 752, 40, cols, 3);
    },
    // 3・4面：ガラス工房（4面は夕日）。広いしっくいの壁に、窓からの光
    function (c, v) {
      var r = A.rng(31 + v), i, w1 = v ? '#f2d9bc' : '#efe6d4'; c.fillStyle = lin(c, 0, 60, 0, GY, [[0, v ? '#ecccaa' : '#e4dac6'], [0.5, w1], [1, v ? '#f7e4ca' : '#f6f0e2']]); c.fillRect(0, 0, BW, BH); A.mottle(c, 0, 0, BW, GY, 7, 0.06, 130);
      // 上のほうの大きな窓（ガラスは空だけ）
      far(c, v ? '#f0d0ae' : '#e6e6dc', 0.58, function (g) { [[46, 152], [262, 152]].forEach(function (p) { var x = p[0], y = 128, w = p[1], h = 206; g.fillStyle = '#a5774c'; g.fillRect(x - 7, y - 7, w + 14, h + 14); g.fillStyle = lin(g, 0, y, 0, y + h, [[0, v ? '#f6a873' : '#86c8f0'], [1, v ? '#ffe9c0' : '#e2f4fc']]); g.fillRect(x, y, w, h); g.fillStyle = '#a5774c'; g.fillRect(x + w / 2 - 3, y, 6, h); g.fillRect(x, y + h * 0.5 - 2, w, 4); g.fillStyle = '#8a6038'; g.fillRect(x - 13, y + h + 7, w + 26, 8); }); });
      // 壁に落ちる窓の光
      c.fillStyle = v ? 'rgba(255,214,150,.42)' : 'rgba(255,252,236,.62)'; [70, 282].forEach(function (x) { [0, 1].forEach(function (n) { [0, 1].forEach(function (m) { var X = x + n * 62 + m * 16, Y = 408 + m * 74; poly(c, [[X, Y], [X + 56, Y], [X + 71, Y + 68], [X + 15, Y + 68]]); c.fill(); }); }); });
      // 作業台：上の板と、下の棚にならぶガラス
      c.fillStyle = 'rgba(70,40,20,.16)'; c.fillRect(0, GY - 5, BW, 6); c.save(); c.translate(0, GY); A.wood(c, BW, 156, '#8f6440', 26, false, 5); c.restore(); c.fillStyle = 'rgba(255,214,150,.34)'; c.fillRect(0, GY + 22, BW, 134); [70, 230, 390].forEach(function (x) { A.glow(c, x, 716, 110, '#ffdf9e', 0.75); });
      c.save(); c.translate(0, GY); A.wood(c, BW, 20, '#d3a676', 20, false, 6); c.restore(); c.fillStyle = 'rgba(255,246,222,.7)'; c.fillRect(0, GY, BW, 2.5); c.fillStyle = 'rgba(50,20,0,.45)'; c.fillRect(0, GY + 18, BW, 3);
      for (i = 0; i < 11; i++) vase(c, 24 + i * 42, 736, 46 + r() * 20, ['#5ac8ea', '#f58aa2', '#8fd96a', '#ffc04c', '#b493f5'][i % 5], i % 2); c.fillStyle = '#b98a5c'; c.fillRect(0, 738, BW, 22); [0, 152, 302, 452].forEach(function (x) { c.fillStyle = '#a5774c'; c.fillRect(x, GY + 21, 8, 120); });
    },
    // 5・6面：海のテラス（6面は夕焼け）。ひらけた静かな海
    function (c, v) {
      var r = A.rng(51 + v), i, x, y; air(c, v ? ['#8fb2e4', '#f3cdbb', '#ffe6c2'] : ['#74c2f0', '#bfe5f8', '#eef9fa'], 440, v ? [230, 400, 170] : [90, 180, 170], v ? '#ffe39c' : '#fff6d2');
      puffs(c, [[350, 330, 52], [92, 376, 36]], v ? '#f8dcc8' : '#dbf0fa', 0.5);
      far(c, v ? '#ead0cc' : '#cfe6ee', 0.55, function (g) { A.ridge(g, BW, 448, 436, 20, v ? '#b39ab8' : '#8fb8c6', 13, 120); g.clearRect(0, 444, BW, BH); });
      c.fillStyle = lin(c, 0, 444, 0, GY, v ? [[0, '#f6dcc0'], [0.25, '#dccfd2'], [1, '#aecbe0']] : [[0, '#d2eff6'], [0.3, '#b9e4f0'], [1, '#95d2e6']]); c.fillRect(0, 444, BW, 200);
      for (i = 0; i < 46; i++) { y = 448 + i * 3.4; var w = 14 + i * 1.3 + r() * 30; x = v ? 230 + (r() - 0.5) * (40 + i * 2) : r() * BW; c.fillStyle = v ? 'rgba(255,240,205,.3)' : 'rgba(255,255,255,.2)'; c.beginPath(); c.ellipse(x, y, w, 1.1, 0, 0, 6.283); c.fill(); }
      far(c, v ? '#f0d6c8' : '#d3edf5', 0.45, function (g) { boat(g, 66, 452, 26, '#f58b6c'); boat(g, 404, 456, 32, '#f7c948'); boat(g, 372, 449, 15, '#6fb6e8'); });
      c.fillStyle = v ? '#7ba4c2' : '#57b2d0'; c.fillRect(0, GY + 4, BW, 60); A.fill(c, 'concrete', '#dfa27c', 0, 676, BW, 90); c.strokeStyle = 'rgba(255,240,220,.7)'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 700); c.lineTo(BW, 700); c.moveTo(0, 732); c.lineTo(BW, 732); for (i = -4; i < 17; i++) { c.moveTo(230 + (i - 6) * 40, 676); c.lineTo(230 + (i - 6) * 58, 760); } c.stroke();
      for (i = 0; i < 16; i++) { x = 14 + i * 29; c.fillStyle = lin(c, x - 8, 0, x + 8, 0, [[0, '#fffdf8'], [0.5, '#f0ebe0'], [1, '#bdb8b4']]); c.beginPath(); c.moveTo(x - 4, 616); c.bezierCurveTo(x - 4, 632, x - 10, 638, x - 9, 650); c.quadraticCurveTo(x - 8, 660, x - 4, 668); c.lineTo(x + 4, 668); c.quadraticCurveTo(x + 8, 660, x + 9, 650); c.bezierCurveTo(x + 10, 638, x + 4, 632, x + 4, 616); c.closePath(); c.fill(); }
      c.fillStyle = 'rgba(40,80,110,.16)'; c.fillRect(0, GY - 3, BW, 3); c.fillStyle = '#fffdf7'; c.fillRect(0, GY, BW, 13); c.fillStyle = 'rgba(90,90,110,.32)'; c.fillRect(0, GY + 12, BW, 3); c.fillStyle = '#f6f2e8'; c.fillRect(0, 666, BW, 11); c.fillStyle = 'rgba(90,90,110,.3)'; c.fillRect(0, 676, BW, 4);
      pot(c, 48, 740, 66, r, ['#ff7f9f', '#ffd1dc', '#fff']); pot(c, 412, 740, 66, r, ['#ffb35c', '#fff0b3', '#ff8f70']);
    },
    // 7・8面：石切り場（8面は水晶のほら穴）
    function (c, v) {
      var r = A.rng(71 + v), i, k;
      if (!v) {
        air(c, ['#84c6ee', '#cfe8f4', '#f8f1e0'], 470, [110, 180, 160], '#fff6d2'); puffs(c, [[330, 330, 46]], '#e0f0f6', 0.5); A.ridge(c, BW, 640, 414, 18, '#e2dccb', 5, 130);
        // 段になった大きな岩はだ：面は広くなめらか、段の角だけ明るい
        [[[0, 452], [70, 452], [92, 470], [210, 470], [232, 488], [330, 488], [346, 462], [460, 462]], [[0, 526], [120, 526], [140, 512], [262, 512], [286, 538], [460, 538]]].forEach(function (p, n) { c.save(); poly(c, p.concat([[BW, 640], [0, 640]])); c.fillStyle = n ? '#ecd9b6' : '#efe1c6'; c.fill(); c.clip(); c.fillStyle = lin(c, 0, 450 + n * 70, 0, 560 + n * 60, [[0, 'rgba(255,252,238,.55)'], [1, 'rgba(214,180,138,.28)']]); c.fillRect(0, 440, BW, 200); c.strokeStyle = 'rgba(160,118,78,.14)'; c.lineWidth = 1.6; c.beginPath(); for (i = 0; i < 9; i++) { k = i * 56 + n * 26 + r() * 14; c.moveTo(k, 440); c.lineTo(k, 640); if (i < 3) { c.moveTo(0, 488 + n * 64 + i * 32); c.lineTo(BW, 488 + n * 64 + i * 32); } } c.stroke(); c.restore(); c.strokeStyle = 'rgba(255,253,242,.85)'; c.lineWidth = 2.4; c.beginPath(); p.forEach(function (q, j) { c[j ? 'lineTo' : 'moveTo'](q[0], q[1] + 1); }); c.stroke(); });
        far(c, '#ece3d0', 0.66, function (g) { g.lineCap = 'round'; g.strokeStyle = '#8f6036'; g.lineWidth = 5; g.beginPath(); g.moveTo(40, 452); g.lineTo(58, 366); g.lineTo(76, 452); g.moveTo(47, 420); g.lineTo(69, 420); g.moveTo(30, 384); g.lineTo(136, 356); g.stroke(); g.lineWidth = 1.6; g.beginPath(); g.moveTo(132, 358); g.lineTo(132, 398); g.stroke(); A.block(g, 119, 398, 26, 18, 2, '#e9dcc2', 'matte'); });
        A.fill(c, 'dirt', '#cba878', 0, GY - 2, BW, 160); A.mottle(c, 0, GY - 2, BW, 160, 9, 0.2, 80); c.fillStyle = 'rgba(255,246,220,.6)'; c.fillRect(0, GY - 2, BW, 3);
        c.strokeStyle = '#7d5c3c'; c.lineWidth = 7; for (i = 0; i < 19; i++) { c.beginPath(); c.moveTo(i * 26, 718); c.lineTo(i * 26 - 8, 742); c.stroke(); } c.strokeStyle = '#a9b4c0'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(0, 721); c.lineTo(BW, 721); c.moveTo(0, 738); c.lineTo(BW, 738); c.stroke();
        A.soft(c, 366, 738, 60, 10, 0.4); [[334, 686, 30], [366, 680, 34], [400, 687, 28]].forEach(function (q) { A.block(c, q[0] - q[2] / 2, q[1] - 6, q[2], 24, 2, '#ead9ba', 'matte'); }); c.fillStyle = lin(c, 310, 0, 424, 0, [[0, '#8d99a5'], [0.4, '#c5ced6'], [1, '#5c6773']]); poly(c, [[308, 696], [426, 696], [412, 726], [322, 726]]); c.fill(); [342, 392].forEach(function (x) { A.ball(c, x, 731, 10, '#6d7884', 'metal'); });
        A.rock(c, 52, 690, 38, 3, [214, 192, 156]); A.rock(c, 112, 712, 22, 9, [202, 178, 144]); A.rock(c, 238, 694, 16, 8, [214, 192, 158]);
      } else {
        c.fillStyle = lin(c, 0, 60, 0, GY, [[0, '#b9aed6'], [0.5, '#cfc7e4'], [1, '#d9d3ea']]); c.fillRect(0, 0, BW, BH); A.mottle(c, 0, 0, BW, GY, 3, 0.1, 150);
        // 外の光が入る大きな口：空と滝（とてもあわく）
        var mouth = function (d) { c.beginPath(); c.moveTo(46 - d, 640); c.bezierCurveTo(4 - d, 330, 110, 132 - d, 236, 138 - d); c.bezierCurveTo(372, 144 - d, 462 + d, 360, 414 + d, 640); c.closePath(); };
        mouth(12); c.fillStyle = 'rgba(255,255,255,.28)'; c.fill(); c.save(); mouth(0); c.clip(); c.fillStyle = lin(c, 0, 130, 0, GY, [[0, '#b5def0'], [0.5, '#d9f0f5'], [1, '#e9f8f3']]); c.fillRect(0, 100, BW, 560); A.glow(c, 230, 250, 220, '#ffffff', 0.55);
        far(c, '#dcf0f1', 0.72, function (g) { A.ridge(g, BW, 640, 470, 30, '#8fb8bc', 6, 120); g.fillStyle = '#a9a0b4'; poly(g, [[0, 420], [70, 410], [128, 436], [150, 520], [170, 640], [0, 640]]); g.fill(); poly(g, [[460, 440], [386, 430], [340, 462], [322, 540], [300, 640], [460, 640]]); g.fill(); [[16, 416, 34], [66, 414, 38], [126, 440, 26], [392, 434, 32], [442, 442, 34], [344, 464, 24]].forEach(function (p, n) { A.bush(g, p[0], p[1] + 5, p[2], n + 4, [104, 170, 98]); }); [[98, 424, 26], [370, 446, 20]].forEach(function (p) { g.fillStyle = lin(g, p[0] - p[2] / 2, 0, p[0] + p[2] / 2, 0, [[0, 'rgba(255,255,255,0)'], [0.25, '#ffffff'], [0.45, '#dff2fa'], [0.6, '#ffffff'], [0.75, '#ffffff'], [1, 'rgba(255,255,255,0)']]); g.fillRect(p[0] - p[2] / 2, p[1], p[2], 220); }); }); [98, 370].forEach(function (x) { A.glow(c, x, 596, 60, '#ffffff', 0.75); }); c.restore();
        A.fill(c, 'water', '#6cc0dc', 0, GY - 2, BW, 160); c.fillStyle = lin(c, 0, GY - 2, 0, GY + 30, [[0, 'rgba(240,252,255,.8)'], [1, 'rgba(240,252,255,0)']]); c.fillRect(0, GY - 2, BW, 34); c.save(); c.beginPath(); c.moveTo(0, 690); c.quadraticCurveTo(230, 740, BW, 690); c.lineTo(BW, 760); c.lineTo(0, 760); c.closePath(); c.clip(); A.fill(c, 'rock', '#b0a4c6', 0, 680, BW, 90); c.restore();
        var gem = function (x, y, a, l, w, col) { var b = A.hex(col); c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = A.css(A.mix(b, WHITE, 0.45)); poly(c, [[-w, 0], [-w, -l], [0, -l - w * 1.4], [-w * 0.15, 0]]); c.fill(); c.fillStyle = A.css(b); poly(c, [[-w * 0.15, 0], [0, -l - w * 1.4], [w * 0.5, -l], [w * 0.5, 0]]); c.fill(); c.fillStyle = A.css(A.mul(b, 0.7)); poly(c, [[w * 0.5, 0], [w * 0.5, -l], [0, -l - w * 1.4], [w, -l], [w, 0]]); c.fill(); c.fillStyle = 'rgba(255,255,255,.6)'; c.fillRect(-w * 0.75, -l * 0.9, w * 0.16, l * 0.6); c.restore(); };
        [[48, 0], [412, 1]].forEach(function (p) { A.glow(c, p[0], 690, 90, p[1] ? '#8fe0f0' : '#e6b0f5', 0.6); [-0.6, 0.55, -0.28, 0.24, 0].forEach(function (a, n) { gem(p[0] + a * 46, 752, a, 38 + n * 15 + r() * 10, 11 + n * 1.8, p[1] ? '#74d3ec' : '#cf94f0'); }); });
      }
    },
    // 9・10面：お城を見わたす城壁（10面は夕日の祝祭）
    function (c, v) {
      var r = A.rng(91 + v), i, x, wall = v ? '#d9b795' : '#c9c4b6', roof = v ? '#c25a4a' : '#5f86c4', f = v ? '#d0483f' : '#4a7ad0'; air(c, v ? ['#8fabe0', '#f2cdb8', '#ffe8c6'] : ['#7cc2f0', '#c6e6f8', '#f2f7ee'], 540, v ? [230, 420, 190] : [370, 180, 160], v ? '#ffe39c' : '#fff6d2');
      puffs(c, [[84, 372, 44], [390, 410, 42]], v ? '#f9dfc9' : '#def0f9', 0.5); A.ridge(c, BW, 640, 520, 22, v ? '#ecd0c6' : '#c9e0e0', 4, 130);
      // 遠くのお城（空気にかすむ）
      far(c, v ? '#f5dac6' : '#d8eaee', 0.77, function (g) { g.fillStyle = v ? '#b99a86' : '#8fb39a'; g.beginPath(); g.moveTo(40, 620); g.quadraticCurveTo(130, 552, 230, 548); g.quadraticCurveTo(330, 552, 420, 620); g.closePath(); g.fill(); tower(g, 186, 562, 20, 74, roof, wall); tower(g, 274, 562, 20, 74, roof, wall); tower(g, 230, 560, 30, 104, roof, wall); g.fillStyle = A.css2(wall, 0.92); g.fillRect(150, 524, 160, 40); for (i = 0; i < 12; i++) g.fillRect(150 + i * 13.6, 518, 8, 8); tower(g, 150, 568, 24, 62, roof, wall); tower(g, 310, 568, 24, 62, roof, wall); g.fillStyle = '#6b5a5a'; g.beginPath(); g.arc(230, 552, 9, Math.PI, 0); g.lineTo(239, 564); g.lineTo(221, 564); g.closePath(); g.fill(); });
      far(c, v ? '#f0d5c0' : '#cde5d6', 0.74, function (g) { for (i = 0; i < 18; i++) A.tree(g, i * 27 - 2, 606 + r() * 4, 26 + r() * 14, i % 3 ? 'round' : 'pine', 40 + i, v ? [186, 128, 84] : [98, 158, 92]); });
      // 手前の城壁（ぎざぎざの上のふちは操作エリアのすぐ上）と、かかった旗
      A.fill(c, 'brick', v ? '#d2b08e' : '#c4c0b6', 0, 622, BW, 140); for (i = 0; i < 9; i++) { x = i * 54 - 6; A.fill(c, 'brick', v ? '#d8b894' : '#cbc7bc', x, GY, 34, 20); c.fillStyle = 'rgba(255,255,255,.6)'; c.fillRect(x, GY, 34, 2.6); c.fillStyle = 'rgba(50,40,70,.3)'; c.fillRect(x + 32, GY, 2, 18); } c.fillStyle = 'rgba(255,255,255,.45)'; c.fillRect(0, 622, BW, 2.4); c.fillStyle = lin(c, 0, 622, 0, 760, [[0, 'rgba(255,248,225,.2)'], [1, 'rgba(50,45,80,.3)']]); c.fillRect(0, 622, BW, 140);
      [40, 94, 340, 394].forEach(function (x) { banner(c, x, 666, 28, 74, f); }); if (v) { c.strokeStyle = 'rgba(110,80,70,.8)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(130, 690); c.quadraticCurveTo(230, 732, 330, 690); c.stroke(); for (i = 1; i < 10; i++) { var q = i / 10, fx = 130 + q * 200, fy = 690 + 2 * q * (1 - q) * 42; c.fillStyle = ['#ff9c8a', '#ffe08a', '#9fd0f0', '#a9e0a8'][i % 4]; poly(c, [[fx - 8, fy], [fx + 8, fy], [fx, fy + 16]]); c.fill(); } }
    }
  ];
  function backdrop(k) { return A.layer(BW, BH, function (c) { SCENE[(k - 1) >> 1](c, (k - 1) % 2); }, 2); }

  // バー：濃いふちどりの中に、あざやかな色のほうろう（緑＝ふつう、青＝ロング、赤＝レーザー）。両はしは真ちゅう
  var INK = '#12233c';
  function barBody(col) { return A.spr('brick_bar' + col, 100, 20, function (c) { c.fillStyle = INK; c.fillRect(-50, -7, 100, 14); c.fillStyle = lin(c, 0, -5.4, 0, 5.4, [[0, A.css(A.mix(A.hex(col), WHITE, 0.45))], [0.35, col], [1, A.css2(col, 0.72)]]); c.fillRect(-50, -5.4, 100, 10.8); c.fillStyle = 'rgba(255,255,255,.62)'; c.fillRect(-50, -4.2, 100, 1.9); }, 3); }
  function barCap() { return A.spr('brick_cap', 20, 20, function (c) { var p = function (d) { c.beginPath(); c.moveTo(7 - d, -7 + d); c.lineTo(0, -7 + d); c.arc(0, 0, 7 - d, -1.571, 1.571, true); c.lineTo(7 - d, 7 - d); c.closePath(); }; p(0); c.fillStyle = INK; c.fill(); p(1.5); c.fillStyle = lin(c, 0, -6, 0, 6, [[0, '#fff3c0'], [0.3, '#ffcf4a'], [1, '#c07f12']]); c.fill(); }, 3); }
  var PCOL = { triple: '#ffd43b', heart: '#ff5d7a', wide: '#2f8fe8', fire: '#f2711c', slow: '#8a5cf0', laser: '#e8384a' };
  function pill(type) { // 落ちてくるカプセル（34×20）：両はしに金属の口金、まん中のガラスにマーク
    return A.spr('brick_it_' + type, 44, 30, function (c) {
      var col = PCOL[type]; c.fillStyle = 'rgba(16,26,46,.3)'; E.rr(c, -16, -7, 35, 20, 10); c.fill(); A.block(c, -17, -10, 34, 20, 10, col, 'gloss');
      c.save(); E.rr(c, -17, -10, 34, 20, 10); c.clip(); [-17, 11.5].forEach(function (x) { c.fillStyle = lin(c, 0, -10, 0, 10, [[0, '#ffffff'], [0.3, '#b9c4d0'], [0.5, '#f4f8fb'], [1, '#6d7988']]); c.fillRect(x, -10, 5.5, 20); }); c.restore(); c.strokeStyle = INK; c.lineWidth = 1.8; E.rr(c, -16.6, -9.6, 33.2, 19.2, 9.6); c.stroke();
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
    sc = sc || 1; A.glow(c, x, y, 27 * sc, '#ffffff', 0.9);
    if (type === 'triple' || type === 'heart') { // 星とハートは、濃いふちどりつき
      var sp = this['_s' + type] || (this['_s' + type] = A.rim(A.layer(40, 40, function (g) { g.translate(20, 20); if (type === 'heart') E.drawHeart(g, 0, 2, 26, true); else E.drawStar(g, 0, 0, 13, '#ffc21a'); }, 4), INK, 1.3)); A.stamp(c, sp, x, y, sc); return;
    }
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
      if (few) { var a = 0.75 + 0.25 * Math.sin(E.t * 8); c.strokeStyle = 'rgba(150,60,0,' + a + ')'; c.lineWidth = 5; c.strokeRect(r.x - 2, r.y - 2, r.w + 4, r.h + 4); c.strokeStyle = 'rgba(255,226,70,' + a + ')'; c.lineWidth = 2.6; c.strokeRect(r.x - 2, r.y - 2, r.w + 4, r.h + 4); }
    });
    s.drawDebris(c, E, m);
    s.items.forEach(function (it) { s.drawItem(c, E, it.type, it.x, it.y, 1); });
    s.shots.forEach(function (sh) { A.glow(c, sh.x, sh.y - 5, 13, '#ff4a4a', 0.8); c.fillStyle = '#e01f35'; c.fillRect(sh.x - 2, sh.y - 12, 4, 14); c.fillStyle = '#fff'; c.fillRect(sh.x - 0.8, sh.y - 11, 1.6, 12); });
    // 玉：濃い紺の鉄の玉に白いふち（あわい背景の中でいちばん濃い物）。通ったあとに青いすじ
    var fire = s.fireT > 0, tn = s.balls.length > 24 ? 4 : 9, tc = fire ? '#ff7a1a' : '#2a62c8', dot = A.spr('brick_tr' + tc, 16, 16, function (g) { var q = g.createRadialGradient(0, 0, 0, 0, 0, 8), b = A.hex(tc); q.addColorStop(0, A.css(A.mix(b, WHITE, 0.5))); q.addColorStop(0.6, A.css(b, 0.8)); q.addColorStop(1, A.css(b, 0)); g.fillStyle = q; g.fillRect(-8, -8, 16, 16); });
    s.balls.forEach(function (b) {
      var t = b._tr || (b._tr = []); if (b.stuck) t.length = 0; else { t.push([b.x, b.y]); while (t.length > tn) t.shift(); }
      for (i = 0; i < t.length; i++) A.stamp(c, dot, t[i][0], t[i][1], 0.35 + 0.6 * i / tn, 0, 0.12 + 0.5 * i / tn);
      A.glow(c, b.x, b.y, fire ? 21 : 15, fire ? '#ff8a1f' : '#ffffff', fire ? 0.95 : 0.9);
      A.stamp(c, A.spr('brick_ball' + fire, 20, 20, function (g) { g.fillStyle = '#ffffff'; g.beginPath(); g.arc(0, 0, 7.3, 0, 6.283); g.fill(); g.fillStyle = fire ? '#8f1d00' : '#0c1a36'; g.beginPath(); g.arc(0, 0, 6.2, 0, 6.283); g.fill(); if (fire) A.ball(g, 0, 0, 4.9, '#ff7d14'); else A.ball(g, 0, 0, 5.2, '#23427c'); g.fillStyle = '#fff'; g.beginPath(); g.arc(-1.9, -2.2, 1.4, 0, 6.283); g.fill(); }, 4), b.x, b.y);
    });
    if (!(E.death && E.death.blown)) { var sq = Math.max(0, s.squash), w = s.pw * (1 + sq * 0.12), h = 14 * (1 - sq * 0.25), by = py + 14 - h, vs = h / 14 * 20, bod = barBody(s.laserT > 0 ? '#f03a4a' : s.wideT > 0 ? '#1f86f5' : '#06a670'), cap = barCap();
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
