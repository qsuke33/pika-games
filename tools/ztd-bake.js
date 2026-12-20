/* ぞろぞろゾンビ TD のキャラの絵を作るツール（3Dの自作モデル → 斜め上から見た2Dの絵）。crowd-bake.js をもとに、人体をなめらかな形にし直したもの。
   使い方（Linux）：
     cd tools && npm i three@0.162.0 gl @napi-rs/canvas
     xvfb-run -a node ztd-bake.js /tmp/ztd-raw        … 2倍の大きさで書き出す
     python3 ztd-pack.py /tmp/ztd-raw ../js/games/ztd  … 半分に縮めて保存
   体：胴・腰・手足は回転体（LatheGeometry）で筋肉のふくらみをつけ、表面に少しゆがみを足す。すべての模様に凹凸（バンプ）をつける。
   モデル・模様はすべてコードで作った自作。外部の3Dモデル・テクスチャ素材は使っていない。 */
const THREE = require('three');
const { createCanvas } = require('@napi-rs/canvas');
const fs = require('fs'), path = require('path');
const OUT = process.argv[2] || '/tmp/ztd-raw'; fs.mkdirSync(OUT, { recursive: true });
let seed = 4242; const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
Math.random = rnd;

const MAXS = 1024;
const gl = require('gl')(MAXS, MAXS, { preserveDrawingBuffer: true, antialias: false, alpha: true, premultipliedAlpha: true });
const RS = gl.getExtension('STACKGL_resize_drawingbuffer');
const fake = { width: MAXS, height: MAXS, style: {}, addEventListener() {}, removeEventListener() {}, getContext: () => gl };
const R = new THREE.WebGLRenderer({ canvas: fake, context: gl, alpha: true, premultipliedAlpha: true });
R.setPixelRatio(1); R.setClearColor(0x000000, 0); R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.25; R.outputColorSpace = THREE.SRGBColorSpace;
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
function setSize(w, h) { fake.width = w; fake.height = h; RS.resize(w, h); R.setSize(w, h, false); }
function grab(w, h) {
  const px = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
  const out = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const s = ((h - 1 - y) * w + x) * 4, d = (y * w + x) * 4, a = px[s + 3]; if (a) { const k = 255 / a; out[d] = px[s] * k; out[d + 1] = px[s + 1] * k; out[d + 2] = px[s + 2] * k; out[d + 3] = a; } }
  return out;
}
function savePNG(name, w, h, cells) { const cv = createCanvas(w, h), g = cv.getContext('2d'); cells.forEach(c => { const id = g.createImageData(c.w, c.h); id.data.set(c.data); g.putImageData(id, c.x, c.y); }); fs.writeFileSync(path.join(OUT, name + '.png'), cv.toBuffer('image/png')); }

// ---------- 模様（色＋凹凸） ----------
function texOf(w, h, fn, rep) {
  const cv = createCanvas(w, h), g = cv.getContext('2d'); fn(g, w, h);
  const d = g.getImageData(0, 0, w, h).data;
  const t = new THREE.DataTexture(new Uint8Array(d.buffer.slice(0)), w, h, THREE.RGBAFormat);
  t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; if (rep) t.repeat.set(rep[0], rep[1]); t.needsUpdate = true;
  // 凹凸用：明るさの白黒（色空間なし）
  const b = new Uint8Array(w * h * 4); for (let i = 0; i < w * h; i++) { const v = (d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11) | 0; b[i * 4] = b[i * 4 + 1] = b[i * 4 + 2] = v; b[i * 4 + 3] = 255; }
  const bt = new THREE.DataTexture(b, w, h, THREE.RGBAFormat); bt.wrapS = bt.wrapT = THREE.RepeatWrapping; if (rep) bt.repeat.set(rep[0], rep[1]); bt.magFilter = THREE.LinearFilter; bt.minFilter = THREE.LinearMipmapLinearFilter; bt.generateMipmaps = true; bt.needsUpdate = true;
  t.userData.bump = bt; return t;
}
// 模様つきの材質（凹凸の強さ bs）
function MT(t, o) { o = Object.assign({}, o || {}); const bs = o.bs; delete o.bs; const m = new THREE.MeshStandardMaterial(Object.assign({ map: t, roughness: .85 }, o)); if (t && t.userData.bump && bs !== 0) { m.bumpMap = t.userData.bump; m.bumpScale = bs || 1.2; } return m; }
const M = (o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: .85 }, o));
function speckle(g, w, h, base, n, a) { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { const v = rnd(); g.fillStyle = v < .5 ? `rgba(0,0,0,${a * rnd()})` : `rgba(255,255,255,${a * .5 * rnd()})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2); } }
function grime(g, w, h, a) { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(30,20,10,0)'); gr.addColorStop(1, `rgba(30,20,10,${a})`); g.fillStyle = gr; g.fillRect(0, 0, w, h); for (let i = 0; i < 10; i++) { const x = rnd() * w, y = rnd() * h, r = 6 + rnd() * 16, gg = g.createRadialGradient(x, y, 0, x, y, r); gg.addColorStop(0, `rgba(40,30,18,${a * .5})`); gg.addColorStop(1, 'rgba(40,30,18,0)'); g.fillStyle = gg; g.fillRect(x - r, y - r, r * 2, r * 2); } }
function bloodSpots(g, w, h, n, big) {
  for (let i = 0; i < n; i++) {
    const x = rnd() * w, y = rnd() * h, r = (big ? 5 : 2) + rnd() * (big ? 12 : 6);
    const gg = g.createRadialGradient(x, y, 0, x, y, r); gg.addColorStop(0, `rgba(${45 + rnd() * 30},0,2,.95)`); gg.addColorStop(.7, `rgba(${90 + rnd() * 40},${rnd() * 6},${rnd() * 6},.85)`); gg.addColorStop(1, 'rgba(110,0,0,0)'); g.fillStyle = gg; g.beginPath(); g.ellipse(x, y, r, r * (.6 + rnd() * .6), rnd() * 3, 0, 7); g.fill();
    if (rnd() < .5) { g.fillStyle = 'rgba(80,0,2,.85)'; g.fillRect(x - .7, y, 1.2 + rnd(), r * (1 + rnd() * 1.5)); }
  }
}
// 布：織り目・しわ（凹凸になる）・縫い目
function cloth(col, o) {
  o = o || {};
  return texOf(256, 256, (g, w, h) => {
    speckle(g, w, h, col, 5000, .28);
    g.globalAlpha = .06; for (let y = 0; y < h; y += 2) { g.fillStyle = y % 4 ? '#000' : '#fff'; g.fillRect(0, y, w, 1); } for (let x = 0; x < w; x += 2) { g.fillStyle = x % 4 ? '#000' : '#fff'; g.fillRect(x, 0, 1, h); } g.globalAlpha = 1;
    for (let i = 0; i < 26; i++) { const x = rnd() * w, y = rnd() * h, L = 20 + rnd() * 40, a = (rnd() - .5) * .8; g.save(); g.translate(x, y); g.rotate(a); const gr = g.createLinearGradient(0, -4, 0, 4); gr.addColorStop(0, 'rgba(255,255,255,.0)'); gr.addColorStop(.45, 'rgba(255,255,255,.14)'); gr.addColorStop(.55, 'rgba(0,0,0,.28)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(0, 0, L, 4, 0, 0, 7); g.fill(); g.restore(); } // しわ
    g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 1; g.setLineDash([3, 2]); g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.moveTo(0, h * .92); g.lineTo(w, h * .92); g.stroke(); g.setLineDash([]);
    if (o.camo) { const cc = ['#3d4a2c', '#5b5a3a', '#2a2f22', '#6e6a48']; for (let i = 0; i < 60; i++) { g.fillStyle = cc[i % 4]; g.globalAlpha = .75; g.beginPath(); const x = rnd() * w, y = rnd() * h; g.moveTo(x, y); for (let k = 0; k < 7; k++) g.lineTo(x + (rnd() - .5) * 40, y + (rnd() - .5) * 30); g.fill(); } g.globalAlpha = 1; speckle2(g, w, h, 1500, .2); }
    if (o.grime) grime(g, w, h, o.grime);
    if (o.blood) bloodSpots(g, w, h, o.blood, true);
    if (o.holes) { g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < o.holes; i++) { const x = rnd() * w, y = h * .15 + rnd() * h * .7; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 11; k++) { const a = k / 11 * 6.28, r = 6 + rnd() * 12; g.lineTo(x + Math.cos(a) * r * 1.4, y + Math.sin(a) * r); } g.fill(); } g.globalCompositeOperation = 'source-over'; }
  });
}
function speckle2(g, w, h, n, a) { for (let i = 0; i < n; i++) { g.fillStyle = rnd() < .5 ? `rgba(0,0,0,${a * rnd()})` : `rgba(255,255,255,${a * .5 * rnd()})`; g.fillRect(rnd() * w, rnd() * h, 1, 1); } }
// 肌：毛穴・赤み・血管。rot=ゾンビ（灰緑、紫のあざ、浮き出た血管、ただれ、傷口）
function skin(col, rot) {
  return texOf(256, 256, (g, w, h) => {
    speckle(g, w, h, col, 6000, .16);
    for (let i = 0; i < 30; i++) { const x = rnd() * w, y = rnd() * h, r = 10 + rnd() * 30, gr = g.createRadialGradient(x, y, 0, x, y, r); const c = rot ? (rnd() < .4 ? '80,30,60' : rnd() < .5 ? '60,75,40' : '150,150,120') : '200,100,90'; gr.addColorStop(0, `rgba(${c},${rot ? .35 : .12})`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
    if (rot) {
      g.lineCap = 'round'; for (let i = 0; i < 30; i++) { g.strokeStyle = `rgba(${40 + rnd() * 30},${20 + rnd() * 20},${60 + rnd() * 30},.55)`; g.lineWidth = .8 + rnd() * 1.6; g.beginPath(); let x = rnd() * w, y = rnd() * h; g.moveTo(x, y); for (let k = 0; k < 7; k++) { x += rnd() * 14 - 7; y += rnd() * 14 - 5; g.lineTo(x, y); } g.stroke(); } // 血管
      for (let i = 0; i < 9; i++) { const x = rnd() * w, y = rnd() * h, r = 5 + rnd() * 10; const gg = g.createRadialGradient(x, y, 0, x, y, r * 1.5); gg.addColorStop(0, '#2a0306'); gg.addColorStop(.35, '#7a1418'); gg.addColorStop(.6, '#a8423a'); gg.addColorStop(1, 'rgba(120,60,50,0)'); g.fillStyle = gg; g.beginPath(); g.ellipse(x, y, r * 1.5, r, rnd() * 3, 0, 7); g.fill(); } // 傷口
      bloodSpots(g, w, h, 8, false);
      for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(220,210,150,.35)'; g.beginPath(); g.arc(rnd() * w, rnd() * h, .8 + rnd() * 1.5, 0, 7); g.fill(); } // ただれ
    }
  });
}
const muscle = texOf(256, 256, (g, w, h) => { g.fillStyle = '#6a1418'; g.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { g.strokeStyle = rnd() < .5 ? 'rgba(170,60,60,.7)' : 'rgba(40,0,5,.6)'; g.lineWidth = 2 + rnd() * 4; g.beginPath(); const x = rnd() * w; g.moveTo(x, 0); g.bezierCurveTo(x + rnd() * 30 - 15, h / 3, x + rnd() * 30 - 15, h * 2 / 3, x + rnd() * 16 - 8, h); g.stroke(); } for (let i = 0; i < 14; i++) { g.fillStyle = 'rgba(230,210,180,.5)'; g.fillRect(rnd() * w, rnd() * h, 3 + rnd() * 5, 12 + rnd() * 18); } });
const denim = (col) => texOf(256, 256, (g, w, h) => { speckle(g, w, h, col, 4000, .22); g.strokeStyle = 'rgba(255,255,255,.08)'; g.lineWidth = 1; for (let x = -h; x < w; x += 3) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + h, h); g.stroke(); } for (let i = 0; i < 12; i++) { const y = rnd() * h; g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(0, y, w, 2 + rnd() * 3); } grime(g, w, h, .35); });
const leather = (col) => texOf(128, 128, (g, w, h) => { speckle(g, w, h, col, 1500, .3); g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(0, 0, w, h / 3); for (let i = 0; i < 10; i++) { g.strokeStyle = 'rgba(0,0,0,.35)'; g.beginPath(); const y = rnd() * h; g.moveTo(0, y); g.quadraticCurveTo(w / 2, y + rnd() * 8 - 4, w, y + rnd() * 6 - 3); g.stroke(); } });
const hairTex = (col) => texOf(128, 128, (g, w, h) => { g.fillStyle = col; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.strokeStyle = rnd() < .55 ? 'rgba(0,0,0,.4)' : 'rgba(255,255,255,.16)'; g.lineWidth = .6 + rnd() * .8; g.beginPath(); const x = rnd() * w, y = rnd() * h; g.moveTo(x, y); g.quadraticCurveTo(x + rnd() * 6 - 3, y + 10, x + rnd() * 8 - 4, y + 20 + rnd() * 14); g.stroke(); } });
const metal = (col) => texOf(64, 64, (g, w, h) => { speckle(g, w, h, col, 600, .25); for (let i = 0; i < 20; i++) { g.strokeStyle = 'rgba(255,255,255,.08)'; g.beginPath(); const y = rnd() * h; g.moveTo(0, y); g.lineTo(w, y + rnd() * 2); g.stroke(); } });
const kevlar = (col) => texOf(128, 128, (g, w, h) => { speckle(g, w, h, col, 2000, .25); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1; for (let y = 8; y < h; y += 12) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } g.strokeStyle = 'rgba(255,255,255,.08)'; for (let y = 10; y < h; y += 12) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } });

// ---------- 形 ----------
function wobble(geo, amt) { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = Math.sin(x * 37 + y * 13) * Math.cos(z * 29 + y * 7) * amt; p.setXYZ(i, x * (1 + n), y, z * (1 + n)); } geo.computeVertexNormals(); return geo; }
// 回転体：prof=[[半径,高さ],...]（下から上）
function lathe(prof, seg) { return new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(p[0], p[1])), seg || 28); }
const capsule = (r, l, rs) => new THREE.CapsuleGeometry(r, l, 8, rs || 16);
const sphere = (r, a, b, ...rest) => new THREE.SphereGeometry(r, a || 28, b || 20, ...rest);
function mesh(geo, mat, x, y, z, sx, sy, sz) { const m = new THREE.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); if (sx) m.scale.set(sx, sy, sz); m.castShadow = m.receiveShadow = true; return m; }
function rot(m, a, v) { m.rotation[a] = v; return m; }
// 手足：関節の下にぶら下がる。筋肉のふくらみ（bulge：どこが一番太いか0..1、その太さ）
function limb(r1, r2, l, mat, bulgeAt, bulge, flat) {
  const p = new THREE.Group(), n = 10, prof = [];
  for (let i = 0; i <= n; i++) { const t = i / n, base = r1 + (r2 - r1) * t, b = Math.exp(-Math.pow((t - bulgeAt) / .28, 2)) * (bulge - (r1 + (r2 - r1) * bulgeAt)); prof.push([Math.max(.005, base + Math.max(0, b)), -l * t]); }
  prof.reverse();
  const geo = wobble(lathe(prof, 20), .02); const m = mesh(geo, mat, 0, 0, 0, 1, 1, flat || .9); p.add(m);
  p.add(mesh(sphere(r1 * 1.02, 16, 12), mat, 0, 0, 0, 1, 1, flat || .9));
  p.end = new THREE.Group(); p.end.position.y = -l; p.add(p.end); p.end.add(mesh(sphere(r2 * 1.04, 16, 12), mat, 0, 0, 0, 1, 1, flat || .9)); return p;
}
function hand(mat, s, claw) {
  const g = new THREE.Group();
  g.add(mesh(sphere(.042, 14, 10), mat, 0, -.045, 0, 1, 1.25, .55)); // 手のひら
  g.add(rot(mesh(capsule(.014, .045), mat, -.038, -.045, .02), 'z', .6)); // 親指
  for (let i = 0; i < 4; i++) { const f = new THREE.Group(); f.position.set(-.024 + i * .016, -.09, 0); const L = [.03, .036, .034, .026][i] * (claw ? 1.4 : 1); f.add(mesh(capsule(.0085, L), mat, 0, -L / 2, 0)); const tip = mesh(capsule(.0075, L * .8), mat, 0, -L - L * .35, claw ? .012 : .006); tip.rotation.x = claw ? -.6 : -.25; f.add(tip); if (claw) f.add(rot(mesh(new THREE.ConeGeometry(.005, .02, 5), M({ color: 0x2a2418, roughness: .5 }), 0, -L * 1.9, .02), 'x', Math.PI + .5)); f.rotation.x = claw ? -.35 : -.15; g.add(f); }
  g.scale.setScalar(s || 1); return g;
}
function boot(mat, sole) { const g = new THREE.Group(); const b = mesh(wobble(lathe([[.001, -.05], [.05, -.045], [.055, 0], [.05, .05], [.045, .08]], 18), .03), mat, 0, 0, .02, 1.05, 1, 1.7); g.add(b); g.add(mesh(new THREE.BoxGeometry(.11, .025, .27), sole || M({ color: 0x111111, roughness: .9 }), 0, -.05, .055)); g.add(mesh(sphere(.05, 14, 10), mat, 0, -.02, .12, 1.05, .7, 1.1)); return g; }

// ---------- 人の体 ----------
function person(o) {
  const g = new THREE.Group(), root = new THREE.Group(); g.add(root);
  const sk = MT(o.skinT, { roughness: o.zombie ? .5 : .62, bs: .6 });
  const shirt = MT(o.shirtT, { roughness: .95, alphaTest: .5, side: THREE.DoubleSide, bs: 1.6 }), pants = MT(o.pantsT, { roughness: .95, alphaTest: .5, side: THREE.DoubleSide, bs: 1.6 });
  const sleeve = o.shortSleeve ? sk : shirt, shoeM = MT(leather(o.shoe || '#1d1915'), { roughness: .55, bs: .8 });
  const W = o.wide || 1;
  const hips = new THREE.Group(); hips.position.y = 0.97; root.add(hips);
  // 腰（骨盤）
  hips.add(mesh(wobble(lathe([[.05, -.12], [.13, -.1], [.165, -.04], [.17, .03], [.155, .1], [.15, .13]]), .02), pants, 0, 0, 0, 1.12 * W, 1, .78));
  if (o.belt) { hips.add(mesh(new THREE.CylinderGeometry(.158, .158, .045, 28), M({ color: o.belt, roughness: .45, metalness: .25 }), 0, .1, 0, 1.13 * W, 1, .8)); hips.add(mesh(new THREE.BoxGeometry(.05, .035, .02), M({ color: 0xb0a080, metalness: .9, roughness: .3 }), 0, .1, .13)); }
  const spine = new THREE.Group(); spine.position.y = .1; hips.add(spine);
  // 胴：腹→胸→肩。肩幅は W
  const torsoProf = [[.148, 0], [.143, .07], [.146, .15], [.16, .24], [.175, .33], [.18, .4], [.17, .46], [.13, .51], [.075, .54], [.06, .56]];
  const torsoGeo = wobble(lathe(torsoProf), .015);
  if (o.holes) spine.add(mesh(torsoGeo, MT(skin('#4e4a3c', true), { roughness: .8 }), 0, 0, 0, 1.18 * W * .97, 1, .7 * .97));
  spine.add(mesh(torsoGeo, shirt, 0, 0, 0, 1.2 * W, 1, .72));
  spine.add(mesh(sphere(.1, 18, 12), shirt, 0, .3, .07, 1.5 * W, .9, .55)); // 胸の厚み
  if (o.collar) spine.add(mesh(new THREE.TorusGeometry(.065, .018, 8, 18), shirt, 0, .53, .0, 1.1, 1, 1).rotateX(Math.PI / 2));
  if (o.vest) { const vm = MT(o.vest, { roughness: .8, bs: 1.4 }); spine.add(mesh(wobble(lathe([[.165, .14], [.18, .24], [.19, .33], [.19, .43], [.16, .48]]), .01), vm, 0, 0, 0, 1.22 * W, 1, .78)); const pm = MT(o.vest, { roughness: .8 }); for (const px of [-.1, -.035, .035, .1]) spine.add(mesh(new THREE.BoxGeometry(.055, .07, .04), pm, px * W, .2, .145)); if (o.badge) spine.add(mesh(new THREE.BoxGeometry(.03, .035, .01), M({ color: 0xd4af37, metalness: .9, roughness: .3 }), -.08, .39, .15)); if (o.radio) spine.add(mesh(new THREE.BoxGeometry(.03, .06, .025), M({ color: 0x111111, roughness: .4 }), .09, .41, .15)); }
  if (o.jacket) { const jm = MT(o.jacket, { roughness: .9, bs: 1.6 }); for (const sx of [-1, 1]) { const flap = mesh(new THREE.BoxGeometry(.17 * W, .46, .03), jm, sx * .11 * W, .26, .13); flap.rotation.y = sx * .3; spine.add(flap); } spine.add(mesh(torsoGeo, jm, 0, 0, -.006, 1.24 * W, 1.01, .74)); }
  if (o.hood) spine.add(mesh(sphere(.13, 18, 12), shirt, 0, .5, -.1, 1.3, .7, .9));
  if (o.pack) { const pk = MT(o.pack, { roughness: .85 }); spine.add(mesh(new THREE.BoxGeometry(.26, .32, .13), pk, 0, .3, -.17)); spine.add(mesh(new THREE.BoxGeometry(.2, .1, .06), pk, 0, .18, -.25)); }
  if (o.tanks) { const tm = M({ color: 0x8a2c1c, roughness: .4, metalness: .4 }); for (const sx of [-1, 1]) { spine.add(mesh(capsule(.055, .26), tm, sx * .065, .3, -.19)); spine.add(mesh(new THREE.CylinderGeometry(.02, .02, .05, 8), M({ color: 0x999999, metalness: .9, roughness: .3 }), sx * .065, .48, -.19)); } }
  if (o.cross) { const red = M({ color: 0xc81e1e, roughness: .6 }); for (const sx of [-1, 1]) { spine.add(mesh(new THREE.BoxGeometry(.012, .07, .022), red, sx * .27 * W, .38, .02)); spine.add(mesh(new THREE.BoxGeometry(.012, .022, .07), red, sx * .27 * W, .38, .02)); } spine.add(mesh(new THREE.BoxGeometry(.07, .02, .006), red, 0, .36, .152)); spine.add(mesh(new THREE.BoxGeometry(.02, .07, .006), red, 0, .36, .152)); }
  if (o.bag) { const bm = MT(leather('#3a3020'), { roughness: .7 }); hips.add(mesh(new THREE.BoxGeometry(.12, .1, .07), bm, .19, .0, .02)); spine.add(rot(mesh(new THREE.BoxGeometry(.03, .6, .01), bm, 0, .25, .12), 'z', .7)); }
  if (o.ribs) { const rib = M({ color: 0xb8a888, roughness: .5 }); spine.add(mesh(sphere(.08, 14, 10), M({ color: 0x3a0508, roughness: .3 }), o.ribs * .08, .26, .118, 1, 1.3, .35)); for (let i = 0; i < 4; i++) spine.add(rot(mesh(capsule(.007, .08), rib, o.ribs * .08, .2 + i * .04, .14), 'z', Math.PI / 2 + o.ribs * .25)); }
  if (o.belly) { const b = mesh(wobble(sphere(.36, 32, 24), .06), MT(skin('#9a9656', true), { roughness: .3, emissive: 0x2a3a08, emissiveIntensity: .3, bs: 1.5 }), 0, .2, .08); spine.add(b); const pus = M({ color: 0xc8e070, emissive: 0x8fbf20, emissiveIntensity: 1.1, roughness: .15 }); for (let i = 0; i < 16; i++) { const a = rnd() * 6.28, hh = rnd() * .5 - .22; spine.add(mesh(sphere(.025 + rnd() * .04, 12, 8), pus, Math.cos(a) * .35, .2 + hh, Math.sin(a) * .33 + .1)); } const crack = M({ color: 0x3a0a08, roughness: .6 }); for (let i = 0; i < 7; i++) { const a = rnd() * 6.28; const c = mesh(capsule(.008, .14), crack, Math.cos(a) * .355, .2 + rnd() * .3 - .15, Math.sin(a) * .335 + .09); c.rotation.z = rnd() * 3; spine.add(c); } }
  // 首と頭
  const neck = new THREE.Group(); neck.position.y = .54; spine.add(neck);
  neck.add(mesh(wobble(lathe([[.058, -.02], [.05, .04], [.048, .09]], 18), .02), sk, 0, 0, 0, W > 1.2 ? 1.4 : 1, 1, 1));
  if (o.zombie) neck.add(mesh(sphere(.03, 10, 8), M({ color: 0x4a0507, roughness: .3 }), .03, .05, .035, 1, 1.3, .4));
  const head = new THREE.Group(); head.position.y = .09; neck.add(head);
  const skull = wobble(lathe([[.001, -.02], [.06, 0], [.085, .05], [.1, .1], [.1, .15], [.088, .2], [.06, .235], [.001, .25]], 26), .02);
  head.add(mesh(skull, sk, 0, 0, -.01, 1, 1, 1.12)); // 頭がい
  head.add(mesh(sphere(.07, 18, 12), sk, 0, .06, .045, 1.15, .95, .9)); // ほお・顔の前
  head.add(mesh(new THREE.BoxGeometry(.15, .022, .035), sk, 0, .135, .088)); // まゆの出っぱり
  head.add(rot(mesh(new THREE.ConeGeometry(.018, .05, 8), sk, 0, .095, .12), 'x', Math.PI / 2 + .3)); // 鼻
  head.add(mesh(sphere(.016, 10, 8), sk, 0, .078, .125, 1.3, .8, 1)); // 鼻先
  for (const ex of [-1, 1]) head.add(mesh(sphere(.025, 10, 8), sk, ex * .1, .1, -.005, .45, 1, .8)); // 耳
  const jaw = new THREE.Group(); jaw.position.set(0, .05, .0); head.add(jaw);
  jaw.add(mesh(sphere(.068, 18, 12, 0, 6.3, 1.25, 1.9), sk, 0, 0, .035, 1.05, 1.1, 1.05));
  if (o.zombie) {
    const dark = M({ color: 0x160404, roughness: .9 }), eye = M({ color: 0xd8d6b8, emissive: o.eyeCol || 0x908040, emissiveIntensity: .55, roughness: .25 }), pupil = M({ color: 0x2a2010, roughness: .3 });
    for (const ex of [-.038, .038]) { head.add(mesh(sphere(.024, 12, 8), dark, ex, .11, .098, 1.1, .85, .6)); head.add(mesh(sphere(.013, 12, 8), eye, ex, .11, .109)); head.add(mesh(sphere(.004, 6, 4), pupil, ex + (ex > 0 ? .002 : -.002), .112, .121)); }
    head.add(mesh(sphere(.04, 14, 10), dark, 0, .035, .1, 1.15, .8, .55)); // 開いた口
    const tooth = M({ color: 0xc9bc96, roughness: .4 }); for (let i = 0; i < 6; i++) head.add(mesh(new THREE.BoxGeometry(.009, .013 + rnd() * .006, .008), tooth, -.024 + i * .0095, .052, .118));
    for (let i = 0; i < 5; i++) jaw.add(mesh(new THREE.BoxGeometry(.009, .011, .008), tooth, -.019 + i * .0095, -.025, .098));
    const bl = M({ color: 0x4a0306, roughness: .2 }); jaw.add(mesh(sphere(.04, 12, 8), bl, 0, -.045, .075, 1.3, 1.4, .45)); jaw.add(mesh(capsule(.006, .06), bl, .012, -.08, .086));
    spine.add(mesh(sphere(.08, 14, 10), bl, .02, .42, .14, 1, 1.6, .22));
    if (o.skull) head.add(mesh(sphere(.042, 12, 10), M({ color: 0xd6cbae, roughness: .45 }), o.skull * .06, .2, .02, 1, .6, 1));
    if (o.wound) head.add(mesh(sphere(.03, 10, 8), M({ color: 0x6a0c10, roughness: .3 }), -.06, .14, .07, 1, .7, .5));
  } else {
    const white = M({ color: 0xeeeeea, roughness: .25 }), iris = M({ color: o.eyeC || 0x3a2818, roughness: .25 }), lip = M({ color: 0x9a5a50, roughness: .5 });
    for (const ex of [-.036, .036]) { head.add(mesh(sphere(.014, 12, 8), white, ex, .112, .103, 1.2, .9, .8)); head.add(mesh(sphere(.0075, 10, 6), iris, ex, .112, .114)); head.add(mesh(new THREE.BoxGeometry(.034, .007, .012), MT(hairTex(o.hair || '#2b1d14'), { bs: 0 }), ex, .134, .104)); }
    head.add(mesh(capsule(.006, o.scared ? .012 : .03), lip, 0, .052, .112).rotateZ(Math.PI / 2));
    if (o.scared) head.add(mesh(sphere(.012, 10, 8), M({ color: 0x2a0a0a }), 0, .05, .112, 1.4, 1, .6));
    if (o.beard) head.add(mesh(sphere(.07, 16, 10, 0, 6.3, 1.3, 1.8), MT(hairTex(o.beard), { roughness: .95 }), 0, .045, .04, 1.08, 1.1, 1.1));
  }
  if (o.hair) { const hm = MT(hairTex(o.hair), { roughness: .9, bs: 2 }); const hg = wobble(sphere(.112, 26, 18, 0, 6.3, 0, 1.75), .05); head.add(mesh(hg, hm, 0, .145, -.02, 1.03, 1.06, 1.16)); if (o.longHair) { head.add(mesh(wobble(lathe([[.1, -.15], [.11, -.05], [.11, .05], [.1, .12]], 20), .06), hm, 0, .08, -.03, 1, 1, .9)); } }
  if (o.helmet) { const hmM = MT(cloth(o.helmetC || '#4b5a3a', { camo: o.camoHelm }), { roughness: .65, bs: 1.2 }); head.add(mesh(sphere(.135, 26, 16, 0, 6.3, 0, 1.6), hmM, 0, .13, -.01, 1.02, .98, 1.1)); head.add(mesh(new THREE.TorusGeometry(.13, .01, 6, 26), hmM, 0, .12, -.01, 1.02, 1.1, 1).rotateX(Math.PI / 2)); if (o.goggles) head.add(mesh(new THREE.BoxGeometry(.13, .03, .02), M({ color: 0x111111, roughness: .2, metalness: .6 }), 0, .2, .11)); if (o.visor) head.add(mesh(sphere(.14, 24, 14, -1.2, 2.4, 1.0, .9), M({ color: 0x223344, roughness: .05, metalness: .2, transparent: true, opacity: .55 }), 0, .1, .0, 1.05, 1.1, 1.15)); }
  if (o.cap) { const cm = MT(cloth(o.capC || '#121a2a'), { roughness: .6 }); head.add(mesh(new THREE.CylinderGeometry(.112, .118, .07, 24), cm, 0, .22, -.01, 1, 1, 1.1)); head.add(mesh(new THREE.CylinderGeometry(.11, .11, .015, 24, 1, false, -1.0, 2.0), cm, 0, .19, .06, 1, 1, 1.3)); if (o.capBadge) head.add(mesh(new THREE.BoxGeometry(.03, .028, .008), M({ color: 0xd4af37, metalness: .8, roughness: .3 }), 0, .235, .123)); }
  if (o.boonie) { const cm = MT(cloth('#5b5a3a', { camo: true }), { roughness: .9 }); head.add(mesh(sphere(.118, 22, 14, 0, 6.3, 0, 1.5), cm, 0, .14, -.01, 1, .9, 1.1)); head.add(mesh(new THREE.CylinderGeometry(.19, .19, .01, 26), cm, 0, .17, -.01, 1, 1, 1.05)); }
  if (o.mask) { const mm = M({ color: 0x2a2a2a, roughness: .5 }); head.add(mesh(sphere(.075, 18, 12), mm, 0, .08, .06, 1.15, 1.1, 1)); for (const ex of [-.035, .035]) head.add(mesh(new THREE.CylinderGeometry(.02, .02, .01, 14), M({ color: 0x334455, roughness: .05, metalness: .5 }), ex, .11, .125).rotateX(Math.PI / 2)); head.add(mesh(new THREE.CylinderGeometry(.03, .028, .04, 14), mm, 0, .04, .13).rotateX(Math.PI / 2)); }
  // 腕（肩→ひじ→手）
  const arms = [];
  const armM = o.armorArms ? MT(kevlar('#1a1d22'), { roughness: .6 }) : null;
  for (const sx of [-1, 1]) {
    spine.add(mesh(sphere(.072 * W, 18, 12), sleeve === sk ? shirt : sleeve, sx * .2 * W, .44, 0, 1.1, .95, .95)); // 三角筋
    const up = limb(.062 * W, .045 * W, .28, sleeve, .3, .066 * W); up.position.set(sx * .215 * W, .43, 0); spine.add(up);
    if (o.pads) up.end.add(mesh(sphere(.05, 14, 10), armM, 0, 0, .02, 1, 1, 1.1));
    const faM = o.torn && sx > 0 ? sk : o.muscleArms ? MT(muscle, { roughness: .35 }) : sleeve === shirt && !o.longSleeve ? sk : sleeve;
    const fa = limb(.046 * W, .032 * W, .25, faM, .22, .05 * W); up.end.add(fa);
    if (o.gloves) fa.end.add(mesh(sphere(.037, 12, 8), M({ color: 0x151515, roughness: .6 }), 0, -.01, 0, 1, 1.3, .8));
    const h = hand(o.gloves ? M({ color: 0x151515, roughness: .6 }) : sk, W * (o.bigHands || 1), o.zombie); fa.end.add(h);
    arms.push({ up, fa, h });
  }
  // 脚（もも→ひざ→くつ）
  const legs = [];
  for (const sx of [-1, 1]) {
    const th = limb(.088, .058, .43, pants, .25, .09); th.position.set(sx * .092 * W, -.02, 0); hips.add(th);
    if (o.pads) th.end.add(mesh(sphere(.06, 14, 10), armM, 0, 0, .03, 1, 1.1, 1));
    const sh = limb(.057, .038, .42, o.tornPants && sx < 0 ? sk : pants, .28, .064); th.end.add(sh);
    const f = boot(shoeM); f.position.set(0, -.03, 0); sh.end.add(f);
    legs.push({ th, sh, f });
  }
  if (o.gun) { // 銃（ライフル／散弾銃／狙撃銃）
    const gm = MT(metal('#1b1c1e'), { metalness: .6, roughness: .45 }), wood = MT(leather('#4a3420'), { roughness: .6 }), gun = new THREE.Group(), long = o.gun === 'sniper';
    gun.add(mesh(new THREE.BoxGeometry(.05, .08, .36), gm, 0, 0, 0)); gun.add(mesh(new THREE.BoxGeometry(.04, .1, .16), o.gun === 'shotgun' ? wood : gm, 0, -.03, -.25)); gun.add(mesh(new THREE.BoxGeometry(.035, .11, .045), gm, 0, -.09, .05));
    gun.add(rot(mesh(new THREE.CylinderGeometry(.013, .013, long ? .62 : .32, 10), gm, 0, .02, long ? .48 : .33), 'x', Math.PI / 2));
    if (o.gun === 'heavy') { for (let b = 0; b < 3; b++) gun.add(rot(mesh(new THREE.CylinderGeometry(.012, .012, .42, 8), gm, Math.cos(b * 2.1) * .025, .02 + Math.sin(b * 2.1) * .025, .4), 'x', Math.PI / 2)); gun.add(mesh(new THREE.BoxGeometry(.1, .12, .14), gm, -.07, -.04, 0)); gun.scale.setScalar(1.25); }
    if (long) gun.add(rot(mesh(new THREE.CylinderGeometry(.022, .022, .2, 12), M({ color: 0x111111, roughness: .3, metalness: .7 }), 0, .075, .05), 'x', Math.PI / 2));
    else gun.add(rot(mesh(new THREE.CylinderGeometry(.02, .02, .05, 10), M({ color: 0xffffee, emissive: 0xfff6d0, emissiveIntensity: 1.2 }), .035, -.01, .22), 'x', Math.PI / 2));
    spine.add(gun); o.gunM = gun;
  }
  if (o.flamer) { const gm = M({ color: 0x333333, metalness: .7, roughness: .4 }), gun = new THREE.Group(); gun.add(rot(mesh(new THREE.CylinderGeometry(.025, .03, .5, 12), gm, 0, 0, .15), 'x', Math.PI / 2)); gun.add(rot(mesh(new THREE.CylinderGeometry(.035, .03, .06, 12), M({ color: 0x777777, metalness: .9, roughness: .3 }), 0, 0, .42), 'x', Math.PI / 2)); gun.add(mesh(new THREE.BoxGeometry(.03, .1, .04), gm, 0, -.06, 0)); gun.add(mesh(sphere(.012, 8, 6), M({ color: 0x4488ff, emissive: 0x3366ff, emissiveIntensity: 2 }), 0, -.02, .46)); spine.add(gun); o.gunM = gun; }
  if (o.shield) { const sm = M({ color: 0xc8d6e4, roughness: .08, metalness: .1, transparent: true, opacity: .32, side: THREE.DoubleSide }); const sh = new THREE.Group(); sh.add(mesh(new THREE.BoxGeometry(.5, .85, .02), sm, 0, 0, 0)); sh.add(mesh(new THREE.BoxGeometry(.5, .06, .025), M({ color: 0x111111, roughness: .5 }), 0, .26, 0)); for (const yy of [-.43, .43]) sh.add(mesh(new THREE.BoxGeometry(.52, .025, .03), M({ color: 0x222222, roughness: .5 }), 0, yy, 0)); spine.add(sh); o.shieldM = sh; }
  g.scale.setScalar(o.scale || 1);
  return Object.assign(o, { g, root, hips, spine, neck, head, jaw, arms, legs, ph: 0 });
}
function hound(o) {
  const g = new THREE.Group(), fur = MT(skin('#4e4038', true), { roughness: .8, bs: 1.5 }), raw = MT(muscle, { roughness: .35 });
  const body = new THREE.Group(); body.position.y = .62; g.add(body);
  body.add(rot(mesh(wobble(capsule(.15, .2, 20), .04), fur, 0, .0, .15, .95, 1, 1.35), 'x', Math.PI / 2));
  body.add(rot(mesh(wobble(capsule(.09, .24, 18), .04), fur, 0, .07, -.2, 1, 1, 1.05), 'x', Math.PI / 2));
  body.add(mesh(sphere(.11, 16, 12), fur, 0, .05, -.38, 1.05, 1, 1));
  const rib = M({ color: 0xd0c4a8, roughness: .45 }); for (let i = 0; i < 6; i++) { const r = mesh(new THREE.TorusGeometry(.155, .011, 6, 16, Math.PI), rib, 0, -.02, .02 + i * .045); r.rotation.y = Math.PI / 2; r.rotation.x = Math.PI; body.add(r); }
  body.add(mesh(sphere(.12, 14, 10), raw, .13, .04, -.05, .5, 1, 1.4));
  const neck = new THREE.Group(); neck.position.set(0, .12, .42); body.add(neck); neck.add(rot(mesh(capsule(.075, .16), fur, 0, .06, .02), 'x', -.8));
  const head = new THREE.Group(); head.position.set(0, .17, .1); neck.add(head);
  head.add(mesh(sphere(.13, 18, 12), fur, 0, 0, 0, 1, .9, 1.1)); head.add(rot(mesh(capsule(.06, .16), fur, 0, -.02, .17), 'x', Math.PI / 2));
  head.add(mesh(sphere(.022, 10, 8), M({ color: 0x111111, roughness: .3 }), 0, -.0, .27));
  const jaw = new THREE.Group(); jaw.position.set(0, -.06, .06); head.add(jaw); jaw.add(rot(mesh(capsule(.042, .15), fur, 0, -.01, .1), 'x', Math.PI / 2 + .25));
  const tooth = M({ color: 0xe4dbc0, roughness: .4 }); for (let i = 0; i < 6; i++) head.add(rot(mesh(new THREE.ConeGeometry(.008, .03, 5), tooth, -.03 + i * .012, -.065, .2 + (i % 2) * .01), 'x', Math.PI));
  head.add(mesh(sphere(.03, 10, 8), M({ color: 0x5a0408, roughness: .2 }), 0, -.08, .2, 1.4, .6, 1.2));
  for (const ex of [-.05, .05]) { head.add(mesh(sphere(.018, 10, 8), M({ color: 0xe0c070, emissive: 0xa07010, emissiveIntensity: 1.2 }), ex, .04, .1)); head.add(rot(mesh(new THREE.ConeGeometry(.04, .11, 5), fur, ex * 1.4, .13, -.03), 'x', -.3)); }
  const legs = [];
  for (const [lx, lz] of [[-.11, .3], [.11, .3], [-.11, -.33], [.11, -.33]]) { const up = limb(.06, .036, .3, fur, .3, .066); up.position.set(lx, -.02, lz); body.add(up); const lo = limb(.033, .026, .3, fur, .3, .035); up.end.add(lo); lo.end.add(mesh(sphere(.038, 10, 8), fur, 0, 0, .03, 1, .6, 1.4)); legs.push({ up, lo }); }
  const tail = limb(.028, .012, .3, fur, .2, .03); tail.position.set(0, .06, -.48); tail.rotation.x = -2.2; body.add(tail);
  return Object.assign(o, { g, root: g, body, legs, head, jaw, tail, ph: 0, dog: true });
}

// ---------- 光：真上やや手前からの光＋左右対称のふちの光（左右反転しても不自然にならない） ----------
function stage() {
  const S = new THREE.Scene();
  S.add(new THREE.HemisphereLight(0xe8ecf8, 0x50443a, 1.15));
  const k = new THREE.DirectionalLight(0xfff0dc, 2.6); k.position.set(0, 7, 5); k.castShadow = true; k.shadow.mapSize.set(2048, 2048); k.shadow.camera.left = k.shadow.camera.bottom = -3; k.shadow.camera.right = k.shadow.camera.top = 3; k.shadow.bias = -0.0006; k.shadow.normalBias = .01; k.shadow.radius = 4; S.add(k);
  for (const sx of [-1, 1]) { const r = new THREE.DirectionalLight(0xb8c8ff, 1.4); r.position.set(sx * 5, 3, -5); S.add(r); }
  const f = new THREE.DirectionalLight(0xffe4c8, .5); f.position.set(0, 1.5, 6); S.add(f);
  return S;
}
const ELEV = 0.85;
function camFor(size, cy) { const c = new THREE.OrthographicCamera(-size / 2, size / 2, size / 2, -size / 2, .1, 100); const d = 30; c.position.set(0, cy + Math.sin(ELEV) * d, Math.cos(ELEV) * d); c.lookAt(0, cy, 0); return c; }

// ---------- キャラの種類 ----------
const zCloth = ['#3e3a4a', '#4a3f35', '#2f3a40', '#5a4a3a'], zSkin = ['#7a8268', '#828670', '#747a64', '#868a70'];
function make(kind, v) {
  if (kind === 'dog') return hound({ kind });
  if (kind === 'zcop') return person({ kind: 'walk', zombie: true, v: 1, skinT: skin('#7a8268', true), shirtT: cloth('#22325a', { blood: 7, holes: 4, grime: .45 }), holes: true, pantsT: cloth('#141a26', { blood: 3, grime: .5 }), cap: true, capC: '#121a2a', belt: 0x1a1a1a, torn: true, collar: true, wound: true });
  const armed = { longSleeve: true, belt: 0x111111, gloves: false };
  if (kind === 'cop') return person(Object.assign({ kind: 'troop', skinT: skin('#d9b08c'), shirtT: cloth('#2a3a62'), pantsT: cloth('#151b28', { grime: .15 }), vest: kevlar('#1a1f2a'), cap: true, capBadge: true, gun: 'shotgun', badge: true, radio: true, collar: true, hair: '#2b1d14' }, armed));
  if (kind === 'sol') return person(Object.assign({ kind: 'troop', skinT: skin('#c99a78'), shirtT: cloth('#5b5a3a', { camo: true, grime: .2 }), pantsT: cloth('#5b5a3a', { camo: true, grime: .35 }), vest: kevlar('#4a4a32'), helmet: true, helmetC: '#4b5a3a', camoHelm: true, goggles: true, gun: 'rifle', pack: cloth('#4a4a32'), gloves: true, shoe: '#2a2218' }, armed));
  if (kind === 'snp') return person(Object.assign({ kind: 'troop', skinT: skin('#d4a882'), shirtT: cloth('#55583a', { camo: true }), pantsT: cloth('#4a4c32', { camo: true, grime: .4 }), vest: kevlar('#3e4030'), boonie: true, gun: 'sniper', gloves: true, beard: '#3a2a1a', shoe: '#2a2218' }, armed));
  if (kind === 'riot') return person(Object.assign({ kind: 'troop', skinT: skin('#d9b08c'), shirtT: cloth('#1c1f26'), pantsT: cloth('#1a1c22', { grime: .15 }), vest: kevlar('#111318'), helmet: true, helmetC: '#15171c', visor: true, shield: true, pads: true, armorArms: true, gloves: true, wide: 1.08, shoe: '#0e0e0e' }, armed));
  if (kind === 'fire') return person(Object.assign({ kind: 'troop', skinT: skin('#d9b08c'), shirtT: cloth('#9a8a5a', { grime: .45 }), pantsT: cloth('#8a7a4e', { grime: .5 }), helmet: true, helmetC: '#3a3a3a', mask: true, tanks: true, flamer: true, gloves: true, wide: 1.05, shoe: '#2a2218' }, armed));
  if (kind === 'med') return person(Object.assign({ kind: 'troop', skinT: skin('#e0bc98'), shirtT: cloth('#e8ecee', { grime: .15 }), pantsT: cloth('#dfe4e8', { grime: .25 }), cap: true, capC: '#e8ecee', cross: true, bag: true, gloves: false, hair: '#5b3e24', gun: 'pistol', collar: true, shoe: '#e8e8e8' }, armed));
  if (kind === 'heavy') return person(Object.assign({ kind: 'troop', skinT: skin('#c99a78'), shirtT: cloth('#2e3238', { grime: .3 }), pantsT: cloth('#2a2e33', { grime: .35 }), vest: kevlar('#3a3f44'), helmet: true, helmetC: '#2c3036', visor: true, pads: true, armorArms: true, gloves: true, gun: 'heavy', wide: 1.32, shoe: '#111111' }, armed));
  if (kind === 'hunt') return person(Object.assign({ kind: 'troop', skinT: skin('#d9b08c'), shirtT: cloth('#6b5a3e', { grime: .3 }), pantsT: denim('#3e3a30'), vest: kevlar('#d8741c'), cap: true, capC: '#d8741c', gun: 'shotgun', beard: '#4a3020', shoe: '#3a2a1a' }, armed));
  if (kind === 'crawl') return person({ kind: 'crawl', zombie: true, v: 2, holes: true, skinT: skin('#7c8468', true), shirtT: cloth('#4a4a40', { blood: 8, holes: 6, grime: .6 }), pantsT: cloth('#2a2a26', { blood: 4, holes: 4, grime: .6 }), tornPants: true, torn: true, ribs: 1, skull: 1, wound: true, hair: '#2a2018' });
  if (kind === 'civ') {
    if (v === 0) return person({ kind, skinT: skin('#e0bc98'), shirtT: cloth('#d8d4c8'), jacket: cloth('#b8923e', { grime: .3 }), pantsT: denim('#33415a'), hair: '#2b1d14', longSleeve: true, scared: true, collar: true });
    if (v === 1) return person({ kind, skinT: skin('#ecc6a4'), shirtT: cloth('#a8495c', { grime: .2 }), pantsT: denim('#2c3440'), hair: '#5b3e24', longHair: true, scared: true, shoe: '#5a2a2a', eyeC: 0x2a5a30 });
    return person({ kind, skinT: skin('#b98a68'), shirtT: cloth('#467f8f', { grime: .25 }), hood: true, pantsT: cloth('#3a3a3a', { grime: .3 }), hair: '#141414', longSleeve: true, scared: true, shoe: '#e8e8e8', beard: '#141414' });
  }
  const base = { kind, zombie: true, v, holes: true, belt: v === 1 ? 0x3a2a1a : null };
  if (kind === 'spit') return person(Object.assign(base, { skinT: skin('#6e8048', true), shirtT: cloth('#3f4a3a', { blood: 4, holes: 6, grime: .5 }), pantsT: cloth('#25232b', { blood: 2, holes: 2, grime: .5 }), glowSac: true, eyeCol: 0x80c020, wide: .9 }));
  if (kind === 'bloat') return person(Object.assign(base, { skinT: skin('#8a864a', true), shirtT: cloth('#6b5a3a', { blood: 3, holes: 8, grime: .5 }), pantsT: cloth('#3a332a', { grime: .5 }), belly: true, scale: 1.08, eyeCol: 0xa0c040 }));
  if (kind === 'brute') return person(Object.assign(base, { skinT: skin('#5e6658', true), shirtT: cloth('#2f3640', { blood: 7, holes: 9, grime: .5 }), pantsT: cloth('#25232b', { blood: 3, holes: 2, grime: .6 }), scale: 1.5, wide: 1.4, muscleArms: true, bigHands: 1.4, shortSleeve: true, skull: 1, eyeCol: 0xc04010 }));
  return person(Object.assign(base, { skinT: skin(zSkin[v], true), shirtT: cloth(zCloth[v], { blood: 4 + v, holes: 3 + (v >> 1), grime: .5 }), pantsT: cloth(['#25232b', '#2c3440', '#33302a', '#1f2a24'][v], { blood: 2, holes: v === 2 ? 3 : 1, grime: .55 }), hair: [null, '#2b1d14', '#5b5040', '#3a2a20'][v], longHair: v === 3, torn: v === 3, tornPants: v === 2, ribs: v === 2 ? 1 : v === 0 ? -1 : 0, skull: v === 0 ? -1 : 0, wound: v !== 0, shortSleeve: v === 1, collar: v === 2 }));
}
function addSac(z) { if (!z.glowSac) return; const s = mesh(wobble(sphere(.085, 20, 14), .08), M({ color: 0xb8e060, emissive: 0x80d020, emissiveIntensity: 1.6, roughness: .15, transparent: true, opacity: .92 }), 0, -.04, .07, 1.25, 1, 1); z.neck.add(s); z.head.add(mesh(capsule(.01, .08), M({ color: 0xa8e040, emissive: 0x70c010, emissiveIntensity: 1.2 }), .02, -.01, .11)); }

// ---------- ポーズ ----------
function setArm(a, sx, upX, upZ, el, wrist) { a.up.rotation.set(upX, 0, upZ * sx); a.fa.rotation.set(el, 0, 0); a.h.rotation.set(wrist || 0, 0, 0); }
function walkLegs(z, ph, amp, knee, lift) {
  z.legs.forEach((l, i) => { const p = ph + (i ? Math.PI : 0), s = Math.sin(p); l.th.rotation.set(-s * amp, 0, 0); l.sh.rotation.set(Math.max(0, Math.cos(p)) * knee + .08, 0, 0); l.f.rotation.set(-.1 - Math.max(0, -Math.sin(p)) * .2, 0, 0); });
  z.hips.position.y = .97 - (1 - Math.abs(Math.cos(ph))) * (lift || .03);
}
const _a = new THREE.Vector3(), _b = new THREE.Vector3();
function holdGun(z, droop) {
  if (!z.gunM) return;
  z.g.updateMatrixWorld(true); z.arms[1].h.getWorldPosition(_a); z.arms[0].h.getWorldPosition(_b);
  const dir = _b.clone().sub(_a).normalize(); dir.y -= droop; const tgt = _a.clone().add(dir.multiplyScalar(3));
  z.spine.worldToLocal(_a); _a.y -= .02; z.gunM.position.copy(_a); z.gunM.lookAt(tgt); z.gunM.translateZ(.04);
}
function holdShield(z, up) { if (!z.shieldM) return; z.shieldM.position.set(-.08, up ? .3 : .18, .32); z.shieldM.rotation.set(up ? 0 : .12, -.15, 0); }
function pose(z, ph, i) {
  if (z.dog) { z.legs.forEach((l, k) => { const p = ph + (k < 2 ? 0 : 1.6) + (k % 2) * .5, s = Math.sin(p); l.up.rotation.x = s * .75; l.lo.rotation.x = (k < 2 ? -1 : 1) * (.35 + Math.max(0, Math.cos(p)) * .7); }); z.body.rotation.x = Math.sin(ph) * .08; z.body.position.y = .62 + Math.abs(Math.sin(ph)) * .05; z.jaw.rotation.x = .45 + Math.sin(ph * 2) * .15; z.tail.rotation.z = Math.sin(ph * 1.5) * .4; z.head.rotation.x = Math.sin(ph) * .1; return; }
  const s = Math.sin(ph);
  z.spine.rotation.set(0, 0, 0); z.neck.rotation.set(0, 0, 0); z.head.rotation.set(0, 0, 0); z.hips.rotation.set(0, 0, 0); z.jaw.rotation.set(0, 0, 0); z.root.position.set(0, 0, 0);
  if (z.kind === 'civ') {
    if (i === 'walk') { walkLegs(z, ph, .4, .55); z.arms.forEach((a, k) => setArm(a, k ? 1 : -1, (k ? 1 : -1) * s * .4 - .05, -.1, -.25 - Math.max(0, (k ? 1 : -1) * s) * .3)); z.spine.rotation.y = s * .06; return; }
    if (i === 'run') { walkLegs(z, ph, .9, 1.5, .1); z.spine.rotation.x = .2; z.neck.rotation.x = -.25; z.jaw.rotation.x = .25; z.arms.forEach((a, k) => setArm(a, k ? 1 : -1, -2.75 + Math.sin(ph * 2 + k) * .2, -.35 + Math.sin(ph * 2) * .1, -.5 - Math.sin(ph * 2 + k * 3) * .3)); return; }
    if (i === 'cower') { z.hips.position.y = .46; z.hips.rotation.x = .1; z.legs.forEach((l, k) => { l.th.rotation.set(-1.5, 0, (k ? 1 : -1) * .25); l.sh.rotation.set(2.0, 0, 0); l.f.rotation.set(-.4, 0, 0); }); z.spine.rotation.x = .35; z.neck.rotation.x = .45; z.arms.forEach((a, k) => setArm(a, k ? 1 : -1, -1.7 + Math.sin(ph + k) * .1, .55, -2.4)); return; }
  }
  if (z.kind === 'troop') {
    if (i === 'walk') { // 歩き：銃は低く構えたまま
      walkLegs(z, ph, .42, .6); z.spine.rotation.set(.08, s * .04, 0);
      if (z.shieldM) { setArm(z.arms[0], -1, -.9, -.2, -.9); setArm(z.arms[1], 1, s * .3, -.12, -.3); holdShield(z, false); return; }
      if (z.gun === 'pistol') { setArm(z.arms[1], 1, s * .35 - .05, -.1, -.3); setArm(z.arms[0], -1, -s * .35 - .05, -.1, -.3); if (z.gunM) { z.gunM.position.set(.25, .05, .1); z.gunM.rotation.set(Math.PI / 2, 0, 0); z.gunM.scale.setScalar(.5); } return; }
      setArm(z.arms[1], 1, -.45, -.25, -1.25); setArm(z.arms[0], -1, -.85, -.6, -.7); holdGun(z, .45); return;
    }
    z.legs.forEach((l, k) => { l.th.rotation.set(k ? .15 : -.25, 0, (k ? 1 : -1) * .06); l.sh.rotation.set(k ? .1 : .35, 0, 0); l.f.rotation.set(0, 0, 0); }); z.hips.position.y = .94;
    if (z.shieldM) { z.spine.rotation.x = .12; setArm(z.arms[0], -1, -1.2, -.1, -1.1); setArm(z.arms[1], 1, -.4, -.1, -.6); holdShield(z, true); return; }
    if (z.gun === 'pistol') { if (z.gunM) z.gunM.scale.setScalar(.5); if (i === 'reload') { z.hips.position.y = .62; z.legs.forEach((l, k) => { l.th.rotation.set(k ? -1.3 : -.5, 0, 0); l.sh.rotation.set(k ? 1.6 : 1.9, 0, 0); }); z.spine.rotation.x = .5; setArm(z.arms[1], 1, -1.0, -.1, -.6); setArm(z.arms[0], -1, -1.0, -.1, -.6); if (z.gunM) z.gunM.position.set(.25, .0, .1); return; } setArm(z.arms[1], 1, -1.45, -.1, -.1); setArm(z.arms[0], -1, -1.4, -.4, -.3); holdGun(z, 0); return; }
    if (i === 'reload') { z.spine.rotation.x = .15; z.neck.rotation.x = .55; setArm(z.arms[1], 1, -.55, -.2, -1.15); setArm(z.arms[0], -1, -.75, -.55, -1.2); holdGun(z, .25); }
    else { z.spine.rotation.x = .06; setArm(z.arms[1], 1, -.75, -.3, -1.45); setArm(z.arms[0], -1, -1.3, -.62, -.45); holdGun(z, 0); }
    return;
  }
  if (z.kind === 'crawl') { // 地面をはう：上半身を前に倒し、腕で体を引きずる
    z.hips.position.y = .22; z.hips.rotation.x = 1.45; z.spine.rotation.set(.05, Math.sin(ph) * .12, Math.sin(ph) * .08); z.neck.rotation.set(-1.05, 0, Math.sin(ph * .5) * .2); z.jaw.rotation.x = .45 + Math.max(0, Math.sin(ph * 2)) * .2;
    z.legs.forEach((l, k) => { l.th.rotation.set(-.1 + Math.sin(ph + k * 3) * .08, 0, (k ? 1 : -1) * .12); l.sh.rotation.set(.15, 0, 0); l.f.rotation.set(.8, 0, 0); });
    z.arms.forEach((a, k) => { const p = ph + (k ? Math.PI : 0); setArm(a, k ? 1 : -1, -2.6 + Math.sin(p) * .45, -.25, -.3 - Math.max(0, Math.cos(p)) * .9, .4); }); return; }
  const v = z.v || 0, drag = v === 1 ? .55 : 1;
  z.legs.forEach((l, k) => { const p = ph + (k ? Math.PI : 0), ss = Math.sin(p), a = k ? .42 * drag : .5; l.th.rotation.set(-ss * a - .05, 0, (k ? 1 : -1) * .05); l.sh.rotation.set(Math.max(0, Math.cos(p)) * (k && v === 1 ? .25 : .6) + .12, 0, 0); l.f.rotation.set(k && v === 1 ? .35 : -.05, k && v === 1 ? .3 : 0, 0); });
  z.hips.position.y = .95 - Math.abs(Math.sin(ph)) * .04; z.hips.rotation.z = Math.sin(ph) * .06;
  z.spine.rotation.set(.32 + (z.kind === 'spit' ? .25 : 0), Math.sin(ph) * .08, Math.sin(ph) * .05);
  z.neck.rotation.set(.25 + Math.sin(ph * .5) * .1, 0, (v % 2 ? -.35 : .3)); z.jaw.rotation.x = .3 + Math.max(0, Math.sin(ph * 2)) * .2;
  if (z.kind === 'bloat') { z.spine.rotation.x = -.05; z.neck.rotation.x = .1; setArm(z.arms[0], -1, -.5 + s * .2, -.5, -.6); setArm(z.arms[1], 1, -.5 - s * .2, -.5, -.6); return; }
  if (z.kind === 'spit') { z.neck.rotation.x = -.35; z.jaw.rotation.x = .7; setArm(z.arms[0], -1, s * .3 + .1, -.3, -.4); setArm(z.arms[1], 1, -s * .3 + .1, -.3, -.4); return; }
  if (z.kind === 'brute') { setArm(z.arms[0], -1, -.6 + s * .35, -.35, -.5, .2); setArm(z.arms[1], 1, -.6 - s * .35, -.35, -.5, .2); z.spine.rotation.x = .45; return; }
  if (v === 1) { setArm(z.arms[0], -1, -1.35 + Math.sin(ph + 1) * .15, -.1, -.25, .4); setArm(z.arms[1], 1, .15 + s * .1, -.1, -.1); return; }
  if (v === 2) { setArm(z.arms[0], -1, -.7 + Math.sin(ph + 1) * .15, -.2, -.6, .5); setArm(z.arms[1], 1, -.8 + s * .15, -.2, -.5, .5); return; }
  setArm(z.arms[0], -1, -1.4 + Math.sin(ph + 1) * .15, -.12, -.2, .3); setArm(z.arms[1], 1, -1.3 + s * .15, -.12, -.3, .3);
}

// ---------- 書き出し ----------
const SS = 2, CELL = 144 * SS, DIRS = 5;
function sheet(name, kind, v, size, cy, poses) {
  poses = poses || [['walk', 8]]; const F = poses.reduce((a, p) => a + p[1], 0), cells = [];
  setSize(CELL, CELL); const S = stage(), z = make(kind, v); addSac(z); S.add(z.g); const c = camFor(size, cy);
  for (let d = 0; d < DIRS; d++) { let col = 0; for (const [pn, pf] of poses) for (let f = 0; f < pf; f++, col++) { z.g.rotation.y = d / 8 * Math.PI * 2; pose(z, f / pf * Math.PI * 2, pn); R.render(S, c); cells.push({ x: col * CELL, y: d * CELL, w: CELL, h: CELL, data: grab(CELL, CELL) }); } }
  savePNG(name, CELL * F, CELL * DIRS, cells); console.log('sheet', name);
}
function dead(list) {
  const cells = []; setSize(CELL, CELL);
  list.forEach(([kind, v], k) => {
    const S = stage(), z = make(kind, v); addSac(z); S.add(z.g);
    if (z.dog) { pose(z, 0, 'walk'); z.g.rotation.z = Math.PI / 2; z.g.position.set(.3, .2, 0); z.legs.forEach((l, q) => { l.up.rotation.x = q % 2 ? .6 : -.5; l.lo.rotation.x = .4; }); z.jaw.rotation.x = .6; }
    else { pose(z, 0, 'walk'); z.spine.rotation.set(0, 0, 0); z.hips.position.y = .97; setArm(z.arms[0], -1, -.4, -1.3, -.5); setArm(z.arms[1], 1, .3, -.5, -.2); z.legs[0].th.rotation.set(.25, 0, -.22); z.legs[1].th.rotation.set(-.1, 0, .12); z.legs.forEach(l => { l.sh.rotation.set(.2, 0, 0); l.f.rotation.set(.6, 0, 0); }); z.neck.rotation.set(0, 0, .5); z.jaw.rotation.x = .4; if (z.gunM) z.gunM.visible = false; if (z.shieldM) z.shieldM.visible = false; z.g.rotation.x = -Math.PI / 2; z.g.position.set(0, .16, .9); }
    const c = camFor(2.3, .2); c.position.set(0, 30, .5); c.lookAt(0, 0, 0); R.render(S, c); cells.push({ x: k * CELL, y: 0, w: CELL, h: CELL, data: grab(CELL, CELL) });
  });
  savePNG('dead', CELL * list.length, CELL, cells); console.log('dead');
}

const only = process.argv[3] ? process.argv[3].split(',') : null, want = (n) => !only || only.includes(n);
const ZP = [['walk', 8]], TP = [['walk', 8], ['aim', 1], ['reload', 1]];
for (let v = 0; v < 4; v++) if (want('walk' + v)) sheet('walk' + v, 'walk', v, 2.1, 1.05, ZP);
if (want('zcop')) sheet('zcop', 'zcop', 0, 2.15, 1.07, ZP);
if (want('dog')) sheet('dog', 'dog', 0, 2.2, .55, ZP);
if (want('spit')) sheet('spit', 'spit', 0, 2.1, 1.05, ZP);
if (want('bloat')) sheet('bloat', 'bloat', 0, 2.45, .875, ZP);
if (want('brute')) sheet('brute', 'brute', 0, 3.3, 1.5, ZP);
if (want('crawl')) sheet('crawl', 'crawl', 0, 2.1, .6, ZP);
for (const k of ['cop', 'sol', 'med', 'riot', 'fire', 'snp', 'heavy', 'hunt']) if (want(k)) sheet(k, k, 0, 2.1, .97, TP);
for (let v = 0; v < 3; v++) if (want('civ' + v)) sheet('civ' + v, 'civ', v, 2.15, 1.02, [['walk', 8], ['run', 8], ['cower', 2]]);
if (want('dead')) dead([['walk', 0], ['walk', 1], ['walk', 2], ['civ', 0], ['civ', 1], ['civ', 2], ['cop', 0], ['dog', 0], ['sol', 0], ['riot', 0], ['med', 0], ['fire', 0], ['heavy', 0], ['hunt', 0], ['crawl', 0]]);
