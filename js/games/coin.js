/* コインラッシュ：財布でコインを集めて、ステージごとの目標額を貯めるとクリア。全10ステージ。
   コンボはためた分が残り、取りこぼすと少しずつ減る（長くつなぐほど減りがゆっくり）。25ごとにフィーバー */
E.run({
  id: 'coin', emoji: '🪙', STAGES: 10,
  name: { ja: 'コインラッシュ', en: 'Coin Rush' },
  howto: { ja: '指（マウス・←→キー）で財布を動かしてコインをキャッチ！<br>目標の金額を貯めるとステージクリア。コンボがたまるほど高得点、25でフィーバー。<br>取りこぼすとコンボが少しずつ減ります。💣に3回当たると終わり。全10ステージ！', en: 'Move the wallet with your finger, mouse or ← → and catch coins!<br>Save the target amount to clear the stage. Bigger combos pay more; 25 starts FEVER.<br>Miss one and your combo slowly drains. Hit a bomb 3 times and it\'s over. 10 stages in all!' },
  init: function (E) { this.x = E.W / 2; this.life = 3; this.combo = 0; this.drain = false; this.nextFever = 25; this.fever = 0; },
  setupStage: function (E) {
    var k = E.stage;
    this.items = []; this.spawnT = 0.2; this.hurt = 0; this.earned = 0; this.hitHere = 0; this.fever = 0;
    this.goal = 300 + (k - 1) * 200;
    this.fall = 200 + k * 18; this.bombP = Math.min(0.32, 0.08 + k * 0.025); this.interval = Math.max(0.25, 0.72 - k * 0.035);
  },
  goalText: function (E) { return E.T({ ja: '¥' + this.goal.toLocaleString() + ' 貯めよう！', en: 'Save ¥' + this.goal.toLocaleString() + '!' }); },
  progress: function (E) { var left = Math.max(0, this.goal - this.earned); return { v: this.earned / this.goal, text: E.T({ ja: 'あと ¥' + left.toLocaleString(), en: '¥' + left.toLocaleString() + ' to go' }) }; },
  hudRight: function (c, E, x, y) { E.drawHearts(c, x, y, this.life, 3); },
  onDown: function (x) { this.x = x; }, onMove: function (x) { this.x = x; },
  update: function (dt, E) {
    var s = this, py = E.H - 70;
    if (E.keys.ArrowLeft) s.x -= 500 * dt; if (E.keys.ArrowRight) s.x += 500 * dt;
    s.x = Math.max(40, Math.min(E.W - 40, s.x));
    if (s.fever > 0) s.fever -= dt; if (s.hurt > 0) s.hurt -= dt;
    // 取りこぼし後はコンボが少しずつ減る。ためたコンボが大きいほど減りがゆっくり
    if (s.drain && s.fever <= 0) {
      s.combo = Math.max(0, s.combo - 5 / (1 + s.combo / 12) * dt);
      if (s.combo <= 0) s.drain = false;
      s.nextFever = (Math.floor(s.combo / 25) + 1) * 25;
    }
    s.spawnT -= dt;
    if (s.spawnT <= 0) {
      s.spawnT = s.fever > 0 ? 0.07 : s.interval * E.rnd(0.8, 1.2);
      var bomb = s.fever <= 0 && Math.random() < s.bombP;
      var big = !bomb && Math.random() < 0.08;
      s.items.push({ x: E.rnd(24, E.W - 24), y: -20, vy: s.fall + E.rnd(0, 70), bomb: bomb, v: big ? 100 : 10, r: big ? 18 : 13, rot: 0 });
    }
    for (var i = s.items.length - 1; i >= 0; i--) {
      var it = s.items[i]; it.y += it.vy * dt; it.rot += dt * 5;
      if (it.y > py - 20 && it.y < py + 20 && Math.abs(it.x - s.x) < 44 + it.r * 0.4) {
        s.items.splice(i, 1);
        if (it.bomb) {
          s.life--; s.hitHere++; s.combo = Math.floor(s.combo / 2); s.drain = s.combo > 0; s.nextFever = (Math.floor(s.combo / 25) + 1) * 25; s.hurt = 0.5;
          E.shake(12); E.boom(0.25); E.flash('#ff4d4d', 0.3); E.burst(it.x, it.y, '#ff7a00', 34, 420, 5);
          if (s.life <= 0) return E.gameOver();
        } else {
          if (s.drain) { s.drain = false; if (s.combo >= 3) E.text(s.x, py - 70, E.T({ ja: 'セーフ！', en: 'SAVED!' }), '#7ef0c6', 20); }
          s.combo = Math.floor(s.combo) + 1;
          var mul = 1 + Math.floor(s.combo / 10), pts = it.v * mul * (s.fever > 0 ? 2 : 1);
          s.earned += pts; E.addScore(pts); E.burst(it.x, py - 10, it.v > 10 ? '#fff2a8' : '#ffd166', it.v > 10 ? 28 : 12, 270, 3.5);
          E.text(it.x, py - 40, '+' + pts, '#ffe066', 16 + Math.min(14, mul * 2));
          E.sfx(800 + (s.combo % 20) * 40, 0.07, 'square', 0.05, 1.4);
          if (s.combo >= s.nextFever) { s.nextFever += 25; s.fever = 5; E.text(E.W / 2, E.H / 2 - 60, 'FEVER!!', '#ff8ad8', 54); E.flash('#ffe8a8', 0.35); E.shake(8); E.sfx(523, 0.4, 'square', 0.06, 2); E.confetti(50); }
          if (s.earned >= s.goal) return s.clear(E);
        }
      } else if (it.y > E.H + 30) { s.items.splice(i, 1); if (!it.bomb && s.fever <= 0 && s.combo > 0) s.drain = true; }
    }
  },
  clear: function (E) {
    var s = this, py = E.H - 70;
    // 画面に残ったコインは財布に吸い込まれ、爆弾は消える
    s.items.forEach(function (it) { if (it.bomb) E.burst(it.x, it.y, '#888', 10, 120, 3); else { E.burst(it.x, it.y, '#ffd166', 10, 200, 3); E.addScore(it.v); } });
    s.items = []; E.burst(s.x, py, '#ffe066', 40, 360, 4);
    if (s.life < 3) { s.life++; E.text(E.W / 2, E.H - 140, E.T({ ja: 'ライフ +1', en: 'LIFE +1' }), '#ff8aa0', 26); }
    E.stageClear(200 * E.stage, s.hitHere === 0 ? 3 : s.hitHere === 1 ? 2 : 1);
  },
  draw: function (c, E) {
    var s = this, fv = s.fever > 0;
    var g = c.createLinearGradient(0, 0, 0, E.H);
    g.addColorStop(0, fv ? '#5a1650' : '#0f2a2a'); g.addColorStop(1, fv ? '#a8336b' : E.hsl(150 - E.stage * 6, 45, 20)); c.fillStyle = g; c.fillRect(-20, -20, E.W + 40, E.H + 40);
    if (!s.items) return;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    s.items.forEach(function (it) {
      if (it.bomb) { E.drawBomb(c, it.x, it.y, 14, E.t); return; }
      var w = Math.abs(Math.cos(it.rot)) * it.r + 2;
      c.fillStyle = it.v > 10 ? '#fff2a8' : '#ffc93c'; c.beginPath(); c.ellipse(it.x, it.y, w, it.r, 0, 0, 6.283); c.fill();
      c.strokeStyle = '#c98a00'; c.lineWidth = 2; c.stroke();
      if (w > it.r * 0.6) { c.fillStyle = '#a86e00'; c.font = '800 ' + (it.r) + 'px system-ui'; c.fillText(it.v > 10 ? '★' : '¥', it.x, it.y + 1); }
    });
    var x = s.x, y = E.H - 70;
    c.save(); if (s.hurt > 0) c.globalAlpha = 0.5 + 0.5 * Math.sin(E.t * 40);
    c.fillStyle = '#e8743b'; c.beginPath(); c.roundRect ? c.roundRect(x - 44, y - 18, 88, 44, 10) : c.rect(x - 44, y - 18, 88, 44); c.fill();
    c.fillStyle = '#c45a26'; c.fillRect(x - 44, y - 18, 88, 12); c.fillStyle = '#ffd166'; c.beginPath(); c.arc(x + 28, y + 6, 6, 0, 6.283); c.fill(); c.restore();
    if (E.state === 'title') return;
    // コンボ表示（HUDの下）
    var y0 = E.HUD_H + 20, mul = 1 + Math.floor(s.combo / 10);
    E.outlined(c, Math.floor(s.combo) + ' COMBO' + (mul > 1 ? '  ×' + mul : ''), 14, y0, 18, s.drain ? '#ff9a9a' : '#fff', 'left');
    var bw = 150;
    c.fillStyle = 'rgba(255,255,255,.2)'; c.fillRect(E.W - 14 - bw, y0 - 4, bw, 8);
    if (fv) { c.fillStyle = '#ffe066'; c.fillRect(E.W - 14 - bw, y0 - 4, bw * s.fever / 5, 8); E.outlined(c, 'FEVER', E.W - 14 - bw - 6, y0, 13, '#ff8ad8', 'right'); }
    else { c.fillStyle = s.drain ? 'rgba(255,138,216,' + (0.55 + 0.45 * Math.sin(E.t * 14)) + ')' : '#ff8ad8'; c.fillRect(E.W - 14 - bw, y0 - 4, bw * (s.combo % 25) / 25, 8);
      E.outlined(c, E.T({ ja: 'フィーバー', en: 'FEVER' }), E.W - 14 - bw - 6, y0, 12, 'rgba(255,255,255,.7)', 'right'); }
    if (s.drain && !fv) E.outlined(c, E.T({ ja: 'コンボ減少中… コインを取って止めよう', en: 'Combo draining… catch a coin to stop it' }), 14, y0 + 22, 13, '#ff9a9a', 'left');
  }
});
