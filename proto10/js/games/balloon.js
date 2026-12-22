/* 気球ゆうびん（試作・1面）
   動かせるのは高さだけ。高さごとに向きのちがう風に乗って、ロープの先の荷物を4軒の赤い印に置いていく。
   上がるとガスが減り、下がるのはただ。夕方になると下の3つの風が逆向きになるので、回る順番を考える。 */
(function () {
  'use strict';
  var BANDS = [[66, 188, 32, 32], [188, 288, -25, -25], [288, 388, 17, -17], [388, 488, -20, 20], [488, 640, 13, -13]], FLIP = 48, DAY = 140, FUEL = 100, UP = 44, DN = 40, PER = 0.115;
  var LINE = [[0, 672], [72, 672], [84, 646], [138, 640], [158, 590], [178, 500], [196, 424], [205, 398], [226, 398], [238, 430], [254, 520], [272, 600], [290, 634], [346, 634], [356, 600], [362, 500], [368, 474], [420, 472]];
  var T = [{ x: 46, y: 662, n: { ja: '港', en: 'Harbor' } }, { x: 215, y: 398, n: { ja: '山小屋', en: 'Hut' } }, { x: 316, y: 634, n: { ja: '牧場', en: 'Farm' } }, { x: 390, y: 473, n: { ja: '灯台', en: 'Light' } }];
  var S, bg, bgE, clouds;
  function ground(x) { x = E.clamp(x, 0, 420); if (x > 26 && x < 66) return 662; for (var i = 0; i + 1 < LINE.length; i++) if (x <= LINE[i + 1][0]) { var a = LINE[i], b = LINE[i + 1], k = (x - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * k; } return 472; }
  function bandWind(i, t) { var k = E.clamp((t - FLIP) / 5, 0, 1); return BANDS[i][2] + (BANDS[i][3] - BANDS[i][2]) * k; }
  function wind(y, t) { for (var i = 0; i < 5; i++) if (y < BANDS[i][1] || i === 4) { var v = bandWind(i, t), e = 9; if (i < 4 && BANDS[i][1] - y < e) v += (bandWind(i + 1, t) - v) * (1 - (BANDS[i][1] - y) / e) * 0.5; if (i > 0 && y - BANDS[i][0] < e) v += (bandWind(i - 1, t) - v) * (1 - (y - BANDS[i][0]) / e) * 0.5; return v; } }
  function touches(x, y) { return [[0, 40], [-9, 38], [9, 38], [-23, 6], [23, 6], [-17, 20], [17, 20]].some(function (q) { return y + q[1] > ground(x + q[0]); }); }
  function move(s, dt) { // 物理だけ。テストの探索からも使う
    var d = s.ty - s.y, v = E.clamp(d * 2.2, -UP, DN), dy = v * dt; if (dy < 0) { var cost = -dy * PER; if (s.fuel <= 0) dy = 0; else s.fuel -= cost; } s.vy = dy / dt; s.y += dy; if (s.fuel <= 0 && s.empty) s.y += 9 * dt; s.x += wind(s.y, s.t) * dt; s.t += dt;
  }
  function paint(eve) {
    return A.layer(420, 720, function (c, w, h) {
      var g = c.createLinearGradient(0, 66, 0, 680); if (eve) { g.addColorStop(0, '#6f8fc4'); g.addColorStop(0.45, '#f3b98a'); g.addColorStop(0.8, '#ffdca3'); } else { g.addColorStop(0, '#4f9fdc'); g.addColorStop(0.55, '#a5d6f0'); g.addColorStop(1, '#e6f4f4'); } c.fillStyle = g; c.fillRect(0, 0, w, h);
      var sx = eve ? 70 : 330, sy = eve ? 470 : 128, s = c.createRadialGradient(sx, sy, 6, sx, sy, 150); s.addColorStop(0, eve ? 'rgba(255,240,200,1)' : 'rgba(255,255,235,1)'); s.addColorStop(0.13, eve ? 'rgba(255,190,110,.75)' : 'rgba(255,250,210,.7)'); s.addColorStop(1, 'rgba(255,240,200,0)'); c.fillStyle = s; c.fillRect(0, 66, w, 620);
      // 遠くの山なみ
      [[560, 46, eve ? '#c79a94' : '#9fc0d4', 3], [600, 36, eve ? '#a8807c' : '#7fab b6'.replace(' ', ''), 8]].forEach(function (m) { c.fillStyle = m[2]; c.beginPath(); c.moveTo(0, 700); for (var x = 0; x <= 420; x += 4) c.lineTo(x, m[0] - A.fbm(x * 0.012, 1, m[3]) * m[1] * 2.6 + 40); c.lineTo(420, 700); c.fill(); });
      // 海
      g = c.createLinearGradient(0, 664, 0, 720); g.addColorStop(0, eve ? '#e2a877' : '#5cb8d2'); g.addColorStop(1, eve ? '#5a6f94' : '#1f7fa8'); c.fillStyle = g; c.fillRect(0, 666, 100, 60); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.2; for (var i = 0; i < 9; i++) { var wx = (i * 37) % 84, wy = 674 + i * 5; c.beginPath(); c.moveTo(wx, wy); c.lineTo(wx + 14, wy); c.stroke(); }
      // 地形（岩・草の質感）
      var mul = eve ? [1.02, 0.84, 0.78] : [1, 1, 1], px = A.pixels(420, 340, function (x, yy) {
        var y = yy + 380, gy = ground0(x), dep = y - gy + (A.fbm(x * 0.09, 3, 4) - 0.5) * 5; if (dep < 0) return [0, 0, 0, 0]; var sl = Math.abs(ground0(x + 3) - ground0(x - 3)) / 6, n = A.fbm(x * 0.05, y * 0.05, 7), str = A.fbm(x * 0.035, y * 0.11, 12), rock = A.mix([150, 134, 118], [196, 178, 154], str), grass = A.mix([92, 150, 66], [150, 188, 84], n), k = E.clamp((sl - 0.5) * 1.4 + (dep - 14 - n * 22) * 0.05, 0, 1), col = A.mix(grass, rock, k), lit = 1 + E.clamp((x > 290 ? x - 372 : x - 214) * 0.006 + (A.fbm(x * 0.05, y * 0.02, 31) - 0.5) * 0.9, -0.3, 0.22) * k + (n - 0.5) * 0.3 - Math.min(0.3, dep * 0.0013);
        if (y < 450 + n * 50 && k > 0.12 && x > 150 && x < 280) col = A.mix(col, [248, 250, 252], E.clamp((455 + n * 50 - y) / 26, 0, 0.92)); return [col[0] * lit * mul[0], col[1] * lit * mul[1], col[2] * lit * mul[2], 255 * Math.min(1, dep)];
      }, 1.4); c.drawImage(px, 0, 380, 420, 340);
      var r = A.rng(4), tone = eve ? [92, 118, 58] : [72, 140, 62]; [92, 103, 128, 284, 297, 340, 351].forEach(function (x, i) { A.tree(c, x, ground(x) + 4, 22 + r() * 7, i % 3 === 1 ? 'pine' : 'round', i + 2, tone); });
      [160, 172, 262, 271].forEach(function (x, i) { A.tree(c, x, ground(x) + 5, 20, 'pine', i + 20, eve ? [54, 92, 62] : null); });
      // 家
      c.fillStyle = '#c9a777'; E.rr(c, 24, 661, 46, 9, 3); c.fill(); c.fillStyle = '#7a5a36'; [28, 44, 62].forEach(function (x) { c.fillRect(x, 667, 3, 14); });
      A.house(c, 63, 662, 26, '#2f7ca8', '#fbf3e2', { lit: eve, noChimney: true }); A.house(c, 235, 402, 24, '#8a4a2c', '#d8b48a', { lit: eve }); A.house(c, 339, 636, 32, '#b8412f', '#fff', { lit: eve });
      c.strokeStyle = '#f5efe0'; c.lineWidth = 1.8; for (i = 0; i < 6; i++) { c.beginPath(); c.moveTo(288 + i * 7, 638); c.lineTo(288 + i * 7, 630); c.stroke(); } c.beginPath(); c.moveTo(286, 633); c.lineTo(326, 633); c.stroke();
      for (i = 0; i < 4; i++) { c.fillStyle = i % 2 ? '#d8453a' : '#fff'; var a = 8 - i * 1; c.beginPath(); c.moveTo(411 - a, 474 - i * 12); c.lineTo(411 + a, 474 - i * 12); c.lineTo(411 + a - 1, 462 - i * 12); c.lineTo(411 - a + 1, 462 - i * 12); c.fill(); } c.fillStyle = '#ffe27a'; c.fillRect(406.5, 418, 9, 9); c.fillStyle = '#8e2a22'; c.beginPath(); c.moveTo(404, 418); c.lineTo(411, 408); c.lineTo(418, 418); c.fill();
    }, 2);
  }
  function ground0(x) { x = E.clamp(x, 0, 420); for (var i = 0; i + 1 < LINE.length; i++) if (x <= LINE[i + 1][0]) { var a = LINE[i], b = LINE[i + 1], k = (x - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * k; } return 472; }
  E.run({
    id: 'balloon', accent: '#d2542f', name: { ja: '気球ゆうびん', en: 'Balloon Post' }, msgY: 690,
    goal: { ja: '荷物を4軒に届けよう', en: 'Deliver to all 4 homes' },
    goalLong: { ja: '高さごとに向きがちがう風に乗って、4軒の赤い印に荷物を届けよう。', en: 'Each height has its own wind. Ride it and set a parcel on all four red marks.' },
    howto: [
      { ja: '動かせるのは<b>高さだけ</b>。画面を上下になぞると、気球がその高さへ動く。', en: 'You only control <b>height</b>. Drag up or down and the balloon moves there.' },
      { ja: 'ロープの先の荷物が<b>赤い印</b>にふれると配達完了。', en: 'Touch a <b>red mark</b> with the hanging parcel to deliver it.' },
      { ja: '<b>上がるとガスが減る</b>。下がるのと浮かぶのは減らない。夕方には下の3つの風が逆向きになる。', en: '<b>Climbing burns gas.</b> Sinking and floating are free. At dusk the three lower winds reverse.' }],
    tips: [
      { ja: '左の矢印で、その高さの風の向きと強さが分かる。長い矢印ほど速い。', en: 'Arrows on the left show each wind. Longer means faster.' },
      { ja: '高く上がるほどガスを使う。高い所の配達と低い所の配達を、行ったり来たりしない順番を考えよう。', en: 'Every climb costs gas, so plan an order that avoids going up and down again and again.' },
      { ja: '画面の外へ流されると失敗。はしに近づく前に、逆向きの風の高さへ移ろう。', en: 'Drifting off screen ends the run. Switch to an opposite wind before the edge.' }],
    setup: function () { bg = paint(false); bgE = paint(true); clouds = [[60, 120, 34, 1], [250, 100, 26, 1], [180, 232, 30, 2], [380, 250, 24, 2], [90, 338, 20, 3], [330, 356, 22, 3], [40, 440, 18, 4], [300, 452, 17, 4]].map(function (q) { return { x: q[0], y: q[1], s: q[2], b: q[3] - 1 }; }); },
    init: function () { S = this._ = { x: 112, y: 588, ty: 588, vy: 0, t: 0, fuel: FUEL, got: [0, 0, 0, 0], hp: 3, moor: true, inv: 0, sw: 0, sv: 0, drops: [], grab: false, wasb: false }; this.dbg = { move: move, wind: wind, touches: touches, ground: ground, T: T, BANDS: BANDS }; },
    hud: function (c) { E.label(c, { ja: 'ガス', en: 'Gas' }, 12, 47, 12, '#33475a', 'left'); E.meter(c, 40, 42, 92, 11, S.fuel / FUEL, S.fuel < 25 ? '#d8432c' : '#f0932b'); for (var i = 0; i < 3; i++) { c.fillStyle = i < S.hp ? '#e0483a' : 'rgba(30,45,60,.18)'; c.beginPath(); c.arc(148 + i * 13, 47, 4.6, 0, 6.283); c.fill(); }
      var L = Math.max(0, Math.ceil(FLIP - S.t)); E.label(c, S.t < FLIP ? { ja: '夕方まで ' + L, en: 'Dusk in ' + L } : S.t < DAY ? { ja: '日没まで ' + Math.ceil(DAY - S.t), en: 'Night in ' + Math.ceil(DAY - S.t) } : '', 292, 47, 12.5, S.t > FLIP - 10 && S.t < FLIP ? '#c0341d' : '#33475a', 'right'); },
    update: function (dt) {
      if (S.moor) { if (E.keys.ArrowUp || E.keys.ArrowDown) S.moor = false; else return; } // さわるまでは、つないである
      if (E.keys.ArrowUp) S.ty = Math.max(96, S.ty - 120 * dt); if (E.keys.ArrowDown) S.ty = Math.min(640, S.ty + 120 * dt);
      var was = S.t; move(S, dt); if (S.vy < -6) { S.bn = (S.bn || 0) - dt; if (S.bn <= 0) { S.bn = 0.22; E.noise(0.3, 0.07, 700); } }
      if (S.fuel <= 0 && !S.empty) { S.empty = true; S.fuel = 0; E.say({ ja: 'ガスがない！ もう上がれない', en: 'Out of gas! No more climbing.' }, 3); }
      if (was < FLIP - 8 && S.t >= FLIP - 8) { E.say({ ja: 'もうすぐ夕方。下の3つの風が逆になる', en: 'Dusk is near. Lower winds will reverse.' }, 3.4); E.sfx(660, 0.3, 'sine', 0.07); }
      S.inv = Math.max(0, S.inv - dt); if (touches(S.x, S.y)) { var n = 0; while (touches(S.x, S.y) && n++ < 60) S.y -= 1; if (S.inv <= 0) { S.hp--; S.inv = 1.6; S.ty = S.y - 26; E.shake(7); E.boom(0.2); E.puff(S.x, S.y + 36, '#cbb89a', 8, 9); if (S.hp <= 0) { E.lose({ ja: '気球が地面にぶつかって、こわれてしまった。', en: 'The balloon hit the ground too often.' }); } else E.text(S.x, S.y - 40, { ja: 'ぶつかった！', en: 'Bump!' }, '#ffd0c0', 17); } }
      S.sv += (-S.sw * 9 - wind(S.y, S.t) * 0.018 * (S.lw === undefined ? 0 : 1)) * dt; S.sv *= Math.pow(0.35, dt); S.sw += S.sv * dt; S.lw = 1;
      var left = S.got.indexOf(0) >= 0, pyy = Math.min(S.y + 82, ground(S.x) - 1); S.py = pyy;
      T.forEach(function (q, i) { if (S.got[i] || Math.abs(S.x - q.x) > 15 || pyy < q.y - 9) return; S.got[i] = 1; var k = S.got.filter(Boolean).length; S.drops.push({ x: S.x, y: q.y, t: 0 }); E.ring(q.x, q.y, '#ffd166', 48); E.burst(q.x, q.y - 6, '#ffd166', 18, 180, 3); E.text(q.x, q.y - 44, { ja: q.n.ja + 'に配達！', en: q.n.en + ' done!' }, '#fff', 18); [0, 1, 2].forEach(function (m) { E.sfx(523 * Math.pow(1.12, k) + m * 130, 0.15, 'triangle', 0.08, 0, m * 0.08); }); if (k === 4) { var f = Math.round(S.fuel); E.win({ stars: f >= 35 ? 3 : f >= 12 ? 2 : 1, lines: [{ ja: '4軒すべて配達。ガスの残りは' + f + '%。', en: 'All delivered with ' + f + '% gas left.' }, { ja: '35%以上残すと星3つ。', en: 'Keep 35% or more for 3 stars.' }] }); } });
      if (S.x < 6 || S.x > 414) E.lose({ ja: '風に流されて、町の外へ出てしまった。', en: 'The wind carried you out of town.' }); else if (S.t > DAY) E.lose({ ja: '日が暮れて、配達が間に合わなかった。', en: 'Night fell before you finished.' });
      else if (S.empty && left) { var can = T.some(function (q, i) { return !S.got[i] && q.y - 82 > S.y - 8; }); S.dead = can ? 0 : (S.dead || 0) + dt; if (S.dead > 2.5) E.lose({ ja: 'ガスが切れて、残りの家に届かない。', en: 'No gas left to reach the other homes.' }); }
    },
    after: function (dt) { S.x += wind(S.y, S.t) * dt * 0.5; S.y -= 14 * dt; S.py = S.y + 82; },
    onDown: function (x, y) { S.moor = false; S.grab = true; S.ty = E.clamp(y, 96, 640); }, onMove: function (x, y, E, dn) { if (dn && S.grab) S.ty = E.clamp(y, 96, 640); }, onUp: function () { S.grab = false; },
    draw: function (c) {
      var k = E.clamp((S.t - FLIP + 12) / 18, 0, 1), i; A.put(c, bg, 0, 0); if (k > 0) { c.globalAlpha = k; A.put(c, bgE, 0, 0); c.globalAlpha = 1; }
      clouds.forEach(function (q) { if (E.state !== 'pause') q.x += bandWind(q.b, S.t) * 0.016; if (q.x > 460) q.x = -40; if (q.x < -40) q.x = 460; A.cloud(c, q.x, q.y, q.s, 0.75); });
      // 風の筋と矢印（高さごと）
      for (i = 0; i < 5; i++) { var b = BANDS[i], v = bandWind(i, S.t), y0 = b[0], y1 = Math.min(b[1], 640), my = (y0 + y1) / 2, cur = S.y >= b[0] && S.y < b[1]; if (i) { c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.2; c.setLineDash([4, 7]); c.beginPath(); c.moveTo(0, y0); c.lineTo(420, y0); c.stroke(); c.setLineDash([]); }
        c.strokeStyle = 'rgba(255,255,255,' + (cur ? 0.85 : 0.5) + ')'; c.lineWidth = cur ? 2.2 : 1.6; c.lineCap = 'round'; for (var j = 0; j < 5; j++) { var len = Math.abs(v) * 1.1 + 6, xx = ((j * 97 + i * 41 + S.t * v * 2.2) % 500 + 500) % 500 - 40, yy = y0 + 14 + (j * 37 + i * 11) % Math.max(20, y1 - y0 - 24); if (yy > ground(xx) - 6) continue; c.beginPath(); c.moveTo(xx, yy); c.quadraticCurveTo(xx + len / 2, yy - 3, xx + len, yy); c.stroke(); }
        arrow(c, 24, my, v, cur); }
      // 目標の高さの線
      if (E.state === 'play') { c.strokeStyle = 'rgba(210,60,30,.75)'; c.lineWidth = 2; c.setLineDash([7, 6]); c.beginPath(); c.moveTo(52, S.ty); c.lineTo(392, S.ty); c.stroke(); c.setLineDash([]); c.fillStyle = '#fff'; c.strokeStyle = '#d2542f'; c.lineWidth = 2.5; c.beginPath(); c.arc(402, S.ty, 12, 0, 6.283); c.fill(); c.stroke(); c.fillStyle = '#d2542f'; c.beginPath(); c.moveTo(402, S.ty - 8); c.lineTo(406.5, S.ty - 2); c.lineTo(397.5, S.ty - 2); c.moveTo(402, S.ty + 8); c.lineTo(406.5, S.ty + 2); c.lineTo(397.5, S.ty + 2); c.fill(); }
      T.forEach(function (q, i) { var d = S.got[i]; c.fillStyle = d ? 'rgba(80,170,90,.95)' : '#e02f22'; c.beginPath(); c.ellipse(q.x, q.y + 1, 15, 4.5, 0, 0, 6.283); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.ellipse(q.x, q.y + 1, 8, 2.4, 0, 0, 6.283); c.fill(); if (d) parcel(c, q.x, q.y - 5, 0); else { var yy = q.y - 26 + Math.sin(E.t * 4 + i) * 3; c.fillStyle = '#e02f22'; c.beginPath(); c.moveTo(q.x, yy + 14); c.lineTo(q.x - 7, yy + 4); c.lineTo(q.x + 7, yy + 4); c.fill(); E.outlined(c, E.T(q.n), q.x, yy - 6, 12, '#fff'); } });
      if (S.moor && E.state === 'play') { c.strokeStyle = '#7a5a36'; c.lineWidth = 2; c.beginPath(); c.moveTo(S.x - 6, S.y + 40); c.lineTo(S.x - 16, ground(S.x - 16)); c.stroke(); E.outlined(c, E.T({ ja: '上か下をタップで出発', en: 'Tap above or below to set off' }), 210, 330, 17, '#fff'); }
      balloon(c);
      if (S.x < 48 || S.x > 372) { c.globalAlpha = 0.55 + 0.45 * Math.sin(E.t * 10); E.outlined(c, E.T({ ja: '町の外へ出そう！', en: 'Leaving town!' }), 210, S.y < 200 ? 300 : S.y - 70, 17, '#ffd9cc'); c.globalAlpha = 1; }
    }
  });
  function arrow(c, x, y, v, cur) { var L = 7 + Math.abs(v) * 0.36, d = v < 0 ? -1 : 1; c.fillStyle = cur ? '#d2542f' : 'rgba(28,60,88,.72)'; E.rr(c, x - 21, y - 11, 42, 22, 11); c.fill(); if (Math.abs(v) < 2) return; c.strokeStyle = '#fff'; c.fillStyle = '#fff'; c.lineWidth = 3.4; c.lineCap = 'butt'; c.beginPath(); c.moveTo(x - d * L * 0.7, y); c.lineTo(x + d * (L * 0.7 - 3), y); c.stroke(); c.beginPath(); c.moveTo(x + d * (L * 0.7 + 4), y); c.lineTo(x + d * (L * 0.7 - 4), y - 6); c.lineTo(x + d * (L * 0.7 - 4), y + 6); c.fill(); }
  function parcel(c, x, y, r) { c.save(); c.translate(x, y); c.rotate(r); c.fillStyle = '#b98450'; c.fillRect(-7, -6, 14, 12); c.fillStyle = '#d6a670'; c.fillRect(-7, -6, 14, 4); c.fillStyle = '#d23c2a'; c.fillRect(-1.5, -6, 3, 12); c.fillRect(-7, -1, 14, 2.4); c.restore(); }
  function balloon(c) {
    var x = S.x, y = S.y - 0 + Math.sin(E.t * 1.5) * 1.2, i, R = 27; if (S.inv > 0 && Math.sin(E.t * 30) > 0.4) c.globalAlpha = 0.55; c.save(); c.translate(x, y); c.rotate(E.clamp(wind(S.y, S.t) * 0.0016, -0.1, 0.1));
    var left = S.got.indexOf(0) >= 0; if (left) { var plen = Math.max(8, S.py - y - 34); c.strokeStyle = '#6b4c2c'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(0, 38); c.quadraticCurveTo(S.sw * 10, 38 + plen * 0.6, S.sw * 20, 38 + plen - 8); c.stroke(); parcel(c, S.sw * 20, 34 + plen - 3, S.sw * 0.4); }
    c.strokeStyle = '#7a5a36'; c.lineWidth = 1.1; [[-14, 20, -7, 31], [14, 20, 7, 31], [-5, 25, -3, 31], [5, 25, 3, 31]].forEach(function (q) { c.beginPath(); c.moveTo(q[0], q[1]); c.lineTo(q[2], q[3]); c.stroke(); });
    if (S.vy < -6) { var f = 9 + Math.random() * 5; c.fillStyle = '#ffb02e'; c.beginPath(); c.moveTo(-3.4, 31); c.quadraticCurveTo(-3, 31 - f * 0.6, 0, 31 - f); c.quadraticCurveTo(3, 31 - f * 0.6, 3.4, 31); c.fill(); c.fillStyle = '#fff3b0'; c.beginPath(); c.ellipse(0, 28, 1.6, 3.4, 0, 0, 6.283); c.fill(); }
    c.save(); c.beginPath(); c.moveTo(-8, 24); c.bezierCurveTo(-16, 17, -R - 1, 10, -R, -4); c.bezierCurveTo(-R, -40, R, -40, R, -4); c.bezierCurveTo(R + 1, 10, 16, 17, 8, 24); c.closePath(); c.clip(); var cols = ['#e2452f', '#fff4dc', '#f2a02c', '#fff4dc', '#e2452f', '#fff4dc', '#f2a02c']; for (i = 0; i < 7; i++) { var a0 = Math.sin((i / 7 - 0.5) * Math.PI) * R, a1 = Math.sin(((i + 1) / 7 - 0.5) * Math.PI) * R; c.fillStyle = cols[i]; c.beginPath(); c.moveTo(a0 * 0.28, 25); c.quadraticCurveTo(a0 * 1.25, 4, a0, -8); c.quadraticCurveTo(a0 * 0.9, -28, 0, -36); c.quadraticCurveTo(a1 * 0.9, -28, a1, -8); c.quadraticCurveTo(a1 * 1.25, 4, a1 * 0.28, 25); c.fill(); }
    var g = c.createRadialGradient(-9, -14, 3, 0, -2, 38); g.addColorStop(0, 'rgba(255,255,255,.5)'); g.addColorStop(0.45, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(60,10,0,.42)'); c.fillStyle = g; c.fillRect(-32, -40, 64, 68); c.restore();
    c.fillStyle = '#a9713c'; E.rr(c, -8, 30, 16, 11, 2.5); c.fill(); c.strokeStyle = 'rgba(70,40,10,.5)'; c.lineWidth = 0.8; for (i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-8, 33 + i * 3); c.lineTo(8, 33 + i * 3); c.stroke(); } c.fillStyle = '#6f4520'; c.fillRect(-9, 29, 18, 2.6); c.fillStyle = '#f0c39c'; c.beginPath(); c.arc(0, 26.6, 2.8, 0, 6.283); c.fill(); c.fillStyle = '#25507a'; c.beginPath(); c.arc(0, 26, 3, Math.PI, 0); c.fill(); c.restore(); c.globalAlpha = 1;
  }
})();
