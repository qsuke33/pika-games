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

  // 絵の種類：上から見て回るもの／背の高いもの（影を長く）／色ちがいの数
  var TOPVIEW = { cart: 1, car: 1, truck: 1, tractor: 1, dozer: 1, boat: 1, plane: 1, wallseg: 1 };
  var TALL = { tree: 0.6, pine: 0.8, palm: 0.8, house: 0.4, cabin: 0.4, office: 0.8, tower: 1.2, sky: 1.4, barn: 0.4, silo: 0.9, turret: 0.9, ctower: 1.1, lifeguard: 0.6, castle: 0.8, lodge: 0.5, crane: 1, terminal: 0.3, wheel: 0.4, balloon: 0.2 };
  var VAR = { person: 6, skier: 4, knight: 2, house: 4, office: 3, parasol: 3, tree: 3, bush: 3, cart: 3, cow: 2, stand: 3, pine: 2, snowman: 2 };
  function rect(c, x, y, w, h, col) { c.fillStyle = col; c.fillRect(x, y, w, h); }
  function disc(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 6.283); c.fill(); }
  function oval(c, x, y, rx, ry, col, a) { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, a || 0, 0, 6.283); c.fill(); }
  function poly(c, p, col) { c.fillStyle = col; c.beginPath(); p.forEach(function (q, i) { c[i ? 'lineTo' : 'moveTo'](q[0], q[1]); }); c.closePath(); c.fill(); }
  function line(c, x0, y0, x1, y1, col, w) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }
  // 横に明るさが変わる筒・壁
  function tube(c, x, y, w, h, col) { var b = A.hex(col), g = c.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, A.css(A.mul(b, 0.92))); g.addColorStop(0.28, A.css(A.mix(b, [255, 255, 255], 0.4))); g.addColorStop(0.62, A.css(b)); g.addColorStop(1, A.css(A.mul(b, 0.6))); c.fillStyle = g; c.fillRect(x, y, w, h); }
  function cone(c, x, y, w, h, col) { var b = A.hex(col), g = c.createLinearGradient(x - w, 0, x + w, 0); g.addColorStop(0, A.css(A.mul(b, 0.95))); g.addColorStop(0.35, A.css(A.mix(b, [255, 255, 255], 0.35))); g.addColorStop(1, A.css(A.mul(b, 0.58))); c.fillStyle = g; c.beginPath(); c.moveTo(x, y - h); c.lineTo(x + w, y); c.quadraticCurveTo(x, y + w * 0.42, x - w, y); c.closePath(); c.fill(); }
  function tent(c, x, y, r, n, a, b) { for (var i = 0; i < n; i++) { var t = i / n * 6.283, l = 0.9 + 0.28 * Math.cos(t + 3.4 - 0.75); c.fillStyle = A.css(A.mul(A.hex(i % 2 ? b : a), l)); c.beginPath(); c.moveTo(x, y); c.arc(x, y, r, t, t + 6.283 / n + 0.02); c.closePath(); c.fill(); } var g = c.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.05, x, y, r); g.addColorStop(0, 'rgba(255,255,255,.35)'); g.addColorStop(0.6, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(30,20,40,.25)'); disc(c, x, y, r, g); }
  function lattice(c, x, y, w, h, col) { c.strokeStyle = A.css(A.mul(A.hex(col), 0.72)); c.lineWidth = 1.5; var n = Math.round(w / h); c.beginPath(); for (var i = 0; i < n; i++) { c.moveTo(x + w * i / n, y); c.lineTo(x + w * (i + 0.5) / n, y + h); c.lineTo(x + w * (i + 1) / n, y); } c.stroke(); c.fillStyle = col; c.fillRect(x, y - 1, w, 2.4); c.fillStyle = A.css(A.mul(A.hex(col), 0.82)); c.fillRect(x, y + h - 1.4, w, 2.4); }
  // ビル：正面の壁と、上から見える屋上。wins = [列, 段]
  function building(c, r, w, topY, roofH, botY, wall, glass, wins, night) {
    var x = -w / 2, b = A.hex(wall), g = c.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, A.css(A.mul(b, 1.12))); g.addColorStop(1, A.css(A.mul(b, 0.8))); rect(c, x, topY + roofH, w, botY - topY - roofH, g);
    var cw = w / wins[0], ch = (botY - topY - roofH - 3) / (wins[1] + 0.35); for (var i = 0; i < wins[0]; i++) for (var j = 0; j < wins[1]; j++) { var wx = x + cw * i + cw * 0.16, wy = topY + roofH + 3 + ch * j, lit = night && (i * 7 + j * 3) % 4; var gg = c.createLinearGradient(wx, wy, wx + cw * 0.68, wy + ch * 0.7), q = A.hex(glass); if (lit) { gg.addColorStop(0, '#fff0a8'); gg.addColorStop(1, '#ffc84a'); } else { gg.addColorStop(0, A.css(A.mix(q, [255, 255, 255], night ? 0.05 : 0.55))); gg.addColorStop(0.5, A.css(q)); gg.addColorStop(1, A.css(A.mul(q, 0.72))); } rect(c, wx - 0.6, wy - 0.6, cw * 0.68 + 1.2, ch * 0.7 + 1.2, A.css(A.mul(b, 0.66))); rect(c, wx, wy, cw * 0.68, ch * 0.7, gg); }
    rect(c, x, topY, w, roofH, A.css(A.mul(b, 1.18))); rect(c, x + 2.5, topY + 2.5, w - 5, roofH - 4, A.css(A.mul(A.mix(b, [150, 155, 160], 0.6), 0.86))); rect(c, x, topY + roofH - 1.4, w, 2, A.css(A.mul(b, 1.3))); rect(c, x, topY + roofH + 0.6, w, 1.6, 'rgba(15,25,40,.3)');
    rect(c, x, botY - 3, w, 3, 'rgba(15,25,40,.28)');
  }
  // ふちどりつきの使い回し絵
  var rims = {};
  function rimSpr(key, w, h, fn) { return rims[key] || (rims[key] = A.rim(A.layer(w, h, function (g) { g.translate(w / 2, h / 2); fn(g); }), '#1b2638', 1.5)); }
  function snowOn(c, p) { poly(c, p, '#f7fbff'); c.strokeStyle = '#c9dbe9'; c.lineWidth = 1; c.stroke(); }
  var ROOFS = ['#d2553c', '#3f78b5', '#c98a2e', '#4d9067'], SHIRTS = ['#e8590c', '#2f7de1', '#e64980', '#2b9a66', '#f2b01e', '#7a4fd0'], HAIRS = ['#4a3222', '#222', '#8a5a2c', '#5a3a28', '#2b2018', '#a9743a'];
  // 淡い色は、同じ系統のはっきりした色にして描く（面のデータの色は変えない）
  var INK = { '#4dabf7': '#1f86ea', '#ff6b6b': '#f03a3a', '#ffd43b': '#ffc107', '#e9ecef': '#ffffff', '#845ef7': '#7040e8', '#ff8787': '#f03e3e', '#74c0fc': '#1c7ed6', '#63e6be': '#0ca678', '#f783ac': '#f0408a' };
  var PAINT = {
    person: function (c, r, col, n, v, raw) { A.person(c, 0, r * 1.05, r * 2.75, { shirt: col || SHIRTS[v], hair: HAIRS[v], pants: raw === '#ffd43b' && !n ? '#3f6fb0' : ['#5b7fb8', '#a5835c', '#6f86a3'][v % 3], hat: raw === '#ffd43b' ? '#f7b500' : null, noShadow: 1 }); },
    skier: function (c, r, col, n, v) { c.lineCap = 'round'; line(c, -r * 1.1, r * 1.15, r * 1.2, r * 0.8, '#d6336c', 1.6); line(c, -r * 0.9, r * 1.4, r * 1.4, r * 1.05, '#d6336c', 1.6); A.person(c, 0, r * 1.1, r * 2.7, { shirt: ['#e64980', '#2f7de1', '#f08c00', '#12a37a'][v], pants: '#5f7288', hat: '#f4f7fa', noShadow: 1, walk: 0.7 }); line(c, r * 0.6, -r * 0.2, r * 1.1, r * 1.1, '#4a5666', 0.9); },
    knight: function (c, r, col, n, v) { A.person(c, 0, r * 1.05, r * 2.6, { shirt: '#aeb9c4', pants: '#6d7884', hair: '#8b97a3', noShadow: 1 }); disc(c, 0, -r * 1.15, r * 0.4, '#c3ccd5'); disc(c, -r * 0.1, -r * 1.25, r * 0.16, '#fff'); rect(c, -r * 0.05, -r * 1.2, r * 0.36, r * 0.14, '#28323e'); c.strokeStyle = v ? '#2f6fd0' : '#d92f2f'; c.lineWidth = r * 0.26; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -r * 1.5); c.quadraticCurveTo(-r * 0.5, -r * 1.9, -r * 0.7, -r * 1.35); c.stroke(); poly(c, [[r * 0.25, -r * 0.5], [r * 0.95, -r * 0.5], [r * 0.9, r * 0.15], [r * 0.6, r * 0.5], [r * 0.3, r * 0.15]], v ? '#2f6fd0' : '#d92f2f'); line(c, r * 0.6, -r * 0.45, r * 0.6, r * 0.42, '#f4d35e', r * 0.12); },
    cone: function (c, r) { E.rr(c, -r * 0.95, r * 0.5, r * 1.9, r * 0.45, 1.5); c.fillStyle = '#c8461c'; c.fill(); cone(c, 0, r * 0.62, r * 0.66, r * 1.7, '#ff6a2a'); poly(c, [[-r * 0.3, -r * 0.28], [r * 0.3, -r * 0.28], [r * 0.46, r * 0.14], [-r * 0.46, r * 0.14]], '#fff'); poly(c, [[r * 0.1, -r * 0.28], [r * 0.3, -r * 0.28], [r * 0.46, r * 0.14], [r * 0.18, r * 0.14]], 'rgba(40,50,70,.22)'); },
    chicken: function (c, r) { line(c, -r * 0.1, r * 0.6, -r * 0.1, r * 1.05, '#e0951a', 1.1); line(c, r * 0.25, r * 0.6, r * 0.25, r * 1.05, '#e0951a', 1.1); poly(c, [[-r * 0.6, 0], [-r * 1.25, -r * 0.75], [-r * 0.75, r * 0.4]], '#e9ecef'); A.ball(c, 0, r * 0.12, r * 0.78, '#fbfbf8', 'matte'); A.ball(c, r * 0.48, -r * 0.55, r * 0.42, '#ffffff', 'matte'); disc(c, r * 0.35, -r * 1.02, r * 0.17, '#e03131'); disc(c, r * 0.6, -r * 1, r * 0.17, '#e03131'); poly(c, [[r * 0.82, -r * 0.65], [r * 1.25, -r * 0.48], [r * 0.82, -r * 0.35]], '#f2a516'); disc(c, r * 0.62, -r * 0.6, r * 0.08, '#222'); oval(c, -r * 0.15, r * 0.15, r * 0.4, r * 0.26, '#dfe4e8', 0.3); },
    chick: function (c, r) { line(c, -r * 0.2, r * 0.6, -r * 0.2, r, '#e8860e', 0.9); line(c, r * 0.2, r * 0.6, r * 0.2, r, '#e8860e', 0.9); A.ball(c, 0, 0.1 * r, r * 0.84, '#ffd93b', 'matte'); poly(c, [[r * 0.7, -r * 0.2], [r * 1.25, 0.04 * r], [r * 0.7, r * 0.25]], '#f08c00'); disc(c, r * 0.36, -r * 0.24, r * 0.13, '#222'); oval(c, -r * 0.3, r * 0.2, r * 0.36, r * 0.24, '#f2bd1d', 0.4); },
    egg: function (c, r) { c.save(); c.scale(0.76, 1); A.ball(c, 0, 0, r * 0.95, '#fbf0dc', 'matte'); c.restore(); oval(c, -r * 0.2, -r * 0.36, r * 0.14, r * 0.22, 'rgba(255,255,255,.95)', 0.4); },
    crab: function (c, r) { c.lineCap = 'round'; for (var i = 0; i < 3; i++) [-1, 1].forEach(function (d) { line(c, d * r * 0.5, r * (0.1 + i * 0.2), d * r * 1.15, r * (0.25 + i * 0.35), '#c33f12', r * 0.16); }); [-1, 1].forEach(function (d) { line(c, d * r * 0.6, -r * 0.1, d * r * 1, -r * 0.55, '#d84d17', r * 0.22); A.ball(c, d * r * 1.05, -r * 0.75, r * 0.38, '#f0622a', 'gloss'); poly(c, [[d * r * 1.05, -r * 0.75], [d * r * 0.85, -r * 1.3], [d * r * 1.25, -r * 1.3]], '#a5320c'); }); c.save(); c.scale(1, 0.74); A.ball(c, 0, 0, r * 0.88, '#f0622a'); c.restore(); [-1, 1].forEach(function (d) { disc(c, d * r * 0.26, -r * 0.55, r * 0.17, '#fff'); disc(c, d * r * 0.26, -r * 0.55, r * 0.09, '#222'); }); },
    sheep: function (c, r) { [-0.45, 0.3].forEach(function (d) { rect(c, r * d, r * 0.4, r * 0.18, r * 0.55, '#2f2a2a'); }); var q = A.rng(4); for (var i = 0; i < 12; i++) { var a = i / 12 * 6.283; A.ball(c, Math.cos(a) * r * 0.48, Math.sin(a) * r * 0.32, r * 0.42, q() > 0.5 ? '#f4f1ea' : '#eae6dc', 'matte'); } A.ball(c, 0, -r * 0.05, r * 0.55, '#fbf9f3', 'matte'); oval(c, r * 0.82, -r * 0.2, r * 0.3, r * 0.36, '#3a3434', -0.4); oval(c, r * 0.6, -r * 0.42, r * 0.2, r * 0.1, '#3a3434', 0.5); disc(c, r * 0.88, -r * 0.28, r * 0.06, '#fff'); },
    horse: function (c, r, col) { // 横向き。col なし＝木馬（鞍と棒つき）
      var b = col || '#f7f1e6', m = col ? '#3b2410' : '#e06a9a', d = A.css(A.mul(A.hex(b), 0.72)); c.lineCap = 'round'; if (!col) line(c, 0, -r * 1.35, 0, r * 1.1, '#f2b01e', r * 0.13);
      [[-0.55, -0.62, d], [0.42, 0.5, d], [-0.4, -0.3, b], [0.55, 0.82, b]].forEach(function (q) { line(c, r * q[0], r * 0.25, r * q[1], r * 0.95, q[2], r * 0.17); line(c, r * q[1], r * 0.95, r * q[1] + r * 0.05, r * 0.95, '#2b2018', r * 0.17); });
      c.strokeStyle = m; c.lineWidth = r * 0.2; c.beginPath(); c.moveTo(-r * 0.72, -r * 0.1); c.quadraticCurveTo(-r * 1.15, 0, -r * 1.05, r * 0.6); c.stroke();
      c.save(); c.scale(1, 0.55); A.ball(c, -r * 0.05, r * 0.1, r * 0.78, b, 'matte'); c.restore(); line(c, r * 0.5, 0, r * 0.88, -r * 0.62, b, r * 0.36); line(c, r * 0.88, -r * 0.68, r * 1.2, -r * 0.46, b, r * 0.27); line(c, r * 0.42, -r * 0.28, r * 0.74, -r * 0.84, m, r * 0.16); poly(c, [[r * 0.78, -r * 0.8], [r * 0.82, -r * 1.12], [r * 0.95, -r * 0.8]], b); disc(c, r * 0.98, -r * 0.66, r * 0.06, '#222'); if (!col) { E.rr(c, -r * 0.3, -r * 0.42, r * 0.5, r * 0.45, 2); c.fillStyle = '#2f7de1'; c.fill(); } },
    cow: function (c, r, col, n, v) { [-0.6, -0.35, 0.3, 0.55].forEach(function (d) { rect(c, r * d, r * 0.3, r * 0.14, r * 0.55, '#e9e4dc'); rect(c, r * d, r * 0.76, r * 0.14, r * 0.12, '#4a3a30'); }); var g = c.createLinearGradient(0, -r * 0.5, 0, r * 0.5); g.addColorStop(0, '#fffdf8'); g.addColorStop(1, '#cfc7bb'); c.fillStyle = g; E.rr(c, -r * 0.85, -r * 0.48, r * 1.6, r * 0.92, r * 0.34); c.fill(); c.save(); E.rr(c, -r * 0.85, -r * 0.48, r * 1.6, r * 0.92, r * 0.34); c.clip(); var k = v ? '#8a5630' : '#2c2a2b'; oval(c, -r * 0.45, -r * 0.22, r * 0.32, r * 0.26, k, 0.4); oval(c, r * 0.2, r * 0.05, r * 0.28, r * 0.24, k); oval(c, r * 0.62, -r * 0.42, r * 0.2, r * 0.16, k); c.restore(); line(c, -r * 0.82, -r * 0.3, -r * 1.05, r * 0.25, '#d9d2c7', r * 0.08); oval(c, r * 0.92, -r * 0.3, r * 0.27, r * 0.33, '#fffaf2'); oval(c, r * 1.0, -r * 0.1, r * 0.23, r * 0.16, '#f2b0a8'); disc(c, r * 0.96, -r * 0.4, r * 0.05, '#222'); oval(c, r * 0.7, -r * 0.5, r * 0.18, r * 0.09, k, 0.5); line(c, r * 0.86, -r * 0.6, r * 0.8, -r * 0.8, '#e8d9a8', r * 0.09); line(c, r * 1.04, -r * 0.6, r * 1.1, -r * 0.8, '#e8d9a8', r * 0.09); },
    bush: function (c, r, col, n, v) { var q = A.rng(31 + v), b = n ? [84, 164, 118] : [[88, 164, 60], [104, 172, 72], [78, 150, 70]][v]; for (var i = 0; i < 16; i++) { var a = q() * 6.283, d = Math.sqrt(q()) * r * 0.62, x = Math.cos(a) * d, y = Math.sin(a) * d * 0.85; c.fillStyle = A.css(A.mul(b, 0.92 - (x + y * 1.3) / r * 0.34 + q() * 0.12)); disc(c, x, y, r * (0.26 + q() * 0.16), c.fillStyle); } if (v === 1) for (i = 0; i < 6; i++) disc(c, (q() - 0.5) * r * 1.2, (q() - 0.6) * r, r * 0.1, '#fff0f5'); },
    tree: function (c, r, col, n, v) { var s = r * 2.25; c.translate(0, 0); A.tree(c, 0, r * 1.02, s, 'round', 11 + v * 5, n ? [74, 152, 108] : [[66, 142, 56], [84, 152, 58], [58, 128, 66]][v]); },
    pine: function (c, r, col, n, v) { A.tree(c, 0, r * 1.05, r * 2.05, 'pine', 5 + v, [52, 122, 98]); [[0, -1.12, 0.22], [-0.2, -0.62, 0.3], [-0.3, -0.08, 0.36], [-0.36, 0.44, 0.4]].forEach(function (p) { poly(c, [[p[0] * r - p[2] * r, p[1] * r + r * 0.18], [p[0] * r, p[1] * r - r * 0.12], [p[0] * r + p[2] * r, p[1] * r + r * 0.12], [p[0] * r + p[2] * r * 0.3, p[1] * r + r * 0.2]], '#f6fbff'); }); },
    palm: function (c, r) { c.lineCap = 'round'; c.strokeStyle = '#8f683d'; c.lineWidth = r * 0.24; c.beginPath(); c.moveTo(r * 0.2, r * 1); c.quadraticCurveTo(r * 0.3, r * 0.2, -r * 0.05, -r * 0.3); c.stroke(); c.strokeStyle = 'rgba(255,230,180,.35)'; c.lineWidth = r * 0.07; c.stroke(); for (var i = 0; i < 9; i++) { var a = i / 9 * 6.283 + 0.3, l = 1 - 0.22 * Math.sin(a), x1 = -r * 0.05 + Math.cos(a) * r * 1.02 * l, y1 = -r * 0.3 + Math.sin(a) * r * 0.72 * l + r * 0.12, b = A.mul([64, 150, 62], 1.05 - 0.28 * Math.cos(a - 0.8)); c.fillStyle = A.css(b); c.beginPath(); c.moveTo(-r * 0.05, -r * 0.3); c.quadraticCurveTo(-r * 0.05 + Math.cos(a - 0.35) * r * 0.75, -r * 0.42 + Math.sin(a - 0.35) * r * 0.55, x1, y1); c.quadraticCurveTo(-r * 0.05 + Math.cos(a + 0.35) * r * 0.6, -r * 0.3 + Math.sin(a + 0.35) * r * 0.45, -r * 0.05, -r * 0.3); c.fill(); c.strokeStyle = 'rgba(230,255,190,.4)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(-r * 0.05, -r * 0.3); c.lineTo(x1, y1); c.stroke(); } disc(c, -r * 0.12, -r * 0.2, r * 0.1, '#7a4a22'); disc(c, r * 0.06, -r * 0.2, r * 0.1, '#93592a'); },
    hay: function (c, r) { tube(c, -r * 0.95, -r * 0.7, r * 1.9, r * 1.45, '#e3b13f'); c.fillStyle = 'rgba(120,75,10,.28)'; var q = A.rng(8); for (var i = 0; i < 50; i++) { c.fillRect(-r * 0.95 + q() * r * 1.7, -r * 0.7 + q() * r * 1.4, 2 + q() * 3, 0.7); } oval(c, -r * 0.6, 0.02 * r, r * 0.5, r * 0.74, '#d79d2c'); c.strokeStyle = '#a8741a'; c.lineWidth = 1.1; [0.78, 0.52, 0.26].forEach(function (k) { c.beginPath(); c.ellipse(-r * 0.6, 0.02 * r, r * 0.5 * k, r * 0.74 * k, 0, 0, 6.283); c.stroke(); }); line(c, r * 0.35, -r * 0.7, r * 0.35, r * 0.74, '#f7edd0', 1); line(c, r * 0.7, -r * 0.7, r * 0.7, r * 0.74, '#f7edd0', 1); },
    pile: function (c, r) { var q = A.rng(6); poly(c, [[-r, r * 0.65], [-r * 0.55, -r * 0.2], [-r * 0.1, -r * 0.85], [r * 0.3, -r * 0.5], [r * 0.75, r * 0.05], [r, r * 0.65], [0, r * 0.9]], '#9a7244'); poly(c, [[-r, r * 0.65], [-r * 0.55, -r * 0.2], [-r * 0.1, -r * 0.85], [0.1 * r, 0], [-r * 0.2, r * 0.8]], '#c39a62'); for (var i = 0; i < 40; i++) { var a = q(), x = (q() - 0.5) * r * 1.5 * a, y = -r * 0.6 + a * r * 1.3; disc(c, x, y, 0.6 + q() * 1.4, q() > 0.5 ? 'rgba(255,235,195,.55)' : 'rgba(80,50,20,.4)'); } },
    bench: function (c, r) { [-0.8, 0.7].forEach(function (d) { rect(c, r * d, r * 0.1, r * 0.12, r * 0.5, '#434d58'); }); [[-0.55, '#b9793f'], [-0.3, '#a96b34'], [0.02, '#cf9150'], [0.2, '#bd7f42']].forEach(function (p) { A.block(c, -r, r * p[0], r * 2, r * 0.2, 1, p[1], 'matte'); }); },
    steel: function (c, r) { c.rotate(0.5); [[-0.42, 0], [0.12, 0.12]].forEach(function (p) { rect(c, -r + r * p[1], r * p[0], r * 1.9, r * 0.34, '#8f2f20'); rect(c, -r + r * p[1], r * p[0], r * 1.9, r * 0.09, '#e8765c'); rect(c, -r + r * p[1], r * p[0] + r * 0.25, r * 1.9, r * 0.09, '#c04a33'); }); },
    pipe: function (c, r) { [[-0.45, -0.15], [0.05, 0]].forEach(function (p, i) { var g = c.createLinearGradient(0, r * p[0], 0, r * (p[0] + 0.5)); g.addColorStop(0, '#8d99a5'); g.addColorStop(0.3, '#f1f5f8'); g.addColorStop(1, '#6f7b87'); rect(c, -r + r * (i ? 0.1 : 0), r * p[0], r * 1.8, r * 0.5, g); oval(c, r * (0.8 + i * 0.1), r * (p[0] + 0.25), r * 0.13, r * 0.25, '#38424d'); c.strokeStyle = '#dfe6ec'; c.lineWidth = 0.9; c.stroke(); }); },
    cart: function (c, r, col, n, v) { A.block(c, -r, -r * 0.58, r * 1.5, r * 1.16, 2, '#8b97a3', 'metal'); A.block(c, -r * 0.86, -r * 0.44, r * 0.62, r * 0.88, 2, ['#d6336c', '#3b5bdb', '#f08c00'][v]); A.block(c, -r * 0.2, -r * 0.44, r * 0.55, r * 0.4, 2, '#12a37a'); A.block(c, -r * 0.2, 0.02 * r, r * 0.55, r * 0.42, 2, '#8a5a34'); A.block(c, r * 0.52, -r * 0.5, r * 0.55, r, 3, '#f4f6f8'); rect(c, r * 0.78, -r * 0.36, r * 0.16, r * 0.72, '#39506a'); },
    balloon: function (c, r, col) { c.strokeStyle = '#5c6875'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(0, r); c.quadraticCurveTo(r * 0.35, r * 1.7, 0, r * 2.35); c.stroke(); c.save(); c.scale(0.88, 1); A.ball(c, 0, 0, r, col || '#ff5a5a'); c.restore(); poly(c, [[-1.4, r * 1.18], [1.4, r * 1.18], [0, r * 0.95]], col || '#ff5a5a'); },
    clock: function (c, r) { A.block(c, -r * 0.55, -r * 1.12, r * 0.45, r * 0.34, 1.5, '#f2a516', 'metal'); A.block(c, r * 0.1, -r * 1.12, r * 0.45, r * 0.34, 1.5, '#f2a516', 'metal'); A.ball(c, 0, 0, r, '#f7b92a', 'metal'); disc(c, 0, 0, r * 0.76, '#fffdf6'); c.fillStyle = '#4a5666'; for (var i = 0; i < 12; i++) { var a = i / 12 * 6.283; disc(c, Math.cos(a) * r * 0.6, Math.sin(a) * r * 0.6, r * 0.05, '#4a5666'); } c.lineCap = 'round'; line(c, 0, 0, 0, -r * 0.52, '#1b2a38', 1.4); line(c, 0, 0, r * 0.38, r * 0.1, '#d92f2f', 1.2); },
    snowman: function (c, r, col, n, v) { A.ball(c, 0, r * 0.38, r * 0.72, '#f7fbff', 'matte'); A.ball(c, 0, -r * 0.42, r * 0.5, '#ffffff', 'matte'); c.lineCap = 'round'; line(c, -r * 0.6, r * 0.2, -r * 1.05, -r * 0.2, '#7a5230', 1.2); line(c, r * 0.6, r * 0.2, r * 1.05, -r * 0.15, '#7a5230', 1.2); E.rr(c, -r * 0.48, -r * 0.14, r * 0.96, r * 0.2, r * 0.1); c.fillStyle = v ? '#2f7de1' : '#e03131'; c.fill(); rect(c, r * 0.12, -r * 0.05, r * 0.18, r * 0.42, v ? '#2467bd' : '#b92525'); poly(c, [[0, -r * 0.48], [r * 0.5, -r * 0.34], [0, -r * 0.28]], '#ff8a1f'); disc(c, -r * 0.16, -r * 0.54, r * 0.07, '#222'); disc(c, r * 0.16, -r * 0.54, r * 0.07, '#222'); A.block(c, -r * 0.34, -r * 1.2, r * 0.68, r * 0.42, 1.5, '#39424e', 'matte'); rect(c, -r * 0.52, -r * 0.84, r * 1.04, r * 0.12, '#2a323c'); },
    parasol: function (c, r, col, n, v) { E.rr(c, r * 0.1, r * 0.2, r * 1, r * 0.62, 2); c.fillStyle = '#f4f6f8'; c.fill(); rect(c, r * 0.2, r * 0.28, r * 0.8, r * 0.18, '#7cc4f0'); rect(c, r * 0.2, r * 0.54, r * 0.8, r * 0.18, '#7cc4f0'); tent(c, -r * 0.05, -r * 0.08, r * 0.95, 10, col || ['#ff5f56', '#2f8fe0', '#f7ae15'][v], '#fffaf0'); disc(c, -r * 0.05, -r * 0.08, r * 0.09, '#7a5230'); },
    castlesand: function (c, r) { function tw(x, y, w, h) { tube(c, x, y, w, h, '#e2b767'); for (var i = 0; i < 3; i++) rect(c, x + i * w * 0.37, y - h * 0.16, w * 0.26, h * 0.17, '#eec87e'); } tw(-r * 0.35, -r * 0.7, r * 0.7, r * 1.2); tw(-r * 0.95, -r * 0.35, r * 0.6, r * 1.15); tw(r * 0.35, -r * 0.35, r * 0.6, r * 1.15); tube(c, -r * 0.8, r * 0.15, r * 1.6, r * 0.7, '#dba955'); disc(c, 0, r * 0.62, r * 0.2, '#7a5524'); rect(c, -r * 0.2, r * 0.62, r * 0.4, r * 0.24, '#7a5524'); line(c, 0, -r * 0.8, 0, -r * 1.4, '#7a5230', 1.1); poly(c, [[0, -r * 1.4], [r * 0.5, -r * 1.22], [0, -r * 1.05]], '#e03131'); },
    stand: function (c, r, col, n, v) { var a = ['#e5405e', '#2f8fe0', '#2fa86b'][v]; tube(c, -r * 0.8, -r * 0.1, r * 1.6, r * 0.95, '#f2dfbd'); rect(c, -r * 0.68, -r * 0.05, r * 1.36, r * 0.42, '#5a4030'); [['#ffd43b', -0.45], ['#ff8787', -0.1], ['#8ce99a', 0.25], ['#ffa94d', 0.5]].forEach(function (p) { disc(c, r * p[1], r * 0.26, r * 0.13, p[0]); }); A.block(c, -r * 0.88, r * 0.34, r * 1.76, r * 0.16, 1, '#c98a4c', 'matte'); for (var i = 0; i < 6; i++) { var x = -r * 0.96 + i * r * 0.32, g = c.createLinearGradient(0, -r * 0.95, 0, 0); g.addColorStop(0, i % 2 ? '#ffffff' : A.css(A.mul(A.hex(a), 1.1))); g.addColorStop(1, i % 2 ? '#dfe3e6' : A.css(A.mul(A.hex(a), 0.78))); rect(c, x, -r * 0.92, r * 0.33, r * 0.8, g); c.fillStyle = g; c.beginPath(); c.arc(x + r * 0.16, -r * 0.13, r * 0.16, 0, Math.PI); c.fill(); } },
    gondola: function (c, r, col) { var b = col || '#ff6b6b'; line(c, 0, -r * 1.05, 0, -r * 0.6, '#6b7682', 1.6); A.block(c, -r * 0.85, -r * 0.68, r * 1.7, r * 1.45, r * 0.5, b); E.rr(c, -r * 0.6, -r * 0.4, r * 1.2, r * 0.58, 2.5); var g = c.createLinearGradient(-r, -r, r, r); g.addColorStop(0, '#eef9ff'); g.addColorStop(1, '#7fb6d8'); c.fillStyle = g; c.fill(); rect(c, -0.6, -r * 0.4, 1.2, r * 0.58, '#fff'); },
    teacup: function (c, r, col) { var b = col || '#ff6b6b'; disc(c, 0, 0.06 * r, r * 0.98, '#e8edf1'); disc(c, -0.03 * r, -0.02 * r, r * 0.88, '#ffffff'); c.strokeStyle = b; c.lineWidth = r * 0.16; c.beginPath(); c.arc(r * 0.72, 0, r * 0.22, -1.6, 1.6); c.stroke(); A.ball(c, 0, -0.04 * r, r * 0.7, b); disc(c, 0, -0.06 * r, r * 0.53, A.css(A.mul(A.hex(b), 0.45))); disc(c, 0, 0, r * 0.47, '#8a5a34'); disc(c, 0, 0.02 * r, r * 0.17, '#f4d35e'); },
    car: function (c, r, col, n) { var L = r, H = r * 0.56, b = col || '#4dabf7'; [[-0.62, -1], [0.42, -1], [-0.62, 1], [0.42, 1]].forEach(function (p) { E.rr(c, L * p[0], p[1] < 0 ? -H * 1.08 : H * 0.86, L * 0.36, H * 0.24, 1); c.fillStyle = '#1d232b'; c.fill(); }); A.block(c, -L, -H, L * 2, H * 2, r * 0.3, b); var g = c.createLinearGradient(0, -H, 0, H); g.addColorStop(0, '#9cc4df'); g.addColorStop(0.35, '#33506b'); g.addColorStop(1, '#1c2f44'); c.fillStyle = g; E.rr(c, -L * 0.62, -H * 0.76, L * 1.18, H * 1.52, r * 0.16); c.fill(); A.block(c, -L * 0.42, -H * 0.68, L * 0.68, H * 1.36, r * 0.14, b); disc(c, L * 0.92, -H * 0.62, r * 0.1, n ? '#fff6bf' : '#fffef2'); disc(c, L * 0.92, H * 0.62, r * 0.1, n ? '#fff6bf' : '#fffef2'); rect(c, -L * 0.98, -H * 0.75, r * 0.08, H * 0.36, '#e03131'); rect(c, -L * 0.98, H * 0.4, r * 0.08, H * 0.36, '#e03131'); },
    truck: function (c, r, col) { var L = r, H = r * 0.52, b = col || '#4dabf7'; [-0.8, -0.3, 0.5].forEach(function (d) { [-1, 1].forEach(function (p) { E.rr(c, L * d, p < 0 ? -H * 1.1 : H * 0.86, L * 0.3, H * 0.26, 1); c.fillStyle = '#1d232b'; c.fill(); }); }); A.block(c, L * 0.38, -H * 0.94, L * 0.62, H * 1.88, r * 0.16, b); var g = c.createLinearGradient(0, -H, 0, H); g.addColorStop(0, '#9cc4df'); g.addColorStop(1, '#1c2f44'); c.fillStyle = g; E.rr(c, L * 0.68, -H * 0.76, L * 0.17, H * 1.52, 2); c.fill(); A.block(c, -L, -H, L * 1.34, H * 2, 3, '#eef2f5', 'matte'); for (var i = 1; i < 6; i++) rect(c, -L + i * L * 0.22, -H * 0.9, 0.8, H * 1.8, 'rgba(60,80,100,.22)'); },
    tractor: function (c, r) { [-1, 1].forEach(function (d) { E.rr(c, -r * 0.95, d < 0 ? -r * 0.78 : r * 0.38, r * 0.85, r * 0.4, 3); c.fillStyle = '#23272d'; c.fill(); for (var i = 0; i < 5; i++) rect(c, -r * 0.88 + i * r * 0.16, d < 0 ? -r * 0.76 : r * 0.4, r * 0.05, r * 0.36, '#4b535d'); E.rr(c, r * 0.5, d < 0 ? -r * 0.56 : r * 0.28, r * 0.42, r * 0.28, 2); c.fillStyle = '#23272d'; c.fill(); }); A.block(c, -r * 0.2, -r * 0.3, r * 1.15, r * 0.6, 3, '#2f9e44'); A.block(c, -r * 0.8, -r * 0.4, r * 0.75, r * 0.8, 3, '#37b24d'); rect(c, -r * 0.62, -r * 0.28, r * 0.42, r * 0.56, '#9fcfe6'); rect(c, r * 0.78, -r * 0.22, r * 0.1, r * 0.44, '#f7b500'); disc(c, r * 0.3, -r * 0.12, r * 0.08, '#333'); },
    dozer: function (c, r) { [-1, 1].forEach(function (d) { var y = d < 0 ? -r * 0.72 : r * 0.42; E.rr(c, -r * 0.92, y, r * 1.6, r * 0.3, 4); c.fillStyle = '#2b3037'; c.fill(); for (var i = 0; i < 10; i++) rect(c, -r * 0.86 + i * r * 0.155, y + 1, r * 0.06, r * 0.3 - 2, '#59626d'); }); A.block(c, -r * 0.8, -r * 0.42, r * 1.4, r * 0.84, 3, '#fab005'); A.block(c, -r * 0.55, -r * 0.34, r * 0.55, r * 0.68, 3, '#ffd043'); rect(c, -r * 0.45, -r * 0.24, r * 0.35, r * 0.48, '#4b6a83'); for (var i = 0; i < 3; i++) rect(c, r * 0.12 + i * r * 0.12, -r * 0.26, r * 0.05, r * 0.52, '#7a5600'); A.block(c, r * 0.72, -r * 0.82, r * 0.28, r * 1.64, 2, '#9aa6b2', 'metal'); },
    boat: function (c, r, col) { var H = r * 0.52, b = col || '#4dabf7'; function hull(k, f) { c.fillStyle = f; c.beginPath(); c.moveTo(-r * k, -H * k); c.lineTo(r * 0.35 * k, -H * k); c.quadraticCurveTo(r * 0.95 * k, -H * 0.7 * k, r * 1.15 * k, 0); c.quadraticCurveTo(r * 0.95 * k, H * 0.7 * k, r * 0.35 * k, H * k); c.lineTo(-r * k, H * k); c.closePath(); c.fill(); } hull(1, '#ffffff'); hull(0.92, b); c.save(); hull(0.78, '#e2b57c'); c.clip(); c.fillStyle = 'rgba(110,65,20,.35)'; for (var i = -4; i < 5; i++) c.fillRect(-r, i * H * 0.22, r * 2, 0.7); c.restore(); A.block(c, -r * 0.4, -H * 0.55, r * 0.75, H * 1.1, 3, '#f7f9fb'); rect(c, r * 0.12, -H * 0.42, r * 0.14, H * 0.84, '#3b5d78'); A.block(c, -r * 1.1, -H * 0.22, r * 0.26, H * 0.44, 2, '#39424e', 'matte'); },
    plane: function (c, r) { function wing(d) { var g = c.createLinearGradient(0, 0, 0, d * r * 0.95); g.addColorStop(0, '#dfe6ec'); g.addColorStop(1, d < 0 ? '#ffffff' : '#c2ccd6'); poly(c, [[r * 0.28, d * r * 0.1], [-r * 0.2, d * r * 0.98], [-r * 0.42, d * r * 0.98], [-r * 0.22, d * r * 0.1]], g); poly(c, [[-r * 0.72, d * r * 0.08], [-r * 0.92, d * r * 0.4], [-r * 1.02, d * r * 0.4], [-r * 0.95, d * r * 0.08]], g); A.block(c, -r * 0.08, d * r * 0.42 - r * 0.06, r * 0.32, r * 0.13, 2, '#8d99a5', 'metal'); } wing(-1); wing(1); var g = c.createLinearGradient(0, -r * 0.18, 0, r * 0.18); g.addColorStop(0, '#ffffff'); g.addColorStop(0.55, '#eef2f5'); g.addColorStop(1, '#a9b5c1'); c.fillStyle = g; c.beginPath(); c.moveTo(-r, -r * 0.05); c.quadraticCurveTo(-r * 0.7, -r * 0.17, -r * 0.3, -r * 0.17); c.lineTo(r * 0.65, -r * 0.17); c.quadraticCurveTo(r * 1.02, -r * 0.12, r * 1.04, 0); c.quadraticCurveTo(r * 1.02, r * 0.12, r * 0.65, r * 0.17); c.lineTo(-r * 0.3, r * 0.17); c.quadraticCurveTo(-r * 0.7, r * 0.17, -r, r * 0.05); c.closePath(); c.fill(); rect(c, -r * 0.85, -r * 0.035, r * 1.5, r * 0.07, '#2f6fd0'); poly(c, [[r * 0.78, -r * 0.1], [r * 0.9, -r * 0.08], [r * 0.9, r * 0.08], [r * 0.78, r * 0.1]], '#24384c'); rect(c, -r * 1.02, -r * 0.03, r * 0.34, r * 0.06, '#e03131'); for (var i = 0; i < 9; i++) { disc(c, -r * 0.45 + i * r * 0.12, -r * 0.115, r * 0.02, '#5b7389'); disc(c, -r * 0.45 + i * r * 0.12, r * 0.115, r * 0.02, '#5b7389'); } },
    house: function (c, r, col, n, v) { A.house(c, 0, r * 0.86, r * 1.72, n ? A.css2(ROOFS[v], 0.86) : ROOFS[v], n ? '#b9c0d2' : ['#f3e6cf', '#eef1f4', '#f7ecd2', '#efe2d6'][v], { lit: n }); },
    cabin: function (c, r) { A.house(c, 0, r * 0.86, r * 1.72, '#8c5a34', '#9b6a40', { lit: 1 }); snowOn(c, [[-r * 0.64, -r * 0.58], [r * 0.64, -r * 0.58], [r * 0.9, -r * 0.1], [r * 0.6, -r * 0.16], [r * 0.3, -r * 0.05], [-r * 0.1, -r * 0.16], [-r * 0.5, -r * 0.05], [-r * 0.9, -r * 0.1]]); },
    office: function (c, r, col, n, v) { building(c, r, r * 1.45, -r * 0.92, r * 0.42, r * 0.86, ['#b9c0c8', '#8fa2b4', '#c3a996'][v], '#5f9ac4', [4, 4], n); A.block(c, -r * 0.45, -r * 0.8, r * 0.4, r * 0.24, 2, '#dfe5ea', 'metal'); rect(c, -r * 0.12, r * 0.62, r * 0.24, r * 0.24, '#3b4d5e'); },
    lodge: function (c, r) { var g = c.createLinearGradient(-r, 0, r, 0); g.addColorStop(0, '#a87447'); g.addColorStop(1, '#7a4e2a'); rect(c, -r * 0.84, -r * 0.15, r * 1.68, r * 0.98, g); for (var i = 0; i < 7; i++) rect(c, -r * 0.84, -r * 0.05 + i * r * 0.13, r * 1.68, 1.2, 'rgba(50,25,8,.35)'); A.block(c, r * 0.36, -r * 1.02, r * 0.22, r * 0.4, 2, '#8d8078', 'matte'); [-0.62, -0.18, 0.3].forEach(function (d) { rect(c, r * d - 1.4, r * 0.08 - 1.4, r * 0.3 + 2.8, r * 0.28 + 2.8, '#f4ead9'); rect(c, r * d, r * 0.08, r * 0.3, r * 0.28, '#ffd970'); rect(c, r * d + r * 0.14, r * 0.08, 1.3, r * 0.28, '#f4ead9'); }); rect(c, -r * 0.12, r * 0.45, r * 0.26, r * 0.38, '#4f2f18'); poly(c, [[-r * 0.62, -r * 0.85], [r * 0.62, -r * 0.85], [r * 1.02, -r * 0.08], [-r * 1.02, -r * 0.08]], '#6b4326'); snowOn(c, [[-r * 0.62, -r * 0.88], [r * 0.62, -r * 0.88], [r * 0.98, -r * 0.16], [r * 0.7, -r * 0.2], [r * 0.4, -r * 0.1], [0, -r * 0.2], [-r * 0.4, -r * 0.1], [-r * 0.7, -r * 0.2], [-r * 0.98, -r * 0.16]]); },
    barn: function (c, r) { var g = c.createLinearGradient(-r, 0, r, 0); g.addColorStop(0, '#d94436'); g.addColorStop(1, '#9c2a20'); c.fillStyle = g; c.beginPath(); c.moveTo(-r * 0.8, r * 0.84); c.lineTo(-r * 0.8, -r * 0.1); c.lineTo(-r * 0.46, -r * 0.6); c.lineTo(0, -r * 0.84); c.lineTo(r * 0.46, -r * 0.6); c.lineTo(r * 0.8, -r * 0.1); c.lineTo(r * 0.8, r * 0.84); c.closePath(); c.fill(); for (var i = 1; i < 12; i++) rect(c, -r * 0.8 + i * r * 0.133, -r * 0.1, 0.9, r * 0.94, 'rgba(70,10,5,.28)'); c.strokeStyle = '#7d8791'; c.lineWidth = r * 0.17; c.lineJoin = 'round'; c.beginPath(); c.moveTo(-r * 0.92, 0); c.lineTo(-r * 0.5, -r * 0.62); c.lineTo(0, -r * 0.9); c.lineTo(r * 0.5, -r * 0.62); c.lineTo(r * 0.92, 0); c.stroke(); c.strokeStyle = '#b9c2ca'; c.lineWidth = r * 0.07; c.beginPath(); c.moveTo(-r * 0.94, -r * 0.04); c.lineTo(-r * 0.52, -r * 0.66); c.lineTo(0, -r * 0.94); c.stroke(); rect(c, -r * 0.36, r * 0.08, r * 0.72, r * 0.76, '#b43527'); c.strokeStyle = '#fbf6ec'; c.lineWidth = r * 0.075; c.strokeRect(-r * 0.36, r * 0.08, r * 0.72, r * 0.76); c.beginPath(); c.moveTo(-r * 0.36, r * 0.08); c.lineTo(r * 0.36, r * 0.84); c.moveTo(r * 0.36, r * 0.08); c.lineTo(-r * 0.36, r * 0.84); c.stroke(); rect(c, -r * 0.15, -r * 0.48, r * 0.3, r * 0.28, '#3b2018'); c.strokeRect(-r * 0.15, -r * 0.48, r * 0.3, r * 0.28); },
    silo: function (c, r) { tube(c, -r * 0.62, -r * 0.5, r * 1.24, r * 1.25, '#c9d2da'); oval(c, 0, r * 0.75, r * 0.62, r * 0.2, '#8f9ba7'); for (var i = 0; i < 6; i++) { c.strokeStyle = 'rgba(70,85,100,.35)'; c.lineWidth = 1.1; c.beginPath(); c.ellipse(0, -r * 0.4 + i * r * 0.21, r * 0.62, r * 0.17, 0, 0, Math.PI); c.stroke(); } c.save(); c.translate(0, -r * 0.5); c.scale(1, 0.72); A.ball(c, 0, 0, r * 0.64, '#d8543f', 'gloss'); c.restore(); line(c, r * 0.2, -r * 0.35, r * 0.2, r * 0.85, '#7c8894', 1.4); },
    turret: function (c, r) { tube(c, -r * 0.6, -r * 0.3, r * 1.2, r * 1.1, '#b9b4a8'); oval(c, 0, r * 0.8, r * 0.6, r * 0.18, '#8f8a7f'); stones(c, -r * 0.6, -r * 0.2, r * 1.2, r); for (var i = 0; i < 5; i++) A.block(c, -r * 0.74 + i * r * 0.31, -r * 0.5, r * 0.22, r * 0.28, 1, '#c9c4b8', 'matte'); cone(c, 0, -r * 0.42, r * 0.66, r * 0.8, '#d2402f'); rect(c, -r * 0.1, r * 0.1, r * 0.2, r * 0.34, '#3b3a3a'); },
    wallseg: function (c, r) { rect(c, -r, -r * 0.42, r * 2, r * 0.84, '#8f8a7f'); rect(c, -r, -r * 0.42, r * 2, r * 0.6, '#bdb8ab'); stones(c, -r, -r * 0.4, r * 2, r * 0.55); for (var i = 0; i < 5; i++) A.block(c, -r + i * r * 0.44, -r * 0.62, r * 0.27, r * 0.3, 1, '#cfcabd', 'matte'); },
    lifeguard: function (c, r) { [-0.55, 0.42].forEach(function (d) { rect(c, r * d, 0, r * 0.14, r * 0.9, '#b98a55'); }); line(c, -r * 0.5, r * 0.85, r * 0.5, r * 0.15, '#a3763f', 2); line(c, r * 0.5, r * 0.85, -r * 0.5, r * 0.15, '#a3763f', 2); A.block(c, -r * 0.8, -r * 0.12, r * 1.6, r * 0.24, 2, '#d8a266', 'matte'); tube(c, -r * 0.56, -r * 0.62, r * 1.12, r * 0.55, '#fdfdfb'); rect(c, -r * 0.4, -r * 0.52, r * 0.8, r * 0.26, '#5aa5cf'); rect(c, -r * 0.56, -r * 0.2, r * 1.12, r * 0.1, '#e03131'); poly(c, [[-r * 0.5, -r], [r * 0.5, -r], [r * 0.78, -r * 0.6], [-r * 0.78, -r * 0.6]], '#e03e36'); poly(c, [[-r * 0.15, -r], [r * 0.15, -r], [r * 0.24, -r * 0.6], [-r * 0.24, -r * 0.6]], '#fff'); c.strokeStyle = '#fff'; c.lineWidth = r * 0.12; c.beginPath(); c.arc(r * 0.46, r * 0.36, r * 0.16, 0, 6.283); c.stroke(); c.strokeStyle = '#e03131'; c.setLineDash([r * 0.12, r * 0.13]); c.stroke(); c.setLineDash([]); },
    ctower: function (c, r) { tube(c, -r * 0.28, -r * 0.3, r * 0.56, r * 1.2, '#d5dce2'); oval(c, 0, r * 0.88, r * 0.42, r * 0.13, '#aab4be'); poly(c, [[-r * 0.72, -r * 0.62], [r * 0.72, -r * 0.62], [r * 0.5, -r * 0.18], [-r * 0.5, -r * 0.18]], '#33536e'); for (var i = 0; i < 6; i++) poly(c, [[-r * 0.66 + i * r * 0.225, -r * 0.58], [-r * 0.5 + i * r * 0.225, -r * 0.58], [-r * 0.42 + i * r * 0.17, -r * 0.24], [-r * 0.52 + i * r * 0.17, -r * 0.24]], i < 3 ? '#a9dbf5' : '#6fb0d6'); A.block(c, -r * 0.76, -r * 0.76, r * 1.52, r * 0.17, 2, '#eef2f5'); rect(c, -r * 0.5, -r * 0.2, r, r * 0.08, '#c3ccd5'); line(c, 0, -r * 0.76, 0, -r * 1.12, '#8391a0', 1.8); },
    frame: function (c, r) { [[-0.8, -0.8], [0, -0.8], [0.68, -0.8]].forEach(function (p) { rect(c, r * p[0], r * p[1], r * 0.12, r * 1.65, '#8a4a34'); rect(c, r * p[0], r * p[1], r * 0.045, r * 1.65, '#d98767'); }); [-0.8, -0.28, 0.24, 0.72].forEach(function (y) { rect(c, -r * 0.84, r * y, r * 1.68, r * 0.13, '#a3553b'); rect(c, -r * 0.84, r * y, r * 1.68, r * 0.045, '#eba184'); }); rect(c, -r * 0.68, -r * 0.2, r * 0.68, r * 0.1, '#e6b566'); line(c, -r * 0.7, r * 0.26, -0.02 * r, r * 0.74, '#7e8a96', 1.6); line(c, r * 0.7, -r * 0.66, r * 0.1, -r * 0.24, '#7e8a96', 1.6); rect(c, r * 0.12, r * 0.38, r * 0.54, r * 0.36, '#c9a878'); },
    crane: function (c, r) { A.block(c, -r * 0.5, r * 0.1, r, r * 0.62, 3, '#b5ada0', 'matte'); lattice(c, -r * 0.2, -r * 0.05, r * 0.4, r * 0.4, '#f7a40e'); lattice(c, -r * 0.2, r * 0.28, r * 0.4, r * 0.3, '#f7a40e'); },
    carousel: function (c, r) { disc(c, 0, r * 0.12, r * 0.96, '#b9793f'); disc(c, 0, r * 0.06, r * 0.96, '#f4d9a8'); c.strokeStyle = '#d6336c'; c.lineWidth = 2; c.stroke(); },
    wheel: function (c, r) { line(c, 0, 0, -r * 0.6, r * 1.05, '#8592a0', r * 0.13); line(c, 0, 0, r * 0.6, r * 1.05, '#6b7886', r * 0.13); A.ball(c, 0, 0, r * 0.5, '#e5407a'); disc(c, 0, 0, r * 0.3, '#fffaf2'); E.drawStar(c, 0, 0, r * 0.22, '#ffd43b'); },
    tower: function (c, r, col, n) { building(c, r, r * 1.5, -r * 1.02, r * 0.34, r * 0.88, n ? '#5d6fa8' : '#d8e2ec', n ? '#2c3f7a' : '#4f8fd0', [5, 7], n); A.block(c, -r * 0.5, -r * 0.94, r * 0.36, r * 0.2, 2, '#cfd8e0', 'metal'); A.block(c, r * 0.1, -r * 0.96, r * 0.28, r * 0.22, 2, '#b9c4ce', 'metal'); rect(c, -r * 0.2, r * 0.7, r * 0.4, r * 0.18, '#2c3e50'); },
    sky: function (c, r, col, n) { building(c, r, r * 1.5, -r * 0.62, r * 0.12, r * 0.92, '#8fa6bd', '#2f76b8', [7, 9], false); building(c, r, r * 1.2, -r * 1.12, r * 0.44, -r * 0.5, '#a9bdd1', '#3b86c8', [6, 1], false); disc(c, 0, -r * 0.9, r * 0.17, '#4f5b67'); c.strokeStyle = '#ffd43b'; c.lineWidth = 1.6; c.stroke(); c.font = '900 ' + r * 0.22 + 'px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.fillText('H', 0, -r * 0.89); poly(c, [[-r * 0.75, -r * 0.5], [-r * 0.3, -r * 0.5], [-r * 0.75, r * 0.5]], 'rgba(255,255,255,.18)'); rect(c, -r * 0.24, r * 0.76, r * 0.48, r * 0.16, '#213141'); },
    terminal: function (c, r) { building(c, r, r * 1.7, -r * 0.7, r * 0.72, r * 0.72, '#e3e9ee', '#57a3d6', [8, 2], false); for (var i = 0; i < 3; i++) { A.block(c, -r * 0.7 + i * r * 0.5, -r * 0.55, r * 0.36, r * 0.4, 4, '#7cb4d8', 'glass'); } rect(c, -r * 0.85, r * 0.02, r * 1.7, r * 0.09, '#2f6fd0'); rect(c, -r * 0.2, r * 0.5, r * 0.4, r * 0.22, '#25394c'); },
    castle: function (c, r) { function tw(x, y, w, h, col) { tube(c, x - w / 2, y - h, w, h, '#d3ccbd'); stones(c, x - w / 2, y - h, w, h); for (var i = 0; i < 4; i++) rect(c, x - w * 0.58 + i * w * 0.32, y - h - w * 0.16, w * 0.2, w * 0.2, '#e2dccf'); cone(c, x, y - h - w * 0.08, w * 0.56, w * 1.05, col); rect(c, x - w * 0.09, y - h * 0.66, w * 0.18, w * 0.34, '#3d3a42'); }
      tw(-r * 0.6, r * 0.25, r * 0.36, r * 0.8, '#3f63d8'); tw(r * 0.6, r * 0.25, r * 0.36, r * 0.8, '#3f63d8'); rect(c, -r * 0.42, -r * 0.42, r * 0.84, r * 0.9, '#cfc8b8'); stones(c, -r * 0.42, -r * 0.42, r * 0.84, r * 0.9); tw(0, r * 0.1, r * 0.46, r * 0.75, '#d2402f'); tube(c, -r * 0.72, r * 0.2, r * 1.44, r * 0.6, '#c6bfae'); stones(c, -r * 0.72, r * 0.2, r * 1.44, r * 0.6); for (var i = 0; i < 9; i++) A.block(c, -r * 0.74 + i * r * 0.168, r * 0.08, r * 0.11, r * 0.15, 1, '#ddd7c9', 'matte'); tw(-r * 0.74, r * 0.88, r * 0.34, r * 0.72, '#3f63d8'); tw(r * 0.74, r * 0.88, r * 0.34, r * 0.72, '#3f63d8'); c.fillStyle = '#5a3a20'; c.beginPath(); c.arc(0, r * 0.5, r * 0.17, Math.PI, 0); c.lineTo(r * 0.17, r * 0.8); c.lineTo(-r * 0.17, r * 0.8); c.closePath(); c.fill(); c.strokeStyle = '#8f897b'; c.lineWidth = 2; c.stroke(); line(c, 0, -r * 1.12, 0, -r * 1.42, '#6b6255', 1.4); poly(c, [[0, -r * 1.42], [r * 0.26, -r * 1.33], [0, -r * 1.24]], '#ffd43b'); }
  };
  function stones(c, x, y, w, h) { var q = A.rng(Math.round(w * 13 + h * 7)), n = Math.round(w * h / 22); for (var i = 0; i < n; i++) { c.fillStyle = q() > 0.5 ? 'rgba(255,252,240,.3)' : 'rgba(70,65,55,.22)'; c.fillRect(x + q() * (w - 4), y + q() * (h - 3), 2.5 + q() * 2.5, 1.7); } }

  /* ---- 動かない地面を、ステージごとに1枚の絵にしておく ---- */
  // 地面は、ほぼ無地。ものが全部この上にのるので、もようと道の線はごくうすくする（2026-12-22 見やすさ直し）
  //   g=地面 r=道 e=道のふち d=道の線の濃さ。白いものが多い牧場だけ中くらいの緑、夜は明るめの紺
  var LAND = {
    town: { k: 'grass', g: '#d3e4b6', r: '#bac2c8', e: '#d2dbc6', d: 0.5 }, farm: { k: 'grass', g: '#93b56c' }, beach: { k: 'sand', g: '#f6e6c3' },
    night: { k: 'grass', g: '#3a4e84', r: '#293762', e: '#4a5f96', d: 0.3 }, park: { k: 'grass', g: '#d2e6b4', r: '#efe4c8', e: '#e0d2ac' }, snow: { k: 'snow', g: '#edf3f9', r: '#cfdbe8', e: '#f8fbfe', d: 0.6 },
    site: { k: 'dirt', g: '#e3d0ab', r: '#cdb68c', e: '#d6c19a', d: 0.4 }, airport: { k: 'grass', g: '#cfe0b4', r: '#a3adb7', e: '#c6cfcf', d: 0.7 }, castle: { k: 'grass', g: '#d1e2b2', r: '#e9dec2', e: '#d6c8a4' }, metro: { k: 'concrete', g: '#dde2e6', r: '#b0b9c2', e: '#eaeef0', d: 0.6 }
  };
  function paintGround(s, th, W, H) {
    var N = LAND[th.lay]; return A.layer(W, H, function (c) {
      var i, r = A.rng(th.lay.length * 7 + 3);
      // 無地の上に、素材の質感をうすく重ねる
      function plain(kind, col, x, y, w, h, k) { rect(c, x, y, w, h, col); c.globalAlpha = k === undefined ? 0.2 : k; A.fill(c, kind, col, x, y, w, h); c.globalAlpha = 1; }
      function road(x, y, w, h, kind, col, edge) { rect(c, x - 3, y - 3, w + 6, h + 6, edge); plain(kind, col, x, y, w, h); rect(c, x, y, w, 1.5, 'rgba(20,35,60,.1)'); }
      plain(N.k, N.g, 0, 0, W, H); A.mottle(c, 0, 0, W, H, 9, th.night ? 0.1 : 0.07, 130);
      var sun = c.createLinearGradient(0, TOP, W, BOT); sun.addColorStop(0, 'rgba(255,250,215,' + (th.night ? 0 : 0.3) + ')'); sun.addColorStop(0.5, 'rgba(255,250,215,0)'); sun.addColorStop(1, 'rgba(40,80,120,.1)');
      if (th.lay === 'farm') { // 畑のうねと柵は、色を少し変えるだけ
        for (i = 0; i < 12; i++) rect(c, 0, TOP + i * 52, W, 26, 'rgba(255,255,210,.05)');
        [[150, 330, 120, 70], [170, 610, 150, 60]].forEach(function (p) { E.rr(c, p[0], p[1], p[2], p[3], 10); c.fillStyle = 'rgba(150,130,70,.34)'; c.fill(); for (var j = 8; j < p[3] - 4; j += 12) rect(c, p[0] + 6, p[1] + j, p[2] - 12, 3, 'rgba(255,250,200,.09)'); });
        c.strokeStyle = 'rgba(88,70,36,.4)'; c.lineWidth = 2; c.strokeRect(7, TOP + 7, W - 14, BOT - TOP - 14); for (i = 0; i <= 16; i++) { rect(c, 7 + i * 25.4 - 1.5, TOP + 3, 3, 8, 'rgba(88,70,36,.4)'); rect(c, 7 + i * 25.4 - 1.5, BOT - 11, 3, 8, 'rgba(88,70,36,.4)'); }
      }
      if (th.lay === 'beach') { var sg = c.createLinearGradient(0, TOP, 0, s.sea); sg.addColorStop(0, '#3f9ed0'); sg.addColorStop(0.7, '#66bfdc'); sg.addColorStop(1, '#a8e2e4'); c.fillStyle = sg; c.fillRect(0, 0, W, s.sea); c.globalAlpha = 0.12; A.fill(c, 'water', '#66bfdc', 0, 0, W, s.sea - 20); c.globalAlpha = 1; sg = c.createLinearGradient(0, s.sea, 0, s.sea + 26); sg.addColorStop(0, 'rgba(170,130,80,.34)'); sg.addColorStop(1, 'rgba(170,130,80,0)'); c.fillStyle = sg; c.fillRect(0, s.sea, W, 26); }
      if (th.lay === 'park') { road(W / 2 - 16, TOP, 32, BOT - TOP, 'cobble', N.r, N.e); road(0, 400, W, 32, 'cobble', N.r, N.e); plain('cobble', N.r, W / 2 - 16, 390, 32, 50); }
      if (th.lay === 'site') for (i = 0; i < 3; i++) rect(c, 46 + i * 140, TOP + 70, 16, BOT - TOP - 70, 'rgba(120,85,40,.07)');
      if (th.lay === 'airport') {
        plain('concrete', '#e2e6e9', 0, 360, 372, BOT - 360); c.fillStyle = 'rgba(60,75,90,.07)'; for (i = 1; i < 6; i++) { c.fillRect(i * 62, 360, 1.2, BOT - 360); c.fillRect(0, 360 + i * 62, 372, 1.2); }
        road(0, s.runway - 34, W, 68, 'asphalt', '#97a2ad', '#bccaa8'); road(372, TOP, 36, BOT - TOP, 'asphalt', '#a9b3bc', '#c9d1d0'); for (var rx = 0; rx < W; rx += 40) rect(c, rx, s.runway - 1.5, 22, 3, 'rgba(255,255,255,.4)'); rect(c, 0, s.runway - 31, W, 1.5, 'rgba(255,226,120,.6)'); rect(c, 0, s.runway + 29, W, 1.5, 'rgba(255,226,120,.6)');
        plain('asphalt', '#bfc7ce', 0, TOP + 10, 360, 150); for (var pl = 0; pl < 10; pl++) { rect(c, 10 + pl * 40, TOP + 10, 1.5, 56, 'rgba(255,255,255,.5)'); rect(c, 10 + pl * 40, TOP + 104, 1.5, 56, 'rgba(255,255,255,.5)'); }
      }
      if (th.lay === 'castle') { road(196, TOP, 28, 208, 'cobble', N.r, N.e); road(196, 500, 28, BOT - 500, 'cobble', N.r, N.e); }
      s.deco.forEach(function (d) { if (d.t !== 'moat') return; function ring(rad, w, col) { c.lineWidth = w; c.strokeStyle = col; c.beginPath(); c.arc(d.x, d.y, rad, 0, 6.283); c.stroke(); } disc(c, d.x, d.y, d.r, '#ebe2cb'); c.save(); c.beginPath(); c.arc(d.x, d.y, d.r - 11, 0, 6.283); c.clip(); c.globalAlpha = 0.14; A.fill(c, 'cobble', '#e4d9bd', d.x - d.r, d.y - d.r, d.r * 2, d.r * 2); c.restore(); ring(d.r, 27, '#cdbf9b'); ring(d.r, 22, '#84c3df'); ring(d.r + 9, 3, 'rgba(30,80,120,.16)'); c.save(); c.translate(d.x - 15, d.y + d.r - 16); rect(c, 0, 0, 30, 32, '#cfa774'); for (i = 1; i < 5; i++) rect(c, 0, i * 6.4, 30, 1, 'rgba(90,55,20,.22)'); c.restore(); });
      // 道路：線はうすく。走る車のほうがはっきり見えるように
      var rk = th.lay === 'snow' ? 'snow' : th.lay === 'site' ? 'dirt' : 'asphalt', dash = th.night ? 'rgba(255,220,130,' + N.d + ')' : 'rgba(255,255,255,' + N.d + ')';
      s.roadsX.forEach(function (x) { rect(c, x - 17, TOP, 34, BOT - TOP, N.e); }); s.roadsY.forEach(function (y) { rect(c, 0, y - 17, W, 34, N.e); }); s.roadsX.forEach(function (x) { plain(rk, N.r, x - 14, TOP, 28, BOT - TOP); }); s.roadsY.forEach(function (y) { plain(rk, N.r, 0, y - 14, W, 28); });
      s.roadsY.forEach(function (y) { for (var x = 0; x < W; x += 26) if (!s.roadsX.some(function (q) { return x + 13 > q - 16 && x < q + 16; })) rect(c, x, y - 0.8, 13, 1.6, dash); });
      s.roadsX.forEach(function (x) { for (var y = TOP; y < BOT; y += 26) if (!s.roadsY.some(function (q) { return y + 13 > q - 16 && y < q + 16; })) rect(c, x - 0.8, y, 1.6, 13, dash); });
      c.fillStyle = sun; c.fillRect(0, 0, W, H); // 左上から日がさす
      if (th.night) for (i = 0; i < 9; i++) A.glow(c, 30 + (i % 3) * 180, 280 + Math.floor(i / 3) * 160, 70, '#7f9be8', 0.16); // 街灯のあかり（うっすら）
    });
  }

  E.run({
    look: { hud: 'light' },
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
    // ものの絵（中心・半径）。形は1回だけ描いて使い回す。v は同じ種類の中の色ちがい
    drawKind: function (c, k, x, y, r, rot, col, night, v) {
      var top = TOPVIEW[k], big = kr(k), key, sp, sc = r / big, low = k === 'balloon' || k === 'boat';
      v = v === undefined ? Math.floor(Math.abs(x)) : v; v = v % (VAR[k] || 1); key = 'hole' + k + (col || '') + (night ? 'n' : '') + v;
      if (k === 'boat') A.stamp(c, A.spr('holewake', big * 4.4, big * 1.6, function (g) { poly(g, [[-big * 0.8, -big * 0.4], [-big * 2.1, -big * 0.72], [-big * 1.7, 0], [-big * 2.1, big * 0.72], [-big * 0.8, big * 0.4]], 'rgba(255,255,255,.45)'); }), x, y, sc, rot || 0);
      // 影：背の高いものほど長く、右下へ
      var h = TALL[k] || 0; function shade(g, x, y, r) { A.soft(g, x + r * (low ? 0.5 : 0.2 + h * 0.25), y + r * (low ? 0.9 : 0.34 + h * 0.2), r * (1.2 + h * 0.25), r * (1 + h * 0.05), night ? 0.5 : 0.34); }
      if (top) shade(c, x, y, r); // 回るものの影は別に描く。回らないものは絵に入れておく
      if (k === 'bomb') { // 危ない物＝赤い光と赤いふち。ほかのものには赤いふちを使わない
        A.glow(c, x, y, r * 2.5, '#ff2a2a', 0.9); E.drawBomb(c, x, y + r * 0.1, r * 0.86, E.t);
        return A.stamp(c, A.spr('holebombrim', big * 2.6, big * 2.6, function (g) { g.lineWidth = 4.4; g.strokeStyle = '#7a0010'; g.beginPath(); g.arc(0, big * 0.1, big * 0.9, 0, 6.283); g.stroke(); g.lineWidth = 2.8; g.strokeStyle = '#ff2b36'; g.stroke(); }), x, y, sc);
      }
      if (k === 'clock') { var pu = 0.5 + 0.5 * Math.sin(E.t * 4); A.glow(c, x, y, r * 2.6, '#00c98d', 0.95); A.stamp(c, A.spr('holeclockring', big * 3.4, big * 3.4, function (g) { disc(g, 0, 0, big * 1.42, 'rgba(255,255,255,.8)'); g.lineWidth = 2.4; g.strokeStyle = '#009a6c'; g.beginPath(); g.arc(0, 0, big * 1.42, 0, 6.283); g.stroke(); }), x, y, sc * (0.96 + 0.08 * pu)); } // 取る物＝緑の輪
      // 形だけを描いてふちどりし（昼は濃い紺、夜は月明かりの水色）、その下に影をしく
      var sw = big * (h ? 3.7 : 3.2), shh = big * (low ? 5 : big < 8 ? 4.2 : h ? 3.2 : 3);
      sp = A.spr(key, sw, shh, function (g) {
        if (!top && k !== 'clock') shade(g, 0, 0, big);
        var w = big > 26 ? 1.5 : big > 11 ? 1.3 : big > 8 ? 1.1 : 0.9, z = big > 11 ? 1 - w / big : 0.97, sh = A.shadow, L = A.layer(sw, shh, function (q) { q.translate(sw / 2, shh / 2); q.scale(z, z); A.shadow = function () {}; try { PAINT[k](q, big, INK[col] || col, night, v, col); } finally { A.shadow = sh; } });
        L = A.rim(L, night ? '#c9dcff' : '#1b2638', w); g.drawImage(L, -L.lw / 2, -L.lh / 2, L.lw, L.lh);
      });
      if (night && (k === 'car' || k === 'truck')) A.stamp(c, A.spr('holebeam', 80, 48, function (g) { var hl = g.createLinearGradient(-38, 0, 38, 0); hl.addColorStop(0, 'rgba(255,236,160,.5)'); hl.addColorStop(1, 'rgba(255,236,160,0)'); poly(g, [[-38, -7], [38, -21], [38, 21], [-38, 7]], hl); }), x + Math.cos(rot || 0) * r * 2, y + Math.sin(rot || 0) * r * 2, r / 38, rot || 0);
      A.stamp(c, sp, x, y, sc, top ? (rot || 0) + (k === 'wallseg' ? Math.PI / 2 : 0) : 0);
      // 動く部分だけ、上から毎回描く
      if (k === 'crane') { A.soft(c, x + r * 0.2, y + r * 0.3, r * 0.6, r * 0.5, 0.25); A.stamp(c, rimSpr('holejib', big * 3.4, big, function (g) { lattice(g, -big * 0.5, -big * 0.13, big * 1.95, big * 0.26, '#ffb51f'); A.block(g, -big * 0.62, -big * 0.22, big * 0.3, big * 0.44, 2, '#6b7580', 'metal'); A.block(g, -big * 0.16, -big * 0.17, big * 0.34, big * 0.34, 3, '#f5f7f9', 'gloss'); g.fillStyle = '#39495a'; g.fillRect(big * 1.18, -big * 0.05, big * 0.1, big * 0.1); }), x, y, sc, E.t * 0.3 + x); }
      else if (k === 'carousel') { A.stamp(c, rimSpr('holetent', big * 2.2, big * 2.2, function (g) { tent(g, 0, 0, big * 0.9, 12, '#e5405e', '#fff8ec'); }), x, y - r * 0.12, sc, E.t * 0.9); c.fillStyle = '#ffd43b'; c.beginPath(); c.arc(x, y - r * 0.14, r * 0.12, 0, 6.283); c.fill(); }
      else if (k === 'sky' || k === 'ctower') { var on = Math.sin(E.t * (k === 'sky' ? 4 : 5)) > 0; [k === 'sky' ? [-0.6, -0.86] : [0, -1.12], k === 'sky' ? [0.6, -0.86] : [0, -1.12]].forEach(function (p) { if (on) A.glow(c, x + p[0] * r, y + p[1] * r, 12, '#ff4d4d', 0.9); c.fillStyle = on ? '#ff8080' : '#7a2323'; c.beginPath(); c.arc(x + p[0] * r, y + p[1] * r, 2.2, 0, 6.283); c.fill(); }); }
    },
    drawObj: function (c, o, sc) {
      var s = this, x = o.x, y = o.y, rot = o.rot;
      if (o.inT > 0 && s.hr) { // 穴に引っぱられて、ぐらぐら傾く
        var hr2 = s.HR || s.hr, need = (0.02 + 1.0 * Math.pow(o.r / hr2, 3)) * (s.perk >= 2 ? 0.6 : 1), k = Math.min(1, o.inT / need), ang = Math.atan2(s.hy - o.y, s.hx - o.x);
        x += Math.cos(ang) * k * o.r * 0.3 + Math.sin(E.t * 50) * k * 1.5; y += Math.sin(ang) * k * o.r * 0.3; sc = (sc || 1) * (1 - k * 0.15);
      }
      if (o.wob > 0) x += Math.sin(E.t * 50) * 1.5;
      this.drawKind(c, o.kind, x, y, o.r * (sc || 1), rot, o.col, s.th && s.th.night, Math.floor(o.ph * 7));
    },
    draw: function (c, E) {
      var s = this, W = E.W, i;
      if (!s.objs) { if (!s.gTitle) s.gTitle = A.layer(W, E.H, function (g) { A.fill(g, 'grass', '#a9cf82', 0, 0, W, E.H); A.mottle(g, 0, 0, W, E.H, 9, 0.1, 130); }, 1); A.put(c, s.gTitle, 0, 0); return; }
      var th = s.th; if (s.gFor !== th) { s.gFor = th; s.ground = paintGround(s, th, W, E.H); }
      A.put(c, s.ground, 0, 0);
      if (th.lay === 'beach') { // 波：光るすじと、よせてはかえす波打ちぎわ
        c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = 1.4; c.lineCap = 'round'; for (i = 0; i < 6; i++) { var wx = ((i * 67 + E.t * 14) % (W + 60)) - 30, wy = TOP + 16 + (i % 5) * 27; c.beginPath(); c.moveTo(wx, wy); c.quadraticCurveTo(wx + 7, wy - 4, wx + 14, wy); c.quadraticCurveTo(wx + 21, wy - 4, wx + 28, wy); c.stroke(); } c.lineCap = 'butt';
        for (i = 0; i < 2; i++) { var wv = Math.sin(E.t * 1.3 - i * 0.9) * 4 + i * 7; c.fillStyle = i ? 'rgba(255,255,255,.4)' : 'rgba(255,255,255,.85)'; c.beginPath(); c.moveTo(0, s.sea + wv - 4); for (var fx = 0; fx <= W; fx += 14) c.lineTo(fx, s.sea + wv + Math.sin(fx * 0.06 + i * 2 + E.t * 0.7) * 3); for (fx = W; fx >= 0; fx -= 14) c.lineTo(fx, s.sea + wv - 4 + Math.sin(fx * 0.05 + i + E.t * 0.5) * 3); c.closePath(); c.fill(); }
      }
      s.deco.forEach(function (d) {
        if (d.t === 'moat') { c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 1.4; for (var q = 0; q < 9; q++) { var ma = q * 0.7 + E.t * 0.12; c.beginPath(); c.arc(d.x, d.y, d.r - 5 + (q % 3) * 5, ma, ma + 0.16); c.stroke(); } }
        if (d.t === 'wheelframe') { A.soft(c, d.x + 12, d.y + 16, d.r * 1.15, d.r * 1.1, 0.25); [['#8d9aa8', 4], ['#dfe6eb', 2]].forEach(function (p) { c.strokeStyle = p[0]; c.lineWidth = p[1]; c.beginPath(); c.arc(d.x, d.y, d.r, 0, 6.283); c.stroke(); c.beginPath(); c.arc(d.x, d.y, d.r * 0.72, 0, 6.283); c.stroke(); c.beginPath(); for (var sp = 0; sp < 8; sp++) { var a = sp / 8 * 6.283 + E.t * 0.45; c.moveTo(d.x, d.y); c.lineTo(d.x + Math.cos(a) * d.r, d.y + Math.sin(a) * d.r); } c.stroke(); }); c.lineWidth = 1; }
      });
      // 穴：土のふち → 地層の見える壁 → まっ暗な底。まわりの輪の色はパワーアップの段階
      var HR = s.HR || s.hr, pc = s.perk ? PERKS[s.perk].col : null;
      if (s.perk >= 2) { c.strokeStyle = th.night ? 'rgba(200,180,255,.9)' : 'rgba(112,64,232,.8)'; c.lineWidth = 2.4; c.setLineDash([3, 6]); c.beginPath(); c.arc(s.hx, s.hy, HR + 45 - (E.t * 60) % 45, 0, 6.283); c.stroke(); c.setLineDash([]); }
      A.glow(c, s.hx, s.hy, HR * 1.5 + 10, pc || '#8a4dff', 0.8 + 0.15 * Math.sin(E.t * 4));
      A.stamp(c, A.spr('holepit', 220, 220, function (g) { // 半径100で描く
        var q = A.rng(12), i, a; disc(g, 0, 0, 100, '#8a6440'); [['#6e4c2e', 0.95, 4], ['#4b3222', 0.88, 9], ['#2f2028', 0.79, 14], ['#191320', 0.69, 19], ['#0b0912', 0.58, 23]].forEach(function (p) { disc(g, 0, p[2] * 0.45, 100 * p[1], p[0]); });
        for (i = 0; i < 90; i++) { a = q() * 6.283; var d = 84 + q() * 13; oval(g, Math.cos(a) * d, Math.sin(a) * d + 2, 2 + q() * 3, 1.4 + q() * 1.6, q() > 0.5 ? 'rgba(235,200,150,.5)' : 'rgba(30,18,10,.45)', a); }
        var g2 = g.createLinearGradient(0, -100, 0, 60); g2.addColorStop(0, 'rgba(5,4,12,.75)'); g2.addColorStop(1, 'rgba(5,4,12,0)'); disc(g, 0, 0, 97, g2);
      }), s.hx, s.hy, HR / 100);
      function rim(top) { [['#160d2b', pc ? 8 : 6.4], [pc || (th.night ? '#c8a6ff' : '#a06bff'), pc ? 5 : 3.6]].slice(top ? 1 : 0).forEach(function (p) { c.strokeStyle = p[0]; c.lineWidth = p[1]; c.beginPath(); c.arc(s.hx, s.hy, HR + 1.5, 0, 6.283); c.stroke(); }); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 1.4; c.beginPath(); c.arc(s.hx, s.hy, HR + 1, 3.3, 5.2); c.stroke(); }
      rim();
      // 目標地点（指の行き先）
      if (Math.hypot(s.tx - s.hx, s.ty - s.hy) > 8) { [['#1b1433', 4.4], ['#fff', 2.2]].forEach(function (p) { c.strokeStyle = p[0]; c.setLineDash([5, 4]); c.lineWidth = p[1]; c.beginPath(); c.arc(s.tx, s.ty, Math.min(16, s.hr * 0.5), 0, 6.283); c.stroke(); }); c.setLineDash([]); }
      s.falling.forEach(function (f) { var k = f.t, o = f.o; c.save(); c.beginPath(); c.arc(s.hx, s.hy, HR, 0, 6.283); c.clip(); c.globalAlpha = 1 - k * k * 0.7; c.translate(s.hx + f.sx * (1 - k), s.hy + f.sy * (1 - k) + k * 6); c.rotate(k * 3); s.drawKind(c, o.kind, 0, 0, o.r * (1 - k * 0.7), o.rot, o.col, th.night, Math.floor(o.ph * 7)); c.restore(); });
      for (i = 0; i < s.objs.length; i++) s.drawObj(c, s.objs[i], 1);
      c.globalAlpha = 0.75; rim(1); c.globalAlpha = 1; // 大きなものの下に入っても、穴の場所がわかるように
      if (th.slip) { for (i = 0; i < 34; i++) { var sx = (i * 53 + E.t * 15 + Math.sin(E.t + i) * 8) % W, sy = TOP + ((i * 97 + E.t * (30 + i % 3 * 12)) % (BOT - TOP)), sr = 1.2 + i % 3 * 0.6; disc(c, sx + 0.8, sy + 1, sr, 'rgba(90,120,160,.22)'); disc(c, sx, sy, sr, 'rgba(255,255,255,.9)'); } }
      if (s.combo >= 3) E.outlined(c, s.combo + ' COMBO', s.hx, s.hy - HR - 12, 14, '#ff8ad8');
      if (s.perk && E.state === 'play') { // パワーアップ中の表示（画面上）
        var names = []; for (var q = 1; q <= s.perk; q++) names.push(T(PERKS[q]));
        E.outlined(c, names.join(' + '), W / 2, TOP + 22, 15, pc);
        c.fillStyle = 'rgba(20,28,48,.75)'; c.fillRect(W / 2 - 62, TOP + 28, 124, 9); c.fillStyle = pc; c.fillRect(W / 2 - 60, TOP + 30, 120 * Math.max(0, s.perkT / PERK_T), 5);
      }
      if (E.state === 'play' && s.time > s.th.time - 4 && E.stage === 1) { E.outlined(c, T({ ja: 'なぞって穴を動かそう', en: 'Drag to move the hole' }), W / 2, 440, 18, '#fff'); E.outlined(c, T({ ja: 'ものの上で少し止まると落ちる', en: 'Hover a moment to drop things in' }), W / 2, 466, 14, '#ffe066'); }
    }
  });
})();
