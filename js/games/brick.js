/* ブロッククラッシュ：パドルで玉を打ち返してブロックを全部こわすとステージクリア。全10ステージ（形がステージごとに変わる） */
E.run({
  id: 'brick', emoji: '🧱', STAGES: 10,
  name: { ja: 'ブロッククラッシュ', en: 'Brick Crush' },
  howto: { ja: '指（マウス）を左右に動かしてバーを操作。<br>ブロックを全部こわすとステージクリア！ ⭐を取ると玉が3倍に。<br>玉を全部落とすとライフが減ります。全10ステージ！', en: 'Slide your finger (or mouse) to move the bar.<br>Break every brick to clear the stage! Grab ⭐ to triple your balls.<br>Lose all balls and you lose a life. 10 stages in all!' },
  // ステージの形（8列）。. = なし、1〜3 = かたさ
  MAPS: [
    ['11111111', '11111111', '11111111', '11111111'],
    ['11111111', '12111121', '11111111', '12111121', '11111111'],
    ['...11...', '..1111..', '.111111.', '11122111', '11111111'],
    ['...22...', '..2112..', '.211112.', '21111112', '.211112.', '..2112..', '...22...'],
    ['22222222', '........', '11111111', '11111111', '........', '22222222'],
    ['.11..11.', '11111111', '11122111', '11111111', '.111111.', '..1111..', '...11...'],
    ['22....22', '21....12', '21.11.12', '21.11.12', '21....12', '22222222'],
    ['.111111.', '11211211', '11111111', '12111121', '11222211', '.111111.'],
    ['22222222', '21111112', '21133112', '21133112', '21111112', '22222222'],
    ['33222233', '32111123', '21111112', '11133111', '21111112', '32111123', '33222233', '11111111']
  ],
  init: function (E) { this.lives = 3; this.px = E.W / 2; this.pw = 92; },
  setupStage: function (E) {
    var k = E.stage, map = this.MAPS[k - 1], bw = (E.W - 20) / 8;
    this.bricks = []; this.items = []; this.combo = 0; this.lostHere = 0;
    for (var r = 0; r < map.length; r++) for (var c = 0; c < 8; c++) {
      var hp = Number(map[r][c]) || 0; if (!hp) continue;
      this.bricks.push({ x: 10 + c * bw, y: E.HUD_H + 34 + r * 26, w: bw - 4, h: 22, hp: hp, max: hp, h0: (r * 30 + k * 37) % 360, hit: 0 });
    }
    this.total = this.bricks.length; this.squash = 0;
    this.serve(E);
  },
  goalText: function (E) { return E.T({ ja: 'ブロックを全部こわそう！', en: 'Break all the bricks!' }); },
  progress: function (E) { var left = this.bricks.length; return { v: 1 - left / this.total, text: E.T({ ja: 'あと ' + left + '個', en: left + ' left' }) }; },
  hudRight: function (c, E, x, y) { E.drawHearts(c, x, y, this.lives, 3); },
  serve: function (E) { this.balls = [{ x: this.px, y: E.H - 80, vx: 0, vy: 0, stuck: true }]; this.speed = 390 + E.stage * 22; },
  launch: function (E) { var s = this; s.balls.forEach(function (b) { if (b.stuck) { b.stuck = false; var a = -Math.PI / 2 + (Math.random() - 0.5) * 0.6; b.vx = Math.cos(a) * s.speed; b.vy = Math.sin(a) * s.speed; E.sfx(500, 0.08, 'square', 0.05, 1.5); } }); },
  onDown: function (x, y, E) { this.px = x; this.launch(E); },
  onMove: function (x) { if (this.balls) this.px = x; },
  onKey: function (k, E) { if (k === ' ' || k === 'ArrowUp') this.launch(E); },
  update: function (dt, E) {
    var s = this, py = E.H - 60, top = E.HUD_H + 6;
    if (E.keys.ArrowLeft) s.px -= 520 * dt; if (E.keys.ArrowRight) s.px += 520 * dt;
    s.px = Math.max(s.pw / 2, Math.min(E.W - s.pw / 2, s.px));
    if (s.squash > 0) s.squash -= dt * 4;
    s.bricks.forEach(function (r) { if (r.hit > 0) r.hit -= dt * 5; });
    for (var i = s.balls.length - 1; i >= 0; i--) {
      var b = s.balls[i];
      if (b.stuck) { b.x = s.px; b.y = py - 12; continue; }
      for (var k = 0; k < 3; k++) {
        b.x += b.vx * dt / 3; b.y += b.vy * dt / 3;
        if (b.x < 7) { b.x = 7; b.vx = Math.abs(b.vx); } if (b.x > E.W - 7) { b.x = E.W - 7; b.vx = -Math.abs(b.vx); }
        if (b.y < top) { b.y = top; b.vy = Math.abs(b.vy); }
        if (b.vy > 0 && b.y > py - 7 && b.y < py + 10 && Math.abs(b.x - s.px) < s.pw / 2 + 6) {
          var off = (b.x - s.px) / (s.pw / 2), a = -Math.PI / 2 + off * 1.05, sp = Math.hypot(b.vx, b.vy);
          b.vx = Math.cos(a) * sp; b.vy = Math.sin(a) * sp; b.y = py - 7; s.combo = 0; s.squash = 1; E.sfx(300, 0.05, 'square', 0.05);
        }
        for (var j = s.bricks.length - 1; j >= 0; j--) {
          var r = s.bricks[j];
          if (b.x > r.x - 6 && b.x < r.x + r.w + 6 && b.y > r.y - 6 && b.y < r.y + r.h + 6) {
            var ox = Math.min(b.x - (r.x - 6), r.x + r.w + 6 - b.x), oy = Math.min(b.y - (r.y - 6), r.y + r.h + 6 - b.y);
            if (ox < oy) b.vx *= -1; else b.vy *= -1;
            r.hp--; r.hit = 1; s.combo++;
            if (r.hp <= 0) {
              s.bricks.splice(j, 1); var cx = r.x + r.w / 2, cy = r.y + r.h / 2, col = E.hsl(r.h0, 90, 62);
              E.burst(cx, cy, col, 22, 300, 4.5); E.ring(cx, cy, col, 40); E.shake(4); E.pop(s.combo);
              var pts = 10 * s.combo * r.max; E.addScore(pts); if (s.combo > 2) E.text(cx, cy, '+' + pts, '#fff', 14 + Math.min(16, s.combo));
              if (s.combo === 10 || s.combo === 20 || s.combo === 30) { E.text(E.W / 2, E.H / 2, s.combo + ' COMBO!', '#ffe066', 40); E.flash('#fff6c0', 0.2); }
              if (Math.random() < 0.18) s.items.push({ x: cx, y: cy });
            } else { E.burst(b.x, b.y, '#fff', 8, 160, 3); E.sfx(520, 0.05, 'square', 0.04); }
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
        E.flash('#fff3b0', 0.2); E.sfx(660, 0.2, 'triangle', 0.08, 2); E.burst(it.x, py, '#ffe066', 20, 260, 3.5);
      } else if (it.y > E.H + 20) s.items.splice(i, 1);
    }
    if (s.bricks.length === 0) {
      var rating = s.lostHere === 0 ? 3 : s.lostHere === 1 ? 2 : 1;
      var fb = 0;
      if (s.lives < 3) { s.lives++; E.text(E.W / 2, E.H - 120, E.T({ ja: 'ライフ +1', en: 'LIFE +1' }), '#ff8aa0', 26); }
      else { fb = 500 * E.stage; E.text(E.W / 2, E.H - 120, E.T({ ja: 'ライフ満タンボーナス！', en: 'FULL LIFE BONUS!' }), '#ff8aa0', 24); }
      s.balls.forEach(function (b) { E.burst(b.x, b.y, '#bfefff', 14, 240, 3); });
      return E.stageClear(300 * E.stage + 100 * s.balls.length + fb, rating);
    }
    if (s.balls.length === 0) {
      s.lives--; s.lostHere++; E.shake(10); E.boom(0.2); E.flash('#ff4d4d', 0.25);
      if (s.lives <= 0) return E.gameOver();
      s.items = []; s.serve(E);
    }
  },
  draw: function (c, E) {
    var g = c.createLinearGradient(0, 0, 0, E.H); g.addColorStop(0, '#0b1d33'); g.addColorStop(1, E.hsl(200 + E.stage * 12, 55, 18)); c.fillStyle = g; c.fillRect(-20, -20, E.W + 40, E.H + 40);
    var s = this; if (!s.bricks) return;
    var few = s.bricks.length <= 4;
    s.bricks.forEach(function (r) {
      var l = r.hp === 3 ? 34 : r.hp === 2 ? 46 : 62;
      c.fillStyle = r.hit > 0 ? '#fff' : E.hsl(r.h0, 85, l); c.fillRect(r.x, r.y, r.w, r.h);
      c.fillStyle = 'rgba(255,255,255,.28)'; c.fillRect(r.x, r.y, r.w, 5);
      if (r.hp > 1) { c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 2; c.strokeRect(r.x + 2, r.y + 2, r.w - 4, r.h - 4); }
      if (r.hp > 2) { c.strokeRect(r.x + 6, r.y + 6, r.w - 12, r.h - 12); }
      if (few) { c.strokeStyle = 'rgba(255,230,102,' + (0.5 + 0.5 * Math.sin(E.t * 8)) + ')'; c.lineWidth = 3; c.strokeRect(r.x - 2, r.y - 2, r.w + 4, r.h + 4); }
    });
    s.items.forEach(function (it) { E.drawStar(c, it.x, it.y, 13); });
    c.globalCompositeOperation = 'lighter';
    s.balls.forEach(function (b) { c.fillStyle = 'rgba(120,220,255,.35)'; c.beginPath(); c.arc(b.x, b.y, 12, 0, 6.283); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(b.x, b.y, 6, 0, 6.283); c.fill(); });
    c.globalCompositeOperation = 'source-over';
    var py = E.H - 60, sq = Math.max(0, s.squash), w = s.pw * (1 + sq * 0.12), h = 14 * (1 - sq * 0.25);
    c.fillStyle = '#7ef0c6'; c.beginPath(); c.roundRect ? c.roundRect(s.px - w / 2, py + (14 - h), w, h, 7) : c.rect(s.px - w / 2, py, w, h); c.fill();
    if (E.state === 'play' || E.state === 'intro') {
      if (s.balls.length && s.balls[0].stuck && E.state === 'play') E.outlined(c, E.T({ ja: 'タップで発射', en: 'Tap to launch' }), E.W / 2, E.H / 2 + 140, 18, '#fff');
      if (s.balls.length > 1) E.outlined(c, '× ' + s.balls.length, 30, E.HUD_H + 18, 16, '#ffe066', 'left');
    }
  }
});
