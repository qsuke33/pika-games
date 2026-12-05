/* スターブラスター：指で機体を動かして（指を置いた場所から動かした分だけ動くので、指で機体が隠れない）、
   自動で撃つ弾で敵を倒す。決まった数を倒すとボスが登場、ボスを倒すとステージクリア。全10ステージ。
   武器（アイテムで切り替え）：バルカン・スプレッド（扇形）・レーザー（貫通ビーム）・ホーミング（追尾ミサイル）。P で強化（3段階）。
   ボスは2ステージごとに入れ替わる5体（弱い順）：ドローン → クラブ → スパイラル → バトルシップ → ダークスター */
(function () {
  var T = function (o) { return E.T(o); };
  var SHIP_Y = 540, SHIP_SPEED = 430; // 自機の最高速度（px/秒）
  var ITEM_COL = { power: '#ff922b', shield: '#4dabf7', bomb: '#fa5252', spread: '#ffa94d', laser: '#3bc9db', homing: '#f783ac' };
  var WEAPONS = {
    vulcan: { ja: 'バルカン', en: 'Vulcan', col: '#ffe066' },
    spread: { ja: 'スプレッド', en: 'Spread', col: '#ffa94d' },
    laser: { ja: 'レーザー', en: 'Laser', col: '#3bc9db' },
    homing: { ja: 'ホーミング', en: 'Homing', col: '#f783ac' }
  };
  var WEAPON_FROM = { spread: 1, laser: 3, homing: 5 };
  var BOSSES = [
    { name: { ja: 'ドローン', en: 'DRONE' } }, { name: { ja: 'クラブ', en: 'CRAB' } }, { name: { ja: 'スパイラル', en: 'SPIRAL' } },
    { name: { ja: 'バトルシップ', en: 'BATTLESHIP' } }, { name: { ja: 'ダークスター', en: 'DARK STAR' } }
  ];
  E.run({
    id: 'shooter', emoji: '🚀', STAGES: 10,
    name: { ja: 'スターブラスター', en: 'Star Blaster' },
    howto: { ja: '画面のどこかに指を置いて動かすと、機体が同じだけ動きます（指で機体が隠れません）。弾は自動で発射！<br>敵を倒すとボスが登場。ボスは2ステージごとに入れ替わり、だんだん強くなります。<br>S・L・H のアイテムで武器が変わり（扇形・貫通レーザー・追尾ミサイル）、P で強化。全10ステージ！', en: 'Put a finger anywhere and slide — the ship moves by the same amount, so your finger never hides it. It fires automatically!<br>Defeat enough enemies and a boss appears. Bosses change every two stages and get tougher.<br>S, L and H switch weapons (spread, piercing laser, homing missiles); P powers up. 10 stages in all!' },
    tapStart: true,
    newItems: function (E) {
      var self = this, out = [], k = E.stage, it = function (t) { return function (c, x, y) { self.drawItem(c, t, x, y, 11); }; };
      if (k === 1) out.push({ text: T({ ja: 'S：スプレッド（扇形に撃つ）', en: 'S: Spread shot (fan)' }), icon: it('spread') }, { text: T({ ja: 'P：今の武器を強化（3段階）', en: 'P: power up your weapon (3 levels)' }), icon: it('power') });
      if (k === 2) out.push({ text: T({ ja: '敵が弾を撃ってくる！', en: 'Enemies shoot back!' }), icon: function (c, x, y) { c.fillStyle = '#ff6b6b'; c.beginPath(); c.arc(x, y, 6, 0, 6.283); c.fill(); } });
      if (k === 3) out.push({ text: T({ ja: 'L：レーザー（敵を貫通する光線）', en: 'L: Laser (a piercing beam)' }), icon: it('laser') }, { text: T({ ja: 'シールド：1回だけ守ってくれる', en: 'Shield: blocks one hit' }), icon: it('shield') });
      if (k === 4) out.push({ text: T({ ja: 'ボム：画面の敵と弾をまとめて一掃', en: 'Bomb: clears enemies and bullets' }), icon: it('bomb') });
      if (k === 5) out.push({ text: T({ ja: 'H：ホーミング（敵を追いかける）', en: 'H: Homing missiles' }), icon: it('homing') });
      if (k === 6) out.push({ text: T({ ja: 'かたい敵：何発も当てて倒す', en: 'Tough enemies: take several hits' }), icon: function (c, x, y) { c.fillStyle = '#868e96'; c.fillRect(x - 9, y - 9, 18, 18); c.strokeStyle = '#fff'; c.lineWidth = 2; c.strokeRect(x - 6, y - 6, 12, 12); } });
      return out.slice(0, 2);
    },
    init: function (E) { this.lives = 3; this.power = 1; this.weapon = 'vulcan'; },
    setupStage: function (E) {
      var k = E.stage, s = this;
      s.ship = { x: E.W / 2, y: SHIP_Y, inv: 1, shield: s.shieldKeep || false }; s.shieldKeep = false;
      s.shots = []; s.foes = []; s.bullets = []; s.items = []; s.stars = []; s.lasers = []; s.beam = null;
      for (var i = 0; i < 50; i++) s.stars.push({ x: Math.random() * E.W, y: Math.random() * E.H, v: 40 + (i % 3) * 50 });
      s.dead = null; s.goal = 12 + k * 2; s.killed = 0; s.boss = null; s.fireT = 0; s.spawnT = 0.8; s.hitHere = 0; s.bombFx = 0;
    },
    goalText: function (E) { var b = BOSSES[Math.floor((E.stage - 1) / 2)]; return T({ ja: '敵を' + this.goal + '機倒して、ボス「' + b.name.ja + '」をやっつけろ！', en: 'Down ' + this.goal + ' enemies, then beat the ' + b.name.en + '!' }); },
    bossRatio: function () { var b = this.boss, h = 0, m = 0; b.parts.forEach(function (p) { h += Math.max(0, p.hp); m += p.max; }); return h / m; },
    progress: function (E) {
      var s = this;
      if (s.boss) { var r = s.bossRatio(); return { v: 0.8 + 0.2 * (1 - r), text: T({ ja: 'ボス 残り' + Math.ceil(r * 100) + '%', en: 'BOSS ' + Math.ceil(r * 100) + '%' }) }; }
      var left = Math.max(0, s.goal - s.killed); return { v: 0.8 * s.killed / s.goal, text: T({ ja: 'ボスまで あと' + left + '機', en: left + ' to the boss' }) };
    },
    hudRight: function (c, E, x, y) { E.drawHearts(c, x, y, this.lives, 3); },
    // 操作：指を置いた場所からの移動量で動かす。マウスはカーソルに追従
    onDown: function (x, y) { this.drag = { x: x, y: y, sx: this.ship ? this.ship.x : 0, sy: this.ship ? this.ship.y : 0 }; },
    onMove: function (x, y, E, hover) {
      var s = this; if (!s.ship || E.state !== 'play') return;
      if (hover) { s.ship.tx = x; s.ship.ty = Math.max(E.HUD_H + 160, y); return; }
      if (!E.down) return;
      if (!s.drag) s.drag = { x: x, y: y, sx: s.ship.x, sy: s.ship.y };
      s.ship.tx = s.drag.sx + (x - s.drag.x) * 1.2; s.ship.ty = s.drag.sy + (y - s.drag.y) * 1.2;
    },
    onUp: function () { this.drag = null; },
    spawn: function (E) {
      var k = E.stage, s = this, kinds = ['dart', 'dart', 'wave'];
      if (k >= 2) kinds.push('gunner'); if (k >= 4) kinds.push('zig'); if (k >= 6) kinds.push('tank');
      var kind = E.pick(kinds), n = kind === 'dart' ? E.irnd(2, 3 + Math.floor(k / 3)) : 1, x0 = E.rnd(50, E.W - 50);
      for (var i = 0; i < n; i++) {
        var f = { kind: kind, x: kind === 'dart' ? Math.max(30, Math.min(E.W - 30, x0 + (i - (n - 1) / 2) * 46)) : x0, y: E.HUD_H - 30, t: 0, ph: Math.random() * 6, hit: 0 };
        f.hp = kind === 'tank' ? 6 + Math.floor(k / 2) : kind === 'gunner' ? 2 : 1; f.r = kind === 'tank' ? 22 : 16;
        f.vy = kind === 'dart' ? 170 + k * 8 : kind === 'tank' ? 55 : 90 + k * 5; f.cd = E.rnd(0.6, 1.6);
        s.foes.push(f);
      }
    },
    /* ---- 自機の武器 ---- */
    fire: function (E) {
      var s = this, x = s.ship.x, y = s.ship.y - 22, lv = s.power, w = s.weapon;
      if (w === 'vulcan') {
        s.fireT = 0.15;
        var xs = lv === 1 ? [0] : lv === 2 ? [-7, 7] : [-12, 0, 12];
        xs.forEach(function (dx) { s.shots.push({ x: x + dx, y: y, vx: dx * 4, vy: -780, dmg: 1, kind: 'v' }); });
        E.sfx(1200, 0.04, 'square', 0.02, 0.6);
      } else if (w === 'spread') {
        s.fireT = 0.22;
        var n = 2 + lv; // 3〜5発。広がりは控えめ、遠くまでは届かない
        for (var i = 0; i < n; i++) { var a = (i - (n - 1) / 2) * 0.09; s.shots.push({ x: x, y: y, vx: Math.sin(a) * 640, vy: -Math.cos(a) * 640, dmg: 0.8, kind: 's', life: 0.62 }); }
        E.sfx(900, 0.05, 'square', 0.02, 0.5);
      } else if (w === 'homing') {
        s.fireT = 0.42;
        for (i = 0; i < lv + 1; i++) { var d = i % 2 ? 1 : -1; s.shots.push({ x: x + d * 12, y: y + 6, vx: d * (180 + i * 40), vy: -260, dmg: 1.6, kind: 'h', life: 2.5 }); }
        E.sfx(500, 0.08, 'sawtooth', 0.02, 1.6);
      }
    },
    nearestTarget: function (x, y) {
      var s = this, best = null, bd = 1e9;
      s.foes.forEach(function (f) { var d = Math.hypot(f.x - x, f.y - y); if (d < bd && f.y > 100) { bd = d; best = f; } });
      if (s.boss) s.boss.parts.forEach(function (p) { if (p.hp <= 0) return; var px = s.boss.x + p.dx, py = s.boss.y + p.dy, d = Math.hypot(px - x, py - y); if (d < bd) { bd = d; best = { x: px, y: py }; } });
      return best;
    },
    enemyShot: function (E, x, y, ang, sp, o) { var b = { x: x, y: y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp }; if (o) for (var k in o) b[k] = o[k]; this.bullets.push(b); },
    aim: function (x, y) { return Math.atan2(this.ship.y - y, this.ship.x - x); },
    kill: function (E, f) {
      var s = this, pts = f.kind === 'tank' ? 150 : f.kind === 'gunner' ? 60 : 30;
      E.burst(f.x, f.y, s.foeCol(f), 26, 340, 4.5); E.ring(f.x, f.y, '#fff', 50); E.pop(Math.min(20, s.killed % 20)); E.shake(f.kind === 'tank' ? 8 : 3);
      E.addScore(pts); E.text(f.x, f.y - 20, '+' + pts, '#ffe066', 16);
      if (!s.boss) s.killed++;
      var k = E.stage, drop = f.kind === 'tank' ? 0.6 : 0.1;
      if (Math.random() < drop) {
        var kinds = ['power', 'power'];
        for (var w in WEAPON_FROM) if (WEAPON_FROM[w] <= k && w !== s.weapon) kinds.push(w, w);
        if (s.weapon !== 'vulcan' && k >= 2) kinds.push('vulcan');
        if (k >= 3) kinds.push('shield'); if (k >= 4) kinds.push('bomb');
        s.items.push({ type: E.pick(kinds), x: f.x, y: f.y });
      }
      if (!s.boss && s.killed >= s.goal) s.startBoss(E);
    },
    /* ---- ボス ---- */
    startBoss: function (E) {
      var k = E.stage, s = this, id = Math.floor((k - 1) / 2), hard = (k - 1) % 2 === 1, m = hard ? 1.35 : 1, b;
      var P = function (dx, dy, w, h, hp, o) { var p = { dx: dx, dy: dy, w: w, h: h, hp: hp * m, max: hp * m, hit: 0 }; if (o) for (var q in o) p[q] = o[q]; return p; };
      if (id === 0) b = { parts: [P(0, 0, 70, 40, 60, { core: true })], ty: E.HUD_H + 120 };
      else if (id === 1) b = { parts: [P(0, 0, 84, 52, 110, { core: true }), P(-72, 18, 40, 34, 30, { claw: -1 }), P(72, 18, 40, 34, 30, { claw: 1 })], ty: E.HUD_H + 110, dashT: 5 };
      else if (id === 2) { b = { parts: [P(0, 0, 60, 60, 170, { core: true })], ty: E.HUD_H + 150 }; for (var i = 0; i < 4; i++) b.parts.push(P(0, 0, 34, 34, 26, { orb: i })); }
      else if (id === 3) b = { parts: [P(0, -6, 64, 44, 170, { core: true, locked: true }), P(-130, 6, 40, 36, 45, { turret: 1 }), P(-62, 18, 40, 36, 45, { turret: 1 }), P(62, 18, 40, 36, 45, { turret: 1 }), P(130, 6, 40, 36, 45, { turret: 1 })], ty: E.HUD_H + 70, laserT: 3 };
      else b = { parts: [P(0, 0, 96, 96, 520, { core: true })], ty: E.HUD_H + 150, laserT: 4, phase: 1 };
      b.id = id; b.hard = hard; b.x = E.W / 2; b.y = -90; b.t = 0; b.cd = 1.5; b.cd2 = 2; b.ph = 0;
      s.boss = b; s.bullets = [];
      E.text(E.W / 2, 300, 'WARNING!!', '#ff6b6b', 42); E.text(E.W / 2, 350, T(BOSSES[id].name), '#fff', 26);
      E.flash('#ff4d4d', 0.25); E.shake(8); E.sfx(140, 0.6, 'sawtooth', 0.06, 0.5); E.sfx(140, 0.6, 'sawtooth', 0.06, 0.5, 0.7);
    },
    partPos: function (p) { return { x: this.boss.x + p.dx, y: this.boss.y + p.dy }; },
    // 弾が当たったボスの部位（いなければ null）。ロック中のコアには当たっても効かない
    bossPartAt: function (x, y, pad) {
      var b = this.boss; if (!b || b.y < E.HUD_H - 20) return null;
      for (var i = b.parts.length - 1; i >= 0; i--) { var p = b.parts[i]; if (p.hp <= 0) continue; var q = this.partPos(p); if (Math.abs(x - q.x) < p.w / 2 + (pad || 0) && Math.abs(y - q.y) < p.h / 2 + (pad || 0)) return p; }
      return null;
    },
    damagePart: function (E, p, dmg) {
      var s = this, b = s.boss; if (!b || p.hp <= 0) return;
      if (p.core && p.locked) { p.hit = 0.5; return; }
      if (p.core && b.id === 2 && b.parts.some(function (o) { return o.orb !== undefined && o.hp > 0; })) dmg *= 0.3; // スパイラル：子機が残っているとコアは硬い
      dmg *= 1.25; // 自機の攻撃を弱めたぶん、ボス戦が長引きすぎないように
      p.hp -= dmg; p.hit = 1;
      if (p.hp <= 0 && !p.core) {
        var q = s.partPos(p); E.burst(q.x, q.y, '#ffd43b', 40, 380, 5); E.ring(q.x, q.y, '#fff', 70); E.boom(0.2); E.shake(8); E.addScore(300); E.text(q.x, q.y - 20, '+300', '#ffe066', 18);
        if (b.id === 3 && !b.parts.some(function (o) { return o.turret && o.hp > 0; })) { b.parts[0].locked = false; E.text(E.W / 2, 300, T({ ja: 'コアがむき出しに！', en: 'CORE EXPOSED!' }), '#ffe066', 26); }
      }
    },
    updateBoss: function (dt, E) {
      var s = this, b = s.boss, k = E.stage, sh = s.ship, core = b.parts[0], hard = b.hard, a, i, n;
      b.t += dt; b.parts.forEach(function (p) { if (p.hit > 0) p.hit -= dt * 6; });
      if (core.hp <= 0) return s.bossDown(E);
      if (b.id === 2) b.parts.forEach(function (p) { if (p.orb === undefined) return; var an = b.t * 1.6 * (hard ? 1.2 : 1) + p.orb * Math.PI / 2; p.dx = Math.cos(an) * 86; p.dy = Math.sin(an) * 86; });
      if (b.y < b.ty - 1 && !b.dashing) { b.y += (b.ty - b.y) * Math.min(1, dt * 1.5); return; }
      b.cd -= dt; b.cd2 -= dt;
      var spd = hard ? 1.2 : 1;
      if (b.id === 0) { // ドローン：ゆっくり左右。ねらい撃ち
        b.x = E.W / 2 + Math.sin(b.t * 0.8) * 110;
        if (b.cd <= 0) { b.cd = hard ? 1.0 : 1.3; n = hard ? 3 : 1; for (i = 0; i < n; i++) s.enemyShot(E, b.x, b.y + 20, s.aim(b.x, b.y) + (i - (n - 1) / 2) * 0.28, 190); }
        if (hard && b.cd2 <= 0) { b.cd2 = 3.2; for (i = 0; i < 10; i++) s.enemyShot(E, b.x, b.y, i / 10 * 6.283 + b.t, 140); }
      } else if (b.id === 1) { // クラブ：左右に動き、ハサミからねらい撃ち、本体は扇形。ときどき突進
        if (!b.dashing) b.x = E.W / 2 + Math.sin(b.t * 1.1 * spd) * 100;
        b.dashT -= dt;
        if (b.dashT <= 0 && !b.dashing) { b.dashing = 1; b.dashV = 0; b.warn = 0.7; }
        if (b.dashing) {
          if (b.warn > 0) { b.warn -= dt; b.x += (sh.x - b.x) * Math.min(1, dt * 3); }
          else if (b.dashing === 1) { b.y += 520 * dt; if (b.y > 470) b.dashing = 2; }
          else { b.y -= 260 * dt; if (b.y <= b.ty) { b.y = b.ty; b.dashing = 0; b.dashT = hard ? 4 : 5.5; } }
        } else {
          if (b.cd <= 0) { b.cd = hard ? 1.2 : 1.6; n = hard ? 7 : 5; for (i = 0; i < n; i++) s.enemyShot(E, b.x, b.y + 26, Math.PI / 2 + (i - (n - 1) / 2) * 0.22, 170); }
          if (b.cd2 <= 0) { b.cd2 = 0.9; b.parts.forEach(function (p) { if (p.claw && p.hp > 0) { var q = s.partPos(p); s.enemyShot(E, q.x, q.y + 14, s.aim(q.x, q.y), 230); } }); }
        }
      } else if (b.id === 2) { // スパイラル：子機が回り、コアはらせん弾
        b.x = E.W / 2 + Math.sin(b.t * 0.6) * 70;
        b.spiralT = (b.spiralT || 0) + dt; var cyc = b.spiralT % 3.4;
        if (cyc < 2 && b.cd <= 0) { b.cd = hard ? 0.07 : 0.1; a = b.t * 3.2; s.enemyShot(E, b.x, b.y, a, 150); s.enemyShot(E, b.x, b.y, a + Math.PI, 150); if (hard) s.enemyShot(E, b.x, b.y, a + Math.PI / 2, 150); }
        if (b.cd2 <= 0) { b.cd2 = 1.6; b.parts.forEach(function (p) { if (p.orb !== undefined && p.hp > 0) { var q = s.partPos(p); s.enemyShot(E, q.x, q.y, s.aim(q.x, q.y), 200); } }); }
      } else if (b.id === 3) { // バトルシップ：横長の戦艦。砲台を全部こわすとコアが出る。予告つきの縦レーザー
        b.x = E.W / 2 + Math.sin(b.t * 0.5) * 20;
        if (b.cd <= 0) { b.cd = hard ? 0.8 : 1.1; b.parts.forEach(function (p) { if (p.turret && p.hp > 0 && Math.random() < 0.6) { var q = s.partPos(p); s.enemyShot(E, q.x, q.y + 16, s.aim(q.x, q.y) + E.rnd(-0.1, 0.1), 200); } }); }
        if (!core.locked && b.cd2 <= 0) { b.cd2 = 1.5; for (i = 0; i < 12; i++) s.enemyShot(E, b.x, b.y, i / 12 * 6.283 + b.t, 150); }
        b.laserT -= dt;
        if (b.laserT <= 0) { b.laserT = hard ? 3.2 : 4.2; s.lasers.push({ x: sh.x, warn: 0.9, on: 0.6, w: 30 }); if (hard) s.lasers.push({ x: E.rnd(40, E.W - 40), warn: 0.9, on: 0.6, w: 30 }); }
      } else { // ダークスター：最後のボス。リング弾と追尾弾、HPが半分を切ると変身してレーザーの雨
        if (b.phase === 1 && core.hp < core.max / 2) { b.phase = 2; E.flash('#b388ff', 0.5); E.shake(14); E.text(E.W / 2, 300, T({ ja: 'ダークスター 本気モード！', en: 'DARK STAR ENRAGED!' }), '#d0bfff', 26); s.bullets = []; E.sfx(110, 0.8, 'sawtooth', 0.08, 0.4); }
        var p2 = b.phase === 2;
        b.x = E.W / 2 + Math.sin(b.t * (p2 ? 0.9 : 0.6)) * (p2 ? 120 : 90); b.y = b.ty + Math.sin(b.t * 1.3) * (p2 ? 30 : 12);
        if (b.cd <= 0) { b.cd = p2 ? 1.3 : 1.7; n = p2 ? 18 : 14; for (i = 0; i < n; i++) s.enemyShot(E, b.x, b.y, i / n * 6.283 + b.t * 0.7, p2 ? 165 : 145); }
        if (b.cd2 <= 0) { b.cd2 = p2 ? 2.2 : 2.8; for (i = 0; i < (p2 ? 3 : 2); i++) s.enemyShot(E, b.x + (i - 0.5) * 60, b.y + 30, Math.PI / 2, 110, { homing: 2.4, big: true }); }
        b.cd3 = (b.cd3 || 2) - dt; if (b.cd3 <= 0) { b.cd3 = p2 ? 1.1 : 1.6; for (i = -2; i <= 2; i++) s.enemyShot(E, b.x, b.y + 40, s.aim(b.x, b.y) + i * 0.12, 230); }
        if (p2) { b.laserT -= dt; if (b.laserT <= 0) { b.laserT = hard ? 3 : 3.6; s.lasers.push({ x: sh.x, warn: 0.9, on: 0.6, w: 34 }); s.lasers.push({ x: Math.max(30, Math.min(E.W - 30, sh.x + E.pick([-120, 120]))), warn: 0.9, on: 0.6, w: 34 }); } }
      }
      // 突進中のクラブに当たる
      if (b.dashing && Math.abs(sh.x - b.x) < 50 && Math.abs(sh.y - b.y) < 34) s.hurt(E);
      if (core.hp <= 0) return s.bossDown(E);
    },
    bossDown: function (E) {
      var s = this, b = s.boss, k = E.stage;
      for (var a = 0; a < 6; a++) E.firework(b.x + E.rnd(-90, 90), b.y + E.rnd(-40, 40));
      E.burst(b.x, b.y, '#ffd43b', 100, 540, 6); E.boom(0.45); E.shake(18); E.flash('#fff6c0', 0.6);
      s.bullets = []; s.foes = []; s.lasers = []; E.addScore(1000 * k);
      var fb = 0, r = s.hitHere === 0 ? 3 : s.hitHere === 1 ? 2 : 1;
      if (s.lives < 3) { s.lives++; E.text(E.W / 2, 420, T({ ja: 'ライフ +1', en: 'LIFE +1' }), '#ff8aa0', 26); }
      else { fb = 500 * k; s.shieldKeep = true; E.text(E.W / 2, 420, T({ ja: 'ライフ満タンボーナス！ 次はシールド付き', en: 'FULL LIFE BONUS! Next stage with a shield' }), '#ff8aa0', 20); }
      E.text(E.W / 2, 250, T(BOSSES[b.id].name) + ' ' + T({ ja: '撃破！', en: 'DOWN!' }), '#ffe066', 30);
      s.boss = null;
      return E.stageClear(300 * k + fb, r);
    },
    bomb: function (E) {
      var s = this; s.bombFx = 0.6; E.flash('#fff', 0.6); E.shake(14); E.boom(0.35);
      s.bullets = []; s.lasers = []; s.foes.slice().forEach(function (f) { s.kill(E, f); }); s.foes = [];
      if (s.boss) s.boss.parts.forEach(function (p) { if (!p.locked) s.damagePart(E, p, 12); });
      E.text(E.W / 2, 320, T({ ja: 'ボム！', en: 'BOMB!' }), '#ff8787', 44);
    },
    hurt: function (E) {
      var s = this, sh = s.ship; if (sh.inv > 0) return;
      if (sh.shield) { sh.shield = false; sh.inv = 1; E.ring(sh.x, sh.y, '#4dabf7', 70); E.text(sh.x, sh.y - 50, T({ ja: 'シールドで防いだ！', en: 'Shield saved you!' }), '#a5d8ff', 18); E.sfx(700, 0.2, 'triangle', 0.06, 0.5); return; }
      s.lives--; s.hitHere++; sh.inv = 2; s.power = Math.max(1, s.power - 1); s.bullets = [];
      E.burst(sh.x, sh.y, '#7ef0c6', 40, 400, 5); E.shake(12); E.boom(0.3); E.flash('#ff4d4d', 0.3);
      if (s.lives <= 0) s.startDeath(E);
    },
    /* ---- やられ演出（試作）：一瞬止まる → スローで火花 → 大爆発で機体がバラバラに → ゲームオーバー ---- */
    startDeath: function (E) {
      var s = this, sh = s.ship;
      s.dead = { t: 0, pops: 0, blown: false, debris: [] };
      E.sfx(880, 0.9, 'sawtooth', 0.06, 0.15); E.flash('#fff', 0.25);
    },
    updateDeath: function (dt, E) {
      var s = this, d = s.dead, sh = s.ship, slow = d.t < 0.22 ? 0 : 0.22; d.t += dt;
      // 周りの世界はスローモーション
      s.foes.forEach(function (f) { f.y += f.vy * dt * slow; }); s.bullets.forEach(function (b) { b.x += b.vx * dt * slow; b.y += b.vy * dt * slow; }); s.shots.forEach(function (b) { b.x += b.vx * dt * slow; b.y += b.vy * dt * slow; });
      s.stars.forEach(function (st) { st.y += st.v * dt * slow; if (st.y > E.H) st.y -= E.H - E.HUD_H; });
      if (!d.blown) {
        d.pops -= dt; if (d.t > 0.22 && d.pops <= 0) { d.pops = 0.11; var px = sh.x + E.rnd(-18, 18), py = sh.y + E.rnd(-18, 18); E.burst(px, py, E.pick(['#ffd43b', '#ff922b', '#fff']), 10, 200, 3); E.sfx(E.rnd(120, 260), 0.12, 'square', 0.05, 0.4); E.shake(3); }
        if (d.t > 1.25) { // 大爆発
          d.blown = true; E.boom(0.5); E.shake(18); E.flash('#ffe8cc', 0.5);
          E.ring(sh.x, sh.y, '#fff', 160); E.ring(sh.x, sh.y, '#ff922b', 110); E.burst(sh.x, sh.y, '#ffd43b', 60, 520, 5); E.burst(sh.x, sh.y, '#7ef0c6', 30, 380, 4);
          for (var i = 0; i < 9; i++) { var a = i / 9 * 6.283 + E.rnd(-0.3, 0.3), v = E.rnd(160, 330); d.debris.push({ x: sh.x, y: sh.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, r: E.rnd(0, 6), vr: E.rnd(-10, 10), s: E.rnd(5, 10), c: i % 3 ? '#7ef0c6' : WEAPONS[s.weapon].col }); }
          s.bullets.forEach(function (b) { E.burst(b.x, b.y, '#ffa8a8', 3, 80, 2); }); s.bullets = []; s.lasers = [];
        }
      } else {
        d.debris.forEach(function (p) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; p.r += p.vr * dt; if (Math.random() < dt * 14) E.parts.push({ x: p.x, y: p.y, vx: 0, vy: -20, life: 0.5, max: 0.5, c: 'rgba(160,160,160,.7)', s: 4, g: 0 }); });
        if (d.t > 2.35 && !d.over) { d.over = true; E.gameOver({ quiet: true }); }
      }
    },
    drawDeath: function (c, E) {
      var s = this, d = s.dead, sh = s.ship;
      if (!d.blown) { // 回りながら点滅する機体
        c.save(); c.translate(sh.x, sh.y); c.rotate(d.t * d.t * 9); c.translate(-sh.x, -sh.y);
        if (Math.sin(d.t * 50) > -0.3) s.drawShip(c, E, sh.x, sh.y);
        c.restore();
        c.fillStyle = 'rgba(255,255,255,' + Math.min(0.7, d.t * 0.5) + ')'; c.beginPath(); c.arc(sh.x, sh.y, 10 + d.t * 14, 0, 6.283); c.fill();
      } else {
        d.debris.forEach(function (p) { c.save(); c.translate(p.x, p.y); c.rotate(p.r); c.fillStyle = p.c; c.beginPath(); c.moveTo(-p.s, p.s * 0.6); c.lineTo(p.s, p.s * 0.8); c.lineTo(0, -p.s); c.closePath(); c.fill(); c.restore(); });
      }
      // 画面のまわりを暗く
      var v = Math.min(0.55, d.t * 0.3), g = c.createRadialGradient(sh.x, sh.y, 60, sh.x, sh.y, 520); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(20,0,10,' + v + ')'); c.fillStyle = g; c.fillRect(0, 0, E.W, E.H);
    },
    hitFoe: function (E, j, dmg, x, y) {
      var s = this, f = s.foes[j]; f.hp -= dmg; f.hit = 1;
      if (f.hp <= 0) { s.foes.splice(j, 1); s.kill(E, f); } else if (x !== undefined) E.burst(x, y, '#fff', 4, 120, 2.5);
    },
    update: function (dt, E) {
      var s = this, sh = s.ship, k = E.stage, i, j, b, f;
      if (s.dead) return s.updateDeath(dt, E);
      if (sh.tx !== undefined) { // 目標へ最大 SHIP_SPEED で近づく（指にぴったりは付いてこない）
        sh.tx = Math.max(20, Math.min(E.W - 20, sh.tx)); sh.ty = Math.max(E.HUD_H + 160, Math.min(E.H - 60, sh.ty));
        var mdx = sh.tx - sh.x, mdy = sh.ty - sh.y, md = Math.hypot(mdx, mdy), mv = SHIP_SPEED * dt;
        if (md <= mv) { sh.x = sh.tx; sh.y = sh.ty; } else { sh.x += mdx / md * mv; sh.y += mdy / md * mv; }
        sh.tilt = Math.max(-1, Math.min(1, mdx / 40));
      }
      if (E.keys.ArrowLeft || E.keys.ArrowRight || E.keys.ArrowUp || E.keys.ArrowDown) sh.tx = undefined;
      if (E.keys.ArrowLeft) sh.x -= 380 * dt; if (E.keys.ArrowRight) sh.x += 380 * dt; if (E.keys.ArrowUp) sh.y -= 380 * dt; if (E.keys.ArrowDown) sh.y += 380 * dt;
      sh.x = Math.max(20, Math.min(E.W - 20, sh.x)); sh.y = Math.max(E.HUD_H + 160, Math.min(E.H - 60, sh.y));
      if (sh.inv > 0) sh.inv -= dt; if (s.bombFx > 0) s.bombFx -= dt;
      s.stars.forEach(function (st) { st.y += st.v * dt; if (st.y > E.H) st.y -= E.H - E.HUD_H; });
      // 武器
      if (s.weapon === 'laser') {
        var bw = 8 + s.power * 6, dps = 6 + s.power * 4, top = E.HUD_H;
        s.beam = { x: sh.x, w: bw };
        for (j = s.foes.length - 1; j >= 0; j--) { f = s.foes[j]; if (f.y < sh.y && Math.abs(f.x - sh.x) < f.r + bw / 2) { if (Math.random() < 0.3) E.burst(f.x, f.y + f.r, '#c5f6fa', 2, 120, 2.5); s.hitFoe(E, j, dps * dt); } }
        if (s.boss) s.boss.parts.forEach(function (p) { var q = s.partPos(p); if (p.hp > 0 && q.y < sh.y && Math.abs(q.x - sh.x) < p.w / 2 + bw / 2) { s.damagePart(E, p, dps * dt); if (Math.random() < 0.3) E.burst(sh.x, q.y + p.h / 2, '#c5f6fa', 2, 140, 2.5); } });
        s.laserSnd = (s.laserSnd || 0) - dt; if (s.laserSnd <= 0) { s.laserSnd = 0.12; E.sfx(1600 + Math.random() * 200, 0.08, 'sawtooth', 0.012); }
      } else { s.beam = null; s.fireT -= dt; if (s.fireT <= 0) s.fire(E); }
      if (!s.boss) { s.spawnT -= dt; if (s.spawnT <= 0) { s.spawn(E); s.spawnT = Math.max(0.55, 1.5 - k * 0.08) * E.rnd(0.8, 1.2); } }
      // 自分の弾
      for (i = s.shots.length - 1; i >= 0; i--) {
        b = s.shots[i]; var gone = false;
        if (b.kind === 'h') { b.life -= dt; var tg = s.nearestTarget(b.x, b.y); var sp = Math.hypot(b.vx, b.vy); if (tg) { var want = Math.atan2(tg.y - b.y, tg.x - b.x), cur = Math.atan2(b.vy, b.vx), d = Math.atan2(Math.sin(want - cur), Math.cos(want - cur)); cur += Math.max(-5 * dt, Math.min(5 * dt, d)); sp = Math.min(560, sp + 700 * dt); b.vx = Math.cos(cur) * sp; b.vy = Math.sin(cur) * sp; } if (Math.random() < 0.5) E.parts.push({ x: b.x, y: b.y, vx: 0, vy: 0, life: 0.25, max: 0.25, c: '#f783ac', s: 3, g: 0 }); if (b.life <= 0) gone = true; }
        if (b.kind === 's') { b.life -= dt; if (b.life <= 0) gone = true; }
        b.x += b.vx * dt; b.y += b.vy * dt;
        for (j = s.foes.length - 1; j >= 0 && !gone; j--) { f = s.foes[j]; if (Math.abs(b.x - f.x) < f.r && Math.abs(b.y - f.y) < f.r) { gone = true; s.hitFoe(E, j, b.dmg, b.x, b.y); } }
        if (!gone && s.boss) { var p = s.bossPartAt(b.x, b.y); if (p) { gone = true; s.damagePart(E, p, b.dmg); E.burst(b.x, b.y, p.locked ? '#888' : '#ffd43b', 4, 160, 2.5); } }
        if (gone || b.y < E.HUD_H - 20 || b.y > E.H + 20 || b.x < -20 || b.x > E.W + 20) s.shots.splice(i, 1);
      }
      if (E.state !== 'play') return;
      // 敵
      for (i = s.foes.length - 1; i >= 0; i--) {
        f = s.foes[i]; f.t += dt; if (f.hit > 0) f.hit -= dt * 6;
        f.y += f.vy * dt;
        if (f.kind === 'wave') f.x += Math.cos(f.t * 3 + f.ph) * 120 * dt;
        if (f.kind === 'zig') f.x += (Math.sin(f.t * 2.2 + f.ph) > 0 ? 1 : -1) * 150 * dt;
        if (f.kind === 'gunner' && f.y > E.HUD_H + 60 && f.y < 420) { f.vy = 30; f.cd -= dt; if (f.cd <= 0) { f.cd = Math.max(0.8, 1.8 - k * 0.08); s.enemyShot(E, f.x, f.y + 12, s.aim(f.x, f.y), 200 + k * 8); } }
        if (f.kind === 'tank' && k >= 7) { f.cd -= dt; if (f.cd <= 0) { f.cd = 1.6; for (var a = 0; a < 3; a++) s.enemyShot(E, f.x, f.y + 20, Math.PI / 2 + (a - 1) * 0.35, 180); } }
        f.x = Math.max(20, Math.min(E.W - 20, f.x));
        if (Math.abs(f.x - sh.x) < f.r + 10 && Math.abs(f.y - sh.y) < f.r + 12) { s.foes.splice(i, 1); s.kill(E, f); s.hurt(E); if (E.state !== 'play') return; continue; }
        if (f.y > E.H + 40) s.foes.splice(i, 1);
      }
      if (s.boss) { s.updateBoss(dt, E); if (E.state !== 'play') return; }
      // 予告つきレーザー
      for (i = s.lasers.length - 1; i >= 0; i--) {
        var L = s.lasers[i];
        if (L.warn > 0) { L.warn -= dt; if (L.warn <= 0) { E.sfx(200, 0.5, 'sawtooth', 0.05, 0.5); E.shake(5); } }
        else { L.on -= dt; if (Math.abs(sh.x - L.x) < L.w / 2 + 6) { s.hurt(E); if (E.state !== 'play') return; } if (L.on <= 0) s.lasers.splice(i, 1); }
      }
      // 敵の弾
      for (i = s.bullets.length - 1; i >= 0; i--) {
        b = s.bullets[i];
        if (b.homing > 0) { b.homing -= dt; var an = Math.atan2(sh.y - b.y, sh.x - b.x), cu = Math.atan2(b.vy, b.vx), dd = Math.atan2(Math.sin(an - cu), Math.cos(an - cu)); cu += Math.max(-1.6 * dt, Math.min(1.6 * dt, dd)); b.vx = Math.cos(cu) * 120; b.vy = Math.sin(cu) * 120; }
        b.x += b.vx * dt; b.y += b.vy * dt;
        var hr = b.big ? 12 : 8;
        if (Math.abs(b.x - sh.x) < hr && Math.abs(b.y - sh.y) < hr + 2) { s.bullets.splice(i, 1); s.hurt(E); if (E.state !== 'play') return; i = Math.min(i, s.bullets.length); continue; }
        if (b.y > E.H + 10 || b.y < E.HUD_H - 10 || b.x < -10 || b.x > E.W + 10) s.bullets.splice(i, 1);
      }
      // アイテム
      for (i = s.items.length - 1; i >= 0; i--) {
        var it = s.items[i]; it.y += 110 * dt;
        if (Math.abs(it.x - sh.x) < 30 && Math.abs(it.y - sh.y) < 30) {
          s.items.splice(i, 1); E.sfx(880, 0.2, 'triangle', 0.07, 2); E.ring(it.x, it.y, ITEM_COL[it.type] || '#ffe066', 60);
          if (it.type === 'power') { if (s.power < 3) { s.power++; E.text(sh.x, sh.y - 50, T({ ja: 'パワーアップ！', en: 'POWER UP!' }), '#ff922b', 22); } else { E.addScore(300); E.text(sh.x, sh.y - 50, '+300', '#ffe066', 20); } }
          else if (WEAPONS[it.type]) { s.weapon = it.type; s.shots = []; E.text(sh.x, sh.y - 50, T(WEAPONS[it.type]) + '!', WEAPONS[it.type].col, 24); E.flash(WEAPONS[it.type].col, 0.15); }
          else if (it.type === 'shield') { sh.shield = true; E.text(sh.x, sh.y - 50, T({ ja: 'シールド！', en: 'SHIELD!' }), '#a5d8ff', 22); }
          else if (it.type === 'bomb') s.bomb(E);
        } else if (it.y > E.H + 20) s.items.splice(i, 1);
      }
    },
    foeCol: function (f) { return { dart: '#ff6b9e', wave: '#b197fc', gunner: '#ff922b', zig: '#38d9a9', tank: '#868e96' }[f.kind]; },
    drawItem: function (c, type, x, y, r) {
      var col = ITEM_COL[type] || '#ffe066'; c.save(); c.translate(x, y);
      c.shadowColor = col; c.shadowBlur = 14; c.fillStyle = col; c.beginPath(); c.arc(0, 0, r, 0, 6.283); c.fill(); c.shadowBlur = 0;
      c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke();
      c.fillStyle = '#fff'; c.font = '900 ' + Math.round(r * 1.1) + 'px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      var L = { power: 'P', spread: 'S', laser: 'L', homing: 'H', vulcan: 'V' }[type];
      if (L) c.fillText(L, 0, 1);
      else if (type === 'shield') { c.beginPath(); c.moveTo(0, -r * 0.6); c.lineTo(r * 0.5, -r * 0.35); c.lineTo(r * 0.4, r * 0.25); c.lineTo(0, r * 0.6); c.lineTo(-r * 0.4, r * 0.25); c.lineTo(-r * 0.5, -r * 0.35); c.closePath(); c.fill(); }
      else { c.beginPath(); c.arc(0, r * 0.1, r * 0.45, 0, 6.283); c.fill(); c.fillRect(-r * 0.1, -r * 0.65, r * 0.2, r * 0.3); }
      c.restore();
    },
    drawShip: function (c, E, x, y) {
      c.save(); c.translate(x, y);
      c.fillStyle = 'rgba(255,170,60,' + (0.6 + 0.4 * Math.random()) + ')'; c.beginPath(); c.moveTo(-6, 16); c.lineTo(0, 30 + Math.random() * 8); c.lineTo(6, 16); c.fill();
      c.fillStyle = '#7ef0c6'; c.beginPath(); c.moveTo(0, -22); c.lineTo(16, 16); c.lineTo(0, 9); c.lineTo(-16, 16); c.closePath(); c.fill();
      c.fillStyle = WEAPONS[this.weapon].col; c.fillRect(-15, 8, 5, 6); c.fillRect(10, 8, 5, 6);
      c.fillStyle = '#e6fff6'; c.beginPath(); c.ellipse(0, -2, 4, 8, 0, 0, 6.283); c.fill();
      c.restore();
    },
    drawFoe: function (c, E, f) {
      var col = f.hit > 0 ? '#fff' : this.foeCol(f); c.save(); c.translate(f.x, f.y); c.fillStyle = col; c.shadowColor = this.foeCol(f); c.shadowBlur = 10; c.beginPath();
      if (f.kind === 'dart') { c.moveTo(0, 16); c.lineTo(13, -12); c.lineTo(0, -5); c.lineTo(-13, -12); c.closePath(); c.fill(); }
      else if (f.kind === 'wave') { c.arc(0, 0, 15, 0, 6.283); c.fill(); c.shadowBlur = 0; c.fillStyle = '#2b1d4a'; c.beginPath(); c.arc(0, 2, 6, 0, 6.283); c.fill(); }
      else if (f.kind === 'gunner') { c.rect(-16, -10, 32, 20); c.fill(); c.shadowBlur = 0; c.fillStyle = '#2b1d4a'; c.fillRect(-3, 4, 6, 12); }
      else if (f.kind === 'zig') { c.moveTo(0, -16); c.lineTo(16, 0); c.lineTo(0, 16); c.lineTo(-16, 0); c.closePath(); c.fill(); }
      else { c.rect(-22, -20, 44, 40); c.fill(); c.shadowBlur = 0; c.strokeStyle = '#fff'; c.lineWidth = 2; c.strokeRect(-15, -13, 30, 26); }
      c.restore();
    },
    // ボスの絵（5体それぞれ）
    drawBoss: function (c, E) {
      var s = this, b = s.boss, core = b.parts[0], fl = function (p, col) { return p.hit > 0 ? '#fff' : col; };
      c.save(); c.translate(b.x, b.y);
      if (b.dashing === 1 && b.warn > 0) { c.globalAlpha = 0.25 + 0.25 * Math.sin(E.t * 30); c.fillStyle = '#ff4d4d'; c.fillRect(-50, 0, 100, 520 - b.y); c.globalAlpha = 1; }
      if (b.id === 0) {
        c.shadowColor = '#74c0fc'; c.shadowBlur = 18; c.fillStyle = fl(core, '#4dabf7'); c.beginPath(); c.ellipse(0, 6, 40, 14, 0, 0, 6.283); c.fill();
        c.fillStyle = fl(core, '#a5d8ff'); c.beginPath(); c.ellipse(0, -4, 20, 16, 0, Math.PI, 0); c.fill(); c.shadowBlur = 0;
        for (var i = -1; i <= 1; i++) { c.fillStyle = Math.sin(E.t * 8 + i) > 0 ? '#ffe066' : '#ff8787'; c.beginPath(); c.arc(i * 22, 8, 4, 0, 6.283); c.fill(); }
      } else if (b.id === 1) {
        c.shadowColor = '#ff6b6b'; c.shadowBlur = 16; c.fillStyle = fl(core, '#e8590c'); c.beginPath(); c.ellipse(0, 0, 44, 28, 0, 0, 6.283); c.fill(); c.shadowBlur = 0;
        c.fillStyle = '#fff'; c.beginPath(); c.arc(-14, -20, 7, 0, 6.283); c.arc(14, -20, 7, 0, 6.283); c.fill(); c.fillStyle = '#111'; c.beginPath(); c.arc(-14, -18, 3, 0, 6.283); c.arc(14, -18, 3, 0, 6.283); c.fill();
        c.strokeStyle = '#c2410c'; c.lineWidth = 5; for (i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-30, 10 + i * 6); c.lineTo(-48, 24 + i * 6); c.moveTo(30, 10 + i * 6); c.lineTo(48, 24 + i * 6); c.stroke(); }
        b.parts.forEach(function (p) { if (!p.claw || p.hp <= 0) return; c.save(); c.translate(p.dx, p.dy); c.fillStyle = fl(p, '#ff922b'); c.beginPath(); c.arc(0, 0, 18, 0.4 * p.claw, Math.PI * 2 - 0.4 * p.claw + (p.claw < 0 ? 0 : 0)); c.lineTo(0, 0); c.fill(); c.fillStyle = '#ffd8a8'; c.fillRect(-4, 10, 8, 10); c.restore(); });
      } else if (b.id === 2) {
        c.save(); c.rotate(b.t); c.strokeStyle = 'rgba(177,151,252,.5)'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 86, 0, 6.283); c.stroke(); c.restore();
        var shielded = b.parts.some(function (o) { return o.orb !== undefined && o.hp > 0; });
        if (shielded) { c.strokeStyle = 'rgba(208,191,255,' + (0.4 + 0.3 * Math.sin(E.t * 6)) + ')'; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, 40, 0, 6.283); c.stroke(); }
        c.save(); c.rotate(-b.t * 2); c.shadowColor = '#9775fa'; c.shadowBlur = 20; c.fillStyle = fl(core, '#7048e8'); c.beginPath();
        for (i = 0; i < 12; i++) { var rr = i % 2 ? 18 : 32, an = i / 12 * 6.283; c.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); } c.closePath(); c.fill(); c.restore();
        c.fillStyle = '#f3f0ff'; c.beginPath(); c.arc(0, 0, 9, 0, 6.283); c.fill();
        b.parts.forEach(function (p) { if (p.orb === undefined || p.hp <= 0) return; c.fillStyle = fl(p, '#da77f2'); c.shadowColor = '#da77f2'; c.shadowBlur = 12; c.beginPath(); c.arc(p.dx, p.dy, 16, 0, 6.283); c.fill(); c.shadowBlur = 0; c.fillStyle = '#fff'; c.beginPath(); c.arc(p.dx, p.dy, 5, 0, 6.283); c.fill(); });
      } else if (b.id === 3) {
        c.shadowColor = '#69db7c'; c.shadowBlur = 12; c.fillStyle = '#495057'; c.beginPath(); c.moveTo(-180, -10); c.lineTo(-150, -34); c.lineTo(150, -34); c.lineTo(180, -10); c.lineTo(160, 30); c.lineTo(-160, 30); c.closePath(); c.fill(); c.shadowBlur = 0;
        c.fillStyle = '#343a40'; c.fillRect(-150, -6, 300, 8); for (i = 0; i < 8; i++) { c.fillStyle = Math.sin(E.t * 3 + i) > 0.3 ? '#ffe066' : '#868e96'; c.fillRect(-140 + i * 38, -26, 10, 6); }
        c.fillStyle = core.locked ? '#868e96' : fl(core, '#ff4d6d'); c.beginPath(); c.arc(core.dx, core.dy, 22, 0, 6.283); c.fill();
        if (core.locked) { c.strokeStyle = '#adb5bd'; c.lineWidth = 4; c.beginPath(); c.moveTo(-18, -6); c.lineTo(18, -6); c.moveTo(-18, 4); c.lineTo(18, 4); c.stroke(); }
        else { c.fillStyle = '#fff'; c.beginPath(); c.arc(0, -6, 8 + Math.sin(E.t * 10) * 2, 0, 6.283); c.fill(); }
        b.parts.forEach(function (p) { if (!p.turret || p.hp <= 0) return; c.fillStyle = fl(p, '#51cf66'); c.fillRect(p.dx - 16, p.dy - 14, 32, 26); c.fillStyle = '#2b8a3e'; c.fillRect(p.dx - 4, p.dy + 8, 8, 14); });
      } else {
        var p2 = b.phase === 2, R = p2 ? 52 : 46;
        c.save(); c.rotate(b.t * (p2 ? 1.6 : 0.8)); c.fillStyle = p2 ? '#9c36b5' : '#5f3dc4';
        for (i = 0; i < 8; i++) { c.save(); c.rotate(i / 8 * 6.283); c.beginPath(); c.moveTo(R - 6, -10); c.lineTo(R + 26, 0); c.lineTo(R - 6, 10); c.closePath(); c.fill(); c.restore(); }
        c.restore();
        var g = c.createRadialGradient(0, 0, 6, 0, 0, R); g.addColorStop(0, core.hit > 0 ? '#fff' : (p2 ? '#ff8787' : '#e5dbff')); g.addColorStop(0.5, p2 ? '#c2255c' : '#7048e8'); g.addColorStop(1, '#1a0b3a');
        c.shadowColor = p2 ? '#ff4d6d' : '#b197fc'; c.shadowBlur = 30; c.fillStyle = g; c.beginPath(); c.arc(0, 0, R, 0, 6.283); c.fill(); c.shadowBlur = 0;
        c.fillStyle = '#fff'; c.beginPath(); c.ellipse(0, 0, 14, 6 + Math.abs(Math.sin(E.t * 2)) * 6, 0, 0, 6.283); c.fill(); c.fillStyle = p2 ? '#c92a2a' : '#5f3dc4'; c.beginPath(); c.arc(0, 0, 5, 0, 6.283); c.fill();
      }
      c.restore();
      // ボスの体力バー
      var r = s.bossRatio(); c.fillStyle = 'rgba(255,255,255,.2)'; c.fillRect(40, E.HUD_H + 10, E.W - 80, 8); c.fillStyle = '#ff6b6b'; c.fillRect(40, E.HUD_H + 10, (E.W - 80) * r, 8);
    },
    draw: function (c, E) {
      var s = this, k = E.stage || 1;
      var g = c.createLinearGradient(0, 0, 0, E.H); g.addColorStop(0, '#05010f'); g.addColorStop(1, E.hsl(230 + k * 12, 60, 16)); c.fillStyle = g; c.fillRect(-20, -20, E.W + 40, E.H + 40);
      if (!s.ship) return;
      c.fillStyle = '#fff'; s.stars.forEach(function (st, i) { c.globalAlpha = 0.25 + (i % 3) * 0.2; c.fillRect(st.x, st.y, 2, i % 3 === 2 ? 4 : 2); }); c.globalAlpha = 1;
      // 予告レーザー
      s.lasers.forEach(function (L) {
        if (L.warn > 0) { c.fillStyle = 'rgba(255,77,77,' + (0.15 + 0.15 * Math.sin(E.t * 30)) + ')'; c.fillRect(L.x - L.w / 2, E.HUD_H, L.w, E.H); c.strokeStyle = 'rgba(255,120,120,.8)'; c.setLineDash([8, 8]); c.lineWidth = 2; c.beginPath(); c.moveTo(L.x, E.HUD_H); c.lineTo(L.x, E.H); c.stroke(); c.setLineDash([]); }
        else { c.fillStyle = 'rgba(255,90,120,.85)'; c.fillRect(L.x - L.w / 2, E.HUD_H, L.w, E.H); c.fillStyle = '#fff'; c.fillRect(L.x - L.w / 6, E.HUD_H, L.w / 3, E.H); }
      });
      s.items.forEach(function (it) { s.drawItem(c, it.type, it.x, it.y, 13); });
      s.foes.forEach(function (f) { s.drawFoe(c, E, f); });
      if (s.boss) s.drawBoss(c, E);
      s.shots.forEach(function (b) {
        if (b.kind === 'h') { c.fillStyle = '#f783ac'; c.save(); c.translate(b.x, b.y); c.rotate(Math.atan2(b.vy, b.vx)); c.fillRect(-7, -3, 14, 6); c.fillStyle = '#fff'; c.fillRect(3, -2, 4, 4); c.restore(); }
        else if (b.kind === 's') { c.fillStyle = '#ffa94d'; c.beginPath(); c.arc(b.x, b.y, 4, 0, 6.283); c.fill(); }
        else { c.fillStyle = '#ffe066'; c.fillRect(b.x - 2, b.y - 9, 4, 14); }
      });
      if (s.beam && E.state === 'play') {
        var bm = s.beam, sh0 = s.ship; c.save(); c.globalCompositeOperation = 'lighter';
        c.fillStyle = 'rgba(59,201,219,.45)'; c.fillRect(bm.x - bm.w / 2 - 3, E.HUD_H, bm.w + 6, sh0.y - 20 - E.HUD_H);
        c.fillStyle = 'rgba(220,250,255,.9)'; c.fillRect(bm.x - bm.w / 4, E.HUD_H, bm.w / 2, sh0.y - 20 - E.HUD_H); c.restore();
      }
      s.bullets.forEach(function (b) { var r = b.big ? 10 : 6; c.fillStyle = b.big ? '#b197fc' : '#ff6b6b'; c.beginPath(); c.arc(b.x, b.y, r, 0, 6.283); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(b.x, b.y, r * 0.4, 0, 6.283); c.fill(); });
      var sh = s.ship;
      if (s.dead) s.drawDeath(c, E);
      else if (!(sh.inv > 0 && Math.sin(E.t * 40) > 0) || E.state !== 'play') s.drawShip(c, E, sh.x, sh.y);
      if (sh.shield) { c.strokeStyle = 'rgba(165,216,255,' + (0.6 + 0.3 * Math.sin(E.t * 6)) + ')'; c.lineWidth = 3; c.beginPath(); c.arc(sh.x, sh.y, 30, 0, 6.283); c.stroke(); }
      if (s.bombFx > 0) { c.fillStyle = 'rgba(255,255,255,' + s.bombFx * 0.5 + ')'; c.beginPath(); c.arc(sh.x, sh.y, (0.6 - s.bombFx) * 1400, 0, 6.283); c.fill(); }
      if (E.state === 'play') {
        var wp = WEAPONS[s.weapon];
        E.outlined(c, T(wp) + ' Lv' + s.power, 14, E.HUD_H + (s.boss ? 32 : 22), 14, wp.col, 'left');
        if (s.killed === 0 && !s.boss) E.outlined(c, T({ ja: 'どこでも指を置いて動かそう', en: 'Touch anywhere and slide' }), E.W / 2, E.H - 70, 16, 'rgba(255,255,255,.8)');
      }
    }
  });
})();
