/* スターブラスター：指で機体を動かして（指を置いた場所から動かした分だけ動くので、指で機体が隠れない）、
   自動で撃つ弾で敵を倒す。決まった数を倒すとボスが登場、ボスを倒すとステージクリア。全10ステージ。
   武器（アイテムで切り替え）：バルカン・スプレッド（扇形）・レーザー（貫通ビーム）・ホーミング（追尾ミサイル）。P で強化（3段階）。
   ボスは2ステージごとに入れ替わる5体（弱い順）：ドローン → クラブ → スパイラル → バトルシップ → ダークスター */
(function () {
  var T = function (o) { return E.T(o); };
  var SHIP_Y = 540, SHIP_SPEED = 430; // 自機の最高速度（px/秒）
  var ITEM_COL = { power: '#ff922b', shield: '#4dabf7', bomb: '#fa5252', spread: '#ffa94d', laser: '#3bc9db', homing: '#f783ac' };
  var WEAPONS = {
    vulcan: { ja: 'バルカン', en: 'Vulcan', col: '#ffe066' },
    spread: { ja: 'スプレッド', en: 'Spread', col: '#ffa94d' },
    laser: { ja: 'レーザー', en: 'Laser', col: '#3bc9db' },
    homing: { ja: 'ホーミング', en: 'Homing', col: '#f783ac' }
  };
  var WEAPON_FROM = { spread: 1, laser: 3, homing: 5 };
  var BOSSES = [
    { name: { ja: 'ドローン', en: 'DRONE' } }, { name: { ja: 'クラブ', en: 'CRAB' } }, { name: { ja: 'スパイラル', en: 'SPIRAL' } },
    { name: { ja: 'バトルシップ', en: 'BATTLESHIP' } }, { name: { ja: 'ダークスター', en: 'DARK STAR' } }
  ];

  /* ==== 絵（見た目だけ。ゲームの論理には関係しない） ==== */
  var W2 = [255, 255, 255];
  function P(c, p) { c.beginPath(); for (var i = 0; i < p.length; i += 2) c[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]); c.closePath(); }
  function flip(p) { return p.map(function (v, i) { return i % 2 ? v : -v; }); }
  function lin(c, x0, y0, x1, y1, st) { var g = c.createLinearGradient(x0, y0, x1, y1); st.forEach(function (s) { g.addColorStop(s[0], s[1]); }); return g; }
  function rad(c, x, y, r, st, fx, fy) { var g = c.createRadialGradient(fx === undefined ? x : fx, fy === undefined ? y : fy, 0, x, y, r); st.forEach(function (s) { g.addColorStop(s[0], s[1]); }); return g; }
  // 金属の板：左上が明るく右下が暗い。暗いふち＋内側の光るふち。k は板ごとの明るさ
  function plate(c, p, col, k) {
    var b = A.mul(A.hex(col), k || 1), x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; p.forEach(function (v, i) { if (i % 2) { y0 = Math.min(y0, v); y1 = Math.max(y1, v); } else { x0 = Math.min(x0, v); x1 = Math.max(x1, v); } });
    c.lineJoin = 'round'; P(c, p); c.fillStyle = lin(c, x0, y0, x0 + (x1 - x0) * 0.75, y1, [[0, A.css(A.mix(b, W2, 0.62))], [0.3, A.css(A.mul(b, 1.1))], [0.42, A.css(A.mix(b, W2, 0.34))], [0.72, A.css(A.mul(b, 0.88))], [1, A.css(A.mul(b, 0.62))]]); c.fill();
    c.save(); c.clip(); c.translate(0.8, 0.9); P(c, p); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.1; c.stroke(); c.restore(); P(c, p); c.strokeStyle = 'rgba(10,16,34,.85)'; c.lineWidth = 1; c.stroke();
  }
  function both(c, p, col, k) { plate(c, p, col, k); plate(c, flip(p), col, (k || 1) * 0.9); }
  // パネルの継ぎ目（暗い線のすぐ横に明るい線）
  function seam(c, x0, y0, x1, y1) { c.lineWidth = 0.7; c.strokeStyle = 'rgba(8,14,30,.6)'; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.28)'; c.beginPath(); c.moveTo(x0 + 0.7, y0 + 0.7); c.lineTo(x1 + 0.7, y1 + 0.7); c.stroke(); }
  function glass(c, x, y, rx, ry, col) { var b = A.hex(col); c.beginPath(); c.ellipse(x, y, rx + 1.1, ry + 1.1, 0, 0, 6.283); c.fillStyle = '#141c30'; c.fill(); c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 6.283); c.fillStyle = lin(c, x - rx, y - ry, x + rx * 0.6, y + ry, [[0, A.css(A.mix(b, W2, 0.75))], [0.4, A.css(b)], [1, A.css(A.mul(b, 0.34))]]); c.fill(); c.fillStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.ellipse(x - rx * 0.32, y - ry * 0.42, rx * 0.26, ry * 0.26, -0.3, 0, 6.283); c.fill(); }
  function lamp(c, x, y, r, col) { var b = A.hex(col); c.fillStyle = rad(c, x, y, r * 3, [[0, A.css(b, 0.75)], [0.4, A.css(b, 0.28)], [1, A.css(b, 0)]]); c.fillRect(x - r * 3, y - r * 3, r * 6, r * 6); c.fillStyle = A.css(A.mix(b, W2, 0.45)); c.beginPath(); c.arc(x, y, r, 0, 6.283); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x - r * 0.2, y - r * 0.2, r * 0.45, 0, 6.283); c.fill(); }
  function bolts(c, p) { for (var i = 0; i < p.length; i += 2) { c.fillStyle = 'rgba(8,14,30,.6)'; c.beginPath(); c.arc(p[i] + 0.3, p[i + 1] + 0.4, 1.1, 0, 6.283); c.fill(); c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.arc(p[i] - 0.1, p[i + 1] - 0.1, 0.7, 0, 6.283); c.fill(); } }
  function pipe(c, x, y, w, h, col) { var b = A.hex(col); c.fillStyle = lin(c, x, 0, x + w, 0, [[0, A.css(A.mul(b, 0.7))], [0.3, A.css(A.mix(b, W2, 0.55))], [0.6, A.css(b)], [1, A.css(A.mul(b, 0.4))]]); c.fillRect(x, y, w, h); c.strokeStyle = 'rgba(8,14,30,.75)'; c.lineWidth = 0.8; c.strokeRect(x, y, w, h); }
  // 作り置きの絵。撃たれた時は白く光った版を使う
  function S(key, w, h, fn, hit) { return A.spr('stb_' + key + (hit ? '_h' : ''), w, h, hit ? function (c) { fn(c); c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(255,255,255,.72)'; c.fillRect(-w / 2, -h / 2, w, h); } : fn, 3); }
  // 後ろへのびる炎（下向き。真ん中が根もと）
  function flame(key, col) { var b = A.hex(col); return S('fl' + key, 24, 60, function (c) { [[8, 28, 0.35], [5.4, 21, 0.75], [2.8, 13, 1]].forEach(function (q, i) { c.fillStyle = lin(c, 0, 0, 0, q[1], [[0, A.css(A.mix(b, W2, i * 0.48), q[2])], [0.5, A.css(A.mix(b, W2, i * 0.3), q[2] * 0.7)], [1, A.css(b, 0)]]); c.beginPath(); c.moveTo(-q[0], 0); c.quadraticCurveTo(-q[0] * 0.8, q[1] * 0.55, 0, q[1]); c.quadraticCurveTo(q[0] * 0.8, q[1] * 0.55, q[0], 0); c.quadraticCurveTo(0, -q[0] * 0.9, -q[0], 0); c.fill(); }); }); }
  function drawFlame(c, key, col, x, y, w, h, up) { var s = flame(key, col); c.save(); c.translate(x, y); c.scale(w, up ? -h : h); c.drawImage(s, -12, -30, 24, 60); c.restore(); }
  // 横に明るさが変わる光の帯（縦に引きのばして使う）
  function strip(key, st) { return A.spr('stb_st' + key, 64, 2, function (c) { c.fillStyle = lin(c, -32, 0, 32, 0, st); c.fillRect(-32, -1, 64, 2); }, 2); }

  /* ---- 敵 ---- */
  var FOE_ART = {
    dart: function (c) {
      both(c, [-3, -9, -13, -12, -9, 0, -3, 9], '#7f8ba6'); both(c, [-4, -8, -12.4, -11.4, -9.6, -4, -4, 0], '#ff5f97'); seam(c, -9, -8, -5, 4); seam(c, 9, -8, 5, 4);
      plate(c, [0, 16, 4.6, 2, 4, -8, 0, -11, -4, -8, -4.6, 2], '#e23f7c'); glass(c, 0, 1.5, 2.3, 4.6, '#8fe9ff'); lamp(c, -11.6, -10.6, 1.1, '#ffd0e2'); lamp(c, 11.6, -10.6, 1.1, '#ffd0e2');
    },
    wave: function (c) {
      A.ball(c, 0, 0, 15, '#8d93b8', 'metal'); c.strokeStyle = 'rgba(10,16,34,.85)'; c.lineWidth = 1; c.beginPath(); c.arc(0, 0, 15, 0, 6.283); c.stroke();
      c.strokeStyle = '#9a75ff'; c.lineWidth = 3.4; c.beginPath(); c.arc(0, 0, 11.6, 0, 6.283); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 0.8; c.beginPath(); c.arc(0, 0, 13, 3.3, 5.3); c.stroke();
      for (var i = 0; i < 8; i++) { var a = i / 8 * 6.283 + 0.39; lamp(c, Math.cos(a) * 11.6, Math.sin(a) * 11.6, 1, '#efe4ff'); seam(c, Math.cos(a + 0.39) * 8, Math.sin(a + 0.39) * 8, Math.cos(a + 0.39) * 14.4, Math.sin(a + 0.39) * 14.4); }
      A.ball(c, 0, 0, 8, '#6f3ff0', 'glass'); c.fillStyle = '#2b1050'; c.beginPath(); c.arc(0.6, 1.6, 3.4, 0, 6.283); c.fill(); lamp(c, 0.6, 1.6, 1.3, '#ff7ad9');
    },
    gunner: function (c) {
      pipe(c, -3, 2, 6, 13, '#8892aa'); pipe(c, -4, 11, 8, 4.6, '#5a647c'); c.fillStyle = '#ff6a3c'; c.fillRect(-1.6, 13.4, 3.2, 2);
      both(c, [-8, -9, -16, -6, -16, 6, -9, 9, -7, 4], '#ff9a2e'); both(c, [-16, -4, -14, -4, -14, 5, -16, 5], '#5d6881'); plate(c, [-9, -10, 9, -10, 10, 3, 5, 9, -5, 9, -10, 3], '#8e99b4'); plate(c, [-6, -9, 6, -9, 7, -5, -7, -5], '#ff8a1e');
      seam(c, -8, 4, 8, 4); glass(c, 0, 0, 4.4, 3.4, '#ffd36a'); bolts(c, [-12, -4, 12, -4, -12, 3, 12, 3]);
    },
    zig: function (c) {
      both(c, [0, -16, -16, 0, 0, 0], '#35d8a6', 1.05); both(c, [0, 16, -16, 0, 0, 0], '#1fa583'); both(c, [-16, 0, -8, -3.6, -6, 0, -8, 3.6], '#d8e4ee');
      plate(c, [0, -10, 7, 0, 0, 10, -7, 0], '#5b6a86'); seam(c, 0, -15, 0, -10); seam(c, 0, 10, 0, 15); lamp(c, 0, 0, 2.7, '#8dffdc');
    },
    tank: function (c) {
      both(c, [-22, -18, -15, -20, -15, 20, -22, 18], '#454e62'); for (var i = 0; i < 7; i++) { c.fillStyle = 'rgba(210,222,240,.35)'; c.fillRect(-21, -16 + i * 5, 5.4, 1.5); c.fillRect(15.6, -16 + i * 5, 5.4, 1.5); }
      plate(c, [-15, -20, 15, -20, 17, -12, 17, 12, 12, 20, -12, 20, -17, 12, -17, -12], '#9aa6ba'); plate(c, [-11, -15, 11, -15, 12, -9, 12, 9, 8, 15, -8, 15, -12, 9, -12, -9], '#717c93');
      seam(c, -16, -9, -12, -9); seam(c, 12, -9, 16, -9); seam(c, -16, 9, -12, 9); seam(c, 12, 9, 16, 9); bolts(c, [-13, -17, 13, -17, -14.6, 0, 14.6, 0, -10, 17.4, 10, 17.4]);
      A.ball(c, 0, 0, 7.4, '#4c566c', 'metal'); lamp(c, 0, 0, 3.6, '#ff6b3d'); pipe(c, -9.4, 12, 3.4, 8, '#6f7a92'); pipe(c, 6, 12, 3.4, 8, '#6f7a92');
    }
  };
  function foeSpr(kind, hit) { return S('foe_' + kind, 52, 52, FOE_ART[kind], hit); }

  /* ---- 自機 ---- */
  function shipSpr(weapon) {
    return S('ship_' + weapon, 48, 60, function (c) {
      var col = WEAPONS[weapon].col;
      both(c, [-4, -2, -16, 12, -16, 17, -5, 11], '#3fcfa4'); both(c, [-6, 3, -15, 13, -15, 15, -6, 9], '#e8fff7'); seam(c, -10, 7, -8, 11); seam(c, 10, 7, 8, 11);
      both(c, [-4, 8, -7, 17, -3, 16, -1, 10], '#51617e'); [-12.6, 12.6].forEach(function (x) { pipe(c, x - 2.4, 3, 4.8, 11, col); pipe(c, x - 1.4, -2, 2.8, 6, '#a9b6cc'); });
      plate(c, [0, -22, 5, -6, 6, 9, 3, 14, -3, 14, -6, 9, -5, -6], '#dff3ef'); plate(c, [0, -22, 2.7, -13.5, -2.7, -13.5], '#2fbf95'); seam(c, -5, 7, 5, 7); glass(c, 0, -3, 3.3, 7, '#5fd0ff'); pipe(c, -3.4, 12, 6.8, 4, '#5d6a86');
    });
  }

  /* ---- 弾・アイテム ---- */
  // 敵の弾：暗いにじみ → 赤い玉 → 白い芯。明るい背景でも暗い背景でも浮く
  function bulletSpr(big) {
    return S('blt' + (big ? 1 : 0), 48, 48, function (c) {
      var r = big ? 10 : 6, b = big ? [150, 84, 255] : [255, 36, 62];
      c.fillStyle = rad(c, 0, 0, r * 2.1, [[0, 'rgba(20,0,22,.95)'], [0.5, 'rgba(20,0,22,.75)'], [1, 'rgba(20,0,22,0)']]); c.fillRect(-24, -24, 48, 48);
      c.fillStyle = 'rgba(' + (big ? '232,214,255' : '255,214,206') + ',.95)'; c.beginPath(); c.arc(0, 0, r + 1.1, 0, 6.283); c.fill();
      c.fillStyle = rad(c, 0, 0, r, [[0, '#fff'], [0.34, '#fff'], [0.5, A.css(A.mix(b, W2, 0.5))], [0.72, A.css(b)], [1, A.css(A.mul(b, 0.72))]]); c.beginPath(); c.arc(0, 0, r, 0, 6.283); c.fill();
    });
  }
  function shotSpr(kind) {
    return S('sh_' + kind, 40, 40, function (c) {
      if (kind === 'v') { c.save(); c.scale(0.4, 1); c.fillStyle = rad(c, 0, -2, 18, [[0, 'rgba(255,214,70,.9)'], [0.5, 'rgba(255,190,40,.35)'], [1, 'rgba(255,170,30,0)']]); c.fillRect(-20, -20, 40, 40); c.restore(); c.fillStyle = lin(c, 0, -10, 0, 6, [[0, '#fff'], [0.5, '#fff3a8'], [1, '#ffb52e']]); E.rr(c, -2, -10, 4, 15, 2); c.fill(); }
      else if (kind === 's') { c.fillStyle = rad(c, 0, 0, 11, [[0, '#fff'], [0.25, '#ffe0a8'], [0.42, '#ff9b30'], [0.55, 'rgba(255,140,30,.4)'], [1, 'rgba(255,130,20,0)']]); c.fillRect(-12, -12, 24, 24); }
      else { c.fillStyle = lin(c, -18, 0, -6, 0, [[0, 'rgba(255,150,60,0)'], [1, '#fff2b0']]); P(c, [-18, 0, -6, -3, -6, 3]); c.fill(); plate(c, [-8, -5.6, -3, -2, -3, 2, -8, 5.6], '#ff7fb2'); plate(c, [-7, -3, 4, -3, 9, 0, 4, 3, -7, 3], '#f3f6fb'); c.fillStyle = '#ff5c9d'; P(c, [4, -2.6, 8.6, 0, 4, 2.6]); c.fill(); }
    });
  }
  function itemSpr(type) {
    return S('it_' + type, 40, 40, function (c) { // 半径13で描く
      var col = ITEM_COL[type] || '#ffe066', r = 13; A.ball(c, 0, 0, r, '#f4f8fc', 'matte'); c.strokeStyle = 'rgba(10,16,34,.8)'; c.lineWidth = 1; c.beginPath(); c.arc(0, 0, r, 0, 6.283); c.stroke(); A.ball(c, 0, 0, r - 2.4, A.css2(col, 1.02));
      c.lineJoin = 'round'; c.strokeStyle = 'rgba(30,14,10,.75)'; c.fillStyle = '#fff'; var L = { power: 'P', spread: 'S', laser: 'L', homing: 'H', vulcan: 'V' }[type];
      if (L) { c.font = '900 15px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 3; c.strokeText(L, 0, 1); c.fillText(L, 0, 1); }
      else if (type === 'shield') { P(c, [0, -8, 6.6, -5, 5.4, 3, 0, 8, -5.4, 3, -6.6, -5]); c.lineWidth = 2; c.stroke(); c.fill(); c.fillStyle = '#8fc4f4'; P(c, [0, -5.6, 4.6, -3.6, 3.8, 2.2, 0, 5.6]); c.fill(); }
      else { c.lineWidth = 2; c.beginPath(); c.arc(0, 1.4, 5.8, 0, 6.283); c.stroke(); c.fillRect(-1.4, -8.4, 2.8, 4); c.fill(); c.fillStyle = '#2c3346'; c.beginPath(); c.arc(0, 1.4, 4.4, 0, 6.283); c.fill(); lamp(c, 0, 1.4, 1.5, '#ff6b5c'); }
    });
  }

  /* ---- ボス ---- */
  var BOSS_ART = {
    drone: [110, 60, function (c) {
      c.fillStyle = lin(c, 0, -10, 0, 22, [[0, '#dcebfb'], [0.35, '#5da3dc'], [0.7, '#2b628f'], [1, '#123250']]); c.beginPath(); c.ellipse(0, 6, 40, 14, 0, 0, 6.283); c.fill(); c.strokeStyle = 'rgba(8,16,36,.9)'; c.lineWidth = 1.2; c.stroke();
      c.fillStyle = lin(c, -30, 0, 30, 10, [[0, '#f4faff'], [0.4, '#8fc3ec'], [1, '#3d76a5']]); c.beginPath(); c.ellipse(0, 3, 33, 9.4, 0, 0, 6.283); c.fill(); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 0.8; c.beginPath(); c.ellipse(0, 6, 38.6, 12.8, 0, 3.2, 5.6); c.stroke();
      for (var i = -3; i <= 3; i++) if (i) seam(c, i * 8, -2 + Math.abs(i) * 0.6, i * 11, 17 - Math.abs(i) * 2); bolts(c, [-35, 6, 35, 6, -28, 13, 28, 13]);
      both(c, [-37, 2, -46, -3, -48, 8, -38, 10], '#7f93ad'); lamp(c, -46, 3, 1.8, '#7fe0ff'); lamp(c, 46, 3, 1.8, '#7fe0ff');
      c.fillStyle = '#17304c'; c.beginPath(); c.ellipse(0, -1, 21, 6.4, 0, 0, 6.283); c.fill(); c.fillStyle = lin(c, -18, -20, 14, 0, [[0, 'rgba(240,252,255,.98)'], [0.35, 'rgba(130,214,255,.92)'], [1, 'rgba(32,96,160,.95)']]); c.beginPath(); c.ellipse(0, -3, 19, 17, 0, Math.PI, 0); c.ellipse(0, -3, 19, 5, 0, 0, Math.PI); c.fill();
      c.fillStyle = '#12243c'; c.beginPath(); c.ellipse(0, -6, 7, 6, 0, 0, 6.283); c.fill(); lamp(c, -2.6, -7, 1.4, '#ffec7a'); lamp(c, 2.6, -7, 1.4, '#ffec7a'); c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.ellipse(-9, -12, 5, 2.6, -0.6, 0, 6.283); c.fill(); pipe(c, -5, 15, 10, 8, '#6f86a3'); lamp(c, 0, 21, 2, '#ff6b5c');
    }],
    crab: [150, 90, function (c) {
      [-1, 1].forEach(function (d) { for (var i = 0; i < 3; i++) { var p = [d * 28, 8 + i * 6, d * 42, 11 + i * 8, d * (50 - i * 3), 24 + i * 7]; c.lineCap = 'round'; c.lineJoin = 'round'; [['#1a1424', 6.4], ['#8c4a2c', 4.8], ['#e59a63', 1.4]].forEach(function (q) { c.strokeStyle = q[0]; c.lineWidth = q[1]; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(p[2], p[3]); c.lineTo(p[4], p[5]); c.stroke(); }); A.ball(c, p[2], p[3], 3, '#aab4c8', 'metal'); } });
      c.fillStyle = rad(c, 0, 0, 48, [[0, '#ffc08a'], [0.3, '#f4722b'], [0.75, '#b83c0c'], [1, '#5f1804']], -16, -14); c.beginPath(); c.ellipse(0, 0, 44, 28, 0, 0, 6.283); c.fill(); c.strokeStyle = 'rgba(20,8,20,.9)'; c.lineWidth = 1.4; c.stroke();
      plate(c, [-30, -14, -14, -23, 14, -23, 30, -14, 22, 0, -22, 0], '#ff8d45'); both(c, [-42, -2, -30, -12, -22, 2, -30, 14], '#d9541a'); plate(c, [-20, 4, 20, 4, 14, 24, -14, 24], '#5d6880'); for (var i = 0; i < 4; i++) { c.fillStyle = '#1c2438'; c.fillRect(-11 + i * 6, 9, 3.6, 10); c.fillStyle = 'rgba(255,150,70,.8)'; c.fillRect(-11 + i * 6, 16, 3.6, 3); }
      bolts(c, [-24, -11, 24, -11, -10, -18, 10, -18, -35, 2, 35, 2]); seam(c, 0, -22, 0, 0);
      [-14, 14].forEach(function (x) { pipe(c, x - 2.4, -22, 4.8, 9, '#9aa6bb'); A.ball(c, x, -21, 7.6, '#f4f7fb'); c.fillStyle = '#1b0d12'; c.beginPath(); c.arc(x, -19, 3.8, 0, 6.283); c.fill(); lamp(c, x, -19, 1.5, '#ff3b2e'); });
      c.lineCap = 'butt';
    }],
    claw: [60, 60, function (c) { // 右のハサミ（左は反転）
      c.fillStyle = rad(c, 0, 0, 22, [[0, '#ffd9a0'], [0.4, '#ff9632'], [1, '#a34a06']], -7, -8); c.beginPath(); c.moveTo(4, 2); c.arc(0, 0, 18, 1.05, 6.283 - 0.42); c.lineTo(5, -1); c.closePath(); c.fill(); c.strokeStyle = 'rgba(20,8,20,.9)'; c.lineWidth = 1.3; c.stroke();
      c.fillStyle = '#fff1d8'; for (var i = 0; i < 3; i++) { P(c, [6 + i * 3.4, 4.4 + i * 4, 9.4 + i * 3, 3 + i * 3.6, 9 + i * 2.4, 8 + i * 3.4]); c.fill(); }
      A.ball(c, -5, 2, 5.4, '#a3aec2', 'metal'); pipe(c, -4.4, 10, 8.8, 11, '#8893ab'); lamp(c, 0, 20, 1.8, '#ff6b5c'); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1; c.beginPath(); c.arc(0, 0, 15.6, 3.4, 4.9); c.stroke();
    }],
    spiral: [80, 80, function (c) {
      for (var i = 0; i < 6; i++) { var a = i / 6 * 6.283; c.save(); c.rotate(a); var l = 0.75 + 0.45 * Math.cos(a - 3.9); plate(c, [15, -8, 32, 0, 24, 5, 14, 8], '#8a63f5', l); plate(c, [17, -4, 28, 0, 17, 2], '#d5c8ff', l); c.restore(); }
      A.ball(c, 0, 0, 18, '#6a5fa8', 'metal'); c.strokeStyle = 'rgba(12,8,34,.9)'; c.lineWidth = 1.2; c.beginPath(); c.arc(0, 0, 18, 0, 6.283); c.stroke(); for (i = 0; i < 6; i++) { a = i / 6 * 6.283 + 0.52; lamp(c, Math.cos(a) * 14, Math.sin(a) * 14, 1.2, '#e6d6ff'); }
    }],
    orb: [44, 44, function (c) { A.ball(c, 0, 0, 16, '#b9a7d8', 'metal'); c.strokeStyle = 'rgba(12,8,34,.9)'; c.lineWidth = 1.1; c.beginPath(); c.arc(0, 0, 16, 0, 6.283); c.stroke(); c.strokeStyle = '#e06cff'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 12, 0, 6.283); c.stroke(); for (var i = 0; i < 4; i++) { var a = i * 1.571 + 0.785; seam(c, Math.cos(a) * 8, Math.sin(a) * 8, Math.cos(a) * 15, Math.sin(a) * 15); } A.ball(c, 0, 0, 8, '#c03cf0', 'glass'); lamp(c, 0, 0, 2.6, '#ffffff'); }],
    battle: [380, 90, function (c) {
      both(c, [-160, 30, -180, -10, -150, -34, -120, -34, -128, 30], '#66738c'); plate(c, [-152, -34, 152, -34, 160, -8, 150, 22, 120, 30, -120, 30, -150, 22, -160, -8], '#8794ad'); plate(c, [-120, -30, 120, -30, 132, -8, -132, -8], '#a9b6cc');
      c.fillStyle = lin(c, 0, -6, 0, 3, [[0, '#10182a'], [1, '#33415c']]); c.fillRect(-150, -6, 300, 8); c.fillStyle = 'rgba(92,232,130,.65)'; c.fillRect(-150, 1, 300, 1.4);
      for (var i = -4; i <= 4; i++) { seam(c, i * 32 + 14, -29, i * 34 + 14, -9); seam(c, i * 32, 4, i * 30, 29); } both(c, [-108, 5, -84, 5, -88, 24, -104, 24], '#4d5970'); both(c, [-40, 6, -30, 6, -30, 28, -40, 28], '#56627b');
      for (i = -5; i <= 5; i++) if (i) { c.fillStyle = 'rgba(200,215,236,.4)'; c.fillRect(i * 26 - 5, 8, 10, 1.4); c.fillRect(i * 26 - 5, 12, 10, 1.4); } both(c, [-176, -10, -160, -16, -156, 12, -164, 18], '#49a55c'); bolts(c, [-146, -28, 146, -28, -154, -10, 154, -10, -140, 18, 140, 18, -70, 25, 70, 25]);
      plate(c, [-30, -34, 30, -34, 38, -12, 26, 20, -26, 20, -38, -12], '#5b6780'); c.fillStyle = '#0e1526'; c.beginPath(); c.arc(0, -6, 25, 0, 6.283); c.fill();
    }],
    core0: [60, 60, function (c) { A.ball(c, 0, 0, 22, '#8d99b0', 'metal'); c.strokeStyle = 'rgba(8,14,30,.9)'; c.lineWidth = 1.2; c.beginPath(); c.arc(0, 0, 22, 0, 6.283); c.stroke(); [-7, 3].forEach(function (y) { A.block(c, -19, y, 38, 6, 2, '#c3ccda', 'metal'); }); c.fillStyle = '#ffc93d'; c.fillRect(-4, -5, 8, 10); c.strokeStyle = '#3a2a00'; c.lineWidth = 1; c.strokeRect(-4, -5, 8, 10); c.beginPath(); c.arc(0, -6, 3, Math.PI, 0); c.stroke(); }],
    core1: [60, 60, function (c) { A.ball(c, 0, 0, 22, '#ff2f58', 'glass'); c.strokeStyle = '#ffd0da'; c.lineWidth = 1.6; c.beginPath(); c.arc(0, 0, 21.4, 0, 6.283); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 1; for (var i = 0; i < 6; i++) { var a = i / 6 * 6.283; c.beginPath(); c.moveTo(Math.cos(a) * 12, Math.sin(a) * 12); c.lineTo(Math.cos(a) * 19, Math.sin(a) * 19); c.stroke(); } }],
    turret: [48, 60, function (c) { pipe(c, -7.4, 6, 5.4, 15, '#7c8aa3'); pipe(c, 2, 6, 5.4, 15, '#7c8aa3'); c.fillStyle = '#ff6a4a'; c.fillRect(-6.4, 19.6, 3.4, 2); c.fillRect(3, 19.6, 3.4, 2); plate(c, [-12, -14, 12, -14, 17, -6, 17, 6, 11, 13, -11, 13, -17, 6, -17, -6], '#3fbf63'); plate(c, [-8, -10, 8, -10, 11, -4, 9, 7, -9, 7, -11, -4], '#72e08e'); glass(c, 0, -1, 5, 4, '#ffd36a'); bolts(c, [-13, -4, 13, -4, -13, 5, 13, 5]); }],
    star1: [190, 190, function (c) { spikes(c, 46, '#7d63d8', '#cbb9ff'); }], star2: [200, 200, function (c) { spikes(c, 52, '#c03a8c', '#ffc2dc'); }],
    ball1: [120, 120, function (c) { darkBall(c, 46, [116, 74, 236], '#c9b2ff'); }], ball2: [130, 130, function (c) { darkBall(c, 52, [226, 40, 92], '#ffc0c8'); }]
  };
  function spikes(c, R, col, col2) { for (var i = 0; i < 8; i++) { var a = i / 8 * 6.283, l = 0.8 + 0.4 * Math.cos(a - 3.9); c.save(); c.rotate(a); plate(c, [R - 8, -11, R + 26, 0, R - 8, 0], col, l * 1.2); plate(c, [R - 8, 0, R + 26, 0, R - 8, 11], col, l * 0.75); plate(c, [R - 8, -4, R + 10, 0, R - 8, 4], col2, l); c.restore(); } }
  function darkBall(c, R, b, rim) {
    c.fillStyle = rad(c, 0, 0, R, [[0, A.css(A.mix(b, W2, 0.55))], [0.22, A.css(b)], [0.62, A.css(A.mul(b, 0.42))], [0.9, A.css(A.mul(b, 0.2))], [1, A.css(A.mul(b, 0.75))]]); c.beginPath(); c.arc(0, 0, R, 0, 6.283); c.fill();
    c.save(); c.clip(); for (var i = 0; i < 7; i++) { var a = i / 7 * 6.283 + 0.3; c.strokeStyle = 'rgba(6,2,20,.65)'; c.lineWidth = 2; c.beginPath(); c.moveTo(Math.cos(a) * 21, Math.sin(a) * 21); c.lineTo(Math.cos(a + 0.22) * R * 0.72, Math.sin(a + 0.22) * R * 0.72); c.lineTo(Math.cos(a) * R, Math.sin(a) * R); c.stroke(); c.strokeStyle = rim; c.globalAlpha = 0.55; c.lineWidth = 0.8; c.stroke(); c.globalAlpha = 1; lamp(c, Math.cos(a + 0.45) * R * 0.8, Math.sin(a + 0.45) * R * 0.8, 1.5, rim); } c.restore();
    c.strokeStyle = rim; c.lineWidth = 1.6; c.beginPath(); c.arc(0, 0, R - 0.8, 3.1, 5.4); c.stroke(); c.strokeStyle = 'rgba(8,2,24,.9)'; c.lineWidth = 1.2; c.beginPath(); c.arc(0, 0, R, 0, 6.283); c.stroke(); c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.ellipse(-R * 0.42, -R * 0.52, R * 0.3, R * 0.14, -0.7, 0, 6.283); c.fill();
    c.strokeStyle = '#b9c0d8'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 19, 0, 6.283); c.stroke(); c.strokeStyle = 'rgba(10,6,26,.8)'; c.lineWidth = 0.8; c.beginPath(); c.arc(0, 0, 17.4, 0, 6.283); c.moveTo(20.6, 0); c.arc(0, 0, 20.6, 0, 6.283); c.stroke();
  }
  function bossPart(c, key, x, y, hit, rot, sx) { // 撃たれた分だけ白く光る（元の絵は見えたまま）
    var d = BOSS_ART[key], f = clamp(hit || 0, 0, 1) * 0.6; c.save(); c.translate(x, y); if (sx === -1) c.scale(-1, 1); if (rot) c.rotate(rot);
    A.stamp(c, S('bs_' + key, d[0], d[1], d[2]), 0, 0); if (f) A.stamp(c, S('bs_' + key, d[0], d[1], d[2], 1), 0, 0, 1, 0, f); c.restore();
  }

  /* ---- 背景：面ごとに景色を1枚（＋流れる1枚）作り置く ---- */
  var W = 420, H = 720, BH = 768, clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; }, LX = -0.56, LY = -0.56, LZ = 0.61;
  // 速いノイズ（表を引く）。背景を短い時間で作るため
  var TB = (function () { var r = A.rng(777), a = new Float32Array(65536); for (var i = 0; i < 65536; i++) a[i] = r(); return a; })();
  function N(x, y, s) { x += 4096 + s * 7; y += 4096 + s * 13; var xi = x | 0, yi = y | 0, u = x - xi, v = y - yi, r0 = (yi & 255) << 8, r1 = ((yi + 1) & 255) << 8, i0 = xi & 255, i1 = (xi + 1) & 255, a = TB[r0 | i0], b = TB[r0 | i1], c = TB[r1 | i0], d = TB[r1 | i1]; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
  function F(x, y, s, o) { var v = 0, a = 0.5, n = 0; for (var i = 0; i < o; i++) { v += a * N(x, y, s + i * 17); n += a; x *= 2.03; y *= 2.03; a *= 0.5; } return v / n; }
  function step(v, a, b) { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }
  // 星雲の空。cl: [{ c: 色, s: 細かさ, t: 出はじめ, w: 幅, a: 濃さ }]
  function nebula(c, top, bot, cl, seed) {
    top = A.hex(top); bot = A.hex(bot); cl.forEach(function (q) { q.b = A.hex(q.c); });
    c.drawImage(A.pixels(W / 4, BH / 4, function (px, py) { var x = px / 37.5, y = py / 37.5, b = A.mix(top, bot, py * 4 / BH), w = F(x, y, seed, 3) * 2; for (var i = 0; i < cl.length; i++) { var q = cl[i], v = clamp((F(x * q.s + w, y * q.s - w * 0.6, seed + 31 * (i + 1), 4) - q.t) / q.w, 0, 1); b = A.mix(b, q.b, v * v * q.a); } return b; }), 0, 0, W, BH);
  }
  function stars(c, n, seed, a) { var r = A.rng(seed), cols = ['#ffffff', '#cfe4ff', '#ffe9c4', '#ffd3e6']; for (var i = 0; i < n; i++) { var x = r() * W, y = r() * BH, m = r(), z = m > 0.94 ? 1.5 : 0.35 + m * 0.7; c.globalAlpha = (a || 1) * (0.35 + r() * 0.65); c.fillStyle = cols[(r() * 4) | 0]; if (m > 0.94) { A.glow(c, x, y, 7, c.fillStyle, 0.55); c.fillRect(x - 5, y - 0.3, 10, 0.6); c.fillRect(x - 0.3, y - 5, 0.6, 10); } c.beginPath(); c.arc(x, y, z, 0, 6.283); c.fill(); } c.globalAlpha = 1; }
  // 光の当たった惑星。surf(X,Y,Z) が表面の色。atm は大気の色
  function planet(c, cx, cy, r, surf, atm, o) {
    o = o || {}; var q = o.q || 1.2, x0 = Math.max(-4, Math.floor(cx - r - 2)), y0 = Math.max(-4, Math.floor(cy - r - 2)), x1 = Math.min(W + 4, cx + r + 2), y1 = Math.min(BH + 4, cy + r + 2), lx = o.lx || LX, ly = o.ly || LY, lz = o.lz || LZ; atm = A.hex(atm);
    if (o.halo !== 0) { var g = c.createRadialGradient(cx, cy, r * 0.97, cx, cy, r + (o.halo || r * 0.16)); g.addColorStop(0, A.css(atm, 0.75)); g.addColorStop(0.3, A.css(atm, 0.28)); g.addColorStop(1, A.css(atm, 0)); c.fillStyle = g; c.fillRect(0, 0, W, BH); }
    c.drawImage(A.pixels(x1 - x0, y1 - y0, function (px, py) {
      var X = (px + x0 - cx) / r, Y = (py + y0 - cy) / r, d = X * X + Y * Y; if (d >= 1) return [0, 0, 0, 0]; var Z = Math.sqrt(1 - d), l = clamp(X * lx + Y * ly + Z * lz, 0, 1), k = (o.amb || 0.16) + l * 1.05, m = Math.pow(1 - Z, 3) * (0.25 + l), b = surf(X, Y, Z); b = A.mix(A.mul(b, k), atm, Math.min(0.9, m)); b[3] = clamp((1 - Math.sqrt(d)) * r * 1.4, 0, 1) * 255; return b;
    }, q), x0, y0, x1 - x0, y1 - y0);
  }
  // 地面を真上から：高さの絵から光と影を計算する。上下がつながる
  function relief(c, h, col, amp, q) {
    q = q || 1; var w = Math.ceil(W * q), n = Math.ceil(BH * q), a = new Float32Array(w * n), x, y;
    for (y = 0; y < n; y++) { var yy = y / q, k = step(yy, BH - 150, BH); for (x = 0; x < w; x++) { var v = h.f(x / q, yy); a[y * w + x] = k ? v + (h.f(x / q, yy - BH) - v) * k : v; } }
    (h.craters || []).forEach(function (o) { var r = o[2], R = r * 1.5; for (var j = Math.floor((o[1] - R) * q); j < (o[1] + R) * q; j++) for (var i = Math.max(0, Math.floor((o[0] - R) * q)); i < Math.min(w, (o[0] + R) * q); i++) { var d = Math.hypot(i / q - o[0], j / q - o[1]) / r; if (d < 1.5) a[((j + n) % n) * w + i] += o[3] * (d < 1 ? -0.9 + 1.5 * d * d * d * d : 0.6 * Math.pow((1.5 - d) * 2, 2)); } });
    c.drawImage(A.pixels(W, BH, function (px, py) { var i = Math.round(px * q), j = Math.round(py * q), p = a[j * w + i], dx = a[j * w + Math.min(w - 1, i + 1)] - a[j * w + Math.max(0, i - 1)], dy = a[((j + 1) % n) * w + i] - a[((j - 1 + n) % n) * w + i]; return A.mul(col(p, px, py), clamp(1 + (dx * 0.75 + dy * 0.8) * amp * q, 0.35, 1.7)); }, q), 0, 0, W, BH);
  }
  function craters(seed, n, big, dep) { var r = A.rng(seed), o = []; for (var i = 0; i < n; i++) { var s = 3 + Math.pow(r(), 4) * big; o.push([r() * W, r() * BH, s, dep * s]); } return o; }
  function bigRock(c, x, y, s, seed, col, haze, hz) { // 小惑星：でこぼこの玉
    var R = s * 1.35, L = A.pixels(R * 2, R * 2, function (px, py) { var X = (px - R) / s, Y = (py - R) / s, an = Math.atan2(Y, X), d = Math.hypot(X, Y), e = 0.78 + 0.5 * F(Math.cos(an) * 1.3 + 5, Math.sin(an) * 1.3 + 5, seed, 3); if (d > e) return [0, 0, 0, 0]; var t = d / e, Z = Math.sqrt(1 - t * t), n1 = F(X * 3 + 9, Y * 3 + 9, seed, 4), n2 = F(X * 3 + 9.12, Y * 3 + 9.12, seed, 4), l = clamp(X * LX / e + Y * LY / e + Z * LZ + (n2 - n1) * 3.4, 0, 1); var b = A.mix(A.mul(col, (0.2 + l * 1.05) * (0.75 + n1 * 0.5)), hz, haze); b[3] = clamp((e - d) * s * 1.5, 0, 1) * 255; return b; }, s > 14 ? 1.4 : 2);
    c.drawImage(L, x - R, y - R, R * 2, R * 2);
  }
  function wrapPut(c, fn, y, r) { fn(y); if (y - r < 0) fn(y + BH); if (y + r > BH) fn(y - BH); }
  function wash(c, st) { c.fillStyle = lin(c, 0, 0, 0, BH, st); c.fillRect(0, 0, W, BH); }
  // base＝ほぼ動かない遠景、mid＝流れる絵（speed は速さ）。地面の面は mid だけ
  var SKY = [
    { base: function (c) { // 1 青い地球の上
      nebula(c, '#0d2a63', '#2f7fd0', [{ c: '#4c8fe8', s: 0.8, t: 0.45, w: 0.4, a: 0.5 }], 3); stars(c, 110, 5, 0.9); c.fillStyle = rad(c, 60, 70, 260, [[0, 'rgba(255,246,214,.75)'], [0.12, 'rgba(255,238,190,.35)'], [1, 'rgba(255,230,170,0)']]); c.fillRect(0, 0, W, 400);
      planet(c, 250, 1130, 700, function (X, Y) { var x = X * 5 + 3, y = Y * 9 + 12, n = F(x, y, 11, 5), w = F(x * 0.8, y * 0.8, 17, 3), cl = F(x * 1.7 + w * 2, y * 2.4 + w, 23, 5), b = n > 0.53 ? A.mix([70, 138, 78], [176, 160, 104], step(n, 0.55, 0.68)) : A.mix([18, 78, 160], [44, 140, 200], step(n, 0.36, 0.53)); return A.mix(b, [206, 224, 242], step(cl, 0.5, 0.7) * 0.72); }, '#8fd2ff', { halo: 90, amb: 0.3 });
    } },
    { mid: function (c) { // 2 月面
      relief(c, { f: function (x, y) { return F(x / 60, y / 60, 7, 5) * 26 + F(x / 9, y / 9, 9, 2) * 2.2; }, craters: craters(21, 95, 46, 0.34) }, function (p, x, y) { var m = F(x / 130, Math.min(y, BH - y) / 130, 13, 3); return A.mix([84, 94, 126], [128, 134, 156], step(m, 0.35, 0.62)); }, 0.3);
    }, speed: 34, dust: 1 },
    { base: function (c) { // 3 輪のある巨大な惑星
      nebula(c, '#10384e', '#2a2358', [{ c: '#2f9aa8', s: 0.7, t: 0.42, w: 0.36, a: 0.7 }, { c: '#a45aa8', s: 1.1, t: 0.52, w: 0.3, a: 0.5 }], 9); stars(c, 170, 15);
      var ring = function (a0, a1) { c.save(); c.translate(292, 300); c.rotate(-0.36); c.scale(1, 0.24); for (var i = 0; i < 46; i++) { var r = 158 + i * 2.3, v = N(i * 0.55, 3, 5); if (i > 27 && i < 31) continue; c.strokeStyle = A.css(A.mix([170, 126, 92], [252, 226, 182], v), 0.3 + v * 0.55); c.lineWidth = 2.5; c.beginPath(); c.arc(0, 0, r, a0, a1); c.stroke(); } c.restore(); };
      ring(Math.PI, 6.283); planet(c, 292, 300, 122, function (X, Y) { var y = Y * 0.94 - X * 0.35, x = X * 0.94 + Y * 0.35, w = F(x * 2 + 4, y * 5 + 4, 31, 4), v = N(7, y * 9 + w * 2.6 + 20, 33); return A.mix(A.mix([196, 122, 78], [246, 208, 150], v), [255, 240, 214], step(w, 0.6, 0.8) * 0.6); }, '#ffcf96', { halo: 20 }); ring(0, Math.PI);
      planet(c, 66, 560, 30, function (X, Y) { return A.mix([118, 136, 160], [190, 204, 220], F(X * 3 + 5, Y * 3 + 5, 41, 4)); }, '#bcd8ff', { halo: 5, q: 2 });
    } },
    { base: function (c) { // 4 小惑星帯
      nebula(c, '#1d2d55', '#4a2f58', [{ c: '#c9764a', s: 0.7, t: 0.44, w: 0.34, a: 0.75 }, { c: '#3a6fb0', s: 1.2, t: 0.5, w: 0.3, a: 0.6 }], 19); stars(c, 150, 25); c.fillStyle = rad(c, 90, 120, 240, [[0, 'rgba(255,226,170,.6)'], [0.1, 'rgba(255,206,140,.35)'], [1, 'rgba(255,180,110,0)']]); c.fillRect(0, 0, W, 400);
    }, mid: function (c) { var r = A.rng(44); for (var i = 0; i < 34; i++) (function (i) { var s = i < 20 ? 4 + r() * 7 : 13 + Math.pow(r(), 2) * 34, x = r() * W, y = r() * BH, hz = i < 20 ? 0.62 : 0.48, sd = 50 + i; wrapPut(c, function (yy) { bigRock(c, x, yy, s, sd, [140, 112, 104], hz, [84, 62, 88]); }, y, s * 1.4); })(i); }, speed: 26 },
    { base: function (c) { // 5 花のような星雲
      nebula(c, '#27205c', '#143e60', [{ c: '#d94f9a', s: 0.8, t: 0.4, w: 0.3, a: 0.85 }, { c: '#36b9c4', s: 1, t: 0.48, w: 0.28, a: 0.75 }, { c: '#ffc890', s: 1.5, t: 0.56, w: 0.24, a: 0.8 }, { c: '#1b1440', s: 1.8, t: 0.54, w: 0.2, a: 0.75 }], 29); stars(c, 230, 35);
      [[120, 250, '#ffe9c0', 60], [318, 430, '#bfe8ff', 48], [84, 610, '#ffc9e6', 40]].forEach(function (q) { A.glow(c, q[0], q[1], q[3], q[2], 0.55); c.fillStyle = '#fff'; c.beginPath(); c.arc(q[0], q[1], 2.4, 0, 6.283); c.fill(); c.globalAlpha = 0.7; c.fillRect(q[0] - q[3] * 0.5, q[1] - 0.4, q[3], 0.8); c.fillRect(q[0] - 0.4, q[1] - q[3] * 0.5, 0.8, q[3]); c.globalAlpha = 1; });
    } },
    { mid: function (c) { // 6 宇宙ステーションの上
      var r = A.rng(63), i, j; A.fill(c, 'metal', '#5a6a86', 0, 0, W, BH);
      for (j = 0; j < 12; j++) for (i = 0; i < 6; i++) { var x = i * 72 - 6, y = j * 64, t = r(), col = ['#64769a', '#586985', '#6f7f9c', '#50617e'][(r() * 4) | 0]; if (i === 2 || i === 3) continue; A.block(c, x + 1.5, y + 1.5, 69, 61, 4, col, 'metal'); if (t < 0.24) { for (var k = 0; k < 5; k++) { c.fillStyle = 'rgba(16,24,44,.6)'; c.fillRect(x + 12, y + 14 + k * 8, 48, 4); c.fillStyle = 'rgba(255,255,255,.16)'; c.fillRect(x + 12, y + 18 + k * 8, 48, 0.8); } } else if (t < 0.46) { A.ball(c, x + 36, y + 32, 19, '#7b8cab', 'metal'); A.ball(c, x + 36, y + 32, 11, '#475672', 'metal'); } else if (t < 0.7) { c.fillStyle = '#1b2740'; c.fillRect(x + 12, y + 18, 48, 28); for (k = 0; k < 8; k++) { c.fillStyle = r() < 0.6 ? 'rgba(190,226,255,.75)' : 'rgba(80,110,150,.6)'; c.fillRect(x + 15 + (k % 4) * 11.5, y + 21 + (k >> 2) * 12, 8, 8); } } else { seam(c, x + 8, y + 20, x + 62, y + 20); seam(c, x + 36, y + 20, x + 36, y + 58); bolts(c, [x + 9, y + 9, x + 62, y + 9, x + 9, y + 54, x + 62, y + 54]); } }
      c.fillStyle = lin(c, 138, 0, 282, 0, [[0, '#0f1a30'], [0.1, '#27385a'], [0.5, '#34486e'], [0.9, '#27385a'], [1, '#0f1a30']]); c.fillRect(138, 0, 144, BH); for (j = 0; j < 24; j++) { c.fillStyle = 'rgba(8,14,30,.45)'; c.fillRect(146, j * 32, 128, 1.4); c.fillStyle = 'rgba(255,255,255,.1)'; c.fillRect(146, j * 32 + 1.4, 128, 1); [146, 274].forEach(function (x) { lamp(c, x, j * 32 + 16, 1.4, j % 4 ? '#6fd0ff' : '#ffd27a'); }); }
      for (j = 0; j < 4; j++) { c.fillStyle = 'rgba(170,200,240,.28)'; P(c, [210, j * 192 + 60, 236, j * 192 + 92, 224, j * 192 + 92, 210, j * 192 + 76, 196, j * 192 + 92, 184, j * 192 + 92]); c.fill(); }
      for (j = 0; j < 2; j++) [20, 330].forEach(function (x) { var y = 90 + j * 384 + (x > 100 ? 190 : 0); if (y + 150 > BH) y -= BH - 40; A.soft(c, x + 42, y + 84, 60, 90, 0.5); pipe(c, x + 31, y - 6, 6, 162, '#aebbd2'); for (var a = 0; a < 5; a++) for (var b = 0; b < 2; b++) { var px = x + b * 38, py = y + a * 30; A.block(c, px, py, 30, 27, 2, '#2f5da8', 'gloss'); c.strokeStyle = 'rgba(170,206,255,.4)'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(px + 10, py + 3); c.lineTo(px + 10, py + 24); c.moveTo(px + 20, py + 3); c.lineTo(px + 20, py + 24); c.moveTo(px + 3, py + 13.5); c.lineTo(px + 27, py + 13.5); c.stroke(); } });
      c.fillStyle = 'rgba(22,34,72,.3)'; c.fillRect(0, 0, W, BH);
    }, speed: 40, dust: 1 },
    { mid: function (c) { // 7 氷の星
      relief(c, { f: function (x, y) { var n = F(x / 90, y / 90, 71, 5), l = Math.abs(F(x / 120 + n * 0.7, y / 120, 73, 2) - 0.5); return n * 30 - 5 * (1 - step(l, 0, 0.022)); }, craters: craters(77, 12, 14, 0.2) }, function (p, x, y) { return A.mix([24, 70, 124], [92, 150, 188], step(p, 6, 20)); }, 0.2);
    }, speed: 34, dust: 1 },
    { base: function (c) { // 8 惑星の夜明け
      nebula(c, '#1c2760', '#b5597a', [{ c: '#7d4fb0', s: 0.7, t: 0.42, w: 0.36, a: 0.6 }, { c: '#ff9d72', s: 0.9, t: 0.5, w: 0.3, a: 0.4 }], 39); stars(c, 130, 45, 0.85);
      c.fillStyle = rad(c, 150, 505, 330, [[0, 'rgba(255,244,206,.95)'], [0.14, 'rgba(255,214,140,.7)'], [0.45, 'rgba(255,150,96,.32)'], [1, 'rgba(255,120,90,0)']]); c.fillRect(0, 150, W, BH);
      planet(c, 250, 1190, 690, function (X, Y) { var x = X * 6 + 5, y = Y * 10 + 14, n = F(x, y, 81, 5), cl = F(x * 1.4, y * 3, 83, 4); return A.mix(A.mix([64, 58, 112], [130, 92, 128], n), [255, 188, 150], step(cl, 0.5, 0.72) * 0.7); }, '#ffb27a', { halo: 60, amb: 0.42, lx: -0.2, ly: -0.8, lz: 0.55 });
      c.fillStyle = '#fffbe8'; c.beginPath(); c.arc(150, 505, 20, 0, 6.283); c.fill(); A.glow(c, 150, 505, 70, '#fff1c8', 0.8);
    } },
    { mid: function (c) { // 9 赤い峡谷の星
      relief(c, { f: function (x, y) { var w = F(x / 110, y / 110, 91, 4), v = Math.abs(F(x / 150 + w * 1.4, y / 190, 93, 3) - 0.5), s = step(v, 0.012, 0.075), t = s * 5; return (Math.floor(t) + step(t % 1, 0.55, 1)) * 6.4 + F(x / 26, y / 26, 95, 3) * 6; }, craters: craters(97, 16, 16, 0.28) }, function (p, x, y) { var n = N(3, p * 0.42, 99); return A.mix(A.mix([76, 38, 62], [146, 84, 70], step(p, 3, 30)), [172, 116, 92], n * 0.35); }, 0.13);
    }, speed: 34, dust: 1 },
    { base: function (c) { // 10 ブラックホール
      nebula(c, '#231a55', '#152c58', [{ c: '#8a3fb0', s: 0.7, t: 0.42, w: 0.34, a: 0.8 }, { c: '#2c7fb8', s: 1.1, t: 0.5, w: 0.3, a: 0.6 }, { c: '#e0627a', s: 1.3, t: 0.58, w: 0.24, a: 0.55 }], 49); stars(c, 210, 55);
      var X0 = 268, Y0 = 520, R = 58, ca = Math.cos(-0.3), sa = Math.sin(-0.3);
      c.drawImage(A.pixels(W, BH, function (px, py) {
        var dx = px - X0, dy = py - Y0, x = dx * ca - dy * sa, y = dx * sa + dy * ca, d = Math.sqrt(x * x + y * y), rr = Math.sqrt(x * x + y * y / 0.0576), o = 0, b = [255, 190, 110], an, n;
        if (rr > R * 1.25 && rr < R * 4.4 && (d > R || y > 0)) { an = Math.atan2(y / 0.24, x); n = F(rr / 9, an * 1.6 + rr / 60 + 20, 101, 3); o = step(rr, R * 1.25, R * 1.6) * (1 - step(rr, R * 1.9, R * 4.4)) * (0.35 + n * 0.9) * (0.95 - 0.16 * x / rr); b = A.mix([255, 238, 200], [226, 96, 84], step(rr, R * 1.3, R * 3.6)); }
        if (rr > R * 4.4 && d > R * 1.6) return [0, 0, 0, 0]; var h = Math.exp(-Math.pow((d - R * 1.16) / 7, 2)) * 0.95; if (d > R && h > o) { o = h; b = [255, 220, 160]; }
        if (d < R && o < 0.05) return [6, 4, 18, 255 * clamp((R - d) * 0.8, 0, 1)]; return [b[0], b[1], b[2], clamp(o, 0, 0.92) * 255];
      }, 1), 0, 0, W, BH);
    } }
  ];
  E.run({
    id: 'shooter', emoji: '🚀', STAGES: 10, look: { add: true },
    name: { ja: 'スターブラスター', en: 'Star Blaster' },
    howto: { ja: '画面のどこかに指を置いて動かすと、機体が同じだけ動きます（指で機体が隠れません）。弾は自動で発射！<br>敵を倒すとボスが登場。ボスは2ステージごとに入れ替わり、だんだん強くなります。<br>S・L・H のアイテムで武器が変わり（扇形・貫通レーザー・追尾ミサイル）、P で強化。全10ステージ！', en: 'Put a finger anywhere and slide — the ship moves by the same amount, so your finger never hides it. It fires automatically!<br>Defeat enough enemies and a boss appears. Bosses change every two stages and get tougher.<br>S, L and H switch weapons (spread, piercing laser, homing missiles); P powers up. 10 stages in all!' },
    tapStart: true,
    newItems: function (E) {
      var self = this, out = [], k = E.stage, it = function (t) { return function (c, x, y) { self.drawItem(c, t, x, y, 11); }; };
      if (k === 1) out.push({ text: T({ ja: 'S：スプレッド（扇形に撃つ）', en: 'S: Spread shot (fan)' }), icon: it('spread') }, { text: T({ ja: 'P：今の武器を強化（3段階）', en: 'P: power up your weapon (3 levels)' }), icon: it('power') });
      if (k === 2) out.push({ text: T({ ja: '敵が弾を撃ってくる！', en: 'Enemies shoot back!' }), icon: function (c, x, y) { A.stamp(c, bulletSpr(false), x, y, 1.1); } });
      if (k === 3) out.push({ text: T({ ja: 'L：レーザー（敵を貫通する光線）', en: 'L: Laser (a piercing beam)' }), icon: it('laser') }, { text: T({ ja: 'シールド：1回だけ守ってくれる', en: 'Shield: blocks one hit' }), icon: it('shield') });
      if (k === 4) out.push({ text: T({ ja: 'ボム：画面の敵と弾をまとめて一掃', en: 'Bomb: clears enemies and bullets' }), icon: it('bomb') });
      if (k === 5) out.push({ text: T({ ja: 'H：ホーミング（敵を追いかける）', en: 'H: Homing missiles' }), icon: it('homing') });
      if (k === 6) out.push({ text: T({ ja: 'かたい敵：何発も当てて倒す', en: 'Tough enemies: take several hits' }), icon: function (c, x, y) { A.stamp(c, foeSpr('tank'), x, y, 0.62); } });
      return out.slice(0, 2);
    },
    init: function (E) { this.lives = 3; this.power = 1; this.weapon = 'vulcan'; },
    setupStage: function (E) {
      var k = E.stage, s = this;
      s.ship = { x: E.W / 2, y: SHIP_Y, inv: 1, shield: s.shieldKeep || false }; s.shieldKeep = false;
      s.shots = []; s.foes = []; s.bullets = []; s.items = []; s.stars = []; s.lasers = []; s.beam = null;
      for (var i = 0; i < 50; i++) s.stars.push({ x: Math.random() * E.W, y: Math.random() * E.H, v: 40 + (i % 3) * 50 });
      s.dead = null; s.goal = 12 + k * 2; s.killed = 0; s.boss = null; s.fireT = 0; s.spawnT = 0.8; s.hitHere = 0; s.bombFx = 0;
    },
    goalText: function (E) { var b = BOSSES[Math.floor((E.stage - 1) / 2)]; return T({ ja: '敵を' + this.goal + '機倒して、ボス「' + b.name.ja + '」をやっつけろ！', en: 'Down ' + this.goal + ' enemies, then beat the ' + b.name.en + '!' }); },
    bossRatio: function () { var b = this.boss, h = 0, m = 0; b.parts.forEach(function (p) { h += Math.max(0, p.hp); m += p.max; }); return h / m; },
    progress: function (E) {
      var s = this;
      if (s.boss) { var r = s.bossRatio(); return { v: 0.8 + 0.2 * (1 - r), text: T({ ja: 'ボス 残り' + Math.ceil(r * 100) + '%', en: 'BOSS ' + Math.ceil(r * 100) + '%' }) }; }
      var left = Math.max(0, s.goal - s.killed); return { v: 0.8 * s.killed / s.goal, text: T({ ja: 'ボスまで あと' + left + '機', en: left + ' to the boss' }) };
    },
    hudRight: function (c, E, x, y) { E.drawHearts(c, x, y, this.lives, 3); },
    // 操作：指を置いた場所からの移動量で動かす。マウスはカーソルに追従
    onDown: function (x, y) { this.drag = { x: x, y: y, sx: this.ship ? this.ship.x : 0, sy: this.ship ? this.ship.y : 0 }; },
    onMove: function (x, y, E, hover) {
      var s = this; if (!s.ship || E.state !== 'play') return;
      if (hover) { s.ship.tx = x; s.ship.ty = Math.max(E.HUD_H + 160, y); return; }
      if (!E.down) return;
      if (!s.drag) s.drag = { x: x, y: y, sx: s.ship.x, sy: s.ship.y };
      s.ship.tx = s.drag.sx + (x - s.drag.x) * 1.2; s.ship.ty = s.drag.sy + (y - s.drag.y) * 1.2;
    },
    onUp: function () { this.drag = null; },
    spawn: function (E) {
      var k = E.stage, s = this, kinds = ['dart', 'dart', 'wave'];
      if (k >= 2) kinds.push('gunner'); if (k >= 4) kinds.push('zig'); if (k >= 6) kinds.push('tank');
      var kind = E.pick(kinds), n = kind === 'dart' ? E.irnd(2, 3 + Math.floor(k / 3)) : 1, x0 = E.rnd(50, E.W - 50);
      for (var i = 0; i < n; i++) {
        var f = { kind: kind, x: kind === 'dart' ? Math.max(30, Math.min(E.W - 30, x0 + (i - (n - 1) / 2) * 46)) : x0, y: E.HUD_H - 30, t: 0, ph: Math.random() * 6, hit: 0 };
        f.hp = kind === 'tank' ? 6 + Math.floor(k / 2) : kind === 'gunner' ? 2 : 1; f.r = kind === 'tank' ? 22 : 16;
        f.vy = kind === 'dart' ? 170 + k * 8 : kind === 'tank' ? 55 : 90 + k * 5; f.cd = E.rnd(0.6, 1.6);
        s.foes.push(f);
      }
    },
    /* ---- 自機の武器 ---- */
    fire: function (E) {
      var s = this, x = s.ship.x, y = s.ship.y - 22, lv = s.power, w = s.weapon;
      if (w === 'vulcan') {
        s.fireT = 0.15;
        var xs = lv === 1 ? [0] : lv === 2 ? [-7, 7] : [-12, 0, 12];
        xs.forEach(function (dx) { s.shots.push({ x: x + dx, y: y, vx: dx * 4, vy: -780, dmg: 1, kind: 'v' }); });
        E.sfx(1200, 0.04, 'square', 0.02, 0.6);
      } else if (w === 'spread') {
        s.fireT = 0.22;
        var n = 2 + lv; // 3〜5発。広がりは控えめ、遠くまでは届かない
        for (var i = 0; i < n; i++) { var a = (i - (n - 1) / 2) * 0.09; s.shots.push({ x: x, y: y, vx: Math.sin(a) * 640, vy: -Math.cos(a) * 640, dmg: 0.8, kind: 's', life: 0.62 }); }
        E.sfx(900, 0.05, 'square', 0.02, 0.5);
      } else if (w === 'homing') {
        s.fireT = 0.42;
        for (i = 0; i < lv + 1; i++) { var d = i % 2 ? 1 : -1; s.shots.push({ x: x + d * 12, y: y + 6, vx: d * (180 + i * 40), vy: -260, dmg: 1.6, kind: 'h', life: 2.5 }); }
        E.sfx(500, 0.08, 'sawtooth', 0.02, 1.6);
      }
    },
    nearestTarget: function (x, y) {
      var s = this, best = null, bd = 1e9;
      s.foes.forEach(function (f) { var d = Math.hypot(f.x - x, f.y - y); if (d < bd && f.y > 100) { bd = d; best = f; } });
      if (s.boss) s.boss.parts.forEach(function (p) { if (p.hp <= 0) return; var px = s.boss.x + p.dx, py = s.boss.y + p.dy, d = Math.hypot(px - x, py - y); if (d < bd) { bd = d; best = { x: px, y: py }; } });
      return best;
    },
    enemyShot: function (E, x, y, ang, sp, o) { var b = { x: x, y: y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp }; if (o) for (var k in o) b[k] = o[k]; this.bullets.push(b); },
    aim: function (x, y) { return Math.atan2(this.ship.y - y, this.ship.x - x); },
    kill: function (E, f) {
      var s = this, pts = f.kind === 'tank' ? 150 : f.kind === 'gunner' ? 60 : 30;
      E.burst(f.x, f.y, s.foeCol(f), 26, 340, 4.5); E.ring(f.x, f.y, '#fff', 50); E.pop(Math.min(20, s.killed % 20)); E.shake(f.kind === 'tank' ? 8 : 3);
      E.addScore(pts); E.text(f.x, f.y - 20, '+' + pts, '#ffe066', 16);
      if (!s.boss) s.killed++;
      var k = E.stage, drop = f.kind === 'tank' ? 0.6 : 0.1;
      if (Math.random() < drop) {
        var kinds = ['power', 'power'];
        for (var w in WEAPON_FROM) if (WEAPON_FROM[w] <= k && w !== s.weapon) kinds.push(w, w);
        if (s.weapon !== 'vulcan' && k >= 2) kinds.push('vulcan');
        if (k >= 3) kinds.push('shield'); if (k >= 4) kinds.push('bomb');
        s.items.push({ type: E.pick(kinds), x: f.x, y: f.y });
      }
      if (!s.boss && s.killed >= s.goal) s.startBoss(E);
    },
    /* ---- ボス ---- */
    startBoss: function (E) {
      var k = E.stage, s = this, id = Math.floor((k - 1) / 2), hard = (k - 1) % 2 === 1, m = hard ? 1.35 : 1, b;
      var P = function (dx, dy, w, h, hp, o) { var p = { dx: dx, dy: dy, w: w, h: h, hp: hp * m, max: hp * m, hit: 0 }; if (o) for (var q in o) p[q] = o[q]; return p; };
      if (id === 0) b = { parts: [P(0, 0, 70, 40, 60, { core: true })], ty: E.HUD_H + 120 };
      else if (id === 1) b = { parts: [P(0, 0, 84, 52, 110, { core: true }), P(-72, 18, 40, 34, 30, { claw: -1 }), P(72, 18, 40, 34, 30, { claw: 1 })], ty: E.HUD_H + 110, dashT: 5 };
      else if (id === 2) { b = { parts: [P(0, 0, 60, 60, 170, { core: true })], ty: E.HUD_H + 150 }; for (var i = 0; i < 4; i++) b.parts.push(P(0, 0, 34, 34, 26, { orb: i })); }
      else if (id === 3) b = { parts: [P(0, -6, 64, 44, 170, { core: true, locked: true }), P(-130, 6, 40, 36, 45, { turret: 1 }), P(-62, 18, 40, 36, 45, { turret: 1 }), P(62, 18, 40, 36, 45, { turret: 1 }), P(130, 6, 40, 36, 45, { turret: 1 })], ty: E.HUD_H + 70, laserT: 3 };
      else b = { parts: [P(0, 0, 96, 96, 520, { core: true })], ty: E.HUD_H + 150, laserT: 4, phase: 1 };
      b.id = id; b.hard = hard; b.x = E.W / 2; b.y = -90; b.t = 0; b.cd = 1.5; b.cd2 = 2; b.ph = 0;
      s.boss = b; s.bullets = [];
      E.text(E.W / 2, 300, 'WARNING!!', '#ff6b6b', 42); E.text(E.W / 2, 350, T(BOSSES[id].name), '#fff', 26);
      E.flash('#ff4d4d', 0.25); E.shake(8); E.sfx(140, 0.6, 'sawtooth', 0.06, 0.5); E.sfx(140, 0.6, 'sawtooth', 0.06, 0.5, 0.7);
    },
    partPos: function (p) { return { x: this.boss.x + p.dx, y: this.boss.y + p.dy }; },
    // 弾が当たったボスの部位（いなければ null）。ロック中のコアには当たっても効かない
    bossPartAt: function (x, y, pad) {
      var b = this.boss; if (!b || b.y < E.HUD_H - 20) return null;
      for (var i = b.parts.length - 1; i >= 0; i--) { var p = b.parts[i]; if (p.hp <= 0) continue; var q = this.partPos(p); if (Math.abs(x - q.x) < p.w / 2 + (pad || 0) && Math.abs(y - q.y) < p.h / 2 + (pad || 0)) return p; }
      return null;
    },
    damagePart: function (E, p, dmg) {
      var s = this, b = s.boss; if (!b || p.hp <= 0) return;
      if (p.core && p.locked) { p.hit = 0.5; return; }
      if (p.core && b.id === 2 && b.parts.some(function (o) { return o.orb !== undefined && o.hp > 0; })) dmg *= 0.3; // スパイラル：子機が残っているとコアは硬い
      dmg *= 1.25; // 自機の攻撃を弱めたぶん、ボス戦が長引きすぎないように
      p.hp -= dmg; p.hit = 1;
      if (p.hp <= 0 && !p.core) {
        var q = s.partPos(p); E.burst(q.x, q.y, '#ffd43b', 40, 380, 5); E.ring(q.x, q.y, '#fff', 70); E.boom(0.2); E.shake(8); E.addScore(300); E.text(q.x, q.y - 20, '+300', '#ffe066', 18);
        if (b.id === 3 && !b.parts.some(function (o) { return o.turret && o.hp > 0; })) { b.parts[0].locked = false; E.text(E.W / 2, 300, T({ ja: 'コアがむき出しに！', en: 'CORE EXPOSED!' }), '#ffe066', 26); }
      }
    },
    updateBoss: function (dt, E) {
      var s = this, b = s.boss, k = E.stage, sh = s.ship, core = b.parts[0], hard = b.hard, a, i, n;
      b.t += dt; b.parts.forEach(function (p) { if (p.hit > 0) p.hit -= dt * 6; });
      if (core.hp <= 0) return s.bossDown(E);
      if (b.id === 2) b.parts.forEach(function (p) { if (p.orb === undefined) return; var an = b.t * 1.6 * (hard ? 1.2 : 1) + p.orb * Math.PI / 2; p.dx = Math.cos(an) * 86; p.dy = Math.sin(an) * 86; });
      if (b.y < b.ty - 1 && !b.dashing) { b.y += (b.ty - b.y) * Math.min(1, dt * 1.5); return; }
      b.cd -= dt; b.cd2 -= dt;
      var spd = hard ? 1.2 : 1;
      if (b.id === 0) { // ドローン：ゆっくり左右。ねらい撃ち
        b.x = E.W / 2 + Math.sin(b.t * 0.8) * 110;
        if (b.cd <= 0) { b.cd = hard ? 1.0 : 1.3; n = hard ? 3 : 1; for (i = 0; i < n; i++) s.enemyShot(E, b.x, b.y + 20, s.aim(b.x, b.y) + (i - (n - 1) / 2) * 0.28, 190); }
        if (hard && b.cd2 <= 0) { b.cd2 = 3.2; for (i = 0; i < 10; i++) s.enemyShot(E, b.x, b.y, i / 10 * 6.283 + b.t, 140); }
      } else if (b.id === 1) { // クラブ：左右に動き、ハサミからねらい撃ち、本体は扇形。ときどき突進
        if (!b.dashing) b.x = E.W / 2 + Math.sin(b.t * 1.1 * spd) * 100;
        b.dashT -= dt;
        if (b.dashT <= 0 && !b.dashing) { b.dashing = 1; b.dashV = 0; b.warn = 0.7; }
        if (b.dashing) {
          if (b.warn > 0) { b.warn -= dt; b.x += (sh.x - b.x) * Math.min(1, dt * 3); }
          else if (b.dashing === 1) { b.y += 520 * dt; if (b.y > 470) b.dashing = 2; }
          else { b.y -= 260 * dt; if (b.y <= b.ty) { b.y = b.ty; b.dashing = 0; b.dashT = hard ? 4 : 5.5; } }
        } else {
          if (b.cd <= 0) { b.cd = hard ? 1.2 : 1.6; n = hard ? 7 : 5; for (i = 0; i < n; i++) s.enemyShot(E, b.x, b.y + 26, Math.PI / 2 + (i - (n - 1) / 2) * 0.22, 170); }
          if (b.cd2 <= 0) { b.cd2 = 0.9; b.parts.forEach(function (p) { if (p.claw && p.hp > 0) { var q = s.partPos(p); s.enemyShot(E, q.x, q.y + 14, s.aim(q.x, q.y), 230); } }); }
        }
      } else if (b.id === 2) { // スパイラル：子機が回り、コアはらせん弾
        b.x = E.W / 2 + Math.sin(b.t * 0.6) * 70;
        b.spiralT = (b.spiralT || 0) + dt; var cyc = b.spiralT % 3.4;
        if (cyc < 2 && b.cd <= 0) { b.cd = hard ? 0.07 : 0.1; a = b.t * 3.2; s.enemyShot(E, b.x, b.y, a, 150); s.enemyShot(E, b.x, b.y, a + Math.PI, 150); if (hard) s.enemyShot(E, b.x, b.y, a + Math.PI / 2, 150); }
        if (b.cd2 <= 0) { b.cd2 = 1.6; b.parts.forEach(function (p) { if (p.orb !== undefined && p.hp > 0) { var q = s.partPos(p); s.enemyShot(E, q.x, q.y, s.aim(q.x, q.y), 200); } }); }
      } else if (b.id === 3) { // バトルシップ：横長の戦艦。砲台を全部こわすとコアが出る。予告つきの縦レーザー
        b.x = E.W / 2 + Math.sin(b.t * 0.5) * 20;
        if (b.cd <= 0) { b.cd = hard ? 0.8 : 1.1; b.parts.forEach(function (p) { if (p.turret && p.hp > 0 && Math.random() < 0.6) { var q = s.partPos(p); s.enemyShot(E, q.x, q.y + 16, s.aim(q.x, q.y) + E.rnd(-0.1, 0.1), 200); } }); }
        if (!core.locked && b.cd2 <= 0) { b.cd2 = 1.5; for (i = 0; i < 12; i++) s.enemyShot(E, b.x, b.y, i / 12 * 6.283 + b.t, 150); }
        b.laserT -= dt;
        if (b.laserT <= 0) { b.laserT = hard ? 3.2 : 4.2; s.lasers.push({ x: sh.x, warn: 0.9, on: 0.6, w: 30 }); if (hard) s.lasers.push({ x: E.rnd(40, E.W - 40), warn: 0.9, on: 0.6, w: 30 }); }
      } else { // ダークスター：最後のボス。リング弾と追尾弾、HPが半分を切ると変身してレーザーの雨
        if (b.phase === 1 && core.hp < core.max / 2) { b.phase = 2; E.flash('#b388ff', 0.5); E.shake(14); E.text(E.W / 2, 300, T({ ja: 'ダークスター 本気モード！', en: 'DARK STAR ENRAGED!' }), '#d0bfff', 26); s.bullets = []; E.sfx(110, 0.8, 'sawtooth', 0.08, 0.4); }
        var p2 = b.phase === 2;
        b.x = E.W / 2 + Math.sin(b.t * (p2 ? 0.9 : 0.6)) * (p2 ? 120 : 90); b.y = b.ty + Math.sin(b.t * 1.3) * (p2 ? 30 : 12);
        if (b.cd <= 0) { b.cd = p2 ? 1.3 : 1.7; n = p2 ? 18 : 14; for (i = 0; i < n; i++) s.enemyShot(E, b.x, b.y, i / n * 6.283 + b.t * 0.7, p2 ? 165 : 145); }
        if (b.cd2 <= 0) { b.cd2 = p2 ? 2.2 : 2.8; for (i = 0; i < (p2 ? 3 : 2); i++) s.enemyShot(E, b.x + (i - 0.5) * 60, b.y + 30, Math.PI / 2, 110, { homing: 2.4, big: true }); }
        b.cd3 = (b.cd3 || 2) - dt; if (b.cd3 <= 0) { b.cd3 = p2 ? 1.1 : 1.6; for (i = -2; i <= 2; i++) s.enemyShot(E, b.x, b.y + 40, s.aim(b.x, b.y) + i * 0.12, 230); }
        if (p2) { b.laserT -= dt; if (b.laserT <= 0) { b.laserT = hard ? 3 : 3.6; s.lasers.push({ x: sh.x, warn: 0.9, on: 0.6, w: 34 }); s.lasers.push({ x: Math.max(30, Math.min(E.W - 30, sh.x + E.pick([-120, 120]))), warn: 0.9, on: 0.6, w: 34 }); } }
      }
      // 突進中のクラブに当たる
      if (b.dashing && Math.abs(sh.x - b.x) < 50 && Math.abs(sh.y - b.y) < 34) s.hurt(E);
      if (core.hp <= 0) return s.bossDown(E);
    },
    bossDown: function (E) {
      var s = this, b = s.boss, k = E.stage;
      for (var a = 0; a < 6; a++) E.firework(b.x + E.rnd(-90, 90), b.y + E.rnd(-40, 40));
      E.burst(b.x, b.y, '#ffd43b', 100, 540, 6); E.boom(0.45); E.shake(18); E.flash('#fff6c0', 0.6);
      s.bullets = []; s.foes = []; s.lasers = []; E.addScore(1000 * k);
      var fb = 0, r = s.hitHere === 0 ? 3 : s.hitHere === 1 ? 2 : 1;
      if (s.lives < 3) { s.lives++; E.text(E.W / 2, 420, T({ ja: 'ライフ +1', en: 'LIFE +1' }), '#ff8aa0', 26); }
      else { fb = 500 * k; s.shieldKeep = true; E.text(E.W / 2, 420, T({ ja: 'ライフ満タンボーナス！ 次はシールド付き', en: 'FULL LIFE BONUS! Next stage with a shield' }), '#ff8aa0', 20); }
      E.text(E.W / 2, 250, T(BOSSES[b.id].name) + ' ' + T({ ja: '撃破！', en: 'DOWN!' }), '#ffe066', 30);
      s.boss = null;
      return E.stageClear(300 * k + fb, r);
    },
    bomb: function (E) {
      var s = this; s.bombFx = 0.6; E.flash('#fff', 0.6); E.shake(14); E.boom(0.35);
      s.bullets = []; s.lasers = []; s.foes.slice().forEach(function (f) { s.kill(E, f); }); s.foes = [];
      if (s.boss) s.boss.parts.forEach(function (p) { if (!p.locked) s.damagePart(E, p, 12); });
      E.text(E.W / 2, 320, T({ ja: 'ボム！', en: 'BOMB!' }), '#ff8787', 44);
    },
    hurt: function (E) {
      var s = this, sh = s.ship; if (sh.inv > 0) return;
      if (sh.shield) { sh.shield = false; sh.inv = 1; E.ring(sh.x, sh.y, '#4dabf7', 70); E.text(sh.x, sh.y - 50, T({ ja: 'シールドで防いだ！', en: 'Shield saved you!' }), '#a5d8ff', 18); E.sfx(700, 0.2, 'triangle', 0.06, 0.5); return; }
      s.lives--; s.hitHere++; sh.inv = 2; s.power = Math.max(1, s.power - 1); s.bullets = [];
      E.burst(sh.x, sh.y, '#7ef0c6', 40, 400, 5); E.shake(12); E.boom(0.3); E.flash('#ff4d4d', 0.3);
      if (s.lives <= 0) s.startDeath(E);
    },
    /* ---- やられ演出（試作）：一瞬止まる → スローで火花 → 大爆発で機体がバラバラに → ゲームオーバー ---- */
    startDeath: function (E) {
      var s = this, sh = s.ship;
      s.dead = { t: 0, pops: 0, blown: false, debris: [] };
      E.sfx(880, 0.9, 'sawtooth', 0.06, 0.15); E.flash('#fff', 0.25);
    },
    updateDeath: function (dt, E) {
      var s = this, d = s.dead, sh = s.ship, slow = d.t < 0.22 ? 0 : 0.22; d.t += dt;
      // 周りの世界はスローモーション
      s.foes.forEach(function (f) { f.y += f.vy * dt * slow; }); s.bullets.forEach(function (b) { b.x += b.vx * dt * slow; b.y += b.vy * dt * slow; }); s.shots.forEach(function (b) { b.x += b.vx * dt * slow; b.y += b.vy * dt * slow; });
      s.stars.forEach(function (st) { st.y += st.v * dt * slow; if (st.y > E.H) st.y -= E.H - E.HUD_H; });
      if (!d.blown) {
        d.pops -= dt; if (d.t > 0.22 && d.pops <= 0) { d.pops = 0.11; var px = sh.x + E.rnd(-18, 18), py = sh.y + E.rnd(-18, 18); E.burst(px, py, E.pick(['#ffd43b', '#ff922b', '#fff']), 10, 200, 3); E.sfx(E.rnd(120, 260), 0.12, 'square', 0.05, 0.4); E.shake(3); }
        if (d.t > 1.25) { // 大爆発
          d.blown = true; E.boom(0.5); E.shake(18); E.flash('#ffe8cc', 0.5);
          E.ring(sh.x, sh.y, '#fff', 160); E.ring(sh.x, sh.y, '#ff922b', 110); E.burst(sh.x, sh.y, '#ffd43b', 60, 520, 5); E.burst(sh.x, sh.y, '#7ef0c6', 30, 380, 4);
          for (var i = 0; i < 9; i++) { var a = i / 9 * 6.283 + E.rnd(-0.3, 0.3), v = E.rnd(160, 330); d.debris.push({ x: sh.x, y: sh.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, r: E.rnd(0, 6), vr: E.rnd(-10, 10), s: E.rnd(5, 10), c: i % 3 ? '#7ef0c6' : WEAPONS[s.weapon].col }); }
          s.bullets.forEach(function (b) { E.burst(b.x, b.y, '#ffa8a8', 3, 80, 2); }); s.bullets = []; s.lasers = [];
        }
      } else {
        d.debris.forEach(function (p) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; p.r += p.vr * dt; if (Math.random() < dt * 14) E.parts.push({ x: p.x, y: p.y, vx: 0, vy: -20, life: 0.5, max: 0.5, c: 'rgba(160,160,160,.7)', s: 4, g: 0 }); });
        if (d.t > 2.35 && !d.over) { d.over = true; E.gameOver({ quiet: true }); }
      }
    },
    drawDeath: function (c, E) {
      var s = this, d = s.dead, sh = s.ship;
      if (!d.blown) { // 回りながら点滅する機体
        c.save(); c.translate(sh.x, sh.y); c.rotate(d.t * d.t * 9); c.translate(-sh.x, -sh.y);
        if (Math.sin(d.t * 50) > -0.3) s.drawShip(c, E, sh.x, sh.y);
        c.restore();
        A.glow(c, sh.x, sh.y, 26 + d.t * 34, '#fff3d6', Math.min(1, d.t * 0.8));
      } else {
        d.debris.forEach(function (p) { A.glow(c, p.x, p.y, p.s * 1.8, '#ff9a3c', 0.6); A.stamp(c, S('deb' + p.c, 28, 28, function (k) { plate(k, [-10, 6, 10, 8, 3, -3, 0, -10], p.c); }), p.x, p.y, p.s / 10, p.r); });
      }
      // 画面のまわりを暗く
      var v = Math.min(0.55, d.t * 0.3), g = c.createRadialGradient(sh.x, sh.y, 60, sh.x, sh.y, 520); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(20,0,10,' + v + ')'); c.fillStyle = g; c.fillRect(0, 0, E.W, E.H);
    },
    hitFoe: function (E, j, dmg, x, y) {
      var s = this, f = s.foes[j]; f.hp -= dmg; f.hit = 1;
      if (f.hp <= 0) { s.foes.splice(j, 1); s.kill(E, f); } else if (x !== undefined) E.burst(x, y, '#fff', 4, 120, 2.5);
    },
    update: function (dt, E) {
      var s = this, sh = s.ship, k = E.stage, i, j, b, f;
      if (s.dead) return s.updateDeath(dt, E);
      if (sh.tx !== undefined) { // 目標へ最大 SHIP_SPEED で近づく（指にぴったりは付いてこない）
        sh.tx = Math.max(20, Math.min(E.W - 20, sh.tx)); sh.ty = Math.max(E.HUD_H + 160, Math.min(E.H - 60, sh.ty));
        var mdx = sh.tx - sh.x, mdy = sh.ty - sh.y, md = Math.hypot(mdx, mdy), mv = SHIP_SPEED * dt;
        if (md <= mv) { sh.x = sh.tx; sh.y = sh.ty; } else { sh.x += mdx / md * mv; sh.y += mdy / md * mv; }
        sh.tilt = Math.max(-1, Math.min(1, mdx / 40));
      }
      if (E.keys.ArrowLeft || E.keys.ArrowRight || E.keys.ArrowUp || E.keys.ArrowDown) sh.tx = undefined;
      if (E.keys.ArrowLeft) sh.x -= 380 * dt; if (E.keys.ArrowRight) sh.x += 380 * dt; if (E.keys.ArrowUp) sh.y -= 380 * dt; if (E.keys.ArrowDown) sh.y += 380 * dt;
      sh.x = Math.max(20, Math.min(E.W - 20, sh.x)); sh.y = Math.max(E.HUD_H + 160, Math.min(E.H - 60, sh.y));
      if (sh.inv > 0) sh.inv -= dt; if (s.bombFx > 0) s.bombFx -= dt;
      s.stars.forEach(function (st) { st.y += st.v * dt; if (st.y > E.H) st.y -= E.H - E.HUD_H; });
      // 武器
      if (s.weapon === 'laser') {
        var bw = 8 + s.power * 6, dps = 6 + s.power * 4, top = E.HUD_H;
        s.beam = { x: sh.x, w: bw };
        for (j = s.foes.length - 1; j >= 0; j--) { f = s.foes[j]; if (f.y < sh.y && Math.abs(f.x - sh.x) < f.r + bw / 2) { if (Math.random() < 0.3) E.burst(f.x, f.y + f.r, '#c5f6fa', 2, 120, 2.5); s.hitFoe(E, j, dps * dt); } }
        if (s.boss) s.boss.parts.forEach(function (p) { var q = s.partPos(p); if (p.hp > 0 && q.y < sh.y && Math.abs(q.x - sh.x) < p.w / 2 + bw / 2) { s.damagePart(E, p, dps * dt); if (Math.random() < 0.3) E.burst(sh.x, q.y + p.h / 2, '#c5f6fa', 2, 140, 2.5); } });
        s.laserSnd = (s.laserSnd || 0) - dt; if (s.laserSnd <= 0) { s.laserSnd = 0.12; E.sfx(1600 + Math.random() * 200, 0.08, 'sawtooth', 0.012); }
      } else { s.beam = null; s.fireT -= dt; if (s.fireT <= 0) s.fire(E); }
      if (!s.boss) { s.spawnT -= dt; if (s.spawnT <= 0) { s.spawn(E); s.spawnT = Math.max(0.55, 1.5 - k * 0.08) * E.rnd(0.8, 1.2); } }
      // 自分の弾
      for (i = s.shots.length - 1; i >= 0; i--) {
        b = s.shots[i]; var gone = false;
        if (b.kind === 'h') { b.life -= dt; var tg = s.nearestTarget(b.x, b.y); var sp = Math.hypot(b.vx, b.vy); if (tg) { var want = Math.atan2(tg.y - b.y, tg.x - b.x), cur = Math.atan2(b.vy, b.vx), d = Math.atan2(Math.sin(want - cur), Math.cos(want - cur)); cur += Math.max(-5 * dt, Math.min(5 * dt, d)); sp = Math.min(560, sp + 700 * dt); b.vx = Math.cos(cur) * sp; b.vy = Math.sin(cur) * sp; } if (Math.random() < 0.5) E.parts.push({ x: b.x, y: b.y, vx: 0, vy: 0, life: 0.25, max: 0.25, c: '#f783ac', s: 3, g: 0 }); if (b.life <= 0) gone = true; }
        if (b.kind === 's') { b.life -= dt; if (b.life <= 0) gone = true; }
        b.x += b.vx * dt; b.y += b.vy * dt;
        for (j = s.foes.length - 1; j >= 0 && !gone; j--) { f = s.foes[j]; if (Math.abs(b.x - f.x) < f.r && Math.abs(b.y - f.y) < f.r) { gone = true; s.hitFoe(E, j, b.dmg, b.x, b.y); } }
        if (!gone && s.boss) { var p = s.bossPartAt(b.x, b.y); if (p) { gone = true; s.damagePart(E, p, b.dmg); E.burst(b.x, b.y, p.locked ? '#888' : '#ffd43b', 4, 160, 2.5); } }
        if (gone || b.y < E.HUD_H - 20 || b.y > E.H + 20 || b.x < -20 || b.x > E.W + 20) s.shots.splice(i, 1);
      }
      if (E.state !== 'play') return;
      // 敵
      for (i = s.foes.length - 1; i >= 0; i--) {
        f = s.foes[i]; f.t += dt; if (f.hit > 0) f.hit -= dt * 6;
        f.y += f.vy * dt;
        if (f.kind === 'wave') f.x += Math.cos(f.t * 3 + f.ph) * 120 * dt;
        if (f.kind === 'zig') f.x += (Math.sin(f.t * 2.2 + f.ph) > 0 ? 1 : -1) * 150 * dt;
        if (f.kind === 'gunner' && f.y > E.HUD_H + 60 && f.y < 420) { f.vy = 30; f.cd -= dt; if (f.cd <= 0) { f.cd = Math.max(0.8, 1.8 - k * 0.08); s.enemyShot(E, f.x, f.y + 12, s.aim(f.x, f.y), 200 + k * 8); } }
        if (f.kind === 'tank' && k >= 7) { f.cd -= dt; if (f.cd <= 0) { f.cd = 1.6; for (var a = 0; a < 3; a++) s.enemyShot(E, f.x, f.y + 20, Math.PI / 2 + (a - 1) * 0.35, 180); } }
        f.x = Math.max(20, Math.min(E.W - 20, f.x));
        if (Math.abs(f.x - sh.x) < f.r + 10 && Math.abs(f.y - sh.y) < f.r + 12) { s.foes.splice(i, 1); s.kill(E, f); s.hurt(E); if (E.state !== 'play') return; continue; }
        if (f.y > E.H + 40) s.foes.splice(i, 1);
      }
      if (s.boss) { s.updateBoss(dt, E); if (E.state !== 'play') return; }
      // 予告つきレーザー
      for (i = s.lasers.length - 1; i >= 0; i--) {
        var L = s.lasers[i];
        if (L.warn > 0) { L.warn -= dt; if (L.warn <= 0) { E.sfx(200, 0.5, 'sawtooth', 0.05, 0.5); E.shake(5); } }
        else { L.on -= dt; if (Math.abs(sh.x - L.x) < L.w / 2 + 6) { s.hurt(E); if (E.state !== 'play') return; } if (L.on <= 0) s.lasers.splice(i, 1); }
      }
      // 敵の弾
      for (i = s.bullets.length - 1; i >= 0; i--) {
        b = s.bullets[i];
        if (b.homing > 0) { b.homing -= dt; var an = Math.atan2(sh.y - b.y, sh.x - b.x), cu = Math.atan2(b.vy, b.vx), dd = Math.atan2(Math.sin(an - cu), Math.cos(an - cu)); cu += Math.max(-1.6 * dt, Math.min(1.6 * dt, dd)); b.vx = Math.cos(cu) * 120; b.vy = Math.sin(cu) * 120; }
        b.x += b.vx * dt; b.y += b.vy * dt;
        var hr = b.big ? 12 : 8;
        if (Math.abs(b.x - sh.x) < hr && Math.abs(b.y - sh.y) < hr + 2) { s.bullets.splice(i, 1); s.hurt(E); if (E.state !== 'play') return; i = Math.min(i, s.bullets.length); continue; }
        if (b.y > E.H + 10 || b.y < E.HUD_H - 10 || b.x < -10 || b.x > E.W + 10) s.bullets.splice(i, 1);
      }
      // アイテム
      for (i = s.items.length - 1; i >= 0; i--) {
        var it = s.items[i]; it.y += 110 * dt;
        if (Math.abs(it.x - sh.x) < 30 && Math.abs(it.y - sh.y) < 30) {
          s.items.splice(i, 1); E.sfx(880, 0.2, 'triangle', 0.07, 2); E.ring(it.x, it.y, ITEM_COL[it.type] || '#ffe066', 60);
          if (it.type === 'power') { if (s.power < 3) { s.power++; E.text(sh.x, sh.y - 50, T({ ja: 'パワーアップ！', en: 'POWER UP!' }), '#ff922b', 22); } else { E.addScore(300); E.text(sh.x, sh.y - 50, '+300', '#ffe066', 20); } }
          else if (WEAPONS[it.type]) { s.weapon = it.type; s.shots = []; E.text(sh.x, sh.y - 50, T(WEAPONS[it.type]) + '!', WEAPONS[it.type].col, 24); E.flash(WEAPONS[it.type].col, 0.15); }
          else if (it.type === 'shield') { sh.shield = true; E.text(sh.x, sh.y - 50, T({ ja: 'シールド！', en: 'SHIELD!' }), '#a5d8ff', 22); }
          else if (it.type === 'bomb') s.bomb(E);
        } else if (it.y > E.H + 20) s.items.splice(i, 1);
      }
    },
    foeCol: function (f) { return { dart: '#ff6b9e', wave: '#b197fc', gunner: '#ff922b', zig: '#38d9a9', tank: '#868e96' }[f.kind]; },
    drawItem: function (c, type, x, y, r) {
      A.glow(c, x, y, r * 2.1, ITEM_COL[type] || '#ffe066', 0.75); A.stamp(c, itemSpr(type), x, y, r / 13);
    },
    drawShip: function (c, E, x, y) {
      var t = E.t, f = 0.85 + 0.12 * Math.sin(t * 47) + 0.08 * Math.sin(t * 83), tilt = this.ship ? this.ship.tilt || 0 : 0;
      A.glow(c, x, y + 20, 20, '#ff9a3c', 0.6); c.save(); c.translate(x, y); c.rotate(tilt * 0.1); c.scale(1 - Math.abs(tilt) * 0.16, 1);
      drawFlame(c, 's', '#ff8a2a', 0, 15, 0.62, 0.85 * f); drawFlame(c, 'b', '#4fd6ff', -5, 15, 0.3, 0.5 * f); drawFlame(c, 'b', '#4fd6ff', 5, 15, 0.3, 0.5 * f);
      A.stamp(c, shipSpr(this.weapon), 0, 0); c.restore();
    },
    drawFoe: function (c, E, f) {
      var k = f.kind, x = f.x, y = f.y, fl = 0.8 + 0.2 * Math.sin(E.t * 40 + f.ph); A.glow(c, x, y, k === 'tank' ? 36 : 26, this.foeCol(f), 0.5);
      if (k === 'dart') { drawFlame(c, 'p', '#ff6fb0', x, y - 9, 0.45, 0.7 * fl, true); }
      else if (k === 'gunner') { drawFlame(c, 'b', '#4fd6ff', x - 6, y - 8, 0.35, 0.42 * fl, true); drawFlame(c, 'b', '#4fd6ff', x + 6, y - 8, 0.35, 0.42 * fl, true); }
      else if (k === 'tank') { drawFlame(c, 's', '#ff8a2a', x - 9, y - 18, 0.5, 0.5 * fl, true); drawFlame(c, 's', '#ff8a2a', x + 9, y - 18, 0.5, 0.5 * fl, true); }
      A.stamp(c, foeSpr(k, f.hit > 0), x, y, 1, k === 'wave' ? f.t * 1.5 : 0);
    },
    // ボスの絵（5体それぞれ）
    drawBoss: function (c, E) {
      var s = this, b = s.boss, core = b.parts[0], i, t = E.t;
      c.save(); c.translate(b.x, b.y);
      if (b.dashing === 1 && b.warn > 0) { // 突進の予告：赤い帯と下向きの矢印
        var hh = 520 - b.y; c.globalAlpha = 0.45 + 0.25 * Math.sin(t * 30); c.drawImage(strip('dash', [[0, '#ff3b3b'], [0.06, 'rgba(255,60,60,.9)'], [0.12, 'rgba(255,60,60,.4)'], [0.88, 'rgba(255,60,60,.4)'], [0.94, 'rgba(255,60,60,.9)'], [1, '#ff3b3b']]), -50, 0, 100, hh);
        c.fillStyle = '#fff'; for (i = 0; i < 4; i++) { var yy = 60 + i * 60 + (t * 160) % 60; if (yy < hh - 20) { P(c, [-20, yy - 12, 0, yy, 20, yy - 12, 20, yy - 2, 0, yy + 10, -20, yy - 2]); c.fill(); } } c.globalAlpha = 1;
      }
      if (b.id === 0) {
        A.glow(c, 0, 4, 74, '#74c0fc', 0.6); drawFlame(c, 'b', '#4fd6ff', -24, 14, 0.6, 0.45 + 0.08 * Math.sin(t * 40)); drawFlame(c, 'b', '#4fd6ff', 24, 14, 0.6, 0.45 + 0.08 * Math.sin(t * 43)); bossPart(c, 'drone', 0, 0, core.hit);
        for (i = -1; i <= 1; i++) { var on = Math.sin(t * 8 + i) > 0; A.glow(c, i * 22, 8, 12, on ? '#ffe066' : '#ff8787', 0.9); A.stamp(c, S('bl' + on, 12, 12, on ? function (k) { A.ball(k, 0, 0, 4.4, '#ffe066'); } : function (k) { A.ball(k, 0, 0, 4.4, '#ff6b6b'); }), i * 22, 8); }
      } else if (b.id === 1) {
        A.glow(c, 0, 0, 78, '#ff7b4a', 0.55); b.parts.forEach(function (p) { if (!p.claw || p.hp <= 0) return; c.lineCap = 'round'; [['#2a1420', 10], ['#8d99b0', 7], ['#dfe6f0', 2]].forEach(function (q) { c.strokeStyle = q[0]; c.lineWidth = q[1]; c.beginPath(); c.moveTo(p.claw * 34, 2); c.quadraticCurveTo(p.claw * 52, -8, p.dx, p.dy); c.stroke(); }); c.lineCap = 'butt'; });
        bossPart(c, 'crab', 0, 0, core.hit); b.parts.forEach(function (p) { if (p.claw && p.hp > 0) bossPart(c, 'claw', p.dx, p.dy, p.hit, 0, p.claw); });
      } else if (b.id === 2) {
        var shielded = b.parts.some(function (o) { return o.orb !== undefined && o.hp > 0; });
        A.stamp(c, S('orbit', 184, 184, function (k) { k.strokeStyle = 'rgba(120,90,220,.35)'; k.lineWidth = 7; k.beginPath(); k.arc(0, 0, 86, 0, 6.283); k.stroke(); k.strokeStyle = 'rgba(214,196,255,.85)'; k.lineWidth = 1.6; k.setLineDash([14, 8]); k.stroke(); }), 0, 0, 1, b.t);
        A.glow(c, 0, 0, 62, '#9775fa', 0.7); bossPart(c, 'spiral', 0, 0, core.hit, -b.t * 2); A.glow(c, 0, 0, 20, '#e3d4ff', 0.9); A.stamp(c, S('spc', 24, 24, function (k) { A.ball(k, 0, 0, 9, '#f3f0ff', 'glass'); }), 0, 0);
        if (shielded) A.stamp(c, S('bub', 90, 90, function (k) { k.fillStyle = rad(k, 0, 0, 42, [[0, 'rgba(208,191,255,0)'], [0.75, 'rgba(208,191,255,.18)'], [0.95, 'rgba(224,210,255,.95)'], [1, 'rgba(224,210,255,0)']]); k.fillRect(-45, -45, 90, 90); k.strokeStyle = 'rgba(255,255,255,.7)'; k.lineWidth = 2; k.beginPath(); k.arc(0, 0, 34, 3.6, 4.6); k.stroke(); }), 0, 0, 1, 0, 0.7 + 0.3 * Math.sin(t * 6));
        b.parts.forEach(function (p) { if (p.orb === undefined || p.hp <= 0) return; A.glow(c, p.dx, p.dy, 28, '#da77f2', 0.6); bossPart(c, 'orb', p.dx, p.dy, p.hit); });
      } else if (b.id === 3) {
        for (i = -2; i <= 2; i++) drawFlame(c, 'g', '#58f08a', i * 62, -30, 1, 0.6 + 0.08 * Math.sin(t * 40 + i), true); bossPart(c, 'battle', 0, 0);
        for (i = 0; i < 8; i++) { var lit = Math.sin(t * 3 + i) > 0.3; if (lit) A.glow(c, -135 + i * 38, -23, 11, '#ffe066', 0.8); c.fillStyle = lit ? '#fff0a0' : '#3c475e'; c.fillRect(-140 + i * 38, -26, 10, 6); }
        if (core.locked) bossPart(c, 'core0', core.dx, core.dy, core.hit); else { A.glow(c, core.dx, core.dy, 46, '#ff4d6d', 0.9); bossPart(c, 'core1', core.dx, core.dy, core.hit); A.glow(c, 0, -6, 15 + Math.sin(t * 10) * 3, '#ffffff', 1); }
        b.parts.forEach(function (p) { if (p.turret && p.hp > 0) bossPart(c, 'turret', p.dx, p.dy, p.hit); else if (p.turret) { A.soft(c, p.dx, p.dy, 18, 15, 0.9); A.glow(c, p.dx, p.dy, 14 + 3 * Math.sin(t * 9 + p.dx), '#ff7a2e', 0.7); } });
      } else {
        var p2 = b.phase === 2, n = p2 ? 2 : 1; A.glow(c, 0, 0, p2 ? 130 : 112, p2 ? '#ff4d6d' : '#b197fc', 0.6 + 0.15 * Math.sin(t * 5));
        bossPart(c, 'star' + n, 0, 0, 0, b.t * (p2 ? 1.6 : 0.8)); bossPart(c, 'ball' + n, 0, 0, core.hit); var ey = (6 + Math.abs(Math.sin(t * 2)) * 6) / 12;
        c.save(); c.scale(1, ey); A.stamp(c, S('eye' + n, 40, 34, function (k) { k.fillStyle = rad(k, 0, 0, 15, [[0, '#fff'], [0.75, p2 ? '#ffe3e0' : '#efe8ff'], [1, p2 ? '#ff9c92' : '#b59cff']]); k.beginPath(); k.ellipse(0, 0, 14, 12, 0, 0, 6.283); k.fill(); k.strokeStyle = 'rgba(12,2,28,.9)'; k.lineWidth = 1.4; k.stroke(); }), 0, 0); c.restore();
        A.stamp(c, S('pup' + n, 16, 16, function (k) { A.ball(k, 0, 0, 5.4, p2 ? '#d11a24' : '#5f30d8'); k.fillStyle = '#12021e'; k.beginPath(); k.arc(0, 0, 2.2, 0, 6.283); k.fill(); }), 0, 0);
      }
      c.restore();
      // ボスの体力バー
      var r = s.bossRatio(), bw = E.W - 80, by = E.HUD_H + 10; c.fillStyle = 'rgba(10,14,32,.8)'; E.rr(c, 38, by - 2, bw + 4, 12, 5); c.fill(); c.fillStyle = 'rgba(255,255,255,.2)'; c.fillRect(40, by, bw, 8);
      if (r > 0) { c.fillStyle = '#d42b3f'; c.fillRect(40, by, bw * r, 8); c.fillStyle = '#ff6b6b'; c.fillRect(40, by, bw * r, 5); c.fillStyle = 'rgba(255,255,255,.6)'; c.fillRect(40, by + 1, bw * r, 1.6); }
    },
    // 面の背景（面が変わった時だけ作り直す）
    drawSky: function (c, E, k) {
      var s = this, d = SKY[(k - 1) % 10]; if (s._skyK !== k) { s._skyK = k; s._base = s._mid = null; if (d.base) s._base = A.layer(W, BH, d.base, 1.5); if (d.mid) s._mid = A.layer(W, BH, d.mid, 1.5); }
      if (s._base) c.drawImage(s._base, -22, -24 + 16 * Math.sin(E.t * 0.07), W + 44, BH + 24);
      if (s._mid) { var o = E.t * d.speed % BH; c.drawImage(s._mid, -20, o - BH, W + 40, BH + 0.6); c.drawImage(s._mid, -20, o, W + 40, BH); }
    },
    draw: function (c, E) {
      var s = this, k = E.stage || 1, H = E.H, top = E.HUD_H; s.drawSky(c, E, k);
      if (!s.ship) return;
      // 流れる星（地面の面では細かいちり）
      var dust = SKY[(k - 1) % 10].dust; c.fillStyle = '#fff'; s.stars.forEach(function (st, i) { var m = i % 3; c.globalAlpha = (dust ? 0.16 : 0.34) + m * 0.14; c.fillRect(st.x, st.y, 1.2 + m * 0.3, 2 + m * 4); }); c.globalAlpha = 1;
      // 予告レーザー
      s.lasers.forEach(function (L) {
        if (L.warn > 0) { c.globalAlpha = 0.75 + 0.25 * Math.sin(E.t * 30); c.drawImage(strip('warn', [[0, '#ffd0d0'], [0.06, '#ff4d4d'], [0.14, 'rgba(255,50,50,.42)'], [0.86, 'rgba(255,50,50,.42)'], [0.94, '#ff4d4d'], [1, '#ffd0d0']]), L.x - L.w / 2, top, L.w, H); c.globalAlpha = 1; c.strokeStyle = '#fff'; c.setLineDash([8, 8]); c.lineDashOffset = -E.t * 90; c.lineWidth = 2; c.beginPath(); c.moveTo(L.x, top); c.lineTo(L.x, H); c.stroke(); c.setLineDash([]); c.lineDashOffset = 0; }
        else c.drawImage(strip('hot', [[0, 'rgba(255,40,80,0)'], [0.17, 'rgba(255,50,90,.55)'], [0.22, '#ff3560'], [0.36, '#ff7d92'], [0.43, '#fff'], [0.57, '#fff'], [0.64, '#ff7d92'], [0.78, '#ff3560'], [0.83, 'rgba(255,50,90,.55)'], [1, 'rgba(255,40,80,0)']]), L.x - L.w * 0.86, top, L.w * 1.72, H);
      });
      s.items.forEach(function (it) { var p = 0.5 + 0.5 * Math.sin(E.t * 6); c.strokeStyle = 'rgba(255,255,255,' + (0.85 - p * 0.5) + ')'; c.lineWidth = 1.6; c.beginPath(); c.arc(it.x, it.y, 16 + p * 5, 0, 6.283); c.stroke(); s.drawItem(c, it.type, it.x, it.y, 13); });
      s.foes.forEach(function (f) { s.drawFoe(c, E, f); });
      if (s.boss) s.drawBoss(c, E);
      s.shots.forEach(function (b) { A.stamp(c, shotSpr(b.kind), b.x, b.y, 1, b.kind === 'h' ? Math.atan2(b.vy, b.vx) : 0); });
      if (s.beam && E.state === 'play') {
        var bm = s.beam, y1 = s.ship.y - 20, w = bm.w * (1.9 + 0.12 * Math.sin(E.t * 60)); c.drawImage(strip('beam', [[0, 'rgba(40,190,240,0)'], [0.22, 'rgba(40,190,240,.5)'], [0.3, 'rgba(70,214,250,.95)'], [0.41, '#e6fdff'], [0.59, '#e6fdff'], [0.7, 'rgba(70,214,250,.95)'], [0.78, 'rgba(40,190,240,.5)'], [1, 'rgba(40,190,240,0)']]), bm.x - w / 2, top, w, y1 - top); A.glow(c, bm.x, y1, bm.w * 1.5, '#8ff0ff', 1);
      }
      var B0 = bulletSpr(false), B1 = bulletSpr(true); s.bullets.forEach(function (b) { A.stamp(c, b.big ? B1 : B0, b.x, b.y); });
      var sh = s.ship;
      if (s.dead) s.drawDeath(c, E);
      else if (!(sh.inv > 0 && Math.sin(E.t * 40) > 0) || E.state !== 'play') s.drawShip(c, E, sh.x, sh.y);
      if (sh.shield) A.stamp(c, S('shield', 72, 72, function (k) { k.fillStyle = rad(k, 0, 0, 33, [[0, 'rgba(120,200,255,.05)'], [0.7, 'rgba(120,200,255,.2)'], [0.9, 'rgba(190,232,255,.95)'], [1, 'rgba(120,200,255,0)']]); k.fillRect(-36, -36, 72, 72); k.strokeStyle = 'rgba(255,255,255,.85)'; k.lineWidth = 2.4; k.lineCap = 'round'; k.beginPath(); k.arc(0, 0, 25, 3.6, 4.7); k.stroke(); }), sh.x, sh.y, 1, 0, 0.75 + 0.25 * Math.sin(E.t * 6));
      if (s.bombFx > 0) { var br = (0.6 - s.bombFx) * 1400; c.fillStyle = 'rgba(255,250,235,' + s.bombFx * 0.5 + ')'; c.beginPath(); c.arc(sh.x, sh.y, br, 0, 6.283); c.fill(); c.strokeStyle = 'rgba(255,176,90,' + s.bombFx * 1.5 + ')'; c.lineWidth = 14; c.stroke(); }
      if (E.state === 'play') {
        var wp = WEAPONS[s.weapon];
        E.outlined(c, T(wp) + ' Lv' + s.power, 14, E.HUD_H + (s.boss ? 32 : 22), 14, wp.col, 'left');
        if (s.killed === 0 && !s.boss) E.outlined(c, T({ ja: 'どこでも指を置いて動かそう', en: 'Touch anywhere and slide' }), E.W / 2, E.H - 70, 16, 'rgba(255,255,255,.8)');
      }
    }
  });
})();
