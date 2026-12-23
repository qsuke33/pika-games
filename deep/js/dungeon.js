/* 地下を作る・歩ける所の計算・見える所の計算。
   マスの種類 t：0 岩 / 1 部屋の床 / 2 通路 / 3 ひびの壁（たたくと開く） / 4 水（歩けないが、矢は通る） / 5 柱 / 6 閉じた扉
   階の状態は全部 R（ただのデータ）に入れ、そのまま保存できるようにする。 */
(function () {
  'use strict';
  var D = window.D, T = D.T = 32, CX = 20, CY = 19;
  function solidT(v) { return v === 0 || v === 3 || v === 5 || v === 6; } D.solidT = solidT;
  D.at = function (tx, ty) { var m = D.R.m; return tx < 0 || ty < 0 || tx >= m.w || ty >= m.h ? 0 : m.t[ty * m.w + tx]; };
  D.atP = function (x, y) { return D.at(Math.floor(x / T), Math.floor(y / T)); };
  D.setT = function (tx, ty, v) { var m = D.R.m; if (tx > 0 && ty > 0 && tx < m.w - 1 && ty < m.h - 1) { m.t[ty * m.w + tx] = v; D.mapRev = (D.mapRev || 0) + 1; if (D.dirtyTile) D.dirtyTile(tx, ty); } };

  function carve(m, x0, y0, x1, y1, v) { for (var y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) for (var x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) if (x > 0 && y > 0 && x < m.w - 1 && y < m.h - 1) { var i = y * m.w + x; if (m.t[i] === 0) m.t[i] = v; } }
  function link(m, A, B, hid) { // となりどうしの部屋を、幅3マスの通路でつなぐ。hid＝A の側の入口をひびの壁にする
    var hz = A.cy === B.cy, a = hz ? (A.cx < B.cx ? A : B) : (A.cy < B.cy ? A : B), b = a === A ? B : A, p, q, mid, i;
    if (hz) { p = K.irnd(a.y + 2, a.y + a.h - 3); q = K.irnd(b.y + 2, b.y + b.h - 3); if (Math.abs(p - q) < 3) q = K.clamp(p, b.y + 2, b.y + b.h - 3); mid = Math.max(a.x + a.w + 1, Math.min(b.x - 2, b.cx * CX)); carve(m, a.x + a.w, p - 1, mid + 1, p + 1, 2); carve(m, mid - 1, p - (p <= q ? 1 : -1), mid + 1, q + (p <= q ? 1 : -1), 2); carve(m, mid - 1, q - 1, b.x - 1, q + 1, 2); }
    else { p = K.irnd(a.x + 2, a.x + a.w - 3); q = K.irnd(b.x + 2, b.x + b.w - 3); if (Math.abs(p - q) < 3) q = K.clamp(p, b.x + 2, b.x + b.w - 3); mid = Math.max(a.y + a.h + 1, Math.min(b.y - 2, b.cy * CY)); carve(m, p - 1, a.y + a.h, p + 1, mid + 1, 2); carve(m, p - (p <= q ? 1 : -1), mid - 1, q + (p <= q ? 1 : -1), mid + 1, 2); carve(m, q - 1, mid - 1, q + 1, b.y - 1, 2); }
    // 入口の場所を覚える（扉やひびに使う）
    var ea = hz ? { x: a.x + a.w, y: p, v: 1 } : { x: p, y: a.y + a.h, v: 0 }, eb = hz ? { x: b.x - 1, y: q, v: 1 } : { x: q, y: b.y - 1, v: 0 };
    a.dr.push(ea); b.dr.push(eb); a.nb.push(b.id); b.nb.push(a.id);
    if (hid) { var d = A === a ? ea : eb; for (i = -1; i <= 1; i++) m.t[(d.y + (d.v ? i : 0)) * m.w + d.x + (d.v ? 0 : i)] = 3; return d; }
  }
  // 部屋の形に変化をつける（入口の前はふさがない）
  function dress(m, r, wat) {
    function free(x, y) { return r.dr.every(function (d) { return Math.abs(d.x - x) + Math.abs(d.y - y) > 3; }) && Math.hypot(x - (r.x + r.w / 2 - 0.5), y - (r.y + r.h / 2 - 0.5)) > 1.6; }
    function put(x, y, v) { if (x > r.x && y > r.y && x < r.x + r.w - 1 && y < r.y + r.h - 1 && free(x, y)) m.t[y * m.w + x] = v; }
    var s = K.weigh([['cut', 3], ['pil', 3], ['plain', 2], ['row', 2], ['pond', wat ? 4 : 0], ['cross', 2]]), i, j, cx = r.x + (r.w >> 1), cy = r.y + (r.h >> 1);
    if (r.k !== 'normal' && r.k !== 'nest') s = r.k === 'boss' ? 'plain' : 'cut';
    if (s === 'cut' || s === 'cross') { var n = s === 'cross' ? 3 : 2; [[0, 0, 1, 1], [r.w - 1, 0, -1, 1], [0, r.h - 1, 1, -1], [r.w - 1, r.h - 1, -1, -1]].forEach(function (c) { if (s === 'cut' && Math.random() < 0.3) return; for (i = 0; i < n; i++) for (j = 0; j < n; j++) if (s === 'cross' || i + j < n) { var x = r.x + c[0] + i * c[2], y = r.y + c[1] + j * c[3]; if (r.dr.every(function (d) { return Math.abs(d.x - x) > 2 || Math.abs(d.y - y) > 2; })) m.t[y * m.w + x] = 0; } }); }
    if (s === 'pil') { [[-3, -3], [3, -3], [-3, 3], [3, 3]].forEach(function (p) { put(cx + p[0], cy + p[1], 5); }); if (Math.random() < 0.4 && r.k === 'normal') put(cx, cy, 5); }
    if (s === 'row') { for (i = 2; i < r.w - 2; i += 3) { put(r.x + i, cy - 2, 5); put(r.x + i, cy + 2, 5); } }
    if (s === 'pond') { var rx = r.w * 0.24, ry = r.h * 0.22; for (i = 0; i < r.w; i++) for (j = 0; j < r.h; j++) if (Math.pow((i - r.w / 2 + 0.5) / rx, 2) + Math.pow((j - r.h / 2 + 0.5) / ry, 2) < 1) { var X = r.x + i, Y = r.y + j; if (r.dr.every(function (d) { return Math.abs(d.x - X) + Math.abs(d.y - Y) > 3; })) m.t[Y * m.w + X] = 4; } r.pond = 1; }
  }
  // 階を1つ作る。戻り値 { m, rooms }
  function build(f) {
    var F = D.FLOORS[f - 1], cols = 3, rows = F.rows, n = K.irnd(F.cells[0], F.cells[1]), hid = f === 1 ? (Math.random() < 0.7 ? 1 : 0) : 1, cells = [], i, j, used = {}, rooms = [], m = { w: cols * CX + 2, h: rows * CY + 2, t: [] };
    if (n + hid > cols * rows) hid = Math.max(0, cols * rows - n); for (i = 0; i < m.w * m.h; i++) m.t.push(0);
    // つながったマス目を n 個選ぶ
    var fr = [[K.irnd(0, cols - 1), K.irnd(0, rows - 1)]]; while (cells.length < n + hid && fr.length) { var q = fr.splice(K.irnd(0, fr.length - 1), 1)[0], k = q[0] + ',' + q[1]; if (used[k]) continue; used[k] = 1; cells.push(q); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { var x = q[0] + d[0], y = q[1] + d[1]; if (x >= 0 && y >= 0 && x < cols && y < rows && !used[x + ',' + y]) fr.push([x, y]); }); }
    cells.forEach(function (c, id) { var w = K.irnd(9, 14), h = K.irnd(9, 13); rooms.push({ id: id, cx: c[0], cy: c[1], x: 1 + c[0] * CX + K.irnd(3, CX - w - 3), y: 1 + c[1] * CY + K.irnd(3, CY - h - 3), w: w, h: h, k: 'normal', dr: [], nb: [], seen: 0 }); });
    function adj(a, b) { return Math.abs(a.cx - b.cx) + Math.abs(a.cy - b.cy) === 1; }
    var H = hid ? rooms[rooms.length - 1] : null, vis = rooms.filter(function (r) { return r !== H; }); if (H) { H.w = K.irnd(9, 10); H.h = 9; H.k = 'hidden'; H.x = 1 + H.cx * CX + 5; H.y = 1 + H.cy * CY + 5; }
    // まず全部をつなぎ、少しだけ輪を足す
    var inn = [vis[0]], ed = []; while (inn.length < vis.length) { var op = []; inn.forEach(function (a) { vis.forEach(function (b) { if (inn.indexOf(b) < 0 && adj(a, b)) op.push([a, b]); }); }); if (!op.length) return null; var e = K.pick(op); ed.push(e); inn.push(e[1]); }
    vis.forEach(function (a) { vis.forEach(function (b) { if (a.id < b.id && adj(a, b) && !ed.some(function (e) { return e.indexOf(a) >= 0 && e.indexOf(b) >= 0; }) && Math.random() < 0.38) ed.push([a, b]); }); });
    // 役目を決める：始まり・階段（いちばん遠い）・宝・泉・祭壇・行商人・巣
    function far(s) { var d = {}, q = [s]; d[s.id] = 0; while (q.length) { var a = q.shift(); ed.forEach(function (e) { var b = e[0] === a ? e[1] : e[1] === a ? e[0] : null; if (b && d[b.id] === undefined) { d[b.id] = d[a.id] + 1; q.push(b); } }); } return d; }
    var deg = function (r) { return ed.filter(function (e) { return e.indexOf(r) >= 0; }).length; }, d0 = far(vis[0]), st = vis.slice().sort(function (a, b) { return d0[b.id] - d0[a.id]; })[0], d1 = far(st), end = vis.slice().sort(function (a, b) { return d1[b.id] - d1[a.id] || deg(a) - deg(b); })[0];
    if (F.boss) { var leaf = vis.filter(function (r) { return deg(r) === 1 && r !== st; }).sort(function (a, b) { return d1[b.id] - d1[a.id]; })[0]; if (!leaf || d1[leaf.id] < 2) return null; end = leaf; end.w = 14; end.h = 13; end.x = 1 + end.cx * CX + 3; end.y = 1 + end.cy * CY + 3; }
    st.k = 'start'; end.k = F.boss ? 'boss' : 'stairs'; var rest = K.shuffle(vis.filter(function (r) { return r.k === 'normal'; })).sort(function (a, b) { return deg(a) - deg(b); });
    if (rest.length) rest.shift().k = 'treasure'; if (F.nest && rest.length > 2) { var ne = rest.splice(rest.length - 1, 1)[0]; ne.k = 'nest'; ne.w = 14; ne.h = 13; ne.x = 1 + ne.cx * CX + 3; ne.y = 1 + ne.cy * CY + 3; }
    rest = K.shuffle(rest); var sp = f === 1 ? [K.pick(['spring', 'altar'])] : K.shuffle(['spring', 'altar', 'shop']).slice(0, 2); sp.forEach(function (k) { if (rest.length > 2) rest.shift().k = k; });
    rooms.forEach(function (r) { carve(m, r.x, r.y, r.x + r.w - 1, r.y + r.h - 1, 1); }); ed.forEach(function (e) { link(m, e[0], e[1]); });
    if (H) { var hs = K.shuffle(vis.filter(function (r) { return adj(r, H) && r.k !== 'boss'; }))[0]; if (hs) H.crack = link(m, hs, H, true); else { for (i = H.x; i < H.x + H.w; i++) for (j = H.y; j < H.y + H.h; j++) m.t[j * m.w + i] = 0; rooms.splice(rooms.indexOf(H), 1); } }
    rooms.forEach(function (r) { dress(m, r, F.water); });
    return { m: m, rooms: rooms };
  }
  // 行けない所がないか確かめる。hidden は、ひびを開けたとして数える
  function reach(m, sx, sy, crack) { var s = [sy * m.w + sx], v = {}, n = 0; v[s[0]] = 1; while (s.length) { var i = s.pop(); n++; [1, -1, m.w, -m.w].forEach(function (d) { var j = i + d, t = m.t[j]; if (!v[j] && (t === 1 || t === 2 || (crack && t === 3))) { v[j] = 1; s.push(j); } }); } return v; }
  D.check = function (g) {
    var m = g.m, st = g.rooms.filter(function (r) { return r.k === 'start'; })[0], en = g.rooms.filter(function (r) { return r.k === 'stairs' || r.k === 'boss'; })[0]; if (!st || !en) return '始まりか階段がない';
    var v = reach(m, st.x + (st.w >> 1), st.y + (st.h >> 1), false), vc = reach(m, st.x + (st.w >> 1), st.y + (st.h >> 1), true), i;
    for (i = 0; i < g.rooms.length; i++) { var r = g.rooms[i], c = (r.y + (r.h >> 1)) * m.w + r.x + (r.w >> 1); if (r.pond) { c = -1; for (var x = r.x; x < r.x + r.w && c < 0; x++) for (var y = r.y; y < r.y + r.h; y++) if (m.t[y * m.w + x] === 1) { c = y * m.w + x; break; } } if (!(r.k === 'hidden' ? vc : v)[c]) return '行けない部屋：' + r.k; }
    for (i = 0; i < m.t.length; i++) if ((m.t[i] === 1 || m.t[i] === 2) && !vc[i]) return '離れた床'; return null;
  };
  D.gen = function (f) { for (var i = 0; i < 80; i++) { var g = build(f); if (g && !D.check(g)) return g; } throw new Error('階を作れない'); };

  /* ---- 場所の計算 ---- */
  D.roomAt = function (x, y) { var tx = Math.floor(x / T), ty = Math.floor(y / T), a = D.R.rooms; for (var i = 0; i < a.length; i++) { var r = a[i]; if (tx >= r.x && ty >= r.y && tx < r.x + r.w && ty < r.y + r.h) return r; } return null; };
  D.mid = function (r) { return { x: (r.x + r.w / 2) * T, y: (r.y + r.h / 2) * T }; };
  // 部屋の中の、物のない床を探す
  D.spot = function (r, gap, far) { var R = D.R, b = null; for (var i = 0; i < 70; i++) { var x = K.irnd(r.x + 1, r.x + r.w - 2), y = K.irnd(r.y + 1, r.y + r.h - 2), p = { x: (x + 0.5) * T + K.rnd(-6, 6), y: (y + 0.5) * T + K.rnd(-6, 6) }; if (D.at(x, y) !== 1) continue; b = b || p; if (far && K.dist(p, far) < (far.d || 120)) continue; var g = gap || 34; if (R.ob.some(function (o) { return K.dist(o, p) < g + Math.max(0, o.r - 12) * 1.6; }) || R.drops.some(function (o) { return K.dist(o, p) < g * 0.8; }) || R.tr.some(function (o) { return K.dist(o, p) < 40; })) continue; return p; } return b || D.mid(r); };
  // 丸い物を壁から押し出す。mode 1＝水も通れる（飛ぶ物）
  D.push = function (o, r, mode) {
    var x0 = Math.floor((o.x - r) / T), x1 = Math.floor((o.x + r) / T), y0 = Math.floor((o.y - r) / T), y1 = Math.floor((o.y + r) / T), hit = false;
    for (var k = 0; k < 2; k++) for (var ty = y0; ty <= y1; ty++) for (var tx = x0; tx <= x1; tx++) { var v = D.at(tx, ty); if (!(solidT(v) || (v === 4 && !mode))) continue; var nx = K.clamp(o.x, tx * T, tx * T + T), ny = K.clamp(o.y, ty * T, ty * T + T), dx = o.x - nx, dy = o.y - ny, d = Math.hypot(dx, dy); if (d >= r) continue; hit = true; if (d > 0.001) { o.x = nx + dx / d * r; o.y = ny + dy / d * r; } else { var l = o.x - tx * T, q = tx * T + T - o.x, u = o.y - ty * T, w = ty * T + T - o.y, mn = Math.min(l, q, u, w); if (mn === l) o.x = tx * T - r; else if (mn === q) o.x = tx * T + T + r; else if (mn === u) o.y = ty * T - r; else o.y = ty * T + T + r; } }
    if (hit) o.bump = 1; return hit;
  };
  // 見通し（壁と柱でさえぎられる）
  D.los = function (x, y, x2, y2) { var d = Math.hypot(x2 - x, y2 - y), n = Math.ceil(d / 11); for (var i = 1; i < n; i++) if (solidT(D.atP(x + (x2 - x) * i / n, y + (y2 - y) * i / n))) return false; return true; };
  // 主人公までの道のり（マスの数）。敵はこれをたどって追いかける
  var fl = null, fq = null; D.flow = function () {
    var m = D.R.m, n = m.w * m.h, h = D.R.h, i, j, a = 0, b = 0; if (!fl || fl.length !== n) { fl = new Int16Array(n); fq = new Int32Array(n); } fl.fill(-1); var s = Math.floor(h.y / T) * m.w + Math.floor(h.x / T); if (s < 0 || s >= n) return; fl[s] = 0; fq[b++] = s; var ds = [1, -1, m.w, -m.w];
    while (a < b) { i = fq[a++]; if (fl[i] > 34) continue; for (var k = 0; k < 4; k++) { j = i + ds[k]; if (fl[j] < 0 && (m.t[j] === 1 || m.t[j] === 2)) { fl[j] = fl[i] + 1; fq[b++] = j; } } } D.fl = fl;
  };
  D.steps = function (x, y) { var m = D.R.m; return fl ? fl[Math.floor(y / T) * m.w + Math.floor(x / T)] : -1; };
  D.follow = function (e) { // 次に行く向き
    var m = D.R.m, tx = Math.floor(e.x / T), ty = Math.floor(e.y / T), b = fl ? fl[ty * m.w + tx] : -1, best = null, bv = b < 0 ? 999 : b; for (var y = -1; y <= 1; y++) for (var x = -1; x <= 1; x++) { if (!x && !y) continue; var v = fl[(ty + y) * m.w + tx + x]; if (v === undefined || v < 0) continue; if (x && y) { if (fl[ty * m.w + tx + x] < 0 || fl[(ty + y) * m.w + tx] < 0) continue; v += 0.1; } if (v < bv) { bv = v; best = [tx + x, ty + y]; } }
    if (!best) return null; var dx = (best[0] + 0.5) * T - e.x, dy = (best[1] + 0.5) * T - e.y, d = Math.hypot(dx, dy) || 1; return Math.atan2(dy / d, dx / d);
  };

  /* ---- 見えた所。sn[i]=1 一度見た。lit＝今見えている ---- */
  D.look = function (first) {
    var R = D.R, m = R.m, h = R.h, tx = Math.floor(h.x / T), ty = Math.floor(h.y / T), key = ty * m.w + tx + ':' + (D.mapRev || 0) + ':' + (R.oil > 0 ? 1 : 0); if (!first && D.lookKey === key) return; D.lookKey = key;
    var lit = D.lit = new Uint8Array(m.w * m.h), add = false, r = D.roomAt(h.x, h.y), i; function on(x, y) { if (x < 0 || y < 0 || x >= m.w || y >= m.h) return; i = y * m.w + x; lit[i] = 1; if (!R.sn[i]) { R.sn[i] = 1; add = true; } }
    if (r) { for (var y = r.y - 3; y <= r.y + r.h + 1; y++) for (var x = r.x - 2; x <= r.x + r.w + 1; x++) { var nearW = y >= r.y - 2 && y <= r.y + r.h && x >= r.x - 1 && x <= r.x + r.w; if (nearW || D.at(x, y) === 0) on(x, y); } if (!r.seen) { r.seen = 1; if (D.enter) D.enter(r); } }
    // 通路では近くだけ。壁の向こうは見えない
    var q = [[tx, ty, 0]], sv = {}, rad = 5; sv[tx + ',' + ty] = 1; while (q.length) { var p = q.shift(); for (var a = -3; a <= 2; a++) for (var b = -2; b <= 2; b++) if (solidT(D.at(p[0] + b, p[1] + a)) || D.at(p[0] + b, p[1] + a) === 4 && Math.abs(a) < 2 && Math.abs(b) < 2) on(p[0] + b, p[1] + a); on(p[0], p[1]); if (p[2] >= rad) continue; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { var X = p[0] + d[0], Y = p[1] + d[1], v = D.at(X, Y); if (sv[X + ',' + Y] || solidT(v)) return; sv[X + ',' + Y] = 1; q.push([X, Y, p[2] + 1]); }); }
    if (add) D.snRev = (D.snRev || 0) + 1;
  };
  D.seeAll = function () { var R = D.R, m = R.m; for (var i = 0; i < m.t.length; i++) if (m.t[i]) { for (var a = -2; a <= 1; a++) for (var b = -1; b <= 1; b++) R.sn[i + a * m.w + b] = 1; } R.rooms.forEach(function (r) { r.map = 1; }); D.snRev = (D.snRev || 0) + 1; };
  D.isLit = function (x, y) { return D.lit && D.lit[Math.floor(y / T) * D.R.m.w + Math.floor(x / T)]; };
  // もぐらの杖：前の壁を掘る。掘れたら true
  D.dig = function (x, y, a) { var n = 0, tx, ty, open = 0; for (var d = 16; d < T * 15; d += 14) { tx = Math.floor((x + Math.cos(a) * d) / T); ty = Math.floor((y + Math.sin(a) * d) / T); if (tx < 2 || ty < 3 || tx > D.R.m.w - 3 || ty > D.R.m.h - 3) break; if (solidT(D.at(tx, ty))) { n++; } else if (n) { open++; if (open > 2) break; } if (n) for (var i = 0; i < 2; i++) for (var j = 0; j < 2; j++) { var v = D.at(tx + i, ty + j); if (v === 0 || v === 3 || v === 5) D.setT(tx + i, ty + j, 2); } } return n; };
})();
