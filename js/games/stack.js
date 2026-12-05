/* タワースタック：左右に動くブロックをタップで落として積み上げる。はみ出した分は切れて落ちる。
   ステージごとに決まった階数を積むとクリア。全10ステージ（高さで空の景色が変わる）。
   ぴったり置くと PERFECT（3連続でブロックが少し広がる）。ゴールドブロックをぴったり置くと大ボーナス。 */
(function () {
  var T = function (o) { return E.T(o); };
  var FH = 28;            // 1段の高さ
  var BASE_Y = 600;       // 土台の上面（画面の座標、カメラ0のとき）
  var SKIES = [
    ['#7fd3ff', '#d9f3ff'], ['#69b7ff', '#ffe6b0'], ['#ff9a6b', '#ffd08a'], ['#7b4bb8', '#ff8a7a'], ['#2b2d6e', '#a05ab8'],
    ['#151a4a', '#43327a'], ['#0b1030', '#2b1d5a'], ['#060818', '#1d1240'], ['#03030c', '#140a2e'], ['#000000', '#0f0726']
  ];
  E.run({
    id: 'stack', emoji: '🏗️', STAGES: 10,
    name: { ja: 'タワースタック', en: 'Tower Stack' },
    howto: { ja: '左右に動くブロックを、タップ（スペースキー）で落として積み上げよう。<br>はみ出した分は切れて落ちるので、ぴったり重ねるのがコツ。PERFECTが3回続くとブロックが広がる！<br>決まった高さまで積むとステージクリア。ブロックを落とすとライフが減ります。全10ステージ！', en: 'Tap (or Space) to drop the sliding block onto the tower.<br>Anything hanging over gets sliced off, so line it up! Three PERFECTs in a row widen your block.<br>Reach the target height to clear the stage. Miss the tower and you lose a life. 10 stages in all!' },
    tapStart: true,
    newItems: function (E) {
      var out = [];
      if (E.stage === 3) out.push({ text: T({ ja: 'ゴールド：ぴったり置くと大ボーナス', en: 'Gold block: a PERFECT drop pays big' }), icon: function (c, x, y) { c.fillStyle = '#ffd43b'; c.fillRect(x - 13, y - 7, 26, 14); c.fillStyle = '#fff3bf'; c.fillRect(x - 13, y - 7, 26, 4); } });
      if (E.stage === 5) out.push({ text: T({ ja: '気まぐれブロック：速さが変わる', en: 'Moody blocks: their speed changes' }), icon: function (c, x, y) { c.fillStyle = '#ff8ad8'; c.fillRect(x - 13, y - 7, 26, 14); c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 8, y); c.lineTo(x - 2, y - 4); c.lineTo(x + 2, y + 4); c.lineTo(x + 8, y); c.stroke(); } });
      if (E.stage === 7) out.push({ text: T({ ja: '細い土台：最初から幅がせまい', en: 'Narrow base: you start thinner' }), icon: function (c, x, y) { c.fillStyle = '#74c0fc'; c.fillRect(x - 6, y - 7, 12, 14); } });
      return out;
    },
    init: function (E) { this.lives = 3; },
    setupStage: function (E) {
      var k = E.stage;
      this.goal = 8 + k * 2;
      var w0 = k >= 7 ? 150 - (k - 7) * 8 : 190;
      this.tower = [{ x: E.W / 2 - w0 / 2, w: w0, h: (k * 40) % 360 }];
      this.chips = []; this.perfectRun = 0; this.perfects = 0; this.missHere = 0; this.cam = 0; this.camT = 0;
      this.speed = 150 + k * 18;
      this.spawn(E);
    },
    goalText: function (E) { return T({ ja: this.goal + '段 積もう！', en: 'Stack ' + this.goal + ' floors!' }); },
    progress: function (E) { var n = this.tower.length - 1, left = Math.max(0, this.goal - n); return { v: n / this.goal, text: T({ ja: 'あと ' + left + '段', en: left + ' to go' }) }; },
    hudRight: function (c, E, x, y) { E.drawHearts(c, x, y, this.lives, 3); },
    top: function () { return this.tower[this.tower.length - 1]; },
    spawn: function (E) {
      var top = this.top(), n = this.tower.length, k = E.stage, from = n % 2 ? -1 : 1;
      var gold = k >= 3 && n > 1 && Math.random() < 0.18;
      this.cur = { x: from < 0 ? -top.w : E.W, w: top.w, dir: -from, h: (top.h + 14) % 360, gold: gold, moody: k >= 5 && Math.random() < 0.4, ph: Math.random() * 6, falling: false };
    },
    drop: function (E) {
      var s = this, b = s.cur; if (!b || b.falling || E.state !== 'play') return;
      var top = s.top(), L = Math.max(b.x, top.x), R = Math.min(b.x + b.w, top.x + top.w), lv = s.tower.length;
      var yTop = BASE_Y - lv * FH;
      if (R - L <= 0) { // 完全に外した
        b.falling = true; b.vy = 0; b.y = yTop; s.chips.push({ x: b.x, w: b.w, y: yTop, vy: 0, vx: b.dir * 60, rot: 0, h: b.h, gold: b.gold });
        s.cur = null; s.lives--; s.missHere++; s.perfectRun = 0;
        E.shake(10); E.boom(0.2); E.flash('#ff4d4d', 0.25); E.text(E.W / 2, 300, T({ ja: 'ミス！', en: 'MISS!' }), '#ff6b6b', 34);
        if (s.lives <= 0) return E.gameOver();
        s.spawnT = 0.6; return;
      }
      var off = Math.abs(b.x - top.x), cx;
      if (off <= 5) { // ぴったり
        b.x = top.x; s.perfectRun++; s.perfects++;
        var grow = s.perfectRun >= 3 ? Math.min(14, (k190(E) - top.w)) : 0;
        var nw = top.w + Math.max(0, grow); if (grow > 0) { b.x = top.x - grow / 2; s.perfectRun = 0; E.text(E.W / 2, yTop + s.cam - 70, T({ ja: 'ブロックが広がった！', en: 'WIDER!' }), '#7ef0c6', 22); }
        s.tower.push({ x: b.x, w: nw, h: b.h, gold: b.gold, flash: 1 });
        cx = b.x + nw / 2;
        var pts = 50 + s.perfectRun * 20 + (b.gold ? 500 : 0); E.addScore(pts);
        E.text(cx, yTop + s.cam - 30, (b.gold ? 'GOLD ' : '') + 'PERFECT! +' + pts, b.gold ? '#ffd43b' : '#fff', b.gold ? 28 : 22);
        E.ring(cx, yTop + s.cam + FH / 2, b.gold ? '#ffd43b' : '#ffffff', nw * 0.8); E.burst(cx, yTop + s.cam + FH / 2, b.gold ? '#ffd43b' : '#ffffff', b.gold ? 40 : 20, 320, 4);
        E.sfx(660 + Math.min(10, s.perfects) * 60, 0.15, 'triangle', 0.08, 1.5); if (b.gold) { E.flash('#fff3b0', 0.3); E.confetti(40); E.sfx(1318, 0.3, 'square', 0.05); }
        E.shake(3);
      } else {
        s.perfectRun = 0;
        var nwid = R - L;
        // はみ出した部分を切り落とす
        if (b.x < L) s.chips.push({ x: b.x, w: L - b.x, y: yTop, vy: -60, vx: -90, rot: 0, vr: -2, h: b.h, gold: b.gold });
        if (b.x + b.w > R) s.chips.push({ x: R, w: b.x + b.w - R, y: yTop, vy: -60, vx: 90, rot: 0, vr: 2, h: b.h, gold: b.gold });
        s.tower.push({ x: L, w: nwid, h: b.h, gold: false, flash: 0.6 });
        cx = L + nwid / 2; E.addScore(20);
        E.burst(b.x < L ? L : R, yTop + s.cam + FH / 2, E.hsl(b.h, 85, 62), 16, 260, 4);
        E.sfx(330, 0.08, 'square', 0.06, 0.7); E.shake(2);
      }
      s.cur = null;
      if (s.tower.length - 1 >= s.goal) {
        var r = s.missHere === 0 && s.perfects >= s.goal / 3 ? 3 : s.missHere <= 1 ? 2 : 1, fb = 0;
        if (s.lives < 3) { s.lives++; E.text(E.W / 2, 420, T({ ja: 'ライフ +1', en: 'LIFE +1' }), '#ff8aa0', 26); }
        else { fb = 500 * E.stage; E.text(E.W / 2, 420, T({ ja: 'ライフ満タンボーナス！', en: 'FULL LIFE BONUS!' }), '#ff8aa0', 24); }
        // 完成したタワーがキラキラ光る
        s.tower.forEach(function (f, i) { f.flash = 1 + i * 0.04; });
        for (var i = 0; i < 4; i++) E.firework(E.rnd(80, E.W - 80), E.rnd(160, 360));
        return E.stageClear(300 * E.stage + s.perfects * 30 + fb, r);
      }
      s.spawnT = 0.12;
    },
    onDown: function (x, y, E) { this.drop(E); },
    onKey: function (k, E) { if (k === ' ' || k === 'Enter' || k === 'ArrowDown') this.drop(E); },
    update: function (dt, E) {
      var s = this, b = s.cur;
      // カメラ：上の段が画面の中ほどに来るように
      var want = Math.max(0, (s.tower.length - 9) * FH);
      s.cam += (want - s.cam) * Math.min(1, dt * 5);
      if (!b) { s.spawnT -= dt; if (s.spawnT <= 0) s.spawn(E); }
      else {
        var sp = s.speed * (b.moody ? 0.6 + 0.6 * Math.abs(Math.sin(E.t * 1.7 + b.ph)) : 1);
        b.x += b.dir * sp * dt;
        if (b.x + b.w > E.W + 30 && b.dir > 0) b.dir = -1;
        if (b.x < -30 && b.dir < 0) b.dir = 1;
      }
      s.chips.forEach(function (c) { c.vy += 1200 * dt; c.y += c.vy * dt; c.x += c.vx * dt; c.rot += (c.vr || 1) * dt; });
      s.chips = s.chips.filter(function (c) { return c.y + s.cam < E.H + 200; });
      s.tower.forEach(function (f) { if (f.flash > 0) f.flash -= dt * 2; });
    },
    drawBlock: function (c, E, x, y, w, h, gold, flash) {
      var top = gold ? '#fff3bf' : E.hsl(h, 90, 72), face = gold ? '#ffd43b' : E.hsl(h, 80, 56), side = gold ? '#e0a800' : E.hsl(h, 75, 42);
      c.fillStyle = face; c.fillRect(x, y, w, FH);
      c.fillStyle = top; c.fillRect(x, y, w, 6);
      c.fillStyle = side; c.fillRect(x, y + FH - 5, w, 5);
      if (flash > 0) { c.fillStyle = 'rgba(255,255,255,' + Math.min(0.8, flash) + ')'; c.fillRect(x, y, w, FH); }
    },
    draw: function (c, E) {
      var s = this, k = E.stage || 1, sky = SKIES[k - 1];
      var g = c.createLinearGradient(0, 0, 0, E.H); g.addColorStop(0, sky[0]); g.addColorStop(1, sky[1]); c.fillStyle = g; c.fillRect(-20, -20, E.W + 40, E.H + 40);
      if (!s.tower) return;
      var cam = s.cam;
      // 背景：低いステージは雲、高いステージは星（決まった並びで流れるだけ）
      if (k <= 4) { c.fillStyle = 'rgba(255,255,255,.55)'; for (var i = 0; i < 6; i++) { var cy = ((i * 137 + cam * 0.4) % 760) - 40; c.beginPath(); c.ellipse((i * 89) % E.W + 30, cy, 46, 14, 0, 0, 6.283); c.fill(); } }
      else { c.fillStyle = '#fff'; for (i = 0; i < 40; i++) { c.globalAlpha = 0.3 + (i % 3) * 0.2; c.fillRect((i * 97) % E.W, ((i * 61 + cam * 0.2) % 620) + E.HUD_H, 2, 2); } c.globalAlpha = 1; }
      // 地面
      var gy = BASE_Y + FH + cam; if (gy < E.H) { c.fillStyle = '#2d1b4e'; c.fillRect(0, gy, E.W, E.H - gy); c.fillStyle = '#7ef0c6'; c.fillRect(0, gy, E.W, 5); }
      // ゴールの高さの線
      var goalY = BASE_Y - s.goal * FH + cam;
      if (goalY > E.HUD_H - 10 && goalY < E.H) {
        c.strokeStyle = 'rgba(255,230,102,.8)'; c.setLineDash([10, 8]); c.lineWidth = 2; c.beginPath(); c.moveTo(0, goalY); c.lineTo(E.W, goalY); c.stroke(); c.setLineDash([]);
        E.outlined(c, 'GOAL', E.W - 12, goalY - 12, 14, '#ffe066', 'right');
      }
      s.tower.forEach(function (f, i) { var y = BASE_Y - i * FH + cam; if (y < E.HUD_H - FH || y > E.H) return; s.drawBlock(c, E, f.x, y, f.w, f.h, f.gold, f.flash); });
      s.chips.forEach(function (ch) { c.save(); c.translate(ch.x + ch.w / 2, ch.y + cam + FH / 2); c.rotate(ch.rot); s.drawBlock(c, E, -ch.w / 2, -FH / 2, ch.w, ch.h, ch.gold, 0); c.restore(); });
      if (s.cur) {
        var b = s.cur, y = BASE_Y - s.tower.length * FH + cam, top = s.top();
        // 下の段の位置の目安（うっすら）
        c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(top.x, y, top.w, FH);
        s.drawBlock(c, E, b.x, y, b.w, b.h, b.gold, 0);
        if (b.gold) { c.strokeStyle = 'rgba(255,255,255,' + (0.5 + 0.5 * Math.sin(E.t * 10)) + ')'; c.lineWidth = 2; c.strokeRect(b.x - 2, y - 2, b.w + 4, FH + 4); }
        if (b.moody) { c.strokeStyle = 'rgba(255,138,216,.9)'; c.lineWidth = 2; c.strokeRect(b.x - 1, y - 1, b.w + 2, FH + 2); }
      }
      if (E.state === 'play' && s.tower.length === 1 && s.cur) E.outlined(c, T({ ja: '画面のどこでもタップで落とす', en: 'Tap anywhere to drop' }), E.W / 2, E.HUD_H + 60, 17, '#fff');
      if (s.perfectRun > 0 && E.state === 'play') E.outlined(c, 'PERFECT ×' + s.perfectRun, 14, E.HUD_H + 22, 16, '#ffe066', 'left');
    }
  });
  // ブロックが広がる上限（土台の幅）
  function k190(E) { return E.stage >= 7 ? 150 - (E.stage - 7) * 8 : 190; }
})();
