/* ぞろぞろゾンビの絵を作るツール（3Dの自作モデル → 斜め上から見た2Dの絵）。
   使い方（Linux）：
     cd tools && npm i three@0.162.0 gl @napi-rs/canvas
     xvfb-run -a node crowd-bake.js /tmp/crowd-raw      … 2倍の大きさで書き出す（ふちを滑らかにするため）
     python3 crowd-pack.py /tmp/crowd-raw ../js/games/crowd   … 半分に縮めて256色にして保存
   モデルはすべて three.js の基本図形をコードで組み立てた自作。外部の3Dモデル・テクスチャ素材は使っていない。
   向きは5方向（正面・右前・右・右後ろ・後ろ）だけ作り、左向きはゲーム側で左右反転して使う。 */
const THREE = require('three');
const { createCanvas } = require('@napi-rs/canvas');
const fs = require('fs'), path = require('path');
const OUT = process.argv[2] || '/tmp/crowd-raw'; fs.mkdirSync(OUT, { recursive: true });

// ---------- 乱数（毎回同じ絵になるように） ----------
let seed = 12345; const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
Math.random = rnd;

// ---------- WebGL（headless-gl） ----------
const MAXS = 768;
const gl = require('gl')(MAXS, MAXS, { preserveDrawingBuffer: true, antialias: false, alpha: true, premultipliedAlpha: true });
const RS = gl.getExtension('STACKGL_resize_drawingbuffer');
const fake = { width: MAXS, height: MAXS, style: {}, addEventListener() {}, removeEventListener() {}, getContext: () => gl };
const R = new THREE.WebGLRenderer({ canvas: fake, context: gl, alpha: true, premultipliedAlpha: true });
R.setPixelRatio(1); R.setClearColor(0x000000, 0); R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.12; R.outputColorSpace = THREE.SRGBColorSpace;
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
function setSize(w, h) { fake.width = w; fake.height = h; RS.resize(w, h); R.setSize(w, h, false); }
function grab(w, h) { // 読み出して上下反転・アルファの掛け算を戻す
  const px = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
  const out = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const s = ((h - 1 - y) * w + x) * 4, d = (y * w + x) * 4, a = px[s + 3];
    if (a) { const k = 255 / a; out[d] = px[s] * k; out[d + 1] = px[s + 1] * k; out[d + 2] = px[s + 2] * k; out[d + 3] = a; }
  }
  return out;
}
function savePNG(name, w, h, cells) { // cells: [{x,y,data,w,h}]
  const cv = createCanvas(w, h), g = cv.getContext('2d');
  cells.forEach(c => { const id = g.createImageData(c.w, c.h); id.data.set(c.data); g.putImageData(id, c.x, c.y); });
  fs.writeFileSync(path.join(OUT, name + '.png'), cv.toBuffer('image/png'));
}

// ---------- テクスチャ（キャンバスに描いた模様） ----------
const M = (o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: .85 }, o));
function tex(w, h, fn, rep) {
  const cv = createCanvas(w, h), g = cv.getContext('2d'); fn(g, w, h);
  const d = g.getImageData(0, 0, w, h).data;
  const t = new THREE.DataTexture(new Uint8Array(d.buffer.slice(0)), w, h, THREE.RGBAFormat);
  t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; if (rep) t.repeat.set(rep[0], rep[1]); t.needsUpdate = true; return t;
}
function speckle(g, w, h, base, n, a) { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { const v = rnd(); g.fillStyle = v < .5 ? `rgba(0,0,0,${a * rnd()})` : `rgba(255,255,255,${a * .5 * rnd()})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2); } }
function grime(g, w, h, a) { // 下の方ほど汚れる
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(30,20,10,0)'); gr.addColorStop(1, `rgba(30,20,10,${a})`); g.fillStyle = gr; g.fillRect(0, 0, w, h);
}
function bloodSpots(g, w, h, n, big) {
  for (let i = 0; i < n; i++) {
    const x = rnd() * w, y = rnd() * h, r = (big ? 4 : 2) + rnd() * (big ? 10 : 6);
    g.fillStyle = `rgba(${70 + rnd() * 50},${rnd() * 8},${rnd() * 8},.9)`; g.beginPath(); g.ellipse(x, y, r, r * (.6 + rnd() * .6), rnd() * 3, 0, 7); g.fill();
    if (rnd() < .35) { g.fillRect(x - .5, y, 1 + rnd(), r * (.6 + rnd())); } // たれた跡
  }
}
// 布：織り目・しわ・縫い目。holes=破れ（穴は透明。下の肌が見える）、blood=血のしみ
function cloth(col, o) {
  o = o || {};
  return tex(128, 128, (g, w, h) => {
    speckle(g, w, h, col, 1800, .35);
    g.globalAlpha = .04; for (let y = 0; y < h; y += 2) { g.fillStyle = y % 4 ? '#000' : '#fff'; g.fillRect(0, y, w, 1); } g.globalAlpha = 1;
    g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 2; for (let i = 0; i < 14; i++) { g.beginPath(); const x = rnd() * w, y = rnd() * h; g.moveTo(x, y); g.quadraticCurveTo(x + 10, y + 6, x + 20 + rnd() * 14, y + rnd() * 10); g.stroke(); }
    g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 1; for (let i = 0; i < 10; i++) { g.beginPath(); const x = rnd() * w, y = rnd() * h; g.moveTo(x, y); g.quadraticCurveTo(x + 10, y + 5, x + 22, y + rnd() * 8); g.stroke(); }
    g.strokeStyle = 'rgba(0,0,0,.18)'; g.setLineDash([3, 2]); g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke(); g.setLineDash([]);
    if (o.grime) grime(g, w, h, o.grime);
    if (o.blood) bloodSpots(g, w, h, o.blood, true);
    if (o.holes) { g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < o.holes; i++) { const x = rnd() * w, y = h * .15 + rnd() * h * .7; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 9; k++) { const a = k / 9 * 6.28, r = 3 + rnd() * 6; g.lineTo(x + Math.cos(a) * r * 1.4, y + Math.sin(a) * r); } g.fill(); } g.globalCompositeOperation = 'source-over'; }
  });
}
// 肌：まだら・血管・あざ。rot=ゾンビ（灰緑、腐り、血）
function skin(col, rot) {
  return tex(128, 128, (g, w, h) => {
    speckle(g, w, h, col, 1500, .3);
    if (rot) {
      for (let i = 0; i < 18; i++) { const x = rnd() * w, y = rnd() * h, r = 4 + rnd() * 12; const gr = g.createRadialGradient(x, y, 0, x, y, r); const c = rnd() < .5 ? '60,10,20' : rnd() < .5 ? '50,60,25' : '30,30,45'; gr.addColorStop(0, `rgba(${c},.75)`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
      g.strokeStyle = 'rgba(40,20,50,.55)'; g.lineWidth = 1; for (let i = 0; i < 14; i++) { g.beginPath(); let x = rnd() * w, y = rnd() * h; g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += rnd() * 10 - 5; y += rnd() * 10 - 3; g.lineTo(x, y); } g.stroke(); }
      for (let i = 0; i < 6; i++) { const x = rnd() * w, y = rnd() * h, r = 3 + rnd() * 6; g.fillStyle = '#5a0c10'; g.beginPath(); g.ellipse(x, y, r, r * .7, rnd() * 3, 0, 7); g.fill(); g.fillStyle = '#a3262a'; g.beginPath(); g.ellipse(x, y, r * .55, r * .35, rnd() * 3, 0, 7); g.fill(); } // 傷口
      bloodSpots(g, w, h, 5, false);
    } else {
      for (let i = 0; i < 10; i++) { const x = rnd() * w, y = rnd() * h, r = 6 + rnd() * 14; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(190,90,80,.18)'); gr.addColorStop(1, 'rgba(190,90,80,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
    }
  });
}
// 筋肉むき出し（ブルートの腕など）
const muscle = tex(128, 128, (g, w, h) => { g.fillStyle = '#6a1418'; g.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { g.strokeStyle = rnd() < .5 ? 'rgba(160,50,50,.7)' : 'rgba(40,0,5,.6)'; g.lineWidth = 2 + rnd() * 3; g.beginPath(); const x = rnd() * w; g.moveTo(x, 0); g.bezierCurveTo(x + rnd() * 20 - 10, h / 3, x + rnd() * 20 - 10, h * 2 / 3, x + rnd() * 10 - 5, h); g.stroke(); } for (let i = 0; i < 8; i++) { g.fillStyle = 'rgba(220,200,170,.5)'; g.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 4, 8 + rnd() * 12); } });
const denim = (col) => tex(128, 128, (g, w, h) => { speckle(g, w, h, col, 1200, .25); g.strokeStyle = 'rgba(255,255,255,.07)'; g.lineWidth = 1; for (let x = -h; x < w; x += 3) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + h, h); g.stroke(); } grime(g, w, h, .35); });
const leather = (col) => tex(64, 64, (g, w, h) => { speckle(g, w, h, col, 600, .3); g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(0, 0, w, h / 3); });
const hairTex = (col) => tex(64, 64, (g, w, h) => { g.fillStyle = col; g.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { g.strokeStyle = rnd() < .5 ? 'rgba(0,0,0,.35)' : 'rgba(255,255,255,.12)'; g.lineWidth = 1; g.beginPath(); const x = rnd() * w; g.moveTo(x, 0); g.lineTo(x + rnd() * 6 - 3, h); g.stroke(); } });
const metal = (col) => tex(64, 64, (g, w, h) => { speckle(g, w, h, col, 500, .25); for (let i = 0; i < 20; i++) { g.strokeStyle = 'rgba(255,255,255,.08)'; g.beginPath(); const y = rnd() * h; g.moveTo(0, y); g.lineTo(w, y + rnd() * 2); g.stroke(); } });

// ---------- 部品 ----------
const capsule = (r, l, rs) => new THREE.CapsuleGeometry(r, l, 6, rs || 14);
const sphere = (r, a, b, ...rest) => new THREE.SphereGeometry(r, a || 20, b || 14, ...rest);
function mesh(geo, mat, x, y, z, sx, sy, sz) { const m = new THREE.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); if (sx) m.scale.set(sx, sy, sz); m.castShadow = m.receiveShadow = true; return m; }
function rot(m, a, v) { m.rotation[a] = v; return m; }
function seg(r1, r2, l, mat) { // 関節の下にぶら下がる太さの変わる手足（上が r1、下が r2）
  const p = new THREE.Group(), geo = new THREE.CylinderGeometry(r1, r2, l, 14, 1);
  p.add(mesh(geo, mat, 0, -l / 2, 0)); p.add(mesh(sphere(r1, 12, 8), mat, 0, 0, 0)); p.end = new THREE.Group(); p.end.position.y = -l; p.add(p.end); p.end.add(mesh(sphere(r2, 12, 8), mat)); return p;
}
function hand(mat, s, claw) { // 手のひら＋指のかたまり＋親指
  const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(.085, .1, .045), mat, 0, -.05, 0)); g.add(mesh(capsule(.022, .07), mat, -.05, -.06, .015));
  for (let i = 0; i < 4; i++) { const f = mesh(capsule(claw ? .014 : .016, claw ? .09 : .06), mat, -.03 + i * .02, -.13, claw ? .02 : 0); f.rotation.x = claw ? -.5 : 0; g.add(f); }
  g.scale.setScalar(s || 1); return g;
}
function shoe(mat) { const g = new THREE.Group(); g.add(mesh(capsule(.06, .14), mat, 0, 0, .05, 1.1, .75, 1)); g.children[0].rotation.x = Math.PI / 2; g.add(mesh(new THREE.BoxGeometry(.13, .03, .26), M({ color: 0x0c0c0c, roughness: .9 }), 0, -.045, .05)); return g; }

// ---------- 人の体（関節：腰・背骨・首・あご・肩・ひじ・ももの付け根・ひざ） ----------
function person(o) {
  const g = new THREE.Group(), root = new THREE.Group(); g.add(root);
  const sk = M({ map: o.skinT, roughness: o.zombie ? .55 : .7 }), shirt = M({ map: o.shirtT, roughness: .95, alphaTest: .5, side: THREE.DoubleSide }), pants = M({ map: o.pantsT, roughness: .95, alphaTest: .5, side: THREE.DoubleSide });
  const sleeve = o.shortSleeve ? sk : shirt, shoeM = M({ map: leather(o.shoe || '#1d1915'), roughness: .6 });
  const W = o.wide || 1;
  const hips = new THREE.Group(); hips.position.y = 0.98; root.add(hips);
  hips.add(mesh(capsule(.17 * W, .14), pants, 0, -.02, 0, 1.25, 1, .85)); hips.children[0].rotation.z = Math.PI / 2;
  if (o.belt) hips.add(mesh(new THREE.CylinderGeometry(.2 * W, .2 * W, .05, 18), M({ color: o.belt, roughness: .5, metalness: .2 }), 0, .1, 0, 1.15, 1, .78));
  const spine = new THREE.Group(); spine.position.y = .08; hips.add(spine);
  // 胸：中に肌（破れ目から見える）、外にシャツ
  const chestGeo = capsule(.2 * W, .3, 18);
  if (o.shirtT.userData && o.holes) spine.add(mesh(chestGeo, M({ map: skin('#4e4a3c', true), roughness: .8 }), 0, .27, 0, 1.12, 1, .68)); // 破れ目の下は暗い肌
  const chest = mesh(chestGeo, shirt, 0, .27, 0, 1.2, 1, .74); spine.add(chest);
  if (o.vest) { spine.add(mesh(new THREE.BoxGeometry(.46 * W, .42, .3), M({ map: o.vest, roughness: .8 }), 0, .3, 0)); for (const px of [-.1, .1]) spine.add(mesh(new THREE.BoxGeometry(.08, .09, .04), M({ map: o.vest, roughness: .8 }), px, .2, .16)); }
  if (o.jacket) { for (const sx of [-1, 1]) { const flap = mesh(new THREE.BoxGeometry(.2 * W, .5, .05), M({ map: o.jacket, roughness: .9 }), sx * .12 * W, .25, .15); flap.rotation.y = sx * .25; spine.add(flap); } spine.add(mesh(capsule(.205 * W, .3, 18), M({ map: o.jacket, roughness: .9, side: THREE.BackSide }), 0, .27, -.01, 1.22, 1, .72)); }
  if (o.hood) spine.add(mesh(sphere(.17, 14, 10), shirt, 0, .52, -.12, 1.2, .7, .9));
  if (o.ribs) { const rib = M({ color: 0x9c8c74, roughness: .6 }); spine.add(mesh(sphere(.1, 12, 8), M({ color: 0x3a0508, roughness: .35 }), o.ribs * .08, .26, .135, 1, 1.25, .35)); for (let i = 0; i < 3; i++) spine.add(rot(mesh(capsule(.008, .09), rib, o.ribs * .08, .21 + i * .045, .165), 'z', Math.PI / 2 + o.ribs * .25)); }
  if (o.belly) { const b = mesh(sphere(.42, 24, 18), M({ map: skin('#9a9656', true), roughness: .35, emissive: 0x3a4a10, emissiveIntensity: .35 }), 0, .2, .1); spine.add(b); const pus = M({ color: 0xc8e070, emissive: 0x8fbf20, emissiveIntensity: 1.3, roughness: .2 }); for (let i = 0; i < 12; i++) { const a = rnd() * 6.28, hh = rnd() * .55 - .25; spine.add(mesh(sphere(.04 + rnd() * .05, 10, 8), pus, Math.cos(a) * .4, .2 + hh, Math.sin(a) * .38 + .12)); } const crack = M({ color: 0x3a0a08, roughness: .6 }); for (let i = 0; i < 5; i++) { const a = rnd() * 6.28; const c = mesh(capsule(.012, .18), crack, Math.cos(a) * .41, .2 + rnd() * .3 - .15, Math.sin(a) * .39 + .11); c.rotation.z = rnd() * 3; spine.add(c); } }
  // 首と頭
  const neck = new THREE.Group(); neck.position.y = .6; spine.add(neck);
  neck.add(mesh(capsule(.06 * W, .08), sk, 0, .02, 0));
  const head = new THREE.Group(); head.position.y = .12; neck.add(head);
  head.add(mesh(sphere(.13, 22, 16), sk, 0, .1, -.01, .95, 1.08, 1.05)); // 頭がい
  head.add(mesh(sphere(.09, 16, 10), sk, 0, .02, .045, 1.15, .9, 1)); // ほお
  head.add(rot(mesh(new THREE.ConeGeometry(.022, .06, 6), sk, 0, .07, .13), 'x', Math.PI / 2)); // 鼻
  for (const ex of [-1, 1]) head.add(mesh(sphere(.03, 8, 6), sk, ex * .125, .09, -.01, .5, 1, .8)); // 耳
  head.add(mesh(new THREE.BoxGeometry(.18, .025, .04), sk, 0, .13, .105)); // まゆの出っぱり
  const jaw = new THREE.Group(); jaw.position.set(0, .03, .0); head.add(jaw);
  jaw.add(mesh(sphere(.08, 16, 10, 0, 6.3, 1.2, 1.94), sk, 0, -.0, .04, 1.1, 1.0, 1.05));
  if (o.zombie) {
    const dark = M({ color: 0x1a0606, roughness: .9 }), glow = M({ color: 0xffe0a0, emissive: o.eyeCol || 0xffb030, emissiveIntensity: 2.2 });
    for (const ex of [-.045, .045]) { head.add(mesh(sphere(.028, 10, 8), dark, ex, .1, .11, 1, .8, .6)); head.add(mesh(sphere(.013, 8, 6), glow, ex, .1, .125)); }
    head.add(mesh(sphere(.05, 12, 8), dark, 0, .005, .1, 1.1, .9, .6)); // 開いた口
    const tooth = M({ color: 0xe6dcc0, roughness: .4 }); for (let i = 0; i < 5; i++) head.add(mesh(new THREE.BoxGeometry(.012, .016, .01), tooth, -.03 + i * .015, .03, .125));
    const bl = M({ color: 0x5a0408, roughness: .25 }); jaw.add(mesh(sphere(.05, 10, 8), bl, 0, -.05, .085, 1.2, 1.3, .5)); // あごの血
    spine.add(mesh(sphere(.1, 12, 8), bl, .02, .42, .15, 1, 1.5, .25)); // 胸にたれた血
    if (o.skull) head.add(mesh(sphere(.05, 10, 8), M({ color: 0xdcd2b8, roughness: .5 }), o.skull * .07, .19, .02, 1, .7, 1)); // 頭がい骨が見える
  } else {
    const white = M({ color: 0xf2f2f2, roughness: .3 }), iris = M({ color: 0x1a1410, roughness: .3 });
    for (const ex of [-.042, .042]) { head.add(mesh(sphere(.018, 10, 8), white, ex, .1, .112)); head.add(mesh(sphere(.009, 8, 6), iris, ex, .1, .127)); }
    head.add(mesh(new THREE.BoxGeometry(.05, o.scared ? .02 : .008, .01), M({ color: 0x5a2a2a }), 0, .025, .125)); // 口
  }
  if (o.hair) { const hm = M({ map: hairTex(o.hair), roughness: .95 }); head.add(mesh(sphere(.14, 18, 12, 0, 6.3, 0, 1.75), hm, 0, .115, -.015, 1, 1.05, 1.1)); if (o.longHair) { head.add(mesh(new THREE.BoxGeometry(.25, .32, .08), hm, 0, -.05, -.11)); for (const sx of [-1, 1]) head.add(mesh(capsule(.04, .22), hm, sx * .11, -.03, -.03)); } }
  if (o.helmet) { head.add(mesh(sphere(.165, 18, 12, 0, 6.3, 0, 1.55), M({ color: o.helmet, roughness: .7 }), 0, .12, -.01, 1, .95, 1.05)); head.add(mesh(new THREE.BoxGeometry(.14, .035, .03), M({ color: 0x111111, roughness: .2, metalness: .5 }), 0, .2, .13)); }
  if (o.cap) { const cm = M({ color: o.cap, roughness: .6 }); head.add(mesh(new THREE.CylinderGeometry(.14, .145, .09, 16), cm, 0, .23, -.01)); head.add(mesh(new THREE.BoxGeometry(.19, .02, .12), cm, 0, .19, .14)); head.add(mesh(new THREE.BoxGeometry(.04, .035, .01), M({ color: 0xd4af37, metalness: .8, roughness: .3 }), 0, .245, .135)); }
  // 腕（肩→ひじ→手）
  const arms = [];
  for (const sx of [-1, 1]) {
    spine.add(mesh(sphere(.085 * W, 12, 10), sleeve === sk ? shirt : sleeve, sx * .25 * W, .47, 0, 1, .85, .9));
    const up = seg(.075 * W, .06 * W, .3, sleeve); up.position.set(sx * .27 * W, .46, 0); spine.add(up);
    const fa = seg(.058 * W, .045 * W, .27, o.torn && sx > 0 ? sk : o.muscleArms ? M({ map: muscle, roughness: .4 }) : sleeve === shirt && !o.longSleeve ? sk : sleeve); up.end.add(fa);
    const h = hand(sk, W * (o.bigHands || 1), o.zombie); fa.end.add(h);
    arms.push({ up, fa, h });
  }
  // 脚（もも→ひざ→くつ）
  const legs = [];
  for (const sx of [-1, 1]) {
    const th = seg(.095, .07, .42, pants); th.position.set(sx * .1 * W, 0, 0); hips.add(th);
    const sh = seg(.068, .05, .42, o.tornPants && sx < 0 ? sk : pants); th.end.add(sh);
    const f = shoe(shoeM); f.position.set(0, -.03, 0); sh.end.add(f);
    legs.push({ th, sh, f });
  }
  if (o.gun) { // 銃：銃床・機関部・弾倉・銃身・ライト
    const gm = M({ map: metal('#1b1c1e'), metalness: .6, roughness: .45 }), gun = new THREE.Group();
    gun.add(mesh(new THREE.BoxGeometry(.06, .09, .42), gm, 0, 0, 0)); gun.add(mesh(new THREE.BoxGeometry(.045, .12, .16), gm, 0, -.03, -.27)); gun.add(mesh(new THREE.BoxGeometry(.04, .12, .05), gm, 0, -.1, .06));
    gun.add(rot(mesh(new THREE.CylinderGeometry(.015, .015, .34, 8), gm, 0, .02, .37), 'x', Math.PI / 2));
    gun.add(rot(mesh(new THREE.CylinderGeometry(.025, .025, .06, 10), M({ color: 0xffffee, emissive: 0xfff6d0, emissiveIntensity: 1.5 }), .04, -.01, .25), 'x', Math.PI / 2));
    spine.add(gun); o.gunM = gun;
  }
  g.scale.setScalar(o.scale || 1);
  return Object.assign(o, { g, root, hips, spine, neck, head, jaw, arms, legs, ph: 0 });
}
function hound(o) { // 犬ゾンビ：あばら・むき出しの肉・きばの見える口
  const g = new THREE.Group(), fur = M({ map: skin('#4e4038', true), roughness: .85 }), raw = M({ map: muscle, roughness: .4 });
  const body = new THREE.Group(); body.position.y = .62; g.add(body);
  body.add(rot(mesh(capsule(.155, .2, 16), fur, 0, .0, .15, .95, 1, 1.35), 'x', Math.PI / 2)); // 胸（深く短く）
  body.add(rot(mesh(capsule(.095, .24, 14), fur, 0, .07, -.2, 1, 1, 1.05), 'x', Math.PI / 2));           // 腰（細くしまった腹）
  body.add(mesh(sphere(.11, 12, 8), fur, 0, .05, -.38, 1.05, 1, 1)); // 尻
  const rib = M({ color: 0xd8ccb0, roughness: .5 }); for (let i = 0; i < 5; i++) { const r = mesh(new THREE.TorusGeometry(.16, .014, 5, 12, Math.PI), rib, 0, -.02, .04 + i * .055); r.rotation.y = Math.PI / 2; r.rotation.x = Math.PI; body.add(r); }
  body.add(mesh(sphere(.12, 12, 8), raw, .14, .04, -.05, .5, 1, 1.4));
  const neck = new THREE.Group(); neck.position.set(0, .12, .42); body.add(neck); neck.add(rot(mesh(capsule(.08, .16), fur, 0, .06, .02), 'x', -.8));
  const head = new THREE.Group(); head.position.set(0, .17, .1); neck.add(head);
  head.add(mesh(sphere(.14, 14, 10), fur, 0, 0, 0, 1, .92, 1.1)); head.add(rot(mesh(capsule(.065, .16), fur, 0, -.02, .17), 'x', Math.PI / 2));
  const jaw = new THREE.Group(); jaw.position.set(0, -.06, .06); head.add(jaw); jaw.add(rot(mesh(capsule(.045, .15), fur, 0, -.01, .1), 'x', Math.PI / 2 + .25));
  const tooth = M({ color: 0xece3c8, roughness: .4 }); for (let i = 0; i < 4; i++) { head.add(rot(mesh(new THREE.ConeGeometry(.01, .035, 5), tooth, -.03 + i * .02, -.07, .22), 'x', Math.PI)); }
  head.add(mesh(sphere(.03, 8, 6), M({ color: 0x5a0408, roughness: .25 }), 0, -.08, .2, 1.4, .6, 1.2));
  for (const ex of [-.055, .055]) { head.add(mesh(sphere(.022, 8, 6), M({ color: 0xffd080, emissive: 0xffa020, emissiveIntensity: 2.2 }), ex, .04, .1)); head.add(rot(mesh(new THREE.ConeGeometry(.045, .12, 4), fur, ex * 1.4, .13, -.03), 'x', -.3)); }
  const legs = [];
  for (const [lx, lz] of [[-.11, .3], [.11, .3], [-.11, -.33], [.11, -.33]]) { const up = seg(.065, .04, .3, fur); up.position.set(lx, -.02, lz); body.add(up); const lo = seg(.035, .028, .3, fur); up.end.add(lo); lo.end.add(mesh(sphere(.04, 8, 6), fur, 0, 0, .03, 1, .6, 1.4)); legs.push({ up, lo }); }
  const tail = seg(.03, .015, .3, fur); tail.position.set(0, .06, -.48); tail.rotation.x = -2.2; body.add(tail);
  return Object.assign(o, { g, root: g, body, legs, head, jaw, tail, ph: 0, dog: true });
}

// ---------- 光：真上やや手前からの月明かり＋左右対称のふちの光（左右反転しても不自然にならない） ----------
function stage() {
  const S = new THREE.Scene();
  S.add(new THREE.HemisphereLight(0xd4dcf4, 0x403830, 1.25));
  const k = new THREE.DirectionalLight(0xfff4e6, 2.3); k.position.set(0, 7, 5); k.castShadow = true; k.shadow.mapSize.set(1024, 1024); k.shadow.camera.left = k.shadow.camera.bottom = -3; k.shadow.camera.right = k.shadow.camera.top = 3; k.shadow.bias = -0.0008; k.shadow.radius = 3; S.add(k);
  for (const sx of [-1, 1]) { const r = new THREE.DirectionalLight(0x9fb8ff, 1.5); r.position.set(sx * 5, 3, -5); S.add(r); }
  const f = new THREE.DirectionalLight(0xffe0c0, .35); f.position.set(0, 1, 6); S.add(f);
  return S;
}
const ELEV = 0.85;
function camFor(size, cy) { const c = new THREE.OrthographicCamera(-size / 2, size / 2, size / 2, -size / 2, .1, 100); const d = 30; c.position.set(0, cy + Math.sin(ELEV) * d, Math.cos(ELEV) * d); c.lookAt(0, cy, 0); return c; }

// ---------- キャラの種類 ----------
const zCloth = ['#3e3a4a', '#4a3f35', '#2f3a40', '#5a4a3a'], zSkin = ['#6c785f', '#727d66', '#68715c', '#767c64'];
function make(kind, v) {
  if (kind === 'dog') return hound({ kind });
  if (kind === 'zcop') return person({ kind: 'walk', zombie: true, v: 1, skinT: skin('#6c785f', true), shirtT: cloth('#22325a', { blood: 6, holes: 3, grime: .4 }), holes: true, pantsT: cloth('#141a26', { blood: 2, grime: .5 }), cap: 0x121a2a, belt: 0x1a1a1a, torn: true, skull: 0 });
  if (kind === 'cop') return person({ kind, skinT: skin('#d9b08c'), shirtT: cloth('#22325a'), pantsT: cloth('#141a26', { grime: .2 }), vest: cloth('#1a1f2a'), cap: 0x121a2a, belt: 0x111111, gun: true, longSleeve: true });
  if (kind === 'civ') {
    if (v === 0) return person({ kind, skinT: skin('#e0bc98'), shirtT: cloth('#d8d4c8'), jacket: cloth('#c9a24a', { grime: .3 }), pantsT: denim('#33415a'), hair: '#2b1d14', longSleeve: true, scared: true });
    if (v === 1) return person({ kind, skinT: skin('#ecc6a4'), shirtT: cloth('#a8495c', { grime: .2 }), pantsT: denim('#2c3440'), hair: '#5b3e24', longHair: true, scared: true, shoe: '#5a2a2a' });
    return person({ kind, skinT: skin('#c99a78'), shirtT: cloth('#467f8f', { grime: .25 }), hood: true, pantsT: cloth('#3a3a3a', { grime: .3 }), hair: '#141414', longSleeve: true, scared: true, shoe: '#e8e8e8' });
  }
  const base = { kind, zombie: true, v, holes: true, belt: v === 1 ? 0x3a2a1a : null };
  if (kind === 'spit') return person(Object.assign(base, { skinT: skin('#657a44', true), shirtT: cloth('#3f4a3a', { blood: 3, holes: 5, grime: .5 }), pantsT: cloth('#25232b', { blood: 2, holes: 2, grime: .5 }), glowSac: true, eyeCol: 0xa0ff40, wide: .9 }));
  if (kind === 'bloat') return person(Object.assign(base, { skinT: skin('#8a864a', true), shirtT: cloth('#6b5a3a', { blood: 3, holes: 7, grime: .5 }), pantsT: cloth('#3a332a', { grime: .5 }), belly: true, scale: 1.08, eyeCol: 0xc8ff50 }));
  if (kind === 'brute') return person(Object.assign(base, { skinT: skin('#596254', true), shirtT: cloth('#2f3640', { blood: 6, holes: 8, grime: .5 }), pantsT: cloth('#25232b', { blood: 3, holes: 2, grime: .6 }), scale: 1.5, wide: 1.4, muscleArms: true, bigHands: 1.4, shortSleeve: true, skull: 1, eyeCol: 0xff5020 }));
  return person(Object.assign(base, { skinT: skin(zSkin[v], true), shirtT: cloth(zCloth[v], { blood: 3 + v, holes: 2 + (v >> 1), grime: .5 }), pantsT: cloth(['#25232b', '#2c3440', '#33302a', '#1f2a24'][v], { blood: 2, holes: v === 2 ? 3 : 1, grime: .55 }), hair: [null, '#2b1d14', '#5b5040', null][v], torn: v === 3, tornPants: v === 2, ribs: v === 2 ? 1 : v === 0 ? -1 : 0, skull: v === 3 ? -1 : 0, shortSleeve: v === 1 }));
}
function addSac(z) { if (!z.glowSac) return; const s = mesh(sphere(.09, 14, 10), M({ color: 0xb8e060, emissive: 0x80d020, emissiveIntensity: 2, roughness: .2, transparent: true, opacity: .92 }), 0, -.04, .08, 1.2, 1, 1); z.neck.add(s); z.head.add(mesh(capsule(.012, .1), M({ color: 0xa8e040, emissive: 0x70c010, emissiveIntensity: 1.5 }), .02, -.04, .12)); }

// ---------- ポーズ（ph＝歩きの位相 0..2π） ----------
function setArm(a, sx, upX, upZ, el, wrist) { a.up.rotation.set(upX, 0, upZ * sx); a.fa.rotation.set(el, 0, 0); a.h.rotation.set(wrist || 0, 0, 0); }
function walkLegs(z, ph, amp, knee, lift) {
  z.legs.forEach((l, i) => { const p = ph + (i ? Math.PI : 0), s = Math.sin(p); l.th.rotation.set(-s * amp, 0, 0); l.sh.rotation.set(Math.max(0, Math.cos(p)) * knee + .08, 0, 0); l.f.rotation.set(-.1 - Math.max(0, -Math.sin(p)) * .2, 0, 0); });
  z.hips.position.y = .98 - (1 - Math.abs(Math.cos(ph))) * (lift || .03);
}
const _a = new THREE.Vector3(), _b = new THREE.Vector3();
function holdGun(z, droop) { // 銃を右手（引き金）から左手（先台）の方向に向けて持たせる
  z.g.updateMatrixWorld(true); z.arms[1].h.getWorldPosition(_a); z.arms[0].h.getWorldPosition(_b);
  const dir = _b.clone().sub(_a).normalize(); dir.y -= droop; const tgt = _a.clone().add(dir.multiplyScalar(3));
  z.spine.worldToLocal(_a); _a.y -= .02; z.gunM.position.copy(_a); z.gunM.lookAt(tgt); z.gunM.translateZ(.05);
}
function pose(z, ph, i) {
  if (z.dog) { // ギャロップ
    z.legs.forEach((l, k) => { const p = ph + (k < 2 ? 0 : 1.6) + (k % 2) * .5, s = Math.sin(p); l.up.rotation.x = s * .75; l.lo.rotation.x = (k < 2 ? -1 : 1) * (.35 + Math.max(0, Math.cos(p)) * .7); });
    z.body.rotation.x = Math.sin(ph) * .08; z.body.position.y = .62 + Math.abs(Math.sin(ph)) * .05; z.jaw.rotation.x = .45 + Math.sin(ph * 2) * .15; z.tail.rotation.z = Math.sin(ph * 1.5) * .4; z.head.rotation.x = Math.sin(ph) * .1; return;
  }
  const s = Math.sin(ph);
  z.spine.rotation.set(0, 0, 0); z.neck.rotation.set(0, 0, 0); z.head.rotation.set(0, 0, 0); z.hips.rotation.set(0, 0, 0); z.jaw.rotation.set(0, 0, 0); z.root.position.set(0, 0, 0);
  if (z.kind === 'civ') {
    if (i === 'walk') { walkLegs(z, ph, .4, .55); z.arms.forEach((a, k) => setArm(a, k ? 1 : -1, (k ? 1 : -1) * s * .4 - .05, -.08, -.25 - Math.max(0, (k ? 1 : -1) * s) * .3)); z.spine.rotation.y = s * .06; return; }
    if (i === 'run') { walkLegs(z, ph, .9, 1.5, .1); z.spine.rotation.x = .2; z.neck.rotation.x = -.25; z.jaw.rotation.x = .25; z.arms.forEach((a, k) => setArm(a, k ? 1 : -1, -2.75 + Math.sin(ph * 2 + k) * .2, -.35 + Math.sin(ph * 2) * .1, -.5 - Math.sin(ph * 2 + k * 3) * .3)); return; }
    if (i === 'cower') { z.hips.position.y = .46; z.hips.rotation.x = .1; z.legs.forEach((l, k) => { l.th.rotation.set(-1.5, 0, (k ? 1 : -1) * .25); l.sh.rotation.set(2.0, 0, 0); l.f.rotation.set(-.4, 0, 0); }); z.spine.rotation.x = .35; z.neck.rotation.x = .45; z.arms.forEach((a, k) => setArm(a, k ? 1 : -1, -1.7 + Math.sin(ph + k) * .1, .55, -2.4)); return; }
  }
  if (z.kind === 'cop') {
    z.legs.forEach((l, k) => { l.th.rotation.set(k ? .15 : -.25, 0, (k ? 1 : -1) * .06); l.sh.rotation.set(k ? .1 : .35, 0, 0); l.f.rotation.set(0, 0, 0); }); z.hips.position.y = .95;
    if (i === 'reload') { z.spine.rotation.x = .15; z.neck.rotation.x = .55; setArm(z.arms[1], 1, -.55, -.2, -1.15); setArm(z.arms[0], -1, -.75, -.55, -1.2); holdGun(z, .25); }
    else { z.spine.rotation.x = .06; setArm(z.arms[1], 1, -.75, -.3, -1.45); setArm(z.arms[0], -1, -1.3, -.62, -.45); holdGun(z, 0); }
    return;
  }
  // ゾンビ：前かがみ、足を引きずる（片足は引きずり気味）、首をかしげる、腕を前に
  const v = z.v || 0, drag = v === 1 ? .55 : 1;
  z.legs.forEach((l, k) => { const p = ph + (k ? Math.PI : 0), ss = Math.sin(p), a = k ? .42 * drag : .5; l.th.rotation.set(-ss * a - .05, 0, (k ? 1 : -1) * .05); l.sh.rotation.set(Math.max(0, Math.cos(p)) * (k && v === 1 ? .25 : .6) + .12, 0, 0); l.f.rotation.set(k && v === 1 ? .35 : -.05, k && v === 1 ? .3 : 0, 0); });
  z.hips.position.y = .96 - Math.abs(Math.sin(ph)) * .04; z.hips.rotation.z = Math.sin(ph) * .06;
  z.spine.rotation.set(.35 + (z.kind === 'spit' ? .25 : 0), Math.sin(ph) * .08, Math.sin(ph) * .05);
  z.neck.rotation.set(.25 + Math.sin(ph * .5) * .1, 0, (v % 2 ? -.35 : .3)); z.jaw.rotation.x = .35 + Math.max(0, Math.sin(ph * 2)) * .2;
  if (z.kind === 'bloat') { z.spine.rotation.x = -.05; z.neck.rotation.x = .1; setArm(z.arms[0], -1, -.5 + s * .2, -.5, -.6); setArm(z.arms[1], 1, -.5 - s * .2, -.5, -.6); return; }
  if (z.kind === 'spit') { z.neck.rotation.x = -.35; z.jaw.rotation.x = .7; setArm(z.arms[0], -1, s * .3 + .1, -.3, -.4); setArm(z.arms[1], 1, -s * .3 + .1, -.3, -.4); return; }
  if (z.kind === 'brute') { setArm(z.arms[0], -1, -.6 + s * .35, -.35, -.5, .2); setArm(z.arms[1], 1, -.6 - s * .35, -.35, -.5, .2); z.spine.rotation.x = .45; return; }
  if (v === 1) { setArm(z.arms[0], -1, -1.35 + Math.sin(ph + 1) * .15, -.1, -.25, .4); setArm(z.arms[1], 1, .15 + s * .1, -.1, -.1); return; } // 片腕はだらり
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
    else { pose(z, 0, 'walk'); z.spine.rotation.set(0, 0, 0); z.hips.position.y = .98; setArm(z.arms[0], -1, -.4, -1.3, -.5); setArm(z.arms[1], 1, .3, -.5, -.2); z.legs[0].th.rotation.set(.25, 0, -.22); z.legs[1].th.rotation.set(-.1, 0, .12); z.legs.forEach(l => { l.sh.rotation.set(.2, 0, 0); l.f.rotation.set(.6, 0, 0); }); z.neck.rotation.set(0, 0, .5); z.jaw.rotation.x = .4; z.g.rotation.x = -Math.PI / 2; z.g.position.set(0, .16, .9); }
    const c = camFor(2.3, .2); c.position.set(0, 30, .5); c.lookAt(0, 0, 0); R.render(S, c); cells.push({ x: k * CELL, y: 0, w: CELL, h: CELL, data: grab(CELL, CELL) });
  });
  savePNG('dead', CELL * list.length, CELL, cells); console.log('dead');
}
function prop(name, obj, w, h, cy, rotY, px) {
  px = (px || 64) * SS; const W2 = Math.round(w * px), H2 = Math.round(h * px); setSize(W2, H2); const S = stage(); obj.rotation.y = rotY || 0; S.add(obj);
  S.children.forEach(l => { if (l.isDirectionalLight && l.castShadow) { l.shadow.camera.left = l.shadow.camera.bottom = -7; l.shadow.camera.right = l.shadow.camera.top = 7; l.shadow.camera.updateProjectionMatrix(); l.shadow.mapSize.set(2048, 2048); } });
  const c = new THREE.OrthographicCamera(-w / 2, w / 2, h / 2, -h / 2, .1, 100); const d = 30; c.position.set(0, cy + Math.sin(ELEV) * d, Math.cos(ELEV) * d); c.lookAt(0, cy, 0);
  R.render(S, c); savePNG(name, W2, H2, [{ x: 0, y: 0, w: W2, h: H2, data: grab(W2, H2) }]); console.log('prop', name);
}

// ---------- 乗り物と家 ----------
function car(col, kind) { // kind: car / police / amb
  const g = new THREE.Group(), paint = M({ color: col, roughness: .32, metalness: .12 }), glass = M({ color: 0x2a3a4c, roughness: .12, metalness: .25 }), black = M({ color: 0x111111, roughness: .85 }), chrome = M({ color: 0xcccccc, roughness: .2, metalness: 1 });
  const L = kind === 'amb' ? 5.2 : 4.6, Wd = kind === 'amb' ? 2.2 : 2.05;
  g.add(mesh(new THREE.BoxGeometry(Wd, .55, L), paint, 0, .62, 0));
  g.add(rot(mesh(capsule(.28, L - .6, 12), paint, -Wd / 2 + .28, .78, 0, 1, 1, 1), 'x', Math.PI / 2)); g.add(rot(mesh(capsule(.28, L - .6, 12), paint, Wd / 2 - .28, .78, 0), 'x', Math.PI / 2));
  g.add(mesh(new THREE.BoxGeometry(Wd - .3, .3, L - .4), paint, 0, .95, 0));
  if (kind === 'amb') { g.add(mesh(new THREE.BoxGeometry(Wd, 1.5, 3.2), paint, 0, 1.75, -.9)); g.add(mesh(new THREE.BoxGeometry(Wd - .2, .7, 1.3), glass, 0, 1.4, 1.35)); const red = M({ color: 0xc92a2a, roughness: .5 }); g.add(mesh(new THREE.BoxGeometry(Wd + .02, .22, 3.2), red, 0, 1.3, -.9)); for (const [x, y, z, a, b, c2] of [[0, 2.52, -.9, .25, .02, 1.1], [0, 2.52, -.9, 1.1, .02, .25]]) g.add(mesh(new THREE.BoxGeometry(a, b, c2), red, x, y, z)); g.add(mesh(new THREE.BoxGeometry(.9, .14, .3), M({ color: 0x300000, emissive: 0xff2020, emissiveIntensity: 2.5 }), 0, 2.58, .65)); }
  else {
    const cab = mesh(new THREE.BoxGeometry(Wd - .2, .62, 2.3), glass, 0, 1.36, -.15); g.add(cab);
    g.add(mesh(new THREE.BoxGeometry(Wd - .26, .06, 1.75), kind === 'police' ? M({ color: 0xf1f3f5, roughness: .35 }) : paint, 0, 1.69, -.2));
    for (const sx of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(.06, .6, .1), paint, sx * (Wd / 2 - .12), 1.36, .55));
    if (kind === 'police') { g.add(mesh(new THREE.BoxGeometry(1.3, .12, .34), black, 0, 1.78, -.1)); g.add(mesh(new THREE.BoxGeometry(.55, .14, .3), M({ color: 0x330000, emissive: 0xff1818, emissiveIntensity: 3 }), -.33, 1.82, -.1)); g.add(mesh(new THREE.BoxGeometry(.55, .14, .3), M({ color: 0x000033, emissive: 0x2050ff, emissiveIntensity: 3 }), .33, 1.82, -.1)); for (const sx of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(.02, .42, 2.6), M({ color: 0x15181c, roughness: .4 }), sx * (Wd / 2 + .005), .72, 0)); g.add(mesh(new THREE.BoxGeometry(Wd - .1, .02, 1.2), M({ color: 0x15181c }), 0, 1.11, 1.6)); }
  }
  for (const [wx, wz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) { const w = mesh(new THREE.CylinderGeometry(.4, .4, .28, 20), black, wx * (Wd / 2 - .08), .4, wz * (L / 2 - .85)); w.rotation.z = Math.PI / 2; g.add(w); const r = mesh(new THREE.CylinderGeometry(.22, .22, .3, 12), chrome, wx * (Wd / 2 - .07), .4, wz * (L / 2 - .85)); r.rotation.z = Math.PI / 2; g.add(r); }
  const hl = M({ color: 0x333333, emissive: 0xfff2d0, emissiveIntensity: kind === 'car' ? .3 : 1.6 }), tl = M({ color: 0x400000, emissive: 0xff2020, emissiveIntensity: .8 });
  for (const sx of [-1, 1]) { g.add(mesh(new THREE.BoxGeometry(.42, .16, .05), hl, sx * .66, .78, L / 2 + .01)); g.add(mesh(new THREE.BoxGeometry(.38, .14, .05), tl, sx * .7, .8, -L / 2 - .01)); g.add(mesh(new THREE.BoxGeometry(.12, .1, .2), paint, sx * (Wd / 2 + .06), 1.15, .75)); }
  g.add(mesh(new THREE.BoxGeometry(Wd - .1, .16, .12), black, 0, .45, L / 2 + .02)); g.add(mesh(new THREE.BoxGeometry(Wd - .1, .16, .12), black, 0, .45, -L / 2 - .02));
  if (kind === 'car' && col === 0x6e2a2a) { g.add(mesh(new THREE.BoxGeometry(.8, .02, .6), M({ color: 0x3a0606, roughness: .3 }), .3, 1.7, -.2)); } // 屋根の血
  return g;
}
function lhouse(col) {
  const g = new THREE.Group(), wallT = tex(128, 128, (gg, w, h) => { speckle(gg, w, h, col, 1400, .25); gg.strokeStyle = 'rgba(0,0,0,.28)'; gg.lineWidth = 1; for (let y = 0; y < h; y += 8) { gg.beginPath(); gg.moveTo(0, y); gg.lineTo(w, y); gg.stroke(); } gg.fillStyle = 'rgba(255,255,255,.05)'; for (let y = 1; y < h; y += 8) gg.fillRect(0, y, w, 1); grime(gg, w, h, .5); }, [2, 1]);
  const roofT = tex(128, 128, (gg, w, h) => { speckle(gg, w, h, '#5a463c', 1600, .3); for (let y = 0; y < h; y += 10) for (let x = (y / 10 % 2) * 8; x < w; x += 16) { gg.strokeStyle = 'rgba(0,0,0,.45)'; gg.strokeRect(x, y, 16, 10); gg.fillStyle = `rgba(255,255,255,${rnd() * .06})`; gg.fillRect(x + 1, y + 1, 14, 8); } }, [3, 3]);
  const b = mesh(new THREE.BoxGeometry(4.4, 3.6, 8.6), M({ map: wallT, roughness: .9 }), 0, 1.8, 0); g.add(b);
  const tri = new THREE.Shape(); tri.moveTo(-2.65, 0); tri.lineTo(2.65, 0); tri.lineTo(0, 1.75); tri.lineTo(-2.65, 0);
  const rg = new THREE.ExtrudeGeometry(tri, { depth: 9.4, bevelEnabled: false }); rg.translate(0, 0, -4.7); rg.computeVertexNormals();
  const roof = mesh(rg, M({ map: roofT, roughness: .85 }), 0, 3.6, 0); g.add(roof); // 切妻屋根
  g.add(mesh(new THREE.BoxGeometry(.1, .1, 9.5), M({ color: 0x3a2c26, roughness: .8 }), 0, 5.37, 0)); // 棟
  g.add(mesh(new THREE.BoxGeometry(.5, 1.4, .5), M({ color: 0x5a4038, roughness: .9 }), 1, 5.4, -2));
  const frame = M({ color: 0xe8e2d0, roughness: .6 });
  for (const wz of [-2.6, 0, 2.6]) for (const sx of [-1, 1]) { const lit = rnd() < .5; const w = mesh(new THREE.PlaneGeometry(1.1, 1), M({ color: 0x111111, emissive: lit ? 0xffc46b : 0x0a0f18, emissiveIntensity: lit ? 1.3 : 1 }), sx * 2.21, 2, wz); w.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2; g.add(w); g.add(mesh(new THREE.BoxGeometry(.08, 1.2, 1.3), frame, sx * 2.2, 2, wz)); const wf = mesh(new THREE.PlaneGeometry(1.0, .9), M({ color: 0x0a0a0a, transparent: true, opacity: 0 }), 0, 0, 0); void wf; }
  g.add(mesh(new THREE.BoxGeometry(1.1, 2, .1), M({ color: 0x3b2a1a, roughness: .7 }), 0, 1, 4.33)); g.add(mesh(new THREE.BoxGeometry(2.2, .15, 1.2), M({ color: 0x777777, roughness: .9 }), 0, .08, 4.9)); g.add(mesh(new THREE.BoxGeometry(2.4, .12, 1.4), M({ color: 0x3a2a24 }), 0, 2.5, 4.9));
  g.add(mesh(sphere(.05, 8, 6), M({ color: 0xffe9b0, emissive: 0xffd070, emissiveIntensity: 3 }), .7, 2.2, 4.4));
  return g;
}

// ---------- 実行 ----------
const only = process.argv[3] ? process.argv[3].split(',') : null, want = (n) => !only || only.includes(n);
const ZP = [['walk', 8]];
for (let v = 0; v < 4; v++) if (want('walk' + v)) sheet('walk' + v, 'walk', v, 2.1, 1.05, ZP);
if (want('zcop')) sheet('zcop', 'zcop', 0, 2.15, 1.07, ZP);
if (want('dog')) sheet('dog', 'dog', 0, 2.2, .55, ZP);
if (want('spit')) sheet('spit', 'spit', 0, 2.1, 1.05, ZP);
if (want('bloat')) sheet('bloat', 'bloat', 0, 2.45, .875, ZP);
if (want('brute')) sheet('brute', 'brute', 0, 3.3, 1.5, ZP);
if (want('cop')) sheet('cop', 'cop', 0, 2.1, .97, [['aim', 1], ['reload', 1]]);
for (let v = 0; v < 3; v++) if (want('civ' + v)) sheet('civ' + v, 'civ', v, 2.15, 1.02, [['walk', 8], ['run', 8], ['cower', 2]]);
if (want('dead')) dead([['walk', 0], ['walk', 1], ['walk', 2], ['civ', 0], ['civ', 1], ['civ', 2], ['cop', 0], ['dog', 0]]);
if (want('police')) prop('police', car(0xe9ecef, 'police'), 5.4, 5.4, .8, Math.PI / 2);
if (want('car0')) prop('car0', car(0x6e2a2a, 'car'), 5.4, 5.4, .8, 0);
if (want('car1')) prop('car1', car(0x34506f, 'car'), 5.4, 5.4, .8, Math.PI);
if (want('carh')) prop('carh', car(0x5d5f63, 'car'), 5.4, 5.4, .8, -Math.PI / 2);
if (want('amb')) prop('amb', car(0xf1f3f5, 'amb'), 5.4, 5.4, .8, 0);
if (want('ambh')) prop('ambh', car(0xf1f3f5, 'amb'), 5.4, 5.4, .8, Math.PI / 2);
['#7a5048', '#4d5f78', '#6b6650', '#4a6458'].forEach((c, i) => { if (want('house' + i)) prop('house' + i, lhouse(c), 6, 12, 2.2, 0); });
