/* メダルなだれ：ゲームセンターのメダル落とし（プッシャー）風。ステージ制ではなく、メダルがある限りずっと遊べる。
   画面をタップ（押しっぱなしで連続）した位置にメダルを落とす → 前後に動く押し台が、台の上のメダルを前へ押す →
   手前のふちからこぼれたメダルが払い出し（持ちメダルに戻る）。左右の下のほうは穴になっていて、そこに落ちたメダルは戻らない。
   しかけ（どこに落とすかで作戦が変わる）：
   ・チャッカー「IN」：手前のふちをゆっくり動く。こぼれたメダルが入るとスロットが回る（保留は4つまで）。
     BAR がそろう／穴に落ちた「くやしさゲージ」が満タン → ワイドIN（幅2倍）。保留が満タンの間は細くなる（入っても無駄の合図）。
   ・G穴：押し台の左右の端にある。端ぎりぎりに落としたメダルが入り、5枚でその側の穴にガードがつく（20秒）。
   ・ピン2本：流れが分かれて、後ろにメダルがたまる。
   ・虹メダル：ときどき投入される。払い出すとスロットの当たりが1回確定。
   ・メダルタワー：ときどき出るメダルの山（12〜24枚分）。落とすと一気に払い出し。穴に落ちると全部なくなる。
   ・ミッション：小さな目標が1つずつ出て、達成するとメダルを自動投入。
   スロットやミッションでもらったメダルは持ちメダルには入らず、台に自動で投入される。
   たくさんのメダルが一度にこぼれる「どさっ！」の気持ちよさを一番大事にする（大きな文字・揺れ・音・紙ふぶき）。 */
(function () {
  var T = function (o) { return E.T(o); };
  var R = 12;                     // メダルの半径
  var TL = 50, TR = 370;          // 台の左右のふち
  var EDGE = 596;                 // 手前のふち（ここを越えたら払い出し）
  var SIDE_OPEN = 505;            // これより手前は、左右が穴になっている
  var BACK = 196;                 // 押し台の奥
  var P_MIN = 246, P_MAX = 318;   // 押し台の前の面が動く範囲（ラッシュ中はもっと前へ）
  var PINS = [{ x: 150, y: 418 }, { x: 270, y: 418 }], PIN_R = 15; // 台の途中のピン
  var G_W = 34;                   // G穴の幅（押し台の左右の端）
  var G_NEED = 5, G_TIME = 20;    // G穴に何枚でガードがつくか／ガードの時間
  var SAD_NEED = 25, WIDE_T = 15; // くやしさゲージ（穴に落ちた枚数）満タンでワイドIN
  var TOWER_R = 18;               // メダルタワーの半径
  var START = 50;                 // 最初の持ちメダル
  var SYM = ['7', '★', '🔔', '🍒', 'BAR'];
  // スロットの当たり：[絵柄, 確率]（そろわなかったときは外れ）
  var WINS = [['7', 1 / 100], ['★', 1 / 30], ['BAR', 1 / 28], ['🔔', 1 / 16], ['🍒', 1 / 9]];
  // 当たり確定（虹メダル）のときの出やすさ
  var FORCE = [['🍒', 0.38], ['🔔', 0.3], ['★', 0.14], ['BAR', 0.12], ['7', 0.06]];
  // スロットの配当（表に出す）
  var PAY = { '7': { n: 45, gold: 2 }, '★': { n: 5, rush: 7 }, 'BAR': { n: 5, wide: 20 }, '🔔': { n: 15 }, '🍒': { n: 5 } };
  // ミッション
  var MISSIONS = [
    { id: 'in', goal: 3, reward: 15, text: { ja: 'INに3回入れる', en: 'Land 3 in IN' } },
    { id: 'big', goal: 1, reward: 20, text: { ja: '1回で12枚以上落とす', en: 'Spill 12+ at once' } },
    { id: 'guard', goal: 1, reward: 10, text: { ja: 'G穴でガードをつける', en: 'Fill a G pocket' } },
    { id: 'paid', goal: 40, reward: 15, text: { ja: '40枚 払い出す', en: 'Win 40 medals' } },
    { id: 'win', goal: 1, reward: 15, text: { ja: 'スロットを当てる', en: 'Hit the slot' } }
  ];

  function rad(d) { return d.tower ? TOWER_R : d.gold ? R * 1.35 : R; }
  function weighted(list) { var r = Math.random(), a = 0; for (var i = 0; i < list.length; i++) { a += list[i][1]; if (r < a) return list[i][0]; } return list[list.length - 1][0]; }

  E.run({
    id: 'medal', emoji: '🎰', endless: true, tapStart: true,
    name: { ja: 'メダルなだれ', en: 'Medal Avalanche' },
    howto: { ja: 'タップした場所にメダルを落とそう（押しっぱなしで連続）。押し台がメダルを押して、手前からこぼれた分がもらえます。<br>手前を動く「IN」にこぼれるとスロットが回る！ 当たりのメダルは台に自動投入。<br>左右の端の「G穴」に5枚入れると、その側の穴にガード。穴に落ちた分は「くやしさゲージ」になり、満タンでINが大きくなる。<br>虹メダル・メダルタワー・ミッションも。ステージはなし、メダルがなくなるまで遊べます。',
             en: 'Tap to drop a medal where you touch (hold to keep dropping). The pusher shoves the pile, and whatever spills over the front edge is yours.<br>Spill into the moving IN pocket to spin the slot! Prize medals are dropped onto the table for you.<br>Put 5 medals in a side G pocket to guard that side\'s hole. Medals lost to the holes fill the GRUDGE gauge — when full, IN gets wider.<br>Rainbow medals, medal towers and missions too. No stages — play until your medals run out.' },
    goalText: function () { return T({ ja: 'どさっと落として、メダルを増やそう！', en: 'Make the medals pour over the edge!' }); },
    overText: function () { return { ja: '払い出し ' + this.paid + '枚', en: 'Won ' + this.paid + ' medals' }; },

    init: function (E) { this.medals = START; this.paid = 0; },
    setupStage: function (E) {
      var s = this;
      s.ds = []; s.falls = []; s.drops = []; s.rain = []; s.tray = []; s.feed = [];
      s.pt = 0; s.py = P_MIN; s.pvy = 0; s.rushT = 0; s.gateT = Math.random() * 20;
      s.gCnt = [0, 0]; s.gT = [0, 0]; s.sad = 0; s.wideT = 0; s.force = 0;
      s.rbT = E.rnd(35, 60); s.towerT = E.rnd(50, 80);
      s.spins = 0; s.slot = null; s.reel = ['7', '🔔', '🍒']; s.dropT = 0;
      s.burstN = 0; s.burstT = 0; s.clinkT = 0; s.quietT = 0; s.shown = s.medals; s.st = 0;
      s.mission = null; s.missionT = 3; s.lastMission = null;
      // 最初から台の上にメダルを敷きつめておく（すぐにこぼれ始める状態）
      for (var i = 0; i < 150; i++) s.ds.push({ x: E.rnd(TL + R, TR - R), y: E.rnd(P_MAX + R, EDGE - 30), vx: 0, vy: 0 });
      s.pinOut(); // ピンに重なったものはどける
      for (i = 0; i < 240; i++) s.physics(1 / 60, E, true); // ならしておく（このときこぼれたものは数えない）
    },
    // ---- 入力：押した場所に落とす。押しっぱなしで連続。左右の端は G穴 ----
    onDown: function (x, y, E) { this.dropT = 0; this.tryDrop(E, x); },
    tryDrop: function (E, x) {
      var s = this; if (s.medals <= 0) return;
      s.medals--; s.dropT = 0.2;
      var g = x < TL + G_W ? 0 : x > TR - G_W ? 1 : -1;
      if (g >= 0) s.drops.push({ x: g ? TR - G_W / 2 : TL + G_W / 2, y: 150, t: 0, g: g });
      else s.drops.push({ x: Math.max(TL + G_W + 2, Math.min(TR - G_W - 2, x)), y: 170, t: 0, g: -1 });
      E.sfx(1500, 0.04, 'triangle', 0.025, 0.8);
    },
    // チャッカー：手前のふちをゆっくり左右に動く。ワイドINで広く、保留満タンで細く
    gateX: function () { return 210 + Math.sin(this.gateT * 0.7) * 100; },
    chkW: function () { return this.wideT > 0 ? 96 : this.spins >= 4 ? 22 : 46; },
    // ガード：side -1=左, 1=右
    guard: function (side) { return this.gT[side < 0 ? 0 : 1] > 0; },
    pinOut: function () {
      this.ds = this.ds.filter(function (d) { return PINS.every(function (p) { return Math.hypot(d.x - p.x, d.y - p.y) > PIN_R + rad(d); }); });
    },
    // ---- ミッション ----
    nextMission: function (E) {
      var s = this, list = MISSIONS.filter(function (m) { return m.id !== s.lastMission; }), m = E.pick(list);
      s.mission = { id: m.id, goal: m.goal, reward: m.reward, text: m.text, n: 0 }; s.lastMission = m.id;
    },
    progressMission: function (E, id, n) {
      var s = this, m = s.mission; if (!m || m.id !== id || m.done) return;
      m.n = Math.min(m.goal, m.n + (n || 1));
      if (m.n >= m.goal) {
        m.done = true; s.mission = null; s.missionT = 3;
        E.text(E.W / 2, 250, T({ ja: 'ミッション達成！ ' + m.reward + '枚 投入', en: 'MISSION CLEAR! ' + m.reward + ' IN' }), '#7ef0c6', 26);
        E.sfx(784, 0.12, 'square', 0.05); E.sfx(1046, 0.2, 'square', 0.05, 0, 0.1); E.confetti(25);
        s.addRain(E, m.reward, 0);
      }
    },

    // ---- 物理：押し台・壁・ピン・メダルどうしのぶつかり ----
    physics: function (dt, E, silent) {
      var s = this, ds = s.ds, i, j, d, big = false;
      var damp = Math.exp(-6 * dt);
      for (i = 0; i < ds.length; i++) { d = ds[i]; d.vx *= damp; d.vy *= damp; d.x += d.vx * dt; d.y += d.vy * dt; if (d.tower) big = true; }
      for (var it = 0; it < 3; it++) {
        var grid = {}, C = big ? TOWER_R + R + 2 : R * 2 + 2; // 格子で近いものだけ調べる
        for (i = 0; i < ds.length; i++) { d = ds[i]; var k = Math.floor(d.x / C) + ',' + Math.floor(d.y / C); (grid[k] || (grid[k] = [])).push(i); }
        for (i = 0; i < ds.length; i++) {
          d = ds[i]; var cx = Math.floor(d.x / C), cy = Math.floor(d.y / C);
          for (var ox = -1; ox <= 1; ox++) for (var oy = -1; oy <= 1; oy++) {
            var cell = grid[(cx + ox) + ',' + (cy + oy)]; if (!cell) continue;
            for (var n = 0; n < cell.length; n++) {
              j = cell[n]; if (j <= i) continue; var e = ds[j];
              var dx = e.x - d.x, dy = e.y - d.y, rr = rad(d) + rad(e), q = dx * dx + dy * dy;
              if (q >= rr * rr || q < 1e-6) continue;
              var dist = Math.sqrt(q), nx = dx / dist, ny = dy / dist, push = (rr - dist) * 0.5;
              // タワーは重いので、ほとんど動かされない
              var wd = d.tower ? 0.25 : e.tower ? 1.75 : 1, we = 2 - wd;
              d.x -= nx * push * wd; d.y -= ny * push * wd; e.x += nx * push * we; e.y += ny * push * we;
              var rv = (e.vx - d.vx) * nx + (e.vy - d.vy) * ny; if (rv < 0) { rv *= 0.5; d.vx += rv * nx; d.vy += rv * ny; e.vx -= rv * nx; e.vy -= rv * ny; }
            }
          }
        }
        // 押し台・壁・ピン
        for (i = 0; i < ds.length; i++) {
          d = ds[i]; var r = rad(d);
          if (d.y - r < s.py) { d.y = s.py + r; if (s.pvy > 0 && d.vy < s.pvy) d.vy = s.pvy; }
          var wallL = d.y < SIDE_OPEN || s.guard(-1), wallR = d.y < SIDE_OPEN || s.guard(1);
          if (wallL && d.x < TL + r) { d.x = TL + r; d.vx = Math.abs(d.vx) * 0.3; }
          if (wallR && d.x > TR - r) { d.x = TR - r; d.vx = -Math.abs(d.vx) * 0.3; }
          for (var pi = 0; pi < PINS.length; pi++) { var pn = PINS[pi], px = d.x - pn.x, py2 = d.y - pn.y, pq = px * px + py2 * py2, pr = PIN_R + r;
            if (pq < pr * pr && pq > 1e-6) { var pd = Math.sqrt(pq); d.x = pn.x + px / pd * pr; d.y = pn.y + py2 / pd * pr; var pv = d.vx * px / pd + d.vy * py2 / pd; if (pv < 0) { d.vx -= pv * px / pd; d.vy -= pv * py2 / pd; } } }
        }
      }
      // こぼれたメダル
      for (i = ds.length - 1; i >= 0; i--) {
        d = ds[i];
        if (d.y > EDGE) { ds.splice(i, 1); if (!silent) { s.payout(E, d); if (Math.abs(d.x - s.gateX()) < s.chkW() / 2) s.checker(E, d.x); } }
        else if (d.y >= SIDE_OPEN && ((d.x < TL && !s.guard(-1)) || (d.x > TR && !s.guard(1)))) { ds.splice(i, 1); if (!silent) s.lost(E, d); }
      }
    },
    // 穴に落ちた：くやしさゲージがたまる
    lost: function (E, d) {
      var s = this, v = d.tower ? d.n : d.gold ? 10 : 1;
      s.falls.push({ x: d.x, y: d.y, vx: d.x < TL ? -60 : 60, vy: 40, t: 0, side: true, d: d });
      if (d.tower) { E.text(d.x < TL ? 90 : E.W - 90, SIDE_OPEN + 30, T({ ja: 'タワーが穴に…', en: 'Tower lost…' }), '#ff8787', 18); E.sfx(200, 0.4, 'sawtooth', 0.05, 0.4); }
      if (d.rb) E.text(d.x < TL ? 90 : E.W - 90, SIDE_OPEN + 30, T({ ja: '虹メダルが…', en: 'Rainbow lost…' }), '#ff8787', 18);
      if (s.wideT > 0) return;
      s.sad += Math.min(v, 10);
      if (s.sad >= SAD_NEED) { s.sad = 0; s.wideT = WIDE_T; E.text(E.W / 2, EDGE - 80, T({ ja: 'くやしさ満タン！ ワイドIN', en: 'GRUDGE FULL! WIDE IN' }), '#ffd166', 26); E.sfx(660, 0.2, 'square', 0.05, 1.5); E.flash('#fff3b0', 0.2); }
    },
    checker: function (E, x) {
      var s = this, full = s.spins >= 4; s.spins = Math.min(4, s.spins + 1);
      E.text(x, EDGE - 26, full ? T({ ja: '保留いっぱい', en: 'SPINS FULL' }) : T({ ja: 'チャッカー！', en: 'CHECKER!' }), full ? '#adb5bd' : '#7ef0c6', 18);
      if (!full) { E.ring(x, EDGE, '#7ef0c6', 46); E.sfx(1568, 0.1, 'square', 0.05, 1.2); s.progressMission(E, 'in'); }
    },
    payout: function (E, d) {
      var s = this, v = d.tower ? d.n : d.gold ? 10 : 1;
      s.medals += v; s.paid += v; E.addScore(v, true);
      s.falls.push({ x: d.x, y: d.y, vx: d.vx * 0.3, vy: Math.max(60, d.vy), t: 0, d: d });
      s.burstN += v; s.burstT = 0.45; s.progressMission(E, 'paid', v);
      if (s.clinkT <= 0) { s.clinkT = 0.035; E.sfx(E.rnd(2200, 3200), 0.06, 'triangle', 0.035, 0.9); }
      if (d.gold) { E.text(d.x, EDGE - 30, '+10', '#ffd166', 24); E.sfx(1318, 0.15, 'square', 0.05, 1.3); }
      if (d.tower) { E.text(d.x, EDGE - 40, T({ ja: 'タワー +' + d.n, en: 'TOWER +' + d.n }), '#ffd166', 30); for (var i = 0; i < 14; i++) s.falls.push({ x: d.x + E.rnd(-20, 20), y: d.y + E.rnd(-10, 10), vx: E.rnd(-120, 120), vy: E.rnd(40, 200), t: 0, d: {} }); }
      if (d.rb) { s.force++; s.spins = Math.min(4, s.spins + 1); E.text(E.W / 2, EDGE - 110, T({ ja: '虹メダル！ 当たり確定', en: 'RAINBOW! Sure win' }), '#ff8ad8', 30); E.flash('#ffd8f5', 0.3); E.sfx(1046, 0.1, 'square', 0.05); E.sfx(1568, 0.25, 'square', 0.05, 0, 0.1); }
    },
    // まとめてこぼれたら「どさっ！」
    bigDrop: function (E, n) {
      if (n < 4) return;
      if (n >= 12) this.progressMission(E, 'big');
      var size = Math.min(64, 26 + n * 1.6), y = EDGE - 70;
      if (n >= 25) {
        E.text(E.W / 2, y - 60, T({ ja: 'どっさーん！！', en: 'AVALANCHE!!' }), '#ff8ad8', size + 6);
        E.flash('#fff3b0', 0.4); E.shake(16); E.confetti(70); E.boom(0.35); E.firework(E.rnd(100, 320), E.rnd(260, 420)); E.firework(E.rnd(100, 320), E.rnd(260, 420));
        E.fanfare(true);
      } else if (n >= 12) {
        E.text(E.W / 2, y - 50, T({ ja: 'どさどさっ！', en: 'MEDAL RUSH!' }), '#ffe066', size);
        E.flash('#fff3b0', 0.25); E.shake(10); E.confetti(30); E.sfx(523, 0.12, 'square', 0.05); E.sfx(784, 0.2, 'square', 0.05, 0, 0.1);
      } else {
        E.text(E.W / 2, y - 40, T({ ja: 'どさっ！', en: 'CLATTER!' }), '#ffe066', size); E.shake(5); E.sfx(659, 0.12, 'square', 0.04);
      }
      E.text(E.W / 2, y + 5, '+' + n, '#fff', Math.min(40, 20 + n));
      for (var i = 0; i < Math.min(40, n * 2); i++) E.burst(E.rnd(TL, TR), EDGE + 10, E.pick(['#ffe066', '#e9ecef', '#fff']), 1, 320, 3.5);
    },

    // ---- スロット ----
    startSpin: function (E) {
      var s = this, win = null, res;
      if (s.force > 0) { s.force--; win = weighted(FORCE); }
      else { var r = Math.random(), acc = 0; for (var i = 0; i < WINS.length; i++) { acc += WINS[i][1]; if (r < acc) { win = WINS[i][0]; break; } } }
      if (win) res = [win, win, win];
      else { // 外れ。ときどきリーチ（2つそろう）でドキッとさせる
        var a = E.pick(SYM), b = Math.random() < 0.35 ? a : E.pick(SYM), c = E.pick(SYM);
        while (c === a && b === a) c = E.pick(SYM);
        res = [a, b, c];
      }
      s.slot = { t: 0, res: res, stop: [0.7, 1.05, res[0] === res[1] ? 2.2 : 1.4], done: false };
      E.sfx(880, 0.08, 'square', 0.04); E.sfx(1175, 0.1, 'square', 0.04, 0, 0.08);
    },
    slotWin: function (E, sym) {
      var s = this, p = PAY[sym]; s.progressMission(E, 'win');
      if (sym === '7') {
        E.text(E.W / 2, 300, 'JACKPOT!!', '#ffd166', 54); E.flash('#fff3b0', 0.5); E.shake(14); E.confetti(120); E.fanfare(true);
        s.addRain(E, p.n, p.gold); s.rushT = Math.max(s.rushT, 5);
      } else if (sym === '★') {
        E.text(E.W / 2, 300, T({ ja: 'プッシュラッシュ！', en: 'PUSH RUSH!' }), '#7ef0c6', 40); E.flash('#d3f9d8', 0.3); E.shake(8); E.fanfare(false);
        s.rushT = Math.max(s.rushT, p.rush); s.addRain(E, p.n, 0);
      } else if (sym === 'BAR') {
        E.text(E.W / 2, 300, T({ ja: 'ワイドIN！', en: 'WIDE IN!' }), '#74c0fc', 40); E.flash('#d0ebff', 0.3); E.fanfare(false);
        s.wideT = Math.max(s.wideT, p.wide); s.addRain(E, p.n, 0);
      } else if (sym === '🔔') {
        E.text(E.W / 2, 300, T({ ja: 'メダル 15枚 投入！', en: '15 MEDALS IN!' }), '#ffe066', 38); E.flash('#fff3b0', 0.25); E.fanfare(false); s.addRain(E, p.n, 0);
      } else {
        E.text(E.W / 2, 300, T({ ja: 'メダル 5枚 投入', en: '5 MEDALS IN' }), '#ffa8a8', 32); E.sfx(1046, 0.15, 'square', 0.05); s.addRain(E, p.n, 0);
      }
    },
    // もらったメダルは、スロットの下から1枚ずつ台へ自動で投入される（持ちメダルには入らない）
    addRain: function (E, n, gold, extra) {
      for (var i = 0; i < n; i++) this.feed.push({ gold: i < gold });
      if (extra) this.feed.push(extra);
    },

    update: function (dt, E) {
      var s = this, i; s.st += dt;
      s.gateT += dt; if (s.clinkT > 0) s.clinkT -= dt; if (s.rushT > 0) s.rushT -= dt; if (s.wideT > 0) s.wideT -= dt;
      for (i = 0; i < 2; i++) if (s.gT[i] > 0) { s.gT[i] -= dt; if (s.gT[i] <= 0) E.text(i ? E.W - 80 : 80, SIDE_OPEN + 40, T({ ja: 'ガード終了', en: 'Guard off' }), '#a5d8ff', 16); }
      // 押し台：ラッシュ中は前に長く、速く動く
      var rush = s.rushT > 0, spd = rush ? 3.2 : 2.4, front = rush ? P_MAX + 60 : P_MAX;
      s.pt += dt * spd; var ny = P_MIN + (front - P_MIN) * (0.5 - 0.5 * Math.cos(s.pt));
      s.pvy = (ny - s.py) / dt; s.py = ny;
      // ミッション
      if (!s.mission) { s.missionT -= dt; if (s.missionT <= 0) s.nextMission(E); }
      // 虹メダルとメダルタワー（ときどき）
      s.rbT -= dt; if (s.rbT <= 0) { s.rbT = E.rnd(45, 75); s.feed.push({ rb: true }); E.text(E.W / 2, 250, T({ ja: '虹メダル 投入！', en: 'RAINBOW MEDAL!' }), '#ff8ad8', 24); }
      s.towerT -= dt; if (s.towerT <= 0) { s.towerT = E.rnd(70, 110); s.feed.push({ tower: true, n: E.irnd(12, 24) }); E.text(E.W / 2, 250, T({ ja: 'メダルタワー出現！', en: 'MEDAL TOWER!' }), '#ffd166', 26); E.sfx(523, 0.15, 'square', 0.05); }
      // 押しっぱなしで連続投入
      if (E.down && E.py > E.HUD_H) { s.dropT -= dt; if (s.dropT <= 0) s.tryDrop(E, E.px); }
      // 投入されたメダル：押し台の前へ（G穴に向けたものは G穴へ）
      for (i = s.drops.length - 1; i >= 0; i--) {
        var dr = s.drops[i]; dr.t += dt; dr.y += 520 * dt;
        if (dr.g >= 0) {
          if (dr.y >= BACK + 16) {
            s.drops.splice(i, 1); var g = dr.g; s.gCnt[g]++; E.burst(dr.x, BACK + 16, '#74c0fc', 8, 120, 2.5); E.sfx(1200 + s.gCnt[g] * 120, 0.06, 'square', 0.04);
            if (s.gCnt[g] >= G_NEED) { s.gCnt[g] = 0; s.gT[g] = Math.min(40, s.gT[g] + G_TIME); E.text(g ? E.W - 90 : 90, SIDE_OPEN + 30, T({ ja: 'ガード！', en: 'GUARD!' }), '#74c0fc', 26); E.sfx(880, 0.15, 'square', 0.05, 1.5); E.ring(g ? TR : TL, (SIDE_OPEN + EDGE) / 2, '#74c0fc', 70); s.progressMission(E, 'guard'); }
          }
        } else if (dr.y >= s.py + R) { s.drops.splice(i, 1); s.ds.push({ x: dr.x + E.rnd(-2, 2), y: s.py + R + 1, vx: E.rnd(-20, 20), vy: 160 }); E.sfx(900, 0.03, 'square', 0.02); }
      }
      // 自動投入：スロットの下から1枚ずつ飛び出して、台のあちこちへ
      if (s.feed.length) { s.feedT = (s.feedT || 0) - dt; if (s.feedT <= 0) { s.feedT = 0.06; var fd = s.feed.shift(); s.rain.push({ x0: E.W / 2 + E.rnd(-30, 30), y0: 166, tx: E.rnd(TL + 24, TR - 24), dy: fd.tower ? 30 : E.rnd(14, 60), t: 0, gold: fd.gold, rb: fd.rb, tower: fd.tower, n: fd.n }); E.sfx(E.rnd(1800, 2400), 0.04, 'triangle', 0.025); } }
      for (i = s.rain.length - 1; i >= 0; i--) {
        var rn = s.rain[i]; rn.t += dt / 0.38; var k = Math.min(1, rn.t), ty = s.py + (rn.tower ? TOWER_R : R) + rn.dy;
        rn.x = rn.x0 + (rn.tx - rn.x0) * k; rn.y = rn.y0 + (ty - rn.y0) * k - Math.sin(k * Math.PI) * 50;
        if (k >= 1) { s.rain.splice(i, 1); s.ds.push({ x: rn.tx, y: ty, vx: E.rnd(-30, 30), vy: 180, gold: rn.gold, rb: rn.rb, tower: rn.tower, n: rn.n }); if (s.clinkT <= 0) { s.clinkT = 0.03; E.sfx(E.rnd(1800, 2600), 0.05, 'triangle', 0.03); } if (rn.tower) { E.shake(6); E.sfx(150, 0.2, 'square', 0.05); } }
      }
      // スロット
      if (!s.slot && s.spins > 0) { s.spins--; s.startSpin(E); }
      if (s.slot) {
        var sl = s.slot; sl.t += dt;
        for (i = 0; i < 3; i++) if (sl.t < sl.stop[i]) s.reel[i] = SYM[Math.floor(sl.t * 14 + i * 2) % SYM.length]; else if (s.reel[i] !== sl.res[i]) { s.reel[i] = sl.res[i]; E.sfx(600 + i * 150, 0.06, 'square', 0.04); if (i === 1 && sl.res[0] === sl.res[1]) { E.text(E.W / 2, 186, T({ ja: 'リーチ！', en: 'REACH!' }), '#ff8ad8', 22); E.sfx(1318, 0.25, 'square', 0.04, 1.2); } }
        if (!sl.done && sl.t >= sl.stop[2]) { sl.done = true; if (sl.res[0] === sl.res[1] && sl.res[1] === sl.res[2]) s.slotWin(E, sl.res[0]); }
        if (sl.t >= sl.stop[2] + 0.6) s.slot = null;
      }
      s.physics(dt, E, false);
      // こぼれ中のメダル（受け皿へ）
      for (i = s.falls.length - 1; i >= 0; i--) {
        var f = s.falls[i]; f.t += dt; f.vy += 1400 * dt; f.x += f.vx * dt; f.y += f.vy * dt;
        if (f.side ? f.t > 0.5 : f.y > E.H - 60 - (s.tray.length % 5) * 3) { s.falls.splice(i, 1); if (!f.side) { s.tray.push({ x: f.x + E.rnd(-6, 6), y: E.H - 52 + E.rnd(-10, 14), gold: f.d.gold, life: 2.5 }); } }
      }
      s.tray.forEach(function (t) { t.life -= dt; }); s.tray = s.tray.filter(function (t) { return t.life > 0; }); if (s.tray.length > 120) s.tray.splice(0, s.tray.length - 120);
      // まとめてこぼれた数を数える
      if (s.burstT > 0) { s.burstT -= dt; if (s.burstT <= 0) { s.bigDrop(E, s.burstN); s.burstN = 0; } }
      // 持ちメダル表示はくるくる増える
      s.shown += (s.medals - s.shown) * Math.min(1, dt * 10); if (Math.abs(s.medals - s.shown) < 0.5) s.shown = s.medals;
      // メダルがなくなって、何も動いていなければおしまい
      var busy = s.drops.length || s.rain.length || s.feed.length || s.falls.length || s.slot || s.spins || s.burstT > 0;
      if (s.medals <= 0 && !busy) { s.quietT += dt; if (s.quietT > 3.5) { E.text(E.W / 2, 360, T({ ja: 'メダルがなくなった', en: 'Out of medals' }), '#fff', 30); E.gameOver({ quiet: true }); } } else s.quietT = 0;
    },

    // ---- 描画 ----
    drawMedal: function (c, x, y, gold, sc, rb) {
      var r = (gold ? R * 1.35 : R) * (sc || 1);
      c.fillStyle = rb ? E.hsl((E.t * 240 + x) % 360, 90, 65) : gold ? '#f2c94c' : '#ced4da'; c.beginPath(); c.arc(x, y, r, 0, 6.283); c.fill();
      c.strokeStyle = rb ? '#fff' : gold ? '#b8860b' : '#868e96'; c.lineWidth = rb ? 2.5 : 1.5; c.beginPath(); c.arc(x, y, r * 0.68, 0, 6.283); c.stroke();
      c.fillStyle = gold ? '#fff3bf' : '#f8f9fa'; c.beginPath(); c.arc(x - r * 0.35, y - r * 0.35, r * 0.25, 0, 6.283); c.fill();
    },
    drawTower: function (c, x, y, n) { // メダルの山：少しずつずらして重ねる
      for (var i = 0; i < 5; i++) { var yy = y + 6 - i * 4; c.fillStyle = i % 2 ? '#dee2e6' : '#adb5bd'; c.beginPath(); c.arc(x, yy, TOWER_R, 0, 6.283); c.fill(); c.strokeStyle = '#868e96'; c.lineWidth = 1.5; c.stroke(); }
      c.fillStyle = 'rgba(255,209,102,.9)'; c.beginPath(); c.arc(x, y - 10, TOWER_R * 0.62, 0, 6.283); c.fill();
      E.outlined(c, '×' + n, x, y - 10, 13, '#5a3d00');
    },
    drawDisc: function (c, d) { if (d.tower) this.drawTower(c, d.x, d.y, d.n); else this.drawMedal(c, d.x, d.y, d.gold, 1, d.rb); },
    drawHud: function (c, E) {
      var s = this, sh = Math.round(s.shown === undefined ? s.medals : s.shown);
      this.drawMedal(c, 30, 34, false, 1.3);
      E.outlined(c, String(sh), 54, 36, 34, s.medals > s.shown + 0.5 ? '#ffe066' : '#fff', 'left');
      E.outlined(c, T({ ja: '持ちメダル', en: 'MEDALS' }), 54, 66, 12, 'rgba(255,255,255,.7)', 'left');
      E.outlined(c, T({ ja: '払い出し ', en: 'WON ' }) + (s.paid || 0), E.W - 14, 30, 16, '#7ef0c6', 'right');
      var fl = (s.feed ? s.feed.length : 0) + (s.rain ? s.rain.length : 0);
      if (fl) E.outlined(c, T({ ja: '自動投入 ', en: 'AUTO-DROP ' }) + fl, E.W / 2 + 30, 30, 15, '#ffe066');
      // くやしさゲージ（ワイドIN中は残り時間）
      var bx = 150, bw = 110, wide = s.wideT > 0, v = wide ? s.wideT / WIDE_T : (s.sad || 0) / SAD_NEED;
      E.outlined(c, wide ? T({ ja: 'ワイドIN ', en: 'WIDE IN ' }) + s.wideT.toFixed(0) : T({ ja: 'くやしさ', en: 'GRUDGE' }), bx, 56, 11, wide ? '#74c0fc' : 'rgba(255,255,255,.7)', 'left');
      c.fillStyle = 'rgba(255,255,255,.15)'; c.fillRect(bx, 64, bw, 8); c.fillStyle = wide ? '#74c0fc' : '#ff8787'; c.fillRect(bx, 64, bw * Math.min(1, v), 8);
      // スロットの保留ランプ
      E.outlined(c, T({ ja: '保留', en: 'SPINS' }), E.W - 104, 64, 12, 'rgba(255,255,255,.7)', 'right');
      for (var i = 0; i < 4; i++) { c.fillStyle = i < (s.spins || 0) ? (s.spins >= 4 ? '#ffd166' : '#7ef0c6') : 'rgba(255,255,255,.18)'; c.beginPath(); c.arc(E.W - 90 + i * 22, 64, 7, 0, 6.283); c.fill(); }
    },
    draw: function (c, E) {
      var s = this, W = E.W, H = E.H, i;
      c.fillStyle = '#1b1030'; c.fillRect(0, 0, W, H);
      // 筐体の飾り（左右の電飾）
      for (i = 0; i < 11; i++) { var on = Math.floor(E.t * 6 + i) % 3 === 0; c.fillStyle = on ? '#ffd166' : 'rgba(255,209,102,.25)'; c.beginPath(); c.arc(22, 220 + i * 34, 4, 0, 6.283); c.arc(W - 22, 220 + i * 34, 4, 0, 6.283); c.fill(); }
      if (!s.ds) return;
      // スロット画面
      var sx = W / 2 - 90, sy = 106;
      c.fillStyle = '#0b0716'; c.fillRect(sx - 6, sy - 4, 192, 62); c.strokeStyle = s.slot ? '#ffd166' : '#6c5ce7'; c.lineWidth = 3; c.strokeRect(sx - 6, sy - 4, 192, 62);
      for (i = 0; i < 3; i++) {
        c.fillStyle = '#f8f9fa'; c.fillRect(sx + i * 62, sy, 56, 54);
        var sym = s.reel[i], col = sym === '7' ? '#e03131' : sym === '★' ? '#2b8a3e' : sym === 'BAR' ? '#1864ab' : '#000';
        c.font = '900 ' + (sym === 'BAR' ? 18 : 30) + 'px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(sym, sx + i * 62 + 28, sy + 28);
      }
      // 配当表（スロットの左右）
      var pays = [['777', T({ ja: '45枚+金', en: '45+gold' }), '#ff8787'], ['★★★', T({ ja: 'ラッシュ', en: 'RUSH' }), '#7ef0c6'], ['BAR', T({ ja: 'ワイドIN', en: 'WIDE IN' }), '#74c0fc'],
                  ['🔔🔔🔔', T({ ja: '15枚', en: '15' }), '#ffe066'], ['🍒🍒🍒', T({ ja: '5枚', en: '5' }), '#ffa8a8'], ['', T({ ja: '→台に投入', en: '→ to table' }), 'rgba(255,255,255,.6)']];
      c.font = '900 10px system-ui, sans-serif'; c.textBaseline = 'middle';
      pays.forEach(function (p, j) { var left = j < 3, y = 114 + (j % 3) * 18, x0 = left ? 6 : W - 104, x1 = left ? 106 : W - 6;
        c.textAlign = 'left'; c.fillStyle = p[2]; c.fillText(p[0], x0, y); c.textAlign = 'right'; c.fillStyle = p[0] ? '#fff' : p[2]; c.fillText(p[1], x1, y); });
      // ミッション
      if (s.mission) { var m = s.mission; E.outlined(c, T({ ja: 'ミッション：', en: 'MISSION: ' }) + T(m.text) + ' ' + m.n + '/' + m.goal + T({ ja: '　→ ' + m.reward + '枚', en: '  → ' + m.reward }), W / 2, 178, 12, '#ffe066'); }
      // 台
      var tg = c.createLinearGradient(0, BACK, 0, EDGE); tg.addColorStop(0, '#2f6f8f'); tg.addColorStop(1, '#1d4a63');
      c.fillStyle = tg; c.fillRect(TL, BACK, TR - TL, EDGE - BACK);
      // 左右の穴と、それをふさぐガード（残り3秒で点滅）
      c.fillStyle = '#0b0716'; c.fillRect(TL - 22, SIDE_OPEN, 22, EDGE - SIDE_OPEN); c.fillRect(TR, SIDE_OPEN, 22, EDGE - SIDE_OPEN);
      c.fillStyle = 'rgba(255,107,107,.35)'; c.fillRect(TL - 22, SIDE_OPEN, 22, 4); c.fillRect(TR, SIDE_OPEN, 22, 4);
      [-1, 1].forEach(function (sd) { var gi = sd < 0 ? 0 : 1; if (!s.guard(sd)) return; var gxx = sd < 0 ? TL - 8 : TR, blink = s.gT[gi] < 3 && Math.sin(E.t * 20) > 0;
        c.fillStyle = blink ? '#ffd166' : '#74c0fc'; c.fillRect(gxx, SIDE_OPEN, 8, EDGE - SIDE_OPEN);
        c.save(); c.translate(sd < 0 ? TL - 14 : TR + 14, (SIDE_OPEN + EDGE) / 2); c.rotate(-Math.PI / 2); E.outlined(c, 'GUARD ' + Math.ceil(s.gT[gi]), 0, 0, 10, blink ? '#ffd166' : '#a5d8ff'); c.restore(); });
      // 左右の壁
      c.fillStyle = '#5f4b8b'; c.fillRect(TL - 8, BACK, 8, SIDE_OPEN - BACK); c.fillRect(TR, BACK, 8, SIDE_OPEN - BACK);
      // 手前のふち
      c.fillStyle = '#ffd166'; c.fillRect(TL - 22, EDGE, TR - TL + 44, 4);
      // ピン
      PINS.forEach(function (p) { c.fillStyle = '#ff8787'; c.beginPath(); c.arc(p.x, p.y, PIN_R, 0, 6.283); c.fill(); c.fillStyle = '#ffc9c9'; c.beginPath(); c.arc(p.x - 4, p.y - 4, 5, 0, 6.283); c.fill(); });
      // 台の上のメダル（タワーは上に重ねて描く）
      for (i = 0; i < s.ds.length; i++) if (!s.ds[i].tower) s.drawDisc(c, s.ds[i]);
      for (i = 0; i < s.ds.length; i++) if (s.ds[i].tower) s.drawDisc(c, s.ds[i]);
      // 押し台と G穴
      var pg = c.createLinearGradient(0, BACK, 0, s.py); pg.addColorStop(0, '#495057'); pg.addColorStop(1, '#adb5bd');
      c.fillStyle = pg; c.fillRect(TL, BACK, TR - TL, s.py - BACK);
      c.fillStyle = s.rushT > 0 ? '#7ef0c6' : '#e9ecef'; c.fillRect(TL, s.py - 5, TR - TL, 5);
      [0, 1].forEach(function (g) { var gx0 = g ? TR - G_W : TL, on = s.guard(g ? 1 : -1);
        c.fillStyle = on ? 'rgba(116,192,252,.55)' : 'rgba(11,7,22,.85)'; c.fillRect(gx0 + 2, BACK + 4, G_W - 4, 26); c.strokeStyle = '#74c0fc'; c.lineWidth = 2; c.strokeRect(gx0 + 2, BACK + 4, G_W - 4, 26);
        E.outlined(c, 'G', gx0 + G_W / 2, BACK + 17, 14, '#74c0fc');
        for (var q = 0; q < G_NEED; q++) { c.fillStyle = q < s.gCnt[g] ? '#74c0fc' : 'rgba(255,255,255,.25)'; c.beginPath(); c.arc(gx0 + 5 + q * 6, BACK + 38, 2.4, 0, 6.283); c.fill(); } });
      if (s.rushT > 0) E.outlined(c, T({ ja: 'プッシュラッシュ ', en: 'PUSH RUSH ' }) + s.rushT.toFixed(1), W / 2, (BACK + s.py) / 2 + 8, 16, '#7ef0c6');
      // 投入中・自動投入中のメダル
      s.drops.forEach(function (dr) { s.drawMedal(c, dr.x, dr.y, false, 0.95); });
      s.rain.forEach(function (rn) { if (rn.tower) s.drawTower(c, rn.x, rn.y, rn.n); else s.drawMedal(c, rn.x, rn.y, rn.gold, 1.05, rn.rb); });
      // 受け皿
      c.fillStyle = '#120a22'; c.fillRect(TL - 22, EDGE + 4, TR - TL + 44, H - EDGE - 4);
      s.tray.forEach(function (t) { c.globalAlpha = Math.min(1, t.life * 2); s.drawMedal(c, t.x, t.y, t.gold, 0.9); }); c.globalAlpha = 1;
      // チャッカー（メダルの上に重ねて、はっきり見せる。ワイドは青、保留満タンは灰色で細い）
      var gx = s.gateX(E), gl = 0.55 + 0.45 * Math.sin(E.t * 10), cw = s.chkW(), x0 = gx - cw / 2, full = s.wideT <= 0 && s.spins >= 4;
      var cc = s.wideT > 0 ? '116,192,252' : full ? '173,181,189' : '126,240,198';
      c.fillStyle = 'rgba(' + cc + ',' + (0.22 + 0.15 * gl) + ')'; c.fillRect(x0, EDGE - 36, cw, 36);
      c.strokeStyle = 'rgb(' + cc + ')'; c.lineWidth = 3; c.beginPath(); c.moveTo(x0, EDGE - 36); c.lineTo(x0, EDGE + 22); c.lineTo(x0 + cw, EDGE + 22); c.lineTo(x0 + cw, EDGE - 36); c.stroke();
      c.fillStyle = 'rgba(' + cc + ',' + gl + ')'; c.fillRect(x0, EDGE, cw, 22);
      E.outlined(c, s.wideT > 0 ? 'WIDE IN' : 'IN', gx, EDGE + 11, s.wideT > 0 ? 13 : 14, '#0b2a3d');
      E.outlined(c, '▼', gx, EDGE - 46, 14, 'rgba(' + cc + ',' + gl + ')');
      // こぼれ中のメダル（縦に回りながら落ちる）
      s.falls.forEach(function (f) { c.save(); c.translate(f.x, f.y); c.scale(1, Math.max(0.25, Math.abs(Math.cos(f.t * 12)))); if (f.side) c.globalAlpha = Math.max(0, 1 - f.t * 2); s.drawMedal(c, 0, 0, f.d.gold, f.d.tower ? 1.5 : 1, f.d.rb); c.restore(); });
      if (E.state === 'play' && s.st < 5 && s.paid === 0) { E.outlined(c, T({ ja: 'タップでメダルを落とす（長押しで連続）', en: 'Tap to drop medals (hold for more)' }), W / 2, 236, 14, '#fff'); E.outlined(c, T({ ja: '← 端に落とすと G穴 →', en: '← edges: G pockets →' }), W / 2, 256, 12, '#a5d8ff'); }
    }
  });
})();
