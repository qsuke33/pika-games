/* 暴走列車：分かれ目を押して線路を切りかえ、敵の列車どうしを正面からぶつける。味方は旗の色の駅へ。
   線路網は1画面・重なりなし。分かれ目は「根もと1本・枝2本」のY字だけなので、枝から来た列車は必ず根もとへ抜ける。 */
(function () {
  'use strict';
  var W = 420, H = 720, S = K.S, G, STEP = 2, MID = 393;
  var KILL = 12, SEND = 6, LIFE = 3, BLOCK = 6.5, BOOM = 72, PAT = 18, HOLD = 12, STAY = 66;
  var DST = [{ c: '#2f86f2', d: '#123f8c', n: L('青', 'Blue') }, { c: '#25a84c', d: '#0d5526', n: L('緑', 'Green') }, { c: '#f4b41c', d: '#7a5200', n: L('黄', 'Yellow') }];
  function snd() { return K.state === 'play'; }

  /* ---- 線路網 ----
     分かれ目：h＝根もとから枝へ向かう向き（1＝下、-1＝上）。S＝根もと、0＝まっすぐ、1＝わき道。fix＝合流だけ（切りかえなし） */
  var ND = {
    T: [210, 152, -1], B: [210, 634, 1],
    a: [210, 283, -1], b: [210, 350, 1], c: [210, 436, -1], d: [210, 503, 1],
    e: [86, 290, 1], f: [86, 376, 1], g: [334, 410, -1], h: [334, 496, -1],
    m1: [86, 214, -1, 1], m2: [86, 572, 1, 1], m3: [334, 214, -1, 1], m4: [334, 572, 1, 1],
    // 行き止まり：[x, y, 出ていく向き(x,y), 種類, 番号]
    G1: [-14, 128, 1, 0, 'gate', 0], G2: [-14, 658, 1, 0, 'gate', 1], G3: [434, 128, -1, 0, 'gate', 2], G4: [434, 658, -1, 0, 'gate', 3],
    s0: [34, 520, 0, -1, 'st', 0], s1: [272, 180, 0, 1, 'st', 1], s2: [148, 606, 0, -1, 'st', 2], cl: [388, 268, 0, 1, 'cliff', 0]
  };
  var ED = [['a', '0', 'T', 'S'], ['T', '0', 'm1', '0', 92, 104], ['T', '1', 'm3', '0', 92, 104], ['a', 'S', 'b', 'S'], ['b', '0', 'c', '0'], ['c', 'S', 'd', 'S'], ['d', '0', 'B', 'S'], ['B', '0', 'm2', '0', 92, 104], ['B', '1', 'm4', '0', 92, 104],
    ['m1', 'S', 'e', 'S'], ['e', '0', 'f', 'S'], ['f', '0', 'm2', 'S'], ['m3', 'S', 'g', '0'], ['g', 'S', 'h', '0'], ['h', 'S', 'm4', 'S'], ['e', '1', 'c', '1', 62, 62], ['h', '1', 'b', '1', 62, 62],
    ['G1', 'S', 'm1', '1', 62, 46], ['G2', 'S', 'm2', '1', 62, 46], ['G3', 'S', 'm3', '1', 62, 46], ['G4', 'S', 'm4', '1', 62, 46], ['f', '1', 's0', 'S', 46, 52], ['a', '1', 's1', 'S', 40, 40], ['d', '1', 's2', 'S', 40, 40], ['g', '1', 'cl', 'S', 46, 52]];
  var N, EG, SW, SWC = {}; // 点・線・切りかえのある分かれ目
  function build(fx, fy) {
    N = {}; EG = []; SW = []; SWC = {}; Object.keys(ND).forEach(function (k) { var q = ND[k], n = { id: k, x: fx ? W - q[0] : q[0], y: fy ? 2 * MID - q[1] : q[1], p: {} }; if (typeof q[4] === 'string') { n.end = q[4]; n.no = q[5]; n.dx = fx ? -q[2] : q[2]; n.dy = fy ? -q[3] : q[3]; } else { n.h = fy ? -q[2] : q[2]; n.fix = q[3]; n.sw = 0; n.an = 0; if (!n.fix) SW.push(n); } N[k] = n; });
    function dir(n, p) { return n.end ? [n.dx, n.dy] : [0, p === 'S' ? -n.h : n.h]; }
    ED.forEach(function (q, i) {
      var a = N[q[0]], b = N[q[2]], da = dir(a, q[1]), db = dir(b, q[3]), dd = Math.hypot(a.x - b.x, a.y - b.y), k1 = q[4] || dd / 3, k2 = q[5] || dd / 3, P = [], j, len = 0;
      for (j = 0; j <= 160; j++) { var t = j / 160, u = 1 - t, c0 = u * u * u, c1 = 3 * u * u * t, c2 = 3 * u * t * t, c3 = t * t * t; P.push([c0 * a.x + c1 * (a.x + da[0] * k1) + c2 * (b.x + db[0] * k2) + c3 * b.x, c0 * a.y + c1 * (a.y + da[1] * k1) + c2 * (b.y + db[1] * k2) + c3 * b.y]); if (j) len += Math.hypot(P[j][0] - P[j - 1][0], P[j][1] - P[j - 1][1]); }
      var n = Math.round(len / STEP), X = new Float32Array(n + 1), Y = new Float32Array(n + 1), an = new Float32Array(n + 1), at = 0, w = 0; j = 1; for (var s = 0; s <= n; s++) { var g = s / n * len; while (j < 160 && at + Math.hypot(P[j][0] - P[j - 1][0], P[j][1] - P[j - 1][1]) < g) { at += Math.hypot(P[j][0] - P[j - 1][0], P[j][1] - P[j - 1][1]); j++; } w = Math.hypot(P[j][0] - P[j - 1][0], P[j][1] - P[j - 1][1]) || 1; var r = Math.min(1, (g - at) / w); X[s] = P[j - 1][0] + (P[j][0] - P[j - 1][0]) * r; Y[s] = P[j - 1][1] + (P[j][1] - P[j - 1][1]) * r; }
      for (s = 0; s <= n; s++) { var s0 = Math.max(0, s - 1), s1 = Math.min(n, s + 1); an[s] = Math.atan2(Y[s1] - Y[s0], X[s1] - X[s0]); }
      var e = { i: i, a: a, b: b, pa: q[1], pb: q[3], X: X, Y: Y, A: an, n: n, len: n * STEP, k: len / (n * STEP) }; a.p[q[1]] = { e: e, d: 1 }; b.p[q[3]] = { e: e, d: -1 }; EG.push(e);
    });
  }
  // 列車の道：segs＝[{e, d, s0}]、P＝今つながっている終わりまでの長さ
  function ext(p, sw) { var q = p.segs[p.segs.length - 1], n = q.d > 0 ? q.e.b : q.e.a, pt = q.d > 0 ? q.e.pb : q.e.pa; if (n.end) { p.end = n; return false; } var o = pt === 'S' ? n.p[n.fix ? 0 : sw ? sw[n.id] : n.sw] : n.p.S; p.segs.push({ e: o.e, d: o.d, s0: p.P }); p.P += o.e.len; return true; }
  var O = { x: 0, y: 0, a: 0 };
  function loc(p, d) { var i = p.segs.length - 1; while (i > 0 && p.segs[i].s0 > d) i--; var q = p.segs[i], e = q.e, s = (d - q.s0) / STEP; if (q.d < 0) s = e.n - s; s = s < 0 ? 0 : s > e.n ? e.n : s; var j = s | 0, f = s - j, k = j < e.n ? j + 1 : j; O.x = e.X[j] + (e.X[k] - e.X[j]) * f; O.y = e.Y[j] + (e.Y[k] - e.Y[j]) * f; O.a = e.A[j] + (q.d < 0 ? Math.PI : 0); return O; }

  /* ---- 列車の絵：薄い板を下から積みかさねた立体。向き32通りを使う時に作って覚える ---- */
  var SP = {}, NA = 32, LEN = { loco: 30, elo: 30, exl: 32, blo: 34, car: 24, ebox: 24, ecoal: 24, pow: 24, exc: 24, arm: 25 };
  function rr(c, x, y, w, h, r) { K.rr(c, x, y, w, h, r); }
  function slice(c, t, z, col) {
    var i, m = function (h, k) { return A.css2(h, k); };
    function box(l, w, r, f) { c.fillStyle = f; rr(c, -l / 2, -w / 2, l, w, r); c.fill(); }
    function wheels() { box(LEN[t] - 5, 10, 2, '#1b1d24'); c.fillStyle = '#3d424e'; for (i = -1; i < 2; i++) { c.fillRect(i * 8 - 2.6, -6.6, 5.2, 13.2); } }
    if (t === 'loco' || t === 'elo') {
      var en = t === 'elo', b = en ? '#2b2530' : '#2467d4', tr = en ? '#e02f22' : '#ffd24a'; if (z < 3) { wheels(); c.fillStyle = tr; if (z === 2) { c.beginPath(); c.moveTo(15, 0); c.lineTo(9, -7); c.lineTo(9, 7); c.closePath(); c.fill(); } return; } if (z < 4) { box(29, 13.5, 2.5, tr); return; }
      if (z < 11) { var q = z < 6 ? 10.6 : z < 9 ? 10.2 : 7.6, lit = z < 6 ? 0.78 : z < 9 ? 1 : 1.28; c.fillStyle = m(b, lit); rr(c, -7, -q / 2, 20.5, q, 3); c.fill(); if (z > 6) { c.fillStyle = tr; c.fillRect(1, -q / 2, en ? 2.6 : 1.8, q); c.fillRect(8, -q / 2, en ? 2.6 : 1.8, q); } if (z === 10) { c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(-5, -2.4, 17, 1.6); } if (z > 5 && z < 9) { c.fillStyle = en ? '#ff5a3a' : '#fff6c8'; c.beginPath(); c.arc(13.6, 0, 2.6, 0, 6.283); c.fill(); } }
      if (z < 14) { c.fillStyle = z > 7 && z < 11 ? (en ? '#ff9a4a' : '#d9f1ff') : m(b, z < 8 ? 0.85 : 1.05); rr(c, -14.5, -7, 9.5, 14, 1.5); c.fill(); if (z > 7 && z < 11) { c.fillStyle = m(b, 0.9); c.fillRect(-14.5, -7, 2, 14); c.fillRect(-6.8, -7, 1.8, 14); } } else if (z < 16) { c.fillStyle = en ? '#c22a1f' : '#f4f8ff'; rr(c, -16, -8, 12, 16, 2); c.fill(); if (z === 15 && !en) { c.fillStyle = '#c9d9f2'; c.fillRect(-15, 2, 10, 5); } if (z === 15 && en) { c.fillStyle = '#e8483a'; c.fillRect(-15, -7, 10, 6); } }
      if (z > 9 && z < 17) { c.fillStyle = z > 14 ? tr : '#22242c'; c.beginPath(); c.arc(8, 0, z > 14 ? 4 : 3, 0, 6.283); c.fill(); if (z === 16) { c.fillStyle = '#0c0d12'; c.beginPath(); c.arc(8, 0, 2.2, 0, 6.283); c.fill(); } } return;
    }
    if (t === 'exl') { if (z < 3) { wheels(); return; } if (z > 13) return; var sh = 30 - Math.max(0, z - 6) * 1.7; c.fillStyle = z === 5 || z === 6 ? '#ffb02a' : z < 9 ? m('#d62a3f', 0.75 + z * 0.03) : z < 12 ? '#39243a' : '#f0485a'; c.beginPath(); c.moveTo(-15, -7); c.lineTo(sh / 2 - 6, -7); c.quadraticCurveTo(sh / 2 + 1, -4, sh / 2 + 1, 0); c.quadraticCurveTo(sh / 2 + 1, 4, sh / 2 - 6, 7); c.lineTo(-15, 7); c.closePath(); c.fill(); if (z === 13) { c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(-12, -3, 14, 2); } return; }
    if (t === 'exc') { if (z < 3) { wheels(); return; } if (z > 12) return; box(23.5, z > 11 ? 11 : 13.4, 2.5, z === 5 || z === 6 ? '#ffb02a' : z > 7 && z < 10 ? '#39243a' : z > 11 ? '#f0485a' : m('#d62a3f', 0.8 + z * 0.02)); return; }
    if (t.slice(0, 3) === 'car') { var cc = DST[+t[3]].c; if (z < 3) { wheels(); return; } if (z < 13) { box(23, 13.4, 2, z > 6 && z < 10 ? '#fff3c4' : m(cc, 0.62 + z * 0.035)); if (z > 6 && z < 10) { c.fillStyle = m(cc, 0.75); for (i = 0; i < 5; i++) c.fillRect(-11.5 + i * 5.3, -6.8, 1.9, 13.6); } } else if (z < 15) { box(z > 13 ? 21 : 24, z > 13 ? 10 : 14, 3, z > 13 ? '#ffffff' : m(cc, 1.05)); if (z === 14) { c.fillStyle = cc; c.fillRect(-7, -2.6, 14, 5.2); } } return; }
    if (t === 'ebox') { if (z < 3) { wheels(); return; } if (z < 13) { box(23, 13.4, 1, m('#7d2420', 0.55 + z * 0.045)); c.fillStyle = '#24202a'; for (i = 0; i < 3; i++) c.fillRect(-11.5 + i * 10.3, -6.9, 2.4, 13.8); } else if (z < 15) { box(24, 14, 1.5, z > 13 ? '#a5352b' : '#24202a'); if (z === 14) { c.fillStyle = '#d9574a'; c.fillRect(-10, -5, 20, 2.4); c.fillStyle = '#2b2028'; c.fillRect(-10.5, -1, 21, 2); c.fillRect(-1, -6.6, 2, 13.2); } } return; }
    if (t === 'ecoal') { if (z < 3) { wheels(); return; } if (z < 10) { box(23, 13.4, 1, z > 7 ? '#d9483a' : m('#7d2420', 0.6 + z * 0.05)); } else if (z < 13) { box(20 - (z - 10) * 4, 10.2 - (z - 10) * 2.5, 3, ['#16161c', '#24252e', '#3a3c48'][z - 10]); } return; }
    if (t === 'pow') { if (z < 3) { wheels(); return; } if (z < 5) { box(23, 13.4, 1, '#5a4030'); return; } if (z < 14) for (i = -1; i < 2; i += 2) { c.fillStyle = z === 8 || z === 9 ? '#ffd23a' : z > 12 ? '#ff8a5a' : m('#ee3a22', 0.7 + z * 0.035); c.beginPath(); c.arc(i * 5.8, 0, z > 12 ? 5 : 5.8, 0, 6.283); c.fill(); if (z === 13) { c.fillStyle = '#2a1410'; c.beginPath(); c.arc(i * 5.8, 0, 2, 0, 6.283); c.fill(); } } return; }
    if (t === 'blo') { if (z < 3) { box(33, 13, 2, '#17181e'); return; } if (z > 17) return; var bl = 33 - Math.max(0, z - 5) * 0.9; c.fillStyle = z === 4 || z === 5 ? '#e02f22' : z > 9 && z < 12 ? '#ff7a2a' : z > 15 ? '#8d97a8' : m('#5c6574', 0.55 + z * 0.035); c.beginPath(); c.moveTo(-16, -8); c.lineTo(bl / 2 - 6, -8); c.lineTo(bl / 2 + 1.5, 0); c.lineTo(bl / 2 - 6, 8); c.lineTo(-16, 8); c.closePath(); c.fill(); if (z === 17) { c.fillStyle = '#e02f22'; c.beginPath(); c.moveTo(-9, -4); c.lineTo(5, 0); c.lineTo(-9, 4); c.closePath(); c.fill(); } return; }
    if (t === 'arm') { if (z < 3) { box(22, 12, 2, '#17181e'); return; } if (z < 13) { box(24.4, 15.4 - Math.max(0, z - 9) * 0.6, 1.5, z === 4 || z === 5 ? '#e02f22' : m('#5c6574', 0.55 + z * 0.045)); if (z === 12) { c.fillStyle = '#3b424f'; [[-9, -5], [9, -5], [-9, 5], [9, 5]].forEach(function (q) { c.fillRect(q[0] - 1, q[1] - 1, 2, 2); }); } } else if (z < 17) { c.fillStyle = z > 15 ? '#a9b3c3' : '#414957'; c.beginPath(); c.arc(-1, 0, 5.2, 0, 6.283); c.fill(); if (z === 15) { c.fillStyle = '#23262e'; c.fillRect(0, -1.6, 13, 3.2); } } return; }
  }
  function hgt(t) { return t === 'blo' || t === 'arm' ? 18 : 17; }
  function spr(t, i) {
    var k = t + i, s = SP[k]; if (s) return s; var a = i / NA * 6.28319, z, h = hgt(t), Q = 2, SZ = 52, raw = A.layer(SZ, SZ, function (c) { for (z = 0; z < h; z++) { c.save(); c.translate(SZ / 2, SZ / 2 + 5 - z * 0.82); c.rotate(a); slice(c, t, z); c.restore(); } }, Q);
    var m = A.canvas(raw.width, raw.height), mc = m.getContext('2d'); mc.drawImage(raw, 0, 0); mc.globalCompositeOperation = 'source-in'; mc.fillStyle = '#12141c'; mc.fillRect(0, 0, m.width, m.height); var o = A.canvas(raw.width, raw.height), oc = o.getContext('2d'); for (z = 0; z < 10; z++) oc.drawImage(m, Math.cos(z * 0.6283) * 2.6, Math.sin(z * 0.6283) * 2.6); oc.drawImage(raw, 0, 0); o.lw = o.lh = SZ; return SP[k] = o;
  }
  // 車両の絵を少しずつ先に作っておく（遊んでいる時に急に重くしない）
  var WT = ['loco', 'car0', 'car1', 'car2', 'elo', 'ebox', 'ecoal', 'pow', 'exl', 'exc', 'blo', 'arm'], wi = 0;
  function warm(n) { while (n-- > 0 && wi < WT.length * NA) { spr(WT[Math.floor(wi / NA)], wi % NA); wi++; } }
  function stamp(c, t, x, y, a, sc) { a = ((a % 6.28319) + 6.28319) % 6.28319; var i = Math.round(a / 6.28319 * NA) % NA, s = spr(t, i), r = K.angd(i / NA * 6.28319, a); sc = sc || 1; c.save(); c.translate(x, y); if (Math.abs(r) > 0.01) c.rotate(r); c.drawImage(s, -26 * sc, -26 * sc, 52 * sc, 52 * sc); c.restore(); }

  /* ---- 列車 ---- */
  var KIND = {
    ally: { v: 92, cars: 3, loco: 'loco' }, norm: { v: 41, cars: 3, loco: 'elo', car: ['ebox', 'ecoal', 'ebox'] }, fast: { v: 58, cars: 2, loco: 'exl', car: ['exc', 'exc'] },
    powd: { v: 40, cars: 3, loco: 'elo', car: ['ebox', 'pow', 'ecoal'] }, long: { v: 36, cars: 5, loco: 'elo', car: ['ecoal', 'ebox'] }, boss: { v: 33, cars: 7, loco: 'blo', car: ['arm'] }
  };
  function off(tr) { var d = 0, i; for (i = 0; i < tr.u.length; i++) { if (i) d += (LEN[tr.u[i - 1].t.slice(0, 3) === 'car' ? 'car' : tr.u[i - 1].t] + LEN[tr.u[i].t.slice(0, 3) === 'car' ? 'car' : tr.u[i].t]) / 2 + 2; tr.u[i].o = d; } }
  // gate の口から出す。dst＝味方の行き先
  function mk(kind, gate, dst) {
    var q = KIND[kind], g = N['G' + (gate + 1)], p = g.p.S, tr = { id: ++G.tid, k: kind, ally: kind === 'ally', boss: kind === 'boss', dst: dst, v0: q.v, v: q.v, u: [{ t: q.loco }], segs: [{ e: p.e, d: 1, s0: 0 }], P: p.e.len, d: -34, age: 0, sm: 0, wait: 0, gate: gate, hold: 0 }; if (tr.ally) { tr.stay = 1; tr.pat = tr.pm = PAT; }
    for (var i = 0; i < q.cars; i++) tr.u.push({ t: tr.ally ? 'car' + dst : q.car[i % q.car.length] }); if (tr.boss) tr.u.push({ t: 'blo', back: 1 }); off(tr); place(tr); return tr;
  }
  function place(tr) { tr.u.forEach(function (u) { if (u.off) return; var p = loc(tr, tr.d - u.o); u.x = p.x; u.y = p.y; u.a = p.a; u.on = tr.d - u.o > -6; }); }
  function locked(n) { return G.tr.some(function (t) { return !t.cr && t.u.some(function (u) { return u.on && Math.abs(u.x - n.x) < 17 && Math.abs(u.y - n.y) < 17 && Math.hypot(u.x - n.x, u.y - n.y) < 16; }); }); }
  function flip(n) { if (n.id === 'g' && G.cl > 0) { S.bad(); say(L('谷は片付け中。少し待って', 'The gorge is being cleared'), 1.4); return; } if (locked(n)) { n.sh = 0.3; if (snd()) S.bad(); return; } n.sw ^= 1; n.an = 1; G.taps++; G.pt = 0; if (snd()) { S.tone(520, 0.05, 'square', 0.06, 1.3); S.noise(2400, 0.05, 0.14, 0.5); S.tone(n.sw ? 780 : 660, 0.08, 'triangle', 0.08, 1, 0.05); } K.ring(n.x, n.y, '#ffe27a', 30, 4, 0.3); }

  /* ---- 先読み：今の切りかえのまま T 秒進めて、最初にぶつかる組と着く先を調べる ---- */
  function spd(t) { return t.stop || t.blk ? 0 : t.v0; }
  function hasPow(t) { return t.u.some(function (u) { return u.t === 'pow' && !u.off; }); }
  function similar(a, b) { return Math.cos(a - b) > 0.3; }
  function predict(T, sw, extra, dt) {
    dt = dt || 0.22; var a = (extra ? G.tr.concat(extra) : G.tr).filter(function (t) { return !t.cr && !t.arr; }), P = a.map(function (t) { return { t: t, segs: t.segs.slice(), P: t.P, end: null, dead: 0, hx: 0, hy: 0, ha: 0, ux: [], uy: [], ua: [], b: { x0: 99, y0: 99, x1: 0, y1: 0 } }; }), ev = [], i, j, k, n = Math.ceil(T / dt), q, r;
    for (k = 0; k < n; k++) {
      for (i = 0; i < P.length; i++) { q = P[i]; if (q.dead) continue; var sv = spd(q.t), d = q.t.d + sv * (k * dt) - sv * q.t.hold; if (q.t.hold > k * dt) d = q.t.d; while (d > q.P - 1 && !q.end) ext(q, sw); if (q.end && d > q.P - (q.end.end === 'st' ? 14 : 2)) { q.dead = 1; ev.push({ k: q.end.end, n: q.end, a: q.t, t: k * dt, d: q.P }); continue; } var x0 = 9999, y0 = 9999, x1 = -9999, y1 = -9999; for (j = 0; j < q.t.u.length; j++) { var p = loc(q, d - q.t.u[j].o); q.ux[j] = p.x; q.uy[j] = p.y; q.ua[j] = p.a; if (p.x < x0) x0 = p.x; if (p.x > x1) x1 = p.x; if (p.y < y0) y0 = p.y; if (p.y > y1) y1 = p.y; } q.b.x0 = x0; q.b.x1 = x1; q.b.y0 = y0; q.b.y1 = y1; q.d = d; for (j = 0; j < G.pile.length; j++) { r = G.pile[j]; if (r.t - k * dt > 0 && Math.hypot(r.x - q.ux[0], r.y - q.uy[0]) < 24) { q.dead = 1; if (!q.t.ally) ev.push({ k: 'pile', a: q.t, p: r, t: k * dt, x: q.ux[0], y: q.uy[0], d: d }); break; } } }
      for (i = 0; i < P.length; i++) { q = P[i]; if (q.dead) continue; for (j = 0; j < P.length; j++) { r = P[j]; if (i === j || r.dead || q.dead) continue; if (q.ux[0] < r.b.x0 - 14 || q.ux[0] > r.b.x1 + 14 || q.uy[0] < r.b.y0 - 14 || q.uy[0] > r.b.y1 + 14) continue; for (var m = 0; m < r.t.u.length; m++) if (r.d - r.t.u[m].o > 0 && Math.hypot(r.ux[m] - q.ux[0], r.uy[m] - q.uy[0]) < 15) { if (q.t.ally === r.t.ally && similar(q.ua[0], r.ua[m])) break; ev.push({ k: 'hit', a: q.t, b: r.t, t: k * dt, x: (q.ux[0] + r.ux[m]) / 2, y: (q.uy[0] + r.uy[m]) / 2, d: q.d, d2: r.d }); if (hasPow(q.t) || hasPow(r.t)) { var hx = (q.ux[0] + r.ux[m]) / 2, hy = (q.uy[0] + r.uy[m]) / 2; ev[ev.length - 1].boom = 1; P.forEach(function (o) { if (o === q || o === r || o.dead || !o.t.ally) return; for (var z = 0; z < o.t.u.length; z++) if (o.d - o.t.u[z].o > 0 && Math.hypot(o.ux[z] - hx, o.uy[z] - hy) < BOOM + 8) { ev.push({ k: 'blast', a: o.t, t: k * dt, x: o.ux[z], y: o.uy[z], d: o.d }); return; } }); } if (!q.t.boss) q.dead = 1; if (!r.t.boss) r.dead = 1; break; } } }
    }
    return ev;
  }

  /* ---- 衝突 ---- */
  function say(s, t, col) { G.msg = { s: s, t: t || 2, c: col || '#fff' }; }
  function mkPile(x, y) { var p = { x: x, y: y, t: BLOCK, n: 0, tr: 0, bad: 0, pts: 0, sh: 0, st: 0, pop: 0, ally: 0, ex: 0, id: ++G.pid }; G.pile.push(p); return p; }
  function cars(tr) { return tr.u.filter(function (u) { return !u.off; }).length; }
  // 列車1本をこわれる流れに入れる。k＝当たった車両の番号
  function wreck(tr, p, k, vv) { if (tr.cr) return; var c = { p: p, k: k, t: 0, D: tr.d - tr.u[k].o, v: vv || 190, st: 0 }; tr.cr = c; p.tr++; G.ev = G.ev.filter(function (e) { return e.a !== tr && e.b !== tr; }); tr.u.forEach(function (u, i) { u.cd = Math.abs(i - k) * 0.115 + (i === k ? 0 : 0.03); if (!u.on) u.off = 1; }); }
  function hitTrains(a, b, k) {
    if (a.boss || b.boss) return hitBoss(a.boss ? a : b, a.boss ? b : a);
    var u = b.u[k], x = (a.u[0].x + u.x) / 2, y = (a.u[0].y + u.y) / 2, bad = a.ally || b.ally, p = mkPile(x, y), head = k === 0; p.bad = bad; p.head = head; p.hz = Math.abs(Math.cos(a.u[0].a)) > 0.75; wreck(a, p, 0); wreck(b, p, k); var n = cars(a) + cars(b);
    if (bad) { accident(L('味方の列車が事故！', 'A friendly train crashed!')); p.bad = 1; K.stop(0.1); K.slow(0.4, 0.7); }
    else { G.kills += 2; G.big++; G.hitT.push(G.lastHit = G.t); if (G.demo) return; K.stop(n > 9 ? 0.16 : 0.12); K.slow(n > 9 ? 0.24 : 0.32, n > 9 ? 1.5 : 1.1); near(p); zoom(x, y, n > 11 ? 0.28 : n > 7 ? 0.21 : 0.15, n > 9 ? 0.6 : 0.42); }
    K.shake(n > 9 ? 13 : 9); K.puff(x, y - 10, 'rgba(255,170,50,.9)', 9, 190, 13, 0.34); K.puff(x, y - 10, 'rgba(255,236,150,.95)', 6, 110, 9, 0.24); K.puff(x, y, 'rgba(70,60,60,.55)', 8, 120, 13, 0.9); K.sparks(x, y - 8, '#fff2b0', 26, 420, null, 1, 0.5); K.sparks(x, y - 8, '#ff9a2a', 18, 300, null, 1, 0.6); K.ring(x, y, '#fff', 62, 9, 0.34); K.ring(x, y, '#ffb02a', 96, 5, 0.5); if (snd()) { S.boom(1.1); S.clang(); S.tone(90, 0.7, 'sawtooth', 0.16, 0.5); S.noise(3800, 0.5, 0.2, 0.25, 'bandpass', 3, 0.05); }
  }
  function near(p) { G.tr.forEach(function (t) { if (!t.ally || t.cr || t.arr || t.stop || t.nm === p.id) return; if (t.u.some(function (u) { return u.on && Math.hypot(u.x - p.x, u.y - p.y) < 135; })) { t.nm = p.id; G.nears++; addPts(200); t.pop = { s: L('間一髪！ +200', 'Close call! +200'), t: 1.3, sx: t.u[0].x < p.x ? -1 : 1 }; if (snd()) S.gem(); } }); }
  function hitBoss(b, o) { // 装甲列車：相手はこわれ、こちらは後ろから何両か失う
    var p = mkPile(o.u[0].x, o.u[0].y), n = 2 + (hasPow(o) ? 1 : 0) + (o.u.length > 5 ? 1 : 0); wreck(o, p, 0); p.t = 2.2; p.bs = 1; if (o.ally) { accident(L('味方がはねられた！', 'A friendly was rammed!')); p.bad = 1; n = 0; } else { G.kills++; G.big++; G.hitT.push(G.lastHit = G.t); }
    b.hold = 0.9; K.stop(0.14); K.slow(0.3, 1); K.shake(12); K.sparks(p.x, p.y - 8, '#fff2b0', 26, 420, null, 1, 0.5); K.ring(p.x, p.y, '#ffb02a', 90, 8, 0.4); if (snd()) { S.boom(1.2); S.clang(); } loseCars(b, n, p);
  }
  function loseCars(b, n, p) { var a = b.u.filter(function (u) { return u.t === 'arm' && !u.off; }); a.reverse().slice(0, n).forEach(function (u, i) { G.job.push({ t: 0.18 + i * 0.16, f: function () { if (!u.on) { u.off = 1; } else derail(b, u, p, i, 120); b.u.splice(b.u.indexOf(u), 1); u.off = 0; addPts(400); reoff(b); G.bossHit = 1; if (!b.u.some(function (q) { return q.t === 'arm'; }) && !b.dying) bossDie(b, p); } }); }); if (n && a.length) say(L('装甲列車に命中！ 残り', 'Hit! Cars left: ') + Math.max(0, a.length - n) + L('両', ''), 2, '#ffe27a'); }
  function reoff(tr) { // 抜けた車両のすき間はゆっくりつまる
    var old = tr.u.map(function (u) { return u.o; }), d0 = old[0]; off(tr); tr.u.forEach(function (u, i) { u.oo = old[i] - d0; u.t0 = u.o; }); tr.close = 1; tr.u.forEach(function (u) { u.o = u.oo; }); }
  function bossDie(b, p) {
    b.dying = 1; b.hold = 99; G.won = 3.4; K.slow(0.22, 2.4); say(L('装甲列車、撃破！！', 'Armoured train destroyed!!'), 3.4, '#ffe27a'); G.kills++; b.u.slice().forEach(function (u, i) { G.job.push({ t: 0.25 + i * 0.22, f: function () { var q = mkPile(u.x, u.y); q.bs = 1; q.t = 9; b.gone = 1; if (u.on) { derail(b, u, q, i, 60); blast(u.x, u.y, 120, q, 1); } } }); }); addPts(5000); if (snd()) S.win();
  }
  function accident(s) { if (G.demo || K.gd) return; G.life--; G.acc++; say(s, 2.4, '#ff9a8a'); K.flash('#ff2a1a', 0.22); if (snd()) S.hurt(); G.lifeT = 1; if (G.life <= 0 && !G.over) { G.over = 2.4; } }
  function addPts(n) { if (G.demo) return; G.score += n; G.scT = 1; }
  // 車両1つが線路から飛び出す
  function derail(tr, u, p, st, v) {
    if (u.off) return; u.off = 1; var loco = u.t === 'elo' || u.t === 'loco' || u.t === 'exl' || u.t === 'blo', sd = (p.st++ % 2 ? 1 : -1), a = u.a, f = loco ? K.rnd(-30, 10) : K.rnd(0, 40), g = loco ? K.rnd(14, 38) : K.rnd(22, 84); v = v || 150;
    G.body.push({ t: u.t, x: u.x, y: u.y, z: 2, vx: Math.cos(a) * f - Math.sin(a) * g * sd, vy: Math.sin(a) * f + Math.cos(a) * g * sd, vz: loco ? K.rnd(265, 330) : K.rnd(130, 225) + Math.min(80, p.n * 7), a: a, va: sd * (loco ? K.rnd(2.2, 4) : K.rnd(2.5, 6)), rz: Math.min(22, Math.max(0, (p.n - 1) * 2.2)) * (Math.random() < 0.6 ? 1 : 0.2), l: BLOCK + 0.4, b: 0, fire: loco || Math.random() < 0.3, p: p, sm: 0, col: tr.ally ? DST[tr.dst].c : '#c93529' });
    p.n++; p.t = Math.max(p.t, p.bs ? 0 : BLOCK); p.sh = 1; if (!p.bad && !p.bs) { var pts = 10 * p.n * p.n * (p.tr > 2 ? 1.5 : 1) - p.pts; if (pts > 0) { p.pts += pts; addPts(pts); } p.pop = 1; }
    K.shake(Math.min(13, 5 + p.n * 0.6)); K.sparks(u.x, u.y - 8, '#ffd23a', 7, 260, null, 1, 0.4); K.puff(u.x, u.y - 4, 'rgba(120,105,85,.8)', 3, 70, 9, 0.7); K.chunks(u.x, u.y - 6, [tr.ally ? DST[tr.dst].c : '#7d2420', '#3a3c48', '#8a8f9c', '#c98a3a'], 4, 170, 6); if (snd()) { var n = p.n; S.hit(1.5); S.tone(130 + n * 7, 0.16, 'triangle', 0.2, 0.4); S.noise(1500 + n * 120, 0.16, 0.26, 0.3); if (!p.bad) S.tone(392 * Math.pow(1.0595, Math.min(18, n)), 0.09, 'square', 0.035, 1.02, 0.03); }
    if (u.t === 'pow') G.job.push({ t: 0.2, f: function () { var q = G.body.filter(function (b) { return b.t === 'pow' && b.p === p; })[0]; if (q) { q.l = 0; blast(q.x, q.y - q.z, BOOM, p); } } });
  }
  // 誘爆：範囲の列車を巻きこむ
  function blast(x, y, R, p, soft) {
    if (snd()) { S.boom(1.7); S.noise(300, 0.9, 0.4, 0.3, 'lowpass'); } K.shake(16); K.flash('#ffd9a0', 0.12); K.ring(x, y, '#fff4c0', R, 12, 0.4); K.ring(x, y, '#ff7a2a', R * 1.15, 7, 0.6); K.sparks(x, y, '#ffe27a', 26, 520, null, 1, 0.6); K.puff(x, y, 'rgba(255,150,50,.9)', 12, 230, 17, 0.5); K.puff(x, y, 'rgba(60,52,56,.8)', 12, 150, 19, 1.1); K.chunks(x, y, ['#ee3a22', '#5a4030', '#ffd23a'], 9, 260, 6); G.scar.push({ x: x, y: y, r: R * 0.42, l: 9 }); if (soft) return;
    G.tr.slice().forEach(function (t) { if (t.cr || t.arr) return; var k = -1, bd = R; t.u.forEach(function (u, i) { var d = Math.hypot(u.x - x, u.y - y); if (u.on && d < bd) { bd = d; k = i; } }); if (k < 0) return; if (t.boss) { if (p.bs) return; loseCars(t, 2, p); t.hold = Math.max(t.hold, 0.7); return; } var q = p; if (t.ally) { q = mkPile(t.u[k].x, t.u[k].y); q.bad = 1; accident(L('爆発が味方をまきこんだ！', 'The blast caught a friendly!')); } else { G.kills++; G.chain++; p.t = BLOCK; K.slow(0.3, 0.8); say(L('誘爆！ まきこんだ！', 'Chain blast!'), 2, '#ffe27a'); } wreck(t, q, k); });
    G.pile.forEach(function (q) { if (q !== p && !q.bad && Math.hypot(q.x - x, q.y - y) < R) q.t += 1; });
  }

  /* ---- 進める ---- */
  function stepTrain(t, dt) {
    var i, u; if (t.cr) { // こわれる流れ：後ろの車両が次々に突っこむ
      var c = t.cr, live = 0; c.t += dt; t.u.forEach(function (u, i) { if (u.off) return; if (c.t >= u.cd) { derail(t, u, c.p, i, c.v); return; } live++; if (i > c.k) { var d = Math.min(c.D - 7, t.d - u.o + c.v * dt); u.o = t.d - d; } else u.o -= t.v * dt * 0.8; var pp = t.d - u.o; while (pp > t.P - 1 && ext(t)) {} var p = loc(t, pp); u.x = p.x; u.y = p.y; u.a = p.a; u.on = pp > -6; }); if (!live) t.gone = 1; return;
    }
    if (t.arr) { // 駅に着いた：後ろの車両から金貨に変わる
      t.at -= dt; if (t.at <= 0) { u = t.u.pop(); t.at = 0.17; if (!u) { t.gone = 1; return; } K.puff(u.x, u.y - 6, 'rgba(255,255,255,.85)', 4, 60, 9, 0.5); if (t.ok) { K.sparks(u.x, u.y - 10, '#ffd23a', 9, 220, -1.57, 2.4, 0.5); if (snd()) S.coin(4 - t.u.length + 3); addPts(100); } if (!t.u.length) { t.gone = 1; if (t.ok) { G.sent++; if (G.sent % 3 === 0 && G.life < LIFE && G.life > 0 && !K.gd) { G.life++; G.lifeT = 1; say(L('3本とどけて、信号が1つ直った！', '3 delivered. One signal repaired!'), 2.4, '#a8ffb8'); } K.num(t.arr.x, t.arr.y - 34, L('到着！ +400', 'Arrived! +400'), '#fff3b0', 18, 1.1); K.ring(t.arr.x, t.arr.y, DST[t.dst].c, 60, 6, 0.5); if (snd()) S.gem(); } } } return;
    }
    if (t.hold > 0) { t.hold -= dt; if (t.boss && t.close) closeUp(t, dt); return; }
    // 同じ組の列車が前にいたら速さを合わせる
    var want = t.stop ? 0 : t.v0, h = t.u[0]; if (t.ally) { if ((t.lk = (t.lk || 0) - dt) <= 0) { t.lk = 0.1; t.blk = 0; if (G.pile.length) { var pk = { segs: t.segs.slice(), P: t.P, end: t.end }; for (i = 26; i < 84 && !t.blk; i += 14) { while (t.d + i > pk.P && !pk.end) ext(pk); if (t.d + i > pk.P) break; var pp = loc(pk, t.d + i), px = pp.x, py = pp.y; if (G.pile.some(function (q) { return q.t > 0.15 && Math.hypot(q.x - px, q.y - py) < 25; })) t.blk = 1; } } } if (t.blk) want = 0; } G.tr.forEach(function (o) { if (o === t || o.cr || o.ally !== t.ally || o.boss || t.boss) return; for (var j = 0; j < o.u.length; j++) { var q = o.u[j]; if (!q.on) continue; var dx = q.x - h.x, dy = q.y - h.y, d = Math.hypot(dx, dy); if (d < 52 && similar(q.a, h.a) && dx * Math.cos(h.a) + dy * Math.sin(h.a) > 0 && Math.abs(-dx * Math.sin(h.a) + dy * Math.cos(h.a)) < 20) { if (o.age >= t.age || d > 24) want = Math.min(want, d < 30 ? 6 : o.arr ? 8 : o.v * 0.9); } } }); t.v += (want - t.v) * Math.min(1, dt * (t.stop || t.blk ? 12 : 5));
    t.age += dt; if (t.stay && !t.stop && t.d > STAY - 16) { t.stop = true; t.wt = 1; } if (t.stop && !K.gd && !t.blk) { t.pat -= dt; if (t.pat <= 0) { brake(t); say(L('待ちきれずに出発した！', 'It left without waiting!'), 1.6, '#ffd0a0'); } } if (t.boss && t.close) closeUp(t, dt); t.d += t.v * dt; while (t.d > t.P - 1 && !t.end) { if (!ext(t)) break; } var last = t.d - t.u[t.u.length - 1].o; while (t.segs.length > 2 && t.segs[1].s0 < last - 60) t.segs.shift(); place(t);
    if (t.end) atEnd(t); if (!t.ally && !t.boss && !K.gd) { t.gr = (t.gr || 0) + dt; if (t.gr > 14 && t.u.length < 7 && t.u[t.u.length - 1].on) { t.gr = 0; var ty = KIND[t.k].car; t.u.push({ t: ty[(t.u.length - 1) % ty.length] }); off(t); t.v0 += 3; place(t); u = t.u[t.u.length - 1]; u.new = 1; K.puff(u.x, u.y, 'rgba(70,50,60,.7)', 5, 60, 8, 0.6); t.pop = { s: L('1両ふえた', '+1 car'), t: 1.1, c: '#ffb0a0' }; } }
    t.sm -= dt; if (h.on && t.sm <= 0 && t.v > 8) { t.sm = t.ally ? 0.3 : 0.24; var cx = h.x + Math.cos(h.a) * 8, cy = h.y - 13 + Math.sin(h.a) * 8; K.puff(cx, cy, t.ally ? 'rgba(255,255,255,.75)' : 'rgba(46,40,48,.62)', 1, 16, t.boss ? 8 : 5.5, 0.9); }
  }
  function closeUp(t, dt) { var m = 0; t.u.forEach(function (u) { if (u.o > u.t0) { u.o = Math.max(u.t0, u.o - 46 * dt); m = 1; } }); if (!m) t.close = 0; place(t); }
  function rev(t) { // 装甲列車は両方の先頭に機関車がいる：行き止まりで引き返す
    var P = t.P, a = t.segs.slice().reverse().map(function (q) { return { e: q.e, d: -q.d, s0: P - q.s0 - q.e.len }; }), tail = t.d - t.u[t.u.length - 1].o, o0 = t.u[t.u.length - 1].o, base = t.segs[0].s0; t.segs = a; t.P = P - base; t.d = P - tail; t.u.reverse(); t.u.forEach(function (u) { u.o = o0 - u.o; if (u.t === 'blo') u.back = 0; }); t.u[t.u.length - 1].back = 1; t.end = null; t.close = 0; off(t); place(t);
  }
  function atEnd(t) {
    var n = t.end; if (n.end === 'gate') { t.gone = 1; return; }
    if (n.end === 'st') {
      if (t.d < t.P - 14) return; if (t.ally) { t.arr = n; t.ok = n.no === t.dst; t.at = 0.3; G.hop[n.no] = 1; if (!t.ok) say(L('行き先ちがい！ 旗の色の駅へ', 'Wrong station! Match the flag'), 2, '#ffd0a0'); else if (snd()) { S.tone(660, 0.3, 'triangle', 0.09); S.tone(880, 0.3, 'triangle', 0.07, 0, 0.02); } return; }
      accident(L('敵が駅に突っこんだ！', 'The enemy rammed a station!')); if (t.boss) { K.shake(12); if (snd()) S.boom(1.2); K.puff(n.x, n.y, 'rgba(80,70,70,.8)', 10, 120, 14, 0.8); t.d = t.P - 1; rev(t); t.hold = 1; return; } var p = mkPile(n.x + n.dx * 10, n.y + n.dy * 10); p.bad = 1; p.t = BLOCK; wreck(t, p, 0); K.stop(0.08); if (snd()) S.boom(1.3); return;
    }
    if (n.end === 'cliff') { if (t.boss) { t.d = t.P - 1; rev(t); t.hold = 0.8; say(L('装甲列車は引き返した！', 'The armoured train turned back!'), 1.8); return; } t.fall = t.fall || 0; t.u.forEach(function (u, i) { if (!u.off && t.d - u.o > t.P - 3) { u.off = 1; var v = 58; G.body.push({ t: u.t, x: u.x, y: u.y, z: 0, vx: Math.cos(u.a) * v, vy: Math.sin(u.a) * v, vz: 40, a: u.a, va: K.rnd(-2.5, 2.5), l: 1.1, fall: 1, p: null, sm: 0 }); if (snd()) { S.tone(420, 0.5, 'triangle', 0.09, 0.3); S.noise(500, 0.35, 0.24, 0.4, 'lowpass', 0.8, 0.55); } if (!t.fell) { t.fell = 1; t.v = t.v0 = 120; G.cl = 16; if (t.ally) accident(L('味方が谷へ落ちた！', 'A friendly fell into the gorge!')); else { G.kills++; G.falls++; addPts(150); K.num(n.x - 10, n.y - 20, L('谷底へ +150', 'Off the edge +150'), '#ffe27a', 16, 1.1); } } } }); if (t.u.every(function (u) { return u.off; })) { t.gone = 1; N.g.sw = 0; N.g.an = 1; } }
  }
  function collide() {
    var a = G.tr, i, j, k, q, r, h, u; for (i = 0; i < a.length; i++) { q = a[i]; if (q.cr || q.arr || q.fell || q.dying) continue; h = q.u[0]; if (!h.on) continue;
      for (j = 0; j < G.pile.length; j++) { r = G.pile[j]; if (r.t <= 0 || Math.hypot(r.x - h.x, r.y - h.y) > 23) continue; if (q.boss) { if (r.n && !r.bs) { r.t = 0; G.body.forEach(function (b) { if (b.p === r && b.l > 0.5) { b.l = 0.5; b.vz = 170; b.z = Math.max(b.z, 3); b.vx = K.rnd(-120, 120); b.vy = K.rnd(-120, 120); } }); K.shake(9); if (snd()) S.boom(0.9); q.hold = 0.5; loseCars(q, 1, r); } continue; } if (r.bs && r.t < 1.2) continue; wreck(q, r, 0); if (q.ally) { r.bad = 1; accident(L('味方が残がいに突っこんだ！', 'A friendly hit the wreck!')); } else { G.kills++; G.chain++; K.stop(0.1); K.slow(0.32, 0.9); say(L('さらに突っこんだ！ 1.5倍', 'Pile-up! x1.5'), 2, '#ffe27a'); r.t = BLOCK; } K.shake(10); if (snd()) S.boom(1); break; }
      if (q.cr) continue; for (j = 0; j < a.length; j++) { r = a[j]; if (r === q || r.cr || r.dying || r.fell) continue; if (r.arr && r.ally && q.ally) continue; for (k = 0; k < r.u.length; k++) { u = r.u[k]; if (!u.on || u.off) continue; if (Math.abs(u.x - h.x) < 15 && Math.abs(u.y - h.y) < 15 && Math.hypot(u.x - h.x, u.y - h.y) < 14.5) { if (q.ally === r.ally && similar(h.a, u.a) && !q.boss && !r.boss) break; if ((q.boss || r.boss) && (q.hold > 0 && q.boss || r.hold > 0 && r.boss) && similar(h.a, u.a)) break; if (q.boss && r.boss) break; hitTrains(q, r, k); break; } } if (q.cr) break; } }
  }
  function stepBodies(dt) {
    var i, b; for (i = G.body.length - 1; i >= 0; i--) { b = G.body[i]; b.l -= dt; if (b.l <= 0) { if (!b.fall) K.puff(b.x, b.y - 4, 'rgba(150,140,125,.7)', 4, 50, 9, 0.6); G.body.splice(i, 1); continue; } b.x += b.vx * dt; b.y += b.vy * dt; if (b.fall) { b.vz -= 420 * dt; b.z += b.vz * dt; b.a += b.va * dt; if (b.l < 0.25 && !b.spl) { b.spl = 1; K.puff(b.x, b.y - b.z * 0.4, 'rgba(210,235,245,.8)', 5, 60, 8, 0.6); } continue; }
      if (b.b < 3) { b.vz -= 640 * dt; b.z += b.vz * dt; b.a += b.va * dt; if (b.z < b.rz && b.vz < 0) { b.z = b.rz; b.b++; if (b.vz < -70 && b.b < 3) { b.vz *= -0.3; b.va *= 0.4; b.vx *= 0.5; b.vy *= 0.5; K.puff(b.x, b.y, 'rgba(170,150,115,.8)', 4, 90, 8, 0.6); K.shake(4); if (snd() && Math.random() < 0.8) S.noise(500, 0.12, 0.2, 0.4); } else { b.b = 3; b.vz = b.vx = b.vy = b.va = 0; b.z = b.rz; } } }
      else { b.sm -= dt; if (b.sm <= 0 && b.l > 1) { b.sm = b.fire ? 0.16 : 0.5; if (b.fire && b.l > 2) K.puff(b.x + K.rnd(-6, 6), b.y - b.z - 10, Math.random() < 0.5 ? 'rgba(255,150,40,.9)' : 'rgba(255,205,80,.9)', 1, 26, 4.5, 0.4); if (Math.random() < 0.5) K.puff(b.x, b.y - b.z - 14, 'rgba(70,64,68,.5)', 1, 24, 8, 1.1); } } }
  }
  function free(g) { return !G.gq.some(function (q) { return q.tr.gate === g; }) && !G.tr.some(function (o) { return !o.cr && o.gate === g && !o.u[o.u.length - 1].on; }); }
  // 敵を出す計画の採点。3＝あと1手で敵どうしがぶつかる・味方は1手で守れる、1＝味方は守れる、0＝だめ
  function rate(ts, lead) {
    var ex = G.gq.map(function (q) { q.tr.hold = q.t; return q.tr; }).concat(ts), sw = {}, i, ok = 0, good = 0, auto = 0, al = G.tr.filter(function (o) { return o.ally && !o.cr && !o.arr && !o.wt; }); ts.forEach(function (t) { t.hold = lead; }); SW.forEach(function (n) { sw[n.id] = n.sw; });
    function look(ev) { var b = 0, h = 0; ev.forEach(function (e) { if (e.k === 'blast') b = 1; else if (e.k === 'hit') { if (e.a.ally || e.b.ally) b = 1; else if (ts.indexOf(e.a) >= 0 || ts.indexOf(e.b) >= 0) h = 1; } }); if (!b) ok = 1; return b ? 0 : h; }
    auto = look(predict(lead + 9, null, ex, 0.3)); for (i = 0; i < SW.length && !(ok && (good || auto)); i++) { if (SW[i].lk) continue; sw[SW[i].id] ^= 1; if (look(predict(lead + 7.5, sw, ex, 0.3))) good = 1; sw[SW[i].id] ^= 1; }
    for (i = 0; i < al.length && !ok; i++) { al[i].stop = !al[i].stop; look(predict(lead + 9, null, ex, 0.3)); al[i].stop = !al[i].stop; } ex.forEach(function (q) { q.hold = 0; }); return !ok ? 0 : auto ? 1 : good ? 3 : 1.5;
  }
  // 計画を1コマに1つずつ調べ（重くしない）、よいものが見つかったら出す
  function plan(n, kinds) {
    var g = K.shuffle([0, 1, 2, 3].filter(free)), L = [], i, j; if (g.length < n) n = 1; for (i = 0; i < g.length; i++) { if (n < 2) L.push([g[i]]); else for (j = 0; j < i; j++) L.push([g[i], g[j]]); } G.plan = { L: K.shuffle(L), i: 0, best: 0, k: [K.pick(kinds), K.pick(kinds)], again: 0 };
  }
  function stepPlan() {
    var p = G.plan, lead = 2.2; if (!p) return; var c = p.L[p.i++], ts; if (c) { ts = c.map(function (g, i) { return mk(p.k[i], g, 0); }); var v = c.every(free) ? rate(ts, lead) : 0; if (v > p.best) { p.best = v; p.ts = ts; } } if (p.best < 3 && p.i < p.L.length) return;
    G.plan = null; if (p.best < 1 || p.best < 3 && G.rej < (p.L[0] && p.L[0].length < 2 ? 5 : 3)) { G.rej++; G.nE = 0.5; return; } G.rej = 0; p.ts.forEach(function (t, i) { queue(t, lead + (i ? 0.01 : 0)); }); G.nE = G.boss ? K.rnd(3, 4.5) : G.t < 45 ? K.rnd(3.5, 5) : K.rnd(2, 3.5);
    p.k.forEach(function (kd, i) { if (!p.ts[i] || G.seen[kd]) return; G.seen[kd] = 1; var tx = { powd: L('火薬の貨車だ。爆発でまわりもまきこむ', 'Powder car! The blast hits everything near'), long: L('長い列車だ。長いほど高得点', 'A long train. Longer = more points'), fast: L('赤い特急だ。とても速い！', 'A red express. Very fast!') }[kd]; if (tx) say(tx, 3); });
  }
  function queue(tr, lead) { G.gq.push({ tr: tr, t: lead }); if (snd()) { if (tr.ally) { S.tone(740, 0.22, 'triangle', 0.06); S.tone(932, 0.3, 'triangle', 0.06, 0, 0.05); } else { S.tone(196, 0.5, 'sawtooth', 0.045); S.tone(233, 0.5, 'sawtooth', 0.04); } } }
  function director(dt) {
    var T = G.t, en = 0, al = 0; G.tr.forEach(function (t) { if (t.cr || t.arr) return; if (t.ally) al++; else if (!t.boss) en++; }); G.gq.forEach(function (q) { if (q.tr.ally) al++; else en++; });
    var boss = G.boss, mxE = (boss || T < 60 ? 2 : 3) + (T > 60 && T < 110 && !boss ? 0 : T > 12 && G.noG > 4 ? 1 : 0), mxA = boss || T < 80 ? 1 : 2; G.nA -= dt; G.nE -= dt; G.noG = G.ev.some(function (e) { return e.k === 'hit' && !e.a.ally && !e.b.ally; }) ? 0 : G.noG + dt; if (G.noG > 4 && G.nE > 0.5) G.nE = 0.5; if (en < 2 && T > 6 && G.nE > 0.7) G.nE = 0.7;
    if (G.nA <= 0 && al < mxA) { var gt = K.shuffle([0, 3]).filter(free)[0]; if (gt !== undefined && !(G.plan && G.plan.ts)) { queue(mk('ally', gt, G.dq.shift()), 2); if (!G.dq.length) G.dq = K.shuffle([0, 1, 2]); G.nA = boss ? 12 : K.rnd(2.5, 4); } else G.nA = 0.7; }
    if (G.plan) stepPlan(); else if (G.nE <= 0 && en < mxE) plan(mxE - en, boss ? ['powd', 'norm', 'powd', 'long'] : T < 20 ? ['norm'] : T < 60 ? ['norm', 'norm', 'powd', 'long'] : ['norm', 'powd', 'fast', 'long', 'powd', 'fast']);
    if (!boss && G.kills >= KILL && G.sent >= SEND) { G.boss = 1; G.bq = 2.6; G.nE = 6; G.nA = 14; say(L('最後だ！ 装甲列車が来る！', 'Final wave! The armoured train!'), 3.6, '#ffb0a0'); if (snd()) { [196, 185, 174, 165].forEach(function (f, i) { S.tone(f, 0.5, 'sawtooth', 0.08, 0.95, i * 0.4); }); } }
    if (G.bq > 0) { G.bq -= dt; if (G.bq <= 0) { var bt = mk('boss', K.pick([0, 1, 2, 3]), 0), c = 0; while (!(free(bt.gate) && rate([bt], 4)) && c++ < 8) bt = mk('boss', c % 4, 0); G.bt = bt; queue(bt, 4); } }
  }
  function step(dt) {
    var i, q; for (i = G.gq.length - 1; i >= 0; i--) { q = G.gq[i]; q.t -= dt; if (q.t <= 0) { G.gq.splice(i, 1); G.tr.push(q.tr); if (snd()) { if (q.tr.ally) { S.tone(620, 0.4, 'triangle', 0.08); S.tone(780, 0.4, 'triangle', 0.08); } else { S.tone(150, 0.4, 'sawtooth', 0.05); } } } }
    for (i = 0; i < G.tr.length; i++) stepTrain(G.tr[i], dt); collide(); for (i = G.tr.length - 1; i >= 0; i--) if (G.tr[i].gone) G.tr.splice(i, 1); for (i = G.job.length - 1; i >= 0; i--) { q = G.job[i]; q.t -= dt; if (q.t <= 0) { G.job.splice(i, 1); q.f(); } }
    stepBodies(dt); for (i = G.pile.length - 1; i >= 0; i--) { q = G.pile[i]; q.t -= dt; q.sh = Math.max(0, q.sh - dt * 6); q.pop = Math.max(0, q.pop - dt * 5); q.age = (q.age || 0) + dt; if (q.n) G.best = Math.max(G.best, q.bad ? 0 : q.n); if (q.t <= 0) G.pile.splice(i, 1); } for (i = G.scar.length - 1; i >= 0; i--) { G.scar[i].l -= dt; if (G.scar[i].l <= 0) G.scar.splice(i, 1); }
    G.cl = Math.max(0, G.cl - dt); G.tr.forEach(function (t) { if (t.pop) { t.pop.t -= dt; if (t.pop.t <= 0) t.pop = null; } }); SW.forEach(function (n) { n.an = Math.max(0, n.an - dt * 5); n.sh = Math.max(0, (n.sh || 0) - dt); n.lk = locked(n); });
    G.pt -= dt; if (G.pt <= 0) { G.pt = 0.16; G.ev = predict(9, null, G.gq.map(function (q) { q.tr.hold = q.t; return q.tr; }), 0.13); G.gq.forEach(function (q) { q.tr.hold = 0; }); var gs = G.tr.filter(function (t) { return t.ally && t.stop && !t.cr && !t.arr; }); G.tr.forEach(function (t) { t.gh = null; }); if (gs.length) { gs.forEach(function (t) { t.stop = false; t.v1 = t.v; t.v = t.v0; }); var gv = predict(9, null, null, 0.13); gs.forEach(function (t) { t.stop = true; t.v = t.v1; t.gh = gv.filter(function (e) { return (e.a === t || e.b === t) && (e.k !== 'st' || e.n.no === t.dst); }); }); } }
  }
  function zoom(x, y, k, t) { G.zx = x; G.zy = K.clamp(y, 60, H); G.zm = k; G.zt = t; }
  function update(dt) {
    warm(1);
    if (G.zt > 0) { G.zt -= dt; G.zk += (G.zm - G.zk) * Math.min(1, dt * 22); } else G.zk *= Math.pow(0.004, dt);
    G.demo = 0; if (!K.gd) { G.t += dt; } if ((G.ch = (G.ch || 0) - dt) <= 0 && G.tr.length && snd()) { G.ch = 0.34; S.noise(520, 0.07, 0.022 + 0.008 * Math.min(4, G.tr.length), 0.6); } if (G.msg) { G.msg.t -= dt; if (G.msg.t <= 0) G.msg = null; } G.scT = Math.max(0, G.scT - dt * 4); G.lifeT = Math.max(0, G.lifeT - dt); for (var i = 0; i < 3; i++) G.hop[i] = Math.max(0, G.hop[i] - dt * 1.5); G.shown += (G.score - G.shown) * Math.min(1, dt * 9);
    K.heat += ((G.boss ? 1 : Math.min(0.85, 0.2 + G.t / 170)) - K.heat) * Math.min(1, dt); step(dt); if (K.gd) { guideStep(); return; }
    if (G.over > 0) { G.over -= dt; if (G.over <= 0) finish(false); return; } if (G.won > 0) { G.won -= dt; if (G.won <= 0) finish(true); return; } director(dt);
  }
  function finish(w) {
    var s = Math.round(G.score / 10) * 10, st = s >= G.star3 ? 3 : s >= G.star2 ? 2 : 1, left = Math.max(0, KILL - G.kills), ls = Math.max(0, SEND - G.sent);
    K.end({ win: w, stars: st, title: w ? L('線路を守りぬいた！', 'The line is safe!') : L('線路は大混乱…', 'The line is in chaos…'), sub: w ? (st < 3 ? L('★' + (st + 1) + 'まで あと ', 'To star ' + (st + 1) + ': ') + ((st < 2 ? G.star2 : G.star3) - s).toLocaleString() + L('点', '') : L('最高の指令員だ！', 'A master dispatcher!')) : G.boss ? L('装甲列車まで、あと一歩！', 'So close to beating the armoured train!') : L('あと 敵' + left + '本・味方' + ls + '本だった', left + ' enemies and ' + ls + ' friendlies to go'), score: s,
      lines: [[L('つぶした敵', 'Enemies wrecked'), G.kills + L('本', '')], [L('とどけた味方', 'Friendlies delivered'), G.sent + L('本', '')], [L('いちばん大きな衝突', 'Biggest pile-up'), G.best + L('両', ' cars')], [L('間一髪', 'Close calls'), G.nears + L('回', '')]],
      tip: G.acc && !w ? L('赤い「！」が出たら、その手前の矢印を押して、どちらかを別の線路へ。', 'When a red "!" shows, tap an arrow before it to send one train another way.') : L('車両が多いほど点は何倍にも。長くなるまで待って、まとめてぶつけよう。', 'More cars means far more points. Let them grow, then smash them together.') });
  }

  /* ---- 手本 ---- */
  function clear() { G.tr = []; G.gq = []; G.body = []; G.pile = []; G.job = []; G.scar = []; G.ev = []; G.pt = 0; G.cl = 0; }
  function set(o) { SW.forEach(function (n) { n.sw = o[n.id] || 0; }); }
  function put(kind, gate, d, dst, sw) { var t = mk(kind, gate, dst || 0), s = {}; SW.forEach(function (n) { s[n.id] = sw && sw[n.id] !== undefined ? sw[n.id] : n.sw; }); while (d > t.P - 1) ext(t, s); t.d = d; place(t); G.tr.push(t); return t; }
  var GS = 0;
  function guideStep() { var g = G.gg; if (!g) return; G.tr.forEach(function (t) { if (t.gs === undefined || t.cr || t.arr) return; if (!g.go && t.d >= t.gs) t.hold = 0.1; else if (g.go) { t.hold = 0; t.v0 = t.gv || 90; } }); }
  function guide() {
    build(0, 0); G.fx = G.fy = 0; mkBg();
    return [
      { say: L('矢印を押して、敵を同じ線路へ', 'Tap the arrow to steer the foe'), y: 666, ok: L('正面衝突！ これがねらい', 'Head-on crash! That\'s it'), enter: function () { clear(); set({}); G.gg = { go: 0, n: 'e' }; var a = put('norm', 0, 60), b = put('norm', 3, 700, 0, { h: 1, B: 0 }); G.tr = [a]; b = put('norm', 1, 95); G.tr = [a]; a.gs = 128; b = crossTrain(); b.gs = b.d + 46; a.gv = 96; b.gv = 62; }, hand: function () { return G.gg.go ? null : { k: 'tap', p: [[N.e.x, N.e.y]] }; }, mark: function () { return G.gg.go ? null : [N.e.x, N.e.y]; }, done: function () { if (N.e.sw && !G.gg.go) G.gg.go = 1; if (G.gg.go) N.e.sw = 1; return G.pile.length && G.pile[0].n > 7 && G.pile[0].age > 1.5; } },
      { say: L('矢印を押して、青い駅へつなぐ', 'Link the track to the blue station'), y: 666, ok: L('青い帯が、青い駅につながった', 'The blue band reaches the station'), enter: function () { clear(); set({}); G.gg = { n: 'f', wait: 1 }; G.ga = put('ally', 0, 40, 0); }, hand: function () { return { k: 'tap', p: [[N.f.x, N.f.y]] }; }, mark: function () { return [N.f.x, N.f.y]; }, done: function () { return !!N.f.sw; } },
      { say: L('青い列車を押すと、出発！', 'Tap the blue train to send it'), y: 666, ok: L('到着！ 走る列車を押すと止まる', 'Arrived! Tap a moving one to stop'), enter: function () { G.gg = { tr: 1 }; G.s0 = G.sent; }, hand: function () { return gh0() ? { k: 'tap', p: [gh0()] } : null; }, mark: function () { return gh0(); }, done: function () { return G.sent > G.s0; } },
      { say: function () { return !gh0() ? L('いけー！', 'Go!') : bad0() ? L('赤い！は事故のしるし。まだ待つ', 'Red ! means a crash. Wait...') : L('！が消えた。押して出発！', 'It\'s clear. Tap to go!'); }, y: 666, last: 1, ok: L('よし！ 敵だけをぶつけよう', 'Good! Now wreck only the foes'), enter: function () { clear(); set({ e: 1, d: 1 }); G.gg = { tr: 1 }; G.ga = put('ally', 0, 50, 2); var b = put('norm', 1, 235); b.v = b.v0 = 64; G.s0 = G.sent; }, hand: function () { return gh0() && !bad0() ? { k: 'tap', p: [gh0()] } : null; }, mark: function () { return bad0() ? null : gh0(); }, done: function () { return G.sent > G.s0; } }];
  }
  function gh0() { var t = G.ga; return t && t.wt && t.u[0] ? [t.u[0].x, t.u[0].y] : null; }
  function bad0() { var t = G.ga; return !t || !t.gh || t.gh.some(function (e) { return e.k !== 'st'; }); }
  // まん中の線を下から上ってくる敵（手本用）
  function crossTrain() { var t = mk('norm', 3, 0), s = { h: 0, B: 0 }, e = N.B.p.S; t.segs = [{ e: N.B.p[1].e, d: -1, s0: 0 }]; t.P = t.segs[0].e.len; ext(t, s); t.d = t.P - 100; place(t); G.tr.push(t); return t; }

  /* ---- 描く ---- */
  function pathE(c, e, s0, s1, o) { s0 = Math.max(0, Math.round(s0 / STEP)); s1 = Math.min(e.n, Math.round(s1 / STEP)); for (var i = s0; i <= s1; i += 2) { var x = e.X[i], y = e.Y[i]; if (o) { x -= Math.sin(e.A[i]) * o; y += Math.cos(e.A[i]) * o; } c[i === s0 ? 'moveTo' : 'lineTo'](x, y); } if ((s1 - s0) % 2) c.lineTo(e.X[s1] - (o ? Math.sin(e.A[s1]) * o : 0), e.Y[s1] + (o ? Math.cos(e.A[s1]) * o : 0)); }
  function emblem(c, i, x, y, r) { c.beginPath(); if (i === 0) c.arc(x, y, r * 0.8, 0, 6.283); else if (i === 1) { c.moveTo(x, y - r); c.lineTo(x + r * 0.95, y + r * 0.75); c.lineTo(x - r * 0.95, y + r * 0.75); c.closePath(); } else { c.rect(x - r * 0.72, y - r * 0.72, r * 1.44, r * 1.44); } c.fill(); }
  function mkBg() {
    G.bg = A.layer(W, H, function (c) {
      var r = A.rng(5 + G.fx + G.fy * 2), i, g = c.createLinearGradient(0, 60, 0, H); g.addColorStop(0, '#c6d9a0'); g.addColorStop(1, '#b4cd8c'); c.fillStyle = g; c.fillRect(0, 0, W, H); A.mottle(c, 0, 0, W, H, 7, 0.07, 130);
      // うすい畑と小道（端だけ）
      c.save(); c.globalAlpha = 0.5; [[128, 236, 46, 70, 0.1], [292, 550, 50, 60, -0.12]].forEach(function (q) { c.save(); c.translate(G.fx ? W - q[0] : q[0], G.fy ? 2 * MID - q[1] : q[1]); c.rotate(q[4]); c.fillStyle = '#cfdba0'; rr(c, -q[2] / 2, -q[3] / 2, q[2], q[3], 6); c.fill(); c.strokeStyle = 'rgba(150,170,95,.6)'; c.lineWidth = 2; for (i = -2; i < 3; i++) { c.beginPath(); c.moveTo(i * 9, -q[3] / 2 + 5); c.lineTo(i * 9, q[3] / 2 - 5); c.stroke(); } c.restore(); }); c.restore();
      for (i = 0; i < 150; i++) { var x = r() * W, y = 66 + r() * 650; c.strokeStyle = r() < 0.5 ? 'rgba(120,155,80,.28)' : 'rgba(235,245,205,.35)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y); c.lineTo(x + r() * 3 - 1.5, y - 4); c.stroke(); }
      gorge(c);
      // 線路：じゃり→枕木→レール
      c.lineCap = 'round'; c.lineJoin = 'round'; function all(w, col) { c.strokeStyle = col; c.lineWidth = w; EG.forEach(function (e) { c.beginPath(); pathE(c, e, 0, e.len); c.stroke(); }); } c.save(); c.translate(0, 2); all(25, 'rgba(70,80,40,.25)'); c.restore(); all(23, '#9b8d70'); all(20, '#ddd0b4');
      for (i = 0; i < 1500; i++) { var e = EG[Math.floor(r() * EG.length)], j = Math.floor(r() * e.n), o = (r() - 0.5) * 18; c.fillStyle = r() < 0.5 ? 'rgba(120,105,80,.4)' : 'rgba(255,250,235,.5)'; c.fillRect(e.X[j] - Math.sin(e.A[j]) * o, e.Y[j] + Math.cos(e.A[j]) * o, 1.5, 1.3); }
      c.strokeStyle = '#6f553c'; c.lineWidth = 3; c.lineCap = 'butt'; EG.forEach(function (e) { for (var i = 2; i < e.n; i += 4) { var s = Math.sin(e.A[i]) * 7.5, k = Math.cos(e.A[i]) * 7.5; c.beginPath(); c.moveTo(e.X[i] - s, e.Y[i] + k); c.lineTo(e.X[i] + s, e.Y[i] - k); c.stroke(); } });
      [[2.8, '#3c4452'], [1.1, '#e9eff6']].forEach(function (q) { c.strokeStyle = q[1]; c.lineWidth = q[0]; EG.forEach(function (e) { [-4.4, 4.4].forEach(function (o) { c.beginPath(); pathE(c, e, 0, e.len, o); c.stroke(); }); }); });
      for (i = 0; i < 3; i++) house(c, N['s' + i], i); deco(c, r);
    });
    G.top = A.layer(W, H, function (c) { [1, 2, 3, 4].forEach(function (i) { portal(c, N['G' + i]); }); });
  }
  function gorge(c) { // 谷：線路が途中で切れている
    var n = N.cl, x = n.x, y = n.y - n.dy * 46, p = [], i, r = A.rng(4), k; for (i = 0; i < 18; i++) { var a = i / 18 * 6.283; k = 0.86 + r() * 0.24; p.push([x + Math.cos(a) * 31 * k, y + Math.sin(a) * 47 * k]); } function P(s, dy) { c.beginPath(); p.forEach(function (q, i) { c[i ? 'lineTo' : 'moveTo'](x + (q[0] - x) * s, y + (q[1] - y) * s + dy); }); c.closePath(); }
    P(1.12, 0); c.fillStyle = '#d9c79a'; c.fill(); P(1, 0); c.fillStyle = '#8a6a48'; c.fill(); c.save(); P(1, 0); c.clip(); for (i = 0; i < 4; i++) { P(0.95 - i * 0.08, 7 + i * 6); c.fillStyle = ['#6d5038', '#533b2c', '#3b2b26', '#23303f'][i]; c.fill(); } P(0.6, 27); c.fillStyle = '#2f6d8e'; c.fill(); c.strokeStyle = 'rgba(190,230,245,.6)'; c.lineWidth = 1.4; for (i = 0; i < 3; i++) { c.beginPath(); c.moveTo(x - 12 + i * 4, y + 14 + i * 9); c.lineTo(x + 3 + i * 5, y + 14 + i * 9); c.stroke(); } c.restore(); c.strokeStyle = 'rgba(70,45,25,.7)'; c.lineWidth = 1.6; P(1, 0); c.stroke();
  }
  function house(c, n, i) {
    var x = n.x, y = n.y - n.dy * 27 + 13, col = DST[i]; if (i === 0) x += G.fx ? -4 : 4; A.shadow(c, x + 4, y, 27, 8, 0.28); c.fillStyle = '#cfc6b4'; rr(c, x - 27, y - 5, 54, 10, 3); c.fill(); c.strokeStyle = 'rgba(60,50,40,.5)'; c.lineWidth = 1; c.stroke();
    c.fillStyle = '#fff6e2'; c.fillRect(x - 21, y - 17, 42, 17); c.fillStyle = '#e3d5ba'; c.fillRect(x + 6, y - 17, 15, 17); c.fillStyle = '#5a3a24'; c.fillRect(x - 5, y - 12, 10, 12); c.fillStyle = '#7fb6d8'; c.fillRect(x - 17, y - 12, 8, 7); c.fillRect(x + 9, y - 12, 8, 7); c.strokeStyle = 'rgba(50,40,30,.75)'; c.lineWidth = 1.3; c.strokeRect(x - 21, y - 17, 42, 17);
    c.beginPath(); c.moveTo(x - 26, y - 16); c.lineTo(x - 17, y - 32); c.lineTo(x + 17, y - 32); c.lineTo(x + 26, y - 16); c.closePath(); var g = c.createLinearGradient(0, y - 32, 0, y - 16); g.addColorStop(0, A.css2(col.c, 1.15)); g.addColorStop(1, A.css2(col.c, 0.82)); c.fillStyle = g; c.fill(); c.strokeStyle = col.d; c.lineWidth = 1.6; c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y - 24.5, 7, 0, 6.283); c.fill(); c.fillStyle = col.c; emblem(c, i, x, y - 24.5, 5.2);
  }
  function portal(c, n) { // 山とトンネルの口
    var d = n.dx, x = d > 0 ? 0 : W, y = n.y, r = A.rng(n.no + 3), i; function X(v) { return x + v * d; } c.fillStyle = '#7b8a63'; c.beginPath(); c.moveTo(X(-4), y - 46); c.quadraticCurveTo(X(16), y - 50, X(24), y - 30); c.quadraticCurveTo(X(36), y - 22, X(33), y + 6); c.lineTo(X(30), y + 16); c.lineTo(X(-4), y + 26); c.closePath(); c.fill(); c.strokeStyle = 'rgba(40,50,28,.75)'; c.lineWidth = 1.6; c.stroke(); c.fillStyle = '#93a577'; c.beginPath(); c.moveTo(X(-4), y - 46); c.quadraticCurveTo(X(16), y - 50, X(24), y - 30); c.quadraticCurveTo(X(18), y - 26, X(12), y - 22); c.lineTo(X(-4), y - 18); c.closePath(); c.fill();
    c.fillStyle = '#b9b2a4'; c.beginPath(); c.moveTo(X(24), y + 15); c.lineTo(X(24), y - 10); c.quadraticCurveTo(X(26), y - 23, X(32), y - 21); c.lineTo(X(35), y - 6); c.lineTo(X(34), y + 14); c.closePath(); c.fill(); c.strokeStyle = '#4d4a44'; c.lineWidth = 1.4; c.stroke(); c.fillStyle = '#17151c'; c.beginPath(); c.ellipse(X(32), y - 2, 4.4, 14, 0, 0, 6.283); c.fill();
    for (i = 0; i < 3; i++) A.tree(c, X(4 + r() * 14), y - 24 - r() * 16 + i * 5, 19, 'pine', i + n.no * 5, [66, 118, 74]);
  }
  function deco(c, r) { // 木と岩：線路から離れた所だけ
    var i, k = 0, p = []; for (i = 0; i < 900 && k < 30; i++) { var x = 6 + r() * (W - 12), y = 84 + r() * 628, ok = EG.every(function (e) { for (var j = 0; j < e.n; j += 6) if (Math.hypot(e.X[j] - x, (e.Y[j] - y + 6)) < 27) return false; return true; }) && [0, 1, 2].every(function (j) { var n = N['s' + j]; return Math.hypot(n.x - x, n.y - n.dy * 26 - y) > 42; }) && Math.hypot(N.cl.x - x, N.cl.y - N.cl.dy * 46 - y) > 62 && p.every(function (q) { return Math.hypot(q[0] - x, q[1] - y) > 17; }); if (!ok) continue; p.push([x, y, r()]); k++; } p.sort(function (a, b) { return a[1] - b[1]; }).forEach(function (q, i) { if (q[2] < 0.12) A.rock(c, q[0], q[1], 7, i + 3); else A.tree(c, q[0], q[1], 17 + q[2] * 9, q[2] < 0.5 ? 'pine' : 'round', i + 2, q[2] < 0.5 ? [92, 142, 92] : [122, 164, 84]); });
  }
  // これから進む道の帯
  function band(c, t, L0, lead) {
    var p = { segs: t.segs.slice(), P: t.P }, d0 = Math.max(0, t.d + (lead ? 0 : 12)), i, q, col = t.ally ? DST[t.dst].c : '#e5281c', cut = d0 + L0, hit = 0; (t.stop && t.gh || G.ev).forEach(function (e) { if (e.a === t || e.b === t) { if (e.k === 'blast') return; var dd = e.k === 'hit' ? (e.a === t ? e.d : e.d2) : e.d; if (dd < cut) { cut = Math.max(d0, dd); hit = 1; } } }); while (p.P < cut && ext(p)) {} cut = Math.min(cut, p.P); if (cut - d0 < 6) return;
    var X = [], Y = [], An = [], d; for (d = d0; d < cut; d += 6) { q = loc(p, d); X.push(q.x - Math.sin(q.a) * 3.6); Y.push(q.y + Math.cos(q.a) * 3.6); An.push(q.a); } var n = X.length; if (n < 2) return; c.lineCap = 'round'; c.lineJoin = 'round'; var fade = hit ? n : Math.floor(n * 0.62);
    function line(w, cl, a, i0, i1) { c.globalAlpha = a; c.strokeStyle = cl; c.lineWidth = w; c.beginPath(); for (i = i0; i < i1; i++) c[i === i0 ? 'moveTo' : 'lineTo'](X[i], Y[i]); c.stroke(); } line(9.5, '#fff', 0.8, 0, fade); line(6.5, col, 0.92, 0, fade); if (!hit) { line(6.5, col, 0.4, fade - 1, n); }
    c.globalAlpha = 1; c.fillStyle = '#fff'; c.beginPath(); var ph = Math.floor((K.t * 5) % 5); for (i = 2 + ph; i < fade; i += 5) { var ca = Math.cos(An[i]), sa = Math.sin(An[i]); c.moveTo(X[i] + ca * 4, Y[i] + sa * 4); c.lineTo(X[i] - ca * 2.5 - sa * 3, Y[i] - sa * 2.5 + ca * 3); c.lineTo(X[i] - ca * 2.5 + sa * 3, Y[i] - sa * 2.5 - ca * 3); c.closePath(); } c.fill();
  }
  function putSwitch(c, n) { // 動いていない矢印は作り置きの絵で
    if (n.an > 0 || n.sh > 0) { drawSwitch(c, n); return; } var k = n.id + n.sw + (n.lk || n.id === 'g' && G.cl > 0 ? 'x' : ''), q = SWC[k]; if (!q) q = SWC[k] = A.layer(124, 124, function (o) { o.translate(62 - n.x, 62 - n.y); drawSwitch(o, n); }); c.drawImage(q, n.x - 62, n.y - 62, 124, 124);
  }
  function drawSwitch(c, n) {
    var o = n.p[n.sw], f = n.p[n.sw ^ 1], i, x, y, pts = [], lk = n.lk || n.id === 'g' && G.cl > 0; function at(q, s) { var e = q.e, j = Math.min(e.n, Math.round(s / STEP)); if (q.d < 0) j = e.n - j; return [e.X[j], e.Y[j], e.A[j] + (q.d < 0 ? Math.PI : 0)]; }
    var sx = n.sh > 0 ? Math.sin(K.t * 60) * 2 : 0, L1 = 50; c.save(); c.translate(sx, 0); c.fillStyle = 'rgba(20,24,36,.3)'; c.beginPath(); c.arc(n.x, n.y + 2, 14.5, 0, 6.283); c.fill(); c.fillStyle = lk ? '#aeb2ba' : '#fffdf3'; c.beginPath(); c.arc(n.x, n.y, 13.5, 0, 6.283); c.fill(); c.strokeStyle = '#1d2233'; c.lineWidth = 2; c.stroke();
    // 選んでいない枝：小さなうすい印
    var z = at(f, 40); c.fillStyle = 'rgba(29,34,51,.35)'; c.beginPath(); c.arc(z[0], z[1], 4, 0, 6.283); c.fill();
    var k = 1 - n.an * 0.45; c.lineCap = 'round'; c.lineJoin = 'round'; for (i = -4; i <= L1 * k - 12; i += 4) { z = at(o, Math.max(0, i)); pts.push(i < 0 ? [z[0], z[1] - n.h * 4] : z); } function ln(w, col) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); pts.forEach(function (p, i) { c[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); c.stroke(); }
    var hp = at(o, L1 * k), b = at(o, L1 * k - 14), an = Math.atan2(hp[1] - b[1], hp[0] - b[0]); function head(s, col) { c.fillStyle = col; c.strokeStyle = col; c.lineWidth = s; c.beginPath(); c.moveTo(hp[0] + Math.cos(an) * 5, hp[1] + Math.sin(an) * 5); c.lineTo(b[0] - Math.sin(an) * 11, b[1] + Math.cos(an) * 11); c.lineTo(b[0] + Math.sin(an) * 11, b[1] - Math.cos(an) * 11); c.closePath(); c.fill(); c.stroke(); } var gc = lk ? '#8b909c' : '#ffc21a'; ln(12, '#1d2233'); head(5, '#1d2233'); ln(7.5, gc); head(1, gc); if (n.an > 0) { ln(7.5, 'rgba(255,255,255,' + n.an * 0.7 + ')'); } c.restore();
  }
  function flag(c, t) { var h = t.u[0]; if (!h || !h.on) return; var x = h.x, y = h.y - 20, w = Math.sin(K.t * 6 + t.id) * 1.4, s = DST[t.dst]; c.strokeStyle = '#1d2233'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y + 6); c.lineTo(x, y - 19); c.stroke(); c.beginPath(); c.moveTo(x, y - 20); c.quadraticCurveTo(x + 11, y - 23 + w, x + 22, y - 20 + w); c.lineTo(x + 22, y - 5 + w); c.quadraticCurveTo(x + 11, y - 8 + w, x, y - 5); c.closePath(); c.fillStyle = s.c; c.fill(); c.lineWidth = 1.6; c.stroke(); c.fillStyle = '#fff'; emblem(c, t.dst, x + 11, y - 13 + w * 0.7, 5); }
  function draw(c) {
    if (!G.bg) return; c.save(); K.cam(c); if (G.zk > 0.001) { c.translate(G.zx, G.zy); c.scale(1 + G.zk, 1 + G.zk); c.translate(-G.zx, -G.zy); } A.put(c, G.bg, 0, 0); var i, b, q;
    G.scar.forEach(function (s) { A.soft(c, s.x, s.y, s.r, s.r * 0.7, Math.min(0.5, s.l * 0.2)); });
    if (G.cl > 0) { q = N.cl; c.fillStyle = '#e0342a'; c.strokeStyle = '#1d2233'; c.lineWidth = 1.6; rr(c, q.x - 15, q.y + q.dy * 14 - 4, 30, 8, 2); c.fill(); c.stroke(); c.fillStyle = '#fff'; for (i = 0; i < 3; i++) c.fillRect(q.x - 11 + i * 9, q.y + q.dy * 14 - 3, 4.5, 6); }
    G.gq.forEach(function (q) { q.tr.d = 30; band(c, q.tr, 150, 1); q.tr.d = -34; }); G.tr.forEach(function (t) { if (!t.cr && !t.arr && !t.fell) band(c, t, t.boss ? 300 : 260); });
    SW.forEach(function (n) { putSwitch(c, n); });
    // 影 → 車両とこわれた車両を奥から
    var it = []; G.tr.forEach(function (t) { t.u.forEach(function (u) { if (u.off || !u.on) return; it.push([u.y, u, 0]); }); }); G.body.forEach(function (b) { it.push([b.y + (b.b > 2 ? b.z * 0.6 : 6), b, 1]); }); it.sort(function (a, b) { return a[0] - b[0]; });
    it.forEach(function (q) { var u = q[1]; if (q[2]) { if (!u.fall) A.soft(c, u.x + 3 + u.z * 0.15, u.y + 6, 17, 10, 0.5 - Math.min(0.3, u.z * 0.004)); } else { A.soft(c, u.x + 4, u.y + 5, 17, 12, 0.42); } });
    it.forEach(function (q) { var u = q[1]; if (!q[2]) { stamp(c, u.t, u.x, u.y, u.a + (u.back ? Math.PI : 0)); return; } if (u.fall) { var k = Math.max(0.15, Math.min(1, u.l / 0.85)); c.globalAlpha = Math.min(1, u.l * 4); stamp(c, u.t, u.x, u.y - u.z * 0.35, u.a, 0.35 + 0.65 * k); c.globalAlpha = 1; return; } c.globalAlpha = Math.min(1, u.l * 2); stamp(c, u.t, u.x, u.y - u.z, u.a, 1 + Math.min(0.28, u.z * 0.004)); c.globalAlpha = 1; });
    for (i = 0; i < 4; i++) { b = i % 2 ? W - 46 : 0; q = i < 2 ? 70 : 596; c.drawImage(G.top, b * 2, q * 2, 92, 220, b, q, 46, 110); } G.gq.forEach(function (q) { var n = N['G' + (q.tr.gate + 1)], x = n.dx > 0 ? 17 : W - 17, k = 0.5 + 0.5 * Math.sin(K.t * 7), col = q.tr.ally ? DST[q.tr.dst].c : '#ff3a26'; A.glow(c, x, n.y + 8, 26, q.tr.ally ? '#ffffff' : '#ff5a3a', 0.35 + 0.4 * k); c.fillStyle = col; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(x, n.y + 8, 12, 0, 6.283); c.fill(); c.stroke(); if (q.tr.ally) { c.fillStyle = '#fff'; emblem(c, q.tr.dst, x, n.y + 8, 6.5); } else skull(c, x, n.y + 8, 0.72); });
    G.tr.forEach(function (t) { if (t.ally && !t.cr) { flag(c, t); if (t.stop && t.u[0] && t.wt) { var h0 = t.u[0], X = h0.x, Y = h0.y - 3, pk = Math.max(0, t.pat / PAT), sf = !(t.gh || []).some(function (e) { return e.k !== 'st'; }); c.strokeStyle = 'rgba(20,24,36,.6)'; c.lineWidth = 7; c.beginPath(); c.arc(X, Y, 23, 0, 6.283); c.stroke(); c.strokeStyle = sf ? '#4df07a' : '#ff8a6a'; c.lineWidth = 4.2; c.beginPath(); c.arc(X, Y, 23, -1.571, -1.571 + 6.283 * pk); c.stroke(); } else if (t.stop && t.u[0]) { var h = t.u[0], x = h.x - 13, y = h.y - 27; c.fillStyle = '#e0342a'; c.strokeStyle = '#fff'; c.lineWidth = 2.4; c.beginPath(); c.arc(x, y, 10.5, 0, 6.283); c.fill(); c.stroke(); c.fillStyle = '#fff'; c.fillRect(x - 4.4, y - 4.5, 3.2, 9); c.fillRect(x + 1.2, y - 4.5, 3.2, 9); c.strokeStyle = '#ffe27a'; c.lineWidth = 3.4; c.beginPath(); c.arc(x, y, 13.5, -1.571, -1.571 + 6.283 * Math.max(0, t.pat / t.pm)); c.stroke(); } } }); K.drawDebris(c); K.drawFx(c);
    // 駅：着いた時にはねる旗
    for (i = 0; i < 3; i++) if (G.hop[i] > 0) { q = N['s' + i]; c.globalAlpha = Math.min(1, G.hop[i] * 1.5); c.strokeStyle = '#fff'; c.lineWidth = 4; c.beginPath(); c.arc(q.x, q.y - q.dy * 22, 30 + (1 - G.hop[i]) * 18, 0, 6.283); c.stroke(); c.globalAlpha = 1; }
    marks(c); G.pile.forEach(function (p) { if (!p.n) return; if (p.t < BLOCK - 1.6 && !p.bs) { c.strokeStyle = 'rgba(20,24,36,.55)'; c.lineWidth = 6; c.beginPath(); c.arc(p.x, p.y, 13, 0, 6.283); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 3.5; c.beginPath(); c.arc(p.x, p.y, 13, -1.571, -1.571 + 6.283 * Math.min(1, p.t / (BLOCK - 1.6))); c.stroke(); } });
    G.tr.forEach(function (t) { if (t.pop && t.u[0]) K.text(c, t.pop.s, K.clamp(t.u[0].x + (t.pop.sx || 0) * 74, 66, W - 66), t.pop.sx ? K.clamp(t.u[0].y + 4, 80, 700) : Math.max(80, t.u[0].y - 58 - (1.3 - t.pop.t) * 10), 15, t.pop.c || '#d6ffd0', 'center', '#121826'); }); K.drawNums(c); c.restore(); labels(c);
  }
  function labels(c) { G.pile.forEach(function (p) { if (!p.n || p.bad || p.bs || p.age > 2.1) return; var zz = 1 + G.zk, py = G.zy + (p.y - G.zy) * zz, px = G.zx + (p.x - G.zx) * zz, sd = px > W / 2 ? -1 : 1, y = p.hz ? py > 300 ? py - 96 * zz : py + 84 * zz : K.clamp(py - 12, 140, 640), a = Math.min(1, (2.1 - p.age) * 3), z = 1 + p.pop * 0.22, w = p.n > 11 ? L('超・大衝突！', 'MEGA CRASH!') : p.n > 7 ? L('大衝突！', 'BIG CRASH!') : L('衝突！', 'CRASH!'), x = K.clamp(p.hz ? px : px + sd * 84 * zz, 66, W - 66); c.globalAlpha = a; K.text(c, p.n + L('両', ' cars'), x, y - 14, 23 + Math.min(8, p.n * 0.6), '#fff', 'center', '#3a1406'); K.text(c, w, x, y + 14, 19, '#ffe27a', 'center', '#3a1406', 124); K.text(c, '+' + p.pts.toLocaleString(), x, y + 40, (21 + Math.min(7, p.n * 0.5)) * z, '#ffe27a', 'center', '#3a1406', 124); c.globalAlpha = 1; }); }
  function skull(c, x, y, s) { c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = '#fff'; c.beginPath(); c.arc(0, -2, 8.5, 0, 6.283); c.fill(); c.fillRect(-4.6, 3, 9.2, 6.4); c.fillStyle = '#5a120a'; c.beginPath(); c.arc(-3.2, -1.6, 2.4, 0, 6.283); c.arc(3.2, -1.6, 2.4, 0, 6.283); c.fill(); c.fillRect(-1.7, 5, 1, 4.4); c.fillRect(0.8, 5, 1, 4.4); c.restore(); }
  // ぶつかる場所の印：金＝敵どうし（もらえる点）、赤＝味方があぶない
  function marks(c) {
    var g = 0, a = G.ev; G.tr.forEach(function (t) { if (t.stop && t.gh) a = a.concat(t.gh.filter(function (e) { return e.k !== 'st'; })); }); a.forEach(function (e) {
      var bad = 0, x = e.x, y = e.y, v = ''; if (e.k === 'hit') bad = e.a.ally || e.b.ally; else if (e.k === 'pile') bad = e.a.ally; else if (e.k === 'blast') bad = 1; else if (e.k === 'cliff') { if (!e.a.ally) return; bad = 1; x = e.n.x; y = e.n.y; } else if (e.k === 'st') { if (e.a.ally) return; bad = 1; x = e.n.x; y = e.n.y + e.n.dy * 16; } else return; if (g++ > 5) return; var pu = 1 + 0.08 * Math.sin(K.t * 8);
      if (e.boom && !bad) { c.fillStyle = 'rgba(255,140,40,.16)'; c.strokeStyle = 'rgba(224,80,20,.75)'; c.lineWidth = 2; c.setLineDash([7, 6]); c.beginPath(); c.arc(x, y, BOOM, 0, 6.283); c.fill(); c.stroke(); c.setLineDash([]); } c.save(); c.translate(x, y); if (bad) { c.scale(pu, pu); c.fillStyle = '#e0231a'; c.strokeStyle = '#fff'; c.lineWidth = 3; c.lineJoin = 'round'; c.beginPath(); c.moveTo(0, -17); c.lineTo(17, 12); c.lineTo(-17, 12); c.closePath(); c.stroke(); c.fill(); K.text(c, '!', 0, 2, 20, '#fff'); }
      else { c.scale(pu, pu); c.rotate(K.t * 0.8); c.beginPath(); for (var i = 0; i < 16; i++) { var r = i % 2 ? 10 : 18; c.lineTo(Math.cos(i * 0.3927) * r, Math.sin(i * 0.3927) * r); } c.closePath(); c.fillStyle = '#ffc21a'; c.strokeStyle = '#4a2a00'; c.lineWidth = 2; c.stroke(); c.fill(); c.rotate(-K.t * 0.8); var n = e.k === 'pile' ? e.p.n + e.a.u.length : e.a.u.length + e.b.u.length; K.text(c, String(n), 0, 1, 15, '#4a2a00'); } c.restore();
    });
  }
  function icoTrain(c, x, y, s, en) { c.save(); c.translate(x, y); c.scale(s, s); stamp(c, en ? 'elo' : 'loco', 0, 0, 0); c.restore(); }
  function hud(c) {
    var g = c.createLinearGradient(0, 0, 0, 60); g.addColorStop(0, '#26304a'); g.addColorStop(1, '#182036'); c.fillStyle = g; c.fillRect(0, 0, W, 60); c.fillStyle = '#c99a3a'; c.fillRect(0, 58, W, 2);
    function meter(x, en, v, m, lab) { icoTrain(c, x + 16, 21, 0.86, en); K.text(c, Math.min(v, 99) + '', x + 62, 21, 22, v >= m ? '#8df0a0' : '#fff', 'right'); K.text(c, '/' + m, x + 63, 23, 13, '#aebbd6', 'left'); K.text(c, lab, x + 8, 45, 13, en ? '#ff9f90' : '#9fd0ff', 'left', null, 82); }
    meter(4, 1, G.kills, KILL, L('敵をつぶす', 'Wreck foes')); meter(104, 0, G.sent, SEND, L('味方を駅へ', 'Deliver')); var i; for (i = 0; i < LIFE; i++) { var on = i < G.life, x = 224 + i * 23, k = !on && i === G.life && G.lifeT > 0 ? 1 + G.lifeT * 0.5 : 1; c.save(); c.translate(x, 20); c.scale(k, k); c.fillStyle = on ? '#35c46a' : '#e0342a'; c.strokeStyle = '#0d1322'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 9, 0, 6.283); c.fill(); c.stroke(); if (on) { c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.arc(-2.6, -3, 3, 0, 6.283); c.fill(); } else { c.strokeStyle = '#fff'; c.lineWidth = 2.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(-3.6, -3.6); c.lineTo(3.6, 3.6); c.moveTo(3.6, -3.6); c.lineTo(-3.6, 3.6); c.stroke(); } c.restore(); } K.text(c, L('事故3回で負け', 'Lives'), 247, 45, 13, '#aebbd6', 'center', null, 92);
    K.text(c, Math.round(G.shown).toLocaleString(), W - 12, 22, 24 * (1 + G.scT * 0.1), '#ffe27a', 'right', null, 104); K.text(c, L('得点', 'Score'), W - 12, 45, 13, '#aebbd6', 'right');
    if (G.boss && G.bt && !G.bt.dying && G.tr.indexOf(G.bt) >= 0) { var n = G.bt.u.filter(function (u) { return u.t === 'arm'; }).length; c.fillStyle = 'rgba(20,24,36,.82)'; rr(c, 90, 64, 240, 22, 11); c.fill(); K.text(c, L('装甲列車', 'Armoured'), 140, 76, 13, '#ffb0a0'); for (i = 0; i < 7; i++) { c.fillStyle = i < n ? '#e0342a' : '#4a5164'; rr(c, 184 + i * 19, 69, 16, 12, 3); c.fill(); } }
    if (G.msg && !K.gd) { var a = Math.min(1, G.msg.t * 3); c.globalAlpha = a; K.font(c, 17, 900); var w = Math.min(W - 20, c.measureText(G.msg.s).width + 34), y = G.boss ? 92 : 68; c.fillStyle = 'rgba(20,24,36,.86)'; rr(c, W / 2 - w / 2, y, w, 32, 16); c.fill(); K.text(c, G.msg.s, W / 2, y + 17, 17, G.msg.c, 'center', null, w - 20); c.globalAlpha = 1; }
  }
  // 題の後ろで動く見本：1つずつ切りかえてよい方を選ぶ
  function auto(T) { var best = -1e9, bi = -1, s = {}, i; SW.forEach(function (n) { s[n.id] = n.sw; }); for (i = -1; i < SW.length; i++) { if (i >= 0) { if (SW[i].lk) continue; s[SW[i].id] ^= 1; } var v = i < 0 ? 0.2 : 0; predict(T, s).forEach(function (e) { var w = 1 - e.t * 0.04; v += w * (e.k === 'hit' ? e.a.ally || e.b.ally ? -6 : 4 : e.k === 'st' ? e.a.ally ? e.n.no === e.a.dst ? 3 : -1.5 : -6 : e.k === 'cliff' ? e.a.ally ? -6 : 1 : e.k === 'pile' ? e.a.ally ? -6 : 3 : 0); }); if (v > best + 0.01) { best = v; bi = i; } if (i >= 0) s[SW[i].id] ^= 1; } return bi < 0 ? null : SW[bi]; }
  function idle(dt) { warm(3); if (K.state === 'end' || !G.bg) { if (G.bg) { stepBodies(dt); } return; } G.demo = 1; G.t += dt; step(dt); G.msg = null; if ((G.au = (G.au || 0) - dt) <= 0) { G.au = 0.6; var n = auto(9); if (n && !n.lk) { n.sw ^= 1; n.an = 1; G.pt = 0; } } director(dt); G.boss = 0; G.kills = 0; }
  function near2(x, y) { var b = null, bd = 34; SW.forEach(function (n) { var o = n.p[0].e, d = Math.min(Math.hypot(n.x - x, n.y - y), Math.hypot(n.x - x, n.y + n.h * 22 - y)); if (d < bd) { bd = d; b = n; } }); return b; }
  // 味方の列車を押したか（矢印のすぐ近くなら矢印を優先）
  function nearT(x, y, n) { var b = null, bd = 27; if (n && !n.lk && Math.hypot(n.x - x, n.y - y) < 24) return null; G.tr.forEach(function (t) { if (!t.ally || t.cr || t.arr) return; t.u.forEach(function (u) { var d = Math.hypot(u.x - x, u.y - 5 - y) - (t.wt ? 14 : 0); if (u.on && d < bd) { bd = d; b = t; } }); }); return b && n && !n.lk && Math.hypot(n.x - x, n.y - y) < bd ? null : b; }
  function brake(t) { t.stop = !t.stop; t.stay = 0; t.wt = 0; t.pat = HOLD; t.pm = HOLD; G.pt = 0; G.taps++; K.ring(t.u[0].x, t.u[0].y, t.stop ? '#ff6a5a' : '#8df0a0', 34, 5, 0.3); if (snd()) { if (t.stop) { S.noise(4200, 0.32, 0.13, 0.6, 'bandpass', 5); S.tone(300, 0.12, 'triangle', 0.1, 0.6); } else { S.tone(660, 0.16, 'triangle', 0.09); S.tone(830, 0.22, 'triangle', 0.08, 0, 0.02); } } }
  function reset() { G.fx = K.gd ? 0 : +(Math.random() < 0.5); G.fy = +(Math.random() < 0.5); if (!K.load('guided', 0) || K.again) G.fx = G.fy = 0; init(); }
  function init() {
    G.t = 0; G.lastHit = 0; G.noG = 0; G.rej = 0; G.plan = null; G.zk = 0; G.zx = 210; G.zy = 390; G.zt = 0; G.score = G.shown = G.kills = G.sent = G.acc = G.big = G.chain = G.falls = G.nears = G.best = G.taps = 0; G.life = LIFE; G.lifeT = G.scT = 0; G.over = G.won = 0; G.boss = 0; G.bq = 0; G.bt = null; G.msg = null; G.tid = G.pid = 0; G.hop = [0, 0, 0]; G.hitT = []; G.seen = {}; G.lastG = undefined; G.gg = null; G.demo = 0; G.nA = 5; G.nE = 0.6; G.dq = K.shuffle([0, 1, 2]);
    build(G.fx, G.fy); clear(); SW.forEach(function (n) { n.sw = Math.random() < 0.5 ? 1 : 0; }); N.g.sw = 0; mkBg(); K.music({ bpm: 112, root: 49, bass: [0, null, 0, null, 7, null, 0, null, 0, null, 0, null, 5, null, 7, null], arp: [0, null, 7, 12, null, 7, 10, null, 0, null, 7, 12, null, 15, 12, null], kick: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0], hat: [1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1], prog: [0, 0, 5, 3] });
  }
  G = {
    id: 'rail', name: L('暴走列車', 'Runaway Rails'), pitch: L('線路を切りかえ、敵の列車だけを\n正面からぶつけてふきとばせ！', 'Switch the tracks and smash\nenemy trains head-on!'), unit: '', star2: 18000, star3: 30000,
    stages: [{ n: L('山あいの分かれ道', 'Valley Junction'), goal: L('敵12本つぶし、味方6本を駅へ', 'Wreck 12 foes, deliver 6 friendlies'), star: L('18,000点で星2つ、30,000点で3つ', '18,000 for 2 stars, 30,000 for 3') }],
    guide: guide, onGuided: function () { G.score = G.shown = G.kills = G.sent = 0; init(); }, onGo: function () {},
    help: [
      { s: 1, t: L('矢印を押すと、進む線路が切りかわる', 'Tap an arrow to switch the track'), icon: function (c) { c.strokeStyle = '#1d2233'; c.lineWidth = 13; c.lineCap = 'round'; c.beginPath(); c.moveTo(-10, 20); c.quadraticCurveTo(-10, 0, 8, -10); c.stroke(); c.strokeStyle = '#ffc21a'; c.lineWidth = 8; c.stroke(); c.fillStyle = '#ffc21a'; c.strokeStyle = '#1d2233'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(22, -18); c.lineTo(3, -20); c.lineTo(13, -2); c.closePath(); c.stroke(); c.fill(); } },
      { s: 1, t: L('赤い帯は敵の道。帯どうしを向かい合わせてぶつける', 'Red bands are foe routes. Make two meet head-on'), icon: function (c) { icoTrain(c, -13, 6, 0.95, 1); c.save(); c.scale(-1, 1); icoTrain(c, -13, 6, 0.95, 1); c.restore(); c.fillStyle = '#ffc21a'; K.star(c, 0, -8, 9, 1); } },
      { s: 1, t: L('味方を押すと出発・停止。旗と同じ色の駅へとどける', 'Tap a friendly to go or stop. Match flag and station'), icon: function (c) { [0, 1, 2].forEach(function (i) { c.fillStyle = DST[i].c; rr(c, -29 + i * 20, -9, 18, 18, 4); c.fill(); c.fillStyle = '#fff'; emblem(c, i, -20 + i * 20, 0, 5.5); }); } },
      { s: 1, t: L('赤い「！」は事故のしるし。金の星は敵どうしの衝突', 'Red "!" = danger. Gold star = foes will crash'), icon: function (c) { c.lineJoin = 'round'; c.fillStyle = '#e0231a'; c.strokeStyle = '#7a120c'; c.lineWidth = 2; c.beginPath(); c.moveTo(-14, -14); c.lineTo(0, 11); c.lineTo(-28, 11); c.closePath(); c.fill(); c.stroke(); K.text(c, '!', -14, 3, 17, '#fff'); K.star(c, 16, 0, 14, 1); } },
      { s: 1, t: L('車両が多いほど大もうけ。敵は走るほど長くなる', 'More cars, more points. Foes grow as they run'), icon: function (c) { stamp(c, 'ebox', -20, 3, 0); stamp(c, 'pow', 4, 3, 0); stamp(c, 'ecoal', 28, 3, 0); } }],
    setup: function () { G.fx = G.fy = 0; init(); }, reset: reset, update: update, idle: idle, draw: draw, hud: hud,
    onDown: function (x, y) { if (G.zk > 0.001) { x = G.zx + (x - G.zx) / (1 + G.zk); y = G.zy + (y - G.zy) / (1 + G.zk); } var n = near2(x, y), t = K.gd && !(G.gg && G.gg.tr && gh0() && !(K.gd.ok > 0)) ? null : nearT(x, y, n); if (t) { if (K.gd && bad0()) { S.bad(); return; } brake(t); return; } if (!n) return; if (K.gd && (!G.gg || G.gg.go || n.id !== G.gg.n)) return; flip(n); }, onSecond: function (x, y) { G.onDown(x, y); },
    warm: warm, predict: predict, brake: brake, sws: function () { return SW; }, nodes: function () { return N; }, near2: near2
  }; K.run(G);
})();
