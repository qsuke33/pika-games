/* すいこみホール：指でなぞって穴を動かし、街のものを吸いこむ。吸いこむほど穴が大きくなり、もっと大きなものが入る。
   グリグリ動かすだけで全部吸えないように：
   ・穴の速さに上限がある（大きくなると少し速くなる）
   ・ものは穴の上にしばらく乗せておかないと落ちない（穴に比べて大きいものほど時間がかかり、ぐらぐら傾く）
   ステージ：1 町 → 2 牧場（動物が逃げる）→ 3 夜の街（車が走る・爆弾を吸うと穴が縮む） */
(function () {
  var T = function (o) { return E.T(o); };
  var TOP = 110, BOT = 712;
  var GOAL = 0.7;
  var KINDS = {
    person: { r: 5, pts: 10 }, cone: { r: 6, pts: 10 }, chicken: { r: 6, pts: 15 }, bush: { r: 10, pts: 20 }, sheep: { r: 9, pts: 25 },
    bench: { r: 12, pts: 30 }, hay: { r: 13, pts: 40 }, car: { r: 15, pts: 50 }, cow: { r: 15, pts: 60 }, tree: { r: 18, pts: 60 },
    tractor: { r: 19, pts: 90 }, truck: { r: 24, pts: 100 }, silo: { r: 26, pts: 160 }, house: { r: 32, pts: 200 }, barn: { r: 36, pts: 250 }, tower: { r: 44, pts: 400 },
    bomb: { r: 9, pts: 0, bad: true }
  };
  // コンボのごほうび：10・20・30コンボでパワーアップ（5秒。次の段階に届くと延長。爆弾で解除）
  var PERKS = [null,
    { ja: 'スピードUP', en: 'SPEED UP', col: '#74c0fc' },
    { ja: 'すいよせ', en: 'MAGNET', col: '#b197fc' },
    { ja: 'でっかい穴', en: 'BIG HOLE', col: '#ffd43b' }];
  var PERK_T = 5;
  var CAR_COLS = ['#4dabf7', '#ff6b6b', '#ffd43b', '#e9ecef', '#845ef7'];
  var THEMES = [
    { name: { ja: '町', en: 'Town' }, time: 70, ground: '#8fd18f', road: '#5f6670' },
    { name: { ja: '牧場', en: 'Farm' }, time: 65, ground: '#a9d672', road: '#c9a36b' },
    { name: { ja: '夜の街', en: 'Night City' }, time: 75, ground: '#2f4a3a', road: '#2b2f36' }
  ];

  E.run({
    id: 'hole', emoji: '🕳️', STAGES: 3, tapStart: true,
    name: { ja: 'すいこみホール', en: 'Gulp Hole' },
    howto: { ja: '画面をなぞって穴を動かそう（指を動かした分だけ動きます）。<br>穴より小さいものの上でしばらく止まると、ぐらぐらしてから落ちる！ 吸いこむほど穴が大きくなって、車や家、ビルまで食べられるように。<br>コンボをつなぐとスピードUP・すいよせ・でっかい穴のパワーアップ！<br>時間内に7割を吸いこめばクリア！ 町・牧場・夜の街の3ステージ。',
             en: 'Drag anywhere to move the hole (it moves as much as your finger does).<br>Hover over anything smaller than the hole — it wobbles, then drops in! Grow bigger to swallow cars, houses, even towers.<br>Chain combos for Speed, Magnet and Big Hole power-ups!<br>Swallow 70% before time runs out — town, farm and night city.' },
    newItems: function (E) {
      var k = E.stage, out = [];
      if (k === 1) out.push({ text: T({ ja: '10・20・30コンボでパワーアップ！', en: 'Combo 10/20/30 = power-ups!' }), icon: function (c, x, y) { E.outlined(c, 'x10', x, y + 5, 14, '#ff8ad8'); } });
      if (k === 3) out.push({ text: T({ ja: '夜の街は車が走っている', en: 'Night traffic is on the move' }), icon: function (c, x, y) { E.G.drawKind(c, 'car', x, y, 13, 0, '#ff6b6b'); } });
      if (k === 2) out.push({ text: T({ ja: '動物は穴から逃げる！ 追いつめよう', en: 'Animals run from the hole — corner them!' }), icon: function (c, x, y) { E.G.drawKind(c, 'chicken', x, y, 9, 0, '#fff'); } },
                            { text: T({ ja: '爆弾を吸うと縮んで、時間も減る', en: 'Bombs shrink you and cost time' }), icon: function (c, x, y) { E.G.drawKind(c, 'bomb', x, y, 10, 0); } });
      return out;
    },
    goalText: function (E) { var th = THEMES[E.stage - 1]; return T(th.name) + T({ ja: 'を' + th.time + '秒で7割吸いこもう！', en: ': swallow 70% in ' + th.time + 's!' }); },
    progress: function () { return { v: Math.min(1, this.eaten / (this.total * GOAL)), text: T({ ja: '残り ' + Math.ceil(this.time) + '秒', en: Math.ceil(this.time) + 's left' }) }; },
    hudRight: function (c, E, x, y) { E.outlined(c, Math.floor(this.eaten / this.total * 100) + '%', x, y + 4, 20, '#7ef0c6', 'right'); },
    init: function () {},
    setupStage: function (E) {
      var s = this, k = E.stage; s.th = THEMES[k - 1];
      s.objs = []; s.falling = []; s.time = s.th.time; s.combo = 0; s.comboT = 0; s.hx = E.W / 2; s.hy = 600; s.tx = s.hx; s.ty = s.hy; s.hr = 15; s.tr = 15; s.drag = null; s.eaten = 0; s.total = 0; s.won = false; s.perk = 0; s.perkT = 0; s.bigK = 1;
      s.roadsX = []; s.roadsY = [];
      function add(kind, x, y, o) { var r = KINDS[kind].r, ob = { kind: kind, x: x, y: y, r: r, rot: 0, col: null, inT: 0, vx: 0, vy: 0, wt: 0 }; for (var key in o) ob[key] = o[key]; s.objs.push(ob); return ob; }
      function free(x, y, r) { return s.objs.every(function (o) { return Math.hypot(o.x - x, o.y - y) > o.r + r + 3; }); }
      function scatter(kind, n, x0, x1, y0, y1, o) { var r = KINDS[kind].r; for (var i = 0, tries = 0; i < n && tries < n * 30; tries++) { var x = E.rnd(x0 + r, x1 - r), y = E.rnd(y0 + r, y1 - r); if (free(x, y, r) && Math.hypot(x - s.hx, y - s.hy) > 40) { add(kind, x, y, o); i++; } } }
      if (k === 1 || k === 3) {
        s.roadsX = [70, 210, 350]; s.roadsY = [200, 360, 520, 680];
        var blocks = []; for (var bx = 0; bx < 2; bx++) for (var by = 0; by < 3; by++) blocks.push({ x0: 70 + bx * 140 + 14, x1: 210 + bx * 140 - 14, y0: 200 + by * 160 + 14, y1: 360 + by * 160 - 14 });
        blocks.forEach(function (b, i) {
          var cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
          if (i === 0 || i === 5) add('tower', cx, cy); else { add('house', cx - 26, cy - 24); add('house', cx + 26, cy + 26); }
          scatter('tree', 3, b.x0, b.x1, b.y0, b.y1); scatter('bush', 5, b.x0, b.x1, b.y0, b.y1); scatter('bench', 2, b.x0, b.x1, b.y0, b.y1); scatter('person', 6, b.x0, b.x1, b.y0, b.y1, { flee: k === 3 ? 45 : 0 });
        });
        scatter('person', 14, 0, 58, TOP, BOT, { flee: k === 3 ? 45 : 0 }); scatter('person', 14, 362, 420, TOP, BOT, { flee: k === 3 ? 45 : 0 }); scatter('cone', 10, 0, 420, TOP, 190); scatter('bush', 10, 0, 58, TOP, BOT); scatter('bush', 10, 362, 420, TOP, BOT);
        s.roadsY.forEach(function (ry) { for (var x = 20; x < 410; x += E.rnd(40, 70)) { var kd = Math.random() < 0.15 ? 'truck' : 'car'; if (free(x, ry, KINDS[kd].r)) add(kd, x, ry + (k === 3 ? (Math.random() < 0.5 ? -7 : 7) : E.rnd(-6, 6)), { col: E.pick(CAR_COLS), drive: k === 3 ? E.pick([-1, 1]) * E.rnd(30, 60) : 0, axis: 'x' }); } });
        s.roadsX.forEach(function (rx) { for (var y = TOP + 20; y < BOT; y += E.rnd(44, 70)) { if (free(rx, y, 15)) add('car', rx + (k === 3 ? (Math.random() < 0.5 ? -7 : 7) : E.rnd(-6, 6)), y, { rot: Math.PI / 2, col: E.pick(CAR_COLS), drive: k === 3 ? E.pick([-1, 1]) * E.rnd(30, 60) : 0, axis: 'y' }); } });
        s.objs.forEach(function (o) { if (o.drive) o.rot = o.axis === 'x' ? (o.drive > 0 ? 0 : Math.PI) : (o.drive > 0 ? Math.PI / 2 : -Math.PI / 2); });
        if (k === 3) scatter('bomb', 4, 0, 420, TOP + 60, BOT - 40);
      } else {
        // 牧場：大きいもの → 中くらい → 動物
        add('barn', 110, 230); add('barn', 300, 520); add('silo', 330, 210); add('silo', 80, 560);
        scatter('tractor', 3, 0, 420, TOP, BOT); scatter('tree', 9, 0, 420, TOP, BOT); scatter('hay', 9, 0, 420, TOP, BOT);
        scatter('cow', 9, 0, 420, TOP, BOT, { flee: 18 }); scatter('bush', 14, 0, 420, TOP, BOT); scatter('sheep', 16, 0, 420, TOP, BOT, { flee: 30 });
        scatter('chicken', 30, 0, 420, TOP, BOT, { flee: 42 }); scatter('person', 6, 0, 420, TOP, BOT, { flee: 30 }); scatter('bomb', 3, 0, 420, TOP + 60, BOT - 60);
      }
      s.total = s.objs.reduce(function (a, o) { return a + (KINDS[o.kind].bad ? 0 : o.r * o.r); }, 0);
      s.objs.sort(function (a, b) { return a.r - b.r; });
    },
    onDown: function (x, y) { this.drag = { x: x, y: y, tx: this.tx, ty: this.ty }; },
    onUp: function () { this.drag = null; },
    vmax: function () { return (260 + this.hr * 2) * (this.perk >= 1 ? 1.2 : 1); },
    update: function (dt, E) {
      var s = this, i, W = E.W;
      s.time -= dt; if (s.comboT > 0) { s.comboT -= dt; if (s.comboT <= 0) s.combo = 0; }
      if (s.perkT > 0) { s.perkT -= dt; if (s.perkT <= 0) { s.perk = 0; E.text(s.hx, s.hy - s.hr - 24, T({ ja: 'パワーアップ終了', en: 'Power-up over' }), '#ced4da', 16); } }
      s.bigK += ((s.perk >= 3 ? 1.15 : 1) - s.bigK) * Math.min(1, dt * 4);
      // 指の動き → 目標地点。穴は目標へ、上限の速さで向かう
      if (E.down && s.drag) { s.tx = s.drag.tx + (E.px - s.drag.x) * 1.4; s.ty = s.drag.ty + (E.py - s.drag.y) * 1.4; } else if (!E.down) s.drag = null;
      var m = s.hr * 0.6; var ctx2 = Math.max(m, Math.min(W - m, s.tx)), cty = Math.max(TOP + m, Math.min(BOT - m, s.ty));
      if (s.drag && (ctx2 !== s.tx || cty !== s.ty)) { s.drag = { x: E.px, y: E.py, tx: ctx2, ty: cty }; } s.tx = ctx2; s.ty = cty;
      var dx = s.tx - s.hx, dy = s.ty - s.hy, d = Math.hypot(dx, dy), step = s.vmax() * dt;
      if (d > step) { s.hx += dx / d * step; s.hy += dy / d * step; } else { s.hx = s.tx; s.hy = s.ty; }
      s.hr += (s.tr - s.hr) * Math.min(1, dt * 5);
      var HR = s.hr * s.bigK; s.HR = HR;
      for (i = s.objs.length - 1; i >= 0; i--) {
        var o = s.objs[i], dd = Math.hypot(o.x - s.hx, o.y - s.hy), edible = o.r < HR * 0.92;
        // 動くもの：逃げる動物・人、走る車
        if (o.flee) {
          if (edible && dd < HR + 60) { var ax = (o.x - s.hx) / (dd || 1), ay = (o.y - s.hy) / (dd || 1); o.vx = ax * o.flee * 1.3; o.vy = ay * o.flee * 1.3; }
          else { o.wt -= dt; if (o.wt <= 0) { o.wt = E.rnd(0.8, 2.5); var a = Math.random() * 6.283, v = Math.random() < 0.4 ? 0 : o.flee * 0.35; o.vx = Math.cos(a) * v; o.vy = Math.sin(a) * v; } }
          if (o.inT > 0) { o.vx *= 0.3; o.vy *= 0.3; } // 穴のふちでは足がすべって逃げにくい
          o.x = Math.max(o.r, Math.min(W - o.r, o.x + o.vx * dt)); o.y = Math.max(TOP + o.r, Math.min(BOT - o.r, o.y + o.vy * dt));
        }
        if (o.drive && o.inT <= 0) { if (o.axis === 'x') { o.x += o.drive * dt; if (o.x > W + 30) o.x = -30; if (o.x < -30) o.x = W + 30; } else { o.y += o.drive * dt; if (o.y > BOT + 20) o.y = TOP - 20; if (o.y < TOP - 20) o.y = BOT + 20; } }
        // すいよせ：近くの小さいものを穴へ引きよせる
        if (s.perk >= 2 && edible && dd < HR + 45 && dd > 1) { var pull = 90 * dt; o.x -= (o.x - s.hx) / dd * pull; o.y -= (o.y - s.hy) / dd * pull; }
        // 穴の上にしばらく乗ると落ちる
        var over = edible && dd < HR - o.r * 0.3;
        if (over) o.inT += dt; else o.inT = Math.max(0, o.inT - dt * 1.5);
        var need = (0.02 + 1.0 * Math.pow(o.r / HR, 3)) * (s.perk >= 2 ? 0.6 : 1);
        if (over && o.inT >= need) { s.objs.splice(i, 1); s.swallow(E, o); }
        else if (!edible && dd < HR + o.r * 0.3 && dd < o.r + HR) o.wob = 0.3;
        if (o.wob > 0) o.wob -= dt;
      }
      for (i = s.falling.length - 1; i >= 0; i--) { var f = s.falling[i]; f.t += dt / 0.45; if (f.t >= 1) s.falling.splice(i, 1); }
      if (E.state !== 'play') return;
      if (s.eaten >= s.total * GOAL && !s.won) { s.won = true; var r = s.time > s.th.time * 0.35 ? 3 : s.time > s.th.time * 0.15 ? 2 : 1; E.text(W / 2, 330, T(s.th.name) + T({ ja: 'を飲みこんだ！', en: ' SWALLOWED!' }), '#ffd43b', 32); return E.stageClear(Math.ceil(s.time) * 50, r); }
      if (s.time <= 0) { s.time = 0; E.text(W / 2, 330, T({ ja: '時間切れ', en: 'TIME UP' }), '#fff', 34); return E.die({ x: s.hx, y: s.hy, color: '#495057', soft: true }); }
    },
    swallow: function (E, o) {
      var s = this; s.falling.push({ o: o, t: 0, sx: o.x - s.hx, sy: o.y - s.hy });
      if (KINDS[o.kind].bad) { // 爆弾：穴が縮んで時間も減る
        s.tr = Math.max(15, s.tr * 0.92); s.time = Math.max(0.5, s.time - 3); s.combo = 0; s.perk = 0; s.perkT = 0;
        E.boom(0.45); E.shake(14); E.flash('#ff922b', 0.35); E.ring(s.hx, s.hy, '#ff922b', 100); E.burst(s.hx, s.hy, '#ffd43b', 30, 320, 4);
        E.text(s.hx, s.hy - s.hr - 30, T({ ja: 'ドカン！ 穴が縮んだ -3秒', en: 'BOOM! Shrunk  -3s' }), '#ff922b', 22); return;
      }
      s.combo++; s.comboT = 0.9; s.eaten += o.r * o.r;
      s.tr = Math.min(120, Math.sqrt(s.tr * s.tr + o.r * o.r * 0.15));
      var pts = KINDS[o.kind].pts * (1 + Math.floor(s.combo / 10)); E.addScore(pts, true);
      E.pop(Math.min(30, s.combo));
      if (o.r >= 24) { E.shake(o.r / 4); E.sfx(120, 0.25, 'sawtooth', 0.05, 0.5); E.text(o.x, o.y - 20, '+' + pts, '#ffd43b', 24); E.burst(o.x, o.y, '#ffd43b', 16, 200, 4); }
      if (s.combo % 10 === 0) {
        var lv = Math.min(3, s.combo / 10);
        if (lv > s.perk) { s.perk = lv; var pk = PERKS[lv]; E.text(s.hx, s.hy - s.hr - 26, s.combo + ' COMBO! ' + T(pk), pk.col, 22); E.ring(s.hx, s.hy, pk.col, 90); E.sfx(660 + lv * 110, 0.2, 'square', 0.05); E.sfx(880 + lv * 110, 0.25, 'square', 0.05, 0, 0.1); }
        else E.text(s.hx, s.hy - s.hr - 20, s.combo + ' COMBO!', '#ff8ad8', 22);
        s.perkT = PERK_T;
      }
    },
    // ものの絵（中心・半径）
    drawKind: function (c, k, x, y, r, rot, col, night) {
      c.save(); c.translate(x, y);
      c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(r * 0.25, r * 0.3, r, r * 0.8, 0, 0, 6.283); c.fill();
      if (k === 'person') { c.fillStyle = col || '#ffa94d'; c.beginPath(); c.arc(0, 1, r * 0.8, 0, 6.283); c.fill(); c.fillStyle = '#ffe0bd'; c.beginPath(); c.arc(0, -r * 0.4, r * 0.55, 0, 6.283); c.fill(); }
      else if (k === 'cone') { c.fillStyle = '#ff6b6b'; c.beginPath(); c.moveTo(0, -r); c.lineTo(r * 0.8, r * 0.8); c.lineTo(-r * 0.8, r * 0.8); c.closePath(); c.fill(); c.fillStyle = '#fff'; c.fillRect(-r * 0.4, 0, r * 0.8, r * 0.25); }
      else if (k === 'chicken') { c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, r * 0.85, 0, 6.283); c.fill(); c.fillStyle = '#e03131'; c.beginPath(); c.arc(r * 0.3, -r * 0.6, r * 0.3, 0, 6.283); c.fill(); c.fillStyle = '#fab005'; c.beginPath(); c.moveTo(r * 0.8, -r * 0.1); c.lineTo(r * 1.3, r * 0.05); c.lineTo(r * 0.8, r * 0.25); c.fill(); }
      else if (k === 'sheep') { c.fillStyle = '#f8f9fa'; for (var q = 0; q < 6; q++) { var a = q / 6 * 6.283; c.beginPath(); c.arc(Math.cos(a) * r * 0.45, Math.sin(a) * r * 0.45, r * 0.5, 0, 6.283); c.fill(); } c.fillStyle = '#343a40'; c.beginPath(); c.arc(r * 0.75, 0, r * 0.35, 0, 6.283); c.fill(); }
      else if (k === 'cow') { c.fillStyle = '#f8f9fa'; c.beginPath(); c.ellipse(0, 0, r, r * 0.65, 0, 0, 6.283); c.fill(); c.fillStyle = '#212529'; c.beginPath(); c.arc(-r * 0.3, -r * 0.15, r * 0.3, 0, 6.283); c.arc(r * 0.35, r * 0.25, r * 0.22, 0, 6.283); c.fill(); c.fillStyle = '#ffc9c9'; c.beginPath(); c.arc(r * 1.0, 0, r * 0.32, 0, 6.283); c.fill(); }
      else if (k === 'bush' || k === 'tree') { c.fillStyle = night ? '#1e5631' : k === 'tree' ? '#2b8a3e' : '#40c057'; c.beginPath(); c.arc(0, 0, r, 0, 6.283); c.fill(); c.fillStyle = 'rgba(255,255,255,.15)'; c.beginPath(); c.arc(-r * 0.3, -r * 0.3, r * 0.5, 0, 6.283); c.fill(); }
      else if (k === 'hay') { c.fillStyle = '#f2c94c'; c.beginPath(); c.arc(0, 0, r, 0, 6.283); c.fill(); c.strokeStyle = '#c99a2e'; c.lineWidth = 1.5; c.beginPath(); c.arc(0, 0, r * 0.6, 0, 6.283); c.stroke(); c.beginPath(); c.arc(0, 0, r * 0.25, 0, 6.283); c.stroke(); }
      else if (k === 'bench') { c.fillStyle = '#a47148'; c.fillRect(-r, -r * 0.35, r * 2, r * 0.7); c.fillStyle = '#7f5539'; c.fillRect(-r, -r * 0.05, r * 2, r * 0.12); }
      else if (k === 'car' || k === 'truck' || k === 'tractor') {
        c.rotate(rot || 0); var L = r, Wd = r * 0.6;
        if (k === 'tractor') { c.fillStyle = '#2b8a3e'; c.fillRect(-L * 0.7, -Wd * 0.8, L * 1.5, Wd * 1.6); c.fillStyle = '#212529'; c.fillRect(-L, -Wd * 1.1, L * 0.6, Wd * 0.5); c.fillRect(-L, Wd * 0.6, L * 0.6, Wd * 0.5); c.fillStyle = '#fab005'; c.fillRect(L * 0.1, -Wd * 0.5, L * 0.5, Wd); }
        else { c.fillStyle = col || '#4dabf7'; c.beginPath(); c.roundRect ? c.roundRect(-L, -Wd, L * 2, Wd * 2, 4) : c.rect(-L, -Wd, L * 2, Wd * 2); c.fill(); c.fillStyle = 'rgba(20,30,50,.75)'; c.fillRect(k === 'truck' ? L * 0.35 : -L * 0.2, -Wd * 0.75, L * 0.5, Wd * 1.5); if (k === 'truck') { c.fillStyle = '#dee2e6'; c.fillRect(-L, -Wd, L * 1.25, Wd * 2); } if (night) { c.fillStyle = 'rgba(255,240,170,.5)'; c.beginPath(); c.moveTo(L, -Wd * 0.6); c.lineTo(L * 2.6, -Wd * 1.6); c.lineTo(L * 2.6, Wd * 1.6); c.lineTo(L, Wd * 0.6); c.fill(); } }
      }
      else if (k === 'house') { c.fillStyle = night ? '#5c4b3a' : '#f1e3c8'; c.fillRect(-r * 0.8, -r * 0.8, r * 1.6, r * 1.6); c.fillStyle = '#e8590c'; c.beginPath(); c.moveTo(-r * 0.9, -r * 0.1); c.lineTo(0, -r * 0.9); c.lineTo(r * 0.9, -r * 0.1); c.lineTo(r * 0.9, r * 0.1); c.lineTo(0, -r * 0.6); c.lineTo(-r * 0.9, r * 0.1); c.closePath(); c.fill(); c.fillStyle = night ? '#ffe066' : '#74c0fc'; c.fillRect(-r * 0.5, r * 0.2, r * 0.35, r * 0.3); c.fillRect(r * 0.15, r * 0.2, r * 0.35, r * 0.3); }
      else if (k === 'barn') { c.fillStyle = '#c92a2a'; c.fillRect(-r * 0.8, -r * 0.7, r * 1.6, r * 1.4); c.fillStyle = '#f8f9fa'; c.fillRect(-r * 0.8, -r * 0.7, r * 1.6, r * 0.12); c.strokeStyle = '#f8f9fa'; c.lineWidth = 3; c.strokeRect(-r * 0.3, -r * 0.1, r * 0.6, r * 0.8); c.beginPath(); c.moveTo(-r * 0.3, -r * 0.1); c.lineTo(r * 0.3, r * 0.7); c.moveTo(r * 0.3, -r * 0.1); c.lineTo(-r * 0.3, r * 0.7); c.stroke(); }
      else if (k === 'silo') { c.fillStyle = '#ced4da'; c.beginPath(); c.arc(0, 0, r * 0.9, 0, 6.283); c.fill(); c.strokeStyle = '#868e96'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, r * 0.6, 0, 6.283); c.stroke(); c.beginPath(); c.arc(0, 0, r * 0.3, 0, 6.283); c.stroke(); }
      else if (k === 'tower') { c.fillStyle = night ? '#364fc7' : '#5c7cfa'; c.fillRect(-r * 0.75, -r * 0.75, r * 1.5, r * 1.5); for (var a2 = 0; a2 < 4; a2++) for (var b2 = 0; b2 < 4; b2++) { c.fillStyle = night ? ((a2 * 7 + b2 * 3) % 4 ? '#ffe066' : '#1c2a6b') : '#bac8ff'; c.fillRect(-r * 0.6 + a2 * r * 0.34, -r * 0.6 + b2 * r * 0.34, r * 0.2, r * 0.2); } }
      else if (k === 'bomb') { c.fillStyle = '#212529'; c.beginPath(); c.arc(0, 0, r, 0, 6.283); c.fill(); c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.arc(-r * 0.35, -r * 0.35, r * 0.3, 0, 6.283); c.fill(); c.fillStyle = Math.sin(E.t * 20) > 0 ? '#ffd43b' : '#ff6b6b'; c.beginPath(); c.arc(r * 0.7, -r * 0.9, r * 0.35, 0, 6.283); c.fill(); }
      c.restore();
    },
    drawObj: function (c, o, sc) {
      var s = this, x = o.x, y = o.y, rot = o.rot;
      if (o.inT > 0 && s.hr) { // 穴に引っぱられて、ぐらぐら傾く
        var hr2 = s.HR || s.hr, need = (0.02 + 1.0 * Math.pow(o.r / hr2, 3)) * (s.perk >= 2 ? 0.6 : 1), k = Math.min(1, o.inT / need), ang = Math.atan2(s.hy - o.y, s.hx - o.x);
        x += Math.cos(ang) * k * o.r * 0.3 + Math.sin(E.t * 50) * k * 1.5; y += Math.sin(ang) * k * o.r * 0.3; sc = (sc || 1) * (1 - k * 0.15);
      }
      if (o.wob > 0) x += Math.sin(E.t * 50) * 1.5;
      this.drawKind(c, o.kind, x, y, o.r * (sc || 1), rot, o.col, E.stage === 3);
    },
    draw: function (c, E) {
      var s = this, W = E.W, i;
      if (!s.objs) { c.fillStyle = '#8fd18f'; c.fillRect(0, 0, W, E.H); return; }
      var th = s.th; c.fillStyle = th.ground; c.fillRect(0, 0, W, E.H);
      if (E.stage === 2) { c.fillStyle = 'rgba(255,255,255,.08)'; for (i = 0; i < 12; i++) c.fillRect(0, TOP + i * 52, W, 26); c.strokeStyle = '#8d6e4a'; c.lineWidth = 3; c.strokeRect(10, TOP + 10, W - 20, BOT - TOP - 20); }
      c.fillStyle = th.road; s.roadsY.forEach(function (y) { c.fillRect(0, y - 14, W, 28); }); s.roadsX.forEach(function (x) { c.fillRect(x - 14, TOP, 28, BOT - TOP); });
      c.fillStyle = E.stage === 3 ? '#ffd43b' : '#f8f9fa'; s.roadsY.forEach(function (y) { for (var x = 0; x < W; x += 26) c.fillRect(x, y - 1.5, 13, 3); }); s.roadsX.forEach(function (x) { for (var y = TOP; y < BOT; y += 26) c.fillRect(x - 1.5, y, 3, 13); });
      if (E.stage === 3) { for (i = 0; i < 9; i++) { var lx = 30 + (i % 3) * 180, ly = 280 + Math.floor(i / 3) * 160; var lg = c.createRadialGradient(lx, ly, 2, lx, ly, 50); lg.addColorStop(0, 'rgba(255,230,150,.35)'); lg.addColorStop(1, 'rgba(255,230,150,0)'); c.fillStyle = lg; c.fillRect(lx - 50, ly - 50, 100, 100); } }
      // 穴
      var HR = s.HR || s.hr, pc = s.perk ? PERKS[s.perk].col : null;
      if (s.perk >= 2) { c.strokeStyle = 'rgba(177,151,252,.35)'; c.lineWidth = 2; c.setLineDash([3, 6]); c.beginPath(); c.arc(s.hx, s.hy, HR + 45 - (E.t * 60) % 45, 0, 6.283); c.stroke(); c.setLineDash([]); }
      var g = c.createRadialGradient(s.hx, s.hy, HR * 0.2, s.hx, s.hy, HR); g.addColorStop(0, '#000'); g.addColorStop(0.8, '#14101f'); g.addColorStop(1, '#3b2f5c');
      c.fillStyle = g; c.beginPath(); c.arc(s.hx, s.hy, HR, 0, 6.283); c.fill();
      c.strokeStyle = pc || ('rgba(180,140,255,' + (0.5 + 0.3 * Math.sin(E.t * 6)) + ')'); c.lineWidth = pc ? 4 : 3; c.beginPath(); c.arc(s.hx, s.hy, HR + 1.5, 0, 6.283); c.stroke();
      // 目標地点（指の行き先）
      if (Math.hypot(s.tx - s.hx, s.ty - s.hy) > 8) { c.strokeStyle = 'rgba(255,255,255,.35)'; c.setLineDash([4, 4]); c.lineWidth = 2; c.beginPath(); c.arc(s.tx, s.ty, Math.min(16, s.hr * 0.5), 0, 6.283); c.stroke(); c.setLineDash([]); }
      s.falling.forEach(function (f) { var k = f.t, o = f.o; c.save(); c.beginPath(); c.arc(s.hx, s.hy, HR, 0, 6.283); c.clip(); c.globalAlpha = 1 - k * 0.6; c.translate(s.hx + f.sx * (1 - k), s.hy + f.sy * (1 - k) + k * 6); c.rotate(k * 3); s.drawKind(c, o.kind, 0, 0, o.r * (1 - k * 0.7), o.rot, o.col, E.stage === 3); c.restore(); });
      for (i = 0; i < s.objs.length; i++) s.drawObj(c, s.objs[i], 1);
      if (E.stage === 3) { c.fillStyle = 'rgba(10,15,40,.25)'; c.fillRect(0, TOP, W, BOT - TOP); }
      if (s.combo >= 3) E.outlined(c, s.combo + ' COMBO', s.hx, s.hy - HR - 12, 14, '#ff8ad8');
      if (s.perk && E.state === 'play') { // パワーアップ中の表示（画面上）
        var names = []; for (var q = 1; q <= s.perk; q++) names.push(T(PERKS[q]));
        E.outlined(c, names.join(' + '), W / 2, TOP + 22, 15, pc);
        c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(W / 2 - 60, TOP + 30, 120, 5); c.fillStyle = pc; c.fillRect(W / 2 - 60, TOP + 30, 120 * Math.max(0, s.perkT / PERK_T), 5);
      }
      if (E.state === 'play' && s.time > s.th.time - 4 && E.stage === 1) { E.outlined(c, T({ ja: 'なぞって穴を動かそう', en: 'Drag to move the hole' }), W / 2, 440, 18, '#fff'); E.outlined(c, T({ ja: 'ものの上で少し止まると落ちる', en: 'Hover a moment to drop things in' }), W / 2, 466, 14, '#ffe066'); }
    }
  });
})();
