/* 居合：指を置く＝刀に手をかける、離す＝斬る、左右にすべらせる＝間合い。
   相手は「だまし」を何度もはさみ、「しるし」が出た時だけ本当に斬ってくる。しるしのあと、刃が届くまでの間に離せば斬れる。待つほど高得点。
   刃が届く直前に下がって空振りさせると、大きなすきができる（後の先）。 */
(function () {
  'use strict';
  var W = 420, H = 720, S = K.S, G, GY = 520, TAU = 6.283185, INK = '#17131c';
  function cl(v, a, b) { return v < a ? a : v > b ? b : v; } function lerp(a, b, k) { return a + (b - a) * k; }
  function eo(k) { return 1 - (1 - k) * (1 - k); } function ei(k) { return k * k; } function es(k) { return k * k * (3 - 2 * k); }

  /* ================= 人の体（右向き。足元の真ん中が (0,0)、立って約 235） =================
     姿勢は数だけの表。h=腰、ln=体の傾き、nk=首、f=前足、b=うしろ足、r=手前の手、l=奥の手（腰からの位置）、sw=刀の角度、s2=二本目、sa=さやの角度、tw=両手で持つ、dr=抜いている、rot=全体の傾き */
  var P0 = { hx: 0, hy: -124, ln: 0.03, nk: 0, fx: 15, fy: 0, bx: -15, by: 0, rx: 10, ry: 2, lx: 20, ly: -8, sw: 0.3, s2: 0, sa: 2.75, tw: 0, dr: 0, rot: 0, el: 1 };
  function P(o, base) { var r = {}, k; base = base || P0; for (k in base) r[k] = base[k]; for (k in o) r[k] = o[k]; return r; }
  function mixP(a, b, k) { var r = {}, i; for (i in a) r[i] = a[i] + (b[i] - a[i]) * k; return r; }
  var PO = {
    stand: P({}), walk1: P({ fx: 32, bx: -30, hy: -119 }), walk2: P({ fx: -4, bx: 12, by: -8, hy: -124 }),
    grip: P({ hx: -4, hy: -93, ln: 0.36, nk: -0.24, fx: 42, bx: -50, rx: 33, ry: -15, lx: 14, ly: -7, sa: 2.86 }),
    slash: P({ hx: 14, hy: -80, ln: 0.3, nk: -0.2, fx: 72, bx: -72, rx: 86, ry: -62, lx: -12, ly: -8, sw: -0.16, sa: 2.7, dr: 1 }),
    after: P({ hx: 10, hy: -84, ln: 0.2, nk: 0.1, fx: 66, bx: -66, rx: 78, ry: -40, lx: -8, ly: -8, sw: 0.32, sa: 2.7, dr: 1 }),
    sheath: P({ hx: 0, hy: -100, ln: 0.12, nk: 0.16, fx: 34, bx: -38, rx: 58, ry: -34, lx: 16, ly: -8, sw: 2.9, sa: 2.86, dr: 1 }),
    noto: P({ hx: 0, hy: -108, ln: 0.08, nk: 0.2, fx: 24, bx: -26, rx: 30, ry: -13, lx: 14, ly: -7, sw: 2.86, sa: 2.86, dr: 0 }),
    hurt: P({ hx: -16, hy: -98, ln: -0.3, nk: -0.25, fx: 34, bx: -44, rx: 8, ry: -26, lx: -34, ly: -40, sw: 1.2, sa: 2.7 }),
    knee: P({ hx: -6, hy: -52, ln: 0.42, nk: 0.45, fx: 34, bx: -52, by: 0, rx: 26, ry: 14, lx: 10, ly: -14, sw: 1.4, sa: 2.7, dr: 1 })
  };
  var U1 = 40, U2 = 39, T1 = 60, T2 = 59;
  function ik(ax, ay, bx, by, l1, l2, s) { var dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy) || 0.01, m = Math.min(d, l1 + l2 - 0.5), q = Math.acos(cl((l1 * l1 + m * m - l2 * l2) / (2 * l1 * m), -1, 1)), a = Math.atan2(dy, dx) + s * q; return [ax + Math.cos(a) * l1, ay + Math.sin(a) * l1]; }
  function poly(c, p) { c.beginPath(); c.moveTo(p[0][0], p[0][1]); for (var i = 1; i < p.length; i++) { var q = p[i]; if (q.length === 4) c.quadraticCurveTo(q[0], q[1], q[2], q[3]); else c.lineTo(q[0], q[1]); } c.closePath(); }
  function ln(c, p, col, w) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(p[0][0], p[0][1]); for (var i = 1; i < p.length; i++) { var q = p[i]; if (q.length === 4) c.quadraticCurveTo(q[0], q[1], q[2], q[3]); else c.lineTo(q[0], q[1]); } c.stroke(); }

  /* ---- 着ているもの ---- */
  function sty(o) { o.giD = A.css2(o.gi, 0.66); o.giL = A.css(A.mix(A.hex(o.gi), [255, 255, 255], 0.22)); o.hkD = A.css2(o.hk, 0.66); o.hkL = A.css(A.mix(A.hex(o.hk), [255, 255, 255], 0.2)); o.skD = A.css2(o.sk, 0.76); if (o.over) { o.ovD = A.css2(o.over, 0.62); o.ovL = A.css(A.mix(A.hex(o.over), [255, 255, 255], 0.2)); } return o; }
  var ST = {
    me: sty({ gi: '#2d4f96', hk: '#46506a', obi: '#e8b93c', in: '#f5f0e2', sk: '#eec19a', hair: '#201a20', head: 'tail', band: '#f0c23c', saya: '#2a1d24', tsuka: '#e9e4d4' }),
    ronin: sty({ gi: '#a4573a', hk: '#5f4a42', obi: '#33241f', in: '#d8c8a8', sk: '#e0a97e', hair: '#241a18', head: 'messy', beard: 1, saya: '#3a2420', tsuka: '#7a2a20' }),
    trick: sty({ gi: '#7b4a86', hk: '#54405e', obi: '#2b1f30', in: '#ded0de', sk: '#e6b48c', hair: '#201a20', head: 'kasa', hat: '#d8ab5c', over: '#b0503c', cape: 1, saya: '#3a2028', tsuka: '#8a2c2c' }),
    twin: sty({ gi: '#b3392f', hk: '#3e3a44', obi: '#e0d6bc', in: '#efe6d0', sk: '#dfa67c', hair: '#1f1718', head: 'tall', scar: 1, saya: '#2a1a1c', tsuka: '#3a2a2a', guard: '#5c5f70' }),
    spear: sty({ gi: '#c08a3c', hk: '#6b5238', obi: '#4a3426', in: '#f0e6cc', sk: '#d99f74', hair: '#1f1718', head: 'cowl', beads: 1, saya: '#3a2420', tsuka: '#7a2a20' }),
    ninja: sty({ gi: '#4c3a52', hk: '#3a3042', obi: '#c23a34', in: '#c23a34', sk: '#e0ae86', hair: '#1a151b', head: 'mask', band: '#c23a34', tight: 1, saya: '#2a1d24', tsuka: '#7a2a2a' }),
    master: sty({ gi: '#8f949c', hk: '#4a4650', obi: '#a8332c', in: '#f4f0e6', sk: '#d8a47c', hair: '#ece8e2', head: 'kasa', hat: '#8d7a5c', beard: 2, over: '#2f2a38', haori: 1, saya: '#1f1519', tsuka: '#b03a30' })
  };
  function mono(col, lite) { return { gi: col, giD: col, giL: lite, hk: col, hkD: col, hkL: lite, obi: lite, in: lite, sk: col, skD: col, hair: col, saya: col, tsuka: lite, over: col, ovD: col, ovL: lite, hat: col, band: '#c8382c', guard: col, mono: 1, edge: col }; }
  var MONO = {}; function mstyle(k, ink) { var id = k + ink; if (!MONO[id]) { var m = ink === 1 ? mono('#16131b', '#6b6470') : mono('#dbe6ff', '#ffffff'), s = ST[k], q; for (q in s) if (!(q in m)) m[q] = s[q]; if (ink === 2) m.band = '#ffffff'; MONO[id] = m; } return MONO[id]; }

  function blade(c, x, y, a, len, s, hl) { // 刀：柄の真ん中 (x,y) から角度 a へ
    c.save(); c.translate(x, y); c.rotate(a); c.lineJoin = 'round';
    poly(c, [[14, -2.6], [len * 0.6, -4.4, len, -7.5], [len - 7, -1.6], [len * 0.6, 1.8, 14, 2.8]]); c.strokeStyle = s.mono ? s.gi : INK; c.lineWidth = 3; c.stroke(); c.fillStyle = s.mono ? (s.gi === '#16131b' ? '#16131b' : '#fff') : '#eef3f8'; c.fill();
    if (!s.mono) { ln(c, [[16, 1.2], [len * 0.6, 0, len - 8, -3.2]], '#93a2b6', 1.5); ln(c, [[16, -1.4], [len * 0.6, -3, len - 6, -6]], '#ffffff', 1); }
    c.fillStyle = s.mono ? s.gi : INK; c.fillRect(-14, -3.8, 28, 7.6); c.fillStyle = s.tsuka; c.fillRect(-12.5, -2.4, 23, 4.8); if (!s.mono) { c.fillStyle = INK; for (var i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-9 + i * 5.4, -2.4); c.lineTo(-6.6 + i * 5.4, 0); c.lineTo(-9 + i * 5.4, 2.4); c.lineTo(-11.4 + i * 5.4, 0); c.fill(); } }
    c.fillStyle = s.mono ? s.gi : INK; c.beginPath(); c.ellipse(12.5, 0, 3.6, 8, 0, 0, TAU); c.fill(); c.fillStyle = s.mono ? s.gi : '#e8b93c'; c.beginPath(); c.ellipse(12.5, 0, 2.2, 6.4, 0, 0, TAU); c.fill(); if (hl) { c.fillStyle = '#fff'; c.fillRect(20, -3, len - 30, 2); }
    c.restore();
  }
  function spearD(c, x, y, a, back, fore, s, tip) { c.save(); c.translate(x, y); c.rotate(a); c.strokeStyle = s.mono ? s.gi : INK; c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); c.moveTo(-back, 0); c.lineTo(fore, 0); c.stroke(); if (!s.mono) { c.strokeStyle = '#8a4a2c'; c.lineWidth = 5; c.stroke(); c.strokeStyle = '#c47a4a'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-back, -1.4); c.lineTo(fore, -1.4); c.stroke(); } if (tip) { poly(c, [[fore, -4], [fore + 10, -8, fore + 40, 0], [fore + 10, 8, fore, 4]]); c.strokeStyle = s.mono ? s.gi : INK; c.lineWidth = 3; c.stroke(); c.fillStyle = s.mono ? s.gi : '#eef3f8'; c.fill(); if (!s.mono) { ln(c, [[fore + 2, 0], [fore + 34, 0]], '#93a2b6', 1.5); c.fillStyle = '#c23a34'; c.beginPath(); c.moveTo(fore - 2, -5); c.quadraticCurveTo(fore - 16, 4, fore - 12, 16); c.quadraticCurveTo(fore - 4, 10, fore + 2, 5); c.closePath(); c.fill(); c.strokeStyle = INK; c.lineWidth = 1.5; c.stroke(); } } c.restore(); }
  function shape(c, p, fill, s, w) { poly(c, p); c.strokeStyle = s.mono ? s.gi : INK; c.lineWidth = w || 3.2; c.lineJoin = 'round'; c.stroke(); c.fillStyle = fill; c.fill(); }

  // はかまの片足。a=腰、k=ひざ、f=足首、wv=すそのゆれ
  function legD(c, a, k, f, s, near, wv) {
    var col = near ? s.hk : s.hkD, lift = f[1] - 9, w1 = near ? 19 : 17, w2 = s.tight ? 12 : 27, tx = f[0], hem = s.tight ? -16 : -7;
    // 足（足袋とわらじ）
    var fa = near ? '#f2ead8' : '#cfc4b0'; shape(c, [[tx - 9, f[1] - 13], [tx + 4, f[1] - 14], [tx + 9, f[1] - 9, tx + 22, f[1] - 5], [tx + 24, f[1] - 1, tx + 20, f[1]], [tx - 10, f[1]], [tx - 13, f[1] - 6, tx - 9, f[1] - 13]], s.mono ? s.gi : fa, s, 2.6); if (!s.mono) { c.fillStyle = '#8a6a3c'; c.fillRect(tx - 11, f[1] - 2.6, 33, 3.4); ln(c, [[tx + 3, f[1] - 12], [tx + 12, f[1] - 3]], '#a83a30', 2); }
    var dx = k[0] - a[0], bow = 8 + Math.abs(dx) * 0.12;
    var p = [[a[0] - w1, a[1] - 4], [a[0] + w1, a[1] - 4], [k[0] + w1 + bow, k[1] - 14, k[0] + w1 + 5, k[1] + 6], [lerp(k[0], tx, 0.6) + w2 * 0.95, lerp(k[1], lift, 0.6), tx + w2 + wv, lift + 2 - hem * 0], [tx + wv * 0.5, lift + 8, tx - w2 * 0.86 + wv * 1.3, lift + 1], [lerp(k[0], tx, 0.45) - w2 * 1.0, lerp(k[1], lift, 0.4), k[0] - w1 - 3, k[1] + 2], [lerp(a[0], k[0], 0.45) - w1 - 3, lerp(a[1], k[1], 0.5), a[0] - w1, a[1] - 4]];
    shape(c, p, col, s); if (s.mono) return;
    c.save(); poly(c, p); c.clip(); c.fillStyle = near ? s.hkD : 'rgba(0,0,0,.18)'; poly(c, [[a[0] - w1 - 14, a[1] - 6], [a[0] - 5, a[1] - 6], [k[0] - 8, k[1], tx - 9 + wv, lift + 14], [tx - 60, lift + 14], [k[0] - 60, k[1]]]); c.fill();
    if (near) { ln(c, [[a[0] + 9, a[1]], [k[0] + 17, k[1], tx + 15 + wv, lift + 6]], s.hkL, 2.6); } ln(c, [[a[0] + 3, a[1]], [k[0] + 7, k[1], tx + 4 + wv, lift + 8]], s.hkD, 2); ln(c, [[a[0] - 4, a[1]], [k[0] - 3, k[1], tx - 6 + wv * 1.2, lift + 8]], 'rgba(10,8,20,.4)', 1.6); ln(c, [[a[0] + 13, a[1]], [k[0] + 22, k[1] - 4, tx + 21 + wv, lift + 4]], 'rgba(10,8,20,.3)', 1.4); c.restore();
  }
  // 腕とそで
  function armD(c, sh, e, h, s, near) {
    var col = near ? s.gi : s.giD, ax = Math.atan2(e[1] - sh[1], e[0] - sh[0]), bx = Math.atan2(h[1] - e[1], h[0] - e[0]), n1 = [-Math.sin(ax), Math.cos(ax)], n2 = [-Math.sin(bx), Math.cos(bx)], q = s.tight ? 0.86 : 0.52, w = [e[0] + (h[0] - e[0]) * q, e[1] + (h[1] - e[1]) * q], sd = n2[1] > 0 ? 1 : -1, dr = s.tight ? 8 : 25;
    // 前腕と手
    c.lineCap = 'round'; c.strokeStyle = s.mono ? s.gi : INK; c.lineWidth = 15; c.beginPath(); c.moveTo(w[0], w[1]); c.lineTo(h[0], h[1]); c.stroke(); c.strokeStyle = near ? s.sk : s.skD; c.lineWidth = 11; c.stroke(); if (s.guard && !s.mono) { c.strokeStyle = s.guard; c.lineWidth = 12; c.beginPath(); c.moveTo(w[0], w[1]); c.lineTo(lerp(w[0], h[0], 0.6), lerp(w[1], h[1], 0.6)); c.stroke(); } c.lineCap = 'butt';
    c.fillStyle = s.mono ? s.gi : INK; c.beginPath(); c.arc(h[0], h[1], 8.4, 0, TAU); c.fill(); c.fillStyle = near ? s.sk : s.skD; c.beginPath(); c.arc(h[0], h[1], 6.6, 0, TAU); c.fill(); if (!s.mono) { c.strokeStyle = 'rgba(80,35,20,.5)'; c.lineWidth = 1.1; c.beginPath(); for (var fi = -1; fi < 2; fi++) { c.moveTo(h[0] + fi * 3.2 - 1, h[1] - 4.4); c.lineTo(h[0] + fi * 3.2 + 1, h[1] + 3.6); } c.stroke(); }
    var p = [[sh[0] - n1[0] * 15, sh[1] - n1[1] * 15], [e[0] - n1[0] * 13 - n2[0] * 3, e[1] - n1[1] * 13 - n2[1] * 3, w[0] - n2[0] * 9 * sd, w[1] - n2[1] * 9 * sd], [w[0] + n2[0] * 8 * sd, w[1] + n2[1] * 8 * sd + 1], [w[0] + n2[0] * dr * sd * 0.6 - Math.cos(bx) * 3, w[1] + Math.abs(n2[1]) * dr + 3], [e[0] + n1[0] * 9 * sd, e[1] + 16 + (s.tight ? -4 : 2), e[0] + n1[0] * 14 * sd - Math.cos(ax) * 7, e[1] + n1[1] * 14 * sd - Math.sin(ax) * 7], [sh[0] + n1[0] * 14, sh[1] + n1[1] * 14], [sh[0] - Math.cos(ax) * 14, sh[1] - Math.sin(ax) * 14, sh[0] - n1[0] * 15, sh[1] - n1[1] * 15]];
    shape(c, p, col, s); if (s.mono) return; c.save(); poly(c, p); c.clip(); c.fillStyle = near ? s.giD : 'rgba(0,0,0,.2)'; poly(c, [[sh[0] + n1[0] * 4, sh[1] + n1[1] * 4], [e[0] + n1[0] * 5 * sd, e[1] + 5, w[0] + n2[0] * 5 * sd, w[1] + 7], [w[0] + n2[0] * 40 * sd, w[1] + 44], [e[0] - 30, e[1] + 44], [sh[0] + n1[0] * 40, sh[1] + n1[1] * 40]]); c.fill(); if (near) ln(c, [[sh[0] - n1[0] * 8, sh[1] - n1[1] * 8], [e[0] - n1[0] * 7, e[1] - n1[1] * 7, w[0] - n2[0] * 4 * sd, w[1] - n2[1] * 4 * sd]], s.giL, 2.6); ln(c, [[e[0] - n1[0] * 6, e[1] - n1[1] * 6], [e[0] + 4, e[1] + 4, e[0] + n1[0] * 6 + 3, e[1] + 12]], 'rgba(10,8,20,.35)', 1.6); c.restore();
    if (s.obi && !s.tight) ln(c, [[w[0] - n2[0] * 8 * sd, w[1] - n2[1] * 8 * sd], [w[0] + n2[0] * dr * sd * 0.55 - Math.cos(bx) * 3, w[1] + Math.abs(n2[1]) * dr]], s.in, 1.8);
  }
  function tail(c, x, y, len, wv, col, s, t, w) { // 風になびく帯。先が細い波の形
    for (var i = 1; i >= 0; i--) { var L = len * (i ? 0.8 : 1), dp = 0.16 + i * 0.3 - cl(wv, -30, 60) * 0.006, q = t * 5 - i * 1.3, up = [], dn = []; for (var k = 0; k <= 6; k++) { var u = k / 6, X = x - u * L * (1 - 0.06 * u), Y = y + u * L * dp + Math.sin(q - u * 4.2) * 6.5 * u, h = w * (0.5 + 0.35 * Math.sin(u * 2.6)) * (k === 6 ? 0.15 : 1); up.push([X, Y - h]); dn.unshift([X - (k === 6 ? 4 : 0), Y + h]); } c.beginPath(); c.moveTo(up[0][0], up[0][1]); up.concat(dn).forEach(function (p, j, a) { var n = a[(j + 1) % a.length]; c.quadraticCurveTo(p[0], p[1], (p[0] + n[0]) / 2, (p[1] + n[1]) / 2); }); c.closePath(); c.strokeStyle = s.mono ? s.gi : INK; c.lineWidth = 2.6; c.stroke(); c.fillStyle = i ? (s.mono ? col : A.css2(col, 0.74)) : col; c.fill(); }
  }
  // 頭：真ん中 (0,0)、右向き
  function headD(c, s, t, wv, o) {
    var ed = s.mono ? s.gi : INK, hd = o && o.bare && s.head === 'kasa' ? 'long' : s.head;
    if (hd === 'long') tail(c, -10, -6, 62, wv, s.hair, s, t, 13); if (hd === 'tail') { tail(c, -13, -4, 74, wv, s.band, s, t, 7); }
    if (hd === 'mask') tail(c, -13, -2, 58, wv, s.band, s, t, 7);
    // 首
    c.fillStyle = ed; c.fillRect(-11, 8, 21, 18); c.fillStyle = s.skD; c.fillRect(-9, 8, 17, 18);
    shape(c, [[-13, -10], [-6, -20, 6, -18], [13, -16, 14.5, -7], [14, -4], [16.5, -1, 20, 3.4], [19, 5.6, 15.6, 5.4], [17.4, 8, 15.6, 9.4], [16.6, 12, 14.6, 13.4], [14.4, 18.6, 8, 19], [0, 18, -5, 9.6], [-14, 6, -13, -10]], s.sk, s, 3);
    if (!s.mono) { c.fillStyle = s.skD; poly(c, [[-6, 4], [0, 15, 9, 16.4], [6, 20, -2, 16], [-8, 12, -8, 4]]); c.fill(); c.fillStyle = s.skD; c.beginPath(); c.ellipse(-4.4, 2.4, 3, 4.6, -0.1, 0, TAU); c.fill(); ln(c, [[-4.6, -0.4], [-2, 2.4, -4.4, 5]], 'rgba(80,30,20,.6)', 1.1);
      ln(c, [[5.4, -6.4], [10, -6.2, 15.6, -2.6]], '#1c1418', 3.1); c.fillStyle = '#fff'; poly(c, [[8, 0.2], [11.4, -2, 14.6, -0.4], [12, 1.8, 8, 0.2]]); c.fill(); c.fillStyle = '#1c1418'; c.beginPath(); c.arc(12.7, -0.2, 1.5, 0, TAU); c.fill(); ln(c, [[7.4, -0.4], [11.4, -2.6, 15, -0.9]], '#1c1418', 1.5); ln(c, [[11, 10], [15, 9.6]], '#7a3226', 1.6); if (s.scar) ln(c, [[8, -9], [11, 8]], '#a8402f', 1.7);
      if (s.beard === 1) { c.fillStyle = 'rgba(50,36,36,.38)'; poly(c, [[-3, 8], [6, 13, 15, 11.6], [15, 18, 8, 18.4], [0, 17, -4, 9]]); c.fill(); } }
    if (s.beard === 2) { shape(c, [[2, 11], [9, 14, 15.4, 11], [17, 24, 9, 37], [3, 26, 0, 14]], s.hair, s, 2.4); if (!s.mono) ln(c, [[8, 15], [11, 24, 9, 33]], '#b8b2ac', 1.4); }
    if (hd === 'mask') { shape(c, [[-13, 3], [2, 6, 18.6, 3], [20, 5, 16, 6], [17, 12, 14, 17], [8, 21, 0, 18], [-9, 14, -13, 3]], s.mono ? s.gi : s.gi, s, 2.4); shape(c, [[-14, -4], [2, -7, 15, -6], [15, -20, -2, -20.5], [-15, -18, -14, -4]], s.gi, s, 2.4); c.fillStyle = s.band; poly(c, [[-14, -8], [2, -12, 15, -10], [15, -6], [2, -8, -14, -3]]); c.fill(); return; }
    if (hd === 'cowl') { shape(c, [[4, -17], [15, -14, 15, -6], [9, -8, 5, -5], [2, 4, 6, 13], [12, 18, 8, 24], [-2, 34, -20, 28], [-17, 14, -17, -4], [-16, -22, 4, -20]], s.mono ? s.gi : '#f3eee0', s, 3); if (!s.mono) { ln(c, [[-2, -14], [-9, 2, -4, 22]], '#c9bfa8', 2.4); ln(c, [[-9, -12], [-14, 6, -11, 24]], '#d8cfba', 2); c.fillStyle = '#c23a34'; poly(c, [[-15, -9], [0, -14, 14.6, -11], [14.8, -7], [0, -10, -15.6, -4]]); c.fill(); } return; }
    // 髪
    if (hd === 'long') { shape(c, [[12, -13], [4, -8, -1, -5], [-4, 2, -5, 8], [-10, 20, -17, 26], [-20, 6, -16, -8], [-12, -24, 4, -20], [12, -18, 12, -13]], s.hair, s, 2.8); if (!s.mono) { ln(c, [[6, -16], [-8, -12, -11, 14]], '#c4beb8', 1.6); } return; }
    shape(c, [[13.6, -10], [6, -8, 0.5, -5.4], [0, 1, -2.6, 3.6], [-8, 2, -9, 9], [-17, 4, -15.6, -8], [-13, -23, 3, -20.4], [13, -19, 13.6, -10]], s.hair, s, 2.8);
    if (hd === 'tail' || hd === 'tall') { var sw2 = Math.sin(t * 4.4) * 3; shape(c, [[-9, -16], [-6, -21], [-14, -34, -28, -27 + sw2], [-37, -18 + sw2 - wv * 0.1, -36 - wv * 0.12, -5 + sw2], [-27, -14 + sw2, -11, -11]], s.hair, s, 2.6); c.fillStyle = hd === 'tail' ? '#f5f0e2' : '#c23a34'; if (s.mono) c.fillStyle = s.obi; c.fillRect(-12, -19.5, 5, 7); }
    if (hd === 'messy') { var m = Math.sin(t * 3.6) * 1.6; shape(c, [[13, -11], [15, -19, 8, -23], [2, -29, -3, -24], [-11, -29, -13, -20], [-23, -19, -18, -9], [-24, -4 + m, -17, 0], [-21, 8 + m, -12, 9], [-9, 2, -3, 4], [0, -3, 2, -5], [7, -4, 10, -7], [13, -7, 13, -11]], s.hair, s, 2.6); shape(c, [[-7, -23], [-5, -36, -15, -36 + m], [-13, -28, -12, -22]], s.hair, s, 2.4); }
    if (hd === 'tail' && !s.mono) { c.fillStyle = s.band; poly(c, [[-14.4, -7], [2, -13, 14.4, -10.4], [15, -6.2], [2, -8.4, -14.6, -1.6]]); c.fill(); c.strokeStyle = INK; c.lineWidth = 1.3; c.stroke(); ln(c, [[-9, -15], [-2, -19, 6, -17]], '#5a4e5c', 1.8); }
    if (hd === 'kasa') { shape(c, [[-33, -3], [-14, -16, -1, -29], [3, -30, 6, -28], [18, -16, 35, -4], [16, 4, -1, 3.4], [-18, 3, -33, -3]], s.hat, s, 3); if (!s.mono) { c.fillStyle = 'rgba(60,30,10,.34)'; poly(c, [[-33, -3], [-14, -16, -1, -29], [-8, -12, -10, 2.6], [-22, 2, -33, -3]]); c.fill(); for (var i = 0; i < 4; i++) ln(c, [[1 + i, -28], [-6 + i * 9, -12, -10 + i * 12, 2 - i * 0.8]], 'rgba(90,50,20,.45)', 1.3); ln(c, [[-32, -4], [0, 4, 34, -5]], 'rgba(255,240,200,.6)', 1.6); ln(c, [[-6, 3], [-1, 14, 7, 20]], '#a8332c', 1.8); } }
  }
  /* o: { t:時, wv:すそやはちまきの流れ, len:刀の長さ, wp:'sword'|'spear'|'twin', tip, lost2, bare:笠なし, noOver:羽織なし, noSw } */
  function fig(c, p, s, o) {
    o = o || {}; var t = o.t || 0, wv = o.wv || 0, len = o.len || 104, wp = o.wp || 'sword', i; c.save(); c.lineJoin = 'round'; if (p.rot) c.rotate(p.rot);
    var hx = p.hx, hy = p.hy, sn = Math.sin(p.ln), cs = Math.cos(p.ln), T = function (u, v) { return [hx + sn * u + cs * v, hy - cs * u + sn * v]; };
    var shN = T(72, -6), shF = T(73, 15), r = [hx + p.rx, hy + p.ry], l = [hx + p.lx, hy + p.ly], hem = Math.sin(t * 2.3) * 2 - wv * 0.5;
    if (p.tw > 0.02) { var lx = r[0] - Math.cos(p.sw) * 17, ly = r[1] - Math.sin(p.sw) * 17; l = [lerp(l[0], lx, p.tw), lerp(l[1], ly, p.tw)]; }
    // さや（奥）
    var so = [hx + 13, hy - 9], dr = p.dr > 0.5; if (wp !== 'spear' || o.lost) { c.save(); c.translate(so[0], so[1]); c.rotate(p.sa); c.strokeStyle = s.mono ? s.gi : INK; c.lineCap = 'round'; c.lineWidth = 10; c.beginPath(); c.moveTo(-4, 0); c.quadraticCurveTo(len * 0.5, 5, len - 8, -3); c.stroke(); if (!s.mono) { c.strokeStyle = s.saya; c.lineWidth = 6.6; c.stroke(); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1.5; c.stroke(); c.fillStyle = '#e8b93c'; c.fillRect(-6, -4, 5, 8); } c.lineCap = 'butt'; c.restore(); }
    if (s.cape && !o.noOver) { var ca = T(80, -8), cb = T(4, -34); shape(c, [[ca[0] + 12, ca[1] - 2], [ca[0] - 18, ca[1] + 4, cb[0] - 14 - wv * 0.7, cb[1] + 24], [cb[0] + 6 - wv * 0.3, cb[1] + 34 + hem, cb[0] + 30, cb[1] + 20], [ca[0] + 26, ca[1] + 30]], s.ovD, s); }
    if (s.haori && !o.noOver) { ca = T(78, -4); cb = T(-8, -28); shape(c, [[ca[0] + 12, ca[1]], [ca[0] - 22, ca[1] + 20, cb[0] - 14 - wv * 0.8, cb[1] + 38 + hem], [cb[0] + 10 - wv * 0.3, cb[1] + 46, cb[0] + 34, cb[1] + 32], [ca[0] + 26, ca[1] + 40]], s.ovD, s); }
    // 奥の腕
    var eF = ik(shF[0], shF[1], l[0], l[1], U1, U2, 1), eN = ik(shN[0], shN[1], r[0], r[1], U1, U2, p.el || 1);
    if (wp === 'twin' && !o.lost) blade(c, l[0], l[1], p.s2, len * 0.86, s);
    armD(c, shF, eF, l, s, false);
    // 足
    var hN = [hx - 5, hy + 2], hF = [hx + 6, hy + 2], fN = [p.bx, p.by], fF = [p.fx, p.fy]; // 手前の足＝うしろ足、奥の足＝前足
    var kF = ik(hF[0], hF[1], fF[0] - 2, fF[1] - 9, T1, T2, -1), kN = ik(hN[0], hN[1], fN[0] - 2, fN[1] - 9, T1, T2, -1);
    legD(c, hF, kF, fF, s, false, hem * 0.8); legD(c, hN, kN, fN, s, true, hem);
    // 胴
    var a0 = T(-6, -21), a1 = T(-6, 20), a2 = T(42, 31), a3 = T(76, 21), a4 = T(88, 6), a5 = T(84, -19), a6 = T(44, -30), bd = [a0, [a6[0], a6[1], a5[0], a5[1]], [a4[0], a4[1], a3[0], a3[1]], [a2[0], a2[1], a1[0], a1[1]]];
    shape(c, bd, s.gi, s);
    if (!s.mono) { c.save(); poly(c, bd); c.clip(); c.fillStyle = s.giD; var d1 = T(90, -10), d2 = T(40, -10), d3 = T(-8, -2), d4 = T(-8, -40), d5 = T(90, -40); poly(c, [d1, [d2[0], d2[1], d3[0], d3[1]], d4, d5]); c.fill(); var n1 = T(88, 7), n2 = T(50, 14), n3 = T(12, 6), n4 = T(60, 26); poly(c, [n1, [n2[0], n2[1], n3[0], n3[1]], [n4[0], n4[1], n1[0] + 8, n1[1]]]); c.fillStyle = s.in; c.fill(); ln(c, [T(86, 1), T(50, 8).concat(T(6, 2))], s.giL, 4.5); ln(c, [T(86, 4), T(50, 11).concat(T(6, 5))], 'rgba(10,8,20,.55)', 1.6); ln(c, [T(56, -16), T(36, -8).concat(T(16, -12))], 'rgba(10,8,20,.35)', 1.8); ln(c, [T(48, 18), T(30, 12).concat(T(12, 14))], 'rgba(10,8,20,.28)', 1.6); c.restore();
      if (s.beads) for (i = 0; i < 9; i++) { var bk = i / 8, bp = T(84 - 46 * Math.sin(bk * 3.14), -10 + 26 * bk); c.fillStyle = INK; c.beginPath(); c.arc(bp[0], bp[1], 5.4, 0, TAU); c.fill(); c.fillStyle = '#8a2f28'; c.beginPath(); c.arc(bp[0], bp[1], 4, 0, TAU); c.fill(); } }
    if (s.haori && !o.noOver) { var h0 = T(83, -15), h1 = T(40, -30), h2 = T(-14, -28), h3 = T(-12, -6), h4 = T(40, 0), h5 = T(86, 2); shape(c, [h0, [h1[0], h1[1], h2[0] - wv * 0.4, h2[1] + hem], h3, [h4[0], h4[1], h5[0], h5[1]]], s.over, s); if (!s.mono) { ln(c, [T(78, -14), T(36, -20).concat(T(-8, -18))], s.ovL, 2.2); { var mk = T(56, -13); c.strokeStyle = '#e9e4d8'; c.lineWidth = 1.8; c.beginPath(); c.arc(mk[0], mk[1], 6, 0, TAU); c.stroke(); c.beginPath(); c.arc(mk[0], mk[1], 2, 0, TAU); c.stroke(); } } }
    // 帯
    shape(c, [T(-8, -21), T(8, -22), T(9, 20), T(-7, 21)], s.obi, s, 2.8); if (!s.mono) { ln(c, [T(-1, -20), T(1, 20)], 'rgba(0,0,0,.28)', 1.6); }
    // 頭
    var hc = T(84, 5), ha = p.ln * 0.5 + p.nk; c.save(); c.translate(hc[0], hc[1]); c.rotate(ha); c.translate(3, -20); c.scale(1.16, 1.16); headD(c, s, t, wv, o); c.restore();
    // さやに入った刀の柄
    if (!dr && wp === 'sword' && !o.noSw) { c.save(); c.translate(so[0], so[1]); c.rotate(p.sa + Math.PI); blade2(c, s); c.restore(); }
    if (wp === 'spear' && !o.lost) spearD(c, r[0], r[1], Math.atan2(l[1] - r[1], l[0] - r[0]), 44, 158, s, 1);
    if (dr && wp !== 'spear' || wp === 'spear' && o.lost && dr) if (!o.noSw) blade(c, r[0], r[1], p.sw, len, s, o.hl);
    armD(c, shN, eN, r, s, true);
    if (s.cape && !o.noOver) { var k0 = T(87, 10), k1 = T(84, -24), k2 = T(30, -48), k3 = T(20, -30), k4 = T(34, 2), k5 = T(66, 22); shape(c, [k0, [k1[0], k1[1], k2[0] - wv * 0.3, k2[1]], k3, k4, [k5[0], k5[1], k0[0], k0[1]]], s.over, s); if (!s.mono) { ln(c, [T(74, -22), T(50, -30).concat(T(30, -40))], s.ovL, 2.4); ln(c, [T(42, -34), T(36, -20).concat(T(42, 2))], '#e6c48e', 4); ln(c, [T(56, -30), T(50, -12).concat(T(56, 12))], '#e6c48e', 3); } }
    if (s.guard && !s.mono) { var pd = shN; shape(c, [[pd[0] - 17, pd[1] - 10], [pd[0], pd[1] - 20, pd[0] + 17, pd[1] - 6], [pd[0] + 20, pd[1] + 16], [pd[0], pd[1] + 24, pd[0] - 20, pd[1] + 14]], s.guard, s, 3); ln(c, [[pd[0] - 17, pd[1] - 1], [pd[0], pd[1] + 6, pd[0] + 18, pd[1] + 3]], '#c23a34', 2.4); ln(c, [[pd[0] - 18, pd[1] + 7], [pd[0], pd[1] + 14, pd[0] + 19, pd[1] + 10]], '#c23a34', 2.4); }
    c.restore();
    return { r: r, l: l, head: hc, so: so };
  }
  function blade2(c, s) { c.fillStyle = s.mono ? s.gi : INK; c.fillRect(8, -4, 32, 8); c.fillStyle = s.tsuka; c.fillRect(9, -2.6, 29, 5.2); if (!s.mono) { c.fillStyle = INK; for (var i = 0; i < 5; i++) { c.beginPath(); c.moveTo(12 + i * 5.6, -2.6); c.lineTo(14.4 + i * 5.6, 0); c.lineTo(12 + i * 5.6, 2.6); c.lineTo(9.6 + i * 5.6, 0); c.fill(); } } c.fillStyle = s.mono ? s.gi : INK; c.beginPath(); c.ellipse(7, 0, 3.6, 8, 0, 0, TAU); c.fill(); c.fillStyle = s.mono ? s.gi : '#e8b93c'; c.beginPath(); c.ellipse(7, 0, 2.2, 6.4, 0, 0, TAU); c.fill(); }


  /* ================= 相手 ================= */
  // しるしの絵（札の中。まん中が 0,0）
  function icFoot(c) { c.strokeStyle = '#5a2c10'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(-9, -10); c.lineTo(3, -5); c.lineTo(3, 6); c.stroke(); c.lineWidth = 5; c.beginPath(); c.moveTo(2, 7); c.lineTo(11, 7); c.stroke(); c.strokeStyle = '#d0581e'; c.lineWidth = 2.4; c.beginPath(); c.ellipse(5, 11, 13, 3, 0, 0, TAU); c.stroke(); c.lineCap = 'butt'; }
  function star4(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); for (var i = 0; i < 8; i++) { var a = i * 0.7854, q = i % 2 ? r * 0.16 : i % 4 ? r * 0.6 : r; c[i ? 'lineTo' : 'moveTo'](x + Math.sin(a) * q, y - Math.cos(a) * q); } c.closePath(); c.fill(); }
  function icGlint(c) { c.save(); c.rotate(-0.6); c.fillStyle = '#5a2c10'; c.fillRect(-14, -2.5, 28, 5); c.fillStyle = '#b8791a'; c.fillRect(-2.5, -8, 5, 16); c.restore(); star4(c, 1, 0, 14, '#d0581e'); star4(c, 1, 0, 8, '#fff3c0'); }
  function icBreath(c) { c.fillStyle = '#5a2c10'; c.beginPath(); c.arc(-8, 0, 8, 0, TAU); c.fill(); c.strokeStyle = '#d0581e'; c.lineWidth = 2.6; c.beginPath(); for (var i = -1; i < 2; i++) { c.moveTo(14, i * 7); c.quadraticCurveTo(7, i * 6, 3, i * 1.6 + 2); } c.stroke(); }
  function icCross(c) { c.strokeStyle = '#5a2c10'; c.lineWidth = 4; c.beginPath(); c.moveTo(-10, 11); c.lineTo(8, -12); c.moveTo(10, 11); c.lineTo(-8, -12); c.stroke(); star4(c, 0, -2, 9, '#d0581e'); }
  function icPull(c) { c.strokeStyle = '#5a2c10'; c.lineWidth = 4; c.beginPath(); c.moveTo(-14, 5); c.lineTo(8, 5); c.stroke(); c.fillStyle = '#5a2c10'; poly(c, [[8, 0], [17, 5], [8, 10]]); c.fill(); c.fillStyle = '#d0581e'; poly(c, [[-13, -6], [-4, -12], [-4, -8.4], [10, -8.4], [10, -3.6], [-4, -3.6], [-4, 0]]); c.fill(); }
  var SG = { sink: { t: L('足が沈む', 'his foot sinks'), ic: icFoot }, glint: { t: L('つばが光る', 'his sword glints'), ic: icGlint }, breath: { t: L('息を吸いこむ', 'he breathes in'), ic: icBreath }, cross: { t: L('刀が交わる', 'his blades cross'), ic: icCross }, pull: { t: L('槍を引く', 'he pulls the spear back'), ic: icPull } };
  function b2(o) { return P(o, P({ tw: 1, dr: 1 })); }
  var RAISE = b2({ hx: -4, hy: -108, ln: -0.05, fx: 34, bx: -38, rx: 14, ry: -114, sw: -2.45 }), CUT = b2({ hx: 18, hy: -84, ln: 0.42, nk: -0.22, fx: 70, bx: -66, rx: 72, ry: -34, sw: 0.5 }), STUCK = b2({ hx: 22, hy: -78, ln: 0.66, nk: -0.05, fx: 74, bx: -64, rx: 66, ry: 6, sw: 0.86 }), PARRY = b2({ hx: -6, hy: -104, ln: 0, fx: 30, bx: -40, rx: 44, ry: -62, sw: -1.15 });
  var FT = {
    ronin: { n: L('浪人', 'Ronin'), id: b2({ hx: -2, hy: -110, ln: 0.02, fx: 30, bx: -34, rx: 17, ry: -46, sw: -1.95 }), T: 0.76, n0: 1, n1: 2, gap: 200, len: 104 },
    trick: { n: L('だまし上手', 'The Trickster'), id: b2({ hx: 0, hy: -102, ln: 0.2, nk: -0.1, fx: 38, bx: -42, rx: -6, ry: -8, sw: 2.72 }), T: 0.67, n0: 2, n1: 4, gap: 205, len: 104 },
    twin: { n: L('二刀', 'Two Swords'), wp: 'twin', id: P({ hx: 0, hy: -106, ln: 0.08, fx: 32, bx: -38, rx: 34, ry: -30, sw: -0.75, lx: 48, ly: -52, s2: -0.35, dr: 1 }), T: 0.64, n0: 1, n1: 4, gap: 205, len: 100, cuts: 2 },
    spear: { n: L('槍の僧', 'Spear Monk'), wp: 'spear', id: P({ hx: 0, hy: -106, ln: 0.12, fx: 40, bx: -42, rx: -10, ry: -16, lx: 40, ly: -30, dr: 0 }), T: 0.64, n0: 2, n1: 4, gap: 268, len: 96, far: 1 },
    ninja: { n: L('左右の忍び', 'Twin Shadows'), id: P({ hx: 0, hy: -90, ln: 0.34, nk: -0.25, fx: 40, bx: -44, rx: 32, ry: -26, sw: 2.95, lx: 34, ly: -34, dr: 1 }), T: 0.62, n0: 1, n1: 4, gap: 150, len: 82 },
    master: { n: L('剣豪', 'The Master'), id: b2({ hx: 0, hy: -114, ln: 0, fx: 28, bx: -30, rx: 42, ry: -30, sw: -0.42 }), T: 0.57, n0: 3, n1: 5, gap: 205, len: 118, cuts: 3 }
  };
  FT.twin.raise = P({ hx: -4, hy: -106, ln: -0.04, fx: 34, bx: -40, rx: 12, ry: -108, sw: -2.3, lx: 40, ly: -96, s2: -1.9, dr: 1 }); FT.twin.cut = P({ hx: 18, hy: -84, ln: 0.4, nk: -0.2, fx: 70, bx: -66, rx: 74, ry: -30, sw: 0.45, lx: 76, ly: -58, s2: 0.12, dr: 1 }); FT.twin.stuck = P({ hx: 22, hy: -78, ln: 0.64, fx: 74, bx: -64, rx: 62, ry: 2, sw: 0.9, lx: 74, ly: -14, s2: 0.6, dr: 1 }); FT.twin.cross = P({ hx: 0, hy: -98, ln: 0.12, nk: -0.05, fx: 40, bx: -46, rx: 24, ry: -44, sw: -0.95, lx: 62, ly: -46, s2: -2.15, dr: 1 });
  FT.spear.raise = P({ hx: -4, hy: -104, ln: 0.04, fx: 42, bx: -46, rx: -14, ry: -26, lx: 34, ly: -44, dr: 0 }); FT.spear.pull = P({ hx: -16, hy: -92, ln: -0.02, nk: 0.05, fx: 48, bx: -52, rx: -46, ry: -30, lx: 6, ly: -42, dr: 0 }); FT.spear.cut = P({ hx: 20, hy: -86, ln: 0.34, nk: -0.2, fx: 74, bx: -68, rx: 44, ry: -46, lx: 90, ly: -54, dr: 0 }); FT.spear.stuck = P({ hx: 22, hy: -80, ln: 0.6, fx: 76, bx: -66, rx: 40, ry: -14, lx: 84, ly: 2, dr: 0 });
  FT.ninja.raise = P({ hx: -4, hy: -96, ln: 0.12, nk: -0.1, fx: 36, bx: -40, rx: 10, ry: -104, sw: -2.7, lx: 34, ly: -50, dr: 1 }); FT.ninja.cut = P({ hx: 16, hy: -78, ln: 0.46, nk: -0.3, fx: 66, bx: -62, rx: 74, ry: -30, sw: 0.42, lx: -10, ly: -40, dr: 1 }); FT.ninja.stuck = P({ hx: 20, hy: -72, ln: 0.7, fx: 70, bx: -60, rx: 62, ry: 4, sw: 0.8, lx: 10, ly: -10, dr: 1 });
  // 槍を折られた僧は脇差しをぬく
  var MONK2 = b2({ hx: -2, hy: -104, ln: 0.1, fx: 34, bx: -38, rx: 34, ry: -34, sw: -0.6 });

  var PL = [
    { n: L('すすき野', 'Silver Grass Field'), w: ['ronin', 'ronin', 'ronin'], sg: ['sink'], fk: ['', ''] },
    { n: L('竹林', 'Bamboo Grove'), w: ['trick', 'trick', 'trick'], sg: ['glint', 'breath'], fk: ['sink'] },
    { n: L('雪の橋', 'Snow Bridge'), w: ['twin', 'twin'], sg: ['cross'], fk: ['sink', 'breath'] },
    { n: L('雨の寺', 'Temple in the Rain'), w: ['spear', 'spear'], sg: ['pull'], fk: ['glint', 'sink'] },
    { n: L('紅葉の庭', 'Maple Garden'), w: ['ninja', 'ninja'], sg: ['glint', 'sink'], fk: [''] },
    { n: L('月の原', 'Moonlit Plain'), w: ['master'], sg: ['breath'], fk: [] }
  ], MEN = 15, NUMJ = ['一', '二', '三', '四', '五', '六'];

  /* ================= 音 ================= */
  var X = {
    chin: function () { S.tone(3136, 0.9, 'sine', 0.075, 0.997); S.tone(4699, 0.5, 'sine', 0.035); S.tone(2349, 0.35, 'triangle', 0.03); S.noise(6500, 0.03, 0.1); },
    zan: function (v) { S.noise(5600, 0.15, 0.34, 0.22); S.noise(1900, 0.2 + 0.07 * v, 0.24, 0.2); S.tone(820, 0.1, 'sawtooth', 0.05, 0.25); if (v > 1) S.tone(62, 0.9, 'sine', 0.34, 0.6); },
    grip: function () { S.noise(2600, 0.035, 0.13); S.tone(430, 0.05, 'square', 0.025, 0.8); }, taiko: function (p) { S.tone(92, 0.55, 'sine', 0.42 * (p || 1), 0.55); S.noise(320, 0.09, 0.24 * (p || 1), 0.6, 'lowpass'); },
    sink: function () { S.noise(420, 0.2, 0.4, 0.5, 'lowpass'); S.tone(104, 0.2, 'sine', 0.34, 0.7); }, glint: function () { S.tone(2637, 0.22, 'triangle', 0.1); S.tone(3951, 0.32, 'sine', 0.07, 0, 0.03); }, breath: function () { S.noise(1100, 0.34, 0.28, 2.6, 'bandpass', 1.6); }, cross: function () { S.tone(1568, 0.16, 'square', 0.035, 1.3); S.noise(5200, 0.14, 0.18, 1.4); }, pull: function () { S.noise(800, 0.2, 0.26, 2.8); S.tone(300, 0.14, 'triangle', 0.08, 1.7); },
    kia: function () { S.tone(196, 0.15, 'sawtooth', 0.05, 1.35); S.tone(294, 0.12, 'square', 0.02, 1.2); }, cloth: function () { S.noise(1500, 0.09, 0.1, 0.6); }, stomp: function () { S.tone(118, 0.18, 'sine', 0.4, 0.45); S.noise(500, 0.09, 0.3, 0.4, 'lowpass'); }, swing: function () { S.noise(1300, 0.18, 0.24, 2.4); }, fall: function () { S.tone(86, 0.24, 'sine', 0.32, 0.5); S.noise(380, 0.2, 0.26, 0.5, 'lowpass'); }, dash: function () { S.noise(520, 0.1, 0.3, 0.6, 'lowpass'); S.tone(150, 0.08, 'sine', 0.24, 0.6); }, step: function () { S.noise(900, 0.05, 0.05, 0.6); }
  };
  var MUS = { bpm: 74, root: 55, bass: [0, null, null, null, null, null, null, null, null, null, 7, null, null, null, null, null], arp: [12, null, null, null, 13, null, null, null, 17, null, null, 19, null, null, null, null], prog: [0, 0, -4, 1], kick: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0], hat: [] };

  /* ================= 動き ================= */
  function setA(f, keys) { f.an = { k: keys, i: 0, t: 0, from: f.p }; }
  function stepA(f, dt) { var a = f.an; if (!a) return; a.t += dt; while (a.i < a.k.length && a.t >= a.k[a.i][0]) { a.t -= a.k[a.i][0]; a.from = a.k[a.i][1]; a.i++; } if (a.i >= a.k.length) { f.p = a.from; f.an = null; return; } var q = a.k[a.i], e = a.t / q[0]; f.p = mixP(a.from, q[1], (q[2] || es)(e)); }
  function foe(k, x, dir, o) { var d = FT[k], f = { k: k, d: d, x: x, dir: dir, p: d.id, idp: d.id, act: 'idle', t: 0, cuts: d.cuts || 1, wv: 0, vx: 0, sh: 0, br: K.rnd(0, 6), T: d.T, wp: d.wp, len: d.len, al: 1, fxs: [] }; for (var q in o) f[q] = o[q]; return f; }
  function raiseP(f) { return f.wp && f.d.raise || f.k === 'ninja' ? f.d.raise : RAISE; } function cutP(f) { return f.wp && f.d.cut || f.k === 'ninja' ? f.d.cut : CUT; } function stuckP(f) { return f.wp && f.d.stuck || f.k === 'ninja' ? f.d.stuck : STUCK; }
  function gap(f) { return Math.abs(f.x - G.pl.x); }
  function lim(f) { return f.wp === 'spear' ? [205, 258] : f.k === 'ninja' ? [138, 172] : [156, 208]; }
  function zone(f) { var q = lim(f), g = gap(f); return g <= q[0] ? 2 : g <= q[1] ? 1 : 0; } var ZM = [1, 1.5, 2];
  function live() { return G.fs.filter(function (f) { return f.act !== 'dead'; }); }

  // しるしの見た目と音。真偽は場所ごとの札で決まる
  function sign(f, k) { X[k](); f.sg = { k: k, t: 0 }; if (k === 'sink') { dust(f.x + f.dir * 58, 9, 70, 8, 0.5); } if (k === 'cross') { var m = f.x + f.dir * 46; K.sparks(m, GY - 172, '#fff0b0', 10, 170, null, null, 0.3); } }
  function poseSign(f, k, q) { if (k === 'sink') return P({ hy: q.hy + 34, hx: q.hx + 4, ln: q.ln + 0.12, fx: q.fx + 24, bx: q.bx - 16 }, q); if (k === 'breath') return P({ hy: q.hy - 5, ln: q.ln - 0.16, nk: q.nk - 0.16 }, q); if (k === 'cross') return FT.twin.cross; if (k === 'pull') return FT.spear.pull; return q; }
  function beginReal(f) { var r = raiseP(f), z = zone(f); f.act = 'real'; f.pre = 0.24; f.t = -f.pre; f.sgd = 0; f.z = z; f.lk = 0; f.rt = f.T * [1.06, 1, 0.86][z] * (G.tut ? 1.25 : 1) + (G.pi && !G.tut && !f.nohold ? K.pick([0, 0, 0.12, 0.28]) : 0); f.x0 = f.x; f.pa = r; setA(f, [[f.pre, mixP(f.idp, r, 0.55), eo]]); X.cloth(); }
  function beginFeint(f, k) {
    f.act = 'feint'; f.t = 0; f.fk = k; f.ev = f.kia = f.mv = 0; var i = f.idp, r = raiseP(f), h = mixP(i, r, 0.55), hold = K.rnd(0.16, 0.42);
    if (k === 'shoulder') { setA(f, [[0.09, P({ hy: i.hy - 7, ln: i.ln - 0.1, ry: i.ry - 15, ly: i.ly - 13 }, i), eo], [0.14, P({ hy: i.hy - 5, ln: i.ln - 0.08, ry: i.ry - 13, ly: i.ly - 11 }, i)], [0.2, i]]); f.dur = 0.46; X.cloth(); }
    else if (k === 'stomp') { setA(f, [[0.13, P({ hy: i.hy - 4, fy: -26, fx: i.fx + 6, ln: i.ln - 0.06 }, i), eo], [0.07, P({ hy: i.hy + 7, fx: i.fx + 16, ln: i.ln + 0.08 }, i), ei], [0.14, P({ hy: i.hy + 4, fx: i.fx + 14 }, i)], [0.22, i]]); f.dur = 0.58; f.ev = 0.2; }
    else if (k === 'step') { setA(f, [[0.16, P({ hx: i.hx + 8, hy: i.hy + 10, ln: i.ln + 0.16, fx: i.fx + 22, bx: i.bx - 8, rx: i.rx + 8 }, i), eo], [0.2, P({ hx: i.hx + 6, hy: i.hy + 8, ln: i.ln + 0.12, fx: i.fx + 18, bx: i.bx - 6, rx: i.rx + 6 }, i)], [0.24, i]]); f.dur = 0.62; f.x0 = f.x; f.mv = 30; X.kia(); S.noise(700, 0.12, 0.16, 0.6); }
    else if (k === 'half') { setA(f, [[0.24, h, eo], [0.12, mixP(i, r, 0.72), eo], [hold, mixP(i, r, 0.72)], [0.26, i]]); f.dur = 0.64 + hold; X.cloth(); f.ev = 0.24; f.kia = 1; }
    else { h = mixP(i, r, 0.55); var q = poseSign(f, k, h); setA(f, [[0.24, h, eo], [0.13, q, eo], [0.12 + hold * 0.6, q], [0.28, i]]); f.dur = 0.78 + hold * 0.6; f.ev = 0.24; f.fsg = k; X.cloth(); }
  }
  function feintKind(f) { var pl = PL[G.pi], a = ['shoulder', 'stomp', 'half', 'half'], w = f.wp === 'spear'; if (gap(f) > lim(f)[0] - 14 && f.k !== 'ninja') a.push('step'); G.fkS.forEach(function (k) { if (k && !(w && k === 'glint' && 0)) a.push(k, k); }); a = a.filter(function (k) { return k !== f.lastF || a.length < 3; }); return f.lastF = K.pick(a); }

  function newDeck() { var f = G.fs[0], d = f.d; G.left = K.irnd(d.n0, d.n1); if (f.after) { G.left = K.irnd(0, 1); } G.wait = K.rnd(0.9, 1.4); G.nearT = 0; G.idleT = 0; }
  function nextAct() {
    var a = live().filter(function (f) { return f.act === 'idle'; }); if (!a.length) return; var f = K.pick(a); G.act = f; var z = zone(f);
    if (G.tut) { if (G.tut === 4) { G.wait = 1; return; } if (G.left > 0) { G.left--; beginFeint(f, G.left ? 'half' : 'stomp'); } else beginReal(f); G.wait = 0.9; return; }
    if (G.left > 0 && G.idleT < 1.6) { G.left--; beginFeint(f, feintKind(f)); G.wait = K.rnd(0.3, 1.05) * [1.2, 1, 0.62][z]; if (Math.random() < 0.14) G.wait += 0.9; if (a.length > 1 && Math.random() < 0.4) G.also = { f: a[0] === f ? a[1] : a[0], t: K.rnd(0.2, 0.5), k: K.pick(['shoulder', 'stomp']) }; }
    else { beginReal(f); if (a.length > 1 && Math.random() < 0.45) G.also = { f: a[0] === f ? a[1] : a[0], t: 0.05, k: 'shoulder' }; }
  }
  function foeStep(f, dt) {
    var pl = G.pl, ox = f.x, dir = f.x > pl.x ? -1 : 1; if (f.act !== 'dead' && f.act !== 'stag') f.dir = dir; f.br += dt; if (f.sg) { f.sg.t += dt; if (f.sg.t > 0.55) f.sg = null; }
    f.t += dt; stepA(f, dt);
    if (f.act === 'enter') { f.x += f.dir * 215 * dt; f.ph = (f.ph || 0) + dt * 8; f.p = mixP(PO.walk1, PO.walk2, 0.5 + 0.5 * Math.sin(f.ph)); f.p = P({ rx: f.idp.rx, ry: f.idp.ry, lx: f.idp.lx, ly: f.idp.ly, sw: f.idp.sw, s2: f.idp.s2, tw: f.idp.tw, dr: f.idp.dr }, f.p); if (Math.abs(f.x - f.gx) < 8) { f.x = f.gx; f.act = 'idle'; f.t = 0; setA(f, [[0.3, f.idp]]); X.step(); } }
    else if (f.act === 'idle' && G.st === 'duel') { // 間合いを取り直す
      var g = gap(f), w = f.d.gap, v = f.lost ? 0 : 0; w = f.lost ? 200 : w; v = g > w + 12 ? 44 : g < w - 26 ? -15 : 0; if (f.k === 'ninja') v = g > w + 8 ? 40 : g < 128 ? -30 : 0; if (v) f.x = bound(f, f.x + f.dir * v * dt); }
    else if (f.act === 'feint') { if (f.ev && f.t >= f.ev) { f.ev = 0; if (f.fk === 'stomp') { X.stomp(); K.shake(3); dust(f.x + f.dir * 46, 7, 60, 7, 0.45); } else if (f.kia) X.kia(); else sign(f, f.fsg); f.kia = 0; } if (f.mv) f.x = bound(f, f.x0 + f.dir * f.mv * Math.sin(Math.min(1, f.t / 0.62) * 3.1416)); if (f.t >= f.dur) { f.act = 'idle'; f.t = 0; f.mv = 0; f.p = f.idp; f.an = null; if (G.st === 'duel' && G.hold && (f.fk === 'half' || SG[f.fk])) { G.mikiri++; if (!G.tut) { G.score += 30; } K.num(pl.x, GY - 262, L('見切り', 'Read') + (G.tut ? '' : ' +30'), '#fff2c0', 17, 0.8); } f.fk = 0; } }
    else if (f.act === 'real') realStep(f, dt);
    else if (f.act === 'stuck') { if (f.t > 1.15) { f.act = 'idle'; f.t = 0; setA(f, [[0.3, f.idp]]); G.wait = 0.8; } }
    else if (f.act === 'stag') { f.x = bound(f, f.x - f.dir * f.kv * dt); f.kv *= Math.pow(0.01, dt); }
    else if (f.act === 'dead') deadStep(f, dt);
    f.vx = lerp(f.vx, (f.x - ox) / Math.max(dt, 0.001), 0.2); f.wv = lerp(f.wv, cl(f.vx * f.dir * 0.12, -30, 50), 0.16);
  }
  function bound(f, x) { var a = G.a0, pl = G.pl.x, m = f.k === 'ninja' ? 104 : 116; if (f.x >= pl) return cl(x, pl + m, a + 356); return cl(x, a + 58, pl - m); }
  function realStep(f, dt) {
    if (f.t >= 0 && !f.sgd) { f.sgd = 1; f.z = zone(f); f.hs = G.hold; var h = mixP(f.idp, f.pa, 0.55), q = poseSign(f, G.sg, h), r = f.pa; if (G.sg === 'sink') r = P({ hy: r.hy + 26, fx: r.fx + 22, bx: r.bx - 14 }, r); if (G.sg === 'pull') r = q; sign(f, G.sg); var T = f.rt, a = 0.15, sw = 0.15, w = Math.max(0.02, T - sw - a - 0.14); setA(f, [[a, q, eo], [0.14, r, eo], [w, mixP(r, f.idp, -0.06)], [sw, cutP(f), ei]]); }
    if (G.tut && G.tut < 4 && f.t > f.rt - 0.24) { f.t = f.rt - 0.24; if (f.an) f.an.t -= dt; G.cap = { t: L('今、離す！', 'Now! Let go!'), s: '', c: '#ffe07a', l: 0.3, d: 1, k: 1, a: 0.3 }; return; } // 手本：離すまで待ってくれる
    if (f.t >= f.rt - 0.15 && !f.sws) { f.sws = 1; X.swing(); }
    // ふみこみ。0.27秒前に相手の足もとを決める
    var lt = f.rt - 0.27; if (f.t >= lt && !f.lk) { f.lk = 1; X.dash(); dust(f.x - f.dir * 34, 7, 80, 8, 0.45); f.x1 = f.x; f.tx = bound(f, G.pl.x - f.dir * (f.wp === 'spear' ? 196 : f.k === 'ninja' ? 118 : 136)); if ((f.tx - f.x) * f.dir < 0) f.tx = f.x; f.tg = G.pl.x; } if (f.lk) f.x = lerp(f.x1, f.tx, ei(cl((f.t - lt) / 0.27, 0, 1)));
    if (f.t >= f.rt) { f.sws = 0; var reach = f.wp === 'spear' ? 234 : f.k === 'ninja' ? 150 : 174; if (gap(f) > reach) { f.act = 'stuck'; f.t = 0; f.p = cutP(f); f.an = null; setA(f, [[0.12, stuckP(f), eo], [0.8, stuckP(f)], [0.2, f.idp]]); G.dodge++; G.wait = 1.3; cap(L('かわした！ すきだらけ', 'Dodged! He is wide open'), L('今、離せ', 'Release now'), '#7ff0c0', 1.0, 1); K.slow(0.45, 0.55); S.dash(); dust(f.x + f.dir * 70, 12, 110, 9, 0.6); K.shake(4); } else hurt(f, 'late'); }
  }

  /* ---- 自分 ---- */
  function grab() { var pl = G.pl; G.hold = true; G.gfx = K.px; G.gpx = pl.x; }
  function press() { if (G.hold || G.cancelled && 0) return; grab(); if (G.st !== 'cut' && G.st !== 'hurt' && G.st !== 'over') { gripP(); } }
  function gripP() { var pl = G.pl; pl.m = 'grip'; pl.t = 0; setA(pl, [[0.1, PO.grip, eo]]); X.grip(); }
  function release() {
    if (!G.hold) return; G.hold = false; var pl = G.pl; if (G.st !== 'duel') { if (pl.m === 'grip') { pl.m = 'stand'; setA(pl, [[0.25, PO.stand]]); } return; }
    slash();
  }
  function letGo() { G.hold = false; var pl = G.pl; if (pl.m === 'grip') { pl.m = 'stand'; setA(pl, [[0.25, PO.stand]]); } } // 電話などで指が取られた時。斬らない
  function slash() {
    var pl = G.pl, fs = live(), f = null, i, q; for (i = 0; i < fs.length; i++) { q = fs[i]; if (q.act === 'real' && q.t >= -0.05) f = q; } if (!f) for (i = 0; i < fs.length; i++) if (fs[i].act === 'stuck') f = fs[i];
    pl.m = 'slash'; pl.t = 0; pl.an = null; pl.p = PO.slash; G.trail = { t: 0, x: pl.x, d: pl.dir }; G.idleT = 0;
    if (f) { face(f); var far = f.wp === 'spear' && !f.lost && gap(f) > lim(f)[0]; if (f.act === 'stuck') { if (gap(f) > 330) { X.zan(0); cap(L('とどかない。もっと近く', 'Too far. Step in'), '', '#ffd27a', 0.8); setA(pl, [[0.12, PO.after], [0.12, PO.stand]]); pl.m = 'back'; return; } far = 0; return win(f, 3, 0); } var tl = Math.max(0.001, f.rt - Math.max(0, f.t)), v = tl <= 0.135 ? 2 : tl <= 0.31 ? 1 : 0; if (G.tut) v = 1; return far ? snap(f, v, tl) : win(f, v, tl); }
    // 何も来ていないのに斬った
    f = G.act && G.act.act !== 'dead' ? G.act : fs[0]; if (!f) return; face(f); X.zan(0);
    if (G.tut) { cap(f.act === 'feint' ? L('今のは だまし', 'That was a trick') : L('まだ。足が沈むまで待つ', 'Not yet. Wait for his foot'), '', '#ffd27a', 1.3, 1); S.clang(); setA(pl, [[0.16, PO.after], [0.2, PO.stand]]); pl.m = 'back'; G.left = G.tut > 2 ? 1 : 0; G.wait = 1; f.act = 'idle'; f.t = 0; setA(f, [[0.08, PARRY, eo], [0.25, PARRY], [0.25, f.idp]]); clash(f, 6); return; }
    parry(f);
  }
  function face(f) { G.pl.dir = f.x >= G.pl.x ? 1 : -1; }
  function clash(f, n) { var m = (f.x + G.pl.x) / 2; K.sparks(m, GY - 150, '#fff0b0', n, 260, null, null, 0.35); K.sparks(m, GY - 150, '#ffb04a', n, 180, null, null, 0.4); K.ring(m, GY - 150, '#fff6d8', 40, 4, 0.25); }
  function parry(f) { G.st = 'hurt'; G.ht = 0; G.hf = f; G.hw = 'early'; G.hd = 0; G.early++; f.act = 'atk'; f.t = 0; var g = gap(f), pr = f.wp === 'spear' && !f.lost ? f.d.raise : f.wp === 'twin' && !f.lost ? f.d.cross : f.k === 'ninja' ? f.d.raise : PARRY; setA(f, [[0.05, pr, eo], [0.12, pr], [0.13, cutP(f), ei]]); f.x1 = f.x; f.tx = g > 150 ? bound(f, G.pl.x - f.dir * (f.wp === 'spear' && !f.lost ? 190 : 126)) : f.x; clash(f, 14); S.clang(); K.stop(0.07); K.shake(6); }
  function hurt(f, why) { if (G.st !== 'hurt') { G.st = 'hurt'; G.ht = 0.3; G.hf = f; G.hw = why; if (why === 'late') G.late++; } G.hd = 1; var pl = G.pl; G.streak = 0; pl.m = 'hurt'; pl.p = PO.hurt; setA(pl, [[0.05, PO.hurt], [0.4, PO.hurt], [0.3, PO.stand]]); pl.kv = 190; pl.kd = f.dir; G.hp--; S.hurt(); S.crit(); K.stop(0.1); K.shake(12); K.flash('#7a1010', 0.3); ink(pl.x, GY - 150, f.dir, 16, '#8e1f1c'); G.red = 1; cap(why === 'late' ? L('おそい！', 'Too late!') : L('だまされた！', 'Tricked!'), why === 'late' ? L('しるしが見えたら、離す', 'Release once you see his tell') : L('しるしが出るまで、離さない', 'Hold until you see his tell'), '#ff9a86', 1.3, 1); f.act = 'atk'; f.p = cutP(f); f.an = null; setA(f, [[0.35, cutP(f)], [0.35, f.idp]]); }
  function dust(x, n, v, z, l) { for (var i = 0; i < n; i++) K.puff(x + K.rnd(-1, 1) * (14 + n * 2.4), GY - 2 - Math.random() * 5, i % 2 ? 'rgba(250,236,206,.8)' : 'rgba(214,186,146,.75)', 1, v, z, l); }
  function ink(x, y, d, n, col) { for (var i = 0; i < n; i++) { var a = (d > 0 ? 0 : Math.PI) + (Math.random() - 0.5) * 1.7 - 0.25 * d, v = K.rnd(60, 330); G.ink.push({ x: x + K.rnd(-8, 8), y: y + K.rnd(-20, 24), vx: Math.cos(a) * v, vy: Math.sin(a) * v - 70, r: K.rnd(2, 7), t: 0, l: K.rnd(0.45, 0.9), c: col || '#241c2a' }); } if (G.ink.length > 70) G.ink.splice(0, G.ink.length - 70); }

  // 斬った。v：0 よし 1 見事 2 紙一重 3 後の先
  var GR = [[L('一本', 'Clean cut'), 300, '#ffffff'], [L('見事', 'Superb'), 600, '#ffe39a'], [L('紙一重', 'A hair\'s breadth'), 1200, '#ffd23e'], [L('後の先', 'Perfect counter'), 1600, '#7ff0c0']];
  function points(f, v) { return Math.round(GR[v][1] * ZM[f.z || 0] / 10) * 10; }
  function tally(f, v, tl) { G.cutN++; G.streak++; G.cnt[v]++; var p = points(f, v); if (!G.tut) G.score += p; if (tl && tl < G.best && v < 3) G.best = tl; return p; }
  function win(f, v, tl) {
    var pl = G.pl, p = tally(f, v, tl); f.cuts--; K.S.zap; X.zan(v); K.slowT = 0; K.stop([0.05, 0.08, 0.12, 0.13][v]); K.shake([3, 5, 9, 10][v]); G.lastV = v; G.cinfo = { v: v, p: p, tl: tl, z: f.z || 0 };
    if (f.cuts > 0) return partial(f, v);
    G.st = 'cut'; G.ct = 0; G.cf = f; G.cv = v; G.ctf = [0.4, 0.55, 0.85, 0.9][v] + (G.last && f.k === 'master' ? 0.5 : 0); G.cd = 0; f.act = 'dead'; f.t = 0; f.fell = 0; f.sg = null; f.p = f.p; f.an = null; f.fz = G.ctf; f.sty = Math.random() < 0.5 ? 1 : 0;
    var x0 = pl.x, pas = f.k === 'ninja' ? 0 : 1; pl.x = pas ? f.x + pl.dir * 112 : pl.x + pl.dir * 22; pl.p = pas ? PASS : PO.slash; pl.an = null; pl.m = 'cut'; G.trail = { t: 0, x: x0, d: pl.dir, x2: pl.x }; G.line = { t: 0, v: v, x: f.x, y: GY - 142, a: -0.13 * pl.dir }; if (v >= 2) { G.sumi = { t: 0, d: G.ctf, r: v === 3 }; G.cam = camT(); } else { G.dim = 1; G.cam = lerp(G.cam, camT(), 0.6); } K.music(null); G.cap = null; G.also = null; G.sil = 1; G.men++;
  }
  var PASS = P({ hx: 16, hy: -76, ln: 0.34, nk: -0.18, fx: 76, bx: -76, rx: 74, ry: -66, lx: -14, ly: -8, sw: -0.52, sa: 2.7, dr: 1 });
  function partial(f, v) { // とどめではない一太刀
    var pl = G.pl, i = G.cinfo; G.st = 'clash'; G.ct = 0; f.act = 'stag'; f.t = 0; f.kv = 300; f.sg = null; setA(f, [[0.06, P({ hx: -18, ln: -0.28, hy: f.idp.hy + 6, nk: -0.1 }, f.idp), eo], [0.42, P({ hx: -14, ln: -0.2, hy: f.idp.hy + 8 }, f.idp)], [0.24, f.idp]]); clash(f, 16); S.clang(); G.line = { t: 0, v: Math.min(v, 1), x: f.x, y: GY - 150, a: -0.2 * pl.dir }; G.dim = 0.8; setA(pl, [[0.2, PO.slash], [0.16, PO.after], [0.16, PO.stand]]); pl.m = 'back'; dust(f.x, 12, 100, 8, 0.6);
    var t = ''; if (f.k === 'twin') { f.lost = 1; f.wp = 0; f.idp = P({ lx: 26, ly: -6 }, b2({ hx: -2, hy: -106, ln: 0.06, fx: 32, bx: -38, rx: 24, ry: -44, sw: -1.5 })); fly('sword', f.x + f.dir * 40, GY - 160, -f.dir); t = L('一刀 はじいた！', 'One sword gone!'); G.next = 1; f.after = 1; } if (f.k === 'master') { if (f.cuts === 2) { f.bare = 1; fly('hat', f.x, GY - 235, -f.dir); t = L('笠を割った！', 'You split his hat!'); } else { f.noOver = 1; fly('coat', f.x, GY - 170, -f.dir); t = L('羽織を斬った！', 'You cut his coat!'); } }
    G.capD = { t: 0.16, a: [GR[v][0] + '  +' + i.p, t, GR[v][2], 1.2, 1] };
  }
  function snap(f, v, tl) { var p = tally(f, v, tl), pl = G.pl; X.zan(1); S.clang(); K.stop(0.08); K.shake(6); G.st = 'clash'; G.ct = 0; f.lost = 1; f.wp = 0; f.act = 'stag'; f.kv = 60; f.t = 0; f.sg = null; f.idp = MONK2; setA(f, [[0.06, P({ hx: -14, ln: -0.2 }, MONK2), eo], [0.5, P({ hx: -10, ln: -0.12 }, MONK2)], [0.24, MONK2]]); fly('spear', f.x + f.dir * 120, GY - 150, f.dir); K.sparks(f.x + f.dir * 120, GY - 146, '#ffd27a', 14, 240, null, null, 0.35); G.line = { t: 0, v: 0, x: f.x + f.dir * 110, y: GY - 146, a: 0.5 * pl.dir }; G.dim = 0.7; setA(pl, [[0.2, PO.slash], [0.16, PO.after], [0.16, PO.stand]]); pl.m = 'back'; G.sg = G.sg2; G.fkS = G.sg === 'glint' ? ['sink'] : ['glint']; G.pflip = 0; G.capD = { t: 0.16, a: [L('槍を切った！', 'Spear cut!') + '  +' + p, L('次は短い刀で来る', 'Now he draws a short blade'), '#ffe39a', 1.3, 1] }; }
  function fly(k, x, y, d) { G.fly.push({ k: k, x: x, y: y, vx: d * K.rnd(90, 150), vy: k === 'coat' ? -120 : -K.rnd(330, 400), r: 0, vr: d * (k === 'coat' ? 1.6 : 9), t: 0 }); }

  function deadStep(f, dt) { // 1拍おいて、ゆっくり崩れる
    var t = f.t - f.fz; if (t < 0) return; if (!f.fell) { f.fell = 1; f.p0 = f.p; ink(f.x + f.dir * 8, GY - 150, f.dir, 14 + 5 * G.cv); ink(f.x, GY - 150, -f.dir, 6); }
    var kn = P({ sw: 0.36, tw: 0, dr: f.wp === 'spear' ? 0 : 1, lx: 10, ly: -30, rx: 24, ry: 12 }, PO.knee); if (f.wp === 'spear') kn = P({ rx: 6, ry: -8, lx: 40, ly: 8 }, kn); if (t < 0.4) f.p = mixP(f.p0, kn, es(t / 0.4)); else if (t < 0.85) { var k = ei((t - 0.4) / 0.45); f.p = P({ rot: k * (f.sty ? 1.32 : 1.3), hy: kn.hy + k * 20, ln: kn.ln + k * 0.1, sw: kn.sw - k * 1.32 }, kn); f.dy = -k * 30; } else if (!f.th) { f.th = 1; X.fall(); dust(f.x + f.dir * 60, 12, 90, 9, 0.6); K.shake(3); } if (t > 1.15) f.al = cl(1 - (t - 1.15) / 0.5, 0, 1);
  }

  /* ---- 進み ---- */
  function cap(t, s, col, d, k) { G.cap = { t: t, s: s, c: col, l: d || 1.2, d: d || 1.2, k: k || 0, a: 0 }; }
  function place(i) { G.pi = i; G.wi = 0; var p = PL[i], a; G.bg = scenery(i); a = K.shuffle(p.sg); G.sg = a[0]; G.fkS = p.fk.slice(); if (i === 1) G.fkS.push(G.sg === 'glint' ? 'breath' : 'glint'); if (i === 4) G.fkS = [a[1], 'breath']; if (i === 5) { G.msg = K.shuffle(['sink', 'glint', 'breath']); G.sg = G.msg[0]; G.fkS = G.msg.slice(1); } if (i === 3) G.sg2 = K.pick(['glint', 'sink']); G.pflip = 0; G.pl.x = 0; G.pl.dir = 1; G.a0 = G.pl.x - (i === 4 ? 210 : 100); G.cam = G.a0; G.fs = []; G.line = null; G.fly = []; G.ink = []; }
  function spawn() {
    var k = PL[G.pi].w[G.wi]; G.st = 'enter'; G.en = 0; G.fs = G.fs.filter(function (f) { return f.act === 'dead' && f.al > 0; }); G.a0 = k === 'ninja' ? G.pl.x - 210 : G.pl.x - (k === 'spear' ? 78 : 100); if (k === 'spear') { G.sg = 'pull'; G.fkS = ['glint', 'sink']; } var f;
    if (k === 'ninja') { f = foe(k, G.a0 + 480, -1, { gx: G.a0 + 210 + 152, act: 'enter' }); G.fs.push(f); f = foe(k, G.a0 - 60, 1, { gx: G.a0 + 210 - 152, act: 'enter' }); G.fs.push(f); } else { f = foe(k, G.a0 + 500, -1, { gx: G.a0 + (k === 'spear' ? 352 : 322), act: 'enter' }); f.T -= Math.min(0.1, G.wi * 0.045); G.fs.push(f); }
    G.last = G.pi === PL.length - 1; if (G.wi === 0 && !G.tut) cap(FT[k].n, G.pi === 0 ? '' : k === 'spear' ? L('間合いが遠い。ふところへ入れ', 'Long reach. Get inside it') : k === 'twin' ? L('二度来る。二度斬れ', 'He strikes twice. Cut twice') : k === 'ninja' ? L('左右から来る', 'They come from both sides') : k === 'master' ? L('三本勝負。しるしが変わる', 'Three cuts. His tell keeps changing') : L('ほかのしるしは、うそ', 'His other signs are lies'), '#fff2d0', 2.1);
  }
  function travel(i) { G.st = 'travel'; G.tt = 0; G.ti = i; if ((i === 2 || i === 4) && G.hp < 3) G.heal = 1; X.taiko(); }
  function nextWave() { G.wi++; if (G.tut) { spawnT(); return; } if (G.wi < PL[G.pi].w.length) spawn(); else if (G.pi + 1 < PL.length) travel(G.pi + 1); else finish(); }
  function spawnT() { if (G.tut === 2) { G.tut = 3; } spawn(); }
  function finish() { if (G.st === 'over') return; G.st = 'over'; G.score += G.hp * 1000; var s = G.score, st = s >= 28000 ? 3 : s >= 18000 ? 2 : 1; K.end({ win: true, stars: st, title: L('六つの場を斬りぬけた！', 'All six duels won!'), sub: G.hits() ? L('傷 ', 'Wounds: ') + G.hits() + L('つ', '') : L('傷ひとつなし', 'Not a scratch'), score: s, unit: '', lines: sum(), tip: st === 3 ? L('最高の腕前。次は「紙一重」の最短をねらおう', 'Brilliant. Now chase a closer shave') : G.cnt[2] < 4 ? L('しるしで離さず、踏みこんで来た瞬間まで待つと「紙一重」', 'Wait past the tell. Release as he lunges in') : G.cnt[3] ? L('近い間合い（×2）で待つほど、点が大きい', 'Fighting up close doubles your points') : L('刃が来る直前に左へ引くと、空振りする。そこを斬ると大きい', 'Slide back just before his blade lands, then cut') }); }
  function lose() { G.st = 'over'; var a = G.early >= G.late; K.end({ win: false, title: L('斬られた…', 'Cut down...'), sub: L('あと', '') + (MEN - G.men) + L('人だった', ' foes were left'), score: G.score, unit: '', lines: sum(), tip: a ? L('だましで離しすぎ。上の札のしるしだけを見て、ほかは無視', 'You fell for tricks. Watch only the tell on the card') : L('しるしが出たら、すぐ離して大丈夫。遠くにいるほどゆっくり来る', 'Release as soon as you see the tell. Farther away is slower') }); }
  function sum() { return [[L('斬った相手', 'Foes cut'), G.men + ' / ' + MEN], [L('紙一重・後の先', 'Close cuts / counters'), G.cnt[2] + ' / ' + G.cnt[3]], [L('いちばん際どい一太刀', 'Closest shave'), G.best < 9 ? G.best.toFixed(3) + L('秒', 's') : '—'], [L('見切っただまし', 'Tricks you read'), String(G.mikiri)]]; }

  function update(dt) {
    var pl = G.pl, i, f, fs = G.fs, key = K.keys[' '] || K.keys.ArrowDown; if (key && !G.kd) { G.kd = 1; if (!K.down) press(); } else if (!key && G.kd) { G.kd = 0; if (!K.down) release(); }
    G.t += dt; pl.t += dt; stepA(pl, dt); if (G.cap) { G.cap.a += dt; G.cap.l -= dt; if (G.cap.l <= 0) G.cap = null; } if (G.capD) { G.capD.t -= dt; if (G.capD.t <= 0) { cap.apply(null, G.capD.a); G.capD = null; } }
    if (G.trail) { G.trail.t += dt; if (G.trail.t > 0.34) G.trail = null; } if (G.line) { G.line.t += dt; if (G.line.t > 1.1) G.line = null; } if (G.sumi) { G.sumi.t += dt; if (G.sumi.t > G.sumi.d) G.sumi = null; } if (G.dim > 0 && !G.sil) G.dim = Math.max(0, G.dim - dt * 2.6); if (G.red > 0) G.red -= dt * 1.4; stepInk(dt);
    // 間合い
    var ox = pl.x, a = G.st === 'duel' || G.st === 'clash' || G.st === 'enter'; if (G.hold && a) { if (pl.m !== 'grip' && pl.m !== 'slash' && !(pl.m === 'back' && pl.t < 0.1)) gripP(); if (pl.m === 'grip') { var tx, kx = (K.keys.ArrowRight || K.keys.d ? 1 : 0) - (K.keys.ArrowLeft || K.keys.a ? 1 : 0); if (kx) { tx = pl.x + kx * 300 * dt; grabK(); } else tx = G.gpx + (K.px - G.gfx) * 1.25; var lo = G.a0 + 60, hi = G.a0 + 360; for (i = 0; i < fs.length; i++) { f = fs[i]; if (f.act === 'dead' || f.act === 'enter') continue; if (f.x > pl.x) hi = Math.min(hi, f.x - (f.k === 'ninja' ? 104 : 118)); else lo = Math.max(lo, f.x + 104); } hi = Math.max(hi, Math.min(pl.x, hi + 60)); var t2 = cl(tx, lo, hi); if (t2 !== tx) { G.gpx = t2; G.gfx = K.px; } var mv = cl(t2 - pl.x, -470 * dt, 470 * dt); pl.x += mv; pl.w += Math.abs(mv); if (pl.w > 26) { pl.w = 0; X.step(); if (Math.abs(mv) > 3) dust(pl.x - pl.dir * 40, 2, 30, 5, 0.35); } } }
    if (pl.kv) { pl.x -= -pl.kd * pl.kv * dt; pl.x = cl(pl.x, G.a0 + 60, G.a0 + 360); pl.kv *= Math.pow(0.004, dt); if (pl.kv < 6) pl.kv = 0; }
    pl.v = lerp(pl.v, (pl.x - ox) / dt, 0.25); pl.wv = lerp(pl.wv, cl(pl.v * pl.dir * 0.1, -30, 50), 0.16);
    for (i = 0; i < fs.length; i++) foeStep(fs[i], dt);
    G.cam = lerp(G.cam, camT(), 1 - Math.pow(G.st === 'cut' ? 0.0004 : 0.004, dt)); var z = 0;
    switch (G.st) {
      case 'enter': G.en += dt; if (live().every(function (f) { return f.act === 'idle'; })) { G.st = 'duel'; newDeck(); if (G.act = live()[0]) G.dt0 = 0; if (pl.m === 'cut') { pl.m = 'stand'; setA(pl, [[0.2, PO.stand]]); } if (G.hold) { grab(); gripP(); } X.taiko(0.7); } else if (pl.m !== 'grip' && pl.m !== 'stand' && pl.t > 0.3) { pl.m = 'stand'; setA(pl, [[0.25, PO.stand]]); } break;
      case 'duel': f = G.act && G.act.act !== 'dead' ? G.act : live()[0]; G.act = f; if (f) { face(f); z = zone(f); } if (!G.hold && pl.m === 'back' && !pl.an) pl.m = 'stand'; if (G.hold) G.idleT = 0; else if (!G.tut) G.idleT += dt; if (G.also) { G.also.t -= dt; if (G.also.t <= 0) { if (G.also.f.act === 'idle') beginFeint(G.also.f, G.also.k); G.also = null; } }
        if (z === 2 && !G.tut) { G.nearT -= dt; if (G.nearT <= 0) { G.nearT = 2.2; if (G.left > 0) G.left--; G.wait = Math.min(G.wait, K.rnd(0.25, 0.7)); } } else if (z !== 2) G.nearT = Math.min(G.nearT, 0.4);
        if (!(G.tut && !G.hold)) { var busy = fs.some(function (f) { return f.act === 'real' || f.act === 'stuck' || f.act === 'feint' && f === G.act; }); if (!busy) { G.wait -= dt; if (G.wait <= 0) nextAct(); } } K.heat = 0.2 + 0.3 * z; break;
      case 'cut': cutStep(dt); break;
      case 'clash': G.ct += dt; if (G.ct > 0.1 && G.dim > 0) G.dim -= dt * 1.6; f = G.fs.filter(function (f) { return f.act === 'stag'; })[0]; if (f && G.ct > (G.next ? 0.5 : 0.85)) { f.act = 'idle'; f.t = 0; f.p = f.idp; f.an = null; G.st = 'duel'; G.act = f; newDeck(); if (G.next) { G.next = 0; G.left = 0; G.wait = 0.12; f.after = 0; f.T = 0.66; } else if (f.k === 'master') { G.sg = G.msg[3 - f.cuts]; G.fkS = G.msg.filter(function (k) { return k !== G.sg; }); G.pflip = 0; f.T -= 0.04; G.wait = 1.5; } else G.wait = 1.2; if (G.hold) grab(); } break;
      case 'hurt': G.ht += dt; f = G.hf; if (!G.hd) { f.x = lerp(f.x1, f.tx, ei(cl((G.ht - 0.14) / 0.16, 0, 1))); if (G.ht >= 0.3) hurt(f, G.hw); } else if (G.hp > 0 && G.ht > 0.62 && G.ht <= 1.15) { var gw = f.k === 'ninja' ? 146 : f.d.gap - 4; if (gap(f) < gw) f.x -= f.dir * 230 * dt; } else if (G.hp <= 0) { if (!G.dn) { G.dn = 1; pl.m = 'down'; setA(pl, [[0.25, PO.hurt], [0.5, P({ dr: 0, lx: 20, ly: 0, rx: 20, ry: 20, sw: 2.8 }, PO.knee)]]); X.fall(); } if (G.ht > 1.9) lose(); } else if (G.ht > 1.15) { G.a0 = f.k === 'ninja' ? pl.x - 210 : pl.x - 96; f.act = 'idle'; f.t = 0; f.p = f.idp; f.an = null; f.sws = 0; fs.forEach(function (q) { if (q.act === 'real' || q.act === 'atk') { q.act = 'idle'; q.p = q.idp; q.an = null; q.sws = 0; } }); if (f.after) f.after = 0; G.st = 'duel'; newDeck(); G.wait = 1.1; pl.m = 'stand'; setA(pl, [[0.12, PO.stand]]); if (G.hold) { grab(); gripP(); } } break;
      case 'travel': G.tt += dt; if (G.tt > 0.5 && G.ti >= 0) { place(G.ti); G.ti = -1; if (G.heal) { G.heal = 0; G.hp++; G.hpT = 1; S.gem(); } } if (G.tt > 1.75) { pl.m = 'stand'; pl.p = PO.stand; pl.an = null; spawn(); if (G.hold) grab(); } break;
    }
    if (G.hpT > 0) G.hpT -= dt; G.pflip = (G.pflip || 0) + dt;
  }
  function grabK() { G.gpx = G.pl.x; G.gfx = K.px; }
  function camT() { if (G.st === 'cut' && G.cf && G.cf.k !== 'ninja') return (G.pl.x + G.cf.x) / 2 - 196; if (G.st === 'hurt') return Math.min(G.a0, G.pl.x - 96); return G.a0; }
  function cutStep(dt) {
    G.ct += dt; var pl = G.pl, T = G.ctf, i = G.cinfo; if (!G.cs && G.ct > T - 0.34) { G.cs = 1; setA(pl, [[0.2, PO.sheath, es], [0.14, PO.noto, es]]); } if (!G.cd && G.ct >= T) { G.cd = 1; X.chin(); G.sil = 0; G.dim = Math.min(G.dim, 0.5); K.music(MUS); var g = GR[i.v]; cap(g[0], (i.v < 3 && !G.tut ? L('刃まで ', 'Blade was ') + i.tl.toFixed(3) + L('秒', 's away') + '   ' : '') + (G.tut ? '' : '+' + i.p + (i.z ? L('（近い ×', ' (close x') + ZM[i.z] + L('）', ')') : '')), g[2], 1.35, 2); if (i.v >= 2) S.coin(6 + i.v * 3); }
    if (G.ct > T + (G.last && !live().length ? 2.1 : 0.95)) { G.cs = 0; if (live().length) { G.st = 'duel'; G.act = live()[0]; newDeck(); if (G.hold) { grab(); gripP(); } else { pl.m = 'stand'; setA(pl, [[0.2, PO.stand]]); } } else if (K.gd && K.gd.ok > 0) { return; } else nextWave(); }
  }
  function stepInk(dt) { var i, p; for (i = G.ink.length - 1; i >= 0; i--) { p = G.ink[i]; p.t += dt; if (p.t > p.l + 0.8) { G.ink.splice(i, 1); continue; } if (p.y < GY + 4 + (p.r * 3)) { p.vy += 720 * dt; p.x += p.vx * dt; p.y += p.vy * dt; } else p.g = 1; } for (i = G.fly.length - 1; i >= 0; i--) { p = G.fly[i]; p.t += dt; if (p.g) { if (p.t > 3) G.fly.splice(i, 1); continue; } p.vy += (p.k === 'coat' ? 260 : 900) * dt; if (p.k === 'coat') p.vy = Math.min(p.vy, 110); p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; if (p.y > GY - (p.k === 'sword' ? 34 : 8) && p.vy > 0) { p.g = 1; p.t = 0; p.y = GY - (p.k === 'sword' ? 34 : 8); if (p.k === 'sword') p.r = 1.75; if (p.k === 'spear' || p.k === 'hat' || p.k === 'coat') p.r = 0.06; S.noise(900, 0.06, 0.12); } } }

  /* ================= 景色 ================= */
  var SC = {};
  function vg(c, y0, y1, st) { var g = c.createLinearGradient(0, y0, 0, y1); st.forEach(function (s, i) { g.addColorStop(s[0], s[1]); }); return g; }
  function hills(c, y, amp, seed, col, n) { var r = A.rng(seed), ph = [r() * 6, r() * 6, r() * 6], i; c.fillStyle = col; c.beginPath(); c.moveTo(0, 340); for (i = 0; i <= 84; i++) { var u = i / 84 * TAU; c.lineTo(i * 10, y - amp * (0.5 + 0.5 * Math.sin(u * (n || 2) + ph[0])) - amp * 0.4 * Math.sin(u * 5 + ph[1]) - amp * 0.18 * Math.sin(u * 11 + ph[2])); } c.lineTo(840, 340); c.closePath(); c.fill(); }
  function speck(c, w, y0, y1, seed, n, cols, s) { var r = A.rng(seed); for (var i = 0; i < n; i++) { var y = y0 + r() * r() * (y1 - y0), k = (y - y0) / (y1 - y0); c.fillStyle = cols[Math.floor(r() * cols.length)]; c.beginPath(); c.ellipse(r() * w, y, s * (0.6 + r()) * (0.6 + k * 1.6), s * 0.28 * (0.6 + k * 1.6), 0, 0, TAU); c.fill(); } }
  // 遠景は幅840（くり返し）、地面は幅420（くり返し）
  function scenery(i) {
    if (SC[i]) return SC[i]; var o = {}, r = A.rng(40 + i), j, x, y;
    var sky = [[[0, '#e98f5c'], [0.42, '#f5bd80'], [0.8, '#fbe0b0'], [1, '#fcebc8']], [[0, '#c9dcae'], [0.5, '#dfeac8'], [1, '#f0f3dc']], [[0, '#b7c7d8'], [0.5, '#d9e3ec'], [1, '#f0f2f2']], [[0, '#a9b7bf'], [0.5, '#c8d2d5'], [1, '#dfe4e2']], [[0, '#f2d9a2'], [0.5, '#f8e9c6'], [1, '#fdf5e2']], [[0, '#4a62a0'], [0.45, '#7b95cc'], [0.8, '#b3c5ea'], [1, '#d3dff5']]][i];
    o.sky = A.layer(W + 24, GY + 12, function (c) { c.fillStyle = vg(c, 0, GY, sky); c.fillRect(0, 0, W + 24, GY + 12); c.translate(12, 8); if (i === 0) { c.fillStyle = 'rgba(255,238,200,.35)'; c.beginPath(); c.arc(226, 372, 104, 0, TAU); c.fill(); c.fillStyle = '#fff1cd'; c.beginPath(); c.arc(226, 372, 84, 0, TAU); c.fill(); } if (i === 5) { c.fillStyle = 'rgba(255,250,225,.2)'; c.beginPath(); c.arc(214, 330, 158, 0, TAU); c.fill(); c.fillStyle = '#fbf6df'; c.beginPath(); c.arc(214, 330, 132, 0, TAU); c.fill(); c.fillStyle = 'rgba(200,200,190,.28)'; [[170, 280, 26], [250, 350, 34], [196, 384, 18], [262, 262, 14]].forEach(function (m) { c.beginPath(); c.arc(m[0], m[1], m[2], 0, TAU); c.fill(); }); } var ck = ['rgba(255,226,180,.5)', 'rgba(255,255,240,.4)', 'rgba(255,255,255,.55)', 'rgba(150,164,172,.4)', 'rgba(255,250,232,.7)', 'rgba(226,234,255,.35)'][i]; for (j = 0; j < 5; j++) { x = r() * 420; y = 130 + r() * 170; c.fillStyle = ck; c.beginPath(); c.ellipse(x, y, 70 + r() * 80, 3 + r() * 5, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(x + 30, y + 7, 40 + r() * 60, 2 + r() * 3, 0, 0, TAU); c.fill(); } });
    o.far = A.layer(840, 340, function (c) { // y 0 が 画面の 190
      if (i === 0) { hills(c, 316, 46, 5, '#eeb98a', 2); hills(c, 326, 26, 9, '#dc9d6c', 3); for (j = 0; j < 150; j++) { x = r() * 840; y = 334; var h = 18 + r() * 26, b = (r() - 0.3) * 16; c.strokeStyle = r() < 0.5 ? '#c98f56' : '#d9a869'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x, y - h * 0.6, x + b, y - h); c.stroke(); c.strokeStyle = '#f7e4bc'; c.lineWidth = 3; c.beginPath(); c.moveTo(x + b * 0.8, y - h + 5); c.quadraticCurveTo(x + b, y - h - 4, x + b * 1.7, y - h - 5); c.stroke(); } }
      if (i === 1) { for (j = 0; j < 46; j++) { x = (j + r() * 0.7) * 18.2; var w = 5 + r() * 7, d = r(); c.fillStyle = A.css(A.mix([190, 210, 160], [222, 232, 200], d)); c.fillRect(x, 0, w, 340); c.fillStyle = 'rgba(140,165,105,.4)'; for (y = r() * 40; y < 330; y += 40 + r() * 12) c.fillRect(x - 1, y, w + 2, 2); } c.globalCompositeOperation = 'destination-out'; c.fillStyle = vg(c, 0, 150, [[0, 'rgba(0,0,0,1)'], [1, 'rgba(0,0,0,0)']]); c.fillRect(0, 0, 840, 150); c.globalCompositeOperation = 'source-over'; hills(c, 330, 12, 3, '#b9cc94', 4); }
      if (i === 2) { hills(c, 300, 90, 12, '#d3dde8', 2); hills(c, 322, 44, 22, '#c0ccd9', 3); c.fillStyle = '#a58874'; for (x = 0; x < 840; x += 70) { c.fillRect(x + 28, 286, 9, 54); c.fillStyle = '#fff'; E.rr(c, x + 25, 281, 15, 7, 3); c.fill(); c.fillStyle = '#a58874'; } c.fillRect(0, 298, 840, 6); c.fillRect(0, 318, 840, 5); c.fillStyle = '#fff'; c.fillRect(0, 295, 840, 4); }
      if (i === 3) { hills(c, 318, 34, 31, '#b9c5c9', 2); [[150, 1], [560, 0.8]].forEach(function (q) { var X0 = q[0], z = q[1], roof = '#96a3aa', wall = '#b9c2c4'; c.fillStyle = wall; c.fillRect(X0 - 70 * z, 340 - 60 * z, 140 * z, 60 * z); c.fillStyle = '#a5b0b3'; for (var k = 0; k < 6; k++) c.fillRect(X0 - 66 * z + k * 24 * z, 340 - 60 * z, 5 * z, 60 * z); c.fillStyle = roof; poly(c, [[X0 - 108 * z, 340 - 52 * z], [X0 - 70 * z, 340 - 66 * z, X0 - 44 * z, 340 - 104 * z], [X0 + 44 * z, 340 - 104 * z], [X0 + 70 * z, 340 - 66 * z, X0 + 108 * z, 340 - 52 * z], [X0, 340 - 60 * z, X0 - 108 * z, 340 - 52 * z]]); c.fill(); c.fillStyle = '#84929a'; c.fillRect(X0 - 48 * z, 340 - 109 * z, 96 * z, 7 * z); }); }
      if (i === 4) { hills(c, 312, 40, 44, '#ecd3a0', 2); for (j = 0; j < 9; j++) { x = 40 + j * 94 + r() * 30; y = 318 - r() * 14; c.fillStyle = '#c9a878'; c.fillRect(x - 3, y - 20, 6, 40); for (var q = 0; q < 14; q++) { c.fillStyle = ['#eab070', '#e59c5e', '#f0c284', '#dd8e58'][Math.floor(r() * 4)]; c.beginPath(); c.arc(x + (r() - 0.5) * 60, y - 30 - r() * 34, 8 + r() * 8, 0, TAU); c.fill(); } } c.fillStyle = '#e3d2ae'; c.fillRect(0, 318, 840, 22); c.fillStyle = '#a99a80'; c.fillRect(0, 314, 840, 6); }
      if (i === 5) { hills(c, 318, 40, 61, '#9db1de', 2); hills(c, 330, 18, 66, '#7e94c8', 3); for (j = 0; j < 130; j++) { x = r() * 840; var h2 = 14 + r() * 24, b3 = (r() - 0.3) * 14; c.strokeStyle = '#6a80b6'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x, 336); c.quadraticCurveTo(x, 336 - h2 * 0.6, x + b3, 336 - h2); c.stroke(); c.strokeStyle = '#dbe5fb'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(x + b3 * 0.8, 341 - h2); c.quadraticCurveTo(x + b3, 332 - h2, x + b3 * 1.7, 331 - h2); c.stroke(); } }
    });
    var gc = [['#d9a866', '#b27b42', '#7d5230'], ['#c3cb95', '#94a86c', '#5f7748'], ['#f4f6f8', '#d5dee8', '#a9b7c8'], ['#a5b1b4', '#87959a', '#5f6d74'], ['#e3c893', '#c49c62', '#8d6a40'], ['#8296c8', '#5d70a4', '#3b4a78']][i];
    o.gr = A.layer(W, H - GY + 14, function (c) { var hh = H - GY + 14; c.fillStyle = vg(c, 0, hh, [[0, gc[0]], [0.35, gc[1]], [1, gc[2]]]); c.fillRect(0, 0, W, hh); var lt = ['rgba(255,232,190,.5)', 'rgba(240,246,208,.5)', 'rgba(255,255,255,.7)', 'rgba(230,240,242,.35)', 'rgba(255,240,205,.5)', 'rgba(190,206,244,.4)'][i], dk = ['rgba(110,66,30,.22)', 'rgba(70,96,46,.22)', 'rgba(120,140,165,.22)', 'rgba(50,64,72,.24)', 'rgba(120,80,36,.2)', 'rgba(36,48,92,.28)'][i];
      if (i === 2) { for (y = 16, j = 0; y < hh; y += 14 + j * 3, j++) { c.fillStyle = 'rgba(130,104,86,' + (0.35 + j * 0.04) + ')'; c.fillRect(0, y, W, 2); for (x = (j % 2) * 105; x < W; x += 210) c.fillRect(x, y, 2, 14 + j * 3); } }
      if (i === 3) { for (y = 14, j = 0; y < hh; y += 16 + j * 5, j++) { c.fillStyle = 'rgba(60,74,82,.35)'; c.fillRect(0, y, W, 1.8); for (x = (j % 2) * 52; x < W; x += 105) c.fillRect(x, y, 1.8, 16 + j * 5); } c.fillStyle = 'rgba(214,228,232,.4)'; [[80, 60, 46], [300, 110, 60], [190, 170, 50]].forEach(function (p) { c.beginPath(); c.ellipse(p[0], p[1], p[2], p[2] * 0.16, 0, 0, TAU); c.fill(); }); }
      speck(c, W, 8, hh, 50 + i, 90, [lt, dk], 5); if (i === 4 || i === 1) speck(c, W, 6, hh, 77, 46, i === 4 ? ['#c8562c', '#e08a34', '#b8442c'] : ['#7f9a4c', '#a9b86a'], 4); c.fillStyle = lt; c.fillRect(0, 0, W, 2.5); });
    // 手前の飾り（すそに少しだけ）
    o.fg = A.layer(150, 150, function (c) { c.translate(75, 150); var k; if (i === 0 || i === 5) { for (k = 0; k < 16; k++) { var a = (r() - 0.5) * 1.3, h = 70 + r() * 60, ex = Math.sin(a) * h, ey = -Math.cos(a) * h; c.strokeStyle = i ? '#33416e' : ['#8a5a2e', '#a06c36'][k % 2]; c.lineWidth = 2.2; c.beginPath(); c.moveTo((r() - 0.5) * 30, 0); c.quadraticCurveTo(ex * 0.3, ey * 0.7, ex, ey); c.stroke(); if (k % 2) { c.strokeStyle = i ? '#b9c8ee' : '#f3dcae'; c.lineCap = 'round'; for (var m = 0; m < 6; m++) { c.lineWidth = 4 - m * 0.4; c.beginPath(); c.moveTo(ex + m * 3 * Math.sign(a), ey + m * 1.5 - 3); c.lineTo(ex + (m * 3 + 6) * Math.sign(a), ey + m * 4 + 3); c.stroke(); } c.lineCap = 'butt'; } } } else if (i === 1) { for (k = 0; k < 26; k++) { var a1 = (r() - 0.5) * 2.4, l1 = 34 + r() * 46; c.save(); c.translate((r() - 0.5) * 40, -10 - r() * 40); c.rotate(a1); c.fillStyle = ['#4d6c36', '#5f8044', '#6f9350'][k % 3]; poly(c, [[0, 0], [7, -l1 * 0.4, 0, -l1], [-7, -l1 * 0.4, 0, 0]]); c.fill(); c.restore(); } } else if (i === 2) { c.fillStyle = '#b9c6d6'; c.beginPath(); c.ellipse(0, 6, 72, 40, 0, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.ellipse(-4, 2, 66, 36, 0, 0, TAU); c.fill(); } else { A.rock(c, 0, -14, 34, 7 + i, i === 3 ? [112, 124, 130] : [150, 134, 112]); if (i === 4) for (k = 0; k < 16; k++) { c.fillStyle = ['#c8562c', '#e08a34', '#b8442c'][k % 3]; c.beginPath(); c.ellipse((r() - 0.5) * 100, -4 - r() * 34, 6, 3.4, r() * 3, 0, TAU); c.fill(); } } });
    return SC[i] = o;
  }
  var WX = []; (function () { var r = A.rng(5); for (var i = 0; i < 34; i++) WX.push([r() * 460, r() * 680, 0.6 + r() * 0.8, r() * 6]); })();
  function weather(c, i, t) { // 降る物：葉・雪・雨・もみじ
    var k, w, x, y, n; if (i === 3) { c.strokeStyle = 'rgba(245,250,252,.55)'; c.lineWidth = 1.3; c.beginPath(); for (k = 0; k < 26; k++) { w = WX[k]; x = ((w[0] + t * 60) % 460) - 20; y = (w[1] + t * 760 * w[2]) % 700 + 40; c.moveTo(x, y); c.lineTo(x - 2.4, y - 26 * w[2]); } c.stroke(); return; }
    n = i === 2 ? 34 : i === 0 || i === 5 ? 12 : 13; for (k = 0; k < n; k++) { w = WX[k]; var v = i === 2 ? 42 : i === 0 || i === 5 ? 16 : 36; y = (w[1] + t * v * w[2]) % 700 + 50; x = ((w[0] - t * (i === 0 || i === 5 ? 34 : 14) * w[2] + Math.sin(t * 1.2 + w[3]) * 14) % 460 + 460) % 460 - 20; if (i === 2) { c.fillStyle = 'rgba(255,255,255,.95)'; c.beginPath(); c.arc(x, y, 2.2 * w[2] + 0.6, 0, TAU); c.fill(); } else if (i === 0 || i === 5) { c.fillStyle = i ? 'rgba(240,246,255,.75)' : 'rgba(255,248,224,.85)'; c.beginPath(); c.arc(x, y, 1.7 * w[2], 0, TAU); c.fill(); } else { c.save(); c.translate(x, y); c.rotate(Math.sin(t * 2 + w[3]) * 1.2 + w[3]); c.fillStyle = i === 1 ? '#8aa856' : ['#d2622e', '#e39a3c'][k % 2]; c.beginPath(); c.ellipse(0, 0, 6 * w[2], 2.2 * w[2] + (i === 4 ? 1.4 : 0), 0, 0, TAU); c.fill(); c.restore(); } }
  }
  var paper = null; function paperL() { return paper || (paper = A.layer(W, H, function (c) { c.fillStyle = '#ddd2ba'; c.fillRect(0, 0, W, H); var r = A.rng(8), i; for (i = 0; i < 90; i++) { c.fillStyle = r() < 0.5 ? 'rgba(255,250,235,.05)' : 'rgba(120,100,70,.025)'; c.beginPath(); c.ellipse(r() * W, r() * H, 30 + r() * 90, 8 + r() * 30, r() * 3, 0, TAU); c.fill(); } for (i = 0; i < 46; i++) { c.fillStyle = 'rgba(34,28,38,' + (0.05 + r() * 0.12) + ')'; var y = GY - 6 + r() * 60; c.beginPath(); c.ellipse(r() * W, y, 60 + r() * 160, 1.4 + r() * 5, (r() - 0.5) * 0.05, 0, TAU); c.fill(); } }, 1)); }

  /* ================= 描く ================= */
  function man(c, p, x, dir, s, o, dy) { c.save(); c.translate(x, GY + (dy || 0)); c.scale(dir, 1); var q = fig(c, p, s, o); c.restore(); return q; }
  function breathe(p, t, k) { return P({ hy: p.hy + Math.sin(t * 2.1) * 1.3 * k, ln: p.ln + Math.sin(t * 2.1 + 0.5) * 0.009 * k, ry: p.ry + Math.sin(t * 2.1 + 0.8) * 1.4 * k, ly: p.ly + Math.sin(t * 2.1 + 0.8) * 1.4 * k }, p); }
  function shadow(c, x, w) { c.fillStyle = 'rgba(20,16,30,.28)'; c.beginPath(); c.ellipse(x, GY + 1, w, 7, 0, 0, TAU); c.fill(); }
  function drawFoe(c, f, su) {
    var p = f.act === 'idle' && !f.an ? breathe(f.p, f.br, 1) : f.p; if (f.act === 'feint' && f.fk === 'half' || f.act === 'real' && f.t > 0.2) p = P({ rx: p.rx + Math.sin(G.t * 60) * 0.7 }, p); if (f.al <= 0) return; if (f.al < 1) { if (!f.lay) f.lay = A.layer(440, 340, function (q) { q.translate(220, 270); q.scale(f.dir, 1); q.translate(0, f.dy || 0); fig(q, f.p, ST[f.k], { t: G.t, len: f.len, wp: f.wp, lost: f.lost, bare: f.bare, noOver: f.noOver }); }); c.globalAlpha = f.al; c.drawImage(f.lay, f.x - 220, GY - 270, 440, 340); c.globalAlpha = 1; return; } if (!su) shadow(c, f.x, f.act === 'dead' && f.t > f.fz + 0.8 ? 96 : 62);
    f.pt = man(c, p, f.x, f.dir, su ? mstyle(f.k, 1) : ST[f.k], { t: G.t + f.br, wv: f.wv, len: f.len, wp: f.wp, lost: f.lost, bare: f.bare, noOver: f.noOver }, f.dy); c.globalAlpha = 1; if (!su && f.act !== 'dead') drawSign(c, f);
  }
  function drawSign(c, f) {
    var g = f.sg, q, x, y, i, k; if (f.sg && f.pt) { k = g.t / 0.55; x = f.x + f.dir * f.pt.r[0]; y = GY + f.pt.r[1]; if (g.k === 'glint') { q = Math.sin(Math.min(1, g.t / 0.42) * 3.1416); c.save(); c.translate(x, y - 8); c.rotate(g.t * 1.2); star4(c, 0, 0, 68 * q + 2, 'rgba(120,50,0,.75)'); star4(c, 0, 0, 58 * q, '#fff'); star4(c, 0, 0, 28 * q, '#ffd23e'); c.restore(); }
      if (g.k === 'sink') { c.globalAlpha = cl(1.3 - k * 1.3, 0, 1); x = f.x + f.dir * (f.p.fx + 6); for (i = 0; i < 2; i++) { c.strokeStyle = i ? '#fff3cf' : '#7a3a14'; c.lineWidth = i ? 4 : 8; c.beginPath(); c.ellipse(x, GY + 2, 24 + 46 * eo(Math.min(1, k * 1.3)), 6 + 9 * k, 0, 0, TAU); c.stroke(); } c.globalAlpha = 1; }
      if (g.k === 'breath') { var h = f.pt.head; x = f.x + f.dir * (h[0] + 24); y = GY + h[1] - 14; c.lineCap = 'round'; for (var w = 0; w < 2; w++) { c.strokeStyle = w ? '#ffffff' : 'rgba(36,40,84,.85)'; c.lineWidth = w ? 4 : 8; c.beginPath(); for (i = -2; i < 3; i++) { var u = ((k * 1.8 + (i + 2) * 0.13) % 1), d0 = 92 * (1 - u) + 8, d1 = Math.max(5, d0 - 34); c.moveTo(x + f.dir * d0, y + i * 17 * (d0 / 60)); c.quadraticCurveTo(x + f.dir * (d0 + d1) / 2, y + i * 12 * (d0 / 60) - 3, x + f.dir * d1, y + i * 17 * (d1 / 60)); } c.stroke(); } c.lineCap = 'butt'; }
      if (g.k === 'cross') { q = Math.sin(Math.min(1, g.t / 0.4) * 3.1416); x = f.x + f.dir * 56; star4(c, x, GY - 176, 58 * q + 1, 'rgba(120,50,0,.75)'); star4(c, x, GY - 176, 50 * q, '#fff'); star4(c, x, GY - 176, 24 * q, '#ffd23e'); }
      if (g.k === 'pull') { c.lineCap = 'round'; for (w = 0; w < 2; w++) { c.strokeStyle = w ? '#fff3cf' : 'rgba(100,40,6,.85)'; c.lineWidth = w ? 4.5 : 9; c.globalAlpha = cl(1.2 - k, 0, 1); c.beginPath(); for (i = 0; i < 3; i++) { var xx = f.x + f.dir * (150 - i * 26 - k * 40), yy = GY - 168 + i * 0; c.moveTo(xx + f.dir * 12, yy - 13); c.lineTo(xx, yy); c.lineTo(xx + f.dir * 12, yy + 13); } c.stroke(); } c.globalAlpha = 1; c.lineCap = 'butt'; } }
  }
  function drawFly(c) { G.fly.forEach(function (p) { c.save(); c.globalAlpha = p.g ? cl((3 - p.t) * 1.5, 0, 1) : 1; c.translate(p.x, p.y); c.rotate(p.r); if (p.k === 'sword') { c.translate(-46, 0); blade(c, 0, 0, 0, 90, ST.twin); } else if (p.k === 'spear') spearD(c, 0, 0, 0, 30, 34, ST.spear, 1); else if (p.k === 'hat') { shape(c, [[-36, 6], [-14, -10, 0, -24], [16, -10, 38, 6], [0, 14, -36, 6]], ST.master.hat, ST.master); for (var i = -2; i < 3; i++) ln(c, [[i, -22], [i * 7, 0], [i * 13, 8]].map(function (a) { return a; }), 'rgba(60,30,10,.4)', 1.4); } else { shape(c, [[-26, -30], [0, -40, 24, -30], [40, 0, 30, 30], [6, 20, -8, 34], [-34, 26, -40, 0], [-34, -20, -26, -30]], ST.master.over, ST.master); ln(c, [[-16, -24], [-8, 0, -18, 24]], ST.master.ovL, 2.4); } c.restore(); }); }
  function wedge(c, x, y, a, l0, l1, w, col) { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = col; c.beginPath(); c.moveTo(-l0, 0); c.quadraticCurveTo(0, -w, l1, 0); c.quadraticCurveTo(0, w, -l0, 0); c.closePath(); c.fill(); c.restore(); }
  function drawLine(c) { var l = G.line; if (!l) return; var k = l.t < 0.05 ? l.t / 0.05 : 1, big = l.v >= 2, fade = cl(1 - (l.t - (big ? 0.55 : 0.18)) / 0.35, 0, 1), L0 = 300 * k + 20, w = (big ? 9 : 6) * (0.35 + 0.65 * fade) * (l.t < 0.1 ? 1.5 : 1); if (fade <= 0) return; c.globalAlpha = fade; if (G.sumi) { wedge(c, l.x, l.y, l.a, L0, L0, w * 1.5, G.sumi.r ? '#fff8e6' : '#b3261e'); } else { wedge(c, l.x, l.y, l.a, L0, L0, w * 1.9, 'rgba(24,20,44,.6)'); wedge(c, l.x, l.y, l.a, L0, L0, w, '#ffffff'); } c.globalAlpha = 1; }
  function ghost(pass, ink) { return K.spr('iaigh' + pass + ink, 440, 320, function (c) { c.translate(0, 140); fig(c, pass ? PASS : PO.grip, mstyle('me', ink), { t: 1, wv: 50, len: 108 }); }); }
  function drawGhost(c, su) { var t = G.trail; if (!t) return; var a = 1 - t.t / 0.34; if (t.x2) for (var i = 1; i < 4; i++) { c.globalAlpha = (su ? 0.34 : 0.42) * a * (0.4 + 0.2 * i); K.stamp(c, ghost(i < 2 ? 0 : 1, su ? 1 : 2), lerp(t.x, t.x2, i / 4), GY - 140, t.d, 1); } c.globalAlpha = 1; }
  function drawTrail(c, su) { // 刀の通ったあと（三日月）と、残像
    var t = G.trail; if (!t) return; var k = t.t / 0.34, a = 1 - k, x = G.pl.x + t.d * 10; c.globalAlpha = a; c.save(); c.translate(x - t.d * 6, GY - 146); c.scale(t.d, 0.34); c.rotate(-0.22); c.beginPath(); c.arc(0, 0, 196, -2.5 + k * 1.6, 0.42); c.arc(-10 + 8 * k, 26 - 24 * k, 172 + 22 * k, 0.4, -2.3 + k * 1.7, true); c.closePath(); c.strokeStyle = su ? 'rgba(22,19,27,.3)' : 'rgba(24,34,84,.6)'; c.lineWidth = 7; c.stroke(); c.fillStyle = su ? 'rgba(22,19,27,.85)' : '#ffffff'; c.fill(); c.restore(); c.globalAlpha = 1; }
  function maai(c) { // 足もとの帯：相手からの近さ
    var f = G.act, pl = G.pl; if (!f || f.act === 'dead' || (G.st !== 'duel' && G.st !== 'clash' && G.st !== 'hurt') || G.tut && G.tut < 4) return; var q = lim(f), d = f.x > pl.x ? -1 : 1, z = zone(f), e = [f.k === 'ninja' ? 104 : 118, q[0], q[1], q[1] + 46], y = GY + 30, i; for (i = 0; i < 3; i++) { var x0 = f.x + d * e[i], x1 = f.x + d * e[i + 1], on = 2 - i === z, xa = Math.min(x0, x1) + 1.5, w = Math.abs(x1 - x0) - 3, col = ['#f2b81e', '#e9e2cc', '#b9c0cc'][i]; c.globalAlpha = on ? 1 : 0.62; c.fillStyle = 'rgba(16,12,24,.55)'; E.rr(c, xa - 1.5, y - 1.5, w + 3, on ? 15 : 11, 5); c.fill(); c.fillStyle = col; E.rr(c, xa, y, w, on ? 12 : 8, 4); c.fill(); c.globalAlpha = 1; if (w > 34 && f.k !== 'ninja' || on) K.text(c, '×' + ZM[2 - i], xa + w / 2, y + 27, on ? 18 : 13, on ? (i === 0 ? '#ffe07a' : '#fff') : '#efe9dc', 'center', '#1a1622'); } c.fillStyle = '#ffd23e'; c.strokeStyle = INK; c.lineWidth = 2.5; c.lineJoin = 'round'; c.beginPath(); c.moveTo(pl.x - 9, y - 16); c.lineTo(pl.x + 9, y - 16); c.lineTo(pl.x, y - 2); c.closePath(); c.stroke(); c.fill();
  }
  function draw(c) {
    var b = G.bg, i, su = !!G.sumi, pl = G.pl, x; if (!b) return; K.cam(c); c.save(); c.translate(0, 0);
    if (su) { A.put(c, paperL(), -8, 0); c.drawImage(paperL(), -10, -10, W + 20, H + 20); if (G.sumi.r) { c.fillStyle = '#b3261e'; c.beginPath(); c.arc(210, 330, 118, 0, TAU); c.fill(); } }
    else { A.put(c, b.sky, -12, -8); x = -Math.round(((G.cam * 0.25) % 840 + 840) % 840 * 2) / 2; A.put(c, b.far, x, 186); if (x + 840 < W + 10) A.put(c, b.far, x + 840, 186); if (G.dim > 0.01) { c.fillStyle = 'rgba(16,12,34,' + 0.6 * Math.min(1, G.dim) + ')'; c.fillRect(-10, 0, W + 20, GY + 6); } x = -Math.round(((G.cam % W) + W) % W * 2) / 2; A.put(c, b.gr, x, GY - 2); A.put(c, b.gr, x + W, GY - 2); if (x > -10) A.put(c, b.gr, x - W, GY - 2); if (G.dim > 0.01) { c.fillStyle = 'rgba(16,12,34,' + 0.45 * Math.min(1, G.dim) + ')'; c.fillRect(-10, GY - 2, W + 20, H - GY + 12); } }
    c.save(); c.translate(-G.cam, 0); if (!su) maai(c); c.lineCap = 'butt'; drawGhost(c, su);
    G.fs.forEach(function (f) { if (f.act === 'dead') drawFoe(c, f, su); }); G.fs.forEach(function (f) { if (f.act !== 'dead') drawFoe(c, f, su); }); drawTrail(c, su); if (!su) shadow(c, pl.x, 64);
    var p = pl.m === 'grip' || pl.m === 'stand' ? breathe(pl.p, G.t, pl.m === 'grip' ? 0.6 : 1) : pl.p; if (pl.m === 'grip' && Math.abs(pl.v) > 14) { var sw = Math.sin(pl.x / 9) * 8; p = P({ fx: p.fx + sw, bx: p.bx + sw * 0.7, hy: p.hy + Math.abs(sw) * 0.25, ln: p.ln + cl(pl.v * pl.dir * 0.0013, -0.5, 0.12), nk: p.nk - cl(pl.v * pl.dir * 0.0009, -0.34, 0.08) }, p); } man(c, p, pl.x, pl.dir, su ? mstyle('me', 1) : ST.me, { t: G.t, wv: pl.wv + (pl.m === 'cut' && G.ct < 0.25 ? 46 : 0), len: 108 }); if (!su) drawFly(c); drawLine(c);
    G.ink.forEach(function (q) { c.globalAlpha = q.t > q.l ? cl(1 - (q.t - q.l) / 0.8, 0, 1) : 0.95; c.fillStyle = su ? '#b3261e' : q.c; c.beginPath(); if (q.g) c.ellipse(q.x, q.y, q.r * 1.7, q.r * 0.5, 0, 0, TAU); else c.ellipse(q.x, q.y, q.r * 1.3, q.r * 0.75, Math.atan2(q.vy, q.vx), 0, TAU); c.fill(); }); c.globalAlpha = 1; if (!su) K.drawFx(c); c.restore();
    if (!su) { weather(c, G.pi, G.t); for (i = 0; i < 4; i++) { x = (i * 158 - G.cam * 1.35) % 632; if (x < -160) x += 632; if (x > W) continue; c.save(); c.translate(x + 75, H + 34 + (i % 2) * 16); c.transform(1, 0, Math.sin(G.t * 1.1 + i) * 0.05, 1, 0, 0); c.drawImage(b.fg, -75, -150, 150, 150); c.restore(); } }
    if (G.red > 0) { c.strokeStyle = 'rgba(170,30,24,' + 0.5 * Math.min(1, G.red) + ')'; c.lineWidth = 26; c.strokeRect(0, 58, W, H - 58); }
    if (G.st === 'travel') { var k = G.tt < 0.5 ? G.tt / 0.5 : 1 - cl((G.tt - 1.15) / 0.5, 0, 1); k = es(k); if (k > 0) { c.fillStyle = '#17131c'; c.beginPath(); c.moveTo(-20, 40); var e = G.tt < 0.5 ? k * 520 - 40 : 480; var s0 = G.tt < 0.5 ? -20 : 480 - k * 520; c.moveTo(s0, 40); c.lineTo(e, 40); for (i = 0; i <= 14; i++) c.lineTo(e + Math.sin(i * 2.3) * 16 + 10, 40 + i * 50); c.lineTo(s0, 740); for (i = 14; i >= 0; i--) c.lineTo(s0 + Math.sin(i * 1.9) * 14, 40 + i * 50); c.closePath(); c.fill(); } var a = cl((G.tt - 0.3) / 0.25, 0, 1) * cl((1.3 - G.tt) / 0.2, 0, 1); if (a > 0) { i = G.ti >= 0 ? G.ti : G.pi; c.globalAlpha = a; K.text(c, L(NUMJ[i] + 'の場', 'Duel ' + (i + 1)), W / 2, 300, 20, '#e8b93c'); K.text(c, PL[i].n, W / 2, 346, 40, '#f6efdf', 'center', null, W - 40); c.fillStyle = '#b3261e'; c.fillRect(W / 2 - 40, 380, 80, 3); if (G.hpT > 0) K.text(c, L('傷が1つ治った', 'One wound healed'), W / 2, 412, 17, '#7ff0c0'); c.globalAlpha = 1; } }
    c.restore(); K.drawNums2(c);
  }
  K.drawNums2 = function (c) { c.save(); c.translate(-G.cam, 0); K.nums.forEach(function (p) { var sc = p.p < 0.09 ? 0.6 + p.p / 0.09 * 0.6 : p.p < 0.17 ? 1.2 - (p.p - 0.09) / 0.08 * 0.2 : 1; c.globalAlpha = Math.min(1, p.l * 2.4); K.text(c, p.s, cl(p.x, G.cam + 60, G.cam + W - 60), p.y, p.z * sc, p.c, 'center', '#1a1622'); }); c.globalAlpha = 1; c.restore(); };
  function heart(c, x, y, r, on, pop) { c.save(); c.translate(x, y); c.scale(r * (1 + pop), r * (1 + pop)); c.beginPath(); c.moveTo(0, 0.95); c.bezierCurveTo(-1.7, -0.25, -0.75, -1.35, 0, -0.42); c.bezierCurveTo(0.75, -1.35, 1.7, -0.25, 0, 0.95); c.closePath(); c.fillStyle = on ? '#ef4a55' : 'rgba(255,255,255,.14)'; c.fill(); c.lineWidth = 0.16; c.strokeStyle = on ? '#fff' : 'rgba(255,255,255,.35)'; c.stroke(); c.restore(); }
  function hud(c) {
    var i, x; c.fillStyle = '#1b1722'; c.fillRect(0, 0, W, 58); c.fillStyle = '#c99a34'; c.fillRect(0, 57, W, 1.5); for (i = 0; i < 3; i++) heart(c, 24 + i * 27, 22, 10.5, i < G.hp, i === G.hp - 1 && G.hpT > 0 ? 0.3 * G.hpT : 0); K.text(c, PL[G.pi].n, 14, 45, 13, '#d9cfe0', 'left', null, 92);
    K.text(c, G.tut ? L('手本', 'Lesson') : L('あと ', '') + Math.max(0, MEN - G.men) + L('人', ' foes left'), W / 2 - 6, 20, 18, '#fff', 'center', null, 130); for (i = 0; i < 6; i++) { x = W / 2 - 6 - 55 + i * 22; if (i) { c.fillStyle = i <= G.pi ? '#e8b93c' : 'rgba(255,255,255,.22)'; c.fillRect(x - 16, 43, 10, 2.4); } c.fillStyle = i < G.pi ? '#e8b93c' : i === G.pi ? '#fff' : 'rgba(255,255,255,.22)'; c.beginPath(); c.arc(x, 44, i === G.pi ? 6 : 4.4, 0, TAU); c.fill(); if (i === G.pi) { c.fillStyle = '#c8382c'; c.beginPath(); c.arc(x, 44, 3, 0, TAU); c.fill(); } }
    G.shown = G.shown === undefined ? 0 : G.shown + (G.st === 'cut' && !G.cd ? 0 : G.score - G.shown) * 0.2; if (Math.abs(G.score - G.shown) < 2) G.shown = G.score; K.text(c, Math.round(G.shown).toLocaleString(), W - 14, 23, 25, '#ffd23e', 'right', null, 130); K.text(c, L('点', 'points'), W - 14, 45, 13, '#d9cfe0', 'right');
    if (K.state !== 'play') return;
    var pk = G.st === 'duel' || G.st === 'enter' || G.st === 'clash' || G.st === 'hurt'; if (pk && !K.gd && !G.sumi) { var s = SG[G.sg], q = eo(cl((G.pflip || 0) / 0.3, 0, 1)); c.save(); c.translate(W / 2, 91); c.scale(1, 0.2 + 0.8 * q); K.font(c, 17, 900); var tw = c.measureText(s.t).width, w = 48 + 104 + tw + 18; if (K.lang === 'en') w += 8; K.panel(c, -w / 2, -22, w, 44, 12, '#fbf3df', '#b8791a'); c.save(); c.translate(-w / 2 + 27, 0); c.scale(0.92, 0.92); s.ic(c); c.restore(); K.text(c, L('本物のしるし', 'The real tell'), -w / 2 + 50, 0, 14, '#7a5a2a', 'left'); K.text(c, s.t, -w / 2 + 50 + (K.lang === 'en' ? 100 : 96), 0, 17, '#a5281c', 'left', null, W - 180); c.restore(); }
    var p = G.cap; if (p) { var a = cl(p.l / 0.25, 0, 1) * cl(p.a / 0.08, 0, 1), z = p.a < 0.1 ? 1.5 - 5 * p.a : 1, big = p.k === 2 ? 44 : p.k === 1 ? 30 : 32; c.globalAlpha = a; K.text(c, p.t, W / 2, 152, big * z, p.c, 'center', '#1a1622', W - 30); if (p.s) K.text(c, p.s, W / 2, 152 + big * 0.5 + 21, 17, '#fff', 'center', '#1a1622', W - 24); c.globalAlpha = 1; }
    if (!G.hold && !K.gd && G.st === 'duel' && G.idleT > 0.5) { c.globalAlpha = cl((G.idleT - 0.5) * 3, 0, 1); K.text(c, L('指を置いて構える', 'Touch and hold to get ready'), W / 2, 652, 19, '#fff', 'center', '#1a1622', W - 40); c.globalAlpha = 1; }
    if (K.down && G.hold && !K.gd) { c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 2.5; c.beginPath(); c.arc(K.px, K.py, 32, 0, TAU); c.stroke(); for (i = -1; i < 2; i += 2) { c.beginPath(); c.moveTo(K.px + i * 42, K.py - 8); c.lineTo(K.px + i * 51, K.py); c.lineTo(K.px + i * 42, K.py + 8); c.stroke(); } }
  }

  /* ================= はじまり ================= */
  function reset() {
    K.nums = []; G.t = 0; G.hp = 3; G.score = 0; G.shown = 0; G.men = 0; G.cutN = 0; G.streak = 0; G.cnt = [0, 0, 0, 0]; G.best = 9; G.mikiri = 0; G.early = 0; G.late = 0; G.dodge = 0; G.tut = 0; G.hold = false; G.kd = 0; G.st = 'title'; G.dim = 0; G.red = 0; G.sumi = null; G.sil = 0; G.cap = null; G.capD = null; G.line = null; G.trail = null; G.ink = []; G.fly = []; G.also = null; G.next = 0; G.dn = 0; G.cs = 0; G.hpT = 0; G.heal = 0; G.last = 0; G.act = null; G.ht = 0; G.ct = 0; G.idleT = 0; G.left = 1; G.wait = 1; G.nearT = 0;
    G.pl = { x: 0, dir: 1, p: PO.stand, m: 'stand', t: 0, wv: 0, v: 0, w: 0, kv: 0, kd: 0 }; place(0); G.fs = [foe('ronin', G.a0 + 322, -1)]; G.act = G.fs[0]; K.heat = 0.2; K.music(MUS);
  }
  function idle(dt) { G.t += dt; stepInk(dt); var pl = G.pl; if (K.state !== 'title' && K.state !== 'help') return; if (G.st === 'title') { if (pl.m !== 'grip') { pl.m = 'grip'; setA(pl, [[0.5, PO.grip]]); } stepA(pl, dt); var f = G.fs[0]; foeStep(f, dt); if (f.act === 'idle') { G.wait -= dt; if (G.wait <= 0) { beginFeint(f, K.pick(['shoulder', 'half', 'step'])); f.ev = 0; G.wait = K.rnd(1, 2.4); } } } }
  function ic(s, p, o, z) { return function (c) { c.save(); c.translate(-4, 27); c.scale(z || 0.24, z || 0.24); fig(c, p, ST[s], o || { t: 1 }); c.restore(); }; }
  G = {
    id: 'iai', name: L('居合', 'Iai'), unit: '', pitch: L('指を離せば、一太刀。\nだましに耐えて、本物の瞬間に斬れ', 'Release your finger to strike.\nIgnore the tricks. Cut at the real moment'),
    stages: [{ n: L('六つの場', 'Six Duels'), goal: L('六つの場で 15人を斬る', 'Cut down 15 foes in 6 places'), star: L('2つ 18,000点　3つ 28,000点', '2: 18,000   3: 28,000') }],
    help: [
      { s: 1, t: L('指を置くと構える。離すと、その瞬間に斬る', 'Hold to get ready. Release to cut at once'), icon: ic('me', PO.slash, { t: 1, len: 108 }, 0.2) },
      { s: 1, t: L('上の札のしるしが出たら、本物が来る', 'He really strikes only after the tell on the card'), icon: icGlint },
      { s: 1, t: L('それ以外の動きはだまし。離すと斬られる', 'Everything else is a trick. Do not release'), icon: ic('trick', FT.trick.id, { t: 1 }) },
      { s: 1, t: L('踏みこんで来た瞬間に離すと、紙一重で高得点', 'Release as he lunges for the best score'), icon: function (c) { wedge(c, 0, 0, -0.5, 30, 30, 5, '#b3261e'); } },
      { s: 1, t: L('右へすべらせ近づくと×2。だが早い', 'Slide in for x2, but he strikes sooner'), icon: function (c) { [[-22, '#b9c0cc'], [-6, '#e9e2cc'], [10, '#f2b81e']].forEach(function (q) { c.fillStyle = INK; c.fillRect(q[0] - 1, -7, 16, 14); c.fillStyle = q[1]; c.fillRect(q[0], -6, 14, 12); }); } },
      { s: 1, t: L('寸前に左へ引くと空振り。すきを斬れ', 'Slide back just in time: he misses. Then cut'), icon: ic('ronin', STUCK, { t: 1 }, 0.22) }
    ],
    guide: function () {
      return [
        { say: L('指を置いて、刀に手をかける', 'Touch and hold to grip your sword'), y: 66, enter: function () { G.tut = 1; G.pl.x = 0; G.wi = 0; spawn(); }, hand: function () { return { k: 'hold', p: [[150, 640]] }; }, done: function () { return G.hold && G.pl.t > 0.4 && G.st === 'duel'; }, ok: L('その構え！', 'Good stance!') },
        { say: L('足が沈んだら、指を離す', 'When his foot sinks, let go'), y: 66, enter: function () { G.tut = 2; G.left = 0; G.wait = 0.9; }, hand: function () { if (G.st === 'cut') return null; var f = G.fs[0]; return f && f.act === 'real' && f.t > 0.12 ? { k: 'tap', p: [[150, 640]] } : { k: 'hold', p: [[150, 640]] }; }, done: function () { return G.men >= 1 && G.cd; }, ok: L('一刀両断！', 'One clean cut!') },
        { say: L('だましでは離さない。足だけ見る', 'Hold through the tricks. Watch his foot'), y: 66, enter: function () { G.tut = 3; G.left = 2; }, hand: function () { if (G.st === 'cut') return null; var f = G.fs[G.fs.length - 1]; return f && f.act === 'real' && f.t > 0.12 ? { k: 'tap', p: [[150, 640]] } : { k: 'hold', p: [[150, 640]] }; }, done: function () { return G.men >= 2 && G.cd; }, ok: L('見切った！', 'You saw through it!') },
        { say: L('右へすべらせて近づくと、点が2倍', 'Slide right to get close for double points'), y: 66, last: 1, enter: function () { G.tut = 4; }, hand: function () { return { k: 'drag', p: [[120, 640], [230, 640]], v: 0.6 }; }, done: function () { var f = live()[0]; return f && G.st === 'duel' && G.hold && zone(f) === 2; }, ok: L('近いほど相手も早い。いざ！', 'But he strikes sooner too. Begin!') }
      ];
    },
    onGuided: function () { G.tut = 0; G.men = 0; G.cnt = [0, 0, 0, 0]; G.cutN = 0; G.early = G.late = 0; G.mikiri = 0; G.best = 9; G.score = 0; G.wi = 0; if (G.st === 'duel') newDeck(); }, onGo: function () { travel(0); G.tt = 0.5; },
    setup: function () { reset(); }, reset: reset, update: update, idle: idle, draw: draw, hud: hud, hits: function () { return G.early + G.late; }, toTitle: reset,
    onDown: function () { press(); }, onUp: function () { release(); }, onCancel: letGo,
    _: { fig: fig, PO: PO, ST: ST, P: P, FT: FT, mstyle: mstyle, place: place, spawn: spawn, live: live, zone: zone, gap: gap, lim: lim, travel: travel, beginReal: beginReal, beginFeint: beginFeint, sign: sign }
  };
  K.run(G);
})();
