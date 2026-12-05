/* ブロッククラッシュ：パドルで玉を打ち返してブロックを壊す。アイテムで玉が増える */
E.run({
  id: 'brick', emoji: '🧱',
  name: { ja: 'ブロッククラッシュ', en: 'Brick Crush' },
  howto: { ja: '指（マウス）を左右に動かしてバーを操作。<br>⭐を取ると玉が3倍に！<br>玉を全部落とすとライフが減ります。', en: 'Slide your finger (or mouse) to move the bar.<br>Grab ⭐ to triple your balls!<br>Lose all balls and you lose a life.' },
  init: function (E) { this.level = 1; this.lives = 3; this.px = E.W / 2; this.pw = 90; this.newLevel(E); },
  newLevel: function (E) {
    this.bricks = []; this.items = []; this.combo = 0;
    var cols = 8, rows = Math.min(9, 4 + this.level), bw = (E.W - 20) / cols;
    for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) {
      if (this.level > 1 && Math.random() < 0.12) continue;
      var hp = r < this.level - 2 ? 2 : 1;
      this.bricks.push({ x: 10 + c * bw, y: 110 + r * 26, w: bw - 4, h: 22, hp: hp, h0: (r * 34 + this.level * 50) % 360 });
    }
    this.serve(E);
  },
  serve: function (E) { this.balls = [{ x: this.px, y: E.H - 80, vx: 0, vy: 0, stuck: true }]; this.speed = 400 + this.level * 25; },
  launch: function () { var s = this; s.balls.forEach(function (b) { if (b.stuck) { b.stuck = false; var a = -Math.PI / 2 + (Math.random() - 0.5) * 0.6; b.vx = Math.cos(a) * s.speed; b.vy = Math.sin(a) * s.speed; } }); },
  onDown: function (x) { this.px = x; this.launch(); },
  onMove: function (x, y, E, hover) { this.px = x; },
  onKey: function (k) { if (k === ' ' || k === 'ArrowUp') this.launch(); },
  update: function (dt, E) {
    var s = this, py = E.H - 60;
    if (E.keys.ArrowLeft) s.px -= 500 * dt; if (E.keys.ArrowRight) s.px += 500 * dt;
    s.px = Math.max(s.pw / 2, Math.min(E.W - s.pw / 2, s.px));
    for (var i = s.balls.length - 1; i >= 0; i--) {
      var b = s.balls[i];
      if (b.stuck) { b.x = s.px; b.y = py - 12; continue; }
      var steps = 3; for (var k = 0; k < steps; k++) {
        b.x += b.vx * dt / steps; b.y += b.vy * dt / steps;
        if (b.x < 7) { b.x = 7; b.vx = Math.abs(b.vx); } if (b.x > E.W - 7) { b.x = E.W - 7; b.vx = -Math.abs(b.vx); }
        if (b.y < 90) { b.y = 90; b.vy = Math.abs(b.vy); }
        if (b.vy > 0 && b.y > py - 7 && b.y < py + 10 && Math.abs(b.x - s.px) < s.pw / 2 + 6) {
          var off = (b.x - s.px) / (s.pw / 2), a = -Math.PI / 2 + off * 1.05, sp = Math.hypot(b.vx, b.vy);
          b.vx = Math.cos(a) * sp; b.vy = Math.sin(a) * sp; b.y = py - 7; s.combo = 0; E.sfx(300, 0.05, 'square', 0.05);
        }
        for (var j = s.bricks.length - 1; j >= 0; j--) {
          var r = s.bricks[j];
          if (b.x > r.x - 6 && b.x < r.x + r.w + 6 && b.y > r.y - 6 && b.y < r.y + r.h + 6) {
            var ox = Math.min(b.x - (r.x - 6), r.x + r.w + 6 - b.x), oy = Math.min(b.y - (r.y - 6), r.y + r.h + 6 - b.y);
            if (ox < oy) b.vx *= -1; else b.vy *= -1;
            r.hp--; s.combo++;
            if (r.hp <= 0) {
              s.bricks.splice(j, 1); var cx = r.x + r.w / 2, cy = r.y + r.h / 2, col = E.hsl(r.h0, 90, 62);
              E.burst(cx, cy, col, 18, 280, 4); E.shake(4); E.pop(s.combo);
              var pts = 10 * s.combo; E.addScore(pts); if (s.combo > 2) E.text(cx, cy, '+' + pts, '#fff', 14 + Math.min(16, s.combo));
              if (Math.random() < 0.16) s.items.push({ x: cx, y: cy });
            } else { E.burst(b.x, b.y, '#fff', 6, 150, 3); E.sfx(520, 0.05, 'square', 0.04); }
            break;
          }
        }
      }
      if (b.y > E.H + 20) s.balls.splice(i, 1);
    }
    for (i = s.items.length - 1; i >= 0; i--) {
      var it = s.items[i]; it.y += 170 * dt;
      if (it.y > py - 12 && it.y < py + 14 && Math.abs(it.x - s.px) < s.pw / 2 + 12) {
        s.items.splice(i, 1); var add = [];
        s.balls.forEach(function (b) { if (b.stuck) return; var sp = Math.hypot(b.vx, b.vy), a0 = Math.atan2(b.vy, b.vx);
          [-0.5, 0.5].forEach(function (d) { add.push({ x: b.x, y: b.y, vx: Math.cos(a0 + d) * sp, vy: Math.sin(a0 + d) * sp }); }); });
        s.balls = s.balls.concat(add.slice(0, 60)); E.text(it.x, py - 40, E.T({ ja: '玉が3倍！', en: 'TRIPLE!' }), '#ffe066', 26);
        E.flash('#fff3b0', 0.2); E.sfx(660, 0.2, 'triangle', 0.08, 2);
      } else if (it.y > E.H + 20) s.items.splice(i, 1);
    }
    if (s.balls.length === 0) {
      s.lives--; E.shake(10); E.boom(0.2);
      if (s.lives <= 0) return E.gameOver();
      s.items = []; s.serve(E);
    }
    if (s.bricks.length === 0) {
      E.addScore(500 * s.level); E.text(E.W / 2, E.H / 2, E.T({ ja: 'ステージクリア！', en: 'STAGE CLEAR!' }), '#7ef0c6', 40); E.flash('#fff', 0.3);
      E.sfx(660, 0.12, 'square', 0.07); setTimeout(function () { E.sfx(990, 0.25, 'square', 0.07); }, 120);
      s.level++; s.newLevel(E);
    }
  },
  draw: function (c, E) {
    var g = c.createLinearGradient(0, 0, 0, E.H); g.addColorStop(0, '#0b1d33'); g.addColorStop(1, '#12324d'); c.fillStyle = g; c.fillRect(-20, -20, E.W + 40, E.H + 40);
    var s = this; if (!s.bricks) return;
    s.bricks.forEach(function (r) { c.fillStyle = E.hsl(r.h0, 85, r.hp > 1 ? 42 : 60); c.fillRect(r.x, r.y, r.w, r.h); c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(r.x, r.y, r.w, 5); if (r.hp > 1) { c.strokeStyle = '#fff'; c.lineWidth = 2; c.strokeRect(r.x + 2, r.y + 2, r.w - 4, r.h - 4); } });
    c.font = '22px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    s.items.forEach(function (it) { c.fillText('⭐', it.x, it.y); });
    c.globalCompositeOperation = 'lighter';
    s.balls.forEach(function (b) { c.fillStyle = 'rgba(120,220,255,.35)'; c.beginPath(); c.arc(b.x, b.y, 12, 0, 6.283); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(b.x, b.y, 6, 0, 6.283); c.fill(); });
    c.globalCompositeOperation = 'source-over';
    var py = E.H - 60; c.fillStyle = '#7ef0c6'; c.beginPath(); c.roundRect ? c.roundRect(s.px - s.pw / 2, py, s.pw, 14, 7) : c.rect(s.px - s.pw / 2, py, s.pw, 14); c.fill();
    if (E.state !== 'play') return;
    c.fillStyle = '#fff'; c.textAlign = 'left'; c.font = '800 20px system-ui, sans-serif'; c.fillText('STAGE ' + s.level, 16, 40);
    c.textAlign = 'right'; c.fillText('❤️'.repeat(Math.max(0, s.lives)), E.W - 16, 40);
    if (s.balls.length && s.balls[0].stuck) { c.textAlign = 'center'; c.font = '700 18px system-ui, sans-serif'; c.fillText(E.T({ ja: 'タップで発射', en: 'Tap to launch' }), E.W / 2, E.H / 2 + 120); }
    if (s.balls.length > 1) { c.textAlign = 'left'; c.font = '700 16px system-ui, sans-serif'; c.fillStyle = '#ffe066'; c.fillText('× ' + s.balls.length, 16, 70); }
  }
});
