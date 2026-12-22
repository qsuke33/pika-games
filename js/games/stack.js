/* タワースタック：左右に動く「階」をタップで落として、ビルを積み上げる。はみ出した分は切れて落ちる。
   2ステージごとに建てるものが変わる：マンション → デパート → オフィスビル → ホテル → 電波塔。
   戦略の要素：
     ・出てくる向き（交互 → 同じ側から続けて）と速さ（遅い／普通／速い）が変わる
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

  /* ---- 絵（面ごとの街・空・建物・クレーン） ---- */
  function lg(c, x0, y0, x1, y1, st) { var g = c.createLinearGradient(x0, y0, x1, y1); st.forEach(function (s) { g.addColorStop(s[0], s[1]); }); return g; }
  function R(c, x, y, w, h, col) { c.fillStyle = col; c.fillRect(x, y, w, h); }
  function O(c, x, y, rx, ry, col) { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 6.283); c.fill(); }
  function L(c, p, col, w) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); p.forEach(function (q, i) { c[i ? 'lineTo' : 'moveTo'](q[0], q[1]); }); c.stroke(); }
  function P(c, p, col) { c.fillStyle = col; c.beginPath(); p.forEach(function (q, i) { c[i ? 'lineTo' : 'moveTo'](q[0], q[1]); }); c.closePath(); c.fill(); }
  function sh(col, k) { return A.css2(col, k); }
  function wh(col, k) { return A.css(A.mix(A.hex(col), [255, 255, 255], k)); }
  // 建物の材料：面ごと（2面で1つのテーマ、後の面は色ちがい）。壁の色は、その面の空からはっきり離れた濃い色にする（流れてくるブロックはこの色1色）
  var LOOK = [
    { m: 'plaster', wall: '#dd7444', slab: '#fbe7ca', trim: '#8f4a2b', glass: ['#dff3ff', '#6fb0da', '#2f6692'] },
    { m: 'brick', wall: '#ad4630', slab: '#f3e6d2', trim: '#33343f', glass: ['#dcf2fb', '#74b0ca', '#345d74'] },
    { m: 'concrete', wall: '#c0426a', slab: '#fff0de', trim: '#8c1f45', glass: ['#e9f5ff', '#8cb4d6', '#3b5f86'] },
    { m: 'plaster', wall: '#1f8671', slab: '#f5ecd4', trim: '#0e5a4b', glass: ['#e6fbf5', '#8cc6bf', '#2f6c6b'] },
    { m: 'metal', wall: '#2b629a', slab: '#dbe8f2', trim: '#e8f3fb', glass: ['#ffeccb', '#7db4dc', '#2d5d8c'] },
    { m: 'metal', wall: '#116f7a', slab: '#d9ece8', trim: '#f1f7f4', glass: ['#ffe6cf', '#6cc0bd', '#1f5f6b'] },
    { m: 'plaster', wall: '#f08a5c', slab: '#ffe9bf', trim: '#ffd58a', glass: ['#8fa3c8', '#4a5a86', '#2a3358'] },
    { m: 'plaster', wall: '#0f7f99', slab: '#fff3de', trim: '#0a5c70', glass: ['#9fc4d8', '#4f7ea0', '#2b4c70'] },
    { m: 'metal', wall: '#ff6f2c', slab: '#f7f9fb', trim: '#ffd43b', glass: ['#fff', '#fff', '#fff'] },
    { m: 'metal', wall: '#f4523f', slab: '#f4f7fa', trim: '#8fe8ff', glass: ['#fff', '#fff', '#fff'] }
  ];
  function look(ti) { var k = E.stage || 1; return themeIdx(k) === ti ? (k - 1) % 10 : ti * 2; }
  // 窓：わく・空の映りこみ・明かり
  function pane(c, x, y, w, h, g, on, frame) {
    R(c, x - 1.4, y - 1.4, w + 2.8, h + 2.8, frame); R(c, x - 1.4, y + h + 1, w + 2.8, 1, 'rgba(20,25,40,.35)');
    if (on) { R(c, x, y, w, h, lg(c, 0, y, 0, y + h, [[0, '#fff6cf'], [0.6, '#ffd980'], [1, '#f2ae4a']])); R(c, x, y, w * 0.24, h, 'rgba(255,255,255,.4)'); }
    else { R(c, x, y, w, h, lg(c, x, y, x + w * 0.6, y + h, [[0, g[0]], [0.45, g[1]], [1, g[2]]])); P(c, [[x + w * 0.2, y], [x + w * 0.5, y], [x + w * 0.16, y + h], [x, y + h], [x, y + h * 0.62]], 'rgba(255,255,255,.3)'); }
    R(c, x, y, w, 1, 'rgba(15,25,45,.35)');
  }
  // 1階ぶんの外壁（横24ごとのくり返し。画面の位置にそろえて切り出すので、切れた階でも窓の列がまっすぐ並ぶ）
  var TW = 264, PITCH = 24;
  function facade(ti, i, lit, gold) {
    var n = look(ti), d = LOOK[n]; return A.spr('stack_f' + n + '_' + i + (lit ? 'L' : '') + (gold ? 'G' : ''), TW, FH, function (c) {
      c.translate(-TW / 2, -FH / 2); var j, q, w, r = A.rng(i * 31 + n * 7 + 1), wall = d.wall, g = d.glass;
      if (ti === 4) { // 電波塔：赤白の鉄骨（向こうがすける）
        var a = i % 4 < 2 ? wall : d.slab, b = sh(a, 0.62); R(c, 0, 0, TW, FH, 'rgba(22,30,66,.72)'); R(c, 0, 3, TW, FH - 6, lg(c, 0, 0, 0, FH, [[0, 'rgba(120,150,220,.22)'], [1, 'rgba(10,14,40,.2)']])); c.lineCap = 'butt';
        for (w = 0; w < TW / 24; w++) { j = w * 24; L(c, [[j + 24, 3], [j, FH - 3]], b, 3.4); L(c, [[j, 3], [j + 24, FH - 3]], sh(a, 0.8), 3.8); L(c, [[j, 2], [j + 24, FH - 4]], wh(a, 0.4), 1); O(c, j + 12, FH / 2, 3.6, 3.6, sh(a, 0.9)); O(c, j + 11.6, FH / 2 - 0.6, 1.4, 1.4, '#fff'); R(c, j - 2.2, 0, 4.4, FH, lg(c, j - 2, 0, j + 2.4, 0, [[0, wh(a, 0.45)], [0.5, a], [1, b]])); }
        [0, FH - 5].forEach(function (y) { R(c, 0, y, TW, 5, lg(c, 0, y, 0, y + 5, [[0, wh(a, 0.5)], [0.4, a], [1, sh(a, 0.6)]])); for (j = 6; j < TW; j += 12) O(c, j, y + 2.6, 0.9, 0.9, 'rgba(20,20,40,.5)'); });
        for (w = 0; w < TW / 24; w++) if (lit && (w + i) % 3 === 0) { O(c, w * 24 + 12, 8, 2, 2, '#fff7d8'); O(c, w * 24 + 12, 8, 4.4, 4.4, 'rgba(255,230,150,.35)'); }
      } else {
        A.fill(c, d.m, wall, 0, 0, TW, FH); R(c, 0, 0, TW, FH, lg(c, 0, 0, 0, FH, [[0, 'rgba(20,25,50,.24)'], [0.16, 'rgba(255,255,255,.12)'], [1, 'rgba(20,25,50,.05)']]));
        for (w = 0; w < TW / PITCH; w++) {
          j = w * PITCH; var on = lit && ((w * 7 + i * 13) % 5 > 1), z = r();
          if (ti === 0) { // マンション：窓とベランダ
            pane(c, j + 4.5, 5, 15, 17, g, on, n ? '#efe4d0' : '#ffffff'); R(c, j + 11.4, 5, 1.3, 17, n ? '#efe4d0' : '#fff'); if (z < 0.4) { R(c, j + 4.5, 5, 3, 15, 'rgba(255,250,235,.85)'); R(c, j + 16.5, 5, 3, 15, 'rgba(255,250,235,.85)'); }
            if (n) R(c, j + 2, 1.6, 20, 2.4, '#efe4d0');
            if (z > 0.72) { R(c, j + 5, 15.6, 6, 6, '#f6fbff'); R(c, j + 12, 15.6, 5, 5, ['#7cc4f0', '#ff9a9a', '#ffd76a'][w % 3]); } else if (z > 0.5) { for (q = 0; q < 5; q++) O(c, j + 5 + q * 3.4, 17 + (q % 2), 2.4, 2.4, q % 2 ? '#5fa64a' : '#7cc05a'); O(c, j + 8, 15.6, 1.2, 1.2, '#ff7f92'); O(c, j + 15, 15.8, 1.2, 1.2, '#ffd15a'); }
            R(c, j + 1.5, 18.6, 21, 7.4, n ? 'rgba(30,40,50,.18)' : 'rgba(255,255,255,.45)'); for (q = 0; q < 8; q++) R(c, j + 2 + q * 2.8, 19, 1, 7, d.trim); R(c, j + 1, 17.8, 22, 1.7, d.trim); R(c, j + 1, 17.8, 22, 0.6, 'rgba(255,255,255,.55)');
          } else if (ti === 1) { // デパート：ショーウィンドウ・日よけ
            pane(c, j + 2.4, 6, 19.2, 18, g, on, n === 3 ? '#e2c877' : '#8b7a63'); if (!on) R(c, j + 2.4, 15, 19.2, 9, 'rgba(255,240,205,.28)');
            q = ['#e5533d', '#3f7fd0', '#f2a92c', '#8a55c4'][(w + i) % 4]; if (z < 0.6) { O(c, j + 8, 13.4, 1.7, 1.8, '#e9c9a8'); P(c, [[j + 6.6, 15.4], [j + 9.4, 15.4], [j + 11.4, 24], [j + 4.6, 24]], q); } else { R(c, j + 5, 18, 6, 6, q); R(c, j + 7.4, 18, 1.2, 6, '#fff'); } R(c, j + 14, 19, 5, 5, '#fff3dc'); R(c, j + 14, 19, 5, 1.4, sh(q, 0.8));
            var aw = n === 3 ? '#0f6d5b' : '#a3244c'; for (q = 0; q < 6; q++) { c.fillStyle = q % 2 ? '#fffaf0' : aw; P(c, [[j + 2 + q * 3.4, 4], [j + 5.4 + q * 3.4, 4], [j + 5.4 + q * 3.4, 9.6], [j + 2 + q * 3.4, 9.6]], c.fillStyle); O(c, j + 3.7 + q * 3.4, 9.6, 1.7, 1.5, c.fillStyle); } R(c, j + 2, 3.2, 20.4, 1.4, 'rgba(255,255,255,.5)'); R(c, j + 2, 11.4, 20.4, 1, 'rgba(20,20,40,.18)');
          } else if (ti === 2) { // オフィス：ガラス張り
            for (q = 0; q < 2; q++) { var x = j + q * 12, l2 = lit && (w * 5 + q * 3 + i * 7) % 5 > 1; R(c, x, 2, 12, 21, l2 ? lg(c, 0, 2, 0, 23, [[0, '#fff4c4'], [1, '#ffcf73']]) : lg(c, x, 2, x + 7, 23, [[0, g[0]], [0.4, g[1]], [1, g[2]]])); if (l2) { R(c, x + 2, 16, 8, 7, 'rgba(120,80,40,.35)'); R(c, x + 3, 13, 4, 4, 'rgba(60,70,100,.4)'); } else P(c, [[x + 5, 2], [x + 9, 2], [x + 3, 23], [x, 23], [x, 20]], 'rgba(255,255,255,.26)'); R(c, x - 0.8, 0, 1.6, FH, wh(d.trim, 0.2)); R(c, x + 0.8, 2, 0.9, 21, 'rgba(15,30,60,.35)'); }
            R(c, j, 23, 24, 4, sh(wall, 0.72)); R(c, j, 12, 24, 0.8, 'rgba(255,255,255,.4)');
          } else { // ホテル：縦長の窓とバルコニー
            var fr = n === 7 ? '#ffffff' : '#ecd6a8'; R(c, j + 5, 5, 14, 19, fr); c.beginPath(); c.arc(j + 12, 7.6, 7, Math.PI, 0); c.fillStyle = fr; c.fill(); pane(c, j + 7, 7.6, 10, 15.4, g, on, fr); c.beginPath(); c.arc(j + 12, 7.8, 5, Math.PI, 0); c.fillStyle = on ? '#fff3c0' : g[0]; c.fill(); R(c, j + 11.4, 3, 1.2, 20, fr); if (n === 7) { R(c, j + 1.6, 7, 4, 15, d.trim); R(c, j + 18.4, 7, 4, 15, d.trim); for (q = 0; q < 5; q++) { R(c, j + 2, 8.6 + q * 2.7, 3.2, 0.8, 'rgba(255,255,255,.4)'); R(c, j + 18.8, 8.6 + q * 2.7, 3.2, 0.8, 'rgba(255,255,255,.4)'); } }
            R(c, j + 3.4, 24.6, 17.2, 1.8, fr); for (q = 0; q < 6; q++) R(c, j + 4.4 + q * 2.9, 19, 1.1, 6, n === 7 ? '#fff' : '#3a2620'); R(c, j + 3.4, 18.2, 17.2, 1.4, n === 7 ? '#fff' : d.trim); if (on) O(c, j + 0.2, 11, 1.4, 1.6, '#ffe9a0');
          }
        }
        if (ti === 1 && i % 4 === 1) { R(c, 0, 0, TW, 4, lg(c, 0, 0, 0, 4, [[0, wh(d.trim, 0.35)], [1, d.trim]])); for (j = 4; j < TW; j += 8) O(c, j, 2, 1, 1, '#ffe9a0'); }
        R(c, 0, FH - 3.6, TW, 3.6, lg(c, 0, FH - 4, 0, FH, [[0, wh(d.slab, 0.55)], [0.4, d.slab], [1, sh(d.slab, 0.66)]]));
      }
      if (gold) { c.globalCompositeOperation = 'source-atop'; R(c, 0, 0, TW, FH, 'rgba(255,194,24,.58)'); R(c, 0, 0, TW, 4, '#ffe88a'); R(c, 0, FH - 4, TW, 4, '#d99300'); for (j = -10; j < TW; j += 72) P(c, [[j, FH], [j + 20, 0], [j + 30, 0], [j + 10, FH]], 'rgba(255,255,255,.5)'); }
    });
  }
  // 流れている間・切れて落ちる間の階：無地1色（窓も模様も付けない。オーナー指示 12/05）。上に明るい線、下に濃い線、外に濃いふち
  function plain(c, x, y, w, ti, gold) {
    var col = gold ? '#ffc61f' : LOOK[look(ti)].wall; if (w <= 0) return;
    R(c, x - 1.5, y - 1.5, w + 3, FH + 3, EDGE); R(c, x, y, w, FH, col); R(c, x, y, w, 3, gold ? '#ffe88f' : wh(col, 0.42)); R(c, x, y + FH - 4, w, 4, gold ? '#cf8f00' : sh(col, 0.66));
  }
  var EDGE = '#1b2138';
  // 壁の絵から、いまの位置と幅のぶんだけ切り出してはる。両はしに柱をつけて、幅がはっきりわかるように
  function slab(c, tex, x, y, w, ti, gold) {
    var d = LOOK[look(ti)], o = (((x - E.W / 2) % PITCH) + PITCH) % PITCH, q = 2; if (w <= 0) return; w = Math.min(w, TW - o); c.drawImage(tex, o * q, 0, w * q, FH * q, x, y, w, FH);
    var e = Math.min(4, w / 3); c.drawImage(A.spr('stack_e' + look(ti) + (gold ? 'G' : ''), 8, FH, function (g) { var a = gold ? '#f2b01e' : ti === 2 ? d.trim : d.wall; R(g, -4, -15, 8, FH, lg(g, -4, 0, 4, 0, [[0, wh(a, 0.6)], [0.5, a], [1, sh(a, 0.72)]])); R(g, -4, 11.4, 8, 3.6, sh(gold ? a : d.slab, 0.85)); }), x, y, e, FH);
    c.drawImage(A.spr('stack_s', 60, FH, function (g) { R(g, -30, -15, 60, FH, lg(g, -30, 0, 30, 0, [[0, 'rgba(18,20,50,0)'], [0.75, 'rgba(18,20,50,.2)'], [1, 'rgba(18,20,50,.42)']])); }), x + w * 0.55, y, w * 0.45, FH); c.strokeStyle = 'rgba(16,24,44,.5)'; c.lineWidth = 1; c.strokeRect(x + 0.5, y + 0.5, w - 1, FH - 1);
  }
  function lobbySpr(ti, w) {
    var n = look(ti), d = LOOK[n]; return A.spr('stack_l' + n + w, w, FH + 8, function (c) {
      c.translate(0, -FH / 2 - 4); var i, x = -w / 2, hw = w / 2, on = n >= 4;
      if (ti === 4) { R(c, x, 0, w, FH, lg(c, x, 0, hw, FH, [[0, '#8d99a6'], [1, '#4e5b69']])); for (i = 0; i < w; i += 16) { R(c, x + i, 0, 1, FH, 'rgba(255,255,255,.2)'); } R(c, x, 0, w, 4, '#c6d0da'); [-1, 1].forEach(function (s) { P(c, [[s * hw, FH], [s * hw, 4], [s * (hw - 16), 4], [s * (hw - 30), FH]], d.wall); P(c, [[s * (hw - 3), FH], [s * (hw - 3), 4], [s * (hw - 7), 4], [s * (hw - 7), FH]], 'rgba(255,255,255,.3)'); }); }
      else { A.fill(c, d.m === 'brick' ? 'concrete' : d.m, d.m === 'brick' ? '#d8c8ae' : d.slab, x, 0, w, FH); R(c, x, 0, w, 3.4, wh(d.slab, 0.6)); R(c, x, 3.4, w, 1.6, 'rgba(20,20,40,.3)'); R(c, x, FH - 5, w, 5, sh(d.slab, 0.55)); [-1, 1].forEach(function (s) { for (i = 0; i < 2; i++) { var px = s * (hw - 18 - i * 27) - 11; if (Math.abs(px + 11) < 34) continue; pane(c, px, 8, 22, 15, d.glass, on || ti === 1, sh(d.trim, 0.9)); R(c, px + 10.4, 8, 1.2, 15, sh(d.trim, 0.9)); if (ti === 1) { R(c, px - 1, 5, 24, 4, d.trim); for (var q = 0; q < 4; q++) R(c, px + 1 + q * 6, 5, 3, 4, '#fff7ea'); } } }); }
      // 入り口
      R(c, -22, 4, 44, FH - 4, sh(ti === 4 ? '#5c6b7a' : d.wall, 0.7)); R(c, -18, 8, 36, FH - 8, '#1f2a3a'); [-17, 0.6].forEach(function (p) { R(c, p, 9, 16.4, FH - 9, lg(c, 0, 9, 0, FH, [[0, '#fff3c6'], [0.6, '#ffd988'], [1, '#c98a42']])); P(c, [[p + 3, 9], [p + 8, 9], [p + 3, FH], [p, FH], [p, 22]], 'rgba(255,255,255,.4)'); }); R(c, -0.8, 9, 1.6, FH - 9, '#1f2a3a'); R(c, -3.6, 18, 1.2, 6, '#e8eef3'); R(c, 2.4, 18, 1.2, 6, '#e8eef3');
      P(c, [[-28, 5], [28, 5], [32, 9.6], [-32, 9.6]], ti === 4 ? '#c6d0da' : d.trim); R(c, -32, 9.6, 64, 1.4, 'rgba(15,20,40,.4)'); R(c, -28, 4.6, 56, 1, 'rgba(255,255,255,.55)'); [-26, 26].forEach(function (p) { R(c, p - 3, FH - 5, 6, 5, '#7a5236'); for (i = 0; i < 6; i++) O(c, p - 3 + (i % 3) * 3, FH - 8 - (i / 3 | 0) * 3.4, 2.7, 2.7, i % 2 ? '#4f9440' : '#6bb14f'); }); R(c, -36, FH, 72, 3, '#c9c4ba'); R(c, -42, FH + 3, 84, 3, '#aaa499'); c.strokeStyle = 'rgba(16,24,44,.45)'; c.lineWidth = 1; c.strokeRect(x + 0.5, 0.5, w - 1, FH - 1);
    });
  }
  // 屋上の飾り（中心、下が y=0）
  function roofSpr(ti) {
    var n = look(ti), d = LOOK[n]; return A.spr('stack_r' + n, 120, 180, function (c) {
      var i; if (ti === 0) { // 給水タンク・太陽電池・物干し
        [[23, 4], [40, 4]].forEach(function (q) { R(c, q[0], -9, 3, 9, '#6f7c88'); }); L(c, [[24, -1], [42, -9]], '#6f7c88', 1.2); R(c, 20, -27, 27, 19, lg(c, 20, 0, 47, 0, [[0, '#e6edf2'], [0.3, '#ffffff'], [1, '#8d9aa6']])); O(c, 33.5, -27, 13.5, 3.4, '#f7fafc'); [-21, -15].forEach(function (y) { R(c, 20, y, 27, 1.2, 'rgba(70,85,100,.4)'); }); L(c, [[44, -26], [44, 0]], '#9aa7b2', 1.4);
        [-46, -26, -6].forEach(function (x) { P(c, [[x, -2], [x + 16, -2], [x + 20, -12], [x + 4, -12]], '#1f4f86'); P(c, [[x + 1, -3], [x + 8, -3], [x + 11, -11], [x + 5, -11]], '#5b93cc'); L(c, [[x + 8, -2], [x + 12, -12]], '#cfe2f2', 0.8); L(c, [[x + 2, -7], [x + 18, -7]], '#cfe2f2', 0.8); });
      } else if (ti === 1) { [-36, 32].forEach(function (x) { R(c, x, -8, 4, 8, '#59636c'); }); A.block(c, -46, -31, 92, 25, 4, d.trim); E.outlined(c, 'DEPT', 0, -18, 15, '#fff'); for (i = 0; i < 12; i++) { O(c, -42 + i * 7.6, -29.4, 1.3, 1.3, '#ffe9a0'); O(c, -42 + i * 7.6, -8, 1.3, 1.3, '#ffe9a0'); } L(c, [[-36, -30], [-42, -52]], '#5c6670', 0.9); L(c, [[38, -30], [44, -56]], '#5c6670', 0.9); A.ball(c, -43, -62, 10, '#ffb52e'); A.ball(c, 45, -66, 10, '#ff5f7a'); }
      else if (ti === 2) { R(c, -30, -11, 22, 11, lg(c, -30, 0, -8, 0, [[0, '#e3ebf1'], [1, '#93a2af']])); for (i = 0; i < 5; i++) R(c, -28 + i * 4, -8, 2, 6, '#5a6874'); R(c, 8, -8, 20, 8, '#b4c1cb'); O(c, 18, -8, 7, 2, '#5a6874'); R(c, -4, -42, 4, 42, lg(c, -4, 0, 0, 0, [[0, '#ffffff'], [1, '#7d8c99']])); [-14, -26].forEach(function (y) { L(c, [[-10, y], [6, y]], '#8796a3', 1.6); }); L(c, [[-2, -34], [-24, 0]], 'rgba(60,75,90,.5)', 0.7); L(c, [[-2, -34], [22, 0]], 'rgba(60,75,90,.5)', 0.7); }
      else if (ti === 3) { R(c, -26, -5, 4, 5, '#59636c'); R(c, 22, -5, 4, 5, '#59636c'); O(c, 0, -5, 36, 7.4, '#39434e'); O(c, 0, -6.6, 36, 7.4, '#76838f'); c.strokeStyle = '#ffd43b'; c.lineWidth = 1.4; c.beginPath(); c.ellipse(0, -6.6, 26, 5, 0, 0, 6.283); c.stroke(); E.outlined(c, 'H', 0, -6.4, 11, '#fff'); for (i = 0; i < 8; i++) { var a = i / 8 * 6.283; O(c, Math.cos(a) * 34, -6.6 + Math.sin(a) * 6.6, 1.3, 1.3, '#ffe9a0'); } }
      else { var b = d.wall; [[-13, -4, -70, 0], [13, 4, -70, 1]].forEach(function (q) { L(c, [[q[0], 0], [q[1] * 0.4, q[2]]], q[3] ? sh(b, 0.65) : wh(b, 0.25), 4.2); }); for (i = 0; i < 6; i++) { var y = -4 - i * 11, k = 13 * (1 - (i * 11 + 4) / 74), k2 = 13 * (1 - (i * 11 + 15) / 74); L(c, [[-k, y], [k2, y - 11]], i % 2 ? '#f4f7fa' : b, 1.8); L(c, [[k, y], [-k2, y - 11]], i % 2 ? '#d5dde5' : sh(b, 0.8), 1.8); L(c, [[-k, y], [k, y]], '#f4f7fa', 2); } R(c, -8, -30, 16, 5, '#eef2f6'); R(c, -8, -26, 16, 2, '#8d9aa6'); [[-15, -34], [15, -22]].forEach(function (q) { O(c, q[0], q[1], 6, 6, '#8796a3'); O(c, q[0] - 1, q[1] - 1, 4.6, 4.6, '#eef3f7'); O(c, q[0], q[1], 1.2, 1.2, '#59636c'); }); }
    });
  }

  /* 面ごとの景色。sky=[上空,上,中,地平線]、sun=[x,y,半径,色]（夜は月。文字と流れるブロックの来ない左上に置く）、far=遠景、near=地上
     hz=遠くの物にかける空気の色、ha=その濃さ（ブロックが横切る高さの景色は、空にとけるくらいあわくする） */
  var SCENE = [
    { sky: ['#3d93e0', '#79c0f3', '#a9dbf8', '#cdecfb'], sun: [52, 292, 14, '#fff6d6'], far: 'hill', near: 'town', hz: '#c3e6f8', ha: 0.7 },
    { sky: ['#2f9bd8', '#74cbee', '#aee3f3', '#d3f2f6'], sun: [58, 290, 14, '#fff6d6'], far: 'sea', near: 'river', hz: '#c6edf5', ha: 0.6 },
    { sky: ['#5a8ee0', '#94bdf4', '#bdd8fa', '#dde9fb'], sun: [48, 294, 14, '#fff4d0'], far: 'city', near: 'shop', hz: '#cfe0fa', ha: 0.76 },
    { sky: ['#5fa3dc', '#a4d2ee', '#dcebe6', '#fbeed2'], sun: [54, 290, 14, '#fff3cc'], far: 'autumn', near: 'park', hz: '#f6ead2', ha: 0.62 },
    { sky: ['#6272bf', '#b9a0d8', '#f0b6b6', '#fcd2b4'], sun: [364, 478, 24, '#ffe9c4'], far: 'city', near: 'biz', eve: 1, hz: '#f6c3b4', ha: 0.77 },
    { sky: ['#6a70bd', '#cf9cc4', '#f7b8a6', '#fdd6ae'], sun: [366, 484, 24, '#ffecc4'], far: 'bay', near: 'port', eve: 1, hz: '#f9c4aa', ha: 0.68 },
    { sky: ['#1f2560', '#373a86', '#574f9c', '#7860a6'], sun: [54, 286, 15, '#fff4d8'], far: 'mount', near: 'resort', night: 1, hz: '#544e98', ha: 0.72 },
    { sky: ['#4a62ae', '#8f93cc', '#dfaecb', '#ffcdb4'], sun: [362, 484, 23, '#ffe6cc'], far: 'ocean', near: 'beach', eve: 1, hz: '#eebcc2', ha: 0.55 },
    { sky: ['#141a4e', '#212c78', '#2f3f94', '#4453a8'], sun: [54, 284, 15, '#fff6dc'], far: 'city', near: 'night', night: 1, hz: '#33429a', ha: 0.72 },
    { sky: ['#0f1a4a', '#17306e', '#22508c', '#34709c'], sun: [54, 284, 15, '#fff6dc'], far: 'mount', near: 'night', night: 1, aurora: 1, hz: '#265890', ha: 0.74 }
  ];
  var SKYH = 860, FARY = 326;
  // 空気遠近：描いてある所だけに空気の色を重ね、少しぼかす（四角いもやにはならない）
  function haze(S, col, a, blur) {
    var c = S.getContext('2d'), t, k; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-atop'; c.globalAlpha = a; c.fillStyle = col; c.fillRect(0, 0, S.width, S.height); c.restore();
    if (blur > 1) { t = A.canvas(S.width / blur / 2, S.height / blur / 2); k = t.getContext('2d'); k.imageSmoothingQuality = 'high'; k.drawImage(S, 0, 0, t.width, t.height); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, S.width, S.height); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(t, 0, 0, t.width, t.height, 0, 0, S.width, S.height); c.restore(); }
    return S;
  }
  function skyLayer(d, k) {
    return A.layer(420, SKYH, function (c, w, h) {
      var i, r = A.rng(k * 17), s = d.sun; A.sky(c, w, h, '#fff', '#fff'); R(c, 0, 0, w, h, lg(c, 0, 0, 0, 780, [[0, d.sky[0]], [0.36, d.sky[1]], [0.7, d.sky[2]], [1, d.sky[3]]]));
      if (d.night) for (i = 0; i < 90; i++) { var y = r() * 440; O(c, r() * w, y, 0.4 + r() * 0.6, 0.4 + r() * 0.6, 'rgba(255,255,255,' + (0.3 + r() * 0.5) * (1 - y / 460) + ')'); }
      if (d.aurora) for (i = 0; i < 2; i++) for (var x = 0; x < w; x += 3) { var ay = 270 + i * 46 + Math.sin(x / 60 + i * 2) * 26 + Math.sin(x / 23 + i) * 6, ah = 80 + 30 * Math.sin(x / 31 + i * 3); R(c, x, ay - ah, 3.2, ah, lg(c, 0, ay - ah, 0, ay, [[0, 'rgba(120,120,255,0)'], [0.7, i % 2 ? 'rgba(140,150,255,.16)' : 'rgba(90,240,190,.2)'], [1, 'rgba(120,255,200,0)']])); }
      A.glow(c, s[0], s[1], s[2] * (d.night ? 4.4 : d.eve ? 6 : 7), s[3], d.night ? 0.5 : d.eve ? 0.55 : 0.8); O(c, s[0], s[1], s[2], s[2], A.css(A.mix(A.hex(s[3]), [255, 255, 255], 0.4), d.eve ? 0.6 : 1)); if (d.night) { [[-5, -4, 4], [5, 3, 3], [-2, 7, 2.4], [6, -7, 2]].forEach(function (q) { O(c, s[0] + q[0], s[1] + q[1], q[2], q[2], 'rgba(170,165,190,.4)'); }); }
      // 高い空のすじ雲（上の方だけ、うすく）
      for (i = 0; i < 7; i++) { var cx = r() * w, cy = 30 + i * 34 + r() * 14, cw = 70 + r() * 90; for (var q = 0; q < 5; q++) O(c, cx + (r() - 0.5) * cw, cy + (r() - 0.5) * 9, cw * (0.25 + r() * 0.3), 1.4 + r() * 2, d.night ? 'rgba(190,195,245,.06)' : 'rgba(255,255,255,.14)'); }
    }, 1.4);
  }
  // ビル街：窓に光が映るビル。lit＝明かり
  function towers(c, w, base, h, col, seed, lit, bottom) {
    var r = A.rng(seed), x = -12, b = A.hex(col); while (x < w) { var bw = 24 + r() * 26, bh = h * (0.35 + r() * 0.65), t = r(), y = base - bh, g = A.mul(b, 0.92 + r() * 0.16); R(c, x, y, bw, bottom - y, lg(c, x, 0, x + bw, 0, [[0, A.css(A.mix(g, [255, 255, 255], 0.14))], [0.6, A.css(g)], [1, A.css(A.mul(g, 0.82))]])); R(c, x, y, bw, 2, A.css(A.mix(g, [255, 255, 255], 0.4))); if (t < 0.3) { R(c, x + bw * 0.28, y - 7, bw * 0.4, 7, A.css(A.mul(g, 0.92))); } else if (t < 0.45) { R(c, x + bw / 2 - 0.7, y - 20, 1.5, 20, A.css(g)); } else if (t < 0.55) P(c, [[x, y], [x + bw / 2, y - 14], [x + bw, y]], A.css(A.mul(g, 1.04)));
      for (var wy = y + 7; wy < bottom - 4; wy += 8) for (var wx = x + 4; wx < x + bw - 5; wx += 6) { var z = r(); if (lit ? z < 0.42 : z < 0.85) R(c, wx, wy, 3.4, 4.4, lit ? (z < 0.08 ? 'rgba(170,225,255,.85)' : 'rgba(255,216,130,.8)') : A.css(A.mix(g, [255, 255, 255], z < 0.3 ? 0.55 : 0.3), 0.75)); } x += bw + 1 + r() * 4; }
  }
  function peaks(c, h, col, dark, snow) {
    var r = A.rng(23); [[210, 78, 1.1], [52, 38, 1.25], [352, 8, 1.35]].forEach(function (q) {
      var x = q[0], y = q[1], b = 300, i, l = [], m = [], n = 9, z = b - y; for (i = 0; i <= n; i++) { var t = i / n; l.push([x - t * z * 0.62 * q[2] + (i ? (r() - 0.5) * 16 : 0), y + t * z + (i ? (r() - 0.5) * 8 : 0)]); m.push([x + t * z * 0.62 * q[2] + (i ? (r() - 0.5) * 16 : 0), y + t * z + (i ? (r() - 0.5) * 8 : 0)]); }
      var ridge = []; for (i = 0; i <= n; i++) ridge.push([x + (i ? (i % 2 ? 9 : -7) + i * 2.4 : 0), y + i / n * z]);
      P(c, l.concat([[x + 30, b]], ridge.slice().reverse()), col); P(c, ridge.concat(m.slice().reverse()), dark);
      for (i = 2; i < n; i++) { P(c, [ridge[i], [ridge[i][0] - 26 - i * 5, ridge[i][1] + 34], [ridge[i][0] - 6, ridge[i][1] + 26]], 'rgba(30,24,80,.16)'); P(c, [ridge[i], [ridge[i][0] + 24 + i * 5, ridge[i][1] + 38], [ridge[i][0] + 8, ridge[i][1] + 26]], 'rgba(255,255,255,.12)'); }
      var sn = [l[0]].concat(l.slice(1, 4)), k = l[3], e = m[3]; for (i = 1; i < 8; i++) sn.push([k[0] + (e[0] - k[0]) * i / 8, k[1] + (i % 2 ? -24 : 10) - (i === 4 ? 8 : 0)]); sn = sn.concat([m[3], m[2], m[1]]); P(c, sn, snow); P(c, [ridge[0], ridge[1], ridge[2], [ridge[2][0] + 6, ridge[2][1] + 12], [e[0] - 14, e[1] - 22], m[3], m[2], m[1]], 'rgba(80,86,160,.3)');
    });
  }
  // 遠景（上の端が画面の y=FARY。のぼるとゆっくり下がる）
  function farLayer(d, k) {
    return haze(A.layer(420, 430, function (c, w, h) {
      var i, f = d.far, n = d.night, r = A.rng(k + 40);
      if (f === 'hill' || f === 'autumn') { var au = f === 'autumn'; A.ridge(c, w, h, 170, 50, '#a9c8dc', 3, 150); A.ridge(c, w, h, 215, 30, au ? '#d9c08c' : '#a5d0a4', 7, 120); A.skyline(c, w, 250, 60, '#b8cbd8', k + 3); A.ridge(c, w, h, 254, 12, au ? '#d3a65a' : '#8cc672', 5, 90); for (i = 0; i < 60; i++) { var y = 262 + (i / 60) * 168; A.tree(c, r() * w, y, 22 + i * 0.35, r() < 0.3 ? 'pine' : 'round', i + 1, au ? [[214, 120, 40], [226, 170, 52], [190, 78, 44], [128, 150, 62]][i % 4] : null); if (i % 6 === 2) A.house(c, r() * w, y + 6, 36 + i * 0.2, ['#c0503a', '#3f78b5', '#4d9067', '#c98a2e'][i % 4]); } }
      if (f === 'city') { var cols = n ? ['#5560ac', '#3d478f', '#2c3570'] : d.eve ? ['#e8a08c', '#b97a92', '#7f5f8c'] : ['#bccfe6', '#94b0d2', '#6f8fb6']; towers(c, w, 250, 170, cols[0], k + 2, n, h); towers(c, w, 290, 120, cols[1], k + 9, n || d.eve, h); towers(c, w, 390, 90, cols[2], k + 21, n || d.eve, h); }
      if (f === 'mount') { peaks(c, h, n && d.aurora ? '#3f64a4' : '#7a6fae', n && d.aurora ? '#2f4c88' : '#5f5795', d.aurora ? '#d5ecff' : '#ffdfe2'); A.ridge(c, w, h, 230, 22, d.aurora ? '#2f5a84' : '#6a5a94', 6, 100); if (d.aurora) towers(c, w, 330, 80, '#2c4a80', 7, 1, h); for (i = 0; i < 46; i++) A.tree(c, r() * w, 250 + i * 4, 26 + i * 0.4, 'pine', i + 1, d.aurora ? [34, 82, 98] : [70, 76, 122]); }
      if (f === 'sea' || f === 'bay' || f === 'ocean') {
        var hz = f === 'sea' ? 210 : 260, wc = f === 'sea' ? '#3f9fd0' : f === 'bay' ? '#c98494' : '#6a74b4'; if (f === 'sea') { A.ridge(c, w, h, 196, 30, '#a3cbd6', 9, 110); } if (f === 'bay') towers(c, w, hz + 2, 96, '#c98a9a', 12, 1, hz + 2);
        A.fill(c, 'water', wc, 0, hz, w, h - hz); R(c, 0, hz, w, h - hz, lg(c, 0, hz, 0, h, [[0, f === 'sea' ? 'rgba(210,245,255,.6)' : 'rgba(255,215,160,.65)'], [0.4, 'rgba(255,255,255,0)'], [1, 'rgba(10,40,90,.25)']])); if (f !== 'sea') for (i = 0; i < 46; i++) O(c, d.sun[0] + (r() - 0.5) * (14 + i * 1.6), hz + 3 + i * 3.4, 4 + r() * 16, 0.9 + r(), 'rgba(255,240,190,' + (0.75 - i * 0.012) + ')');
        if (f === 'bay') { [70, 300].forEach(function (x) { R(c, x - 4, 130, 3.4, 190, '#8f4a62'); R(c, x + 4, 130, 3.4, 190, '#743a54'); R(c, x - 4, 160, 11, 3, '#8f4a62'); R(c, x - 4, 134, 11, 3, '#8f4a62'); }); c.strokeStyle = '#9b5a70'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(-60, 230); c.quadraticCurveTo(10, 210, 72, 134); c.quadraticCurveTo(186, 300, 302, 134); c.quadraticCurveTo(360, 220, 440, 236); c.stroke(); for (i = 0; i < 42; i++) { var bx = i * 10 + 2, t = (bx - 72) / 230, by = bx < 72 ? 232 - (bx / 72) * 90 : bx > 302 ? 140 + (bx - 302) * 0.8 : 134 + 4 * 83 * t * (1 - t); R(c, bx, by, 0.8, 250 - by, 'rgba(130,70,95,.6)'); } R(c, 0, 248, w, 6, '#7d4560'); R(c, 0, 248, w, 1.4, '#ffc9a8'); }
        [[330, hz + 26, 0.6], [120, hz + 60, 0.9]].forEach(function (q, i) { c.save(); c.translate(q[0], q[1]); c.scale(q[2], q[2]); P(c, [[-16, 0], [18, 0], [12, 7], [-12, 7]], i ? '#f4f6f8' : '#c8443a'); P(c, [[0, -34], [0, -3], [20, -3]], '#fffdf6'); P(c, [[-2, -28], [-2, -3], [-15, -3]], '#ffd9b0'); c.restore(); });
        if (f === 'ocean') { P(c, [[300, hz + 1], [330, hz - 22], [352, hz - 30], [380, hz - 16], [420, hz - 26], [420, hz + 1]], '#6a5a94'); }
        if (f === 'sea') { P(c, [[350, 218], [372, 196], [420, 188], [420, 222]], '#7fb07a'); R(c, 374, 150, 12, 48, '#fff'); R(c, 374, 162, 12, 8, '#d9453a'); R(c, 374, 180, 12, 8, '#d9453a'); R(c, 372, 146, 16, 4, '#4a5866'); O(c, 380, 143, 5, 5, '#ffe28a'); P(c, [[373, 139], [380, 132], [387, 139]], '#d9453a'); }
      }
    }), d.hz, d.ha, 2);
  }
  function lamp(c, x, y, n) { R(c, x - 1.2, y - 46, 2.4, 46, '#46545f'); R(c, x - 3, y - 5, 6, 5, '#34404a'); L(c, [[x, y - 45], [x + 11, y - 45]], '#46545f', 2); O(c, x + 11, y - 43.6, 5, 2.4, '#fff3c4'); if (n) A.glow(c, x + 11, y - 40, 18, '#ffe08a', 0.7); }
  function car(c, x, y, col, d) { A.soft(c, x, y + 1, 22, 4, 0.5); c.save(); c.translate(x, y); c.scale(d, 1); E.rr(c, -19, -11, 38, 9, 3); c.fillStyle = lg(c, 0, -11, 0, -2, [[0, wh(col, 0.4)], [0.4, col], [1, sh(col, 0.6)]]); c.fill(); P(c, [[-12, -10.5], [-8, -17.5], [5, -17.5], [11, -10.5]], sh(col, 0.9)); P(c, [[-10, -11], [-7, -16.4], [-2, -16.4], [-2, -11]], '#cfeaf8'); P(c, [[-0.6, -11], [-0.6, -16.4], [4.4, -16.4], [8.8, -11]], '#9cc8de'); [-11, 11].forEach(function (q) { O(c, q, -2.4, 4, 4, '#1b2026'); O(c, q, -2.4, 1.9, 1.9, '#c3ccd4'); }); O(c, 18, -8, 1.4, 1.6, '#fff6c8'); c.restore(); }
  function shop(c, x, y, w, h, wall, aw, n) { R(c, x, y - h, w, h, lg(c, x, 0, x + w, 0, [[0, wh(wall, 0.25)], [1, sh(wall, 0.84)]])); R(c, x - 2, y - h - 3, w + 4, 5, wh(wall, 0.5)); R(c, x - 2, y - h + 2, w + 4, 1.4, 'rgba(20,20,40,.25)'); for (var i = 0; i < Math.floor(w / 20); i++) for (var j = y - h + 9; j < y - 40; j += 20) pane(c, x + 6 + i * 20, j, 10, 11, ['#dff3ff', '#7fb0d0', '#41708f'], n, '#fff'); R(c, x + 4, y - 22, w - 24, 18, n ? '#ffe2a0' : '#a9d3e8'); R(c, x + 4, y - 22, (w - 24) * 0.3, 18, 'rgba(255,255,255,.4)'); R(c, x + w - 16, y - 22, 11, 22, '#6a4630'); for (i = 0; i < w / 7; i++) { var cw = Math.min(7, w - i * 7); R(c, x + i * 7, y - 30, cw, 8, i % 2 ? '#fffaf0' : aw); O(c, x + i * 7 + cw / 2, y - 22, cw / 2, 2.4, i % 2 ? '#ece6da' : sh(aw, 0.86)); } }
  function palm(c, x, y, s) { c.lineCap = 'round'; c.strokeStyle = '#7d5a4a'; c.lineWidth = s * 0.08; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + s * 0.16, y - s * 0.5, x + s * 0.05, y - s * 0.92); c.stroke(); for (var i = 0; i < 9; i++) { var a = Math.PI + i / 8 * Math.PI, tx = x + s * 0.05 + Math.cos(a) * s * 0.5, ty = y - s * 0.92 + Math.sin(a) * s * 0.26 + s * 0.12; c.fillStyle = A.css(A.mul([62, 130, 92], 1.2 - i * 0.07)); c.beginPath(); c.moveTo(x + s * 0.05, y - s * 0.92); c.quadraticCurveTo((x + tx) / 2, ty - s * 0.3, tx, ty); c.quadraticCurveTo((x + tx) / 2 + 2, ty - s * 0.14, x + s * 0.05, y - s * 0.92); c.fill(); } }
  // 地上（建物の足もと＝y 150。建物といっしょに下がる）
  function nearLayer(d, k) {
    return A.layer(420, 262, function (c, w, h) {
      var i, f = d.near, n = d.night, G0 = 150, au = [[214, 120, 40], [226, 170, 52], [190, 78, 44]], tn = n ? [48, 92, 92] : null, road = f !== 'beach' && f !== 'river';
      // ブロックが横切る高さの家・店・木は別に描いて、空気の色であわくする
      A.put(c, haze(A.layer(420, G0 + 8, function (c) {
      if (f === 'town') { A.house(c, 38, G0, 66, '#c0503a'); A.house(c, 384, G0, 62, '#3f78b5'); }
      if (f === 'shop' || f === 'biz' || f === 'night') { var z = f === 'night' ? ['#5a5f9a', '#6a5a92'] : f === 'biz' ? ['#d9a48c', '#c98f98'] : ['#f0d9b4', '#d5dfe8']; shop(c, -8, G0, 82, 104, z[0], '#2f8fa8', n || d.eve); shop(c, 346, G0, 86, 86, z[1], '#d2503f', n || d.eve); }
      if (f === 'port') { [['#d86a4a', 0, 0], ['#3f8fc8', 38, 0], ['#e0a53a', 14, 1], ['#4fae74', 336, 0], ['#d86a4a', 376, 0], ['#3f8fc8', 352, 1]].forEach(function (q) { var y = G0 - 22 - q[2] * 22; R(c, q[1], y, 37, 21, lg(c, 0, y, 0, y + 21, [[0, wh(q[0], 0.25)], [1, sh(q[0], 0.72)]])); for (i = 1; i < 9; i++) R(c, q[1] + i * 4, y + 2, 1, 17, 'rgba(30,20,40,.25)'); }); }
      if (f === 'resort') { A.house(c, 40, G0, 74, '#7a4a5c', '#d9b0a4', { lit: 1 }); for (i = 0; i < 5; i++) A.tree(c, 340 + i * 18, G0 + (i % 2) * 3, 50 + (i % 3) * 14, 'pine', i + 2, [58, 92, 116]); }
      if (f === 'park') for (i = 0; i < 9; i++) A.tree(c, [10, 34, 62, 86, 330, 352, 378, 402, 420][i], G0 + i % 2 * 2, 58 + (i * 13) % 26, 'round', i + 4, au[i % 3]);
      if (f === 'town' || f === 'shop' || f === 'biz') [84, 336].concat(f === 'town' ? [8, 344, 416] : []).forEach(function (x, i) { A.tree(c, x, G0 + 1, 44 + i * 3, 'round', i + 6, d.eve ? [116, 124, 66] : tn); });
      if (f === 'river') { [18, 52, 86, 336, 372, 408].forEach(function (x, i) { A.tree(c, x, G0 + 1, 52 + (i * 11) % 18, 'round', i + 3, [92, 164, 72]); }); }
      if (f === 'beach') [[34, 92], [74, 72], [352, 84], [396, 100]].forEach(function (q) { palm(c, q[0], G0 + 4, q[1]); });
      }), d.hz, d.ha - 0.06, 1.5), 0, 0);
      // 地面
      if (f === 'beach') { A.fill(c, 'sand', '#e9c79c', 0, G0, w, h - G0); A.mottle(c, 0, G0, w, h - G0, 4, 0.18, 60); [[60, '#ff6f61'], [352, '#37a6c4']].forEach(function (q) { R(c, q[0] - 1, G0 + 26, 2, 30, '#f6f0e4'); for (i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#fff6ea' : q[1]; c.beginPath(); c.moveTo(q[0], G0 + 12); c.lineTo(q[0] - 27 + i * 9, G0 + 30 - Math.sin(i / 6 * 3.14) * 2); c.lineTo(q[0] - 18 + i * 9, G0 + 30 - Math.sin((i + 1) / 6 * 3.14) * 2); c.fill(); } A.soft(c, q[0] + 8, G0 + 57, 28, 6, 0.4); }); P(c, [[186, G0], [234, G0], [262, h], [158, h]], '#c99e72'); for (i = 0; i < 9; i++) R(c, 184 - i * 3, G0 + 4 + i * 12, 52 + i * 6, 1.6, 'rgba(90,55,30,.4)'); }
      else {
        A.fill(c, f === 'park' || f === 'river' || f === 'resort' ? 'grass' : 'concrete', f === 'resort' ? '#6a8a86' : f === 'park' ? '#a8b45c' : f === 'river' ? '#8fc865' : n ? '#7b80a8' : d.eve ? '#d3b3a4' : '#cfcac0', 0, G0, w, 26); R(c, 70, G0, 280, 14, n ? '#9a9cc0' : '#dcd6ca'); for (i = 0; i < 14; i++) R(c, 70 + i * 20, G0, 0.9, 14, 'rgba(40,40,60,.25)'); R(c, 70, G0 + 13, 280, 1.6, 'rgba(40,40,60,.3)');
        if (road) { R(c, 0, G0 + 26, w, 8, n ? '#a9abc9' : '#e4e0d6'); R(c, 0, G0 + 31, w, 2, 'rgba(20,20,40,.4)'); A.fill(c, 'asphalt', n ? '#474b78' : d.eve ? '#77697a' : '#6d7680', 0, G0 + 33, w, 60); for (i = 0; i < 9; i++) R(c, 6 + i * 50, G0 + 61, 26, 3, n ? '#ffe08a' : '#fff'); R(c, 0, G0 + 93, w, 4, n ? '#a9abc9' : '#e4e0d6'); A.fill(c, 'concrete', n ? '#7b80a8' : d.eve ? '#c9a99c' : '#c6c1b7', 0, G0 + 97, w, 20); }
        else { R(c, 0, G0 + 26, w, 7, '#e7dfcc'); R(c, 0, G0 + 33, w, 9, '#a9a08c'); for (i = 0; i < 30; i++) R(c, i * 15, G0 + 33, 1, 9, 'rgba(40,40,60,.25)'); A.fill(c, 'water', '#4fb0dc', 0, G0 + 42, w, h - G0 - 42 + 9); R(c, 0, G0 + 42, w, 14, lg(c, 0, G0 + 42, 0, G0 + 56, [[0, 'rgba(20,50,80,.4)'], [1, 'rgba(20,50,80,0)']])); }
      }
      R(c, 0, G0, w, 7, lg(c, 0, G0, 0, G0 + 7, [[0, 'rgba(20,20,50,.28)'], [1, 'rgba(20,20,50,0)']]));
      // 足もとの低い植えこみ（いちばん下に来るブロックより低いので、ここだけくっきり描く）
      if (f !== 'beach') [6, 28, 50, 70, 350, 371, 393, 415].forEach(function (x, i) { A.bush(c, x, G0 + 3, 25 + i % 3 * 3, i + 3, f === 'park' ? au[i % 3] : n ? [62, 104, 112] : d.eve ? [108, 130, 74] : [86, 158, 70]); if (!n) for (var j = 0; j < 4; j++) O(c, x - 8 + j * 5, G0 - 4 - (j * 7 + i * 3) % 9, 1.5, 1.5, ['#fff', '#ffd6e0', '#fff0a8'][(i + j) % 3]); });
      // 工事のさく・車・人・街灯
      if (f !== 'beach' && f !== 'river') [[42, '#e2574a', 1, 50], [362, '#3f7fd0', -1, 78], [250, '#f2b63a', -1, 80]].forEach(function (q) { car(c, q[0], G0 + q[3], q[1], q[2]); });
      if (f === 'river') [[90, '#f4f6f8'], [330, '#e2574a']].forEach(function (q) { P(c, [[q[0] - 26, G0 + 66], [q[0] + 28, G0 + 66], [q[0] + 20, G0 + 76], [q[0] - 20, G0 + 76]], q[1]); R(c, q[0] - 12, G0 + 57, 20, 9, '#d9e8f2'); R(c, q[0] - 26, G0 + 66, 54, 1.6, '#8a5a34'); O(c, q[0], G0 + 78, 28, 3, 'rgba(20,60,100,.3)'); });
      [[92, '#e8590c', '#ffd43b'], [330, '#2b9a66', '#ffd43b'], [22, '#7a4fd0'], [398, '#e64980']].forEach(function (q, i) { A.person(c, q[0], G0 + 14 + (i > 1 ? 7 : 0), 22, { shirt: q[1], hat: q[2], dir: i % 2 ? -1 : 1 }); });
      [56, 388].forEach(function (x) { for (i = 0; i < 1; i++) { var q = x + (x < 200 ? -i : i) * 26 - 12; R(c, q + 2, G0 + 2, 2, 13, '#5c6670'); R(c, q + 20, G0 + 2, 2, 13, '#5c6670'); R(c, q, G0 + 3, 24, 6, '#fff8ea'); for (var j = 0; j < 4; j++) P(c, [[q + j * 6, G0 + 9], [q + j * 6 + 3, G0 + 3], [q + j * 6 + 6, G0 + 3], [q + j * 6 + 3, G0 + 9]], '#ee8a5e'); } });
      if (f !== 'beach' && f !== 'town') { lamp(c, 84, G0 + 24, n || d.eve); c.save(); c.translate(420, 0); c.scale(-1, 1); lamp(c, 84, G0 + 24, n || d.eve); c.restore(); }
    });
  }
  // 雲：[x, 高さ, 大きさ, 流れる速さ]。文字（y 220）と流れるブロック（y 350 から下）には重ならない高い所だけ
  var CLOUDS = [[60, 146, 34, 5], [330, 158, 40, 7], [200, 134, 28, 4]];
  function cloudSpr(d, k) { return A.spr('stack_c' + (d.night ? k : d.eve ? 'e' : 'd'), 190, 120, function (c) { if (!d.night && !d.eve) return A.cloud(c, -6, 6, 80, 1); A.cloud(c, -6, 6, 80, 1, 'dark'); c.globalCompositeOperation = 'source-atop'; var t = d.eve ? ['#fff0d8', '#f2a08c'] : k === 8 ? ['#ffe0d4', '#9a7ab8'] : ['#c9cdf4', '#6a70b8']; R(c, -95, -60, 190, 120, lg(c, 0, -34, 0, 34, [[0, t[0]], [1, t[1]]])); A.glow(c, -20, -24, 44, '#ffffff', 0.35); }, 1.4); }
  // クレーン：腕（ジブ）・台車・フック
  function jibSpr() { return A.spr('stack_jib', 460, 22, function (c) { var x, y = '#f2b21c'; for (x = -230; x < 230; x += 20) { L(c, [[x, 7], [x + 10, -7]], sh(y, 0.75), 2.2); L(c, [[x + 10, -7], [x + 20, 7]], y, 2.2); } R(c, -230, -9, 460, 3.6, lg(c, 0, -9, 0, -5, [[0, '#ffe58f'], [1, y]])); R(c, -230, 5, 460, 4.4, lg(c, 0, 5, 0, 10, [[0, y], [1, sh(y, 0.6)]])); }); }
  function hookSpr() { return A.spr('stack_hook', 34, 44, function (c) { c.lineCap = 'round'; A.block(c, -10, -20, 20, 17, 3, '#f2b21c', 'gloss'); P(c, [[-10, -8], [-4, -14], [0, -14], [-6, -8]], '#2a2d33'); P(c, [[0, -8], [6, -14], [10, -14], [4, -8]], '#2a2d33'); [-5, 5].forEach(function (x) { O(c, x, -19, 3, 3, '#66737e'); O(c, x, -19, 1.2, 1.2, '#e8eef3'); }); R(c, -2, -4, 4, 6, '#8895a0'); c.strokeStyle = '#4a5661'; c.lineWidth = 5; c.beginPath(); c.moveTo(0, 1); c.lineTo(0, 4); c.arc(0, 9, 5.4, -1.5, 2.8); c.stroke(); c.strokeStyle = '#b9c5cf'; c.lineWidth = 2; c.stroke(); }); }
  function trolleySpr() { return A.spr('stack_trol', 40, 22, function (c) { A.block(c, -16, -7, 32, 11, 2, '#c9402f', 'gloss'); [-10, 10].forEach(function (x) { O(c, x, -7, 3.4, 3.4, '#2b333b'); O(c, x, -7, 1.4, 1.4, '#dfe6ec'); }); R(c, -5, 3, 10, 5, '#46525d'); }); }
  function dustSpr() { return A.spr('stack_dust', 60, 40, function (c) { [[-14, 4, 11], [0, -2, 14], [13, 4, 11], [-4, 9, 11], [7, 9, 10]].forEach(function (q) { var g = c.createRadialGradient(q[0], q[1], 1, q[0], q[1], q[2]); g.addColorStop(0, 'rgba(240,230,212,.85)'); g.addColorStop(1, 'rgba(225,212,195,0)'); c.fillStyle = g; c.fillRect(-30, -20, 60, 40); }); }, 1.5); }

  E.run({
    id: 'stack', emoji: '🏗️', STAGES: 10,
    name: { ja: 'タワースタック', en: 'Tower Stack' },
    howto: { ja: '左右に動く階を、タップ（スペースキー）で落としてビルを積み上げよう。はみ出した分は切れて落ちます。<br>細く積めてしまったら、右上の「やり直す」でハートを1つ払って直前の1段をやり直せます。<br>マンション・デパート・オフィスビル・ホテル・電波塔を建てて、全10ステージ！', en: 'Tap (or Space) to drop each sliding floor and build your tower. Anything hanging over is sliced off.<br>Landed a thin floor? Tap UNDO (top right) to spend a heart and retry that floor.<br>Build an apartment, a department store, an office tower, a hotel and a radio tower — 10 stages in all!' },
    tapStart: true, look: { hud: 'light' },
    newItems: function (E) {
      var k = E.stage, out = [], box = function (col) { return function (c, x, y) { A.block(c, x - 14, y - 8, 28, 16, 2, col); }; };
      if (k === 2) out.push({ text: T({ ja: 'やり直す：♥1つで直前の1段をやり直し', en: 'UNDO: spend a ♥ to retry the last floor' }), icon: function (c, x, y) { E.drawHeart(c, x, y + 3, 22, true); } }, { text: T({ ja: 'ワイド：置くと幅が少し戻る', en: 'Wide floor: regains some width' }), icon: box('#69db7c') });
      if (k === 3) out.push({ text: T({ ja: '同じ側から続けて来ることもある！', en: 'Floors may come from the same side!' }), icon: function (c, x, y) { c.fillStyle = '#2f7de1'; c.beginPath(); c.moveTo(x - 12, y); c.lineTo(x - 2, y - 7); c.lineTo(x - 2, y + 7); c.fill(); c.beginPath(); c.moveTo(x + 2, y); c.lineTo(x + 12, y - 7); c.lineTo(x + 12, y + 7); c.fill(); } }, { text: T({ ja: 'ゴールド：ぴったり置くと大ボーナス', en: 'Gold floor: a PERFECT drop pays big' }), icon: box('#ffd43b') });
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
    /* ---- 建物の描き方（窓は画面の位置にそろえるので、切れた階でも窓の列がまっすぐ並ぶ） ---- */
    drawFloor: function (c, E, x, y, w, ti, i, lit, gold, flash) {
      slab(c, facade(ti, i, lit, gold), x, y, w, ti, gold);
      if (ti === 4 && lit && i % 5 === 0) [x + 5, x + w - 5].forEach(function (q) { A.glow(c, q, y + 5, 11, '#ff4d4d', 0.8); O(c, q, y + 5, 2.6, 2.6, '#ffd0c8'); });
      if (flash > 0) { c.fillStyle = 'rgba(255,255,255,' + Math.min(0.8, flash) + ')'; c.fillRect(x, y, w, FH); }
    },
    // 1階：入り口
    drawLobby: function (c, E, f, y, ti) { A.soft(c, f.x + f.w / 2 + 8, y + FH + 3, f.w * 0.66, 9, 0.55); A.stamp(c, lobbySpr(ti, f.w), f.x + f.w / 2, y + FH / 2 + 4); },
    // 完成したときの屋上の飾り
    drawRoof: function (c, E, f, y, ti) {
      var cx = f.x + f.w / 2, d = LOOK[look(ti)], on = Math.sin(E.t * (ti === 4 ? 5 : 4)) > 0;
      if (ti !== 4) { R(c, f.x, y - 3, f.w, 4, d.slab); R(c, f.x, y - 3, f.w, 1.2, 'rgba(255,255,255,.7)'); }
      A.stamp(c, roofSpr(ti), cx, y);
      if (ti === 2 || ti === 4) { var ly = y - (ti === 2 ? 43 : 74), r = ti === 2 ? 3.4 : 5; A.glow(c, cx - (ti === 2 ? 2 : 0), ly, r * 5, on ? '#ff4d4d' : ti === 4 ? '#ffd43b' : '#ff4d4d', on ? 0.95 : ti === 4 ? 0.95 : 0.3); O(c, cx - (ti === 2 ? 2 : 0), ly, r, r, on ? '#ff6a5a' : ti === 4 ? '#ffe27a' : '#8a2a26'); }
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
      var s = this, k = E.stage || 1, ti = themeIdx(k), d = SCENE[(k - 1) % 10], W = E.W, H = E.H, i, x, y;
      if (s._k !== k) { s._k = k; s._sky = s._far = s._near = null; s._sky = skyLayer(d, k); s._far = farLayer(d, k); s._near = nearLayer(d, k); s._hook = null; }
      var cam = s.tower ? s.cam : 0, gy = BASE_Y + FH + cam;
      // 空 → 雲 → 遠くの景色 → 地上。のぼるほど下がり方がちがう
      A.put(c, s._sky, 0, H - SKYH + Math.min(SKYH - H, cam * 0.62));
      var cs = cloudSpr(d, k); for (i = 0; i < CLOUDS.length; i++) { var q = CLOUDS[i]; x = ((q[0] + E.t * q[3]) % (W + 190) + W + 190) % (W + 190) - 95; A.stamp(c, cs, x, q[1] + cam * 0.2, q[2] / 80, 0, d.night ? 0.3 : 0.55); }
      if (!d.night) { c.strokeStyle = d.eve ? 'rgba(90,50,90,.35)' : 'rgba(60,80,110,.35)'; c.lineWidth = 1.3; for (i = 0; i < 4; i++) { x = ((E.t * 14 + i * 24) % 520) - 50; y = 268 + (i % 2) * 12 - i * 4 + cam * 0.2; var wg = 3 + 2 * Math.sin(E.t * 7 + i); c.beginPath(); c.moveTo(x - 6, y - wg); c.quadraticCurveTo(x - 2, y - wg * 0.6, x, y); c.quadraticCurveTo(x + 2, y - wg * 0.6, x + 6, y - wg); c.stroke(); } }
      A.put(c, s._far, 0, FARY + cam * 0.42);
      if (gy - 150 < H) A.put(c, s._near, 0, gy - 150);
      if (!s.tower) return;
      // ゴールの高さ
      var goalY = BASE_Y - s.goal * FH + cam;
      if (goalY > E.HUD_H - 10 && goalY < E.H && !s.done) {
        c.setLineDash([10, 8]); c.strokeStyle = 'rgba(30,24,60,.7)'; c.lineWidth = 6; c.beginPath(); c.moveTo(0, goalY); c.lineTo(E.W, goalY); c.stroke(); c.strokeStyle = '#ffe14d'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(0, goalY); c.lineTo(E.W, goalY); c.stroke(); c.setLineDash([]);
        E.outlined(c, 'GOAL', 12, goalY - 12, 14, '#ffe066', 'left');
      }
      if (s.done) s.lightT += 1 / 60;
      var litN = s.done ? Math.floor(s.lightT * 30) : -1;
      // 積んだ塔のふちどり（昼は濃い線、夜は明るい線）。先に全部ぬってから階を重ねるので、外側だけに残る
      s.tower.forEach(function (f, i) { var y = BASE_Y - i * FH + cam; if (y > E.HUD_H - FH && y < E.H) R(c, f.x - 1.5, y - 1.5, f.w + 3, FH + (i ? 3 : 1.5), d.night ? '#ffeccb' : EDGE); });
      s.tower.forEach(function (f, i) {
        var y = BASE_Y - i * FH + cam; if (y < E.HUD_H - FH - 80 || y > E.H) return;
        if (i === 0) s.drawLobby(c, E, f, y, ti); else s.drawFloor(c, E, f.x, y, f.w, ti, i, ti >= 3 || i <= litN, f.gold, f.flash);
        if (i && f.flash > 0 && !s.done) { var q = 1 - Math.min(1, f.flash); [-1, 1].forEach(function (e) { A.stamp(c, dustSpr(), (e < 0 ? f.x : f.x + f.w) + e * (6 + q * 18), y + FH - 4 - q * 5, 0.5 + q * 0.7, 0, Math.min(1, f.flash * 1.6)); }); }
        if (s.done && i === s.tower.length - 1 && litN >= i) s.drawRoof(c, E, f, y, ti);
      });
      // 外れた階・切れて落ちる分：積まれていないので無地のまま。切り口だけ割れ目を付ける
      if (s.cur) s._gold = s.cur.spec.special === 'gold'; s.chips.forEach(function (ch) { if (ch._g === undefined) ch._g = !!s._gold; });
      s.chips.forEach(function (ch) { if (ch.dead && E.death && E.death.blown) return; c.save(); c.translate(ch.x + ch.w / 2, ch.y + cam + FH / 2); c.rotate(ch.rot); plain(c, -ch.w / 2, -FH / 2, ch.w, ch.th, ch._g); if (!ch.dead && ch.vr) { c.scale(ch.vr > 0 ? 1 : -1, 1); A.stamp(c, A.spr('stack_cut', 16, FH + 4, function (g) { P(g, [[0, -15], [5, -15], [2, -9], [6, -4], [2, 2], [5, 8], [1, 15], [0, 15]], '#8d857c'); P(g, [[0, -15], [3, -15], [0.6, -8], [3.4, -3], [0.6, 3], [2.6, 9], [0, 15]], '#d9d2c6'); }), -ch.w / 2 + 1, 0); } c.restore(); });
      var hk = s._hook || (s._hook = { x: W / 2, y: 330 }), JY = E.HUD_H + 14;
      if (s.cur) {
        var b = s.cur, top = s.top(), sp = b.spec, bx = b.x + b.w / 2; y = BASE_Y - s.tower.length * FH + cam; hk.x = bx; hk.y = y - 40;
        c.fillStyle = d.night ? 'rgba(255,255,255,.24)' : 'rgba(255,255,255,.62)'; c.fillRect(top.x, y, top.w, FH); c.strokeStyle = d.night ? 'rgba(255,255,255,.85)' : 'rgba(27,40,80,.62)'; c.lineWidth = 1.5; c.setLineDash([5, 4]); c.strokeRect(top.x + 0.75, y + 0.75, top.w - 1.5, FH - 1.5); c.setLineDash([]);
        var a = Math.min(b.w * 0.42, 74); [-a, -a * 0.36, a * 0.36, a].forEach(function (q) { L(c, [[bx, y - 26], [bx + q, y]], d.night ? 'rgba(214,222,246,.85)' : 'rgba(28,36,48,.9)', 1.6); }); [-a, a].forEach(function (q) { R(c, bx + q - 3, y - 4, 6, 5, '#5c6873'); });
        // 動いている間は無地の箱（窓などの絵は、止めて積んだときに付く）
        if (d.night) R(c, b.x - 3, y - 3, b.w + 6, FH + 6, 'rgba(255,240,214,.95)'); plain(c, b.x, y, b.w, ti, sp.special === 'gold');
        var ec = sp.special === 'gold' ? '#ffe14d' : sp.special === 'wide' ? '#4dea7e' : sp.speed > 1 ? '#ff4b4b' : null;
        if (ec) { c.strokeStyle = EDGE; c.lineWidth = 6; c.strokeRect(b.x - 2, y - 2, b.w + 4, FH + 4); c.globalAlpha = 0.78 + 0.22 * Math.sin(E.t * 10); c.strokeStyle = ec; c.lineWidth = 3; c.strokeRect(b.x - 2, y - 2, b.w + 4, FH + 4); c.globalAlpha = 1; }
      }
      if (s.done) return; // 完成したらクレーンは引きあげる
      L(c, [[hk.x - 4, JY], [hk.x - 4, hk.y - 6]], d.night ? 'rgba(200,210,240,.7)' : 'rgba(28,36,48,.85)', 1.3); L(c, [[hk.x + 4, JY], [hk.x + 4, hk.y - 6]], d.night ? 'rgba(200,210,240,.7)' : 'rgba(28,36,48,.85)', 1.3); A.stamp(c, hookSpr(), hk.x, hk.y + 6);
      A.stamp(c, jibSpr(), W / 2, JY - 6); A.stamp(c, trolleySpr(), hk.x, JY + 5);
      if (s.cur && s.cur.spec.move === 'feint' && !s.cur.feinted) E.outlined(c, '!?', s.cur.x + s.cur.w / 2, BASE_Y - s.tower.length * FH + cam - 12, 14, '#ffa94d');
      if (E.state === 'play' || E.state === 'intro') {
        // やり直しボタン（左上の NEXT 予告はオーナー判断で廃止）
        if (k >= 2) {
          var kb = s.undoBox(E), ok = s.canUndo(E), big = ok && s.undo.lost >= 0.3, glow = big ? 0.5 + 0.5 * Math.sin(E.t * 8) : 0;
          A.stamp(c, A.spr('stack_undo' + (ok ? 1 : 0), 102, 66, function (g) { E.rr(g, -47, -26, 94, 56, 9); g.fillStyle = 'rgba(10,20,40,.4)'; g.fill(); E.rr(g, -46, -27, 92, 54, 9); g.fillStyle = lg(g, 0, -28, 0, 28, ok ? [[0, '#3f97f5'], [1, '#1c5cc0']] : [[0, '#7489a3'], [1, '#54677f']]); g.fill(); g.strokeStyle = ok ? '#fff' : 'rgba(255,255,255,.55)'; g.lineWidth = ok ? 2.4 : 1.6; g.stroke(); }), kb.x + kb.w / 2, kb.y + 30, 1, 0, ok ? 1 : 0.8);
          c.globalAlpha = ok ? 1 : 0.62;
          if (big) { c.strokeStyle = 'rgba(165,226,255,' + (0.5 + 0.5 * glow) + ')'; c.lineWidth = 4; E.rr(c, kb.x, kb.y + 2, kb.w, 56, 9); c.stroke(); }
          E.outlined(c, T({ ja: '↶ やり直す', en: '↶ UNDO' }), kb.x + kb.w / 2, kb.y + 22, 15, '#fff');
          E.drawHeart(c, kb.x + kb.w / 2 - 14, kb.y + 48, 24, true); E.outlined(c, '-1', kb.x + kb.w / 2 + 14, kb.y + 45, 17, '#ffa8a8');
          c.globalAlpha = 1;
          if (big) E.outlined(c, T({ ja: '細くなった！やり直す？', en: 'Too thin? Undo?' }), kb.x + kb.w / 2 - 20, kb.y + 76, 12, '#a5d8ff');
          if (s.undo && s.lives <= 1 && !s.done) E.outlined(c, T({ ja: '♥が1つの時は使えない', en: 'Needs 2+ hearts' }), kb.x + kb.w / 2 - 20, kb.y + 76, 11, '#e8eef3');
        }
        if (s.perfectRun > 1) E.outlined(c, 'PERFECT ×' + (1 + Math.min(10, s.perfectRun - 1) * 0.5).toFixed(1), E.W / 2, E.HUD_H + 86, 16, '#ffe066');
        if (s.tower.length === 1 && s.cur && E.state === 'play') E.outlined(c, T({ ja: '画面のどこでもタップで落とす', en: 'Tap anywhere to drop' }), E.W / 2, E.HUD_H + 120, 16, '#fff');
      }
    }
  });
})();
