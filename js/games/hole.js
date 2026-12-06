/* すいこみホール：指でなぞって穴を動かし、街のものを吸いこむ。吸いこむほど穴が大きくなり、もっと大きなものが入る。
   小さいもの（人・コーン）→ 木・車 → 家 → ビルの順に食べられるようになる。続けて吸いこむとコンボ。
   指の真下に穴を置くと見えなくなるので、指を動かした分だけ穴が動く（相対操作）。叩き台：まず1ステージ。 */
(function () {
  var T = function (o) { return E.T(o); };
  var TOP = 110, BOT = 712;            // 街の範囲（上下）
  var TIME = 40;                       // 制限時間
  var KINDS = {
    person: { r: 5, col: '#ffa94d', pts: 10 }, cone: { r: 6, col: '#ff6b6b', pts: 10 }, bush: { r: 10, col: '#51cf66', pts: 20 },
    bench: { r: 12, col: '#a47148', pts: 30 }, car: { r: 15, col: '#4dabf7', pts: 50 }, tree: { r: 18, col: '#2f9e44', pts: 60 },
    truck: { r: 24, col: '#f59f00', pts: 100 }, house: { r: 32, col: '#e8590c', pts: 200 }, tower: { r: 44, col: '#748ffc', pts: 400 }
  };
  var CAR_COLS = ['#4dabf7', '#ff6b6b', '#ffd43b', '#e9ecef', '#845ef7'];

  E.run({
    id: 'hole', emoji: '🕳️', STAGES: 1, tapStart: true,
    name: { ja: 'すいこみホール', en: 'Gulp Hole' },
    howto: { ja: '画面をなぞって穴を動かそう（指を動かした分だけ動きます）。<br>穴より小さいものは、上を通るだけで吸いこめる！ 吸いこむほど穴が大きくなって、車や家、ビルまで食べられるように。<br>時間内に街の8割を吸いこめばクリア！',
             en: 'Drag anywhere to move the hole (it moves as much as your finger does).<br>Anything smaller than the hole falls in when you pass over it. The more you swallow, the bigger you get — cars, houses, even towers!<br>Swallow 80% of the city before time runs out!' },
    goalText: function () { return T({ ja: '40秒で街の8割を吸いこもう！', en: 'Swallow 80% of the city in 40 seconds!' }); },
    progress: function (E) { var v = this.eaten / (this.total * 0.8); return { v: Math.min(1, v), text: T({ ja: '残り ' + Math.ceil(this.time) + '秒', en: Math.ceil(this.time) + 's left' }) }; },
    hudRight: function (c, E, x, y) { E.outlined(c, Math.floor(this.eaten / this.total * 100) + '%', x, y + 4, 20, '#7ef0c6', 'right'); },
    init: function () {},
    setupStage: function (E) {
      var s = this; s.objs = []; s.falling = []; s.time = TIME; s.combo = 0; s.comboT = 0; s.hx = E.W / 2; s.hy = 560; s.hr = 15; s.tr = 15; s.drag = null; s.eaten = 0; s.total = 0; s.won = false;
      // 道（格子）とブロックに街を並べる
      s.roadsX = [70, 210, 350]; s.roadsY = [200, 360, 520, 680];
      function add(kind, x, y, extra) { var k = KINDS[kind], o = { kind: kind, x: x, y: y, r: k.r, rot: extra && extra.rot || 0, col: extra && extra.col || k.col }; s.objs.push(o); s.total += k.r * k.r; return o; }
      function free(x, y, r) { return s.objs.every(function (o) { return Math.hypot(o.x - x, o.y - y) > o.r + r + 3; }); }
      // 大きいもの：ブロックの中に家とビル
      var blocks = [];
      for (var bx = 0; bx < 2; bx++) for (var by = 0; by < 3; by++) blocks.push({ x0: 70 + bx * 140 + 14, x1: 210 + bx * 140 - 14, y0: 200 + by * 160 + 14, y1: 360 + by * 160 - 14 });
      blocks.forEach(function (b, i) {
        var cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
        if (i === 0 || i === 5) add('tower', cx, cy);
        else { add('house', cx - 26, cy - 24); add('house', cx + 26, cy + 26); }
        for (var n = 0; n < 40; n++) { var kd = E.pick(['tree', 'bush', 'bush', 'bench', 'person']), r = KINDS[kd].r, x = E.rnd(b.x0 + r, b.x1 - r), y = E.rnd(b.y0 + r, b.y1 - r); if (free(x, y, r)) add(kd, x, y); }
      });
      // 端の帯（左右の外側）と上下
      for (var n = 0; n < 80; n++) { var kd = E.pick(['person', 'cone', 'bush', 'person', 'tree']), r = KINDS[kd].r, x = E.pick([E.rnd(8 + r, 56 - r), E.rnd(364 + r, 412 - r), E.rnd(8, 412)]), y = E.rnd(TOP + 10 + r, BOT - r); if (free(x, y, r) && (x < 58 || x > 362 || y < 190 || y > 690)) add(kd, x, y); }
      // 道の上：車・トラック・コーン・人
      s.roadsY.forEach(function (ry) { for (var x = 20; x < 410; x += E.rnd(34, 60)) { var kd = Math.random() < 0.15 ? 'truck' : Math.random() < 0.7 ? 'car' : 'cone'; if (free(x, ry, KINDS[kd].r)) add(kd, x, ry + E.rnd(-6, 6), { rot: 0, col: E.pick(CAR_COLS) }); } });
      s.roadsX.forEach(function (rx) { for (var y = TOP + 20; y < BOT; y += E.rnd(36, 64)) { var kd = Math.random() < 0.7 ? 'car' : 'person'; if (free(rx, y, KINDS[kd].r)) add(kd, rx + E.rnd(-6, 6), y, { rot: Math.PI / 2, col: E.pick(CAR_COLS) }); } });
      // スタート地点の近くは小さいものだけ
      s.objs = s.objs.filter(function (o) { return !(Math.hypot(o.x - s.hx, o.y - s.hy) < 30 && o.r > 6); });
      s.total = s.objs.reduce(function (a, o) { return a + o.r * o.r; }, 0);
      s.objs.sort(function (a, b) { return a.r - b.r; }); // 大きいものを上に描く
    },
    onDown: function (x, y) { this.drag = { x: x, y: y, hx: this.hx, hy: this.hy }; },
    onUp: function () { this.drag = null; },
    update: function (dt, E) {
      var s = this, i;
      s.time -= dt; if (s.comboT > 0) { s.comboT -= dt; if (s.comboT <= 0) s.combo = 0; }
      // 穴を動かす（指の動いた分 × 1.4）
      if (E.down && s.drag) { s.hx = s.drag.hx + (E.px - s.drag.x) * 1.4; s.hy = s.drag.hy + (E.py - s.drag.y) * 1.4; }
      else if (!E.down) s.drag = null;
      s.hx = Math.max(s.hr * 0.6, Math.min(E.W - s.hr * 0.6, s.hx)); s.hy = Math.max(TOP + s.hr * 0.6, Math.min(BOT - s.hr * 0.6, s.hy));
      if (s.drag && (s.hx <= s.hr * 0.6 || s.hx >= E.W - s.hr * 0.6 || s.hy <= TOP + s.hr * 0.6 || s.hy >= BOT - s.hr * 0.6)) s.drag = { x: E.px, y: E.py, hx: s.hx, hy: s.hy }; // 端で止まったら基準を取り直す
      s.hr += (s.tr - s.hr) * Math.min(1, dt * 5);
      // 吸いこみ：穴より小さく、中心が穴の中に入ったもの
      for (i = s.objs.length - 1; i >= 0; i--) {
        var o = s.objs[i], d = Math.hypot(o.x - s.hx, o.y - s.hy);
        if (o.r < s.hr * 0.92 && d < s.hr - o.r * 0.35) {
          s.objs.splice(i, 1); s.falling.push({ o: o, t: 0, sx: o.x - s.hx, sy: o.y - s.hy });
          s.combo++; s.comboT = 0.7; s.eaten += o.r * o.r;
          s.tr = Math.min(120, Math.sqrt(s.tr * s.tr + o.r * o.r * 0.1));
          var pts = KINDS[o.kind].pts * (1 + Math.floor(s.combo / 10)); E.addScore(pts, true);
          E.pop(Math.min(30, s.combo)); if (o.r >= 24) { E.shake(o.r / 4); E.sfx(120, 0.25, 'sawtooth', 0.05, 0.5); E.text(o.x, o.y - 20, '+' + pts, '#ffd43b', 24); E.burst(o.x, o.y, o.col, 16, 200, 4); }
          if (s.combo % 10 === 0) E.text(s.hx, s.hy - s.hr - 20, s.combo + ' COMBO!', '#ff8ad8', 22);
        } else if (o.r >= s.hr * 0.92 && d < s.hr + o.r * 0.2 && d < o.r + s.hr) { o.wob = 0.3; } // 大きすぎるものはぐらぐら揺れる
        if (o.wob > 0) o.wob -= dt;
      }
      // 落ちていく演出
      for (i = s.falling.length - 1; i >= 0; i--) { var f = s.falling[i]; f.t += dt / 0.45; if (f.t >= 1) s.falling.splice(i, 1); }
      // クリア／時間切れ
      if (s.eaten >= s.total * 0.8 && !s.won) { s.won = true; var r = s.time > 15 ? 3 : s.time > 6 ? 2 : 1; E.text(E.W / 2, 330, T({ ja: '街を飲みこんだ！', en: 'CITY SWALLOWED!' }), '#ffd43b', 34); return E.stageClear(Math.ceil(s.time) * 50, r); }
      if (s.time <= 0) { s.time = 0; E.text(E.W / 2, 330, T({ ja: '時間切れ', en: 'TIME UP' }), '#fff', 34); return E.die({ x: s.hx, y: s.hy, color: '#495057', soft: true }); }
    },
    drawObj: function (c, o, sc) {
      var r = o.r * (sc || 1), k = o.kind;
      c.save(); c.translate(o.x, o.y); if (o.wob > 0) c.rotate(Math.sin(E.t * 40) * 0.08);
      c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(r * 0.25, r * 0.3, r, r * 0.8, 0, 0, 6.283); c.fill();
      if (k === 'person') { c.fillStyle = o.col; c.beginPath(); c.arc(0, 1, r * 0.8, 0, 6.283); c.fill(); c.fillStyle = '#ffe0bd'; c.beginPath(); c.arc(0, -r * 0.4, r * 0.55, 0, 6.283); c.fill(); }
      else if (k === 'cone') { c.fillStyle = '#ff6b6b'; c.beginPath(); c.moveTo(0, -r); c.lineTo(r * 0.8, r * 0.8); c.lineTo(-r * 0.8, r * 0.8); c.closePath(); c.fill(); c.fillStyle = '#fff'; c.fillRect(-r * 0.4, 0, r * 0.8, r * 0.25); }
      else if (k === 'bush' || k === 'tree') { c.fillStyle = k === 'tree' ? '#2b8a3e' : '#40c057'; c.beginPath(); c.arc(0, 0, r, 0, 6.283); c.fill(); c.fillStyle = 'rgba(255,255,255,.18)'; c.beginPath(); c.arc(-r * 0.3, -r * 0.3, r * 0.5, 0, 6.283); c.fill(); if (k === 'tree') { c.fillStyle = '#37b24d'; c.beginPath(); c.arc(r * 0.25, r * 0.2, r * 0.55, 0, 6.283); c.fill(); } }
      else if (k === 'bench') { c.fillStyle = '#a47148'; c.fillRect(-r, -r * 0.35, r * 2, r * 0.7); c.fillStyle = '#7f5539'; c.fillRect(-r, -r * 0.05, r * 2, r * 0.12); }
      else if (k === 'car' || k === 'truck') { c.rotate(o.rot); var L = r * 1.0, Wd = r * 0.6; c.fillStyle = o.col; c.beginPath(); c.roundRect ? c.roundRect(-L, -Wd, L * 2, Wd * 2, 4) : c.rect(-L, -Wd, L * 2, Wd * 2); c.fill(); c.fillStyle = 'rgba(20,30,50,.75)'; c.fillRect(k === 'truck' ? L * 0.35 : -L * 0.2, -Wd * 0.75, L * 0.5, Wd * 1.5); if (k === 'truck') { c.fillStyle = '#dee2e6'; c.fillRect(-L, -Wd, L * 1.25, Wd * 2); } }
      else if (k === 'house') { c.fillStyle = '#f1e3c8'; c.fillRect(-r * 0.8, -r * 0.8, r * 1.6, r * 1.6); c.fillStyle = o.col; c.beginPath(); c.moveTo(-r * 0.9, -r * 0.1); c.lineTo(0, -r * 0.9); c.lineTo(r * 0.9, -r * 0.1); c.lineTo(r * 0.9, r * 0.1); c.lineTo(0, -r * 0.6); c.lineTo(-r * 0.9, r * 0.1); c.closePath(); c.fill(); c.fillRect(-r * 0.8, -r * 0.05, r * 1.6, r * 0.1); c.fillStyle = '#74c0fc'; c.fillRect(-r * 0.5, r * 0.2, r * 0.35, r * 0.3); c.fillRect(r * 0.15, r * 0.2, r * 0.35, r * 0.3); }
      else if (k === 'tower') { c.fillStyle = '#5c7cfa'; c.fillRect(-r * 0.75, -r * 0.75, r * 1.5, r * 1.5); c.fillStyle = '#bac8ff'; for (var a = 0; a < 4; a++) for (var b = 0; b < 4; b++) c.fillRect(-r * 0.6 + a * r * 0.34, -r * 0.6 + b * r * 0.34, r * 0.2, r * 0.2); c.fillStyle = '#364fc7'; c.fillRect(-r * 0.75, -r * 0.75, r * 1.5, r * 0.12); }
      c.restore();
    },
    draw: function (c, E) {
      var s = this, W = E.W, i;
      c.fillStyle = '#8fd18f'; c.fillRect(0, 0, W, E.H);
      if (!s.objs) return;
      // 道
      c.fillStyle = '#5f6670'; s.roadsY.forEach(function (y) { c.fillRect(0, y - 14, W, 28); }); s.roadsX.forEach(function (x) { c.fillRect(x - 14, TOP, 28, BOT - TOP); });
      c.fillStyle = '#f8f9fa'; s.roadsY.forEach(function (y) { for (var x = 0; x < W; x += 26) c.fillRect(x, y - 1.5, 13, 3); }); s.roadsX.forEach(function (x) { for (var y = TOP; y < BOT; y += 26) c.fillRect(x - 1.5, y, 3, 13); });
      // 穴（もののの下に描く）
      var g = c.createRadialGradient(s.hx, s.hy, s.hr * 0.2, s.hx, s.hy, s.hr); g.addColorStop(0, '#000'); g.addColorStop(0.8, '#14101f'); g.addColorStop(1, '#3b2f5c');
      c.fillStyle = g; c.beginPath(); c.arc(s.hx, s.hy, s.hr, 0, 6.283); c.fill();
      c.strokeStyle = 'rgba(180,140,255,' + (0.5 + 0.3 * Math.sin(E.t * 6)) + ')'; c.lineWidth = 3; c.beginPath(); c.arc(s.hx, s.hy, s.hr + 1.5, 0, 6.283); c.stroke();
      // 落ちていくもの（穴の中へ小さく回りながら）
      s.falling.forEach(function (f) { var k = f.t, o = f.o; c.save(); c.beginPath(); c.arc(s.hx, s.hy, s.hr, 0, 6.283); c.clip(); c.globalAlpha = 1 - k * 0.6; var ox = o.x, oy = o.y; o.x = s.hx + f.sx * (1 - k); o.y = s.hy + f.sy * (1 - k) + k * 6; c.translate(o.x, o.y); c.rotate(k * 3); c.translate(-o.x, -o.y); s.drawObj(c, o, 1 - k * 0.7); o.x = ox; o.y = oy; c.restore(); });
      // 街のもの（小さい順に、大きいものを上に）
      for (i = 0; i < s.objs.length; i++) s.drawObj(c, s.objs[i], 1);
      // 穴のサイズで食べられる目安
      E.outlined(c, s.combo >= 3 ? s.combo + ' COMBO' : '', s.hx, s.hy - s.hr - 12, 14, '#ff8ad8');
      if (E.state === 'play' && s.time > TIME - 4) E.outlined(c, T({ ja: 'なぞって穴を動かそう', en: 'Drag to move the hole' }), W / 2, 460, 18, '#fff');
    }
  });
})();
