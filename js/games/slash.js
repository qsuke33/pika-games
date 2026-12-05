/* 図形スラッシュ：指でなぞって、飛んでくる図形を切る。ステージごとに決まった数を切るとクリア。全10ステージ */
E.run({
  id: 'slash', emoji: '⚔️', STAGES: 10,
  name: { ja: '図形スラッシュ', en: 'Shape Slash' },
  howto: { ja: '画面をなぞって、飛んでくる図形をスパッと切ろう！<br>決まった数を切るとステージクリア。一度に何個も切るとコンボ。<br>光るアイテムを切るとパワーアップ（スロー・ラッシュ・雷・ハート・大きな刃）。<br>💣を切るか、図形を3つ落とすと終わり。全10ステージ！', en: 'Swipe to slice the flying shapes!<br>Slice the target number to clear the stage. Cut several at once for a combo.<br>Slice glowing items to power up (slow-mo, rush, lightning, heart, big blade).<br>Slice a bomb or miss 3 shapes and it\'s over. 10 stages in all!' },
  // アイテム（切ると発動）：出始めるステージと効果の説明
  ITEMS: {
    slow: { from: 2, col: '#9775fa', ja: 'スロー！', en: 'SLOW-MO!', note: { ja: 'スロー：しばらく全部ゆっくりに', en: 'Slow-mo: everything slows down' } },
    rush: { from: 3, col: '#ff922b', ja: 'ラッシュ！', en: 'RUSH!', note: { ja: 'ラッシュ：図形がどっさり、爆弾なし', en: 'Rush: a flood of shapes, no bombs' } },
    bolt: { from: 4, col: '#fcc419', ja: 'カミナリ！', en: 'LIGHTNING!', note: { ja: '雷：画面の図形をまとめて切る', en: 'Lightning: slices every shape on screen' } },
    heart: { from: 5, col: '#ff6b8b', ja: 'ライフ +1', en: 'LIFE +1', note: { ja: 'ハート：ライフ+1（満タンなら得点）', en: 'Heart: +1 life (points if full)' } },
    blade: { from: 6, col: '#3bc9db', ja: 'ビッグブレード！', en: 'BIG BLADE!', note: { ja: '大きな刃：しばらく切れる幅が広く', en: 'Big blade: a much wider cut for a while' } }
  },
  newItems: function (E) {
    var self = this, out = [];
    Object.keys(this.ITEMS).forEach(function (k) { if (self.ITEMS[k].from === E.stage) out.push({ text: E.T(self.ITEMS[k].note), icon: function (c, x, y) { self.drawItem(c, E, k, x, y, 12); } }); });
    return out;
  },
  init: function () { this.miss = 0; },
  setupStage: function (E) {
    var k = E.stage;
    this.objs = []; this.halves = []; this.trail = []; this.bolts = []; this.slowT = 0; this.rushT = 0; this.bladeT = 0; this.spawnT = 0.3; this.swipeN = 0; this.cut = 0; this.st = 0; this.missHere = 0;
    this.goal = 8 + k * 3;
    this.interval = Math.max(0.75, 1.55 - k * 0.08); this.maxN = Math.min(5, 1 + Math.floor((k + 1) / 2)); this.bombP = k === 1 ? 0 : Math.min(0.25, 0.05 + k * 0.02);
  },
  goalText: function (E) { return E.T({ ja: this.goal + '個 切ろう！', en: 'Slice ' + this.goal + '!' }); },
  progress: function (E) { var left = Math.max(0, this.goal - this.cut); return { v: this.cut / this.goal, text: E.T({ ja: 'あと ' + left + '個', en: left + ' to go' }) }; },
  hudRight: function (c, E, x, y) { E.drawHearts(c, x, y, 3 - this.miss, 3); },
  spawn: function (E) {
    var rush = this.rushT > 0, n = rush ? E.irnd(3, 5) : E.irnd(1, this.maxN), self = this;
    var kinds = Object.keys(this.ITEMS).filter(function (k) { return self.ITEMS[k].from <= E.stage; });
    if (!rush && kinds.length && this.st > 1.5 && Math.random() < 0.2) {
      var ix = E.rnd(80, E.W - 80);
      this.objs.push({ x: ix, y: E.H + 30, vx: (E.W / 2 - ix) * E.rnd(0.2, 0.6), vy: -E.rnd(700, 790), r: 26, rot: 0, vr: 0, sides: 0, h: 0, bomb: false, item: E.pick(kinds) });
    }
    for (var i = 0; i < n; i++) {
      var bomb = !rush && this.st > 2 && Math.random() < this.bombP;
      var x = E.rnd(60, E.W - 60);
      this.objs.push({ x: x, y: E.H + 30, vx: (E.W / 2 - x) * E.rnd(0.3, 0.9) + E.rnd(-40, 40), vy: -E.rnd(660, 800), r: bomb ? 22 : E.rnd(24, 32),
        rot: 0, vr: E.rnd(-4, 4), sides: bomb ? 0 : E.pick([0, 3, 4, 5, 6]), h: E.irnd(0, 360), bomb: bomb });
    }
    E.sfx(200, 0.12, 'sine', 0.04, 1.8);
  },
  shape: function (c, o, r) {
    c.beginPath();
    if (!o.sides) c.arc(0, 0, r, 0, 6.283);
    else for (var i = 0; i < o.sides; i++) { var a = i / o.sides * 6.283 - Math.PI / 2; c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
    c.closePath();
  },
  onDown: function (x, y) { this.trail = [{ x: x, y: y, t: 0 }]; this.swipeN = 0; },
  slice: function (o, ang, E) {
    var s = this, nx = -Math.sin(ang), ny = Math.cos(ang);
    [1, -1].forEach(function (d) { s.halves.push({ o: o, x: o.x, y: o.y, vx: o.vx * 0.4 + nx * d * 150, vy: Math.min(o.vy, 0) * 0.3 + ny * d * 150 - 60, rot: o.rot, vr: d * 6, side: d, rel: ang - o.rot, life: 1.4 }); });
    var col = E.hsl(o.h, 95, 62); E.burst(o.x, o.y, col, 24, 400, 4.5); E.ring(o.x, o.y, col, 64);
  },
  onMove: function (x, y, E, hover) {
    if (hover || !E.down || E.state !== 'play') return;
    var p = this.trail[this.trail.length - 1]; this.trail.push({ x: x, y: y, t: 0 });
    if (!p) return;
    var s = this;
    for (var i = s.objs.length - 1; i >= 0; i--) {
      var o = s.objs[i];
      if (s.segDist(p.x, p.y, x, y, o.x, o.y) < o.r + (s.bladeT > 0 ? 30 : 0)) {
        s.objs.splice(i, 1);
        if (o.item) { s.useItem(o, E); if (E.state !== 'play') return; i = Math.min(i, s.objs.length); continue; }
        if (o.bomb) { E.burst(o.x, o.y, '#ff6a00', 60, 520, 5); E.ring(o.x, o.y, '#ff6a00', 220); s.objs = []; return E.gameOver(); }
        s.swipeN++; s.cut++;
        s.slice(o, Math.atan2(y - p.y, x - p.x), E);
        var pts = 10 * s.swipeN; E.addScore(pts); E.text(o.x, o.y - 30, '+' + pts, E.hsl(o.h, 95, 70), 18 + s.swipeN * 3);
        E.sfx(900 + s.swipeN * 120, 0.08, 'sawtooth', 0.05, 0.5); E.shake(2 + s.swipeN);
        if (s.swipeN >= 3) { E.text(E.W / 2, 170, s.swipeN + ' COMBO!', '#ffe066', 38 + s.swipeN * 2); E.flash('#fff', 0.15); }
        if (s.cut >= s.goal) return s.clear(E);
      }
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
      if (s.cut >= s.goal) return s.clear(E);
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
  onUp: function () { this.swipeN = 0; },
  segDist: function (x1, y1, x2, y2, px, py) {
    var dx = x2 - x1, dy = y2 - y1, l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / l)) : 0;
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  },
  physics: function (dt, E) {
    var gv = 760;
    this.halves.forEach(function (h) { h.vy += gv * dt; h.x += h.vx * dt; h.y += h.vy * dt; h.rot += h.vr * dt; h.life -= dt; });
    this.halves = this.halves.filter(function (h) { return h.life > 0; });
    if (this.bolts) { this.bolts.forEach(function (b) { b.life -= dt; }); this.bolts = this.bolts.filter(function (b) { return b.life > 0; }); }
    this.trail.forEach(function (p) { p.t += dt; }); this.trail = this.trail.filter(function (p) { return p.t < 0.15; });
  },
  update: function (dt, E) {
    var s = this, gv = 760, rdt = dt; s.st += dt;
    if (s.slowT > 0) s.slowT -= rdt; if (s.rushT > 0) s.rushT -= rdt; if (s.bladeT > 0) s.bladeT -= rdt;
    dt *= s.slowT > 0 ? 0.45 : 1; // スロー中は図形の動きと出現がゆっくり
    s.spawnT -= dt; if (s.spawnT <= 0) { s.spawn(E); s.spawnT = s.rushT > 0 ? 0.35 : s.interval * E.rnd(0.85, 1.15); }
    for (var i = s.objs.length - 1; i >= 0; i--) {
      var o = s.objs[i]; o.vy += gv * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.rot += o.vr * dt;
      if (o.vy > 0 && o.y > E.H + 40) {
        s.objs.splice(i, 1);
        if (!o.bomb && !o.item) { s.miss++; s.missHere++; E.shake(6); E.sfx(120, 0.25, 'square', 0.06, 0.5); E.text(Math.max(40, Math.min(E.W - 40, o.x)), E.H - 40, '✕', '#ff5d5d', 36); if (s.miss >= 3) return E.gameOver(); }
      }
    }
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
      c.save(); c.globalAlpha = Math.min(1, h.life * 1.5); c.translate(h.x, h.y); c.rotate(h.rot);
      c.save(); c.rotate(h.rel); c.beginPath(); c.rect(-60, h.side > 0 ? 0 : -60, 120, 60); c.restore(); c.clip();
      s.shape(c, h.o, h.o.r); c.fillStyle = E.hsl(h.o.h, 90, 58); c.fill(); c.restore();
    });
    s.objs.forEach(function (o) {
      c.save(); c.translate(o.x, o.y); c.rotate(o.rot);
      if (o.item) { c.rotate(-o.rot); s.drawItem(c, E, o.item, 0, 0, o.r); }
      else if (o.bomb) { c.rotate(-o.rot); E.drawBomb(c, 0, 0, o.r, E.t); }
      else { c.shadowColor = E.hsl(o.h, 95, 60); c.shadowBlur = 18; s.shape(c, o, o.r); c.fillStyle = E.hsl(o.h, 90, 60); c.fill(); c.shadowBlur = 0; c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.6)'; c.stroke(); }
      c.restore();
    });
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
        c.strokeStyle = big ? 'rgba(120,230,255,' + (0.9 * k) + ')' : 'rgba(200,240,255,' + (0.9 * k) + ')'; c.lineWidth = big ? 6 + 40 * k : 2 + 10 * k; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); }
    }
  }
});
