/* タワースタック：左右に動く「階」をタップで落として、ビルを積み上げる。はみ出した分は切れて落ちる。
   2ステージごとに建てるものが変わる：マンション → デパート → オフィスビル → ホテル → 電波塔。
   戦略の要素：
     ・出てくる向き（交互 → 同じ側から続けて）と速さ（遅い／普通／速い）が変わる。次の階は画面左上に予告
     ・動き方：ふつう／ふりこ（端でゆっくり・真ん中で速い）／フェイント（途中で一度だけ折り返す）
     ・やり直し：ギリギリで細く積めてしまったとき、ハートを1つ払って直前の1段をやり直せる（STAGE 2から）
     ・特別な階：ゴールド（ぴったりで大ボーナス）、ワイド（置くと幅が少し戻る）
     ・ぴったり（PERFECT）が続くほど得点の倍率が上がり、3連続で幅が少し広がる */
(function () {
  var T = function (o) { return E.T(o); };
  var FH = 30;            // 1階の高さ
  var BASE_Y = 590;       // 1階（土台）の上端（カメラ0のとき）
  var MAX_SPEED = 330;    // 速すぎないように上限
  var THEMES = [
    { name: { ja: 'マンション', en: 'Apartment' }, sky: ['#6cc4ff', '#dff4ff'], wall: '#f1e3c8', wall2: '#d9c6a3', win: '#7cb7e0', trim: '#b08d57' },
    { name: { ja: 'デパート', en: 'Department Store' }, sky: ['#7aa7ff', '#ffe3b3'], wall: '#f3eee6', wall2: '#d8cfc2', win: '#4f6d8f', trim: '#c0392b' },
    { name: { ja: 'オフィスビル', en: 'Office Tower' }, sky: ['#ff9a6b', '#ffd29a'], wall: '#3d6f9e', wall2: '#2c5378', win: '#9fd3ff', trim: '#cfe8ff' },
    { name: { ja: 'ホテル', en: 'Hotel' }, sky: ['#2b2d6e', '#b0588a'], wall: '#8c3b2e', wall2: '#6e2b21', win: '#ffd875', trim: '#e8c07a' },
    { name: { ja: '電波塔', en: 'Radio Tower' }, sky: ['#05061a', '#2a1250'], wall: '#e8590c', wall2: '#f1f3f5', win: '#ffffff', trim: '#ffd43b' }
  ];
  function themeIdx(k) { return Math.min(4, Math.floor(((k || 1) - 1) / 2)); }
  var SPEED_TXT = { 0.75: { ja: '遅い', en: 'SLOW' }, 1: { ja: '普通', en: 'NORMAL' }, 1.3: { ja: '速い', en: 'FAST' } };
  var MOVE_TXT = { ease: { ja: 'ふりこ', en: 'SWING' }, feint: { ja: 'フェイント', en: 'FEINT' } };

  E.run({
    id: 'stack', emoji: '🏗️', STAGES: 10,
    name: { ja: 'タワースタック', en: 'Tower Stack' },
    howto: { ja: '左右に動く階を、タップ（スペースキー）で落としてビルを積み上げよう。はみ出した分は切れて落ちます。<br>次に来る階の向きと速さは左上に予告。細く積めてしまったら、右上の「やり直す」でハートを1つ払って直前の1段をやり直せます。<br>マンション・デパート・オフィスビル・ホテル・電波塔を建てて、全10ステージ！', en: 'Tap (or Space) to drop each sliding floor and build your tower. Anything hanging over is sliced off.<br>The next floor\'s side and speed are shown at top left. Landed a thin floor? Tap UNDO (top right) to spend a heart and retry that floor.<br>Build an apartment, a department store, an office tower, a hotel and a radio tower — 10 stages in all!' },
    tapStart: true,
    newItems: function (E) {
      var k = E.stage, out = [], box = function (col) { return function (c, x, y) { c.fillStyle = col; c.fillRect(x - 13, y - 7, 26, 14); }; };
      if (k === 2) out.push({ text: T({ ja: 'やり直す：♥1つで直前の1段をやり直し', en: 'UNDO: spend a ♥ to retry the last floor' }), icon: function (c, x, y) { E.drawHeart(c, x, y + 3, 22, true); } }, { text: T({ ja: 'ワイド：置くと幅が少し戻る', en: 'Wide floor: regains some width' }), icon: box('#69db7c') });
      if (k === 3) out.push({ text: T({ ja: '同じ側から続けて来る！ 左上の予告を見よう', en: 'Floors may come from the same side — check NEXT' }), icon: function (c, x, y) { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x - 12, y); c.lineTo(x - 2, y - 7); c.lineTo(x - 2, y + 7); c.fill(); c.beginPath(); c.moveTo(x + 2, y); c.lineTo(x + 12, y - 7); c.lineTo(x + 12, y + 7); c.fill(); } }, { text: T({ ja: 'ゴールド：ぴったり置くと大ボーナス', en: 'Gold floor: a PERFECT drop pays big' }), icon: box('#ffd43b') });
      if (k === 4) out.push({ text: T({ ja: '速さが変わる：遅い・普通・速い', en: 'Speeds vary: slow, normal, fast' }), icon: box('#ff8787') });
      if (k === 5) out.push({ text: T({ ja: 'ふりこ：端でゆっくり、真ん中で速い', en: 'Swing: slow at the edges, fast in the middle' }), icon: box('#b197fc') });
      if (k === 7) out.push({ text: T({ ja: 'フェイント：途中で一度だけ折り返す', en: 'Feint: turns back once along the way' }), icon: box('#ffa94d') });
      return out;
    },
    init: function (E) { this.lives = 3; },
    baseW: function (k) { return k >= 7 ? 160 - (k - 7) * 8 : 196; },
    setupStage: function (E) {
      var k = E.stage, s = this, w0 = s.baseW(k);
      s.goal = [5, 6, 6, 7, 8, 9, 10, 11, 12, 14][k - 1]; // 序盤は少なめ、後半ほど高く
      s.tower = [{ x: E.W / 2 - w0 / 2, w: w0 }];
      s.chips = []; s.perfectRun = 0; s.perfects = 0; s.missHere = 0; s.cam = 0; s.done = 0; s.lightT = 0;
      s.speed = Math.min(MAX_SPEED, 150 + k * 13); s.side = 1; s.run = 0; s.undo = null; s.cur = null; s.spawnT = 0;
      s.next = s.makeSpec(E); s.spawn(E);
    },
    goalText: function (E) { return T(THEMES[themeIdx(E.stage)].name) + T({ ja: 'を' + this.goal + '階まで建てよう！', en: ': build ' + this.goal + ' floors!' }); },
    progress: function (E) { var n = this.tower.length - 1, left = Math.max(0, this.goal - n); return { v: n / this.goal, text: T({ ja: 'あと ' + left + '階', en: left + ' to go' }) }; },
    hudRight: function (c, E, x, y) { E.drawHearts(c, x, y, this.lives, 3); },
    top: function () { return this.tower[this.tower.length - 1]; },
    // 次に来る階の中身（向き・速さ・動き・特別）を決める
    makeSpec: function (E) {
      var s = this, k = E.stage, sp = { side: 0, speed: 1, move: 'normal', special: null };
      if (k <= 2) { s.side = -s.side; sp.side = s.side; }
      else { if (s.run <= 0) { s.side = Math.random() < 0.5 ? -1 : 1; s.run = E.irnd(1, k >= 6 ? 3 : 2); } s.run--; sp.side = s.side; }
      if (k >= 4) sp.speed = E.pick([0.75, 1, 1, 1.3]);
      var r = Math.random();
      if (k >= 7 && r < 0.22) sp.move = 'feint'; else if (k >= 5 && r < 0.5) sp.move = 'ease';
      if (k >= 3 && Math.random() < 0.14) sp.special = 'gold'; else if (k >= 2 && Math.random() < 0.12) sp.special = 'wide';
      return sp;
    },
    makeBlock: function (E, sp) {
      var top = this.top(), w = top.w;
      return { spec: sp, x: sp.side < 0 ? -w : E.W, w: w, dir: -sp.side, feinted: false, feintAt: E.rnd(0.35, 0.65) };
    },
    spawn: function (E) { var s = this; s.cur = s.makeBlock(E, s.next); s.next = s.makeSpec(E); },
    // やり直し：ハートを1つ払って、直前に積んだ1段を取り消し、同じブロックでもう一度
    canUndo: function (E) { return E.stage >= 2 && E.state === 'play' && !!this.undo && this.lives > 1 && !this.done; },
    doUndo: function (E) {
      var s = this, u = s.undo; if (!s.canUndo(E)) return;
      s.undo = null; s.tower.length = u.n; s.lives--; s.missHere++; s.perfectRun = u.perfectRun; s.perfects = u.perfects;
      E.addScore(u.score - E.score, true);
      if (s.cur) s.next = s.cur.spec; // 流れていたブロックは次に回す
      s.cur = s.makeBlock(E, u.spec); s.spawnT = 0;
      E.sfx(520, 0.25, 'triangle', 0.07, 0.6); E.flash('#a5d8ff', 0.2);
      E.text(E.W / 2, 320, T({ ja: 'やり直し！ ♥-1', en: 'UNDO! ♥-1' }), '#a5d8ff', 24);
    },
    undoBox: function (E) { return { x: E.W - 104, y: E.HUD_H + 8, w: 94, h: 56 }; },
    drop: function (E) {
      var s = this, b = s.cur; if (!b || E.state !== 'play') return;
      var top = s.top(), L = Math.max(b.x, top.x), R = Math.min(b.x + b.w, top.x + top.w), lv = s.tower.length, sp = b.spec;
      var yTop = BASE_Y - lv * FH, sy = yTop + s.cam;
      var snap = { n: s.tower.length, score: E.score, perfectRun: s.perfectRun, perfects: s.perfects, spec: sp };
      s.cur = null; s.undo = null;
      if (R - L <= 0) { // 完全に外した
        s.lives--; s.missHere++; s.perfectRun = 0;
        if (s.lives <= 0) { s.chips.push({ x: b.x, w: b.w, y: yTop, vy: 0, vx: 0, rot: 0, vr: 0, th: themeIdx(E.stage), dead: true }); return E.die({ x: Math.max(50, Math.min(E.W - 50, b.x + b.w / 2)), y: sy + FH / 2, color: THEMES[themeIdx(E.stage)].wall }); } // 最後のミスはやられ演出
        s.chips.push({ x: b.x, w: b.w, y: yTop, vy: 0, vx: b.dir * 60, rot: 0, vr: b.dir * 2, th: themeIdx(E.stage) });
        E.shake(10); E.boom(0.2); E.flash('#ff4d4d', 0.25); E.text(E.W / 2, 300, T({ ja: 'ミス！', en: 'MISS!' }), '#ff6b6b', 34);
        s.spawnT = 0.6; return;
      }
      var off = Math.abs(b.x - top.x), cx, base = s.baseW(E.stage), nf;
      if (off <= 5) { // ぴったり
        s.perfectRun++; s.perfects++;
        var nw = top.w, nx = top.x;
        if (s.perfectRun % 3 === 0 && nw < base) { var g = Math.min(14, base - nw); nw += g; nx -= g / 2; E.text(E.W / 2, sy - 70, T({ ja: '幅が広がった！', en: 'WIDER!' }), '#7ef0c6', 22); }
        nf = { x: nx, w: nw, gold: sp.special === 'gold', flash: 1 };
        cx = nx + nw / 2;
        var mul = 1 + Math.min(10, s.perfectRun - 1) * 0.5, pts = Math.round((60 + (sp.special === 'gold' ? 600 : 0)) * mul); E.addScore(pts);
        E.text(cx, sy - 30, (sp.special === 'gold' ? 'GOLD ' : '') + 'PERFECT' + (s.perfectRun > 1 ? ' ×' + mul.toFixed(1) : '') + '  +' + pts, sp.special === 'gold' ? '#ffd43b' : '#fff', sp.special === 'gold' ? 26 : 20);
        E.ring(cx, sy + FH / 2, sp.special === 'gold' ? '#ffd43b' : '#ffffff', nw * 0.8); E.burst(cx, sy + FH / 2, sp.special === 'gold' ? '#ffd43b' : '#ffffff', sp.special === 'gold' ? 40 : 20, 320, 4);
        E.sfx(660 + Math.min(12, s.perfectRun) * 60, 0.15, 'triangle', 0.08, 1.5); if (sp.special === 'gold') { E.flash('#fff3b0', 0.3); E.confetti(40); E.sfx(1318, 0.3, 'square', 0.05); }
        E.shake(3);
      } else {
        s.perfectRun = 0;
        var th = themeIdx(E.stage);
        if (b.x < L) s.chips.push({ x: b.x, w: L - b.x, y: yTop, vy: -60, vx: -90, rot: 0, vr: -2, th: th });
        if (b.x + b.w > R) s.chips.push({ x: R, w: b.x + b.w - R, y: yTop, vy: -60, vx: 90, rot: 0, vr: 2, th: th });
        nf = { x: L, w: R - L, flash: 0.6 };
        if (sp.special === 'wide') { var add = Math.min(40, base - nf.w); if (add > 0) { nf.x -= add / 2; nf.w += add; E.text(E.W / 2, sy - 60, T({ ja: 'ワイド！ 幅が戻った', en: 'WIDE! Width restored' }), '#69db7c', 22); E.sfx(880, 0.2, 'triangle', 0.07, 1.6); } }
        cx = nf.x + nf.w / 2; E.addScore(20);
        E.burst(b.x < L ? L : R, sy + FH / 2, THEMES[th].wall, 16, 260, 4);
        E.sfx(330, 0.08, 'square', 0.06, 0.7); E.shake(2);
      }
      nf.x = Math.max(-40, Math.min(E.W + 40 - nf.w, nf.x));
      s.tower.push(nf);
      snap.lost = 1 - nf.w / top.w; s.undo = snap; // 次の1段を落とすまで、やり直せる
      if (s.tower.length - 1 >= s.goal) {
        var r = s.missHere === 0 && s.perfects >= s.goal / 3 ? 3 : s.missHere <= 1 ? 2 : 1, fb = 0;
        if (s.lives < 3) { s.lives++; E.text(E.W / 2, 440, T({ ja: 'ライフ +1', en: 'LIFE +1' }), '#ff8aa0', 26); }
        else { fb = 500 * E.stage; E.text(E.W / 2, 440, T({ ja: 'ライフ満タンボーナス！', en: 'FULL LIFE BONUS!' }), '#ff8aa0', 24); }
        s.done = 1; s.lightT = 0; // 完成：下から順に明かりがつき、屋上の飾りが立つ
        E.text(E.W / 2, 250, T(THEMES[themeIdx(E.stage)].name) + T({ ja: ' 完成！', en: ' COMPLETE!' }), '#ffe066', 30);
        for (var i = 0; i < 4; i++) E.firework(E.rnd(80, E.W - 80), E.rnd(160, 360));
        return E.stageClear(300 * E.stage + s.perfects * 30 + fb, r);
      }
      s.spawnT = 0.12;
    },
    onDown: function (x, y, E) { var kb = this.undoBox(E); if (E.stage >= 2 && x > kb.x && x < kb.x + kb.w && y > kb.y - 14 && y < kb.y + kb.h) return this.doUndo(E); this.drop(E); }, // ボタンの範囲はブロックを落とさない
    onKey: function (k, E) { if (k === ' ' || k === 'Enter' || k === 'ArrowDown') this.drop(E); if (k === 'u' || k === 'U' || k === 'ArrowUp' || k === 'Backspace') this.doUndo(E); },
    update: function (dt, E) {
      var s = this, b = s.cur;
      var want = Math.max(0, (s.tower.length - 8) * FH);
      s.cam += (want - s.cam) * Math.min(1, dt * 5);
      if (!b) { s.spawnT -= dt; if (s.spawnT <= 0) s.spawn(E); }
      else {
        var sp = Math.min(MAX_SPEED, s.speed * b.spec.speed), mid = b.x + b.w / 2;
        if (b.spec.move === 'ease') sp *= 0.35 + 0.95 * Math.max(0, 1 - Math.abs(mid - E.W / 2) / (E.W / 2 + 40));
        sp = Math.min(MAX_SPEED, sp);
        b.x += b.dir * sp * dt;
        if (b.spec.move === 'feint' && !b.feinted) {
          var prog = b.dir > 0 ? (mid + b.w / 2) / (E.W + b.w) : 1 - (mid + b.w / 2) / (E.W + b.w);
          if (prog > b.feintAt) { b.feinted = true; b.dir = -b.dir; b.flashT = 0.4; E.sfx(520, 0.08, 'square', 0.04, 0.6); }
        }
        if (b.flashT > 0) b.flashT -= dt;
        if (b.x + b.w > E.W + 30 && b.dir > 0) b.dir = -1;
        if (b.x < -30 && b.dir < 0) b.dir = 1;
      }
      s.chips.forEach(function (c) { c.vy += 1200 * dt; c.y += c.vy * dt; c.x += c.vx * dt; c.rot += c.vr * dt; });
      s.chips = s.chips.filter(function (c) { return c.y + s.cam < E.H + 200; });
      s.tower.forEach(function (f) { if (f.flash > 0) f.flash -= dt * 2; });
    },
    /* ---- 建物の描き方（窓は画面の座標にそろえるので、切れた階でも窓の列がまっすぐ並ぶ） ---- */
    drawFloor: function (c, E, x, y, w, ti, i, lit, gold, flash) {
      var th = THEMES[ti], j;
      c.save(); c.beginPath(); c.rect(x, y, w, FH); c.clip();
      if (ti === 4) { // 電波塔：赤白の鉄骨
        c.fillStyle = (i % 4 < 2) ? th.wall : th.wall2; c.fillRect(x, y, w, FH);
        c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 2;
        for (j = x; j < x + w; j += 30) { c.beginPath(); c.moveTo(j, y); c.lineTo(j + 30, y + FH); c.moveTo(j + 30, y); c.lineTo(j, y + FH); c.stroke(); }
        c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x, y, w, 3);
        if (lit && i % 5 === 0) { c.fillStyle = '#ff4d4d'; c.beginPath(); c.arc(x + 6, y + 6, 3, 0, 6.283); c.arc(x + w - 6, y + 6, 3, 0, 6.283); c.fill(); }
      } else {
        c.fillStyle = gold ? '#ffd43b' : th.wall; c.fillRect(x, y, w, FH);
        c.fillStyle = gold ? '#e0a800' : th.wall2; c.fillRect(x, y + FH - 4, w, 4);
        // 窓はブロックの左端を基準に並べる（ブロックと一緒に動く）
        for (var wn = 0, j = x + 6; j < x + w; j += 24, wn++) {
          var on = lit && ((wn * 7 + i * 13) % 5 > 1);
          if (ti === 0) { // マンション：窓とベランダ
            c.fillStyle = on ? '#ffe9a8' : th.win; c.fillRect(j, y + 5, 12, 14);
            c.strokeStyle = th.trim; c.lineWidth = 2; c.beginPath(); c.moveTo(j - 3, y + 21); c.lineTo(j + 15, y + 21); c.stroke();
            c.lineWidth = 1; for (var q = 0; q < 4; q++) { c.beginPath(); c.moveTo(j - 1 + q * 5, y + 21); c.lineTo(j - 1 + q * 5, y + 26); c.stroke(); }
          } else if (ti === 1) { // デパート：大きな窓と赤い帯
            c.fillStyle = on ? '#fff3bf' : th.win; c.fillRect(j - 2, y + 6, 18, 16);
            c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(j - 2, y + 6, 18, 3);
          } else if (ti === 2) { // オフィス：ガラス張り
            c.fillStyle = on ? '#fff6c8' : th.win; c.globalAlpha = 0.85; c.fillRect(j - 4, y + 3, 22, FH - 8); c.globalAlpha = 1;
            c.fillStyle = th.trim; c.fillRect(j + 18, y, 2, FH);
          } else { // ホテル：縦長の窓、明かりがまばら
            c.fillStyle = on ? th.win : '#3b1d17'; c.fillRect(j + 1, y + 5, 10, 18);
            c.fillStyle = th.trim; c.fillRect(j - 1, y + 23, 14, 2);
          }
        }
        if (ti === 1 && i % 4 === 1) { c.fillStyle = th.trim; c.fillRect(x, y, w, 5); }
        if (ti === 2) { c.fillStyle = 'rgba(255,255,255,.18)'; c.beginPath(); c.moveTo(x, y + FH); c.lineTo(x + 30, y); c.lineTo(x + 46, y); c.lineTo(x + 16, y + FH); c.fill(); }
      }
      c.restore();
      c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = 1; c.strokeRect(x + 0.5, y + 0.5, w - 1, FH - 1);
      if (flash > 0) { c.fillStyle = 'rgba(255,255,255,' + Math.min(0.8, flash) + ')'; c.fillRect(x, y, w, FH); }
    },
    // 1階：入り口
    drawLobby: function (c, E, f, y, ti) {
      var th = THEMES[ti], cx = f.x + f.w / 2;
      c.fillStyle = ti === 4 ? '#495057' : th.wall2; c.fillRect(f.x, y, f.w, FH);
      if (ti === 4) { c.fillStyle = '#adb5bd'; c.fillRect(cx - 30, y + 6, 60, FH - 6); return; }
      c.fillStyle = '#2b2d42'; c.fillRect(cx - 16, y + 8, 32, FH - 8); c.fillStyle = '#ffe9a8'; c.fillRect(cx - 14, y + 10, 13, FH - 10); c.fillRect(cx + 1, y + 10, 13, FH - 10);
      c.fillStyle = th.trim; c.fillRect(cx - 26, y + 3, 52, 5);
      if (ti === 1) { c.fillStyle = '#c0392b'; c.fillRect(f.x + 6, y + 8, 22, 16); c.fillRect(f.x + f.w - 28, y + 8, 22, 16); }
    },
    // 完成したときの屋上の飾り
    drawRoof: function (c, E, f, y, ti) {
      var cx = f.x + f.w / 2;
      if (ti === 0) { c.fillStyle = '#adb5bd'; c.fillRect(cx + 20, y - 26, 26, 22); c.fillStyle = '#868e96'; c.fillRect(cx + 24, y - 6, 4, 6); c.fillRect(cx + 38, y - 6, 4, 6); c.fillStyle = '#e9ecef'; c.fillRect(cx - 40, y - 4, 50, 4); }
      else if (ti === 1) { c.fillStyle = '#c0392b'; c.fillRect(cx - 44, y - 24, 88, 22); E.outlined(c, 'DEPT', cx, y - 13, 14, '#fff'); }
      else if (ti === 2) { c.fillStyle = '#cfe8ff'; c.fillRect(cx - 4, y - 40, 3, 40); c.fillStyle = Math.sin(E.t * 4) > 0 ? '#ff4d4d' : '#7a1f1f'; c.beginPath(); c.arc(cx - 2, y - 42, 4, 0, 6.283); c.fill(); }
      else if (ti === 3) { c.fillStyle = '#495057'; c.beginPath(); c.ellipse(cx, y - 3, 34, 6, 0, 0, 6.283); c.fill(); E.outlined(c, 'H', cx, y - 4, 12, '#fff'); }
      else { c.strokeStyle = '#e8590c'; c.lineWidth = 4; c.beginPath(); c.moveTo(cx - 12, y); c.lineTo(cx, y - 70); c.lineTo(cx + 12, y); c.stroke(); c.fillStyle = Math.sin(E.t * 5) > 0 ? '#ff4d4d' : '#ffd43b'; c.beginPath(); c.arc(cx, y - 74, 6, 0, 6.283); c.fill(); }
    },
    drawSpecIcon: function (c, E, sp, x, y, w) {
      var col = sp.special === 'gold' ? '#ffd43b' : sp.special === 'wide' ? '#69db7c' : '#fff';
      c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(x, y, w, 56);
      c.fillStyle = col; c.globalAlpha = 0.9; c.fillRect(x + 14, y + 8, w - 28, 12); c.globalAlpha = 1;
      // 向きの矢印（来る方向）
      c.fillStyle = '#fff'; c.beginPath();
      var ax = sp.side < 0 ? x + 9 : x + w - 9; c.moveTo(ax + (sp.side < 0 ? 6 : -6), y + 14); c.lineTo(ax + (sp.side < 0 ? -2 : 2), y + 9); c.lineTo(ax + (sp.side < 0 ? -2 : 2), y + 19); c.fill();
      var t = T(SPEED_TXT[sp.speed]) + (sp.move !== 'normal' ? '・' + T(MOVE_TXT[sp.move]) : '');
      E.outlined(c, t, x + w / 2, y + 36, 11, sp.speed > 1 ? '#ff8787' : sp.speed < 1 ? '#a5d8ff' : '#fff');
      if (sp.special) E.outlined(c, sp.special === 'gold' ? 'GOLD' : 'WIDE', x + w / 2, y + 49, 10, col);
    },
    draw: function (c, E) {
      var s = this, k = E.stage || 1, ti = themeIdx(k), th = THEMES[ti];
      var g = c.createLinearGradient(0, 0, 0, E.H); g.addColorStop(0, th.sky[0]); g.addColorStop(1, th.sky[1]); c.fillStyle = g; c.fillRect(-20, -20, E.W + 40, E.H + 40);
      if (!s.tower) return;
      var cam = s.cam, i;
      // 背景：昼は雲、夜は星（決まった並びで流れるだけ）
      if (ti <= 2) { c.fillStyle = 'rgba(255,255,255,.55)'; for (i = 0; i < 6; i++) { var cy = ((i * 137 + cam * 0.4) % 760) - 40; c.beginPath(); c.ellipse((i * 89) % E.W + 30, cy, 46, 14, 0, 0, 6.283); c.fill(); } }
      else { c.fillStyle = '#fff'; for (i = 0; i < 40; i++) { c.globalAlpha = 0.3 + (i % 3) * 0.2; c.fillRect((i * 97) % E.W, ((i * 61 + cam * 0.2) % 620) + E.HUD_H, 2, 2); } c.globalAlpha = 1; }
      // 遠くの街並み（地面の近くだけ）
      var gy = BASE_Y + FH + cam;
      if (gy - 160 < E.H) {
        c.fillStyle = ti >= 3 ? 'rgba(20,16,50,.8)' : 'rgba(60,80,120,.35)';
        for (i = 0; i < 14; i++) { var bw = 26 + (i * 17) % 30, bh = 40 + (i * 53) % 110, bx = i * 32 - 10; c.fillRect(bx, gy - bh, bw, bh); if (ti >= 3) { c.fillStyle = 'rgba(255,214,102,.5)'; for (var wy = gy - bh + 8; wy < gy - 8; wy += 12) if ((wy + i) % 3) c.fillRect(bx + 6, wy, 4, 5); c.fillStyle = 'rgba(20,16,50,.8)'; } }
        c.fillStyle = '#3b3b4f'; c.fillRect(0, gy, E.W, E.H - gy); c.fillStyle = '#8ce99a'; c.fillRect(0, gy, E.W, 5);
      }
      // ゴールの高さ
      var goalY = BASE_Y - s.goal * FH + cam;
      if (goalY > E.HUD_H - 10 && goalY < E.H && !s.done) {
        c.strokeStyle = 'rgba(255,230,102,.85)'; c.setLineDash([10, 8]); c.lineWidth = 2; c.beginPath(); c.moveTo(0, goalY); c.lineTo(E.W, goalY); c.stroke(); c.setLineDash([]);
        E.outlined(c, 'GOAL', 12, goalY - 12, 14, '#ffe066', 'left');
      }
      if (s.done) s.lightT += 1 / 60;
      var litN = s.done ? Math.floor(s.lightT * 30) : -1;
      s.tower.forEach(function (f, i) {
        var y = BASE_Y - i * FH + cam; if (y < E.HUD_H - FH - 80 || y > E.H) return;
        if (i === 0) s.drawLobby(c, E, f, y, ti); else s.drawFloor(c, E, f.x, y, f.w, ti, i, ti >= 3 || i <= litN, f.gold, f.flash);
        if (s.done && i === s.tower.length - 1 && litN >= i) s.drawRoof(c, E, f, y, ti);
      });
      s.chips.forEach(function (ch) { if (ch.dead && E.death && E.death.blown) return; c.save(); c.translate(ch.x + ch.w / 2, ch.y + cam + FH / 2); c.rotate(ch.rot); s.drawFloor(c, E, -ch.w / 2, -FH / 2, ch.w, ch.th, 3, false, false, 0); c.restore(); });
      if (s.cur) {
        var b = s.cur, y = BASE_Y - s.tower.length * FH + cam, top = s.top(), sp = b.spec;
        c.fillStyle = 'rgba(255,255,255,.16)'; c.fillRect(top.x, y, top.w, FH);
        // 動いている間は無地のブロック（窓などの絵は、止めて積んだときに付く）
        var th = THEMES[ti]; c.fillStyle = sp.special === 'gold' ? '#ffd43b' : th.wall; c.fillRect(b.x, y, b.w, FH);
        c.fillStyle = sp.special === 'gold' ? '#e0a800' : th.wall2; c.fillRect(b.x, y + FH - 4, b.w, 4);
        c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(b.x, y, b.w, 3);
        var ec = sp.special === 'gold' ? '#ffd43b' : sp.special === 'wide' ? '#69db7c' : sp.speed > 1 ? '#ff8787' : null;
        if (ec) { c.strokeStyle = ec; c.globalAlpha = 0.6 + 0.4 * Math.sin(E.t * 10); c.lineWidth = 3; c.strokeRect(b.x - 2, y - 2, b.w + 4, FH + 4); c.globalAlpha = 1; }
        if (sp.move === 'feint' && !b.feinted) E.outlined(c, '!?', b.x + b.w / 2, y - 12, 14, '#ffa94d');
      }
      if (E.state === 'play' || E.state === 'intro') {
        // 次の階の予告とやり直しボタン
        E.outlined(c, 'NEXT', 14 + 47, E.HUD_H + 4, 11, 'rgba(255,255,255,.8)');
        s.drawSpecIcon(c, E, s.next, 14, E.HUD_H + 10, 94);
        if (k >= 2) {
          var kb = s.undoBox(E), ok = s.canUndo(E), big = ok && s.undo.lost >= 0.3, glow = big ? 0.5 + 0.5 * Math.sin(E.t * 8) : 0;
          c.globalAlpha = ok ? 1 : 0.35;
          c.fillStyle = big ? 'rgba(165,216,255,' + (0.25 + 0.25 * glow) + ')' : 'rgba(255,255,255,.12)'; c.fillRect(kb.x, kb.y + 2, kb.w, 56);
          c.strokeStyle = big ? '#a5d8ff' : 'rgba(255,255,255,.5)'; c.lineWidth = big ? 3 : 2; c.strokeRect(kb.x, kb.y + 2, kb.w, 56);
          E.outlined(c, T({ ja: '↶ やり直す', en: '↶ UNDO' }), kb.x + kb.w / 2, kb.y + 22, 15, '#fff');
          E.drawHeart(c, kb.x + kb.w / 2 - 14, kb.y + 48, 24, true); E.outlined(c, '-1', kb.x + kb.w / 2 + 14, kb.y + 45, 17, '#ffa8a8');
          c.globalAlpha = 1;
          if (big) E.outlined(c, T({ ja: '細くなった！やり直す？', en: 'Too thin? Undo?' }), kb.x + kb.w / 2 - 20, kb.y + 76, 12, '#a5d8ff');
          if (s.undo && s.lives <= 1 && !s.done) E.outlined(c, T({ ja: '♥が1つの時は使えない', en: 'Needs 2+ hearts' }), kb.x + kb.w / 2 - 20, kb.y + 76, 11, 'rgba(255,255,255,.6)');
        }
        if (s.perfectRun > 1) E.outlined(c, 'PERFECT ×' + (1 + Math.min(10, s.perfectRun - 1) * 0.5).toFixed(1), E.W / 2, E.HUD_H + 86, 16, '#ffe066');
        if (s.tower.length === 1 && s.cur && E.state === 'play') E.outlined(c, T({ ja: '画面のどこでもタップで落とす', en: 'Tap anywhere to drop' }), E.W / 2, E.HUD_H + 120, 16, '#fff');
      }
    }
  });
})();
