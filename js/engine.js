/* PIKA GAMES 共通エンジン：キャンバス・入力・パーティクル・揺れ・効果音・記録・日英切替 */
(function () {
  var LANG = document.documentElement.lang === 'en' ? 'en' : 'ja';
  var W = 420, H = 720;
  var E = window.E = {
    W: W, H: H, lang: LANG, t: 0, state: 'title', score: 0,
    parts: [], texts: [], rings: [], shakeAmt: 0, flashA: 0, flashC: '#fff',
    T: function (o) { return typeof o === 'string' ? o : (o[LANG] || o.ja); },
    rnd: function (a, b) { return a + Math.random() * (b - a); },
    irnd: function (a, b) { return Math.floor(a + Math.random() * (b - a + 1)); },
    pick: function (a) { return a[Math.floor(Math.random() * a.length)]; },
    hsl: function (h, s, l) { return 'hsl(' + h + ',' + (s || 85) + '%,' + (l || 60) + '%)'; }
  };

  /* ---- 効果音（WebAudio で合成。ファイル不要） ---- */
  var ac = null, muted = localStorage.getItem('pika-mute') === '1';
  function audio() { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (ac && ac.state === 'suspended') ac.resume(); return ac; }
  E.sfx = function (freq, dur, type, vol, slide) {
    if (muted) return; var a = audio(); if (!a) return;
    var o = a.createOscillator(), g = a.createGain(), t = a.currentTime;
    o.type = type || 'square'; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t + dur);
    g.gain.setValueAtTime((vol || 0.08), t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
  };
  E.boom = function (vol) {
    if (muted) return; var a = audio(); if (!a) return;
    var n = a.sampleRate * 0.35, b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.5);
    var s = a.createBufferSource(), g = a.createGain(), f = a.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = 900; s.buffer = b; g.gain.value = vol || 0.25;
    s.connect(f); f.connect(g); g.connect(a.destination); s.start();
  };
  E.pop = function (i) { E.sfx(440 * Math.pow(1.06, Math.min(i || 0, 30)), 0.09, 'triangle', 0.09, 1.6); };


  /* ---- 図形で描くアイコン（絵文字は端末によって描画が抜けるため使わない） ---- */
  E.drawBomb = function (c, x, y, r, t) {
    c.save();
    c.fillStyle = '#ff3b3b'; c.globalAlpha = 0.25 + 0.15 * Math.sin((t || 0) * 12); c.beginPath(); c.arc(x, y, r * 1.45, 0, 6.283); c.fill(); c.globalAlpha = 1;
    c.fillStyle = '#1b1b22'; c.beginPath(); c.arc(x, y, r, 0, 6.283); c.fill();
    c.strokeStyle = '#ff3b3b'; c.lineWidth = 2.5; c.stroke();
    c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.arc(x - r * 0.35, y - r * 0.35, r * 0.25, 0, 6.283); c.fill();
    c.fillStyle = '#555'; c.fillRect(x - r * 0.25, y - r * 1.2, r * 0.5, r * 0.3);
    c.strokeStyle = '#c9a36b'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x, y - r * 1.2); c.quadraticCurveTo(x + r * 0.4, y - r * 1.7, x + r * 0.75, y - r * 1.5); c.stroke();
    c.fillStyle = Math.sin((t || 0) * 30) > 0 ? '#ffd166' : '#ff7a00'; c.beginPath(); c.arc(x + r * 0.75, y - r * 1.5, r * 0.22, 0, 6.283); c.fill();
    c.restore();
  };
  E.drawStar = function (c, x, y, r, color) {
    c.save(); c.beginPath();
    for (var i = 0; i < 10; i++) { var a = i * Math.PI / 5 - Math.PI / 2, rr = i % 2 ? r * 0.45 : r; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    c.closePath(); c.fillStyle = color || '#ffd43b'; c.shadowColor = '#ffe066'; c.shadowBlur = 10; c.fill();
    c.shadowBlur = 0; c.strokeStyle = '#e09b00'; c.lineWidth = 2; c.stroke(); c.restore();
  };
  E.drawHeart = function (c, x, y, s, on) {
    c.save(); c.translate(x, y); c.scale(s / 20, s / 20); c.beginPath();
    c.moveTo(0, 6); c.bezierCurveTo(-12, -2, -10, -12, -4, -11); c.bezierCurveTo(-1, -10.5, 0, -8, 0, -7);
    c.bezierCurveTo(0, -8, 1, -10.5, 4, -11); c.bezierCurveTo(10, -12, 12, -2, 0, 6); c.closePath();
    c.fillStyle = on ? '#ff4d6d' : 'rgba(255,255,255,.2)'; c.fill(); c.restore();
  };
  E.drawHearts = function (c, right, y, n, max) { for (var i = 0; i < max; i++) E.drawHeart(c, right - 12 - (max - 1 - i) * 28, y, 22, i < n); };

  /* ---- エフェクト ---- */
  E.burst = function (x, y, color, n, sp, size) {
    n = n || 14; sp = sp || 260;
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, v = sp * (0.3 + Math.random() * 0.9);
      E.parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: E.rnd(0.4, 0.9), max: 0.9, c: color, s: (size || 4) * E.rnd(0.6, 1.4) });
    }
    if (E.parts.length > 900) E.parts.splice(0, E.parts.length - 900);
  };
  E.ring = function (x, y, color, r) { E.rings.push({ x: x, y: y, r: 4, max: r || 60, c: color, life: 1 }); };
  E.text = function (x, y, s, color, size) { E.texts.push({ x: x, y: y, s: s, c: color || '#fff', size: size || 22, life: 0.9 }); };
  E.shake = function (a) { E.shakeAmt = Math.max(E.shakeAmt, a); };
  E.flash = function (c, a) { E.flashC = c || '#fff'; E.flashA = a || 0.35; };
  E.addScore = function (n) { E.score += n; $score.textContent = E.score.toLocaleString(); };

  function stepFx(dt) {
    for (var i = E.parts.length - 1; i >= 0; i--) {
      var p = E.parts[i]; p.life -= dt; if (p.life <= 0) { E.parts.splice(i, 1); continue; }
      p.vx *= 0.96; p.vy = p.vy * 0.96 + 420 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    }
    for (i = E.rings.length - 1; i >= 0; i--) { var r = E.rings[i]; r.life -= dt * 2.5; r.r += (r.max - r.r) * Math.min(1, dt * 10); if (r.life <= 0) E.rings.splice(i, 1); }
    for (i = E.texts.length - 1; i >= 0; i--) { var t = E.texts[i]; t.life -= dt; t.y -= 50 * dt; if (t.life <= 0) E.texts.splice(i, 1); }
    E.shakeAmt *= Math.pow(0.002, dt); if (E.shakeAmt < 0.3) E.shakeAmt = 0;
    E.flashA = Math.max(0, E.flashA - dt * 1.8);
  }
  function drawFx(c) {
    c.globalCompositeOperation = 'lighter';
    E.parts.forEach(function (p) { c.globalAlpha = Math.min(1, p.life / p.max * 1.6); c.fillStyle = p.c; c.beginPath(); c.arc(p.x, p.y, p.s, 0, 6.283); c.fill(); });
    c.globalCompositeOperation = 'source-over';
    E.rings.forEach(function (r) { c.globalAlpha = Math.max(0, r.life); c.strokeStyle = r.c; c.lineWidth = 4 * r.life + 1; c.beginPath(); c.arc(r.x, r.y, r.r, 0, 6.283); c.stroke(); });
    c.textAlign = 'center'; c.textBaseline = 'middle';
    E.texts.forEach(function (t) { c.globalAlpha = Math.min(1, t.life * 2); c.font = '900 ' + t.size + 'px system-ui, sans-serif'; c.lineWidth = 5; c.strokeStyle = 'rgba(0,0,0,.55)'; c.strokeText(t.s, t.x, t.y); c.fillStyle = t.c; c.fillText(t.s, t.x, t.y); });
    c.globalAlpha = 1;
  }

  /* ---- 画面・UI ---- */
  var cv, ctx, ov, $score, $best, G, last = 0, scale = 1, dpr = 1;
  function best() { var v = localStorage.getItem('pika-best-' + G.id); return v === null ? 0 : Number(v); }
  function fit() {
    var box = cv.parentNode.getBoundingClientRect();
    scale = Math.min(box.width / W, box.height / H);
    dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.style.width = W * scale + 'px'; cv.style.height = H * scale + 'px';
    cv.width = Math.round(W * scale * dpr); cv.height = Math.round(H * scale * dpr);
  }
  function pt(e) { var r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; }
  E.down = false; E.px = W / 2; E.py = H / 2;

  function showOverlay(kind) {
    var b = best();
    var h = '';
    if (kind === 'title') {
      h = '<div class="ov-emoji">' + G.emoji + '</div><h1>' + E.T(G.name) + '</h1><p class="howto">' + E.T(G.howto) + '</p>';
    } else {
      var nb = E.score > 0 && E.score >= b && E._newBest;
      h = '<p class="ov-label">' + E.T({ ja: 'スコア', en: 'SCORE' }) + '</p><p class="ov-score">' + E.score.toLocaleString() + '</p>' +
        (nb ? '<p class="ov-new">' + E.T({ ja: 'ベスト記録更新！', en: 'NEW BEST!' }) + '</p>' : '');
    }
    h += '<p class="ov-best">' + E.T({ ja: 'ベスト', en: 'BEST' }) + ' ' + b.toLocaleString() + '</p>' +
      '<button class="ov-btn" type="button">' + E.T(kind === 'title' ? { ja: 'あそぶ', en: 'PLAY' } : { ja: 'もう一回', en: 'RETRY' }) + '</button>';
    if (kind === 'over') h += '<a class="ov-link" href="' + (LANG === 'en' ? '../' : '../') + '">' + E.T({ ja: 'ほかのゲームで遊ぶ', en: 'Play other games' }) + '</a>';
    ov.innerHTML = h; ov.hidden = false;
    ov.querySelector('.ov-btn').addEventListener('click', start);
  }
  function start() {
    audio(); ov.hidden = true; E.score = 0; $score.textContent = '0';
    E.parts = []; E.texts = []; E.rings = []; E.shakeAmt = 0; E.flashA = 0; E.t = 0; E._newBest = false;
    E.state = 'play'; G.init(E);
  }
  E.gameOver = function () {
    if (E.state !== 'play') return;
    E.state = 'dying'; E.boom(0.35); E.shake(14); E.flash('#ff4d4d', 0.4);
    if (E.score > best()) { localStorage.setItem('pika-best-' + G.id, String(E.score)); E._newBest = true; $best.textContent = E.score.toLocaleString(); }
    setTimeout(function () { E.state = 'over'; showOverlay('over'); }, 900);
  };

  function frame(ts) {
    var dt = Math.min(0.033, (ts - last) / 1000 || 0); last = ts;
    if (E.state === 'play') { E.t += dt; G.update(dt, E); }
    else if (G.idle) G.idle(dt, E);
    stepFx(dt);
    ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
    if (E.shakeAmt) ctx.translate(E.rnd(-1, 1) * E.shakeAmt, E.rnd(-1, 1) * E.shakeAmt);
    G.draw(ctx, E); drawFx(ctx);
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
    cv.addEventListener('pointerdown', function (e) { e.preventDefault(); var p = pt(e); E.down = true; E.px = p.x; E.py = p.y; try { cv.setPointerCapture(e.pointerId); } catch (x) {} if (E.state === 'play' && G.onDown) G.onDown(p.x, p.y, E); });
    cv.addEventListener('pointermove', function (e) { var p = pt(e); E.px = p.x; E.py = p.y; if (E.state === 'play' && G.onMove) G.onMove(p.x, p.y, E, e.pointerType === 'mouse' && !E.down); });
    var up = function (e) { var p = pt(e); E.down = false; if (E.state === 'play' && G.onUp) G.onUp(p.x, p.y, E); };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    E.keys = {};
    document.addEventListener('keydown', function (e) {
      if (E.state !== 'play') { if ((e.key === 'Enter' || e.key === ' ') && !ov.hidden) { e.preventDefault(); start(); } return; }
      E.keys[e.key] = true; if (G.onKey) G.onKey(e.key, E);
      if (/^(Arrow|\s$)/.test(e.key) || e.key === ' ') e.preventDefault();
    });
    document.addEventListener('keyup', function (e) { E.keys[e.key] = false; });
    if (G.setup) G.setup(E);
    showOverlay('title');
    requestAnimationFrame(frame);
  };
})();
