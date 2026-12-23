/* 始まり：題名の画面・場面の切りかえ・キー操作・音楽。 */
(function () {
  'use strict';
  var D = window.D, S = K.S, UI = window.UI, NAME = L('もう一階だけ', 'One Floor Deeper');
  D.name0 = NAME; D.mode = 'title';
  var M = {
    run: { bpm: 104, root: 49, bass: [0, null, null, 0, null, null, 3, null, 0, null, null, 0, null, 5, 3, null], arp: [0, null, 7, null, 3, null, 7, null, 10, null, 7, null, 3, null, 7, 12], prog: [0, 0, -4, -2], kick: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0], hat: [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 1] },
    town: { bpm: 84, root: 65, bass: [0, null, null, null, 7, null, null, null, 4, null, null, null, 7, null, null, null], arp: [12, null, 16, null, 19, null, 16, null, 14, null, 16, null, 12, null, 7, null], prog: [0, 5, -3, 7] },
    boss: { bpm: 132, root: 44, bass: [0, null, 0, 0, null, 0, 1, null, 0, null, 0, 0, null, 6, 5, 1], arp: [0, 12, 7, null, 1, 13, 7, null, 0, 12, 6, null, 5, null, 1, null], prog: [0, 0, 1, -2], kick: [1, 0, 0, 1, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 1, 0], hat: [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1] }
  };
  D.music = function (k) { K.music(M[k]); if (k === 'town') K.heat = 0.35; };
  D.toTitle = function () { D.save(); if (D.R) { D.S = D.loadAll(); D.R = null; } D.mode = 'title'; K.clearFx(); UI.clear(); D.calc(); D.music('town'); };
  function enter() { var S0 = D.S; S.up(); if (S0.run) { try { D.resume(); D.say(L('続きから', 'Welcome back'), '#ffe08a'); } catch (e) { S0.run = null; D.R = null; D.mode = 'town'; D.calc(); D.save(); } } else if (!S0.runs) D.dive(); else { D.mode = 'town'; D.music('town'); } K.drop(); }

  /* ---- 題名の画面 ---- */
  var bg = null; function back(w, h) { if (bg && bg.lw === w && bg.lh === h) return bg; return bg = A.layer(w, h, function (c) {
    var cx = w / 2, g = c.createLinearGradient(0, 0, 0, h), i; g.addColorStop(0, '#3a2f4a'); g.addColorStop(0.55, '#2a2136'); g.addColorStop(1, '#120d1a'); c.fillStyle = g; c.fillRect(0, 0, w, h); A.fill(c, 'brick', '#5f5068', 0, 0, w, h * 0.72); g = c.createRadialGradient(cx, h * 0.52, 30, cx, h * 0.52, h * 0.55); g.addColorStop(0, 'rgba(255,190,90,.5)'); g.addColorStop(0.45, 'rgba(80,50,60,.35)'); g.addColorStop(1, 'rgba(14,10,22,.92)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    var top = h * 0.4, n = 9; c.fillStyle = '#120c18'; c.beginPath(); c.moveTo(cx - 92, h * 0.72); c.lineTo(cx - 92, top); c.quadraticCurveTo(cx, top - 104, cx + 92, top); c.lineTo(cx + 92, h * 0.72); c.closePath(); c.fill(); c.save(); c.clip(); g = c.createRadialGradient(cx, h * 0.72, 8, cx, h * 0.7, 190); g.addColorStop(0, 'rgba(255,170,60,.95)'); g.addColorStop(0.5, 'rgba(200,90,30,.4)'); g.addColorStop(1, 'rgba(40,20,30,0)'); c.fillStyle = g; c.fillRect(cx - 100, top - 110, 200, h); c.restore(); c.strokeStyle = '#8d7c90'; c.lineWidth = 13; c.beginPath(); c.moveTo(cx - 95, h * 0.72); c.lineTo(cx - 95, top); c.quadraticCurveTo(cx, top - 108, cx + 95, top); c.lineTo(cx + 95, h * 0.72); c.stroke(); c.strokeStyle = 'rgba(30,20,36,.7)'; c.lineWidth = 2; for (i = 0; i < 6; i++) { c.beginPath(); c.moveTo(cx - 102, top + i * 38); c.lineTo(cx - 88, top + i * 38); c.moveTo(cx + 88, top + i * 38); c.lineTo(cx + 102, top + i * 38); c.stroke(); }
    for (i = 0; i < n; i++) { var y = h * 0.6 + i * 19, ww = 66 + i * 17, k = 0.5 + i * 0.07; A.block(c, cx - ww, y, ww * 2, 20, 2, A.css2('#8f8396', k), 'matte'); } g = c.createLinearGradient(0, h * 0.82, 0, h); g.addColorStop(0, 'rgba(14,10,22,0)'); g.addColorStop(1, 'rgba(14,10,22,.95)'); c.fillStyle = g; c.fillRect(0, h * 0.78, w, h * 0.22);
  }, 2); }
  function title(c) {
    var W = K.W, H = K.H, cx = W / 2, S0 = D.S, r = S0.run; A.put(c, back(W, H), 0, 0); A.glow(c, cx - 128, H * 0.42, 60, '#ffa040', 0.75 + 0.1 * Math.sin(K.t * 8)); A.glow(c, cx + 128, H * 0.42, 60, '#ffa040', 0.75 + 0.1 * Math.sin(K.t * 9 + 1)); [-128, 128].forEach(function (x, i) { c.fillStyle = '#4a3422'; c.fillRect(cx + x - 4, H * 0.42 + 8, 8, 26); c.fillStyle = '#fff0b8'; c.beginPath(); c.ellipse(cx + x, H * 0.42, 5, 12 + Math.sin(K.t * 14 + i) * 1.6, 0, 0, 6.283); c.fill(); });
    var hy = H * 0.655; A.glow(c, cx, hy - 26, 56, '#ffd27a', 0.5); A.soft(c, cx, hy + 3, 26, 9, 0.6); K.stamp(c, D.hero(0), cx, hy - 40 + Math.sin(K.t * 3) * 1, 1.75); D.icon(c, { k: 'g', s: 'w', ty: 'sword', r: 3 }, cx + 32, hy - 34, 1.05); K.text(c, NAME, cx, H * 0.155, L(1, 0) ? 52 : 42, '#ffe39a', 'center', '#2b1706', W - 40); K.text(c, L('拾って、強くなって、帰れるうちに帰る', 'Loot. Grow. Get home while you can.'), cx, H * 0.155 + 46, 16, '#fff', 'center', '#101622', W - 32); K.text(c, L('仮の題名・試作版（地下3階まで）', 'Working title. Prototype: three floors'), cx, H * 0.155 + 72, 12.5, '#cfc3da', 'center', '#101622');
    K.btn(c, 'start', cx - 145, H - 168, 290, 68, r ? L('続きから', 'Continue') : S0.runs ? L('町へ', 'To town') : L('はじめる', 'Start'), { size: 27, col: '#d9562a', sub: r ? L('地下', 'B') + r.f + L('階　レベル', '  Lv ') + r.lv + L('　持ち物', '  Items ') + S0.bag.length : null }, enter); K.btn(c, 'help', cx - 145, H - 84, 140, 44, L('やり方', 'Help'), { size: 16, col: '#3f7bb8' }, function () { UI.open('help'); }); K.btn(c, 'snd', cx + 5, H - 84, 140, 44, K.isMuted() ? L('音：切', 'Sound off') : L('音：入', 'Sound on'), { size: 16, col: '#5a6478' }, function () { K.setMute(!K.isMuted()); });
    if (S0.runs) K.text(c, L('いちばん深い階 ', 'Deepest B') + S0.deep + L('　伝説 ', '   Legends ') + Object.keys(S0.lg).length + '/' + Object.keys(D.LG).length, cx, H - 20, 13, '#d9cbe0', 'center', '#101622'); if (!K.canSave) K.text(c, L('このブラウザでは保存できません', 'Saving is blocked in this browser'), cx, H - 186, 13, '#ff9a8a', 'center', '#101622');
  }

  var G = {
    modal: function () { return D.mode !== 'run' || UI.m.length > 0; },
    update: function (dt) { D.update(dt); if (D.lvup > 0 && D.R) { D.lvup -= dt; if (D.lvup <= 0 && !Object.keys(D.S.sk).length && !D.R.h.dead) UI.open('first'); } },
    tick: function (dt) { G.dt = dt; },
    draw: function (c) {
      var dt = G.dt || 0.016; if (D.mode === 'title') title(c); else if (D.mode === 'town') D.drawTown(c); else { D.drawRun(c, dt); D.hud(c, UI.m.length ? 0 : dt); } if (K.flashA > 0) { c.globalAlpha = Math.min(0.7, K.flashA); c.fillStyle = K.flashC; c.fillRect(0, 0, K.W, K.H); c.globalAlpha = 1; } UI.draw(c, dt);
    },
    onTap: function (x, y) { if (D.mode !== 'run') return; if (K.mouse) { var s = D.scr(D.R.h); D.dodge(x - s.x, y - s.y); } else D.dodge(0, 0); },
    onKey: function (k) {
      if (k === 'Escape') { if (UI.m.length && UI.top().n !== 'first' && UI.top().n !== 'report') UI.close(); else if (!UI.m.length && D.mode !== 'title') UI.open('menu'); return; } if (k === 'Enter' || k === ' ' && UI.m.length) { var ids = ['town', 'go', 'start', 'dive', 'near0'], b = null; ids.forEach(function (i) { b = b || K.hits.filter(function (h) { return h.id === i; })[0]; }); if (b && b.cb && !(K.guard > 0)) b.cb(); return; }
      if (D.mode === 'run' && !UI.m.length) { if (k === ' ') D.dodge(0, 0); if (/^[1-3]$/.test(k) && D.S.sl[+k - 1]) D.cast(D.S.sl[+k - 1]); if (k === 'q') { var q = K.hits.filter(function (h) { return h.id === 'quick'; })[0]; if (q) q.cb(); } if (k === 'e') { var e = K.hits.filter(function (h) { return h.id === 'wear' || h.id === 'near0'; })[0]; if (e && e.cb) e.cb(); } if (k === 'm') UI.open('map'); if (k === 'i' || k === 'Tab') UI.open('bag'); } else if (UI.m.length && (k === 'i' || k === 'Tab' || k === 'm') && /bag|map|skills|menu/.test(UI.top().n) && !UI.top().pick) UI.close();
    },
    setup: function () { D.S = D.loadAll(); D.calc(); D.music('town'); function sv() { if (D.mode === 'run' && D.R) D.save(); else if (D.mode === 'town') D.save(); } window.addEventListener('pagehide', sv); if (document.addEventListener) document.addEventListener('visibilitychange', function () { if (document.hidden) sv(); }); }
  };
  D.G = G; K.run(G);
})();
