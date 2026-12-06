/* メダルなだれ：ゲームセンターのメダル落とし（プッシャー）風。ステージ制ではなく、メダルがある限りずっと遊べる。
   画面をタップ（押しっぱなしで連続）した位置にメダルを落とす → 前後に動く押し台が、台の上のメダルを前へ押す →
   手前のふちからこぼれたメダルが払い出し（持ちメダルに戻る）。左右の下のほうは穴になっていて、そこに落ちたメダルは戻らない。
   奥のレールを左右に動く「チャッカー」をメダルが通ると、スロットが回る。そろうとメダルが降ってくる（7は大当たり、★は押し台がぐっと伸びるラッシュ）。
   たくさんのメダルが一度にこぼれる「どさっ！」の気持ちよさを一番大事にする（大きな文字・揺れ・音・紙ふぶき）。 */
(function () {
  var T = function (o) { return E.T(o); };
  var R = 12;                     // メダルの半径
  var TL = 50, TR = 370;          // 台の左右のふち
  var EDGE = 596;                 // 手前のふち（ここを越えたら払い出し）
  var SIDE_OPEN = 515;            // これより手前は、左右が穴になっている
  var BACK = 196;                 // 押し台の奥
  var P_MIN = 246, P_MAX = 318;   // 押し台の前の面が動く範囲（ラッシュ中はもっと前へ）
  var RAIL_Y = 184;               // チャッカーが動くレールの高さ
  var START = 50;                 // 最初の持ちメダル
  var SYM = ['7', '★', '🔔', '🍒', 'BAR'];
  // スロットの当たり：[絵柄, 確率]（そろわなかったときは外れ）
  var WINS = [['7', 1 / 100], ['★', 1 / 30], ['🔔', 1 / 16], ['🍒', 1 / 9]];

  E.run({
    id: 'medal', emoji: '🎰', endless: true, tapStart: true,
    name: { ja: 'メダルなだれ', en: 'Medal Avalanche' },
    howto: { ja: 'タップした場所にメダルを落とそう（押しっぱなしで連続）。押し台がメダルを押して、手前からこぼれた分がもらえます。<br>奥を動く「チャッカー」にメダルを通すとスロットが回る！ そろうとメダルが降ってきて、どさっと落ちる。<br>ステージはなし。メダルがなくなるまで、好きなだけ遊べます。',
             en: 'Tap to drop a medal where you touch (hold to keep dropping). The pusher shoves the pile, and whatever spills over the front edge is yours.<br>Get a medal through the moving CHECKER at the back to spin the slot! Match three and medals rain down for a big avalanche.<br>No stages — play as long as your medals last.' },
    goalText: function () { return T({ ja: 'どさっと落として、メダルを増やそう！', en: 'Make the medals pour over the edge!' }); },
    overText: function () { return { ja: '払い出し ' + this.paid + '枚', en: 'Won ' + this.paid + ' medals' }; },

    init: function (E) { this.medals = START; this.paid = 0; },
    setupStage: function (E) {
      var s = this;
      s.ds = []; s.falls = []; s.drops = []; s.rain = []; s.tray = [];
      s.pt = 0; s.py = P_MIN; s.pvy = 0; s.rushT = 0; s.gateT = Math.random() * 6;
      s.spins = 0; s.slot = null; s.reel = ['7', '🔔', '🍒']; s.dropT = 0;
      s.burstN = 0; s.burstT = 0; s.clinkT = 0; s.quietT = 0; s.shown = s.medals; s.st = 0;
      // 最初から台の上にメダルを敷きつめておく（すぐにこぼれ始める状態）
      for (var i = 0; i < 150; i++) s.ds.push({ x: E.rnd(TL + R, TR - R), y: E.rnd(P_MAX + R, EDGE - 30), vx: 0, vy: 0, gold: false });
      for (i = 0; i < 240; i++) s.physics(1 / 60, E, true); // ならしておく（このときこぼれたものは数えない）
    },
    // ---- 入力：押した場所に落とす。押しっぱなしで連続 ----
    onDown: function (x, y, E) { this.dropT = 0; this.tryDrop(E, x); },
    tryDrop: function (E, x) {
      var s = this; if (s.medals <= 0) return;
      s.medals--; s.dropT = 0.2;
      x = Math.max(TL + R + 2, Math.min(TR - R - 2, x));
      var gx = s.gateX(E), hit = Math.abs(x - gx) < 22;
      s.drops.push({ x: x, y: 104, t: 0, hit: hit, gx: gx });
      E.sfx(1500, 0.04, 'triangle', 0.025, 0.8);
    },
    gateX: function () { return 210 + Math.sin(this.gateT * 1.6) * 128; },

    // ---- 物理：押し台・壁・メダルどうしのぶつかり ----
    physics: function (dt, E, silent) {
      var s = this, ds = s.ds, i, j, d;
      var damp = Math.exp(-6 * dt);
      for (i = 0; i < ds.length; i++) { d = ds[i]; d.vx *= damp; d.vy *= damp; d.x += d.vx * dt; d.y += d.vy * dt; }
      // ぶつかり（格子で近いものだけ調べる）
      for (var it = 0; it < 3; it++) {
        var grid = {}, C = R * 2 + 2;
        for (i = 0; i < ds.length; i++) { d = ds[i]; var k = Math.floor(d.x / C) + ',' + Math.floor(d.y / C); (grid[k] || (grid[k] = [])).push(i); }
        for (i = 0; i < ds.length; i++) {
          d = ds[i]; var cx = Math.floor(d.x / C), cy = Math.floor(d.y / C);
          for (var ox = -1; ox <= 1; ox++) for (var oy = -1; oy <= 1; oy++) {
            var cell = grid[(cx + ox) + ',' + (cy + oy)]; if (!cell) continue;
            for (var n = 0; n < cell.length; n++) {
              j = cell[n]; if (j <= i) continue; var e = ds[j];
              var dx = e.x - d.x, dy = e.y - d.y, rr = (d.gold ? R * 1.35 : R) + (e.gold ? R * 1.35 : R), q = dx * dx + dy * dy;
              if (q >= rr * rr || q < 1e-6) continue;
              var dist = Math.sqrt(q), nx = dx / dist, ny = dy / dist, push = (rr - dist) * 0.5;
              d.x -= nx * push; d.y -= ny * push; e.x += nx * push; e.y += ny * push;
              var rv = (e.vx - d.vx) * nx + (e.vy - d.vy) * ny; if (rv < 0) { rv *= 0.5; d.vx += rv * nx; d.vy += rv * ny; e.vx -= rv * nx; e.vy -= rv * ny; }
            }
          }
        }
        // 押し台と壁
        for (i = 0; i < ds.length; i++) {
          d = ds[i]; var r = d.gold ? R * 1.35 : R;
          if (d.y - r < s.py) { d.y = s.py + r; if (s.pvy > 0 && d.vy < s.pvy) d.vy = s.pvy; }
          if (d.y < SIDE_OPEN) { if (d.x < TL + r) { d.x = TL + r; d.vx = Math.abs(d.vx) * 0.3; } if (d.x > TR - r) { d.x = TR - r; d.vx = -Math.abs(d.vx) * 0.3; } }
        }
      }
      // こぼれたメダル
      for (i = ds.length - 1; i >= 0; i--) {
        d = ds[i];
        if (d.y > EDGE) { ds.splice(i, 1); if (!silent) s.payout(E, d); }
        else if (d.y >= SIDE_OPEN && (d.x < TL || d.x > TR)) { ds.splice(i, 1); if (!silent) s.falls.push({ x: d.x, y: d.y, vx: d.x < TL ? -60 : 60, vy: 40, t: 0, side: true, gold: d.gold }); }
      }
    },
    payout: function (E, d) {
      var s = this, v = d.gold ? 10 : 1;
      s.medals += v; s.paid += v; E.addScore(v, true);
      s.falls.push({ x: d.x, y: d.y, vx: d.vx * 0.3, vy: Math.max(60, d.vy), t: 0, gold: d.gold });
      s.burstN += v; s.burstT = 0.45;
      if (s.clinkT <= 0) { s.clinkT = 0.035; E.sfx(E.rnd(2200, 3200), 0.06, 'triangle', 0.035, 0.9); }
      if (d.gold) { E.text(d.x, EDGE - 30, '+10', '#ffd166', 24); E.sfx(1318, 0.15, 'square', 0.05, 1.3); }
    },
    // まとめてこぼれたら「どさっ！」
    bigDrop: function (E, n) {
      if (n < 4) return;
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
      var s = this, r = Math.random(), acc = 0, win = null;
      for (var i = 0; i < WINS.length; i++) { acc += WINS[i][1]; if (r < acc) { win = WINS[i][0]; break; } }
      var res;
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
      var s = this;
      if (sym === '7') {
        E.text(E.W / 2, 300, 'JACKPOT!!', '#ffd166', 54); E.flash('#fff3b0', 0.5); E.shake(14); E.confetti(120); E.fanfare(true);
        s.addRain(E, 45, 2); s.rushT = Math.max(s.rushT, 5);
      } else if (sym === '★') {
        E.text(E.W / 2, 300, T({ ja: 'プッシュラッシュ！', en: 'PUSH RUSH!' }), '#7ef0c6', 40); E.flash('#d3f9d8', 0.3); E.shake(8); E.fanfare(false);
        s.rushT = Math.max(s.rushT, 7); s.addRain(E, 5, 0);
      } else if (sym === '🔔') {
        E.text(E.W / 2, 300, T({ ja: 'メダル 15枚！', en: '15 MEDALS!' }), '#ffe066', 40); E.flash('#fff3b0', 0.25); E.fanfare(false); s.addRain(E, 15, 0);
      } else {
        E.text(E.W / 2, 300, T({ ja: 'メダル 5枚', en: '5 MEDALS' }), '#ffa8a8', 32); E.sfx(1046, 0.15, 'square', 0.05); s.addRain(E, 5, 0);
      }
    },
    // メダルが上から降ってきて台に積もる
    addRain: function (E, n, gold) {
      for (var i = 0; i < n; i++) this.rain.push({ x: E.rnd(TL + 20, TR - 20), y: E.rnd(-260, -10) - i * 9, vy: E.rnd(380, 520), gold: i < gold });
    },

    update: function (dt, E) {
      var s = this, i; s.st += dt;
      s.gateT += dt; if (s.clinkT > 0) s.clinkT -= dt; if (s.rushT > 0) s.rushT -= dt;
      // 押し台：ラッシュ中は前に長く、速く動く
      var rush = s.rushT > 0, spd = rush ? 3.2 : 2.4, front = rush ? P_MAX + 60 : P_MAX;
      s.pt += dt * spd; var ny = P_MIN + (front - P_MIN) * (0.5 - 0.5 * Math.cos(s.pt));
      s.pvy = (ny - s.py) / dt; s.py = ny;
      // 押しっぱなしで連続投入
      if (E.down && E.py > E.HUD_H) { s.dropT -= dt; if (s.dropT <= 0) s.tryDrop(E, E.px); }
      // 投入されたメダル：レールを通って台へ
      for (i = s.drops.length - 1; i >= 0; i--) {
        var dr = s.drops[i]; dr.t += dt; dr.y += 520 * dt;
        if (!dr.checked && dr.y >= RAIL_Y) { dr.checked = true; if (Math.abs(dr.x - s.gateX(E)) < 22) { s.spins = Math.min(4, s.spins + 1); E.text(dr.x, RAIL_Y - 18, T({ ja: 'チャッカー！', en: 'CHECKER!' }), '#7ef0c6', 18); E.ring(dr.x, RAIL_Y, '#7ef0c6', 40); E.sfx(1568, 0.1, 'square', 0.05, 1.2); } }
        if (dr.y >= s.py + R) { s.drops.splice(i, 1); s.ds.push({ x: dr.x + E.rnd(-2, 2), y: s.py + R + 1, vx: E.rnd(-20, 20), vy: 160, gold: false }); E.sfx(900, 0.03, 'square', 0.02); }
      }
      // 降ってくるメダル
      for (i = s.rain.length - 1; i >= 0; i--) {
        var rn = s.rain[i]; rn.y += rn.vy * dt;
        if (rn.y >= s.py + 20 + (rn.x % 7) * 6) { s.rain.splice(i, 1); s.ds.push({ x: rn.x, y: rn.y, vx: E.rnd(-40, 40), vy: 200, gold: rn.gold }); if (s.clinkT <= 0) { s.clinkT = 0.03; E.sfx(E.rnd(1800, 2600), 0.05, 'triangle', 0.03); } }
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
        if (f.side ? f.t > 0.5 : f.y > E.H - 60 - (s.tray.length % 5) * 3) { s.falls.splice(i, 1); if (!f.side) { s.tray.push({ x: f.x + E.rnd(-6, 6), y: E.H - 52 + E.rnd(-10, 14), gold: f.gold, life: 2.5 }); } }
      }
      s.tray.forEach(function (t) { t.life -= dt; }); s.tray = s.tray.filter(function (t) { return t.life > 0; }); if (s.tray.length > 120) s.tray.splice(0, s.tray.length - 120);
      // まとめてこぼれた数を数える
      if (s.burstT > 0) { s.burstT -= dt; if (s.burstT <= 0) { s.bigDrop(E, s.burstN); s.burstN = 0; } }
      // 持ちメダル表示はくるくる増える
      s.shown += (s.medals - s.shown) * Math.min(1, dt * 10); if (Math.abs(s.medals - s.shown) < 0.5) s.shown = s.medals;
      // メダルがなくなって、何も動いていなければおしまい
      var busy = s.drops.length || s.rain.length || s.falls.length || s.slot || s.spins || s.burstT > 0;
      if (s.medals <= 0 && !busy) { s.quietT += dt; if (s.quietT > 3.5) { E.text(E.W / 2, 360, T({ ja: 'メダルがなくなった', en: 'Out of medals' }), '#fff', 30); E.gameOver({ quiet: true }); } } else s.quietT = 0;
    },

    // ---- 描画 ----
    drawMedal: function (c, x, y, gold, sc) {
      var r = (gold ? R * 1.35 : R) * (sc || 1);
      c.fillStyle = gold ? '#f2c94c' : '#ced4da'; c.beginPath(); c.arc(x, y, r, 0, 6.283); c.fill();
      c.strokeStyle = gold ? '#b8860b' : '#868e96'; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, r * 0.68, 0, 6.283); c.stroke();
      c.fillStyle = gold ? '#fff3bf' : '#f8f9fa'; c.beginPath(); c.arc(x - r * 0.35, y - r * 0.35, r * 0.25, 0, 6.283); c.fill();
    },
    drawHud: function (c, E) {
      var s = this, sh = Math.round(s.shown === undefined ? s.medals : s.shown);
      this.drawMedal(c, 30, 34, false, 1.3);
      E.outlined(c, String(sh), 54, 36, 34, s.medals > s.shown + 0.5 ? '#ffe066' : '#fff', 'left');
      E.outlined(c, T({ ja: '持ちメダル', en: 'MEDALS' }), 54, 66, 12, 'rgba(255,255,255,.7)', 'left');
      E.outlined(c, T({ ja: '払い出し ', en: 'WON ' }) + (s.paid || 0), E.W - 14, 30, 16, '#7ef0c6', 'right');
      // スロットの保留ランプ
      E.outlined(c, T({ ja: '保留', en: 'SPINS' }), E.W - 104, 64, 12, 'rgba(255,255,255,.7)', 'right');
      for (var i = 0; i < 4; i++) { c.fillStyle = i < (s.spins || 0) ? '#7ef0c6' : 'rgba(255,255,255,.18)'; c.beginPath(); c.arc(E.W - 90 + i * 22, 64, 7, 0, 6.283); c.fill(); }
    },
    draw: function (c, E) {
      var s = this, W = E.W, H = E.H, i;
      c.fillStyle = '#1b1030'; c.fillRect(0, 0, W, H);
      // 筐体の飾り（左右の電飾）
      for (i = 0; i < 14; i++) { var on = Math.floor(E.t * 6 + i) % 3 === 0; c.fillStyle = on ? '#ffd166' : 'rgba(255,209,102,.25)'; c.beginPath(); c.arc(22, 120 + i * 34, 4, 0, 6.283); c.arc(W - 22, 120 + i * 34, 4, 0, 6.283); c.fill(); }
      if (!s.ds) return;
      // スロット画面
      var sx = W / 2 - 90, sy = 106;
      c.fillStyle = '#0b0716'; c.fillRect(sx - 6, sy - 4, 192, 62); c.strokeStyle = s.slot ? '#ffd166' : '#6c5ce7'; c.lineWidth = 3; c.strokeRect(sx - 6, sy - 4, 192, 62);
      for (i = 0; i < 3; i++) {
        c.fillStyle = '#f8f9fa'; c.fillRect(sx + i * 62, sy, 56, 54);
        var sym = s.reel[i], col = sym === '7' ? '#e03131' : sym === '★' ? '#2b8a3e' : sym === 'BAR' ? '#1c1c1c' : '#000';
        c.font = '900 ' + (sym === 'BAR' ? 18 : 30) + 'px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(sym, sx + i * 62 + 28, sy + 28);
      }
      // レールとチャッカー
      c.fillStyle = '#3b2d5c'; c.fillRect(TL, RAIL_Y - 4, TR - TL, 8);
      var gx = s.gateX(E), gl = 0.6 + 0.4 * Math.sin(E.t * 10);
      c.fillStyle = 'rgba(126,240,198,' + gl + ')'; c.fillRect(gx - 22, RAIL_Y - 7, 44, 14);
      E.outlined(c, 'IN', gx, RAIL_Y, 11, '#0b3d2c');
      // 台
      var tg = c.createLinearGradient(0, BACK, 0, EDGE); tg.addColorStop(0, '#2f6f8f'); tg.addColorStop(1, '#1d4a63');
      c.fillStyle = tg; c.fillRect(TL, BACK, TR - TL, EDGE - BACK);
      // 左右の穴
      c.fillStyle = '#0b0716'; c.fillRect(TL - 22, SIDE_OPEN, 22, EDGE - SIDE_OPEN); c.fillRect(TR, SIDE_OPEN, 22, EDGE - SIDE_OPEN);
      c.fillStyle = 'rgba(255,107,107,.35)'; c.fillRect(TL - 22, SIDE_OPEN, 22, 4); c.fillRect(TR, SIDE_OPEN, 22, 4);
      // 左右の壁
      c.fillStyle = '#5f4b8b'; c.fillRect(TL - 8, BACK, 8, SIDE_OPEN - BACK); c.fillRect(TR, BACK, 8, SIDE_OPEN - BACK);
      // 手前のふち
      c.fillStyle = '#ffd166'; c.fillRect(TL - 22, EDGE, TR - TL + 44, 4);
      // 台の上のメダル
      for (i = 0; i < s.ds.length; i++) { var d = s.ds[i]; s.drawMedal(c, d.x, d.y, d.gold); }
      // 押し台
      var pg = c.createLinearGradient(0, BACK, 0, s.py); pg.addColorStop(0, '#495057'); pg.addColorStop(1, '#adb5bd');
      c.fillStyle = pg; c.fillRect(TL, BACK, TR - TL, s.py - BACK);
      c.fillStyle = s.rushT > 0 ? '#7ef0c6' : '#e9ecef'; c.fillRect(TL, s.py - 5, TR - TL, 5);
      if (s.rushT > 0) E.outlined(c, T({ ja: 'プッシュラッシュ ', en: 'PUSH RUSH ' }) + s.rushT.toFixed(1), W / 2, (BACK + s.py) / 2, 16, '#7ef0c6'); // ラッシュの残り時間は押し台の上に
      // 投入中・降ってくるメダル
      s.drops.forEach(function (dr) { s.drawMedal(c, dr.x, dr.y, false, 0.95); });
      s.rain.forEach(function (rn) { if (rn.y > 96) s.drawMedal(c, rn.x, rn.y, rn.gold, 1.1); });
      // 受け皿
      c.fillStyle = '#120a22'; c.fillRect(TL - 22, EDGE + 4, TR - TL + 44, H - EDGE - 4);
      s.tray.forEach(function (t) { c.globalAlpha = Math.min(1, t.life * 2); s.drawMedal(c, t.x, t.y, t.gold, 0.9); }); c.globalAlpha = 1;
      // こぼれ中のメダル（縦に回りながら落ちる）
      s.falls.forEach(function (f) { c.save(); c.translate(f.x, f.y); c.scale(1, Math.max(0.25, Math.abs(Math.cos(f.t * 12)))); if (f.side) c.globalAlpha = Math.max(0, 1 - f.t * 2); s.drawMedal(c, 0, 0, f.gold); c.restore(); });
      if (E.state === 'play' && s.st < 4 && s.paid === 0) E.outlined(c, T({ ja: 'タップでメダルを落とす（長押しで連続）', en: 'Tap to drop medals (hold for more)' }), W / 2, 228, 15, '#fff');
    }
  });
})();
