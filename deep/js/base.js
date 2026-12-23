/* 土台：画面・指とキーの操作・手応え・音・文字とボタン・人の絵・保存。
   ミニゲーム版の js/core.js を写して、画面いっぱい・カメラ・重ねる画面に合うように作り替えたもの（元の部品は変えていない）。
   K.W / K.H は画面の大きさ（論理px）。縦長の画面は幅 420 固定で高さがのび、横長の画面は高さ 700 固定で幅がのびる。 */
(function () {
  'use strict';
  var LANG = document.documentElement.lang === 'en' ? 'en' : 'ja';
  var K = window.K = { W: 420, H: 720, t: 0, lang: LANG, parts: [], nums: [], rings: [], debris: [], hits: [], shakeA: 0, shx: 0, shy: 0, flashA: 0, flashC: '#fff', stopT: 0, slowT: 0, slowK: 1, down: false, px: 210, py: 360, mouse: false, keys: {}, press: null, guard: 0, stick: { x: 0, y: 0, m: 0, ax: 0, ay: 0, on: false } };
  window.L = K.L = function (ja, en) { return LANG === 'en' ? en : ja; };
  var E = window.E = { W: 420, H: 720 }; // art.js が使う分だけ
  E.rr = K.rr = function (c, x, y, w, h, r) { r = Math.max(0, Math.min(r, w / 2, h / 2)); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
  E.clamp = K.clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  K.rnd = function (a, b) { return a + Math.random() * (b - a); };
  K.irnd = function (a, b) { return Math.floor(a + Math.random() * (b - a + 1)); };
  K.pick = function (a) { return a[Math.floor(Math.random() * a.length)]; };
  K.shuffle = function (a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  // 重みつきで選ぶ：[[値, 重み], …]
  K.weigh = function (a) { var s = 0, i; for (i = 0; i < a.length; i++) s += a[i][1]; var r = Math.random() * s; for (i = 0; i < a.length; i++) { r -= a[i][1]; if (r <= 0) return a[i][0]; } return a[a.length - 1][0]; };
  K.dist = function (a, b) { return Math.hypot(a.x - b.x, a.y - b.y); };
  K.angd = function (a, b) { var d = (b - a) % 6.28319; if (d > 3.14159) d -= 6.28319; if (d < -3.14159) d += 6.28319; return d; };

  /* ---- 音 ---- */
  var ac = null, out = null, muted = false, nbuf = null;
  try { muted = localStorage.getItem('deep-mute') === '1'; } catch (e) {}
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
    if (!mus || muted || !ac || K.hush) { mNext = 0; return; }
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
  K.drawNums = function (c) { K.nums.forEach(function (p) { var sc = p.p < 0.09 ? 0.6 + p.p / 0.09 * 0.75 : p.p < 0.17 ? 1.35 - (p.p - 0.09) / 0.08 * 0.35 : 1; c.globalAlpha = Math.min(1, p.l * 2.4); K.text(c, p.s, p.x, p.y, p.z * sc, p.c, 'center', '#121826'); }); c.globalAlpha = 1; };
  K.stepFx = stepFx; K.clearFx = function () { K.parts = []; K.nums = []; K.rings = []; K.debris = []; K.shakeA = K.flashA = K.stopT = K.slowT = 0; };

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

  /* ---- 保存（使えない時はその場だけ覚える） ---- */
  var KEY = 'deep-save-1', memo = null; K.canSave = true;
  try { localStorage.setItem('deep-test', '1'); localStorage.removeItem('deep-test'); } catch (e) { K.canSave = false; }
  K.read = function () { try { var v = localStorage.getItem(KEY); if (v) return JSON.parse(v); } catch (e) {} return memo ? JSON.parse(memo) : null; };
  K.write = function (o) { var s = JSON.stringify(o); memo = s; try { localStorage.setItem(KEY, s); K.canSave = true; } catch (e) { K.canSave = false; } };

  /* ---- 画面と操作 ---- */
  var cv, ctx, G, scale = 1, dpr = 1, last = 0;
  function fit() {
    var b = cv.parentNode.getBoundingClientRect(), bw = Math.max(200, b.width), bh = Math.max(200, b.height), as = bw / bh;
    if (as < 0.62) { K.W = 420; K.H = Math.round(K.clamp(420 / as, 677, 940)); } else { K.H = 700; K.W = Math.round(K.clamp(700 * as, 434, 1260)); }
    scale = Math.min(bw / K.W, bh / K.H); dpr = Math.min(2, window.devicePixelRatio || 1); var px = K.W * scale * K.H * scale; if (px * dpr * dpr > 3.2e6) dpr = Math.max(1, Math.sqrt(3.2e6 / px)); if (px > 3.2e6) dpr = Math.sqrt(3.2e6 / px);
    cv.style.width = K.W * scale + 'px'; cv.style.height = K.H * scale + 'px'; cv.width = Math.round(K.W * scale * dpr); cv.height = Math.round(K.H * scale * dpr); K.z = scale * dpr;
  }
  function pt(e) { var r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * K.W, y: (e.clientY - r.top) / r.height * K.H }; }
  function hit(x, y) { for (var i = K.hits.length - 1; i >= 0; i--) { var b = K.hits[i]; if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b; } return null; }
  function onDown(e) {
    e.preventDefault(); audio(); var p = pt(e), b = hit(p.x, p.y);
    if (K.pid !== undefined && K.down && e.pointerId !== K.pid) { if (b) { if (b.cb && !(K.guard > 0)) b.cb(p.x, p.y); } else if (G.onTap && !G.modal()) G.onTap(p.x, p.y, true); return; } // 2本目の指
    K.pid = e.pointerId; K.down = true; K.mouse = e.pointerType === 'mouse'; K.px = K.sx = p.x; K.py = K.sy = p.y; K.downT = K.t; K.moved = 0; try { cv.setPointerCapture(e.pointerId); } catch (x) {}
    K.press = b ? b.id : null; if (b) { K.stick.on = false; return; } var s = K.stick; s.on = !G.modal(); s.ax = p.x; s.ay = p.y; s.x = s.y = s.m = 0;
  }
  function onMove(e) { var p = pt(e); if (K.down && e.pointerId !== K.pid) return; if (e.pointerType === 'mouse') K.mouse = true; if (!K.down) { K.px = p.x; K.py = p.y; return; } K.moved = Math.max(K.moved, Math.hypot(p.x - K.sx, p.y - K.sy)); K.px = p.x; K.py = p.y; if (K.press || !K.stick.on) return; var s = K.stick, dx = p.x - s.ax, dy = p.y - s.ay, d = Math.hypot(dx, dy), R = 38; if (d > R) { s.ax = p.x - dx / d * R; s.ay = p.y - dy / d * R; } s.m = Math.min(1, d / 22); if (d > 3) { s.x = dx / d; s.y = dy / d; } else s.m = 0; }
  function onUp(e) {
    audio(); if (e.pointerId !== K.pid) return; var p = pt(e), was = K.down; K.down = false; K.pid = undefined; K.stick.on = false; K.stick.m = 0; if (!was) return;
    if (K.press) { var b = hit(p.x, p.y), id = K.press; K.press = null; if (b && b.id === id && b.cb && !(K.guard > 0) && e.type !== 'pointercancel') b.cb(p.x, p.y); return; }
    if (e.type !== 'pointercancel' && K.moved < 10 && K.t - K.downT < 0.28 && G.onTap && !G.modal()) G.onTap(p.x, p.y, false);
  }
  K.drop = function () { K.down = false; K.press = null; K.stick.on = false; K.stick.m = 0; K.guard = 0.12; }; // 画面を切りかえた時に指を離したことにする
  // 移動の向き：指のスティック・キー・（マウスは押している間、狙いの場所へ）。from は画面の中の主人公の位置
  K.dir = function (from) { var k = K.keys, x = (k.ArrowRight || k.d ? 1 : 0) - (k.ArrowLeft || k.a ? 1 : 0), y = (k.ArrowDown || k.s ? 1 : 0) - (k.ArrowUp || k.w ? 1 : 0); if (x || y) { var d = Math.hypot(x, y); return { x: x / d, y: y / d, m: 1 }; } if (K.mouse && K.down && !K.press && K.stick.on && from) { var dx = K.px - from.x, dy = K.py - from.y, q = Math.hypot(dx, dy); return q < 6 ? { x: 0, y: 0, m: 0 } : { x: dx / q, y: dy / q, m: Math.min(1, q / 26) }; } return K.stick.on ? K.stick : { x: 0, y: 0, m: 0 }; };
  K.drawStick = function (c) { var s = K.stick; if (!s.on || K.mouse || !K.down) return; c.globalAlpha = 0.5; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(s.ax, s.ay, 38, 0, 6.283); c.stroke(); c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.arc(s.ax + s.x * s.m * 30, s.ay + s.y * s.m * 30, 15, 0, 6.283); c.fill(); c.globalAlpha = 1; };
  function frame(ts) {
    var raw = Math.min(0.033, Math.max(0, (ts - last) / 1000 || 0)); last = ts; K.t += raw; K.guard = Math.max(0, K.guard - raw); var dt = raw, run = !G.modal();
    if (run) { if (K.stopT > 0) { K.stopT -= raw; dt = 0; } else if (K.slowT > 0) { K.slowT -= raw; dt *= K.slowK; } if (dt > 0) { G.update(dt); stepFx(dt); } }
    if (G.tick) G.tick(raw); K.shakeA *= Math.pow(0.0009, raw); if (K.shakeA < 0.25) K.shakeA = 0; K.flashA = Math.max(0, K.flashA - raw * 2.4); runMusic();
    K.hits = []; var z = cv.width / K.W; ctx.setTransform(z, 0, 0, z, 0, 0); K.shx = (Math.random() * 2 - 1) * K.shakeA; K.shy = (Math.random() * 2 - 1) * K.shakeA; G.draw(ctx);
    requestAnimationFrame(frame);
  }
  K.setMute = function (v) { muted = v; try { localStorage.setItem('deep-mute', v ? '1' : '0'); } catch (e) {} if (!v) audio(); }; K.isMuted = function () { return muted; };
  K.run = function (game) {
    G = K.G = game; cv = document.getElementById('cv'); ctx = cv.getContext('2d'); fit(); window.addEventListener('resize', fit);
    cv.addEventListener('pointerdown', onDown); cv.addEventListener('pointermove', onMove); cv.addEventListener('pointerup', onUp); cv.addEventListener('pointercancel', onUp); cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    document.addEventListener('keydown', function (e) { audio(); var k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (/^(Arrow| |Enter|Tab|Escape)/.test(k)) e.preventDefault(); if (e.repeat) return; K.keys[k] = true; if (G.onKey) G.onKey(k); });
    document.addEventListener('keyup', function (e) { K.keys[e.key.length === 1 ? e.key.toLowerCase() : e.key] = false; }); window.addEventListener('blur', function () { K.keys = {}; });
    if (G.setup) G.setup(); requestAnimationFrame(frame);
  };
})();
