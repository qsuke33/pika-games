/* ブロッククラッシュ：パドルで玉を打ち返してブロックを全部こわすとステージクリア。全10ステージ（形がステージごとに変わる） */
E.run({
  id: 'brick', emoji: '🧱', STAGES: 10,
  name: { ja: 'ブロッククラッシュ', en: 'Brick Crush' },
  howto: { ja: 'バーの下の操作エリアを指で左右になぞってバーを動かします（マウスでもOK）。<br>ブロックを全部こわすとステージクリア！ 落ちてくるアイテムを取ると、玉が3倍・バーが長く・貫通ファイアなどパワーアップ。<br>玉を全部落とすとライフが減ります。全10ステージ！', en: 'Slide your finger left and right in the control strip below the bar (a mouse works too).<br>Break every brick to clear the stage! Catch falling items to power up: triple balls, a longer bar, fireballs and more.<br>Lose all balls and you lose a life. 10 stages in all!' },
  tapStart: true,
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
  PY: 560,            // バーの高さ（指で隠れないよう高めに置き、下は操作エリア）
  // アイテム：出始めるステージと出やすさ
  ITEMS: {
    triple: { from: 1, w: 3, ja: '玉が3倍！', en: 'TRIPLE!', note: { ja: '星：玉が3倍に増える', en: 'Star: triple your balls' } },
    wide: { from: 2, w: 2, ja: 'ロングバー！', en: 'LONG BAR!', note: { ja: 'ロングバー：バーが長くなる', en: 'Long bar: a wider paddle' } },
    fire: { from: 3, w: 1.6, ja: '貫通ファイア！', en: 'FIREBALL!', note: { ja: 'ファイア：ブロックを貫通して一撃', en: 'Fire: smash straight through bricks' } },
    slow: { from: 4, w: 1.4, ja: 'スロー！', en: 'SLOW!', note: { ja: 'スロー：玉がゆっくりに', en: 'Slow: balls slow down' } },
    heart: { from: 5, w: 0.6, ja: 'ライフ +1', en: 'LIFE +1', note: { ja: 'ハート：ライフ+1（満タンなら得点）', en: 'Heart: +1 life (points if full)' } },
    laser: { from: 6, w: 1.5, ja: 'レーザー！', en: 'LASER!', note: { ja: 'レーザー：バーからビームを自動発射', en: 'Laser: the bar fires beams' } }
  },
  newItems: function (E) {
    var self = this, out = [];
    Object.keys(this.ITEMS).forEach(function (k) { var d = self.ITEMS[k]; if (d.from === E.stage) out.push({ text: E.T(d.note), icon: function (c, x, y) { self.drawItem(c, E, k, x, y, 0.85); } }); });
    return out;
  },
  setupStage: function (E) {
    var k = E.stage, map = this.MAPS[k - 1], bw = (E.W - 20) / 8;
    this.bricks = []; this.items = []; this.shots = []; this.combo = 0; this.lostHere = 0;
    for (var r = 0; r < map.length; r++) for (var c = 0; c < 8; c++) {
      var hp = Number(map[r][c]) || 0; if (!hp) continue;
      this.bricks.push({ x: 10 + c * bw, y: E.HUD_H + 30 + r * 24, w: bw - 4, h: 20, hp: hp, max: hp, h0: (r * 30 + k * 37) % 360, hit: 0 });
    }
    this.total = this.bricks.length; this.squash = 0;
    this.serve(E);
  },
  clearPowers: function () { this.wideT = 0; this.fireT = 0; this.slowT = 0; this.laserT = 0; this.laserCd = 0; this.shots = []; },
  goalText: function (E) { return E.T({ ja: 'ブロックを全部こわそう！', en: 'Break all the bricks!' }); },
  progress: function (E) { var left = this.bricks.length; return { v: 1 - left / this.total, text: E.T({ ja: 'あと ' + left + '個', en: left + ' left' }) }; },
  hudRight: function (c, E, x, y) { E.drawHearts(c, x, y, this.lives, 3); },
  serve: function (E) { this.clearPowers(); this.balls = [{ x: this.px, y: this.PY - 12, vx: 0, vy: 0, stuck: true }]; this.speed = 370 + E.stage * 20; },
  launch: function (E) { var s = this; s.balls.forEach(function (b) { if (b.stuck) { b.stuck = false; var a = -Math.PI / 2 + (Math.random() - 0.5) * 0.6; b.vx = Math.cos(a) * s.speed; b.vy = Math.sin(a) * s.speed; E.sfx(500, 0.08, 'square', 0.05, 1.5); } }); },
  onDown: function (x, y, E) { this.px = x; this.launch(E); },
  onMove: function (x) { if (this.balls) this.px = x; },
  onKey: function (k, E) { if (k === ' ' || k === 'ArrowUp') this.launch(E); },
  pickItem: function (E) {
    var self = this, list = [], sum = 0;
    Object.keys(this.ITEMS).forEach(function (k) { var d = self.ITEMS[k]; if (d.from <= E.stage) { list.push(k); sum += d.w; } });
    var r = Math.random() * sum;
    for (var i = 0; i < list.length; i++) { r -= this.ITEMS[list[i]].w; if (r <= 0) return list[i]; }
    return list[0];
  },
  // ブロックを1回たたく（こわれたら演出・得点・アイテム）
  hitBrick: function (E, j, power) {
    var s = this, r = s.bricks[j];
    r.hp -= power; r.hit = 1; s.combo++;
    if (r.hp > 0) { E.burst(r.x + r.w / 2, r.y + r.h / 2, '#fff', 8, 160, 3); E.sfx(520, 0.05, 'square', 0.04); return; }
    s.bricks.splice(j, 1); var cx = r.x + r.w / 2, cy = r.y + r.h / 2, col = E.hsl(r.h0, 90, 62);
    E.burst(cx, cy, col, 22, 300, 4.5); E.ring(cx, cy, col, 40); E.shake(4); E.pop(s.combo);
    if (s.fireT > 0) E.burst(cx, cy, '#ff9f43', 12, 220, 4);
    var pts = 10 * s.combo * r.max; E.addScore(pts); if (s.combo > 2) E.text(cx, cy, '+' + pts, '#fff', 14 + Math.min(16, s.combo));
    if (s.combo === 10 || s.combo === 20 || s.combo === 30) { E.text(E.W / 2, E.H / 2 - 60, s.combo + ' COMBO!', '#ffe066', 40); E.flash('#fff6c0', 0.2); }
    if (Math.random() < 0.2) s.items.push({ x: cx, y: cy, type: s.pickItem(E) });
  },
  getItem: function (E, it) {
    var s = this, py = s.PY, d = s.ITEMS[it.type], col = '#ffe066';
    if (it.type === 'triple') {
      var add = [];
      s.balls.forEach(function (b) { if (b.stuck) return; var sp = Math.hypot(b.vx, b.vy), a0 = Math.atan2(b.vy, b.vx);
        [-0.5, 0.5].forEach(function (dd) { add.push({ x: b.x, y: b.y, vx: Math.cos(a0 + dd) * sp, vy: Math.sin(a0 + dd) * sp }); }); });
      s.balls = s.balls.concat(add.slice(0, 60));
    } else if (it.type === 'wide') { s.wideT = 12; col = '#74c0fc'; }
    else if (it.type === 'fire') { s.fireT = 7; col = '#ff9f43'; }
    else if (it.type === 'slow') { s.slowT = 9; col = '#b197fc'; }
    else if (it.type === 'laser') { s.laserT = 7; s.laserCd = 0; col = '#ff6b6b'; }
    else if (it.type === 'heart') {
      col = '#ff8aa0';
      if (s.lives < 3) s.lives++; else { E.addScore(500); E.text(it.x, py - 70, '+500', '#fff', 22); }
    }
    E.text(it.x, py - 40, E.T(d), col, 26);
    E.flash('#fff3b0', 0.2); E.sfx(660, 0.2, 'triangle', 0.08, 2); E.burst(it.x, py, col, 20, 260, 3.5); E.ring(it.x, py, col, 60);
  },
  update: function (dt, E) {
    var s = this, py = s.PY, top = E.HUD_H + 6;
    if (E.keys.ArrowLeft) s.px -= 520 * dt; if (E.keys.ArrowRight) s.px += 520 * dt;
    ['wideT', 'fireT', 'slowT', 'laserT'].forEach(function (k) { if (s[k] > 0) s[k] -= dt; });
    s.pw += ((s.wideT > 0 ? 150 : 92) - s.pw) * Math.min(1, dt * 8);
    s.px = Math.max(s.pw / 2, Math.min(E.W - s.pw / 2, s.px));
    if (s.squash > 0) s.squash -= dt * 4;
    s.bricks.forEach(function (r) { if (r.hit > 0) r.hit -= dt * 5; });
    var mul = s.slowT > 0 ? 0.62 : 1;
    for (var i = s.balls.length - 1; i >= 0; i--) {
      var b = s.balls[i];
      if (b.stuck) { b.x = s.px; b.y = py - 12; continue; }
      if (s.fireT > 0 && Math.random() < dt * 30) E.parts.push({ x: b.x, y: b.y, vx: E.rnd(-30, 30), vy: E.rnd(-30, 30), life: 0.3, max: 0.3, c: Math.random() < 0.5 ? '#ff9f43' : '#ffd43b', s: 5, g: 0 });
      for (var k = 0; k < 3; k++) {
        b.x += b.vx * mul * dt / 3; b.y += b.vy * mul * dt / 3;
        if (b.x < 7) { b.x = 7; b.vx = Math.abs(b.vx); } if (b.x > E.W - 7) { b.x = E.W - 7; b.vx = -Math.abs(b.vx); }
        if (b.y < top) { b.y = top; b.vy = Math.abs(b.vy); }
        if (b.vy > 0 && b.y > py - 7 && b.y < py + 10 && Math.abs(b.x - s.px) < s.pw / 2 + 6) {
          var off = (b.x - s.px) / (s.pw / 2), a = -Math.PI / 2 + off * 1.05, sp = Math.hypot(b.vx, b.vy);
          b.vx = Math.cos(a) * sp; b.vy = Math.sin(a) * sp; b.y = py - 7; s.combo = 0; s.squash = 1; E.sfx(300, 0.05, 'square', 0.05);
        }
        for (var j = s.bricks.length - 1; j >= 0; j--) {
          var r = s.bricks[j];
          if (b.x > r.x - 6 && b.x < r.x + r.w + 6 && b.y > r.y - 6 && b.y < r.y + r.h + 6) {
            if (s.fireT > 0) { s.hitBrick(E, j, 9); continue; } // ファイア：はね返らずに突き抜ける
            var ox = Math.min(b.x - (r.x - 6), r.x + r.w + 6 - b.x), oy = Math.min(b.y - (r.y - 6), r.y + r.h + 6 - b.y);
            if (ox < oy) b.vx *= -1; else b.vy *= -1;
            s.hitBrick(E, j, 1);
            break;
          }
        }
      }
      if (b.y > py + 40) { E.burst(b.x, py + 40, '#bfefff', 8, 140, 3); s.balls.splice(i, 1); }
    }
    // レーザー：バーの両端から自動で発射
    if (s.laserT > 0) {
      s.laserCd -= dt;
      if (s.laserCd <= 0) { s.laserCd = 0.28; [-1, 1].forEach(function (d) { s.shots.push({ x: s.px + d * (s.pw / 2 - 8), y: py - 4 }); }); E.sfx(900, 0.05, 'square', 0.03, 0.6); }
    }
    for (i = s.shots.length - 1; i >= 0; i--) {
      var sh = s.shots[i], gone = false; sh.y -= 760 * dt;
      for (j = s.bricks.length - 1; j >= 0; j--) { r = s.bricks[j]; if (sh.x > r.x && sh.x < r.x + r.w && sh.y > r.y && sh.y < r.y + r.h) { s.hitBrick(E, j, 1); gone = true; break; } }
      if (gone || sh.y < top) s.shots.splice(i, 1);
    }
    for (i = s.items.length - 1; i >= 0; i--) {
      var it = s.items[i]; it.y += 170 * dt;
      if (it.y > py - 12 && it.y < py + 14 && Math.abs(it.x - s.px) < s.pw / 2 + 12) { s.items.splice(i, 1); s.getItem(E, it); }
      else if (it.y > py + 40) s.items.splice(i, 1);
    }
    if (s.bricks.length === 0) {
      var rating = s.lostHere === 0 ? 3 : s.lostHere === 1 ? 2 : 1;
      var fb = 0;
      if (s.lives < 3) { s.lives++; E.text(E.W / 2, py - 60, E.T({ ja: 'ライフ +1', en: 'LIFE +1' }), '#ff8aa0', 26); }
      else { fb = 500 * E.stage; E.text(E.W / 2, py - 60, E.T({ ja: 'ライフ満タンボーナス！', en: 'FULL LIFE BONUS!' }), '#ff8aa0', 24); }
      s.balls.forEach(function (b) { E.burst(b.x, b.y, '#bfefff', 14, 240, 3); });
      s.clearPowers();
      return E.stageClear(300 * E.stage + 100 * s.balls.length + fb, rating);
    }
    if (s.balls.length === 0) {
      s.lives--; s.lostHere++;
      if (s.lives <= 0) return E.die({ x: s.px, y: s.PY, color: '#7ef0c6' }); // 最後のボールを落としたらやられ演出
      E.shake(10); E.boom(0.2); E.flash('#ff4d4d', 0.25);
      s.items = []; s.serve(E);
    }
  },
  // アイテムの絵（絵文字は使わず図形で描く）
  drawItem: function (c, E, type, x, y, sc) {
    sc = sc || 1;
    if (type === 'triple') return E.drawStar(c, x, y, 13 * sc);
    if (type === 'heart') { c.save(); c.shadowColor = '#ff8aa0'; c.shadowBlur = 10; E.drawHeart(c, x, y + 2 * sc, 26 * sc, true); c.restore(); return; }
    var col = { wide: '#4dabf7', fire: '#ff922b', slow: '#9775fa', laser: '#fa5252' }[type];
    c.save(); c.translate(x, y); c.scale(sc, sc);
    c.shadowColor = col; c.shadowBlur = 10; c.fillStyle = col; c.beginPath();
    if (c.roundRect) c.roundRect(-17, -10, 34, 20, 10); else c.rect(-17, -10, 34, 20); c.fill(); c.shadowBlur = 0;
    c.strokeStyle = '#fff'; c.fillStyle = '#fff'; c.lineWidth = 2.5; c.lineCap = 'round'; c.beginPath();
    if (type === 'wide') { c.moveTo(-10, 0); c.lineTo(10, 0); c.moveTo(-6, -4); c.lineTo(-10, 0); c.lineTo(-6, 4); c.moveTo(6, -4); c.lineTo(10, 0); c.lineTo(6, 4); c.stroke(); }
    else if (type === 'fire') { c.moveTo(0, -8); c.quadraticCurveTo(7, -1, 5, 4); c.quadraticCurveTo(3, 8, 0, 8); c.quadraticCurveTo(-3, 8, -5, 4); c.quadraticCurveTo(-7, -1, 0, -8); c.fillStyle = '#ffe066'; c.fill(); }
    else if (type === 'slow') { c.arc(0, 0, 7, 0, 6.283); c.moveTo(0, 0); c.lineTo(0, -4.5); c.moveTo(0, 0); c.lineTo(3.5, 1.5); c.stroke(); }
    else if (type === 'laser') { c.moveTo(-5, 6); c.lineTo(-5, -7); c.moveTo(5, 6); c.lineTo(5, -7); c.stroke(); }
    c.restore();
  },
  draw: function (c, E) {
    var g = c.createLinearGradient(0, 0, 0, E.H); g.addColorStop(0, '#0b1d33'); g.addColorStop(1, E.hsl(200 + E.stage * 12, 55, 18)); c.fillStyle = g; c.fillRect(-20, -20, E.W + 40, E.H + 40);
    var s = this; if (!s.bricks) return;
    var few = s.bricks.length <= 4, py = s.PY;
    s.bricks.forEach(function (r) {
      var l = r.hp === 3 ? 34 : r.hp === 2 ? 46 : 62;
      c.fillStyle = r.hit > 0 ? '#fff' : E.hsl(r.h0, 85, l); c.fillRect(r.x, r.y, r.w, r.h);
      c.fillStyle = 'rgba(255,255,255,.28)'; c.fillRect(r.x, r.y, r.w, 5);
      if (r.hp > 1) { c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 2; c.strokeRect(r.x + 2, r.y + 2, r.w - 4, r.h - 4); }
      if (r.hp > 2) { c.strokeRect(r.x + 6, r.y + 6, r.w - 12, r.h - 12); }
      if (few) { c.strokeStyle = 'rgba(255,230,102,' + (0.5 + 0.5 * Math.sin(E.t * 8)) + ')'; c.lineWidth = 3; c.strokeRect(r.x - 2, r.y - 2, r.w + 4, r.h + 4); }
    });
    s.items.forEach(function (it) { s.drawItem(c, E, it.type, it.x, it.y, 1); });
    c.fillStyle = '#ff8787'; s.shots.forEach(function (sh) { c.fillRect(sh.x - 2, sh.y - 12, 4, 14); });
    c.globalCompositeOperation = 'lighter';
    var fire = s.fireT > 0;
    s.balls.forEach(function (b) { c.fillStyle = fire ? 'rgba(255,140,40,.45)' : 'rgba(120,220,255,.35)'; c.beginPath(); c.arc(b.x, b.y, fire ? 14 : 12, 0, 6.283); c.fill(); c.fillStyle = fire ? '#ffe8a0' : '#fff'; c.beginPath(); c.arc(b.x, b.y, 6, 0, 6.283); c.fill(); });
    c.globalCompositeOperation = 'source-over';
    if (!(E.death && E.death.blown)) { var sq = Math.max(0, s.squash), w = s.pw * (1 + sq * 0.12), h = 14 * (1 - sq * 0.25);
    c.fillStyle = s.laserT > 0 ? '#ffa8a8' : s.wideT > 0 ? '#8fd3ff' : '#7ef0c6'; c.beginPath(); c.roundRect ? c.roundRect(s.px - w / 2, py + (14 - h), w, h, 7) : c.rect(s.px - w / 2, py, w, h); c.fill();
    if (s.laserT > 0) { c.fillStyle = '#fa5252'; c.fillRect(s.px - w / 2 + 4, py - 6, 8, 8); c.fillRect(s.px + w / 2 - 12, py - 6, 8, 8); } }
    E.drawTouchZone(c, py + 44, E.down);
    // 効いているパワーアップと残り時間
    var pw = [['wide', s.wideT, 12], ['fire', s.fireT, 7], ['slow', s.slowT, 9], ['laser', s.laserT, 7]].filter(function (p) { return p[1] > 0; });
    pw.forEach(function (p, i) { var x = E.W - 28 - i * 46, y = E.HUD_H + 16; s.drawItem(c, E, p[0], x, y, 0.75); c.fillStyle = 'rgba(255,255,255,.75)'; c.fillRect(x - 13, y + 11, 26 * p[1] / p[2], 3); });
    if (E.state === 'play' || E.state === 'intro') {
      if (s.balls.length && s.balls[0].stuck && E.state === 'play') E.outlined(c, E.T({ ja: 'タップで発射', en: 'Tap to launch' }), E.W / 2, py - 90, 18, '#fff');
      if (s.balls.length > 1) E.outlined(c, '× ' + s.balls.length, 30, E.HUD_H + 18, 16, '#ffe066', 'left');
    }
  }
});
