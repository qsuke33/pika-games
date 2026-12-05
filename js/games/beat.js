/* ビートタップ：流れてくるノーツが線に重なった瞬間にそのレーンをタップ。ノーツは曲のメロディーで、叩くとその音が鳴る。
   曲は著作権の切れたクラシックの有名な部分（楽譜をもとにゲーム内で一から合成。録音や編曲は使わない）。
   スタート前の画面では、その曲の有名な部分を流して「どの曲か」がわかるようにする。
   難易度：序盤はゆっくりの単音だけ。中盤から長押し・同時押しが少しずつ入り、後半ほど音数が増える（間隔の下限で調整）。
   タイミング：音の時計（AudioContext）に画面とタップ判定を合わせ、伴奏はぴったりの時刻に予約して鳴らす。
   音はすべて WebAudio で合成するので、音のファイルは読み込まない。全10ステージ。 */
(function () {
  var T = function (o) { return E.T(o); };
  var HIT_Y = 540, SPEED = 360;
  var JUDGE = [[0.06, 'PERFECT', '#ffe066', 100], [0.1, 'GREAT', '#7ef0c6', 60], [0.16, 'GOOD', '#a5d8ff', 30]];
  var TAP_LAG = 0.02; // 画面に触れてから届くまでのわずかな遅れを見込む
  // 難易度：レーン数・ノーツの最小間隔（秒）・長押しになる長さ（秒、0はなし）・同時押しの間隔（小節、0はなし）
  var DIFF = [
    [3, 0.62, 0, 0], [3, 0.5, 0, 0], [3, 0.42, 1.1, 0], [3, 0.36, 1.0, 4], [3, 0.32, 0.9, 4],
    [4, 0.28, 0.9, 2], [4, 0.27, 0.8, 2], [4, 0.24, 0.8, 2], [4, 0.25, 0.75, 2], [4, 0.19, 0.75, 2]];
  // 曲データ：mel は「音名/長さ（単位）」、R は休み。upb は1拍あたりの単位数、bpb は1小節の拍数。chords は1小節ごと（, で半分ずつ）
  var SONGS = [
    { t: { ja: '家路（ドヴォルザーク「新世界より」）', en: 'Going Home (Dvořák, New World)' }, bpm: 72, upb: 4, bpb: 4, lead: 'box', layers: ['bass', 'pad'],
      mel: 'E5/3 G5/1 G5/8 E5/3 D5/1 C5/8 D5/2 E5/2 G5/2 E5/2 D5/16 E5/3 G5/1 G5/8 E5/3 D5/1 C5/8 D5/2 E5/2 D5/2 C5/2 C5/16 E5/3 G5/1 G5/8 E5/3 D5/1 C5/8 D5/2 E5/2 G5/2 E5/2 D5/16 E5/3 G5/1 G5/8 E5/3 D5/1 C5/8 D5/2 E5/2 D5/2 C5/2 C5/16',
      chords: 'C C,G G C C,G C C C,G G C C,G C' },
    { t: { ja: '喜びの歌（ベートーヴェン「第九」）', en: 'Ode to Joy (Beethoven)' }, bpm: 100, upb: 2, bpb: 4, lead: 'piano', layers: ['bass', 'chords', 'drums'],
      mel: 'E5/2 E5/2 F5/2 G5/2 G5/2 F5/2 E5/2 D5/2 C5/2 C5/2 D5/2 E5/2 E5/3 D5/1 D5/4 E5/2 E5/2 F5/2 G5/2 G5/2 F5/2 E5/2 D5/2 C5/2 C5/2 D5/2 E5/2 D5/3 C5/1 C5/4 D5/2 D5/2 E5/2 C5/2 D5/2 E5/1 F5/1 E5/2 C5/2 D5/2 E5/1 F5/1 E5/2 D5/2 C5/2 D5/2 G4/4 E5/2 E5/2 F5/2 G5/2 G5/2 F5/2 E5/2 D5/2 C5/2 C5/2 D5/2 E5/2 D5/3 C5/1 C5/4',
      chords: 'C G C G,C C G C G,C G,C G,C G,C C,G C G C G,C' },
    { t: { ja: 'メヌエット ト長調（ペツォールト）', en: 'Minuet in G (Petzold)' }, bpm: 112, upb: 2, bpb: 3, lead: 'piano', layers: ['bass', 'chords', 'pad'],
      mel: 'D5/2 G4/1 A4/1 B4/1 C5/1 D5/2 G4/2 G4/2 E5/2 C5/1 D5/1 E5/1 F#5/1 G5/2 G4/2 G4/2 C5/2 D5/1 C5/1 B4/1 A4/1 B4/2 C5/1 B4/1 A4/1 G4/1 F#4/2 G4/1 A4/1 B4/1 G4/1 A4/6 D5/2 G4/1 A4/1 B4/1 C5/1 D5/2 G4/2 G4/2 E5/2 C5/1 D5/1 E5/1 F#5/1 G5/2 G4/2 G4/2 C5/2 D5/1 C5/1 B4/1 A4/1 B4/2 C5/1 B4/1 A4/1 G4/1 A4/2 B4/1 A4/1 G4/1 F#4/1 G4/6',
      chords: 'G G C G C G D D G G C G C G D G' },
    { t: { ja: 'カノン（パッヘルベル）', en: 'Canon (Pachelbel)' }, bpm: 76, upb: 2, bpb: 4, lead: 'strings', layers: ['bass', 'pad', 'chords', 'timpani'],
      mel: 'F#5/4 E5/4 D5/4 C#5/4 B4/4 A4/4 B4/4 C#5/4 D5/2 C#5/2 B4/2 A4/2 G4/2 F#4/2 G4/2 E4/2 D5/1 F#5/1 A5/1 G5/1 F#5/1 D5/1 F#5/1 E5/1 D5/1 B4/1 D5/1 A5/1 G5/1 B5/1 A5/1 G5/1 F#5/4 E5/4 D5/4 C#5/4 B4/4 A4/4 B4/4 C#5/4 D5/8',
      chords: 'D,A Bm,F#m G,D G,A D,A Bm,F#m G,D G,A D,A Bm,F#m G,D G,A D' },
    { t: { ja: 'エリーゼのために（ベートーヴェン）', en: 'Für Elise (Beethoven)' }, bpm: 126, upb: 2, bpb: 3, lead: 'piano', layers: ['bass', 'chords', 'pad', 'timpani'],
      mel: 'R/4 E5/1 D#5/1 E5/1 D#5/1 E5/1 B4/1 D5/1 C5/1 A4/2 R/1 C4/1 E4/1 A4/1 B4/2 R/1 E4/1 G#4/1 B4/1 C5/2 R/1 E4/1 E5/1 D#5/1 E5/1 D#5/1 E5/1 B4/1 D5/1 C5/1 A4/2 R/1 C4/1 E4/1 A4/1 B4/2 R/1 E4/1 C5/1 B4/1 A4/2 R/2 E5/1 D#5/1 E5/1 D#5/1 E5/1 B4/1 D5/1 C5/1 A4/2 R/1 C4/1 E4/1 A4/1 B4/2 R/1 E4/1 G#4/1 B4/1 C5/2 R/1 E4/1 E5/1 D#5/1 E5/1 D#5/1 E5/1 B4/1 D5/1 C5/1 A4/2 R/1 C4/1 E4/1 A4/1 B4/2 R/1 E4/1 C5/1 B4/1 A4/6',
      chords: 'Am Am Am E Am Am Am E Am Am Am E Am Am Am E Am' },
    { t: { ja: '交響曲第5番「運命」（ベートーヴェン）', en: 'Symphony No. 5 (Beethoven)' }, bpm: 104, upb: 2, bpb: 2, lead: 'brass', layers: ['bass', 'timpani', 'pad', 'chords', 'drums'],
      mel: 'R/1 G4/1 G4/1 G4/1 D#4/4 R/4 R/1 F4/1 F4/1 F4/1 D4/8 R/1 G4/1 G4/1 G4/1 D#4/1 G#4/1 G#4/1 G#4/1 G4/1 D#5/1 D#5/1 D#5/1 C5/4 R/1 G4/1 G4/1 G4/1 D4/1 G#4/1 G#4/1 G#4/1 G4/1 F5/1 F5/1 F5/1 D5/4 R/1 G5/1 G5/1 G5/1 D#5/4 R/1 F5/1 F5/1 F5/1 D5/4 G5/2 G4/2 C5/4',
      chords: 'Cm Cm Cm G G G Cm G# Cm Cm G G G G Cm Cm G G G Cm' },
    { t: { ja: '山の魔王の宮殿にて（グリーグ）', en: 'In the Hall of the Mountain King (Grieg)' }, bpm: 116, upb: 2, bpb: 4, lead: 'square', layers: ['bass', 'drums', 'guitar', 'chords'],
      mel: 'B4/1 C#5/1 D5/1 E5/1 F#5/1 D5/1 F#5/2 F5/1 C#5/1 F5/2 E5/1 C5/1 E5/2 B4/1 C#5/1 D5/1 E5/1 F#5/1 D5/1 F#5/1 B5/1 A5/1 F#5/1 D5/1 F#5/1 A5/4 B4/1 C#5/1 D5/1 E5/1 F#5/1 D5/1 F#5/2 F5/1 C#5/1 F5/2 E5/1 C5/1 E5/2 B4/1 C#5/1 D5/1 E5/1 F#5/1 D5/1 F#5/1 B5/1 A5/1 F#5/1 D5/1 F#5/1 A5/4 B5/1 C#6/1 D6/1 E6/1 F#6/1 D6/1 F#6/2 F6/1 C#6/1 F6/2 E6/1 C6/1 E6/2 B5/1 C#6/1 D6/1 E6/1 F#6/1 D6/1 F#6/1 B6/1 A6/1 F#6/1 D6/1 F#6/1 A6/4 B5/1 C#6/1 D6/1 E6/1 F#6/1 D6/1 F#6/2 F6/1 C#6/1 F6/2 E6/1 C6/1 E6/2 B5/1 C#6/1 D6/1 E6/1 F#6/1 D6/1 F#6/1 B6/1 A6/1 F#6/1 D6/1 F#6/1 B6/4',
      chords: 'Bm F# Bm F#,Bm Bm F# Bm F#,Bm Bm F# Bm F#,Bm Bm F# Bm F#,Bm' },
    { t: { ja: 'トルコ行進曲（モーツァルト）', en: 'Rondo alla Turca (Mozart)' }, bpm: 64, upb: 4, bpb: 2, lead: 'square', layers: ['bass', 'drums', 'guitar', 'chords'],
      mel: 'B4/1 A4/1 G#4/1 A4/1 C5/4 D5/1 C5/1 B4/1 C5/1 E5/4 F5/1 E5/1 D#5/1 E5/1 B5/1 A5/1 G#5/1 A5/1 B5/1 A5/1 G#5/1 A5/1 C6/4 A5/2 C6/2 B5/2 A5/2 G5/2 A5/2 B5/2 A5/2 G5/2 A5/2 B5/2 A5/2 G5/2 F#5/2 E5/4 B4/1 A4/1 G#4/1 A4/1 C5/4 D5/1 C5/1 B4/1 C5/1 E5/4 F5/1 E5/1 D#5/1 E5/1 B5/1 A5/1 G#5/1 A5/1 B5/1 A5/1 G#5/1 A5/1 C6/4 A5/2 C6/2 B5/2 A5/2 G5/2 A5/2 B5/2 A5/2 G5/2 A5/2 B5/2 A5/2 G5/2 F#5/2 E5/4',
      chords: 'Am Am E Am Am Em Am E Am Am E Am Am Em Am E' },
    { t: { ja: '天国と地獄（オッフェンバック）', en: 'Can-Can (Offenbach)' }, bpm: 128, upb: 2, bpb: 4, lead: 'brass', layers: ['bass', 'drums', 'guitar', 'chords', 'timpani'],
      mel: 'C5/4 D5/1 F5/1 E5/1 D5/1 G5/2 G5/2 G5/1 A5/1 E5/1 F5/1 D5/2 D5/2 D5/1 F5/1 E5/1 D5/1 C5/1 C6/1 B5/1 A5/1 G5/1 F5/1 E5/1 D5/1 C5/4 D5/1 F5/1 E5/1 D5/1 G5/2 G5/2 G5/1 A5/1 E5/1 F5/1 D5/2 D5/2 D5/1 F5/1 E5/1 D5/1 C5/1 G5/1 D5/1 E5/1 C5/4 C5/4 D5/1 F5/1 E5/1 D5/1 G5/2 G5/2 G5/1 A5/1 E5/1 F5/1 D5/2 D5/2 D5/1 F5/1 E5/1 D5/1 C5/1 C6/1 B5/1 A5/1 G5/1 F5/1 E5/1 D5/1 C5/4 D5/1 F5/1 E5/1 D5/1 G5/2 G5/2 G5/1 A5/1 E5/1 F5/1 D5/2 D5/2 D5/1 F5/1 E5/1 D5/1 C5/1 G5/1 D5/1 E5/1 C5/4',
      chords: 'C C G G,C C C G C C C G G,C C C G C' },
    { t: { ja: 'ウィリアム・テル序曲（ロッシーニ）', en: 'William Tell Overture (Rossini)' }, bpm: 76, upb: 4, bpb: 2, lead: 'brass', layers: ['bass', 'pad', 'timpani', 'drums', 'chords'],
      mel: 'E5/2 E5/1 E5/1 E5/2 E5/1 E5/1 E5/2 E5/1 E5/1 A5/2 B5/2 C#6/4 E5/2 E5/1 E5/1 E5/2 E5/1 E5/1 C#6/2 A5/2 B5/2 G#5/2 E5/4 E5/2 E5/1 E5/1 E5/2 E5/1 E5/1 E5/2 E5/1 E5/1 A5/2 B5/2 C#6/2 B5/2 A5/4 E5/2 E5/1 E5/1 E5/2 E5/1 E5/1 E5/2 E5/1 E5/1 A5/2 B5/2 C#6/4 E5/2 E5/1 E5/1 E5/2 E5/1 E5/1 C#6/2 A5/2 B5/2 G#5/2 E5/4 E5/2 E5/1 E5/1 E5/2 E5/1 E5/1 E5/2 E5/1 E5/1 A5/2 B5/2 C#6/2 B5/2 A5/4',
      chords: 'A A A A E E A E,A A A A A E E A E,A' }
  ];
  var NAMES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  function midi(n) { var m = /^([A-G])(#?)(\d)$/.exec(n); return 12 * (+m[3] + 1) + NAMES[m[1]] + (m[2] ? 1 : 0); }
  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function chord(c) { var m = /^([A-G])(#?)(m?)$/.exec(c), r = NAMES[m[1]] + (m[2] ? 1 : 0); return { root: r, minor: !!m[3] }; }

  /* ---- 合成音源（ファイルを使わず WebAudio で鳴らす） ---- */
  var noiseBuf = null, master = null;
  function out(ac) {
    if (!master || master.context !== ac) { var comp = ac.createDynamicsCompressor(); master = ac.createGain(); master.gain.value = 0.55; master.connect(comp); comp.connect(ac.destination); }
    return master;
  }
  function noise(ac) { if (!noiseBuf) { var n = ac.sampleRate, b = ac.createBuffer(1, n, n), d = b.getChannelData(0); for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; noiseBuf = b; } return noiseBuf; }
  function voice(ac, when, f, dur, o, dest) {
    var g = ac.createGain(), lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = o.cut || 8000;
    var a = o.att || 0.005, v = (o.vol || 0.15) * (o.mul || 1), rel = o.rel || 0.08;
    g.gain.setValueAtTime(0.0001, when); g.gain.linearRampToValueAtTime(v, when + a);
    if (o.decay) g.gain.exponentialRampToValueAtTime(0.0001, when + o.decay);
    else { g.gain.setValueAtTime(v, when + Math.max(a, dur - rel)); g.gain.exponentialRampToValueAtTime(0.0001, when + dur + rel); }
    if (o.fenv) { lp.frequency.setValueAtTime(o.cut * 0.3, when); lp.frequency.linearRampToValueAtTime(o.cut, when + 0.06); }
    lp.connect(g); g.connect(dest || out(ac));
    (o.det || [0]).forEach(function (d) { var osc = ac.createOscillator(); osc.type = o.type || 'triangle'; osc.frequency.value = f; osc.detune.value = d; osc.connect(lp); osc.start(when); osc.stop(when + (o.decay || dur + rel) + 0.05); });
  }
  function hit(ac, when, kind, dest) {
    var g = ac.createGain(); dest = dest || out(ac);
    if (kind === 'kick' || kind === 'timpani') {
      var o = ac.createOscillator(); o.type = 'sine'; var f0 = kind === 'kick' ? 150 : 95, f1 = kind === 'kick' ? 45 : 70, d = kind === 'kick' ? 0.18 : 0.6;
      o.frequency.setValueAtTime(f0, when); o.frequency.exponentialRampToValueAtTime(f1, when + d * 0.6);
      g.gain.setValueAtTime(kind === 'kick' ? 0.5 : 0.4, when); g.gain.exponentialRampToValueAtTime(0.0001, when + d);
      o.connect(g); g.connect(dest); o.start(when); o.stop(when + d + 0.05); return;
    }
    var s = ac.createBufferSource(), hp = ac.createBiquadFilter(); s.buffer = noise(ac); hp.type = 'highpass';
    var len = { snare: 0.14, hat: 0.04, crash: 0.9 }[kind]; hp.frequency.value = { snare: 1200, hat: 7000, crash: 4000 }[kind];
    g.gain.setValueAtTime({ snare: 0.28, hat: 0.1, crash: 0.16 }[kind], when); g.gain.exponentialRampToValueAtTime(0.0001, when + len);
    s.connect(hp); hp.connect(g); g.connect(dest); s.start(when, Math.random() * 0.5); s.stop(when + len + 0.02);
  }
  var LEADS = {
    box: { type: 'triangle', decay: 0.9, vol: 0.2, det: [0, 1200] },
    piano: { type: 'triangle', decay: 1.1, vol: 0.2, cut: 3000, det: [0, 4] },
    strings: { type: 'sawtooth', att: 0.04, vol: 0.09, cut: 2400, det: [-8, 8] },
    square: { type: 'square', vol: 0.08, cut: 3600, det: [-5, 5] },
    brass: { type: 'sawtooth', att: 0.03, vol: 0.12, cut: 2600, fenv: 1, det: [-6, 6] }
  };
  function lead(ac, when, m, dur, name, mul, dest) { var o = Object.assign({}, LEADS[name], { mul: mul || 1 }); voice(ac, when, hz(m), Math.max(0.12, dur), o, dest); }
  function latency(ac) { return Math.min(0.3, (ac.outputLatency || 0) + (ac.baseLatency || 0)); }

  E.run({
    id: 'beat', emoji: '🥁', STAGES: 10,
    name: { ja: 'ビートタップ', en: 'Beat Tap' },
    howto: { ja: '流れてくるノーツが光る線に重なった瞬間に、そのレーンをタップ！（パソコンは D・F・J・K キー）<br>ノーツは名曲のメロディー。叩くとその音が鳴ります。コンボが続くと伴奏の楽器が増えていく！<br>途中から「長押し」と「同時押し」も登場。曲を最後まで演奏しきるとクリア。ミスが続いてゲージが0になると終わり。', en: 'Tap a lane the moment its note hits the glowing line! (Keys: D F J K on a computer)<br>The notes are the melody of a famous classic — each tap plays it. Keep your combo and more instruments join in!<br>Hold notes and double notes join later. Play the whole piece to clear. Too many misses empty your gauge and it\'s over.' },
    tapStart: true,
    newItems: function (E) {
      var out = [], k = E.stage, icon = function (col) { return function (c, x, y) { c.fillStyle = col; c.beginPath(); c.arc(x - 4, y + 5, 5, 0, 6.283); c.fill(); c.fillRect(x, y - 9, 2, 14); c.fillRect(x, y - 9, 8, 3); }; };
      var holdIcon = function (c, x, y) { c.fillStyle = 'rgba(126,240,198,.5)'; c.fillRect(x - 4, y - 12, 8, 20); c.fillStyle = '#7ef0c6'; c.fillRect(x - 12, y + 6, 24, 8); };
      var dblIcon = function (c, x, y) { c.fillStyle = '#ffd43b'; c.fillRect(x - 15, y - 3, 12, 7); c.fillRect(x + 3, y - 3, 12, 7); c.fillRect(x - 3, y, 6, 1); };
      if (k === 1) out.push({ text: T({ ja: 'コンボが続くと楽器が増える！', en: 'Keep combos to add instruments!' }), icon: icon('#7ef0c6') });
      if (k === 3) out.push({ text: T({ ja: '長押しノーツ：終わりまで押し続けよう', en: 'Hold notes: keep pressing to the end' }), icon: holdIcon });
      if (k === 4) out.push({ text: T({ ja: '同時押しノーツ：2つ一緒にタップ', en: 'Double notes: tap both together' }), icon: dblIcon });
      if (k === 6) out.push({ text: T({ ja: '4レーンに増える！', en: 'Now with 4 lanes!' }), icon: icon('#ff8ad8') });
      if (k === 7) out.push({ text: T({ ja: 'バンド風の演奏に', en: 'The band kicks in' }), icon: icon('#ffa94d') });
      if (k === 9) out.push({ text: T({ ja: 'オーケストラ風の演奏に', en: 'The orchestra takes over' }), icon: icon('#ffd43b') });
      return out;
    },
    init: function (E) { this.gauge = 100; },
    setupStage: function (E) {
      var k = E.stage, s = this, song = SONGS[k - 1], d = DIFF[k - 1];
      s.stopPreview();
      s.song = song; s.lanes = d[0]; s.beat = 60 / song.bpm; s.unit = s.beat / song.upb;
      s.notes = []; s.auto = []; s.events = []; s.time = -2; s.t0 = null; s.evI = 0; s.auI = 0;
      s.combo = 0; s.maxCombo = 0; s.hits = 0; s.perfect = 0; s.missN = 0; s.holding = {}; s.started = false;
      s.laneFlash = [0, 0, 0, 0]; s.judge = null; s.pulse = 0; s.level = 0;
      // メロディーを読む
      var u = 0, mel = [];
      song.mel.split(/\s+/).forEach(function (tk) { var p = tk.split('/'), du = +p[1]; if (p[0] !== 'R') mel.push({ u: u, t: u * s.unit, m: midi(p[0]), dur: du * s.unit }); u += du; });
      s.mel = mel; s.len = u * s.unit;
      var lo = Math.min.apply(null, mel.map(function (n) { return n.m; })), hi = Math.max.apply(null, mel.map(function (n) { return n.m; }));
      // 難易度に合わせてノーツを間引く（間引いた音は自動で鳴らすので、メロディーは途切れない）
      var minGap = d[1], last = -9, kept = [], bar = song.upb * song.bpb;
      mel.forEach(function (n, i) {
        var nx = mel[i + 1], onBeat = n.u % song.upb === 0;
        var ok = n.t - last >= minGap - 1e-6;
        if (ok && !onBeat && nx && nx.u % song.upb === 0 && nx.t - n.t < minGap && nx.t - last >= minGap) ok = false; // 拍の頭を優先
        if (ok) { kept.push(n); last = n.t; } else s.auto.push(n);
      });
      kept.forEach(function (n, i) {
        var lane = Math.min(s.lanes - 1, Math.floor((n.m - lo) / (hi - lo + 1) * s.lanes));
        var prev = kept[i - 1], next = kept[i + 1], gapN = next ? next.t - n.t : 9, gapP = prev ? n.t - prev.t : 9, pn = s.notes[s.notes.length - 1];
        // 速い連打が同じレーンに続くときは、となりのレーンと交互にして2本指で叩けるようにする
        if (pn && gapP < 0.3 && pn.lane === lane) lane = lane + (lane + 1 < s.lanes && (pn.alt !== 1) ? 1 : -1);
        var note = { t: n.t, lane: Math.max(0, lane), m: n.m, dur: n.dur, done: false };
        if (pn && note.lane !== Math.min(s.lanes - 1, Math.floor((n.m - lo) / (hi - lo + 1) * s.lanes))) note.alt = 1;
        // 長押し（2つ続けては出さない）
        if (d[2] && n.dur >= d[2] && gapN >= d[2] + 0.2 && !(pn && pn.end)) note.end = n.t + Math.min(2.2, n.dur, gapN - 0.25); // 長押し
        s.notes.push(note);
        if (d[3] && !note.end && n.u % (bar * d[3]) === 0 && gapP >= 0.4 && gapN >= 0.4) { // 同時押し
          var l2 = s.lanes === 4 ? (lane + 2) % 4 : (lane === 0 ? 2 : 0);
          note.dbl = true; s.notes.push({ t: n.t, lane: l2, m: n.m - 12, dur: n.dur, done: false, dbl: true, quiet: true });
        }
      });
      s.total = s.notes.length;
      // 伴奏のイベント（拍ごと）
      var beats = Math.ceil(u / song.upb), bars = song.chords.split(' '), bpb = song.bpb;
      for (var b = 0; b < beats; b++) {
        var br = Math.floor(b / bpb), inBar = b % bpb, cs = (bars[br] || bars[bars.length - 1]).split(','), ch = chord(cs[Math.min(cs.length - 1, Math.floor(inBar / bpb * cs.length))]);
        s.events.push({ t: b * s.beat, b: b, inBar: inBar, bar: br, ch: ch });
      }
      s.endT = s.len + 1.2; s.layers = song.layers;
      // 試聴（スタート前に流す有名な部分）：最初の約12秒
      s.pvLen = Math.min(s.len, Math.ceil(12 / (s.beat * bpb)) * s.beat * bpb);
    },
    goalText: function (E) { return '♪ ' + T(this.song.t); },
    progress: function (E) { var left = this.notes.filter(function (n) { return !n.done; }).length; return { v: 1 - left / this.total, text: T({ ja: 'あと ' + left + 'ノーツ', en: left + ' notes left' }) }; },
    hudRight: function (c, E, x, y) {
      var w = 96; c.fillStyle = 'rgba(255,255,255,.2)'; c.fillRect(x - w, y - 6, w, 12);
      c.fillStyle = this.gauge > 30 ? '#7ef0c6' : '#ff6b6b'; c.fillRect(x - w, y - 6, w * Math.max(0, this.gauge) / 100, 12);
    },
    // 伴奏の楽器を1拍ぶん鳴らす（lv：鳴らす楽器の数）
    playBeat: function (ac, when, ev, lv, dest) {
      var s = this, on = s.layers.slice(0, lv), k = E.stage, root = 36 + ev.ch.root, third = ev.ch.minor ? 3 : 4, bt = s.beat, band = k >= 7 && k <= 8, orch = k >= 9;
      var V = function (f, d, o) { voice(ac, when + (o.off || 0), f, d, o, dest); }, H = function (kind, off) { hit(ac, when + (off || 0), kind, dest); };
      if (on.indexOf('bass') >= 0) {
        if (band) { V(hz(root), bt * 0.45, { type: 'sawtooth', vol: 0.12, cut: 700 }); V(hz(root + 12), bt * 0.4, { type: 'sawtooth', vol: 0.1, cut: 700, off: bt / 2 }); }
        else V(hz(root + (ev.inBar % 2 ? 7 : 0)), bt * 0.9, { type: 'triangle', vol: 0.22, cut: 900 });
      }
      if (on.indexOf('drums') >= 0) {
        H(ev.inBar % 2 === 0 ? 'kick' : 'snare'); H('hat'); H('hat', bt / 2);
        if (band && ev.inBar === s.song.bpb - 1) H('kick', bt / 2);
      }
      if (on.indexOf('timpani') >= 0 && ev.inBar === 0) { H('timpani'); if (ev.bar % 4 === 0) H('crash'); }
      if (on.indexOf('pad') >= 0 && ev.inBar === 0) {
        var len = bt * s.song.bpb; [0, third, 7].forEach(function (iv) { V(hz(root + 24 + iv), len, { type: 'sawtooth', att: 0.15, vol: orch ? 0.045 : 0.035, cut: 1600, det: [-9, 9] }); });
      }
      if (on.indexOf('chords') >= 0) {
        var ivs = [0, third, 7];
        if (s.song.bpb === 3) { if (ev.inBar > 0) ivs.forEach(function (iv) { V(hz(root + 24 + iv), bt * 0.5, { type: 'triangle', decay: 0.5, vol: 0.06 }); }); }
        else if (orch) { if (ev.inBar % 2 === 0) ivs.forEach(function (iv) { V(hz(root + 36 + iv), bt * 0.6, { type: 'sawtooth', att: 0.02, vol: 0.04, cut: 2200, fenv: 1 }); }); }
        else ivs.forEach(function (iv) { V(hz(root + 24 + iv), bt * 0.3, { type: 'triangle', decay: 0.35, vol: 0.05, off: bt / 2 }); });
      }
      if (on.indexOf('guitar') >= 0) [0, 7, 12].forEach(function (iv) { V(hz(root + 24 + iv), bt * 0.35, { type: 'sawtooth', vol: 0.035, cut: 1500, det: [-6, 6] }); V(hz(root + 24 + iv), bt * 0.3, { type: 'sawtooth', vol: 0.028, cut: 1500, off: bt / 2 }); });
      // リズムの楽器がまだない間は、小さなクリックで拍を知らせる
      if (on.indexOf('drums') < 0 && on.indexOf('timpani') < 0) V(ev.inBar === 0 ? 1760 : 1320, 0.03, { type: 'sine', decay: 0.05, vol: 0.05 });
    },
    /* ---- スタート前の試聴：曲の有名な部分を全部の楽器でくり返し流す ---- */
    introUpdate: function (dt, E) {
      var s = this, ac = E.audioCtx(); if (!ac || !s.mel) return;
      if (!s.pv) { var g = ac.createGain(); g.gain.value = 0.85; g.connect(out(ac)); s.pv = { g: g, t0: ac.currentTime + 0.4, mi: 0, bi: 0 }; }
      var pv = s.pv, until = ac.currentTime + 0.25;
      for (var guard = 0; guard < 64; guard++) {
        var m = s.mel[pv.mi], ev = s.events[pv.bi], tm = m && m.t < s.pvLen ? m.t : 1e9, tb = ev && ev.t < s.pvLen ? ev.t : 1e9;
        if (tm === 1e9 && tb === 1e9) { pv.t0 += s.pvLen + s.beat * 2; pv.mi = 0; pv.bi = 0; continue; } // 少し間をあけてくり返す
        if (pv.t0 + Math.min(tm, tb) > until) break;
        if (tm <= tb) { lead(ac, pv.t0 + tm, m.m, m.dur * 0.95, s.song.lead, 1, pv.g); pv.mi++; }
        else { s.playBeat(ac, pv.t0 + tb, ev, s.layers.length, pv.g); pv.bi++; if (ev.inBar === 0) s.pulse = 1; }
      }
      if (s.pulse > 0) s.pulse -= dt * 2;
    },
    stopPreview: function () {
      var pv = this.pv; this.pv = null; if (!pv) return;
      try { var t = pv.g.context.currentTime; pv.g.gain.cancelScheduledValues(t); pv.g.gain.setValueAtTime(pv.g.gain.value, t); pv.g.gain.linearRampToValueAtTime(0, t + 0.12); setTimeout(function () { try { pv.g.disconnect(); } catch (e) {} }, 400); } catch (e) {}
    },
    setLevel: function (E, lv) {
      var s = this; lv = Math.max(0, Math.min(s.layers.length, lv)); if (lv === s.level) return;
      if (lv > s.level) E.text(E.W / 2, 168, T({ ja: '楽器が増えた！', en: 'NEW INSTRUMENT!' }), '#7ef0c6', 22);
      s.level = lv;
    },
    laneW: function (E) { return (E.W - 40) / this.lanes; },
    laneX: function (E, i) { return 20 + this.laneW(E) * (i + 0.5); },
    addCombo: function (E) {
      var s = this; s.combo++; s.maxCombo = Math.max(s.maxCombo, s.combo);
      if (s.combo % 8 === 0) s.setLevel(E, s.level + 1);
      if (s.combo % 25 === 0) { E.text(E.W / 2, 300, s.combo + ' COMBO!', '#ffe066', 40); E.flash('#fff3b0', 0.2); E.confetti(30); E.shake(5); }
    },
    hit: function (E, lane, pid) {
      var s = this; if (E.state !== 'play' || lane < 0 || lane >= s.lanes) return;
      s.laneFlash[lane] = 1;
      var tt = s.time - TAP_LAG, best = null, bd = 9;
      s.notes.forEach(function (n) { if (!n.done && n.lane === lane) { var d = Math.abs(n.t - tt); if (d < bd) { bd = d; best = n; } } });
      if (!best || bd > JUDGE[2][0]) return; // 空振りはペナルティなし
      var j = JUDGE[bd <= JUDGE[0][0] ? 0 : bd <= JUDGE[1][0] ? 1 : 2];
      best.done = true; s.hits++; if (j[1] === 'PERFECT') s.perfect++;
      s.gauge = Math.min(100, s.gauge + 2);
      var ac = E.audioCtx(); if (ac && !best.quiet) lead(ac, ac.currentTime, best.m, best.end ? best.end - best.t : best.dur * 0.95, s.song.lead);
      E.addScore(j[3] * (1 + Math.floor(s.combo / 20)));
      var x = s.laneX(E, lane);
      E.burst(x, HIT_Y, j[2], j[1] === 'PERFECT' ? 26 : 14, 320, 4); E.ring(x, HIT_Y, j[2], j[1] === 'PERFECT' ? 70 : 46);
      s.judge = { text: j[1], c: j[2], t: 0.5, x: x };
      s.addCombo(E);
      if (best.end) s.holding[lane] = { n: best, pid: pid };
    },
    release: function (E, lane) {
      var s = this, h = s.holding[lane]; if (!h) return; delete s.holding[lane];
      if (s.time >= h.n.end - 0.18) return s.holdDone(E, h.n);
      // 早く離した：コンボは切れるが、ゲージの減りは小さめ
      h.n.broken = true; s.combo = 0; s.missN++; s.gauge -= 5; s.setLevel(E, s.level - 1);
      s.judge = { text: T({ ja: 'はなすのが早い', en: 'TOO EARLY' }), c: '#ffa8a8', t: 0.6, x: s.laneX(E, lane) };
    },
    holdDone: function (E, n) {
      var s = this, x = s.laneX(E, n.lane); n.held = true;
      E.addScore(50 * (1 + Math.floor(s.combo / 20))); E.ring(x, HIT_Y, '#7ef0c6', 60); E.burst(x, HIT_Y, '#7ef0c6', 16, 260, 3);
      s.judge = { text: 'NICE', c: '#7ef0c6', t: 0.5, x: x }; s.addCombo(E);
    },
    miss: function (E, n) {
      var s = this; n.done = true; n.missed = true; s.combo = 0; s.missN++; s.gauge -= 10; s.setLevel(E, s.level - 1);
      s.judge = { text: 'MISS', c: '#ff6b6b', t: 0.5, x: s.laneX(E, n.lane) }; E.shake(3);
      if (s.gauge <= 0) { s.gauge = 0; E.flash('#ff4d4d', 0.3); return E.gameOver(); }
    },
    laneAt: function (E, x) { return Math.max(0, Math.min(this.lanes - 1, Math.floor((x - 20) / this.laneW(E)))); },
    onDown: function (x, y, E, pid) { if (y > E.HUD_H) this.hit(E, this.laneAt(E, x), 'p' + pid); },
    onUp: function (x, y, E, pid) { for (var l in this.holding) if (this.holding[l].pid === 'p' + pid) this.release(E, +l); },
    keyLane: function (k) { var m = this.lanes === 4 ? { d: 0, f: 1, j: 2, k: 3 } : { d: 0, f: 1, j: 2, k: 2 }; return m[(k || '').toLowerCase()]; },
    onKey: function (k, E, ev) { if (ev && ev.repeat) return; var l = this.keyLane(k); if (l !== undefined) this.hit(E, l, 'k' + l); },
    onKeyUp: function (k, E) { var l = this.keyLane(k); if (l !== undefined && this.holding[l] && this.holding[l].pid === 'k' + l) this.release(E, l); },
    // 音の時計に合わせて曲の時間を進める（画面・判定・伴奏が同じ時計で動く）
    clock: function (dt, ac) {
      var s = this; s.time += dt;
      if (!ac || ac.state !== 'running') { s.t0 = null; return; }
      var lat = latency(ac);
      if (s.t0 === null) s.t0 = ac.currentTime - s.time - lat;
      var target = ac.currentTime - s.t0 - lat, err = target - s.time;
      if (Math.abs(err) > 0.15) s.time = target; else s.time += err * 0.15;
    },
    update: function (dt, E) {
      var s = this, ac = E.audioCtx(), i;
      if (!s.started) { s.started = true; s.stopPreview(); }
      s.clock(dt, ac);
      // 伴奏と自動で鳴らすメロディーを、正しい時刻に予約する
      var ahead = s.time + 0.15 + (ac ? latency(ac) : 0);
      while (s.evI < s.events.length && s.events[s.evI].t < ahead) {
        var ev = s.events[s.evI++];
        if (ac && s.t0 !== null) { var w = s.t0 + ev.t; if (w > ac.currentTime - 0.03) s.playBeat(ac, Math.max(w, ac.currentTime), ev, s.level); }
        if (ev.inBar === 0 || s.song.bpb === 2) s.pulse = 1;
      }
      while (s.auI < s.auto.length && s.auto[s.auI].t < ahead) {
        var a = s.auto[s.auI++];
        if (ac && s.t0 !== null) { var w2 = s.t0 + a.t; if (w2 > ac.currentTime - 0.03) lead(ac, Math.max(w2, ac.currentTime), a.m, a.dur * 0.95, s.song.lead, 0.6); }
      }
      if (s.pulse > 0) s.pulse -= dt * 2.5;
      for (i = 0; i < 4; i++) if (s.laneFlash[i] > 0) s.laneFlash[i] -= dt * 5;
      if (s.judge) { s.judge.t -= dt; if (s.judge.t <= 0) s.judge = null; }
      for (var l in s.holding) { var h = s.holding[l]; s.laneFlash[l] = 0.6; if (s.time >= h.n.end) { delete s.holding[l]; s.holdDone(E, h.n); } else if (Math.random() < dt * 20) E.burst(s.laneX(E, +l), HIT_Y, '#7ef0c6', 2, 140, 2); }
      for (i = 0; i < s.notes.length; i++) { var n = s.notes[i]; if (!n.done && s.time - TAP_LAG - n.t > JUDGE[2][0]) { s.miss(E, n); if (E.state !== 'play') return; } }
      if (s.time >= s.endT) {
        var acc = s.hits / s.total, r = acc >= 0.95 && s.perfect >= s.total * 0.6 ? 3 : acc >= 0.85 ? 2 : 1, full = s.missN === 0;
        if (full) E.text(E.W / 2, 420, T({ ja: 'フルコンボ！', en: 'FULL COMBO!' }), '#ffe066', 32);
        s.gauge = Math.min(100, s.gauge + 30);
        return E.stageClear(300 * E.stage + s.perfect * 20 + s.maxCombo * 10 + (full ? 1000 * E.stage : 0), r);
      }
    },
    draw: function (c, E) {
      var s = this, k = E.stage || 1;
      var hue = k >= 9 ? 40 : k >= 7 ? 15 : k >= 5 ? 200 : 270;
      var g = c.createLinearGradient(0, 0, 0, E.H); g.addColorStop(0, '#120a2a'); g.addColorStop(1, E.hsl(hue + k * 4, 60, 22)); c.fillStyle = g; c.fillRect(-20, -20, E.W + 40, E.H + 40);
      if (!s.notes) return;
      var lvR = E.state === 'intro' ? 1 : s.level / Math.max(1, s.layers.length), lvN = E.state === 'intro' ? s.layers.length : s.level;
      if (s.pulse > 0) { c.fillStyle = 'rgba(255,138,216,' + ((0.08 + 0.12 * lvR) * s.pulse) + ')'; c.beginPath(); c.arc(E.W / 2, HIT_Y, 160 + 160 * (1 - s.pulse), 0, 6.283); c.fill(); }
      for (var q = 0; q < lvN; q++) { c.strokeStyle = 'rgba(126,240,198,' + (0.08 + 0.05 * Math.max(0, s.pulse)) + ')'; c.lineWidth = 2; c.beginPath(); c.arc(E.W / 2, HIT_Y, 60 + q * 50 + Math.max(0, s.pulse) * 10, Math.PI, 0); c.stroke(); }
      var lw = s.laneW(E), yOf = function (t) { return HIT_Y - (t - s.time) * SPEED; };
      for (var i = 0; i < s.lanes; i++) {
        var x0 = 20 + lw * i;
        c.fillStyle = i % 2 ? 'rgba(255,255,255,.04)' : 'rgba(255,255,255,.08)'; c.fillRect(x0, E.HUD_H, lw, E.H - E.HUD_H);
        if (s.laneFlash[i] > 0) { var lg = c.createLinearGradient(0, HIT_Y, 0, E.HUD_H); lg.addColorStop(0, 'rgba(126,240,198,' + (0.45 * s.laneFlash[i]) + ')'); lg.addColorStop(1, 'rgba(126,240,198,0)'); c.fillStyle = lg; c.fillRect(x0, E.HUD_H, lw, HIT_Y - E.HUD_H); }
      }
      c.fillStyle = 'rgba(255,255,255,' + (0.55 + 0.3 * Math.max(0, s.pulse)) + ')'; c.fillRect(20, HIT_Y - 2, E.W - 40, 4);
      for (i = 0; i < s.lanes; i++) { c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2; c.beginPath(); c.arc(s.laneX(E, i), HIT_Y, 24, 0, 6.283); c.stroke(); }
      if (E.state === 'play' || E.state === 'dying') {
        // 長押しの帯
        s.notes.forEach(function (n) {
          if (!n.end || n.held || n.broken) return;
          var holding = s.holding[n.lane] && s.holding[n.lane].n === n; if (n.done && !holding) return;
          var y1 = holding ? HIT_Y : yOf(n.t), y2 = Math.max(E.HUD_H, yOf(n.end)); if (y2 > E.H || y1 < E.HUD_H) return;
          var x = s.laneX(E, n.lane); c.fillStyle = holding ? 'rgba(126,240,198,.75)' : 'rgba(126,240,198,.4)';
          c.fillRect(x - lw * 0.16, y2, lw * 0.32, y1 - y2); c.fillStyle = '#7ef0c6'; c.fillRect(x - lw * 0.3, y2 - 4, lw * 0.6, 8);
        });
        // 同時押しをつなぐ線
        for (i = 0; i < s.notes.length - 1; i++) { var a = s.notes[i], b2 = s.notes[i + 1]; if (a.dbl && b2.dbl && a.t === b2.t && !a.done && !b2.done) { var yy = yOf(a.t); if (yy > E.HUD_H && yy < E.H) { c.strokeStyle = 'rgba(255,212,59,.6)'; c.lineWidth = 3; c.beginPath(); c.moveTo(s.laneX(E, a.lane), yy); c.lineTo(s.laneX(E, b2.lane), yy); c.stroke(); } } }
        s.notes.forEach(function (n) {
          if (n.done) return; var y = yOf(n.t); if (y < E.HUD_H - 20 || y > E.H + 20) return;
          var x = s.laneX(E, n.lane), col = n.dbl ? '#ffd43b' : n.end ? '#7ef0c6' : E.hsl(300 + n.lane * 40, 90, 66);
          c.save(); c.shadowColor = col; c.shadowBlur = 14; c.fillStyle = col; c.beginPath();
          if (c.roundRect) c.roundRect(x - lw * 0.38, y - 10, lw * 0.76, 20, 10); else c.rect(x - lw * 0.38, y - 10, lw * 0.76, 20);
          c.fill(); c.shadowBlur = 0; c.fillStyle = 'rgba(255,255,255,.6)'; c.fillRect(x - lw * 0.3, y - 7, lw * 0.6, 4); c.restore();
        });
      }
      c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(0, HIT_Y + 40, E.W, E.H - HIT_Y - 40);
      if (E.state !== 'title') {
        if (s.lanes === 4) ['D', 'F', 'J', 'K'].forEach(function (t, i) { E.outlined(c, t, s.laneX(E, i), HIT_Y + 70, 14, 'rgba(255,255,255,.35)'); });
        E.outlined(c, '♪ ' + T(s.song.t), E.W / 2, E.H - 40, 13, 'rgba(255,255,255,.7)');
        var nl = s.layers.length; for (i = 0; i < nl; i++) { c.fillStyle = i < lvN ? '#7ef0c6' : 'rgba(255,255,255,.2)'; c.fillRect(E.W / 2 - nl * 9 + i * 18, E.H - 22, 14, 5); }
      }
      if (E.state === 'intro' && s.pv) { c.globalAlpha = 0.6 + 0.4 * Math.max(0, s.pulse); E.outlined(c, T({ ja: '♪ 試聴中', en: '♪ Preview' }), E.W / 2, 190, 16, '#ffd166'); c.globalAlpha = 1; }
      if (s.judge) { c.globalAlpha = Math.min(1, s.judge.t * 3); E.outlined(c, s.judge.text, s.judge.x, HIT_Y - 60 - (0.5 - s.judge.t) * 40, 20, s.judge.c); c.globalAlpha = 1; }
      if (s.combo >= 5 && E.state === 'play') E.outlined(c, s.combo + ' COMBO', E.W / 2, 220, 26 + Math.min(14, s.combo / 5), '#fff');
      if (E.state === 'play' && s.time < 0) E.outlined(c, s.time < -0.9 ? T({ ja: 'ノーツが線に重なったらタップ', en: 'Tap as notes cross the line' }) : 'READY…', E.W / 2, 300, 20, '#fff');
    }
  });
})();
