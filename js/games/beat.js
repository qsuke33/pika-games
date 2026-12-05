/* ビートタップ：上から流れてくるノーツが線に重なった瞬間に、そのレーンをタップ。
   曲（リズムは WebAudio で合成）を最後まで演奏しきるとステージクリア。ミスが続いてゲージが0になると終わり。
   ステージが進むと、テンポが上がり、8分音符・同時押し・4レーンが登場する。全10ステージ。 */
(function () {
  var T = function (o) { return E.T(o); };
  var HIT_Y = 540;                 // 判定ライン（指で隠れにくく、アドレスバーから離れた高さ）
  var SPEED = 380;                 // ノーツが流れる速さ（px/秒）
  var SCALE = [523, 587, 659, 784, 880, 1046, 1175, 1318];   // ペンタトニック風の音階
  var JUDGE = [[0.055, 'PERFECT', '#ffe066', 100], [0.1, 'GREAT', '#7ef0c6', 60], [0.15, 'GOOD', '#a5d8ff', 30]];
  E.run({
    id: 'beat', emoji: '🥁', STAGES: 10,
    name: { ja: 'ビートタップ', en: 'Beat Tap' },
    howto: { ja: '流れてくるノーツが光る線に重なった瞬間に、そのレーンをタップ！（パソコンは D・F・J・K キー）<br>タイミングがぴったりだと PERFECT。曲を最後まで演奏しきるとステージクリア。<br>ミスが続いてゲージが0になると終わり。全10ステージ！', en: 'Tap a lane the moment its note hits the glowing line! (Keys: D F J K on a computer)<br>Spot-on timing scores PERFECT. Play the whole song to clear the stage.<br>Too many misses empty your gauge and it\'s over. 10 stages in all!' },
    tapStart: true,
    newItems: function (E) {
      var out = [], icon = function (n) { return function (c, x, y) { for (var i = 0; i < n; i++) { c.fillStyle = '#ff8ad8'; c.fillRect(x - 12 + i * (24 / n), y - 4 - (n > 1 ? i * 3 : 0), 20 / n, 8); } }; };
      if (E.stage === 3) out.push({ text: T({ ja: '8分音符：速いノーツが混ざる', en: 'Eighth notes: quicker notes appear' }), icon: icon(2) });
      if (E.stage === 5) out.push({ text: T({ ja: '同時押し：2つのレーンを同時に', en: 'Doubles: tap two lanes at once' }), icon: icon(2) });
      if (E.stage === 6) out.push({ text: T({ ja: '4レーンに増える！', en: 'Now with 4 lanes!' }), icon: icon(4) });
      return out;
    },
    init: function (E) { this.gauge = 100; },
    setupStage: function (E) {
      var k = E.stage, s = this;
      s.lanes = k >= 6 ? 4 : 3; s.bpm = 92 + k * 7; s.beat = 60 / s.bpm;
      s.notes = []; s.time = -1.6; s.nextTick = 0; s.combo = 0; s.maxCombo = 0; s.hits = 0; s.perfect = 0; s.missN = 0;
      s.laneFlash = [0, 0, 0, 0]; s.judge = null; s.pulse = 0;
      // 譜面を作る（4拍×小節数。小節ごとにパターンを選ぶ）
      var bars = 8 + Math.floor(k / 2), t = 0, last = -1, pats = [[1, 0, 1, 0], [1, 0, 1, 1], [1, 1, 1, 0], [1, 0, 0, 1]];
      if (k >= 3) pats.push([1, 0.5, 1, 0.5], [1, 0.5, 0, 1]);
      for (var bar = 0; bar < bars; bar++) {
        var pat = bar === 0 ? [1, 0, 1, 0] : E.pick(pats);
        for (var b = 0; b < 4; b++) {
          var v = pat[b], times = v === 0.5 ? [0, 0.5] : v ? [0] : [];
          if (k >= 7 && v === 1 && Math.random() < 0.25) times = [0, 0.5];
          times.forEach(function (off) {
            var lane; do { lane = E.irnd(0, s.lanes - 1); } while (lane === last && Math.random() < 0.6); last = lane;
            var nt = (t + b + off) * s.beat;
            s.notes.push({ t: nt, lane: lane, done: false, tone: SCALE[(lane * 2 + bar + b) % SCALE.length] });
            if (k >= 5 && off === 0 && b % 2 === 0 && Math.random() < 0.3) {
              var l2 = (lane + 1 + E.irnd(0, s.lanes - 2)) % s.lanes;
              s.notes.push({ t: nt, lane: l2, done: false, tone: SCALE[(l2 * 2 + bar) % SCALE.length], dbl: true });
            }
          });
        }
        t += 4;
      }
      s.total = s.notes.length; s.endT = t * s.beat + 0.8;
    },
    goalText: function (E) { return T({ ja: this.total + 'ノーツの曲を演奏しきろう！（BPM ' + this.bpm + '）', en: 'Play all ' + this.total + ' notes! (BPM ' + this.bpm + ')' }); },
    progress: function (E) { var left = this.notes.filter(function (n) { return !n.done; }).length; return { v: 1 - left / this.total, text: T({ ja: 'あと ' + left + 'ノーツ', en: left + ' notes left' }) }; },
    hudRight: function (c, E, x, y) {
      var w = 96; c.fillStyle = 'rgba(255,255,255,.2)'; c.fillRect(x - w, y - 6, w, 12);
      c.fillStyle = this.gauge > 30 ? '#7ef0c6' : '#ff6b6b'; c.fillRect(x - w, y - 6, w * Math.max(0, this.gauge) / 100, 12);
    },
    laneW: function (E) { return (E.W - 40) / this.lanes; },
    laneX: function (E, i) { return 20 + this.laneW(E) * (i + 0.5); },
    hit: function (E, lane) {
      var s = this; if (E.state !== 'play' || lane < 0 || lane >= s.lanes) return;
      s.laneFlash[lane] = 1;
      var best = null, bd = 9;
      s.notes.forEach(function (n) { if (!n.done && n.lane === lane) { var d = Math.abs(n.t - s.time); if (d < bd) { bd = d; best = n; } } });
      if (!best || bd > JUDGE[2][0]) { E.sfx(160, 0.05, 'triangle', 0.03); return; } // 空振りはペナルティなし
      var j = JUDGE[bd <= JUDGE[0][0] ? 0 : bd <= JUDGE[1][0] ? 1 : 2];
      best.done = true; s.hits++; s.combo++; s.maxCombo = Math.max(s.maxCombo, s.combo); if (j[1] === 'PERFECT') s.perfect++;
      s.gauge = Math.min(100, s.gauge + 2);
      var mul = 1 + Math.floor(s.combo / 20), pts = j[3] * mul; E.addScore(pts);
      var x = s.laneX(E, lane);
      E.sfx(best.tone, 0.22, 'triangle', 0.09, 1);
      E.burst(x, HIT_Y, j[2], j[1] === 'PERFECT' ? 26 : 14, 320, 4); E.ring(x, HIT_Y, j[2], j[1] === 'PERFECT' ? 70 : 46);
      s.judge = { text: j[1], c: j[2], t: 0.5, x: x };
      if (s.combo % 25 === 0) { E.text(E.W / 2, 300, s.combo + ' COMBO!', '#ffe066', 40); E.flash('#fff3b0', 0.2); E.confetti(30); E.shake(5); }
    },
    miss: function (E, n) {
      var s = this; n.done = true; s.combo = 0; s.missN++; s.gauge -= 13;
      s.judge = { text: 'MISS', c: '#ff6b6b', t: 0.5, x: s.laneX(E, n.lane) }; E.sfx(110, 0.12, 'square', 0.04, 0.6); E.shake(3);
      if (s.gauge <= 0) { s.gauge = 0; E.flash('#ff4d4d', 0.3); return E.gameOver(); }
    },
    laneAt: function (E, x) { return Math.max(0, Math.min(this.lanes - 1, Math.floor((x - 20) / this.laneW(E)))); },
    onDown: function (x, y, E) { if (y > E.HUD_H) this.hit(E, this.laneAt(E, x)); },
    onKey: function (k, E) { var m = this.lanes === 4 ? { d: 0, f: 1, j: 2, k: 3 } : { d: 0, f: 1, j: 2, k: 2 }; var l = m[k.toLowerCase()]; if (l !== undefined) this.hit(E, l); },
    update: function (dt, E) {
      var s = this; s.time += dt;
      // メトロノーム（拍ごとにキック、小節の頭は強く）
      if (s.time >= s.nextTick * s.beat - 0.001 && s.time < s.endT - 0.6) {
        var strong = s.nextTick % 4 === 0; E.sfx(strong ? 110 : 90, 0.12, 'sine', strong ? 0.16 : 0.1, 0.4); s.pulse = strong ? 1 : 0.6; s.nextTick++;
      }
      if (s.pulse > 0) s.pulse -= dt * 3;
      for (var i = 0; i < 4; i++) if (s.laneFlash[i] > 0) s.laneFlash[i] -= dt * 5;
      if (s.judge) { s.judge.t -= dt; if (s.judge.t <= 0) s.judge = null; }
      for (i = 0; i < s.notes.length; i++) { var n = s.notes[i]; if (!n.done && s.time - n.t > JUDGE[2][0]) { s.miss(E, n); if (E.state !== 'play') return; } }
      if (s.time >= s.endT) {
        var acc = s.hits / s.total, r = acc >= 0.95 && s.perfect >= s.total * 0.6 ? 3 : acc >= 0.85 ? 2 : 1;
        var full = s.missN === 0;
        if (full) E.text(E.W / 2, 420, T({ ja: 'フルコンボ！', en: 'FULL COMBO!' }), '#ffe066', 32);
        s.gauge = Math.min(100, s.gauge + 30);
        return E.stageClear(300 * E.stage + s.perfect * 20 + s.maxCombo * 10 + (full ? 1000 * E.stage : 0), r);
      }
    },
    draw: function (c, E) {
      var s = this, k = E.stage || 1;
      var g = c.createLinearGradient(0, 0, 0, E.H); g.addColorStop(0, '#120a2a'); g.addColorStop(1, E.hsl(260 + k * 10, 60, 22)); c.fillStyle = g; c.fillRect(-20, -20, E.W + 40, E.H + 40);
      if (!s.notes) return;
      // 拍に合わせて背景がふくらむ
      if (s.pulse > 0) { c.fillStyle = 'rgba(255,138,216,' + (0.12 * s.pulse) + ')'; c.beginPath(); c.arc(E.W / 2, HIT_Y, 160 + 140 * (1 - s.pulse), 0, 6.283); c.fill(); }
      var lw = s.laneW(E);
      for (var i = 0; i < s.lanes; i++) {
        var x0 = 20 + lw * i;
        c.fillStyle = i % 2 ? 'rgba(255,255,255,.04)' : 'rgba(255,255,255,.08)'; c.fillRect(x0, E.HUD_H, lw, E.H - E.HUD_H);
        if (s.laneFlash[i] > 0) { var lg = c.createLinearGradient(0, HIT_Y, 0, E.HUD_H); lg.addColorStop(0, 'rgba(126,240,198,' + (0.45 * s.laneFlash[i]) + ')'); lg.addColorStop(1, 'rgba(126,240,198,0)'); c.fillStyle = lg; c.fillRect(x0, E.HUD_H, lw, HIT_Y - E.HUD_H); }
      }
      // 判定ライン
      c.fillStyle = 'rgba(255,255,255,' + (0.55 + 0.3 * Math.max(0, s.pulse)) + ')'; c.fillRect(20, HIT_Y - 2, E.W - 40, 4);
      for (i = 0; i < s.lanes; i++) { c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2; c.beginPath(); c.arc(s.laneX(E, i), HIT_Y, 24, 0, 6.283); c.stroke(); }
      // ノーツ
      s.notes.forEach(function (n) {
        if (n.done) return; var y = HIT_Y - (n.t - s.time) * SPEED; if (y < E.HUD_H - 20 || y > E.H + 20) return;
        var x = s.laneX(E, n.lane), col = n.dbl ? '#ffd43b' : E.hsl(300 + n.lane * 40, 90, 66);
        c.save(); c.shadowColor = col; c.shadowBlur = 14; c.fillStyle = col; c.beginPath();
        if (c.roundRect) c.roundRect(x - lw * 0.38, y - 10, lw * 0.76, 20, 10); else c.rect(x - lw * 0.38, y - 10, lw * 0.76, 20);
        c.fill(); c.shadowBlur = 0; c.fillStyle = 'rgba(255,255,255,.6)'; c.fillRect(x - lw * 0.3, y - 7, lw * 0.6, 4); c.restore();
      });
      // 下の部分（判定ラインより下）はタップの目安
      c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(0, HIT_Y + 40, E.W, E.H - HIT_Y - 40);
      if (s.lanes === 4 && E.state !== 'title') ['D', 'F', 'J', 'K'].forEach(function (t, i) { E.outlined(c, t, s.laneX(E, i), HIT_Y + 70, 14, 'rgba(255,255,255,.35)'); });
      if (s.judge) { c.globalAlpha = Math.min(1, s.judge.t * 3); E.outlined(c, s.judge.text, s.judge.x, HIT_Y - 60 - (0.5 - s.judge.t) * 40, 22, s.judge.c); c.globalAlpha = 1; }
      if (s.combo >= 5 && E.state === 'play') E.outlined(c, s.combo + ' COMBO', E.W / 2, 220, 26 + Math.min(14, s.combo / 5), '#fff');
      if (E.state === 'play' && s.time < 0) E.outlined(c, Math.ceil(-s.time) > 1 ? T({ ja: 'ノーツが線に重なったらタップ', en: 'Tap as notes cross the line' }) : 'READY…', E.W / 2, 300, 20, '#fff');
    }
  });
})();
