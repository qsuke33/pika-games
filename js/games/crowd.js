/* ぞろぞろゾンビ：ゾンビの群れを左右に動かして、人間にかみついて仲間（ゾンビ）を増やす。
   緑のゲート（＋・×）で増え、青いゲート（−・÷＝ワクチン）で減る。逃げまどう人間にさわるとゾンビになる。
   武装した警官・兵士の群れとは相打ち、回る刃に当たった分も減る。最後にバリケード・ボスへ全員で突撃！
   左右はなぞって動かす（指を動かした分だけ動く）。3ステージ（住宅街・病院・ショッピングモール）。2・3面はボス戦。 */
(function () {
  var T = function (o) { return E.T(o); };
  var RL = 40, RR = 380;          // 道の左右
  var CY = 600;                   // 群れのいる高さ
  var SPEED = 150;                // 進む速さ
  var SP = 4.4;                   // 群れの間隔
  var MAXN = 999;
  // コース：d=スタートからの距離。ステージごと
  var COURSES = [
    [ // 1 住宅街：人間をかむ・警官・回る刃・バリケード
      { d: 260, t: 'gate', ops: [['+', 10], ['x', 2]] },
      { d: 500, t: 'human', x: 110, n: 12, run: 0 },
      { d: 760, t: 'gate', ops: [['x', 3], ['-', 4]] },
      { d: 1010, t: 'enemy', n: 12 },
      { d: 1260, t: 'human', x: 300, n: 20, run: 40 },
      { d: 1500, t: 'saw' },
      { d: 1740, t: 'gate', ops: [['÷', 2], ['x', 2]] },
      { d: 1990, t: 'enemy', n: 40 },
      { d: 2240, t: 'gate', ops: [['-', 25], ['+', 30]] },
      { d: 2480, t: 'human', x: 140, n: 30, run: 45 },
      { d: 2720, t: 'gate', ops: [['x', 2], ['+', 15]] },
      { d: 3050, t: 'castle', hp: 110 }
    ],
    [ // 2 病院：落とし穴・すきま壁・装甲ブルドーザー
      { d: 260, t: 'gate', ops: [['+', 15], ['x', 2]] },
      { d: 500, t: 'human', x: 95, n: 15, run: 45 },
      { d: 760, t: 'gate', ops: [['x', 3], ['-', 10]] },
      { d: 1000, t: 'pit', x0: 205, x1: RR },
      { d: 1240, t: 'enemy', n: 50 },
      { d: 1480, t: 'gate', ops: [['÷', 2], ['x', 3]] },
      { d: 1720, t: 'wall' },
      { d: 1960, t: 'human', x: 320, n: 30, run: 55 },
      { d: 2200, t: 'gate', ops: [['+', 40], ['x', 2]] },
      { d: 2440, t: 'enemy', n: 110 },
      { d: 2680, t: 'pit', x0: RL, x1: 225 },
      { d: 2920, t: 'gate', ops: [['x', 2], ['-', 30]] },
      { d: 3250, t: 'boss', kind: 'dozer', hp: 260 }
    ],
    [ // 3 ショッピングモール：刃・壁・穴・攻撃ヘリ
      { d: 260, t: 'gate', ops: [['x', 2], ['+', 20]] },
      { d: 480, t: 'human', x: 320, n: 20, run: 55 },
      { d: 720, t: 'pit', x0: 130, x1: 290 },
      { d: 960, t: 'gate', ops: [['-', 20], ['x', 3]] },
      { d: 1200, t: 'saw' },
      { d: 1440, t: 'enemy', n: 70 },
      { d: 1680, t: 'gate', ops: [['x', 2], ['+', 50]] },
      { d: 1920, t: 'wall' },
      { d: 2140, t: 'human', x: 95, n: 40, run: 60 },
      { d: 2380, t: 'pit', x0: 200, x1: RR },
      { d: 2600, t: 'gate', ops: [['x', 3], ['÷', 3]] },
      { d: 2840, t: 'enemy', n: 160 },
      { d: 3080, t: 'saw' },
      { d: 3300, t: 'gate', ops: [['+', 60], ['x', 2]] },
      { d: 3620, t: 'boss', kind: 'heli', hp: 450 }
    ]
  ];
  var THEMES = [
    { name: { ja: '住宅街', en: 'Suburbs' }, ground: '#2f4a33', road: '#4a4f57', stripe: '#444950', side: 'house', rate: [60, 20] },
    { name: { ja: '病院', en: 'Hospital' }, ground: '#8795a1', road: '#d5dde3', stripe: '#c7d0d7', side: 'bed', rate: [100, 40] },
    { name: { ja: 'ショッピングモール', en: 'Shopping Mall' }, ground: '#3b3346', road: '#c9b8a6', stripe: '#bba997', side: 'shop', rate: [150, 50] }
  ];
  var SHIRTS = ['#495057', '#5f3dc4', '#862e9c', '#1864ab', '#5c940d', '#a61e4d', '#e8590c', '#364fc7'];
  var HSHIRTS = ['#ff8787', '#74c0fc', '#ffd43b', '#f783ac', '#63e6be', '#ffa94d', '#e599f7'];
  var COURSE;
  function good(op) { return op[0] === '+' || op[0] === 'x'; }
  function apply(n, op) { return op[0] === '+' ? n + op[1] : op[0] === 'x' ? n * op[1] : op[0] === '-' ? n - op[1] : Math.floor(n / op[1]); }
  function offs(i) { var r = SP * Math.sqrt(i), a = i * 2.39996; return { x: Math.cos(a) * r, y: Math.sin(a) * r * 0.7 }; }

  E.run({
    id: 'crowd', emoji: '🧟', STAGES: 3, tapStart: true,
    name: { ja: 'ぞろぞろゾンビ', en: 'Zombie Horde' },
    howto: { ja: 'なぞってゾンビの群れを左右に動かそう。緑のゲート（＋・×）で仲間が増え、青いゲート（−・÷）は減ります。<br>逃げる人間にさわると、かみついてゾンビの仲間に！ 武装した警官や兵士とは相打ち、回る刃に当たった分も減る。<br>ゴールのバリケードやボスより多い数で突撃すればクリア！ ボスの攻撃は群れを動かしてよけよう。',
             en: 'Drag to steer your zombie horde. Green gates (+, ×) add zombies; blue gates (−, ÷) take them away.<br>Touch fleeing humans to bite them into your horde! Armed police and soldiers trade one-for-one, and spinning blades cut down anyone they touch.<br>Storm the barricade (or boss) with more zombies than it has HP to win! Steer away from boss attacks.' },
    newItems: function (E) {
      var k = E.stage, out = [], self = this, p = function (kind) { return function (c, x, y) { for (var i = 0; i < 5; i++) { var o = offs(i); self.person(c, x + o.x * 1.4, y + o.y * 1.4 + 3, kind, 0.9, i); } }; };
      if (k === 1) out.push(
        { text: T({ ja: '人間にさわると、かんで仲間に！', en: 'Touch humans to bite them!' }), icon: p('h') },
        { text: T({ ja: '武装した警官とは相打ち', en: 'Armed police fight back' }), icon: p('s') });
      if (k === 2) out.push(
        { text: T({ ja: '穴や壁は、群れのはしが落ちる', en: 'Pits and walls catch your edges' }), icon: function (c, x, y) { c.fillStyle = '#1b2733'; c.fillRect(x - 14, y - 8, 28, 16); } },
        { text: T({ ja: 'ボスの装甲車：赤い場所からにげよう', en: 'Armored dozer: flee the red zone' }), icon: function (c, x, y) { c.fillStyle = '#fab005'; c.fillRect(x - 12, y - 8, 24, 16); c.fillStyle = '#495057'; c.fillRect(x - 14, y + 8, 28, 4); c.fillRect(x - 14, y - 12, 28, 4); } });
      if (k === 3) out.push(
        { text: T({ ja: '刃・壁・穴がいっぱい', en: 'Blades, walls and pits everywhere' }), icon: function (c, x, y) { c.fillStyle = '#ced4da'; c.beginPath(); for (var q = 0; q < 12; q++) { var a = q / 12 * 6.283, rr = q % 2 ? 8 : 12; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.fill(); } },
        { text: T({ ja: 'ボスの攻撃ヘリ：ミサイルをよけよう', en: 'Gunship boss: dodge the missiles' }), icon: function (c, x, y) { c.fillStyle = '#495057'; c.beginPath(); c.ellipse(x, y, 12, 7, 0, 0, 6.283); c.fill(); c.fillRect(x - 16, y - 10, 32, 2); } });
      return out;
    },
    goalText: function (E) { var th = THEMES[E.stage - 1]; return T(th.name) + T(E.stage === 1 ? { ja: '：バリケードを破ろう！', en: ': break the barricade!' } : E.stage === 2 ? { ja: '：大群で装甲車をたおそう！', en: ': wreck the armored dozer!' } : { ja: '：大群で攻撃ヘリを落とそう！', en: ': bring down the gunship!' }); },
    progress: function (E) { return { v: Math.min(1, this.dist / COURSE[COURSE.length - 1].d), text: T({ ja: 'ゴールまで ' + Math.max(0, Math.ceil((COURSE[COURSE.length - 1].d - this.dist) / 10)) + 'm', en: Math.max(0, Math.ceil((COURSE[COURSE.length - 1].d - this.dist) / 10)) + 'm to go' }) }; },
    hudRight: function (c, E, x, y) { E.outlined(c, '🧟 ' + this.n, x, y + 4, 20, '#a9e34b', 'right'); },
    init: function () {},
    setupStage: function (E) {
      var s = this; COURSE = COURSES[E.stage - 1]; s.th = THEMES[E.stage - 1]; s.n = 5; s.shownN = 5; s.cx = E.W / 2; s.dist = 0; s.drag = null; s.fight = null; s.siege = null; s.pops = []; s.flyers = []; s.t = 0; s.splats = [];
      s.ev = COURSE.map(function (c) { var o = {}; for (var k in c) o[k] = c[k]; o.done = false; o.x = c.x || E.W / 2; o.ph = Math.random() * 6; return o; });
    },
    onDown: function (x, y) { this.drag = { x: x, cx: this.cx }; },
    onUp: function () { this.drag = null; },
    rad: function () { return Math.min(150, SP * Math.sqrt(Math.max(1, this.n)) + 4); },
    sy: function (d) { return CY - (d - this.dist); }, // 距離→画面のy
    // 血のあと（道に残って、いっしょに流れていく）
    splat: function (x, y, size) { var s = this; s.splats.push({ x: x, d: s.dist + (CY - y), r: size || E.rnd(5, 11), a: Math.random() * 6.283, k: E.irnd(3, 6) }); if (s.splats.length > 90) s.splats.shift(); },
    blood: function (E, x, y, n) { E.burst(x, y, '#c92a2a', n || 10, 180, 3, 0.6); E.burst(x, y, '#e03131', Math.ceil((n || 10) / 2), 110, 2, 0.6); },
    change: function (E, nn, x, y) {
      var s = this, before = s.n; s.n = Math.max(0, Math.min(MAXN, nn)); var dlt = s.n - before;
      E.text(x, y, (dlt >= 0 ? '+' : '') + dlt, dlt >= 0 ? '#a9e34b' : '#ff6b6b', dlt >= 0 ? 30 : 26);
      if (dlt > 0) { E.addScore(dlt * 10); E.sfx(220, 0.12, 'sawtooth', 0.05, 0.7); E.sfx(330, 0.15, 'square', 0.04, 1.3, 0.06); for (var i = 0; i < Math.min(40, dlt); i++) s.pops.push({ i: before + i, t: 0 }); E.burst(s.cx, CY, '#a9e34b', 14, 200, 3); }
      else if (dlt < 0) { E.sfx(160, 0.22, 'sawtooth', 0.06, 0.5); E.shake(6); s.blood(E, s.cx, CY, 18); for (var j = 0; j < Math.min(8, -dlt); j++) s.splat(s.cx + E.rnd(-s.rad(), s.rad()), CY + E.rnd(-12, 12)); }
    },
    // 群れのうち、条件にあう位置の数を数える（多いときは比率で）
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
        var f = s.fight; f.acc += dt * Math.max(25, (s.n + f.ev.n) * 0.9); f.flash = (f.flash || 0) - dt;
        while (f.acc >= 1 && s.n > 0 && f.ev.n > 0) {
          f.acc -= 1; s.n--; f.ev.n--; E.addScore(15, true);
          var bx = s.cx + E.rnd(-20, 20), byy = CY - 30 + E.rnd(-8, 8); s.blood(E, bx, byy, 4);
          if (Math.random() < 0.35) s.splat(bx + E.rnd(-15, 15), byy + E.rnd(-10, 10), E.rnd(4, 8));
          if (Math.random() < 0.3) { E.sfx(E.rnd(700, 1100), 0.03, 'square', 0.025); f.flash = 0.05; }
        }
        if (f.ev.n <= 0) { s.fight = null; E.text(s.cx, CY - 70, T({ ja: '撃破！', en: 'OVERRUN!' }), '#ffd43b', 28); E.sfx(180, 0.25, 'sawtooth', 0.05, 0.6); }
        if (s.n <= 0) return E.die({ x: s.cx, y: CY, color: '#82c91e' });
        return;
      }
      if (s.siege) {
        var g = s.siege; g.acc += dt * Math.min(60, 12 + s.n * 0.5);
        if (g.ev.t === 'boss' && g.ev.hp > 0) { // ボスの攻撃：赤い場所が出たあとに突進／ミサイル
          if (g.hitT > 0) g.hitT -= dt;
          if (!g.warn) { g.next -= dt; if (g.next <= 0) g.warn = { x: Math.max(RL + 60, Math.min(RR - 60, s.cx + E.rnd(-30, 30))), t: 0, dur: g.ev.kind === 'heli' ? 0.9 : 1.0 }; }
          else {
            g.warn.t += dt;
            if (g.warn.t >= g.warn.dur) {
              var wx = g.warn.x, kill = s.countWhere(function (x) { return Math.abs(x - wx) < 62; }); g.hitX = wx; g.hitT = 0.4; g.warn = null; g.next = g.ev.kind === 'heli' ? 1.3 : 1.7;
              E.boom(0.4); E.flash(g.ev.kind === 'heli' ? '#ff922b' : '#fff', 0.25); E.burst(wx, CY, g.ev.kind === 'heli' ? '#ff922b' : '#ced4da', 26, 260, 4); E.ring(wx, CY, '#ffd43b', 80);
              E.shake(12);
              if (kill > 0) s.change(E, s.n - kill, wx, CY - 60); else E.text(s.cx, CY - 70, T({ ja: 'よけた！', en: 'DODGED!' }), '#7ef0c6', 24);
            }
          }
        }
        while (g.acc >= 1 && s.n > 0 && g.ev.hp > 0) { g.acc -= 1; s.n--; g.ev.hp--; E.addScore(20, true); s.flyers.push({ x: s.cx + E.rnd(-R, R), y: CY + E.rnd(-10, 10), tx: E.W / 2 + E.rnd(-60, 60), ty: s.sy(g.ev.d) + E.rnd(10, 60), t: 0, i: E.irnd(0, 7) }); }
        s.flyers.forEach(function (f) { f.t += dt / 0.4; if (f.t >= 1 && !f.hit) { f.hit = true; s.blood(E, f.tx, f.ty, 4); E.burst(f.tx, f.ty, '#ffd43b', 2, 140, 2); E.sfx(E.rnd(150, 300), 0.04, 'sawtooth', 0.03); E.shake(1.5); } });
        s.flyers = s.flyers.filter(function (f) { return f.t < 1.1; });
        if (g.ev.hp <= 0 && !g.won) { g.won = true; E.boom(0.5); E.shake(18); E.flash('#fff3b0', 0.5); E.firework(E.W / 2, s.sy(g.ev.d)); E.firework(E.W / 2 - 80, s.sy(g.ev.d) + 40); E.burst(E.W / 2, s.sy(g.ev.d), '#ff922b', 40, 320, 5); E.text(E.W / 2, 300, g.ev.t === 'boss' ? T(g.ev.kind === 'heli' ? { ja: '攻撃ヘリを落とした！', en: 'GUNSHIP DOWN!' } : { ja: '装甲車をこわした！', en: 'DOZER WRECKED!' }) : T({ ja: 'バリケードを破った！', en: 'BARRICADE BROKEN!' }), '#ffd43b', 32); var rt = s.th.rate, r = s.n >= rt[0] ? 3 : s.n >= rt[1] ? 2 : 1; return E.stageClear(s.n * 20, r); }
        if (s.n <= 0 && g.ev.hp > 0) return E.die({ x: s.cx, y: CY, color: '#82c91e' });
        return;
      }
      s.dist += SPEED * dt;
      for (i = 0; i < s.ev.length; i++) {
        var e = s.ev[i]; if (e.done) continue; var y = s.sy(e.d);
        if (e.t === 'saw') { e.x = E.W / 2 + Math.sin(s.t * 1.6 + e.ph) * 120; }
        if (e.t === 'wall') { e.x = E.W / 2 + Math.sin(s.t * 1.2 + e.ph) * 105; }
        // 人間：群れが近づくと、反対側へ逃げる
        if (e.t === 'human' && e.run && y > CY - 330) { var dir = e.x > s.cx ? 1 : -1, hr = Math.sqrt(e.n) * SP; e.x = Math.max(RL + hr, Math.min(RR - hr, e.x + dir * e.run * dt)); e.scared = true; }
        if ((e.t === 'castle' || e.t === 'boss') && y >= CY - 250) { e.done = true; s.siege = { ev: e, acc: 0, next: 1.2, warn: null, hitT: 0 }; E.text(E.W / 2, CY - 90, T({ ja: '突撃！', en: 'CHARGE!' }), '#ffd43b', 34); if (e.t === 'boss') E.text(E.W / 2, CY - 50, T({ ja: '赤い場所からにげて！', en: 'Dodge the red zone!' }), '#ff8787', 20); E.sfx(196, 0.2, 'sawtooth', 0.06); E.sfx(147, 0.3, 'sawtooth', 0.06, 0, 0.12); continue; }
        if (y < CY - 30) continue;
        if (e.t === 'gate') {
          e.done = true; var side = s.cx < E.W / 2 ? 0 : 1, op = e.ops[side]; e.hit = side;
          s.change(E, apply(s.n, op), s.cx, CY - 60);
          if (s.n <= 0) return E.die({ x: s.cx, y: CY, color: '#82c91e' });
        } else if (e.t === 'enemy') { e.done = true; s.fight = { ev: e, acc: 0 }; E.sfx(900, 0.05, 'square', 0.04); E.sfx(900, 0.05, 'square', 0.04, 1, 0.08); E.shake(6); }
        else if (e.t === 'saw' && y >= CY) {
          e.done = true; var kill = 0; for (var k = 0; k < Math.min(s.n, 400); k++) { var o = offs(k); if (Math.abs(s.cx + o.x - e.x) < 58) kill++; }
          if (s.n > 400) kill = Math.round(kill * s.n / 400);
          if (kill > 0) { s.change(E, s.n - kill, e.x, CY - 50); s.blood(E, e.x, CY, 24); }
          else E.text(s.cx, CY - 60, T({ ja: 'よけた！', en: 'DODGED!' }), '#7ef0c6', 22);
          if (s.n <= 0) return E.die({ x: s.cx, y: CY, color: '#82c91e' });
        } else if ((e.t === 'pit' || e.t === 'wall') && y >= CY) {
          e.done = true; var gx = e.x, x0 = e.x0, x1 = e.x1;
          var lost = e.t === 'pit' ? s.countWhere(function (x) { return x > x0 && x < x1; }) : s.countWhere(function (x) { return Math.abs(x - gx) > 58; });
          if (lost > 0) s.change(E, s.n - lost, s.cx, CY - 50);
          else E.text(s.cx, CY - 60, T({ ja: 'セーフ！', en: 'SAFE!' }), '#7ef0c6', 22);
          if (s.n <= 0) return E.die({ x: s.cx, y: CY, color: '#82c91e' });
        } else if (e.t === 'human' && y >= CY - 10) {
          e.done = true;
          if (Math.abs(s.cx - e.x) < s.rad() + Math.sqrt(e.n) * SP * 0.6 + 14) {
            e.got = true; s.change(E, s.n + e.n, e.x, CY - 60); E.text(e.x, CY - 95, T({ ja: 'かみついた！', en: 'BITTEN!' }), '#a9e34b', 22);
            s.blood(E, e.x, CY - 10, 20); for (var q = 0; q < 6; q++) s.splat(e.x + E.rnd(-24, 24), CY + E.rnd(-14, 14));
          } else E.text(e.x, CY - 60, T({ ja: 'にげられた…', en: 'Got away…' }), '#ced4da', 18);
        }
      }
    },
    // 人の絵：z=ゾンビ、h=人間（にげる）、s=武装した警官・兵士
    person: function (c, x, y, kind, sc, i) {
      sc = (sc || 1) * 1.2; i = i || 0;
      c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(x, y + 4 * sc, 4 * sc, 1.8 * sc, 0, 0, 6.283); c.fill();
      if (kind === 'z') {
        c.fillStyle = SHIRTS[i % SHIRTS.length]; c.beginPath(); c.arc(x, y, 3.6 * sc, 0, 6.283); c.fill();
        c.fillStyle = '#8fb339'; c.fillRect(x - 3.8 * sc, y - 6.5 * sc, 1.6 * sc, 4 * sc); c.fillRect(x + 2.2 * sc, y - 6.5 * sc, 1.6 * sc, 4 * sc); // 前に出した腕
        c.fillStyle = '#a3c45a'; c.beginPath(); c.arc(x + (i % 3 - 1) * 0.5 * sc, y - 4.6 * sc, 2.6 * sc, 0, 6.283); c.fill();
        if (sc >= 0.9) { c.fillStyle = '#c92a2a'; c.fillRect(x - 1.4 * sc, y - 5.4 * sc, 0.9 * sc, 0.9 * sc); c.fillRect(x + 0.6 * sc, y - 5.4 * sc, 0.9 * sc, 0.9 * sc); if (i % 4 === 0) { c.fillRect(x - 1 * sc, y - 1 * sc, 2.2 * sc, 2.6 * sc); } }
      } else if (kind === 'h') {
        c.fillStyle = HSHIRTS[i % HSHIRTS.length]; c.beginPath(); c.arc(x, y, 3.6 * sc, 0, 6.283); c.fill();
        c.fillStyle = '#ffd8a8'; c.fillRect(x - 4.6 * sc, y - 9 * sc, 1.5 * sc, 4 * sc); c.fillRect(x + 3.1 * sc, y - 9 * sc, 1.5 * sc, 4 * sc); // 上げた手
        c.beginPath(); c.arc(x, y - 5 * sc, 2.6 * sc, 0, 6.283); c.fill();
        c.fillStyle = ['#5c3b1e', '#212529', '#e8a33d'][i % 3]; c.beginPath(); c.arc(x, y - 5.8 * sc, 2.6 * sc, Math.PI, 0); c.fill();
      } else {
        c.fillStyle = '#1c3d7a'; c.beginPath(); c.arc(x, y, 3.8 * sc, 0, 6.283); c.fill();
        c.fillStyle = '#212529'; c.fillRect(x + 1.5 * sc, y + 2 * sc, 1.4 * sc, 6 * sc); // 銃（下＝ゾンビのほうへ）
        c.fillStyle = '#ffd8a8'; c.beginPath(); c.arc(x, y - 4.8 * sc, 2.5 * sc, 0, 6.283); c.fill();
        c.fillStyle = '#2b3a55'; c.beginPath(); c.arc(x, y - 5.4 * sc, 2.9 * sc, Math.PI, 0); c.fill(); // ヘルメット
      }
    },
    drawBoss: function (c, E, e, y) {
      var W = E.W, cx = W / 2, cy = y - 70, s = this, hit = s.siege && s.siege.ev === e && s.flyers.length > 0, wob = hit ? Math.sin(E.t * 40) * 2 : 0, warn = s.siege && s.siege.ev === e && s.siege.warn;
      var dmg = e.hpMax ? 1 - e.hp / e.hpMax : 0;
      c.save(); c.translate(cx + wob, cy);
      if (e.kind === 'dozer') {
        // 装甲ブルドーザー：キャタピラ・トゲつきの排土板・回転灯
        var ty = (s.t * 60) % 12;
        c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(0, 112, 130, 16, 0, 0, 6.283); c.fill();
        [-1, 1].forEach(function (sd) {
          c.fillStyle = '#212529'; c.fillRect(sd * 92 - 22, -40, 44, 140);
          c.fillStyle = '#495057'; for (var q = -40 + ty; q < 100; q += 12) c.fillRect(sd * 92 - 22, q, 44, 5);
        });
        c.fillStyle = '#e8a10b'; c.fillRect(-72, -50, 144, 130); // 車体
        c.fillStyle = '#c47f00'; c.fillRect(-72, 40, 144, 10);
        c.fillStyle = '#343a40'; for (var st = -60; st <= 60; st += 30) { c.beginPath(); c.moveTo(st - 8, -50); c.lineTo(st, -62); c.lineTo(st + 8, -50); c.fill(); } // 上のトゲ
        c.fillStyle = '#5c636a'; c.fillRect(-46, -30, 92, 50); c.fillStyle = '#1c2a3a'; c.fillRect(-38, -22, 76, 16); // 運転席と細い窓
        c.fillStyle = '#ffd43b'; c.fillRect(-34, -20, 10, 4); // 窓の光
        // 排土板（前＝下）
        c.fillStyle = '#868e96'; c.beginPath(); c.moveTo(-130, 80); c.lineTo(130, 80); c.lineTo(118, 118); c.lineTo(-118, 118); c.closePath(); c.fill();
        c.fillStyle = '#495057'; c.fillRect(-130, 80, 260, 8);
        c.fillStyle = '#dee2e6'; for (var sp = -116; sp <= 116; sp += 29) { c.beginPath(); c.moveTo(sp - 9, 118); c.lineTo(sp, 136); c.lineTo(sp + 9, 118); c.fill(); }
        c.save(); c.beginPath(); c.rect(-126, 92, 252, 14); c.clip(); c.fillStyle = '#212529'; c.fillRect(-126, 92, 252, 14); c.fillStyle = '#ffd43b'; for (var hz = -150; hz < 130; hz += 24) { c.beginPath(); c.moveTo(hz, 106); c.lineTo(hz + 12, 92); c.lineTo(hz + 24, 92); c.lineTo(hz + 12, 106); c.fill(); } c.restore();
        // 回転灯
        var on = Math.sin(E.t * 12) > 0; c.fillStyle = on ? '#ff6b6b' : '#862e2e'; c.beginPath(); c.arc(-30, -60, 9, 0, 6.283); c.fill(); c.fillStyle = on ? '#2b3a6e' : '#4c6ef5'; c.beginPath(); c.arc(30, -60, 9, 0, 6.283); c.fill();
        c.fillStyle = on ? 'rgba(255,107,107,.18)' : 'rgba(76,110,245,.18)'; c.beginPath(); c.arc(on ? -30 : 30, -60, 30, 0, 6.283); c.fill();
        if (warn) { c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.arc(-50, 30, 5 + Math.random() * 4, 0, 6.283); c.arc(50, 30, 5 + Math.random() * 4, 0, 6.283); c.fill(); }
      } else {
        // 攻撃ヘリ：回るローター・ミサイルポッド・ライト
        var hb = Math.sin(s.t * 3) * 6; c.translate(0, hb);
        c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(0, 150 - hb, 90, 14, 0, 0, 6.283); c.fill();
        c.fillStyle = '#3d4a3a'; c.fillRect(-10, -130, 20, 90); // しっぽ
        c.fillStyle = '#2f3a2c'; c.fillRect(-36, -136, 72, 10); // 尾翼
        c.save(); c.translate(0, -128); c.rotate(s.t * 30); c.fillStyle = 'rgba(30,30,30,.7)'; c.fillRect(-4, -26, 8, 52); c.restore();
        c.fillStyle = '#4b5a47'; c.beginPath(); c.ellipse(0, 10, 52, 74, 0, 0, 6.283); c.fill(); // 胴体
        c.fillStyle = '#5c6b57'; c.beginPath(); c.ellipse(-12, -6, 22, 50, 0, 0, 6.283); c.fill();
        c.fillStyle = '#1c2a3a'; c.beginPath(); c.ellipse(0, 50, 30, 24, 0, 0, 6.283); c.fill(); // 前の窓（下向き）
        c.fillStyle = 'rgba(165,216,255,.5)'; c.beginPath(); c.ellipse(-8, 44, 12, 8, -0.4, 0, 6.283); c.fill();
        [-1, 1].forEach(function (sd) { // 翼とミサイル
          c.fillStyle = '#3d4a3a'; c.fillRect(sd > 0 ? 44 : -96, 0, 52, 12);
          c.fillStyle = '#212529'; c.fillRect(sd * 78 - 12, -6, 24, 34);
          c.fillStyle = warn ? '#ff6b6b' : '#ced4da'; for (var m = -1; m <= 1; m++) { c.beginPath(); c.arc(sd * 78 + m * 7, 28, 3.4, 0, 6.283); c.fill(); }
        });
        c.fillStyle = '#212529'; c.fillRect(-4, 70, 8, 20); // 機関砲
        // メインローター（ぼかし）
        c.globalAlpha = 0.3; c.fillStyle = '#adb5bd'; c.beginPath(); c.arc(0, 0, 128, 0, 6.283); c.fill(); c.globalAlpha = 1;
        c.save(); c.rotate(s.t * 24); c.fillStyle = 'rgba(33,37,41,.85)'; c.fillRect(-130, -5, 260, 10); c.fillRect(-5, -130, 10, 260); c.restore();
        c.fillStyle = '#212529'; c.beginPath(); c.arc(0, 0, 12, 0, 6.283); c.fill();
        var lt = Math.sin(E.t * 10) > 0; c.fillStyle = lt ? '#ff6b6b' : '#5c1a1a'; c.beginPath(); c.arc(0, -60, 5, 0, 6.283); c.fill();
      }
      // こわれ具合：けむりと火花
      if (dmg > 0.3) { for (var sm = 0; sm < 3; sm++) { var ph = (s.t * 0.8 + sm / 3) % 1; c.fillStyle = 'rgba(52,58,64,' + (0.5 * (1 - ph)) + ')'; c.beginPath(); c.arc(20 - sm * 20 + ph * 10, -40 - ph * 80, 10 + ph * 18, 0, 6.283); c.fill(); } }
      if (dmg > 0.6 && Math.random() < 0.5) { c.fillStyle = '#ff922b'; c.beginPath(); c.arc(E.rnd(-40, 40), E.rnd(-30, 40), E.rnd(3, 7), 0, 6.283); c.fill(); }
      c.restore();
      // HPバー
      var hpMax = e.hpMax || (e.hpMax = e.hp), bw = 200; var hy = Math.max(118, cy - 150); c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(cx - bw / 2, hy - 11, bw, 22); c.fillStyle = '#e03131'; c.fillRect(cx - bw / 2, hy - 11, bw * Math.max(0, e.hp) / hpMax, 22);
      E.outlined(c, 'HP ' + e.hp, cx, hy + 1, 18, e.hp > s.n ? '#ffc9c9' : '#ffd43b');
    },
    drawSide: function (c, th, x, y, k) {
      if (th.side === 'house') {
        c.fillStyle = ['#495057', '#5c4b3a', '#3b4a5c'][k % 3]; c.fillRect(x - 15, y - 12, 30, 26); c.fillStyle = '#7a2e1e'; c.beginPath(); c.moveTo(x - 18, y - 10); c.lineTo(x, y - 24); c.lineTo(x + 18, y - 10); c.fill();
        c.fillStyle = k % 2 ? '#ffe066' : '#1b1b1b'; c.fillRect(x - 8, y - 4, 6, 6); c.fillStyle = '#1b1b1b'; c.fillRect(x + 3, y - 4, 6, 6);
        if (k % 3 === 0) { c.fillStyle = 'rgba(201,42,42,.7)'; c.fillRect(x - 12, y + 6, 8, 3); }
      } else if (th.side === 'bed') {
        c.fillStyle = '#f1f3f5'; c.fillRect(x - 10, y - 16, 20, 32); c.fillStyle = '#a5d8ff'; c.fillRect(x - 10, y - 4, 20, 20); c.fillStyle = '#fff'; c.fillRect(x - 7, y - 14, 14, 7);
        if (k % 2) { c.fillStyle = 'rgba(201,42,42,.8)'; c.beginPath(); c.arc(x + 3, y + 6, 4, 0, 6.283); c.fill(); }
        else { c.fillStyle = '#e03131'; c.fillRect(x - 2, y - 30, 4, 10); c.fillRect(x - 5, y - 27, 10, 4); }
      } else {
        c.fillStyle = ['#e64980', '#4c6ef5', '#fab005', '#12b886'][k % 4]; c.fillRect(x - 15, y - 18, 30, 8);
        c.fillStyle = '#212529'; c.fillRect(x - 13, y - 10, 26, 26); c.fillStyle = k % 3 ? 'rgba(255,224,102,.35)' : 'rgba(0,0,0,.3)'; c.fillRect(x - 11, y - 8, 22, 22);
        if (k % 3 === 1) { c.strokeStyle = '#adb5bd'; c.lineWidth = 1; c.beginPath(); c.moveTo(x - 11, y - 8); c.lineTo(x + 4, y + 14); c.moveTo(x + 2, y - 8); c.lineTo(x - 6, y + 10); c.stroke(); }
      }
    },
    draw: function (c, E) {
      var s = this, W = E.W, H = E.H, i;
      var th = s.th || THEMES[0]; c.fillStyle = th.ground; c.fillRect(0, 0, W, H);
      if (!s.ev) return;
      // 道（流れるしま）
      c.fillStyle = th.road; c.fillRect(RL - 8, 0, RR - RL + 16, H);
      c.fillStyle = th.stripe; var off = (s.dist % 60); for (var y = -60 + off; y < H; y += 60) c.fillRect(RL - 8, y, RR - RL + 16, 30);
      c.fillStyle = th.side === 'house' ? '#868e96' : '#fff'; c.fillRect(RL - 10, 0, 4, H); c.fillRect(RR + 6, 0, 4, H);
      // 血のあと
      s.splats.forEach(function (p) { var py = s.sy(p.d); if (py < -20 || py > H + 20) return; c.fillStyle = 'rgba(150,10,20,.75)'; c.beginPath(); c.arc(p.x, py, p.r, 0, 6.283); c.fill(); for (var q = 0; q < p.k; q++) { var a = p.a + q * 6.283 / p.k; c.beginPath(); c.arc(p.x + Math.cos(a) * p.r * 1.3, py + Math.sin(a) * p.r * 1.1, p.r * 0.35, 0, 6.283); c.fill(); } });
      // 道ばた
      var stp = 90, base = Math.floor(s.dist / stp);
      for (var row = -2; row < H / stp + 2; row++) { var kk = base + row, yy = CY - (kk * stp - s.dist); [18, W - 18].forEach(function (x, sd) { s.drawSide(c, th, x, yy, Math.abs(kk * 2 + sd)); }); }
      // コースのもの
      s.ev.forEach(function (e) {
        var y = s.sy(e.d); if (y < (e.t === 'human' ? 150 : 60) || y > H + 80) return;
        if (e.t === 'gate') {
          [0, 1].forEach(function (side) {
            var op = e.ops[side], x0 = side ? W / 2 + 2 : RL, x1 = side ? RR : W / 2 - 2, gd = good(op), used = e.done && e.hit === side;
            c.fillStyle = gd ? 'rgba(130,201,30,' + (used ? 0.15 : 0.5) + ')' : 'rgba(77,171,247,' + (used ? 0.15 : 0.5) + ')'; c.fillRect(x0, y - 26, x1 - x0, 52);
            c.fillStyle = gd ? '#5c940d' : '#1c7ed6'; c.fillRect(x0, y - 30, 6, 60); c.fillRect(x1 - 6, y - 30, 6, 60); c.fillRect(x0, y - 30, x1 - x0, 5);
            if (gd) { c.fillStyle = 'rgba(192,235,117,.5)'; for (var b = 0; b < 4; b++) { c.beginPath(); c.arc(x0 + 14 + ((b * 37 + s.t * 20) % (x1 - x0 - 28)), y + 14 - ((s.t * 30 + b * 13) % 36), 3, 0, 6.283); c.fill(); } }
            E.outlined(c, (op[0] === 'x' ? '×' : op[0]) + op[1], (x0 + x1) / 2, y + 2, 30, '#fff');
            if (!gd) E.outlined(c, T({ ja: 'ワクチン', en: 'VACCINE' }), (x0 + x1) / 2, y - 20, 11, '#d0ebff');
          });
        } else if (e.t === 'enemy' && e.n > 0) {
          var fl = s.fight && s.fight.ev === e;
          for (var k = 0; k < Math.min(e.n, 200); k++) { var o = offs(k); s.person(c, e.x + o.x, y + o.y - 20, 's', 1, k); if (fl && s.fight.flash > 0 && k % 7 === 0) { c.fillStyle = '#ffe066'; c.beginPath(); c.arc(e.x + o.x + 2, y + o.y - 10, 2.5, 0, 6.283); c.fill(); } }
          E.outlined(c, String(e.n), e.x, y - 50 - Math.sqrt(e.n) * 3, 20, '#74c0fc');
        } else if (e.t === 'saw') {
          c.fillStyle = '#868e96'; c.fillRect(RL, y - 3, RR - RL, 6);
          c.save(); c.translate(e.x, y); c.rotate(s.t * 14); c.fillStyle = '#ced4da';
          c.beginPath(); for (var q = 0; q < 16; q++) { var a = q / 16 * 6.283, rr = q % 2 ? 46 : 56; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.closePath(); c.fill();
          c.fillStyle = 'rgba(160,20,30,.7)'; for (var q3 = 0; q3 < 4; q3++) { c.beginPath(); c.arc(Math.cos(q3 * 1.7) * 44, Math.sin(q3 * 1.7) * 44, 5, 0, 6.283); c.fill(); }
          c.fillStyle = '#495057'; c.beginPath(); c.arc(0, 0, 14, 0, 6.283); c.fill(); c.restore();
        } else if (e.t === 'pit') {
          c.fillStyle = '#141a20'; c.fillRect(e.x0, y - 26, e.x1 - e.x0, 52);
          c.fillStyle = '#2b333b'; for (var q2 = 0; q2 < 5; q2++) { var bx2 = e.x0 + ((q2 * 47) % (e.x1 - e.x0 - 16)) + 8; c.beginPath(); c.arc(bx2, y + Math.sin(s.t * 3 + q2) * 10, 3, 0, 6.283); c.fill(); }
          c.strokeStyle = '#ffd43b'; c.lineWidth = 4; c.setLineDash([10, 8]); c.strokeRect(e.x0 + 2, y - 24, e.x1 - e.x0 - 4, 48); c.setLineDash([]); c.lineWidth = 1;
          E.outlined(c, T({ ja: '落とし穴', en: 'PIT' }), (e.x0 + e.x1) / 2, y + 2, 18, '#fff');
        } else if (e.t === 'wall') {
          var g0 = e.x - 58, g1 = e.x + 58;
          [[RL, g0], [g1, RR]].forEach(function (seg) { if (seg[1] <= seg[0]) return; c.fillStyle = '#6b4f2e'; c.fillRect(seg[0], y - 14, seg[1] - seg[0], 28); c.fillStyle = '#8b6a3e'; for (var px = seg[0]; px < seg[1] - 4; px += 18) c.fillRect(px + 1, y - 12, Math.min(15, seg[1] - px - 2), 24); c.strokeStyle = '#adb5bd'; c.lineWidth = 2; c.beginPath(); for (var wx2 = seg[0]; wx2 < seg[1] - 10; wx2 += 10) { c.moveTo(wx2, y - 18); c.lineTo(wx2 + 5, y - 22); c.lineTo(wx2 + 10, y - 18); } c.stroke(); c.lineWidth = 1; });
          c.fillStyle = '#ffd43b'; c.fillRect(g0 - 4, y - 18, 4, 36); c.fillRect(g1, y - 18, 4, 36);
        } else if (e.t === 'human' && !e.got) {
          for (var k2 = 0; k2 < Math.min(e.n, 120); k2++) { var o3 = offs(k2); s.person(c, e.x + o3.x, y + o3.y - 10 + Math.sin(s.t * 12 + k2) * (e.scared ? 1.6 : 0.6), 'h', 1, k2); }
          E.outlined(c, '+' + e.n, e.x, y - 30 - Math.sqrt(e.n) * 3, 22, '#a9e34b');
          if (e.scared) E.outlined(c, '!!', e.x + Math.sqrt(e.n) * 3 + 14, y - 26, 18, '#fff');
        } else if (e.t === 'boss') {
          s.drawBoss(c, E, e, y);
        } else if (e.t === 'castle') {
          // バリケード：横倒しの車・木箱・土のう・有刺鉄線、上に警官
          var cy = y - 60; c.fillStyle = '#495057'; c.fillRect(W / 2 - 150, cy - 50, 300, 30); c.fillStyle = '#343a40'; for (var b2 = 0; b2 < 10; b2++) c.fillRect(W / 2 - 150 + b2 * 30, cy - 50, 2, 30);
          c.fillStyle = '#c92a2a'; c.fillRect(W / 2 - 160, cy - 20, 110, 56); c.fillStyle = '#1c2a3a'; c.fillRect(W / 2 - 140, cy - 12, 70, 18);
          c.fillStyle = '#8b6a3e'; c.fillRect(W / 2 - 40, cy - 30, 70, 66); c.strokeStyle = '#5c4426'; c.lineWidth = 3; c.strokeRect(W / 2 - 40, cy - 30, 70, 66); c.beginPath(); c.moveTo(W / 2 - 40, cy - 30); c.lineTo(W / 2 + 30, cy + 36); c.stroke();
          c.fillStyle = '#c2a878'; for (var sb = 0; sb < 4; sb++) { c.beginPath(); c.ellipse(W / 2 + 60 + sb * 24, cy + 20, 14, 9, 0, 0, 6.283); c.fill(); c.beginPath(); c.ellipse(W / 2 + 72 + sb * 22, cy + 4, 14, 9, 0, 0, 6.283); c.fill(); }
          c.strokeStyle = '#adb5bd'; c.lineWidth = 2; c.beginPath(); for (var bw2 = W / 2 - 170; bw2 < W / 2 + 170; bw2 += 12) { c.moveTo(bw2, cy - 56); c.lineTo(bw2 + 6, cy - 62); c.lineTo(bw2 + 12, cy - 56); } c.stroke(); c.lineWidth = 1;
          for (var gd2 = 0; gd2 < 5; gd2++) s.person(c, W / 2 - 100 + gd2 * 50, cy - 64, 's', 1.6, gd2);
          if (s.siege && Math.sin(E.t * 9) > 0.7) { c.fillStyle = '#ffe066'; c.beginPath(); c.arc(W / 2 - 98 + E.irnd(0, 4) * 50, cy - 50, 4, 0, 6.283); c.fill(); }
          E.outlined(c, 'HP ' + e.hp, W / 2, cy - 92, 26, e.hp > s.n ? '#ff8787' : '#ffd43b');
        }
      });
      // ボスの攻撃（赤い予告→突進／ミサイル）
      var g = s.siege;
      if (g && g.ev.t === 'boss') {
        if (g.warn) { var wa = 0.25 + 0.25 * Math.sin(g.warn.t * 30); c.fillStyle = 'rgba(255,40,40,' + wa + ')'; c.fillRect(g.warn.x - 62, CY - 120, 124, 210); c.strokeStyle = '#ff6b6b'; c.lineWidth = 3; c.strokeRect(g.warn.x - 62, CY - 120, 124, 210); c.lineWidth = 1; E.outlined(c, '!', g.warn.x, CY - 135, 30, '#ff6b6b'); }
        if (g.hitT > 0) {
          var hk = g.hitT / 0.4, by2 = s.sy(g.ev.d) + 10;
          if (g.ev.kind === 'heli') { c.lineWidth = 3; for (var mi = -1; mi <= 1; mi++) { c.strokeStyle = 'rgba(206,212,218,' + hk + ')'; c.beginPath(); c.moveTo(W / 2 + mi * 78, by2 - 40); c.lineTo(g.hitX + mi * 34, CY); c.stroke(); } c.lineWidth = 1; c.fillStyle = 'rgba(255,146,43,' + hk + ')'; c.beginPath(); c.arc(g.hitX, CY, 70 * (1.2 - hk * 0.4), 0, 6.283); c.fill(); c.fillStyle = 'rgba(255,212,59,' + hk + ')'; c.beginPath(); c.arc(g.hitX, CY, 40, 0, 6.283); c.fill(); }
          else { c.fillStyle = 'rgba(134,142,150,' + Math.min(1, hk * 1.6) + ')'; c.beginPath(); c.moveTo(g.hitX - 70, CY - 40 - (1 - hk) * 20); c.lineTo(g.hitX + 70, CY - 40 - (1 - hk) * 20); c.lineTo(g.hitX + 60, CY + 10); c.lineTo(g.hitX - 60, CY + 10); c.fill(); c.fillStyle = 'rgba(0,0,0,' + 0.3 * hk + ')'; c.beginPath(); c.ellipse(g.hitX, CY + 30, 70, 16, 0, 0, 6.283); c.fill(); }
        }
      }
      // 突撃していくゾンビ
      s.flyers.forEach(function (f) { var k = Math.min(1, f.t); s.person(c, f.x + (f.tx - f.x) * k, f.y + (f.ty - f.y) * k - Math.sin(k * Math.PI) * 60, 'z', 1, f.i); });
      // ゾンビの群れ（増えた分はぽんっと出てくる。ふらふら揺れる）
      var popMap = {}; s.pops.forEach(function (p) { popMap[p.i] = p.t; });
      for (i = Math.min(s.n, 300) - 1; i >= 0; i--) { var o2 = offs(i), sc = popMap[i] !== undefined ? 0.4 + popMap[i] / 0.35 * 0.6 : 1; s.person(c, s.cx + o2.x + Math.sin(s.t * 3 + i * 1.3) * 1.3, CY + o2.y + Math.sin(s.t * 7 + i) * 1.1, 'z', sc, i); }
      // 数の吹き出し
      var R = s.rad(), by = CY - R * 0.7 - 26; c.fillStyle = 'rgba(0,0,0,.6)'; c.beginPath(); c.roundRect ? c.roundRect(s.cx - 32, by - 15, 64, 30, 15) : c.rect(s.cx - 32, by - 15, 64, 30); c.fill();
      E.outlined(c, String(Math.round(s.shownN)), s.cx, by, 20, '#c0eb75');
      // うす暗いふんいき（はしを暗く）
      var vg = c.createRadialGradient(W / 2, H * 0.55, H * 0.3, W / 2, H * 0.55, H * 0.75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.45)'); c.fillStyle = vg; c.fillRect(0, 0, W, H);
      if (E.state === 'play' && s.dist < 220) E.outlined(c, T({ ja: 'なぞって左右に動かそう', en: 'Drag to steer' }), W / 2, 420, 18, '#fff');
    }
  });
})();
