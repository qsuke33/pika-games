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
  var BALL_IMG = null, STATIC = null; // 描画用のキャッシュ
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
      if (s.tulipT > 0) s.tulipT -= dt; if (s.hesoFx > 0) s.hesoFx -= dt * 3; if (s.foulT > 0) s.foulT -= dt;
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
        else if (res === 'heso') { s.hesoFx = 1; s.win(E, PAY.heso, HESO.x, HESO.y, false); if (s.hold < 4) { s.hold++; E.sfx(1568, 0.08, 'square', 0.04, 1.1); } E.ring(HESO.x, HESO.y, '#7ef0c6', 26); }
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
    // ---- 描画 ----
    // 玉：銀色の玉（小さな画像を1回だけ作って使い回す）
    ballImg: function () {
      if (BALL_IMG) return BALL_IMG;
      var cv = document.createElement('canvas'), k = 4, r = BR * 1.6; cv.width = cv.height = Math.ceil(r * 2 * k); var g = cv.getContext('2d'); g.scale(k, k);
      var gr = g.createRadialGradient(r - BR * 0.4, r - BR * 0.45, 0.3, r, r, BR);
      gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.35, '#e9ecef'); gr.addColorStop(0.75, '#9aa3ad'); gr.addColorStop(1, '#4a5058');
      g.fillStyle = gr; g.beginPath(); g.arc(r, r, BR, 0, 6.283); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 0.6; g.beginPath(); g.arc(r, r, BR * 0.7, 2.2, 3.4); g.stroke();
      BALL_IMG = { cv: cv, r: r }; return BALL_IMG;
    },
    drawBall: function (c, x, y, sc) {
      var b = this.ballImg(), r = b.r * (sc || 1);
      c.drawImage(b.cv, x - r, y - r, r * 2, r * 2);
    },
    // 動かない部分（筐体・盤面の絵・レール・釘）は1回だけ描いておく
    staticLayer: function (E) {
      if (STATIC) return STATIC;
      var W = E.W, H = E.H, cv = document.createElement('canvas'); cv.width = W * 2; cv.height = H * 2; var c = cv.getContext('2d'); c.scale(2, 2);
      var seed = 7; function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
      // 筐体（赤い金属っぽいわく）
      var cg = c.createLinearGradient(0, 0, W, H); cg.addColorStop(0, '#5c0f1f'); cg.addColorStop(0.5, '#2a0710'); cg.addColorStop(1, '#4a0c18'); c.fillStyle = cg; c.fillRect(0, 0, W, H);
      c.strokeStyle = 'rgba(255,255,255,.04)'; c.lineWidth = 6; for (var i = -H; i < W; i += 22) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + H, H); c.stroke(); }
      // 盤面の形
      function boardPath() { c.beginPath(); c.arc(CX, CY, RO, Math.PI, 0); c.lineTo(RX, HY); c.lineTo(LX, HY); c.closePath(); }
      c.save(); boardPath(); c.clip();
      var bg = c.createRadialGradient(CX, 240, 20, CX, 330, 380); bg.addColorStop(0, '#8a5cff'); bg.addColorStop(0.35, '#4b33c9'); bg.addColorStop(0.7, '#262a8c'); bg.addColorStop(1, '#101544'); c.fillStyle = bg; c.fillRect(0, 0, W, H);
      // 放射状の光（セル板の印刷）
      c.save(); c.translate(CX, 228); for (i = 0; i < 28; i++) { c.rotate(Math.PI * 2 / 28); c.fillStyle = i % 2 ? 'rgba(255,255,255,.055)' : 'rgba(255,170,230,.04)'; c.beginPath(); c.moveTo(0, 0); c.lineTo(-30, -520); c.lineTo(30, -520); c.closePath(); c.fill(); } c.restore();
      // ぼかし玉と星の印刷
      for (i = 0; i < 26; i++) { var bx = rnd() * W, by = 110 + rnd() * (HY - 110), br = 8 + rnd() * 30; c.fillStyle = 'hsla(' + Math.floor(rnd() * 360) + ',90%,70%,' + (0.05 + rnd() * 0.07) + ')'; c.beginPath(); c.arc(bx, by, br, 0, 6.283); c.fill(); }
      for (i = 0; i < 40; i++) { var sx = rnd() * W, sy = 110 + rnd() * (HY - 120), ss = 1 + rnd() * 2.5; c.fillStyle = 'rgba(255,255,220,' + (0.25 + rnd() * 0.4) + ')'; c.beginPath(); c.moveTo(sx, sy - ss * 2); c.lineTo(sx + ss * 0.5, sy - ss * 0.5); c.lineTo(sx + ss * 2, sy); c.lineTo(sx + ss * 0.5, sy + ss * 0.5); c.lineTo(sx, sy + ss * 2); c.lineTo(sx - ss * 0.5, sy + ss * 0.5); c.lineTo(sx - ss * 2, sy); c.lineTo(sx - ss * 0.5, sy - ss * 0.5); c.closePath(); c.fill(); }
      // 下の方は少し暗く
      var dk = c.createLinearGradient(0, 420, 0, HY); dk.addColorStop(0, 'rgba(0,0,0,0)'); dk.addColorStop(1, 'rgba(0,0,0,.35)'); c.fillStyle = dk; c.fillRect(0, 420, W, HY - 420);
      // 発射レーン（暗い溝）
      c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.moveTo(LX, HY); c.lineTo(LX, CY); c.arc(CX, CY, RO, Math.PI, RAIL_END); c.arc(CX, CY, RI, RAIL_END, Math.PI, true); c.lineTo(LANE, HY); c.closePath(); c.fill();
      // アウト口
      var og = c.createLinearGradient(0, FLOOR, 0, HY); og.addColorStop(0, '#05030d'); og.addColorStop(1, '#000'); c.fillStyle = og; c.fillRect(LANE, FLOOR + 4, RX - LANE, HY - FLOOR - 4);
      c.fillStyle = 'rgba(255,255,255,.35)'; c.font = '900 9px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('OUT', CX, FLOOR + 10);
      c.restore();
      // 銀のレール（外わく・内レール・仕切り）
      function chrome(w) { c.lineCap = 'round'; c.strokeStyle = '#3d434a'; c.lineWidth = w + 3; c.stroke(); c.strokeStyle = '#adb5bd'; c.lineWidth = w; c.stroke(); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = Math.max(1, w * 0.3); c.stroke(); }
      boardPath(); chrome(6);
      c.beginPath(); c.moveTo(LANE, HY); c.lineTo(LANE, CY); c.arc(CX, CY, RI, Math.PI, RAIL_END); chrome(3.5);
      c.beginPath(); c.moveTo(DISP.x1, DISP.y1); c.lineTo(298, 432); chrome(3);
      c.beginPath(); c.moveTo(RX, 322); c.lineTo(386, 344); chrome(3);
      // 一般入賞口（プラスチックのカップ）
      POCKETS.forEach(function (p) { cup(p.x, p.y, '#ff6b6b', '#ffc9c9', '+' + PAY.pocket); });
      function cup(x, y, col, hi, label) {
        c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(x + 1.5, y + 7, 13, 5, 0, 0, 6.283); c.fill();
        var g2 = c.createLinearGradient(0, y - 2, 0, y + 10); g2.addColorStop(0, hi); g2.addColorStop(1, col); c.fillStyle = g2;
        c.beginPath(); c.moveTo(x - 13, y - 1); c.lineTo(x - 8, y + 9); c.lineTo(x + 8, y + 9); c.lineTo(x + 13, y - 1); c.lineTo(x + 7, y - 1); c.lineTo(x + 5, y + 3); c.lineTo(x - 5, y + 3); c.lineTo(x - 7, y - 1); c.closePath(); c.fill();
        c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1; c.stroke();
        c.fillStyle = '#fff'; c.font = '900 8px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(label, x, y + 6.5);
      }
      // 釘（真ちゅう色、影つき）
      NAILS.concat(POSTS).forEach(function (n) {
        c.fillStyle = 'rgba(0,0,0,.45)'; c.beginPath(); c.arc(n.x + 1.4, n.y + 1.8, NAIL_R, 0, 6.283); c.fill();
        var ng = c.createRadialGradient(n.x - 1, n.y - 1.1, 0.2, n.x, n.y, NAIL_R + 0.3); ng.addColorStop(0, '#fffbe6'); ng.addColorStop(0.45, '#e8c14a'); ng.addColorStop(1, '#7a5710');
        c.fillStyle = ng; c.beginPath(); c.arc(n.x, n.y, NAIL_R, 0, 6.283); c.fill();
      });
      // 下のパネル（ハンドルのところ）
      var pg = c.createLinearGradient(0, HY, 0, H); pg.addColorStop(0, '#d9dde2'); pg.addColorStop(0.15, '#8d959e'); pg.addColorStop(0.6, '#4b5259'); pg.addColorStop(1, '#2b3036'); c.fillStyle = pg; c.fillRect(0, HY, W, H - HY);
      c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(0, HY, W, 1.5);
      STATIC = cv; return cv;
    },
    // 金色のわく
    gold: function (c, x0, y0, x1, y1) { var g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, '#fff3b0'); g.addColorStop(0.3, '#e0a91c'); g.addColorStop(0.55, '#fff0a0'); g.addColorStop(0.8, '#b07a0a'); g.addColorStop(1, '#ffe08a'); return g; },
    draw: function (c, E) {
      var s = this, W = E.W, H = E.H, i;
      if (!s.bs) { c.fillStyle = '#2a0710'; c.fillRect(0, 0, W, H); return; }
      c.drawImage(s.staticLayer(E), 0, 0, W, H);
      var right = s.right(), reachNow = s.spin && s.spin.reach && s.spin.t > s.spin.stop[1] && s.spin.t < s.spin.stop[2];
      // 筐体のランプ（ふちにそって流れる。大当たり中は虹色、リーチ中はピンクで点滅）
      var NL = 30;
      for (i = 0; i < NL; i++) {
        var a = Math.PI + Math.PI * i / (NL - 1), lx = CX + Math.cos(a) * (RO + 7), ly = CY + Math.sin(a) * (RO + 7);
        lamp(lx, ly, i);
      }
      for (i = 0; i < 10; i++) { lamp(LX - 7, CY + 18 + i * 33, NL + i); lamp(RX + 7, CY + 18 + i * 33, NL + 10 + i); }
      function lamp(x, y, k) {
        var on, col;
        if (s.jp) { on = true; col = E.hsl((E.t * 360 + k * 24) % 360, 95, 62); }
        else if (reachNow) { on = Math.sin(E.t * 24) > 0; col = '#ff5fc8'; }
        else if (s.mode !== 'normal') { on = (Math.floor(E.t * 10) + k) % 3 !== 0; col = s.mode === 'st' ? '#ff8ad8' : '#74c0fc'; }
        else { on = (Math.floor(E.t * 6) + k) % 4 === 0; col = '#ffd166'; }
        if (on) { c.fillStyle = col; c.globalAlpha = 0.35; c.beginPath(); c.arc(x, y, 6, 0, 6.283); c.fill(); c.globalAlpha = 1; }
        c.fillStyle = on ? col : 'rgba(255,209,102,.18)'; c.beginPath(); c.arc(x, y, 3, 0, 6.283); c.fill();
        if (on) { c.fillStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.arc(x - 0.8, y - 0.8, 1.1, 0, 6.283); c.fill(); }
      }
      // 右打ちの案内
      if (right) { var bl = Math.sin(E.t * 8) > 0; E.outlined(c, T({ ja: '右打ち ▶▶', en: 'SHOOT RIGHT ▶▶' }), 326, 150, 16, bl ? '#ffd166' : '#ff8ad8'); }
      // 風車（すきとおったプラスチック）
      MILLS.forEach(function (m) {
        c.save(); c.translate(m.x, m.y); c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.arc(1.5, 2, 13, 0, 6.283); c.fill(); c.rotate(s.millA * m.dir);
        for (var q = 0; q < 6; q++) { c.rotate(Math.PI / 3); c.fillStyle = q % 2 ? 'rgba(255,120,200,.85)' : 'rgba(120,220,255,.85)'; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(8, -7, 13, -2); c.lineTo(3, 2); c.closePath(); c.fill(); c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 0.8; c.stroke(); }
        var hg = c.createRadialGradient(-1, -1, 0.5, 0, 0, 4); hg.addColorStop(0, '#fff'); hg.addColorStop(1, '#868e96'); c.fillStyle = hg; c.beginPath(); c.arc(0, 0, 4, 0, 6.283); c.fill(); c.restore();
      });
      // ワープの入口（光る筒）
      var wg = c.createRadialGradient(WARP.x, WARP.y, 1, WARP.x, WARP.y, 10); wg.addColorStop(0, '#fff'); wg.addColorStop(0.4, E.hsl((E.t * 120) % 360, 90, 65)); wg.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = wg; c.beginPath(); c.arc(WARP.x, WARP.y, 10, 0, 6.283); c.fill(); c.strokeStyle = '#adb5bd'; c.lineWidth = 2; c.beginPath(); c.arc(WARP.x, WARP.y, 7, 0, 6.283); c.stroke();
      // ---- 液晶と金色の役物 ----
      var X0 = DISP.x0, X1 = DISP.x1, Y0 = DISP.y0, Y1 = DISP.y1;
      function dispPath(m) { c.beginPath(); c.moveTo(X0 - m, Y0 + 8 - m * 0.3); c.lineTo(CX, Y0 - 4 - m); c.lineTo(X1 + m, Y0 + 8 - m * 0.3); c.lineTo(X1 + m, Y1 + m); c.lineTo(X0 - m, Y1 + m); c.closePath(); }
      c.fillStyle = 'rgba(0,0,0,.4)'; c.save(); c.translate(3, 4); dispPath(7); c.fill(); c.restore();
      dispPath(7); c.fillStyle = s.gold(c, X0, Y0, X1, Y1); c.fill(); c.strokeStyle = '#6b4a05'; c.lineWidth = 1.5; c.stroke();
      // 液晶の中：空の背景が流れる
      c.save(); dispPath(0); c.clip();
      var sky = c.createLinearGradient(0, Y0, 0, Y1);
      if (s.jp) { sky.addColorStop(0, E.hsl((E.t * 90) % 360, 80, 45)); sky.addColorStop(1, E.hsl((E.t * 90 + 120) % 360, 80, 30)); }
      else if (reachNow) { sky.addColorStop(0, '#8a0f4d'); sky.addColorStop(1, '#2b0a3d'); }
      else if (s.mode === 'st') { sky.addColorStop(0, '#c2255c'); sky.addColorStop(1, '#3b0a45'); }
      else { sky.addColorStop(0, '#4dabf7'); sky.addColorStop(1, '#1c2f8f'); }
      c.fillStyle = sky; c.fillRect(X0, Y0 - 10, X1 - X0, Y1 - Y0 + 10);
      for (i = 0; i < 4; i++) { var ccx = X0 + ((i * 47 + E.t * 14) % (X1 - X0 + 60)) - 30, ccy = Y0 + 20 + (i % 2) * 14; c.fillStyle = 'rgba(255,255,255,.22)'; c.beginPath(); c.arc(ccx, ccy, 9, 0, 6.283); c.arc(ccx + 10, ccy - 3, 11, 0, 6.283); c.arc(ccx + 21, ccy, 8, 0, 6.283); c.fill(); }
      if (reachNow) { c.save(); c.translate(CX, (Y0 + Y1) / 2); c.rotate(E.t * 2); for (i = 0; i < 12; i++) { c.rotate(Math.PI / 6); c.fillStyle = 'rgba(255,200,240,.18)'; c.beginPath(); c.moveTo(0, 0); c.lineTo(-10, -120); c.lineTo(10, -120); c.fill(); } c.restore(); }
      // 図柄カード：左・中・右。中が最後に止まる（まわっている間は縦に流れる）
      var order = [0, 2, 1];
      for (i = 0; i < 3; i++) {
        var ri = order[i], moving = s.spin && s.spin.t < s.spin.stop[ri], xx = X0 + 24 + i * 44, yy = Y0 + 58, cw = 38, ch = 52;
        c.save(); c.beginPath(); c.rect(xx - cw / 2, yy - ch / 2, cw, ch); c.clip();
        var cg2 = c.createLinearGradient(0, yy - ch / 2, 0, yy + ch / 2); cg2.addColorStop(0, '#fff'); cg2.addColorStop(1, '#dee2e6'); c.fillStyle = cg2; c.fillRect(xx - cw / 2, yy - ch / 2, cw, ch);
        if (moving) {
          var f = (E.t * 9 + i * 0.37) % 1, n0 = s.reel[ri];
          for (var q = -1; q <= 1; q++) digit((n0 + q + 9) % 9 + 1, xx, yy + (q + f - 0.5) * ch * 0.9, 0.85, true);
        } else digit(s.reel[ri], xx, yy, 1, false);
        c.restore();
        c.strokeStyle = s.jp ? E.hsl((E.t * 300 + i * 80) % 360, 95, 60) : '#6b4a05'; c.lineWidth = 2; c.strokeRect(xx - cw / 2, yy - ch / 2, cw, ch);
      }
      function digit(n, x, y, k, blur) {
        var odd = n % 2 === 1, col = s.jp ? E.hsl((E.t * 300 + x) % 360, 90, 50) : odd ? '#e03131' : '#1971c2';
        c.font = 'italic 900 ' + Math.round(40 * k) + 'px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.globalAlpha = blur ? 0.55 : 1; c.lineWidth = 4; c.strokeStyle = blur ? '#adb5bd' : '#212529'; c.strokeText(String(n), x, y + 2);
        var g3 = c.createLinearGradient(0, y - 18, 0, y + 18); g3.addColorStop(0, '#fff'); g3.addColorStop(0.45, col); g3.addColorStop(1, col); c.fillStyle = g3; c.fillText(String(n), x, y + 2); c.globalAlpha = 1;
      }
      // 液晶の下：保留ランプとモード
      for (i = 0; i < 4; i++) { c.fillStyle = i < s.hold ? '#7ef0c6' : 'rgba(255,255,255,.2)'; c.beginPath(); c.arc(X0 + 14 + i * 11, Y1 - 9, 3.5, 0, 6.283); c.fill(); }
      if (s.jp) E.outlined(c, s.jp.open ? 'ROUND ' + s.jp.round : T({ ja: '大当たり', en: 'JACKPOT' }), CX + 18, Y1 - 10, 12, '#ffd166');
      else if (s.mode !== 'normal') E.outlined(c, s.mode === 'st' ? 'ST ' + s.modeN : T({ ja: '時短 ', en: 'SAVER ' }) + s.modeN, CX + 18, Y1 - 10, 12, s.mode === 'st' ? '#ffc9e9' : '#a5d8ff');
      c.restore();
      // 役物の飾り：上の看板と宝石
      c.save(); c.translate(CX, Y0 - 8);
      c.fillStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.ellipse(2, 3, 38, 11, 0, 0, 6.283); c.fill();
      c.fillStyle = s.gold(c, -38, -11, 38, 11); c.beginPath(); c.ellipse(0, 0, 38, 11, 0, 0, 6.283); c.fill(); c.strokeStyle = '#6b4a05'; c.lineWidth = 1.2; c.stroke();
      c.fillStyle = '#c2255c'; c.beginPath(); c.ellipse(0, 0, 33, 8, 0, 0, 6.283); c.fill();
      c.font = 'italic 900 11px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff3b0'; c.fillText('PIKA PACHI', 0, 0.5);
      c.restore();
      [[X0 - 4, Y0 + 7], [X1 + 4, Y0 + 7], [X0 - 4, Y1 + 4], [X1 + 4, Y1 + 4]].forEach(function (p, k) {
        var jc = ['#ff4d6d', '#4dabf7', '#51cf66', '#cc5de8'][k], gl = s.jp || reachNow ? 0.6 + 0.4 * Math.sin(E.t * 12 + k) : 0.85;
        var jg = c.createRadialGradient(p[0] - 1.5, p[1] - 1.5, 0.5, p[0], p[1], 6); jg.addColorStop(0, '#fff'); jg.addColorStop(0.4, jc); jg.addColorStop(1, '#212529');
        c.globalAlpha = gl; c.fillStyle = jg; c.beginPath(); c.arc(p[0], p[1], 6, 0, 6.283); c.fill(); c.globalAlpha = 1;
      });
      // ステージ（液晶の下の透明な台）
      var stg = c.createLinearGradient(0, Y1 + 6, 0, Y1 + 26); stg.addColorStop(0, 'rgba(165,216,255,.55)'); stg.addColorStop(1, 'rgba(116,192,252,.15)');
      c.fillStyle = stg; c.beginPath(); c.moveTo(X0 + 2, Y1 + 8); c.quadraticCurveTo(CX, Y1 + 30, X1 - 2, Y1 + 8); c.lineTo(X1 - 2, Y1 + 14); c.quadraticCurveTo(CX, Y1 + 36, X0 + 2, Y1 + 14); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(X0 + 2, Y1 + 8); c.quadraticCurveTo(CX, Y1 + 30, X1 - 2, Y1 + 8); c.stroke();
      s.stage.forEach(function (sg) { var k = sg.t / sg.dur, x = CX + Math.sin(sg.t * 6 + sg.ph) * 56 * (1 - k); s.drawBall(c, x, Y1 + 12 + 8 * (1 - Math.pow((x - CX) / 66, 2)), 1); });
      // ---- ヘソ（スタート入賞口） ----
      var hf = s.hesoFx > 0;
      c.fillStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.ellipse(HESO.x + 2, HESO.y + 9, 17, 6, 0, 0, 6.283); c.fill();
      var hgr = c.createLinearGradient(0, HESO.y - 4, 0, HESO.y + 14); hgr.addColorStop(0, hf ? '#fff' : '#ffe066'); hgr.addColorStop(1, hf ? '#ffd43b' : '#f08c00');
      c.fillStyle = hgr; c.beginPath(); c.moveTo(HESO.x - 17, HESO.y - 2); c.lineTo(HESO.x - 12, HESO.y + 12); c.lineTo(HESO.x + 12, HESO.y + 12); c.lineTo(HESO.x + 17, HESO.y - 2); c.lineTo(HESO.x + 8, HESO.y - 2); c.lineTo(HESO.x + 7, HESO.y + 3); c.lineTo(HESO.x - 7, HESO.y + 3); c.lineTo(HESO.x - 8, HESO.y - 2); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 1; c.stroke();
      c.fillStyle = '#c92a2a'; c.font = '900 7px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('START', HESO.x, HESO.y + 8);
      if (hf) { c.fillStyle = 'rgba(255,240,150,' + s.hesoFx + ')'; c.beginPath(); c.arc(HESO.x, HESO.y + 4, 22, 0, 6.283); c.fill(); }
      // ---- ゲート（アーチ） ----
      c.strokeStyle = s.futsu ? '#ffd43b' : '#74c0fc'; c.lineWidth = 3; c.beginPath(); c.moveTo(GATE.x - 8, GATE.y + 9); c.lineTo(GATE.x - 8, GATE.y - 3); c.arc(GATE.x, GATE.y - 3, 8, Math.PI, 0); c.lineTo(GATE.x + 8, GATE.y + 9); c.stroke();
      c.fillStyle = s.futsu && Math.sin(E.t * 30) > 0 ? '#ffd43b' : 'rgba(116,192,252,.5)'; c.beginPath(); c.arc(GATE.x, GATE.y - 4, 3, 0, 6.283); c.fill();
      // ---- 電チュー（チューリップ） ----
      var op = s.tulipT > 0, wx = op ? 21 : 7, wy = op ? -10 : -4, pc = op ? '#ff8787' : '#e03131';
      c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(TULIP.x + 2, TULIP.y + 9, 12, 5, 0, 0, 6.283); c.fill();
      [-1, 1].forEach(function (sd) { c.fillStyle = pc; c.beginPath(); c.moveTo(TULIP.x + sd * 4, TULIP.y + 6); c.quadraticCurveTo(TULIP.x + sd * (wx + 4), TULIP.y + 4, TULIP.x + sd * wx, TULIP.y + wy); c.quadraticCurveTo(TULIP.x + sd * (wx - 6), TULIP.y + 2, TULIP.x + sd * 4, TULIP.y); c.closePath(); c.fill(); c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 1; c.stroke(); });
      var tg = c.createLinearGradient(0, TULIP.y - 2, 0, TULIP.y + 10); tg.addColorStop(0, '#ffc9c9'); tg.addColorStop(1, '#c92a2a'); c.fillStyle = tg; c.beginPath(); c.moveTo(TULIP.x - 7, TULIP.y); c.lineTo(TULIP.x - 5, TULIP.y + 10); c.lineTo(TULIP.x + 5, TULIP.y + 10); c.lineTo(TULIP.x + 7, TULIP.y); c.closePath(); c.fill();
      c.fillStyle = '#2b8a3e'; c.fillRect(TULIP.x - 1, TULIP.y + 10, 2, 6);
      if (op) E.outlined(c, T({ ja: 'OPEN', en: 'OPEN' }), TULIP.x, TULIP.y + 21, 9, '#ffd43b');
      // ---- アタッカー（金属の箱。大当たり中はふたが開いて光る） ----
      var ao = s.jp && s.jp.open, ax0 = ATK.x0 - 6, ax1 = ATK.x1 + 6, ay = ATK.y;
      c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(ax0 + 3, ay + 4, ax1 - ax0, 22);
      var abg = c.createLinearGradient(0, ay, 0, ay + 22); abg.addColorStop(0, '#e9ecef'); abg.addColorStop(0.5, '#868e96'); abg.addColorStop(1, '#495057'); c.fillStyle = abg; c.fillRect(ax0, ay, ax1 - ax0, 22);
      c.strokeStyle = '#212529'; c.lineWidth = 1; c.strokeRect(ax0, ay, ax1 - ax0, 22);
      if (ao) {
        var gl2 = 0.6 + 0.4 * Math.sin(E.t * 16); c.fillStyle = 'rgba(255,212,59,' + gl2 + ')'; c.fillRect(ATK.x0, ay + 2, ATK.x1 - ATK.x0, 9);
        c.fillStyle = '#212529'; c.fillRect(ATK.x0, ay - 9, ATK.x1 - ATK.x0, 3); // 開いたふた
        c.fillStyle = 'rgba(255,212,59,.25)'; c.beginPath(); c.moveTo(ATK.x0 - 10, ay); c.lineTo(ATK.x1 + 10, ay); c.lineTo(ATK.x1, ay - 30); c.lineTo(ATK.x0, ay - 30); c.closePath(); c.fill();
      } else { c.fillStyle = '#343a40'; c.fillRect(ATK.x0, ay - 1, ATK.x1 - ATK.x0, 5); c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(ATK.x0, ay - 1, ATK.x1 - ATK.x0, 1); }
      // LEDの数字（入った数）
      for (i = 0; i < R_MAX; i++) { c.fillStyle = ao && i < s.jp.cnt ? '#ffd43b' : ao ? 'rgba(255,212,59,.3)' : 'rgba(0,0,0,.35)'; c.beginPath(); c.arc(ax0 + 10 + i * ((ax1 - ax0 - 20) / (R_MAX - 1)), ay + 16, 2.5, 0, 6.283); c.fill(); }
      // ---- 玉 ----
      for (i = 0; i < s.bs.length; i++) s.drawBall(c, s.bs[i].x, s.bs[i].y, 1);
      s.falls.forEach(function (f) { c.globalAlpha = Math.max(0, 1 - f.t / 0.3); s.drawBall(c, f.x, f.y, 1); }); c.globalAlpha = 1;
      s.pours.forEach(function (po) { c.globalAlpha = Math.max(0, 1 - po.t / 0.9); s.drawBall(c, po.x, po.y, 1.1); }); c.globalAlpha = 1;
      // ---- ハンドル（下のパネル） ----
      var hx0 = 44, hx1 = 320, hy = HY + 40;
      E.outlined(c, T({ ja: '弱（左）', en: 'WEAK (left)' }), hx0 - 6, HY + 13, 10, '#a5d8ff', 'left');
      E.outlined(c, T({ ja: 'ハンドル', en: 'HANDLE' }), (hx0 + hx1) / 2, HY + 13, 10, 'rgba(255,255,255,.8)');
      E.outlined(c, T({ ja: '強（右）', en: 'STRONG (right)' }), hx1 + 6, HY + 13, 10, '#ffc9e9', 'right');
      c.fillStyle = '#212529'; c.beginPath(); c.roundRect ? c.roundRect(hx0 - 4, hy - 7, hx1 - hx0 + 8, 14, 7) : c.rect(hx0 - 4, hy - 7, hx1 - hx0 + 8, 14); c.fill();
      var hg2 = c.createLinearGradient(hx0, 0, hx1, 0); hg2.addColorStop(0, '#74c0fc'); hg2.addColorStop(0.55, '#7ef0c6'); hg2.addColorStop(1, '#ff6b9d');
      c.fillStyle = hg2; c.fillRect(hx0, hy - 4, (hx1 - hx0) * s.power, 8);
      for (i = 0; i <= 10; i++) { c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(hx0 + (hx1 - hx0) * i / 10 - 0.5, hy + 8, 1, 4); }
      var kx = hx0 + (hx1 - hx0) * s.power, kg = c.createRadialGradient(kx - 3, hy - 3, 1, kx, hy, 11); kg.addColorStop(0, '#fff'); kg.addColorStop(1, '#adb5bd');
      c.fillStyle = kg; c.beginPath(); c.arc(kx, hy, 10, 0, 6.283); c.fill(); c.strokeStyle = '#495057'; c.lineWidth = 1; c.stroke();
      // 右下の丸いハンドル（強さで回る）
      var dx0 = 372, dy0 = HY + 34, ang = -2.4 + s.power * 3.2, firing = E.down && E.state === 'play';
      c.fillStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.arc(dx0 + 2, dy0 + 3, 26, 0, 6.283); c.fill();
      var dg = c.createRadialGradient(dx0 - 8, dy0 - 8, 2, dx0, dy0, 26); dg.addColorStop(0, '#fff'); dg.addColorStop(0.5, '#ced4da'); dg.addColorStop(1, '#495057'); c.fillStyle = dg; c.beginPath(); c.arc(dx0, dy0, 26, 0, 6.283); c.fill();
      c.fillStyle = firing ? '#ff6b6b' : '#c92a2a'; c.beginPath(); c.arc(dx0, dy0, 15, 0, 6.283); c.fill();
      c.strokeStyle = '#fff'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(dx0 + Math.cos(ang) * 6, dy0 + Math.sin(ang) * 6); c.lineTo(dx0 + Math.cos(ang) * 22, dy0 + Math.sin(ang) * 22); c.stroke();
      for (i = 0; i < 12; i++) { var ga = i * Math.PI / 6 + ang; c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.arc(dx0 + Math.cos(ga) * 22, dy0 + Math.sin(ga) * 22, 2, 0, 6.283); c.fill(); }
      if (E.state === 'play' && s.st < 6 && s.paid === 0) { E.outlined(c, T({ ja: '押している間 発射！', en: 'Hold to fire!' }), W / 2, 330, 18, '#fff'); E.outlined(c, T({ ja: 'まずは左打ちでヘソを狙おう', en: 'Aim left for START first' }), W / 2, 352, 13, '#7ef0c6'); }
    }
  });
})();
