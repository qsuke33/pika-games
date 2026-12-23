/* 敵と、味方（かかし・身がわり・からくり弓・霊・相棒）の動き。
   st：sleep 寝ている / idle うろうろ / go 追う / wind 構え（赤い前ぶれ） / rush 突進 / flee 逃げる */
(function () {
  'use strict';
  var D = window.D, S = K.S, T = D.T, X = D.X;
  // f 階の強さ。4階より下でも、この式でそのままのびる
  // 闇の濃さ（大物を倒すたびに1つ上を選べる）で、体力・痛さがどれだけ増えるか
  D.dgH = function () { return Math.pow(1.42, D.R.dg || 0); }; D.dgD = function () { return 1 + 0.22 * (D.R.dg || 0); };
  D.hs = function (f) { return 1.5 * Math.pow(1 + 0.8 * (f - 1), 1.1) * D.dgH(); }; D.ds = function (f) { return 2.4 * (1 + 0.75 * (f - 1)) * D.dgD(); };
  D.spawn = function (t, x, y, o) {
    var r = D.R, E0 = D.ET[t], f = r.f, e = { id: ++r.nid, t: t, x: x, y: y, r: E0.r, hp: E0.hp * (t === 'boss' ? D.dgH() : D.hs(f)) * (r.war ? 1.25 : 1), sp: E0.sp * K.rnd(0.9, 1.1), dmg: E0.dmg * (t === 'boss' ? D.dgD() : D.ds(f)) * (r.war ? 1.15 : 1), vx: 0, vy: 0, st: 'idle', tm: 0, f: Math.random() * 4, face: Math.random() < 0.5 ? 1 : -1, fl: 0, cd: K.rnd(0.3, 1.2), sc: 1, a: Math.random() * 6.28 }; o = o || {};
    if (o.el) { e.el = o.el === true ? K.pick(Object.keys(D.EL)) : o.el; e.hp *= 3.4; e.sc = 1.42; e.r *= 1.32; e.dmg *= 1.2; if (e.el === 'fast') e.sp *= 1.45; e.nm = K.irnd(0, D.NICK.length - 1); }
    if (t === 'boss') e.sc = 2.15; ['st', 'rev', 'rm', 'hid', 'tm', 'home'].forEach(function (k) { if (o[k] !== undefined) e[k] = o[k]; }); e.mx = e.hp; r.en.push(e); return e;
  };
  // 気づく。loud＝音が近くへ伝わる
  D.wake = function (e, loud) { if (e.st !== 'sleep' && e.st !== 'idle') return; e.st = 'go'; e.cd = Math.max(e.cd, 0.35); K.num(e.x, e.y - 42 * e.sc, '！', '#ff5a4a', 20); D.R.en.forEach(function (q) { if (q === e || q.dead || q.st !== 'idle' && !(loud && q.st === 'sleep')) return; var d = K.dist(q, e); if (d < (q.st === 'sleep' ? 64 : 150) && D.los(q.x, q.y, e.x, e.y)) { q.st = 'go'; q.cd = K.rnd(0.4, 0.9); K.num(q.x, q.y - 40, '！', '#ff5a4a', 18); } }); };
  function target(e) { // だれをねらうか
    var r = D.R, h = r.h, b = null, bd = 9999; if (e.cnf > 0) { r.en.forEach(function (q) { if (q === e || q.dead || q.hid) return; var d = K.dist(q, e); if (d < bd) { bd = d; b = q; } }); return bd < 260 ? b : null; }
    r.al.forEach(function (q) { if ((q.k === 'crow' || q.k === 'dummy') && q.l > 0) { var d = K.dist(q, e); if (d < 240 && d < bd && D.los(e.x, e.y, q.x, q.y)) { bd = d; b = q; } } }); if (b) return b; if (h.dead || r.bf.mist > 0 || r.bf.veil > 0 || e.lost > 0) return null; return h;
  }
  function strike(e, t, d, o) { var h = D.R.h; if (e.rg) d *= 1.5; if (t === h) return D.hit(d, e.x, e.y, Object.assign({ by: D.foeName(e) }, o || {})); if (t.t) { D.hurt(t, d * 2.2, Math.atan2(t.y - e.y, t.x - e.x), 120, { sub: 1 }); return true; } if (t.hp !== undefined) { t.hp -= d; t.fl = 0.1; S.hit(1); K.sparks(t.x, t.y - 14, '#e8d29a', 4, 160); } return true; }
  D.foeName = function (e) { var n = D.ET[e.t].n; return e.el ? L(D.NICK[e.nm || 0][0] + 'の', D.NICK[e.nm || 0][1] + ' the ') + n : n; };
  function shot(e, a, v, o) { X.sh.push(Object.assign({ k: 'goo', x: e.x, y: e.y - 8, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 7, d: e.dmg * (e.rg ? 1.5 : 1), l: 3, by: D.foeName(e) }, o || {})); }

  D.ai = function (e, dt) {
    var r = D.R, h = r.h, T0 = D.ET[e.t], hd = K.dist(e, h); e.fl = Math.max(0, e.fl - dt); e.sq = Math.max(0, (e.sq || 0) - dt); e.sh = Math.max(0, (e.sh || 0) - dt); e.tm -= dt; e.slw = Math.max(0, (e.slw || 0) - dt); e.lost = Math.max(0, (e.lost || 0) - dt); e.cnf = Math.max(0, (e.cnf || 0) - dt); e.kb = Math.max(0, (e.kb || 0) - dt); if (e.kb <= 0) e.kd = 0;
    if (e.brn > 0) { e.brn -= dt; e.bt = (e.bt || 0) - dt; if (e.bt <= 0) { e.bt = 0.4; D.hurt(e, Math.max(1, e.brd * 2), 0, 0, { dot: 1 }); K.puff(e.x, e.y - 14, e.psn ? 'rgba(160,90,220,.8)' : 'rgba(255,140,40,.8)', 2, 40, 6, 0.4); if (e.dead) return; } if (e.brn <= 0) e.brd = 0; }
    if (e.hid) { if (hd < 46) D.reveal(e); return; }
    var sl = (e.slw > 0 ? 1 - (e.sla || 0.5) : 1) * (e.mud ? 0.5 : 1); e.bump = 0; if (e.t !== 'wisp' || e.kb > 0) { var sv = Math.hypot(e.vx, e.vy); e.x += e.vx * dt; e.y += e.vy * dt; if (sv > 200 && D.push(e, e.r * 0.8, T0.fly) && e.kd > 0) { var kd = e.kd; e.kd = 0; e.vx *= -0.3; e.vy *= -0.3; S.boom(0.4); K.shake(5); K.chunks(e.x, e.y, ['#8b7d6a', '#b5a58c'], 8, 180, 5); K.num(e.x, e.y - 50, L('壁に激突！', 'Wall slam!'), '#ffe08a', 14); D.hurt(e, kd, 0, 0, { sub: 1 }); D.stun(e, 0.8); if (e.dead) return; } } var fr = Math.pow(0.004, dt); e.vx *= fr; e.vy *= fr;
    if (e.frz > 0 || e.stn > 0) { e.frz = Math.max(0, (e.frz || 0) - dt); e.stn = Math.max(0, (e.stn || 0) - dt); if (T0.fly !== 2) D.push(e, e.r, T0.fly); return; }
    // 寝ている・うろうろ
    if (e.st === 'sleep') { var P = D.P; if ((P.tn.loud && hd < 150 || hd < 40 && Math.random() < dt * 0.9 && !(r.bf.mist > 0)) && D.los(e.x, e.y, h.x, h.y)) D.wake(e, P.tn.loud); return; }
    if (e.st === 'idle') { if (hd < (r.oil > 0 ? 250 : 340) && !(r.bf.mist > 0 || r.bf.veil > 0) && !h.dead && (e.sn = (e.sn || 0) - dt) <= 0) { e.sn = 0.15; if (D.los(e.x, e.y, h.x, h.y)) { D.wake(e); return; } } e.wt = (e.wt || 0) - dt; if (e.wt <= 0) { e.wt = K.rnd(1, 3); e.wm = Math.random() < 0.55; e.a = Math.random() * 6.28; } if (e.wm) { e.x += Math.cos(e.a) * e.sp * 0.35 * dt; e.y += Math.sin(e.a) * e.sp * 0.35 * dt; e.f += dt * 4; e.face = Math.cos(e.a) > 0 ? 1 : -1; if (D.push(e, e.r, 0)) e.wm = 0; } return; }
    var t = target(e); if (!t) { if (e.st === 'wind') { e.st = 'go'; e.cd = 0.5; } if (e.st === 'go') { e.x += Math.cos(e.a) * e.sp * 0.3 * dt; e.y += Math.sin(e.a) * e.sp * 0.3 * dt; if (T0.fly !== 2 && D.push(e, e.r, T0.fly) || Math.random() < dt) e.a = Math.random() * 6.28; } return; }
    var dx = t.x - e.x, dy = t.y - e.y, d = Math.hypot(dx, dy) || 1, a = Math.atan2(dy, dx), see = d < 420 && (e.lt = (e.lt || 0) - dt) <= 0 ? (e.lt = 0.12, e.see = D.los(e.x, e.y, t.x, t.y)) : e.see; if (T0.fly === 2) see = e.see = true;
    if (e.st === 'flee') { return flee(e, dt, sl); }
    var mv = 0, ma = a, m = e.t; e.cd -= dt * sl; if (e.st === 'go') { if (m === 'shield') e.a += K.clamp(K.angd(e.a, a), -2.6 * dt, 2.6 * dt); else e.a = a; if (Math.abs(dx) > 4) e.face = dx > 0 ? 1 : -1; }
    if (e.st === 'go') {
      mv = 1; if (!see) { var fa = t === h ? D.follow(e) : null; if (fa === null) { if (D.steps(e.x, e.y) < 0 && t === h) { e.st = 'idle'; return; } } else ma = fa; if (e.home && K.dist(e, e.home) > 420) { e.st = 'idle'; return; } }
      else {
        if (m === 'rat') ma = a + Math.sin(r.t * 5 + e.f) * 0.55; var rc = (T0.reach || 0) * e.sc;
        if (T0.reach) { if (d < rc + 10 && e.cd <= 0) { e.st = 'wind'; e.tm = e.tm0 = m === 'keeper' ? 0.38 : 0.52; e.wa = a; } else if (d < rc) mv = 0; }
        if (m === 'toad') { mv = d < 110 ? -1 : d > 190 ? 1 : 0; if (e.cd <= 0 && d < 260) { e.st = 'wind'; e.tm = e.tm0 = 0.45; e.wa = a; } }
        if (m === 'archer') { mv = d < 130 ? -1 : d > 230 ? 1 : 0; if (e.cd <= 0 && d < 300) { e.st = 'wind'; e.tm = e.tm0 = 0.8; e.wa = a; } }
        if (m === 'shaman') { mv = d < 130 ? -1 : d > 210 ? 1 : 0; if (e.cd <= 0 && r.gv.length) { e.gr = r.gv.pop(); e.st = 'wind'; e.tm = e.tm0 = 1.3; S.tone(180, 0.6, 'triangle', 0.1, 1.8); } else if (e.cd <= 0) { shot(e, a, 150); S.tone(420, 0.14, 'sine', 0.1, 0.5); e.cd = 2.2; } }
        if (m === 'horn' && e.cd <= 0 && d < 250) { e.st = 'wind'; e.tm = e.tm0 = 0.75; e.wa = a; } if (m === 'bat') { ma = a + Math.sin(r.t * 3 + e.f) * 0.9; if (d < 42) { e.st = 'wind'; e.tm = e.tm0 = 0.7; } }
        if (m === 'mimic') { e.hop = (e.hop || 0) + dt * 5; if (e.cd <= 0 && d < 120) { e.st = 'wind'; e.tm = e.tm0 = 0.5; e.wa = a; } }
        if (m === 'wisp') { ma = a + Math.sin(r.t * 2 + e.f) * 0.5; if (e.cd <= 0 && d < 210) { e.st = 'wind'; e.tm = e.tm0 = 0.6; e.wa = a; } if (d < 90) mv = 0.3; } if (m === 'boss') bossGo(e, d, a);
      }
    } else if (e.st === 'wind') {
      if (m === 'boss' && e.pt === 'jump') { var ju = (1 - e.tm / e.tm0 - 0.35) / 0.65; if (ju > 0 && ju < 1) { e.x = e.ox + (e.jx - e.ox) * ju; e.y = e.oy + (e.jy - e.oy) * ju; e.fl = 0; return; } } if (m === 'archer' && e.tm > 0.3) e.wa = a;
      if (e.tm <= 0) {
        if (T0.reach) { D.fx({ k: 'claw', x: e.x, y: e.y, a: e.wa, r: T0.reach * e.sc + 14 }, 0.14); S.swing(); if (d < T0.reach * e.sc + 16 && Math.abs(K.angd(e.wa, a)) < 0.95) strike(e, t, e.dmg); e.st = 'go'; e.cd = m === 'keeper' ? 0.7 : 1.3; }
        if (m === 'toad') { (e.el ? [-0.35, 0, 0.35] : [0]).forEach(function (q) { shot(e, a + q, 150, { l: K.clamp(d / 150, 0.6, 1.6), pud: 1 }); }); S.tone(300, 0.14, 'sine', 0.1, 0.5); e.st = 'go'; e.cd = K.rnd(1.7, 2.5); }
        if (m === 'archer') { (e.el ? [-0.16, 0, 0.16] : [0]).forEach(function (q) { shot(e, e.wa + q, 330, { k: 'earrow', l: 1.3, r: 6 }); }); S.swing(); e.st = 'go'; e.cd = K.rnd(1.6, 2.4); }
        if (m === 'wisp') { for (var i = 0; i < 3; i++) shot(e, a + (i - 1) * 0.5, 125, { k: 'spark', r: 7, l: 2.2, d: e.dmg * 0.8 }); S.fire(); e.st = 'go'; e.cd = K.rnd(2.2, 3); }
        if (m === 'mimic') { e.vx += Math.cos(e.wa) * 520; e.vy += Math.sin(e.wa) * 520; e.st = 'go'; e.cd = 1.4; S.clang(); }
        if (m === 'shaman') { var gr = e.gr; e.gr = null; e.st = 'go'; e.cd = 3.2; if (gr) { var z = D.spawn(gr.t, gr.x, gr.y, { st: 'go', rev: 1 }); z.hp *= 0.55; z.mx = z.hp; K.ring(gr.x, gr.y, '#c46bff', 40, 6, 0.4); K.num(gr.x, gr.y - 34, L('よみがえった！', 'Risen!'), '#e0a8ff', 15); } }
        if (m === 'horn') { e.st = 'rush'; e.tm = 0.62; S.dash(); } if (m === 'bat') { e.dead = true; r.kills++; D.xp(1); D.blast(e.x, e.y, 60, 30 * D.hs(r.f), e.dmg); return; } if (m === 'boss') bossHit(e, d, a, t);
      }
    } else if (e.st === 'rush') { var v = m === 'boss' ? 400 : 430, bx = e.x, by = e.y; e.x += Math.cos(e.wa) * v * dt; e.y += Math.sin(e.wa) * v * dt; if (Math.random() < 0.6) K.puff(e.x, e.y + 8, 'rgba(180,165,140,.7)', 1, 40, 8, 0.4); if (d < e.r + 14) strike(e, t, e.dmg); if (D.push(e, e.r, 0) && Math.hypot(e.x - bx, e.y - by) < v * dt * 0.6 && e.tm < 0.55) { e.st = 'go'; e.cd = 1; D.stun(e, m === 'boss' ? 5.2 : 1.5); S.boom(0.4); K.shake(6); K.num(e.x, e.y - 40, L('ふらふら', 'Dazed'), '#ffe27a', 14); } else if (e.tm <= 0) { e.st = 'go'; e.cd = 1.8; if (m === 'boss' && e.n > 0) { e.n--; e.st = 'wind'; e.tm = e.tm0 = 0.42; e.wa = a; e.pt = 'rush'; } } return; }
    if (mv) { var ox = e.x, oy = e.y, sp = e.sp * sl * mv * (e.fs || 1); e.x += Math.cos(ma) * sp * dt; e.y += Math.sin(ma) * sp * dt; e.f += dt * 8 * sl; }
    if (e.el === 'fire') { e.tr = (e.tr || 0) - dt; if (e.tr <= 0) { e.tr = 0.5; r.zn.push({ k: 'fire', x: e.x, y: e.y, r: 15, l: 2.2, d: 6 * D.ds(r.f) }); } } if (e.el === 'drain' && hd < 170) r.oil = Math.max(0, r.oil - dt * 2.2);
    if (T0.fly === 2) { var M = r.m; e.x = K.clamp(e.x, 40, M.w * T - 40); e.y = K.clamp(e.y, 40, M.h * T - 40); } else D.push(e, e.r * 0.9, T0.fly);
    if (d < e.r + 11 && m !== 'bat') { if (m === 'thief' && t === h) { D.steal(e); return; } if (e.ct === undefined || r.t > e.ct || t === h) { strike(e, t, e.dmg * (m === 'rat' || m === 'mimic' ? 1 : 0.6)); e.ct = r.t + 0.6; } if (t === h && h.inv > 0.5 && D.P.g('thorn')) D.hurt(e, 13 * D.P.pw * D.P.g('thorn') / 100, a + Math.PI, 260, { sub: 1 }); }
  };
  // すり小僧：1つ盗んで逃げる。倒せば返ってくる
  D.steal = function (e) { var r = D.R, b = D.S.bag; if (r.h.inv > 0 || r.h.dash > 0) return; r.h.inv = 0.6; if (b.length) { var it = K.pick(b); D.take(it); e.it = it; K.num(r.h.x, r.h.y - 52, D.name(it) + L('を盗まれた！', ' stolen!'), '#ff9a8a', 16, 1.4); D.tip('thief'); } else { var g = Math.min(r.gold, 20 + 15 * r.f); r.gold -= g; e.gd = g; K.num(r.h.x, r.h.y - 52, L('金貨を盗まれた！', 'Gold stolen!'), '#ff9a8a', 16, 1.4); } S.bad(); S.dash(); e.st = 'flee'; e.fs = 1; e.lf = 14; D.dirty = 1; };
  function flee(e, dt, sl) { var h = D.R.h, fl = D.fl, m = D.R.m, tx = Math.floor(e.x / T), ty = Math.floor(e.y / T), a = Math.atan2(e.y - h.y, e.x - h.x), bv = -1, i; e.lf -= dt; if (fl) for (i = 0; i < 8; i++) { var q = i * 0.785, x = tx + Math.round(Math.cos(q)), y = ty + Math.round(Math.sin(q)), v = fl[y * m.w + x]; if (v > bv && v >= 0) { bv = v; a = Math.atan2((y + 0.5) * T - e.y, (x + 0.5) * T - e.x); } } if (e.fa !== undefined) a = e.fa + K.angd(e.fa, a) * Math.min(1, dt * 9); e.fa = a; e.x += Math.cos(a) * e.sp * 1.02 * sl * dt; e.y += Math.sin(a) * e.sp * 1.02 * sl * dt; e.face = Math.cos(a) > 0 ? 1 : -1; e.f += dt * 11; D.push(e, e.r, 0); if (e.lf <= 0 && !D.isLit(e.x, e.y)) { e.lf = 6; e.st = 'idle'; e.fa = undefined; } }
  D.reveal = function (e) { e.hid = 0; e.st = 'go'; e.cd = 0.5; S.alert(); S.clang(); K.shake(6); K.puff(e.x, e.y, 'rgba(200,170,120,.8)', 8, 100, 9, 0.4); K.num(e.x, e.y - 44, L('箱じゃない！', 'Not a chest!'), '#ff8a6a', 17, 1.1); D.R.ob.forEach(function (o) { if (o.mm === e.id) o.dead = 1; }); };

  /* ---- 大物：鐘つき番ゴーン。近い時と遠い時で技を選ぶ。半分をきると速くなる ---- */
  var WIND = { slam: 0.85, rush: 0.7, bell: 0.9, call: 0.7, jump: 0.95, bombs: 0.6 };
  function bossGo(e, d, a) { if (e.cd > 0) return; var r = D.R, low = e.hp < e.mx * 0.5, ps = d < 125 ? ['slam', 'slam', 'bell'] : ['rush', 'jump', 'bell', 'call']; if (low) ps.push('bombs', 'rush'); ps = ps.filter(function (p) { return p !== e.pt; }); e.pt = K.pick(ps); if (e.pt === 'call' && r.en.length > 5) e.pt = 'slam'; e.st = 'wind'; e.wa = a; e.tm = e.tm0 = WIND[e.pt] * (low ? 0.88 : 1); e.n = e.pt === 'rush' ? (low ? 2 : 0) : 0; if (e.pt === 'jump') { e.jx = r.h.x; e.jy = r.h.y; e.ox = e.x; e.oy = e.y; } S.alert(); if (e.pt === 'bell') S.tone(220, 0.8, 'triangle', 0.16, 1.02); }
  function slamAt(e, rr, by) { S.boom(1); K.shake(12); K.ring(e.x, e.y, '#fff', rr - 2, 12, 0.35); K.chunks(e.x, e.y, ['#8b7d6a', '#b5a58c'], 14, 240, 6); if (K.dist(e, D.R.h) < rr) D.hit(e.dmg * 1.2, e.x, e.y, { by: by }); D.R.al.forEach(function (q) { if (q.hp && K.dist(q, e) < rr) q.hp -= e.dmg * 2; }); }
  function bossHit(e, d, a, t) {
    var low = e.hp < e.mx * 0.5, r = D.R, h = r.h, i, n = D.ET.boss.n; e.st = 'go'; e.cd = low ? 0.7 : 1.1; if (e.pt === 'rush') { e.st = 'rush'; e.tm = 0.6; S.dash(); return; } if (e.pt === 'slam') slamAt(e, 106, n); if (e.pt === 'jump') { e.x = e.jx; e.y = e.jy; D.push(e, e.r, 0); slamAt(e, 78, n); }
    if (e.pt === 'bell') { S.tone(196, 1.6, 'triangle', 0.3, 0.98); S.tone(392, 1.2, 'sine', 0.12, 0.99); S.tone(588, 0.8, 'sine', 0.06, 0.99); K.shake(6); for (i = 0; i < (low ? 2 : 1); i++) r.zn.push({ k: 'wave', x: e.x, y: e.y, rr: 20 - i * 110, r: 330, v: 215, l: 9, d: e.dmg * 0.8, by: n }); }
    if (e.pt === 'bombs') for (i = 0; i < 6; i++) { var x = i ? h.x + K.rnd(-130, 130) : h.x, y = i ? h.y + K.rnd(-120, 120) : h.y; if (!D.solidT(D.atP(x, y))) r.zn.push({ k: 'vent', x: x, y: y, r: 40, l: 9, tm: 0.95 + i * 0.13, tm0: 0.95 + i * 0.13, d: e.dmg, by: n }); }
    if (e.pt === 'call') for (i = 0; i < 2; i++) { var p = { x: e.x + K.rnd(-80, 80), y: e.y + K.rnd(-50, 80), r: 12 }; D.push(p, 14, 0); D.spawn(Math.random() < 0.4 ? 'archer' : 'bone', p.x, p.y, { st: 'go', rev: 1 }); K.puff(p.x, p.y, 'rgba(120,105,90,.7)', 6, 70, 8, 0.4); }
  }

  /* ---- 味方 ---- */
  D.stepAllies = function (dt) {
    var r = D.R, h = r.h, P = D.P; if (P.L.buddy && !r.al.some(function (q) { return q.k === 'buddy'; })) r.al.push({ k: 'buddy', x: h.x, y: h.y, l: 1, at: 0 });
    r.al.forEach(function (q) {
      if (q.k !== 'buddy') q.l -= dt; else if (!P.L.buddy) q.l = 0; q.fl = Math.max(0, (q.fl || 0) - dt); if (q.hp !== undefined && q.hp <= 0) q.l = Math.min(q.l, 0);
      if (q.k === 'dummy' && q.l <= 0) { D.blast(q.x, q.y, 82, q.d, 0, true); q.l = -1; }
      if (q.k === 'turret') { q.at -= dt; if (q.at <= 0) { var e = D.near(q.x, q.y, 250); if (e) { q.a = Math.atan2(e.y - q.y, e.x - q.x); q.at = 0.42; for (var i = 0; i < q.n; i++) { var a = q.a + (i - (q.n - 1) / 2) * 0.2; X.sh.push({ k: 'arrow', x: q.x, y: q.y, vx: Math.cos(a) * 450, vy: Math.sin(a) * 450, r: 7, d: q.d, l: 0.6, own: 1, sub: 1, sk: 1, pierce: 0, seen: [], kb: 40 }); } S.swing(); } else q.at = 0.1; } }
      if (q.k === 'ghost' || q.k === 'buddy') { var t = D.near(q.x, q.y, 240, null, true), sp = q.k === 'ghost' ? 230 : 190; if (t && (t.st === 'sleep' || K.dist(t, h) > 300)) t = null; var tx = t ? t.x : h.x + Math.cos(r.t * 1.6 + (q.a || 0)) * 34, ty = t ? t.y - 4 : h.y - 14 + Math.sin(r.t * 1.6 + (q.a || 0)) * 26, dx = tx - q.x, dy = ty - q.y, d = Math.hypot(dx, dy) || 1; if (d > 340) { q.x = h.x; q.y = h.y; } var m = Math.min(d, sp * dt * (t ? 1 : Math.min(1.4, d / 40 + 0.2))); q.x += dx / d * m; q.y += dy / d * m; q.at -= dt; if (t && d < t.r + 14 && q.at <= 0) { q.at = q.k === 'ghost' ? 0.5 : 0.8; D.hurt(t, q.k === 'ghost' ? q.d : 13 * P.pw, Math.atan2(dy, dx), 50, { sub: 1, sk: 1, kill: q.hl ? function () { D.heal(5); } : null }); } }
    }); r.al = r.al.filter(function (q) { return q.l > 0; });
  };
})();
