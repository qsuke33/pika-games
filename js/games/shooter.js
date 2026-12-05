/* スターブラスター：指で機体を動かして（指を置いた場所から動かした分だけ動くので、指で機体が隠れない）、
   自動で撃つ弾で敵を倒す。決まった数を倒すとボスが登場、ボスを倒すとステージクリア。全10ステージ。
   アイテム：P（弾が増える・最大3段階）、シールド（1回だけ守る）、ボム（画面の敵と弾を一掃） */
(function () {
  var T = function (o) { return E.T(o); };
  var SHIP_Y = 540;
  var ITEM_COL = { power: '#ff922b', shield: '#4dabf7', bomb: '#fa5252' };
  E.run({
    id: 'shooter', emoji: '🚀', STAGES: 10,
    name: { ja: 'スターブラスター', en: 'Star Blaster' },
    howto: { ja: '画面のどこかに指を置いて動かすと、機体が同じだけ動きます（指で機体が隠れません）。弾は自動で発射！<br>決まった数の敵を倒すとボスが登場。ボスを倒せばステージクリア。<br>P で弾が増え、シールドで1回守られ、ボムで画面の敵が一掃。全10ステージ！', en: 'Put a finger anywhere and slide — the ship moves by the same amount, so your finger never hides it. It fires automatically!<br>Defeat enough enemies and the boss appears. Beat the boss to clear the stage.<br>P adds shots, Shield blocks one hit, Bomb wipes the screen. 10 stages in all!' },
    tapStart: true,
    newItems: function (E) {
      var self = this, out = [], k = E.stage;
      if (k === 1) out.push({ text: T({ ja: 'P：弾が増える（最大3段階）', en: 'P: more shots (up to 3 levels)' }), icon: function (c, x, y) { self.drawItem(c, 'power', x, y, 11); } });
      if (k === 2) out.push({ text: T({ ja: '敵が弾を撃ってくる！', en: 'Enemies shoot back!' }), icon: function (c, x, y) { c.fillStyle = '#ff6b6b'; c.beginPath(); c.arc(x, y, 6, 0, 6.283); c.fill(); } });
      if (k === 3) out.push({ text: T({ ja: 'シールド：1回だけ守ってくれる', en: 'Shield: blocks one hit' }), icon: function (c, x, y) { self.drawItem(c, 'shield', x, y, 11); } });
      if (k === 4) out.push({ text: T({ ja: 'ボム：画面の敵と弾をまとめて一掃', en: 'Bomb: clears enemies and bullets' }), icon: function (c, x, y) { self.drawItem(c, 'bomb', x, y, 11); } });
      if (k === 6) out.push({ text: T({ ja: 'かたい敵：何発も当てて倒す', en: 'Tough enemies: take several hits' }), icon: function (c, x, y) { c.fillStyle = '#868e96'; c.fillRect(x - 9, y - 9, 18, 18); c.strokeStyle = '#fff'; c.lineWidth = 2; c.strokeRect(x - 6, y - 6, 12, 12); } });
      return out;
    },
    init: function (E) { this.lives = 3; this.power = 1; },
    setupStage: function (E) {
      var k = E.stage, s = this;
      s.ship = { x: E.W / 2, y: SHIP_Y, inv: 1, shield: s.shieldKeep || false }; s.shieldKeep = false;
      s.shots = []; s.foes = []; s.bullets = []; s.items = []; s.stars = [];
      for (var i = 0; i < 50; i++) s.stars.push({ x: Math.random() * E.W, y: Math.random() * E.H, v: 40 + (i % 3) * 50 });
      s.goal = 12 + k * 3; s.killed = 0; s.boss = null; s.bossDown = 0; s.fireT = 0; s.spawnT = 0.8; s.hitHere = 0; s.bombFx = 0;
    },
    goalText: function (E) { return T({ ja: '敵を' + this.goal + '機倒して、ボスをやっつけよう！', en: 'Down ' + this.goal + ' enemies, then beat the boss!' }); },
    progress: function (E) {
      var s = this;
      if (s.boss) return { v: 0.8 + 0.2 * (1 - s.boss.hp / s.boss.max), text: T({ ja: 'ボス 残り' + Math.ceil(s.boss.hp / s.boss.max * 100) + '%', en: 'BOSS ' + Math.ceil(s.boss.hp / s.boss.max * 100) + '%' }) };
      var left = Math.max(0, s.goal - s.killed); return { v: 0.8 * s.killed / s.goal, text: T({ ja: 'ボスまで あと' + left + '機', en: left + ' to the boss' }) };
    },
    hudRight: function (c, E, x, y) { E.drawHearts(c, x, y, this.lives, 3); },
    // 操作：指を置いた場所からの移動量で動かす。マウスはカーソルに追従
    onDown: function (x, y) { this.drag = { x: x, y: y, sx: this.ship ? this.ship.x : 0, sy: this.ship ? this.ship.y : 0 }; },
    onMove: function (x, y, E, hover) {
      var s = this; if (!s.ship || E.state !== 'play') return;
      if (hover) { s.ship.x = x; s.ship.y = Math.max(E.HUD_H + 160, y); return; }
      if (!E.down) return;
      if (!s.drag) s.drag = { x: x, y: y, sx: s.ship.x, sy: s.ship.y };
      s.ship.x = s.drag.sx + (x - s.drag.x) * 1.2; s.ship.y = s.drag.sy + (y - s.drag.y) * 1.2;
    },
    onUp: function () { this.drag = null; },
    spawn: function (E) {
      var k = E.stage, s = this, kinds = ['dart', 'dart', 'wave'];
      if (k >= 2) kinds.push('gunner'); if (k >= 4) kinds.push('zig'); if (k >= 6) kinds.push('tank');
      var kind = E.pick(kinds), n = kind === 'dart' ? E.irnd(2, 3 + Math.floor(k / 3)) : 1, x0 = E.rnd(50, E.W - 50);
      for (var i = 0; i < n; i++) {
        var f = { kind: kind, x: kind === 'dart' ? Math.max(30, Math.min(E.W - 30, x0 + (i - (n - 1) / 2) * 46)) : x0, y: E.HUD_H - 30 - i * (kind === 'dart' ? 0 : 0), t: 0, ph: Math.random() * 6, hit: 0 };
        f.hp = kind === 'tank' ? 6 + Math.floor(k / 2) : kind === 'gunner' ? 2 : 1; f.r = kind === 'tank' ? 22 : 16;
        f.vy = kind === 'dart' ? 170 + k * 8 : kind === 'tank' ? 55 : 90 + k * 5; f.cd = E.rnd(0.6, 1.6);
        s.foes.push(f);
      }
    },
    fire: function (E) {
      var s = this, x = s.ship.x, y = s.ship.y - 22, angs = s.power === 1 ? [0] : s.power === 2 ? [-0.12, 0.12] : [-0.22, 0, 0.22];
      angs.forEach(function (a) { s.shots.push({ x: x + a * 40, y: y, vx: Math.sin(a) * 760, vy: -Math.cos(a) * 760 }); });
      E.sfx(1200, 0.04, 'square', 0.02, 0.6);
    },
    enemyShot: function (E, x, y, ang, sp) { this.bullets.push({ x: x, y: y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp }); },
    kill: function (E, f) {
      var s = this, pts = f.kind === 'tank' ? 150 : f.kind === 'gunner' ? 60 : 30;
      E.burst(f.x, f.y, s.foeCol(f), 26, 340, 4.5); E.ring(f.x, f.y, '#fff', 50); E.pop(Math.min(20, s.killed % 20)); E.shake(f.kind === 'tank' ? 8 : 3);
      E.addScore(pts); E.text(f.x, f.y - 20, '+' + pts, '#ffe066', 16);
      if (!s.boss) s.killed++;
      var k = E.stage, drop = f.kind === 'tank' ? 0.6 : 0.09;
      if (Math.random() < drop) { var kinds = ['power', 'power']; if (k >= 3) kinds.push('shield'); if (k >= 4) kinds.push('bomb'); s.items.push({ type: E.pick(kinds), x: f.x, y: f.y }); }
      if (!s.boss && s.killed >= s.goal) s.startBoss(E);
    },
    startBoss: function (E) {
      var k = E.stage; this.boss = { x: E.W / 2, y: -80, ty: E.HUD_H + 110, hp: 45 + k * 22, max: 45 + k * 22, t: 0, cd: 1.2, hit: 0, ph: 0 };
      E.text(E.W / 2, 320, 'WARNING!! BOSS', '#ff6b6b', 38); E.flash('#ff4d4d', 0.25); E.shake(8); E.sfx(140, 0.6, 'sawtooth', 0.06, 0.5); E.sfx(140, 0.6, 'sawtooth', 0.06, 0.5, 0.7);
    },
    bomb: function (E) {
      var s = this; s.bombFx = 0.6; E.flash('#fff', 0.6); E.shake(14); E.boom(0.35);
      s.bullets = []; s.foes.slice().forEach(function (f) { s.kill(E, f); }); s.foes = [];
      if (s.boss) { s.boss.hp -= 12; s.boss.hit = 1; }
      E.text(E.W / 2, 320, T({ ja: 'ボム！', en: 'BOMB!' }), '#ff8787', 44);
    },
    hurt: function (E) {
      var s = this, sh = s.ship; if (sh.inv > 0) return;
      if (sh.shield) { sh.shield = false; sh.inv = 1; E.ring(sh.x, sh.y, '#4dabf7', 70); E.text(sh.x, sh.y - 50, T({ ja: 'シールドで防いだ！', en: 'Shield saved you!' }), '#a5d8ff', 18); E.sfx(700, 0.2, 'triangle', 0.06, 0.5); return; }
      s.lives--; s.hitHere++; sh.inv = 2; s.power = Math.max(1, s.power - 1); s.bullets = [];
      E.burst(sh.x, sh.y, '#7ef0c6', 40, 400, 5); E.shake(12); E.boom(0.3); E.flash('#ff4d4d', 0.3);
      if (s.lives <= 0) E.gameOver();
    },
    update: function (dt, E) {
      var s = this, sh = s.ship, k = E.stage, i, j;
      if (E.keys.ArrowLeft) sh.x -= 380 * dt; if (E.keys.ArrowRight) sh.x += 380 * dt; if (E.keys.ArrowUp) sh.y -= 380 * dt; if (E.keys.ArrowDown) sh.y += 380 * dt;
      sh.x = Math.max(20, Math.min(E.W - 20, sh.x)); sh.y = Math.max(E.HUD_H + 160, Math.min(E.H - 60, sh.y));
      if (sh.inv > 0) sh.inv -= dt; if (s.bombFx > 0) s.bombFx -= dt;
      s.stars.forEach(function (st) { st.y += st.v * dt; if (st.y > E.H) st.y -= E.H - E.HUD_H; });
      s.fireT -= dt; if (s.fireT <= 0) { s.fireT = 0.13; s.fire(E); }
      if (!s.boss) { s.spawnT -= dt; if (s.spawnT <= 0) { s.spawn(E); s.spawnT = Math.max(0.55, 1.5 - k * 0.08) * E.rnd(0.8, 1.2); } }
      // 自分の弾
      for (i = s.shots.length - 1; i >= 0; i--) {
        var b = s.shots[i], gone = false; b.x += b.vx * dt; b.y += b.vy * dt;
        for (j = s.foes.length - 1; j >= 0; j--) {
          var f = s.foes[j]; if (Math.abs(b.x - f.x) < f.r && Math.abs(b.y - f.y) < f.r) { f.hp--; f.hit = 1; gone = true; if (f.hp <= 0) { s.foes.splice(j, 1); s.kill(E, f); } else E.burst(b.x, b.y, '#fff', 4, 120, 2.5); break; }
        }
        var bo = s.boss;
        if (!gone && bo && bo.y > E.HUD_H && Math.abs(b.x - bo.x) < 60 && Math.abs(b.y - bo.y) < 36) {
          gone = true; bo.hp--; bo.hit = 1; E.burst(b.x, b.y, '#ffd43b', 4, 160, 2.5); if (bo.hp % 10 === 0) E.sfx(300, 0.05, 'square', 0.04);
        }
        if (gone || b.y < E.HUD_H - 20 || b.x < -20 || b.x > E.W + 20) s.shots.splice(i, 1);
      }
      if (E.state !== 'play') return;
      // 敵
      for (i = s.foes.length - 1; i >= 0; i--) {
        f = s.foes[i]; f.t += dt; if (f.hit > 0) f.hit -= dt * 6;
        f.y += f.vy * dt;
        if (f.kind === 'wave') f.x += Math.cos(f.t * 3 + f.ph) * 120 * dt;
        if (f.kind === 'zig') f.x += (Math.sin(f.t * 2.2 + f.ph) > 0 ? 1 : -1) * 150 * dt;
        if (f.kind === 'gunner' && f.y > E.HUD_H + 60 && f.y < 420) { f.vy = 30; f.cd -= dt; if (f.cd <= 0) { f.cd = Math.max(0.8, 1.8 - k * 0.08); s.enemyShot(E, f.x, f.y + 12, Math.atan2(sh.y - f.y, sh.x - f.x), 200 + k * 8); } }
        if (f.kind === 'tank' && k >= 7) { f.cd -= dt; if (f.cd <= 0) { f.cd = 1.6; for (var a = 0; a < 3; a++) s.enemyShot(E, f.x, f.y + 20, Math.PI / 2 + (a - 1) * 0.35, 180); } }
        f.x = Math.max(20, Math.min(E.W - 20, f.x));
        if (Math.abs(f.x - sh.x) < f.r + 10 && Math.abs(f.y - sh.y) < f.r + 12) { s.foes.splice(i, 1); s.kill(E, f); s.hurt(E); if (E.state !== 'play') return; continue; }
        if (f.y > E.H + 40) s.foes.splice(i, 1);
      }
      // ボス
      bo = s.boss;
      if (bo) {
        bo.t += dt; if (bo.hit > 0) bo.hit -= dt * 6;
        bo.y += (bo.ty - bo.y) * Math.min(1, dt * 1.5); bo.x = E.W / 2 + Math.sin(bo.t * (0.7 + k * 0.05)) * (E.W / 2 - 80);
        bo.cd -= dt;
        if (bo.cd <= 0 && bo.y > E.HUD_H + 40) {
          var rage = bo.hp < bo.max / 2;
          bo.ph++;
          if (bo.ph % 3 === 0) { var n = 8 + Math.floor(k / 2); for (a = 0; a < n; a++) s.enemyShot(E, bo.x, bo.y + 20, a / n * 6.283 + bo.t, 150 + k * 6); }
          else { for (a = -1; a <= 1; a++) s.enemyShot(E, bo.x, bo.y + 30, Math.atan2(sh.y - bo.y, sh.x - bo.x) + a * 0.25, 210 + k * 8); }
          bo.cd = Math.max(0.55, (rage ? 1.0 : 1.4) - k * 0.05);
          E.sfx(260, 0.08, 'sawtooth', 0.03, 0.7);
        }
        if (bo.hp <= 0) {
          for (a = 0; a < 6; a++) E.firework(bo.x + E.rnd(-80, 80), bo.y + E.rnd(-40, 40));
          E.burst(bo.x, bo.y, '#ffd43b', 90, 520, 6); E.boom(0.4); E.shake(16); E.flash('#fff6c0', 0.6);
          s.bullets = []; s.foes = []; E.addScore(1000 * k);
          var fb = 0, r = s.hitHere === 0 ? 3 : s.hitHere === 1 ? 2 : 1;
          if (s.lives < 3) { s.lives++; E.text(E.W / 2, 420, T({ ja: 'ライフ +1', en: 'LIFE +1' }), '#ff8aa0', 26); }
          else { fb = 500 * k; s.shieldKeep = true; E.text(E.W / 2, 420, T({ ja: 'ライフ満タンボーナス！ 次はシールド付き', en: 'FULL LIFE BONUS! Next stage with a shield' }), '#ff8aa0', 20); }
          s.boss = null;
          return E.stageClear(300 * k + fb, r);
        }
      }
      // 敵の弾
      for (i = s.bullets.length - 1; i >= 0; i--) {
        b = s.bullets[i]; b.x += b.vx * dt; b.y += b.vy * dt;
        if (Math.abs(b.x - sh.x) < 8 && Math.abs(b.y - sh.y) < 10) { s.bullets.splice(i, 1); s.hurt(E); if (E.state !== 'play') return; i = Math.min(i, s.bullets.length); continue; }
        if (b.y > E.H + 10 || b.y < E.HUD_H - 10 || b.x < -10 || b.x > E.W + 10) s.bullets.splice(i, 1);
      }
      // アイテム
      for (i = s.items.length - 1; i >= 0; i--) {
        var it = s.items[i]; it.y += 110 * dt;
        if (Math.abs(it.x - sh.x) < 30 && Math.abs(it.y - sh.y) < 30) {
          s.items.splice(i, 1); E.sfx(880, 0.2, 'triangle', 0.07, 2); E.ring(it.x, it.y, ITEM_COL[it.type], 60);
          if (it.type === 'power') { if (s.power < 3) { s.power++; E.text(sh.x, sh.y - 50, T({ ja: 'パワーアップ！', en: 'POWER UP!' }), '#ff922b', 22); } else { E.addScore(300); E.text(sh.x, sh.y - 50, '+300', '#ffe066', 20); } }
          if (it.type === 'shield') { sh.shield = true; E.text(sh.x, sh.y - 50, T({ ja: 'シールド！', en: 'SHIELD!' }), '#a5d8ff', 22); }
          if (it.type === 'bomb') s.bomb(E);
        } else if (it.y > E.H + 20) s.items.splice(i, 1);
      }
    },
    foeCol: function (f) { return { dart: '#ff6b9e', wave: '#b197fc', gunner: '#ff922b', zig: '#38d9a9', tank: '#868e96' }[f.kind]; },
    drawItem: function (c, type, x, y, r) {
      var col = ITEM_COL[type]; c.save(); c.translate(x, y);
      c.shadowColor = col; c.shadowBlur = 14; c.fillStyle = col; c.beginPath(); c.arc(0, 0, r, 0, 6.283); c.fill(); c.shadowBlur = 0;
      c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke();
      c.fillStyle = '#fff'; c.font = '900 ' + Math.round(r * 1.1) + 'px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      if (type === 'power') c.fillText('P', 0, 1);
      else if (type === 'shield') { c.beginPath(); c.moveTo(0, -r * 0.6); c.lineTo(r * 0.5, -r * 0.35); c.lineTo(r * 0.4, r * 0.25); c.lineTo(0, r * 0.6); c.lineTo(-r * 0.4, r * 0.25); c.lineTo(-r * 0.5, -r * 0.35); c.closePath(); c.fill(); }
      else { c.beginPath(); c.arc(0, r * 0.1, r * 0.45, 0, 6.283); c.fill(); c.fillRect(-r * 0.1, -r * 0.65, r * 0.2, r * 0.3); }
      c.restore();
    },
    drawShip: function (c, E, x, y) {
      c.save(); c.translate(x, y);
      c.fillStyle = 'rgba(255,170,60,' + (0.6 + 0.4 * Math.random()) + ')'; c.beginPath(); c.moveTo(-6, 16); c.lineTo(0, 30 + Math.random() * 8); c.lineTo(6, 16); c.fill();
      c.fillStyle = '#7ef0c6'; c.beginPath(); c.moveTo(0, -22); c.lineTo(16, 16); c.lineTo(0, 9); c.lineTo(-16, 16); c.closePath(); c.fill();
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
    draw: function (c, E) {
      var s = this, k = E.stage || 1;
      var g = c.createLinearGradient(0, 0, 0, E.H); g.addColorStop(0, '#05010f'); g.addColorStop(1, E.hsl(230 + k * 12, 60, 16)); c.fillStyle = g; c.fillRect(-20, -20, E.W + 40, E.H + 40);
      if (!s.ship) return;
      c.fillStyle = '#fff'; s.stars.forEach(function (st, i) { c.globalAlpha = 0.25 + (i % 3) * 0.2; c.fillRect(st.x, st.y, 2, i % 3 === 2 ? 4 : 2); }); c.globalAlpha = 1;
      s.items.forEach(function (it) { s.drawItem(c, it.type, it.x, it.y, 13); });
      s.foes.forEach(function (f) { s.drawFoe(c, E, f); });
      var bo = s.boss;
      if (bo) {
        c.save(); c.translate(bo.x, bo.y); c.shadowColor = '#ff4d6d'; c.shadowBlur = 20; c.fillStyle = bo.hit > 0 ? '#fff' : E.hsl((k * 36) % 360, 70, 50);
        c.beginPath(); c.moveTo(-70, -10); c.lineTo(-40, -36); c.lineTo(40, -36); c.lineTo(70, -10); c.lineTo(50, 30); c.lineTo(-50, 30); c.closePath(); c.fill(); c.shadowBlur = 0;
        c.fillStyle = '#ffd43b'; c.beginPath(); c.arc(0, 0, 14 + Math.sin(E.t * 6) * 2, 0, 6.283); c.fill();
        c.fillStyle = '#2b1d4a'; c.fillRect(-46, 22, 12, 16); c.fillRect(34, 22, 12, 16); c.restore();
        c.fillStyle = 'rgba(255,255,255,.2)'; c.fillRect(40, E.HUD_H + 10, E.W - 80, 8); c.fillStyle = '#ff6b6b'; c.fillRect(40, E.HUD_H + 10, (E.W - 80) * Math.max(0, bo.hp) / bo.max, 8);
      }
      c.fillStyle = '#ffe066'; s.shots.forEach(function (b) { c.fillRect(b.x - 2, b.y - 9, 4, 14); });
      s.bullets.forEach(function (b) { c.fillStyle = '#ff6b6b'; c.beginPath(); c.arc(b.x, b.y, 6, 0, 6.283); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(b.x, b.y, 2.5, 0, 6.283); c.fill(); });
      var sh = s.ship;
      if (!(sh.inv > 0 && Math.sin(E.t * 40) > 0) || E.state !== 'play') s.drawShip(c, E, sh.x, sh.y);
      if (sh.shield) { c.strokeStyle = 'rgba(165,216,255,' + (0.6 + 0.3 * Math.sin(E.t * 6)) + ')'; c.lineWidth = 3; c.beginPath(); c.arc(sh.x, sh.y, 30, 0, 6.283); c.stroke(); }
      if (s.bombFx > 0) { c.fillStyle = 'rgba(255,255,255,' + s.bombFx * 0.5 + ')'; c.beginPath(); c.arc(sh.x, sh.y, (0.6 - s.bombFx) * 1400, 0, 6.283); c.fill(); }
      if (E.state === 'play') {
        E.outlined(c, 'P' + s.power, 14, E.HUD_H + 22, 15, '#ff922b', 'left');
        if (s.killed === 0 && !s.boss) E.outlined(c, T({ ja: 'どこでも指を置いて動かそう', en: 'Touch anywhere and slide' }), E.W / 2, E.H - 70, 16, 'rgba(255,255,255,.8)');
      }
    }
  });
})();
