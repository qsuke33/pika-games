/* 探索：階に物を置く・1コマ進める・拾う・罠・調べる物（階段、宝の台、祭壇、泉、行商人）・帰る／倒れる・保存。 */
(function () {
  'use strict';
  var D = window.D, S = K.S, T = D.T, X = D.X;

  /* ---- 記録全体（町と探索をまとめて1つに入れるので、物が増えたり消えたりしない） ---- */
  D.fresh = function () { return { v: 1, gold: 0, st: [], bag: [], eq: { w: D.rusty(), s: null, h: null, a: null, g: null, b: null, n: null, r1: null, r2: null }, sk: {}, sp: 0, sl: [null, null, null], runs: 0, back: 0, deep: 0, kills: 0, boss: 0, dg: 0, dgs: 0, lg: {}, tips: {}, q: null, shop: null, run: null, stm: 40 }; };
  function pack(r) { var o = {}, k; for (k in r) o[k] = r[k]; o.m = { w: r.m.w, h: r.m.h, t: r.m.t.join('') }; o.sn = Array.prototype.join.call(r.sn, ''); o.near = null; o.leave = 0; o.drops = r.drops.concat(X.sh.filter(function (q) { return q.k === 'item' && !q.dead && q.kept !== 1 && !(q.it.k === 'c' && D.CI[q.it.i].k === 'potion'); }).map(function (q) { return { it: q.it, x: r.h.x, y: r.h.y, z: 0, vx: 0, vy: 0, vz: 0, t: 1, no: 1 }; })); return o; }
  D.save = function () { var S0 = D.S, r = D.R; S0.run = null; if (r && !r.h.dead) { var o = {}, k; for (k in S0) o[k] = S0[k]; o.run = pack(r); K.write(o); } else K.write(S0); D.dirty = 0; };
  D.loadAll = function () { var s = K.read(), f = D.fresh(), k; if (!s || s.v !== 1) return f; for (k in f) if (s[k] === undefined) s[k] = f[k]; return s; };
  D.resume = function () { var r = D.S.run; D.S.run = null; r.m.t = r.m.t.split('').map(Number); r.sn = r.sn.split('').map(Number); X.sh = []; X.fx = []; X.lt = []; K.clearFx(); D.R = r; D.nr = null; if (D.newMap) D.newMap(); D.calc(); D.flow(); D.look(true); D.cam(true); D.mode = 'run'; r.h.inv = 1.5; D.music('run'); };

  /* ---- 始める ---- */
  D.dive = function () {
    var S0 = D.S, lk = {}, by = {}; Object.keys(D.CI).forEach(function (i) { var k = D.CI[i].k; (by[k] = by[k] || []).push(i); }); for (var k in by) { var o = K.shuffle(by[k].map(function (_, j) { return j; })); by[k].forEach(function (i, j) { lk[i] = o[j] % D.LOOK[k].length; }); }
    var kn = {}; S0.bag.forEach(function (it) { if (it.k === 'c') { it.ok = 1; kn[it.i] = 1; } }); S0.runs++; S0.shop = null;
    D.R = { f: 0, t: 0, dg: S0.dgs, lv: 1, xp: 0, gold: 0, oil: 100, vig: 0, lk: lk, kn: kn, bf: {}, cdn: {}, al: [], kills: 0, nid: 0, got: 0, by: '', h: { x: 0, y: 0, vx: 0, vy: 0, hp: 0, mx: 0, inv: 0, fl: 0, at: 0, sw: 0, f: 0, fr: 0, face: 1, dash: 0, dcd: 0, an: 0, mv: 0, ld: { x: 0, y: -1 } } };
    if (!S0.bag.some(function (b) { return b.i === 'heal'; })) D.give(Object.assign(D.mkUse('heal'), { ok: 1 })); D.R.h.mx = 0; D.R.h.hp = 100; D.mode = 'run'; D.floor(1); D.R.h.hp = D.R.h.mx; D.music('run'); D.save();
  };
  D.floor = function (f) {
    var r = D.R, g = D.gen(f), F = D.FLOORS[f - 1]; r.f = f; r.m = g.m; r.rooms = g.rooms; r.sn = []; for (var i = 0; i < r.m.t.length; i++) r.sn.push(0); r.en = []; r.ob = []; r.drops = []; r.tr = []; r.zn = []; r.gv = []; r.al = []; r.wt = 55; r.war = 0; r.phx = 0; r.ban = 2.6; r.nid = r.nid || 0; X.sh = []; X.fx = []; X.lt = []; K.clearFx(); D.nr = null; if (D.newMap) D.newMap();
    var st = r.rooms.filter(function (q) { return q.k === 'start'; })[0], m = D.mid(st); r.h.x = m.x; r.h.y = m.y; r.h.vx = r.h.vy = 0; D.push(r.h, 12, 0); fill(F, f); if (f > D.S.deep) D.S.deep = f; D.calc(); D.flow(); if (D.P.L.seer) { D.seeAll(); r.see = 1; } else r.see = 0; D.look(true); D.cam(true); if (f > 1) D.save();
  };
  function ob(k, p, o) { var q = Object.assign({ k: k, x: p.x, y: p.y, r: 14 }, o || {}); D.R.ob.push(q); return q; }
  D.put = function (it, x, y, still) { var a = Math.random() * 6.283, v = it.coin ? K.rnd(40, 150) : K.rnd(50, 95); D.R.drops.push(still ? { it: it, x: x, y: y, z: 0, vx: 0, vy: 0, vz: 0, t: 1 } : { it: it, x: x, y: y, z: 6, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: it.coin ? K.rnd(140, 230) : 260, t: 0 }); if (!still && it.k === 'g') boast(it, x, y); };
  function boast(it, x, y) { if (it.r >= 1) S.rare(it.r); if (it.r >= 2) { K.flash(D.RC[it.r], 0.28); K.ring(x, y, D.RC[it.r], 90, 7, 0.6); K.num(x, y - 50, D.RN[it.r] + '！', D.RC[it.r], 24, 1.2); if (it.r === 3) K.slow(0.35, 0.5); } }
  // 部屋に中身を入れる
  function fill(F, f) {
    var r = D.R, S0 = D.S, first = S0.runs === 1 && f === 1, h = r.h, normal = r.rooms.filter(function (q) { return q.k === 'normal' || q.k === 'stairs'; }), chests = f === 1 ? 2 : 3, elites = f === 1 ? 1 : 2, i;
    r.rooms.forEach(function (q) {
      var c = D.mid(q), n, p; if (q.k === 'start') { if (f === 1 && S0.eq.w.rust) { ob('chest', { x: c.x, y: c.y - 74 }, { r: 17, wp: 1 }); } else if (f === 1 && Math.random() < 0.5) D.put(D.rndUse(), c.x + 50, c.y - 40, true); for (i = 0; i < 2; i++) ob('pot', D.spot(q, 30, { x: h.x, y: h.y, d: 80 }), { r: 12 }); return; }
      if (q.k === 'stairs') { ob('stairs', { x: c.x - 48, y: c.y - 30 }, { r: 26 }); ob('lift', { x: c.x + 52, y: c.y - 30 }, { r: 24 }); }
      if (q.k === 'boss') { q.lock = 0; return; }
      if (q.k === 'treasure') { var set = [{ s: 'w' }, { s: K.pick(['a', 's', 'h', 'g', 'b']) }, { s: K.pick(['n', 'r']) }].map(function (o) { o.r = f > 1 && Math.random() < 0.4 ? 2 : 1; return D.mkGear(f + 0.5, 0.3, o); }); if (Math.random() < 0.35) set[2] = D.mkUse(K.pick(['send', 'merge', 'keep', 'vigor', 'copy'])); set.forEach(function (it, j) { if (it.k === 'c') it.ok = 1; ob('ped', { x: c.x + (j - 1) * 84, y: c.y - 8 + (j === 1 ? -14 : 0) }, { r: 18, it: it, g: q.id }); }); budget(q, F, f, first ? 0.4 : 0.6); return; }
      if (q.k === 'hidden') { for (i = 0; i < 2; i++) ob('chest', { x: c.x + (i ? 40 : -40), y: c.y }, { r: 17, r0: 1 }); for (i = 0; i < 9; i++) { p = D.spot(q, 14); D.put({ coin: 1, v: 6 + 3 * f }, p.x, p.y, true); } if (q.crack) for (i = -1; i <= 1; i++) ob('crack', { x: (q.crack.x + (q.crack.v ? 0 : i) + 0.5) * T, y: (q.crack.y + (q.crack.v ? i : 0) + 0.5) * T }, { r: 17, hd: q.id }); return; }
      if (q.k === 'spring') { ob('spring', c, { r: 26 }); } if (q.k === 'altar') ob('altar', c, { r: 24, ty: K.pick(f === 1 ? ['blood', 'gamble', 'lamp'] : ['blood', 'gamble', 'lamp', 'war']) });
      if (q.k === 'shop') { ob('peddler', { x: c.x, y: c.y - 56 }, { r: 16, id: q.id }); var gd = [D.rndUse('potion'), D.rndUse('scroll'), D.rndUse(K.pick(['wand', 'jar'])), D.mkGear(f + 0.3, 0.4, { r: 1 })]; gd.forEach(function (it, j) { if (it.k === 'c') it.ok = 1; ob('ware', { x: c.x + (j - 1.5) * 66, y: c.y + 12 }, { r: 16, it: it, pr: Math.round(D.val(it) * (it.k === 'g' ? 1.3 : 1)), g: q.id }); }); return; }
      if (q.k === 'nest') { n = F.bud * 2; while (n > 0) { var t = K.weigh(F.pool.filter(function (e) { return e[0] !== 'thief' && e[0] !== 'shaman'; })); p = D.spot(q, 26); D.spawn(t, p.x, p.y, { st: 'sleep', rm: q.id }); n -= D.ET[t].co; } for (i = 0; i < 4; i++) { p = D.spot(q, 40); D.put(Math.random() < 0.5 ? D.mkGear(f, r.war ? 1 : 0.4) : D.rndUse(), p.x, p.y, true); } ob('chest', c, { r: 17, r0: 1 }); return; }
      n = K.irnd(1, 4); for (i = 0; i < n; i++) ob('pot', D.spot(q, 30), { r: 12 }); budget(q, F, f, q.k === 'normal' ? K.rnd(0.85, 1.25) : 0.7);
    });
    for (i = 0; i < chests && normal.length; i++) { var q = normal[i % normal.length], p = D.spot(q, 44); if (f > 1 && Math.random() < 0.17) { var e = D.spawn('mimic', p.x, p.y, { hid: 1 }); ob('chest', p, { r: 17, mm: e.id }); } else ob('chest', p, { r: 17 }); }
    for (i = 0; i < elites; i++) { var q2 = K.pick(normal), p2 = D.spot(q2, 30, { x: h.x, y: h.y, d: 200 }), pl = F.pool.filter(function (e) { return 'bat thief shaman wisp'.indexOf(e[0]) < 0; }); D.spawn(K.weigh(pl), p2.x, p2.y, { el: true, st: Math.random() < 0.3 ? 'sleep' : 'idle', rm: q2.id }); }
    var all = r.rooms.filter(function (q) { return q.k !== 'start' && q.k !== 'boss' && q.k !== 'hidden' && q.k !== 'shop'; }), nu = first ? 5 : f === 1 ? 4 : 5; for (i = 0; i < nu; i++) { var q3 = K.pick(all), p3 = D.spot(q3, 34); D.put(i === 0 ? D.mkUse('lamp') : first && i === 1 ? D.mkUse('flame') : D.rndUse(), p3.x, p3.y, true); } for (i = 0; i < 2; i++) { q3 = K.pick(all); p3 = D.spot(q3, 34); D.put(D.mkGear(f, 0.1), p3.x, p3.y, true); }
    // 罠
    var ks = f === 1 ? ['spike', 'bell'] : f < D.LAST ? ['spike', 'bell', 'sleep', 'pit'] : ['spike', 'bell', 'sleep']; for (i = 0; i < 2 + f * 2; i++) { q3 = K.pick(all); p3 = D.spot(q3, 46, { x: h.x, y: h.y, d: 160 }); r.tr.push({ k: K.pick(ks), x: (Math.floor(p3.x / T) + 0.5) * T, y: (Math.floor(p3.y / T) + 0.5) * T }); }
  }
  function budget(q, F, f, k) { var n = F.bud * k; while (n > 0.5) { var t = K.weigh(F.pool), p = D.spot(q, 26, { x: D.R.h.x, y: D.R.h.y, d: 220 }), st = Math.random() < 0.32 ? 'sleep' : 'idle'; if (t === 'rat') { for (var i = 0; i < 3; i++) D.spawn('rat', p.x + K.rnd(-22, 22), p.y + K.rnd(-22, 22), { st: st, rm: q.id }); n -= 2.6; } else { D.spawn(t, p.x, p.y, { st: st, rm: q.id }); n -= D.ET[t].co; } } }

  /* ---- 部屋に入った時 ---- */
  D.enter = function (q) {
    var r = D.R, h = r.h; if (r.t < 0.1 && q.k === 'start') return; if (D.P.L.dew) D.heal(h.mx * 0.08); var c = D.mid(q);
    if (q.k === 'nest') { D.say(L('巣だ！ みんな寝ている…', 'A nest! They are asleep…'), '#ff8a6a'); S.alert(); D.tip('nest'); } if (q.k === 'treasure') { D.say(L('宝の部屋：1つだけ選べる', 'Treasure room: choose one'), '#ffd84a'); S.gem(); } if (q.k === 'hidden') { D.say(L('隠し部屋を見つけた！', 'A hidden room!'), '#ffd84a'); S.rare(3); } if (q.k === 'spring') D.say(L('いやしの泉', 'Healing spring'), '#8fe3ff'); if (q.k === 'altar') D.say(L('ふしぎな祭壇', 'A strange altar'), '#d9a8ff'); if (q.k === 'shop') D.say(L('行商人がいる', 'A peddler is here'), '#ffd84a');
    if (q.k === 'stairs') { D.say(L('階段を見つけた', 'Found the stairs'), '#9fe8a8'); D.tip('stairs'); }
  };
  function bossRoom() { var r = D.R, q = r.rooms.filter(function (a) { return a.k === 'boss'; })[0]; if (!q || q.lock !== 0) return; var h = r.h, tx = h.x / T, ty = h.y / T; if (tx < q.x + 1.6 || ty < q.y + 1.6 || tx > q.x + q.w - 1.6 || ty > q.y + q.h - 1.6) return; q.lock = 1; q.dr.forEach(function (d) { for (var i = -1; i <= 1; i++) D.setT(d.x + (d.v ? 0 : i), d.y + (d.v ? i : 0), 6); }); var c = D.mid(q), far = { x: c.x, y: c.y }; if (K.dist(far, h) < 120) far = { x: K.clamp(c.x + (c.x - h.x), (q.x + 3) * T, (q.x + q.w - 3) * T), y: K.clamp(c.y + (c.y - h.y), (q.y + 3) * T, (q.y + q.h - 3) * T) }; r.en = r.en.filter(function (e) { return D.roomAt(e.x, e.y) === q; }); var e = D.spawn('boss', far.x, far.y, { st: 'go', rm: q.id }); e.cd = 1.8; r.bs = e.id; S.boom(1.2); K.shake(14); S.tone(196, 2, 'triangle', 0.3, 0.98); D.say(D.ET.boss.n, '#ff8a6a', 3); D.music('boss'); D.save(); }

  /* ---- 落とす・拾う ---- */
  D.loot = function (e) {
    var r = D.R, P = D.P, x = e.x, y = e.y, f = r.f, w = r.war ? 2 : 1, i; if (e.it) { D.put(e.it, x, y); D.put(D.rndUse(), x, y); K.num(x, y - 60, L('取り返した！', 'Got it back!'), '#9fe8a8', 17, 1.2); } if (e.gd) coins(x, y, 6, Math.ceil(e.gd / 6) + 4);
    if (e.t === 'boss') { S.boom(1.3); K.flash('#fff2c0', 0.5); K.slow(0.25, 1.2); K.shake(14); D.S.boss++; r.won = 1; D.put(D.mkGear(f + 1, 1, { r: 3 }), x, y); D.put(D.mkGear(f + 1, 1, { r: 2 }), x, y); D.put(D.mkGear(f + 1, 1, { r: 1 }), x, y); D.put(D.mkUse('vigor'), x, y); coins(x, y, 26, 9); r.en.forEach(function (q) { if (!q.dead && q !== e) { q.hp = 0; D.later(0.2, function () { D.kill(q, 0); }); } }); var q = r.rooms.filter(function (a) { return a.k === 'boss'; })[0]; q.lock = 2; q.dr.forEach(function (d) { for (i = -1; i <= 1; i++) D.setT(d.x + (d.v ? 0 : i), d.y + (d.v ? i : 0), 2); }); var c = D.mid(q); ob('lift', { x: c.x, y: c.y - 70 }, { r: 24, win: 1 }); if (f < D.LAST) ob('stairs', { x: c.x - 90, y: c.y - 70 }, { r: 26 }); D.say(L('鐘つき番を倒した！', 'The Bellringer has fallen!'), '#ffe08a', 4); D.music('run'); D.dirty = 1; return; }
    if (e.t === 'keeper') { r.ob.forEach(function (o) { if (o.k === 'ware' && !o.dead) { o.dead = 1; D.put(o.it, o.x, o.y); } }); coins(x, y, 14, 9 + f * 3); D.put(D.mkGear(f + 1, 1, { r: 2 }), x, y); return; }
    if (e.rev) { if (Math.random() < 0.3) coins(x, y, 1); return; }
    if (e.el) { coins(x, y, 6); D.put(D.mkGear(f, P.luck + 0.25, { r: Math.random() < 0.3 ? 2 : 1 }), x, y); if (w > 1) D.put(D.mkGear(f, P.luck), x, y); if (Math.random() < 0.5) D.put(D.rndUse(), x, y); } else if (e.t === 'mimic') { D.put(D.mkGear(f, P.luck + 0.4, { r: 1 }), x, y); D.put(D.rndUse(), x, y); coins(x, y, 5); }
    else { if (Math.random() < 0.5) coins(x, y, 1); if (Math.random() < 0.035 * w * (e.cal ? 3 : 1)) D.put(D.mkGear(f, P.luck), x, y); if (Math.random() < 0.035 * w * (e.cal ? 3 : 1)) D.put(D.rndUse(), x, y); if (Math.random() < 0.045) D.put({ heart: 1 }, x, y); }
    var nr = r.rooms[e.rm]; nr = r.rooms.filter(function (q) { return q.id === e.rm; })[0]; if (nr && nr.k === 'nest' && !nr.clr && !r.en.some(function (q) { return !q.dead && q !== e && q.rm === nr.id; })) { nr.clr = 1; D.say(L('巣をつぶした！', 'Nest cleared!'), '#ffd84a', 2.4); S.win(); coins(x, y, 16, 5 + f * 2); D.put(D.mkGear(f, P.luck + 0.6, { r: 2 }), x, y); }
  };
  function coins(x, y, n, v) { for (var i = 0; i < n; i++) D.put({ coin: 1, v: v }, x, y); } D.coins = coins;
  D.smash = function (p) {
    var r = D.R, f = r.f, P = D.P; if (p.dead) return; if (p.mm) { var e = r.en.filter(function (q) { return q.id === p.mm; })[0]; if (e) D.reveal(e); p.dead = 1; return; }
    if (p.k === 'crack') { r.ob.forEach(function (o) { if (o.k === 'crack' && o.hd === p.hd) { o.dead = 1; D.setT(Math.floor(o.x / T), Math.floor(o.y / T), 2); K.chunks(o.x, o.y, ['#8b7d6a', '#b5a58c'], 7, 160, 6); } }); S.boom(0.8); K.shake(8); D.say(L('壁がくずれた！', 'The wall crumbles!'), '#ffd84a'); D.lookKey = ''; return; }
    p.dead = 1; S.noise(2600, 0.16, 0.3, 0.4); S.tone(700, 0.1, 'triangle', 0.08, 0.5); K.stop(0.02);
    if (p.k === 'chest') { K.chunks(p.x, p.y, ['#a8713c', '#e8b93a', '#7a4a22'], 16, 200, 6); K.flash('#ffe9a0', 0.3); coins(p.x, p.y, 5); if (p.wp) D.put(D.mkGear(f, 0.3, { s: 'w', r: 1, clean: 1 }), p.x, p.y); else { D.put(D.mkGear(f, P.luck + 0.2, { r: p.r0 || (Math.random() < 0.6 ? 1 : 0) }), p.x, p.y); if (Math.random() < 0.45) D.put(D.rndUse(), p.x, p.y); } return; }
    K.chunks(p.x, p.y, ['#c96f3f', '#e39a68', '#8f4826'], 9, 170, 5); coins(p.x, p.y, K.irnd(1, 2)); var q = Math.random(); if (q < 0.09) D.put({ heart: 1 }, p.x, p.y); else if (q < 0.14) D.put(D.rndUse(), p.x, p.y); else if (q < 0.155) D.put(D.mkGear(f, P.luck), p.x, p.y);
  };
  function stepDrops(dt) {
    var r = D.R, h = r.h, full = null; for (var i = r.drops.length - 1; i >= 0; i--) {
      var p = r.drops[i], it = p.it; p.t += dt; if (p.z > 0 || p.vz > 0) { p.vz -= 700 * dt; p.z += p.vz * dt; p.x += p.vx * dt; p.y += p.vy * dt; D.push(p, 9, 0); if (p.z < 0) { p.z = 0; p.vz = 0; } if (p.t < 0.45) continue; }
      if (p.fly) { p.x += (h.x - p.x) * Math.min(1, dt * 6); p.y += (h.y - p.y) * Math.min(1, dt * 6); if (K.dist(p, h) < 26) p.fly = 0; }
      var d = K.dist(p, h), pull = it.coin ? 84 : it.heart ? (h.hp < h.mx ? 50 : 0) : 0; if (d < pull) { p.x += (h.x - p.x) / d * Math.min(d, 420 * dt); p.y += (h.y - p.y) / d * Math.min(d, 420 * dt); } if (p.no) { if (d > 44) p.no = 0; else continue; } if (d > 22) continue;
      if (it.coin) { var v = Math.round((it.v || 3 + r.f) * D.P.gold * (r.war ? 1.5 : 1)); r.gold += v; h.cc = r.t - (h.ct || -9) < 0.6 ? (h.cc || 0) + 1 : 0; h.ct = r.t; S.coin(h.cc); K.sparks(p.x, p.y - 6, '#ffd84a', 3, 110); r.drops.splice(i, 1); continue; }
      if (it.heart) { if (h.hp >= h.mx) continue; D.heal(h.mx * 0.15); S.gem(); r.drops.splice(i, 1); continue; }
      if (D.S.bag.length < D.BAG) { r.drops.splice(i, 1); D.got(it); } else full = full || p;
    } D.full = full; if (full) D.tip('full');
  }
  D.got = function (it) {
    var r = D.R, h = r.h; D.give(it); r.got++; if (it.k === 'g') { if (it.lg) { var nw = !D.S.lg[it.lg]; D.S.lg[it.lg] = (D.S.lg[it.lg] || 0) + 1; if (nw) D.tip('legend'); } S.gem(); var b = D.better(it); D.toast(it, b); if (b > 0) D.tip('equip'); } else { S.click(); S.coin(2); D.toast(it, 0); D.tip(D.known(it) ? 'usable' : 'unknown'); } D.dirty = 1;
  };
  D.toast = function (it, b) { D.ts = { it: it, t: b > 0 ? 7 : 2.2, up: b > 0 }; };
  D.know = function (i) { var r = D.R; if (!r || r.kn[i]) return false; r.kn[i] = 1; return true; };

  /* ---- 育つ ---- */
  D.need = function (lv) { return Math.round(9 * Math.pow(1.42, lv - 1)); };
  D.xp = function (n) { var r = D.R; r.xp += n * D.P.xp; while (r.xp >= D.need(r.lv)) { r.xp -= D.need(r.lv); r.lv++; D.S.sp++; D.calc(); D.heal(r.h.mx * 0.2); S.up(); K.ring(r.h.x, r.h.y - 14, '#ffe27a', 90, 9, 0.6); K.sparks(r.h.x, r.h.y - 14, '#ffe27a', 24, 280); K.num(r.h.x, r.h.y - 66, L('レベル ', 'Level ') + r.lv + '！', '#ffe27a', 24, 1.4); K.num(r.h.x, r.h.y - 90, L('技の点 +1', 'Skill point +1'), '#b9e8ff', 15, 1.6); D.lvup = 0.8; } };

  /* ---- 1コマ ---- */
  D.dodge = function (dx, dy) { var r = D.R, h = r.h, P = D.P; if (h.dead || h.stk > 0 || r.leave) return; if (h.dcd > 0) { if (P.L.twice && h.ex) h.ex = 0; else return; } else h.ex = 1; var d = Math.hypot(dx, dy); if (d < 0.01) { dx = h.ld.x; dy = h.ld.y; d = Math.hypot(dx, dy) || 1; } h.dash = 0.17; h.dcd = P.dcd; h.dx = dx / d; h.dy = dy / d; h.gst = []; S.dash(); K.puff(h.x, h.y, 'rgba(230,225,210,.8)', 5, 60, 7, 0.35); if (P.L.shade) { h.sure = 3; var e = D.near(h.x, h.y, 200); if (e && e.st !== 'sleep') { var a = Math.atan2(e.y - h.y, e.x - h.x), g = { x: e.x + Math.cos(a) * (e.r + 16), y: e.y + Math.sin(a) * (e.r + 16) }; if (!D.solidT(D.atP(g.x, g.y)) && D.atP(g.x, g.y) !== 4) { K.puff(h.x, h.y - 12, 'rgba(60,40,90,.8)', 8, 80, 10, 0.4); h.x = g.x; h.y = g.y; h.dash = 0.05; h.inv = Math.max(h.inv, 0.3); } } } };
  D.fall = function () { var h = D.R.h; h.dead = 1.9; h.hp = 0; K.slow(0.3, 0.9); K.chunks(h.x, h.y, ['#3f6fb5', '#e8c33a', '#d9d2c4'], 20, 220, 5); S.boom(0.7); K.shake(12); };
  D.update = function (dt) {
    var r = D.R, h = r.h, P = D.P, i, j; r.t += dt; r.ban = Math.max(0, r.ban - dt); if ((r.cmbT -= dt) < 0) r.cmb = 0; for (i = X.lt.length - 1; i >= 0; i--) { X.lt[i].t -= dt; } for (i = 0; i < X.lt.length; i++) if (X.lt[i].t <= 0) { var fn = X.lt.splice(i--, 1)[0]; fn.f(); if (D.R !== r) return; }
    if (h.dead) { h.dead -= dt; if (h.dead <= 0) { D.lose(); return; } D.stepShots(dt); return; }
    for (var k in r.bf) if (r.bf[k] > 0 && 'roarA oathQ'.indexOf(k) < 0) r.bf[k] -= dt; for (k in r.cdn) if (r.cdn[k] > 0) r.cdn[k] -= dt; if (r.sandT > 0) r.sandT -= dt; h.csT = Math.max(0, (h.csT || 0) - dt); h.spin = Math.max(0, (h.spin || 0) - dt); if (h.cmbT > 0 && (h.cmbT -= dt) <= 0) h.cmb = 0;
    var d = h.stk > 0 || r.leave ? { x: 0, y: 0, m: 0 } : K.dir(D.scr(h)), dx = d.x, dy = d.y; if (r.bf.drunk > 0) { var w = Math.sin(r.t * 3.1) * 1.2, q = dx * Math.cos(w) - dy * Math.sin(w); dy = dx * Math.sin(w) + dy * Math.cos(w); dx = q; } h.stk = Math.max(0, (h.stk || 0) - dt); h.inv = Math.max(0, h.inv - dt); h.fl = Math.max(0, h.fl - dt); h.dcd = Math.max(0, h.dcd - dt); h.mv = d.m; h.hurtT = (h.hurtT || 0) + dt; var sp = P.mv * (r.bf.swift > 0 ? 1.35 : 1);
    if (h.dash > 0) { h.dash -= dt; for (i = 0; i < 2; i++) { h.x += h.dx * 280 * dt; h.y += h.dy * 280 * dt; D.push(h, 11, 0); } if (Math.random() < 0.7) D.fx({ k: 'ghost', x: h.x, y: h.y, f: h.fr, s: h.face }, 0.22); if (P.L.gust) D.foes(h.x, h.y, 26, function (e) { if (h.gst.indexOf(e.id) >= 0) return; h.gst.push(e.id); D.hurt(e, 15 * P.pw, Math.atan2(h.dy, h.dx), 480, { sub: 1 }); D.stun(e, 0.8); }); } else { h.x += (dx * d.m * sp + h.vx) * dt; h.y += (dy * d.m * sp + h.vy) * dt; } h.vx *= Math.pow(0.002, dt); h.vy *= Math.pow(0.002, dt);
    if (d.m > 0.1) { h.ld = { x: dx, y: dy }; h.f += dt * 9 * d.m; if (h.sw <= 0 && Math.abs(dx) > 0.25) h.face = dx > 0 ? 1 : -1; h.stl = 0; if (r.bf.veil) r.bf.veil = 0; } else { h.f = 0; if (P.L.still) { h.stl = (h.stl || 0) + dt; if (h.stl > 1) { r.bf.veil = 0.3; h.hush = 1; } } } h.fr = Math.floor(h.f) % 4; D.push(h, 11, 0);
    if (P.L.trail && d.m > 0.3) { h.trl = (h.trl || 0) - dt; if (h.trl <= 0) { h.trl = 0.14; r.zn.push({ k: 'fire', own: 1, x: h.x, y: h.y, r: 15, l: 1.8, d: 5.5 * P.pw }); } } if (P.L.stones) { h.stn = (h.stn || 0) - dt; if (h.stn <= 0) { var se = D.near(h.x, h.y, 210); if (se && se.st !== 'sleep') { var sa = Math.atan2(se.y - h.y, se.x - h.x); h.stn = 0.9; X.sh.push({ k: 'stone', x: h.x, y: h.y, vx: Math.cos(sa) * 380, vy: Math.sin(sa) * 380, r: 7, d: 10 * P.pw, l: 0.7, own: 1, sub: 1, pierce: 0, seen: [], kb: 70 }); } } }
    // ひとりでに治る（戦っていない間だけ）・灯り
    if (h.hurtT > 4 && r.oil > 0 && !r.en.some(function (e) { return e.st === 'go' && !e.hid && K.dist(e, h) < 240; })) h.hp = Math.min(h.mx, h.hp + P.reg * (h.mx / 100) * dt); var o0 = r.oil; r.oil = Math.max(0, r.oil - dt * 0.235 * P.oil); if (o0 > 25 && r.oil <= 25) { D.say(L('灯りが少なくなってきた', 'The lamp is running low'), '#ffb347'); D.tip('oil'); } if (o0 > 0 && r.oil <= 0) { D.say(L('灯りが消えた…', 'The lamp has gone out…'), '#ff8a6a', 3); S.lose(); D.tip('dark'); D.lookKey = ''; }
    if (!r.leave) D.attack(dt); D.stepAllies(dt);
    // 敵
    r.ft = (r.ft || 0) - dt; if (r.ft <= 0) { r.ft = 0.25; D.flow(); } var near = []; for (i = r.en.length - 1; i >= 0; i--) { var e = r.en[i]; if (!e.dead) D.ai(e, dt); if (h.dead && D.R !== r) return; if (e.dead) r.en.splice(i, 1); else if (Math.abs(e.x - h.x) < 700 && Math.abs(e.y - h.y) < 700 && !e.hid) near.push(e); }
    for (i = 0; i < near.length; i++) for (j = i + 1; j < near.length; j++) { var a = near[i], b = near[j], ex = b.x - a.x, ey = b.y - a.y, dd = Math.hypot(ex, ey) || 1, m = (a.r + b.r) * 0.9; if (dd < m) { var o = (m - dd) / 2; ex /= dd; ey /= dd; if (a.t !== 'boss') { a.x -= ex * o; a.y -= ey * o; } if (b.t !== 'boss') { b.x += ex * o; b.y += ey * o; } } }
    // 時間がたつと、新しい敵がやって来る。灯りが消えると、もっと来る
    if (!r.won && !r.bs || r.won) { r.wt -= dt * (r.oil > 0 ? 1 : 3.4); if (r.wt <= 0 && r.en.length < 60) { r.wt = 55; var far = r.rooms.filter(function (q) { return q.k !== 'hidden' && q.k !== 'boss' && q.k !== 'shop' && K.dist(D.mid(q), h) > 520; }); if (far.length) { var fp = D.spot(K.pick(far), 20), ty = K.weigh(D.FLOORS[r.f - 1].pool); e = D.spawn(ty, fp.x, fp.y, { st: 'go' }); } } }
    D.stepShots(dt); D.stepZones(dt); stepDrops(dt); traps(); bossRoom(); D.look(); touch(dt);
    if (r.leave) { r.leave -= dt; if (Math.random() < 0.5) K.sparks(h.x + K.rnd(-14, 14), h.y, '#fff2b0', 1, 160, -1.57, 0.3); if (r.leave <= 0) { r.leave = 0; D.goHome('scroll'); return; } }
    r.sv = (r.sv || 0) + dt; if (D.dirty && r.sv > 1 || r.sv > 6) { r.sv = 0; D.save(); } K.heat = K.clamp(0.2 + near.filter(function (e) { return e.st === 'go' || e.st === 'wind'; }).length * 0.09 + (r.bs && !r.won ? 0.6 : 0), 0, 1);
  };
  function traps() {
    var r = D.R, h = r.h; r.tr.forEach(function (t) { var d = K.dist(t, h); if (!t.sn && d < 92 && D.isLit(t.x, t.y)) { t.sn = 1; D.tip('trap'); } if (t.used) return; if (d < 15 && h.dash <= 0) spring(t, h); else r.en.forEach(function (e) { if (!t.used && !e.dead && !e.hid && (e.st === 'go' || e.st === 'flee') && !D.ET[e.t].fly && e.t !== 'boss' && K.dist(e, t) < 13) spring(t, e); }); }); r.tr = r.tr.filter(function (t) { return t.used !== 2; });
  }
  function spring(t, o) {
    var r = D.R, h = r.h, me = o === h, by = L('罠', 'a trap'); t.used = 2; t.sn = 1; if (t.k === 'spike') { S.clang(); S.boom(0.4); K.shake(6); D.fx({ k: 'spikes', x: t.x, y: t.y }, 0.5); K.chunks(t.x, t.y, ['#8a94a3'], 4, 120, 4); if (me) { h.inv = 0; D.hit(h.mx * 0.14, t.x, t.y, { raw: 1, by: by }); } else D.hurt(o, 30 * D.hs(r.f), 0, 0, { sub: 1 }); }
    if (t.k === 'bell') { S.alert(); S.tone(1200, 0.5, 'triangle', 0.12, 1); K.ring(t.x, t.y, '#ffe27a', 200, 6, 0.7); if (me) D.say(L('鳴子だ！ 敵が目をさました', 'An alarm! Foes are awake'), '#ff8a6a'); r.en.forEach(function (e) { if (K.dist(e, t) < 520 && !e.hid) { if (e.st === 'sleep' || e.st === 'idle') { e.st = 'go'; e.cd = 0.5; } } }); }
    if (t.k === 'sleep') { S.noise(900, 0.6, 0.2, 0.5); K.puff(t.x, t.y - 8, 'rgba(190,150,240,.8)', 16, 110, 14, 1.1); D.foes(t.x, t.y, 70, function (e) { D.stun(e, 4); }); if (K.dist(h, t) < 60) { h.stk = 1.6; K.num(h.x, h.y - 50, L('ねむい…', 'So sleepy…'), '#d9b8ff', 17, 1.2); } }
    if (t.k === 'pit') { if (me) { D.say(L('落とし穴！ 下の階へ落ちた', 'A pit! You fall a floor'), '#ff8a6a'); S.dash(); S.tone(500, 0.6, 'triangle', 0.14, 0.2); var hp = h.hp; D.later(0.01, function () { if (h.dead) return; D.floor(r.f + 1); h.hp = Math.max(1, hp - h.mx * 0.1); r.oil = Math.min(100, r.oil + 10); K.shake(10); }); } else { D.S.kills++; o.dead = true; r.kills++; D.xp(D.ET[o.t].xp); if (o.it) D.put(o.it, o.x + 26, o.y); K.num(o.x, o.y - 40, L('落ちた！', 'Fell in!'), '#9fe8a8', 16); S.tone(500, 0.5, 'triangle', 0.12, 0.2); t.used = 0; } }
  }
  // いちばん近い「調べる物」。画面の下に札を出す
  function touch() { var r = D.R, h = r.h, b = null, bd = 999; r.ob.forEach(function (o) { if (o.dead || o.used || 'stairs lift ped altar spring ware'.indexOf(o.k) < 0) return; var d = K.dist(o, h) - o.r; if (d < 26 && d < bd) { bd = d; b = o; } }); if (b && b.k !== 'ped' && b.k !== 'ware' && r.en.some(function (e) { return !e.dead && (e.st === 'go' || e.st === 'wind') && K.dist(e, h) < 190 && D.los(e.x, e.y, h.x, h.y); })) { D.nrB = b; b = null; } else D.nrB = null; D.nr = b; }

  /* ---- 調べる物のはたらき ---- */
  D.act = function (o, i) {
    var r = D.R, h = r.h; if (!o || o.dead) return; if (o.k === 'stairs') { S.tone(300, 0.4, 'triangle', 0.12, 0.4); r.oil = Math.min(100, r.oil + 18); D.floor(r.f + 1); return; } if (o.k === 'lift') { D.goHome(o.win ? 'win' : 'lift'); return; }
    if (o.k === 'ped') { if (D.S.bag.length >= D.BAG) { D.warnFull(); return; } r.ob.forEach(function (q) { if (q.k === 'ped' && q.g === o.g) { q.dead = 1; if (q !== o) K.puff(q.x, q.y - 14, 'rgba(230,220,180,.8)', 8, 60, 9, 0.5); } }); D.got(o.it); S.rare(Math.max(1, o.it.r || 1)); K.ring(o.x, o.y - 12, D.col(o.it), 60, 7, 0.5); }
    if (o.k === 'spring') { o.used = 1; D.heal(h.mx * 0.6); r.oil = Math.min(100, r.oil + 10); S.gem(); K.ring(h.x, h.y, '#5fd0ff', 80, 8, 0.6); }
    if (o.k === 'ware') { if (i === 1) { angry(o); return; } if (r.gold < o.pr) { S.bad(); D.say(L('金貨が足りない', 'Not enough gold'), '#ff9a8a'); return; } if (D.S.bag.length >= D.BAG) { D.warnFull(); return; } r.gold -= o.pr; o.dead = 1; if (o.it.k === 'c') D.know(o.it.i); D.got(o.it); S.coin(6); }
    if (o.k === 'altar') altar(o); D.dirty = 1;
  };
  D.warnFull = function () { S.bad(); D.say(L('持ち物がいっぱい。袋を開いて整理しよう', 'Your bag is full'), '#ff9a8a'); };
  function angry(o) { var r = D.R; if (D.S.bag.length >= D.BAG) { D.warnFull(); return; } var p = r.ob.filter(function (q) { return q.k === 'peddler' && !q.dead; })[0]; o.dead = 1; if (o.it.k === 'c') D.know(o.it.i); D.got(o.it); if (p) { p.dead = 1; var e = D.spawn('keeper', p.x, p.y, { st: 'go' }); e.cd = 0.9; D.say(L('どろぼう！ 行商人が怒った！', 'Thief! The peddler is furious!'), '#ff6a5a', 3); S.alert(); K.shake(6); K.num(p.x, p.y - 60, L('ゆるさん！', 'You will pay!'), '#ff6a5a', 22, 1.4); } }
  D.ALT = {
    blood: { n: L('血の祭壇', 'Altar of Blood'), d: L('体力を3割ささげると、希少以上の装備が1つ出る', 'Give 30% of your HP for a rare or better item'), b: L('ささげる', 'Offer') },
    gamble: { n: L('賭けの祭壇', 'Altar of Chance'), d: L('持っている金貨を半分ささげる。3回に2回、着けている装備の1つが +2', 'Give half your gold. 2 in 3 chance: a worn item gets +2'), b: L('賭ける', 'Gamble') },
    lamp: { n: L('灯りの祭壇', 'Altar of Light'), d: L('灯りが満タンになり、地図も見える。ただし、この階の敵が全部起きる', 'Fills the lamp and maps the floor, but wakes every foe'), b: L('灯す', 'Kindle') },
    war: { n: L('戦の祭壇', 'Altar of War'), d: L('この階の敵が強くなる。そのかわり、落とし物が2倍', 'Foes here grow stronger, but drop twice the loot'), b: L('受けて立つ', 'Accept') }
  };
  function altar(o) {
    var r = D.R, h = r.h; if (o.ty === 'gamble' && r.gold < 40) { S.bad(); D.say(L('金貨が40枚以上いる', 'You need at least 40 gold'), '#ff9a8a'); return; } o.used = 1; S.rare(2); K.shake(5); K.ring(o.x, o.y - 10, '#d98aff', 100, 9, 0.6);
    if (o.ty === 'blood') { h.hp = Math.max(1, h.hp - h.mx * 0.3); K.flash('#ff2a2a', 0.3); D.put(D.mkGear(r.f + 0.5, 0.6 + D.P.luck, { r: 2 }), o.x, o.y + 40); }
    if (o.ty === 'gamble') { r.gold -= Math.floor(r.gold / 2); if (Math.random() < 0.67) { var c = D.SLOTS.map(function (s) { return D.S.eq[s]; }).filter(function (it) { return it && !it.rust && it.up < 20; }), it = c.length ? K.pick(c) : null; if (it) { it.up += 2; D.calc(); D.say(D.name(it) + L(' になった！', '!'), '#ffd84a', 3); S.up(); } else { D.say(L('何も着けていないので、金貨が返ってきた', 'Nothing to improve. Your gold returns'), '#e8dfe9'); D.coins(o.x, o.y + 30, 8, 8); } } else { D.say(L('…何も起きなかった', '…nothing happens'), '#b9aebf', 2.4); S.lose(); } }
    if (o.ty === 'lamp') { r.oil = 100; D.seeAll(); D.lookKey = ''; r.en.forEach(function (e) { if (!e.hid && (e.st === 'sleep' || e.st === 'idle')) { e.st = 'go'; e.cd = 0.6; } }); K.flash('#ffe9a0', 0.4); S.alert(); }
    if (o.ty === 'war') { r.war = 1; r.en.forEach(function (e) { e.hp *= 1.25; e.mx *= 1.25; e.dmg *= 1.15; }); D.say(L('戦が始まる。落とし物2倍！', 'War begins. Double loot!'), '#ff8a6a', 3); }
  }

  /* ---- 終わり ---- */
  D.goHome = function (how) {
    var r = D.R, S0 = D.S, rep = { ok: 1, win: r.won ? 1 : 0, how: how, f: r.f, kills: r.kills, gold: r.gold, lv: r.lv, sp: r.lv - 1, items: S0.bag.slice() }; S0.gold += r.gold; S0.kills += r.kills; S0.back++; if (r.won && r.dg >= S0.dg && S0.dg < 9) { S0.dg = S0.dgs = r.dg + 1; rep.dg = S0.dg; } S0.bag.forEach(function (it) { if (it.k === 'c') it.ok = 1; if (it.i === 'keep') it.c.forEach(function (q) { q.ok = 1; }); }); D.R = null; S0.shop = null; D.calc(); D.save(); D.mode = 'town'; D.music('town'); D.report(rep);
  };
  D.lose = function () {
    var r = D.R, S0 = D.S, lost = S0.bag.concat(D.SLOTS.map(function (s) { return S0.eq[s]; }).filter(function (i) { return i && !i.rust; })), rep = { ok: 0, f: r.f, kills: r.kills, gold: r.gold, lv: r.lv, sp: r.lv - 1, items: lost, by: r.by }; S0.kills += r.kills; S0.bag = []; D.SLOTS.forEach(function (s) { S0.eq[s] = null; }); S0.eq.w = D.rusty(); D.R = null; S0.shop = null; D.calc(); D.save(); D.mode = 'town'; D.music('town'); D.report(rep);
  };
})();
