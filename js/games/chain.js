/* 連鎖バースト：1ステージ3回のタップで爆発を起こし、ただよう玉を連鎖させて割る。全10ステージ */
E.run({
  id: 'chain', emoji: '💥', STAGES: 10, TAPS: 3, BR: 58,
  name: { ja: '連鎖バースト', en: 'Chain Burst' },
  howto: { ja: 'タップすると爆発！ 触れた玉も次々に爆発して連鎖します。<br>1ステージで3回タップできます。<br>ノルマの数を割ればステージクリア。全10ステージ！', en: 'Tap to set off a blast! Every orb it touches explodes too.<br>You get 3 taps per stage.<br>Pop enough orbs to clear the stage. 10 stages in all!' },
  init: function () {},
  setupStage: function (E, k) {
    k = k || E.stage;
    var n = Math.min(70, 20 + k * 5);
    this.n = n; this.goal = Math.min(n - 3, Math.round(n * Math.min(0.9, 0.35 + k * 0.05)));
    this.orbs = []; this.blasts = []; this.popped = 0; this.taps = this.TAPS; this.chainN = 0; this.endT = 0; this.goalShown = false;
    for (var i = 0; i < n; i++) {
      var a = Math.random() * 6.283, v = E.rnd(35, 70 + k * 4);
      this.orbs.push({ x: E.rnd(20, E.W - 20), y: E.rnd(E.HUD_H + 20, E.H - 20), vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 9, h: E.irnd(0, 360) });
    }
  },
  goalText: function (E) { return E.T({ ja: this.n + '個中 ' + this.goal + '個 割ろう！', en: 'Pop ' + this.goal + ' of ' + this.n + '!' }); },
  progress: function (E) {
    return { v: this.popped / this.goal, text: this.popped >= this.goal ? E.T({ ja: 'ノルマ達成！', en: 'GOAL!' }) : E.T({ ja: 'あと ' + (this.goal - this.popped) + '個', en: (this.goal - this.popped) + ' to go' }) };
  },
  hudRight: function (c, E, x, y) { E.drawDots(c, x, y, this.taps, this.TAPS); },
  onDown: function (x, y, E) {
    if (this.taps <= 0) return;
    this.taps--; this.chainN = 0; this.blasts.push({ x: x, y: y, r: 0, t: 0, h: 50, n: 0 });
    E.sfx(180, 0.25, 'sawtooth', 0.08, 0.4); E.shake(4); E.ring(x, y, '#fff', 80);
  },
  move: function (dt, E) {
    var top = E.HUD_H + 9;
    this.orbs.forEach(function (o) {
      o.x += o.vx * dt; o.y += o.vy * dt;
      if (o.x < o.r || o.x > E.W - o.r) { o.vx *= -1; o.x = Math.max(o.r, Math.min(E.W - o.r, o.x)); }
      if (o.y < top || o.y > E.H - o.r) { o.vy *= -1; o.y = Math.max(top, Math.min(E.H - o.r, o.y)); }
    });
  },
  update: function (dt, E) {
    var s = this; s.move(dt, E);
    for (var i = s.blasts.length - 1; i >= 0; i--) {
      var b = s.blasts[i]; b.t += dt;
      var R = s.BR; b.r = b.t < 0.25 ? R * (b.t / 0.25) : b.t < 1.3 ? R : R * (1 - (b.t - 1.3) / 0.35);
      if (b.t > 1.65) { s.blasts.splice(i, 1); continue; }
      for (var j = s.orbs.length - 1; j >= 0; j--) {
        var o = s.orbs[j], dx = o.x - b.x, dy = o.y - b.y;
        if (b.r > 4 && dx * dx + dy * dy < (b.r + o.r) * (b.r + o.r)) {
          s.orbs.splice(j, 1); s.popped++; s.chainN++;
          s.blasts.push({ x: o.x, y: o.y, r: 0, t: 0, h: o.h, n: s.chainN });
          var pts = 10 * s.chainN; E.addScore(pts);
          E.burst(o.x, o.y, E.hsl(o.h), 18, 320, 4); E.ring(o.x, o.y, E.hsl(o.h, 90, 75), 70);
          E.text(o.x, o.y - 14, '+' + pts, E.hsl(o.h, 95, 80), 16 + Math.min(14, s.chainN));
          E.pop(s.chainN); E.shake(Math.min(11, 2 + s.chainN * 0.3));
          if (s.chainN % 10 === 0) { E.text(E.W / 2, E.H / 2 - 40, s.chainN + ' CHAIN!', '#ffe066', 46); E.flash('#fff6c0', 0.25); E.sfx(880, 0.3, 'square', 0.06, 1.5); }
          if (s.popped === s.goal && !s.goalShown) { s.goalShown = true; E.text(E.W / 2, 170, E.T({ ja: 'ノルマ達成！', en: 'GOAL!' }), '#7ef0c6', 40); E.sfx(1046, 0.25, 'square', 0.06); E.confetti(40); }
        }
      }
    }
    if ((s.taps <= 0 || s.orbs.length === 0) && s.blasts.length === 0) {
      s.endT += dt;
      if (s.endT > 0.35) {
        if (s.popped >= s.goal) {
          var perfect = s.orbs.length === 0, bonus = 200 * E.stage + (perfect ? 1000 * E.stage + 500 * s.taps : 0);
          if (perfect) E.text(E.W / 2, 210, 'PERFECT!!', '#ff8ad8', 46);
          var rating = perfect ? 3 : s.popped >= s.goal + (s.n - s.goal) / 2 ? 2 : 1;
          E.stageClear(bonus, rating);
        } else E.gameOver();
      }
    }
  },
  idle: function (dt, E) { if (!this.orbs) this.setupStage(E, 4); this.move(dt, E); },
  draw: function (c, E) {
    var g = c.createLinearGradient(0, 0, 0, E.H); g.addColorStop(0, '#120c2e'); g.addColorStop(1, E.hsl(280 - E.stage * 14, 60, 16)); c.fillStyle = g; c.fillRect(-20, -20, E.W + 40, E.H + 40);
    var s = this; if (!s.orbs) return;
    c.globalCompositeOperation = 'lighter';
    s.blasts.forEach(function (b) {
      var rg = c.createRadialGradient(b.x, b.y, 0, b.x, b.y, Math.max(1, b.r));
      rg.addColorStop(0, E.hsl(b.h, 100, 85)); rg.addColorStop(0.6, E.hsl(b.h, 90, 55)); rg.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = rg; c.beginPath(); c.arc(b.x, b.y, Math.max(1, b.r), 0, 6.283); c.fill();
    });
    s.orbs.forEach(function (o) { c.fillStyle = E.hsl(o.h, 90, 50); c.globalAlpha = 0.35; c.beginPath(); c.arc(o.x, o.y, o.r * 2, 0, 6.283); c.fill(); c.globalAlpha = 1; c.fillStyle = E.hsl(o.h, 95, 70); c.beginPath(); c.arc(o.x, o.y, o.r, 0, 6.283); c.fill(); });
    c.globalCompositeOperation = 'source-over';
  }
});
