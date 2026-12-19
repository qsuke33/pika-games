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
    id: 'season', emoji: '🍂', STAGES: 15, tapStart: true,
    name: { ja: 'きせつスイッチ', en: 'Season Switch' },
    howto: { ja: 'ハリネズミのコロは自分で歩きます。あなたは下のボタンで季節を切りかえるだけ。<br>季節が変わると、池が凍ったり、つたが伸びたりします。最初の2面だけ、コロの頭の上のマークが次にする季節を教えてくれます。<br>コロを巣穴まで連れて帰ろう！ どんぐりを集めると星が増えます。',
             en: 'Koro the hedgehog walks on its own. All you do is switch the season with the buttons below.<br>Seasons freeze ponds, grow vines and more. In the first two stages, a bubble above Koro shows the season to pick.<br>Get Koro home! Acorns earn extra stars.' },
    newItems: function (E) {
      var st = E.stage, sc = function (id) { return function (c, x, y) { dot(c, x, y, SEASONS[SI[id]].col); }; };
      if (st === 1) return [
        { text: T({ ja: '冬：池が凍って、上を歩ける', en: 'Winter: ponds freeze so Koro can walk on them' }), icon: sc('winter') },
        { text: T({ ja: '頭の上のマーク＝次にする季節', en: 'Bubble over Koro = season to pick' }), icon: function (c, x, y) { c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, 9, 0, 6.283); c.fill(); dot(c, x, y, SEASONS[3].col, 5); } }];
      if (st === 2) return [{ text: T({ ja: '春：つたが伸びて、登れる', en: 'Spring: vines grow and can be climbed' }), icon: sc('spring') },
        { text: T({ ja: 'つたの上で冬→つたが枯れて落ちる', en: 'Switch to winter on a vine and it withers' }), icon: sc('winter') }];
      if (st === 3) return [{ text: T({ ja: '夏：池が干上がり、底を歩ける', en: 'Summer: ponds dry up (and vines grow)' }), icon: sc('summer') },
        { text: T({ ja: '干上がった池で冬→氷で押し上げ', en: 'Freeze a dry pond to be pushed up by the ice' }), icon: sc('winter') },
        { text: T({ ja: 'ここからは頭の上のマークなし', en: 'No more hint bubble from here' }), icon: function (c, x, y) { c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, 9, 0, 6.283); c.fill(); c.strokeStyle = '#e03131'; c.lineWidth = 3; c.beginPath(); c.moveTo(x - 7, y - 7); c.lineTo(x + 7, y + 7); c.stroke(); } }];
      if (st === 4) return [{ text: T({ ja: '秋：落ち葉で高い所からも着地OK', en: 'Autumn: leaf piles cushion big drops' }), icon: sc('autumn') },
        { text: T({ ja: '滝：夏だけ通れる（ほかは押し戻す）', en: 'Waterfall: passable only in summer' }), icon: function (c, x, y) { c.fillStyle = '#4dabf7'; c.fillRect(x - 5, y - 10, 10, 20); } }];
      if (st === 5) return [{ text: T({ ja: '4つの季節をぜんぶ使う', en: 'All four seasons at once' }), icon: sc('autumn') }];
      if (st === 6) return [{ text: T({ ja: 'キノコ：秋だけ大きくなり、乗ると上へジャンプ', en: 'Mushroom: grows in autumn and bounces Koro up' }), icon: function (c, x, y) { mush(c, x, y + 8, 0.55); } }];
      if (st === 7) return [{ text: T({ ja: '雪のかべ：冬だけ出て、コロが折り返す', en: 'Snow wall: appears in winter and turns Koro back' }), icon: function (c, x, y) { c.fillStyle = '#fff'; c.fillRect(x - 9, y - 10, 18, 20); c.strokeStyle = '#74c0fc'; c.lineWidth = 2; c.strokeRect(x - 9, y - 10, 18, 20); } },
        { text: T({ ja: '先が危ないときは、折り返して別の道へ', en: 'If the way ahead is deadly, turn back' }), icon: sc('winter') }];
      if (st === 8) return [{ text: T({ ja: 'キノコ・雪のかべ・滝の組み合わせ', en: 'Mushroom, snow wall and waterfall together' }), icon: sc('autumn') }];
      if (st === 9) return [{ text: T({ ja: '左向きでもキノコでジャンプできる', en: 'Mushrooms work facing left too' }), icon: sc('autumn') }];
      if (st === 10) return [{ text: T({ ja: '最終面：ぜんぶのしかけを使う', en: 'Final: every trick' }), icon: sc('spring') }];
      var fb = function (c, x, y) { c.fillStyle = '#8ce99a'; c.fillRect(x - 12, y - 2, 24, 8); c.fillStyle = '#f783ac'; [-6, 6].forEach(function (d) { c.beginPath(); c.arc(x + d, y - 4, 4, 0, 6.283); c.fill(); }); };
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
      var se = SEASONS[S.season], pv = SEASONS[S.prev];
      skyFill(c, pv, 1); skyFill(c, se, S.blend);
      var sx = 330, sy = 92;
      c.fillStyle = se.id === 'winter' ? 'rgba(255,255,255,.8)' : se.id === 'autumn' ? '#ffa94d' : '#ffe066';
      c.beginPath(); c.arc(sx, sy + 20, 26, 0, 6.283); c.fill();
      c.fillStyle = se.id === 'winter' ? '#ced4da' : se.id === 'autumn' ? '#e8a87c' : '#8ce99a';
      c.beginPath(); c.moveTo(0, OY + 140); c.quadraticCurveTo(90, OY + 40, 200, OY + 120); c.quadraticCurveTo(300, OY + 30, 420, OY + 110); c.lineTo(420, OY + 140); c.fill();
      for (var r = 0; r < ROWS; r++) for (var col = 0; col < COLS; col++) drawCell(c, col, r, se);
      var g = goalPos(), gx = g.c * TS, gy = OY + g.r * TS;
      c.fillStyle = '#3b2a1a'; c.beginPath(); c.ellipse(gx + 18, gy + 22, 16, 13, 0, Math.PI, 0); c.fill(); c.fillRect(gx + 2, gy + 22, 32, 13);
      c.fillStyle = '#ffd166'; c.globalAlpha = 0.5 + 0.3 * Math.sin(E.t * 4); c.beginPath(); c.arc(gx + 18, gy + 24, 5, 0, 6.283); c.fill(); c.globalAlpha = 1;
      E.outlined(c, T({ ja: '巣穴', en: 'HOME' }), gx + 18, gy - 8, 12, '#ffd166');
      ACORNS.forEach(function (a, i) { if (!S.got[i]) acorn(c, (a.c + 0.5) * TS, OY + a.r * TS + 18 + Math.sin(E.t * 3 + i) * 2); });
      if (!(w.mode === 'hurt' && w.t < 0.9)) koro(c, w.x * TS, OY + w.y * TS + TS, w, se);
      // ヒントの吹き出し
      var nd = E.state === 'play' && E.stage <= 2 ? needAhead() : null; // 頭の上のマークは1・2面だけ
      if (nd) {
        var bx = w.x * TS, by = OY + w.y * TS - 26 + Math.sin(E.t * 8) * 2, ns = SEASONS[SI[nd]];
        c.fillStyle = '#fff'; c.beginPath(); c.arc(bx, by, 17, 0, 6.283); c.fill(); c.beginPath(); c.moveTo(bx - 5, by + 14); c.lineTo(bx + 5, by + 14); c.lineTo(bx, by + 23); c.fill();
        c.fillStyle = ns.col; c.beginPath(); c.arc(bx, by, 13, 0, 6.283); c.fill(); seasonIcon(c, bx, by, nd, true, 0.8);
      }
      S.flake.forEach(function (f) {
        c.fillStyle = f.c; c.save(); c.translate(f.x, f.y); c.rotate(f.r);
        if (f.k === 'snow') { c.beginPath(); c.arc(0, 0, f.s, 0, 6.283); c.fill(); } else { c.beginPath(); c.ellipse(0, 0, f.s * 1.4, f.s * 0.7, 0, 0, 6.283); c.fill(); }
        c.restore();
      });
      if (S.msg) { c.globalAlpha = Math.min(1, S.msg.t * 2); var mw = 300; c.fillStyle = 'rgba(20,20,35,.75)'; c.beginPath(); c.roundRect ? c.roundRect(210 - mw / 2, OY - 34, mw, 32, 16) : c.rect(210 - mw / 2, OY - 34, mw, 32); c.fill(); E.outlined(c, S.msg.text, 210, OY - 18, 16, S.msg.col); c.globalAlpha = 1; }
      c.fillStyle = 'rgba(30,25,45,.85)'; c.fillRect(0, BTN_Y - 52, E.W, E.H - BTN_Y + 52);
      var av = avail();
      av.forEach(function (si, k) {
        var s = SEASONS[si], x = btnX(k, av.length), on = si === S.season, rr = BTN_R * (on ? 1.08 : 0.92);
        if (on) { c.fillStyle = s.col; c.globalAlpha = 0.3 + 0.15 * Math.sin(E.t * 6); c.beginPath(); c.arc(x, BTN_Y, rr + 9, 0, 6.283); c.fill(); c.globalAlpha = 1; }
        c.fillStyle = on ? s.col : 'rgba(255,255,255,.12)'; c.beginPath(); c.arc(x, BTN_Y, rr, 0, 6.283); c.fill();
        c.strokeStyle = s.col; c.lineWidth = 3; c.stroke();
        seasonIcon(c, x, BTN_Y - 8, s.id, on);
        E.outlined(c, T(s), x, BTN_Y + 18, 15, '#fff');
      });
      c.font = '700 11px system-ui'; c.fillStyle = 'rgba(255,255,255,.55)'; c.textAlign = 'center'; c.fillText(T({ ja: 'タップで季節を切りかえ', en: 'Tap to change season' }), 210, E.H - 10);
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
  function skyFill(c, s, a) { var g = c.createLinearGradient(0, 0, 0, BTN_Y); g.addColorStop(0, s.sky[0]); g.addColorStop(1, s.sky[1]); c.globalAlpha = a; c.fillStyle = g; c.fillRect(0, 0, 420, BTN_Y); c.globalAlpha = 1; }
  function dot(c, x, y, col, rr) { c.fillStyle = col; c.beginPath(); c.arc(x, y, rr || 9, 0, 6.283); c.fill(); }
  function tree(c, x, y, se, k) {
    k = k || 1; c.save(); c.translate(x, y); c.scale(k, k);
    c.fillStyle = '#7b4a26'; c.fillRect(-6, -50, 12, 50);
    var col = { spring: '#fcc2d7', summer: '#2f9e44', autumn: '#f76707', winter: null }[se.id];
    if (col) { c.fillStyle = col; [[0, -70, 30], [-20, -55, 22], [20, -55, 22]].forEach(function (b) { c.beginPath(); c.arc(b[0], b[1], b[2], 0, 6.283); c.fill(); }); }
    else { c.strokeStyle = '#7b4a26'; c.lineWidth = 4; c.beginPath(); c.moveTo(0, -45); c.lineTo(-18, -70); c.moveTo(0, -50); c.lineTo(16, -78); c.stroke(); c.fillStyle = '#fff'; c.fillRect(-20, -73, 8, 4); c.fillRect(12, -81, 8, 4); }
    c.restore();
  }
  function drawCell(c, col, r, se) {
    var ch = MAP[r][col], x = col * TS, y = OY + r * TS, s = se.id;
    if (ch === '#') {
      c.fillStyle = '#8d6e4f'; c.fillRect(x, y, TS, TS);
      c.fillStyle = '#7a5c40'; c.fillRect(x + 4, y + 14, 8, 6); c.fillRect(x + 20, y + 24, 9, 5);
      if (cell(col, r - 1) !== '#' && cell(col, r - 1) !== '~') { c.fillStyle = se.grass; c.fillRect(x, y, TS, 8); if (s === 'winter') { c.fillStyle = '#fff'; c.beginPath(); c.ellipse(x + TS / 2, y + 2, TS / 2 + 2, 6, 0, 0, 6.283); c.fill(); } }
    } else if (ch === '~') {
      if (s === 'winter') { c.fillStyle = '#d0ebff'; c.fillRect(x, y, TS, TS); c.fillStyle = 'rgba(255,255,255,.8)'; c.fillRect(x + 4, y + 6, 14, 3); c.fillRect(x + 16, y + 18, 10, 2); c.strokeStyle = '#a5d8ff'; c.strokeRect(x + 0.5, y + 0.5, TS - 1, TS - 1); }
      else if (s === 'summer') { c.fillStyle = 'rgba(160,120,80,.25)'; c.fillRect(x, y + TS - 8, TS, 8); c.strokeStyle = 'rgba(120,80,40,.5)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x + 5, y + TS - 6); c.lineTo(x + 12, y + TS - 2); c.lineTo(x + 20, y + TS - 7); c.stroke(); }
      else { var g = c.createLinearGradient(0, y, 0, y + TS); g.addColorStop(0, '#4dabf7'); g.addColorStop(1, '#1c7ed6'); c.fillStyle = g; c.fillRect(x, y + 5, TS, TS - 5);
        c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 2; c.beginPath(); for (var i = 0; i <= TS; i += 5) c.lineTo(x + i, y + 6 + Math.sin(E.t * 4 + (x + i) * 0.2) * 2); c.stroke(); }
    } else if (ch === 'v') {
      if (s === 'spring' || s === 'summer') {
        c.strokeStyle = '#2b8a3e'; c.lineWidth = 5; c.beginPath(); c.moveTo(x + TS / 2, y + TS); c.bezierCurveTo(x + 8, y + 24, x + 28, y + 12, x + TS / 2, y); c.stroke();
        c.fillStyle = s === 'spring' ? '#8ce99a' : '#40c057'; [[8, 22], [26, 12], [10, 6]].forEach(function (l) { c.beginPath(); c.ellipse(x + l[0], y + l[1], 7, 4, 0.6, 0, 6.283); c.fill(); });
        if (s === 'spring' && r % 2) { c.fillStyle = '#f783ac'; c.beginPath(); c.arc(x + 26, y + 26, 4, 0, 6.283); c.fill(); }
        if (vineTop(col, r)) { c.fillStyle = '#2b8a3e'; c.fillRect(x + 2, y - 2, TS - 4, 6); }
      } else if (cell(col, r + 1) !== 'v') { c.strokeStyle = '#8c6d46'; c.lineWidth = 3; c.beginPath(); c.moveTo(x + TS / 2, y + TS); c.lineTo(x + TS / 2 - 3, y + TS - 12); c.stroke(); }
    } else if (ch === 'F') {
      if (s === 'winter') { c.fillStyle = '#d0ebff'; c.fillRect(x + 6, y, TS - 12, TS); c.fillStyle = 'rgba(255,255,255,.85)'; c.fillRect(x + 10, y + 4, 4, TS - 8); c.strokeStyle = '#74c0fc'; c.lineWidth = 2; c.strokeRect(x + 6.5, y, TS - 13, TS); }
      else if (s === 'summer') { c.fillStyle = 'rgba(120,90,60,.25)'; c.fillRect(x + 14, y, 6, TS); if (cell(col, r + 1) !== 'F') { c.fillStyle = 'rgba(120,90,60,.35)'; c.beginPath(); c.ellipse(x + TS / 2, y + TS - 2, 12, 3, 0, 0, 6.283); c.fill(); } }
      else { var gg = c.createLinearGradient(x, 0, x + TS, 0); gg.addColorStop(0, '#339af0'); gg.addColorStop(0.5, '#a5d8ff'); gg.addColorStop(1, '#339af0'); c.fillStyle = gg; c.fillRect(x + 4, y, TS - 8, TS);
        c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 2; for (var k = 0; k < 3; k++) { var yy = y + ((E.t * 90 + k * 12 + col * 7) % TS); c.beginPath(); c.moveTo(x + 8 + k * 8, yy); c.lineTo(x + 8 + k * 8, Math.min(y + TS, yy + 8)); c.stroke(); }
        if (cell(col, r + 1) !== 'F') { c.fillStyle = 'rgba(255,255,255,.8)'; for (k = 0; k < 4; k++) { c.beginPath(); c.arc(x + 6 + k * 8, y + TS - 3 + Math.sin(E.t * 9 + k) * 2, 4, 0, 6.283); c.fill(); } } }
    } else if (ch === 'L') {
      if (s === 'autumn') { c.fillStyle = '#e8590c'; c.beginPath(); c.ellipse(x + TS / 2, y + TS - 4, TS / 2 + 4, 16, 0, Math.PI, 0); c.fill(); c.fillStyle = '#fab005'; c.beginPath(); c.ellipse(x + TS / 2 - 4, y + TS - 10, 9, 6, 0, 0, 6.283); c.fill(); c.fillStyle = '#d9480f'; c.beginPath(); c.ellipse(x + TS / 2 + 7, y + TS - 6, 7, 5, 0.4, 0, 6.283); c.fill(); }
      else { // 秋になると落ち葉がつもる場所：点線の山と、散った葉っぱ数枚
        var pa = 0.75 + 0.2 * Math.sin(E.t * 3);
        c.save(); c.globalAlpha = pa; c.fillStyle = 'rgba(255,146,43,.18)'; c.strokeStyle = '#e8590c'; c.lineWidth = 2.5; c.setLineDash([5, 4]);
        c.beginPath(); c.ellipse(x + TS / 2, y + TS - 4, TS / 2 + 4, 16, 0, Math.PI, 0); c.fill(); c.stroke(); c.setLineDash([]);
        c.fillStyle = '#e8590c'; c.beginPath(); c.ellipse(x + 8, y + TS - 3, 4, 2.5, 0.5, 0, 6.283); c.fill();
        c.fillStyle = '#fab005'; c.beginPath(); c.ellipse(x + TS / 2 + 2, y + TS - 2, 4, 2.5, -0.4, 0, 6.283); c.fill();
        c.fillStyle = '#d9480f'; c.beginPath(); c.ellipse(x + TS - 7, y + TS - 3, 4, 2.5, 0.2, 0, 6.283); c.fill();
        c.restore(); }
    } else if (ch === 'M') {
      if (s === 'autumn') { var sq = S.boing ? 1 - Math.sin(S.boing / 0.35 * Math.PI) * 0.25 : 1; c.save(); c.translate(x + TS / 2, y + TS); c.scale(1 / sq, sq); mush(c, 0, 0, 0.82); c.restore(); }
      else { // 秋になるとキノコが育つ場所：点線のかさと、小さな芽
        c.save(); c.globalAlpha = 0.75 + 0.2 * Math.sin(E.t * 3); c.strokeStyle = '#e03131'; c.lineWidth = 2.5; c.setLineDash([5, 4]);
        c.beginPath(); c.ellipse(x + TS / 2, y + TS - 15, 18, 12, 0, Math.PI, 0); c.stroke(); c.setLineDash([]);
        c.fillStyle = '#fff4e6'; c.fillRect(x + TS / 2 - 2, y + TS - 6, 4, 6); c.fillStyle = '#c92a2a'; c.beginPath(); c.ellipse(x + TS / 2, y + TS - 6, 5, 3.5, 0, Math.PI, 0); c.fill();
        c.restore(); }
    } else if (ch === 'B') {
      if (s === 'spring') { // 春だけ咲く花の橋
        c.fillStyle = '#2b8a3e'; c.fillRect(x, y + 4, TS, 6);
        c.fillStyle = '#8ce99a'; c.fillRect(x, y + 10, TS, 10);
        for (var b = 0; b < 3; b++) { var bx = x + 6 + b * 11.5; c.fillStyle = b % 2 ? '#fcc2d7' : '#f783ac'; for (var p = 0; p < 5; p++) { var a2 = p * 1.2566; c.beginPath(); c.arc(bx + Math.cos(a2) * 3.5, y + 6 + Math.sin(a2) * 3.5, 3, 0, 6.283); c.fill(); } c.fillStyle = '#fab005'; c.beginPath(); c.arc(bx, y + 6, 2, 0, 6.283); c.fill(); }
      } else { // 春になると花の橋が咲く場所：ピンクの点線と、小さなつぼみ
        c.save(); c.globalAlpha = 0.75 + 0.2 * Math.sin(E.t * 3); c.strokeStyle = '#f06595'; c.lineWidth = 2.5; c.setLineDash([5, 4]);
        c.strokeRect(x + 1, y + 3, TS - 2, 16); c.setLineDash([]);
        c.fillStyle = '#f783ac'; for (var q = 0; q < 2; q++) { c.beginPath(); c.ellipse(x + 11 + q * 13, y + 11, 3, 4, 0, 0, 6.283); c.fill(); }
        c.restore(); }
    } else if (ch === 'S') {
      if (s === 'winter') { c.fillStyle = '#f8f9fa'; c.beginPath(); c.roundRect ? c.roundRect(x + 2, y - 4, TS - 4, TS + 4, 8) : c.rect(x + 2, y - 4, TS - 4, TS + 4); c.fill(); c.strokeStyle = '#74c0fc'; c.lineWidth = 2.5; c.stroke();
        c.fillStyle = '#d0ebff'; c.fillRect(x + 6, y + 8, TS - 12, 3); c.fillRect(x + 6, y + 20, TS - 12, 3); }
      else { // 冬になると雪のかべが立つ場所：点線の四角と、雪の残り
        c.save(); c.globalAlpha = 0.75 + 0.2 * Math.sin(E.t * 3); c.strokeStyle = '#4dabf7'; c.lineWidth = 2.5; c.setLineDash([5, 4]);
        c.strokeRect(x + 3, y - 2, TS - 6, TS + 1); c.setLineDash([]);
        c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.ellipse(x + TS / 2, y + TS - 2, 12, 4, 0, 0, 6.283); c.fill();
        c.restore(); }
    }
  }
  function mush(c, x, y, k) { // 大きなキノコ（x,y は根元）
    c.save(); c.translate(x, y); c.scale(k, k);
    c.fillStyle = '#fff4e6'; c.fillRect(-7, -18, 14, 18);
    c.fillStyle = '#e03131'; c.beginPath(); c.ellipse(0, -18, 22, 15, 0, Math.PI, 0); c.fill(); c.fillRect(-22, -19, 44, 4);
    c.fillStyle = '#fff'; [[-11, -24, 4], [4, -29, 4.5], [13, -21, 3]].forEach(function (d) { c.beginPath(); c.arc(d[0], d[1], d[2], 0, 6.283); c.fill(); });
    c.restore();
  }
  function acorn(c, x, y) {
    c.fillStyle = '#a0522d'; c.beginPath(); c.ellipse(x, y + 3, 7, 9, 0, 0, 6.283); c.fill();
    c.fillStyle = '#6b3a1e'; c.beginPath(); c.ellipse(x, y - 4, 8, 5, 0, Math.PI, 0); c.fill(); c.fillRect(x - 1, y - 12, 2, 5);
    c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.arc(x - 3, y + 1, 2, 0, 6.283); c.fill();
  }
  function koro(c, x, y, w, se) {
    var bob = w.mode === 'walk' ? Math.abs(Math.sin(E.t * 10)) * 2 : 0, d = w.dir;
    c.save(); c.translate(x, y - bob);
    if (w.mode === 'home') c.scale(1 - Math.min(1, S.done), 1 - Math.min(1, S.done));
    c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(0, 0, 13, 3, 0, 0, 6.283); c.fill();
    c.scale(d, 1);
    // とげ
    c.fillStyle = '#6b4423'; for (var i = 0; i < 7; i++) { var a = Math.PI + i / 6 * Math.PI * 0.95; c.beginPath(); c.moveTo(-3 + Math.cos(a) * 10, -12 + Math.sin(a) * 10); c.lineTo(-3 + Math.cos(a) * 19, -12 + Math.sin(a) * 18); c.lineTo(-3 + Math.cos(a + 0.3) * 10, -12 + Math.sin(a + 0.3) * 10); c.fill(); }
    c.fillStyle = '#8b5a2b'; c.beginPath(); c.ellipse(-3, -11, 13, 11, 0, 0, 6.283); c.fill();
    c.fillStyle = '#f1d3b3'; c.beginPath(); c.ellipse(7, -9, 8, 7, 0, 0, 6.283); c.fill();
    c.fillStyle = '#212529'; c.beginPath(); c.arc(14, -10, 2.2, 0, 6.283); c.fill(); c.beginPath(); c.arc(8, -12, 1.8, 0, 6.283); c.fill();
    c.fillStyle = '#ff8787'; c.beginPath(); c.arc(6, -6, 2, 0, 6.283); c.fill();
    if (se.id === 'winter') { c.fillStyle = '#e03131'; c.fillRect(-2, -5, 12, 4); c.fillRect(-4, -5, 4, 9); }
    if (w.mode === 'climb') { c.fillStyle = '#f1d3b3'; c.fillRect(8, -22, 4, 8); }
    c.restore();
  }
  function seasonIcon(c, x, y, id, on, k) {
    c.save(); c.translate(x, y); if (k) c.scale(k, k); c.globalAlpha = on ? 1 : 0.8;
    if (id === 'spring') { c.fillStyle = '#fff0f6'; for (var i = 0; i < 5; i++) { var a = i * 1.2566; c.beginPath(); c.ellipse(Math.cos(a) * 6, Math.sin(a) * 6, 5, 3.5, a, 0, 6.283); c.fill(); } c.fillStyle = '#fab005'; c.beginPath(); c.arc(0, 0, 3, 0, 6.283); c.fill(); }
    else if (id === 'summer') { c.fillStyle = '#fff3bf'; c.beginPath(); c.arc(0, 0, 7, 0, 6.283); c.fill(); c.strokeStyle = '#fff3bf'; c.lineWidth = 2; for (i = 0; i < 8; i++) { a = i * 0.785; c.beginPath(); c.moveTo(Math.cos(a) * 9, Math.sin(a) * 9); c.lineTo(Math.cos(a) * 13, Math.sin(a) * 13); c.stroke(); } }
    else if (id === 'autumn') { c.fillStyle = '#ffe8cc'; c.beginPath(); c.moveTo(0, -11); c.lineTo(5, -3); c.lineTo(11, -4); c.lineTo(6, 3); c.lineTo(8, 9); c.lineTo(0, 5); c.lineTo(-8, 9); c.lineTo(-6, 3); c.lineTo(-11, -4); c.lineTo(-5, -3); c.closePath(); c.fill(); }
    else { c.strokeStyle = '#fff'; c.lineWidth = 2.5; for (i = 0; i < 3; i++) { a = i * 1.047; c.beginPath(); c.moveTo(Math.cos(a) * 11, Math.sin(a) * 11); c.lineTo(-Math.cos(a) * 11, -Math.sin(a) * 11); c.stroke(); } }
    c.restore();
  }
  E.__dbg = function () { return { S: S, w: w, need: needAhead, L: L }; };
})();
