/* タップダッシュ：自動で走るキャラをタップでジャンプ（2段まで）。ゴールの旗まで走りきるとクリア。全10ステージ。
   2ステージごとに景色が変わり（草原→夜の街→砂漠→雪山→宇宙）、障害物の種類も増える。
   途中のアイテム：シールド（1回ぶつかってもOK）・マグネット（星を吸い寄せる）・スター（しばらく無敵で体当たり）
   ライフ満タンでクリアすると、ボーナス点＋次のステージをシールド付きでスタート */
(function () {
  var T = function (o) { return E.T(o); };
  var THEMES = [
    { name: { ja: '夕焼けの草原', en: 'Sunset Meadow' }, obs: '#d8844a', trail: '#fff2c8' },
    { name: { ja: '夜の街', en: 'Night City' }, obs: '#ffd23c', trail: '#ffe08a' },
    { name: { ja: '砂漠', en: 'Desert' }, obs: '#5cc060', trail: '#fff6d8' },
    { name: { ja: '雪山', en: 'Snowy Peaks' }, obs: '#7cc4f4', trail: '#ffffff' },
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

  // 取る物：ガラス玉の中に入ったアイテム
  function drawItemIcon(c, type, x, y, t) {
    t = t || 0; y += Math.sin(t * 5 + x * 0.03) * 4; A.glow(c, x, y, 30, { shield: '#6ac4ff', magnet: '#ff9a8a', super: '#ffe45a' }[type], 0.75);
    if (type === 'super') E.drawStar(c, x, y, 14.5, ['#ff6a6a', '#ffb03a', '#ffe45a', '#6aec8a', '#6ac4ff', '#d48aff'][Math.floor(t * 9) % 6]);
    A.stamp(c, A.spr('dash-i' + type, 44, 44, function (k) {
      if (type === 'shield') { var sh = function (r) { k.beginPath(); k.moveTo(0, -12 * r); k.quadraticCurveTo(5 * r, -8 * r, 10.5 * r, -8 * r); k.quadraticCurveTo(11 * r, 6 * r, 0, 13 * r); k.quadraticCurveTo(-11 * r, 6 * r, -10.5 * r, -8 * r); k.quadraticCurveTo(-5 * r, -8 * r, 0, -12 * r); k.fill(); }; k.fillStyle = '#1c3f78'; sh(1.12); k.fillStyle = lin(k, -10, -12, 10, 12, ['#ffffff', '#b8c8de', '#8496b4']); sh(1); k.fillStyle = lin(k, -8, -9, 8, 10, ['#7cd0ff', '#2f8ae8', '#1a55b8']); sh(0.76); k.fillStyle = 'rgba(255,255,255,.45)'; poly(k, [0, -9, 0, 9, -6, 3, -7.6, -5.6]); }
      if (type === 'magnet') { k.rotate(-0.3); var u = function (w, col) { k.strokeStyle = col; k.lineWidth = w; k.beginPath(); k.moveTo(-8, 8); k.lineTo(-8, -1); k.arc(0, -1, 8, Math.PI, 0); k.lineTo(8, 8); k.stroke(); }; u(9.6, '#6a1020'); u(7.4, lin(k, -11, 0, 11, 0, ['#ff8a7a', '#ee2f3c', '#a8122a'])); k.fillStyle = lin(k, -12, 0, 12, 0, ['#ffffff', '#c4ccd8', '#8c98aa']); k.fillRect(-11.7, 5, 7.4, 6.4); k.fillRect(4.3, 5, 7.4, 6.4); k.strokeStyle = 'rgba(255,255,255,.7)'; k.lineWidth = 1.6; k.beginPath(); k.arc(0, -1, 9.6, 3.5, 4.8); k.stroke(); k.rotate(0.3); }
      var g = k.createRadialGradient(-4, -5, 2, 0, 0, 18); g.addColorStop(0, 'rgba(255,255,255,.1)'); g.addColorStop(0.75, 'rgba(255,255,255,.1)'); g.addColorStop(1, 'rgba(255,255,255,.8)'); k.fillStyle = g; ell(k, 0, 0, 18, 18); k.fillStyle = 'rgba(255,255,255,.9)'; ell(k, -8, -11, 4.4, 2.2, -0.7);
    }), x, y);
  }

  /* ---- ここから絵 ----（作り置きは s._sc に面ごと、小さな絵は SP に覚える） */
  var GY = 580, TAU = 6.283, WH = [255, 255, 255], SP = {};
  // 面ごとの空と色。sky 上→下 / sun [x,y,r] / cl 雲の色 / pit 穴の奥の上→下 / dark 夜の面（光る粒を足し算で描く）
  var SCN = [
    { sky: ['#5b8fe0', '#c6b0ea', '#ffc391'], sun: [318, 402, 30], sc: '#ffd98a', cl: '#ffd9cf', pit: ['#6b4a3a', '#2a1a22'], haze: '#ffcfa4' },
    { sky: ['#6f74d8', '#d79ad8', '#ffb893'], sun: [110, 430, 34], sc: '#ffca8f', cl: '#f7c4d8', pit: ['#5b4640', '#241a26'], haze: '#ffc0b0' },
    { sky: ['#1d2f78', '#9a6bbd'], pit: ['#2a2350', '#0b0a20'], haze: '#8a6ac0', dark: 1 },
    { sky: ['#25408f', '#8f62b8', '#ffa38c'], pit: ['#1c2850', '#0a0d22'], haze: '#c98aa8', dark: 1 },
    { sky: ['#3f9fe6', '#a4dbf2', '#ffe6bb'], sun: [96, 190, 26], cl: '#ffffff', pit: ['#6a3424', '#2a1012'], haze: '#ffdcb0' },
    { sky: ['#f6a052', '#fff0c4'], sun: [310, 210, 44], sc: '#fff0b8', cl: '#fff0d8', pit: ['#5e3420', '#250f0a'], haze: '#ffe6b4' },
    { sky: ['#69b3f0', '#eff9ff'], sun: [330, 170, 24], cl: '#ffffff', pit: ['#3a6aa2', '#0f2548'], haze: '#e4f3ff' },
    { sky: ['#1b3f8e', '#4f9ccc', '#b4ecec'], pit: ['#2f6fa6', '#0c2450'], haze: '#a8d8ee', dark: 1 },
    { sky: ['#171b52', '#7d64b8'], pit: ['#2c2a5e', '#0a0a24'], haze: '#8a78c8', dark: 1 },
    { sky: ['#1a1450', '#c0569e'], pit: ['#1b1650', '#05061c'], haze: '#a05ab4', dark: 1 }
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
  // 灯りのついたビル
  function tower(c, x, y, w, h, col, seed, lit) {
    var r = A.rng(seed), b = A.hex(col); c.fillStyle = lin(c, x, 0, x + w, 0, [A.css(A.mul(b, 1.25)), A.css(b), A.css(A.mul(b, 0.7))]); c.fillRect(x, y - h, w, h); c.fillStyle = A.css(A.mul(b, 1.5)); c.fillRect(x - 1.5, y - h - 3, w + 3, 4);
    for (var yy = y - h + 8; yy < y - 8; yy += 12) for (var xx = x + 5; xx < x + w - 7; xx += 10) { c.fillStyle = r() < lit ? (r() < 0.8 ? '#ffd98a' : '#a8e6ff') : A.css(A.mul(b, 0.6)); c.fillRect(xx, yy, 5.5, 7); }
  }
  function pal(c, x, y, s, tone) { c.strokeStyle = '#8a6038'; c.lineWidth = s * 0.07; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + s * 0.04, y - s * 0.5, x + s * 0.16, y - s * 0.86); c.stroke(); for (var i = 0; i < 8; i++) { var a = -3.3 + i * 0.52, ex = x + s * 0.16 + Math.cos(a) * s * 0.46, ey = y - s * 0.86 + Math.sin(a) * s * 0.3 + s * 0.13; c.fillStyle = A.css(A.mul(tone, i < 4 ? 1.25 : 0.85)); c.beginPath(); c.moveTo(x + s * 0.16, y - s * 0.86); c.quadraticCurveTo((x + ex) / 2, ey - s * 0.3, ex, ey); c.quadraticCurveTo((x + ex) / 2 + s * 0.04, ey - s * 0.14, x + s * 0.16, y - s * 0.82); c.fill(); } }
  function snowPine(c, x, y, s, seed) { A.tree(c, x, y, s, 'pine', seed, [58, 118, 104]); c.fillStyle = 'rgba(255,255,255,.92)'; for (var i = 0; i < 4; i++) { var yy = y - s * (0.12 + i * 0.27), w = s * (0.44 - i * 0.085); poly(c, [x, yy - s * 0.44, x - w * 0.86, yy - s * 0.05, x - w * 0.4, yy - s * 0.13, x - w * 0.12, yy - s * 0.09, x + w * 0.16, yy - s * 0.17]); } }
  function lantern(c, x, y, s) { A.glow(c, x, y, s * 2.6, '#ff7a3c', 0.55); c.fillStyle = lin(c, x - s, 0, x + s, 0, ['#ff8a5a', '#f0402e', '#a81e22']); ell(c, x, y, s * 0.8, s); c.fillStyle = 'rgba(255,235,160,.75)'; ell(c, x - s * 0.1, y, s * 0.35, s * 0.6); c.fillStyle = '#3a2024'; c.fillRect(x - s * 0.4, y - s * 1.08, s * 0.8, s * 0.2); c.fillRect(x - s * 0.4, y + s * 0.9, s * 0.8, s * 0.2); }

  // 遠景（840×260、下が地面の高さ）
  var FAR = [
    function (c, w, h) { hills(c, w, h, 130, 34, 4, '#a99ad0'); hills(c, w, h, 176, 26, 9, '#8fa884'); [120, 520].forEach(function (x, j) { var y = 176 - j * 14; c.fillStyle = lin(c, x - 10, 0, x + 10, 0, ['#fff3e0', '#c9a99a']); poly(c, [x - 7, y - 40, x + 7, y - 40, x + 11, y + 10, x - 11, y + 10]); c.fillStyle = '#b5563f'; poly(c, [x - 9, y - 40, x, y - 54, x + 9, y - 40]); c.strokeStyle = '#fff8ea'; c.lineWidth = 3; for (var i = 0; i < 4; i++) { var a = 0.4 + i * 1.571; c.beginPath(); c.moveTo(x, y - 42); c.lineTo(x + Math.cos(a) * 28, y - 42 + Math.sin(a) * 28); c.stroke(); } }); for (var i = 0; i < 14; i++) wrap(w, i * 61 + 20, 30, function (x) { A.tree(c, x, 206 + (i % 3) * 8, 26 + (i % 4) * 6, 'round', i + 3, [104, 140, 78]); }); },
    function (c, w, h) { [[100, 110], [330, 150], [560, 120], [760, 160]].forEach(function (p, i) { wrap(w, p[0], 170, function (x) { peak(c, x, 190, 170, p[1], '#9a8fc4', 0, i + 5); }); }); c.fillStyle = lin(c, 0, 180, 0, h, ['#ffd6b8', '#8f9fd8']); c.fillRect(0, 182, w, h); c.fillStyle = 'rgba(255,255,240,.55)'; for (var i = 0; i < 46; i++) c.fillRect((i * 97) % w, 188 + (i * 31) % 66, 14 + i % 5 * 6, 1.4); },
    function (c, w, h) { for (var i = 0, x = 0; x < w; i++) { var bw = 38 + (i * 37) % 26; tower(c, x, h, Math.min(bw, w - x), 90 + (i * 71) % 130, i % 2 ? '#4a4690' : '#5a4a9c', i + 3, 0.62); x += bw + 3; } },
    function (c, w, h) { for (var i = 0, x = 0; x < w; i++) { var bw = 30 + (i * 29) % 34; tower(c, x, h, Math.min(bw, w - x), 80 + (i * 83) % 120, i % 3 ? '#3f5590' : '#6a5590', i + 21, 0.55); x += bw + 2; } c.strokeStyle = '#ff9a7a'; c.lineWidth = 3; c.beginPath(); c.moveTo(380, h); c.lineTo(400, 40); c.lineTo(420, h); for (i = 0; i < 6; i++) { c.moveTo(382 + i * 3, 220 - i * 30); c.lineTo(418 - i * 3, 220 - i * 30); } c.moveTo(400, 40); c.lineTo(400, 12); c.stroke(); A.glow(c, 400, 12, 14, '#ff5a4a', 1); },
    function (c, w, h) { [[60, 90, 150], [270, 70, 190], [470, 120, 130], [690, 80, 175]].forEach(function (p, i) { wrap(w, p[0], 140, function (x) { c.save(); poly(c, [x - p[1] - 34, h, x - p[1], h - p[2], x + p[1], h - p[2] - 6, x + p[1] + 40, h]); c.clip(); A.fill(c, 'rock', '#d98a5e', x - 170, 0, 340, h); for (var j = 0; j < 9; j++) { c.fillStyle = j % 2 ? 'rgba(120,40,30,.2)' : 'rgba(255,225,180,.26)'; c.fillRect(x - 170, h - p[2] + j * 24 + (j * 7) % 5, 340, 11); } c.fillStyle = lin(c, x - p[1], 0, x + p[1] + 40, 0, ['rgba(255,240,200,.3)', 'rgba(255,240,200,0)', 'rgba(90,20,50,.34)']); c.fillRect(x - 170, 0, 340, h); c.restore(); }); }); hills(c, w, h, 214, 14, 6, '#e8a878'); },
    function (c, w, h) { hills(c, w, h, 170, 24, 8, '#f0c084'); [[150, 120], [300, 78], [600, 140]].forEach(function (p) { var x = p[0], a = p[1], y = 226; c.fillStyle = '#ffe0a0'; poly(c, [x - a, y, x - a * 0.1, y - a * 1.05, x + a * 0.25, y]); c.fillStyle = '#c98a54'; poly(c, [x + a * 0.25, y, x - a * 0.1, y - a * 1.05, x + a, y]); c.fillStyle = 'rgba(130,70,30,.16)'; for (var j = 1; j < 14; j++) { var k = j / 14; c.fillRect(x - a * 0.1 - a * 0.9 * k, y - a * 1.05 * (1 - k), a * 2 * k, 1.4); } }); hills(c, w, h, 216, 18, 2, '#f2c98c'); },
    function (c, w, h) { [[60, 170, 170], [250, 230, 190], [450, 160, 150], [640, 240, 200], [790, 150, 130]].forEach(function (p, i) { wrap(w, p[0], p[2], function (x) { peak(c, x, h, p[2], p[1], '#7fa6d4', 0.52, i + 2); }); }); },
    function (c, w, h) { [[110, 240, 150], [300, 170, 130], [480, 250, 170], [700, 200, 160]].forEach(function (p, i) { wrap(w, p[0], p[2], function (x) { peak(c, x, h, p[2], p[1], '#4f7fc0', 0.7, i + 12); }); }); },
    function (c, w, h) { hills(c, w, h, 130, 40, 15, '#8f86c4'); hills(c, w, h, 190, 20, 5, '#a79dce'); for (var i = 0; i < 16; i++) wrap(w, i * 53 + 10, 30, function (x) { var y = 200 + (i * 17) % 50, r = 10 + i % 4 * 5; c.fillStyle = 'rgba(70,60,130,.4)'; ell(c, x, y, r, r * 0.3); c.fillStyle = 'rgba(255,255,255,.3)'; ell(c, x + 1, y + r * 0.14, r * 0.86, r * 0.2); }); },
    function (c, w, h) { for (var i = 0; i < 9; i++) wrap(w, i * 94 + 30, 60, function (x) { var H = 90 + (i * 67) % 120, k = 16 + i % 3 * 7; c.fillStyle = lin(c, x - k, 0, x + k, 0, ['#9fb4ea', '#5a5cae', '#3a2f7c']); E.rr(c, x - k, h - H, k * 2, H + 20, k); c.fill(); for (var j = 0; j < H / 18 - 1; j++) { c.fillStyle = j % 3 === i % 3 ? '#ff9ae0' : '#8ff0ff'; c.fillRect(x - k * 0.7, h - H + 18 + j * 17, k * 1.4, 4); } c.fillStyle = '#c8d2ff'; c.fillRect(x - 1, h - H - 22, 2, 22); A.glow(c, x, h - H - 22, 8, i % 2 ? '#ff6ad0' : '#6af0ff', 1); }); }
  ];
  // 中景（960×200）
  var MID = [
    function (c, w, h) { hills(c, w, h, 118, 20, 3, '#8cb85a', 'grass'); for (var i = 0; i < 9; i++) wrap(w, i * 107 + 30, 50, function (x) { A.tree(c, x, 136 + (i * 23) % 40, 48 + (i * 13) % 30, 'round', i + 8, i % 3 ? [112, 156, 62] : [206, 138, 62]); }); for (i = 0; i < 7; i++) { var x = 80 + i * 131, y = 160 + i % 3 * 12; A.shadow(c, x + 2, y + 6, 10, 3); c.fillStyle = '#4a3a3a'; c.fillRect(x - 5, y, 2, 6); c.fillRect(x + 4, y, 2, 6); c.fillStyle = '#e6d6cc'; ell(c, x, y - 2, 9, 6); c.fillStyle = '#fffaf0'; ell(c, x - 1, y - 4, 8, 5); c.fillStyle = '#4a3a3a'; ell(c, x + 9, y - 5, 3.4, 3); } },
    function (c, w, h) { hills(c, w, h, 132, 12, 7, '#c8b45a', 'grass'); [[130, '#c0503a'], [610, '#b8604a']].forEach(function (p) { A.house(c, p[0], 158, 92, p[1], '#c8573f'); A.house(c, p[0] + 190, 150, 54, '#8a5a4a', '#f6e4c8', { lit: 1 }); c.fillStyle = lin(c, p[0] + 58, 0, p[0] + 82, 0, ['#fff', '#b9b4c4']); c.fillRect(p[0] + 58, 78, 24, 78); ell(c, p[0] + 70, 78, 12, 9); }); for (var i = 0; i < 11; i++) { var x = i * 87 + 40, y = 172 + i % 3 * 8; A.shadow(c, x + 2, y + 9, 13, 4); c.fillStyle = lin(c, 0, y - 10, 0, y + 9, ['#f6d47a', '#b8842e']); ell(c, x, y, 11, 10); c.strokeStyle = 'rgba(120,80,20,.5)'; c.lineWidth = 1; c.beginPath(); c.arc(x, y, 6.5, 0, TAU); c.moveTo(x + 3, y); c.arc(x, y, 3, 0, TAU); c.stroke(); } },
    function (c, w, h) { var cols = ['#d8483c', '#2f8f7a', '#e0962e', '#3f6fc0', '#b84a86', '#5a9a3a']; for (var i = 0; i < 8; i++) { var x = i * 120, col = cols[i % 6]; c.fillStyle = lin(c, x, 0, x + 120, 0, ['#5a4478', '#43345f']); c.fillRect(x, 40 + i % 3 * 14, 121, h); for (var j = 0; j < 3; j++) { c.fillStyle = (i + j) % 3 ? '#ffdf94' : '#6a5a90'; c.fillRect(x + 14 + j * 34, 62 + i % 3 * 8, 20, 24); c.fillStyle = 'rgba(70,40,70,.6)'; c.fillRect(x + 23 + j * 34, 62 + i % 3 * 8, 2, 24); } c.fillStyle = '#ffd884'; c.fillRect(x + 8, 134, 102, 70); c.fillStyle = 'rgba(160,80,30,.35)'; for (j = 0; j < 6; j++) c.fillRect(x + 14 + j * 16, 158 + (j * 7) % 9, 10, 40); for (j = 0; j < 9; j++) { c.fillStyle = j % 2 ? '#fff4e2' : col; poly(c, [x + 6 + j * 12, 112, x + 18 + j * 12, 112, x + 20 + j * 12.2 - 2, 136, x + 3 + j * 12.2, 136]); } c.fillStyle = 'rgba(20,10,50,.25)'; c.fillRect(x + 4, 136, 112, 5); } c.strokeStyle = '#2c2244'; c.lineWidth = 1.6; c.beginPath(); for (i = 0; i <= w; i += 6) c.lineTo(i, 12 + 10 * Math.abs(Math.sin(i / 120 * 3.1416))); c.stroke(); for (i = 0; i < 24; i++) lantern(c, i * 40 + 20, 14 + 10 * Math.abs(Math.sin((i * 40 + 20) / 120 * 3.1416)) + 10, 8); },
    function (c, w, h) { var y0 = [96, 130, 78, 118, 104, 140, 88, 124]; for (var i = 0; i < 8; i++) { var x = i * 120, y = y0[i], b = ['#7a5a78', '#54618c', '#80586a'][i % 3]; tower(c, x + 2, h + 30, 114, h + 30 - y, b, i + 40, 0.5); if (i % 3 === 0) { c.fillStyle = '#6a4a3a'; c.fillRect(x + 30, y - 20, 3, 18); c.fillRect(x + 56, y - 20, 3, 18); c.fillStyle = lin(c, x + 26, 0, x + 64, 0, ['#c08a60', '#7a4c34']); c.fillRect(x + 26, y - 46, 38, 28); c.fillStyle = '#5a3a30'; poly(c, [x + 22, y - 46, x + 45, y - 62, x + 68, y - 46]); } else if (i % 3 === 1) { A.glow(c, x + 60, y - 26, 60, '#ff5ab0', 0.4); c.fillStyle = '#2a2350'; E.rr(c, x + 24, y - 44, 70, 32, 5); c.fill(); c.strokeStyle = '#ff7ac8'; c.lineWidth = 2.6; c.stroke(); c.strokeStyle = '#8af0ff'; c.beginPath(); c.arc(x + 46, y - 28, 8, 0, TAU); c.moveTo(x + 62, y - 34); c.lineTo(x + 84, y - 34); c.moveTo(x + 62, y - 24); c.lineTo(x + 78, y - 24); c.stroke(); c.fillStyle = '#3a3358'; c.fillRect(x + 38, y - 12, 3, 12); c.fillRect(x + 76, y - 12, 3, 12); } else { c.strokeStyle = '#c0b8d8'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 50, y); c.lineTo(x + 50, y - 40); for (var j = 0; j < 4; j++) { c.moveTo(x + 38 + j * 2, y - 38 + j * 7); c.lineTo(x + 62 - j * 2, y - 38 + j * 7); } c.stroke(); } } },
    function (c, w, h) { hills(c, w, h, 150, 12, 5, '#d99060', 'sand'); [[120, 1], [430, 0.7], [760, 1.15]].forEach(function (p, i) { var x = p[0], s = p[1]; c.save(); c.beginPath(); c.moveTo(x - 80 * s, 176); c.lineTo(x - 62 * s, 176 - 90 * s); c.quadraticCurveTo(x, 176 - 130 * s, x + 66 * s, 176 - 84 * s); c.lineTo(x + 86 * s, 176); c.lineTo(x + 34 * s, 176); c.quadraticCurveTo(x + 32 * s, 176 - 66 * s, x, 176 - 68 * s); c.quadraticCurveTo(x - 32 * s, 176 - 62 * s, x - 34 * s, 176); c.closePath(); c.clip(); A.fill(c, 'rock', '#cf7650', x - 100, 20, 200, 160); c.fillStyle = 'rgba(255,220,170,.24)'; for (var j = 0; j < 6; j++) c.fillRect(x - 100, 60 + j * 22, 200, 8); c.fillStyle = lin(c, x - 80 * s, 0, x + 80 * s, 0, ['rgba(255,240,200,.3)', 'rgba(255,240,200,0)', 'rgba(90,20,40,.4)']); c.fillRect(x - 100, 20, 200, 160); c.restore(); }); for (var i = 0; i < 14; i++) wrap(w, i * 71 + 12, 14, function (x) { A.rock(c, x, 172 + i * 7 % 22, 7 + i % 4 * 2, i + 2, [198, 118, 82]); }); },
    function (c, w, h) { hills(c, w, h, 128, 22, 11, '#f0c47c', 'sand'); c.fillStyle = lin(c, 0, 158, 0, 182, ['#7fd0d8', '#3f9fb8']); ell(c, 250, 170, 92, 13); c.fillStyle = 'rgba(255,255,255,.6)'; ell(c, 226, 166, 34, 2); [[172, 70], [200, 92], [322, 84], [346, 62]].forEach(function (p) { pal(c, p[0], 172, p[1], [92, 150, 70]); }); for (var i = 0; i < 6; i++) A.bush(c, 170 + i * 36, 178 + i % 2 * 5, 17, i + 2, [110, 158, 74]); for (i = 0; i < 4; i++) { var x = 590 + i * 62, y = 160 - i * 3; A.shadow(c, x, y + 1, 18, 3); c.fillStyle = '#9c6238'; [-9, -5, 6, 10].forEach(function (d) { c.fillRect(x + d, y - 16, 2.4, 17); }); ell(c, x, y - 20, 13, 7); ell(c, x - 1, y - 27, 6, 6); c.lineWidth = 4; c.strokeStyle = '#9c6238'; c.beginPath(); c.moveTo(x + 11, y - 20); c.quadraticCurveTo(x + 18, y - 20, x + 18, y - 33); c.stroke(); ell(c, x + 21, y - 35, 5, 3); c.fillStyle = ['#d8483c', '#3f8fc0', '#f0f0e0', '#8a5ab0'][i]; c.fillRect(x - 7, y - 26, 12, 8); } },
    function (c, w, h) { hills(c, w, h, 126, 16, 6, '#eaf3fb', 'snow'); for (var i = 0; i < 13; i++) wrap(w, i * 74 + 20, 40, function (x) { if (i % 5 !== 2) snowPine(c, x, 140 + (i * 19) % 44, 62 + (i * 17) % 34, i + 1); }); [170, 540, 860].forEach(function (x, i) { A.house(c, x, 172, 74, '#f6fbff', '#a8683e', { lit: 1 }); c.fillStyle = '#fff'; for (var j = 0; j < 7; j++) ell(c, x - 36 + j * 12, 137, 7, 3.5); }); },
    function (c, w, h) { hills(c, w, h, 138, 14, 9, '#bfe2f2', 'snow'); for (var i = 0; i < 9; i++) wrap(w, i * 107 + 50, 44, function (x) { var s = 40 + (i * 31) % 50, y = 166 + i % 3 * 10; if (i % 2) return snowPine(c, x, y, s + 26, i + 4); [[-0.3, 0.7, -0.2], [0.25, 0.6, 0.24], [0, 1, 0.03]].forEach(function (q) { var bx = x + q[0] * s * 0.7, H = s * q[1], tx = bx + q[2] * H, d = s * 0.17; c.fillStyle = '#d8f4ff'; poly(c, [bx - d, y, tx - d * 0.7, y - H * 0.8, tx, y - H, bx, y]); c.fillStyle = '#74b4dc'; poly(c, [bx, y, tx, y - H, tx + d * 0.7, y - H * 0.78, bx + d, y]); }); }); },
    function (c, w, h) { hills(c, w, h, 146, 14, 4, '#b9b0d6', 'rock'); [150, 640].forEach(function (x, i) { c.fillStyle = lin(c, x - 60, 0, x + 60, 0, ['#f4f7ff', '#9aa0d0']); c.beginPath(); c.arc(x, 164, 52, Math.PI, 0); c.fill(); c.strokeStyle = 'rgba(80,80,150,.5)'; c.lineWidth = 1.5; [0.35, 0.7].forEach(function (k) { c.beginPath(); c.ellipse(x, 164, 52 * k, 52, 0, Math.PI, 0); c.stroke(); }); c.fillStyle = '#ffe08a'; c.fillRect(x - 12, 142, 24, 22); c.fillStyle = '#7ce8ff'; [-34, 28].forEach(function (d) { E.rr(c, x + d - 3, 138, 12, 12, 3); c.fill(); }); c.fillStyle = '#dfe4f8'; c.fillRect(x + 62, 146, 60, 18); c.fillStyle = '#3f66b8'; for (var j = 0; j < 3; j++) c.fillRect(x + 64 + j * 19, 122, 17, 22); }); c.save(); c.translate(400, 168); c.fillStyle = '#e8b85a'; poly(c, [-20, -14, -13, -32, 13, -32, 20, -14]); c.fillStyle = lin(c, -14, 0, 14, 0, ['#fff', '#a8a8cc']); E.rr(c, -13, -52, 26, 22, 7); c.fill(); c.fillStyle = '#5ad0ff'; ell(c, 2, -42, 5, 5); c.strokeStyle = '#d8d8ee'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-14, -16); c.lineTo(-26, 2); c.moveTo(14, -16); c.lineTo(26, 2); c.stroke(); c.restore(); for (var i = 0; i < 10; i++) wrap(w, i * 97 + 40, 20, function (x) { var y = 178 + i % 3 * 6; c.fillStyle = 'rgba(60,50,110,.36)'; ell(c, x, y, 17, 4); c.fillStyle = 'rgba(255,255,255,.35)'; ell(c, x + 1, y + 2, 14, 2.4); }); },
    function (c, w, h) { c.fillStyle = lin(c, 0, 130, 0, h, ['#8a90d8', '#4a448c']); c.fillRect(0, 138, w, h); c.fillStyle = '#c4ccff'; c.fillRect(0, 136, w, 4); for (var i = 0; i < 24; i++) { c.fillStyle = i % 3 ? '#6b6ab8' : '#5a56a4'; c.fillRect(i * 40 + 2, 144, 36, 50); c.fillStyle = i % 4 ? '#8ff0ff' : '#ffa0e4'; c.fillRect(i * 40 + 8, 150, 12, 3.5); } for (i = 0; i < 4; i++) { var x = i * 240 + 70; c.strokeStyle = '#d0d6ff'; c.lineWidth = 4; c.beginPath(); c.moveTo(x, 138); c.lineTo(x, 84); c.stroke(); if (i % 2) { c.fillStyle = lin(c, x - 26, 0, x + 26, 0, ['#fff', '#9a9ed8']); c.save(); c.translate(x, 76); c.rotate(-0.5); ell(c, 0, 0, 30, 13); c.fillStyle = '#7a7cc4'; ell(c, 0, -3, 23, 8); c.restore(); A.glow(c, x - 8, 60, 9, '#ff7ad8', 1); } else { c.fillStyle = '#d0d6ff'; c.fillRect(x - 62, 74, 124, 3); for (var j = 0; j < 6; j++) { c.fillStyle = lin(c, 0, 50, 0, 100, ['#6f9cf0', '#2f4fa8']); c.fillRect(x - 60 + j * 20 + (j > 2 ? 4 : 0), 52, 17, 46); c.fillStyle = 'rgba(220,240,255,.5)'; c.fillRect(x - 60 + j * 20 + (j > 2 ? 4 : 0), 66, 17, 1.2); c.fillRect(x - 60 + j * 20 + (j > 2 ? 4 : 0), 82, 17, 1.2); } } } }
  ];
  // 地面の切り口（512×172。上の 12 は草などのはみ出し）
  var SOIL = [['grass', '#7fc24c', 'dirt', '#a8683f'], ['grass', '#d0b04a', 'dirt', '#8f5a44'], ['cobble', '#b8a8cc', 'brick', '#8a5a8a'], ['concrete', '#c0c6dc', 'brick', '#a8605a'], ['sand', '#f0b078', 'rock', '#c4643e'], ['sand', '#f6d08a', 'sand', '#d29a56'], ['snow', '#fbfdff', 'dirt', '#8a93b4'], ['snow', '#f2fbff', 'rock', '#7fb8e0'], ['rock', '#cfc8e6', 'rock', '#8d84b8'], ['metal', '#c8d0f4', 'metal', '#666cb0']];
  function strip(k) {
    var m = SOIL[k], T0 = 12, tk = k === 3 || k === 9 ? 12 : k === 2 ? 16 : 20;
    return A.layer(512, 172, function (c, w) {
      var r = A.rng(k + 60), i, x, y; A.fill(c, m[2], m[3], 0, T0, w, 160);
      if (k === 0 || k === 1 || k === 6) for (i = 0; i < 26; i++) { x = r() * w; y = T0 + 34 + r() * 116; var s = 3 + r() * 7, t = k === 6 ? [170, 180, 206] : [176, 150, 128]; wrap(w, x, s * 1.5, function (x) { c.fillStyle = 'rgba(40,20,20,.3)'; ell(c, x + 1, y + 1.6, s * 1.2, s * 0.8); c.fillStyle = A.css(t); ell(c, x, y, s * 1.2, s * 0.8); c.fillStyle = 'rgba(255,255,255,.35)'; ell(c, x - s * 0.3, y - s * 0.3, s * 0.6, s * 0.3); }); }
      if (k === 4 || k === 5) for (i = 0; i < 7; i++) { c.fillStyle = i % 2 ? 'rgba(255,225,170,.24)' : 'rgba(110,30,30,.2)'; c.beginPath(); y = 48 + i * 19; c.moveTo(0, y); for (x = 0; x <= w; x += 8) c.lineTo(x, y + Math.sin(x / w * TAU * (2 + i % 3) + i) * 4); for (x = w; x >= 0; x -= 8) c.lineTo(x, y + 9 + Math.sin(x / w * TAU * (2 + i % 2) + i) * 4); c.fill(); }
      if (k === 2 || k === 3) for (i = 0; i < 8; i++) { x = i * 64 + 14; c.fillStyle = '#4a3458'; c.fillRect(x - 3, T0 + 47, 42, 62); c.fillStyle = i % 3 === 1 ? '#5a6090' : lin(c, 0, T0 + 50, 0, T0 + 106, ['#ffe9a8', '#ffb95a']); c.fillRect(x, T0 + 50, 36, 56); c.fillStyle = '#4a3458'; c.fillRect(x + 16.5, T0 + 50, 3, 56); c.fillRect(x, T0 + 76, 36, 3); c.fillStyle = '#d8c8e0'; c.fillRect(x - 5, T0 + 107, 46, 5); }
      if (k === 7) for (i = 0; i < 16; i++) { x = r() * w; y = T0 + 40 + r() * 100; wrap(w, x, 40, function (X) { c.fillStyle = 'rgba(235,252,255,.4)'; poly(c, [X, y, X + 26, y - 16, X + 34, y - 4, X + 12, y + 22]); c.fillStyle = 'rgba(30,80,150,.2)'; poly(c, [X + 34, y - 4, X + 12, y + 22, X + 30, y + 14]); }); }
      if (k === 8) for (i = 0; i < 10; i++) { x = r() * w; y = T0 + 44 + r() * 100; var q = 5 + r() * 6; wrap(w, x, 20, function (X) { A.glow(c, X, y, q * 3, '#6af0ff', 0.4); c.fillStyle = '#9ff6ff'; poly(c, [X, y - q * 1.6, X + q * 0.7, y, X, y + q, X - q * 0.7, y]); c.fillStyle = '#3fa8d8'; poly(c, [X, y - q * 1.6, X + q * 0.7, y, X, y + q]); }); }
      if (k === 9) for (i = 0; i < 8; i++) { x = i * 64; c.fillStyle = 'rgba(15,10,60,.5)'; c.fillRect(x, T0 + 10, 2, 150); c.fillRect(0, T0 + 62 + (i % 2) * 54, w, 1.2); c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(x + 2, T0 + 10, 1.2, 150); c.fillStyle = '#2a2660'; E.rr(c, x + 14, T0 + 30, 38, 18, 5); c.fill(); c.fillStyle = i % 2 ? '#7df0ff' : '#ff9ae4'; for (var j = 0; j < 3; j++) c.fillRect(x + 19 + j * 10, T0 + 36, 7, 6); }
      c.fillStyle = lin(c, 0, T0 + 12, 0, 172, ['rgba(20,10,50,0)', 'rgba(20,10,50,.5)']); c.fillRect(0, T0, w, 160);
      // 上の面
      c.save(); c.beginPath(); c.moveTo(0, T0); c.lineTo(w, T0); for (x = w; x >= 0; x -= 8) c.lineTo(x, T0 + tk + (k === 2 || k === 3 || k === 9 ? 0 : Math.sin(x / w * TAU * 9) * 3 + Math.sin(x / w * TAU * 23) * 2.4)); c.closePath(); c.save(); c.translate(0, 4); c.fillStyle = 'rgba(25,12,50,.34)'; c.fill(); c.restore(); c.clip(); A.fill(c, m[0], m[1], 0, T0, w, 34); c.fillStyle = lin(c, 0, T0, 0, T0 + tk, ['rgba(255,255,230,.45)', 'rgba(255,255,255,0)', 'rgba(20,10,60,.28)']); c.fillRect(0, T0, w, 40);
      if (k === 9) for (i = 0; i < 16; i++) { c.fillStyle = '#7df0ff'; c.fillRect(i * 32 + 6, T0 + 6, 20, 3); }
      c.restore(); c.fillStyle = ['#d2f59a', '#ffeaa0', '#ffe9c0', '#ffffff', '#ffe0b0', '#fff4cc', '#ffffff', '#ffffff', '#ffffff', '#f4f8ff'][k]; c.fillRect(0, T0 - 0.5, w, 2.4);
      if (k < 2) { c.lineCap = 'round'; for (i = 0; i < 170; i++) { x = r() * w; var u = 2 + r() * 5; c.strokeStyle = A.css(A.mul(A.hex(m[1]), 0.75 + r() * 0.6)); c.lineWidth = 1.3; c.beginPath(); c.moveTo(x, T0 + 2); c.lineTo(x + (r() - 0.4) * 4, T0 + 1 - u); c.stroke(); } for (i = 0; i < 12; i++) { x = 14 + r() * 484; c.fillStyle = k ? '#fff0c0' : ['#ff9ac0', '#fff6d0', '#ffffff'][i % 3]; for (var j2 = 0; j2 < 5; j2++) ell(c, x + Math.cos(j2 * 1.257) * 2.1, T0 + 9 + Math.sin(j2 * 1.257) * 2.1, 1.5, 1.5); c.fillStyle = '#f2a83a'; ell(c, x, T0 + 9, 1.2, 1.2); } }
    }, 2);
  }
  var FX = 840, FH = 260, MX = 960, MH = 200;
  function scene(k) {
    var d = SCN[k], S = { k: k };
    S.sky = A.layer(460, 640, function (c, w, h) {
      c.fillStyle = lin(c, 0, 90, 0, h - 40, d.sky); c.fillRect(0, 0, w, h); if (d.sun) { var X = d.sun[0] + 20, Y = d.sun[1] + 20, R = d.sun[2]; A.glow(c, X, Y, R * 5, d.sc || '#fff3c0', 0.75); c.fillStyle = lin(c, 0, Y - R, 0, Y + R, ['#fffdf0', d.sc || '#fff3c0']); ell(c, X, Y, R, R); }
      if (k === 2 || k === 3) { star(c, k + 1, 60, 300); A.glow(c, k === 2 ? 340 : 120, 190, 90, '#fff2c8', 0.5); A.ball(c, k === 2 ? 340 : 120, 190, 30, '#fff3cf', 'matte'); c.fillStyle = 'rgba(200,170,130,.35)'; ell(c, (k === 2 ? 340 : 120) - 8, 184, 7, 5); ell(c, (k === 2 ? 340 : 120) + 9, 200, 5, 4); }
      if (k === 7) { star(c, 4, 70, 300); for (var j = 0; j < 3; j++) for (var x = 0; x < w; x += 3) { var y = 190 + j * 46 + Math.sin(x / 70 + j * 2) * 26 + Math.sin(x / 31 + j) * 9, H = 90 + Math.sin(x / 23 + j * 3) * 26, q = A.hex(['#58ffc0', '#6ad8ff', '#c48aff'][j]); c.fillStyle = lin(c, 0, y - H, 0, y, [A.css(q, 0), A.css(q, 0.4)]); c.fillRect(x, y - H, 3, H); } }
      if (k > 7) {
        star(c, k, 130, 520); [[90, 330, 170, '#ff7ac8'], [380, 260, 150, '#5ac8ff'], [230, 470, 190, '#b07aff']].forEach(function (n) { A.glow(c, n[0], n[1], n[2], n[3], k === 9 ? 0.42 : 0.24); });
        if (k === 8) { A.glow(c, 330, 250, 120, '#7ac0ff', 0.5); c.save(); c.beginPath(); c.arc(330, 250, 62, 0, TAU); c.clip(); A.ball(c, 330, 250, 62, '#3f8fe6', 'matte'); var r = A.rng(5); for (j = 0; j < 9; j++) { c.fillStyle = '#6fbf6a'; ell(c, 280 + r() * 100, 200 + r() * 100, 8 + r() * 14, 6 + r() * 10, r() * 3); } c.fillStyle = 'rgba(255,255,255,.75)'; for (j = 0; j < 10; j++) ell(c, 276 + r() * 108, 196 + r() * 108, 14 + r() * 14, 2.5 + r() * 2.5, -0.3); c.fillStyle = lin(c, 290, 200, 390, 310, ['rgba(255,255,255,.2)', 'rgba(10,10,60,0)', 'rgba(10,10,60,.62)']); c.fillRect(260, 180, 140, 140); c.restore(); }
        else { A.ball(c, 120, 230, 48, '#ffb070', 'matte'); c.save(); c.beginPath(); c.arc(120, 230, 48, 0, TAU); c.clip(); for (j = 0; j < 7; j++) { c.fillStyle = j % 2 ? 'rgba(255,240,200,.3)' : 'rgba(150,50,80,.22)'; c.save(); c.translate(120, 230); c.rotate(-0.35); c.fillRect(-60, -44 + j * 13, 120, 7); c.restore(); } c.restore(); c.lineWidth = 7; c.strokeStyle = 'rgba(255,225,190,.75)'; c.beginPath(); c.ellipse(120, 230, 86, 20, -0.35, -0.35, Math.PI + 0.35); c.stroke(); c.lineWidth = 2; c.strokeStyle = 'rgba(180,90,120,.7)'; c.beginPath(); c.ellipse(120, 230, 80, 17, -0.35, -0.35, Math.PI + 0.35); c.stroke(); A.ball(c, 370, 170, 17, '#8fd0ff', 'matte'); }
      }
    }, 1.25);
    S.far = A.layer(FX, FH, function (c, w, h) { FAR[k](c, w, h); haze(c, w, h, d.haze, d.dark ? 0.12 : 0.22, 0.55); }, 1.25);
    S.mid = A.layer(MX, MH, function (c, w, h) { MID[k](c, w, h); haze(c, w, h, d.haze, d.dark ? 0.08 : 0.14, 0.34); }, 1.5);
    S.str = strip(k);
    S.pit = A.layer(512, 160, function (c, w, h) { // 穴の奥：暗く沈んでいく
      var m = SOIL[k]; if (k === 9 || k === 3 || k === 2) { c.fillStyle = lin(c, 0, 0, 0, h, d.pit); c.fillRect(0, 0, w, h); var r = A.rng(k); for (var i = 0; i < 46; i++) A.glow(c, 10 + r() * 492, 30 + r() * 120, k === 9 ? 3 : 5 + r() * 5, ['#ffd98a', '#ff9ad0', '#8fe6ff'][i % 3], 0.6); }
      else { A.fill(c, m[2], m[3], 0, 0, w, h); var a = A.hex(d.pit[0]), b = A.hex(d.pit[1]); c.fillStyle = lin(c, 0, 0, 0, h, [A.css(a, 0.72), A.css(A.mix(a, b, 0.75), 0.94), A.css(b, 1)]); c.fillRect(0, 0, w, h); }
      c.fillStyle = lin(c, 0, 0, 0, 18, ['rgba(0,0,20,.45)', 'rgba(0,0,20,0)']); c.fillRect(0, 0, w, 18);
    }, 1);
    return S;
  }

  /* ---- 物：外わくが当たり判定の大きさになるように描き、暗いふちをつける ---- */
  function mk(key, w, h, fn, line) {
    if (SP[key]) return SP[key]; var P = 6, q = 3, W = w + 12, H = h + 12, a = A.layer(W, H, function (c) { c.translate(P, P); fn(c, w, h); c.globalCompositeOperation = 'source-atop'; c.fillStyle = lin(c, 0, 0, w, h, ['rgba(255,252,225,.24)', 'rgba(255,255,255,0)', 'rgba(20,10,60,.32)']); c.fillRect(-P, -P, W, H); }, q);
    var b = A.layer(W, H, function (c) { A.put(c, a, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = line || '#2a1a30'; c.fillRect(0, 0, W, H); }, q);
    return SP[key] = A.layer(W, H, function (c) { for (var i = 0; i < 8; i++) A.put(c, b, Math.cos(i * 0.785) * 1.1, Math.sin(i * 0.785) * 1.1); A.put(c, a, 0, 0); }, q);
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
  // 低い障害物（44×40）
  var BLK = [
    function (c, w, h) { tex(c, 'wood', '#c8743c', w, h); c.fillStyle = '#e8944e'; c.fillRect(0, 0, w, 7); c.fillRect(0, h - 7, w, 7); c.fillRect(0, 0, 7, h); c.fillRect(w - 7, 0, 7, h); c.strokeStyle = '#8a3f1e'; c.lineWidth = 8.6; c.beginPath(); c.moveTo(7, h - 7); c.lineTo(w - 7, 7); c.stroke(); c.strokeStyle = '#e8944e'; c.lineWidth = 6; c.stroke(); c.fillStyle = '#5a4a52'; [[0, 0], [w - 9, 0], [0, h - 9], [w - 9, h - 9]].forEach(function (p) { c.fillRect(p[0], p[1], 9, 9); }); c.fillStyle = '#e8e0e0'; [[4, 4], [w - 5, 4], [4, h - 5], [w - 5, h - 5]].forEach(function (p) { ell(c, p[0], p[1], 1.6, 1.6); }); },
    function (c, w, h) { boulder(c, w, h, '#a8a0b0'); c.fillStyle = '#86b04a'; [[0.3, 0.1, 9], [0.5, 0.04, 9], [0.7, 0.08, 7], [0.18, 0.24, 5]].forEach(function (p) { ell(c, w * p[0], h * p[1] + 3, p[2], 4); }); },
    function (c, w, h) { c.fillStyle = lin(c, 0, 0, 0, h, ['#e8ecf8', '#8a90ac']); c.fillRect(4, 4, 5, h - 4); c.fillRect(w - 9, 4, 5, h - 4); zebra(c, 0, 5, w, 14, '#ffd23c', '#2a2438'); zebra(c, 0, 24, w, 11, '#ffd23c', '#2a2438'); c.fillStyle = '#ff5a3c'; ell(c, 7, 3.4, 4.6, 3.6); ell(c, w - 7, 3.4, 4.6, 3.6); c.fillStyle = '#ffe0c0'; ell(c, 6, 2.4, 1.7, 1.2); ell(c, w - 8, 2.4, 1.7, 1.2); },
    function (c, w, h) { tex(c, 'metal', '#d4d8e6', w, h, 4); c.fillStyle = 'rgba(40,40,80,.7)'; ell(c, w * 0.42, h * 0.5, 14, 14); c.fillStyle = '#9aa2c0'; for (var i = 0; i < 5; i++) { c.save(); c.translate(w * 0.42, h * 0.5); c.rotate(i * 1.257); ell(c, 6, 1.5, 6, 3.2); c.restore(); } c.fillStyle = '#e8ecf6'; ell(c, w * 0.42, h * 0.5, 3, 3); c.strokeStyle = '#6a7094'; c.lineWidth = 1; for (i = 0; i < 5; i++) { c.beginPath(); c.moveTo(w - 10, 10 + i * 5); c.lineTo(w - 3, 10 + i * 5); c.stroke(); } zebra(c, 0, h - 6, w, 6, '#ff5a3c', '#fff2e0'); },
    function (c, w, h) { cactus(c, w, h, 1); },
    function (c, w, h) { tex(c, 'rock', '#4f9aa8', w, h, 2); c.fillStyle = '#ffce4a'; c.fillRect(0, 0, w, 6); c.fillRect(0, h - 6, w, 6); c.fillStyle = '#d8543c'; c.fillRect(0, 6, w, 2.4); c.fillRect(0, h - 8.4, w, 2.4); c.strokeStyle = '#ffe9a8'; c.lineWidth = 2.6; c.beginPath(); c.ellipse(w / 2, h / 2, 11, 6, 0, 0, TAU); c.moveTo(w / 2 - 4, h / 2 + 6); c.lineTo(w / 2 - 8, h / 2 + 11); c.stroke(); c.fillStyle = '#ffe9a8'; ell(c, w / 2, h / 2, 3.6, 3.6); },
    function (c, w, h) { [[0, 20, 0], [w / 2, 20, 0], [w / 4, 3, 1]].forEach(function (p, i) { var x = p[0], y = p[1], r = w / 4; c.fillStyle = '#8a4f2c'; E.rr(c, x, y, w / 2, h / 2, 9); c.fill(); c.fillStyle = '#e8b878'; ell(c, x + r, y + h / 4, r - 2.4, h / 4 - 2.4); c.strokeStyle = '#a8703c'; c.lineWidth = 1.2; [0.7, 0.4].forEach(function (k) { c.beginPath(); c.ellipse(x + r, y + h / 4, (r - 2.4) * k, (h / 4 - 2.4) * k, 0, 0, TAU); c.stroke(); }); }); c.fillStyle = '#fff'; ell(c, w / 2, 4, 14, 4); ell(c, w * 0.16, 21, 7, 3); ell(c, w * 0.84, 21, 7, 3); },
    function (c, w, h) { c.fillStyle = lin(c, 0, 0, w, h, ['#c8f2ff', '#4fa8e8', '#2468b8']); E.rr(c, 0, 0, w, h, 5); c.fill(); c.fillStyle = 'rgba(255,255,255,.55)'; poly(c, [4, 4, w * 0.42, 4, w * 0.2, h - 5, 4, h - 5]); c.fillStyle = 'rgba(255,255,255,.3)'; poly(c, [w * 0.56, 4, w * 0.7, 4, w * 0.48, h - 5, w * 0.34, h - 5]); c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 1.6; E.rr(c, 2.4, 2.4, w - 4.8, h - 4.8, 4); c.stroke(); c.beginPath(); c.moveTo(w - 6, 8); c.lineTo(w * 0.7, h * 0.45); c.lineTo(w * 0.86, h * 0.7); c.stroke(); },
    function (c, w, h) { boulder(c, w, h, '#6a5f9c'); c.save(); c.translate(w * 0.16, h * 0.16); crystal(c, w * 0.68, h * 0.84, '#7df4ff', '#1fa4d8', 'rgba(255,255,255,.6)'); c.restore(); },
    function (c, w, h) { tex(c, 'metal', '#f0703c', w, h, 4); c.strokeStyle = '#ffd0a0'; c.lineWidth = 2.6; E.rr(c, 3, 3, w - 6, h - 6, 3); c.stroke(); c.fillStyle = '#4a1c4a'; c.fillRect(9, 9, w - 18, h - 18); zebra(c, 9, h / 2 - 5, w - 18, 10, '#ffd23c', '#2a1650'); c.fillStyle = '#7df4ff'; [[6, 6], [w - 6, 6], [6, h - 6], [w - 6, h - 6]].forEach(function (p) { ell(c, p[0], p[1], 2.6, 2.6); }); }
  ];
  // 高い障害物（30×84）
  var PIL = [
    function (c, w, h) { c.fillStyle = lin(c, 0, 0, w, 0, ['#c08a5a', '#8a5a38', '#54341f']); E.rr(c, 1, 4, w - 2, h - 4, 4); c.fill(); c.strokeStyle = 'rgba(50,25,10,.5)'; c.lineWidth = 1.5; for (var i = 0; i < 5; i++) { c.beginPath(); c.moveTo(5 + i * 5, 12); c.quadraticCurveTo(3 + i * 5.4 + (i % 2) * 3, h * 0.5, 5 + i * 5, h); c.stroke(); } c.fillStyle = '#f0c890'; ell(c, w / 2, 6, w / 2 - 0.5, 6); c.strokeStyle = '#a87440'; c.lineWidth = 1.2; [0.7, 0.4].forEach(function (k) { c.beginPath(); c.ellipse(w / 2, 6, w / 2 * k, 6 * k, 0, 0, TAU); c.stroke(); }); c.fillStyle = '#d83c30'; c.fillRect(1, 28, w - 2, 11); c.fillStyle = '#fff4e4'; c.fillRect(1, 39, w - 2, 8); c.fillStyle = '#d83c30'; c.fillRect(1, 47, w - 2, 4); },
    function (c, w, h) { for (var i = 0; i < 4; i++) { c.save(); c.translate(i % 2 ? 1 : 0, i * h / 4); tex(c, 'rock', ['#b8b0be', '#9c94a8', '#aca0a8', '#8f889c'][i], w - 1, h / 4 - 0.6, 4); c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(2, 1.4, w - 5, 2.4); c.restore(); } c.fillStyle = '#86b04a'; ell(c, 10, 2.5, 10, 3.6); ell(c, 22, 2, 7, 3); ell(c, 25, h * 0.5, 5, 3); },
    function (c, w, h) { drum(c, w, 0, h / 2 - 0.5, '#e8503c'); drum(c, w, h / 2, h / 2, '#e8503c'); c.fillStyle = '#ffe04a'; [h * 0.25, h * 0.75].forEach(function (y) { poly(c, [w / 2, y - 10, w / 2 + 10, y + 8, w / 2 - 10, y + 8]); c.fillStyle = '#3a1a20'; c.fillRect(w / 2 - 1.3, y - 4, 2.6, 6.5); c.fillRect(w / 2 - 1.3, y + 4, 2.6, 2.4); c.fillStyle = '#ffe04a'; }); },
    function (c, w, h) { c.save(); c.translate(2, 8); tex(c, 'brick', '#c8503e', w - 4, h - 8, 1); c.restore(); c.fillStyle = '#e8d8d0'; c.fillRect(0, 0, w, 9); c.fillStyle = '#4a3038'; c.fillRect(6, 0, w - 12, 4); zebra(c, 2, 20, w - 4, 9, '#ffd23c', '#2a2438'); },
    function (c, w, h) { cactus(c, w, h, 0); },
    function (c, w, h) { c.fillStyle = '#d8543c'; c.fillRect(0, h - 12, w, 12); c.save(); c.beginPath(); c.moveTo(3, h - 12); c.lineTo(6, 16); c.lineTo(w / 2, 0); c.lineTo(w - 6, 16); c.lineTo(w - 3, h - 12); c.closePath(); c.clip(); A.fill(c, 'rock', '#4f9aa8', 0, 0, w, h); c.fillStyle = '#ffce4a'; c.fillRect(0, 0, w, 17); c.fillStyle = '#d8543c'; c.fillRect(0, 17, w, 3); c.fillStyle = 'rgba(10,30,60,.3)'; c.fillRect(w / 2, 0, w, h); c.fillStyle = '#ffe9a8'; for (var i = 0; i < 4; i++) { ell(c, w / 2, 29 + i * 12, 3.6 - i % 2, 2.4 + i % 2); c.fillRect(w / 2 - 5, 34 + i * 12, 10, 1.8); } c.restore(); c.fillStyle = '#ffce4a'; c.fillRect(0, h - 12, w, 3); },
    function (c, w, h) { c.fillStyle = lin(c, 0, 0, w, 0, ['#d08a58', '#9a5a34', '#5c321e']); E.rr(c, 2, 5, w - 4, h - 5, 3); c.fill(); c.strokeStyle = 'rgba(50,20,10,.5)'; c.lineWidth = 1.4; for (var i = 0; i < 4; i++) { c.beginPath(); c.moveTo(7 + i * 5, 14); c.lineTo(6 + i * 5.4, h); c.stroke(); } c.fillStyle = '#e8402e'; c.fillRect(2, 24, w - 4, 14); c.fillStyle = '#ffd23c'; poly(c, [w / 2, 25, w / 2 + 7, 37, w / 2 - 7, 37]); c.fillStyle = '#fff'; ell(c, w / 2, 6, w / 2, 6); ell(c, 6, 11, 5, 5); ell(c, 21, 10, 6, 4); ell(c, w / 2, h - 1, w / 2, 4); },
    function (c, w, h) { crystal(c, w, h, '#bff2ff', '#2f86d6', 'rgba(255,255,255,.7)'); },
    function (c, w, h) { c.fillStyle = lin(c, 0, 0, w, 0, ['#ffffff', '#c4c8e4', '#7a7cac']); E.rr(c, 2, 0, w - 4, h - 8, 13); c.fill(); c.fillStyle = '#ff5a4a'; c.fillRect(2, 20, w - 4, 8); c.fillRect(2, h - 24, w - 4, 5); zebra(c, 2, 34, w - 4, 10, '#ffd23c', '#2a2450'); c.fillStyle = '#5ad8ff'; ell(c, w / 2, 11, 5, 5); c.fillStyle = '#6a6a98'; poly(c, [0, h, 5, h - 16, w - 5, h - 16, w, h]); },
    function (c, w, h) { c.fillStyle = lin(c, 0, 0, w, 0, ['#ff9ae8', '#fff0ff', '#ff5ad0', '#b01f9a']); c.fillRect(5, 6, w - 10, h - 12); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 2; c.beginPath(); for (var i = 0; i < 9; i++) c.lineTo(w / 2 + (i % 2 ? 6 : -6), 12 + i * (h - 24) / 8); c.stroke(); [0, h / 2 - 5, h - 12].forEach(function (y, i) { c.save(); c.translate(0, y); tex(c, 'metal', '#5a5eb0', w, i === 1 ? 10 : 12, 3); c.fillStyle = '#7df4ff'; c.fillRect(5, 4, w - 10, 2.6); c.restore(); }); }
  ];
  var LINE = ['#4a2414', '#2f2636', '#20162e', '#20162e', '#0e3f28', '#1f3040', '#40200f', '#123a78', '#1b1448', '#160c40'];
  function blk(k) { return mk('dash-b' + k, 44, 40, BLK[k], LINE[k]); }
  function pil(k) { return mk('dash-p' + k, 30, 84, PIL[k], LINE[k]); }
  function spike(k) { return mk('dash-s' + k, 14, 20, function (c, w, h) { var a = [0, 0, ['#fff', '#8a92b4', '#ff5a4a'], ['#fff', '#8a92b4', '#ff5a4a'], ['#ffeccc', '#a87850', '#e8402e'], ['#ffeccc', '#a87850', '#e8402e'], ['#e8fbff', '#3f8fdc', '#ffffff'], ['#e8fbff', '#3f8fdc', '#ffffff'], ['#d8fbff', '#2fa4d8', '#ff5ac0'], ['#ffe0fa', '#c83fb0', '#7df4ff']][k]; c.fillStyle = a[0]; poly(c, [0, h, w / 2, 0, w * 0.58, h]); c.fillStyle = a[1]; poly(c, [w * 0.5, h, w / 2, 0, w, h]); c.fillStyle = a[2]; poly(c, [w * 0.36, 5.6, w / 2, 0, w * 0.64, 5.6]); }, LINE[k]); }
  function beam(k) { return mk('dash-t' + k, 110, 24, function (c, w, h) { var m = [0, 0, 0, ['metal', '#e8a83c'], ['wood', '#b8683a'], ['rock', '#4f9aa8'], ['wood', '#a8623a'], ['metal', '#7fc4f0'], ['metal', '#b4b8dc'], ['metal', '#5a5eb0']][k]; tex(c, m[0], m[1], w, h, 3); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(2, 1.5, w - 4, 3); zebra(c, 0, h - 10, w, 10, k === 9 ? '#ff6ac8' : '#ffd23c', '#2a2032'); c.fillStyle = 'rgba(30,20,40,.7)'; [6, w - 6].forEach(function (x) { ell(c, x, 6, 4, 4); c.fillStyle = '#f0f0f8'; ell(c, x, 5.4, 2, 2); c.fillStyle = 'rgba(30,20,40,.7)'; }); if (k === 6 || k === 7) { c.fillStyle = '#fff'; for (var i = 0; i < 9; i++) ell(c, 7 + i * 12, 2, 8, 3); } }, LINE[k]); }
  function mover(k) { return mk('dash-m' + k, 34, 34, function (c, w, h) { tex(c, 'metal', ['#d08a4a', '#d8a848', '#5a9fd8', '#4a86c8', '#8a80c8', '#6a4ab0'][k - 4], w, h, 5); zebra(c, 0, 0, w, 5, '#ffd23c', '#2a2032'); zebra(c, 0, h - 5, w, 5, '#ffd23c', '#2a2032'); c.fillStyle = 'rgba(20,12,40,.8)'; ell(c, w / 2, h / 2, 12.4, 12.4); }, LINE[k]); }
  function sawSpr() { return A.spr('dash-saw', 30, 30, function (c) { c.beginPath(); for (var i = 0; i < 20; i++) { var a = i / 20 * TAU, r = i % 2 ? 9 : 12.6; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fillStyle = lin(c, -10, -10, 10, 10, ['#ffffff', '#aab4cc', '#eef2fa', '#7c86a4']); c.fill(); c.strokeStyle = 'rgba(40,40,70,.5)'; c.lineWidth = 1; c.beginPath(); c.arc(0, 0, 7, 0, TAU); c.stroke(); A.ball(c, 0, 0, 3.6, '#ff4a3a'); }, 4); }

  /* ---- 主役：三毛ねこ（赤いスカーフ）。中心は (p.x, p.y-18)、足もとは +18 ---- */
  function cat(mode, f) {
    return mk('dash-cat' + mode + f, 72, 60, function (c) {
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
    }, '#4a2c30');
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
      if (d.cl) for (var i = 0; i < 4; i++) { var cs = 30 + i % 3 * 11, X = (((i * 171 + 60 - off * (0.03 + i * 0.012)) % 640) + 640) % 640 - 100; A.stamp(c, A.spr('dash-cl' + d.cl, 120, 80, function (k) { A.cloud(k, -4, 8, 44, 0.92); k.globalCompositeOperation = 'source-atop'; k.fillStyle = A.css(A.hex(d.cl), 0.55); k.fillRect(-60, -40, 120, 80); }), X, 150 + (i * 67) % 190, cs / 44); }
      roll(c, S.far, off * 0.1, GY - FH + 6); roll(c, S.mid, off * 0.32, GY - MH + 4);
      if (themeIdx(E.stage) === 3) { c.fillStyle = '#fff'; s.flakes.forEach(function (f) { f.y += f.v / 60; f.x -= 1; if (f.y > E.H) { f.y = E.HUD_H; f.x = E.rnd(0, E.W + 100); } if (f.x < 0) f.x += E.W; c.beginPath(); c.arc(f.x, f.y, 1.2 + f.v / 60, 0, 6.283); c.fill(); }); }
    },
    // 地面：足場は切り口つきの厚い板。切れ目（穴）の奥は暗く沈む
    drawGround: function (c, E, S) {
      var s = this, off = s.sd, edge = function (r) { return A.spr('dash-edge' + r, 14, 160, function (k) { k.fillStyle = r ? lin(k, -7, 0, 7, 0, ['rgba(20,10,40,0)', 'rgba(20,10,40,.6)']) : lin(k, -7, 0, 7, 0, ['rgba(255,250,225,.75)', 'rgba(255,250,225,.12)', 'rgba(255,250,225,0)']); k.fillRect(-7, -80, 14, 160); }, 1); };
      roll(c, S.pit, off * 0.85, GY);
      s.ground.forEach(function (g) {
        var x = Math.max(-20, g.x), end = Math.min(E.W + 20, g.x + g.w); if (end <= x) return;
        while (x < end) { var u = (((x + off) % 512) + 512) % 512, w = Math.min(512 - u, end - x); c.drawImage(S.str, u * 2, 0, w * 2, 344, x, GY - 12, w, 172); x += w; }
        if (g.x > -20 && s.ground.every(function (o) { return Math.abs(o.x + o.w - g.x) > 1; })) { A.stamp(c, edge(0), g.x + 7, GY + 80); c.fillStyle = '#fff6d8'; c.fillRect(g.x, GY, 2.4, 26); }
        if (g.x + g.w < E.W + 20 && s.ground.every(function (o) { return Math.abs(o.x - g.x - g.w) > 1; })) { A.stamp(c, edge(1), g.x + g.w - 7, GY + 80); c.fillStyle = '#fff6d8'; c.fillRect(g.x + g.w - 2.4, GY, 2.4, 26); }
      });
    },
    drawObs: function (c, E, o, S) {
      var gy = this.gy, k = S.k, cx = o.x + o.w / 2;
      if (o.x > E.W + 20) return;
      if (o.type === 'spikes') { A.soft(c, cx, gy + 2, o.w * 0.56, 6, 0.5); var n = Math.floor(o.w / 14), st = o.w / n; for (var i = 0; i < n; i++) box(c, spike(k), o.x + i * st, gy - o.h, st, o.h); c.fillStyle = '#3a2c40'; c.fillRect(o.x, gy - 3, o.w, 4); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(o.x, gy - 3, o.w, 1); return; }
      if (o.type === 'bar') {
        [o.x + 6, o.x + o.w - 6].forEach(function (x) { c.fillStyle = 'rgba(40,36,60,.85)'; c.fillRect(x - 1.6, E.HUD_H, 3.2, o.top - E.HUD_H + 3); c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(x - 0.9, E.HUD_H, 1, o.top - E.HUD_H + 3); });
        A.soft(c, cx, gy + 3, o.w * 0.5, 5, 0.22); box(c, beam(k), o.x, o.top, o.w, o.bot - o.top); return;
      }
      if (o.type === 'mover') {
        var t = o.base - o.amp - 17, y = this.moverY(o, E);
        A.stamp(c, A.spr('dash-rail', 12, 178, function (q) { q.fillStyle = 'rgba(40,36,60,.7)'; q.fillRect(-2.6, -87, 5.2, 174); q.fillStyle = 'rgba(255,255,255,.5)'; q.fillRect(-1.6, -87, 1.3, 174); q.fillStyle = 'rgba(255,220,120,.9)'; for (var j = 0; j < 12; j++) q.fillRect(-0.4, -82 + j * 14.4, 2.2, 5); }), cx, t + 87); A.soft(c, cx, gy + 2, 18, 5, 0.18 + 0.3 * (y - o.base + o.amp) / (2 * o.amp));
        box(c, mover(k), o.x, y - 17, o.w, 34); A.stamp(c, sawSpr(), cx, y, 1, E.t * 11); return;
      }
      A.soft(c, cx + 3, gy + 2, o.w * 0.72, 7, 0.55); box(c, o.type === 'pillar' ? pil(k) : blk(k), o.x, gy - o.h, o.w, o.h);
    },
    drawGoal: function (c, E, fx) {
      var gy = this.gy; A.soft(c, fx + 6, gy + 2, 24, 6, 0.4);
      A.stamp(c, A.spr('dash-pole', 40, 150, function (k) { k.fillStyle = lin(k, -4, 0, 4, 0, ['#ffffff', '#d8dce8', '#7e869c']); k.fillRect(-3, -66, 6, 136); A.ball(k, 0, -68, 6, '#ffc93c', 'metal'); A.block(k, -14, 58, 28, 12, 3, '#e8503c'); }), fx, gy - 70);
      for (var x = 0; x < 9; x++) { var wv = Math.sin(E.t * 7 - x * 0.7) * (0.5 + x * 0.32), sh = Math.cos(E.t * 7 - x * 0.7); for (var y = 0; y < 5; y++) { c.fillStyle = (x + y) % 2 ? '#2a2636' : '#ffffff'; c.fillRect(fx + 3 + x * 7, gy - 132 + y * 8 + wv, 7.3, 8.3); } c.fillStyle = sh > 0 ? 'rgba(255,255,255,' + sh * 0.25 + ')' : 'rgba(30,20,80,' + -sh * 0.28 + ')'; c.fillRect(fx + 3 + x * 7, gy - 132 + wv, 7.3, 40); }
      E.outlined(c, 'GOAL', fx + 30, gy - 150, 18, '#ffd166');
    },
    drawHero: function (c, E) {
      var s = this, p = s.p, y = p.y - 18, sup = s.superT > 0, m = p.jumps === 0 ? 'run' : p.jumps > 1 ? 'ball' : p.vy < 120 ? 'up' : 'down', f = m === 'run' ? Math.floor(s.sd / 13) % 8 : 0;
      if (E.state !== 'play' && E.state !== 'dying' && m === 'run') f = Math.floor(E.t * 14) % 8;
      if (s.onGround(p.x) && p.y <= s.gy + 1) { var h = (s.gy - p.y) / 220; A.soft(c, p.x, s.gy + 3, 21 - h * 8, 6 - h * 2, 0.55 - h * 0.35); }
      if (sup) { var hc = ['#ff5a5a', '#ffb03a', '#ffee5a', '#5aff8a', '#5ac8ff', '#d07aff'], q = Math.floor(E.t * 12); A.glow(c, p.x, y, 50, hc[q % 6], 0.75); A.stamp(c, A.spr('dash-ray', 96, 96, function (k) { for (var j = 0; j < 12; j++) { k.rotate(TAU / 12); k.fillStyle = lin(k, 0, -14, 0, -46, ['rgba(255,226,90,.95)', 'rgba(255,190,40,0)']); poly(k, [-7, -14, 7, -14, 1, -46, -1, -46]); } var g = k.createRadialGradient(0, 0, 4, 0, 0, 30); g.addColorStop(0, 'rgba(255,250,200,1)'); g.addColorStop(0.7, 'rgba(255,214,70,.85)'); g.addColorStop(1, 'rgba(255,180,30,0)'); k.fillStyle = g; ell(k, 0, 0, 30, 30); }), p.x, y, 1.05 + 0.08 * Math.sin(E.t * 14), E.t * 3); A.stamp(c, cat(m, f), p.x - 26, y - 2, 1, m === 'ball' ? p.rot : 0, 0.28); for (var i = 0; i < 5; i++) { var a = E.t * 5 + i * 1.257; E.drawStar(c, p.x + Math.cos(a) * 30, y + Math.sin(a) * 28, 6.5, hc[(q + i) % 6]); } }
      A.stamp(c, cat(m, f), p.x - 1, y - 2, 1, m === 'ball' ? p.rot : 0);
      if (p.shield) A.stamp(c, A.spr('dash-bub', 64, 64, function (k) { var g = k.createRadialGradient(-8, -9, 4, 0, 0, 29); g.addColorStop(0, 'rgba(255,255,255,.12)'); g.addColorStop(0.72, 'rgba(120,200,255,.12)'); g.addColorStop(0.93, 'rgba(90,180,255,.55)'); g.addColorStop(1, 'rgba(225,246,255,.95)'); k.fillStyle = g; ell(k, 0, 0, 29, 29); k.fillStyle = 'rgba(255,255,255,.85)'; ell(k, -13, -17, 7, 3.4, -0.7); k.strokeStyle = 'rgba(255,255,255,.6)'; k.lineWidth = 2; k.beginPath(); k.arc(0, 0, 24, 0.4, 1.3); k.stroke(); }), p.x, y, 1 + 0.03 * Math.sin(E.t * 6));
      if (s.magnet > 0) for (i = 0; i < 2; i++) { var r = 34 + (E.t * 60 + i * 24) % 48; c.strokeStyle = 'rgba(255,80,90,' + (0.75 - (r - 34) / 64) + ')'; c.lineWidth = 2.6; c.beginPath(); c.arc(p.x, y, r, 0, TAU); c.stroke(); }
    },
    draw: function (c, E) {
      var s = this, S = stage(s);
      if (!s.p) { A.put(c, S.sky, -20, -20); roll(c, S.far, 0, GY - FH + 6); roll(c, S.mid, 0, GY - MH + 4); roll(c, S.str, 0, GY - 12); return; }
      s.drawBg(c, E, S); s.drawGround(c, E, S);
      var fx = s.flagX(); if (fx < E.W + 60) s.drawGoal(c, E, fx);
      s.obs.forEach(function (o) { s.drawObs(c, E, o, S); });
      s.stars.forEach(function (st) { if (st.x > E.W + 30) return; var y = st.y + Math.sin(E.t * 6 + st.x * 0.05) * 4; A.glow(c, st.x, y, 23, '#ffe27a', 0.6); E.drawStar(c, st.x, y, 13); });
      s.items.forEach(function (it) { if (it.x < E.W + 40) drawItemIcon(c, it.type, it.x, it.y, E.t); });
      var p = s.p;
      if (s.deadT > 0 && p.y < E.H) { var q = 1.1 - s.deadT; A.stamp(c, cat('hurt', 0), p.x - q * 95, p.y - 20 - q * 330 + q * q * 620, 1, -q * 9, Math.min(1, s.deadT * 3)); } // はね飛ばされる
      if (s.deadT <= 0 && !(E.death && E.death.blown) && !(p.inv > 0 && Math.sin(E.t * 40) > 0)) s.drawHero(c, E);
      if (E.state === 'title') return;
      E.drawStar(c, 26, E.HUD_H + 20, 10); E.outlined(c, '× ' + s.got, 42, E.HUD_H + 21, 16, '#fff', 'left');
      var bx = E.W - 20;
      if (s.superT > 0) { E.outlined(c, T({ ja: '無敵 ', en: 'STAR ' }) + s.superT.toFixed(1), bx, E.HUD_H + 21, 15, '#ffe066', 'right'); bx -= 90; }
      if (s.magnet > 0) { E.outlined(c, T({ ja: '磁石 ', en: 'MAG ' }) + s.magnet.toFixed(1), bx, E.HUD_H + 21, 15, '#ff8787', 'right'); }
      if (s.shieldGift > 0) E.outlined(c, T({ ja: '特典：シールド付きスタート！', en: 'Reward: starting with a shield!' }), E.W / 2, E.HUD_H + 50, 18, '#a5d8ff');
    }
  });
})();
