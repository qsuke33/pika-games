/* 地下の罠師：宝物庫へ下りてくる敵を、罠で飛ばし、飛んでいる先の罠でまた打つ。つなぐほど威力と金が倍になる。
   飛ぶ道は sim() で先に全部決まる。点線で見せる道と、本当に飛ぶ道は、同じ1本の線（trap.path）を使う。だから必ず一致する。
   罠は勝手には動かない。全部、指で押した瞬間に動く。 */
(function () {
  'use strict';
  var W = 420, H = 720, S = K.S, G, TOP = 62, PY = 612, FY = [190, 320, 450, 580], GR = 620, SDT = 1 / 60;
  // 通路：1本の折れ線。敵はこの上を s（道のり）で歩く。階段も同じ線
  var RT0 = [[-26, 190], [312, 190], [400, 320], [108, 320], [20, 450], [312, 450], [400, 580], [62, 580]];
  // 罠の置き場（段, x）と、はじめから壁にあるトゲ。ならびは毎回変わり、左右の逆もある
  var LAY = [ // df：はじめに置いてある罠（バネと斧で3連になる並び）
    { sl: [[0, 130], [0, 260], [1, 142], [1, 232], [1, 340], [2, 154], [2, 258], [3, 232], [3, 368]], sp: ['R0', 'R1', 'R3'], df: [['spring', 0, 1], ['axe', 1, 1]] },
    { sl: [[0, 124], [0, 284], [1, 148], [1, 254], [1, 366], [2, 168], [2, 270], [3, 246], [3, 354]], sp: ['R1', 'L2', 'R3'], df: [['spring', 1, 1], ['axe', 0, 1]] },
    { sl: [[0, 162], [0, 268], [1, 138], [1, 252], [1, 354], [2, 154], [2, 274], [3, 222], [3, 338]], sp: ['L1', 'L2', 'R1'], df: [['spring', 1, 1], ['axe', 4, 1]] },
    { sl: [[0, 132], [0, 230], [1, 144], [1, 250], [1, 362], [2, 72], [2, 190], [3, 198], [3, 364]], sp: ['R0', 'R1', 'L2'], df: [['spring', 1, -1], ['axe', 0, 1]] },
    { sl: [[0, 120], [0, 218], [1, 138], [1, 238], [1, 370], [2, 168], [2, 262], [3, 188], [3, 364]], sp: ['L1', 'R1', 'R2'], df: [['spring', 3, 1], ['axe', 4, 1]] },
    { sl: [[0, 172], [0, 268], [1, 240], [1, 340], [2, 80], [2, 160], [2, 268], [3, 266], [3, 368]], sp: ['R0', 'L2', 'R3'], df: [['spring', 2, 1], ['axe', 1, 1]] },
    { sl: [[0, 138], [0, 250], [1, 256], [1, 368], [2, 58], [2, 174], [2, 288], [3, 142], [3, 314]], sp: ['R1', 'L2', 'R2'], df: [['spring', 1, 1], ['axe', 3, 1]] },
    { sl: [[0, 126], [0, 248], [1, 146], [1, 228], [1, 358], [2, 122], [2, 270], [3, 254], [3, 360]], sp: ['L1', 'L2', 'R3'], df: [['spring', 5, 1], ['axe', 3, -1]] }
  ];
  // トゲ：[壁の x, 上, 下]
  var SPK = { R0: [420, 104, 200], R1: [420, 236, 316], L1: [0, 232, 330], L2: [0, 366, 446], R2: [420, 362, 460], R3: [420, 496, 576] };
  var TT = {
    spring: { n: L('バネ床', 'Spring'), d: L('上へはね上げる', 'Tosses up'), b: 4, cd: 7, act: 0.22, zx: [-27, 27], zy: [-48, 4], c: '#e0a83a' },
    axe: { n: L('振り子の斧', 'Axe'), d: L('横へ打ち飛ばす', 'Hits sideways'), b: 4, cd: 7, act: 0.24, zx: [-31, 31], zy: [-92, 4], c: '#9fb4c8' },
    drop: { n: L('落とし戸', 'Trapdoor'), d: L('下の段へ落とす', 'Drops down'), b: 3, cd: 6.6, act: 0.3, zx: [-27, 27], zy: [-46, 6], c: '#b0743c' },
    push: { n: L('押し出す壁', 'Ram'), d: L('群れごと押し飛ばす', 'Shoves a crowd'), b: 3, cd: 7.4, act: 0.26, zx: [-26, 84], zy: [-64, 4], c: '#8f8a9c' },
    crush: { n: L('つぶす天井', 'Crusher'), d: L('強い。飛ばさない', 'Heavy finisher'), b: 9, cd: 8.4, act: 0.2, zx: [-32, 32], zy: [-104, 4], c: '#7d8796' },
    fire: { n: L('火の口', 'Flame'), d: L('道を変えずに燃やす', 'Burns, no throw'), b: 3, cd: 7.8, act: 0.8, zx: [-8, 108], zy: [-74, 4], c: '#e8642a' }
  };
  var ET = {
    sol: { n: L('兵', 'Soldier'), hp: 12.5, v: 58, g: 1 }, thief: { n: L('盗賊', 'Thief'), hp: 8, v: 104, g: 1.5, d: L('足が速い', 'Fast') },
    shield: { n: L('盾の兵', 'Shield'), hp: 18, v: 54, g: 2, d: L('前からの罠が効かない。下か後ろから', 'Blocks the front. Use below or behind') }, knight: { n: L('重い騎士', 'Knight'), hp: 26, v: 48, g: 3, arm: 4, d: L('1発目は鎧ではじく。2つ以上つなぐ', 'Armor stops hit 1. Link two or more') },
    boss: { n: L('大男', 'Giant'), hp: 180, v: 42, g: 10, big: 1, d: L('敵をぶつけてふらつかせると、飛ばせる', 'Throw foes at him, then launch him') }
  };
  var CC = ['#ffffff', '#ffffff', '#ffe27a', '#ffc02e', '#ff9a2a', '#ff6fae', '#c98bff', '#7fe6ff']; // つないだ数の色
  function cc(n) { return CC[Math.min(CC.length - 1, n)]; }
  function mult(n) { return Math.pow(2, Math.min(6, n - 1)); }

  /* ---- 道 ---- */
  var R = [], CUM = [], LEN = 0, SF = [];
  function mx(x) { return G.mir ? W - x : x; }
  function route() { R = RT0.map(function (p) { return { x: mx(p[0]), y: p[1] }; }); CUM = [0]; for (var i = 1; i < R.length; i++) CUM.push(CUM[i - 1] + Math.hypot(R[i].x - R[i - 1].x, R[i].y - R[i - 1].y)); LEN = CUM[R.length - 1]; SF = [[0, 312], [312, 400], [108, 420], [20, 108], [0, 312], [312, 400], [0, 420]].map(function (q, i) { var a = mx(q[0]), b = mx(q[1]); return { x0: Math.min(a, b), x1: Math.max(a, b), i: i }; }); }
  function at(s) { s = K.clamp(s, 0, LEN); var i = 0; while (i < R.length - 2 && s > CUM[i + 1]) i++; var a = R[i], b = R[i + 1], u = (s - CUM[i]) / (CUM[i + 1] - CUM[i]); return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, i: i, d: b.x > a.x ? 1 : -1 }; }
  function surfY(i, x) { var a = R[i], b = R[i + 1]; if (i % 2 === 0) return a.y; return a.y + (b.y - a.y) * (x - a.x) / (b.x - a.x); }
  function toS(i, x) { var a = R[i], b = R[i + 1]; return CUM[i] + K.clamp((x - a.x) / (b.x - a.x), 0, 1) * (CUM[i + 1] - CUM[i]); }
  // 飛ぶ道を最後まで計算する。足元の点の列 p、とちゅうの出来事 ev、終わり方 end（land / spike）
  function sim(x, y, vx, vy) {
    var p = [{ x: x, y: y }], ev = [], h = SDT / 2, n = 0, i, k, end = 'land', s = 0, li = 0;
    for (n = 1; n < 400; n++) {
      for (k = 0; k < 2; k++) {
        var ox = x, oy = y; vy += GR * h; x += vx * h; y += vy * h;
        if (y < TOP + 40 && vy < 0) { y = TOP + 40; vy = 0; ev.push({ i: n, k: 'ceil', x: x, y: y - 40 }); }
        if (x < 13 || x > W - 13) { var left = x < 13, q = G.spk.filter(function (w) { return (w.x === 0) === left && y - 18 > w.y0 - 4 && y - 18 < w.y1 + 6; })[0]; x = left ? 13 : W - 13; if (q) { end = 'spike'; ev.push({ i: n, k: 'spike', x: x, y: y - 18, w: q }); break; } ev.push({ i: n, k: 'bump', x: x, y: y - 18 }); vx *= -0.38; }
        if (vy > 0) { for (i = 0; i < SF.length; i++) { var f = SF[i]; if (x < f.x0 || x > f.x1) continue; var a = surfY(i, K.clamp(ox, f.x0, f.x1)), b = surfY(i, x); if (oy <= a + 0.5 && y >= b) { y = b; li = i; end = 'hit'; break; } } if (end === 'hit') break; }
      }
      p.push({ x: x, y: y }); if (end !== 'land') break;
    }
    if (end === 'spike') return { p: p, ev: ev, end: 'spike', T: p.length - 1, lx: x, ly: y, air: p.length - 1 };
    // 着地：低くはねながら少しすべって止まる
    var air = p.length - 1; ev.push({ i: air, k: 'land', x: x, y: y }); s = toS(li, x); var dir = (R[li + 1].x > R[li].x ? 1 : -1), ds = K.clamp(vx * 0.16, -44, 44) * dir, m = 27;
    for (k = 1; k <= m; k++) { var u = k / m, e = 1 - (1 - u) * (1 - u), c = at(K.clamp(s + ds * e, 4, LEN)); p.push({ x: c.x, y: c.y - Math.abs(Math.sin(u * 6.283)) * 11 * (1 - u) }); }
    return { p: p, ev: ev, end: 'land', T: p.length - 1, s: K.clamp(s + ds, 4, LEN), lx: x, ly: y, air: air };
  }
  function launchPath(k, x, y, d) { return k === 'spring' ? sim(x, y - 1, d * 118, -462) : k === 'axe' ? sim(x + d * 6, y - 14, d * 305, -178) : k === 'push' ? sim(x + d * 58, y - 1, d * 205, -150) : k === 'drop' ? sim(x, y + 3, 0, 60) : null; }
  function inZone(t, x, y) { var T = TT[t.k], dx = (x - t.x) * (T.zx[0] === -T.zx[1] ? 1 : t.d), dy = y - t.y; return dx >= T.zx[0] && dx <= T.zx[1] && dy >= T.zy[0] && dy <= T.zy[1]; }
  function links(path, me, traps) { var a = []; traps.forEach(function (t) { if (t === me || t.sl < 0) return; for (var i = 4, on = -1; i <= path.T; i++) { var q = inZone(t, path.p[i].x, path.p[i].y); if (q && on < 0) on = i; if (!q && on >= 0) break; } if (on >= 0) a.push({ t: t, a: on, b: i }); }); a.sort(function (p, q) { return p.a - q.a; }); return a; }
  // 今の並べ方で、その罠から始めて最高で何連できるか
  function chainOf(t, used) { if (t.k === 'crush') return { n: 1, q: [t] }; if (t.k === 'fire' && !t.path) return { n: 1, q: [t] }; return walkPath(t.path, 0, used.concat([t]), [t]); }
  function walkPath(path, from, used, seq) {
    var best = { n: 1 + (path.end === 'spike' ? 1 : 0), q: path.end === 'spike' ? seq.concat(['spike']) : seq }; if (used.length > 8) return best;
    path.ln.forEach(function (l) { if (l.b < from + 6 || used.indexOf(l.t) >= 0) return; var r; if (l.t.k === 'crush') r = { n: 2, q: seq.concat([l.t]) }; else if (l.t.k === 'fire') { r = walkPath(path, Math.max(from, l.a), used.concat([l.t]), seq.concat([l.t])); r = { n: r.n + 1, q: r.q }; } else { r = walkPath(l.t.path, 0, used.concat([l.t]), seq.concat([l.t])); r = { n: r.n + 1, q: r.q }; } if (r.n > best.n) best = r; });
    return best;
  }
  function plan(traps) { traps = traps || G.tr; var on = traps.filter(function (t) { return t.sl >= 0; }), best = 0; on.forEach(function (t) { var s = G.sl[t.sl]; t.x = s.x; t.y = s.y; t.path = launchPath(t.k, t.x, t.y, t.d); }); on.forEach(function (t) { if (t.path) t.path.ln = links(t.path, t, on); }); on.forEach(function (t) { var c = chainOf(t, []); t.ch = c.n; t.sq = c.q; t.nx = c.q[1]; if (c.n > best) best = c.n; }); return best; }

  /* ---- 準備 ---- */
  function layout(i, mir) { G.mir = mir; route(); var l = LAY[i]; G.li = i; G.sl = l.sl.map(function (q) { return { f: q[0], x: mx(q[1]), y: FY[q[0]] }; }); G.spk = l.sp.map(function (k) { var q = SPK[k]; return { k: k, x: mx(q[0]), y0: q[1], y1: q[2], hot: 0 }; }); G.bg = null; }
  function mk(k, sl, d) { return { k: k, sl: sl, d: d || 1, cd: 0, cd0: 1, act: 0, an: 9, hit: [], x: 0, y: 0, pop: 0, nw: 1 }; }
  // 次の波で来る敵。[種類, 数, 前の組からの秒]
  function waveOf(n) {
    var a = [[['sol', 2, 0], ['sol', 2, 3.6], ['sol', 4, 3.6]], [['sol', 5, 0], ['thief', 4, 2.4], ['sol', 6, 2.4], ['thief', 4, 2.4]], [['shield', 3, 0], ['sol', 6, 0.9], ['thief', 6, 2.4], ['shield', 3, 2], ['sol', 7, 0.9]], [['knight', 3, 0], ['sol', 7, 2], ['shield', 3, 2.1], ['thief', 7, 2], ['knight', 4, 2], ['sol', 7, 2]], [['sol', 6, 0], ['boss', 1, 1.5], ['shield', 3, 2], ['sol', 7, 2], ['thief', 6, 2.2], ['knight', 3, 2.2], ['sol', 7, 2.2]]][n].map(function (q) { return q.slice(); });
    if (n > 0 && n < 4) { var h = a[0], r = K.shuffle(a.slice(1)); a = [h].concat(r); if (n === 2) a = a.sort(function (p, q) { return 0; }); } return a;
  }
  function count(w) { var c = {}; w.forEach(function (q) { c[q[0]] = (c[q[0]] || 0) + q[1]; }); return c; }
  var NEWE = [null, 'thief', 'shield', 'knight', 'boss']; // その波で初めて出る敵
  function prep(n) {
    G.mode = 'prep'; G.wv = n; G.nw = waveOf(n); G.cnt = count(G.nw); G.mt = 0; G.tr.forEach(function (t) { t.cd = 0; t.act = 0; t.an = 9; t.nw = 0; }); G.fresh = [];
    (G.give[n] || []).forEach(function (k) { var t = mk(k, -1, 1); G.tr.push(t); G.fresh.push(k); }); G.top = plan(); G.combo = null; G.queue = [];
    if (n > 0) say(G.fresh.length ? L('新しい罠：', 'New trap: ') + G.fresh.map(function (k) { return TT[k].n; }).join(L('・', ', ')) : L('並べ直してもいい', 'Rearrange if you like'), '#ffe08a', 5, NEWE[n] && ET[NEWE[n]].n + L('：', ': ') + ET[NEWE[n]].d);
  }
  function go() { if (G.mode !== 'prep' || G.lock) return; G.mode = 'fight'; G.drag = null; G.queue = []; var t = 0.4; G.nw.forEach(function (q) { t += q[2] * 0.88; for (var i = 0; i < q[1]; i++) { G.queue.push({ k: q[0], t: t + i * (q[0] === 'thief' ? 0.2 : 0.34) }); } }); G.queue.sort(function (a, b) { return a.t - b.t; }); G.qt = 0; G.tot = G.queue.length; G.dead = 0; say(L((G.wv + 1) + '波　来るぞ！', 'Wave ' + (G.wv + 1)), '#fff', NEWE[G.wv] ? 3 : 1.6, NEWE[G.wv] && ET[NEWE[G.wv]].n + L('：', ': ') + ET[NEWE[G.wv]].d); S.alert(); S.noise(300, 0.8, 0.2, 0.6, 'lowpass'); K.heat = 0.35 + G.wv * 0.15; }
  function say(s, c, t, s2) { G.ban = { s: s, c: c || '#fff', t: 0, d: t || 2, s2: s2 }; }
  function spawn(k, s) { var T = ET[k], e = { k: k, T: T, s: s || 0, x: 0, y: 0, hp: T.hp, mx: T.hp, st: 'walk', t: 0, n: 0, dir: 1, ph: Math.random() * 4, lane: K.rnd(-2, 3), mad: 1, v: T.v * K.rnd(0.95, 1.05), fire: 0, rot: 0, fl: 0, face: 1, tr: [], gr: 0, id: ++G.uid, pz: 2.6 }; var p = at(e.s); e.x = p.x; e.y = p.y; e.face = p.d; G.en.push(e); return e; }

  /* ---- 当てる・飛ばす ---- */
  function fly(e, path, n, me) {
    e.st = 'fly'; e.path = path; e.pt = 0; e.pi = 0; e.ei = 0; e.n = n; var p = path.p[0]; e.ox = e.x - p.x; e.oy = e.y - p.y; e.rs = K.clamp(e.ox * 0.32, -10, 10); e.vr = (path.p[Math.min(path.T, 8)].x >= p.x ? 1 : -1) * (e.T.big ? 3.2 : 7 + Math.random() * 3); e.hs = [e.id]; e.last = me; e.ln = path.ln || links(path, me, G.tr); e.tr = []; e.cx = e.x; e.cy = e.y;
  }
  function gold(e, n, x, y) { var g = Math.round(10 * mult(n) * (e.T.g > 1 ? 1.5 : 1)); G.gold += g; var c = G.combo; if (!c || c.off > 0) c = G.combo = { n: 0, g: 0, k: 0, t: 0, off: 0, p: 0 }; c.t = 0; c.g += g; if (n > c.n) { c.n = n; c.p = 0.25; } G.best = Math.max(G.best, n); var m = Math.min(8, 1 + n); for (var i = 0; i < m && G.coins.length < 46; i++) G.coins.push({ x: x, y: y, vx: K.rnd(-90, 90), vy: K.rnd(-190, -50), t: -K.rnd(0.18, 0.4) }); if (n > 1) S.coin(n * 2); return g; }
  function hurt(e, d, n, src) {
    if (e.T.arm && src !== 'land') { if (n < 2) { d = 0; S.clang(); K.sparks(e.x, e.y - 24, '#fff2c0', 8, 200); } else d = Math.max(1, d - e.T.arm); }
    e.hp -= d; e.fl = 0.12; return d;
  }
  // 手応え：つないだ数で段階が上がる
  function feel(n, x, y, big) {
    K.stop([0, 0.03, 0.055, 0.075, 0.09, 0.1][Math.min(5, n)]); K.shake([0, 3, 5, 7, 9, 11][Math.min(5, n)] + (big ? 3 : 0)); K.sparks(x, y, cc(n), 7 + n * 3, 170 + n * 45, null, 1, 0.4); K.ring(x, y, cc(n), 26 + n * 9, 2.4 + n * 0.5, 0.3 + n * 0.03);
    if (n >= 3) K.slow(0.4, 0.1 + n * 0.03); if (n >= 4) { K.flash('#ffe2a0', 0.07 + n * 0.012); G.zm = { x: x, y: y, t: 0, k: Math.min(0.13, 0.05 + n * 0.014), n: n }; } if (n >= 2) S.tone(392 * Math.pow(1.1225, Math.min(12, n * 1.6)), 0.22, 'triangle', 0.1, 1.02);
    if (n >= 2 && !(G.lnT > 0 && G.lnN === n)) { K.nums = K.nums.filter(function (q) { return !q.link && !(q.pp && Math.abs(q.x - x) < 90 && Math.abs(q.y - y + 52) < 46); }); K.num(x, y - 52, L(n + '連！', n + '-link!'), cc(n), Math.min(38, 17 + n * 3.4), 0.75); K.nums[K.nums.length - 1].link = 1; G.lnT = 0.12; G.lnN = n; }
  }
  function strike(t, e) {
    var T = TT[t.k], air = e.st === 'fly' || e.st === 'stuck', n = (air || e.gr > 0) ? e.n + 1 : 1, bos = e.T.big; t.hit.push(e.id); t.got = 1; if (n >= 2 && !t.qk) { t.qk = 1; t.cd *= 0.52; } // つないだ罠は早く戻る
   
    if (n === 1 && e.k === 'shield' && (t.k === 'axe' || t.k === 'push' || t.k === 'fire') && t.d !== e.face) { S.clang(); K.sparks(e.x + e.face * 14, e.y - 24, '#fff', 12, 230, t.d > 0 ? 0 : 3.14, 1.4); pop(e.x, e.y - 50, L('盾で防いだ', 'Blocked'), '#cfe0f2', 16); if (e.st === 'walk') { e.st = 'stag'; e.t = 0.5; e.kb = t.d * 26; } return; }
    var d = (n === 1 ? (t.k === 'crush' ? 10 : 1.6) : T.b * mult(n)) * (bos ? (n === 1 ? 4 : 1.7) : 1); if (e.k === 'knight' && n < 2 && t.k === 'crush') d = 16; hurt(e, d, n, t.k); gold(e, n, e.x, e.y - 20); if (!t.fz) { t.fz = 1; feel(n, e.x, e.y - 20, bos); } if (e.loot && e.hp <= 0 && !air) { /* 倒れた時に返る */ }
    if (bos && e.st !== 'daze' && e.st !== 'fly' && e.st !== 'stuck') { poise(e, t.k === 'crush' ? 1.5 : 0.7); e.fl = 0.15; if (e.hp <= 0) kill(e); return; }
    if (t.k === 'crush') { e.n = n; e.rot = 0; if (e.st === 'fly' || e.st === 'stuck') { var y = t.y; e.x = K.clamp(e.x, t.x - 24, t.x + 24); e.y = y; var f = SF.filter(function (q) { return q.i % 2 === 0 && FY[q.i / 2] === y; })[0]; e.s = toS(f.i, e.x); } e.st = 'flat'; e.t = 0.75; e.gr = 0.4; K.puff(e.x, e.y - 3, 'rgba(190,185,200,.7)', 5, 120, 8, 0.5); if (e.hp <= 0) kill(e); return; }
    if (t.k === 'fire') { e.n = n; e.fire = 3.4; e.gr = 0.5; if (e.st === 'fly') return; if (e.hp <= 0) kill(e); return; }
    if (n >= 10 && !bos) { max10(e); return; }
    fly(e, t.path, n, t); if (bos) { S.boom(0.8); K.puff(e.x, e.y, 'rgba(200,190,170,.7)', 10, 150, 12, 0.7); }
  }
  // 10連でおしまい：体がはじけて、金の雨
  function max10(e) { e.n = 10; e.hp = 0; var x = e.x, y = e.y - 20; for (var i = 0; i < 4; i++) K.ring(x, y, cc(i + 3), 60 + i * 55, 9, 0.45 + i * 0.13); K.sparks(x, y, '#ffe27a', 40, 520, null, 1, 0.7); K.slow(0.25, 0.7); K.shake(14); K.flash('#fff0c0', 0.3); S.boom(1.4); S.rare(4); say(L('10連！ 最高の罠さばき', '10 links! Perfect trapping'), '#ffe27a', 2.4); for (i = 0; i < 16; i++) G.coins.push({ x: x, y: y, vx: K.rnd(-220, 220), vy: K.rnd(-320, -60), t: -K.rnd(0.3, 0.7) }); kill(e); }
  function poise(e, d) { if (e.st === 'daze' || e.st === 'fly' || e.st === 'stuck' || e.st === 'down') return; e.pz -= d; if (e.pz <= 0) { e.st = 'daze'; e.t = 6; e.pz = 2.6; e.n = 0; S.rare(3); K.ring(e.x, e.y - 40, '#ffe27a', 90, 8, 0.6); say(L('大男がふらついた！ 今なら飛ばせる', 'He is dazed! Launch him now'), '#ffe27a', 3); } }
  function kill(e) {
    if (e.dead) return; e.dead = true; G.dead++; G.kills++; var n = Math.max(1, e.n), g = Math.round(20 * mult(Math.min(n, 6)) * e.T.g); G.gold += g; if (G.combo && !G.combo.off) { G.combo.g += g; G.combo.k++; G.combo.t = 0; } S.kill(n * 2); var y = e.y - 18;
    var c = { sol: ['#d8483a', '#b9c2cf', '#8d97a6'], thief: ['#8d56d8', '#3b2b52', '#d9b04a'], shield: ['#e0903a', '#b9c2cf', '#7a4a2a'], knight: ['#eef2f8', '#a9b4c2', '#d8483a'], boss: ['#c07a4a', '#5c6675', '#7a2f2a'] }[e.k];
    for (var i = 0; i < (e.T.big ? 40 : 8 + Math.min(8, n * 2)); i++) bit(e.x, y, K.pick(c), K.rnd(3, e.T.big ? 11 : 7), 150 + n * 25); K.puff(e.x, y, 'rgba(225,220,235,.6)', e.T.big ? 16 : 5, 100, e.T.big ? 16 : 8, 0.5);
    if (e.loot) { G.tre[e.loot - 1] = 0; G.back.push({ i: e.loot - 1, x: e.x, y: y, t: 0 }); say(L('宝を取り返した！', 'Treasure recovered!'), '#ffe27a', 1.6); S.gem(); e.loot = 0; }
    if (e.T.big) { S.boom(1.5); K.shake(16); K.slow(0.25, 1.1); K.flash('#fff0c0', 0.4); for (i = 0; i < 4; i++) K.ring(e.x, y - 20, i % 2 ? '#ffc02e' : '#fff', 90 + i * 60, 10, 0.5 + i * 0.16); G.zm = { x: e.x, y: y, t: 0, k: 0.16, n: 9 }; say(L('大男を倒した！', 'The giant is down!'), '#ffe27a', 2.6); G.gold += 1500; }
  }
  // 小さい知らせは画面に1つだけ。前のが消えるまで次は出さない
  function pop(x, y, t, col, z) { if (K.nums.some(function (q) { return q.pp || q.link && Math.abs(q.x - x) < 90 && Math.abs(q.y - y) < 46; })) return; K.num(x, y, t, col, z, 0.75); K.nums[K.nums.length - 1].pp = 1; }
  function bit(x, y, col, s, v) { if (G.bits.length > 130) G.bits.shift(); G.bits.push({ x: x, y: y, vx: K.rnd(-v, v), vy: K.rnd(-v * 1.5, -v * 0.2), r: Math.random() * 6, vr: K.rnd(-14, 14), s: s, c: col, l: K.rnd(0.8, 1.3) }); }
  function fire(t) {
    if (G.lock && !G.lock(t)) return; if (t.sl < 0) return; if (t.cd > 0) { if (t.an < 0.6) return; S.tone(150, 0.07, 'square', 0.05, 0.8); t.no = 0.25; return; }
    t.cd = t.cd0 = TT[t.k].cd; t.act = TT[t.k].act; t.an = 0; t.hit = []; t.got = 0; t.fz = 0; t.qk = 0; G.use++;
    if (t.k === 'spring') { S.tone(170, 0.28, 'triangle', 0.22, 3.4); S.noise(1800, 0.08, 0.12, 0.6); } else if (t.k === 'axe') { S.noise(700, 0.3, 0.3, 2.6); S.tone(900, 0.2, 'triangle', 0.05, 0.6); } else if (t.k === 'drop') { S.noise(420, 0.16, 0.35, 0.5); S.tone(130, 0.14, 'square', 0.08, 0.6); } else if (t.k === 'push') { S.noise(260, 0.28, 0.4, 1.4, 'lowpass'); S.tone(90, 0.24, 'sawtooth', 0.12, 1.4); } else if (t.k === 'crush') { S.boom(0.7); } else { S.fire(); S.noise(900, 0.7, 0.24, 1.6); }
    if (t.k === 'crush') { K.shake(5); K.puff(t.x, t.y - 2, 'rgba(200,196,210,.6)', 7, 130, 8, 0.5); } if (t.k === 'axe') t.wh = 0.2; stepTrap(t, 0);
  }
  function stepTrap(t, dt) {
    t.an += dt; if (t.no) t.no = Math.max(0, t.no - dt); if (t.cd > 0) { t.cd = Math.max(0, t.cd - dt); if (t.cd === 0) { t.pop = 0.35; S.tone(1100, 0.05, 'triangle', 0.03); } } if (t.pop > 0) t.pop -= dt; if (t.act <= 0) return;
    G.en.forEach(function (e) { if (e.dead || t.hit.indexOf(e.id) >= 0 || e.st === 'gone') return; var f = e.st === 'fly', x = f ? e.cx : e.x, y = f ? e.cy : e.y; if (f && e.last === t) return; if (e.T.big && !f) { if (Math.abs(x - t.x - (t.k === 'push' || t.k === 'fire' ? t.d * 30 : 0)) < 44 && Math.abs(y - t.y) < 24) strike(t, e); return; } if (inZone(t, x, y)) strike(t, e); });
    t.act -= dt; if (t.act <= 0 && !t.got) { t.cd = Math.min(t.cd, t.cd0 * 0.5); } // 空振りは半分で戻る
  }

  /* ---- 動かす ---- */
  function stepEnemy(e, dt) {
    e.fl = Math.max(0, e.fl - dt); if (e.gr > 0 && e.st !== 'fly') e.gr -= dt; var p, i;
    if (e.fire > 0) { e.fire -= dt; e.ft = (e.ft || 0) + dt; if (Math.random() < dt * 14) K.puff(e.x + K.rnd(-7, 7), e.y - K.rnd(6, 34), K.pick(['rgba(255,150,40,.85)', 'rgba(255,210,90,.85)', 'rgba(230,80,30,.8)']), 1, 30, 5, 0.35); if (e.ft > 0.5) { e.ft = 0; e.hp -= e.T.arm ? 1 : 1.4; if (e.hp <= 0 && e.st !== 'fly') { kill(e); return; } } }
    if (e.st === 'walk') {
      var v = e.v * (e.loot ? (e.T.big ? 2 : 1.7) : 1) * Math.max(e.mad, G.rush && !e.T.big && !e.loot ? G.rush : 1) * (e.fire > 0 && !e.T.big ? 1.55 : 1); e.s += v * dt * e.dir; e.ph += v * dt * (e.T.big ? 0.05 : 0.11); p = at(e.s); e.x = p.x; e.y = p.y; e.face = p.d * e.dir; e.rot = 0;
      if (e.dir > 0 && e.s >= LEN - 6 - (e.id % 4) * 5) { e.st = 'grab'; e.t = 0.7; } else if (e.dir < 0 && e.s <= 2) leave(e); return;
    }
    if (e.st === 'grab') { e.t -= dt; if (e.t <= 0 && G.t - G.sto > 1.5) { // 宝は1つずつしか持ち出せない（1.5秒に1つ）
      var a = []; for (i = 0; i < 5; i++) if (G.tre[i] === 0 && !G.back.some(function (b) { return b.i === i; })) a.push(i); if (a.length) { i = K.pick(a); G.tre[i] = 1; e.loot = i + 1; G.sto = G.t; say(L('宝が盗まれた！ 出口の前に倒せ', 'Stolen! Stop it before the exit'), '#ff9a8a', 2.2); S.alert(); } e.dir = -1; e.st = 'walk'; } return; }
    if (e.st === 'stag') { e.t -= dt; e.s = K.clamp(e.s + e.kb * dt * at(e.s).d, 0, LEN); p = at(e.s); e.x = p.x; e.y = p.y; if (e.t <= 0) e.st = 'walk'; return; }
    if (e.st === 'flat') { e.t -= dt; if (e.t <= 0) { e.st = 'walk'; e.n = 0; if (e.hp <= 0) kill(e); } return; }
    if (e.st === 'daze') { e.t -= dt; e.s = K.clamp(e.s + 24 * dt * e.dir, 4, LEN - 8); p = at(e.s); e.x = p.x; e.y = p.y; e.face = p.d * e.dir; if (e.t <= 0) { e.st = 'walk'; e.pz = 2.6; } return; }
    if (e.st === 'down') { e.t -= dt; if (e.t <= 0) { e.st = 'walk'; e.n = 0; e.rot = 0; if (!e.T.big) e.mad = Math.min(2.6, e.mad + 0.7); } return; } // 仕留めそこねると、怒って足が速くなる
    if (e.st === 'stuck') { e.t -= dt; if (e.t <= 0) { if (e.hp <= 0) { kill(e); return; } var q = sim(e.x, e.y, 0, 0); q.ln = links(q, null, G.tr); fly(e, q, e.n, null); } return; }
    if (e.st !== 'fly') return;
    var P = e.path; e.pt += dt; var ft = Math.min(P.T, e.pt / SDT), i0 = Math.floor(ft), a0 = P.p[i0], b0 = P.p[Math.min(P.T, i0 + 1)], u = ft - i0, dk = Math.exp(-e.pt * 13); e.pi = ft; e.cx = a0.x + (b0.x - a0.x) * u; e.cy = a0.y + (b0.y - a0.y) * u; e.x = K.clamp(e.cx + e.rs + (e.ox - e.rs) * dk, 8, W - 8); e.y = e.cy + e.oy * dk; e.rot += e.vr * dt * (ft > P.air ? 0.2 : 1); e.tr.push(e.x, e.y - 18); if (e.tr.length > 26) e.tr.splice(0, 2);
    while (e.ei < P.ev.length && P.ev[e.ei].i <= ft) { flyEv(e, P.ev[e.ei++]); if (e.dead || e.st !== 'fly') return; }
    // 飛んでいる体が、歩いている敵にぶつかる＝巻きこむ
    if (ft <= P.air + 4 && ft > 3) G.en.forEach(function (o) { if (o.dead || o === e || o.st === 'fly' || o.st === 'stuck' || o.st === 'gone' || e.hs.indexOf(o.id) >= 0) return; var big = o.T.big, h = big ? 76 : 40, w = (big ? 32 : 17) + (e.T.big ? 22 : 0); if (Math.abs(o.x - e.x) > w || e.y - 18 > o.y + 6 || e.y - 18 < o.y - h - 4) return; e.hs.push(o.id); bowl(e, o, a0, b0); });
    if (ft >= P.T) { if (e.hp <= 0) { kill(e); return; } e.st = 'down'; e.t = e.T.big ? 1.2 : 0.75; e.gr = 0.3; e.s = P.s; var c = at(e.s); e.x = c.x; e.y = c.y; if (!e.T.big) e.rs = 0; }
  }
  function bowl(e, o, a, b) {
    var n = Math.max(1, e.n), d = n === 1 ? 2 : 3 * mult(n), dir = b.x === a.x ? (o.x >= e.x ? 1 : -1) : b.x > a.x ? 1 : -1; S.hit(1.4); K.sparks(o.x, o.y - 22, '#fff0c0', 10, 240); K.stop(0.035);
    if (o.T.big) { o.hp -= d * 1.6; o.fl = 0.15; poise(o, 1 + n * 0.5); K.shake(6); pop(o.x, o.y - 88, L('ぶつけた！', 'Slam!'), '#ffc02e', 20); gold(o, n, o.x, o.y - 40); if (o.hp <= 0) kill(o); return; }
    if (o.T.arm && n < 2) d = 1; o.hp -= d; o.fl = 0.12; gold(o, n, o.x, o.y - 20); G.combo.hit = (G.combo.hit || 0) + 1; pop(o.x, o.y - 48, L('巻きこみ！', 'Bowled!'), '#aef0b0', 16); var q = sim(o.x, o.y - 1, dir * K.rnd(70, 130), -K.rnd(130, 190)); q.ln = links(q, null, G.tr); var h = e.hs; fly(o, q, n, null); o.hs = h.concat([e.id]); e.hs.push(o.id);
  }
  function flyEv(e, v) {
    var n = Math.max(1, e.n), big = e.T.big;
    if (v.k === 'spike') { n = e.n + 1; e.st = 'stuck'; e.t = big ? 0.9 : 0.55; e.x = v.x + (v.w.x === 0 ? 5 : -5); e.y = v.y + 18; e.cx = v.x; e.cy = e.y; e.n = n; e.gr = 1; e.rot = v.w.x === 0 ? 1.57 : -1.57; e.sw = v.w; v.w.hot = 0.6; if (n >= 10 && !big) { gold(e, n, e.x, e.y - 20); max10(e); return; } hurt(e, (big ? 15 * mult(n) : n < 3 ? 4 : 4 * mult(n)), n, 'spike'); gold(e, n, e.x, e.y - 20); if (!(G.spT > 0)) { feel(n, e.x, e.y - 18, 1); G.spT = 0.1; } S.noise(3600, 0.1, 0.4, 0.3); S.tone(95, 0.22, 'sawtooth', 0.2, 0.4); for (var i = 0; i < 5; i++) bit(v.x, v.y, '#ffd9a0', 3, 170); return; }
    if (v.k === 'land') { hurt(e, big ? 14 : n === 1 ? 1 : 1 + n, n, 'land'); if (big) { S.boom(1.1); K.shake(13); K.stop(0.05); K.puff(v.x, v.y, 'rgba(210,200,185,.75)', 16, 190, 14, 0.8); G.en.forEach(function (o) { if (o !== e && !o.dead && o.st === 'walk' && Math.abs(o.y - v.y) < 30 && Math.abs(o.x - v.x) < 130) bowl(e, o, { x: v.x }, { x: o.x }); }); } else { if (S.tone) S.hit(0.8); K.puff(v.x, v.y - 2, 'rgba(205,200,215,.55)', 4, 70, 6, 0.4); K.shake(2); } return; }
    hurt(e, big ? 10 : n === 1 ? 1 : 2 * n, n, 'land'); S.hit(1.1); K.sparks(v.x, v.y, '#fff', 6, 160); K.shake(3); e.vr *= -0.8;
  }
  function leave(e) { e.st = 'gone'; e.dead = true; G.dead++; if (e.loot) { G.tre[e.loot - 1] = 2; G.lost++; S.hurt(); K.flash('#ff5a4a', 0.18); K.shake(6); var l = left(); say(l ? L('宝を1つ持ち去られた。残り' + l, 'A treasure is gone. ' + l + ' left') : L('宝がなくなった…', 'All treasure is gone…'), '#ff9a8a', 2.2); } }
  function left() { return G.tre.filter(function (v) { return v !== 2; }).length; }

  function step(dt) {
    var i; G.t += dt; if (G.lnT > 0) G.lnT -= dt; if (G.spT > 0) G.spT -= dt; if (G.mode === 'fight' && !G.demo) { G.qt += dt; while (G.queue.length && G.queue[0].t <= G.qt) spawn(G.queue.shift().k);
      if (G.wv === 4 && !G.queue.length && G.en.length < 9 && G.en.some(function (e) { return e.T.big; })) { var gk = K.pick(['sol', 'sol', 'thief']); for (i = 0; i < 4; i++) G.queue.push({ k: gk, t: G.qt + 2.6 + i * 0.3 }); G.tot += 4; } } // 大男がいる間は、兵が来つづける＝ぶつける弾になる
    G.rush = G.mode === 'fight' && !G.queue.length && G.en.length < 8 && (G.en.length < 4 ? 2.3 : 1.7); // 残りわずかになったら走ってくる
    G.tr.forEach(function (t) { stepTrap(t, dt); }); for (i = 0; i < G.en.length; i++) if (!G.en[i].dead) stepEnemy(G.en[i], dt); G.en = G.en.filter(function (e) { return !e.dead; });
    for (i = G.bits.length - 1; i >= 0; i--) { var b = G.bits[i]; b.l -= dt; if (b.l <= 0) { G.bits.splice(i, 1); continue; } b.vy += 760 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.vr * dt; if (b.x < 6 || b.x > W - 6) b.vx *= -0.5; }
    for (i = G.coins.length - 1; i >= 0; i--) { var c = G.coins[i]; c.t += dt; if (c.t < 0) { c.vy += 480 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.hx = c.x; c.hy = c.y; } else { var u = c.t / 0.42; if (u >= 1) { G.coins.splice(i, 1); G.gp = 0.18; continue; } u *= u; c.x = c.hx + (352 - c.hx) * u; c.y = c.hy + (34 - c.hy) * u; } }
    for (i = G.back.length - 1; i >= 0; i--) { b = G.back[i]; b.t += dt / 0.8; if (b.t >= 1) { G.back.splice(i, 1); G.vp = 0.4; S.coin(8); } }
    G.spk.forEach(function (w) { if (w.hot > 0) w.hot -= dt; }); if (G.vp > 0) G.vp -= dt; if (G.gp > 0) G.gp -= dt; if (G.zm) { G.zm.t += dt; if (G.zm.t > 0.5) G.zm = null; }
    if (G.combo) { c = G.combo; c.p = Math.max(0, c.p - dt); if (c.off > 0) { c.off -= dt; if (c.off <= 0) G.combo = null; } else { var air = G.en.some(function (e) { return e.st === 'fly' || e.st === 'stuck' || e.gr > 0; }); c.t += dt; if (!air && c.t > 0.5) { c.off = 1.5; if (c.n >= 3) S.up(); } } }
  }
  // 次につながる罠（あと何秒で届くか）。輪で見せ、届く直前だけ時間をゆっくりにする
  function cues() { var a = []; G.en.forEach(function (e) { if (e.st !== 'fly') return; for (var i = 0; i < e.ln.length; i++) { var l = e.ln[i], w = (l.a - e.pi) * SDT; if (e.pi > l.b || l.t === e.last || l.t.hit.indexOf(e.id) >= 0 && l.t.act > 0) continue; if (l.t.cd > Math.max(0, w) + 0.02) continue; var o = a.filter(function (q) { return q.t === l.t; })[0]; if (o) { if (w < o.w) { o.w = w; o.e = e; } } else a.push({ t: l.t, w: w, e: e, end: (l.b - e.pi) * SDT }); break; } }); return a; }
  G = {
    id: 'trap', name: L('地下の罠師', 'Trap Master'), pitch: L('敵を罠から罠へ飛ばす。\n空中でつなぐほど、威力も金も倍になる', 'Bat raiders from trap to trap.\nEach link doubles damage and gold'), unit: '',
    stages: [{ n: L('地下の宝物庫', 'The vault'), goal: L('5回の波から、宝を守りぬく', 'Guard the vault for 5 waves'), star: L('残った宝 5つで3つ星、3つで2つ星', '5 treasures left: 3 stars, 3 left: 2') }],
    help: [
      { s: 1, t: L('敵が上に来たら罠を押す。罠は勝手には動かない', 'Press a trap when foes are on it. Traps never fire alone'), icon: function (c) { icon(c, 'spring', 0, 4, 1); } },
      { s: 1, t: L('点線のとおりに飛ぶ。飛んだ先の罠を押すと連続', 'Foes fly along the dots. Press the next trap to link'), icon: function (c) { dotsIcon(c); } },
      { s: 1, t: L('つなぐほど威力と金が倍。壁のトゲも1つに数える', 'Each link doubles damage. Wall spikes count too'), icon: function (c) { K.text(c, '×2', 0, 0, 26, '#c46a00'); } },
      { s: 1, t: L('波の前に、罠を指で引いて置く。押すと向きが変わる', 'Between waves drag traps. Tap one to turn it'), icon: function (c) { icon(c, 'axe', 0, 2, 1); } },
      { s: 1, t: L('宝を盗まれても、上の出口までに倒せば戻る', 'Stop a thief before the exit to get it back'), icon: function (c) { treasure(c, 0, 0, 4, 1.9); } }]
  };
  G.reset = function () { G.demo = false; init(K.irnd(0, LAY.length - 1), Math.random() < 0.5); };
  function init(li, mir) {
    G.t = 0; G.uid = 0; G.en = []; G.tr = []; G.bits = []; G.coins = []; G.back = []; G.tre = [0, 0, 0, 0, 0]; G.gold = 0; G.best = 0; G.kills = 0; G.lost = 0; G.use = 0; G.combo = null; G.ts = 1; G.zm = null; G.ban = null; G.drag = null; G.lock = null; G.queue = []; G.tot = 0; G.dead = 0; G.mode = 'prep'; G.wv = 0; G.lnT = 0; G.spT = 0; G.nbw = 0; G.nblk = 0; G.hint = 0; G.qt = 0; G.prepT = 0; G.sto = -9;
    layout(li, mir); var a = K.shuffle(['crush', 'push', 'fire', 'spring']); G.give = [['drop', 'axe'], [a[0]], [a[1]], [a[2]], [a[3]]];
    var d = LAY[li].df; G.tr = (d || [['spring', 2, 1], ['axe', 1, 1]]).map(function (q) { return mk(q[0], q[1], G.mir ? -q[2] : q[2]); }); prep(0);
  }
  G.setup = function () { G.demo = true; init(0, false); demoSet(); };
  function demoSet() { G.demo = true; var o = LAY[0].demo || [['spring', 3, 1], ['axe', 1, 1], ['drop', 0, 1], ['axe', 5, -1]]; G.tr = o.map(function (q) { return mk(q[0], q[1], q[2]); }); plan(); G.mode = 'fight'; G.qt = 0; }
  // 題の画面のうしろ：罠が自動で決まっていく見せ場
  function auto() { var q = cues(); q.forEach(function (o) { if (o.w <= 0.02 && o.t.cd <= 0) fire(o.t); }); G.tr.forEach(function (t) { if (t.cd > 0 || t.ch < 3) return; var n = G.en.filter(function (e) { return e.st === 'walk' && inZone(t, e.x, e.y); }); if (n.length && t.sq.every(function (x) { return x === 'spike' || x.cd <= 0; })) { var m = n[0]; if (Math.abs(m.x - t.x) < 8) fire(t); } }); }
  G.idle = function (dt) { if (!G.demo) { step(dt); return; } G.qt += dt; if (G.qt > 0 && G.en.length < 9) { G.qt = -3.6; for (var i = 0; i < 2; i++) spawn(K.pick(['sol', 'sol', 'thief', 'knight', 'shield']), 40 + i * 20); } G.tre = [0, 0, 0, 0, 0]; G.en.forEach(function (e) { if (e.s > LEN - 90 && e.st === 'walk') e.dead = true; }); auto(); K.nums = []; step(dt); };
  G.toTitle = function () { G.setup(); };

  /* ---- 手本 ---- */
  G.guide = function () {
    init(0, false); G.give[0] = []; G.les = 1; G.mode = 'fight'; G.queue = []; G.qt = -99; G.tr = LAY[0].df.map(function (q) { return mk(q[0], q[1], q[2]); }); plan(); var a = G.tr[0], b = G.tr[1]; G.hold = a; [0, -17].forEach(function (o) { var e = spawn('sol', toS(a.y === 190 ? 0 : a.y === 320 ? 2 : 4, a.x) - 70 + o); e.les = 1; e.v = 46; });
    G.lock = function (t) { return G.les === 1 ? t === a && G.en.some(function (e) { return e.st === 'walk' && Math.abs(e.x - a.x) < 14; }) : G.les === 2 ? t === b && G.en.some(function (e) { return e.st === 'fly' && inZone(b, e.cx, e.cy); }) : false; };
    return [
      { say: L('敵が乗った！ バネ床を押す', 'They are on it! Press the spring'), y: 372, mark: function () { return null; }, hand: function () { return { k: 'tap', p: [[a.x, a.y - 2]] }; }, done: function () { return G.les >= 2; }, ok: L('飛んだ！ 点線のとおりに飛ぶ', 'They follow the dots!') },
      { say: L('来た！ 斧を押す', 'Here they come! Press the axe'), y: 372, hand: function () { return { k: 'tap', p: [[b.x, b.y - 30]] }; }, done: function () { return G.les >= 3; }, ok: L('3連！ つなぐほど倍になる', '3 links! Each one doubles') },
      { say: L('新しい罠を、光る丸へ引く', 'Drag the new trap to the glow'), y: 92, enter: function () { G.les = 4; G.lock = function () { return false; }; G.mode = 'prep'; G.en = []; G.qt = 0; prep(0); G.combo = null; G.nt = mk('spring', -1, -1); G.tr.push(G.nt); plan(); G.lesT = 2; }, hand: function () { var s = G.sl[G.lesT]; return { k: 'drag', p: [[40, 676], [s.x, s.y + 24]] }; }, done: function () { return G.tr.every(function (t) { return t.sl >= 0; }); }, ok: L('白い線＝まだつながらない', 'White line = no link yet') },
      { say: L('置いた罠を押して、向きを変える', 'Tap that trap to turn it around'), y: 92, enter: function () { G.flips = 0; }, hand: function () { return { k: 'tap', p: [[G.nt.x, G.nt.y - 4]] }; }, done: function () { return G.flips > 0; }, ok: L('金色の線＝つながる道', 'Gold line = a linked path'), last: 1 }];
  };
  G.onGuided = function () { var gone = G.tr; G.les = 0; G.lock = null; G.hold = null; G.gold = 0; G.best = 0; G.kills = 0; G.tre = [0, 0, 0, 0, 0]; G.tr = gone; G.tr.push(mk('drop', -1, 1)); G.tr.push(mk('axe', -1, 1)); G.top = plan(); say(L('残り2つも置いて「始める」', 'Place two more, then Start'), '#ffe08a', 4); };
  G.onGo = function () { G.les = 0; };

  /* ---- 指 ---- */
  function pickTrap(x, y, r) { var b = null, bd = r || 46; G.tr.forEach(function (t) { if (t.sl < 0) return; var dy = y < t.y - 62 ? t.y - 62 - y : y > t.y + 26 ? y - t.y - 26 : 0, d = Math.hypot((x - t.x) * 1.0, dy); if (d < bd) { bd = d; b = t; } }); return b; }
  function tray() { return G.tr.filter(function (t) { return t.sl < 0 && !(G.drag && G.drag.t === t && G.drag.mv); }); }
  function trayX(i) { return 40 + i * 66; }
  G.onDown = function (x, y) {
    if (G.mode === 'fight' || G.mode === 'clear') { var t = pickTrap(x, y); if (t && y < PY + 4) { if (G.mode === 'fight') fire(t); } return; }
    if (G.mode !== 'prep') return; var o = null; if (y > PY + 28) { var a = tray(), i = Math.round((x - 40) / 66); if (a[i] && Math.abs(x - trayX(i)) < 36) o = a[i]; } else o = pickTrap(x, y, 44); if (o) { G.drag = { t: o, x: x, y: y, sx: x, sy: y, mv: 0, from: o.sl, fd: o.d }; S.click(); }
  };
  G.onSecond = function (x, y) { if (G.mode === 'fight') { var t = pickTrap(x, y); if (t && y < PY + 4) fire(t); } };
  function dragSlot() { var d = G.drag; if (!d || !d.mv) return -1; var b = -1, bd = 58, py = d.y - (K.mouse ? 0 : 30); G.sl.forEach(function (s, i) { if (d.t.k === 'drop' && s.f === 3) return; var q = Math.min(Math.hypot(d.x - s.x, d.y - (s.y - 6)), Math.hypot(d.x - s.x, py - (s.y - 16))); if (q < bd) { bd = q; b = i; } }); return b; }
  G.onMove = function (x, y) { var d = G.drag; if (!d || G.mode !== 'prep') return; d.x = x; d.y = y; if (!d.mv && Math.hypot(x - d.sx, y - d.sy) > 9) { d.mv = 1; d.sc = slotScores(d.t); } if (d.mv) { var s = dragSlot(); if (s !== d.s) { d.s = s; if (s >= 0) S.tone(500 + s * 30, 0.04, 'triangle', 0.05); ghost(d); } } };
  // 引いている間：それぞれの置き場に置いた時の、いちばん長い連続の数
  function tryAt(t, s, d) { var o = G.tr.map(function (q) { return { q: q, sl: q.sl, d: q.d }; }), w = G.tr.filter(function (q) { return q.sl === s && q !== t; })[0], sl0 = t.sl; if (w) w.sl = sl0; t.sl = s; t.d = d; plan(); var n = 0; G.tr.forEach(function (q) { if (q.sl >= 0 && q.sq.indexOf(t) >= 0) n = Math.max(n, q.ch); }); o.forEach(function (q) { q.q.sl = q.sl; q.q.d = q.d; }); return n; }
  function slotScores(t) { var r = G.sl.map(function (s, i) { if (t.k === 'drop' && s.f === 3) return null; var a = tryAt(t, i, 1), b = tryAt(t, i, -1); return { n: Math.max(a, b), d: a === b ? t.d : a > b ? 1 : -1 }; }); plan(); return r; }
  function ghost(d) { var t = d.t, s = d.s; d.g = null; if (s === undefined || s < 0) return; var o = G.sl[s]; d.d = d.sc[s] ? (d.from === s ? d.fd : G.les ? -1 : d.sc[s].d) : t.d; d.g = { k: t.k, x: o.x, y: o.y, d: d.d, path: launchPath(t.k, o.x, o.y, d.d) }; if (d.g.path) d.g.path.ln = links(d.g.path, t, G.tr.filter(function (q) { return q !== t && q.sl !== s; })); }
  G.onUp = function (x, y) {
    var d = G.drag; G.drag = null; if (!d || G.mode !== 'prep') return; var t = d.t; if (!d.mv) { if (t.sl >= 0) { t.d = -t.d; t.turn = 0.25; G.flips = (G.flips || 0) + 1; S.swing(); G.top = plan(); } return; }
    G.drag = d; d.x = x; d.y = y; var s = dragSlot(); G.drag = null; if (s >= 0) { var w = G.tr.filter(function (q) { return q.sl === s && q !== t; })[0]; if (w) { if (w.k === 'drop' && t.sl >= 0 && G.sl[t.sl].f === 3) w.sl = -1; else w.sl = t.sl; } if (t.sl !== s && d.sc[s]) t.d = G.les ? -1 : d.sc[s].d; t.sl = s; t.pop = 0.3; S.clang(); K.puff(G.sl[s].x, G.sl[s].y - 4, 'rgba(210,205,220,.6)', 5, 70, 6, 0.4); } else if (y > PY) { t.sl = -1; S.click(); } else S.bad(); G.top = plan();
  };
  G.onCancel = function () { G.drag = null; };
  G.onKey = function (k) { if ((k === 'Enter' || k === ' ') && !K.gd) go(); };

  G.update = function (dt) {
    if (G.les === 1) { G.en.forEach(function (e) { if (e.st === 'walk') { var lim = toS(at(e.s).i, G.hold.x) + (e.id % 2 ? 6 : -8); if (e.s + 1 > lim) { e.s = lim; e.v = 0.01; } } if (e.st === 'fly') G.les = 2; }); }
    var ts = 1, q = G.mode === 'fight' ? cues() : [], i; G.cue = q;
    if (G.les === 2) { var on = G.en.some(function (e) { return e.st === 'fly' && inZone(G.tr[1], e.cx, e.cy); }); if (G.en.some(function (e) { return e.n >= 2; })) G.les = 2.5; else if (on) ts = G.en[0].pi > (G.en[0].ln[0].a + G.en[0].ln[0].b) / 2 - 2 ? 0.0001 : 0.3; }
    else if (G.les === 2.5) { if (!G.en.length || G.en.every(function (e) { return e.dead || e.n >= 3 && e.st === 'stuck'; })) G.les = 3; } else if (G.mode === 'fight') for (i = 0; i < q.length; i++) if (q[i].w < 0.3 && (q[i].e.n >= 1)) ts = Math.min(ts, 0.5);
    G.ts += (ts - G.ts) * Math.min(1, dt * (ts < G.ts ? 16 : 9)); if (ts < 0.001) G.ts = 0.0001; var d = dt * G.ts; step(d); if (G.ban) { G.ban.t += dt; if (G.ban.t > G.ban.d) G.ban = null; } G.mt += dt; G.tr.forEach(function (t) { if (t.turn > 0) t.turn -= dt; }); if (G.mode === 'prep') G.prepT += dt;
    if (G.les) return;
    if (G.mode === 'fight') { if (!left()) { over(false); return; } if (!G.queue.length && !G.en.length && !G.back.length) { G.mode = 'clear'; G.mt = 0; var b = 100 * left() * (G.wv + 1); G.gold += b; if (G.wv < 4) { say(L((G.wv + 1) + '波を しのいだ！ +' + b, 'Wave ' + (G.wv + 1) + ' held! +' + b), '#aef0b0', 1.7); S.win(); } } }
    else if (G.mode === 'clear' && G.mt > (G.wv < 4 ? 1.8 : 1.2)) { if (G.wv >= 4) over(true); else prep(G.wv + 1); }
  };
  function over(win) { var l = left(), sc = G.gold + (win ? l * 1000 : 0); K.end({ win: win, stars: l >= 5 ? 3 : l >= 3 ? 2 : 1, title: win ? (l >= 5 ? L('宝を守りきった！', 'Not one coin lost!') : L('地下を守りぬいた！', 'The vault stands!')) : L('宝を全部とられた…', 'The vault is empty…'), sub: win ? L('最高 ' + G.best + '連の罠さばき', 'Best chain: ' + G.best) : L((G.wv + 1) + '波まで持ちこたえた。残りの敵は ' + (G.tot - G.dead) + '人だった', 'Fell in wave ' + (G.wv + 1) + ', ' + (G.tot - G.dead) + ' raiders left'), score: sc, lines: [[L('最高の連続', 'Longest chain'), G.best + L('連', '')], [L('倒した敵', 'Raiders beaten'), G.kills + L('人', '')], [L('残った宝', 'Treasures kept'), l + L('つ', '') + (win ? '  +' + (l * 1000).toLocaleString() : '')]], tip: K.pick(win ? [L('敵が2〜3人かたまった所で押すと、金がまとめて入る', 'Wait for a cluster of foes, then press'), L('大男は、飛ばした敵をぶつけるとふらつく', 'Throw foes at the giant to daze him')] : [L('はじめの1発は、線が金色の罠から。次の輪が縮んだら押す', 'Start from a gold-line trap, press as the ring closes'), L('つながりが作れない時は、罠の向きを変えてみる', 'No gold line? Turn a trap around'), L('宝を持った敵は上へもどる。通り道の罠で取り返せる', 'Carriers walk back up. Catch them on the way')]) }); }

  /* ---- 絵：人 ---- */
  // 横向き（右向き）の人。足元が (0,0)。f 0〜3 歩き、4 飛んでいる
  function body(c, k, f) {
    var air = f === 4, sw = air ? 0 : [1, 0, -1, 0][f] * 7, up = f === 1 || f === 3 ? -1.4 : 0, w = k === 'knight' ? 1.22 : k === 'shield' ? 1.1 : k === 'boss' ? 1.35 : 1, col = { sol: '#d9402f', thief: '#8e55dc', shield: '#e08a2c', knight: '#dfe6ef', boss: '#c98a5e' }[k], B = A.hex(col), leg = { sol: '#5b4a42', thief: '#4a3a66', shield: '#6b4a34', knight: '#a4afbe', boss: '#5a4436' }[k], g; c.lineCap = 'round'; c.lineJoin = 'round';
    function limb(pts, lw, cl) { c.strokeStyle = cl; c.lineWidth = lw; c.beginPath(); c.moveTo(pts[0], pts[1]); if (pts.length > 4) c.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]); else c.lineTo(pts[2], pts[3]); c.stroke(); }
    var dk = A.css2(leg, 0.7), boot = k === 'knight' ? '#7d8998' : '#33241c';
    if (air) { limb([-3, -15, -11, -14, -13, -5], 6 * w, dk); limb([-13, -5, -17, -4], 5.4, boot); limb([3, -15, 12, -13, 13, -3], 6 * w, leg); limb([13, -3, 17, -5], 5.4, boot); }
    else { limb([-2 * w, -15, -2 - sw * 0.5, -8, -2 - sw, -2.6], 6 * w, dk); limb([-3 - sw, -2, 2 - sw, -2], 4.6, A.css2(boot, 0.8)); limb([2 * w, -15, 3 + sw * 0.7, -8, 2 + sw, -2.6], 6 * w, leg); limb([1 + sw, -2, 6.5 + sw, -2], 4.8, boot); }
    c.save(); c.translate(0, up); if (k === 'thief' && !air) { c.translate(3, 1); c.rotate(0.2); }
    // うしろの腕
    var sl = { sol: '#98a3b2', thief: '#6b3db2', shield: '#8a94a3', knight: '#97a3b3', boss: '#b27850' }[k]; if (air) limb([-6 * w, -27, -15, -30, -17, -37], 5 * w, A.css2(sl, 0.75)); else limb([-5 * w, -27, -10 * w, -21, -7 * w + sw * 0.4, -16], 5 * w, A.css2(sl, 0.75));
    if (k === 'thief') { c.fillStyle = '#5c3a9a'; c.beginPath(); c.moveTo(-3, -31); c.quadraticCurveTo(-15, -24, -14 - sw * 0.4, -9); c.lineTo(-2, -13); c.closePath(); c.fill(); }
    if (k === 'sol' || k === 'shield') { c.fillStyle = A.css2(col, 0.66); c.beginPath(); c.moveTo(-6, -29); c.quadraticCurveTo(-13, -20, -11 - sw * 0.3, -9); c.lineTo(-3, -12); c.closePath(); c.fill(); }
    // 胴
    g = c.createLinearGradient(-9 * w, -28, 9 * w, -12); g.addColorStop(0, A.css(A.mul(B, 0.72))); g.addColorStop(0.55, A.css(A.mix(B, [255, 255, 255], k === 'knight' ? 0.7 : 0.18))); g.addColorStop(1, A.css(A.mul(B, 0.82))); c.fillStyle = g; c.beginPath(); c.moveTo(-6 * w, -30); c.quadraticCurveTo(0, -32, 6.4 * w, -29); c.quadraticCurveTo(9.4 * w, -22, 7.4 * w, -12); c.quadraticCurveTo(0, -9.5, -7.6 * w, -12); c.quadraticCurveTo(-8.6 * w, -23, -6 * w, -30); c.closePath(); c.fill();
    if (k === 'knight') { c.strokeStyle = 'rgba(70,82,100,.75)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(2, -30); c.quadraticCurveTo(5, -22, 2, -12); c.moveTo(-8, -20); c.quadraticCurveTo(0, -17, 9, -20); c.moveTo(-8.6, -15); c.quadraticCurveTo(0, -12, 9, -15); c.stroke(); c.fillStyle = '#d9402f'; c.beginPath(); c.moveTo(-9, -14); c.lineTo(9, -14); c.lineTo(8, -7); c.lineTo(3, -10); c.lineTo(-1, -6.5); c.lineTo(-5, -10); c.lineTo(-9, -7); c.closePath(); c.fill(); }
    else if (k === 'boss') { c.fillStyle = '#7a3a2a'; c.beginPath(); c.moveTo(-10, -17); c.lineTo(10, -17); c.lineTo(11, -7); c.lineTo(-11, -7); c.closePath(); c.fill(); c.strokeStyle = '#4a2a1c'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(-9, -29); c.lineTo(8, -16); c.stroke(); c.strokeStyle = 'rgba(90,50,30,.5)'; c.lineWidth = 1; c.beginPath(); c.moveTo(-2, -25); c.quadraticCurveTo(4, -22, 8, -25); c.stroke(); c.fillStyle = '#d8a83a'; c.beginPath(); c.arc(3, -16.5, 2.8, 0, 6.283); c.fill(); }
    else { c.fillStyle = k === 'thief' ? '#c9973f' : '#3e2c20'; c.fillRect(-7.6 * w, -17, 15.2 * w, 3); c.fillStyle = '#ecca62'; c.fillRect(1.5, -17.4, 3.6, 3.8); if (k !== 'thief') { c.fillStyle = 'rgba(255,240,210,.9)'; c.beginPath(); c.moveTo(3, -28); c.lineTo(6.4, -24); c.lineTo(3, -19.6); c.lineTo(-0.4, -24); c.closePath(); c.fill(); } }
    // 頭
    var hy = -37.5, hx = k === 'boss' ? 2.6 : 1.8, r = k === 'boss' ? 6.4 : 7.4, sk = k === 'boss' ? '#dc9c70' : '#f0c39c'; g = c.createRadialGradient(hx + 1, hy - 3, 1, hx, hy, r + 1.5); g.addColorStop(0, '#fbe0c4'); g.addColorStop(0.55, sk); g.addColorStop(1, A.css2(sk, 0.7)); c.fillStyle = g; c.beginPath(); c.ellipse(hx, hy, r, r * 1.04, 0, 0, 6.283); c.fill();
    if (k !== 'knight') { c.fillStyle = '#231814'; if (air) { c.strokeStyle = '#231814'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(hx + 1, hy - 1.6); c.lineTo(hx + 3.4, hy + 0.8); c.moveTo(hx + 3.4, hy - 1.6); c.lineTo(hx + 1, hy + 0.8); c.stroke(); c.beginPath(); c.ellipse(hx + 4, hy + 4, 1.5, 2, 0, 0, 6.283); c.fill(); } else { var ey = k === 'thief' ? hy - 0.2 : hy + 2.4; c.beginPath(); c.ellipse(hx + 2.4, ey, 1.1, 1.6, 0, 0, 6.283); c.ellipse(hx + 5.6, ey, 1, 1.5, 0, 0, 6.283); c.fill(); } }
    if (k === 'sol' || k === 'shield') { g = c.createLinearGradient(-6, hy - 9, 9, hy); g.addColorStop(0, '#8792a3'); g.addColorStop(0.55, '#f2f6fa'); g.addColorStop(1, '#8a96a6'); c.fillStyle = g; c.beginPath(); c.arc(hx, hy - 1.6, 8, Math.PI, 0); c.closePath(); c.fill(); if (k === 'sol') { c.beginPath(); c.ellipse(hx + 0.6, hy - 1.8, 11, 2.3, 0.04, 0, 6.283); c.fill(); } else { c.fillStyle = '#77839a'; c.fillRect(hx - 8, hy - 2, 16.6, 2.4); c.fillStyle = '#e08a2c'; c.beginPath(); c.moveTo(hx - 2, hy - 9); c.quadraticCurveTo(hx - 11, hy - 14, hx - 13, hy - 5); c.quadraticCurveTo(hx - 7, hy - 8, hx - 2, hy - 7); c.fill(); } }
    if (k === 'thief') { g = c.createLinearGradient(-8, hy - 8, 9, hy + 6); g.addColorStop(0, '#6a3cb0'); g.addColorStop(0.6, '#a673ee'); g.addColorStop(1, '#6a3cb0'); c.fillStyle = g; c.beginPath(); c.moveTo(-7, hy + 8); c.quadraticCurveTo(-13, hy - 9, 2, hy - 10.6); c.quadraticCurveTo(10, hy - 10, 10, hy - 3); c.quadraticCurveTo(5, hy - 5, 1.6, hy - 3); c.quadraticCurveTo(-1.6, hy + 1, 1, hy + 7.6); c.closePath(); c.fill(); c.fillStyle = '#33224f'; c.beginPath(); c.moveTo(0.4, hy + 1.8); c.lineTo(9, hy + 1.4); c.quadraticCurveTo(8.6, hy + 7, 3, hy + 7.4); c.closePath(); c.fill(); }
    if (k === 'knight') { g = c.createLinearGradient(-7, hy - 9, 10, hy + 6); g.addColorStop(0, '#8d99aa'); g.addColorStop(0.55, '#ffffff'); g.addColorStop(1, '#8b97a7'); c.fillStyle = g; c.beginPath(); c.moveTo(-6.6, hy + 7); c.quadraticCurveTo(-9, hy - 9.6, 2, hy - 9.8); c.quadraticCurveTo(11.4, hy - 9, 10.6, hy + 1); c.lineTo(8, hy + 7.6); c.closePath(); c.fill(); c.strokeStyle = '#1c222e'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(2, hy - 0.6); c.lineTo(10, hy - 0.6); c.stroke(); c.lineWidth = 1; c.beginPath(); c.moveTo(6, hy + 2); c.lineTo(6, hy + 6); c.moveTo(8.4, hy + 2); c.lineTo(8, hy + 5); c.stroke(); c.fillStyle = '#e8432f'; c.beginPath(); c.moveTo(3, hy - 9); c.quadraticCurveTo(-3, hy - 20, -14, hy - 11); c.quadraticCurveTo(-12, hy - 5, -9, hy - 2); c.quadraticCurveTo(-6, hy - 9, 3, hy - 9); c.fill(); }
    if (k === 'boss') { c.fillStyle = '#5a2f1c'; c.beginPath(); c.ellipse(hx + 2.4, hy + 6.6, 5, 4, 0, 0, 6.283); c.fill(); c.save(); c.translate(0, -1.6); g = c.createLinearGradient(-6, hy - 8, 9, hy); g.addColorStop(0, '#4c5666'); g.addColorStop(0.5, '#b8c3d0'); g.addColorStop(1, '#566070'); c.fillStyle = g; c.beginPath(); c.arc(hx, hy - 1.4, 7, Math.PI, 0); c.lineTo(hx + 7, hy); c.lineTo(hx - 7, hy); c.closePath(); c.fill(); c.fillStyle = '#f3e7cb'; c.beginPath(); c.moveTo(hx - 5, hy - 5); c.quadraticCurveTo(hx - 13, hy - 6, hx - 11, hy - 14); c.quadraticCurveTo(hx - 7, hy - 9, hx - 2, hy - 8); c.moveTo(hx + 5, hy - 5); c.quadraticCurveTo(hx + 14, hy - 6, hx + 12, hy - 14); c.quadraticCurveTo(hx + 8, hy - 9, hx + 2, hy - 8); c.fill(); c.restore(); }
    // 手前の腕と持ち物
    if (air) { limb([6 * w, -27, 15, -28, 19, -36], 5.2 * w, sl); c.fillStyle = sk; c.beginPath(); c.arc(19, -37, 2.8, 0, 6.283); c.fill(); }
    else if (k === 'sol') { limb([5, -27, 10, -21, 13, -23], 5.2, sl); c.save(); c.translate(13, -23); c.rotate(0.42); c.fillStyle = '#6b4a2c'; c.fillRect(-1.6, -3, 3.2, 8); c.fillStyle = '#d8ac3c'; c.fillRect(-5, -4.6, 10, 2.6); g = c.createLinearGradient(-2, 0, 3, 0); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#93a1b3'); c.fillStyle = g; c.beginPath(); c.moveTo(-2, -4.6); c.lineTo(-1.8, -19); c.lineTo(0, -23); c.lineTo(1.8, -19); c.lineTo(2, -4.6); c.closePath(); c.fill(); c.restore(); }
    else if (k === 'thief') { limb([4, -26, 9, -20, 13, -21], 4.6, sl); c.fillStyle = '#e6edf5'; c.beginPath(); c.moveTo(13, -23.4); c.lineTo(23, -23.6); c.lineTo(13, -19.6); c.closePath(); c.fill(); c.fillStyle = '#3a2a20'; c.fillRect(10, -23, 4, 3.6); }
    else if (k === 'knight') { limb([7, -27, 13, -22, 12, -17], 6.4, '#c3ccd8'); c.save(); c.translate(13, -17); c.rotate(0.36); c.fillStyle = '#4a3222'; c.fillRect(-1.8, -4, 3.6, 10); c.fillStyle = '#d8ac3c'; c.fillRect(-7, -6, 14, 3); g = c.createLinearGradient(-3, 0, 3, 0); g.addColorStop(0, '#fff'); g.addColorStop(1, '#8f9db0'); c.fillStyle = g; c.beginPath(); c.moveTo(-2.8, -6); c.lineTo(-2.4, -26); c.lineTo(0, -31); c.lineTo(2.4, -26); c.lineTo(2.8, -6); c.closePath(); c.fill(); c.restore(); }
    else if (k === 'boss') { limb([8, -27, 16, -23, 15, -16], 7.6, '#cf9066'); c.save(); c.translate(15, -16); c.rotate(0.28); g = c.createLinearGradient(-5, 0, 5, 0); g.addColorStop(0, '#6b4526'); g.addColorStop(0.5, '#a8743f'); g.addColorStop(1, '#5d3a1e'); c.fillStyle = g; c.beginPath(); c.moveTo(-1.8, 5); c.lineTo(-5, -20); c.quadraticCurveTo(0, -25, 5, -20); c.lineTo(1.8, 5); c.closePath(); c.fill(); c.fillStyle = '#dfe5ec'; [[-6, -18], [6, -18], [-5.4, -11], [5.4, -11], [0, -21]].forEach(function (p) { c.beginPath(); c.arc(p[0], p[1], 1.6, 0, 6.283); c.fill(); }); c.restore(); }
    if (k === 'shield') { c.save(); c.translate(air ? 16 : 11, air ? -30 : -18.5); if (air) c.rotate(0.5); limb([-6, -5, -1, 0], 5, sl); g = c.createLinearGradient(-6, 0, 7, 0); g.addColorStop(0, '#6f7c92'); g.addColorStop(0.45, '#eef3f8'); g.addColorStop(1, '#8a97aa'); c.fillStyle = g; c.beginPath(); c.moveTo(-5, -17); c.quadraticCurveTo(2, -20, 7, -16); c.lineTo(7, 9); c.quadraticCurveTo(3, 16, 0, 17); c.quadraticCurveTo(-4, 14, -5, 8); c.closePath(); c.fill(); c.fillStyle = '#e08a2c'; c.beginPath(); c.moveTo(-3, -13.6); c.quadraticCurveTo(1.6, -16, 5, -13); c.lineTo(5, 7.4); c.quadraticCurveTo(2, 12, 0, 13); c.quadraticCurveTo(-2.4, 11, -3, 7); c.closePath(); c.fill(); c.fillStyle = '#fff3d6'; c.beginPath(); c.arc(1, -1, 3.4, 0, 6.283); c.fill(); c.restore(); }
    c.restore();
  }
  function manSpr(k, f) { return k === 'boss' ? K.spr('tr-boss' + f, 150, 176, function (c) { c.translate(0, 38); c.scale(1.72, 1.72); body(c, k, f); }, '#fff0cc', 1.5) : K.spr('tr-' + k + f, 66, 84, function (c) { c.translate(0, 21); body(c, k, f); }, '#fff0cc', 1.15); }
  function treasure(c, x, y, i, s) {
    K.stamp(c, K.spr('trz' + i, 30, 30, function (c) {
      var g = c.createLinearGradient(-9, -9, 9, 9); g.addColorStop(0, '#fff3b0'); g.addColorStop(0.5, '#ffc83a'); g.addColorStop(1, '#c07a12'); c.fillStyle = g; c.lineJoin = 'round';
      if (i === 0) { c.beginPath(); c.moveTo(-9, 7); c.lineTo(-10, -5); c.lineTo(-5, 0); c.lineTo(0, -8); c.lineTo(5, 0); c.lineTo(10, -5); c.lineTo(9, 7); c.closePath(); c.fill(); c.fillStyle = '#e8364a'; c.beginPath(); c.arc(0, 3, 2.2, 0, 6.283); c.fill(); c.fillStyle = '#3fb2ff'; c.beginPath(); c.arc(-5.6, 3.6, 1.5, 0, 6.283); c.arc(5.6, 3.6, 1.5, 0, 6.283); c.fill(); }
      else if (i === 1) { c.beginPath(); c.moveTo(-8, -9); c.lineTo(8, -9); c.quadraticCurveTo(8, 1, 2, 2); c.lineTo(2, 6); c.lineTo(6, 9); c.lineTo(-6, 9); c.lineTo(-2, 6); c.lineTo(-2, 2); c.quadraticCurveTo(-8, 1, -8, -9); c.fill(); c.fillStyle = '#36c56b'; c.beginPath(); c.arc(0, -4, 2.4, 0, 6.283); c.fill(); }
      else if (i === 2) { c.fillStyle = '#35b9ff'; c.beginPath(); c.moveTo(-5, -8); c.lineTo(5, -8); c.lineTo(10, -2); c.lineTo(0, 10); c.lineTo(-10, -2); c.closePath(); c.fill(); c.fillStyle = '#b9ecff'; c.beginPath(); c.moveTo(-5, -8); c.lineTo(0, -2); c.lineTo(-10, -2); c.closePath(); c.fill(); c.fillStyle = '#7fd6ff'; c.beginPath(); c.moveTo(0, -2); c.lineTo(5, -8); c.lineTo(10, -2); c.closePath(); c.fill(); }
      else if (i === 3) { c.beginPath(); c.ellipse(0, 1, 8, 9, 0, 0, 6.283); c.fill(); c.fillStyle = '#fff7c8'; c.beginPath(); c.ellipse(-2.6, -3, 2.4, 3.4, 0.4, 0, 6.283); c.fill(); c.strokeStyle = '#b26a10'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-7.6, 1); c.quadraticCurveTo(0, 5, 7.6, 1); c.stroke(); c.fillStyle = '#ffdc62'; c.fillRect(-4, -10.5, 8, 3); }
      else { c.fillStyle = '#9a5a2a'; K.rr(c, -10, -3, 20, 11, 2); c.fill(); c.fillStyle = '#b9743a'; c.beginPath(); c.moveTo(-10, -2); c.quadraticCurveTo(-10, -9, 0, -9); c.quadraticCurveTo(10, -9, 10, -2); c.closePath(); c.fill(); c.fillStyle = g; c.fillRect(-10, -3, 20, 2.4); c.fillRect(-2.4, -5, 4.8, 7); c.fillRect(-10, -7, 2.4, 15); c.fillRect(7.6, -7, 2.4, 15); }
    }, '#2a1a08', 1.2), x, y, s || 1);
  }

  /* ---- 絵：罠（右向き d=1 で描く） ---- */
  function steel(c, x0, y0, x1, y1) { var g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, '#6d7a8c'); g.addColorStop(0.35, '#e9f0f7'); g.addColorStop(0.6, '#aebac9'); g.addColorStop(1, '#5d697a'); return g; }
  function brass(c, x0, y0, x1, y1) { var g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, '#ffe59a'); g.addColorStop(0.5, '#e2a838'); g.addColorStop(1, '#96601a'); return g; }
  var SP = {
    plate: function () { return K.spr('tp-plate', 64, 20, function (c) { c.fillStyle = brass(c, 0, -6, 0, 6); K.rr(c, -26, -5, 52, 9, 4); c.fill(); c.fillStyle = '#7a3d12'; for (var i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-12 + i * 11, -3.4); c.lineTo(-5 + i * 11, -0.4); c.lineTo(-12 + i * 11, 2.6); c.closePath(); c.fill(); } }, '#1b1420', 1.4); },
    blade: function () { return K.spr('tp-blade', 80, 52, function (c) { c.fillStyle = steel(c, -30, 0, 30, 0); c.beginPath(); c.moveTo(-7, -16); c.lineTo(7, -16); c.quadraticCurveTo(12, -6, 32, -10); c.quadraticCurveTo(30, 16, 0, 20); c.quadraticCurveTo(-30, 16, -32, -10); c.quadraticCurveTo(-12, -6, -7, -16); c.closePath(); c.fill(); c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(-31, -8); c.quadraticCurveTo(-28, 15, 0, 18.6); c.quadraticCurveTo(28, 15, 31, -8); c.stroke(); c.fillStyle = brass(c, 0, -20, 0, -6); K.rr(c, -8, -21, 16, 13, 3); c.fill(); c.fillStyle = '#c23a2c'; c.beginPath(); c.arc(0, 0, 4, 0, 6.283); c.fill(); }, '#191521', 1.4); },
    block: function () { return K.spr('tp-block', 76, 54, function (c) { var g = c.createLinearGradient(0, -20, 0, 18); g.addColorStop(0, '#c6bfcb'); g.addColorStop(1, '#7c7688'); c.fillStyle = g; K.rr(c, -31, -20, 62, 32, 4); c.fill(); c.strokeStyle = 'rgba(40,34,52,.35)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-31, -4); c.lineTo(31, -4); c.moveTo(-10, -20); c.lineTo(-10, -4); c.moveTo(12, -4); c.lineTo(12, 12); c.stroke(); c.fillStyle = steel(c, -31, 0, 31, 0); c.fillRect(-32, 9, 64, 6); c.beginPath(); for (var i = 0; i < 6; i++) { c.moveTo(-30 + i * 10, 14); c.lineTo(-25 + i * 10, 21); c.lineTo(-20 + i * 10, 14); } c.fill(); c.fillStyle = brass(c, 0, -22, 0, -12); c.fillRect(-26, -22, 8, 34); c.fillRect(18, -22, 8, 34); }, '#191521', 1.4); },
    ram: function () { return K.spr('tp-ram', 40, 66, function (c) { var g = c.createLinearGradient(-8, 0, 10, 0); g.addColorStop(0, '#7c5430'); g.addColorStop(0.5, '#b98549'); g.addColorStop(1, '#8a5c32'); c.fillStyle = g; K.rr(c, -9, -25, 18, 50, 3); c.fill(); c.strokeStyle = 'rgba(60,34,14,.5)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-3, -25); c.lineTo(-3, 25); c.moveTo(3, -25); c.lineTo(3, 25); c.stroke(); c.fillStyle = steel(c, 0, -20, 0, 20); c.fillRect(-10, -21, 20, 6); c.fillRect(-10, 15, 20, 6); c.fillRect(8, -25, 5, 50); c.fillStyle = '#e6edf4'; for (var i = 0; i < 4; i++) { c.beginPath(); c.moveTo(12, -19 + i * 11); c.lineTo(17, -15.5 + i * 11); c.lineTo(12, -12 + i * 11); c.fill(); } }, '#191521', 1.4); },
    mouth: function () { return K.spr('tp-mouth', 60, 56, function (c) { c.fillStyle = brass(c, -14, -18, 12, 18); c.beginPath(); c.moveTo(-18, -12); c.quadraticCurveTo(-10, -22, 4, -17); c.lineTo(16, -9); c.lineTo(18, -3); c.lineTo(7, -1); c.lineTo(7, 5); c.lineTo(16, 7); c.lineTo(11, 14); c.quadraticCurveTo(-4, 20, -18, 13); c.quadraticCurveTo(-24, 0, -18, -12); c.fill(); c.fillStyle = '#5a1c10'; c.beginPath(); c.moveTo(18, -3); c.lineTo(4, -2); c.lineTo(4, 5.6); c.lineTo(16, 7); c.closePath(); c.fill(); c.fillStyle = '#fff3d0'; c.beginPath(); c.moveTo(9, -2.6); c.lineTo(11, 2); c.lineTo(13, -2.8); c.moveTo(14, -3); c.lineTo(15.6, 1); c.lineTo(17, -3); c.fill(); c.fillStyle = '#ff5a2a'; c.beginPath(); c.arc(2, -10, 3, 0, 6.283); c.fill(); c.fillStyle = '#2a0f08'; c.beginPath(); c.arc(3, -10, 1.3, 0, 6.283); c.fill(); c.strokeStyle = 'rgba(110,60,10,.7)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-13, -12); c.quadraticCurveTo(-8, 0, -13, 11); c.moveTo(-8, -13); c.quadraticCurveTo(-3, 0, -8, 12); c.stroke(); }, '#191521', 1.4); },
    leaf: function () { return K.spr('tp-leaf', 36, 14, function (c) { var g = c.createLinearGradient(0, -4, 0, 4); g.addColorStop(0, '#c98f54'); g.addColorStop(1, '#7d4f28'); c.fillStyle = g; c.fillRect(-13, -4, 26, 8); c.strokeStyle = 'rgba(60,30,10,.5)'; c.lineWidth = 1; c.beginPath(); c.moveTo(-13, 0); c.lineTo(13, 0); c.stroke(); c.fillStyle = '#5c6675'; c.fillRect(-10, -4.6, 4, 9.2); c.fillRect(6, -4.6, 4, 9.2); }, '#191521', 1.3); }
  };
  // 罠の印（札・置き場の丸の中）。±20 くらい
  function icon(c, k, x, y, s) {
    K.stamp(c, K.spr('ti-' + k, 48, 48, function (c) {
      c.lineCap = 'round'; c.lineJoin = 'round';
      if (k === 'spring') { c.strokeStyle = '#d6dee8'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(-9, 14); for (var i = 0; i < 4; i++) c.lineTo(i % 2 ? -9 : 9, 10 - i * 5); c.stroke(); c.fillStyle = brass(c, 0, -14, 0, -6); K.rr(c, -15, -13, 30, 7, 3); c.fill(); c.fillStyle = '#8b5a1c'; K.rr(c, -14, 13, 28, 5, 2); c.fill(); }
      else if (k === 'axe') { c.save(); c.rotate(-0.5); c.fillStyle = '#9a6a3a'; c.fillRect(-2.2, -20, 4.4, 24); c.fillStyle = steel(c, -16, 0, 16, 0); c.beginPath(); c.moveTo(-4, 1); c.lineTo(4, 1); c.quadraticCurveTo(8, 6, 17, 3); c.quadraticCurveTo(15, 17, 0, 19); c.quadraticCurveTo(-15, 17, -17, 3); c.quadraticCurveTo(-8, 6, -4, 1); c.fill(); c.restore(); }
      else if (k === 'drop') { c.fillStyle = '#20151c'; c.fillRect(-15, -8, 30, 10); c.save(); c.translate(-15, -7); c.rotate(1.05); c.fillStyle = '#c08a50'; c.fillRect(0, -3, 16, 6); c.restore(); c.save(); c.translate(15, -7); c.rotate(2.09); c.fillStyle = '#a8743f'; c.fillRect(0, -3, 16, 6); c.restore(); c.fillStyle = '#ffd34a'; c.beginPath(); c.moveTo(-6, 9); c.lineTo(6, 9); c.lineTo(0, 17); c.closePath(); c.fill(); c.fillRect(-2.4, 1, 4.8, 9); }
      else if (k === 'push') { c.fillStyle = '#b98549'; K.rr(c, -14, -15, 11, 30, 2); c.fill(); c.fillStyle = steel(c, 0, -15, 0, 15); c.fillRect(-4, -15, 4, 30); c.fillStyle = '#ffd34a'; c.beginPath(); c.moveTo(4, -5); c.lineTo(9, -5); c.lineTo(9, -10); c.lineTo(18, 0); c.lineTo(9, 10); c.lineTo(9, 5); c.lineTo(4, 5); c.closePath(); c.fill(); }
      else if (k === 'crush') { c.strokeStyle = '#d6dee8'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-8, -19); c.lineTo(-8, -10); c.moveTo(8, -19); c.lineTo(8, -10); c.stroke(); var g = c.createLinearGradient(0, -10, 0, 6); g.addColorStop(0, '#d2ccd8'); g.addColorStop(1, '#827c8e'); c.fillStyle = g; K.rr(c, -16, -11, 32, 16, 3); c.fill(); c.fillStyle = '#e6edf4'; c.beginPath(); for (i = 0; i < 4; i++) { c.moveTo(-16 + i * 8, 5); c.lineTo(-12 + i * 8, 13); c.lineTo(-8 + i * 8, 5); } c.fill(); }
      else { c.fillStyle = '#ff7a26'; c.beginPath(); c.moveTo(0, -18); c.quadraticCurveTo(4, -8, 10, -4); c.quadraticCurveTo(16, 8, 7, 15); c.quadraticCurveTo(0, 19, -7, 15); c.quadraticCurveTo(-16, 8, -9, -3); c.quadraticCurveTo(-6, -2, -5, 2); c.quadraticCurveTo(-5, -10, 0, -18); c.fill(); c.fillStyle = '#ffe07a'; c.beginPath(); c.moveTo(1, -3); c.quadraticCurveTo(8, 6, 4, 12); c.quadraticCurveTo(0, 15, -4, 12); c.quadraticCurveTo(-8, 6, 1, -3); c.fill(); }
    }, '#191521', 1.4), x, y, s || 1);
  }
  function dotsIcon(c) { c.fillStyle = '#ffb81e'; for (var i = 0; i < 9; i++) { var u = i / 8; c.beginPath(); c.arc(-24 + 48 * u, 16 - 110 * u * (1 - u), 2.8, 0, 6.283); c.fill(); } }
  function ez(u) { return u < 0 ? 0 : u > 1 ? 1 : 1 - (1 - u) * (1 - u); }
  // 罠の姿。back=true は敵のうしろに描く部分
  function drawTrap(c, t, back, a) {
    var x = t.x, y = t.y, d = t.d, an = t.an, k = t.k; if (t.turn > 0) d *= Math.max(0.15, Math.abs(1 - t.turn * 6)); c.save(); if (a !== undefined) c.globalAlpha = a; c.translate(x, y); c.scale(d, 1);
    if (k === 'spring') {
      var h = an < 0.07 ? an / 0.07 * 38 : an < 0.5 ? 38 * Math.exp(-(an - 0.07) * 6) * Math.abs(Math.cos((an - 0.07) * 22)) : 0; if (back) { c.fillStyle = '#17131f'; K.rr(c, -29, 1, 58, 10, 3); c.fill(); if (h > 3) { c.strokeStyle = '#14101a'; c.lineWidth = 6; coil(c, h); c.stroke(); c.strokeStyle = '#dfe7f0'; c.lineWidth = 3; coil(c, h); c.stroke(); } } else { c.translate(0, 1 - h); c.rotate(h > 3 ? 0.13 : 0); K.stamp(c, SP.plate(), 0, 0, 1); }
    } else if (k === 'axe') {
      var ar = -1.12, an2 = an < 0.2 ? -1.12 + 2.3 * ez(an / 0.2) : an < 0.55 ? 1.18 - 0.25 * Math.sin((an - 0.2) * 9) : ar + (1.0 - ar) * Math.max(0, 1 - ez((an - 0.55) / 1.2)); if (an > 1.75) an2 = ar + Math.sin(K.t * 1.3 + x) * 0.025; if (back) { c.fillStyle = '#3a3546'; K.rr(c, -14, -119, 28, 9, 3); c.fill(); c.fillStyle = brass(c, 0, -116, 0, -104); c.beginPath(); c.arc(0, -110, 6, 0, 6.283); c.fill(); return c.restore(); }
      c.translate(0, -110); if (an < 0.24) { c.save(); c.globalAlpha *= 0.4; c.fillStyle = '#e8f1fa'; c.beginPath(); c.arc(0, 0, 96, 1.571 - an2, 1.571 - Math.max(-1.12, an2 - 1.3), false); c.arc(0, 0, 58, 1.571 - Math.max(-1.12, an2 - 1.3), 1.571 - an2, true); c.closePath(); c.fill(); c.restore(); } c.rotate(-an2); c.strokeStyle = '#17131f'; c.lineWidth = 7; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 64); c.stroke(); c.strokeStyle = '#a9743f'; c.lineWidth = 4.4; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 64); c.stroke(); K.stamp(c, SP.blade(), 0, 76, 0.86);
    } else if (k === 'drop') {
      var o = an < 0.1 ? an / 0.1 : an < 0.6 ? 1 : Math.max(0, 1 - (an - 0.6) / 0.4); if (back) { c.fillStyle = '#0e0b14'; c.fillRect(-29, 0, 58, 15); return c.restore(); } [-1, 1].forEach(function (q) { c.save(); c.translate(q * 28, 4); c.rotate(q > 0 ? -o * 1.45 : o * 1.45); K.stamp(c, SP.leaf(), -q * 14, 0, 1); c.restore(); });
    } else if (k === 'push') {
      var pp = an < 0.13 ? ez(an / 0.13) : an < 0.4 ? 1 : Math.max(0, 1 - (an - 0.4) / 0.9); if (back) { c.fillStyle = '#17131f'; K.rr(c, -34, -38, 112, 9, 4); c.fill(); c.fillStyle = steel(c, 0, -37, 0, -30); K.rr(c, -32, -36.5, 108, 5.4, 2.5); c.fill(); c.fillStyle = '#3a3546'; K.rr(c, -38, -58, 13, 58, 3); c.fill(); K.stamp(c, SP.ram(), -20 + pp * 84, -28, 1); if (an < 0.2) { c.globalAlpha *= 0.4; c.fillStyle = '#fff'; for (var i = 0; i < 4; i++) c.fillRect(-20, -48 + i * 13, pp * 74, 2.4); } }
    } else if (k === 'crush') {
      var dn = an < 0.08 ? an / 0.08 : an < 0.5 ? 1 : Math.max(0, 1 - (an - 0.5) / 1.6), by = -98 + dn * 77; if (back) { c.strokeStyle = '#17131f'; c.lineWidth = 5; c.beginPath(); c.moveTo(-20, -118); c.lineTo(-20, by - 18); c.moveTo(20, -118); c.lineTo(20, by - 18); c.stroke(); c.strokeStyle = '#b5c0cd'; c.lineWidth = 2.6; c.setLineDash([4, 3]); c.beginPath(); c.moveTo(-20, -118); c.lineTo(-20, by - 18); c.moveTo(20, -118); c.lineTo(20, by - 18); c.stroke(); c.setLineDash([]); } else K.stamp(c, SP.block(), 0, by, 1);
    } else if (back) { c.fillStyle = '#3a3546'; c.beginPath(); c.arc(-20, -30, 19, 0, 6.283); c.fill(); K.stamp(c, SP.mouth(), -14, -30, 1); } else if (t.act > 0 && t.an < 0.85) { for (i = 0; i < 9; i++) { var u = ((K.t * 2.6 + i / 9) % 1), q = Math.min(1, t.an / 0.12) * Math.min(1, t.act / 0.15); A.glow(c, 4 + u * 100 * q, -30 - u * 8 + Math.sin(i * 5 + K.t * 20) * 5 * u, (9 + u * 17) * q + 1, u < 0.35 ? '#fff0a0' : u < 0.7 ? '#ffa030' : '#ff5a22', 0.95 * (1 - u * 0.6)); } }
    c.restore();
  }
  function coil(c, h) { c.beginPath(); c.moveTo(-13, 4); for (var i = 1; i <= 6; i++) c.lineTo(i % 2 ? 13 : -13, 4 - h * i / 6); }

  /* ---- 絵：地下の断面 ---- */
  function bgLayer() {
    return A.layer(W, H, function (c) {
      if (G.mir) { c.translate(W, 0); c.scale(-1, 1); } var i, j, f, g = c.createLinearGradient(0, 58, 0, 620), r = A.rng(5); g.addColorStop(0, '#585c78'); g.addColorStop(0.55, '#464a64'); g.addColorStop(1, '#3a3b52'); c.fillStyle = g; c.fillRect(0, 0, W, H);
      // 大きな石のつぎ目（うすく）
      for (j = 0; j < 20; j++) { var by = 58 + j * 29; for (i = -1; i < 7; i++) { var bx = i * 72 + (j % 2) * 36, v = r(); c.fillStyle = v > 0.5 ? 'rgba(255,240,220,' + (v - 0.5) * 0.07 + ')' : 'rgba(10,8,26,' + (0.5 - v) * 0.13 + ')'; c.fillRect(bx, by, 71, 28); c.fillStyle = 'rgba(16,14,34,.13)'; c.fillRect(bx, by + 28, 72, 1.4); c.fillRect(bx + 71, by, 1.4, 29); } }
      A.mottle(c, 0, 58, W, 560, 8, 0.08, 120);
      // 松明の明かり
      TORCH.forEach(function (p) { g = c.createRadialGradient(p[0], p[1], 4, p[0], p[1], 118); g.addColorStop(0, 'rgba(255,188,96,.50)'); g.addColorStop(0.35, 'rgba(255,168,80,.21)'); g.addColorStop(1, 'rgba(255,150,70,0)'); c.fillStyle = g; c.fillRect(p[0] - 120, p[1] - 120, 240, 240); });
      // 入口：外の光
      c.fillStyle = '#6f6878'; arch(c, -14, 122, 60, 68); c.fill(); g = c.createLinearGradient(0, 130, 0, 190); g.addColorStop(0, '#d9efff'); g.addColorStop(1, '#8fb8d8'); c.fillStyle = g; arch(c, -10, 130, 46, 60); c.fill(); g = c.createLinearGradient(30, 0, 120, 0); g.addColorStop(0, 'rgba(200,230,255,.34)'); g.addColorStop(1, 'rgba(200,230,255,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(34, 136); c.lineTo(126, 190); c.lineTo(34, 190); c.closePath(); c.fill();
      // 宝物庫
      c.fillStyle = '#b98a3c'; arch(c, -10, 494, 84, 86); c.fill(); c.fillStyle = '#7a5520'; arch(c, -10, 501, 76, 79); c.fill(); g = c.createRadialGradient(28, 566, 4, 28, 560, 64); g.addColorStop(0, '#ffd66a'); g.addColorStop(0.5, '#a8702a'); g.addColorStop(1, '#4a2c18'); c.fillStyle = g; arch(c, -10, 505, 72, 75); c.fill(); for (i = 0; i < 110; i++) { var gx = r() * 60, hh = 16 * Math.sin(Math.min(1, (gx + 14) / 72) * 3.1); g = r(); c.fillStyle = g > 0.6 ? '#fff0a8' : g > 0.25 ? '#ffcf4a' : '#c98a1e'; c.beginPath(); c.ellipse(gx, 579 - r() * hh, 3.2, 1.8, 0, 0, 6.283); c.fill(); } g = c.createRadialGradient(36, 556, 10, 36, 556, 120); g.addColorStop(0, 'rgba(255,214,110,.30)'); g.addColorStop(1, 'rgba(255,214,110,0)'); c.fillStyle = g; c.fillRect(0, 440, 170, 140);
      // 通路と階段
      stairs(c, 312, 190, 400, 320); stairs(c, 108, 320, 20, 450); stairs(c, 312, 450, 400, 580); beam(c, 0, 312, 190); beam(c, 108, 420, 320); beam(c, 0, 312, 450); beam(c, 0, 420, 580, 40);
      g = c.createLinearGradient(0, 0, 20, 0); g.addColorStop(0, 'rgba(14,12,30,.5)'); g.addColorStop(1, 'rgba(14,12,30,0)'); c.fillStyle = g; c.fillRect(0, 194, 20, 300); g = c.createLinearGradient(W, 0, W - 20, 0); g.addColorStop(0, 'rgba(14,12,30,.5)'); g.addColorStop(1, 'rgba(14,12,30,0)'); c.fillStyle = g; c.fillRect(W - 20, 58, 20, 522);
      TORCH.forEach(function (p) { c.fillStyle = '#241c22'; c.fillRect(p[0] - 5, p[1] + 9, 10, 5); c.fillStyle = '#6b4a2c'; c.beginPath(); c.moveTo(p[0] - 3.6, p[1]); c.lineTo(p[0] + 3.6, p[1]); c.lineTo(p[0] + 2, p[1] + 17); c.lineTo(p[0] - 2, p[1] + 17); c.closePath(); c.fill(); });
    });
  }
  var TORCH = [[157, 122], [270, 116], [228, 252], [352, 252], [136, 384], [262, 384], [218, 512], [354, 512]];
  function arch(c, x, y, w, h) { c.beginPath(); c.moveTo(x, y + h); c.lineTo(x, y + w * 0.42); c.quadraticCurveTo(x, y, x + w / 2, y); c.quadraticCurveTo(x + w, y, x + w, y + w * 0.42); c.lineTo(x + w, y + h); c.closePath(); }
  function beam(c, x0, x1, y, th) {
    var h = th || 15, g, x, r = A.rng(y + 3); if (!th) { g = c.createLinearGradient(0, y + h, 0, y + h + 26); g.addColorStop(0, 'rgba(12,10,28,.42)'); g.addColorStop(1, 'rgba(12,10,28,0)'); c.fillStyle = g; c.fillRect(x0, y + h, x1 - x0, 26); for (x = x0 + 26; x < x1 - 10; x += 52) { c.fillStyle = '#5b5666'; c.beginPath(); c.moveTo(x - 9, y + h - 1); c.lineTo(x + 9, y + h - 1); c.lineTo(x + 5, y + h + 8); c.quadraticCurveTo(x, y + h + 12, x - 5, y + h + 8); c.closePath(); c.fill(); } }
    g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#a59c9f'); g.addColorStop(1, '#625c6c'); c.fillStyle = g; c.fillRect(x0, y, x1 - x0, h); for (x = x0; x < x1; x += 34) { var v = r(); c.fillStyle = v > 0.5 ? 'rgba(255,245,225,' + (v - 0.5) * 0.24 + ')' : 'rgba(20,14,34,' + (0.5 - v) * 0.3 + ')'; c.fillRect(x, y, Math.min(33, x1 - x), h); c.fillStyle = 'rgba(30,24,42,.42)'; c.fillRect(Math.min(x1 - 1, x + 33), y + 3, 1.3, h - 3); } c.fillStyle = '#e2d8c8'; c.fillRect(x0, y, x1 - x0, 3); c.fillStyle = 'rgba(24,18,36,.55)'; c.fillRect(x0, y + h - 1.6, x1 - x0, 1.6);
  }
  function stairs(c, x0, y0, x1, y1) {
    var n = 10, dx = (x1 - x0) / n, dy = (y1 - y0) / n, i, d = dx > 0 ? 1 : -1; c.beginPath(); c.moveTo(x0, y0); for (i = 0; i < n; i++) { c.lineTo(x0 + dx * (i + 1), y0 + dy * i); c.lineTo(x0 + dx * (i + 1), y0 + dy * (i + 1)); } c.lineTo(x1 - d * 14, y1); c.lineTo(x0 - d * 2, y0 + 26); c.closePath(); var g = c.createLinearGradient(x0, y0, x0 - d * 26, y0 + 20); g.addColorStop(0, '#827b88'); g.addColorStop(1, '#4d4859'); c.fillStyle = g; c.fill(); for (i = 0; i < n; i++) { c.fillStyle = '#d8cec0'; c.fillRect(Math.min(x0 + dx * i, x0 + dx * (i + 1)) - 0.5, y0 + dy * i, Math.abs(dx) + 1, 2.6); }
  }
  function spikesSpr(h) { return K.spr('trsp' + h, 44, h + 14, function (c) { c.fillStyle = '#7a2a24'; K.rr(c, -20, -h / 2, 11, h, 3); c.fill(); c.fillStyle = '#b8483a'; c.fillRect(-19, -h / 2 + 2, 3, h - 4); var n = Math.round(h / 15), i; for (i = 0; i < n; i++) { var y = -h / 2 + (i + 0.5) * h / n, g = c.createLinearGradient(0, y - 6, 0, y + 6); g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, '#c2cedb'); g.addColorStop(1, '#6d7a8c'); c.fillStyle = g; c.beginPath(); c.moveTo(-10, y - 6); c.lineTo(15, y); c.lineTo(-10, y + 6); c.closePath(); c.fill(); } }, '#17121c', 1.4); }

  /* ---- 描く ---- */
  // 点線。i0〜i1 のコマの間だけ。点は飛ぶ向きへ流れて見える
  function dots(c, p, i0, i1, col, a, r) { var gap = 11, d = -((K.t * 30) % gap), i, x, y; c.globalAlpha = a; c.fillStyle = col; c.beginPath(); for (i = i0 + 1; i <= i1 && i <= p.T; i++) { var q = p.p[i - 1], w = p.p[i], L2 = Math.hypot(w.x - q.x, w.y - q.y); d += L2; while (d >= gap && L2 > 0) { d -= gap; var u = 1 - d / L2; x = q.x + (w.x - q.x) * u; y = q.y + (w.y - q.y) * u - 14; c.moveTo(x + r, y); c.arc(x, y, r, 0, 6.283); } } c.fill(); c.globalAlpha = 1; }
  function drawPath(c, t, path, a, nx, on) {
    if (!path) { if (t.k === 'fire') { c.globalAlpha = a * 0.8; c.strokeStyle = '#ffb060'; c.lineWidth = 2; c.setLineDash([3, 5]); K.rr(c, t.d > 0 ? t.x - 4 : t.x - 104, t.y - 58, 108, 54, 12); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; } return; }
    var ln = path.ln || [], l = nx && nx !== 'spike' ? ln.filter(function (q) { return q.t === nx; })[0] : null, g = l || nx === 'spike', cut = l ? Math.round((l.a + l.b) / 2) : path.T, R2 = on ? 3 : 2.6; if (path.end === 'land' && !l) cut = path.air;
    if (g) { dots(c, path, 0, cut, '#4a2c06', a * 0.75, R2 + 1.3); dots(c, path, 0, cut, '#ffc72e', a, R2); if (l) dots(c, path, cut, path.air, '#fff', a * 0.3, 1.8); } else { dots(c, path, 0, cut, '#141022', a * 0.6, R2 + 1.1); dots(c, path, 0, cut, '#f2f4ff', a * 0.9, R2); }
    c.globalAlpha = a; if (l) { mark(c, l.t.x, l.t.y - (l.t.k === 'spring' || l.t.k === 'drop' ? 10 : 34), '#ffc72e'); } else if (path.end === 'spike') { mark(c, path.lx + (path.lx < 99 ? 4 : -4), path.ly - 18, '#ffc72e'); } else { c.strokeStyle = '#f2f4ff'; c.lineWidth = 2; c.beginPath(); c.ellipse(path.lx, path.ly - 1, 12, 4, 0, 0, 6.283); c.stroke(); } c.globalAlpha = 1;
  }
  function mark(c, x, y, col) { c.strokeStyle = '#3a2204'; c.lineWidth = 5; c.beginPath(); c.arc(x, y, 9, 0, 6.283); c.stroke(); c.strokeStyle = col; c.lineWidth = 2.6; c.stroke(); }
  function flame(c, x, y, i) { var k = Math.sin(K.t * 9 + i * 2) * 0.12, w = Math.sin(K.t * 5 + i) * 2; A.glow(c, x, y - 6, 20 + k * 20, '#ffb04a', 0.55); c.fillStyle = '#ff8a26'; c.beginPath(); c.moveTo(x - 5, y); c.quadraticCurveTo(x - 7, y - 8, x + w, y - 18 - k * 20); c.quadraticCurveTo(x + 7, y - 8, x + 5, y); c.closePath(); c.fill(); c.fillStyle = '#ffe48a'; c.beginPath(); c.moveTo(x - 2.6, y); c.quadraticCurveTo(x - 4, y - 5, x + w * 0.5, y - 11); c.quadraticCurveTo(x + 4, y - 5, x + 2.6, y); c.closePath(); c.fill(); }
  // 当たった時は、白を半分だけ重ねる
  function put(c, s, x, y, sx, sy, r, w) { K.stamp(c, s, x, y, sx, sy, r); if (w) K.stamp(c, s, x, y, sx, sy, r, true, 0.5); }
  function drawEnemy(c, e) {
    var big = e.T.big, air = e.st === 'fly' || e.st === 'stuck' || e.st === 'down', f = air ? 4 : e.st === 'walk' ? Math.floor(e.ph) % 4 : 1, s = manSpr(e.k, f), x = e.x, y = e.y + (air ? 0 : e.lane), cy = big ? 38 : 21, sc = 1; if (!air || e.st === 'down') A.soft(c, x, e.y + 1, big ? 34 : 17, big ? 7 : 5, 0.55);
    if (e.loot) A.glow(c, x, y - 24, 32, '#ffd24a', 0.6);
    if (e.st === 'fly') { y = e.y; put(c, s, x, y - cy, e.face * 1.05, 1.05, e.rot, e.fl > 0.085); } else if (e.st === 'stuck') put(c, s, x, y - 18, e.face, 1, e.rot * 0.9, e.fl > 0.06); else if (e.st === 'down') { var u = Math.min(1, (e.big ? 1.2 : 0.75) - e.t); put(c, s, x, y - (big ? 24 : 11), e.face, 1, -1.45 * e.face, e.fl > 0.05); } else if (e.st === 'flat') { u = Math.max(0, 0.75 - e.t); put(c, s, x, y - cy * (u < 0.45 ? 0.35 : 0.35 + (u - 0.45) * 2.1), e.face * (u < 0.45 ? 1.35 : 1.1), u < 0.45 ? 0.35 : 0.35 + (u - 0.45) * 2.1, 0); } else { if (e.st === 'daze') { sc = 1; put(c, s, x, y - cy + 4, e.face, 0.95, Math.sin(K.t * 6) * 0.1, e.fl > 0.05); for (var i = 0; i < 3; i++) { var a = K.t * 4 + i * 2.1; K.star(c, x + Math.cos(a) * 24, y - 92 + Math.sin(a) * 6, 7, true); } } else put(c, s, x, y - cy, e.face, 1, e.st === 'stag' ? -0.25 * e.face : 0, e.fl > 0.05); }
    if (e.loot && e.st !== 'fly') { treasure(c, x - e.face * 4, y - (big ? 96 : 56), e.loot - 1, 0.8); } else if (e.loot) treasure(c, x, y - 40, e.loot - 1, 0.7);
    if (!air && e.st !== 'flat' && e.hp < e.mx && e.hp > 0 || big && !air) { var w = big ? 62 : 26, by = y - (big ? 92 : 53); if (e.loot) by -= 14; c.fillStyle = '#14101c'; c.fillRect(x - w / 2 - 1.5, by - 1.5, w + 3, big ? 9 : 6); c.fillStyle = '#5a2630'; c.fillRect(x - w / 2, by, w, big ? 6 : 3); c.fillStyle = '#ff6a4a'; c.fillRect(x - w / 2, by, w * Math.max(0, e.hp / e.mx), big ? 6 : 3); }
  }
  function badge(c, t) {
    var x = t.x, y = t.y + (t.y > 570 ? 17 : 24), rd = t.cd <= 0, n = 0, q = G.mode === 'fight'; if (q && rd) G.en.forEach(function (e) { if (e.st !== 'fly' && e.st !== 'stuck' && (e.T.big ? Math.abs(e.x - t.x) < 40 && Math.abs(e.y - t.y) < 24 : inZone(t, e.x, e.y))) n++; });
    var r = 15 + (t.pop > 0 ? t.pop * 14 : 0) + (n ? 1.5 : 0); c.fillStyle = '#14101c'; c.beginPath(); c.arc(x, y, r + 2.4, 0, 6.283); c.fill(); c.fillStyle = !rd ? '#4a4658' : n ? '#2f9a5a' : '#3b4a6a'; c.beginPath(); c.arc(x, y, r, 0, 6.283); c.fill(); if (!rd) { c.fillStyle = '#6f7690'; c.beginPath(); c.moveTo(x, y); c.arc(x, y, r, -1.571, -1.571 + 6.283 * (1 - t.cd / t.cd0)); c.closePath(); c.fill(); } c.strokeStyle = !rd ? '#8b90a4' : n ? '#b8ffc4' : '#ffd66a'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, r, 0, 6.283); c.stroke(); c.globalAlpha = rd ? 1 : 0.45; icon(c, t.k, x, y, 0.56); c.globalAlpha = 1; if (t.no > 0) { c.strokeStyle = '#ff6a5a'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, r + 3, 0, 6.283); c.stroke(); }
    if (n > 1) { c.fillStyle = '#14101c'; c.beginPath(); c.arc(x + 15, y - 9, 9.5, 0, 6.283); c.fill(); c.fillStyle = '#ffce3d'; c.beginPath(); c.arc(x + 15, y - 9, 8, 0, 6.283); c.fill(); K.text(c, n, x + 15, y - 8.5, 13, '#3a2204'); }
    if (G.mode === 'prep' && t.ch >= 2) { K.text(c, L(t.ch + '連', '×' + t.ch), x + 19, y + 3, 14, '#ffd84a', 'left', '#1c1408'); }
  }
  G.draw = function (c) {
    if (!G.bg) G.bg = bgLayer(); var i, z = G.zm, fight = G.mode !== 'prep', d = G.drag, dg = d && d.mv; if (K.shakeA > 0) { c.fillStyle = '#41445c'; c.fillRect(0, 50, W, H); } K.cam(c); if (z) { var u = z.t < 0.08 ? z.t / 0.08 : Math.max(0, 1 - (z.t - 0.08) / 0.42), k = 1 + z.k * u, zx = K.clamp(z.x, 100, 320); c.translate(zx, z.y); c.scale(k, k); c.translate(-zx, -z.y); }
    A.put(c, G.bg, 0, 0); TORCH.forEach(function (p, i) { flame(c, mx(p[0]), p[1], i); });
    // 宝
    var vx = [14, 33, 52, 23, 43], vy = [566, 561, 567, 545, 544]; if (G.vp > 0) A.glow(c, mx(34), 554, 60, '#ffe27a', G.vp * 2); for (i = 4; i >= 0; i--) if (G.tre[i] === 0 && !G.back.some(function (b) { return b.i === i; })) treasure(c, mx(vx[i]), vy[i], i, 0.95);
    G.spk.forEach(function (w) { var h = w.y1 - w.y0; if (w.hot > 0) A.glow(c, w.x, (w.y0 + w.y1) / 2, 70, '#ffb04a', w.hot); K.stamp(c, spikesSpr(h), w.x + (w.x === 0 ? 17 : -17), (w.y0 + w.y1) / 2, w.x === 0 ? 1 : -1, 1); });
    // 置き場
    if (!fight) G.sl.forEach(function (s, i) { var on = G.tr.some(function (t) { return t.sl === i && !(dg && d.t === t); }), bad = dg && d.t.k === 'drop' && s.f === 3; if (on && !dg || bad) return; var hot = dg && d.s === i, y = s.y; c.strokeStyle = hot ? '#ffe27a' : dg ? '#8ff0a4' : 'rgba(200,214,255,.75)'; c.lineWidth = hot ? 4 : 2.4; c.fillStyle = hot ? 'rgba(255,226,122,.35)' : dg ? 'rgba(143,240,164,.20)' : 'rgba(200,214,255,.12)'; c.setLineDash(dg ? [] : [5, 4]); K.rr(c, s.x - 28, y - 7, 56, 14, 6); c.fill(); c.stroke(); c.setLineDash([]); if (dg && d.sc[i] && d.sc[i].n > 1) { var n = d.sc[i].n; K.text(c, n > 1 ? L(n + '連', '×' + n) : '−', s.x, y + 24, n > 2 ? 18 : 15, n > 2 ? '#ffd84a' : '#e6ecff', 'center', '#141022'); } });
    var tr = G.tr.filter(function (t) { return t.sl >= 0 && !(dg && d.t === t); }), cu = G.cue || [], act = G.en.some(function (e) { return e.st === 'fly' && e.n; });
    tr.forEach(function (t) { drawTrap(c, t, true); });
    // 点線
    if (!G.demo || 1) tr.forEach(function (t) { if (fight) { if (t.cd > 0) return; var n = G.en.some(function (e) { return e.st !== 'fly' && e.st !== 'stuck' && inZone(t, e.x, e.y); }), q = cu.some(function (o) { return o.t === t && o.w < 0.5; }); drawPath(c, t, t.path, n || q ? 1 : t.nx ? 0.8 : 0.45, t.nx, n || q); } else drawPath(c, t, t.path, dg ? 0.35 : 0.85, t.nx, !dg); });
    G.en.forEach(function (e) { if (e.st !== 'fly' && e.st !== 'stuck') drawEnemy(c, e); }); tr.forEach(function (t) { drawTrap(c, t, false); }); tr.forEach(function (t) { badge(c, t); });
    if (!fight && !dg) tr.forEach(function (t) { if (t.k === 'drop' || t.k === 'crush') return; flip(c, t.x, t.y - 5 + (t.k === 'spring' ? -16 : -12), t.d); });
    // 引いている罠
    if (dg) { if (d.g && d.s >= 0) { var s = G.sl[d.s], fk = { k: d.t.k, x: s.x, y: s.y, d: d.d, an: 9, act: 0, turn: 0 }; drawTrap(c, fk, true, 0.75); var best = d.g.path && d.g.path.ln[0]; drawPath(c, fk, d.g.path, 1, best ? best.t : d.g.path && d.g.path.end === 'spike' ? 'spike' : null, true); drawTrap(c, fk, false, 0.75); } var py = d.y - (K.mouse ? 0 : 44); c.fillStyle = 'rgba(16,12,30,.6)'; c.beginPath(); c.arc(d.x, py, 27, 0, 6.283); c.fill(); c.strokeStyle = '#ffd66a'; c.lineWidth = 2.6; c.stroke(); icon(c, d.t.k, d.x, py, 1.05); }
    // 大きな連続の瞬間：まわりを暗くして、打った所から光の筋
    if (z && z.n) { var q0 = Math.max(0, 1 - z.t / 0.42), m = 10 + z.n * 2; c.fillStyle = 'rgba(12,6,30,' + 0.4 * q0 + ')'; c.fillRect(-20, 40, W + 40, H); c.fillStyle = cc(z.n); c.globalAlpha = 0.46 * q0; c.beginPath(); for (i = 0; i < m; i++) { var an = i * 6.283 / m + (i % 3) * 0.13 + z.x, r0 = 30 + z.t * 260 + (i % 4) * 9, r1 = r0 + 50 + z.n * 11 + (i % 5) * 16, ca = Math.cos(an), sa = Math.sin(an), wd = 0.018 + (i % 3) * 0.008; c.moveTo(z.x + Math.cos(an - wd) * r1, z.y + Math.sin(an - wd) * r1); c.lineTo(z.x + ca * r0, z.y + sa * r0); c.lineTo(z.x + Math.cos(an + wd) * r1, z.y + Math.sin(an + wd) * r1); } c.fill(); c.globalAlpha = 1; }
    // 飛んでいる敵（手前）
    G.en.forEach(function (e) { if (e.st === 'fly') { var a = e.tr, n = a.length / 2, w = e.T.big ? 26 : 12; if (n > 2) { c.strokeStyle = cc(Math.max(1, e.n)); c.lineCap = 'round'; for (i = 1; i < n; i++) { c.globalAlpha = 0.5 * i / n; c.lineWidth = w * i / n; c.beginPath(); c.moveTo(a[i * 2 - 2], a[i * 2 - 1]); c.lineTo(a[i * 2], a[i * 2 + 1]); c.stroke(); } c.globalAlpha = 1; } } }); G.en.forEach(function (e) { if (e.st === 'fly' || e.st === 'stuck') drawEnemy(c, e); });
    // 次の罠の「押しどき」の輪
    if (G.mode === 'fight') cu.forEach(function (o) { if (o.w > 0.75) return; var t = o.t, y = t.y - (t.k === 'spring' || t.k === 'drop' ? 16 : 34), x = t.x + (t.k === 'push' || t.k === 'fire' ? t.d * 26 : 0), on = o.w <= 0; c.strokeStyle = '#2a1802'; c.lineWidth = on ? 9 : 6; c.beginPath(); c.arc(x, y, 25 + Math.max(0, o.w) * 80, 0, 6.283); c.stroke(); c.strokeStyle = on ? '#8effa0' : '#ffd23a'; c.lineWidth = on ? 6 : 3.4; c.stroke(); if (!on) { c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 25, 0, 6.283); c.stroke(); } });
    G.bits.forEach(function (b) { c.globalAlpha = Math.min(1, b.l * 2.4); c.save(); c.translate(b.x, b.y); c.rotate(b.r); c.fillStyle = '#17121c'; c.fillRect(-b.s / 2 - 1, -b.s * 0.35 - 1, b.s + 2, b.s * 0.7 + 2); c.fillStyle = b.c; c.fillRect(-b.s / 2, -b.s * 0.35, b.s, b.s * 0.7); c.restore(); }); c.globalAlpha = 1;
    G.back.forEach(function (b) { var u = b.t, X = b.x + (mx(34) - b.x) * u, Y = b.y + (552 - b.y) * u - Math.sin(u * 3.14) * 60; A.glow(c, X, Y, 30, '#ffe27a', 0.8); treasure(c, X, Y, b.i, 1.1); });
    K.drawDebris(c); K.drawFx(c); var cs = K.spr('trcoin', 14, 14, function (c) { c.fillStyle = '#ffcf3a'; c.beginPath(); c.arc(0, 0, 4.6, 0, 6.283); c.fill(); c.fillStyle = '#fff3b4'; c.beginPath(); c.arc(-1.2, -1.2, 1.8, 0, 6.283); c.fill(); }, '#5a3404', 1.1); G.coins.forEach(function (q) { K.stamp(c, cs, q.x, q.y, 1); }); K.drawNums(c);
  };
  function flip(c, x, y, d) { K.stamp(c, K.spr('trflip', 40, 22, function (c) { c.fillStyle = '#ffd34a'; c.beginPath(); c.moveTo(-13, -3.4); c.lineTo(2, -3.4); c.lineTo(2, -8); c.lineTo(14, 0); c.lineTo(2, 8); c.lineTo(2, 3.4); c.lineTo(-13, 3.4); c.closePath(); c.fill(); }, '#231606', 1.5), x, y, d * 0.8, 0.8); }

  G.hud = function (c) {
    var g = G.hbg || (G.hbg = A.layer(W, 60, function (c) { var q = c.createLinearGradient(0, 0, 0, 58); q.addColorStop(0, '#2b2d45'); q.addColorStop(1, '#1b1c2e'); c.fillStyle = q; c.fillRect(0, 0, W, 58); c.fillStyle = '#c79a45'; c.fillRect(0, 57, W, 2); })), i; A.put(c, g, 0, 0);
    var g2 = G.pbg || (G.pbg = A.layer(W, H - PY, function (c, w, h) { var q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#34344c'); q.addColorStop(1, '#20202f'); c.fillStyle = q; c.fillRect(0, 0, w, h); c.fillStyle = '#c79a45'; c.fillRect(0, 0, w, 2); })); A.put(c, g2, 0, PY);
    K.text(c, L((G.wv + 1) + '波', 'W' + (G.wv + 1)), 12, 20, 19, '#ffe39a', 'left');  var lf = G.mode === 'prep' ? 1 : G.tot ? 1 - G.dead / G.tot : 0; c.fillStyle = '#11121e'; K.rr(c, 12, 37, 104, 11, 5); c.fill(); if (lf > 0) { c.fillStyle = '#e2563e'; K.rr(c, 12, 37, Math.max(8, 104 * lf), 11, 5); c.fill(); }
    K.text(c, G.les ? L('手本', 'Lesson') : G.mode === 'prep' ? L('準備中', 'Setup') : L('敵 あと', 'Left ') + (G.tot - G.dead), 116, 20, 14, '#dfe3f5', 'right');
    for (i = 0; i < 5; i++) { var v = G.tre[i], x = 148 + i * 28; c.fillStyle = 'rgba(10,10,22,.55)'; c.beginPath(); c.arc(x, 24, 13, 0, 6.283); c.fill(); if (v !== 2) { c.globalAlpha = v === 1 ? 0.45 + 0.3 * Math.sin(K.t * 6) : 1; treasure(c, x, 24, i, 0.86); c.globalAlpha = 1; } else { c.strokeStyle = '#8a4450'; c.lineWidth = 3; c.beginPath(); c.moveTo(x - 6, 18); c.lineTo(x + 6, 30); c.moveTo(x + 6, 18); c.lineTo(x - 6, 30); c.stroke(); } if (v === 1) { c.strokeStyle = '#ff6a5a'; c.lineWidth = 2.4; c.beginPath(); c.arc(x, 24, 13, 0, 6.283); c.stroke(); } }
    K.text(c, L('守る宝', 'Treasures'), 204, 47, 13, '#cfd4ea'); K.text(c, G.gold.toLocaleString(), 410, 24, 23 + (G.gp > 0 ? G.gp * 12 : 0), '#ffd84a', 'right', '#2a1a04', 118); K.text(c, L('金', 'Gold'), 410, 47, 13, '#cfd4ea', 'right');
    if (G.ban && !K.gd) { var b = G.ban, a = Math.min(1, b.t * 8, (b.d - b.t) * 4); c.globalAlpha = Math.max(0, a); K.font(c, 20, 900); var w = c.measureText(b.s).width + 34; if (b.s2) { K.font(c, 15, 900); w = Math.max(w, c.measureText(b.s2).width + 34); } w = Math.min(W - 12, w); c.fillStyle = 'rgba(16,14,32,.88)'; K.rr(c, W / 2 - w / 2, 66, w, b.s2 ? 57 : 33, 16); c.fill(); if (b.s2) K.text(c, b.s2, W / 2, 108, 15, '#ffb49a', 'center', null, w - 20); K.text(c, b.s, W / 2, 83, 20, b.c, 'center', null, w - 24); c.globalAlpha = 1; }
    if (G.mode === 'prep') prepHud(c); else fightHud(c);
  };
  var ORD = ['sol', 'thief', 'shield', 'knight', 'boss'];
  function prepHud(c) {
    var ks = ORD.filter(function (k) { return G.cnt[k]; }), x = 62, i; K.text(c, L('次の敵', 'Next'), 10, PY + 17, 13, '#cfd4ea', 'left');
    ks.forEach(function (k) { K.stamp(c, manSpr(k, 0), x + 8, PY + (k === 'boss' ? 14 : 17), k === 'boss' ? 0.26 : 0.52); K.text(c, G.cnt[k], x + 20, PY + 19, 14, '#fff', 'left', '#14101c'); x += 42; });
    var a = tray(); for (i = 0; i < Math.max(a.length, 1); i++) { var X = trayX(i), Y = PY + 66, t = a[i]; c.fillStyle = t ? '#4a4c6c' : 'rgba(10,10,22,.35)'; K.rr(c, X - 30, Y - 28, 60, 62, 10); c.fill(); c.strokeStyle = t ? '#ffd66a' : 'rgba(200,205,235,.3)'; c.lineWidth = 2; c.stroke(); if (t) { icon(c, t.k, X, Y - 5, 0.95); K.text(c, TT[t.k].n, X, Y + 24, 13, '#fff', 'center', null, 58); } }
    var hx = trayX(Math.max(a.length, 1)) - 26, hw = 280 - hx; if (hw > 70) { if (a.length) K.wrap(c, L('引いて置く。数字は連続の数', 'Drag it out. Numbers = links'), hx, PY + 58, 13, '#e6e9f8', hw, 17, 'left', 800); else K.wrap(c, L('罠は引いて動かす。押すと向きが変わる', 'Drag to move. Tap to turn'), hx, PY + 50, 13, '#e6e9f8', hw, 17, 'left', 800); }
    K.btn(c, 'wave', 288, PY + 36, 124, 62, L('始める', 'Start'), { size: 23, col: '#e07a26', off: !!G.lock, sub: L('今の線：最高' + G.top + '連', 'Best plan: ×' + G.top) }, go);
  }
  function fightHud(c) {
    if (G.les && !(G.combo && G.combo.n >= 2)) { K.text(c, L('罠から罠へ、飛ばしてつなぐ', 'Bat them from trap to trap'), W / 2, PY + 50, 18, '#ffe39a'); return; }
    var b = G.combo; if (b && b.n >= 2) { var n = b.n, s = 40 + Math.min(16, n * 2.4), k = 1 + b.p * 0.9; K.text(c, L(n + '連', '×' + n), 96, PY + 46, s * k, cc(n), 'center', '#1a1006', 170); K.text(c, '+' + b.g.toLocaleString(), 290, PY + 40, 32, '#ffd84a', 'center', '#2a1a04', 220); K.text(c, b.k > 1 ? L(b.k + '人 仕留めた！', b.k + ' down!') : b.off > 0 ? n >= 6 ? L('神わざ！', 'Unreal!') : n >= 4 ? L('お見事！', 'Superb!') : L('いいぞ！', 'Nice!') : L('まだつながる！', 'Keep it going!'), 290, PY + 74, 17, '#fff', 'center', '#14101c'); for (var i = 0; i < Math.min(9, n); i++) { c.fillStyle = cc(i + 1); c.beginPath(); c.arc(96 - (Math.min(9, n) - 1) * 8 + i * 16, PY + 89, 5, 0, 6.283); c.fill(); } return; }
    K.text(c, L('これから来る敵', 'Coming up'), 12, PY + 18, 13, '#cfd4ea', 'left'); G.queue.slice(0, 11).forEach(function (q, i) { K.stamp(c, manSpr(q.k, 0), 26 + i * 36, PY + 50, q.k === 'boss' ? 0.4 : 0.8); }); if (!G.queue.length) K.text(c, G.en.some(function (e) { return e.T.big; }) ? L('大男を倒すまで、兵は来つづける', 'Soldiers keep coming while he stands') : L('この波はもう来ない。残りを仕留めろ', 'No more this wave. Finish them'), W / 2, PY + 50, 16, '#e6e9f8'); K.text(c, L('最高 ' + G.best + '連', 'Best ×' + G.best), W - 12, PY + 18, 14, '#ffd84a', 'right'); if (G.wv === 0) K.text(c, L('敵が固まって乗った所で押すと、まとめて飛ぶ', 'Wait for a cluster, then press'), W / 2, PY + 90, 14, '#e6e9f8', 'center', null, W - 24);
  }
  G._prep = prep; G._man = manSpr; G._over = over; G._t = { sim: sim, plan: plan, layout: layout, init: init, LAY: LAY, TT: TT, SPK: SPK, inZone: inZone, cues: cues, mk: mk, toS: toS, launchPath: launchPath };
  K.run(G);
})();
