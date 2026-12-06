/* 図形スラッシュ：指でなぞって、飛んでくる図形を切る。決まった数を切るとボス図形が登場し、倒すとステージクリア。全10ステージ
   図形の種類：ふつう／大きい（切ると2つに割れて、かけらも切れる）／星（切ると小さな星がはじける）／硬い（2回で割れる）
   同じ色を一筆で続けて切ると倍率アップ（色が混ざっても減点はなし）。落としてミスになるのは「ふつう・大きい・星・硬い」だけ */
var SL_PAL = [355, 45, 140, 205]; // 図形の色（赤・黄・緑・青）
E.run({
  id: 'slash', emoji: '⚔️', STAGES: 10,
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
    var self = this, out = [], k = E.stage, sh = function (type, h) { return function (c, x, y) { var o = { sides: type === 'star' ? 'star' : 4, type: type }; c.save(); c.translate(x, y); self.shape(c, o, type === 'big' ? 13 : 10); c.fillStyle = E.hsl(h, 90, 60); c.fill(); if (type === 'hard') { c.lineWidth = 3; c.strokeStyle = '#dee2e6'; c.stroke(); } c.restore(); }; };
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
  // アイテムの絵：光る丸に白い記号
  drawItem: function (c, E, k, x, y, r) {
    var col = this.ITEMS[k].col;
    c.save(); c.translate(x, y);
    c.shadowColor = col; c.shadowBlur = 20; c.fillStyle = col; c.beginPath(); c.arc(0, 0, r, 0, 6.283); c.fill(); c.shadowBlur = 0;
    c.strokeStyle = 'rgba(255,255,255,' + (0.6 + 0.4 * Math.sin(E.t * 8)) + ')'; c.lineWidth = r / 8; c.stroke();
    var u = r / 26; c.scale(u, u); c.strokeStyle = '#fff'; c.fillStyle = '#fff'; c.lineWidth = 3.5; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath();
    if (k === 'slow') { c.arc(0, 0, 12, 0, 6.283); c.moveTo(0, 0); c.lineTo(0, -8); c.moveTo(0, 0); c.lineTo(6, 3); c.stroke(); }
    else if (k === 'rush') { for (var i = 0; i < 3; i++) { c.moveTo(-12 + i * 9, -9); c.lineTo(-4 + i * 9, 0); c.lineTo(-12 + i * 9, 9); } c.stroke(); }
    else if (k === 'bolt') { c.moveTo(3, -15); c.lineTo(-8, 2); c.lineTo(0, 2); c.lineTo(-3, 15); c.lineTo(8, -2); c.lineTo(0, -2); c.closePath(); c.fill(); }
    else if (k === 'heart') { c.restore(); E.drawHeart(c, x, y + 2 * u, 24 * u, true); c.save(); c.translate(x, y); c.scale(u, u); c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 0); }
    else if (k === 'blade') { c.moveTo(-12, 12); c.lineTo(10, -10); c.moveTo(10, -10); c.lineTo(13, -13); c.stroke(); c.lineWidth = 2; c.beginPath(); c.moveTo(-14, 6); c.lineTo(-6, 14); c.stroke(); }
    c.restore();
  },
  draw: function (c, E) {
    if (E.state !== 'play' && this.halves) this.physics(1 / 60, E);
    var g = c.createLinearGradient(0, 0, 0, E.H); g.addColorStop(0, '#1a1036'); g.addColorStop(1, E.hsl(300 + E.stage * 8, 50, 20)); c.fillStyle = g; c.fillRect(-20, -20, E.W + 40, E.H + 40);
    var s = this; if (!s.objs) return;
    s.halves.forEach(function (h) {
      var k = 1 - h.life / (h.max || 1), fade = Math.max(0, (k - 0.25) / 0.75); // 最初は元の色のまま離れ、そのあと色が抜けて透けていく
      c.save(); c.globalAlpha = Math.max(0, 1 - fade * fade); c.translate(h.x, h.y); c.rotate(h.rot);
      c.save(); c.rotate(h.rel); c.beginPath(); c.rect(-80, h.side > 0 ? 0 : -80, 160, 80); c.restore(); c.clip();
      s.shape(c, h.o, h.o.r); c.fillStyle = E.hsl(h.o.h, 90 - fade * 75, 58 + fade * 25); c.fill(); c.clip(); // 断面の線は図形の中だけに描く
      c.rotate(h.rel); c.strokeStyle = 'rgba(255,255,255,' + (0.95 - fade * 0.6) + ')'; c.lineWidth = 4; c.beginPath(); c.moveTo(-80, 0); c.lineTo(80, 0); c.stroke(); // 断面
      c.restore();
    });
    (s.slits || []).forEach(function (q) { var a = q.life / 0.16, L = q.r * (1.6 - a * 0.6); c.save(); c.globalAlpha = a; c.strokeStyle = '#fff'; c.lineWidth = 2 + a * 4; c.lineCap = 'round'; c.shadowColor = '#fff'; c.shadowBlur = 12; c.beginPath(); c.moveTo(q.x - Math.cos(q.ang) * L, q.y - Math.sin(q.ang) * L); c.lineTo(q.x + Math.cos(q.ang) * L, q.y + Math.sin(q.ang) * L); c.stroke(); c.restore(); });
    s.objs.forEach(function (o) {
      c.save(); c.translate(o.x, o.y); c.rotate(o.rot);
      if (o.item) { c.rotate(-o.rot); s.drawItem(c, E, o.item, 0, 0, o.r); }
      else if (o.bomb) { c.rotate(-o.rot); E.drawBomb(c, 0, 0, o.r, E.t); }
      else {
        c.shadowColor = E.hsl(o.h, 95, 60); c.shadowBlur = o.mini ? 10 : 18; s.shape(c, o, o.r); c.fillStyle = E.hsl(o.h, 90, o.mini ? 70 : 60); c.fill(); c.shadowBlur = 0;
        if (o.type === 'hard') { // 硬い図形：銀色の太いふち。1回切るとひび
          c.lineWidth = 6; c.strokeStyle = '#ced4da'; c.stroke(); c.lineWidth = 2; c.strokeStyle = '#fff'; s.shape(c, o, o.r - 6); c.stroke();
          if (o.hp < 2) { c.strokeStyle = 'rgba(20,20,30,.8)'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-o.r * 0.7, -o.r * 0.2); c.lineTo(-o.r * 0.1, o.r * 0.1); c.lineTo(o.r * 0.2, -o.r * 0.4); c.moveTo(-o.r * 0.1, o.r * 0.1); c.lineTo(o.r * 0.3, o.r * 0.6); c.stroke(); }
        } else { c.lineWidth = o.type === 'big' ? 4 : 3; c.strokeStyle = 'rgba(255,255,255,.6)'; c.stroke(); }
      }
      c.restore();
    });
    // ボス図形
    var b = s.boss;
    if (b) {
      c.save(); c.translate(b.x, b.y); c.rotate(b.rot);
      c.shadowColor = E.hsl(b.h, 95, 60); c.shadowBlur = 30; s.shape(c, b, b.r); c.fillStyle = b.hit > 0 ? '#fff' : E.hsl(b.h, 85, 55); c.fill(); c.shadowBlur = 0;
      c.lineWidth = 6; c.strokeStyle = 'rgba(255,255,255,.75)'; c.stroke();
      var dmg = 1 - b.hp / b.max; c.strokeStyle = 'rgba(20,10,40,.7)'; c.lineWidth = 3; // 削れるほどひびが増える
      for (var q = 0; q < Math.floor(dmg * 8); q++) { var qa = q * 2.4; c.beginPath(); c.moveTo(Math.cos(qa) * b.r * 0.15, Math.sin(qa) * b.r * 0.15); c.lineTo(Math.cos(qa + 0.3) * b.r * 0.55, Math.sin(qa + 0.3) * b.r * 0.55); c.lineTo(Math.cos(qa - 0.1) * b.r * 0.85, Math.sin(qa - 0.1) * b.r * 0.85); c.stroke(); }
      c.restore();
      c.strokeStyle = 'rgba(255,255,255,.2)'; c.lineWidth = 6; c.beginPath(); c.arc(b.x, b.y, b.r + 22, 0, 6.283); c.stroke();
      c.strokeStyle = '#ffe066'; c.beginPath(); c.arc(b.x, b.y, b.r + 22, -Math.PI / 2, -Math.PI / 2 + 6.283 * b.hp / b.max); c.stroke();
    }
    // 雷の線
    (s.bolts || []).forEach(function (b) {
      c.strokeStyle = 'rgba(255,240,150,' + (b.life / 0.35) + ')'; c.lineWidth = 4; c.beginPath(); c.moveTo(b.x + E.rnd(-30, 30), E.HUD_H);
      for (var yy = E.HUD_H + 40; yy < b.y; yy += 40) c.lineTo(b.x + E.rnd(-24, 24), yy); c.lineTo(b.x, b.y); c.stroke();
    });
    if (s.slowT > 0) { c.fillStyle = 'rgba(151,117,250,.12)'; c.fillRect(0, 0, E.W, E.H); }
    // 効いているアイテムと残り時間
    var act = [['slow', s.slowT, 5], ['rush', s.rushT, 5], ['blade', s.bladeT, 7]].filter(function (a) { return a[1] > 0; });
    act.forEach(function (a, i) { var x = 26 + i * 44, y = E.HUD_H + 22; s.drawItem(c, E, a[0], x, y, 13); c.fillStyle = 'rgba(255,255,255,.8)'; c.fillRect(x - 14, y + 17, 28 * a[1] / a[2], 3); });
    if (s.trail.length > 1) {
      c.lineCap = 'round'; c.lineJoin = 'round'; var big = s.bladeT > 0;
      for (var i = 1; i < s.trail.length; i++) { var a = s.trail[i - 1], b = s.trail[i], k = i / s.trail.length;
        c.strokeStyle = big ? 'rgba(120,230,255,' + (0.9 * k) + ')' : s.colRun >= 2 ? 'hsla(' + s.colH + ',100%,75%,' + (0.95 * k) + ')' : 'rgba(200,240,255,' + (0.9 * k) + ')'; c.lineWidth = big ? 6 + 40 * k : 2 + 10 * k; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); }
    }
  }
});
