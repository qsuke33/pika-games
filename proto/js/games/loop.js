/* ジブンリレー（試作・1面）
   6秒のループを何度もくり返す。前のループで動いた「過去の自分」は、そのとおりにもう一度動く。
   過去の自分にスイッチを押させておき、そのすきに今の自分が先へ進む。全員で協力して宝石をとればクリア。
   操作：画面のどこでもなぞると、なぞった分だけ自分が動く（指で自分が隠れない）。 */
(function () {
  var T = function (o) { return E.T(o); };
  var STEP = 1 / 60, LOOP = 6.0, NSTEP = Math.round(LOOP / STEP), MAXSELF = 8, R = 13, SPEED = 230;
  var X0 = 24, X1 = 396, Y0 = 118, Y1 = 640;
  var HUE = [195, 330, 45, 130, 275, 15, 170, 60];
  // 固定の壁（扉の部分はあけてある）
  var WALLS = [
    { x: X0, y: 420, w: 156, h: 20 }, { x: 240, y: 420, w: X1 - 240, h: 20 },
    { x: X0, y: 250, w: 156, h: 20 }, { x: 240, y: 250, w: X1 - 240, h: 20 },
    { x: 290, y: 500, w: 54, h: 54, crate: true }, { x: 110, y: 300, w: 46, h: 46, crate: true }
  ];
  var DOORS = [
    { id: 'A', x: 180, y: 420, w: 60, h: 20, need: ['P1'], col: '#4dabf7' },
    { id: 'B', x: 180, y: 250, w: 60, h: 20, need: ['P2', 'P3'], col: '#ff922b' }
  ];
  var PLATES = [
    { id: 'P1', x: 66, y: 520, col: '#4dabf7' },
    { id: 'P2', x: 66, y: 345, col: '#ff922b' },
    { id: 'P3', x: 354, y: 345, col: '#ff922b' }
  ];
  var START = { x: 210, y: 598 }, GEM = { x: 210, y: 172 };
  var BTN_UNDO = { x: 16, y: 652, w: 150, h: 54 }, BTN_RETRY = { x: 254, y: 652, w: 150, h: 54 };
  var S; E.__dbg = function () { return S; };

  function inBtn(b, x, y) { return x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h; }
  function hitRect(x, y, r) { return x + R > r.x && x - R < r.x + r.w && y + R > r.y && y - R < r.y + r.h; }
  function solidAt(x, y) {
    if (x - R < X0 || x + R > X1 || y - R < Y0 || y + R > Y1) return true;
    for (var i = 0; i < WALLS.length; i++) if (hitRect(x, y, WALLS[i])) return true;
    for (i = 0; i < DOORS.length; i++) if (S.door[DOORS[i].id] < 0.6 && hitRect(x, y, DOORS[i])) return true;
    return false;
  }
  function bodies() { // 今この瞬間の全員の位置
    var out = [];
    S.ghosts.forEach(function (g, i) { var p = g.rec[Math.min(S.step, g.rec.length - 1)]; out.push({ x: p[0], y: p[1], i: i }); });
    out.push({ x: S.me.x, y: S.me.y, i: S.ghosts.length, me: true });
    return out;
  }
  function newLoop() {
    S.phase = 'ready'; S.step = 0; S.me = { x: START.x, y: START.y, fx: 0, fy: -1 }; S.rec = []; S.want = { x: 0, y: 0 };
    S.door = { A: 0, B: 0 }; S.press = {}; S.endT = 0;
  }
  function evalPlates() {
    var bs = bodies(); S.press = {};
    PLATES.forEach(function (p) { bs.forEach(function (b) { if (Math.hypot(b.x - p.x, b.y - p.y) < 24) S.press[p.id] = (S.press[p.id] || 0) + 1; }); });
  }

  E.run({
    id: 'loop', emoji: '🔁', STAGES: 1, tapStart: true,
    name: { ja: 'ジブンリレー', en: 'Self Relay' },
    howto: { ja: '6秒のループをくり返す。前の回の「過去の自分」は、同じ動きをもう一度くり返します。<br>過去の自分にスイッチを踏ませておき、そのすきに今の自分が先へ進もう。<br>画面をなぞると、なぞった分だけ動きます。少ない人数で宝石をとるほど星が増える！',
             en: 'Every 6 seconds time loops. Your past selves replay exactly what you did.<br>Leave a past self standing on a switch, then slip through the door yourself.<br>Drag anywhere to move. Grab the gem with as few selves as you can!' },
    newItems: function () {
      return [
        { text: T({ ja: 'スイッチに乗っている間だけ扉が開く', en: 'Doors stay open only while a switch is held' }), icon: function (c, x, y) { drawPlate(c, x, y, PLATES[0], true, 0.7); } },
        { text: T({ ja: 'オレンジの扉はスイッチ2つが同時に必要', en: 'The orange door needs both switches at once' }), icon: function (c, x, y) { drawPlate(c, x, y, PLATES[1], false, 0.7); } },
        { text: T({ ja: '自分は最大8人まで。⟲ボタンでやり直せる', en: 'Up to 8 selves. Use the buttons to undo' }), icon: function (c, x, y) { drawBot(c, x, y, 1, 0, -1, 0.8, false); } }
      ];
    },
    setup: function (E) { this.init(E); this.setupStage(E); },
    init: function () { S = { ghosts: [], won: false }; },
    setupStage: function () { S.ghosts = []; S.won = false; S.acc = 0; S.celebrate = 0; newLoop(); },
    goalText: function () { return T({ ja: '過去の自分と協力して宝石をとれ！', en: 'Team up with your past selves to grab the gem!' }); },
    progress: function () {
      var n = S.ghosts.length + 1;
      return { v: S.phase === 'run' ? S.step / NSTEP : 0, text: T({ ja: '自分 ' + n + '/' + MAXSELF + '人目', en: 'Self ' + n + '/' + MAXSELF }) };
    },
    hudRight: function (c, E, x, y) {
      var left = S.phase === 'run' ? Math.max(0, LOOP - S.step * STEP) : LOOP;
      E.outlined(c, left.toFixed(1) + T({ ja: '秒', en: 's' }), x - 4, y, 18, left < 1.5 ? '#ff8787' : '#7ef0c6', 'right');
    },
    onDown: function (x, y) {
      S.lx = x; S.ly = y; S.drag = false;
      if (inBtn(BTN_UNDO, x, y)) { S.btn = 'undo'; return; }
      if (inBtn(BTN_RETRY, x, y)) { S.btn = 'retry'; return; }
      S.btn = null; S.drag = true;
    },
    onMove: function (x, y, E, hover) {
      if (hover || !S.drag) return;
      var dx = (x - S.lx) * 1.25, dy = (y - S.ly) * 1.25; S.lx = x; S.ly = y;
      if (S.phase === 'ready' && Math.hypot(dx, dy) > 2) { S.phase = 'run'; E.sfx(523, 0.08, 'square', 0.05); E.sfx(784, 0.12, 'square', 0.05, 0, 0.08); }
      if (S.phase === 'run') { S.want.x += dx; S.want.y += dy; }
    },
    onUp: function (x, y) {
      if (S.btn === 'undo' && inBtn(BTN_UNDO, x, y)) {
        if (S.ghosts.length) { var g = S.ghosts.pop(); E.burst(g.rec[0][0], g.rec[0][1], 'hsl(' + HUE[S.ghosts.length % 8] + ',80%,65%)', 16, 160, 3); E.sfx(300, 0.15, 'triangle', 0.06, 0.6); }
        newLoop();
      } else if (S.btn === 'retry' && inBtn(BTN_RETRY, x, y)) { newLoop(); E.sfx(420, 0.1, 'triangle', 0.05, 0.8); }
      S.btn = null; S.drag = false;
    },
    onKey: function (k) { if (k === 'z') { if (S.ghosts.length) S.ghosts.pop(); newLoop(); } },
    update: function (dt, E) {
      if (S.celebrate) { S.celebrate += dt; if (S.celebrate > 1.1 && !S.won) { S.won = true; var n = S.ghosts.length; E.stageClear(Math.max(0, 9 - n) * 500, n <= 4 ? 3 : n <= 6 ? 2 : 1); } return; }
      // キーボード（パソコン用）
      var kx = (E.keys.ArrowRight ? 1 : 0) - (E.keys.ArrowLeft ? 1 : 0), ky = (E.keys.ArrowDown ? 1 : 0) - (E.keys.ArrowUp ? 1 : 0);
      if ((kx || ky) && S.phase === 'ready') S.phase = 'run';
      if (S.phase === 'end') { S.endT -= dt; if (S.endT <= 0) newLoop(); return; }
      if (S.phase !== 'run') { S.door.A += (0 - S.door.A) * Math.min(1, dt * 8); S.door.B += (0 - S.door.B) * Math.min(1, dt * 8); return; }
      S.acc += dt;
      while (S.acc >= STEP && S.phase === 'run') {
        S.acc -= STEP;
        // 自分を動かす（なぞった分を速さの上限つきで消化）
        if (kx || ky) { S.want.x = kx * SPEED * STEP; S.want.y = ky * SPEED * STEP; }
        var mx = S.want.x, my = S.want.y, d = Math.hypot(mx, my), lim = SPEED * STEP;
        if (d > lim) { mx *= lim / d; my *= lim / d; }
        S.want.x -= mx; S.want.y -= my;
        if (Math.hypot(S.want.x, S.want.y) > 60) { S.want.x *= 0.95; S.want.y *= 0.95; }
        var m = S.me;
        if (!solidAt(m.x + mx, m.y)) m.x += mx; if (!solidAt(m.x, m.y + my)) m.y += my;
        if (Math.hypot(mx, my) > 0.3) { m.fx = mx; m.fy = my; }
        S.rec.push([m.x, m.y, m.fx, m.fy]);
        // スイッチと扉
        evalPlates();
        DOORS.forEach(function (dr) {
          var open = dr.need.every(function (id) { return S.press[id]; }), was = S.door[dr.id] > 0.5;
          S.door[dr.id] += ((open ? 1 : 0) - S.door[dr.id]) * 0.15;
          if (open && !was && S.door[dr.id] > 0.5) { E.sfx(660, 0.12, 'triangle', 0.05, 1.4); E.burst(dr.x + dr.w / 2, dr.y + 10, dr.col, 10, 140, 3, 0.2); }
        });
        // 宝石
        var bs = bodies();
        for (var i = 0; i < bs.length; i++) if (Math.hypot(bs[i].x - GEM.x, bs[i].y - GEM.y) < 26) {
          S.celebrate = 0.001; S.ghosts.push({ rec: S.rec }); S.phase = 'won';
          E.boom(0.3); E.flash('#fff', 0.5); E.shake(10); E.ring(GEM.x, GEM.y, '#7ef0c6', 140); E.burst(GEM.x, GEM.y, '#b8ffe6', 50, 420, 5); E.burst(GEM.x, GEM.y, '#fff', 20, 260, 3);
          E.text(GEM.x, GEM.y - 40, T({ ja: (S.ghosts.length) + '人で ゲット！', en: 'Got it with ' + S.ghosts.length + '!' }), '#ffd166', 28);
          return;
        }
        S.step++;
        if (S.step >= NSTEP) { // ループ終わり → 今の自分を記録して、次の自分へ
          S.ghosts.push({ rec: S.rec });
          if (S.ghosts.length >= MAXSELF) { S.phase = 'over'; E.gameOver(); return; }
          S.phase = 'end'; S.endT = 0.9; E.flash('#b197fc', 0.3);
          E.text(210, 380, T({ ja: 'ループ！ ' + (S.ghosts.length + 1) + '人目へ', en: 'LOOP! Self #' + (S.ghosts.length + 1) }), '#d0bfff', 26);
          E.sfx(880, 0.3, 'sine', 0.06, 0.4); E.sfx(440, 0.4, 'sine', 0.05, 0.5, 0.1);
          return;
        }
      }
    },
    draw: function (c, E) {
      // 床
      c.fillStyle = '#1f2a44'; c.fillRect(0, 0, E.W, E.H);
      c.fillStyle = '#e9e4d8'; c.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
      for (var gx = X0; gx < X1; gx += 31) for (var gy = Y0; gy < Y1; gy += 31) { c.fillStyle = ((gx + gy) / 31) % 2 ? '#e2dccd' : '#ece7dc'; c.fillRect(gx, gy, 31, 31); }
      // 宝石の部屋のじゅうたん
      c.fillStyle = 'rgba(126,240,198,.18)'; c.fillRect(X0, Y0, X1 - X0, 132);
      // スタート
      c.strokeStyle = 'rgba(80,60,160,.35)'; c.lineWidth = 3; c.setLineDash([6, 6]); c.beginPath(); c.arc(START.x, START.y, 22, 0, 6.283); c.stroke(); c.setLineDash([]);
      E.outlined(c, 'START', START.x, START.y + 34, 12, '#b197fc');
      // スイッチ
      PLATES.forEach(function (p) { drawPlate(c, p.x, p.y, p, !!S.press[p.id], 1); });
      // 過去の自分の通り道（待っている間だけ）
      if (S.phase === 'ready' || S.phase === 'end') S.ghosts.forEach(function (g, i) {
        c.strokeStyle = 'hsla(' + HUE[i % 8] + ',80%,55%,.35)'; c.lineWidth = 3; c.beginPath();
        for (var k = 0; k < g.rec.length; k += 4) c[k ? 'lineTo' : 'moveTo'](g.rec[k][0], g.rec[k][1]); c.stroke();
      });
      // 壁と木箱
      WALLS.forEach(function (w) {
        if (w.crate) { c.fillStyle = '#b07a43'; c.fillRect(w.x, w.y, w.w, w.h); c.strokeStyle = '#7a4f24'; c.lineWidth = 3; c.strokeRect(w.x + 2, w.y + 2, w.w - 4, w.h - 4); c.beginPath(); c.moveTo(w.x + 4, w.y + 4); c.lineTo(w.x + w.w - 4, w.y + w.h - 4); c.stroke(); }
        else { c.fillStyle = '#4b5470'; c.fillRect(w.x, w.y, w.w, w.h); c.fillStyle = '#6b7594'; c.fillRect(w.x, w.y, w.w, 5); }
      });
      c.strokeStyle = '#4b5470'; c.lineWidth = 8; c.strokeRect(X0 - 4, Y0 - 4, X1 - X0 + 8, Y1 - Y0 + 8);
      // 扉（左右にスライド）
      DOORS.forEach(function (d) {
        var o = Math.max(0, Math.min(1, S.door[d.id])), half = d.w / 2 * (1 - o);
        c.fillStyle = d.col; c.fillRect(d.x, d.y + 3, half, d.h - 6); c.fillRect(d.x + d.w - half, d.y + 3, half, d.h - 6);
        c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(d.x, d.y + 3, half, 4); c.fillRect(d.x + d.w - half, d.y + 3, half, 4);
        if (o < 0.5) { var lx = d.x + d.w / 2, ly = d.y + d.h / 2; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(lx, ly - 2, 3.5, Math.PI, 0); c.stroke(); c.fillStyle = '#fff'; c.fillRect(lx - 5, ly - 2, 10, 7); }
      });
      // 宝石
      var bob = Math.sin(E.t * 3) * 4;
      c.save(); c.translate(GEM.x, GEM.y + bob);
      var gl = c.createRadialGradient(0, 0, 4, 0, 0, 46); gl.addColorStop(0, 'rgba(126,240,198,.7)'); gl.addColorStop(1, 'rgba(126,240,198,0)'); c.fillStyle = gl; c.beginPath(); c.arc(0, 0, 46, 0, 6.283); c.fill();
      c.fillStyle = '#38d9a9'; c.beginPath(); c.moveTo(0, -20); c.lineTo(16, -6); c.lineTo(0, 20); c.lineTo(-16, -6); c.closePath(); c.fill();
      c.fillStyle = '#c3fae8'; c.beginPath(); c.moveTo(0, -20); c.lineTo(6, -6); c.lineTo(0, 8); c.lineTo(-9, -6); c.closePath(); c.fill();
      c.strokeStyle = '#087f5b'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -20); c.lineTo(16, -6); c.lineTo(0, 20); c.lineTo(-16, -6); c.closePath(); c.stroke();
      c.restore();
      // 過去の自分
      var jump = S.celebrate ? Math.abs(Math.sin(S.celebrate * 12)) * 10 : 0;
      S.ghosts.forEach(function (g, i) {
        var p = g.rec[Math.min(S.step, g.rec.length - 1)];
        if (S.phase === 'ready' || S.phase === 'end') p = g.rec[0];
        drawBot(c, p[0], p[1] - jump, i + 1, p[2], p[3], 1, false);
      });
      // 今の自分
      if (S.phase !== 'won') drawBot(c, S.me.x, S.me.y - jump, S.ghosts.length + 1, S.me.fx, S.me.fy, 1, S.phase !== 'won');
      // 待機中の案内
      if (S.phase === 'ready') {
        c.fillStyle = 'rgba(20,16,50,.6)'; c.fillRect(60, 455, 300, 40);
        E.outlined(c, T({ ja: 'なぞるとスタート（' + (S.ghosts.length + 1) + '人目）', en: 'Drag to start (self #' + (S.ghosts.length + 1) + ')' }), 210, 476, 17, '#ffd166');
      }
      // 残り時間のリング（自分の上）
      if (S.phase === 'run') {
        var k = 1 - S.step / NSTEP; c.strokeStyle = k < 0.25 ? '#ff6b6b' : '#7048e8'; c.lineWidth = 4; c.beginPath(); c.arc(S.me.x, S.me.y, R + 7, -Math.PI / 2, -Math.PI / 2 + k * 6.283); c.stroke();
      }
      // 下のボタン
      c.fillStyle = '#1f2a44'; c.fillRect(0, 646, E.W, 74);
      button(c, BTN_UNDO, T({ ja: '↶ 1人前に戻す', en: '↶ Undo self' }), S.ghosts.length > 0, S.btn === 'undo');
      button(c, BTN_RETRY, T({ ja: '⟲ この回をやり直す', en: '⟲ Redo loop' }), true, S.btn === 'retry');
      E.outlined(c, (S.ghosts.length + 1) + '/' + MAXSELF, 210, 670, 20, '#fff');
      c.font = '700 11px system-ui'; c.fillStyle = 'rgba(255,255,255,.6)'; c.textAlign = 'center'; c.fillText(T({ ja: '人目', en: 'self' }), 210, 692);
    }
  });

  function button(c, b, label, on, pressed) {
    c.globalAlpha = on ? 1 : 0.4; c.fillStyle = pressed ? '#5f3dc4' : '#7048e8';
    c.beginPath(); if (c.roundRect) c.roundRect(b.x, b.y, b.w, b.h, 14); else c.rect(b.x, b.y, b.w, b.h); c.fill();
    c.fillStyle = '#fff'; c.font = '800 15px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(label, b.x + b.w / 2, b.y + b.h / 2 + 1); c.globalAlpha = 1;
  }
  function drawPlate(c, x, y, p, on, s) {
    c.save(); c.translate(x, y); c.scale(s, s);
    c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.ellipse(0, 3, 24, 16, 0, 0, 6.283); c.fill();
    c.fillStyle = on ? p.col : '#8d8a83'; c.beginPath(); c.ellipse(0, on ? 2 : 0, 21, 14, 0, 0, 6.283); c.fill();
    c.strokeStyle = p.col; c.lineWidth = 3; c.stroke();
    if (on) { c.globalAlpha = 0.35 + 0.2 * Math.sin(E.t * 10); c.fillStyle = '#fff'; c.beginPath(); c.ellipse(0, 2, 14, 8, 0, 0, 6.283); c.fill(); c.globalAlpha = 1; }
    c.restore();
  }
  // 自分（丸いロボ）。n=何人目
  function drawBot(c, x, y, n, fx, fy, s, live) {
    var h = HUE[(n - 1) % 8], a = Math.atan2(fy || -1, fx || 0);
    c.save(); c.translate(x, y); c.scale(s, s);
    c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(0, R - 2, R, 5, 0, 0, 6.283); c.fill();
    if (!live) c.globalAlpha = 0.82;
    c.fillStyle = 'hsl(' + h + ',75%,58%)'; c.beginPath(); c.arc(0, 0, R, 0, 6.283); c.fill();
    c.strokeStyle = live ? '#fff' : 'hsl(' + h + ',60%,35%)'; c.lineWidth = live ? 3 : 2; c.stroke();
    c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.arc(-4, -5, 5, 0, 6.283); c.fill();
    // 目（進む向き）
    var ex = Math.cos(a) * 5, ey = Math.sin(a) * 5;
    c.fillStyle = '#fff'; c.beginPath(); c.arc(ex - 3.5, ey - 1, 3.6, 0, 6.283); c.arc(ex + 3.5, ey - 1, 3.6, 0, 6.283); c.fill();
    c.fillStyle = '#212529'; c.beginPath(); c.arc(ex - 3.5 + Math.cos(a) * 1.3, ey - 1 + Math.sin(a) * 1.3, 1.8, 0, 6.283); c.arc(ex + 3.5 + Math.cos(a) * 1.3, ey - 1 + Math.sin(a) * 1.3, 1.8, 0, 6.283); c.fill();
    c.globalAlpha = 1;
    // 番号
    c.fillStyle = live ? '#ffd166' : 'rgba(30,20,60,.75)'; c.beginPath(); c.arc(R - 2, -R + 2, 7.5, 0, 6.283); c.fill();
    c.fillStyle = live ? '#3b2a00' : '#fff'; c.font = '900 10px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, R - 2, -R + 2.5);
    c.restore();
  }
})();
