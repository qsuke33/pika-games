/* 図形スラッシュ：指でなぞって、飛んでくる図形を切る。黒い爆弾は切らない */
E.run({
  id: 'slash', emoji: '⚔️',
  name: { ja: '図形スラッシュ', en: 'Shape Slash' },
  howto: { ja: '画面をなぞって、飛んでくる図形をスパッと切ろう！<br>一度に何個も切るとコンボ。<br>💣を切るか、図形を3つ落とすと終わり。', en: 'Swipe to slice the flying shapes!<br>Cut several in one swipe for a combo.<br>Slice a 💣 or miss 3 shapes and it\'s over.' },
  init: function (E) { this.objs = []; this.halves = []; this.trail = []; this.miss = 0; this.spawnT = 0.5; this.swipeN = 0; },
  spawn: function (E) {
    var n = E.irnd(1, Math.min(5, 1 + Math.floor(E.t / 12)));
    for (var i = 0; i < n; i++) {
      var bomb = E.t > 6 && Math.random() < Math.min(0.22, 0.08 + E.t / 300);
      var x = E.rnd(60, E.W - 60);
      this.objs.push({ x: x, y: E.H + 30, vx: (E.W / 2 - x) * E.rnd(0.3, 0.9) + E.rnd(-40, 40), vy: -E.rnd(640, 800), r: bomb ? 24 : E.rnd(24, 32),
        rot: 0, vr: E.rnd(-4, 4), sides: bomb ? 0 : E.pick([0, 3, 4, 5, 6]), h: E.irnd(0, 360), bomb: bomb });
    }
    if (E.t > 1) E.sfx(200, 0.12, 'sine', 0.04, 1.8);
  },
  shape: function (c, o, r) {
    c.beginPath();
    if (!o.sides) c.arc(0, 0, r, 0, 6.283);
    else for (var i = 0; i < o.sides; i++) { var a = i / o.sides * 6.283 - Math.PI / 2; c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
    c.closePath();
  },
  onDown: function (x, y) { this.trail = [{ x: x, y: y, t: 0 }]; this.swipeN = 0; },
  onMove: function (x, y, E, hover) {
    if (hover || !E.down) return;
    var p = this.trail[this.trail.length - 1]; this.trail.push({ x: x, y: y, t: 0 });
    if (!p) return;
    var s = this;
    for (var i = s.objs.length - 1; i >= 0; i--) {
      var o = s.objs[i];
      if (s.segDist(p.x, p.y, x, y, o.x, o.y) < o.r) {
        s.objs.splice(i, 1);
        if (o.bomb) { E.burst(o.x, o.y, '#ff6a00', 50, 500, 5); E.ring(o.x, o.y, '#ff6a00', 200); s.objs = []; return E.gameOver(); }
        s.swipeN++;
        var ang = Math.atan2(y - p.y, x - p.x), nx = -Math.sin(ang), ny = Math.cos(ang);
        [1, -1].forEach(function (d) { s.halves.push({ o: o, x: o.x, y: o.y, vx: o.vx * 0.4 + nx * d * 140, vy: Math.min(o.vy, 0) * 0.3 + ny * d * 140 - 60, rot: o.rot, vr: d * 6, side: d, rel: ang - o.rot, life: 1.4 }); });
        var col = E.hsl(o.h, 95, 62); E.burst(o.x, o.y, col, 22, 380, 4.5); E.ring(o.x, o.y, col, 60);
        var pts = 10 * s.swipeN; E.addScore(pts); E.text(o.x, o.y - 30, '+' + pts, col, 18 + s.swipeN * 3);
        E.sfx(900 + s.swipeN * 120, 0.08, 'sawtooth', 0.05, 0.5); E.shake(2 + s.swipeN);
        if (s.swipeN >= 3) { E.text(E.W / 2, 160, s.swipeN + ' COMBO!', '#ffe066', 38); E.flash('#fff', 0.15); }
      }
    }
  },
  onUp: function () { this.swipeN = 0; },
  segDist: function (x1, y1, x2, y2, px, py) {
    var dx = x2 - x1, dy = y2 - y1, l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / l)) : 0;
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  },
  update: function (dt, E) {
    var s = this, gv = 760;
    s.spawnT -= dt; if (s.spawnT <= 0) { s.spawn(E); s.spawnT = Math.max(0.7, 1.6 - E.t * 0.012); }
    for (var i = s.objs.length - 1; i >= 0; i--) {
      var o = s.objs[i]; o.vy += gv * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.rot += o.vr * dt;
      if (o.vy > 0 && o.y > E.H + 40) {
        s.objs.splice(i, 1);
        if (!o.bomb) { s.miss++; E.shake(6); E.sfx(120, 0.25, 'square', 0.06, 0.5); E.text(Math.max(40, Math.min(E.W - 40, o.x)), E.H - 40, '✕', '#ff5d5d', 36); if (s.miss >= 3) return E.gameOver(); }
      }
    }
    s.halves.forEach(function (h) { h.vy += gv * dt; h.x += h.vx * dt; h.y += h.vy * dt; h.rot += h.vr * dt; h.life -= dt; });
    s.halves = s.halves.filter(function (h) { return h.life > 0; });
    s.trail.forEach(function (p) { p.t += dt; }); s.trail = s.trail.filter(function (p) { return p.t < 0.15; });
  },
  draw: function (c, E) {
    var g = c.createLinearGradient(0, 0, 0, E.H); g.addColorStop(0, '#1a1036'); g.addColorStop(1, '#3b1747'); c.fillStyle = g; c.fillRect(-20, -20, E.W + 40, E.H + 40);
    var s = this; if (!s.objs) return;
    s.halves.forEach(function (h) {
      c.save(); c.globalAlpha = Math.min(1, h.life * 1.5); c.translate(h.x, h.y); c.rotate(h.rot);
      c.save(); c.rotate(h.rel); c.beginPath(); c.rect(-60, h.side > 0 ? 0 : -60, 120, 60); c.restore(); c.clip();
      s.shape(c, h.o, h.o.r); c.fillStyle = E.hsl(h.o.h, 90, 58); c.fill(); c.restore();
    });
    s.objs.forEach(function (o) {
      c.save(); c.translate(o.x, o.y); c.rotate(o.rot);
      if (o.bomb) { c.fillStyle = '#111'; c.beginPath(); c.arc(0, 0, o.r, 0, 6.283); c.fill(); c.strokeStyle = '#ff3b3b'; c.lineWidth = 3; c.stroke();
        c.rotate(-o.rot); c.font = '24px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('💣', 0, 1); }
      else { c.shadowColor = E.hsl(o.h, 95, 60); c.shadowBlur = 18; s.shape(c, o, o.r); c.fillStyle = E.hsl(o.h, 90, 60); c.fill(); c.shadowBlur = 0; c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.6)'; c.stroke(); }
      c.restore();
    });
    if (s.trail.length > 1) {
      c.lineCap = 'round'; c.lineJoin = 'round';
      for (var i = 1; i < s.trail.length; i++) { var a = s.trail[i - 1], b = s.trail[i], k = i / s.trail.length;
        c.strokeStyle = 'rgba(200,240,255,' + (0.9 * k) + ')'; c.lineWidth = 2 + 10 * k; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); }
    }
    if (E.state !== 'play') return;
    c.font = '800 22px system-ui, sans-serif'; c.textAlign = 'right'; c.textBaseline = 'middle';
    c.fillStyle = '#fff'; c.fillText('✕'.repeat(s.miss) + '○'.repeat(3 - s.miss), E.W - 16, 36);
  }
});
