/* 図形スラッシュ：指でなぞって、飛んでくる図形を切る。決まった数を切るとボス図形が登場し、倒すとステージクリア。全10ステージ
   図形の種類：ふつう／大きい（切ると2つに割れて、かけらも切れる）／星（切ると小さな星がはじける）／硬い（2回で割れる）
   同じ色を一筆で続けて切ると倍率アップ（色が混ざっても減点はなし）。落としてミスになるのは「ふつう・大きい・星・硬い」だけ */
var SL_PAL = [355, 45, 140, 205]; // 図形の色（赤・黄・緑・青）
/* ---- 絵（図形の立体・切り口・道具の札・背景の10か所）。遊び方には関係しない ---- */
var SLA = (function () {
  var COL = { 355: [228, 44, 58], 45: [250, 190, 30], 140: [44, 192, 92], 205: [44, 142, 240] }, PI2 = 6.2832, STEEL = [176, 188, 202], GOLD = [240, 182, 62];
  var LX = -0.6, LY = -0.8, N = 14, LIT = [], FAC = {}, WHITE = [255, 255, 255];
  for (var q = 0; q <= N; q++) { var v = q / N * 2 - 1; LIT.push(v > 0 ? 'rgba(255,255,255,' + (v * 0.72).toFixed(2) + ')' : 'rgba(10,14,40,' + (-v * 0.42).toFixed(2) + ')'); }
  function lv(l) { return Math.max(0, Math.min(N, Math.round((l + 1) / 2 * N))); }
  // 宝石の面の色：光の当たり方 0〜N の色を先に作っておく
  function fac(b) { var k = b.join(); if (FAC[k]) return FAC[k]; var a = []; for (var i = 0; i <= N; i++) { var l = i / N; a.push(A.css(l < 0.6 ? A.mul(b, 0.5 + l * 0.85) : A.mix(b, WHITE, (l - 0.6) * 1.75))); } return FAC[k] = a; }
  function col(o) { return COL[o.h] || COL[205]; }
  function mat(o) { return o.sides === 'star' ? 'star' : ['glass', '', '', 'gem', 'wood', 'marble', 'gem'][o.sides || 0]; }
  function pts(sides, r, rot) { var p = [], st = sides === 'star', n = st ? 10 : sides; for (var i = 0; i < n; i++) { var a = i / n * PI2 - Math.PI / 2 + rot, k = st ? (i % 2 ? r * 0.48 : r * 1.12) : r; p.push(Math.cos(a) * k, Math.sin(a) * k); } return p; }
  function path(c, p, x, y, r) { c.beginPath(); if (!p.length) c.arc(x, y, r, 0, PI2); else for (var i = 0; i < p.length; i += 2) c[i ? 'lineTo' : 'moveTo'](p[i] + x, p[i + 1] + y); c.closePath(); }
  function tri(c, a, b, d, e, f, g, s) { c.fillStyle = s; c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.lineTo(f, g); c.closePath(); c.fill(); }
  // 辺の向きから光の当たり方を出す（回っても、光はいつも左上から）
  function edge(p, i) { var n = p.length, j = (i + 2) % n, dx = p[j] - p[i], dy = p[j + 1] - p[i + 1], l = Math.hypot(dx, dy) || 1; return (dy * LX - dx * LY) / l; }
  function bevel(c, p, k) { for (var i = 0; i < p.length; i += 2) { var j = (i + 2) % p.length; c.fillStyle = LIT[lv(edge(p, i))]; c.beginPath(); c.moveTo(p[i], p[i + 1]); c.lineTo(p[j], p[j + 1]); c.lineTo(p[j] * k, p[j + 1] * k); c.lineTo(p[i] * k, p[i + 1] * k); c.closePath(); c.fill(); } }
  function starFace(c, p, f) { for (var i = 0; i < p.length; i += 2) { var j = (i + 2) % p.length; tri(c, 0, 0, p[i], p[i + 1], p[j], p[j + 1], f[lv(edge(p, i) * 0.95 + (i % 4 ? 0.1 : -0.06))]); } }
  // 宝石：ふちの三角の面をブリリアントカットのように並べる
  function crown(c, p) {
    var n = p.length, t = [], i, j;
    for (i = 0; i < n; i += 2) { j = (i + 2) % n; t.push((p[i] + p[j]) * 0.33, (p[i + 1] + p[j + 1]) * 0.33); }
    for (i = 0; i < n; i += 2) { j = (i + 2) % n; var e = edge(p, i), e2 = edge(p, j); tri(c, p[i], p[i + 1], p[j], p[j + 1], t[i], t[i + 1], LIT[lv(e * 0.9)]); tri(c, p[j], p[j + 1], t[i], t[i + 1], t[j], t[j + 1], LIT[lv((e + e2) * 0.42 + (i % 4 ? 0.22 : -0.18))]); }
  }
  // 切っていない面の模様（形ごと・色ごとに1回だけ描く。向きは 0 度）
  function face(m, sides, h, band, R) {
    return A.spr('slash' + [m, sides, h, band, R].join('_'), R * 2.4, R * 2.4, function (c) {
      var b = COL[h] || COL[205], P = pts(sides, R, 0), k = band ? 0.79 : 1, I = pts(sides, R * k, 0), r = A.rng(sides * 7 + h + 3), g, i, j;
      if (m === 'star') { if (band) { starFace(c, P, fac(band === 'gold' ? GOLD : STEEL)); } starFace(c, I, fac(b)); return; }
      if (band) {
        var s = band === 'gold' ? GOLD : STEEL; g = c.createLinearGradient(-R, -R, R, R); [1.25, 0.85, 1.22, 0.78, 1.1].forEach(function (v, i) { g.addColorStop(i / 4, A.css(A.mul(s, v))); }); c.fillStyle = g; path(c, P, 0, 0, R); c.fill();
        for (i = 0, j = sides || 8; i < j; i++) { var a = i / j * PI2 - Math.PI / 2, d = R * (sides ? 0.87 : 0.895), rr = R * (R > 60 ? 0.035 : 0.055); c.fillStyle = 'rgba(30,36,50,.55)'; c.beginPath(); c.arc(Math.cos(a) * d + rr * 0.3, Math.sin(a) * d + rr * 0.3, rr * 1.15, 0, PI2); c.fill(); c.fillStyle = A.css(A.mix(s, WHITE, 0.6)); c.beginPath(); c.arc(Math.cos(a) * d, Math.sin(a) * d, rr * 0.8, 0, PI2); c.fill(); }
        c.strokeStyle = 'rgba(20,24,40,.65)'; c.lineWidth = R * 0.05; path(c, I, 0, 0, R * k); c.stroke();
      }
      c.save(); path(c, I, 0, 0, R * k); c.clip();
      g = c.createRadialGradient(0, 0, R * 0.1, 0, 0, R * k); g.addColorStop(0, A.css(A.mix(b, WHITE, m === 'glass' ? 0.42 : m === 'gem' ? 0.2 : 0.1))); g.addColorStop(0.65, A.css(b)); g.addColorStop(1, A.css(A.mul(b, m === 'glass' ? 0.66 : 0.86))); c.fillStyle = g; c.fillRect(-R, -R, R * 2, R * 2); c.lineCap = 'round';
      if (m === 'wood') for (i = 0; i < 15; i++) { var y = -R + R * 2 * (i + r() * 0.7) / 15; c.strokeStyle = i % 3 ? A.css(A.mul(b, 0.62), 0.42) : A.css(A.mix(b, WHITE, 0.5), 0.4); c.lineWidth = R * (0.02 + r() * 0.04); c.beginPath(); c.moveTo(-R, y); c.bezierCurveTo(-R * 0.3, y + R * 0.16 * (r() - 0.5), R * 0.1, y + (y > 0 ? 1 : -1) * R * 0.2 * r(), R, y + R * 0.1 * (r() - 0.5)); c.stroke(); }
      if (m === 'marble') for (i = 0; i < 9; i++) { var x0 = -R + r() * R * 2, y0 = -R, w = i < 6; c.strokeStyle = w ? 'rgba(255,255,255,' + (0.35 + r() * 0.4) + ')' : A.css(A.mul(b, 0.5), 0.5); c.lineWidth = R * (w ? 0.025 + r() * 0.07 : 0.025); c.beginPath(); c.moveTo(x0, y0); for (j = 0; j < 7; j++) { x0 += (r() - 0.35) * R * 0.5; y0 += R * 0.33; c.lineTo(x0, y0); } c.stroke(); }
      if (m === 'glass') { for (i = 0; i < 3; i++) { c.strokeStyle = i === 1 ? 'rgba(255,255,255,.5)' : A.css(A.mul(b, 0.6), 0.5); c.lineWidth = R * (0.16 - i * 0.03); c.beginPath(); c.arc(R * (0.32 - i * 0.12), R * (i * 0.14 - 0.1), R * (0.52 - i * 0.05), 1.2 + i * 2, 3.6 + i * 2); c.stroke(); } c.fillStyle = 'rgba(255,255,255,.6)'; for (i = 0; i < 7; i++) { c.beginPath(); c.arc((r() - 0.5) * R * 1.1, (r() - 0.5) * R * 1.1, R * (0.015 + r() * 0.03), 0, PI2); c.fill(); } }
      if (m === 'gem') { var T = pts(sides, R * k, Math.PI / sides); for (i = 0; i < T.length; i += 2) { j = (i + 2) % T.length; tri(c, 0, 0, T[i] * 0.6, T[i + 1] * 0.6, T[j] * 0.6, T[j + 1] * 0.6, i % 4 ? 'rgba(255,255,255,.3)' : A.css(A.mul(b, 0.55), 0.25)); } }
      c.restore();
    }, R > 60 ? 1.5 : 2);
  }
  // 丸い図形にかぶせる光（回さないので、いつも左上が光る）
  function disc() { return A.spr('slashdisc', 110, 110, function (c) { var g = c.createLinearGradient(-35, -36, 35, 36); g.addColorStop(0, 'rgba(255,255,255,.85)'); g.addColorStop(0.42, 'rgba(255,255,255,.12)'); g.addColorStop(0.58, 'rgba(10,14,40,.08)'); g.addColorStop(1, 'rgba(10,14,40,.5)'); c.strokeStyle = g; c.lineWidth = 7; c.beginPath(); c.arc(0, 0, 46.5, 0, PI2); c.stroke(); g = c.createRadialGradient(16, 20, 2, 16, 20, 26); g.addColorStop(0, 'rgba(255,255,255,.42)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(-12, -8, 56, 56); c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.ellipse(-19, -22, 12, 6.5, -0.7, 0, PI2); c.fill(); }); }
  function gloss() { return A.spr('slashgloss', 40, 28, function (c) { c.scale(1, 0.6); var g = c.createRadialGradient(0, 0, 1, 0, 0, 19); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(0.45, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(-20, -20, 40, 40); }); }
  function size(r) { return r <= 36 ? 32 : r <= 62 ? 50 : 100; }
  // 図形1つ：背景に落ちる影 → 厚み → 表の模様 → ふちの面
  function solid(c, x, y, o, r, rot, band, noShadow) {
    var m = mat(o), b = col(o), t = Math.max(1.5, Math.min(11, r * 0.17)), P = pts(o.sides, r, rot), R = size(r), bc = band === 'gold' ? GOLD : band ? STEEL : b, i, n;
    if (!noShadow) A.soft(c, x + r * 0.3, y + r * 0.46, r * 1.2, r * 1.15, 0.34);
    c.save(); c.translate(x, y);
    for (i = n = Math.ceil(t * 0.55) + 1; i >= 0; i--) { c.fillStyle = A.css(A.mul(bc, 0.64 - 0.22 * i / n)); path(c, P, t * 0.4 * i / n, t * 0.8 * i / n, r); c.fill(); }
    c.translate(-t * 0.16, -t * 0.28);
    if (m === 'star') { if (band) { starFace(c, P, fac(bc)); P = pts(o.sides, r * 0.79, rot); } starFace(c, P, fac(b)); }
    else {
      A.stamp(c, face(m, o.sides || 0, o.h, band || '', R), 0, 0, r / R, rot);
      if (!o.sides) A.stamp(c, disc(), 0, 0, r / 50);
      else { if (band) bevel(c, P, 0.92); else if (m === 'gem') crown(c, P); else bevel(c, P, m === 'wood' ? 0.85 : 0.82); var ir = r * Math.cos(Math.PI / o.sides) * (band ? 0.75 : 0.9); A.stamp(c, gloss(), -ir * 0.3, -ir * 0.4, ir / 30, -0.6, 0.75); }
    }
    c.strokeStyle = A.css(A.mul(bc, 0.42), 0.75); c.lineWidth = Math.max(0.8, r * 0.03); path(c, pts(o.sides, r, rot), 0, 0, r); c.stroke();
    c.restore();
  }
  // 中心から見た、ある角度でのふちまでの長さ
  function rad(sides, r, a) { if (!sides) return r; var st = sides === 'star', n = st ? 10 : sides, d = PI2 / n, u = (((a + Math.PI / 2) % PI2) + PI2) % PI2, i = Math.floor(u / d), f = u - i * d, r1 = st ? (i % 2 ? r * 0.48 : r * 1.12) : r, r2 = st ? (i % 2 ? r * 1.12 : r * 0.48) : r; return r1 * r2 * Math.sin(d) / (r1 * Math.sin(f) + r2 * Math.sin(d - f)); }
  function halfPath(o, a0) { // 切り口の角度 a0 から半周ぶんの形
    var p = [], n = o.sides === 'star' ? 10 : o.sides || 24, d = PI2 / n, add = function (a) { var k = rad(o.sides, o.r, a); p.push(Math.cos(a) * k, Math.sin(a) * k); };
    add(a0); for (var i = Math.ceil((a0 + Math.PI / 2 + 0.001) / d), e = a0 + Math.PI; i * d - Math.PI / 2 < e - 0.001; i++) add(i * d - Math.PI / 2 + 1e-5); add(e); return p;
  }
  // 切り口に見える中身：木は年輪、大理石は白い芯、宝石は結晶、ガラスはすける層、鉄わくは鉄と芯
  function inside(m, h) {
    return A.spr('slashin' + m + h, 100, 26, function (c) {
      var b = COL[h] || COL[205], r = A.rng(h + 5), i, g = c.createLinearGradient(0, -13, 0, 13), L = m === 'wood' ? [238, 205, 150] : m === 'marble' ? A.mix(b, WHITE, 0.72) : A.mix(b, WHITE, 0.5);
      g.addColorStop(0, A.css(A.mix(L, WHITE, 0.45))); g.addColorStop(1, A.css(A.mul(L, 0.86))); c.fillStyle = g; c.fillRect(-50, -13, 100, 26);
      if (m === 'wood') { c.strokeStyle = 'rgba(150,92,40,.55)'; for (i = 1; i < 9; i++) { c.lineWidth = 1 + (i % 3) * 0.5; c.beginPath(); c.ellipse(-4, 20, i * 7, i * 5.4, 0, 0, PI2); c.stroke(); } c.fillStyle = A.css(b); c.fillRect(-50, -13, 5, 26); c.fillRect(45, -13, 5, 26); }
      else if (m === 'marble') { for (i = 0; i < 9; i++) { c.strokeStyle = i % 2 ? A.css(b, 0.6) : 'rgba(255,255,255,.8)'; c.lineWidth = 0.8 + r() * 1.8; var x = -50 + r() * 95; c.beginPath(); c.moveTo(x, -13); c.lineTo(x + 6 + r() * 8, r() * 8 - 4); c.lineTo(x + r() * 16, 13); c.stroke(); } }
      else if (m === 'glass') { c.fillStyle = 'rgba(255,255,255,.45)'; c.fillRect(-50, -9, 100, 6); c.fillStyle = A.css(b, 0.5); c.fillRect(-50, 4, 100, 9); c.fillStyle = 'rgba(255,255,255,.8)'; for (i = 0; i < 12; i++) { c.beginPath(); c.arc(-46 + r() * 92, r() * 20 - 10, 0.8 + r() * 1.5, 0, PI2); c.fill(); } }
      else if (m === 'steel') { c.fillStyle = A.css(b); c.fillRect(-34, -13, 68, 26); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(-34, -13, 68, 9); [-50, 34].forEach(function (x) { c.fillStyle = '#dfe6ee'; c.fillRect(x, -13, 16, 26); c.fillStyle = '#8f9caa'; for (i = 0; i < 4; i++) c.fillRect(x, -10 + i * 6, 16, 1.4); }); }
      else for (i = 0; i < 12; i++) { var X = -50 + i * 8.4; tri(c, X, 13, X + 5 + r() * 6, -13, X + 12, 13, i % 2 ? 'rgba(255,255,255,.6)' : A.css(b, 0.55)); }
      c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(-50, -13, 100, 2);
    });
  }
  // 切れた半分：表の面と、そこに開いて見える切り口
  function half(c, h, fade, k) {
    var o = h.o, m = mat(o), hard = o.type === 'hard', a = h.rel + (h.side > 0 ? 0 : Math.PI), p = h._p || (h._p = halfPath(o, a)), R = size(o.r), t = Math.min(8, o.r * 0.17), b = col(o), w = o.r * 0.38 * Math.min(1, k * 7);
    c.save(); c.translate(h.x + t * 0.3, h.y + t * 0.7); c.rotate(h.rot); c.fillStyle = A.css(A.mul(hard ? STEEL : b, 0.46)); path(c, p, 0, 0, 0); c.fill(); c.restore();
    c.save(); c.translate(h.x, h.y); c.rotate(h.rot);
    // 切り口（中身の素材）
    c.save(); c.rotate(a); var x0 = -rad(o.sides, o.r, a + Math.PI), x1 = rad(o.sides, o.r, a); c.drawImage(inside(hard ? 'steel' : m, o.h), x0, -w, x1 - x0, w + 1); c.strokeStyle = A.css(A.mul(b, 0.4), 0.8); c.lineWidth = 1; c.strokeRect(x0, -w, x1 - x0, w); c.restore();
    path(c, p, 0, 0, 0); c.save(); c.clip(); A.stamp(c, face(m, o.sides || 0, o.h, hard ? 'steel' : '', R), 0, 0, o.r / R); if (!o.sides) { c.rotate(-h.rot); A.stamp(c, disc(), 0, 0, o.r / 50); } c.restore();
    if (fade > 0) { path(c, p, 0, 0, 0); c.fillStyle = 'rgba(236,240,244,' + fade * 0.62 + ')'; c.fill(); }
    c.rotate(a); c.strokeStyle = 'rgba(255,255,255,' + (1 - fade * 0.6) + ')'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(x0, 0); c.lineTo(x1, 0); c.stroke(); c.restore();
  }
  // 刃の軌跡・一閃：先へ向かって細くなる1枚の面
  function ribbon(c, tr, wf, style) {
    var n = tr.length, up = [], dn = [], i; if (n < 2) return;
    for (i = 0; i < n; i++) { var a = tr[Math.max(0, i - 1)], b = tr[Math.min(n - 1, i + 1)], dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1, w = wf(i / (n - 1)); up.push(tr[i].x - dy / l * w, tr[i].y + dx / l * w); dn.push(tr[i].x + dy / l * w, tr[i].y - dx / l * w); }
    c.fillStyle = style; c.beginPath(); for (i = 0; i < n; i++) c[i ? 'lineTo' : 'moveTo'](up[i * 2], up[i * 2 + 1]); for (i = n - 1; i >= 0; i--) c.lineTo(dn[i * 2], dn[i * 2 + 1]); c.closePath(); c.fill();
  }
  function lens(c, q, L, w, s) { var x = Math.cos(q.ang), y = Math.sin(q.ang); c.fillStyle = s; c.beginPath(); c.moveTo(q.x - x * L, q.y - y * L); c.quadraticCurveTo(q.x - y * w, q.y + x * w, q.x + x * L, q.y + y * L); c.quadraticCurveTo(q.x + y * w, q.y - x * w, q.x - x * L, q.y - y * L); c.fill(); }
  // アイテム：金のふちの七宝メダル（白い記号）
  function medal(kind, colr, sym) { return A.spr('slashit' + kind, 64, 68, function (c) { c.fillStyle = '#7d5314'; c.beginPath(); c.arc(1.4, 3.4, 26, 0, PI2); c.fill(); A.ball(c, 0, 0, 26, GOLD, 'metal'); c.fillStyle = 'rgba(80,45,0,.5)'; c.beginPath(); c.arc(0, 0, 21.6, 0, PI2); c.fill(); A.ball(c, 0, 0.4, 20.6, colr, 'gloss'); c.fillStyle = A.css(A.hex(colr), 0.45); c.beginPath(); c.arc(0, 0, 20.6, 0, PI2); c.fill(); c.lineCap = c.lineJoin = 'round'; c.save(); c.translate(1, 1.8); sym(c, 'rgba(30,20,50,.45)'); c.restore(); sym(c, '#fff'); c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(-6, -12, 11, 4.6, -0.45, 0, PI2); c.fill(); }); }

  /* ---- 背景：面ごとの場所 ---- */
  function gr(c, x, y, w, h, cs, hz) { var g = hz ? c.createLinearGradient(x, 0, x + w, 0) : c.createLinearGradient(0, y, 0, y + h); cs.forEach(function (s, i) { g.addColorStop(i / (cs.length - 1), s); }); c.fillStyle = g; c.fillRect(x, y, w, h); }
  function pl(c, p, s) { c.fillStyle = s; c.beginPath(); for (var i = 0; i < p.length; i += 2) c[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]); c.closePath(); c.fill(); }
  function bar(c, x, y, w, h, colr) { var b = A.hex(colr), hz = h > w; c.fillStyle = 'rgba(40,30,30,.22)'; c.fillRect(x + 4, y + 4, w, h); gr(c, x, y, w, h, [A.css(A.mul(b, 1.18)), A.css(b), A.css(A.mul(b, 0.72))], hz); c.fillStyle = 'rgba(60,30,10,.13)'; for (var i = 1; i < 5; i++) if (hz) c.fillRect(x + w * i / 5 + i % 2, y, 0.9, h); else c.fillRect(x, y + h * i / 5, w, 0.9); }
  // 奥へのびる床
  function floor(c, y0, colr, n, kind) {
    A.fill(c, kind || 'wood', colr, 0, y0, 420, 720 - y0); c.strokeStyle = 'rgba(50,30,20,.26)'; c.lineWidth = 1.3; c.beginPath(); for (var i = -n; i <= n; i++) { c.moveTo(210 + i * 26, y0); c.lineTo(210 + i * 26 * (1 + (720 - y0) / 90), 720); } for (i = 1; i < 6; i++) { var y = y0 + (720 - y0) * Math.pow(i / 6, 1.8); if (kind) { c.moveTo(0, y); c.lineTo(420, y); } } c.stroke();
    gr(c, 0, y0, 420, 720 - y0, ['rgba(255,255,255,.34)', 'rgba(255,255,255,.04)', 'rgba(40,30,40,.12)']); gr(c, 0, y0, 420, 14, ['rgba(30,30,50,.28)', 'rgba(30,30,50,0)']);
  }
  function rays(c, x, y, n) { for (var i = 0; i < n; i++) pl(c, [x + i * 44, y, x + 26 + i * 44, y, x + 160 + i * 60, 720, x + 100 + i * 60, 720], 'rgba(255,248,215,.17)'); }
  function shoji(c, x, y, w, h) { gr(c, x, y, w, h, ['#fffdf4', '#f4ead6']); c.fillStyle = '#a5814f'; for (var i = 0; i <= 3; i++) c.fillRect(x + (w - 2.4) * i / 3, y, 2.4, h); for (i = 0; i <= 8; i++) c.fillRect(x, y + (h - 2.4) * i / 8, w, 2.4); bar(c, x - 5, y - 4, 7, h + 8, '#a87a48'); bar(c, x + w - 2, y - 4, 7, h + 8, '#a87a48'); }
  function column(c, x, w, y0, y1, colr) { var b = A.hex(colr); c.fillStyle = 'rgba(50,40,60,.2)'; c.fillRect(x + 6, y0, w, y1 - y0); gr(c, x, y0, w, y1 - y0, [A.css(A.mul(b, 1.05)), A.css(A.mix(b, WHITE, 0.5)), A.css(b), A.css(A.mul(b, 0.72))], 1); for (var i = 1; i < 7; i++) { c.fillStyle = 'rgba(70,55,60,.17)'; c.fillRect(x + w * i / 7, y0, 2, y1 - y0); c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(x + w * i / 7 + 2, y0, 1.2, y1 - y0); } [[y0, 1], [y1 - 16, 1]].forEach(function (q) { A.block(c, x - 8, q[0], w + 16, 16, 3, b, 'matte'); }); }
  function mist(c, y, h, s) { gr(c, 0, y, 420, h, ['rgba(' + s + ',0)', 'rgba(' + s + ',.75)', 'rgba(' + s + ',0)']); }
  var MAPLE = [216, 146, 104];
  var SC = [
    function (c) { // 1 庭の光が入る木の道場
      A.sky(c, 420, 420, '#a9d8f0', '#eef8ee', [120, 160, 16]); A.ridge(c, 420, 460, 300, 26, '#a4c9a6', 4, 90); [[70, 420, 120], [190, 400, 90], [345, 425, 130], [270, 404, 80]].forEach(function (t, i) { A.tree(c, t[0], t[1], t[2], 'round', i + 3, [122, 176, 104]); }); A.fill(c, 'grass', '#a6cf88', 0, 405, 420, 110); A.rock(c, 128, 446, 20, 4, [178, 180, 176]); A.rock(c, 160, 455, 13, 8, [178, 180, 176]); A.bush(c, 300, 450, 40, 5, [128, 184, 108]); mist(c, 330, 120, '240,250,240');
      A.fill(c, 'plaster', '#efe3cc', 0, 100, 420, 60); shoji(c, 8, 170, 66, 334); shoji(c, 346, 170, 66, 334); bar(c, 0, 152, 420, 20, '#96683c'); bar(c, 82, 168, 16, 340, '#a87848'); bar(c, 322, 168, 16, 340, '#a87848'); bar(c, 0, 100, 420, 14, '#8a5c34'); floor(c, 504, '#cf9f66', 9); rays(c, 100, 504, 4);
    },
    function (c) { // 2 宝石職人の仕事場
      A.fill(c, 'plaster', '#ecdcc2', 0, 0, 420, 560); A.mottle(c, 0, 0, 420, 560, 5, 0.1); gr(c, 34, 150, 150, 190, ['#a9dcf4', '#eaf7ee']); A.cloud(c, 120, 200, 34, 0.9); A.skyline(c, 0, 0, 0, '#ffffff', 1); c.save(); c.beginPath(); c.rect(34, 150, 150, 190); c.clip(); [[60, 372, 90], [140, 380, 100]].forEach(function (t, i) { A.tree(c, t[0], t[1], t[2], 'round', i + 9, [134, 186, 120]); }); c.restore(); bar(c, 26, 142, 166, 9, '#a87848'); bar(c, 26, 338, 172, 12, '#a87848'); bar(c, 26, 148, 9, 192, '#a87848'); bar(c, 183, 148, 9, 192, '#a87848'); bar(c, 105, 150, 7, 190, '#a87848'); bar(c, 34, 240, 150, 6, '#a87848');
      [236, 330].forEach(function (y, j) { bar(c, 226, y, 176, 11, '#a3713f'); for (var i = 0; i < 5; i++) { var x = 244 + i * 34, h = 26 + (i * 7 + j * 5) % 16; A.block(c, x - 11, y - h, 22, h, 5, ['#c4dfe6', '#dfd0e6', '#e8d9b4', '#cfe3c8', '#e6cdc6'][(i + j) % 5], 'glass'); A.block(c, x - 8, y - h - 6, 16, 7, 2, '#b98d55', 'matte'); } });
      c.strokeStyle = '#8d97a3'; c.lineWidth = 3; for (var i = 0; i < 6; i++) { c.beginPath(); c.moveTo(240 + i * 28, 382); c.lineTo(240 + i * 28, 424); c.stroke(); bar(c, 236 + i * 28, 420, 8, 30, ['#b5653f', '#8a6a48', '#a3713f'][i % 3]); } bar(c, 226, 374, 176, 7, '#8a5c34');
      gr(c, 0, 540, 420, 20, ['rgba(70,40,20,0)', 'rgba(70,40,20,.25)']); A.fill(c, 'wood', '#c08a55', 0, 556, 420, 164); gr(c, 0, 556, 420, 164, ['rgba(255,240,210,.45)', 'rgba(60,30,10,.18)']); bar(c, 0, 552, 420, 9, '#a3713f'); A.soft(c, 215, 660, 175, 46, 0.35); c.save(); E.rr(c, 70, 600, 280, 88, 10); c.clip(); A.fill(c, 'fabric', '#7f9aa0', 70, 600, 280, 88); c.restore(); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1.4; c.setLineDash([6, 4]); E.rr(c, 77, 607, 266, 74, 7); c.stroke(); c.setLineDash([]); A.soft(c, 132, 652, 32, 20, 0.4); c.save(); c.translate(126, 644); c.rotate(-0.5); bar(c, 20, -4, 38, 8, '#7a4f2f'); c.fillStyle = 'rgba(215,240,250,.8)'; c.beginPath(); c.arc(0, 0, 20, 0, PI2); c.fill(); c.strokeStyle = '#c69a4a'; c.lineWidth = 5; c.stroke(); c.restore(); [0, 1, 2].forEach(function (i) { c.save(); c.translate(226 + i * 34, 646); c.rotate(0.25 - i * 0.14); gr(c, -2, -36, 4, 34, ['#eef2f6', '#8f9caa'], 1); bar(c, -4, -4, 8, 32, ['#a5583a', '#7a5a3a', '#4f7780'][i]); c.restore(); }); rays(c, 40, 552, 3);
    },
    function (c) { // 3 日の当たる石の神殿
      A.sky(c, 420, 480, '#86c6ee', '#f3f2dc', [300, 180, 20]); A.cloud(c, 150, 210, 40, 0.8); A.cloud(c, 250, 320, 30, 0.6); A.ridge(c, 420, 520, 420, 26, '#a9c4b4', 8, 110); A.ridge(c, 420, 540, 462, 14, '#c9cf9f', 3, 60); for (var i = 0; i < 7; i++) A.tree(c, 110 + i * 33, 486 + i % 2 * 5, 44, 'pine', i + 2, [112, 148, 104]);
      [[14, 62], [92, 40], [288, 40], [344, 62]].forEach(function (k) { column(c, k[0], k[1], 150, 540, '#e3d3b2'); }); A.fill(c, 'concrete', '#e6d8ba', 0, 100, 420, 34); for (i = 0; i < 12; i++) A.block(c, i * 36 - 4, 128, 24, 22, 2, '#dccaa4', 'matte'); bar(c, 0, 146, 420, 8, '#cdb98e');
      for (i = 0; i < 4; i++) { A.fill(c, 'concrete', '#e6d8ba', 0, 536 + i * 46, 420, 46); c.fillStyle = 'rgba(150,110,50,' + i * 0.07 + ')'; c.fillRect(0, 536 + i * 46, 420, 46); gr(c, 0, 536 + i * 46, 420, 7, ['rgba(255,255,255,.7)', 'rgba(255,255,255,.1)']); gr(c, 0, 570 + i * 46, 420, 12, ['rgba(80,60,60,0)', 'rgba(80,60,60,.3)']); } rays(c, 70, 536, 3);
    },
    function (c) { // 4 雪山を望む木の広間
      A.sky(c, 420, 520, '#8cbfe8', '#eef6fb', [110, 190, 15]); A.ridge(c, 420, 560, 300, 90, '#b7cbe0', 14, 100); A.ridge(c, 420, 560, 370, 62, '#dbe7f1', 25, 70); A.ridge(c, 420, 560, 440, 18, '#f3f8fc', 6, 80); for (var i = 0; i < 12; i++) { var x = 70 + i * 26, y = 462 + (i * 13) % 20; A.tree(c, x, y, 42 + i * 7 % 22, 'pine', i + 1, [126, 160, 158]); } gr(c, 60, 470, 300, 70, ['#f4f9fd', '#dfeaf4']);
      A.fill(c, 'wood', '#b98d62', 0, 100, 62, 444); A.fill(c, 'wood', '#b98d62', 358, 100, 62, 444); [0, 358].forEach(function (x) { for (var j = 0; j < 10; j++) gr(c, x, 100 + j * 43, 62, 43, ['rgba(255,235,205,.35)', 'rgba(90,50,20,.24)']); }); bar(c, 56, 100, 20, 440, '#8f6137'); bar(c, 344, 100, 20, 440, '#8f6137'); bar(c, 0, 100, 420, 30, '#8f6137'); pl(c, [76, 130, 150, 130, 76, 205], '#a3713f'); pl(c, [344, 130, 270, 130, 344, 205], '#946539'); bar(c, 202, 128, 12, 400, '#9a6a3e'); bar(c, 60, 524, 300, 16, '#9a6a3e');
      c.fillStyle = '#fbfdff'; c.beginPath(); c.moveTo(74, 526); c.quadraticCurveTo(140, 506, 206, 524); c.quadraticCurveTo(290, 504, 346, 526); c.closePath(); c.fill(); floor(c, 540, '#c3966a', 9); pl(c, [120, 580, 300, 580, 360, 720, 60, 720], '#b9675c'); pl(c, [130, 588, 290, 588, 342, 720, 78, 720], '#cf8f7c'); pl(c, [146, 600, 274, 600, 316, 720, 104, 720], '#dba896');
    },
    function (c) { // 5 朝もやの竹林
      A.sky(c, 420, 600, '#d4ead2', '#f7f7dd', [230, 230, 18], '#fffbe0'); [[24, '#c3dcba', 5, 26], [15, '#a3c795', 8, 9], [9, '#84b174', 14, 2]].forEach(function (L, k) { for (var i = 0; i < L[0]; i++) { var x = (i * 421 / L[0] + (i * 37 % 13) * 2 + k * 9) % 420, w = L[2]; if (k === 2 && x > 95 && x < 310) continue; gr(c, x, 0, w, 560 + k * 20, [A.css2(L[1], 1.14), L[1], A.css2(L[1], 0.78)], 1); for (var y = 60 + i * 29 % 60; y < 560; y += 62 + k * 16) { c.fillStyle = A.css2(L[1], 0.72); c.fillRect(x - 1, y, w + 2, 2); c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(x - 1, y + 2, w + 2, 1.4); } } mist(c, 300, 300, '244,248,228'); });
      A.fill(c, 'grass', '#a9c98a', 0, 556, 420, 164); gr(c, 0, 540, 420, 60, ['rgba(244,248,228,0)', 'rgba(244,248,228,.7)', 'rgba(244,248,228,0)']); c.save(); c.beginPath(); c.moveTo(180, 566); c.quadraticCurveTo(250, 630, 110, 720); c.lineTo(340, 720); c.quadraticCurveTo(330, 620, 226, 566); c.closePath(); c.clip(); A.fill(c, 'cobble', '#d6d0bf', 0, 560, 420, 160); c.restore();
      [[66, 610]].forEach(function (p) { var x = p[0], y = p[1], s = '#b9b9ae'; A.soft(c, x + 10, y + 4, 44, 12, 0.4); A.block(c, x - 20, y - 14, 40, 16, 3, s, 'matte'); A.block(c, x - 8, y - 56, 16, 44, 2, s, 'matte'); A.block(c, x - 18, y - 84, 36, 30, 3, s, 'matte'); c.fillStyle = '#ffe9a8'; c.fillRect(x - 9, y - 78, 18, 18); pl(c, [x - 32, y - 82, x, y - 108, x + 32, y - 82], '#a6a69b'); pl(c, [x - 32, y - 82, x, y - 108, x, y - 82], '#c9c9bf'); }); A.bush(c, 372, 612, 56, 5, [140, 184, 112]); A.rock(c, 320, 604, 17, 3, [184, 186, 176]); rays(c, 120, 100, 4);
    },
    function (c) { // 6 大理石の石切り場
      A.sky(c, 420, 400, '#7fc0ec', '#e9f3f4', [80, 170, 17]); A.cloud(c, 300, 190, 40, 0.9); A.cloud(c, 190, 250, 26, 0.7); A.ridge(c, 420, 480, 330, 40, '#b4c8c4', 12, 90);
      [[0, 330, 130, 250], [40, 390, 150, 200], [290, 300, 140, 280], [246, 372, 130, 210], [130, 440, 150, 140]].forEach(function (b, k) { var d = 22; pl(c, [b[0], b[1], b[0] + d, b[1] - d, b[0] + b[2] + d, b[1] - d, b[0] + b[2], b[1]], '#fafaf8'); A.fill(c, 'concrete', '#e6e6e4', b[0], b[1], b[2], b[3]); gr(c, b[0], b[1], b[2], b[3], ['rgba(255,255,255,.4)', 'rgba(90,110,130,.2)']); pl(c, [b[0] + b[2], b[1], b[0] + b[2] + d, b[1] - d, b[0] + b[2] + d, b[1] + b[3], b[0] + b[2], b[1] + b[3]], '#b3bcc4'); var r = A.rng(k + 4); c.strokeStyle = 'rgba(130,145,160,.4)'; c.lineWidth = 1.2; for (var i = 0; i < 6; i++) { var x = b[0] + r() * b[2] * 0.8, y = b[1] + r() * b[3] * 0.7; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 14, y + 18 + r() * 14); c.lineTo(x + 20, y + 50); c.stroke(); } c.fillStyle = 'rgba(110,125,140,.3)'; for (var yy = b[1] + 34; yy < b[1] + b[3]; yy += 44) c.fillRect(b[0], yy, b[2], 1.4); });
      c.strokeStyle = '#d9a24a'; c.lineWidth = 7; c.beginPath(); c.moveTo(372, 280); c.lineTo(372, 150); c.lineTo(226, 176); c.stroke(); c.lineWidth = 2; c.strokeStyle = '#7e8894'; c.beginPath(); c.moveTo(236, 176); c.lineTo(236, 214); c.moveTo(236, 214); c.arc(231, 220, 7, -0.8, 2.6); c.stroke(); A.fill(c, 'sand', '#e6dfd0', 0, 566, 420, 154); gr(c, 0, 566, 420, 30, ['rgba(80,90,110,.25)', 'rgba(80,90,110,0)']); [[60, 640, 70, 34], [330, 660, 84, 40]].forEach(function (b) { A.soft(c, b[0] + 12, b[1] + 6, b[2] * 0.8, 14, 0.35); A.block(c, b[0] - b[2] / 2, b[1] - b[3], b[2], b[3], 3, '#efefec', 'matte'); }); A.rock(c, 190, 610, 12, 3, [214, 214, 210]); A.rock(c, 232, 690, 9, 6, [214, 214, 210]);
    },
    function (c) { // 7 刀鍛冶の工房
      A.fill(c, 'brick', '#c99a80', 0, 0, 420, 560); gr(c, 0, 0, 420, 560, ['rgba(255,240,220,.38)', 'rgba(255,226,196,.3)']); gr(c, 250, 160, 130, 130, ['#b8e0f4', '#f1f6ea']); A.cloud(c, 320, 220, 26, 0.9); bar(c, 242, 152, 146, 9, '#86603f'); bar(c, 242, 290, 146, 11, '#86603f'); bar(c, 242, 156, 9, 138, '#86603f'); bar(c, 379, 156, 9, 138, '#86603f'); bar(c, 312, 160, 6, 130, '#86603f'); bar(c, 250, 220, 130, 5, '#86603f');
      pl(c, [40, 100, 170, 100, 196, 300, 14, 300], '#b3a697'); pl(c, [40, 100, 105, 100, 105, 300, 14, 300], '#c6baab'); c.save(); c.beginPath(); c.rect(10, 300, 190, 260); c.clip(); A.fill(c, 'cobble', '#bdb1a4', 10, 300, 190, 260); c.restore(); gr(c, 10, 300, 190, 260, ['rgba(255,255,255,.2)', 'rgba(60,40,50,.22)']); bar(c, 4, 296, 202, 14, '#a4988a'); c.fillStyle = '#6a463c'; c.beginPath(); c.arc(105, 420, 56, Math.PI, 0); c.lineTo(161, 480); c.lineTo(49, 480); c.closePath(); c.fill(); A.glow(c, 105, 450, 100, '#ffa53c', 0.8); c.fillStyle = '#ffcf6b'; c.beginPath(); c.ellipse(105, 466, 44, 16, 0, 0, PI2); c.fill(); for (var i = 0; i < 12; i++) A.rock(c, 66 + i * 7, 472 + i % 3 * 3, 7, i + 1, i % 3 ? [120, 84, 72] : [238, 128, 62]);
      bar(c, 226, 340, 178, 9, '#7a5535'); for (i = 0; i < 6; i++) { var x = 244 + i * 28; gr(c, x - 3, 348, 6, 60 + i % 3 * 12, ['#e8edf2', '#9eaab6'], 1); if (i % 2) A.block(c, x - 10, 402 + i % 3 * 12, 20, 13, 3, '#9aa5b1', 'metal'); else pl(c, [x - 3, 408 + i % 3 * 12, x + 3, 408 + i % 3 * 12, x, 420 + i % 3 * 12], '#aeb9c4'); }
      A.fill(c, 'concrete', '#c6b7a8', 0, 552, 420, 168); gr(c, 0, 552, 420, 168, ['rgba(255,214,160,.5)', 'rgba(255,230,200,.1)', 'rgba(60,40,50,.14)']); A.soft(c, 312, 626, 74, 16, 0.45); A.block(c, 280, 574, 64, 50, 4, '#a3764a', 'matte'); gr(c, 292, 548, 40, 30, ['#c3ccd6', '#7d8995'], 1); A.block(c, 262, 528, 96, 24, 5, '#a9b4c0', 'metal'); pl(c, [264, 532, 224, 536, 264, 548], '#b8c2cd');
    },
    function (c) { // 8 海を見おろす白いテラス
      A.sky(c, 420, 380, '#6fbdee', '#dff3f8', [320, 170, 18]); A.cloud(c, 100, 200, 42, 0.95); A.cloud(c, 230, 260, 26, 0.7); A.ridge(c, 420, 400, 352, 16, '#a9c8d4', 9, 60); A.fill(c, 'water', '#7cc6dc', 0, 366, 420, 190); gr(c, 0, 366, 420, 190, ['rgba(235,250,255,.7)', 'rgba(120,205,220,.25)', 'rgba(90,180,205,.25)']); [[90, 420, 20], [280, 400, 13], [200, 448, 26]].forEach(function (b) { var x = b[0], y = b[1], s = b[2]; pl(c, [x - s * 0.8, y, x + s * 0.8, y, x + s * 0.5, y + s * 0.34, x - s * 0.5, y + s * 0.34], '#b98a62'); pl(c, [x - 1, y - s * 1.7, x - 1, y - 2, x + s * 0.85, y - 2], '#ffffff'); pl(c, [x - 3, y - s * 1.4, x - 3, y - 2, x - s * 0.6, y - 2], '#e8eef4'); });
      A.block(c, -10, 462, 440, 16, 3, '#f6f4ee', 'matte'); for (var i = 0; i < 13; i++) { var x = 8 + i * 34; c.fillStyle = '#dcdcd8'; c.fillRect(x - 5, 478, 10, 62); gr(c, x - 5, 478, 10, 62, ['#fff', '#cfd4da'], 1); A.ball(c, x, 506, 10, '#eceae4', 'matte'); A.ball(c, x, 526, 7, '#eceae4', 'matte'); } A.block(c, -10, 538, 440, 14, 3, '#efece4', 'matte'); floor(c, 552, '#ece4d6', 8, 'concrete'); [[34, 610], [388, 616]].forEach(function (p, i) { A.soft(c, p[0] + 8, p[1] + 4, 34, 10, 0.4); A.bush(c, p[0], p[1] - 34, 58, i + 4, [116, 176, 120]); A.block(c, p[0] - 20, p[1] - 38, 40, 40, 7, '#d59a76', 'matte'); });
    },
    function (c) { // 9 もみじの庭と縁側
      A.sky(c, 420, 460, '#cfe3ee', '#fdf0d8', [300, 180, 17], '#fff0c8'); A.ridge(c, 420, 500, 320, 34, '#cbb9a4', 17, 90); [[40, 440, 150], [150, 412, 100], [270, 414, 110], [385, 446, 160]].forEach(function (t, i) { A.tree(c, t[0], t[1], t[2], 'round', i + 13, i % 2 ? [222, 184, 122] : MAPLE); }); A.fill(c, 'grass', '#c6cf94', 0, 420, 420, 140); c.save(); c.beginPath(); c.ellipse(220, 484, 118, 34, 0, 0, PI2); c.clip(); A.fill(c, 'water', '#9fcad6', 90, 440, 260, 90); gr(c, 90, 446, 260, 70, ['rgba(240,190,140,.5)', 'rgba(255,255,255,.1)']); c.restore(); [[106, 490], [128, 510], [330, 474], [306, 508]].forEach(function (p, i) { A.rock(c, p[0], p[1], 14 + i * 2, i + 2, [182, 178, 170]); }); c.strokeStyle = '#bf7a62'; c.lineWidth = 8; c.beginPath(); c.moveTo(166, 470); c.quadraticCurveTo(220, 432, 276, 470); c.stroke(); c.lineWidth = 2.6; c.beginPath(); c.moveTo(166, 454); c.quadraticCurveTo(220, 414, 276, 454); for (var i = 0; i < 5; i++) { c.moveTo(178 + i * 21, 450 - Math.sin((i + 0.6) / 5.2 * 3.14) * 14); c.lineTo(178 + i * 21, 464 - Math.sin((i + 0.6) / 5.2 * 3.14) * 14); } c.stroke(); mist(c, 340, 130, '255,246,228');
      bar(c, 14, 100, 18, 460, '#9c7048'); bar(c, 388, 100, 18, 460, '#9c7048'); bar(c, 0, 100, 420, 26, '#a87c52'); bar(c, 0, 124, 420, 16, '#8f643e'); for (i = 0; i < 14; i++) bar(c, 8 + i * 31, 138, 9, 14, '#a87c52'); floor(c, 552, '#c89a6c', 9); rays(c, 130, 552, 3); var r = A.rng(6); for (i = 0; i < 16; i++) { var x = r() * 420, y = 566 + r() * 150; c.save(); c.translate(x, y); c.rotate(r() * 6); c.fillStyle = i % 2 ? 'rgba(206,116,66,.6)' : 'rgba(222,164,86,.6)'; E.starPath(c, 0, 0, 5); c.fill(); c.restore(); }
    },
    function (c) { // 10 雲の上の金の宮殿
      A.sky(c, 420, 620, '#79bdf0', '#fdf1d6', [210, 220, 24], '#fff2bd'); for (var i = 0; i < 9; i++) pl(c, [210, 220, 210 + Math.cos(i * 0.7) * 520, 220 + Math.sin(i * 0.7) * 520, 210 + Math.cos(i * 0.7 + 0.16) * 520, 220 + Math.sin(i * 0.7 + 0.16) * 520], 'rgba(255,248,214,.2)'); [[60, 390, 70], [190, 440, 90], [330, 400, 80], [110, 480, 90], [280, 490, 100], [400, 500, 70], [10, 510, 70]].forEach(function (p) { A.cloud(c, p[0], p[1], p[2], 0.9); }); mist(c, 420, 140, '255,250,238');
      [[6, 56], [82, 34], [304, 34], [358, 56]].forEach(function (k) { column(c, k[0], k[1], 156, 556, '#f1e6d0'); [156, 540].forEach(function (y) { A.block(c, k[0] - 8, y, k[1] + 16, 16, 3, '#dcb560', 'metal'); }); }); A.fill(c, 'plaster', '#f4ead6', 0, 100, 420, 40); A.block(c, -4, 138, 428, 20, 3, '#dcb560', 'metal'); for (i = 0; i < 14; i++) { c.fillStyle = 'rgba(200,150,60,.5)'; c.beginPath(); c.arc(15 + i * 30, 120, 8, 0, PI2); c.arc(15 + i * 30, 120, 4, 0, PI2, true); c.fill(); }
      floor(c, 556, '#efe5d2', 6, 'concrete'); c.strokeStyle = 'rgba(208,158,62,.75)'; c.lineWidth = 5; c.beginPath(); c.ellipse(210, 646, 150, 46, 0, 0, PI2); c.stroke(); c.lineWidth = 2; c.beginPath(); c.ellipse(210, 646, 128, 38, 0, 0, PI2); c.stroke(); c.save(); c.translate(210, 646); c.scale(1, 0.31); E.starPath(c, 0, 0, 116); c.fillStyle = 'rgba(220,176,84,.45)'; c.fill(); c.restore();
    }
  ];
  // 図形より目立たないように、全体をうすく白くかすませる
  function scene(n) { return A.layer(460, 760, function (c) { c.translate(20, 20); c.save(); SC[(n - 1) % 10](c); c.restore(); c.fillStyle = 'rgba(250,250,248,.17)'; c.fillRect(-20, -20, 460, 760); }); }
  return { solid: solid, half: half, ribbon: ribbon, lens: lens, medal: medal, scene: scene };
})();
E.run({
  id: 'slash', emoji: '⚔️', STAGES: 10, look: { hud: 'light' },
  name: { ja: '図形スラッシュ', en: 'Shape Slash' },
  howto: { ja: '画面をなぞって、飛んでくる図形をスパッと切ろう！<br>同じ色を一筆で続けて切ると得点アップ。決まった数を切ると最後にボス図形が登場！<br>光るアイテムを切るとパワーアップ（スロー・ラッシュ・雷・ハート・大きな刃）。<br>図形を3つ落とすと終わり。全10ステージ！', en: 'Swipe to slice the flying shapes!<br>Chain the same color in one swipe for bonus points. Slice the target number and a boss shape appears!<br>Slice glowing items to power up (slow-mo, rush, lightning, heart, big blade).<br>Miss 3 shapes and it\'s over. 10 stages in all!' },
  // アイテム（切ると発動）：出始めるステージと効果の説明
  ITEMS: {
    slow: { from: 2, col: '#9775fa', ja: 'スロー！', en: 'SLOW-MO!', note: { ja: 'スロー：しばらく全部ゆっくりに', en: 'Slow-mo: everything slows down' } },
    rush: { from: 3, col: '#ff922b', ja: 'ラッシュ！', en: 'RUSH!', note: { ja: 'ラッシュ：図形がどっさり飛んでくる', en: 'Rush: a flood of shapes' } },
    bolt: { from: 4, col: '#fcc419', ja: 'カミナリ！', en: 'LIGHTNING!', note: { ja: '雷：画面の図形をまとめて切る', en: 'Lightning: slices all shapes' } },
    heart: { from: 5, col: '#ff6b8b', ja: 'ライフ +1', en: 'LIFE +1', note: { ja: 'ハート：ライフ+1（満タンなら得点）', en: 'Heart: +1 life (points if full)' } },
    blade: { from: 6, col: '#3bc9db', ja: 'ビッグブレード！', en: 'BIG BLADE!', note: { ja: '大きな刃：しばらく切れる幅が広く', en: 'Big blade: a much wider cut for a while' } }
  },
  newItems: function (E) {
    var self = this, out = [], k = E.stage, sh = function (type, h) { return function (c, x, y) { SLA.solid(c, x, y, { sides: type === 'star' ? 'star' : 4, type: type, h: h }, type === 'big' ? 14 : 11, 0, type === 'hard' ? 'steel' : '', true); }; };
    if (k === 1) out.push({ text: E.T({ ja: '同じ色を続けて切ると得点アップ', en: 'Same color in a row = bonus' }), icon: sh('normal', 45) }, { text: E.T({ ja: '最後にボス図形！何度も切ろう', en: 'A boss shape at the end — slice it again and again!' }), icon: sh('big', 355) });
    if (k === 2) out.push({ text: E.T({ ja: '大きい図形：2つに割れて、かけらも切れる', en: 'Big shapes split in two — slice the pieces too' }), icon: sh('big', 205) });
    if (k === 3) out.push({ text: E.T({ ja: '星：切ると小さな星がはじける', en: 'Stars burst into little stars' }), icon: sh('star', 45) });
    if (k === 4) out.push({ text: E.T({ ja: '硬い図形：2回切ると割れる', en: 'Hard shapes break on the 2nd cut' }), icon: sh('hard', 140) });
    Object.keys(this.ITEMS).forEach(function (k) { if (self.ITEMS[k].from === E.stage) out.push({ text: E.T(self.ITEMS[k].note), icon: function (c, x, y) { self.drawItem(c, E, k, x, y, 12); } }); });
    return out;
  },
  init: function () { this.miss = 0; },
  setupStage: function (E) {
    var k = E.stage;
    this.objs = []; this.boss = null; this.colRun = 0; this.colH = -1; this.halves = []; this.slits = []; this.trail = []; this.bolts = []; this.slowT = 0; this.rushT = 0; this.bladeT = 0; this.spawnT = 0.3; this.swipeN = 0; this.cut = 0; this.st = 0; this.missHere = 0;
    this.goal = Math.round(7 + k * 2.3); // ノルマを切るとボス図形（ボスの分だけ旧版より少なめ）
    this.interval = Math.max(0.75, 1.55 - k * 0.08); this.maxN = Math.min(5, 1 + Math.floor((k + 1) / 2)); this.bombP = 0; // 爆弾は出さない（オーナー判断：ストレスになるため）
  },
  goalText: function (E) { return E.T({ ja: this.goal + '個 切ってボスへ！', en: 'Slice ' + this.goal + ', then the boss!' }); },
  progress: function (E) { var b = this.boss; if (b) return { v: 1 - b.hp / b.max, text: E.T({ ja: 'ボス あと ' + b.hp + '回', en: 'Boss: ' + b.hp + ' hits' }) }; var left = Math.max(0, this.goal - this.cut); return { v: this.cut / this.goal, text: E.T({ ja: 'あと ' + left + '個', en: left + ' to go' }) }; },
  hudRight: function (c, E, x, y) { E.drawHearts(c, x, y, 3 - this.miss, 3); },
  spawn: function (E) {
    if (this.boss) return; // ボス戦中は新しい図形を出さない
    var rush = this.rushT > 0, n = rush ? E.irnd(3, 5) : E.irnd(1, this.maxN), self = this, k = E.stage;
    var groupH = Math.random() < 0.55 ? E.pick(SL_PAL) : -1; // まとめて同じ色で飛んでくることが多い（同じ色ボーナスを狙える）
    var kinds = Object.keys(this.ITEMS).filter(function (k) { return self.ITEMS[k].from <= E.stage; });
    if (!rush && kinds.length && this.st > 1.5 && Math.random() < 0.2) {
      var ix = E.rnd(80, E.W - 80);
      this.objs.push({ x: ix, y: E.H + 30, vx: (E.W / 2 - ix) * E.rnd(0.2, 0.6), vy: -E.rnd(700, 790), r: 26, rot: 0, vr: 0, sides: 0, h: 0, bomb: false, item: E.pick(kinds) });
    }
    for (var i = 0; i < n; i++) {
      var bomb = false, x = E.rnd(60, E.W - 60);
      // 図形の種類（ステージが進むと増える）
      var w = { normal: 6, big: k >= 2 ? 1.6 : 0, star: k >= 3 ? 1.4 : 0, hard: k >= 4 ? 0.9 + k * 0.05 : 0 }, tot = 0, t, type = 'normal';
      for (t in w) tot += w[t]; var rr = Math.random() * tot; for (t in w) { rr -= w[t]; if (rr < 0) { type = t; break; } }
      this.objs.push({ type: type, hp: type === 'hard' ? 2 : 1, cd: 0, x: x, y: E.H + 30, vx: (E.W / 2 - x) * E.rnd(0.3, 0.9) + E.rnd(-40, 40), vy: -E.rnd(660, 800) * (type === 'big' ? 0.95 : 1),
        r: type === 'big' ? E.rnd(44, 50) : type === 'star' ? 30 : type === 'hard' ? 30 : E.rnd(24, 32),
        rot: 0, vr: E.rnd(-4, 4) * (type === 'big' ? 0.5 : 1), sides: type === 'star' ? 'star' : E.pick([0, 3, 4, 5, 6]), h: groupH >= 0 ? groupH : E.pick(SL_PAL), bomb: bomb });
    }
    E.sfx(200, 0.12, 'sine', 0.04, 1.8);
  },
  shape: function (c, o, r) {
    c.beginPath();
    if (o.sides === 'star') { for (var j = 0; j < 10; j++) { var b = j * Math.PI / 5 - Math.PI / 2, q = j % 2 ? r * 0.48 : r * 1.12; c[j ? 'lineTo' : 'moveTo'](Math.cos(b) * q, Math.sin(b) * q); } c.closePath(); return; }
    if (!o.sides) c.arc(0, 0, r, 0, 6.283);
    else for (var i = 0; i < o.sides; i++) { var a = i / o.sides * 6.283 - Math.PI / 2; c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
    c.closePath();
  },
  onDown: function (x, y) { this.trail = [{ x: x, y: y, t: 0 }]; this.swipeN = 0; this.colRun = 0; this.colH = -1; },
  slice: function (o, ang, E) {
    var s = this, nx = -Math.sin(ang), ny = Math.cos(ang);
    // 切った線で2つに分かれて、左右にすっと離れていく（断面は白く光る）。色が抜けて消えるので、まだ切っていない図形と見分けやすい
    [1, -1].forEach(function (d) { s.halves.push({ o: o, x: o.x, y: o.y, vx: o.vx * 0.25 + nx * d * 230 + Math.cos(ang) * 60, vy: Math.min(o.vy, 0) * 0.15 + ny * d * 230 + Math.sin(ang) * 60 - 30, rot: o.rot, vr: d * 2.5, side: d, rel: ang - o.rot, life: 0.75, max: 0.75 }); });
    s.slits.push({ x: o.x, y: o.y, ang: ang, r: o.r * 2.2, life: 0.16 }); // 切った瞬間の白い一閃
    var col = E.hsl(o.h, 95, 62); E.burst(o.x, o.y, col, 14, 380, 4); E.ring(o.x, o.y, col, 64);
  },
  onMove: function (x, y, E, hover) {
    if (hover || !E.down || E.state !== 'play') return;
    var p = this.trail[this.trail.length - 1]; this.trail.push({ x: x, y: y, t: 0 });
    if (!p) return;
    var s = this, ang = Math.atan2(y - p.y, x - p.x), wide = s.bladeT > 0 ? 30 : 0;
    // ボス図形：なぞって通るたびにダメージ
    var bs = s.boss;
    if (bs && bs.cd <= 0 && bs.y < E.H && s.segDist(p.x, p.y, x, y, bs.x, bs.y) < bs.r + wide) { s.hitBoss(E, 1, ang); if (E.state !== 'play') return; }
    for (var i = s.objs.length - 1; i >= 0; i--) {
      var o = s.objs[i];
      if (o.cd > 0 || s.segDist(p.x, p.y, x, y, o.x, o.y) >= o.r + wide) continue;
      if (o.item) { s.objs.splice(i, 1); s.useItem(o, E); if (E.state !== 'play') return; i = Math.min(i, s.objs.length); continue; }
      if (o.type === 'hard' && o.hp > 1) { // 硬い図形：1回目はひびが入るだけ
        o.hp--; o.cd = 0.18; o.vx = o.vx * 0.5 + Math.cos(ang) * 50; o.vy = Math.min(o.vy, -330); // ひびが入ると少し跳ね上がる（2回目を切る時間ができる）
        E.burst(o.x, o.y, '#dee2e6', 12, 220, 3); E.sfx(1500, 0.06, 'square', 0.05, 0.7); E.text(o.x, o.y - 34, E.T({ ja: 'ピシッ', en: 'CRACK' }), '#dee2e6', 16); continue;
      }
      s.objs.splice(i, 1);
      s.swipeN++; if (!o.mini) s.cut++;
      // 同じ色を続けて切ると倍率アップ
      if (o.h === s.colH) s.colRun++; else { s.colRun = 1; s.colH = o.h; }
      s.slice(o, ang, E);
      if (o.type === 'big') s.split(o, ang, E);
      if (o.type === 'star') s.sparkle(o, E);
      var pts = (o.mini ? 30 : 10 * s.swipeN) * s.colRun; E.addScore(pts);
      E.text(o.x, o.y - 30, '+' + pts, E.hsl(o.h, 95, 70), 18 + Math.min(16, s.swipeN * 2 + s.colRun * 2));
      E.sfx(900 + s.swipeN * 120, 0.08, 'sawtooth', 0.05, 0.5); E.shake(2 + Math.min(6, s.swipeN));
      if (s.colRun >= 2) { E.text(E.W / 2, 215, E.T({ ja: '同じ色 ×' + s.colRun + '！', en: 'SAME COLOR ×' + s.colRun + '!' }), E.hsl(o.h, 95, 70), 26 + s.colRun * 3); E.sfx(1200 + s.colRun * 150, 0.1, 'triangle', 0.05, 1.3); }
      if (s.swipeN >= 3) { E.text(E.W / 2, 170, s.swipeN + ' COMBO!', '#ffe066', 38 + Math.min(14, s.swipeN * 2)); E.flash('#fff', 0.15); }
      if (s.cut >= s.goal && !s.boss) { s.startBoss(E); return; }
    }
  },
  // 大きい図形：2つのかけらに割れて飛ぶ（かけらも切れる。落としてもミスにならない）
  split: function (o, ang, E) {
    var s = this, nx = -Math.sin(ang), ny = Math.cos(ang);
    [1, -1].forEach(function (d) { s.objs.push({ type: 'piece', noMiss: true, hp: 1, cd: 0.12, x: o.x + nx * d * 14, y: o.y + ny * d * 14, vx: nx * d * 170 + o.vx * 0.3, vy: Math.min(-300, o.vy * 0.4) - 120, r: o.r * 0.58, rot: o.rot, vr: d * 5, sides: o.sides, h: o.h }); });
  },
  // 星：小さな星がはじける（切ると高得点。落としてもミスにならない）
  sparkle: function (o, E) {
    for (var i = 0; i < 4; i++) { var a = -Math.PI / 2 + (i - 1.5) * 0.6; this.objs.push({ type: 'mini', mini: true, noMiss: true, hp: 1, cd: 0.15, x: o.x, y: o.y, vx: Math.cos(a) * 240, vy: Math.sin(a) * 300 - 200, r: 14, rot: 0, vr: 6, sides: 'star', h: o.h }); }
    E.sfx(1760, 0.15, 'triangle', 0.05, 1.5);
  },
  // ボス図形：ノルマを切ると下から登場。なぞるたびに削れて、0で大爆発→クリア
  startBoss: function (E) {
    var s = this, k = E.stage, hp = Math.round(5 + k * 1.5);
    s.boss = { x: E.W / 2, y: E.H + 120, ty: 330, r: 70 + k * 3, hp: hp, max: hp, cd: 0.4, hit: 0, t: 0, rot: 0, sides: [0, 3, 4, 5, 6, 'star', 3, 4, 5, 'star'][k - 1], h: SL_PAL[k % 4] };
    s.rushT = 0; E.flash('#fff', 0.25); E.shake(8); E.boom(0.25);
    E.text(E.W / 2, 200, E.T({ ja: 'ボス図形！ 何度も切ろう', en: 'BOSS SHAPE! Keep slicing!' }), '#ffe066', 30);
  },
  hitBoss: function (E, dmg, ang) {
    var s = this, b = s.boss; if (!b) return;
    b.hp = Math.max(0, b.hp - dmg); b.cd = 0.16; b.hit = 1; b.x += Math.cos(ang || 0) * 10;
    var col = E.hsl(b.h, 95, 62);
    for (var i = 0; i < 2; i++) s.halves.push({ o: { sides: b.sides, r: 16, h: b.h }, x: b.x + E.rnd(-30, 30), y: b.y + E.rnd(-30, 30), vx: E.rnd(-260, 260), vy: E.rnd(-420, -200), rot: 0, vr: E.rnd(-8, 8), side: i ? 1 : -1, rel: 0, life: 0.5, max: 0.5 });
    E.burst(b.x, b.y, col, 22, 380, 4); E.shake(4); E.sfx(300 + (b.max - b.hp) * 60, 0.1, 'sawtooth', 0.06, 0.6);
    E.addScore(30 * dmg); E.text(b.x + E.rnd(-40, 40), b.y - b.r - 10, '+' + 30 * dmg, '#ffe066', 20);
    if (b.hp <= 0) {
      E.burst(b.x, b.y, col, 90, 620, 6); E.burst(b.x, b.y, '#fff', 40, 480, 4); E.ring(b.x, b.y, '#fff', 240); E.ring(b.x, b.y, col, 170);
      E.flash('#fff', 0.5); E.shake(16); E.boom(0.45); E.confetti(60); E.addScore(300 * E.stage);
      E.text(E.W / 2, 260, E.T({ ja: 'ボス撃破！', en: 'BOSS DOWN!' }), '#ffe066', 40);
      s.boss = null; s.clear(E);
    }
  },
  useItem: function (o, E) {
    var s = this, d = s.ITEMS[o.item];
    E.burst(o.x, o.y, d.col, 30, 380, 4.5); E.ring(o.x, o.y, '#fff', 80); E.flash(d.col, 0.18); E.sfx(880, 0.25, 'triangle', 0.07, 2);
    E.text(E.W / 2, 220, E.T(d), d.col, 34);
    if (o.item === 'slow') s.slowT = 5;
    else if (o.item === 'rush') { s.rushT = 5; s.spawnT = 0.1; }
    else if (o.item === 'blade') s.bladeT = 7;
    else if (o.item === 'heart') { if (s.miss > 0) s.miss--; else { E.addScore(300); E.text(o.x, o.y - 30, '+300', '#fff', 22); } }
    else if (o.item === 'bolt') {
      // 雷：画面の図形を全部切る（爆弾はしぼむだけ）
      E.shake(10); E.boom(0.2);
      for (var i = s.objs.length - 1; i >= 0; i--) {
        var t = s.objs[i]; if (t.y > E.H) continue;
        s.objs.splice(i, 1); s.bolts.push({ x: t.x, y: t.y, life: 0.35 });
        if (t.bomb) { E.burst(t.x, t.y, '#888', 12, 120, 3); continue; }
        if (t.item) continue;
        s.cut++; s.slice(t, Math.random() * 6.283, E); E.addScore(20); E.text(t.x, t.y - 30, '+20', '#ffe066', 20);
      }
      if (s.boss) s.hitBoss(E, 3, 0);
      else if (s.cut >= s.goal) s.startBoss(E);
    }
  },
  clear: function (E) {
    var s = this;
    // 画面に残った図形は全部まとめてはじけ、爆弾はしぼんで消える
    s.slowT = s.rushT = s.bladeT = 0;
    s.objs.forEach(function (o) { if (o.item) return; if (o.bomb) E.burst(o.x, o.y, '#888', 12, 120, 3); else { s.slice(o, Math.random() * 6.283, E); E.addScore(10); } });
    s.objs = [];
    var rating = s.missHere === 0 ? 3 : s.missHere === 1 ? 2 : 1;
    var fb = 0;
    if (s.miss > 0) { s.miss--; E.text(E.W / 2, E.H - 120, E.T({ ja: 'ライフ +1', en: 'LIFE +1' }), '#ff8aa0', 26); }
    else { fb = 500 * E.stage; E.text(E.W / 2, E.H - 120, E.T({ ja: 'ライフ満タンボーナス！', en: 'FULL LIFE BONUS!' }), '#ff8aa0', 24); }
    E.stageClear(300 * E.stage + fb, rating);
  },
  onUp: function () { this.swipeN = 0; this.colRun = 0; this.colH = -1; },
  segDist: function (x1, y1, x2, y2, px, py) {
    var dx = x2 - x1, dy = y2 - y1, l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / l)) : 0;
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  },
  physics: function (dt, E) {
    var gv = 760;
    this.halves.forEach(function (h) { h.vy += gv * 0.55 * dt; h.vx *= 1 - dt * 1.5; h.x += h.vx * dt; h.y += h.vy * dt; h.rot += h.vr * dt; h.life -= dt; });
    this.halves = this.halves.filter(function (h) { return h.life > 0; });
    if (this.slits) { this.slits.forEach(function (q) { q.life -= dt; }); this.slits = this.slits.filter(function (q) { return q.life > 0; }); }
    if (this.bolts) { this.bolts.forEach(function (b) { b.life -= dt; }); this.bolts = this.bolts.filter(function (b) { return b.life > 0; }); }
    this.trail.forEach(function (p) { p.t += dt; }); this.trail = this.trail.filter(function (p) { return p.t < 0.15; });
  },
  update: function (dt, E) {
    var s = this, gv = 760, rdt = dt; s.st += dt;
    if (s.slowT > 0) s.slowT -= rdt; if (s.rushT > 0) s.rushT -= rdt; if (s.bladeT > 0) s.bladeT -= rdt;
    dt *= s.slowT > 0 ? 0.45 : 1; // スロー中は図形の動きと出現がゆっくり
    var bonusN = 0; s.objs.forEach(function (o) { if (o.noMiss) bonusN++; });
    s.spawnT -= dt * (bonusN && !s.rushT ? 0.3 : 1); if (s.spawnT <= 0) { s.spawn(E); s.spawnT = s.rushT > 0 ? 0.35 : s.interval * E.rnd(0.85, 1.15); }
    for (var i = s.objs.length - 1; i >= 0; i--) {
      var o = s.objs[i]; o.vy += gv * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.rot += o.vr * dt; if (o.cd > 0) o.cd -= rdt;
      if (o.vy > 0 && o.y > E.H + 40) {
        s.objs.splice(i, 1);
        if (!o.bomb && !o.item && !o.noMiss && !s.boss) { s.miss++; s.missHere++; E.shake(6); E.sfx(120, 0.25, 'square', 0.06, 0.5); E.text(Math.max(40, Math.min(E.W - 40, o.x)), E.H - 40, '✕', '#ff5d5d', 36); if (s.miss >= 3) return E.die({ x: Math.max(40, Math.min(E.W - 40, o.x)), y: E.H - 60, color: E.hsl(o.h, 95, 62) }); }
      }
    }
    var b = s.boss;
    if (b) { b.t += rdt; b.cd -= rdt; if (b.hit > 0) b.hit -= rdt * 4; b.y += (b.ty - b.y) * Math.min(1, rdt * 2.5); b.x += (E.W / 2 + Math.sin(b.t * 0.9) * (50 + E.stage * 5) - b.x) * Math.min(1, rdt * 3); b.rot += rdt * (0.4 + E.stage * 0.05); }
    s.physics(rdt, E);
  },
  // アイテムの絵：金のふちのメダルに白い記号
  drawItem: function (c, E, k, x, y, r) {
    var m = SLA.medal(k, this.ITEMS[k].col, function (c, ink) {
      c.strokeStyle = c.fillStyle = ink; c.lineWidth = 3.6; c.beginPath();
      if (k === 'slow') { c.arc(0, 0, 12, 0, 6.283); c.moveTo(0, 0); c.lineTo(0, -8); c.moveTo(0, 0); c.lineTo(6, 3); c.stroke(); }
      else if (k === 'rush') { for (var i = 0; i < 3; i++) { c.moveTo(-12 + i * 9, -9); c.lineTo(-4 + i * 9, 0); c.lineTo(-12 + i * 9, 9); } c.stroke(); }
      else if (k === 'bolt') { c.moveTo(3, -15); c.lineTo(-8, 2); c.lineTo(0, 2); c.lineTo(-3, 15); c.lineTo(8, -2); c.lineTo(0, -2); c.closePath(); c.fill(); }
      else if (k === 'heart') { c.moveTo(0, 12); c.bezierCurveTo(-20, -2, -13, -15, -5.5, -12); c.bezierCurveTo(-2, -11, 0, -8, 0, -6); c.bezierCurveTo(0, -8, 2, -11, 5.5, -12); c.bezierCurveTo(13, -15, 20, -2, 0, 12); c.fill(); }
      else if (k === 'blade') { c.moveTo(-12, 12); c.lineTo(12, -12); c.stroke(); c.lineWidth = 2.4; c.beginPath(); c.moveTo(-14, 4); c.lineTo(-4, 14); c.stroke(); }
    }), p = 0.5 + 0.5 * Math.sin(E.t * 8);
    A.glow(c, x, y, r * 1.75, this.ITEMS[k].col, 0.55 + 0.35 * p); A.stamp(c, m, x, y, r / 26);
    c.strokeStyle = 'rgba(255,255,255,' + (0.45 + 0.5 * p) + ')'; c.lineWidth = r / 11; c.beginPath(); c.arc(x, y, r, 0, 6.283); c.stroke();
  },
  draw: function (c, E) {
    if (E.state !== 'play' && this.halves) this.physics(1 / 60, E);
    var s = this, k = E.stage || 1, i; if (s._bgK !== k) { s._bg = null; s._bg = SLA.scene(k); s._bgK = k; }
    A.put(c, s._bg, -20, -20); if (!s.objs) return;
    s.halves.forEach(function (h) {
      var k = 1 - h.life / (h.max || 1), fade = Math.max(0, (k - 0.25) / 0.75); // 最初は元の色のまま離れ、そのあと色が抜けて透けていく
      c.globalAlpha = Math.max(0, 1 - fade * fade); SLA.half(c, h, fade, k); c.globalAlpha = 1;
    });
    (s.slits || []).forEach(function (q) { var a = q.life / 0.16, L = q.r * (1.75 - a * 0.6); c.globalAlpha = a; SLA.lens(c, q, L, 9 + a * 9, 'rgba(60,130,220,.55)'); SLA.lens(c, q, L, 5 + a * 6, '#fff'); c.globalAlpha = 1; });
    s.objs.forEach(function (o) {
      if (o.item) { A.soft(c, o.x + 7, o.y + 12, 32, 31, 0.32); s.drawItem(c, E, o.item, o.x, o.y, o.r); return; }
      if (o.bomb) { E.drawBomb(c, o.x, o.y, o.r, E.t); return; }
      if (o.mini) A.glow(c, o.x, o.y, o.r * 2.1, '#ffffff', 0.8);
      SLA.solid(c, o.x, o.y, o, o.r, o.rot, o.type === 'hard' ? 'steel' : '');
      if (o.type === 'hard' && o.hp < 2) { c.save(); c.translate(o.x, o.y); c.rotate(o.rot); s._crack(c, o.r, 3.4, [[-0.92, -0.26, -0.45, -0.05, -0.1, 0.1, 0.2, -0.4, 0.34, -0.74], [-0.1, 0.1, 0.12, 0.32, 0.38, 0.72], [0.2, -0.4, 0.5, -0.2]]); c.restore(); }
    });
    // ボス図形：金のわくがついた大きなかたまり
    var b = s.boss;
    if (b) {
      SLA.solid(c, b.x, b.y, b, b.r, b.rot, 'gold');
      c.save(); c.translate(b.x, b.y); c.rotate(b.rot);
      if (b.hit > 0) { c.fillStyle = 'rgba(255,255,255,' + Math.min(0.85, b.hit) + ')'; s.shape(c, b, b.r); c.fill(); }
      for (var q = 0, n = Math.floor((1 - b.hp / b.max) * 8); q < n; q++) { var qa = q * 2.4; s._crack(c, b.r, 4.5, [[Math.cos(qa) * 0.12, Math.sin(qa) * 0.12, Math.cos(qa + 0.3) * 0.38, Math.sin(qa + 0.3) * 0.38, Math.cos(qa + 0.12) * 0.55, Math.sin(qa + 0.12) * 0.55, Math.cos(qa - 0.1) * 0.85, Math.sin(qa - 0.1) * 0.85]]); } // 削れるほどひびが増える
      c.restore();
      c.strokeStyle = 'rgba(28,40,62,.5)'; c.lineWidth = 11; c.beginPath(); c.arc(b.x, b.y, b.r + 22, 0, 6.283); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 6; c.stroke();
      c.strokeStyle = '#f59a12'; c.lineWidth = 7; c.beginPath(); c.arc(b.x, b.y, b.r + 22, -Math.PI / 2, -Math.PI / 2 + 6.283 * b.hp / b.max); c.stroke(); c.strokeStyle = '#ffe488'; c.lineWidth = 2.4; c.stroke();
    }
    // 雷の線
    c.lineJoin = c.lineCap = 'round';
    (s.bolts || []).forEach(function (b, bi) {
      var r = A.rng(bi * 91 + Math.floor(E.t * 24)), a = b.life / 0.35; c.beginPath(); c.moveTo(b.x + r() * 60 - 30, E.HUD_H);
      for (var yy = E.HUD_H + 40; yy < b.y; yy += 40) c.lineTo(b.x + r() * 48 - 24, yy); c.lineTo(b.x, b.y);
      c.strokeStyle = 'rgba(255,170,20,' + a * 0.6 + ')'; c.lineWidth = 11; c.stroke(); c.strokeStyle = 'rgba(255,236,120,' + a + ')'; c.lineWidth = 6; c.stroke(); c.strokeStyle = 'rgba(255,255,255,' + a + ')'; c.lineWidth = 2.6; c.stroke(); A.glow(c, b.x, b.y, 46, '#ffe066', a);
    });
    if (s.slowT > 0) { c.fillStyle = 'rgba(120,96,240,.17)'; c.fillRect(0, 0, E.W, E.H); }
    // 効いているアイテムと残り時間
    var act = [['slow', s.slowT, 5], ['rush', s.rushT, 5], ['blade', s.bladeT, 7]].filter(function (a) { return a[1] > 0; });
    act.forEach(function (a, i) { var x = 26 + i * 44, y = E.HUD_H + 22; s.drawItem(c, E, a[0], x, y, 13); c.fillStyle = 'rgba(20,32,50,.65)'; c.fillRect(x - 16, y + 17, 32, 6); c.fillStyle = '#ffe066'; c.fillRect(x - 14, y + 18.5, 28 * a[1] / a[2], 3); });
    // 刃の軌跡：外側に色、中に磨いた刃の白、背に青い影
    if (s.trail.length > 1) {
      var tr = s.trail, big = s.bladeT > 0, run = s.colRun >= 2, w = big ? 23 : 6.5, tip = tr[tr.length - 1];
      SLA.ribbon(c, tr, function (k) { return (w + 4) * k; }, run ? 'hsla(' + s.colH + ',95%,52%,.75)' : big ? 'rgba(0,150,200,.6)' : 'rgba(40,96,170,.55)');
      SLA.ribbon(c, tr, function (k) { return w * k; }, run ? 'hsl(' + s.colH + ',100%,86%)' : big ? '#aef0ff' : '#dff0ff'); SLA.ribbon(c, tr, function (k) { return w * 0.5 * k; }, '#ffffff');
      A.glow(c, tip.x, tip.y, big ? 40 : 20, '#ffffff', 0.95);
    }
  },
  // ひび：黒い割れ目と、右下のふちの光
  _crack: function (c, r, w, L) { for (var p = 0; p < 2; p++) { c.strokeStyle = p ? 'rgba(24,18,34,.92)' : 'rgba(255,255,255,.75)'; c.lineWidth = p ? w * 0.75 : w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); L.forEach(function (l) { for (var i = 0; i < l.length; i += 2) c[i ? 'lineTo' : 'moveTo'](l[i] * r + (p ? 0 : 1.2), l[i + 1] * r + (p ? 0 : 1.2)); }); c.stroke(); } }
});
