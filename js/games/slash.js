/* 図形スラッシュ：指でなぞって、飛んでくる図形を切る。ステージごとに決まった数を切るとクリア。全10ステージ */
E.run({
  id: 'slash', emoji: '⚔️', STAGES: 10,
  name: { ja: '図形スラッシュ', en: 'Shape Slash' },
  howto: { ja: '画面をなぞって、飛んでくる図形をスパッと切ろう！<br>決まった数を切るとステージクリア。一度に何個も切るとコンボ。<br>💣を切るか、図形を3つ落とすと終わり。全10ステージ！', en: 'Swipe to slice the flying shapes!<br>Slice the target number to clear the stage. Cut several at once for a combo.<br>Slice a bomb or miss 3 shapes and it\'s over. 10 stages in all!' },
  init: function () { this.miss = 0; },
  setupStage: function (E) {
    var k = E.stage;
    this.objs = []; this.halves = []; this.trail = []; this.spawnT = 0.3; this.swipeN = 0; this.cut = 0; this.st = 0; this.missHere = 0;
    this.goal = 8 + k * 3;
    this.interval = Math.max(0.75, 1.55 - k * 0.08); this.maxN = Math.min(5, 1 + Math.floor((k + 1) / 2)); this.bombP = k === 1 ? 0 : Math.min(0.25, 0.05 + k * 0.02);
  },
  goalText: function (E) { return E.T({ ja: this.goal + '個 切ろう！', en: 'Slice ' + this.goal + '!' }); },
  progress: function (E) { var left = Math.max(0, this.goal - this.cut); return { v: this.cut / this.goal, text: E.T({ ja: 'あと ' + left + '個', en: left + ' to go' }) }; },
  hudRight: function (c, E, x, y) { E.drawHearts(c, x, y, 3 - this.miss, 3); },
  spawn: function (E) {
    var n = E.irnd(1, this.maxN);
    for (var i = 0; i < n; i++) {
      var bomb = this.st > 2 && Math.random() < this.bombP;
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
      if (s.segDist(p.x, p.y, x, y, o.x, o.y) < o.r) {
        s.objs.splice(i, 1);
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
  clear: function (E) {
    var s = this;
    // 画面に残った図形は全部まとめてはじけ、爆弾はしぼんで消える
    s.objs.forEach(function (o) { if (o.bomb) E.burst(o.x, o.y, '#888', 12, 120, 3); else { s.slice(o, Math.random() * 6.283, E); E.addScore(10); } });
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
    this.trail.forEach(function (p) { p.t += dt; }); this.trail = this.trail.filter(function (p) { return p.t < 0.15; });
  },
  update: function (dt, E) {
    var s = this, gv = 760; s.st += dt;
    s.spawnT -= dt; if (s.spawnT <= 0) { s.spawn(E); s.spawnT = s.interval * E.rnd(0.85, 1.15); }
    for (var i = s.objs.length - 1; i >= 0; i--) {
      var o = s.objs[i]; o.vy += gv * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.rot += o.vr * dt;
      if (o.vy > 0 && o.y > E.H + 40) {
        s.objs.splice(i, 1);
        if (!o.bomb) { s.miss++; s.missHere++; E.shake(6); E.sfx(120, 0.25, 'square', 0.06, 0.5); E.text(Math.max(40, Math.min(E.W - 40, o.x)), E.H - 40, '✕', '#ff5d5d', 36); if (s.miss >= 3) return E.gameOver(); }
      }
    }
    s.physics(dt, E);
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
      if (o.bomb) { c.rotate(-o.rot); E.drawBomb(c, 0, 0, o.r, E.t); }
      else { c.shadowColor = E.hsl(o.h, 95, 60); c.shadowBlur = 18; s.shape(c, o, o.r); c.fillStyle = E.hsl(o.h, 90, 60); c.fill(); c.shadowBlur = 0; c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.6)'; c.stroke(); }
      c.restore();
    });
    if (s.trail.length > 1) {
      c.lineCap = 'round'; c.lineJoin = 'round';
      for (var i = 1; i < s.trail.length; i++) { var a = s.trail[i - 1], b = s.trail[i], k = i / s.trail.length;
        c.strokeStyle = 'rgba(200,240,255,' + (0.9 * k) + ')'; c.lineWidth = 2 + 10 * k; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); }
    }
  }
});
