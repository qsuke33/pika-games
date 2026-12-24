/* 10面版（ten10/）の共通の土台。ten/ の core.js に、面えらび・面ごとの新登場の札（動く絵）・面ごとの手本を足した物。5本の時の core.js から作った（画面・入力・手応え・音・選ぶ札・結果画面・記録）。
   ゲームは K.run({ id, name, stages, guide, help, reset, update, draw, ... }) で登録する。絵の部品は art.js（A）。
   手応え：K.stop（当たった瞬間に止める）、K.slow（スロー）、K.shake、K.sparks、K.chunks、K.num。 */
(function () {
  'use strict';
  var W = 420, H = 720, LANG = document.documentElement.lang === 'en' ? 'en' : 'ja';
  var K = window.K = { W: W, H: H, t: 0, state: 'title', lang: LANG, parts: [], nums: [], rings: [], debris: [], hits: [], shakeA: 0, shx: 0, shy: 0, flashA: 0, flashC: '#fff', stopT: 0, slowT: 0, slowK: 1, down: false, px: W / 2, py: H / 2, mouse: false, keys: {}, stick: { x: 0, y: 0, m: 0, ax: 0, ay: 0, on: false } };
  window.L = K.L = function (ja, en) { return LANG === 'en' ? en : ja; };
  var E = window.E = { W: W, H: H }; // art.js が使う分だけ
  E.rr = K.rr = function (c, x, y, w, h, r) { r = Math.max(0, Math.min(r, w / 2, h / 2)); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
  E.clamp = K.clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  K.rnd = function (a, b) { return a + Math.random() * (b - a); };
  K.irnd = function (a, b) { return Math.floor(a + Math.random() * (b - a + 1)); };
  K.pick = function (a) { return a[Math.floor(Math.random() * a.length)]; };
  K.shuffle = function (a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  K.dist = function (a, b) { return Math.hypot(a.x - b.x, a.y - b.y); };
  K.angd = function (a, b) { var d = (b - a) % 6.28319; if (d > 3.14159) d -= 6.28319; if (d < -3.14159) d += 6.28319; return d; };

  /* ---- 音 ---- */
  var ac = null, out = null, muted = false, nbuf = null;
  try { muted = localStorage.getItem('t10-mute') === '1'; } catch (e) {}
  function audio() {
    if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createDynamicsCompressor(); out.threshold.value = -16; out.ratio.value = 5; out.connect(ac.destination); nbuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); var d = nbuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } catch (e) { ac = null; } }
    if (ac && ac.state !== 'running' && ac.resume) { var pr = ac.resume(); if (pr && pr.catch) pr.catch(function () {}); } return ac;
  }
  // 音程のある音：f から f*slide へ
  function tone(f, dur, type, vol, slide, delay) {
    if (muted || !ac) return; var o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + (delay || 0);
    o.type = type || 'triangle'; o.frequency.setValueAtTime(Math.max(20, f), t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f * slide), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol || 0.1, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.02);
  }
  // ざらっとした音：帯域 f、だんだん f*slide へ
  function noise(f, dur, vol, slide, type, q, delay) {
    if (muted || !ac) return; var s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime + (delay || 0);
    s.buffer = nbuf; s.loop = true; b.type = type || 'bandpass'; b.Q.value = q || 0.8; b.frequency.setValueAtTime(f, t); if (slide) b.frequency.exponentialRampToValueAtTime(Math.max(40, f * slide), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol || 0.2, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  }
  var lastS = {}; function gate(k, ms) { var n = performance.now(); if (lastS[k] && n - lastS[k] < ms) return false; lastS[k] = n; return true; } // 同じ音の重なりすぎを防ぐ
  var S = K.S = {
    tone: tone, noise: noise,
    click: function () { tone(620, 0.06, 'square', 0.05, 1.4); },
    swing: function (h) { if (gate('sw', 40)) noise(h ? 420 : 1500, h ? 0.22 : 0.11, 0.12, 2.2); },
    hit: function (p) { if (!gate('hit', 26)) return; p = p || 1; tone(190 / Math.sqrt(p), 0.09 + 0.05 * p, 'triangle', 0.22, 0.35); noise(1900, 0.05 + 0.02 * p, 0.2, 0.4); },
    crit: function () { if (!gate('cr', 40)) return; tone(120, 0.2, 'sawtooth', 0.14, 0.4); noise(3200, 0.09, 0.26, 0.3); tone(1500, 0.12, 'triangle', 0.07, 0.6); },
    clang: function () { if (!gate('cl', 50)) return; tone(1250, 0.18, 'square', 0.035, 0.96); tone(1870, 0.22, 'triangle', 0.07, 0.98); noise(5000, 0.04, 0.12); },
    kill: function (n) { if (!gate('ki', 30)) return; tone(150, 0.16, 'triangle', 0.24, 0.3); noise(700, 0.14, 0.24, 0.35); tone(300 * Math.pow(1.06, Math.min(n || 0, 18)), 0.12, 'square', 0.035, 1.5, 0.03); },
    boom: function (p) { if (!gate('bo', 45)) return; p = p || 1; tone(110, 0.4 * p, 'sine', 0.5, 0.25); noise(900, 0.32 * p, 0.5, 0.12, 'lowpass'); noise(3000, 0.07, 0.2); },
    coin: function (n) { if (!gate('co', 28)) return; var f = 880 * Math.pow(1.05946, Math.min(n || 0, 19)); tone(f, 0.07, 'square', 0.035); tone(f * 1.5, 0.16, 'triangle', 0.07, 0, 0.045); },
    gem: function () { [1046, 1318, 1568, 2093].forEach(function (f, i) { tone(f, 0.18, 'triangle', 0.07, 0, i * 0.055); }); },
    rare: function (k) { var b = [0, 523, 587, 659, 784][k || 1]; [1, 1.25, 1.5, 2, 2.5].slice(0, 2 + (k || 1)).forEach(function (m, i) { tone(b * m, 0.35, 'triangle', 0.08, 0, i * 0.08); tone(b * m * 2, 0.2, 'sine', 0.03, 0, i * 0.08); }); },
    up: function () { [392, 523, 659, 784].forEach(function (f, i) { tone(f, 0.16, 'square', 0.04, 0, i * 0.06); tone(f / 2, 0.16, 'triangle', 0.07, 0, i * 0.06); }); },
    hurt: function () { tone(240, 0.24, 'sawtooth', 0.16, 0.4); noise(500, 0.16, 0.26, 0.5); },
    zap: function () { if (!gate('za', 60)) return; tone(1800, 0.13, 'sawtooth', 0.07, 0.2); noise(4200, 0.13, 0.18, 0.4); },
    fire: function () { if (gate('fi', 90)) noise(600, 0.35, 0.15, 1.8); },
    shot: function () { noise(2600, 0.16, 0.42, 0.12, 'lowpass'); tone(210, 0.2, 'sawtooth', 0.22, 0.2); },
    alert: function () { if (!gate('al', 200)) return; tone(740, 0.09, 'square', 0.07); tone(990, 0.16, 'square', 0.07, 0, 0.09); },
    dash: function () { noise(900, 0.16, 0.14, 2.6); },
    bad: function () { tone(180, 0.22, 'square', 0.06, 0.7); },
    win: function () { [523, 659, 784, 1046, 784, 1046, 1318].forEach(function (f, i) { tone(f, i === 6 ? 0.6 : 0.16, 'square', 0.05, 0, i * 0.11); tone(f / 2, i === 6 ? 0.6 : 0.16, 'triangle', 0.08, 0, i * 0.11); }); },
    lose: function () { [392, 330, 262, 196].forEach(function (f, i) { tone(f, 0.34, 'triangle', 0.12, 0, i * 0.17); }); }
  };
  // 伴奏：{ bpm, bass:[半音|null…16], arp:[…16], root, kick:[…], hat:[…] }。K.heat 0〜1 で厚みが増える
  var mus = null, mStep = 0, mNext = 0; K.heat = 0;
  K.music = function (m) { mus = m; mStep = 0; mNext = 0; };
  function runMusic() {
    if (!mus || muted || !ac || K.state !== 'play') { mNext = 0; return; }
    var spb = 60 / mus.bpm / 4; if (!mNext || mNext < ac.currentTime - 0.3) mNext = ac.currentTime + 0.05;
    while (mNext < ac.currentTime + 0.12) {
      var i = mStep % 16, bar = (mStep >> 4) % (mus.prog || [0]).length, tr = (mus.prog || [0])[bar], d = mNext - ac.currentTime, h = K.heat, r = mus.root || 55;
      if (mus.bass[i] != null) tone(r * Math.pow(2, (mus.bass[i] + tr) / 12), spb * 1.8, 'triangle', 0.1, 0, d);
      if (mus.arp && mus.arp[i] != null && (h > 0.25 || i % 4 === 0)) tone(r * 4 * Math.pow(2, (mus.arp[i] + tr) / 12), spb * 1.5, 'square', 0.011 + 0.01 * h, 0, d);
      if (mus.kick && mus.kick[i] && h > 0.15) tone(120, 0.12, 'sine', 0.2, 0.35, d);
      if (mus.hat && mus.hat[i] && h > 0.4) noise(7000, 0.03, 0.05, 1, 'highpass', 0.7, d);
      mNext += spb; mStep++;
    }
  }

  /* ---- 手応え ---- */
  K.stop = function (s) { K.stopT = Math.max(K.stopT, s); };
  K.slow = function (k, s) { K.slowK = k; K.slowT = s; };
  K.shake = function (a) { K.shakeA = Math.max(K.shakeA, Math.min(16, a)); };
  K.flash = function (c, a) { K.flashC = c; K.flashA = Math.max(K.flashA, a); };
  function add(p) { if (K.parts.length > 520) K.parts.splice(0, 40); K.parts.push(p); }
  // 火花：向き a を中心に広がり sp で n 本
  K.sparks = function (x, y, col, n, v, a, spread, life) { for (var i = 0; i < n; i++) { var an = a === undefined || a === null ? Math.random() * 6.283 : a + (Math.random() - 0.5) * (spread || 1), s = v * (0.35 + Math.random()); add({ k: 0, x: x, y: y, vx: Math.cos(an) * s, vy: Math.sin(an) * s, l: 1, d: 1 / ((life || 0.35) * (0.6 + Math.random() * 0.8)), c: col, s: 1.6 + Math.random() * 1.8 }); } };
  K.puff = function (x, y, col, n, v, s, life) { for (var i = 0; i < n; i++) { var an = Math.random() * 6.283, q = v * Math.random(); add({ k: 1, x: x, y: y, vx: Math.cos(an) * q, vy: Math.sin(an) * q - v * 0.15, l: 1, d: 1 / ((life || 0.6) * (0.6 + Math.random() * 0.8)), c: col, s: (s || 8) * (0.6 + Math.random() * 0.8) }); } };
  // かけら：くるくる飛んで床に落ちる（上から見た絵なので高さ z を持つ）
  K.chunks = function (x, y, cols, n, v, s, a, spread) { for (var i = 0; i < n; i++) { if (K.debris.length > 160) K.debris.shift(); var an = a === undefined || a === null ? Math.random() * 6.283 : a + (Math.random() - 0.5) * (spread || 1.4), q = v * (0.3 + Math.random() * 0.8); K.debris.push({ x: x, y: y, z: 4, vx: Math.cos(an) * q, vy: Math.sin(an) * q * 0.8, vz: 90 + Math.random() * 160, r: Math.random() * 6, vr: (Math.random() - 0.5) * 18, c: K.pick(cols), s: (s || 4) * (0.6 + Math.random() * 0.7), l: 1.1 + Math.random() * 0.8 }); } };
  K.ring = function (x, y, col, r, w, life) { if (K.rings.length > 40) K.rings.shift(); K.rings.push({ x: x, y: y, c: col, r: r, w: w || 4, l: 1, d: 1 / (life || 0.35) }); };
  K.num = function (x, y, s, col, size, hold) { if (K.nums.length > 46) K.nums.shift(); K.nums.push({ x: x + K.rnd(-5, 5), y: y, s: String(s), c: col || '#fff', z: size || 16, l: 1, d: 1 / (hold || 0.65), vy: -62, p: 0 }); };
  function stepFx(dt) {
    var i, p; for (i = K.parts.length - 1; i >= 0; i--) { p = K.parts[i]; p.l -= p.d * dt; if (p.l <= 0) { K.parts[i] = K.parts[K.parts.length - 1]; K.parts.pop(); continue; } var f = Math.pow(p.k ? 0.08 : 0.03, dt); p.vx *= f; p.vy *= f; p.x += p.vx * dt; p.y += p.vy * dt; }
    for (i = K.debris.length - 1; i >= 0; i--) { p = K.debris[i]; p.l -= dt; if (p.l <= 0) { K.debris.splice(i, 1); continue; } if (p.z > 0 || p.vz > 0) { p.vz -= 640 * dt; p.z += p.vz * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; if (p.z < 0) { p.z = 0; p.vz = p.vz < -90 ? -p.vz * 0.35 : 0; p.vx *= 0.5; p.vy *= 0.5; p.vr *= 0.5; } } }
    for (i = K.rings.length - 1; i >= 0; i--) { p = K.rings[i]; p.l -= p.d * dt; if (p.l <= 0) K.rings.splice(i, 1); }
    for (i = K.nums.length - 1; i >= 0; i--) { p = K.nums[i]; p.l -= p.d * dt; p.p += dt; p.y += p.vy * dt; p.vy *= Math.pow(0.02, dt); if (p.l <= 0) K.nums.splice(i, 1); }
  }
  K.drawDebris = function (c) { K.debris.forEach(function (p) { c.globalAlpha = Math.min(1, p.l * 2); if (p.z > 1) { c.fillStyle = 'rgba(10,15,25,.22)'; c.beginPath(); c.ellipse(p.x, p.y, p.s * 0.8, p.s * 0.4, 0, 0, 6.283); c.fill(); } c.save(); c.translate(p.x, p.y - p.z); c.rotate(p.r); c.fillStyle = 'rgba(15,18,28,.8)'; c.fillRect(-p.s / 2 - 0.8, -p.s * 0.35 - 0.8, p.s + 1.6, p.s * 0.7 + 1.6); c.fillStyle = p.c; c.fillRect(-p.s / 2, -p.s * 0.35, p.s, p.s * 0.7); c.restore(); }); c.globalAlpha = 1; };
  K.drawFx = function (c) {
    var i, p; for (i = 0; i < K.parts.length; i++) { p = K.parts[i]; if (!p.k) continue; c.globalAlpha = Math.min(0.75, p.l); c.fillStyle = p.c; c.beginPath(); c.arc(p.x, p.y, p.s * (1.5 - p.l * 0.7), 0, 6.283); c.fill(); }
    c.lineCap = 'round'; for (i = 0; i < K.parts.length; i++) { p = K.parts[i]; if (p.k) continue; c.globalAlpha = Math.min(1, p.l * 1.6); c.strokeStyle = p.c; c.lineWidth = p.s * (0.4 + p.l * 0.8); c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * 0.032, p.y - p.vy * 0.032); c.stroke(); }
    c.lineCap = 'butt'; K.rings.forEach(function (r) { var k = 1 - r.l; c.globalAlpha = Math.min(1, r.l * 1.4); c.strokeStyle = r.c; c.lineWidth = Math.max(0.6, r.w * r.l); c.beginPath(); c.arc(r.x, r.y, Math.max(1, r.r * (1 - (1 - k) * (1 - k))), 0, 6.283); c.stroke(); }); c.globalAlpha = 1;
  };
  K.drawNums = function (c) { K.nums.forEach(function (p) { var sc = p.p < 0.09 ? 0.6 + p.p / 0.09 * 0.75 : p.p < 0.17 ? 1.35 - (p.p - 0.09) / 0.08 * 0.35 : 1; K.font(c, p.z, 900); var hw = Math.min(200, c.measureText(p.s).width / 2 + 6), x = K.clamp(p.x, hw + 2, W - hw - 2); c.globalAlpha = Math.min(1, p.l * 2.4); K.text(c, p.s, x, Math.max(74, p.y), p.z * sc, p.c, 'center', '#121826', W - 12); }); c.globalAlpha = 1; };

  /* ---- 文字と札 ---- */
  var FONT = 'system-ui, -apple-system, "Hiragino Sans", "Noto Sans JP", "Yu Gothic", Meiryo, sans-serif';
  K.font = function (c, size, w) { c.font = (w || 800) + ' ' + size + 'px ' + FONT; };
  K.text = function (c, s, x, y, size, col, align, edge, max) { K.font(c, size, 900); if (max) { var w = c.measureText(s).width; if (w > max) { size *= max / w; K.font(c, size, 900); } } c.textAlign = align || 'center'; c.textBaseline = 'middle'; if (edge) { c.lineJoin = 'round'; c.lineWidth = Math.max(2.4, size / 5); c.strokeStyle = edge; c.strokeText(s, x, y); } c.fillStyle = col || '#fff'; c.fillText(s, x, y); };
  // 折り返して書く。戻り値は行数
  K.wrap = function (c, s, x, y, size, col, max, lh, align, w) { K.font(c, size, w || 700); c.textAlign = align || 'left'; c.textBaseline = 'middle'; c.fillStyle = col; var n = 0, line = '', toks = LANG === 'en' ? s.split(/(\s+)/) : s.split(''); function put() { c.fillText(line, x, y + n * lh); n++; line = ''; } toks.forEach(function (ch) { if (ch === '\n') { put(); return; } if (c.measureText(line + ch).width > max && line && !/^[、。）」！？ー\s]/.test(ch)) put(); line += (line || ch.trim()) ? ch : ''; }); if (line) put(); return n; };
  K.panel = function (c, x, y, w, h, r, col, edge) { c.fillStyle = 'rgba(6,10,18,.35)'; K.rr(c, x, y + 4, w, h, r); c.fill(); c.fillStyle = col || '#f7f3e8'; K.rr(c, x, y, w, h, r); c.fill(); c.strokeStyle = edge || 'rgba(40,30,10,.25)'; c.lineWidth = 1.5; c.stroke(); };
  // 押せる場所（毎コマ描きながら登録する）
  K.btn = function (c, id, x, y, w, h, label, o, cb) {
    o = o || {}; var on = !o.off, col = o.col || '#f2a51f', pr = K.press === id && K.down, b = A.hex(col);
    c.save(); if (pr) c.translate(0, 2); if (!on) c.globalAlpha = 0.45; c.fillStyle = A.css(A.mul(b, 0.5)); K.rr(c, x, y + (pr ? 1 : 4), w, h, o.r || 14); c.fill(); var g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, A.css(A.mix(b, [255, 255, 255], 0.25))); g.addColorStop(1, A.css(b)); c.fillStyle = g; K.rr(c, x, y, w, h, o.r || 14); c.fill(); c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 1.2; c.stroke();
    if (o.draw) o.draw(c, x, y, w, h); if (label) K.text(c, label, x + w / 2 + (o.dx || 0), y + h / 2 + 1 - (o.sub ? 8 : 0), o.size || 20, o.ink || '#fff', 'center', o.edge === undefined ? A.css(A.mul(b, 0.42)) : o.edge, w - 16); if (o.sub) K.text(c, o.sub, x + w / 2, y + h / 2 + 14, 12, o.ink || '#fff', 'center', null, w - 12); c.restore();
    K.hits.push({ id: id, x: x, y: y, w: w, h: h, cb: on ? cb : null });
  };
  // 選ぶ札：{ title, sub, opts:[{ name, desc, tag, col, icon(c,x,y), off }], cb(i), alt:{ label, cb } }
  K.choose = function (o) { o.t = 0; o.prev = K.state; K.state = 'choose'; K.card = o; K.down = false; K.stick.on = false; K.stick.m = 0; S.click(); };
  function drawChoose(c) {
    var o = K.card, n = o.opts.length, h = o.h || Math.min(112, 330 / n), k = Math.min(1, o.t / 0.18), top = o.y || Math.max(120, 340 - n * h / 2); k = 1 - (1 - k) * (1 - k); c.fillStyle = 'rgba(8,12,22,' + 0.62 * k + ')'; c.fillRect(0, 0, W, H);
    K.text(c, o.title, W / 2, top - 44 - (1 - k) * 30, 27, '#ffe08a', 'center', '#2a1c08', W - 30); if (o.sub) K.text(c, o.sub, W / 2, top - 16, 14, '#fff', 'center', '#121826', W - 30);
    o.opts.forEach(function (p, i) {
      var y = top + 6 + i * (h + 10), x = 20 + (1 - Math.min(1, Math.max(0, (o.t - i * 0.05) / 0.2))) * 60, w = W - 40, pr = K.press === 'opt' + i && K.down; c.save(); c.globalAlpha = Math.min(1, Math.max(0, (o.t - i * 0.05) / 0.15)) * (p.off ? 0.5 : 1); if (pr) { c.translate(W / 2, y + h / 2); c.scale(0.97, 0.97); c.translate(-W / 2, -y - h / 2); }
      K.panel(c, x, y, w, h, 14, '#fbf7ec', p.col || '#caa24a'); c.fillStyle = p.col || '#caa24a'; K.rr(c, x, y, 78, h, 14); c.fill(); c.fillRect(x + 60, y, 18, h); if (p.icon) { c.save(); p.icon(c, x + 39, y + h / 2); c.restore(); }
      var tx = x + 90, tw = w - 102; if (p.tag) { K.font(c, 11, 800); var tt = c.measureText(p.tag).width + 14; c.fillStyle = p.col || '#caa24a'; K.rr(c, x + w - tt - 9, y + 9, tt, 19, 9); c.fill(); K.text(c, p.tag, x + w - tt / 2 - 9, y + 19, 11, '#fff'); tw -= 0; }
      K.text(c, p.name, tx, y + 23, 18, '#23202c', 'left', null, p.tag ? tw - tt - 4 : tw); K.wrap(c, p.desc, tx, y + 47, 13, '#4b4757', tw, 17); if (p.foot) K.text(c, p.foot, tx, y + h - 13, 12, p.footCol || '#a03a2a', 'left', null, tw); c.restore();
      K.hits.push({ id: 'opt' + i, x: 20, y: y, w: w, h: h, cb: p.off || o.t < 0.35 ? null : function () { closeCard(); S.up(); o.cb(i); } });
    });
    if (o.alt) K.btn(c, 'alt', W / 2 - 90, top + 16 + n * (h + 10), 180, 42, o.alt.label, { col: '#5a6478', size: 16 }, function () { if (o.t < 0.35) return; closeCard(); S.click(); o.alt.cb(); });
  }
  function closeCard() { if (K.state === 'choose') K.state = K.card.prev; K.card = null; K.down = false; K.guard = 0.12; }

  /* ---- 記録 ---- */
  var mem = {}; K.load = function (k, d) { k = 't10-' + G.id + '-' + k; try { var v = localStorage.getItem(k); if (v != null) return JSON.parse(v); } catch (e) {} return k in mem ? mem[k] : d; };
  K.save = function (k, v) { k = 't10-' + G.id + '-' + k; mem[k] = v; try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

  /* ---- 面 ----
     G.stages[i] = { n:名前, goal:目標の1行, nw:{ t:新しい物の名前, d:1行の説明, icon(c,x,y) } }。K.sg＝今の面（1〜5）。
     どの面からでも遊べる。面ごとに星（1〜3）と最高点を覚える。 */
  K.sg = 1; function nStage() { return G.stages.length; }
  K.stars = function (n) { return K.load('star', {})[n] || 0; };
  function nextStage() { for (var i = 1; i <= nStage(); i++) if (!K.stars(i)) return i; return 1; }
  K.play = function (n) { K.sg = K.clamp(n, 1, nStage()); K.gd = null; (G.enter || begin)(); };
  K.toTitle = function () { K.sel = nextStage(); if (K.res && K.res.win) K.sel = Math.min(nStage(), K.sg + 1); K.state = 'title'; K.gd = null; K.card = null; K.down = false; if (G.toTitle) G.toTitle(); };
  function star(c, x, y, r, on) { c.beginPath(); for (var i = 0; i < 10; i++) { var a = i * 0.62832 - 1.5708, q = i % 2 ? r * 0.46 : r; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fillStyle = on ? '#ffc62e' : 'rgba(120,120,135,.35)'; c.fill(); c.lineWidth = Math.max(1, r / 8); c.strokeStyle = on ? '#7a4a00' : 'rgba(60,60,75,.4)'; c.lineJoin = 'round'; c.stroke(); }
  K.star = star;
  K.leave = function () { try { location.href = 'index.html'; } catch (e) {} };
  // 始まりの札：何面か、目標、新しい物を絵で1つ
  function openIntro() { K.state = 'intro'; K.it = 0; K.down = false; K.stick.on = false; K.stick.m = 0; }
  K.openIntro = openIntro;
  function goStage() { K.state = 'play'; K.guard = 0.15; S.up(); if (K.sg === 1 && G.guide && (!K.load('guided', 0) || K.again)) { K.again = 0; K.gdKey = null; startGuide(G.guide()); return; } var sg = G.stages[K.sg - 1]; if (sg.guide && !K.load('gd' + K.sg, 0)) { K.gdKey = 'gd' + K.sg; startGuide(sg.guide()); return; } if (G.onGo) G.onGo(); }
  // 新登場の札：nw = { t:名前, d:説明1〜2行, demo(c, t):動く絵。左上 (0,0)、幅 330×高さ 150、t は秒（くり返す絵にする） }
  function drawIntro(c) {
    var s = G.stages[K.sg - 1], k = Math.min(1, K.it / 0.25), nw = s.nw, h = nw ? 420 : 214, y = 352 - h / 2, X = 45, bw = 330, bh = 150; k = 1 - (1 - k) * (1 - k); c.fillStyle = 'rgba(8,12,22,' + 0.62 * k + ')'; c.fillRect(0, 0, W, H); c.save(); c.globalAlpha = k; c.translate(0, (1 - k) * 30);
    K.panel(c, 24, y, W - 48, h, 20, '#fbf7ec', '#caa24a'); c.fillStyle = '#c4551f'; var tw = L(46, 56); K.rr(c, W / 2 - tw, y - 17, tw * 2, 34, 17); c.fill(); K.text(c, L(K.sg + '面', 'Stage ' + K.sg), W / 2, y + 1, 20, '#fff'); K.text(c, s.n, W / 2, y + 44, 27, '#23202c', 'center', null, W - 84);
    if (nw) { var by = y + 70; c.save(); K.rr(c, X, by, bw, bh, 14); c.clip(); c.translate(X, by); if (nw.demo) nw.demo(c, K.it); else { c.fillStyle = '#efe6cd'; c.fillRect(0, 0, bw, bh); if (nw.icon) nw.icon(c, bw / 2, bh / 2); } c.restore(); c.strokeStyle = '#8a6a2a'; c.lineWidth = 2; K.rr(c, X, by, bw, bh, 14); c.stroke(); c.fillStyle = '#d8402a'; K.rr(c, X - 6, by - 9, 74, 25, 12); c.fill(); K.text(c, L('新登場', 'NEW'), X + 31, by + 4, 14, '#fff');
      K.text(c, nw.t, W / 2, by + bh + 23, 20, '#a03a10', 'center', null, bw); K.font(c, 15, 800); var two = c.measureText(nw.d).width > bw; K.wrap(c, nw.d, W / 2, by + bh + (two ? 47 : 54), 15, '#3a3442', two ? Math.min(bw, Math.max(210, c.measureText(nw.d).width * 0.6)) : bw, 20, 'center', 800); }
    var gy = y + (nw ? 322 : 84); K.text(c, L('目標：', 'Goal: ') + s.goal, W / 2, gy, 16.5, '#23202c', 'center', null, W - 76);
    K.btn(c, 'go', W / 2 - 105, gy + 26, 210, 52, L('はじめる', 'Start'), { size: 22 }, function () { if (K.it > 0.3) goStage(); }); c.restore();
  }

  /* ---- 手本：1面で、指の動きを絵で見せながら1つずつ ----
     step = { say:1行（または関数）, hand():{ k:'drag'|'tap'|'hold', p:[[x,y]…] }, done():できたか, y:札の高さ, enter() } */
  function startGuide(st) { K.gd = { st: st, i: 0, t: 0, ok: 0 }; if (st[0].enter) st[0].enter(); }
  K.startGuide = startGuide;
  function stepGuide(dt) { var g = K.gd; if (!g) return; g.t += dt; var s = g.st[g.i]; if (g.ok > 0) { g.ok -= dt; if (g.ok <= 0) { g.i++; g.t = 0; if (g.i >= g.st.length) { K.gd = null; K.save(K.gdKey || 'guided', 1); K.gdKey = null; if (G.onGuided) G.onGuided(); return; } if (g.st[g.i].enter) g.st[g.i].enter(); } return; } if (g.t > (s.min || 0.35) && s.done()) { g.ok = s.last ? 1.6 : 0.75; S.gem(); } }
  function handSpr() { return K.spr('hand', 60, 70, function (c) { c.lineJoin = 'round'; c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-5, -28); c.quadraticCurveTo(0, -34, 5, -28); c.lineTo(5, -6); c.quadraticCurveTo(12, -10, 13, -3); c.quadraticCurveTo(20, -6, 20, 2); c.quadraticCurveTo(26, 1, 25, 8); c.quadraticCurveTo(24, 24, 14, 30); c.lineTo(-6, 30); c.quadraticCurveTo(-14, 20, -21, 8); c.quadraticCurveTo(-21, 0, -13, 3); c.lineTo(-5, 10); c.closePath(); c.fill(); c.strokeStyle = 'rgba(70,80,110,.45)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(5, -4); c.lineTo(5, 6); c.moveTo(13, -1); c.lineTo(13, 7); c.moveTo(20, 4); c.lineTo(19, 9); c.stroke(); }, '#1b2238', 2); }
  function drawHand(c, x, y, press) { if (press) { c.strokeStyle = 'rgba(255,226,90,.95)'; c.lineWidth = 3.5; c.beginPath(); c.arc(x, y, 13 + 7 * ((K.t * 1.7) % 1), 0, 6.283); c.stroke(); } K.stamp(c, handSpr(), x + 1, y + 30 + (press ? 0 : 7), press ? 0.92 : 1); }
  function drawGuide(c) {
    var g = K.gd, s = g.st[g.i], y = s.y || 92, ok = g.ok > 0, txt = typeof s.say === 'function' ? s.say() : s.say, h = 50; var hd = !ok && s.hand && s.hand();
    var mk = !ok && s.mark && s.mark(); if (mk) { c.strokeStyle = '#ffe25a'; c.lineWidth = 4; c.beginPath(); c.arc(mk[0], mk[1], 25 + 3 * Math.sin(K.t * 6), 0, 6.283); c.stroke(); var my = mk[1] - 44 - 7 * Math.abs(Math.sin(K.t * 4)); c.fillStyle = '#ff8a1e'; c.strokeStyle = '#fff'; c.lineWidth = 3; c.lineJoin = 'round'; c.beginPath(); c.moveTo(mk[0] - 13, my - 14); c.lineTo(mk[0] + 13, my - 14); c.lineTo(mk[0], my + 6); c.closePath(); c.stroke(); c.fill(); }
    if (hd) { c.save(); c.globalAlpha = K.down && !K.press ? 0.28 : 1; var p = hd.p, n = p.length; if (hd.k === 'tap') drawHand(c, p[0][0], p[0][1], (K.t * 1.1) % 1 > 0.5); else if (hd.k === 'hold') drawHand(c, p[0][0], p[0][1], true); else { var q = (K.t * (hd.v || 0.5)) % 1.35, u = K.clamp((q - 0.12) / 0.8, 0, 1), L2 = 0, seg = [], i; for (i = 1; i < n; i++) { seg.push(Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); L2 += seg[i - 1]; } var d = u * u * (3 - 2 * u) * L2, X = p[0][0], Y = p[0][1]; c.strokeStyle = 'rgba(20,28,50,.55)'; c.lineWidth = 9; c.lineCap = 'round'; c.lineJoin = 'round'; for (var w = 0; w < 2; w++) { var r = d; c.beginPath(); c.moveTo(p[0][0], p[0][1]); for (i = 1; i < n; i++) { var k = Math.min(1, r / (seg[i - 1] || 1)); X = p[i - 1][0] + (p[i][0] - p[i - 1][0]) * k; Y = p[i - 1][1] + (p[i][1] - p[i - 1][1]) * k; c.lineTo(X, Y); r -= seg[i - 1]; if (r <= 0) break; } c.stroke(); c.strokeStyle = '#ffe25a'; c.lineWidth = 4.5; } c.strokeStyle = '#fff'; c.lineWidth = 3; c.setLineDash([4, 5]); c.beginPath(); c.arc(p[n - 1][0], p[n - 1][1], 17, 0, 6.283); c.stroke(); c.setLineDash([]); drawHand(c, X, Y, q > 0.06 && q < 1.02); } c.restore(); }
    var pop = ok ? 1 + 0.06 * Math.sin(Math.min(1, (0.75 - Math.min(0.75, g.ok)) * 5) * 3.14) : 1; c.save(); c.translate(W / 2, y + h / 2); c.scale(pop, pop); c.translate(-W / 2, -y - h / 2); K.panel(c, 14, y, W - 28, h, 14, ok ? '#dff7e2' : '#fffbe9', ok ? '#2f9a5a' : '#ff8a1e'); c.strokeStyle = ok ? '#2f9a5a' : '#ff8a1e'; c.lineWidth = 3; K.rr(c, 14, y, W - 28, h, 14); c.stroke(); c.fillStyle = ok ? '#2f9a5a' : '#ff8a1e'; c.beginPath(); c.arc(40, y + h / 2, 15, 0, 6.283); c.fill(); if (ok) { c.strokeStyle = '#fff'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(33, y + h / 2); c.lineTo(38, y + h / 2 + 6); c.lineTo(48, y + h / 2 - 7); c.stroke(); } else K.text(c, g.i + 1, 40, y + h / 2 + 1, 16, '#fff'); K.text(c, ok ? s.ok || L('そう、それでいい！', 'That\'s it!') : txt, 64, y + h / 2 + 1, 17, '#23202c', 'left', null, W - 28 - 116); for (i = 0; i < g.st.length; i++) { c.fillStyle = i < g.i || ok && i === g.i ? '#2f9a5a' : i === g.i ? '#ff8a1e' : '#cfc7b2'; c.beginPath(); c.arc(W - 28 - (g.st.length - 1 - i) * 10, y + h / 2, 3.4, 0, 6.283); c.fill(); } c.restore();
  }

  /* ---- やり方の札（いつでも開ける。開いている間は止まる）。G.help = [{ s:何面から, t:1行, icon(c,x,y) }] ---- */
  K.openHelp = function () { if (K.state === 'help') { closeHelp(); return; } if (K.state !== 'play' && K.state !== 'title' && K.state !== 'intro') return; K.hp0 = K.state; K.state = 'help'; K.ht = 0; K.down = false; K.stick.on = false; K.stick.m = 0; S.click(); };
  function closeHelp() { K.state = K.hp0; K.guard = 0.15; S.click(); }
  function drawHelp(c) {
    var sg = K.hp0 === 'title' ? K.sel : K.sg, a = G.help.filter(function (h) { return h.s <= sg; }), n = a.length, rh = Math.min(62, 480 / n), h = 74 + n * rh + 74, y = (H - h) / 2; c.fillStyle = 'rgba(8,12,22,.72)'; c.fillRect(0, 0, W, H); K.panel(c, 18, y, W - 36, h, 18, '#fbf7ec', '#caa24a'); K.text(c, L('やり方', 'How to play'), W / 2, y + 32, 24, '#a03a10'); a.forEach(function (q, i) { var yy = y + 60 + i * rh; c.fillStyle = i % 2 ? '#f3ebd6' : '#efe4c8'; K.rr(c, 28, yy, W - 56, rh - 5, 10); c.fill(); c.save(); K.rr(c, 28, yy, W - 56, rh - 5, 10); c.clip(); c.translate(60, yy + (rh - 5) / 2); var z = Math.min(1, rh / 62) * (q.z || 0.8); c.scale(z, z); q.icon(c, 0, 0); c.restore(); K.font(c, 15, 800); var two = c.measureText(q.t).width > W - 56 - 78; K.font(c, 14, 800); K.wrap(c, q.t, 96, yy + (rh - 5) / 2 - (two ? 9 : 0) + 1, two ? 14 : 15, '#23202c', two ? Math.min(W - 56 - 74, Math.max(200, c.measureText(q.t).width * 0.58)) : W - 56 - 74, 18, 'left', 800); });
    K.btn(c, 'hclose', W / 2 - 90, y + h - 62, 180, 46, L('とじる', 'Close'), { size: 19, col: '#5a6478' }, closeHelp);
  }

  /* ---- 結果 ---- */
  // { win, title, sub, score, unit, lines:[[左, 右]], tip, stars, half:クリアではないが良い終わり }
  K.end = function (r) { if (K.state === 'end') return; K.state = 'end'; K.res = r; r.t = 0; K.gd = null; var key = 'best' + K.sg, b = K.load(key, 0); r.isNew = r.score > b; r.best = Math.max(b, r.score); if (r.isNew) K.save(key, r.score); if (r.win) { r.stars = K.clamp(r.stars || 1, 1, 3); var st = K.load('star', {}); st[K.sg] = Math.max(st[K.sg] || 0, r.stars); K.save('star', st); r.all = K.sg === nStage(); } K.down = false; (r.win || r.half ? S.win : S.lose)(); };
  function drawEnd(c) {
    var r = K.res, k = Math.min(1, r.t / 0.3), n = r.lines.length, st = r.win ? 58 : 0, h = 326 + st + n * 24 + (r.tip ? 44 : 0), y = (H - h) / 2 - 4, i; c.fillStyle = 'rgba(8,12,22,' + 0.6 * k + ')'; c.fillRect(0, 0, W, H);
    if (r.win) { var q = A.rng(K.sg * 7 + 3); for (i = 0; i < (r.all ? 90 : 46); i++) { var fx = q() * W, sp = 90 + q() * 150, ph = q() * 900, yy = ((r.t * sp + ph) % 900) - 60; c.save(); c.translate(fx + Math.sin(r.t * 2 + i) * 14, yy); c.rotate(r.t * (2 + q() * 4) + i); c.fillStyle = ['#ffce3d', '#ff6a5a', '#5fd0ff', '#7ef0a0', '#d98aff'][i % 5]; c.globalAlpha = 0.9 * k; c.fillRect(-4, -2.5, 8, 5); c.restore(); } c.globalAlpha = 1; }
    c.save(); c.globalAlpha = k; c.translate(0, (1 - k) * 40); K.panel(c, 24, y, W - 48, h, 20, '#fbf7ec', r.win || r.half ? '#d79a1e' : '#8c93a3'); K.text(c, r.title, W / 2, y + 36, 27, r.win || r.half ? '#c46a00' : '#4a5164', 'center', null, W - 80); if (r.sub) K.text(c, r.sub, W / 2, y + 63, 14, '#5a5666', 'center', null, W - 76);
    if (r.win) for (i = 0; i < 3; i++) { var a = K.clamp((r.t - 0.4 - i * 0.28) / 0.22, 0, 1), sz = (i === 1 ? 27 : 22) * (a < 1 ? 1.6 - 0.6 * a : 1), X = W / 2 + (i - 1) * 62, Y = y + 104 - (i === 1 ? 4 : 0); star(c, X, Y, i === 1 ? 27 : 22, false); if (i < r.stars && a > 0) { c.globalAlpha = k * a; star(c, X, Y, sz, true); c.globalAlpha = k; if (a >= 1 && !(r.pt > i)) { r.pt = i + 1; S.coin(6 + i * 4); } } }
    var v = Math.round(r.score * Math.min(1, Math.max(0, (r.t - 0.25) / 0.7))), y1 = y + st; K.text(c, v.toLocaleString() + (r.unit || ''), W / 2, y1 + 100, 36, '#23202c'); if (r.isNew && r.t > 0.95) { c.save(); c.translate(W / 2 + 128, y1 + 74); c.rotate(-0.12); c.fillStyle = '#e0483e'; K.rr(c, -42, -13, 84, 26, 13); c.fill(); K.text(c, L('新記録！', 'NEW BEST'), 0, 1, 14, '#fff'); c.restore(); } else K.text(c, L('この面のベスト ', 'Stage best ') + r.best.toLocaleString() + (r.unit || ''), W / 2, y1 + 128, 13, '#7b7787');
    r.lines.forEach(function (l, i) { var yy = y1 + 154 + i * 24; c.globalAlpha = k * Math.min(1, Math.max(0, (r.t - 0.35 - i * 0.1) / 0.2)); K.text(c, l[0], 50, yy, 14, '#5a5666', 'left', null, 210); K.text(c, l[1], W - 50, yy, 15, '#23202c', 'right', null, 150); }); c.globalAlpha = k;
    if (r.tip) { c.fillStyle = '#efe6cd'; K.rr(c, 40, y1 + 148 + n * 24, W - 80, 42, 10); c.fill(); K.wrap(c, r.tip, 52, y1 + 161 + n * 24, 12.5, '#5a4a20', W - 104, 16); }
    var one = nStage() < 2, next = r.win && !r.all && !one, by = y + h - 126; function ok(f) { return function () { if (r.t > 0.5) { S.click(); f(); } }; } var again = ok(function () { K.play(K.sg); }), pick = ok(one ? K.leave : K.toTitle);
    K.btn(c, 'again', W / 2 - 120, by, 240, 54, next ? L('次の面へ', 'Next stage') : r.all && !one ? L('面を選ぶ', 'Choose a stage') : L('もう一度', 'Try again'), { size: 21 }, next ? ok(function () { K.play(K.sg + 1); }) : r.all && !one ? pick : again); if (one || !r.win) K.btn(c, 'alt2', W / 2 - 90, by + 66, 180, 40, one ? L('ほかのゲーム', 'Other games') : L('面を選ぶ', 'Choose a stage'), { size: 15, col: '#5a6478' }, pick); else { K.btn(c, 'replay', W / 2 - (r.all ? 64 : 132), by + 66, 128, 40, L('もう一度', 'Replay'), { size: 15, col: '#5a6478' }, again); if (!r.all) K.btn(c, 'alt2', W / 2 + 4, by + 66, 128, 40, L('面を選ぶ', 'Stages'), { size: 15, col: '#5a6478' }, pick); } c.restore();
  }

  /* ---- 画面 ---- */
  var cv, ctx, G, last = 0, scale = 1, dpr = 1;
  function fit() { var b = cv.parentNode.getBoundingClientRect(); scale = Math.min(b.width / W, b.height / H); dpr = Math.min(2, window.devicePixelRatio || 1); cv.style.width = W * scale + 'px'; cv.style.height = H * scale + 'px'; cv.width = Math.round(W * scale * dpr); cv.height = Math.round(H * scale * dpr); }
  function pt(e) { var r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; }
  function begin() { K.parts = []; K.nums = []; K.rings = []; K.debris = []; K.shakeA = K.flashA = K.stopT = K.slowT = 0; K.stick.on = false; K.stick.m = 0; K.down = false; K.card = null; K.state = 'play'; K.playT = 0; K.guard = 0.15; K.gd = null; G.reset(); if (nStage() > 1 && !G.noIntro) openIntro(); else goStage(); }
  K.begin = begin;
  function hit(x, y) { for (var i = K.hits.length - 1; i >= 0; i--) { var b = K.hits[i]; if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b; } return null; }
  function onDown(e) {
    e.preventDefault(); audio(); if (K.pid !== undefined && K.down && e.pointerId !== K.pid) { var q = pt(e), hb = hit(q.x, q.y); if (K.state === 'play') { if (hb) { if (hb.cb) hb.cb(); } else if (G.onSecond) G.onSecond(q.x, q.y); } return; } var p = pt(e); K.pid = e.pointerId; K.down = true; K.mouse = e.pointerType === 'mouse'; K.px = K.sx = p.x; K.py = K.sy = p.y; K.downT = K.t; K.moved = 0; try { cv.setPointerCapture(e.pointerId); } catch (x) {}
    var b = hit(p.x, p.y); K.press = b ? b.id : null; if (b) { K.stick.on = false; return; } var s = K.stick; s.on = true; s.ax = p.x; s.ay = p.y; s.x = s.y = s.m = 0; if (K.state === 'play' && G.onDown) G.onDown(p.x, p.y);
  }
  function onMove(e) { var p = pt(e); if (K.down && e.pointerId !== K.pid) return; K.hx = p.x; K.hy = p.y; if (e.pointerType === 'mouse') K.mouse = true; if (!K.down) { K.px = p.x; K.py = p.y; return; } K.moved = Math.max(K.moved, Math.hypot(p.x - K.sx, p.y - K.sy)); K.px = p.x; K.py = p.y; if (K.press) return; var s = K.stick, dx = p.x - s.ax, dy = p.y - s.ay, d = Math.hypot(dx, dy), R = 38; if (d > R) { s.ax = p.x - dx / d * R; s.ay = p.y - dy / d * R; } s.m = Math.min(1, d / 22); if (d > 3) { s.x = dx / d; s.y = dy / d; } else s.m = 0; if (K.state === 'play' && G.onMove) G.onMove(p.x, p.y); }
  function onUp(e) {
    audio(); if (e.pointerId !== K.pid) return; var p = pt(e), was = K.down; K.down = false; K.pid = undefined; K.stick.on = false; K.stick.m = 0; if (!was) return; if (K.press) { var b = hit(p.x, p.y), id = K.press; K.press = null; if (b && b.id === id && b.cb && !(K.guard > 0)) b.cb(); return; }
    if (K.state === 'play' && e.type !== 'pointercancel') { if (K.moved < 10 && K.t - K.downT < 0.28 && G.onTap) G.onTap(p.x, p.y); } if (K.state === 'play') { if (e.type === 'pointercancel' && G.onCancel) G.onCancel(); else if (G.onUp) G.onUp(p.x, p.y); }
  }
  // 移動の向き：指のスティック・キー・（マウスは押している間、狙いの場所へ）。戻り値 {x,y,m}
  K.dir = function (from) { var k = K.keys, x = (k.ArrowRight || k.d ? 1 : 0) - (k.ArrowLeft || k.a ? 1 : 0), y = (k.ArrowDown || k.s ? 1 : 0) - (k.ArrowUp || k.w ? 1 : 0); if (x || y) { var d = Math.hypot(x, y); return { x: x / d, y: y / d, m: 1 }; } if (K.mouse && K.down && !K.press && from) { var dx = K.px - from.x, dy = K.py - from.y, q = Math.hypot(dx, dy); return q < 6 ? { x: 0, y: 0, m: 0 } : { x: dx / q, y: dy / q, m: Math.min(1, q / 26) }; } return K.stick.on ? K.stick : { x: 0, y: 0, m: 0 }; };
  K.drawStick = function (c) { var s = K.stick; if (!s.on || K.mouse || !K.down) return; c.globalAlpha = 0.5; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(s.ax, s.ay, 38, 0, 6.283); c.stroke(); c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.arc(s.ax + s.x * s.m * 30, s.ay + s.y * s.m * 30, 15, 0, 6.283); c.fill(); c.globalAlpha = 1; };

  // 題の画面（1面だけの試作）：名前、ひとこと、目標、星の決まり、ベスト、はじめる
  function drawTitle(c) { if (nStage() > 1) drawPick(c); else drawTitle1(c); }
  // 面をえらぶ画面。どの面からでも遊べる。丸の下に取った星
  function drawPick(c) {
    var g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(8,12,22,.14)'); g.addColorStop(0.4, 'rgba(8,12,22,.36)'); g.addColorStop(1, 'rgba(8,12,22,.84)'); c.fillStyle = g; c.fillRect(0, 0, W, H); if (!K.sel) K.sel = nextStage(); var n = nStage(), s = G.stages[K.sel - 1], i, b = K.load('best' + K.sel, 0), tot = 0;
    K.text(c, G.name, W / 2, 96 + Math.sin(K.t * 1.6) * 3, 46, '#ffe39a', 'center', '#2b1706', W - 40); K.font(c, 15, 900); c.lineWidth = 3.5; c.strokeStyle = '#101622'; c.lineJoin = 'round'; G.pitch.split('\n').forEach(function (q, j) { K.text(c, q, W / 2, 140 + j * 21, 15.5, '#fff', 'center', '#101622', W - 32); });
    K.panel(c, 18, 184, W - 36, 356, 18, 'rgba(250,246,234,.97)', '#caa24a'); c.strokeStyle = '#d8c79a'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(58, 224); c.lineTo(362, 224); c.moveTo(58, 304); c.lineTo(362, 304); c.stroke(); c.lineCap = 'butt';
    for (i = 1; i <= n; i++) { var x = 58 + ((i - 1) % 5) * 76, y = 224 + Math.floor((i - 1) / 5) * 80, on = i === K.sel, st = K.stars(i), r = on ? 25 : 21; tot += st; c.fillStyle = on ? '#c4551f' : st ? '#3f9a5f' : '#8d8a96'; c.beginPath(); c.arc(x, y, r, 0, 6.283); c.fill(); c.strokeStyle = on ? '#ffd84a' : '#fff'; c.lineWidth = on ? 4 : 2.5; c.stroke(); K.text(c, i, x, y + 1, on ? 25 : 20, '#fff'); for (var j = 0; j < 3; j++) star(c, x + (j - 1) * 14, y + 36 + (j === 1 ? 2 : 0), 7, j < st); (function (i, x, y) { K.hits.push({ id: 'st' + i, x: x - 37, y: y - 32, w: 74, h: 78, cb: function () { K.sel = i; S.click(); } }); })(i, x, y); }
    c.fillStyle = '#e4d8b6'; c.fillRect(38, 360, W - 76, 1.5); K.text(c, L(K.sel + '面　', 'Stage ' + K.sel + ': ') + s.n, W / 2, 384, 21, '#23202c', 'center', null, W - 70);
    K.text(c, L('目標', 'Goal'), 38, 413, 14, '#a03a10', 'left'); K.text(c, s.goal, 80, 413, 15.5, '#23202c', 'left', null, 300); K.text(c, L('星', 'Stars'), 38, 439, 14, '#a03a10', 'left'); K.text(c, s.star || '', 80, 439, 14, '#4b4757', 'left', null, 300);
    if (s.nw) { K.text(c, L('新登場', 'New'), 38, 465, 14, '#a03a10', 'left'); K.text(c, s.nw.t, 90, 465, 15.5, '#23202c', 'left', null, 290); }
    star(c, 48, 508, 11, true); K.text(c, tot + ' / ' + n * 3, 66, 509, 16, '#8a5a10', 'left'); K.text(c, b ? L('この面のベスト ', 'Stage best ') + b.toLocaleString() + (G.unit || '') : L('この面は、まだ記録なし', 'No record yet'), W - 38, 509, 14, '#7b7787', 'right', null, 220);
    K.btn(c, 'start', W / 2 - 130, 560, 260, 66, L(K.sel + '面をはじめる', 'Start stage ' + K.sel), { size: 24 }, function () { S.up(); K.play(K.sel); });
    if (K.sel === 1 && K.load('guided', 0)) K.btn(c, 'guide', W / 2 - 100, 640, 200, 40, L('手本をもう一度見る', 'Replay the lesson'), { size: 15, col: '#5a6478' }, function () { K.again = 1; K.play(1); });
  }
  function drawTitle1(c) {
    var g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(8,12,22,.10)'); g.addColorStop(0.45, 'rgba(8,12,22,.30)'); g.addColorStop(1, 'rgba(8,12,22,.82)'); c.fillStyle = g; c.fillRect(0, 0, W, H); K.sel = 1; var s = G.stages[0], b = K.load('best1', 0), st = K.stars(1), i, gd = K.load('guided', 0);
    K.text(c, G.name, W / 2, 250 + Math.sin(K.t * 1.6) * 3, 48, '#ffe39a', 'center', '#2b1706', W - 40); K.font(c, 16, 900); c.lineWidth = 4;
    K.panel(c, 22, 300, W - 44, 196, 18, 'rgba(250,246,234,.97)', '#caa24a'); var n = K.wrap(c, G.pitch, W / 2, 330, 16, '#23202c', W - 84, 23, 'center', 800);
    c.fillStyle = '#e4d8b6'; c.fillRect(44, 378, W - 88, 1.5); K.text(c, L('目標', 'Goal'), 64, 400, 14, '#a03a10', 'left'); K.text(c, s.goal, 108, 400, 16, '#23202c', 'left', null, W - 160); K.text(c, L('星', 'Stars'), 64, 428, 14, '#a03a10', 'left'); K.text(c, s.star || '', 108, 428, 14, '#4b4757', 'left', null, W - 160);
    for (i = 0; i < 3; i++) star(c, 78 + i * 30, 466, 12, i < st); if (b) K.text(c, L('ベスト ', 'Best ') + b.toLocaleString() + (G.unit || ''), 176, 467, 17, '#8a5a10', 'left', null, 200); else K.text(c, L('はじめは、絵の手本つき', 'Starts with a lesson'), 176, 467, 14, '#7b7787', 'left', null, 200);
    K.btn(c, 'start', W / 2 - 130, 524, 260, 66, L('はじめる', 'Start'), { size: 26 }, function () { S.up(); K.play(1); });
    if (gd) K.btn(c, 'guide', W / 2 - 100, 608, 200, 42, L('手本をもう一度見る', 'Replay the lesson'), { size: 15, col: '#5a6478' }, function () { K.again = 1; K.play(1); });
  }
  function frame(ts) {
    var raw = Math.min(0.033, Math.max(0, (ts - last) / 1000 || 0)); last = ts; K.t += raw; K.guard = Math.max(0, (K.guard || 0) - raw); var dt = raw;
    if (K.state === 'play') { K.playT += raw; if (K.stopT > 0) { K.stopT -= raw; dt = 0; } else if (K.slowT > 0) { K.slowT -= raw; dt *= K.slowK; } if (dt > 0) G.update(dt); } else if (K.state === 'choose') { K.card.t += raw; dt = 0; } else if (K.state === 'intro') { K.it += raw; dt = 0; } else if (K.state === 'help') { K.ht += raw; dt = 0; } else if (K.state === 'end') { K.res.t += raw; if (G.idle) G.idle(raw); } else if (G.idle) G.idle(raw);
    if (dt > 0) stepFx(dt); if (K.state === 'play' && K.gd) stepGuide(raw); K.shakeA *= Math.pow(0.0009, raw); if (K.shakeA < 0.25) K.shakeA = 0; K.flashA = Math.max(0, K.flashA - raw * 2.4); runMusic();
    K.hits = []; ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0); K.shx = (Math.random() * 2 - 1) * K.shakeA; K.shy = (Math.random() * 2 - 1) * K.shakeA; ctx.save(); G.draw(ctx); ctx.restore();
    if (K.flashA > 0) { ctx.globalAlpha = Math.min(0.75, K.flashA); ctx.fillStyle = K.flashC; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
    if (K.state !== 'title' && !(K.state === 'help' && K.hp0 === 'title') && G.hud) { ctx.save(); G.hud(ctx); ctx.restore(); } if (K.state === 'play' && K.gd) drawGuide(ctx); if (K.state !== 'play') K.hits = []; if (K.state === 'title') drawTitle(ctx); else if (K.state === 'intro') drawIntro(ctx); else if (K.state === 'help') drawHelp(ctx); else if (K.state === 'choose') drawChoose(ctx); else if (K.state === 'end') drawEnd(ctx);
    requestAnimationFrame(frame);
  }
  // 揺れは物の層だけにかける（上の帯は揺らさない）
  K.cam = function (c) { c.translate(K.shx, K.shy); };

  /* ---- 絵：ふちどり付きの作り置き ---- */
  function tint(L, col) { var t = A.canvas(L.width, L.height), c = t.getContext('2d'); c.drawImage(L, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = col; c.fillRect(0, 0, t.width, t.height); t.lw = L.lw; t.lh = L.lh; return t; }
  var cache = {};
  // 真ん中が (0,0)。rim＝ふちの色、rw＝太さ。戻り値 .white は当たった時の白い絵
  K.spr = function (key, w, h, fn, rim, rw) {
    var s = cache[key]; if (s) return s; var q = 3, raw = A.layer(w, h, function (c) { c.translate(w / 2, h / 2); fn(c); }, q); if (rim) { var t = tint(raw, rim), o = A.canvas(raw.width, raw.height), c = o.getContext('2d'), r = (rw || 1.5) * q; for (var i = 0; i < 12; i++) c.drawImage(t, Math.cos(i * 0.5236) * r, Math.sin(i * 0.5236) * r); c.drawImage(raw, 0, 0); o.lw = w; o.lh = h; raw = o; }
    raw.white = tint(raw, '#ffffff'); return cache[key] = raw;
  };
  K.stamp = function (c, s, x, y, sx, sy, rot, white, a) { c.save(); if (a !== undefined) c.globalAlpha *= a; c.translate(x, y); if (rot) c.rotate(rot); c.scale(sx || 1, sy === undefined ? Math.abs(sx || 1) : sy); c.drawImage(white ? s.white : s, -s.lw / 2, -s.lh / 2, s.lw, s.lh); c.restore(); };

  /* 小さな人（足元が (0,0)、高さ約 40）。o: { body, trim, cape, hood, helm:'iron'|'cap'|'skull'|'horn'|'hat'|'crown', skin, pants, hair, belt, eye, wide } 、f＝歩きのコマ 0〜3 */
  K.man = function (key, o, f, rim) {
    return K.spr('man' + key + f, 52, 60, function (c) {
      c.translate(0, 26); var sw = [0, 1, 0, -1][f] * 5, up = f % 2 ? -1.2 : 0, B = A.hex(o.body || '#3f6fb5'), wd = o.wide || 1, sk = o.skin || '#efc29b'; c.lineCap = 'round'; c.lineJoin = 'round';
      if (o.cape) { var cp = A.hex(o.cape), cg = c.createLinearGradient(-10, 0, 12, 0); cg.addColorStop(0, A.css(A.mul(cp, 1.12))); cg.addColorStop(1, A.css(A.mul(cp, 0.6))); c.fillStyle = cg; c.beginPath(); c.moveTo(-7 * wd, -25 + up); c.quadraticCurveTo(-14 * wd, -10, -11 * wd - sw * 0.4, -3); c.lineTo(11 * wd - sw * 0.4, -3); c.quadraticCurveTo(14 * wd, -10, 7 * wd, -25 + up); c.closePath(); c.fill(); }
      c.strokeStyle = o.pants || '#3a3f52'; c.lineWidth = 5.4; c.beginPath(); c.moveTo(-3.6 * wd, -11); c.lineTo(-3.8 * wd - sw * 0.3, -2.5 - Math.max(0, sw) * 0.35); c.moveTo(3.6 * wd, -11); c.lineTo(3.8 * wd + sw * 0.3, -2.5 - Math.max(0, -sw) * 0.35); c.stroke(); c.strokeStyle = o.boot || '#3b2a1e'; c.lineWidth = 5; c.beginPath(); c.moveTo(-4 * wd - sw * 0.3, -1.6 - Math.max(0, sw) * 0.35); c.lineTo(-2.4 * wd - sw * 0.3, -1.4 - Math.max(0, sw) * 0.35); c.moveTo(4 * wd + sw * 0.3, -1.6 - Math.max(0, -sw) * 0.35); c.lineTo(5.4 * wd + sw * 0.3, -1.4 - Math.max(0, -sw) * 0.35); c.stroke();
      c.strokeStyle = A.css(A.mul(B, 0.72)); c.lineWidth = 4.8; c.beginPath(); c.moveTo(-7.5 * wd, -22 + up); c.lineTo(-10 * wd, -14 + up + sw * 0.4); c.stroke(); // うしろの腕
      var g = c.createLinearGradient(-9, -24, 9, -8); g.addColorStop(0, A.css(A.mix(B, [255, 255, 255], 0.28))); g.addColorStop(0.45, A.css(B)); g.addColorStop(1, A.css(A.mul(B, 0.58))); c.fillStyle = g; c.beginPath(); c.moveTo(-6 * wd, -25 + up); c.quadraticCurveTo(-9.5 * wd, -24 + up, -9 * wd, -18 + up); c.lineTo(-8 * wd, -8); c.quadraticCurveTo(0, -5.5, 8 * wd, -8); c.lineTo(9 * wd, -18 + up); c.quadraticCurveTo(9.5 * wd, -24 + up, 6 * wd, -25 + up); c.closePath(); c.fill();
      if (o.ribs) { c.strokeStyle = 'rgba(40,36,30,.6)'; c.lineWidth = 1.3; for (var i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-6, -21 + i * 3.4 + up); c.quadraticCurveTo(0, -19 + i * 3.4 + up, 6, -21 + i * 3.4 + up); c.stroke(); } c.beginPath(); c.moveTo(0, -23 + up); c.lineTo(0, -8); c.stroke(); }
      if (o.trim) { c.fillStyle = o.trim; c.fillRect(-1.6, -24 + up, 3.2, 17); c.fillRect(-8 * wd, -9.4, 16 * wd, 1.8); } if (o.belt) { c.fillStyle = o.belt; c.fillRect(-8.4 * wd, -13, 16.8 * wd, 2.8); c.fillStyle = '#e9c45b'; c.fillRect(-1.8, -13.4, 3.6, 3.6); }
      if (o.plate) { var pg = c.createLinearGradient(-7, -24, 7, -12); pg.addColorStop(0, '#f3f6fa'); pg.addColorStop(0.5, '#a9b4c2'); pg.addColorStop(1, '#6b7686'); c.fillStyle = pg; c.beginPath(); c.moveTo(-6.5 * wd, -24 + up); c.lineTo(6.5 * wd, -24 + up); c.lineTo(5.5 * wd, -14 + up); c.lineTo(0, -11.5 + up); c.lineTo(-5.5 * wd, -14 + up); c.closePath(); c.fill(); }
      var hy = -32 + up, hg = c.createRadialGradient(-2.6, hy - 3, 1, 0, hy, 9); hg.addColorStop(0, A.css(A.mix(A.hex(sk), [255, 255, 255], 0.35))); hg.addColorStop(0.6, sk); hg.addColorStop(1, A.css2(sk, 0.72)); c.fillStyle = hg; c.beginPath(); c.ellipse(0.6, hy, 7.6, 8, 0, 0, 6.283); c.fill();
      if (o.helm === 'skull') { c.fillStyle = '#241d1a'; c.beginPath(); c.ellipse(-1.6, hy + 0.4, 2.1, 2.6, 0, 0, 6.283); c.ellipse(4.6, hy + 0.4, 2, 2.5, 0, 0, 6.283); c.fill(); c.fillStyle = o.eye || '#ff5a3c'; c.beginPath(); c.arc(-1.4, hy + 0.6, 1.1, 0, 6.283); c.arc(4.7, hy + 0.6, 1.1, 0, 6.283); c.fill(); c.strokeStyle = '#241d1a'; c.lineWidth = 0.9; c.beginPath(); for (i = 0; i < 4; i++) { c.moveTo(-1 + i * 2, hy + 4.4); c.lineTo(-1 + i * 2, hy + 7); } c.stroke(); }
      else { c.fillStyle = '#241a16'; c.beginPath(); c.ellipse(-0.4, hy + 0.6, 1.1, 1.5, 0, 0, 6.283); c.ellipse(4.4, hy + 0.6, 1.1, 1.5, 0, 0, 6.283); c.fill(); if (o.beard) { c.fillStyle = o.beard; c.beginPath(); c.ellipse(1.8, hy + 5.5, 5.4, 4.2, 0, 0, 3.15); c.fill(); } if (o.mask) { c.fillStyle = o.mask; c.beginPath(); c.moveTo(-6.6, hy + 2.4); c.quadraticCurveTo(1, hy + 4, 8, hy + 2.2); c.quadraticCurveTo(7, hy + 8.4, 1, hy + 8.6); c.quadraticCurveTo(-5, hy + 8.2, -6.6, hy + 2.4); c.fill(); } }
      if (o.hair && !o.hood) { c.fillStyle = o.hair; c.beginPath(); c.moveTo(-7.4, hy + 3); c.quadraticCurveTo(-9.6, hy - 10, 1, hy - 9.6); c.quadraticCurveTo(9.4, hy - 8.6, 8, hy - 1.4); c.quadraticCurveTo(5, hy - 5.4, -2.4, hy - 4.4); c.quadraticCurveTo(-5, hy - 2.4, -5.4, hy + 3.4); c.closePath(); c.fill(); }
      if (o.hood) { var hh = A.hex(o.hood), qg = c.createLinearGradient(-9, hy - 8, 9, hy + 6); qg.addColorStop(0, A.css(A.mix(hh, [255, 255, 255], 0.25))); qg.addColorStop(1, A.css(A.mul(hh, 0.6))); c.fillStyle = qg; c.beginPath(); c.moveTo(-8.6, hy + 7); c.quadraticCurveTo(-12, hy - 11, 1.6, hy - 11.4); c.quadraticCurveTo(12, hy - 9.6, 9.2, hy + 3); c.quadraticCurveTo(8.6, hy - 5.6, 1.4, hy - 6); c.quadraticCurveTo(-4.6, hy - 5.4, -4.4, hy + 6.6); c.closePath(); c.fill(); }
      if (o.helm === 'iron' || o.helm === 'horn' || o.helm === 'crown') { var ig = c.createLinearGradient(-8, hy - 9, 9, hy); ig.addColorStop(0, '#f4f7fb'); ig.addColorStop(0.5, o.helmC || '#a3afbe'); ig.addColorStop(1, '#5c6675'); c.fillStyle = ig; c.beginPath(); c.arc(0.6, hy - 1, 8.8, Math.PI, 0); c.lineTo(9.4, hy + 0.4); c.lineTo(-8.2, hy + 0.4); c.closePath(); c.fill(); c.fillStyle = '#6b7686'; c.fillRect(2.4, hy - 1.4, 2, 5.4); if (o.plume) { c.fillStyle = o.plume; c.beginPath(); c.moveTo(0, hy - 9.4); c.quadraticCurveTo(-9, hy - 17, -12, hy - 7); c.quadraticCurveTo(-7, hy - 10, 0, hy - 8); c.fill(); } }
      if (o.helm === 'horn') { c.fillStyle = '#f1e6cc'; c.beginPath(); c.moveTo(-7, hy - 5); c.quadraticCurveTo(-14, hy - 7, -13, hy - 14); c.quadraticCurveTo(-9, hy - 10, -4, hy - 8.6); c.moveTo(8, hy - 5); c.quadraticCurveTo(15, hy - 7, 14, hy - 14); c.quadraticCurveTo(10, hy - 10, 5, hy - 8.6); c.fill(); }
      if (o.helm === 'crown') { c.fillStyle = '#ffce3d'; c.beginPath(); c.moveTo(-7.6, hy - 3); c.lineTo(-9, hy - 12); c.lineTo(-4, hy - 8); c.lineTo(0.6, hy - 14); c.lineTo(5, hy - 8); c.lineTo(10, hy - 12); c.lineTo(8.8, hy - 3); c.closePath(); c.fill(); }
      if (o.helm === 'cap' || o.helm === 'hat') { c.fillStyle = o.helmC || '#8a3b2a'; c.beginPath(); c.arc(0.6, hy - 3, 7.8, Math.PI, 0); c.closePath(); c.fill(); c.beginPath(); c.ellipse(1.4, hy - 3, o.helm === 'hat' ? 12.5 : 10, 2.4, 0, 0, 6.283); c.fill(); }
    }, rim || '#1a1622', 1.4);
  };

  K.setMute = function (v) { muted = v; try { localStorage.setItem('t10-mute', v ? '1' : '0'); } catch (e) {} }; K.isMuted = function () { return muted; };
  K.run = function (game) {
    G = K.G = game; cv = document.getElementById('cv'); ctx = cv.getContext('2d'); var mb = document.getElementById('mute'); function mt() { mb.textContent = muted ? L('音 切', 'Sound off') : L('音 入', 'Sound on'); } mb.addEventListener('click', function () { K.setMute(!muted); audio(); mt(); }); mt(); var hb = document.getElementById('help'); if (hb) { hb.textContent = L('？ やり方', '? Help'); hb.addEventListener('click', function () { audio(); K.openHelp(); }); } fit(); window.addEventListener('resize', fit);
    cv.addEventListener('pointerdown', onDown); cv.addEventListener('pointermove', onMove); cv.addEventListener('pointerup', onUp); cv.addEventListener('pointercancel', onUp); cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    document.addEventListener('keydown', function (e) { audio(); var k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (/^(Arrow| |Enter)/.test(k)) e.preventDefault(); if (e.repeat) return; K.keys[k] = true; if (K.state === 'play') { if (G.onKey) G.onKey(k); } else if (K.state === 'choose' && /^[1-9]$/.test(k)) { var o = K.card, i = +k - 1; if (o.opts[i] && !o.opts[i].off) { closeCard(); S.up(); o.cb(i); } } else if (k === 'Enter' || k === ' ') { var b = K.hits.filter(function (h) { return h.id === (K.state === 'title' ? 'start' : K.state === 'intro' ? 'go' : K.state === 'help' ? 'hclose' : 'again'); })[0]; if (b && b.cb) b.cb(); } });
    document.addEventListener('keyup', function (e) { K.keys[e.key.length === 1 ? e.key.toLowerCase() : e.key] = false; }); window.addEventListener('blur', function () { K.keys = {}; });
    if (G.setup) G.setup(); requestAnimationFrame(frame);
  };
})();
