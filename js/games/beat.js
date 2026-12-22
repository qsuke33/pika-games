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
    [4, 0.28, 0.9, 2], [4, 0.27, 0.8, 2], [4, 0.27, 0.8, 2], [4, 0.25, 0.75, 2], [4, 0.19, 0.75, 2]];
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
    { t: { ja: '白鳥の湖（チャイコフスキー）', en: 'Swan Lake (Tchaikovsky)' }, bpm: 84, upb: 2, bpb: 4, lead: 'strings', layers: ['bass', 'pad', 'timpani', 'chords'],
      mel: 'F#5/8 B4/1 C#5/1 D5/1 E5/1 F#5/3 D5/1 F#5/3 D5/1 F#5/3 B4/1 D5/1 B4/1 G4/1 D5/1 B4/4 F#5/8 B4/1 C#5/1 D5/1 E5/1 F#5/3 D5/1 F#5/3 D5/1 F#5/3 B4/1 D5/1 B4/1 G4/1 D5/1 B4/4 F#5/8 B4/1 C#5/1 D5/1 E5/1 F#5/3 D5/1 F#5/3 D5/1 F#5/3 B4/1 D5/1 B4/1 G4/1 D5/1 B4/12',
      chords: 'Bm Bm D G,Bm Bm Bm D G,Bm Bm Bm D G,Bm Bm' },
    { t: { ja: '山の魔王の宮殿にて（グリーグ）', en: 'In the Hall of the Mountain King (Grieg)' }, bpm: 116, upb: 2, bpb: 4, lead: 'square', layers: ['bass', 'drums', 'guitar', 'chords'],
      mel: 'B4/1 C#5/1 D5/1 E5/1 F#5/1 D5/1 F#5/2 F5/1 C#5/1 F5/2 E5/1 C5/1 E5/2 B4/1 C#5/1 D5/1 E5/1 F#5/1 D5/1 F#5/1 B5/1 A5/1 F#5/1 D5/1 F#5/1 A5/4 B4/1 C#5/1 D5/1 E5/1 F#5/1 D5/1 F#5/2 F5/1 C#5/1 F5/2 E5/1 C5/1 E5/2 B4/1 C#5/1 D5/1 E5/1 F#5/1 D5/1 F#5/1 B5/1 A5/1 F#5/1 D5/1 F#5/1 A5/4 B5/1 C#6/1 D6/1 E6/1 F#6/1 D6/1 F#6/2 F6/1 C#6/1 F6/2 E6/1 C6/1 E6/2 B5/1 C#6/1 D6/1 E6/1 F#6/1 D6/1 F#6/1 B6/1 A6/1 F#6/1 D6/1 F#6/1 A6/4 B5/1 C#6/1 D6/1 E6/1 F#6/1 D6/1 F#6/2 F6/1 C#6/1 F6/2 E6/1 C6/1 E6/2 B5/1 C#6/1 D6/1 E6/1 F#6/1 D6/1 F#6/1 B6/1 A6/1 F#6/1 D6/1 F#6/1 B6/4',
      chords: 'Bm F# Bm F#,Bm Bm F# Bm F#,Bm Bm F# Bm F#,Bm Bm F# Bm F#,Bm' },
    { t: { ja: 'トルコ行進曲（モーツァルト）', en: 'Rondo alla Turca (Mozart)' }, bpm: 64, upb: 4, bpb: 2, lead: 'square', layers: ['bass', 'drums', 'guitar', 'chords'],
      mel: 'B4/1 A4/1 G#4/1 A4/1 C5/4 D5/1 C5/1 B4/1 C5/1 E5/4 F5/1 E5/1 D#5/1 E5/1 B5/1 A5/1 G#5/1 A5/1 B5/1 A5/1 G#5/1 A5/1 C6/4 A5/2 C6/2 B5/2 A5/2 G5/2 A5/2 B5/2 A5/2 G5/2 A5/2 B5/2 A5/2 G5/2 F#5/2 E5/4 B4/1 A4/1 G#4/1 A4/1 C5/4 D5/1 C5/1 B4/1 C5/1 E5/4 F5/1 E5/1 D#5/1 E5/1 B5/1 A5/1 G#5/1 A5/1 B5/1 A5/1 G#5/1 A5/1 C6/4 A5/2 C6/2 B5/2 A5/2 G5/2 A5/2 B5/2 A5/2 G5/2 A5/2 B5/2 A5/2 G5/2 F#5/2 E5/4',
      chords: 'Am Am E Am Am Em Am E Am Am E Am Am Em Am E' },
    { t: { ja: '天国と地獄（オッフェンバック）', en: 'Can-Can (Offenbach)' }, bpm: 128, upb: 2, bpb: 4, lead: 'brass', layers: ['bass', 'drums', 'guitar', 'chords', 'timpani'],
      mel: 'C5/4 D5/1 F5/1 E5/1 D5/1 G5/2 G5/2 G5/1 A5/1 E5/1 F5/1 D5/2 D5/2 D5/1 F5/1 E5/1 D5/1 C5/1 C6/1 B5/1 A5/1 G5/1 F5/1 E5/1 D5/1 C5/4 D5/1 F5/1 E5/1 D5/1 G5/2 G5/2 G5/1 A5/1 E5/1 F5/1 D5/2 D5/2 D5/1 F5/1 E5/1 D5/1 C5/1 G5/1 D5/1 E5/1 C5/4 C5/4 D5/1 F5/1 E5/1 D5/1 G5/2 G5/2 G5/1 A5/1 E5/1 F5/1 D5/2 D5/2 D5/1 F5/1 E5/1 D5/1 C5/1 C6/1 B5/1 A5/1 G5/1 F5/1 E5/1 D5/1 C5/4 D5/1 F5/1 E5/1 D5/1 G5/2 G5/2 G5/1 A5/1 E5/1 F5/1 D5/2 D5/2 D5/1 F5/1 E5/1 D5/1 C5/1 G5/1 D5/1 E5/1 C5/4',
      chords: 'C C G G,C C C G C C C G G,C C C G C' }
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

  /* ---- 絵：曲ごとの舞台（作り置き1枚）と、漆ぬりのレーン・しんちゅうのレール・宝石のノーツ ---- */
  var PI2 = 6.2832, BRASS = [226, 178, 88], WHITE = [255, 255, 255];
  function gr(c, x, y, w, h, cs, hz) { var g = hz ? c.createLinearGradient(x, 0, x + w, 0) : c.createLinearGradient(0, y, 0, y + h); cs.forEach(function (s, i) { g.addColorStop(i / (cs.length - 1), s); }); c.fillStyle = g; c.fillRect(x, y, w, h); }
  function pl(c, p, s) { c.fillStyle = s; c.beginPath(); for (var i = 0; i < p.length; i += 2) c[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]); c.closePath(); c.fill(); }
  function post(c, x, y, w, h, col) { var b = typeof col === 'string' ? A.hex(col) : col; gr(c, x, y, w, h, [A.css(A.mul(b, 0.78)), A.css(A.mix(b, WHITE, 0.45)), A.css(b), A.css(A.mul(b, 0.55))], h > w); }
  function arch(c, x, y, w, h) { c.beginPath(); c.moveTo(x, y + h); c.lineTo(x, y + w / 2); c.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); c.lineTo(x + w, y + h); c.closePath(); }
  function pointed(c, x, y, w, h) { c.beginPath(); c.moveTo(x, y + h); c.lineTo(x, y + w * 0.8); c.quadraticCurveTo(x + w * 0.08, y + w * 0.25, x + w / 2, y); c.quadraticCurveTo(x + w * 0.92, y + w * 0.25, x + w, y + w * 0.8); c.lineTo(x + w, y + h); c.closePath(); }
  function clipIn(c, fn) { c.save(); c.clip(); fn(); c.restore(); }
  function floor(c, y0, col, kind) { A.fill(c, kind || 'wood', col, 0, y0, 420, 720 - y0); c.strokeStyle = 'rgba(40,20,10,.25)'; c.lineWidth = 1.2; c.beginPath(); for (var i = -9; i < 10; i++) { c.moveTo(210 + i * 26, y0); c.lineTo(210 + i * 95, 720); } c.stroke(); gr(c, 0, y0, 420, 120, ['rgba(255,250,235,.5)', 'rgba(255,250,235,0)']); }
  function chandelier(c, x, y, s) { c.strokeStyle = '#b98a3a'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, 90); c.lineTo(x, y); c.stroke(); [[1, 0], [0.62, -0.3]].forEach(function (q) { c.lineWidth = 3; c.beginPath(); c.ellipse(x, y + q[1] * s, s * q[0], s * 0.2 * q[0], 0, 0, PI2); c.stroke(); for (var i = 0; i < 9; i++) { var a = i / 9 * PI2, X = x + Math.cos(a) * s * q[0], Y = y + q[1] * s + Math.sin(a) * s * 0.2 * q[0]; c.fillStyle = '#fffdf2'; c.fillRect(X - 1.5, Y - 9, 3, 8); A.glow(c, X, Y - 11, 13, '#ffe08a', 1); A.ball(c, X, Y + 7, 2.6, '#e8f4ff', 'glass'); } }); }
  function curtain(c, x, w, y, h, col, seed) { var b = A.hex(col), n = Math.round(w / 9), r = A.rng(seed); for (var i = 0; i < n; i++) { var k = 0.75 + r() * 0.35; gr(c, x + i * w / n, y, w / n + 0.6, h, [A.css(A.mul(b, 0.62 * k)), A.css(A.mix(A.mul(b, k), WHITE, 0.24)), A.css(A.mul(b, 0.72 * k))], 1); } }
  function flame(c, x, y, s) { A.glow(c, x, y, s * 4, '#ffb13c', 0.9); c.fillStyle = '#ff9a2e'; c.beginPath(); c.moveTo(x, y - s * 1.6); c.quadraticCurveTo(x + s, y - s * 0.2, x, y + s * 0.7); c.quadraticCurveTo(x - s, y - s * 0.2, x, y - s * 1.6); c.fill(); c.fillStyle = '#fff3b8'; c.beginPath(); c.ellipse(x, y, s * 0.3, s * 0.6, 0, 0, PI2); c.fill(); }
  function swan(c, x, y, s, d) { c.save(); c.translate(x, y); c.scale(d * s, s); c.globalAlpha = 0.35; c.fillStyle = '#fff'; c.beginPath(); c.ellipse(0, 7, 17, 4, 0, 0, PI2); c.fill(); c.globalAlpha = 1; c.fillStyle = '#dfe7f4'; c.beginPath(); c.moveTo(-20, -8); c.quadraticCurveTo(-14, 7, 4, 5); c.quadraticCurveTo(17, 4, 14, -5); c.quadraticCurveTo(-2, -14, -20, -8); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-22, -13); c.quadraticCurveTo(-10, 2, 8, -1); c.quadraticCurveTo(8, -13, -6, -13); c.closePath(); c.fill(); c.strokeStyle = '#fff'; c.lineCap = 'round'; c.lineWidth = 4.4; c.beginPath(); c.moveTo(11, -2); c.bezierCurveTo(22, -12, 6, -18, 13, -28); c.stroke(); c.lineWidth = 6; c.beginPath(); c.moveTo(13, -28); c.lineTo(15, -27); c.stroke(); pl(c, [17, -29, 24, -25, 17, -25], '#f08a3c'); c.restore(); }
  // 曲ごとの舞台。look：レーンの漆の色 / lights：曲の拍で明るくなる灯り [x, y, 大きさ]
  var SC = [
    { lacq: [62, 30, 40], glow: '#ffd08a', lights: [[210, 330, 120]], fn: function (c) { // 家路：夕焼けの草原と家へ続く道
      A.sky(c, 420, 460, '#6d7fc4', '#ffc58a', [210, 330, 30], '#ffe3a0'); [[90, 190, 40], [310, 160, 46], [200, 240, 26], [370, 260, 24]].forEach(function (p) { A.cloud(c, p[0], p[1], p[2], 0.5); }); gr(c, 0, 90, 420, 330, ['rgba(255,150,110,.05)', 'rgba(255,150,110,.35)']); A.ridge(c, 420, 480, 366, 16, '#a9748e', 5, 120); A.ridge(c, 420, 520, 396, 10, '#c98d62', 9, 90); A.fill(c, 'grass', '#dba95c', 0, 402, 420, 318); gr(c, 0, 400, 420, 90, ['rgba(255,220,140,.7)', 'rgba(255,220,140,0)']);
      c.beginPath(); c.moveTo(262, 408); c.quadraticCurveTo(170, 450, 250, 510); c.quadraticCurveTo(320, 570, 90, 720); c.lineTo(330, 720); c.quadraticCurveTo(400, 560, 290, 500); c.quadraticCurveTo(230, 450, 274, 408); c.closePath(); clipIn(c, function () { A.fill(c, 'dirt', '#e8c592', 0, 400, 420, 320); }); A.house(c, 290, 414, 58, '#a8453a', '#f0d9b8', { lit: 1 }); A.tree(c, 344, 420, 74, 'round', 4, [148, 122, 62]); A.tree(c, 70, 430, 96, 'round', 8, [156, 118, 60]); c.strokeStyle = '#7b5238'; c.lineWidth = 3; for (var i = 0; i < 9; i++) { c.beginPath(); c.moveTo(i * 22, 470 + i * 2); c.lineTo(i * 22, 448 + i * 2); c.stroke(); } c.lineWidth = 2; c.beginPath(); c.moveTo(0, 453); c.lineTo(180, 469); c.moveTo(0, 461); c.lineTo(180, 477); c.stroke();
    } },
    { lacq: [70, 24, 28], glow: '#ffe3a0', lights: [[210, 172, 90], [70, 290, 40], [350, 290, 40]], fn: function (c) { // 喜びの歌：金色のコンサートホール
      gr(c, 0, 0, 420, 560, ['#f6e2b4', '#e9c47c']); arch(c, 74, 110, 272, 380); clipIn(c, function () { gr(c, 60, 100, 300, 400, ['#b98440', '#e7bd74']); for (var i = 0; i < 17; i++) { var x = 92 + i * 14, h = 250 - Math.abs(i - 8) * 13; post(c, x, 400 - h, 11, h, [226, 214, 190]); c.fillStyle = '#6b4a26'; c.beginPath(); c.ellipse(x + 5.5, 386, 3.4, 6, 0, 0, PI2); c.fill(); } }); c.strokeStyle = '#c28f3c'; c.lineWidth = 12; arch(c, 74, 110, 272, 390); c.stroke(); c.strokeStyle = '#fbe6a8'; c.lineWidth = 3; c.stroke();
      [0, 346].forEach(function (x) { [220, 320, 420].forEach(function (y) { post(c, x + 6, y - 84, 8, 90, BRASS); post(c, x + 60, y - 84, 8, 90, BRASS); c.fillStyle = '#a04a3c'; c.fillRect(x + 14, y - 70, 46, 60); A.block(c, x, y, 74, 24, 4, '#e9c98a', 'gloss'); for (var i = 0; i < 4; i++) { c.fillStyle = '#c28f3c'; c.beginPath(); c.arc(x + 11 + i * 17, y + 12, 5, 0, PI2); c.fill(); A.person(c, x + 13 + i * 16, y + 2, 34, { shirt: ['#5a6a92', '#8c4a5e', '#4e7a6a', '#84623e'][(i + y / 20) % 4 | 0], noShadow: 1 }); } A.block(c, x, y, 74, 14, 4, '#e9c98a', 'gloss'); }); });
      [0, 1, 2].forEach(function (j) { for (var i = 0; i < 12 + j * 2; i++) A.person(c, 210 + (i - 5.5 - j) * 21, 442 + j * 26, 50, { shirt: '#f4efe6', pants: '#34364a', noShadow: 1, hair: ['#5b3b24', '#2e2623', '#a8743c'][(i + j) % 3] }); post(c, 60 - j * 20, 432 + j * 26, 300 + j * 40, 10, [180, 120, 66]); }); floor(c, 500, '#cf9a5c'); chandelier(c, 210, 172, 62);
    } },
    { lacq: [34, 54, 56], glow: '#fff0c0', lights: [[210, 180, 80], [60, 300, 34], [360, 300, 34]], fn: function (c) { // メヌエット：宮殿の広間
      gr(c, 0, 0, 420, 500, ['#dcebe0', '#c3dccf']); for (var i = 0; i < 3; i++) { var x = 32 + i * 128; post(c, x - 8, 150, 116, 300, BRASS); arch(c, x, 158, 100, 286); clipIn(c, function () { if (i === 1) { gr(c, x, 150, 100, 300, ['#f4fbfa', '#cfe2e4']); pl(c, [x, 330, x + 60, 150, x + 84, 150, x, 400], 'rgba(255,255,255,.7)'); } else { A.sky(c, 420, 440, '#8fcdf0', '#f5f7e4'); A.cloud(c, x + 50, 230, 28, 0.9); [20, 80].forEach(function (d) { A.tree(c, x + d, 422, 84, 'round', d, [122, 176, 108]); }); A.fill(c, 'grass', '#a4cf82', x, 410, 100, 40); } }); c.strokeStyle = '#fff6da'; c.lineWidth = 3; arch(c, x, 158, 100, 286); c.stroke(); if (i !== 1) { c.fillStyle = '#fffaf0'; c.fillRect(x + 48, 158, 4, 286); c.fillRect(x, 260, 100, 4); c.fillRect(x, 350, 100, 4); } }
      [4, 388].forEach(function (x) { curtain(c, x - 6, 40, 130, 330, '#d98a7a', x + 2); }); A.block(c, -5, 120, 430, 18, 3, BRASS, 'metal'); A.block(c, -5, 452, 430, 20, 2, '#f4f1e2', 'matte'); floor(c, 470, '#d9ae74'); c.strokeStyle = 'rgba(110,60,20,.35)'; for (i = 0; i < 8; i++) { c.beginPath(); c.moveTo(0, 480 + i * i * 5); c.lineTo(420, 480 + i * i * 5); c.stroke(); } A.soft(c, 214, 500, 100, 12, 0.4); post(c, 140, 440, 7, 58, BRASS); post(c, 276, 440, 7, 58, BRASS); A.block(c, 126, 412, 170, 32, 5, '#c9e0d2', 'gloss'); pl(c, [130, 412, 296, 412, 276, 356, 170, 366], '#e6c27a'); pl(c, [138, 408, 284, 408, 268, 364, 174, 373], '#f4ead0'); c.fillStyle = '#fffdf6'; c.fillRect(134, 430, 110, 7); chandelier(c, 210, 186, 60);
    } },
    { lacq: [44, 34, 66], glow: '#dfe6ff', lights: [[210, 210, 100], [84, 330, 40], [336, 330, 40]], fn: function (c) { // カノン：ステンドグラスの礼拝堂
      A.fill(c, 'brick', '#e0d6c8', 0, 0, 420, 520); gr(c, 0, 0, 420, 520, ['rgba(246,240,232,.75)', 'rgba(214,204,216,.6)']); var CL = ['#e4574f', '#f2b63c', '#3f8fd8', '#45b17c', '#8f62c8', '#f08a4a'], i, j; c.fillStyle = '#8d8394'; c.beginPath(); c.arc(210, 210, 84, 0, PI2); c.fill(); for (j = 0; j < 3; j++) for (i = 0; i < 12; i++) { var a = (i + j % 2 * 0.5) / 12 * PI2, d = 26 + j * 21; A.ball(c, 210 + Math.cos(a) * d, 210 + Math.sin(a) * d, 5.5 + j * 2.4, CL[(i + j * 2) % 6], 'glass'); } A.ball(c, 210, 210, 15, '#ffe28a', 'glass'); c.strokeStyle = '#f2ebe0'; c.lineWidth = 8; c.beginPath(); c.arc(210, 210, 84, 0, PI2); c.stroke();
      [[36, 200, 62, 230], [322, 200, 62, 230], [120, 322, 50, 140], [185, 312, 50, 150], [250, 322, 50, 140]].forEach(function (w, k) { pointed(c, w[0], w[1], w[2], w[3]); c.fillStyle = '#7d7488'; c.fill(); clipIn(c, function () { for (var y = 0; y < w[3]; y += 17) for (var x = 0; x < w[2]; x += w[2] / 4) { c.fillStyle = CL[(x * 0.13 + y / 17 * 2 + k | 0) % 6]; c.globalAlpha = 0.82; c.fillRect(w[0] + x + 1, w[1] + y + 1, w[2] / 4 - 2, 15); } c.globalAlpha = 1; gr(c, w[0], w[1], w[2], w[3], ['rgba(255,255,255,.55)', 'rgba(255,255,255,.1)']); }); c.strokeStyle = '#f2ebe0'; c.lineWidth = 6; pointed(c, w[0], w[1], w[2], w[3]); c.stroke(); });
      [0, 392].forEach(function (x) { post(c, x, 90, 28, 430, [218, 208, 200]); }); floor(c, 500, '#d8ccc0', 'concrete'); [[60, 0], [360, 1], [140, 2], [280, 3]].forEach(function (p, i) { gr(c, p[0] - 22, 508, 44, 60, [A.css(A.hex(CL[i]), 0.35), A.css(A.hex(CL[i + 1]), 0)]); }); [110, 130, 290, 310].forEach(function (x, i) { post(c, x - 3, 474 + i % 2 * 6, 6, 30, [250, 244, 226]); flame(c, x, 468 + i % 2 * 6, 4); }); for (i = 0; i < 3; i++) pl(c, [150 + i * 30, 100, 176 + i * 30, 100, 260 + i * 70, 720, 190 + i * 70, 720], 'rgba(255,246,214,.16)');
    } },
    { lacq: [30, 38, 62], glow: '#fff4d0', lights: [[126, 250, 110]], fn: function (c) { // エリーゼのために：窓辺のピアノの部屋
      A.fill(c, 'plaster', '#c9d8e6', 0, 0, 420, 520); for (var i = 0; i < 14; i++) { c.fillStyle = 'rgba(255,255,255,.28)'; c.fillRect(i * 32, 0, 14, 520); } gr(c, 40, 130, 190, 270, ['#9fd6f4', '#f3f8e6']); c.save(); c.beginPath(); c.rect(40, 130, 190, 270); c.clip(); A.cloud(c, 150, 180, 34, 0.9); A.ridge(c, 420, 420, 330, 18, '#a9cfa0', 4, 80); [[70, 410, 100], [190, 416, 120]].forEach(function (t, i) { A.tree(c, t[0], t[1], t[2], 'round', i + 3, [140, 192, 112]); }); c.restore(); [[34, 124, 202, 9], [30, 396, 210, 12]].forEach(function (b) { A.block(c, b[0], b[1], b[2], b[3], 2, '#fbf7ee', 'matte'); }); [34, 131, 227].forEach(function (x) { c.fillStyle = '#fbf7ee'; c.fillRect(x, 130, 8, 270); }); c.fillRect(40, 250, 190, 6); curtain(c, 6, 44, 112, 320, '#f3e2c6', 3); curtain(c, 222, 44, 112, 320, '#f3e2c6', 5); post(c, 0, 104, 276, 9, BRASS);
      A.block(c, 306, 160, 84, 104, 3, BRASS, 'metal'); gr(c, 316, 170, 64, 84, ['#b9d4c4', '#e9c9a4']); A.ridge(c, 0, 0, 0, 0, '#ffffff', 1); c.fillStyle = '#7fa98a'; c.beginPath(); c.ellipse(348, 246, 32, 14, 0, Math.PI, 0); c.fill(); floor(c, 500, '#c08a58'); A.soft(c, 280, 540, 170, 24, 0.45); [206, 300, 384].forEach(function (x) { post(c, x, 470, 11, 68, [74, 48, 40]); }); c.fillStyle = '#3c2a2c'; c.beginPath(); c.moveTo(176, 436); c.lineTo(176, 474); c.lineTo(420, 474); c.lineTo(420, 416); c.quadraticCurveTo(330, 440, 290, 432); c.closePath(); c.fill(); pl(c, [200, 434, 420, 420, 420, 300, 300, 330], '#6b4538'); pl(c, [214, 430, 420, 416, 420, 318, 306, 342], '#8d5e48'); gr(c, 176, 436, 244, 10, ['#a87a62', '#4a3232']); c.fillStyle = '#fffdf6'; c.fillRect(162, 452, 60, 9); c.fillStyle = '#2a2020'; for (i = 0; i < 9; i++) c.fillRect(165 + i * 6.4, 452, 2.6, 5); A.block(c, 336, 392, 24, 32, 6, '#8fc0dc', 'gloss'); [[340, 380], [352, 372], [362, 384], [346, 366], [334, 370]].forEach(function (p, i) { A.bush(c, p[0], p[1] + 8, 12, i, [130, 180, 110]); A.ball(c, p[0], p[1], 7, i % 2 ? '#f4a9b8' : '#fff0f0', 'matte'); }); pl(c, [40, 500, 130, 500, 230, 720, 60, 720], 'rgba(255,250,220,.3)');
    } },
    { lacq: [36, 32, 62], glow: '#e4dcff', lights: [[236, 230, 150], [96, 300, 60]], fn: function (c) { // 運命：嵐の岬と、雲のすき間の光
      A.sky(c, 420, 480, '#5b6aa6', '#f2c9a8', [236, 260, 20], '#fff0c4'); [[60, 150, 80], [190, 130, 90], [330, 160, 84], [30, 240, 60], [400, 250, 56], [130, 214, 50]].forEach(function (p) { A.cloud(c, p[0], p[1], p[2], 0.85, 'dark'); }); for (var i = 0; i < 5; i++) pl(c, [214 + i * 10, 200, 222 + i * 10, 200, 210 + i * 66 - 60, 440, 160 + i * 66 - 60, 440], 'rgba(255,236,190,.2)'); c.strokeStyle = 'rgba(210,205,255,.5)'; c.lineWidth = 7; c.lineJoin = 'round'; for (i = 0; i < 2; i++) { c.beginPath(); c.moveTo(108, 176); c.lineTo(84, 236); c.lineTo(104, 246); c.lineTo(74, 330); c.moveTo(98, 250); c.lineTo(124, 296); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 2.6; }
      A.fill(c, 'water', '#6f8fb8', 0, 420, 420, 300); gr(c, 0, 420, 420, 120, ['rgba(255,226,190,.7)', 'rgba(255,226,190,0)']); pl(c, [250, 470, 270, 390, 300, 360, 420, 344, 420, 560, 300, 540], '#6a5f78'); c.save(); c.beginPath(); c.moveTo(262, 470); c.lineTo(276, 396); c.lineTo(304, 364); c.lineTo(420, 350); c.lineTo(420, 560); c.closePath(); c.clip(); A.fill(c, 'rock', '#9a8c98', 250, 340, 170, 230); c.restore(); [[318, 290, 26, 80], [350, 260, 30, 104], [388, 284, 26, 80]].forEach(function (t) { post(c, t[0], t[1], t[2], t[3], [168, 156, 176]); pl(c, [t[0] - 4, t[1], t[0] + t[2] / 2, t[1] - 32, t[0] + t[2] + 4, t[1]], '#6d5a8c'); c.fillStyle = '#ffd98a'; c.fillRect(t[0] + t[2] / 2 - 3, t[1] + 18, 6, 11); }); c.lineCap = 'round'; for (var k = 0; k < 7; k++) { c.strokeStyle = 'rgba(255,255,255,' + (0.35 + k * 0.05) + ')'; c.lineWidth = 2 + k * 0.7; c.beginPath(); for (i = 0; i < 6; i++) { var x = i * 84 - 40 + k * 23 % 60, y = 450 + k * k * 5; c.moveTo(x, y); c.quadraticCurveTo(x + 22, y - 12 - k, x + 46, y); } c.stroke(); }
    } },
    { lacq: [28, 44, 76], glow: '#dfeaff', lights: [[292, 190, 110]], fn: function (c) { // 白鳥の湖：月夜の湖
      A.sky(c, 420, 420, '#3f5fa8', '#bcd0ee', [292, 190, 30], '#f6f3d8'); var r = A.rng(4), i; c.fillStyle = '#fff'; for (i = 0; i < 46; i++) { c.globalAlpha = 0.3 + r() * 0.7; c.beginPath(); c.arc(r() * 420, 90 + r() * 210, 0.7 + r() * 1.1, 0, PI2); c.fill(); } c.globalAlpha = 1; A.cloud(c, 90, 230, 40, 0.35); A.cloud(c, 360, 260, 34, 0.35); A.ridge(c, 420, 420, 330, 46, '#7f98c8', 7, 100); A.ridge(c, 420, 420, 372, 22, '#6a86b4', 3, 60); for (i = 0; i < 16; i++) if (i < 6 || i > 10) A.tree(c, i * 28, 408 + i % 3 * 4, 66 + i * 11 % 30, 'pine', i + 1, [70, 106, 138]); A.fill(c, 'water', '#7c9fd4', 0, 404, 420, 316); gr(c, 0, 404, 420, 130, ['rgba(230,240,255,.65)', 'rgba(230,240,255,0)']); for (i = 0; i < 22; i++) { var y = 410 + i * 12, w = 18 + i * 2.4 + r() * 16; c.fillStyle = 'rgba(255,250,220,' + (0.6 - i * 0.02) + ')'; c.beginPath(); c.ellipse(292 + (r() - 0.5) * 18, y, w, 2, 0, 0, PI2); c.fill(); }
      swan(c, 120, 440, 1.5, 1); swan(c, 212, 424, 0.95, 1); swan(c, 330, 452, 1.7, -1); swan(c, 60, 494, 1.9, 1); for (i = 0; i < 9; i++) { var X = i < 5 ? i * 13 : 368 + (i - 5) * 14, h = 70 + r() * 50; c.strokeStyle = '#4d7a86'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(X, 590); c.quadraticCurveTo(X + 3, 560, X + 8 * (r() - 0.3), 590 - h); c.stroke(); c.strokeStyle = '#a9835e'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(X + 3, 592 - h); c.lineTo(X + 3, 608 - h); c.stroke(); }
    } },
    { lacq: [44, 30, 58], glow: '#ffb65c', lights: [[64, 262, 70], [356, 262, 70], [210, 300, 80]], fn: function (c) { // 山の魔王の宮殿：水晶の洞くつ
      A.fill(c, 'rock', '#a48ea6', 0, 0, 420, 560); gr(c, 0, 0, 420, 560, ['rgba(80,60,120,.35)', 'rgba(255,190,130,.3)']); var i, r = A.rng(8); pointed(c, 104, 130, 212, 380); clipIn(c, function () { gr(c, 100, 120, 220, 400, ['#6f5fa8', '#ffcf94']); for (var i = 0; i < 7; i++) { pointed(c, 116 + i * 6, 170 + i * 16, 188 - i * 12, 400); c.fillStyle = i % 2 ? 'rgba(255,220,170,.16)' : 'rgba(70,50,110,.18)'; c.fill(); } }); c.strokeStyle = '#c3b0be'; c.lineWidth = 14; pointed(c, 104, 130, 212, 390); c.stroke(); c.strokeStyle = 'rgba(80,60,90,.5)'; c.lineWidth = 2; c.stroke(); for (i = 0; i < 11; i++) { var x = i * 42, h = 46 + r() * 60; pl(c, [x - 18, 90, x + 20, 90, x + 2, 100 + h], '#8d7896'); pl(c, [x - 18, 90, x, 90, x + 2, 100 + h], '#b6a2ba'); }
      A.block(c, 164, 322, 92, 150, 12, '#8a6fa0', 'gloss'); pl(c, [164, 330, 172, 270, 190, 318, 210, 256, 230, 318, 248, 270, 256, 330], '#e8bc5c'); [[172, 272], [210, 258], [248, 272]].forEach(function (p) { A.ball(c, p[0], p[1], 7, '#58d0c8', 'gloss'); }); A.block(c, 180, 356, 60, 84, 8, '#c0566a', 'gloss'); A.block(c, 152, 436, 116, 40, 6, '#8a6fa0', 'gloss');
      [[14, 480, 1], [54, 500, 0.7], [366, 496, 0.8], [406, 480, 1.1], [120, 500, 0.5], [306, 502, 0.5]].forEach(function (p, k) { var b = A.hex(['#5fc8e0', '#c78ae8', '#6fdcb4'][k % 3]); [[-14, 60, -0.3], [10, 78, 0.12], [22, 48, 0.4]].forEach(function (q) { c.save(); c.translate(p[0] + q[0] * p[2], p[1]); c.rotate(q[2]); c.scale(p[2], p[2]); pl(c, [-9, 0, -9, -q[1], 0, -q[1] - 16, 9, -q[1], 9, 0], A.css(b)); pl(c, [-9, 0, -9, -q[1], 0, -q[1] - 16, 0, 0], A.css(A.mix(b, WHITE, 0.55))); pl(c, [3, 0, 3, -q[1] - 10, 9, -q[1], 9, 0], A.css(A.mul(b, 0.72))); c.restore(); }); }); [64, 356].forEach(function (x) { post(c, x - 4, 272, 8, 60, [120, 84, 60]); A.block(c, x - 13, 268, 26, 12, 3, BRASS, 'metal'); flame(c, x, 258, 14); }); A.fill(c, 'cobble', '#a692a4', 0, 500, 420, 220); gr(c, 0, 500, 420, 100, ['rgba(255,196,130,.5)', 'rgba(255,196,130,0)']);
    } },
    { lacq: [22, 52, 66], glow: '#fff0c0', lights: [[92, 236, 44], [210, 220, 50], [328, 236, 44]], fn: function (c) { // トルコ行進曲：タイルの回廊とドームの街
      A.sky(c, 420, 480, '#64b6e8', '#fbeed2', [330, 192, 14]); A.cloud(c, 90, 180, 34, 0.85); [[210, 400, 78], [110, 410, 46], [310, 410, 46]].forEach(function (d) { gr(c, d[0] - d[2], d[1], d[2] * 2, 90, ['#f0e2c8', '#d9c4a2']); c.beginPath(); c.arc(d[0], d[1], d[2] * 0.92, Math.PI, 0); c.closePath(); clipIn(c, function () { gr(c, d[0] - d[2], 300, d[2] * 2, 110, ['#9fd0dc', '#4f9fb8', '#3b7f9c'], 1); }); post(c, d[0] - 1.5, d[1] - d[2] - 14, 3, 22, BRASS); A.ball(c, d[0], d[1] - d[2] * 0.92 - 4, 4, BRASS, 'metal'); for (var i = -2; i < 3; i++) { arch(c, d[0] + i * d[2] * 0.36 - 5, d[1] + 14, 10, 24); c.fillStyle = '#7a94a4'; c.fill(); } }); [44, 160, 262, 378].forEach(function (x) { post(c, x - 6, 262, 12, 200, [240, 228, 206]); A.block(c, x - 10, 316, 20, 8, 2, '#e4d2b0', 'matte'); pl(c, [x - 8, 262, x, 216, x + 8, 262], '#4a8ca6'); }); [[30, 470, 60], [100, 474, 50], [330, 472, 60], [392, 474, 60]].forEach(function (t, i) { A.tree(c, t[0], t[1], t[2], 'round', i + 2, [110, 164, 96]); });
      gr(c, 0, 474, 420, 40, ['#d8c39c', '#e6d3ae']); c.save(); c.beginPath(); c.rect(0, 90, 420, 410); for (var i = 0; i < 3; i++) { var x = 16 + i * 134, w = 120; c.moveTo(x, 500); c.lineTo(x + w, 500); c.lineTo(x + w, 230); c.quadraticCurveTo(x + w, 180, x + w / 2, 146); c.quadraticCurveTo(x, 180, x, 230); c.closePath(); } c.clip('evenodd'); A.fill(c, 'plaster', '#f3e6cf', 0, 90, 420, 410); for (var y = 0; y < 5; y++) for (i = 0; i < 27; i++) { var X = i * 16 + y % 2 * 8, Y = 104 + y * 16; pl(c, [X, Y - 7, X + 7, Y, X, Y + 7, X - 7, Y], ['#3f94b0', '#e0a24a', '#3f94b0', '#c4604e'][(i + y) % 4]); } c.restore(); [8, 143, 277, 411].forEach(function (x) { post(c, x - 8, 232, 16, 256, [236, 222, 198]); A.block(c, x - 13, 222, 26, 14, 3, BRASS, 'metal'); A.block(c, x - 13, 482, 26, 14, 3, BRASS, 'metal'); }); [[76, 236, '#e0604e'], [210, 220, '#f0b03c'], [344, 236, '#4fa8c4']].forEach(function (p) { c.fillStyle = '#a87c34'; c.fillRect(p[0] - 0.8, 150, 1.6, p[1] - 160); A.ball(c, p[0], p[1], 13, p[2], 'glass'); A.block(c, p[0] - 6, p[1] - 17, 12, 7, 2, BRASS, 'metal'); }); floor(c, 494, '#d9a07a', 'concrete');
    } },
    { lacq: [74, 22, 40], glow: '#ffe6a0', lights: [[210, 250, 130], [60, 470, 50], [360, 470, 50]], fn: function (c) { // 天国と地獄：パリの劇場の舞台
      gr(c, 0, 0, 420, 520, ['#f7a86a', '#ffe0a8']); for (var i = 0; i < 16; i++) { var a = Math.PI + i / 16 * Math.PI; if (i % 2) pl(c, [210, 470, 210 + Math.cos(a) * 520, 470 + Math.sin(a) * 520, 210 + Math.cos(a + 0.2) * 520, 470 + Math.sin(a + 0.2) * 520], 'rgba(255,246,206,.5)'); } A.skyline(c, 420, 440, 120, '#d98a78', 5); c.strokeStyle = '#a0586a'; c.lineCap = 'round'; c.save(); c.translate(262, 352); c.fillStyle = '#b5525e'; pl(c, [-22, 90, -13, 0, 13, 0, 22, 90], '#b5525e'); pl(c, [-16, 0, 0, -20, 16, 0], '#8c3a52'); c.lineWidth = 3; for (i = 0; i < 4; i++) { c.rotate(Math.PI / 2); c.fillStyle = 'rgba(255,250,230,.85)'; c.fillRect(2, 8, 12, 44); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 56); c.stroke(); } c.restore();
      for (i = 0; i < 6; i++) { var x = 78 + i * 53, y = 494, b = A.hex(['#e8506a', '#3f9fd0', '#f0b03c', '#48b088', '#a06ad0', '#f07a4a'][i]); A.person(c, x, y, 92, { shirt: A.css2('#ffffff', 0.98), pants: '#2f2a3c', hair: ['#5b3b24', '#c8863c', '#2e2623'][i % 3], arms: 'up', noShadow: 1 }); c.strokeStyle = '#2f2a3c'; c.lineWidth = 8; c.beginPath(); c.moveTo(x + 4, y - 40); c.lineTo(x + 28, y - 62); c.stroke(); for (var j = 3; j >= 0; j--) { c.fillStyle = j % 2 ? '#fffaf0' : A.css(A.mul(b, 1.05 - j * 0.1)); c.beginPath(); c.moveTo(x - 8, y - 56); c.quadraticCurveTo(x - 24 - j * 3, y - 36, x - 26 - j * 3, y - 18 + j * 5); for (var k = 0; k < 7; k++) { var X = x - 26 - j * 3 + (k + 0.5) * (52 + j * 6) / 7; c.arc(X, y - 18 + j * 5, (52 + j * 6) / 14, Math.PI, 0, true); } c.quadraticCurveTo(x + 24 + j * 3, y - 36, x + 8, y - 56); c.closePath(); c.fill(); } }
      curtain(c, -4, 60, 90, 430, '#c22f44', 2); curtain(c, 364, 60, 90, 430, '#c22f44', 6); for (i = 0; i < 5; i++) { var X = i * 84; c.beginPath(); c.moveTo(X, 90); c.lineTo(X + 84, 90); c.lineTo(X + 84, 132); c.quadraticCurveTo(X + 42, 202, X, 132); c.closePath(); clipIn(c, function () { curtain(c, X, 84, 90, 110, '#d23a4c', i + 9); }); c.strokeStyle = '#f0c25a'; c.lineWidth = 5; c.beginPath(); c.moveTo(X, 132); c.quadraticCurveTo(X + 42, 202, X + 84, 132); c.stroke(); A.ball(c, X, 136, 7, BRASS, 'metal'); } floor(c, 494, '#d99a5c'); A.block(c, -5, 498, 430, 14, 3, BRASS, 'metal'); for (i = 0; i < 14; i++) { A.ball(c, 15 + i * 30, 500, 6, '#fff4c4', 'gloss'); A.glow(c, 15 + i * 30, 498, 18, '#ffdf80', 0.8); }
    } }];
  var UP = [90, 60, 60, 40, 40, 110, 80, 120, 50, 0]; // 景色の見どころがレーンの上の方（ノーツが小さく見える遠い所）に来るように、舞台を上へずらす
  // 舞台＋レーン＋線＋鍵盤を1枚に焼きこむ（曲の間は動かさない）
  function stageArt(n, lanes) {
    return A.layer(460, 760, function (c) {
      c.translate(20, 20); var S = SC[(n - 1) % 10], L = S.lacq, lw = 380 / lanes, H = E.H, T0 = E.HUD_H, i, x; c.save(); c.translate(0, -UP[(n - 1) % 10]); S.fn(c); c.restore();
      if (UP[(n - 1) % 10]) c.drawImage(c.canvas, 0, (740 - UP[(n - 1) % 10] - 8) * 2, 920, 12, -20, 720 - UP[(n - 1) % 10] - 8, 460, UP[(n - 1) % 10] + 40); // 上げた分の床を下へのばす
      // レーンの中の景色はぼかして、うるしのガラスごしに見せる：上はうっすら舞台が見え、下へ行くほど深い色の無地になる。ノーツの後ろに模様を置かない
      var V = A.canvas(95, 120), v = V.getContext('2d'); v.imageSmoothingQuality = 'high'; v.drawImage(c.canvas, 80, 200, 760, 960, 0, 0, 95, 120); c.drawImage(V, 0, 0, 95, 120, 20, 80, 380, 480);
      gr(c, 20, 80, 380, 500, [A.css(A.mul(L, 1.5), 0.4), A.css(A.mul(L, 1.45), 0.5), A.css(A.mul(L, 1.35), 0.68), A.css(A.mul(L, 1.25), 0.86), A.css(A.mul(L, 1.15), 0.95), A.css(A.mul(L, 1.05), 0.98), A.css(A.mul(L, 0.95), 1), A.css(A.mul(L, 0.85), 1)]);
      for (i = 0; i < lanes; i++) if (i % 2 === 0) { c.fillStyle = 'rgba(255,255,255,.035)'; c.fillRect(20 + lw * i, 80, lw, 500); }
      gr(c, 20, H - 142, 380, 142, [A.css(A.mul(L, 0.7)), A.css(A.mul(L, 1.2))]);
      // しんちゅうのレール
      for (i = 0; i <= lanes; i++) { x = 20 + lw * i; if (i && i < lanes) { c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(x - 1.5, 80, 3, 500); c.fillStyle = 'rgba(236,204,140,.42)'; c.fillRect(x - 0.6, 80, 1.2, 500); } else { c.fillStyle = 'rgba(0,0,0,.32)'; c.fillRect(x - 0.5, 80, 7, 510); post(c, x - 3.5, 80, 7, 510, BRASS); } } // 間の線は細く控えめに
      // たたく線：黒いみぞの中の白い線と、くっきりした輪
      gr(c, 20, HIT_Y - 30, 380, 60, ['rgba(255,255,255,0)', 'rgba(255,255,255,.2)', 'rgba(255,255,255,0)']); c.fillStyle = 'rgba(8,6,20,.85)'; c.fillRect(20, HIT_Y - 5, 380, 10);
      for (i = 0; i < lanes; i++) { x = 20 + lw * (i + 0.5); c.fillStyle = A.css(A.mul(L, 0.42), 0.92); c.beginPath(); c.arc(x, HIT_Y, 26, 0, PI2); c.fill(); c.strokeStyle = '#0a0818'; c.lineWidth = 7; c.beginPath(); c.arc(x, HIT_Y, 24, 0, PI2); c.stroke(); c.strokeStyle = A.css(A.mix(BRASS, WHITE, 0.72)); c.lineWidth = 3.4; c.stroke(); }
      c.fillStyle = '#ffffff'; c.fillRect(20, HIT_Y - 2, 380, 4);
      // 象牙の鍵盤（レーンごとの押す場所）
      c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(16, 580, 388, 66); for (i = 0; i < lanes; i++) { x = 20 + lw * i; c.fillStyle = '#b9ab92'; E.rr(c, x + 2, 582, lw - 4, 62, 5); c.fill(); var g = c.createLinearGradient(0, 582, 0, 640); g.addColorStop(0, '#d9d1c2'); g.addColorStop(0.2, '#fffdf6'); g.addColorStop(1, '#ece4d2'); c.fillStyle = g; E.rr(c, x + 3, 582, lw - 6, 56, 5); c.fill(); c.fillStyle = 'rgba(255,255,255,.9)'; c.fillRect(x + 6, 592, 3, 40); }
      gr(c, 20, 580, 380, 10, ['rgba(20,10,20,.5)', 'rgba(20,10,20,0)']); post(c, 14, 574, 392, 7, BRASS);
      // 曲名の板
      A.block(c, 40, H - 60, 340, 32, 8, A.mul(BRASS, 0.8), 'metal'); c.fillStyle = A.css(A.mul(L, 0.55)); E.rr(c, 45, H - 55, 330, 22, 5); c.fill(); gr(c, 48, H - 54, 324, 8, ['rgba(255,255,255,.2)', 'rgba(255,255,255,0)']);
    });
  }
  // ノーツ：つやのある宝石の棒。高さ20・幅は今までと同じ
  function noteArt(w, col, kind) {
    return A.spr('beatnote' + Math.round(w) + kind + col, w + 28, 48, function (c) {
      var b = A.hex(col), g = c.createLinearGradient(0, -10, 0, 10), i, k; for (i = 0; i < 6; i++) { c.fillStyle = A.css(b, 0.09); k = 12 - i * 2; E.rr(c, -w / 2 - k, -10 - k, w + k * 2, 20 + k * 2, 10 + k); c.fill(); }
      c.fillStyle = 'rgba(6,3,18,.9)'; E.rr(c, -w / 2 - 3, -13, w + 6, 27, 13); c.fill(); c.fillStyle = '#ffffff'; E.rr(c, -w / 2 - 1.5, -11.5, w + 3, 23.5, 11.7); c.fill(); // 暗いふち＋白いふち
      c.fillStyle = A.css(A.mul(b, 0.72)); E.rr(c, -w / 2 + 0.5, -9.5, w - 1, 19.5, 9.7); c.fill();
      g.addColorStop(0, A.css(A.mix(b, WHITE, 0.45))); g.addColorStop(0.4, A.css(A.mix(b, WHITE, 0.08))); g.addColorStop(1, A.css(b)); c.fillStyle = g; E.rr(c, -w / 2 + 0.5, -9.5, w - 1, 17, 8.5); c.fill();
      c.fillStyle = 'rgba(255,255,255,.6)'; E.rr(c, -w * 0.38, -7.4, w * 0.76, 3, 1.5); c.fill(); // 上のつや
      if (kind === 'n') { [-1, 1].forEach(function (d) { pl(c, [d * w * 0.4, 1, d * w * 0.33, -3, d * w * 0.26, 1, d * w * 0.33, 5], A.css(A.mul(b, 0.55), 0.5)); }); }
      else { c.save(); c.scale(1.05, 1); [kind === 'd' ? -w * 0.22 : 0, kind === 'd' ? w * 0.22 : 0].forEach(function (x) { pl(c, [x - 10, -1, x, -8, x + 10, -1, x, 7], '#ffffff'); pl(c, [x - 7, -1, x, -6, x + 7, -1, x, 5], A.css(A.mul(b, 0.72))); }); c.restore(); } // 同時押し＝ひし形2つ、長押し＝ひし形1つ
    });
  }
  // 長押しの帯：光るリボン（たてに引きのばして使う）
  function ribbonArt(on) { return A.spr('beatrib' + on, 40, 8, function (c) { c.fillStyle = 'rgba(4,30,30,.75)'; c.fillRect(-20, -4, 40, 8); gr(c, -18, -4, 36, 8, on ? ['#d8fff0', '#5df0bd', '#eafff8', '#5df0bd', '#d8fff0'] : ['#a6f7dc', '#23a67d', '#8ff2d0', '#23a67d', '#a6f7dc'], 1); }, 1); }
  var beam = null; // レーンの光（グラデーションは1回だけ作って使い回す）
  function beamFill(c) { if (!beam) { beam = c.createLinearGradient(0, E.HUD_H, 0, HIT_Y); beam.addColorStop(0, 'rgba(150,255,215,0)'); beam.addColorStop(0.5, 'rgba(150,255,215,.17)'); beam.addColorStop(1, 'rgba(190,255,230,.5)'); } return beam; }
  var LANE_COL = ['#ee4bee', '#ff4f8f', '#ff8a3c', '#e8f03c'];

  E.run({
    id: 'beat', emoji: '🥁', STAGES: 10, look: { add: true },
    name: { ja: 'ビートタップ', en: 'Beat Tap' },
    howto: { ja: '流れてくるノーツが光る線に重なった瞬間に、そのレーンをタップ！（パソコンは D・F・J・K キー）<br>ノーツは名曲のメロディー。叩くとその音が鳴ります。コンボが続くと伴奏の楽器が増えていく！<br>途中から「長押し」と「同時押し」も登場。曲を最後まで演奏しきるとクリア。ミスが続いてゲージが0になると終わり。', en: 'Tap a lane the moment its note hits the glowing line! (Keys: D F J K on a computer)<br>The notes are the melody of a famous classic — each tap plays it. Keep your combo and more instruments join in!<br>Hold notes and double notes join later. Play the whole piece to clear. Too many misses empty your gauge and it\'s over.' },
    tapStart: true,
    newItems: function (E) {
      var out = [], k = E.stage, icon = function (col) { return function (c, x, y) { A.stamp(c, A.spr('beaticon' + col, 32, 32, function (c) { [[1.2, 1.6, A.css2(col, 0.45)], [0, 0, A.css2(col, 0.85)]].forEach(function (q) { c.fillStyle = q[2]; c.beginPath(); c.ellipse(-5 + q[0], 6 + q[1], 5.6, 4.4, -0.4, 0, 6.283); c.ellipse(7 + q[0], 4 + q[1], 5.6, 4.4, -0.4, 0, 6.283); c.fill(); c.fillRect(-1.6 + q[0], -10 + q[1], 2.4, 16); c.fillRect(10.4 + q[0], -12 + q[1], 2.4, 16); pl(c, [-1.6 + q[0], -11 + q[1], 12.8 + q[0], -13 + q[1], 12.8 + q[0], -7 + q[1], -1.6 + q[0], -5 + q[1]], q[2]); }); c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.ellipse(-7, 4.6, 2, 1.3, -0.5, 0, 6.283); c.ellipse(5, 2.6, 2, 1.3, -0.5, 0, 6.283); c.fill(); }), x, y); }; };
      var holdIcon = function (c, x, y) { c.drawImage(ribbonArt(1), x - 5, y - 15, 10, 23); A.stamp(c, noteArt(68, '#3fe0aa', 'h'), x, y + 8, 0.42); };
      var dblIcon = function (c, x, y) { c.fillStyle = '#b98a1a'; c.fillRect(x - 6, y - 1, 12, 2); [-8.5, 8.5].forEach(function (d) { A.stamp(c, noteArt(68, '#ffc928', 'd'), x + d, y, 0.19); }); };
      if (k === 1) out.push({ text: T({ ja: 'コンボが続くと楽器が増える！', en: 'Keep combos to add instruments!' }), icon: icon('#7ef0c6') });
      if (k === 3) out.push({ text: T({ ja: '長押しノーツ：終わりまで押し続けよう', en: 'Hold notes: keep pressing to the end' }), icon: holdIcon });
      if (k === 4) out.push({ text: T({ ja: '同時押しノーツ：2つ一緒にタップ', en: 'Double notes: tap both together' }), icon: dblIcon });
      if (k === 6) out.push({ text: T({ ja: '4レーンに増える！', en: 'Now with 4 lanes!' }), icon: icon('#ff8ad8') });
      if (k === 8) out.push({ text: T({ ja: 'バンド風の演奏に', en: 'The band kicks in' }), icon: icon('#ffa94d') });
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
      var w = 96, v = w * Math.max(0, this.gauge) / 100, ok = this.gauge > 30; c.fillStyle = 'rgba(6,12,26,.6)'; E.rr(c, x - w - 2, y - 8, w + 4, 16, 6); c.fill(); c.fillStyle = 'rgba(255,255,255,.2)'; c.fillRect(x - w, y - 6, w, 12);
      c.fillStyle = ok ? '#2fc795' : '#e8443f'; c.fillRect(x - w, y - 6, v, 12); c.fillStyle = ok ? '#8ff5d2' : '#ff9a90'; c.fillRect(x - w, y - 6, v, 5); c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(x - w, y - 5, v, 1.6);
    },
    // 伴奏の楽器を1拍ぶん鳴らす（lv：鳴らす楽器の数）
    playBeat: function (ac, when, ev, lv, dest) {
      var s = this, on = s.layers.slice(0, lv), k = E.stage, root = 36 + ev.ch.root, third = ev.ch.minor ? 3 : 4, bt = s.beat, band = k === 8, orch = k >= 9;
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
      if (s.gauge <= 0) { s.gauge = 0; return E.die({ x: E.W / 2, y: HIT_Y, color: '#ff6b6b', soft: true }); } // 曲が止まって、しぼんで消える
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
      var s = this, k = E.stage || 1, lanes = s.notes ? s.lanes : 3, key = k + '_' + lanes, S = SC[k - 1], i;
      if (s._bgK !== key) { s._bg = null; s._bg = stageArt(k, lanes); s._bgK = key; }
      A.put(c, s._bg, -20, -20); if (!s.notes) return;
      var pu = Math.max(0, s.pulse), lvR = E.state === 'intro' ? 1 : s.level / Math.max(1, s.layers.length), lvN = E.state === 'intro' ? s.layers.length : s.level;
      // 拍に合わせて舞台の灯りと線のまわりが明るくなる
      if (pu > 0) { for (i = 0; i < S.lights.length; i++) A.glow(c, S.lights[i][0], S.lights[i][1] - UP[k - 1], S.lights[i][2], S.glow, (0.12 + 0.2 * lvR) * pu); A.glow(c, E.W / 2, HIT_Y, 130 + 70 * (1 - pu), S.glow, (0.1 + 0.22 * lvR) * pu); }
      c.strokeStyle = S.glow; c.lineWidth = 2; for (var q = 0; q < lvN; q++) { c.globalAlpha = 0.07 + 0.1 * pu; c.beginPath(); c.arc(E.W / 2, HIT_Y, 60 + q * 50 + pu * 10, Math.PI, 0); c.stroke(); } c.globalAlpha = 1;
      var lw = s.laneW(E), yOf = function (t) { return HIT_Y - (t - s.time) * SPEED; }, x, nw = lw * 0.76;
      for (i = 0; i < s.lanes; i++) if (s.laneFlash[i] > 0) { x = 20 + lw * i; var f = Math.min(1, s.laneFlash[i]); c.globalAlpha = f; c.fillStyle = beamFill(c); c.fillRect(x + 2, E.HUD_H, lw - 4, HIT_Y - E.HUD_H); c.globalAlpha = 0.75 * f; c.fillStyle = '#6fe8bd'; c.fillRect(x + 4, 583, lw - 8, 54); c.globalAlpha = f; c.strokeStyle = '#a9ffdf'; c.lineWidth = 4; c.beginPath(); c.arc(s.laneX(E, i), HIT_Y, 24, 0, 6.283); c.stroke(); c.globalAlpha = 1; }
      if (pu > 0) { c.globalAlpha = 0.7 * pu; c.fillStyle = '#fff6d8'; c.fillRect(20, HIT_Y - 4, E.W - 40, 8); c.globalAlpha = 1; }
      if (s.combo >= 5 && E.state === 'play') E.outlined(c, s.combo + ' COMBO', E.W / 2, 220, 26 + Math.min(14, s.combo / 5), '#fff'); // ノーツをかくさないよう、ノーツより先に描く
      if (E.state === 'play' || E.state === 'dying') {
        // 長押しの帯
        s.notes.forEach(function (n) {
          if (!n.end || n.held || n.broken) return;
          var holding = s.holding[n.lane] && s.holding[n.lane].n === n; if (n.done && !holding) return;
          var y1 = holding ? HIT_Y : yOf(n.t), y2 = Math.max(E.HUD_H, yOf(n.end)); if (y2 > E.H || y1 < E.HUD_H) return;
          var x = s.laneX(E, n.lane), rw = lw * 0.36; c.globalAlpha = holding ? 1 : 0.88; c.drawImage(ribbonArt(holding ? 1 : 0), x - rw / 2, y2, rw, y1 - y2); c.globalAlpha = 1;
          c.fillStyle = '#06302a'; c.fillRect(x - lw * 0.3 - 2, y2 - 6, lw * 0.6 + 4, 12); c.fillStyle = '#4fe3b2'; c.fillRect(x - lw * 0.3, y2 - 4, lw * 0.6, 8); c.fillStyle = '#d8fff0'; c.fillRect(x - lw * 0.3, y2 - 4, lw * 0.6, 3);
          if (holding) A.glow(c, x, HIT_Y, 46 + 6 * Math.sin(E.t * 30), '#7ef0c6', 0.95);
        });
        // 同時押しをつなぐ棒
        for (i = 0; i < s.notes.length - 1; i++) { var a = s.notes[i], b2 = s.notes[i + 1]; if (a.dbl && b2.dbl && a.t === b2.t && !a.done && !b2.done) { var yy = yOf(a.t); if (yy > E.HUD_H && yy < E.H) { var xa = Math.min(s.laneX(E, a.lane), s.laneX(E, b2.lane)), xw = Math.abs(s.laneX(E, a.lane) - s.laneX(E, b2.lane)); c.fillStyle = 'rgba(30,16,0,.8)'; c.fillRect(xa, yy - 4.5, xw, 9); c.fillStyle = '#ffc928'; c.fillRect(xa, yy - 2.5, xw, 5); c.fillStyle = '#fff3b8'; c.fillRect(xa, yy - 2, xw, 1.6); } } }
        s.notes.forEach(function (n) {
          if (n.done) return; var y = yOf(n.t); if (y < E.HUD_H - 20 || y > E.H + 20) return;
          A.stamp(c, n.dbl ? noteArt(nw, '#ffc928', 'd') : n.end ? noteArt(nw, '#3fe0aa', 'h') : noteArt(nw, LANE_COL[n.lane], 'n'), s.laneX(E, n.lane), y);
        });
      }
      if (E.state !== 'title') {
        if (s.lanes === 4) ['D', 'F', 'J', 'K'].forEach(function (t, i) { E.label(c, t, s.laneX(E, i), HIT_Y + 70, 16, 'rgba(70,54,44,.62)', 'center', 900); });
        E.outlined(c, '♪ ' + T(s.song.t), E.W / 2, E.H - 44, 13, '#fff4d6');
        var nl = s.layers.length; for (i = 0; i < nl; i++) { x = E.W / 2 - nl * 9 + i * 18; c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(x - 1.5, E.H - 23.5, 17, 8); c.fillStyle = i < lvN ? '#7ef0c6' : 'rgba(255,255,255,.24)'; c.fillRect(x, E.H - 22, 14, 5); }
      }
      if (E.state === 'intro' && s.pv) { c.globalAlpha = 0.6 + 0.4 * Math.max(0, s.pulse); E.outlined(c, T({ ja: '♪ 試聴中', en: '♪ Preview' }), E.W / 2, 190, 16, '#ffd166'); c.globalAlpha = 1; }
      if (s.judge) { c.globalAlpha = Math.min(1, s.judge.t * 3); E.outlined(c, s.judge.text, s.judge.x, HIT_Y - 60 - (0.5 - s.judge.t) * 40, 20, s.judge.c); c.globalAlpha = 1; }
      if (E.state === 'play' && s.time < 0) E.outlined(c, s.time < -0.9 ? T({ ja: 'ノーツが線に重なったらタップ', en: 'Tap as notes cross the line' }) : 'READY…', E.W / 2, 300, 20, '#fff');
    }
  });
})();
