/* コインラッシュ：財布でコインを集める。連続キャッチでフィーバー */
E.run({
  id: 'coin', emoji: '🪙',
  name: { ja: 'コインラッシュ', en: 'Coin Rush' },
  howto: { ja: '指（マウス・←→キー）で財布を動かして、<br>コインをキャッチ！ 連続で取るとフィーバー。<br>💣に3回当たると終わり。', en: 'Move the wallet with your finger, mouse or ← →<br>and catch the coins! Chain catches for FEVER.<br>Hit 💣 three times and it\'s over.' },
  init: function (E) { this.x = E.W / 2; this.items = []; this.life = 3; this.combo = 0; this.fever = 0; this.spawnT = 0; this.hurt = 0; },
  onDown: function (x) { this.x = x; }, onMove: function (x, y, E, hover) { this.x = x; },
  update: function (dt, E) {
    var s = this, py = E.H - 70;
    if (E.keys.ArrowLeft) s.x -= 480 * dt; if (E.keys.ArrowRight) s.x += 480 * dt;
    s.x = Math.max(40, Math.min(E.W - 40, s.x));
    if (s.fever > 0) s.fever -= dt; if (s.hurt > 0) s.hurt -= dt;
    s.spawnT -= dt;
    if (s.spawnT <= 0) {
      s.spawnT = s.fever > 0 ? 0.07 : Math.max(0.25, 0.7 - E.t * 0.008);
      var bomb = s.fever <= 0 && Math.random() < Math.min(0.3, 0.12 + E.t / 400);
      var big = !bomb && Math.random() < 0.08;
      s.items.push({ x: E.rnd(24, E.W - 24), y: -20, vy: E.rnd(200, 280) + E.t * 3, bomb: bomb, v: big ? 100 : 10, r: big ? 18 : 13, rot: 0 });
    }
    for (var i = s.items.length - 1; i >= 0; i--) {
      var it = s.items[i]; it.y += it.vy * dt; it.rot += dt * 5;
      if (it.y > py - 20 && it.y < py + 20 && Math.abs(it.x - s.x) < 44 + it.r * 0.4) {
        s.items.splice(i, 1);
        if (it.bomb) {
          s.life--; s.combo = 0; s.hurt = 0.5; E.shake(12); E.boom(0.25); E.flash('#ff4d4d', 0.3); E.burst(it.x, it.y, '#ff7a00', 30, 400, 5);
          if (s.life <= 0) return E.gameOver();
        } else {
          s.combo++; var mul = 1 + Math.floor(s.combo / 10), pts = it.v * mul * (s.fever > 0 ? 2 : 1);
          E.addScore(pts); E.burst(it.x, py - 10, it.v > 10 ? '#fff2a8' : '#ffd166', it.v > 10 ? 26 : 10, 260, 3.5);
          E.text(it.x, py - 40, '+' + pts, '#ffe066', 16 + Math.min(14, mul * 2));
          E.sfx(800 + Math.min(20, s.combo % 20) * 40, 0.07, 'square', 0.05, 1.4);
          if (s.combo % 25 === 0) { s.fever = 5; E.text(E.W / 2, E.H / 2 - 60, 'FEVER!!', '#ff8ad8', 52); E.flash('#ffe8a8', 0.35); E.shake(8); E.sfx(523, 0.4, 'square', 0.06, 2); }
        }
      } else if (it.y > E.H + 30) { s.items.splice(i, 1); if (!it.bomb && s.fever <= 0) s.combo = 0; }
    }
  },
  draw: function (c, E) {
    var s = this, fv = s && s.fever > 0;
    var g = c.createLinearGradient(0, 0, 0, E.H);
    g.addColorStop(0, fv ? '#5a1650' : '#0f2a2a'); g.addColorStop(1, fv ? '#a8336b' : '#1d4b3d'); c.fillStyle = g; c.fillRect(-20, -20, E.W + 40, E.H + 40);
    if (!s.items) return;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    s.items.forEach(function (it) {
      if (it.bomb) { c.font = '28px system-ui'; c.fillText('💣', it.x, it.y); return; }
      var w = Math.abs(Math.cos(it.rot)) * it.r + 2;
      c.fillStyle = it.v > 10 ? '#fff2a8' : '#ffc93c'; c.beginPath(); c.ellipse(it.x, it.y, w, it.r, 0, 0, 6.283); c.fill();
      c.strokeStyle = '#c98a00'; c.lineWidth = 2; c.stroke();
      if (w > it.r * 0.6) { c.fillStyle = '#a86e00'; c.font = '800 ' + (it.r) + 'px system-ui'; c.fillText(it.v > 10 ? '★' : '¥', it.x, it.y + 1); }
    });
    var x = s.x, y = E.H - 70;
    c.save(); if (s.hurt > 0) c.globalAlpha = 0.5 + 0.5 * Math.sin(E.t * 40);
    c.fillStyle = '#e8743b'; c.beginPath(); c.roundRect ? c.roundRect(x - 44, y - 18, 88, 44, 10) : c.rect(x - 44, y - 18, 88, 44); c.fill();
    c.fillStyle = '#c45a26'; c.fillRect(x - 44, y - 18, 88, 12); c.fillStyle = '#ffd166'; c.beginPath(); c.arc(x + 28, y + 6, 6, 0, 6.283); c.fill(); c.restore();
    if (E.state !== 'play') return;
    c.font = '800 20px system-ui, sans-serif'; c.fillStyle = '#fff'; c.textAlign = 'left'; c.fillText(s.combo + ' COMBO', 16, 36);
    c.textAlign = 'right'; c.fillText('❤️'.repeat(Math.max(0, s.life)), E.W - 16, 36);
    if (!fv) { c.fillStyle = 'rgba(255,255,255,.2)'; c.fillRect(16, 56, E.W - 32, 8); c.fillStyle = '#ff8ad8'; c.fillRect(16, 56, (E.W - 32) * (s.combo % 25) / 25, 8); }
    else { c.fillStyle = '#ffe066'; c.fillRect(16, 56, (E.W - 32) * s.fever / 5, 8); }
  }
});
