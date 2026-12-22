/* 試作10本用の共通エンジン（1面だけの考えるゲーム向け）
   画面の拡大縮小・入力・効果音・粒の演出・上の帯（目標／ヒント／やり直し／音）・結果画面を受け持つ。
   ゲーム側は E.run({ id, name, goal, howto[], tips[], accent, setup, init, update, draw, hud, onDown, onMove, onUp, onKey }) で登録し、
   達成したら E.win({ stars, lines })、失敗したら E.lose(理由) を呼ぶ。文言はすべて { ja, en }。 */
(function () {
  'use strict';
  var LANG = document.documentElement.lang === 'en' ? 'en' : 'ja';
  var W = 420, H = 720, HUD_H = 66;
  var E = window.E = {
    W: W, H: H, HUD_H: HUD_H, lang: LANG, t: 0, state: 'title', px: W / 2, py: H / 2, down: false, keys: {},
    parts: [], texts: [], rings: [], shakeAmt: 0, flashA: 0, flashC: '#fff', endT: 0,
    T: function (o) { return o == null ? '' : typeof o === 'string' ? o : (o[LANG] || o.ja); },
    rnd: function (a, b) { return a + Math.random() * (b - a); },
    irnd: function (a, b) { return Math.floor(a + Math.random() * (b - a + 1)); },
    pick: function (a) { return a[Math.floor(Math.random() * a.length)]; },
    clamp: function (v, a, b) { return v < a ? a : v > b ? b : v; },
    lerp: function (a, b, k) { return a + (b - a) * k; }
  };
  var FONT = 'system-ui, -apple-system, "Hiragino Sans", "Noto Sans JP", "Yu Gothic", sans-serif';
  E.FONT = FONT;

  /* ---- 効果音（合成） ---- */
  var ac = null, muted = localStorage.getItem('pika-mute') === '1';
  function audio() { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (ac && ac.state === 'suspended') ac.resume(); return ac; }
  E.sfx = function (freq, dur, type, vol, slide, delay) {
    if (muted || E.state === 'title') return; var a = audio(); if (!a) return;
    var o = a.createOscillator(), g = a.createGain(), t = a.currentTime + (delay || 0);
    o.type = type || 'triangle'; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t + dur);
    g.gain.setValueAtTime(0.0001, a.currentTime); g.gain.setValueAtTime(vol || 0.08, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(a.destination); o.start(a.currentTime); o.stop(t + dur + 0.02);
  };
  // 息・水・爆発などの「ざーっ」という音。cut＝こもり具合（低いほど低音）
  E.noise = function (dur, vol, cut, type) {
    if (muted || E.state === 'title') return; var a = audio(); if (!a) return;
    var n = Math.floor(a.sampleRate * dur), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 1.8);
    var s = a.createBufferSource(), g = a.createGain(), f = a.createBiquadFilter();
    f.type = type || 'lowpass'; f.frequency.value = cut || 900; s.buffer = b; g.gain.value = vol || 0.2;
    s.connect(f); f.connect(g); g.connect(a.destination); s.start();
  };
  E.boom = function (v) { E.noise(0.45, v || 0.3, 600); };
  E.pop = function (i) { E.sfx(440 * Math.pow(1.06, Math.min(i || 0, 30)), 0.1, 'triangle', 0.08, 1.5); };
  E.fanfare = function () { [523, 659, 784, 1046].forEach(function (f, i) { E.sfx(f, i === 3 ? 0.6 : 0.16, 'triangle', 0.09, 0, i * 0.12); E.sfx(f / 2, i === 3 ? 0.6 : 0.16, 'sine', 0.07, 0, i * 0.12); }); };

  /* ---- 演出 ---- */
  E.burst = function (x, y, color, n, sp, size, grav) {
    n = n || 14; sp = sp || 220;
    for (var i = 0; i < n; i++) { var a = Math.random() * 6.283, v = sp * (0.3 + Math.random() * 0.9); E.parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: E.rnd(0.4, 0.9), max: 0.9, c: color, s: (size || 4) * E.rnd(0.6, 1.4), g: grav === undefined ? 1 : grav }); }
    if (E.parts.length > 700) E.parts.splice(0, E.parts.length - 700);
  };
  // けむり・湯気・ほこり（ゆっくり広がって消える）
  E.puff = function (x, y, color, n, size, rise, spread) {
    for (var i = 0; i < (n || 6); i++) E.parts.push({ x: x + E.rnd(-1, 1) * (spread || 8), y: y + E.rnd(-1, 1) * (spread || 8) * 0.5, vx: E.rnd(-14, 14), vy: -(rise === undefined ? 30 : rise) * E.rnd(0.6, 1.3), life: E.rnd(0.7, 1.4), max: 1.4, c: color || '#fff', s: (size || 9) * E.rnd(0.7, 1.3), g: 0, puff: true });
    if (E.parts.length > 700) E.parts.splice(0, E.parts.length - 700);
  };
  E.confetti = function (n) { for (var i = 0; i < n; i++) E.parts.push({ x: E.rnd(0, W), y: E.rnd(-120, 40), vx: E.rnd(-50, 50), vy: E.rnd(40, 220), life: E.rnd(1.8, 3), max: 3, c: 'hsl(' + E.irnd(0, 360) + ',85%,60%)', s: E.rnd(3, 6), g: 0.12, sq: true, rot: E.rnd(0, 6), vr: E.rnd(-9, 9) }); };
  E.ring = function (x, y, color, r) { E.rings.push({ x: x, y: y, r: 4, max: r || 50, c: color, life: 1 }); };
  E.text = function (x, y, s, color, size, life) { E.texts.push({ x: E.clamp(x, 70, W - 70), y: y, s: E.T(s), c: color || '#fff', size: size || 20, life: life || 1.3 }); };
  E.shake = function (a) { E.shakeAmt = Math.max(E.shakeAmt, a); };
  E.flash = function (c, a) { E.flashC = c || '#fff'; E.flashA = a || 0.3; };
  function stepFx(dt) {
    var i;
    for (i = E.parts.length - 1; i >= 0; i--) {
      var p = E.parts[i]; p.life -= dt; if (p.life <= 0) { E.parts.splice(i, 1); continue; }
      var drag = Math.pow(p.sq ? 0.55 : 0.09, dt); p.vx *= drag; p.vy = p.vy * (p.puff ? Math.pow(0.5, dt) : drag) + 420 * p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.sq) p.rot += p.vr * dt;
    }
    for (i = E.rings.length - 1; i >= 0; i--) { var r = E.rings[i]; r.life -= dt * 2.2; r.r += (r.max - r.r) * Math.min(1, dt * 9); if (r.life <= 0) E.rings.splice(i, 1); }
    for (i = E.texts.length - 1; i >= 0; i--) { var t = E.texts[i]; t.life -= dt; t.y -= 26 * dt; if (t.life <= 0) E.texts.splice(i, 1); }
    E.shakeAmt *= Math.pow(0.002, dt); if (E.shakeAmt < 0.3) E.shakeAmt = 0; E.flashA = Math.max(0, E.flashA - dt * 1.5);
  }
  function drawFx(c) {
    E.parts.forEach(function (p) {
      var k = p.life / p.max; c.fillStyle = p.c;
      if (p.sq) { c.globalAlpha = Math.min(1, p.life); c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.fillRect(-p.s, -p.s * 0.5, p.s * 2, p.s); c.restore(); }
      else if (p.puff) { c.globalAlpha = 0.42 * Math.min(1, k * 1.5); c.beginPath(); c.arc(p.x, p.y, p.s * (1.9 - k), 0, 6.283); c.fill(); }
      else { c.globalAlpha = Math.min(1, k * 1.6); c.beginPath(); c.arc(p.x, p.y, p.s, 0, 6.283); c.fill(); }
    });
    E.rings.forEach(function (r) { c.globalAlpha = Math.max(0, r.life); c.strokeStyle = r.c; c.lineWidth = 4 * r.life + 1; c.beginPath(); c.arc(r.x, r.y, r.r, 0, 6.283); c.stroke(); });
    E.texts.forEach(function (t) { c.globalAlpha = Math.min(1, t.life * 2.5); E.outlined(c, t.s, t.x, t.y, t.size, t.c); });
    c.globalAlpha = 1;
  }
  E.outlined = function (c, s, x, y, size, color, align, edge) {
    c.font = '800 ' + size + 'px ' + FONT; c.textAlign = align || 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    c.lineWidth = Math.max(3, size / 5); c.strokeStyle = edge || 'rgba(20,30,45,.78)'; c.strokeText(s, x, y); c.fillStyle = color || '#fff'; c.fillText(s, x, y);
  };
  E.label = function (c, s, x, y, size, color, align, weight) { c.font = (weight || 700) + ' ' + size + 'px ' + FONT; c.textAlign = align || 'center'; c.textBaseline = 'middle'; c.fillStyle = color || '#1f2d3a'; c.fillText(E.T(s), x, y); };
  E.rr = function (c, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
  // 画面内のボタン。o: { on, off, color, sub, small }
  E.button = function (c, b, label, o) {
    o = o || {}; var dis = o.off, press = o.on, col = o.color || G.accent || '#2f7de1';
    c.save(); if (dis) c.globalAlpha = 0.45;
    c.fillStyle = 'rgba(15,25,40,.28)'; E.rr(c, b.x, b.y + 4, b.w, b.h, 13); c.fill();
    var dy = press ? 3 : 0, g = c.createLinearGradient(0, b.y, 0, b.y + b.h); g.addColorStop(0, E.tint(col, 0.18)); g.addColorStop(1, col);
    c.fillStyle = g; E.rr(c, b.x, b.y + dy, b.w, b.h, 13); c.fill(); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.5; c.stroke();
    var tx = b.x + b.w / 2, ty = b.y + dy + b.h / 2;
    if (o.icon) { o.icon(c, b.x + 24, ty); tx += 14; }
    if (o.sub) { E.label(c, label, tx, ty - 8, o.size || 16, o.ink || '#fff', 'center', 800); E.label(c, o.sub, tx, ty + 11, 11.5, o.ink || 'rgba(255,255,255,.92)', 'center', 700); }
    else E.label(c, label, tx, ty + 1, o.size || 16, o.ink || '#fff', 'center', 800);
    c.restore();
  };
  E.hit = function (b, x, y, m) { m = m || 0; return x >= b.x - m && x <= b.x + b.w + m && y >= b.y - m && y <= b.y + b.h + m; };
  E.tint = function (hex, k) { // k>0 明るく、k<0 暗く
    if (hex.length === 4) hex = '#' + hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3];
    var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255, t = k > 0 ? 255 : 0, a = Math.abs(k);
    return 'rgb(' + Math.round(r + (t - r) * a) + ',' + Math.round(g + (t - g) * a) + ',' + Math.round(b + (t - b) * a) + ')';
  };
  E.starPath = function (c, x, y, r) { c.beginPath(); for (var i = 0; i < 10; i++) { var a = i * Math.PI / 5 - Math.PI / 2, rr = i % 2 ? r * 0.45 : r; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath(); };
  E.meter = function (c, x, y, w, h, v, col, back) { c.fillStyle = back || 'rgba(30,45,60,.16)'; E.rr(c, x, y, w, h, h / 2); c.fill(); if (v > 0.01) { c.fillStyle = col; E.rr(c, x, y, Math.max(h, w * Math.min(1, v)), h, h / 2); c.fill(); } };

  /* ---- 上の帯 ---- */
  var B_HINT = { x: W - 122, y: 10, w: 38, h: 46 }, B_RE = { x: W - 82, y: 10, w: 38, h: 46 }, B_SND = { x: W - 42, y: 10, w: 38, h: 46 };
  E.HUD_BTNS = { hint: B_HINT, restart: B_RE, sound: B_SND };
  function drawHud(c) {
    c.fillStyle = 'rgba(250,252,253,.94)'; c.fillRect(0, 0, W, HUD_H); c.fillStyle = 'rgba(20,40,60,.16)'; c.fillRect(0, HUD_H, W, 2);
    E.label(c, G.goal, 12, 19, E.lang === 'ja' ? 14.5 : 13, '#1b2a38', 'left', 800);
    if (G.hud) { c.save(); G.hud(c, E); c.restore(); }
    var ink = '#33475a';
    [[B_HINT, { ja: 'ヒント', en: 'Hint' }], [B_RE, { ja: '最初から', en: 'Reset' }], [B_SND, { ja: '音', en: 'Sound' }]].forEach(function (b) { E.label(c, b[1], b[0].x + 19, 51.5, 10, ink, 'center', 700); });
    c.strokeStyle = ink; c.fillStyle = ink; c.lineWidth = 2.4; c.lineCap = 'round'; c.lineJoin = 'round';
    var x = B_HINT.x + 19, y = 26; // 電球
    c.fillStyle = '#ffc93c'; c.beginPath(); c.arc(x, y - 3, 8.5, 0, 6.283); c.fill(); c.strokeStyle = '#c98a00'; c.lineWidth = 1.6; c.stroke(); c.fillStyle = '#7b8a97'; c.fillRect(x - 4, y + 6, 8, 6);
    x = B_RE.x + 19; c.strokeStyle = ink; c.lineWidth = 2.6; c.beginPath(); c.arc(x, y, 8.5, -0.9, 4.2); c.stroke(); c.fillStyle = ink; c.beginPath(); c.moveTo(x + 9.5, y - 12); c.lineTo(x + 10, y - 2); c.lineTo(x + 1.5, y - 6); c.fill();
    x = B_SND.x + 19; c.beginPath(); c.moveTo(x - 10, y - 4); c.lineTo(x - 5, y - 4); c.lineTo(x + 1, y - 10); c.lineTo(x + 1, y + 10); c.lineTo(x - 5, y + 4); c.lineTo(x - 10, y + 4); c.fill();
    if (muted) { c.beginPath(); c.moveTo(x + 5, y - 5); c.lineTo(x + 12, y + 5); c.moveTo(x + 12, y - 5); c.lineTo(x + 5, y + 5); c.stroke(); } else { c.beginPath(); c.arc(x + 2, y, 6, -0.9, 0.9); c.stroke(); c.beginPath(); c.arc(x + 2, y, 10.5, -0.9, 0.9); c.stroke(); }
  }
  // 1行のお知らせ（下にふわっと出る）
  E.say = function (o, sec) { E.msg = { s: E.T(o), t: sec || 2.6 }; };
  function drawMsg(c) {
    var m = E.msg; if (!m || m.t <= 0) return; c.globalAlpha = Math.min(1, m.t * 3); c.font = '700 14px ' + FONT;
    var w = Math.min(W - 16, c.measureText(m.s).width + 28), y = G.msgY || HUD_H + 12; c.fillStyle = 'rgba(22,34,48,.88)'; E.rr(c, W / 2 - w / 2, y, w, 30, 15); c.fill(); E.label(c, m.s, W / 2, y + 16, w >= W - 16 ? 12.5 : 14, '#fff'); c.globalAlpha = 1;
  }

  /* ---- 画面・流れ ---- */
  var cv, ctx, ov, G, last = 0, scale = 1, dpr = 1, hintN = 0;
  function fit() {
    var box = cv.parentNode.getBoundingClientRect(); scale = Math.min(box.width / W, box.height / H); dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.style.width = W * scale + 'px'; cv.style.height = H * scale + 'px'; cv.width = Math.round(W * scale * dpr); cv.height = Math.round(H * scale * dpr);
  }
  function pt(e) { var r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; }
  function clearFx() { E.parts = []; E.texts = []; E.rings = []; E.shakeAmt = 0; E.flashA = 0; E.msg = null; }
  function card(h) { ov.innerHTML = '<div class="card">' + h + '</div>'; ov.hidden = false; }
  function on(cls, f) { var b = ov.querySelector(cls); if (b) b.addEventListener('click', f); }
  function list(a) { return '<ol class="how">' + a.map(function (s) { return '<li>' + E.T(s) + '</li>'; }).join('') + '</ol>'; }
  function showTitle() {
    E.state = 'title';
    card('<h1>' + E.T(G.name) + '</h1><p class="goal">' + E.T(G.goalLong || G.goal) + '</p>' + list(G.howto) + '<button class="go" type="button">' + E.T({ ja: 'あそぶ', en: 'Play' }) + '</button>');
    on('.go', E.start);
  }
  E.start = function () { audio(); ov.hidden = true; clearFx(); G.init(E); E.state = 'play'; E.playT = 0; E.sfx(523, 0.12, 'triangle', 0.07); E.sfx(784, 0.2, 'triangle', 0.07, 0, 0.12); if (G.onStart) G.onStart(E); };
  function showHint() {
    if (E.state !== 'play') return; E.state = 'pause'; var tips = G.tips || [], n = Math.min(hintN + 1, tips.length); hintN = n;
    card('<h2>' + E.T({ ja: 'ヒント', en: 'Hints' }) + '</h2>' + list(tips.slice(0, n)) + '<div class="row">' + (n < tips.length ? '<button class="more" type="button">' + E.T({ ja: '次のヒント', en: 'Next hint' }) + '</button>' : '') + '<button class="how2" type="button">' + E.T({ ja: '遊び方', en: 'How to play' }) + '</button></div><button class="go" type="button">' + E.T({ ja: 'つづける', en: 'Resume' }) + '</button>');
    on('.go', function () { ov.hidden = true; E.state = 'play'; }); on('.more', function () { E.state = 'play'; showHint(); });
    on('.how2', function () { card('<h2>' + E.T({ ja: '遊び方', en: 'How to play' }) + '</h2><p class="goal">' + E.T(G.goalLong || G.goal) + '</p>' + list(G.howto) + '<button class="go" type="button">' + E.T({ ja: 'つづける', en: 'Resume' }) + '</button>'); on('.go', function () { ov.hidden = true; E.state = 'play'; }); });
  }
  E.win = function (o) { if (E.state !== 'play') return; o = o || {}; E.state = 'end'; E.endT = o.wait || 1.5; E.result = { win: true, stars: E.clamp(o.stars || 1, 1, 3), lines: o.lines || [] }; E.fanfare(); E.confetti(110); };
  E.lose = function (reason, wait) { if (E.state !== 'play') return; E.state = 'end'; E.endT = wait || 1.5; E.result = { win: false, reason: reason }; E.sfx(330, 0.25, 'triangle', 0.08, 0.7); E.sfx(220, 0.5, 'triangle', 0.08, 0.6, 0.22); };
  function showResult() {
    var r = E.result, h; E.state = 'over';
    if (r.win) {
      var s = ''; for (var i = 0; i < 3; i++) s += '<span class="' + (i < r.stars ? 'st on' : 'st') + '">★</span>';
      h = '<h1>' + E.T({ ja: 'クリア！', en: 'Cleared!' }) + '</h1><div class="stars">' + s + '</div>' + r.lines.map(function (l) { return '<p class="line">' + E.T(l) + '</p>'; }).join('');
    } else h = '<h1>' + E.T({ ja: '失敗…', en: 'Not this time' }) + '</h1><p class="goal">' + E.T(r.reason) + '</p>' + (G.tips && G.tips[0] ? '<p class="line">' + E.T({ ja: 'ヒント：', en: 'Hint: ' }) + E.T(G.tips[0]) + '</p>' : '');
    card(h + '<button class="go" type="button">' + E.T({ ja: 'もう一度', en: 'Play again' }) + '</button>'); on('.go', E.start);
  }
  E.tick = function (dt) { // 1コマ進める（自動テストからも呼ぶ）
    E.t += dt; if (E.msg) E.msg.t -= dt;
    if (E.state === 'play') { E.playT += dt; G.update(dt, E); }
    else if (E.state === 'title') { if (G.idle) G.idle(dt, E); }
    else if (E.state === 'end') { E.endT -= dt; if (G.after) G.after(dt, E); if (E.endT <= 0) showResult(); }
    if (E.state !== 'pause') stepFx(dt);
  };
  E.paint = function () {
    ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
    if (E.shakeAmt) ctx.translate(E.rnd(-1, 1) * E.shakeAmt, E.rnd(-1, 1) * E.shakeAmt);
    ctx.globalAlpha = 1; ctx.save(); G.draw(ctx, E); ctx.restore(); drawFx(ctx); drawMsg(ctx);
    ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0); drawHud(ctx);
    if (E.flashA > 0) { ctx.globalAlpha = E.flashA; ctx.fillStyle = E.flashC; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
  };
  function frame(ts) { var dt = Math.min(0.034, (ts - last) / 1000 || 0); last = ts; E.tick(dt); E.paint(); requestAnimationFrame(frame); }

  E.run = function (game) {
    G = E.G = game; cv = document.getElementById('cv'); ctx = cv.getContext('2d'); ov = document.getElementById('ov');
    document.documentElement.style.setProperty('--accent', G.accent || '#2f7de1');
    fit(); window.addEventListener('resize', fit); card('<p class="goal" style="margin:0">' + E.T({ ja: '準備中…', en: 'Loading…' }) + '</p>'); setTimeout(boot, 40);
  };
  function boot() {
    cv.addEventListener('pointerdown', function (e) {
      e.preventDefault(); if (E.pid != null && E.down && G.multi !== true && e.pointerId !== E.pid) return;
      var p = pt(e); E.px = p.x; E.py = p.y; try { cv.setPointerCapture(e.pointerId); } catch (x) {}
      if (p.y < HUD_H) { if (E.hit(B_SND, p.x, p.y, 3)) { muted = !muted; localStorage.setItem('pika-mute', muted ? '1' : '0'); } else if (E.hit(B_RE, p.x, p.y, 2)) { if (E.state === 'play') E.start(); } else if (E.hit(B_HINT, p.x, p.y, 3)) showHint(); return; }
      E.pid = e.pointerId; E.down = true; if (E.state === 'play' && G.onDown) G.onDown(p.x, p.y, E, e.pointerId);
    });
    cv.addEventListener('pointermove', function (e) { if (G.multi !== true && E.down && e.pointerId !== E.pid) return; var p = pt(e); E.px = p.x; E.py = p.y; if (E.state === 'play' && G.onMove) G.onMove(p.x, p.y, E, E.down, e.pointerId); });
    var up = function (e) { if (G.multi !== true && e.pointerId !== E.pid) return; var p = pt(e), was = E.down; E.down = false; if (was || G.multi) if (E.state === 'play' && G.onUp) G.onUp(p.x, p.y, E, e.pointerId); };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    document.addEventListener('keydown', function (e) {
      if (!ov.hidden) { if (e.key === 'Enter') { var b = ov.querySelector('.go'); if (b) { e.preventDefault(); b.click(); } } return; }
      E.keys[e.key] = true; if (E.state === 'play' && G.onKey && !e.repeat) G.onKey(e.key, E); if (/^Arrow/.test(e.key) || e.key === ' ') e.preventDefault();
    });
    document.addEventListener('keyup', function (e) { E.keys[e.key] = false; if (E.state === 'play' && G.onKeyUp) G.onKeyUp(e.key, E); });
    if (G.setup) G.setup(E); G.init(E); showTitle(); requestAnimationFrame(frame);
  };
})();
