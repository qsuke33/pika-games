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
    id: 'loop', emoji: '🔁', STAGES: 15, tapStart: true, look: { hud: 'light' },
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
      var laserIc = function (c, x, y) { [['rgba(255,45,85,.35)', 8], ['#e8103f', 4], ['#ffe6ec', 1.4]].forEach(function (q) { c.strokeStyle = q[0]; c.lineWidth = q[1]; c.beginPath(); c.moveTo(x - 9, y); c.lineTo(x + 15, y); c.stroke(); }); A.stamp(c, A.spr('loop-emI', 16, 22, function (k) { emitter(k, 0, 0, null, 1); }), x - 11, y, 0.85); };
      var warpIc = function (c, x, y) { warpHole(c, x, y, 0.62); };
      if (st === 6) return [{ text: T({ ja: 'レーザー：さわるとやり直し', en: 'Laser: touching it resets the loop' }), icon: laserIc },
        { text: T({ ja: '赤い停止ボタンに乗ると止まる', en: 'Step on the red stop button to stop the laser' }), icon: function (c, x, y) { drawPlate(c, x, y, { col: RED, stop: true }, false, 0.7); } }];
      if (st === 7) return [{ text: T({ ja: 'ワープ：紫の穴から出口へ飛ぶ', en: 'Warp: the purple hole sends you to its exit' }), icon: warpIc }];
      if (st === 8) return [{ text: T({ ja: '宝石2つ：同じ回に両方とればクリア', en: 'Two gems: both in the same loop' }), icon: function (c, x, y) { [-8, 8].forEach(function (o) { A.stamp(c, gemSpr(), x + o, y, 0.5); }); } }];
      if (st === 9) return [{ text: T({ ja: 'ワープとレーザーの組み合わせ', en: 'Warps and lasers together' }), icon: warpIc }];
      if (st === 10) return [{ text: T({ ja: '最終面：ロボ・スイッチ・レーザーぜんぶ', en: 'Final: bot, switches and laser' }), icon: laserIc }];
      var cLaserIc = function (c, x, y) { [['rgba(255,45,85,.35)', 8], ['#e8103f', 4], ['#ffe6ec', 1.4]].forEach(function (q) { c.strokeStyle = q[0]; c.lineWidth = q[1]; c.beginPath(); c.moveTo(x - 8, y - 4); c.lineTo(x + 16, y - 4); c.stroke(); }); emitter(c, x - 11, y - 3, BLUE, 1); drawPlate(c, x + 5, y + 9, { col: BLUE }, false, 0.4); };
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
      var i;
      c.fillStyle = THEME[theme()].top; c.fillRect(-20, -20, 460, 760); A.put(c, room(), 0, 92);
      // 停止ボタンと発射口を点線でつなぐ
      L.plates.forEach(function (p) {
        if (!p.stop) return; var z = p.laser, ex = z.x + z.dir * 4;
        c.beginPath(); c.moveTo(p.x, p.y - 14); c.lineTo(p.x, z.y + 12); c.lineTo(ex, z.y + 12); c.globalAlpha = S.press[p.id] ? 0.95 : 0.65; c.setLineDash([4, 5]); c.strokeStyle = RED; c.lineWidth = 2.4; c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
      });
      L.plates.forEach(function (p) { drawPlate(c, p.x, p.y, p, !!S.press[p.id] || (p.timer && S.timerLeft > 0), 1); });
      // ワープ（入口→出口を点線で結ぶ）
      L.warps.forEach(function (wp) {
        c.beginPath(); c.moveTo(wp.ax, wp.ay); c.quadraticCurveTo(wp.ax + 60, (wp.ay + wp.by) / 2, wp.bx, wp.by); c.lineCap = 'round'; c.setLineDash([0.1, 11]); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 6; c.stroke(); c.strokeStyle = 'rgba(112,72,232,.8)'; c.lineWidth = 3.6; c.stroke(); c.setLineDash([]); c.lineCap = 'butt';
        warpHole(c, wp.ax, wp.ay, 1); var pa = 0.5 + 0.3 * Math.sin(E.t * 4);
        A.glow(c, wp.bx, wp.by, 30, PURPLE, 0.3 + pa * 0.4); A.stamp(c, A.spr('loop-exit', 44, 44, function (k) { k.strokeStyle = 'rgba(50,30,110,.5)'; k.lineWidth = 6; k.beginPath(); k.arc(0.6, 1, 17, 0, 6.283); k.stroke(); k.strokeStyle = '#8f6bf5'; k.lineWidth = 4.4; k.beginPath(); k.arc(0, 0, 17, 0, 6.283); k.stroke(); k.strokeStyle = '#e8deff'; k.lineWidth = 1.4; k.beginPath(); k.arc(-0.4, -0.6, 17.4, 0, 6.283); k.stroke(); k.fillStyle = 'rgba(151,117,250,.2)'; k.beginPath(); k.arc(0, 0, 15, 0, 6.283); k.fill(); }), wp.bx, wp.by);
        E.outlined(c, T({ ja: '出口', en: 'EXIT' }), wp.bx, wp.by + 28, 11, '#d0bfff');
      });
      // 見回りロボの通り道
      if (L.robot) { c.strokeStyle = 'rgba(214,40,40,.5)'; c.lineWidth = 2.4; c.setLineDash([5, 8]); c.beginPath(); c.moveTo(L.robot.x0, L.robot.y); c.lineTo(L.robot.x1, L.robot.y); c.stroke(); c.setLineDash([]); }
      // 過去の自分の通り道（待っている間だけ）
      if (S.phase === 'ready' || S.phase === 'end' || S.phase === 'caught') S.ghosts.forEach(function (g, i) {
        c.beginPath(); for (var k = 0; k < g.rec.length; k += 4) c[k ? 'lineTo' : 'moveTo'](g.rec[k][0], g.rec[k][1]);
        c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 5; c.stroke(); c.strokeStyle = 'hsla(' + HUE[i % 10] + ',80%,48%,.6)'; c.lineWidth = 3; c.stroke();
      });
      // レーザー（過去の自分でさえぎられる）
      L.lasers.forEach(function (z) {
        var e = S.phase === 'run' || S.phase === 'won' ? beamEnd(z) : z.x2, fl = 0.7 + 0.3 * Math.sin(E.t * 20);
        if ((z.need || z.stop) && e === z.x) { c.strokeStyle = z.col || RED; c.globalAlpha = 0.5; c.lineWidth = 2; c.setLineDash([4, 6]); c.beginPath(); c.moveTo(z.x, z.y); c.lineTo(z.x2, z.y); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; }
        if (e !== z.x) {
          c.beginPath(); c.moveTo(z.x, z.y); c.lineTo(e, z.y); c.strokeStyle = 'rgba(255,45,85,.16)'; c.lineWidth = 16; c.stroke(); c.strokeStyle = 'rgba(255,45,85,.34)'; c.lineWidth = 9; c.stroke();
          c.strokeStyle = '#e8103f'; c.lineWidth = 4.4; c.stroke(); c.globalAlpha = fl; c.strokeStyle = '#ffe6ec'; c.lineWidth = 1.7; c.stroke(); c.globalAlpha = 1;
        }
        emitter(c, z.x + z.dir * 4, z.y, z.need ? z.col : null, z.dir); if (e !== z.x) A.glow(c, z.x + z.dir * (z.need ? 14 : 8), z.y, 13, '#ff4d70', 0.8 * fl);
        if (e !== z.x2 && e !== z.x) { A.glow(c, e, z.y, 17, '#ff4d70', fl); c.fillStyle = '#fff'; c.globalAlpha = fl; c.beginPath(); c.arc(e, z.y, 4.4, 0, 6.283); c.fill(); c.globalAlpha = 1; }
      });
      // 扉（左右にスライド）
      L.doors.forEach(function (d) {
        var o = Math.max(0, Math.min(1, S.door[d.id])), hw = d.w / 2, half = hw * (1 - o), s = doorSpr(d.col, d.w);
        if (half > 0.5) { c.drawImage(s, (hw - half) * 2, 0, half * 2, 48, d.x, d.y - 1, half, 24); c.drawImage(s, d.w, 0, half * 2, 48, d.x + d.w - half, d.y - 1, half, 24); }
        if (o < 0.5) A.stamp(c, A.spr('loop-lock', 20, 20, function (k) { k.fillStyle = 'rgba(15,25,40,.5)'; k.beginPath(); k.arc(0, 0, 8, 0, 6.283); k.fill(); k.strokeStyle = '#fff'; k.lineWidth = 2; k.beginPath(); k.arc(0, -2, 3.2, Math.PI, 0); k.stroke(); k.fillStyle = '#fff'; E.rr(k, -5, -2, 10, 7.4, 1.6); k.fill(); k.fillStyle = '#33445a'; k.beginPath(); k.arc(0, 1.4, 1.3, 0, 6.283); k.fill(); }), d.x + d.w / 2, d.y + d.h / 2 - 1);
        if (d.timer && S.timerLeft > 0) E.outlined(c, S.timerLeft.toFixed(1), d.x + d.w / 2, d.y + d.h + 18, 16, YELLOW);
      });
      // 宝石
      var bob = Math.sin(E.t * 3) * 4;
      L.gems.forEach(function (gm, gi) {
        var got = S.gotGem[gi] && !S.celebrate, k = got ? 0.45 : 1;
        A.soft(c, gm.x + 2, gm.y + 19, 13, 4, 0.3 * k); A.glow(c, gm.x, gm.y + bob, 50, '#4de8b6', 0.8 * k); A.stamp(c, gemSpr(), gm.x, gm.y + bob, 1, 0, k);
        if (!got) for (i = 0; i < 3; i++) { var tw = Math.max(0, Math.sin(E.t * 2.4 + i * 2.1)); if (tw > 0.05) A.stamp(c, A.spr('loop-twinkle', 20, 20, function (q) { q.fillStyle = '#fff'; q.beginPath(); for (var j = 0; j < 8; j++) { var a = j * 0.7854, r = j % 2 ? 1.6 : 9; q.lineTo(Math.cos(a) * r, Math.sin(a) * r); } q.closePath(); q.fill(); }), gm.x + [-13, 14, 3][i], gm.y + bob + [-11, 2, -20][i], tw * 0.8); }
        if (S.gotGem[gi] && !S.celebrate && L.gems.length > 1) E.outlined(c, '✓', gm.x, gm.y - 30, 18, '#7ef0c6');
      });
      // 見回りロボ
      if (S.bot) drawRobot(c, S.bot.x, L.robot.y, S.bot.dir, 1);
      // 過去の自分
      var jump = S.celebrate ? Math.abs(Math.sin(S.celebrate * 12)) * 10 : 0, idle = S.phase === 'ready' || S.phase === 'end' || S.phase === 'caught';
      S.ghosts.forEach(function (g, i) {
        var p = idle ? g.rec[0] : ghostPos(g), q = idle ? p : g.rec[Math.max(0, Math.min(S.step, g.rec.length - 1) - 1)];
        drawBot(c, p[0], p[1] - jump, i + 1, p[2], p[3], 1, false, p[0] !== q[0] || p[1] !== q[1]);
      });
      // 残り時間のリング（自分のまわり。番号札はその上）
      if (S.phase === 'run') {
        var k = 1 - S.step / NSTEP; c.beginPath(); c.arc(S.me.x, S.me.y, R + 7, -Math.PI / 2, -Math.PI / 2 + k * 6.283); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 6.4; c.stroke(); c.strokeStyle = k < 0.25 ? '#f03e3e' : '#7048e8'; c.lineWidth = 4; c.stroke();
      }
      // 今の自分
      if (S.phase !== 'won') { var n = S.rec.length, q = n > 1 ? S.rec[n - 2] : null; drawBot(c, S.me.x, S.me.y - jump, S.ghosts.length + 1, S.me.fx, S.me.fy, 1, true, S.phase === 'run' && q && (q[0] !== S.me.x || q[1] !== S.me.y)); }
      // 待機中の案内
      if (S.phase === 'ready') { // スタート位置のそばに小さく
        var rb = 0.6 + 0.4 * Math.sin(E.t * 5);
        c.globalAlpha = rb; E.outlined(c, T({ ja: 'なぞってスタート', en: 'Drag to start' }), L.start.x + 108, L.start.y, 14, '#ffd166'); c.globalAlpha = 1;
      }
      // 下：やることの帯とボタン
      var hl = S.hint || 0, tipText = hl ? '💡 ' + T(L.hints[hl - 1]) : T(L.goal);
      A.put(c, desk(), 0, 610); if (hl) { c.fillStyle = 'rgba(255,209,102,.2)'; E.rr(c, 12, 616, E.W - 70, 34, 8); c.fill(); }
      fitText(c, tipText, 12 + (E.W - 70) / 2, 634, E.W - 84, 15, hl ? '#ffd166' : '#f1f5f9');
      var stuck = !hl && S.ghosts.length >= L.par + 1, hp = stuck ? 0.5 + 0.5 * Math.sin(E.t * 6) : 0;
      if (hp > 0.02) A.glow(c, BTN_HINT.x + 23, BTN_HINT.y + 17, 48, '#ffd166', hp);
      knob(c, BTN_HINT, hl >= L.hints.length ? '#6b7686' : '#e8a92c', 9);
      c.font = '20px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.fillText('💡', BTN_HINT.x + BTN_HINT.w / 2, BTN_HINT.y + BTN_HINT.h / 2 + 1);
      button(c, BTN_UNDO, T({ ja: '↶ 1人前に戻す', en: '↶ Undo self' }), S.ghosts.length > 0, S.btn === 'undo');
      button(c, BTN_RETRY, T({ ja: '⟲ この回をやり直す', en: '⟲ Redo loop' }), true, S.btn === 'retry');
      E.outlined(c, (S.ghosts.length + 1) + '/' + MAXSELF, 210, 674, 20, '#fff');
      E.label(c, T({ ja: '人目', en: 'self' }), 210, 693, 11, 'rgba(255,255,255,.75)', 'center', 700);
    }
  });

  /* ---- 絵。部屋（床・壁・木箱・台座）は面ごとに1枚の作り置き。3面ごとに建物が変わる ---- */
  var art = { L: null, cv: null };
  var THEME = [
    { floor: 'stone', top: '#7f93b3', front: '#4f6181', trim: '#f4efe2' },   // 石灰岩の美術館
    { floor: 'oak', top: '#6f9a86', front: '#3f6656', trim: '#f0e2c0' },     // 木の床の展示室
    { floor: 'marble', top: '#5f7fb4', front: '#35507f', trim: '#f2d58c' },  // 大理石の広間
    { floor: 'sand', top: '#8b7259', front: '#584331', trim: '#e9cf98' },    // 砂岩の宝物庫
    { floor: 'carpet', top: '#7d5238', front: '#4c2d1c', trim: '#e6c078' }   // じゅうたんの金庫室
  ];
  function theme() { return Math.floor((Math.min(15, E.stage || 1) - 1) / 3); }
  function hsl(h, s, l) { var a = s * Math.min(l, 1 - l), f = function (n) { var k = (n + h / 30) % 12; return 255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))); }; return [f(0), f(8), f(4)]; }
  function room() {
    if (art.L === L) return art.cv;
    art.L = L; return art.cv = A.layer(420, 520, function (c) {
      c.translate(0, -92); var t = THEME[theme()], r = A.rng(E.stage * 7 + 3), W = X1 - X0, H = Y1 - Y0, i, g;
      floor(c, t.floor, r); A.mottle(c, X0, Y0, W, H, E.stage + 4, 0.1, 110);
      // 高い窓から入る日ざし（格子の影つき）
      c.save(); c.beginPath(); c.rect(X0, Y0, W, H); c.clip(); g = c.createLinearGradient(0, Y0, 0, Y1); g.addColorStop(0, 'rgba(255,247,214,.5)'); g.addColorStop(1, 'rgba(255,247,214,.1)'); c.fillStyle = g;
      [40, 165, 290].forEach(function (x) { for (i = 0; i < 2; i++) for (var j = 0; j < 4; j++) { var y = Y0 + 14 + j * 112, sx = x + i * 38 + (y - Y0) * 0.34; c.beginPath(); c.moveTo(sx, y); c.lineTo(sx + 33, y); c.lineTo(sx + 33 + 36, y + 106); c.lineTo(sx + 36, y + 106); c.fill(); } });
      // 宝石のまわりの丸いじゅうたんと台座
      L.gems.forEach(function (gm) {
        A.soft(c, gm.x + 2, gm.y + 3, 56, 55, 0.3); c.fillStyle = '#d8b45e'; c.beginPath(); c.arc(gm.x, gm.y, 52, 0, 6.283); c.fill(); c.save(); c.beginPath(); c.arc(gm.x, gm.y, 49.5, 0, 6.283); c.clip(); A.fill(c, 'fabric', '#7fcab0', gm.x - 52, gm.y - 52, 104, 104); c.restore();
        c.strokeStyle = 'rgba(255,248,220,.75)'; c.lineWidth = 1.6; [44, 28].forEach(function (q) { c.beginPath(); c.arc(gm.x, gm.y, q, 0, 6.283); c.stroke(); }); c.strokeStyle = 'rgba(30,110,86,.35)'; for (i = 0; i < 24; i++) { var a = i * 0.2618; c.beginPath(); c.moveTo(gm.x + Math.cos(a) * 31, gm.y + Math.sin(a) * 31); c.lineTo(gm.x + Math.cos(a + 0.13) * 41, gm.y + Math.sin(a + 0.13) * 41); c.lineTo(gm.x + Math.cos(a + 0.26) * 31, gm.y + Math.sin(a + 0.26) * 31); c.stroke(); }
        A.soft(c, gm.x + 4, gm.y + 26, 26, 11, 0.55); g = c.createLinearGradient(gm.x - 20, 0, gm.x + 20, 0); g.addColorStop(0, '#fffdf6'); g.addColorStop(0.5, '#d9d2c2'); g.addColorStop(1, '#948b7c'); c.fillStyle = g; c.beginPath(); c.ellipse(gm.x, gm.y + 25, 20, 8, 0, 0, 3.1416); c.lineTo(gm.x - 18, gm.y + 17); c.lineTo(gm.x + 18, gm.y + 17); c.fill();
        c.fillStyle = '#fbf6ea'; c.beginPath(); c.ellipse(gm.x, gm.y + 17, 19, 8, 0, 0, 6.283); c.fill(); c.strokeStyle = '#c9a552'; c.lineWidth = 1.2; c.stroke(); c.fillStyle = '#a83a54'; c.beginPath(); c.ellipse(gm.x, gm.y + 17, 14, 5.4, 0, 0, 6.283); c.fill(); c.fillStyle = 'rgba(255,190,200,.35)'; c.beginPath(); c.ellipse(gm.x - 4, gm.y + 15.4, 7, 2, 0, 0, 6.283); c.fill();
      });
      c.restore();
      // スタートの足もとの印
      c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 5; c.beginPath(); c.arc(L.start.x, L.start.y, 22, 0, 6.283); c.stroke(); c.setLineDash([6, 6]); c.strokeStyle = 'rgba(112,72,232,.85)'; c.lineWidth = 3; c.stroke(); c.setLineDash([]); E.outlined(c, 'START', L.start.x, L.start.y + 30, 11, '#b197fc');
      // 壁ぎわの影：上と左は外がわの壁の影
      [[X0, Y0, W, 20, 0, 1, 0.42], [X0, Y0, 15, H, 1, 0, 0.32], [X0, Y1 - 6, W, 6, 0, -1, 0.14]].forEach(function (s) { g = s[4] ? c.createLinearGradient(s[0], 0, s[0] + s[2], 0) : s[5] > 0 ? c.createLinearGradient(0, s[1], 0, s[1] + s[3]) : c.createLinearGradient(0, s[1] + s[3], 0, s[1]); g.addColorStop(0, 'rgba(20,30,52,' + s[6] + ')'); g.addColorStop(1, 'rgba(20,30,52,0)'); c.fillStyle = g; c.fillRect(s[0], s[1], s[2], s[3]); });
      L.walls.forEach(function (w) { c.save(); c.beginPath(); c.rect(X0, Y0, W, H); c.clip(); c.fillStyle = 'rgba(20,30,52,.13)'; for (i = 1; i < 5; i++) { c.beginPath(); c.moveTo(w.x + i, w.y + w.h); c.lineTo(w.x + w.w, w.y + w.h); c.lineTo(w.x + w.w, w.y + i); c.lineTo(w.x + w.w + i * 2.4, w.y + i * 2.4); c.lineTo(w.x + w.w + i * 2.4, w.y + w.h + i * 2.6); c.lineTo(w.x + i * 2.4, w.y + w.h + i * 2.6); c.fill(); } c.restore(); });
      L.doors.forEach(function (d) { c.fillStyle = 'rgba(255,255,255,.22)'; c.fillRect(d.x, d.y, d.w, d.h); [4, 12].forEach(function (k) { c.fillStyle = 'rgba(50,62,80,.5)'; c.fillRect(d.x, d.y + k, d.w, 1.6); c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(d.x, d.y + k + 1.6, d.w, 0.8); }); }); // 開いた時に見える敷居のレール
      L.walls.forEach(function (w) { if (w.crate) crate(c, w); else wall(c, w, t); });
      // 外がわの壁
      c.save(); c.beginPath(); c.rect(0, 90, 420, 530); c.rect(X0, 105, W, Y1 - 105); c.clip('evenodd'); A.fill(c, 'plaster', t.top, 0, 90, 420, 530); for (i = 0; i < 30; i++) { c.fillStyle = 'rgba(10,20,40,.24)'; c.fillRect(0, 100 + i * 24, 420, 1); c.fillStyle = 'rgba(255,255,255,.26)'; c.fillRect(0, 101 + i * 24, 420, 1); c.fillStyle = 'rgba(10,20,40,.2)'; c.fillRect(i % 2 ? 7 : 15, 101 + i * 24, 1, 23); c.fillRect(i % 2 ? 413 : 405, 101 + i * 24, 1, 23); } c.restore(); g = c.createLinearGradient(0, 104, 0, Y0); g.addColorStop(0, A.css2(t.front, 1.25)); g.addColorStop(1, t.front); c.fillStyle = g; c.fillRect(X0, 105, W, Y0 - 105);
      [[62, 50], [187, 50], [312, 50]].forEach(function (q) { c.fillStyle = t.trim; c.fillRect(q[0] - 2, 106, q[1] + 4, 11); c.fillStyle = '#fffbe6'; c.fillRect(q[0], 107.5, q[1], 8); c.fillStyle = 'rgba(214,190,130,.9)'; for (i = 1; i < 4; i++) c.fillRect(q[0] + q[1] * i / 4 - 0.7, 107.5, 1.4, 8); });
      c.fillStyle = t.trim; c.fillRect(X0 - 2, 103, W + 4, 2); c.fillRect(X0 - 2, 103, 2, Y1 - 101); c.fillRect(X1, 103, 2, Y1 - 101); c.fillRect(X0 - 2, Y1, W + 4, 2); c.fillStyle = 'rgba(15,25,45,.25)'; c.fillRect(X0 - 3, 103, 1, Y1 - 101); c.fillRect(X1 + 2, 103, 2, Y1 - 101);
    });
  }
  function floor(c, kind, r) {
    var W = X1 - X0, H = Y1 - Y0, x, y, i, j; c.save(); c.beginPath(); c.rect(X0, Y0, W, H); c.clip(); c.translate(X0, Y0);
    if (kind === 'oak') { A.fill(c, 'plaster', '#ecd2a8', 0, 0, W, H);
      for (x = 0; x < W; x += 62) for (y = 0; y < H; y += 62) for (i = 0; i < 4; i++) { var v = ((x + y) / 62) % 2, k = i * 15.5, bx = v ? x + k : x, by = v ? y : y + k, bw = v ? 15.5 : 62, bh = v ? 62 : 15.5; c.fillStyle = r() < 0.5 ? 'rgba(255,240,208,' + r() * 0.3 + ')' : 'rgba(120,72,30,' + r() * 0.18 + ')'; c.fillRect(bx, by, bw, bh); c.fillStyle = 'rgba(134,84,38,.2)'; for (j = 0; j < 5; j++) { var gl = 14 + r() * 34, gs = r() * (60 - gl), gp = 2 + r() * 11.5; if (v) c.fillRect(bx + gp, by + gs, 0.7, gl); else c.fillRect(bx + gs, by + gp, gl, 0.7); } c.fillStyle = 'rgba(96,56,24,.4)'; c.fillRect(bx, by, v ? 0.9 : bw, v ? bh : 0.9); c.fillStyle = 'rgba(255,248,228,.4)'; c.fillRect(bx + (v ? 0.9 : 0), by + (v ? 0 : 0.9), v ? 0.8 : bw, v ? bh : 0.8); }
    } else if (kind === 'carpet') {
      A.fill(c, 'fabric', '#ead9ca', 0, 0, W, H); c.strokeStyle = 'rgba(140,96,80,.2)'; c.lineWidth = 1.3; for (x = 0; x <= W; x += 31) for (y = 0; y <= H; y += 31) { if ((x + y) / 31 % 2) continue; [12, 6].forEach(function (q) { c.beginPath(); c.moveTo(x, y - q); c.lineTo(x + q, y); c.lineTo(x, y + q); c.lineTo(x - q, y); c.closePath(); c.stroke(); }); }
      c.strokeStyle = 'rgba(150,64,60,.4)'; c.lineWidth = 5; c.strokeRect(9, 9, W - 18, H - 18); c.strokeStyle = 'rgba(214,170,92,.75)'; c.lineWidth = 1.6; c.strokeRect(5, 5, W - 10, H - 10); c.strokeRect(13.5, 13.5, W - 27, H - 27);
    } else {
      var m = kind === 'marble', s = kind === 'sand', tw = s ? 93 : 62; A.fill(c, s ? 'sand' : 'concrete', s ? '#f0dfb8' : m ? '#f8f7f4' : '#f5efe0', 0, 0, W, H);
      for (y = 0, j = 0; y < H; y += 62, j++) for (x = s && j % 2 ? -46.5 : 0, i = 0; x < W; x += tw, i++) {
        c.fillStyle = m && (i + j) % 2 ? 'rgba(148,166,190,.46)' : r() < 0.5 ? 'rgba(255,255,255,' + r() * 0.26 + ')' : 'rgba(110,86,50,' + r() * 0.13 + ')'; c.fillRect(x, y, tw, 62);
        if (m) { c.lineWidth = 0.8; for (var n = 0; n < 3; n++) { var vx = x + r() * 60, vy = y + r() * 60; c.strokeStyle = 'rgba(96,110,132,' + (0.14 + r() * 0.2) + ')'; c.beginPath(); c.moveTo(vx, vy); for (var q = 0; q < 4; q++) { vx = Math.max(x, Math.min(x + 62, vx + r() * 26 - 6)); vy = Math.max(y, Math.min(y + 62, vy + r() * 22 - 8)); c.lineTo(vx, vy); } c.stroke(); } }
        c.fillStyle = m ? 'rgba(70,84,106,.4)' : 'rgba(110,88,56,.42)'; c.fillRect(x, y, tw, 1.1); c.fillRect(x, y, 1.1, 62); c.fillStyle = 'rgba(255,255,255,.6)'; c.fillRect(x + 1.1, y + 1.1, tw - 1.1, 1); c.fillRect(x + 1.1, y + 1.1, 1, 60.9);
      }
    }
    c.restore();
  }
  // 壁：上から見た明るい上面＋手前がわの暗い側面。当たり判定の四角ちょうどに描く
  function wall(c, w, t) {
    var f = 7, h = w.h - f, g = c.createLinearGradient(0, w.y + h, 0, w.y + w.h); g.addColorStop(0, A.css2(t.front, 1.1)); g.addColorStop(1, A.css2(t.front, 0.72)); c.fillStyle = g; c.fillRect(w.x, w.y + h, w.w, f);
    c.fillStyle = 'rgba(0,0,0,.18)'; for (var x = w.x + 15; x < w.x + w.w - 4; x += 31) c.fillRect(x, w.y + h, 1, f);
    A.fill(c, 'plaster', t.top, w.x, w.y, w.w, h); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(w.x, w.y, w.w, 1.8); if (w.x > X0) c.fillRect(w.x, w.y, 1.8, h); c.fillStyle = 'rgba(12,22,44,.28)'; if (w.x + w.w < X1) c.fillRect(w.x + w.w - 2.4, w.y, 2.4, w.h); c.fillStyle = t.trim; c.fillRect(w.x, w.y + h - 1.4, w.w, 1.8);
  }
  function crate(c, w) {
    var x = w.x, y = w.y, s = w.w, f = 9, i, h = w.h - f; c.save(); c.translate(x, y); c.beginPath(); c.rect(0, 0, s, w.h); c.clip(); A.wood(c, s, w.h, '#c58d50', 9.3, false, x + 3); c.fillStyle = 'rgba(50,24,6,.42)'; c.fillRect(0, h, s, f);
    c.strokeStyle = '#8f5e2f'; c.lineWidth = 6; c.beginPath(); c.moveTo(5, 5); c.lineTo(s - 5, h - 5); c.stroke(); c.strokeStyle = '#dcaa6c'; c.lineWidth = 4; c.stroke();
    [[0, 0, s, 6], [0, h - 6, s, 6], [0, 0, 6, h], [s - 6, 0, 6, h]].forEach(function (b) { c.fillStyle = '#d9a566'; c.fillRect(b[0], b[1], b[2], b[3]); c.fillStyle = 'rgba(255,240,205,.6)'; c.fillRect(b[0], b[1], b[2], 1); c.fillStyle = 'rgba(80,44,14,.55)'; c.fillRect(b[0], b[1] + b[3] - 1, b[2], 1); }); c.fillStyle = 'rgba(80,44,14,.6)'; c.fillRect(6, 6, 1, h - 12); c.fillRect(s - 1, 0, 1, w.h); c.fillRect(6, h, 1, f); c.fillRect(s - 7, h, 1, f);
    [[3, 3], [s - 3, 3], [3, h - 3], [s - 3, h - 3]].forEach(function (p) { A.ball(c, p[0], p[1], 1.5, '#8b8f96', 'metal'); }); c.restore();
  }
  function doorSpr(col, w) { // 色つきの金属扉（左右2枚ぶん）。足もとの影こみで高さ24
    return A.spr('loop-door' + col + w, w, 24, function (c) {
      c.translate(-w / 2, -12); var b = A.hex(col), g; c.fillStyle = 'rgba(18,28,46,.3)'; c.fillRect(0, 18, w, 5);
      g = c.createLinearGradient(0, 1, 0, 19); [[0, 1.05], [0.12, 1.4], [0.4, 1.02], [0.6, 0.9], [0.66, 0.62], [1, 0.46]].forEach(function (s) { g.addColorStop(s[0], A.css(A.mul(b, s[1]))); }); c.fillStyle = g; c.fillRect(0, 1, w, 18);
      [0, w / 2].forEach(function (x) { c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(x, 1, 1.4, 12); c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(x + w / 2 - 1.2, 1, 1.2, 18); [5, w / 2 - 5].forEach(function (k) { A.ball(c, x + k, 7, 1.7, '#dfe5ea', 'metal'); }); }); c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(0, 12.4, w, 1); c.fillStyle = '#2a323c'; c.fillRect(w / 2 - 0.7, 1, 1.4, 18);
    });
  }
  function emitter(c, x, y, col, dir) { // レーザーの発射口（金属の箱と赤いレンズ。色つきは止めるスイッチの色）
    A.stamp(c, A.spr('loop-em' + col, 22, 28, function (c) { A.soft(c, 1.5, 3, 10, 13, 0.6); if (col) { c.fillStyle = '#fff'; E.rr(c, -8, -11.4, 16, 22.8, 4); c.fill(); var g = c.createLinearGradient(0, -10, 0, 10); g.addColorStop(0, A.css2(col, 1.12)); g.addColorStop(1, A.css2(col, 0.82)); c.fillStyle = g; E.rr(c, -6.4, -9.8, 12.8, 19.6, 2.6); c.fill(); } else A.block(c, -6.5, -10, 13, 20, 3, '#6d7884', 'metal'); c.fillStyle = '#1e252d'; c.beginPath(); c.arc(0, 0, 4.4, 0, 6.283); c.fill(); A.ball(c, 0, 0, 3.4, RED); }), x, y);
  }
  function gemSpr() {
    return A.spr('loop-gem', 44, 50, function (c) {
      var P = [[-9, -18], [9, -18], [17, -7], [0, 20], [-17, -7]], F = [[[-9, -18], [9, -18], [0, -7], '#d9fff0'], [[-9, -18], [-17, -7], [-7, -7], '#8ff2cc'], [[-9, -18], [0, -7], [-7, -7], '#b4fbe0'], [[9, -18], [0, -7], [7, -7], '#6be6ba'], [[9, -18], [17, -7], [7, -7], '#35c594'], [[-17, -7], [-7, -7], [0, 20], '#4bdcaa'], [[-7, -7], [0, -7], [0, 20], '#9df6d6'], [[0, -7], [7, -7], [0, 20], '#26b586'], [[17, -7], [7, -7], [0, 20], '#0f8a63']];
      F.forEach(function (f) { c.fillStyle = f[3]; c.strokeStyle = f[3]; c.lineWidth = 0.5; c.beginPath(); c.moveTo(f[0][0], f[0][1]); c.lineTo(f[1][0], f[1][1]); c.lineTo(f[2][0], f[2][1]); c.closePath(); c.fill(); c.stroke(); });
      c.strokeStyle = 'rgba(255,255,255,.65)'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(-17, -7); c.lineTo(17, -7); c.moveTo(-9, -18); c.lineTo(-7, -7); c.lineTo(0, 20); c.lineTo(7, -7); c.lineTo(9, -18); c.stroke(); c.strokeStyle = '#076347'; c.lineWidth = 1.8; c.lineJoin = 'round'; c.beginPath(); P.forEach(function (p) { c.lineTo(p[0], p[1]); }); c.closePath(); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.moveTo(-8, -16); c.lineTo(-1, -16); c.lineTo(-7, -9.5); c.closePath(); c.fill();
    });
  }
  function warpHole(c, x, y, s) { // ワープの入口：石のふちの中で紫のうずが回る
    A.stamp(c, A.spr('loop-warp', 54, 54, function (c) { A.soft(c, 1.5, 3, 25, 25, 0.6); for (var i = 0; i < 12; i++) { var a = i * 0.5236; c.fillStyle = i % 2 ? '#a79fd0' : '#c3bce4'; c.beginPath(); c.arc(0, 0, 22, a, a + 0.49); c.arc(0, 0, 16, a + 0.49, a, true); c.fill(); } c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 1; c.beginPath(); c.arc(0, 0, 21.6, 2.6, 5.2); c.stroke(); var g = c.createRadialGradient(0, 0, 1, 0, 0, 17); g.addColorStop(0, '#120a34'); g.addColorStop(0.6, '#3b2384'); g.addColorStop(1, '#7a50e6'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 17, 0, 6.283); c.fill(); }), x, y, s);
    A.stamp(c, A.spr('loop-swirl', 40, 40, function (c) { c.lineCap = 'round'; for (var k = 0; k < 3; k++) for (var i = 0; i < 16; i++) { var a = k * 2.094 + i * 0.2, q = 15.5 - i * 0.86; c.strokeStyle = 'rgba(' + (226 - i * 4) + ',' + (206 - i * 6) + ',255,' + (1 - i * 0.045) + ')'; c.lineWidth = 3 - i * 0.13; c.beginPath(); c.arc(0, 0, q, a, a + 0.24); c.stroke(); } }), x, y, s, E.t * 3);
  }
  function desk() { return A.spr('loop-desk', 420, 110, function (c) { // 下の操作盤
    c.translate(-210, -55); A.fill(c, 'metal', '#3b4b66', 0, 0, 420, 110); var g = c.createLinearGradient(0, 0, 0, 110); g.addColorStop(0, 'rgba(255,255,255,.1)'); g.addColorStop(1, 'rgba(8,14,30,.45)'); c.fillStyle = g; c.fillRect(0, 0, 420, 110); c.fillStyle = 'rgba(230,240,255,.55)'; c.fillRect(0, 0, 420, 1.6); c.fillStyle = 'rgba(8,14,30,.5)'; E.rr(c, 11, 5, 352, 36, 9); c.fill(); g = c.createLinearGradient(0, 6, 0, 40); g.addColorStop(0, '#1a2437'); g.addColorStop(1, '#2a3850'); c.fillStyle = g; E.rr(c, 12, 6, 350, 34, 8); c.fill(); c.fillStyle = 'rgba(255,255,255,.16)'; c.fillRect(20, 40.6, 334, 1); }); }
  function knob(c, b, col, r) { A.stamp(c, A.spr('loop-knob' + col + b.w, b.w + 10, b.h + 12, function (c) { var x = -b.w / 2, y = -b.h / 2; c.fillStyle = 'rgba(6,10,24,.45)'; E.rr(c, x + 1, y + 3, b.w, b.h, r); c.fill(); c.fillStyle = A.css2(col, 0.55); E.rr(c, x, y, b.w, b.h, r); c.fill(); var g = c.createLinearGradient(0, y, 0, -y); g.addColorStop(0, A.css2(col, 1.28)); g.addColorStop(0.5, col); g.addColorStop(1, A.css2(col, 0.8)); c.fillStyle = g; E.rr(c, x + 0.5, y + 0.5, b.w - 1, b.h - 4, r - 1); c.fill(); c.fillStyle = 'rgba(255,255,255,.24)'; E.rr(c, x + 5, y + 3, b.w - 10, b.h * 0.3, r * 0.6); c.fill(); }), b.x + b.w / 2, b.y + b.h / 2); }

  function fitText(c, t, x, y, maxW, size, col) {
    var s = size; c.font = '800 ' + s + 'px system-ui, sans-serif';
    while (s > 8 && c.measureText && c.measureText(t).width > maxW) { s--; c.font = '800 ' + s + 'px system-ui, sans-serif'; }
    c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, x, y, maxW);
  }
  function drawRobot(c, x, y, dir, s) { // 赤い見回りロボ
    c.save(); c.translate(x, y); c.scale(s * dir, s);
    A.stamp(c, A.spr('loop-cone', 56, 40, function (c) { var g = c.createLinearGradient(-28, 0, 26, 0); g.addColorStop(0, 'rgba(255,60,60,.6)'); g.addColorStop(1, 'rgba(255,60,60,.12)'); c.fillStyle = g; c.beginPath(); c.moveTo(-22, 0); c.lineTo(24, -16); c.lineTo(24, 16); c.closePath(); c.fill(); }), 28, 0);
    A.stamp(c, A.spr('loop-robot', 48, 52, function (c) {
      A.soft(c, 2, 11, 21, 11, 0.6); c.fillStyle = '#272c33'; E.rr(c, -RR, 6, RR * 2, 10, 5); c.fill(); for (var i = 0; i < 5; i++) A.ball(c, -12 + i * 6, 11.6, 2.7, '#8d97a3', 'metal');
      A.block(c, -RR, -RR, RR * 2, RR * 2 - 6, 7, '#e02f2f'); c.strokeStyle = '#7a1010'; c.lineWidth = 1.6; E.rr(c, -RR, -RR, RR * 2, RR * 2 - 6, 7); c.stroke(); c.fillStyle = 'rgba(255,212,59,.95)'; c.fillRect(-RR + 2, 4, RR * 2 - 4, 3); c.fillStyle = '#5c1010'; for (i = 0; i < 5; i++) c.fillRect(-12 + i * 6, 4, 3, 3);
      c.fillStyle = '#4a1216'; c.beginPath(); c.arc(5, -4.5, 7.4, 0, 6.283); c.fill(); A.ball(c, 5, -4.5, 6, '#f2f6fa'); c.fillStyle = '#17191d'; c.beginPath(); c.arc(7, -4.5, 3.2, 0, 6.283); c.fill(); c.fillStyle = '#ff4b3e'; c.beginPath(); c.arc(7.4, -4.5, 1.4, 0, 6.283); c.fill(); [-11, -8, -5].forEach(function (k) { c.fillStyle = 'rgba(90,8,8,.7)'; c.fillRect(k, -8, 1.4, 8); });
      c.fillStyle = '#9aa4ae'; c.fillRect(-1, -RR - 3, 2, 4); A.ball(c, 0, -RR - 4.4, 3.5, '#ffd43b');
    }), 0, 0); c.restore(); A.glow(c, x, y - (RR + 4.4) * s, 12 * s, '#ffd43b', 0.5 + 0.4 * Math.sin(E.t * 8));
  }

  function button(c, b, label, on, pressed) {
    c.globalAlpha = on ? 1 : 0.42; knob(c, b, pressed ? '#5836b8' : '#7048e8', 14); E.label(c, label, b.x + b.w / 2, b.y + b.h / 2 + (pressed ? 1 : 0), 15, '#fff'); c.globalAlpha = 1;
  }
  function drawPlate(c, x, y, p, on, s) { // 床にうめこんだ金属のスイッチ。ふむと沈んで、その色に光る
    c.save(); c.translate(x, y); c.scale(s, s); if (on) A.glow(c, 0, 1, 40, p.col, 0.75 + 0.2 * Math.sin(E.t * 10));
    A.stamp(c, A.spr('loop-plate' + p.col + (p.stop ? 's' : p.timer ? 't' : '') + (on ? 1 : 0), 56, 44, function (c) {
      var b = A.hex(p.col), g, d = on ? 2.4 : -1.6; A.soft(c, 1.5, 4, 27, 19, 0.6); c.fillStyle = '#2c343f'; c.beginPath(); c.ellipse(0, 2, 24, 16.4, 0, 0, 6.283); c.fill(); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1; c.beginPath(); c.ellipse(0, 2, 23.4, 15.8, 0, 0.2, 2.9); c.stroke();
      if (!on) { c.fillStyle = A.css(A.mul(b, 0.5)); c.beginPath(); c.ellipse(0, 3, 21, 14, 0, 0, 6.283); c.fill(); } // 出っぱりの側面
      g = c.createLinearGradient(-20, -14, 20, 14); g.addColorStop(0, A.css(A.mix(b, [255, 255, 255], on ? 0.75 : 0.55))); g.addColorStop(0.45, p.col); g.addColorStop(1, A.css(A.mul(b, on ? 0.95 : 0.7))); c.fillStyle = g; c.beginPath(); c.ellipse(0, d, 21, 13.6, 0, 0, 6.283); c.fill();
      g = c.createLinearGradient(-14, -9, 12, 10); if (on) { g.addColorStop(0, '#ffffff'); g.addColorStop(1, A.css(A.mix(b, [255, 255, 255], 0.3))); } else [[0, '#f7f9fb'], [0.35, '#b6bfc8'], [0.55, '#dde3e8'], [1, '#818b96']].forEach(function (q) { g.addColorStop(q[0], q[1]); }); c.fillStyle = g; c.beginPath(); c.ellipse(0, d, 15.6, 9.4, 0, 0, 6.283); c.fill(); c.strokeStyle = A.css(A.mul(b, 0.55), 0.8); c.lineWidth = 0.9; c.stroke();
      if (p.stop) { c.fillStyle = on ? '#b5002c' : RED; E.rr(c, -6, d - 4.5, 12, 9, 1.6); c.fill(); c.fillStyle = 'rgba(255,255,255,.45)'; c.fillRect(-4.6, d - 3.4, 9, 1.6); }
      if (p.timer) { c.strokeStyle = '#5c4300'; c.lineWidth = 2.2; c.beginPath(); c.arc(0, d, 7.6, 0, 6.283); c.moveTo(0, d); c.lineTo(0, d - 5); c.moveTo(0, d); c.lineTo(4, d + 1.6); c.stroke(); }
    }), 0, 0);
    if (p.stop && s === 1) { var lb = T({ ja: '停止', en: 'STOP' }); if (p.lab === 'r') E.outlined(c, lb, 27, 1, 12, '#ff8fa3', 'left'); else if (p.lab === 'l') E.outlined(c, lb, -27, 1, 12, '#ff8fa3', 'right'); else E.outlined(c, lb, 0, 28, 12, '#ff8fa3'); }
    c.restore();
  }
  // 自分（丸いロボ）。n=何人目。色と番号で見分ける。live=今の自分は白いふちと金の番号
  function drawBot(c, x, y, n, fx, fy, s, live, walk) {
    var h = HUE[(n - 1) % 10], a = Math.atan2(fy || -1, fx || 0), st = walk ? Math.sin(E.t * 18 + n) * 2.6 : 0, ex = Math.cos(a) * 4, ey = Math.sin(a) * 3.4 - 1;
    c.save(); c.translate(x, y); c.scale(s, s); A.soft(c, 2.5, 9, 17, 9, 0.6); if (!live) c.globalAlpha = 0.9;
    c.fillStyle = A.css(hsl(h, 0.6, 0.24)); c.beginPath(); c.ellipse(-5, 11 + st * 0.5, 4.2, 3.4, 0, 0, 6.283); c.ellipse(5, 11 - st * 0.5, 4.2, 3.4, 0, 0, 6.283); c.fill();
    A.stamp(c, A.spr('loop-me' + h + (live ? 1 : 0), 36, 36, function (c) {
      var b = hsl(h, 0.9, 0.62), g; c.fillStyle = live ? '#fff' : A.css(hsl(h, 0.6, 0.24)); c.beginPath(); c.arc(0, 0, live ? 14.4 : 13.6, 0, 6.283); c.fill(); A.ball(c, 0, 0, 12.2, b);
      c.save(); c.beginPath(); c.arc(0, 0, 12.2, 0, 6.283); c.clip(); g = c.createLinearGradient(0, 4, 0, 13); g.addColorStop(0, A.css(hsl(h, 0.6, 0.36), 0.85)); g.addColorStop(1, A.css(hsl(h, 0.6, 0.2), 0.95)); c.fillStyle = g; c.beginPath(); c.ellipse(0, 15, 16, 7, 0, 0, 6.283); c.fill(); c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 1; c.beginPath(); c.ellipse(0, 15, 16, 7, 0, 3.4, 6.02); c.stroke(); c.restore();
      c.fillStyle = 'rgba(255,255,255,.65)'; c.beginPath(); c.ellipse(-5, -7.6, 3.8, 2, -0.6, 0, 6.283); c.fill();
    }), 0, 0);
    A.stamp(c, A.spr('loop-visor', 26, 18, function (c) { var g = c.createLinearGradient(0, -6, 0, 6); g.addColorStop(0, '#4d5b74'); g.addColorStop(1, '#141b29'); c.fillStyle = 'rgba(255,255,255,.75)'; E.rr(c, -7.8, -4.9, 15.6, 9.8, 4.9); c.fill(); c.fillStyle = g; E.rr(c, -7, -4.1, 14, 8.2, 4.1); c.fill(); }), ex, ey);
    c.fillStyle = '#eafcff'; c.beginPath(); c.ellipse(ex - 3 + Math.cos(a), ey + Math.sin(a) * 0.7, 1.8, 2.3, 0, 0, 6.283); c.ellipse(ex + 3 + Math.cos(a), ey + Math.sin(a) * 0.7, 1.8, 2.3, 0, 0, 6.283); c.fill(); c.globalAlpha = 1;
    // 番号
    A.stamp(c, A.spr('loop-num' + n + (live ? 1 : 0), 22, 22, function (c) { c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, 9, 0, 6.283); c.fill(); A.ball(c, 0, 0, 7.8, live ? '#ffc933' : '#3a2c6e', 'matte'); E.label(c, n, 0, 0.6, n > 9 ? 9 : 11, live ? '#3b2a00' : '#fff', 'center', 900); }), R - 2, -R + 2);
    c.restore();
  }
})();
