/* 図形スラッシュ：指でなぞって、飛んでくる図形を切る。決まった数を切るとボス図形が登場し、倒すとステージクリア。全10ステージ
   図形の種類：ふつう／大きい（切ると2つに割れて、かけらも切れる）／星（切ると小さな星がはじける）／硬い（2回で割れる）
   同じ色を一筆で続けて切ると倍率アップ（色が混ざっても減点はなし）。落としてミスになるのは「ふつう・大きい・星・硬い」だけ */
var SL_PAL = [355, 45, 140, 205]; // 図形の色（赤・黄・緑・青）
/* ---- 絵（図形の立体・切り口・道具の札・背景の10か所）。遊び方には関係しない ---- */
var SLA = (function () {
  var COL = { 355: [224, 28, 50], 45: [255, 176, 0], 140: [16, 160, 70], 205: [18, 102, 224] }, PI2 = 6.2832, STEEL = [138, 152, 172], GOLD = [240, 182, 62];
  var LX = -0.6, LY = -0.8, N = 14, LIT = [], FAC = {}, WHITE = [255, 255, 255];
  for (var q = 0; q <= N; q++) { var v = q / N * 2 - 1; LIT.push(v > 0 ? 'rgba(255,255,255,' + (v * 0.72).toFixed(2) + ')' : 'rgba(10,14,40,' + (-v * 0.42).toFixed(2) + ')'); }
  function lv(l) { return Math.max(0, Math.min(N, Math.round((l + 1) / 2 * N))); }
  // 宝石の面の色：光の当たり方 0〜N の色を先に作っておく
  function fac(b) { var k = b.join(); if (FAC[k]) return FAC[k]; var a = []; for (var i = 0; i <= N; i++) { var l = i / N; a.push(A.css(l < 0.6 ? A.mul(b, 0.62 + l * 0.65) : A.mix(b, WHITE, (l - 0.6) * 1.75))); } return FAC[k] = a; }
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
      var b = COL[h] || COL[205], P = pts(sides, R, 0), k = band ? 0.72 : 1, I = pts(sides, R * k, 0), r = A.rng(sides * 7 + h + 3), g, i, j;
      if (m === 'star') { if (band) { starFace(c, P, fac(band === 'gold' ? GOLD : STEEL)); } starFace(c, I, fac(b)); return; }
      if (band) {
        var s = band === 'gold' ? GOLD : STEEL; g = c.createLinearGradient(-R, -R, R, R); [1.25, 0.85, 1.22, 0.78, 1.1].forEach(function (v, i) { g.addColorStop(i / 4, A.css(A.mul(s, v))); }); c.fillStyle = g; path(c, P, 0, 0, R); c.fill();
        for (i = 0, j = sides || 8; i < j; i++) { var a = i / j * PI2 - Math.PI / 2, d = R * (sides ? 0.85 : 0.86), rr = R * (R > 60 ? 0.035 : 0.055); c.fillStyle = 'rgba(30,36,50,.55)'; c.beginPath(); c.arc(Math.cos(a) * d + rr * 0.3, Math.sin(a) * d + rr * 0.3, rr * 1.15, 0, PI2); c.fill(); c.fillStyle = A.css(A.mix(s, WHITE, 0.6)); c.beginPath(); c.arc(Math.cos(a) * d, Math.sin(a) * d, rr * 0.8, 0, PI2); c.fill(); }
        c.strokeStyle = 'rgba(20,24,40,.65)'; c.lineWidth = R * 0.05; path(c, I, 0, 0, R * k); c.stroke();
      }
      c.save(); path(c, I, 0, 0, R * k); c.clip();
      g = c.createRadialGradient(0, 0, R * 0.1, 0, 0, R * k); g.addColorStop(0, A.css(A.mix(b, WHITE, m === 'glass' ? 0.42 : m === 'gem' ? 0.2 : 0.1))); g.addColorStop(0.65, A.css(b)); g.addColorStop(1, A.css(A.mul(b, m === 'glass' ? 0.66 : 0.86))); c.fillStyle = g; c.fillRect(-R, -R, R * 2, R * 2); c.lineCap = 'round';
      if (m === 'wood') for (i = 0; i < 8; i++) { var y = -R + R * 2 * (i + r() * 0.7) / 8; c.strokeStyle = i % 3 ? A.css(A.mul(b, 0.66), 0.3) : A.css(A.mix(b, WHITE, 0.5), 0.3); c.lineWidth = R * (0.02 + r() * 0.04); c.beginPath(); c.moveTo(-R, y); c.bezierCurveTo(-R * 0.3, y + R * 0.16 * (r() - 0.5), R * 0.1, y + (y > 0 ? 1 : -1) * R * 0.2 * r(), R, y + R * 0.1 * (r() - 0.5)); c.stroke(); }
      if (m === 'marble') for (i = 0; i < 5; i++) { var x0 = -R + r() * R * 2, y0 = -R, w = i < 4; c.strokeStyle = w ? 'rgba(255,255,255,' + (0.2 + r() * 0.22) + ')' : A.css(A.mul(b, 0.5), 0.3); c.lineWidth = R * (w ? 0.025 + r() * 0.07 : 0.025); c.beginPath(); c.moveTo(x0, y0); for (j = 0; j < 7; j++) { x0 += (r() - 0.35) * R * 0.5; y0 += R * 0.33; c.lineTo(x0, y0); } c.stroke(); }
      if (m === 'glass') { c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = R * 0.1; c.beginPath(); c.arc(0, 0, R * 0.68, 0.5, 1.9); c.stroke(); c.fillStyle = 'rgba(255,255,255,.45)'; for (i = 0; i < 4; i++) { c.beginPath(); c.arc((r() - 0.5) * R * 1.1, (r() - 0.5) * R * 1.1, R * (0.015 + r() * 0.03), 0, PI2); c.fill(); } }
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
    if (m === 'star') { if (band) { starFace(c, P, fac(bc)); P = pts(o.sides, r * 0.72, rot); } starFace(c, P, fac(b)); }
    else {
      A.stamp(c, face(m, o.sides || 0, o.h, band || '', R), 0, 0, r / R, rot);
      if (!o.sides) A.stamp(c, disc(), 0, 0, r / 50);
      else { if (band) bevel(c, P, 0.9); else if (m === 'gem') crown(c, P); else bevel(c, P, m === 'wood' ? 0.85 : 0.82); var ir = r * Math.cos(Math.PI / o.sides) * (band ? 0.68 : 0.9); A.stamp(c, gloss(), -ir * 0.3, -ir * 0.4, ir / 30, -0.6, 0.75); }
    }
    if (band) { P = pts(o.sides, r * 0.72, rot); c.lineJoin = 'round'; c.strokeStyle = 'rgba(16,20,38,.85)'; c.lineWidth = Math.max(1.4, r * 0.045); path(c, P, 0, 0, r * 0.72); c.stroke(); }
    c.lineJoin = 'round'; c.strokeStyle = A.css(A.mul(bc, band === 'gold' ? 0.28 : 0.3)); c.lineWidth = Math.max(1.6, Math.min(3.4, r * 0.075)); path(c, pts(o.sides, r - 0.4, rot), 0, 0, r - 0.4); c.stroke();
    c.restore();
  }
  // 中心から見た、ある角度でのふちまでの長さ
  function rad(sides, r, a) { if (!sides) return r; var st = sides === 'star', n = st ? 10 : sides, d = PI2 / n, u = (((a + Math.PI / 2) % PI2) + PI2) % PI2, i = Math.floor(u / d), f = u - i * d, r1 = st ? (i % 2 ? r * 0.48 : r * 1.12) : r, r2 = st ? (i % 2 ? r * 1.12 : r * 0.48) : r; return r1 * r2 * Math.sin(d) / (r1 * Math.sin(f) + r2 * Math.sin(d - f)); }
  function halfPath(o, a0) { // 切り口の角度 a0 から半周ぶんの形
    var p = [], n = o.sides === 'star' ? 10 : o.sides || 24, d = PI2 / n, add = function (a) { var k = rad(o.sides, o.r, a); p.push(Math.cos(a) * k, Math.sin(a) * k); };
    add(a0); for (var i = Math.ceil((a0 + Math.PI / 2 + 0.001) / d), e = a0 + Math.PI; i * d - Math.PI / 2 < e - 0.001; i++) add(i * d - Math.PI / 2 + 1e-5); add(e); return p;
  }
  // 切れた半分：表の面と、そこに開いて見える切り口
  function half(c, h, fade, k) {
    var o = h.o, m = mat(o), hard = o.type === 'hard', j, a = h.rel + (h.side > 0 ? 0 : Math.PI), p = h._p || (h._p = halfPath(o, a)), R = size(o.r), t = Math.min(8, o.r * 0.17), b = col(o), w = o.r * 0.2 * Math.min(1, k * 9), ink = A.css(A.mix(A.mul(hard ? STEEL : b, 0.32), [150, 160, 176], fade));
    c.save(); c.translate(h.x + t * 0.3, h.y + t * 0.7); c.rotate(h.rot); c.fillStyle = ink; path(c, p, 0, 0, 0); c.fill(); c.restore();
    c.save(); c.translate(h.x, h.y); c.rotate(h.rot);
    // 切り口：白く光る面
    c.save(); c.rotate(a); var x0 = -rad(o.sides, o.r, a + Math.PI), x1 = rad(o.sides, o.r, a); c.fillStyle = '#ffffff'; c.strokeStyle = ink; c.lineWidth = 1.6; j = Math.min(o.r * 0.14, w); c.beginPath(); c.moveTo(x0, 0); c.lineTo(x0 + j, -w); c.lineTo(x1 - j, -w); c.lineTo(x1, 0); c.closePath(); c.fill(); c.stroke(); c.restore();
    path(c, p, 0, 0, 0); if (fade < 1) { c.save(); c.clip(); A.stamp(c, face(m, o.sides || 0, o.h, hard ? 'steel' : '', R), 0, 0, o.r / R); if (!o.sides) { c.rotate(-h.rot); A.stamp(c, disc(), 0, 0, o.r / 50); } c.restore(); }
    if (fade > 0) { path(c, p, 0, 0, 0); c.fillStyle = 'rgba(226,232,240,' + fade + ')'; c.fill(); }
    path(c, p, 0, 0, 0); c.strokeStyle = ink; c.lineWidth = 1.6; c.lineJoin = 'round'; c.stroke();
    c.rotate(a); c.strokeStyle = '#ffffff'; c.lineWidth = 4; c.beginPath(); c.moveTo(x0, 0); c.lineTo(x1, 0); c.stroke(); c.restore();
  }
  // 刃の軌跡・一閃：先へ向かって細くなる1枚の面
  function ribbon(c, tr, wf, style) {
    var n = tr.length, up = [], dn = [], i; if (n < 2) return;
    for (i = 0; i < n; i++) { var a = tr[Math.max(0, i - 1)], b = tr[Math.min(n - 1, i + 1)], dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1, w = wf(i / (n - 1)); up.push(tr[i].x - dy / l * w, tr[i].y + dx / l * w); dn.push(tr[i].x + dy / l * w, tr[i].y - dx / l * w); }
    c.fillStyle = style; c.beginPath(); for (i = 0; i < n; i++) c[i ? 'lineTo' : 'moveTo'](up[i * 2], up[i * 2 + 1]); for (i = n - 1; i >= 0; i--) c.lineTo(dn[i * 2], dn[i * 2 + 1]); c.closePath(); c.fill();
  }
  function lens(c, q, L, w, s) { var x = Math.cos(q.ang), y = Math.sin(q.ang); c.fillStyle = s; c.beginPath(); c.moveTo(q.x - x * L, q.y - y * L); c.quadraticCurveTo(q.x - y * w, q.y + x * w, q.x + x * L, q.y + y * L); c.quadraticCurveTo(q.x + y * w, q.y - x * w, q.x - x * L, q.y - y * L); c.fill(); }
  // アイテム（取る物）：図形にない藍むらさきの円盤に、金の太いふちと白い記号。細い輪がアイテムごとの色
  function medal(kind, colr, sym) { return A.spr('slashit' + kind, 64, 68, function (c) { c.fillStyle = '#3a2408'; c.beginPath(); c.arc(0.8, 2.4, 26.4, 0, PI2); c.fill(); var g = c.createLinearGradient(-16, -20, 16, 22); g.addColorStop(0, '#ffeb9a'); g.addColorStop(0.45, '#ffc62e'); g.addColorStop(1, '#f0a010'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 26, 0, PI2); c.fill(); c.strokeStyle = '#5a3600'; c.lineWidth = 1.8; c.beginPath(); c.arc(0, 0, 25.6, 0, PI2); c.stroke(); c.fillStyle = '#1d1450'; c.beginPath(); c.arc(0, 0, 21, 0, PI2); c.fill(); g = c.createLinearGradient(-8, -20, 8, 20); g.addColorStop(0, '#6a4fe0'); g.addColorStop(1, '#3a249c'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 19.6, 0, PI2); c.fill(); c.strokeStyle = colr; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 18.4, 0, PI2); c.stroke(); c.lineCap = c.lineJoin = 'round'; c.save(); c.translate(0.8, 1.6); sym(c, 'rgba(14,8,50,.7)'); c.restore(); sym(c, '#fff'); }); }

  /* ---- 背景：面ごとの場所（2026-12-22 見やすさ直し） ----
     図形は画面全体を飛ぶので、まん中は大きな空か壁だけ（なめらかな淡い色）。柱・棚・木などは画面の端と下、遠くの物は淡い影絵にする */
  function lin(c, x0, y0, x1, y1, cs) { var g = c.createLinearGradient(x0, y0, x1, y1); cs.forEach(function (s, i) { g.addColorStop(i / (cs.length - 1), s); }); return g; }
  function pl(c, p, s) { c.fillStyle = s; c.beginPath(); for (var i = 0; i < p.length; i += 2) c[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]); c.closePath(); c.fill(); }
  function wall(c, cs) { c.fillStyle = lin(c, 0, 90, 0, 720, cs); c.fillRect(-20, -20, 460, 760); }
  function puff(c, x, y, rx, ry, colr, a) { var b = A.hex(colr), g; c.save(); c.translate(x, y); c.scale(1, ry / rx); g = c.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, A.css(b, a)); g.addColorStop(0.5, A.css(b, a * 0.55)); g.addColorStop(1, A.css(b, 0)); c.fillStyle = g; c.fillRect(-rx, -rx, rx * 2, rx * 2); c.restore(); }
  function hill(c, y, amp, colr, m, seed, size) { c.beginPath(); c.moveTo(-20, 740); for (var x = -20; x <= 440; x += 4) c.lineTo(x, y - (A.fbm((x + 20) / size, 0.5, seed, 3) - 0.5) * 2 * amp); c.lineTo(440, 740); c.closePath(); c.fillStyle = lin(c, 0, y - amp, 0, y + 90, [colr, m]); c.fill(); }
  // 端に立つ柱・梁（丸みのある淡い木や石）
  function post(c, x, y, w, h, colr) { var b = A.hex(colr), v = h > w; c.fillStyle = 'rgba(60,70,100,.07)'; c.fillRect(x + (v ? 5 : 0), y + (v ? 0 : 6), w, h); c.fillStyle = lin(c, x, y, v ? x + w : x, v ? y : y + h, [A.css(A.mix(b, WHITE, 0.35)), A.css(b), A.css(A.mul(b, 0.9))]); c.fillRect(x, y, w, h); }
  // 奥へのびる床：線はごくうすく
  function floor(c, y0, cs, n, cross) { c.fillStyle = lin(c, 0, y0, 0, 730, cs); c.fillRect(-20, y0, 460, 740 - y0); c.strokeStyle = 'rgba(90,70,70,.1)'; c.lineWidth = 1.2; c.beginPath(); for (var i = -n; i <= n; i++) { c.moveTo(210 + i * 30, y0); c.lineTo(210 + i * 48, 740); } if (cross) [0.24, 0.58].forEach(function (k) { c.moveTo(-20, y0 + (740 - y0) * k); c.lineTo(440, y0 + (740 - y0) * k); }); c.stroke(); c.fillStyle = lin(c, 0, y0, 0, y0 + 12, ['rgba(70,70,100,.12)', 'rgba(70,70,100,0)']); c.fillRect(-20, y0, 460, 12); }
  // 窓からの光（ななめの明るい帯）
  function beam(c, x, w, a) { c.fillStyle = lin(c, 0, 100, 0, 680, ['rgba(255,255,255,' + a + ')', 'rgba(255,255,255,0)']); c.beginPath(); c.moveTo(x, 90); c.lineTo(x + w, 90); c.lineTo(x + w + 190, 690); c.lineTo(x + 150, 690); c.closePath(); c.fill(); }
  function column(c, x, w, y0, y1, colr, cap) { var b = A.hex(colr); post(c, x, y0, w, y1 - y0, colr); for (var i = 1; i < 5; i++) { c.fillStyle = 'rgba(90,90,120,.07)'; c.fillRect(x + w * i / 5, y0, 2, y1 - y0); } [y0, y1 - 14].forEach(function (y) { c.fillStyle = cap || A.css(A.mul(b, 0.97)); E.rr(c, x - 6, y, w + 12, 14, 3); c.fill(); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(x - 4, y + 2, w + 8, 2.5); }); }
  var SC = [
    function (c) { // 1 朝の光が入る道場：しっくいの広い壁
      wall(c, ['#e6ecee', '#eff1ee', '#eceae4']); beam(c, 40, 74, 0.6); beam(c, 150, 74, 0.55); beam(c, 260, 60, 0.45);
      [-20, 392].forEach(function (x) { c.fillStyle = '#f7f6f0'; c.fillRect(x, 116, 48, 520); c.fillStyle = 'rgba(178,156,128,.45)'; for (var i = 0; i < 9; i++) c.fillRect(x, 130 + i * 62, 48, 2); c.fillRect(x + 23, 116, 2, 520); }); post(c, 28, 110, 11, 536, '#dac8b0'); post(c, 381, 110, 11, 536, '#dac8b0'); post(c, -20, 96, 460, 20, '#d3bfa4');
      floor(c, 644, ['#e2d3bd', '#eadfce'], 9, 0); post(c, -20, 636, 460, 9, '#d3bfa4'); beam(c, 90, 60, 0.12);
    },
    function (c) { // 2 宝石職人の仕事場：うすい藤色の壁、棚は上のはし、作業台は下
      wall(c, ['#e2e3ef', '#ecebf3', '#efeaee']); beam(c, 60, 90, 0.5); beam(c, 190, 90, 0.42); c.fillStyle = lin(c, 0, 170, 0, 420, ['#cfe4f3', '#e9f3f3']); c.fillRect(-20, 176, 52, 250); post(c, 30, 168, 8, 266, '#d8c6b8'); post(c, -20, 168, 58, 8, '#d8c6b8'); post(c, -20, 426, 64, 10, '#d8c6b8'); post(c, -20, 296, 50, 5, '#d8c6b8');
      post(c, 300, 148, 140, 9, '#d5c3b6'); [[316, 26], [342, 34], [368, 24], [394, 32]].forEach(function (p, i) { c.fillStyle = ['#d3dfe8', '#dcd5e8', '#dfe5dc', '#e8dcdc'][i]; E.rr(c, p[0] - 9, 148 - p[1], 18, p[1], 5); c.fill(); c.fillStyle = 'rgba(255,255,255,.6)'; c.fillRect(p[0] - 6, 152 - p[1], 3, p[1] - 9); });
      c.fillStyle = lin(c, 0, 652, 0, 740, ['#dccabd', '#e6d9d0']); c.fillRect(-20, 652, 460, 90); post(c, -20, 646, 460, 9, '#d2beb0'); c.fillStyle = '#d5dbe2'; E.rr(c, 66, 672, 288, 70, 9); c.fill(); c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 1.4; c.setLineDash([6, 4]); E.rr(c, 73, 679, 274, 70, 7); c.stroke(); c.setLineDash([]);
    },
    function (c) { // 3 日の当たる石の神殿：柱は両はし、まん中は空
      wall(c, ['#c9e0f0', '#dfecf2', '#f3f0e8', '#f1ece2']); puff(c, 300, 190, 220, 200, '#fff8e0', 0.7); A.cloud(c, 130, 230, 44, 0.4); A.cloud(c, 290, 380, 32, 0.32); hill(c, 588, 20, '#cfdedd', '#e6ece6', 8, 120); hill(c, 622, 10, '#c6d8cd', '#dfe7da', 3, 70);
      column(c, -8, 38, 112, 652, '#e6dfd6'); column(c, 390, 38, 112, 652, '#e6dfd6'); post(c, -20, 92, 460, 22, '#e2dacf'); for (var i = 0; i < 3; i++) { c.fillStyle = lin(c, 0, 650 + i * 28, 0, 680 + i * 28, ['#f0ebe3', '#ddd5ca']); c.fillRect(-20, 650 + i * 28, 460, 32); }
    },
    function (c) { // 4 雪山を望む木の広間：大きな窓の向こうの淡い山
      wall(c, ['#c6dcef', '#dbe8f3', '#edf3f8', '#f2f5f9']); puff(c, 110, 210, 190, 170, '#fffaf0', 0.7);
      [[128, 440, 190], [318, 474, 170], [222, 516, 120]].forEach(function (p) { var x = p[0], y = p[1], w = p[2]; pl(c, [x, y, x + w * 0.16, y + w * 0.24, x + w * 0.3, y + w * 0.36, x + w * 0.8, y + w * 1.3, x - w * 0.8, y + w * 1.3, x - w * 0.28, y + w * 0.4, x - w * 0.13, y + w * 0.2], lin(c, 0, y, 0, y + w, ['#c3d4e6', '#e4ecf4'])); pl(c, [x, y, x + w * 0.16, y + w * 0.24, x + w * 0.07, y + w * 0.3, x, y + w * 0.22, x - w * 0.07, y + w * 0.32, x - w * 0.13, y + w * 0.2], 'rgba(255,255,255,.75)'); });
      for (var i = 0; i < 15; i++) { var x = 6 + i * 29, h = 26 + (i * 13) % 20; pl(c, [x, 646 - h, x + h * 0.3, 648, x - h * 0.3, 648], '#c0d2dc'); } hill(c, 650, 6, '#f1f5f9', '#e6edf4', 6, 100); post(c, -20, 104, 38, 640, '#d3c0ad'); post(c, 402, 104, 38, 640, '#d3c0ad'); post(c, -20, 94, 460, 22, '#cbb7a3'); post(c, -20, 694, 460, 14, '#cbb7a3'); c.fillStyle = '#dccbb9'; c.fillRect(-20, 708, 460, 40);
    },
    function (c) { // 5 朝もやの竹林：竹は両はしに、まん中は光るもや
      wall(c, ['#dbecdf', '#e9f3e6', '#f4f7ea', '#e9f1df']); puff(c, 214, 300, 230, 330, '#fffef2', 0.8); [[22, 0.3, 7, '#c6dfc6'], [16, 0.6, 11, '#b5d5b4'], [10, 0.85, 15, '#a4c9a2']].forEach(function (L, k) { for (var i = 0; i < L[0]; i++) { var s = i % 2 ? 1 : -1, d = (i >> 1) / (L[0] / 2), x = 210 + s * (222 - d * [150, 90, 46][k] - (i * 7 % 9)), w = L[2], a = L[1] * (1 - d * 0.6), b = A.hex(L[3]); c.fillStyle = lin(c, x - w / 2, 0, x + w / 2, 0, [A.css(A.mix(b, WHITE, 0.3), a), A.css(b, a), A.css(A.mul(b, 0.92), a)]); c.fillRect(x - w / 2, 80, w, 570); for (var y = 110 + i * 29 % 70; y < 640; y += 76) { c.fillStyle = 'rgba(110,150,110,' + a * 0.4 + ')'; c.fillRect(x - w / 2, y, w, 1.8); } } });
      puff(c, 210, 640, 300, 90, '#f6f9ec', 0.9); hill(c, 664, 6, '#cfe2c0', '#dbe9cd', 6, 90); pl(c, [184, 662, 236, 662, 300, 740, 110, 740], '#ebe9dc'); [[352, 690]].forEach(function (p) { var x = p[0], y = p[1]; c.fillStyle = '#ccd2c8'; c.fillRect(x - 15, y - 8, 30, 10); c.fillRect(x - 5, y - 34, 10, 28); c.fillRect(x - 13, y - 54, 26, 22); c.fillStyle = '#fbf3d2'; c.fillRect(x - 6, y - 49, 12, 12); pl(c, [x - 22, y - 52, x, y - 70, x + 22, y - 52], '#c0c8bd'); });
    },
    function (c) { // 6 大理石の石切り場：石は下のほうに低く
      wall(c, ['#c5e0f0', '#dcecf4', '#eff4f4', '#eeeee8']); puff(c, 90, 190, 200, 180, '#fffbea', 0.75); A.cloud(c, 310, 220, 46, 0.4); A.cloud(c, 150, 360, 32, 0.32); hill(c, 566, 24, '#cfdde1', '#e6ecec', 12, 110);
      c.strokeStyle = '#c9d2d8'; c.lineWidth = 5; c.beginPath(); c.moveTo(404, 520); c.lineTo(404, 420); c.lineTo(330, 436); c.stroke(); c.lineWidth = 1.6; c.beginPath(); c.moveTo(336, 436); c.lineTo(336, 462); c.stroke();
      [[-20, 566, 118], [322, 522, 120], [72, 606, 96], [246, 594, 110], [150, 634, 120]].forEach(function (b) { var d = 16; pl(c, [b[0], b[1], b[0] + d, b[1] - d, b[0] + b[2] + d, b[1] - d, b[0] + b[2], b[1]], '#fafbfb'); c.fillStyle = lin(c, 0, b[1], 0, 690, ['#e9edf0', '#dde3e8']); c.fillRect(b[0], b[1], b[2], 690 - b[1]); pl(c, [b[0] + b[2], b[1], b[0] + b[2] + d, b[1] - d, b[0] + b[2] + d, 690, b[0] + b[2], 690], '#cfd8df'); c.strokeStyle = 'rgba(150,165,180,.28)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(b[0] + b[2] * 0.3, b[1]); c.lineTo(b[0] + b[2] * 0.42, b[1] + 26); c.lineTo(b[0] + b[2] * 0.38, b[1] + 54); c.moveTo(b[0], b[1] + 40); c.lineTo(b[0] + b[2], b[1] + 40); c.stroke(); });
      c.fillStyle = lin(c, 0, 672, 0, 740, ['#e6e2d8', '#efece4']); c.fillRect(-20, 676, 460, 70);
    },
    function (c) { // 7 刀鍛冶の工房：広い土かべ、炉は左下、道具は上のはし
      wall(c, ['#e2dee0', '#ebe7e6', '#efe7e1', '#ebdfd6']); beam(c, 170, 80, 0.45); beam(c, 280, 70, 0.4); puff(c, 40, 640, 210, 190, '#ffd9b0', 0.6);
      post(c, 270, 122, 170, 7, '#cfc2bc'); [292, 318, 344, 370, 396].forEach(function (x, i) { c.fillStyle = '#cdcbd1'; c.fillRect(x - 2, 128, 4, 34 + i % 3 * 8); if (i % 2) { E.rr(c, x - 9, 158 + i % 3 * 8, 18, 11, 2); c.fill(); } else pl(c, [x - 2, 162 + i % 3 * 8, x + 2, 162 + i % 3 * 8, x, 176 + i % 3 * 8], '#cdcbd1'); });
      c.fillStyle = lin(c, 0, 672, 0, 740, ['#ddd2cb', '#e6ddd6']); c.fillRect(-20, 672, 460, 70); c.fillStyle = lin(c, 0, 556, 0, 700, ['#d6cbc6', '#cdc0ba']); pl(c, [-20, 540, 74, 540, 112, 580, 112, 698, -20, 698], c.fillStyle); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(-20, 578, 132, 3); c.fillStyle = '#b79f97'; c.beginPath(); c.arc(42, 646, 38, Math.PI, 0); c.lineTo(80, 690); c.lineTo(4, 690); c.closePath(); c.fill(); puff(c, 42, 678, 44, 30, '#ffc98c', 0.95); c.fillStyle = '#cbbdb6'; c.fillRect(-20, 688, 140, 12);
      A.soft(c, 344, 712, 56, 9, 0.16); c.fillStyle = '#cdb8a6'; E.rr(c, 322, 682, 46, 32, 3); c.fill(); c.fillStyle = '#c0c4cd'; c.fillRect(332, 664, 26, 20); pl(c, [306, 646, 384, 646, 384, 666, 312, 666, 284, 652], '#c8ccd5');
    },
    function (c) { // 8 海を見おろす白いテラス：空が大きく、海と手すりは下
      wall(c, ['#b9ddf4', '#d3eaf6', '#eaf5f7', '#f2f4f0']); puff(c, 320, 190, 220, 200, '#fffbe8', 0.75); A.cloud(c, 104, 214, 52, 0.45); A.cloud(c, 262, 356, 38, 0.36); hill(c, 570, 10, '#c4dbe3', '#d9e9ec', 9, 70); c.fillStyle = lin(c, 0, 580, 0, 660, ['#d3ebf0', '#b9dee8']); c.fillRect(-20, 580, 460, 90); c.fillStyle = 'rgba(255,255,255,.45)'; for (var i = 0; i < 14; i++) c.fillRect((i * 83) % 420, 588 + i * 5, 24 + i % 4 * 8, 1.4); [[96, 602, 13], [304, 594, 9]].forEach(function (b) { var x = b[0], y = b[1], s = b[2]; pl(c, [x - 1, y - s * 1.7, x - 1, y - 2, x + s * 0.85, y - 2], '#fbfdfd'); pl(c, [x - 3, y - s * 1.4, x - 3, y - 2, x - s * 0.6, y - 2], '#f1f6f7'); pl(c, [x - s * 0.8, y, x + s * 0.8, y, x + s * 0.5, y + s * 0.34, x - s * 0.5, y + s * 0.34], '#cbbcae'); });
      for (i = 0; i < 14; i++) { var x = -6 + i * 34; c.fillStyle = lin(c, x - 8, 0, x + 8, 0, ['#fbfbf9', '#dfe3e6']); c.fillRect(x - 4, 648, 8, 44); c.beginPath(); c.ellipse(x, 672, 8, 12, 0, 0, PI2); c.fill(); } post(c, -20, 640, 460, 11, '#f3f3ef'); post(c, -20, 688, 460, 9, '#eeeeea'); c.fillStyle = '#efe9df'; c.fillRect(-20, 697, 460, 50);
    },
    function (c) { // 9 もみじの庭と縁側：葉は上のすみ、庭は下のほうに淡く
      var r = A.rng(6), i; wall(c, ['#d9e6ee', '#e9eff0', '#f7f1e8', '#f3ebdf']); puff(c, 210, 330, 260, 220, '#fffaf0', 0.6); hill(c, 580, 22, '#dfd5cf', '#eee6dd', 17, 100); [[30, 618, 60], [120, 612, 40], [318, 614, 46], [398, 620, 62]].forEach(function (p, k) { for (i = 0; i < 9; i++) { c.fillStyle = k % 2 ? '#edd9bf' : '#ecccb9'; c.beginPath(); c.arc(p[0] + (r() - 0.5) * p[2] * 1.3, p[1] - r() * p[2] * 0.6, p[2] * 0.28, 0, PI2); c.fill(); } }); hill(c, 630, 5, '#dce0c6', '#e4e4d0', 5, 90); c.fillStyle = '#d3e3e6'; c.beginPath(); c.ellipse(216, 656, 104, 13, 0, 0, PI2); c.fill();
      [[-1, 0], [1, 420]].forEach(function (s) { c.strokeStyle = '#d6c4b8'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(s[1] + s[0] * 20, 110); c.quadraticCurveTo(s[1] - s[0] * 26, 130, s[1] - s[0] * 62, 172); c.stroke(); for (i = 0; i < 46; i++) { var d = r(), x = s[1] - s[0] * (d * 86 - 14), y = 98 + r() * (104 - d * 60); c.save(); c.translate(x, y); c.rotate(r() * 6); c.fillStyle = ['#efc7ad', '#f0d5b4', '#ebbba6'][i % 3]; c.globalAlpha = 0.8; E.starPath(c, 0, 0, 7 + r() * 4); c.fill(); c.restore(); } });
      floor(c, 678, ['#dfcdbb', '#e8dacb'], 9, 0); post(c, -20, 672, 460, 8, '#d2bda9');
    },
    function (c) { // 10 雲の上の金の宮殿：柱は両はし、雲は下
      wall(c, ['#c4d9f3', '#dbe4f5', '#f0e9f2', '#fbf1e4']); puff(c, 210, 520, 300, 230, '#fff6de', 0.85); for (var i = 0; i < 7; i++) { var a = Math.PI + 0.32 + i * 0.4; pl(c, [210, 600, 210 + Math.cos(a) * 620, 600 + Math.sin(a) * 620, 210 + Math.cos(a + 0.17) * 620, 600 + Math.sin(a + 0.17) * 620], 'rgba(255,255,255,.13)'); }
      c.fillStyle = '#dcd5e6'; [[210, 26, 66], [176, 16, 44], [244, 16, 44], [150, 14, 28], [270, 14, 28]].forEach(function (t) { c.fillRect(t[0] - t[1] / 2, 640 - t[2], t[1], t[2]); c.beginPath(); c.arc(t[0], 640 - t[2], t[1] * 0.56, Math.PI, 0); c.fill(); c.fillRect(t[0] - 1, 640 - t[2] - t[1], 2, t[1]); }); c.fillRect(142, 620, 136, 22);
      var r = A.rng(4); for (i = 0; i < 26; i++) { var k = i / 26, y = 636 + k * 88, x = -10 + r() * 440, s = 30 + k * 26; puff(c, x, y + s * 0.3, s * 1.8, s * 0.8, '#d9d3ea', 0.55); puff(c, x - 4, y - 4, s * 1.6, s * 0.8, '#ffffff', 0.92); }
      column(c, -12, 36, 118, 676, '#ece6e0', '#e6d2a2'); column(c, 396, 36, 118, 676, '#ece6e0', '#e6d2a2'); post(c, -20, 92, 460, 18, '#ece4dc'); post(c, -20, 110, 460, 9, '#e4cf9c');
    }
  ];
  function scene(n) { return A.layer(460, 760, function (c) { c.translate(20, 20); SC[(n - 1) % 10](c); }); }
  // 切った時の粒と輪（engine が描く）をひかえめにする。数・動き・寿命はそのまま
  function calmFx(E) {
    E.parts.forEach(function (p, i) { if (p._v || p.sq) return; p._v = 1; p.s *= i % 2 ? 0 : 0.6; });
    E.rings.forEach(function (r) { if (r._v) return; r._v = 1; if (r.max < 70) r.c = '#ffffff'; });
  }
  return { solid: solid, half: half, ribbon: ribbon, lens: lens, medal: medal, scene: scene, calmFx: calmFx };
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
  // アイテムの絵：光る円盤に白い記号
  drawItem: function (c, E, k, x, y, r) {
    var m = SLA.medal(k, this.ITEMS[k].col, function (c, ink) {
      c.strokeStyle = c.fillStyle = ink; c.lineWidth = 3.6; c.beginPath();
      if (k === 'slow') { c.arc(0, 0, 12, 0, 6.283); c.moveTo(0, 0); c.lineTo(0, -8); c.moveTo(0, 0); c.lineTo(6, 3); c.stroke(); }
      else if (k === 'rush') { for (var i = 0; i < 3; i++) { c.moveTo(-12 + i * 9, -9); c.lineTo(-4 + i * 9, 0); c.lineTo(-12 + i * 9, 9); } c.stroke(); }
      else if (k === 'bolt') { c.moveTo(3, -15); c.lineTo(-8, 2); c.lineTo(0, 2); c.lineTo(-3, 15); c.lineTo(8, -2); c.lineTo(0, -2); c.closePath(); c.fill(); }
      else if (k === 'heart') { c.moveTo(0, 12); c.bezierCurveTo(-20, -2, -13, -15, -5.5, -12); c.bezierCurveTo(-2, -11, 0, -8, 0, -6); c.bezierCurveTo(0, -8, 2, -11, 5.5, -12); c.bezierCurveTo(13, -15, 20, -2, 0, 12); c.fill(); }
      else if (k === 'blade') { c.moveTo(-12, 12); c.lineTo(12, -12); c.stroke(); c.lineWidth = 2.4; c.beginPath(); c.moveTo(-14, 4); c.lineTo(-4, 14); c.stroke(); }
    }), p = 0.5 + 0.5 * Math.sin(E.t * 4);
    A.glow(c, x, y, r * 1.8, '#ffc52e', 0.8 + 0.2 * p); A.stamp(c, m, x, y, r / 26);
  },
  draw: function (c, E) {
    if (E.state !== 'play' && this.halves) this.physics(1 / 60, E);
    var s = this, k = E.stage || 1, i; if (s._bgK !== k) { s._bg = null; s._bg = SLA.scene(k); s._bgK = k; }
    A.put(c, s._bg, -20, -20); SLA.calmFx(E); if (!s.objs) return;
    s.halves.forEach(function (h) {
      var k = 1 - h.life / (h.max || 1), fade = E.clamp((k - 0.08) / 0.3, 0, 1), go = E.clamp((k - 0.38) / 0.6, 0, 1); // 切れた瞬間だけ元の色。すぐ色が抜けて白くなり、透けて消える（切っていない図形だけが色つきで残る）
      c.globalAlpha = 1 - go; SLA.half(c, h, fade, k); c.globalAlpha = 1;
    });
    (s.slits || []).forEach(function (q) { var a = q.life / 0.16, L = q.r * (1.75 - a * 0.6); c.globalAlpha = a; SLA.lens(c, q, L, 9 + a * 9, 'rgba(60,130,220,.55)'); SLA.lens(c, q, L, 5 + a * 6, '#fff'); c.globalAlpha = 1; });
    s.objs.forEach(function (o) {
      if (o.item) { A.soft(c, o.x + 7, o.y + 12, 32, 31, 0.32); s.drawItem(c, E, o.item, o.x, o.y, o.r); return; }
      if (o.bomb) { E.drawBomb(c, o.x, o.y, o.r, E.t); return; }
            SLA.solid(c, o.x, o.y, o, o.r, o.rot, o.type === 'hard' ? 'steel' : '');
      if (o.type === 'hard' && o.hp < 2) { c.save(); c.translate(o.x, o.y); c.rotate(o.rot); s.shape(c, o, o.r); c.clip(); s._crack(c, o.r, 3.4, [[-0.92, -0.26, -0.45, -0.05, -0.1, 0.1, 0.2, -0.4, 0.34, -0.74], [-0.1, 0.1, 0.12, 0.32, 0.38, 0.72], [0.2, -0.4, 0.5, -0.2]]); c.restore(); }
    });
    // ボス図形：金のわくがついた大きなかたまり
    var b = s.boss;
    if (b) {
      SLA.solid(c, b.x, b.y, b, b.r, b.rot, 'gold');
      c.save(); c.translate(b.x, b.y); c.rotate(b.rot);
      if (b.hit > 0) { c.fillStyle = 'rgba(255,255,255,' + Math.min(0.85, b.hit) + ')'; s.shape(c, b, b.r); c.fill(); }
      s.shape(c, b, b.r); c.clip();
      for (var q = 0, n = Math.floor((1 - b.hp / b.max) * 8); q < n; q++) { var qa = q * 2.4; s._crack(c, b.r, 4.5, [[Math.cos(qa) * 0.12, Math.sin(qa) * 0.12, Math.cos(qa + 0.3) * 0.38, Math.sin(qa + 0.3) * 0.38, Math.cos(qa + 0.12) * 0.55, Math.sin(qa + 0.12) * 0.55, Math.cos(qa - 0.1) * 0.85, Math.sin(qa - 0.1) * 0.85]]); } // 削れるほどひびが増える
      c.restore();
      c.strokeStyle = 'rgba(24,32,56,.9)'; c.lineWidth = 12; c.beginPath(); c.arc(b.x, b.y, b.r + 22, 0, 6.283); c.stroke(); c.strokeStyle = '#8a93a8'; c.lineWidth = 7; c.stroke();
      c.strokeStyle = '#ff9a0a'; c.lineWidth = 7; c.beginPath(); c.arc(b.x, b.y, b.r + 22, -Math.PI / 2, -Math.PI / 2 + 6.283 * b.hp / b.max); c.stroke(); c.strokeStyle = '#ffe488'; c.lineWidth = 2.4; c.stroke();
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
