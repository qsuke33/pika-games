/* すいこみホール：指でなぞって穴を動かし、街のものを吸いこむ。吸いこむほど穴が大きくなり、もっと大きなものが入る。
   グリグリ動かすだけで全部吸えないように：
   ・穴の速さに上限がある（大きくなると少し速くなる）
   ・ものは穴の上にしばらく乗せておかないと落ちない（穴に比べて大きいものほど時間がかかり、ぐらぐら傾く）
   コンボのごほうび：10・20・30コンボでスピードUP・すいよせ・でっかい穴（5秒）
   ステージ（10）：1 町 → 2 牧場（動物が逃げる）→ 3 海辺（ボート・時計で+5秒）→ 4 夜の街（車・爆弾）→ 5 遊園地（回る乗り物）
   → 6 雪の街（穴がすべる）→ 7 工事現場（爆弾だらけ・重機）→ 8 空港（飛行機）→ 9 お城（巨大な城）→ 10 大都会（超高層ビル） */
(function () {
  var T = function (o) { return E.T(o); };
  var TOP = 110, BOT = 712;
  var GOAL = 0.7;
  var SZ = 1.2;  // 絵を大きく見せる倍率（2026-12-12 オーナー指示「引きすぎ、少し拡大」）。もの・穴の大きさだけを1.2倍にし、配置と穴の速さ（画面上）はそのまま
  // 家以上の大きな建物は1.1倍にとどめる：区画に収まり、木や人を置く場所が残るように
  function kr(kind) { var r = KINDS[kind].r; return r * (r >= 32 ? 1.1 : SZ); }
  var KINDS = {
    person: { r: 5, pts: 10 }, skier: { r: 5, pts: 15 }, knight: { r: 6, pts: 20 }, cone: { r: 6, pts: 10 }, chicken: { r: 6, pts: 15 }, chick: { r: 4, pts: 10 }, egg: { r: 4, pts: 8 }, crab: { r: 6, pts: 15 },
    balloon: { r: 5, pts: 10 }, clock: { r: 7, pts: 50, clock: true },
    cart: { r: 8, pts: 20 }, sheep: { r: 9, pts: 25 }, horse: { r: 9, pts: 30 }, bush: { r: 10, pts: 20 }, gondola: { r: 10, pts: 30 }, snowman: { r: 10, pts: 25 },
    bench: { r: 12, pts: 30 }, parasol: { r: 12, pts: 30 }, pipe: { r: 12, pts: 30 }, hay: { r: 13, pts: 40 }, stand: { r: 14, pts: 40 }, pile: { r: 14, pts: 35 }, pine: { r: 14, pts: 40 },
    car: { r: 15, pts: 50 }, cow: { r: 15, pts: 60 }, steel: { r: 16, pts: 50 }, castlesand: { r: 16, pts: 50 }, teacup: { r: 16, pts: 60 },
    tree: { r: 18, pts: 60 }, palm: { r: 18, pts: 60 }, wallseg: { r: 18, pts: 70 }, tractor: { r: 19, pts: 90 }, dozer: { r: 20, pts: 100 }, boat: { r: 20, pts: 100 },
    lifeguard: { r: 22, pts: 90 }, truck: { r: 24, pts: 100 }, turret: { r: 24, pts: 150 }, silo: { r: 26, pts: 160 }, frame: { r: 28, pts: 170 }, ctower: { r: 30, pts: 220 },
    house: { r: 32, pts: 200 }, cabin: { r: 32, pts: 200 }, office: { r: 32, pts: 220 }, carousel: { r: 32, pts: 250 }, plane: { r: 34, pts: 300 }, barn: { r: 36, pts: 250 }, crane: { r: 36, pts: 280 },
    wheel: { r: 40, pts: 350 }, lodge: { r: 40, pts: 350 }, tower: { r: 44, pts: 400 }, terminal: { r: 50, pts: 500 }, castle: { r: 58, pts: 1000 }, sky: { r: 62, pts: 1200 },
    bomb: { r: 9, pts: 0, bad: true }
  };
  var CAR_COLS = ['#4dabf7', '#ff6b6b', '#ffd43b', '#e9ecef', '#845ef7'];
  // ステージ：time=制限時間、lay=配置、ground/road=色、intro=新しく出るもの
  var THEMES = [
    { name: { ja: '町', en: 'Town' }, time: 65, lay: 'town', ground: '#8fd18f', road: '#5f6670' },
    { name: { ja: '牧場', en: 'Farm' }, time: 60, lay: 'farm', ground: '#a9d672', road: '#c9a36b',
      intro: [{ ja: '卵とひよこから吸って大きくなろう', en: 'Start with eggs and chicks', icon: 'chick' }, { ja: '動物は穴から逃げる！ 追いつめよう', en: 'Animals flee — corner them!', icon: 'chicken' }, { ja: '爆弾を吸うと縮んで、時間も減る', en: 'Bombs shrink you and cost time', icon: 'bomb' }] },
    { name: { ja: '海辺', en: 'Beach' }, time: 55, lay: 'beach', ground: '#f3d9a4', road: '#5f6670',
      intro: [{ ja: '時計を吸うと＋5秒！', en: 'Swallow clocks for +5s!', icon: 'clock' }, { ja: '海ではボートが走っている', en: 'Boats are cruising the sea', icon: 'boat' }] },
    { name: { ja: '夜の街', en: 'Night City' }, time: 65, lay: 'night', ground: '#2f4a3a', road: '#2b2f36', night: true,
      intro: [{ ja: '夜の街は車が走っている', en: 'Night traffic is on the move', icon: 'car' }] },
    { name: { ja: '遊園地', en: 'Theme Park' }, time: 55, lay: 'park', ground: '#7bc96f', road: '#e9d8a6',
      intro: [{ ja: '観覧車や木馬がぐるぐる回る！', en: 'Rides spin round and round', icon: 'gondola' }] },
    { name: { ja: '雪の街', en: 'Snow Town' }, time: 60, lay: 'snow', ground: '#eef5fb', road: '#c5d3e0', slip: true,
      intro: [{ ja: '雪で穴がつるつるすべる！', en: 'The hole slides on the snow!', icon: 'snowman' }] },
    { name: { ja: '工事現場', en: 'Building Site' }, time: 60, lay: 'site', ground: '#c8a26b', road: '#8d7350',
      intro: [{ ja: '爆弾だらけ！ 重機も走る', en: 'Bombs galore and moving dozers!', icon: 'bomb' }] },
    { name: { ja: '空港', en: 'Airport' }, time: 60, lay: 'airport', ground: '#8fbf7a', road: '#3d434b',
      intro: [{ ja: '滑走路を飛行機が走る', en: 'Planes taxi down the runway', icon: 'plane' }] },
    { name: { ja: 'お城', en: 'Castle' }, time: 65, lay: 'castle', ground: '#9cc77a', road: '#cdb995',
      intro: [{ ja: '騎士と馬が逃げる！ お城も丸のみ？', en: 'Knights flee! Gulp the castle?', icon: 'knight' }] },
    { name: { ja: '大都会', en: 'Metropolis' }, time: 75, lay: 'metro', ground: '#7d8b99', road: '#3a3f47',
      intro: [{ ja: '最後は超高層ビルを丸のみ！', en: 'Finale: gulp the skyscraper!', icon: 'sky' }] }
  ];
  // コンボのごほうび：10・20・30コンボでパワーアップ（5秒。次の段階に届くと延長。爆弾で解除）
  var PERKS = [null,
    { ja: 'スピードUP', en: 'SPEED UP', col: '#74c0fc' },
    { ja: 'すいよせ', en: 'MAGNET', col: '#b197fc' },
    { ja: 'でっかい穴', en: 'BIG HOLE', col: '#ffd43b' }];
  var PERK_T = 5;

  E.run({
    id: 'hole', emoji: '🕳️', STAGES: 10, tapStart: true,
    name: { ja: 'すいこみホール', en: 'Gulp Hole' },
    howto: { ja: '画面をなぞって穴を動かそう（指を動かした分だけ動きます）。<br>穴より小さいものの上でしばらく止まると、ぐらぐらしてから落ちる！ 吸いこむほど穴が大きくなって、車や家、ビルまで食べられるように。<br>コンボをつなぐとスピードUP・すいよせ・でっかい穴のパワーアップ！<br>時間内に7割を吸いこめばクリア！ 町から大都会まで10ステージ。',
             en: 'Drag anywhere to move the hole (it moves as much as your finger does).<br>Hover over anything smaller than the hole — it wobbles, then drops in! Grow bigger to swallow cars, houses, even towers.<br>Chain combos for Speed, Magnet and Big Hole power-ups!<br>Swallow 70% before time runs out — 10 stages from a small town to the big city.' },
    newItems: function (E) {
      var k = E.stage, out = [], th = THEMES[k - 1], self = this;
      if (k === 1) out.push({ text: T({ ja: '10・20・30コンボでパワーアップ！', en: 'Combo 10/20/30 = power-ups!' }), icon: function (c, x, y) { E.outlined(c, 'x10', x, y + 5, 14, '#ff8ad8'); } });
      (th.intro || []).forEach(function (it) { out.push({ text: T(it), icon: function (c, x, y) { var r = Math.min(it.icon === 'boat' || it.icon === 'plane' ? 10 : 13, KINDS[it.icon].r); self.drawKind(c, it.icon, x, y, r, 0, it.icon === 'car' ? '#ff6b6b' : null, false); } }); });
      return out;
    },
    goalText: function (E) { var th = THEMES[E.stage - 1]; return T(th.name) + T({ ja: 'を' + th.time + '秒で7割吸いこもう！', en: ': swallow 70% in ' + th.time + 's!' }); },
    progress: function () { return { v: Math.min(1, this.eaten / (this.total * GOAL)), text: T({ ja: '残り ' + Math.ceil(this.time) + '秒', en: Math.ceil(this.time) + 's left' }) }; },
    hudRight: function (c, E, x, y) { E.outlined(c, Math.floor(this.eaten / this.total * 100) + '%', x, y + 4, 20, '#7ef0c6', 'right'); },
    init: function () {},
    setupStage: function (E) {
      var s = this, k = E.stage, th = THEMES[k - 1], W = E.W; s.th = th;
      s.objs = []; s.falling = []; s.time = th.time; s.combo = 0; s.comboT = 0; s.hx = W / 2; s.hy = 600; s.tx = s.hx; s.ty = s.hy; s.hvx = 0; s.hvy = 0; s.hr = 15 * SZ; s.tr = 15 * SZ; s.drag = null; s.eaten = 0; s.total = 0; s.won = false; s.perk = 0; s.perkT = 0; s.bigK = 1;
      s.roadsX = []; s.roadsY = []; s.deco = [];
      function add(kind, x, y, o) { var r = kr(kind), ob = { kind: kind, x: x, y: y, r: r, rot: 0, col: null, inT: 0, vx: 0, vy: 0, wt: 0, ph: Math.random() * 6.283 }; for (var key in o) ob[key] = o[key]; s.objs.push(ob); return ob; }
      function free(x, y, r) { return s.objs.every(function (o) { return o.orb || Math.hypot(o.x - x, o.y - y) > o.r + r + 3; }); }
      function scatter(kind, n, x0, x1, y0, y1, o) { var r = kr(kind); for (var i = 0, tries = 0; i < n && tries < n * 30; tries++) { var x = E.rnd(x0 + r, x1 - r), y = E.rnd(y0 + r, y1 - r); if (free(x, y, r) && Math.hypot(x - s.hx, y - s.hy) > 40) { add(kind, x, y, o ? (typeof o === 'function' ? o() : o) : null); i++; } } }
      function orbit(kind, n, cx, cy, rad, spd) { for (var i = 0; i < n; i++) add(kind, cx, cy, { orb: { cx: cx, cy: cy, r: rad, a: i / n * 6.283, spd: spd }, col: E.pick(CAR_COLS) }); }
      function bounce(sp) { return function () { var a = Math.random() * 6.283; return { bvx: Math.cos(a) * sp, bvy: Math.sin(a) * sp }; }; }
      // 町型：道路で6つの区画。o.big(i)=区画の大きいもの、o.drive=車が走る速さ、o.flee=人が逃げる
      function grid(o) {
        s.roadsX = [70, 210, 350]; s.roadsY = [200, 360, 520, 680];
        var blocks = []; for (var bx = 0; bx < 2; bx++) for (var by = 0; by < 3; by++) blocks.push({ x0: 70 + bx * 140 + 14, x1: 210 + bx * 140 - 14, y0: 200 + by * 160 + 14, y1: 360 + by * 160 - 14 });
        var pk = o.person || 'person', po = o.personOpts || { flee: o.flee || 0 };
        blocks.forEach(function (b, i) {
          var cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, big = o.big(i);
          if (big) add(big, cx, cy); else { add(o.small || 'house', cx - 28, cy - 26); add(o.small || 'house', cx + 28, cy + 26); }
        });
        // 車は先に置く（拡大で場所が足りなくなっても、育つための車が減らないように）
        var dv = function () { return o.drive ? E.pick([-1, 1]) * E.rnd(o.drive[0], o.drive[1]) : 0; }, lane = function () { return o.drive ? (Math.random() < 0.5 ? -7 : 7) : E.rnd(-6, 6); };
        s.roadsY.forEach(function (ry) { for (var x = 20; x < 410; x += E.rnd(40, 70)) { var kd = Math.random() < 0.15 ? 'truck' : 'car'; if (free(x, ry, kr(kd))) add(kd, x, ry + lane(), { col: E.pick(CAR_COLS), drive: dv(), axis: 'x' }); } });
        s.roadsX.forEach(function (rx) { for (var y = TOP + 20; y < BOT; y += E.rnd(44, 70)) { if (free(rx, y, 15 * SZ)) add('car', rx + lane(), y, { rot: Math.PI / 2, col: E.pick(CAR_COLS), drive: dv(), axis: 'y' }); } });
        blocks.forEach(function (b) {
          scatter(o.tree || 'tree', 3, b.x0, b.x1, b.y0, b.y1); scatter('bush', 5, b.x0, b.x1, b.y0, b.y1); scatter(o.bench || 'bench', 2, b.x0, b.x1, b.y0, b.y1); scatter(pk, 6, b.x0, b.x1, b.y0, b.y1, po);
        });
        scatter(pk, 14, 0, 58, TOP, BOT, po); scatter(pk, 14, 362, 420, TOP, BOT, po); scatter('cone', 10, 0, 420, TOP, 190); scatter('bush', 10, 0, 58, TOP, BOT); scatter('bush', 10, 362, 420, TOP, BOT);
        if (o.bombs) scatter('bomb', o.bombs, 0, 420, TOP + 60, BOT - 40);
      }
      var L = th.lay;
      if (L === 'town') grid({ big: function (i) { return i === 0 || i === 5 ? 'tower' : null; } });
      else if (L === 'night') grid({ big: function (i) { return i === 0 || i === 5 ? 'tower' : null; }, drive: [30, 60], flee: 45, bombs: 4 });
      else if (L === 'snow') grid({ big: function (i) { return i === 1 || i === 4 ? 'lodge' : null; }, small: 'cabin', tree: 'pine', bench: 'snowman', person: 'skier', personOpts: bounce(45), drive: [20, 35] });
      else if (L === 'metro') grid({ big: function (i) { return i === 2 ? 'sky' : i === 0 || i === 5 ? 'tower' : null; }, small: 'office', drive: [35, 65], flee: 45, bombs: 4 });
      else if (L === 'farm') {
        add('barn', 110, 230); add('barn', 300, 520); add('silo', 330, 210); add('silo', 80, 560);
        scatter('tractor', 3, 0, 420, TOP, BOT); scatter('tree', 9, 0, 420, TOP, BOT); scatter('hay', 9, 0, 420, TOP, BOT);
        scatter('cow', 9, 0, 420, TOP, BOT, { flee: 18 }); scatter('bush', 14, 0, 420, TOP, BOT); scatter('sheep', 16, 0, 420, TOP, BOT, { flee: 30 });
        scatter('egg', 18, 0, 420, TOP, BOT); scatter('chick', 22, 0, 420, TOP, BOT, { flee: 14 }); scatter('chicken', 16, 0, 420, TOP, BOT, { flee: 30 }); scatter('person', 6, 0, 420, TOP, BOT, { flee: 30 }); scatter('bomb', 3, 0, 420, TOP + 60, BOT - 60);
      } else if (L === 'beach') {
        var SEA = TOP + 150; s.sea = SEA;
        [150, 205].forEach(function (y, i) { for (var b = 0; b < 2; b++) add('boat', 60 + b * 220 + i * 100, y, { drive: (i ? -1 : 1) * E.rnd(30, 45), axis: 'x', col: E.pick(['#ff6b6b', '#4dabf7', '#ffd43b']), rot: i ? Math.PI : 0 }); });
        scatter('person', 8, 0, 420, TOP + 10, SEA - 10, { flee: 25 });
        add('house', 70, 660); add('house', 210, 670); add('house', 350, 660); add('lifeguard', 120, 330); add('lifeguard', 320, 420);
        scatter('palm', 6, 0, 420, SEA + 20, BOT - 60); scatter('castlesand', 5, 0, 420, SEA + 20, BOT - 60); scatter('stand', 3, 0, 420, SEA + 20, BOT - 60);
        scatter('parasol', 12, 0, 420, SEA + 10, BOT - 50); scatter('person', 30, 0, 420, SEA + 10, BOT, function () { return { flee: Math.random() < 0.5 ? 25 : 0, col: E.pick(['#ff8787', '#74c0fc', '#ffd43b', '#63e6be']) }; });
        scatter('crab', 12, 0, 420, SEA + 10, BOT, { flee: 38 }); scatter('bush', 6, 0, 420, BOT - 50, BOT);
      } else if (L === 'park') {
        s.deco.push({ t: 'wheelframe', x: 300, y: 270, r: 62 });
        add('wheel', 300, 270); orbit('gondola', 8, 300, 270, 62, 0.45);
        add('carousel', 110, 520); orbit('horse', 6, 110, 520, 48, 0.9);
        [[300, 520], [320, 600]].forEach(function (p) { add('teacup', p[0], p[1], { orb: { cx: p[0] - 20, cy: p[1], r: 20, a: Math.random() * 6, spd: 1.6 } }); });
        add('teacup', 250, 600, { orb: { cx: 280, cy: 560, r: 26, a: 0, spd: -1.3 } });
        scatter('stand', 6, 0, 420, TOP, BOT); scatter('tree', 7, 0, 420, TOP, BOT); scatter('bench', 6, 0, 420, TOP, BOT); scatter('bush', 10, 0, 420, TOP, BOT);
        scatter('person', 40, 0, 420, TOP, BOT, function () { return { flee: Math.random() < 0.4 ? 30 : 0 }; }); scatter('balloon', 14, 0, 420, TOP, BOT, function () { return { drift: E.rnd(15, 30), col: E.pick(['#ff6b6b', '#ffd43b', '#4dabf7', '#f783ac', '#63e6be']) }; });
        scatter('cone', 6, 0, 420, TOP, BOT);
      } else if (L === 'site') {
        s.roadsY = [TOP + 40]; add('crane', 100, 320); add('crane', 320, 560); add('frame', 300, 280); add('frame', 120, 600);
        for (var dz = 0; dz < 3; dz++) add('dozer', E.rnd(60, 360), E.rnd(260, 680), bounce(35)());
        for (var tk = 0; tk < 3; tk++) add('truck', 40 + tk * 150, TOP + 40, { drive: 40, axis: 'x', col: '#fab005' });
        scatter('steel', 10, 0, 420, TOP + 70, BOT); scatter('pile', 6, 0, 420, TOP + 70, BOT); scatter('pipe', 12, 0, 420, TOP + 70, BOT);
        scatter('cone', 16, 0, 420, TOP + 70, BOT); scatter('person', 28, 0, 420, TOP + 70, BOT, { flee: 30, col: '#ffd43b' }); scatter('bomb', 7, 0, 420, TOP + 90, BOT - 40);
      } else if (L === 'airport') {
        s.runway = 300;
        add('plane', 80, 300, { drive: 38, axis: 'x' }); add('plane', 330, 300, { drive: 38, axis: 'x' });
        add('terminal', 110, 620); add('ctower', 330, 640); add('plane', 250, 460, { rot: Math.PI / 2 });
        for (var ft = 0; ft < 3; ft++) add('truck', 390, TOP + 40 + ft * 200, { drive: 35, axis: 'y', rot: Math.PI / 2, col: '#e9ecef' });
        scatter('cart', 18, 0, 370, 350, BOT, bounce(30)); scatter('car', 16, 0, 360, TOP, 260, function () { return { col: E.pick(CAR_COLS) }; }); scatter('bench', 6, 0, 370, 360, BOT); scatter('tree', 4, 0, 370, 360, BOT);
        scatter('person', 36, 0, 370, 350, BOT, { flee: 30 }); scatter('cone', 12, 0, 370, TOP, BOT); scatter('bush', 14, 0, 420, TOP, 260); scatter('bomb', 3, 0, 380, 360, BOT - 40);
      } else if (L === 'castle') {
        s.deco.push({ t: 'moat', x: 210, y: 410, r: 92 });
        add('castle', 210, 410); [[80, 200], [340, 200], [80, 640], [340, 640]].forEach(function (p) { add('turret', p[0], p[1]); });
        for (var w = 0; w < 10; w++) { var a = w / 10 * 6.283; add('wallseg', 210 + Math.cos(a) * 128, 410 + Math.sin(a) * 140, { rot: a }); }
        add('house', 210, 170); add('house', 210, 670);
        scatter('tree', 8, 0, 420, TOP, BOT); scatter('hay', 6, 0, 420, TOP, BOT); scatter('cart', 6, 0, 420, TOP, BOT);
        scatter('horse', 8, 0, 420, TOP, BOT, { flee: 32, col: '#8b5a2b' }); scatter('knight', 22, 0, 420, TOP, BOT, { flee: 38 }); scatter('person', 20, 0, 420, TOP, BOT, { flee: 25 });
        scatter('bush', 10, 0, 420, TOP, BOT); scatter('bomb', 3, 0, 420, TOP + 60, BOT - 40);
      }
      if (k >= 3) scatter('clock', k >= 8 ? 3 : 2, 20, 400, TOP + 30, BOT - 30);
      s.objs.forEach(function (o) { if (o.drive) o.rot = o.axis === 'x' ? (o.drive > 0 ? 0 : Math.PI) : (o.drive > 0 ? Math.PI / 2 : -Math.PI / 2); if (o.orb) { o.x = o.orb.cx + Math.cos(o.orb.a) * o.orb.r; o.y = o.orb.cy + Math.sin(o.orb.a) * o.orb.r; } });
      s.total = s.objs.reduce(function (a, o) { var K = KINDS[o.kind]; return a + (K.bad || K.clock ? 0 : o.r * o.r); }, 0);
      s.objs.sort(function (a, b) { return a.r - b.r; });
    },
    onDown: function (x, y) { this.drag = { x: x, y: y, tx: this.tx, ty: this.ty }; },
    onUp: function () { this.drag = null; },
    vmax: function () { return (260 + this.hr / SZ * 2) * (this.perk >= 1 ? 1.2 : 1); },
    update: function (dt, E) {
      var s = this, i, W = E.W;
      s.time -= dt; if (s.comboT > 0) { s.comboT -= dt; if (s.comboT <= 0) s.combo = 0; }
      if (s.perkT > 0) { s.perkT -= dt; if (s.perkT <= 0) { s.perk = 0; E.text(s.hx, s.hy - s.hr - 24, T({ ja: 'パワーアップ終了', en: 'Power-up over' }), '#ced4da', 16); } }
      s.bigK += ((s.perk >= 3 ? 1.15 : 1) - s.bigK) * Math.min(1, dt * 4);
      // 指の動き → 目標地点。穴は目標へ、上限の速さで向かう（雪はすべる）
      if (E.down && s.drag) { s.tx = s.drag.tx + (E.px - s.drag.x) * 1.4; s.ty = s.drag.ty + (E.py - s.drag.y) * 1.4; } else if (!E.down) s.drag = null;
      var m = s.hr * 0.6; var ctx2 = Math.max(m, Math.min(W - m, s.tx)), cty = Math.max(TOP + m, Math.min(BOT - m, s.ty));
      if (s.drag && (ctx2 !== s.tx || cty !== s.ty)) { s.drag = { x: E.px, y: E.py, tx: ctx2, ty: cty }; } s.tx = ctx2; s.ty = cty;
      var dx = s.tx - s.hx, dy = s.ty - s.hy, d = Math.hypot(dx, dy), step = s.vmax() * dt;
      if (s.th.slip) {
        var want = Math.min(s.vmax(), d * 4), wx = d > 0.5 ? dx / d * want : 0, wy = d > 0.5 ? dy / d * want : 0, kk = Math.min(1, dt * 3);
        s.hvx += (wx - s.hvx) * kk; s.hvy += (wy - s.hvy) * kk; s.hx = Math.max(m, Math.min(W - m, s.hx + s.hvx * dt)); s.hy = Math.max(TOP + m, Math.min(BOT - m, s.hy + s.hvy * dt));
      } else if (d > step) { s.hx += dx / d * step; s.hy += dy / d * step; } else { s.hx = s.tx; s.hy = s.ty; }
      s.hr += (s.tr - s.hr) * Math.min(1, dt * 5);
      var HR = s.hr * s.bigK; s.HR = HR;
      for (i = s.objs.length - 1; i >= 0; i--) {
        var o = s.objs[i], dd = Math.hypot(o.x - s.hx, o.y - s.hy), edible = o.r < HR * 0.92, held = o.inT > 0;
        // 動くもの：逃げる動物・人、走る車、回る乗り物、はねまわるもの、ただよう風船
        if (o.flee) {
          if (edible && dd < HR + 60) { var ax = (o.x - s.hx) / (dd || 1), ay = (o.y - s.hy) / (dd || 1); o.vx = ax * o.flee * 1.3; o.vy = ay * o.flee * 1.3; }
          else { o.wt -= dt; if (o.wt <= 0) { o.wt = E.rnd(0.8, 2.5); var a = Math.random() * 6.283, v = Math.random() < 0.4 ? 0 : o.flee * 0.35; o.vx = Math.cos(a) * v; o.vy = Math.sin(a) * v; } }
          if (held) { o.vx *= 0.3; o.vy *= 0.3; } // 穴のふちでは足がすべって逃げにくい
          o.x = Math.max(o.r, Math.min(W - o.r, o.x + o.vx * dt)); o.y = Math.max(TOP + o.r, Math.min(BOT - o.r, o.y + o.vy * dt));
        }
        if (o.drive && !held) { if (o.axis === 'x') { o.x += o.drive * dt; if (o.x > W + 40) o.x = -40; if (o.x < -40) o.x = W + 40; } else { o.y += o.drive * dt; if (o.y > BOT + 30) o.y = TOP - 30; if (o.y < TOP - 30) o.y = BOT + 30; } }
        if (o.orb && !held) { o.orb.a += o.orb.spd * dt; o.x = o.orb.cx + Math.cos(o.orb.a) * o.orb.r; o.y = o.orb.cy + Math.sin(o.orb.a) * o.orb.r; }
        if (o.bvx !== undefined && !held) { o.x += o.bvx * dt; o.y += o.bvy * dt; if (o.x < o.r || o.x > W - o.r) { o.bvx *= -1; o.x = Math.max(o.r, Math.min(W - o.r, o.x)); } if (o.y < TOP + o.r || o.y > BOT - o.r) { o.bvy *= -1; o.y = Math.max(TOP + o.r, Math.min(BOT - o.r, o.y)); } o.rot = Math.atan2(o.bvy, o.bvx); }
        if (o.drift && !held) { o.y -= o.drift * dt; o.x += Math.sin(E.t * 1.5 + o.ph) * 10 * dt; if (o.y < TOP - 10) o.y = BOT + 10; }
        // すいよせ：近くの小さいものを穴へ引きよせる
        if (s.perk >= 2 && edible && dd < HR + 45 && dd > 1) { var pull = 90 * dt; o.x -= (o.x - s.hx) / dd * pull; o.y -= (o.y - s.hy) / dd * pull; }
        // 穴の上にしばらく乗ると落ちる
        var over = edible && dd < HR - o.r * 0.3;
        if (over) o.inT += dt; else o.inT = Math.max(0, o.inT - dt * 1.5);
        var need = (0.02 + 1.0 * Math.pow(o.r / HR, 3)) * (s.perk >= 2 ? 0.6 : 1);
        if (over && o.inT >= need) { s.objs.splice(i, 1); s.swallow(E, o); }
        else if (!edible && dd < HR + o.r * 0.3 && dd < o.r + HR) o.wob = 0.3;
        if (o.wob > 0) o.wob -= dt;
      }
      for (i = s.falling.length - 1; i >= 0; i--) { var f = s.falling[i]; f.t += dt / 0.45; if (f.t >= 1) s.falling.splice(i, 1); }
      if (E.state !== 'play') return;
      if (s.eaten >= s.total * GOAL && !s.won) { s.won = true; var r = s.time > s.th.time * 0.35 ? 3 : s.time > s.th.time * 0.15 ? 2 : 1; E.text(W / 2, 330, T(s.th.name) + T({ ja: 'を飲みこんだ！', en: ' SWALLOWED!' }), '#ffd43b', 32); return E.stageClear(Math.ceil(s.time) * 50, r); }
      if (s.time <= 0) { s.time = 0; E.text(W / 2, 330, T({ ja: '時間切れ', en: 'TIME UP' }), '#fff', 34); return E.die({ x: s.hx, y: s.hy, color: '#495057', soft: true }); }
    },
    swallow: function (E, o) {
      var s = this, K = KINDS[o.kind]; s.falling.push({ o: o, t: 0, sx: o.x - s.hx, sy: o.y - s.hy });
      if (K.bad) { // 爆弾：穴が縮んで時間も減る
        s.tr = Math.max(15 * SZ, s.tr * 0.92); s.time = Math.max(0.5, s.time - 3); s.combo = 0; s.perk = 0; s.perkT = 0;
        E.boom(0.45); E.shake(14); E.flash('#ff922b', 0.35); E.ring(s.hx, s.hy, '#ff922b', 100); E.burst(s.hx, s.hy, '#ffd43b', 30, 320, 4);
        E.text(s.hx, s.hy - s.hr - 30, T({ ja: 'ドカン！ 穴が縮んだ -3秒', en: 'BOOM! Shrunk  -3s' }), '#ff922b', 22); return;
      }
      s.combo++; s.comboT = 0.9;
      if (K.clock) { s.time += 5; E.text(s.hx, s.hy - s.hr - 30, T({ ja: '+5秒！', en: '+5s!' }), '#7ef0c6', 26); E.ring(s.hx, s.hy, '#7ef0c6', 80); E.sfx(988, 0.12, 'square', 0.05); E.sfx(1319, 0.2, 'square', 0.05, 0, 0.1); E.addScore(K.pts, true); }
      else {
        s.eaten += o.r * o.r; s.tr = Math.min(120 * SZ, Math.sqrt(s.tr * s.tr + o.r * o.r * 0.15));
        var pts = K.pts * (1 + Math.floor(s.combo / 10)); E.addScore(pts, true); E.pop(Math.min(30, s.combo));
        if (o.r >= 24) { E.shake(o.r / 4); E.sfx(120, 0.25, 'sawtooth', 0.05, 0.5); E.text(o.x, o.y - 20, '+' + pts, '#ffd43b', 24); E.burst(o.x, o.y, '#ffd43b', 16, 200, 4); }
        if (o.r >= 50) { E.boom(0.3); E.flash('#fff3b0', 0.3); E.text(E.W / 2, 300, T({ ja: 'まるのみ！', en: 'GULP!' }), '#ffd43b', 34); }
      }
      if (s.combo % 10 === 0) {
        var lv = Math.min(3, s.combo / 10);
        if (lv > s.perk) { s.perk = lv; var pk = PERKS[lv]; E.text(s.hx, s.hy - s.hr - 26, s.combo + ' COMBO! ' + T(pk), pk.col, 22); E.ring(s.hx, s.hy, pk.col, 90); E.sfx(660 + lv * 110, 0.2, 'square', 0.05); E.sfx(880 + lv * 110, 0.25, 'square', 0.05, 0, 0.1); }
        else E.text(s.hx, s.hy - s.hr - 20, s.combo + ' COMBO!', '#ff8ad8', 22);
        s.perkT = PERK_T;
      }
    },
    // ものの絵（中心・半径）
    drawKind: function (c, k, x, y, r, rot, col, night) {
      var i, a;
      c.save(); c.translate(x, y);
      c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(r * 0.25, r * 0.3, r, r * 0.8, 0, 0, 6.283); c.fill();
      if (k === 'person' || k === 'skier' || k === 'knight') {
        if (k === 'skier') { c.save(); c.rotate((rot || 0) + Math.PI / 2); c.strokeStyle = '#495057'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-r * 0.4, -r * 1.2); c.lineTo(-r * 0.4, r * 1.2); c.moveTo(r * 0.4, -r * 1.2); c.lineTo(r * 0.4, r * 1.2); c.stroke(); c.restore(); }
        c.fillStyle = k === 'knight' ? '#adb5bd' : col || (k === 'skier' ? '#e64980' : '#ffa94d'); c.beginPath(); c.arc(0, 1, r * 0.8, 0, 6.283); c.fill();
        c.fillStyle = k === 'knight' ? '#868e96' : '#ffe0bd'; c.beginPath(); c.arc(0, -r * 0.4, r * 0.55, 0, 6.283); c.fill();
        if (k === 'knight') { c.fillStyle = '#e03131'; c.fillRect(-r * 0.15, -r * 1.25, r * 0.3, r * 0.6); }
      }
      else if (k === 'cone') { c.fillStyle = '#ff6b6b'; c.beginPath(); c.moveTo(0, -r); c.lineTo(r * 0.8, r * 0.8); c.lineTo(-r * 0.8, r * 0.8); c.closePath(); c.fill(); c.fillStyle = '#fff'; c.fillRect(-r * 0.4, 0, r * 0.8, r * 0.25); }
      else if (k === 'chicken') { c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, r * 0.85, 0, 6.283); c.fill(); c.fillStyle = '#e03131'; c.beginPath(); c.arc(r * 0.3, -r * 0.6, r * 0.3, 0, 6.283); c.fill(); c.fillStyle = '#fab005'; c.beginPath(); c.moveTo(r * 0.8, -r * 0.1); c.lineTo(r * 1.3, r * 0.05); c.lineTo(r * 0.8, r * 0.25); c.fill(); }
      else if (k === 'chick') { c.fillStyle = '#ffe066'; c.beginPath(); c.arc(0, 0, r * 0.85, 0, 6.283); c.fill(); c.fillStyle = '#fab005'; c.beginPath(); c.moveTo(r * 0.75, -r * 0.15); c.lineTo(r * 1.25, r * 0.05); c.lineTo(r * 0.75, r * 0.25); c.fill(); c.fillStyle = '#212529'; c.fillRect(r * 0.3, -r * 0.45, r * 0.22, r * 0.22); }
      else if (k === 'egg') { c.fillStyle = 'rgba(0,0,0,.12)'; c.beginPath(); c.ellipse(r * 0.15, r * 0.2, r * 0.7, r * 0.9, 0, 0, 6.283); c.fill(); c.fillStyle = '#fff9ef'; c.beginPath(); c.ellipse(0, 0, r * 0.7, r * 0.92, 0, 0, 6.283); c.fill(); c.fillStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.arc(-r * 0.2, -r * 0.35, r * 0.2, 0, 6.283); c.fill(); }
      else if (k === 'crab') { c.fillStyle = '#e8590c'; c.beginPath(); c.ellipse(0, 0, r * 0.9, r * 0.65, 0, 0, 6.283); c.fill(); c.beginPath(); c.arc(-r, -r * 0.6, r * 0.35, 0, 6.283); c.arc(r, -r * 0.6, r * 0.35, 0, 6.283); c.fill(); c.fillStyle = '#212529'; c.fillRect(-r * 0.35, -r * 0.4, r * 0.18, r * 0.18); c.fillRect(r * 0.17, -r * 0.4, r * 0.18, r * 0.18); }
      else if (k === 'sheep') { c.fillStyle = '#f8f9fa'; for (var q = 0; q < 6; q++) { a = q / 6 * 6.283; c.beginPath(); c.arc(Math.cos(a) * r * 0.45, Math.sin(a) * r * 0.45, r * 0.5, 0, 6.283); c.fill(); } c.fillStyle = '#343a40'; c.beginPath(); c.arc(r * 0.75, 0, r * 0.35, 0, 6.283); c.fill(); }
      else if (k === 'horse') { c.rotate(rot || 0); c.fillStyle = col || '#f8f9fa'; c.beginPath(); c.ellipse(0, 0, r, r * 0.55, 0, 0, 6.283); c.fill(); c.beginPath(); c.ellipse(r * 0.95, -r * 0.1, r * 0.42, r * 0.3, 0, 0, 6.283); c.fill(); c.fillStyle = col ? '#3b2410' : '#f783ac'; c.fillRect(r * 0.2, -r * 0.5, r * 0.6, r * 0.2); }
      else if (k === 'cow') { c.fillStyle = '#f8f9fa'; c.beginPath(); c.ellipse(0, 0, r, r * 0.65, 0, 0, 6.283); c.fill(); c.fillStyle = '#212529'; c.beginPath(); c.arc(-r * 0.3, -r * 0.15, r * 0.3, 0, 6.283); c.arc(r * 0.35, r * 0.25, r * 0.22, 0, 6.283); c.fill(); c.fillStyle = '#ffc9c9'; c.beginPath(); c.arc(r * 1.0, 0, r * 0.32, 0, 6.283); c.fill(); }
      else if (k === 'bush' || k === 'tree') { c.fillStyle = night ? '#1e5631' : k === 'tree' ? '#2b8a3e' : '#40c057'; c.beginPath(); c.arc(0, 0, r, 0, 6.283); c.fill(); c.fillStyle = 'rgba(255,255,255,.15)'; c.beginPath(); c.arc(-r * 0.3, -r * 0.3, r * 0.5, 0, 6.283); c.fill(); }
      else if (k === 'pine') { c.fillStyle = '#2f6f5e'; c.beginPath(); for (q = 0; q < 10; q++) { a = q / 10 * 6.283; var rr = q % 2 ? r * 0.55 : r; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(-r * 0.2, -r * 0.2, r * 0.35, 0, 6.283); c.fill(); }
      else if (k === 'palm') { c.fillStyle = '#2b8a3e'; for (q = 0; q < 6; q++) { c.save(); c.rotate(q / 6 * 6.283); c.beginPath(); c.ellipse(r * 0.5, 0, r * 0.55, r * 0.2, 0, 0, 6.283); c.fill(); c.restore(); } c.fillStyle = '#8b5a2b'; c.beginPath(); c.arc(0, 0, r * 0.2, 0, 6.283); c.fill(); }
      else if (k === 'hay') { c.fillStyle = '#f2c94c'; c.beginPath(); c.arc(0, 0, r, 0, 6.283); c.fill(); c.strokeStyle = '#c99a2e'; c.lineWidth = 1.5; c.beginPath(); c.arc(0, 0, r * 0.6, 0, 6.283); c.stroke(); c.beginPath(); c.arc(0, 0, r * 0.25, 0, 6.283); c.stroke(); }
      else if (k === 'pile') { c.fillStyle = '#a07b4a'; c.beginPath(); c.arc(0, 0, r, 0, 6.283); c.fill(); c.fillStyle = '#b8935e'; c.beginPath(); c.arc(-r * 0.2, -r * 0.2, r * 0.6, 0, 6.283); c.fill(); }
      else if (k === 'bench') { c.fillStyle = '#a47148'; c.fillRect(-r, -r * 0.35, r * 2, r * 0.7); c.fillStyle = '#7f5539'; c.fillRect(-r, -r * 0.05, r * 2, r * 0.12); }
      else if (k === 'steel') { c.rotate(0.5); c.fillStyle = '#c0392b'; c.fillRect(-r, -r * 0.35, r * 2, r * 0.7); c.fillStyle = '#922b21'; c.fillRect(-r, -r * 0.08, r * 2, r * 0.16); }
      else if (k === 'pipe') { c.fillStyle = '#adb5bd'; c.fillRect(-r, -r * 0.45, r * 2, r * 0.9); c.fillStyle = '#495057'; c.beginPath(); c.ellipse(r, 0, r * 0.2, r * 0.45, 0, 0, 6.283); c.fill(); }
      else if (k === 'cart') { c.rotate(rot || 0); c.fillStyle = '#868e96'; c.fillRect(-r, -r * 0.6, r * 2, r * 1.2); c.fillStyle = ['#e64980', '#4c6ef5', '#fab005'][Math.floor(Math.abs(x * 7)) % 3]; c.fillRect(-r * 0.8, -r * 0.45, r * 0.8, r * 0.9); c.fillStyle = '#12b886'; c.fillRect(r * 0.1, -r * 0.45, r * 0.7, r * 0.9); }
      else if (k === 'balloon') { c.strokeStyle = '#495057'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, r); c.lineTo(0, r * 2.4); c.stroke(); c.fillStyle = col || '#ff6b6b'; c.beginPath(); c.ellipse(0, 0, r * 0.85, r, 0, 0, 6.283); c.fill(); c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.arc(-r * 0.3, -r * 0.35, r * 0.25, 0, 6.283); c.fill(); }
      else if (k === 'clock') { var gl = 0.5 + 0.5 * Math.sin(E.t * 6); c.fillStyle = 'rgba(126,240,198,' + (0.25 + 0.3 * gl) + ')'; c.beginPath(); c.arc(0, 0, r * 1.6, 0, 6.283); c.fill(); c.fillStyle = '#ffd43b'; c.beginPath(); c.arc(0, 0, r, 0, 6.283); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, r * 0.75, 0, 6.283); c.fill(); c.strokeStyle = '#212529'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -r * 0.6); c.moveTo(0, 0); c.lineTo(r * 0.45, 0); c.stroke(); }
      else if (k === 'snowman') { c.fillStyle = '#fff'; c.beginPath(); c.arc(0, r * 0.3, r * 0.7, 0, 6.283); c.fill(); c.beginPath(); c.arc(0, -r * 0.45, r * 0.5, 0, 6.283); c.fill(); c.fillStyle = '#ff922b'; c.beginPath(); c.moveTo(0, -r * 0.45); c.lineTo(r * 0.6, -r * 0.35); c.lineTo(0, -r * 0.3); c.fill(); c.fillStyle = '#e03131'; c.fillRect(-r * 0.5, -r * 0.1, r, r * 0.15); }
      else if (k === 'parasol') { for (q = 0; q < 8; q++) { c.fillStyle = q % 2 ? '#fff' : (col || ['#ff6b6b', '#4dabf7', '#fab005'][Math.floor(Math.abs(x)) % 3]); c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, r, q / 8 * 6.283, (q + 1) / 8 * 6.283); c.fill(); } }
      else if (k === 'castlesand') { c.fillStyle = '#e0b872'; c.fillRect(-r * 0.8, -r * 0.6, r * 1.6, r * 1.3); c.fillStyle = '#d4a65a'; c.fillRect(-r * 0.9, -r * 0.9, r * 0.5, r * 0.6); c.fillRect(r * 0.4, -r * 0.9, r * 0.5, r * 0.6); c.fillStyle = '#e03131'; c.fillRect(-r * 0.05, -r * 1.2, r * 0.1, r * 0.5); }
      else if (k === 'stand') { c.fillStyle = '#f1e3c8'; c.fillRect(-r * 0.8, -r * 0.5, r * 1.6, r * 1.2); for (q = 0; q < 5; q++) { c.fillStyle = q % 2 ? '#fff' : '#e64980'; c.fillRect(-r * 0.9 + q * r * 0.36, -r * 0.9, r * 0.36, r * 0.5); } }
      else if (k === 'gondola' || k === 'teacup') { c.fillStyle = col || '#ff6b6b'; c.beginPath(); c.arc(0, 0, r * 0.9, 0, 6.283); c.fill(); c.fillStyle = k === 'teacup' ? '#fff' : 'rgba(255,255,255,.7)'; c.beginPath(); c.arc(0, 0, r * 0.55, 0, 6.283); c.fill(); if (k === 'teacup') { c.fillStyle = col || '#ff6b6b'; c.beginPath(); c.arc(0, 0, r * 0.2, 0, 6.283); c.fill(); } }
      else if (k === 'car' || k === 'truck' || k === 'tractor' || k === 'dozer' || k === 'boat' || k === 'plane') {
        c.rotate(rot || 0); var L = r, Wd = r * 0.6;
        if (k === 'tractor' || k === 'dozer') { c.fillStyle = k === 'dozer' ? '#fab005' : '#2b8a3e'; c.fillRect(-L * 0.7, -Wd * 0.8, L * 1.5, Wd * 1.6); c.fillStyle = '#212529'; c.fillRect(-L, -Wd * 1.1, L * 0.6, Wd * 0.5); c.fillRect(-L, Wd * 0.6, L * 0.6, Wd * 0.5); if (k === 'dozer') { c.fillRect(-L, -Wd * 1.1, L * 1.7, Wd * 0.35); c.fillRect(-L, Wd * 0.75, L * 1.7, Wd * 0.35); c.fillStyle = '#868e96'; c.fillRect(L * 0.8, -Wd * 1.3, L * 0.25, Wd * 2.6); } else { c.fillStyle = '#fab005'; c.fillRect(L * 0.1, -Wd * 0.5, L * 0.5, Wd); } }
        else if (k === 'boat') { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-L, -Wd); c.lineTo(L * 0.5, -Wd); c.lineTo(L * 1.1, 0); c.lineTo(L * 0.5, Wd); c.lineTo(-L, Wd); c.closePath(); c.fill(); c.fillStyle = col || '#4dabf7'; c.fillRect(-L, -Wd, L * 1.5, Wd * 0.3); c.fillStyle = '#74c0fc'; c.fillRect(-L * 0.4, -Wd * 0.5, L * 0.6, Wd); c.fillStyle = 'rgba(255,255,255,.6)'; c.fillRect(-L * 1.6, -Wd * 0.7, L * 0.5, Wd * 0.2); c.fillRect(-L * 1.6, Wd * 0.5, L * 0.5, Wd * 0.2); }
        else if (k === 'plane') { c.fillStyle = '#f1f3f5'; c.beginPath(); c.ellipse(0, 0, L, L * 0.2, 0, 0, 6.283); c.fill(); c.beginPath(); c.moveTo(L * 0.1, 0); c.lineTo(-L * 0.25, -L * 0.95); c.lineTo(-L * 0.45, -L * 0.95); c.lineTo(-L * 0.3, 0); c.lineTo(-L * 0.45, L * 0.95); c.lineTo(-L * 0.25, L * 0.95); c.closePath(); c.fill(); c.fillRect(-L * 0.95, -L * 0.35, L * 0.2, L * 0.7); c.fillStyle = '#4c6ef5'; c.fillRect(-L * 0.95, -L * 0.06, L * 1.4, L * 0.12); c.fillStyle = '#1c2a3a'; c.beginPath(); c.arc(L * 0.8, 0, L * 0.08, 0, 6.283); c.fill(); }
        else { c.fillStyle = col || '#4dabf7'; c.beginPath(); c.roundRect ? c.roundRect(-L, -Wd, L * 2, Wd * 2, 4) : c.rect(-L, -Wd, L * 2, Wd * 2); c.fill(); c.fillStyle = 'rgba(20,30,50,.75)'; c.fillRect(k === 'truck' ? L * 0.35 : -L * 0.2, -Wd * 0.75, L * 0.5, Wd * 1.5); if (k === 'truck') { c.fillStyle = '#dee2e6'; c.fillRect(-L, -Wd, L * 1.25, Wd * 2); } if (night) { c.fillStyle = 'rgba(255,240,170,.5)'; c.beginPath(); c.moveTo(L, -Wd * 0.6); c.lineTo(L * 2.6, -Wd * 1.6); c.lineTo(L * 2.6, Wd * 1.6); c.lineTo(L, Wd * 0.6); c.fill(); } }
      }
      else if (k === 'house' || k === 'cabin') { c.fillStyle = k === 'cabin' ? '#8b5a2b' : night ? '#5c4b3a' : '#f1e3c8'; c.fillRect(-r * 0.8, -r * 0.8, r * 1.6, r * 1.6); c.fillStyle = k === 'cabin' ? '#fff' : '#e8590c'; c.beginPath(); c.moveTo(-r * 0.9, -r * 0.1); c.lineTo(0, -r * 0.9); c.lineTo(r * 0.9, -r * 0.1); c.lineTo(r * 0.9, r * 0.1); c.lineTo(0, -r * 0.6); c.lineTo(-r * 0.9, r * 0.1); c.closePath(); c.fill(); c.fillStyle = night || k === 'cabin' ? '#ffe066' : '#74c0fc'; c.fillRect(-r * 0.5, r * 0.2, r * 0.35, r * 0.3); c.fillRect(r * 0.15, r * 0.2, r * 0.35, r * 0.3); }
      else if (k === 'office') { c.fillStyle = ['#868e96', '#6c7a89', '#a1887f'][Math.floor(Math.abs(x)) % 3]; c.fillRect(-r * 0.75, -r * 0.75, r * 1.5, r * 1.5); c.fillStyle = '#495057'; c.fillRect(-r * 0.75, -r * 0.75, r * 1.5, r * 0.15); c.fillStyle = '#d0ebff'; for (q = 0; q < 3; q++) for (var q2 = 0; q2 < 3; q2++) c.fillRect(-r * 0.55 + q * r * 0.4, -r * 0.4 + q2 * r * 0.38, r * 0.25, r * 0.22); }
      else if (k === 'lodge') { c.fillStyle = '#6b4226'; c.fillRect(-r * 0.85, -r * 0.7, r * 1.7, r * 1.4); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-r, -r * 0.5); c.lineTo(0, -r); c.lineTo(r, -r * 0.5); c.lineTo(r, -r * 0.25); c.lineTo(-r, -r * 0.25); c.fill(); c.fillStyle = '#ffe066'; for (q = 0; q < 3; q++) c.fillRect(-r * 0.6 + q * r * 0.45, 0, r * 0.3, r * 0.3); c.fillStyle = '#495057'; c.fillRect(r * 0.4, -r * 0.95, r * 0.2, r * 0.35); }
      else if (k === 'barn') { c.fillStyle = '#c92a2a'; c.fillRect(-r * 0.8, -r * 0.7, r * 1.6, r * 1.4); c.fillStyle = '#f8f9fa'; c.fillRect(-r * 0.8, -r * 0.7, r * 1.6, r * 0.12); c.strokeStyle = '#f8f9fa'; c.lineWidth = 3; c.strokeRect(-r * 0.3, -r * 0.1, r * 0.6, r * 0.8); c.beginPath(); c.moveTo(-r * 0.3, -r * 0.1); c.lineTo(r * 0.3, r * 0.7); c.moveTo(r * 0.3, -r * 0.1); c.lineTo(-r * 0.3, r * 0.7); c.stroke(); }
      else if (k === 'silo' || k === 'turret') { c.fillStyle = k === 'turret' ? '#adb5bd' : '#ced4da'; c.beginPath(); c.arc(0, 0, r * 0.9, 0, 6.283); c.fill(); if (k === 'turret') { c.fillStyle = '#c92a2a'; c.beginPath(); for (q = 0; q < 12; q++) { a = q / 12 * 6.283; c.lineTo(Math.cos(a) * r * 0.7, Math.sin(a) * r * 0.7); } c.fill(); c.fillStyle = '#e03131'; c.beginPath(); c.arc(0, 0, r * 0.25, 0, 6.283); c.fill(); } else { c.strokeStyle = '#868e96'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, r * 0.6, 0, 6.283); c.stroke(); c.beginPath(); c.arc(0, 0, r * 0.3, 0, 6.283); c.stroke(); } }
      else if (k === 'wallseg') { c.rotate((rot || 0) + Math.PI / 2); c.fillStyle = '#868e96'; c.fillRect(-r, -r * 0.4, r * 2, r * 0.8); c.fillStyle = '#adb5bd'; for (q = 0; q < 4; q++) c.fillRect(-r + q * r * 0.55, -r * 0.6, r * 0.35, r * 0.3); }
      else if (k === 'lifeguard' || k === 'ctower') { c.fillStyle = k === 'ctower' ? '#ced4da' : '#e03131'; c.beginPath(); c.arc(0, 0, r * 0.8, 0, 6.283); c.fill(); c.fillStyle = k === 'ctower' ? '#4dabf7' : '#fff'; c.beginPath(); c.arc(0, 0, r * 0.55, 0, 6.283); c.fill(); c.fillStyle = k === 'ctower' ? '#1c2a3a' : '#e03131'; c.beginPath(); c.arc(0, 0, r * 0.3, 0, 6.283); c.fill(); if (k === 'ctower') { c.fillStyle = Math.sin(E.t * 5) > 0 ? '#ff6b6b' : '#5c1a1a'; c.beginPath(); c.arc(0, 0, r * 0.1, 0, 6.283); c.fill(); } }
      else if (k === 'frame') { c.strokeStyle = '#495057'; c.lineWidth = 3; c.strokeRect(-r * 0.8, -r * 0.8, r * 1.6, r * 1.6); c.beginPath(); c.moveTo(-r * 0.8, -r * 0.8); c.lineTo(r * 0.8, r * 0.8); c.moveTo(r * 0.8, -r * 0.8); c.lineTo(-r * 0.8, r * 0.8); c.moveTo(0, -r * 0.8); c.lineTo(0, r * 0.8); c.stroke(); c.fillStyle = 'rgba(73,80,87,.25)'; c.fillRect(-r * 0.8, -r * 0.8, r * 1.6, r * 1.6); }
      else if (k === 'crane') { c.fillStyle = '#fab005'; c.fillRect(-r * 0.35, -r * 0.35, r * 0.7, r * 0.7); c.save(); c.rotate(E.t * 0.3 + x); c.fillStyle = '#f59f00'; c.fillRect(-r * 0.4, -r * 0.12, r * 1.4, r * 0.24); c.strokeStyle = '#c47f00'; c.lineWidth = 1.5; for (q = 0; q < 6; q++) { c.beginPath(); c.moveTo(-r * 0.4 + q * r * 0.24, -r * 0.12); c.lineTo(-r * 0.28 + q * r * 0.24, r * 0.12); c.stroke(); } c.fillStyle = '#495057'; c.fillRect(-r * 0.55, -r * 0.2, r * 0.2, r * 0.4); c.restore(); }
      else if (k === 'carousel' || k === 'wheel') { if (k === 'wheel') { c.fillStyle = '#e64980'; c.beginPath(); c.arc(0, 0, r * 0.5, 0, 6.283); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, r * 0.25, 0, 6.283); c.fill(); } else { for (q = 0; q < 10; q++) { c.fillStyle = q % 2 ? '#fff' : '#e64980'; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, r * 0.9, q / 10 * 6.283 + E.t * 0.9, (q + 1) / 10 * 6.283 + E.t * 0.9); c.fill(); } c.fillStyle = '#ffd43b'; c.beginPath(); c.arc(0, 0, r * 0.2, 0, 6.283); c.fill(); } }
      else if (k === 'tower' || k === 'sky' || k === 'terminal') {
        var gw = k === 'terminal' ? 6 : 4, glass = k === 'sky' ? '#1c2a4a' : k === 'terminal' ? '#a5d8ff' : night ? '#364fc7' : '#5c7cfa';
        c.fillStyle = glass; c.fillRect(-r * 0.78, -r * 0.78, r * 1.56, r * 1.56);
        var n2 = k === 'sky' ? 6 : gw; for (var a2 = 0; a2 < n2; a2++) for (var b2 = 0; b2 < n2; b2++) { c.fillStyle = k === 'sky' ? ((a2 * 7 + b2 * 3) % 5 ? '#ffe066' : '#2b3a6e') : k === 'terminal' ? '#e7f5ff' : night ? ((a2 * 7 + b2 * 3) % 4 ? '#ffe066' : '#1c2a6b') : '#bac8ff'; c.fillRect(-r * 0.66 + a2 * r * 1.32 / n2, -r * 0.66 + b2 * r * 1.32 / n2, r * 0.66 / n2, r * 0.66 / n2); }
        if (k === 'sky') { c.fillStyle = '#495057'; c.beginPath(); c.arc(0, 0, r * 0.3, 0, 6.283); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.moveTo(-r * 0.1, -r * 0.15); c.lineTo(-r * 0.1, r * 0.15); c.moveTo(r * 0.1, -r * 0.15); c.lineTo(r * 0.1, r * 0.15); c.moveTo(-r * 0.1, 0); c.lineTo(r * 0.1, 0); c.stroke(); c.fillStyle = Math.sin(E.t * 4) > 0 ? '#ff6b6b' : '#5c1a1a'; c.beginPath(); c.arc(-r * 0.7, -r * 0.7, 4, 0, 6.283); c.arc(r * 0.7, -r * 0.7, 4, 0, 6.283); c.fill(); }
      }
      else if (k === 'castle') {
        c.fillStyle = '#ced4da'; c.fillRect(-r * 0.7, -r * 0.7, r * 1.4, r * 1.4); c.fillStyle = '#adb5bd'; for (q = 0; q < 7; q++) { c.fillRect(-r * 0.7 + q * r * 0.22, -r * 0.82, r * 0.13, r * 0.14); }
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (p) { c.fillStyle = '#adb5bd'; c.beginPath(); c.arc(p[0] * r * 0.7, p[1] * r * 0.7, r * 0.26, 0, 6.283); c.fill(); c.fillStyle = '#4263eb'; c.beginPath(); c.arc(p[0] * r * 0.7, p[1] * r * 0.7, r * 0.16, 0, 6.283); c.fill(); });
        c.fillStyle = '#868e96'; c.fillRect(-r * 0.3, -r * 0.3, r * 0.6, r * 0.6); c.fillStyle = '#4263eb'; c.beginPath(); c.moveTo(-r * 0.3, -r * 0.3); c.lineTo(0, -r * 0.55); c.lineTo(r * 0.3, -r * 0.3); c.fill(); c.fillStyle = '#ffd43b'; c.fillRect(-r * 0.02, -r * 0.85, r * 0.04, r * 0.3); c.fillRect(0, -r * 0.85, r * 0.18, r * 0.1);
      }
      else if (k === 'bomb') { c.fillStyle = '#212529'; c.beginPath(); c.arc(0, 0, r, 0, 6.283); c.fill(); c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.arc(-r * 0.35, -r * 0.35, r * 0.3, 0, 6.283); c.fill(); c.fillStyle = Math.sin(E.t * 20) > 0 ? '#ffd43b' : '#ff6b6b'; c.beginPath(); c.arc(r * 0.7, -r * 0.9, r * 0.35, 0, 6.283); c.fill(); }
      c.restore();
    },
    drawObj: function (c, o, sc) {
      var s = this, x = o.x, y = o.y, rot = o.rot;
      if (o.inT > 0 && s.hr) { // 穴に引っぱられて、ぐらぐら傾く
        var hr2 = s.HR || s.hr, need = (0.02 + 1.0 * Math.pow(o.r / hr2, 3)) * (s.perk >= 2 ? 0.6 : 1), k = Math.min(1, o.inT / need), ang = Math.atan2(s.hy - o.y, s.hx - o.x);
        x += Math.cos(ang) * k * o.r * 0.3 + Math.sin(E.t * 50) * k * 1.5; y += Math.sin(ang) * k * o.r * 0.3; sc = (sc || 1) * (1 - k * 0.15);
      }
      if (o.wob > 0) x += Math.sin(E.t * 50) * 1.5;
      this.drawKind(c, o.kind, x, y, o.r * (sc || 1), rot, o.col, s.th && s.th.night);
    },
    draw: function (c, E) {
      var s = this, W = E.W, i;
      if (!s.objs) { c.fillStyle = '#8fd18f'; c.fillRect(0, 0, W, E.H); return; }
      var th = s.th; c.fillStyle = th.ground; c.fillRect(0, 0, W, E.H);
      if (th.lay === 'farm') { c.fillStyle = 'rgba(255,255,255,.08)'; for (i = 0; i < 12; i++) c.fillRect(0, TOP + i * 52, W, 26); c.strokeStyle = '#8d6e4a'; c.lineWidth = 3; c.strokeRect(10, TOP + 10, W - 20, BOT - TOP - 20); }
      if (th.lay === 'beach') { c.fillStyle = '#4dabf7'; c.fillRect(0, 0, W, s.sea); c.fillStyle = 'rgba(255,255,255,.35)'; for (i = 0; i < 8; i++) { var wx = ((i * 67 + E.t * 20) % (W + 60)) - 30; c.fillRect(wx, TOP + 20 + (i % 4) * 32, 30, 3); } c.fillStyle = '#e7f5ff'; for (var fx = 0; fx < W; fx += 20) { c.beginPath(); c.arc(fx + 10, s.sea + Math.sin(E.t * 2 + fx) * 2, 10, 0, Math.PI); c.fill(); } }
      if (th.lay === 'park') { c.fillStyle = th.road; c.fillRect(W / 2 - 16, TOP, 32, BOT - TOP); c.fillRect(0, 400, W, 32); }
      if (th.lay === 'site') { c.fillStyle = 'rgba(0,0,0,.08)'; for (i = 0; i < 6; i++) { c.fillRect(40 + i * 60, TOP + 70, 6, BOT - TOP - 70); } }
      if (th.lay === 'airport') { c.fillStyle = th.road; c.fillRect(0, s.runway - 34, W, 68); c.fillRect(372, TOP, 36, BOT - TOP); c.fillStyle = '#c5ccd3'; c.fillRect(0, 360, 372, BOT - 360); c.fillStyle = '#fff'; for (var rx2 = 0; rx2 < W; rx2 += 40) c.fillRect(rx2, s.runway - 2, 22, 4); c.fillStyle = '#ffd43b'; c.fillRect(0, s.runway - 32, W, 2); c.fillRect(0, s.runway + 30, W, 2); c.fillStyle = '#5f6670'; c.fillRect(0, TOP + 10, 360, 150); c.fillStyle = '#fff'; for (var pl = 0; pl < 9; pl++) c.fillRect(10 + pl * 40, TOP + 10, 2, 150); }
      s.deco.forEach(function (d) {
        if (d.t === 'moat') { c.strokeStyle = '#4dabf7'; c.lineWidth = 22; c.beginPath(); c.arc(d.x, d.y, d.r, 0, 6.283); c.stroke(); c.lineWidth = 1; c.fillStyle = th.road; c.fillRect(d.x - 14, d.y + d.r - 14, 28, 28); }
        if (d.t === 'wheelframe') { c.strokeStyle = '#adb5bd'; c.lineWidth = 3; c.beginPath(); c.arc(d.x, d.y, d.r, 0, 6.283); c.stroke(); for (var sp = 0; sp < 8; sp++) { var a = sp / 8 * 6.283 + E.t * 0.45; c.beginPath(); c.moveTo(d.x, d.y); c.lineTo(d.x + Math.cos(a) * d.r, d.y + Math.sin(a) * d.r); c.stroke(); } c.lineWidth = 1; }
      });
      c.fillStyle = th.road; s.roadsY.forEach(function (y) { c.fillRect(0, y - 14, W, 28); }); s.roadsX.forEach(function (x) { c.fillRect(x - 14, TOP, 28, BOT - TOP); });
      c.fillStyle = th.night ? '#ffd43b' : th.lay === 'snow' ? '#fff' : '#f8f9fa'; s.roadsY.forEach(function (y) { for (var x = 0; x < W; x += 26) c.fillRect(x, y - 1.5, 13, 3); }); s.roadsX.forEach(function (x) { for (var y = TOP; y < BOT; y += 26) c.fillRect(x - 1.5, y, 3, 13); });
      if (th.night) { for (i = 0; i < 9; i++) { var lx = 30 + (i % 3) * 180, ly = 280 + Math.floor(i / 3) * 160; var lg = c.createRadialGradient(lx, ly, 2, lx, ly, 50); lg.addColorStop(0, 'rgba(255,230,150,.35)'); lg.addColorStop(1, 'rgba(255,230,150,0)'); c.fillStyle = lg; c.fillRect(lx - 50, ly - 50, 100, 100); } }
      // 穴
      var HR = s.HR || s.hr, pc = s.perk ? PERKS[s.perk].col : null;
      if (s.perk >= 2) { c.strokeStyle = 'rgba(177,151,252,.35)'; c.lineWidth = 2; c.setLineDash([3, 6]); c.beginPath(); c.arc(s.hx, s.hy, HR + 45 - (E.t * 60) % 45, 0, 6.283); c.stroke(); c.setLineDash([]); }
      var g = c.createRadialGradient(s.hx, s.hy, HR * 0.2, s.hx, s.hy, HR); g.addColorStop(0, '#000'); g.addColorStop(0.8, '#14101f'); g.addColorStop(1, '#3b2f5c');
      c.fillStyle = g; c.beginPath(); c.arc(s.hx, s.hy, HR, 0, 6.283); c.fill();
      c.strokeStyle = pc || ('rgba(180,140,255,' + (0.5 + 0.3 * Math.sin(E.t * 6)) + ')'); c.lineWidth = pc ? 4 : 3; c.beginPath(); c.arc(s.hx, s.hy, HR + 1.5, 0, 6.283); c.stroke();
      // 目標地点（指の行き先）
      if (Math.hypot(s.tx - s.hx, s.ty - s.hy) > 8) { c.strokeStyle = 'rgba(255,255,255,.35)'; c.setLineDash([4, 4]); c.lineWidth = 2; c.beginPath(); c.arc(s.tx, s.ty, Math.min(16, s.hr * 0.5), 0, 6.283); c.stroke(); c.setLineDash([]); }
      s.falling.forEach(function (f) { var k = f.t, o = f.o; c.save(); c.beginPath(); c.arc(s.hx, s.hy, HR, 0, 6.283); c.clip(); c.globalAlpha = 1 - k * 0.6; c.translate(s.hx + f.sx * (1 - k), s.hy + f.sy * (1 - k) + k * 6); c.rotate(k * 3); s.drawKind(c, o.kind, 0, 0, o.r * (1 - k * 0.7), o.rot, o.col, th.night); c.restore(); });
      for (i = 0; i < s.objs.length; i++) s.drawObj(c, s.objs[i], 1);
      if (th.night) { c.fillStyle = 'rgba(10,15,40,.25)'; c.fillRect(0, TOP, W, BOT - TOP); }
      if (th.slip) { c.fillStyle = 'rgba(255,255,255,.7)'; for (i = 0; i < 30; i++) { var sx = (i * 53 + E.t * 15) % W, sy = TOP + ((i * 97 + E.t * 40) % (BOT - TOP)); c.fillRect(sx, sy, 2, 2); } }
      if (s.combo >= 3) E.outlined(c, s.combo + ' COMBO', s.hx, s.hy - HR - 12, 14, '#ff8ad8');
      if (s.perk && E.state === 'play') { // パワーアップ中の表示（画面上）
        var names = []; for (var q = 1; q <= s.perk; q++) names.push(T(PERKS[q]));
        E.outlined(c, names.join(' + '), W / 2, TOP + 22, 15, pc);
        c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(W / 2 - 60, TOP + 30, 120, 5); c.fillStyle = pc; c.fillRect(W / 2 - 60, TOP + 30, 120 * Math.max(0, s.perkT / PERK_T), 5);
      }
      if (E.state === 'play' && s.time > s.th.time - 4 && E.stage === 1) { E.outlined(c, T({ ja: 'なぞって穴を動かそう', en: 'Drag to move the hole' }), W / 2, 440, 18, '#fff'); E.outlined(c, T({ ja: 'ものの上で少し止まると落ちる', en: 'Hover a moment to drop things in' }), W / 2, 466, 14, '#ffe066'); }
    }
  });
})();
