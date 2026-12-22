/* 地図おり紙（試作・1面）
   地図の帯（列か行）を折りこんで隠すと、その両側がぴったりくっつく。切れた道どうしをつないで旅人を歩かせる。
   たて・よこのクリップが1本ずつ。3つの名所をめぐってから温泉宿へ。答えは5回折れば足りる（探索で確認済み）。 */
(function () {
  'use strict';
  var C = 7, R = 8, TS = 54, CX = 210, CY = 322, MAXF = 12, MAXW = 3;
  var TER = ['...^..f', '...^...', '...^^..', '...^...', '~~~~...', '...~~~~', '...^...', '..f^...'];
  var ED = [[6, 2, 10, 0, 4, 6, 0], [3, 8, 9, 0, 11, 15, 8], [6, 12, 2, 0, 0, 2, 8], [5, 2, 6, 0, 15, 12, 12], [0, 0, 0, 0, 5, 3, 1], [4, 8, 6, 0, 0, 0, 0], [6, 14, 1, 0, 14, 13, 0], [3, 1, 0, 0, 10, 11, 9]];
  var START = 2, GOAL = 15, SPOTS = [27, 42, 32];
  var NAMES = [{ ja: '風車', en: 'Windmill' }, { ja: '灯台', en: 'Lighthouse' }, { ja: '石の塔', en: 'Stone tower' }];
  var DIRS = [[1, -1, 0, 4], [2, 0, 1, 8], [4, 1, 0, 1], [8, 0, -1, 2]];
  var S, desk, map, BV = { x: 14, y: 640, w: 190, h: 56 }, BH = { x: 216, y: 640, w: 190, h: 56 };

  /* ---- 絵 ---- */
  function ter(r, c) { r = E.clamp(r, 0, R - 1); c = E.clamp(c, 0, C - 1); return TER[r][c]; }
  function mapArt() {
    var W = C * TS, H = R * TS, grassA = [173, 200, 118], grassB = [204, 215, 142], sand = [236, 219, 168], wa = [88, 168, 200], wb = [132, 203, 220];
    var px = A.pixels(W, H, function (x, y) {
      var n1 = A.fbm(x * 0.05, y * 0.05, 3) - 0.5, n2 = A.fbm(x * 0.05, y * 0.05, 9) - 0.5, u = x + n1 * 26, v = y + n2 * 26, t = ter(Math.floor(v / TS), Math.floor(u / TS));
      var g = A.mix(grassA, grassB, A.fbm(x * 0.022, y * 0.022, 5)), k = 1 + (A.noise(x * 0.4, y * 0.4, 8) - 0.5) * 0.1, col = g;
      if (t === '~') { // 岸からの距離で色を変える
        var near = 0; for (var i = 0; i < 8; i++) { var a = i * 0.785; if (ter(Math.floor((v + Math.sin(a) * 9) / TS), Math.floor((u + Math.cos(a) * 9) / TS)) !== '~') near++; }
        col = near > 2 ? A.mix(sand, wb, 0.35) : A.mix(wa, wb, A.fbm(x * 0.03, y * 0.12, 4)); if (near > 4) col = sand;
      } else if (t === '^') col = A.mix(g, [176, 160, 128], 0.55);
      else if (t === 'f') col = A.mix(g, [96, 146, 78], 0.5);
      var paper = 0.95 + A.fbm(x * 0.12, y * 0.12, 21) * 0.1; return A.mul(col, k * paper);
    }, 1.15);
    return A.layer(W, H, function (c) {
      c.drawImage(px, 0, 0, W, H); var r, q, rn = A.rng(5);
      c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1.3; // 川の波
      for (r = 0; r < R; r++) for (q = 0; q < C; q++) if (TER[r][q] === '~') for (var i = 0; i < 4; i++) { var wx = q * TS + 8 + rn() * 34, wy = r * TS + 10 + rn() * 34; c.beginPath(); c.moveTo(wx, wy); c.quadraticCurveTo(wx + 4, wy - 3, wx + 8, wy); c.quadraticCurveTo(wx + 12, wy + 3, wx + 16, wy); c.stroke(); }
      // 方眼（折る目安）
      c.strokeStyle = 'rgba(90,60,20,.38)'; c.lineWidth = 1; c.setLineDash([3, 4]); for (q = 1; q < C; q++) { c.beginPath(); c.moveTo(q * TS, 0); c.lineTo(q * TS, H); c.stroke(); } for (r = 1; r < R; r++) { c.beginPath(); c.moveTo(0, r * TS); c.lineTo(W, r * TS); c.stroke(); } c.setLineDash([]);
      // 道
      [[15, '#8c6a3f'], [11, '#efdcae']].forEach(function (st) {
        c.strokeStyle = st[1]; c.lineWidth = st[0];
        for (r = 0; r < R; r++) for (q = 0; q < C; q++) if (ED[r][q]) {
          var e = ED[r][q], x = q * TS, y = r * TS, m = TS / 2; c.save(); c.beginPath(); c.rect(x, y, TS, TS); c.clip(); c.lineCap = 'round'; c.beginPath();
          var P = [[1, m, 0], [2, TS, m], [4, m, TS], [8, 0, m]].filter(function (p) { return e & p[0]; });
          if (P.length === 2 && e !== 5 && e !== 10) { c.moveTo(x + P[0][1], y + P[0][2]); c.quadraticCurveTo(x + m, y + m, x + P[1][1], y + P[1][2]); }
          else P.forEach(function (p) { c.moveTo(x + m, y + m); c.lineTo(x + p[1], y + p[2]); });
          c.stroke(); c.restore();
        }
      });
      // 山と森
      for (r = 0; r < R; r++) for (q = 0; q < C; q++) {
        var bx = q * TS, by = r * TS;
        if (TER[r][q] === '^') [[17, 32, 25], [38, 40, 20], [27, 50, 18]].forEach(function (m, i) { mountain(c, bx + m[0] + rn() * 4 - 2, by + m[1], m[2], i + r * 7 + q); });
        if (TER[r][q] === 'f') for (i = 0; i < 7; i++) A.tree(c, bx + 9 + (i % 3) * 17 + rn() * 5, by + 20 + Math.floor(i / 3) * 14 + rn() * 4, 21, 'pine', i + r, [62, 122, 74]);
        if (TER[r][q] === '.') for (i = 0; i < 2; i++) { var tx = bx + (rn() < 0.5 ? 7 : 47), ty = by + (rn() < 0.5 ? 13 : 51); if (rn() < 0.45) A.tree(c, tx, ty, 13, 'round', i + r * 9 + q, [108, 160, 78]); }
      }
      c.strokeStyle = 'rgba(120,90,50,.55)'; c.lineWidth = 2; c.strokeRect(3, 3, W - 6, H - 6);
      A.grain(c, W, H, 33, 0.07, 0.6, 0.6);
    });
  }
  function mountain(c, x, y, s, seed) {
    var r = A.rng(seed + 40), top = y - s * (1 + r() * 0.2); c.fillStyle = 'rgba(60,50,30,.18)'; c.beginPath(); c.ellipse(x + 3, y, s * 0.8, s * 0.16, 0, 0, 6.283); c.fill();
    c.fillStyle = '#c9b592'; c.beginPath(); c.moveTo(x - s * 0.75, y); c.lineTo(x - s * 0.2, top + s * 0.38); c.lineTo(x, top); c.lineTo(x + s * 0.12, y); c.closePath(); c.fill();
    c.fillStyle = '#8d7a62'; c.beginPath(); c.moveTo(x, top); c.lineTo(x + s * 0.32, top + s * 0.42); c.lineTo(x + s * 0.75, y); c.lineTo(x + s * 0.05, y); c.lineTo(x + s * 0.1, top + s * 0.5); c.closePath(); c.fill();
    c.fillStyle = '#fbfaf5'; c.beginPath(); c.moveTo(x, top); c.lineTo(x + s * 0.2, top + s * 0.26); c.lineTo(x + s * 0.06, top + s * 0.22); c.lineTo(x - s * 0.03, top + s * 0.34); c.lineTo(x - s * 0.15, top + s * 0.28); c.closePath(); c.fill();
  }
  function spot(c, i, x, y, done) { // 名所の絵（タイル中央の少し上）
    c.save(); c.translate(x, y); if (done) c.globalAlpha = 0.95; A.shadow(c, 3, 8, 13, 4, 0.3);
    if (i === 0) { c.fillStyle = '#f7efe0'; c.beginPath(); c.moveTo(-7, 8); c.lineTo(-4.5, -12); c.lineTo(4.5, -12); c.lineTo(7, 8); c.fill(); c.fillStyle = '#b9462f'; c.beginPath(); c.moveTo(-6, -11); c.lineTo(0, -19); c.lineTo(6, -11); c.fill(); c.save(); c.translate(0, -11); c.rotate(E.t * 0.7); c.fillStyle = '#6f5238'; for (var k = 0; k < 4; k++) { c.rotate(1.5708); c.fillRect(-0.8, 0, 1.6, 15); c.fillStyle = '#fffaf0'; c.fillRect(0.6, 4, 4, 11); c.fillStyle = '#6f5238'; } c.restore(); }
    if (i === 1) { for (k = 0; k < 4; k++) { c.fillStyle = k % 2 ? '#d8453a' : '#fff'; var w0 = 6.4 - k * 0.8; c.beginPath(); c.moveTo(-w0, 8 - k * 6); c.lineTo(w0, 8 - k * 6); c.lineTo(w0 - 0.8, 2 - k * 6); c.lineTo(-w0 + 0.8, 2 - k * 6); c.fill(); } c.fillStyle = '#ffe27a'; c.fillRect(-3.2, -21, 6.4, 5); c.fillStyle = '#a5281f'; c.beginPath(); c.moveTo(-5, -21); c.lineTo(0, -27); c.lineTo(5, -21); c.fill(); }
    if (i === 2) { [[9, 5], [7.5, -2], [6, -9], [4.5, -15]].forEach(function (q, j) { c.fillStyle = '#8f8c86'; c.fillRect(-q[0] + 2, q[1] - 3, q[0] * 2 - 4, 6); c.fillStyle = '#5f6a73'; c.beginPath(); c.moveTo(-q[0], q[1]); c.lineTo(-q[0] + 3, q[1] - 4); c.lineTo(q[0] - 3, q[1] - 4); c.lineTo(q[0], q[1]); c.fill(); }); c.fillStyle = '#c9a24a'; c.fillRect(-0.8, -25, 1.6, 7); }
    c.restore();
    if (done) { c.strokeStyle = '#d23c2a'; c.lineWidth = 2.2; c.beginPath(); c.arc(x + 15, y - 14, 8, 0, 6.283); c.fillStyle = 'rgba(255,255,255,.9)'; c.fill(); c.stroke(); c.beginPath(); c.moveTo(x + 11, y - 14); c.lineTo(x + 14, y - 11); c.lineTo(x + 19, y - 18); c.stroke(); }
  }
  function inn(c, x, y) { A.house(c, x, y + 9, 30, '#3f6f8f', '#fff3dc', { lit: true, noChimney: true }); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 2.2; c.lineCap = 'round'; for (var i = -1; i < 2; i++) { var o = Math.sin(E.t * 2 + i) * 1.5; c.beginPath(); c.moveTo(x + i * 7, y - 18); c.quadraticCurveTo(x + i * 7 + 4 + o, y - 23, x + i * 7, y - 27); c.quadraticCurveTo(x + i * 7 - 4 + o, y - 31, x + i * 7, y - 35); c.stroke(); } }

  /* ---- 折りとつながり ---- */
  function vis(r, c) { return !(S.v && c >= S.v[0] && c <= S.v[1]) && !(S.h && r >= S.h[0] && r <= S.h[1]); }
  function nb(p, d) { // となりのマス（折りこんだ帯は飛びこす）。道が両側から来ているときだけつながる
    var r = p / C | 0, c = p % C; if (!(ED[r][c] & d[0])) return -1; r += d[1]; c += d[2]; while (r >= 0 && r < R && c >= 0 && c < C && !vis(r, c)) { r += d[1]; c += d[2]; }
    return r < 0 || r >= R || c < 0 || c >= C || !(ED[r][c] & d[3]) ? -1 : r * C + c;
  }
  function path(a, b) { var from = {}, q = [a]; from[a] = -1; while (q.length) { var p = q.shift(); if (p === b) { var o = []; while (p !== a) { o.unshift(p); p = from[p]; } return o; } DIRS.forEach(function (d) { var n = nb(p, d); if (n >= 0 && from[n] === undefined) { from[n] = p; q.push(n); } }); } return null; }
  function layout() { // 列・行の画面上の位置（折りかけの幅も反映）
    var i, w = 0, h = 0; for (i = 0; i < C; i++) w += S.cw[i] * TS; for (i = 0; i < R; i++) h += S.rh[i] * TS; S.x0 = CX - w / 2; S.y0 = CY - h / 2; S.w = w; S.hh = h; var x = S.x0, y = S.y0;
    S.cx = []; S.ry = []; for (i = 0; i < C; i++) { S.cx.push(x); x += S.cw[i] * TS; } S.cx.push(x); for (i = 0; i < R; i++) { S.ry.push(y); y += S.rh[i] * TS; } S.ry.push(y);
  }
  function pos(p) { var r = p / C | 0, c = p % C; return { x: S.cx[c] + S.cw[c] * TS / 2, y: S.ry[r] + S.rh[r] * TS / 2 }; }
  function cellAt(x, y) { var c = -1, r = -1, i; for (i = 0; i < C; i++) if (S.cw[i] > 0.5 && x >= S.cx[i] && x < S.cx[i + 1]) c = i; for (i = 0; i < R; i++) if (S.rh[i] > 0.5 && y >= S.ry[i] && y < S.ry[i + 1]) r = i; return { c: c, r: r }; }
  function open(ax) { if (!S[ax]) return; S[ax] = null; E.noise(0.2, 0.12, 3000, 'highpass'); E.sfx(300, 0.15, 'triangle', 0.05, 1.6); }
  function fold(ax, a, b) {
    var t = ax === 'v' ? S.at % C : S.at / C | 0; if (t >= a && t <= b) { E.say({ ja: '旅人のいる所は折りこめない', en: 'You can’t fold the traveler away' }); E.sfx(180, 0.15, 'square', 0.04); return; }
    S[ax] = [a, b]; S.folds++; E.noise(0.28, 0.2, 2600, 'highpass'); E.sfx(520, 0.12, 'triangle', 0.06, 0.6);
    if (S.folds > MAXF) { E.shake(8); E.lose({ ja: '折りすぎて、地図がやぶれてしまった。', en: 'Too many folds. The map tore.' }); }
  }

  E.run({
    id: 'fold', accent: '#c4622d', name: { ja: '地図おり紙', en: 'Map Folding' },
    goal: { ja: '名所を3つめぐって、温泉宿へ', en: 'Visit 3 sights, then the inn' },
    goalLong: { ja: '地図を折って道をつなぎ、名所を3つめぐってから温泉宿へ。', en: 'Fold the map to join roads. Visit 3 sights, then reach the inn.' },
    howto: [
      { ja: '地図の上を<b>横か、たてになぞる</b>と、なぞった帯（3マスまで）が折りこまれて消え、両側がくっつく。', en: '<b>Swipe across or down</b> the map. That strip (up to 3 squares) folds away and both sides meet.' },
      { ja: '道の切れ目どうしが合うと、つながる。<b>行きたい場所をタップ</b>すると旅人が歩く。', en: 'Roads join where their ends line up. <b>Tap a place</b> to walk there.' },
      { ja: 'クリップはたて用とよこ用が1本ずつ。下のボタンでいつでもひらける。', en: 'You have one clip for each direction. Open a fold any time with the buttons below.' }],
    tips: [
      { ja: '名所の列や行を折りこむと、名所も消える。旅人が渡ったら、ひらけば元の場所に残る。', en: 'Folding hides sights too. Cross over, then unfold: the traveler stays on the far side.' },
      { ja: '川や山のぎりぎりで切れている道を探し、その間だけを折りこもう。1マスだけの折りも使える。', en: 'Look for roads that stop at the river or ridge and fold only what lies between. One-square folds count too.' },
      { ja: '最初は左から2列目だけを折る。次に、左から2〜4列目を折ると山をこえられる。', en: 'First fold only the 2nd column. Then fold columns 2 to 4 to cross the ridge.' }],
    setup: function () {
      desk = A.layer(420, 720, function (c, w, h) { A.wood(c, w, h, '#b98a5a', 92, false, 8); var g = c.createRadialGradient(210, 320, 120, 210, 360, 520); g.addColorStop(0, 'rgba(255,240,205,.3)'); g.addColorStop(1, 'rgba(40,20,5,.38)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }, 1.5);
      map = mapArt();
    },
    init: function () { S = this._ = { at: START, v: null, h: null, folds: 0, got: [false, false, false], cw: [1, 1, 1, 1, 1, 1, 1], rh: [1, 1, 1, 1, 1, 1, 1, 1], walk: [], wk: 0, sel: null, dir: 1, t: 0 }; layout(); },
    hud: function (c) {
      for (var i = 0; i < 3; i++) { c.globalAlpha = S.got[i] ? 1 : 0.35; c.fillStyle = S.got[i] ? '#d23c2a' : '#8b9aa7'; c.beginPath(); c.arc(22 + i * 25, 46, 9.5, 0, 6.283); c.fill(); E.label(c, S.got[i] ? '✓' : String(i + 1), 22 + i * 25, 47, 12, '#fff', 'center', 800); } c.globalAlpha = 1;
      E.label(c, { ja: '折れる回数 あと' + Math.max(0, MAXF - S.folds), en: Math.max(0, MAXF - S.folds) + ' folds left' }, 98, 46, 13, MAXF - S.folds < 4 ? '#c0341d' : '#33475a', 'left', 700);
    },
    update: function (dt) {
      var i, k = 1 - Math.pow(0.0006, dt); for (i = 0; i < C; i++) { var a = S.v && i >= S.v[0] && i <= S.v[1] ? 0 : 1; S.cw[i] += (a - S.cw[i]) * k; if (Math.abs(a - S.cw[i]) < 0.004) S.cw[i] = a; } for (i = 0; i < R; i++) { a = S.h && i >= S.h[0] && i <= S.h[1] ? 0 : 1; S.rh[i] += (a - S.rh[i]) * k; if (Math.abs(a - S.rh[i]) < 0.004) S.rh[i] = a; }
      layout();
      if (S.walk.length) {
        S.wk += dt * 3.4; var p = pos(S.at), q = pos(S.walk[0]); if (Math.abs(q.x - p.x) > 2) S.dir = q.x > p.x ? 1 : -1;
        if (Math.floor(S.wk * 2) !== S.stp) { S.stp = Math.floor(S.wk * 2); E.sfx(190 + 30 * (S.stp % 2), 0.05, 'triangle', 0.03); }
        if (S.wk >= 1) {
          S.wk = 0; S.at = S.walk.shift(); i = SPOTS.indexOf(S.at); p = pos(S.at);
          if (i >= 0 && !S.got[i]) { S.got[i] = true; E.ring(p.x, p.y, '#ffd166', 46); E.burst(p.x, p.y - 8, '#ffd166', 16, 170, 3); E.text(p.x, p.y - 34, { ja: NAMES[i].ja + 'に到着！', en: NAMES[i].en + '!' }, '#fff', 17); [0, 1, 2].forEach(function (n) { E.sfx(523 + n * 131, 0.14, 'triangle', 0.07, 0, n * 0.08); }); }
          if (S.at === GOAL && !S.walk.length) { if (S.got[0] && S.got[1] && S.got[2]) E.win({ stars: S.folds <= 5 ? 3 : S.folds <= 8 ? 2 : 1, lines: [{ ja: S.folds + '回折って到着。' + (S.folds <= 5 ? 'むだのない折り方です。' : '5回で行ける道もあります。'), en: 'You used ' + S.folds + ' folds.' + (S.folds <= 5 ? ' That is the shortest way.' : ' It can be done in 5.') }] }); else E.say({ ja: '先に名所を3つめぐろう', en: 'Visit all 3 sights first' }); }
        }
      }
    },
    onDown: function (x, y) {
      if (E.hit(BV, x, y)) { open('v'); return; } if (E.hit(BH, x, y)) { open('h'); return; }
      var q = cellAt(x, y); S.sel = q.c < 0 || q.r < 0 ? null : { x: x, y: y, c: q.c, r: q.r, ax: null, a: 0, b: 0 };
    },
    onMove: function (x, y, E, down) {
      var s = S.sel; if (!down || !s) return; var dx = x - s.x, dy = y - s.y; if (!s.ax && Math.max(Math.abs(dx), Math.abs(dy)) > 13) s.ax = Math.abs(dx) > Math.abs(dy) ? 'v' : 'h'; if (!s.ax) return;
      var i = s.ax === 'v' ? s.c : s.r, L = s.ax === 'v' ? S.cx : S.ry, n = s.ax === 'v' ? C : R, sz = s.ax === 'v' ? S.cw : S.rh, v = s.ax === 'v' ? x : y, j = 0; for (var k = 0; k < n; k++) if (sz[k] > 0.5 && v >= L[k] + 3) j = k; j = E.clamp(j, i - MAXW + 1, i + MAXW - 1); s.a = Math.min(i, j); s.b = Math.max(i, j);
    },
    onUp: function (x, y) {
      var s = S.sel; S.sel = null; if (!s) return;
      if (s.ax) { if (S.walk.length) return; if (S[s.ax]) { E.say(s.ax === 'v' ? { ja: 'たてのクリップは使用中。先にひらこう', en: 'The column clip is in use. Open it first.' } : { ja: 'よこのクリップは使用中。先にひらこう', en: 'The row clip is in use. Open it first.' }); E.sfx(180, 0.15, 'square', 0.04); return; } fold(s.ax, s.a, s.b); return; }
      var t = s.r * C + s.c, from = S.walk.length ? S.walk[0] : S.at, p = path(from, t); if (!ED[s.r][s.c]) return; if (t === S.at && !S.walk.length) return;
      if (!p) { E.say({ ja: 'そこまで道がつながっていない', en: 'No road leads there yet' }); E.sfx(180, 0.12, 'square', 0.03); return; } S.walk = S.walk.length ? [S.walk[0]].concat(p) : p; S.mark = { p: t, t: 0.8 };
    },
    draw: function (c) {
      A.put(c, desk, 0, 0); var W = C * TS, H = R * TS, x = S.x0, y = S.y0, i, j, q = 2;
      c.fillStyle = 'rgba(40,22,8,.3)'; c.fillRect(x + 5, y + 8, S.w, S.hh); c.fillStyle = '#fbf6e6'; c.fillRect(x - 5, y - 5, S.w + 10, S.hh + 10);
      for (i = 0; i < R; i++) { if (S.rh[i] < 0.01) continue; for (j = 0; j < C; j++) { if (S.cw[j] < 0.01) continue; var j2 = j; while (j2 + 1 < C && S.cw[j] === 1 && S.cw[j2 + 1] === 1) j2++; c.drawImage(map, j * TS * q, i * TS * q, (j2 - j + 1) * TS * q, TS * q, S.cx[j], S.ry[i], S.cx[j2 + 1] - S.cx[j] + 0.6, S.ry[i + 1] - S.ry[i] + 0.6); j = j2; } }
      shade('v'); shade('h');
      // 帯の予告
      var s = S.sel; if (s && s.ax) { var bad = S[s.ax] || (s.ax === 'v' ? S.at % C >= s.a && S.at % C <= s.b : (S.at / C | 0) >= s.a && (S.at / C | 0) <= s.b); c.fillStyle = bad ? 'rgba(214,52,34,.38)' : 'rgba(255,255,255,.5)'; c.strokeStyle = bad ? '#d63422' : '#c4622d'; c.lineWidth = 3; var bx = s.ax === 'v' ? [S.cx[s.a], y - 5, S.cx[s.b + 1] - S.cx[s.a], S.hh + 10] : [x - 5, S.ry[s.a], S.w + 10, S.ry[s.b + 1] - S.ry[s.a]]; c.fillRect(bx[0], bx[1], bx[2], bx[3]); c.setLineDash([8, 5]); c.strokeRect(bx[0], bx[1], bx[2], bx[3]); c.setLineDash([]); }
      var p; SPOTS.forEach(function (t, i) { if (S.cw[t % C] > 0.6 && S.rh[t / C | 0] > 0.6) { p = pos(t); spot(c, i, p.x, p.y - 2, S.got[i]); } });
      if (S.cw[GOAL % C] > 0.6 && S.rh[GOAL / C | 0] > 0.6) { p = pos(GOAL); inn(c, p.x, p.y); }
      if (S.mark && S.mark.t > 0) { S.mark.t -= 0.016; p = pos(S.mark.p); c.strokeStyle = 'rgba(210,60,42,' + Math.min(1, S.mark.t * 2) + ')'; c.lineWidth = 3; c.beginPath(); c.arc(p.x, p.y, 20 - S.mark.t * 6, 0, 6.283); c.stroke(); }
      p = pos(S.at); if (S.walk.length) { var n = pos(S.walk[0]); p = { x: p.x + (n.x - p.x) * S.wk, y: p.y + (n.y - p.y) * S.wk }; }
      c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.ellipse(p.x, p.y + 7, 14 + Math.sin(E.t * 4), 6, 0, 0, 6.283); c.fill(); A.person(c, p.x, p.y + 8, 36, { shirt: '#e0483a', hat: '#f0d9a0', pack: '#3f7f5a', pants: '#3d5a80', walk: S.walk.length ? S.wk * 12.56 : 0, dir: S.dir });
      clip(c, 'v'); clip(c, 'h');
      [['v', BV, { ja: 'たての折り目', en: 'Column fold' }], ['h', BH, { ja: 'よこの折り目', en: 'Row fold' }]].forEach(function (b) { if (S[b[0]]) E.button(c, b[1], { ja: 'ひらく', en: 'Unfold' }, { sub: b[2], size: 18 }); else { c.fillStyle = 'rgba(255,248,232,.78)'; E.rr(c, b[1].x, b[1].y, b[1].w, b[1].h, 13); c.fill(); E.label(c, b[2], b[1].x + b[1].w / 2, b[1].y + 19, 13.5, '#5b3a1c'); E.label(c, b[0] === 'v' ? { ja: '横になぞって列を折る', en: 'Swipe sideways' } : { ja: 'たてになぞって行を折る', en: 'Swipe up or down' }, b[1].x + b[1].w / 2, b[1].y + 39, 12, '#7a5a38'); } });
      function shade(ax) { // 折っている途中の影と、折り目の線
        var sz = ax === 'v' ? S.cw : S.rh, L = ax === 'v' ? S.cx : S.ry, n = sz.length, a = -1, b = -1; for (var i = 0; i < n; i++) if (sz[i] < 1) { if (a < 0) a = i; b = i; } if (a < 0) return; var p0 = L[a], p1 = L[b + 1], m = (p0 + p1) / 2, k = 1 - sz[a], g = ax === 'v' ? c.createLinearGradient(p0 - 12, 0, p1 + 12, 0) : c.createLinearGradient(0, p0 - 12, 0, p1 + 12), f = 12 / (p1 - p0 + 24);
        g.addColorStop(0, 'rgba(50,30,10,0)'); g.addColorStop(f, 'rgba(50,30,10,' + 0.3 * k + ')'); g.addColorStop(0.5, 'rgba(50,30,10,' + 0.55 * k + ')'); g.addColorStop(1 - f, 'rgba(255,250,235,' + 0.35 * k + ')'); g.addColorStop(1, 'rgba(255,250,235,0)'); c.fillStyle = g; if (ax === 'v') c.fillRect(p0 - 12, S.y0 - 5, p1 - p0 + 24, S.hh + 10); else c.fillRect(S.x0 - 5, p0 - 12, S.w + 10, p1 - p0 + 24);
      }
      function clip(c, ax) { if (!S[ax]) return; var x, y; if (ax === 'v') { x = S.cx[S.v[0]]; y = S.y0 - 5; } else { x = S.x0 - 5; y = S.ry[S.h[0]]; } c.save(); c.translate(x, y); if (ax === 'h') c.rotate(-Math.PI / 2); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(-13, -4, 28, 18); var g = c.createLinearGradient(-14, 0, 14, 0); g.addColorStop(0, '#2c3e50'); g.addColorStop(0.4, '#5d7a94'); g.addColorStop(1, '#22313f'); c.fillStyle = g; c.beginPath(); c.moveTo(-14, 12); c.lineTo(14, 12); c.lineTo(9, -7); c.lineTo(-9, -7); c.closePath(); c.fill(); c.strokeStyle = '#cfd8df'; c.lineWidth = 2; c.beginPath(); c.moveTo(-6, -6); c.lineTo(-4, -20); c.lineTo(4, -20); c.lineTo(6, -6); c.stroke(); c.restore(); }
    }
  });
})();
