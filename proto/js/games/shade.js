/* ヒカゲ雲（試作・1面）
   日なたを歩くと溶けてしまう雪だるまの子どもたち。プレイヤーは空の雲を指で動かして「日かげ」を作る。
   雲の影は雲の真下（少し下）に落ちるので、指で子どもが隠れない。雲は風で少しずつ流される。
   子どもをタップすると「待て／歩け」を切りかえられる（木かげで待たせるのが作戦）。 */
(function () {
  var T = function (o) { return E.T(o); };
  var SH_DY = 86, SH_RX = 64, SH_RY = 44, WIND = 9, WALK = 27, DRAIN = 17, REGEN = 12;
  var IGLOO = { x: 210, y: 652 };
  var PATHS = [
    [[66, 120], [66, 290], [150, 370], [150, 520], [210, 640]],
    [[210, 120], [300, 220], [300, 410], [226, 520], [210, 640]],
    [[358, 120], [376, 300], [320, 460], [252, 566], [210, 640]]
  ];
  var TREES = [{ x: 112, y: 318, r: 40 }, { x: 330, y: 326, r: 40 }, { x: 186, y: 470, r: 36 }];
  var KIDS = [{ hat: '#e03131', scarf: '#ffd43b', delay: 0.8 }, { hat: '#1971c2', scarf: '#ff8787', delay: 6 }, { hat: '#2f9e44', scarf: '#74c0fc', delay: 11 }];
  var S;

  function pathLen(p) { var L = 0; for (var i = 1; i < p.length; i++) L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return L; }
  function pathAt(p, d) {
    for (var i = 1; i < p.length; i++) { var a = p[i - 1], b = p[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d <= l) return [a[0] + (b[0] - a[0]) * d / l, a[1] + (b[1] - a[1]) * d / l]; d -= l; }
    return p[p.length - 1];
  }
  function inShade(x, y) {
    for (var i = 0; i < S.clouds.length; i++) { var cl = S.clouds[i], dx = (x - cl.x) / SH_RX, dy = (y - (cl.y + SH_DY)) / SH_RY; if (dx * dx + dy * dy < 1) return true; }
    for (i = 0; i < TREES.length; i++) { var t = TREES[i]; if (Math.hypot(x - (t.x + 14), y - (t.y + 16)) < t.r * 1.05) return true; }
    return false;
  }
  function heat() { return S.time > 18 && S.time < 24 ? 1.8 : 1; }

  E.run({
    id: 'shade', emoji: '☁️', STAGES: 1, tapStart: true,
    name: { ja: 'ヒカゲ雲', en: 'Cloud Parasol' },
    howto: { ja: '雪だるまの子どもたちが、おうち（かまくら）へ歩いて帰ります。日なたにいると溶けてしまう！<br>雲を指で動かして、影で子どもたちを守ろう。雲の影は雲の少し下に落ちます。風で雲は流されるので注意。<br>子どもをタップすると「待て／歩け」を切りかえ。木かげで待たせるのが作戦。2人以上帰れたらクリア！',
             en: 'Little snow kids are walking home to their igloo, but sunlight melts them!<br>Drag the clouds so their shadows protect the kids. A shadow falls just below its cloud, and the wind keeps pushing clouds away.<br>Tap a kid to make them wait or walk — waiting in tree shade is a smart move. Get 2 or more home!' },
    newItems: function () {
      return [
        { text: T({ ja: '雲をドラッグ。影は雲の少し下にできる', en: 'Drag clouds. Shadows fall just below them' }), icon: function (c, x, y) { cloud(c, x, y, 0.32); } },
        { text: T({ ja: '子どもをタップで「待て／歩け」', en: 'Tap a kid: wait / walk' }), icon: function (c, x, y) { kid(c, x, y + 8, KIDS[0], 0.7, 100, false); } },
        { text: T({ ja: '途中で日差しが強くなる時間あり！', en: 'Watch out for a heat wave midway!' }), icon: function (c, x, y) { c.fillStyle = '#ffd43b'; c.beginPath(); c.arc(x, y, 9, 0, 6.283); c.fill(); } }
      ];
    },
    setup: function (E) { this.init(E); this.setupStage(E); },
    init: function () { S = {}; },
    setupStage: function () {
      S.time = 0; S.drag = null; S.ended = 0;
      S.clouds = [{ x: 90, y: 150 }, { x: 290, y: 150 }];
      S.kids = KIDS.map(function (k, i) { return { k: k, path: PATHS[i], len: pathLen(PATHS[i]), d: 0, hp: 100, wait: false, state: 'idle', t: 0, x: PATHS[i][0][0], y: PATHS[i][0][1] }; });
    },
    goalText: function () { return T({ ja: '雲の影で守って、2人以上おうちへ！', en: 'Shade them and get 2+ kids home!' }); },
    progress: function () {
      var h = S.kids.filter(function (k) { return k.state === 'home'; }).length;
      return { v: h / 3, text: T({ ja: 'おうち ' + h + '/3人', en: 'Home ' + h + '/3' }) };
    },
    hudRight: function (c, E, x, y) {
      S.kids.forEach(function (k, i) {
        var xx = x - 10 - (2 - i) * 26; c.save(); c.globalAlpha = k.state === 'melted' ? 0.3 : 1; kid(c, xx, y + 9, k.k, 0.42, k.state === 'melted' ? 30 : k.hp, false); c.restore();
        if (k.state === 'home') { c.fillStyle = '#7ef0c6'; c.beginPath(); c.arc(xx + 8, y - 8, 5, 0, 6.283); c.fill(); }
      });
    },
    onDown: function (x, y) {
      // 子どもをタップ → 待て／歩け
      for (var i = 0; i < S.kids.length; i++) {
        var k = S.kids[i]; if (k.state !== 'walk' && k.state !== 'idle') continue;
        if (Math.hypot(x - k.x, y - (k.y - 16)) < 28) { k.wait = !k.wait; E.sfx(k.wait ? 440 : 660, 0.08, 'triangle', 0.06, k.wait ? 0.7 : 1.4); E.text(k.x, k.y - 52, k.wait ? T({ ja: 'まって', en: 'WAIT' }) : T({ ja: 'すすめ', en: 'GO' }), k.wait ? '#ffd8a8' : '#b2f2bb', 18); return; }
      }
      // いちばん近い雲（本体か影）をつかむ
      var best = null, bd = 120;
      S.clouds.forEach(function (cl) { var d = Math.min(Math.hypot(x - cl.x, y - cl.y), Math.hypot(x - cl.x, y - cl.y - SH_DY) + 10); if (d < bd) { bd = d; best = cl; } });
      if (best) { S.drag = { cl: best, ox: best.x - x, oy: best.y - y, tx: best.x, ty: best.y }; }
    },
    onMove: function (x, y, E, hover) { if (hover || !S.drag) return; S.drag.tx = x + S.drag.ox; S.drag.ty = y + S.drag.oy; },
    onUp: function () { S.drag = null; },
    update: function (dt, E) {
      S.time += dt;
      // 雲：ドラッグ中は指に追従、離すと風で右へ流れる
      S.clouds.forEach(function (cl) {
        if (S.drag && S.drag.cl === cl) { cl.x += (S.drag.tx - cl.x) * Math.min(1, dt * 14); cl.y += (S.drag.ty - cl.y) * Math.min(1, dt * 14); }
        else { cl.x += WIND * (S.time > 18 && S.time < 24 ? 2 : 1) * dt; if (cl.x > 480) cl.x = -60; }
        cl.y = Math.max(100, Math.min(560, cl.y));
      });
      if (S.time > 17 && S.time < 17 + dt * 1.5) { E.text(210, 300, T({ ja: '日差しが強くなる！', en: 'HEAT WAVE!' }), '#ff922b', 28); E.flash('#fff3bf', 0.4); E.sfx(200, 0.5, 'sawtooth', 0.04, 2); }
      var alive = 0, home = 0, melted = 0;
      S.kids.forEach(function (k) {
        if (k.state === 'idle') { if (S.time >= k.k.delay) { k.state = 'walk'; E.sfx(600, 0.06, 'square', 0.04, 1.3); } }
        if (k.state === 'walk') {
          if (!k.wait) { k.d += WALK * dt; var p = pathAt(k.path, k.d); k.x = p[0]; k.y = p[1]; }
          var shade = inShade(k.x, k.y); k.shade = shade;
          if (shade) k.hp = Math.min(100, k.hp + REGEN * dt);
          else { k.hp -= DRAIN * heat() * dt; if (Math.random() < dt * 12) E.parts.push({ x: k.x + E.rnd(-8, 8), y: k.y - 20, vx: E.rnd(-10, 10), vy: 20, life: 0.6, max: 0.6, c: '#a5d8ff', s: 2.2, g: 0.6 }); }
          if (k.hp <= 0) { k.state = 'melted'; k.hp = 0; E.burst(k.x, k.y - 10, '#d0ebff', 30, 200, 4); E.burst(k.x, k.y, '#74c0fc', 16, 120, 3); E.sfx(300, 0.6, 'sine', 0.07, 0.3); E.text(k.x, k.y - 40, T({ ja: 'とけちゃった…', en: 'Melted…' }), '#a5d8ff', 20); E.shake(5); }
          if (k.d >= k.len) { k.state = 'home'; home; E.fanfare(false); E.burst(IGLOO.x, IGLOO.y - 20, '#fff', 30, 260, 4); E.burst(IGLOO.x, IGLOO.y - 20, k.k.scarf, 20, 220, 3); E.ring(IGLOO.x, IGLOO.y - 20, '#7ef0c6', 80); E.addScore(1000 + Math.round(k.hp) * 10); E.text(IGLOO.x, IGLOO.y - 70, T({ ja: 'ただいま！', en: "I'm home!" }), '#fff', 24); }
        }
        if (k.state === 'home') home++; else if (k.state === 'melted') melted++; else alive++;
      });
      if (S.ended) { S.ended += dt; if (S.ended > 1 && !S.fin) { S.fin = 1; if (home >= 2) E.stageClear(home * 500, home); else E.gameOver({ quiet: true }); } return; }
      if (melted >= 2 || alive === 0) S.ended = 0.001;
    },
    draw: function (c, E) {
      // 草原
      c.fillStyle = '#8ce99a'; c.fillRect(0, 0, E.W, E.H);
      for (var i = 0; i < 70; i++) { var gx = (i * 97) % 420, gy = 110 + (i * 53) % 600; c.fillStyle = i % 3 ? '#74c69d' : '#b2f2bb'; c.fillRect(gx, gy, 3, 7); if (i % 7 === 0) { c.fillStyle = i % 2 ? '#fff' : '#ffd43b'; c.beginPath(); c.arc(gx + 8, gy, 3, 0, 6.283); c.fill(); } }
      // 道
      PATHS.forEach(function (p) {
        c.strokeStyle = '#e9d8a6'; c.lineWidth = 30; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); p.forEach(function (q, j) { c[j ? 'lineTo' : 'moveTo'](q[0], q[1]); }); c.stroke();
        c.strokeStyle = '#f5ebc8'; c.lineWidth = 20; c.stroke();
      });
      // 出発の家
      PATHS.forEach(function (p) { c.fillStyle = '#adb5bd'; c.fillRect(p[0][0] - 20, p[0][1] - 18, 40, 22); c.fillStyle = '#868e96'; c.beginPath(); c.moveTo(p[0][0] - 24, p[0][1] - 18); c.lineTo(p[0][0], p[0][1] - 34); c.lineTo(p[0][0] + 24, p[0][1] - 18); c.fill(); });
      // かまくら
      c.fillStyle = '#f8f9fa'; c.beginPath(); c.ellipse(IGLOO.x, IGLOO.y, 56, 44, 0, Math.PI, 0); c.fill(); c.fillRect(IGLOO.x - 56, IGLOO.y, 112, 10);
      c.strokeStyle = '#dee2e6'; c.lineWidth = 2; for (i = 1; i < 4; i++) { c.beginPath(); c.ellipse(IGLOO.x, IGLOO.y, 56, 44 - i * 11, 0, Math.PI, 0); c.stroke(); }
      c.fillStyle = '#495057'; c.beginPath(); c.ellipse(IGLOO.x, IGLOO.y + 4, 18, 22, 0, Math.PI, 0); c.fill();
      // 影（木・雲）
      c.fillStyle = 'rgba(20,60,40,.32)';
      TREES.forEach(function (t) { c.beginPath(); c.arc(t.x + 14, t.y + 16, t.r * 1.05, 0, 6.283); c.fill(); });
      S.clouds.forEach(function (cl) { c.fillStyle = 'rgba(20,50,80,.30)'; c.beginPath(); c.ellipse(cl.x, cl.y + SH_DY, SH_RX, SH_RY, 0, 0, 6.283); c.fill(); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2; c.setLineDash([5, 6]); c.stroke(); c.setLineDash([]); });
      // 子ども
      S.kids.slice().sort(function (a, b) { return a.y - b.y; }).forEach(function (k) {
        if (k.state === 'home') return;
        if (k.state === 'melted') { c.fillStyle = 'rgba(165,216,255,.7)'; c.beginPath(); c.ellipse(k.x, k.y, 16, 6, 0, 0, 6.283); c.fill(); c.fillStyle = '#212529'; c.fillRect(k.x - 6, k.y - 2, 3, 3); c.fillRect(k.x + 3, k.y - 1, 3, 3); return; }
        kid(c, k.x, k.y, k.k, 1, k.hp, k.state === 'walk' && !k.wait);
        if (k.wait) { c.fillStyle = '#fff'; c.beginPath(); if (c.roundRect) c.roundRect(k.x - 18, k.y - 66, 36, 18, 9); else c.rect(k.x - 18, k.y - 66, 36, 18); c.fill(); c.fillStyle = '#e8590c'; c.font = '900 11px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(T({ ja: 'まって', en: 'WAIT' }), k.x, k.y - 57); }
        // 体力バー
        if (k.state === 'walk') { c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(k.x - 16, k.y + 6, 32, 5); c.fillStyle = k.hp > 50 ? '#74c0fc' : k.hp > 25 ? '#ffa94d' : '#ff6b6b'; c.fillRect(k.x - 16, k.y + 6, 32 * k.hp / 100, 5); if (!k.shade) { c.fillStyle = '#ffd43b'; c.beginPath(); c.arc(k.x + 22, k.y + 8, 4, 0, 6.283); c.fill(); } }
        if (k.state === 'idle') E.outlined(c, Math.ceil(k.k.delay - S.time) + '', k.x, k.y - 60, 16, '#fff');
      });
      // 木
      TREES.forEach(function (t) {
        c.fillStyle = '#8b5a2b'; c.fillRect(t.x - 6, t.y, 12, 24);
        c.fillStyle = '#2f9e44'; c.beginPath(); c.arc(t.x, t.y - 6, t.r * 0.78, 0, 6.283); c.fill();
        c.fillStyle = '#51cf66'; c.beginPath(); c.arc(t.x - 10, t.y - 14, t.r * 0.45, 0, 6.283); c.fill();
      });
      // 日差し
      var h = heat() > 1;
      c.fillStyle = h ? 'rgba(255,200,60,.16)' : 'rgba(255,240,180,.07)'; c.fillRect(0, 0, E.W, E.H);
      c.save(); c.translate(380, 130); c.rotate(E.t * 0.3);
      c.fillStyle = h ? '#ff922b' : '#ffd43b'; for (i = 0; i < 12; i++) { c.rotate(0.5236); c.fillRect(30, -3, h ? 22 : 14, 6); }
      c.beginPath(); c.arc(0, 0, 26, 0, 6.283); c.fill(); c.restore();
      // 雲（いちばん上）
      S.clouds.forEach(function (cl) { cloud(c, cl.x, cl.y, 1, S.drag && S.drag.cl === cl); });
      if (S.time < 4 && E.state === 'play') E.outlined(c, T({ ja: '雲をドラッグして影をつくろう', en: 'Drag a cloud to cast shade' }), 210, 560, 18, '#fff');
    }
  });

  function cloud(c, x, y, s, held) {
    c.save(); c.translate(x, y); c.scale(s, s);
    if (held) { c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(0, 0, 84, 50, 0, 0, 6.283); c.fill(); }
    c.fillStyle = 'rgba(160,180,210,.55)'; [[-36, 10, 26], [0, 14, 30], [36, 10, 24]].forEach(function (b) { c.beginPath(); c.arc(b[0], b[1], b[2], 0, 6.283); c.fill(); });
    c.fillStyle = '#fff'; [[-38, 2, 24], [-12, -14, 30], [18, -10, 28], [40, 4, 22], [0, 6, 28]].forEach(function (b) { c.beginPath(); c.arc(b[0], b[1], b[2], 0, 6.283); c.fill(); });
    c.restore();
  }
  function kid(c, x, y, k, s, hp, walking) {
    var m = 0.55 + 0.45 * Math.max(0, hp) / 100, bob = walking ? Math.abs(Math.sin(E.t * 8)) * 2 : 0;
    c.save(); c.translate(x, y - bob); c.scale(s, s);
    c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.ellipse(0, 2, 16 * m, 5, 0, 0, 6.283); c.fill();
    c.scale(1 + (1 - m) * 0.25, m);
    c.fillStyle = '#fff'; c.beginPath(); c.arc(0, -12, 15, 0, 6.283); c.fill(); c.strokeStyle = '#dee2e6'; c.lineWidth = 1.5; c.stroke();
    c.beginPath(); c.arc(0, -34, 11, 0, 6.283); c.fillStyle = '#fff'; c.fill(); c.stroke();
    c.fillStyle = k.scarf; c.fillRect(-11, -26, 22, 5); c.fillRect(4, -26, 5, 12);
    c.fillStyle = '#212529'; c.beginPath(); c.arc(-4, -36, 1.8, 0, 6.283); c.arc(4, -36, 1.8, 0, 6.283); c.fill();
    c.fillStyle = '#ff922b'; c.beginPath(); c.moveTo(0, -33); c.lineTo(8, -31); c.lineTo(0, -30); c.fill();
    c.fillStyle = k.hat; c.fillRect(-9, -50, 18, 7); c.fillRect(-12, -44, 24, 3);
    if (hp < 50) { c.fillStyle = '#74c0fc'; c.beginPath(); c.arc(9, -42, 2.5, 0, 6.283); c.fill(); }
    c.restore();
  }
  E.__dbg = function () { return S; };
})();
