'use strict';
const $ = id => document.getElementById(id);
const rand = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.random() * a.length | 0];
const LANES = [-2.4, 0, 2.4];

/* ---------- save ---------- */
const save = { best: 0, coins: 0, owned: [0], char: 0, lang: 'bn', mode: 'run', check: null, hat: 0, profile: { name: '', phone: '', bio: '' }, sound: true, music: true, high: true };
try { Object.assign(save, JSON.parse(localStorage.getItem('jungleRush')) || {}); } catch (e) {}
const store = () => { try { localStorage.setItem('jungleRush', JSON.stringify(save)); } catch (e) {} };

/* ---------- audio (synthesised) ---------- */
let ac;
function audioStart() {
  const C = window.AudioContext || window.webkitAudioContext;
  if (!ac && C) ac = new C();
  if (ac && ac.state === 'suspended') ac.resume();
}
function tone(f, d = .1, type = 'sine', vol = .15, to = f, music = false) {
  if (!ac || !(music || save.sound)) return;
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(to, t + d);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(.001, t + d);
  o.connect(g).connect(ac.destination);
  o.start(t); o.stop(t + d);
}
const sfx = {
  click: () => tone(500, .07, 'square', .08),
  coin: () => { tone(988, .08); setTimeout(() => tone(1319, .12), 60); },
  jump: () => tone(250, .25, 'triangle', .2, 650),
  slide: () => tone(400, .3, 'sawtooth', .08, 90),
  crash: () => tone(160, .5, 'sawtooth', .35, 30),
  step: () => tone(90, .05, 'triangle', .12, 50),
  power: () => tone(300, .4, 'square', .1, 1200)
};

/* ---------- scene ---------- */
const renderer = new THREE.WebGLRenderer({ canvas: $('game'), antialias: true });
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x9fd8e8, 35, 115);
scene.background = new THREE.Color(0x9fd8e8);
const camera = new THREE.PerspectiveCamera(60, 1, .1, 200);
scene.add(new THREE.HemisphereLight(0xdff5ff, 0x3b5a2a, .75));
const sun = new THREE.DirectionalLight(0xfff0c0, .85);
sun.position.set(8, 18, 6);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 30, bottom: -30 });
scene.add(sun);

const mat = c => new THREE.MeshLambertMaterial({ color: c });
const M = {
  ground: mat(0x4f9a36), leaf: mat(0x23813b), trunk: mat(0x7a4a25), rock: mat(0x85877d),
  wood: mat(0xa8672f), stone: mat(0xb9ad8c), dark: mat(0x1c2420), water: mat(0x2fa9c9),
  gold: new THREE.MeshPhongMaterial({ color: 0xffc400, emissive: 0x664400, shininess: 90 })
};
const G = {
  box: new THREE.BoxGeometry(1, 1, 1), cyl: new THREE.CylinderGeometry(.5, .5, 1, 10),
  cone: new THREE.ConeGeometry(.5, 1, 8), ball: new THREE.DodecahedronGeometry(.5, 0),
  plane: new THREE.PlaneGeometry(1, 1), smooth: new THREE.SphereGeometry(.5, 20, 16),
  taper: new THREE.CylinderGeometry(.38, .5, 1, 18), ring: new THREE.TorusGeometry(.75, .09, 8, 24)
};
function part(parent, geo, m, sx, sy, sz, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(G[geo], m);
  o.scale.set(sx, sy, sz); o.position.set(x, y, z);
  o.castShadow = geo !== 'plane'; o.receiveShadow = true;
  parent.add(o);
  return o;
}
function flat(m, w, l, x, y) { const p = part(scene, 'plane', m, w, l, 1, x, y, -80); p.rotation.x = -Math.PI / 2; return p; }

const cv = document.createElement('canvas');
cv.width = cv.height = 128;
const cx = cv.getContext('2d');
cx.fillStyle = '#b98a55'; cx.fillRect(0, 0, 128, 128);
for (let i = 0; i < 500; i++) { cx.fillStyle = pick(['#a47744', '#caa06a', '#8d6438']); cx.fillRect(rand(0, 128), rand(0, 128), rand(2, 6), rand(2, 4)); }
cx.fillStyle = '#7d5730'; cx.fillRect(0, 0, 128, 5);
const tex = new THREE.CanvasTexture(cv);
tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
tex.repeat.set(1, 25);
const pathMat = new THREE.MeshLambertMaterial({ map: tex });
flat(M.ground, 160, 220, 0, -.05);
flat(pathMat, 8, 200, 0, 0);
const water = flat(M.water, 2.5, 200, -6, 0);
const rc = document.createElement('canvas');
rc.width = rc.height = 128;
const rx = rc.getContext('2d');
rx.fillStyle = '#454a52'; rx.fillRect(0, 0, 128, 128);
rx.fillStyle = '#fff'; for (const x of [42, 84]) rx.fillRect(x, 20, 3, 60);
rx.fillStyle = '#ffc400'; for (const x of [2, 122]) rx.fillRect(x, 0, 4, 128);
const road = new THREE.CanvasTexture(rc);
road.wrapS = road.wrapT = THREE.RepeatWrapping; road.repeat.set(1, 25);
const C = { red: mat(0xd93a32), blue: mat(0x2f7fd1), yellow: mat(0xf5c02c), white: mat(0xf4f1ea), glass: mat(0x274a63) };
for (let i = 0; i < 9; i++) part(scene, 'cone', M.rock, rand(30, 45), rand(18, 34), 20, -90 + i * 23, 6, -108);

/* ---------- scenery ---------- */
const scenery = [];
for (let i = 0; i < 80; i++) {
  const g = new THREE.Group(), side = i % 2 ? 1 : -1, kind = i % 10;
  if (kind < 6) {
    const h = rand(3, 6);
    part(g, 'cyl', M.trunk, .5, h, .5, 0, h / 2);
    part(g, 'cone', M.leaf, 3.4, 2.4, 3.4, 0, h);
    part(g, 'cone', M.leaf, 2.6, 2.2, 2.6, 0, h + 1.1);
  } else if (kind < 8) {
    part(g, 'ball', M.leaf, 2, 1.4, 2, 0, .5);
    part(g, 'ball', M.rock, 1, .8, 1, 1, .3, .8);
  } else {
    part(g, 'cyl', M.stone, 1, rand(2, 5), 1, 0, 1.5);
    part(g, 'box', M.stone, 1.6, .4, 1.6, 0, .2);
  }
  const nature = new THREE.Group(), house = new THREE.Group();
  while (g.children.length) nature.add(g.children[0]);
  if (i % 6 < 2) {
    const h = rand(4, 11);
    part(house, 'box', pick([C.red, C.blue, C.yellow, C.white]), 3, h, 3.5, 0, h / 2);
    for (let f = 1.2; f < h - .5; f += 1.5) part(house, 'box', C.glass, 3.05, .7, 2.8, 0, f);
  }
  house.visible = false; g.add(nature, house);
  g.position.set(side * rand(side < 0 ? 8.5 : 5.8, 14), 0, 8 - i * 1.5);
  scene.add(g); scenery.push(g);
}
// Wooden bridge that passes under the runner now and then
const bridge = new THREE.Group();
for (let i = 0; i < 30; i++) part(bridge, 'box', M.wood, 8.4, .06, .8, 0, .02, -i);
for (const x of [-4.3, 4.3]) {
  part(bridge, 'box', M.trunk, .2, .2, 30, x, 1, -14.5);
  for (let i = 0; i < 30; i += 4) part(bridge, 'box', M.trunk, .3, 1.1, .3, x, .55, -i);
}
bridge.position.z = -150; scene.add(bridge);

const ENV = [ // name, sky, ground, leaves, rock, stone
  ['Green Jungle', 0x9fd8e8, 0x4f9a36, 0x23813b, 0x85877d, 0xb9ad8c],
  ['Mountain Forest', 0xb7c9e0, 0x5d7a48, 0x1f5c48, 0x6d7480, 0x9a9ea6],
  ['Ancient Temple', 0xf3c98b, 0x71823a, 0x55702a, 0x8a7355, 0xd1a85f],
  ['Desert Adventure', 0xffdca8, 0xd9a85c, 0x8a9a3c, 0xb06f42, 0xd9915a],
  ['Snow Mountain', 0xc9dcea, 0xeef4f8, 0xcfe6e4, 0x7f92a6, 0xaebfd0]
];
const tmp = new THREE.Color();
function tint(env, k) {
  const e = ENV[env];
  scene.background.lerp(tmp.set(e[1]), k); scene.fog.color.copy(scene.background);
  [M.ground, M.leaf, M.rock, M.stone].forEach((m, i) => m.color.lerp(tmp.set(e[i + 2]), k));
}

/* ---------- player ---------- */
const CHARS = [ // name, price, shirt, trousers, hat
  ['Default Explorer', 0, 0x454a52, 0x35507a, 0x34405a],
  ['Jungle Runner', 150, 0x2e9e57, 0x26352c, 0xd9402f],
  ['Adventure Boy', 300, 0x2878c8, 0x5a4634, 0xf2c230],
  ['Speed Runner', 600, 0xd92f45, 0x1d2433, 0xffffff],
  ['Golden Explorer', 1200, 0xffc400, 0x9a6b00, 0xffe27a],
  ['Maya', 0, 0x7b93d6, 0x2b3a5f, 0x8a7fd0]
];
const skin = mat(0xe0a878), shirt = mat(0), pants = mat(0), hatM = mat(0);
const player = new THREE.Group(), body = new THREE.Group(), limbs = [];
player.add(body); scene.add(player);
const eyeW = mat(0xffffff), iris = mat(0x4a2414), hair = mat(0x6b3418), lip = mat(0xc9545a), blush = mat(0xf0a090), tee = mat(0x8a7562);
part(body, 'taper', shirt, .9, .9, .62, 0, 1.3);
part(body, 'smooth', shirt, .86, .4, .6, 0, 1.68);
part(body, 'smooth', shirt, .62, .48, .4, 0, 1.68, .26); // hood
part(body, 'taper', skin, .24, .25, .24, 0, 1.9);
part(body, 'smooth', skin, .84, .86, .8, 0, 2.3);
for (const x of [-1, 1]) {
  part(body, 'smooth', skin, .14, .2, .12, x * .42, 2.28);
  part(body, 'smooth', eyeW, .2, .22, .08, x * .17, 2.32, -.37);
  part(body, 'smooth', iris, .13, .16, .06, x * .17, 2.31, -.41);
  part(body, 'smooth', eyeW, .04, .04, .03, x * .17 + .03, 2.35, -.445);
  part(body, 'box', hair, .2, .035, .04, x * .18, 2.49, -.37);
  part(body, 'smooth', blush, .13, .07, .04, x * .25, 2.17, -.35);
}
part(body, 'smooth', skin, .09, .1, .1, 0, 2.21, -.41);
part(body, 'smooth', lip, .18, .07, .05, 0, 2.07, -.36);
const boyLook = new THREE.Group(), girlLook = new THREE.Group();
body.add(boyLook, girlLook);
for (let i = 0; i < 9; i++) part(boyLook, 'smooth', hair, .36, .32, .36, Math.cos(i * .7) * .27, 2.54 - (i % 3) * .06, Math.sin(i * .7) * .24 + .1);
part(boyLook, 'smooth', hair, .7, .55, .45, 0, 2.34, .22);
const fedora = new THREE.Group(); boyLook.add(fedora);
part(fedora, 'cyl', hatM, 1.08, .06, 1.08, 0, 2.66, .06);
part(fedora, 'taper', hatM, .76, .34, .76, 0, 2.86, .06);
part(fedora, 'cyl', M.dark, .74, .08, .74, 0, 2.73, .06);
part(boyLook, 'box', tee, .3, .6, .05, 0, 1.4, -.33);
part(girlLook, 'smooth', hair, .96, .72, .9, 0, 2.48, .14);
for (let i = 0; i < 24; i++) part(girlLook, 'smooth', hair, .34, .36, .32, ((i % 4) - 1.5) * .25 + Math.sin(i * 3) * .06, 2.3 - Math.floor(i / 4) * .17, .32 + Math.cos(i * 2) * .07);
for (const x of [-1, 1]) {
  for (let i = 0; i < 4; i++) part(girlLook, 'smooth', hair, .24, .28, .24, x * (.45 + (i % 2) * .05), 2.28 - i * .2, -.02);
  part(girlLook, 'smooth', hatM, .2, .34, .34, x * .5, 2.33);
  part(girlLook, 'box', C.yellow, .09, .75, .05, x * .24, 1.33, -.32);
}
part(girlLook, 'ring', hatM, .65, .65, .65, 0, 2.42);
for (const [x, ly, m, len] of [[-.2, .9, pants, .85], [.2, .9, pants, .85], [-.52, 1.68, shirt, .72], [.52, 1.68, shirt, .72]]) {
  const pivot = new THREE.Group();
  pivot.position.set(x, ly, 0);
  part(pivot, 'taper', m, .27, len, .27, 0, -len / 2);
  if (ly > 1) part(pivot, 'smooth', skin, .2, .22, .2, 0, -len - .05);
  body.add(pivot); limbs.push(pivot);
}
const wings = new THREE.Group(), board = new THREE.Group();
for (const x of [-1, 1]) for (let i = 0; i < 3; i++) part(wings, 'smooth', eyeW, 1.5 - i * .3, .22, .08, x * (.95 - i * .1), 1.8 - i * .22, .5).rotation.z = x * (.35 - i * .2);
part(board, 'smooth', C.blue, .8, .18, 1.9, 0, -.12);
part(board, 'box', C.yellow, .5, .05, 1.2, 0, -.02);
wings.visible = board.visible = false; player.add(wings, board);
const shieldMesh = new THREE.Mesh(new THREE.SphereGeometry(1.5, 16, 12), new THREE.MeshBasicMaterial({ color: 0x66d9ff, transparent: true, opacity: .25 }));
shieldMesh.position.y = 1.3; player.add(shieldMesh);
for (const leg of limbs.slice(0, 2)) part(leg, 'box', M.dark, .28, .16, .4, 0, -.85, -.06);
const car = new THREE.Group(), wheels = [];
part(car, 'box', shirt, 1.7, .6, 2.5, 0, .65);
part(car, 'box', shirt, 1.6, .25, .8, 0, 1.05, -.8);
part(car, 'box', M.dark, 1.6, .5, .1, 0, 1.4, -.45);
part(car, 'box', M.stone, 1.8, .2, .2, 0, .5, 1.32);
for (const x of [-.55, .55]) part(car, 'box', M.gold, .3, .18, .05, x, .75, 1.28);
for (const x of [-.9, .9]) for (const z of [-.8, .8]) {
  const w = new THREE.Group(); w.position.set(x, .4, z);
  part(w, 'cyl', M.dark, .8, .35, .8).rotation.z = Math.PI / 2;
  part(w, 'box', M.stone, .37, .5, .1);
  car.add(w); wheels.push(w);
}
player.add(car);
function label(parent, w, h, x, y, z) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const g = c.getContext('2d'), map = new THREE.CanvasTexture(c);
  const m = new THREE.Mesh(G.plane, new THREE.MeshBasicMaterial({ map }));
  m.scale.set(w, h, 1); m.position.set(x, y, z); parent.add(m);
  return text => {
    g.fillStyle = '#fff6dc'; g.fillRect(0, 0, 256, 64);
    g.strokeStyle = '#e8622c'; g.lineWidth = 8; g.strokeRect(4, 4, 248, 56);
    g.fillStyle = '#12361f'; g.font = 'bold 34px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, 128, 34, 232); map.needsUpdate = true;
  };
}
const NICK = [['টাইগার আরভ', 'TIGER AARAV'], ['চিতা জয়', 'CHEETAH JOY'], ['বীর নীল', 'BRAVE NEEL'], ['ঝড় রবি', 'STORM RAVI'], ['সোনার রাজা', 'GOLDEN RAJA'], ['রানি মায়া', 'QUEEN MAYA']];
const nick = i => NICK[i][save.lang === 'bn' ? 0 : 1];
const backName = label(body, .84, .24, 0, 1.13, .42), carName = label(car, 1.3, .34, 0, .62, 1.45);
const capM = mat(0xffffff), cap = new THREE.Group(); body.add(cap);
part(cap, 'smooth', capM, .94, .5, .9, 0, 2.7);
part(cap, 'box', capM, .5, .07, .45, 0, 2.66, -.52);
part(cap, 'smooth', M.gold, .2, .2, .2, 0, 2.99);
const gc = document.createElement('canvas'); gc.width = gc.height = 128;
const gx = gc.getContext('2d');
gx.fillStyle = '#d92f45'; gx.fillRect(0, 0, 128, 128);
gx.fillStyle = '#ffc400'; gx.fillRect(0, 12, 128, 14); gx.fillRect(0, 102, 128, 14);
gx.fillStyle = '#fff'; gx.font = 'bold 44px sans-serif'; gx.textAlign = 'center'; gx.textBaseline = 'middle';
gx.fillText('রোহান', 64, 64, 118);
const giftMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(gc) });
function dress() {
  girlLook.visible = CHARS[save.char][0] === 'Maya';
  boyLook.visible = !girlLook.visible;
  backName(nick(save.char));
  carName(girlLook.visible ? (save.lang === 'bn' ? 'পরী এক্সপ্রেস' : 'FAIRY EXPRESS') : (save.lang === 'bn' ? 'রকেট রাইডার' : 'ROCKET RIDER'));
  cap.visible = !!save.hat; fedora.visible = !save.hat; if (save.hat) capM.color.set(save.hat); const c = CHARS[save.char]; shirt.color.set(c[2]); pants.color.set(c[3]); hatM.color.set(c[4]); }

/* ---------- obstacles, coins, power-ups ---------- */
// need: how to get past it. h: height to clear when jumping
const TYPES = {
  log: { need: 'jump', h: .8, build: g => { part(g, 'cyl', M.wood, .8, 2, .8, 0, .4).rotation.z = Math.PI / 2; } },
  box: { need: 'jump', h: 1, build: g => { part(g, 'box', M.wood, 1.5, 1.1, 1.1, 0, .55); part(g, 'box', M.trunk, 1.6, .15, 1.2, 0, .6); } },
  rock: { need: 'lane', build: g => part(g, 'ball', M.rock, 2, 2.8, 1.8, 0, 1) },
  wall: { need: 'lane', build: g => { for (let y = 0; y < 5; y++) part(g, 'box', M.stone, 2, .48, .8, 0, .25 + y * .5); } },
  gap: { need: 'jump', h: .25, build: g => { part(g, 'box', M.dark, 2.3, .05, 2, 0, .04); for (const z of [-1.1, 1.1]) part(g, 'box', M.wood, 2.3, .18, .25, 0, .09, z); } },
  trap: { need: 'jump', h: .7, build: g => { for (let i = -2; i <= 2; i++) part(g, 'cone', M.rock, .4, .8, .4, i * .42, .4); } },
  branch: { need: 'slide', build: g => { part(g, 'box', M.trunk, 2.3, .45, .5, 0, 1.8); part(g, 'ball', M.leaf, 2.2, 1.4, 1, 0, 2.5); for (const x of [-1.15, 1.15]) part(g, 'box', M.trunk, .15, 2, .15, x, 1); } },
  tree: { need: 'jump', h: .85, full: true, build: g => { part(g, 'cyl', M.trunk, .85, 7.6, .85, 0, .42).rotation.z = Math.PI / 2; part(g, 'ball', M.leaf, 1.5, 1.2, 1.2, 4, .7); } },
  boulder: { need: 'jump', h: 1.1, moving: true, build: g => part(g, 'ball', M.stone, 1.4, 1.4, 1.4, 0, .7) }
};
const wheel = (g, x, z, d) => { part(g, 'cyl', M.dark, d, .2, d, x, d / 2, z).rotation.z = Math.PI / 2; };
Object.assign(TYPES, {
  bus: { need: 'lane', len: 2.8, build: g => { part(g, 'box', C.red, 2, 2.1, 5, 0, 1.55); part(g, 'box', C.glass, 2.05, .7, 4.4, 0, 1.95); part(g, 'box', C.glass, 1.7, .8, .05, 0, 1.9, 2.52); part(g, 'box', C.white, 2.1, .15, 5.1, 0, 2.66); for (const x of [-.95, .95]) for (const z of [-1.6, 1.6]) wheel(g, x, z, .8); } },
  rickshaw: { need: 'lane', len: 1.2, build: g => { part(g, 'box', C.blue, 1.5, .5, .9, 0, .9, .3); part(g, 'smooth', C.red, 1.7, 1.5, .9, 0, 1.85, .1); part(g, 'box', C.yellow, 1.5, .25, .08, 0, 1.05, .8); for (const x of [-.85, .85]) wheel(g, x, .4, 1.1); wheel(g, 0, -1, .9); part(g, 'box', M.dark, .12, .12, 1.3, 0, .9, -.6); } },
  cycle: { need: 'jump', h: .95, build: g => { for (const x of [-.65, .65]) part(g, 'ring', M.dark, .7, .7, .7, x, .55); part(g, 'box', C.red, 1.3, .09, .09, 0, .75); part(g, 'box', C.red, .09, .6, .09, -.2, .8); part(g, 'box', M.dark, .35, .09, .2, -.2, 1.12); part(g, 'box', C.red, .09, .65, .09, .6, .85); } }
});
const POWERS = { magnet: ['🧲 Magnet', 0xe0303a, 9], shield: ['🛡️ Shield', 0x40c8ff, 15], double: ['✨ Double coins', 0xb060ff, 10], boost: ['⚡ Speed boost', 0x60ff60, 5], bonus: ['🎁 +20 coins', 0xff70b0, 0], fly: ['🕊️ Flying energy', 0xffe040, 10], board: ['🛹 Speed board', 0x20e0d0, 12] };
const pools = {};
let items = [];
function spawn(kind, type, x, y, z) {
  const key = kind + type, pool = pools[key] || (pools[key] = []);
  let o = pool.pop();
  if (!o) {
    const mesh = new THREE.Group();
    if (kind === 'ob') TYPES[type].build(mesh);
    else if (kind === 'coin') { const c = part(mesh, 'cyl', M.gold, .7, .12, .7); c.rotation.x = Math.PI / 2; }
    else if (kind === 'gift') part(mesh, 'box', giftMat, 1.3, 1.3, 1.3);
    else {
      part(mesh, 'smooth', mat(POWERS[type][1]), .9, .9, .9);
      if (type === 'fly' || type === 'board') part(mesh, 'ring', M.gold, 1, 1, 1);
    }
    o = { kind, type, key, mesh };
    scene.add(mesh);
  }
  o.mesh.visible = true; o.mesh.position.set(x, y, z); o.phase = rand(0, 6);
  items.push(o);
}
function release(i) { const o = items[i]; o.mesh.visible = false; pools[o.key].push(o); items.splice(i, 1); }

const sparks = Array.from({ length: 40 }, () => { const s = part(scene, 'box', M.gold, .12, .12, .12); s.visible = false; s.life = 0; s.v = new THREE.Vector3(); return s; });
let sparkI = 0;
function burst(p) {
  for (let i = 0; i < 7; i++) {
    const s = sparks[sparkI++ % sparks.length];
    s.position.copy(p); s.life = .5; s.visible = true; s.v.set(rand(-4, 4), rand(1, 6), rand(-3, 3));
  }
}

function spawnRow(z) {
  const level = Math.min(dist / 1500, 1), r = Math.random(), free = [0, 1, 2];
  const take = () => free.splice(Math.random() * free.length | 0, 1)[0];
  if (!city && r < .1) {
    spawn('ob', 'tree', 0, 0, z);
    for (let i = -2; i <= 2; i++) spawn('coin', '', 0, 2.3 - i * i * .28, z + i * 1.5);
    return;
  }
  if (!city && r < .2 && dist > 250) { spawn('ob', 'boulder', 0, 0, z); return; }
  const count = Math.random() < .3 + level * .5 ? 2 : 1;
  for (let i = 0; i < count; i++) spawn('ob', pick(city ? ['bus', 'rickshaw', 'cycle'] : ['log', 'box', 'rock', 'wall', 'gap', 'trap', 'branch']), LANES[take()], 0, z);
  const lane = take(), curve = Math.random() < .3 ? (lane === 1 ? pick([-1, 1]) : 1 - lane) : 0;
  for (let i = 0; i < 5; i++) spawn('coin', '', LANES[lane] + curve * 2.4 * i / 4, 1, z + 2 - i * 1.5);
  let p = '';
  if (dist > nextFly) { p = 'fly'; nextFly = dist + 450; }
  else if (dist > nextBoard) { p = mode === 'car' ? 'boost' : 'board'; nextBoard = dist + 600; }
  else if (Math.random() < .09) p = pick(Object.keys(POWERS).slice(0, 5));
  if (p) spawn('power', p, LANES[lane], 1.3, z - 6);
  else if (dist > nextGift) { nextGift = dist + 300; spawn('gift', '', LANES[lane], 1.1, z - 6); }
}

/* ---------- game state ---------- */
let state = 'menu', dist = 0, coins = 0, speed = 14, lane = 1, y = 0, vy = 0, slide = 0, time = 0, nextRow = 0, deadT = 0, grace = 0, beat = 0, note = 0, env = 0, toast = 0, live = false, paid = 0, mode = save.mode;
const timers = {};
let nextGift = 80, city = false, nextFly = 150, nextBoard = 350, skyNext = 0, toastText = '';
function streetside(g) { g.children[0].visible = !city; g.children[1].visible = city; }
function setCity(c, now) {
  city = c; pathMat.map = c ? road : tex; water.visible = bridge.visible = !c;
  if (now) scenery.forEach(streetside);
}
const skyCoin = z => spawn('coin', '', LANES[Math.abs(Math.round(Math.sin(z / 9 + dist / 20)) + 1)], 6.2, z);
const score = () => Math.floor(dist) + coins * 10;
function reset() {
  for (let i = items.length - 1; i >= 0; i--) release(i);
  Object.keys(POWERS).forEach(k => timers[k] = 0);
  dist = coins = y = vy = slide = grace = env = toast = 0;
  speed = 12; lane = 1; live = false; paid = 0; mode = save.mode; car.rotation.set(0, 0, 0); nextRow = 25;
  player.position.set(0, 0, 0); body.rotation.set(0, 0, 0); body.position.y = 0;
  bridge.position.z = -150; tint(0, 1); nextFly = 150; nextBoard = 350; nextGift = 80; setCity(false, true);
  for (let z = -30; z > -100; z -= 14) spawnRow(z);
}
// Saves coins, best score and the place reached. Safe to call many times.
function bank() {
  if (!live) return;
  save.coins += coins - paid; paid = coins;
  save.best = Math.max(save.best, score());
  save.check = { dist, coins, mode };
  store();
}
function startRun(from) {
  reset();
  if (from) {
    dist = from.dist; coins = paid = from.coins; mode = from.mode;
    env = Math.floor(dist / 500) % ENV.length; tint(env, 1); grace = 2;
  }
  speed = speedNow(); live = true; bank(); show('play');
}
function revive() {
  for (let i = items.length - 1; i >= 0; i--) if (items[i].kind === 'ob' && items[i].mesh.position.z > -40) release(i);
  y = vy = slide = 0; grace = 3; timers.fly = 0; player.position.y = 0; car.rotation.z = 0;
  show('play');
}
const speedNow = () => Math.min(28, 12 + score() * .004);

/* ---------- language ---------- */
const BN = {
  'Play game': 'গেম খেলুন', 'Continue': 'আগের জায়গা থেকে চালু করুন', 'New game': '🔄 নতুন গেম', 'Characters': 'প্লেয়ার বদলান', 'How to play': 'কীভাবে খেলবেন', 'Settings': 'সেটিংস', 'Back': 'ফিরে যান',
  'Best score': 'সেরা স্কোর', 'Total coins': 'মোট কয়েন', 'Choose how to run': 'কীভাবে দৌড়াবেন?', 'On foot': '🏃 পায়ে দৌড়ে', 'By car': '🚙 গাড়িতে', 'Sound effects': 'সাউন্ড', 'Music': 'মিউজিক', 'Graphics': 'গ্রাফিক্স', 'On': 'চালু', 'Off': 'বন্ধ', 'High': 'উন্নত', 'Low': 'হালকা',
  'Paused': 'গেম থামানো আছে', 'Resume': 'চালু করুন', 'Main menu': 'মূল মেনু', 'GAME OVER': 'দুর্ঘটনা হয়েছে!', 'Continue from here': '▶ এখান থেকেই চালু করুন', 'Score': 'স্কোর', 'Coins': 'কয়েন', 'Distance': 'দূরত্ব', 'Best': 'সেরা', 'm': 'মি',
  'Default Explorer': 'অভিযাত্রী', 'Jungle Runner': 'জঙ্গল রানার', 'Adventure Boy': 'অ্যাডভেঞ্চার বয়', 'Speed Runner': 'স্পিড রানার', 'Golden Explorer': 'সোনালি অভিযাত্রী', 'Maya': 'মায়া (মেয়ে প্লেয়ার)',
  'Profile': '👤 প্রোফাইল', 'Name': 'আপনার নাম', 'Mobile number': 'মোবাইল নম্বর', 'Bio': 'নিজের সম্পর্কে (বায়ো)', 'Save': 'সেভ করুন', 'Take off gift hat': 'গিফট টুপি খুলুন', 'private': 'এই তথ্য শুধু আপনার ডিভাইসেই থাকবে।', 'needname': 'আপনার নাম লিখুন।', 'badphone': '১০ থেকে ১৪ সংখ্যার সঠিক নম্বর লিখুন, অথবা ঘরটি ফাঁকা রাখুন।', 'Modern City': 'আধুনিক শহর', '🕊️ Flying energy': '🕊️ উড়ার শক্তি', '🛹 Speed board': '🛹 স্পিড বোর্ড', 'Green Jungle': 'সবুজ জঙ্গল', 'Mountain Forest': 'পাহাড়ি বন', 'Ancient Temple': 'প্রাচীন মন্দির', 'Desert Adventure': 'মরুভূমি', 'Snow Mountain': 'বরফের পাহাড়',
  '🧲 Magnet': '🧲 চুম্বক', '🛡️ Shield': '🛡️ ঢাল', '✨ Double coins': '✨ দ্বিগুণ কয়েন', '⚡ Speed boost': '⚡ স্পিড বুস্ট',
  'help': 'বাঁ-ডানে সোয়াইপ বা অ্যারো কি: লেন বদলান।<br>ওপরে সোয়াইপ (↑ বা Space): লাফ দিন।<br>নিচে সোয়াইপ (↓): ডালের নিচ দিয়ে যান।<br>পাথর আর দেয়াল পাশ কাটিয়ে যান।<br>🕊️ শক্তি নিলে আকাশে উড়ে কয়েন আর উপহার নিন।<br>🛹 স্পিড বোর্ড একবার ধাক্কা থেকে বাঁচায়।<br>Esc: গেম থামান।'
};
const EN = { private: 'This stays on your device only.', needname: 'Enter your name.', badphone: 'Enter 10 to 14 digits, or leave the number empty.', help: 'Swipe or use arrow keys to change lanes.<br>Swipe up (↑ or Space) to jump.<br>Swipe down (↓) to duck under branches.<br>Go around rocks and walls.<br>Flying energy lifts you to sky coins and gifts.<br>The speed board saves you from one crash.<br>Esc pauses.' };
const T = k => save.lang === 'bn' ? BN[k] || k : EN[k] || k;
function labels() {
  dress();
  document.documentElement.lang = save.lang;
  $('score').previousSibling.textContent = T('Score') + ' ';
  $('best').previousSibling.textContent = T('Best') + ' ';
  $('dist').nextSibling.textContent = ' ' + T('m');
}

/* ---------- menus ---------- */
const btn = (a, label, cls = '') => `<button class="${cls}" data-a="${a}">${label}</button>`;
const esc = v => String(v).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const field = (k, title, type, max) => `<input id="f-${k}" type="${type}" maxlength="${max}" placeholder="${T(title)}" aria-label="${T(title)}" value="${esc(save.profile[k])}" style="width:min(300px,100%);padding:12px;font:16px sans-serif;border:2px solid #ffc83d;border-radius:12px;user-select:text;-webkit-user-select:text">`;
function saveProfile() {
  const get = k => $('f-' + k).value.trim();
  const name = get('name'), bio = get('bio');
  const phone = get('phone').replace(/[০-৯]/g, d => '০১২৩৪৫৬৭৮৯'.indexOf(d)).replace(/[\s-]/g, '');
  if (!name) { $('msg').textContent = T('needname'); return; }
  if (phone && !/^\+?\d{10,14}$/.test(phone)) { $('msg').textContent = T('badphone'); return; }
  save.profile = { name, phone, bio }; store(); show('menu');
}
function show(name) {
  state = name;
  const P = $('panel');
  P.hidden = name === 'play' || name === 'dead';
  $('hud').hidden = !(name === 'play' || name === 'dead' || name === 'pause');
  const b = (a, k, cls) => btn(a, T(k), cls), on = v => T(v ? 'On' : 'Off'), c = save.check;
  const lang = btn('lang', save.lang === 'bn' ? 'English' : 'বাংলা');
  const screens = {
    menu: () => `<h1>JUNGLE<br>RUSH 3D</h1>${save.profile.name ? `<p>👋 ${esc(save.profile.name)}</p>` : ''}<p>${T('Best score')}: ${save.best}<br>${T('Total coins')}: 🪙 ${save.coins}</p>${c ? btn('cont', `${T('Continue')} (${Math.floor(c.dist)} ${T('m')})`, 'main') + b('new', 'New game') : b('new', 'Play game', 'main')}${b('chars', 'Characters')}${b('how', 'How to play')}${b('settings', 'Settings')}${lang}`,
    mode: () => `<h2>${T('Choose how to run')}</h2>${b('go:run', 'On foot', 'main')}${b('go:car', 'By car', 'main')}${b('chars', 'Characters')}${b('menu', 'Back')}`,
    how: () => `<h2>${T('How to play')}</h2><p>${T('help')}</p>${b('menu', 'Back')}`,
    settings: () => `<h2>${T('Settings')}</h2>${btn('t:sound', T('Sound effects') + ': ' + on(save.sound))}${btn('t:music', T('Music') + ': ' + on(save.music))}${btn('t:high', T('Graphics') + ': ' + T(save.high ? 'High' : 'Low'))}${b('profile', 'Profile')}${save.hat ? b('nohat', 'Take off gift hat') : ''}${lang}${b('menu', 'Back')}`,
    chars: () => `<h2>🪙 ${save.coins}</h2><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;width:min(360px,100%)">${CHARS.map((p, i) => btn('c:' + i, nick(i) + (i === save.char ? ' ✔' : save.owned.includes(i) || !p[1] ? '' : ' 🪙' + p[1]))).join('')}</div>${b('menu', 'Back')}`,
    profile: () => `<h2>${T('Profile')}</h2>${field('name', 'Name', 'text', 24)}${field('phone', 'Mobile number', 'tel', 18)}${field('bio', 'Bio', 'text', 100)}<p id="msg">${T('private')}</p>${b('saveprofile', 'Save', 'main')}${b('settings', 'Back')}`,
    pause: () => `<h2>${T('Paused')}</h2>${b('resume', 'Resume', 'main')}${b('new', 'New game')}${b('menu', 'Main menu')}`,
    over: () => `<h2>${T('GAME OVER')}</h2><p>${T('Score')}: ${score()}<br>${T('Coins')}: ${coins}<br>${T('Distance')}: ${Math.floor(dist)} ${T('m')}<br>${T('Best')}: ${save.best}</p>${b('revive', 'Continue from here', 'main')}${b('new', 'New game')}${b('menu', 'Main menu')}`
  };
  P.style.justifyContent = name === 'chars' ? 'flex-end' : '';
  P.style.background = name === 'chars' ? 'linear-gradient(#0000 45%,#0d2a18ee)' : '';
  if (screens[name]) P.innerHTML = screens[name]();
}
function quality() {
  renderer.setPixelRatio(save.high ? Math.min(devicePixelRatio, 2) : 1);
  renderer.shadowMap.enabled = save.high;
  Object.values(M).concat(pathMat, skin, shirt, pants, hatM).forEach(m => m.needsUpdate = true);
  resize();
}
function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.fov = camera.aspect < 1 ? 72 : 58;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);

document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]');
  if (!b) return;
  const [a, v] = b.dataset.a.split(':');
  audioStart(); sfx.click(); b.blur();
  if (a === 'new') { bank(); show('mode'); }
  else if (a === 'go') { save.mode = v; save.check = null; store(); startRun(); }
  else if (a === 'cont') startRun(save.check);
  else if (a === 'revive') revive();
  else if (a === 'saveprofile') saveProfile();
  else if (a === 'nohat') { save.hat = 0; store(); dress(); show('settings'); }
  else if (a === 'lang') { save.lang = save.lang === 'bn' ? 'en' : 'bn'; store(); labels(); show(state); }
  else if (a === 'pause') { if (state === 'play') { bank(); show('pause'); } }
  else if (a === 'resume') show('play');
  else if (a === 'menu') { bank(); reset(); show('menu'); }
  else if (a === 't') { save[v] = !save[v]; store(); if (v === 'high') quality(); show('settings'); }
  else if (a === 'c') {
    const i = +v;
    if (!save.owned.includes(i) && save.coins >= CHARS[i][1]) { save.coins -= CHARS[i][1]; save.owned.push(i); }
    if (save.owned.includes(i)) { save.char = i; dress(); }
    store(); show('chars');
  } else { if (a === 'chars') { bank(); reset(); } show(a); }
});

/* ---------- controls ---------- */
function act(a) {
  if (state !== 'play') return;
  if (a === 'left') lane = Math.max(0, lane - 1);
  if (a === 'right') lane = Math.min(2, lane + 1);
  if (timers.fly > 0 && (a === 'up' || a === 'down')) return;
  if (a === 'up' && y === 0) { vy = 11; slide = 0; sfx.jump(); }
  if (a === 'down') { slide = .75; if (y > 0) vy = -18; sfx.slide(); }
}
const KEYS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', Space: 'up', ArrowDown: 'down' };
addEventListener('keydown', e => {
  if (e.code === 'Escape') { if (state === 'play') show('pause'); else if (state === 'pause') show('play'); }
  else if (KEYS[e.code] && state === 'play') { e.preventDefault(); if (!e.repeat) act(KEYS[e.code]); }
});
let touch = null;
$('game').addEventListener('pointerdown', e => touch = [e.clientX, e.clientY]);
addEventListener('pointermove', e => {
  if (!touch) return;
  const dx = e.clientX - touch[0], dy = e.clientY - touch[1];
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 28) return;
  act(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down'));
  touch = null;
});
addEventListener('pointerup', () => touch = null);
addEventListener('pointercancel', () => touch = null);
document.addEventListener('visibilitychange', () => { if (document.hidden) { bank(); if (state === 'play') show('pause'); } });
addEventListener('pagehide', bank);

function openGift() {
  const r = Math.random(), bn = save.lang === 'bn';
  sfx.power(); toast = 3;
  if (r < .45) {
    const n = 20 + 10 * (Math.random() * 5 | 0); coins += n;
    toastText = bn ? `🎁 রোহান গিফট: ${n} কয়েন!` : `🎁 Rohan gift: ${n} coins!`;
  } else if (r < .75) {
    timers[mode === 'car' ? 'boost' : 'board'] = mode === 'car' ? 5 : 12;
    toastText = bn ? '🎁 রোহান গিফট: স্পিড!' : '🎁 Rohan gift: speed!';
  } else {
    save.hat = pick(['#ff4d6d', '#2ec4b6', '#7b5cff', '#ff9f1c']); store(); dress();
    toastText = bn ? '🎁 রোহান গিফট: নতুন টুপি!' : '🎁 Rohan gift: a new hat!';
  }
}

/* ---------- update ---------- */
function crash() { sfx.crash(); deadT = 1; bank(); show('dead'); }

function update(dt) {
  time += dt;
  if (save.music && ac && (beat -= dt) <= 0) {
    beat = .24;
    const f = [262, 0, 330, 392, 440, 0, 392, 330, 294, 0, 349, 440, 392, 0, 330, 294][note++ % 16];
    if (f) tone(f, .22, 'triangle', .05, f, true);
  }
  if (state === 'dead') {
    if (mode === 'car') car.rotation.z = Math.min(car.rotation.z + dt * 2, .6);
    else body.rotation.x = Math.max(body.rotation.x - dt * 5, -1.5);
    player.position.y = Math.max(player.position.y - dt * 6, 0);
    if ((deadT -= dt) <= 0) show('over');
    return;
  }
  const playing = state === 'play';
  const preview = state === 'chars', drive = mode === 'car' && !preview, v = playing ? speed * (timers.boost > 0 ? 1.5 : 1) * (timers.board > 0 ? 1.35 : 1) * (drive ? 1.15 : 1) : 6, move = v * dt;
  pathMat.map.offset.y += move / 8;
  for (const s of scenery) if ((s.position.z += move) > 10) { s.position.z -= 120; streetside(s); }
  if ((bridge.position.z += move) > 40) bridge.position.z = -rand(250, 450);

  // run, jump, slide pose
  const swing = Math.sin(time * 13) * (preview ? 0 : y > 0 ? .25 : 1);
  [swing, -swing, -swing, swing].forEach((a, i) => limbs[i].rotation.x = a);
  body.rotation.x = slide > 0 ? 1.25 : -.1;
  body.position.y = slide > 0 ? .1 : Math.abs(Math.cos(time * 13)) * .1;
  body.position.z = slide > 0 ? -.8 : 0;
  car.visible = drive;
  limbs[0].visible = limbs[1].visible = !drive;
  car.scale.y = slide > 0 ? .6 : 1;
  if (drive) {
    limbs[2].rotation.x = limbs[3].rotation.x = 1.2;
    body.rotation.x = 0; body.position.set(0, slide > 0 ? -.75 : -.1, .2);
    if (playing) wheels.forEach(w => w.rotation.x -= move * 2.5);
    car.rotation.y += ((player.position.x - LANES[lane]) * .12 - car.rotation.y) * Math.min(1, dt * 10);
  }
  wings.visible = timers.fly > 0; board.visible = timers.board > 0 && !drive && !wings.visible;
  wings.scale.y = 1 + Math.sin(time * 14) * .25;
  if (!playing) return;

  speed += (speedNow() - speed) * Math.min(1, dt * .5);
  dist += move;
  player.position.x += (LANES[lane] - player.position.x) * Math.min(1, dt * 14);
  const flew = timers.fly > 0;
  if (flew) {
    y += (5 - y) * Math.min(1, dt * 3); vy = 0;
    if ((skyNext -= move) <= 0 && timers.fly > 3.5) {
      skyNext = 3; skyCoin(-60);
      if (Math.random() < .07) spawn('gift', '', pick(LANES), 6.2, -63);
    }
  } else {
    vy -= 32 * dt;
    if (y > 2.6) vy = Math.max(vy, -6);
    y = Math.max(0, y + vy * dt); if (y === 0) vy = 0;
  }
  player.position.y = y + (board.visible ? .3 : 0);
  slide -= dt; grace -= dt; toast -= dt;
  for (const k in timers) timers[k] = Math.max(0, timers[k] - dt);
  if (flew && timers.fly === 0) grace = 2.5;
  if (y === 0 && slide <= 0 && Math.floor(time * 4.2) !== Math.floor((time - dt) * 4.2)) (drive ? tone(75, .22, 'sawtooth', .06, 60) : sfx.step());

  const now = Math.floor(dist / 500) % ENV.length;
  if (now !== env) { env = now; toast = 3; toastText = ENV[env][0]; }
  const inCity = Math.floor(dist / 1000) % 2 === 1;
  if (inCity !== city) { setCity(inCity); toast = 3; toastText = inCity ? 'Modern City' : ENV[env][0]; }
  tint(env, dt * .8);

  if ((nextRow -= move) <= 0) { spawnRow(-100); nextRow = Math.max(12, speed * .9) + rand(0, 4); }

  for (let i = items.length - 1; i >= 0; i--) {
    const o = items[i], p = o.mesh.position;
    p.z += move;
    if (o.kind === 'ob') {
      const t = TYPES[o.type];
      if (t.moving) { p.x = Math.sin(time * 2 + o.phase) * 2.4; o.mesh.children[0].rotation.z -= dt * 3; }
      const hit = y < 2.6 && timers.fly <= 0 && Math.abs(p.z) < (t.len || .8) + (drive ? .5 : 0) && (t.full || Math.abs(p.x - player.position.x) < 1.4) &&
        (t.need === 'lane' || (t.need === 'slide' ? slide <= 0 : y < t.h));
      if (hit && grace <= 0 && timers.boost <= 0) {
        const guard = timers.shield > 0 ? 'shield' : timers.board > 0 ? 'board' : '';
        if (guard) { timers[guard] = 0; grace = 1.2; sfx.crash(); burst(p); release(i); continue; }
        crash(); return;
      }
    } else {
      o.mesh.rotation.y += dt * 4;
      if (o.kind === 'coin' && timers.magnet > 0 && p.z > -14 && p.z < 1) {
        const k = Math.min(1, dt * 10);
        p.x += (player.position.x - p.x) * k; p.y += (y + 1.2 - p.y) * k; p.z += (0 - p.z) * k;
      }
      if (Math.abs(p.z) < .9 && Math.abs(p.x - player.position.x) < 1 && Math.abs(p.y - y - 1.2) < 1.3) {
        burst(p);
        if (o.kind === 'coin') { coins += timers.double > 0 ? 2 : 1; sfx.coin(); }
        else if (o.kind === 'gift') openGift();
        else {
          sfx.power(); if (o.type === 'bonus') coins += 20; else timers[o.type] = POWERS[o.type][2];
          if (o.type === 'fly') for (let n = 0; n < 16; n++) skyCoin(-12 - n * 3);
        }
        release(i); continue;
      }
    }
    if (p.z > 10) release(i);
  }

  shieldMesh.visible = timers.shield > 0;
  $('coins').textContent = coins; $('score').textContent = score();
  $('dist').textContent = Math.floor(dist); $('best').textContent = Math.max(save.best, score());
  const active = Object.keys(timers).filter(k => timers[k] > 0).map(k => `${T(POWERS[k][0])} ${Math.ceil(timers[k])}s`);
  if (toast > 0) active.unshift(T(toastText));
  $('power').textContent = active.join('  ');
}

let last = 0;
function loop(t) {
  requestAnimationFrame(loop);
  const dt = Math.min((t - last) / 1000, .05);
  last = t;
  if (state !== 'pause') {
    if (state !== 'over') update(dt);
    for (const s of sparks) if (s.life > 0) {
      s.life -= dt; s.v.y -= 12 * dt; s.position.addScaledVector(s.v, dt); s.visible = s.life > 0;
    }
  }
  player.rotation.y = state === 'chars' ? Math.PI + t / 1200 : 0;
  camera.position.set(player.position.x * .5, 5.2 + y * .7 + (state === 'dead' ? rand(-.2, .2) : 0), 7.5);
  camera.lookAt(player.position.x * .6, 1.6 + y * .7, -6);
  if (state === 'chars') { camera.position.set(0, 2.6, 4.8); camera.lookAt(0, .8, 0); }
  renderer.render(scene, camera);
}

dress(); quality(); reset(); labels(); show('menu');
requestAnimationFrame(loop);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('service-worker.js').catch(() => {});
