/* タップダッシュ：自動で走るキャラをタップでジャンプ（2段まで）。ゴールの旗まで走りきるとクリア。全10ステージ。
   2ステージごとに景色が変わり（草原→夜の街→砂漠→雪山→宇宙）、障害物の種類も増える。
   途中のアイテム：シールド（1回ぶつかってもOK）・マグネット（星を吸い寄せる）・スター（しばらく無敵で体当たり）
   ライフ満タンでクリアすると、ボーナス点＋次のステージをシールド付きでスタート */
(function () {
  var T = function (o) { return E.T(o); };
  var THEMES = [
    { name: { ja: '夕焼けの草原', en: 'Sunset Meadow' }, obs: '#d8844a', trail: '#ffe39a' },
    { name: { ja: '夜の街', en: 'Night City' }, obs: '#ffd23c', trail: '#ffe08a' },
    { name: { ja: '砂漠', en: 'Desert' }, obs: '#5cc060', trail: '#ffd9a0' },
    { name: { ja: '雪山', en: 'Snowy Peaks' }, obs: '#7cc4f4', trail: '#b4dcf6' },
    { name: { ja: '宇宙', en: 'Outer Space' }, obs: '#7df4ff', trail: '#c8a8ff' }
  ];
  var OBST_FROM = { block: 1, pillar: 1, double: 2, spikes: 3, tunnel: 4, mover: 5 };
  var OBST_NOTE = {
    double: { ja: '連続ブロック：着地してすぐ跳ぶ', en: 'Double blocks: land and jump again' },
    spikes: { ja: 'トゲ：横に長い、大きく跳ぼう', en: 'Spikes: wide — make a big jump' },
    tunnel: { ja: 'トンネル：2段ジャンプは頭をぶつける！', en: 'Tunnel: double-jump and you hit your head!' },
    mover: { ja: '動くブロック：タイミングを見て', en: 'Moving blocks: time your jump' }
  };
  var ITEM_FROM = { shield: 2, magnet: 3, super: 5 };
  var ITEM_NOTE = {
    shield: { ja: 'シールド：1回ぶつかってもOK', en: 'Shield: survive one hit' },
    magnet: { ja: 'マグネット：星を吸い寄せる', en: 'Magnet: pulls in stars' },
    super: { ja: 'スター：しばらく無敵で体当たり！', en: 'Star power: smash through everything!' }
  };
  function theme(k) { return THEMES[Math.min(4, Math.floor((k - 1) / 2))]; }
  function themeIdx(k) { return Math.min(4, Math.floor((k - 1) / 2)); }

  // 取る星：金色に、濃いふち
  function starSpr() { return A.spr('dash-star', 40, 40, function (c) { var P = function (r) { c.beginPath(); for (var i = 0; i < 10; i++) { var a = -1.571 + i * 0.6283, q = i % 2 ? r * 0.5 : r; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); }; c.lineJoin = 'round'; c.strokeStyle = '#5a3004'; c.lineWidth = 5; P(13.4); c.stroke(); c.strokeStyle = '#fff6c0'; c.lineWidth = 2; c.stroke(); c.fillStyle = lin(c, -8, -12, 8, 12, ['#fff27a', '#ffd21e', '#ffb400']); c.fill(); c.fillStyle = 'rgba(255,255,255,.75)'; ell(c, -3, -4.6, 3, 1.8, -0.6); }, 3); }
  // 取る物：緑の輪の玉の中に入ったアイテム（緑＝とる）
  function drawItemIcon(c, type, x, y, t) {
    t = t || 0; y += Math.sin(t * 5 + x * 0.03) * 4; A.glow(c, x, y, 30, '#5cf08a', 0.6); A.stamp(c, A.spr('dash-orb', 48, 48, function (k) { k.fillStyle = '#0d4a2c'; ell(k, 0, 0, 20, 20); k.fillStyle = lin(k, -14, -14, 14, 14, ['#c8ffb0', '#3fdc6a', '#17a04a']); ell(k, 0, 0, 18.8, 18.8); k.fillStyle = '#0d4a2c'; ell(k, 0, 0, 15.6, 15.6); k.fillStyle = lin(k, 0, -15, 0, 15, ['#ffffff', '#dff6ec']); ell(k, 0, 0, 14.8, 14.8); }), x, y);
    if (type === 'super') A.stamp(c, starSpr(), x, y, 0.86);
    A.stamp(c, A.spr('dash-i' + type, 44, 44, function (k) {
      k.scale(0.86, 0.86); if (type === 'shield') { var sh = function (r) { k.beginPath(); k.moveTo(0, -12 * r); k.quadraticCurveTo(5 * r, -8 * r, 10.5 * r, -8 * r); k.quadraticCurveTo(11 * r, 6 * r, 0, 13 * r); k.quadraticCurveTo(-11 * r, 6 * r, -10.5 * r, -8 * r); k.quadraticCurveTo(-5 * r, -8 * r, 0, -12 * r); k.fill(); }; k.fillStyle = '#1c3f78'; sh(1.12); k.fillStyle = lin(k, -10, -12, 10, 12, ['#ffffff', '#b8c8de', '#8496b4']); sh(1); k.fillStyle = lin(k, -8, -9, 8, 10, ['#7cd0ff', '#2f8ae8', '#1a55b8']); sh(0.76); k.fillStyle = 'rgba(255,255,255,.45)'; poly(k, [0, -9, 0, 9, -6, 3, -7.6, -5.6]); }
      if (type === 'magnet') { k.rotate(-0.3); var u = function (w, col) { k.strokeStyle = col; k.lineWidth = w; k.beginPath(); k.moveTo(-8, 8); k.lineTo(-8, -1); k.arc(0, -1, 8, Math.PI, 0); k.lineTo(8, 8); k.stroke(); }; u(9.6, '#6a1020'); u(7.4, lin(k, -11, 0, 11, 0, ['#ff8a7a', '#ee2f3c', '#a8122a'])); k.fillStyle = lin(k, -12, 0, 12, 0, ['#ffffff', '#c4ccd8', '#8c98aa']); k.fillRect(-11.7, 5, 7.4, 6.4); k.fillRect(4.3, 5, 7.4, 6.4); k.strokeStyle = 'rgba(255,255,255,.7)'; k.lineWidth = 1.6; k.beginPath(); k.arc(0, -1, 9.6, 3.5, 4.8); k.stroke(); k.rotate(0.3); }
      k.fillStyle = 'rgba(255,255,255,.9)'; ell(k, -9, -12.5, 4.6, 2, -0.7);
    }), x, y);
  }

  /* ---- ここから絵 ----（作り置きは s._sc に面ごと、小さな絵は SP に覚える） */
  var GY = 580, TAU = 6.283, WH = [255, 255, 255], SP = {};
  // 面ごとの空と色。sky 上→下 / sun [x,y,r] / cl 雲の色 / pit 穴の奥の上→下 / dark 夜の面（光る粒を足し算で描く）
  var SCN = [
    { band: ['#bcd3cc', '#a3c5ac'], sky: ['#6d9ce2', '#c3b6ea', '#f7d3bd'], sun: [318, 250, 26], sc: '#ffe2ae', cl: '#ffd9cf', pit: ['#6b4a3a', '#2a1a22'] },
    { band: ['#bba9d4', '#a093c6'], sky: ['#7a80da', '#cfa2dc', '#f3c0b8'], sun: [110, 270, 30], sc: '#ffd8b4', cl: '#f7c4d8', pit: ['#5b4640', '#241a26'] },
    { band: ['#6c5cab', '#53489a'], sky: ['#22347c', '#8062b4'], pit: ['#2a2350', '#0b0a20'], dark: 1 },
    { band: ['#8a68ac', '#5b4f98'], sky: ['#2b4390', '#7c5cae', '#b87aa8'], pit: ['#1c2850', '#0a0d22'], dark: 1 },
    { band: ['#c2d3df', '#aec2d1'], sky: ['#58aae6', '#a9d8ef', '#e8e6dc'], sun: [96, 190, 26], cl: '#ffffff', pit: ['#6a3424', '#2a1012'] },
    { band: ['#cfb8c0', '#b8a0b6'], sky: ['#f2a668', '#fbe0c0'], sun: [310, 210, 44], sc: '#fff0b8', cl: '#fff0d8', pit: ['#5e3420', '#250f0a'] },
    { band: ['#adcdea', '#8fb6dc'], sky: ['#69b3f0', '#eff9ff'], sun: [330, 170, 24], cl: '#ffffff', pit: ['#3a6aa2', '#0f2548'] },
    { band: ['#4b88ae', '#35709b'], sky: ['#1f4490', '#3f84b4', '#6aa8c4'], pit: ['#2f6fa6', '#0c2450'], dark: 1 },
    { band: ['#6e63ae', '#544a94'], sky: ['#1d2258', '#7466b4'], pit: ['#2c2a5e', '#0a0a24'], dark: 1 },
    { band: ['#6d4a9e', '#4c3a8a'], sky: ['#221a5c', '#9a4f9c'], pit: ['#1b1650', '#05061c'], dark: 1 }
  ];
  function ell(c, x, y, rx, ry, rot) { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, TAU); c.fill(); }
  function poly(c, p) { c.beginPath(); for (var i = 0; i < p.length; i += 2) c[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]); c.closePath(); c.fill(); }
  function lin(c, x0, y0, x1, y1, st) { var g = c.createLinearGradient(x0, y0, x1, y1); st.forEach(function (s, i) { g.addColorStop(i / (st.length - 1), s); }); return g; }
  // 横にくり返す絵：はしにかかる物は反対側にも描く
  function wrap(w, x, r, fn) { fn(x); if (x - r < 0) fn(x + w); if (x + r > w) fn(x - w); }
  function roll(c, L, off, y) { var x = -20 - (((off % L.lw) + L.lw) % L.lw); for (; x < E.W + 20; x += L.lw) if (x + L.lw > -20) A.put(c, L, x, y); }
  // くり返せる丘
  function hills(c, w, h, y0, amp, seed, col, tex) {
    var r = A.rng(seed), a = r() * 6, b = r() * 6, d = r() * 6, f = function (x) { var u = x / w * TAU; return y0 - amp * (0.55 * Math.sin(u * 2 + a) + 0.3 * Math.sin(u * 5 + b) + 0.15 * Math.sin(u * 11 + d)); }, x;
    c.save(); c.beginPath(); c.moveTo(0, h); for (x = 0; x <= w; x += 4) c.lineTo(x, f(x)); c.lineTo(w, h); c.closePath();
    if (tex) { c.clip(); A.fill(c, tex, col, 0, y0 - amp, w, h - y0 + amp); c.fillStyle = lin(c, 0, y0 - amp, 0, h, ['rgba(255,250,220,.22)', 'rgba(20,20,60,.16)']); c.fillRect(0, y0 - amp, w, h); }
    else { var k = A.hex(col); c.fillStyle = lin(c, 0, y0 - amp, 0, h, [A.css(A.mul(k, 1.08)), A.css(A.mix(k, WH, 0.2))]); c.fill(); }
    c.restore(); c.strokeStyle = 'rgba(255,248,215,.35)'; c.lineWidth = 1.6; c.beginPath(); for (x = 0; x <= w; x += 4) c.lineTo(x, f(x) + 0.8); c.stroke(); return f;
  }
  // 山：左の面が明るく右が暗い。snow は雪の割合
  function peak(c, x, y, w, h, col, snow, seed) {
    var r = A.rng(seed), b = A.hex(col), i, L = [[x - w, y]], R = [], n = 7, m = [[x, y - h]]; for (i = 1; i < n; i++) L.push([x - w * (1 - i / n) + (r() - 0.5) * w * 0.09, y - h * i / n + (r() - 0.5) * h * 0.05]);
    for (i = n - 1; i > 0; i--) R.push([x + w * (1 - i / n) + (r() - 0.5) * w * 0.09, y - h * i / n + (r() - 0.5) * h * 0.05]); R.push([x + w, y]);
    for (i = 1; i <= n; i++) m.push([x + (r() - 0.35) * w * 0.17 * i / 2, y - h * (1 - i / n)]);
    var fl = function (a) { poly(c, [].concat.apply([], a)); };
    c.fillStyle = lin(c, 0, y - h, 0, y, [A.css(A.mul(b, 1.15)), A.css(A.mix(b, WH, 0.18))]); fl(L.concat(m));
    c.fillStyle = lin(c, 0, y - h, 0, y, [A.css(A.mul(b, 0.72)), A.css(A.mix(b, WH, 0.08))]); fl([[x, y - h]].concat(R, m.slice().reverse()));
    if (snow) { var k = n * (1 - snow) | 0, ly = y - h * (1 - snow), zig = function (s, col) { c.fillStyle = col; var p = [[x, y - h]], q = s < 0 ? L.slice(k) : R.slice(0, n - k).reverse(), e = q[0], j; p = p.concat(q.slice().reverse()); for (j = 1; j < 5; j++) p.push([e[0] + (m[n - k][0] - e[0]) * j / 5, e[1] + (j % 2 ? h * 0.09 : -h * 0.05)]); p.push(m[n - k]); p = p.concat(m.slice(0, n - k).reverse()); fl(p); }; zig(-1, '#ffffff'); zig(1, '#bcd3ec'); }
  }
  function haze(c, w, h, col, a, b) { c.save(); c.globalCompositeOperation = 'source-atop'; var k = A.hex(col); c.fillStyle = lin(c, 0, 0, 0, h, [A.css(k, a), A.css(k, b === undefined ? a : b)]); c.fillRect(0, 0, w, h); c.restore(); }
  function star(c, seed, n, h) { var r = A.rng(seed); for (var i = 0; i < n; i++) { var s = r(); c.fillStyle = 'rgba(255,255,255,' + (0.35 + r() * 0.6) + ')'; ell(c, r() * 460, r() * h, 0.5 + s * s * 1.2, 0.5 + s * s * 1.2); } }

  /* 背景の決まり（2026-12-22 見やすさ直し）：ねこ・障害物・星が動く帯（だいたい y 380〜580）は、もや・水面・野原などのほぼ無地にする。
     山・町・木は HZ（地平線）より上の、遠くの淡い影絵だけ。地面に立っているように見える物は背景に置かない。並びは固定で流れるだけ。 */
  var HZ = 404;
  // 下のはしを、もやにとけこませる
  function melt(c, w, h, y) { c.save(); c.globalCompositeOperation = 'destination-out'; c.fillStyle = lin(c, 0, y, 0, h, ['rgba(0,0,0,0)', 'rgba(0,0,0,.6)', '#000']); c.fillRect(0, y, w, h - y); c.restore(); }
  function mill(c, x, y, s, col) { c.fillStyle = col; poly(c, [x - s * 0.16, y - s, x + s * 0.16, y - s, x + s * 0.25, y, x - s * 0.25, y]); poly(c, [x - s * 0.2, y - s, x, y - s * 1.3, x + s * 0.2, y - s]); c.strokeStyle = col; c.lineWidth = 2; for (var i = 0; i < 4; i++) { var a = 0.4 + i * 1.571; c.beginPath(); c.moveTo(x, y - s); c.lineTo(x + Math.cos(a) * s * 0.7, y - s + Math.sin(a) * s * 0.7); c.stroke(); } }
  function mesa(c, x, y, a, h, col) { var b = A.hex(col), i; c.save(); c.beginPath(); c.moveTo(x - a - h * 0.24, y); c.lineTo(x - a, y - h); c.lineTo(x + a, y - h - 4); c.lineTo(x + a + h * 0.3, y); c.closePath(); c.clip(); c.fillStyle = lin(c, x - a, 0, x + a + 30, 0, [A.css(A.mix(b, WH, 0.12)), col, A.css(A.mul(b, 0.9))]); c.fillRect(x - 220, 0, 440, y); for (i = 0; i < 6; i++) { c.fillStyle = i % 2 ? 'rgba(255,240,220,.1)' : 'rgba(120,50,60,.07)'; c.fillRect(x - 220, y - h + 10 + i * 22, 440, 9); } c.restore(); }
  function dome(c, x, y, r, col) { var b = A.hex(col); c.fillStyle = lin(c, x - r, 0, x + r, 0, [A.css(A.mix(b, WH, 0.2)), col, A.css(A.mul(b, 0.88))]); c.beginPath(); c.arc(x, y, r, Math.PI, 0); c.fill(); }
  // 遠くの町：窓は建物に近い色で、灯りは少しだけ
  function town(c, w, base, hMax, col, seed, lit) { var r = A.rng(seed), b = A.hex(col), x = 0, on = A.css(A.mix(b, [255, 214, 150], 0.5)), of = A.css(A.mul(b, 0.93)); while (x < w) { var bw = Math.min(30 + r() * 26, w - x), bh = hMax * (0.4 + r() * 0.6); c.fillStyle = lin(c, x, 0, x + bw, 0, [A.css(A.mul(b, 1.06)), A.css(A.mul(b, 0.95))]); c.fillRect(x, base - bh, bw + 0.5, bh + 60); if (r() < 0.35) c.fillRect(x + bw * 0.4, base - bh - 9, 3, 10); for (var yy = base - bh + 8; yy < base - 6; yy += 13) for (var xx = x + 6; xx < x + bw - 8; xx += 11) { c.fillStyle = r() < lit ? on : of; c.fillRect(xx, yy, 5, 6.5); } x += bw; } }
  function camel(c, x, y, s) { [-9, -5, 6, 10].forEach(function (d) { c.fillRect(x + d * s, y - 16 * s, 2.2 * s, 16 * s); }); ell(c, x, y - 19 * s, 13 * s, 6 * s); ell(c, x - 1, y - 25 * s, 6 * s, 6 * s); c.lineWidth = 3.6 * s; c.strokeStyle = c.fillStyle; c.beginPath(); c.moveTo(x + 11 * s, y - 19 * s); c.quadraticCurveTo(x + 18 * s, y - 19 * s, x + 18 * s, y - 32 * s); c.stroke(); ell(c, x + 21 * s, y - 34 * s, 5 * s, 3 * s); }
  function pineSil(c, x, y, s, col) { c.fillStyle = col; for (var i = 0; i < 3; i++) poly(c, [x, y - s * (0.52 + i * 0.24), x + s * (0.3 - i * 0.07), y - s * i * 0.24, x - s * (0.3 - i * 0.07), y - s * i * 0.24]); }
  var FH = 230, FB = 204, MH = 92, MB = 62; // 遠景・中景の絵の高さと、その中の地平線の位置
  // 遠景（840×230）：大きな影絵
  var FAR = [
    function (c, w, h) { hills(c, w, h, 120, 26, 4, '#b7b2dc'); hills(c, w, h, 158, 18, 9, '#aebfcf'); },
    function (c, w, h) { [[100, 100], [330, 140], [560, 112], [760, 150]].forEach(function (p, i) { wrap(w, p[0], 170, function (x) { peak(c, x, FB, 170, p[1], '#a99cd0', 0, i + 5); }); }); },
    function (c, w) { town(c, w, FB, 118, '#54479a', 3, 0.3); },
    function (c, w, h) { town(c, w, FB, 168, '#5f519c', 21, 0.26); c.strokeStyle = '#5f519c'; c.lineWidth = 3; c.beginPath(); c.moveTo(380, h); c.lineTo(400, 34); c.lineTo(420, h); c.moveTo(400, 34); c.lineTo(400, 10); c.stroke(); c.lineWidth = 1.6; c.beginPath(); for (var i = 0; i < 6; i++) { c.moveTo(384 + i * 2.6, 180 - i * 26); c.lineTo(416 - i * 2.6, 180 - i * 26); } c.stroke(); },
    function (c, w) { [[60, 84, 130], [270, 60, 172], [470, 110, 112], [690, 74, 156]].forEach(function (p) { wrap(w, p[0], 150, function (x) { mesa(c, x, FB + 26, p[1], p[2], '#e6bfa6'); }); }); },
    function (c, w, h) { [[150, 118], [330, 74], [600, 136]].forEach(function (p) { var x = p[0], a = p[1], y = FB + 10; c.fillStyle = '#f3cfa4'; poly(c, [x - a, y, x - a * 0.1, y - a * 1.05, x + a * 0.25, y]); c.fillStyle = '#dcae92'; poly(c, [x + a * 0.25, y, x - a * 0.1, y - a * 1.05, x + a, y]); }); hills(c, w, h, 186, 12, 8, '#ebc6a0'); },
    function (c, w) { [[60, 150, 170], [250, 186, 190], [450, 140, 150], [640, 192, 200], [790, 130, 130]].forEach(function (p, i) { wrap(w, p[0], p[2], function (x) { peak(c, x, FB + 12, p[2], p[1], '#9dbfe2', 0.45, i + 2); }); }); },
    function (c, w) { [[110, 190, 150], [300, 140, 130], [480, 196, 170], [700, 160, 160]].forEach(function (p, i) { wrap(w, p[0], p[2], function (x) { peak(c, x, FB + 12, p[2], p[1], '#4f86b6', 0, i + 12); }); }); },
    function (c, w, h) { hills(c, w, h, 120, 30, 15, '#7d74b8'); hills(c, w, h, 168, 14, 5, '#756bb2'); },
    function (c, w, h) { for (var i = 0; i < 9; i++) wrap(w, i * 94 + 30, 60, function (x) { var H = 80 + (i * 67) % 110, k = 16 + i % 3 * 7; c.fillStyle = lin(c, x - k, 0, x + k, 0, ['#7f68bc', '#6f58ac', '#62499e']); E.rr(c, x - k, FB - H, k * 2, H + 40, k); c.fill(); for (var j = 0; j < H / 18 - 1; j++) { c.fillStyle = 'rgba(190,200,255,.16)'; c.fillRect(x - k * 0.7, FB - H + 18 + j * 17, k * 1.4, 4); } c.fillStyle = '#7f68bc'; c.fillRect(x - 1, FB - H - 20, 2, 20); }); }
  ];
  // 中景（960×92）：地平線の上の小さな影絵。その場所らしい物はここだけ
  var MID = [
    function (c, w, h) { hills(c, w, h, 50, 9, 3, '#abc9a8'); [170, 640].forEach(function (x) { mill(c, x, 54, 34, '#9db5a4'); }); for (var i = 0; i < 15; i++) wrap(w, i * 64 + 20, 20, function (x) { c.fillStyle = i % 4 ? '#98bd98' : '#b9bd94'; var s = 7 + i * 5 % 6, y = 52 + i * 7 % 7; ell(c, x, y - s, s, s * 1.05); ell(c, x + s * 0.8, y - s * 0.7, s * 0.7, s * 0.75); }); },
    function (c, w, h) { hills(c, w, h, 56, 5, 7, '#a497c6'); c.fillStyle = '#978abb'; [[130, 1], [330, 0.7], [610, 1], [800, 0.7]].forEach(function (p) { var x = p[0], s = p[1]; c.fillRect(x - 15 * s, 38, 30 * s, 20); poly(c, [x - 19 * s, 40, x - 9 * s, 27, x + 9 * s, 27, x + 19 * s, 40]); }); for (var i = 0; i < 16; i++) wrap(w, i * 60 + 24, 12, function (x) { ell(c, x, 52, 6 + i % 3 * 2, 8 + i * 3 % 5); }); },
    function (c, w, h) { c.fillStyle = '#5f509c'; for (var i = 0; i < 16; i++) { var y = 26 + i * 7 % 15; c.fillRect(i * 60, y, 60.5, h); poly(c, [i * 60 - 2, y + 1, i * 60 + 12, y - 9, i * 60 + 48, y - 9, i * 60 + 62, y + 1]); } c.strokeStyle = 'rgba(200,180,230,.4)'; c.lineWidth = 1.2; c.beginPath(); for (i = 0; i <= w; i += 6) c.lineTo(i, 6 + 9 * Math.abs(Math.sin(i / 120 * 3.1416))); c.stroke(); for (i = 0; i < 24; i++) { c.fillStyle = 'rgba(255,206,140,.6)'; ell(c, i * 40 + 20, 13 + 9 * Math.abs(Math.sin((i * 40 + 20) / 120 * 3.1416)), 3.4, 4.4); } },
    function (c, w, h) { town(c, w, MB, 44, '#6a599f', 40, 0.22); c.fillStyle = '#6a599f'; [150, 520, 830].forEach(function (x) { c.fillRect(x, 16, 24, 16); poly(c, [x - 3, 16, x + 12, 6, x + 27, 16]); c.fillRect(x + 2, 30, 2, 14); c.fillRect(x + 20, 30, 2, 14); }); },
    function (c, w, h) { [[120, 1], [430, 0.7], [760, 1.1]].forEach(function (p) { var x = p[0], s = p[1]; c.fillStyle = '#ddb49e'; c.beginPath(); c.moveTo(x - 56 * s, h); c.lineTo(x - 44 * s, 80 - 60 * s); c.quadraticCurveTo(x, 80 - 78 * s, x + 46 * s, 80 - 56 * s); c.lineTo(x + 60 * s, h); c.lineTo(x + 24 * s, h); c.quadraticCurveTo(x + 22 * s, 80 - 40 * s, x, 80 - 42 * s); c.quadraticCurveTo(x - 22 * s, 80 - 38 * s, x - 24 * s, h); c.fill(); }); },
    function (c, w, h) { hills(c, w, h, 54, 7, 11, '#e3bda0'); c.fillStyle = '#c99f8e'; for (var i = 0; i < 4; i++) camel(c, 560 + i * 44, 56 - i, 0.72); [[172, 30], [196, 42], [226, 34], [820, 36]].forEach(function (p) { c.strokeStyle = '#c99f8e'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(p[0], 56); c.quadraticCurveTo(p[0] + 2, 40, p[0] + 5, 56 - p[1]); c.stroke(); for (var i = 0; i < 6; i++) { var a = -3 + i * 0.58; c.beginPath(); c.moveTo(p[0] + 5, 56 - p[1]); c.quadraticCurveTo(p[0] + 5 + Math.cos(a) * 7, 50 - p[1] + Math.sin(a) * 5, p[0] + 5 + Math.cos(a) * 14, 58 - p[1] + Math.sin(a) * 6); c.stroke(); } }); },
    function (c, w, h) { hills(c, w, h, 58, 5, 6, '#b4d0ea'); for (var i = 0; i < 26; i++) wrap(w, i * 37 + 12, 14, function (x) { if (i % 9 !== 4) pineSil(c, x, 62 + i % 3 * 2, 26 + i * 11 % 18, i % 2 ? '#93b8d6' : '#9fc2dd'); }); },
    function (c, w, h) { hills(c, w, h, 58, 5, 9, '#3f789f'); for (var i = 0; i < 22; i++) wrap(w, i * 44 + 12, 14, function (x) { pineSil(c, x, 62 + i % 3 * 2, 26 + i * 11 % 20, i % 2 ? '#386c94' : '#3d749c'); }); },
    function (c, w, h) { hills(c, w, h, 56, 6, 4, '#6f64ac'); [150, 640].forEach(function (x) { dome(c, x, 58, 24, '#877cc0'); dome(c, x + 40, 58, 14, '#8074ba'); c.fillStyle = 'rgba(255,224,160,.45)'; c.fillRect(x - 5, 46, 10, 9); }); c.fillStyle = '#857abe'; poly(c, [392, 58, 398, 40, 414, 40, 420, 58]); E.rr(c, 398, 26, 16, 15, 5); c.fill(); },
    function (c, w, h) { for (var i = 0; i < 9; i++) wrap(w, i * 107 + 40, 40, function (x) { dome(c, x, 62, 18 + i % 3 * 8, i % 2 ? '#6a50a6' : '#745aae'); }); c.fillStyle = '#6a50a6'; c.fillRect(0, 60, w, h); }
  ];
  // 地面の切り口（512×172。上の 12 は草などのはみ出し）
  var SOIL = [['grass', '#5fae3c', 'dirt', '#a8683f'], ['grass', '#b89a3c', 'dirt', '#96604a'], ['concrete', '#b8a8cc', 'brick', '#8a5a8a'], ['concrete', '#c0c6dc', 'brick', '#a8605a'], ['sand', '#f0b078', 'rock', '#c4643e'], ['sand', '#f6d08a', 'sand', '#d29a56'], ['snow', '#fbfdff', 'dirt', '#7682aa'], ['snow', '#f2fbff', 'rock', '#7fb8e0'], ['rock', '#cfc8e6', 'rock', '#9389c0'], ['metal', '#c8d0f4', 'metal', '#7a80c4']];
  function strip(k) {
    var m = SOIL[k], T0 = 12, tk = k === 3 || k === 9 ? 12 : k === 2 ? 16 : 20;
    return A.layer(512, 172, function (c, w) {
      var r = A.rng(k + 60), i, x, y; A.fill(c, m[2], m[3], 0, T0, w, 160);
      c.fillStyle = A.css(A.hex(m[3]), 0.5); c.fillRect(0, T0, w, 160); // 素材の模様は半分にうすめる（目を引かないように）
      if (k === 0 || k === 1 || k === 6) for (i = 0; i < 9; i++) { x = r() * w; y = T0 + 52 + r() * 92; var s = 4 + r() * 6, t = A.mul(A.hex(m[3]), 1.14); wrap(w, x, s * 1.5, function (x) { c.fillStyle = 'rgba(40,20,20,.14)'; ell(c, x + 1, y + 1.6, s * 1.2, s * 0.8); c.fillStyle = A.css(t); ell(c, x, y, s * 1.2, s * 0.8); }); }
      if (k === 4 || k === 5) for (i = 0; i < 7; i++) { c.fillStyle = i % 2 ? 'rgba(255,225,170,.12)' : 'rgba(110,30,30,.1)'; c.beginPath(); y = 48 + i * 19; c.moveTo(0, y); for (x = 0; x <= w; x += 8) c.lineTo(x, y + Math.sin(x / w * TAU * (2 + i % 3) + i) * 4); for (x = w; x >= 0; x -= 8) c.lineTo(x, y + 9 + Math.sin(x / w * TAU * (2 + i % 2) + i) * 4); c.fill(); }
      if (k === 2 || k === 3) for (i = 0; i < 4; i++) { x = i * 128 + 40; c.fillStyle = 'rgba(40,24,60,.3)'; E.rr(c, x - 3, T0 + 53, 52, 60, 3); c.fill(); c.fillStyle = 'rgba(255,206,140,.2)'; c.fillRect(x, T0 + 56, 22, 54); c.fillRect(x + 24, T0 + 56, 22, 54); } // 窓は大きく少なく、うす暗い灯り（並びは固定）
      if (k === 7) for (i = 0; i < 6; i++) { x = r() * w; y = T0 + 50 + r() * 90; wrap(w, x, 40, function (X) { c.fillStyle = 'rgba(235,252,255,.14)'; poly(c, [X, y, X + 26, y - 16, X + 34, y - 4, X + 12, y + 22]); }); }
      if (k === 9) for (i = 0; i < 4; i++) { x = i * 128; c.fillStyle = 'rgba(15,10,60,.32)'; c.fillRect(x, T0 + 10, 2, 150); c.fillRect(0, T0 + 86, w, 1.2); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(x + 2, T0 + 10, 1.2, 150); }
      c.fillStyle = lin(c, 0, T0 + 12, 0, 172, ['rgba(20,10,50,0)', 'rgba(20,10,50,.5)']); c.fillRect(0, T0, w, 160);
      // 上の面
      c.save(); c.beginPath(); c.moveTo(0, T0); c.lineTo(w, T0); for (x = w; x >= 0; x -= 8) c.lineTo(x, T0 + tk + (k === 2 || k === 3 || k === 9 ? 0 : Math.sin(x / w * TAU * 9) * 3 + Math.sin(x / w * TAU * 23) * 2.4)); c.closePath(); c.save(); c.translate(0, 4); c.fillStyle = 'rgba(25,12,50,.34)'; c.fill(); c.restore(); c.clip(); A.fill(c, m[0], m[1], 0, T0, w, 34); c.fillStyle = lin(c, 0, T0, 0, T0 + tk, ['rgba(255,255,230,.45)', 'rgba(255,255,255,0)', 'rgba(20,10,60,.28)']); c.fillRect(0, T0, w, 40);
      if (k === 9) for (i = 0; i < 16; i++) { c.fillStyle = '#7df0ff'; c.fillRect(i * 32 + 6, T0 + 6, 20, 3); }
      c.restore(); c.fillStyle = ['#d2f59a', '#ffeaa0', '#ffe9c0', '#ffffff', '#ffe0b0', '#fff4cc', '#ffffff', '#ffffff', '#ffffff', '#f4f8ff'][k]; c.fillRect(0, T0 + 0.4, w, 2.6); c.fillStyle = 'rgba(30,16,50,.55)'; c.fillRect(0, T0 - 1, w, 1.4);
      if (k < 2) { c.lineCap = 'round'; for (i = 0; i < 150; i++) { x = r() * w; var u = 1 + r() * 2.6; c.strokeStyle = A.css(A.mul(A.hex(m[1]), 0.75 + r() * 0.6)); c.lineWidth = 1.3; c.beginPath(); c.moveTo(x, T0 + 2); c.lineTo(x + (r() - 0.4) * 4, T0 + 1 - u); c.stroke(); } for (i = 0; i < 6; i++) { x = 14 + r() * 484; c.fillStyle = k ? '#fff0c0' : '#fff6e0'; for (var j2 = 0; j2 < 5; j2++) ell(c, x + Math.cos(j2 * 1.257) * 2.1, T0 + 9 + Math.sin(j2 * 1.257) * 2.1, 1.5, 1.5); c.fillStyle = '#f2a83a'; ell(c, x, T0 + 9, 1.2, 1.2); } }
    }, 2);
  }
  var FX = 840, MX = 960;
  function scene(k) {
    var d = SCN[k], S = { k: k };
    S.sky = A.layer(460, 640, function (c, w, h) {
      c.fillStyle = lin(c, 0, 90, 0, HZ + 20, d.sky); c.fillRect(0, 0, w, h); if (d.sun) { var X = d.sun[0] + 20, Y = d.sun[1] + 20, R = d.sun[2]; A.glow(c, X, Y, R * 5, d.sc || '#fff3c0', 0.75); c.fillStyle = lin(c, 0, Y - R, 0, Y + R, ['#fffdf0', d.sc || '#fff3c0']); ell(c, X, Y, R, R); }
      if (k === 2 || k === 3) { star(c, k + 1, 44, 250); A.glow(c, k === 2 ? 340 : 120, 190, 90, '#fff2c8', 0.5); A.ball(c, k === 2 ? 340 : 120, 190, 30, '#fff3cf', 'matte'); c.fillStyle = 'rgba(200,170,130,.35)'; ell(c, (k === 2 ? 340 : 120) - 8, 184, 7, 5); ell(c, (k === 2 ? 340 : 120) + 9, 200, 5, 4); }
      if (k === 7) { star(c, 4, 44, 220); for (var j = 0; j < 3; j++) for (var x = 0; x < w; x += 3) { var y = 190 + j * 46 + Math.sin(x / 70 + j * 2) * 26 + Math.sin(x / 31 + j) * 9, H = 90 + Math.sin(x / 23 + j * 3) * 26, q = A.hex(['#58ffc0', '#6ad8ff', '#c48aff'][j]); c.fillStyle = lin(c, 0, y - H, 0, y, [A.css(q, 0), A.css(q, 0.4)]); c.fillRect(x, y - H, 3, H); } }
      if (k > 7) {
        star(c, k, 70, 360); [[90, 330, 170, '#ff7ac8'], [380, 260, 150, '#5ac8ff'], [230, 400, 150, '#b07aff']].forEach(function (n) { A.glow(c, n[0], n[1], n[2], n[3], k === 9 ? 0.3 : 0.2); });
        if (k === 8) { A.glow(c, 330, 250, 120, '#7ac0ff', 0.5); c.save(); c.beginPath(); c.arc(330, 250, 62, 0, TAU); c.clip(); A.ball(c, 330, 250, 62, '#3f8fe6', 'matte'); var r = A.rng(5); for (j = 0; j < 9; j++) { c.fillStyle = '#6fbf6a'; ell(c, 280 + r() * 100, 200 + r() * 100, 8 + r() * 14, 6 + r() * 10, r() * 3); } c.fillStyle = 'rgba(255,255,255,.75)'; for (j = 0; j < 10; j++) ell(c, 276 + r() * 108, 196 + r() * 108, 14 + r() * 14, 2.5 + r() * 2.5, -0.3); c.fillStyle = lin(c, 290, 200, 390, 310, ['rgba(255,255,255,.2)', 'rgba(10,10,60,0)', 'rgba(10,10,60,.62)']); c.fillRect(260, 180, 140, 140); c.restore(); }
        else { A.ball(c, 120, 230, 48, '#ffb070', 'matte'); c.save(); c.beginPath(); c.arc(120, 230, 48, 0, TAU); c.clip(); for (j = 0; j < 7; j++) { c.fillStyle = j % 2 ? 'rgba(255,240,200,.3)' : 'rgba(150,50,80,.22)'; c.save(); c.translate(120, 230); c.rotate(-0.35); c.fillRect(-60, -44 + j * 13, 120, 7); c.restore(); } c.restore(); c.lineWidth = 7; c.strokeStyle = 'rgba(255,225,190,.75)'; c.beginPath(); c.ellipse(120, 230, 86, 20, -0.35, -0.35, Math.PI + 0.35); c.stroke(); c.lineWidth = 2; c.strokeStyle = 'rgba(180,90,120,.7)'; c.beginPath(); c.ellipse(120, 230, 80, 17, -0.35, -0.35, Math.PI + 0.35); c.stroke(); A.ball(c, 370, 170, 17, '#8fd0ff', 'matte'); }
      }
      c.fillStyle = lin(c, 0, HZ - 20, 0, GY + 20, [A.css(A.hex(d.band[0]), 0), d.band[0], d.band[0], d.band[1]]); c.fillRect(0, HZ - 20, w, h); // ねこの走る帯
    }, 1.25);
    S.far = A.layer(FX, FH, function (c, w, h) { FAR[k](c, w, h); haze(c, w, h, d.band[0], d.dark ? 0.1 : 0.2, 0.6); melt(c, w, h, FB - 34); }, 1.25);
    S.mid = A.layer(MX, MH, function (c, w, h) { MID[k](c, w, h); haze(c, w, h, d.band[0], 0.12, 0.6); melt(c, w, h, MB - 10); }, 1.5);
    S.str = strip(k);
    S.pit = A.layer(512, 160, function (c, w, h) { // 穴の奥：どの面も暗い1色（模様や灯りを置くと、穴に見えなくなるため）
      var a = A.hex(d.pit[1]); c.fillStyle = lin(c, 0, 0, 0, h, [A.css(A.mix(a, A.hex(d.pit[0]), 0.35)), A.css(a), A.css(A.mul(a, 0.6))]); c.fillRect(0, 0, w, h);
    }, 1);
    return S;
  }

  /* ---- 物：外わくが当たり判定の大きさになるように描き、暗いふちをつける ---- */
  // よける物は全部、いちばん外が赤いふち、その内に暗い線（わくの大きさは変えない。赤は外へ1.5pxだけ）。赤はほかの物に使わない
  var RED = '#f0263a';
  function mk(key, w, h, fn, line, rim, fit) {
    if (SP[key]) return SP[key]; var P = 6, q = 3, W = w + 12, H = h + 12, a = A.layer(W, H, function (c) { c.translate(P, P); fn(c, w, h); c.globalCompositeOperation = 'source-atop'; c.fillStyle = lin(c, 0, 0, w, h, ['rgba(255,252,225,.24)', 'rgba(255,255,255,0)', 'rgba(20,10,60,.2)']); c.fillRect(-P, -P, W, H); }, q);
    var sil = function (col) { return A.layer(W, H, function (c) { A.put(c, a, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = col; c.fillRect(0, 0, W, H); }, q); }, b = sil(line || '#2a1a30'), o = rim && sil(rim), ring = function (c, L, r) { for (var i = 0; i < 16; i++) A.put(c, L, Math.cos(i * 0.3927) * r, Math.sin(i * 0.3927) * r); };
    return SP[key] = A.layer(W, H, function (c) {
      if (fit) { ring(c, o, 1.5); A.put(c, o, 0, 0); c.translate(W / 2, H / 2); c.scale(1 - 2 / w, 1 - 2 / h); c.translate(-W / 2, -H / 2); ring(c, b, 1.2); A.put(c, a, 0, 0); }
      else { if (o) ring(c, o, 2.4); ring(c, b, 1.3); A.put(c, a, 0, 0); }
    }, q);
  }
  function box(c, L, x, y, w, h) { var u = w / (L.lw - 12), v = h / (L.lh - 12); c.drawImage(L, x - 6 * u, y - 6 * v, L.lw * u, L.lh * v); }
  function tex(c, kind, col, w, h, r) { c.save(); E.rr(c, 0, 0, w, h, r || 3); c.clip(); A.fill(c, kind, col, 0, 0, w, h); c.restore(); }
  function zebra(c, x, y, w, h, a, b) { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = a; c.fillRect(x, y, w, h); c.fillStyle = b; for (var i = -h; i < w + h; i += h * 1.5) poly(c, [x + i, y + h, x + i + h, y, x + i + h * 1.7, y, x + i + h * 0.7, y + h]); c.restore(); }
  function boulder(c, w, h, col, seed) { c.save(); c.beginPath(); c.moveTo(0, h); c.lineTo(w * 0.02, h * 0.42); c.lineTo(w * 0.17, h * 0.1); c.lineTo(w * 0.5, 0); c.lineTo(w * 0.84, h * 0.08); c.lineTo(w * 0.98, h * 0.45); c.lineTo(w, h); c.closePath(); c.clip(); A.fill(c, 'rock', col, 0, 0, w, h); c.fillStyle = 'rgba(255,255,255,.34)'; poly(c, [w * 0.17, h * 0.1, w * 0.5, 0, w * 0.6, h * 0.26, w * 0.24, h * 0.4]); c.fillStyle = 'rgba(20,10,50,.3)'; poly(c, [w * 0.6, h * 0.26, w * 0.84, h * 0.08, w, h * 0.45, w, h, w * 0.7, h]); c.restore(); }
  function crystal(c, w, h, a, b, d) { [[0.02, 0.5, 0.34], [0.62, 0.98, 0.42], [0.22, 0.8, 0]].forEach(function (p) { var x0 = w * p[0], x1 = w * p[1], m = (x0 + x1) / 2, t = h * p[2], s = (x1 - x0) * 0.35; c.fillStyle = a; poly(c, [x0, h, x0, t + s, m, t, m, h]); c.fillStyle = b; poly(c, [m, h, m, t, x1, t + s, x1, h]); c.fillStyle = d; poly(c, [x0 + 2, h, x0 + 2, t + s + 1, m - 3, t + 6, m - 6, h]); }); }
  function drum(c, w, y, h, col) { c.fillStyle = lin(c, 0, 0, w, 0, [A.css2(col, 1.25), A.css2(col, 1.5), col, A.css2(col, 0.6)]); E.rr(c, 0, y, w, h, 3); c.fill(); c.fillStyle = 'rgba(255,255,255,.35)'; [0.02, 0.32, 0.64].forEach(function (k) { c.fillRect(0, y + h * k + 1, w, 2); }); c.fillStyle = 'rgba(20,0,20,.3)'; [0.09, 0.39, 0.71].forEach(function (k) { c.fillRect(0, y + h * k + 1, w, 2); }); }
  function cactus(c, w, h, ball) {
    var g = ['#8fe07a', '#3fae4c', '#1f7a3c'], rib = function (x, y, a, b) { c.fillStyle = lin(c, x, 0, x + a, 0, g); E.rr(c, x, y, a, b, Math.min(a, b) / 2); c.fill(); c.strokeStyle = 'rgba(10,70,40,.4)'; c.lineWidth = 1.2; for (var i = 1; i < a / 5; i++) { c.beginPath(); c.moveTo(x + i * 5, y + 4); c.lineTo(x + i * 5, y + b - 2); c.stroke(); } };
    if (ball) { c.fillStyle = c.createRadialGradient(w * 0.32, h * 0.25, 2, w / 2, h / 2, w * 0.6); c.fillStyle.addColorStop(0, g[0]); c.fillStyle.addColorStop(0.5, g[1]); c.fillStyle.addColorStop(1, g[2]); c.beginPath(); c.moveTo(w * 0.06, h); c.bezierCurveTo(-w * 0.1, h * 0.1, w * 0.2, 0, w / 2, 0); c.bezierCurveTo(w * 0.8, 0, w * 1.1, h * 0.1, w * 0.94, h); c.fill(); c.strokeStyle = 'rgba(10,70,40,.45)'; c.lineWidth = 1.5; [-0.6, -0.22, 0.22, 0.6].forEach(function (k) { c.beginPath(); c.moveTo(w / 2 + k * w * 0.3, 2); c.quadraticCurveTo(w / 2 + k * w * 0.95, h * 0.5, w / 2 + k * w * 0.62, h); c.stroke(); }); }
    else { rib(-2, 22, 9, 27); rib(-2, 40, 16, 9); rib(23, 14, 9, 25); rib(18, 31, 14, 9); rib(7, 0, 16, h + 4); }
    c.strokeStyle = '#fffbe0'; c.lineWidth = 1; for (var y = 6; y < h - 3; y += 8) for (var x = ball ? 7 : 10; x < (ball ? w - 4 : 22); x += ball ? 8.4 : 5) { c.beginPath(); c.moveTo(x - 1.8, y - 2.2); c.lineTo(x, y); c.lineTo(x + 1.8, y - 2.2); c.stroke(); }
    c.fillStyle = '#ff5a9a'; [-3, 0, 3].forEach(function (d) { ell(c, (ball ? w / 2 : 15) + d, 1.6 - Math.abs(d) * 0.2, 2.4, 2.4); }); c.fillStyle = '#ffe26a'; ell(c, ball ? w / 2 : 15, 1.4, 1.4, 1.4);
  }
  // 「あぶない」の三角の札（自然物の障害物に付ける）
  function warn(c, x, y, r) { c.lineJoin = 'round'; c.fillStyle = c.strokeStyle = '#ff3a44'; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y - r); c.lineTo(x + r, y + r * 0.72); c.lineTo(x - r, y + r * 0.72); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#fff'; c.fillRect(x - 1.5, y - r * 0.45, 3, r * 0.62); c.fillRect(x - 1.5, y + r * 0.34, 3, 3); }
  // 低い障害物（44×40）
  var BLK = [
    function (c, w, h) { tex(c, 'wood', '#c8743c', w, h); c.fillStyle = '#e8944e'; c.fillRect(0, 0, w, 7); c.fillRect(0, h - 7, w, 7); c.fillRect(0, 0, 7, h); c.fillRect(w - 7, 0, 7, h); c.strokeStyle = '#8a3f1e'; c.lineWidth = 8.6; c.beginPath(); c.moveTo(7, h - 7); c.lineTo(w - 7, 7); c.stroke(); c.strokeStyle = '#e8944e'; c.lineWidth = 6; c.stroke(); c.fillStyle = '#5a4a52'; [[0, 0], [w - 9, 0], [0, h - 9], [w - 9, h - 9]].forEach(function (p) { c.fillRect(p[0], p[1], 9, 9); }); c.fillStyle = '#e8e0e0'; [[4, 4], [w - 5, 4], [4, h - 5], [w - 5, h - 5]].forEach(function (p) { ell(c, p[0], p[1], 1.6, 1.6); }); },
    function (c, w, h) { boulder(c, w, h, '#a8a0b0'); c.fillStyle = '#86b04a'; [[0.3, 0.1, 9], [0.5, 0.04, 9], [0.7, 0.08, 7], [0.18, 0.24, 5]].forEach(function (p) { ell(c, w * p[0], h * p[1] + 3, p[2], 4); }); warn(c, w / 2, h * 0.62, 11); },
    function (c, w, h) { c.fillStyle = lin(c, 0, 0, 0, h, ['#e8ecf8', '#8a90ac']); c.fillRect(4, 4, 5, h - 4); c.fillRect(w - 9, 4, 5, h - 4); zebra(c, 0, 5, w, 14, '#ff3a44', '#fff4ee'); zebra(c, 0, 24, w, 11, '#ff3a44', '#fff4ee'); c.fillStyle = '#ff5a3c'; ell(c, 7, 3.4, 4.6, 3.6); ell(c, w - 7, 3.4, 4.6, 3.6); c.fillStyle = '#ffe0c0'; ell(c, 6, 2.4, 1.7, 1.2); ell(c, w - 8, 2.4, 1.7, 1.2); },
    function (c, w, h) { tex(c, 'metal', '#d4d8e6', w, h, 4); c.fillStyle = 'rgba(40,40,80,.7)'; ell(c, w * 0.42, h * 0.5, 14, 14); c.fillStyle = '#9aa2c0'; for (var i = 0; i < 5; i++) { c.save(); c.translate(w * 0.42, h * 0.5); c.rotate(i * 1.257); ell(c, 6, 1.5, 6, 3.2); c.restore(); } c.fillStyle = '#e8ecf6'; ell(c, w * 0.42, h * 0.5, 3, 3); c.strokeStyle = '#6a7094'; c.lineWidth = 1; for (i = 0; i < 5; i++) { c.beginPath(); c.moveTo(w - 10, 10 + i * 5); c.lineTo(w - 3, 10 + i * 5); c.stroke(); } zebra(c, 0, h - 6, w, 6, '#ff3a44', '#fff4ee'); },
    function (c, w, h) { cactus(c, w, h, 1); },
    function (c, w, h) { tex(c, 'rock', '#4f9aa8', w, h, 2); c.fillStyle = '#ff3a44'; c.fillRect(0, 0, w, 7); c.fillRect(0, h - 7, w, 7); c.strokeStyle = '#ffe9a8'; c.lineWidth = 2.6; c.beginPath(); c.ellipse(w / 2, h / 2, 11, 6, 0, 0, TAU); c.moveTo(w / 2 - 4, h / 2 + 6); c.lineTo(w / 2 - 8, h / 2 + 11); c.stroke(); c.fillStyle = '#ffe9a8'; ell(c, w / 2, h / 2, 3.6, 3.6); },
    function (c, w, h) { [[0, 20, 0], [w / 2, 20, 0], [w / 4, 3, 1]].forEach(function (p, i) { var x = p[0], y = p[1], r = w / 4; c.fillStyle = '#8a4f2c'; E.rr(c, x, y, w / 2, h / 2, 9); c.fill(); c.fillStyle = '#e8b878'; ell(c, x + r, y + h / 4, r - 2.4, h / 4 - 2.4); c.strokeStyle = '#a8703c'; c.lineWidth = 1.2; [0.7, 0.4].forEach(function (k) { c.beginPath(); c.ellipse(x + r, y + h / 4, (r - 2.4) * k, (h / 4 - 2.4) * k, 0, 0, TAU); c.stroke(); }); }); c.fillStyle = '#fff'; ell(c, w / 2, 4, 14, 4); ell(c, w * 0.16, 21, 7, 3); ell(c, w * 0.84, 21, 7, 3); },
    function (c, w, h) { c.fillStyle = lin(c, 0, 0, w, h, ['#c8f2ff', '#4fa8e8', '#2468b8']); E.rr(c, 0, 0, w, h, 5); c.fill(); c.fillStyle = 'rgba(255,255,255,.55)'; poly(c, [4, 4, w * 0.42, 4, w * 0.2, h - 5, 4, h - 5]); c.fillStyle = 'rgba(255,255,255,.3)'; poly(c, [w * 0.56, 4, w * 0.7, 4, w * 0.48, h - 5, w * 0.34, h - 5]); c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 1.6; E.rr(c, 2.4, 2.4, w - 4.8, h - 4.8, 4); c.stroke(); c.beginPath(); c.moveTo(w - 6, 8); c.lineTo(w * 0.7, h * 0.45); c.lineTo(w * 0.86, h * 0.7); c.stroke(); warn(c, w / 2, h * 0.56, 12); },
    function (c, w, h) { boulder(c, w, h, '#6a5f9c'); c.save(); c.translate(w * 0.16, h * 0.16); crystal(c, w * 0.68, h * 0.84, '#ff8a9a', '#e02a52', 'rgba(255,255,255,.6)'); c.restore(); },
    function (c, w, h) { tex(c, 'metal', '#f04a44', w, h, 4); c.strokeStyle = '#ffd8d0'; c.lineWidth = 2.6; E.rr(c, 3, 3, w - 6, h - 6, 3); c.stroke(); c.fillStyle = '#4a1c4a'; c.fillRect(9, 9, w - 18, h - 18); zebra(c, 9, h / 2 - 5, w - 18, 10, '#ff3a44', '#fff4ee'); c.fillStyle = '#7df4ff'; [[6, 6], [w - 6, 6], [6, h - 6], [w - 6, h - 6]].forEach(function (p) { ell(c, p[0], p[1], 2.6, 2.6); }); }
  ];
  // 高い障害物（30×84）
  var PIL = [
    function (c, w, h) { c.fillStyle = lin(c, 0, 0, w, 0, ['#c08a5a', '#8a5a38', '#54341f']); E.rr(c, 1, 4, w - 2, h - 4, 4); c.fill(); c.strokeStyle = 'rgba(50,25,10,.5)'; c.lineWidth = 1.5; for (var i = 0; i < 5; i++) { c.beginPath(); c.moveTo(5 + i * 5, 12); c.quadraticCurveTo(3 + i * 5.4 + (i % 2) * 3, h * 0.5, 5 + i * 5, h); c.stroke(); } c.fillStyle = '#f0c890'; ell(c, w / 2, 6, w / 2 - 0.5, 6); c.strokeStyle = '#a87440'; c.lineWidth = 1.2; [0.7, 0.4].forEach(function (k) { c.beginPath(); c.ellipse(w / 2, 6, w / 2 * k, 6 * k, 0, 0, TAU); c.stroke(); }); c.fillStyle = '#d83c30'; c.fillRect(1, 28, w - 2, 11); c.fillStyle = '#fff4e4'; c.fillRect(1, 39, w - 2, 8); c.fillStyle = '#d83c30'; c.fillRect(1, 47, w - 2, 4); },
    function (c, w, h) { for (var i = 0; i < 4; i++) { c.save(); c.translate(i % 2 ? 1 : 0, i * h / 4); tex(c, 'rock', ['#b8b0be', '#9c94a8', '#aca0a8', '#8f889c'][i], w - 1, h / 4 - 0.6, 4); c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(2, 1.4, w - 5, 2.4); c.restore(); } c.fillStyle = '#86b04a'; ell(c, 10, 2.5, 10, 3.6); ell(c, 22, 2, 7, 3); ell(c, 25, h * 0.5, 5, 3); warn(c, w / 2, 32, 10); },
    function (c, w, h) { drum(c, w, 0, h / 2 - 0.5, '#e8503c'); drum(c, w, h / 2, h / 2, '#e8503c'); c.fillStyle = '#fff4ee'; [h * 0.25, h * 0.75].forEach(function (y) { poly(c, [w / 2, y - 10, w / 2 + 10, y + 8, w / 2 - 10, y + 8]); c.fillStyle = '#3a1a20'; c.fillRect(w / 2 - 1.3, y - 4, 2.6, 6.5); c.fillRect(w / 2 - 1.3, y + 4, 2.6, 2.4); c.fillStyle = '#fff4ee'; }); },
    function (c, w, h) { c.save(); c.translate(2, 8); tex(c, 'brick', '#c8503e', w - 4, h - 8, 1); c.restore(); c.fillStyle = '#e8d8d0'; c.fillRect(0, 0, w, 9); c.fillStyle = '#4a3038'; c.fillRect(6, 0, w - 12, 4); zebra(c, 2, 20, w - 4, 9, '#ff3a44', '#fff4ee'); },
    function (c, w, h) { cactus(c, w, h, 0); },
    function (c, w, h) { c.fillStyle = '#e8303c'; c.fillRect(0, h - 12, w, 12); c.save(); c.beginPath(); c.moveTo(3, h - 12); c.lineTo(6, 16); c.lineTo(w / 2, 0); c.lineTo(w - 6, 16); c.lineTo(w - 3, h - 12); c.closePath(); c.clip(); A.fill(c, 'rock', '#4f9aa8', 0, 0, w, h); c.fillStyle = '#ff3a44'; c.fillRect(0, 0, w, 20); c.fillStyle = 'rgba(10,30,60,.3)'; c.fillRect(w / 2, 0, w, h); c.fillStyle = '#ffe9a8'; for (var i = 0; i < 4; i++) { ell(c, w / 2, 29 + i * 12, 3.6 - i % 2, 2.4 + i % 2); c.fillRect(w / 2 - 5, 34 + i * 12, 10, 1.8); } c.restore(); c.fillStyle = '#ffe0d8'; c.fillRect(0, h - 12, w, 3); },
    function (c, w, h) { c.fillStyle = lin(c, 0, 0, w, 0, ['#d08a58', '#9a5a34', '#5c321e']); E.rr(c, 2, 5, w - 4, h - 5, 3); c.fill(); c.strokeStyle = 'rgba(50,20,10,.5)'; c.lineWidth = 1.4; for (var i = 0; i < 4; i++) { c.beginPath(); c.moveTo(7 + i * 5, 14); c.lineTo(6 + i * 5.4, h); c.stroke(); } c.fillStyle = '#e8402e'; c.fillRect(2, 24, w - 4, 14); c.fillStyle = '#fff4ee'; poly(c, [w / 2, 25, w / 2 + 7, 37, w / 2 - 7, 37]); c.fillStyle = '#fff'; ell(c, w / 2, 6, w / 2, 6); ell(c, 6, 11, 5, 5); ell(c, 21, 10, 6, 4); ell(c, w / 2, h - 1, w / 2, 4); },
    function (c, w, h) { crystal(c, w, h, '#e6faff', '#4f9ce0', 'rgba(255,255,255,.7)'); warn(c, w / 2, 48, 10); },
    function (c, w, h) { c.fillStyle = lin(c, 0, 0, w, 0, ['#ffffff', '#c4c8e4', '#7a7cac']); E.rr(c, 2, 0, w - 4, h - 8, 13); c.fill(); c.fillStyle = '#ff5a4a'; c.fillRect(2, 20, w - 4, 8); c.fillRect(2, h - 24, w - 4, 5); zebra(c, 2, 34, w - 4, 10, '#ff3a44', '#fff4ee'); c.fillStyle = '#5ad8ff'; ell(c, w / 2, 11, 5, 5); c.fillStyle = '#6a6a98'; poly(c, [0, h, 5, h - 16, w - 5, h - 16, w, h]); },
    function (c, w, h) { c.fillStyle = lin(c, 0, 0, w, 0, ['#ff9a9a', '#fff4f0', '#ff4a50', '#c01f38']); c.fillRect(5, 6, w - 10, h - 12); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 2; c.beginPath(); for (var i = 0; i < 9; i++) c.lineTo(w / 2 + (i % 2 ? 6 : -6), 12 + i * (h - 24) / 8); c.stroke(); [0, h / 2 - 5, h - 12].forEach(function (y, i) { c.save(); c.translate(0, y); tex(c, 'metal', '#5a5eb0', w, i === 1 ? 10 : 12, 3); c.fillStyle = '#7df4ff'; c.fillRect(5, 4, w - 10, 2.6); c.restore(); }); }
  ];
  function blk(k) { return mk('dash-b' + k, 44, 40, BLK[k], '#2a1024', RED, 1); }
  function pil(k) { return mk('dash-p' + k, 30, 84, PIL[k], '#2a1024', RED, 1); }
  function spike(k) { return mk('dash-s', 14, 20, function (c, w, h) { c.fillStyle = '#ffffff'; poly(c, [0, h, w / 2, 0, w * 0.6, h]); c.fillStyle = '#d2d4e4'; poly(c, [w * 0.5, h, w / 2, 0, w, h]); c.fillStyle = '#ff4a50'; poly(c, [w * 0.32, 7, w / 2, 0, w * 0.68, 7]); }, '#2a1024'); }
  function beam(k) { return mk('dash-t' + k, 110, 24, function (c, w, h) { var m = [0, 0, 0, ['metal', '#c8ccdc'], ['wood', '#b8683a'], ['rock', '#6a8a9a'], ['wood', '#a8623a'], ['metal', '#a8c4dc'], ['metal', '#b4b8dc'], ['metal', '#6a6ec0']][k]; tex(c, m[0], m[1], w, h, 3); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(2, 1.5, w - 4, 3); zebra(c, 0, h - 14, w, 14, '#ff3a44', '#fff4ee'); if (k === 6 || k === 7) { c.fillStyle = '#fff'; for (var i = 0; i < 9; i++) ell(c, 7 + i * 12, 2, 8, 3); } }, '#2a1024', RED, 1); }
  function mover(k) { return mk('dash-m', 34, 34, function (c, w, h) { tex(c, 'metal', '#f0404a', w, h, 5); c.fillStyle = '#fff4ee'; E.rr(c, 3, 3, w - 6, h - 6, 4); c.fill(); c.fillStyle = '#2a1430'; ell(c, w / 2, h / 2, 13, 13); }, '#2a1024', RED, 1); }
  function sawSpr() { return A.spr('dash-saw', 30, 30, function (c) { c.beginPath(); for (var i = 0; i < 20; i++) { var a = i / 20 * TAU, r = i % 2 ? 9 : 12.6; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fillStyle = lin(c, -10, -10, 10, 10, ['#ffffff', '#aab4cc', '#eef2fa', '#7c86a4']); c.fill(); c.strokeStyle = 'rgba(40,40,70,.5)'; c.lineWidth = 1; c.beginPath(); c.arc(0, 0, 7, 0, TAU); c.stroke(); A.ball(c, 0, 0, 3.6, '#ff4a3a'); }, 4); }

  /* ---- 主役：三毛ねこ（赤いスカーフ）。中心は (p.x, p.y-18)、足もとは +18 ---- */
  function cat(mode, f) {
    var night = SCN[Math.max(1, E.stage) - 1].dark; // 明るい面は濃い線、夜の面はその外に白い線
    return mk('dash-cat' + mode + f + (night ? 'n' : ''), 72, 60, function (c) {
      c.translate(36, 32); c.lineCap = 'round'; c.lineJoin = 'round'; var a = f / 8 * TAU, O = '#f2963c', D = '#5a4248', W = '#fffaf2', G = '#e6d8d0', run = mode === 'run', up = mode === 'up', bob = run ? -Math.abs(Math.sin(a)) * 1.6 : 0;
      function tail(p, w) { c.lineWidth = w; c.strokeStyle = O; c.beginPath(); c.moveTo(p[0], p[1]); c.quadraticCurveTo(p[2], p[3], p[4], p[5]); c.stroke(); c.strokeStyle = D; c.setLineDash([3, 5]); c.lineWidth = w - 0.4; c.lineCap = 'butt'; c.stroke(); c.setLineDash([]); c.lineCap = 'round'; c.fillStyle = D; ell(c, p[4], p[5], w / 2, w / 2); }
      function leg(x, y, g, len, col) { var fx = x + Math.sin(g) * len, fy = y + Math.cos(g) * len; c.strokeStyle = col; c.lineWidth = 5.4; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.sin(g) * len * 0.4 - 1.4, y + len * 0.55, fx, fy); c.stroke(); c.fillStyle = col === G ? '#d8c8c0' : '#fff'; ell(c, fx + 1.2, fy, 3.4, 2.5); }
      function head(x, y, r) {
        c.save(); c.translate(x, y); c.rotate(r); c.fillStyle = D; poly(c, [3, -7, 8, -14, 9.5, -4]); c.fillStyle = O; poly(c, [-8.5, -3, -7, -14, 0, -8]); c.fillStyle = '#ffb8b0'; poly(c, [-6.4, -5, -5.8, -11, -2.4, -7.6]); poly(c, [5, -7.4, 7.3, -11, 8.2, -5.6]);
        c.fillStyle = W; ell(c, 0, 0, 10.4, 9); c.save(); c.beginPath(); c.ellipse(0, 0, 10.4, 9, 0, 0, TAU); c.clip(); c.fillStyle = O; ell(c, -6, -6, 8, 7); c.fillStyle = D; ell(c, 9, -7, 5, 5); c.fillStyle = '#d87c26'; c.fillRect(-7, -8.6, 1.6, 4); c.fillRect(-4, -9, 1.6, 4); c.restore();
        c.fillStyle = 'rgba(255,130,120,.5)'; ell(c, -3.6, 3.4, 2.4, 1.6); c.fillStyle = '#fff'; ell(c, 5.4, 3, 4.6, 3.4);
        if (mode === 'hurt') { c.strokeStyle = '#2a1a20'; c.lineWidth = 1.5; [0.6, 7.2].forEach(function (e) { c.beginPath(); c.moveTo(e - 1.8, -2.4); c.lineTo(e + 1.8, 1.2); c.moveTo(e + 1.8, -2.4); c.lineTo(e - 1.8, 1.2); c.stroke(); }); }
        else { c.fillStyle = '#22161c'; ell(c, 0.8, -0.8, 2.3, 3); ell(c, 7.6, -0.8, 1.8, 2.8); c.fillStyle = '#fff'; ell(c, 0.2, -1.9, 0.95, 1.1); ell(c, 7.1, -1.9, 0.8, 1); }
        c.fillStyle = '#ff7a80'; ell(c, 5.6, 1.8, 1.5, 1); c.strokeStyle = '#7a4a48'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(3.4, 4); c.quadraticCurveTo(4.6, 5, 5.6, 3.6); c.quadraticCurveTo(6.6, 5, 7.6, 4); c.stroke(); if (up) { c.fillStyle = '#c0403c'; ell(c, 5.6, 5, 1.6, 1.7); } c.restore();
      }
      function scarf(x, y, w) { c.strokeStyle = '#c81e30'; c.lineWidth = 4.6; [0, 1].forEach(function (i) { c.strokeStyle = i ? '#ee3a44' : '#b8162a'; c.beginPath(); c.moveTo(x - 3, y); c.quadraticCurveTo(x - 9, y - 4 + Math.sin(a + i) * 3, x - 15 + i * 2, y - 2 + i * 4 + Math.sin(a * 1 + 2 + i) * 3); c.stroke(); }); c.strokeStyle = '#ee3a44'; c.lineWidth = 5; c.beginPath(); c.moveTo(x - w, y - 2); c.quadraticCurveTo(x, y + 4.4, x + w, y + 1); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x - w, y - 3); c.quadraticCurveTo(x, y + 3, x + w, y - 0.4); c.stroke(); }
      if (mode === 'ball') { // 空中2回目：くるっと丸まる
        c.fillStyle = W; ell(c, 0, 0, 15.5, 15.5); c.save(); c.beginPath(); c.arc(0, 0, 15.5, 0, TAU); c.clip(); c.fillStyle = O; ell(c, -10, -8, 11, 9); c.fillStyle = D; ell(c, -9, 11, 9, 7); c.fillStyle = G; ell(c, 8, 13, 10, 5); c.restore(); tail([-13, 8, 4, 22, 14, 7], 5); scarf(0, 6, 7); head(4, -4, 0.35); return;
      }
      c.translate(0, bob); if (!run) c.rotate(up ? -0.3 : mode === 'hurt' ? 0.5 : 0.22);
      var S = Math.sin, A1 = run ? 0.95 * S(a) : up ? 1.15 : 0.75, A2 = run ? 0.95 * S(a - 0.7) : up ? 0.85 : 0.35, B1 = run ? 0.95 * S(a + 2.7) : up ? -1.15 : -0.6, B2 = run ? 0.95 * S(a + 2) : up ? -0.85 : -0.95, ln = 11.6 - (bob ? 0 : 0);
      tail(run ? [-13, 1, -21, 1 + S(a) * 2, -21, -10 + S(a + 1) * 3] : up ? [-13, 1, -20, 6, -24, 9] : [-13, 0, -19, -4, -17, -15], 5);
      leg(-10, 5, B2, ln, G); leg(4, 5, A2, ln, G);
      c.save(); c.rotate(run ? S(a + 0.6) * 0.09 : 0); c.fillStyle = W; ell(c, -3.5, 2.5, 13, 8.2); c.save(); c.beginPath(); c.ellipse(-3.5, 2.5, 13, 8.2, 0, 0, TAU); c.clip(); c.fillStyle = O; ell(c, -3, -4, 8, 5.4); c.fillStyle = D; ell(c, -14, -1, 6, 6); c.fillStyle = 'rgba(190,150,150,.45)'; ell(c, -2, 10.4, 12, 4); c.restore(); c.restore();
      leg(-8.5, 5.4, B1, ln, W); leg(5.5, 5.4, A1, ln, W); scarf(4.5, 1.5, 6); head(7, -5.4, run ? S(a + 1) * 0.05 : up ? 0.12 : -0.08);
    }, '#32161e', night ? '#fff6ea' : 0);
  }
  function stage(s) { var k = Math.max(1, E.stage) - 1; if (!s._sc || s._sc.k !== k) { s._sc = null; s._sc = scene(k); } E.G.look.add = !!SCN[k].dark; return s._sc; }
  // お知らせの札に出す小さな絵（その面の実物を縮めたもの）
  function obsIcon(c, x, cx, cy) {
    var k = E.stage - 1, i;
    if (x === 'spikes') for (i = 0; i < 3; i++) box(c, spike(k), cx - 13 + i * 9, cy - 7, 9, 15);
    else if (x === 'tunnel') { box(c, beam(k), cx - 15, cy - 14, 30, 8); box(c, blk(k), cx - 8, cy + 1, 16, 12); }
    else if (x === 'double') { box(c, blk(k), cx - 15, cy - 6, 13, 14); box(c, blk(k), cx + 2, cy - 6, 13, 14); }
    else { var y = cy + Math.sin(E.t * 4) * 3; box(c, mover(k), cx - 10, y - 10, 20, 20); A.stamp(c, sawSpr(), cx, y, 0.59, E.t * 11); }
  }

  E.run({
    id: 'dash', emoji: '🏃', STAGES: 10, look: { hud: 'light', add: false }, PX: 50, tapStart: true, startButton: true, // tapStart/startButton：説明を読む前に始まらないよう、スタートボタンを押すまで待つ。 // 50px = 1m
    name: { ja: 'タップダッシュ', en: 'Tap Dash' },
    howto: { ja: 'タップ（スペースキー）でジャンプ。空中でもう1回跳べます。<br>障害物と穴をよけて、ゴールの旗まで走りきればステージクリア！<br>途中のアイテムで有利に。ライフ満タンでクリアすると特典つき。全10ステージ！', en: 'Tap (or Space) to jump — you can jump again mid-air.<br>Dodge obstacles and gaps and reach the goal flag to clear the stage!<br>Grab items on the way. Clear with full life for a reward. 10 stages in all!' },
    init: function (E) {
      this.lives = 3; this.gy = E.H - 140; this.startShield = false;
      this.bg = []; for (var i = 0; i < 14; i++) this.bg.push({ x0: i * 73 + E.rnd(0, 40), s: 0.15 + (i % 4) * 0.08, y: E.rnd(0, 1), w: E.rnd(0.6, 1.4), x: 0 });
      this.flakes = []; for (i = 0; i < 40; i++) this.flakes.push({ x: E.rnd(0, E.W), y: E.rnd(0, E.H), v: E.rnd(30, 80) });
    },
    setupStage: function (E) {
      var k = E.stage;
      this.L = [120, 140, 125, 150, 130, 145, 125, 155, 135, 160][k - 1]; this.Lpx = this.L * this.PX; // ステージで長さは上下するが、どんどん長くはならない（難しさは速さと障害物で上げる）
      this.speed0 = 300 + k * 24; this.speed = this.speed0;
      this.gapP = Math.min(0.42, 0.1 + k * 0.032); this.gapMax = 110 + k * 7;
      this.reset(E);
      if (this.startShield) { this.p.shield = true; this.startShield = false; this.shieldGift = 2.5; }
    },
    reset: function (E) {
      this.p = { x: 90, y: this.gy, vy: 0, jumps: 0, rot: 0, shield: false, inv: 0 };
      this.sd = 0; this.obs = []; this.stars = []; this.items = []; this.ground = [{ x: -50, w: E.W + 450 }]; this.groundEnd = E.W + 400;
      this.trailT = 0; this.deadT = 0; this.got = 0; this.spawned = 0; this.acc = 0; this.magnet = 0; this.superT = 0; this.shieldGift = 0;
    },
    // ミスしたら、その場所から少し（10m）戻って再開。星の集計は引き継ぐ
    respawn: function (E) {
      var sd = Math.max(0, this.sd - 10 * this.PX), got = this.got, spawned = this.spawned;
      this.reset(E); this.sd = sd; this.got = got; this.spawned = spawned;
      this.ground = [{ x: -50, w: E.W + 150 }]; this.groundEnd = E.W + 100;
      this.p.inv = 1.2;
    },
    newItems: function (E) {
      var out = [], k = E.stage, x;
      for (x in OBST_NOTE) if (OBST_FROM[x] === k) (function (x) { out.push({ tag: { text: { ja: 'よける', en: 'AVOID' }, color: '#ff4d4d' }, text: T(OBST_NOTE[x]), icon: function (c, cx, cy) { obsIcon(c, x, cx, cy); } }); })(x);
      for (x in ITEM_NOTE) if (ITEM_FROM[x] === k) (function (x) { out.push({ tag: { text: { ja: 'とる', en: 'GRAB' }, color: '#2fb344' }, text: T(ITEM_NOTE[x]), icon: function (c, cx, cy) { c.save(); c.translate(cx, cy); c.scale(0.8, 0.8); drawItemIcon(c, x, 0, 0, E.t); c.restore(); } }); })(x);
      return out.slice(0, 2);
    },
    goalText: function (E) { return T(theme(E.stage).name) + T({ ja: '・' + this.L + 'm 走りきろう！', en: ' · Run ' + this.L + 'm!' }); },
    progress: function (E) { var sd = this.sd || 0, left = Math.max(0, Math.ceil((this.Lpx - sd) / this.PX)); return { v: sd / this.Lpx, text: T({ ja: 'ゴールまで ' + left + 'm', en: left + 'm to goal' }) }; },
    hudRight: function (c, E, x, y) { E.drawHearts(c, x, y, this.lives, 3); },
    flagX: function () { return this.p.x + (this.Lpx - this.sd); },
    jump: function (E) {
      var p = this.p; if (!p || p.jumps >= 2 || this.deadT > 0) return;
      p.vy = p.jumps ? -620 : -700; p.jumps++; E.sfx(p.jumps === 1 ? 420 : 620, 0.12, 'square', 0.05, 1.8);
      E.burst(p.x, p.y, '#ffffff', 8, 160, 3);
    },
    onDown: function (x, y, E) { this.jump(E); },
    onKey: function (k, E) { if (k === ' ' || k === 'ArrowUp') this.jump(E); },
    onGround: function (x) { return this.ground.some(function (g) { return x > g.x && x < g.x + g.w; }); },
    // 障害物を1つ置いて、その幅を返す
    place: function (E, type, x) {
      var gy = this.gy, o;
      if (type === 'block') o = { type: type, x: x, w: E.rnd(32, 56), h: E.rnd(32, 48) };
      else if (type === 'pillar') o = { type: type, x: x, w: 30, h: E.rnd(72, 95) };
      else if (type === 'double') { this.obs.push({ type: 'block', x: x, w: 32, h: 40 }); o = { type: 'block', x: x + 32 + E.rnd(150, 190), w: 32, h: E.rnd(36, 48) }; }
      else if (type === 'spikes') o = { type: type, x: x, w: E.rnd(100, 150), h: 20 };
      else if (type === 'tunnel') { o = { type: 'block', x: x + 30, w: 40, h: 34 }; this.obs.push({ type: 'bar', x: x, w: 110, top: gy - 190, bot: gy - 166 }); this.obs.push(o); return 110; }
      else if (type === 'mover') o = { type: type, x: x, w: 34, h: 34, base: gy - 95, amp: 70, ph: Math.random() * 6 };
      this.obs.push(o); return (o.x - x) + o.w;
    },
    build: function (E) {
      var k = E.stage, fx = this.flagX(), types = [], x;
      for (x in OBST_FROM) if (OBST_FROM[x] <= k) types.push(x);
      while (this.groundEnd < E.W + 700) {
        var gap = Math.random() < this.gapP ? E.rnd(85, this.gapMax) : 0;
        if (gap && Math.abs(this.groundEnd - fx) < 260) gap = 0;
        var len = E.rnd(420, 760), gx = this.groundEnd + gap;
        this.ground.push({ x: gx, w: len });
        var pos = gx + E.rnd(150, 260);
        while (pos < gx + len - 140) {
          if (Math.abs(pos - fx) < 240 || pos > fx + 300) { pos += 120; continue; }
          if (Math.random() < 0.72) { var t = E.pick(types); pos += this.place(E, t, pos); }
          pos += E.rnd(200, 320) + this.speed * 0.25;
        }
        for (var j = 0; j < 4; j++) { var sx = gx + 80 + j * 40; if (sx < fx - 40) { this.stars.push({ x: sx, y: this.gy - (Math.random() < 0.5 ? 60 : 150), got: false }); this.spawned++; } }
        // アイテム（ステージにつき数個）
        var its = []; for (x in ITEM_FROM) if (ITEM_FROM[x] <= k) its.push(x);
        if (its.length && Math.random() < 0.28 && gx + len / 2 < fx - 200) this.items.push({ type: E.pick(its), x: gx + len * E.rnd(0.3, 0.7), y: this.gy - E.rnd(90, 130) });
        this.groundEnd = gx + len;
      }
    },
    die: function (E) {
      var p = this.p; this.lives--;
      if (this.lives <= 0) { this.deadT = 0; return E.die({ x: p.x, y: p.y - 18, color: theme(E.stage).trail }); } // 最後のミスはやられ演出
      this.deadT = 1.1;
      E.burst(p.x, p.y - 18, theme(E.stage).trail, 44, 440, 5); E.shake(12); E.boom(0.3); E.flash('#ff4d4d', 0.3);
    },
    // 障害物に当たったとき：スター中は粉砕、シールドがあれば身代わり、なければミス
    hit: function (E, o, i) {
      var s = this, p = s.p, cx = o.x + (o.w || 30) / 2, cy = o.type === 'bar' ? (o.top + o.bot) / 2 : o.type === 'mover' ? s.moverY(o, E) : s.gy - o.h / 2;
      if (s.superT > 0 || p.shield || p.inv > 0) {
        if (p.inv > 0 && s.superT <= 0 && !p.shield) return false;
        s.obs.splice(i, 1); E.burst(cx, cy, theme(E.stage).obs, 30, 380, 5); E.ring(cx, cy, '#fff', 60); E.shake(7); E.boom(0.15);
        if (s.superT > 0) { E.addScore(50); E.text(cx, cy - 30, '+50', '#ffe066', 20); }
        else { p.shield = false; p.inv = 0.8; E.text(p.x + 30, p.y - 70, T({ ja: 'シールドで防いだ！', en: 'Shield saved you!' }), '#a5d8ff', 18); E.sfx(700, 0.2, 'triangle', 0.06, 0.5); }
        return false;
      }
      s.die(E); return true;
    },
    moverY: function (o, E) { return o.base + Math.sin(E.t * 2.4 + o.ph) * o.amp; },
    update: function (dt, E) {
      var s = this, p = s.p;
      if (s.shieldGift > 0) s.shieldGift -= dt;
      if (s.deadT > 0) {
        s.deadT -= dt;
        if (s.deadT <= 0) { s.respawn(E); var m = Math.floor(s.sd / s.PX); E.text(E.W / 2, E.H / 2, T({ ja: m + 'm から再スタート！', en: 'Restart from ' + m + 'm!' }), '#fff', 30); E.sfx(523, 0.15, 'square', 0.05); }
        return;
      }
      if (s.superT > 0) s.superT -= dt; if (s.magnet > 0) s.magnet -= dt; if (p.inv > 0) p.inv -= dt;
      s.speed = Math.min(s.speed0 + 120, s.speed0 + s.sd / 60) * (s.superT > 0 ? 1.3 : 1);
      var mv = s.speed * dt; s.sd += mv;
      s.acc += mv / 10; if (s.acc >= 1) { var add = Math.floor(s.acc); s.acc -= add; E.addScore(add, true); }
      [s.ground, s.obs, s.stars, s.items].forEach(function (a) { a.forEach(function (o) { o.x -= mv; }); });
      s.groundEnd -= mv; s.ground = s.ground.filter(function (g) { return g.x + g.w > -50; });
      s.obs = s.obs.filter(function (o) { return o.x + (o.w || 30) > -50; }); s.stars = s.stars.filter(function (o) { return o.x > -30 && !o.got; });
      s.items = s.items.filter(function (o) { return o.x > -30 && !o.got; });
            s.build(E);
      p.vy += 2000 * dt; var ny = p.y + p.vy * dt;
      if (p.vy >= 0 && p.y <= s.gy && ny >= s.gy && s.onGround(p.x)) {
        if (p.jumps) { E.burst(p.x, s.gy, '#ffffff', 10, 140, 3); E.sfx(160, 0.06, 'triangle', 0.05); }
        ny = s.gy; p.vy = 0; p.jumps = 0;
      } else if (p.y >= s.gy - 0.5 && !s.onGround(p.x) && p.jumps === 0) p.jumps = 1;
      p.y = ny; p.rot = p.jumps ? p.rot + dt * 10 : 0;
      s.trailT -= dt;
      if (s.trailT <= 0) { s.trailT = 0.03; E.parts.push({ x: p.x - 14, y: p.y - 18, vx: -120, vy: -60, life: 0.35, max: 0.35, c: s.superT > 0 ? E.hsl(E.t * 600 % 360, 95, 60) : theme(E.stage).trail, s: s.superT > 0 ? 8 : 5, g: 1 }); }
      // 当たり判定（プレイヤーは x±14、y-34〜y-2）
      var pl = p.x - 14, pr = p.x + 14, pt = p.y - 34, pb = p.y - 2;
      for (var i = s.obs.length - 1; i >= 0; i--) {
        var o = s.obs[i], ot, ob;
        if (pr < o.x || pl > o.x + o.w) continue;
        if (o.type === 'bar') { ot = o.top; ob = o.bot; }
        else if (o.type === 'mover') { var my = s.moverY(o, E); ot = my - 17; ob = my + 17; }
        else { ot = s.gy - o.h + 4; ob = s.gy; }
        if (pb > ot && pt < ob) { if (s.hit(E, o, i)) return; }
      }
      s.stars.forEach(function (st) {
        if (st.got) return;
        if (s.magnet > 0) { var dx = p.x - st.x, dy = (p.y - 18) - st.y, d = Math.hypot(dx, dy); if (d < 200) { st.x += dx / d * 600 * dt; st.y += dy / d * 600 * dt; } }
        if (Math.abs(st.x - p.x) < 26 && Math.abs(st.y - (p.y - 18)) < 34) {
          st.got = true; s.got++; E.addScore(25); E.burst(st.x, st.y, '#ffe066', 16, 270, 3.5); E.text(st.x, st.y - 20, '+25', '#ffe066', 18); E.sfx(1100, 0.08, 'square', 0.04, 1.5);
        }
      });
      s.items.forEach(function (it) {
        if (it.got || Math.abs(it.x - p.x) > 28 || Math.abs(it.y - (p.y - 18)) > 36) return;
        it.got = true; E.burst(it.x, it.y, '#ffffff', 24, 300, 4); E.ring(it.x, it.y, '#fff', 70); E.sfx(880, 0.25, 'triangle', 0.07, 2);
        if (it.type === 'shield') { p.shield = true; E.text(p.x + 40, p.y - 80, T({ ja: 'シールド！', en: 'SHIELD!' }), '#a5d8ff', 22); }
        if (it.type === 'magnet') { s.magnet = 7; E.text(p.x + 40, p.y - 80, T({ ja: 'マグネット！', en: 'MAGNET!' }), '#ff8787', 22); }
        if (it.type === 'super') { s.superT = 4.5; E.text(E.W / 2, E.H / 2 - 60, T({ ja: 'スーパースター！', en: 'SUPER STAR!' }), '#ffe066', 36); E.flash('#fff6c0', 0.3); E.shake(6); }
      });
      if (p.y > E.H + 60) return s.die(E);
      if (s.sd >= s.Lpx) {
        var ratio = s.spawned ? s.got / s.spawned : 1;
        E.burst(p.x, p.y - 18, '#ffe066', 50, 420, 4.5);
        var bonus = 300 * E.stage + s.got * 10;
        if (s.lives >= 3) {
          bonus += 500 * E.stage; s.startShield = E.stage < this.STAGES;
          E.text(E.W / 2, E.H - 230, T({ ja: 'ライフ満タンボーナス！', en: 'FULL LIFE BONUS!' }), '#ff8aa0', 24);
          if (s.startShield) E.text(E.W / 2, E.H - 200, T({ ja: '次はシールド付きでスタート', en: 'Next stage starts with a shield' }), '#a5d8ff', 18);
        } else { s.lives++; E.text(E.W / 2, E.H - 200, T({ ja: 'ライフ +1', en: 'LIFE +1' }), '#ff8aa0', 26); }
        E.stageClear(bonus, ratio >= 0.7 ? 3 : ratio >= 0.4 ? 2 : 1);
      }
    },
    drawBg: function (c, E, S) {
      var s = this, SPAN = E.W + 600, off = s.sd, d = SCN[S.k];
      s.bg.forEach(function (b) { b.x = (((b.x0 - off * b.s) % SPAN) + SPAN) % SPAN - 300; });
      A.put(c, S.sky, -20, -20);
      if (d.cl) for (var i = 0; i < 4; i++) { var cs = 30 + i % 3 * 11, X = (((i * 171 + 60 - off * (0.03 + i * 0.012)) % 640) + 640) % 640 - 100; A.stamp(c, A.spr('dash-cl' + d.cl, 120, 80, function (k) { A.cloud(k, -4, 8, 44, 0.92); k.globalCompositeOperation = 'source-atop'; k.fillStyle = A.css(A.hex(d.cl), 0.55); k.fillRect(-60, -40, 120, 80); }), X, 180 + (i * 67) % 74, cs / 44, 0, 0.7); }
      roll(c, S.far, off * 0.1, HZ - FB); roll(c, S.mid, off * 0.32, HZ - MB + 8);
      if (themeIdx(E.stage) === 3) { c.fillStyle = '#fff'; s.flakes.forEach(function (f) { f.y += f.v / 60; f.x -= 1; if (f.y > E.H) { f.y = E.HUD_H; f.x = E.rnd(0, E.W + 100); } if (f.x < 0) f.x += E.W; var fa = (HZ - 10 - f.y) / 120; if (fa <= 0) return; c.globalAlpha = Math.min(0.7, fa); c.beginPath(); c.arc(f.x, f.y, 1.2 + f.v / 60, 0, 6.283); c.fill(); }); c.globalAlpha = 1; }
    },
    // 地面：足場は切り口つきの厚い板。切れ目（穴）の奥は暗く沈む
    drawGround: function (c, E, S) {
      var s = this, off = s.sd, edge = function (r) { return A.spr('dash-edge' + r, 14, 160, function (k) { k.fillStyle = r ? lin(k, -7, 0, 7, 0, ['rgba(20,10,40,0)', 'rgba(20,10,40,.6)']) : lin(k, -7, 0, 7, 0, ['rgba(255,250,225,.75)', 'rgba(255,250,225,.12)', 'rgba(255,250,225,0)']); k.fillRect(-7, -80, 14, 160); }, 1); };
      roll(c, S.pit, off * 0.85, GY);
      s.ground.forEach(function (g) {
        var x = Math.max(-20, g.x), end = Math.min(E.W + 20, g.x + g.w); if (end <= x) return;
        while (x < end) { var u = (((x + off) % 512) + 512) % 512, w = Math.min(512 - u, end - x); c.drawImage(S.str, u * 2, 0, w * 2, 344, x, GY - 12, w, 172); x += w; }
        if (g.x > -20 && s.ground.every(function (o) { return Math.abs(o.x + o.w - g.x) > 1; })) { A.stamp(c, edge(0), g.x + 7, GY + 80); c.fillStyle = '#fff'; c.fillRect(g.x, GY, 14, 5); c.fillStyle = RED; c.fillRect(g.x, GY, 4, 30); c.fillRect(g.x + 8, GY, 5, 5); }
        if (g.x + g.w < E.W + 20 && s.ground.every(function (o) { return Math.abs(o.x - g.x - g.w) > 1; })) { A.stamp(c, edge(1), g.x + g.w - 7, GY + 80); c.fillStyle = '#fff'; c.fillRect(g.x + g.w - 14, GY, 14, 5); c.fillStyle = RED; c.fillRect(g.x + g.w - 4, GY, 4, 30); c.fillRect(g.x + g.w - 13, GY, 5, 5); }
      });
    },
    drawObs: function (c, E, o, S) {
      var gy = this.gy, k = S.k, cx = o.x + o.w / 2;
      if (o.x > E.W + 20) return;
      if (o.type === 'spikes') { A.soft(c, cx, gy + 2, o.w * 0.56, 6, 0.5); var n = Math.floor(o.w / 14), st = o.w / n; for (var i = 0; i < n; i++) box(c, spike(k), o.x + i * st, gy - o.h, st, o.h); c.fillStyle = '#2a1024'; c.fillRect(o.x - 1, gy - 5, o.w + 2, 6); c.fillStyle = RED; c.fillRect(o.x, gy - 4, o.w, 4); return; }
      if (o.type === 'bar') {
        [o.x + 6, o.x + o.w - 6].forEach(function (x) { c.fillStyle = 'rgba(40,36,60,.85)'; c.fillRect(x - 1.6, E.HUD_H, 3.2, o.top - E.HUD_H + 3); c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(x - 0.9, E.HUD_H, 1, o.top - E.HUD_H + 3); });
        A.soft(c, cx, gy + 3, o.w * 0.5, 5, 0.22); box(c, beam(k), o.x, o.top, o.w, o.bot - o.top); return;
      }
      if (o.type === 'mover') {
        var t = o.base - o.amp - 17, y = this.moverY(o, E);
        A.stamp(c, A.spr('dash-rail', 12, 178, function (q) { q.fillStyle = 'rgba(40,36,60,.7)'; q.fillRect(-2.6, -87, 5.2, 174); q.fillStyle = 'rgba(255,255,255,.5)'; q.fillRect(-1.6, -87, 1.3, 174); q.fillStyle = 'rgba(255,255,255,.7)'; for (var j = 0; j < 12; j++) q.fillRect(-0.4, -82 + j * 14.4, 2.2, 5); }), cx, t + 87); A.soft(c, cx, gy + 2, 18, 5, 0.18 + 0.3 * (y - o.base + o.amp) / (2 * o.amp));
        box(c, mover(k), o.x, y - 17, o.w, 34); A.stamp(c, sawSpr(), cx, y, 1, E.t * 11); return;
      }
      A.soft(c, cx + 3, gy + 2, o.w * 0.72, 7, 0.55); box(c, o.type === 'pillar' ? pil(k) : blk(k), o.x, gy - o.h, o.w, o.h);
    },
    drawGoal: function (c, E, fx) {
      var gy = this.gy; A.soft(c, fx + 6, gy + 2, 24, 6, 0.4);
      A.stamp(c, A.spr('dash-pole', 40, 150, function (k) { k.fillStyle = lin(k, -4, 0, 4, 0, ['#ffffff', '#d8dce8', '#7e869c']); k.fillRect(-3, -66, 6, 136); A.ball(k, 0, -68, 6, '#ffc93c', 'metal'); A.block(k, -14, 58, 28, 12, 3, '#2fb457'); }), fx, gy - 70);
      for (var x = 0; x < 9; x++) { var wv = Math.sin(E.t * 7 - x * 0.7) * (0.5 + x * 0.32), sh = Math.cos(E.t * 7 - x * 0.7); for (var y = 0; y < 5; y++) { c.fillStyle = (x + y) % 2 ? '#2a2636' : '#ffffff'; c.fillRect(fx + 3 + x * 7, gy - 132 + y * 8 + wv, 7.3, 8.3); } c.fillStyle = sh > 0 ? 'rgba(255,255,255,' + sh * 0.25 + ')' : 'rgba(30,20,80,' + -sh * 0.28 + ')'; c.fillRect(fx + 3 + x * 7, gy - 132 + wv, 7.3, 40); }
      E.outlined(c, 'GOAL', fx + 30, gy - 150, 18, '#ffd166');
    },
    drawHero: function (c, E) {
      var s = this, p = s.p, y = p.y - 18, sup = s.superT > 0, m = p.jumps === 0 ? 'run' : p.jumps > 1 ? 'ball' : p.vy < 120 ? 'up' : 'down', f = m === 'run' ? Math.floor(s.sd / 13) % 8 : 0;
      if (E.state !== 'play' && E.state !== 'dying' && m === 'run') f = Math.floor(E.t * 14) % 8;
      if (s.onGround(p.x) && p.y <= s.gy + 1) { var h = (s.gy - p.y) / 220; A.soft(c, p.x, s.gy + 3, 21 - h * 8, 6 - h * 2, 0.55 - h * 0.35); }
      if (sup) { var hc = ['#ff5a5a', '#ffb03a', '#ffee5a', '#5aff8a', '#5ac8ff', '#d07aff'], q = Math.floor(E.t * 4); A.glow(c, p.x, y, 50, '#ffe05a', 0.75); A.stamp(c, A.spr('dash-ray', 96, 96, function (k) { for (var j = 0; j < 12; j++) { k.rotate(TAU / 12); k.fillStyle = lin(k, 0, -14, 0, -46, ['rgba(255,226,90,.95)', 'rgba(255,190,40,0)']); poly(k, [-7, -14, 7, -14, 1, -46, -1, -46]); } var g = k.createRadialGradient(0, 0, 4, 0, 0, 30); g.addColorStop(0, 'rgba(255,250,200,1)'); g.addColorStop(0.7, 'rgba(255,214,70,.85)'); g.addColorStop(1, 'rgba(255,180,30,0)'); k.fillStyle = g; ell(k, 0, 0, 30, 30); }), p.x, y, 1.05 + 0.08 * Math.sin(E.t * 14), E.t * 3); A.stamp(c, cat(m, f), p.x - 26, y - 2, 1, m === 'ball' ? p.rot : 0, 0.28); for (var i = 0; i < 5; i++) { var a = E.t * 5 + i * 1.257; E.drawStar(c, p.x + Math.cos(a) * 30, y + Math.sin(a) * 28, 6.5, hc[(q + i) % 6]); } }
      A.stamp(c, cat(m, f), p.x - 1, y - 2, 1, m === 'ball' ? p.rot : 0);
      if (p.shield) A.stamp(c, A.spr('dash-bub', 64, 64, function (k) { var g = k.createRadialGradient(-8, -9, 4, 0, 0, 29); g.addColorStop(0, 'rgba(255,255,255,.12)'); g.addColorStop(0.72, 'rgba(120,200,255,.12)'); g.addColorStop(0.93, 'rgba(90,180,255,.55)'); g.addColorStop(1, 'rgba(225,246,255,.95)'); k.fillStyle = g; ell(k, 0, 0, 29, 29); k.fillStyle = 'rgba(255,255,255,.85)'; ell(k, -13, -17, 7, 3.4, -0.7); k.strokeStyle = 'rgba(255,255,255,.6)'; k.lineWidth = 2; k.beginPath(); k.arc(0, 0, 24, 0.4, 1.3); k.stroke(); }), p.x, y, 1 + 0.03 * Math.sin(E.t * 6));
      if (s.magnet > 0) for (i = 0; i < 2; i++) { var r = 34 + (E.t * 60 + i * 24) % 48; c.strokeStyle = 'rgba(255,80,90,' + (0.75 - (r - 34) / 64) + ')'; c.lineWidth = 2.6; c.beginPath(); c.arc(p.x, y, r, 0, TAU); c.stroke(); }
    },
    draw: function (c, E) {
      var s = this, S = stage(s);
      if (!s.p) { A.put(c, S.sky, -20, -20); roll(c, S.far, 0, HZ - FB); roll(c, S.mid, 0, HZ - MB + 8); roll(c, S.str, 0, GY - 12); return; }
      s.drawBg(c, E, S); s.drawGround(c, E, S);
      var fx = s.flagX(); if (fx < E.W + 60) s.drawGoal(c, E, fx);
      s.obs.forEach(function (o) { s.drawObs(c, E, o, S); });
      s.stars.forEach(function (st) { if (st.x > E.W + 30) return; var y = st.y + Math.sin(E.t * 6 + st.x * 0.05) * 4; A.stamp(c, starSpr(), st.x, y); });
      s.items.forEach(function (it) { if (it.x < E.W + 40) drawItemIcon(c, it.type, it.x, it.y, E.t); });
      var p = s.p;
      if (s.deadT > 0 && p.y < E.H) { var q = 1.1 - s.deadT; A.stamp(c, cat('hurt', 0), p.x - q * 95, p.y - 20 - q * 330 + q * q * 620, 1, -q * 9, Math.min(1, s.deadT * 3)); } // はね飛ばされる
      if (s.deadT <= 0 && !(E.death && E.death.blown) ) { if (p.inv > 0 && Math.sin(E.t * 20) > 0) c.globalAlpha = 0.68; s.drawHero(c, E); c.globalAlpha = 1; } // 無敵の間は、うすくなったり戻ったり
      if (E.state === 'title') return;
      E.drawStar(c, 26, E.HUD_H + 20, 10); E.outlined(c, '× ' + s.got, 42, E.HUD_H + 21, 16, '#fff', 'left');
      var bx = E.W - 20;
      if (s.superT > 0) { E.outlined(c, T({ ja: '無敵 ', en: 'STAR ' }) + s.superT.toFixed(1), bx, E.HUD_H + 21, 15, '#ffe066', 'right'); bx -= 90; }
      if (s.magnet > 0) { E.outlined(c, T({ ja: '磁石 ', en: 'MAG ' }) + s.magnet.toFixed(1), bx, E.HUD_H + 21, 15, '#ff8787', 'right'); }
      if (s.shieldGift > 0) E.outlined(c, T({ ja: '特典：シールド付きスタート！', en: 'Reward: starting with a shield!' }), E.W / 2, E.HUD_H + 50, 18, '#a5d8ff');
    }
  });
})();
