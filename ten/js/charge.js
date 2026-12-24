/* 騎馬突撃：指で描いた線のとおりに騎馬隊が走る。まっすぐ長く走るほど勢いがつき、敵の列の横や後ろから突っこむと、兵がまとめてはね飛ぶ。
   正面（赤いギザギザの側）は槍。勢いの計算は、線の色（青→金→白）と本当の走りで同じ式（adv）を使う。 */
(function () {
  'use strict';
  var W = 420, H = 720, S = K.S, G, FX0 = 16, FX1 = 404, FY0 = 82, FY1 = 624, CAMP = 610, ST = 8, FR = 0.87, PI = Math.PI;
  // cost：1人はねるごとに減る勢い、w：向きを変える速さ、v：歩く速さ
  var TY = { spear: { cost: 0.0165, w: 0.22, v: 9.5, front: 1 }, arch: { cost: 0.011, w: 0.5, v: 7 }, shield: { cost: 0.03, w: 0.3, v: 10, front: 1 }, guard: { cost: 0.027, w: 0.34, v: 6.5, front: 1 } };
  var SLOT = []; (function () { [1, 2, 3, 4, 5, 5].forEach(function (n, j) { for (var i = 0; i < n; i++) SLOT.push({ b: j * 20 + Math.abs(i - (n - 1) / 2) * 5, l: (i - (n - 1) / 2) * 19 }); }); SLOT.sort(function (a, b) { return a.b - b.b || Math.abs(a.l) - Math.abs(b.l); }); })();
  var MAXR = SLOT.length; // 20 騎
  function snd() { return !G.demo; }
  function cl(v, a, b) { return v < a ? a : v > b ? b : v; }

  /* ---- 絵：小さな立体を、向きごとに1枚の大きな絵へ描いておく ---- */
  var AT = {}, AQ = 2, ND = 9; // 向き 9 通り（下→右→上、左は裏返し）
  // d＝向きの番号 0〜8 → 角度 -90°〜90°（右半分）
  function model(c, th) {
    var L = [], cs = Math.cos(th), sn = Math.sin(th);
    function P(a, b, z) { var x = a * cs - b * sn, y = a * sn + b * cs; return [x, y * 0.74 - z * 0.84, y + z * 0.02]; }
    function lit(h, k) { var b = A.hex(h); return A.css(k > 1 ? A.mix(b, [255, 255, 255], k - 1) : A.mul(b, k)); }
    function shape(p, q, r1, r2) { var an = Math.atan2(q[1] - p[1], q[0] - p[0]); c.beginPath(); c.arc(p[0], p[1], r1, an + PI / 2, an - PI / 2); c.arc(q[0], q[1], r2, an - PI / 2, an + PI / 2); c.closePath(); c.fill(); }
    return {
      cap: function (a, b, r1, r2, col, dz) { var p = P(a[0], a[1], a[2]), q = P(b[0], b[1], b[2]); L.push({ d: (p[2] + q[2]) / 2 + (dz || 0), f: function () { c.fillStyle = lit(col, 0.68); shape(p, q, r1, r2); c.fillStyle = col; shape([p[0] - r1 * 0.1, p[1] - r1 * 0.16], [q[0] - r2 * 0.1, q[1] - r2 * 0.16], r1 * 0.8, r2 * 0.8); if (r1 > 2) { c.fillStyle = lit(col, 1.3); shape([p[0] - r1 * 0.28, p[1] - r1 * 0.42], [q[0] - r2 * 0.28, q[1] - r2 * 0.42], r1 * 0.36, r2 * 0.36); } } }); },
      line: function (pts, w, col, dz) { var q = pts.map(function (p) { return P(p[0], p[1], p[2]); }), d = 0; q.forEach(function (p) { d += p[2] / q.length; }); L.push({ d: d + (dz || 0), f: function () { c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = col; c.lineWidth = w; c.beginPath(); q.forEach(function (p, i) { c[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); c.stroke(); } }); },
      ball: function (a, r, col, dz) { var p = P(a[0], a[1], a[2]); L.push({ d: p[2] + (dz || 0), f: function () { c.fillStyle = lit(col, 0.66); c.beginPath(); c.arc(p[0], p[1], r, 0, 6.283); c.fill(); c.fillStyle = col; c.beginPath(); c.arc(p[0] - r * 0.12, p[1] - r * 0.16, r * 0.82, 0, 6.283); c.fill(); c.fillStyle = lit(col, 1.45); c.beginPath(); c.arc(p[0] - r * 0.32, p[1] - r * 0.42, r * 0.34, 0, 6.283); c.fill(); } }); },
      poly: function (pts, col, edge, dz) { var q = pts.map(function (p) { return P(p[0], p[1], p[2]); }), d = 0; q.forEach(function (p) { d += p[2] / q.length; }); L.push({ d: d + (dz || 0), f: function () { c.beginPath(); q.forEach(function (p, i) { c[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); c.closePath(); c.fillStyle = col; c.fill(); if (edge) { c.strokeStyle = edge; c.lineWidth = 1.2; c.lineJoin = 'round'; c.stroke(); } } }); },
      done: function () { L.sort(function (a, b) { return a.d - b.d; }); L.forEach(function (o) { o.f(); }); }
    };
  }
  function atlas(key, cols, rim, fn) {
    var cell = cols === 6 ? 70 : 54, w = cell * AQ, raw = A.canvas(w * cols, w * ND), c = raw.getContext('2d'), d, f;
    for (d = 0; d < ND; d++) for (f = 0; f < cols; f++) { c.save(); c.translate((f + 0.5) * w, (d + 0.64) * w); c.scale(AQ, AQ); var m = model(c, -PI / 2 + d * PI / 8); fn(m, f); m.done(); c.restore(); }
    var t = A.canvas(raw.width, raw.height), k = t.getContext('2d'); k.drawImage(raw, 0, 0); k.globalCompositeOperation = 'source-in'; k.fillStyle = rim; k.fillRect(0, 0, t.width, t.height);
    var o = A.canvas(raw.width, raw.height), q = o.getContext('2d'); for (f = 0; f < 12; f++) q.drawImage(t, Math.cos(f * 0.5236) * 1.15 * AQ, Math.sin(f * 0.5236) * 1.15 * AQ); q.drawImage(raw, 0, 0); AT[key] = { cv: o, w: w, n: cols, cell: cell };
  }
  // 向き th の絵を足元 (x,y) に。rot は飛ばされて回っている時
  function put(c, key, f, th, x, y, sc, rot) {
    var a = AT[key]; if (!a) return; var q = Math.round((th + PI / 2) / (PI / 8)); q = ((q % 16) + 16) % 16; var mir = q > 8, d = mir ? 16 - q : q, w = a.cell * (sc || 1); f = ((f % a.n) + a.n) % a.n;
    if (!mir && !rot) { c.drawImage(a.cv, f * a.w, d * a.w, a.w, a.w, x - w / 2, y - w * 0.64, w, w); return; }
    c.save(); if (rot) { c.translate(x, y - 9); c.rotate(rot); c.translate(0, 9); if (a.cell < 60) { var z = 34, zx = (a.w - z * AQ) / 2, zy = a.w * 0.64 - 26 * AQ; if (mir) c.scale(-1, 1); c.drawImage(a.cv, f * a.w + zx, d * a.w + zy, z * AQ, z * AQ, -z / 2, -26, z, z); c.restore(); return; } } else c.translate(x, y); if (mir) c.scale(-1, 1); c.drawImage(a.cv, f * a.w, d * a.w, a.w, a.w, -w / 2, -w * 0.64, w, w); c.restore();
  }
  function horse(m, f, o) {
    var p = f / 6 * 6.283, z = 1.2 * Math.sin(p) + 1.2, pit = Math.cos(p) * 1.2, coat = o.coat, dk = A.css2(coat, 0.62), i;
    [[-8.5, -3, 0.5], [-8.5, 3, 0.9], [7.5, -3, 3.3], [7.5, 3, 3.9]].forEach(function (g, n) { var s = Math.sin(p + g[2]), u = Math.max(0, Math.cos(p + g[2])), back = n < 2, kx = g[0] + s * 4.5 + (back ? -1.2 : 1), fx = g[0] + s * 8.5, fz = 0.8 + u * 5; m.line([[g[0], g[1], 9 + z], [kx, g[1], 5 + z * 0.6 + u * 1.5], [fx, g[1], fz]], 2.5, dk); m.line([[fx, g[1], fz], [fx + 0.8, g[1], fz]], 2.8, '#2a1c14'); });
    m.cap([-8, 0, 12 + z - pit], [7.5, 0, 12.4 + z + pit], 5.4, 5, coat); m.cap([7.5, 0, 14 + z + pit], [14, 0, 21 + z + pit], 3.9, 2.7, coat, 0.5); m.cap([14, 0, 21.4 + z + pit], [19.4, 0, 18 + z + pit], 2.6, 1.7, coat, 1); m.line([[6, 0, 18.4 + z + pit], [10, 0, 21.6 + z + pit], [13.6, 0, 24.4 + z + pit]], 2.4, o.mane, 1); m.line([[14, 1.3, 23.4 + z + pit], [14.4, 1.6, 25.6 + z + pit]], 1.3, dk, 1); m.line([[14, -1.3, 23.4 + z + pit], [14.4, -1.6, 25.6 + z + pit]], 1.3, dk, 1);
    m.line([[-12.6, 0, 14 + z - pit], [-16.4, Math.sin(p) * 1.2, 13.6 + z - pit], [-20, Math.sin(p) * 2, 10 + z]], 2.8, o.mane);
    m.cap([-3.6, 0, 13.4 + z], [3.6, 0, 13.6 + z], 5.9, 5.7, o.cloth, 0.2); m.line([[-6, 5.6, 9 + z], [6, 5.4, 9 + z]], 1.5, o.trim, 3); m.line([[-6, -5.6, 9 + z], [6, -5.4, 9 + z]], 1.5, o.trim, -1);
    m.line([[0, 5.2, 16 + z], [2.4, 6.2, 11 + z], [2.6, 6, 7.4 + z]], 3, o.leg, 3); m.line([[0, -5.2, 16 + z], [2.4, -6.2, 11 + z], [2.6, -6, 7.4 + z]], 3, o.leg, -3);
    if (o.cape) m.cap([-1.4, 0, 25 + z], [-10.5, 0, 19.4 + z + Math.sin(p) * 1.4], 3.2, 4.3, o.cape, 0.4);
    m.cap([-0.6, 0, 18 + z], [1.2, 0, 25 + z], 4, 3.7, o.body, 1.2); m.line([[1, 4, 24 + z], [4.6, 5.4, 20.4 + z]], 2.8, o.arm, 3.4); m.line([[1, -4, 24 + z], [6, -3, 20 + z]], 2.8, o.arm, -1);
    m.ball([2, 0, 30 + z], 3.7, o.helm, 1.6); if (o.plume) m.line([[2.4, 0, 33.6 + z], [-1, 0, 35.6 + z], [-5, 0, 33 + z + Math.sin(p)]], 2.7, o.plume, 1.8);
    if (o.lance) { m.line([[-9, 6, 20 + z], [27, 5, 17.4 + z]], 1.7, o.wood || '#7a4a22', 5); m.line([[24, 5.1, 17.6 + z], [29.5, 5, 17.2 + z]], 2.5, '#f4f8ff', 5.2); }
    if (o.sword) { m.line([[5, 6, 21 + z], [13, 9, 31 + z]], 2, '#f4f8ff', 5.4); }
  }
  // 歩兵。f：0・1 歩き、2 構え、3 逃げ
  function foot(m, f, o) {
    var s = f === 0 ? 2.6 : f === 1 ? -2.6 : f === 3 ? 3.4 : 1.6, br = f === 2, fl = f === 3; m.line([[0, 2, 7], [s, 2.2, 0.8]], 2.8, o.leg); m.line([[0, -2, 7], [-s, -2.2, 0.8]], 2.8, o.leg);
    m.cap([0, 0, 7.6], [br ? 1 : fl ? 1.6 : 0.2, 0, 14.4], 4.2, 3.8, o.body, 0.3); if (o.trim) m.line([[3.4, -2.2, 9.4], [3.4, 2.2, 9.4]], 1.6, o.trim, 1.5); var hx = br ? 1.6 : fl ? 2.4 : 0.6;
    m.ball([hx + 0.7, 0, 18.4], 3.1, o.skin || '#efc29b', 0.6); m.ball([hx - 0.1, 0, 19.7], 3.4, o.helm, 0.9);
    if (fl) { m.line([[1, 3.6, 13.6], [4.4, 5.4, 19]], 2.3, o.arm, 1.4); m.line([[1, -3.6, 13.6], [4.4, -5.4, 19]], 2.3, o.arm, -0.6); return; }
    m.line([[0.6, 3.8, 13.4], [4, 3.8, 10.8]], 2.4, o.arm, 1.4); m.line([[0.6, -3.8, 13.4], [4.2, -1.4, 11]], 2.4, o.arm, -0.4);
    if (o.k === 'spear') { if (br) { m.line([[-7, 4, 9.6], [19, 3.4, 12.6]], 1.6, '#6b4526', 3); m.line([[17, 3.4, 12.4], [23, 3.3, 13]], 2.5, '#ffffff', 3.2); } else { m.line([[3, 4.4, 0.6], [5, 4.6, 27]], 1.5, '#6b4526', 2.4); m.line([[5, 4.6, 26], [5.4, 4.6, 31]], 2.3, '#ffffff', 2.6); } }
    if (o.k === 'shield') { var z0 = br ? 0.6 : 2.4, a = br ? 6.2 : 5; m.poly([[a, -5.6, z0 + 11], [a, 0, z0 + 14.6], [a, 5.6, z0 + 11], [a, 5, z0 + 3.4], [a, 0, z0], [a, -5, z0 + 3.4]], '#7c1620', '#f2c14a', 4); m.ball([a + 0.8, 0, z0 + 8], 1.8, '#f2c14a', 5); }
    if (o.k === 'arch') { m.line([[4.4, 2, 17.5], [6.6, 2, 13.6], [6.6, 2, 9], [4.4, 2, 5]], 1.7, '#5a3416', 2.6); m.line([[4.4, 2, 17.5], [br ? 0.6 : 4, 2, 11.2], [4.4, 2, 5]], 0.8, '#fff7e0', 2.7); m.line([[-3.6, -2, 8.4], [-3.8, -2.6, 16]], 2.4, '#5a3416', -1); }
    if (o.k === 'flag') { m.line([[3.6, 3.8, 1], [3.6, 3.8, 34]], 1.8, '#6b4526', 2.4); }
  }
  function setup() {
    var r = '#e2473a', i; var bl = { cloth: '#2f6fd8', trim: '#ffffff', leg: '#2b3a5c', body: '#2f6fd8', arm: '#d3deec', helm: '#cfdae8', plume: '#8fd0ff', lance: 1 };
    function mk(o, p) { var q = {}, k; for (k in o) q[k] = o[k]; for (k in p) q[k] = p[k]; return q; }
    var h1 = mk(bl, { coat: '#9a6236', mane: '#4a2c18' }), h2 = mk(bl, { coat: '#6f4a34', mane: '#2c1a12' }), h3 = mk(bl, { coat: '#c9b69c', mane: '#7a6650' }), cp = mk(bl, { coat: '#fbf8f0', mane: '#dccfae', cloth: '#1d4fae', trim: '#ffcf3d', body: '#e9c34a', cape: '#2f7dff', plume: '#ffcf3d', helm: '#ffe08a' });
    atlas('h0', 6, '#101c36', function (m, f) { horse(m, f, h1); }); atlas('h1', 6, '#101c36', function (m, f) { horse(m, f, h2); }); atlas('h2', 6, '#101c36', function (m, f) { horse(m, f, h3); }); atlas('cap', 6, '#101c36', function (m, f) { horse(m, f, cp); });
    var rc = mk(bl, { coat: '#4a3a36', mane: '#1d1514', cloth: '#b3201f', trim: '#f2c14a', body: '#c8322a', arm: '#8c1c1c', leg: '#3a2020', helm: '#8d97a6', plume: '#ff5a3c', cape: '#8c1c1c' }), gn = mk(rc, { coat: '#26202a', mane: '#0f0c12', body: '#3a2a3a', cloth: '#6a1030', trim: '#ffcf3d', helm: '#ffcf3d', plume: '#ff3a2a', cape: '#d21f2f', lance: 0, sword: 1 });
    atlas('rc', 6, '#2a0a0c', function (m, f) { horse(m, f, rc); }); atlas('gen', 6, '#2a0a0c', function (m, f) { horse(m, f, gn); });
    var F = { spear: { k: 'spear', body: r, arm: '#a92a22', leg: '#4a3430', helm: '#aab4c2' }, flag: { k: 'flag', body: '#f0b52c', arm: '#c98a1a', leg: '#4a3430', helm: '#ffe08a' }, shield: { k: 'shield', body: '#a8242a', arm: '#7c1620', leg: '#3a2626', helm: '#6d7685' }, arch: { k: 'arch', body: '#e8782a', arm: '#b5551a', leg: '#4a3430', helm: '#8a3a1c' }, guard: { k: 'spear', body: '#4a2540', arm: '#2e1628', trim: '#ffcf3d', leg: '#2a1a26', helm: '#ffcf3d' } };
    for (i in F) (function (o, key) { atlas(key, 4, '#2a0a0c', function (m, f) { foot(m, f, o); }); })(F[i], i); var al = { k: '', body: '#2f6fd8', arm: '#d3deec', leg: '#2b3a5c', helm: '#cfdae8' }; atlas('ally', 4, '#101c36', function (m, f) { foot(m, f, al); });
    G.bg = field(); G.camp = campArt(); reset();
  }
  function field() {
    return A.layer(W, H, function (c) {
      var g = c.createLinearGradient(0, 60, 0, H), r = A.rng(5), i; g.addColorStop(0, '#c3cf97'); g.addColorStop(0.5, '#cdd3a0'); g.addColorStop(1, '#bccb8a'); c.fillStyle = g; c.fillRect(0, 0, W, H);
      [[210, 350, 190, 250], [150, 250, 130, 120], [280, 470, 130, 110]].forEach(function (p) { c.save(); c.translate(p[0], p[1]); c.scale(p[2], p[3]); g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, 'rgba(226,208,160,.75)'); g.addColorStop(0.6, 'rgba(226,208,160,.45)'); g.addColorStop(1, 'rgba(226,208,160,0)'); c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore(); });
      A.mottle(c, 0, 0, W, H, 8, 0.07, 120); for (i = 0; i < 150; i++) { var x = r() * W, y = 90 + r() * 540, k = r() < 0.5; c.strokeStyle = k ? 'rgba(110,135,60,.28)' : 'rgba(245,245,205,.4)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x - 2, y); c.lineTo(x - 3, y - 3); c.moveTo(x, y); c.lineTo(x, y - 4); c.moveTo(x + 2, y); c.lineTo(x + 3.4, y - 3); c.stroke(); }
      c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; [[44, .1], [34, .1], [24, .09]].forEach(function (p) { c.strokeStyle = 'rgba(176,140,84,' + p[1] + ')'; c.lineWidth = p[0]; c.beginPath(); c.moveTo(208, 660); c.bezierCurveTo(208, 520, 150, 430, 200, 300); c.bezierCurveTo(230, 220, 214, 150, 210, 84); c.stroke(); }); [-9, 9].forEach(function (d) { c.strokeStyle = 'rgba(140,106,58,.16)'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(208 + d, 660); c.bezierCurveTo(208 + d, 520, 150 + d, 430, 200 + d, 300); c.bezierCurveTo(230 + d, 220, 214 + d * 0.7, 150, 210 + d * 0.5, 84); c.stroke(); }); c.restore();
      // 奥の森と丘。物が動く所にはかからない
      A.ridge(c, W, 92, 74, 8, '#a9bd86', 4, 90); for (i = 0; i < 17; i++) { x = i * 27 - 6 + r() * 10; if (x > 130 && x < 290) continue; A.tree(c, x, 88 + r() * 6, 30 + r() * 10, r() < 0.5 ? 'pine' : 'round', 20 + i, [104, 146, 92]); }
      [[4, 190], [414, 250], [6, 430], [416, 520]].forEach(function (p, i) { A.bush(c, p[0], p[1], 26, 40 + i, [128, 160, 92]); });
      g = c.createLinearGradient(0, 612, 0, 660); g.addColorStop(0, 'rgba(150,120,72,0)'); g.addColorStop(1, 'rgba(150,120,72,.55)'); c.fillStyle = g; c.fillRect(0, 612, W, 110);
    });
  }
  function campArt() {
    return A.layer(W, 100, function (c) { // 味方の陣（下の端）。y=0 が画面の 620
      function tent(x, y, s, col) { A.soft(c, x + 4, y + 2, s * 0.7, s * 0.2, 0.4); var b = A.hex(col); c.fillStyle = A.css(A.mul(b, 0.72)); c.beginPath(); c.moveTo(x, y - s * 0.72); c.lineTo(x + s * 0.6, y); c.lineTo(x - s * 0.6, y); c.closePath(); c.fill(); c.fillStyle = A.css(b); c.beginPath(); c.moveTo(x, y - s * 0.72); c.lineTo(x + s * 0.2, y); c.lineTo(x - s * 0.6, y); c.closePath(); c.fill(); c.fillStyle = A.css(A.mix(b, [255, 255, 255], 0.45)); c.beginPath(); c.moveTo(x, y - s * 0.72); c.lineTo(x - s * 0.36, y); c.lineTo(x - s * 0.6, y); c.closePath(); c.fill(); c.fillStyle = '#26324e'; c.beginPath(); c.moveTo(x + s * 0.02, y - s * 0.42); c.lineTo(x + s * 0.16, y); c.lineTo(x - s * 0.14, y); c.closePath(); c.fill(); c.strokeStyle = '#16244a'; c.lineWidth = 1.3; c.lineJoin = 'round'; c.beginPath(); c.moveTo(x, y - s * 0.72); c.lineTo(x + s * 0.6, y); c.lineTo(x - s * 0.6, y); c.closePath(); c.stroke(); }
      tent(48, 84, 74, '#5f93e6'); tent(372, 84, 74, '#5f93e6'); tent(118, 92, 56, '#f1ead6'); tent(302, 92, 56, '#f1ead6');
      for (var i = 0; i < 36; i++) { var x = i * 12 - 2; if (x > 176 && x < 240) continue; A.shadow(c, x + 8, 32, 7, 3, 0.25); var g = c.createLinearGradient(x, 0, x + 10, 0); g.addColorStop(0, '#d6a464'); g.addColorStop(0.5, '#a9733c'); g.addColorStop(1, '#6d4520'); c.fillStyle = g; c.beginPath(); c.moveTo(x, 32); c.lineTo(x, 9); c.lineTo(x + 5, 1 + (i % 3)); c.lineTo(x + 10, 9); c.lineTo(x + 10, 32); c.closePath(); c.fill(); c.strokeStyle = '#3f2611'; c.lineWidth = 1.1; c.stroke(); }
      c.fillStyle = '#5d3a1a'; c.fillRect(-2, 19, 178, 4); c.fillRect(244, 19, 178, 4); [172, 240].forEach(function (x) { A.block(c, x - 4, -8, 12, 42, 2, '#8a5a2c', 'matte'); });
    });
  }

  /* ---- 騎馬隊 ---- */
  function squad(x, y, th, n) {
    var q = G.sq = { x: x, y: y, th: th, m: 0, v: 0, r: [], tr: [], acc: 0, gal: 0, con: 0, blk: 0, coast: 0, still: 1 }, i; for (i = 70; i >= 0; i--) q.tr.push([x - Math.cos(th) * i * 3, y - Math.sin(th) * i * 3]);
    for (i = 0; i < n; i++) addR(null); q.r.forEach(function (r, i) { var t = goal(i); r.x = t[0]; r.y = t[1]; });
  }
  function addR(p) { var q = G.sq, i = q.r.length; if (i >= MAXR) return false; q.r.push({ x: p ? p.x : q.x, y: p ? p.y : q.y, th: q.th, f: i * 1.7 % 6, k: i ? 'h' + [0, 1, 0, 2, 1][i % 5] : 'cap', cd: 0 }); return true; }
  function goal(i) { var q = G.sq, s = SLOT[i], T = q.tr, n = T.length - 1, d = (s.b - q.acc) / 3, k = cl(n - d, 0, n), a = Math.floor(k), b = Math.min(n, a + 1), u = k - a, x = T[a][0] + (T[b][0] - T[a][0]) * u, y = T[a][1] + (T[b][1] - T[a][1]) * u, p = T[Math.max(0, a - 7)], e = T[Math.min(n, a + 7)], dx = e[0] - p[0], dy = e[1] - p[1], L = Math.hypot(dx, dy); if (L < 6) { dx = Math.cos(q.th); dy = Math.sin(q.th); L = 1; } return [cl(x - dy / L * s.l, 8, W - 8), y + dx / L * s.l]; }

  /* ---- 線 ---- */
  // 勢い：走った長さで増え、曲がった角度で減る。半径 100 より大きな曲線なら減らない
  function adv(m, turn, d) { return cl(m + d / 235 - Math.max(0, turn - d / 100) * 0.62, 0, 1); }
  function last() { return G.P[G.P.length - 1]; }
  function lineTo(x, y) { if (G.P.length - G.pi > 420) return; // 線の終わりから (x,y) まで、8px ごとの点を足す
    x = cl(x, FX0, FX1); y = cl(y, FY0, FY1); var P = G.P, e = last(), d = Math.hypot(x - e.x, y - e.y); while (d >= ST) { var n = { x: e.x + (x - e.x) / d * ST, y: e.y + (y - e.y) / d * ST }; P.push(n); var i = P.length - 3; if (i > G.pi + 2) { var s = P[i]; s.x = (P[i - 2].x + 2 * P[i - 1].x + 3 * s.x + 2 * P[i + 1].x + P[i + 2].x) / 9; s.y = (P[i - 2].y + 2 * P[i - 1].y + 3 * s.y + 2 * P[i + 1].y + P[i + 2].y) / 9; } e = n; d = Math.hypot(x - e.x, y - e.y); } plan();
  }
  function newLine() { var q = G.sq; G.P = [{ x: q.x, y: q.y, th: q.th }]; G.pi = 0; q.coast = 0; }
  // この先の線の向き・勢い・どの隊にどう当たるかを、本当の走りと同じ式で先に計算する
  function plan() {
    var P = G.P, i, n = P.length - 1, m = G.sq.m, th = G.sq.th, hit = {}; G.mk = []; for (i = G.pi + 1; i <= n; i++) { var a = P[Math.max(G.pi, i - 3)], b = P[Math.min(n, i + 3)]; P[i].th = Math.hypot(b.x - a.x, b.y - a.y) > 1 ? Math.atan2(b.y - a.y, b.x - a.x) : th; m = adv(m, Math.abs(K.angd(th, P[i].th)), ST); th = P[i].th; for (var k = 0; k < G.un.length; k++) { var u = G.un[k]; if (u.rout || hit[k] || u.shock > 0.6 && u.hitN > 2 || !inU(u, P[i].x, P[i].y, 9)) continue; hit[k] = 1; var al = u.n, bad = TY[u.t].front && u.shock <= 0 && Math.abs(K.angd(u.f, th + PI)) < FR, num = bad ? 0 : Math.min(al, Math.floor(m / TY[u.t].cost)); G.mk.push({ x: P[i].x, y: P[i].y, bad: bad, n: num, all: num >= al }); m = bad ? 0 : Math.max(0, m - num * TY[u.t].cost); } P[i].m = m; }
  }
  function inU(u, x, y, pad) { var dx = x - u.x, dy = y - u.y, a = dx * Math.cos(u.f) + dy * Math.sin(u.f), b = -dx * Math.sin(u.f) + dy * Math.cos(u.f); return Math.abs(a) < u.hd + pad && Math.abs(b) < u.hw + pad; }
  function onDown(x, y) {
    if (y < 60) { G.dr = 0; return; } var q = G.sq, e = G.P.length > 1 ? last() : null; G.dr = 1; G.tch = { x: x, y: y, t: 0.35 }; if (e && (G.P.length - G.pi) * ST > 56 && G.P.length - G.pi < 170 && Math.hypot(e.x - x, e.y - y) < 42) { lineTo(x, y); return; }
    if (Math.hypot(x - q.x, y - q.y) < 64) { G.dr = 2; return; } newLine(); lineTo(x, y); if (snd()) S.tone(300, 0.05, 'triangle', 0.05, 1.5);
  }
  function onMove(x, y) { var q = G.sq; if (!G.dr) return; if (G.dr === 2) { if (Math.hypot(x - q.x, y - q.y) < 24 || K.moved < 12) return; G.dr = 1; newLine(); } if (Math.hypot(x - last().x, y - last().y) > ST) lineTo(x, y); }
  function onUp() { if (G.dr === 2 && K.moved < 12) { newLine(); } G.dr = 0; }

  function stepSquad(dt) {
    var q = G.sq, P = G.P, i, r; q.con = Math.max(0, q.con - dt); q.blk = Math.max(0, q.blk - dt); var run = G.pi < P.length - 1, tv = q.blk > 0 ? 34 + 60 * q.m : 118 + 168 * q.m; if (!run) { if (q.coast > 0 && !G.dr) tv *= 0.75; else tv = 0; }
    q.v += (tv - q.v) * Math.min(1, dt * (tv > q.v ? 7 : tv ? 6 : 9)); if (!run && q.coast <= 0) { q.v = 0; q.m = Math.max(0, q.m - dt * 1.8); q.still += dt; if (G.dr) q.coast = 0; } else q.still = 0;
    var d = q.v * dt; while (d > 0.001 && (run || q.coast > 0)) { var ox = q.x, oy = q.y, s;
      if (run) { var p = P[G.pi + 1], L = Math.hypot(p.x - q.x, p.y - q.y); if (L <= d) { q.x = p.x; q.y = p.y; s = L; G.pi++; var tn = Math.abs(K.angd(q.th, p.th)); q.m = q.con > 0 ? Math.max(0, q.m - Math.max(0, tn - ST / 100) * 0.4) : adv(q.m, tn, ST); q.th = p.th; run = G.pi < P.length - 1; if (!run) q.coast = G.dr ? 0 : 34; } else { q.x += (p.x - q.x) / L * d; q.y += (p.y - q.y) / L * d; s = d; } }
      else { s = Math.min(d, q.coast); q.x = cl(q.x + Math.cos(q.th) * s, FX0, FX1); q.y = cl(q.y + Math.sin(q.th) * s, FY0, FY1); q.coast -= s; }
      d -= Math.max(s, 0.01); q.acc += Math.hypot(q.x - ox, q.y - oy); while (q.acc >= 3) { q.acc -= 3; q.tr.push([q.x, q.y]); if (q.tr.length > 90) q.tr.shift(); } }
    for (i = 0; i < q.r.length; i++) { r = q.r[i]; r.cd = Math.max(0, r.cd - dt); var t = i ? goal(i) : [q.x, q.y], dx = t[0] - r.x, dy = t[1] - r.y, D = Math.hypot(dx, dy), mv = Math.min(D, (q.v * 1.5 + 70) * dt); if (D > 0.01) { r.x += dx / D * mv; r.y += dy / D * mv; } var sp = mv / dt; if (sp > 25) { r.th += K.angd(r.th, Math.atan2(dy, dx)) * Math.min(1, dt * 14); r.f += dt * (5 + sp * 0.042); } else { r.th += K.angd(r.th, q.th) * Math.min(1, dt * 5); r.f = r.f + (Math.round(r.f) - r.f) * Math.min(1, dt * 8); } r.sp = sp; }
    if (G.pi > 220) { P.splice(0, 200); G.pi -= 200; }
    // ひづめ：音・土けむり・足あと
    if (q.v > 40) { q.gal -= dt * (3.2 + q.v * 0.022); if (q.gal <= 0) { q.gal += 1; if (snd()) { S.noise(150 + q.m * 60, 0.07, 0.1 + 0.16 * q.m, 0.5, 'lowpass'); S.tone(72 + q.m * 20, 0.07, 'sine', 0.08 + 0.1 * q.m, 0.6); S.noise(190, 0.06, 0.07 + 0.1 * q.m, 0.5, 'lowpass', 0.8, 0.07); } } G.dust -= dt * (14 + 34 * q.m) * q.v / 200; while (G.dust < 0) { G.dust += 1; r = K.pick(q.r); if (r) { K.puff(r.x - Math.cos(r.th) * 12, r.y - Math.sin(r.th) * 9, q.m > 0.8 ? 'rgba(255,240,205,.62)' : 'rgba(214,190,140,.55)', 1, 20, 6 + 5 * q.m, 0.7); mark(r.x, r.y); } } }
  }
  // 足あとと落とし物は、ためておいて 0.5 秒ごとに地面へまとめて描く（毎コマ地面を書きかえると重い）
  function mark(x, y) { if (G.mq.length < 60) G.mq.push([0, x, y]); }
  function litter(x, y) { G.mq.push([1, x, y]); }
  function mark0(x, y) { var c = G.mc; c.fillStyle = 'rgba(120,92,48,.16)'; c.beginPath(); c.ellipse(x + K.rnd(-4, 4), y + K.rnd(-3, 3), 2.6, 1.7, 0, 0, 6.283); c.fill(); }
  function fall(r, a, why) { // 味方が1騎落ちる
    G.why[why] = (G.why[why] || 0) + 1; var q = G.sq, i = q.r.indexOf(r); if (i < 0) return; if (i === 0) { if (q.r.length > 1) { i = q.r.length - 1; r = q.r[i]; } } q.r.splice(i, 1); body(r.k, r.x, r.y, r.th, a, 90 + 80 * Math.random(), 120, 1); if (snd()) { S.hurt(); } K.shake(4); G.lost++; if (q.r.length === 6 && !G.gd && !G.demo && !(G.warn > G.t)) { G.warn = G.t + 25; G.say = { t: 2, s: L('のこり6騎！ 緑の輪の味方を助けよう', 'Only 6 left! Pick up green rings'), c: '#a8f0b8' }; } if (G.gd || Math.random() < 0.66) G.al.push({ x: r.x, y: r.y, t: 0, f: 0, th: PI / 2, w: 0.7 });
  }
  function body(k, x, y, th, a, v, vz, big) { if (G.bd.length > 130) G.bd.shift(); G.bd.push({ k: k, x: x, y: y, z: 3, th: th, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: vz, r: 0, vr: (Math.random() < 0.5 ? -1 : 1) * (big ? 4 : K.rnd(6, 14)), l: big ? 1.6 : 1.9, big: big, hot: 0, b: 0 }); return G.bd[G.bd.length - 1]; }

  /* ---- 敵の隊 ---- */
  function unit(t, x, y, f, cols, rows, o) {
    var u = { t: t, x: x, y: y, f: f, men: [], n: 0, rout: 0, shock: 0, cd: K.rnd(1.5, 3), hw: (cols - 1) * 7.25 + 7, hd: (rows - 1) * 7.25 + 7, ph: Math.random() * 6, rows: rows, cols: cols, re: 0, hitN: 0, in: 1, camp: 0, id: G.uid = (G.uid || 0) + 1 }, i, j; for (i in o) u[i] = o[i]; var bc = Math.floor(cols / 2);
    for (j = 0; j < rows; j++) for (i = 0; i < cols; i++) { var fl = j === rows - 1 && i === bc && !u.nf, m = { u: u, k: fl ? 'flag' : t, a: ((rows - 1) / 2 - j) * 14.5, b: (i - (cols - 1) / 2) * 14.5, f: f, cd: 0, ph: Math.random() * 2, hp: 1 }; if (u.gen && fl) { m.k = t; } var p = slot(u, m); m.x = p[0]; m.y = p[1]; u.men.push(m); } u.n = u.tot = u.men.length; G.un.push(u); G.dirty = 1; return u;
  }
  function slot(u, m) { var c = Math.cos(u.f), s = Math.sin(u.f); return [u.x + m.a * c - m.b * s, u.y + m.a * s + m.b * c]; }
  // 欠けた列をつめて、組み直す
  function reform(u) { u.re = 0; var n = u.men.length; if (!n) return; var rows = Math.max(1, Math.min(u.rows, Math.round(n / Math.min(u.cols, 7)))), cols = Math.ceil(n / rows), i, fm = u.men.filter(function (m) { return m.k === 'flag'; })[0], L = u.men.filter(function (m) { return m !== fm; }).sort(function (a, b) { return a.b - b.b; }), sl = []; for (i = 0; i < n; i++) sl.push([i % rows, Math.floor(i / rows)]); function setS(m, j, c) { m.a = ((rows - 1) / 2 - j) * 14.5; m.b = (c - (cols - 1) / 2) * 14.5; } if (fm) { var k = Math.floor((cols - 1) / 2) * rows + rows - 1; k = Math.min(k, n - 1); setS(fm, sl[k][0], sl[k][1]); sl.splice(k, 1); } L.forEach(function (m, i) { setS(m, sl[i][0], sl[i][1]); }); u.hw = (cols - 1) * 7.25 + 7; u.hd = (rows - 1) * 7.25 + 7; G.dirty = 1; }
  function stepUnit(u, dt) {
    var q = G.sq, T = TY[u.t], i, m, dx = q.x - u.x, dy = q.y - u.y, D = Math.hypot(dx, dy), near = D < 250 && !u.in && !G.gd; if (u.shock > 0) { u.shock -= dt; if (u.shock <= 0) { u.shock = 0; u.hitN = 0; } } if (u.re && u.shock <= 0 && (u.re -= dt) <= 0) reform(u); u.near = near; if (!u.lock) G.un.forEach(function (e) { if (e === u || e.in && !e.side || u.in) return; var ax = u.x - e.x, ay = u.y - e.y, dd = Math.hypot(ax, ay) || 1, R = (u.hw + u.hd + e.hw + e.hd) / 2 + 12; if (dd < R) { u.x = cl(u.x + (ax || 0.1) / dd * 16 * dt, 40, 380); u.y += ay / dd * 10 * dt; u.lane = u.x; } });
    var want = near ? Math.atan2(dy, dx) : u.in && u.side ? (u.side > 0 ? 0 : PI) : PI / 2, da = K.angd(u.f, want), w = T.w * (u.shock > 0 ? 0 : 1); if (u.lock) w = 0; u.f += cl(da, -w * dt, w * dt); u.brace = u.t !== 'arch' && near && D < 200;
    if (!u.lock) { if (u.in && u.side) { u.x += u.side * 85 * dt; if ((u.lane - u.x) * u.side <= 0) u.in = 0; } else { var v = u.in ? 100 : T.v * (near ? 0.6 : 1) * (u.shock > 0 ? 0 : 1); if (u.y < CAMP - u.hd - 4) { u.y += v * dt; u.camp = 0; } else if (!u.in) { u.camp = 1; } if (u.in && u.y > u.in0) u.in = 0; if (u.t === 'arch' && !u.in && u.y > 330) u.y -= v * dt; if (!u.in) u.x += cl(u.lane - u.x, -4 * dt, 4 * dt); } }
    if (!u.in && u.y > CAMP - u.hd) u.y = CAMP - u.hd;
    if (u.camp && !G.demo) { G.hp -= dt * (0.7 + u.n * 0.13); G.campT = 0.4; if ((u.cd2 = (u.cd2 || 0) - dt) <= 0) { u.cd2 = 0.45; K.chunks(u.x + K.rnd(-u.hw, u.hw), 626, ['#a9733c', '#6d4520', '#d6a464'], 3, 90, 5); if (snd()) S.hit(1.4); K.shake(2); } }
    for (i = 0; i < u.men.length; i++) { m = u.men[i]; m.cd = Math.max(0, m.cd - dt); var p = slot(u, m), ex = p[0] - m.x, ey = p[1] - m.y, d = Math.hypot(ex, ey), mv = Math.min(d, (u.in ? 130 : 34) * dt); if (d > 0.01) { m.x += ex / d * mv; m.y += ey / d * mv; } m.f += K.angd(m.f, u.f) * Math.min(1, dt * 6); m.ph += dt * (u.in ? 6 : mv > 2 * dt ? 3.2 : 0); }
    if (u.t === 'arch' && !u.in && u.shock <= 0 && !G.gd) { u.cd -= dt; if (u.cd < 0) { if (D < 270 && u.n > 2) { u.cd = K.rnd(3.2, 4.2); var tx = cl(q.x + Math.cos(q.th) * q.v * 0.55, 30, 390), ty = cl(q.y + Math.sin(q.th) * q.v * 0.55, 90, 615); G.ar.push({ x: tx, y: ty, x0: u.x, y0: u.y, t: 0, T: 1.05, r: 34, n: Math.min(12, u.n), sd: Math.random() * 99 }); if (snd()) S.noise(2400, 0.18, 0.12, 0.5); } else u.cd = 0.4; } }
    if (!u.rout && u.n < u.tot * 0.34 && !u.lock) rout(u, 0);
  }
  function rout(u, flag) { if (u.rout) return; u.rout = 1; G.dirty = 1; var q = G.sq; u.men.forEach(function (m) { var a = Math.atan2(m.y - q.y, m.x - q.x) + K.rnd(-0.5, 0.5); G.fl.push({ x: m.x, y: m.y, k: m.k === 'flag' ? 'spear' : m.k, a: a, t: K.rnd(-0.3, 0.1), ph: Math.random() * 2, v: K.rnd(48, 74) }); }); u.men = []; u.n = 0; if (flag) { G.flags++; G.score += u.late ? 0 : 100; if (G.flags < 3) G.say = { t: 1.3, s: L('旗を取った！ 敵が逃げる', 'Flag down! They run'), c: '#ffe27a' }; if (snd()) S.gem(); } else if (snd()) S.tone(520, 0.35, 'sawtooth', 0.05, 0.5); G.un = G.un.filter(function (e) { return e !== u; }); }
  // 1人はね飛ばす。a＝飛ぶ向き、p＝強さ 0〜1
  function fling(m, a, p, how) {
    var u = m.u, i = u.men.indexOf(m); if (i < 0) return; u.men.splice(i, 1); u.n--; u.re = 0.9; var b = body(m.k, m.x, m.y, m.f, a + K.rnd(-0.35, 0.35), (80 + 300 * p) * K.rnd(0.6, 1.3), (100 + 265 * p) * K.rnd(0.65, 1.2)); b.hot = how === 'pin' ? 0 : p > 0.62 ? 0.3 : 0; b.p = p; count(m.x, m.y, p, u.late); if (how !== 'front') { u.hitN = (u.hitN || 0) + 1; if (u.hitN >= 3) { if (u.shock <= 0) G.dirty = 1; u.shock = 1.5; } }
    if (m.k === 'flag') { b.fl = 1; rout(u, 1); }
  }
  function count(x, y, p, late) {
    var c = G.ch, big; if (!c || c.done) c = G.ch = { n: 0, t: 0, pt: 0, p: 0 }; c.n++; c.t = 0; c.p = Math.max(c.p, p); G.kill++; var g = late ? 2 : 10 + Math.min(c.n, 50) * 2; if (late) c.late = 1; c.pt += g; G.score += g; c.pop = 0.14; if (G.demo) { K.sparks(x, y - 8, '#fff3c0', 2, 260); return; }
    K.sparks(x, y - 8, p > 0.75 ? '#fff6d0' : '#ffd27a', p > 0.7 ? 4 : 2, 180 + 260 * p, G.sq.th, 1.8, 0.3); if (Math.random() < 0.4) K.chunks(x, y, ['#c8322a', '#8d97a6', '#6b4526'], 1, 150 * p + 60, 5, G.sq.th, 1.4);
    S.kill(c.n * 0.8); if (c.n % 3 === 1) { S.hit(1 + p); } K.shake(2.5 + 5 * p); if (c.n === 1) { big = p > 0.8; if (p > 0.45) { K.stop(big ? 0.09 : 0.05); S.boom(0.5 + 0.5 * p); K.ring(x, y - 6, '#fff', 34 + 50 * p, 6 + 5 * p, 0.35); K.sparks(x, y - 8, '#fff', 10 + 14 * p, 460, G.sq.th, 1.6); K.puff(x, y, 'rgba(235,214,165,.8)', 8, 130, 12, 0.6); } }
    if (c.p > 0.72) { if (c.n === 6) K.slow(0.34, 0.5); if (c.n === 20) { K.slow(0.3, 0.6); K.ring(x, y - 6, '#ffe27a', 110, 10, 0.5); S.boom(1); } if (c.n === 36) { K.slow(0.25, 0.8); K.ring(x, y - 6, '#fff', 160, 14, 0.6); S.boom(1.2); K.flash('#fff0c0', 0.22); } }
  }
  function endCharge() { var c = G.ch; if (!c || c.done) return; c.done = 1; if (G.demo) return; if (c.n > G.best) G.best = c.n; if (c.n < 8) return; var t = c.n >= 40 ? 3 : c.n >= 22 ? 2 : c.n >= 10 ? 1 : 0, bn = c.late ? 0 : [0, 100, 400, 1000][t]; G.score += bn; if (t >= 2) G.bigN++; G.ban = { t: t > 1 ? 1.9 : 1.3, T: 0, n: c.n, k: t, pt: c.pt + bn }; if (t === 0) return; if (t === 1) S.up(); else { S.win(); K.shake(t * 4); } }

  /* ---- ぶつかり ---- */
  function clash(dt) {
    var q = G.sq, i, j, k, r, m, u, R = q.r, fr = 0; for (j = G.un.length - 1; j >= 0; j--) { u = G.un[j]; if (!u || Math.hypot(u.x - q.x, u.y - q.y) > 230) continue;
      for (i = 0; i < R.length; i++) { r = R[i]; if (u.rout) break; for (k = u.men.length - 1; k >= 0; k--) { m = u.men[k]; if (!m) continue; var dx = m.x - r.x, dy = m.y - r.y; if (dx * dx + dy * dy > 150) continue; var T = TY[u.t], head = r.sp > 30 ? r.th : q.th, front = T.front && u.shock <= 0 && Math.abs(K.angd(m.f, head + PI)) < FR; q.con = 0.22;
        if (front && q.v > 30 || q.m < 0.07) { // 槍の正面、または勢い切れ
          q.blk = 0.25; if (m.cd > 0) continue; m.cd = K.rnd(0.7, 1.1); var a = Math.atan2(-dy, -dx); var im = q.m; if (front) { q.m = Math.max(0, q.m - 0.17); fr = 1; K.sparks((m.x + r.x) / 2, (m.y + r.y) / 2 - 10, '#ff5a3a', 7, 260, a, 1.4); if (snd()) S.clang(); if (r.cd <= 0) { r.cd = 0.5; if (Math.random() < (u.t === 'shield' ? 0.16 : 0.4 + 0.36 * im)) { K.stop(0.04); fall(r, a, 'front'); G.fell = 1.2; if (!R.length) return; break; } } if (Math.random() < 0.22 + 0.2 * q.m) { fling(m, head, 0.25, 'front'); if (u.rout) break; } }
          else { if (r.cd <= 0) { r.cd = 0.9; if (Math.random() < 0.2) { fall(r, a, 'stuck'); G.fell = 1.2; if (!R.length) return; break; } } if (Math.random() < 0.3) { fling(m, head, 0.15, 'front'); if (u.rout) break; } }
        } else { var p = q.m, side = K.angd(head, Math.atan2(dy, dx)); fling(m, head + cl(side, -1, 1) * 0.55, p); q.m = Math.max(0, q.m - T.cost); if (u.rout) break; } } } }
    // 逃げる兵はただではねられる
    for (k = G.fl.length - 1; k >= 0; k--) { m = G.fl[k]; for (i = 0; i < R.length; i++) { r = R[i]; if ((m.x - r.x) * (m.x - r.x) + (m.y - r.y) * (m.y - r.y) < 160 && q.v > 40) { G.fl.splice(k, 1); body(m.k, m.x, m.y, m.a, r.th + K.rnd(-0.6, 0.6), 80 + 170 * q.m, 90 + 170 * q.m); G.score += 10; G.chase++; count(m.x, m.y, Math.min(q.m, 0.7)); break; } } }
    // 飛んだ兵が、立っている兵をなぎ倒す（ボウリング）
    for (i = 0; i < G.bd.length; i++) { var b = G.bd[i]; if (b.hot <= 0) continue; b.hot -= dt; if (b.z > 26) continue; for (j = 0; j < G.un.length; j++) { u = G.un[j]; for (k = u.men.length - 1; k >= 0; k--) { m = u.men[k]; if (Math.abs(m.x - b.x) < 9 && Math.abs(m.y - b.y) < 9) { b.hot = 0; b.vx *= 0.6; b.vy *= 0.6; if (m.k !== 'shield' || b.p > 0.85) fling(m, Math.atan2(b.vy, b.vx), b.p * 0.7, 'pin'); break; } } if (b.hot <= 0) break; } }
    if (fr) { K.shake(5); G.front = 1; }
  }
  function stepBodies(dt) {
    var i, b; for (i = G.bd.length - 1; i >= 0; i--) { b = G.bd[i]; b.l -= dt; if (b.l <= 0) { G.bd.splice(i, 1); continue; } if (b.z > 0 || b.vz > 0) { b.vz -= 560 * dt; b.z += b.vz * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.vr * dt; if (b.x < 6 || b.x > W - 6) b.vx *= -0.4; if (b.z <= 0) { b.z = 0; if (!b.b && b.vz < -130 && !b.big) { b.b = 1; b.vz *= -0.32; b.vx *= 0.5; b.vy *= 0.5; b.vr *= 0.6; K.puff(b.x, b.y, 'rgba(220,196,146,.55)', 2, 40, 6, 0.5); } else { b.vz = 0; b.vx = b.vy = 0; b.r = (Math.sin(b.r) >= 0 ? 1 : -1) * PI / 2; if (Math.random() < 0.5) litter(b.x, b.y); } } } }
    for (i = G.fl.length - 1; i >= 0; i--) { b = G.fl[i]; b.t += dt; if (b.t < 0) continue; b.ph += dt * 7; var up = K.angd(b.a, b.x < 60 ? PI : b.x > 360 ? 0 : -PI / 2); b.a += up * Math.min(1, dt * 0.7); b.x += Math.cos(b.a) * b.v * dt; b.y += Math.sin(b.a) * b.v * dt; if (b.y > 612) b.y = 612; if (b.x < -14 || b.x > W + 14 || b.y < 66) G.fl.splice(i, 1); }
    for (i = G.al.length - 1; i >= 0; i--) { b = G.al[i]; b.w -= dt; if (b.w > 0) continue; b.t += dt; b.f += dt * 6; b.th = Math.atan2(650 - b.y, 208 - b.x); b.x += Math.cos(b.th) * 26 * dt; b.y += Math.sin(b.th) * 26 * dt; var q = G.sq, got = 0; for (var k = 0; k < q.r.length; k++) if (Math.hypot(q.r[k].x - b.x, q.r[k].y - b.y) < 18) { got = 1; break; } if (got && addR(b)) { G.al.splice(i, 1); K.ring(b.x, b.y - 8, '#7ef0a0', 26, 5, 0.35); if (snd()) S.coin(5); } else if (b.y > 640) { G.al.splice(i, 1); G.res++; } }
    if (G.res > 0 && G.sq.y > 500 && G.sq.r.length < MAXR) { G.rt = (G.rt || 0) + dt; if (G.rt > 0.35) { G.rt = 0; G.res--; addR({ x: 208, y: 640 }); if (snd()) S.coin(5); } }
  }
  function litter0(x, y) { var c = G.mc, a = Math.random() * 6.28; c.strokeStyle = 'rgba(96,66,36,.5)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x - Math.cos(a) * 7, y - Math.sin(a) * 5); c.lineTo(x + Math.cos(a) * 7, y + Math.sin(a) * 5); c.stroke(); }
  function stepArrows(dt) { for (var i = G.ar.length - 1; i >= 0; i--) { var a = G.ar[i], q = G.sq; a.t += dt; if (a.t < a.T || a.hit) { if (a.t > a.T + 0.7) G.ar.splice(i, 1); continue; } a.hit = 1; if (snd()) { S.noise(1300, 0.12, 0.2, 0.4); S.hit(0.8); } K.puff(a.x, a.y, 'rgba(214,190,140,.6)', 5, 60, 8, 0.5); var n = 0; for (var k = q.r.length - 1; k >= 0 && n < 3; k--) { var r = q.r[k]; if (r && Math.hypot(r.x - a.x, (r.y - a.y) * 1.2) < a.r && Math.random() < 0.4) { fall(r, Math.random() * 6.28, 'arrow'); n++; } } } }

  /* ---- 敵の騎馬・敵将 ---- */
  function cavalry(x, y, n, o) { var e = { x: x, y: y, th: PI / 2, v: 0, st: 'wait', t: 1.2, r: [], tr: [], acc: 0 }, i; for (i in o) e[i] = o[i]; for (i = 40; i >= 0; i--) e.tr.push([x, y - i * 3]); for (i = 0; i < n; i++) e.r.push({ x: x, y: y - 20, th: PI / 2, f: i * 1.3, b: Math.ceil(i / 2) * 15, l: i ? (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 11 : 0 }); G.cv.push(e); return e; }
  function stepCav(e, dt) {
    var q = G.sq, i, r, D = Math.hypot(q.x - e.x, q.y - e.y), v = 0; e.t -= dt;
    if (e.st === 'wait') { v = 0; if (e.y < 120) { v = 90; e.th += K.angd(e.th, PI / 2) * Math.min(1, dt * 4); } else { var a = Math.atan2(q.y - e.y, q.x - e.x); e.th += cl(K.angd(e.th, a), -2.4 * dt, 2.4 * dt); if (e.t <= 0 && Math.abs(K.angd(e.th, a)) < 0.2) { e.st = 'aim'; e.t = 1.25; } } }
    else if (e.st === 'aim') { if (e.t > 0.5) { a = Math.atan2(q.y + Math.sin(q.th) * q.v * 0.35 - e.y, q.x + Math.cos(q.th) * q.v * 0.35 - e.x); e.th += cl(K.angd(e.th, a), -1.6 * dt, 1.6 * dt); } if (!e.horn) { e.horn = 1; if (snd()) S.alert(); } if (e.t <= 0) { e.st = 'run'; e.go = Math.min(420, D + 130); e.horn = 0; if (snd()) S.dash(); } }
    else if (e.st === 'run') { v = 235; e.go -= e.v * dt; if (e.go <= 0 || e.x < 24 || e.x > 396 || e.y < 84 || e.y > 606) { e.st = 'turn'; e.t = 1.5; } }
    else { v = 95; var c = Math.atan2(300 - e.y, 210 - e.x); e.th += cl(K.angd(e.th, c), -2.2 * dt, 2.2 * dt); if (e.t <= 0) { e.st = 'wait'; e.t = K.rnd(0.6, 1.4); } }
    e.v += (v - e.v) * Math.min(1, dt * 6); var ox = e.x, oy = e.y; e.x = cl(e.x + Math.cos(e.th) * e.v * dt, 16, 404); e.y = Math.min(612, e.y + Math.sin(e.th) * e.v * dt); e.acc += Math.hypot(e.x - ox, e.y - oy); while (e.acc >= 3) { e.acc -= 3; e.tr.push([e.x, e.y]); if (e.tr.length > 50) e.tr.shift(); }
    for (i = e.r.length - 1; i >= 0; i--) { r = e.r[i]; var T = e.tr, k = Math.max(0, T.length - 1 - Math.round(r.b / 3)), p = T[k], tx = p[0] - Math.sin(e.th) * r.l, ty = p[1] + Math.cos(e.th) * r.l; if (!i) { tx = e.x; ty = e.y; } var dx = tx - r.x, dy = ty - r.y, d = Math.hypot(dx, dy), mv = Math.min(d, (e.v * 1.4 + 60) * dt); if (d > 0.01) { r.x += dx / d * mv; r.y += dy / d * mv; } r.f += dt * (mv / dt > 25 ? 5 + e.v * 0.04 : 0); r.th += K.angd(r.th, mv / dt > 25 ? Math.atan2(dy, dx) : e.th) * Math.min(1, dt * 10);
      for (var j = 0; j < q.r.length; j++) { var s = q.r[j]; if (Math.hypot(s.x - r.x, s.y - r.y) > 14) continue; q.con = 0.2; var hd = Math.abs(K.angd(r.th, q.th + PI)) < FR, em = e.st === 'run' ? 0.62 : 0.05, win = hd ? q.m > em + 0.1 : q.m > 0.2 && !(e.st === 'run' && Math.abs(K.angd(Math.atan2(s.y - r.y, s.x - r.x), r.th)) < 0.7 && q.m < 0.6); if (win) { e.r.splice(i, 1); body('rc', r.x, r.y, r.th, q.th + K.rnd(-0.5, 0.5), 120 + 160 * q.m, 160 + 120 * q.m, 1); q.m = Math.max(0, q.m - 0.045); G.score += 40; G.cavK++; count(r.x, r.y, Math.max(0.5, q.m)); if (snd()) S.boom(0.6); break; } else if (e.st === 'run' && s.cd <= 0) { s.cd = 0.5; r.b2 = 1; if (Math.random() < 0.38) { fall(s, r.th, 'cav'); q.m = Math.max(0, q.m - 0.12); G.fell = 1.2; K.stop(0.03); if (!q.r.length) return; break; } } } }
  }
  function general(x, y) { G.gen = { x: x, y: y, th: PI / 2, f: 0, hp: 8, mx: 8, iv: 0, st: 'guard', t: 0, u: unit('guard', x, y, PI / 2, 9, 4, { in0: 245, lane: 210, gen: 1, nf: 1 }) }; }
  function stepGen(dt) {
    var g = G.gen, q = G.sq, i, v = 0, tx, ty; if (!g || g.dead) return; g.iv = Math.max(0, g.iv - dt); g.t += dt; if (g.st === 'guard') { var u = g.u; if (u.rout || u.n <= 0) { g.st = 'run'; g.t = 0; g.a = q.x < 210 ? 0 : PI; G.say = { t: 1.8, s: L('敵将が逃げた！ 追え！', 'The general runs! Chase!'), c: '#ffb0a0' }; if (snd()) S.alert(); } else { tx = u.x - Math.cos(u.f) * (u.hd + 13); ty = u.y - Math.sin(u.f) * (u.hd + 13); if (u.in) { g.x = tx; g.y = ty; } v = Math.min(80, Math.hypot(tx - g.x, ty - g.y) * 4); } }
    if (g.st === 'run') { g.a += dt * 0.55 * (g.dir || (g.dir = Math.random() < 0.5 ? 1 : -1)); tx = 210 + Math.cos(g.a) * 150; ty = 330 + Math.sin(g.a) * 190; v = Math.max(62, 108 - g.t * 2.2); if (g.t > 9 && !g.re && g.hp > 1) { g.re = 1; g.st = 'guard'; g.u = unit('guard', 210, 40, PI / 2, 7, 3, { in0: 170, lane: 210, gen: 1, nf: 1 }); G.say = { t: 1.8, s: L('敵将に加勢が来た！', 'Guards join the general!'), c: '#ffb0a0' }; } }
    var dx = tx - g.x, dy = ty - g.y, d = Math.hypot(dx, dy); if (d > 1.5) { var mv = Math.min(d, v * dt); g.x += dx / d * mv; g.y += dy / d * mv; } var sp = d > 3 ? v : 0; g.th += K.angd(g.th, sp > 20 ? Math.atan2(dy, dx) : g.u.f) * Math.min(1, dt * 7); g.f += dt * (sp > 20 ? 9 : 0);
    if (g.iv <= 0) for (i = 0; i < q.r.length; i++) if (Math.hypot(q.r[i].x - g.x, q.r[i].y - g.y) < 19 && q.m > 0.15) { var dm = q.m > 0.8 ? 4 : q.m > 0.45 ? 2 : 1; g.hp -= dm; g.iv = 1.1; g.fl = 0.2; count(g.x, g.y, q.m); G.score += dm * 150; K.stop(0.12); K.shake(8 + dm); S.crit(); S.boom(0.9); K.sparks(g.x, g.y - 14, '#fff3c0', 20, 420, q.th, 1.4); K.ring(g.x, g.y - 10, '#ffe27a', 60, 8, 0.4); K.num(g.x, g.y - 44, '-' + dm, dm > 2 ? '#ffb02e' : '#fff', 22 + dm * 3, 0.9);
      if (g.hp <= 0) { g.dead = 1; body('gen', g.x, g.y, g.th, q.th, 170, 300, 1).sc = 1.25; K.slow(0.22, 1.5); K.shake(16); K.flash('#fff2c0', 0.4); K.ring(g.x, g.y, '#fff', 200, 14, 0.8); K.sparks(g.x, g.y - 14, '#ffd23a', 40, 560); S.boom(1.4); G.un.slice().forEach(function (u) { rout(u, 0); }); G.cv.forEach(function (e) { e.r.forEach(function (r) { body('rc', r.x, r.y, r.th, Math.random() * 6, 90, 140, 1); }); }); G.cv = []; G.over = 2.6; G.won = 1; G.score += 2000; G.say = { t: 2.4, s: L('敵将を討ちとった！', 'The general falls!'), c: '#ffe27a' }; } else if (g.fl) { K.slow(0.4, 0.35); } break; }
  }

  /* ---- 波 ---- */
  function lanes(n) { var a = n === 1 ? [K.rnd(130, 290)] : n === 2 ? [K.rnd(92, 130), K.rnd(290, 328)] : [80, 210, 340].map(function (x) { return x + K.rnd(-12, 12); }); return K.shuffle(a); }
  function wave(n) {
    G.wv = n; G.wt = 0; G.q = []; G.more = 0; var l2 = lanes(2), l3 = lanes(3), sd = Math.random() < 0.5 ? -1 : 1; function add(t, k, x, c, r, y, side) { G.q.push({ t: t, k: k, x: x, c: c, r: r, y: y || K.rnd(200, 260), side: side || 0 }); }
    if (n === 1) { add(0, 'spear', l2[0], 7, 3, 280); add(5, 'spear', l2[1], 7, 3, 260); }
    if (n === 2) { add(0, 'spear', l3[0], 8, 3, 335); add(1, 'spear', l3[1], 7, 3, 260); add(3, 'arch', l3[2], 7, 2, 195); add(11, 'spear', 210 + sd * 90, 7, 3, K.rnd(280, 380), sd); }
    if (n === 3) { add(0, 'shield', l3[0], 8, 3, 325); add(1.5, 'spear', l3[1], 8, 3, 265); add(3, 'arch', l3[2], 7, 2, 195); add(9, 'spear', 210 + sd * 90, 8, 3, K.rnd(260, 370), sd); add(16, 'shield', 210 - sd * 90, 7, 3, K.rnd(260, 370), -sd); }
    if (n === 4) { add(0, 'cav', K.rnd(120, 300), 9); add(1, 'spear', l2[0], 8, 4, 335); add(3, 'shield', l2[1], 8, 3, 265); add(11, 'spear', 210 + sd * 90, 8, 3, K.rnd(250, 350), sd); add(16, 'arch', K.rnd(120, 300), 7, 2, 195); add(23, 'spear', 210 - sd * 90, 8, 3, K.rnd(250, 350), -sd); }
    if (n === 5) { add(0, 'gen', 210); add(1.5, 'spear', l2[0], 7, 3, 375); add(4, 'arch', l2[1], 7, 2, 195); add(10, 'cav', K.rnd(100, 320), 8); add(18, 'spear', 210 + sd * 90, 8, 3, K.rnd(260, 370), sd); G.sd = sd; }
    if (n > 1) { var a = Math.min(MAXR - G.sq.r.length, n === 5 ? 7 : 5); G.res = Math.max(G.res, a); } G.say = { t: 2, s: n === 5 ? L('第5波　敵将が来た！', 'Wave 5: the general!') : L('第' + n + '波', 'Wave ' + n) + (n === 4 ? L('　敵の騎馬隊！', ': enemy cavalry!') : n === 3 ? L('　盾の隊！', ': shields!') : n === 2 ? L('　弓に気をつけて', ': watch the archers') : ''), c: '#fff' }; if (snd()) { S.tone(196, 0.5, 'sawtooth', 0.07, 1.01); S.tone(294, 0.7, 'sawtooth', 0.06, 1.01, 0.22); }
  }
  function spawn(s) { if (s.k === 'cav') cavalry(s.x, 50, s.c); else if (s.k === 'gen') general(210, 30); else if (s.side) unit(s.k, s.side < 0 ? -40 : W + 40, s.y, s.side < 0 ? 0 : PI, s.c, s.r, { in0: s.y, lane: s.x, side: -s.side }); else unit(s.k, s.x, 30, PI / 2, s.c, s.r, { in0: s.y, lane: s.x }); }
  function stepWave(dt) {
    if (!G.wv || G.over) return; G.wt += dt; for (var i = G.q.length - 1; i >= 0; i--) if (G.q[i].t <= G.wt) { spawn(G.q[i]); G.q.splice(i, 1); }
    var none = !G.un.length && !G.cv.length && !G.q.length; if (G.wv < 5) { if (none) { G.calm += dt; if (G.calm > 2.2) { G.calm = 0; wave(G.wv + 1); } } else { G.calm = 0; if (G.wt > [0, 30, 36, 40, 42][G.wv] && !G.q.length) wave(G.wv + 1); } } else if (G.un.length < 8 && G.wt > 30 + (G.more < 3 ? G.more * 14 : 42 + (G.more - 3) * 5)) { G.more++; G.sd = -G.sd; spawn({ k: G.more % 2 ? 'spear' : 'shield', x: 210 + G.sd * 90, y: K.rnd(230, 340), c: 7, r: 3, side: G.sd }); if (G.more > 3) G.un[G.un.length - 1].late = 1; }
  }

  /* ---- 進み ---- */
  function reset() {
    G.mq = []; G.un = []; G.bd = []; G.fl = []; G.al = []; G.ar = []; G.cv = []; G.gen = null; G.q = []; G.P = []; G.mk = []; G.pi = 0; G.dr = 0; G.ch = null; G.ban = null; G.say = null; G.score = 0; G.kill = 0; G.best = 0; G.bigN = 0; G.flags = 0; G.chase = 0; G.cavK = 0; G.lost = 0; G.warn = 0; G.why = {}; G.res = 0; G.hp = G.mhp = 100; G.wv = 0; G.wt = 0; G.calm = 0; G.over = 0; G.won = 0; G.dust = 0; G.campT = 0; G.fell = 0; G.t = 0; G.fade = 0; G.gd = 0; G.demo = K.state === 'title'; if (!G.mark) { G.mark = A.canvas(G.bg.width, G.bg.height); G.mark.lw = W; G.mark.lh = H; G.mc = G.mark.getContext('2d'); G.mc.scale(G.bg.width / W, G.bg.height / H); } G.mc.globalAlpha = 1; G.mc.drawImage(G.bg, 0, 0, W, H); squad(210, 560, -PI / 2, MAXR); G.P = [{ x: 210, y: 560, th: -PI / 2 }];
  }
  function update(dt) {
    G.t += dt; G.dirty = 0; stepSquad(dt); G.un.slice().forEach(function (u) { stepUnit(u, dt); }); G.cv.slice().forEach(function (e) { stepCav(e, dt); }); G.cv = G.cv.filter(function (e) { if (e.r.length && e.r.length < 3 && e.st === 'turn') { e.r.forEach(function (r) { G.fl.push({ x: r.x, y: r.y, k: 'rc', a: r.x < 210 ? PI : 0, t: 0, ph: r.f, v: 120 }); }); return false; } return e.r.length; }); clash(dt); stepGen(dt); stepBodies(dt); stepArrows(dt); if (!G.demo && !G.gd) stepWave(dt); if (G.gd) stepLesson(dt);
    G.pt2 = (G.pt2 || 0) - dt; if (G.P.length - G.pi > 1 && (G.pt2 < 0 || G.dirty)) { G.pt2 = 0.12; plan(); } else if (G.P.length - G.pi <= 1) G.mk = [];
    if (G.ch && !G.ch.done) { G.ch.t += dt; if (G.ch.pop > 0) G.ch.pop -= dt; if (G.ch.t > 0.85) endCharge(); } if (G.ban) { G.ban.T += dt; if (G.ban.T > G.ban.t) G.ban = null; } if (G.say) { G.say.t -= dt; if (G.say.t <= 0) G.say = null; } if (G.tch) { G.tch.t -= dt; if (G.tch.t <= 0) G.tch = null; } G.campT = Math.max(0, G.campT - dt); G.fell = Math.max(0, G.fell - dt);
    G.fade += dt; G.mt = (G.mt || 0) + dt; if (G.mt > 0.5 && G.mq.length) { G.mt = 0; G.mq.forEach(function (a) { (a[0] ? litter0 : mark0)(a[1], a[2]); }); G.mq = []; } if (G.fade > 1.5) { G.fade = 0; var c = G.mc; c.globalAlpha = 0.07; c.drawImage(G.bg, 0, 0, W, H); c.globalAlpha = 1; } K.heat += ((G.ch && !G.ch.done ? 1 : 0.25 + 0.5 * G.sq.m) - K.heat) * Math.min(1, dt * 3);
    if (G.demo || G.gd) return; if (G.over) { G.over -= dt; if (G.over <= 0) finish(); } else if (G.hp <= 0) { G.hp = 0; G.over = 1.6; G.say = { t: 1.6, s: L('陣が落ちた…', 'The camp has fallen...'), c: '#ffb0a0' }; K.shake(14); S.boom(1.3); K.chunks(210, 640, ['#a9733c', '#5f93e6', '#f1ead6'], 26, 240, 7); } else if (!G.sq.r.length) { G.over = 1.5; G.sq.v = 0; G.P = [{ x: G.sq.x, y: G.sq.y, th: 0 }]; G.pi = 0; G.say = { t: 1.5, s: L('騎馬隊が全滅…', 'The riders are gone...'), c: '#ffb0a0' }; }
  }
  function finish() {
    endCharge(); var w = G.won, hp = Math.ceil(G.hp); var fast = w ? Math.max(0, Math.round((260 - G.t) * 25)) : 0; if (w) G.score += hp * 10 + G.sq.r.length * 60 + fast; K.end({ win: !!w, stars: G.score >= 29000 ? 3 : G.score >= 22000 ? 2 : 1, title: w ? L('敵将を討ちとった！', 'Victory!') : G.hp <= 0 ? L('陣が落ちた…', 'The camp fell...') : L('騎馬隊が全滅…', 'No riders left...'), sub: w ? L('残った騎馬 ', 'Riders left ') + G.sq.r.length + L('騎', '') + (G.score < 29000 ? L('　次の星まで ', '   Next star in ') + Math.ceil((G.score < 22000 ? 22000 : 29000) - G.score).toLocaleString() : '') : L('第', 'Wave ') + G.wv + L('波まで守った（全5波）', ' of 5'), score: Math.round(G.score), lines: [[L('いちばん大きい突撃', 'Biggest charge'), G.best + L('人', '')], [L('なぎ倒した敵', 'Enemies swept'), G.kill + L('人', '')], [L('うばった旗', 'Flags taken'), G.flags + L('本', '')]].concat(fast ? [[L('早く勝ったおまけ', 'Fast win bonus'), '+' + fast.toLocaleString()]] : []), tip: w ? (G.best < 40 ? L('2隊が一直線にならんだ時が、大突破のねらい目', 'Wait until two units line up, then hit both at once') : '') : G.lost > 12 ? L('赤いギザギザをさけて、横か後ろから突っこもう', 'Avoid the red spikes. Ride wide and hit the side or back') : L('線は敵の向こうまで長く。中で止まると囲まれる', 'Draw your line well past the enemy. Never stop inside') });
  }

  /* ---- 題の画面の後ろ：かってに突撃をくり返す ---- */
  function idle(dt) {
    if (K.state !== 'title') { stepBodies(dt); return; } if (!G.demo) { reset(); G.demo = 1; } var q = G.sq; if (G.un.length < 3 && !(G.dw > 0)) { G.dw = 0.5; var x = K.rnd(80, 340), y = K.rnd(150, 520); if (Math.hypot(x - q.x, y - q.y) > 130 && G.un.every(function (u) { return Math.hypot(u.x - x, u.y - y) > 95; })) unit(K.pick(['spear', 'spear', 'shield', 'arch']), x, y, K.rnd(0, 6.28), 7, 3, { lock: 1, in: 0 }); } G.dw -= dt; while (q.r.length < MAXR) addR({ x: q.x, y: q.y });
    if (G.P.length - G.pi < 6 && G.un.length) { var u = G.un.slice().sort(function (a, b) { return Math.hypot(b.x - q.x, b.y - q.y) - Math.hypot(a.x - q.x, a.y - q.y); })[0], a = Math.atan2(u.y - q.y, u.x - q.x); u.f = a + PI / 2; newLine(); lineTo(u.x, u.y); lineTo(u.x + Math.cos(a) * 160, u.y + Math.sin(a) * 160); } update(dt);
  }

  /* ---- 手本 ---- */
  function lesson(n) {
    G.gd = n; G.un = []; G.fl = []; G.ch = null; G.gk = 0; G.gr = 0; G.front = 0; var q = G.sq; if (n === 1) { squad(80, 590, -1.05, MAXR); G.P = [{ x: q.x, y: q.y, th: -1.05 }]; newLine(); unit('spear', 214, 330, -1.13 + PI / 2, 5, 6, { lock: 1, in: 0 }); }
    if (n === 2) { squad(210, 590, -PI / 2, MAXR); newLine(); unit('spear', 210, 340, PI / 2, 8, 3, { lock: 1, in: 0 }); } if (n === 3) { squad(210, 590, -PI / 2, MAXR); newLine(); unit('spear', 340, 420, 0, 7, 3, { lock: 1, in: 0 }); unit('spear', 340, 220, 0, 7, 3, { lock: 1, in: 0 }); }
  }
  function stepLesson(dt) { G.gk = Math.max(G.gk, G.ch ? G.ch.n : 0); while (G.sq.r.length < 10) addR({ x: 210, y: 640 }); var few = G.un.reduce(function (a, u) { return a + u.n; }, 0) < (G.gd === 3 ? 21 : 12); if (!G.un.length || (G.front || few) && G.sq.still > 0.6) { G.gr += dt; if (G.gr > 1.3 && !(K.gd && K.gd.ok > 0)) { lesson(G.gd); } } }
  function guide() {
    return [{ say: L('馬から敵の向こうまで、線を引こう', 'Draw a line through the enemy'), y: 636, enter: function () { lesson(1); }, hand: function () { return riding() ? null : { k: 'drag', p: [[82, 584], [322, 112]], v: 0.55 }; }, done: function () { return G.gk >= 10 && (!G.ch || G.ch.done || G.gk >= 24); }, ok: L('ばっちり！ なぎ倒した！', 'What a charge!') },
      { say: function () { return G.front ? L('赤い側は槍！ 後ろへ回ろう', 'Red side is spears! Go around') : L('赤いギザギザは槍。後ろへ回ろう', 'Red spikes hurt. Go around back'); }, y: 636, enter: function () { lesson(2); }, hand: function () { return riding() ? null : { k: 'drag', p: arc(), v: 0.42 }; }, done: function () { return G.gk >= 9 && (!G.ch || G.ch.done || G.gk >= 18); }, ok: L('そう！ 横と後ろは紙と同じ', 'Yes! Sides and back are weak') },
      { say: L('長くまっすぐ＝白い線。2隊まとめて！', 'Long and straight = white. Hit both!'), y: 636, last: 1, enter: function () { lesson(3); }, hand: function () { return riding() ? null : { k: 'drag', p: [[210, 584], [280, 592], [325, 560], [340, 500], [340, 100]], v: 0.42 }; }, done: function () { return G.gk >= 20 && (!G.ch || G.ch.done || G.gk >= 34); }, ok: L('お見事！ 本番だ', 'Superb! Now for real') }];
  }
  function riding() { return G.P.length - G.pi > 1 || G.sq.con > 0; }
  function arc() { var a = [[210, 584], [130, 560], [66, 480], [46, 380], [62, 250], [110, 160], [170, 130], [208, 170], [212, 300], [212, 430]]; return a; }

  /* ---- 描く ---- */
  function lineCol(m) { return m < 0.4 ? 0 : m < 0.8 ? 1 : 2; }
  var LC = ['#3f8dff', '#ffbe1e', '#ffffff'], LE = ['#12306e', '#7a4200', '#e8641a'];
  function drawLine(c) {
    var P = G.P, i, k, s = G.pi, n = P.length - 1; if (n - s < 1) return; c.lineJoin = 'round'; for (var pass = 0; pass < 2; pass++) { c.lineCap = pass ? 'butt' : 'round'; k = -1; c.lineWidth = pass ? 5 : 9.5; for (i = s; i < n; i++) { var q = lineCol(P[i + 1].m || 0); if (q !== k) { if (k >= 0) c.stroke(); k = q; c.strokeStyle = pass ? LC[k] : LE[k]; c.beginPath(); if (i === s) c.moveTo(G.sq.x, G.sq.y); else c.moveTo(P[i].x, P[i].y); } c.lineTo(P[i + 1].x, P[i + 1].y); } c.stroke(); }
    c.lineCap = 'round'; c.strokeStyle = 'rgba(20,30,60,.5)'; c.lineWidth = 2; c.beginPath(); var of = (G.t * 7) % 6; for (i = s + 2 + Math.floor(of); i < n - 1; i += 6) { var p = P[i], cs = Math.cos(p.th), sn = Math.sin(p.th); c.moveTo(p.x - cs * 3 + sn * 3, p.y - sn * 3 - cs * 3); c.lineTo(p.x + cs, p.y + sn); c.lineTo(p.x - cs * 3 - sn * 3, p.y - sn * 3 + cs * 3); } c.stroke();
    p = P[n]; var a = p.th || 0, e = lineCol(p.m || 0); c.save(); c.translate(p.x, p.y); c.rotate(a); c.fillStyle = LC[e]; c.strokeStyle = LE[e]; c.lineWidth = 3; c.lineJoin = 'round'; c.beginPath(); c.moveTo(15, 0); c.lineTo(-4, -10); c.lineTo(0, 0); c.lineTo(-4, 10); c.closePath(); c.stroke(); c.fill(); c.restore();
  }
  // 線が隊に当たる所：金の丸＝はね飛ばせる人数、赤いバツ＝槍の正面
  function drawMk(c) { G.mk.forEach(function (m) { if (m.bad) { c.fillStyle = '#e0261c'; c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.beginPath(); c.arc(m.x, m.y, 13, 0, 6.283); c.fill(); c.stroke(); c.lineWidth = 3.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(m.x - 5, m.y - 5); c.lineTo(m.x + 5, m.y + 5); c.moveTo(m.x + 5, m.y - 5); c.lineTo(m.x - 5, m.y + 5); c.stroke(); } else if (m.n > 0) { c.fillStyle = m.all ? '#ffc21e' : '#e9e2cc'; c.strokeStyle = m.all ? '#7a4200' : '#6a5a3a'; c.lineWidth = 2.5; c.beginPath(); c.arc(m.x, m.y, 14, 0, 6.283); c.fill(); c.stroke(); K.text(c, m.n, m.x, m.y + 1, 16, m.all ? '#3a1c00' : '#4a4030'); } }); }
  function drawBase(c, u) { // 隊の足元：正面だけ赤いギザギザ
    var hw = u.hw + 2, d = u.hd, i, n = Math.max(3, Math.round(hw / 8)); c.save(); c.translate(u.x, u.y); c.rotate(u.f); c.fillStyle = 'rgba(60,45,25,.16)'; K.rr(c, -d - 4, -hw - 3, d * 2 + 8, hw * 2 + 6, 7); c.fill();
    if (TY[u.t].front && u.shock <= 0) { var e = d + 7; c.fillStyle = 'rgba(226,38,26,.82)'; c.strokeStyle = 'rgba(110,8,8,.9)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(e, -hw); for (i = 0; i < n; i++) { var y = -hw + 2 * hw * i / n, w = 2 * hw / n; c.lineTo(e + 11, y + w / 2); c.lineTo(e, y + w); } c.lineTo(e - 4, hw); c.lineTo(e - 4, -hw); c.closePath(); c.fill(); c.stroke(); } c.restore();
  }
  function flagOn(c, x, y, col, ph, s) { c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = col; c.strokeStyle = 'rgba(30,8,8,.9)'; c.lineWidth = 1.4; c.lineJoin = 'round'; c.beginPath(); var a = Math.sin(ph) * 2, b = Math.sin(ph + 1.4) * 2.4; c.moveTo(0, 0); c.quadraticCurveTo(9, a - 2, 21, b); c.lineTo(17, b + 6); c.lineTo(21, b + 12); c.quadraticCurveTo(9, a + 11, 0, 13); c.closePath(); c.fill(); c.stroke(); c.restore(); }
  function shadow(c, x, y, rx, ry) { c.moveTo(x + rx, y); c.ellipse(x, y, rx, ry, 0, 0, 6.283); }
  // 揺れた時に、はしのすき間が見えないように埋める
  function edge(c, L, y) { var q = L.width / W, h = L.lh; [0, W - 17].forEach(function (x) { c.drawImage(L, x * q, 0, 17 * q, L.height, x, y, 17, h); }); if (!y) c.drawImage(L, 0, 50 * q, W * q, 30 * q, 0, 50, W, 30); else c.drawImage(L, 0, (h - 17) * q, W * q, 17 * q, 0, y + h - 17, W, 17); }
  var LS = [];
  function draw(c) {
    if (!G.sq) return; var q = G.sq, i, u, m, r; c.save(); if (K.shakeA > 0) { edge(c, G.mark, 0); edge(c, G.camp, 620); } K.cam(c); A.put(c, G.mark, 0, 0); G.un.forEach(function (u) { drawBase(c, u); });
    G.ar.forEach(function (a) { if (a.hit) return; var k = a.t / a.T; c.fillStyle = 'rgba(226,38,26,.2)'; c.beginPath(); c.ellipse(a.x, a.y, a.r, a.r / 1.2, 0, 0, 6.283); c.fill(); c.strokeStyle = 'rgba(200,24,16,.95)'; c.lineWidth = 2.4; c.stroke(); c.lineWidth = 1.6; c.beginPath(); c.ellipse(a.x, a.y, a.r * k, a.r * k / 1.2, 0, 0, 6.283); c.stroke(); });
    G.cv.forEach(function (e) { if (e.st !== 'aim') return; var L2 = Math.min(420, Math.hypot(q.x - e.x, q.y - e.y) + 130), x2 = e.x + Math.cos(e.th) * L2, y2 = e.y + Math.sin(e.th) * L2; c.strokeStyle = 'rgba(226,38,26,.32)'; c.lineWidth = 30; c.lineCap = 'butt'; c.beginPath(); c.moveTo(e.x, e.y); c.lineTo(x2, y2); c.stroke(); c.strokeStyle = 'rgba(200,24,16,.9)'; c.lineWidth = 3; c.setLineDash([10, 8]); c.lineDashOffset = -G.t * 60; c.beginPath(); c.moveTo(e.x, e.y); c.lineTo(x2, y2); c.stroke(); c.setLineDash([]); });
    // 影はまとめて
    c.fillStyle = 'rgba(40,36,24,.3)'; c.beginPath(); G.un.forEach(function (u) { for (i = 0; i < u.men.length; i++) { m = u.men[i]; shadow(c, m.x + 1.5, m.y + 0.5, 6, 3); } }); G.fl.forEach(function (m) { shadow(c, m.x + 1.5, m.y + 0.5, 6, 3); }); q.r.forEach(function (r) { shadow(c, r.x + 2, r.y + 1, 13, 6); }); G.cv.forEach(function (e) { e.r.forEach(function (r) { shadow(c, r.x + 2, r.y + 1, 13, 6); }); }); G.bd.forEach(function (b) { if (b.l > 0.4) { var k = 1 - Math.min(0.6, b.z / 110); shadow(c, b.x + 2, b.y + 1, (b.big ? 13 : 7) * k, (b.big ? 6 : 3.4) * k); } }); c.fill();
    if (q.m > 0.35 && q.v > 90 && q.r.length) { c.lineCap = 'round'; c.strokeStyle = q.m > 0.8 ? 'rgba(255,255,255,.75)' : 'rgba(255,214,90,.55)'; c.lineWidth = q.m > 0.8 ? 3 : 2; c.beginPath(); q.r.forEach(function (r) { var l = 14 + 26 * q.m, cs = Math.cos(r.th), sn = Math.sin(r.th); c.moveTo(r.x - cs * 16, r.y - sn * 14 - 8); c.lineTo(r.x - cs * (16 + l), r.y - sn * (14 + l) - 8); }); c.stroke(); }
    drawLine(c);
    // 手前ほど上に
    LS.length = 0; G.un.forEach(function (u) { for (i = 0; i < u.men.length; i++) LS.push(u.men[i]); }); G.fl.forEach(function (m) { LS.push(m); }); G.al.forEach(function (m) { LS.push(m); }); q.r.forEach(function (m) { LS.push(m); }); G.cv.forEach(function (e) { e.r.forEach(function (m) { LS.push(m); }); }); G.bd.forEach(function (m) { LS.push(m); }); if (G.gen && !G.gen.dead) LS.push(G.gen); LS.sort(function (a, b) { return a.y - b.y; });
    for (i = 0; i < LS.length; i++) { m = LS[i]; if (m.u && m.b !== undefined && m.a !== undefined) { u = m.u; put(c, m.k, u.brace || u.camp ? 2 : u.t === 'arch' && u.cd < 0.8 && !u.in ? 2 : Math.floor(m.ph) % 2, m.f, m.x, m.y); if (m.k === 'flag') { flagOn(c, m.x + 4, m.y - 33, '#ffc21e', G.t * 6 + u.ph, 1); } }
      else if (m.hp && m.mx) { put(c, 'gen', Math.floor(m.f), m.th, m.x, m.y, 1.28); if (m.iv > 0) { c.strokeStyle = 'rgba(255,240,190,.9)'; c.lineWidth = 2.5; c.beginPath(); c.arc(m.x, m.y - 12, 25, 0, 6.283); c.stroke(); } } else if (m.vz !== undefined) { c.globalAlpha = cl(m.l * 2, 0, 1); put(c, m.k, m.big ? Math.floor(G.t * 10) : 3, m.th, m.x, m.y - m.z, m.sc || 1, m.r || 0.001); c.globalAlpha = 1; }
      else if (m.w !== undefined && m.k === undefined) { if (m.w <= 0) { c.strokeStyle = '#2fae5a'; c.lineWidth = 2.5; c.beginPath(); c.ellipse(m.x, m.y, 11, 7, 0, 0, 6.283); c.stroke(); put(c, 'ally', Math.floor(m.f) % 2, m.th, m.x, m.y); } } else if (m.v !== undefined) put(c, m.k, m.k === 'rc' ? Math.floor(m.ph) : 3, m.a, m.x, m.y + (Math.floor(m.ph) % 2 ? -1.5 : 0)); else put(c, m.k || 'rc', Math.floor(m.f), m.th, m.x, m.y); }
    if (q.r.length) { r = q.r[0]; flagOn(c, r.x - 6, r.y - 52, '#2f7dff', G.t * 9, 0.95); c.strokeStyle = '#5a3a1c'; c.lineWidth = 2; c.beginPath(); c.moveTo(r.x - 6, r.y - 53); c.lineTo(r.x - 5, r.y - 20); c.stroke(); }
    G.ar.forEach(function (a) { var k = Math.min(1, a.t / a.T), s = a.sd; c.strokeStyle = a.hit ? 'rgba(80,50,24,.7)' : '#4a2c12'; c.lineWidth = 1.8; c.beginPath(); for (i = 0; i < a.n; i++) { var ox = Math.sin(s + i * 2.4) * a.r * 0.75 * Math.sqrt((i % 5 + 1) / 5), oy = Math.cos(s + i * 2.4) * a.r * 0.62 * Math.sqrt((i % 5 + 1) / 5), kk = cl(k * 1.12 - i * 0.01, 0, 1), px = a.x0 + ox * 0.6 + (a.x + ox - a.x0 - ox * 0.6) * kk, py = a.y0 + oy * 0.4 + (a.y + oy - a.y0 - oy * 0.4) * kk - Math.sin(kk * PI) * 90, k2 = kk - 0.06, qx = a.x0 + ox * 0.6 + (a.x + ox - a.x0 - ox * 0.6) * k2, qy = a.y0 + oy * 0.4 + (a.y + oy - a.y0 - oy * 0.4) * k2 - Math.sin(k2 * PI) * 90, l = Math.hypot(px - qx, py - qy) || 1; c.moveTo(px, py); c.lineTo(px - (px - qx) / l * 11, py - (py - qy) / l * 11); } c.stroke(); });
    A.put(c, G.camp, 0, 620); flagOn(c, 178, 606, '#2f7dff', G.t * 4, 0.9); flagOn(c, 246, 606, '#2f7dff', G.t * 4 + 1, 0.9); K.drawDebris(c); K.drawFx(c); drawMk(c);
    if (G.gen && !G.gen.dead) { var g = G.gen, w = 58; c.fillStyle = 'rgba(20,10,14,.85)'; K.rr(c, g.x - w / 2 - 2, g.y - 62, w + 4, 9, 4); c.fill(); c.fillStyle = '#ff4a3a'; K.rr(c, g.x - w / 2, g.y - 60, w * Math.max(0.02, g.hp / g.mx), 5, 2.5); c.fill(); }
    if (G.ch && !G.ch.done && G.ch.n > 2 && !G.demo && !G.won && !(G.gen && G.gen.iv > 0.3) && q.r.length) { var z = 24 + Math.min(26, G.ch.n * 0.8) + (G.ch.pop > 0 ? G.ch.pop * 50 : 0); var tx = cl(q.x - Math.cos(q.th) * 168, 64, 356), ty = cl(q.y - Math.sin(q.th) * 160, 150, 590); if (Math.hypot(tx - q.x, ty - q.y) < 100) ty += ty > 340 ? -110 : 110; if (!G.ch.cx) { G.ch.cx = tx; G.ch.cy = ty; } G.ch.cx += (tx - G.ch.cx) * 0.12; G.ch.cy += (ty - G.ch.cy) * 0.12; K.text(c, G.ch.n + L('人', ''), G.ch.cx, G.ch.cy, z, G.ch.n >= 22 ? '#ffd23a' : '#fff', 'center', '#2a1206'); }
    K.drawNums(c); if (G.tch) { c.strokeStyle = '#fff'; c.lineWidth = 3; c.globalAlpha = G.tch.t * 2.5; c.beginPath(); c.arc(G.tch.x, G.tch.y, 22 - G.tch.t * 30, 0, 6.283); c.stroke(); c.globalAlpha = 1; }
    if (G.campT > 0 && !G.demo) { c.strokeStyle = 'rgba(230,40,28,' + (0.45 + 0.25 * Math.sin(G.t * 8)) + ')'; c.lineWidth = 7; c.strokeRect(3, 62, W - 6, H - 65); } c.restore();
  }
  function hud(c) {
    c.fillStyle = '#1b2338'; c.fillRect(0, 0, W, 58); c.fillStyle = '#c79a3a'; c.fillRect(0, 57, W, 2); var left = G.fl.length ? 0 : 0; G.un.forEach(function (u) { left += u.n; }); G.cv.forEach(function (e) { left += e.r.length; }); G.q.forEach(function (s) { left += s.k === 'gen' ? 37 : s.k === 'cav' ? s.c : s.c * s.r; });
    K.text(c, G.wv ? L('第' + G.wv + '波', 'Wave ' + G.wv) : L('手本', 'Lesson'), 12, 19, 18, '#ffe39a', 'left'); K.text(c, G.wv ? '/5' : '', K.lang === 'en' ? 88 : 66, 20, 13, '#aeb9d2', 'left'); K.text(c, G.wv ? L('敵 ', 'Foes ') + left + L('人', '') : L('ゆっくりどうぞ', 'Take your time'), 12, 42, 13, '#ffb7a8', 'left');
    K.text(c, L('味方の陣', 'Our camp'), 112, 19, 13, '#dfe8f8', 'left'); var w = 128, k = cl(G.hp / G.mhp, 0, 1); c.fillStyle = '#0c1120'; K.rr(c, 112, 31, w, 14, 7); c.fill(); if (k > 0) { c.fillStyle = k > 0.6 ? '#4fc36a' : k > 0.3 ? '#ffc21e' : '#f0483a'; K.rr(c, 113.5, 32.5, Math.max(8, (w - 3) * k), 11, 5.5); c.fill(); } K.text(c, Math.max(0, Math.ceil(G.hp)) + '%', 240, 19, 13, '#fff', 'right');
    K.text(c, L('騎馬', 'Riders'), 256, 19, 13, G.fell > 0 ? '#ff8a7a' : '#a8c8ff', 'left'); K.text(c, G.sq.r.length, 256, 41, 19, G.fell > 0 ? '#ff8a7a' : G.sq.r.length < 9 ? '#ffb7a8' : '#fff', 'left'); K.text(c, L('得点', 'Score'), W - 12, 17, 13, '#dfe8f8', 'right'); K.text(c, Math.round(G.score).toLocaleString(), W - 12, 40, 21, '#ffe39a', 'right', null, 110);
    // 勢いの目盛り（陣の前）
    if (!K.gd) { var q = G.sq, x = 110, y = 692, W2 = 200; c.fillStyle = 'rgba(16,22,40,.88)'; K.rr(c, x - 48, y - 5, W2 + 58, 24, 12); c.fill(); K.text(c, L('勢い', 'Speed'), x - 24, y + 8, 13, '#fff'); c.fillStyle = '#0a0f1c'; K.rr(c, x, y, W2, 14, 7); c.fill(); if (q.m > 0.02) { c.fillStyle = LC[lineCol(q.m)]; K.rr(c, x + 1.5, y + 1.5, Math.max(8, (W2 - 3) * q.m), 11, 5.5); c.fill(); } c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(x + W2 * 0.4, y, 1.5, 14); c.fillRect(x + W2 * 0.8, y, 1.5, 14); }
    if (G.ban) { var b = G.ban, a = Math.min(1, (b.t - b.T) * 4), s = b.T < 0.12 ? 0.6 + b.T / 0.12 * 0.6 : b.T < 0.22 ? 1.2 - (b.T - 0.12) * 2 : 1; c.globalAlpha = a; var t = b.n + L('人', ''), ti = [L(' なぎ倒し', ' down'), L(' なぎ倒し！', ' swept!'), L(' 大突破！', ' BREAKTHROUGH!'), L(' 鬼神の突撃！', ' UNSTOPPABLE!')][b.k]; K.text(c, t + ti, W / 2, 98, [20, 27, 36, 40][b.k] * s, ['#fff', '#ffe39a', '#ffd23a', '#fff6d0'][b.k], 'center', b.k === 3 ? '#c23a10' : '#2a1206', W - 24); if (b.k) K.text(c, '+' + b.pt.toLocaleString(), W / 2, 98 + [0, 26, 32, 34][b.k], [0, 16, 19, 21][b.k], '#fff', 'center', '#2a1206'); c.globalAlpha = 1; }
    else if (G.say) { c.globalAlpha = Math.min(1, G.say.t * 3); K.text(c, G.say.s, W / 2, 98, 24, G.say.c, 'center', '#2a1206', W - 24); c.globalAlpha = 1; } else if (G.campT > 0 && !K.gd && K.state === 'play') K.text(c, L('陣が攻められている！', 'The camp is under attack!'), W / 2, 98, 20, '#ffb0a0', 'center', '#4a0c08');
  }
  G = {
    id: 'charge', name: L('騎馬突撃', 'Cavalry Charge'), pitch: L('描いた線のとおりに、騎馬隊が走る。\n長くまっすぐ走って、敵の列をなぎ倒せ！', 'Your riders follow the line you draw.\nBuild speed, then smash them!'), unit: '',
    stages: [{ n: L('草原の戦い', 'The Grassland'), goal: L('5つの波をしのぎ、敵将を討つ', 'Hold 5 waves, fell the general'), star: L('得点 22,000で2つ、29,000で3つ', '2 stars at 22,000, 3 at 29,000') }],
    guide: guide, onGuided: function () { go(); }, onGo: function () { go(); }, setup: setup, reset: reset, update: update, idle: idle, draw: draw, hud: hud, onDown: onDown, onMove: onMove, onUp: onUp, onCancel: onUp,
    help: [{ s: 1, t: L('指で線を引くと、隊がそのとおりに走る', 'Riders follow the line you draw'), icon: function (c) { c.strokeStyle = '#12306e'; c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); c.moveTo(-22, 16); c.quadraticCurveTo(0, 18, 20, -8); c.stroke(); c.strokeStyle = '#3f8dff'; c.lineWidth = 4; c.stroke(); put(c, 'cap', 1, -0.6, -8, 14, 0.9); } }, { s: 1, t: L('長くまっすぐで白い線＝強い。急に曲がると勢いが落ちる', 'Long and straight = white = strong. Sharp turns slow you'), icon: function (c) { [0, 1, 2].forEach(function (i) { c.strokeStyle = LE[i]; c.lineWidth = 11; c.lineCap = 'butt'; c.beginPath(); c.moveTo(-26 + i * 17, 0); c.lineTo(-8 + i * 17, 0); c.stroke(); c.strokeStyle = LC[i]; c.lineWidth = 6; c.stroke(); }); } },
      { s: 1, t: L('赤いギザギザは槍の側。横か後ろから、突っこもう', 'Red spikes are spears. Hit the side or back'), icon: function (c) { var u = { x: -4, y: 4, f: 0, hw: 18, hd: 8, t: 'spear', shock: 0 }; drawBase(c, u); put(c, 'spear', 2, 0, -4, -2); put(c, 'spear', 2, 0, -4, 14); } }, { s: 1, t: L('金の旗を持つ兵を倒すと、その隊は逃げだす', 'Fell the gold flag and the unit runs'), icon: function (c) { put(c, 'flag', 0, 0.6, -4, 22); flagOn(c, -2, -12, '#ffc21e', 1, 1); } }, { s: 1, t: L('落馬した味方（緑の輪）は、そばを通ると助けられる', 'Ride by fallen friends (green ring) to pick them up'), icon: function (c) { c.strokeStyle = '#2fae5a'; c.lineWidth = 3; c.beginPath(); c.ellipse(0, 14, 15, 9, 0, 0, 6.283); c.stroke(); put(c, 'ally', 0, PI / 2, 0, 14, 1.2); } }]
  };
  function go() { G.gd = 0; var s = G.sq; reset(); G.demo = 0; wave(1); K.music({ bpm: 126, root: 49, bass: [0, null, 0, 0, null, 0, 7, null, 0, null, 0, 0, null, 7, 5, null], arp: [0, null, 7, null, 12, null, 7, null, 3, null, 10, null, 12, null, 15, null], kick: [1, 0, 0, 1, 1, 0, 1, 0, 1, 0, 0, 1, 1, 0, 1, 1], hat: [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0], prog: [0, 0, -4, -2] }); return s; }
  G.adv = adv; G.TY = TY; K.run(G);
})();
