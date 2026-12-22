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
  // コインの面：濃いふちどり・銅／銀／金のはっきりした3色・大きな数字。半径20で描く
  var INK = '#12233c', METAL = { c10: ['#cf6a2e', '10', '#4a1a04'], c100: ['#e9f0f8', '100', '#22344e'], c500: ['#ffc81e', '500', '#5a3300'] };
  function coinFace(type) {
    return A.spr('coin-f' + type, 44, 44, function (c) {
      var m = METAL[type], b = A.hex(m[0]); c.fillStyle = m[2]; ell(c, 0, 0, 20, 20);
      c.fillStyle = lin(c, -13, -14, 13, 14, [A.css(A.mix(b, WH, 0.6)), A.css(b), A.css(A.mul(b, 0.82))]); ell(c, 0, 0, 17.9, 17.9); c.fillStyle = A.css(A.mul(b, 0.76)); ell(c, 0, 0, 15, 15); c.fillStyle = lin(c, -11, -12, 11, 12, [A.css(A.mix(b, WH, 0.42)), A.css(b), A.css(A.mul(b, 0.9))]); ell(c, 0, 0.3, 14.1, 14.1);
      c.font = '900 ' + (m[1].length > 2 ? 15.5 : 22) + 'px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 2.6; c.strokeStyle = A.css(A.mix(b, WH, 0.6)); c.strokeText(m[1], 0, 1.1); c.fillStyle = m[2]; c.fillText(m[1], 0, 1.1);
    }, 4);
  }
  // コインの横のふち（ギザ）
  function coinRim(type) { return A.spr('coin-r' + type, 44, 44, function (c) { var b = A.hex(METAL[type][0]); c.fillStyle = METAL[type][2]; ell(c, 0, 0, 21.4, 21.4); c.save(); c.beginPath(); c.arc(0, 0, 18.6, 0, TAU); c.clip(); for (var y = -20; y < 20; y += 3.2) { c.fillStyle = A.css(A.mul(b, 0.86 - y * 0.008)); c.fillRect(-20, y, 40, 2.3); } c.restore(); }, 3); }
  function sheen() { return A.spr('coin-sheen', 44, 44, function (c) { c.save(); c.beginPath(); c.arc(0, 0, 19, 0, TAU); c.clip(); c.rotate(0.6); c.fillStyle = lin(c, -12, 0, 6, 0, ['rgba(255,255,255,0)', 'rgba(255,255,255,.95)', 'rgba(255,255,255,0)']); c.fillRect(-12, -26, 18, 52); c.restore(); }, 2); }
  function coin(c, x, y, r, rot, type) {
    var k = Math.cos(rot), w = Math.max(0.5, Math.abs(k)) * r, // 回っても半分より細く見せない（何のお金か、いつでもわかるように）
       d = Math.sin(rot) * (k < 0 ? -1 : 1) * 1.3, u = 44 / 40;
    if (type === 'c500') A.glow(c, x, y, r * 2, '#fff0a0', 0.75);
    put(c, A.spr('coin-sh', 48, 48, function (q) { var g = q.createRadialGradient(0, 0, 8, 0, 0, 22); g.addColorStop(0, 'rgba(12,20,45,.42)'); g.addColorStop(0.72, 'rgba(12,20,45,.26)'); g.addColorStop(1, 'rgba(12,20,45,0)'); q.fillStyle = g; q.fillRect(-24, -24, 48, 48); }, 1), x + 2.5, y + 3.5, (w + 3) * 2.6, r * 2.66);
    put(c, coinRim(type), x - d, y, (w + 2.4) * 2 * u, (r + 1.1) * 2 * u); if (w > 1) put(c, coinFace(type), x + d, y, w * 2 * u, r * 2 * u);
    var g = Math.pow(Math.abs(Math.cos(rot - 0.5)), 10); if (g > 0.05 && w > 3) { var ga = c.globalAlpha; c.globalAlpha = ga * g * 0.5; put(c, sheen(), x + d, y, w * 2 * u, r * 2 * u); c.globalAlpha = ga; }
  }
  // お札：たてに細かく切って波うたせる
  function bill(c, x, y, ang, big, rot) {
    var w = big ? 40 : 42, h = big ? 20 : 21, S = A.spr('coin-b' + big, w + 4, h + 4, function (q) {
      var a = big ? ['#ffee9a', '#ffcf2e', '#5a2c00'] : ['#5fd69c', '#1c9a60', '#063826'], i; q.translate(-w / 2, -h / 2); q.fillStyle = a[2]; q.fillRect(-1.8, -1.8, w + 3.6, h + 3.6); q.fillStyle = '#ffffff'; q.fillRect(0, 0, w, h); q.fillStyle = lin(q, 0, 0, w, h, [a[0], a[1], a[1]]); q.fillRect(2, 2, w - 4, h - 4);
      q.fillStyle = 'rgba(255,255,255,.85)'; ell(q, w * 0.875, h / 2, 3.3, 5.4); q.strokeStyle = a[2]; q.lineWidth = 0.7; q.beginPath(); q.ellipse(w * 0.875, h / 2, 3.3, 5.4, 0, 0, TAU); q.stroke(); for (i = 0; i < 5; i++) { q.fillStyle = a[1]; ell(q, w * 0.875 + Math.cos(i * 1.257 - 1.57) * 1.6, h / 2 + Math.sin(i * 1.257 - 1.57) * 2, 1.1, 1.1); }
      if (big) { q.fillStyle = lin(q, 0, 2, 0, h - 2, ['#fff', '#ffb0e0', '#a8f0ff', '#fff6a0', '#fff']); q.fillRect(3.4, 2.4, 3, h - 4.8); }
      q.font = '900 ' + (big ? 8.5 : 10) + 'px system-ui'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.lineWidth = 2; q.strokeStyle = 'rgba(255,255,255,.9)'; q.lineJoin = 'round'; q.strokeText(big ? '10000' : '1000', w * 0.4, h / 2 + 0.8); q.fillStyle = a[2]; q.fillText(big ? '10000' : '1000', w * 0.4, h / 2 + 0.8);
    }, 5), W = S.lw, H = S.lh, n = 8, i, p = (rot || 0) * 1.3;
    A.glow(c, x, y, big ? 40 : 30, big ? '#fff0a0' : '#ffffff', big ? 0.95 : 0.6); c.save(); c.translate(x, y); c.rotate(ang); c.fillStyle = 'rgba(12,20,45,.2)'; c.fillRect(-w / 2 + 3, -h / 2 + 5, w, h);
    for (i = 0; i < n; i++) { var u = i / n, dy = Math.sin(p + u * 5) * 2, d2 = Math.sin(p + (u + 1 / n) * 5) * 2, sh = Math.cos(p + (u + 0.5 / n) * 5), q = W / n; c.save(); c.transform(1, (d2 - dy) / q, 0, 1, -W / 2 + W * u, dy); c.drawImage(S, S.width * u, 0, S.width / n, S.height, 0, -H / 2, q + 0.3, H); c.fillStyle = sh > 0 ? 'rgba(255,255,255,' + sh * 0.18 + ')' : 'rgba(10,20,60,' + -sh * 0.12 + ')'; c.fillRect(i ? 0 : 1, -H / 2 + 1, q - (i % (n - 1) ? 0 : 1), H - 2); c.restore(); }
    c.restore();
  }
  function invoice(c, x, y, ang) {
    A.glow(c, x, y, 34, '#ff3b2e', 0.55);
    A.stamp(c, A.spr('coin-inv', 40, 50, function (q) {
      var i, p = [-15, -19, 15, -19, 15, 17]; for (i = 1; i < 8; i++) p.push(15 - i * 30 / 8, i % 2 ? 20 : 17); p.push(-15, 17); q.save(); q.translate(2, 3); q.fillStyle = 'rgba(12,20,45,.25)'; poly(q, p); q.restore(); q.lineJoin = 'round'; [['#5c0a12', 5.4], ['#f0252f', 3.4]].forEach(function (l) { q.strokeStyle = l[0]; q.lineWidth = l[1]; q.beginPath(); for (i = 0; i < p.length; i += 2) q.lineTo(p[i], p[i + 1]); q.closePath(); q.stroke(); }); q.fillStyle = lin(q, -15, -19, 15, 19, ['#ffffff', '#ffffff', '#f3e6e2']); poly(q, p);
      q.fillStyle = lin(q, 0, -19, 0, -12, ['#ff6a5a', '#d8282e']); q.fillRect(-15, -19, 30, 7); q.fillStyle = 'rgba(255,255,255,.9)'; q.fillRect(-11, -16.6, 14, 2); q.fillStyle = '#9aa0ac'; for (i = 0; i < 2; i++) q.fillRect(-11, -8.5 + i * 5, 21 - i * 6, 2.2);
      q.fillStyle = 'rgba(255,246,240,.92)'; ell(q, 4, 9, 8, 8); q.strokeStyle = '#e02430'; q.lineWidth = 2.5; q.beginPath(); q.arc(4, 9, 8, 0, TAU); q.stroke(); q.fillStyle = '#e02430'; q.font = '900 10px system-ui'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('¥−', 4, 9.6); 
    }, 4), x, y, 1, ang);
  }
  function ice(c, x, y, t) {
    A.glow(c, x, y, 34, '#ff3b2e', 0.45);
    A.stamp(c, A.spr('coin-ice', 46, 46, function (q) {
      q.fillStyle = 'rgba(10,20,50,.25)'; E.rr(q, -14, -13, 34, 34, 7); q.fill(); q.fillStyle = '#5c0a12'; E.rr(q, -18.6, -18.6, 37.2, 37.2, 7.4); q.fill(); q.fillStyle = '#ff3b36'; E.rr(q, -17.6, -17.6, 35.2, 35.2, 6.6); q.fill(); q.fillStyle = '#0f3f7c'; E.rr(q, -15.8, -15.8, 31.6, 31.6, 5); q.fill(); q.fillStyle = lin(q, -15, -15, 15, 15, ['#c4f0ff', '#58b8f4', '#1f78d0']); E.rr(q, -14.8, -14.8, 29.6, 29.6, 4.4); q.fill();
      q.fillStyle = 'rgba(255,255,255,.6)'; poly(q, [-13, -13, 13, -13, 10, -10, -10, -10]); q.fillStyle = 'rgba(255,255,255,.35)'; poly(q, [-13, -13, -10, -10, -10, 10, -13, 13]);
      q.lineCap = 'round'; [['#0c3a74', 4.4], ['#ffffff', 2.3]].forEach(function (s) { q.strokeStyle = s[0]; q.lineWidth = s[1]; for (var i = 0; i < 6; i++) { q.save(); q.rotate(i * TAU / 6); q.beginPath(); q.moveTo(0, 0); q.lineTo(0, -9.4); q.moveTo(-2.8, -8.2); q.lineTo(0, -5.4); q.lineTo(2.8, -8.2); q.stroke(); q.restore(); } });
    }, 4), x, y, 1, Math.sin(t * 2) * 0.15);
  }
  // ニセコイン：本物（回る金・銀・銅）とも爆弾とも分かるよう、回らない紫のコインに✕、紫に点滅する光、ひび割れ
  function fake(c, x, y, t) {
    var p = 0.5 + 0.5 * Math.sin(t * 9); A.glow(c, x, y, 30 + p * 7, '#d060ff', 0.5 + p * 0.4);
    A.stamp(c, A.spr('coin-fake', 40, 40, function (q) {
      q.fillStyle = '#1a0530'; ell(q, 0, 0, 16.8, 16.8); q.fillStyle = '#a83cf0'; ell(q, 0, 0, 15.4, 15.4); q.fillStyle = '#1a0530'; ell(q, 0, 0, 12.8, 12.8); q.fillStyle = lin(q, -9, -10, 9, 10, ['#a044e0', '#7a1fc0', '#5a1296']); ell(q, 0, 0, 11.8, 11.8);
      q.lineCap = 'round'; [['#1a0530', 8], ['#ffffff', 4.6]].forEach(function (s) { q.strokeStyle = s[0]; q.lineWidth = s[1]; q.beginPath(); q.moveTo(-5.4, -5.4); q.lineTo(5.4, 5.4); q.moveTo(5.4, -5.4); q.lineTo(-5.4, 5.4); q.stroke(); });
    }, 4), x, y);
    c.strokeStyle = 'rgba(244,190,255,' + (0.25 + 0.75 * p) + ')'; c.lineWidth = 2.4; c.beginPath(); c.arc(x, y, 14.6, 0, TAU); c.stroke(); // 紫のふちが光って点滅
  }
  // 爆弾：共通の絵に、太い赤のふちを重ねる
  function bomb(c, x, y, t) { E.drawBomb(c, x, y, 14, t); A.stamp(c, A.spr('coin-bomb', 40, 40, function (q) { q.strokeStyle = '#5c0a12'; q.lineWidth = 4; q.beginPath(); q.arc(0, 0, 13.6, 0, TAU); q.stroke(); q.strokeStyle = '#ff3328'; q.lineWidth = 2.6; q.beginPath(); q.arc(0, 0, 13.6, 0, TAU); q.stroke(); }, 4), x, y); }
  function drawItem(c, it, t) {
    switch (it.type) {
      case 'c10': coin(c, it.x, it.y, 15, it.rot, 'c10'); break;
      case 'c100': coin(c, it.x, it.y, 14, it.rot, 'c100'); break;
      case 'c500': coin(c, it.x, it.y, 12, it.rot, 'c500'); break;
      case 'b1000': bill(c, it.x, it.y, Math.sin(it.rot * 0.6) * 0.5, false, it.rot); break;
      case 'b10000': bill(c, it.x, it.y, Math.sin(it.rot * 0.6) * 0.5, true, it.rot); break;
      case 'bomb': bomb(c, it.x, it.y, t); break;
      case 'invoice': invoice(c, it.x, it.y, Math.sin(it.rot * 0.7) * 0.3); break;
      case 'ice': ice(c, it.x, it.y, t + it.x); break;
      case 'fake': fake(c, it.x, it.y, t + it.x); break;
    }
  }

  /* 革のさいふ（幅88・高さ44）。n は中に見えるお金の量 0〜3、gold はフィーバー中 */
  function wallet(n, gold) {
    return A.spr('coin-w' + n + gold, 112, 84, function (c) {
      var L = gold ? '#ffc22e' : '#c4551f', D = A.css2(L, 0.5), i; c.lineJoin = 'round'; // 中心が (s.x, PY+4)
      c.fillStyle = D; E.rr(c, -45, -29, 90, 40, 11); c.fill(); c.fillStyle = lin(c, 0, -28, 0, -6, [A.css2(L, 1.16), A.css2(L, 0.86)]); E.rr(c, -43.6, -27.6, 87.2, 36, 10); c.fill(); c.fillStyle = lin(c, 0, -24, 0, 0, ['#3a1c1a', '#6a3326']); E.rr(c, -39, -23, 78, 28, 7); c.fill();
      // 中のお金
      if (n > 1) { [[-20, -21, -0.12, false], [16, -22, 0.1, n > 2]].forEach(function (b) { c.save(); c.translate(b[0], b[1]); c.rotate(b[2]); c.fillStyle = b[3] ? '#5e3600' : '#0b4a34'; c.fillRect(-19, -9, 38, 24); c.fillStyle = lin(c, 0, -8, 0, 14, b[3] ? ['#ffeeb0', '#f0b83a'] : ['#d6f8e0', '#58c894']); c.fillRect(-18, -8, 36, 22); c.strokeStyle = b[3] ? 'rgba(122,74,8,.6)' : 'rgba(11,74,52,.55)'; c.lineWidth = 0.8; c.strokeRect(-15.6, -5.6, 31, 20); c.restore(); }); }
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
  var purses = {}; function purse(n, g) { return purses[n + '' + g] || (purses[n + '' + g] = A.rim(wallet(n, g), g ? '#4a2200' : '#2a0f14', 1.5)); } // ふちどりつき
  function crust() { return A.spr('coin-crust', 116, 84, function (c) { c.strokeStyle = '#174f94'; c.lineWidth = 2.6; E.rr(c, -50, -28, 100, 56, 8); c.stroke(); c.fillStyle = lin(c, -50, -28, 50, 28, ['rgba(215,244,255,.62)', 'rgba(120,200,250,.36)', 'rgba(60,150,230,.5)']); E.rr(c, -50, -28, 100, 56, 8); c.fill(); c.fillStyle = 'rgba(255,255,255,.5)'; poly(c, [-44, -23, -14, -23, -30, 22, -44, 22]); c.fillStyle = 'rgba(255,255,255,.4)'; poly(c, [2, -23, 12, -23, -4, 22, -14, 22]); c.fillStyle = 'rgba(255,255,255,.95)'; for (var i = 0; i < 9; i++) ell(c, -44 + i * 11, -28 + (i % 2), 8, 4); for (i = 0; i < 9; i++) { c.fillStyle = i % 2 ? '#e4f7ff' : '#a8dcf8'; poly(c, [-48 + i * 11, 26, -40 + i * 11, 26, -44 + i * 11, 33 + (i * 5) % 8]); } c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(46, -18); c.lineTo(30, -6); c.lineTo(38, 6); c.lineTo(24, 16); c.moveTo(30, -6); c.lineTo(20, -10); c.stroke(); }, 3); }

  /* 背景。座標は画面のまま（-20〜440、-20〜740）。操作エリアは y=610 から。
     お金やじゃま物が落ちてくる所は、空・壁・海などのほぼ無地。遠くの景色は far() で空気の色にかすませて低く小さく、
     くっきりした物は操作エリアの高さ（y>604）だけに置く。金貨・金色の飾りは、取る物とまぎらわしいので置かない。 */
  var FL = 548; // 財布の足もとの地面が始まる高さ
  function far(c, haze, k, fn) { var L = A.layer(460, 760, function (g) { g.translate(20, 20); fn(g); }, 1), g = L.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = k; g.globalCompositeOperation = 'source-atop'; g.fillStyle = haze; g.fillRect(0, 0, 460, 760); c.drawImage(L, -20, -20, 460, 760); }
  function air(c, st, y1, sun, col) { c.fillStyle = lin(c, 0, 60, 0, y1, st); c.fillRect(-20, -20, 460, 760); if (sun) { A.glow(c, sun[0], sun[1], sun[2], col || '#fff6d2', 0.65); A.glow(c, sun[0], sun[1], sun[2] * 0.4, '#ffffff', 0.55); } }
  function puffs(c, haze, k, list) { far(c, haze, k, function (g) { list.forEach(function (p) { A.cloud(g, p[0], p[1], p[2], 1); A.cloud(g, p[0] - p[2] * 0.9, p[1] + p[2] * 0.22, p[2] * 0.6, 1); A.cloud(g, p[0] + p[2] * 0.95, p[1] + p[2] * 0.26, p[2] * 0.5, 1); }); }); }
  // 財布の下の地面：遠くほど明るい、なめらかな面。y0 から下は手前の絵（素材 kind）
  function ground(c, a, b, kind, col, y0) { c.fillStyle = lin(c, 0, FL, 0, 612, [a, b]); c.fillRect(-20, FL, 460, 200); c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(-20, FL, 460, 2); y0 = y0 || 606; A.fill(c, kind, col, -20, y0, 460, 740 - y0); c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(-20, y0, 460, 2.4); }
  function awn(c, x, y, w, h, col) { var n = Math.round(w / 13), i, s = w / n; for (i = 0; i < n; i++) { c.fillStyle = i % 2 ? '#fff8ec' : col; c.fillRect(x + i * s, y, s + 0.4, h); ell(c, x + (i + 0.5) * s, y + h, s * 0.5, 5); } c.fillStyle = lin(c, 0, y, 0, y + h, ['rgba(255,255,255,.35)', 'rgba(40,20,60,.2)']); c.fillRect(x, y, w, h); }
  // 小さな店（足もと FL、高さ h）
  function shop(c, x, w, h, wall, col) { var y = FL - h, i; c.fillStyle = lin(c, x, 0, x + w, 0, [A.css2(wall, 1.05), A.css2(wall, 0.88)]); c.fillRect(x, y, w, h); c.fillStyle = A.css2(wall, 0.72); c.fillRect(x - 2, y - 5, w + 4, 6); for (i = 0; i < 2; i++) { c.fillStyle = '#fffaf0'; c.fillRect(x + w * (0.16 + i * 0.4), y + 14, w * 0.26, 24); c.fillStyle = '#7fb4d4'; c.fillRect(x + w * (0.16 + i * 0.4) + 2, y + 16, w * 0.26 - 4, 20); } c.fillStyle = '#8a6450'; c.fillRect(x + 5, FL - 34, w - 10, 34); c.fillStyle = '#ffe2a4'; c.fillRect(x + 8, FL - 32, w * 0.5, 20); awn(c, x + 2, FL - 48, w - 4, 14, col); }
  function flower(c, x, y, s, col) { c.fillStyle = col; for (var k = 0; k < 5; k++) ell(c, x + Math.cos(k * 1.257) * s, y + Math.sin(k * 1.257) * s, s * 0.75, s * 0.75); c.fillStyle = '#fff3c4'; ell(c, x, y, s * 0.55, s * 0.55); }
  function bed(c, x, y, w, seed, cols) { var r = A.rng(seed), i; A.soft(c, x, y + 6, w * 0.7, 10, 0.4); for (i = 0; i < 4; i++) A.bush(c, x - w * 0.36 + i * w * 0.24, y + 4, w * 0.36, seed + i, [92, 160, 82]); for (i = 0; i < 12; i++) flower(c, x + (r() - 0.5) * w, y - r() * w * 0.2, 3.2 + r() * 1.6, cols[i % cols.length]); }
  function crystal(c, x, y, s, k, a) { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = A.css(A.mix(A.hex(k), WH, 0.45)); poly(c, [-s * 0.2, 0, -s * 0.2, -s, 0, -s * 1.3, 0, 0]); c.fillStyle = A.css2(k, 0.75); poly(c, [0, 0, 0, -s * 1.3, s * 0.2, -s, s * 0.2, 0]); c.restore(); }
  var BG = [
    // 1 商店街：広い朝の空の下、通りの店は遠くに低く
    function (c) { air(c, ['#6cb9ee', '#a9daf4', '#e6f4f2'], 520, [330, 170, 170]); puffs(c, '#c4e6f6', 0.55, [[96, 250, 52], [330, 350, 44]]); A.skyline(c, 460, FL, 120, '#cfe5ee', 4);
      far(c, '#e0ebe8', 0.7, function (g) { [[-22, 66, 92, '#f6dcb4', '#e8604a'], [46, 60, 108, '#f3c0ac', '#3f9a78'], [108, 70, 88, '#d8e6ee', '#4a86d0'], [180, 62, 104, '#f4e2a0', '#e08a3a'], [244, 66, 90, '#f0cfe0', '#8a6ac0'], [312, 60, 106, '#d6ecd0', '#e8604a'], [374, 72, 92, '#f6dcb4', '#3f8ac0']].forEach(function (s) { shop(g, s[0], s[1], s[2], s[3], s[4]); }); });
      ground(c, '#f1ece0', '#e2d8c6', 'cobble', '#e6d6c0'); bed(c, 40, 694, 116, 3, ['#ff7a8a', '#ffffff', '#ffb0d0']); bed(c, 380, 694, 116, 8, ['#ff8a5a', '#ffffff', '#ffd6e0']); },
    // 2 噴水の広場
    function (c) { air(c, ['#58b0ee', '#9ed6f4', '#e4f5ee'], 520, [90, 180, 170]); puffs(c, '#bbe3f7', 0.55, [[320, 240, 54], [110, 362, 42]]); A.ridge(c, 460, 740, 476, 18, '#c6e2e4', 5, 110);
      far(c, '#d6ece2', 0.68, function (g) { var i, st = ['#d8dce4', '#ffffff', '#c4cad8', '#8a90a8']; [[36, 62, '#d0604a'], [104, 56, '#5a8ac8'], [330, 58, '#cf8a3c'], [394, 64, '#7a9a4a']].forEach(function (h) { A.house(g, h[0], 546, h[1], h[2], '#f8ead0'); }); for (i = 0; i < 5; i++) { A.tree(g, -8 + i * 30, 552, 50 + i % 2 * 12, 'round', 3 + i, [112, 176, 84]); A.tree(g, 308 + i * 30, 552, 50 + i % 2 * 12, 'round', 9 + i, [112, 176, 84]); }
        g.fillStyle = lin(g, 150, 0, 270, 0, st); E.rr(g, 148, 532, 124, 18, 6); g.fill(); g.fillStyle = '#7fd4f4'; ell(g, 210, 533, 58, 6); g.fillStyle = lin(g, 200, 0, 222, 0, st); g.fillRect(203, 484, 14, 48); g.beginPath(); g.moveTo(176, 490); g.quadraticCurveTo(186, 508, 210, 508); g.quadraticCurveTo(234, 508, 244, 490); g.fill(); g.strokeStyle = '#ffffff'; [-1, 1].forEach(function (s) { [14, 30, 52].forEach(function (d) { g.lineWidth = 2.6; g.beginPath(); g.moveTo(210, 466); g.quadraticCurveTo(210 + s * d * 0.6, 444, 210 + s * d, d < 20 ? 488 : 530); g.stroke(); }); }); });
      ground(c, '#eef0ea', '#dcdcd4', 'cobble', '#d8d4ce'); bed(c, 40, 694, 120, 5, ['#ff7ab0', '#ffffff', '#ff9ac8']); bed(c, 380, 694, 120, 12, ['#ff6a7a', '#ffffff', '#ffc0d0']); },
    // 3 港：ひらけた海
    function (c) { air(c, ['#4aa6ea', '#94d0f2', '#e2f3f4'], 450, [340, 180, 170]); puffs(c, '#b2dff5', 0.55, [[96, 230, 54], [300, 330, 40]]); far(c, '#cfe6ee', 0.6, function (g) { A.ridge(g, 460, 740, 440, 16, '#8fb8c8', 9, 110); g.clearRect(-20, 450, 460, 300); });
      c.fillStyle = lin(c, 0, 450, 0, 606, ['#c6eaf2', '#a4dbea', '#86cde2']); c.fillRect(-20, 450, 460, 160); var r = A.rng(6), i; for (i = 0; i < 40; i++) { c.fillStyle = 'rgba(255,255,255,.2)'; ell(c, r() * 440 - 10, 454 + i * 3.8, 14 + i + r() * 26, 1.1); }
      far(c, '#cfe9f1', 0.66, function (g) { g.fillStyle = '#fff'; poly(g, [40, 388, 54, 388, 58, 454, 36, 454]); g.fillStyle = '#e8604a'; poly(g, [39.4, 402, 54.6, 402, 55.6, 416, 38.4, 416]); poly(g, [37.6, 432, 56.4, 432, 57.4, 446, 36.6, 446]); poly(g, [38, 380, 47, 368, 56, 380]); g.fillStyle = '#ffe79a'; g.fillRect(41, 380, 12, 9); A.rock(g, 47, 458, 24, 4, [168, 164, 160]);
        g.fillStyle = '#8a5a3a'; g.fillRect(336, 380, 3, 80); g.fillRect(368, 392, 2.6, 66); [[337, 386, 32, 26], [337, 416, 40, 30], [369, 398, 24, 20], [369, 422, 28, 26]].forEach(function (s) { g.fillStyle = '#fff'; E.rr(g, s[0] - s[2] / 2, s[1], s[2], s[3], 5); g.fill(); }); g.fillStyle = '#a8683a'; poly(g, [304, 454, 406, 452, 392, 478, 318, 478]); });
      c.fillStyle = 'rgba(30,70,100,.18)'; c.fillRect(-20, FL - 4, 460, 5); c.fillStyle = lin(c, 0, FL, 0, 606, ['#f3e6cc', '#e6d0a8']); c.fillRect(-20, FL, 460, 60); c.fillStyle = 'rgba(120,80,40,.12)'; for (i = 1; i < 4; i++) c.fillRect(-20, FL + i * 14, 460, 1.4); c.save(); c.translate(-20, 604); A.wood(c, 460, 140, '#cfa06c', 24, false, 5); c.restore(); c.fillStyle = 'rgba(255,248,225,.6)'; c.fillRect(-20, 604, 460, 2.6); [34, 386].forEach(function (x) { A.soft(c, x + 4, 690, 30, 8, 0.5); c.fillStyle = lin(c, x - 15, 0, x + 15, 0, ['#9aa8bc', '#5a6680', '#2f3850']); c.fillRect(x - 12, 654, 24, 34); E.rr(c, x - 18, 644, 36, 14, 6); c.fill(); }); [[96, 40], [330, 44]].forEach(function (b, i) { A.soft(c, b[0] + 4, 714, b[1] * 0.7, 7, 0.5); A.block(c, b[0] - b[1] / 2, 714 - b[1], b[1], b[1], 2, ['#c88a4a', '#b87a44'][i], 'matte'); }); },
    // 4 雪の夜の広場
    function (c) { air(c, ['#34589c', '#5b82c2', '#a3bde4'], 540, null); A.glow(c, 210, 520, 230, '#dfe8ff', 0.5); A.ridge(c, 460, 740, 474, 24, '#9cb8e0', 7, 90);
      far(c, '#a9c2e6', 0.66, function (g) { [[4, 78, '#fafdff'], [96, 66, '#f4f9ff'], [324, 70, '#fafdff'], [414, 76, '#f4f9ff']].forEach(function (h, i) { A.house(g, h[0], 548, h[1], h[2], ['#d88a6a', '#c8a07a', '#b87a7a', '#d8a868'][i], { lit: 1 }); }); [[158, 92], [214, 128], [268, 84]].forEach(function (t, i) { A.tree(g, t[0], 554, t[1], 'pine', 6 + i, [70, 128, 130]); }); });
      ground(c, '#dfe9f8', '#cbd9ee', 'snow', '#eef4fc'); [[40, 40, '#e85a6a'], [90, 28, '#3fae96'], [378, 42, '#4a8ae0'], [328, 28, '#e85a6a']].forEach(function (b) { A.soft(c, b[0], 704, b[1], 7, 0.35); A.block(c, b[0] - b[1] / 2, 704 - b[1], b[1], b[1], 2, b[2]); c.fillStyle = '#fff6ee'; c.fillRect(b[0] - 2.5, 704 - b[1], 5, b[1]); c.fillRect(b[0] - b[1] / 2, 704 - b[1] * 0.6, b[1], 4); }); },
    // 5 銀行のロビー：うすみどりの広い壁、窓口のカウンター
    function (c) { c.fillStyle = lin(c, 0, 60, 0, 604, ['#86c0ae', '#aed6c6', '#d3e9dc']); c.fillRect(-20, -20, 460, 760); A.mottle(c, -20, -20, 460, 630, 5, 0.05, 130);
      far(c, '#bfdfd1', 0.7, function (g) { [96, 210, 324].forEach(function (x) { g.fillStyle = '#b89a6a'; g.beginPath(); g.arc(x, 226, 44, Math.PI, 0); g.lineTo(x + 44, 470); g.lineTo(x - 44, 470); g.fill(); g.fillStyle = lin(g, 0, 190, 0, 466, ['#8fcaf0', '#fff4d4']); g.beginPath(); g.arc(x, 226, 37, Math.PI, 0); g.lineTo(x + 37, 465); g.lineTo(x - 37, 465); g.fill(); g.fillStyle = '#b89a6a'; g.fillRect(x - 1.6, 190, 3.4, 276); g.fillRect(x - 37, 226, 74, 3); g.fillRect(x - 37, 344, 74, 3); }); [18, 402].forEach(function (x) { g.fillStyle = lin(g, x - 20, 0, x + 20, 0, ['#cfc8bc', '#ffffff', '#b8b0a8']); g.fillRect(x - 20, 146, 40, 460); g.fillRect(x - 27, 130, 54, 18); }); });
      c.fillStyle = 'rgba(40,70,60,.14)'; c.fillRect(-20, 600, 460, 6); c.save(); c.translate(-20, 604); A.wood(c, 460, 140, '#a8683c', 28, true, 7); c.restore(); c.fillStyle = lin(c, 0, 604, 0, 624, ['#ffffff', '#cfc8c0']); c.fillRect(-20, 604, 460, 18); c.fillStyle = 'rgba(40,16,10,.4)'; c.fillRect(-20, 622, 460, 4); for (var i = 0; i < 5; i++) { c.strokeStyle = 'rgba(255,226,190,.45)'; c.lineWidth = 2; E.rr(c, -10 + i * 90, 660, 76, 66, 4); c.stroke(); } },
    // 6 移動遊園地：すんだ青緑の夕空（紫のニセコインと色を分ける）
    function (c) { air(c, ['#3fa9bd', '#8dd3d2', '#f0f2d6'], 530, [96, 420, 180], '#fff0b8'); puffs(c, '#b4e2dc', 0.55, [[320, 220, 50], [96, 300, 40]]); A.ridge(c, 460, 740, 500, 14, '#cfe8d2', 3, 100);
      far(c, '#d3ecdc', 0.68, function (g) { var i, a, X = 326, Y = 446, R = 74; g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.beginPath(); g.moveTo(X, Y); g.lineTo(X - 36, FL); g.moveTo(X, Y); g.lineTo(X + 36, FL); g.stroke(); g.beginPath(); g.arc(X, Y, R, 0, TAU); g.stroke(); g.lineWidth = 1.4; for (i = 0; i < 12; i++) { a = i / 12 * TAU; g.beginPath(); g.moveTo(X, Y); g.lineTo(X + Math.cos(a) * R, Y + Math.sin(a) * R); g.stroke(); A.block(g, X + Math.cos(a) * R - 7, Y + Math.sin(a) * R - 2, 14, 13, 4, ['#ff7a7a', '#ffa24a', '#4ab8a0', '#6aa0f0'][i % 4], 'matte'); }
        [[72, 140, 412, '#f0605a'], [184, 92, 460, '#4a8ad8']].forEach(function (t) { var x = t[0], w = t[1], y = t[2], b = y + (FL - y) * 0.46, n = 8, k; for (k = 0; k < n; k++) { g.fillStyle = k % 2 ? '#fff6ea' : t[3]; poly(g, [x, y, x - w / 2 + w * k / n, b, x - w / 2 + w * (k + 1) / n, b]); ell(g, x - w / 2 + w * (k + 0.5) / n, b, w / n / 2, 5); g.fillRect(x - w * 0.46 + w * 0.92 * k / n, b + 3, w * 0.92 / n + 0.6, FL - b - 3); } g.fillStyle = t[3]; poly(g, [x, y - 18, x + 16, y - 13, x, y - 8]); g.fillRect(x - 1, y - 18, 2, 20); }); });
      ground(c, '#e4eed2', '#cfe0bc', 'grass', '#8cc472'); awn(c, -20, 672, 460, 34, '#e8584a'); c.fillStyle = '#8a4a34'; c.fillRect(-20, 664, 460, 9); },
    // 7 砂漠の市場：青い空と、遠くの丸屋根
    function (c) { air(c, ['#4fb0e2', '#a4d9e8', '#f4efda'], 520, [220, 200, 180]); puffs(c, '#c0e4ea', 0.6, [[100, 330, 40]]); A.ridge(c, 460, 740, 500, 18, '#f0e6cc', 12, 150);
      far(c, '#f1e8d2', 0.62, function (g) { [[-14, 470, 70], [44, 492, 54], [300, 484, 58], [350, 452, 88]].forEach(function (b) { g.fillStyle = lin(g, b[0], 0, b[0] + b[2], 0, ['#f0cfa0', '#d8a870']); g.fillRect(b[0], b[1], b[2], FL - b[1]); g.beginPath(); g.arc(b[0] + b[2] / 2, b[1], b[2] * 0.36, Math.PI, 0); g.fill(); g.fillStyle = '#3f9a98'; g.fillRect(b[0] + b[2] / 2 - 1, b[1] - b[2] * 0.36 - 14, 2, 15); g.fillStyle = '#8a5a3c'; for (var j = 0; j < 3; j++) { E.rr(g, b[0] + b[2] * (0.16 + j * 0.27), b[1] + 14, b[2] * 0.13, 18, 4); g.fill(); } }); [[110, 60, '#d8583c'], [178, 56, '#3f9a98'], [240, 54, '#e0a040']].forEach(function (t) { g.fillStyle = '#a06a40'; g.fillRect(t[0] + 3, FL - 40, 3, 40); g.fillRect(t[0] + t[1] - 6, FL - 40, 3, 40); awn(g, t[0], FL - 50, t[1], 16, t[2]); }); });
      ground(c, '#f5ecd6', '#e6d5b2', 'sand', '#e2c08a'); [[6, '#c84a3c', '#3f7fa0'], [322, '#2f8a88', '#d8703c']].forEach(function (q) { c.fillStyle = 'rgba(60,30,20,.3)'; c.fillRect(q[0] + 4, 652, 92, 60); c.fillStyle = q[1]; c.fillRect(q[0], 648, 92, 60); c.fillStyle = '#fff0d0'; for (var k = 0; k < 4; k++) c.fillRect(q[0], 656 + k * 15, 92, 2); c.fillStyle = q[2]; for (k = 0; k < 4; k++) poly(c, [q[0] + 11 + k * 18, 678.5, q[0] + 19 + k * 18, 668, q[0] + 27 + k * 18, 678.5, q[0] + 19 + k * 18, 689]); }); },
    // 8 金庫室：大きな丸い扉のある、青い鉄の壁
    function (c) { c.fillStyle = lin(c, 0, 60, 0, FL, ['#3f6f8c', '#5e92ab', '#86b3c4']); c.fillRect(-20, -20, 460, 760); far(c, '#6c9fb5', 0.6, function (g) { var i, j; g.strokeStyle = '#2f566e'; g.lineWidth = 1.6; for (i = 0; i < 6; i++) for (j = 0; j < 5; j++) { E.rr(g, -14 + i * 76, 108 + j * 88, 70, 82, 5); g.stroke(); } });
      A.glow(c, 210, 330, 260, '#d9f2fa', 0.4); far(c, '#7dabbd', 0.7, function (g) { g.fillStyle = '#4a6a7e'; ell(g, 213, 334, 141, 141); g.fillStyle = lin(g, 80, 220, 340, 470, ['#ffffff', '#c4d8e2', '#eef6fa', '#8aa8b8']); ell(g, 210, 330, 138, 138); g.fillStyle = '#7f9fb0'; ell(g, 210, 330, 112, 112); g.fillStyle = lin(g, 110, 230, 310, 430, ['#dcecf2', '#a9c6d4']); ell(g, 210, 330, 107, 107); g.strokeStyle = '#5a7e92'; g.lineWidth = 7; for (var i = 0; i < 3; i++) { var a = i * 1.047 + 0.3; g.beginPath(); g.moveTo(210 - Math.cos(a) * 52, 330 - Math.sin(a) * 52); g.lineTo(210 + Math.cos(a) * 52, 330 + Math.sin(a) * 52); g.stroke(); } g.beginPath(); g.arc(210, 330, 40, 0, TAU); g.stroke(); });
      ground(c, '#b3d0db', '#95b7c6', 'metal', '#a4b4c6'); c.strokeStyle = 'rgba(30,50,80,.4)'; c.lineWidth = 1.6; c.beginPath(); for (var i = -7; i <= 7; i++) { c.moveTo(210 + i * 44, 608); c.lineTo(210 + i * 66, 740); } c.moveTo(-20, 668); c.lineTo(440, 668); c.stroke(); for (i = 0; i < 9; i++) A.ball(c, i * 52 + 2, 652, 4, '#d0dce6', 'metal'); },
    // 9 宝の洞くつ：青緑の岩に、上から光がさす（紫のニセコインと色を分ける）
    function (c) { c.fillStyle = lin(c, 0, 60, 0, FL, ['#2f7078', '#55999a', '#93c8bf']); c.fillRect(-20, -20, 460, 760); A.mottle(c, -20, -20, 460, 630, 3, 0.09, 140); A.glow(c, 210, 70, 260, '#e8fff0', 0.65); c.fillStyle = lin(c, 0, 90, 0, FL, ['rgba(240,255,240,.34)', 'rgba(240,255,240,.05)']); poly(c, [130, -20, 290, -20, 372, FL, 48, FL]); c.fillStyle = lin(c, 0, 90, 0, FL, ['rgba(240,255,240,.2)', 'rgba(240,255,240,.03)']); poly(c, [168, -20, 252, -20, 292, FL, 128, FL]);
      far(c, '#5a9a9c', 0.62, function (g) { [[-6, 110], [34, 62], [74, 84], [352, 76], [392, 58], [428, 118]].forEach(function (s) { g.fillStyle = lin(g, s[0] - 20, 0, s[0] + 20, 0, ['#7fc0bc', '#1f5058']); poly(g, [s[0] - 22, 96, s[0] + 22, 96, s[0] + 3, 100 + s[1], s[0] - 2, 100 + s[1]]); }); }); far(c, '#8ac2ba', 0.66, function (g) { A.ridge(g, 460, 740, 516, 30, '#2f6a70', 6, 70); }); far(c, '#92cfc6', 0.55, function (g) { [[-4, 74, '#5ae0d0'], [40, 48, '#7ac8ff'], [424, 78, '#6af0b8'], [384, 50, '#7ac8ff'], [100, 34, '#6af0b8']].forEach(function (q) { [-0.5, 0.46, 0].forEach(function (a) { crystal(g, q[0], FL + 3, q[1], q[2], a); }); }); });
      ground(c, '#b8dccf', '#94c0b2', 'rock', '#6f9c98'); [[30, '#5ae0d0', 44], [62, '#7ac8ff', 32], [386, '#6af0b8', 46], [352, '#7ac8ff', 30]].forEach(function (q) { A.glow(c, q[0], 694, q[2] * 1.5, q[1], 0.5); [-0.45, 0.42, 0].forEach(function (a) { crystal(c, q[0], 712, q[2], q[1], a); }); }); },
    // 10 宮殿：水色の広間。赤いじゅうたんは手前だけ
    function (c) { c.fillStyle = lin(c, 0, 60, 0, FL, ['#6f9fd0', '#a0c3e4', '#d2e3f0']); c.fillRect(-20, -20, 460, 760); A.glow(c, 210, 340, 240, '#ffffff', 0.45);
      far(c, '#bcd5ea', 0.66, function (g) { g.fillStyle = '#ffffff'; g.beginPath(); g.arc(210, 262, 88, Math.PI, 0); g.lineTo(298, FL); g.lineTo(122, FL); g.fill(); g.fillStyle = lin(g, 0, 180, 0, FL, ['#6ab4ee', '#e2f6fc', '#fff4e0']); g.beginPath(); g.arc(210, 264, 78, Math.PI, 0); g.lineTo(288, FL); g.lineTo(132, FL); g.fill(); g.fillStyle = '#ffffff'; g.fillRect(207, 186, 6, 362); g.fillRect(132, 264, 156, 5); g.fillRect(132, 400, 156, 5); [-1, 1].forEach(function (s) { g.fillStyle = lin(g, 210 + s * 124, 0, 210 + s * 70, 0, ['#c04058', '#ea7080', '#c85068']); g.beginPath(); g.moveTo(210 + s * 118, 176); g.lineTo(210 + s * 40, 178); g.quadraticCurveTo(210 + s * 74, 320, 210 + s * 96, 420); g.lineTo(210 + s * 92, FL); g.lineTo(210 + s * 122, FL); g.fill(); }); [24, 396].forEach(function (x) { g.fillStyle = lin(g, x - 21, 0, x + 21, 0, ['#d8dce8', '#ffffff', '#a8b0c4']); g.fillRect(x - 20, 150, 40, 400); g.fillRect(x - 27, 132, 54, 18); g.fillRect(x - 26, 536, 52, 12); }); });
      ground(c, '#eaf0f5', '#d3dee8', 'concrete', '#e4e8ee'); c.fillStyle = lin(c, 90, 0, 330, 0, ['#c02a3c', '#ee5a5e', '#b02038']); poly(c, [134, 606, 286, 606, 336, 740, 84, 740]); c.fillStyle = '#ffe9c0'; poly(c, [140, 606, 146, 606, 100, 740, 92, 740]); poly(c, [274, 606, 280, 606, 328, 740, 320, 740]); }
  ];
  function backdrop(k) { return A.layer(460, 760, function (c) { c.translate(20, 20); c.lineCap = 'butt'; BG[k](c); }, 1.5); }
  // フィーバー：朱色のまくと光の筋を1枚にまとめたもの（金・銀のお金が浮き出るよう、地は金色にしない）
  function gold() { return A.spr('coin-gold', 480, 800, function (c) {
    c.fillStyle = lin(c, 0, -380, 0, 380, ['#c93a2e', '#e2603a', '#ee8748']); c.fillRect(-240, -400, 480, 800); c.translate(0, -110); c.save(); c.rotate(0.1);
    for (var i = 0; i < 14; i++) { c.rotate(TAU / 14); c.fillStyle = lin(c, 0, 0, 0, -520, ['rgba(255,214,120,.3)', 'rgba(255,214,120,.16)', 'rgba(255,214,120,.1)']); poly(c, [-3, 0, 3, 0, 60, -520, -60, -520]); } c.restore();
    var g = c.createRadialGradient(0, 0, 0, 0, 0, 190); g.addColorStop(0, 'rgba(255,190,110,.5)'); g.addColorStop(1, 'rgba(255,190,110,0)'); c.fillStyle = g; c.fillRect(-190, -190, 380, 380);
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
      put(c, purse(n, fv ? 1 : 0), x, y + 4 - (sq - 1) * 30, 112 * (2 - sq), 84 * sq);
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
