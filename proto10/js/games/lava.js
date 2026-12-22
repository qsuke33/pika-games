/* 溶岩と村（試作・1面）
   山から流れる溶岩を、かぎられた水で固めて岩にする。左の谷をふさいで村を守り、
   右の谷に落ちた溶岩は何層も固めて橋にし、とり残された登山者を港へ渡す。溶岩は高さで流れる（乱数なし）。 */
(function () {
  'use strict';
  var CS = 7, GW = 60, GH = 94, OY = 66, N = GW * GH, STEP = 1 / 24, ERUPT = 116, WMAX = 6, REFILL = 5, RAD = 27;
  var FORK = [205, 196], CRATER = [210, 52];
  var LEFT = [[210, 60], [207, 130], FORK, [165, 262], [118, 330], [96, 410], [92, 480]], RIGHT = [FORK, [236, 262], [236, 330], [250, 384]], CAN = [[250, 384], [300, 402], [350, 410], [430, 432]];
  var HOUSES = [{ x: 62, y: 470, r: '#c8553d' }, { x: 118, y: 478, r: '#3f7ca8' }, { x: 86, y: 520, r: '#d99a2b' }], CAMP = { x: 352, y: 318 }, PORT = { x: 330, y: 560 };
  var base, H0, h, d, dn, heat, rock, S, L_lava, L_rock, ibuf, rbuf, noiseA, grass;
  function seg(px, py, a, b) { var vx = b[0] - a[0], vy = b[1] - a[1], k = E.clamp(((px - a[0]) * vx + (py - a[1]) * vy) / (vx * vx + vy * vy), 0, 1), dx = px - a[0] - vx * k, dy = py - a[1] - vy * k; return Math.sqrt(dx * dx + dy * dy); }
  function near(P, x, y) { var m = 1e9; for (var i = 0; i + 1 < P.length; i++) m = Math.min(m, seg(x, y, P[i], P[i + 1])); return m; }
  function sm(v) { v = E.clamp(v, 0, 1); return v * v * (3 - 2 * v); }
  function terrain(x, y) { // y は帯の下からの距離
    var z = 40 - y * 0.05, r = Math.hypot(x - CRATER[0], (y - CRATER[1]) * 1.15); z += 9 * Math.exp(-Math.pow(r / 78, 2)) - 8 * sm(1 - r / 24);
    z += (A.fbm(x * 0.02, y * 0.02, 2, 3) - 0.5) * 3; // なだらかな凹凸
    var ln = near(LEFT, x, y); z -= (5.0 + 4.2 * sm((215 - y) / 60)) * sm(1.35 - ln / 22); z -= 5.4 * sm(1.4 - near(RIGHT, x, y) / 21);
    z += 5 * sm((x - 268) / 26) * sm((y - 120) / 90) * sm((372 - y) / 14); // 登山者のいる台地
    var cd = near(CAN, x, y); z -= (7.6 + (x - 250) * 0.012) * sm(1.5 - cd / 15);
    z -= 1.6 * sm(1 - Math.hypot(x - 88, y - 496) / 95); if (y > 588) z -= (y - 588) * 0.12;
    return z;
  }
  function idx(x, y) { var c = Math.floor(x / CS), r = Math.floor(y / CS); return c < 0 || r < 0 || c >= GW || r >= GH ? -1 : r * GW + c; }
  function build() {
    H0 = new Float32Array(N); for (var r = 0; r < GH; r++) for (var c = 0; c < GW; c++) H0[r * GW + c] = terrain(c * CS + 3.5, r * CS + 3.5);
    var sun = [-0.55, -0.6], zz = new Float32Array(423 * 657); for (r = 0; r < 657; r++) for (c = 0; c < 423; c++) zz[r * 423 + c] = terrain(c, r);
    function ht(x, y) { var c = Math.floor(x), r = Math.floor(y), u = x - c, v = y - r, i = r * 423 + c; return (zz[i] * (1 - u) + zz[i + 1] * u) * (1 - v) + (zz[i + 423] * (1 - u) + zz[i + 424] * u) * v; }
    base = A.pixels(420, 654, function (x, y) {
      var e = 1.6, z = ht(x, y), gx = (ht(x + e, y) - z) / e, gy = (ht(x, y + e) - z) / e, lit = E.clamp(1 + (gx * sun[0] + (gy + 0.05) * sun[1]) * 1.55, 0.42, 1.5), slope = Math.hypot(gx, gy + 0.05);
      var n = A.fbm(x * 0.045, y * 0.045, 6), f = A.noise(x * 0.55, y * 0.55, 3), g = A.mix([112, 158, 74], [166, 188, 96], n), rk = A.mix([134, 118, 104], [168, 150, 130], n), col;
      var rr = Math.hypot(x - CRATER[0], (y - CRATER[1]) * 1.1); col = A.mix(rk, g, sm((rr - 105 - n * 40) / 45)); col = A.mix(col, A.mix([150, 112, 82], [178, 140, 104], A.noise(z * 1.7, x * 0.02, 4)), sm((slope - 0.22) / 0.22));
      if (rr < 24) col = A.mix([70, 40, 34], col, sm((rr - 12) / 12));
      if (y > 604 + Math.sin(x * 0.03) * 6 + n * 10) { var q = sm((y - 604 - n * 10) / 34); col = A.mix([118, 200, 208], [48, 140, 184], q); lit = 1 + (A.noise(x * 0.1, y * 0.35, 5) - 0.5) * 0.16; } else if (y > 592 + n * 10) col = [230, 212, 164];
      return A.mul(col, lit * (0.94 + f * 0.12));
    }, 1.15);
    grass = A.layer(420, 654, function (c) {
      c.drawImage(base, 0, 0, 420, 654); var r = A.rng(12), i, p = [];
      for (i = 0; i < 220; i++) { var x = r() * 420, y = 150 + r() * 430; if (near(LEFT, x, y) < 38 || near(RIGHT, x, y) < 32 || near(CAN, x, y) < 34 || Math.hypot(x - 90, y - 495) < 72 || Math.hypot(x - CAMP.x, y - CAMP.y) < 34 || (Math.abs(x - 340) < 34 && y > 400)) continue; if (Math.hypot(x - 210, y - 52) < 140) continue; p.push([x, y]); }
      p.sort(function (a, b) { return a[1] - b[1]; }).forEach(function (q, i) { A.tree(c, q[0], q[1], 17 + r() * 8, r() < 0.55 ? 'pine' : 'round', i + 3); });
      for (i = 0; i < 26; i++) { x = 60 + r() * 300; y = 90 + r() * 110; if (near(LEFT, x, y) > 30) A.rock(c, x, y, 3 + r() * 5, i, [140, 124, 112]); }
      // 港とさんばし、道
      c.strokeStyle = 'rgba(226,205,160,.85)'; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.moveTo(338, 442); c.quadraticCurveTo(345, 500, PORT.x, PORT.y); c.stroke();
      c.fillStyle = '#a87a4c'; c.fillRect(PORT.x - 7, 575, 14, 62); c.fillStyle = 'rgba(60,35,10,.35)'; for (i = 0; i < 9; i++) c.fillRect(PORT.x - 7, 580 + i * 7, 14, 1.2);
      // 落ちた橋の残り
      [[331, 383, -1], [333, 437, 1]].forEach(function (q) { c.strokeStyle = '#7a5230'; c.lineWidth = 3; c.beginPath(); c.moveTo(q[0] - 8, q[1]); c.lineTo(q[0] - 8, q[1] + q[2] * 9 - 6); c.moveTo(q[0] + 8, q[1]); c.lineTo(q[0] + 8, q[1] + q[2] * 9 - 6); c.stroke(); c.lineWidth = 2; c.beginPath(); c.moveTo(q[0] - 8, q[1] - 5); c.lineTo(q[0] + 2, q[1] - q[2] * 6); c.stroke(); });
    }, 1.6);
    noiseA = new Float32Array(120 * 256); for (r = 0; r < 256; r++) for (c = 0; c < 120; c++) { var k = r / 256; noiseA[r * 120 + c] = A.fbm(c * 0.13, r * 0.13, 7, 3) * (1 - k) + A.fbm(c * 0.13, (r - 256) * 0.13, 7, 3) * k; }
  }
  // 水で固める
  function water(x, y) {
    var c0 = x / CS, r0 = y / CS, R = RAD / CS, n = 0, v = 0; for (var r = Math.max(0, Math.floor(r0 - R)); r <= Math.min(GH - 1, r0 + R); r++) for (var c = Math.max(0, Math.floor(c0 - R)); c <= Math.min(GW - 1, c0 + R); c++) { var i = r * GW + c, q = Math.hypot(c + 0.5 - c0, r + 0.5 - r0); if (q < R && d[i] > 0.12) { h[i] += d[i] + 1.5; v += d[i]; rock[i] = 1; d[i] = 0; heat[i] = 0; n++; } }
    if (n) S.dirty = true; return n;
  }
  function flow() {
    var i, r, c, k; if (S.t < ERUPT) { var rate = S.t < 4 ? 0.4 : 0.44; for (k = 0; k < 5; k++) { i = idx(CRATER[0] + [0, -7, 7, 0, 0][k], CRATER[1] + [0, 0, 0, 7, -7][k]); d[i] += rate * 0.2 * 2.2; heat[i] = 1; } }
    dn.fill(0); var NB = [1, -1, GW, -GW];
    for (r = 1; r < GH - 1; r++) for (c = 1; c < GW - 1; c++) {
      i = r * GW + c; if (d[i] < 0.06) continue; var s = h[i] + d[i], tot = 0, df = [0, 0, 0, 0];
      for (k = 0; k < 4; k++) { var j = i + NB[k], q = s - h[j] - d[j]; if (q > 0.3) { df[k] = q; tot += q; } } if (!tot) continue;
      var out = Math.min(d[i] * 0.6, tot * 0.24); for (k = 0; k < 4; k++) if (df[k]) { var m = out * df[k] / tot; j = i + NB[k]; dn[i] -= m; dn[j] += m; if (d[j] + dn[j] > 0.02) heat[j] = Math.max(heat[j] * 0.6, heat[i] * 0.997); }
    }
    for (i = 0; i < N; i++) { if (dn[i]) d[i] += dn[i]; if (d[i] > 0) heat[i] = Math.max(0.25, heat[i] - 0.0016); }
    for (c = 0; c < GW; c++) for (r = GH - 9; r < GH; r++) { i = r * GW + c; if (d[i] > 0.05) { if (Math.random() < 0.05) E.puff(c * CS, r * CS + OY - 8, '#fff', 1, 9, 34); d[i] *= 0.5; } } // 海へ
    for (r = 0; r < GH; r++) { d[r * GW + GW - 2] *= 0.75; d[r * GW + GW - 1] = 0; d[r * GW] = 0; d[r * GW + 1] *= 0.6; }
  }
  function walkable(i) { var c = i % GW, r = i / GW | 0, x = c * CS + 3.5, y = r * CS + 3.5; if (d[i] > 0.1 || y > 632 || x < 262) return false; var cd = near(CAN, x, y); if (cd > 25) return true; return h[i] > 40 - y * 0.05 - 3.4; } // 谷の中は、岩でふちの近くまで埋まれば歩ける
  function route() {
    var a = idx(CAMP.x, CAMP.y), b = idx(PORT.x, PORT.y), from = new Int32Array(N).fill(-1), q = [a], hd = 0; from[a] = a; while (hd < q.length) { var p = q[hd++]; if (p === b) { var o = []; while (p !== a) { o.unshift({ x: p % GW * CS + 3.5, y: (p / GW | 0) * CS + 3.5 }); p = from[p]; } return o; } for (var k = 0; k < 4; k++) { var n = p + [GW, 1, -1, -GW][k]; if (n >= 0 && n < N && from[n] < 0 && Math.abs(n % GW - p % GW) < 2 && walkable(n)) { from[n] = p; q.push(n); } } } return null;
  }
  function render() {
    var w = 120, hh = GH * 2, D = ibuf.data, o = 0, off = Math.floor(S.t * 7) % 256; for (var y = 0; y < hh; y++) { var gy = y / 2 - 0.25, r = E.clamp(Math.floor(gy), 0, GH - 2), v = E.clamp(gy - r, 0, 1); for (var x = 0; x < w; x++) { var gx = x / 2 - 0.25, c = E.clamp(Math.floor(gx), 0, GW - 2), u = E.clamp(gx - c, 0, 1), i = r * GW + c, a = (d[i] * (1 - u) + d[i + 1] * u) * (1 - v) + (d[i + GW] * (1 - u) + d[i + GW + 1] * u) * v; if (a < 0.1) { D[o + 3] = 0; o += 4; continue; }
      var t = Math.max(heat[i], heat[i + 1], heat[i + GW], heat[i + GW + 1]), n = noiseA[((y + 256 - off) % 256) * 120 + x], k = E.clamp(t * 0.75 + (n - 0.5) * 2.7 - 0.1 + Math.min(a, 2) * 0.1, 0, 1); var R, G, B; if (k < 0.35) { var q = k / 0.35; R = 84 + 140 * q; G = 24 + 36 * q; B = 18; } else if (k < 0.7) { q = (k - 0.35) / 0.35; R = 224 + 31 * q; G = 60 + 88 * q; B = 18 + 14 * q; } else { q = (k - 0.7) / 0.3; R = 255; G = 148 + 82 * q; B = 32 + 90 * q; }
      var ed = E.clamp((a - 0.1) / 0.22, 0, 1); if (ed < 0.9) { R *= 0.72; G *= 0.5; } D[o] = R; D[o + 1] = G; D[o + 2] = B; D[o + 3] = 255 * ed; o += 4; } }
    L_lava.getContext('2d').putImageData(ibuf, 0, 0);
    if (S.dirty) { S.dirty = false; D = rbuf.data; o = 0; for (y = 0; y < hh; y++) { gy = y / 2 - 0.25; r = E.clamp(Math.floor(gy), 0, GH - 2); v = E.clamp(gy - r, 0, 1); for (x = 0; x < w; x++) { gx = x / 2 - 0.25; c = E.clamp(Math.floor(gx), 0, GW - 2); u = E.clamp(gx - c, 0, 1); i = r * GW + c; a = (rock[i] * (1 - u) + rock[i + 1] * u) * (1 - v) + (rock[i + GW] * (1 - u) + rock[i + GW + 1] * u) * v; if (a < 0.2) { D[o + 3] = 0; o += 4; continue; } var sh = E.clamp(1 + (h[i] - h[i + 1]) * 0.16 + (h[i] - h[i + GW]) * -0.12, 0.6, 1.7), nn = 0.7 + A.noise(x * 0.5, y * 0.5, 9) * 0.6, L = 74 * sh * nn; D[o] = L * 1.06; D[o + 1] = L; D[o + 2] = L * 1.02; D[o + 3] = 255 * E.clamp((a - 0.2) / 0.3, 0, 1); o += 4; } } L_rock.getContext('2d').putImageData(rbuf, 0, 0); }
  }
  var BF = { x: 300, y: 662, w: 108, h: 46 };
  E.run({
    id: 'lava', accent: '#c93f2b', name: { ja: '溶岩と村', en: 'Lava & Village' }, msgY: 610,
    goal: { ja: '村を守り、登山者5人を港へ', en: 'Save the village and 5 hikers' },
    goalLong: { ja: '噴火が終わるまで村を守り、谷にとり残された登山者5人を港へ渡そう。', en: 'Guard the village until the eruption ends, and get 5 stranded hikers to the port.' },
    howto: [
      { ja: '溶岩を<b>タップすると水をまき</b>、その場で固めて岩にする。水は少しずつしかたまらない。', en: '<b>Tap lava</b> to drop water and turn it into rock. Water refills slowly.' },
      { ja: '岩は<b>堤防</b>になり、溶岩は低いほうへ流れを変える。', en: 'Rock works as a <b>dam</b>. Lava turns toward lower ground.' },
      { ja: '右の谷にたまった溶岩を<b>何回も重ねて固める</b>と、登山者が渡れる橋になる。', en: 'Freeze lava <b>layer after layer</b> in the right canyon to make a bridge for the hikers.' }],
    tips: [
      { ja: '村へ行くのは左の谷。入り口の分かれ道で、溶岩が来たところを固めよう。', en: 'The left valley leads to the village. Freeze the lava where the valleys split.' },
      { ja: '固めた岩の高さは、その時の溶岩の深さで決まる。浅いうちに固めると、すぐ乗りこえられる。', en: 'Rock is only as tall as the lava was deep. Freeze it too early and it will be overrun.' },
      { ja: '橋は谷の細い所で1か所にしぼる。1回固めたら、上に溶岩がたまるのを待ってまた固める。', en: 'Build the bridge at one narrow spot. Freeze, wait for lava to cover it, then freeze again.' }],
    setup: function () { build(); L_lava = A.canvas(120, GH * 2); L_rock = A.canvas(120, GH * 2); ibuf = L_lava.getContext('2d').createImageData(120, GH * 2); rbuf = L_rock.getContext('2d').createImageData(120, GH * 2); },
    init: function () { h = new Float32Array(H0); d = new Float32Array(N); dn = new Float32Array(N); heat = new Float32Array(N); rock = new Float32Array(N); S = this._ = { t: 0, acc: 0, water: 5, wt: 0, drops: [], fast: false, dirty: true, ra: 0, houses: HOUSES.map(function (q) { return { x: q.x, y: q.y, r: q.r, burn: 0 }; }), men: [0, 1, 2, 3, 4].map(function (i) { return { x: CAMP.x + [-16, 0, 14, -8, 10][i], y: CAMP.y + [4, 9, 3, -7, -9][i], path: null, k: 0, safe: false, ph: i }; }), used: 0 }; this.dbg = { d: d, h: h, idx: idx, route: route, H0: H0 }; for (var q = 0; q < 250; q++) flow(); render(); },
    hud: function (c) { var i; for (i = 0; i < WMAX; i++) { var x = 20 + i * 17; c.fillStyle = i < S.water ? '#2f8fd6' : 'rgba(47,143,214,.2)'; c.beginPath(); c.moveTo(x, 36); c.quadraticCurveTo(x + 7.5, 46, x + 6, 50); c.arc(x, 50, 6, 0, Math.PI); c.quadraticCurveTo(x - 7.5, 46, x, 36); c.fill(); if (i === S.water) { c.save(); c.beginPath(); c.rect(x - 8, 57 - 22 * S.wt / REFILL, 16, 30); c.clip(); c.fillStyle = 'rgba(47,143,214,.55)'; c.beginPath(); c.arc(x, 50, 6, 0, 6.283); c.fill(); c.restore(); } }
      E.label(c, { ja: '噴火', en: 'Lava' }, 128, 48, 12, '#33475a', 'left'); E.meter(c, 162, 43, 120, 10, 1 - S.t / ERUPT, '#e2542c'); },
    update: function (dt) {
      var sp = S.fast ? 3 : 1, n, i; dt *= sp; S.t += dt; S.acc += dt; n = 0; while (S.acc > STEP && n++ < 8) { S.acc -= STEP; flow(); }
      S.wt += dt; if (S.water >= WMAX) S.wt = 0; if (S.wt >= REFILL) { S.wt = 0; S.water++; E.sfx(900, 0.08, 'sine', 0.05, 1.4); }
      for (i = S.drops.length - 1; i >= 0; i--) { var p = S.drops[i]; p.t += dt; if (p.t >= 0.32) { S.drops.splice(i, 1); var q = water(p.x, p.y); E.noise(0.5, 0.2, 5000, 'highpass'); if (q) { E.puff(p.x, p.y + OY, '#fff', 16, 13, 46, RAD); E.ring(p.x, p.y + OY, '#fff', RAD + 8); } else { E.burst(p.x, p.y + OY, '#8fd0f2', 14, 120, 3); } } }
      S.houses.forEach(function (o) { if (o.burn) { o.burn += dt; if (o.burn < 5 && Math.random() < 0.3) { E.puff(o.x, o.y + OY - 14, '#5a5048', 1, 8, 50); E.burst(o.x, o.y + OY - 10, '#ffb13d', 1, 60, 3, -0.4); } return; } var j = idx(o.x, o.y - 6), hit = 0; [0, 1, -1, 2, -2, -GW, GW].forEach(function (k) { if (d[j + k] > 0.35) hit++; }); if (hit) { o.burn = 0.01; E.shake(6); E.boom(0.25); E.text(o.x, o.y + OY - 40, { ja: '家が燃えた！', en: 'A house burned!' }, '#ffb199', 17); } });
      if (S.houses.every(function (o) { return o.burn; })) E.lose({ ja: '村が溶岩にのまれてしまった。', en: 'The village was lost to the lava.' });
      // 登山者
      S.rc = (S.rc || 0) + dt; if (S.rc > 0.5) { S.rc = 0; S.path = route(); if (S.path && !S.told) { S.told = true; E.say({ ja: '橋ができた！ 登山者が渡りはじめた', en: 'The bridge holds! The hikers are crossing.' }, 3); E.sfx(660, 0.2, 'triangle', 0.08, 1.5); } }
      S.men.forEach(function (m, i) {
        if (m.safe) return; if (!m.path) { if (S.path && S.t > (S.go || 0)) { m.path = S.path.slice(); S.go = S.t + 0.9; } return; }
        var t = m.path[0]; if (!t) { m.safe = true; E.ring(PORT.x, PORT.y + OY, '#7be0a0', 30); E.pop(i * 3); return; }
        var gx = t.x + Math.sin(i * 2.1) * 3, gy = t.y, dx = gx - m.x, dy = gy - m.y, q = Math.hypot(dx, dy), v = 34 * dt; var ahead = idx(t.x, t.y); if (d[ahead] > 0.15) { m.stop = true; m.wait = (m.wait || 0) + dt; var here = idx(m.x, m.y); if (d[here] > 0.2 && !m.hurt) { m.hurt = true; m.path = null; m.x = CAMP.x; m.y = CAMP.y; m.hurt = false; } return; } m.stop = false; if (Math.abs(dx) > 1) m.dir = dx > 0 ? 1 : -1; m.ph += dt * 9; if (q <= v) { m.x = gx; m.y = gy; m.path.shift(); } else { m.x += dx / q * v; m.y += dy / q * v; }
      });
      var safe = S.men.filter(function (m) { return m.safe; }).length, left = S.houses.filter(function (o) { return !o.burn; }).length;
      if (S.t > ERUPT + 4) { if (safe === 5) E.win({ stars: left, lines: [{ ja: '登山者5人を救出。残った家は' + left + '軒。', en: 'All 5 hikers saved. Houses left: ' + left + '.' }, { ja: '使った水は' + S.used + '杯。', en: 'Water used: ' + S.used + '.' }] }); else if (S.t > ERUPT + 26 || !S.path) E.lose({ ja: '噴火が終わるまでに、登山者を港へ渡せなかった。', en: 'The hikers could not reach the port in time.' }); }
      S.ra += dt; if (S.ra > 0.06 * sp) { S.ra = 0; render(); }
      if (S.t < ERUPT && Math.random() < 0.12) E.puff(CRATER[0], CRATER[1] + OY - 6, '#8b8180', 1, 13, 60, 10); if (S.t < ERUPT && Math.random() < 0.08) E.burst(CRATER[0], CRATER[1] + OY, '#ff9a3c', 4, 170, 3, 1);
    },
    after: function (dt) { S.ra += dt; if (S.ra > 0.06) { S.ra = 0; render(); } },
    onDown: function (x, y) { if (E.hit(BF, x, y, 4)) { S.fast = !S.fast; E.sfx(S.fast ? 700 : 450, 0.08, 'triangle', 0.05); return; } y -= OY; if (y < 0) return; if (S.water <= 0) { E.say({ ja: '水がたまるのを待とう', en: 'Wait for more water' }, 1.2); E.sfx(180, 0.1, 'square', 0.03); return; } S.water--; S.used++; S.drops.push({ x: x, y: y, t: 0 }); E.sfx(700, 0.3, 'sine', 0.05, 0.4); },
    draw: function (c) {
      A.put(c, grass, 0, OY); c.imageSmoothingEnabled = true; if (c.imageSmoothingQuality) c.imageSmoothingQuality = 'high'; c.drawImage(L_rock, 0, OY, 420, GH * CS); c.drawImage(L_lava, 0, OY, 420, GH * CS); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.16; c.drawImage(L_lava, -5, OY - 6, 430, GH * CS + 12); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
      // キャンプ
      var x = CAMP.x + 26, y = CAMP.y + OY - 8; A.shadow(c, x + 4, y + 2, 19, 5, 0.3); c.fillStyle = '#e8842c'; c.beginPath(); c.moveTo(x - 16, y + 2); c.lineTo(x, y - 20); c.lineTo(x + 6, y + 4); c.fill(); c.fillStyle = '#c4671a'; c.beginPath(); c.moveTo(x, y - 20); c.lineTo(x + 6, y + 4); c.lineTo(x + 19, y); c.fill(); c.fillStyle = '#5a3417'; c.beginPath(); c.moveTo(x - 9, y + 2); c.lineTo(x - 2, y - 13); c.lineTo(x, y + 3); c.fill();
      S.houses.slice().sort(function (a, b) { return a.y - b.y; }).forEach(function (o) { if (!o.burn) A.house(c, o.x, o.y + OY, 42, o.r); else { c.fillStyle = '#3a302b'; E.rr(c, o.x - 17, o.y + OY - 10, 34, 10, 3); c.fill(); c.fillStyle = '#54453c'; c.fillRect(o.x - 13, o.y + OY - 20, 4, 14); c.fillRect(o.x + 7, o.y + OY - 16, 5, 10); if (o.burn < 5) flame(c, o.x, o.y + OY - 6, 22); } });
      // 船
      var by = 622 + OY + Math.sin(E.t * 1.6) * 1.5, bx = PORT.x + 34; c.fillStyle = 'rgba(20,70,100,.3)'; c.beginPath(); c.ellipse(bx, by + 7, 30, 6, 0, 0, 6.283); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(bx - 27, by - 5); c.lineTo(bx + 29, by - 5); c.lineTo(bx + 20, by + 8); c.lineTo(bx - 20, by + 8); c.fill(); c.fillStyle = '#2f6fa8'; c.beginPath(); c.moveTo(bx - 23, by + 2); c.lineTo(bx + 24, by + 2); c.lineTo(bx + 20, by + 8); c.lineTo(bx - 20, by + 8); c.fill(); c.fillStyle = '#e9eef2'; c.fillRect(bx - 9, by - 17, 22, 12); c.fillStyle = '#6fa7c9'; c.fillRect(bx - 6, by - 14, 6, 5); c.fillRect(bx + 3, by - 14, 6, 5);
      S.men.slice().sort(function (a, b) { return a.y - b.y; }).forEach(function (m, i) { var j = S.men.indexOf(m); if (m.safe) { A.person(c, bx - 16 + j * 9, by - 2, 19, { shirt: ['#d9483b', '#2f7de1', '#3a9a5f', '#e5a21c', '#8a55c2'][j], hat: '#f3e2b5', noShadow: true, arms: 'up' }); return; } A.person(c, m.x, m.y + OY, 23, { shirt: ['#d9483b', '#2f7de1', '#3a9a5f', '#e5a21c', '#8a55c2'][j], hat: '#f3e2b5', pack: '#55606b', walk: m.path && !m.stop ? m.ph : 0, dir: m.dir, arms: !m.path && Math.sin(E.t * 5 + j * 2) > 0.5 ? 'up' : null }); });
      if (!S.told) bubble(c, CAMP.x - 14, CAMP.y + OY - 40, { ja: '橋が落ちた！', en: 'Bridge is out!' });
      S.drops.forEach(function (p) { var k = p.t / 0.32; c.fillStyle = 'rgba(80,170,230,.35)'; c.beginPath(); c.arc(p.x, p.y + OY, RAD * k, 0, 6.283); c.fill(); c.fillStyle = '#4fb0ea'; c.beginPath(); c.arc(p.x, p.y + OY - 120 * (1 - k), 9, 0, 6.283); c.fill(); });
      E.button(c, BF, S.fast ? { ja: '▶▶ 早送り中', en: '▶▶ Fast' } : { ja: '▶ 早送り', en: '▶ Speed up' }, { on: S.fast, size: 14, color: S.fast ? '#c93f2b' : '#3d5a74' });
    }
  });
  function flame(c, x, y, s) { for (var i = 0; i < 3; i++) { var w = Math.sin(E.t * 9 + i * 2) * s * 0.12; c.fillStyle = ['#e2452a', '#ff9433', '#ffe07a'][i]; var k = 1 - i * 0.28; c.beginPath(); c.moveTo(x - s * 0.42 * k, y); c.quadraticCurveTo(x - s * 0.5 * k, y - s * 0.6 * k, x + w, y - s * 1.25 * k); c.quadraticCurveTo(x + s * 0.5 * k, y - s * 0.55 * k, x + s * 0.42 * k, y); c.fill(); } }
  function bubble(c, x, y, s) { c.font = '700 12px ' + E.FONT; var w = c.measureText(E.T(s)).width + 16; c.fillStyle = 'rgba(255,255,255,.95)'; E.rr(c, x - w / 2, y - 12, w, 23, 10); c.fill(); c.beginPath(); c.moveTo(x + 4, y + 10); c.lineTo(x + 12, y + 18); c.lineTo(x + 14, y + 9); c.fill(); E.label(c, s, x, y, 12, '#8a2a14'); }
})();
