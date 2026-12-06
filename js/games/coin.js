/* コインラッシュ：財布でお金を集めて、ステージごとの目標額を貯めるとクリア。全10ステージ。
   お金：10円・100円・500円・千円札・一万円札（一万円札はフィーバー中だけ）
   ペナルティ：爆弾（ライフ-1）・請求書（貯金が減る）・氷（財布がこおって遅くなる）・ニセコイン（コンボが0）
   コンボはためた分が残り、取りこぼすと少しずつ減る。25ごとにフィーバー。フィーバー中に目標額に届いたら、フィーバーが終わるまで稼ぎ放題 */
(function () {
  var FEVER_KEEP = 8; // フィーバー明けに残すゲージ（25のうち。約3割）
  var T = function (o) { return E.T(o); };
  // r：大きさ（取れる幅にも効く）。高いお金ほど小さく、速く落ちる（sp）＝取りにくい
  var MONEY = {
    c10:    { v: 10,    r: 15, sp: 0.9,  from: 1, name: { ja: '10円玉', en: '¥10 coin' } },
    c100:   { v: 100,   r: 14, sp: 1,    from: 1, name: { ja: '100円玉', en: '¥100 coin' } },
    c500:   { v: 500,   r: 12, sp: 1.15, from: 2, name: { ja: '500円玉：大きく稼げる', en: '¥500 coin: big money' } },
    b1000:  { v: 1000,  r: 10, from: 3, name: { ja: '千円札：ひらひら落ちてくる', en: '¥1,000 bill: flutters down' }, bill: true },
    b10000: { v: 10000, r: 7,  from: 99, name: { ja: '一万円札', en: '¥10,000 bill' }, bill: true }
  };
  var BAD = {
    bomb:   { from: 1, name: { ja: '爆弾：ライフが減る', en: 'Bomb: lose a life' } },
    invoice:{ from: 2, name: { ja: '請求書：貯金が減る！', en: 'Invoice: you pay money!' } },
    ice:    { from: 4, name: { ja: '氷：財布がこおって遅くなる！', en: 'Ice: your wallet freezes!' } },
    fake:   { from: 6, name: { ja: 'ニセコイン：コンボが0に！', en: 'Fake coin: combo drops to 0!' } }
  };
  var MUL_MAX = 3; // コンボ倍率の上限（運しだいで一瞬でクリアしないように）
  function comboMul(c) { return Math.min(MUL_MAX, 1 + Math.floor(c / 10)); }
  function weighted(m) { var tot = 0, x; for (x in m) tot += m[x]; var r = Math.random() * tot; for (x in m) { r -= m[x]; if (r < 0) return x; } return x; }

  function coin(c, x, y, r, rot, fill, edge, label, ink) {
    var w = Math.abs(Math.cos(rot)) * r + 2;
    c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, w, r, 0, 0, 6.283); c.fill();
    c.strokeStyle = edge; c.lineWidth = 2; c.stroke();
    if (w > r * 0.6) { c.fillStyle = ink; c.font = '900 ' + Math.round(r * (label.length > 2 ? 0.62 : 0.8)) + 'px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(label, x, y + 1); }
  }
  function bill(c, x, y, ang, big) {
    c.save(); c.translate(x, y); c.rotate(ang);
    var w = big ? 40 : 42, h = big ? 20 : 21;
    c.fillStyle = big ? '#d9b77a' : '#8fb7d9'; c.fillRect(-w / 2, -h / 2, w, h);
    c.strokeStyle = big ? '#7a5a1e' : '#2f5f8a'; c.lineWidth = 2; c.strokeRect(-w / 2 + 2, -h / 2 + 2, w - 4, h - 4);
    c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(w * 0.34, 0, 3.5, 5, 0, 0, 6.283); c.fill();
    c.fillStyle = big ? '#5a3d0a' : '#1f3f66'; c.font = '900 ' + (big ? 8.5 : 10) + 'px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(big ? '10000' : '1000', -w * 0.1, 1);
    c.restore();
  }
  function invoice(c, x, y, ang) {
    c.save(); c.translate(x, y); c.rotate(ang);
    c.fillStyle = '#fff'; c.fillRect(-15, -19, 30, 38); c.fillStyle = '#ccc'; for (var i = 0; i < 3; i++) c.fillRect(-10, -10 + i * 7, 20, 2);
    c.strokeStyle = '#e03131'; c.lineWidth = 2.5; c.beginPath(); c.arc(4, 10, 8, 0, 6.283); c.stroke();
    c.fillStyle = '#e03131'; c.font = '900 10px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('¥−', 4, 10.5);
    c.restore();
  }
  function ice(c, x, y, t) {
    c.save(); c.translate(x, y); c.rotate(Math.sin(t * 2) * 0.15);
    c.fillStyle = 'rgba(160,220,255,.85)'; c.fillRect(-16, -16, 32, 32); c.strokeStyle = '#e8f7ff'; c.lineWidth = 2; c.strokeRect(-16, -16, 32, 32);
    c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(-12, -12, 8, 14);
    c.strokeStyle = '#2a7ab8'; c.lineWidth = 2;
    for (var i = 0; i < 3; i++) { var a = i * Math.PI / 3; c.beginPath(); c.moveTo(Math.cos(a) * 9, Math.sin(a) * 9); c.lineTo(-Math.cos(a) * 9, -Math.sin(a) * 9); c.stroke(); }
    c.restore();
  }
  // ニセコイン：本物（回転する金・銀・銅）とも爆弾（黒と赤）とも分かるよう、回らない紫のコインに✕、紫に点滅するふち
  function fake(c, x, y, t) {
    var p = 0.5 + 0.5 * Math.sin(t * 9);
    c.save(); c.shadowColor = '#c77dff'; c.shadowBlur = 8 + p * 10;
    c.fillStyle = '#3c1f5c'; c.beginPath(); c.arc(x, y, 15, 0, 6.283); c.fill(); c.restore();
    c.strokeStyle = 'rgba(199,125,255,' + (0.6 + 0.4 * p) + ')'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, 14, 0, 6.283); c.stroke();
    c.strokeStyle = '#f0c4ff'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - 6, y - 6); c.lineTo(x + 6, y + 6); c.moveTo(x + 6, y - 6); c.lineTo(x - 6, y + 6); c.stroke(); c.lineCap = 'butt';
  }
  function drawItem(c, it, t) {
    switch (it.type) {
      case 'c10': coin(c, it.x, it.y, 15, it.rot, '#d38b4a', '#8a4f1c', '10', '#6a3a10'); break;
      case 'c100': coin(c, it.x, it.y, 14, it.rot, '#e3e6ea', '#8f979f', '100', '#555'); break;
      case 'c500': coin(c, it.x, it.y, 12, it.rot, '#f2c94c', '#b8860b', '500', '#7a5500'); break;
      case 'b1000': bill(c, it.x, it.y, Math.sin(it.rot * 0.6) * 0.5, false); break;
      case 'b10000': bill(c, it.x, it.y, Math.sin(it.rot * 0.6) * 0.5, true); break;
      case 'bomb': E.drawBomb(c, it.x, it.y, 14, t); break;
      case 'invoice': invoice(c, it.x, it.y, Math.sin(it.rot * 0.7) * 0.3); break;
      case 'ice': ice(c, it.x, it.y, t + it.x); break;
      case 'fake': fake(c, it.x, it.y, t + it.x); break;
    }
  }

  var PY = 560; // 財布の高さ（指で隠れないよう高めに置き、下は操作エリア）
  E.run({
    id: 'coin', emoji: '🪙', STAGES: 10,
    name: { ja: 'コインラッシュ', en: 'Coin Rush' },
    tapStart: true,
    howto: { ja: '財布の下の操作エリアを指でなぞって（マウス・←→キーでもOK）財布を動かし、お金をキャッチ！<br>目標の金額を貯めるとステージクリア。コンボ25でフィーバー、一万円札も降ってくる！<br>爆弾・請求書・氷・ニセコインに注意。全10ステージ！', en: 'Slide your finger in the strip below the wallet (or use a mouse or ← →) to move it and catch the money!<br>Save the target amount to clear the stage. A 25 combo starts FEVER — even ¥10,000 bills fall!<br>Watch out for bombs, invoices, ice and fake coins. 10 stages in all!' },
    init: function (E) { this.x = this.tx = E.W / 2; this.life = 3; this.combo = 0; this.drain = false; this.fg = 0; this.fever = 0; }, // fg：フィーバーゲージ（25で満タン）
    setupStage: function (E) {
      var k = E.stage;
      this.fg = Math.min(this.fg, FEVER_KEEP); // ステージ開始直後にいきなりフィーバーにならないよう、持ち越すゲージは3割まで
      this.items = []; this.spawnT = 0.2; this.hurt = 0; this.earned = 0; this.hitHere = 0; this.fever = 0; this.goalMet = false; this.frozen = 0;
      this.goal = [1800, 8000, 12000, 13000, 13500, 14500, 15500, 16000, 16500, 18000][k - 1]; // どのステージも25秒前後で貯まる額（ボットで計測して決めた）
      this.fall = 200 + k * 18; this.badP = Math.min(0.34, 0.1 + k * 0.025); this.interval = Math.max(0.25, 0.72 - k * 0.035);
    },
    newItems: function (E) {
      var out = [], k = E.stage, x;
      for (x in MONEY) if (MONEY[x].from === k && k > 1) (function (x) { out.push({ text: T(MONEY[x].name), icon: function (c, cx, cy) { drawItem(c, { type: x, x: cx, y: cy, rot: 0 }, 0); } }); })(x);
      for (x in BAD) if (BAD[x].from === k && k > 1) (function (x) { out.push({ text: T(BAD[x].name), icon: function (c, cx, cy) { c.save(); c.translate(cx, cy); c.scale(0.8, 0.8); drawItem(c, { type: x, x: 0, y: 0, rot: 0 }, 0); c.restore(); } }); })(x);
      return out;
    },
    goalText: function (E) { return T({ ja: '¥' + this.goal.toLocaleString() + ' 貯めよう！', en: 'Save ¥' + this.goal.toLocaleString() + '!' }); },
    progress: function (E) {
      if (this.goalMet) return { v: 1, text: T({ ja: '超過 +¥', en: 'Extra +¥' }) + (this.earned - this.goal).toLocaleString() };
      var left = Math.max(0, this.goal - this.earned); return { v: this.earned / this.goal, text: T({ ja: 'あと ¥' + left.toLocaleString(), en: '¥' + left.toLocaleString() + ' to go' }) };
    },
    hudRight: function (c, E, x, y) { E.drawHearts(c, x, y, this.life, 3); },
    onDown: function (x) { this.tx = x; }, onMove: function (x) { this.tx = x; },
    spawn: function (E) {
      var k = E.stage, fv = this.fever > 0, type, m = {}, x;
      if (!fv && Math.random() < this.badP) { for (x in BAD) if (BAD[x].from <= k) m[x] = x === 'bomb' ? 3 : 2; type = weighted(m); }
      else if (fv) type = weighted({ c100: 5, c500: 3, b1000: 1, b10000: 0.04 }); // フィーバー中（稼ぎすぎてステージが一瞬で終わらない程度に）
      else { m = { c10: 6, c100: 3 }; if (k >= 2) m.c500 = 1; if (k >= 3) m.b1000 = 0.6; type = weighted(m); }
      var isBill = type === 'b1000' || type === 'b10000' || type === 'invoice';
      // お札はひらひら左右にゆれる。高いお札ほど速く落ちて、大きく速くゆれる（取りにくい）
      var bf = type === 'b10000' ? { v: 0.9, s: [110, 140], f: 3.0 } : type === 'b1000' ? { v: 0.8, s: [80, 110], f: 2.6 } : { v: 0.62, s: [40, 70], f: 2.2 };
      this.items.push({ type: type, x: E.rnd(30, E.W - 30), y: -24, vy: (this.fall + E.rnd(0, 70)) * (isBill ? bf.v : MONEY[type] ? MONEY[type].sp : 1), rot: Math.random() * 6, sway: isBill ? E.rnd(bf.s[0], bf.s[1]) : 0, sf: bf.f, ph: Math.random() * 6 });
    },
    update: function (dt, E) {
      var s = this, py = PY, k = E.stage;
      // 財布の移動（凍っているとゆっくり）
      if (E.keys.ArrowLeft) s.tx = s.x - 40; if (E.keys.ArrowRight) s.tx = s.x + 40;
      var follow = s.frozen > 0 ? Math.min(1, dt * 2.2) : 1; if (E.keys.ArrowLeft || E.keys.ArrowRight) follow = s.frozen > 0 ? 0.08 : 0.35;
      s.x += (s.tx - s.x) * follow; s.x = Math.max(40, Math.min(E.W - 40, s.x));
      if (s.frozen > 0) s.frozen -= dt;
      if (s.hurt > 0) s.hurt -= dt;
      if (s.fever > 0) {
        s.fever -= dt;
        // フィーバー明けのゲージは毎回3割ほど（25のうち8）から。次のフィーバーまであと17コンボ
        if (s.fever <= 0) s.fg = FEVER_KEEP;
        if (s.fever <= 0 && s.goalMet) return s.clear(E);
      }
      if (s.drain && s.fever <= 0) {
        var dc = Math.min(s.combo, 5 / (1 + s.combo / 12) * dt); s.combo -= dc; s.fg = Math.max(0, s.fg - dc);
        if (s.combo <= 0) s.drain = false;
      }
      s.spawnT -= dt;
      if (s.spawnT <= 0) { s.spawnT = s.fever > 0 ? 0.14 : s.interval * E.rnd(0.8, 1.2); s.spawn(E); }
      for (var i = s.items.length - 1; i >= 0; i--) {
        var it = s.items[i]; it.y += it.vy * dt; it.rot += dt * 5;
        if (it.sway) { it.x += Math.cos(E.t * (it.sf || 2.2) + it.ph) * it.sway * dt * 2; it.x = Math.max(24, Math.min(E.W - 24, it.x)); }
        it.x = Math.max(20, Math.min(E.W - 20, it.x));
        var info = MONEY[it.type], rr = info ? info.r : 14;
        if (it.y > py - 22 && it.y < py + 22 && Math.abs(it.x - s.x) < 38 + rr * 0.7) {
          s.items.splice(i, 1); s.catchItem(it, E, py);
          if (E.state !== 'play') return;
        } else if (it.y > PY + 50) { s.items.splice(i, 1); if (MONEY[it.type] && s.fever <= 0 && s.combo > 0) s.drain = true; }
      }
    },
    catchItem: function (it, E, py) {
      var s = this, k = E.stage;
      if (it.type === 'bomb') {
        s.life--; s.hitHere++; s.combo = Math.floor(s.combo / 2); s.drain = s.combo > 0; s.fg = Math.floor(s.fg / 2); s.hurt = 0.5;
        if (s.life <= 0) { E.burst(it.x, it.y, '#ff7a00', 20, 300, 4); return E.die({ x: s.x, y: PY + 4, color: '#e8743b' }); } // 最後のミスはやられ演出
        E.shake(12); E.boom(0.25); E.flash('#ff4d4d', 0.3); E.burst(it.x, it.y, '#ff7a00', 34, 420, 5);
        return;
      }
      if (it.type === 'invoice') {
        var pay = Math.max(100, Math.round(s.goal * 0.12 / 10) * 10); s.earned = Math.max(0, s.earned - pay); s.hitHere++;
        E.text(s.x, py - 50, T({ ja: '支払い −¥', en: 'Paid −¥' }) + pay.toLocaleString(), '#ff6b6b', 24); E.burst(it.x, it.y, '#ffffff', 16, 220, 3);
        E.sfx(300, 0.3, 'sawtooth', 0.06, 0.4); E.shake(6); E.flash('#ff4d4d', 0.15); return;
      }
      if (it.type === 'ice') {
        s.frozen = 2.2; s.hitHere++; E.text(s.x, py - 50, T({ ja: 'こおった！', en: 'FROZEN!' }), '#a8e1ff', 26);
        E.burst(it.x, it.y, '#cfefff', 24, 260, 4); E.sfx(1500, 0.25, 'triangle', 0.05, 0.5); E.flash('#bfe8ff', 0.2); return;
      }
      if (it.type === 'fake') {
        s.hitHere++; if (s.combo >= 1) E.text(s.x, py - 50, T({ ja: 'ニセモノ！ コンボ0', en: 'FAKE! Combo 0' }), '#c0c4ca', 22);
        s.combo = 0; s.drain = false; s.fg = 0; E.burst(it.x, it.y, '#9aa0a6', 16, 220, 3); E.sfx(140, 0.3, 'square', 0.06, 0.6); E.shake(5); return;
      }
      // お金
      var v = MONEY[it.type].v;
      if (s.drain) { s.drain = false; if (s.combo >= 3) E.text(s.x, py - 70, T({ ja: 'セーフ！', en: 'SAVED!' }), '#7ef0c6', 20); }
      s.combo = Math.floor(s.combo) + 1; if (s.fever <= 0) s.fg = Math.floor(s.fg) + 1;
      var mul = s.fever > 0 ? 1 : comboMul(s.combo), pts = v * mul; // フィーバー中は倍率なし（たくさん降るので十分稼げる）
      s.earned += pts; E.addScore(pts);
      var big = v >= 500;
      E.burst(it.x, py - 10, v >= 1000 ? '#b8f0c8' : big ? '#fff2a8' : '#ffd166', big ? 30 : 12, big ? 330 : 260, big ? 4.5 : 3.5);
      E.text(it.x, py - 40, '+¥' + pts.toLocaleString(), v >= 10000 ? '#ffd166' : '#ffe066', 16 + Math.min(18, mul * 2 + (big ? 6 : 0)));
      if (v >= 10000) { E.text(E.W / 2, E.H / 2 - 120, T({ ja: '一万円札ゲット！', en: '¥10,000 BILL!' }), '#ffd166', 36); E.flash('#fff3b0', 0.3); E.shake(8); E.confetti(30); }
      E.sfx(big ? 1046 : 800 + (s.combo % 20) * 40, big ? 0.15 : 0.07, 'square', 0.05, 1.4);
      if (s.fever <= 0 && s.fg >= 25) { s.fever = 5; s.fg = 0; E.text(E.W / 2, E.H / 2 - 60, 'FEVER!!', '#ff8ad8', 54); E.flash('#ffe8a8', 0.35); E.shake(8); E.sfx(523, 0.4, 'square', 0.06, 2); E.confetti(50); }
      if (s.earned >= s.goal && !s.goalMet) {
        if (s.fever > 0) { s.goalMet = true; E.text(E.W / 2, E.H / 2 - 10, T({ ja: '目標達成！ フィーバー続行！', en: 'GOAL! Keep the FEVER going!' }), '#7ef0c6', 26); E.sfx(1318, 0.3, 'square', 0.06); E.confetti(40); }
        else s.clear(E);
      }
    },
    clear: function (E) {
      var s = this, py = PY, extra = Math.max(0, s.earned - s.goal);
      s.items.forEach(function (it) { if (!MONEY[it.type]) E.burst(it.x, it.y, '#888', 10, 120, 3); else { E.burst(it.x, it.y, '#ffd166', 10, 200, 3); E.addScore(MONEY[it.type].v); } });
      s.items = []; s.frozen = 0; s.fever = 0; E.burst(s.x, py, '#ffe066', 40, 360, 4);
      var fb = 0;
      if (s.life < 3) { s.life++; E.text(E.W / 2, PY - 90, T({ ja: 'ライフ +1', en: 'LIFE +1' }), '#ff8aa0', 26); }
      else { fb = 500 * E.stage; E.text(E.W / 2, PY - 90, T({ ja: 'ライフ満タンボーナス！', en: 'FULL LIFE BONUS!' }), '#ff8aa0', 24); }
      E.stageClear(200 * E.stage + extra + fb, s.hitHere === 0 ? 3 : s.hitHere === 1 ? 2 : 1);
    },
    draw: function (c, E) {
      var s = this, fv = s.fever > 0;
      var g = c.createLinearGradient(0, 0, 0, E.H);
      g.addColorStop(0, fv ? '#5a1650' : '#0f2a2a'); g.addColorStop(1, fv ? '#a8336b' : E.hsl(150 - E.stage * 6, 45, 20)); c.fillStyle = g; c.fillRect(-20, -20, E.W + 40, E.H + 40);
      if (!s.items) return;
      s.items.forEach(function (it) { drawItem(c, it, E.t); });
      var x = s.x, y = PY;
      c.save(); if (E.death && E.death.blown) c.globalAlpha = 0; else if (s.hurt > 0) c.globalAlpha = 0.5 + 0.5 * Math.sin(E.t * 40);
      c.fillStyle = '#e8743b'; c.beginPath(); c.roundRect ? c.roundRect(x - 44, y - 18, 88, 44, 10) : c.rect(x - 44, y - 18, 88, 44); c.fill();
      c.fillStyle = '#c45a26'; c.fillRect(x - 44, y - 18, 88, 12); c.fillStyle = '#ffd166'; c.beginPath(); c.arc(x + 28, y + 6, 6, 0, 6.283); c.fill();
      if (s.frozen > 0) { c.fillStyle = 'rgba(170,225,255,.6)'; c.fillRect(x - 50, y - 24, 100, 56); c.strokeStyle = '#e8f7ff'; c.lineWidth = 2; c.strokeRect(x - 50, y - 24, 100, 56); }
      c.restore();
      E.drawTouchZone(c, PY + 50, E.down);
      if (E.state === 'title') return;
      var y0 = E.HUD_H + 20, mul = comboMul(s.combo);
      E.outlined(c, Math.floor(s.combo) + ' COMBO' + (mul > 1 ? '  ×' + mul : ''), 14, y0, 18, s.drain ? '#ff9a9a' : '#fff', 'left');
      var bw = 150;
      c.fillStyle = 'rgba(255,255,255,.2)'; c.fillRect(E.W - 14 - bw, y0 - 4, bw, 8);
      if (fv) { c.fillStyle = '#ffe066'; c.fillRect(E.W - 14 - bw, y0 - 4, bw * s.fever / 5, 8); E.outlined(c, 'FEVER', E.W - 14 - bw - 6, y0, 13, '#ff8ad8', 'right'); }
      else { c.fillStyle = s.drain ? 'rgba(255,138,216,' + (0.55 + 0.45 * Math.sin(E.t * 14)) + ')' : '#ff8ad8'; c.fillRect(E.W - 14 - bw, y0 - 4, bw * Math.min(25, s.fg) / 25, 8);
        E.outlined(c, T({ ja: 'フィーバー', en: 'FEVER' }), E.W - 14 - bw - 6, y0, 12, 'rgba(255,255,255,.7)', 'right'); }
      if (s.drain && !fv) E.outlined(c, T({ ja: 'コンボ減少中… お金を取って止めよう', en: 'Combo draining… catch money to stop it' }), 14, y0 + 22, 13, '#ff9a9a', 'left');
      if (s.goalMet && fv) E.outlined(c, T({ ja: '目標達成！ フィーバーが終わるまで稼ぎ放題', en: 'Goal reached! Earn all you can until FEVER ends' }), E.W / 2, y0 + 44, 14, '#7ef0c6');
      if (s.frozen > 0) E.outlined(c, T({ ja: 'こおっている… ', en: 'Frozen… ' }) + s.frozen.toFixed(1), x, y - 40, 14, '#a8e1ff');
    }
  });
})();
