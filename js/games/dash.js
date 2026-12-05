/* タップダッシュ：自動で走るキャラをタップでジャンプ（2段まで）。星を集めて遠くまで */
E.run({
  id: 'dash', emoji: '🏃',
  name: { ja: 'タップダッシュ', en: 'Tap Dash' },
  howto: { ja: 'タップ（スペースキー）でジャンプ。空中でもう1回跳べます。<br>障害物と穴をよけて、⭐を集めながら走り続けよう！', en: 'Tap (or Space) to jump — you can jump again mid-air.<br>Dodge blocks and gaps, grab ⭐ and keep running!' },
  init: function (E) {
    this.gy = E.H - 140; this.p = { x: 90, y: this.gy, vy: 0, jumps: 0, rot: 0 };
    this.speed = 300; this.dist = 0; this.obs = []; this.stars = []; this.nextX = E.W + 200; this.ground = [{ x: -50, w: E.W + 400 }];
    this.groundEnd = E.W + 350; this.trailT = 0; this.cloud = [];
    for (var i = 0; i < 6; i++) this.cloud.push({ x: E.rnd(0, E.W), y: E.rnd(80, 300), s: E.rnd(0.2, 0.5) });
  },
  jump: function (E) {
    var p = this.p; if (p.jumps >= 2) return;
    p.vy = p.jumps ? -620 : -700; p.jumps++; E.sfx(p.jumps === 1 ? 420 : 620, 0.12, 'square', 0.05, 1.8);
    E.burst(p.x, p.y, '#ffffff', 8, 160, 3);
  },
  onDown: function (x, y, E) { this.jump(E); },
  onKey: function (k, E) { if (k === ' ' || k === 'ArrowUp') this.jump(E); },
  onGround: function (x) { return this.ground.some(function (g) { return x > g.x && x < g.x + g.w; }); },
  build: function (E) {
    while (this.groundEnd < E.W + 600) {
      var gap = Math.random() < Math.min(0.45, 0.15 + this.dist / 20000) ? E.rnd(90, 130 + this.speed * 0.08) : 0;
      var len = E.rnd(350, 700);
      var gx = this.groundEnd + gap;
      this.ground.push({ x: gx, w: len });
      var n = E.irnd(0, 2);
      for (var i = 0; i < n; i++) {
        var ox = gx + E.rnd(150, len - 80), tall = Math.random() < 0.35;
        this.obs.push({ x: ox, w: tall ? 30 : E.rnd(30, 60), h: tall ? E.rnd(70, 95) : E.rnd(32, 48) });
      }
      for (var k = 0; k < 4; k++) this.stars.push({ x: gx + 80 + k * 40, y: this.gy - (Math.random() < 0.5 ? 60 : 150), got: false });
      this.groundEnd = gx + len;
    }
  },
  update: function (dt, E) {
    var s = this, p = s.p, mv = s.speed * dt;
    s.speed = Math.min(620, 300 + s.dist / 40); s.dist += mv;
    s.score0 = (s.score0 || 0) + mv / 10; if (s.score0 >= 1) { var add = Math.floor(s.score0); s.score0 -= add; E.addScore(add); }
    [s.ground, s.obs, s.stars].forEach(function (a) { a.forEach(function (o) { o.x -= mv; }); });
    s.groundEnd -= mv; s.ground = s.ground.filter(function (g) { return g.x + g.w > -50; });
    s.obs = s.obs.filter(function (o) { return o.x + o.w > -50; }); s.stars = s.stars.filter(function (o) { return o.x > -30 && !o.got; });
    s.cloud.forEach(function (c) { c.x -= mv * c.s; if (c.x < -80) { c.x = E.W + 80; c.y = E.rnd(80, 300); } });
    s.build(E);
    p.vy += 2000 * dt; var ny = p.y + p.vy * dt;
    if (p.vy >= 0 && p.y <= s.gy && ny >= s.gy && s.onGround(p.x)) {
      if (p.jumps) { E.burst(p.x, s.gy, '#cfe8ff', 10, 140, 3); E.sfx(160, 0.06, 'triangle', 0.05); }
      ny = s.gy; p.vy = 0; p.jumps = 0;
    } else if (p.y >= s.gy - 0.5 && !s.onGround(p.x) && p.jumps === 0) p.jumps = 1;
    p.y = ny; p.rot = p.jumps ? p.rot + dt * 10 : 0;
    s.trailT -= dt; if (s.trailT <= 0) { s.trailT = 0.03; E.parts.push({ x: p.x - 14, y: p.y - 18, vx: -120, vy: -60, life: 0.35, max: 0.35, c: '#7ef0c6', s: 5 }); }
    for (var i = 0; i < s.obs.length; i++) { var o = s.obs[i];
      if (p.x + 14 > o.x && p.x - 14 < o.x + o.w && p.y > s.gy - o.h + 4) { E.burst(p.x, p.y - 18, '#7ef0c6', 40, 420, 5); return E.gameOver(); } }
    s.stars.forEach(function (st) { if (!st.got && Math.abs(st.x - p.x) < 26 && Math.abs(st.y - (p.y - 18)) < 34) {
      st.got = true; E.addScore(25); E.burst(st.x, st.y, '#ffe066', 14, 260, 3.5); E.text(st.x, st.y - 20, '+25', '#ffe066', 18); E.sfx(1100, 0.08, 'square', 0.04, 1.5); } });
    if (p.y > E.H + 60) { E.shake(10); return E.gameOver(); }
  },
  draw: function (c, E) {
    var g = c.createLinearGradient(0, 0, 0, E.H); g.addColorStop(0, '#2b5fd9'); g.addColorStop(1, '#ff9e6d'); c.fillStyle = g; c.fillRect(-20, -20, E.W + 40, E.H + 40);
    var s = this; if (!s.p) return;
    c.fillStyle = 'rgba(255,255,255,.5)'; s.cloud.forEach(function (cl) { c.beginPath(); c.ellipse(cl.x, cl.y, 50, 16, 0, 0, 6.283); c.fill(); });
    s.ground.forEach(function (gr) { c.fillStyle = '#2d1b4e'; c.fillRect(gr.x, s.gy, gr.w, E.H - s.gy + 20); c.fillStyle = '#7ef0c6'; c.fillRect(gr.x, s.gy, gr.w, 6); });
    s.obs.forEach(function (o) { c.fillStyle = '#ff4d6d'; c.fillRect(o.x, s.gy - o.h, o.w, o.h); c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(o.x, s.gy - o.h, o.w, 6); });
    c.font = '24px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle';
    s.stars.forEach(function (st) { E.drawStar(c, st.x, st.y + Math.sin(E.t * 6 + st.x * 0.05) * 4, 13); });
    var p = s.p; c.save(); c.translate(p.x, p.y - 18); c.rotate(p.rot);
    c.fillStyle = '#fff'; c.fillRect(-16, -16, 32, 32); c.fillStyle = '#2d1b4e'; c.fillRect(4, -8, 6, 8); c.restore();
    if (E.state !== 'play') return;
    c.fillStyle = '#fff'; c.font = '800 20px system-ui, sans-serif'; c.textAlign = 'left';
    c.fillText(Math.floor(s.dist / 50) + ' m', 16, 36);
  }
});
