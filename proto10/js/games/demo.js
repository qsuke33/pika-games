/* ビル解体屋（試作・1面）
   柱に爆薬をしかけ、爆発の順番（1・2・3）を決めてビルをたたむ。となりの家に当てず、屋上の古い鐘を割らずに下ろす。
   建物は点と棒のつながりを計算して倒している。乱数を使わないので、同じしかけ方なら必ず同じ倒れ方になる。 */
(function () {
  'use strict';
  var GY = 640, X0 = 154, BW = 52, FH = 38, NC = 3, NF = 7, MAXC = 6, LINE = GY - 102, LX = 88, RX = 330, DELAY = 0.75, BREAK = 250, PALY = 660;
  var S, bg, panels, plan = {}, sel = 1;
  var BTN = [1, 2, 3].map(function (n, i) { return { x: 12 + i * 62, y: 664, w: 56, h: 46, n: n }; }), GO = { x: 262, y: 662, w: 146, h: 50 }, CLR = { x: 202, y: 664, w: 52, h: 46 };
  /* ---- 建物の計算 ---- */
  function make() {
    var P = [], L = [], i, j, id = function (i, j) { return j * NC + i; };
    for (j = 0; j <= NF; j++) for (i = 0; i < NC; i++) P.push({ x: X0 + i * BW, y: GY - j * FH, px: X0 + i * BW, py: GY - j * FH, m: 1, r: 8, fix: j === 0 });
    function ln(a, b, k, lim, o) { var q = { a: a, b: b, d: Math.hypot(P[a].x - P[b].x, P[a].y - P[b].y), k: k, lim: lim, on: true }; for (var z in o || {}) q[z] = o[z]; L.push(q); return q; }
    for (j = 0; j <= NF; j++) for (i = 0; i + 1 < NC; i++) if (j) ln(id(i, j), id(i + 1, j), 1, 0.35, { t: 'beam' });
    for (j = 0; j < NF; j++) { for (i = 0; i < NC; i++) ln(id(i, j), id(i, j + 1), 1, 0.13, { t: 'col', c: i, f: j }); for (i = 0; i + 1 < NC; i++) { ln(id(i, j), id(i + 1, j + 1), 0.9, 0.085, { t: 'br', c: i, f: j }); ln(id(i + 1, j), id(i, j + 1), 0.9, 0.085, { t: 'br', c: i, f: j }); } }
    var b = P.length; P.push({ x: X0 + BW, y: GY - NF * FH - 26, px: X0 + BW, py: GY - NF * FH - 26, m: 1.6, r: 15, bell: true });
    ln(b, id(0, NF), 1, 0.5, { t: 'bell' }); ln(b, id(1, NF), 1, 0.5, { t: 'bell' }); ln(b, id(2, NF), 1, 0.5, { t: 'bell' });
    return { P: P, L: L, bell: b, t: 0, hit: 0, broken: [], top: 0, side: 0, stillT: 0, vb: 0 };
  }
  function blow(w, key) { var c = +key[0], f = +key[2], P = w.P; w.L.forEach(function (q) { if (!q.on) return; if (q.t === 'col' && q.c === c && q.f === f) cut(w, q); if (q.t === 'br' && q.f === f && (q.c === c || q.c === c - 1)) cut(w, q); }); }
  function cut(w, q) { q.on = false; w.broken.push(q); }
  function sim(w, dt, pl) { // dt は 1/60 固定で呼ぶ
    var P = w.P, L = w.L, SUB = 4, h = dt / SUB, g = 560, s, it, i, j, q, a, b, k; var keys = Object.keys(pl).sort();
    keys.forEach(function (key) { var t = (pl[key] - 1) * DELAY; if (w.t <= t && w.t + dt > t) { blow(w, key); w.fired = (w.fired || []).concat(key); } }); w.t += dt;
    var bv0 = P[w.bell].y - P[w.bell].py, bx0 = P[w.bell].x - P[w.bell].px;
    for (s = 0; s < SUB; s++) {
      for (i = 0; i < P.length; i++) { a = P[i]; if (a.fix) continue; var vx = (a.x - a.px) * 0.9995, vy = (a.y - a.py) * 0.9995; a.px = a.x; a.py = a.y; a.x += vx; a.y += vy + g * h * h; }
      for (it = 0; it < 14; it++) {
        for (i = 0; i < L.length; i++) { q = L[i]; if (!q.on) continue; a = P[q.a]; b = P[q.b]; var dx = b.x - a.x, dy = b.y - a.y, d = Math.sqrt(dx * dx + dy * dy) || 0.001, wa = a.fix ? 0 : 1 / a.m, wb = b.fix ? 0 : 1 / b.m, ws = wa + wb; if (!ws) continue; k = (d - q.d) / d / ws * q.k; a.x += dx * k * wa; a.y += dy * k * wa; b.x -= dx * k * wb; b.y -= dy * k * wb; }
        for (i = 0; i < P.length; i++) { a = P[i]; if (!a.fix && a.y > GY - a.r) { a.y = GY - a.r; a.x += (a.px - a.x) * 0.55; } }
      }
      for (i = 0; i < L.length; i++) { q = L[i]; if (!q.on) continue; a = P[q.a]; b = P[q.b]; d = Math.hypot(b.x - a.x, b.y - a.y); if (Math.abs(d / q.d - 1) > q.lim) cut(w, q); }
      for (i = 0; i < P.length; i++) for (j = i + 1; j < P.length; j++) { a = P[i]; b = P[j]; dx = b.x - a.x; dy = b.y - a.y; var R = a.r + b.r, dd = dx * dx + dy * dy; if (dd >= R * R || dd < 0.0001) continue; d = Math.sqrt(dd); wa = a.fix ? 0 : 1; wb = b.fix ? 0 : 1; ws = wa + wb; if (!ws) continue; k = (R - d) / d / ws * 0.8; a.x -= dx * k * wa; a.y -= dy * k * wa; b.x += dx * k * wb; b.y += dy * k * wb; a.px += (a.x - a.px) * 0.1 * wa; b.px += (b.x - b.px) * 0.1 * wb; }
    }
    b = P[w.bell]; var bv1 = b.y - b.py, bx1 = b.x - b.px, imp = Math.hypot(bv1 - bv0, bx1 - bx0) / h; if (w.t > 0.05) { w.vb = Math.max(w.vb * 0.96, imp); w.hit = Math.max(w.hit, imp); }
    var top = 1e9, mv = 0; for (i = 0; i < P.length; i++) { a = P[i]; if (a.fix) continue; mv = Math.max(mv, Math.hypot(a.x - a.px, a.y - a.py) / h); if (i !== w.bell) top = Math.min(top, a.y); if (a.x < LX + 6) w.side = -1; if (a.x > RX - 6) w.side = 1; } w.top = top; w.stillT = mv < 14 ? w.stillT + dt : 0;
  }
  function judge(w) { if (w.side) return 'side'; if (w.hit > BREAK) return 'bell'; if (w.t > 3.2 && w.stillT > 0.6 || w.t > 9) return w.top > LINE ? 'ok' : 'tall'; return null; }
  function test(pl) { var w = make(), r; for (var i = 0; i < 600; i++) { sim(w, 1 / 60, pl); r = judge(w); if (r) break; } return { r: r, hit: w.hit, top: GY - w.top, w: w }; }

  E.run({
    id: 'demo', accent: '#d9822b', name: { ja: 'ビル解体屋', en: 'Building Wrecker' }, msgY: 78,
    goal: { ja: '赤い線より低くたたむ。鐘は割らない', en: 'Fold it below the line, keep the bell' },
    goalLong: { ja: 'ビルを赤い線より低くたたもう。となりの家に当てず、屋上の鐘も割らないこと。', en: 'Bring the building below the red line. Spare the neighbors and the rooftop bell.' },
    howto: [
      { ja: '<b>柱をタップ</b>すると爆薬がつく。もう一度タップではずれる。', en: '<b>Tap a pillar</b> to set a charge. Tap again to remove it.' },
      { ja: '下の<b>1・2・3</b>は爆発する順番。1から0.75秒おきに爆発する。', en: '<b>1, 2, 3</b> below set the firing order, 0.75 seconds apart.' },
      { ja: '用意できたら<b>発破</b>。失敗してもしかけは残るので、少し変えてまた試せる。', en: 'Press <b>Blast</b>. Your plan is kept after a failure, so tweak it and retry.' }],
    tips: [
      { ja: '同じ階の柱を片側だけ先にこわすと、ビルはそちらへたおれる。', en: 'Break one side first and the building leans that way.' },
      { ja: '一度に高く落とすと鐘が割れる。階を分けて、少しずつ下ろそう。', en: 'One long drop cracks the bell. Lower it in steps, floor by floor.' },
      { ja: '同じ階の柱3本を同じ番号にすると、まっすぐ落ちる。次の番号は別の階に。', en: 'Give all three pillars on a floor the same number for a straight drop, then use the next number on another floor.' }],
    setup: function () {
      bg = A.layer(420, 720, function (c, w, h) {
        var g = c.createLinearGradient(0, 66, 0, GY); g.addColorStop(0, '#6db6e6'); g.addColorStop(1, '#e4f3f6'); c.fillStyle = g; c.fillRect(0, 0, w, h); A.cloud(c, 80, 130, 40, 0.9); A.cloud(c, 340, 175, 30, 0.85);
        var r = A.rng(9), x = -10; while (x < 430) { var bw = 24 + r() * 30, bh = 90 + r() * 190; c.fillStyle = A.css(A.mix([150, 178, 198], [186, 206, 218], r())); c.fillRect(x, GY - bh, bw, bh); c.fillStyle = 'rgba(255,255,255,.35)'; for (var yy = GY - bh + 8; yy < GY - 20; yy += 11) for (var xx = x + 4; xx < x + bw - 5; xx += 8) c.fillRect(xx, yy, 4, 5); x += bw + 2; }
        for (var i = 0; i < 9; i++) A.tree(c, i * 52 + 6, GY - 4, 34 + r() * 14, 'round', i + 5, [96, 156, 84]);
        var L = A.pixels(420, 92, function (x, y) { var n = A.fbm(x * 0.1, y * 0.16, 5), k = 0.9 + A.noise(x * 0.8, y * 0.8, 3) * 0.2; return A.mul(x > LX && x < RX ? A.mix([176, 156, 126], [204, 186, 154], n) : A.mix([150, 156, 160], [178, 184, 188], n), k * (1 - y * 0.0016)); }, 1.5); c.drawImage(L, 0, GY - 2, 420, 92);
        A.house(c, 40, GY + 3, 74, '#b5442e', '#fff4e0'); A.bush(c, 82, GY + 5, 12, 4);
        // 右のパン屋
        c.fillStyle = 'rgba(15,25,35,.25)'; c.fillRect(342, GY - 2, 78, 7); c.fillStyle = '#f7dfb4'; c.fillRect(340, GY - 72, 76, 74); c.fillStyle = '#8a5a34'; c.fillRect(337, GY - 77, 82, 7); for (i = 0; i < 7; i++) { c.fillStyle = i % 2 ? '#fff' : '#3c8d6e'; c.beginPath(); c.moveTo(340 + i * 11, GY - 46); c.lineTo(351 + i * 11, GY - 46); c.lineTo(351 + i * 11, GY - 34); c.arc(345.5 + i * 11, GY - 34, 5.5, 0, Math.PI); c.fill(); } c.fillStyle = '#87b9d2'; c.fillRect(347, GY - 30, 34, 22); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(350, GY - 28, 6, 18); c.fillStyle = '#7a4c28'; c.fillRect(390, GY - 32, 18, 34); E.label(c, { ja: 'パン', en: 'BREAD' }, 378, GY - 59, 13, '#7a4c28', 'center', 800);
        // 工事のさく
        [[LX - 2, 0], [RX - 2, 0]].forEach(function (q) { for (var k = 0; k < 4; k++) { c.fillStyle = k % 2 ? '#fff' : '#e8731f'; c.fillRect(q[0], GY - 44 + k * 11, 5, 11); } });
      }, 2);
      panels = [0, 1, 2, 3].map(function (n) { return A.layer(BW, FH, function (c, w, h) { var b = [[214, 190, 160], [206, 180, 150]][n % 2]; c.fillStyle = A.css(b); c.fillRect(0, 0, w, h); A.grain(c, w, h, n + 4, 0.13, 0.5, 0.2); c.fillStyle = 'rgba(90,60,30,.16)'; for (var y = 4; y < h; y += 5) c.fillRect(0, y, w, 0.8); [9, 29].forEach(function (x, k) { c.fillStyle = '#efe6d8'; c.fillRect(x - 1.5, 8, 17, 20); c.fillStyle = n === 2 && k ? '#4c6478' : '#7fa9bf'; c.fillRect(x, 9.5, 14, 17); c.fillStyle = 'rgba(255,255,255,.45)'; c.beginPath(); c.moveTo(x, 9.5); c.lineTo(x + 8, 9.5); c.lineTo(x, 20); c.fill(); c.fillStyle = '#efe6d8'; c.fillRect(x + 6.3, 9.5, 1.4, 17); if (n === 1 && !k) { c.fillStyle = '#d98b7a'; c.fillRect(x, 9.5, 5, 17); } }); }, 3); });
    },
    init: function () { S = this._ = { w: make(), go: false, chunks: [], end: null, slow: 0, n: 0 }; this.dbg = { test: test, plan: function (p) { plan = p; }, get: function () { return plan; } }; },
    hud: function (c) { var n = Object.keys(plan).length; for (var i = 0; i < MAXC; i++) stick(c, 18 + i * 13, 47, i >= n); E.label(c, { ja: 'あと' + (MAXC - n) + '本', en: MAXC - n + ' left' }, 98, 48, 12.5, '#33475a', 'left'); if (S.go) { E.label(c, { ja: '鐘', en: 'Bell' }, 154, 48, 12, '#33475a', 'left'); E.meter(c, 180, 43, 104, 10, S.w.hit / BREAK, S.w.hit > BREAK * 0.8 ? '#d8432c' : '#3aa06a'); } },
    update: function (dt) {
      if (!S.go) return; S.acc = (S.acc || 0) + dt; while (S.acc >= 1 / 60 - 1e-6) { S.acc -= 1 / 60; if (S.end) break; var w = S.w, b0 = w.broken.length, f0 = (w.fired || []).length; sim(w, 1 / 60, plan);
        (w.fired || []).slice(f0).forEach(function (k) { var a = w.P[+k[2] * NC + +k[0]], b = w.P[(+k[2] + 1) * NC + +k[0]], x = (a.x + b.x) / 2, y = (a.y + b.y) / 2; E.boom(0.34); E.shake(6); E.ring(x, y, '#ffe9b0', 34); E.burst(x, y, '#ffb03a', 14, 240, 4); E.puff(x, y, '#cdbfa8', 9, 13, 22, 12); });
        w.broken.slice(b0).forEach(function (q) { var a = w.P[q.a], b = w.P[q.b], x = (a.x + b.x) / 2, y = (a.y + b.y) / 2; if (q.t !== 'br') return; for (var i = 0; i < 2; i++) S.chunks.push({ x: x + (i - 0.5) * 16, y: y, vx: (a.x - a.px) * 240 * 0.6 + (i - 0.5) * 60, vy: (a.y - a.py) * 240 * 0.5 - 30, r: i, vr: (i - 0.5) * 7, s: 5 + ((q.f * 3 + q.c * 5 + i) % 5), c: ['#d6bea0', '#b9a083', '#c9c4ba'][(q.f + i) % 3] }); if (Math.random() < 0.5) E.puff(x, y, '#d8cbb4', 3, 14, 12, 14); if (Math.random() < 0.3) E.noise(0.3, 0.12, 420); });
        var r = judge(w); if (r) finish(r); }
      S.chunks.forEach(function (p) { p.vy += 560 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; if (p.y > GY - 3) { p.y = GY - 3; p.vy *= -0.2; p.vx *= 0.5; p.vr *= 0.4; } if (p.x < LX + 6 || p.x > RX - 6) { p.x = E.clamp(p.x, LX + 6, RX - 6); p.vx = 0; } });
      if (S.w.top > GY - 130 && !S.dust && S.w.t > 0.5) { S.dust = true; E.puff(190, GY - 12, '#d8cbb4', 26, 24, 26, 90); E.boom(0.4); E.shake(12); }
    },
    after: function (dt) { S.chunks.forEach(function (p) { if (p.y < GY - 3) { p.vy += 560 * dt; p.y += p.vy * dt; } }); },
    onDown: function (x, y) {
      if (S.go) return; var i; for (i = 0; i < 3; i++) if (E.hit(BTN[i], x, y, 3)) { sel = BTN[i].n; E.sfx(500 + sel * 80, 0.07, 'triangle', 0.05); return; }
      if (E.hit(CLR, x, y, 2)) { plan = {}; E.sfx(300, 0.1, 'triangle', 0.05); return; }
      if (E.hit(GO, x, y, 3)) { if (!Object.keys(plan).length) { E.say({ ja: '先に柱へ爆薬をつけよう', en: 'Set some charges first' }); return; } var m = Math.min.apply(null, Object.keys(plan).map(function (k) { return plan[k]; })); if (m > 1) for (var z in plan) plan[z] -= m - 1; S.go = true; E.sfx(880, 0.12, 'square', 0.05); return; }
      var best = null, bd = 24; for (var f = 0; f < NF; f++) for (i = 0; i < NC; i++) { var dx = x - (X0 + i * BW), dy = y - (GY - (f + 0.5) * FH), d = Math.hypot(dx, dy); if (d < bd) { bd = d; best = i + ',' + f; } } if (!best) return;
      if (plan[best]) { if (plan[best] === sel) delete plan[best]; else plan[best] = sel; E.sfx(380, 0.08, 'triangle', 0.06); } else if (Object.keys(plan).length >= MAXC) { E.say({ ja: '爆薬は' + MAXC + '本まで', en: 'Only ' + MAXC + ' charges' }); E.sfx(180, 0.12, 'square', 0.04); } else { plan[best] = sel; E.sfx(560, 0.08, 'triangle', 0.07); }
    },
    draw: function (c) {
      A.put(c, bg, 0, 0); var w = S.w, P = w.P, i, f;
      c.strokeStyle = '#e02f22'; c.lineWidth = 2.4; c.setLineDash([9, 6]); c.beginPath(); c.moveTo(LX + 6, LINE); c.lineTo(RX - 4, LINE); c.stroke(); c.setLineDash([]); E.outlined(c, E.T({ ja: 'ここまで', en: 'To here' }), RX - 8, LINE - 11, 11.5, '#fff', 'right', '#b3261b');
      A.shadow(c, X0 + BW + 8, GY + 2, 76, 8, 0.25);
      var on = {}; w.L.forEach(function (q) { if (q.on && q.t === 'br') on[q.c + ',' + q.f] = (on[q.c + ',' + q.f] || 0) + 1; });
      for (f = 0; f < NF; f++) for (i = 0; i + 1 < NC; i++) { if (!on[i + ',' + f]) continue; var a = P[(f + 1) * NC + i], b = P[(f + 1) * NC + i + 1], d = P[f * NC + i], e = P[f * NC + i + 1]; c.save(); c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.lineTo(e.x, e.y); c.lineTo(d.x, d.y); c.closePath(); c.clip(); c.transform((b.x - a.x) / BW, (b.y - a.y) / BW, (d.x - a.x) / FH, (d.y - a.y) / FH, a.x, a.y); A.put(c, panels[(f * 3 + i * 2) % 4], 0, 0); if (f === 0 && i === 0) { c.fillStyle = '#5b4230'; c.fillRect(18, 10, 16, 28); } c.restore(); if (on[i + ',' + f] === 1) { c.strokeStyle = 'rgba(60,40,25,.6)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo((a.x + e.x) / 2 + 4, (a.y + e.y) / 2 - 3); c.lineTo(e.x, e.y); c.stroke(); } }
      c.lineCap = 'round'; w.L.forEach(function (q) { if (!q.on || q.t === 'br' || q.t === 'bell') return; var a = P[q.a], b = P[q.b]; c.strokeStyle = q.t === 'col' ? '#8d8f90' : '#a9a69e'; c.lineWidth = q.t === 'col' ? 9 : 7; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.32)'; c.lineWidth = 2; c.beginPath(); c.moveTo(a.x - 2, a.y - 1.5); c.lineTo(b.x - 2, b.y - 1.5); c.stroke(); });
      S.chunks.forEach(function (p) { c.save(); c.translate(p.x, p.y); c.rotate(p.r); c.fillStyle = p.c; c.fillRect(-p.s, -p.s * 0.6, p.s * 2, p.s * 1.2); c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(-p.s, p.s * 0.2, p.s * 2, p.s * 0.4); c.restore(); });
      bell(c, w); if (!S.go) for (var k in plan) { var col = +k[0], fl = +k[2]; charge(c, X0 + col * BW, GY - (fl + 0.5) * FH, plan[k]); } else for (k in plan) if ((w.fired || []).indexOf(k) < 0) { a = P[+k[2] * NC + +k[0]]; b = P[(+k[2] + 1) * NC + +k[0]]; charge(c, (a.x + b.x) / 2, (a.y + b.y) / 2, plan[k]); }
      if (!S.go) { c.fillStyle = 'rgba(38,54,70,.9)'; c.fillRect(0, 654, 420, 66); BTN.forEach(function (b) { E.button(c, b, String(b.n), { on: sel === b.n, color: ['#e2452f', '#e8962a', '#3b86d0'][b.n - 1], sub: { ja: '番目', en: 'order' }, size: 19 }); if (sel === b.n) { c.strokeStyle = '#fff'; c.lineWidth = 3; E.rr(c, b.x - 2, b.y + 1, b.w + 4, b.h + 4, 14); c.stroke(); } }); E.button(c, CLR, { ja: '全部', en: 'Clear' }, { color: '#6b7d8d', sub: { ja: 'はずす', en: 'all' }, size: 13 }); E.button(c, GO, { ja: '発破！', en: 'Blast!' }, { color: '#c0341d', size: 20 }); }
      if (S.crash) { c.fillStyle = 'rgba(214,52,34,.25)'; if (S.crash < 0) c.fillRect(0, GY - 90, LX, 92); else c.fillRect(RX, GY - 90, 90, 92); }
    }
  });
  function finish(r) {
    S.end = r; var w = S.w, n = Object.keys(plan).length; if (r === 'ok') { var pct = Math.round(w.hit / BREAK * 100); E.win({ stars: n <= 4 ? 3 : n === 5 ? 2 : 1, wait: 1.9, lines: [{ ja: '爆薬' + n + '本で成功。4本でもできます。', en: 'Done with ' + n + ' charges. It can be done with 4.' }, { ja: '鐘が受けた衝撃は限界の' + pct + '%。', en: 'The bell took ' + pct + '% of its limit.' }] }); return; }
    if (r === 'side') { S.crash = w.side; E.shake(16); E.boom(0.5); E.lose(w.side < 0 ? { ja: '左の家にぶつかってしまった。', en: 'It hit the house on the left.' } : { ja: '右のパン屋にぶつかってしまった。', en: 'It hit the bakery on the right.' }, 1.9); }
    if (r === 'bell') { S.cracked = true; var b = w.P[w.bell]; E.burst(b.x, b.y, '#e0b050', 20, 220, 4); E.sfx(420, 1.2, 'sine', 0.14, 0.7); E.sfx(633, 0.9, 'sine', 0.09, 0.7); E.lose({ ja: '落ちた勢いが強すぎて、鐘が割れてしまった。', en: 'It dropped too hard and the bell cracked.' }, 1.9); }
    if (r === 'tall') E.lose({ ja: 'まだ赤い線より約' + Math.max(1, Math.round((LINE - w.top) / FH)) + '階ぶん高い。', en: 'Still about ' + Math.max(1, Math.round((LINE - w.top) / FH)) + ' floor(s) above the red line.' }, 1.6);
  }
  function stick(c, x, y, on) { c.fillStyle = on ? '#d23c2a' : 'rgba(30,45,60,.2)'; E.rr(c, x - 4, y - 9, 8, 18, 2.5); c.fill(); if (on) { c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(x - 3, y - 8, 2, 16); } }
  function charge(c, x, y, n) { c.fillStyle = 'rgba(255,255,255,.95)'; c.beginPath(); c.arc(x, y, 12.5, 0, 6.283); c.fill(); c.fillStyle = ['#e2452f', '#e8962a', '#3b86d0'][n - 1]; c.beginPath(); c.arc(x, y, 10.5, 0, 6.283); c.fill(); E.label(c, String(n), x, y + 0.5, 14, '#fff', 'center', 800); }
  function bell(c, w) {
    var P = w.P, b = P[w.bell], a = P[NF * NC], d = P[NF * NC + 2], ang = Math.atan2(d.y - a.y, d.x - a.x), linked = w.L.some(function (q) { return q.on && q.t === 'bell'; }); if (!linked) ang = S.ba || 0; else S.ba = ang; c.save(); c.translate(b.x, b.y); c.rotate(ang); c.strokeStyle = '#6d4a2b'; c.lineWidth = 4; c.lineCap = 'butt'; c.beginPath(); c.moveTo(-19, 24); c.lineTo(-19, -16); c.moveTo(19, 24); c.lineTo(19, -16); c.stroke(); c.fillStyle = '#4e6b62'; c.beginPath(); c.moveTo(-28, -14); c.quadraticCurveTo(0, -26, 0, -32); c.quadraticCurveTo(0, -26, 28, -14); c.closePath(); c.fill(); c.fillStyle = '#6d4a2b'; c.fillRect(-22, -14, 44, 4);
    c.rotate(Math.sin(E.t * 2) * 0.03); var g = c.createLinearGradient(-13, 0, 13, 0); g.addColorStop(0, '#8a6420'); g.addColorStop(0.35, '#f0cf77'); g.addColorStop(0.7, '#b98a30'); g.addColorStop(1, '#73511a'); c.fillStyle = g; c.beginPath(); c.moveTo(-6, -9); c.quadraticCurveTo(-10, 4, -14, 15); c.lineTo(14, 15); c.quadraticCurveTo(10, 4, 6, -9); c.closePath(); c.fill(); c.fillStyle = '#6f4e18'; c.beginPath(); c.arc(0, 16, 3, 0, 6.283); c.fill(); c.strokeStyle = 'rgba(80,50,10,.5)'; c.lineWidth = 1; c.beginPath(); c.moveTo(-12, 10); c.lineTo(12, 10); c.stroke(); if (S.cracked) { c.strokeStyle = '#2a1a08'; c.lineWidth = 2; c.beginPath(); c.moveTo(-2, -9); c.lineTo(3, -1); c.lineTo(-3, 6); c.lineTo(2, 15); c.stroke(); } c.restore();
  }
})();
