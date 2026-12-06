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
    if (kind === 'ring') { c.arc(x, y, r * 1.1, 0, 6.283); c.moveTo(x + r * 0.55, y); c.arc(x, y, r * 0.55, 0, 6.283, true); return; } // 真ん中に穴のある輪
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

  E.run({
    id: 'chain', emoji: '💥', STAGES: 10, TAPS: 3, BR: 58,
    name: { ja: '連鎖バースト', en: 'Chain Burst' },
    howto: { ja: 'タップすると爆発！ 触れた玉も次々に爆発して連鎖します。<br>玉の形で爆発の形が変わる（十字はビーム、星は光線…）。<br>1ステージ3回タップ。ノルマを割ればクリア。全10ステージ！', en: 'Tap to set off a blast! Every orb it touches explodes too.<br>Each shape explodes differently (crosses fire beams, stars shoot rays…).<br>3 taps per stage. Pop enough to clear. 10 stages in all!' },
    init: function () {},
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
        out.push({ text: E.T(KINDS[kind].name), icon: function (c, x, y) { shapePath(c, kind, x, y, 9, 0); c.fillStyle = E.hsl(KINDS[kind].h, 95, 65); c.fill(); } });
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
      var g = c.createLinearGradient(0, 0, 0, E.H); g.addColorStop(0, '#120c2e'); g.addColorStop(1, E.hsl(280 - E.stage * 14, 60, 16)); c.fillStyle = g; c.fillRect(-20, -20, E.W + 40, E.H + 40);
      var s = this; if (!s.orbs) return;
      c.globalCompositeOperation = 'lighter';
      s.blasts.forEach(function (b) {
        if (b.dirs) {
          c.globalAlpha = Math.max(0, b.alpha); c.lineCap = 'round';
          b.dirs.forEach(function (d) {
            var ex = b.x + Math.cos(d) * b.len, ey = b.y + Math.sin(d) * b.len;
            c.strokeStyle = E.hsl(b.h, 100, 55); c.lineWidth = 22; c.beginPath(); c.moveTo(b.x, b.y); c.lineTo(ex, ey); c.stroke();
            c.strokeStyle = E.hsl(b.h, 100, 88); c.lineWidth = 8; c.beginPath(); c.moveTo(b.x, b.y); c.lineTo(ex, ey); c.stroke();
          });
          var rg0 = c.createRadialGradient(b.x, b.y, 0, b.x, b.y, 26); rg0.addColorStop(0, '#fff'); rg0.addColorStop(1, 'rgba(0,0,0,0)');
          c.fillStyle = rg0; c.beginPath(); c.arc(b.x, b.y, 26, 0, 6.283); c.fill(); c.globalAlpha = 1;
        } else if (b.kind === 'star') {
          c.fillStyle = E.hsl(b.h, 95, 55); c.globalAlpha = 0.8; shapePath(c, 'star', b.x, b.y, Math.max(1, b.r) / 1.25, b.rot); c.fill();
          c.fillStyle = E.hsl(b.h, 100, 88); c.globalAlpha = 0.7; shapePath(c, 'star', b.x, b.y, Math.max(1, b.r) / 2.4, b.rot); c.fill(); c.globalAlpha = 1;
        } else if (b.kind === 'ring') {
          c.globalAlpha = Math.max(0, b.alpha);
          c.strokeStyle = E.hsl(b.h, 95, 58); c.lineWidth = RING_W + 8; c.beginPath(); c.arc(b.x, b.y, Math.max(1, b.r), 0, 6.283); c.stroke();
          c.strokeStyle = E.hsl(b.h, 100, 88); c.lineWidth = 5; c.beginPath(); c.arc(b.x, b.y, Math.max(1, b.r), 0, 6.283); c.stroke(); c.globalAlpha = 1;
        } else {
          var rg = c.createRadialGradient(b.x, b.y, 0, b.x, b.y, Math.max(1, b.r));
          rg.addColorStop(0, E.hsl(b.h, 100, 85)); rg.addColorStop(0.6, E.hsl(b.h, 90, 55)); rg.addColorStop(1, 'rgba(0,0,0,0)');
          c.fillStyle = rg; c.beginPath(); c.arc(b.x, b.y, Math.max(1, b.r), 0, 6.283); c.fill();
        }
      });
      s.orbs.forEach(function (o) {
        c.fillStyle = E.hsl(o.h, 90, 50); c.globalAlpha = 0.3; c.beginPath(); c.arc(o.x, o.y, o.r * 2.1, 0, 6.283); c.fill(); c.globalAlpha = 1;
        shapePath(c, o.kind, o.x, o.y, o.r, o.kind === 'cross' ? 0 : o.rot); c.fillStyle = E.hsl(o.h, 95, 68); c.fill();
      });
      c.globalCompositeOperation = 'source-over';
    }
  });
})();
