/* ペシャンコプレス：ベルトコンベアで流れてくるものを、タップでプレスしてペシャンコにする。
   プレスの真ん中でつぶすと PERFECT。何個かまとめてつぶすと連続ボーナス。
   爆弾をつぶすとライフ -1、つぶしそこねて流れていったものもライフ -1。金の延べ棒は大ボーナス。叩き台：まず1ステージ。 */
(function () {
  var T = function (o) { return E.T(o); };
  var PX = 210, PW = 116;          // プレスの中心と幅
  var BELT = 560;                  // ベルトの上の面
  var TOPY = 250;                  // プレスが上がっているときの下の面
  var GOAL = 30;
  var KINDS = [
    { k: 'apple', w: 34, h: 34, col: '#e03131', juice: '#ff8787', pts: 10 },
    { k: 'melon', w: 52, h: 46, col: '#2f9e44', juice: '#ff6b6b', pts: 20 },
    { k: 'can', w: 30, h: 46, col: '#1c7ed6', juice: '#ced4da', pts: 15 },
    { k: 'duck', w: 40, h: 38, col: '#fcc419', juice: '#ffe066', pts: 15 },
    { k: 'cake', w: 50, h: 40, col: '#f8f9fa', juice: '#ffc9e9', pts: 20 },
    { k: 'bomb', w: 36, h: 36, col: '#212529', juice: '#ff922b', pts: 0 },
    { k: 'gold', w: 46, h: 24, col: '#fab005', juice: '#ffe066', pts: 100 }
  ];
  function kind(name) { for (var i = 0; i < KINDS.length; i++) if (KINDS[i].k === name) return KINDS[i]; }

  E.run({
    id: 'press', emoji: '🔨', STAGES: 1, tapStart: true,
    name: { ja: 'ペシャンコプレス', en: 'Squash Press' },
    howto: { ja: '流れてくるものがプレスの下に来たら、タップ（スペースキー）でペシャンコに！<br>真ん中でつぶすと PERFECT、まとめてつぶすと連続ボーナス。<br>💣 爆弾はつぶさないで。つぶしそこねて流れていっても ♥ が減ります。' + GOAL + '個つぶせばクリア！',
             en: 'When something slides under the press, tap (or Space) to SQUASH it!<br>Dead center is PERFECT; flatten several at once for a bonus.<br>Don\'t crush the 💣 bombs — and anything that slips past costs a ♥. Squash ' + GOAL + ' to clear!' },
    goalText: function () { return T({ ja: GOAL + '個ペシャンコにしよう！', en: 'Squash ' + GOAL + ' things!' }); },
    progress: function () { return { v: Math.min(1, this.crushed / GOAL), text: T({ ja: 'あと ' + Math.max(0, GOAL - this.crushed) + '個', en: Math.max(0, GOAL - this.crushed) + ' to go' }) }; },
    hudRight: function (c, E, x, y) { E.drawHearts(c, x, y, this.lives, 3); },
    init: function () { this.lives = 3; },
    setupStage: function (E) {
      var s = this; s.items = []; s.flat = []; s.crushed = 0; s.combo = 0; s.spawnT = 0.6; s.speed = 120; s.t = 0; s.n = 0;
      s.py = 0; s.ph = 'up'; s.pt = 0; // プレスの下がり具合 0〜1
    },
    onDown: function (x, y, E) { this.slam(E); },
    onKey: function (k, E) { if (k === ' ' && E.state === 'play') this.slam(E); },
    slam: function (E) { var s = this; if (s.ph !== 'up') return; s.ph = 'down'; s.pt = 0; E.sfx(180, 0.08, 'square', 0.04, 0.6); },
    spawn: function (E) {
      var s = this, r = Math.random(), name = s.n < 3 ? 'apple' : r < 0.14 ? 'bomb' : r < 0.2 ? 'gold' : E.pick(['apple', 'melon', 'can', 'duck', 'cake']);
      var kd = kind(name); s.items.push({ kd: kd, x: -kd.w, w: kd.w, h: kd.h, wob: Math.random() * 6 }); s.n++;
      // ときどき続けて流す（まとめてつぶすチャンス）
      if (s.n > 4 && Math.random() < 0.35) { var k2 = kind(Math.random() < 0.15 ? 'bomb' : E.pick(['apple', 'can', 'duck'])); s.items.push({ kd: k2, x: -kd.w - k2.w - E.rnd(4, 20), w: k2.w, h: k2.h, wob: Math.random() * 6 }); }
    },
    impact: function (E) {
      var s = this, hit = [], bombHit = null;
      s.items.forEach(function (it) { var cx = it.x + it.w / 2; if (Math.abs(cx - PX) < PW / 2 + it.w * 0.25) hit.push(it); });
      E.shake(hit.length ? 7 : 3); E.boom(hit.length ? 0.3 : 0.12); E.burst(PX - PW / 2, BELT, '#adb5bd', 5, 120, 3); E.burst(PX + PW / 2, BELT, '#adb5bd', 5, 120, 3);
      if (!hit.length) { s.combo = 0; E.text(PX, BELT - 90, T({ ja: 'からぶり', en: 'MISS' }), '#adb5bd', 18); return; }
      var good = 0;
      hit.forEach(function (it) {
        s.items.splice(s.items.indexOf(it), 1);
        var cx = it.x + it.w / 2, kd = it.kd;
        s.flat.push({ kd: kd, x: it.x - it.w * 0.2, w: it.w * 1.4, t: 0 });
        E.burst(cx, BELT - 8, kd.juice, kd.k === 'bomb' ? 30 : 22, 340, 4.5); E.burst(cx, BELT - 8, '#fff', 6, 200, 3);
        if (kd.k === 'bomb') { bombHit = it; return; }
        good++; s.crushed++;
        var perfect = Math.abs(cx - PX) < 12, pts = kd.pts * (perfect ? 2 : 1);
        if (perfect) { E.text(cx, BELT - 120, 'PERFECT!', '#ffd43b', 26); E.sfx(1320, 0.12, 'square', 0.05, 1.2); }
        if (kd.k === 'gold') { E.text(cx, BELT - 150, T({ ja: '金の延べ棒！', en: 'GOLD BAR!' }), '#ffd43b', 26); E.flash('#fff3b0', 0.3); E.confetti(30); }
        E.addScore(pts, true); E.text(cx, BELT - 70, '+' + pts, '#fff', 20);
      });
      if (good) { s.combo += good; E.pop(Math.min(20, s.combo)); E.sfx(90, 0.25, 'sawtooth', 0.06, 0.5); }
      if (good >= 2) { E.text(PX, BELT - 190, T({ ja: good + '個まとめて！', en: good + ' AT ONCE!' }), '#ff8ad8', 30); E.addScore(good * 50); E.flash('#ffd8f5', 0.25); E.shake(12); }
      if (bombHit) { s.combo = 0; E.boom(0.5); E.flash('#ff922b', 0.4); E.shake(16); E.ring(PX, BELT - 20, '#ff922b', 120); s.hurt(E, T({ ja: '爆弾！', en: 'BOMB!' })); }
      if (s.crushed >= GOAL && E.state === 'play') { var r = s.lives === 3 ? 3 : s.lives === 2 ? 2 : 1; E.stageClear(s.lives * 300, r); }
    },
    hurt: function (E, msg) {
      var s = this; s.lives--; E.text(E.W / 2, 330, msg + ' ♥-1', '#ff6b6b', 28); E.sfx(200, 0.3, 'sawtooth', 0.06, 0.5);
      if (s.lives <= 0) E.die({ x: PX, y: BELT - 30, color: '#ff922b' });
    },
    update: function (dt, E) {
      var s = this, i; s.t += dt;
      s.speed = 120 + Math.min(130, s.crushed * 4);
      // プレスの動き：一気に下がる → 少し止まる → ゆっくり上がる
      if (s.ph === 'down') { s.pt += dt / 0.07; s.py = Math.min(1, s.pt); if (s.pt >= 1) { s.ph = 'hold'; s.pt = 0; s.impact(E); } }
      else if (s.ph === 'hold') { s.pt += dt; if (s.pt > 0.12) { s.ph = 'rise'; s.pt = 0; } }
      else if (s.ph === 'rise') { s.pt += dt / 0.28; s.py = 1 - Math.min(1, s.pt); if (s.pt >= 1) { s.ph = 'up'; s.py = 0; } }
      if (E.state !== 'play') return;
      s.spawnT -= dt; if (s.spawnT <= 0) { s.spawn(E); s.spawnT = Math.max(0.75, 1.7 - s.crushed * 0.03) * E.rnd(0.8, 1.25); }
      // ベルトで流れる（プレスが下りている間は、その下のものは止まる）
      for (i = s.items.length - 1; i >= 0; i--) {
        var it = s.items[i]; it.x += s.speed * dt;
        if (it.x > E.W) { s.items.splice(i, 1); if (it.kd.k !== 'bomb') { s.combo = 0; s.hurt(E, T({ ja: 'のがした！', en: 'MISSED!' })); if (E.state !== 'play') return; } }
      }
      for (i = s.flat.length - 1; i >= 0; i--) { var f = s.flat[i]; f.t += dt; f.x += s.speed * dt; if (f.x > E.W + 20) s.flat.splice(i, 1); }
    },
    drawItem: function (c, kd, x, y, w, h) { // x,y は左下
      var cx = x + w / 2, cy = y - h / 2;
      c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(cx + 3, y + 2, w * 0.5, 4, 0, 0, 6.283); c.fill();
      switch (kd.k) {
        case 'apple': c.fillStyle = kd.col; c.beginPath(); c.arc(cx - w * 0.15, cy + 2, w * 0.38, 0, 6.283); c.arc(cx + w * 0.15, cy + 2, w * 0.38, 0, 6.283); c.fill(); c.fillStyle = '#5c3d2e'; c.fillRect(cx - 1.5, y - h, 3, 8); c.fillStyle = '#51cf66'; c.beginPath(); c.ellipse(cx + 6, y - h + 4, 7, 3.5, -0.5, 0, 6.283); c.fill(); break;
        case 'melon': c.fillStyle = kd.col; c.beginPath(); c.ellipse(cx, cy, w / 2, h / 2, 0, 0, 6.283); c.fill(); c.strokeStyle = '#1b5e20'; c.lineWidth = 3; for (var q = -2; q <= 2; q++) { c.beginPath(); c.ellipse(cx + q * w * 0.12, cy, w * 0.06, h / 2 - 1, 0, 0, 6.283); c.stroke(); } break;
        case 'can': c.fillStyle = kd.col; c.fillRect(x, y - h, w, h); c.fillStyle = '#dee2e6'; c.fillRect(x, y - h, w, 5); c.fillRect(x, y - 5, w, 5); c.fillStyle = '#fff'; c.fillRect(x + 4, cy - 6, w - 8, 12); c.fillStyle = kd.col; c.font = '900 9px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('POP', cx, cy); break;
        case 'duck': c.fillStyle = kd.col; c.beginPath(); c.ellipse(cx - 2, cy + 6, w * 0.45, h * 0.32, 0, 0, 6.283); c.fill(); c.beginPath(); c.arc(cx + 8, cy - 8, h * 0.26, 0, 6.283); c.fill(); c.fillStyle = '#ff922b'; c.beginPath(); c.moveTo(cx + 16, cy - 9); c.lineTo(cx + 24, cy - 6); c.lineTo(cx + 16, cy - 3); c.fill(); c.fillStyle = '#000'; c.beginPath(); c.arc(cx + 10, cy - 11, 2, 0, 6.283); c.fill(); break;
        case 'cake': c.fillStyle = '#f3d9b1'; c.fillRect(x, cy - 4, w, h / 2 + 4); c.fillStyle = '#fff'; c.fillRect(x, y - h + 8, w, 12); c.fillStyle = '#ff8787'; c.fillRect(x, cy + 4, w, 4); c.fillStyle = '#e03131'; c.beginPath(); c.arc(cx, y - h + 6, 6, 0, 6.283); c.fill(); break;
        case 'bomb': c.fillStyle = kd.col; c.beginPath(); c.arc(cx, cy + 2, w / 2, 0, 6.283); c.fill(); c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.arc(cx - 6, cy - 5, 5, 0, 6.283); c.fill(); c.strokeStyle = '#a47148'; c.lineWidth = 3; c.beginPath(); c.moveTo(cx + 6, y - h + 2); c.quadraticCurveTo(cx + 12, y - h - 8, cx + 18, y - h - 4); c.stroke(); c.fillStyle = Math.sin(E.t * 30) > 0 ? '#ffd43b' : '#ff6b6b'; c.beginPath(); c.arc(cx + 18, y - h - 4, 3.5, 0, 6.283); c.fill(); break;
        case 'gold': var g = c.createLinearGradient(x, y - h, x, y); g.addColorStop(0, '#fff3bf'); g.addColorStop(0.5, '#fab005'); g.addColorStop(1, '#a87700'); c.fillStyle = g; c.beginPath(); c.moveTo(x + 6, y - h); c.lineTo(x + w - 6, y - h); c.lineTo(x + w, y); c.lineTo(x, y); c.closePath(); c.fill(); c.fillStyle = 'rgba(255,255,255,' + (0.4 + 0.4 * Math.sin(E.t * 8)) + ')'; c.fillRect(x + 10, y - h + 4, 8, 3); break;
      }
    },
    draw: function (c, E) {
      var s = this, W = E.W, H = E.H, i;
      var bg = c.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#343a40'); bg.addColorStop(1, '#1a1d21'); c.fillStyle = bg; c.fillRect(0, 0, W, H);
      if (!s.items) return;
      // 工場のかべ（警告しま）
      c.fillStyle = '#2b2f33'; c.fillRect(0, 140, W, 60); c.save(); c.beginPath(); c.rect(0, 190, W, 14); c.clip(); for (var x = -20; x < W; x += 24) { c.fillStyle = '#fcc419'; c.beginPath(); c.moveTo(x, 204); c.lineTo(x + 12, 190); c.lineTo(x + 24, 190); c.lineTo(x + 12, 204); c.fill(); } c.restore();
      // ベルトコンベア
      c.fillStyle = '#212529'; c.fillRect(0, BELT, W, 46); c.fillStyle = '#495057'; var off = (s.t * s.speed) % 30; for (x = -30 + off; x < W; x += 30) c.fillRect(x, BELT + 2, 16, 6);
      c.fillStyle = '#868e96'; for (x = 20; x < W; x += 60) { c.beginPath(); c.arc(x, BELT + 30, 12, 0, 6.283); c.fill(); } c.fillStyle = '#343a40'; for (x = 20; x < W; x += 60) { c.save(); c.translate(x, BELT + 30); c.rotate(s.t * s.speed / 12); c.fillRect(-10, -1.5, 20, 3); c.restore(); }
      // プレスの下の目印
      c.fillStyle = 'rgba(255,212,59,.25)'; c.fillRect(PX - PW / 2, BELT - 4, PW, 4); c.fillStyle = '#ffd43b'; c.fillRect(PX - 1.5, BELT - 8, 3, 8);
      // ペシャンコになったもの
      s.flat.forEach(function (f) { c.fillStyle = f.kd.juice; c.globalAlpha = 0.8; c.beginPath(); c.ellipse(f.x + f.w / 2, BELT - 3, f.w / 2 + 6, 5, 0, 0, 6.283); c.fill(); c.globalAlpha = 1; c.fillStyle = f.kd.col; c.fillRect(f.x, BELT - 6, f.w, 5); });
      // 流れてくるもの
      s.items.forEach(function (it) { s.drawItem(c, it.kd, it.x, BELT, it.w, it.h); });
      // プレス
      var face = TOPY + (BELT - 6 - TOPY) * s.py;
      c.fillStyle = '#adb5bd'; c.fillRect(PX - 14, 120, 28, face - 120 - 40);
      var pg = c.createLinearGradient(PX - PW / 2, 0, PX + PW / 2, 0); pg.addColorStop(0, '#868e96'); pg.addColorStop(0.4, '#e9ecef'); pg.addColorStop(1, '#495057');
      c.fillStyle = pg; c.fillRect(PX - PW / 2, face - 44, PW, 44); c.fillStyle = '#e03131'; c.fillRect(PX - PW / 2, face - 8, PW, 8);
      c.fillStyle = '#fcc419'; c.font = '900 13px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('PRESS', PX, face - 24);
      c.fillStyle = '#495057'; c.fillRect(PX - 70, 100, 140, 30); c.fillStyle = s.ph === 'up' ? '#51cf66' : '#ff6b6b'; c.beginPath(); c.arc(PX + 52, 115, 6, 0, 6.283); c.fill();
      if (s.combo >= 3) E.outlined(c, s.combo + ' COMBO', W / 2, 650, 20, '#ff8ad8');
      if (E.state === 'play' && s.t < 4) E.outlined(c, T({ ja: '下に来たらタップ！', en: 'Tap when it\'s underneath!' }), W / 2, 450, 20, '#fff');
    }
  });
})();
