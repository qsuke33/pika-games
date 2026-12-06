/* ぞろぞろラン：仲間の群れを左右に動かして、ゲートで数を増やす（＋10、×2…）。赤いゲートは減る。
   途中の敵の群れとはぶつかって相打ち、回るノコギリに当たった分は減る。最後に敵の城へ全員で突撃！
   左右はなぞって動かす（指を動かした分だけ動く）。3ステージ（草原・雪山・火山）。雪山と火山はボス戦。 */
(function () {
  var T = function (o) { return E.T(o); };
  var RL = 40, RR = 380;          // 道の左右
  var CY = 600;                   // 群れのいる高さ
  var SPEED = 150;                // 進む速さ
  var SP = 4.4;                   // 群れの間隔
  var MAXN = 999;
  // コース：d=スタートからの距離。ステージごと
  var COURSES = [
    [ // 1 草原
      { d: 260, t: 'gate', ops: [['+', 10], ['x', 2]] },
      { d: 560, t: 'gate', ops: [['x', 3], ['-', 6]] },
      { d: 820, t: 'enemy', n: 18 },
      { d: 1080, t: 'gate', ops: [['+', 20], ['x', 2]] },
      { d: 1340, t: 'saw' },
      { d: 1600, t: 'gate', ops: [['÷', 2], ['x', 2]] },
      { d: 1860, t: 'enemy', n: 45 },
      { d: 2120, t: 'gate', ops: [['-', 25], ['+', 30]] },
      { d: 2380, t: 'saw' },
      { d: 2620, t: 'gate', ops: [['x', 2], ['+', 15]] },
      { d: 2950, t: 'castle', hp: 120 }
    ],
    [ // 2 雪山：落とし穴・仲間・すきま壁・巨人
      { d: 260, t: 'gate', ops: [['+', 15], ['x', 2]] },
      { d: 500, t: 'recruit', x: 95, n: 15 },
      { d: 760, t: 'gate', ops: [['x', 3], ['-', 10]] },
      { d: 1000, t: 'pit', x0: 205, x1: RR },
      { d: 1240, t: 'enemy', n: 50 },
      { d: 1480, t: 'gate', ops: [['÷', 2], ['x', 3]] },
      { d: 1720, t: 'wall' },
      { d: 1960, t: 'recruit', x: 320, n: 30 },
      { d: 2200, t: 'gate', ops: [['+', 40], ['x', 2]] },
      { d: 2440, t: 'enemy', n: 110 },
      { d: 2680, t: 'pit', x0: RL, x1: 225 },
      { d: 2920, t: 'gate', ops: [['x', 2], ['-', 30]] },
      { d: 3250, t: 'boss', kind: 'giant', hp: 260 }
    ],
    [ // 3 火山：溶岩・ノコギリ・壁・ドラゴン
      { d: 260, t: 'gate', ops: [['x', 2], ['+', 20]] },
      { d: 480, t: 'recruit', x: 320, n: 20 },
      { d: 720, t: 'pit', x0: 130, x1: 290 },
      { d: 960, t: 'gate', ops: [['-', 20], ['x', 3]] },
      { d: 1200, t: 'saw' },
      { d: 1440, t: 'enemy', n: 70 },
      { d: 1680, t: 'gate', ops: [['x', 2], ['+', 50]] },
      { d: 1920, t: 'wall' },
      { d: 2140, t: 'recruit', x: 95, n: 40 },
      { d: 2380, t: 'pit', x0: 200, x1: RR },
      { d: 2600, t: 'gate', ops: [['x', 3], ['÷', 3]] },
      { d: 2840, t: 'enemy', n: 160 },
      { d: 3080, t: 'saw' },
      { d: 3300, t: 'gate', ops: [['+', 60], ['x', 2]] },
      { d: 3620, t: 'boss', kind: 'dragon', hp: 450 }
    ]
  ];
  var THEMES = [
    { name: { ja: '草原', en: 'Meadow' }, ground: '#69c96b', road: '#d9c7a3', stripe: '#cbb68e', tree: ['#2b8a3e', '#40c057'], rate: [60, 20] },
    { name: { ja: '雪山', en: 'Snowy Peak' }, ground: '#e7f5ff', road: '#c5d3de', stripe: '#b5c4d0', tree: ['#2f6f5e', '#e7f5ff'], rate: [100, 40] },
    { name: { ja: '火山', en: 'Volcano' }, ground: '#4a2e26', road: '#8d7468', stripe: '#7d655a', tree: ['#2b2b2b', '#ff6b00'], rate: [150, 50] }
  ];
  var COURSE;
  function good(op) { return op[0] === '+' || op[0] === 'x'; }
  function apply(n, op) { return op[0] === '+' ? n + op[1] : op[0] === 'x' ? n * op[1] : op[0] === '-' ? n - op[1] : Math.floor(n / op[1]); }
  function offs(i) { var r = SP * Math.sqrt(i), a = i * 2.39996; return { x: Math.cos(a) * r, y: Math.sin(a) * r * 0.7 }; }

  E.run({
    id: 'crowd', emoji: '👥', STAGES: 3, tapStart: true,
    name: { ja: 'ぞろぞろラン', en: 'Crowd Rush' },
    howto: { ja: 'なぞって群れを左右に動かそう。青いゲート（＋・×）を通ると仲間が増え、赤いゲート（−・÷）だと減ります。<br>敵の群れとは相打ち、回るノコギリに当たった分も減る。<br>ゴールの城やボスより多い人数で突撃すればクリア！ ボスの攻撃は群れを動かしてよけよう。',
             en: 'Drag to steer your crowd left and right. Blue gates (+, ×) add people; red gates (−, ÷) take them away.<br>Enemy crowds trade one-for-one, and spinning saws cut down anyone they touch.<br>Storm the castle (or boss) with more people than it has HP to win! Steer away from boss attacks.' },
    newItems: function (E) {
      var k = E.stage, out = [], self = this, p = function (col) { return function (c, x, y) { for (var i = 0; i < 5; i++) { var o = offs(i); self.person(c, x + o.x * 1.4, y + o.y * 1.4 + 3, col, 0.9); } }; };
      if (k === 2) out.push(
        { text: T({ ja: '灰色の人に触れると仲間に', en: 'Touch grey people to recruit' }), icon: p('#adb5bd') },
        { text: T({ ja: '穴や壁は、群れのはしが落ちる', en: 'Pits and walls catch your edges' }), icon: function (c, x, y) { c.fillStyle = '#1b2733'; c.fillRect(x - 14, y - 8, 28, 16); } },
        { text: T({ ja: 'ボスの巨人：赤い場所からにげよう', en: 'Giant boss: flee the red zone' }), icon: function (c, x, y) { c.fillStyle = '#9775fa'; c.beginPath(); c.arc(x, y, 12, 0, 6.283); c.fill(); c.fillStyle = '#fff'; c.fillRect(x - 6, y - 4, 4, 4); c.fillRect(x + 2, y - 4, 4, 4); } });
      if (k === 3) out.push(
        { text: T({ ja: '溶岩・ノコギリ・壁がいっぱい', en: 'Lava, saws and walls everywhere' }), icon: function (c, x, y) { c.fillStyle = '#ff6b00'; c.fillRect(x - 14, y - 8, 28, 16); c.fillStyle = '#ffd43b'; c.fillRect(x - 8, y - 3, 10, 5); } },
        { text: T({ ja: 'ボスのドラゴン：炎をよけよう', en: 'Dragon boss: dodge the fire' }), icon: function (c, x, y) { c.fillStyle = '#2f9e44'; c.beginPath(); c.arc(x, y, 12, 0, 6.283); c.fill(); c.fillStyle = '#ff922b'; c.beginPath(); c.moveTo(x - 4, y + 8); c.lineTo(x + 4, y + 8); c.lineTo(x, y + 20); c.fill(); } });
      return out;
    },
    goalText: function (E) { var th = THEMES[E.stage - 1]; return T(th.name) + T(E.stage === 1 ? { ja: '：仲間を増やして城を落とそう！', en: ': take the castle!' } : E.stage === 2 ? { ja: '：大群で巨人をたおそう！', en: ': beat the Giant!' } : { ja: '：大群でドラゴンをたおそう！', en: ': beat the Dragon!' }); },
    progress: function (E) { return { v: Math.min(1, this.dist / COURSE[COURSE.length - 1].d), text: T({ ja: 'ゴールまで ' + Math.max(0, Math.ceil((COURSE[COURSE.length - 1].d - this.dist) / 10)) + 'm', en: Math.max(0, Math.ceil((COURSE[COURSE.length - 1].d - this.dist) / 10)) + 'm to go' }) }; },
    hudRight: function (c, E, x, y) { E.outlined(c, '👥 ' + this.n, x, y + 4, 20, '#74c0fc', 'right'); },
    init: function () {},
    setupStage: function (E) {
      var s = this; COURSE = COURSES[E.stage - 1]; s.th = THEMES[E.stage - 1]; s.n = 5; s.shownN = 5; s.cx = E.W / 2; s.dist = 0; s.drag = null; s.fight = null; s.siege = null; s.pops = []; s.flyers = []; s.t = 0;
      s.ev = COURSE.map(function (c) { var o = {}; for (var k in c) o[k] = c[k]; o.done = false; o.x = E.W / 2; o.ph = Math.random() * 6; return o; });
    },
    onDown: function (x, y) { this.drag = { x: x, cx: this.cx }; },
    onUp: function () { this.drag = null; },
    rad: function () { return Math.min(150, SP * Math.sqrt(Math.max(1, this.n)) + 4); },
    sy: function (d) { return CY - (d - this.dist); }, // 距離→画面のy
    change: function (E, nn, x, y) {
      var s = this, before = s.n; s.n = Math.max(0, Math.min(MAXN, nn)); var dlt = s.n - before;
      E.text(x, y, (dlt >= 0 ? '+' : '') + dlt, dlt >= 0 ? '#74c0fc' : '#ff6b6b', dlt >= 0 ? 30 : 26);
      if (dlt > 0) { E.addScore(dlt * 10); E.sfx(660, 0.08, 'square', 0.05); E.sfx(990, 0.15, 'square', 0.05, 1.4, 0.06); for (var i = 0; i < Math.min(40, dlt); i++) s.pops.push({ i: before + i, t: 0 }); E.burst(s.cx, CY, '#a5d8ff', 14, 200, 3); }
      else if (dlt < 0) { E.sfx(200, 0.2, 'sawtooth', 0.05, 0.6); E.shake(5); E.burst(s.cx, CY, '#ff8787', 14, 200, 3); }
    },
    // 群れのうち、条件にあう位置の人数を数える（多いときは比率で）
    countWhere: function (fn) { var s = this, m = Math.min(s.n, 400), k = 0; for (var i = 0; i < m; i++) { var o = offs(i); if (fn(s.cx + o.x)) k++; } return s.n > 400 ? Math.round(k * s.n / 400) : k; },
    update: function (dt, E) {
      var s = this, i; s.t += dt;
      if (E.down && s.drag) s.cx = s.drag.cx + (E.px - s.drag.x) * 1.3; else if (!E.down) s.drag = null;
      var R = s.rad(); s.cx = Math.max(RL + R, Math.min(RR - R, s.cx));
      if (s.drag && (s.cx <= RL + R || s.cx >= RR - R)) s.drag = { x: E.px, cx: s.cx };
      s.shownN += (s.n - s.shownN) * Math.min(1, dt * 12);
      s.pops.forEach(function (p) { p.t += dt; }); s.pops = s.pops.filter(function (p) { return p.t < 0.35; });
      // 戦闘中・攻城中は止まる
      if (s.fight) {
        var f = s.fight; f.acc += dt * Math.max(25, (s.n + f.ev.n) * 0.9);
        while (f.acc >= 1 && s.n > 0 && f.ev.n > 0) { f.acc -= 1; s.n--; f.ev.n--; E.addScore(15, true); E.burst(s.cx + E.rnd(-20, 20), CY - 30 + E.rnd(-8, 8), E.pick(['#74c0fc', '#ff6b6b', '#fff']), 3, 140, 2.5); if (Math.random() < 0.3) E.sfx(E.rnd(300, 600), 0.04, 'square', 0.03); }
        if (f.ev.n <= 0) { s.fight = null; E.text(s.cx, CY - 70, T({ ja: '撃破！', en: 'BEATEN!' }), '#ffd43b', 28); E.sfx(880, 0.15, 'square', 0.05); }
        if (s.n <= 0) return E.die({ x: s.cx, y: CY, color: '#74c0fc' });
        return;
      }
      if (s.siege) {
        var g = s.siege; g.acc += dt * Math.min(60, 12 + s.n * 0.5);
        if (g.ev.t === 'boss' && g.ev.hp > 0) { // ボスの攻撃：赤い場所が出たあとに踏みつけ／火
          if (g.hitT > 0) g.hitT -= dt;
          if (!g.warn) { g.next -= dt; if (g.next <= 0) g.warn = { x: Math.max(RL + 60, Math.min(RR - 60, s.cx + E.rnd(-30, 30))), t: 0, dur: g.ev.kind === 'dragon' ? 0.8 : 1.0 }; }
          else {
            g.warn.t += dt;
            if (g.warn.t >= g.warn.dur) {
              var wx = g.warn.x, kill = s.countWhere(function (x) { return Math.abs(x - wx) < 62; }); g.hitX = wx; g.hitT = 0.4; g.warn = null; g.next = g.ev.kind === 'dragon' ? 1.3 : 1.7;
              if (g.ev.kind === 'dragon') { E.sfx(140, 0.5, 'sawtooth', 0.07, 0.4); E.flash('#ff922b', 0.25); E.burst(wx, CY, '#ff922b', 30, 260, 4); } else { E.boom(0.35); E.burst(wx, CY + 20, '#ced4da', 24, 240, 4); }
              E.shake(12);
              if (kill > 0) s.change(E, s.n - kill, wx, CY - 60); else E.text(s.cx, CY - 70, T({ ja: 'よけた！', en: 'DODGED!' }), '#7ef0c6', 24);
            }
          }
        }
        while (g.acc >= 1 && s.n > 0 && g.ev.hp > 0) { g.acc -= 1; s.n--; g.ev.hp--; E.addScore(20, true); s.flyers.push({ x: s.cx + E.rnd(-R, R), y: CY + E.rnd(-10, 10), tx: E.W / 2 + E.rnd(-50, 50), ty: s.sy(g.ev.d) + 40, t: 0 }); }
        s.flyers.forEach(function (f) { f.t += dt / 0.4; if (f.t >= 1 && !f.hit) { f.hit = true; E.burst(f.tx, f.ty, E.pick(['#ffd43b', '#fff', '#ff922b']), 4, 160, 2.5); E.sfx(E.rnd(500, 900), 0.04, 'square', 0.03); E.shake(1.5); } });
        s.flyers = s.flyers.filter(function (f) { return f.t < 1.1; });
        if (g.ev.hp <= 0 && !g.won) { g.won = true; E.boom(0.4); E.shake(16); E.flash('#fff3b0', 0.5); E.firework(E.W / 2, s.sy(g.ev.d)); E.firework(E.W / 2 - 80, s.sy(g.ev.d) + 40); E.text(E.W / 2, 300, g.ev.t === 'boss' ? T(g.ev.kind === 'dragon' ? { ja: 'ドラゴンをたおした！', en: 'DRAGON DOWN!' } : { ja: '巨人をたおした！', en: 'GIANT DOWN!' }) : T({ ja: '城を落とした！', en: 'CASTLE TAKEN!' }), '#ffd43b', 34); var rt = s.th.rate, r = s.n >= rt[0] ? 3 : s.n >= rt[1] ? 2 : 1; return E.stageClear(s.n * 20, r); }
        if (s.n <= 0 && g.ev.hp > 0) return E.die({ x: s.cx, y: CY, color: '#74c0fc' });
        return;
      }
      s.dist += SPEED * dt;
      for (i = 0; i < s.ev.length; i++) {
        var e = s.ev[i]; if (e.done) continue; var y = s.sy(e.d);
        if (e.t === 'saw') { e.x = E.W / 2 + Math.sin(s.t * 1.6 + e.ph) * 120; }
        if (e.t === 'wall') { e.x = E.W / 2 + Math.sin(s.t * 1.2 + e.ph) * 105; }
        if (y < CY - 30) continue;
        if (e.t === 'gate') {
          e.done = true; var side = s.cx < E.W / 2 ? 0 : 1, op = e.ops[side]; e.hit = side;
          s.change(E, apply(s.n, op), s.cx, CY - 60);
          if (s.n <= 0) return E.die({ x: s.cx, y: CY, color: '#74c0fc' });
        } else if (e.t === 'enemy') { e.done = true; s.fight = { ev: e, acc: 0 }; E.sfx(300, 0.2, 'sawtooth', 0.05); E.shake(6); }
        else if (e.t === 'saw' && y >= CY) {
          e.done = true; var kill = 0; for (var k = 0; k < Math.min(s.n, 400); k++) { var o = offs(k); if (Math.abs(s.cx + o.x - e.x) < 58) kill++; }
          if (s.n > 400) kill = Math.round(kill * s.n / 400);
          if (kill > 0) { s.change(E, s.n - kill, e.x, CY - 50); E.burst(e.x, CY, '#ff6b6b', 20, 260, 3); }
          else E.text(s.cx, CY - 60, T({ ja: 'よけた！', en: 'DODGED!' }), '#7ef0c6', 22);
          if (s.n <= 0) return E.die({ x: s.cx, y: CY, color: '#74c0fc' });
        } else if ((e.t === 'pit' || e.t === 'wall') && y >= CY) {
          e.done = true; var gx = e.x, x0 = e.x0, x1 = e.x1;
          var lost = e.t === 'pit' ? s.countWhere(function (x) { return x > x0 && x < x1; }) : s.countWhere(function (x) { return Math.abs(x - gx) > 58; });
          if (lost > 0) { s.change(E, s.n - lost, s.cx, CY - 50); E.burst(s.cx, CY, s.th === THEMES[2] ? '#ff922b' : '#495057', 16, 200, 3); }
          else E.text(s.cx, CY - 60, T({ ja: 'セーフ！', en: 'SAFE!' }), '#7ef0c6', 22);
          if (s.n <= 0) return E.die({ x: s.cx, y: CY, color: '#74c0fc' });
        } else if (e.t === 'recruit' && y >= CY - 10) {
          e.done = true;
          if (Math.abs(s.cx - e.x) < s.rad() + 26) { e.got = true; s.change(E, s.n + e.n, e.x, CY - 60); E.text(e.x, CY - 95, T({ ja: '仲間になった！', en: 'JOINED!' }), '#ffe066', 20); }
        } else if ((e.t === 'castle' || e.t === 'boss') && y >= CY - 250) { e.done = true; s.siege = { ev: e, acc: 0, next: 1.2, warn: null, hitT: 0 }; E.text(E.W / 2, CY - 90, T({ ja: '突撃！', en: 'CHARGE!' }), '#ffd43b', 34); if (e.t === 'boss') E.text(E.W / 2, CY - 50, T({ ja: '赤い場所からにげて！', en: 'Dodge the red zone!' }), '#ff8787', 20); E.sfx(523, 0.1, 'square', 0.05); E.sfx(784, 0.2, 'square', 0.05, 0, 0.1); }
      }
    },
    person: function (c, x, y, col, sc) {
      sc = sc || 1; c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(x, y + 4 * sc, 4 * sc, 1.8 * sc, 0, 0, 6.283); c.fill();
      c.fillStyle = col; c.beginPath(); c.arc(x, y, 3.6 * sc, 0, 6.283); c.fill(); c.beginPath(); c.arc(x, y - 5 * sc, 2.6 * sc, 0, 6.283); c.fill();
      c.fillStyle = 'rgba(255,255,255,.45)'; c.beginPath(); c.arc(x - 0.9 * sc, y - 5.8 * sc, 1 * sc, 0, 6.283); c.fill();
    },
    drawBoss: function (c, E, e, y) {
      var W = E.W, cx = W / 2, cy = y - 70, hit = this.siege && this.siege.ev === e && this.flyers.length > 0, wob = hit ? Math.sin(E.t * 40) * 2 : 0;
      c.save(); c.translate(cx + wob, cy);
      if (e.kind === 'giant') {
        c.fillStyle = '#7048e8'; c.fillRect(-70, 10, 140, 90); // 体
        c.fillStyle = '#9775fa'; c.beginPath(); c.arc(0, -20, 58, 0, 6.283); c.fill(); // 頭
        c.fillStyle = '#7048e8'; c.fillRect(-110, 20, 40, 70); c.fillRect(70, 20, 40, 70); // 腕
        c.fillStyle = '#fff'; c.beginPath(); c.arc(-22, -28, 13, 0, 6.283); c.arc(22, -28, 13, 0, 6.283); c.fill();
        c.fillStyle = '#212529'; c.beginPath(); c.arc(-20, -25, 6, 0, 6.283); c.arc(24, -25, 6, 0, 6.283); c.fill();
        c.fillStyle = '#495057'; c.fillRect(-26, 4, 52, 8); c.fillStyle = '#fff'; c.fillRect(-20, 4, 8, 6); c.fillRect(12, 4, 8, 6);
        c.fillStyle = '#fab005'; c.beginPath(); c.moveTo(-40, -66); c.lineTo(-24, -100); c.lineTo(-8, -72); c.lineTo(8, -102); c.lineTo(24, -72); c.lineTo(40, -98); c.lineTo(44, -62); c.closePath(); c.fill();
      } else {
        var fl = Math.sin(E.t * 6) * 10;
        c.fillStyle = '#2b8a3e'; c.beginPath(); c.moveTo(-40, 10); c.lineTo(-150, -50 + fl); c.lineTo(-120, 30); c.lineTo(-80, 50); c.fill(); c.beginPath(); c.moveTo(40, 10); c.lineTo(150, -50 + fl); c.lineTo(120, 30); c.lineTo(80, 50); c.fill(); // 翼
        c.fillStyle = '#37b24d'; c.beginPath(); c.ellipse(0, 40, 62, 56, 0, 0, 6.283); c.fill(); // 体
        c.fillStyle = '#ffe066'; c.beginPath(); c.ellipse(0, 50, 34, 40, 0, 0, 6.283); c.fill();
        c.fillStyle = '#40c057'; c.beginPath(); c.ellipse(0, -30, 48, 40, 0, 0, 6.283); c.fill(); // 頭
        c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-36, -60); c.lineTo(-28, -92); c.lineTo(-18, -62); c.fill(); c.beginPath(); c.moveTo(36, -60); c.lineTo(28, -92); c.lineTo(18, -62); c.fill(); // 角
        c.fillStyle = '#ffd43b'; c.beginPath(); c.arc(-18, -38, 9, 0, 6.283); c.arc(18, -38, 9, 0, 6.283); c.fill();
        c.fillStyle = '#212529'; c.fillRect(-20, -46, 4, 16); c.fillRect(16, -46, 4, 16);
        c.fillStyle = '#c92a2a'; c.beginPath(); c.ellipse(0, -8, 22, 9, 0, 0, 6.283); c.fill();
        if (this.siege && this.siege.warn) { c.fillStyle = 'rgba(255,146,43,.8)'; c.beginPath(); c.arc(0, -4, 8 + Math.random() * 6, 0, 6.283); c.fill(); }
      }
      c.restore();
      // HPバー
      var hpMax = e.hpMax || (e.hpMax = e.hp), bw = 200; c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(cx - bw / 2, cy - 130, bw, 14); c.fillStyle = '#ff6b6b'; c.fillRect(cx - bw / 2, cy - 130, bw * Math.max(0, e.hp) / hpMax, 14);
      E.outlined(c, 'HP ' + e.hp, cx, cy - 148, 24, e.hp > this.n ? '#ff8787' : '#ffd43b');
    },
    draw: function (c, E) {
      var s = this, W = E.W, H = E.H, i;
      var th = s.th || THEMES[0]; c.fillStyle = th.ground; c.fillRect(0, 0, W, H);
      if (!s.ev) return;
      // 道（流れるしま）
      c.fillStyle = th.road; c.fillRect(RL - 8, 0, RR - RL + 16, H);
      c.fillStyle = th.stripe; var off = (s.dist % 60); for (var y = -60 + off; y < H; y += 60) c.fillRect(RL - 8, y, RR - RL + 16, 30);
      c.fillStyle = '#fff'; c.fillRect(RL - 10, 0, 4, H); c.fillRect(RR + 6, 0, 4, H);
      // 道ばたの木
      var stg = THEMES.indexOf(th);
      for (y = -80 + (s.dist % 80); y < H; y += 80) { [16, W - 16].forEach(function (x) {
        if (stg === 1) { c.fillStyle = th.tree[0]; c.beginPath(); c.moveTo(x, y - 18); c.lineTo(x + 13, y + 12); c.lineTo(x - 13, y + 12); c.fill(); c.fillStyle = th.tree[1]; c.beginPath(); c.moveTo(x, y - 18); c.lineTo(x + 6, y - 5); c.lineTo(x - 6, y - 5); c.fill(); }
        else if (stg === 2) { c.fillStyle = th.tree[0]; c.beginPath(); c.arc(x, y, 12, 0, 6.283); c.fill(); c.fillStyle = th.tree[1]; c.globalAlpha = 0.5 + 0.4 * Math.sin(s.t * 4 + y); c.beginPath(); c.arc(x - 2, y - 2, 4, 0, 6.283); c.fill(); c.globalAlpha = 1; }
        else { c.fillStyle = th.tree[0]; c.beginPath(); c.arc(x, y, 13, 0, 6.283); c.fill(); c.fillStyle = th.tree[1]; c.beginPath(); c.arc(x - 3, y - 3, 7, 0, 6.283); c.fill(); }
      }); }
      // コースのもの
      s.ev.forEach(function (e) {
        var y = s.sy(e.d); if (y < (e.t === 'recruit' ? 150 : 60) || y > H + 80) return;
        if (e.t === 'gate') {
          [0, 1].forEach(function (side) {
            var op = e.ops[side], x0 = side ? W / 2 + 2 : RL, x1 = side ? RR : W / 2 - 2, gd = good(op), used = e.done && e.hit === side;
            c.fillStyle = gd ? 'rgba(77,171,247,' + (used ? 0.15 : 0.5) + ')' : 'rgba(255,107,107,' + (used ? 0.15 : 0.5) + ')'; c.fillRect(x0, y - 26, x1 - x0, 52);
            c.fillStyle = gd ? '#1c7ed6' : '#e03131'; c.fillRect(x0, y - 30, 6, 60); c.fillRect(x1 - 6, y - 30, 6, 60); c.fillRect(x0, y - 30, x1 - x0, 5);
            E.outlined(c, (op[0] === 'x' ? '×' : op[0]) + op[1], (x0 + x1) / 2, y + 2, 30, '#fff');
          });
        } else if (e.t === 'enemy' && e.n > 0) {
          for (var k = 0; k < Math.min(e.n, 200); k++) { var o = offs(k); s.person(c, e.x + o.x, y + o.y - 20, '#e03131', 1); }
          E.outlined(c, String(e.n), e.x, y - 50 - Math.sqrt(e.n) * 3, 20, '#ff8787');
        } else if (e.t === 'saw') {
          c.fillStyle = '#868e96'; c.fillRect(RL, y - 3, RR - RL, 6);
          c.save(); c.translate(e.x, y); c.rotate(s.t * 14); c.fillStyle = '#ced4da';
          c.beginPath(); for (var q = 0; q < 16; q++) { var a = q / 16 * 6.283, rr = q % 2 ? 46 : 56; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.closePath(); c.fill();
          c.fillStyle = '#495057'; c.beginPath(); c.arc(0, 0, 14, 0, 6.283); c.fill(); c.restore();
        } else if (e.t === 'pit') {
          var lava = stg === 2; c.fillStyle = lava ? '#e8590c' : '#1b2733'; c.fillRect(e.x0, y - 26, e.x1 - e.x0, 52);
          c.fillStyle = lava ? '#ffd43b' : '#34495e'; for (var q2 = 0; q2 < 5; q2++) { var bx2 = e.x0 + ((q2 * 47 + s.t * (lava ? 30 : 0)) % (e.x1 - e.x0 - 16)) + 8; c.beginPath(); c.arc(bx2, y + Math.sin(s.t * 3 + q2) * 10, lava ? 6 : 3, 0, 6.283); c.fill(); }
          c.strokeStyle = lava ? '#ff922b' : '#868e96'; c.lineWidth = 4; c.strokeRect(e.x0 + 2, y - 24, e.x1 - e.x0 - 4, 48); c.lineWidth = 1;
          E.outlined(c, lava ? T({ ja: '溶岩', en: 'LAVA' }) : T({ ja: '落とし穴', en: 'PIT' }), (e.x0 + e.x1) / 2, y + 2, 18, '#fff');
        } else if (e.t === 'wall') {
          var g0 = e.x - 58, g1 = e.x + 58; c.fillStyle = '#a0522d'; c.fillRect(RL, y - 14, g0 - RL, 28); c.fillRect(g1, y - 14, RR - g1, 28);
          c.fillStyle = '#7a3e22'; for (var bk = RL; bk < RR; bk += 24) { if (bk + 20 < g0 || bk > g1) { c.fillRect(bk, y - 1, 20, 2); } }
          c.fillStyle = '#ffd43b'; c.fillRect(g0 - 4, y - 18, 4, 36); c.fillRect(g1, y - 18, 4, 36);
        } else if (e.t === 'recruit' && !e.got) {
          for (var k2 = 0; k2 < Math.min(e.n, 120); k2++) { var o3 = offs(k2); s.person(c, e.x + o3.x, y + o3.y - 10 + Math.sin(s.t * 6 + k2) * 1.2, '#adb5bd', 1); }
          E.outlined(c, '+' + e.n, e.x, y - 30 - Math.sqrt(e.n) * 3, 22, '#ffe066');
        } else if (e.t === 'boss') {
          s.drawBoss(c, E, e, y);
        } else if (e.t === 'castle') {
          var cy = y - 60; c.fillStyle = '#868e96'; c.fillRect(W / 2 - 110, cy - 30, 220, 110); c.fillStyle = '#adb5bd'; for (var b = 0; b < 8; b++) c.fillRect(W / 2 - 110 + b * 29, cy - 46, 16, 18);
          c.fillStyle = '#495057'; c.fillRect(W / 2 - 150, cy - 70, 44, 150); c.fillRect(W / 2 + 106, cy - 70, 44, 150);
          c.fillStyle = '#e03131'; c.beginPath(); c.moveTo(W / 2 - 154, cy - 70); c.lineTo(W / 2 - 128, cy - 110); c.lineTo(W / 2 - 102, cy - 70); c.fill(); c.beginPath(); c.moveTo(W / 2 + 102, cy - 70); c.lineTo(W / 2 + 128, cy - 110); c.lineTo(W / 2 + 154, cy - 70); c.fill();
          c.fillStyle = '#343a40'; c.beginPath(); c.arc(W / 2, cy + 50, 30, Math.PI, 0); c.fillRect(W / 2 - 30, cy + 50, 60, 30); c.fill();
          E.outlined(c, 'HP ' + e.hp, W / 2, cy - 70, 26, e.hp > s.n ? '#ff8787' : '#ffd43b');
        }
      });
      // ボスの攻撃（赤い予告→踏みつけ／火）
      var g = s.siege;
      if (g && g.ev.t === 'boss') {
        if (g.warn) { var wa = 0.25 + 0.25 * Math.sin(g.warn.t * 30); c.fillStyle = 'rgba(255,40,40,' + wa + ')'; c.fillRect(g.warn.x - 62, CY - 120, 124, 210); c.strokeStyle = '#ff6b6b'; c.lineWidth = 3; c.strokeRect(g.warn.x - 62, CY - 120, 124, 210); c.lineWidth = 1; E.outlined(c, '!', g.warn.x, CY - 135, 30, '#ff6b6b'); }
        if (g.hitT > 0) {
          var hk = g.hitT / 0.4;
          if (g.ev.kind === 'dragon') { var by2 = s.sy(g.ev.d) + 10; var gr = c.createLinearGradient(0, by2, 0, CY + 90); gr.addColorStop(0, 'rgba(255,212,59,' + hk + ')'); gr.addColorStop(1, 'rgba(255,107,0,' + hk + ')'); c.fillStyle = gr; c.beginPath(); c.moveTo(W / 2 - 14, by2); c.lineTo(W / 2 + 14, by2); c.lineTo(g.hitX + 66, CY + 90); c.lineTo(g.hitX - 66, CY + 90); c.fill(); }
          else { c.fillStyle = 'rgba(117,85,212,' + Math.min(1, hk * 1.6) + ')'; c.beginPath(); c.ellipse(g.hitX, CY - 10 - (1 - hk) * 30, 66, 46, 0, 0, 6.283); c.fill(); c.fillStyle = 'rgba(0,0,0,' + 0.3 * hk + ')'; c.beginPath(); c.ellipse(g.hitX, CY + 30, 70, 16, 0, 0, 6.283); c.fill(); }
        }
      }
      // 突撃していく仲間
      s.flyers.forEach(function (f) { var k = Math.min(1, f.t); s.person(c, f.x + (f.tx - f.x) * k, f.y + (f.ty - f.y) * k - Math.sin(k * Math.PI) * 60, '#1c7ed6', 1); });
      // 仲間の群れ（増えた分はぽんっと出てくる）
      var bob = Math.sin(s.t * 14) * 1.2, popMap = {}; s.pops.forEach(function (p) { popMap[p.i] = p.t; });
      for (i = Math.min(s.n, 300) - 1; i >= 0; i--) { var o2 = offs(i), sc = popMap[i] !== undefined ? 0.4 + popMap[i] / 0.35 * 0.6 : 1; s.person(c, s.cx + o2.x, CY + o2.y + (i % 2 ? bob : -bob), '#1c7ed6', sc); }
      // 人数の吹き出し
      var R = s.rad(), by = CY - R * 0.7 - 26; c.fillStyle = 'rgba(0,0,0,.55)'; c.beginPath(); c.roundRect ? c.roundRect(s.cx - 32, by - 15, 64, 30, 15) : c.rect(s.cx - 32, by - 15, 64, 30); c.fill();
      E.outlined(c, String(Math.round(s.shownN)), s.cx, by, 20, '#fff');
      if (E.state === 'play' && s.dist < 220) E.outlined(c, T({ ja: 'なぞって左右に動かそう', en: 'Drag to steer' }), W / 2, 420, 18, '#fff');
    }
  });
})();
