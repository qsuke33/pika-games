/* 連鎖バースト：1ステージ3回のタップで爆発を起こし、ただよう玉を連鎖させて割る */
E.run({
  id: 'chain', emoji: '💥',
  name: { ja: '連鎖バースト', en: 'Chain Burst' },
  howto: { ja: 'タップすると爆発！ 触れた玉も次々に爆発して連鎖します。<br>1ステージで3回タップできます。<br>目標の数を割ればステージクリア。', en: 'Tap to set off a blast! Every orb it touches explodes too.<br>You get 3 taps per stage.<br>Pop enough orbs to clear the stage.' },
  TAPS: 3, BR: 58,
  init: function (E) { this.level = 1; this.newLevel(E); },
  newLevel: function (E) {
    var n = Math.min(70, 20 + this.level * 5);
    this.goal = Math.min(n - 3, Math.round(n * Math.min(0.92, 0.35 + this.level * 0.05)));
    this.orbs = []; this.blasts = []; this.popped = 0; this.taps = this.TAPS; this.chainN = 0; this.endT = 0; this.banner = 1.6;
    for (var i = 0; i < n; i++) {
      var a = Math.random() * 6.283, v = E.rnd(35, 70 + this.level * 4);
      this.orbs.push({ x: E.rnd(20, E.W - 20), y: E.rnd(110, E.H - 20), vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 9, h: E.irnd(0, 360) });
    }
  },
  onDown: function (x, y, E) {
    if (this.taps <= 0 || this.banner > 1.2) return;
    this.taps--; this.chainN = 0; this.blasts.push({ x: x, y: y, r: 0, t: 0, h: 50, n: 0 }); E.sfx(180, 0.25, 'sawtooth', 0.08, 0.4); E.shake(3);
  },
  update: function (dt, E) {
    var s = this;
    if (s.banner > 0) s.banner -= dt;
    s.orbs.forEach(function (o) {
      o.x += o.vx * dt; o.y += o.vy * dt;
      if (o.x < o.r || o.x > E.W - o.r) { o.vx *= -1; o.x = Math.max(o.r, Math.min(E.W - o.r, o.x)); }
      if (o.y < 90 + o.r || o.y > E.H - o.r) { o.vy *= -1; o.y = Math.max(90 + o.r, Math.min(E.H - o.r, o.y)); }
    });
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
          if (s.popped === s.goal) { E.text(E.W / 2, 140, E.T({ ja: 'ノルマ達成！', en: 'GOAL!' }), '#7ef0c6', 36); E.sfx(1046, 0.2, 'square', 0.06); }
          E.burst(o.x, o.y, E.hsl(o.h), 16, 300, 4); E.ring(o.x, o.y, E.hsl(o.h, 90, 75), 70);
          E.text(o.x, o.y - 14, '+' + pts, E.hsl(o.h, 95, 80), 16 + Math.min(14, s.chainN));
          E.pop(s.chainN); E.shake(Math.min(10, 2 + s.chainN * 0.3));
          if (s.chainN % 10 === 0) { E.text(E.W / 2, E.H / 2 - 40, s.chainN + ' CHAIN!', '#ffe066', 44); E.flash('#fff6c0', 0.25); E.sfx(880, 0.3, 'square', 0.06, 1.5); }
        }
      }
    }
    if ((s.taps <= 0 || s.orbs.length === 0) && s.blasts.length === 0) {
      s.endT += dt;
      if (s.endT > 0.4) {
        if (s.popped >= s.goal) {
          var bonus = s.orbs.length === 0 ? 1000 * s.level + 500 * s.taps : 0;
          if (bonus) { E.addScore(bonus); E.text(E.W / 2, E.H / 2 + 20, 'PERFECT +' + bonus, '#7ef0c6', 34); }
          E.text(E.W / 2, E.H / 2 - 20, E.T({ ja: 'クリア！', en: 'CLEAR!' }), '#fff', 48);
          E.sfx(660, 0.12, 'square', 0.07); setTimeout(function () { E.sfx(990, 0.25, 'square', 0.07); }, 120);
          s.level++; s.newLevel(E);
        } else E.gameOver();
      }
    }
  },
  idle: function (dt, E) { if (!this.orbs) { this.level = 3; this.newLevel(E); this.banner = 0; } this.update && this.orbs.forEach(function (o) { o.x += o.vx * dt; o.y += o.vy * dt; if (o.x < 9 || o.x > E.W - 9) o.vx *= -1; if (o.y < 99 || o.y > E.H - 9) o.vy *= -1; }); },
  draw: function (c, E) {
    var g = c.createLinearGradient(0, 0, 0, E.H); g.addColorStop(0, '#120c2e'); g.addColorStop(1, '#2a0f3d'); c.fillStyle = g; c.fillRect(-20, -20, E.W + 40, E.H + 40);
    var s = this; if (!s.orbs) return;
    c.globalCompositeOperation = 'lighter';
    s.blasts.forEach(function (b) {
      var rg = c.createRadialGradient(b.x, b.y, 0, b.x, b.y, Math.max(1, b.r));
      rg.addColorStop(0, E.hsl(b.h, 100, 85)); rg.addColorStop(0.6, E.hsl(b.h, 90, 55)); rg.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = rg; c.beginPath(); c.arc(b.x, b.y, Math.max(1, b.r), 0, 6.283); c.fill();
    });
    s.orbs.forEach(function (o) { c.fillStyle = E.hsl(o.h, 90, 50); c.globalAlpha = 0.35; c.beginPath(); c.arc(o.x, o.y, o.r * 2, 0, 6.283); c.fill(); c.globalAlpha = 1; c.fillStyle = E.hsl(o.h, 95, 70); c.beginPath(); c.arc(o.x, o.y, o.r, 0, 6.283); c.fill(); });
    c.globalCompositeOperation = 'source-over';
    if (E.state !== 'play') return;
    c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(0, 0, E.W, 88);
    c.fillStyle = '#fff'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.font = '800 20px system-ui, sans-serif';
    c.fillText('STAGE ' + s.level, 16, 30);
    for (var k = 0; k < s.TAPS; k++) { c.fillStyle = k < s.taps ? '#ffd166' : 'rgba(255,255,255,.2)'; c.beginPath(); c.arc(140 + k * 24, 30, 8, 0, 6.283); c.fill(); }
    c.fillStyle = '#fff';
    c.textAlign = 'right'; c.fillText(s.popped + ' / ' + s.goal, E.W - 16, 30);
    c.fillStyle = 'rgba(255,255,255,.2)'; c.fillRect(16, 56, E.W - 32, 10);
    c.fillStyle = s.popped >= s.goal ? '#7ef0c6' : '#ffd166'; c.fillRect(16, 56, (E.W - 32) * Math.min(1, s.popped / s.goal), 10);
    if (s.banner > 0) { c.globalAlpha = Math.min(1, s.banner); c.textAlign = 'center'; c.font = '900 34px system-ui, sans-serif'; c.fillStyle = '#fff';
      c.fillText(E.T({ ja: s.goal + '個割ろう！', en: 'Pop ' + s.goal + '!' }), E.W / 2, E.H / 2); c.font = '600 16px system-ui, sans-serif';
      c.fillText(E.T({ ja: 'タップは3回', en: 'You get 3 taps' }), E.W / 2, E.H / 2 + 36); c.globalAlpha = 1; }
  }
});
