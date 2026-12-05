/* タップダッシュ：自動で走るキャラをタップでジャンプ（2段まで）。ステージごとのゴールの旗まで走りきるとクリア。全10ステージ。
   ぶつかったり落ちたりするとライフが1つ減り、そのステージの最初からやり直し */
E.run({
  id: 'dash', emoji: '🏃', STAGES: 10, PX: 50, // 50px = 1m
  name: { ja: 'タップダッシュ', en: 'Tap Dash' },
  howto: { ja: 'タップ（スペースキー）でジャンプ。空中でもう1回跳べます。<br>障害物と穴をよけて、ゴールの旗まで走りきればステージクリア！<br>⭐を集めると高得点。ライフは3つ。全10ステージ！', en: 'Tap (or Space) to jump — you can jump again mid-air.<br>Dodge blocks and gaps and reach the goal flag to clear the stage!<br>Grab ⭐ for points. You have 3 lives. 10 stages in all!' },
  init: function (E) { this.lives = 3; this.gy = E.H - 140; this.cloud = []; for (var i = 0; i < 6; i++) this.cloud.push({ x: E.rnd(0, E.W), y: E.rnd(130, 320), s: E.rnd(0.2, 0.5) }); },
  setupStage: function (E) {
    var k = E.stage;
    this.L = 100 + k * 25; this.Lpx = this.L * this.PX;
    this.speed0 = 300 + k * 25; this.speed = this.speed0;
    this.gapP = Math.min(0.45, 0.1 + k * 0.035); this.obsMax = Math.min(3, 1 + Math.floor(k / 3)); this.tallP = 0.2 + k * 0.03;
    this.reset(E);
  },
  reset: function (E) {
    this.p = { x: 90, y: this.gy, vy: 0, jumps: 0, rot: 0 };
    this.sd = 0; this.obs = []; this.stars = []; this.ground = [{ x: -50, w: E.W + 450 }]; this.groundEnd = E.W + 400;
    this.trailT = 0; this.deadT = 0; this.got = 0; this.spawned = 0; this.acc = 0;
  },
  goalText: function (E) { return E.T({ ja: this.L + 'm 走りきろう！', en: 'Run ' + this.L + 'm!' }); },
  progress: function (E) { var left = Math.max(0, Math.ceil((this.Lpx - this.sd) / this.PX)); return { v: this.sd / this.Lpx, text: E.T({ ja: 'ゴールまで ' + left + 'm', en: left + 'm to goal' }) }; },
  hudRight: function (c, E, x, y) { E.drawHearts(c, x, y, this.lives, 3); },
  flagX: function () { return this.p.x + (this.Lpx - this.sd); },
  jump: function (E) {
    var p = this.p; if (!p || p.jumps >= 2 || this.deadT > 0) return;
    p.vy = p.jumps ? -620 : -700; p.jumps++; E.sfx(p.jumps === 1 ? 420 : 620, 0.12, 'square', 0.05, 1.8);
    E.burst(p.x, p.y, '#ffffff', 8, 160, 3);
  },
  onDown: function (x, y, E) { this.jump(E); },
  onKey: function (k, E) { if (k === ' ' || k === 'ArrowUp') this.jump(E); },
  onGround: function (x) { return this.ground.some(function (g) { return x > g.x && x < g.x + g.w; }); },
  build: function (E) {
    var fx = this.flagX();
    while (this.groundEnd < E.W + 700) {
      var gap = Math.random() < this.gapP ? E.rnd(90, 125 + this.speed * 0.08) : 0;
      if (gap && Math.abs(this.groundEnd - fx) < 260) gap = 0; // ゴール前後に穴は作らない
      var len = E.rnd(350, 700), gx = this.groundEnd + gap;
      this.ground.push({ x: gx, w: len });
      var n = E.irnd(0, this.obsMax);
      for (var i = 0; i < n; i++) {
        var ox = gx + E.rnd(150, len - 80), tall = Math.random() < this.tallP;
        if (Math.abs(ox - fx) < 220 || ox > fx + 400) continue; // ゴール付近には置かない
        this.obs.push({ x: ox, w: tall ? 30 : E.rnd(30, 60), h: tall ? E.rnd(70, 95) : E.rnd(32, 48) });
      }
      for (var j = 0; j < 4; j++) { var sx = gx + 80 + j * 40; if (sx < fx - 40) { this.stars.push({ x: sx, y: this.gy - (Math.random() < 0.5 ? 60 : 150), got: false }); this.spawned++; } }
      this.groundEnd = gx + len;
    }
  },
  die: function (E) {
    var p = this.p; this.deadT = 1.1; this.lives--;
    E.burst(p.x, p.y - 18, '#7ef0c6', 44, 440, 5); E.shake(12); E.boom(0.3); E.flash('#ff4d4d', 0.3);
    if (this.lives <= 0) { this.deadT = 0; return E.gameOver(); }
  },
  update: function (dt, E) {
    var s = this, p = s.p;
    if (s.deadT > 0) {
      s.deadT -= dt;
      if (s.deadT <= 0) { s.reset(E); E.text(E.W / 2, E.H / 2, E.T({ ja: 'もう一度！', en: 'Try again!' }), '#fff', 36); E.sfx(523, 0.15, 'square', 0.05); }
      return;
    }
    s.speed = Math.min(s.speed0 + 120, s.speed0 + s.sd / 60);
    var mv = s.speed * dt; s.sd += mv;
    s.acc += mv / 10; if (s.acc >= 1) { var add = Math.floor(s.acc); s.acc -= add; E.addScore(add); }
    [s.ground, s.obs, s.stars].forEach(function (a) { a.forEach(function (o) { o.x -= mv; }); });
    s.groundEnd -= mv; s.ground = s.ground.filter(function (g) { return g.x + g.w > -50; });
    s.obs = s.obs.filter(function (o) { return o.x + o.w > -50; }); s.stars = s.stars.filter(function (o) { return o.x > -30 && !o.got; });
    s.cloud.forEach(function (c) { c.x -= mv * c.s; if (c.x < -80) { c.x = E.W + 80; c.y = E.rnd(130, 320); } });
    s.build(E);
    p.vy += 2000 * dt; var ny = p.y + p.vy * dt;
    if (p.vy >= 0 && p.y <= s.gy && ny >= s.gy && s.onGround(p.x)) {
      if (p.jumps) { E.burst(p.x, s.gy, '#cfe8ff', 10, 140, 3); E.sfx(160, 0.06, 'triangle', 0.05); }
      ny = s.gy; p.vy = 0; p.jumps = 0;
    } else if (p.y >= s.gy - 0.5 && !s.onGround(p.x) && p.jumps === 0) p.jumps = 1;
    p.y = ny; p.rot = p.jumps ? p.rot + dt * 10 : 0;
    s.trailT -= dt; if (s.trailT <= 0) { s.trailT = 0.03; E.parts.push({ x: p.x - 14, y: p.y - 18, vx: -120, vy: -60, life: 0.35, max: 0.35, c: '#7ef0c6', s: 5, g: 1 }); }
    for (var i = 0; i < s.obs.length; i++) { var o = s.obs[i];
      if (p.x + 14 > o.x && p.x - 14 < o.x + o.w && p.y > s.gy - o.h + 4) return s.die(E); }
    s.stars.forEach(function (st) { if (!st.got && Math.abs(st.x - p.x) < 26 && Math.abs(st.y - (p.y - 18)) < 34) {
      st.got = true; s.got++; E.addScore(25); E.burst(st.x, st.y, '#ffe066', 16, 270, 3.5); E.text(st.x, st.y - 20, '+25', '#ffe066', 18); E.sfx(1100, 0.08, 'square', 0.04, 1.5); } });
    if (p.y > E.H + 60) return s.die(E);
    if (s.sd >= s.Lpx) {
      var ratio = s.spawned ? s.got / s.spawned : 1;
      E.burst(p.x, p.y - 18, '#ffe066', 50, 420, 4.5);
      if (s.lives < 3) { s.lives++; E.text(E.W / 2, E.H - 200, E.T({ ja: 'ライフ +1', en: 'LIFE +1' }), '#ff8aa0', 26); }
      E.stageClear(300 * E.stage + s.got * 10, ratio >= 0.7 ? 3 : ratio >= 0.4 ? 2 : 1);
    }
  },
  draw: function (c, E) {
    var top = E.hsl(225 - E.stage * 8, 70, 50), bot = E.hsl(20 + E.stage * 4, 95, 70);
    var g = c.createLinearGradient(0, 0, 0, E.H); g.addColorStop(0, top); g.addColorStop(1, bot); c.fillStyle = g; c.fillRect(-20, -20, E.W + 40, E.H + 40);
    var s = this; if (!s.p) return;
    c.fillStyle = 'rgba(255,255,255,.5)'; s.cloud.forEach(function (cl) { c.beginPath(); c.ellipse(cl.x, cl.y, 50, 16, 0, 0, 6.283); c.fill(); });
    s.ground.forEach(function (gr) { c.fillStyle = '#2d1b4e'; c.fillRect(gr.x, s.gy, gr.w, E.H - s.gy + 20); c.fillStyle = '#7ef0c6'; c.fillRect(gr.x, s.gy, gr.w, 6); });
    // ゴールの旗
    var fx = s.flagX();
    if (fx < E.W + 60) {
      c.fillStyle = '#fff'; c.fillRect(fx - 2, s.gy - 130, 5, 130);
      for (var yy = 0; yy < 4; yy++) for (var xx = 0; xx < 6; xx++) { c.fillStyle = (xx + yy) % 2 ? '#111' : '#fff'; c.fillRect(fx + 3 + xx * 9, s.gy - 130 + yy * 9 + Math.sin(E.t * 8 + xx) * 2, 9, 9); }
      E.outlined(c, 'GOAL', fx + 30, s.gy - 150, 18, '#ffd166');
      c.fillStyle = 'rgba(255,209,102,.25)'; c.fillRect(fx - 20, s.gy - 4, 40, 8);
    }
    s.obs.forEach(function (o) { c.fillStyle = '#ff4d6d'; c.fillRect(o.x, s.gy - o.h, o.w, o.h); c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(o.x, s.gy - o.h, o.w, 6); });
    s.stars.forEach(function (st) { E.drawStar(c, st.x, st.y + Math.sin(E.t * 6 + st.x * 0.05) * 4, 13); });
    var p = s.p;
    if (s.deadT <= 0) { c.save(); c.translate(p.x, p.y - 18); c.rotate(p.rot); c.fillStyle = '#fff'; c.fillRect(-16, -16, 32, 32); c.fillStyle = '#2d1b4e'; c.fillRect(4, -8, 6, 8); c.restore(); }
    if (E.state === 'title') return;
    E.drawStar(c, 26, E.HUD_H + 20, 10); E.outlined(c, '× ' + s.got, 42, E.HUD_H + 21, 16, '#fff', 'left');
  }
});
