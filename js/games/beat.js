/* ビートタップ：流れてくるノーツが線に重なった瞬間にそのレーンをタップ。ノーツは曲のメロディーで、叩くとその音が鳴る。
   曲は著作権の切れたクラシック・民謡・童謡のメロディー（楽譜をもとにゲーム内で一から合成。録音や編曲は使わない）。
   ステージが進むと伴奏の楽器が増え（オルゴール → バンド風 → オーケストラ風）、コンボが続くと曲の途中でも楽器が加わる。
   音はすべて WebAudio で合成するので、音のファイルは読み込まない。全10ステージ。 */
(function () {
  var T = function (o) { return E.T(o); };
  var HIT_Y = 540, SPEED = 380;
  var JUDGE = [[0.055, 'PERFECT', '#ffe066', 100], [0.1, 'GREAT', '#7ef0c6', 60], [0.15, 'GOOD', '#a5d8ff', 30]];
  // 曲データ：mel は「音名/長さ（単位）」、R は休み。upb は1拍あたりの単位数、bpb は1小節の拍数。chords は1小節ごと（, で半分ずつ）
  var SONGS = [
    { t: { ja: 'きらきら星（フランス民謡）', en: 'Twinkle, Twinkle (French folk)' }, bpm: 96, upb: 2, bpb: 4, lead: 'box', layers: ['bass'],
      mel: 'C5/2 C5/2 G5/2 G5/2 A5/2 A5/2 G5/4 F5/2 F5/2 E5/2 E5/2 D5/2 D5/2 C5/4 G5/2 G5/2 F5/2 F5/2 E5/2 E5/2 D5/4 G5/2 G5/2 F5/2 F5/2 E5/2 E5/2 D5/4 C5/2 C5/2 G5/2 G5/2 A5/2 A5/2 G5/4 F5/2 F5/2 E5/2 E5/2 D5/2 D5/2 C5/4',
      chords: 'C F,C F,C G,C C,G C,G C,G C,G C F,C F,C G,C' },
    { t: { ja: 'ちょうちょう（ドイツ民謡）', en: 'Hänschen klein (German folk)' }, bpm: 104, upb: 2, bpb: 4, lead: 'box', layers: ['bass', 'drums'],
      mel: 'G5/2 E5/2 E5/4 F5/2 D5/2 D5/4 C5/2 D5/2 E5/2 F5/2 G5/2 G5/2 G5/4 G5/2 E5/2 E5/4 F5/2 D5/2 D5/4 C5/2 E5/2 G5/2 G5/2 E5/8 D5/2 D5/2 D5/2 D5/2 D5/2 E5/2 F5/4 E5/2 E5/2 E5/2 E5/2 E5/2 F5/2 G5/4 G5/2 E5/2 E5/4 F5/2 D5/2 D5/4 C5/2 E5/2 G5/2 G5/2 C5/8',
      chords: 'C G C C C G C C G G C C C G C C' },
    { t: { ja: 'かえるの合唱（ドイツ民謡）', en: 'Froschgesang (German folk)' }, bpm: 108, upb: 2, bpb: 4, lead: 'piano', layers: ['bass', 'drums', 'chords'],
      mel: 'C5/2 D5/2 E5/2 F5/2 E5/2 D5/2 C5/4 E5/2 F5/2 G5/2 A5/2 G5/2 F5/2 E5/4 C5/4 C5/4 C5/4 C5/4 C5/1 C5/1 D5/1 D5/1 E5/1 E5/1 F5/1 F5/1 E5/2 D5/2 C5/4 C5/2 D5/2 E5/2 F5/2 E5/2 D5/2 C5/4 E5/2 F5/2 G5/2 A5/2 G5/2 F5/2 E5/4 C5/4 C5/4 C5/4 C5/4 C5/1 C5/1 D5/1 D5/1 E5/1 E5/1 F5/1 F5/1 E5/2 D5/2 C5/4',
      chords: 'C G,C C G,C C C C G,C C G,C C G,C C C C G,C' },
    { t: { ja: '喜びの歌（ベートーヴェン）', en: 'Ode to Joy (Beethoven)' }, bpm: 112, upb: 2, bpb: 4, lead: 'piano', layers: ['bass', 'chords', 'drums'],
      mel: 'E5/2 E5/2 F5/2 G5/2 G5/2 F5/2 E5/2 D5/2 C5/2 C5/2 D5/2 E5/2 E5/3 D5/1 D5/4 E5/2 E5/2 F5/2 G5/2 G5/2 F5/2 E5/2 D5/2 C5/2 C5/2 D5/2 E5/2 D5/3 C5/1 C5/4 D5/2 D5/2 E5/2 C5/2 D5/2 E5/1 F5/1 E5/2 C5/2 D5/2 E5/1 F5/1 E5/2 D5/2 C5/2 D5/2 G4/4 E5/2 E5/2 F5/2 G5/2 G5/2 F5/2 E5/2 D5/2 C5/2 C5/2 D5/2 E5/2 D5/3 C5/1 C5/4',
      chords: 'C G C G,C C G C G,C G,C G,C G,C C,G C G C G,C' },
    { t: { ja: 'メヌエット ト長調（ペツォールト）', en: 'Minuet in G (Petzold)' }, bpm: 126, upb: 2, bpb: 3, lead: 'strings', layers: ['bass', 'pad', 'chords'],
      mel: 'D5/2 G4/1 A4/1 B4/1 C5/1 D5/2 G4/2 G4/2 E5/2 C5/1 D5/1 E5/1 F#5/1 G5/2 G4/2 G4/2 C5/2 D5/1 C5/1 B4/1 A4/1 B4/2 C5/1 B4/1 A4/1 G4/1 F#4/2 G4/1 A4/1 B4/1 G4/1 A4/6 D5/2 G4/1 A4/1 B4/1 C5/1 D5/2 G4/2 G4/2 E5/2 C5/1 D5/1 E5/1 F#5/1 G5/2 G4/2 G4/2 C5/2 D5/1 C5/1 B4/1 A4/1 B4/2 C5/1 B4/1 A4/1 G4/1 A4/2 B4/1 A4/1 G4/1 F#4/1 G4/6',
      chords: 'G G C G C G D D G G C G C G D G' },
    { t: { ja: 'カノン（パッヘルベル）', en: 'Canon (Pachelbel)' }, bpm: 88, upb: 2, bpb: 4, lead: 'strings', layers: ['bass', 'pad', 'timpani', 'chords'],
      mel: 'F#5/4 E5/4 D5/4 C#5/4 B4/4 A4/4 B4/4 C#5/4 D5/2 C#5/2 B4/2 A4/2 G4/2 F#4/2 G4/2 E4/2 D5/2 C#5/2 B4/2 A4/2 G4/2 F#4/2 G4/2 E4/2 D5/1 F#5/1 A5/1 G5/1 F#5/1 D5/1 F#5/1 E5/1 D5/1 B4/1 D5/1 A5/1 G5/1 B5/1 A5/1 G5/1 D5/1 F#5/1 A5/1 G5/1 F#5/1 D5/1 F#5/1 E5/1 D5/1 B4/1 D5/1 A5/1 G5/1 B5/1 A5/1 G5/1 F#5/4 E5/4 D5/4 C#5/4 B4/4 A4/4 B4/4 C#5/4',
      chords: 'D,A Bm,F#m G,D G,A D,A Bm,F#m G,D G,A D,A Bm,F#m G,D G,A D,A Bm,F#m G,D G,A' },
    { t: { ja: 'トルコ行進曲（モーツァルト）', en: 'Rondo alla Turca (Mozart)' }, bpm: 66, upb: 4, bpb: 2, lead: 'square', layers: ['bass', 'drums', 'guitar', 'chords'],
      mel: 'B4/1 A4/1 G#4/1 A4/1 C5/4 D5/1 C5/1 B4/1 C5/1 E5/4 F5/1 E5/1 D#5/1 E5/1 B5/1 A5/1 G#5/1 A5/1 B5/1 A5/1 G#5/1 A5/1 C6/4 A5/2 C6/2 B5/2 A5/2 G5/2 A5/2 B5/2 A5/2 G5/2 A5/2 B5/2 A5/2 G5/2 F#5/2 E5/4 B4/1 A4/1 G#4/1 A4/1 C5/4 D5/1 C5/1 B4/1 C5/1 E5/4 F5/1 E5/1 D#5/1 E5/1 B5/1 A5/1 G#5/1 A5/1 B5/1 A5/1 G#5/1 A5/1 C6/4 A5/2 C6/2 B5/2 A5/2 G5/2 A5/2 B5/2 A5/2 G5/2 A5/2 B5/2 A5/2 G5/2 F#5/2 E5/4',
      chords: 'Am Am E Am Am Em Am E Am Am E Am Am Em Am E' },
    { t: { ja: '天国と地獄（オッフェンバック）', en: 'Can-Can (Offenbach)' }, bpm: 132, upb: 2, bpb: 4, lead: 'square', layers: ['bass', 'drums', 'guitar', 'chords'],
      mel: 'C5/4 D5/1 F5/1 E5/1 D5/1 G5/2 G5/2 G5/1 A5/1 E5/1 F5/1 D5/2 D5/2 D5/1 F5/1 E5/1 D5/1 C5/1 C6/1 B5/1 A5/1 G5/1 F5/1 E5/1 D5/1 C5/4 D5/1 F5/1 E5/1 D5/1 G5/2 G5/2 G5/1 A5/1 E5/1 F5/1 D5/2 D5/2 D5/1 F5/1 E5/1 D5/1 C5/1 G5/1 D5/1 E5/1 C5/4 C5/4 D5/1 F5/1 E5/1 D5/1 G5/2 G5/2 G5/1 A5/1 E5/1 F5/1 D5/2 D5/2 D5/1 F5/1 E5/1 D5/1 C5/1 C6/1 B5/1 A5/1 G5/1 F5/1 E5/1 D5/1 C5/4 D5/1 F5/1 E5/1 D5/1 G5/2 G5/2 G5/1 A5/1 E5/1 F5/1 D5/2 D5/2 D5/1 F5/1 E5/1 D5/1 C5/1 G5/1 D5/1 E5/1 C5/4',
      chords: 'C C G G,C C C G C C C G G,C C C G C' },
    { t: { ja: 'ウィリアム・テル序曲（ロッシーニ）', en: 'William Tell Overture (Rossini)' }, bpm: 80, upb: 4, bpb: 2, lead: 'brass', layers: ['bass', 'pad', 'timpani', 'drums', 'chords'],
      mel: 'E5/2 E5/1 E5/1 E5/2 E5/1 E5/1 E5/2 E5/1 E5/1 A5/2 B5/2 C#6/4 E5/2 E5/1 E5/1 E5/2 E5/1 E5/1 C#6/2 A5/2 B5/2 G#5/2 E5/4 E5/2 E5/1 E5/1 E5/2 E5/1 E5/1 E5/2 E5/1 E5/1 A5/2 B5/2 C#6/2 B5/2 A5/4 E5/2 E5/1 E5/1 E5/2 E5/1 E5/1 E5/2 E5/1 E5/1 A5/2 B5/2 C#6/4 E5/2 E5/1 E5/1 E5/2 E5/1 E5/1 C#6/2 A5/2 B5/2 G#5/2 E5/4 E5/2 E5/1 E5/1 E5/2 E5/1 E5/1 E5/2 E5/1 E5/1 A5/2 B5/2 C#6/2 B5/2 A5/4',
      chords: 'A A A A E E A E,A A A A A E E A E,A' },
    { t: { ja: '交響曲第5番「運命」（ベートーヴェン）', en: 'Symphony No. 5 (Beethoven)' }, bpm: 108, upb: 2, bpb: 2, lead: 'brass', layers: ['bass', 'pad', 'timpani', 'chords', 'drums'],
      mel: 'R/1 G4/1 G4/1 G4/1 D#4/4 R/4 R/1 F4/1 F4/1 F4/1 D4/8 R/1 G4/1 G4/1 G4/1 D#4/1 G#4/1 G#4/1 G#4/1 G4/1 D#5/1 D#5/1 D#5/1 C5/4 R/1 G4/1 G4/1 G4/1 D4/1 G#4/1 G#4/1 G#4/1 G4/1 F5/1 F5/1 F5/1 D5/4 R/1 G5/1 G5/1 G5/1 D#5/4 R/1 F5/1 F5/1 F5/1 D5/4 G5/2 G4/2 C5/4',
      chords: 'Cm Cm Cm G G G Cm G# Cm Cm G G G G Cm Cm G G G Cm' }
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
  function voice(ac, when, f, dur, o) {
    var g = ac.createGain(), lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = o.cut || 8000;
    var a = o.att || 0.005, v = o.vol || 0.15, rel = o.rel || 0.08;
    g.gain.setValueAtTime(0.0001, when); g.gain.linearRampToValueAtTime(v, when + a);
    if (o.decay) g.gain.exponentialRampToValueAtTime(0.0001, when + o.decay);
    else { g.gain.setValueAtTime(v, when + Math.max(a, dur - rel)); g.gain.exponentialRampToValueAtTime(0.0001, when + dur + rel); }
    if (o.fenv) { lp.frequency.setValueAtTime(o.cut * 0.3, when); lp.frequency.linearRampToValueAtTime(o.cut, when + 0.06); }
    lp.connect(g); g.connect(out(ac));
    (o.det || [0]).forEach(function (d) { var osc = ac.createOscillator(); osc.type = o.type || 'triangle'; osc.frequency.value = f; osc.detune.value = d; osc.connect(lp); osc.start(when); osc.stop(when + (o.decay || dur + rel) + 0.05); });
  }
  function hit(ac, when, kind) {
    var g = ac.createGain();
    if (kind === 'kick' || kind === 'timpani') {
      var o = ac.createOscillator(); o.type = 'sine'; var f0 = kind === 'kick' ? 150 : 95, f1 = kind === 'kick' ? 45 : 70, d = kind === 'kick' ? 0.18 : 0.6;
      o.frequency.setValueAtTime(f0, when); o.frequency.exponentialRampToValueAtTime(f1, when + d * 0.6);
      g.gain.setValueAtTime(kind === 'kick' ? 0.5 : 0.4, when); g.gain.exponentialRampToValueAtTime(0.0001, when + d);
      o.connect(g); g.connect(out(ac)); o.start(when); o.stop(when + d + 0.05); return;
    }
    var s = ac.createBufferSource(), hp = ac.createBiquadFilter(); s.buffer = noise(ac); hp.type = 'highpass';
    var len = { snare: 0.14, hat: 0.04, crash: 0.9 }[kind]; hp.frequency.value = { snare: 1200, hat: 7000, crash: 4000 }[kind];
    g.gain.setValueAtTime({ snare: 0.28, hat: 0.1, crash: 0.16 }[kind], when); g.gain.exponentialRampToValueAtTime(0.0001, when + len);
    s.connect(hp); hp.connect(g); g.connect(out(ac)); s.start(when, Math.random() * 0.5); s.stop(when + len + 0.02);
  }
  var LEADS = {
    box: { type: 'triangle', decay: 0.7, vol: 0.2, det: [0, 1200] },
    piano: { type: 'triangle', decay: 1.1, vol: 0.2, cut: 3000, det: [0, 4] },
    strings: { type: 'sawtooth', att: 0.04, vol: 0.09, cut: 2400, det: [-8, 8] },
    square: { type: 'square', vol: 0.08, cut: 3600, det: [-5, 5] },
    brass: { type: 'sawtooth', att: 0.03, vol: 0.12, cut: 2600, fenv: 1, det: [-6, 6] }
  };
  function playLead(ac, when, m, dur, lead) { voice(ac, when, hz(m), Math.max(0.12, dur), LEADS[lead]); }

  E.run({
    id: 'beat', emoji: '🥁', STAGES: 10,
    name: { ja: 'ビートタップ', en: 'Beat Tap' },
    howto: { ja: '流れてくるノーツが光る線に重なった瞬間に、そのレーンをタップ！（パソコンは D・F・J・K キー）<br>ノーツは曲のメロディー。叩くとその音が鳴ります。コンボが続くと伴奏の楽器が増えていく！<br>童謡からクラシックまで全10曲。曲を最後まで演奏しきるとステージクリア。ミスが続いてゲージが0になると終わり。', en: 'Tap a lane the moment its note hits the glowing line! (Keys: D F J K on a computer)<br>The notes are the melody — each tap plays it. Keep your combo and more instruments join in!<br>Ten songs, from nursery tunes to classics. Play the whole song to clear the stage. Too many misses empty your gauge and it\'s over.' },
    tapStart: true,
    newItems: function (E) {
      var out = [], k = E.stage, icon = function (col) { return function (c, x, y) { c.fillStyle = col; c.beginPath(); c.arc(x - 4, y + 5, 5, 0, 6.283); c.fill(); c.fillRect(x, y - 9, 2, 14); c.fillRect(x, y - 9, 8, 3); }; };
      if (k === 1) out.push({ text: T({ ja: 'コンボが続くと楽器が増える！', en: 'Keep combos to add instruments!' }), icon: icon('#7ef0c6') });
      if (k === 6) out.push({ text: T({ ja: '4レーンに増える！', en: 'Now with 4 lanes!' }), icon: icon('#ff8ad8') });
      if (k === 7) out.push({ text: T({ ja: 'バンド風の演奏に', en: 'The band kicks in' }), icon: icon('#ffa94d') });
      if (k === 9) out.push({ text: T({ ja: 'オーケストラ風の演奏に', en: 'The orchestra takes over' }), icon: icon('#ffd43b') });
      return out;
    },
    init: function (E) { this.gauge = 100; },
    setupStage: function (E) {
      var k = E.stage, s = this, song = SONGS[k - 1];
      s.song = song; s.lanes = k >= 6 ? 4 : 3; s.bpm = song.bpm; s.beat = 60 / song.bpm; s.unit = s.beat / song.upb;
      s.notes = []; s.events = []; s.time = -1.8; s.evI = 0; s.combo = 0; s.maxCombo = 0; s.hits = 0; s.perfect = 0; s.missN = 0;
      s.laneFlash = [0, 0, 0, 0]; s.judge = null; s.pulse = 0; s.level = 0; s.levelFx = 0;
      // メロディー → ノーツ（音の高さでレーンを決める）
      var t = 0, toks = song.mel.split(/\s+/), mel = [];
      toks.forEach(function (tk) { var p = tk.split('/'), d = +p[1]; if (p[0] !== 'R') mel.push({ t: t, m: midi(p[0]), d: d }); t += d; });
      var lo = Math.min.apply(null, mel.map(function (n) { return n.m; })), hi = Math.max.apply(null, mel.map(function (n) { return n.m; }));
      mel.forEach(function (n, i) {
        var lane = Math.min(s.lanes - 1, Math.floor((n.m - lo) / (hi - lo + 1) * s.lanes));
        s.notes.push({ t: n.t * s.unit, lane: lane, m: n.m, dur: n.d * s.unit, done: false });
        // 後半のステージ：長い音の頭で和音の同時押し
        if (k >= 5 && n.d >= song.upb * 2 && i % 2 === 0) { var l2 = lane === 0 ? s.lanes - 1 : 0; s.notes.push({ t: n.t * s.unit, lane: l2, m: n.m - 4, dur: n.d * s.unit, done: false, dbl: true }); }
      });
      s.total = s.notes.length;
      // 伴奏のイベント（拍ごと）
      var units = t, beats = units / song.upb, bars = song.chords.split(' '), bpb = song.bpb;
      for (var b = 0; b < beats; b++) {
        var bar = Math.floor(b / bpb), inBar = b % bpb, cs = (bars[bar] || bars[bars.length - 1]).split(','), ch = chord(cs[Math.min(cs.length - 1, Math.floor(inBar / bpb * cs.length))]);
        s.events.push({ t: b * s.beat, b: b, inBar: inBar, bar: bar, ch: ch });
      }
      s.endT = t * s.unit + 1.2;
      s.layers = song.layers;
    },
    goalText: function (E) { return '♪ ' + T(this.song.t); },
    progress: function (E) { var left = this.notes.filter(function (n) { return !n.done; }).length; return { v: 1 - left / this.total, text: T({ ja: 'あと ' + left + 'ノーツ', en: left + ' notes left' }) }; },
    hudRight: function (c, E, x, y) {
      var w = 96; c.fillStyle = 'rgba(255,255,255,.2)'; c.fillRect(x - w, y - 6, w, 12);
      c.fillStyle = this.gauge > 30 ? '#7ef0c6' : '#ff6b6b'; c.fillRect(x - w, y - 6, w * Math.max(0, this.gauge) / 100, 12);
    },
    // 伴奏の楽器を1拍ぶん鳴らす（今の楽器レベルまで）
    playBeat: function (ac, when, ev) {
      var s = this, on = s.layers.slice(0, s.level), k = E.stage, root = 36 + ev.ch.root, third = ev.ch.minor ? 3 : 4, bt = s.beat, band = k >= 7 && k <= 8, orch = k >= 9;
      if (on.indexOf('bass') >= 0) {
        if (band) { voice(ac, when, hz(root), bt * 0.45, { type: 'sawtooth', vol: 0.12, cut: 700 }); voice(ac, when + bt / 2, hz(root + 12), bt * 0.4, { type: 'sawtooth', vol: 0.1, cut: 700 }); }
        else voice(ac, when, hz(root + (ev.inBar % 2 ? 7 : 0)), bt * 0.9, { type: 'triangle', vol: 0.22, cut: 900 });
      }
      if (on.indexOf('drums') >= 0) {
        if (ev.inBar % 2 === 0) hit(ac, when, 'kick'); else hit(ac, when, 'snare');
        hit(ac, when, 'hat'); hit(ac, when + bt / 2, 'hat');
        if (band && ev.inBar === s.song.bpb - 1) hit(ac, when + bt / 2, 'kick');
      }
      if (on.indexOf('timpani') >= 0 && ev.inBar === 0) { hit(ac, when, 'timpani'); if (ev.bar % 4 === 0) hit(ac, when, 'crash'); }
      if (on.indexOf('pad') >= 0 && ev.inBar === 0) {
        var len = bt * s.song.bpb; [0, third, 7].forEach(function (iv) { voice(ac, when, hz(root + 24 + iv), len, { type: 'sawtooth', att: 0.15, vol: orch ? 0.045 : 0.035, cut: 1600, det: [-9, 9] }); });
      }
      if (on.indexOf('chords') >= 0) {
        var ivs = [0, third, 7];
        if (s.song.bpb === 3) { if (ev.inBar > 0) ivs.forEach(function (iv) { voice(ac, when, hz(root + 24 + iv), bt * 0.5, { type: 'triangle', decay: 0.5, vol: 0.06 }); }); }
        else if (orch) { if (ev.inBar === 0 || ev.inBar === 2) ivs.forEach(function (iv) { voice(ac, when, hz(root + 36 + iv), bt * 0.6, { type: 'sawtooth', att: 0.02, vol: 0.04, cut: 2200, fenv: 1 }); }); }
        else ivs.forEach(function (iv) { voice(ac, when + bt / 2, hz(root + 24 + iv), bt * 0.3, { type: 'triangle', decay: 0.35, vol: 0.05 }); });
      }
      if (on.indexOf('guitar') >= 0) [0, 7, 12].forEach(function (iv) { voice(ac, when, hz(root + 24 + iv), bt * 0.35, { type: 'sawtooth', vol: 0.035, cut: 1500, det: [-6, 6] }); voice(ac, when + bt / 2, hz(root + 24 + iv), bt * 0.3, { type: 'sawtooth', vol: 0.028, cut: 1500 }); });
      // まだ楽器がない間は、小さなクリックで拍を知らせる
      if (!on.length || (on.indexOf('drums') < 0 && on.indexOf('timpani') < 0)) voice(ac, when, ev.inBar === 0 ? 1760 : 1320, 0.03, { type: 'sine', decay: 0.05, vol: 0.05 });
    },
    setLevel: function (E, lv) {
      var s = this; lv = Math.max(0, Math.min(s.layers.length, lv)); if (lv === s.level) return;
      if (lv > s.level) { s.levelFx = 1; E.text(E.W / 2, 260, T({ ja: '楽器が増えた！', en: 'NEW INSTRUMENT!' }), '#7ef0c6', 22); }
      s.level = lv;
    },
    laneW: function (E) { return (E.W - 40) / this.lanes; },
    laneX: function (E, i) { return 20 + this.laneW(E) * (i + 0.5); },
    hit: function (E, lane) {
      var s = this; if (E.state !== 'play' || lane < 0 || lane >= s.lanes) return;
      s.laneFlash[lane] = 1;
      var best = null, bd = 9;
      s.notes.forEach(function (n) { if (!n.done && n.lane === lane) { var d = Math.abs(n.t - s.time); if (d < bd) { bd = d; best = n; } } });
      if (!best || bd > JUDGE[2][0]) { E.sfx(160, 0.05, 'triangle', 0.03); return; } // 空振りはペナルティなし
      var j = JUDGE[bd <= JUDGE[0][0] ? 0 : bd <= JUDGE[1][0] ? 1 : 2];
      best.done = true; s.hits++; s.combo++; s.maxCombo = Math.max(s.maxCombo, s.combo); if (j[1] === 'PERFECT') s.perfect++;
      s.gauge = Math.min(100, s.gauge + 2);
      var ac = E.audioCtx(); if (ac) playLead(ac, ac.currentTime, best.m, best.dur * 0.95, s.song.lead);
      var mul = 1 + Math.floor(s.combo / 20), pts = j[3] * mul; E.addScore(pts);
      var x = s.laneX(E, lane);
      E.burst(x, HIT_Y, j[2], j[1] === 'PERFECT' ? 26 : 14, 320, 4); E.ring(x, HIT_Y, j[2], j[1] === 'PERFECT' ? 70 : 46);
      s.judge = { text: j[1], c: j[2], t: 0.5, x: x };
      if (s.combo % 8 === 0) s.setLevel(E, s.level + 1);
      if (s.combo % 25 === 0) { E.text(E.W / 2, 300, s.combo + ' COMBO!', '#ffe066', 40); E.flash('#fff3b0', 0.2); E.confetti(30); E.shake(5); }
    },
    miss: function (E, n) {
      var s = this; n.done = true; s.combo = 0; s.missN++; s.gauge -= 12; s.setLevel(E, s.level - 1);
      s.judge = { text: 'MISS', c: '#ff6b6b', t: 0.5, x: s.laneX(E, n.lane) }; E.shake(3);
      if (s.gauge <= 0) { s.gauge = 0; E.flash('#ff4d4d', 0.3); return E.gameOver(); }
    },
    laneAt: function (E, x) { return Math.max(0, Math.min(this.lanes - 1, Math.floor((x - 20) / this.laneW(E)))); },
    onDown: function (x, y, E) { if (y > E.HUD_H) this.hit(E, this.laneAt(E, x)); },
    onKey: function (k, E) { var m = this.lanes === 4 ? { d: 0, f: 1, j: 2, k: 3 } : { d: 0, f: 1, j: 2, k: 2 }; var l = m[k.toLowerCase()]; if (l !== undefined) this.hit(E, l); },
    update: function (dt, E) {
      var s = this; s.time += dt;
      // 伴奏：少し先の拍までまとめて予約する（タイミングがずれないように）
      var ac = E.audioCtx();
      while (s.evI < s.events.length && s.events[s.evI].t < s.time + 0.12) {
        var ev = s.events[s.evI++];
        if (ev.t >= s.time - 0.05) { if (ac) s.playBeat(ac, ac.currentTime + Math.max(0, ev.t - s.time), ev); }
        if (ev.inBar === 0 || s.song.bpb === 2) s.pulse = 1;
      }
      if (s.pulse > 0) s.pulse -= dt * 2.5; if (s.levelFx > 0) s.levelFx -= dt;
      for (var i = 0; i < 4; i++) if (s.laneFlash[i] > 0) s.laneFlash[i] -= dt * 5;
      if (s.judge) { s.judge.t -= dt; if (s.judge.t <= 0) s.judge = null; }
      for (i = 0; i < s.notes.length; i++) { var n = s.notes[i]; if (!n.done && s.time - n.t > JUDGE[2][0]) { s.miss(E, n); if (E.state !== 'play') return; } }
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
      // 楽器が増えるほど背景がにぎやかに（音に合わせて光る輪）
      var lvR = s.level / Math.max(1, s.layers.length);
      if (s.pulse > 0) { c.fillStyle = 'rgba(255,138,216,' + ((0.08 + 0.12 * lvR) * s.pulse) + ')'; c.beginPath(); c.arc(E.W / 2, HIT_Y, 160 + 160 * (1 - s.pulse), 0, 6.283); c.fill(); }
      for (var q = 0; q < s.level; q++) { c.strokeStyle = 'rgba(126,240,198,' + (0.08 + 0.05 * Math.max(0, s.pulse)) + ')'; c.lineWidth = 2; c.beginPath(); c.arc(E.W / 2, HIT_Y, 60 + q * 50 + s.pulse * 10, Math.PI, 0); c.stroke(); }
      var lw = s.laneW(E);
      for (var i = 0; i < s.lanes; i++) {
        var x0 = 20 + lw * i;
        c.fillStyle = i % 2 ? 'rgba(255,255,255,.04)' : 'rgba(255,255,255,.08)'; c.fillRect(x0, E.HUD_H, lw, E.H - E.HUD_H);
        if (s.laneFlash[i] > 0) { var lg = c.createLinearGradient(0, HIT_Y, 0, E.HUD_H); lg.addColorStop(0, 'rgba(126,240,198,' + (0.45 * s.laneFlash[i]) + ')'); lg.addColorStop(1, 'rgba(126,240,198,0)'); c.fillStyle = lg; c.fillRect(x0, E.HUD_H, lw, HIT_Y - E.HUD_H); }
      }
      c.fillStyle = 'rgba(255,255,255,' + (0.55 + 0.3 * Math.max(0, s.pulse)) + ')'; c.fillRect(20, HIT_Y - 2, E.W - 40, 4);
      for (i = 0; i < s.lanes; i++) { c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2; c.beginPath(); c.arc(s.laneX(E, i), HIT_Y, 24, 0, 6.283); c.stroke(); }
      s.notes.forEach(function (n) {
        if (n.done) return; var y = HIT_Y - (n.t - s.time) * SPEED; if (y < E.HUD_H - 20 || y > E.H + 20) return;
        var x = s.laneX(E, n.lane), col = n.dbl ? '#ffd43b' : E.hsl(300 + n.lane * 40, 90, 66);
        c.save(); c.shadowColor = col; c.shadowBlur = 14; c.fillStyle = col; c.beginPath();
        if (c.roundRect) c.roundRect(x - lw * 0.38, y - 10, lw * 0.76, 20, 10); else c.rect(x - lw * 0.38, y - 10, lw * 0.76, 20);
        c.fill(); c.shadowBlur = 0; c.fillStyle = 'rgba(255,255,255,.6)'; c.fillRect(x - lw * 0.3, y - 7, lw * 0.6, 4); c.restore();
      });
      c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(0, HIT_Y + 40, E.W, E.H - HIT_Y - 40);
      if (E.state !== 'title') {
        if (s.lanes === 4) ['D', 'F', 'J', 'K'].forEach(function (t, i) { E.outlined(c, t, s.laneX(E, i), HIT_Y + 70, 14, 'rgba(255,255,255,.35)'); });
        E.outlined(c, '♪ ' + T(s.song.t), E.W / 2, E.H - 40, 13, 'rgba(255,255,255,.7)');
        // 楽器レベル（いま鳴っている楽器の数）
        var nl = s.layers.length; for (i = 0; i < nl; i++) { c.fillStyle = i < s.level ? '#7ef0c6' : 'rgba(255,255,255,.2)'; c.fillRect(E.W / 2 - nl * 9 + i * 18, E.H - 22, 14, 5); }
      }
      if (s.judge) { c.globalAlpha = Math.min(1, s.judge.t * 3); E.outlined(c, s.judge.text, s.judge.x, HIT_Y - 60 - (0.5 - s.judge.t) * 40, 22, s.judge.c); c.globalAlpha = 1; }
      if (s.combo >= 5 && E.state === 'play') E.outlined(c, s.combo + ' COMBO', E.W / 2, 220, 26 + Math.min(14, s.combo / 5), '#fff');
      if (E.state === 'play' && s.time < 0) E.outlined(c, s.time < -0.8 ? T({ ja: 'ノーツが線に重なったらタップ', en: 'Tap as notes cross the line' }) : 'READY…', E.W / 2, 300, 20, '#fff');
    }
  });
})();
