/* タップダッシュ：自動で走るキャラをタップでジャンプ（2段まで）。ゴールの旗まで走りきるとクリア。全10ステージ。
   2ステージごとに景色が変わり（草原→夜の街→砂漠→雪山→宇宙）、障害物の種類も増える。
   途中のアイテム：シールド（1回ぶつかってもOK）・マグネット（星を吸い寄せる）・スター（しばらく無敵で体当たり）
   ライフ満タンでクリアすると、ボーナス点＋次のステージをシールド付きでスタート */
(function () {
  var T = function (o) { return E.T(o); };
  var THEMES = [
    { name: { ja: '夕焼けの草原', en: 'Sunset Meadow' }, sky: ['#2b5fd9', '#ff9e6d'], ground: '#2d1b4e', top: '#7ef0c6', obs: '#ff4d6d', trail: '#7ef0c6' },
    { name: { ja: '夜の街', en: 'Night City' }, sky: ['#0b1030', '#3a2a6b'], ground: '#17162a', top: '#ffd166', obs: '#ff4dd2', trail: '#ffd166' },
    { name: { ja: '砂漠', en: 'Desert' }, sky: ['#f08a3c', '#ffe0a3'], ground: '#a85a26', top: '#f2c14e', obs: '#2f9e44', trail: '#fff3c4' },
    { name: { ja: '雪山', en: 'Snowy Peaks' }, sky: ['#7fb2f0', '#eaf4ff'], ground: '#cfe0f5', top: '#ffffff', obs: '#3d8fd6', trail: '#ffffff' },
    { name: { ja: '宇宙', en: 'Outer Space' }, sky: ['#05010f', '#2a0a4a'], ground: '#2b1d4a', top: '#b388ff', obs: '#00e5ff', trail: '#b388ff' }
  ];
  var OBST_FROM = { block: 1, pillar: 1, double: 2, spikes: 3, tunnel: 4, mover: 5 };
  var OBST_NOTE = {
    double: { ja: '連続ブロック：着地してすぐ跳ぶ', en: 'Double blocks: land and jump again' },
    spikes: { ja: 'トゲ：横に長い、大きく跳ぼう', en: 'Spikes: wide — make a big jump' },
    tunnel: { ja: 'トンネル：2段ジャンプは頭をぶつける！', en: 'Tunnel: double-jump and you hit your head!' },
    mover: { ja: '動くブロック：タイミングを見て', en: 'Moving blocks: time your jump' }
  };
  var ITEM_FROM = { shield: 2, magnet: 3, super: 5 };
  var ITEM_NOTE = {
    shield: { ja: 'シールド：1回ぶつかってもOK', en: 'Shield: survive one hit' },
    magnet: { ja: 'マグネット：星を吸い寄せる', en: 'Magnet: pulls in stars' },
    super: { ja: 'スター：しばらく無敵で体当たり！', en: 'Star power: smash through everything!' }
  };
  function theme(k) { return THEMES[Math.min(4, Math.floor((k - 1) / 2))]; }
  function themeIdx(k) { return Math.min(4, Math.floor((k - 1) / 2)); }

  function drawItemIcon(c, type, x, y, t) {
    c.save(); c.translate(x, y + Math.sin((t || 0) * 5 + x * 0.03) * 4);
    c.fillStyle = 'rgba(255,255,255,.25)'; c.beginPath(); c.arc(0, 0, 17, 0, 6.283); c.fill();
    if (type === 'shield') {
      c.fillStyle = '#4dabf7'; c.beginPath(); c.moveTo(0, -12); c.lineTo(10, -7); c.lineTo(8, 5); c.lineTo(0, 12); c.lineTo(-8, 5); c.lineTo(-10, -7); c.closePath(); c.fill();
      c.strokeStyle = '#e7f5ff'; c.lineWidth = 2; c.stroke();
    } else if (type === 'magnet') {
      c.strokeStyle = '#e03131'; c.lineWidth = 7; c.beginPath(); c.arc(0, -1, 8, Math.PI, 0); c.stroke();
      c.fillStyle = '#e03131'; c.fillRect(-11.5, -1, 7, 8); c.fillRect(4.5, -1, 7, 8); c.fillStyle = '#e9ecef'; c.fillRect(-11.5, 7, 7, 4); c.fillRect(4.5, 7, 7, 4);
    } else if (type === 'super') {
      E.starPath(c, 0, 0, 13); c.fillStyle = 'hsl(' + ((t || 0) * 300 % 360) + ',95%,60%)'; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke();
    }
    c.restore();
  }

  E.run({
    id: 'dash', emoji: '🏃', STAGES: 10, PX: 50, tapStart: true, startButton: true, // tapStart/startButton：説明を読む前に始まらないよう、スタートボタンを押すまで待つ。 // 50px = 1m
    name: { ja: 'タップダッシュ', en: 'Tap Dash' },
    howto: { ja: 'タップ（スペースキー）でジャンプ。空中でもう1回跳べます。<br>障害物と穴をよけて、ゴールの旗まで走りきればステージクリア！<br>途中のアイテムで有利に。ライフ満タンでクリアすると特典つき。全10ステージ！', en: 'Tap (or Space) to jump — you can jump again mid-air.<br>Dodge obstacles and gaps and reach the goal flag to clear the stage!<br>Grab items on the way. Clear with full life for a reward. 10 stages in all!' },
    init: function (E) {
      this.lives = 3; this.gy = E.H - 140; this.startShield = false;
      this.bg = []; for (var i = 0; i < 14; i++) this.bg.push({ x0: i * 73 + E.rnd(0, 40), s: 0.15 + (i % 4) * 0.08, y: E.rnd(0, 1), w: E.rnd(0.6, 1.4), x: 0 });
      this.flakes = []; for (i = 0; i < 40; i++) this.flakes.push({ x: E.rnd(0, E.W), y: E.rnd(0, E.H), v: E.rnd(30, 80) });
    },
    setupStage: function (E) {
      var k = E.stage;
      this.L = [120, 140, 125, 150, 130, 145, 125, 155, 135, 160][k - 1]; this.Lpx = this.L * this.PX; // ステージで長さは上下するが、どんどん長くはならない（難しさは速さと障害物で上げる）
      this.speed0 = 300 + k * 24; this.speed = this.speed0;
      this.gapP = Math.min(0.42, 0.1 + k * 0.032); this.gapMax = 110 + k * 7;
      this.reset(E);
      if (this.startShield) { this.p.shield = true; this.startShield = false; this.shieldGift = 2.5; }
    },
    reset: function (E) {
      this.p = { x: 90, y: this.gy, vy: 0, jumps: 0, rot: 0, shield: false, inv: 0 };
      this.sd = 0; this.obs = []; this.stars = []; this.items = []; this.ground = [{ x: -50, w: E.W + 450 }]; this.groundEnd = E.W + 400;
      this.trailT = 0; this.deadT = 0; this.got = 0; this.spawned = 0; this.acc = 0; this.magnet = 0; this.superT = 0; this.shieldGift = 0;
    },
    // ミスしたら、その場所から少し（10m）戻って再開。星の集計は引き継ぐ
    respawn: function (E) {
      var sd = Math.max(0, this.sd - 10 * this.PX), got = this.got, spawned = this.spawned;
      this.reset(E); this.sd = sd; this.got = got; this.spawned = spawned;
      this.ground = [{ x: -50, w: E.W + 150 }]; this.groundEnd = E.W + 100;
      this.p.inv = 1.2;
    },
    newItems: function (E) {
      var out = [], k = E.stage, x;
      for (x in OBST_NOTE) if (OBST_FROM[x] === k) (function (x) { out.push({ tag: { text: { ja: 'よける', en: 'AVOID' }, color: '#ff4d4d' }, text: T(OBST_NOTE[x]), icon: function (c, cx, cy) { c.fillStyle = theme(k).obs; if (x === 'spikes') { c.beginPath(); for (var i = 0; i < 3; i++) { c.moveTo(cx - 12 + i * 8, cy + 8); c.lineTo(cx - 8 + i * 8, cy - 8); c.lineTo(cx - 4 + i * 8, cy + 8); } c.fill(); } else if (x === 'tunnel') { c.fillRect(cx - 12, cy - 12, 24, 6); c.fillRect(cx - 8, cy + 2, 16, 10); } else if (x === 'double') { c.fillRect(cx - 13, cy - 6, 10, 16); c.fillRect(cx + 3, cy - 6, 10, 16); } else { c.fillRect(cx - 9, cy - 9 + Math.sin(E.t * 4) * 3, 18, 18); } } }); })(x);
      for (x in ITEM_NOTE) if (ITEM_FROM[x] === k) (function (x) { out.push({ tag: { text: { ja: 'とる', en: 'GRAB' }, color: '#2fb344' }, text: T(ITEM_NOTE[x]), icon: function (c, cx, cy) { c.save(); c.translate(cx, cy); c.scale(0.8, 0.8); drawItemIcon(c, x, 0, 0, E.t); c.restore(); } }); })(x);
      return out.slice(0, 2);
    },
    goalText: function (E) { return T(theme(E.stage).name) + T({ ja: '・' + this.L + 'm 走りきろう！', en: ' · Run ' + this.L + 'm!' }); },
    progress: function (E) { var sd = this.sd || 0, left = Math.max(0, Math.ceil((this.Lpx - sd) / this.PX)); return { v: sd / this.Lpx, text: T({ ja: 'ゴールまで ' + left + 'm', en: left + 'm to goal' }) }; },
    hudRight: function (c, E, x, y) { E.drawHearts(c, x, y, this.lives, 3); },
    flagX: function () { return this.p.x + (this.Lpx - this.sd); },
    jump: function (E) {
      var p = this.p; if (!p || p.jumps >= 2 || this.deadT > 0) return;
      p.vy = p.jumps ? -620 : -700; p.jumps++; E.sfx(p.jumps === 1 ? 420 : 620, 0.12, 'square', 0.05, 1.8);
      E.burst(p.x, p.y, '#ffffff', 8, 160, 3);
    },
    onDown: function (x, y, E) { this.jump(E); },
    onKey: function (k, E) { if (k === ' ' || k === 'ArrowUp') this.jump(E); },
    onGround: function (x) { return this.ground.some(function (g) { return x > g.x && x < g.x + g.w; }); },
    // 障害物を1つ置いて、その幅を返す
    place: function (E, type, x) {
      var gy = this.gy, o;
      if (type === 'block') o = { type: type, x: x, w: E.rnd(32, 56), h: E.rnd(32, 48) };
      else if (type === 'pillar') o = { type: type, x: x, w: 30, h: E.rnd(72, 95) };
      else if (type === 'double') { this.obs.push({ type: 'block', x: x, w: 32, h: 40 }); o = { type: 'block', x: x + 32 + E.rnd(150, 190), w: 32, h: E.rnd(36, 48) }; }
      else if (type === 'spikes') o = { type: type, x: x, w: E.rnd(100, 150), h: 20 };
      else if (type === 'tunnel') { o = { type: 'block', x: x + 30, w: 40, h: 34 }; this.obs.push({ type: 'bar', x: x, w: 110, top: gy - 190, bot: gy - 166 }); this.obs.push(o); return 110; }
      else if (type === 'mover') o = { type: type, x: x, w: 34, h: 34, base: gy - 95, amp: 70, ph: Math.random() * 6 };
      this.obs.push(o); return (o.x - x) + o.w;
    },
    build: function (E) {
      var k = E.stage, fx = this.flagX(), types = [], x;
      for (x in OBST_FROM) if (OBST_FROM[x] <= k) types.push(x);
      while (this.groundEnd < E.W + 700) {
        var gap = Math.random() < this.gapP ? E.rnd(85, this.gapMax) : 0;
        if (gap && Math.abs(this.groundEnd - fx) < 260) gap = 0;
        var len = E.rnd(420, 760), gx = this.groundEnd + gap;
        this.ground.push({ x: gx, w: len });
        var pos = gx + E.rnd(150, 260);
        while (pos < gx + len - 140) {
          if (Math.abs(pos - fx) < 240 || pos > fx + 300) { pos += 120; continue; }
          if (Math.random() < 0.72) { var t = E.pick(types); pos += this.place(E, t, pos); }
          pos += E.rnd(200, 320) + this.speed * 0.25;
        }
        for (var j = 0; j < 4; j++) { var sx = gx + 80 + j * 40; if (sx < fx - 40) { this.stars.push({ x: sx, y: this.gy - (Math.random() < 0.5 ? 60 : 150), got: false }); this.spawned++; } }
        // アイテム（ステージにつき数個）
        var its = []; for (x in ITEM_FROM) if (ITEM_FROM[x] <= k) its.push(x);
        if (its.length && Math.random() < 0.28 && gx + len / 2 < fx - 200) this.items.push({ type: E.pick(its), x: gx + len * E.rnd(0.3, 0.7), y: this.gy - E.rnd(90, 130) });
        this.groundEnd = gx + len;
      }
    },
    die: function (E) {
      var p = this.p; this.lives--;
      if (this.lives <= 0) { this.deadT = 0; return E.die({ x: p.x, y: p.y - 18, color: theme(E.stage).trail }); } // 最後のミスはやられ演出
      this.deadT = 1.1;
      E.burst(p.x, p.y - 18, theme(E.stage).trail, 44, 440, 5); E.shake(12); E.boom(0.3); E.flash('#ff4d4d', 0.3);
    },
    // 障害物に当たったとき：スター中は粉砕、シールドがあれば身代わり、なければミス
    hit: function (E, o, i) {
      var s = this, p = s.p, cx = o.x + (o.w || 30) / 2, cy = o.type === 'bar' ? (o.top + o.bot) / 2 : o.type === 'mover' ? s.moverY(o, E) : s.gy - o.h / 2;
      if (s.superT > 0 || p.shield || p.inv > 0) {
        if (p.inv > 0 && s.superT <= 0 && !p.shield) return false;
        s.obs.splice(i, 1); E.burst(cx, cy, theme(E.stage).obs, 30, 380, 5); E.ring(cx, cy, '#fff', 60); E.shake(7); E.boom(0.15);
        if (s.superT > 0) { E.addScore(50); E.text(cx, cy - 30, '+50', '#ffe066', 20); }
        else { p.shield = false; p.inv = 0.8; E.text(p.x + 30, p.y - 70, T({ ja: 'シールドで防いだ！', en: 'Shield saved you!' }), '#a5d8ff', 18); E.sfx(700, 0.2, 'triangle', 0.06, 0.5); }
        return false;
      }
      s.die(E); return true;
    },
    moverY: function (o, E) { return o.base + Math.sin(E.t * 2.4 + o.ph) * o.amp; },
    update: function (dt, E) {
      var s = this, p = s.p;
      if (s.shieldGift > 0) s.shieldGift -= dt;
      if (s.deadT > 0) {
        s.deadT -= dt;
        if (s.deadT <= 0) { s.respawn(E); var m = Math.floor(s.sd / s.PX); E.text(E.W / 2, E.H / 2, T({ ja: m + 'm から再スタート！', en: 'Restart from ' + m + 'm!' }), '#fff', 30); E.sfx(523, 0.15, 'square', 0.05); }
        return;
      }
      if (s.superT > 0) s.superT -= dt; if (s.magnet > 0) s.magnet -= dt; if (p.inv > 0) p.inv -= dt;
      s.speed = Math.min(s.speed0 + 120, s.speed0 + s.sd / 60) * (s.superT > 0 ? 1.3 : 1);
      var mv = s.speed * dt; s.sd += mv;
      s.acc += mv / 10; if (s.acc >= 1) { var add = Math.floor(s.acc); s.acc -= add; E.addScore(add, true); }
      [s.ground, s.obs, s.stars, s.items].forEach(function (a) { a.forEach(function (o) { o.x -= mv; }); });
      s.groundEnd -= mv; s.ground = s.ground.filter(function (g) { return g.x + g.w > -50; });
      s.obs = s.obs.filter(function (o) { return o.x + (o.w || 30) > -50; }); s.stars = s.stars.filter(function (o) { return o.x > -30 && !o.got; });
      s.items = s.items.filter(function (o) { return o.x > -30 && !o.got; });
            s.build(E);
      p.vy += 2000 * dt; var ny = p.y + p.vy * dt;
      if (p.vy >= 0 && p.y <= s.gy && ny >= s.gy && s.onGround(p.x)) {
        if (p.jumps) { E.burst(p.x, s.gy, '#ffffff', 10, 140, 3); E.sfx(160, 0.06, 'triangle', 0.05); }
        ny = s.gy; p.vy = 0; p.jumps = 0;
      } else if (p.y >= s.gy - 0.5 && !s.onGround(p.x) && p.jumps === 0) p.jumps = 1;
      p.y = ny; p.rot = p.jumps ? p.rot + dt * 10 : 0;
      s.trailT -= dt;
      if (s.trailT <= 0) { s.trailT = 0.03; E.parts.push({ x: p.x - 14, y: p.y - 18, vx: -120, vy: -60, life: 0.35, max: 0.35, c: s.superT > 0 ? E.hsl(E.t * 600 % 360, 95, 60) : theme(E.stage).trail, s: s.superT > 0 ? 8 : 5, g: 1 }); }
      // 当たり判定（プレイヤーは x±14、y-34〜y-2）
      var pl = p.x - 14, pr = p.x + 14, pt = p.y - 34, pb = p.y - 2;
      for (var i = s.obs.length - 1; i >= 0; i--) {
        var o = s.obs[i], ot, ob;
        if (pr < o.x || pl > o.x + o.w) continue;
        if (o.type === 'bar') { ot = o.top; ob = o.bot; }
        else if (o.type === 'mover') { var my = s.moverY(o, E); ot = my - 17; ob = my + 17; }
        else { ot = s.gy - o.h + 4; ob = s.gy; }
        if (pb > ot && pt < ob) { if (s.hit(E, o, i)) return; }
      }
      s.stars.forEach(function (st) {
        if (st.got) return;
        if (s.magnet > 0) { var dx = p.x - st.x, dy = (p.y - 18) - st.y, d = Math.hypot(dx, dy); if (d < 200) { st.x += dx / d * 600 * dt; st.y += dy / d * 600 * dt; } }
        if (Math.abs(st.x - p.x) < 26 && Math.abs(st.y - (p.y - 18)) < 34) {
          st.got = true; s.got++; E.addScore(25); E.burst(st.x, st.y, '#ffe066', 16, 270, 3.5); E.text(st.x, st.y - 20, '+25', '#ffe066', 18); E.sfx(1100, 0.08, 'square', 0.04, 1.5);
        }
      });
      s.items.forEach(function (it) {
        if (it.got || Math.abs(it.x - p.x) > 28 || Math.abs(it.y - (p.y - 18)) > 36) return;
        it.got = true; E.burst(it.x, it.y, '#ffffff', 24, 300, 4); E.ring(it.x, it.y, '#fff', 70); E.sfx(880, 0.25, 'triangle', 0.07, 2);
        if (it.type === 'shield') { p.shield = true; E.text(p.x + 40, p.y - 80, T({ ja: 'シールド！', en: 'SHIELD!' }), '#a5d8ff', 22); }
        if (it.type === 'magnet') { s.magnet = 7; E.text(p.x + 40, p.y - 80, T({ ja: 'マグネット！', en: 'MAGNET!' }), '#ff8787', 22); }
        if (it.type === 'super') { s.superT = 4.5; E.text(E.W / 2, E.H / 2 - 60, T({ ja: 'スーパースター！', en: 'SUPER STAR!' }), '#ffe066', 36); E.flash('#fff6c0', 0.3); E.shake(6); }
      });
      if (p.y > E.H + 60) return s.die(E);
      if (s.sd >= s.Lpx) {
        var ratio = s.spawned ? s.got / s.spawned : 1;
        E.burst(p.x, p.y - 18, '#ffe066', 50, 420, 4.5);
        var bonus = 300 * E.stage + s.got * 10;
        if (s.lives >= 3) {
          bonus += 500 * E.stage; s.startShield = E.stage < this.STAGES;
          E.text(E.W / 2, E.H - 230, T({ ja: 'ライフ満タンボーナス！', en: 'FULL LIFE BONUS!' }), '#ff8aa0', 24);
          if (s.startShield) E.text(E.W / 2, E.H - 200, T({ ja: '次はシールド付きでスタート', en: 'Next stage starts with a shield' }), '#a5d8ff', 18);
        } else { s.lives++; E.text(E.W / 2, E.H - 200, T({ ja: 'ライフ +1', en: 'LIFE +1' }), '#ff8aa0', 26); }
        E.stageClear(bonus, ratio >= 0.7 ? 3 : ratio >= 0.4 ? 2 : 1);
      }
    },
    drawBg: function (c, E, th, ti) {
      var s = this, gy = s.gy, SPAN = E.W + 600, off = s.sd;
      // 背景は決まった並びのまま、走った距離に合わせて流れるだけ（ちらつかない）
      s.bg.forEach(function (b) { b.x = (((b.x0 - off * b.s) % SPAN) + SPAN) % SPAN - 300; });
      if (ti === 0) { // 丘と雲
        c.fillStyle = 'rgba(45,27,78,.35)'; s.bg.forEach(function (b, i) { if (i % 2) return; c.beginPath(); c.ellipse(b.x, gy + 10, 160 * b.w, 90 * b.w, 0, Math.PI, 0); c.fill(); });
        c.fillStyle = 'rgba(255,255,255,.5)'; s.bg.forEach(function (b, i) { if (!(i % 2)) return; c.beginPath(); c.ellipse(b.x, 140 + b.y * 180, 50 * b.w, 16, 0, 0, 6.283); c.fill(); });
      } else if (ti === 1) { // ビル街と星
        c.fillStyle = '#fff'; for (var i = 0; i < 30; i++) { c.globalAlpha = 0.3 + (i % 3) * 0.15; c.fillRect((((i * 97 - off * 0.04) % E.W) + E.W) % E.W, 110 + (i * 53) % 240, 2, 2); } c.globalAlpha = 1;
        s.bg.forEach(function (b) { var h = 120 + b.y * 200, w = 60 * b.w; c.fillStyle = '#121030'; c.fillRect(b.x, gy - h, w, h);
          c.fillStyle = 'rgba(255,214,102,.55)'; var bi = Math.round(b.x0); for (var r = 0, yy = gy - h + 12; yy < gy - 12; yy += 18, r++) for (var q = 0, xx = b.x + 8; xx < b.x + w - 8; xx += 14, q++) if ((r * 7 + q * 3 + bi) % 5 > 1) c.fillRect(xx, yy, 6, 8); });
      } else if (ti === 2) { // 太陽と砂丘
        c.fillStyle = 'rgba(255,240,200,.9)'; c.beginPath(); c.arc(E.W - 90, 200, 46, 0, 6.283); c.fill();
        c.fillStyle = 'rgba(200,110,50,.45)'; s.bg.forEach(function (b) { c.beginPath(); c.ellipse(b.x, gy + 20, 190 * b.w, 70 * b.w, 0, Math.PI, 0); c.fill(); });
      } else if (ti === 3) { // 雪山と雪
        s.bg.forEach(function (b, i) { if (i % 2) return; var h = 180 + b.y * 140, w = 150 * b.w; c.fillStyle = '#9db8d9'; c.beginPath(); c.moveTo(b.x - w, gy); c.lineTo(b.x, gy - h); c.lineTo(b.x + w, gy); c.fill();
          c.fillStyle = '#fff'; c.beginPath(); c.moveTo(b.x - w * 0.3, gy - h * 0.7); c.lineTo(b.x, gy - h); c.lineTo(b.x + w * 0.3, gy - h * 0.7); c.fill(); });
        c.fillStyle = '#fff'; s.flakes.forEach(function (f) { f.y += f.v / 60; f.x -= 1; if (f.y > E.H) { f.y = E.HUD_H; f.x = E.rnd(0, E.W + 100); } if (f.x < 0) f.x += E.W; c.beginPath(); c.arc(f.x, f.y, 2, 0, 6.283); c.fill(); });
      } else { // 宇宙：星と惑星
        c.fillStyle = '#fff'; for (i = 0; i < 50; i++) { c.globalAlpha = 0.35 + (i % 3) * 0.2; c.fillRect((((i * 83 - off * 0.03) % E.W) + E.W) % E.W, 100 + (i * 61) % 420, 2, 2); } c.globalAlpha = 1;
        s.bg.forEach(function (b, i) { if (i % 4) return; c.fillStyle = E.hsl(200 + i * 30, 70, 55); c.beginPath(); c.arc(b.x, 160 + b.y * 200, 26 * b.w, 0, 6.283); c.fill();
          c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 3; c.beginPath(); c.ellipse(b.x, 160 + b.y * 200, 44 * b.w, 10 * b.w, -0.3, 0, 6.283); c.stroke(); });
      }
    },
    drawObs: function (c, E, o, th, ti) {
      var gy = this.gy;
      c.fillStyle = th.obs;
      if (o.type === 'spikes') { c.beginPath(); for (var x = o.x; x < o.x + o.w - 4; x += 14) { c.moveTo(x, gy); c.lineTo(x + 7, gy - o.h); c.lineTo(x + 14, gy); } c.fill(); return; }
      if (o.type === 'bar') { c.fillRect(o.x, o.top, o.w, o.bot - o.top); c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(o.x, o.bot - 5, o.w, 5);
        c.fillStyle = th.obs; c.globalAlpha = 0.5; c.fillRect(o.x + 4, E.HUD_H, 4, o.top - E.HUD_H); c.fillRect(o.x + o.w - 8, E.HUD_H, 4, o.top - E.HUD_H); c.globalAlpha = 1; return; }
      var top = o.type === 'mover' ? this.moverY(o, E) - 17 : gy - o.h;
      if (ti === 2 && o.type === 'pillar') { // サボテン
        c.fillRect(o.x + 8, top, 14, o.h); c.fillRect(o.x - 2, top + 22, 8, 26); c.fillRect(o.x - 2, top + 40, 14, 8); c.fillRect(o.x + 24, top + 14, 8, 24); c.fillRect(o.x + 18, top + 32, 14, 8); return;
      }
      if (ti === 4) { c.shadowColor = th.obs; c.shadowBlur = 16; }
      c.fillRect(o.x, top, o.w, o.type === 'mover' ? 34 : o.h); c.shadowBlur = 0;
      c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(o.x, top, o.w, 6);
      if (o.type === 'mover') { c.strokeStyle = 'rgba(255,255,255,.25)'; c.setLineDash([4, 6]); c.beginPath(); c.moveTo(o.x + 17, o.base - o.amp - 17); c.lineTo(o.x + 17, o.base + o.amp + 17); c.stroke(); c.setLineDash([]); }
    },
    draw: function (c, E) {
      var k = E.stage, th = theme(k), ti = themeIdx(k), s = this;
      var g = c.createLinearGradient(0, 0, 0, E.H); g.addColorStop(0, th.sky[0]); g.addColorStop(1, th.sky[1]); c.fillStyle = g; c.fillRect(-20, -20, E.W + 40, E.H + 40);
      if (!s.p) return;
      s.drawBg(c, E, th, ti);
      s.ground.forEach(function (gr) { c.fillStyle = th.ground; c.fillRect(gr.x, s.gy, gr.w, E.H - s.gy + 20); c.fillStyle = th.top; c.fillRect(gr.x, s.gy, gr.w, 6); });
      var fx = s.flagX();
      if (fx < E.W + 60) {
        c.fillStyle = '#fff'; c.fillRect(fx - 2, s.gy - 130, 5, 130);
        for (var yy = 0; yy < 4; yy++) for (var xx = 0; xx < 6; xx++) { c.fillStyle = (xx + yy) % 2 ? '#111' : '#fff'; c.fillRect(fx + 3 + xx * 9, s.gy - 130 + yy * 9 + Math.sin(E.t * 8 + xx) * 2, 9, 9); }
        E.outlined(c, 'GOAL', fx + 30, s.gy - 150, 18, '#ffd166');
      }
      s.obs.forEach(function (o) { s.drawObs(c, E, o, th, ti); });
      s.stars.forEach(function (st) { E.drawStar(c, st.x, st.y + Math.sin(E.t * 6 + st.x * 0.05) * 4, 13); });
      s.items.forEach(function (it) { drawItemIcon(c, it.type, it.x, it.y, E.t); });
      var p = s.p;
      if (s.deadT <= 0 && !(E.death && E.death.blown) && !(p.inv > 0 && Math.sin(E.t * 40) > 0)) {
        c.save(); c.translate(p.x, p.y - 18); c.rotate(p.rot);
        c.fillStyle = s.superT > 0 ? E.hsl(E.t * 600 % 360, 95, 65) : '#fff'; c.fillRect(-16, -16, 32, 32);
        c.fillStyle = '#2d1b4e'; c.fillRect(4, -8, 6, 8); c.restore();
        if (p.shield) { c.strokeStyle = 'rgba(165,216,255,' + (0.6 + 0.3 * Math.sin(E.t * 6)) + ')'; c.lineWidth = 3; c.beginPath(); c.arc(p.x, p.y - 18, 28, 0, 6.283); c.stroke(); c.fillStyle = 'rgba(165,216,255,.15)'; c.fill(); }
        if (s.magnet > 0) { c.strokeStyle = 'rgba(255,135,135,.35)'; c.lineWidth = 2; c.beginPath(); c.arc(p.x, p.y - 18, 40 + (E.t * 80) % 40, 0, 6.283); c.stroke(); }
      }
      if (E.state === 'title') return;
      E.drawStar(c, 26, E.HUD_H + 20, 10); E.outlined(c, '× ' + s.got, 42, E.HUD_H + 21, 16, '#fff', 'left');
      var bx = E.W - 20;
      if (s.superT > 0) { E.outlined(c, T({ ja: '無敵 ', en: 'STAR ' }) + s.superT.toFixed(1), bx, E.HUD_H + 21, 15, '#ffe066', 'right'); bx -= 90; }
      if (s.magnet > 0) { E.outlined(c, T({ ja: '磁石 ', en: 'MAG ' }) + s.magnet.toFixed(1), bx, E.HUD_H + 21, 15, '#ff8787', 'right'); }
      if (s.shieldGift > 0) E.outlined(c, T({ ja: '特典：シールド付きスタート！', en: 'Reward: starting with a shield!' }), E.W / 2, E.HUD_H + 50, 18, '#a5d8ff');
    }
  });
})();
