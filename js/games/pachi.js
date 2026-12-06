/* ピカパチ：パチンコ風。ステージ制ではなく、玉がある限りずっと遊べる。
   画面を押している間、玉を打ち出し続ける。下の「ハンドル」の位置で強さが変わる（弱いと左、強いと右へ）。
   しかけ：
   ・ヘソ（中央のスタート入賞口）：入ると +3玉、真ん中の液晶で数字がまわる（保留は4つまで）。
   ・ワープ：液晶の左のワープに入った玉は、液晶の下のステージを転がって、ヘソの真上に落ちることがある。
   ・風車：まわっていて、当たった玉をはじく。
   ・一般入賞口（左）：+2玉。
   ・右ルート（強く打つ）：ゲート → 電チュー（開くと入りやすい）→ アタッカー（大当たり中だけ開く）。
   ・大当たり：右打ちでアタッカーへ。1回 +10玉 × 7個 × 6ラウンド（ST図柄）／4ラウンド（それ以外）。奇数の当たりは「ST」（しばらく当たりやすい）、
     偶数は「時短」（電チューがよく開いて、玉が減りにくい）。ST・時短中も右打ち。
   玉がどっと増える「ジャラジャラ」の気持ちよさを大事にする。 */
(function () {
  var T = function (o) { return E.T(o); };
  var BR = 5;                       // 玉の半径
  var GRAV = 900;                   // 重力
  var CX = 210, CY = 304, RO = 196; // 盤面の上のまるいふち（中心と半径）
  var LX = 14, RX = 406;            // 盤面の左右のふち
  var LANE = 34, RI = RO - 20;      // 発射レーンの内側のレール（左はしを上って、左上で盤面に出る）
  var RAIL_END = Math.PI * 1.27;    // レールの終わり（左上）
  var FLOOR = 636;                  // これより下に落ちたらアウト
  var HY = 652;                     // ハンドル（強さ）の帯
  var DISP = { x0: 142, x1: 278, y0: 168, y1: 286 }; // 液晶
  var HESO = { x: 210, y: 392 };    // ヘソ
  var WARP = { x: 135, y: 252 };    // ワープの入口
  var GATE = { x: 382, y: 376 };    // ゲート（右ルート）
  var TULIP = { x: 352, y: 478 };   // 電チュー
  var ATK = { x0: 300, x1: 368, y: 588 }; // アタッカー
  var POCKETS = [{ x: 76, y: 520 }, { x: 150, y: 592 }]; // 一般入賞口（左）
  var MILLS = [{ x: 96, y: 336, dir: 1 }, { x: 178, y: 500, dir: -1 }]; // 風車
  var START = 500;                  // 最初の持ち玉
  var P_NORMAL = 1 / 32, P_ST = 1 / 12, ST_N = 12, JITAN_N = 15;
  var R_MAX = 7, R_TIME = 10;           // 1ラウンドで入る数・時間
  var ROUNDS_ST = 6, ROUNDS_N = 4;          // ラウンド数（ST図柄・それ以外）
  var PAY = { heso: 3, tulip: 1, pocket: 2, atk: 10 };

  // 壁（線分）
  var WALLS = [
    [LANE, CY, LANE, HY], [LX, CY, LX, HY], [RX, CY, RX, HY],
    [DISP.x0, DISP.y0 + 8, CX, DISP.y0 - 4], [CX, DISP.y0 - 4, DISP.x1, DISP.y0 + 8], // 液晶の屋根
    [DISP.x0, DISP.y0 + 8, DISP.x0, DISP.y1], [DISP.x1, DISP.y0 + 8, DISP.x1, DISP.y1], [DISP.x0, DISP.y1, DISP.x1, DISP.y1],
    [DISP.x1, DISP.y1, 298, 432], // 右ルートの仕切り
    [RX, 322, 386, 344] // 右の壁ぞいの玉を、ゲートのほうへ返す
  ];
  for (var ra = 0; ra < 8; ra++) { var a0 = Math.PI + (RAIL_END - Math.PI) * ra / 8, a1 = Math.PI + (RAIL_END - Math.PI) * (ra + 1) / 8; WALLS.push([CX + Math.cos(a0) * RI, CY + Math.sin(a0) * RI, CX + Math.cos(a1) * RI, CY + Math.sin(a1) * RI]); }
  // ヘソ・入賞口のふちの釘
  var POSTS = [{ x: 201, y: 386 }, { x: 219, y: 386 }];
  POCKETS.forEach(function (p) { POSTS.push({ x: p.x - 10, y: p.y - 4 }, { x: p.x + 10, y: p.y - 4 }); });
  // 釘：ならべてから、しかけの近くは抜く
  var NAILS = [];
  (function () {
    function near(x, y, px, py, r) { return Math.hypot(x - px, y - py) < r; }
    function segD(x, y, s) { var ax = s[0], ay = s[1], bx = s[2], by = s[3], dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))); return Math.hypot(x - ax - dx * t, y - ay - dy * t); }
    for (var row = 0, y = 150; y <= 612; y += 23, row++) {
      for (var x = 46 + (row % 2) * 13; x <= 396; x += 26) {
        if (y < CY && Math.hypot(x - CX, y - CY) > RO - 16) continue;
        if (x > DISP.x0 - 14 && x < DISP.x1 + 14 && y > DISP.y0 - 18 && y < DISP.y1 + 40) continue;
        if (MILLS.some(function (m) { return near(x, y, m.x, m.y, 26); })) continue;
        if (Math.abs(x - HESO.x) < 28 && y > HESO.y - 36 && y < HESO.y + 14) continue;
        if (near(x, y, WARP.x, WARP.y, 18) || near(x, y, GATE.x, GATE.y, 16)) continue;
        if (Math.abs(x - TULIP.x) < 30 && y > TULIP.y - 26 && y < TULIP.y + 14) continue;
        if (x > ATK.x0 - 10 && x < ATK.x1 + 10 && y > ATK.y - 22 && y < ATK.y + 14) continue;
        if (POCKETS.some(function (p) { return Math.abs(x - p.x) < 22 && y > p.y - 22 && y < p.y + 14; })) continue;
        if (segD(x, y, [DISP.x1, DISP.y1, 298, 432]) < 11 || segD(x, y, [RX, 322, 386, 344]) < 11) continue;
        if (y < CY && Math.hypot(x - CX, y - CY) > RI - 14 && Math.atan2(y - CY, x - CX) + Math.PI * 2 < RAIL_END + 0.12) continue;
        if (x < LANE + 10) continue;
        NAILS.push({ x: x, y: y });
      }
    }
    // ワープへ寄せる釘と、ヘソの上の「命釘」
    NAILS.push({ x: 198, y: 360 }, { x: 222, y: 360 });
  })();
  var NAIL_R = 3;
  // 釘を格子に分けておく（近くだけ調べる）
  var NGRID = {}, NC = 24;
  NAILS.concat(POSTS).forEach(function (n) { var k = Math.floor(n.x / NC) + ',' + Math.floor(n.y / NC); (NGRID[k] = NGRID[k] || []).push(n); });

  E.run({
    id: 'pachi', emoji: '🎊', endless: true, tapStart: true,
    name: { ja: 'ピカパチ', en: 'Pika Pachi' },
    howto: { ja: '押している間、玉を打ち出します。下のハンドルで強さを決めよう（弱い→左、強い→右）。<br>まずは左打ちで真ん中の「ヘソ」を狙う。入ると液晶の数字がまわり、3つそろえば大当たり！<br>大当たり中とST・時短中は「右打ち」。右のアタッカーに入れて玉をどっさり増やそう。ステージはなし、玉がなくなるまで遊べます。',
             en: 'Hold to keep firing balls. Set the power with the handle at the bottom (weak → left, strong → right).<br>Aim left for the center START pocket. Each ball in spins the reels — three of a kind is a JACKPOT!<br>During jackpots, ST and time-saver modes, shoot RIGHT into the attacker to rake in balls. No stages — play until you run out.' },
    goalText: function () { return T({ ja: 'ヘソを狙って、大当たりを引こう！', en: 'Aim for the START pocket and hit the jackpot!' }); },
    overText: function () { return { ja: '払い出し ' + this.paid + '玉', en: 'Won ' + this.paid + ' balls' }; },

    init: function (E) { this.balls = START; this.paid = 0; },
    setupStage: function (E) {
      var s = this;
      s.bs = []; s.stage = []; s.falls = []; s.pours = [];
      s.power = 0.3; s.fireT = 0; s.hold = 0; s.spin = null; s.reel = [7, 1, 3];
      s.mode = 'normal'; s.modeN = 0; s.jp = null; s.tulipT = 0; s.futsu = null; s.gateHold = 0;
      s.millA = 0; s.shown = s.balls; s.quietT = 0; s.st = 0; s.chain = 0; s.jpPaid = 0; s.foulT = 0;
    },
    right: function () { return !!this.jp || this.mode !== 'normal'; }, // 右打ちのとき
    onDown: function (x, y, E) { if (y > HY - 4) this.setPower(x); },
    setPower: function (x) { this.power = Math.max(0, Math.min(1, (x - 40) / 340)); },
    onKey: function (k, E) { if (k === 'ArrowLeft') this.power = Math.max(0, this.power - 0.02); if (k === 'ArrowRight') this.power = Math.min(1, this.power + 0.02); },

    fire: function (E) {
      var s = this; if (s.balls <= 0 || s.bs.length > 45) return;
      s.balls--; var p = s.power + E.rnd(-0.012, 0.012); // 手のふるえ
      s.bs.push({ x: 24, y: HY - 10, vx: 0, vy: -(990 + p * 115), lane: true, still: 0 });
      E.sfx(E.rnd(300, 360), 0.03, 'square', 0.015, 1.4);
    },

    // ---- 玉の物理 ----
    step: function (b, h, E) {
      var s = this;
      b.vy += GRAV * h; b.x += b.vx * h; b.y += b.vy * h;
      // 上のまるいふち（内側をすべる）
      if (b.y < CY) { var dx = b.x - CX, dy = b.y - CY, d = Math.hypot(dx, dy); if (d > RO - BR) { var nx = dx / d, ny = dy / d; b.x = CX + nx * (RO - BR); b.y = CY + ny * (RO - BR); var vn = b.vx * nx + b.vy * ny; if (vn > 0) { b.vx -= 1.08 * vn * nx; b.vy -= 1.08 * vn * ny; } } }
      // 壁
      for (var i = 0; i < WALLS.length; i++) {
        var w = WALLS[i];
        var ax = w[0], ay = w[1], ex = w[2] - ax, ey = w[3] - ay, t = Math.max(0, Math.min(1, ((b.x - ax) * ex + (b.y - ay) * ey) / (ex * ex + ey * ey)));
        var qx = ax + ex * t, qy = ay + ey * t, ddx = b.x - qx, ddy = b.y - qy, dd = Math.hypot(ddx, ddy), lim = BR + 1.5;
        if (dd < lim && dd > 0.0001) { var mx = ddx / dd, my = ddy / dd; b.x = qx + mx * lim; b.y = qy + my * lim; var v2 = b.vx * mx + b.vy * my; if (v2 < 0) { b.vx -= 1.4 * v2 * mx; b.vy -= 1.4 * v2 * my; } }
      }
      // アタッカーのふた（閉じているときは板）
      if (!(s.jp && s.jp.open) && b.x > ATK.x0 && b.x < ATK.x1 && b.y > ATK.y - BR - 2 && b.y < ATK.y + 4 && b.vy > 0) { b.y = ATK.y - BR - 2; b.vy *= -0.35; b.vx += (b.x < (ATK.x0 + ATK.x1) / 2 ? -1 : 1) * 30; }
      // 釘
      var gx = Math.floor(b.x / NC), gy = Math.floor(b.y / NC);
      for (var ix = gx - 1; ix <= gx + 1; ix++) for (var iy = gy - 1; iy <= gy + 1; iy++) {
        var list = NGRID[ix + ',' + iy]; if (!list) continue;
        for (var j = 0; j < list.length; j++) s.hitCircle(b, list[j].x, list[j].y, NAIL_R, 0.5, 0);
      }
      // 電チューの羽（開くと左右に広がる）
      var op = s.tulipT > 0, wx = op ? 21 : 7, wy = op ? -10 : -4;
      s.hitCircle(b, TULIP.x - wx, TULIP.y + wy, 3, 0.4, 0); s.hitCircle(b, TULIP.x + wx, TULIP.y + wy, 3, 0.4, 0);
      // 風車
      for (i = 0; i < MILLS.length; i++) s.hitCircle(b, MILLS[i].x, MILLS[i].y, 9, 0.5, MILLS[i].dir * 220);
      if (b.vx > 1400) b.vx = 1400; if (b.vx < -1400) b.vx = -1400; if (b.vy > 1400) b.vy = 1400;
    },
    // レールに沿って上る玉：計算で動かす（強さと飛ぶ先がきれいに比例するように）
    arcStep: function (b, dt) {
      var r = RO - BR;
      if (!b.arc) { b.arc = Math.PI; b.vc2 = b.vy * b.vy; }
      var v2 = b.vc2 + 2 * GRAV * r * Math.sin(b.arc), v = Math.sqrt(Math.max(0, v2));
      b.arc += v / r * dt;
      if (b.arc >= Math.PI * 2) b.arc = Math.PI * 2;
      var sn = Math.sin(b.arc), cs = Math.cos(b.arc); b.x = CX + cs * r; b.y = CY + sn * r;
      v2 = b.vc2 + 2 * GRAV * r * sn; v = Math.sqrt(Math.max(0, v2));
      var detach = v2 <= 0 || v2 / r < -GRAV * sn || b.arc >= Math.PI * 2;
      if (!detach) return null;
      if (b.arc < RAIL_END) return 'foul'; // 弱すぎてレールの中を落ちる
      b.arc = 0; b.lane = false; b.vx = -sn * v * 0.5; b.vy = cs * v * 0.5; // レールの終わりで勢いが落ちる
      b.x -= cs * 1; b.y -= sn * 1;
      return null;
    },
    hitCircle: function (b, cx, cy, cr, e, spin) {
      var dx = b.x - cx, dy = b.y - cy, d = Math.hypot(dx, dy), lim = BR + cr;
      if (d >= lim || d < 0.0001) return false;
      var nx = dx / d, ny = dy / d; b.x = cx + nx * lim; b.y = cy + ny * lim;
      var vn = b.vx * nx + b.vy * ny;
      if (vn < 0) { b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny; var j = (Math.random() - 0.5) * 40; b.vx += -ny * j; b.vy += nx * j; }
      if (spin) { b.vx += -ny * spin * 0.5; b.vy += nx * spin * 0.5; }
      return true;
    },
    // 入賞などの判定（1回の更新で1度）
    judge: function (b, E, py) {
      var s = this;
      if (b.lane) { if (b.y < CY && (Math.hypot(b.x - CX, b.y - CY) < RI - BR - 2 || Math.atan2(b.y - CY, b.x - CX) + Math.PI * 2 > RAIL_END + 0.03)) b.lane = false; else if (b.y > HY - 8 && b.vy > 0) return 'foul'; return null; }
      if (py < HESO.y && b.y >= HESO.y && Math.abs(b.x - HESO.x) < 7.5) return 'heso';
      POCKETS.forEach(function (p) { if (py < p.y && b.y >= p.y && Math.abs(b.x - p.x) < 7.5) b.hit = 'pocket'; }); if (b.hit) return b.hit;
      var tw = s.tulipT > 0 ? 17 : 4; if (py < TULIP.y && b.y >= TULIP.y && Math.abs(b.x - TULIP.x) < tw) return 'tulip';
      if (s.jp && s.jp.open && py < ATK.y && b.y >= ATK.y && b.x > ATK.x0 && b.x < ATK.x1) return 'atk';
      if (Math.hypot(b.x - WARP.x, b.y - WARP.y) < 5) return 'warp';
      if (!b.gate && Math.hypot(b.x - GATE.x, b.y - GATE.y) < 10) { b.gate = true; s.gatePass(E); }
      if (b.y > FLOOR) return b.x < LANE ? 'foul' : 'out';
      return null;
    },
    win: function (E, n, x, y, big) {
      var s = this; s.balls += n; s.paid += n; E.addScore(n, true); if (s.jp) s.jpPaid += n;
      E.text(x, y - 14, '+' + n, big ? '#ffd166' : '#fff', big ? 22 : 15);
      for (var i = 0; i < Math.min(12, n); i++) s.pours.push({ x: x + E.rnd(-6, 6), y: y, vx: E.rnd(-60, 60), vy: E.rnd(-260, -120), t: 0 });
    },
    gatePass: function (E) {
      var s = this; if (s.futsu || s.tulipT > 0) return;
      var sup = s.right() && !s.jp, ok = Math.random() < (sup ? 0.9 : 1 / 10);
      s.futsu = { t: 0, dur: sup ? 0.6 : 1.2, ok: ok };
    },

    // ---- 液晶（数字） ----
    startSpin: function (E) {
      var s = this, p = s.mode === 'st' ? P_ST : P_NORMAL, hit = Math.random() < p, res, reach = false;
      if (hit) { var d = E.pick([1, 2, 3, 4, 5, 6, 7, 8, 9]); res = [d, d, d]; reach = true; }
      else {
        var a = E.irnd(1, 9), c; reach = Math.random() < 0.16;
        do { c = E.irnd(1, 9); } while (c === a && reach);
        res = reach ? [a, c, a] : [a, E.irnd(1, 9), E.irnd(1, 9)];
        if (!reach && res[0] === res[2]) res[2] = res[2] % 9 + 1;
      }
      var fast = s.mode !== 'normal';
      s.spin = { t: 0, res: res, reach: reach, stop: [fast ? 0.35 : 0.7, fast ? 0.55 : 1.0, reach ? (fast ? 2.4 : 3.4) : (fast ? 0.75 : 1.3)], hit: hit };
      if (s.mode !== 'normal') { s.modeN--; }
    },
    jackpot: function (E, d) {
      var s = this, st = d % 2 === 1;
      s.chain++;
      s.jp = { round: 0, rounds: st ? ROUNDS_ST : ROUNDS_N, cnt: 0, t: 0, open: false, wait: 2.2, st: st, d: d };
      s.mode = 'normal'; s.modeN = 0; s.jpPaid = s.chain > 1 ? s.jpPaid : 0;
      E.text(E.W / 2, 240, s.chain > 1 ? T({ ja: s.chain + '連チャン！', en: s.chain + ' IN A ROW!' }) : T({ ja: '大当たり！！', en: 'JACKPOT!!' }), '#ffd166', 46);
      E.text(E.W / 2, 290, st ? T({ ja: '確変図柄「' + d + '」→ ST突入！', en: 'Odd "' + d + '" → ST next!' }) : T({ ja: '図柄「' + d + '」→ 時短つき', en: '"' + d + '" → time-saver next' }), st ? '#ff8ad8' : '#74c0fc', 18);
      E.flash('#fff3b0', 0.5); E.shake(14); E.confetti(120); E.fanfare(true); E.firework(E.rnd(80, 340), E.rnd(200, 400)); E.firework(E.rnd(80, 340), E.rnd(200, 400));
    },
    endJackpot: function (E) {
      var s = this, jp = s.jp; s.jp = null;
      if (jp.st) { s.mode = 'st'; s.modeN = ST_N; E.text(E.W / 2, 260, T({ ja: 'ST突入！ 当たりやすい ' + ST_N + '回', en: 'ST MODE! ' + ST_N + ' hot spins' }), '#ff8ad8', 28); }
      else { s.mode = 'jitan'; s.modeN = JITAN_N; E.text(E.W / 2, 260, T({ ja: '時短 ' + JITAN_N + '回', en: 'TIME-SAVER ' + JITAN_N }), '#74c0fc', 28); }
      E.text(E.W / 2, 300, T({ ja: '合計 +' + s.jpPaid + '玉', en: 'Total +' + s.jpPaid }), '#ffd166', 24);
      E.sfx(784, 0.15, 'square', 0.05); E.sfx(1046, 0.25, 'square', 0.05, 0, 0.12);
    },

    update: function (dt, E) {
      var s = this, i; s.st += dt; s.millA += dt * 5;
      if (s.tulipT > 0) s.tulipT -= dt; if (s.foulT > 0) s.foulT -= dt;
      // ハンドル
      if (E.down && E.py > HY - 4) s.setPower(E.px);
      var firing = (E.down && E.py > E.HUD_H) || E.keys[' '] || E.keys['ArrowUp'];
      if (firing) { s.fireT -= dt; if (s.fireT <= 0) { s.fireT = 0.2; s.fire(E); } } else s.fireT = Math.min(s.fireT, 0.05);
      // 普図（ゲート）→ 電チュー
      if (s.futsu) { s.futsu.t += dt; if (s.futsu.t >= s.futsu.dur) { if (s.futsu.ok) { s.tulipT = s.right() && !s.jp ? 2.6 : 0.35; E.sfx(1318, 0.08, 'square', 0.04); } s.futsu = null; } }
      // 玉
      var sub = 4, h = dt / sub;
      for (i = s.bs.length - 1; i >= 0; i--) {
        var b = s.bs[i], py = b.y, res = null;
        if (b.lane && b.y <= CY) res = s.arcStep(b, dt);
        if (!res && b.arc) continue;
        for (var k = 0; k < sub && !res; k++) { var py2 = b.y; s.step(b, h, E); res = s.judge(b, E, py2); }
        if (!res) { var sp = Math.abs(b.vx) + Math.abs(b.vy); if (sp < 30) { b.still += dt; if (b.still > 0.5) { b.vx = E.rnd(-90, 90); b.vy = -40; b.still = 0; } } else b.still = 0; continue; }
        s.bs.splice(i, 1);
        if (res === 'foul') { s.balls++; if (s.foulT <= 0) { s.foulT = 1.5; E.text(70, HY - 60, T({ ja: '弱すぎ', en: 'Too weak' }), '#adb5bd', 14); } }
        else if (res === 'out') { s.falls.push({ x: b.x, y: b.y, t: 0 }); }
        else if (res === 'heso') { s.win(E, PAY.heso, HESO.x, HESO.y, false); if (s.hold < 4) { s.hold++; E.sfx(1568, 0.08, 'square', 0.04, 1.1); } E.ring(HESO.x, HESO.y, '#7ef0c6', 26); }
        else if (res === 'pocket') { s.win(E, PAY.pocket, b.x, b.y, false); E.sfx(1175, 0.06, 'square', 0.03); }
        else if (res === 'tulip') { s.win(E, PAY.tulip, TULIP.x, TULIP.y, false); if (s.hold < 4) s.hold++; E.sfx(1397, 0.06, 'square', 0.04); }
        else if (res === 'atk') { s.jp.cnt++; s.win(E, PAY.atk, b.x, ATK.y, true); E.sfx(E.rnd(1700, 2300), 0.05, 'triangle', 0.04); E.burst(b.x, ATK.y, '#ffd166', 6, 160, 3); }
        else if (res === 'warp') { s.stage.push({ t: 0, dur: E.rnd(0.9, 1.6), ph: Math.random() * 6 }); E.sfx(990, 0.1, 'sine', 0.04, 1.6); }
      }
      // ステージ（液晶の下）を転がってから落ちる
      for (i = s.stage.length - 1; i >= 0; i--) {
        var sg = s.stage[i]; sg.t += dt;
        if (sg.t >= sg.dur) { s.stage.splice(i, 1); var dx = Math.random() < 0.3 ? E.rnd(-2, 2) : E.pick([-1, 1]) * E.rnd(12, 40); s.bs.push({ x: HESO.x + dx, y: DISP.y1 + 22, vx: 0, vy: 40, still: 0 }); }
      }
      // 大当たり：アタッカーのラウンド
      if (s.jp) {
        var jp = s.jp;
        if (!jp.open) { jp.wait -= dt; if (jp.wait <= 0) { jp.open = true; jp.round++; jp.cnt = 0; jp.t = 0; E.text(E.W / 2, 340, T({ ja: 'ROUND ' + jp.round, en: 'ROUND ' + jp.round }), '#ffd166', 30); E.sfx(880, 0.1, 'square', 0.05); } }
        else { jp.t += dt; if (jp.cnt >= R_MAX || jp.t >= R_TIME) { jp.open = false; jp.wait = 1.0; if (jp.round >= jp.rounds) s.endJackpot(E); } }
      }
      // 液晶：保留を消化
      if (!s.spin && s.hold > 0 && !s.jp) { s.hold--; s.startSpin(E); }
      if (s.spin) {
        var sp2 = s.spin; sp2.t += dt;
        for (i = 0; i < 3; i++) {
          if (sp2.t < sp2.stop[i]) s.reel[i] = Math.floor(sp2.t * 16 + i * 3) % 9 + 1;
          else if (s.reel[i] !== sp2.res[i]) { s.reel[i] = sp2.res[i]; E.sfx(500 + i * 160, 0.06, 'square', 0.04); if (i === 1 && sp2.reach) { E.text(E.W / 2, DISP.y0 + 20, T({ ja: 'リーチ！', en: 'REACH!' }), '#ff8ad8', 26); E.sfx(1318, 0.3, 'square', 0.04, 1.2); } }
        }
        // 並びの順：左→右→中（中が最後）
        if (sp2.t >= sp2.stop[2] + 0.4) {
          s.spin = null;
          if (sp2.hit) s.jackpot(E, sp2.res[0]);
          else if (s.mode !== 'normal' && s.modeN <= 0) { E.text(E.W / 2, 260, s.mode === 'st' ? T({ ja: 'ST終了', en: 'ST over' }) : T({ ja: '時短終了 → 左打ちに戻そう', en: 'Time-saver over → aim left' }), '#adb5bd', 22); s.mode = 'normal'; s.chain = 0; }
        }
      }
      if (!s.jp && s.mode === 'normal' && !s.spin) s.chain = s.chain && s.hold ? s.chain : 0;
      // 演出：払い出しの玉、アウトの玉
      for (i = s.pours.length - 1; i >= 0; i--) { var po = s.pours[i]; po.t += dt; po.vy += 900 * dt; po.x += po.vx * dt; po.y += po.vy * dt; if (po.t > 0.9) s.pours.splice(i, 1); }
      for (i = s.falls.length - 1; i >= 0; i--) { s.falls[i].t += dt; s.falls[i].y += 120 * dt; if (s.falls[i].t > 0.3) s.falls.splice(i, 1); }
      s.shown += (s.balls - s.shown) * Math.min(1, dt * 8); if (Math.abs(s.balls - s.shown) < 0.5) s.shown = s.balls;
      // 玉がなくなって、何も動いていなければおしまい
      var busy = s.bs.length || s.stage.length || s.spin || s.hold || s.jp || s.futsu;
      if (s.balls <= 0 && !busy) { s.quietT += dt; if (s.quietT > 2.5) { E.text(E.W / 2, 360, T({ ja: '玉がなくなった', en: 'Out of balls' }), '#fff', 30); E.gameOver({ quiet: true }); } } else s.quietT = 0;
    },

    // ---- 描画 ----
    drawHud: function (c, E) {
      var s = this, sh = Math.round(s.shown === undefined ? s.balls : s.shown);
      s.drawBall(c, 28, 34, 2.4);
      E.outlined(c, String(sh), 52, 36, 34, s.balls > s.shown + 0.5 ? '#ffe066' : '#fff', 'left');
      E.outlined(c, T({ ja: '持ち玉', en: 'BALLS' }), 52, 66, 12, 'rgba(255,255,255,.7)', 'left');
      E.outlined(c, T({ ja: '払い出し ', en: 'WON ' }) + (s.paid || 0), E.W - 14, 30, 16, '#7ef0c6', 'right');
      var m = s.jp ? T({ ja: '大当たり R' + s.jp.round + '/' + s.jp.rounds, en: 'JACKPOT R' + s.jp.round + '/' + s.jp.rounds })
        : s.mode === 'st' ? T({ ja: 'ST 残り' + s.modeN, en: 'ST ' + s.modeN + ' left' })
        : s.mode === 'jitan' ? T({ ja: '時短 残り' + s.modeN, en: 'SAVER ' + s.modeN + ' left' }) : T({ ja: '通常', en: 'NORMAL' });
      E.outlined(c, m, 240, 30, 15, s.jp ? '#ffd166' : s.mode === 'st' ? '#ff8ad8' : s.mode === 'jitan' ? '#74c0fc' : 'rgba(255,255,255,.7)');
      if (s.chain > 1) E.outlined(c, T({ ja: s.chain + '連チャン中', en: s.chain + ' in a row' }), 240, 54, 13, '#ffd166');
      E.outlined(c, T({ ja: '保留', en: 'SPINS' }), E.W - 104, 64, 12, 'rgba(255,255,255,.7)', 'right');
      for (var i = 0; i < 4; i++) { c.fillStyle = i < (s.hold || 0) ? '#7ef0c6' : 'rgba(255,255,255,.18)'; c.beginPath(); c.arc(E.W - 90 + i * 22, 64, 7, 0, 6.283); c.fill(); }
    },
    drawBall: function (c, x, y, sc) {
      var r = BR * (sc || 1);
      c.fillStyle = '#ced4da'; c.beginPath(); c.arc(x, y, r, 0, 6.283); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(x - r * 0.35, y - r * 0.35, r * 0.35, 0, 6.283); c.fill();
    },
    draw: function (c, E) {
      var s = this, W = E.W, H = E.H, i;
      c.fillStyle = '#140c26'; c.fillRect(0, 0, W, H);
      if (!s.bs) return;
      var right = s.right();
      // 盤面
      c.save(); c.beginPath(); c.arc(CX, CY, RO, Math.PI, 0); c.lineTo(RX, HY); c.lineTo(LX, HY); c.closePath();
      var bg = c.createLinearGradient(0, 100, 0, HY); bg.addColorStop(0, '#1f3b73'); bg.addColorStop(1, '#2b1d5c'); c.fillStyle = bg; c.fill();
      c.lineWidth = 5; c.strokeStyle = s.jp ? E.hsl((E.t * 200) % 360, 90, 65) : '#c9b6ff'; c.stroke(); c.restore();
      // 発射レーン
      c.strokeStyle = '#c9b6ff'; c.lineWidth = 3; c.beginPath(); c.moveTo(LANE, HY); c.lineTo(LANE, CY); c.arc(CX, CY, RI, Math.PI, RAIL_END); c.stroke();
      // 右ルートの仕切りと「右打ち」表示
      c.strokeStyle = '#c9b6ff'; c.lineWidth = 3; c.beginPath(); c.moveTo(DISP.x1, DISP.y1); c.lineTo(298, 432); c.stroke();
      if (right) { var bl = Math.sin(E.t * 8) > 0; E.outlined(c, T({ ja: '右打ち ▶▶', en: 'SHOOT RIGHT ▶▶' }), 326, 150, 16, bl ? '#ffd166' : '#ff8ad8'); }
      // 釘
      c.fillStyle = '#e9d8a6'; for (i = 0; i < NAILS.length; i++) { c.beginPath(); c.arc(NAILS[i].x, NAILS[i].y, NAIL_R, 0, 6.283); c.fill(); }
      POSTS.forEach(function (p) { c.fillStyle = '#ffd166'; c.beginPath(); c.arc(p.x, p.y, 3, 0, 6.283); c.fill(); });
      // 風車
      MILLS.forEach(function (m) { c.save(); c.translate(m.x, m.y); c.rotate(s.millA * m.dir); c.fillStyle = '#ff8ad8'; for (var q = 0; q < 4; q++) { c.rotate(Math.PI / 2); c.beginPath(); c.moveTo(0, 0); c.lineTo(12, -4); c.lineTo(12, 4); c.closePath(); c.fill(); } c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, 3, 0, 6.283); c.fill(); c.restore(); });
      // ワープ
      c.strokeStyle = E.hsl((E.t * 120) % 360, 80, 70); c.lineWidth = 2; c.beginPath(); c.arc(WARP.x, WARP.y, 7, 0, 6.283); c.stroke();
      // 液晶
      c.fillStyle = '#05030d'; c.beginPath(); c.moveTo(DISP.x0, DISP.y0 + 8); c.lineTo(CX, DISP.y0 - 4); c.lineTo(DISP.x1, DISP.y0 + 8); c.lineTo(DISP.x1, DISP.y1); c.lineTo(DISP.x0, DISP.y1); c.closePath(); c.fill();
      c.strokeStyle = s.spin && s.spin.reach && s.spin.t > s.spin.stop[1] ? E.hsl((E.t * 400) % 360, 90, 65) : '#c9b6ff'; c.lineWidth = 3; c.stroke();
      var reachNow = s.spin && s.spin.reach && s.spin.t > s.spin.stop[1] && s.spin.t < s.spin.stop[2];
      if (reachNow) { c.fillStyle = 'rgba(255,138,216,' + (0.15 + 0.1 * Math.sin(E.t * 20)) + ')'; c.fillRect(DISP.x0 + 2, DISP.y0 + 8, DISP.x1 - DISP.x0 - 4, DISP.y1 - DISP.y0 - 10); }
      // 並び：左・中・右。中が最後に止まる
      var order = [0, 2, 1];
      for (i = 0; i < 3; i++) {
        var ri = order[i], num = s.reel[ri], moving = s.spin && s.spin.t < s.spin.stop[ri], xx = DISP.x0 + 24 + i * 44, yy = DISP.y0 + 62;
        var odd = num % 2 === 1, col = s.jp ? E.hsl((E.t * 300 + i * 60) % 360, 90, 65) : odd ? '#ff6b6b' : '#74c0fc';
        c.font = '900 ' + (moving ? 40 : 46) + 'px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.lineWidth = 5; c.strokeStyle = '#000'; c.strokeText(String(num), xx, yy + (moving ? Math.sin(E.t * 40 + i) * 3 : 0)); c.fillStyle = moving ? 'rgba(255,255,255,.75)' : col; c.fillText(String(num), xx, yy + (moving ? Math.sin(E.t * 40 + i) * 3 : 0));
      }
      if (s.jp) E.outlined(c, s.jp.open ? 'ROUND ' + s.jp.round : T({ ja: '大当たり', en: 'JACKPOT' }), CX, DISP.y1 - 18, 14, '#ffd166');
      else if (s.mode !== 'normal') E.outlined(c, s.mode === 'st' ? 'ST ' + s.modeN : T({ ja: '時短 ', en: 'SAVER ' }) + s.modeN, CX, DISP.y1 - 18, 13, s.mode === 'st' ? '#ff8ad8' : '#74c0fc');
      // ステージ（液晶の下）
      c.strokeStyle = '#c9b6ff'; c.lineWidth = 3; c.beginPath(); c.moveTo(DISP.x0 + 4, DISP.y1 + 10); c.quadraticCurveTo(CX, DISP.y1 + 26, DISP.x1 - 4, DISP.y1 + 10); c.stroke();
      s.stage.forEach(function (sg) { var k = sg.t / sg.dur, x = CX + Math.sin(sg.t * 6 + sg.ph) * 56 * (1 - k); s.drawBall(c, x, DISP.y1 + 12 + 8 * (1 - Math.pow((x - CX) / 66, 2)), 1); });
      // ヘソ
      c.fillStyle = '#7ef0c6'; c.fillRect(HESO.x - 9, HESO.y, 18, 8); E.outlined(c, T({ ja: 'ヘソ', en: 'START' }), HESO.x, HESO.y + 18, 10, '#7ef0c6');
      // 一般入賞口
      POCKETS.forEach(function (p) { c.fillStyle = '#ffa8a8'; c.fillRect(p.x - 8, p.y, 16, 7); E.outlined(c, '+' + PAY.pocket, p.x, p.y + 16, 10, '#ffa8a8'); });
      // ゲート
      c.strokeStyle = s.futsu ? '#ffd166' : '#a5d8ff'; c.lineWidth = 2; c.strokeRect(GATE.x - 7, GATE.y - 9, 14, 18); E.outlined(c, 'GATE', GATE.x, GATE.y + 18, 8, '#a5d8ff');
      // 電チュー
      var op = s.tulipT > 0, wx = op ? 21 : 7, wy = op ? -10 : -4;
      c.strokeStyle = op ? '#ffd166' : '#ffa94d'; c.lineWidth = 4; c.beginPath(); c.moveTo(TULIP.x - 6, TULIP.y + 2); c.lineTo(TULIP.x - wx, TULIP.y + wy); c.moveTo(TULIP.x + 6, TULIP.y + 2); c.lineTo(TULIP.x + wx, TULIP.y + wy); c.stroke();
      c.fillStyle = op ? '#ffd166' : '#ffa94d'; c.fillRect(TULIP.x - 6, TULIP.y, 12, 7); E.outlined(c, T({ ja: '電チュー', en: 'TULIP' }), TULIP.x, TULIP.y + 17, 9, '#ffa94d');
      // アタッカー
      var ao = s.jp && s.jp.open;
      c.fillStyle = ao ? 'rgba(255,209,102,' + (0.5 + 0.4 * Math.sin(E.t * 14)) + ')' : '#6c5ce7'; c.fillRect(ATK.x0, ATK.y - (ao ? 0 : 2), ATK.x1 - ATK.x0, ao ? 14 : 6);
      E.outlined(c, ao ? (s.jp.cnt + '/' + R_MAX) : T({ ja: 'アタッカー', en: 'ATTACKER' }), (ATK.x0 + ATK.x1) / 2, ATK.y + 20, ao ? 13 : 9, ao ? '#ffd166' : '#b197fc');
      // アウト口
      c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(LANE, FLOOR + 4, RX - LANE, HY - FLOOR - 4); E.outlined(c, 'OUT', CX, FLOOR + 10, 9, 'rgba(255,255,255,.4)');
      // 玉
      for (i = 0; i < s.bs.length; i++) s.drawBall(c, s.bs[i].x, s.bs[i].y, 1);
      s.falls.forEach(function (f) { c.globalAlpha = Math.max(0, 1 - f.t / 0.3); s.drawBall(c, f.x, f.y, 1); }); c.globalAlpha = 1;
      s.pours.forEach(function (po) { c.globalAlpha = Math.max(0, 1 - po.t / 0.9); s.drawBall(c, po.x, po.y, 1.1); }); c.globalAlpha = 1;
      // ハンドル（強さ）
      c.fillStyle = '#0b0716'; c.fillRect(0, HY, W, H - HY);
      var hx0 = 40, hx1 = 380, hy = HY + 32;
      var hg = c.createLinearGradient(hx0, 0, hx1, 0); hg.addColorStop(0, '#74c0fc'); hg.addColorStop(0.55, '#7ef0c6'); hg.addColorStop(1, '#ff8ad8');
      c.fillStyle = hg; c.globalAlpha = 0.35; c.fillRect(hx0, hy - 6, hx1 - hx0, 12); c.globalAlpha = 1;
      c.fillStyle = hg; c.fillRect(hx0, hy - 6, (hx1 - hx0) * s.power, 12);
      var kx = hx0 + (hx1 - hx0) * s.power; c.fillStyle = '#fff'; c.beginPath(); c.arc(kx, hy, 13, 0, 6.283); c.fill(); c.fillStyle = '#6c5ce7'; c.beginPath(); c.arc(kx, hy, 6, 0, 6.283); c.fill();
      E.outlined(c, T({ ja: '弱（左）', en: 'WEAK (left)' }), hx0, HY + 10, 10, '#74c0fc', 'left');
      E.outlined(c, T({ ja: 'ハンドル：押した位置で強さ', en: 'HANDLE: touch to set power' }), W / 2, HY + 10, 10, 'rgba(255,255,255,.55)');
      E.outlined(c, T({ ja: '強（右）', en: 'STRONG (right)' }), hx1, HY + 10, 10, '#ff8ad8', 'right');
      if (E.state === 'play' && s.st < 6 && s.paid === 0) { E.outlined(c, T({ ja: '押している間 発射！', en: 'Hold to fire!' }), W / 2, 330, 18, '#fff'); E.outlined(c, T({ ja: 'まずは左打ちでヘソを狙おう', en: 'Aim left for START first' }), W / 2, 352, 13, '#7ef0c6'); }
    }
  });
})();
