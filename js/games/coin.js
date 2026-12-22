/* コインラッシュ：財布でお金を集めて、ステージごとの目標額を貯めるとクリア。全10ステージ。
   お金：10円・100円・500円・千円札・一万円札（一万円札はフィーバー中だけ）
   ペナルティ：爆弾（ライフ-1）・請求書（貯金が減る）・氷（財布がこおって遅くなる）・ニセコイン（コンボが0）
   コンボはためた分が残り、取りこぼすと少しずつ減る。25ごとにフィーバー。フィーバー中に目標額に届いたら、フィーバーが終わるまで稼ぎ放題 */
(function () {
  var FEVER_KEEP = 8; // フィーバー明けに残すゲージ（25のうち。約3割）
  var T = function (o) { return E.T(o); };
  // r：大きさ（取れる幅にも効く）。高いお金ほど小さく、速く落ちる（sp）＝取りにくい
  var MONEY = {
    c10:    { v: 10,    r: 15, sp: 0.9,  from: 1, name: { ja: '10円玉', en: '¥10 coin' } },
    c100:   { v: 100,   r: 14, sp: 1,    from: 1, name: { ja: '100円玉', en: '¥100 coin' } },
    c500:   { v: 500,   r: 12, sp: 1.15, from: 2, name: { ja: '500円玉：大きく稼げる', en: '¥500 coin: big money' } },
    b1000:  { v: 1000,  r: 10, from: 3, name: { ja: '千円札：ひらひら落ちてくる', en: '¥1,000 bill: flutters down' }, bill: true },
    b10000: { v: 10000, r: 7,  from: 99, name: { ja: '一万円札', en: '¥10,000 bill' }, bill: true }
  };
  var BAD = {
    bomb:   { from: 1, name: { ja: '爆弾：ライフが減る', en: 'Bomb: lose a life' } },
    invoice:{ from: 2, name: { ja: '請求書：貯金が減る！', en: 'Invoice: you pay money!' } },
    ice:    { from: 4, name: { ja: '氷：財布がこおって遅くなる！', en: 'Ice: your wallet freezes!' } },
    fake:   { from: 6, name: { ja: 'ニセコイン：コンボが0に！', en: 'Fake coin: combo drops to 0!' } }
  };
  var MUL_MAX = 3; // コンボ倍率の上限（運しだいで一瞬でクリアしないように）
  function comboMul(c) { return Math.min(MUL_MAX, 1 + Math.floor(c / 10)); }
  function weighted(m) { var tot = 0, x; for (x in m) tot += m[x]; var r = Math.random() * tot; for (x in m) { r -= m[x]; if (r < 0) return x; } return x; }

  /* ---- ここから絵 ----（背景は面ごとに1枚作り置き＝s._bg、小さな絵は A.spr） */
  var TAU = 6.283, WH = [255, 255, 255];
  function ell(c, x, y, rx, ry, rot) { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, TAU); c.fill(); }
  function poly(c, p) { c.beginPath(); for (var i = 0; i < p.length; i += 2) c[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]); c.closePath(); c.fill(); }
  function lin(c, x0, y0, x1, y1, st) { var g = c.createLinearGradient(x0, y0, x1, y1); st.forEach(function (s, i) { g.addColorStop(i / (st.length - 1), s); }); return g; }
  function put(c, L, x, y, w, h) { c.drawImage(L, x - w / 2, y - h / 2, w, h); }
  // コインの面：打ち出した金属（ギザギザのふち・玉のならび・浮き出た数字）。半径20で描く
  var METAL = { c10: ['#d9874a', '10', '#5c2708'], c100: ['#cfd6e0', '100', '#38424f'], c500: ['#f4c02c', '500', '#6b4300'] };
  function coinFace(type) {
    return A.spr('coin-f' + type, 44, 44, function (c) {
      var m = METAL[type], b = A.hex(m[0]), i, a; c.fillStyle = lin(c, -14, -15, 14, 15, [A.css(A.mix(b, WH, 0.8)), A.css(A.mul(b, 1.02)), A.css(A.mix(b, WH, 0.35)), A.css(A.mul(b, 0.5))]); ell(c, 0, 0, 20, 20);
      c.strokeStyle = A.css(A.mul(b, 0.36)); c.lineWidth = 1.3; c.beginPath(); c.arc(0, 0, 19.6, 0, TAU); c.stroke();
      c.fillStyle = lin(c, -13, -13, 13, 13, [A.css(A.mul(b, 0.68)), A.css(b), A.css(A.mix(b, WH, 0.6))]); ell(c, 0, 0, 16.4, 16.4); c.fillStyle = lin(c, -13, -13, 13, 13, [A.css(A.mix(b, WH, 0.55)), A.css(A.mul(b, 1.04)), A.css(A.mul(b, 0.8))]); ell(c, 0, 0, 15.4, 15.4);
      for (i = 0; i < 28; i++) { a = i / 28 * TAU; c.fillStyle = A.css(A.mul(b, 0.55)); ell(c, Math.cos(a) * 17.9 + 0.4, Math.sin(a) * 17.9 + 0.4, 0.95, 0.95); c.fillStyle = A.css(A.mix(b, WH, 0.7)); ell(c, Math.cos(a) * 17.9, Math.sin(a) * 17.9, 0.75, 0.75); }
      [-1, 1].forEach(function (s) { for (i = 0; i < 5; i++) { a = 1.571 + s * (0.42 + i * 0.36); [[0.6, 0.45], [0, 1]].forEach(function (q) { c.fillStyle = A.css(q[1] < 1 ? A.mul(b, 0.5) : A.mix(b, WH, 0.42)); ell(c, Math.cos(a) * 12.8 + q[0], Math.sin(a) * 12.8 + q[0], 2.7, 1.25, a + 1.2 * s); }); } });
      var f = m[1].length > 2 ? 14.5 : 20; c.font = '900 ' + f + 'px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = 'rgba(255,255,255,.8)'; c.fillText(m[1], -0.7, 0); c.fillStyle = m[2]; c.fillText(m[1], 0.4, 1.1);
    }, 4);
  }
  // コインの横のふち（ギザ）
  function coinRim(type) { return A.spr('coin-r' + type, 44, 44, function (c) { var b = A.hex(METAL[type][0]); c.fillStyle = A.css(A.mul(b, 0.3)); ell(c, 0, 0, 21, 21); c.save(); c.beginPath(); c.arc(0, 0, 20, 0, TAU); c.clip(); for (var y = -20; y < 20; y += 2) { c.fillStyle = A.css(A.mul(b, 0.78 - y * 0.008)); c.fillRect(-20, y, 40, 1.3); } c.restore(); }, 3); }
  function sheen() { return A.spr('coin-sheen', 44, 44, function (c) { c.save(); c.beginPath(); c.arc(0, 0, 19, 0, TAU); c.clip(); c.rotate(0.6); c.fillStyle = lin(c, -12, 0, 6, 0, ['rgba(255,255,255,0)', 'rgba(255,255,255,.95)', 'rgba(255,255,255,0)']); c.fillRect(-12, -26, 18, 52); c.restore(); }, 2); }
  function coin(c, x, y, r, rot, type) {
    var k = Math.cos(rot), w = Math.abs(k) * r, d = Math.sin(rot) * (k < 0 ? -1 : 1) * 1.3, u = 44 / 40;
    if (type === 'c500') A.glow(c, x, y, r * 2, '#ffe27a', 0.55);
    put(c, A.spr('coin-sh', 48, 48, function (q) { var g = q.createRadialGradient(0, 0, 8, 0, 0, 22); g.addColorStop(0, 'rgba(12,20,45,.6)'); g.addColorStop(0.72, 'rgba(12,20,45,.38)'); g.addColorStop(1, 'rgba(12,20,45,0)'); q.fillStyle = g; q.fillRect(-24, -24, 48, 48); }, 1), x + 2.5, y + 3.5, (w + 3) * 2.6, r * 2.66);
    put(c, coinRim(type), x - d, y, (w + 2) * 2 * u, r * 2 * u); if (w > 1) put(c, coinFace(type), x + d, y, w * 2 * u, r * 2 * u);
    var g = Math.pow(Math.abs(Math.cos(rot - 0.5)), 10); if (g > 0.05 && w > 3) { var ga = c.globalAlpha; c.globalAlpha = ga * g * 0.75; put(c, sheen(), x + d, y, w * 2 * u, r * 2 * u); c.globalAlpha = ga; }
  }
  // お札：たてに細かく切って波うたせる
  function bill(c, x, y, ang, big, rot) {
    var w = big ? 40 : 42, h = big ? 20 : 21, S = A.spr('coin-b' + big, w + 4, h + 4, function (q) {
      var a = big ? ['#ffe9a8', '#e2b14e', '#7a4a08'] : ['#d4ecfb', '#7fb6e2', '#174a7c'], i; q.translate(-w / 2, -h / 2); q.fillStyle = a[2]; q.fillRect(-1, -1, w + 2, h + 2); q.fillStyle = lin(q, 0, 0, w, h, ['#fffdf2', a[0], a[1]]); q.fillRect(0, 0, w, h);
      q.strokeStyle = a[2]; q.lineWidth = 0.9; q.strokeRect(1.8, 1.8, w - 3.6, h - 3.6); q.lineWidth = 0.35; q.globalAlpha = 0.55; for (i = 0; i < 9; i++) { q.beginPath(); for (var X = 3; X < w - 3; X += 1.5) q.lineTo(X, h / 2 + Math.sin(X * 0.4 + i * 0.7) * (h / 2 - 3.4)); q.stroke(); } q.globalAlpha = 1;
      q.fillStyle = 'rgba(255,255,255,.85)'; ell(q, w * 0.875, h / 2, 3.3, 5.4); q.strokeStyle = a[2]; q.lineWidth = 0.7; q.beginPath(); q.ellipse(w * 0.875, h / 2, 3.3, 5.4, 0, 0, TAU); q.stroke(); for (i = 0; i < 5; i++) { q.fillStyle = a[1]; ell(q, w * 0.875 + Math.cos(i * 1.257 - 1.57) * 1.6, h / 2 + Math.sin(i * 1.257 - 1.57) * 2, 1.1, 1.1); }
      if (big) { q.fillStyle = lin(q, 0, 2, 0, h - 2, ['#fff', '#ffb0e0', '#a8f0ff', '#fff6a0', '#fff']); q.fillRect(3.4, 2.4, 3, h - 4.8); }
      q.font = '900 ' + (big ? 8.5 : 10) + 'px system-ui'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.lineWidth = 2; q.strokeStyle = 'rgba(255,255,255,.9)'; q.lineJoin = 'round'; q.strokeText(big ? '10000' : '1000', w * 0.4, h / 2 + 0.8); q.fillStyle = a[2]; q.fillText(big ? '10000' : '1000', w * 0.4, h / 2 + 0.8);
    }, 5), W = S.lw, H = S.lh, n = 8, i, p = (rot || 0) * 1.3;
    A.glow(c, x, y, big ? 40 : 30, big ? '#ffd23c' : '#bfe6ff', big ? 0.95 : 0.6); c.save(); c.translate(x, y); c.rotate(ang); c.fillStyle = 'rgba(12,20,45,.28)'; c.fillRect(-w / 2 + 3, -h / 2 + 5, w, h);
    for (i = 0; i < n; i++) { var u = i / n, dy = Math.sin(p + u * 5) * 2, d2 = Math.sin(p + (u + 1 / n) * 5) * 2, sh = Math.cos(p + (u + 0.5 / n) * 5), q = W / n; c.save(); c.transform(1, (d2 - dy) / q, 0, 1, -W / 2 + W * u, dy); c.drawImage(S, S.width * u, 0, S.width / n, S.height, 0, -H / 2, q + 0.3, H); c.fillStyle = sh > 0 ? 'rgba(255,255,255,' + sh * 0.26 + ')' : 'rgba(10,20,60,' + -sh * 0.2 + ')'; c.fillRect(i ? 0 : 1, -H / 2 + 1, q - (i % (n - 1) ? 0 : 1), H - 2); c.restore(); }
    c.restore();
  }
  function invoice(c, x, y, ang) {
    A.glow(c, x, y, 34, '#ff5a4a', 0.6);
    A.stamp(c, A.spr('coin-inv', 40, 50, function (q) {
      var i, p = [-15, -19, 15, -19, 15, 17]; for (i = 1; i < 8; i++) p.push(15 - i * 30 / 8, i % 2 ? 20 : 17); p.push(-15, 17); q.save(); q.translate(2, 3); q.fillStyle = 'rgba(12,20,45,.35)'; poly(q, p); q.restore(); q.fillStyle = '#8a3a3a'; q.save(); q.scale(1.07, 1.055); poly(q, p); q.restore(); q.fillStyle = lin(q, -15, -19, 15, 19, ['#ffffff', '#fbf4ea', '#d8ccc4']); poly(q, p);
      q.fillStyle = lin(q, 0, -19, 0, -12, ['#ff6a5a', '#d8282e']); q.fillRect(-15, -19, 30, 7); q.fillStyle = 'rgba(255,255,255,.9)'; q.fillRect(-11, -16.6, 14, 2); q.fillStyle = '#9aa0ac'; for (i = 0; i < 4; i++) { q.fillRect(-11, -8.5 + i * 4.6, 13 - i % 2 * 4, 1.6); q.fillRect(6, -8.5 + i * 4.6, 5, 1.6); }
      q.fillStyle = 'rgba(255,246,240,.92)'; ell(q, 4, 9, 8, 8); q.strokeStyle = '#e02430'; q.lineWidth = 2.5; q.beginPath(); q.arc(4, 9, 8, 0, TAU); q.stroke(); q.fillStyle = '#e02430'; q.font = '900 10px system-ui'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('¥−', 4, 9.6); q.fillStyle = 'rgba(120,90,90,.28)'; poly(q, [-15, -12, -9, -12, -15, 2]);
    }, 4), x, y, 1, ang);
  }
  function ice(c, x, y, t) {
    A.glow(c, x, y, 36, '#8fdcff', 0.8);
    A.stamp(c, A.spr('coin-ice', 46, 46, function (q) {
      q.fillStyle = 'rgba(10,40,90,.35)'; E.rr(q, -14, -12, 34, 34, 7); q.fill(); q.fillStyle = '#2a6fb4'; E.rr(q, -17, -17, 34, 34, 6); q.fill(); q.fillStyle = lin(q, -16, -16, 16, 16, ['#f2fcff', '#a8e0fa', '#58a8e2']); E.rr(q, -16, -16, 32, 32, 5); q.fill();
      q.fillStyle = 'rgba(255,255,255,.8)'; poly(q, [-15, -14, 14, -14, 9, -9, -10, -9]); q.fillStyle = 'rgba(255,255,255,.45)'; poly(q, [-14, -15, -10, -9, -10, 10, -14, 14]); q.fillStyle = 'rgba(20,80,160,.32)'; poly(q, [14, -14, 14, 14, -14, 14, -9, 10, 10, 10, 10, -9]);
      q.lineCap = 'round'; [['#1f5fa0', 3.4], ['#ffffff', 1.7]].forEach(function (s) { q.strokeStyle = s[0]; q.lineWidth = s[1]; for (var i = 0; i < 6; i++) { q.save(); q.rotate(i * TAU / 6); q.beginPath(); q.moveTo(0, 0); q.lineTo(0, -9.4); q.moveTo(-2.8, -8.2); q.lineTo(0, -5.4); q.lineTo(2.8, -8.2); q.stroke(); q.restore(); } });
    }, 4), x, y, 1, Math.sin(t * 2) * 0.15);
  }
  // ニセコイン：本物（回る金・銀・銅）とも爆弾とも分かるよう、回らない紫のコインに✕、紫に点滅する光、ひび割れ
  function fake(c, x, y, t) {
    var p = 0.5 + 0.5 * Math.sin(t * 9); A.glow(c, x, y, 32 + p * 8, '#c04dff', 0.6 + p * 0.4);
    A.stamp(c, A.spr('coin-fake', 40, 40, function (q) {
      q.fillStyle = '#1f0a38'; ell(q, 0, 0, 16.6, 16.6); q.fillStyle = lin(q, -11, -12, 11, 12, ['#e2a8ff', '#8a42c8', '#4a1c80']); ell(q, 0, 0, 15.4, 15.4); q.fillStyle = lin(q, -9, -9, 9, 9, ['#34124f', '#5a2a88', '#6e3aa0']); ell(q, 0, 0, 11.6, 11.6);
      q.strokeStyle = '#1f0a38'; q.lineWidth = 1.2; q.beginPath(); q.moveTo(10, -11.6); q.lineTo(7.6, -7); q.lineTo(10, -5); q.lineTo(8.8, -1.4); q.moveTo(-12, 8.6); q.lineTo(-8.6, 6.6); q.lineTo(-8, 10); q.stroke();
      q.lineCap = 'round'; [['#1f0a38', 7], ['#ff9af0', 4.2], ['#ffffff', 1.4]].forEach(function (s) { q.strokeStyle = s[0]; q.lineWidth = s[1]; q.beginPath(); q.moveTo(-5.6, -5.6); q.lineTo(5.6, 5.6); q.moveTo(5.6, -5.6); q.lineTo(-5.6, 5.6); q.stroke(); });
    }, 4), x, y);
  }
  function drawItem(c, it, t) {
    switch (it.type) {
      case 'c10': coin(c, it.x, it.y, 15, it.rot, 'c10'); break;
      case 'c100': coin(c, it.x, it.y, 14, it.rot, 'c100'); break;
      case 'c500': coin(c, it.x, it.y, 12, it.rot, 'c500'); break;
      case 'b1000': bill(c, it.x, it.y, Math.sin(it.rot * 0.6) * 0.5, false, it.rot); break;
      case 'b10000': bill(c, it.x, it.y, Math.sin(it.rot * 0.6) * 0.5, true, it.rot); break;
      case 'bomb': E.drawBomb(c, it.x, it.y, 14, t); break;
      case 'invoice': invoice(c, it.x, it.y, Math.sin(it.rot * 0.7) * 0.3); break;
      case 'ice': ice(c, it.x, it.y, t + it.x); break;
      case 'fake': fake(c, it.x, it.y, t + it.x); break;
    }
  }

  /* 革のさいふ（幅88・高さ44）。n は中に見えるお金の量 0〜3、gold はフィーバー中 */
  function wallet(n, gold) {
    return A.spr('coin-w' + n + gold, 112, 84, function (c) {
      var L = gold ? '#f0b52e' : '#c9622e', D = A.css2(L, 0.5), i; c.lineJoin = 'round'; // 中心が (s.x, PY+4)
      c.fillStyle = D; E.rr(c, -45, -29, 90, 40, 11); c.fill(); c.fillStyle = lin(c, 0, -28, 0, -6, [A.css2(L, 1.16), A.css2(L, 0.86)]); E.rr(c, -43.6, -27.6, 87.2, 36, 10); c.fill(); c.fillStyle = lin(c, 0, -24, 0, 0, ['#3a1c1a', '#6a3326']); E.rr(c, -39, -23, 78, 28, 7); c.fill();
      // 中のお金
      if (n > 1) { [[-20, -21, -0.12, false], [16, -22, 0.1, n > 2]].forEach(function (b) { c.save(); c.translate(b[0], b[1]); c.rotate(b[2]); c.fillStyle = b[3] ? '#7a4a08' : '#174a7c'; c.fillRect(-19, -9, 38, 24); c.fillStyle = lin(c, 0, -8, 0, 14, b[3] ? ['#ffeeb0', '#e2b14e'] : ['#dff2ff', '#86bbe4']); c.fillRect(-18, -8, 36, 22); c.strokeStyle = b[3] ? 'rgba(122,74,8,.6)' : 'rgba(23,74,124,.55)'; c.lineWidth = 0.8; c.strokeRect(-15.6, -5.6, 31, 20); c.restore(); }); }
      if (n > 0) [[-30, -9, 'c10'], [-14, -13, 'c100'], [2, -10, 'c500'], [18, -13, 'c10'], [31, -9, 'c100']].slice(0, n > 1 ? 5 : 3).forEach(function (q, i) { put(c, coinRim(q[2]), q[0] + 0.8, q[1] + 1, 22, 21); put(c, coinFace(q[2]), q[0], q[1], 22, 21); });
      // 前の革
      c.save(); E.rr(c, -44, -14, 88, 44, 11); c.clip(); A.fill(c, 'leather', L, -44, -14, 88, 44); c.fillStyle = lin(c, 0, -14, 0, 30, ['rgba(255,240,200,.38)', 'rgba(255,255,255,0)', 'rgba(50,8,20,.42)']); c.fillRect(-44, -14, 88, 44); c.fillStyle = lin(c, -44, 0, 44, 0, ['rgba(255,240,210,.25)', 'rgba(255,255,255,0)', 'rgba(50,8,20,.3)']); c.fillRect(-44, -14, 88, 44);
      c.fillStyle = A.css2(L, 0.74); c.fillRect(-44, -14, 88, 9); c.fillStyle = 'rgba(255,235,200,.5)'; c.fillRect(-44, -14, 88, 1.6); c.fillStyle = 'rgba(40,5,15,.4)'; c.fillRect(-44, -5, 88, 1.6); c.restore();
      c.strokeStyle = D; c.lineWidth = 1.8; E.rr(c, -44, -14, 88, 44, 11); c.stroke();
      c.setLineDash([4, 2.8]); c.lineWidth = 1.5; [['rgba(60,15,10,.55)', 0.8], ['#ffe8c0', 0]].forEach(function (s) { c.strokeStyle = s[0]; c.save(); c.translate(0, s[1]); E.rr(c, -39.5, -1.5, 79, 27, 8); c.stroke(); c.restore(); }); c.setLineDash([]);
      // 留め具のベルトと金ボタン
      c.fillStyle = D; E.rr(c, 17, -21, 22, 36, 9); c.fill(); c.fillStyle = lin(c, 17, 0, 39, 0, [A.css2(L, 1.22), A.css2(L, 0.98), A.css2(L, 0.72)]); E.rr(c, 18.3, -20, 19.4, 33.6, 8); c.fill(); A.ball(c, 28, 3, 6.4, '#ffcf3f', 'metal'); c.strokeStyle = '#8a5a08'; c.lineWidth = 1; c.beginPath(); c.arc(28, 3, 6.4, 0, TAU); c.stroke(); c.beginPath(); c.arc(28, 3, 3.6, 0, TAU); c.stroke();
      c.strokeStyle = 'rgba(255,240,205,.45)'; c.lineWidth = 2.2; c.lineCap = 'round'; c.beginPath(); c.moveTo(-34, 4); c.quadraticCurveTo(-37, 10, -35, 18); c.stroke();
    }, 3);
  }
  function crust() { return A.spr('coin-crust', 116, 84, function (c) { c.fillStyle = 'rgba(30,90,160,.55)'; E.rr(c, -51, -29, 102, 58, 9); c.fill(); c.fillStyle = lin(c, -50, -28, 50, 28, ['rgba(245,253,255,.82)', 'rgba(160,220,250,.52)', 'rgba(110,185,236,.62)']); E.rr(c, -50, -28, 100, 56, 8); c.fill(); c.fillStyle = 'rgba(255,255,255,.75)'; poly(c, [-44, -23, -14, -23, -30, 22, -44, 22]); c.fillStyle = 'rgba(255,255,255,.4)'; poly(c, [2, -23, 12, -23, -4, 22, -14, 22]); c.fillStyle = 'rgba(255,255,255,.95)'; for (var i = 0; i < 9; i++) ell(c, -44 + i * 11, -28 + (i % 2), 8, 4); for (i = 0; i < 9; i++) { c.fillStyle = i % 2 ? '#e4f7ff' : '#a8dcf8'; poly(c, [-48 + i * 11, 26, -40 + i * 11, 26, -44 + i * 11, 33 + (i * 5) % 8]); } c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(46, -18); c.lineTo(30, -6); c.lineTo(38, 6); c.lineTo(24, 16); c.moveTo(30, -6); c.lineTo(20, -10); c.stroke(); }, 3); }

  /* 背景。座標は画面のまま（-20〜440、-20〜740）。床は y=512 から、操作エリアは y=610 から */
  var FL = 512;
  function sky(c, st, sun, col) { c.fillStyle = lin(c, 0, -20, 0, FL, st); c.fillRect(-20, -20, 460, 760); if (sun) { A.glow(c, sun[0], sun[1], sun[2] * 5, col || '#fff3c0', 0.8); c.fillStyle = '#fffbe6'; ell(c, sun[0], sun[1], sun[2], sun[2]); } }
  function floor(c, kind, col, n) { A.fill(c, kind, col, -20, FL, 460, 230); c.strokeStyle = 'rgba(40,25,50,.2)'; c.lineWidth = 1.4; if (n) { c.beginPath(); for (var i = -n; i <= n; i++) { c.moveTo(210 + i * 34, FL); c.lineTo(210 + i * 84, 740); } for (i = 0; i < 6; i++) { var y = FL + 8 + i * i * 7 + i * 9; c.moveTo(-20, y); c.lineTo(440, y); } c.stroke(); } c.fillStyle = lin(c, 0, FL, 0, FL + 34, ['rgba(20,20,60,.38)', 'rgba(20,20,60,0)']); c.fillRect(-20, FL, 460, 34); c.fillStyle = lin(c, 0, FL + 30, 0, 740, ['rgba(255,250,220,.24)', 'rgba(20,20,60,.1)']); c.fillRect(-20, FL + 30, 460, 200); }
  function win(c, x, y, w, h, lit) { c.fillStyle = '#fffaf0'; c.fillRect(x - 2.5, y - 2.5, w + 5, h + 5); c.fillStyle = lit ? lin(c, 0, y, 0, y + h, ['#fff0b0', '#ffc868']) : lin(c, x, y, x + w, y + h, ['#bfe4f6', '#6fa8cc']); c.fillRect(x, y, w, h); c.fillStyle = '#fffaf0'; c.fillRect(x + w / 2 - 1, y, 2, h); c.fillRect(x, y + h * 0.45, w, 2); c.fillStyle = 'rgba(60,40,60,.25)'; c.fillRect(x - 3.5, y + h + 2.5, w + 7, 3); }
  function awn(c, x, y, w, h, col) { var n = Math.round(w / 13), i, s = w / n; A.soft(c, x + w / 2, y + h + 6, w * 0.55, 12, 0.35); for (i = 0; i < n; i++) { c.fillStyle = i % 2 ? '#fff8ec' : col; poly(c, [x + i * s, y, x + (i + 1) * s, y, x + (i + 1) * s * 1.04 - w * 0.02, y + h, x + i * s * 1.04 - w * 0.02, y + h]); ell(c, x + (i + 0.5) * s * 1.04 - w * 0.02, y + h, s * 0.52, 5); } c.fillStyle = lin(c, 0, y, 0, y + h, ['rgba(255,255,255,.35)', 'rgba(40,20,60,.2)']); c.fillRect(x - w * 0.02, y, w * 1.04, h); }
  function shop(c, x, w, top, wall, col, seed, lit) {
    var W = A.hex(wall); c.save(); c.beginPath(); c.rect(x, top, w, FL - top); c.clip(); A.fill(c, 'plaster', wall, x, top, w, FL - top); c.fillStyle = lin(c, x, 0, x + w, 0, ['rgba(255,250,220,.25)', 'rgba(255,255,255,0)', 'rgba(30,20,70,.2)']); c.fillRect(x, top, w, FL - top); c.restore(); c.fillStyle = A.css(A.mul(W, 0.72)); c.fillRect(x - 3, top - 8, w + 6, 10); c.fillStyle = A.css(A.mul(W, 1.1)); c.fillRect(x - 3, top - 8, w + 6, 3);
    for (var i = 0; i < 2; i++) { win(c, x + w * (0.16 + i * 0.42), top + 20, w * 0.24, 36, lit || (seed + i) % 3 === 0); c.fillStyle = '#7a4a30'; c.fillRect(x + w * (0.13 + i * 0.42), top + 62, w * 0.3, 6); A.bush(c, x + w * (0.28 + i * 0.42), top + 63, w * 0.26, seed + i, [120, 170, 84]); for (var j = 0; j < 4; j++) { c.fillStyle = ['#ff7a8a', '#ffd84a', '#ffffff'][(j + seed) % 3]; ell(c, x + w * (0.2 + i * 0.42 + j * 0.05), top + 57 + j % 2 * 4, 2.4, 2.4); } }
    var y = FL - 92; c.fillStyle = '#5a3a34'; c.fillRect(x + 7, y + 22, w - 14, FL - y - 22); c.fillStyle = lin(c, 0, y + 22, 0, FL, ['#ffe9b4', '#f2b868']); c.fillRect(x + 10, y + 24, w * 0.55, 46); c.fillStyle = '#8a5a3c'; c.fillRect(x + 10, y + 70, w * 0.55, FL - y - 70); c.fillStyle = lin(c, 0, y, 0, FL, ['#a8d8ec', '#6a9ab8']); c.fillRect(x + w * 0.68, y + 26, w * 0.24, FL - y - 28);
    for (i = 0; i < 3; i++) for (j = 0; j < 4; j++) A.ball(c, x + 17 + j * w * 0.13, y + 64 - i * 7 + j % 2, 4.6, ['#ff8a4a', '#e8503c', '#ffd23c', '#8ac04a', '#d07ad0'][(seed + i) % 5], 'matte'); awn(c, x + 3, y, w - 6, 26, col);
  }
  function lamp(c, x, y, h, on) { A.soft(c, x + 5, y, 16, 4, 0.4); c.fillStyle = lin(c, x - 3, 0, x + 3, 0, ['#8a90a8', '#4a4e68', '#2e3048']); c.fillRect(x - 2.4, y - h, 4.8, h); c.fillRect(x - 6, y - 8, 12, 8); c.fillRect(x - 5, y - h * 0.72, 10, 3); if (on) A.glow(c, x, y - h - 12, 46, '#ffdf8a', 0.9); c.fillStyle = on ? '#fff2b8' : '#f4f2e4'; poly(c, [x - 7, y - h - 22, x + 7, y - h - 22, x + 5, y - h, x - 5, y - h]); c.fillStyle = '#4a4e68'; poly(c, [x - 10, y - h - 21, x, y - h - 31, x + 10, y - h - 21]); }
  function flags(c, y, sag) { var cs = ['#ff7a6a', '#ffd24a', '#6ac48a', '#6ab0f0', '#e88ad0']; c.strokeStyle = 'rgba(90,70,90,.7)'; c.lineWidth = 1.2; c.beginPath(); for (var x = -20; x <= 440; x += 10) c.lineTo(x, y + Math.sin((x + 20) / 460 * Math.PI) * sag); c.stroke(); for (var i = 0; i < 17; i++) { x = -12 + i * 27; var yy = y + Math.sin((x + 30) / 460 * Math.PI) * sag; c.fillStyle = cs[i % 5]; poly(c, [x, yy, x + 20, yy, x + 10, yy + 21]); c.fillStyle = 'rgba(255,255,255,.3)'; poly(c, [x, yy, x + 10, yy, x + 10, yy + 21]); } }
  function pillar(c, x, w, top, col, gold) { var b = A.hex(col); A.soft(c, x + 8, FL + 4, w, 9, 0.4); c.fillStyle = lin(c, x - w / 2, 0, x + w / 2, 0, [A.css(A.mul(b, 0.86)), A.css(A.mix(b, WH, 0.6)), A.css(b), A.css(A.mul(b, 0.62))]); c.fillRect(x - w / 2, top, w, FL - top); for (var i = 1; i < 6; i++) { c.fillStyle = 'rgba(70,50,80,.16)'; c.fillRect(x - w / 2 + i * w / 6, top + 20, 1.8, FL - top - 40); c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(x - w / 2 + i * w / 6 + 1.8, top + 20, 1.2, FL - top - 40); } [[top, 9, 1.4], [top + 9, 8, 1.2], [FL - 10, 10, 1.4], [FL - 19, 9, 1.22]].forEach(function (q, j) { c.fillStyle = lin(c, x - w * 0.7, 0, x + w * 0.7, 0, gold ? ['#d89a2a', '#fff0a8', '#e8b03a', '#8a5a10'] : [A.css(A.mul(b, 0.9)), '#ffffff', A.css(A.mul(b, 0.7))]); c.fillRect(x - w * q[2] / 2, q[0], w * q[2], q[1]); }); }
  function rays(c, x, y, n, len, col, a) { var b = A.hex(col); for (var i = 0; i < n; i++) { var g = 1.571 + (i - (n - 1) / 2) * 0.26; c.fillStyle = lin(c, x, y, x + Math.cos(g) * len, y + Math.sin(g) * len, [A.css(b, a), A.css(b, 0)]); poly(c, [x - 5, y, x + 5, y, x + Math.cos(g - 0.06) * len, y + Math.sin(g - 0.06) * len, x + Math.cos(g + 0.06) * len, y + Math.sin(g + 0.06) * len].reduce(function (p, v, j) { p.push(v); return p; }, [])); } }
  function heap(c, x, y, w, h, seed) { var r = A.rng(seed), i; A.soft(c, x, y, w * 0.6, 10, 0.5); c.fillStyle = lin(c, 0, y - h, 0, y, ['#ffe58a', '#e0a02c', '#9a5f14']); c.beginPath(); c.moveTo(x - w / 2, y); c.quadraticCurveTo(x - w * 0.2, y - h * 0.9, x, y - h); c.quadraticCurveTo(x + w * 0.22, y - h * 0.9, x + w / 2, y); c.fill(); for (i = 0; i < w * 0.9; i++) { var k = r() * 2 - 1, t = Math.pow(1 - Math.abs(k), 0.8), X = x + k * w * 0.48, Y = y - r() * h * t; c.fillStyle = '#8a5510'; ell(c, X + 0.5, Y + 1.2, 5.4, 2.7); c.fillStyle = r() < 0.6 ? '#ffd650' : '#fff0a0'; ell(c, X, Y, 5, 2.4); } }
  function chest(c, x, y, s) { A.soft(c, x + 4, y, s * 0.7, 8, 0.5); c.save(); c.translate(x - s / 2, y - s * 0.42); A.block(c, 0, 0, s, s * 0.42, 3, '#9a5a2c'); c.fillStyle = '#ffd04a'; [0.08, 0.46, 0.84].forEach(function (k) { c.fillRect(s * k, 0, s * 0.08, s * 0.42); }); c.restore(); c.fillStyle = '#6a3818'; c.beginPath(); c.moveTo(x - s / 2, y - s * 0.5); c.quadraticCurveTo(x, y - s * 1.1, x + s / 2, y - s * 0.5); c.fill(); c.strokeStyle = '#ffd04a'; c.lineWidth = 3; c.stroke(); heap(c, x, y - s * 0.4, s * 0.9, s * 0.26, 3); }
  var BG = [
    // 1 商店街
    function (c) { sky(c, ['#6fb8f0', '#cdeafb', '#fff3d8'], [330, 150, 20]); A.cloud(c, 90, 190, 46, 0.95); A.cloud(c, 300, 262, 36, 0.9); A.skyline(c, 460, 400, 110, '#b4cfe4', 4); shop(c, -24, 112, 340, '#f6dcb4', '#e8604a', 1); shop(c, 92, 116, 312, '#f3c0ac', '#3f9a78', 2); shop(c, 212, 110, 346, '#d8e6ee', '#4a86d0', 3); shop(c, 326, 120, 322, '#f4e2a0', '#e08a3a', 4); flags(c, 262, 34); floor(c, 'cobble', '#e6d6c0'); lamp(c, 90, 528, 120); lamp(c, 322, 528, 120); },
    // 2 噴水の広場
    function (c) { sky(c, ['#5aaef0', '#bfe6fb', '#f2fbea'], [90, 170, 20]); A.cloud(c, 310, 180, 50, 0.95); A.cloud(c, 160, 270, 34, 0.85); A.ridge(c, 460, 740, 400, 26, '#a9cbd8', 5, 90); [[10, 96, '#d0604a'], [104, 82, '#5a8ac8'], [318, 84, '#cf8a3c'], [414, 98, '#7a9a4a']].forEach(function (h, i) { A.house(c, h[0], 494, h[1], h[2], ['#f8ead0', '#f2dccc', '#eef0f4', '#f8e8c0'][i]); }); A.tree(c, 56, 520, 104, 'round', 3, [112, 176, 84]); A.tree(c, 366, 520, 112, 'round', 8, [112, 176, 84]); A.tree(c, -8, 526, 90, 'round', 5, [128, 186, 88]); floor(c, 'cobble', '#d8d4ce');
      A.soft(c, 214, 534, 104, 16, 0.45); var st = ['#d8dce4', '#ffffff', '#c4cad8', '#8a90a8']; c.fillStyle = lin(c, 120, 0, 300, 0, st); E.rr(c, 118, 500, 184, 30, 9); c.fill(); c.fillStyle = lin(c, 0, 494, 0, 508, ['#bff0ff', '#4fb4e2']); ell(c, 210, 502, 86, 9); c.fillStyle = lin(c, 196, 0, 226, 0, st); c.fillRect(200, 430, 20, 72); c.fillStyle = lin(c, 160, 0, 262, 0, st); c.beginPath(); c.moveTo(158, 440); c.quadraticCurveTo(170, 466, 210, 466); c.quadraticCurveTo(250, 466, 262, 440); c.fill(); c.fillStyle = '#7fd4f4'; ell(c, 210, 440, 50, 6); c.fillStyle = lin(c, 200, 0, 220, 0, st); c.fillRect(204, 400, 12, 40);
      c.strokeStyle = 'rgba(214,244,255,.85)'; c.lineCap = 'round'; [-1, 1].forEach(function (s) { [18, 34, 54, 78].forEach(function (d, i) { c.lineWidth = 4 - i * 0.6; c.beginPath(); c.moveTo(210, 398); c.quadraticCurveTo(210 + s * d * 0.6, 366 - i * 4, 210 + s * d, i < 2 ? 438 : 500); c.stroke(); }); }); A.glow(c, 210, 392, 30, '#ffffff', 0.8); },
    // 3 港
    function (c) { sky(c, ['#4fa8ec', '#b4e2f8', '#fdf3dc'], [340, 170, 22]); A.cloud(c, 80, 170, 44, 0.95); A.cloud(c, 230, 240, 34, 0.85); A.ridge(c, 460, 740, 386, 24, '#9fc0d4', 9, 110); A.fill(c, 'water', '#4fa6d6', -20, 398, 460, 130); c.fillStyle = lin(c, 0, 398, 0, FL, ['rgba(230,248,255,.6)', 'rgba(255,255,255,0)']); c.fillRect(-20, 398, 460, 114);
      c.fillStyle = lin(c, 44, 0, 82, 0, ['#fff', '#ffffff', '#b8c0d0']); poly(c, [50, 262, 76, 262, 84, 404, 42, 404]); c.fillStyle = '#e8604a'; poly(c, [48.5, 290, 77.5, 290, 79.4, 322, 46.6, 322]); poly(c, [45, 354, 81, 354, 83, 384, 43, 384]); c.fillStyle = '#4a5a78'; c.fillRect(46, 256, 34, 7); c.fillStyle = '#ffe79a'; c.fillRect(52, 236, 22, 20); A.glow(c, 63, 246, 34, '#fff0a0', 0.8); c.fillStyle = '#e8604a'; poly(c, [48, 237, 63, 220, 78, 237]); A.rock(c, 62, 410, 40, 4, [168, 164, 160]);
      c.fillStyle = '#8a5a3a'; c.fillRect(236, 268, 5, 170); c.fillRect(306, 292, 4, 140); [[238, 280, 62, 54], [238, 340, 76, 62], [308, 302, 44, 40], [308, 348, 54, 52]].forEach(function (s) { c.fillStyle = lin(c, s[0] - s[2] / 2, 0, s[0] + s[2] / 2, 0, ['#ffffff', '#fbf2e0', '#d0c4c0']); c.beginPath(); c.moveTo(s[0] - s[2] / 2, s[1]); c.lineTo(s[0] + s[2] / 2, s[1]); c.quadraticCurveTo(s[0] + s[2] * 0.62, s[1] + s[3] / 2, s[0] + s[2] / 2, s[1] + s[3]); c.lineTo(s[0] - s[2] / 2, s[1] + s[3]); c.quadraticCurveTo(s[0] - s[2] * 0.38, s[1] + s[3] / 2, s[0] - s[2] / 2, s[1]); c.fill(); }); c.fillStyle = '#e8604a'; poly(c, [238, 262, 264, 268, 238, 276]); c.fillStyle = lin(c, 0, 420, 0, 474, ['#b8743c', '#6a3a22']); c.beginPath(); c.moveTo(176, 418); c.lineTo(384, 414); c.quadraticCurveTo(372, 470, 340, 474); c.lineTo(214, 474); c.quadraticCurveTo(184, 460, 176, 418); c.fill(); c.fillStyle = '#ffd880'; c.fillRect(186, 432, 188, 4); c.fillStyle = 'rgba(255,255,255,.55)'; for (var i = 0; i < 7; i++) ell(c, 200 + i * 28, 474 + i % 2 * 3, 18, 3); c.strokeStyle = '#fff'; c.lineWidth = 2; [[140, 220], [170, 240], [110, 250]].forEach(function (b) { c.beginPath(); c.moveTo(b[0] - 9, b[1] - 3); c.quadraticCurveTo(b[0] - 4, b[1] - 7, b[0], b[1]); c.quadraticCurveTo(b[0] + 4, b[1] - 7, b[0] + 9, b[1] - 3); c.stroke(); });
      c.save(); c.translate(-20, FL); A.wood(c, 460, 230, '#c89a68', 21, false, 5); c.restore(); c.fillStyle = 'rgba(255,240,200,.18)'; c.fillRect(-20, FL, 460, 230); c.fillStyle = 'rgba(40,20,40,.45)'; c.fillRect(-20, FL, 460, 4); [20, 396].forEach(function (x) { A.soft(c, x + 4, 536, 22, 6, 0.5); c.fillStyle = lin(c, x - 11, 0, x + 11, 0, ['#8a94a8', '#4a5268', '#2a3044']); c.fillRect(x - 9, 512, 18, 24); E.rr(c, x - 13, 504, 26, 11, 5); c.fill(); }); [[74, 34], [346, 38], [106, 24]].forEach(function (b, i) { A.soft(c, b[0] + 4, 532, b[1] * 0.7, 6, 0.5); A.block(c, b[0] - b[1] / 2, 532 - b[1], b[1], b[1], 2, ['#c88a4a', '#b87a44', '#d8a05c'][i], 'matte'); }); },
    // 4 雪の広場
    function (c) { sky(c, ['#3f6cba', '#8fb8e6', '#f6dfe4']); var r = A.rng(4), i; for (i = 0; i < 40; i++) { c.fillStyle = 'rgba(255,255,255,.8)'; ell(c, r() * 460 - 20, r() * 300, 1 + r(), 1 + r()); } A.ridge(c, 460, 740, 380, 40, '#a4c0e4', 7, 70); [[4, 110, '#fafdff'], [112, 88, '#f4f9ff'], [330, 92, '#fafdff'], [420, 104, '#f4f9ff']].forEach(function (h, i) { A.house(c, h[0], 498, h[1], h[2], ['#d88a6a', '#c8a07a', '#b87a7a', '#d8a868'][i], { lit: 1 }); }); floor(c, 'snow', '#eef4fc');
      var sh = A.shadow; A.shadow = function () {}; A.tree(c, 214, 528, 210, 'pine', 6, [50, 128, 96]); A.shadow = sh; A.soft(c, 222, 530, 60, 9, 0.4); for (i = 0; i < 4; i++) { var y = 528 - 210 * (0.12 + i * 0.27), w = 210 * (0.42 - i * 0.085); c.fillStyle = 'rgba(255,255,255,.85)'; for (var j = -2; j < 3; j++) ell(c, 214 + j * w * 0.44, y - 4 + Math.abs(j), w * 0.2, 5); for (j = -3; j < 4; j++) { var cx = 214 + j * w * 0.27, cy = y - 24 + (3 - Math.abs(j)) * 3; A.glow(c, cx, cy, 14, '#ffe08a', 0.7); A.ball(c, cx, cy, 5, ['#ff5a5a', '#ffd23c', '#5ab8ff', '#ff8ad0'][(i + j + 4) % 4]); } } A.glow(c, 214, 268, 60, '#fff0a0', 0.8); E.drawStar(c, 214, 268, 15); lamp(c, 74, 530, 128, 1); lamp(c, 356, 530, 128, 1); [[20, 22], [120, 16], [398, 20]].forEach(function (b, i) { A.soft(c, b[0], 536, b[1], 5, 0.35); A.block(c, b[0] - b[1] / 2, 536 - b[1], b[1], b[1], 2, ['#ff6a6a', '#5ab8a0', '#ffc84a'][i]); c.fillStyle = '#fff6e0'; c.fillRect(b[0] - 1.6, 536 - b[1], 3.4, b[1]); }); },
    // 5 銀行のロビー
    function (c) { A.fill(c, 'plaster', '#bcdccb', -20, -20, 460, 540); c.fillStyle = lin(c, 0, 0, 0, FL, ['rgba(120,150,150,.42)', 'rgba(255,248,220,.1)', 'rgba(200,170,130,.24)']); c.fillRect(-20, -20, 460, 540); [96, 210, 324].forEach(function (x, i) { A.glow(c, x, 300, 110, '#fff6d8', 0.7); c.fillStyle = '#b89a6a'; c.beginPath(); c.arc(x, 236, 42, Math.PI, 0); c.lineTo(x + 42, 420); c.lineTo(x - 42, 420); c.fill(); c.fillStyle = lin(c, 0, 196, 0, 416, ['#8fcaf0', '#e2f5fc', '#fff4d4']); c.beginPath(); c.arc(x, 236, 36, Math.PI, 0); c.lineTo(x + 36, 415); c.lineTo(x - 36, 415); c.fill(); A.bush(c, x - 10, 415, 46, i + 3, [140, 184, 120]); c.fillStyle = '#c8aa78'; c.fillRect(x - 1.6, 200, 3.4, 216); c.fillRect(x - 36, 236, 72, 3); c.fillRect(x - 36, 322, 72, 3); }); c.fillStyle = lin(c, 0, 122, 0, 164, ['#f6ecd4', '#c8b088']); c.fillRect(-20, 126, 460, 32); c.fillStyle = '#e0b040'; c.fillRect(-20, 156, 460, 4); floor(c, 'concrete', '#efe6d6', 7);
      c.save(); c.translate(70, 440); A.wood(c, 280, 72, '#a8683c', 24, true, 7); c.fillStyle = lin(c, 0, 0, 0, 72, ['rgba(255,240,200,.3)', 'rgba(40,10,30,.3)']); c.fillRect(0, 0, 280, 72); c.restore(); c.fillStyle = lin(c, 0, 430, 0, 442, ['#ffffff', '#c8c0b8']); c.fillRect(60, 430, 300, 12); for (var i = 0; i < 5; i++) { c.fillStyle = '#e0b040'; c.fillRect(80 + i * 64, 386, 3, 44); } c.fillRect(80, 384, 259, 4); [150, 270].forEach(function (x) { c.fillStyle = '#e0b040'; ell(c, x, 430, 10, 3); c.fillRect(x - 1.4, 408, 3, 22); c.fillStyle = '#3f9a78'; poly(c, [x - 14, 410, x - 8, 398, x + 8, 398, x + 14, 410]); A.glow(c, x, 416, 24, '#fff0a8', 0.8); }); pillar(c, 24, 42, 160, '#e8e0d4', 1); pillar(c, 396, 42, 160, '#e8e0d4', 1); },
    // 6 移動遊園地
    function (c) { sky(c, ['#6a6ad8', '#e89ad0', '#ffd8a8'], [70, 330, 22], '#ffe0a0'); A.cloud(c, 330, 170, 44, 0.8); A.cloud(c, 110, 220, 34, 0.7); A.ridge(c, 460, 740, 420, 22, '#c79ac8', 3, 90); c.strokeStyle = '#fff4fa'; c.lineWidth = 3; var i, a, X = 320, Y = 330; c.beginPath(); c.moveTo(X, Y); c.lineTo(X - 50, FL); c.moveTo(X, Y); c.lineTo(X + 50, FL); c.stroke(); [92, 78].forEach(function (R) { c.beginPath(); c.arc(X, Y, R, 0, TAU); c.stroke(); }); c.lineWidth = 1.6; for (i = 0; i < 12; i++) { a = i / 12 * TAU; c.beginPath(); c.moveTo(X, Y); c.lineTo(X + Math.cos(a) * 92, Y + Math.sin(a) * 92); c.stroke(); } for (i = 0; i < 12; i++) { a = i / 12 * TAU; var gx = X + Math.cos(a) * 92, gy = Y + Math.sin(a) * 92; A.block(c, gx - 10, gy - 2, 20, 18, 5, ['#ff7a7a', '#ffc84a', '#6ac8a0', '#7ab0ff'][i % 4]); A.glow(c, gx, gy, 12, '#fff0b0', 0.9); } A.ball(c, X, Y, 14, '#ff6a9a');
      [[70, 190, 300, '#f0605a'], [214, 110, 408, '#5a9ae0']].forEach(function (t) { var x = t[0], w = t[1], y = t[2], b = y + (FL - y) * 0.46, n = 8, k; for (k = 0; k < n; k++) { c.fillStyle = k % 2 ? '#fff6ea' : t[3]; poly(c, [x, y, x - w / 2 + w * k / n, b, x - w / 2 + w * (k + 1) / n, b]); ell(c, x - w / 2 + w * (k + 0.5) / n, b, w / n / 2, 7); c.fillStyle = k % 2 ? A.css2(t[3], 1.05) : '#f2e2d8'; c.fillRect(x - w * 0.46 + w * 0.92 * k / n, b + 4, w * 0.92 / n + 0.6, FL - b - 4); } c.fillStyle = lin(c, x - w / 2, 0, x + w / 2, 0, ['rgba(255,250,220,.3)', 'rgba(255,255,255,0)', 'rgba(50,20,80,.34)']); poly(c, [x, y, x + w / 2, b, x + w * 0.46, FL, x - w * 0.46, FL, x - w / 2, b]); c.fillStyle = '#6a2f58'; poly(c, [x, b + 14, x + w * 0.12, FL, x - w * 0.12, FL]); c.fillStyle = '#ffd24a'; poly(c, [x, y - 26, x + 22, y - 19, x, y - 12]); c.fillRect(x - 1.4, y - 26, 2.8, 28); }); flags(c, 250, 26); floor(c, 'dirt', '#dcb48c'); },
    // 7 砂漠の市場
    function (c) { sky(c, ['#ffb867', '#ffe2ac', '#fff4d8'], [220, 210, 26]); [[-20, 200, 90], [330, 176, 120], [120, 330, 180]].forEach(function (b, i) { c.fillStyle = ['#f0c48c', '#ecbc84', '#f6d4a4'][i]; c.fillRect(b[0], b[1] + 60, b[2], 400); c.beginPath(); c.arc(b[0] + b[2] / 2, b[1] + 62, b[2] * 0.36, Math.PI, 0); c.fill(); c.fillStyle = 'rgba(255,255,240,.4)'; ell(c, b[0] + b[2] * 0.38, b[1] + 44, b[2] * 0.08, 14, 0.4); c.fillStyle = '#e0a040'; c.fillRect(b[0] + b[2] / 2 - 1.5, b[1] + 8, 3, 24); }); A.fill(c, 'sand', '#e2aa70', -20, 330, 460, 190); c.fillStyle = lin(c, 0, 330, 0, FL, ['rgba(255,244,200,.35)', 'rgba(90,30,40,.18)']); c.fillRect(-20, 330, 460, 182); c.fillStyle = '#c88a50'; for (var i = 0; i < 24; i++) c.fillRect(-20 + i * 20, 320, 12, 12);
      [40, 210, 380].forEach(function (x, i) { c.fillStyle = '#b8743c'; c.beginPath(); c.arc(x, 420, 50, Math.PI, 0); c.lineTo(x + 50, FL); c.lineTo(x - 50, FL); c.fill(); c.fillStyle = lin(c, 0, 370, 0, FL, ['#8a4a34', '#c8804a']); c.beginPath(); c.arc(x, 422, 43, Math.PI, 0); c.lineTo(x + 43, FL); c.lineTo(x - 43, FL); c.fill(); for (var j = 0; j < 3; j++) { c.fillStyle = [['#d8483c', '#3f8fa8', '#e8b03a'], ['#5a9a6a', '#d8703c', '#8a5ab0'], ['#3f8fa8', '#e8b03a', '#c84a6a']][i][j]; var X = x - 36 + j * 25; c.fillRect(X, 424, 21, 62); c.fillStyle = 'rgba(255,240,200,.75)'; for (var k = 0; k < 4; k++) { c.fillRect(X, 432 + k * 14, 21, 2); poly(c, [X + 10.5, 435 + k * 14, X + 15, 439 + k * 14, X + 10.5, 443 + k * 14, X + 6, 439 + k * 14]); } } }); [125, 296].forEach(function (x, i) { awn(c, x - 42, 400, 84, 24, i ? '#3f9a98' : '#d8583c'); for (var j = 0; j < 3; j++) { var cx = x - 26 + j * 26; c.fillStyle = '#9a6238'; E.rr(c, cx - 12, 484, 24, 26, 4); c.fill(); c.fillStyle = ['#e8a02c', '#c8402c', '#8a9a3c', '#d8703c'][(i + j) % 4]; c.beginPath(); c.moveTo(cx - 12, 486); c.quadraticCurveTo(cx, 460, cx + 12, 486); c.fill(); } }); for (i = 0; i < 6; i++) { var lx = 10 + i * 78, ly = 344 + i % 2 * 14; c.strokeStyle = '#7a4a2a'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(lx, 330); c.lineTo(lx, ly); c.stroke(); A.glow(c, lx, ly + 10, 28, '#ffd070', 0.8); c.fillStyle = ['#ff8a5a', '#5ac8c0', '#ffd24a'][i % 3]; poly(c, [lx, ly, lx + 9, ly + 10, lx, ly + 22, lx - 9, ly + 10]); } floor(c, 'sand', '#f0cc94'); A.soft(c, 24, 536, 26, 6, 0.4); A.ball(c, 20, 520, 18, '#c8683c', 'matte'); c.fillStyle = '#a8502c'; c.fillRect(12, 496, 16, 8); A.soft(c, 400, 536, 26, 6, 0.4); A.ball(c, 398, 522, 16, '#4f9aa0', 'matte'); c.fillStyle = '#3a7a80'; c.fillRect(391, 500, 14, 8); },
    // 8 金庫室
    function (c) { A.fill(c, 'metal', '#8fa2b8', -20, -20, 460, 540); var i, j; for (i = 0; i < 10; i++) for (j = 0; j < 12; j++) { var x = -16 + i * 46, y = 100 + j * 34; c.fillStyle = 'rgba(30,40,70,.45)'; c.fillRect(x, y, 43, 31); c.fillStyle = lin(c, x, y, x + 43, y + 31, ['#c8d4e2', '#98a8be', '#74849e']); c.fillRect(x + 1, y + 1, 40, 28); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(x + 1, y + 1, 40, 1.4); c.fillStyle = '#e0b448'; ell(c, x + 32, y + 15, 3, 3); c.fillStyle = 'rgba(40,50,80,.5)'; c.fillRect(x + 7, y + 8, 14, 6); }
      A.glow(c, 210, 340, 230, '#fff0b8', 0.75); c.fillStyle = '#4a566e'; ell(c, 214, 346, 148, 148); c.fillStyle = lin(c, 80, 220, 340, 470, ['#f2f6fc', '#a8b4c8', '#dfe6f0', '#6a7690']); ell(c, 210, 340, 146, 146); c.fillStyle = '#5a667e'; ell(c, 210, 340, 118, 118); c.fillStyle = c.createRadialGradient(210, 340, 10, 210, 340, 116); c.fillStyle.addColorStop(0, '#fffbe0'); c.fillStyle.addColorStop(0.6, '#ffe08a'); c.fillStyle.addColorStop(1, '#c88a34'); ell(c, 210, 340, 113, 113); for (i = 0; i < 16; i++) { var a = i / 16 * TAU; A.ball(c, 210 + Math.cos(a) * 132, 340 + Math.sin(a) * 132, 7, '#d0d8e4', 'metal'); }
      c.save(); c.beginPath(); c.arc(210, 340, 113, 0, TAU); c.clip(); for (i = 0; i < 5; i++) for (j = 0; j < 5 - i; j++) A.block(c, 134 + j * 31 + i * 15.5, 428 - i * 15, 29, 14, 2, '#ffc83a', 'metal'); c.restore(); floor(c, 'metal', '#b4c0d0', 6); heap(c, 40, 536, 110, 34, 5); heap(c, 384, 536, 120, 42, 8); },
    // 9 宝の洞くつ
    function (c) { A.fill(c, 'rock', '#8f80b0', -20, -20, 460, 760); c.fillStyle = lin(c, 0, 0, 0, FL, ['rgba(50,40,110,.45)', 'rgba(255,206,130,.3)']); c.fillRect(-20, -20, 460, 760); A.glow(c, 210, 240, 280, '#fff0c0', 0.8); c.fillStyle = lin(c, 0, 130, 0, 300, ['#a8dcf8', '#eefaff']); c.beginPath(); c.moveTo(150, 262); c.bezierCurveTo(130, 190, 170, 140, 214, 146); c.bezierCurveTo(270, 140, 296, 200, 272, 262); c.bezierCurveTo(240, 284, 180, 282, 150, 262); c.fill(); A.bush(c, 176, 274, 60, 4, [130, 180, 96]); A.bush(c, 246, 276, 54, 6, [120, 172, 90]); rays(c, 210, 230, 7, 330, '#fff6cc', 0.4); var r = A.rng(8), i; for (i = 0; i < 9; i++) { var x = -10 + i * 55, h = 60 + r() * 90; if (x > 130 && x < 290) h *= 0.4; c.fillStyle = lin(c, x - 24, 0, x + 24, 0, ['#b8a4d0', '#8070a4', '#4a3f72']); c.beginPath(); c.moveTo(x - 26, 90); c.quadraticCurveTo(x - 6, 100 + h * 0.6, x, 110 + h); c.quadraticCurveTo(x + 8, 100 + h * 0.6, x + 28, 90); c.fill(); }
      [[20, 470, 1], [398, 462, -1], [60, 500, 1], [366, 500, -1]].forEach(function (q, i) { var x = q[0], y = q[1], s = 26 + i % 2 * 8, k = ['#8af0e0', '#ff9ad8', '#a8b4ff', '#ffd890'][i]; A.glow(c, x, y - s, s * 2, k, 0.6); [-0.4, 0, 0.42].forEach(function (g) { c.save(); c.translate(x, y); c.rotate(g); c.fillStyle = A.css(A.mix(A.hex(k), WH, 0.4)); poly(c, [-s * 0.18, 0, -s * 0.18, -s * 1.2, 0, -s * 1.6, 0, 0]); c.fillStyle = A.css2(k, 0.72); poly(c, [0, 0, 0, -s * 1.6, s * 0.18, -s * 1.2, s * 0.18, 0]); c.restore(); }); }); floor(c, 'dirt', '#b08a94'); heap(c, 120, 524, 190, 62, 2); heap(c, 330, 528, 170, 50, 9); chest(c, 214, 534, 74); },
    // 10 黄金の宮殿
    function (c) { A.fill(c, 'plaster', '#d89a84', -20, -20, 460, 540); c.fillStyle = lin(c, 0, 0, 0, FL, ['rgba(110,40,80,.42)', 'rgba(255,220,170,.22)', 'rgba(150,50,60,.2)']); c.fillRect(-20, -20, 460, 540); var i; for (i = 0; i < 12; i++) for (var j = 0; j < 11; j++) { c.fillStyle = 'rgba(255,226,150,.3)'; var x = -6 + i * 40 + j % 2 * 20, y = 120 + j * 36; poly(c, [x, y - 8, x + 6, y, x, y + 8, x - 6, y]); }
      A.glow(c, 210, 320, 220, '#fff0c0', 0.7); c.fillStyle = lin(c, 120, 0, 300, 0, ['#d89a2a', '#fff0a8', '#e8b03a', '#8a5a10']); c.beginPath(); c.arc(210, 296, 92, Math.PI, 0); c.lineTo(302, FL); c.lineTo(118, FL); c.fill(); c.fillStyle = lin(c, 0, 216, 0, FL, ['#7ac4f4', '#d8f2fc', '#fff0d0']); c.beginPath(); c.arc(210, 298, 82, Math.PI, 0); c.lineTo(292, FL); c.lineTo(128, FL); c.fill(); A.cloud(c, 190, 300, 26, 0.9); A.cloud(c, 254, 344, 20, 0.8); c.fillStyle = '#e0b040'; c.fillRect(208, 216, 4, 296); c.fillRect(128, 298, 164, 4); c.fillRect(128, 400, 164, 4);
      [-1, 1].forEach(function (s) { c.fillStyle = lin(c, 210 + s * 130, 0, 210 + s * 60, 0, ['#8a1a30', '#e8485a', '#a82238', '#f06a70']); c.beginPath(); c.moveTo(210 + s * 112, 196); c.lineTo(210 + s * 20, 200); c.quadraticCurveTo(210 + s * 60, 330, 210 + s * 88, 400); c.lineTo(210 + s * 84, FL); c.lineTo(210 + s * 118, FL); c.fill(); c.fillStyle = '#ffd24a'; ell(c, 210 + s * 92, 400, 12, 6); }); [42, 378].forEach(function (x) { pillar(c, x, 40, 150, '#f4e6d4', 1); }); c.fillStyle = lin(c, 0, 118, 0, 152, ['#fff0a8', '#e8b03a', '#a8701c']); c.fillRect(-20, 122, 460, 30); floor(c, 'concrete', '#f2dcc8', 7); c.fillStyle = lin(c, 150, 0, 270, 0, ['#c02a3c', '#ee5a5e', '#b02038']); poly(c, [160, FL, 260, FL, 330, 740, 90, 740]); c.fillStyle = '#ffd24a'; poly(c, [160, FL, 165, FL, 102, 740, 90, 740]); poly(c, [255, FL, 260, FL, 330, 740, 318, 740]);
      c.strokeStyle = '#d8a030'; c.lineWidth = 3; c.beginPath(); c.moveTo(210, 100); c.lineTo(210, 170); c.stroke(); for (i = -3; i < 4; i++) { var px = 210 + i * 24, py = 186 - Math.abs(i) * 5; c.beginPath(); c.moveTo(210, 170); c.quadraticCurveTo(210 + i * 12, 206, px, py); c.stroke(); A.glow(c, px, py - 14, 22, '#fff0a0', 0.9); c.fillStyle = '#fffbe8'; c.fillRect(px - 2, py - 14, 4, 13); } }
  ];
  var HZ = ['#fff6e4', '#f0faff', '#eef8ff', '#c4d8f4', '#f4ecdc', '#f4d4ec', '#fff0d0', '#d4e0f0', '#e8ccdc', '#f0c8b4'];
  function backdrop(k) {
    return A.layer(460, 760, function (c) { c.translate(20, 20); c.lineCap = 'butt'; BG[k](c); var h = A.hex(HZ[k]); c.fillStyle = lin(c, 0, 100, 0, 600, [A.css(h, 0.22), A.css(h, 0.34), A.css(h, 0.1)]); c.fillRect(-20, -20, 460, 760); }, 1.5);
  }
  // フィーバー：金のまくと光の筋を1枚にまとめたもの
  function gold() { return A.spr('coin-gold', 480, 800, function (c) {
    c.fillStyle = lin(c, 0, -380, 0, 380, ['rgba(240,128,20,.9)', 'rgba(250,168,44,.72)', 'rgba(238,120,24,.8)']); c.fillRect(-240, -400, 480, 800); c.translate(0, -110); c.save(); c.rotate(0.1);
    for (var i = 0; i < 14; i++) { c.rotate(TAU / 14); c.fillStyle = lin(c, 0, 0, 0, -520, ['rgba(255,240,170,.66)', 'rgba(255,226,120,.36)', 'rgba(255,220,110,.06)']); poly(c, [-3, 0, 3, 0, 60, -520, -60, -520]); } c.restore();
    var g = c.createRadialGradient(0, 0, 0, 0, 0, 160); g.addColorStop(0, 'rgba(255,248,205,.9)'); g.addColorStop(1, 'rgba(255,240,150,0)'); c.fillStyle = g; c.fillRect(-160, -160, 320, 320);
  }, 1); }

  function gauge(c, x, y, w, a, b) { if (w < 1) return; c.fillStyle = b; E.rr(c, x, y - 4, w, 8, 4); c.fill(); c.fillStyle = a; E.rr(c, x + 1, y - 3.2, Math.max(0, w - 2), 3, 1.5); c.fill(); }
  var PY = 560; // 財布の高さ（指で隠れないよう高めに置き、下は操作エリア）
  E.run({
    id: 'coin', emoji: '🪙', STAGES: 10,
    name: { ja: 'コインラッシュ', en: 'Coin Rush' },
    tapStart: true,
    howto: { ja: '財布の下の操作エリアを指でなぞって（マウス・←→キーでもOK）財布を動かし、お金をキャッチ！<br>目標の金額を貯めるとステージクリア。コンボ25でフィーバー、一万円札も降ってくる！<br>爆弾・請求書・氷・ニセコインに注意。全10ステージ！', en: 'Slide your finger in the strip below the wallet (or use a mouse or ← →) to move it and catch the money!<br>Save the target amount to clear the stage. A 25 combo starts FEVER — even ¥10,000 bills fall!<br>Watch out for bombs, invoices, ice and fake coins. 10 stages in all!' },
    init: function (E) { this.x = this.tx = E.W / 2; this.life = 3; this.combo = 0; this.drain = false; this.fg = 0; this.fever = 0; }, // fg：フィーバーゲージ（25で満タン）
    setupStage: function (E) {
      var k = E.stage;
      this.fg = Math.min(this.fg, FEVER_KEEP); // ステージ開始直後にいきなりフィーバーにならないよう、持ち越すゲージは3割まで
      this.items = []; this.spawnT = 0.2; this.hurt = 0; this.earned = 0; this.hitHere = 0; this.fever = 0; this.goalMet = false; this.frozen = 0;
      this.goal = [1800, 8000, 12000, 13000, 13500, 14500, 15500, 16000, 16500, 18000][k - 1]; // どのステージも25秒前後で貯まる額（ボットで計測して決めた）
      this.fall = 200 + k * 18; this.badP = Math.min(0.34, 0.1 + k * 0.025); this.interval = Math.max(0.25, 0.72 - k * 0.035);
    },
    newItems: function (E) {
      var out = [], k = E.stage, x;
      for (x in MONEY) if (MONEY[x].from === k && k > 1) (function (x) { out.push({ text: T(MONEY[x].name), icon: function (c, cx, cy) { drawItem(c, { type: x, x: cx, y: cy, rot: 0 }, 0); } }); })(x);
      for (x in BAD) if (BAD[x].from === k && k > 1) (function (x) { out.push({ text: T(BAD[x].name), icon: function (c, cx, cy) { c.save(); c.translate(cx, cy); c.scale(0.8, 0.8); drawItem(c, { type: x, x: 0, y: 0, rot: 0 }, 0); c.restore(); } }); })(x);
      return out;
    },
    goalText: function (E) { return T({ ja: '¥' + this.goal.toLocaleString() + ' 貯めよう！', en: 'Save ¥' + this.goal.toLocaleString() + '!' }); },
    progress: function (E) {
      if (this.goalMet) return { v: 1, text: T({ ja: '超過 +¥', en: 'Extra +¥' }) + (this.earned - this.goal).toLocaleString() };
      var left = Math.max(0, this.goal - this.earned); return { v: this.earned / this.goal, text: T({ ja: 'あと ¥' + left.toLocaleString(), en: '¥' + left.toLocaleString() + ' to go' }) };
    },
    hudRight: function (c, E, x, y) { E.drawHearts(c, x, y, this.life, 3); },
    onDown: function (x) { this.tx = x; }, onMove: function (x) { this.tx = x; },
    spawn: function (E) {
      var k = E.stage, fv = this.fever > 0, type, m = {}, x;
      if (!fv && Math.random() < this.badP) { for (x in BAD) if (BAD[x].from <= k) m[x] = x === 'bomb' ? 3 : 2; type = weighted(m); }
      else if (fv) type = weighted({ c100: 5, c500: 3, b1000: 1, b10000: 0.04 }); // フィーバー中（稼ぎすぎてステージが一瞬で終わらない程度に）
      else { m = { c10: 6, c100: 3 }; if (k >= 2) m.c500 = 1; if (k >= 3) m.b1000 = 0.6; type = weighted(m); }
      var isBill = type === 'b1000' || type === 'b10000' || type === 'invoice';
      // お札はひらひら左右にゆれる。高いお札ほど速く落ちて、大きく速くゆれる（取りにくい）
      var bf = type === 'b10000' ? { v: 0.9, s: [110, 140], f: 3.0 } : type === 'b1000' ? { v: 0.8, s: [80, 110], f: 2.6 } : { v: 0.62, s: [40, 70], f: 2.2 };
      this.items.push({ type: type, x: E.rnd(30, E.W - 30), y: -24, vy: (this.fall + E.rnd(0, 70)) * (isBill ? bf.v : MONEY[type] ? MONEY[type].sp : 1), rot: Math.random() * 6, sway: isBill ? E.rnd(bf.s[0], bf.s[1]) : 0, sf: bf.f, ph: Math.random() * 6 });
    },
    update: function (dt, E) {
      var s = this, py = PY, k = E.stage;
      // 財布の移動（凍っているとゆっくり）
      if (E.keys.ArrowLeft) s.tx = s.x - 40; if (E.keys.ArrowRight) s.tx = s.x + 40;
      var follow = s.frozen > 0 ? Math.min(1, dt * 2.2) : 1; if (E.keys.ArrowLeft || E.keys.ArrowRight) follow = s.frozen > 0 ? 0.08 : 0.35;
      s.x += (s.tx - s.x) * follow; s.x = Math.max(40, Math.min(E.W - 40, s.x));
      if (s.frozen > 0) s.frozen -= dt;
      if (s.hurt > 0) s.hurt -= dt;
      if (s.fever > 0) {
        s.fever -= dt;
        // フィーバー明けのゲージは毎回3割ほど（25のうち8）から。次のフィーバーまであと17コンボ
        if (s.fever <= 0) s.fg = FEVER_KEEP;
        if (s.fever <= 0 && s.goalMet) return s.clear(E);
      }
      if (s.drain && s.fever <= 0) {
        var dc = Math.min(s.combo, 5 / (1 + s.combo / 12) * dt); s.combo -= dc; s.fg = Math.max(0, s.fg - dc);
        if (s.combo <= 0) s.drain = false;
      }
      s.spawnT -= dt;
      if (s.spawnT <= 0) { s.spawnT = s.fever > 0 ? 0.14 : s.interval * E.rnd(0.8, 1.2); s.spawn(E); }
      for (var i = s.items.length - 1; i >= 0; i--) {
        var it = s.items[i]; it.y += it.vy * dt; it.rot += dt * 5;
        if (it.sway) { it.x += Math.cos(E.t * (it.sf || 2.2) + it.ph) * it.sway * dt * 2; it.x = Math.max(24, Math.min(E.W - 24, it.x)); }
        it.x = Math.max(20, Math.min(E.W - 20, it.x));
        var info = MONEY[it.type], rr = info ? info.r : 14;
        if (it.y > py - 22 && it.y < py + 22 && Math.abs(it.x - s.x) < 38 + rr * 0.7) {
          s.items.splice(i, 1); s.catchItem(it, E, py);
          if (E.state !== 'play') return;
        } else if (it.y > PY + 50) { s.items.splice(i, 1); if (MONEY[it.type] && s.fever <= 0 && s.combo > 0) s.drain = true; }
      }
    },
    catchItem: function (it, E, py) {
      var s = this, k = E.stage;
      if (it.type === 'bomb') {
        s.life--; s.hitHere++; s.combo = Math.floor(s.combo / 2); s.drain = s.combo > 0; s.fg = Math.floor(s.fg / 2); s.hurt = 0.5;
        if (s.life <= 0) { E.burst(it.x, it.y, '#ff7a00', 20, 300, 4); return E.die({ x: s.x, y: PY + 4, color: '#e8743b' }); } // 最後のミスはやられ演出
        E.shake(12); E.boom(0.25); E.flash('#ff4d4d', 0.3); E.burst(it.x, it.y, '#ff7a00', 34, 420, 5);
        return;
      }
      if (it.type === 'invoice') {
        var pay = Math.max(100, Math.round(s.goal * 0.12 / 10) * 10); s.earned = Math.max(0, s.earned - pay); s.hitHere++;
        E.text(s.x, py - 50, T({ ja: '支払い −¥', en: 'Paid −¥' }) + pay.toLocaleString(), '#ff6b6b', 24); E.burst(it.x, it.y, '#ffffff', 16, 220, 3);
        E.sfx(300, 0.3, 'sawtooth', 0.06, 0.4); E.shake(6); E.flash('#ff4d4d', 0.15); return;
      }
      if (it.type === 'ice') {
        s.frozen = 2.2; s.hitHere++; E.text(s.x, py - 50, T({ ja: 'こおった！', en: 'FROZEN!' }), '#a8e1ff', 26);
        E.burst(it.x, it.y, '#cfefff', 24, 260, 4); E.sfx(1500, 0.25, 'triangle', 0.05, 0.5); E.flash('#bfe8ff', 0.2); return;
      }
      if (it.type === 'fake') {
        s.hitHere++; if (s.combo >= 1) E.text(s.x, py - 50, T({ ja: 'ニセモノ！ コンボ0', en: 'FAKE! Combo 0' }), '#c0c4ca', 22);
        s.combo = 0; s.drain = false; s.fg = 0; E.burst(it.x, it.y, '#9aa0a6', 16, 220, 3); E.sfx(140, 0.3, 'square', 0.06, 0.6); E.shake(5); return;
      }
      // お金
      var v = MONEY[it.type].v;
      if (s.drain) { s.drain = false; if (s.combo >= 3) E.text(s.x, py - 70, T({ ja: 'セーフ！', en: 'SAVED!' }), '#7ef0c6', 20); }
      s.combo = Math.floor(s.combo) + 1; if (s.fever <= 0) s.fg = Math.floor(s.fg) + 1;
      var mul = s.fever > 0 ? 1 : comboMul(s.combo), pts = v * mul; // フィーバー中は倍率なし（たくさん降るので十分稼げる）
      s.earned += pts; E.addScore(pts);
      var big = v >= 500;
      E.burst(it.x, py - 10, v >= 1000 ? '#b8f0c8' : big ? '#fff2a8' : '#ffd166', big ? 30 : 12, big ? 330 : 260, big ? 4.5 : 3.5);
      E.text(it.x, py - 40, '+¥' + pts.toLocaleString(), v >= 10000 ? '#ffd166' : '#ffe066', 16 + Math.min(18, mul * 2 + (big ? 6 : 0)));
      if (v >= 10000) { E.text(E.W / 2, E.H / 2 - 120, T({ ja: '一万円札ゲット！', en: '¥10,000 BILL!' }), '#ffd166', 36); E.flash('#fff3b0', 0.3); E.shake(8); E.confetti(30); }
      E.sfx(big ? 1046 : 800 + (s.combo % 20) * 40, big ? 0.15 : 0.07, 'square', 0.05, 1.4);
      if (s.fever <= 0 && s.fg >= 25) { s.fever = 5; s.fg = 0; E.text(E.W / 2, E.H / 2 - 60, 'FEVER!!', '#ff8ad8', 54); E.flash('#ffe8a8', 0.35); E.shake(8); E.sfx(523, 0.4, 'square', 0.06, 2); E.confetti(50); }
      if (s.earned >= s.goal && !s.goalMet) {
        if (s.fever > 0) { s.goalMet = true; E.text(E.W / 2, E.H / 2 - 10, T({ ja: '目標達成！ フィーバー続行！', en: 'GOAL! Keep the FEVER going!' }), '#7ef0c6', 26); E.sfx(1318, 0.3, 'square', 0.06); E.confetti(40); }
        else s.clear(E);
      }
    },
    clear: function (E) {
      var s = this, py = PY, extra = Math.max(0, s.earned - s.goal);
      s.items.forEach(function (it) { if (!MONEY[it.type]) E.burst(it.x, it.y, '#888', 10, 120, 3); else { E.burst(it.x, it.y, '#ffd166', 10, 200, 3); E.addScore(MONEY[it.type].v); } });
      s.items = []; s.frozen = 0; s.fever = 0; E.burst(s.x, py, '#ffe066', 40, 360, 4);
      var fb = 0;
      if (s.life < 3) { s.life++; E.text(E.W / 2, PY - 90, T({ ja: 'ライフ +1', en: 'LIFE +1' }), '#ff8aa0', 26); }
      else { fb = 500 * E.stage; E.text(E.W / 2, PY - 90, T({ ja: 'ライフ満タンボーナス！', en: 'FULL LIFE BONUS!' }), '#ff8aa0', 24); }
      E.stageClear(200 * E.stage + extra + fb, s.hitHere === 0 ? 3 : s.hitHere === 1 ? 2 : 1);
    },
    draw: function (c, E) {
      var s = this, fv = s.fever > 0, k = Math.max(1, E.stage) - 1, i, a;
      if (s._k !== k) { s._k = k; s._bg = null; s._bg = backdrop(k); s._fa = 0; }
      A.put(c, s._bg, -20, -20);
      if (!s.items) return;
      s._fa = E.clamp((s._fa || 0) + (fv ? 0.08 : -0.06), 0, 1);
      if (s._fa > 0) { // 金色の光に包まれる
        var br = 1.05 + 0.05 * Math.sin(E.t * 4); a = c.globalAlpha; c.globalAlpha = s._fa; c.drawImage(gold(), 210 - 240 * br, 250 - 290 * br, 480 * br, 800 * br); c.globalAlpha = a;
        for (i = 0; i < 16; i++) { var u = (E.t * (0.25 + i % 5 * 0.06) + i * 0.37) % 1; A.glow(c, (i * 97 + Math.sin(E.t * 2 + i) * 14) % 440 - 10, 100 + u * 520, 5 + i % 3 * 3, '#fffbe0', s._fa * Math.sin(u * 3.14)); }
      }
      s.items.forEach(function (it) { drawItem(c, it, E.t); });
      var x = s.x, y = PY, n = s.goalMet ? 3 : Math.min(3, Math.ceil(s.earned / s.goal * 3)), got = s.earned; if (got > (s._le || 0)) s._pop = E.t; s._le = got;
      var pp = Math.max(0, 1 - (E.t - (s._pop === undefined ? -9 : s._pop)) / 0.18), sq = 1 + 0.09 * Math.sin(pp * 3.14);
      c.save(); if (E.death && E.death.blown) c.globalAlpha = 0; else if (s.hurt > 0) c.globalAlpha = 0.5 + 0.5 * Math.sin(E.t * 40);
      A.soft(c, x + 5, y + 29, 56, 10, 0.55); if (fv) A.glow(c, x, y, 84, '#fff2a0', 0.9);
      put(c, wallet(n, fv ? 1 : 0), x, y + 4 - (sq - 1) * 30, 112 * (2 - sq), 84 * sq);
      if (s.frozen > 0) A.stamp(c, crust(), x, y + 4);
      c.restore();
      E.drawTouchZone(c, PY + 50, E.down);
      if (E.state === 'title') return;
      var y0 = E.HUD_H + 20, mul = comboMul(s.combo);
      E.outlined(c, Math.floor(s.combo) + ' COMBO' + (mul > 1 ? '  ×' + mul : ''), 14, y0, 18, s.drain ? '#ff9a9a' : '#fff', 'left');
      var bw = 150;
      c.fillStyle = 'rgba(18,30,56,.72)'; E.rr(c, E.W - 17 - bw, y0 - 7, bw + 6, 14, 7); c.fill();
      if (fv) { gauge(c, E.W - 14 - bw, y0, bw * s.fever / 5, '#fff6b0', '#ffb01a'); E.outlined(c, 'FEVER', E.W - 14 - bw - 6, y0, 13, '#ff8ad8', 'right'); }
      else { c.globalAlpha = s.drain ? 0.55 + 0.45 * Math.sin(E.t * 14) : 1; gauge(c, E.W - 14 - bw, y0, bw * Math.min(25, s.fg) / 25, '#ffb8ec', '#e8409c'); c.globalAlpha = 1;
        E.outlined(c, T({ ja: 'フィーバー', en: 'FEVER' }), E.W - 14 - bw - 6, y0, 12, '#ffffff', 'right'); }
      if (s.drain && !fv) E.outlined(c, T({ ja: 'コンボ減少中… お金を取って止めよう', en: 'Combo draining… catch money to stop it' }), 14, y0 + 22, 13, '#ff9a9a', 'left');
      if (s.goalMet && fv) E.outlined(c, T({ ja: '目標達成！ フィーバーが終わるまで稼ぎ放題', en: 'Goal reached! Earn all you can until FEVER ends' }), E.W / 2, y0 + 44, 14, '#7ef0c6');
      if (s.frozen > 0) E.outlined(c, T({ ja: 'こおっている… ', en: 'Frozen… ' }) + s.frozen.toFixed(1), x, y - 40, 14, '#a8e1ff');
    }
  });
})();
