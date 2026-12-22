/* 連鎖バースト：1ステージ3回のタップで爆発を起こし、ただよう玉を連鎖させて割る。全10ステージ。
   玉の形ごとに爆発の形が違う（丸＝円、十字＝縦横ビーム、星＝星形に広がる、三角＝3方向のビーム、輪＝大きな輪が外へ広がる） */
(function () {
  var KINDS = {
    circle:  { h: 335, name: { ja: '丸：まるく広がる', en: 'Circle: round blast' } },
    cross:   { h: 190, name: { ja: '十字：縦と横にビーム！', en: 'Cross: beams up, down & sideways!' } },
    star:    { h: 48,  name: { ja: '星：星の形に広がる！', en: 'Star: a star-shaped blast!' } },
    tri:     { h: 105, name: { ja: '三角：3方向にビーム', en: 'Triangle: 3-way beams' } },
    ring:    { h: 280, name: { ja: '輪：大きな輪が外へ広がる', en: 'Ring: a wide ring spreads out' } }
  };
  // ステージごとの出現割合（新しい形は少しずつ登場）
  function mix(k) {
    if (k <= 2) return { circle: 7, cross: 3 };
    if (k <= 4) return { circle: 5, cross: 3, star: 2 };
    if (k <= 6) return { circle: 4, cross: 2, star: 2, tri: 2, ring: 1 };
    return { circle: 3, cross: 2, star: 2, tri: 2, ring: 2 };
  }
  function firstStage(kind) { for (var k = 1; k <= 10; k++) if (mix(k)[kind]) return k; }
  function pickKind(k) { var m = mix(k), tot = 0, x; for (x in m) tot += m[x]; var r = Math.random() * tot; for (x in m) { r -= m[x]; if (r < 0) return x; } return 'circle'; }

  function shapePath(c, kind, x, y, r, rot) {
    c.beginPath();
    if (kind === 'circle') { c.arc(x, y, r, 0, 6.283); return; }
    if (kind === 'star') { for (var i = 0; i < 10; i++) { var a = rot + i * Math.PI / 5 - Math.PI / 2, rr = i % 2 ? r * 0.5 : r * 1.25; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath(); return; }
    if (kind === 'tri') { for (i = 0; i < 3; i++) { a = rot + i * 2.094 - Math.PI / 2; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r * 1.3, y + Math.sin(a) * r * 1.3); } c.closePath(); return; }
    if (kind === 'ring') { c.arc(x, y, r * 1.1, 0, 6.283); c.moveTo(x + r * 0.55, y); c.arc(x, y, r * 0.55, Math.PI * 2, 0, true); return; } // 真ん中に穴のある輪
    if (kind === 'cross') { var w = r * 0.42, l = r * 1.15; c.moveTo(x - w, y - l); c.lineTo(x + w, y - l); c.lineTo(x + w, y - w); c.lineTo(x + l, y - w); c.lineTo(x + l, y + w); c.lineTo(x + w, y + w); c.lineTo(x + w, y + l); c.lineTo(x - w, y + l); c.lineTo(x - w, y + w); c.lineTo(x - l, y + w); c.lineTo(x - l, y - w); c.lineTo(x - w, y - w); c.closePath(); }
  }
  var TRI_LEN = 150, STAR_R = 92, RING_R0 = 60, RING_R = 120, RING_W = 16; // 三角のビームの長さ・星の大きさ（とがった先まで）・輪の出はじめと広がりきった半径・輪の太さ
  // 星形の爆発の中にあるか（玉の半径ぶん、少し甘めに判定）
  function inStar(dx, dy, R, rot, pad) {
    var d = Math.hypot(dx, dy); if (d < R * 0.4 + pad) return true; if (d > R + pad) return false;
    var a = Math.atan2(dy, dx) - (rot - Math.PI / 2), seg = Math.PI / 5; a = ((a % (2 * seg)) + 2 * seg) % (2 * seg); // とがった先からの角度
    var f = a <= seg ? a / seg : (2 * seg - a) / seg; // 0：とがった先 → 1：へこみ
    return d < R + (R * 0.4 - R) * f + pad;
  }
  // 爆発の向き（ビーム系）
  function rays(kind, rot) {
    if (kind === 'cross') return [0, Math.PI / 2, Math.PI, Math.PI * 1.5];
    var n = kind === 'tri' ? 3 : 0, out = [];
    for (var i = 0; i < n; i++) out.push(rot - Math.PI / 2 + i * 6.283 / n);
    return out;
  }

  /* ---- 絵の部品（この中では Math.random を使わない） ---- */
  function hsl(h, s, l) { s /= 100; l /= 100; var a = s * Math.min(l, 1 - l), f = function (n) { var k = (n + h / 30) % 12; return 255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))); }; return [f(0), f(8), f(4)]; }
  var WHITE = [255, 255, 255], PI2 = 6.283;
  function lin(c, x0, y0, x1, y1, st) { var g = c.createLinearGradient(x0, y0, x1, y1); st.forEach(function (s) { g.addColorStop(s[0], s[1]); }); return g; }
  function rad(c, x, y, r, st) { var g = c.createRadialGradient(x, y, 0, x, y, r); st.forEach(function (s) { g.addColorStop(s[0], s[1]); }); return g; }
  function poly(c, p) { c.beginPath(); p.forEach(function (q, i) { c[i ? 'lineTo' : 'moveTo'](q[0], q[1]); }); c.closePath(); }
  function theme(k) { return (k - 1) >> 1; } // 0 公園のシャボン玉 1 夕ぐれの川まつり（ちょうちん） 2 海のくらげ 3 空の風船 4 夜の港の花火玉
  function dusk(k) { return theme(k) === 1 || theme(k) === 4; }
  function tone(h, th) { return hsl(h, 92, (h > 40 && h < 60 ? 50 : h > 90 && h < 120 ? 42 : h < 200 && h > 150 ? 46 : 56) + (th === 1 || th === 4 ? 6 : 0)); }
  // 玉の本体。形・大きさは shapePath のまま（半径10）
  function orb(th, kind, h) {
    return A.spr('chain_o' + th + kind + h, 32, 32, function (c) {
      var b = tone(h, th), i, night = th === 1 || th === 4, k; function path(s) { shapePath(c, kind, 0, 0, 10 * s, 0); }
      c.lineJoin = 'round'; path(1); c.strokeStyle = night ? 'rgba(255,250,225,.55)' : 'rgba(255,255,255,.9)'; c.lineWidth = 3.4; c.stroke();
      path(1); c.fillStyle = kind === 'ring' ? rad(c, 0, 0, 11, [[0.5, A.css(A.mul(b, 0.62))], [0.74, A.css(A.mix(b, WHITE, night ? 0.72 : 0.42))], [1, A.css(A.mul(b, 0.7))]]) : rad(c, 0, 0, kind === 'star' || kind === 'tri' ? 12 : 10.5, [[0, A.css(A.mix(b, WHITE, night ? 0.85 : 0.5))], [0.45, A.css(A.mix(b, WHITE, night ? 0.3 : 0.06))], [1, A.css(A.mul(b, 0.7))]]); c.fill();
      c.save(); path(1); c.clip();
      if (th === 0) { c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 2; for (i = 0; i < 5; i++) { k = i * PI2 / 5; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(Math.cos(k) * 7, Math.sin(k) * 7, Math.cos(k + 0.7) * 14, Math.sin(k + 0.7) * 14); c.stroke(); } }
      else if (th === 1) { c.strokeStyle = A.css(A.mul(b, 0.55), 0.75); c.lineWidth = 0.8; for (i = -2; i < 3; i++) { c.beginPath(); c.moveTo(-13, i * 4.4); c.quadraticCurveTo(0, i * 5.6, 13, i * 4.4); c.stroke(); } }
      else if (th === 2) { c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1; for (i = 0; i < 8; i++) { k = i * PI2 / 8; c.beginPath(); c.moveTo(Math.cos(k) * 3, Math.sin(k) * 3); c.lineTo(Math.cos(k) * 13, Math.sin(k) * 13); c.stroke(); } c.fillStyle = 'rgba(255,255,255,.7)'; for (i = 0; i < 4; i++) { c.beginPath(); c.arc(Math.cos(i * 1.571) * 2.6, Math.sin(i * 1.571) * 2.6, 1.3, 0, PI2); c.fill(); } }
      else if (th === 3) { c.fillStyle = 'rgba(255,255,255,.42)'; poly(c, [[-13, 4], [6, -13], [11, -13], [-13, 9]]); c.fill(); c.fillStyle = 'rgba(0,0,30,.13)'; poly(c, [[13, -2], [-4, 14], [14, 14]]); c.fill(); }
      else { c.fillStyle = 'rgba(255,255,255,.95)'; for (i = 0; i < 4; i++) { c.save(); c.rotate(i * 0.785); c.fillRect(-9, -0.45, 18, 0.9); c.restore(); } }
      c.restore();
      if (th === 3) { c.save(); c.setLineDash([1.4, 1.6]); path(0.86); c.strokeStyle = A.css(A.mul(b, 0.5), 0.6); c.lineWidth = 0.9; if (kind !== 'ring') c.stroke(); c.restore(); }
      path(1); c.strokeStyle = A.css(A.mul(b, night ? 0.42 : 0.45)); c.lineWidth = 1.3; c.stroke();
    }, 3);
  }
  // 左上のつや（本体が回っても光の向きは同じ）
  var SHINE = { circle: [-3.6, -4.4], cross: [-1.2, -7.6], star: [-1.8, -3], tri: [-1.4, -2.4], ring: [-5.6, -6] };
  function shine() { return A.spr('chain_shine', 10, 8, function (c) { c.rotate(-0.7); c.fillStyle = 'rgba(255,255,255,.92)'; c.beginPath(); c.ellipse(0, 0, 2.6, 1.4, 0, 0, PI2); c.fill(); }, 4); }
  // 玉のまわり（半径21。今までのうすい光の輪と同じ大きさ）
  function aura(th, h) {
    return A.spr('chain_a' + th + '_' + h, 44, 44, function (c) {
      var b = tone(h, th), R = 21;
      if (th === 0) { c.fillStyle = rad(c, 0, 0, R, [[0, A.css(b, 0.1)], [0.7, A.css(A.mix(b, WHITE, 0.3), 0.16)], [0.93, A.css(A.mix(b, WHITE, 0.35), 0.5)], [1, A.css(b, 0.62)]]); c.beginPath(); c.arc(0, 0, R, 0, PI2); c.fill(); [['#9be7ff', 0.5, 1.6], ['#ffd0f2', 2.4, 3.5], ['#fff3a8', 4.4, 5.3]].forEach(function (s) { c.strokeStyle = s[0]; c.globalAlpha = 0.85; c.lineWidth = 1.6; c.beginPath(); c.arc(0, 0, R - 2, s[1], s[2]); c.stroke(); }); c.globalAlpha = 1; c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 2.4; c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, R - 4.4, 3.5, 4.4); c.stroke(); c.lineWidth = 1.4; c.beginPath(); c.arc(0, 0, R - 4.4, 0.5, 0.95); c.stroke(); }
      else { var n = th === 1 || th === 4; c.fillStyle = rad(c, 0, 0, R, [[0, A.css(A.mix(b, WHITE, n ? 0.2 : 0.35), n ? 0.75 : 0.62)], [0.55, A.css(A.mix(b, WHITE, n ? 0 : 0.25), n ? 0.48 : 0.42)], [0.94, A.css(b, n ? 0.26 : 0.24)], [1, A.css(b, 0)]]); c.beginPath(); c.arc(0, 0, R, 0, PI2); c.fill(); }
    }, 2);
  }
  // 下にゆれる物：1 ちょうちんの房 2 くらげの足 3 風船のひも（f はゆれのコマ）
  function tail(th, h, f) {
    return A.spr('chain_t' + th + h + '_' + f, 30, 60, function (c) {
      var b = tone(h, th), i, s = Math.sin(f * 1.571); c.lineCap = 'round';
      if (th === 1) { c.strokeStyle = '#7a4a24'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(0, 8); c.lineTo(0, 13); c.stroke(); for (i = -2; i < 3; i++) { c.strokeStyle = i % 2 ? '#ffe08a' : A.css(b); c.lineWidth = 1.1; c.beginPath(); c.moveTo(i * 0.5, 13); c.lineTo(i * 1.1 + s, 20); c.stroke(); } }
      else if (th === 2) for (i = -2; i < 3; i++) { c.strokeStyle = A.css(A.mix(b, WHITE, i % 2 ? 0.55 : 0.2), 0.75); c.lineWidth = i % 2 ? 1.9 : 1.2; c.beginPath(); c.moveTo(i * 3, 4); c.bezierCurveTo(i * 3 + 4 * s, 12, i * 3.4 - 5 * s, 18, i * 3.2 + 3 * s, 22 + (i % 2 ? 0 : 5)); c.stroke(); }
      else { c.strokeStyle = 'rgba(60,80,110,.6)'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(0, 8); c.bezierCurveTo(4 * s + 2, 15, -4 * s - 2, 20, 2 * s, 27); c.stroke(); c.fillStyle = A.css(A.mul(b, 0.7)); poly(c, [[0, 7], [3, 12], [-3, 12]]); c.fill(); }
    }, 2);
  }

  /* 爆発の絵。はしは当たる所ちょうど。th の夜は花火の火花、昼は水玉・紙ふぶき */
  function spray(c, r, R, b, th, inside) { // 中の模様（inside(a) は角度 a のはしまでの長さ）
    var i, a, d, n = dusk(th * 2 + 1);
    for (i = 0; i < 34; i++) { a = i / 34 * PI2 + r() * 0.12; d = (inside ? inside(a) : R) * (0.72 + r() * 0.22);
      if (n) { c.strokeStyle = lin(c, 0, 0, Math.cos(a) * d, Math.sin(a) * d, [[0.2, 'rgba(255,255,255,0)'], [1, i % 3 ? 'rgba(255,255,240,.95)' : A.css(A.mix(b, WHITE, 0.5), 0.95)]]); c.lineWidth = 1.7; c.beginPath(); c.moveTo(Math.cos(a) * d * 0.25, Math.sin(a) * d * 0.25); c.lineTo(Math.cos(a) * d, Math.sin(a) * d); c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.arc(Math.cos(a) * d, Math.sin(a) * d, 1.5 + r(), 0, PI2); c.fill(); }
      else { d *= 0.45 + r() * 0.55; if (th === 3) { c.save(); c.translate(Math.cos(a) * d, Math.sin(a) * d); c.rotate(r() * 6); c.fillStyle = ['#fff', A.css(A.mix(b, WHITE, 0.6)), A.css(A.mul(b, 0.8)), '#ffe58a'][i % 4]; c.fillRect(-2.8, -1.6, 5.6, 3.2); c.restore(); } else { d = Math.min(d, R - 7); a = [Math.cos(a) * d, Math.sin(a) * d, 1.6 + r() * 3.2]; c.fillStyle = A.css(A.mix(b, WHITE, 0.65), 0.6); c.beginPath(); c.arc(a[0], a[1], a[2], 0, PI2); c.fill(); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 0.8; c.stroke(); } } }
  }
  function boomSpr(h, th) { // 丸い爆発：R=64
    return A.spr('chain_b' + th + '_' + h, 132, 132, function (c) {
      var b = tone(h, th), R = 64; c.fillStyle = rad(c, 0, 0, R, [[0, 'rgba(255,255,255,.98)'], [0.22, A.css(A.mix(b, WHITE, 0.72), 0.94)], [0.6, A.css(A.mix(b, WHITE, 0.22), 0.78)], [1, A.css(b, 0.66)]]); c.beginPath(); c.arc(0, 0, R, 0, PI2); c.fill(); spray(c, A.rng(h + 3), R, b, th);
      c.strokeStyle = A.css(A.mul(b, 0.72)); c.lineWidth = 2.4; c.beginPath(); c.arc(0, 0, R - 1.2, 0, PI2); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 2.6; c.beginPath(); c.arc(0, 0, R - 3.7, 0, PI2); c.stroke();
    });
  }
  function starSpr(h, th) { // 星の爆発：とがった先まで 92
    return A.spr('chain_s' + th + '_' + h, 200, 200, function (c) {
      var b = tone(h, th), R = STAR_R / 1.25, i; c.lineJoin = 'round'; shapePath(c, 'star', 0, 0, R, 0); c.fillStyle = rad(c, 0, 0, STAR_R, [[0, 'rgba(255,255,255,.98)'], [0.3, A.css(A.mix(b, WHITE, 0.6), 0.93)], [1, A.css(b, 0.8)]]); c.fill();
      for (i = 0; i < 10; i++) { var a = i * Math.PI / 5 - 1.5708, a2 = a + Math.PI / 5, r1 = i % 2 ? R * 0.5 : STAR_R, r2 = i % 2 ? STAR_R : R * 0.5; c.fillStyle = i % 2 ? 'rgba(255,255,255,.3)' : A.css(A.mul(b, 0.8), 0.28); poly(c, [[0, 0], [Math.cos(a) * r1, Math.sin(a) * r1], [Math.cos(a2) * r2, Math.sin(a2) * r2]]); c.fill(); }
      c.save(); shapePath(c, 'star', 0, 0, R * 0.94, 0); c.clip(); spray(c, A.rng(h + 8), 50, b, th); c.restore();
      shapePath(c, 'star', 0, 0, R, 0); c.strokeStyle = A.css(A.mul(b, 0.7)); c.lineWidth = 3; c.stroke(); shapePath(c, 'star', 0, 0, R * 0.93, 0); c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 2.4; c.stroke();
    });
  }
  function beamSpr(h, th) { // 長さ120×太さ22 のビーム。横にのばして使う
    return A.spr('chain_l' + th + '_' + h, 120, 26, function (c) {
      var b = tone(h, th), r = A.rng(h), i; c.fillStyle = lin(c, 0, -11, 0, 11, [[0, A.css(A.mul(b, 0.72), 0.95)], [0.09, A.css(A.mul(b, 0.8), 0.95)], [0.14, A.css(A.mix(b, WHITE, 0.15), 0.9)], [0.34, A.css(A.mix(b, WHITE, 0.45), 0.95)], [0.44, '#fff'], [0.56, '#fff'], [0.66, A.css(A.mix(b, WHITE, 0.45), 0.95)], [0.86, A.css(A.mix(b, WHITE, 0.15), 0.9)], [0.91, A.css(A.mul(b, 0.8), 0.95)], [1, A.css(A.mul(b, 0.72), 0.95)]]); c.fillRect(-60, -11, 120, 22);
      for (i = 0; i < 26; i++) { c.fillStyle = i % 2 ? 'rgba(255,255,255,.75)' : A.css(A.mix(b, WHITE, 0.7), 0.8); c.fillRect(-60 + r() * 104, -8 + r() * 16, 6 + r() * 14, 1); }
    });
  }
  function tipSpr(h, th) { return A.spr('chain_e' + th + '_' + h, 26, 26, function (c) { var b = tone(h, th); c.fillStyle = A.css(A.mul(b, 0.75), 0.95); c.beginPath(); c.arc(0, 0, 11, 0, PI2); c.fill(); c.fillStyle = rad(c, 0, 0, 9.4, [[0, '#fff'], [0.4, '#fff'], [1, A.css(A.mix(b, WHITE, 0.25))]]); c.beginPath(); c.arc(0, 0, 9.4, 0, PI2); c.fill(); }, 3); }

  /* ---- 背景：1面ごとに景色が変わる（460×760。画面より20ずつ広い） ---- */
  var BW = 460, BH = 760;
  function band(c, y, h, col, y2) { c.fillStyle = typeof col === 'string' ? col : lin(c, 0, y, 0, y2 || y + h, col); c.fillRect(0, y, BW, h); }
  function glints(c, r, y0, y1, x, spread, col, n) { for (var i = 0; i < n; i++) { var k = i / n, w = 5 + r() * 16; c.fillStyle = col; c.fillRect(x + (r() - 0.5) * spread * (0.4 + k) - w / 2, y0 + (y1 - y0) * k, w, 1.5); } }
  function fish(c, x, y, s, col, d) { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, s, s * 0.46, 0, 0, PI2); c.fill(); poly(c, [[x - d * s * 0.8, y], [x - d * s * 1.6, y - s * 0.5], [x - d * s * 1.6, y + s * 0.5]]); c.fill(); c.fillStyle = 'rgba(255,255,255,.45)'; c.beginPath(); c.ellipse(x, y - s * 0.14, s * 0.6, s * 0.12, 0, 0, PI2); c.fill(); c.fillStyle = '#24405a'; c.beginPath(); c.arc(x + d * s * 0.55, y - s * 0.08, s * 0.1, 0, PI2); c.fill(); }
  function coral(c, x, y, s, col, r) { var b = A.hex(col); c.lineCap = 'round'; (function br(x, y, a, l, w) { if (l < s * 0.12) return; var x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l; c.strokeStyle = A.css(A.mul(b, 0.82 + r() * 0.3)); c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.lineTo(x2, y2); c.stroke(); br(x2, y2, a - 0.3 - r() * 0.35, l * 0.7, w * 0.76); br(x2, y2, a + 0.3 + r() * 0.35, l * 0.72, w * 0.76); })(x, y, -1.571, s * 0.4, s * 0.13); }
  function town(c, r, y, n, wall) { for (var i = 0; i < n; i++) { var w = 34 + r() * 22, h = 34 + r() * 40, x = i * (BW / n) - 8; c.fillStyle = A.css(A.mul(A.hex(wall), 0.8 + r() * 0.35)); c.fillRect(x, y - h, w, h); c.fillStyle = '#3f3a66'; poly(c, [[x - 7, y - h + 2], [x + 6, y - h - 14], [x + w - 6, y - h - 14], [x + w + 7, y - h + 2]]); c.fill(); c.fillStyle = 'rgba(255,225,190,.35)'; c.fillRect(x + 6, y - h - 14, w - 12, 1.5); for (var a = 0; a < 3; a++) for (var b = 0; b < 2; b++) if (r() < 0.75) { c.fillStyle = '#ffd98c'; c.fillRect(x + 6 + a * (w - 12) / 3, y - h + 9 + b * 18, 6, 9); } } }
  function stall(c, x, y, s, col, r) { A.soft(c, x + 4, y, s * 0.7, 6, 0.4); c.fillStyle = '#8a5a3a'; c.fillRect(x - s * 0.5, y - s * 0.75, 3, s * 0.75); c.fillRect(x + s * 0.5 - 3, y - s * 0.75, 3, s * 0.75); A.glow(c, x, y - s * 0.4, s * 0.7, '#ffd07a', 0.9); c.fillStyle = '#b57a4c'; c.fillRect(x - s * 0.52, y - s * 0.32, s * 1.04, s * 0.32); c.fillStyle = 'rgba(255,240,200,.5)'; c.fillRect(x - s * 0.52, y - s * 0.32, s * 1.04, 2); for (var i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#f7ead8' : col; poly(c, [[x - s * 0.5 + i * s / 6, y - s * 0.95], [x - s * 0.5 + (i + 1) * s / 6, y - s * 0.95], [x - s * 0.62 + (i + 1) * s * 1.24 / 6, y - s * 0.68], [x - s * 0.62 + i * s * 1.24 / 6, y - s * 0.68]]); c.fill(); } A.person(c, x + (r() - 0.5) * s * 0.4, y - 1, s * 0.55, { shirt: ['#5a78c0', '#c05a78', '#6a9a6a'][r() * 3 | 0], noShadow: true }); c.fillStyle = '#b57a4c'; c.fillRect(x - s * 0.52, y - s * 0.24, s * 1.04, s * 0.24); }
  function stars(c, r, y1, n) { for (var i = 0; i < n; i++) { c.fillStyle = 'rgba(255,255,255,' + (0.35 + r() * 0.5) + ')'; c.beginPath(); c.arc(r() * BW, r() * y1, 0.5 + r() * 0.7, 0, PI2); c.fill(); } }
  var SCENE = [
    // 1面：朝の公園と池
    function (c, r) {
      var i; A.sky(c, BW, 400, '#79c4ef', '#e6f6fc', [90, 180, 24]); [[330, 170, 40], [210, 260, 26], [400, 300, 28], [40, 290, 22]].forEach(function (p) { A.cloud(c, p[0], p[1], p[2], 0.9); }); A.ridge(c, BW, 440, 356, 30, '#a5d0c6', 3, 130); for (i = 0; i < 24; i++) A.tree(c, (i % 12) * 41 + (i > 11 ? 20 : 0), 418 + (i > 11 ? 16 : 0), 50 + r() * 24, 'round', i + 3, i % 4 ? [88, 154, 80] : [122, 170, 74]);
      A.fill(c, 'grass', '#83c05c', 0, 426, BW, 334); A.mottle(c, 0, 426, BW, 334, 4, 0.25, 100);
      c.fillStyle = '#d9c79c'; c.beginPath(); c.ellipse(262, 560, 168, 66, -0.05, 0, PI2); c.fill(); c.save(); c.beginPath(); c.ellipse(262, 559, 158, 58, -0.05, 0, PI2); c.clip(); A.fill(c, 'water', '#6fbfe0', 90, 490, 340, 140); c.fillStyle = 'rgba(255,255,255,.28)'; c.beginPath(); c.ellipse(230, 526, 130, 18, -0.05, 0, PI2); c.fill(); c.restore();
      [[190, 582], [214, 592], [346, 540]].forEach(function (p) { c.fillStyle = '#5fa860'; c.beginPath(); c.ellipse(p[0], p[1], 12, 5, 0, 0.3, 6); c.lineTo(p[0], p[1]); c.fill(); }); [[270, 560], [300, 572]].forEach(function (p) { c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(p[0] - 14, p[1] + 5, 30, 1.5); c.fillStyle = '#f7f7f2'; c.beginPath(); c.ellipse(p[0], p[1], 10, 6, 0, 0, PI2); c.fill(); c.beginPath(); c.arc(p[0] + 9, p[1] - 8, 4, 0, PI2); c.fill(); c.fillStyle = '#f2a13a'; c.fillRect(p[0] + 12, p[1] - 8, 5, 2); });
      A.tree(c, 40, 610, 120, 'round', 9, [88, 156, 74]); A.tree(c, 428, 700, 110, 'round', 5, [100, 164, 80]); c.fillStyle = 'rgba(20,40,40,.2)'; c.fillRect(108, 668, 80, 5); c.fillStyle = '#a8703f'; [636, 643, 652].forEach(function (y) { c.fillRect(104, y, 78, 5); }); c.fillStyle = '#5c6670'; c.fillRect(110, 636, 4, 34); c.fillRect(172, 636, 4, 34);
      for (i = 0; i < 60; i++) { c.fillStyle = ['#fff', '#ffe98a', '#ffd0dd'][i % 3]; c.beginPath(); c.arc(r() * BW, 640 + r() * 116, 1.6 + r(), 0, PI2); c.fill(); }
    },
    // 2面：花畑と風車
    function (c, r) {
      var i, j; A.sky(c, BW, 400, '#83c9f2', '#eef8fb', [380, 170, 22]); [[120, 170, 36], [270, 250, 30], [50, 300, 24]].forEach(function (p) { A.cloud(c, p[0], p[1], p[2], 0.9); }); A.ridge(c, BW, 430, 372, 20, '#a8d2bd', 7, 140);
      [[110, 408, 96], [330, 396, 62]].forEach(function (p) { var s = p[2], x = p[0], y = p[1]; A.soft(c, x + 8, y, s * 0.4, 6, 0.4); c.fillStyle = lin(c, x - s * 0.2, 0, x + s * 0.2, 0, [[0, '#fbf4e6'], [1, '#cdbfa8']]); poly(c, [[x - s * 0.14, y - s * 0.8], [x + s * 0.14, y - s * 0.8], [x + s * 0.22, y], [x - s * 0.22, y]]); c.fill(); c.fillStyle = '#c9694e'; poly(c, [[x - s * 0.18, y - s * 0.78], [x, y - s * 1.06], [x + s * 0.18, y - s * 0.78]]); c.fill(); c.fillStyle = '#8a5a3a'; c.fillRect(x - s * 0.05, y - s * 0.2, s * 0.1, s * 0.2); for (i = 0; i < 4; i++) { c.save(); c.translate(x, y - s * 0.74); c.rotate(0.5 + i * 1.571); c.fillStyle = 'rgba(255,255,255,.88)'; c.fillRect(2, 0, s * 0.62, s * 0.13); c.strokeStyle = '#9a7a5c'; c.lineWidth = 1.2; c.strokeRect(2, 0, s * 0.62, s * 0.13); c.beginPath(); for (j = 1; j < 5; j++) { c.moveTo(2 + j * s * 0.124, 0); c.lineTo(2 + j * s * 0.124, s * 0.13); } c.stroke(); c.restore(); } });
      A.fill(c, 'grass', '#7fb95a', 0, 402, BW, 358); var cols = ['#f3a3b4', '#f8e08a', '#fbfbf4', '#d9b0ea', '#f7b98a']; for (i = 0; i < 9; i++) { var y0 = 408 + i * i * 4.2, y1 = 408 + (i + 1) * (i + 1) * 4.2 - 3 - i * 0.7, s = 1.2 + i * 0.42, col = A.hex(cols[i % 5]); c.fillStyle = i % 2 ? 'rgba(92,150,70,.5)' : 'rgba(120,172,84,.5)'; c.fillRect(0, y0, BW, y1 - y0); for (j = 0; j < 230 - i * 12; j++) { var x = r() * BW, y = y0 + r() * (y1 - y0); c.fillStyle = A.css(A.mul(col, 0.84 + r() * 0.24)); if (i > 2) { var fc = c.fillStyle; c.fillStyle = 'rgba(72,136,64,.85)'; c.fillRect(x - 0.5, y, 1, s * 2.8); poly(c, [[x, y + s * 2.8], [x + s * 1.1, y + s * 0.9], [x + s * 0.5, y + s * 2.6]]); c.fill(); c.fillStyle = fc; } poly(c, [[x - s, y - s * 0.9], [x - s * 0.45, y - s * 0.3], [x, y - s * 1.2], [x + s * 0.45, y - s * 0.3], [x + s, y - s * 0.9], [x + s * 0.8, y + s * 0.6], [x, y + s], [x - s * 0.8, y + s * 0.6]]); c.fill(); if (i > 3) { c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(x - s * 0.7, y - s * 0.3, s * 0.35, s * 0.8); } } c.fillStyle = 'rgba(40,90,50,.25)'; c.fillRect(0, y1, BW, 2 + i * 0.6); }
    },
    // 3面：夕ぐれの川まつり
    function (c, r) {
      var i; band(c, 0, 460, [[0, '#4a539f'], [0.45, '#8a68ad'], [0.75, '#dd8a9a'], [1, '#f7bd8f']]); stars(c, r, 260, 50); [[90, 230, 40], [340, 190, 34], [230, 300, 28]].forEach(function (p) { c.fillStyle = 'rgba(255,205,200,.24)'; for (i = 0; i < 4; i++) { c.beginPath(); c.ellipse(p[0] + i * 14, p[1] + (i % 2) * 7, p[2] * 1.5, 5, 0, 0, PI2); c.fill(); } }); A.ridge(c, BW, 470, 372, 44, '#86669f', 4, 130); A.ridge(c, BW, 470, 410, 26, '#6a5590', 9, 80); town(c, r, 462, 9, '#8d6f97');
      A.fill(c, 'water', '#5d67a6', 0, 458, BW, 190); band(c, 458, 190, [[0, 'rgba(250,176,146,.8)'], [0.5, 'rgba(210,120,160,.4)'], [1, 'rgba(60,60,130,.25)']]); for (i = 0; i < 9; i++) glints(c, r, 466, 600, 20 + i * 52, 22, 'rgba(255,218,140,.6)', 16);
      // 太鼓橋
      c.strokeStyle = '#8e3b48'; c.lineWidth = 9; [150, 230, 310].forEach(function (x) { c.beginPath(); c.moveTo(x, 474 + Math.abs(x - 230) * 0.2); c.lineTo(x, 560); c.stroke(); }); c.lineWidth = 15; c.strokeStyle = '#b84a52'; c.beginPath(); c.moveTo(-10, 548); c.quadraticCurveTo(230, 408, 470, 548); c.stroke(); c.lineWidth = 3; c.strokeStyle = '#e8908a'; c.beginPath(); c.moveTo(-10, 541); c.quadraticCurveTo(230, 401, 470, 541); c.stroke(); c.strokeStyle = '#c4545a'; c.lineWidth = 4; c.beginPath(); c.moveTo(-10, 516); c.quadraticCurveTo(230, 376, 470, 516); c.stroke(); for (i = 0; i < 13; i++) { var t = i / 12, bx = -10 + 480 * t, by = 548 - 280 * t * (1 - t); c.fillStyle = '#c4545a'; c.fillRect(bx - 2.5, by - 38, 5, 34); }
      A.fill(c, 'dirt', '#8c6a7c', 0, 640, BW, 120); band(c, 634, 9, '#a98a94'); band(c, 640, 120, [[0, 'rgba(255,190,140,.25)'], [1, 'rgba(50,40,100,.4)']]); [[56, '#d8606a'], [170, '#5f86c8'], [290, '#e0a24a'], [404, '#6aa884']].forEach(function (p) { stall(c, p[0], 702, 76, p[1], r); }); for (i = 0; i < 9; i++) A.person(c, 20 + i * 52 + r() * 16, 742 + r() * 10, 34, { shirt: ['#6a78c8', '#d0708a', '#e8c078', '#74a894'][i % 4], pants: '#4a4a78', dir: i % 2 ? 1 : -1 });
    },
    // 4面：夕ぐれの五重の塔と桜
    function (c, r) {
      var i, j; band(c, 0, 520, [[0, '#5a5fae'], [0.4, '#a075b8'], [0.72, '#f0a0a2'], [1, '#fcd3a0']]); stars(c, r, 230, 40); A.glow(c, 330, 330, 150, '#ffe2a6', 0.7); c.fillStyle = '#fff0c4'; c.beginPath(); c.arc(330, 330, 30, 0, PI2); c.fill(); A.ridge(c, BW, 540, 440, 40, '#a57aa8', 6, 140); A.ridge(c, BW, 560, 486, 28, '#7c6298', 2, 90);
      for (i = 0; i < 5; i++) { var y = 556 - i * 54, w = 118 - i * 13; c.fillStyle = lin(c, 130 - w * 0.36, 0, 130 + w * 0.36, 0, [[0, '#c77a72'], [1, '#7d4664']]); c.fillRect(130 - w * 0.36, y - 40, w * 0.72, 42); for (j = -1; j < 2; j++) { c.fillStyle = '#ffd88c'; c.fillRect(130 + j * w * 0.21 - 5, y - 28, 10, 20); c.fillStyle = 'rgba(110,60,60,.6)'; c.fillRect(130 + j * w * 0.21 - 0.6, y - 28, 1.2, 20); } c.fillStyle = lin(c, 0, y - 60, 0, y - 36, [[0, '#6a62a0'], [1, '#443f78']]); c.beginPath(); c.moveTo(130 - w * 0.3, y - 58); c.lineTo(130 + w * 0.3, y - 58); c.quadraticCurveTo(130 + w * 0.42, y - 42, 130 + w * 0.7, y - 42); c.lineTo(130 + w * 0.66, y - 36); c.lineTo(130 - w * 0.66, y - 36); c.lineTo(130 - w * 0.7, y - 42); c.quadraticCurveTo(130 - w * 0.42, y - 42, 130 - w * 0.3, y - 58); c.fill(); c.fillStyle = 'rgba(255,215,190,.5)'; c.fillRect(130 - w * 0.3, y - 58, w * 0.6, 1.6); } c.fillStyle = '#d8b06a'; c.fillRect(128.5, 238, 3, 48); [246, 254, 262].forEach(function (y) { c.fillRect(124, y, 12, 2.4); });
      A.fill(c, 'grass', '#71809a', 0, 552, BW, 208); band(c, 552, 208, [[0, 'rgba(255,190,150,.35)'], [1, 'rgba(70,50,120,.35)']]); c.save(); poly(c, [[110, 556], [152, 556], [260, 760], [40, 760]]); c.clip(); A.fill(c, 'cobble', '#c9a9ac', 30, 556, 240, 204); c.restore(); for (i = 0; i < 22; i++) { var ty = 566 + i * 8, tx = i % 4 === 0 ? 8 + r() * 26 : 268 + ((i * 83) % 200); A.tree(c, tx, ty, 58 + i * 1.6 + r() * 14, 'round', 30 + i, i % 5 === 2 ? [226, 158, 186] : [208, 126, 166]); } c.fillStyle = 'rgba(255,215,228,.8)'; for (i = 0; i < 70; i++) { c.beginPath(); c.ellipse(r() * BW, 590 + r() * 165, 2, 1.2, r() * 3, 0, PI2); c.fill(); } [[76, 640], [196, 640], [44, 716], [262, 716]].forEach(function (p) { A.glow(c, p[0], p[1] - 26, 30, '#ffd27a', 0.9); c.fillStyle = '#8b85a4'; c.fillRect(p[0] - 3, p[1] - 18, 6, 20); c.fillRect(p[0] - 9, p[1] - 1, 18, 5); c.fillStyle = '#ffe3a0'; c.fillRect(p[0] - 6, p[1] - 31, 12, 13); c.fillStyle = '#6f6890'; poly(c, [[p[0] - 12, p[1] - 30], [p[0], p[1] - 41], [p[0] + 12, p[1] - 30]]); c.fill(); });
    },
    // 5面：南の海のサンゴ
    function (c, r) {
      var i; band(c, 0, BH, [[0, '#a5ecf2'], [0.3, '#58cbe4'], [0.7, '#3fa9d6'], [1, '#4aa3cc']]); c.fillStyle = 'rgba(255,255,255,.13)'; for (i = 0; i < 6; i++) poly(c, [[60 + i * 74, 90], [96 + i * 74, 90], [70 + i * 96 - 90, 700], [i * 96 - 120, 700]]), c.fill(); A.ridge(c, BW, BH, 560, 60, '#58a9c8', 3, 90); A.ridge(c, BW, BH, 620, 40, '#6fb4c4', 8, 70);
      A.fill(c, 'sand', '#eadcb0', 0, 672, BW, 88); A.ridge(c, BW, 700, 668, 9, '#eadcb0', 4, 60, 'sand'); band(c, 655, 105, [[0, 'rgba(90,190,215,.55)'], [0.6, 'rgba(120,205,220,.12)'], [1, 'rgba(255,255,255,0)']]);
      [[36, 700, 130, '#e88f9f'], [96, 724, 80, '#f0b270'], [410, 706, 150, '#b793dc'], [340, 730, 84, '#ef9a88'], [446, 736, 90, '#f3cf7a'], [150, 742, 54, '#a4d49a']].forEach(function (p) { A.soft(c, p[0] + 6, p[1], p[2] * 0.4, 8, 0.4); coral(c, p[0], p[1], p[2], p[3], r); }); A.rock(c, 250, 728, 34, 4, [146, 176, 186]); A.rock(c, 290, 742, 22, 6, [156, 184, 190]); [[196, 736, '#f2b5a0'], [226, 750, '#f7e2b0']].forEach(function (p) { E.starPath(c, p[0], p[1], 9); c.fillStyle = p[2]; c.fill(); });
    },
    // 6面：沈んだ船と海そう
    function (c, r) {
      var i, j; band(c, 0, BH, [[0, '#7fdcea'], [0.35, '#3fa7d4'], [0.75, '#3a83c0'], [1, '#4b7fb4']]); c.fillStyle = 'rgba(225,255,255,.12)'; for (i = 0; i < 5; i++) poly(c, [[110 + i * 70, 90], [160 + i * 70, 90], [180 + i * 100 - 60, 720], [70 + i * 100 - 60, 720]]), c.fill(); A.ridge(c, BW, BH, 540, 70, '#4a93c2', 12, 100); A.ridge(c, BW, BH, 620, 36, '#5a9cc0', 5, 70); A.fill(c, 'sand', '#cdd2b8', 0, 684, BW, 76); A.ridge(c, BW, 720, 680, 10, '#cdd2b8', 9, 60, 'sand');
      c.save(); c.translate(280, 640); c.rotate(-0.12); c.strokeStyle = '#7d6a58'; c.lineCap = 'round'; c.lineWidth = 9; c.beginPath(); c.moveTo(-30, -20); c.lineTo(-46, -260); c.moveTo(70, -20); c.lineTo(66, -200); c.stroke(); c.lineWidth = 5; c.beginPath(); c.moveTo(-92, -190); c.lineTo(6, -200); c.moveTo(28, -150); c.lineTo(104, -154); c.stroke(); c.fillStyle = 'rgba(232,232,214,.6)'; poly(c, [[-88, -186], [2, -196], [-8, -120], [-30, -104], [-52, -124], [-80, -96]]); c.fill(); c.beginPath(); c.moveTo(-136, -52); c.lineTo(140, -34); c.quadraticCurveTo(170, -80, 160, -92); c.quadraticCurveTo(196, -20, 118, 62); c.lineTo(-104, 62); c.quadraticCurveTo(-146, 10, -136, -52); c.closePath(); c.save(); c.clip(); A.fill(c, 'wood', '#94775c', -160, -110, 360, 190); c.fillStyle = 'rgba(40,60,90,.35)'; for (i = 0; i < 9; i++) c.fillRect(-160, -50 + i * 14, 360, 1.8); c.fillStyle = 'rgba(40,110,160,.28)'; c.fillRect(-160, -110, 360, 190); c.restore(); c.fillStyle = '#3f5a78'; [-84, -40, 4, 48, 92].forEach(function (x) { c.beginPath(); c.arc(x, -8 + x * 0.05, 8, 0, PI2); c.fill(); c.strokeStyle = '#c8a86a'; c.lineWidth = 2.4; c.stroke(); }); c.beginPath(); c.moveTo(-70, 24); c.lineTo(-40, 18); c.lineTo(-22, 34); c.lineTo(-34, 58); c.lineTo(-74, 56); c.closePath(); c.fill(); c.restore();
      for (i = 0; i < 12; i++) { var x = i < 7 ? 6 + i * 17 : 340 + (i - 7) * 27, h = 120 + r() * 170, p = r() * 6; c.strokeStyle = A.css(A.mul([70, 150, 120], 0.85 + r() * 0.3), 0.85); c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, 760 - r() * 30); for (j = 1; j < 9; j++) c.lineTo(x + Math.sin(j * 0.8 + p) * 9, 750 - h * j / 8); c.stroke(); } A.rock(c, 180, 726, 36, 4, [128, 152, 172]); c.fillStyle = '#a8834f'; E.rr(c, 214, 706, 40, 26, 4); c.fill(); c.fillStyle = '#d8b860'; c.fillRect(214, 716, 40, 3); c.fillRect(231, 712, 6, 9); band(c, 560, 200, [[0, 'rgba(70,150,200,.3)'], [1, 'rgba(90,150,190,.12)']]);
    },
    // 7面：丘と畑の上空
    function (c, r) {
      var i, j; A.sky(c, BW, 520, '#5fb4ea', '#e8f7fc', [350, 190, 26]); [[90, 190, 44], [270, 280, 34], [410, 340, 36], [60, 390, 30], [200, 440, 26]].forEach(function (p) { A.cloud(c, p[0], p[1], p[2], 0.92); }); A.ridge(c, BW, 560, 486, 40, '#9fc6da', 3, 130); A.ridge(c, BW, 580, 520, 26, '#94c8a8', 8, 100);
      c.save(); c.beginPath(); c.moveTo(0, 540); c.bezierCurveTo(120, 506, 300, 560, BW, 520); c.lineTo(BW, BH); c.lineTo(0, BH); c.closePath(); c.clip(); A.fill(c, 'grass', '#86c060', 0, 500, BW, 260); var cols = ['#c9dc74', '#9ccf6c', '#e6d488', '#7cbc64', '#d4bd84']; for (i = 0; i < 7; i++) for (j = 0; j < 8; j++) { if (r() < 0.25) continue; var y0 = 530 + i * i * 5, y1 = 530 + (i + 1) * (i + 1) * 5, a = 230 + (j - 4) * (46 + i * 14), b = a + 46 + i * 14, k0 = Math.sin(j + i) * 6; c.fillStyle = cols[(i * 3 + j) % 5]; poly(c, [[a + 2, y0 + k0], [b - 2, y0 + k0 + 3], [b + 8, y1 - 2 + k0], [a - 4, y1 - 3 + k0]]); c.globalAlpha = 0.8; c.fill(); c.strokeStyle = 'rgba(70,110,50,.28)'; c.lineWidth = 1; for (var q = 1; q < 6; q++) { c.beginPath(); c.moveTo(a + (b - a) * q / 6, y0 + k0 + 1); c.lineTo(a - 4 + (b - a + 12) * q / 6, y1 + k0 - 3); c.stroke(); } c.globalAlpha = 1; }
      c.strokeStyle = '#e8dcb8'; c.lineWidth = 17; c.beginPath(); c.moveTo(330, 520); c.bezierCurveTo(200, 580, 380, 640, 180, 780); c.stroke(); c.strokeStyle = '#74bfe0'; c.lineWidth = 12; c.stroke(); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 2; c.stroke(); c.restore(); [[70, 610, 26, '#c9694e'], [104, 622, 30, '#5f86b8'], [392, 640, 34, '#c9694e'], [352, 700, 38, '#d49a4e'], [60, 716, 40, '#b8584e']].forEach(function (p) { A.house(c, p[0], p[1], p[2], p[3]); }); for (i = 0; i < 26; i++) { var ty = 560 + r() * 190, tx = r() * BW; if (tx > 170 && tx < 330) tx += 180; A.tree(c, tx % BW, ty, 14 + (ty - 550) * 0.12, i % 3 ? 'round' : 'pine', i + 2); }
    },
    // 8面：朝やけの雲海
    function (c, r) {
      var i; band(c, 0, 560, [[0, '#6fa6e6'], [0.45, '#a9c6f0'], [0.75, '#fbd3c4'], [1, '#ffe9bf']]); A.glow(c, 230, 440, 260, '#fff0c0', 0.8); c.fillStyle = '#fffbe4'; c.beginPath(); c.arc(230, 440, 34, 0, PI2); c.fill();
      [[70, 350, 150, '#a7a5cf'], [390, 380, 130, '#b2aad0'], [270, 470, 80, '#c0b4d4']].forEach(function (p, n) { var x = p[0], y = p[1], w = p[2], b = A.hex(p[3]); poly(c, [[x, y], [x + w * 0.2, y + w * 0.36], [x + w * 0.32, y + w * 0.44], [x + w * 0.8, y + w * 1.7], [x - w * 0.8, y + w * 1.7], [x - w * 0.3, y + w * 0.5], [x - w * 0.16, y + w * 0.3]]); c.fillStyle = lin(c, x - w * 0.5, 0, x + w * 0.5, 0, [[0, A.css(A.mix(b, WHITE, 0.25))], [1, A.css(A.mul(b, 0.86))]]); c.fill(); c.fillStyle = 'rgba(255,255,255,.9)'; poly(c, [[x, y], [x + w * 0.2, y + w * 0.36], [x + w * 0.1, y + w * 0.44], [x + w * 0.02, y + w * 0.36], [x - w * 0.08, y + w * 0.5], [x - w * 0.16, y + w * 0.3]]); c.fill(); });
      [[200, 60, 30], [80, 200, 26], [360, 230, 36], [250, 290, 24]].forEach(function (p) { A.cloud(c, p[0], p[1] + 20, p[2], 0.6); }); for (i = 0; i < 60; i++) { var k = i / 60, y = 530 + k * 230, x = r() * BW, s = 24 + k * 34; c.fillStyle = A.css(A.mix([214, 190, 218], [205, 220, 240], k), 0.95); c.beginPath(); c.ellipse(x + 3, y + s * 0.28, s * 1.5, s * 0.62, 0, 0, PI2); c.fill(); c.fillStyle = A.css(A.mix([255, 236, 226], [250, 252, 255], k), 0.95); c.beginPath(); c.arc(x, y, s * 0.62, 0, PI2); c.fill(); c.beginPath(); c.arc(x - s * 0.7, y + s * 0.18, s * 0.46, 0, PI2); c.fill(); c.beginPath(); c.arc(x + s * 0.72, y + s * 0.16, s * 0.5, 0, PI2); c.fill(); }
    },
    // 9面：夜の港町
    function (c, r) {
      var i, j; band(c, 0, 480, [[0, '#33409a'], [0.5, '#5c58b8'], [0.85, '#a072c4'], [1, '#d58cc0']]); stars(c, r, 340, 90); A.glow(c, 86, 200, 90, '#fff1c8', 0.55); c.fillStyle = rad(c, 80, 194, 30, [[0, '#fffdf0'], [1, '#f3dfb0']]); c.beginPath(); c.arc(86, 200, 22, 0, PI2); c.fill(); c.fillStyle = 'rgba(200,170,130,.35)'; [[80, 194, 5], [95, 203, 4], [84, 210, 3], [92, 189, 2.4]].forEach(function (p) { c.beginPath(); c.arc(p[0], p[1], p[2], 0, PI2); c.fill(); }); A.skyline(c, BW, 480, 150, '#6c62b4', 4); A.skyline(c, BW, 480, 96, '#4c4694', 12); for (i = 0; i < 150; i++) { c.fillStyle = ['#ffe09a', '#ffc6d8', '#b8e6ff'][i % 3]; c.globalAlpha = 0.85; c.fillRect(r() * BW, 400 + r() * 74, 2.4, 3.2); } c.globalAlpha = 1;
      c.strokeStyle = '#cfc4f0'; c.lineWidth = 2; c.beginPath(); c.arc(356, 404, 58, 0, PI2); c.stroke(); c.lineWidth = 1; for (i = 0; i < 12; i++) { var a = i * PI2 / 12; c.beginPath(); c.moveTo(356, 404); c.lineTo(356 + Math.cos(a) * 58, 404 + Math.sin(a) * 58); c.stroke(); c.fillStyle = ['#f0b8d0', '#b8dcf0', '#f0dca8'][i % 3]; E.rr(c, 351 + Math.cos(a) * 58, 400 + Math.sin(a) * 58, 10, 9, 3); c.fill(); } c.lineWidth = 4; c.beginPath(); c.moveTo(356, 404); c.lineTo(330, 480); c.moveTo(356, 404); c.lineTo(382, 480); c.stroke();
      A.fill(c, 'water', '#4a56a8', 0, 478, BW, 200); band(c, 478, 200, [[0, 'rgba(226,150,200,.6)'], [0.5, 'rgba(120,100,200,.3)'], [1, 'rgba(50,60,140,.25)']]); for (i = 0; i < 14; i++) glints(c, r, 484, 640, 12 + i * 34, 16, ['rgba(255,224,154,.55)', 'rgba(255,198,216,.5)', 'rgba(184,230,255,.5)'][i % 3], 18);
      c.fillStyle = '#e8e6f6'; poly(c, [[60, 560], [214, 560], [198, 588], [76, 588]]); c.fill(); c.fillStyle = '#c85a74'; poly(c, [[66, 573], [207, 573], [198, 588], [76, 588]]); c.fill(); c.fillStyle = '#f4f2fb'; c.fillRect(92, 538, 90, 22); c.fillRect(112, 522, 48, 16); for (i = 0; i < 9; i++) { c.fillStyle = '#ffdf94'; c.fillRect(97 + i * 9.4, 544, 5, 7); } c.fillStyle = '#e0a24a'; c.fillRect(128, 506, 12, 17); c.fillStyle = 'rgba(255,240,200,.35)'; c.fillRect(70, 590, 134, 3);
      A.fill(c, 'concrete', '#8a84b4', 0, 668, BW, 92); band(c, 668, 5, 'rgba(255,240,230,.45)'); band(c, 673, 87, [[0, 'rgba(60,50,120,.12)'], [1, 'rgba(40,40,110,.45)']]); for (i = 0; i < 5; i++) { var x = 40 + i * 95; A.glow(c, x, 640, 34, '#ffe2a0', 0.9); c.fillStyle = '#4c4880'; c.fillRect(x - 2, 642, 4, 62); c.fillStyle = '#fff2c8'; c.beginPath(); c.arc(x, 640, 6, 0, PI2); c.fill(); } for (i = 0; i < 9; i++) A.person(c, 24 + i * 51 + r() * 14, 730 + r() * 16, 36, { shirt: ['#7a88d8', '#d87a98', '#e8c884', '#7ab8a4'][i % 4], pants: '#4a4a80', dir: i % 2 ? 1 : -1 });
    },
    // 10面：湖のお城とオーロラ
    function (c, r) {
      var i, j; band(c, 0, 520, [[0, '#2f4a9c'], [0.4, '#3f74b4'], [0.75, '#7a86cc'], [1, '#d09ad0']]); stars(c, r, 380, 100); [['#8ef0c8', 190, 60], ['#a8c8ff', 250, 50], ['#e8a8f0', 310, 40]].forEach(function (p, n) { for (i = 0; i < 116; i++) { var x = i * 4, y = p[1] + Math.sin(i * 0.07 + n * 2) * 34 + Math.sin(i * 0.19 + n) * 10, h = p[2] + 34 * Math.abs(Math.sin(i * 0.31 + n)); c.fillStyle = lin(c, 0, y - h, 0, y, [[0, A.css(A.hex(p[0]), 0)], [0.85, A.css(A.hex(p[0]), 0.42)], [1, A.css(A.hex(p[0]), 0)]]); c.fillRect(x, y - h, 4.2, h); } });
      A.ridge(c, BW, 540, 430, 70, '#7f90cc', 5, 110); A.ridge(c, BW, 540, 482, 26, '#5f78b4', 7, 70);
      function tw(x, y, w, h, roof) { c.fillStyle = lin(c, x - w / 2, 0, x + w / 2, 0, [[0, '#f0ecfa'], [0.5, '#cfc8e6'], [1, '#8f88bc']]); c.fillRect(x - w / 2, y - h, w, h); c.fillRect(x - w * 0.62, y - h - 5, w * 1.24, 8); c.fillStyle = lin(c, x - w * 0.6, 0, x + w * 0.6, 0, [[0, A.css2(roof, 1.25)], [1, A.css2(roof, 0.7)]]); poly(c, [[x, y - h - w * 1.6], [x + w * 0.66, y - h - 4], [x - w * 0.66, y - h - 4]]); c.fill(); for (var q = 0; q < h / 34; q++) { c.fillStyle = '#ffdf94'; E.rr(c, x - 3, y - h + 12 + q * 30, 6, 11, 3); c.fill(); } }
      A.glow(c, 230, 470, 150, '#ffe6b0', 0.5); tw(172, 528, 26, 130, '#7a6cc8'); tw(288, 528, 26, 130, '#7a6cc8'); tw(230, 528, 38, 176, '#c86c98'); c.fillStyle = lin(c, 130, 0, 330, 0, [[0, '#ebe6f7'], [1, '#a39bc9']]); c.fillRect(136, 474, 188, 56); for (i = 0; i < 11; i++) c.fillRect(134 + i * 18, 466, 10, 10); for (i = 0; i < 8; i++) { c.fillStyle = '#ffdf94'; E.rr(c, 148 + i * 22, 490, 7, 14, 3.5); c.fill(); } tw(136, 532, 30, 92, '#6c84c8'); tw(324, 532, 30, 92, '#6c84c8'); c.fillStyle = '#8a5c4c'; c.beginPath(); c.arc(230, 514, 13, Math.PI, 0); c.lineTo(243, 532); c.lineTo(217, 532); c.fill();
      for (i = 0; i < 30; i++) A.tree(c, i * 16, 534 + r() * 6, 24 + r() * 18, 'pine', i, [84, 122, 160]);
      A.fill(c, 'water', '#4a72b0', 0, 532, BW, 228); band(c, 532, 228, [[0, 'rgba(210,170,220,.6)'], [0.4, 'rgba(130,200,200,.3)'], [1, 'rgba(40,70,140,.3)']]); [150, 180, 230, 280, 310].forEach(function (x) { glints(c, r, 540, 690, x, 26, 'rgba(255,226,160,.6)', 24); }); for (i = 0; i < 70; i++) glints(c, r, 540 + r() * 210, 750, r() * BW, 0, 'rgba(180,250,225,.3)', 1);
      [[20, 760, 110], [70, 772, 80], [440, 762, 120], [392, 775, 74]].forEach(function (p, n) { A.tree(c, p[0], p[1], p[2], 'pine', n + 3, [70, 104, 146]); });
    }
  ];
  function backdrop(k) { return A.layer(BW, BH, function (c) { c.save(); SCENE[k - 1](c, A.rng(k * 17)); c.restore(); if (dusk(k)) band(c, 0, BH, [[0, 'rgba(60,50,130,.05)'], [1, 'rgba(60,50,130,.22)']]); else band(c, 0, BH, [[0, 'rgba(240,248,252,.2)'], [1, 'rgba(240,248,252,.3)']]); }, 2); }

  E.run({
    id: 'chain', emoji: '💥', STAGES: 10, TAPS: 3, BR: 58,
    name: { ja: '連鎖バースト', en: 'Chain Burst' },
    howto: { ja: 'タップすると爆発！ 触れた玉も次々に爆発して連鎖します。<br>玉の形で爆発の形が変わる（十字はビーム、星は光線…）。<br>1ステージ3回タップ。ノルマを割ればクリア。全10ステージ！', en: 'Tap to set off a blast! Every orb it touches explodes too.<br>Each shape explodes differently (crosses fire beams, stars shoot rays…).<br>3 taps per stage. Pop enough to clear. 10 stages in all!' },
    init: function () {},
    look: { hud: 'light' }, // 夕ぐれ・夜の面だけ、draw の中で「すける帯・足し算の光」に切り替える
    setupStage: function (E, k) {
      k = k || E.stage;
      var n = 22 + k * 2;
      this.n = n; this.goal = Math.min(n - 3, Math.round(n * Math.min(0.93, 0.5 + k * 0.045)));
      this.orbs = []; this.blasts = []; this.popped = 0; this.taps = this.TAPS; this.chainN = 0; this.endT = 0; this.goalShown = false;
      for (var i = 0; i < n; i++) {
        var a = Math.random() * 6.283, v = E.rnd(35, 70 + k * 4), kind = pickKind(k);
        this.orbs.push({ x: E.rnd(20, E.W - 20), y: E.rnd(E.HUD_H + 20, E.H - 20), vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 10, kind: kind,
          h: kind === 'circle' ? E.pick([335, 350, 10, 20]) : KINDS[kind].h, rot: Math.random() * 6.283, vr: E.rnd(-1, 1) });
      }
    },
    newItems: function (E) {
      var out = [];
      for (var kind in KINDS) if (kind !== 'circle' && firstStage(kind) === E.stage) (function (kind) {
        out.push({ text: E.T(KINDS[kind].name), icon: function (c, x, y) { A.stamp(c, aura(theme(E.stage), KINDS[kind].h), x, y, 0.8); A.stamp(c, orb(theme(E.stage), kind, KINDS[kind].h), x, y); } });
      })(kind);
      return out;
    },
    goalText: function (E) { return E.T({ ja: this.n + '個中 ' + this.goal + '個 割ろう！', en: 'Pop ' + this.goal + ' of ' + this.n + '!' }); },
    progress: function (E) {
      return { v: this.popped / this.goal, text: this.popped >= this.goal ? E.T({ ja: 'ノルマ達成！', en: 'GOAL!' }) : E.T({ ja: 'あと ' + (this.goal - this.popped) + '個', en: (this.goal - this.popped) + ' to go' }) };
    },
    hudRight: function (c, E, x, y) { E.drawDots(c, x, y, this.taps, this.TAPS); },
    onDown: function (x, y, E) {
      if (this.taps <= 0) return;
      this.taps--; this.chainN = 0; this.blasts.push({ kind: 'circle', tap: true, x: x, y: y, r: 0, t: 0, h: 50, rot: 0 });
      E.sfx(180, 0.25, 'sawtooth', 0.08, 0.4); E.shake(4); E.ring(x, y, '#fff', 80);
    },
    move: function (dt, E) {
      var top = E.HUD_H + 10;
      this.orbs.forEach(function (o) {
        o.x += o.vx * dt; o.y += o.vy * dt; o.rot += o.vr * dt;
        if (o.x < o.r || o.x > E.W - o.r) { o.vx *= -1; o.x = Math.max(o.r, Math.min(E.W - o.r, o.x)); }
        if (o.y < top || o.y > E.H - o.r) { o.vy *= -1; o.y = Math.max(top, Math.min(E.H - o.r, o.y)); }
      });
    },
    // 爆発がその玉に当たっているか
    hits: function (b, o) {
      var dx = o.x - b.x, dy = o.y - b.y;
      if (b.kind === 'circle') return b.r > 4 && dx * dx + dy * dy < (b.r + o.r) * (b.r + o.r);
      if (b.kind === 'ring') return b.r > 4 && Math.abs(Math.hypot(dx, dy) - b.r) < RING_W / 2 + o.r; // 輪のふちに触れたら
      if (b.kind === 'star') return b.r > 4 && inStar(dx, dy, b.r, b.rot, o.r);
      // ビーム：中心から各方向へ長さ b.len、太さ 9
      for (var i = 0; i < b.dirs.length; i++) {
        var ux = Math.cos(b.dirs[i]), uy = Math.sin(b.dirs[i]), t = dx * ux + dy * uy;
        if (t < 0 || t > b.len) continue;
        if (Math.abs(dx * uy - dy * ux) < 9 + o.r) return true;
      }
      return Math.hypot(dx, dy) < 18 + o.r; // 中心の小さな爆発
    },
    explode: function (o, E) {
      var s = this, b = { kind: o.kind, x: o.x, y: o.y, r: 0, t: 0, h: o.h, rot: o.rot };
      if (o.kind === 'cross' || o.kind === 'tri') {
        b.dirs = rays(o.kind, o.rot); b.max = o.kind === 'cross' ? 240 : TRI_LEN; b.len = 0;
        E.sfx(o.kind === 'cross' ? 1200 : 900, 0.18, 'sawtooth', 0.04, 0.4);
      }
      s.blasts.push(b);
    },
    update: function (dt, E) {
      var s = this; s.move(dt, E);
      for (var i = s.blasts.length - 1; i >= 0; i--) {
        var b = s.blasts[i]; b.t += dt;
        if (b.dirs) { // ビーム：0.15秒で伸びて0.5秒保つ
          b.len = b.max * Math.min(1, b.t / 0.15); b.alpha = b.t < 0.65 ? 1 : 1 - (b.t - 0.65) / 0.2;
          if (b.t > 0.85) { s.blasts.splice(i, 1); continue; }
        } else {
          if (b.kind === 'ring') { // 輪：半径 RING_R0 で現れて0.7秒で外へ広がり、そのまま消える（内側の穴は当たらない）
            b.r = RING_R0 + (RING_R - RING_R0) * Math.min(1, b.t / 0.7); b.alpha = b.t < 0.7 ? 1 : 1 - (b.t - 0.7) / 0.25;
            if (b.t > 0.95) { s.blasts.splice(i, 1); continue; }
          } else {
            var R = b.kind === 'star' ? STAR_R : b.tap ? s.BR : 44;
            b.r = b.t < 0.25 ? R * (b.t / 0.25) : b.t < 1.1 ? R : R * (1 - (b.t - 1.1) / 0.35);
            if (b.t > 1.45) { s.blasts.splice(i, 1); continue; }
          }
        }
        if ((b.dirs || b.kind === 'ring') && b.alpha < 0.5) continue;
        for (var j = s.orbs.length - 1; j >= 0; j--) {
          var o = s.orbs[j];
          if (s.hits(b, o)) {
            s.orbs.splice(j, 1); s.popped++; s.chainN++;
            s.explode(o, E);
            var pts = 10 * s.chainN; E.addScore(pts);
            E.burst(o.x, o.y, E.hsl(o.h), 18, 320, 4); E.ring(o.x, o.y, E.hsl(o.h, 90, 75), 70);
            E.text(o.x, o.y - 14, '+' + pts, E.hsl(o.h, 95, 80), 16 + Math.min(14, s.chainN));
            E.pop(s.chainN); E.shake(Math.min(11, 2 + s.chainN * 0.3));
            if (s.chainN % 10 === 0) { E.text(E.W / 2, E.H / 2 - 40, s.chainN + ' CHAIN!', '#ffe066', 46); E.flash('#fff6c0', 0.25); E.sfx(880, 0.3, 'square', 0.06, 1.5); }
            if (s.popped === s.goal && !s.goalShown) { s.goalShown = true; E.text(E.W / 2, 170, E.T({ ja: 'ノルマ達成！', en: 'GOAL!' }), '#7ef0c6', 40); E.sfx(1046, 0.25, 'square', 0.06); E.confetti(40); }
          }
        }
      }
      if ((s.taps <= 0 || s.orbs.length === 0) && s.blasts.length === 0) {
        s.endT += dt;
        if (s.endT > 0.35) {
          if (s.popped >= s.goal) {
            var perfect = s.orbs.length === 0, bonus = 200 * E.stage + (perfect ? 1000 * E.stage + 500 * s.taps : 0);
            if (perfect) E.text(E.W / 2, 210, 'PERFECT!!', '#ff8ad8', 46);
            E.stageClear(bonus, perfect ? 3 : s.popped >= s.goal + (s.n - s.goal) / 2 ? 2 : 1);
          } else E.die({ x: E.W / 2, y: E.H / 2 + 40, color: '#ff8ad8', soft: true }); // ノルマ未達：しぼんで消える
        }
      }
    },
    idle: function (dt, E) { if (!this.orbs) this.setupStage(E, 7); this.move(dt, E); },
    draw: function (c, E) {
      var s = this, k = E.stage, th = theme(k), i; if (s._bgK !== k) { s._bg = backdrop(k); s._bgK = k; } s.look.hud = dusk(k) ? '' : 'light'; s.look.add = dusk(k); A.put(c, s._bg, -20, -20);
      s.ambient(c, E, th, k); if (!s.orbs) return;
      s.blasts.forEach(function (b) {
        if (b.dirs) {
          c.globalAlpha = Math.max(0, b.alpha); var bm = beamSpr(b.h, th), tp = tipSpr(b.h, th);
          b.dirs.forEach(function (d) { c.save(); c.translate(b.x, b.y); c.rotate(d); A.stamp(c, tp, b.len, 0); c.drawImage(bm, 0, -13, b.len, 26); c.restore(); });
          A.stamp(c, A.spr('chain_core' + th + b.h, 56, 56, function (g) { var q = tone(b.h, th); g.fillStyle = rad(g, 0, 0, 26, [[0, '#fff'], [0.45, '#fff'], [0.7, A.css(A.mix(q, WHITE, 0.4), 0.9)], [1, A.css(q, 0)]]); g.fillRect(-28, -28, 56, 56); }), b.x, b.y); c.globalAlpha = 1;
        } else if (b.kind === 'star') { if (b.r > 0) A.stamp(c, starSpr(b.h, th), b.x, b.y, b.r / STAR_R, b.rot, 0.96); }
        else if (b.kind === 'ring') {
          var q = tone(b.h, th), r = Math.max(1, b.r); c.globalAlpha = Math.max(0, b.alpha);
          [[A.css(A.mul(q, 0.72)), RING_W + 8], [A.css(A.mix(q, WHITE, 0.12)), RING_W + 4], [A.css(A.mix(q, WHITE, 0.55)), 11], ['#fff', 5]].forEach(function (l) { c.strokeStyle = l[0]; c.lineWidth = l[1]; c.beginPath(); c.arc(b.x, b.y, r, 0, PI2); c.stroke(); });
          c.fillStyle = '#fff'; for (i = 0; i < 20; i++) { var a = i * PI2 / 20 + b.t * 1.4, d = r + (i % 2 ? 7 : -7); c.beginPath(); c.arc(b.x + Math.cos(a) * d, b.y + Math.sin(a) * d, 1.7, 0, PI2); c.fill(); } c.globalAlpha = 1;
        } else if (b.r > 0) A.stamp(c, boomSpr(b.h, th), b.x, b.y, b.r / 64, b.x * 0.1);
      });
      var sh = shine();
      s.orbs.forEach(function (o) {
        A.stamp(c, aura(th, o.h), o.x, o.y);
        if (th) { var ph = E.t * 1.1 + o.rot + o.r; o._a = o._a === undefined ? 0 : o._a + (-o.vx * 0.006 - o._a) * 0.06; A.stamp(c, tail(th, o.h, Math.floor(E.t * 4 + o.h) & 3), o.x, o.y, 1, -o._a + Math.sin(ph) * 0.12); }
        A.stamp(c, orb(th, o.kind, o.h), o.x, o.y, 1, o.kind === 'cross' ? 0 : o.rot); A.stamp(c, sh, o.x + SHINE[o.kind][0], o.y + SHINE[o.kind][1], 1, 0, 0.85);
      });
    },
    // 景色の中でゆっくり動く物（雲・魚・またたく星）
    ambient: function (c, E, th, k) {
      var i, t = E.t;
      if (th === 0 || th === 3) { var cl = A.spr('chain_cloud', 130, 70, function (g) { A.cloud(g, -4, 6, 44, 1); }); for (i = 0; i < 2; i++) A.stamp(c, cl, (i * 260 + t * (5 + i * 3)) % 580 - 80, 165 + i * 110, 0.8 - i * 0.2, 0, 0.75); }
      else if (th === 2) for (i = 0; i < 9; i++) { var g = i < 5 ? 0 : 1, d = g ? -1 : 1, x = (t * (g ? 16 : 22) + i * 31 + (i % 3) * 9) % 560 - 70, f = A.spr('chain_fish' + g, 44, 24, function (q) { fish(q, 0, 0, g ? 11 : 8, g ? '#8fb6e6' : '#f2cf86', d); }); A.stamp(c, f, g ? 420 - x : x, (g ? 470 : 250) + (i % 3) * 17 + Math.sin(t * 1.6 + i) * 4, 1, 0, 0.6); }
      else for (i = 0; i < 10; i++) { var r = A.rng(i * 7 + k); A.glow(c, r() * E.W, 108 + r() * 200, 5 + 3 * Math.sin(t * (1.5 + r()) + i), '#fff6dc', 0.7); }
    }
  });
})();
