/* 投げ縄：牧場の牛や馬を指でぐるっと囲む→縄がしまる→引いて走る向きを曲げる→勢いをつけて柵へ放りこむ。
   牛・馬・人は、だ円の玉を組んだ立体の模型を16の向きで描いた作り置き（下の「模型」）。向きと足の動きがどの角度でも自然につながる。 */
(function () {
  'use strict';
  var W = 420, H = 720, TAU = 6.28319, S = K.S, G, FX0 = 16, FX1 = 404, FY0 = 146, FY1 = 556, PEN = { x: 210, y: 638, hw: 124, hh: 52 };
  /* 種類：w 重さ、run 走る速さ、walk 歩く速さ、pt 点、r 体の半分の長さ、rope 首に縄がかかる高さ */
  var KD = {
    calf: { n: L('子牛', 'Calf'), w: 0.6, run: 92, walk: 20, pt: 10, r: 15 },
    cow: { n: L('牛', 'Cow'), w: 1.25, run: 108, walk: 17, pt: 20, r: 23 },
    horse: { n: L('馬', 'Horse'), w: 1.1, run: 172, walk: 30, pt: 30, r: 25 },
    bull: { n: L('暴れ牛', 'Wild bull'), w: 2.9, run: 150, walk: 24, pt: 100, r: 27 },
    gold: { n: L('金の野生馬', 'Golden mustang'), w: 1.5, run: 205, walk: 40, pt: 150, r: 25 }
  };
  /* ---- 模型 ----
     体の座標：x 前、y 横、z 上（地面が0）。part = [中心, 半径3つ, 長い向き(省くと x), 色]。色は [r,g,b] か、体の座標から色を返す関数 */
  function add(a, b, k) { return [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]; }
  function limb(P, a, b, r1, r2, col) { var d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], n = Math.hypot(d[0], d[1], d[2]) || 1, r = (r1 + r2) / 2; d = [d[0] / n, d[1] / n, d[2] / n]; P.push([add(a, d, n * 0.36), [n * 0.42 + r1 * 0.55, r1, r1], d, col]); P.push([add(a, d, n * 0.7), [n * 0.36 + r2 * 0.6, r2, r2], d, col]); return r; }
  function spots(A1, B1, seed, sc, th) { return function (x, y, z) { return A.noise((x + z * 0.5) * sc + 40, (z - x * 0.3 + y * 0.6) * sc * 1.25 + 40, seed) > th ? A1 : B1; }; }
  // 足1本：付け根 h、足先 f（地面の座標）、k ひざの曲がる向き（前足は前、後ろ足は後ろ）
  function leg(P, h, f, r, col, hoof, k, sock) { var mx = (h[0] + f[0]) / 2 + k * (2.2 + Math.max(0, f[2]) * 0.55), m = [mx, (h[1] + f[1]) / 2, (h[2] + f[2]) / 2 + 0.6]; limb(P, h, m, r * 1.25, r * 0.85, col); limb(P, m, [f[0], f[1], f[2] + 2.4], r * 0.8, r * 0.66, sock || col); P.push([[f[0] + 0.7, f[1], f[2] + 1.5], [r * 0.95, r * 0.82, 1.9], null, hoof]); }
  function foot(ph, s, lift, st) { ph = ((ph % 1) + 1) % 1; if (ph < st) return [s * (1 - 2 * ph / st), 0]; var u = (ph - st) / (1 - st); return [s * (-1 + 2 * u), lift * Math.sin(u * 3.1416)]; }
  // pose: { m:'run'|'walk'|'brace'|'air', f:0〜1 }
  function model(kd, pose) {
    var P = [], big = kd === 'bull', horse = kd === 'horse' || kd === 'gold' || kd === 'ride', calf = kd === 'calf', m = pose.m, f = pose.f, pit = 0, bob = 0, off, s, lf, st, hd = 0;
    if (m === 'run') { pit = Math.sin(f * TAU) * (horse ? 0.13 : 0.1); bob = 1.2 + 2.2 * Math.max(0, Math.sin(f * TAU + 1.2)); off = [0.52, 0.62, 0, 0.12]; s = horse ? 14 : 10.5; lf = horse ? 9 : 6.5; st = 0.38; }
    else if (m === 'walk') { bob = 0; off = [0.25, 0.75, 0, 0.5]; s = horse ? 6 : 5; lf = 3; st = 0.62; hd = Math.sin(f * TAU) * 0.6; }
    else if (m === 'brace') { pit = 0.2; bob = -1.5; }
    else { pit = -0.12; bob = 0; }
    var z = horse ? 26 : 23, cp = Math.cos(pit), sp = Math.sin(pit);
    function T(x, y, zz) { var a = x, b = zz - z; return [a * cp - b * sp, y, z + bob + a * sp + b * cp]; } function dir(x, zz) { return [x * cp - zz * sp, 0, x * sp + zz * cp]; }
    function B(x, y, zz, rx, ry, rz, col, dx, dz) { P.push([T(x, y, zz), [rx, ry, rz], dir(dx === undefined ? 1 : dx, dz || 0), col]); }
    var c1, c2, dk, hoof = [48, 38, 34], hl = horse ? 14 : 13.5, hw = horse ? 4.6 : big ? 7 : 5.6, lr = horse ? 2.7 : big ? 3.9 : 3.3;
    if (kd === 'cow') { c1 = spots([124, 62, 28], [252, 245, 232], 12, 0.15, 0.49); c2 = [120, 62, 30]; dk = [250, 243, 230]; }
    else if (kd === 'cowb') { c1 = spots([46, 44, 54], [250, 248, 244], 23, 0.15, 0.5); c2 = [46, 44, 52]; dk = [250, 248, 244]; }
    else if (calf) { c1 = [226, 146, 74]; c2 = [232, 156, 86]; dk = [214, 132, 62]; }
    else if (big) { c1 = [128, 26, 24]; c2 = [92, 16, 18]; dk = [74, 14, 18]; }
    else if (kd === 'horse') { c1 = [134, 72, 36]; c2 = [126, 66, 32]; dk = [92, 46, 24]; }
    else if (kd === 'gold') { c1 = [255, 196, 44]; c2 = [255, 190, 40]; dk = [226, 150, 24]; hoof = [150, 96, 30]; }
    else { c1 = [238, 232, 222]; c2 = [232, 226, 216]; dk = [206, 198, 190]; }
    if (!horse) {
      B(-2, 0, 24, 19, big ? 11.6 : 10.8, big ? 11.6 : 11, c1); B(-13, 0, 25.4, 9.6, 9.8, 10, c1); B(9, 0, big ? 28 : 25.6, big ? 13 : 10.6, big ? 12 : 9.6, big ? 13 : 10.8, c1);
      if (big) B(8, 0, 36, 9, 7, 6.5, dk);
      var hz = (big ? 27 : 31) + hd - (m === 'brace' ? 3 : 0) + (m === 'run' ? Math.sin(f * TAU + 0.6) * 1.2 : 0); B(18, 0, hz - 1, 8, big ? 8 : 5.8, big ? 8.4 : 6.8, c1, 0.92, 0.38);
      var hx = 27; B(hx, 0, hz + 1.6, big ? 8.2 : 7.6, big ? 6.4 : 5.4, big ? 6.8 : 5.9, c2, 0.84, -0.54); B(hx + 6, 0, hz - 3, 4.6, 4.3, 3.9, big ? [214, 150, 130] : [246, 190, 172], 0.84, -0.54);
      if (kd === 'cow' || kd === 'cowb') B(hx + 3, 0, hz + 2.2, 6, 2, 5.2, [252, 246, 236], 0.84, -0.54);
      [-1, 1].forEach(function (q) { B(hx + 7.6, q * 2, hz - 2, 1, 0.9, 1, [70, 30, 34]); B(hx + 2.6, q * (big ? 5.2 : 4.5), hz + 3.4, 1.5, 1.3, 1.6, big ? [255, 214, 70] : [26, 20, 24]); if (big) B(hx + 3.4, q * 6, hz + 3.4, 0.8, 0.8, 0.9, [30, 8, 8]);
        var ear = T(hx - 3.4, q * 6.6, hz + 3.4); P.push([ear, [4.2, 1.5, 2.2], [-0.1, q * 0.98, 0.1], c2]);
        if (!calf) { var h1 = T(hx - 2, q * 4.4, hz + 7), h2 = T(hx - 1, q * (big ? 12.5 : 8.4), hz + (big ? 9 : 9.4)), h3 = T(hx + (big ? 4.5 : 0.6), q * (big ? 15 : 9.8), hz + (big ? 16.5 : 14)); limb(P, h1, h2, big ? 2.7 : 1.8, big ? 2.2 : 1.5, [248, 238, 208]); limb(P, h2, h3, big ? 2 : 1.4, big ? 1 : 0.7, [255, 246, 214]); } });
      if (big) { B(hx + 8.8, 0, hz - 5.4, 1.4, 2.2, 1.8, [255, 206, 60]); }
      if (kd[0] === 'c' && !calf) B(-9, 0, 14.2, 4.6, 4, 3, [246, 176, 166]);
      var tw = Math.sin(f * TAU * (m === 'walk' ? 1 : 2)) * 3, t0 = T(-21.5, 0, 30), t1 = T(m === 'run' || m === 'air' ? -30 : -24, tw * 0.6, m === 'run' || m === 'air' ? 29 : 21), t2 = T(m === 'run' || m === 'air' ? -36 : -25, tw, m === 'run' || m === 'air' ? 25 : 12); limb(P, t0, t1, 1.5, 1.2, c2); limb(P, t1, t2, 1.2, 1.9, big ? [30, 10, 12] : [70, 44, 34]);
    } else {
      B(-1, 0, 27, 18, 8.4, 8.6, c1); B(-13, 0, 28.4, 9.2, 8.2, 8.8, c1); B(11, 0, 28.4, 8.6, 7.6, 9, c1);
      var up = m === 'run' ? Math.sin(f * TAU + 0.4) * 1.6 : hd, nx = 23 + (m === 'run' ? 2.5 : 0), nz = 42 + up - (m === 'run' ? 2 : 0) - (m === 'brace' ? -3 : 0); limb(P, T(13, 0, 31), T(nx, 0, nz), 6.2, 4.4, c1);
      B(nx + 4, 0, nz + 0.6, 7.6, 3.7, 4.3, c2, 0.8, -0.6); B(nx + 9, 0, nz - 4.4, 3.8, 2.9, 3, kd === 'ride' ? [200, 176, 170] : dk, 0.8, -0.6); if (kd === 'horse') B(nx + 6.4, 0, nz + 1, 5.4, 1.5, 3.2, [246, 236, 222], 0.8, -0.6);
      [-1, 1].forEach(function (q) { B(nx + 3.4, q * 3.3, nz + 2.4, 1.3, 1, 1.4, [24, 18, 22]); var e = T(nx - 1.4, q * 2.5, nz + 6.4); P.push([e, [3.2, 1.2, 1.4], [0.1, q * 0.2, 0.97], c2]); });
      var mc = kd === 'horse' ? [40, 24, 22] : kd === 'gold' ? [255, 246, 214] : [120, 112, 118], w1 = m === 'run' || m === 'air' ? Math.sin(f * TAU * 2) * 1.6 : 0; [[0.1, 5.6], [0.38, 5.4], [0.66, 5], [0.94, 4.4]].forEach(function (q, i) { var a = q[0]; B(13 + (nx - 13) * a - 4.4 - (w1 ? 1.4 : 0), w1 * (i % 2 ? 1 : -1) * 0.6, 34.5 + (nz - 31) * a, q[1], 1.9, 4, mc, 0.7, 0.7); }); B(nx + 2.4, 0, nz + 5.2, 3.4, 1.7, 2.2, mc, 0.7, -0.6);
      var fl = m === 'run' || m === 'air', s1 = Math.sin(f * TAU) * 2.4; limb(P, T(-20.5, 0, 32), T(fl ? -30 : -25, s1 * 0.5, fl ? 32 : 24), 2.6, 3, mc); limb(P, T(fl ? -30 : -25, s1 * 0.5, fl ? 32 : 24), T(fl ? -41 : -26, s1, fl ? 28 : 11), 3, 1.8, mc);
      if (kd === 'ride') rider(B, P, T, f, m);
    }
    var hip = [[hl, hw], [hl, -hw], [-hl - 1, hw], [-hl - 1, -hw]];
    for (var i = 0; i < 4; i++) {
      var front = i < 2, h = T(hip[i][0], hip[i][1], horse ? 23 : 17), fx, fz;
      if (m === 'run' || m === 'walk') { var ft = foot(f + off[i], s, lf, st); fx = hip[i][0] + ft[0]; fz = ft[1] + (m === 'run' ? Math.max(0, bob - 2.6) : 0); } else if (m === 'brace') { fx = hip[i][0] + (front ? 7 : 5) + (i % 2 ? 1.5 : 0); fz = 0; } else { fx = hip[i][0] + (front ? 9 : -9) + (i % 2 ? 2 : -1); fz = front ? 9 : 7; }
      leg(P, h, [fx, hip[i][1] * 1.02, fz], lr, front || !horse ? (typeof c1 === 'function' ? dk : c1) : c1, hoof, front ? 1 : -1, kd === 'horse' ? [70, 38, 24] : big ? dk : kd === 'gold' ? [255, 240, 200] : null);
    }
    if (calf) P.forEach(function (p) { var k = 0.66; p[0] = [p[0][0] * k, p[0][1] * k, p[0][2] * k]; p[1] = [p[1][0] * k, p[1][1] * k, p[1][2] * k]; }); if (calf) P.forEach(function (p) { if (p[0][0] > 14 && p[0][2] > 13) { var c = [17, 0, 20], k = 1.22; p[0] = [c[0] + (p[0][0] - c[0]) * k, p[0][1] * k, c[2] + (p[0][2] - c[2]) * k]; p[1] = [p[1][0] * k, p[1][1] * k, p[1][2] * k]; } });
    if (big) P.forEach(function (p) { var k = 1.12; p[0] = [p[0][0] * k, p[0][1] * k, p[0][2] * k]; p[1] = [p[1][0] * k, p[1][1] * k, p[1][2] * k]; });
    return P;
  }
  // 馬に乗った人（赤いシャツ、金色の帽子）
  function rider(B, P, T, f, m) {
    var y = m === 'run' ? Math.sin(f * TAU + 2) * 1.4 : 0, sh = [214, 44, 40], jn = [40, 74, 140], sk = [242, 194, 154], ht = [250, 214, 120], bt = [92, 50, 26];
    B(-2, 0, 35.6, 8.6, 6.4, 2.6, [122, 62, 28]); B(-2, 0, 40 + y, 5, 5.4, 4.6, jn); [-1, 1].forEach(function (q) { limb(P, T(0, q * 5, 38 + y), T(6.5, q * 9, 31 + y * 0.5), 3, 2.6, jn); limb(P, T(6.5, q * 9, 31 + y * 0.5), T(3.6, q * 9.4, 21), 2.4, 2.2, bt); B(5.4, q * 9.4, 19.6, 3.4, 1.9, 1.8, bt); });
    B(-1.4, 0, 48 + y, 4.8, 6.2, 7.6, sh); B(-0.6, 0, 54.4 + y, 3.8, 5, 2.6, [255, 236, 200]); limb(P, T(-1, 6, 52 + y), T(5, 7.4, 46 + y), 2.4, 2, sh); limb(P, T(5, 7.4, 46 + y), T(10.4, 3.6, 45 + y), 2, 1.8, sk); limb(P, T(-1, -6, 52 + y), T(2.6, -9.4, 57 + y), 2.4, 2, sh); limb(P, T(2.6, -9.4, 57 + y), T(5, -9.6, 64 + y), 2, 1.9, sk);
    B(-0.4, 0, 60 + y, 4.6, 4.5, 5, sk); B(-2, 0, 60.4 + y, 4, 4.7, 4.6, [92, 54, 30]); [-1, 1].forEach(function (q) { B(3.6, q * 1.9, 60.6 + y, 0.9, 0.9, 1.1, [30, 20, 20]); }); B(0, 0, 63.6 + y, 9.8, 8.6, 1.3, ht); B(-0.6, 0, 66.4 + y, 5, 4.6, 4.2, ht); B(-0.6, 0, 64.6 + y, 5.3, 5, 1.4, [150, 60, 30]);
  }
  // 模型を1枚の絵にする。yaw＝進む向き（画面の角度）。斜め上から見る（EL）
  var EL = 0.8, SE = Math.sin(EL), CE = Math.cos(EL), LX = -0.2, LV = -0.56, LD = 0.805;
  function shoot(P, yaw, w, h, oy, q, ink) {
    var ss = q * 1.5, w2 = Math.round(w * ss), h2 = Math.round(h * ss), N = w2 * h2, D = new Float32Array(N).fill(-1e6), NX = new Float32Array(N), NV = new Float32Array(N), ND = new Float32Array(N), R = new Uint8ClampedArray(N * 3), cy = Math.cos(yaw), sy = Math.sin(yaw), i, x, y;
    function V(a) { var X = a[0] * cy - a[1] * sy, Y = a[0] * sy + a[1] * cy; return [X, Y * SE - a[2] * CE, Y * CE + a[2] * SE]; }
    for (var p = 0; p < P.length; p++) {
      var pt = P[p], d = pt[2] || [1, 0, 0], e2 = [-d[1], d[0], 0], n = Math.hypot(e2[0], e2[1]); if (n < 0.12) e2 = [0, 1, 0]; else e2 = [e2[0] / n, e2[1] / n, 0]; var e3 = [d[1] * e2[2] - d[2] * e2[1], d[2] * e2[0] - d[0] * e2[2], d[0] * e2[1] - d[1] * e2[0]], r = pt[1], c = V(pt[0]), a = V(d), b = V(e2), g = V(e3), col = pt[3], fn = typeof col === 'function';
      var ex = Math.sqrt(r[0] * r[0] * a[0] * a[0] + r[1] * r[1] * b[0] * b[0] + r[2] * r[2] * g[0] * g[0]), ev = Math.sqrt(r[0] * r[0] * a[1] * a[1] + r[1] * r[1] * b[1] * b[1] + r[2] * r[2] * g[1] * g[1]), a0 = a[0] / r[0], a1 = a[1] / r[0], a2 = a[2] / r[0], b0 = b[0] / r[1], b1 = b[1] / r[1], b2 = b[2] / r[1], g0 = g[0] / r[2], g1 = g[1] / r[2], g2 = g[2] / r[2], qa = a2 * a2 + b2 * b2 + g2 * g2;
      var x0 = Math.max(0, Math.floor((c[0] - ex + w / 2) * ss)), x1 = Math.min(w2 - 1, Math.ceil((c[0] + ex + w / 2) * ss)), y0 = Math.max(0, Math.floor((c[1] - ev + oy) * ss)), y1 = Math.min(h2 - 1, Math.ceil((c[1] + ev + oy) * ss));
      for (y = y0; y <= y1; y++) { var dv = (y + 0.5) / ss - oy - c[1]; for (x = x0; x <= x1; x++) { var du = (x + 0.5) / ss - w / 2 - c[0], m0 = a0 * du + a1 * dv, m1 = b0 * du + b1 * dv, m2 = g0 * du + g1 * dv, qb = m0 * a2 + m1 * b2 + m2 * g2, dd = qb * qb - qa * (m0 * m0 + m1 * m1 + m2 * m2 - 1); if (dd < 0) continue; var t = (-qb + Math.sqrt(dd)) / qa, z = c[2] + t; i = y * w2 + x; if (z <= D[i]) continue; D[i] = z; m0 += t * a2; m1 += t * b2; m2 += t * g2; var n0 = m0 * a0 + m1 * b0 + m2 * g0, n1 = m0 * a1 + m1 * b1 + m2 * g1, n2 = m0 * a2 + m1 * b2 + m2 * g2, nl = Math.sqrt(n0 * n0 + n1 * n1 + n2 * n2); NX[i] = n0 / nl; NV[i] = n1 / nl; ND[i] = n2 / nl; var k = fn ? col(pt[0][0] + d[0] * m0 * r[0] + e2[0] * m1 * r[1] + e3[0] * m2 * r[2], pt[0][1] + d[1] * m0 * r[0] + e2[1] * m1 * r[1] + e3[1] * m2 * r[2], pt[0][2] + d[2] * m0 * r[0] + e2[2] * m1 * r[1] + e3[2] * m2 * r[2]) : col; R[i * 3] = k[0]; R[i * 3 + 1] = k[1]; R[i * 3 + 2] = k[2]; } }
    }
    var cv = A.canvas(w2, h2), cx = cv.getContext('2d'), im = cx.createImageData(w2, h2), o = im.data, rw = 1.35 * ss, rr = Math.ceil(rw), ofs = [], j, u, big = 2.6; for (y = -rr; y <= rr; y++) for (x = -rr; x <= rr; x++) if (x * x + y * y <= rw * rw) ofs.push(y * w2 + x);
    for (y = rr + 1; y < h2 - rr - 1; y++) for (x = rr + 1; x < w2 - rr - 1; x++) {
      i = y * w2 + x; if (D[i] < -1e5) continue; j = i * 4; if (D[i - 1] < -1e5 || D[i + 1] < -1e5 || D[i - w2] < -1e5 || D[i + w2] < -1e5) for (u = 0; u < ofs.length; u++) { var e = i + ofs[u]; if (D[e] < -1e5) { e *= 4; o[e] = ink[0]; o[e + 1] = ink[1]; o[e + 2] = ink[2]; o[e + 3] = 255; } }
      var sx = 0, sv = 0, sd = 0, s = 3; for (var yy = -s; yy <= s; yy += s) for (var xx = -s; xx <= s; xx += s) { u = i + yy * w2 + xx; if (Math.abs(D[u] - D[i]) < 3.4) { sx += NX[u]; sv += NV[u]; sd += ND[u]; } } var ln = Math.sqrt(sx * sx + sv * sv + sd * sd) || 1, df = Math.max(0, (sx * LX + sv * LV + sd * LD) / ln), l = 0.5 + 0.66 * df, hi = Math.pow(df, 14) * 34, ed = Math.max(D[i + 2], D[i - 2], D[i + 2 * w2], D[i - 2 * w2]) - D[i]; if (ed > big) l *= ed > 5 ? 0.45 : 0.68;
      o[j] = R[i * 3] * l + hi; o[j + 1] = R[i * 3 + 1] * l * (l < 0.8 ? 0.97 : 1) + hi; o[j + 2] = R[i * 3 + 2] * l * (l < 0.8 ? 1.06 : 1) + hi; o[j + 3] = 255;
    }
    cx.putImageData(im, 0, 0); var bx0 = w2, bx1 = 0, by0 = h2, by1 = 0; for (y = 0; y < h2; y++) for (x = 0; x < w2; x++) if (o[(y * w2 + x) * 4 + 3]) { if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; if (y > by1) by1 = y; } // 余白を切り落として軽くする
    bx0 = Math.max(0, Math.floor(bx0 / ss) - 1); by0 = Math.max(0, Math.floor(by0 / ss) - 1); var cw = Math.min(w, Math.ceil(bx1 / ss) + 1) - bx0, ch = Math.min(h, Math.ceil(by1 / ss) + 1) - by0, out = A.canvas(cw * q, ch * q), oc = out.getContext('2d'); oc.imageSmoothingEnabled = true; oc.imageSmoothingQuality = 'high'; oc.drawImage(cv, bx0 * ss, by0 * ss, cw * ss, ch * ss, 0, 0, cw * q, ch * q); out.lw = cw; out.lh = ch; out.ox = bx0 - w / 2; out.oy = by0 - oy; return out;
  }
  // 絵を取り出す（無ければその場で描く）。a＝向き。左向きは右向きの裏返し。戻り値 {s, flip}
  var SPR = {}, NF = { run: 6, walk: 4, brace: 1, air: 1 }, BOX = { calf: [62, 58, 40], cow: [94, 84, 56], cowb: [94, 84, 56], horse: [100, 96, 64], gold: [100, 96, 64], bull: [104, 96, 64], ride: [100, 112, 80] }, INK = { gold: [110, 58, 6], bull: [34, 6, 8] }, made = 0;
  function key(k, m, f, u) { return k + m + f + '_' + u; }
  function make(k, m, f, u) { var id = key(k, m, f, u), s = SPR[id]; if (s) return s; var b = BOX[k]; made++; return SPR[id] = shoot(model(k, { m: m, f: f / NF[m] }), (u - 4) * TAU / 16, b[0], b[1], b[2], 2, INK[k] || [40, 24, 20]); }
  function face(a) { var d = Math.round(a / (TAU / 16)); d = ((d % 16) + 16) % 16; if (d <= 4) return [d + 4, 1]; if (d >= 12) return [d - 12, 1]; return [12 - d, -1]; } // [0〜8 の絵, 裏返し]
  // 足元 (x,y) に立つ絵。z 高さ、rot 空中の回転
  function animal(c, k, m, f, a, x, y, sc, z, rot) { var q = face(a), s = make(k, m, Math.floor(f) % NF[m], q[0]); sc = sc || 1; c.save(); c.translate(x, y - (z || 0)); if (rot) { c.translate(0, -16 * sc); c.rotate(rot); c.translate(0, 16 * sc); } c.scale(q[1] * sc, sc); c.drawImage(s, s.ox, s.oy, s.lw, s.lh); c.restore(); }

  /* ---- 牧場の動物 ---- */
  function kd(a) { return KD[a.k === 'cowb' ? 'cow' : a.k]; }
  function beast(k, x, y, a, hd) { return { k: k, x: x, y: y, a: a || 0, vx: 0, vy: 0, st: 'roam', t: 0, f: Math.random() * 6, hd: hd || null, go: K.rnd(0.5, 3), mv: Math.random() < 0.6 ? 1 : 0, ta: a || 0, z: 0, sd: Math.random() * 9 }; }
  function put(k, x, y, a, hd) { if (k === 'bull' && G.an.filter(function (b) { return b.k === 'bull'; }).length > 1) k = 'cow'; if (k === 'cow' && Math.random() < 0.45) k = 'cowb'; var b = beast(k, x, y, a, hd); G.an.push(b); return b; }
  // 群れ：t＝'mill' のんびり、'line' 行列、'ring' 輪になって走る、'cross' かけぬける
  function herd(t, ks, o) {
    o = o || {}; var sd = o.sd || (Math.random() < 0.5 ? -1 : 1), y = o.y || K.rnd(230, 470), h = { t: t, x: sd < 0 ? -40 : W + 40, y: y, gx: o.gx || K.rnd(120, 300), gy: o.gy || K.rnd(230, 460), age: 0, sp: K.rnd(0.7, 1.1) * (Math.random() < 0.5 ? 1 : -1), id: ++G.hid }; G.herds.push(h);
    ks.forEach(function (k, i) { var b = put(k, h.x + sd * (t === 'line' ? 34 * i : K.rnd(0, 26 + 12 * ks.length)), t === 'line' ? y : y + K.rnd(-1, 1) * (10 + 9 * ks.length), sd < 0 ? 0 : Math.PI, h); b.ix = i; b.st = 'come'; if (t === 'cross') { b.st = 'cross'; b.vy0 = K.rnd(-0.12, 0.12); b.sp = o.sp || kd(b).run; } }); return h;
  }
  function step(b, a, sp, dt, turn) { b.a += K.clamp(K.angd(b.a, a), -(turn || 5) * dt, (turn || 5) * dt); b.vx += (Math.cos(b.a) * sp - b.vx) * Math.min(1, dt * 6); b.vy += (Math.sin(b.a) * sp - b.vy) * Math.min(1, dt * 6); b.x += b.vx * dt; b.y += b.vy * dt; b.f += dt * (sp > 55 ? 7 + sp * 0.03 : sp > 4 ? 3 + sp * 0.12 : 0); b.run = sp > 55; if (sp > 80 && Math.random() < dt * 7) K.puff(b.x - Math.cos(b.a) * 16, b.y, 'rgba(214,190,140,.8)', 1, 16, 4, 0.45); }
  function spook(b, x, y, t) { if (b.st === 'charge' || b.st === 'paw' || b.st === 'cross' || b.st === 'in' || b.st === 'down' || b.st === 'dizzy') return; b.st = 'spook'; b.t = t || 1.2; b.ta = Math.atan2(b.y - y, b.x - x) + K.rnd(-0.4, 0.4); b.hd = null; }
  function stepBeast(b, dt) {
    var k = kd(b), i, o, a, n, d; b.t -= dt; if (b.st === 'rope' || b.st === 'fly') return; if (b.hop > 0) b.hop -= dt;
    if (G.tut && !b.act) { if (b.t <= 0 && (b.st === 'down' || b.st === 'spook')) b.st = 'roam'; b.vx = b.vy = 0; b.mv = 0; b.run = false; return; }
    if (b.st === 'down') { b.x += b.vx * dt; b.y += b.vy * dt; b.vx *= Math.pow(0.05, dt); b.vy *= Math.pow(0.05, dt); if (b.y > FY1 && !b.out) b.y = FY1; b.x = K.clamp(b.x, FX0, FX1); if (b.t <= 0) { b.st = 'spook'; b.t = 1.6; b.ta = -Math.PI / 2 + K.rnd(-1.1, 1.1); } return; }
    if (b.st === 'dizzy') { b.vx *= Math.pow(0.02, dt); b.vy *= Math.pow(0.02, dt); b.x += b.vx * dt; b.y += b.vy * dt; b.run = false; if (b.t <= 0) { b.st = 'roam'; b.cd = K.rnd(9, 13); b.ta = -Math.PI / 2; b.mv = 1; } return; }
    if (b.st === 'cross') { a = (b.hd.x < 0 ? 0 : Math.PI) + (b.hd.x < 0 ? 1 : -1) * (Math.sin(G.t * 1.7 + b.sd) * 0.16 + b.vy0); if (b.y < FY0 + 20) a += (b.hd.x < 0 ? 0.3 : -0.3); if (b.y > FY1 - 20) a -= (b.hd.x < 0 ? 0.3 : -0.3); step(b, a, b.sp, dt, 4); if (b.k === 'gold' && Math.random() < dt * 16) K.sparks(b.x - Math.cos(b.a) * 20, b.y - 18, '#ffe27a', 1, 40, null, 0, 0.6); if (b.x < -90 || b.x > W + 90) b.gone = 1; return; }
    if (b.st === 'paw') { b.a += K.clamp(K.angd(b.a, Math.atan2(PEN.y - b.y, b.px - b.x)), -4 * dt, 4 * dt); b.run = false; b.vx = b.vy = 0; if (Math.random() < dt * 14) K.puff(b.x - Math.cos(b.a) * 14, b.y + 2, '#c9a874', 1, 40, 6, 0.5); if (b.t <= 0) { b.st = 'charge'; S.noise(160, 0.5, 0.25, 0.7); S.tone(95, 0.5, 'sawtooth', 0.12, 0.7); } return; }
    if (b.st === 'charge') {
      step(b, Math.atan2(PEN.y - 20 - b.y, b.px - b.x), 215, dt, 6); for (i = 0; i < G.an.length; i++) { o = G.an[i]; if (o !== b && o.st !== 'rope' && o.st !== 'fly' && o.st !== 'down' && Math.hypot(o.x - b.x, o.y - b.y) < 30 && o.k !== 'bull') { o.st = 'down'; o.t = 1; o.vx = b.vx * 0.5 + (o.x - b.x) * 5; o.vy = b.vy * 0.2 + (o.y - b.y) * 5; o.hop = 0.35; S.hit(1); } }
      if (b.y > PEN.y - PEN.hh - 20) ram(b); return;
    }
    if (b.k === 'bull' && b.st === 'roam') { b.cd = (b.cd === undefined ? K.rnd(4, 7) : b.cd) - dt; if (b.cd <= 0 && G.phase !== 'stamp') { b.st = 'paw'; b.t = 1.5; b.px = PEN.x + K.rnd(-0.6, 0.6) * PEN.hw; b.hd = null; S.tone(120, 0.5, 'sawtooth', 0.12, 0.6); S.noise(500, 0.35, 0.16, 0.6); if (!G.sawBull) { G.sawBull = 1; } say(L('暴れ牛が柵をねらっている！', 'The bull is after your fence!'), 1.6, 1); return; } }
    // ばらける力：ほかの動物・はしから離れる
    var sx = 0, sy = 0; for (i = 0; i < G.an.length; i++) { o = G.an[i]; if (o === b || o.st === 'fly') continue; var dx = b.x - o.x, dy = (b.y - o.y) * 1.25; n = k.r + kd(o).r + 1; d = dx * dx + dy * dy; if (d < n * n && d > 0.01) { d = Math.sqrt(d); sx += dx / d * (n - d); sy += dy / d * (n - d); } }
    b.x += sx * dt * 2.4; b.y += sy * dt * 2.4;
    if (b.st === 'spook') { if (b.x < FX0 + 14 || b.x > FX1 - 14) b.ta = Math.PI - b.ta; if (b.y < FY0 + 8 && Math.sin(b.ta) < 0 || b.y > FY1 - 6 && Math.sin(b.ta) > 0) b.ta = -b.ta; b.x = K.clamp(b.x, FX0 + 10, FX1 - 10); step(b, b.ta, k.run, dt, 9); b.y = K.clamp(b.y, FY0, FY1); if (b.t <= 0) { b.st = 'roam'; b.go = 0.4; } return; }
    if (b.y < FY0) b.y += Math.min(FY0 - b.y, 90 * dt); if (b.st === 'roam') b.x = K.clamp(b.x, FX0, FX1); var h = b.hd, sp = 0; a = b.a;
    if (b.st === 'come' || h && h.t !== 'mill') {
      if (h && h.t === 'ring') { var R = 62, ang = Math.atan2(b.y - h.gy, b.x - h.gx), dd = Math.hypot(b.x - h.gx, b.y - h.gy), w = h.sp > 0 ? 1 : -1; if (dd > R + 45) { a = ang + Math.PI; sp = k.run * 0.85; } else { a = ang + w * (1.57 + K.clamp((dd - R) / 40, -0.8, 0.8)); sp = k.run * 0.72; } if (h.age > 16) { h.t = 'mill'; } b.st = 'roam'; }
      else if (h && h.t === 'line') { var tx, ty; if (b.ix === 0 || !b.lead || b.lead.st === 'rope' || b.lead.gone || b.lead.st === 'in' || b.lead.st === 'fly') { var sdx = h.x < 0 ? 1 : -1; tx = b.x + sdx * 40; ty = h.y + Math.sin(b.x * 0.016 + h.id) * 58; if (sdx > 0 && b.x > W - 70 || sdx < 0 && b.x < 70) { b.hd = null; b.st = 'roam'; } } else { tx = b.lead.x - Math.cos(b.lead.a) * 30; ty = b.lead.y - Math.sin(b.lead.a) * 30; } d = Math.hypot(tx - b.x, ty - b.y); a = Math.atan2(ty - b.y, tx - b.x); sp = d < 7 ? 0 : Math.min(60, 26 + d * 0.6); if (b.lead && !b.lead.hd) { b.hd = null; b.st = 'roam'; } }
      else { a = Math.atan2(h.gy + (b.sd - 4.5) * 9 - b.y, h.gx + (b.sd * 7 % 9 - 4.5) * 9 - b.x); sp = k.walk * 2.1; if (Math.hypot(h.gx - b.x, h.gy - b.y) < 62) b.st = 'roam'; }
      step(b, a, sp, dt, 3.4); return;
    }
    b.go -= dt; if (b.go <= 0) { b.mv = Math.random() < 0.62 ? 1 : 0; b.go = K.rnd(1.2, 3.4); b.ta = K.rnd(-3.14, 3.14); if (h) { d = Math.hypot(h.gx - b.x, h.gy - b.y); if (d > 46) { b.ta = Math.atan2(h.gy - b.y, h.gx - b.x) + K.rnd(-0.5, 0.5); b.mv = 1; } } }
    if (b.x < 44) { b.ta = 0; b.mv = 1; } if (b.x > W - 44) { b.ta = 3.14; b.mv = 1; } if (b.y < FY0 + 26) { b.ta = 1.4; b.mv = 1; } if (b.y > FY1 - 14) { b.ta = -1.4; b.mv = 1; }
    step(b, b.ta, b.mv ? k.walk : 0, dt, 2.2); b.y = Math.min(FY1, b.y);
  }
  function ram(b) {
    b.st = 'dizzy'; b.t = 2.6; b.vx = (b.x - PEN.x) * 0.5; b.vy = -150; b.a = Math.atan2(PEN.y - b.y, b.px - b.x); K.shake(9); K.stop(0.05); S.boom(0.9); S.noise(1800, 0.2, 0.3, 0.4); K.chunks(b.x, PEN.y - PEN.hh, ['#a8743c', '#8a5a2c', '#c99556'], 14, 150, 8, -1.57, 2.4); K.puff(b.x, PEN.y - PEN.hh, '#d9c090', 8, 60, 9); G.fence--; G.fhit = 0.4; G.pen.forEach(function (p) { p.hop = 0.3; });
    if (G.fence <= 0) { G.fence = 0; G.fix = 7; var n = Math.min(4, G.pen.length), lost = 0, i, p; for (i = 0; i < n; i++) { p = G.pen.splice(K.irnd(0, G.pen.length - 1), 1)[0]; lost += kd(p).pt; var q = beast(p.k, p.x, PEN.y - PEN.hh - 24, -1.57); q.st = 'spook'; q.t = 2; q.ta = -1.57 + K.rnd(-1, 1); G.an.push(q); } G.score = Math.max(0, G.score - lost); G.lost += n; S.hurt(); K.shake(13); say(n ? L('柵がこわれて ' + n + '頭にげた！ −' + lost, 'Fence broken! ' + n + ' got away −' + lost) : L('柵がこわれた！', 'The fence is broken!'), 2.2, 1); }
    else say(L('柵にぶつかった！ あと' + G.fence + '回でこわれる', 'Fence hit! ' + G.fence + ' more and it breaks'), 1.7, 1);
  }
  function say(s, t, bad) { G.msg = { s: s, t: t || 1.6, t0: 0, bad: bad }; }

  /* ---- 輪：描いた線がそのまま縄になる ---- */
  function plen(p) { var l = 0; for (var i = 1; i < p.length; i++) l += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return l; }
  function inside(p, x, y) { var r = false; for (var i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) r = !r; return r; }
  function cross(a, b, c, d) { var x = b[0] - a[0], y = b[1] - a[1], u = d[0] - c[0], v = d[1] - c[1], q = x * v - y * u; if (Math.abs(q) < 1e-6) return null; var s = ((c[0] - a[0]) * v - (c[1] - a[1]) * u) / q, t = ((c[0] - a[0]) * y - (c[1] - a[1]) * x) / q; return s >= 0 && s <= 1 && t >= 0 && t <= 1 ? [a[0] + x * s, a[1] + y * s] : null; }
  // 体の中心（足元と背中の間）が輪の中か
  function hitIn(p, b) { return b.x > -10 && b.x < W + 10 && (b.st !== 'fly' && b.st !== 'rope') && (inside(p, b.x, b.y - 8) || inside(p, b.x, b.y)); }
  function area(p) { var s = 0; for (var i = 0, j = p.length - 1; i < p.length; j = i++) s += p[j][0] * p[i][1] - p[i][0] * p[j][1]; return Math.abs(s / 2); }
  var ROPE = 860;
  function pathAdd(x, y) {
    var p = G.path, l = p[p.length - 1], d = Math.hypot(x - l[0], y - l[1]); if (d < 3) return; var n = Math.ceil(d / 12), i;
    for (i = 1; i <= n; i++) { var q = [l[0] + (x - l[0]) * i / n, l[1] + (y - l[1]) * i / n], a = p[p.length - 1]; for (var j = 0; j < p.length - 5; j++) { var X = cross(a, q, p[j], p[j + 1]); if (X) { var lp = [X].concat(p.slice(j + 1)); if (area(lp) > 500) { close(lp, x, y); return; } } } p.push(q); G.plen += d / n; if (G.plen > 120 && Math.hypot(q[0] - p[0][0], q[1] - p[0][1]) < 20 && area(p) > 900) { close(p.slice(), x, y); return; } }
    while (G.plen > ROPE && p.length > 4) { G.plen -= Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]); p.shift(); }
    G.an.forEach(function (b) { if (b.st === 'roam' || b.st === 'come') if (Math.hypot(b.x - x, b.y - 10 - y) < kd(b).r * 0.75) { spook(b, x, y, 0.7); if (!G.tut) S.noise(900, 0.12, 0.05, 1.5); } });
  }
  function close(lp, x, y) {
    var got = G.an.filter(function (b) { return hitIn(lp, b); }); G.path = null; G.loops.push({ p: lp, t: 0, n: got.length, cx: 0, cy: 0 }); var c = [0, 0]; if (got.length) got.forEach(function (b) { c[0] += b.x / got.length; c[1] += b.y / got.length; }); else lp.forEach(function (q) { c[0] += q[0] / lp.length; c[1] += q[1] / lp.length; }); var lo = G.loops[G.loops.length - 1]; lo.cx = c[0]; lo.cy = c[1];
    if (!got.length) { G.miss++; S.noise(700, 0.12, 0.1, 0.5); K.puff(c[0], c[1], '#d9c79c', 4, 20, 5, 0.4); if (K.down) begin(x, y); return; }
    grab(got, c, x, y);
  }
  function begin(x, y) { G.path = [[x, y]]; G.plen = 0; }
  // 縄がかかった：ひとまとめにする
  function grab(got, c, x, y) {
    var W0 = 0, run = 0, vx = 0, vy = 0, nb = 0, n = got.length, top = got[0]; got.forEach(function (b) { var k = kd(b); W0 += k.w; run += k.run; vx += b.vx / n; vy += b.vy / n; b.from = b.st; b.st = 'rope'; b.ox = b.x - c[0]; b.oy = b.y - c[1]; b.hd = null; if (k.pt > kd(top).pt) top = b; nb = Math.max(nb, { calf: 0, cow: 1, horse: 2, bull: b.from === 'charge' || b.from === 'dizzy' ? 1 : 4, gold: 3 }[b.k === 'cowb' ? 'cow' : b.k]); });
    if (n > 1) nb = Math.max(nb, n > 4 ? 3 : n > 2 ? 2 : 1); var u = Math.hypot(vx, vy) > 40 ? Math.atan2(vy, vx) : top.a, ch = got.some(function (b) { return b.from === 'charge'; }), cr = got.some(function (b) { return b.from === 'cross'; });
    if (!ch && !cr && nb > 0) u = Math.atan2(c[1] - 610, c[0] - 210) + K.rnd(-1, 1) * 0.6; if (G.tut) { u = G.tut === 2 ? -Math.PI / 2 : u; nb = 0; }
    G.grp = { a: got, x: c[0], y: c[1], vx: vx, vy: vy, u: u, tu: u, W: W0, run: run / n, T: 0, t: 0, bolts: nb, nb: ch || cr ? 1.2 : K.rnd(0.9, 1.3), warn: 0, tire: 0, pop: 0.3, top: top.k, held: 0 }; G.catches++; G.maxc = Math.max(G.maxc, n);
    K.stop(n > 2 ? 0.07 : 0.04); S.noise(2600, 0.09, 0.22, 0.4); S.tone(300, 0.1, 'triangle', 0.16, 1.9); got.slice(0, 7).forEach(function (b, i) { cry(b.k, 0.05 + i * 0.07); K.ring(b.x, b.y - 8, '#ffe27a', 30, 4, 0.3); }); if (n > 1) K.num(K.clamp(c[0] - Math.cos(u) * 62, 44, W - 44), c[1] - Math.sin(u) * 50 - 6, L(n + '頭！', n + '!'), n > 3 ? '#ffd23a' : '#fff', 18 + Math.min(16, n * 3), 0.7); K.shake(Math.min(9, 1.5 * n)); if (n > 3) K.slow(0.4, 0.35);
  }
  function cry(k, d) { d = d || 0; if (k === 'horse' || k === 'gold') { for (var i = 0; i < 6; i++) S.tone((k === 'gold' ? 1150 : 950) * (1 - i * 0.09), 0.09, 'sawtooth', 0.03, 0.86, d + i * 0.055); } else { var f = k === 'calf' ? 330 : k === 'bull' ? 92 : 165; S.tone(f, 0.16, 'sawtooth', 0.045, 1.25, d); S.tone(f * 1.22, 0.36, 'sawtooth', 0.05, 0.72, d + 0.13); S.tone(f * 0.5, 0.4, 'triangle', 0.07, 0.8, d + 0.05); } }
  function gr(n) { return n < 2 ? 0 : 9 + 6.5 * Math.sqrt(n * 2); }
  // 今離したらどこへ落ちるか。柵の上を通れば、柵の中で止まる
  function aim(g) {
    var v = Math.hypot(g.vx, g.vy), D = Math.min(320, v * 0.95), ux = g.vx / (v || 1), uy = g.vy / (v || 1), o = { v: v, x: g.x + ux * D, y: g.y + uy * D, in: false, ok: v > 105 && g.t > 0.4 }, i; if (!o.ok) return o;
    var x0 = PEN.x - PEN.hw + 6, x1 = PEN.x + PEN.hw - 6, y0 = PEN.y - PEN.hh, y1 = PEN.y + PEN.hh - 6, first = -1, last = -1; for (i = 0; i <= 40; i++) { var X = g.x + ux * D * i / 40, Y = g.y + uy * D * i / 40; if (X > x0 && X < x1 && Y > y0 && Y < y1) { if (first < 0) first = i; last = i; } }
    if (first >= 0) { o.in = true; o.far = D * first / 40; i = Math.min(last, first + 40 * 60 / D); o.x = K.clamp(g.x + ux * D * i / 40, x0 + 14, x1 - 14); o.y = K.clamp(g.y + uy * D * i / 40, y0 + 18, y1 - 8); } else { o.x = K.clamp(o.x, FX0 + 22, FX1 - 22); o.y = K.clamp(o.y, FY0, FY1); } return o;
  }
  function toss(g, o) {
    var d = Math.hypot(o.x - g.x, o.y - g.y), T = K.clamp(0.34 + d / 520, 0.42, 0.95), n = g.a.length, m = !o.in ? 0 : o.far >= 220 ? 2 : o.far >= 120 ? 1.5 : 1, fl = { a: [], x0: g.x, y0: g.y, x1: o.x, y1: o.y, t: 0, T: T, in: o.in, m: m, far: o.far, W: g.W, n: n, sp: Math.min(26, 6 + n * 4), id: ++G.hid }, k = o.in ? 0.75 : 0.95; G.grp = null; G.throws++;
    g.a.forEach(function (b, i) { fl.a.push(launch(b, fl, o.in ? K.clamp(o.x + b.ox * k * 1.4, PEN.x - PEN.hw + 20, PEN.x + PEN.hw - 20) : K.clamp(o.x + b.ox, FX0, FX1), o.in ? K.clamp(o.y + b.oy * k, PEN.y - PEN.hh + 20, PEN.y + PEN.hh - 12) : K.clamp(o.y + b.oy, FY0, FY1), T + i * 0.035, 34 + d * 0.16)); }); G.fly.push(fl);
    S.dash(); S.noise(500, 0.35, 0.2, 3); K.puff(g.x, g.y, '#dcc693', 6 + n * 2, 60, 8); K.shake(2 + n); if (n > 2 || g.top === 'bull' || g.top === 'gold') K.slow(0.45, 0.32); G.rd.sw = 1;
  }
  function launch(b, fl, x1, y1, T, h) { var od = Math.hypot(b.ox || 0, b.oy || 0) || 1; b.sx = fl.a.length || fl.n > 1 ? (b.ox || 0) / od : 0; b.sy = fl.n > 1 ? (b.oy || 0) / od : 0; b.st = 'fly'; b.fx = b.x; b.fy = b.y; b.tx = x1; b.ty = y1; b.ft = 0; b.fT = T; b.fh = h + Math.random() * 14; b.spin = (x1 > b.x ? 1 : -1) * (b.k === 'calf' ? 6.283 : 1) * (b.k === 'calf' ? 1 : K.rnd(0.35, 0.8)); return b; }
  function snap() {
    var g = G.grp; G.grp = null; G.snaps++; S.noise(3600, 0.12, 0.4, 0.3); S.tone(420, 0.25, 'sawtooth', 0.14, 0.3); K.shake(8); K.stop(0.06); var h = hand(); for (var i = 0; i < 5; i++) K.sparks(g.x + (h[0] - g.x) * i / 5, g.y - 14 + (h[1] - g.y + 14) * i / 5, '#ffcf8a', 3, 130, null, 0, 0.4); g.a.forEach(function (b) { b.st = 'spook'; b.t = 1.8; b.ta = g.u + K.rnd(-0.6, 0.6); b.x = g.x + b.ox; b.y = g.y + b.oy; cry(b.k, 0.1); }); G.cut = { x: g.x, y: g.y, t: 0 }; G.wait = 0.7; if (!G.tut) { G.nsnap = (G.nsnap || 0) + 1; say(G.nsnap < 4 ? L('縄が切れた！ 横へ引いて曲げよう', 'Rope snapped! Pull sideways to turn them') : L('縄が切れた！', 'Rope snapped!'), 1.7, 1); }
  }
  function hand() { return [G.rd.x + Math.cos(G.rd.a) * 6, G.rd.y - 40]; }
  function we(g) { return Math.pow(g.W, 0.85) * (1 - 0.35 * g.tire) * (G.phase === 'stamp' ? 0.7 : 1); }
  // 引き合い
  function stepGrp(g, dt) {
    var w = we(g), n = g.a.length, R = gr(n), on = K.down && !K.press && K.state === 'play', tx, ty, i, j; g.t += dt; g.pop = Math.max(0, g.pop - dt); g.tire = Math.min(1, g.tire + dt / 5);
    if (on) { tx = K.px; ty = K.py; g.held = 0; } else { tx = G.rd.x; ty = G.rd.y - 10; g.held += dt; } var dx = tx - g.x, dy = ty - g.y, d = Math.hypot(dx, dy) || 1, px = dx / d, py = dy / d, q = K.clamp((d - 18 - R) / 60, 0, 1); if (!on) q *= 0.3; var pa = Math.atan2(py, px);
    // 暴れて向きを変える（少し前に矢印と鼻息で知らせる）
    if (g.bolts > 0) { g.nb -= dt; if (g.nb < 0.4 && !g.warn) { g.warn = 1; var away = q > 0.05 ? pa + Math.PI : -Math.PI / 2, s = Math.random() < 0.5 ? -1 : 1; g.wu = away + s * K.rnd(0.1, 0.65); S.noise(420, 0.22, 0.14, 0.6); } if (g.nb <= 0) { g.tu = g.wu; g.turn = 0.28; if (!G.tut) { var jo = q * (0.05 + 0.055 * g.W) * (G.phase === 'stamp' ? 0.7 : 1); g.T += jo; if (jo > 0.12) { S.noise(1500, 0.08, 0.2, 0.5); K.shake(3); } } g.warn = 0; g.bolts--; g.nb = K.rnd(1.1, 1.7); cry(g.top, 0); K.puff(g.x, g.y, '#d9c090', 5, 50, 7); } }
    if (g.turn > 0) { g.turn -= dt; g.u += K.angd(g.u, g.tu) * Math.min(1, dt * 11); }
    var c = Math.cos(g.u) * px + Math.sin(g.u) * py, sn = Math.abs(Math.sin(K.angd(g.u, pa))); if (!(g.turn > 0) && q > 0) { var om = q * 3.6 * (c > 0 ? Math.max(sn, 0.5) : c < -0.35 ? sn * 0.3 : sn) / (0.62 + 0.28 * w); g.u += K.clamp(K.angd(g.u, pa), -om * dt, om * dt); }
    if (G.tut === 1) { g.u += K.angd(g.u, pa) * Math.min(1, dt * 8); c = 1; } g.c = c; g.q = q; var P = 335 / (0.6 + 0.4 * w), run = g.run * (1 - 0.3 * g.tire) * (c < 0 ? 1 - 0.35 * q : 1); if (G.tut) { run = G.tut === 1 ? 0 : 60; P *= 1.1; } var vx = Math.cos(g.u) * run + px * q * P, vy = Math.sin(g.u) * run + py * q * P, k = Math.min(1, dt * 5.2 / (0.65 + 0.3 * w)); g.vx += (vx - g.vx) * k; g.vy += (vy - g.vy) * k;
    var hd = Math.max(0, -c - 0.3) / 0.7; if (q > 0.15 && hd > 0) g.T += dt * q * hd * (0.38 + 0.66 * w) * (G.tut ? 0.25 : g.t < 0.5 ? 0.4 : 1); else g.T -= dt * (on ? 0.7 : 0.3) * (q < 0.3 ? 1.4 : 1); if (on && !G.tut && g.W > 2 && c < 0.45) g.T += dt * q * Math.min(1, (g.W - 2) * 0.2) * (G.phase === 'stamp' ? 0.6 : 1); if (!on && !G.tut && g.held > 1.6) g.T += dt * 0.55; g.T = Math.max(0, g.T);
    if (g.T > 0.55 && Math.random() < dt * 9) { S.noise(300 + g.T * 500, 0.07, 0.12 * g.T, 1.3, 'bandpass', 6); } if (g.T >= 1) { if (G.tut) g.T = 0.9; else { snap(); return; } }
    g.x += g.vx * dt; g.y += g.vy * dt; if (g.x < FX0 + 6 || g.x > FX1 - 6) { g.x = K.clamp(g.x, FX0 + 6, FX1 - 6); g.vx *= -0.2; if (q < 0.2) g.u = Math.PI - g.u; } if (g.y < FY0) { g.y = FY0; g.vy *= -0.2; if (q < 0.2) g.u = -g.u; }
    // まとまる
    for (i = 0; i < n; i++) { var a = g.a[i]; a.ox -= a.ox * Math.min(1, dt * 5); a.oy -= a.oy * Math.min(1, dt * 5); for (j = 0; j < i; j++) { var b = g.a[j], ex = a.ox - b.ox || 0.1 * (i - j), ey = (a.oy - b.oy) * 1.3 || 0.13, e = Math.hypot(ex, ey), m = (kd(a).r + kd(b).r) * 0.72; if (e < m) { var f = (m - e) / e * 0.5; a.ox += ex * f; a.oy += ey * f * 0.7; b.ox -= ex * f; b.oy -= ey * f * 0.7; } } }
    for (i = 0; i < n; i++) { a = g.a[i]; a.x += (g.x + a.ox - a.x) * Math.min(1, dt * 22); a.y += (g.y + a.oy - a.y) * Math.min(1, dt * 22); a.a += K.angd(a.a, g.u + Math.sin(G.t * 6 + a.sd) * 0.12) * Math.min(1, dt * 12); var v = Math.hypot(g.vx, g.vy); a.f += dt * (8 + v * 0.022); a.run = true; a.brace = q > 0.4 && c < -0.35 && g.T > 0.12; if (Math.random() < dt * (a.brace ? 14 : 6)) K.puff(a.x + K.rnd(-10, 10), a.y + 3, '#d6bd88', 1, 26, a.brace ? 7 : 5, 0.45); a.vx = g.vx; a.vy = g.vy; }
    g.aim = aim(g); if (g.aim.in && !g.was) S.tone(880, 0.06, 'triangle', 0.06); g.was = g.aim.in;
    // 柵の前まで引いてきたら、そのまま飛びこえて入る
    if (g.y > PEN.y - PEN.hh - 26) { if (Math.abs(g.x - PEN.x) < PEN.hw - 8 && (py > 0.1 || g.vy > 40)) { toss(g, { x: K.clamp(g.x + g.vx * 0.15, PEN.x - PEN.hw + 24, PEN.x + PEN.hw - 24), y: PEN.y - 6, in: true, far: 0 }); return; } g.y = PEN.y - PEN.hh - 26; g.vy = Math.min(0, g.vy); }
  }
  function stepFly(dt) {
    for (var i = G.fly.length - 1; i >= 0; i--) {
      var f = G.fly[i], done = true; f.t += dt; f.a.slice().forEach(function (b) {
        if (b.land) return; b.ft += dt; var k = Math.min(1, b.ft / b.fT); var sp = Math.sin(k * 3.1416) * f.sp; b.x = b.fx + (b.tx - b.fx) * k + b.sx * sp; b.y = b.fy + (b.ty - b.fy) * k + b.sy * sp * 0.6; b.z = 4 * b.fh * k * (1 - k); b.a = Math.atan2(b.ty - b.fy, b.tx - b.fx);
        // 通り道の動物を巻きこむ
        if (k > 0.08 && k < 0.92 && b.y < PEN.y - PEN.hh) G.an.forEach(function (o) { if (o.st === 'fly' || o.st === 'rope' || o.st === 'in') return; if (Math.hypot(o.x - b.x, (o.y - b.y) * 1.1) < 17 + kd(o).r * 0.6) { if (o.k === 'bull' && f.W < 2.5) { if (o.st !== 'dizzy') { o.st = 'dizzy'; o.t = 1.6; o.vx = o.vy = 0; S.hit(2); } return; } var r = f.T * (1 - k); f.a.push(launch(o, f, f.in ? K.clamp(f.x1 + K.rnd(-60, 60), PEN.x - PEN.hw + 20, PEN.x + PEN.hw - 20) : K.clamp(o.x + (f.x1 - f.x0) * 0.5, FX0, FX1), f.in ? K.clamp(f.y1 + K.rnd(-22, 22), PEN.y - PEN.hh + 20, PEN.y + PEN.hh - 12) : K.clamp(o.y + (f.y1 - f.y0) * 0.5, FY0, FY1), Math.max(0.36, r + 0.12), 40)); f.sw = (f.sw || 0) + 1; G.swept++; S.hit(1.6); K.stop(0.035); K.sparks(o.x, o.y - 12, '#fff2c0', 9, 210, null, 0, 0.3); K.puff(o.x, o.y, '#d9c090', 5, 50, 7); K.shake(4); cry(o.k, 0.02); if (f.sw === 1) K.num(o.x, o.y - 40, L('巻きこみ！', 'Swept in!'), '#8dffb0', 19, 0.7); } });
        if (k >= 1) { b.land = 1; b.z = 0; b.spin = 0; K.puff(b.x, b.y, '#dcc693', 5, 60, 8); K.shake(3); S.tone(80, 0.14, 'sine', 0.3, 0.5); if (f.in) { b.st = 'in'; b.hop = 0.25; b.ta = K.rnd(-3, 3); b.go = 1; b.run = false; b.gone = 1; G.pen.push({ k: b.k, x: b.x, y: b.y, a: b.a, f: 0, go: 1, mv: 0, ta: 0, hop: 0.3, sq: 0.3 }); if (G.pen.length > 30) G.pen.shift(); } else { b.st = 'down'; b.t = 0.9; b.vx = (b.tx - b.fx) * 0.35; b.vy = (b.ty - b.fy) * 0.35; } } else done = false;
      });
      if (done) { G.fly.splice(i, 1); f.a.forEach(function (b) { b.land = 0; }); if (f.in) score(f); else { G.missT++; if (!G.tut) say(L('おしい！ 柵の外', 'So close! Outside the fence'), 1.1); f.a.forEach(function (b) { G.an.forEach(function (o) { if (o !== b && Math.hypot(o.x - b.x, o.y - b.y) < 60) spook(o, b.x, b.y, 0.8); }); }); } }
    }
  }
  function score(f) {
    var n = f.a.length, s = 0; f.a.forEach(function (b) { s += kd(b).pt; }); var p = Math.round(s * n * f.m); G.score += p; G.got += n; G.best = Math.max(G.best, p); G.maxn = Math.max(G.maxn, n); G.hist.push([Math.round(G.t * 10) / 10, n, p]); var x = K.clamp(f.x1, 110, 310), big = n >= 5 || p >= 600, mid = n >= 3 || p >= 200;
    K.num(x, PEN.y - PEN.hh - 22, '+' + p, big ? '#ffd23a' : mid ? '#ffe89a' : '#fff', big ? 40 : mid ? 31 : 23, big ? 1.3 : 0.9); G.pen.forEach(function (q) { q.hop = 0.18 + Math.random() * 0.2; }); S.coin(Math.min(18, n * 3)); S.boom(0.4 + Math.min(0.6, n * 0.12)); G.gl = 0.6;
    var parts = []; if (n > 1) parts.push(L(n + '頭まとめて ×' + n, n + ' at once ×' + n)); if (f.m > 1) parts.push(f.m > 1.9 ? L('大遠投 ×2', 'Huge throw ×2') : L('遠投 ×1.5', 'Long throw ×1.5')); if (!parts.length && (f.a[0].k === 'bull' || f.a[0].k === 'gold')) parts.push(f.a[0].k === 'bull' ? L('暴れ牛をおさえた！', 'You tamed the bull!') : L('金の野生馬だ！', 'The golden mustang!')); if (parts.length) say(parts.join('　'), big ? 2 : 1.4);
    if (mid) { K.ring(f.x1, f.y1, '#ffe27a', big ? 170 : 110, 9, 0.5); K.sparks(f.x1, f.y1 - 10, '#ffd23a', big ? 46 : 20, big ? 380 : 260, -1.57, 2.6, 0.6); K.shake(big ? 13 : 8); K.stop(big ? 0.1 : 0.06); S.up(); }
    if (big) { K.slow(0.4, 0.4); K.flash('#fff0b0', 0.28); K.chunks(f.x1, f.y1, ['#ffce3d', '#ff6a5a', '#7ef0a0', '#fff'], 40, 260, 6, -1.57, 3); S.rare(4); G.pen.forEach(function (q) { q.hop = 0.45; }); }
    if (!G.done && G.score >= GOAL) { G.done = 1; S.win(); say(L('目標たっせい！ もっとかせごう', 'Goal reached! Keep going'), 2.4); }
  }

  /* ---- 1回の流れ ---- */
  var DAY = 165, GOAL = 3500;
  function plan() {
    var mid = K.shuffle([['ring', ['horse', 'horse', 'horse', 'horse']], ['mill', ['cow', 'cow', 'cow', 'calf']], ['mill', ['horse', 'horse', 'cow']], ['line', ['cow', 'calf', 'calf', 'calf', 'calf']], ['ring', ['horse', 'horse', 'horse']]]), b = K.shuffle([['mill', ['bull', 'calf', 'calf']], ['mill', ['bull', 'cow', 'cow']], ['mill', ['bull', 'horse', 'calf', 'calf']]]), j = function () { return K.rnd(-2, 2); };
    return [[10 + j(), 'line', ['cow', 'calf', 'calf', 'calf']], [22 + j(), mid[0][0], mid[0][1]], [34 + j(), b[0][0], b[0][1]], [45 + j(), 'gold'], [54 + j(), mid[1][0], mid[1][1]], [67 + j(), mid[2][0], mid[2][1]], [78 + j(), b[1][0], b[1][1]], [90 + j(), 'gold', ['horse', 'horse']], [100 + j(), mid[3][0], mid[3][1]], [112 + j(), b[2][0], b[2][1]], [129, 'stamp', 1], [143, 'stamp', 2]];
  }
  function event(e) {
    if (e[1] === 'gold') { G.phase = G.phase || ''; herd('cross', ['gold'].concat(e[2] || []), { y: K.rnd(220, 420) }); say(L('金の野生馬だ！ 走る先を囲め', 'Golden mustang! Loop ahead of it'), 2); [1318, 1568, 2093, 1568, 2093].forEach(function (f, i) { S.tone(f, 0.16, 'triangle', 0.07, 0, i * 0.09); }); cry('gold', 0.4); }
    else if (e[1] === 'stamp') { G.phase = 'stamp'; G.rum = 7; var sd = e[2] === 1 ? G.side : -G.side; G.wave = { sd: sd, n: e[2] === 1 ? 22 : 34, t: 1.6, i: 0, two: e[2] === 2 }; say(e[2] === 1 ? L('大暴走だ！ 大きく囲め！', 'STAMPEDE! Draw big loops!') : L('最後の大暴走だ！', 'The last stampede!'), 2.2); S.alert(); }
    else if (G.an.length < 15) herd(e[1], e[2]);
  }
  function stepWave(dt) { var w = G.wave; if (!w) return; w.t -= dt; if (w.t > 0) return; w.t = K.rnd(0.1, w.two ? 0.27 : 0.24); var k = K.pick(w.two ? ['cow', 'horse', 'calf', 'cow', 'calf'] : ['cow', 'calf', 'calf', 'cow', 'horse']); if (w.two && (w.i === 9 || w.i === 25)) k = 'gold'; if (w.i === 14) k = 'bull'; var h = herd('cross', [k], { sd: w.sd, y: 200 + ((w.i * 131) % 300) + K.rnd(-14, 14), sp: K.rnd(98, 116) + (k === 'gold' ? 50 : 0) }); G.an[G.an.length - 1].stamp = 1; if (++w.i >= w.n) G.wave = null; }
  function stepRider(dt) {
    var r = G.rd, g = G.grp, tx, ty, sp = 330, on = K.down && !K.press; if (r.sw > 0) r.sw = Math.max(0, r.sw - dt * 3);
    if (g) { var fx = on ? K.px : r.x, fy = on ? K.py : r.y, d = Math.hypot(fx - g.x, fy - g.y) || 1; if (on) { tx = fx + (fx - g.x) / d * 50; ty = fy + (fy - g.y) / d * 44 + 12; } else if (d > 135) { tx = g.x + (fx - g.x) / d * 125; ty = g.y + (fy - g.y) / d * 125; } else { tx = r.x; ty = r.y; } } else { if (!on || r.side === undefined) r.side = r.x < W / 2 ? 38 : W - 38; tx = r.side; ty = 640; sp = 210; }
    tx = K.clamp(tx, 24, W - 24); ty = K.clamp(ty, 170, 700); if (ty > PEN.y - PEN.hh - 24 && Math.abs(tx - PEN.x) < PEN.hw + 26) { if (r.y < PEN.y - PEN.hh - 20 && !g) { tx = r.side || 38; ty = r.y < 540 && Math.abs(r.x - tx) > 40 ? 548 : 640; } else if (r.y < PEN.y - PEN.hh - 20) ty = PEN.y - PEN.hh - 30; else tx = r.x < W / 2 ? 34 : W - 34; }
    var dx = tx - r.x, dy = ty - r.y, q = Math.hypot(dx, dy), v = Math.min(sp, q * 7); if (q > 3) { r.x += dx / q * v * dt; r.y += dy / q * v * dt; if (Math.abs(r.x - PEN.x) < PEN.hw + 20 && r.y > PEN.y - PEN.hh - 18) { if (Math.abs(r.x - PEN.x) > PEN.hw - 30) r.x = PEN.x + (r.x < PEN.x ? -1 : 1) * (PEN.hw + 20); else r.y = PEN.y - PEN.hh - 18; } }
    var fa = g ? Math.atan2(g.y - r.y, g.x - r.x) : G.path ? Math.atan2(K.py - r.y, K.px - r.x) : q > 20 ? Math.atan2(dy, dx) : r.x < W / 2 ? -0.5 : -2.6; if (v > 60 && !(g && v < 130)) fa = Math.atan2(dy, dx); r.a += K.clamp(K.angd(r.a, fa), -9 * dt, 9 * dt); r.run = v > 40; r.f += dt * (v > 40 ? 6 + v * 0.025 : 0); if (v > 120 && Math.random() < dt * 16) K.puff(r.x, r.y + 2, '#d9c090', 1, 24, 6, 0.45);
  }
  function stepPen(dt) { G.pen.forEach(function (p, i) { p.hop = Math.max(0, (p.hop || 0) - dt); p.sq = Math.max(0, (p.sq || 0) - dt); p.go -= dt; if (p.go <= 0) { p.go = K.rnd(1, 4); p.mv = Math.random() < 0.4; p.ta = K.rnd(-3.14, 3.14); } if (p.mv) { p.a += K.clamp(K.angd(p.a, p.ta), -2 * dt, 2 * dt); p.x += Math.cos(p.a) * 9 * dt; p.y += Math.sin(p.a) * 7 * dt; p.f += dt * 3.4; } for (var j = 0; j < i; j++) { var o = G.pen[j], dx = p.x - o.x, dy = (p.y - o.y) * 1.5, d = Math.hypot(dx, dy) || 1, m = 26; if (d < m) { var k = (m - d) / d * dt * 1.6; p.x += dx * k; p.y += dy * k * 0.7; o.x -= dx * k; o.y -= dy * k * 0.7; } } p.x = K.clamp(p.x, PEN.x - PEN.hw + 20, PEN.x + PEN.hw - 20); p.y = K.clamp(p.y, PEN.y - PEN.hh + 22, PEN.y + PEN.hh - 10); }); }
  function world(dt) { G.an.slice().forEach(function (b) { stepBeast(b, dt); }); G.an = G.an.filter(function (b) { return !b.gone; }); G.herds.forEach(function (h) { h.age += dt; }); stepPen(dt); G.loops.forEach(function (l) { l.t += dt; }); G.loops = G.loops.filter(function (l) { return l.t < 0.28; }); if (G.cut) { G.cut.t += dt; if (G.cut.t > 0.5) G.cut = null; } if (G.fhit > 0) G.fhit -= dt; if (G.gl > 0) G.gl -= dt; if (G.fix > 0) { G.fix -= dt; if (G.fix <= 0) { G.fence = 3; S.up(); } } }
  function finish() {
    var s = G.score, win = s >= GOAL, st = s >= GOAL * 2 ? 3 : s >= GOAL * 1.5 ? 2 : 1, left = GOAL - s;
    K.end({ win: win, stars: st, title: win ? (st > 2 ? L('牧場いちの投げ縄！', 'Best rope on the range!') : st > 1 ? L('みごとな牧童！', 'Fine roping!') : L('日暮れに間に合った！', 'Home by sundown!')) : L('日が暮れた…', 'The sun has set…'), sub: win ? (st < 3 ? L('次の星まで あと' + (Math.ceil(GOAL * (st > 1 ? 2 : 1.5)) - s) + '点', (Math.ceil(GOAL * (st > 1 ? 2 : 1.5)) - s) + ' to the next star') : '') : left < GOAL * 0.35 ? L('あと少し！ 目標まで ' + left + '点', 'So close! ' + left + ' short') : L('目標まで あと' + left + '点', left + ' points short'), score: s, unit: L('点', ' pts'), lines: [[L('柵に入れた数', 'Penned'), G.got + L('頭', '')], [L('いちばん多く一度に', 'Most at once'), G.maxn + L('頭', '')], [L('いちばんの一投', 'Best throw'), '+' + G.best], [L('縄が切れた', 'Ropes snapped'), G.snaps + L('回', '')]], tip: G.snaps > 5 ? L('コツ：矢印と反対へ引くと切れる。矢印の横へ指を動かして曲げよう', 'Tip: never pull against the arrow. Move beside it to turn them') : G.maxn < 3 ? L('コツ：3頭まとめると点は9倍。群れのまん中を大きく囲もう', 'Tip: three at once is worth 9x. Loop the middle of a herd') : L('コツ：遠くから投げるほど高得点。投げる先の動物も巻きこめる', 'Tip: long throws pay more and sweep up animals on the way') });
  }
  function start() { G.tut = 0; G.an = G.an.filter(function (b) { return b.st === 'rope' || b.st === 'fly'; }); G.t = 0; G.ev = plan(); herd('mill', ['calf', 'calf', 'calf'], { sd: -1, gx: 130, gy: 300 }); herd('mill', ['cow', 'cow', 'calf'], { sd: 1, gx: 290, gy: 390 }); herd('mill', ['horse', 'horse'], { sd: 1, gx: 300, gy: 220 }); G.an.forEach(function (b, i) { if (b.st === 'come') { b.x = b.hd.gx + K.rnd(-40, 40); b.y = b.hd.gy + K.rnd(-34, 34); b.st = 'roam'; } }); say(L('ぐるっと囲んで、柵へ放りこめ！', 'Loop them and fling them in!'), 2); }

  /* ---- 絵 ---- */
  var BG = {};
  function ground() {
    BG.sky = A.layer(W, 146, function (c) { var g = c.createLinearGradient(0, 40, 0, 136); g.addColorStop(0, '#7fbfe8'); g.addColorStop(1, '#fbe9bf'); c.fillStyle = g; c.fillRect(0, 0, W, 146); c.translate(0, 56); A.cloud(c, 70, 22, 22, 0.7); A.cloud(c, 342, 32, 17, 0.6); A.cloud(c, 210, 14, 13, 0.5); });
    BG.dusk = A.layer(W, 146, function (c) { var g = c.createLinearGradient(0, 30, 0, 136); g.addColorStop(0, '#5a4488'); g.addColorStop(0.5, '#d8607a'); g.addColorStop(1, '#ffb45e'); c.fillStyle = g; c.fillRect(0, 0, W, 146); c.translate(0, 56); [[70, 22, 46], [330, 34, 60], [210, 14, 40]].forEach(function (q) { c.fillStyle = 'rgba(255,190,150,.5)'; c.beginPath(); c.ellipse(q[0], q[1], q[2], 4, 0, 0, TAU); c.fill(); }); });
    BG.land = A.layer(W, H, function (c) {
      A.ridge(c, W, 140, 106, 11, '#9fb0b8', 4, 90); A.ridge(c, W, 150, 118, 7, '#a9bd8a', 9, 120);
      c.save(); c.beginPath(); c.moveTo(0, 126); for (var x = 0; x <= W; x += 10) c.lineTo(x, 126 + Math.sin(x * 0.02 + 1) * 2.4); c.lineTo(W, H); c.lineTo(0, H); c.closePath(); c.clip(); var g = c.createLinearGradient(0, 124, 0, H); g.addColorStop(0, '#d6d99a'); g.addColorStop(0.4, '#cdd48a'); g.addColorStop(1, '#c3cb7c'); c.fillStyle = g; c.fillRect(0, 120, W, 600); A.mottle(c, 0, 120, W, 600, 31, 0.1, 130);
      // 踏みかためた土：柵の前とまん中の道
      [[210, 590, 250, 74, 0.5], [210, 640, 190, 90, 0.75], [210, 470, 90, 90, 0.16], [120, 330, 90, 40, 0.13], [320, 250, 80, 34, 0.12]].forEach(function (q) { c.save(); c.translate(q[0], q[1]); c.scale(q[2], q[3]); var r = c.createRadialGradient(0, 0, 0.1, 0, 0, 1); r.addColorStop(0, 'rgba(226,200,146,' + q[4] + ')'); r.addColorStop(0.7, 'rgba(226,200,146,' + q[4] * 0.7 + ')'); r.addColorStop(1, 'rgba(226,200,146,0)'); c.fillStyle = r; c.beginPath(); c.arc(0, 0, 1, 0, TAU); c.fill(); c.restore(); });
      var r = A.rng(8), i, y; c.lineCap = 'round'; for (i = 0; i < 150; i++) { x = r() * W; y = 140 + r() * 560; if (Math.abs(x - 210) < 150 && y > 560) continue; c.strokeStyle = r() < 0.5 ? 'rgba(240,244,190,.5)' : 'rgba(130,150,70,.3)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y); c.lineTo(x + r() * 3 - 1.5, y - 4 - r() * 2); c.moveTo(x + 3, y); c.lineTo(x + 4 + r() * 2, y - 4); c.stroke(); } c.restore();
      // 遠くの納屋・水の塔・木（あわく）
      c.save(); c.globalAlpha = 0.9; A.tree(c, 20, 134, 26, 'round', 3, [128, 158, 92]); A.tree(c, 44, 132, 20, 'round', 6, [136, 164, 98]); A.tree(c, 398, 135, 28, 'round', 9, [128, 158, 92]); A.house(c, 92, 133, 30, '#b8604a', '#e2c9a8', { noChimney: 1 }); c.strokeStyle = '#8a6a4a'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(343, 133); c.lineTo(348, 112); c.moveTo(361, 133); c.lineTo(356, 112); c.moveTo(345, 124); c.lineTo(359, 124); c.stroke(); c.fillStyle = '#a88560'; K.rr(c, 343, 98, 18, 15, 2); c.fill(); c.fillStyle = '#c0705a'; c.beginPath(); c.moveTo(341, 99); c.lineTo(352, 91); c.lineTo(363, 99); c.closePath(); c.fill(); c.restore();
      // 左右の木の柵（遠い所はあわく）
      [6, W - 6].forEach(function (X) { for (var yy = 156; yy < 716; yy += 40) { c.fillStyle = 'rgba(60,40,20,.2)'; c.fillRect(X - 1, yy + 1, 7, 3); c.fillStyle = '#b98f5e'; c.fillRect(X - 2.5, yy - 16, 5, 18); c.fillStyle = '#d9b280'; c.fillRect(X - 2.5, yy - 16, 2, 18); } c.strokeStyle = '#b98f5e'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(X, 146); c.lineTo(X, 712); c.stroke(); });
      // 柵の中のわら
      c.fillStyle = '#ecd59c'; K.rr(c, PEN.x - PEN.hw - 2, PEN.y - PEN.hh, PEN.hw * 2 + 4, PEN.hh * 2 + 4, 12); c.fill(); for (i = 0; i < 90; i++) { x = PEN.x + (r() - 0.5) * PEN.hw * 1.9; y = PEN.y + (r() - 0.5) * PEN.hh * 1.7; c.strokeStyle = r() < 0.5 ? 'rgba(255,240,190,.8)' : 'rgba(190,150,80,.4)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - 0.5) * 12, y + (r() - 0.5) * 5); c.stroke(); }
    });
    BG.f = [0, 1, 2, 3].map(function (hp) { return [fence(hp, 0), fence(hp, 1)]; });
  }
  // 木の柵。hp 3〜0（3＝無きず）、front 1＝手前の列
  function fence(hp, front) {
    return A.layer(W, 190, function (c) {
      var x0 = PEN.x - PEN.hw - 6, x1 = PEN.x + PEN.hw + 6, y0 = 58, y1 = 58 + PEN.hh * 2 + 8, r = A.rng(5), i, n = 8, x; function post(x, y, h) { c.fillStyle = 'rgba(50,34,16,.25)'; c.beginPath(); c.ellipse(x + 4, y + 1, 8, 3, 0, 0, TAU); c.fill(); c.fillStyle = '#4a2c14'; K.rr(c, x - 5, y - h - 1.5, 10, h + 3, 2.5); c.fill(); var g = c.createLinearGradient(x - 4, 0, x + 4, 0); g.addColorStop(0, '#e0ab68'); g.addColorStop(0.5, '#b97c40'); g.addColorStop(1, '#85522a'); c.fillStyle = g; K.rr(c, x - 3.6, y - h, 7.2, h, 1.8); c.fill(); c.fillStyle = '#f2cd90'; c.beginPath(); c.ellipse(x, y - h + 1, 3.6, 1.7, 0, 0, TAU); c.fill(); }
      function rail(xa, ya, xb, yb) { c.lineCap = 'round'; c.strokeStyle = '#4a2c14'; c.lineWidth = 7.4; c.beginPath(); c.moveTo(xa, ya); c.lineTo(xb, yb); c.stroke(); c.strokeStyle = '#bd8246'; c.lineWidth = 4.8; c.stroke(); c.strokeStyle = '#e8b979'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(xa, ya - 1.2); c.lineTo(xb, yb - 1.2); c.stroke(); }
      var bad = hp === 3 ? [] : hp === 2 ? [2] : hp === 1 ? [2, 5] : [1, 2, 3, 4, 5]; if (!front) { for (i = 0; i < n; i++) { var xa = x0 + (x1 - x0) * i / n, xb = x0 + (x1 - x0) * (i + 1) / n; if (bad.indexOf(i) < 0) { rail(xa, y0 - 7, xb, y0 - 7); rail(xa, y0 - 17, xb, y0 - 17); } else { rail(xa, y0 - 17, xa + 12, y0 - 8 + r() * 4); rail(xb, y0 - 8, xb - 13, y0 - 2 + r() * 3); rail(xa + 6, y0 + 7 + r() * 8, xa + 25, y0 + 2 + r() * 12); } } for (i = 0; i <= n; i++) if (hp || i < 2 || i > 5) post(x0 + (x1 - x0) * i / n, y0, 23); [x0, x1].forEach(function (X) { rail(X, y0 - 8, X, y1 - 8); rail(X, y0 - 17, X, y1 - 17); for (i = 1; i < 4; i++) post(X, y0 + (y1 - y0) * i / 4, 22); }); } else { rail(x0, y1 - 7, x1, y1 - 7); rail(x0, y1 - 17, x1, y1 - 17); for (i = 0; i <= n; i++) post(x0 + (x1 - x0) * i / n, y1, 24); }
    });
  }
  function shade(c, x, y, r, a, k) { c.fillStyle = 'rgba(48,44,20,' + (k || 0.3) + ')'; c.beginPath(); c.ellipse(x, y, r * (0.72 + 0.28 * Math.abs(Math.cos(a))), r * (0.34 + 0.3 * Math.abs(Math.sin(a))), 0, 0, TAU); c.fill(); }
  // 縄：濃いふち＋本体＋より目
  function rope(c, pts, col, w, shut) { function p() { c.beginPath(); for (var i = 0; i < pts.length; i++) c[i ? 'lineTo' : 'moveTo'](pts[i][0], pts[i][1]); if (shut) c.closePath(); } c.lineCap = 'round'; c.lineJoin = 'round'; p(); c.strokeStyle = '#3a2410'; c.lineWidth = w + 3; c.stroke(); c.strokeStyle = col; c.lineWidth = w; c.stroke(); if (w > 3) { c.strokeStyle = 'rgba(110,64,20,.75)'; c.lineWidth = w * 0.42; c.setLineDash([3, 5]); c.stroke(); c.setLineDash([]); } }
  function sag(a, b, s) { var p = [], i, k; for (i = 0; i <= 10; i++) { k = i / 10; p.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + s * 4 * k * (1 - k)]); } return p; }
  function ropeCol(t) { return A.css(t < 0.5 ? A.mix([255, 226, 160], [255, 150, 40], t * 2) : A.mix([255, 150, 40], [255, 34, 24], t * 2 - 1)); }
  function neck(b) { var k = b.k === 'calf' ? 0.66 : b.k === 'bull' ? 1.12 : 1, f = (b.k === 'horse' || b.k === 'gold' ? 17 : 18) * k, z = (b.k === 'horse' || b.k === 'gold' ? 35 : 28) * k; return [b.x + Math.cos(b.a) * f, b.y + Math.sin(b.a) * f * SE - z * CE - (b.z || 0)]; }
  function drawBeast(c, b) {
    var y = b.y, z = (b.z || 0) + (b.hop > 0 ? Math.sin(Math.min(1, b.hop / 0.35) * 3.14) * 11 : 0); shade(c, b.x, b.y, kd(b).r * (1 - Math.min(0.35, (b.z || 0) / 260)), b.a, b.z ? 0.24 : 0.3);
    if (b.ring) { c.strokeStyle = '#5a3a00'; c.lineWidth = 6; c.beginPath(); c.ellipse(b.x, b.y - 2, kd(b).r + 5, (kd(b).r + 5) * 0.62, 0, 0, TAU); c.stroke(); c.strokeStyle = '#ffd52e'; c.lineWidth = 3.4; c.stroke(); }
    if (b.st === 'paw' || b.st === 'charge') { c.strokeStyle = '#e02a1a'; c.lineWidth = 3.5; c.beginPath(); c.ellipse(b.x, b.y - 2, 33 + 2 * Math.sin(G.t * 9), 21, 0, 0, TAU); c.stroke(); if (b.st === 'paw') { c.setLineDash([9, 8]); c.strokeStyle = 'rgba(224,42,26,.75)'; c.lineWidth = 4; c.beginPath(); c.moveTo(b.x, b.y + 10); c.lineTo(b.px, PEN.y - PEN.hh - 12); c.stroke(); c.setLineDash([]); } }
    var m = b.st === 'fly' ? 'air' : b.st === 'down' ? 'air' : b.brace ? 'brace' : b.run ? 'run' : 'walk', rot = b.st === 'fly' ? b.spin * (b.ft / b.fT) : 0, sx = b.brace ? Math.sin(K.t * 55) * 0.9 : 0; animal(c, b.k, m, b.f, b.a, b.x + sx, y, 1, z, rot);
    if (b.st === 'dizzy') for (var i = 0; i < 3; i++) { var a = K.t * 4 + i * 2.1, n = neck(b); K.star(c, n[0] + Math.cos(a) * 15, n[1] - 15 + Math.sin(a) * 5, 5, true); } if (b.st === 'paw') { n = neck(b); K.text(c, '!', n[0], n[1] - 30, 26, '#ff3a24', 'center', '#fff'); }
  }
  function drawGrp(c, g) {
    var on = K.down && !K.press && K.state === 'play', h = hand(), R = gr(g.a.length), T = K.clamp(g.T, 0, 1), col = ropeCol(T), dx = (on ? K.px : h[0]) - g.x, dy = (on ? K.py : h[1]) - g.y + 12, d = Math.hypot(dx, dy) || 1, ns = g.a.map(neck), mx = 0, my = 0, jit = T > 0.5 ? Math.sin(K.t * 70) * (T - 0.4) * 4 : 0; ns.forEach(function (n) { mx += n[0] / ns.length; my += n[1] / ns.length; }); var kx = mx + dx / d * Math.min(R + 13, d * 0.5), ky = my + dy / d * Math.min(R * 0.7 + 10, d * 0.5), w = 4 + T * 1.6;
    ns.forEach(function (n, i) { var b = g.a[i], r = b.k === 'calf' ? 6.5 : b.k === 'bull' ? 11 : 8.5; rope(c, sag([kx, ky], n, 2), col, 2.6); c.strokeStyle = '#3a2410'; c.lineWidth = 5; c.beginPath(); c.ellipse(n[0], n[1] + 2, r, r * 0.6, 0, 0, TAU); c.stroke(); c.strokeStyle = col; c.lineWidth = 2.8; c.stroke(); });
    var nx = -dy / d, ny = dx / d, sl = (1 - g.q) * 16, m = [kx, ky]; if (on) { var f = [K.px, K.py], p = sag(m, f, sl); p.forEach(function (q, i) { var k = Math.sin(i / 10 * 3.14); q[0] += nx * jit * k; q[1] += ny * jit * k; }); rope(c, p, col, w); rope(c, sag(f, h, 6), col, w * 0.85); c.strokeStyle = 'rgba(58,36,16,.9)'; c.lineWidth = 6; c.beginPath(); c.arc(f[0], f[1], 10, 0, TAU); c.stroke(); c.strokeStyle = col; c.lineWidth = 3; c.stroke(); } else rope(c, sag(m, h, 10 + sl), col, w);
  }
  // 走る向きの矢印。赤＝引っぱり合い、白＝横、金＝引く向きと同じ
  function arrow(c, g) { var R = gr(g.a.length) + 34, x = g.x + Math.cos(g.u) * R, y = g.y - 8 + Math.sin(g.u) * R * 0.9, bad = g.q > 0.15 && g.c < -0.3, col = bad ? '#ff3a24' : g.c > 0.45 ? '#ffd52e' : '#fff'; function sh(a, X, Y, al, cl) { c.save(); c.globalAlpha = al; c.translate(X, Y); c.rotate(a); c.beginPath(); c.moveTo(24, 0); c.lineTo(4, -15); c.lineTo(4, -7); c.lineTo(-13, -7); c.lineTo(-13, 7); c.lineTo(4, 7); c.lineTo(4, 15); c.closePath(); c.lineJoin = 'round'; c.strokeStyle = '#2a1a0a'; c.lineWidth = 5; c.stroke(); c.fillStyle = cl; c.fill(); c.restore(); } if (g.warn) sh(g.wu, g.x + Math.cos(g.wu) * R, g.y - 8 + Math.sin(g.wu) * R * 0.9, 0.55, '#ff8a6a'); sh(g.u, x, y, 1, col); }
  function drawAim(c, g) {
    var o = g.aim; if (!o || !o.ok) return; var on = K.down && !K.press; if (!on) return; var col = o.in ? '#ffd52e' : '#ffffff', i, k, d = Math.hypot(o.x - g.x, o.y - g.y), h = 34 + d * 0.16, r = 15 + gr(g.a.length) * 0.8; if (!o.in) c.globalAlpha = 0.6; for (var q = 0; q < 2; q++) { c.fillStyle = q ? col : '#3a2410'; for (i = 1; i < 11; i++) { k = i / 11; c.beginPath(); c.arc(g.x + (o.x - g.x) * k, g.y - 10 + (o.y - g.y + 10) * k - 4 * h * k * (1 - k), (q ? 3.2 : 4.8) - k * 0.6, 0, TAU); c.fill(); } c.strokeStyle = q ? col : '#3a2410'; c.lineWidth = q ? 3.4 : 6.4; c.beginPath(); c.ellipse(o.x, o.y, r, r * 0.6, 0, 0, TAU); c.stroke(); } c.globalAlpha = 1;
  }
  function drawPath(c) {
    var p = G.path; if (!p) return; var n = p.length, x = K.px, y = K.py, gap = Math.hypot(x - p[0][0], y - p[0][1]), can = G.plen > 90 && gap < G.plen * 0.55 && n > 5 && area(p) > 700, cnt = 0, long = G.plen > ROPE * 0.82;
    if (can) { c.fillStyle = 'rgba(255,222,90,.2)'; c.beginPath(); p.forEach(function (q, i) { c[i ? 'lineTo' : 'moveTo'](q[0], q[1]); }); c.closePath(); c.fill(); c.strokeStyle = 'rgba(58,36,16,.7)'; c.lineWidth = 4.5; c.setLineDash([6, 7]); c.beginPath(); c.moveTo(x, y); c.lineTo(p[0][0], p[0][1]); c.stroke(); c.strokeStyle = '#ffe27a'; c.lineWidth = 2.4; c.stroke(); c.setLineDash([]); }
    var h = hand(); rope(c, sag(h, p[0], 18), '#e8c98c', 2.6); rope(c, p.concat([[x, y]]), long ? '#ffb45a' : '#ffe2a0', 4.6); c.fillStyle = '#3a2410'; c.beginPath(); c.arc(p[0][0], p[0][1], 9.5, 0, TAU); c.fill(); c.fillStyle = can ? '#ffd52e' : '#fff'; c.beginPath(); c.arc(p[0][0], p[0][1], 6.5, 0, TAU); c.fill();
    G.an.forEach(function (b) { if (b.ring) cnt++; }); if (cnt) { var mnx = 999, mxx = 0, mny = 999, mxy = 0; p.forEach(function (q) { mnx = Math.min(mnx, q[0]); mxx = Math.max(mxx, q[0]); mny = Math.min(mny, q[1]); mxy = Math.max(mxy, q[1]); }); var bx = K.clamp((mnx + mxx) / 2, 40, W - 40), by = mny - 26 < 118 ? mxy + 28 : mny - 26; c.fillStyle = '#3a2410'; K.rr(c, bx - 33, by - 17, 66, 34, 17); c.fill(); c.fillStyle = '#ffd52e'; K.rr(c, bx - 31, by - 15, 62, 30, 15); c.fill(); K.text(c, cnt + L('頭', ''), bx, by + 1, 19, '#3a2410'); }
  }
  function marks() { var p = G.path, ok = p && G.plen > 90 && p.length > 5, l = ok && p.concat([[K.px, K.py]]); if (ok && (Math.hypot(K.px - p[0][0], K.py - p[0][1]) > G.plen * 0.55 || area(l) < 700)) ok = false; G.an.forEach(function (b) { b.ring = ok ? hitIn(l, b) : false; }); }
  G = {
    id: 'lasso', name: L('投げ縄', 'Lasso'), pitch: L('牛や馬を指でぐるっと囲み、引いて曲げて、\n柵の中へ放りこむ。', 'Circle the herd with your finger, turn\nit, then fling it into the pen.'), unit: L('点', ''),
    stages: [{ n: L('夕暮れの牧場', 'Ranch at sundown'), goal: L('日暮れまでに ' + GOAL + '点', GOAL + ' points before sunset'), star: L(GOAL * 1.5 + '点で星2つ、' + GOAL * 2 + '点で星3つ', '2 stars at ' + GOAL * 1.5 + ', 3 at ' + GOAL * 2) }],
    help: [
      { s: 1, t: L('指で輪をかくと、中の動物に縄がかかる', 'Draw a loop. Every animal inside it is roped'), icon: function (c) { shade(c, 0, 12, 15, 0); animal(c, 'calf', 'run', 1, 0, 0, 14, 1.05); rope(c, [[-24, 2], [-17, -17], [2, -23], [21, -15], [25, 4], [14, 20], [-6, 23], [-21, 14]], '#ffe2a0', 3.6, 1); } },
      { s: 1, t: L('矢印と逆に引くと縄が切れる。\n横へ引いて曲げる', 'Pulling against the arrow snaps the rope. Pull sideways'), icon: function (c) { G.help.ar = G.help.ar || { a: [1], u: 0, x: -44, y: 8, q: 1, c: 0 }; arrow(c, { a: [1], x: -36, y: -4, u: 0, q: 1, c: 1 }); rope(c, sag([-6, 6], [16, 26], 2), '#ff5a34', 4); } },
      { s: 1, t: L('点々が柵に入ったら指を離す。放りこめる', 'Lift your finger when the dots reach the pen'), icon: function (c) { c.drawImage(BG.f[3][0], 80, 30 * 2, 130, 60 * 2, -28, -12, 58, 40); c.fillStyle = '#ffb400'; for (var i = 0; i < 6; i++) { c.beginPath(); c.arc(-26 + i * 7, 2 - 26 * Math.sin((i + 1) / 7 * 3.1), 3, 0, TAU); c.fill(); } } },
      { s: 1, t: L('まとめるほど倍々。でも重くて切れやすい', 'More at once multiplies points, but it gets heavy'), icon: function (c) { K.text(c, '×3', 0, 0, 30, '#ffb400', 'center', '#5a2c00'); } },
      { s: 1, t: L('赤い牛は柵をこわす。100点', 'The red bull breaks the fence. Pen it for 100'), icon: function (c) { animal(c, 'bull', 'run', 2, 0.3, -2, 20, 0.72); } }],
    setup: function () { ground(); G.reset(); G.idleOn = 1; },
    reset: function () {
      G.an = []; G.pen = []; G.herds = []; G.fly = []; G.loops = []; G.path = null; G.grp = null; G.cut = null; G.msg = null; G.t = 0; G.tut = 0; G.hid = 0; G.score = 0; G.got = 0; G.best = 0; G.maxn = 0; G.maxc = 0; G.snaps = 0; G.catches = 0; G.throws = 0; G.miss = 0; G.missT = 0; G.swept = 0; G.lost = 0; G.nsnap = 0; G.done = 0; G.fence = 3; G.fix = 0; G.fhit = 0; G.gl = 0; G.wait = 0; G.phase = ''; G.wave = null; G.rum = 0; G.hist = []; G.ev = []; G.sawBull = 0; G.low = 0; G.side = Math.random() < 0.5 ? -1 : 1; G.over = 0; G.rd = { x: 382, y: 640, a: -2.4, f: 0, sw: 0 };
      herd('ring', ['horse', 'horse', 'horse', 'horse'], { gx: 210, gy: 202 }); G.an.forEach(function (b, i) { var a = i * 1.571; b.x = 210 + Math.cos(a) * 62; b.y = 202 + Math.sin(a) * 62; b.a = a + 1.57; b.st = 'roam'; b.hd.sp = 1; }); K.music({ bpm: 112, root: 55, bass: [0, null, null, 7, null, null, 0, null, 0, null, null, 7, null, 5, 4, null], arp: [12, null, 16, null, 19, null, 16, 19, 12, null, 16, null, 21, 19, 16, null], kick: [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0], hat: [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0], prog: [0, 0, 5, 0, 7, 5, 0, 0] });
    },
    guide: function () {
      G.an = []; G.tut = 1; function circ(x, y, r) { var p = []; for (var i = 0; i <= 12; i++) { var a = -0.4 + i / 12 * 6.283; p.push([x + Math.cos(a) * r, y + Math.sin(a) * r * 0.86]); } return p; } function calves() { G.an = G.an.filter(function (b) { return b.st === 'fly'; }); [[182, 330, 0.3], [232, 322, 2.7], [208, 364, -0.6]].forEach(function (q) { var b = put('calf', q[0], q[1], q[2]); b.hx = q[0]; b.hy = q[1]; }); } function cow() { G.an = G.an.filter(function (b) { return b.st === 'fly'; }); G.an.push(beast('cow', 200, 330, -1.57)); } var n0 = 0;
      return [
        { say: function () { return G.grp ? L('そのまま柵へ引いて、離す！', 'Now drag to the pen and let go!') : L('子牛3頭を、ぐるっと囲もう', 'Draw a loop around the calves'); }, y: 90, enter: function () { G.tut = 1; calves(); G.rd.x = 382; }, hand: function () { return G.grp ? { k: 'drag', p: [[G.grp.x, G.grp.y + 30], [210, 520], [210, 640]], v: 0.6 } : { k: 'drag', p: circ(208, 334, 66), v: 0.42 }; }, done: function () { if (!G.grp && !G.fly.length && !G.pen.length && !K.down && (G.an.length < 3 || G.an.some(function (b) { return b.st === 'roam' && Math.hypot(b.x - b.hx, b.y - b.hy) > 6; }))) calves(); return G.pen.length > 0; }, ok: L('3頭まとめて！ 点は3倍', 'Three at once! Triple points') },
        { say: function () { return G.grp ? L('矢印の横へ引いて、曲げて柵へ', 'Pull sideways to turn it, then to the pen') : L('次は牛。逆へ走る力が強い', 'Now a cow. It pulls the other way'); }, y: 90, enter: function () { G.tut = 2; n0 = G.pen.length; cow(); }, hand: function () { var g = G.grp; if (!g) return { k: 'drag', p: circ(200, 324, 50), v: 0.45 }; return { k: 'drag', p: [[g.x + 40, g.y], [Math.min(385, g.x + 150), g.y + 20], [Math.min(385, g.x + 140), g.y + 150], [220, 640]], v: 0.45 }; }, done: function () { if (!G.grp && !G.fly.length && G.pen.length === n0 && !G.an.some(function (b) { return b.st === 'spook' || b.st === 'down' || b.st === 'roam'; })) cow(); if (!G.grp) G.an.forEach(function (b) { if (b.st === 'roam' && Math.hypot(b.x - 200, b.y - 330) > 4 && !K.down) { b.x = 200; b.y = 330; b.a = -1.57; } }); return G.pen.length > n0; }, ok: L('うまい！ 横に引けば切れない', 'Nice! Sideways never snaps') },
        { say: L('赤い牛は柵をこわす。先に捕まえろ！', 'Red bulls break the fence. Rope them first!'), y: 90, enter: function () { G.tut = 3; G.an = [beast('bull', 210, 300, 1.2)]; G.demo = 0; cry('bull', 0.1); }, mark: function () { return [210, 290]; }, done: function () { return K.gd && K.gd.t > 2.6; }, last: 1, ok: L('さあ、日暮れまでに集めよう！', 'Round them up before sunset!') }];
    },
    onGuided: function () { G.pen = []; G.score = G.got = G.best = G.maxn = G.snaps = G.catches = G.throws = G.miss = 0; G.hist = []; G.grp = null; G.path = null; G.done = 0; G.fence = 3; start(); }, onGo: function () { start(); },
    update: function (dt) {
      G.fr = (G.fr || 0) + 1; if (G.tut && G.fr % 3 === 0) warm(); marks(); if (G.wait > 0) { G.wait -= dt; if (G.wait <= 0 && K.down && !K.press && !G.grp && !G.path) begin(K.px, K.py); } if (G.msg) { G.msg.t0 += dt; if (G.msg.t0 > G.msg.t) G.msg = null; }
      if (!G.tut) { G.t += dt; while (G.ev.length && G.t >= G.ev[0][0]) event(G.ev.shift()); stepWave(dt); if (G.rum > 0) { G.rum -= dt; if (Math.random() < dt * 9) { K.shake(2.2); S.noise(110, 0.25, 0.22, 0.8, 'lowpass'); } } var n = G.an.filter(function (b) { return b.st !== 'cross'; }).length; if (n < 8 && G.phase !== 'stamp') { G.low += dt; if (G.low > 2.6) { G.low = 0; herd('mill', K.pick([['calf', 'calf', 'calf'], ['cow', 'cow', 'calf'], ['horse', 'horse'], ['cow', 'calf', 'calf']])); } } else G.low = 0; K.heat = G.phase === 'stamp' ? 1 : K.clamp(0.2 + G.t / DAY * 0.6 + (G.grp ? 0.2 : 0), 0, 1); }
      world(dt); if (G.grp) stepGrp(G.grp, dt); stepFly(dt); stepRider(dt);
      if (!G.tut && G.t >= DAY && !G.over) { G.over = 1; if (G.grp) { var g = G.grp; g.a.forEach(function (b) { b.st = 'spook'; b.t = 3; b.ta = g.u; }); G.grp = null; } G.path = null; } if (G.over && !G.fly.length) { G.over += dt; if (G.over > 1.9) finish(); }
    },
    idle: function (dt) { if (K.state === 'title') { G.t += dt; G.an.forEach(function (b) { if (b.hd) b.hd.age = 0; }); } marks(); G.path = null; world(dt); stepFly(dt); stepRider(dt); warm(); },
    onDown: function (x, y) { if (G.over) return; if (G.grp || G.wait > 0) return; begin(x, y); }, onMove: function (x, y) { if (G.path) pathAdd(x, y); },
    onUp: function (x, y) {
      if (G.path) { var p = G.path; G.path = null; if (G.plen > 90 && p.length > 5 && Math.hypot(x - p[0][0], y - p[0][1]) < G.plen * 0.55 && area(p) > 700) close(p, x, y); return; }
      var g = G.grp; if (g) { var o = aim(g); if (o.ok) toss(g, o); else { G.rd.side = undefined; } }
    },
    onCancel: function () { G.path = null; },
    draw: function (c) {
      var pr = K.clamp(G.t / DAY, 0, 1), i, dk = K.state === 'title' ? 0.35 : K.clamp((pr - 0.25) / 0.7, 0, 1); A.put(c, BG.sky, 0, 0); if (dk > 0) { c.globalAlpha = dk; A.put(c, BG.dusk, 0, 0); c.globalAlpha = 1; } var sx = 300 - pr * 60, sy = 70 + pr * 56; A.glow(c, sx, sy, 46, '#ffd27a', 0.7); c.fillStyle = dk > 0.6 ? '#ffdf9a' : '#fff6d0'; c.beginPath(); c.arc(sx, sy, 11, 0, TAU); c.fill();
      if (K.shakeA > 0) { c.fillStyle = '#cbd286'; c.fillRect(0, 132, W, H); } c.save(); K.cam(c); A.put(c, BG.land, 0, 0); if (dk > 0.02) { c.fillStyle = 'rgba(255,120,50,' + 0.15 * dk + ')'; c.fillRect(-20, 100, W + 40, H); }
      var g = G.grp, fh = BG.f[G.fence] || BG.f[3], gold = G.gl > 0 || g && g.aim && g.aim.in && g.aim.ok && K.down; if (gold) { c.fillStyle = 'rgba(255,214,60,.35)'; K.rr(c, PEN.x - PEN.hw, PEN.y - PEN.hh, PEN.hw * 2, PEN.hh * 2, 10); c.fill(); }
      G.loops.forEach(function (l) { var k = l.t / 0.28, z = l.n ? 1 - k * k * 0.75 : 1 - k * 0.3; c.globalAlpha = 1 - k * k; rope(c, l.p.map(function (q) { return [l.cx + (q[0] - l.cx) * z, l.cy + (q[1] - l.cy) * z]; }), l.n ? '#ffd52e' : '#d9c79c', 4.6, 1); c.globalAlpha = 1; });
      var dr = G.an.filter(function (b) { return b.st !== 'fly'; }), R = G.rd, low = R.y > PEN.y - PEN.hh - 16; if (!low) dr.push(R); dr.sort(function (a, b) { return a.y - b.y; }); function rd() { shade(c, R.x, R.y, 25, R.a); animal(c, 'ride', R.run ? 'run' : 'walk', R.f, R.a, R.x, R.y, 1, 0); if (!G.grp && !G.cut && !G.path && G.wait <= 0) { var h = hand(), a = K.t * 7; c.strokeStyle = '#3a2410'; c.lineWidth = 4.4; c.beginPath(); c.ellipse(h[0] + Math.cos(a) * 3, h[1] - 26, 21, 7.5, Math.sin(a) * 0.2, 0, TAU); c.moveTo(h[0], h[1]); c.lineTo(h[0] + Math.cos(a) * 20, h[1] - 26 + Math.sin(a) * 7); c.stroke(); c.strokeStyle = '#ffe2a0'; c.lineWidth = 2.2; c.stroke(); } }
      dr.forEach(function (b) { if (b === R) rd(); else drawBeast(c, b); });
      var js = G.fhit > 0 ? Math.sin(G.fhit * 60) * 4 * G.fhit : 0; c.drawImage(fh[0], 0, PEN.y - PEN.hh - 58 + js, W, 190); G.pen.sort(function (a, b) { return a.y - b.y; }); G.pen.forEach(function (p) { shade(c, p.x, p.y, kd(p).r * 0.76, p.a, 0.25); animal(c, p.k, 'walk', p.mv ? p.f : 0, p.a, p.x, p.y, 0.74, p.hop > 0 ? Math.sin(Math.min(1, p.hop / 0.36) * 3.14) * 12 : 0); }); c.drawImage(fh[1], 0, PEN.y - PEN.hh - 58, W, 190); if (gold) { c.strokeStyle = '#ffd52e'; c.lineWidth = 3.5; K.rr(c, PEN.x - PEN.hw - 12, PEN.y - PEN.hh - 26, PEN.hw * 2 + 24, PEN.hh * 2 + 40, 14); c.stroke(); }
      if (low) rd(); K.drawDebris(c); if (G.cut) { var h = hand(), k = G.cut.t / 0.5; c.globalAlpha = 1 - k; rope(c, sag(h, [h[0] + (G.cut.x - h[0]) * 0.5 * (1 - k), h[1] + (G.cut.y - h[1]) * 0.5 * (1 - k)], 30 * k), '#ff7a4a', 3.6); c.globalAlpha = 1; }
      if (g) { drawGrp(c, g); if (G.tut !== 1) arrow(c, g); drawAim(c, g); } drawPath(c); G.an.forEach(function (b) { if (b.st === 'fly') drawBeast(c, b); }); K.drawFx(c); K.drawNums(c);
      if (g && g.aim && g.aim.in && g.aim.ok && K.down && G.throws < 6) K.text(c, L('いま離せ！', 'Let go!'), PEN.x, PEN.y + 4, 22, '#fff', 'center', '#7a3a00'); c.restore();
    },
    hud: function (c) {
      c.fillStyle = '#3b2416'; c.fillRect(0, 0, W, 58); c.fillStyle = '#5a3a22'; c.fillRect(0, 0, W, 3); c.fillStyle = '#c99556'; c.fillRect(0, 56, W, 2.5); K.text(c, L('得点', 'Score'), 12, 15, 13, '#e9cf9c', 'left'); K.text(c, G.score.toLocaleString(), 12, 38, 25, '#ffd52e', 'left', null, 92);
      var x = 112, w = 176, f = K.clamp(G.score / (GOAL * 2), 0, 1), nx = G.score < GOAL ? GOAL : G.score < GOAL * 1.5 ? GOAL * 1.5 : GOAL * 2; K.text(c, G.score >= GOAL * 2 ? L('星3つ！', '3 stars!') : (G.score < GOAL ? L('目標 ', 'Goal ') : L('次の星 ', 'Next star ')) + nx + L('　あと', ' · ') + Math.max(0, nx - G.score) + L('', ' to go'), x, 15, 13, '#f3e3c2', 'left', null, w + 8); c.fillStyle = '#1f120a'; K.rr(c, x, 32, w, 12, 6); c.fill(); if (f > 0.02) { c.fillStyle = G.score >= GOAL ? '#6fd06a' : '#ffb02e'; K.rr(c, x + 1.5, 33.5, Math.max(9, (w - 3) * f), 9, 4.5); c.fill(); } [0.5, 0.75, 1].forEach(function (k, i) { K.star(c, x + w * k - (i === 2 ? 4 : 0), 38, 9, G.score >= GOAL * [1, 1.5, 2][i]); });
      var t = Math.max(0, Math.ceil(DAY - G.t)); K.text(c, L('日暮れまで', 'Time'), W - 12, 15, 13, '#e9cf9c', 'right'); K.text(c, Math.floor(t / 60) + ':' + ('0' + t % 60).slice(-2), W - 12, 38, 22, t < 20 ? '#ff9a6a' : '#fff', 'right'); 
      for (var i = 0; i < 3; i++) { var X = 306 + i * 13, on = i < G.fence; c.fillStyle = on ? '#e0ab68' : '#5a4030'; c.fillRect(X, 30, 3, 14); c.fillRect(X + 6, 30, 3, 14); c.fillRect(X - 1, 33, 11, 2.6); c.fillRect(X - 1, 38.5, 11, 2.6); } K.text(c, L('柵', 'Fence'), 322, 15, 13, G.fence < 2 ? '#ff9a6a' : '#e9cf9c', 'center', null, L(30, 42));
      var m = G.msg; if (m && !K.gd && K.state === 'play') { var a = Math.min(1, m.t0 / 0.12, (m.t - m.t0) / 0.25); c.globalAlpha = Math.max(0, a); K.font(c, 18, 900); var tw = Math.min(W - 24, c.measureText(m.s).width + 32); c.fillStyle = m.bad ? 'rgba(150,26,16,.93)' : 'rgba(48,30,16,.92)'; K.rr(c, W / 2 - tw / 2, 70, tw, 36, 18); c.fill(); K.text(c, m.s, W / 2, 89, 18, m.bad ? '#fff' : '#ffe27a', 'center', null, tw - 24); c.globalAlpha = 1; }
    }
  };
  // 題の画面の間に、よく使う絵から少しずつ作っておく（遊んでいる間の引っかかりを防ぐ）
  var todo = null; function warm() { if (!todo) { todo = []; [['ride', 'walk'], ['calf', 'walk'], ['calf', 'run'], ['cow', 'run'], ['cowb', 'run'], ['ride', 'run'], ['cow', 'walk'], ['cowb', 'walk'], ['calf', 'air'], ['cow', 'air'], ['cowb', 'air'], ['horse', 'run'], ['cow', 'brace'], ['cowb', 'brace'], ['bull', 'walk'], ['bull', 'run'], ['horse', 'walk'], ['horse', 'air'], ['horse', 'brace'], ['bull', 'brace'], ['bull', 'air'], ['gold', 'run'], ['gold', 'brace'], ['gold', 'air'], ['calf', 'brace'], ['gold', 'walk']].forEach(function (q) { for (var u = 0; u < 9; u++) for (var f = 0; f < NF[q[1]]; f++) todo.push([q[0], q[1], f, u]); }); todo.reverse(); } for (var n = 0; n < 40 && todo.length; n++) { var t = todo.pop(), m = made; make(t[0], t[1], t[2], t[3]); if (made > m) break; } }
  G.warm = warm; G.PEN = PEN; G.kd = kd; G.aimOf = aim; G.spr = SPR; G.DAY = DAY; G.GOAL = GOAL;
  K.run(G);
})();
