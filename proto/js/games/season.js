/* きせつスイッチ（試作・1面）
   ハリネズミのコロは勝手に歩く。プレイヤーは下のボタンで「季節」を切りかえるだけ。
   冬：池が凍って歩ける／春・夏：つたが伸びて登れる／夏：池が干上がる／秋：落ち葉のクッションで高い所から飛び降りられる。
   季節を切りかえるタイミングで、コロを巣穴まで連れていく。 */
(function () {
  var T = function (o) { return E.T(o); };
  var TS = 35, COLS = 12, OY = 150, SPEED = 1.45, FALL = 7, CLIMB = 2.4;
  var MAP = [
    '............',
    '............',
    '............',
    '............',
    '####~~~~##..',
    'G...####....',
    '###v........',
    '###v........',
    '###v........',
    '##.v..~~..LL',
    '############',
    '############'
  ];
  var ROWS = MAP.length, START = { x: 1.5, y: 3 };
  var ACORNS = [{ c: 6, r: 3 }, { c: 5, r: 4 }, { c: 2, r: 9 }];
  var SEASONS = [
    { id: 'spring', ja: '春', en: 'Spring', col: '#f783ac', sky: ['#a5d8ff', '#ffdeeb'], grass: '#69db7c' },
    { id: 'summer', ja: '夏', en: 'Summer', col: '#fab005', sky: ['#4dabf7', '#d0ebff'], grass: '#37b24d' },
    { id: 'autumn', ja: '秋', en: 'Autumn', col: '#e8590c', sky: ['#ffc078', '#fff4e6'], grass: '#d9a521' },
    { id: 'winter', ja: '冬', en: 'Winter', col: '#74c0fc', sky: ['#adb5bd', '#f1f3f5'], grass: '#f8f9fa' }
  ];
  var BTN_Y = 640, BTN_R = 34;
  var S, w;

  function cell(c, r) { if (c < 0 || c >= COLS || r >= ROWS) return '#'; if (r < 0) return '.'; return MAP[r][c]; }
  function sea() { return SEASONS[S.season].id; }
  function grown() { var s = sea(); return s === 'spring' || s === 'summer'; }
  function solid(c, r) { var ch = cell(c, r); return ch === '#' || (ch === '~' && sea() === 'winter'); }
  function vineTop(c, r) { return cell(c, r) === 'v' && grown() && cell(c, r - 1) !== 'v'; }
  function support(c, r) { return solid(c, r + 1) || vineTop(c, r + 1); }
  function wet(c, r) { var s = sea(); return cell(c, r) === '~' && (s === 'spring' || s === 'autumn'); }
  function btnX(i) { return 60 + i * 100; }

  function respawn() { w = { x: START.x, y: START.y, dir: 1, mode: 'wait', t: 1.0, fy: 0, face: 0 }; }
  function hurt(kind) {
    if (w.mode === 'hurt') return;
    var px = w.x * TS, py = OY + w.y * TS + TS / 2;
    w.mode = 'hurt'; w.t = 1.3; w.kind = kind; S.lives--;
    if (kind === 'water') { E.burst(px, py, '#74c0fc', 30, 260, 4); E.burst(px, py, '#fff', 12, 180, 3); E.sfx(220, 0.4, 'sine', 0.07, 0.4); E.text(px, py - 30, T({ ja: 'ドボン！', en: 'SPLASH!' }), '#a5d8ff', 24); }
    else { E.shake(8); E.burst(px, py, '#ffd43b', 20, 220, 3); E.sfx(160, 0.3, 'square', 0.06, 0.5); E.text(px, py - 30, T({ ja: 'いたっ！', en: 'OUCH!' }), '#ff8787', 24); }
  }

  E.run({
    id: 'season', emoji: '🍂', STAGES: 1, tapStart: true,
    name: { ja: 'きせつスイッチ', en: 'Season Switch' },
    howto: { ja: 'ハリネズミのコロは自分で歩きます。あなたは下のボタンで季節を切りかえるだけ。<br>冬は池が凍り、春と夏はつたが伸び、夏は池が干上がり、秋は落ち葉がクッションに。<br>切りかえるタイミングで、コロを巣穴まで連れて帰ろう！ どんぐりを集めると星が増える。',
             en: 'Koro the hedgehog walks on his own. All you do is switch the season with the buttons below.<br>Winter freezes ponds, spring and summer grow vines, summer dries ponds, autumn piles soft leaves.<br>Switch at the right moment to get Koro home! Acorns earn extra stars.' },
    newItems: function () {
      return [
        { text: T({ ja: '冬：池が凍って上を歩ける', en: 'Winter: ponds freeze so you can walk on them' }), icon: function (c, x, y) { dot(c, x, y, SEASONS[3].col); } },
        { text: T({ ja: '春・夏：つたが伸びて登れる', en: 'Spring/Summer: vines grow and can be climbed' }), icon: function (c, x, y) { dot(c, x, y, SEASONS[0].col); } },
        { text: T({ ja: '夏：池が干上がる（春・秋の池はドボン）', en: 'Summer: ponds dry up (spring/autumn = splash!)' }), icon: function (c, x, y) { dot(c, x, y, SEASONS[1].col); } },
        { text: T({ ja: '秋：落ち葉に飛び降りれば高くても平気', en: 'Autumn: leaf piles cushion big drops' }), icon: function (c, x, y) { dot(c, x, y, SEASONS[2].col); } }
      ];
    },
    setup: function (E) { this.init(E); this.setupStage(E); },
    init: function () { S = { lives: 3 }; },
    setupStage: function () { S.season = 0; S.got = {}; S.lives = 3; S.flake = []; S.blend = 1; S.prev = 0; S.done = 0; respawn(); },
    goalText: function () { return T({ ja: '季節を変えて、コロを巣穴へ！', en: 'Change the seasons to get Koro home!' }); },
    progress: function () {
      var n = Object.keys(S.got).length;
      return { v: w.mode === 'home' ? 1 : Math.min(0.95, n / 3 * 0.5 + (w.y > 6 ? 0.3 : 0) + (w.y < 6 && w.x < 3 && w.mode !== 'wait' && S.done ? 0.2 : 0)), text: T({ ja: 'どんぐり ' + n + '/3', en: 'Acorns ' + n + '/3' }) };
    },
    hudRight: function (c, E, x, y) { E.drawHearts(c, x, y, S.lives, 3); },
    onDown: function (x, y) {
      if (y < BTN_Y - 50) return;
      for (var i = 0; i < 4; i++) if (Math.hypot(x - btnX(i), y - BTN_Y) < BTN_R + 12) setSeason(i);
    },
    onKey: function (k) { var i = '1234'.indexOf(k); if (i >= 0) setSeason(i); },
    update: function (dt, E) {
      S.blend = Math.min(1, S.blend + dt * 4);
      ambient(dt);
      if (S.done) { S.done += dt; if (S.done > 1.2 && !S.cleared) { S.cleared = true; var n = Object.keys(S.got).length; E.stageClear(n * 500 + S.lives * 300, Math.max(1, n)); } return; }
      var cx = Math.floor(w.x), ry;
      if (w.mode === 'wait') { w.t -= dt; if (w.t <= 0) w.mode = 'walk'; return; }
      if (w.mode === 'hurt') { w.t -= dt; if (w.t <= 0) { if (S.lives <= 0) { E.gameOver(); return; } respawn(); } return; }
      if (w.mode === 'walk') {
        ry = Math.round(w.y); w.y = ry;
        if (solid(cx, ry)) { w.y -= 1; E.burst(w.x * TS, OY + (w.y + 1) * TS, '#d0ebff', 10, 120, 3); return; } // 足元が凍って押し上げられた
        if (wet(cx, ry)) { hurt('water'); return; }
        if (cell(cx, ry) === 'G') { w.mode = 'home'; S.done = 0.001; E.fanfare(false); E.ring(w.x * TS, OY + ry * TS + 17, '#ffd166', 90); E.burst(w.x * TS, OY + ry * TS + 17, '#ffd166', 30, 260, 4); return; }
        if (cell(cx, ry) === 'v' && grown() && Math.abs(w.x - (cx + 0.5)) < 0.12) { w.mode = 'climb'; w.x = cx + 0.5; E.sfx(520, 0.1, 'triangle', 0.05, 1.3); return; }
        if (!support(cx, ry)) { w.mode = 'fall'; w.fy = w.y; w.x = cx + 0.5; return; }
        var nx = w.x + w.dir * SPEED * dt, ahead = Math.floor(nx + w.dir * 0.4);
        if (solid(ahead, ry)) { w.dir = -w.dir; E.sfx(330, 0.05, 'square', 0.03); }
        else w.x = nx;
      } else if (w.mode === 'fall') {
        w.y += FALL * dt; ry = Math.floor(w.y);
        if (solid(cx, Math.floor(w.y + 0.5))) { w.y = Math.floor(w.y); w.mode = 'walk'; return; }
        if (wet(cx, Math.floor(w.y + 0.5))) { hurt('water'); return; }
        if (w.y >= ry && support(cx, ry) && w.y - ry < 0.25) {
          var dist = ry - w.fy; w.y = ry; w.mode = 'walk';
          var px = w.x * TS, py = OY + (ry + 1) * TS;
          if (cell(cx, ry) === 'L' && sea() === 'autumn') { E.burst(px, py - 10, '#ff922b', 24, 220, 4, 0.4); E.burst(px, py - 10, '#ffd43b', 12, 160, 3, 0.4); E.sfx(300, 0.2, 'triangle', 0.06, 1.6); E.text(px, py - 40, T({ ja: 'ふわっ', en: 'Fwump!' }), '#ffd8a8', 22); }
          else if (dist > 3.2) hurt('fall');
          else E.burst(px, py, 'rgba(255,255,255,.8)', 6, 80, 2, 0.3);
        }
      } else if (w.mode === 'climb') {
        if (!grown() || cell(cx, Math.round(w.y)) !== 'v' && cell(cx, Math.ceil(w.y)) !== 'v') { w.mode = 'fall'; w.fy = w.y; return; }
        var top = Math.ceil(w.y); while (cell(cx, top - 1) === 'v') top--;
        w.y -= CLIMB * dt;
        if (w.y <= top - 1) { w.y = top - 1; w.mode = 'walk'; }
      }
      // どんぐり
      ACORNS.forEach(function (a, i) {
        if (S.got[i]) return;
        if (Math.abs(w.x - (a.c + 0.5)) < 0.45 && Math.abs(w.y - a.r) < 0.6) {
          S.got[i] = 1; var px = (a.c + 0.5) * TS, py = OY + a.r * TS + TS / 2;
          E.burst(px, py, '#ffd43b', 20, 220, 3); E.ring(px, py, '#ffd43b', 50); E.pop(6 + i * 3); E.addScore(300); E.text(px, py - 26, '+300', '#ffd43b', 20);
        }
      });
    },
    draw: function (c, E) {
      var se = SEASONS[S.season], pv = SEASONS[S.prev];
      // 空
      skyFill(c, pv, 1); if (S.blend < 1) skyFill(c, se, S.blend); else skyFill(c, se, 1);
      // 太陽・遠くの山と木
      var sx = 330, sy = 92;
      c.fillStyle = se.id === 'winter' ? 'rgba(255,255,255,.8)' : se.id === 'autumn' ? '#ffa94d' : '#ffe066';
      c.beginPath(); c.arc(sx, sy + 20, 26, 0, 6.283); c.fill();
      c.fillStyle = se.id === 'winter' ? '#ced4da' : se.id === 'autumn' ? '#e8a87c' : '#8ce99a';
      c.beginPath(); c.moveTo(0, OY + 140); c.quadraticCurveTo(90, OY + 40, 200, OY + 120); c.quadraticCurveTo(300, OY + 30, 420, OY + 110); c.lineTo(420, OY + 140); c.fill();
      tree(c, 380, OY + 140, se); tree(c, 30, OY + 140, se, 0.8);
      // マス
      for (var r = 0; r < ROWS; r++) for (var col = 0; col < COLS; col++) drawCell(c, col, r, se);
      // 巣穴
      var gx = 0, gy = OY + 5 * TS;
      c.fillStyle = '#3b2a1a'; c.beginPath(); c.ellipse(gx + 18, gy + 22, 16, 13, 0, Math.PI, 0); c.fill(); c.fillRect(gx + 2, gy + 22, 32, 13);
      c.fillStyle = '#ffd166'; c.globalAlpha = 0.5 + 0.3 * Math.sin(E.t * 4); c.beginPath(); c.arc(gx + 18, gy + 24, 5, 0, 6.283); c.fill(); c.globalAlpha = 1;
      E.outlined(c, T({ ja: '巣穴', en: 'HOME' }), gx + 18, gy - 8, 12, '#ffd166');
      // どんぐり
      ACORNS.forEach(function (a, i) { if (!S.got[i]) acorn(c, (a.c + 0.5) * TS, OY + a.r * TS + 18 + Math.sin(E.t * 3 + i) * 2); });
      // コロ
      if (!(w.mode === 'hurt' && w.t < 0.9)) koro(c, w.x * TS, OY + w.y * TS + TS, w, se);
      // 季節の舞うもの
      S.flake.forEach(function (f) {
        c.fillStyle = f.c; c.save(); c.translate(f.x, f.y); c.rotate(f.r);
        if (f.k === 'snow') { c.beginPath(); c.arc(0, 0, f.s, 0, 6.283); c.fill(); } else { c.beginPath(); c.ellipse(0, 0, f.s * 1.4, f.s * 0.7, 0, 0, 6.283); c.fill(); }
        c.restore();
      });
      // 下の季節ボタン
      c.fillStyle = 'rgba(30,25,45,.85)'; c.fillRect(0, BTN_Y - 52, E.W, E.H - BTN_Y + 52);
      SEASONS.forEach(function (s, i) {
        var x = btnX(i), on = i === S.season, rr = BTN_R * (on ? 1.08 : 0.92);
        if (on) { c.fillStyle = s.col; c.globalAlpha = 0.3 + 0.15 * Math.sin(E.t * 6); c.beginPath(); c.arc(x, BTN_Y, rr + 9, 0, 6.283); c.fill(); c.globalAlpha = 1; }
        c.fillStyle = on ? s.col : 'rgba(255,255,255,.12)'; c.beginPath(); c.arc(x, BTN_Y, rr, 0, 6.283); c.fill();
        c.strokeStyle = s.col; c.lineWidth = 3; c.stroke();
        seasonIcon(c, x, BTN_Y - 8, s.id, on);
        E.outlined(c, T(s), x, BTN_Y + 18, 15, '#fff');
      });
      c.font = '700 11px system-ui'; c.fillStyle = 'rgba(255,255,255,.55)'; c.textAlign = 'center'; c.fillText(T({ ja: 'タップで季節を切りかえ（キー 1〜4）', en: 'Tap to change season (keys 1-4)' }), 210, E.H - 10);
      if (w.mode === 'wait' && E.state === 'play') E.outlined(c, T({ ja: 'コロが歩き出すよ…', en: 'Koro is setting off…' }), 210, OY + 40, 20, '#fff');
    }
  });

  function setSeason(i) {
    if (i === S.season) return;
    S.prev = S.season; S.season = i; S.blend = 0;
    var s = SEASONS[i]; E.sfx([523, 659, 784, 440][i], 0.15, 'triangle', 0.06, 1.2); E.flash(s.col, 0.18);
    // 切りかえの瞬間に、変わったマスを光らせる
    for (var r = 0; r < ROWS; r++) for (var col = 0; col < COLS; col++) {
      var ch = MAP[r][col]; if ('~vL'.indexOf(ch) < 0) continue;
      if ((ch === '~') || (ch === 'v') || (ch === 'L' && (s.id === 'autumn' || SEASONS[S.prev].id === 'autumn')))
        E.burst((col + 0.5) * TS, OY + r * TS + 17, s.id === 'winter' ? '#e7f5ff' : s.col, 3, 80, 2.5, 0.2);
    }
  }
  function ambient(dt) {
    var s = sea(), rate = s === 'summer' ? 0 : 14;
    if (Math.random() < dt * rate) S.flake.push({ x: E.rnd(0, 420), y: 110, vx: E.rnd(-20, 30), vy: E.rnd(30, 70), r: E.rnd(0, 6), vr: E.rnd(-3, 3), s: E.rnd(2.5, 4.5), k: s === 'winter' ? 'snow' : 'leaf',
      c: s === 'winter' ? '#fff' : s === 'spring' ? E.pick(['#ffdeeb', '#fcc2d7']) : E.pick(['#ff922b', '#e8590c', '#fab005']) });
    for (var i = S.flake.length - 1; i >= 0; i--) { var f = S.flake[i]; f.x += (f.vx + Math.sin(E.t * 2 + f.y * 0.03) * 20) * dt; f.y += f.vy * dt; f.r += f.vr * dt; if (f.y > BTN_Y - 52) S.flake.splice(i, 1); }
  }
  function skyFill(c, s, a) { var g = c.createLinearGradient(0, 0, 0, BTN_Y); g.addColorStop(0, s.sky[0]); g.addColorStop(1, s.sky[1]); c.globalAlpha = a; c.fillStyle = g; c.fillRect(0, 0, 420, BTN_Y); c.globalAlpha = 1; }
  function dot(c, x, y, col) { c.fillStyle = col; c.beginPath(); c.arc(x, y, 9, 0, 6.283); c.fill(); }
  function tree(c, x, y, se, k) {
    k = k || 1; c.save(); c.translate(x, y); c.scale(k, k);
    c.fillStyle = '#7b4a26'; c.fillRect(-6, -50, 12, 50);
    var col = { spring: '#fcc2d7', summer: '#2f9e44', autumn: '#f76707', winter: null }[se.id];
    if (col) { c.fillStyle = col; [[0, -70, 30], [-20, -55, 22], [20, -55, 22]].forEach(function (b) { c.beginPath(); c.arc(b[0], b[1], b[2], 0, 6.283); c.fill(); }); }
    else { c.strokeStyle = '#7b4a26'; c.lineWidth = 4; c.beginPath(); c.moveTo(0, -45); c.lineTo(-18, -70); c.moveTo(0, -50); c.lineTo(16, -78); c.stroke(); c.fillStyle = '#fff'; c.fillRect(-20, -73, 8, 4); c.fillRect(12, -81, 8, 4); }
    c.restore();
  }
  function drawCell(c, col, r, se) {
    var ch = MAP[r][col], x = col * TS, y = OY + r * TS, s = se.id;
    if (ch === '#') {
      c.fillStyle = '#8d6e4f'; c.fillRect(x, y, TS, TS);
      c.fillStyle = '#7a5c40'; c.fillRect(x + 4, y + 14, 8, 6); c.fillRect(x + 20, y + 24, 9, 5);
      if (cell(col, r - 1) !== '#' && cell(col, r - 1) !== '~') { c.fillStyle = se.grass; c.fillRect(x, y, TS, 8); if (s === 'winter') { c.fillStyle = '#fff'; c.beginPath(); c.ellipse(x + TS / 2, y + 2, TS / 2 + 2, 6, 0, 0, 6.283); c.fill(); } }
    } else if (ch === '~') {
      if (s === 'winter') { c.fillStyle = '#d0ebff'; c.fillRect(x, y, TS, TS); c.fillStyle = 'rgba(255,255,255,.8)'; c.fillRect(x + 4, y + 6, 14, 3); c.fillRect(x + 16, y + 18, 10, 2); c.strokeStyle = '#a5d8ff'; c.strokeRect(x + 0.5, y + 0.5, TS - 1, TS - 1); }
      else if (s === 'summer') { c.fillStyle = 'rgba(160,120,80,.25)'; c.fillRect(x, y + TS - 8, TS, 8); c.strokeStyle = 'rgba(120,80,40,.5)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x + 5, y + TS - 6); c.lineTo(x + 12, y + TS - 2); c.lineTo(x + 20, y + TS - 7); c.stroke(); }
      else { var g = c.createLinearGradient(0, y, 0, y + TS); g.addColorStop(0, '#4dabf7'); g.addColorStop(1, '#1c7ed6'); c.fillStyle = g; c.fillRect(x, y + 5, TS, TS - 5);
        c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 2; c.beginPath(); for (var i = 0; i <= TS; i += 5) c.lineTo(x + i, y + 6 + Math.sin(E.t * 4 + (x + i) * 0.2) * 2); c.stroke(); }
    } else if (ch === 'v') {
      if (s === 'spring' || s === 'summer') {
        c.strokeStyle = '#2b8a3e'; c.lineWidth = 5; c.beginPath(); c.moveTo(x + TS / 2, y + TS); c.bezierCurveTo(x + 8, y + 24, x + 28, y + 12, x + TS / 2, y); c.stroke();
        c.fillStyle = s === 'spring' ? '#8ce99a' : '#40c057'; [[8, 22], [26, 12], [10, 6]].forEach(function (l) { c.beginPath(); c.ellipse(x + l[0], y + l[1], 7, 4, 0.6, 0, 6.283); c.fill(); });
        if (s === 'spring' && r % 2) { c.fillStyle = '#f783ac'; c.beginPath(); c.arc(x + 26, y + 26, 4, 0, 6.283); c.fill(); }
        if (vineTop(col, r)) { c.fillStyle = '#2b8a3e'; c.fillRect(x + 2, y - 2, TS - 4, 6); }
      } else if (cell(col, r + 1) !== 'v') { c.strokeStyle = '#8c6d46'; c.lineWidth = 3; c.beginPath(); c.moveTo(x + TS / 2, y + TS); c.lineTo(x + TS / 2 - 3, y + TS - 12); c.stroke(); }
    } else if (ch === 'L') {
      if (s === 'autumn') { c.fillStyle = '#e8590c'; c.beginPath(); c.ellipse(x + TS / 2, y + TS - 4, TS / 2 + 4, 16, 0, Math.PI, 0); c.fill(); c.fillStyle = '#fab005'; c.beginPath(); c.ellipse(x + TS / 2 - 4, y + TS - 10, 9, 6, 0, 0, 6.283); c.fill(); c.fillStyle = '#d9480f'; c.beginPath(); c.ellipse(x + TS / 2 + 7, y + TS - 6, 7, 5, 0.4, 0, 6.283); c.fill(); }
      else { c.fillStyle = 'rgba(0,0,0,.08)'; c.fillRect(x + 4, y + TS - 4, TS - 8, 4); }
    }
  }
  function acorn(c, x, y) {
    c.fillStyle = '#a0522d'; c.beginPath(); c.ellipse(x, y + 3, 7, 9, 0, 0, 6.283); c.fill();
    c.fillStyle = '#6b3a1e'; c.beginPath(); c.ellipse(x, y - 4, 8, 5, 0, Math.PI, 0); c.fill(); c.fillRect(x - 1, y - 12, 2, 5);
    c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.arc(x - 3, y + 1, 2, 0, 6.283); c.fill();
  }
  function koro(c, x, y, w, se) {
    var bob = w.mode === 'walk' ? Math.abs(Math.sin(E.t * 10)) * 2 : 0, d = w.dir;
    c.save(); c.translate(x, y - bob);
    if (w.mode === 'home') c.scale(1 - Math.min(1, S.done), 1 - Math.min(1, S.done));
    c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(0, 0, 13, 3, 0, 0, 6.283); c.fill();
    c.scale(d, 1);
    // とげ
    c.fillStyle = '#6b4423'; for (var i = 0; i < 7; i++) { var a = Math.PI + i / 6 * Math.PI * 0.95; c.beginPath(); c.moveTo(-3 + Math.cos(a) * 10, -12 + Math.sin(a) * 10); c.lineTo(-3 + Math.cos(a) * 19, -12 + Math.sin(a) * 18); c.lineTo(-3 + Math.cos(a + 0.3) * 10, -12 + Math.sin(a + 0.3) * 10); c.fill(); }
    c.fillStyle = '#8b5a2b'; c.beginPath(); c.ellipse(-3, -11, 13, 11, 0, 0, 6.283); c.fill();
    c.fillStyle = '#f1d3b3'; c.beginPath(); c.ellipse(7, -9, 8, 7, 0, 0, 6.283); c.fill();
    c.fillStyle = '#212529'; c.beginPath(); c.arc(14, -10, 2.2, 0, 6.283); c.fill(); c.beginPath(); c.arc(8, -12, 1.8, 0, 6.283); c.fill();
    c.fillStyle = '#ff8787'; c.beginPath(); c.arc(6, -6, 2, 0, 6.283); c.fill();
    if (se.id === 'winter') { c.fillStyle = '#e03131'; c.fillRect(-2, -5, 12, 4); c.fillRect(-4, -5, 4, 9); }
    if (w.mode === 'climb') { c.fillStyle = '#f1d3b3'; c.fillRect(8, -22, 4, 8); }
    c.restore();
  }
  function seasonIcon(c, x, y, id, on) {
    c.save(); c.translate(x, y); c.globalAlpha = on ? 1 : 0.8;
    if (id === 'spring') { c.fillStyle = '#fff0f6'; for (var i = 0; i < 5; i++) { var a = i * 1.2566; c.beginPath(); c.ellipse(Math.cos(a) * 6, Math.sin(a) * 6, 5, 3.5, a, 0, 6.283); c.fill(); } c.fillStyle = '#fab005'; c.beginPath(); c.arc(0, 0, 3, 0, 6.283); c.fill(); }
    else if (id === 'summer') { c.fillStyle = '#fff3bf'; c.beginPath(); c.arc(0, 0, 7, 0, 6.283); c.fill(); c.strokeStyle = '#fff3bf'; c.lineWidth = 2; for (i = 0; i < 8; i++) { a = i * 0.785; c.beginPath(); c.moveTo(Math.cos(a) * 9, Math.sin(a) * 9); c.lineTo(Math.cos(a) * 13, Math.sin(a) * 13); c.stroke(); } }
    else if (id === 'autumn') { c.fillStyle = '#ffe8cc'; c.beginPath(); c.moveTo(0, -11); c.lineTo(5, -3); c.lineTo(11, -4); c.lineTo(6, 3); c.lineTo(8, 9); c.lineTo(0, 5); c.lineTo(-8, 9); c.lineTo(-6, 3); c.lineTo(-11, -4); c.lineTo(-5, -3); c.closePath(); c.fill(); }
    else { c.strokeStyle = '#fff'; c.lineWidth = 2.5; for (i = 0; i < 3; i++) { a = i * 1.047; c.beginPath(); c.moveTo(Math.cos(a) * 11, Math.sin(a) * 11); c.lineTo(-Math.cos(a) * 11, -Math.sin(a) * 11); c.stroke(); } }
    c.restore();
  }
  E.__dbg = function () { return { S: S, w: w }; };
})();
