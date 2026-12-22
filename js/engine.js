/* PIKA GAMES 共通エンジン
   キャンバス・入力・パーティクル・揺れ・効果音・記録・日英切替に加えて、
   ステージ制（開始の告知 → プレイ → クリア演出 → 次のステージ → 全クリア）と
   画面上部のロードマップ（全ステージの現在地と「あと○○」）を受け持つ。

   ゲーム側が用意するもの：
     id, emoji, name{ja,en}, howto{ja,en}, STAGES（ステージ数）
     init(E)         … ゲーム全体の初期化（ライフなど）
     setupStage(E)   … E.stage 番目のステージを用意する
     update(dt, E) / draw(c, E)
     progress(E)     … { v: 0〜1, text: 'あと5個' } 今のステージの進み具合
     goalText(E)     … ステージ開始時に出す目標（例：'25個中10個割ろう'）
     hudRight(c, E, x, y) … 右上（ライフなど）を描く（任意）
     look            … 見た目の設定（任意）{ hud: 'light' 白い帯（下に物が通らないゲーム用）/ なし＝すける紺の帯, add: true 光る粒（暗い画面用）}
     newItems(E)     … このステージで新しく登場するもの [{ icon(c,x,y), text, tag: { text: {ja,en}, color } }]（任意。tag は種類の札）
   ステージの目標を達成したら E.stageClear(ボーナス点, 星の数) を、失敗したら E.gameOver() を呼ぶ。 */
(function () {
  var LANG = document.documentElement.lang === 'en' ? 'en' : 'ja';
  var W = 420, H = 720, HUD_H = 100;
  var E = window.E = {
    W: W, H: H, HUD_H: HUD_H, lang: LANG, t: 0, state: 'title', score: 0, stage: 1,
    parts: [], texts: [], rings: [], shakeAmt: 0, flashA: 0, flashC: '#fff', phaseT: 0,
    T: function (o) { return typeof o === 'string' ? o : (o[LANG] || o.ja); },
    rnd: function (a, b) { return a + Math.random() * (b - a); },
    irnd: function (a, b) { return Math.floor(a + Math.random() * (b - a + 1)); },
    pick: function (a) { return a[Math.floor(Math.random() * a.length)]; },
    hsl: function (h, s, l) { return 'hsl(' + h + ',' + (s || 85) + '%,' + (l || 60) + '%)'; }
  };

  /* ---- 効果音（WebAudio で合成。ファイル不要） ---- */
  var ac = null, muted = localStorage.getItem('pika-mute') === '1';
  function audio() { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (ac && ac.state === 'suspended') ac.resume(); return ac; }
  E.sfx = function (freq, dur, type, vol, slide, delay) {
    if (muted) return; var a = audio(); if (!a) return;
    var o = a.createOscillator(), g = a.createGain(), t = a.currentTime + (delay || 0);
    o.type = type || 'square'; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t + dur);
    g.gain.setValueAtTime(0.0001, a.currentTime); g.gain.setValueAtTime((vol || 0.08), t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(a.destination); o.start(a.currentTime); o.stop(t + dur + 0.02);
  };
  // 音楽を自前で合成するゲーム用（消音中は null）
  E.audioCtx = function () { return muted ? null : audio(); };
  E.boom = function (vol) {
    if (muted) return; var a = audio(); if (!a) return;
    var n = a.sampleRate * 0.35, b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.5);
    var s = a.createBufferSource(), g = a.createGain(), f = a.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = 900; s.buffer = b; g.gain.value = vol || 0.25;
    s.connect(f); f.connect(g); g.connect(a.destination); s.start();
  };
  E.pop = function (i) { E.sfx(440 * Math.pow(1.06, Math.min(i || 0, 30)), 0.09, 'triangle', 0.09, 1.6); };
  E.fanfare = function (big) {
    var notes = big ? [523, 659, 784, 1046, 784, 1046, 1318] : [523, 659, 784, 1046];
    notes.forEach(function (f, i) { var last = i === notes.length - 1; E.sfx(f, last ? 0.45 : 0.14, 'square', 0.06, 0, i * 0.11); E.sfx(f / 2, last ? 0.45 : 0.12, 'triangle', 0.05, 0, i * 0.11); });
  };

  /* ---- 図形で描くアイコン（絵文字は端末によって描画が抜けるため使わない）。絵の部品は js/art.js の A ---- */
  E.rr = function (c, x, y, w, h, r) { r = Math.max(0, Math.min(r, w / 2, h / 2)); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
  E.clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  // 爆弾：鉄の玉＋赤い警告の輪。大きさは r（当たり判定）に合わせる
  E.drawBomb = function (c, x, y, r, t) {
    var k = 0.5 + 0.5 * Math.sin((t || 0) * 12); A.glow(c, x, y, r * 2.1, '#ff3b2e', 0.35 + 0.3 * k);
    A.stamp(c, A.spr('bomb', 84, 84, function (b) { // r = 20 で描いておく
      b.strokeStyle = '#8a6a3c'; b.lineWidth = 3.4; b.lineCap = 'round'; b.beginPath(); b.moveTo(4, -21); b.quadraticCurveTo(8, -33, 15, -30); b.stroke(); b.strokeStyle = '#e2c48c'; b.lineWidth = 1.3; b.setLineDash([2, 2.4]); b.stroke(); b.setLineDash([]);
      A.ball(b, 0, 0, 20, '#3a4150', 'metal'); b.fillStyle = 'rgba(20,24,34,.45)'; b.beginPath(); b.arc(0, 0, 20, 0, 6.283); b.fill();
      b.fillStyle = 'rgba(255,255,255,.75)'; b.beginPath(); b.ellipse(-7.5, -8.5, 4.6, 2.6, -0.7, 0, 6.283); b.fill();
      A.block(b, -5.5, -25, 11, 7, 2, '#7d8794', 'metal'); b.strokeStyle = '#ff4335'; b.lineWidth = 2.6; b.beginPath(); b.arc(0, 0, 19.5, 0, 6.283); b.stroke();
      b.strokeStyle = '#ff6a5c'; b.lineWidth = 3.4; b.beginPath(); b.moveTo(-5, -1); b.lineTo(5, 9); b.moveTo(5, -1); b.lineTo(-5, 9); b.stroke();
    }), x, y, r / 20);
    A.glow(c, x + r * 0.75, y - r * 1.5, r * (0.55 + 0.25 * Math.sin((t || 0) * 30)), '#ffc23d', 1); c.fillStyle = '#fff6d0'; c.beginPath(); c.arc(x + r * 0.75, y - r * 1.5, r * 0.13, 0, 6.283); c.fill();
  };
  E.starPath = function (c, x, y, r) {
    c.beginPath();
    for (var i = 0; i < 10; i++) { var a = i * Math.PI / 5 - Math.PI / 2, rr = i % 2 ? r * 0.45 : r; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    c.closePath();
  };
  // 星：10面にカットした金属の星（色ごとに1回だけ描く）
  E.drawStar = function (c, x, y, r, color) {
    color = color || '#ffd43b';
    A.stamp(c, A.spr('star' + color, 64, 64, function (k) {
      var b = A.hex(color), R = 24, p = [], i; for (i = 0; i < 10; i++) { var a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? R * 0.47 : R; p.push([Math.cos(a) * q, Math.sin(a) * q]); }
      k.lineJoin = 'round'; k.strokeStyle = 'rgba(20,30,45,.28)'; k.lineWidth = 5; E.starPath(k, 1.2, 2, R); k.stroke(); k.strokeStyle = A.css(A.mul(b, 0.5)); k.lineWidth = 4; E.starPath(k, 0, 0, R); k.stroke();
      for (i = 0; i < 10; i++) { var n = p[(i + 1) % 10], m = Math.atan2(p[i][1] + n[1], p[i][0] + n[0]), l = 0.5 - 0.5 * Math.cos(m - 0.75) ; k.fillStyle = A.css(A.mix(A.mul(b, 0.78 + 0.3 * l), [255, 255, 255], l * 0.55 * (i % 2 ? 1 : 0.55))); k.strokeStyle = k.fillStyle; k.lineWidth = 0.6; k.beginPath(); k.moveTo(0, 0); k.lineTo(p[i][0], p[i][1]); k.lineTo(n[0], n[1]); k.closePath(); k.fill(); k.stroke(); }
    }), x, y, r / 24);
  };
  // on=false は「なくなった分」。帯の明るさに合わせて灰色で出す
  E.drawHeart = function (c, x, y, s, on) {
    A.stamp(c, A.spr('heart' + (on ? 1 : lightHud() ? 2 : 0), 64, 56, function (k) {
      function path(d) { k.save(); k.translate(0, d || 0); k.scale(2, 2); k.beginPath(); k.moveTo(0, 6); k.bezierCurveTo(-12, -2, -10, -12, -4, -11); k.bezierCurveTo(-1, -10.5, 0, -8, 0, -7); k.bezierCurveTo(0, -8, 1, -10.5, 4, -11); k.bezierCurveTo(10, -12, 12, -2, 0, 6); k.closePath(); k.restore(); }
      k.translate(0, 4); if (!on) { path(); k.fillStyle = lightHud() ? 'rgba(40,60,80,.2)' : 'rgba(255,255,255,.24)'; k.fill(); return; }
      path(1.6); k.fillStyle = '#8f1230'; k.fill(); path(); var g = k.createRadialGradient(-7, -14, 2, 0, -6, 24); g.addColorStop(0, '#ff9aa8'); g.addColorStop(0.4, '#f7405f'); g.addColorStop(1, '#c21a3f'); k.fillStyle = g; k.fill();
      k.fillStyle = 'rgba(255,255,255,.75)'; k.beginPath(); k.ellipse(-9, -15, 4.2, 2.6, -0.6, 0, 6.283); k.fill();
    }), x, y - 2 * s / 20, s / 40);
  };
  E.drawHearts = function (c, right, y, n, max) { for (var i = 0; i < max; i++) E.drawHeart(c, right - 10 - (max - 1 - i) * 24, y, 19, i < n); };
  // 画面下の操作エリア（指でバーを隠さないため、バーより下をなぞって操作する）
  E.drawTouchZone = function (c, top, active) {
    var W = E.W, H = E.H, g = c.createLinearGradient(0, top, 0, H);
    g.addColorStop(0, 'rgba(22,38,58,.62)'); g.addColorStop(1, 'rgba(12,22,38,.8)'); c.fillStyle = g; c.fillRect(0, top, W, H - top);
    c.fillStyle = 'rgba(255,255,255,.28)'; c.fillRect(0, top, W, 1.5); c.fillStyle = 'rgba(255,255,255,.09)'; for (var i = 0; i < 9; i++) for (var j = 0; j < 2; j++) { c.beginPath(); c.arc(W / 2 - 160 + i * 40, top + 62 + j * 16, 2.4, 0, 6.283); c.fill(); }
    c.fillStyle = 'rgba(255,255,255,' + (active ? 0.4 : 0.72) + ')'; c.font = '700 15px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(E.T({ ja: '◀  ここを指でなぞって操作  ▶', en: '◀  Slide here to move  ▶' }), W / 2, top + 34);
    if (E.down && E.py > top) A.glow(c, E.px, E.py, 38, '#ffffff', 0.35);
  };
  E.drawDots = function (c, right, y, n, max, color) {
    for (var i = 0; i < max; i++) { var x = right - 8 - (max - 1 - i) * 22; if (i < n) A.stamp(c, A.spr('dot' + (color || '#ffd166'), 20, 20, function (k) { A.ball(k, 0, 0, 7.4, color || '#ffd166'); }), x, y); else { c.fillStyle = lightHud() ? 'rgba(40,60,80,.2)' : 'rgba(255,255,255,.24)'; c.beginPath(); c.arc(x, y, 7, 0, 6.283); c.fill(); } }
  };

  /* ---- エフェクト ---- */
  E.burst = function (x, y, color, n, sp, size, grav) {
    n = n || 14; sp = sp || 260;
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, v = sp * (0.3 + Math.random() * 0.9);
      E.parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: E.rnd(0.4, 0.9), max: 0.9, c: color, s: (size || 4) * E.rnd(0.6, 1.4), g: grav === undefined ? 1 : grav });
    }
    if (E.parts.length > 1400) E.parts.splice(0, E.parts.length - 1400);
  };
  // 紙ふぶき（ステージクリア用）
  E.confetti = function (n) {
    for (var i = 0; i < n; i++) {
      E.parts.push({ x: E.rnd(0, W), y: E.rnd(-80, -5), vx: E.rnd(-60, 60), vy: E.rnd(60, 260), life: E.rnd(1.8, 2.8), max: 2.8,
        c: E.hsl(E.irnd(0, 360), 95, 62), s: E.rnd(3, 6), g: 0.15, sq: true, rot: E.rnd(0, 6), vr: E.rnd(-10, 10) });
    }
  };
  // 花火
  E.firework = function (x, y) {
    var h = E.irnd(0, 360); E.burst(x, y, E.hsl(h, 100, 65), 40, 340, 3.5, 0.35); E.burst(x, y, '#fff', 12, 160, 2.5, 0.35); E.ring(x, y, E.hsl(h, 100, 75), 90);
    E.sfx(E.rnd(120, 180), 0.3, 'sawtooth', 0.03, 0.3);
  };
  E.ring = function (x, y, color, r) { E.rings.push({ x: x, y: y, r: 4, max: r || 60, c: color, life: 1 }); };
  E.text = function (x, y, s, color, size) { E.texts.push({ x: x, y: y, s: s, c: color || '#fff', size: size || 22, life: 0.9 }); };
  E.shake = function (a) { E.shakeAmt = Math.max(E.shakeAmt, a); };
  E.flash = function (c, a) { E.flashC = c || '#fff'; E.flashA = a || 0.35; };
  // quiet=true は走行距離など細かく増える点数用（数字だけ更新して弾ませない）
  E.addScore = function (n, quiet) { E.score += n; $score.textContent = E.score.toLocaleString(); if (!quiet) bump($score); };
  var bumpAt = 0;
  function bump(el) { var now = performance.now(); if (now - bumpAt < 260) return; bumpAt = now; el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }

  function stepFx(dt) {
    for (var i = E.parts.length - 1; i >= 0; i--) {
      var p = E.parts[i]; p.life -= dt; if (p.life <= 0) { E.parts.splice(i, 1); continue; }
      var drag = p.sq ? 0.99 : 0.96;
      p.vx *= drag; p.vy = p.vy * drag + 420 * p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.sq) { p.rot += p.vr * dt; p.vx += Math.sin(E.t * 3 + p.y * 0.02) * 30 * dt; }
    }
    for (i = E.rings.length - 1; i >= 0; i--) { var r = E.rings[i]; r.life -= dt * 2.5; r.r += (r.max - r.r) * Math.min(1, dt * 10); if (r.life <= 0) E.rings.splice(i, 1); }
    for (i = E.texts.length - 1; i >= 0; i--) { var t = E.texts[i]; t.life -= dt; t.y -= 50 * dt; if (t.life <= 0) E.texts.splice(i, 1); }
    E.shakeAmt *= Math.pow(0.002, dt); if (E.shakeAmt < 0.3) E.shakeAmt = 0;
    E.flashA = Math.max(0, E.flashA - dt * 1.8);
  }
  function drawFx(c) {
    // 暗い画面（look.add）では光を足し、明るい画面では色をそのまま重ねて明るい点をつける
    var add = G.look && G.look.add; if (add) c.globalCompositeOperation = 'lighter';
    E.parts.forEach(function (p) { if (p.sq) return; c.globalAlpha = Math.min(1, p.life / p.max * 1.6); c.fillStyle = p.c; c.beginPath(); c.arc(p.x, p.y, p.s, 0, 6.283); c.fill(); if (!add && p.s > 2.4) { c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.arc(p.x - p.s * 0.3, p.y - p.s * 0.3, p.s * 0.34, 0, 6.283); c.fill(); } });
    c.globalCompositeOperation = 'source-over';
    // 紙ふぶき：ひらひら回って、表と裏で明るさが変わる
    E.parts.forEach(function (p) { if (!p.sq) return; var f = Math.cos(p.rot * 1.7); c.globalAlpha = Math.min(1, p.life); c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.fillStyle = p.c; c.fillRect(-p.s, -p.s * 0.6 * f, p.s * 2, p.s * 1.2 * f); c.fillStyle = f > 0 ? 'rgba(255,255,255,.22)' : 'rgba(0,20,40,.22)'; c.fillRect(-p.s, -p.s * 0.6 * f, p.s * 2, p.s * 1.2 * f); c.restore(); });
    E.rings.forEach(function (r) { c.globalAlpha = Math.max(0, r.life); c.strokeStyle = r.c; c.lineWidth = 4 * r.life + 1; c.beginPath(); c.arc(r.x, r.y, r.r, 0, 6.283); c.stroke(); });
    c.textAlign = 'center'; c.textBaseline = 'middle';
    E.texts.forEach(function (t) { c.globalAlpha = Math.min(1, t.life * 2); c.font = '900 ' + t.size + 'px system-ui, sans-serif'; c.lineWidth = 5; c.lineJoin = 'round'; c.strokeStyle = 'rgba(18,32,50,.72)'; c.strokeText(t.s, t.x, t.y); c.fillStyle = t.c; c.fillText(t.s, t.x, t.y); });
    c.globalAlpha = 1;
  }

  /* ---- 上部のHUD：ステージ・ロードマップ・進み具合 ---- */
  function lightHud() { return !!(G && G.look && G.look.hud === 'light'); }
  // 白い地の上の文字色：明るい色は、色みを残したまま読める濃さまで暗くする
  var inks = {};
  function ink(color) { color = color || '#fff'; if (color === '#fff' || color === '#ffffff') return '#1b2a38'; if (color[0] !== '#') return color; if (inks[color]) return inks[color]; var b = A.hex(color), l = (b[0] * 0.3 + b[1] * 0.59 + b[2] * 0.11) / 255; return inks[color] = l > 0.38 ? A.css(A.mul(b, 0.38 / l)) : color; }
  var paper = false; // 白い地（明るい帯・お知らせのカード）に書いている間は true：ふちどりなしの濃い文字にする
  E.label = function (c, s, x, y, size, color, align, weight) { c.font = (weight || 800) + ' ' + size + 'px system-ui, sans-serif'; c.textAlign = align || 'center'; c.textBaseline = 'middle'; c.fillStyle = color || '#1b2a38'; c.fillText(s, x, y); };
  function outlined(c, s, x, y, size, color, align) {
    if (paper) return E.label(c, s, x, y, size, ink(color), align, 900);
    c.font = '900 ' + size + 'px system-ui, sans-serif'; c.textAlign = align || 'center'; c.textBaseline = 'middle';
    c.lineWidth = Math.max(3, size / 6); c.strokeStyle = 'rgba(18,32,50,.78)'; c.lineJoin = 'round'; c.strokeText(s, x, y); c.fillStyle = color || '#fff'; c.fillText(s, x, y);
  }
  E.outlined = outlined;
  var NAV = [{ x: 178, d: -1 }, { x: 222, d: 1 }];
  function navHit(x, y) { if (G.endless || y > 44 || ['play', 'intro', 'clear'].indexOf(E.state) < 0) return 0; for (var i = 0; i < NAV.length; i++) if (Math.abs(x - NAV[i].x) < 20) return NAV[i].d; return 0; }
  // ステージを移動する（ライフや得点はそのまま）
  E.jumpStage = function (n) {
    if (n < 1 || n > G.STAGES) return;
    starSoundT.forEach(clearTimeout); starSoundT = [];
    E.parts = []; E.texts = []; E.rings = []; E.shakeAmt = 0; E.flashA = 0;
    E.stage = n; beginStage();
  };
  // 帯の地：light＝白い板、ふつう＝下の絵がすける紺（上から物が出てくるゲームで、見える範囲を変えないため）
  function hudBack(c) {
    if (lightHud()) { c.fillStyle = 'rgba(250,252,253,.95)'; c.fillRect(0, 0, W, HUD_H); c.fillStyle = 'rgba(20,40,60,.2)'; c.fillRect(0, HUD_H - 1, W, 1.5); var sh = c.createLinearGradient(0, HUD_H, 0, HUD_H + 8); sh.addColorStop(0, 'rgba(20,40,60,.2)'); sh.addColorStop(1, 'rgba(20,40,60,0)'); c.fillStyle = sh; c.fillRect(0, HUD_H, W, 8); return; }
    var g = c.createLinearGradient(0, 0, 0, HUD_H); g.addColorStop(0, 'rgba(10,22,42,.66)'); g.addColorStop(1, 'rgba(10,22,42,.3)'); c.fillStyle = g; c.fillRect(0, 0, W, HUD_H); c.fillStyle = 'rgba(255,255,255,.2)'; c.fillRect(0, HUD_H - 1, W, 1);
  }
  function drawHud(c) {
    hudBack(c); paper = lightHud();
    if (G.endless) { if (G.drawHud) G.drawHud(c, E); paper = false; return; } // ステージ制でないゲーム：中身はゲームにまかせる
    var L = paper, N = G.STAGES, st = E.stage, pr = G.progress ? G.progress(E) : { v: 0, text: '' }, off = L ? 'rgba(40,62,84,.2)' : 'rgba(255,255,255,.24)', col = L ? '#1b2a38' : '#fff';
    // 1段目：ステージ番号と右側（ライフなど）
    c.font = '900 19px system-ui, sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = col;
    c.fillText('STAGE ' + st, 14, 22); var w = c.measureText('STAGE ' + st).width;
    c.font = '700 13px system-ui, sans-serif'; c.fillStyle = L ? 'rgba(27,42,56,.62)' : 'rgba(255,255,255,.7)'; c.fillText('/ ' + N, 20 + w, 23);
    if (G.hudRight) { c.save(); G.hudRight(c, E, W - 12, 22); c.restore(); }
    // 開発中の便利機能：前・次のステージへ移動するボタン
    NAV.forEach(function (n) {
      var on = n.d < 0 ? st > 1 : st < N; c.fillStyle = on ? (L ? '#2f7de1' : 'rgba(255,255,255,.26)') : (L ? 'rgba(40,62,84,.12)' : 'rgba(255,255,255,.08)');
      c.beginPath(); c.arc(n.x, 22, 14, 0, 6.283); c.fill();
      c.fillStyle = on ? '#fff' : L ? 'rgba(40,62,84,.3)' : 'rgba(255,255,255,.3)'; c.beginPath();
      if (n.d < 0) { c.moveTo(n.x + 5, 14); c.lineTo(n.x - 6, 22); c.lineTo(n.x + 5, 30); } else { c.moveTo(n.x - 5, 14); c.lineTo(n.x + 6, 22); c.lineTo(n.x - 5, 30); }
      c.fill();
    });
    // 2段目：ロードマップ（全ステージの道のり）
    var x0 = N > 1 ? 22 : W / 2, x1 = W - 26, y = 50, step = N > 1 ? (x1 - x0) / (N - 1) : 0, i;
    if (N > 1) { c.lineCap = 'round'; c.lineWidth = 6; c.strokeStyle = off; c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke(); var gone = x0 + (st - 1 + (st < N ? Math.max(0, Math.min(1, pr.v)) : 0)) * step; if (gone > x0) { c.strokeStyle = '#f5a623'; c.beginPath(); c.moveTo(x0, y); c.lineTo(gone, y); c.stroke(); c.strokeStyle = 'rgba(255,240,190,.75)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x0, y - 1.2); c.lineTo(gone, y - 1.2); c.stroke(); } c.lineCap = 'butt'; }
    for (i = 0; i < N; i++) {
      var x = x0 + i * step, n = i + 1, last = n === N;
      if (n < st || (n === st && E.state === 'clear')) { // クリア済み
        if (last) E.drawStar(c, x, y, 13); else { A.stamp(c, A.spr('pinDone', 24, 24, function (k) { A.ball(k, 0, 0, 7.6, '#f5a623'); k.strokeStyle = '#fff'; k.lineWidth = 2.2; k.lineCap = 'round'; k.lineJoin = 'round'; k.beginPath(); k.moveTo(-3.2, 0.2); k.lineTo(-0.7, 2.9); k.lineTo(3.6, -2.6); k.stroke(); }), x, y); }
      } else if (n === st) { // いまここ
        A.glow(c, x, y, 17 * (1 + 0.16 * Math.sin(E.t * 6)), '#18b57c', L ? 0.75 : 0.9);
        if (last) E.drawStar(c, x, y, 12, '#7ef0c6'); else A.stamp(c, A.spr('pinHere', 24, 24, function (k) { k.fillStyle = '#fff'; k.beginPath(); k.arc(0, 0, 9.4, 0, 6.283); k.fill(); A.ball(k, 0, 0, 7.4, '#18b57c'); }), x, y);
      } else { // これから
        if (last) { c.save(); c.globalAlpha = 0.6; E.drawStar(c, x, y, 12, '#b7a36a'); c.restore(); }
        else { c.fillStyle = L ? '#b9c6d1' : 'rgba(255,255,255,.42)'; c.beginPath(); c.arc(x, y, 5, 0, 6.283); c.fill(); }
      }
    }
    // 3段目：このステージの進み具合と「あと○○」
    var bw = W - 160, v = Math.max(0, Math.min(1, pr.v)), full = v >= 1;
    c.fillStyle = off; E.rr(c, 14, 74, bw, 12, 6); c.fill();
    if (v > 0.004) { var bg = c.createLinearGradient(0, 74, 0, 86); bg.addColorStop(0, full ? '#5fe0ab' : '#ffc94d'); bg.addColorStop(1, full ? '#14a06c' : '#f08a1d'); c.save(); E.rr(c, 14, 74, bw, 12, 6); c.clip(); c.fillStyle = bg; E.rr(c, 8, 74, 6 + bw * v, 12, 6); c.fill(); c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(14, 76, Math.max(0, bw * v - 4), 2.4); c.restore(); }
    c.font = '800 14px system-ui, sans-serif'; c.textAlign = 'right'; c.textBaseline = 'middle'; c.fillStyle = full ? (L ? '#0b7a52' : '#7ef0c6') : col; c.fillText(pr.text, W - 12, 80); paper = false;
  }

  /* ---- ステージの告知・クリア演出 ---- */
  // 告知の札：角の丸い白い板
  function plate(c, y, h) { c.save(); c.fillStyle = 'rgba(15,28,45,.3)'; E.rr(c, 12, y + 5, W - 24, h, 18); c.fill(); c.fillStyle = 'rgba(252,253,254,.95)'; E.rr(c, 12, y, W - 24, h, 18); c.fill(); c.strokeStyle = 'rgba(30,60,90,.16)'; c.lineWidth = 1.5; c.stroke(); c.restore(); }
  // 板からはみ出す長い文は、入る大きさまで字を小さくする
  function fitText(c, s, x, y, size, color, align, max) { c.font = '900 ' + size + 'px system-ui, sans-serif'; var w = c.measureText(s).width; E.label(c, s, x, y, w > max ? size * max / w : size, color, align, 900); }
  function drawBanner(c) {
    var k, a;
    if (E.state === 'intro') {
      k = 1 - E.phaseT / E.phaseMax; a = E.waitTap ? 1 : Math.min(1, E.phaseT * 4);
      var notes = G.newItems ? G.newItems(E) : [], nn = notes.length; c.globalAlpha = a; plate(c, H / 2 - 66, 128 + nn * 38 + (nn ? 8 : 0) + (E.waitTap ? (G.startButton ? 66 : 44) : 0));
      var sc = k < 0.15 ? 0.6 + k / 0.15 * 0.4 : 1; c.save(); c.translate(W / 2, H / 2 - 22); c.scale(sc, sc);
      var fin = E.stage === G.STAGES && G.STAGES > 1;
      if (G.endless) E.label(c, E.T(G.name), 0, 0, 36, '#c56a00', 'center', 900);
      else fitText(c, (fin ? 'FINAL ' : '') + 'STAGE ' + E.stage, 0, 0, 44, fin ? '#c56a00' : '#1c5f8a', 'center', W - 60);
      c.restore(); c.globalAlpha = a;
      if (G.goalText) fitText(c, G.goalText(E), W / 2, H / 2 + 30, 20, '#0b7a52', 'center', W - 48);
      // 新しく登場するもの（任意）：[{ icon: function (c, x, y) {...}, text: '...' }]
      notes.forEach(function (n, i) {
        var yy = H / 2 + 78 + i * 38;
        c.fillStyle = n.tag ? n.tag.color : '#dfeaf1'; c.globalAlpha = a * (n.tag ? 0.2 : 1); E.rr(c, 24, yy - 17, W - 48, 34, 9); c.fill(); c.globalAlpha = a;
        if (n.tag) { // 種類のラベル（例：よける＝赤、とる＝緑）。色つきの枠と札で見分けやすくする
          c.fillStyle = n.tag.color; c.fillRect(30, yy - 17, 5, 34); E.rr(c, 40, yy - 11, 46, 22, 11); c.fill(); E.label(c, E.T(n.tag.text), 63, yy, 13, '#fff', 'center', 900);
        } else { c.fillStyle = '#d6336c'; E.rr(c, 38, yy - 10, 48, 20, 10); c.fill(); E.label(c, 'NEW!', 62, yy + 0.5, 12, '#fff', 'center', 900); }
        if (n.icon) { c.save(); n.icon(c, 104, yy); c.restore(); c.globalAlpha = a; }
        fitText(c, n.text, 126, yy, 15, '#1b2a38', 'left', W - 30 - 126);
      });
      // 説明があるステージは、読み終わってタップするまで始めない
      if (E.waitTap && G.startButton) { // スタートボタン（ボタン以外をタップしても始まらない）
        var bb = startBtn(nn), on = introReady(); c.globalAlpha = on ? 1 : 0.4;
        c.fillStyle = '#a45a00'; E.rr(c, bb.x, bb.y + 3, bb.w, bb.h, 24); c.fill(); var bg = c.createLinearGradient(0, bb.y, 0, bb.y + bb.h); bg.addColorStop(0, '#ffd35c'); bg.addColorStop(1, '#f7a01d'); c.fillStyle = bg; E.rr(c, bb.x, bb.y, bb.w, bb.h, 24); c.fill();
        E.label(c, E.T({ ja: 'スタート ▶', en: 'START ▶' }), W / 2, bb.y + bb.h / 2 + 1, 22, '#3b2a00', 'center', 900);
      } else if (E.waitTap && introReady()) { c.globalAlpha = 0.8 + 0.2 * Math.sin(E.t * 5); E.label(c, E.T({ ja: 'タップでスタート ▶', en: 'Tap to start ▶' }), W / 2, H / 2 + 86 + nn * 38, 20, '#c56a00', 'center', 900); }
      c.globalAlpha = 1;
    } else if (E.state === 'clear') {
      k = 1 - E.phaseT / E.phaseMax; plate(c, H / 2 - 104, 208);
      var pop = k < 0.12 ? 0.3 + k / 0.12 * 0.9 : k < 0.2 ? 1.2 - (k - 0.12) / 0.08 * 0.2 : 1, title = E.stage === G.STAGES ? 'ALL CLEAR!!' : 'STAGE CLEAR!';
      c.save(); c.translate(W / 2, H / 2 - 54); c.scale(pop, pop); c.rotate(Math.sin(E.t * 4) * 0.03);
      c.font = '900 46px system-ui, sans-serif'; var tw = c.measureText(title).width; if (tw > W - 56) c.scale((W - 56) / tw, (W - 56) / tw);
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 8; c.strokeStyle = '#8a4a00'; c.strokeText(title, 0, 1.5); var tg = c.createLinearGradient(0, -22, 0, 22); tg.addColorStop(0, '#ffe27a'); tg.addColorStop(0.55, '#ffc21f'); tg.addColorStop(1, '#f58a07'); c.fillStyle = tg; c.fillText(title, 0, 0); c.restore();
      if (k > 0.2) {
        var r = E.clearRating || 3;
        for (var i = 0; i < 3; i++) {
          var t = Math.min(1, (k - 0.2 - i * 0.1) / 0.1); if (t <= 0) continue;
          var s = 21 * (t < 1 ? 0.5 + t * 0.8 : 1); c.save(); c.globalAlpha = i < r ? 1 : 0.4;
          E.drawStar(c, W / 2 - 50 + i * 50, H / 2 + 5, s, i < r ? '#ffd43b' : '#9aa7b2'); c.restore();
        }
      }
      if (k > 0.45 && E.clearBonus) E.label(c, E.T({ ja: 'ボーナス ', en: 'BONUS ' }) + '+' + E.clearBonus.toLocaleString(), W / 2, H / 2 + 50, 22, '#1b2a38', 'center', 900);
      if (k > 0.6 && E.stage < G.STAGES) E.label(c, E.T({ ja: '次は STAGE ', en: 'NEXT: STAGE ' }) + (E.stage + 1) + ' ▶', W / 2, H / 2 + 82, 16, '#0b7a52', 'center', 900);
    }
  }
  function startBtn(nn) { return { x: W / 2 - 95, y: H / 2 + 70 + nn * 38, w: 190, h: 50 }; }
  function inStartBtn(x, y) { var b = startBtn(G.newItems ? G.newItems(E).length : 0); return x > b.x - 10 && x < b.x + b.w + 10 && y > b.y - 10 && y < b.y + b.h + 10; }
  function introReady() { return E.phaseMax - E.phaseT >= 0.6; }
  function startFromIntro() { if (E.state !== 'intro' || !E.waitTap || !introReady()) return false; E.waitTap = false; E.state = 'play'; E.sfx(660, 0.1, 'square', 0.05, 1.5); return true; }
  var starSoundT = [];
  E.stageClear = function (bonus, rating) {
    if (E.state !== 'play') return;
    var fin = E.stage === G.STAGES;
    E.state = 'clear'; E.phaseMax = E.phaseT = fin ? 2.8 : 2.3;
    E.clearBonus = bonus || 0; E.clearRating = Math.max(1, Math.min(3, rating || 3));
    if (bonus) E.addScore(bonus);
    saveStage(E.stage);
    E.fanfare(fin); E.flash('#fff6c0', 0.5); E.shake(9); E.confetti(fin ? 260 : 150);
    starSoundT.forEach(clearTimeout); starSoundT = [];
    for (var i = 0; i < E.clearRating; i++) (function (i) { starSoundT.push(setTimeout(function () { E.sfx(880 + i * 220, 0.18, 'triangle', 0.07, 1.5); }, (0.2 + i * 0.1) * E.phaseMax * 1000 + 120)); })(i);
  };
  function beginStage() { E.death = null; G.setupStage(E); E.state = 'intro'; E.waitTap = !!(G.tapStart || (G.newItems && G.newItems(E).length)); E.phaseMax = E.phaseT = E.waitTap ? 1 : 1.4; E.sfx(392, 0.12, 'square', 0.05); E.sfx(523, 0.22, 'square', 0.05, 0, 0.13); }

  /* ---- 画面・UI ---- */
  var cv, ctx, ov, $score, $best, G, last = 0, scale = 1, dpr = 1;
  function best() { var v = localStorage.getItem('pika-best-' + G.id); return v === null ? 0 : Number(v); }
  function bestStage() { var v = localStorage.getItem('pika-stage-' + G.id); return v === null ? 0 : Number(v); }
  function saveStage(n) { if (n > bestStage()) localStorage.setItem('pika-stage-' + G.id, String(n)); }
  function fit() {
    var box = cv.parentNode.getBoundingClientRect();
    scale = Math.min(box.width / W, box.height / H);
    dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.style.width = W * scale + 'px'; cv.style.height = H * scale + 'px';
    cv.width = Math.round(W * scale * dpr); cv.height = Math.round(H * scale * dpr);
  }
  function pt(e) { var r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; }
  E.down = false; E.px = W / 2; E.py = H / 2;

  function stageLine() {
    var bs = bestStage();
    if (bs >= G.STAGES) return E.T({ ja: '🏆 全ステージクリア済み', en: '🏆 All stages cleared' });
    return bs ? E.T({ ja: 'クリア済み STAGE ', en: 'Cleared up to STAGE ' }) + bs + ' / ' + G.STAGES : '';
  }
  function showOverlay(kind) {
    var b = best(), h = '';
    if (kind === 'title') {
      var sl = stageLine();
      h = '<div class="ov-emoji">' + G.emoji + '</div><h1>' + E.T(G.name) + '</h1><p class="howto">' + E.T(G.howto) + '</p>' +
        (G.endless ? '' : '<p class="ov-stages">' + E.T({ ja: '全' + G.STAGES + 'ステージ', en: G.STAGES + ' stages' }) + '</p>') +
        '<p class="ov-best">' + E.T({ ja: 'ベスト', en: 'BEST' }) + ' ' + b.toLocaleString() + (sl && !G.endless ? '<br>' + sl : '') + '</p>';
    } else {
      var win = kind === 'win';
      h = (win ? '<div class="ov-emoji">🏆</div><h1 class="ov-win">' + E.T({ ja: '全ステージクリア！', en: 'ALL CLEAR!' }) + '</h1>'
               : '<p class="ov-label">' + E.T({ ja: 'ゲームオーバー', en: 'GAME OVER' }) + '</p>' +
                 (G.endless ? (G.overText ? '<p class="ov-reach">' + E.T(G.overText(E)) + '</p>' : '') : '<p class="ov-reach">' + E.T({ ja: 'STAGE ' + E.stage + ' / ' + G.STAGES + ' まで到達', en: 'Reached STAGE ' + E.stage + ' / ' + G.STAGES }) + '</p>')) +
        '<p class="ov-label">' + E.T({ ja: 'スコア', en: 'SCORE' }) + '</p><p class="ov-score">' + E.score.toLocaleString() + '</p>' +
        (E._newBest ? '<p class="ov-new">' + E.T({ ja: 'ベスト記録更新！', en: 'NEW BEST!' }) + '</p>' : '') +
        '<p class="ov-best">' + E.T({ ja: 'ベスト', en: 'BEST' }) + ' ' + b.toLocaleString() + '</p>';
    }
    var hasCont = kind === 'over' && !G.endless;
    if (hasCont) h += '<button class="ov-btn ov-cont" type="button">' + E.T({ ja: 'STAGE ' + E.stage + ' から続ける', en: 'Continue from STAGE ' + E.stage }) + '</button>';
    h += '<button class="ov-btn' + (hasCont ? ' ov-sub' : '') + '" type="button">' + E.T(kind === 'title' ? { ja: 'あそぶ', en: 'PLAY' } : G.endless ? { ja: 'もう一度', en: 'PLAY AGAIN' } : { ja: '最初から', en: 'START OVER' }) + '</button>';
    if (kind !== 'title') h += '<a class="ov-link" href="../">' + E.T({ ja: 'ほかのゲームで遊ぶ', en: 'Play other games' }) + '</a>';
    ov.innerHTML = h; ov.hidden = false; ov.className = kind === 'win' ? 'win' : '';
    var btns = ov.querySelectorAll('.ov-btn');
    btns[btns.length - 1].addEventListener('click', start);
    if (hasCont) btns[0].addEventListener('click', cont);
  }
  function start() {
    audio(); ov.hidden = true; E.score = 0; $score.textContent = '0';
    E.parts = []; E.texts = []; E.rings = []; E.shakeAmt = 0; E.flashA = 0; E._newBest = false; E.stage = 1;
    G.init(E); beginStage();
  }
  // ゲームオーバーのあと、ライフを戻して同じステージからやり直す（得点はそのまま）
  function cont() {
    audio(); ov.hidden = true; E.parts = []; E.texts = []; E.rings = []; E.shakeAmt = 0; E.flashA = 0; E._newBest = false;
    var st = E.stage; G.init(E); E.stage = st; beginStage();
  }
  function finish(win) {
    if (E.score > best()) { localStorage.setItem('pika-best-' + G.id, String(E.score)); E._newBest = true; $best.textContent = E.score.toLocaleString(); }
    E.state = win ? 'won' : 'over'; showOverlay(win ? 'win' : 'over');
  }
  /* ---- 共通のやられ演出（約1.5秒。くどくならない長さ）----
     一瞬止まる → やられた所が点滅して周りが暗くなる → はじけて破片が飛ぶ → ゲームオーバー。
     E.die({ x, y, color, soft }) をゲームから呼ぶ。soft=true は爆発させず、しぼんで消える（爆発が似合わない失敗用）。
     はじけた後は E.death.blown が true になるので、ゲーム側はやられたもの（自機など）を描かないようにする。 */
  E.die = function (o) {
    if (E.state !== 'play') return;
    o = o || {}; E.state = 'dying';
    E.death = { t: 0, x: o.x == null ? W / 2 : o.x, y: o.y == null ? H / 2 : o.y, c: o.color || '#ff6b6b', soft: !!o.soft, blown: false, debris: [], pops: 0.2, over: false };
    E.flash('#fff', 0.22); E.shake(5); E.sfx(o.soft ? 520 : 760, 0.55, o.soft ? 'triangle' : 'sawtooth', 0.05, 0.25);
  };
  function stepDeath(dt) {
    var d = E.death; if (!d) return; d.t += dt;
    if (!d.blown) {
      d.pops -= dt;
      if (d.t > 0.18 && d.pops <= 0 && !d.soft) { d.pops = 0.13; E.burst(d.x + E.rnd(-14, 14), d.y + E.rnd(-14, 14), E.pick(['#ffd43b', '#ff922b', '#fff']), 8, 170, 3); E.sfx(E.rnd(140, 260), 0.1, 'square', 0.04, 0.4); E.shake(2); }
      if (d.t > 0.7) {
        d.blown = true;
        if (d.soft) { E.ring(d.x, d.y, d.c, 70); E.burst(d.x, d.y, d.c, 18, 160, 3, 0.3); E.sfx(300, 0.45, 'sine', 0.06, 0.4); }
        else {
          E.boom(0.4); E.shake(14); E.flash('#ffe8cc', 0.4); E.ring(d.x, d.y, '#fff', 130); E.ring(d.x, d.y, d.c, 90); E.burst(d.x, d.y, '#ffd43b', 40, 460, 5); E.burst(d.x, d.y, d.c, 26, 340, 4);
          for (var i = 0; i < 7; i++) { var a = i / 7 * 6.283 + E.rnd(-0.3, 0.3), v = E.rnd(150, 300); d.debris.push({ x: d.x, y: d.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90, r: E.rnd(0, 6), vr: E.rnd(-10, 10), s: E.rnd(5, 9), c: i % 2 ? d.c : '#fff' }); }
        }
      }
    } else {
      d.debris.forEach(function (p) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 300 * dt; p.r += p.vr * dt; });
      if (d.t > 1.45 && !d.over) { d.over = true; finish(false); }
    }
  }
  function drawDeath(c) {
    var d = E.death; if (!d || E.state !== 'dying') return;
    var v = Math.min(0.5, d.t * 0.45), g = c.createRadialGradient(d.x, d.y, 50, d.x, d.y, 560); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(12,16,34,' + v + ')'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    if (!d.blown) { // やられた所が白く点滅しながら光が大きくなる（soft は小さくしぼむ）
      var r = d.soft ? 26 * (1 - d.t / 0.8) + 6 : 10 + d.t * 26; c.globalAlpha = (d.soft ? 0.45 : 0.6) * (0.6 + 0.4 * Math.sin(d.t * 40));
      A.glow(c, d.x, d.y, r * 1.9, d.soft ? d.c : '#ffffff', 1); c.fillStyle = d.soft ? d.c : '#fff'; c.beginPath(); c.arc(d.x, d.y, r, 0, 6.283); c.fill(); c.globalAlpha = 1;
    }
    d.debris.forEach(function (p) { c.save(); c.translate(p.x, p.y); c.rotate(p.r); c.fillStyle = p.c; c.beginPath(); c.moveTo(-p.s, p.s * 0.6); c.lineTo(p.s, p.s * 0.8); c.lineTo(0, -p.s); c.closePath(); c.fill(); c.restore(); });
  }
  // o.quiet：ゲーム側で自前のやられ演出をした後に呼ぶとき（爆発音などを重ねない）
  E.gameOver = function (o) {
    if (E.state !== 'play') return;
    E.state = 'dying'; if (!(o && o.quiet)) { E.boom(0.35); E.shake(14); E.flash('#ff4d4d', 0.4); }
    setTimeout(function () { finish(false); }, o && o.quiet ? 400 : 900);
  };

  function frame(ts) {
    var dt = Math.min(0.033, (ts - last) / 1000 || 0); last = ts;
    E.t += dt;
    if (E.state === 'play') G.update(dt, E);
    else if (E.state === 'intro') { E.phaseT = Math.max(0, E.phaseT - dt); if (G.introUpdate) G.introUpdate(dt, E); if (E.phaseT <= 0 && !E.waitTap) E.state = 'play'; }
    else if (E.state === 'clear') {
      E.phaseT -= dt;
      if (Math.random() < dt * 3) E.firework(E.rnd(60, W - 60), E.rnd(150, 400));
      if (E.phaseT <= 0) {
        if (E.stage >= G.STAGES) { E.confetti(200); finish(true); }
        else { E.stage++; beginStage(); }
      }
    } else if (E.state === 'won') { if (Math.random() < dt * 2.5) { E.confetti(14); E.firework(E.rnd(60, W - 60), E.rnd(120, 420)); } }
    else if (E.state === 'title' && G.idle) G.idle(dt, E);
    else if (E.state === 'dying') stepDeath(dt);
    stepFx(dt);
    ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
    if (E.shakeAmt) ctx.translate(E.rnd(-1, 1) * E.shakeAmt, E.rnd(-1, 1) * E.shakeAmt);
    G.draw(ctx, E);
    drawDeath(ctx);
    if (E.state !== 'title') drawHud(ctx);
    drawFx(ctx);
    drawBanner(ctx);
    if (E.flashA > 0) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = E.flashA; ctx.fillStyle = E.flashC; ctx.fillRect(0, 0, cv.width, cv.height); ctx.globalAlpha = 1; }
    requestAnimationFrame(frame);
  }

  E.run = function (game) {
    G = E.G = game;
    cv = document.getElementById('cv'); ctx = cv.getContext('2d'); ov = document.getElementById('ov');
    $score = document.getElementById('score'); $best = document.getElementById('best');
    $best.textContent = best().toLocaleString();
    var mb = document.getElementById('mute');
    function setMute() { mb.textContent = muted ? '🔇' : '🔊'; mb.setAttribute('aria-label', E.T(muted ? { ja: '音を出す', en: 'Sound on' } : { ja: '音を消す', en: 'Mute' })); }
    mb.addEventListener('click', function () { muted = !muted; localStorage.setItem('pika-mute', muted ? '1' : '0'); setMute(); });
    setMute();
    fit(); window.addEventListener('resize', fit);
    cv.addEventListener('pointerdown', function (e) { e.preventDefault(); var p = pt(e); E.down = true; E.px = p.x; E.py = p.y; try { cv.setPointerCapture(e.pointerId); } catch (x) {} var nv = navHit(p.x, p.y); if (nv) { E.skipUp = true; E.down = false; E.jumpStage(E.stage + nv); return; } if (E.state === 'intro') { if ((!G.startButton || inStartBtn(p.x, p.y)) && startFromIntro()) E.skipUp = true; return; } if (E.state === 'play' && G.onDown) G.onDown(p.x, p.y, E, e.pointerId); });
    cv.addEventListener('pointermove', function (e) { var p = pt(e); E.px = p.x; E.py = p.y; if ((E.state === 'play' || E.state === 'intro') && G.onMove) G.onMove(p.x, p.y, E, e.pointerType === 'mouse' && !E.down); });
    var up = function (e) { var p = pt(e); E.down = false; if (E.skipUp) { E.skipUp = false; return; } if (E.state === 'play' && G.onUp) G.onUp(p.x, p.y, E, e.pointerId); };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    E.keys = {};
    document.addEventListener('keydown', function (e) {
      if (E.state !== 'play') { if ((e.key === 'Enter' || (e.key === ' ' && !G.startButton)) && E.state === 'intro') { e.preventDefault(); startFromIntro(); return; } if ((e.key === 'Enter' || e.key === ' ') && !ov.hidden) { e.preventDefault(); if (E.state === 'over' && !G.endless) cont(); else start(); } return; }
      E.keys[e.key] = true; if (G.onKey) G.onKey(e.key, E, e);
      if (/^Arrow/.test(e.key) || e.key === ' ') e.preventDefault();
    });
    document.addEventListener('keyup', function (e) { E.keys[e.key] = false; if (E.state === 'play' && G.onKeyUp) G.onKeyUp(e.key, E); });
    if (G.setup) G.setup(E);
    showOverlay('title');
    requestAnimationFrame(frame);
  };
})();
