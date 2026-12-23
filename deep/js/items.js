/* 品物を作る・名前・強さの計算・持ち物の出し入れ・合成・使う物。
   持ち物は D.S.bag（20個まで）、着けている物は D.S.eq、倉庫は D.S.st。どの品物も1か所にしか入らない。 */
(function () {
  'use strict';
  var D = window.D, uid = 0; D.BAG = 20;
  D.newId = function () { return Date.now().toString(36) + (uid++).toString(36) + Math.floor(Math.random() * 1296).toString(36); };

  /* ---- 装備を作る ---- */
  D.rarity = function (il, luck, min) { var r = Math.random() / (1 + (luck || 0)), v = r < 0.016 + 0.008 * il ? 3 : r < 0.12 + 0.035 * il ? 2 : r < 0.55 + 0.05 * il ? 1 : 0; return Math.max(min || 0, v); };
  function kind(slot) { return slot.charAt(0); } D.kind = kind;
  function roll(a, il) { var T = D.AF[a], v = K.rnd(T.v[0], T.v[1]) * (T.il ? 1 + T.il * (il - 1) : 1); return { i: a, v: Math.max(1, Math.round(v)) }; }
  D.afFor = function (s) { return Object.keys(D.AF).filter(function (a) { return D.AF[a].s.indexOf(s) >= 0; }); };
  // o: { s:場所, ty:武器の種類, r:最低の珍しさ, lg:伝説の名前 }
  // 探索中は、闇の濃さの分だけ品が良くなる（o.raw＝そのまま）
  D.mkGear = function (il, luck, o) {
    o = o || {}; if (!o.raw) il += D.R ? D.R.dg || 0 : D.S ? D.S.dgs || 0 : 0; var r = o.exact !== undefined ? o.exact : D.rarity(il, luck, o.r), s = o.s || K.weigh([['w', 34], ['a', 12], ['s', 11], ['h', 11], ['g', 9], ['b', 9], ['n', 6], ['r', 8]]), it = { k: 'g', s: s, r: r, il: il, af: [], up: 0, id: D.newId() }, lg = o.lg;
    if (r === 3 || lg) { it.r = r = 3; if (!lg) { var c = Object.keys(D.LG).filter(function (l) { return D.LG[l].s === s && (!o.ty || D.LG[l].ty === o.ty); }), nw = c.filter(function (l) { return !D.S || !D.S.lg[l]; }); lg = K.pick(nw.length && Math.random() < 0.6 ? nw : c); } it.lg = lg; it.s = s = D.LG[lg].s; }
    if (s === 'w') it.ty = lg ? D.LG[lg].ty : o.ty || K.pick(Object.keys(D.WT)); it.pw = +(D.RM[r] * (1 + 0.22 * (il - 1)) * K.rnd(0.92, 1.1)).toFixed(3);
    var n = [0, 1, 2, 2][r]; if (r === 0 && 'nr'.indexOf(s) >= 0) n = 1; if (r === 1 && Math.random() < 0.3) n = 2; if (r === 2 && Math.random() < 0.35) n = 3; it.af = K.shuffle(D.afFor(s)).slice(0, n).map(function (a) { return roll(a, il); }); it.cap = D.CAP[r];
    if (!o.clean && r && r < 3 && Math.random() < 0.07) { it.tn = K.pick(Object.keys(D.TN)); it.pw = +(it.pw * 1.4).toFixed(3); it.af.forEach(function (a) { a.v = Math.round(a.v * 1.4); }); }
    if (r === 2) it.ep = K.irnd(0, D.EPI.length - 1); return it;
  };
  D.mkUse = function (i, n) { var C = D.CI[i], it = { k: 'c', i: i, id: D.newId() }; if (C.k === 'wand') it.n = n || K.irnd(3, 6); if (C.k === 'jar') { it.n = n || (i === 'keep' ? 4 : i === 'merge' ? 1 : K.irnd(2, 3)); if (i === 'keep') it.c = []; } return it; };
  D.rndUse = function (kind) { return D.mkUse(K.weigh(Object.keys(D.CI).filter(function (i) { return !kind || D.CI[i].k === kind; }).map(function (i) { return [i, D.CI[i].w]; }))); };

  /* ---- 名前と説明 ---- */
  D.known = function (it) { return it.k === 'g' || !D.R || it.ok || D.R.kn[it.i] || it.i === 'heal' || it.i === 'lamp'; };
  D.lookOf = function (i) { var C = D.CI[i], a = D.LOOK[C.k]; return a[D.R && D.R.lk[i] !== undefined ? D.R.lk[i] : Object.keys(D.CI).filter(function (q) { return D.CI[q].k === C.k; }).indexOf(i) % a.length]; };
  D.name = function (it) {
    if (it.k === 'c') { var C = D.CI[it.i]; if (D.known(it)) return C.n + (it.n !== undefined && it.i !== 'keep' ? ' [' + it.n + ']' : ''); return L(D.lookOf(it.i)[0] + D.CT[C.k].n, D.lookOf(it.i)[1] + ' ' + D.CT[C.k].n); }
    var b = it.s === 'w' ? D.WT[it.ty].n : D.AN[it.s][Math.min(2, it.r)], s; if (it.rust) return it.s === 'w' ? L('さびた剣', 'Rusty Sword') : b; if (it.lg && it.r === 3) s = D.LG[it.lg].n; else if (it.r === 2 && it.ep !== undefined) s = L(D.EPI[it.ep][0] + 'の' + b, D.EPI[it.ep][1] + ' ' + b); else if (it.r && it.af.length) s = D.AF[it.af[0].i].n + L('の', ' ') + b; else s = b; return s + (it.up ? '+' + it.up : '');
  };
  D.col = function (it) { return it.k === 'g' ? D.RC[it.r] : it.gold ? '#ffd24a' : D.known(it) ? { potion: '#e0609a', scroll: '#4a9ad8', wand: '#9a62d8', jar: '#c08a40' }[D.CI[it.i].k] : '#a79db5'; };
  D.pow = function (it) { return Math.round(10 * it.pw * (1 + 0.09 * it.up)); };
  D.def = function (it) { var b = D.AT[it.s].df; if (!b) return 0; var q = 1; it.af.forEach(function (a) { if (a.i === 'def') q += a.v / 100; }); return Math.max(1, Math.round(b * it.pw * q * (1 + 0.12 * it.up))); };
  // 説明の行：[文字, 色]
  D.lines = function (it) {
    var o = []; if (it.k === 'c') { var C = D.CI[it.i]; if (!D.known(it)) { o.push([L('使うまで、正体がわからない', 'You won\'t know until you use it'), '#6a5a74']); if (C.k === 'potion') o.push([L('敵に投げることもできる', 'You can also throw it at foes'), '#6a5a74']); return o; } o.push([C.d, '#33303c']); if (C.t) o.push([L('投げると：', 'Thrown: ') + C.t, '#8a4a1c']); if (C.k === 'wand') o.push([L('いちばん近い敵に向けてふる　残り', 'Aims at the nearest foe. Charges: ') + it.n, '#6a5a74']); if (C.k === 'jar') o.push([it.i === 'keep' ? L('入っている物 ', 'Inside ') + it.c.length + '/' + it.n : L('あと', 'Uses left: ') + it.n + L('回入れられる', ''), '#6a5a74']); return o; }
    if (it.lg) o.push(['★ ' + D.LG[it.lg].d, '#c4500a']); if (it.s === 'w') o.push([D.WT[it.ty].t + '　' + D.FAM[D.WT[it.ty].fam], '#6a5a74']); else if (it.s === 's') o.push([L('盾で防ぐ確率 ', 'Block chance ') + (it.lg ? 25 : 10) + '%', '#6a5a74']);
    it.af.forEach(function (a) { o.push(['● ' + D.AF[a.i].d(a.v), '#33303c', D.AF[a.i].c]); }); if (it.tn) o.push([L('いわくつき：', 'Flawed: ') + D.TN[it.tn].d, '#b3261e']); return o;
  };
  D.val = function (it) { if (it.k === 'c') return Math.round(D.CI[it.i].p * (it.n !== undefined ? 0.5 + it.n * 0.12 : 1)); return Math.round((16 + 9 * it.il + 6 * it.af.length) * [1, 1.9, 3.6, 9][it.r] * (1 + 0.15 * it.up)); };
  D.sell = function (it) { return Math.max(1, Math.round(D.val(it) * 0.4)); };

  /* ---- 着けている物の合計 → P ---- */
  D.calc = function () {
    var S = D.S, R = D.R, P = { af: {}, L: {}, df: 0, tn: {} }; function add(k, v) { P.af[k] = (P.af[k] || 0) + v; }
    D.SLOTS.forEach(function (s) { var it = S.eq[s]; if (!it) return; it.af.forEach(function (a) { if (a.i !== 'def') add(a.i, a.v); }); if (it.lg) P.L[it.lg] = 1; if (it.tn) P.tn[it.tn] = 1; P.df += it.s === 'w' ? 0 : D.def(it); });
    var g = function (k) { return P.af[k] || 0; }, w = S.eq.w, b = R ? R.bf : {}; P.g = g; P.w = w; P.wt = D.WT[w.ty]; P.mx = Math.round(100 + (R ? 6 * (R.lv - 1) + (R.vig || 0) : 0) + g('hp')); P.pw = w.pw * (1 + 0.09 * w.up) * (1 + (R ? 0.05 * (R.lv - 1) : 0));
    P.dm = 1 + g('heavy') / 100; P.spd = 1 + g('quick') / 100; P.crit = 0.05 + g('crit') / 100 + (P.L.seer ? 0.08 : 0); P.big = 1 + g('big') / 100; P.mv = 150 * (1 + g('light') / 100) * (P.tn.lead ? 0.88 : 1); P.cut = 90 / (90 + P.df) * (1 - Math.min(0.5, g('ward') / 100)) * (P.tn.frail ? 1.3 : 1); P.blk = S.eq.s ? 0.1 + g('blk') / 100 + (P.L.mirror || P.L.bite ? 0.15 : 0) : 0;
    P.luck = g('luck') / 100; P.gold = 1 + g('gold') / 100; P.reg = (P.L.vamp || P.tn.thirst) ? 0 : 0.55 * (1 + g('regen') / 100); P.oil = (1 - Math.min(0.6, g('oil') / 100)) * (P.tn.oil ? 1.6 : 1); P.pot = 1 + g('pot') / 100; P.cd = 1 - Math.min(0.5, g('cd') / 100); P.sk = 1 + g('skill') / 100; P.dcd = 0.95 * (1 - Math.min(0.6, g('dodge') / 100)); P.xp = 1 + g('xp') / 100;
    if (R && R.h && P.mx !== R.h.mx) { if (P.mx > R.h.mx && R.h.mx) R.h.hp += P.mx - R.h.mx; R.h.mx = P.mx; R.h.hp = Math.min(R.h.hp, P.mx); } D.P = P; return P;
  };

  /* ---- 持ち物の出し入れ ---- */
  D.rusty = function () { return { k: 'g', s: 'w', ty: 'sword', r: 0, il: 1, af: [], up: 0, cap: 5, pw: 0.62, rust: 1, id: D.newId() }; };
  D.give = function (it) { if (D.S.bag.length >= D.BAG) return false; it.nw = 1; D.S.bag.push(it); return true; };
  D.take = function (it) { var i = D.S.bag.indexOf(it); if (i >= 0) D.S.bag.splice(i, 1); return i; };
  D.where = function (it) { var s = it.s; if (s !== 'r') return s; return !D.S.eq.r1 ? 'r1' : !D.S.eq.r2 ? 'r2' : score(D.S.eq.r1) <= score(D.S.eq.r2) ? 'r1' : 'r2'; };
  D.equip = function (it, slot) { // 袋の中の it を着ける。外した物は袋の同じ場所へ
    slot = slot || D.where(it); var i = D.S.bag.indexOf(it), old = D.S.eq[slot]; if (i < 0) return false; D.S.eq[slot] = it; delete it.nw; if (old && !old.rust) D.S.bag[i] = old; else D.S.bag.splice(i, 1); D.calc(); return old || true;
  };
  D.unequip = function (slot) { var it = D.S.eq[slot]; if (!it || it.rust || D.S.bag.length >= D.BAG) return false; D.S.bag.push(it); D.S.eq[slot] = slot === 'w' ? D.rusty() : null; D.calc(); return true; };
  // おおまかな良さ（▲▼と並べかえに使う）
  function score(it) { if (!it) return 0; var b = it.s === 'w' ? D.pow(it) * 1.6 : D.def(it) * 1.3; it.af.forEach(function (a) { var T = D.AF[a.i]; b += 3 + 3 * a.v / T.v[1]; }); return b + (it.lg ? 9 : 0) - (it.tn ? 3 : 0); } D.score = score;
  D.better = function (it) { if (it.k !== 'g') return 0; var c = D.S.eq[D.where(it)], d = score(it) - score(c); return !c ? 1 : d > 0.8 ? 1 : d < -0.8 ? -1 : 0; };
  D.sort = function (a) { var o = { w: 0, s: 1, h: 2, a: 3, g: 4, b: 5, n: 6, r: 7 }, q = { potion: 10, scroll: 11, wand: 12, jar: 13 }; a.sort(function (x, y) { var i = x.k === 'g' ? o[x.s] : q[D.CI[x.i].k], j = y.k === 'g' ? o[y.s] : q[D.CI[y.i].k]; return i - j || (x.k === 'g' ? score(y) - score(x) : D.name(x) < D.name(y) ? -1 : 1); }); };

  /* ---- 合成：a（土台）に b の力を移す。keep＝残す力の名前（穴の数まで） ---- */
  D.canMerge = function (a, b) { return a && b && a !== b && a.k === 'g' && b.k === 'g' && a.s === b.s && !a.rust && !b.rust; };
  D.mergePool = function (a, b) { var m = {}, o = []; a.af.concat(b.af).forEach(function (f) { if (m[f.i]) m[f.i].v = Math.max(m[f.i].v, f.v); else { m[f.i] = { i: f.i, v: f.v }; o.push(m[f.i]); } }); return o; };
  // 伝説の力：土台が持っていなければ移る。武器どうしは、同じ種類の時だけ
  D.mergeLg = function (a, b) { return a.lg || (b.lg && (a.s !== 'w' || D.LG[b.lg].ty === a.ty) ? b.lg : null); };
  D.merge = function (a, b, keep) {
    var p = D.mergePool(a, b), r = JSON.parse(JSON.stringify(a)); if (keep) p = p.filter(function (f) { return keep.indexOf(f.i) >= 0; }); r.af = p.slice(0, a.cap); r.up = Math.min(20, a.up + b.up); var lg = D.mergeLg(a, b); if (lg && !a.lg) { r.lg = lg; r.r = 3; } r.id = D.newId(); r.mg = (a.mg || 0) + 1; delete r.nw; return r;
  };
  D.mergeCost = function (a, b) { return Math.round(40 + 22 * (a.af.length + b.af.length) + 30 * (a.mg || 0) + (D.mergeLg(a, b) && !a.lg ? 260 : 0)); };
  D.upCost = function (it) { return Math.round(26 * Math.pow(1.38, it.up) * (1 + 0.15 * it.r)); }; D.upMax = 10;
})();
