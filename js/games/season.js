/* きせつスイッチ（試作・1面）
   ハリネズミのコロは勝手に歩く。プレイヤーは下のボタンで「季節」を切りかえるだけ。
   冬：池が凍って歩ける／春・夏：つたが伸びて登れる／夏：池が干上がる／秋：落ち葉のクッションで高い所から飛び降りられる。
   季節を切りかえるタイミングで、コロを巣穴まで連れていく。 */
(function () {
  var T = function (o) { return E.T(o); };
  var TS = 35, COLS = 12, OY = 150, FALL = 7, CLIMB = 2.4, SPEED = 1.45, GRAV = 30, JUMPV = 14.7;
  var SEASONS = [
    { id: 'spring', ja: '春', en: 'Spring', col: '#f783ac', sky: ['#a5d8ff', '#ffdeeb'], grass: '#69db7c' },
    { id: 'summer', ja: '夏', en: 'Summer', col: '#fab005', sky: ['#4dabf7', '#d0ebff'], grass: '#37b24d' },
    { id: 'autumn', ja: '秋', en: 'Autumn', col: '#e8590c', sky: ['#ffc078', '#fff4e6'], grass: '#d9a521' },
    { id: 'winter', ja: '冬', en: 'Winter', col: '#74c0fc', sky: ['#adb5bd', '#f1f3f5'], grass: '#f8f9fa' }
  ];
  var SI = { spring: 0, summer: 1, autumn: 2, winter: 3 };
  // ステージ：# 地面 ~ 池 v つた L 落ち葉 F 滝 M キノコ（秋にジャンプ台） S 雪のかべ（冬だけ通れない） B 花の橋（春だけ咲いて渡れる） G 巣穴
  var LEVELS = [
    { seasons: ['spring', 'winter'], first: 'spring', speed: 1.05, hint: 3.2, start: { x: 1.5, y: 9 },
      goal: { ja: '冬にして池をこおらせ、巣穴へ！', en: 'Freeze the ponds with winter and get home!' },
      map: ['............', '............', '............', '............', '............', '............', '............', '............', '............',
            '...........G', '###~~###~~##', '############'],
      acorns: [{ c: 3, r: 9 }, { c: 6, r: 9 }, { c: 9, r: 9 }] },
    { seasons: ['winter', 'spring'], first: 'winter', speed: 1.15, hint: 3,
      start: { x: 1.5, y: 9 },
      goal: { ja: '春のつたで上の段へ。上の池は冬で！', en: 'Climb the spring vine, then freeze the upper pond!' },
      map: ['...........#', '...........#', '...........#', '...........#', 'G..........#', '####~~####v#', '..........v#', '..........v#', '..........v#',
            '..........v#', '#####~~#####', '############'],
      acorns: [{ c: 5, r: 9 }, { c: 10, r: 7 }, { c: 4, r: 4 }] },
    { seasons: ['spring', 'summer', 'winter'], first: 'spring', speed: 1.25, hint: 2.2,
      start: { x: 1.5, y: 9 },
      goal: { ja: '夏は池が干上がる。池の底からつたへ！', en: 'Summer dries the pond: walk the bottom to the vine!' },
      map: ['...........#', '...........#', '...........#', '...........#', 'G..........#', '###~~~####v#', '...###....v#', '..........v#', '..........v#',
            '..........v#', '####~~~~~~v#', '############'],
      acorns: [{ c: 7, r: 10 }, { c: 4, r: 5 }, { c: 10, r: 7 }] },
    { seasons: ['summer', 'autumn', 'winter'], first: 'summer', speed: 1.3, hint: 2,
      start: { x: 1.5, y: 2 },
      goal: { ja: '秋の落ち葉に飛びおりて、滝は夏に！', en: 'Land on autumn leaves, pass the falls in summer!' },
      map: ['............', '............', '............', '####........', '............', '............', '............', '..........F.', '..........F.',
            '....L.....FG', '######~~####', '############'],
      acorns: [{ c: 4, r: 6 }, { c: 7, r: 9 }, { c: 10, r: 9 }] },
    { seasons: ['spring', 'summer', 'autumn', 'winter'], first: 'autumn', speed: 1.4, hint: 1.4,
      start: { x: 1.5, y: 9 },
      goal: { ja: '4つの季節をぜんぶ使って巣穴へ！', en: 'Use all four seasons to get home!' },
      map: ['...........#', '...........#', '...........#', '...##~~###v#', '.....##F..v#', '.......F..v#', 'G.L....F..v#', '###....F..v#', '.......F..v#',
            '.......F..v#', '###~~#######', '############'],
      acorns: [{ c: 3, r: 9 }, { c: 7, r: 9 }, { c: 5, r: 3 }] },
    { seasons: ['spring', 'autumn', 'winter'], first: 'spring', speed: 1.35, hint: 1.6,
      start: { x: 1.5, y: 9 },
      goal: { ja: '秋のキノコでジャンプ！上の段へ', en: 'Bounce on the autumn mushroom!' },
      map: ['............', '............', '............', '............', '............', '............', '...........G', '......##~~##', '............',
            '.....M......', '##~~########', '############'],
      acorns: [{ c: 2, r: 9 }, { c: 5, r: 5 }, { c: 9, r: 6 }] },
    { seasons: ['spring', 'autumn', 'winter'], first: 'autumn', speed: 1.35, hint: 1.6,
      start: { x: 6.5, y: 9 },
      goal: { ja: '冬の雪のかべで、コロをUターン！', en: 'Turn Koro around with a winter snow wall!' },
      map: ['............', '............', '............', '............', 'G...........', '#v..........', '.v..........', '.v..........', '.v..........',
            '.v......S..#', '###~~####..#', '#########~~#'],
      acorns: [{ c: 7, r: 9 }, { c: 3, r: 9 }, { c: 1, r: 6 }] },
    { seasons: ['summer', 'autumn', 'winter'], first: 'summer', speed: 1.4, hint: 1.5,
      start: { x: 1.5, y: 9 },
      goal: { ja: 'キノコで上へ、雪のかべで折り返し', en: 'Bounce up, then turn back at the snow wall' },
      map: ['............', '............', '............', '.F..........', '.F..........', '.F..........', 'GF........S.', '####~~~#####', '............',
            '......M.....', '##~~########', '############'],
      acorns: [{ c: 3, r: 9 }, { c: 6, r: 5 }, { c: 9, r: 6 }] },
    { seasons: ['summer', 'autumn', 'winter'], first: 'summer', speed: 1.45, hint: 1.4,
      start: { x: 3.5, y: 9 },
      goal: { ja: '折り返してから、キノコで左上へ', en: 'Turn back first, then bounce up-left' },
      map: ['............', '............', '............', '............', '.......F....', '.......F....', '.......F...G', '##~#########', '............',
            '..M......S..', '#####~~####.', '##########~~'],
      acorns: [{ c: 5, r: 9 }, { c: 2, r: 5 }, { c: 9, r: 6 }] },
    { seasons: ['spring', 'summer', 'autumn', 'winter'], first: 'summer', speed: 1.45, hint: 1.4,
      start: { x: 1.5, y: 9 },
      goal: { ja: '最終面：ぜんぶのしかけで巣穴へ！', en: 'Final: every trick to get home!' },
      map: ['.....F......', '.....F......', '.....F.....G', '#v######~~##', '.v..........', '.v..........', '.v..........', '#######.....', '............',
            '.......M.S..', '###~~######.', '##########~~'],
      acorns: [{ c: 4, r: 9 }, { c: 4, r: 6 }, { c: 7, r: 2 }] },
    { seasons: ['spring', 'summer', 'winter'], first: 'summer', speed: 1.45, hint: 1.4,
      start: { x: 1.5, y: 6 },
      goal: { ja: '春の花の橋をわたって、池は冬で！', en: 'Cross the spring flower bridge, freeze the pond!' },
      map: ['............', '............', '............', '............', '............', '............', '...........G', '###BBB##~~##', '###...######',
            '###...######', '###...######', '############'],
      acorns: [{ c: 4, r: 6 }, { c: 7, r: 6 }, { c: 9, r: 6 }] },
    { seasons: ['spring', 'summer', 'winter'], first: 'summer', speed: 1.45, hint: 1.4,
      start: { x: 1.5, y: 6 },
      goal: { ja: '花の橋→池→つた。上でも橋と池', en: 'Bridge, pond, vine, then bridge and pond again' },
      map: ['............', '............', 'G...........', '###~~#BB##v#', '######..##v.', '..........v.', '..........v.', '##BB#~~#####', '##..########',
            '##..########', '##..########', '############'],
      acorns: [{ c: 3, r: 6 }, { c: 10, r: 4 }, { c: 7, r: 2 }] },
    { seasons: ['spring', 'summer', 'autumn', 'winter'], first: 'summer', speed: 1.5, hint: 1.3,
      start: { x: 1.5, y: 9 },
      goal: { ja: 'キノコで右へ、もどってキノコで左へ', en: 'Bounce right, come back, bounce left' },
      map: ['............', '............', '...........G', '#v###BB##~~#', '.v.......##.', '.v..........', '.v..........', '######.#####', '............',
            '......M.....', '##BB####~~##', '##~~########'],
      acorns: [{ c: 3, r: 9 }, { c: 9, r: 6 }, { c: 6, r: 2 }] },
    { seasons: ['spring', 'summer', 'autumn', 'winter'], first: 'summer', speed: 1.5, hint: 1.3,
      start: { x: 4.5, y: 9 },
      goal: { ja: '橋→雪のかべで折り返し→滝→つた', en: 'Bridge, turn at the snow wall, falls, vine' },
      map: ['............', '............', '............', '............', '........F..G', '#v###~~#####', '.v...##.....', '.v..........', '.v..........',
            '.v.F......S.', '######BB###.', '######~~###~'],
      acorns: [{ c: 7, r: 9 }, { c: 1, r: 7 }, { c: 9, r: 4 }] },
    { seasons: ['spring', 'summer', 'autumn', 'winter'], first: 'autumn', speed: 1.55, hint: 1.2,
      start: { x: 1.5, y: 9 },
      goal: { ja: '最後の面：すべての季節としかけで巣穴へ！', en: 'Last stage: every season and trick!' },
      map: ['.....F......', '.....F......', '.....F.....G', '#v#####B#~~#', '.v.......##.', '.v..........', '.v..........', '######......', '............',
            '......M..S..', '##BB######..', '##~~######~~'],
      acorns: [{ c: 2, r: 9 }, { c: 4, r: 6 }, { c: 8, r: 2 }] }
  ];
  var BTN_Y = 640, BTN_R = 34;
  var S, w, L, MAP, ROWS, START, ACORNS;

  function cell(c, r) { if (c < 0 || c >= COLS || r >= ROWS) return '#'; if (r < 0) return '.'; return MAP[r][c]; }
  function sea() { return SEASONS[S.season].id; }
  function grown() { var s = sea(); return s === 'spring' || s === 'summer'; }
  function solid(c, r) { var ch = cell(c, r); return ch === '#' || (ch === '~' && sea() === 'winter') || (ch === 'B' && sea() === 'spring'); }
  function blocked(c, r) { return solid(c, r) || (cell(c, r) === 'F' && sea() !== 'summer') || (cell(c, r) === 'S' && sea() === 'winter'); }
  function vineTop(c, r) { return cell(c, r) === 'v' && grown() && cell(c, r - 1) !== 'v'; }
  function support(c, r) { return solid(c, r + 1) || vineTop(c, r + 1); }
  function wet(c, r) { var s = sea(); return cell(c, r) === '~' && (s === 'spring' || s === 'autumn'); }
  function pondToVine(c, r) { while (cell(c, r) === '~') c += w.dir; return cell(c, r) === 'v'; }
  function avail() { return L.seasons.map(function (id) { return SI[id]; }).sort(); }
  function btnX(k, n) { return 210 + (k - (n - 1) / 2) * 100; }
  function has(ch) { return MAP.some(function (row) { return row.indexOf(ch) >= 0; }); }
  function goalPos() { for (var r = 0; r < ROWS; r++) { var c = MAP[r].indexOf('G'); if (c >= 0) return { c: c, r: r }; } return { c: 0, r: 0 }; }

  function respawn() { w = { x: START.x, y: START.y, dir: 1, mode: 'wait', t: E.stage === 1 ? 2.2 : 1.6, fy: 0, face: 0 }; }
  function hurt(kind) {
    if (w.mode === 'hurt') return;
    var px = w.x * TS, py = OY + w.y * TS + TS / 2;
    w.mode = 'hurt'; w.t = 1.3; w.kind = kind; S.lives--;
    if (kind === 'water') { E.burst(px, py, '#74c0fc', 30, 260, 4); E.burst(px, py, '#fff', 12, 180, 3); E.sfx(220, 0.4, 'sine', 0.07, 0.4); E.text(px, py - 30, T({ ja: 'ドボン！', en: 'SPLASH!' }), '#a5d8ff', 24); }
    else { E.shake(8); E.burst(px, py, '#ffd43b', 20, 220, 3); E.sfx(160, 0.3, 'square', 0.06, 0.5); E.text(px, py - 30, T({ ja: 'いたっ！', en: 'OUCH!' }), '#ff8787', 24); }
  }
  // コロの少し先にある「季節が必要なもの」を調べて、吹き出しで知らせる
  function needAhead() {
    if (w.mode !== 'walk' && w.mode !== 'fall') return null;
    var ry = Math.round(w.y), lim = L.hint;
    if (w.mode === 'fall') { // 着地点が落ち葉で、高さがある
      var r = Math.floor(w.y); while (r < ROWS && !support(Math.floor(w.x), r)) r++;
      if (cell(Math.floor(w.x), r) === 'L' && r - w.fy > 3.2 && sea() !== 'autumn') return 'autumn';
      return null;
    }
    // 干上がった池に落ちて出られないときは、冬で押し上げる
    if (cell(Math.floor(w.x), ry) === '~' && sea() === 'summer' && !pondToVine(Math.floor(w.x), ry)) return 'winter';
    var hit = scanAhead(ry, lim);
    if (!hit) return null;
    // いまの足場をこわす季節はすすめない（凍った池の上で春にする、など）
    var cx = Math.floor(w.x), under = cell(cx, ry + 1);
    if (under === '~' && hit !== 'winter' && !(hit === 'summer' && pondToVine(cx, ry + 1))) return null;
    if (under === 'v' && hit !== 'spring' && hit !== 'summer') return null;
    // いま通っている滝・雪のかべの場所をふさぐ季節は、通りぬけてから
    var here = cell(Math.floor(w.x + w.dir * 0.4), ry);
    if ((here === 'F' || cell(cx, ry) === 'F') && hit !== 'summer') return null;
    if (cell(cx, ry) === 'S' && hit === 'winter') return null;
    if ((under === 'B' || cell(Math.floor(w.x + w.dir * 0.45), ry + 1) === 'B') && hit !== 'spring') return null;
    if (cell(Math.floor(w.x + w.dir * 0.45), ry + 1) === '~' && hit !== 'winter' && hit !== 'summer') return null;
    return hit;
  }
  function scanAhead(ry, lim) {
    for (var d = 0; d <= lim; d += 0.25) {
      var c = Math.floor(w.x + w.dir * (0.5 + d));
      if (c < 0 || c >= COLS) break;
      if (cell(c, ry) === '#') break;
      if (cell(c, ry) === 'F' && sea() !== 'summer') return 'summer';
      if (cell(c, ry) === 'S') return sea() !== 'winter' ? 'winter' : null;
      if (cell(c, ry) === 'M') return sea() !== 'autumn' ? 'autumn' : null;
      if (cell(c, ry) === 'v' && !grown()) return L.seasons.indexOf('spring') >= 0 ? 'spring' : 'summer';
      if (cell(c, ry + 1) === 'B' && sea() !== 'spring') return 'spring';
      if (cell(c, ry + 1) === '~') {
        if (L.seasons.indexOf('summer') >= 0 && pondToVine(c, ry + 1)) return sea() === 'summer' ? null : 'summer';
        if (sea() !== 'winter') return 'winter';
        return null; // 凍っている池の先は、渡ってから
      }
      if (!support(c, ry) && cell(c, ry + 1) !== '~') { // がけ：下に落ち葉があり高い
        var rr = ry; while (rr < ROWS && !support(c, rr)) rr++;
        if (cell(c, rr) === 'L' && rr - ry > 3.2 && sea() !== 'autumn') return 'autumn';
        break;
      }
    }
    return null;
  }

  E.run({
    id: 'season', emoji: '🍂', STAGES: 15, tapStart: true, look: { hud: 'light' },
    name: { ja: 'きせつスイッチ', en: 'Season Switch' },
    howto: { ja: 'ハリネズミのコロは自分で歩きます。あなたは下のボタンで季節を切りかえるだけ。<br>季節が変わると、池が凍ったり、つたが伸びたりします。最初の2面だけ、コロの頭の上のマークが次にする季節を教えてくれます。<br>コロを巣穴まで連れて帰ろう！ どんぐりを集めると星が増えます。',
             en: 'Koro the hedgehog walks on its own. All you do is switch the season with the buttons below.<br>Seasons freeze ponds, grow vines and more. In the first two stages, a bubble above Koro shows the season to pick.<br>Get Koro home! Acorns earn extra stars.' },
    newItems: function (E) {
      var st = E.stage, sc = function (id) { return function (c, x, y) { A.stamp(c, medal(SI[id], true), x, y, 0.33); seasonIcon(c, x, y, id, true, 0.62); }; };
      if (st === 1) return [
        { text: T({ ja: '冬：池が凍って、上を歩ける', en: 'Winter: ponds freeze so Koro can walk on them' }), icon: sc('winter') },
        { text: T({ ja: '頭の上のマーク＝次にする季節', en: 'Bubble over Koro = season to pick' }), icon: function (c, x, y) { c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y - 1, 12, 0, 6.283); c.fill(); c.beginPath(); c.moveTo(x - 4, y + 9); c.lineTo(x + 4, y + 9); c.lineTo(x, y + 15); c.fill(); A.stamp(c, medal(3, true), x, y - 1, 0.27); seasonIcon(c, x, y - 1, 'winter', true, 0.5); } }];
      if (st === 2) return [{ text: T({ ja: '春：つたが伸びて、登れる', en: 'Spring: vines grow and can be climbed' }), icon: sc('spring') },
        { text: T({ ja: 'つたの上で冬→つたが枯れて落ちる', en: 'Switch to winter on a vine and it withers' }), icon: sc('winter') }];
      if (st === 3) return [{ text: T({ ja: '夏：池が干上がり、底を歩ける', en: 'Summer: ponds dry up (and vines grow)' }), icon: sc('summer') },
        { text: T({ ja: '干上がった池で冬→氷で押し上げ', en: 'Freeze a dry pond to be pushed up by the ice' }), icon: sc('winter') },
        { text: T({ ja: 'ここからは頭の上のマークなし', en: 'No more hint bubble from here' }), icon: function (c, x, y) { c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, 9, 0, 6.283); c.fill(); c.strokeStyle = '#e03131'; c.lineWidth = 3; c.beginPath(); c.moveTo(x - 7, y - 7); c.lineTo(x + 7, y + 7); c.stroke(); } }];
      if (st === 4) return [{ text: T({ ja: '秋：落ち葉で高い所からも着地OK', en: 'Autumn: leaf piles cushion big drops' }), icon: sc('autumn') },
        { text: T({ ja: '滝：夏だけ通れる（ほかは押し戻す）', en: 'Waterfall: passable only in summer' }), icon: function (c, x, y) { fall(c, x - 7, y - 14, 14, 28, 0); } }];
      if (st === 5) return [{ text: T({ ja: '4つの季節をぜんぶ使う', en: 'All four seasons at once' }), icon: sc('autumn') }];
      if (st === 6) return [{ text: T({ ja: 'キノコ：秋だけ大きくなり、乗ると上へジャンプ', en: 'Mushroom: grows in autumn and bounces Koro up' }), icon: function (c, x, y) { mush(c, x, y + 8, 0.55); } }];
      if (st === 7) return [{ text: T({ ja: '雪のかべ：冬だけ出て、コロが折り返す', en: 'Snow wall: appears in winter and turns Koro back' }), icon: function (c, x, y) { snowWall(c, x - 10, y - 9, 20, 22); } },
        { text: T({ ja: '先が危ないときは、折り返して別の道へ', en: 'If the way ahead is deadly, turn back' }), icon: sc('winter') }];
      if (st === 8) return [{ text: T({ ja: 'キノコ・雪のかべ・滝の組み合わせ', en: 'Mushroom, snow wall and waterfall together' }), icon: sc('autumn') }];
      if (st === 9) return [{ text: T({ ja: '左向きでもキノコでジャンプできる', en: 'Mushrooms work facing left too' }), icon: sc('autumn') }];
      if (st === 10) return [{ text: T({ ja: '最終面：ぜんぶのしかけを使う', en: 'Final: every trick' }), icon: sc('spring') }];
      var fb = function (c, x, y) { flowerBridge(c, x - 14, y - 9, 28); };
      if (st === 11) return [{ text: T({ ja: '花の橋：春だけ咲いて、上を歩ける', en: 'Flower bridge: blooms in spring so Koro can cross' }), icon: fb },
        { text: T({ ja: 'ほかの季節は消えて、下へ落ちる', en: 'In other seasons it vanishes and Koro falls' }), icon: sc('spring') }];
      if (st === 12) return [{ text: T({ ja: '花の橋と池。すきまで切りかえよう', en: 'Bridge then pond: switch on the one-tile gap' }), icon: fb }];
      if (st === 13) return [{ text: T({ ja: '花の橋・キノコ・つたの組み合わせ', en: 'Flower bridges, mushrooms and vines' }), icon: sc('autumn') }];
      if (st === 14) return [{ text: T({ ja: '雪のかべで折り返し、滝とつたで上へ', en: 'Turn at the snow wall, then up past the falls' }), icon: sc('winter') }];
      return [{ text: T({ ja: '最後の面：コロが少し速い！', en: 'Last stage: every trick, with a faster Koro' }), icon: sc('spring') }];
    },
    setup: function (E) { this.init(E); this.setupStage(E); },
    init: function () { S = { lives: 3 }; },
    setupStage: function (E) {
      L = LEVELS[Math.min(E.stage, LEVELS.length) - 1]; MAP = L.map; ROWS = MAP.length; START = L.start; ACORNS = L.acorns; SPEED = L.speed;
      S.season = SI[L.first]; S.got = {}; S.lives = 3; S.flake = []; S.blend = 1; S.prev = S.season; S.done = 0; S.cleared = false; S.msg = null; respawn();
    },
    goalText: function () { return T(L.goal); },
    progress: function () {
      var n = Object.keys(S.got).length;
      return { v: w.mode === 'home' ? 1 : Math.min(0.95, n / 3 * 0.9), text: T({ ja: 'どんぐり ' + n + '/3', en: 'Acorns ' + n + '/3' }) };
    },
    hudRight: function (c, E, x, y) { E.drawHearts(c, x, y, S.lives, 3); },
    onDown: function (x, y) {
      if (y < BTN_Y - 50) return;
      var av = avail();
      for (var k = 0; k < av.length; k++) if (Math.hypot(x - btnX(k, av.length), y - BTN_Y) < BTN_R + 14) setSeason(av[k]);
    },
    onKey: function (k) { var av = avail(), i = '1234'.indexOf(k); if (i >= 0 && i < av.length) setSeason(av[i]); },
    update: function (dt, E) {
      S.blend = Math.min(1, S.blend + dt * 4); if (S.boing) S.boing = Math.max(0, S.boing - dt);
      if (S.msg) { S.msg.t -= dt; if (S.msg.t <= 0) S.msg = null; }
      ambient(dt);
      if (S.done) { S.done += dt; if (S.done > 1.2 && !S.cleared) { S.cleared = true; var n = Object.keys(S.got).length; E.stageClear(n * 500 + S.lives * 300, Math.max(1, n)); } return; }
      var cx = Math.floor(w.x), ry;
      if (w.mode === 'wait') { w.t -= dt; if (w.t <= 0) w.mode = 'walk'; return; }
      if (w.mode === 'hurt') { w.t -= dt; if (w.t <= 0) { if (S.lives <= 0) { E.gameOver(); return; } respawn(); } return; }
      if (w.mode === 'walk') {
        ry = Math.round(w.y); w.y = ry;
        if (solid(cx, ry)) { w.y -= 1; E.burst(w.x * TS, OY + (w.y + 1) * TS, '#d0ebff', 10, 120, 3); E.text(w.x * TS, OY + w.y * TS - 10, T({ ja: 'ぐいっ', en: 'Pop!' }), '#d0ebff', 18); return; }
        if (wet(cx, ry)) { hurt('water'); return; }
        if (cell(cx, ry) === 'G') { w.mode = 'home'; S.done = 0.001; E.fanfare(false); E.ring(w.x * TS, OY + ry * TS + 17, '#ffd166', 90); E.burst(w.x * TS, OY + ry * TS + 17, '#ffd166', 30, 260, 4); return; }
        if (cell(cx, ry) === 'v' && grown() && Math.abs(w.x - (cx + 0.5)) < 0.12) { w.mode = 'climb'; w.x = cx + 0.5; E.sfx(520, 0.1, 'triangle', 0.05, 1.3); return; }
        if (cell(cx, ry) === 'M' && sea() === 'autumn' && Math.abs(w.x - (cx + 0.5)) < 0.12) {
          w.mode = 'jump'; w.vy = -JUMPV; w.jy = ry; w.x = cx + 0.5; S.boing = 0.35;
          var bx = w.x * TS, by = OY + (ry + 1) * TS; E.burst(bx, by - 8, '#ff6b6b', 16, 200, 3, 0.3); E.sfx(260, 0.25, 'triangle', 0.07, 3); E.text(bx, by - 50, T({ ja: 'ボヨーン！', en: 'BOING!' }), '#ffc9c9', 22); return;
        }
        if (!support(cx, ry)) { w.mode = 'fall'; w.fy = w.y; w.x = cx + 0.5; return; }
        var nx = w.x + w.dir * SPEED * dt, ahead = Math.floor(nx + w.dir * 0.4);
        if (blocked(ahead, ry)) {
          if (cell(ahead, ry) === 'F') { var fx = (ahead + 0.5) * TS, fy = OY + ry * TS + 17; E.burst(fx - w.dir * 14, fy, sea() === 'winter' ? '#e7f5ff' : '#74c0fc', 10, 140, 3); E.text(fx, fy - 26, sea() === 'winter' ? T({ ja: 'カチカチ', en: 'Solid ice' }) : T({ ja: '押し戻される', en: 'Pushed back' }), '#d0ebff', 16); }
          w.dir = -w.dir; E.sfx(330, 0.05, 'square', 0.03);
        }
        else w.x = nx;
      } else if (w.mode === 'fall') {
        w.y += FALL * dt; ry = Math.floor(w.y);
        if (solid(cx, Math.floor(w.y + 0.5))) { w.y = Math.floor(w.y); w.mode = 'walk'; return; }
        if (wet(cx, Math.floor(w.y + 0.5))) { hurt('water'); return; }
        if (w.y >= ry && support(cx, ry) && w.y - ry < 0.25) {
          var dist = ry - w.fy; w.y = ry; w.mode = 'walk';
          var px = w.x * TS, py = OY + (ry + 1) * TS;
          if (cell(cx, ry) === 'L' && sea() === 'autumn') { E.burst(px, py - 10, '#ff922b', 24, 220, 4, 0.4); E.burst(px, py - 10, '#ffd43b', 12, 160, 3, 0.4); E.sfx(300, 0.2, 'triangle', 0.06, 1.6); E.text(px, py - 40, T({ ja: 'ふわっ', en: 'Fwump!' }), '#ffd8a8', 22); }
          else if (dist > 3.2) hurt('fall');
          else E.burst(px, py, 'rgba(255,255,255,.8)', 6, 80, 2, 0.3);
        }
      } else if (w.mode === 'jump') {
        w.vy = Math.min(12, w.vy + GRAV * dt);
        var ny = w.y + w.vy * dt;
        if (w.vy < 0 && solid(cx, Math.floor(ny))) { w.vy = 0; ny = Math.floor(ny) + 1; }
        w.y = ny;
        var jx = w.x + w.dir * SPEED * dt, ah = Math.floor(jx + w.dir * 0.4);
        if (!blocked(ah, Math.floor(w.y + 0.1)) && !blocked(ah, Math.floor(w.y + 0.9))) w.x = jx; // 壁ぞいは横に進まず上下だけ
        cx = Math.floor(w.x);
        if (w.vy > 0) {
          if (wet(cx, Math.floor(w.y + 0.5))) { hurt('water'); return; }
          var fr = Math.floor(w.y);
          if (support(cx, fr) && w.y - fr < 0.35) {
            w.y = fr; w.mode = 'walk';
            var lx = w.x * TS, ly = OY + (fr + 1) * TS;
            if (cell(cx, fr) === 'L' && sea() === 'autumn') { E.burst(lx, ly - 10, '#ff922b', 24, 220, 4, 0.4); E.text(lx, ly - 40, T({ ja: 'ふわっ', en: 'Fwump!' }), '#ffd8a8', 22); }
            else if (fr - w.jy > 3.2) hurt('fall');
            else E.burst(lx, ly, 'rgba(255,255,255,.8)', 8, 90, 2, 0.3);
          }
        }
      } else if (w.mode === 'climb') {
        if (!grown() || cell(cx, Math.round(w.y)) !== 'v' && cell(cx, Math.ceil(w.y)) !== 'v') { w.mode = 'fall'; w.fy = w.y; return; }
        var top = Math.ceil(w.y); while (cell(cx, top - 1) === 'v') top--;
        w.y -= CLIMB * dt;
        if (w.y <= top - 1) { w.y = top - 1; w.mode = 'walk'; }
      }
      ACORNS.forEach(function (a, i) {
        if (S.got[i]) return;
        if (Math.abs(w.x - (a.c + 0.5)) < 0.45 && Math.abs(w.y - a.r) < 0.6) {
          S.got[i] = 1; var px = (a.c + 0.5) * TS, py = OY + a.r * TS + TS / 2;
          E.burst(px, py, '#ffd43b', 20, 220, 3); E.ring(px, py, '#ffd43b', 50); E.pop(6 + i * 3); E.addScore(300); E.text(px, py - 26, '+300', '#ffd43b', 20);
        }
      });
    },
    draw: function (c, E) {
      var se = SEASONS[S.season], g = goalPos(), gx = g.c * TS, gy = OY + g.r * TS, k = Math.min(1, S.blend * 2.5);
      scenes(k);
      c.fillStyle = PAL[se.id].sky[0]; c.fillRect(-20, -20, 460, 125);
      if (k < 1 && art.L[S.prev]) { A.put(c, art.L[S.prev], 0, TOP); c.globalAlpha = k; }
      A.put(c, art.L[S.season], 0, TOP); c.globalAlpha = 1;
      S.flake.forEach(function (f) { if (f.vr > 0) A.stamp(c, flake(f), f.x, f.y, f.s / 4.4, f.r, se.id === 'winter' ? 0.75 : 0.5); }); // 半分だけ・うすく・コロやしかけの後ろ
      moving(c, se);
      A.glow(c, gx + 18, gy + 25, 17, '#ffc65c', 0.5 + 0.25 * Math.sin(E.t * 4));
      E.outlined(c, T({ ja: '巣穴', en: 'HOME' }), gx + 18, gy - 8, 12, '#ffd166');
      ACORNS.forEach(function (a, i) { if (!S.got[i]) acorn(c, (a.c + 0.5) * TS, OY + a.r * TS + 18 + Math.sin(E.t * 3 + i) * 2); });
      if (!(w.mode === 'hurt' && w.t < 0.9)) koro(c, w.x * TS, OY + w.y * TS + TS, w, se);
      // ヒントの吹き出し
      var nd = E.state === 'play' && E.stage <= 2 ? needAhead() : null; // 頭の上のマークは1・2面だけ
      if (nd) {
        var bx = w.x * TS, by = OY + w.y * TS - 26 + Math.sin(E.t * 8) * 2;
        A.soft(c, bx + 2, by + 4, 21, 21, 0.4);
        c.fillStyle = '#fff'; c.beginPath(); c.arc(bx, by, 17, 0, 6.283); c.fill(); c.beginPath(); c.moveTo(bx - 5, by + 14); c.lineTo(bx + 5, by + 14); c.lineTo(bx, by + 23); c.fill();
        A.stamp(c, medal(SI[nd], true), bx, by, 0.39); seasonIcon(c, bx, by, nd, true, 0.8);
      }
      if (S.msg) { c.globalAlpha = Math.min(1, S.msg.t * 2); c.font = '900 16px system-ui, sans-serif'; var mw = Math.max(300, Math.min(408, c.measureText(S.msg.text).width + 30)); c.fillStyle = 'rgba(20,30,48,.78)'; E.rr(c, 210 - mw / 2, OY - 34, mw, 32, 16); c.fill(); E.outlined(c, S.msg.text, 210, OY - 18, 16, S.msg.col); c.globalAlpha = 1; }
      A.put(c, panel(), 0, BTN_Y - 52);
      var av = avail();
      av.forEach(function (si, k) {
        var s = SEASONS[si], x = btnX(k, av.length), on = si === S.season;
        if (on) A.glow(c, x, BTN_Y, 66, s.col, 0.75 + 0.2 * Math.sin(E.t * 6));
        A.stamp(c, medal(si, on), x, BTN_Y, on ? 1.08 : 0.92);
        seasonIcon(c, x, BTN_Y - 8, s.id, on);
        E.outlined(c, T(s), x, BTN_Y + 18, 15, '#fff');
      });
      E.label(c, T({ ja: 'タップで季節を切りかえ', en: 'Tap to change season' }), 210, E.H - 14, 11, 'rgba(255,246,228,.9)', 'center', 700);
      if (w.mode === 'wait' && E.state === 'play') E.outlined(c, T({ ja: 'コロが歩き出すよ…', en: 'Koro is setting off…' }), 210, OY + 40, 20, '#fff');
    }
  });

  function setSeason(i) {
    if (i === S.season || !L) return;
    S.prev = S.season; S.season = i; S.blend = 0;
    var s = SEASONS[i]; E.sfx([523, 659, 784, 440][i], 0.15, 'triangle', 0.06, 1.2); E.flash(s.col, 0.18);
    for (var r = 0; r < ROWS; r++) for (var col = 0; col < COLS; col++) {
      var ch = MAP[r][col]; if ('~vLFMSB'.indexOf(ch) < 0) continue;
      if ('LM'.indexOf(ch) < 0 || s.id === 'autumn' || SEASONS[S.prev].id === 'autumn')
        E.burst((col + 0.5) * TS, OY + r * TS + 17, s.id === 'winter' ? '#e7f5ff' : s.col, 3, 80, 2.5, 0.2);
    }
    // 何が変わったかを一言で
    var m = [];
    if (s.id === 'winter') { if (has('B')) m.push(T({ ja: '花の橋が消えた', en: 'Flower bridges vanished' })); if (has('~')) m.push(T({ ja: '池が凍った', en: 'Ponds froze' })); if (has('F')) m.push(T({ ja: '滝も凍った', en: 'Falls froze' })); if (has('v')) m.push(T({ ja: 'つたが枯れた', en: 'Vines withered' })); if (has('S')) m.push(T({ ja: '雪のかべ', en: 'Snow walls' })); }
    if (s.id === 'spring') { if (has('B')) m.push(T({ ja: '花の橋がさいた', en: 'Flower bridges bloomed' })); if (has('v')) m.push(T({ ja: 'つたが伸びた', en: 'Vines grew' })); if (has('~')) m.push(T({ ja: '池は水', en: 'Ponds are water' })); }
    if (s.id === 'summer') { if (has('B')) m.push(T({ ja: '花の橋が消えた', en: 'Flower bridges vanished' })); if (has('~')) m.push(T({ ja: '池が干上がった', en: 'Ponds dried up' })); if (has('F')) m.push(T({ ja: '滝が止まった', en: 'Falls stopped' })); if (has('v')) m.push(T({ ja: 'つたが伸びた', en: 'Vines grew' })); }
    if (s.id === 'autumn') { if (has('B')) m.push(T({ ja: '花の橋が消えた', en: 'Flower bridges vanished' })); if (has('L')) m.push(T({ ja: '落ち葉が積もった', en: 'Leaves piled up' })); if (has('M')) m.push(T({ ja: 'キノコが育った', en: 'Mushrooms grew' })); if (has('~')) m.push(T({ ja: '池は水', en: 'Ponds are water' })); }
    if (m.length) S.msg = { text: T(s) + '：' + m.join('・'), col: '#fff', t: 1.6 };
  }
  function ambient(dt) {
    var s = sea(), rate = s === 'summer' ? 0 : 14;
    if (Math.random() < dt * rate) S.flake.push({ x: E.rnd(0, 420), y: 110, vx: E.rnd(-20, 30), vy: E.rnd(30, 70), r: E.rnd(0, 6), vr: E.rnd(-3, 3), s: E.rnd(2.5, 4.5), k: s === 'winter' ? 'snow' : 'leaf',
      c: s === 'winter' ? '#fff' : s === 'spring' ? E.pick(['#ffdeeb', '#fcc2d7']) : E.pick(['#ff922b', '#e8590c', '#fab005']) });
    for (var i = S.flake.length - 1; i >= 0; i--) { var f = S.flake[i]; f.x += (f.vx + Math.sin(E.t * 2 + f.y * 0.03) * 20) * dt; f.y += f.vy * dt; f.r += f.vr * dt; if (f.y > BTN_Y - 52) S.flake.splice(i, 1); }
  }
  /* ---- 絵。景色・地面・しかけの形は「面×季節」で1枚に作り置き（art.L）。動く水・滝・目じるしだけ毎フレーム重ねる ---- */
  var TOP = 92, art = { map: null, L: [], ponds: [], falls: [] };
  var PAL = {
    spring: { sky: ['#9fd1f4', '#fbeff3'], sun: '#fffbe8', far: '#a9bfd8', hill: ['#b4d3a6', '#a3d18e', '#9acb7c'], leaf: [[246, 164, 194], [252, 202, 219], [236, 130, 170]], grass: [104, 186, 58], pine: [70, 138, 88], roof: '#c9604a', haze: '#eef5e6', air: 0.68, pit: '#e3e9d2' },
    summer: { sky: ['#78bff4', '#e0f4fd'], sun: '#fffbe0', far: '#7fa8cf', hill: ['#8abf92', '#79b974', '#6fb266'], leaf: [[62, 148, 56], [92, 176, 60], [44, 116, 54]], grass: [52, 152, 40], pine: [40, 112, 72], roof: '#d2573d', haze: '#e4f4e4', air: 0.72, pit: '#d9e6cb' },
    autumn: { sky: ['#f3cd9c', '#fff6e2'], sun: '#fff3cc', far: '#c9a797', hill: ['#dcb682', '#e0b06c', '#d9b266'], leaf: [[220, 96, 48], [242, 164, 60], [198, 72, 50]], grass: [190, 126, 38], pine: [112, 126, 78], roof: '#9c4a3a', haze: '#fdf0d8', air: 0.76, pit: '#f1dfbd' },
    winter: { sky: ['#a9c3da', '#d5e3ef'], sun: '#ffffff', far: '#a3bad2', hill: ['#c5d5e4', '#cbdae8', '#cddbe9'], leaf: null, grass: [240, 246, 251], pine: [86, 118, 128], roof: '#e6eef6', haze: '#cad9e8', air: 0.68, pit: '#bccddf' }
  };
  function scenes(k) { // 今の季節をすぐ作り、残りは1コマに1枚ずつ作っておく（切りかえで引っかからないように）
    if (art.map !== MAP) {
      art = { map: MAP, L: [], ponds: [], falls: [] };
      for (var r = 0; r < ROWS; r++) for (var x = 0; x < COLS; x++) {
        if (cell(x, r) === '~' && cell(x - 1, r) !== '~') { var e = x; while (cell(e, r) === '~') e++; art.ponds.push([x * TS, OY + r * TS, (e - x) * TS]); }
        if (cell(x, r) === 'F' && cell(x, r - 1) !== 'F') { var b = r; while (cell(x, b) === 'F') b++; art.falls.push([x * TS, OY + r * TS, (b - r) * TS]); }
      }
    }
    if (!art.L[S.season]) { art.L[S.season] = scene(S.season); return; }
    if (k >= 1) avail().some(function (i) { if (!art.L[i]) { art.L[i] = scene(i); return true; } return false; });
  }
  function scene(i) {
    return A.layer(420, 500, function (c) { c.translate(0, -TOP); var id = SEASONS[i].id, keep = S.season; backdrop(c, id, E.stage < 6 ? 0 : E.stage < 11 ? 1 : 2); S.season = i; ground(c, id); S.season = keep; });
  }
  // 遠くの景色。place 0：村の丘 1：高い山と針葉樹の森 2：風車の高原
  // 物が通る高さにあるので、景色だけ別の絵に描いて空気の色を重ね、ぼかして遠くへしりぞかせる（空はなめらかなまま）
  function backdrop(c, id, place) {
    var p = PAL[id]; c.save(); c.translate(0, 60); A.sky(c, 420, 420, p.sky[0], p.sky[1], [340, 86, 17], p.sun); c.restore(); if (id === 'summer' || id === 'spring') { A.cloud(c, 66, 150, 32, 0.6); A.cloud(c, 214, 132, 20, 0.5); }
    var V = A.layer(420, 520, function (k) { k.translate(0, -90); view(k, id, place); }, 1), k = V.getContext('2d'), t = A.canvas(210, 260), q = t.getContext('2d'), g;
    k.setTransform(1, 0, 0, 1, 0, 0); k.globalCompositeOperation = 'source-atop'; g = k.createLinearGradient(0, 230, 0, 345); g.addColorStop(0, A.css(A.mix(A.hex(p.sky[0]), A.hex(p.sky[1]), 0.55), p.air)); g.addColorStop(1, A.css(A.hex(p.haze), p.air)); k.fillStyle = g; k.fillRect(0, 0, 420, 520); q.imageSmoothingQuality = 'high'; q.drawImage(V, 0, 0, 210, 260);
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(t, 0, 0, 210, 260, 0, 90, 420, 520);
    // 足もとの野原は下へいくほど無地に
    g = c.createLinearGradient(0, 440, 0, 500); g.addColorStop(0, A.css(A.hex(p.haze), 0)); g.addColorStop(1, A.css(A.hex(p.haze), 0.85)); c.fillStyle = g; c.fillRect(0, 440, 420, 170);
  }
  function view(c, id, place) {
    var p = PAL[id], r = A.rng(31 + place * 7), i, x, wt = id === 'winter';
    if (place === 1) { mount(c, 96, 400, 250, 190, p.far, 3, id); mount(c, 330, 400, 270, 150, p.far, 8, id); mount(c, 222, 400, 200, 108, p.hill[0], 5, id); }
    else { A.ridge(c, 420, 480, place ? 306 : 322, place ? 52 : 40, p.far, 12 + place, 130); A.ridge(c, 420, 480, 346, 34, A.css2(p.hill[0], 0.96), 21 + place, 110); }
    if (place === 1) { c.fillStyle = A.css(A.mul(A.hex(p.hill[0]), 0.96)); c.fillRect(0, 392, 420, 60); }
    if (place === 1) for (i = 0; i < 44; i++) { x = (i % 22) * 20 + r() * 9; pine(c, x, (i < 22 ? 392 : 404) + r() * 4, 20 + r() * 14, id, i + 3); }
    else for (i = 0; i < 20; i++) blob(c, r() * 420, 384 + r() * 12, 8 + r() * 8, p.leaf ? p.leaf[i % 3] : [196, 210, 224], i + 5);
    A.ridge(c, 420, 600, place === 1 ? 412 : 402, 16, p.hill[1], 33 + place, 150);
    if (place === 0) { A.house(c, 118, 418, 42, p.roof, '#f6ead6', { lit: wt }); A.house(c, 172, 424, 34, wt ? '#f2f7fb' : '#6d86a8', '#fff5e2', { lit: wt }); A.house(c, 330, 410, 32, p.roof, '#f3e2c6', { lit: wt }); }
    if (place === 2) { mill(c, 92, 414, 1, p, wt); mill(c, 318, 404, 0.72, p, wt); }
    A.ridge(c, 420, 640, 466, 14, p.hill[2], 44 + place, 170);
    var deco = [[24, 470, 104], [402, 474, 112], [262, 466, 78], [206, 474, 60], [352, 462, 66], [70, 460, 62]];
    deco.forEach(function (t, i) { if (place === 1 && i % 2 === 0 || place === 2 && i === 3) pine(c, t[0], t[1], t[2] * 1.05, id, i + 60 + place * 9); else tree(c, t[0], t[1], t[2], id, i + 11 + place * 9); });
  }
  function mount(c, x, base, wd, h, col, seed, id) { // 左が日なた、右が日かげの岩山
    var b = A.hex(col), r = A.rng(seed), L = [], R = [], i, n = 9, y;
    for (i = 0; i <= n; i++) { var k = i / n; L.push([x - wd / 2 * k + (r() - 0.5) * 12 * (k ? 1 : 0), base - h + h * k]); R.push([x + wd / 2 * k + (r() - 0.5) * 12 * (k ? 1 : 0), base - h + h * k]); }
    function side(P, m, a, z) { c.fillStyle = m; c.beginPath(); c.moveTo(x, base - h); P.slice(a, z).forEach(function (q) { c.lineTo(q[0], q[1]); }); }
    side(L, A.css(A.mix(b, [255, 255, 255], 0.2)), 0, 10); c.lineTo(x + 6, base); c.lineTo(x + 14, base - h * 0.5); c.closePath(); c.fill();
    side(R, A.css(A.mul(b, 0.86)), 0, 10); c.lineTo(x + 6, base); c.lineTo(x + 14, base - h * 0.5); c.closePath(); c.fill();
    for (i = 0; i < 10; i++) { y = base - h * (0.15 + r() * 0.65); var ww = wd / 2 * (1 - (base - y) / h) * 0.8, xx = x + (r() * 2 - 1) * ww; c.fillStyle = r() < 0.5 ? A.css(A.mul(b, 0.74), 0.35) : 'rgba(255,255,255,.2)'; c.beginPath(); c.moveTo(xx, y - 16); c.lineTo(xx + 9, y + 10); c.lineTo(xx - 5, y + 4); c.fill(); }
    var cap = id === 'winter' ? 5 : id === 'summer' ? 2 : 3;
    [[L, '#fbfdff'], [R, '#d5e2f0']].forEach(function (q, s) { side(q[0], q[1], 0, cap + 1); for (i = 5; i >= 0; i--) c.lineTo(x + (q[0][cap][0] - x) * i / 6, q[0][cap][1] + (i % 2 ? 9 : -5) * (cap / 4)); c.closePath(); c.fill(); });
    for (i = 0; i < cap * 2; i++) { y = base - h * (0.92 - i / cap * 0.26); ww = wd / 2 * (1 - (base - y) / h) * 0.7; xx = x + (i % 2 ? 0.3 + r() * 0.6 : -0.3 - r() * 0.6) * ww; c.fillStyle = i % 2 ? 'rgba(255,255,255,.55)' : 'rgba(150,180,212,.42)'; c.beginPath(); c.moveTo(xx, y - 12); c.lineTo(xx + 5, y + 12); c.lineTo(xx - 4, y + 7); c.fill(); }
  }
  function blob(c, x, y, s, t, seed) { var r = A.rng(seed), i; for (i = 0; i < 9; i++) { var u = r() - 0.5, v = r(); c.fillStyle = A.css(A.mul(t, 1.08 - u * 0.3 - (1 - v) * 0.3)); c.beginPath(); c.arc(x + u * s * 1.5, y - v * s, s * (0.32 + r() * 0.2), 0, 6.283); c.fill(); } }
  function mill(c, x, y, k, p, wt) {
    c.save(); c.translate(x, y); c.scale(k, k); A.soft(c, 6, 2, 30, 7, 0.35); var g = c.createLinearGradient(-16, 0, 16, 0); g.addColorStop(0, '#fffaf0'); g.addColorStop(1, '#cdbfa8'); c.fillStyle = g; c.beginPath(); c.moveTo(-16, 2); c.lineTo(-10, -52); c.lineTo(10, -52); c.lineTo(16, 2); c.fill();
    c.fillStyle = wt ? '#f2f7fb' : p.roof; c.beginPath(); c.moveTo(-13, -51); c.quadraticCurveTo(0, -80, 13, -51); c.fill(); c.fillStyle = '#7b5232'; E.rr(c, -5, -14, 10, 16, 5); c.fill(); c.fillStyle = '#7fa9c4'; c.fillRect(-3, -40, 6, 8);
    c.translate(0, -56); c.rotate(0.4); for (var i = 0; i < 4; i++) { c.rotate(1.5708); c.strokeStyle = '#8a6440'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -42); c.stroke(); c.fillStyle = 'rgba(255,253,245,.92)'; c.fillRect(1, -41, 9, 30); c.strokeStyle = 'rgba(138,100,64,.6)'; c.lineWidth = 0.8; for (var j = 0; j < 5; j++) { c.beginPath(); c.moveTo(1, -41 + j * 7.5); c.lineTo(10, -41 + j * 7.5); c.stroke(); } } c.restore();
  }
  function tree(c, x, y, s, id, seed) { // 枝分かれする木。春は花、夏は青葉、秋は紅葉、冬は雪をのせた枝
    var r = A.rng(seed), tips = [], P = PAL[id].leaf, i, k; A.soft(c, x + s * 0.12, y, s * 0.42, s * 0.08, 0.4); c.lineCap = 'round';
    (function br(x, y, a, l, wd, d) {
      var nx = x + Math.cos(a) * l, ny = y + Math.sin(a) * l; c.strokeStyle = wd > 3 ? '#76553d' : '#86624a'; c.lineWidth = wd; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo((x + nx) / 2 + (r() - 0.5) * l * 0.3, (y + ny) / 2, nx, ny); c.stroke();
      if (id === 'winter' && d < 4) { c.strokeStyle = '#fff'; c.lineWidth = Math.max(0.9, wd * 0.5); c.beginPath(); c.moveTo(x, y - wd * 0.4); c.lineTo(nx, ny - wd * 0.4); c.stroke(); }
      if (d < 3) tips.push([nx, ny]); if (!d) return; for (var j = d > 2 ? 3 : 2; j--;) br(nx, ny, a + (d > 2 ? (j - 1) * 0.75 : (j - 0.5) * 1.1) + (r() - 0.5) * 0.4 + (-1.5708 - a) * 0.15, l * (0.62 + r() * 0.18), wd * 0.6, d - 1);
    })(x, y, -1.5708, s * 0.3, s * 0.085, 4);
    if (!P) return;
    var cy = y - s * 0.68;
    for (k = 0; k < 3; k++) tips.forEach(function (t, i) { if (k && i % 3 === k - 1) return; var lit = [0.7, 0.94, 1.12][k] - (t[0] - x) / s * 0.3 - (t[1] - cy) / s * 0.4, q = P[(i + k) % 3]; c.fillStyle = A.css(A.mul(q, lit)); c.beginPath(); c.arc(t[0] - k * s * 0.018 + (r() - 0.5) * s * 0.05, t[1] - k * s * 0.028, s * (0.1 - k * 0.026) * (0.8 + r() * 0.5), 0, 6.283); c.fill(); });
    for (i = 0; i < s * 3.2; i++) { var t = tips[r() * tips.length | 0], a = r() * 6.283, d = Math.sqrt(r()) * s * 0.12, X = t[0] + Math.cos(a) * d, Y = t[1] + Math.sin(a) * d; c.fillStyle = A.css(A.mul(P[i % 3], 1.16 - (X - x) / s * 0.4 - (Y - cy) / s * 0.5 + r() * 0.16 - 0.08)); c.beginPath(); c.ellipse(X, Y, 1.9, 1.2, a, 0, 6.283); c.fill(); }
  }
  function pine(c, x, y, s, id, seed) {
    var r = A.rng(seed), b = PAL[id].pine, i, k; A.soft(c, x + s * 0.1, y, s * 0.36, s * 0.07, 0.4); c.fillStyle = '#6b4a2f'; c.fillRect(x - s * 0.05, y - s * 0.16, s * 0.1, s * 0.17);
    for (i = 0; i < 5; i++) {
      var yy = y - s * (0.1 + i * 0.19), ww = s * (0.36 - i * 0.062), hh = s * 0.34, P = [];
      for (k = 0; k <= 8; k++) P.push([x + ww - ww * k / 4, yy + (k % 2 ? -0.045 : 0.012) * s + r() * s * 0.02 - Math.abs(k - 4) * s * 0.008]);
      [[0, 8, 0.66], [4, 8, 1.12]].forEach(function (q) { c.fillStyle = A.css(A.mul(b, q[2] + i * 0.05)); c.beginPath(); c.moveTo(x, yy - hh); for (k = q[0]; k <= q[1]; k++) c.lineTo(P[k][0], P[k][1]); c.closePath(); c.fill(); });
      if (id === 'winter') { c.fillStyle = '#fbfdff'; c.beginPath(); c.moveTo(x, yy - hh); c.lineTo(x + ww * 0.55, yy - hh * 0.36); c.lineTo(x + ww * 0.26, yy - hh * 0.4); c.lineTo(x, yy - hh * 0.18); c.lineTo(x - ww * 0.4, yy - hh * 0.3); c.lineTo(x - ww * 0.88, yy - hh * 0.07); c.closePath(); c.fill(); }
    }
  }
  // 地面にほられたくぼみ（左右と下が土）。遠くの景色は見せず、無地の明るい壁にして、中のコロ・どんぐり・水を見やすくする
  function earth(x, r) { return r >= ROWS || cell(x, r) === '#'; }
  function pit(x, r) { // 宙に浮いた足場の池はふくめない
    if (r < 0 || r >= ROWS || earth(x, r)) return false; for (var q = r + 1; q < ROWS; q++) if (!earth(x, q) && !pit(x, q)) return false;
    var a = x, b = x; while (a >= 0 && !earth(a, r)) a--; while (b < COLS && !earth(b, r)) b++; return (a >= 0 || r > 9) && (b < COLS || r > 9);
  }
  function pits(c, p) {
    for (var r = 0; r < ROWS; r++) for (var x = 0; x < COLS; x++) if (pit(x, r)) {
      var X = x * TS, Y = OY + r * TS, g; c.fillStyle = p.pit; c.fillRect(X, Y, TS + 0.3, TS + 0.3);
      if (!pit(x, r - 1)) { g = c.createLinearGradient(0, Y, 0, Y + 20); g.addColorStop(0, A.css(A.hex(p.haze), 0.9)); g.addColorStop(1, A.css(A.hex(p.haze), 0)); c.fillStyle = g; c.fillRect(X, Y, TS, 20); }
      if (x && earth(x - 1, r)) { g = c.createLinearGradient(X, 0, X + 9, 0); g.addColorStop(0, 'rgba(70,45,25,.3)'); g.addColorStop(1, 'rgba(70,45,25,0)'); c.fillStyle = g; c.fillRect(X, Y, 9, TS); }
      if (x < COLS - 1 && earth(x + 1, r)) { g = c.createLinearGradient(X + TS - 6, 0, X + TS, 0); g.addColorStop(0, 'rgba(70,45,25,0)'); g.addColorStop(1, 'rgba(70,45,25,.2)'); c.fillStyle = g; c.fillRect(X + TS - 6, Y, 6, TS); }
    }
  }
  // 足場の断面と、その季節のしかけ
  function ground(c, id) {
    pits(c, PAL[id]);
    var r, x, i, R = A.rng(E.stage * 13 + 5), wt = id === 'winter', p = PAL[id], g, X, Y, y;
    function lnd(a, b) { return b >= ROWS || cell(a, b) === '#'; }
    // 宙に浮いた足場の下がわ：根と小石
    for (r = 0; r < ROWS; r++) for (x = 0; x < COLS; x++) if (MAP[r][x] === '#' && !lnd(x, r + 1) && cell(x, r + 1) !== '~') { X = x * TS; Y = OY + r * TS + TS; for (i = 0; i < 3; i++) { var bx = X + 3 + R() * 29, bl = 3 + R() * 7; c.strokeStyle = '#7b5a40'; c.lineWidth = 0.8 + R(); c.beginPath(); c.moveTo(bx, Y - 2); c.quadraticCurveTo(bx + R() * 6 - 3, Y + bl * 0.5, bx + R() * 4 - 2, Y + bl); c.stroke(); } if (wt) for (i = 0; i < 4; i++) { bx = X + 4 + R() * 27; bl = 5 + R() * 9; c.fillStyle = 'rgba(214,236,252,.95)'; c.beginPath(); c.moveTo(bx - 2, Y - 1); c.lineTo(bx + 2, Y - 1); c.lineTo(bx, Y + bl); c.fill(); } }
    c.save(); c.beginPath(); for (r = 0; r <= ROWS; r++) for (x = 0; x < COLS; x++) if (lnd(x, r)) c.rect(x * TS, OY + r * TS, TS, TS); c.clip();
    A.fill(c, 'dirt', '#8f6340', 0, OY, 420, 460); c.fillStyle = 'rgba(138,94,60,.5)'; c.fillRect(0, OY, 420, 460); if (wt) { c.fillStyle = 'rgba(100,122,156,.26)'; c.fillRect(0, OY, 420, 460); }
    g = c.createLinearGradient(0, OY + 60, 0, OY + 440); g.addColorStop(0, 'rgba(255,226,170,.14)'); g.addColorStop(0.6, 'rgba(60,30,10,.1)'); g.addColorStop(1, 'rgba(45,22,10,.5)'); c.fillStyle = g; c.fillRect(0, OY, 420, 460);
    c.strokeStyle = 'rgba(66,38,18,.13)'; c.lineWidth = 3; for (i = 0; i < 11; i++) { y = OY + 26 + i * 41; c.beginPath(); for (x = 0; x <= 420; x += 14) c.lineTo(x, y + A.fbm(x / 60, i, 7, 2) * 18); c.stroke(); }
    for (i = 0; i < 24; i++) { X = R() * 420; Y = OY + 14 + R() * 430; var q = 2 + R() * R() * 5, b = [140 + R() * 18, 112 + R() * 14, 88 + R() * 12]; c.fillStyle = 'rgba(40,20,8,.25)'; c.beginPath(); c.ellipse(X + 1, Y + 1.4, q + 0.6, q * 0.7 + 0.6, 0.3, 0, 6.283); c.fill(); c.fillStyle = A.css(A.mul(b, 0.84)); c.beginPath(); c.ellipse(X, Y, q, q * 0.7, 0.3, 0, 6.283); c.fill(); c.fillStyle = A.css(A.mul(b, 1.16)); c.beginPath(); c.ellipse(X - q * 0.2, Y - q * 0.2, q * 0.6, q * 0.34, 0.3, 0, 6.283); c.fill(); }
    for (r = 0; r <= ROWS; r++) for (x = 0; x < COLS; x++) if (lnd(x, r)) { X = x * TS; Y = OY + r * TS;
      if (x && !lnd(x - 1, r)) { g = c.createLinearGradient(X, 0, X + 8, 0); g.addColorStop(0, 'rgba(255,230,185,.3)'); g.addColorStop(1, 'rgba(255,230,185,0)'); c.fillStyle = g; c.fillRect(X, Y, 8, TS); }
      if (x < COLS - 1 && !lnd(x + 1, r)) { g = c.createLinearGradient(X + TS - 11, 0, X + TS, 0); g.addColorStop(0, 'rgba(35,15,8,0)'); g.addColorStop(1, 'rgba(35,15,8,.55)'); c.fillStyle = g; c.fillRect(X + TS - 11, Y, 11, TS); }
      if (!lnd(x, r + 1)) { g = c.createLinearGradient(0, Y + TS - 13, 0, Y + TS); g.addColorStop(0, 'rgba(35,15,8,0)'); g.addColorStop(1, 'rgba(35,15,8,.6)'); c.fillStyle = g; c.fillRect(X, Y + TS - 13, TS, 13); }
      c.fillStyle = '#3d2313'; if (x && !lnd(x - 1, r)) c.fillRect(X, Y, 1.8, TS); if (x < COLS - 1 && !lnd(x + 1, r)) c.fillRect(X + TS - 1.8, Y, 1.8, TS); if (!lnd(x, r + 1)) c.fillRect(X, Y + TS - 1.8, TS, 1.8); } // 空いている所との境目
    c.restore();
    for (r = 0; r < ROWS; r++) for (x = 0; x < COLS; x++) { X = x * TS; Y = OY + r * TS; var ch = MAP[r][x];
      if (ch === '~') pond(c, X, Y, x, r, id, R);
      else if (ch === 'v') vine(c, X, Y, x, r, id);
      else if (ch === 'B' && id === 'spring') flowerBridge(c, X, Y, TS);
      else if (ch === 'F') { if (cell(x, r - 1) === '.') spout(c, X, Y, wt); if (wt) iceFall(c, X, Y, x + r); else if (id === 'summer') { c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(X + 5, Y, 25, TS); c.strokeStyle = 'rgba(38,120,196,.75)'; c.lineWidth = 1.8; c.setLineDash([5, 6.67]); c.beginPath(); c.moveTo(X + 5, Y); c.lineTo(X + 5, Y + TS); c.moveTo(X + 30, Y); c.lineTo(X + 30, Y + TS); c.stroke(); c.setLineDash([]); c.fillStyle = 'rgba(58,146,214,.8)'; [[13, 6], [20, 19], [15, 30]].forEach(function (d) { c.beginPath(); c.ellipse(X + d[0], Y + d[1], 1.1, 2.4, 0, 0, 6.283); c.fill(); }); } } }
    for (r = 0; r < ROWS; r++) for (x = 0; x < COLS; x++) if (MAP[r][x] === '#' && !lnd(x, r - 1) && (r === 0 || cell(x, r - 1) !== '~')) turf(c, x * TS, OY + r * TS, id, p.grass, !lnd(x - 1, r) && x > 0, !lnd(x + 1, r) && x < COLS - 1, x * 31 + r);
    for (r = 0; r < ROWS; r++) for (x = 0; x < COLS; x++) { ch = MAP[r][x]; X = x * TS; Y = OY + r * TS;
      if (ch === 'L' && id === 'autumn') leafPile(c, X, Y); else if (ch === 'S' && wt) snowWall(c, X + 2, Y - 4, TS - 4, TS + 4); else if (ch === 'G') burrow(c, X, Y, id, p.grass);
      else if (ch === 'F' && id === 'summer' && cell(x, r + 1) !== 'F') { c.fillStyle = 'rgba(96,132,150,.55)'; c.beginPath(); c.ellipse(X + 17, Y + TS - 1, 13, 3, 0, 0, 6.283); c.fill(); c.fillStyle = 'rgba(235,250,255,.7)'; c.fillRect(X + 9, Y + TS - 2, 8, 1); } }
  }
  function turf(c, X, Y, id, col, l, rr, seed) { // 足場の上の草・雪（上のふちが足もとの高さ）
    var r = A.rng(seed + 3), i, x, a = X - (l ? 2 : 0), b = X + TS + (rr ? 2 : 0), wt = id === 'winter';
    c.fillStyle = 'rgba(40,20,8,.34)'; c.fillRect(X, Y + 6, TS, 6);
    if (wt) {
      c.fillStyle = '#c3d8ec'; c.beginPath(); c.moveTo(a, Y); for (x = a; x <= b; x += 5) c.lineTo(x, Y + 9 + r() * 4); c.lineTo(b, Y); c.fill();
      var g = c.createLinearGradient(0, Y - 3, 0, Y + 10); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#e3eef8'); c.fillStyle = g; c.beginPath(); c.moveTo(a, Y + 8); c.lineTo(a, Y); c.quadraticCurveTo(X + 9, Y - 4, X + 17, Y - 1.5); c.quadraticCurveTo(X + 26, Y - 4, b, Y); for (x = b; x >= a; x -= 5) c.lineTo(x, Y + 6 + r() * 4); c.fill();
      c.fillStyle = 'rgba(150,185,220,.55)'; for (i = 0; i < 4; i++) c.fillRect(X + r() * 32, Y + 1 + r() * 5, 2.4, 0.9); return;
    }
    c.fillStyle = A.css(A.mul(col, 0.72)); c.beginPath(); c.moveTo(a, Y); for (x = a; x <= b + 1; x += 2.5) c.lineTo(x, Y + 7 + r() * 5); c.lineTo(b, Y); c.fill();
    c.fillStyle = A.css(col); c.beginPath(); c.moveTo(a, Y - 0.5); for (x = a; x <= b + 1; x += 2.5) c.lineTo(x, Y + 4 + r() * 4); c.lineTo(b, Y - 0.5); c.fill(); c.lineCap = 'round';
    for (i = 0; i < 26; i++) { x = a + r() * (b - a); c.strokeStyle = A.css(A.mul(col, 0.78 + r() * 0.62)); c.lineWidth = 1; c.beginPath(); c.moveTo(x, Y + 3); c.lineTo(x + r() * 4 - 2, Y - 1 - r() * 3.6); c.stroke(); }
    if (id === 'autumn') for (i = 0; i < 4; i++) { c.fillStyle = ['#c9441f', '#e9862a', '#8f3a1c'][i % 3]; c.beginPath(); c.ellipse(X + r() * TS, Y + 1 + r() * 4, 2.2, 1.2, r() * 3, 0, 6.283); c.fill(); }
    if (id === 'spring' && r() < 0.6) { x = X + 6 + r() * 22; c.fillStyle = '#fff'; for (i = 0; i < 5; i++) { c.beginPath(); c.arc(x + Math.cos(i * 1.257) * 1.7, Y - 3 + Math.sin(i * 1.257) * 1.7, 1.2, 0, 6.283); c.fill(); } c.fillStyle = '#ffc93c'; c.beginPath(); c.arc(x, Y - 3, 1.1, 0, 6.283); c.fill(); }
  }
  function pond(c, X, Y, x, r, id, R) {
    var bed = cell(x, r + 1) === '#' || r + 1 >= ROWS, i, g, l = cell(x - 1, r) !== '~', e = cell(x + 1, r) !== '~';
    if (id === 'winter') { // 氷：青白い厚い板に、白いひびと雪
      g = c.createLinearGradient(X, Y, X + 8, Y + TS); g.addColorStop(0, '#f1faff'); g.addColorStop(0.35, '#b6dcf7'); g.addColorStop(1, '#79b6e2'); c.fillStyle = g; c.fillRect(X, Y, TS + 0.3, TS);
      c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.moveTo(X + 4, Y + TS); c.lineTo(X + 15, Y + 4); c.lineTo(X + 22, Y + 4); c.lineTo(X + 11, Y + TS); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(X + 27, Y + 5); c.lineTo(X + 21, Y + 13); c.lineTo(X + 26, Y + 19); c.lineTo(X + 19, Y + 29); c.moveTo(X + 21, Y + 13); c.lineTo(X + 12, Y + 16); c.stroke();
      c.fillStyle = '#fff'; c.fillRect(X, Y, TS + 0.3, 3.5); c.fillStyle = 'rgba(70,140,195,.55)'; c.fillRect(X, Y + 3.5, TS + 0.3, 1.2); c.fillStyle = 'rgba(40,100,150,.4)'; if (l) c.fillRect(X, Y, 1.5, TS); if (e) c.fillRect(X + TS - 1.5, Y, 1.5, TS); if (!bed) { c.fillRect(X, Y + TS - 2, TS, 2); for (i = 0; i < 4; i++) { var ix = X + 4 + i * 8 + R() * 4; c.fillStyle = 'rgba(200,230,250,.95)'; c.beginPath(); c.moveTo(ix - 2.2, Y + TS - 1); c.lineTo(ix + 2.2, Y + TS - 1); c.lineTo(ix, Y + TS + 5 + R() * 8); c.fill(); } } return;
    }
    if (id === 'summer') { // 干上がった底：ひび割れた泥。下が空いている所はくずれたかけらだけ
      if (!bed) { c.fillStyle = '#b08d62'; if (l) { c.beginPath(); c.moveTo(X, Y + 18); c.lineTo(X + 11, Y + TS); c.lineTo(X, Y + TS); c.fill(); } if (e) { c.beginPath(); c.moveTo(X + TS, Y + 18); c.lineTo(X + TS - 11, Y + TS); c.lineTo(X + TS, Y + TS); c.fill(); } c.strokeStyle = 'rgba(150,115,75,.75)'; c.lineWidth = 2; c.setLineDash([4, 5]); c.beginPath(); c.moveTo(X, Y + TS - 2); c.lineTo(X + TS, Y + TS - 2); c.stroke(); c.setLineDash([]); return; }
      g = c.createLinearGradient(0, Y + 24, 0, Y + TS); g.addColorStop(0, '#d9b98a'); g.addColorStop(1, '#a98457'); c.fillStyle = g; c.beginPath(); c.moveTo(X, Y + TS); c.lineTo(X, Y + (l ? 14 : TS - 8)); if (l) c.quadraticCurveTo(X + 5, Y + TS - 8, X + 14, Y + TS - 8); if (e) { c.lineTo(X + TS - 14, Y + TS - 8); c.quadraticCurveTo(X + TS - 5, Y + TS - 8, X + TS, Y + 14); } else c.lineTo(X + TS + 0.3, Y + TS - 8); c.lineTo(X + TS + 0.3, Y + TS); c.fill();
      c.strokeStyle = 'rgba(96,62,32,.8)'; c.lineWidth = 1.2; c.beginPath(); for (i = 0; i < 4; i++) { var h = X + 4 + i * 9; c.moveTo(h, Y + TS - 8); c.lineTo(h + 3, Y + TS - 4); c.lineTo(h + 1, Y + TS); c.moveTo(h + 3, Y + TS - 4); c.lineTo(h + 8, Y + TS - 5); } c.stroke(); return;
    }
    var au = id === 'autumn'; g = c.createLinearGradient(0, Y + 5, 0, Y + TS); g.addColorStop(0, au ? '#5fb0d6' : '#6cc6f2'); g.addColorStop(0.45, au ? '#2f84b8' : '#2f97dc'); g.addColorStop(1, au ? '#1d5f8e' : '#1b6db4'); c.fillStyle = g; c.fillRect(X, Y + 5, TS + 0.3, TS - 5);
    c.fillStyle = 'rgba(255,255,255,.13)'; c.beginPath(); c.moveTo(X + 6, Y + 6); c.lineTo(X + 14, Y + 6); c.lineTo(X + 8, Y + TS); c.lineTo(X, Y + TS); c.fill();
    c.fillStyle = '#5b5a50'; for (i = 0; i < 5; i++) { c.beginPath(); c.ellipse(X + 4.5 + i * 6.5, Y + TS - 2, 3.4 + R(), 2 + R() * 1.2, 0, 0, 6.283); c.fill(); } c.fillStyle = 'rgba(10,40,70,.3)'; if (l) c.fillRect(X, Y + 5, 3, TS - 5); if (e) c.fillRect(X + TS - 3, Y + 5, 3, TS - 5);
  }
  function leaf(c, x, y, a, l, col) { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = A.css(A.mul(col, 0.72)); c.beginPath(); c.moveTo(0, 0.6); c.quadraticCurveTo(l * 0.5, l * 0.52, l, 0.6); c.quadraticCurveTo(l * 0.5, -l * 0.3, 0, 0.6); c.fill(); c.fillStyle = A.css(col); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(l * 0.5, -l * 0.52, l, 0); c.quadraticCurveTo(l * 0.5, l * 0.24, 0, 0); c.fill(); c.strokeStyle = A.css(A.mul(col, 1.4), 0.8); c.lineWidth = 0.7; c.beginPath(); c.moveTo(1, 0); c.lineTo(l * 0.9, 0); c.stroke(); c.restore(); }
  function flower(c, x, y, s, a, b) { for (var i = 0; i < 5; i++) { var t = i * 1.2566 - 1.57; c.fillStyle = i % 2 ? a : b; c.beginPath(); c.ellipse(x + Math.cos(t) * s * 0.58, y + Math.sin(t) * s * 0.58, s * 0.52, s * 0.42, t, 0, 6.283); c.fill(); } c.fillStyle = '#ffc22e'; c.beginPath(); c.arc(x, y, s * 0.3, 0, 6.283); c.fill(); }
  function vine(c, X, Y, x, r, id) {
    var m = X + TS / 2, i, k; c.lineCap = 'round';
    if (!grown()) { c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 4; c.setLineDash([6, 5.67]); c.beginPath(); c.moveTo(m, Y); c.lineTo(m, Y + TS); c.stroke(); c.strokeStyle = 'rgba(56,130,52,.8)'; c.lineWidth = 2.2; c.stroke(); c.setLineDash([]); if (cell(x, r + 1) !== 'v') { c.strokeStyle = '#6b4526'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(m, Y + TS); c.quadraticCurveTo(m - 5, Y + TS - 8, m - 2, Y + TS - 14); c.stroke(); c.lineWidth = 1.6; c.beginPath(); c.moveTo(m - 2, Y + TS - 7); c.quadraticCurveTo(m + 6, Y + TS - 10, m + 7, Y + TS - 5); c.stroke(); } return; }
    var col = id === 'spring' ? [128, 206, 84] : [66, 164, 56];
    [[1, '#24602c', 5], [-1, '#3f8a3a', 3.6]].forEach(function (s) { c.strokeStyle = s[1]; c.lineWidth = s[2]; c.beginPath(); for (i = 0; i <= 12; i++) c.lineTo(m + s[0] * Math.sin((r + i / 12) * 6.283) * 5, Y + TS * i / 12); c.stroke(); });
    for (i = 0; i < 7; i++) { k = i % 2 ? 1 : -1; leaf(c, m + k * 2, Y + 3 + i * 4.8, (k > 0 ? -0.35 : 3.5) + (i % 3) * 0.16 * k, 12 + (i % 3), A.mul(col, 0.9 + (i % 3) * 0.1)); }
    if (id === 'spring' && r % 2) flower(c, m + 9, Y + 25, 5, '#f783ac', '#ffb3cc');
    if (vineTop(x, r)) { for (i = 0; i < 13; i++) leaf(c, X + 3 + i * 2.5, Y + 1 + (i % 3), i % 2 ? 0.5 : 2.6, 9, A.mul(col, 0.86 + (i % 4) * 0.09)); c.fillStyle = A.css(col); E.rr(c, X, Y - 1, TS, 2.6, 1.3); c.fill(); }
  }
  function flowerBridge(c, X, Y, wd) { // 花の橋（春だけ）。太いつるの上に花がびっしり
    var g = c.createLinearGradient(0, Y + 3, 0, Y + 20), i; g.addColorStop(0, '#7ccb5c'); g.addColorStop(1, '#2d7a37'); c.fillStyle = g; c.fillRect(X, Y + 3, wd + 0.3, 14);
    c.strokeStyle = 'rgba(24,74,34,.65)'; c.lineWidth = 1.4; for (i = 0; i < wd; i += 7) { c.beginPath(); c.moveTo(X + i, Y + 17); c.lineTo(X + i + 7, Y + 6); c.stroke(); }
    for (i = 3; i < wd; i += 5.4) leaf(c, X + i, Y + 14, 1.3 + (i % 3) * 0.2, 9, [112, 196, 84]);
    for (i = 0; i < Math.round(wd / 11.6); i++) { flower(c, X + 6 + i * 11.6, Y + 5, 6, i % 2 ? '#ffd3e0' : '#f0689a', i % 2 ? '#fff0f5' : '#f98fb5'); flower(c, X + 1 + i * 11.6 + 5, Y + 14, 3.4, '#ffb0ca', '#fff'); }
  }
  function snowWall(c, x, y, wd, h) { // 雪のかべ（冬だけ）
    var g = c.createLinearGradient(x, 0, x + wd, 0); g.addColorStop(0, '#ffffff'); g.addColorStop(0.55, '#eaf3fb'); g.addColorStop(1, '#b3cfe8'); c.fillStyle = g; E.rr(c, x, y, wd, h, wd * 0.24); c.fill(); c.strokeStyle = '#4f9ad6'; c.lineWidth = 2; c.stroke();
    c.strokeStyle = 'rgba(96,152,202,.75)'; c.lineWidth = 1.3; c.beginPath(); for (var i = 1; i < 3; i++) { c.moveTo(x + 2, y + h * i / 3); c.lineTo(x + wd - 2, y + h * i / 3); } c.moveTo(x + wd * 0.6, y + 3); c.lineTo(x + wd * 0.6, y + h / 3); c.moveTo(x + wd * 0.36, y + h / 3); c.lineTo(x + wd * 0.36, y + h * 2 / 3); c.moveTo(x + wd * 0.66, y + h * 2 / 3); c.lineTo(x + wd * 0.66, y + h - 2); c.stroke();
    c.fillStyle = '#fff'; c.beginPath(); c.ellipse(x + wd / 2, y + 3, wd * 0.46, 4, 0, 0, 6.283); c.fill();
  }
  function leafPile(c, X, Y) { var r = A.rng(5), i, a = X + TS / 2, b = Y + TS; A.soft(c, a, b, 25, 5, 0.5); c.fillStyle = '#a63c14'; c.beginPath(); c.ellipse(a, b, TS / 2 + 3, 19, 0, Math.PI, 0); c.fill(); for (i = 0; i < 74; i++) { var t = Math.PI + r() * Math.PI, d = Math.sqrt(1 - i / 80), u = a + Math.cos(t) * 20 * d, v = b - 1 + Math.sin(t) * 18 * d; leaf(c, u - 3, v, r() * 6.283, 6 + r() * 4, [[232, 104, 28], [250, 178, 40], [204, 58, 26], [244, 140, 34]][i % 4]); } }
  function burrow(c, X, Y, id, col) { // 巣穴：石で囲んだ丸い入口のある土まんじゅう
    var x = X + 18, y = Y + TS, r = A.rng(8), i, g = c.createRadialGradient(x - 6, y - 24, 3, x, y - 8, 30); A.glow(c, x, y - 16, 36, '#ffd24a', 0.6); A.soft(c, x + 2, y, 24, 5, 0.5); g.addColorStop(0, '#b07c4a'); g.addColorStop(1, '#6a4326'); c.fillStyle = g; c.beginPath(); c.moveTo(X - 1, y); c.bezierCurveTo(X, y - 42, X + 36, y - 42, X + 37, y); c.fill(); c.strokeStyle = '#3d2313'; c.lineWidth = 2; c.stroke();
    c.fillStyle = id === 'winter' ? '#fff' : A.css(col); c.beginPath(); c.moveTo(X + 3, y - 17); c.bezierCurveTo(X + 7, y - 38, X + 29, y - 38, X + 33, y - 17); for (i = 6; i >= 0; i--) c.lineTo(X + 3 + i * 5, y - 23 + (i % 2 ? 3 : -2) + Math.abs(i - 3) * 1.6); c.fill(); if (id !== 'winter') for (i = 0; i < 12; i++) { var a = r() * 26 + X + 5; c.strokeStyle = A.css(A.mul(col, 0.8 + r() * 0.5)); c.lineWidth = 1; c.beginPath(); c.moveTo(a, y - 27); c.lineTo(a + r() * 4 - 2, y - 34 + Math.abs(a - x) * 0.5); c.stroke(); }
    for (i = 0; i < 9; i++) { a = Math.PI * (1 + i / 8); g = 176 + r() * 40; c.fillStyle = A.css([g, g * 0.96, g * 0.88]); c.beginPath(); c.ellipse(x + Math.cos(a) * 12, y - 9 + Math.sin(a) * 11, 3.6, 3, a, 0, 6.283); c.fill(); }
    g = c.createRadialGradient(x, y - 5, 1, x, y - 7, 12); g.addColorStop(0, '#ffc24a'); g.addColorStop(0.55, '#a8601c'); g.addColorStop(1, '#2b180c'); c.fillStyle = g; c.beginPath(); c.moveTo(x - 10, y); c.lineTo(x - 10, y - 9); c.arc(x, y - 9, 10, Math.PI, 0); c.lineTo(x + 10, y); c.fill();
  }
  function spout(c, X, Y, wt) { // 滝の出口の岩（どの季節にもある）
    var r = A.rng(4); [[7, 0, 9], [28, 0, 9], [17, -4, 11]].forEach(function (d) { c.fillStyle = '#6d7276'; c.beginPath(); c.ellipse(X + d[0], Y + d[1], d[2], 7, 0, 0, 6.283); c.fill(); c.fillStyle = '#a3a8a8'; c.beginPath(); c.ellipse(X + d[0] - 2, Y + d[1] - 2, d[2] * 0.72, 4, 0, 0, 6.283); c.fill(); }); c.fillStyle = wt ? '#fff' : '#6aa04a'; c.beginPath(); c.ellipse(X + 16, Y - 9, 9, 2.6, 0, 0, 6.283); c.fill();
  }
  function iceFall(c, X, Y, k) { // 凍った滝：つららの柱
    var g = c.createLinearGradient(X + 4, 0, X + 31, 0); g.addColorStop(0, '#8fc6ea'); g.addColorStop(0.3, '#f4fbff'); g.addColorStop(0.55, '#b9def6'); g.addColorStop(0.75, '#eef8ff'); g.addColorStop(1, '#6fb0dc'); c.fillStyle = g; c.fillRect(X + 4, Y, 27, TS + 0.3); c.strokeStyle = 'rgba(66,138,190,.5)'; c.lineWidth = 1; for (var i = 0; i < 4; i++) { c.beginPath(); c.moveTo(X + 8 + i * 6, Y); c.lineTo(X + 9 + i * 6 + (k + i) % 2 * 2, Y + TS); c.stroke(); } c.fillStyle = '#fff'; for (i = 0; i < 4; i++) { var a = X + 7 + i * 7, b = Y + (k * 9 + i * 13) % 22; c.beginPath(); c.moveTo(a - 2, b); c.lineTo(a + 2, b); c.lineTo(a, b + 13); c.fill(); }
  }
  function fall(c, x, y, wd, h, t) { // 流れる滝。35px でくり返す絵をずらして流す
    var s = A.spr('season-fall', 27, 70, function (k) { var g = k.createLinearGradient(-13.5, 0, 13.5, 0), r = A.rng(6), i; g.addColorStop(0, '#2a86d2'); g.addColorStop(0.25, '#69bdf0'); g.addColorStop(0.5, '#c5e9fc'); g.addColorStop(0.75, '#69bdf0'); g.addColorStop(1, '#2a86d2'); k.fillStyle = g; k.fillRect(-14, -35, 28, 70); k.lineCap = 'round'; for (i = 0; i < 20; i++) { var a = r() * 24 - 12, b = r() * 35, l = 7 + r() * 14; k.strokeStyle = i % 4 ? 'rgba(255,255,255,.72)' : 'rgba(22,96,168,.5)'; k.lineWidth = 1 + r() * 1.4; for (var j = -2; j < 2; j++) { k.beginPath(); k.moveTo(a, b + j * 35); k.lineTo(a, b + j * 35 + l); k.stroke(); } } });
    var o = 35 - t % 35; for (var yy = 0; yy < h; yy += 35) { var hh = Math.min(35, h - yy); c.drawImage(s, 0, o * 2, 54, hh * 2, x, y + yy, wd, hh); }
  }
  function moving(c, se) { // 動く水と、「ここに出る」目じるし・キノコ
    var id = se.id, pa = 0.75 + 0.2 * Math.sin(E.t * 3), i, r, x;
    if (id === 'spring' || id === 'autumn') {
      art.ponds.forEach(function (p) {
        c.fillStyle = id === 'autumn' ? 'rgba(190,228,244,.6)' : 'rgba(214,242,255,.65)'; c.beginPath(); for (i = 0; i <= p[2]; i += 5) c.lineTo(p[0] + i, p[1] + 6 + Math.sin(E.t * 4 + (p[0] + i) * 0.2) * 2); for (i = p[2]; i >= 0; i -= 5) c.lineTo(p[0] + i, p[1] + 9.5 + Math.sin(E.t * 3 + (p[0] + i) * 0.13) * 2); c.fill();
        c.strokeStyle = '#fff'; c.lineWidth = 1.6; c.beginPath(); for (i = 0; i <= p[2]; i += 5) c.lineTo(p[0] + i, p[1] + 6 + Math.sin(E.t * 4 + (p[0] + i) * 0.2) * 2); c.stroke();
        c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 1.2; c.beginPath(); for (i = 0; i < p[2]; i += 35) { x = p[0] + 10 + i + Math.sin(E.t + i) * 5; c.moveTo(x, p[1] + 17); c.lineTo(x + 9, p[1] + 17); c.moveTo(x + 9, p[1] + 25); c.lineTo(x + 14, p[1] + 25); } c.stroke();
      });
      art.falls.forEach(function (f) { fall(c, f[0] + 4, f[1], 27, f[2], E.t * 90); A.glow(c, f[0] + 17, f[1] + f[2] - 3, 24, '#ffffff', 0.55); c.fillStyle = '#fff'; for (i = 0; i < 6; i++) { c.beginPath(); c.arc(f[0] + 4 + i * 5.6, f[1] + f[2] - 3 + Math.sin(E.t * 9 + i) * 2, 3.6, 0, 6.283); c.fill(); } });
    }
    for (r = 0; r < ROWS; r++) for (x = 0; x < COLS; x++) {
      var ch = MAP[r][x], X = x * TS + TS / 2, Y = OY + r * TS;
      if (ch === 'M') {
        if (id === 'autumn') { var sq = S.boing ? 1 - Math.sin(S.boing / 0.35 * Math.PI) * 0.25 : 1; A.soft(c, X, Y + TS, 20, 4, 0.5); c.save(); c.translate(X, Y + TS); c.scale(1 / sq, sq); mush(c, 0, 0, 0.82); c.restore(); }
        else A.stamp(c, mark('M'), X, Y + 15, 1, 0, pa);
      } else if (ch === 'L' && id !== 'autumn' || ch === 'B' && id !== 'spring' || ch === 'S' && id !== 'winter') A.stamp(c, mark(ch), X, Y + 15, 1, 0, pa);
    }
  }
  function mark(ch) { // その季節になると出てくる物の目じるし（点線の形＋小さな実物）。真ん中はマスの (17.5, 15)
    return A.spr('season-mark' + ch, 52, 52, function (c) {
      function dash(col) { [['rgba(255,255,255,.95)', 5], [col, 2.8]].forEach(function (s) { c.strokeStyle = s[0]; c.lineWidth = s[1]; c.stroke(); }); c.setLineDash([]); }
      c.translate(-17.5, -15); c.setLineDash([5, 4]);
      if (ch === 'L') { c.beginPath(); c.ellipse(17.5, TS - 4, TS / 2 + 3, 16, 0, Math.PI, 0); c.fillStyle = 'rgba(255,190,110,.5)'; c.fill(); dash('#d9520a'); [[4, [232, 100, 26]], [14, [250, 176, 5]], [24, [208, 62, 20]]].forEach(function (l) { leaf(c, l[0], TS - 3, -0.3, 8, l[1]); }); }
      else if (ch === 'M') { c.beginPath(); c.ellipse(17.5, TS - 15, 18, 12, 0, Math.PI, 0); c.fillStyle = 'rgba(255,196,190,.6)'; c.fill(); dash('#d92a2a'); mush(c, 17.5, TS, 0.34); }
      else if (ch === 'B') { E.rr(c, 1, 3, TS - 2, 16, 3); c.fillStyle = 'rgba(255,214,228,.75)'; c.fill(); dash('#e64a86'); [11, 24].forEach(function (x) { c.fillStyle = '#4b9b45'; c.beginPath(); c.ellipse(x, 14, 3.4, 2.4, 0, 0, 6.283); c.fill(); c.fillStyle = '#f0689a'; c.beginPath(); c.ellipse(x, 10.5, 3, 4.2, 0, 0, 6.283); c.fill(); c.fillStyle = '#ffc4d8'; c.beginPath(); c.ellipse(x - 0.9, 9.4, 1, 2, 0, 0, 6.283); c.fill(); }); }
      else { E.rr(c, 3, -2, TS - 6, TS + 1, 5); c.fillStyle = 'rgba(226,241,255,.65)'; c.fill(); dash('#2f8fdc'); c.fillStyle = '#b9d3ea'; c.beginPath(); c.ellipse(17.5, TS - 1, 12, 5, 0, Math.PI, 0); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.ellipse(16.5, TS - 1.6, 11, 4.4, 0, Math.PI, 0); c.fill(); }
    });
  }
  function dot(c, x, y, col, rr) { A.ball(c, x, y, rr || 9, col); }
  function mush(c, x, y, k) { // 大きなキノコ（x,y は根元）
    A.stamp(c, A.spr('season-mush', 60, 60, function (c) {
      c.translate(0, 24); var g = c.createLinearGradient(-8, 0, 8, 0); g.addColorStop(0, '#fffaf0'); g.addColorStop(1, '#cdb592'); c.fillStyle = g; c.beginPath(); c.moveTo(-6, -19); c.quadraticCurveTo(-6, -8, -9, 0); c.lineTo(9, 0); c.quadraticCurveTo(6, -8, 6, -19); c.fill();
      c.fillStyle = '#e9d3b0'; c.beginPath(); c.ellipse(0, -16, 20, 4, 0, 0, 6.283); c.fill(); c.strokeStyle = 'rgba(140,100,60,.6)'; c.lineWidth = 0.8; for (var i = -3; i < 4; i++) { c.beginPath(); c.moveTo(i * 2, -18); c.lineTo(i * 5.4, -13); c.stroke(); }
      g = c.createRadialGradient(-8, -29, 2, 0, -18, 25); g.addColorStop(0, '#ff8b7a'); g.addColorStop(0.4, '#e2322c'); g.addColorStop(1, '#96141c'); c.fillStyle = g; c.beginPath(); c.moveTo(-22, -16); c.bezierCurveTo(-21, -39, 21, -39, 22, -16); c.quadraticCurveTo(0, -11, -22, -16); c.fill();
      [[-11, -24, 4], [4, -29, 4.5], [14, -20, 3], [0, -18.5, 2.4], [-18, -18, 1.8]].forEach(function (d) { c.fillStyle = 'rgba(120,10,20,.4)'; c.beginPath(); c.ellipse(d[0] + 0.7, d[1] + 0.9, d[2], d[2] * 0.82, 0, 0, 6.283); c.fill(); c.fillStyle = '#fffaf2'; c.beginPath(); c.ellipse(d[0], d[1], d[2], d[2] * 0.82, 0, 0, 6.283); c.fill(); });
    }), x, y - 24 * k, k);
  }
  // ふちどりつきの絵（大きさはほぼ元のまま）。1回だけ作って覚える
  var rims = {};
  function rimmed(key, spr, dark, a, b) { return rims[key] || (rims[key] = A.rim(A.rim(spr, dark, a, true), '#fffdf4', b)); }
  function acorn(c, x, y) { // 取る物＝金色
    A.glow(c, x, y, 21, '#ffc928', 0.6);
    A.stamp(c, rimmed('acorn', A.spr('season-acorn', 32, 36, function (c) {
      c.translate(0, 1); var g = c.createRadialGradient(-3, 0, 1, 0, 3, 13); g.addColorStop(0, '#fff0a0'); g.addColorStop(0.4, '#ffc02a'); g.addColorStop(1, '#ef8a10'); c.fillStyle = g; c.beginPath(); c.moveTo(-8, -3); c.bezierCurveTo(-9, 7, -4, 11, 0, 13.5); c.bezierCurveTo(4, 11, 9, 7, 8, -3); c.fill();
      c.fillStyle = '#93450f'; c.beginPath(); c.moveTo(-9.4, -2); c.bezierCurveTo(-9.4, -11, 9.4, -11, 9.4, -2); c.quadraticCurveTo(0, 1.5, -9.4, -2); c.fill(); c.strokeStyle = '#d98a3a'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-6.6, -5); c.quadraticCurveTo(0, -9.4, 6.6, -5); c.stroke();
      c.strokeStyle = '#6b3410'; c.lineWidth = 2.2; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -8); c.quadraticCurveTo(0, -11, 2, -12.5); c.stroke(); c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.ellipse(-3.6, 2, 1.5, 3.2, 0.2, 0, 6.283); c.fill();
    }, 3), '#5a2806', 1.3, 1.2), x, y);
  }
  // コロ。pose：w0〜w5 歩き／air 空中／hurt 痛い。足もとの中央が (0,18)
  function koroSpr(pose, win) {
    return A.spr('season-koro' + pose + (win ? 'w' : ''), 58, 54, function (c) {
      var r = A.rng(12), ph = pose[0] === 'w' ? +pose[1] / 6 * 6.283 : 0, air = pose === 'air' || pose === 'hurt', i, k, a; c.translate(0, 18); c.lineCap = 'round';
      function foot(x, y, col) { c.strokeStyle = col; c.lineWidth = 4; c.beginPath(); c.moveTo(x, y - 4); c.lineTo(x + 0.6, y - 1.6); c.stroke(); c.fillStyle = col; c.beginPath(); c.ellipse(x + 1.8, y - 1.3, 3.2, 1.5, 0, 0, 6.283); c.fill(); }
      function step(x, o, col) { var q = air ? 0 : Math.sin(ph + o) * 3.4; foot(x + q + (air ? (x > 0 ? 3 : -3) : 0), (air ? 1.5 : 0) - Math.max(0, Math.cos(ph + o)) * (air ? 0 : 2), col); }
      step(-7, 3.14, '#8a6550'); step(7, 0, '#8a6550');
      var g = c.createRadialGradient(-7, -18, 2, -3, -12, 18); g.addColorStop(0, '#93512a'); g.addColorStop(1, '#4a200e'); // 背中
      for (k = 0; k < 4; k++) for (i = 0; i < 19; i++) { // とげ（外がわから内がわへ、根元は暗く先は明るい）
        a = Math.PI * (0.86 + (i + (k % 2) * 0.5) / 19 * 1.0); var q = 1 - k * 0.2, X = -3 + Math.cos(a) * 11 * q, Y = -11.5 + Math.sin(a) * 9.5 * q, l = 7.4 + r() * 1.8, t = a - 0.32, dx = Math.cos(t) * l, dy = Math.sin(t) * l * 0.95;
        c.strokeStyle = k % 2 ? '#7a3f1c' : '#4d2411'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(X, Y); c.lineTo(X + dx * 0.7, Y + dy * 0.7); c.stroke(); c.strokeStyle = k > 1 ? '#f3bf7e' : '#c98246'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(X + dx * 0.55, Y + dy * 0.55); c.lineTo(X + dx, Y + dy); c.stroke();
        if (k === 0 && i === 18) { c.fillStyle = g; c.beginPath(); c.ellipse(-3, -11, 12.6, 10, 0, 0, 6.283); c.fill(); } }
      g = c.createLinearGradient(0, -12, 0, 0); g.addColorStop(0, '#f6dcbb'); g.addColorStop(1, '#cfa37a'); c.fillStyle = g; c.beginPath(); c.ellipse(-1, -5, 11, 4.6, 0, 0, 6.283); c.fill(); // おなか
      step(-9, 0, '#c4977a'); step(9, 3.14, '#c4977a');
      g = c.createRadialGradient(6, -14, 1, 8, -9, 12); g.addColorStop(0, '#fff8ea'); g.addColorStop(1, '#f6d2a4'); c.fillStyle = g; c.beginPath(); c.moveTo(2, -16); c.bezierCurveTo(9, -18, 13, -13, 17.5, -9.8); c.bezierCurveTo(18, -7, 14, -4.5, 9, -3.2); c.bezierCurveTo(1, -2, -2, -8, 2, -16); c.fill(); // 顔
      for (i = 0; i < 12; i++) { c.strokeStyle = i % 2 ? '#fff4e0' : '#d9ae80'; c.lineWidth = 0.9; X = 1 - Math.sin(i / 11 * 3.1) * 2.6; Y = -15.5 + i * 1.1; c.beginPath(); c.moveTo(X + 2.5, Y); c.lineTo(X - 1.6, Y - 0.6 + r()); c.stroke(); } // ほおの毛
      c.fillStyle = '#7a5134'; c.beginPath(); c.arc(1.6, -16.5, 3.4, 0, 6.283); c.fill(); c.fillStyle = '#eab09a'; c.beginPath(); c.arc(2.1, -16.2, 1.9, 0, 6.283); c.fill(); // 耳
      c.fillStyle = 'rgba(244,120,110,.5)'; c.beginPath(); c.ellipse(6.4, -6.8, 2.6, 1.8, 0, 0, 6.283); c.fill();
      if (pose === 'hurt') { c.strokeStyle = '#2a1a12'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(6.4, -13.4); c.lineTo(9.4, -11.6); c.lineTo(6.4, -10); c.stroke(); }
      else if (pose[2] === 'b') { c.strokeStyle = '#2a1a12'; c.lineWidth = 1.4; c.beginPath(); c.arc(8.4, -12, 2, 0.3, 2.8); c.stroke(); }
      else { c.fillStyle = '#1d120c'; c.beginPath(); c.ellipse(8.4, -11.8, 2, 2.3, 0, 0, 6.283); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(7.8, -12.6, 0.8, 0, 6.283); c.fill(); }
      A.ball(c, 17.2, -9.6, 2.3, '#2c1f1c'); c.strokeStyle = '#8a5a3c'; c.lineWidth = 1; c.beginPath(); c.arc(13, -7.4, 2.2, 0.5, 2.1); c.stroke();
      if (win) { c.strokeStyle = '#8f1720'; c.lineWidth = 6; c.beginPath(); c.moveTo(1, -14.5); c.quadraticCurveTo(-1.5, -6, 4.5, -2.6); c.stroke(); c.strokeStyle = '#e8383a'; c.lineWidth = 4.4; c.beginPath(); c.moveTo(1, -14.5); c.quadraticCurveTo(-1.5, -6, 4.5, -2.6); c.stroke(); c.fillStyle = '#d42a30'; c.beginPath(); c.moveTo(-1, -7); c.lineTo(-10, -4 + Math.sin(ph) * 1.4); c.lineTo(-9, 0.6 + Math.sin(ph) * 1.4); c.lineTo(1, -3); c.fill(); c.strokeStyle = '#ffd9d2'; c.lineWidth = 1; c.beginPath(); c.moveTo(-7, -5); c.lineTo(-6, -0.4); c.moveTo(-1.6, -10.4); c.lineTo(2.2, -9.6); c.stroke(); }
    }, 3);
  }
  function koro(c, x, y, w, se) {
    var bob = w.mode === 'walk' ? Math.abs(Math.sin(E.t * 10)) * 2 : 0, air = w.mode === 'fall' || w.mode === 'jump', k = 1, rot = 0;
    var pose = w.mode === 'hurt' ? 'hurt' : air ? 'air' : 'w' + (w.mode === 'walk' || w.mode === 'climb' ? Math.floor(E.t * 10 / 6.283 * 6) % 6 : 0) + (E.t % 2.6 < 0.13 ? 'b' : '');
    if (w.mode === 'home') k = 1 - Math.min(1, S.done); if (k <= 0) return; if (!air && w.mode !== 'climb') A.soft(c, x, y, 19, 5, 0.6);
    if (w.mode === 'climb') rot = -0.85 + Math.sin(E.t * 10) * 0.05; else if (w.mode === 'jump') rot = w.vy < 0 ? -0.3 : 0.2;
    c.save(); c.translate(x, y - bob - 16 * k); c.scale(w.dir * k, k); if (rot) c.rotate(rot); A.stamp(c, rimmed('k' + pose + (se.id === 'winter'), koroSpr(pose, se.id === 'winter'), '#2a1208', 1.2, 1.3), 0, -2); c.restore();
  }
  function flake(f) { // 花びら・落ち葉・雪
    return A.spr('season-fl' + f.k + f.c, 20, 20, function (c) {
      if (f.k === 'snow') { var g = c.createRadialGradient(-1, -1, 0.5, 0, 0, 4.6); g.addColorStop(0, '#fff'); g.addColorStop(0.6, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(-5, -5, 10, 10); return; }
      var b = A.hex(f.c); if (sea() === 'autumn' || b[2] < 120) { c.translate(-5.5, 0); leaf(c, 0, 0, 0, 11, b); return; }
      c.fillStyle = A.css(A.mul(b, 0.86)); c.beginPath(); c.ellipse(0.4, 0.5, 5.4, 3.1, 0, 0, 6.283); c.fill(); c.fillStyle = f.c; c.beginPath(); c.ellipse(0, 0, 5.4, 2.8, 0, 0, 6.283); c.fill(); c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.ellipse(-1.4, -0.8, 2.4, 1, 0, 0, 6.283); c.fill();
    });
  }
  // 下の操作盤：木の板に、季節のメダル型ボタン
  function panel() { return A.spr('season-panel', 420, 132, function (c) { c.translate(-210, -66); A.wood(c, 420, 132, '#8a5f3c', 33, false, 17); c.fillStyle = 'rgba(40,20,8,.2)'; c.fillRect(0, 0, 420, 132); var g = c.createLinearGradient(0, 0, 0, 12); g.addColorStop(0, '#e2b47c'); g.addColorStop(0.5, '#a9763f'); g.addColorStop(1, '#6a4423'); c.fillStyle = g; c.fillRect(0, 0, 420, 9); c.fillStyle = 'rgba(25,10,0,.32)'; c.fillRect(0, 9, 420, 5); [12, 408].forEach(function (x) { [26, 118].forEach(function (y) { A.ball(c, x, y, 4, '#c9b083', 'metal'); }); }); }); }
  function medal(i, on) { // 半径34。選んでいる季節は明るいつや、ほかは暗い色ガラス
    return A.spr('season-medal' + i + on, 84, 84, function (c) {
      var b = A.hex(SEASONS[i].col), g = c.createLinearGradient(-30, -34, 30, 34); A.soft(c, 2, 5, 40, 40, 0.75); g.addColorStop(0, '#fffbea'); g.addColorStop(0.35, on ? '#f0cf83' : '#cbb89a'); g.addColorStop(0.65, on ? '#a97a34' : '#7f6b52'); g.addColorStop(1, on ? '#f3d796' : '#b5a184'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 36, 0, 6.283); c.fill();
      c.fillStyle = A.css(A.mul(b, 0.5)); c.beginPath(); c.arc(0, 0, 32, 0, 6.283); c.fill(); g = c.createRadialGradient(-10, -14, 3, 0, 0, 32); if (on) { g.addColorStop(0, A.css(A.mix(b, [255, 255, 255], 0.42))); g.addColorStop(0.5, A.css(b)); g.addColorStop(1, A.css(A.mul(b, 0.72))); } else { g.addColorStop(0, A.css(A.mul(b, 0.62))); g.addColorStop(1, A.css(A.mul(b, 0.36))); }
      c.fillStyle = g; c.beginPath(); c.arc(0, 1, 30.5, 0, 6.283); c.fill(); if (!on) { c.strokeStyle = SEASONS[i].col; c.lineWidth = 2.6; c.beginPath(); c.arc(0, 0, 31, 0, 6.283); c.stroke(); }
      c.fillStyle = 'rgba(255,255,255,' + (on ? 0.3 : 0.14) + ')'; c.beginPath(); c.ellipse(0, -17, 21, 10.5, 0, 0, 6.283); c.fill();
    });
  }
  function seasonIcon(c, x, y, id, on, k) {
    A.stamp(c, A.spr('season-ic' + id, 34, 34, function (c) {
      [['rgba(20,20,40,.34)', 1.2], ['#fff', 0]].forEach(function (q) { var i, a; c.save(); c.translate(q[1] * 0.6, q[1]); var main = !q[1]; c.lineCap = 'round';
        if (id === 'spring') { for (i = 0; i < 5; i++) { a = i * 1.2566 - 1.57; c.fillStyle = main ? '#fff0f6' : q[0]; c.beginPath(); c.ellipse(Math.cos(a) * 6.4, Math.sin(a) * 6.4, 5, 3.9, a, 0, 6.283); c.fill(); } if (main) { c.fillStyle = '#fab005'; c.beginPath(); c.arc(0, 0, 3, 0, 6.283); c.fill(); } }
        else if (id === 'summer') { c.fillStyle = c.strokeStyle = main ? '#fff7cf' : q[0]; c.beginPath(); c.arc(0, 0, 7, 0, 6.283); c.fill(); c.lineWidth = 2.4; for (i = 0; i < 8; i++) { a = i * 0.785; c.beginPath(); c.moveTo(Math.cos(a) * 9.6, Math.sin(a) * 9.6); c.lineTo(Math.cos(a) * 13, Math.sin(a) * 13); c.stroke(); } }
        else if (id === 'autumn') { c.fillStyle = main ? '#ffe8cc' : q[0]; c.beginPath(); [[0, -12], [3, -7], [7, -9], [6.4, -3.6], [12, -4], [8.6, 0.6], [11, 4], [4, 4.4], [1.2, 6], [1.2, 12], [-1.2, 12], [-1.2, 6], [-4, 4.4], [-11, 4], [-8.6, 0.6], [-12, -4], [-6.4, -3.6], [-7, -9], [-3, -7]].forEach(function (p) { c.lineTo(p[0], p[1]); }); c.closePath(); c.fill(); if (main) { c.strokeStyle = 'rgba(200,90,20,.7)'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(0, 6); c.lineTo(0, -8); c.moveTo(0, 3); c.lineTo(7, -2); c.moveTo(0, 3); c.lineTo(-7, -2); c.stroke(); } }
        else { c.strokeStyle = main ? '#fff' : q[0]; c.lineWidth = 2; for (i = 0; i < 6; i++) { c.save(); c.rotate(i * 1.0472); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -11.6); c.moveTo(-3, -9.4); c.lineTo(0, -6.6); c.lineTo(3, -9.4); c.stroke(); c.restore(); } }
        c.restore(); });
    }), x, y, k || 1, 0, on ? 1 : 0.85);
  }
  E.__dbg = function () { return { S: S, w: w, need: needAhead, L: L }; };
})();
