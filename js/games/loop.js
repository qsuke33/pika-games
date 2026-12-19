/* ジブンリレー（試作・5面）
   6秒のループを何度もくり返す。前のループで動いた「過去の自分」は、そのとおりにもう一度動く。
   過去の自分にスイッチを押させておき、そのすきに今の自分が先へ進む。全員で協力して宝石をとればクリア。
   操作：画面のどこでもなぞると、なぞった分だけ自分が動く（指で自分が隠れない）。 */
(function () {
  var T = function (o) { return E.T(o); };
  var STEP = 1 / 60, R = 13, SPEED = 230, RR = 16;
  var X0 = 24, X1 = 396, Y0 = 118, Y1 = 606;
  var HUE = [195, 330, 45, 130, 275, 15, 170, 60, 300, 90];
  var BLUE = '#4dabf7', ORANGE = '#ff922b', YELLOW = '#fcc419', RED = '#ff2d55', PURPLE = '#9775fa';
  function hwall(y, gaps) { // y の高さに横の壁。gaps のところはあける
    var out = [], x = X0;
    gaps.forEach(function (g) { if (g[0] > x) out.push({ x: x, y: y, w: g[0] - x, h: 18 }); x = g[1]; });
    if (x < X1) out.push({ x: x, y: y, w: X1 - x, h: 18 });
    return out;
  }
  // 5面。par＝いちばん少ない人数。goal＝最初に見せる目的、hints＝💡で1段ずつ出すヒント
  var LEVELS = [
    { loop: 6, par: 2, start: { x: 210, y: 568 }, gem: { x: 210, y: 200 },
      walls: hwall(360, [[180, 240]]),
      doors: [{ id: 'A', x: 180, y: 360, w: 60, h: 18, need: ['P1'], col: BLUE }],
      plates: [{ id: 'P1', x: 80, y: 480, col: BLUE }],
      goal: { ja: 'スイッチに乗ると扉が開く。でも1人では…？', en: 'Switches open doors. But alone…?' },
      hints: [{ ja: '時間がくると、今の自分は「過去の自分」になって同じ動きをくり返す', en: 'When time is up, you replay as a past self' }, { ja: '1人目はスイッチの上で待ってみよう', en: 'Try having self 1 wait on the switch' }] },
    { loop: 6, par: 3, start: { x: 210, y: 568 }, gem: { x: 330, y: 190 },
      walls: hwall(450, [[180, 240]]).concat(hwall(290, [[300, 360]])),
      doors: [{ id: 'A', x: 180, y: 450, w: 60, h: 18, need: ['P1'], col: BLUE },
              { id: 'B', x: 300, y: 290, w: 60, h: 18, need: ['P2'], col: ORANGE }],
      plates: [{ id: 'P1', x: 70, y: 530, col: BLUE }, { id: 'P2', x: 90, y: 370, col: ORANGE }],
      goal: { ja: '扉が2つ。宝石まで行けるかな？', en: 'Two doors. Can you reach the gem?' },
      hints: [{ ja: '扉ごとに、だれかがスイッチを押しておく必要がある', en: 'Each door needs someone on its switch' }, { ja: '1人目は青、2人目はオレンジのスイッチ。3人目が宝石へ', en: 'Self 1 blue, self 2 orange, self 3 gem' }] },
    { loop: 6, par: 3, start: { x: 210, y: 568 }, gem: { x: 210, y: 190 },
      walls: hwall(300, [[180, 240]]).concat([{ x: 150, y: 470, w: 46, h: 46, crate: true }, { x: 250, y: 400, w: 46, h: 46, crate: true }]),
      doors: [{ id: 'B', x: 180, y: 300, w: 60, h: 18, need: ['P2', 'P3'], col: ORANGE }],
      plates: [{ id: 'P2', x: 70, y: 420, col: ORANGE }, { id: 'P3', x: 350, y: 420, col: ORANGE }],
      goal: { ja: 'オレンジの扉は、スイッチが2つとも押されている間だけ開く', en: 'This door opens only while both switches are held' },
      hints: [{ ja: '2つのスイッチに、別々の自分を立たせよう', en: 'Put a different self on each switch' }, { ja: '1人目と2人目でスイッチを1つずつ。3人目が宝石へ', en: 'Selves 1 and 2 hold switches, self 3 gets the gem' }] },
    { loop: 6, par: 2, start: { x: 210, y: 568 }, gem: { x: 90, y: 180 }, timer: 1.6,
      walls: hwall(260, [[320, 376]]).concat([{ x: 110, y: 380, w: 150, h: 18 }]),
      doors: [{ id: 'T', x: 320, y: 260, w: 56, h: 18, need: ['T1'], col: YELLOW, timer: true }],
      plates: [{ id: 'T1', x: 64, y: 560, col: YELLOW, timer: true }],
      goal: { ja: '黄色の床をふむと、扉が1.6秒だけ開く', en: 'The yellow plate opens the door for 1.6s' },
      hints: [{ ja: '1人だと、床から扉まで1.6秒では間に合わない', en: 'Alone, you cannot reach the door in 1.6s' }, { ja: '1人目が床をふみ、2人目は扉の前で待とう', en: 'Self 1 steps on the plate, self 2 waits at the door' }] },
    { loop: 7, par: 3, start: { x: 210, y: 568 }, gem: { x: 300, y: 190 },
      walls: hwall(450, [[180, 240]]).concat(hwall(270, [[40, 100]])),
      doors: [{ id: 'A', x: 180, y: 450, w: 60, h: 18, need: ['P1'], col: BLUE },
              { id: 'B', x: 40, y: 270, w: 60, h: 18, need: ['P2'], col: ORANGE }],
      plates: [{ id: 'P1', x: 70, y: 540, col: BLUE }, { id: 'P2', x: 350, y: 300, col: ORANGE }],
      robot: { y: 360, x0: 40, x1: 380, sx: 370, dir: -1, speed: 130 },
      goal: { ja: '赤いロボにさわると、その回はやり直し', en: 'Touch the red bot and the loop restarts' },
      hints: [{ ja: '扉は2つ。ロボは過去の自分にぶつかると引き返す', en: 'Two doors. The bot turns back at past selves' }, { ja: '1人目は青、2人目はロボをよけてオレンジ、3人目が宝石へ', en: 'Self 1 blue, self 2 dodges to orange, self 3 gem' }] },
    { loop: 6, par: 2, start: { x: 210, y: 568 }, gem: { x: 210, y: 200 },
      walls: hwall(360, [[150, 270]]),
      doors: [], plates: [],
      lasers: [{ x: 150, y: 369, x2: 270, dir: 1, stop: { x: 164, y: 401, lab: 'r' } }],
      goal: { ja: 'レーザーにさわるとやり直し。止める方法は…？', en: 'Lasers reset the loop. How to stop one…?' },
      hints: [{ ja: '赤い停止ボタンに乗っている間、レーザーが止まる', en: 'The laser stops while someone is on the red stop button' }, { ja: '1人目は停止ボタンの上で待ち、2人目が宝石へ', en: 'Self 1 waits on the stop button, self 2 gets the gem' }] },
    { loop: 6, par: 2, start: { x: 210, y: 568 }, gem: { x: 130, y: 160 },
      walls: hwall(300, []).concat(hwall(210, [[100, 160], [200, 396]])).concat([{ x: 200, y: 118, w: 18, h: 110 }]),
      doors: [{ id: 'A', x: 100, y: 210, w: 60, h: 18, need: ['P1'], col: BLUE }],
      plates: [{ id: 'P1', x: 90, y: 480, col: BLUE }],
      warps: [{ ax: 330, ay: 500, bx: 320, by: 255 }],
      goal: { ja: '紫の穴に入ると、つながった出口へワープ', en: 'The purple hole warps you to its exit' },
      hints: [{ ja: '上へ行く道はワープだけ。宝石の扉は下のスイッチで開く', en: 'Only the warp goes up. The gem door opens from the switch below' }, { ja: '1人目はスイッチ、2人目がワープして宝石へ', en: 'Self 1 on the switch, self 2 warps to the gem' }] },
    { loop: 6, par: 3, start: { x: 210, y: 568 }, gems: [{ x: 90, y: 190 }, { x: 330, y: 190 }],
      walls: hwall(300, [[60, 120], [300, 360]]).concat([{ x: 201, y: 118, w: 18, h: 182 }]),
      doors: [{ id: 'A', x: 60, y: 300, w: 60, h: 18, need: ['P1'], col: BLUE },
              { id: 'B', x: 300, y: 300, w: 60, h: 18, need: ['P2'], col: ORANGE }],
      plates: [{ id: 'P1', x: 150, y: 470, col: BLUE }, { id: 'P2', x: 270, y: 470, col: ORANGE }],
      goal: { ja: '宝石が2つ。同じ回に両方とればクリア', en: 'Two gems: grab both in the same loop' },
      hints: [{ ja: '過去の自分がとった宝石も数に入る。1人が2つのスイッチを順に押してもいい', en: 'Gems grabbed by past selves count. One self can hold two switches in turn' }, { ja: '1人目は青→途中でオレンジへ移動。2人目は左の宝石、3人目は右の宝石', en: 'Self 1: blue, then move to orange. Self 2 left gem, self 3 right gem' }] },
    { loop: 6, par: 3, start: { x: 210, y: 568 }, gem: { x: 130, y: 160 },
      walls: hwall(330, []).concat(hwall(210, [[100, 160], [200, 396]])).concat([{ x: 200, y: 118, w: 18, h: 110 }]),
      doors: [{ id: 'A', x: 100, y: 210, w: 60, h: 18, need: ['P1'], col: BLUE }],
      plates: [{ id: 'P1', x: 90, y: 480, col: BLUE }],
      warps: [{ ax: 330, ay: 500, bx: 320, by: 262 }],
      lasers: [{ x: 24, y: 250, x2: 200, dir: 1, stop: { x: 46, y: 282, lab: 'r' } }],
      goal: { ja: 'ワープの先にレーザー。扉はスイッチで開く', en: 'A laser past the warp, and a switch door' },
      hints: [{ ja: 'スイッチ係・レーザー係・宝石係の3人で', en: 'Three roles: switch, laser, gem' }, { ja: '1人目はスイッチ、2人目はワープして停止ボタン、3人目が宝石へ', en: 'Self 1 switch, self 2 warps to the stop button, self 3 gem' }] },
    { loop: 7, par: 4, start: { x: 210, y: 568 }, gem: { x: 210, y: 165 },
      walls: hwall(300, [[180, 240]]),
      doors: [{ id: 'B', x: 180, y: 300, w: 60, h: 18, need: ['P2', 'P3'], col: ORANGE }],
      plates: [{ id: 'P2', x: 70, y: 400, col: ORANGE }, { id: 'P3', x: 350, y: 400, col: ORANGE }],
      robot: { y: 480, x0: 40, x1: 380, sx: 60, dir: 1, speed: 110 },
      lasers: [{ x: 24, y: 215, x2: 396, dir: 1, stop: { x: 46, y: 247, lab: 'r' } }],
      goal: { ja: '最終面：ロボ・2つのスイッチ・レーザー', en: 'Final: bot, two switches and a laser' },
      hints: [{ ja: 'スイッチ2人・停止ボタン1人・宝石1人の4人リレー', en: 'A relay of four: two switches, stop button, gem' }, { ja: '1人目・2人目がスイッチ、3人目は扉をぬけて停止ボタン、4人目が宝石へ', en: 'Selves 1-2 switches, self 3 goes through to the stop button, self 4 gem' }] },
    { loop: 6, par: 3, start: { x: 210, y: 568 }, gem: { x: 330, y: 190 },
      walls: hwall(450, [[180, 240]]).concat(hwall(290, [[300, 360]])),
      doors: [{ id: 'B', x: 300, y: 290, w: 60, h: 18, need: ['P2'], col: ORANGE }],
      plates: [{ id: 'P1', x: 70, y: 530, col: BLUE }, { id: 'P2', x: 90, y: 370, col: ORANGE }],
      lasers: [{ x: 180, y: 459, x2: 240, dir: 1, need: ['P1'], col: BLUE }],
      goal: { ja: '青いレーザーは、青のスイッチで止まる', en: 'The blue laser stops with the blue switch' },
      hints: [{ ja: 'レーザーは青、扉はオレンジ。スイッチ係が2人いる', en: 'Blue for the laser, orange for the door: two switch holders' }, { ja: '1人目は青、2人目はオレンジのスイッチ。3人目が宝石へ', en: 'Self 1 blue, self 2 orange, self 3 gem' }] },
    { loop: 6, par: 3, start: { x: 210, y: 568 }, gem: { x: 150, y: 140 },
      walls: hwall(330, []).concat(hwall(230, [[60, 120], [200, 396]])).concat([{ x: 201, y: 118, w: 18, h: 212 }]),
      doors: [{ id: 'B', x: 60, y: 230, w: 60, h: 18, need: ['P2'], col: ORANGE }],
      plates: [{ id: 'P2', x: 330, y: 190, col: ORANGE }],
      warps: [{ ax: 90, ay: 500, bx: 330, by: 262 }, { ax: 330, ay: 500, bx: 150, by: 290 }],
      lasers: [{ x: 24, y: 175, x2: 200, dir: 1, stop: { x: 46, y: 207, lab: 'r' } }],
      goal: { ja: 'ワープが2つ。どちらがどこへ飛ぶかな？', en: 'Two warps. Which goes where?' },
      hints: [{ ja: '左のワープは右の部屋へ、右のワープは左の部屋へ', en: 'The left warp goes right, the right warp goes left' }, { ja: '1人目は左のワープ→スイッチ、2人目は右のワープ→扉をぬけて停止ボタン、3人目が宝石へ', en: 'Self 1 left warp to the switch, self 2 right warp through the door to the stop button, self 3 gem' }] },
    { loop: 6, par: 3, start: { x: 210, y: 568 }, gem: { x: 90, y: 160 }, timer: 1.6,
      walls: hwall(290, [[280, 336]]).concat([{ x: 110, y: 380, w: 150, h: 18 }]),
      doors: [{ id: 'T', x: 280, y: 290, w: 56, h: 18, need: ['T1'], col: YELLOW, timer: true }],
      plates: [{ id: 'T1', x: 64, y: 560, col: YELLOW, timer: true }],
      robot: { y: 440, x0: 40, x1: 380, sx: 60, dir: 1, speed: 140 },
      lasers: [{ x: 396, y: 200, x2: 24, dir: -1, stop: { x: 374, y: 232, lab: 'l' } }],
      goal: { ja: '扉が開くのは1.6秒。その間に2人通れるかな？', en: 'The door opens for 1.6s. Can two get through?' },
      hints: [{ ja: '扉の先にレーザー。停止ボタン係と宝石係の2人が一緒に通る', en: 'Past the door, one self takes the stop button and one gets the gem' }, { ja: '1人目は少し待ってから黄色の床。2人目と3人目はロボをよけて扉の前で待つ', en: 'Self 1 waits, then steps on yellow. Selves 2 and 3 dodge the bot and wait at the door' }] },
    { loop: 6, par: 3, start: { x: 210, y: 568 }, gems: [{ x: 90, y: 160 }, { x: 330, y: 150 }],
      walls: hwall(300, [[60, 120]]).concat([{ x: 201, y: 118, w: 18, h: 182 }, { x: 219, y: 210, w: 81, h: 18 }, { x: 360, y: 210, w: 36, h: 18 }]),
      doors: [{ id: 'B', x: 300, y: 210, w: 60, h: 18, need: ['P2'], col: ORANGE }],
      plates: [{ id: 'P1', x: 150, y: 470, col: BLUE }, { id: 'P2', x: 160, y: 200, col: ORANGE }],
      warps: [{ ax: 330, ay: 500, bx: 330, by: 262 }],
      lasers: [{ x: 60, y: 309, x2: 120, dir: 1, need: ['P1'], col: BLUE }],
      goal: { ja: '宝石が2つ。左は青いレーザー、右はワープの先', en: 'Two gems: left past the blue laser, right past the warp' },
      hints: [{ ja: '右の部屋のオレンジの扉は、左の部屋のスイッチで開く', en: 'The orange door on the right opens from the switch on the left' }, { ja: '1人目は青、2人目は左の宝石→オレンジ、3人目はワープして右の宝石へ', en: 'Self 1 blue, self 2 left gem then orange, self 3 warps to the right gem' }] },
    { loop: 7, par: 4, start: { x: 210, y: 568 }, gem: { x: 100, y: 160 },
      walls: hwall(300, [[180, 240]]).concat([{ x: 300, y: 118, w: 18, h: 182 }]),
      doors: [{ id: 'B', x: 180, y: 300, w: 60, h: 18, need: ['P2', 'P3'], col: ORANGE }],
      plates: [{ id: 'P1', x: 357, y: 170, col: BLUE }, { id: 'P2', x: 70, y: 400, col: ORANGE }, { id: 'P3', x: 350, y: 400, col: ORANGE }],
      warps: [{ ax: 372, ay: 582, bx: 357, by: 262 }],
      robot: { y: 480, x0: 40, x1: 380, sx: 370, dir: -1, speed: 120 },
      lasers: [{ x: 24, y: 230, x2: 300, dir: 1, need: ['P1'], col: BLUE }],
      goal: { ja: '最後の面：ワープ・ロボ・2つのスイッチ・青いレーザー', en: 'Last stage: warp, bot, two switches and a blue laser' },
      hints: [{ ja: 'オレンジ2人・青1人・宝石1人の4人リレー', en: 'A relay of four: two orange, one blue, one gem' }, { ja: '1人目・2人目はロボをよけてオレンジ、3人目はワープして青、4人目が扉をぬけて宝石へ', en: 'Selves 1-2 dodge to orange, self 3 warps to blue, self 4 goes through to the gem' }] }
  ];
  var L, NSTEP, MAXSELF;
  var BTN_HINT = { x: 362, y: 616, w: 46, h: 34 }, BTN_UNDO = { x: 16, y: 656, w: 150, h: 50 }, BTN_RETRY = { x: 254, y: 656, w: 150, h: 50 };
  var S; E.__dbg = function () { return { S: S, L: L }; };

  function inBtn(b, x, y) { return x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h; }
  function hitRect(x, y, r) { return x + R > r.x && x - R < r.x + r.w && y + R > r.y && y - R < r.y + r.h; }
  function solidAt(x, y) {
    if (x - R < X0 || x + R > X1 || y - R < Y0 || y + R > Y1) return true;
    for (var i = 0; i < L.walls.length; i++) if (hitRect(x, y, L.walls[i])) return true;
    for (i = 0; i < L.doors.length; i++) if (S.door[L.doors[i].id] < 0.6 && hitRect(x, y, L.doors[i])) return true;
    return false;
  }
  function ghostPos(g) { return g.rec[Math.min(S.step, g.rec.length - 1)]; }
  function bodies() { // 今この瞬間の全員の位置
    var out = [];
    S.ghosts.forEach(function (g, i) { var p = ghostPos(g); out.push({ x: p[0], y: p[1], i: i }); });
    out.push({ x: S.me.x, y: S.me.y, i: S.ghosts.length, me: true });
    return out;
  }
  function find(id) {
    if (id === 'gem') return L.gem;
    for (var i = 0; i < L.plates.length; i++) if (L.plates[i].id === id) return L.plates[i];
    for (i = 0; i < L.doors.length; i++) if (L.doors[i].id === id) return { x: L.doors[i].x + L.doors[i].w / 2, y: L.doors[i].y + 40 };
    return null;
  }
  function newLoop() {
    S.phase = 'ready'; S.step = 0; S.me = { x: L.start.x, y: L.start.y, fx: 0, fy: -1 }; S.rec = []; S.want = { x: 0, y: 0 };
    S.door = {}; L.doors.forEach(function (d) { S.door[d.id] = 0; });
    S.press = {}; S.prevPress = {}; S.timerLeft = 0; S.endT = 0; S.gotGem = {}; S.warpLock = false;
    if (L.robot) S.bot = { x: L.robot.sx, dir: L.robot.dir }; else S.bot = null;
  }
  function evalPlates() {
    var bs = bodies(); S.prevPress = S.press; S.press = {};
    L.plates.forEach(function (p) { bs.forEach(function (b) { if (Math.hypot(b.x - p.x, b.y - p.y) < 24) S.press[p.id] = (S.press[p.id] || 0) + 1; }); });
    L.plates.forEach(function (p) {
      if (p.timer && S.press[p.id] && !S.prevPress[p.id]) { S.timerLeft = L.timer; E.sfx(990, 0.08, 'square', 0.04); E.burst(p.x, p.y, YELLOW, 10, 120, 3, 0.2); }
    });
  }
  function moveBot() { // 見回りロボ：左右に動き、過去の自分や壁にぶつかると引き返す
    var b = S.bot, rb = L.robot; if (!b) return false;
    var nx = b.x + b.dir * rb.speed * STEP, block = nx < rb.x0 || nx > rb.x1;
    S.ghosts.forEach(function (g) { var p = ghostPos(g); if (Math.hypot(p[0] - nx, p[1] - rb.y) < RR + R + 1 && Math.hypot(p[0] - b.x, p[1] - rb.y) >= Math.hypot(p[0] - nx, p[1] - rb.y)) block = true; });
    if (block) b.dir = -b.dir; else b.x = nx;
    return Math.hypot(S.me.x - b.x, S.me.y - rb.y) < RR + R - 2;
  }
  function beamEnd(z) { // レーザーの届く先：最初にさえぎる過去の自分で止まる
    var end = z.x2, mx = z.x + z.dir * 14;
    if (z.need) { if (z.need.every(function (id) { return S.press[id]; })) return z.x; } // 色つきレーザー：同じ色のスイッチで止まる（前に立っても止まらない）
    else if (z.stop) { if (S.press[z.sid]) return z.x; } // 赤いレーザー：一段下の停止ボタンに乗っている間は止まる
    else if (bodies().some(function (b) { return Math.hypot(b.x - mx, b.y - z.y) < 30; })) return z.x; // （停止ボタンのない形）発射口の前に立つと止まる
    S.ghosts.forEach(function (g) { var p = ghostPos(g); if (Math.abs(p[1] - z.y) < R && (p[0] - z.x) * z.dir > 0 && (end - p[0]) * z.dir > 0) end = p[0] - z.dir * (R - 2); });
    return end;
  }
  function laserHit() {
    for (var i = 0; i < L.lasers.length; i++) {
      var z = L.lasers[i], e = beamEnd(z), lo = Math.min(z.x, e), hi = Math.max(z.x, e);
      if (Math.abs(S.me.y - z.y) < R - 3 && S.me.x + R - 4 > lo && S.me.x - R + 4 < hi) return true;
    }
    return false;
  }
  function addStops() { // 赤いレーザーの停止ボタンを床スイッチとして足す（1回だけ）
    L.lasers.forEach(function (z, i) {
      if (!z.stop || z.sid) return;
      z.sid = 'L' + i; L.plates.push({ id: z.sid, x: z.stop.x, y: z.stop.y, col: RED, stop: true, lab: z.stop.lab, laser: z });
    });
  }
  function stars(n) { return n <= L.par ? 3 : n <= L.par + 2 ? 2 : 1; }

  E.run({
    id: 'loop', emoji: '🔁', STAGES: 15, tapStart: true,
    name: { ja: 'ジブンリレー', en: 'Self Relay' },
    howto: { ja: '数秒のループをくり返す。前の回の「過去の自分」は、同じ動きをもう一度くり返します。<br>過去の自分にスイッチを踏ませておき、そのすきに今の自分が先へ進もう。<br>画面をなぞると、なぞった分だけ動きます。少ない人数で宝石をとるほど星が増える！',
             en: 'Time loops every few seconds. Your past selves replay exactly what you did.<br>Leave a past self on a switch, then slip through the door yourself.<br>Drag anywhere to move. Grab the gem with as few selves as you can!' },
    newItems: function (E) {
      var st = E.stage;
      if (st === 1) return [
        { text: T({ ja: 'なぞると動く。時間切れで「過去の自分」に', en: 'Drag to move. Time up = you become a past self' }), icon: function (c, x, y) { drawBot(c, x, y, 1, 0, -1, 0.8, true); } },
        { text: T({ ja: 'スイッチに乗っている間だけ扉が開く', en: 'Doors stay open only while a switch is held' }), icon: function (c, x, y) { drawPlate(c, x, y, { col: BLUE }, true, 0.7); } },
        { text: T({ ja: '困ったら 💡 でヒント（2段階）', en: 'Stuck? Tap 💡 for a hint (2 steps)' }), icon: function (c, x, y) { c.font = '20px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('💡', x, y); } }
      ];
      if (st === 2) return [{ text: T({ ja: '扉が2つ。3人でリレーしよう', en: 'Two doors. A relay of three' }), icon: function (c, x, y) { drawPlate(c, x, y, { col: ORANGE }, false, 0.7); } }];
      if (st === 3) return [{ text: T({ ja: 'この扉はスイッチ2つが同時に必要', en: 'This door needs both switches' }), icon: function (c, x, y) { drawPlate(c, x - 10, y, { col: ORANGE }, true, 0.5); drawPlate(c, x + 10, y, { col: ORANGE }, true, 0.5); } }];
      if (st === 4) return [{ text: T({ ja: '黄色のタイマー床：ふむと扉が1.6秒だけ開く', en: 'Yellow timer plate: door opens for 1.6s' }), icon: function (c, x, y) { drawPlate(c, x, y, { col: YELLOW, timer: true }, false, 0.7); } }];
      if (st === 5) return [{ text: T({ ja: '赤いロボにさわると、その回はやり直し', en: 'Touch the red bot and the loop restarts' }), icon: function (c, x, y) { drawRobot(c, x, y, 1, 0.7); } }];
      var laserIc = function (c, x, y) { c.strokeStyle = RED; c.lineWidth = 3; c.beginPath(); c.moveTo(x - 14, y); c.lineTo(x + 14, y); c.stroke(); c.fillStyle = '#495057'; c.fillRect(x - 16, y - 7, 6, 14); };
      var warpIc = function (c, x, y) { c.fillStyle = '#3b2f7a'; c.beginPath(); c.arc(x, y, 11, 0, 6.283); c.fill(); c.strokeStyle = PURPLE; c.lineWidth = 2.5; c.beginPath(); c.arc(x, y, 6, 0, 4.5); c.stroke(); };
      if (st === 6) return [{ text: T({ ja: 'レーザー：さわるとやり直し', en: 'Laser: touching it resets the loop' }), icon: laserIc },
        { text: T({ ja: '赤い停止ボタンに乗ると止まる', en: 'Step on the red stop button to stop the laser' }), icon: function (c, x, y) { drawPlate(c, x, y, { col: RED, stop: true }, false, 0.7); } }];
      if (st === 7) return [{ text: T({ ja: 'ワープ：紫の穴から出口へ飛ぶ', en: 'Warp: the purple hole sends you to its exit' }), icon: warpIc }];
      if (st === 8) return [{ text: T({ ja: '宝石2つ：同じ回に両方とればクリア', en: 'Two gems: both in the same loop' }), icon: function (c, x, y) { c.fillStyle = '#38d9a9'; [-7, 7].forEach(function (o) { c.beginPath(); c.moveTo(x + o, y - 9); c.lineTo(x + o + 6, y - 2); c.lineTo(x + o, y + 9); c.lineTo(x + o - 6, y - 2); c.closePath(); c.fill(); }); } }];
      if (st === 9) return [{ text: T({ ja: 'ワープとレーザーの組み合わせ', en: 'Warps and lasers together' }), icon: warpIc }];
      if (st === 10) return [{ text: T({ ja: '最終面：ロボ・スイッチ・レーザーぜんぶ', en: 'Final: bot, switches and laser' }), icon: laserIc }];
      var cLaserIc = function (c, x, y) { c.strokeStyle = RED; c.lineWidth = 3; c.beginPath(); c.moveTo(x - 4, y); c.lineTo(x + 16, y); c.stroke(); c.fillStyle = BLUE; c.fillRect(x - 16, y - 7, 8, 14); drawPlate(c, x - 1, y + 10, { col: BLUE }, false, 0.35); };
      if (st === 11) return [{ text: T({ ja: '青いレーザー：青のスイッチで止まる', en: 'Blue laser: stopped by the blue switch' }), icon: cLaserIc },
        { text: T({ ja: '赤は停止ボタン、青は青のスイッチで止まる', en: 'Red: stop button. Blue: the blue switch' }), icon: laserIc }];
      if (st === 12) return [{ text: T({ ja: 'ワープが2つ。行き先を点線で確かめよう', en: 'Two warps. Follow the dotted lines' }), icon: warpIc }];
      if (st === 13) return [{ text: T({ ja: 'タイマー床・ロボ・レーザー', en: 'Timer plate, bot and laser together' }), icon: function (c, x, y) { drawPlate(c, x, y, { col: YELLOW, timer: true }, false, 0.7); } }];
      if (st === 14) return [{ text: T({ ja: '宝石2つ・青いレーザー・ワープ', en: 'Two gems, blue laser and a warp' }), icon: cLaserIc }];
      return [{ text: T({ ja: '最後の面：4人で、すべてのしかけを', en: 'Last stage: four selves, every trick' }), icon: laserIc }];
    },
    setup: function (E) { this.init(E); this.setupStage(E); },
    init: function () { S = { ghosts: [], won: false }; L = LEVELS[0]; L.gems = L.gems || [L.gem]; L.lasers = L.lasers || []; L.warps = L.warps || []; },
    setupStage: function (E) {
      L = LEVELS[(E.stage || 1) - 1]; L.gems = L.gems || [L.gem]; L.gem = L.gems[L.gems.length - 1]; L.lasers = L.lasers || []; L.warps = L.warps || []; addStops(); NSTEP = Math.round(L.loop / STEP); MAXSELF = L.par + 5;
      S.ghosts = []; S.won = false; S.hint = 0; S.acc = 0; S.celebrate = 0; newLoop();
    },
    goalText: function () { return T({ ja: '過去の自分と宝石をとれ！（目標' + L.par + '人）', en: 'Get the gem with your past selves! (par ' + L.par + ')' }); },
    progress: function () {
      var n = S.ghosts.length + 1;
      return { v: S.phase === 'run' ? S.step / NSTEP : 0, text: T({ ja: '自分 ' + n + '/' + MAXSELF + '人目', en: 'Self ' + n + '/' + MAXSELF }) };
    },
    hudRight: function (c, E, x, y) {
      var left = S.phase === 'run' ? Math.max(0, L.loop - S.step * STEP) : L.loop;
      E.outlined(c, left.toFixed(1) + T({ ja: '秒', en: 's' }), x - 4, y, 18, left < 1.5 ? '#ff8787' : '#7ef0c6', 'right');
    },
    onDown: function (x, y) {
      S.lx = x; S.ly = y; S.drag = false;
      if (inBtn(BTN_UNDO, x, y)) { S.btn = 'undo'; return; }
      if (inBtn(BTN_RETRY, x, y)) { S.btn = 'retry'; return; }
      if (inBtn(BTN_HINT, x, y)) { S.btn = null; S.drag = false; if ((S.hint || 0) < L.hints.length) { S.hint = (S.hint || 0) + 1; E.sfx(880, 0.1, 'triangle', 0.05); } return; }
      S.btn = null; S.drag = true;
    },
    onMove: function (x, y, E, hover) {
      if (hover || !S.drag) return;
      var dx = (x - S.lx) * 1.25, dy = (y - S.ly) * 1.25; S.lx = x; S.ly = y;
      if (S.phase === 'ready' && Math.hypot(dx, dy) > 2) { S.phase = 'run'; E.sfx(523, 0.08, 'square', 0.05); E.sfx(784, 0.12, 'square', 0.05, 0, 0.08); }
      if (S.phase === 'run') { S.want.x += dx; S.want.y += dy; }
    },
    onUp: function (x, y) {
      if (S.btn === 'undo' && inBtn(BTN_UNDO, x, y)) {
        if (S.ghosts.length) { var g = S.ghosts.pop(); E.burst(g.rec[0][0], g.rec[0][1], 'hsl(' + HUE[S.ghosts.length % 10] + ',80%,65%)', 16, 160, 3); E.sfx(300, 0.15, 'triangle', 0.06, 0.6); }
        newLoop();
      } else if (S.btn === 'retry' && inBtn(BTN_RETRY, x, y)) { newLoop(); E.sfx(420, 0.1, 'triangle', 0.05, 0.8); }
      S.btn = null; S.drag = false;
    },
    onKey: function (k) { if (k === 'z') { if (S.ghosts.length) S.ghosts.pop(); newLoop(); } },
    update: function (dt, E) {
      if (S.celebrate) { S.celebrate += dt; if (S.celebrate > 1.1 && !S.won) { S.won = true; var n = S.ghosts.length; E.stageClear(Math.max(0, MAXSELF + 1 - n) * 500, stars(n)); } return; }
      // キーボード（パソコン用）
      var kx = (E.keys.ArrowRight ? 1 : 0) - (E.keys.ArrowLeft ? 1 : 0), ky = (E.keys.ArrowDown ? 1 : 0) - (E.keys.ArrowUp ? 1 : 0);
      if ((kx || ky) && S.phase === 'ready') S.phase = 'run';
      if (S.phase === 'end' || S.phase === 'caught') { S.endT -= dt; if (S.endT <= 0) newLoop(); return; }
      if (S.phase !== 'run') { for (var id in S.door) S.door[id] += (0 - S.door[id]) * Math.min(1, dt * 8); return; }
      S.acc += dt;
      while (S.acc >= STEP && S.phase === 'run') {
        S.acc -= STEP;
        // 自分を動かす（なぞった分を速さの上限つきで消化）
        if (kx || ky) { S.want.x = kx * SPEED * STEP; S.want.y = ky * SPEED * STEP; }
        var mx = S.want.x, my = S.want.y, d = Math.hypot(mx, my), lim = SPEED * STEP;
        if (d > lim) { mx *= lim / d; my *= lim / d; }
        S.want.x -= mx; S.want.y -= my;
        if (Math.hypot(S.want.x, S.want.y) > 60) { S.want.x *= 0.95; S.want.y *= 0.95; }
        var m = S.me;
        if (!solidAt(m.x + mx, m.y)) m.x += mx; if (!solidAt(m.x, m.y + my)) m.y += my;
        if (Math.hypot(mx, my) > 0.3) { m.fx = mx; m.fy = my; }
        L.warps.forEach(function (wp) { // ワープ：入口に入ると出口へ
          if (!S.warpLock && Math.hypot(m.x - wp.ax, m.y - wp.ay) < 16) {
            E.burst(wp.ax, wp.ay, PURPLE, 16, 160, 3, 0.2); m.x = wp.bx; m.y = wp.by; S.want.x = 0; S.want.y = 0; S.warpLock = wp;
            E.burst(wp.bx, wp.by, '#e5dbff', 20, 200, 3, 0.2); E.ring(wp.bx, wp.by, PURPLE, 50); E.sfx(700, 0.2, 'sine', 0.06, 2.2);
          }
        });
        if (S.warpLock && Math.hypot(m.x - S.warpLock.bx, m.y - S.warpLock.by) > 30) S.warpLock = false;
        S.rec.push([m.x, m.y, m.fx, m.fy]);
        // スイッチと扉
        evalPlates();
        if (S.timerLeft > 0) S.timerLeft = Math.max(0, S.timerLeft - STEP);
        L.doors.forEach(function (dr) {
          var open = dr.timer ? S.timerLeft > 0 : dr.need.every(function (id) { return S.press[id]; }), was = S.door[dr.id] > 0.5;
          S.door[dr.id] += ((open ? 1 : 0) - S.door[dr.id]) * 0.2;
          if (open && !was && S.door[dr.id] > 0.5) { E.sfx(660, 0.12, 'triangle', 0.05, 1.4); E.burst(dr.x + dr.w / 2, dr.y + 10, dr.col, 10, 140, 3, 0.2); }
          // 閉まる扉にはさまらないよう押し出す
          if (S.door[dr.id] < 0.6 && hitRect(m.x, m.y, dr)) m.y = m.y < dr.y + dr.h / 2 ? dr.y - R - 1 : dr.y + dr.h + R + 1;
        });
        // 見回りロボ
        if (moveBot()) {
          S.phase = 'caught'; S.endT = 1.1; E.shake(8); E.flash('#ff6b6b', 0.35); E.sfx(180, 0.3, 'sawtooth', 0.06, 0.5);
          E.burst(m.x, m.y, '#ff8787', 20, 200, 3);
          E.text(210, 380, T({ ja: '見つかった！この回はやり直し', en: 'Spotted! Redo this loop' }), '#ff8787', 22);
          return;
        }
        if (laserHit()) {
          S.phase = 'caught'; S.endT = 1.1; E.shake(8); E.flash(RED, 0.35); E.sfx(240, 0.3, 'sawtooth', 0.06, 2);
          E.burst(m.x, m.y, '#ff8fa3', 20, 200, 3);
          E.text(210, 380, T({ ja: 'レーザーに当たった！この回はやり直し', en: 'Laser hit! Redo this loop' }), '#ff8fa3', 22);
          return;
        }
        // 宝石（2つある面は、同じ回に両方とるとクリア）
        var bs = bodies();
        L.gems.forEach(function (gm, gi) {
          if (S.gotGem[gi]) return;
          for (var j = 0; j < bs.length; j++) if (Math.hypot(bs[j].x - gm.x, bs[j].y - gm.y) < 26) {
            S.gotGem[gi] = 1;
            if (L.gems.length > 1) { E.burst(gm.x, gm.y, '#b8ffe6', 24, 240, 4); E.sfx(988, 0.12, 'triangle', 0.06, 1.5); }
            break;
          }
        });
        if (L.gems.every(function (gm, gi) { return S.gotGem[gi]; })) {
          S.celebrate = 0.001; S.ghosts.push({ rec: S.rec }); S.phase = 'won';
          E.boom(0.3); E.flash('#fff', 0.5); E.shake(10); E.ring(L.gem.x, L.gem.y, '#7ef0c6', 140); E.burst(L.gem.x, L.gem.y, '#b8ffe6', 50, 420, 5); E.burst(L.gem.x, L.gem.y, '#fff', 20, 260, 3);
          E.text(L.gem.x, L.gem.y - 40, T({ ja: (S.ghosts.length) + '人で ゲット！', en: 'Got it with ' + S.ghosts.length + '!' }), '#ffd166', 28);
          return;
        }
        S.step++;
        if (S.step >= NSTEP) { // ループ終わり → 今の自分を記録して、次の自分へ
          S.ghosts.push({ rec: S.rec });
          if (S.ghosts.length >= MAXSELF) { S.phase = 'over'; E.gameOver(); return; }
          S.phase = 'end'; S.endT = 0.9; E.flash('#b197fc', 0.3);
          E.text(210, 380, T({ ja: 'ループ！ ' + (S.ghosts.length + 1) + '人目へ', en: 'LOOP! Self #' + (S.ghosts.length + 1) }), '#d0bfff', 26);
          E.sfx(880, 0.3, 'sine', 0.06, 0.4); E.sfx(440, 0.4, 'sine', 0.05, 0.5, 0.1);
          return;
        }
      }
    },
    draw: function (c, E) {
      // 床
      c.fillStyle = '#1f2a44'; c.fillRect(0, 0, E.W, E.H);
      c.fillStyle = '#e9e4d8'; c.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
      for (var gx = X0; gx < X1; gx += 31) for (var gy = Y0; gy < Y1; gy += 31) { c.fillStyle = ((gx + gy) / 31) % 2 ? '#e2dccd' : '#ece7dc'; c.fillRect(gx, gy, Math.min(31, X1 - gx), Math.min(31, Y1 - gy)); }
      // 宝石のまわりのじゅうたん
      L.gems.forEach(function (gm) { c.fillStyle = 'rgba(126,240,198,.22)'; c.beginPath(); c.arc(gm.x, gm.y, 52, 0, 6.283); c.fill(); });
      // スタート
      c.strokeStyle = 'rgba(80,60,160,.35)'; c.lineWidth = 3; c.setLineDash([6, 6]); c.beginPath(); c.arc(L.start.x, L.start.y, 22, 0, 6.283); c.stroke(); c.setLineDash([]);
      E.outlined(c, 'START', L.start.x, L.start.y + 30, 11, '#b197fc');
      // スイッチ
      L.plates.forEach(function (p) {
        if (!p.stop) return; var z = p.laser, ex = z.x + z.dir * 4; // 停止ボタンと発射口を点線でつなぐ
        c.strokeStyle = RED; c.globalAlpha = S.press[p.id] ? 0.8 : 0.45; c.lineWidth = 2; c.setLineDash([4, 5]);
        c.beginPath(); c.moveTo(p.x, p.y - 14); c.lineTo(p.x, z.y + 12); c.lineTo(ex, z.y + 12); c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
      });
      L.plates.forEach(function (p) { drawPlate(c, p.x, p.y, p, !!S.press[p.id] || (p.timer && S.timerLeft > 0), 1); });
      // ワープ（入口→出口を点線で結ぶ）
      L.warps.forEach(function (wp) {
        c.strokeStyle = 'rgba(151,117,250,.45)'; c.lineWidth = 3; c.setLineDash([3, 9]); c.beginPath(); c.moveTo(wp.ax, wp.ay); c.quadraticCurveTo(wp.ax + 60, (wp.ay + wp.by) / 2, wp.bx, wp.by); c.stroke(); c.setLineDash([]);
        c.save(); c.translate(wp.ax, wp.ay); c.rotate(E.t * 3);
        c.fillStyle = '#3b2f7a'; c.beginPath(); c.arc(0, 0, 20, 0, 6.283); c.fill();
        c.strokeStyle = PURPLE; c.lineWidth = 3; for (var q = 0; q < 3; q++) { c.beginPath(); c.arc(0, 0, 6 + q * 5, q * 2, q * 2 + 4); c.stroke(); }
        c.restore();
        c.strokeStyle = PURPLE; c.lineWidth = 3; c.globalAlpha = 0.5 + 0.3 * Math.sin(E.t * 4); c.beginPath(); c.arc(wp.bx, wp.by, 17, 0, 6.283); c.stroke(); c.globalAlpha = 1;
        E.outlined(c, T({ ja: '出口', en: 'EXIT' }), wp.bx, wp.by + 28, 11, '#d0bfff');
      });
      // 見回りロボの通り道
      if (L.robot) { c.strokeStyle = 'rgba(224,49,49,.25)'; c.lineWidth = 2; c.setLineDash([4, 8]); c.beginPath(); c.moveTo(L.robot.x0, L.robot.y); c.lineTo(L.robot.x1, L.robot.y); c.stroke(); c.setLineDash([]); }
      // 過去の自分の通り道（待っている間だけ）
      if (S.phase === 'ready' || S.phase === 'end' || S.phase === 'caught') S.ghosts.forEach(function (g, i) {
        c.strokeStyle = 'hsla(' + HUE[i % 10] + ',80%,55%,.35)'; c.lineWidth = 3; c.beginPath();
        for (var k = 0; k < g.rec.length; k += 4) c[k ? 'lineTo' : 'moveTo'](g.rec[k][0], g.rec[k][1]); c.stroke();
      });
      // 壁と木箱
      L.walls.forEach(function (w) {
        if (w.crate) { c.fillStyle = '#b07a43'; c.fillRect(w.x, w.y, w.w, w.h); c.strokeStyle = '#7a4f24'; c.lineWidth = 3; c.strokeRect(w.x + 2, w.y + 2, w.w - 4, w.h - 4); c.beginPath(); c.moveTo(w.x + 4, w.y + 4); c.lineTo(w.x + w.w - 4, w.y + w.h - 4); c.stroke(); }
        else { c.fillStyle = '#4b5470'; c.fillRect(w.x, w.y, w.w, w.h); c.fillStyle = '#6b7594'; c.fillRect(w.x, w.y, w.w, 5); }
      });
      c.strokeStyle = '#4b5470'; c.lineWidth = 8; c.strokeRect(X0 - 4, Y0 - 4, X1 - X0 + 8, Y1 - Y0 + 8);
      // レーザー（過去の自分でさえぎられる）
      L.lasers.forEach(function (z) {
        var e = S.phase === 'run' || S.phase === 'won' ? beamEnd(z) : z.x2, fl = 0.7 + 0.3 * Math.sin(E.t * 20);
        if ((z.need || z.stop) && e === z.x) { c.strokeStyle = z.col; c.globalAlpha = 0.35; c.lineWidth = 2; c.setLineDash([4, 6]); c.beginPath(); c.moveTo(z.x, z.y); c.lineTo(z.x2, z.y); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; }
        c.strokeStyle = 'rgba(255,45,85,.25)'; c.lineWidth = 10; c.beginPath(); c.moveTo(z.x, z.y); c.lineTo(e, z.y); c.stroke();
        c.globalAlpha = fl; c.strokeStyle = RED; c.lineWidth = 3; c.beginPath(); c.moveTo(z.x, z.y); c.lineTo(e, z.y); c.stroke(); c.globalAlpha = 1;
        c.fillStyle = z.need ? z.col : '#495057'; c.fillRect(z.x - (z.dir > 0 ? 2 : 10), z.y - 9, 12, 18);
        if (z.need) { c.strokeStyle = '#fff'; c.lineWidth = 2; c.strokeRect(z.x - (z.dir > 0 ? 2 : 10), z.y - 9, 12, 18); }
        c.fillStyle = RED; c.beginPath(); c.arc(z.x + z.dir * 4, z.y, 3.5, 0, 6.283); c.fill();
        if (e !== z.x2) { c.fillStyle = '#fff'; c.globalAlpha = fl; c.beginPath(); c.arc(e, z.y, 5, 0, 6.283); c.fill(); c.globalAlpha = 1; }
      });
      // 扉（左右にスライド）
      L.doors.forEach(function (d) {
        var o = Math.max(0, Math.min(1, S.door[d.id])), half = d.w / 2 * (1 - o);
        c.fillStyle = d.col; c.fillRect(d.x, d.y + 3, half, d.h - 6); c.fillRect(d.x + d.w - half, d.y + 3, half, d.h - 6);
        c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(d.x, d.y + 3, half, 4); c.fillRect(d.x + d.w - half, d.y + 3, half, 4);
        if (o < 0.5) { var lx = d.x + d.w / 2, ly = d.y + d.h / 2; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(lx, ly - 2, 3.5, Math.PI, 0); c.stroke(); c.fillStyle = '#fff'; c.fillRect(lx - 5, ly - 2, 10, 7); }
        if (d.timer && S.timerLeft > 0) E.outlined(c, S.timerLeft.toFixed(1), d.x + d.w / 2, d.y + d.h + 18, 16, YELLOW);
      });
      // 宝石
      var bob = Math.sin(E.t * 3) * 4;
      L.gems.forEach(function (gm, gi) {
      c.save(); c.translate(gm.x, gm.y + bob); if (S.gotGem[gi] && !S.celebrate) c.globalAlpha = 0.45;
      var gl = c.createRadialGradient(0, 0, 4, 0, 0, 46); gl.addColorStop(0, 'rgba(126,240,198,.7)'); gl.addColorStop(1, 'rgba(126,240,198,0)'); c.fillStyle = gl; c.beginPath(); c.arc(0, 0, 46, 0, 6.283); c.fill();
      c.fillStyle = '#38d9a9'; c.beginPath(); c.moveTo(0, -20); c.lineTo(16, -6); c.lineTo(0, 20); c.lineTo(-16, -6); c.closePath(); c.fill();
      c.fillStyle = '#c3fae8'; c.beginPath(); c.moveTo(0, -20); c.lineTo(6, -6); c.lineTo(0, 8); c.lineTo(-9, -6); c.closePath(); c.fill();
      c.strokeStyle = '#087f5b'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -20); c.lineTo(16, -6); c.lineTo(0, 20); c.lineTo(-16, -6); c.closePath(); c.stroke();
      c.restore();
      if (S.gotGem[gi] && !S.celebrate && L.gems.length > 1) E.outlined(c, '✓', gm.x, gm.y - 30, 18, '#7ef0c6');
      });
      // 見回りロボ
      if (S.bot) drawRobot(c, S.bot.x, L.robot.y, S.bot.dir, 1);
      // 過去の自分
      var jump = S.celebrate ? Math.abs(Math.sin(S.celebrate * 12)) * 10 : 0, idle = S.phase === 'ready' || S.phase === 'end' || S.phase === 'caught';
      S.ghosts.forEach(function (g, i) {
        var p = idle ? g.rec[0] : ghostPos(g);
        drawBot(c, p[0], p[1] - jump, i + 1, p[2], p[3], 1, false);
      });
      // 今の自分
      if (S.phase !== 'won') drawBot(c, S.me.x, S.me.y - jump, S.ghosts.length + 1, S.me.fx, S.me.fy, 1, true);
      // 待機中の案内
      if (S.phase === 'ready') { // スタート位置のそばに小さく
        var rb = 0.6 + 0.4 * Math.sin(E.t * 5);
        c.globalAlpha = rb; E.outlined(c, T({ ja: 'なぞってスタート', en: 'Drag to start' }), L.start.x + 108, L.start.y, 14, '#ffd166'); c.globalAlpha = 1;
      }
      // 残り時間のリング（自分の上）
      if (S.phase === 'run') {
        var k = 1 - S.step / NSTEP; c.strokeStyle = k < 0.25 ? '#ff6b6b' : '#7048e8'; c.lineWidth = 4; c.beginPath(); c.arc(S.me.x, S.me.y, R + 7, -Math.PI / 2, -Math.PI / 2 + k * 6.283); c.stroke();
      }
      // 下：やることの帯とボタン
      c.fillStyle = '#1f2a44'; c.fillRect(0, 612, E.W, 108);
      var hl = S.hint || 0, tipText = hl ? '💡 ' + T(L.hints[hl - 1]) : T(L.goal);
      c.fillStyle = hl ? 'rgba(255,209,102,.22)' : 'rgba(255,255,255,.08)'; c.fillRect(12, 616, E.W - 70, 34);
      fitText(c, tipText, 12 + (E.W - 70) / 2, 634, E.W - 84, 15, hl ? '#ffd166' : '#e9ecef');
      var stuck = !hl && S.ghosts.length >= L.par + 1, hp = stuck ? 0.5 + 0.5 * Math.sin(E.t * 6) : 0;
      c.fillStyle = hl >= L.hints.length ? 'rgba(255,255,255,.12)' : 'rgba(255,209,102,' + (0.35 + 0.4 * hp) + ')';
      c.beginPath(); if (c.roundRect) c.roundRect(BTN_HINT.x, BTN_HINT.y, BTN_HINT.w, BTN_HINT.h, 9); else c.rect(BTN_HINT.x, BTN_HINT.y, BTN_HINT.w, BTN_HINT.h); c.fill();
      c.font = '20px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.fillText('💡', BTN_HINT.x + BTN_HINT.w / 2, BTN_HINT.y + BTN_HINT.h / 2 + 1);
      button(c, BTN_UNDO, T({ ja: '↶ 1人前に戻す', en: '↶ Undo self' }), S.ghosts.length > 0, S.btn === 'undo');
      button(c, BTN_RETRY, T({ ja: '⟲ この回をやり直す', en: '⟲ Redo loop' }), true, S.btn === 'retry');
      E.outlined(c, (S.ghosts.length + 1) + '/' + MAXSELF, 210, 674, 20, '#fff');
      c.font = '700 11px system-ui'; c.fillStyle = 'rgba(255,255,255,.6)'; c.textAlign = 'center'; c.fillText(T({ ja: '人目', en: 'self' }), 210, 696);
    }
  });

  function fitText(c, t, x, y, maxW, size, col) {
    var s = size; c.font = '800 ' + s + 'px system-ui, sans-serif';
    while (s > 10 && c.measureText && c.measureText(t).width > maxW) { s--; c.font = '800 ' + s + 'px system-ui, sans-serif'; }
    c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, x, y);
  }
  function drawArrow(c, x, y, s) {
    c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = '#ffd166'; c.strokeStyle = '#7a4b00'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(-7, -16); c.lineTo(7, -16); c.lineTo(7, -4); c.lineTo(14, -4); c.lineTo(0, 10); c.lineTo(-14, -4); c.lineTo(-7, -4); c.closePath(); c.fill(); c.stroke(); c.restore();
  }
  function drawRobot(c, x, y, dir, s) {
    c.save(); c.translate(x, y); c.scale(s, s);
    // 見ている向きの光
    c.fillStyle = 'rgba(255,107,107,.22)'; c.beginPath(); c.moveTo(dir * 8, 0); c.lineTo(dir * 52, -16); c.lineTo(dir * 52, 16); c.closePath(); c.fill();
    c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(0, RR - 2, RR, 5, 0, 0, 6.283); c.fill();
    c.fillStyle = '#e03131'; c.beginPath(); if (c.roundRect) c.roundRect(-RR, -RR, RR * 2, RR * 2, 7); else c.rect(-RR, -RR, RR * 2, RR * 2); c.fill();
    c.strokeStyle = '#7a1010'; c.lineWidth = 2.5; c.stroke();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(dir * 5, -3, 6, 0, 6.283); c.fill();
    c.fillStyle = '#212529'; c.beginPath(); c.arc(dir * 7, -3, 3, 0, 6.283); c.fill();
    c.fillStyle = '#ffd43b'; c.beginPath(); c.arc(0, -RR - 4, 3.5, 0, 6.283); c.fill(); c.fillRect(-1, -RR - 3, 2, 4);
    c.restore();
  }

  function button(c, b, label, on, pressed) {
    c.globalAlpha = on ? 1 : 0.4; c.fillStyle = pressed ? '#5f3dc4' : '#7048e8';
    c.beginPath(); if (c.roundRect) c.roundRect(b.x, b.y, b.w, b.h, 14); else c.rect(b.x, b.y, b.w, b.h); c.fill();
    c.fillStyle = '#fff'; c.font = '800 15px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(label, b.x + b.w / 2, b.y + b.h / 2 + 1); c.globalAlpha = 1;
  }
  function drawPlate(c, x, y, p, on, s) {
    c.save(); c.translate(x, y); c.scale(s, s);
    c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.ellipse(0, 3, 24, 16, 0, 0, 6.283); c.fill();
    c.fillStyle = on ? p.col : '#8d8a83'; c.beginPath(); c.ellipse(0, on ? 2 : 0, 21, 14, 0, 0, 6.283); c.fill();
    c.strokeStyle = p.col; c.lineWidth = 3; c.stroke();
    if (p.stop) { c.fillStyle = on ? '#fff' : RED; c.fillRect(-6, on ? -3 : -5, 12, 9); if (s === 1) { var lb = T({ ja: '停止', en: 'STOP' }); if (p.lab === 'r') E.outlined(c, lb, 27, 1, 12, RED, 'left'); else if (p.lab === 'l') E.outlined(c, lb, -27, 1, 12, RED, 'right'); else E.outlined(c, lb, 0, 28, 12, RED); } }
    if (p.timer) { c.strokeStyle = on ? '#fff' : '#5c4a00'; c.lineWidth = 2.5; c.beginPath(); c.arc(0, -1, 8, 0, 6.283); c.moveTo(0, -1); c.lineTo(0, -6); c.moveTo(0, -1); c.lineTo(4, 1); c.stroke(); }
    if (on) { c.globalAlpha = 0.35 + 0.2 * Math.sin(E.t * 10); c.fillStyle = '#fff'; c.beginPath(); c.ellipse(0, 2, 14, 8, 0, 0, 6.283); c.fill(); c.globalAlpha = 1; }
    c.restore();
  }
  // 自分（丸いロボ）。n=何人目
  function drawBot(c, x, y, n, fx, fy, s, live) {
    var h = HUE[(n - 1) % 10], a = Math.atan2(fy || -1, fx || 0);
    c.save(); c.translate(x, y); c.scale(s, s);
    c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(0, R - 2, R, 5, 0, 0, 6.283); c.fill();
    if (!live) c.globalAlpha = 0.82;
    c.fillStyle = 'hsl(' + h + ',75%,58%)'; c.beginPath(); c.arc(0, 0, R, 0, 6.283); c.fill();
    c.strokeStyle = live ? '#fff' : 'hsl(' + h + ',60%,35%)'; c.lineWidth = live ? 3 : 2; c.stroke();
    c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.arc(-4, -5, 5, 0, 6.283); c.fill();
    // 目（進む向き）
    var ex = Math.cos(a) * 5, ey = Math.sin(a) * 5;
    c.fillStyle = '#fff'; c.beginPath(); c.arc(ex - 3.5, ey - 1, 3.6, 0, 6.283); c.arc(ex + 3.5, ey - 1, 3.6, 0, 6.283); c.fill();
    c.fillStyle = '#212529'; c.beginPath(); c.arc(ex - 3.5 + Math.cos(a) * 1.3, ey - 1 + Math.sin(a) * 1.3, 1.8, 0, 6.283); c.arc(ex + 3.5 + Math.cos(a) * 1.3, ey - 1 + Math.sin(a) * 1.3, 1.8, 0, 6.283); c.fill();
    c.globalAlpha = 1;
    // 番号
    c.fillStyle = live ? '#ffd166' : 'rgba(30,20,60,.75)'; c.beginPath(); c.arc(R - 2, -R + 2, 7.5, 0, 6.283); c.fill();
    c.fillStyle = live ? '#3b2a00' : '#fff'; c.font = '900 10px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, R - 2, -R + 2.5);
    c.restore();
  }
})();
