{
const $ = id => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0], mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const LANE = 2.2, ZL = 600, NZ = ZONES.length;

/* ---------- saved progress ---------- */
const KEY = 'ottam-v1';
let save = { coins: 0, best: 0, owned: ['unni', 'ammu'], who: 'unni', reach: 0, from: 0, boards: 2, level: 0, prog: [0, 0, 0], mute: false, seen: false, gfx: 'auto' };
try {
  const old = JSON.parse(localStorage.getItem(KEY) || '{}'); Object.assign(save, old);
  if (!old.route && old.reach !== undefined) { // the route grew from six places to twelve: keep everything already unlocked
    const was = ['kovalam', 'alappuzha', 'kochi', 'munnar', 'thrissur', 'bekal'], now = i => Math.max(0, ZONES.findIndex(z => z.id === was[i])); save.reach = now(old.reach); save.from = now(old.from || 0); }
} catch {}
save.route = 12; for (const [k, v] of [['decks', ['vallam']], ['deck', 'vallam'], ['up', {}], ['skills', []], ['starts', 0], ['tabs', 0]]) if (save[k] === undefined) save[k] = v; // what the shop sells
const power = () => CHARS.find(c => c.id === save.who)?.power; // only three runners have one
const has = k => save.skills.includes(k), ride = () => BOARDS.find(b => b.id === save.deck) || BOARDS[0], lasts = k => PN[k][2] * (1 + .2 * (save.up[k] || 0)) * (k === 'board' ? ride().time || 1 : 1);
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} };

/* ---------- goals ---------- */
const GOALS = [
  ['coins', l => 60 + 40 * l, n => `Collect ${n} coins`], ['jump', l => 15 + 5 * l, n => `Jump ${n} times`], ['slide', l => 8 + 4 * l, n => `Slide ${n} times`],
  ['dist', l => 500 + 200 * l, n => `Run ${n} m in one go`, 1], ['power', l => 3 + l, n => `Grab ${n} power-ups`], ['roof', l => 100 + 50 * l, n => `Run ${n} m on bus roofs`],
];
const goalsNow = () => [0, 1, 2].map(i => { const g = GOALS[(save.level * 3 + i) % 6], n = g[1](save.level); return { key: g[0], n, text: g[2](n), max: g[3] }; });
let goals = goalsNow();
const mult = () => Math.min(30, 1 + save.level);
function bump(key, v) {
  goals.forEach((g, i) => { if (g.key !== key || save.prog[i] >= g.n) return; save.prog[i] = g.max ? Math.max(save.prog[i], v) : save.prog[i] + v; if (save.prog[i] >= g.n) { save.prog[i] = g.n; toast('Goal done', g.text); Sound.play('goal'); } });
  if (goals.every((g, i) => save.prog[i] >= g.n)) { save.level++; save.prog = [0, 0, 0]; goals = goalsNow(); save.coins += 100; setTimeout(() => toast(`Score ×${mult()}`, 'All goals done, 100 coins added'), 1300); }
}

/* ---------- renderer ---------- */
let R;
try { R = new THREE.WebGLRenderer({ canvas: $('view'), antialias: COARSE || save.gfx === 0 || save.auto?.q === 0, stencil: false, powerPreference: 'high-performance' }); } catch { window.loading('This game needs WebGL, which is switched off in this browser.', 0); $('load').classList.add('bad'); throw new Error('no webgl'); }
let quality = [0, 1, 2].includes(save.gfx) ? save.gfx : save.auto?.q ?? 0, dpr = Math.min(devicePixelRatio || 1, QUAL[quality].dpr);
R.setPixelRatio(dpr); const band = z => z > .9955 ? 2 : z > .985 ? 1 : 0; // near, middle, far
R.setOpaqueSort((a, b) => a.renderOrder - b.renderOrder || band(a.z) - band(b.z) || a.material.id - b.material.id || a.z - b.z); // nearest first, so hidden things are never painted
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.info.autoReset = false;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, .1, 420);
scene.fog = new THREE.Fog(0xffffff, 55, 165); scene.matrixWorldAutoUpdate = false;
const hemi = new THREE.HemisphereLight(0xffffff, 0x9a8a5a, 1.15), sun = new THREE.DirectionalLight(0xffffff, 4.2), fillL = new THREE.DirectionalLight(0xffffff, 1.5);
// the sun sits low and ahead, so shadows and light shafts come towards you; a soft fill keeps faces readable
sun.target.position.set(0, 0, -12); sun.position.set(17, 22, -30); fillL.position.set(-5, 6, 11); sun.castShadow = true;
sun.shadow.bias = -.0012; sun.shadow.normalBias = .035;
scene.add(hemi, sun, sun.target, fillL);

// sky, sun and drifting clouds
const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), skyM); sky.frustumCulled = false; sky.renderOrder = 10; scene.add(sky);

const wg = new THREE.PlaneGeometry(420, 200, 40, 50); wg.rotateX(-Math.PI / 2); const water = new THREE.Mesh(wg, waterM); water.position.set(0, -.95, -85); water.frustumCulled = false; scene.add(water);

// distant hill lines
const hills = [0, 1, 2].map(k => {
  const s = new THREE.Shape(); s.moveTo(-330, -70); for (let x = -330; x <= 330; x += 6) s.lineTo(x, k === 0 ? 26 + 14 * Math.sin(x * .021) + 9 * Math.sin(x * .053 + 2) + 3 * Math.sin(x * .17) : k === 1 ? 17 + 9 * Math.sin(x * .034 + 4) + 5 * Math.sin(x * .083) : 11 + 3.5 * Math.sin(x * .06 + 1) + 2 * Math.sin(x * .61) + 1.4 * Math.sin(x * 1.3)); s.lineTo(330, -70);
  const m = new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshBasicMaterial({ fog: false, depthWrite: false })); m.position.set(0, -22, -300 + k * 25); m.renderOrder = 11 + k; m.frustumCulled = false; scene.add(m); return m;
});

/* ---------- pools ---------- */
const PMAT = surface('PICKUP'), protos = {}, pools = {};
const ballOf = p => p.ball || (p.ball = new THREE.Box3().setFromObject(p).getBoundingSphere(new THREE.Sphere()));
function take(kind, lib) {
  const key = lib === PICK ? 'pick ' + kind : kind, p = pools[key] || (pools[key] = []); let m = p.pop();
  if (!m) { const pr = protos[key] || (protos[key] = lib[kind]()); m = pr.clone(); m.kind = key; if (lib !== PICK) { ballOf(pr); m.ball = pr.ball; m.parts = []; m.traverse(o => { if (o.isMesh) { m.parts.push(o); const n = sizeOf(o.geometry), who = o.material.defines?.CHAR; o.casts = o.material !== FAC && !o.material.isMeshLambertMaterial && !o.material.transparent && n > 40; o.gone = pr.isMesh ? 9 : who ? 2 : o.material === LEAF && n < 700 && lib === PROPS && pr.children[0].material === MAT && sizeOf(pr.children[0].geometry) > 700 ? 1 : 9; if (o.material === LEAF) { o.onBeforeRender = o.onBeforeShadow = ration; (m.green || (m.green = [])).push(o); } } if (o !== m && !o.userData.spin) { o.updateMatrix(); o.matrixAutoUpdate = false; } }); } if (lib === PROPS) m.traverse(o => { o.castShadow = false; }); if (lib === PICK) m.material = PMAT; }
  scene.add(m); m.visible = m.matrixWorldAutoUpdate = true; m.rotation.set(0, 0, 0); m.scale.setScalar(1); m.position.x = m.position.y = 0; return m;
}
const drop = m => { scene.remove(m); (pools[m.kind] || (pools[m.kind] = [])).push(m); };
const TILES = {}; ZONES.forEach((z, i) => { TILES['tile' + i] = () => { const m = roadTile(z); m.children[0].material = GMAT; return m; }; TILES['gate' + i] = () => gateFor(z); });

const MAXC = 420, coinMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(.34, .34, .1, 16).rotateX(Math.PI / 2), bendMat(new THREE.MeshStandardMaterial({ color: 0xffb81c, metalness: .85, roughness: .24, emissive: 0xc87400, emissiveIntensity: .55 })), MAXC);
const coinIn = new THREE.InstancedMesh(new THREE.CylinderGeometry(.22, .22, .13, 14).rotateX(Math.PI / 2), bendMat(new THREE.MeshStandardMaterial({ color: 0xffdc6a, metalness: .8, roughness: .3, emissive: 0xffb020, emissiveIntensity: .7 })), MAXC);
coinMesh.frustumCulled = coinIn.frustumCulled = false; for (const c of [coinMesh, coinIn]) c.material.defines = { ...c.material.defines, FAR: 1 }; scene.add(coinMesh, coinIn); const coinHalo = new THREE.InstancedMesh(coinGeo, COINGLOW, MAXC); coinHalo.frustumCulled = false; coinHalo.renderOrder = 3; coinHalo.count = 0; scene.add(coinHalo);
const NB = 90, bits = new THREE.InstancedMesh(new THREE.BoxGeometry(.13, .13, .13), bendMat(new THREE.MeshBasicMaterial()), NB), bit = Array.from({ length: NB }, () => ({ life: 0 })); bits.frustumCulled = false; scene.add(bits);
for (let i = 0; i < NB; i++) bits.setColorAt(i, new THREE.Color(1, 1, 1));
let bi = 0; const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E3 = new THREE.Euler(), V = new THREE.Vector3(), V1 = new THREE.Vector3(1, 1, 1), COL = new THREE.Color();
function burst(x, y, n, cols, pow = 4) { for (let i = 0; i < n; i++) { const b = bit[bi]; Object.assign(b, { x, y, z: 0, vx: rnd(-pow, pow), vy: rnd(1, pow * 1.4), vz: rnd(-pow, pow * .4), life: rnd(.35, .7) }); bits.setColorAt(bi, COL.set(pick(cols))); bi = (bi + 1) % NB; } bits.instanceColor.needsUpdate = true; }

/* ---------- world state ---------- */
const DEF = { bus: [10, 2, 3], ramp: [6, 1.9, 3], auto: [2.6, 1.35, 1.72], barricade: [.5, 1.9, 1.05], crates: [.8, 1.95, .85], cow: [1, 1.9, 1.1], pothole: [1.5, 1.7, 1.2], arch: [.5, 2.1, 3], elephant: [3.8, 1.8, 3.6] };
const LOW = { barricade: 1, crates: 1, cow: 1, pothole: 1 };
let mode = 'menu', dist = 0, start = 0, speed = 0, time = 0, score = 0, coins = 0, bill = 50, banked = 0, zone = -1, runT = 0;
let objs = [], coinsL = [], picks = [], tiles = [], props = [], spawnD = 0, tileD = 0, propD = [0, 0, 0, 0], powD = 0, propI = [0, 0, 0, 0];
const pl = { x: 0, y: 0, vy: 0, lane: 0, from: 0, slide: 0, ground: true, near: 0, inv: 0, chain: 0, chainT: 0, lean: 0 }, pow = { magnet: 0, chaya: 0, sadya: 0, kuda: 0, board: 0 };
const zi = d => Math.floor(Math.max(0, d) / ZL) % NZ;

let hero = null, wantHero = ''; const people = new Map(), stage = new THREE.Group(); scene.add(stage);
async function person3(id) { // keep a few people ready, let go of the rest
  if (!people.has(id)) people.set(id, await PEOPLE.make(id)); const p = people.get(id); people.delete(id); people.set(id, p);
  for (const [k, v] of people) if (people.size > 4 && v !== hero && v !== vasu && k !== id) { stage.remove(v); v.body.geometry.dispose(); v.body.material.dispose(); people.delete(k); } return p;
}
async function setHero(id) {
  wantHero = id; let p; try { p = await person3(id); } catch { toast('Could not load ' + CHARS.find(c => c.id === id).name, 'Check your connection and try again'); return; }
  if (wantHero !== id) return; if (hero && hero !== p) stage.remove(hero); hero = p; lean(hero); stage.add(hero); act = null; $('cfrom').classList.remove('wait');
}
let vasu = null; async function callVasu() { vasu = await PEOPLE.make('vasu'); vasu.visible = false; lean(vasu); stage.add(vasu); const l = make(b => { b.k = [.25, .9, 0, 0]; b.cyl(.012, .012, .42, 0xc9ccd0, 0, -.09, .16, 1.57, 0, 0, 8).sph(.07, 0xaeb4ba, 0, -.10, .39, 1, .55, 1, 12); }, true); vasu.bone('handR').add(l); }
const deck = new THREE.Group(), decks = {}; BOARDS.forEach(b => { deck.add(decks[b.id] = make(b.make, true)); }); scene.add(deck); deck.visible = false; const kuda = make(b => umbrella(b, 0, 0, 0, 0xe0246a, .95), true); scene.add(kuda); kuda.visible = false;
const shop = PROPS.chaya(); shop.traverse(o => { o.castShadow = true; }); scene.add(shop);
const glow = new THREE.Mesh(new THREE.SphereGeometry(1.25, 18, 12), new THREE.MeshBasicMaterial({ color: 0xffb03a, transparent: true, opacity: .22, depthWrite: false })); glow.scale.set(.9, 1.1, .9); scene.add(glow); glow.visible = false;

function clearWorld() { objs.forEach(o => drop(o.m)); picks.forEach(o => drop(o.m)); tiles.forEach(o => drop(o.m)); props.forEach(o => drop(o.m)); objs = []; picks = []; tiles = []; props = []; coinsL = []; }
function reset(from) {
  clearWorld(); start = dist = from * ZL; Object.assign(pl, { x: 0, y: 0, vy: 0, lane: 0, from: 0, slide: 0, ground: true, near: 3.6, inv: 0, chain: 0, lean: 0, cool: 0 }); for (const k in pow) pow[k] = 0;
  score = coins = runT = 0; bill = has('friend') ? 25 : 50; speed = 17; spawnD = dist + 48; way = 0; tileD = dist - TL; propD = [dist - 12, dist - 6, dist - 20, dist - 14]; propI = propI.map((_, i) => i + (rnd(3) | 0)); marks = []; markZ = Math.floor(dist / ZL) * ZL; banked = 0; powD = dist + 150; zone = -1; paint(1);
  fill();
}

/* ---------- filling the road ---------- */
function put(kind, lane, d, v = 0) {
  const def = DEF[kind], vis = kind === 'bus' ? 'bus' + (1 + (Math.random() * 3 | 0)) : kind, m = take(vis, ROAD); m.position.x = lane * LANE;
  objs.push({ kind, m, lane, x: lane * LANE, d, len: def[0], w: def[1], h: def[2], y0: kind === 'arch' ? 1.2 : 0, v }); if (kind === 'cow' && Math.random() < .5) m.scale.x = -1;
}
const line = (lane, d, n, y = .75, gap = 1.7, arc = 0) => { for (let i = 0; i < n; i++) coinsL.push({ x: lane * LANE, y: y + arc * Math.sin(Math.PI * (i + .5) / n), d: d + i * gap }); };
const low = d => pick(ZONES[zi(d)].low);
const shuffle = () => [-1, 0, 1].sort(() => Math.random() - .5);
let way = 0; const nextTo = l => { let L; do L = shuffle(); while (Math.abs(L[2] - l) > 1); return L; };
// Each pattern lays one stretch of road from D and returns its length. One lane is always passable.
// The number in front says how far into a run it starts to appear, from 0 to 1. The one at the end is the lane it leaves open: 0 a, 1 b, otherwise c.
// The next stretch then opens in that lane or the one beside it, so you never have to cross the whole road in one gap.
const hard = d => clamp((d - start) / 1800, 0, 1), crowd = (l, d) => Math.random() < .1 + .6 * hard(d) ? put('bus', l, d + 4) : put(low(d), l, d);
const PAT = [
  [0, (D, [a, b, c]) => { crowd(a, D + 2); put(low(D), b, D + 2); line(c, D - 4, 8); return 11; }],
  [0, (D, [a, b, c], f) => { for (const l of [a, b, c]) put(low(D), l, D + 5 * f); line(b, D + 1 * f, 7, .9, 1.2 * f, 1.7); return 9 * f; }],
  [0, (D, [a, b, c]) => { for (const l of [a, b, c]) put('arch', l, D + 3); line(a, D - 2, 7, .45); return 9; }],
  [0, (D, [a, b, c], f) => { put('auto', a, D + 2); put('auto', b, D + 2 + 10 * f); put('auto', c, D + 2 + 20 * f); line(b, D - 2, 5); line(c, D + 3 + 8 * f, 5); line(a, D + 3 + 18 * f, 5); return 24 * f; }, 0],
  [.1, (D, [a, b, c], f) => { put('bus', a, D + 6); put('bus', b, D + 6); line(c, D, 6); put(Math.random() < .5 ? low(D) : 'arch', c, D + 14 * f); return 17 * f; }],
  [.1, (D, [a, b, c], f) => { // roof run
    put('ramp', a, D + 3); for (let i = 0; i < 3; i++) put('bus', a, D + 11 + i * 10.05); line(a, D + 1, 3, 1.2, 1.7); line(a, D + 8, 17, 3.7, 1.7);
    put('bus', b, D + 13); put('auto', b, D + 29); put(low(D), c, D + 9); put('arch', c, D + 9 + 12 * f); return 38; }],
  [.15, (D, [a, b, c], f) => { put('bus', a, D + 46 + 5, -9); put('auto', c, D + 16); put(low(D), b, D + 30); put('auto', c, D + 42); line(b, D + 6, 9); line(b, D + 27, 6, .9, 1.2, 1.7); return 48; }, 1],
  [.2, (D, [a, b, c], f) => { put('arch', a, D + 2); put(low(D), b, D + 2); put('bus', c, D + 6); line(a, D - 3, 6, .45); put('auto', a, D + 2 + 12 * f); line(b, D + 8 * f, 6); return 16 * f; }, 1],
  [.3, (D, [a, b, c], f) => { put('bus', a, D + 48, -11); put('bus', b, D + 60, -11); put(low(D), c, D + 14); put('arch', c, D + 14 + 16 * f); line(c, D + 18, 7); return 54; }],
  [.3, (D, [a, b, c], f) => { put('bus', a, D + 6); put('bus', c, D + 6); put(low(D), b, D + 3); put('arch', b, D + 3 + 13 * f); line(b, D + 1, 5, .9, 1.1, 1.6); return 18 * f; }, 1],
  [.12, (D, [a, b, c], f) => { const E = D + 12 + 13 * f; put('bus', a, D + 6); put('bus', b, D + 6); put('bus', b, E + 5); put('bus', c, E + 5); line(c, D, 6); line(a, E, 6); return 23 + 13 * f; }, 0], // two walls of buses with the gap on opposite sides
  [.2, (D, [a, b, c], f) => { put('bus', a, D + 6); put('auto', b, D + 3); put('bus', b, D + 11); put('auto', a, D + 13.5); put('bus', a, D + 21); put('auto', b, D + 18.5); put(low(D), c, D + 9); put('arch', c, D + 9 + 12 * f); line(c, D - 2, 5); return Math.max(28, 12 + 12 * f); }], // a jam: bumper to bumper, one lane left
  [.28, (D, [a, b, c], f) => { put('bus', a, D + 50, -10); put('bus', a, D + 61, -10); put('bus', b, D + 8); put('auto', b, D + 15.5); put(low(D), c, D + 18); put('arch', c, D + 18 + 13 * f); line(c, D + 2, 7); line(b, D + 26, 7); return 60; }], // a convoy coming at you past parked buses
  [.35, (D, [a, b, c], f) => { const g = 11 + 13 * f; put('bus', a, D + 6); put('bus', b, D + 6); put('bus', b, D + 6 + g); put('bus', c, D + 6 + g); put('bus', a, D + 6 + 2 * g); put('bus', c, D + 6 + 2 * g); line(c, D, 6); line(a, D + g, 6); line(b, D + 2 * g, 6); return 12 + 2 * g; }, 1], // three walls, three different gaps
];
const ELE = (D, [a, b, c], f) => { put('elephant', a, D + 3); put('elephant', b, D + 3); line(c, D - 3, 6); put('elephant', c, D + 3 + 15 * f); put(low(D), a, D + 3 + 15 * f); line(b, D + 14 * f, 6); return 19 * f; };
const draw = w => { let r = Math.random() * Object.values(w).reduce((a, b) => a + b); for (const k in w) if ((r -= w[k]) < 0) return k; return 'magnet'; };
let last = -1, marks = [], markZ = 0;
const between = v => Array.isArray(v) ? rnd(v[0], v[1]) : v;
function stand(k, s, side, d, far, mark) { // put one thing beside the road, sat properly on that place's ground
  const M = metaOf(k, far); let x = between(M.x), y = M.y || 0, ry = 0; const r = M.r;
  if (r === FACE) ry = -s * Math.PI / 2; else if (r === FACE + '2') ry = s < 0 ? Math.PI : 0; else if (r === 'turn') ry = -s * 1.05; else if (r === 'any') ry = rnd(6.3); else if (r === 'in') ry = -s * 1.1; else if (r === 'ang') ry = -s * .3; else if (r === 'net' || r === 'out') ry = r === 'out' ? (s < 0 ? Math.PI : 0) : s < 0 ? 0 : Math.PI; else if (Array.isArray(r)) ry = between(r);
  if (side === 'cliff') { if (far) { y = 12.05; x = k.startsWith('palm') ? rnd(13, 16) : 16.5; } else x = Math.min(x, 7.4); }
  else if (side === 'tea') y += /^(cottage|shops|teaFactory)/.test(k) ? 0 : slopeAt(x); else if (side === 'water' && !far) x = Math.min(x, 7.6); else if (side === 'water' && /^palm/.test(k)) x = 8; else if (side === 'paddy') y += far ? -.42 : 0; else if (side === 'sea' && far && /^palm/.test(k)) x = rnd(9, 12.5);
  if (side === 'city' && !far && x < 9) y += .18;
  const m = take(k, PROPS); m.position.set(s * x, y, 0); m.rotation.y = ry; props.push({ m, d, name: mark?.en, ml: mark?.ml });
}
function fill() {
  while (tileD < dist + post.q.view + 8) { const z = zi(tileD + TL / 2), m = take('tile' + z, TILES); tiles.push({ m, d: tileD + TL / 2 }); if (Math.abs((tileD + TL / 2) % ZL - TL / 2) < 1 && tileD > start - 1) { const g = take('gate' + z, TILES); props.push({ gate: 1, m: g, d: tileD + (tileD < start + 2 ? 34 : 4) }); } tileD += TL; }
  while (markZ < dist + 290) { // landmarks, each at its own spot
    const n = Math.floor(markZ / ZL), z = ZONES[n % NZ]; for (const [k, at, side, en, ml] of z.marks) if (n * ZL + at > dist + 12) marks.push({ k, d: n * ZL + at, side, en, ml, name: en }); markZ += ZL;
  }
  for (let c = 0; c < 4; c++) while (propD[c] < dist + post.q.view + 4) {
    const s = c % 2 ? 1 : -1, far = c > 1, z = ZONES[zi(propD[c])], side = s < 0 ? z.left : z.right, list = (s < 0 ? z.L : z.R)[far ? 'far' : 'near']; let k = list[propI[c] % list.length], M = metaOf(k, far), len = (M.len || 9) * (far ? 1 : rnd(.9, 1.35)), at = propD[c] + len / 2;
    const big = far && marks.find(m => m.side === s && !metaOf(m.k, 1).free && !m.used && m.d - (metaOf(m.k, 1).len || 9) / 2 < propD[c] + len + (m.name ? 26 : .5)); // leave room for a landmark, and open ground in front so it can be seen
    if (big) { big.used = 1; for (let q = propD[c] + 4; q < big.d - (metaOf(big.k, 1).len || 9) / 2 - 3; q += rnd(6, 9)) if (side !== 'sea' && side !== 'water') stand('bush', s, side === 'cliff' ? 'cliff' : side, q, side === 'cliff'); stand(big.k, s, side, Math.max(big.d, propD[c] + (metaOf(big.k, 1).len || 9) / 2), true, big); propD[c] = Math.max(propD[c], big.d - (metaOf(big.k, 1).len || 9) / 2) + (metaOf(big.k, 1).len || 9) + .8; continue; }
    if (!far && marks.some(m => m.side === s && !metaOf(m.k, 1).free && at > m.d - (metaOf(m.k, 1).len || 9) / 2 - (m.name ? 22 : 0) && at < m.d + (metaOf(m.k, 1).len || 9) / 2 - 1)) { k = side === 'city' ? 'lampost' : 'bush'; M = metaOf(k); if (Math.random() < .6) { propD[c] += len; continue; } } // and keep the view of it clear
    propI[c]++; stand(k, s, side, at, far); propD[c] += len + (far ? .6 : 0);
  }
  for (const m of marks) if (!m.used && metaOf(m.k, 1).free && m.d < dist + post.q.view + 26) { m.used = 1; stand(m.k, m.side, 'free', m.d, true, m); }
  while (spawnD < dist + post.q.view + 6) {
    const f = clamp(speed / 14, 1, 2.7), p = hard(spawnD); let i; do i = Math.random() * PAT.length | 0; while (i === last || PAT[i][0] > p + .05 || i < 4 && Math.random() < p * .6); last = i; // the gentle ones turn up less and less
    const el = ZONES[zi(spawnD)].eleph && Math.random() < .28, L = nextTo(way), len = (el ? ELE : PAT[i][1])(spawnD, L, f); way = L[el ? 1 : PAT[i][2] ?? 2]; const gap = speed * mix(.74, .56, p) + 3; // room to breathe, shrinking as you go
    if (spawnD > powD && mode !== 'menu') { const kind = draw(has('luck') ? { magnet: 22, sadya: 20, board: 14, chaya: 22, kuda: 20, nidhi: 11 } : { magnet: 32, sadya: 20, board: 15, chaya: 16, kuda: 13, nidhi: 4 }), m = take(kind, PICK), l = pick([-1, 0, 1]); m.position.x = l * LANE; picks.push({ kind, m, x: l * LANE, y: 1.1, d: spawnD + len + gap * .5 }); powD = spawnD + rnd(170, 260) * (has('luck') ? .72 : 1); }
    spawnD += len + gap;
  }
}

const post = makePost(R, scene, cam, sun, [water, glow, bits, coinHalo], () => props.filter(p => p.m.position.z < (quality < 2 ? -34 : -55) && !p.gate).map(p => p.m).concat(tiles.map(t => t.m.children[0]))), sky2 = makeWeather(scene); post.set(QUAL[quality]);

/* ---------- light and colour per place ---------- */
const cur = {}; const tgt = z => ({ top: z.sky[0], bot: z.sky[1], sun: z.sun, wa: z.water[0], wb: z.water[1], h0: z.hills[0], h1: z.hills[1], h2: z.hills[2], gr: z.ground });
let hh = 1;
function paint(k) {
  const z = ZONES[zi(dist)], t = tgt(z); for (const n in t) { COL.set(t[n]); cur[n] ? cur[n].lerp(COL, k) : cur[n] = COL.clone(); }
  hh = mix(hh, z.hh, k); skyM.uniforms.top.value.copy(cur.top); skyM.uniforms.bot.value.copy(cur.bot); skyM.uniforms.sc.value.copy(cur.sun); scene.fog.color.copy(cur.bot).lerp(cur.top, .12); waterM.uniforms.a.value.copy(cur.wa); waterM.uniforms.b.value.copy(cur.wb); waterM.uniforms.fogC.value.copy(scene.fog.color);
  { const a = z.sunAt || [.42, .42, .3], at = skyM.uniforms.at.value; at.lerp(V.set(...a), k); sun.position.x = mix(sun.position.x, a[0] < 0 ? -17 : 17, k); sun.position.y = mix(sun.position.y, 15 + a[1] * 15, k); }
  hills.forEach((h, i) => { h.material.color.copy(cur['h' + i]).lerp(scene.fog.color, [.62, .66, .74][i]); // deep in the haze, so what appears in front of them comes out of the mist
    h.scale.y = i === 2 ? .8 : hh; }); sun.color.copy(cur.sun); hemi.color.copy(cur.top).lerp(COL.set(0xffffff), .7); hemi.groundColor.copy(cur.gr).lerp(COL.set(0xffffff), .25); fillL.color.copy(cur.bot).lerp(COL.set(0xffffff), .55);
  for (const [n, u] of [['mist', post.fog.den], ['glow', U.uGlow], ['wet', U.uWet], ['caus', U.uCaus]]) u.value = mix(u.value, z[n], k); U.uSky.value.copy(cur.top).lerp(cur.bot, .55); U.uSun.value.copy(cur.sun); post.fog.amb.value.copy(scene.fog.color); post.fog.sunC.value.copy(cur.sun);
  Sound.place(z.amb); scene.environment || (scene.environment = makeEnv(R, z)); // only coins and glass use it
}

/* ---------- controls ---------- */
function move(s) { if (mode !== 'run') return; const n = clamp(pl.lane + s, -1, 1); if (n === pl.lane) return; pl.from = pl.lane; pl.lane = n; pl.lean = s; if (act?.k === 'roll') act = null; Sound.play('swipe'); }
function jump() { if (mode !== 'run' || pow.kuda) return; if (pl.ground) { pl.vy = 13.2 * (pow.board && ride().jump || 1); pl.ground = false; pl.twice = false; pl.slide = 0; startJump(); Sound.play('jump'); bump('jump', 1); } else if (has('jump2') && !pl.twice && pl.y > .5) { pl.twice = true; pl.vy = 12; startJump(); Sound.play('jump'); burst(pl.x, pl.y, 8, [0xffffff, 0x35b8ff], 3); } else pl.want = .16; }
function duck() { if (mode !== 'run' || pow.kuda) return; if (!pl.ground) { pl.vy = -26; pl.dropRoll = true; } else if (!pl.slide) { Sound.play('slide'); bump('slide', 1); startSlide(); } pl.slide = .62; }

/* ---------- parkour: which move to play, and how far through it we are ---------- */
let act = null, lastMove = ''; const AIR = 2 * 13.2 / 39;
const fresh = a => { const b = a.filter(x => x !== lastMove); return lastMove = pick(b.length ? b : a); };
function startJump() { // vault what is in the way, otherwise show off
  const o = objs.find(o => !o.fly && !o.hit && (LOW[o.kind] || o.kind === 'auto') && o.lane === pl.lane && o.d - dist > 0 && o.d - dist < speed * AIR + 1);
  const m = o ? fresh(['vault', 'vault2', 'spring', 'leap']) : fresh(['leap', 'vault', 'dive', 'spring', 'vault2']); act = { k: 'jump', c: m, t: 0, d: AIR, a: 0, b: { vault: .72, vault2: .74, leap: .95, dive: .46, spring: .92 }[m] };
}
function startSlide() { const m = fresh(['roll', 'duck', 'roll']); act = { k: 'roll', c: m, t: 0, d: .62, a: m === 'duck' ? .1 : 0, b: m === 'duck' ? .75 : 1 }; }
function landed(v) {
  if (act?.k === 'jump' && act.c === 'dive') act = { k: 'roll', c: 'dive', t: 0, d: .5, a: .46, b: 1 }; // a dive flows straight into its roll
  else if (pl.dropRoll || v < -17) act = { k: 'roll', c: 'roll', t: 0, d: .52, a: .1, b: 1 }; else if (act?.k === 'jump') act = { k: 'land', c: act.c, t: 0, d: .16, a: act.b, b: Math.min(1, act.b + .2) }; pl.dropRoll = false;
}

function useBoard() { if (mode !== 'run' || pow.board || pow.kuda || save.boards < 1) return; save.boards--; pow.board = lasts('board'); Sound.play('power'); burst(pl.x, pl.y + .3, 14, [0xffcf2b, 0xffffff, 0x7a4526]); hud(true); }
addEventListener('keydown', e => {
  if (e.target.closest?.('input')) return; const k = e.key.toLowerCase(), m = { arrowleft: () => move(-1), a: () => move(-1), arrowright: () => move(1), d: () => move(1), arrowup: jump, w: jump, arrowdown: duck, s: duck, ' ': useBoard, p: pause, escape: () => sheet ? closeSheet() : pause() }[k];
  if (mode === 'run' && m) { e.preventDefault(); if (!e.repeat) m(); } else if (k === 'escape' && m) m();
  else if (mode === 'menu' && !sheet) { if (k === 'arrowleft') turn(-1); if (k === 'arrowright') turn(1); if (k === 'enter' && document.activeElement === document.body) go(); }
  else if (mode === 'pause' && k === 'p') resume();
});
let tp = null, lastTap = 0; const V0 = $('view');
V0.addEventListener('pointerdown', e => { tp = { x: e.clientX, y: e.clientY, done: false }; try { V0.setPointerCapture(e.pointerId); } catch {} });
V0.addEventListener('pointermove', e => { if (!tp || tp.done) return; const dx = e.clientX - tp.x, dy = e.clientY - tp.y; if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return; tp.done = true; if (mode === 'menu') { if (Math.abs(dx) > Math.abs(dy)) turn(dx < 0 ? 1 : -1); return; } Math.abs(dx) > Math.abs(dy) ? move(dx > 0 ? 1 : -1) : dy < 0 ? jump() : duck(); });
V0.addEventListener('pointerup', () => { if (tp && !tp.done) { const n = performance.now(); if (n - lastTap < 320) useBoard(); lastTap = n; } tp = null; }); V0.addEventListener('pointercancel', () => { tp = null; });

/* ---------- running ---------- */
const topAt = (o, d) => o.kind === 'ramp' ? clamp((d - (o.d - o.len / 2)) / o.len, 0, 1) * o.h : o.h;
function stumble(o) {
  if (pl.inv > 0) return; if (pl.near > 0 && runT > 3.6) return crash(o, true); pl.near = has('quick') ? 3 : 5.5; pl.inv = .7; Sound.play('clang'); act = { k: 'trip', c: 'duck2', t: 0, d: .42, a: .05, b: .95 }; shake = .35; Sound.play('bump'); burst(pl.x, pl.y + .8, 10, [0xffffff, 0xffcf2b]); toast('Careful!', 'Vasu chettan is catching up');
}
let shake = 0, why = '';
const WHY = { bus: 'That bus was not going to stop', auto: 'Autorickshaw wins', elephant: 'The elephant did not even notice', arch: 'Caught in the garlands', cow: 'The cow was here first', pothole: 'Classic pothole', barricade: 'It did say go slow', crates: 'Coconuts everywhere', ramp: 'Mind the plank' };
function crash(o, caught) {
  if (pow.board) { pow.board = 0; pl.inv = 1.6; shake = .4; Sound.play('bump'); burst(pl.x, pl.y + .5, 24, [0x7a4526, 0xffcf2b, 0xc58b2c], 6); if (o) shove(o); toast('Board gone', 'It took the hit for you'); return; }
  if (!pl.cool && power()?.id === 'ghost') { pl.cool = power().wait; pl.inv = 2.4; pl.near = 0; shake = .2; Sound.play('zone'); burst(pl.x, pl.y + 1, 40, [0xffffff, 0xbcd0ff, 0x8a7bd0], 6); toast('Gone!', 'Straight through, like a ghost'); return; }
  mode = 'crash'; crashT = 0; why = caught ? 'Vasu chettan caught you' : WHY[o.kind] || 'Ouch'; shake = .6; Sound.play('crash'); Sound.music(false); burst(pl.x, pl.y + 1, 22, [0xffffff, 0xffcf2b, 0xd3202a], 6); act = null; pl.near = 9; document.body.classList.remove('running');
}
let crashT = 0; const shove = o => { o.fly = { vx: rnd(-9, 9), vy: rnd(9, 14), vz: -14, r: rnd(-6, 6) }; };
function runStep(dt) {
  runT += dt; speed = Math.min(37, 17 + runT * .14); const v = speed * (pow.chaya ? 1.55 : pow.kuda ? 1.35 : 1); dist += v * dt; score += v * dt * mult() * (pow.sadya ? 2 : 1); bump('dist', Math.floor(dist - start));
  for (const k in pow) if (pow[k]) { pow[k] = Math.max(0, pow[k] - dt); if (!pow[k] && (k === 'kuda' || k === 'chaya')) pl.inv = 1.4; }
  pl.inv = Math.max(0, pl.inv - dt); pl.near = Math.max(0, pl.near - dt); pl.cool = Math.max(0, pl.cool - dt); pl.slide = Math.max(0, pl.slide - dt); pl.chainT -= dt; if (pl.want) pl.want = Math.max(0, pl.want - dt);
  const tx = pl.lane * LANE, sx = (LANE / .135) * dt; pl.x += clamp(tx - pl.x, -sx, sx); pl.lean *= Math.exp(-7 * dt);
  // the ground under the feet: road, ramp or roof
  let gnd = 0; for (const o of objs) if (!o.fly && (o.kind === 'bus' || o.kind === 'ramp' || o.kind === 'auto') && Math.abs(o.x - pl.x) < o.w / 2 + .2 && Math.abs(o.d - dist) < o.len / 2 + .15) { const t = topAt(o, dist + .15); if (t <= pl.y + .5) gnd = Math.max(gnd, t); }
  if (pow.kuda) { pl.y += (7 - pl.y) * Math.min(1, 4 * dt); pl.vy = 0; pl.ground = false; }
  else if (pl.ground) { if (gnd < pl.y - .45) pl.ground = false, pl.vy = 0; else pl.y = gnd; if (gnd > 2.5) bump('roof', v * dt); }
  if (!pl.ground && !pow.kuda) { pl.vy -= 39 * dt; pl.y += pl.vy * dt; if (pl.y <= gnd && pl.vy <= 0) { const v0 = pl.vy; pl.y = gnd; pl.vy = 0; pl.ground = true; landed(v0); Sound.play('land'); if (pl.want) { pl.want = 0; jump(); } } }
  if (act) { act.t += dt; if (act.t >= act.d && (act.k !== 'jump' || pl.ground)) act = null; } strideU += dt * (1.95 + (v - 17) * .03); mark();
  // hits
  const h = pl.slide ? .8 : 1.65, free = pow.kuda || pl.y > 4.5;
  for (const o of objs) {
    if (o.v && o.d - dist < 98) { if (!o.horn && o.d - dist < 60) { o.horn = 1; Sound.play('horn'); } o.d += o.v * dt; }
    if (o.fly || o.hit || free) continue; const near = o.d - o.len / 2, dz = dist + .3 - near; if (dz < 0 || dist - .3 > o.d + o.len / 2) continue;
    const ox = o.w / 2 + .3 - Math.abs(o.x - pl.x); if (ox <= 0) continue; const top = topAt(o, dist + .3); if (pl.y >= top - (LOW[o.kind] ? .3 : .5) || pl.y + h <= o.y0) continue;
    if (pow.chaya) { shove(o); shake = .2; Sound.play('bump'); burst(pl.x, 1, 10, [0xffcf2b, 0xff7a1a]); continue; }
    if (pl.inv > 0) { if (LOW[o.kind] || o.kind === 'arch') o.hit = 1; else pl.inv = Math.max(pl.inv, .12); continue; }
    if (LOW[o.kind] && pow.board && ride().smash) { o.hit = 1; shove(o); shake = .15; Sound.play('bump'); burst(pl.x, 1, 14, [0xff3a0a, 0xffc21f]); continue; }
    if (LOW[o.kind] && !pl.cool && power()?.id === 'slash') { o.hit = 1; shove(o); pl.cool = power().wait; pl.inv = .3; shake = .12; Sound.play('clang'); burst(pl.x, pl.y + 1, 22, [0xffffff, 0xcfe4ff, 0xd3202a], 7); toast('Slash!', 'Ready again in 9 seconds'); continue; }
    if (LOW[o.kind]) { o.hit = 1; shove(o); if (o.kind === 'cow' || o.kind === 'pothole') o.fly = null; stumble(o); if (mode !== 'run') return; continue; }
    const front = dz < (v - o.v) * dt + .35; if ((!front || ox < .32) && pl.lane !== pl.from && Math.abs(pl.x - tx) > .02) { const back = pl.from; pl.from = pl.lane; pl.lane = back; pl.lean = -pl.lean; stumble(o); if (mode !== 'run') return; pl.inv = Math.max(pl.inv, .5); continue; }
    crash(o); if (mode !== 'run') return;
  }
  // coins and pickups
  const drift = has('nose') || pow.board && ride().pull, worth = (pow.board && ride().gold || 1) + (power()?.id === 'gold' ? 1 : 0);
  for (const c of coinsL) { if (c.got) continue; const dz = c.d - dist; if (dz < 15 && dz > -2 && (pow.magnet || drift && dz < 7 && Math.abs(c.x - pl.x) < 2.9)) { const k = Math.min(1, 9 * dt); c.x += (pl.x - c.x) * k; c.y += (pl.y + .9 - c.y) * k; c.d += (dist - c.d) * k * .8; }
    if (Math.abs(c.d - dist) < .8 && Math.abs(c.x - pl.x) < .75 && c.y > pl.y - .4 && c.y < pl.y + 2.1) { c.got = 1; coins += worth; score += 5 * mult(); pl.chain = pl.chainT > 0 ? pl.chain + 1 : 0; pl.chainT = .5; Sound.play('coin', Math.floor(pl.chain / 2)); if (coins % 2) burst(c.x, c.y, 3, [0xffe680, 0xffc21f], 2.5); bump('coins', 1); } }
  for (const p of picks) if (!p.got && Math.abs(p.d - dist) < 1 && Math.abs(p.x - pl.x) < 1 && p.y > pl.y - .8 && p.y < pl.y + 2.2) { p.got = 1; p.m.visible = false; grab(p.kind); }
  const z = zi(dist); if (z !== zone) { zone = z; const lap = Math.floor(dist / ZL); if (lap < NZ && lap > save.reach) { save.reach = lap; store(); } toast(ZONES[z].ml, `${ZONES[z].name}: ${ZONES[z].note}`, 1); Sound.play('zone'); Sound.tempo(108 + Math.min(36, runT * .25)); }
  for (const p of props) if (p.name && !p.told && p.d - dist < 62 && p.d > dist) { p.told = 1; spot(p.name, p.ml); }
  hud();
}
const PN = { magnet: ['Magnet', 'Coins fly to you', 10], chaya: ['Chaya boost', 'Run through anything', 4.5], sadya: ['Sadya feast', 'Double score', 12], kuda: ['Pooram kuda', 'Up, up and away', 7], board: ['Boat board', 'Double-tap or press space to ride', 20], nidhi: ['Temple treasure', '100 coins', 0] };
function grab(k) {
  Sound.play('power'); burst(pl.x, pl.y + 1, 18, [0xffcf2b, 0xe0246a, 0x37c871, 0xffffff], 5); bump('power', 1); toast(PN[k][0], PN[k][1], 0, PICKR[k]); const rare = RARITY[PICKR[k]][1]; burst(pl.x, pl.y + 1, { common: 6, rare: 14, epic: 26, legendary: 44 }[PICKR[k]], [rare, 0xffffff], 7); if (k === 'nidhi') { coins += 100; Sound.play('goal'); shake = .25; return; } if (k === 'board') { save.boards++; return; } if (PICKR[k] === 'epic') Sound.play('goal'); pow[k] = lasts(k);
  if (k === 'kuda') { const L = shuffle(); for (let i = 0; i < 5; i++) for (let j = 0; j < 9; j++) coinsL.push({ x: mix(L[i % 3], L[(i + 1) % 3], clamp((j - 5) / 4, 0, 1)) * LANE, y: 7.8, d: dist + 24 + i * 19 + j * 2.1 }); }
}

/* ---------- moves shared by the runner and the man behind ---------- */
let strideU = 0, gap = 6; const trail = [], UP = new THREE.Vector3(-.12, 1, .1).normalize(), OUTL = new THREE.Vector3(.96, -.2, -.1).normalize(), OUTR = new THREE.Vector3(-.96, .1, .1).normalize(), LEGL = new THREE.Vector3(.55, -.8, .25).normalize(), LEGR = new THREE.Vector3(-.5, -.82, .3).normalize(), SHL = new THREE.Vector3(.05, -1, -.12).normalize(), DOWN = new THREE.Vector3(.1, -1, -.2).normalize();
const moveNow = () => pow.kuda ? { c: 'fly', u: 0 } : pow.board && !act ? { c: 'board', u: 0 } : act ? { c: act.c, u: mix(act.a, act.b, clamp(act.t / act.d, 0, 1)), k: act.k } : !pl.ground ? { c: 'vault', u: .5, k: 'air' } : { c: 'run', u: strideU };
function perform(p, m) {
  if (m.c === 'run') p.show('run', m.u, { loop: true, fade: .13 });
  else if (m.c === 'fly') { p.show('leap', .5 + Math.sin(time * 2.2) * .12, { key: 'fly', fade: .25 }); p.turn('hips', .12, 0, 0); p.aim('uarmR', UP); p.aim('farmR', UP); p.hipY(.95); }
  else if (m.c === 'board') { const w = Math.sin(time * 5) * .06; p.show('idle', 0, { key: 'board', fade: .16 }); p.turn('hips', .12, -1.15, w); p.turn('spA', .16, .2, 0); p.turn('head', 0, .75, 0); p.turn('neck', 0, .35, 0); p.aim('ulegL', LEGL); p.aim('ulegR', LEGR); p.aim('llegL', SHL); p.aim('llegR', SHL); p.aim('uarmL', OUTL); p.aim('uarmR', OUTR); p.hipY(.80); }
  else p.show(m.c, m.u, { key: m.k, fade: m.k === 'land' ? .05 : .09 });
}
// Every step the runner takes is written down; Vasu chettan replays the same path a few steps later,
// so he is always behind, in the same lane, over the same vaults.
function mark() { const m = moveNow(); trail.push({ d: dist, x: pl.x, y: pl.y, m, air: !!pow.kuda || m.c === 'board' }); if (trail.length > 500) trail.splice(0, 200); }
const floorAt = (x, d) => { let g = 0; for (const o of objs) if (!o.fly && (o.kind === 'bus' || o.kind === 'ramp' || o.kind === 'auto') && Math.abs(o.x - x) < o.w / 2 + .1 && Math.abs(o.d - d) < o.len / 2 + .1) g = Math.max(g, topAt(o, d)); return g; };
let vx = 0, vyy = 0, vStep = 0, catchUp = 60;
// Like the policeman in the train games: on your heels at the start, then he runs out of puff and drops out of sight.
// Clip something and he comes charging back; trip again while you can see him and you are caught.
const FARGAP = 9.5;
function chase(dt, menu, down) {
  if (menu) { vasu.visible = false; return; } const close = pl.near > 0, want = down ? .95 : close ? 1.75 : FARGAP; gap = want > gap ? Math.min(want, gap + dt * (.7 + Math.max(0, gap - 1.7) * 1.5)) : gap + (want - gap) * (1 - Math.exp(-7 * dt)); const hid = !vasu.visible; vasu.visible = gap < 8.2; if (!vasu.visible && !down && !close) { vStep += dt * 2; return; }
  const d = dist - gap; vStep += dt * 2;
  let i = trail.length - 1; while (i > 0 && trail[i].d > d) i--; const a = trail[i], b = trail[Math.min(trail.length - 1, i + 1)]; let tx = 0, ty = 0, m = { c: 'run', u: vStep };
  if (a && d >= trail[0].d) { const k = b.d > a.d ? clamp((d - a.d) / (b.d - a.d), 0, 1) : 0; tx = mix(a.x, b.x, k); ty = mix(a.y, b.y, k); m = a.m; if (a.air) { // you are flying or surfing: he keeps running, round the traffic
      m = { c: 'run', u: vStep }; const busy = l => objs.some(o => !o.fly && !o.hit && o.lane === l && o.d + o.len / 2 > d - 1 && o.d - o.len / 2 < d + 11), l0 = Math.round(vx / LANE), l = [l0, 0, -1, 1].find(l => !busy(l)) ?? l0; tx = l * LANE; ty = floorAt(vx, d); } }
  if (hid) { vx = tx; vyy = ty; } // back in sight: already in step with you
  catchUp = a?.air ? 8 : Math.min(60, catchUp + dt * 34); const near = catchUp; vx += (tx - vx) * (1 - Math.exp(-near * dt)); vyy += (ty - vyy) * (1 - Math.exp(-(a?.air ? 14 : 60) * dt));
  vasu.position.set(vx, vyy, gap); vasu.rotation.set(0, Math.PI - clamp((tx - vx) * .3, -.4, .4), 0); if (down && gap < 1.3) { vasu.show('wave', (time * .9) % 1, { loop: true, still: true, fade: .2 }); vasu.position.y = floorAt(vx, d); } else perform(vasu, m.c === 'run' ? { c: 'run', u: down ? vStep : m.u - .13 } : m); vasu.apply(dt, time, .9);
}

// the two runners: same look, half the triangles
const lean = h => { if (!h) return; const b = h.body; if (!b.slim) b.geometry = b.slim = thin(b.geometry, 1, true, .0065); };
const setFar = (m, y) => { m.fd = y; for (const o of m.parts) { o.mat || (o.mat = o.material); o.material = y ? farTwin(o.mat) : o.mat; } };
/* ---------- only draw what can be seen, and only in as much detail as can be noticed ---------- */
// people are small and full of detail, so they get their lighter bodies sooner than buildings do
const crowdLod = f => f > post.q.lod[1] * .45 ? 2 : f > post.q.lod[0] * .35 ? 1 : 0;
const setLod = (m, n, h) => { m.lod = n; m.ppl = h; for (const o of m.parts) { const l = (o.full || (o.full = o.geometry)).userData.lods; if (l) o.geometry = l[o.full.attributes.aSkin && (o.mat || o.material).defines?.CHAR ? h : n]; } };
function trim(list, q, ground) {
  const e = cam.matrixWorldInverse.elements, tx = Math.tan(cam.fov * Math.PI / 360) * cam.aspect, wide = Math.hypot(1, tx), bx = bend.value.x, west = sun.position.x < 0 ? -1 : 1;
  for (const p of list) {
    const m = p.m, s = m.ball; if (!s) continue; const c = Math.cos(m.rotation.y), n = Math.sin(m.rotation.y), k = s.center, r = s.radius, x = m.position.x + k.x * c + k.z * n, y = m.position.y + k.y, z = m.position.z - k.x * n + k.z * c;
    const vz = -(e[2] * x + e[6] * y + e[10] * z + e[14]), bz = Math.max(0, vz - 6), vx = e[0] * x + e[4] * y + e[8] * z + e[12] + bx * bz * bz, near = vz - r, pad = 1 + Math.abs(bx) * 2 * bz * r;
    const cast = !ground && q.casters && !post.lone && z > -q.casters && z < 9; let see = ground ? vz + r > 0 : vz + r > 0 && near < q.view && Math.abs(vx) - (r + pad) * wide < vz * tx; if (!see && cast && x * west > 0 && Math.abs(x) - r < 9) see = true; // out of view, but its shadow is not
    m.visible = m.matrixWorldAutoUpdate = see; if (!see) continue;
    const far = near > q.view * .5 ? 2 : near > 42 ? 1 : 0; if (m.far !== far) { m.far = far; for (const o of m.parts) if (o.gone < 9) o.visible = far < o.gone; } // potted plants and shopkeepers are not worth a drawing command from afar if (m.cast !== !!cast) { m.cast = !!cast; for (const o of m.parts) o.castShadow = m.cast && o.casts; }
    const f = ground ? Math.max(0, -m.position.z - 20) : near, L = m.lod > 0 ? m.lod : 0, want = f > q.lod[1] - (L > 1 ? 3 : 0) ? 2 : f > q.lod[0] - (L ? 3 : 0) ? 1 : 0; const h = crowdLod(f + (m.ppl ? 1.5 : 0)); if (m.lod !== want || m.ppl !== h) setLod(m, want, h); if (!ground) { const y = near + r * 2 > q.view * .72; if (m.fd !== y) setFar(m, y); } if (m.green) { const k = f < q.lod[0] ? 1 : Math.max(.34, 1 - (f - q.lod[0]) / (q.view - q.lod[0]) * .9); for (const o of m.green) o.keep = k; }
  }
}

/* ---------- each frame ---------- */
const cp = new THREE.Vector3(0, 1.6, 5), cl = new THREE.Vector3(0, 1, 0), wantP = new THREE.Vector3(), wantL = new THREE.Vector3(); let swing = 0, fov = 60, aspect = 1;
function place() {
  const gone = o => dist - o.d > 26; const sweep = a => a.filter(o => { if (gone(o) || o.got === 1) { drop(o.m); return false; } o.m.position.z = dist - o.d; return true; });
  let full = 0; // in a jam only the nearest few are drawn with seats and passengers
  objs = objs.filter(o => { if (dist - o.d - o.len / 2 > 8 || o.y > 25) { o.m.rotation.set(0, 0, 0); drop(o.m); return false; } o.m.position.z = dist - o.d; if (o.kind === 'bus' || o.kind === 'auto') { const f = o.d - o.len / 2 - dist, n = f < [18, 28, 44][quality] && (f < 9 || full < [3, 4, 6][quality]); if (n) full++; if (o.near !== n) nearby(o.m, o.near = n); } return true; }); tiles = sweep(tiles); props = sweep(props); trim(props, post.q); trim(tiles, post.q, true); for (const o of objs) { const f = o.d - o.len / 2 - dist, L = post.q.lod, n = f > L[1] ? 2 : f > L[0] ? 1 : 0; if (o.m.parts) { const h = crowdLod(f); if (o.m.lod !== n || o.m.ppl !== h) setLod(o.m, n, h); const y = f + o.len + 9 > post.q.view * .72; if (o.m.fd !== y) setFar(o.m, y); } } picks = sweep(picks); coinsL = coinsL.filter(c => !c.got && dist - c.d < 5);
  let n = 0, near = 0; for (const c of coinsL) { const z = dist - c.d; if (z < -post.q.view || n >= MAXC) continue; E3.set(0, time * 3.4 + c.d * .25, 0); M4.compose(V.set(c.x, c.y, z), Q.setFromEuler(E3), V1); coinMesh.setMatrixAt(n, M4); coinIn.setMatrixAt(n++, M4); if (z > -75) { M4.makeTranslation(c.x, c.y, z); coinHalo.setMatrixAt(near++, M4); } } coinHalo.count = near; coinHalo.instanceMatrix.needsUpdate = true;
  coinMesh.count = coinIn.count = n; coinMesh.instanceMatrix.needsUpdate = coinIn.instanceMatrix.needsUpdate = true;
}
function frame(dt) {
  time += dt; const running = mode === 'run';
  if (running) { let left = dt; while (left > 1e-5 && mode === 'run') { const s = Math.min(left, 1 / 90); runStep(s); left -= s; } fill(); paint(1 - Math.exp(-1.6 * dt)); }
  if (mode === 'crash') { crashT += dt; if (pl.y > 0 && !pl.ground) pl.y = Math.max(0, pl.y - 9 * dt); if (crashT > 1.5) over(); }
  if (mode !== 'pause') {
    place(); for (const o of objs) if (o.fly) { const f = o.fly; f.vy -= 26 * dt; o.m.position.x += f.vx * dt; o.m.position.y += f.vy * dt; o.d -= f.vz * dt; o.m.rotation.z += f.r * dt; o.m.rotation.x += 3 * dt; }
    for (const p of picks) { p.m.position.y = p.y + .1 + Math.sin(time * 4) * .14; p.m.rotation.y = time * 2.2; p.m.scale.setScalar(1.22 + .05 * Math.sin(time * 5)); }
    for (let i = 0; i < NB; i++) { const b = bit[i]; if (b.life > 0) { b.life -= dt; b.vy -= 14 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += (b.vz + (running ? speed * .3 : 0)) * dt; M4.compose(V.set(b.x, b.y, b.z), Q.setFromEuler(E3.set(b.life * 9, b.life * 7, 0)), V1); } else M4.makeScale(0, 0, 0); bits.setMatrixAt(i, M4); } bits.instanceMatrix.needsUpdate = true;
  }
  const menu = mode === 'menu', riding = pow.board > 0 && !pow.kuda, down = mode === 'crash' || mode === 'over';
  swing = clamp(swing + (menu ? -dt * 2 : dt * 1.7), 0, 1); const sw = swing * swing * (3 - 2 * swing);
  if (hero && mode !== 'pause') {
    hero.position.set(pl.x, pl.y + (riding ? .26 : 0), 0); hero.rotation.set(0, menu ? .2 + Math.sin(time * .5) * .12 : mix(.2, Math.PI, sw) - pl.lean * .5, -pl.lean * .2);
    if (menu) { const w = time % 9; w > 6.4 ? hero.show('wave', (time * 1.1) % 1, { loop: true, still: true, fade: .35 }) : hero.show('idle', time / 9, { loop: true, still: true, fade: .35 }); }
    else if (down) hero.show('fall', clamp(crashT / .75, 0, 1), { fade: .12, still: crashT > .8 }); else { const m = moveNow(); perform(hero, m); }
    hero.apply(dt, time, pow.kuda ? 1.3 : 1); hero.visible = !(running && pl.inv > 0 && pl.inv < 1.7 && !act && Math.floor(time * 14) % 2);
  }
  deck.visible = riding && !menu; if (riding) { for (const b in decks) decks[b].visible = b === save.deck; deck.position.set(pl.x, pl.y + .17 + Math.sin(time * 6) * .03, 0); deck.rotation.set(0, Math.PI - pl.lean * .4 + Math.PI, -pl.lean * .3); }
  kuda.visible = pow.kuda > 0; if (kuda.visible) { hero?.bone('handR').getWorldPosition(V); kuda.position.set(V.x, V.y + 1.62, V.z); kuda.rotation.y = time * 2; } glow.visible = pow.chaya > 0; glow.position.set(pl.x, pl.y + .9, 0);
  if (vasu && mode !== 'pause') chase(dt, menu, down);
  shop.visible = dist - start < 40; shop.position.set(aspect > 1.1 ? 4.7 : 3.6, 0, dist - start - 4.6); shop.rotation.y = -.42;
  if (sky2.update(mode === 'pause' ? 0 : dt, time, ZONES[zi(dist)], calm) && mode === 'run') Sound.play('boom'); for (const p of props) if (p.m.userData.spins) for (const q of p.m.children) if (q.userData.spin) q.rotation.z += q.userData.spin * dt;
  // camera
  const tall = aspect < .8; if (menu) { const wide = aspect > 1.1; const hat = CHARS[ci].hat || 0; const far = tall ? 4.6 + clamp((aspect - .47) * 9, 0, 1.6) : 3.7; wantP.set(wide ? -.55 : .1, 1.4 + hat * .4, far + hat * 1.3); wantL.set(wide ? -.85 : .12, (tall ? 1.0 : .86) + hat * .42, 0); fov = tall ? 46 : 40; }
  else { const fly = pow.kuda ? 1.5 : 0; wantP.set(pl.x * .72, 3.75 + pl.y * .72 + fly * .3, tall ? 6.9 : 6.3); wantL.set(pl.x * .82, 1.2 + pl.y * .62, -7); fov = (tall ? 67 : 58) + clamp((speed - 17) * .35, 0, 7) + (pow.chaya && !calm ? 9 : 0); if (mode === 'crash' || mode === 'over') { wantP.set(pl.x * .7 + 1.9, 2.2 + pl.y, 4.6); wantL.set(pl.x, .7 + pl.y, .3); } }
  const ck = 1 - Math.exp(-(menu ? 4 : swing < 1 ? 3.6 : 11) * dt); cp.lerp(wantP, ck); cl.lerp(wantL, ck); shake = Math.max(0, shake - dt); const sh = calm ? 0 : shake * .35; cam.position.set(cp.x + rnd(-sh, sh), cp.y + rnd(-sh, sh), cp.z); cam.lookAt(cl); if (Math.abs(cam.fov - fov) > .05) { cam.fov += (fov - cam.fov) * Math.min(1, 5 * dt); cam.updateProjectionMatrix(); }
  bend.value.x += ((calm ? 0 : Math.sin(dist * .004) * .00055) - bend.value.x) * Math.min(1, dt); 
  // keep the sky's horizon behind the far hills
  cam.updateMatrixWorld(); V.set(cam.position.x, -14, -300).project(cam); const hz = clamp(V.y, -1, 1); skyM.uniforms.hz.value = hz; U.uT.value = time; U.uDist.value = dist; hills.forEach((h, i) => { h.position.x = -((dist * (.004 + i * .012)) % 60); });
  const at = skyM.uniforms.at.value; V.set(at.x * Math.min(aspect, 1.2) / aspect, hz + at.y, .5).unproject(cam).sub(cam.position).normalize(); U.uSunDir.value.copy(V); post.fog.sd.value.copy(V).transformDirection(cam.matrixWorldInverse);
  const z = ZONES[zi(dist)], zn = ZONES[zi(dist + 160)]; R.info.reset(); scene.updateMatrixWorld(); post.render(z.wet && !watery(z) ? 0 : watery(z) || watery(zn) ? -.95 : null);
}
/* ---------- keeping it smooth ---------- */
// Each setting has a ladder of small savings. If frames come late we step down it, sharpness first; the rung that worked is remembered for next time.
const LADDER = [[], ...[[1.25], [1, 0, 'ao'], [1, 0, 'ao', 'refl'], [.9, 0, 'ao', 'refl', 'fog'], [.8, 1, 'ao', 'refl', 'fog'], [.7, 1, 'ao', 'refl', 'fog', 'bloom'], [.6, 1, 'ao', 'refl', 'fog', 'bloom']]];
let rung = 0, prev = 0, slow = 0, frames = 0, seen = 0, first = 0, pace = 1 / 60, debt = 0, fps = 0; const rungs = save.rungs || (save.rungs = {});
function climb(n) {
  rung = clamp(n, 0, LADDER.length - 1); const [d = QUAL[quality].dpr, lone = 0, ...off] = LADDER[rung], fx = post.fx; for (const k of ['ao', 'refl', 'fog', 'bloom']) fx[k] = off.includes(k) ? 0 : 1; post.lone = lone; // lone: only you and the traffic cast shadows
  dpr = Math.min(devicePixelRatio || 1, QUAL[quality].dpr, d); size();
}
function loop(t) {
  requestAnimationFrame(loop); const raw = (t - prev) / 1000; prev = t; if (document.hidden) return;
  // screens do not deliver frames perfectly evenly: move the world by the steady average and pay back the difference slowly
  let dt = Math.min(raw || pace, .05); if (raw < .05 && mode === 'run') { pace += (raw - pace) * .12; debt += raw - pace; const pay = clamp(debt * .1, -.002, .002); debt -= pay; dt = pace + pay; } else debt = 0;
  frame(dt); if (mode !== 'run' || raw > 1 || ++seen < 25) return; frames++; slow += raw; if (frames < 40 && (slow < 1 || frames < 5)) return;
  const ms = slow / frames; frames = slow = 0; fps = fps ? mix(fps, 1 / ms, .5) : 1 / ms; if (ms < .0195 || first < 0) return; first = first || ms;
  if (rung < LADDER.length - 1) { climb(rung + (ms > .03 ? 2 : 1)); seen = 10; rungs[quality] = rung; }
  else if (save.gfx === 'auto' && quality > 0) { setQuality(quality - 1); save.auto = { q: quality }; }
  else if (ms > first * .9) { first = -1; climb(3); rungs[quality] = 3; } // nothing helped, so the limit is elsewhere, such as battery saver: give the looks back
  store();
}
function setQuality(q) { quality = q; post.set(QUAL[q]); first = 0; seen = frames = slow = 0; climb(rungs[q] || 0); menuUI(); }
// Load every material onto the graphics card in one go, near and far versions, so nothing has to be prepared in the middle of a run.
async function prime() {
  const g = new THREE.Group(), done = new Set(), one = (geo, m) => { const c = new THREE.Mesh(geo, m); c.frustumCulled = false; c.castShadow = c.receiveShadow = !m.transparent; g.add(c); }; for (const k in protos) protos[k].traverse(o => { if (!o.isMesh || done.has(o.material)) return; done.add(o.material); for (const m of new Set([o.material, farTwin(o.material)])) one(o.geometry, m); });
  g.scale.setScalar(1e-4); g.position.set(0, 1, -4); scene.add(g); const v = vasu?.visible; if (vasu) vasu.visible = true;
  const to = QUAL[quality].direct ? null : new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }), only = (c, f) => { const h = scene.children.filter(x => x !== g && !x.isLight && x !== sun.target && x.visible), k = g.children.map(x => x.visible); h.forEach(x => { x.visible = false; }); g.children.forEach(x => { x.visible = x === c; }); g.updateMatrixWorld(true); R.setRenderTarget(to); R.shadowMap.autoUpdate = false; f(); R.setRenderTarget(null); h.forEach(x => { x.visible = true; }); g.children.forEach((x, i) => { x.visible = k[i]; }); };
  if (R.extensions.has('KHR_parallel_shader_compile')) { for (const c of [...g.children]) { R.setRenderTarget(to); R.compile(c, cam, scene); R.setRenderTarget(null); await nap(); } R.setRenderTarget(to); const ready = R.compileAsync(g, cam, scene); R.setRenderTarget(null); try { await Promise.race([ready, new Promise(r => setTimeout(r, 6000))]); } catch {} } // the graphics driver prepares these on the side where it can
  for (const c of [...g.children]) { only(c, () => R.render(scene, cam)); await nap(); } R.setRenderTarget(null); to?.dispose(); // and one at a time, so the loading screen never waits long
  frameCost(); if (vasu) vasu.visible = v; scene.remove(g);
}
const px4 = new Uint8Array(4); function frameCost() { const g = R.getContext(), t = performance.now(); frame(0); g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px4); return performance.now() - t; }
const typical = async () => { const T = []; for (let i = 0; i < 5; i++) { await nap(); T.push(frameCost()); if (T[0] > 70) return T[0]; } return T.slice(1).sort((a, b) => a - b)[2]; };
// Draw the real scene a few times at each setting and keep the best one this device can hold with room to spare.
async function bench() { let best = 0; for (const q of COARSE ? [1] : [1, 2]) { setQuality(q); await prime(); if (await typical() > (q > 1 ? 7 : 8.5)) break; best = q; } if (best !== quality) setQuality(best); save.auto = { q: best }; store(); }
// Then match the sharpness to the device: start on the rung of the ladder that keeps up.
async function fit() { await prime(); if (rungs[quality] !== undefined) return; while (rung < 5) { const t = await typical(); if (t < 9) break; climb(rung + (t > 36 ? 4 : t > 18 ? 2 : 1)); } rungs[quality] = rung; store(); }
// big screens get a sensible number of dots
function size() { const w = innerWidth, h = innerHeight; aspect = w / h; const d = Math.min(dpr, Math.sqrt(QUAL[quality].pix / (w * h))); R.setPixelRatio(d); R.setSize(w, h, false); post.size(R.domElement.width, R.domElement.height); cam.aspect = aspect; cam.updateProjectionMatrix(); skyM.uniforms.asp.value = aspect; }
addEventListener('resize', size);

/* ---------- screens ---------- */
let sheet = null, tt; const body = document.body, num = n => Math.floor(n).toLocaleString('en-IN');
function toast(a, b, big, r) { $('toast').dataset.r = r || ''; $('toastR').textContent = r ? RARITY[r][0] : ''; $('toastA').textContent = a; $('toastB').textContent = b; const t = $('toast'); t.className = big ? 'on big' : 'on'; clearTimeout(tt); tt = setTimeout(() => { t.className = ''; }, big ? 2400 : 1700); }
let st; function spot(en, ml) { $('spotA').textContent = ml || ''; $('spotB').textContent = en; $('spot').className = 'on'; clearTimeout(st); st = setTimeout(() => { $('spot').className = ''; }, 3600); }
let hc = 0, powH = '', skH = '-'; function hud(now) {
  if (!now && hc++ % 6) return; if (runT > 7) $('boost').hidden = true; $('score').textContent = num(score); $('mult').textContent = '×' + mult() * (pow.sadya ? 2 : 1); $('cash').textContent = num(coins); $('boards').textContent = save.boards; $('ride').disabled = save.boards < 1 || pow.board > 0;
  const z = ZONES[(zi(dist) + 1) % NZ], left = ZL - dist % ZL; $('next').textContent = `${z.name} in ${Math.ceil(left / 10) * 10} m`; $('nextbar').style.width = (100 - left / ZL * 100) + '%';
  const pw = power(), sk = pw ? `<svg class="i"><use href="#i-${pw.icon}"/></svg><b>${pl.cool ? Math.ceil(pl.cool) : pw.wait ? 'Ready' : '×2'}</b>` : ''; if (sk !== skH) { $('skill').innerHTML = skH = sk; $('skill').hidden = !sk; $('skill').classList.toggle('cold', pl.cool > 0); }
  const ph = Object.keys(pow).filter(k => pow[k] > 0).map(k => `<div><svg class="i"><use href="#i-${k === 'board' ? 'boat' : k}"/></svg><b>${PN[k][0]}</b><i style="width:${Math.min(100, pow[k] / lasts(k) * 100)}%"></i></div>`).join(''); if (ph !== powH) $('pow').innerHTML = powH = ph;
}
const label = (id, t) => { const b = $(id); b.querySelector('.t').textContent = t; b.classList.toggle('long', t.length > 14); }; // buttons keep their icon
let ci = Math.max(0, CHARS.findIndex(c => c.id === save.who));
function turn(s) { ci = (ci + s + CHARS.length) % CHARS.length; const c = CHARS[ci]; if (save.owned.includes(c.id)) { save.who = c.id; store(); } $('cfrom').classList.add('wait'); setHero(c.id); Sound.play('tap'); menuUI(); }
function menuUI() {
  const c = CHARS[ci], own = save.owned.includes(c.id); $('cname').textContent = c.name; $('cml').textContent = c.ml; $('cfrom').textContent = c.from; $('cpow').innerHTML = c.power ? `<svg class="i"><use href="#i-${c.power.icon}"/></svg><span>${c.power.does}</span>` : ''; $('cpow').hidden = !c.power; $('purse').textContent = num(save.coins); $('best').textContent = num(save.best);
  label('go', own ? 'Run' : save.coins >= c.price ? `Unlock for ${num(c.price)} coins` : `${num(c.price - save.coins)} more coins to unlock`); $('go').disabled = !own && save.coins < c.price; $('where').textContent = own ? `From ${ZONES[save.from].name}` : ''; $('go').className = `main ${own ? 'g' : 'y'}${own ? '' : ' long'}`; for (const id of ['sound', 'sound2']) { label(id, save.mute ? 'Muted' : 'Sound'); $(id).classList.toggle('off', save.mute); $(id).classList.toggle('y', !save.mute); } const gx = save.gfx === 'auto' ? 'Auto' : QUAL[save.gfx].name; label('gfx', gx); $('gfx').setAttribute('aria-label', 'Graphics: ' + gx); label('gfx2', 'Graphics: ' + gx);
  $('chip').hidden = !software;
  $('dots').innerHTML = CHARS.map((x, i) => `<i class="${i === ci ? 'on' : ''}${save.owned.includes(x.id) ? ' own' : ''}"></i>`).join('');
}
function screen(m) { mode = m; if (m === 'menu' || m === 'over') $('toast').className = $('spot').className = ''; body.dataset.mode = m; }
function toMenu() { Sound.music(false); const c = CHARS.findIndex(x => x.id === save.who); ci = c < 0 ? 0 : c; setHero(save.who); reset(save.from); screen('menu'); swing = 0; objs.forEach(o => drop(o.m)); objs = []; coinsL = []; spawnD = dist + 48; menuUI(); }
function go() {
  if (!save.name) return open('ranks');
  Sound.start(); const c = CHARS[ci]; if (!save.owned.includes(c.id)) { if (save.coins < c.price) return; save.coins -= c.price; save.owned.push(c.id); save.who = c.id; store(); menuUI(); Sound.play('goal'); burst(0, 1.4, 40, [0xffcf2b, 0xe0246a, 0x37c871, 0xffffff], 5); return; }
  if (!hero || !vasu || wantHero !== save.who) return; closeSheet(); if (!save.seen) { save.seen = true; store(); open('help'); $('helpgo').hidden = false; return; } begin();
}
function headStart() { if (mode !== 'run' || save.starts < 1 || runT > 7 || pow.kuda) return; save.starts--; store(); pow.kuda = 8; runT += 10; $('boost').hidden = true; Sound.play('power'); toast('Head start', 'Up and over the first stretch', 0, 'rare'); const L = shuffle(); for (let i = 0; i < 5; i++) for (let j = 0; j < 9; j++) coinsL.push({ x: mix(L[i % 3], L[(i + 1) % 3], clamp((j - 5) / 4, 0, 1)) * LANE, y: 7.8, d: dist + 26 + i * 19 + j * 2.1 }); }
function begin() { closeSheet(); $('helpgo').hidden = true; reset(save.from); swing = 0; gap = 4.2; trail.length = 0; act = null; screen('run'); hud(true); $('boost').hidden = save.starts < 1; $('starts').textContent = save.starts; Sound.start(); Sound.restart(); Sound.tempo(108); Sound.music(true); document.activeElement?.blur?.(); }
const chip = (() => { try { const g = R.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'); return String(g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER)).replace(/^ANGLE \(|\)$|Direct3D.*|vs_\d.*|\(0x\w+\)/g, '').replace(/^[^,]+, /, '').replace(/, .*$/, '').trim().slice(0, 44); } catch { return ''; } })(), software = /swiftshader|llvmpipe|software|basic render/i.test(chip);
const speedLine = () => { $('speed').textContent = fps ? `${Math.round(fps)} frames a second, ${QUAL[quality].name}${rung ? ` step ${rung}` : ''}, ${chip}` : ''; };
function pause() { if (mode !== 'run') return; speedLine(); screen('pause'); Sound.music(false); store(); $('resume').focus(); }
function resume() { if (mode !== 'pause') return; Sound.start(); screen('run'); Sound.music(true); document.activeElement?.blur?.(); }
function over() {
  screen('over'); const best = score > save.best && score > 0; if (best) save.best = Math.floor(score); save.coins += coins - banked; banked = coins; store(); $('why').textContent = why; $('oscore').textContent = num(score); $('odist').textContent = num(dist - start) + ' m'; $('ocoins').textContent = num(coins); $('obest').textContent = best ? 'New best!' : num(save.best);
overUI(); board.finish(); }
function overUI() { const t = save.tabs > 0; label('pay', t ? `Put it on the tab, ${save.tabs} left` : `Pay the tea bill: ${bill} coins`); $('pay').disabled = !t && save.coins < bill; $('opurse').textContent = `You have ${num(save.coins)} coins`; }
function pay() { if (save.tabs > 0) save.tabs--; else { if (save.coins < bill) return; save.coins -= bill; bill *= 2; } objs = objs.filter(o => { if (o.d - dist < 45) { drop(o.m); return false; } return true; }); pl.y = 0; pl.vy = 0; pl.ground = true; pl.inv = 2; pl.near = 0; pl.slide = 0; pl.x = pl.lane * LANE; pl.from = pl.lane; store(); screen('run'); Sound.start(); Sound.music(true); toast('Off you go', 'Before he changes his mind'); hud(true); document.activeElement?.blur?.(); }
function open(id) { closeSheet(); sheet = $(id); sheet.hidden = false; if (id === 'map') drawMap(); if (id === 'goals') drawGoals(); if (id === 'shop') counter.draw(); if (id === 'ranks') board.draw(); sheet.querySelector('button').focus({ preventScroll: true }); Sound.play('tap'); }
function closeSheet() { if (sheet?.id === 'ranks' && !save.name) return; // no name, no entry
  if (sheet) sheet.hidden = true; sheet = null; }
function drawGoals() { $('gtitle').textContent = `Finish all three for score ×${mult() + 1}`; $('glist').innerHTML = goals.map((g, i) => `<li><span>${g.text}</span><b>${num(Math.min(save.prog[i], g.n))} of ${num(g.n)}</b><i><u style="width:${Math.min(100, save.prog[i] / g.n * 100)}%"></u></i></li>`).join(''); $('stock').textContent = `You have ${save.boards}. Each one takes a crash for you.`; $('buyboard').disabled = save.coins < 80; }

const counter = makeShop({ $, save, store, num, runners: CHARS, play: k => Sound.play(k), wear(id) { save.who = id; ci = CHARS.findIndex(c => c.id === id); setHero(id); }, spent() { menuUI(); if (mode === 'over') overUI(); } });
const board = makeBoard({ $, save, store, num, runners: CHARS, play: k => Sound.play(k), welcome(n) { closeSheet(); toast('Hello, ' + n, 'Your best runs go on the leaderboard'); }, locked: () => open('ranks') });
/* ---------- map ---------- */
const OUT = [[75,12.79],[74.98,12.73],[75.05,12.66],[75.15,12.68],[75.2,12.63],[75.28,12.61],[75.34,12.46],[75.42,12.37],[75.48,12.29],[75.58,12.15],[75.72,12.06],[75.88,11.94],[76.11,11.97],[76.12,11.84],[76.33,11.73],[76.43,11.63],[76.23,11.56],[76.24,11.46],[76.41,11.43],[76.54,11.35],[76.45,11.18],[76.7,11.23],[76.74,11.05],[76.65,10.92],[76.82,10.86],[76.9,10.77],[76.87,10.63],[76.8,10.63],[76.82,10.3],[76.97,10.21],[77.16,10.35],[77.25,10.22],[77.26,10.12],[77.19,10.09],[77.26,9.96],[77.2,9.89],[77.23,9.79],[77.15,9.61],[77.34,9.6],[77.4,9.5],[77.27,9.29],[77.25,9.14],[77.13,9.01],[77.24,8.86],[77.16,8.74],[77.27,8.54],[77.19,8.49],[77.13,8.38],[77.1,8.3],[76.97,8.39],[76.55,8.9],[76.46,9.14],[76.34,9.42],[76.24,9.96],[76.17,10.17],[76.03,10.53],[75.91,10.79],[75.83,11.12],[75.68,11.45],[75.54,11.68],[75.45,11.78],[75.3,11.94],[75.19,12.1],[74.97,12.5],[74.87,12.75]];
const px = ([a, b]) => [(a - 74.55) * 98, (12.95 - b) * 100].map(n => +n.toFixed(1)); let sel = save.from;
function drawMap() {
  const P = ZONES.map(z => px(z.at)); let r = `M${P[0]}`; for (let i = 1; i < NZ; i++) { const [a, b] = P[i - 1], [c, d] = P[i]; r += `Q${(a + c) / 2 + (d - b) * .12},${(b + d) / 2 - (c - a) * .12} ${c},${d}`; }
  const LB = { kovalam: [-12, 9, 'end'], tvm: [-12, 3, 'end'], varkala: [-12, 4, 'end'], alappuzha: [-13, 6, 'end'], kochi: [-13, 5, 'end'], munnar: [-2, 23, 'middle'], athirappilly: [13, 1, 'start'], thrissur: [-13, 3, 'end'], palakkad: [6, -13, 'middle'], kozhikode: [-13, 4, 'end'], wayanad: [13, -4, 'start'], bekal: [14, 4, 'start'] };
  const hill = (x, y, s) => `<path d="M${x - 11 * s},${y}Q${x},${y - 22 * s} ${x + 11 * s},${y}Z" fill="#1c7a45"/><path d="M${x - 1},${y - 11 * s}Q${x + 5 * s},${y - 8 * s} ${x + 11 * s},${y}H${x}Z" fill="#136338"/>`;
  $('msvg').innerHTML = `<path d="M${OUT.map(px).join('L')}Z" fill="#0b5f6b" transform="translate(5 7)"/><path d="M${OUT.map(px).join('L')}Z" fill="#46b257" stroke="#ffe9a8" stroke-width="3" stroke-linejoin="round"/>${[[196, 176, 1], [214, 186, .8], [226, 258, .9], [262, 318, 1.2], [246, 356, 1.1], [255, 404, 1]].map(a => hill(...a)).join('')}
    <g fill="none" stroke="#8fe0e0" stroke-width="2" stroke-linecap="round" opacity=".7">${[[24, 250], [70, 330], [36, 400], [120, 440], [20, 120]].map(([x, y]) => `<path d="M${x},${y}q7,-6 14,0t14,0"/>`).join('')}</g><text x="54" y="205" class="sea">Arabian Sea</text>
    <path d="${r}" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="1 9" stroke-linecap="round"/>${ZONES.map((z, i) => { const [x, y] = P[i], [dx, dy, an] = LB[z.id], ok = i <= save.reach; return `<g class="stop${ok ? ' ok' : ''}${i === sel ? ' sel' : ''}" data-i="${i}" tabindex="0" role="button" aria-label="${z.name}${ok ? '' : ', not reached yet'}"><circle cx="${x}" cy="${y}" r="12" fill="transparent"/><circle class="p" cx="${x}" cy="${y}" r="7"/><text x="${x + dx}" y="${y + dy}" text-anchor="${an}">${z.name}</text></g>`; }).join('')}`;
  const z = ZONES[sel], ok = sel <= save.reach, seen = [...new Set(z.marks.map(m => m[3]).filter(Boolean))]; $('msee').textContent = seen.length ? `Look out for: ${seen.join(', ')}` : ''; $('mcount').textContent = `Stop ${sel + 1} of ${NZ}`; $('mname').textContent = `${z.name}, ${z.ml}`; $('mnote').textContent = ok ? z.note : `${z.note}. Run here from ${ZONES[sel - 1].name} to unlock it.`; $('mgo').disabled = !ok; label('mgo', ok ? 'Start here' : 'Not reached yet');
}
const stopAt = e => { const g = e.target.closest('.stop'); if (!g) return; sel = +g.dataset.i; drawMap(); $('msvg').querySelector('.sel').focus(); Sound.play('tap'); };
$('msvg').addEventListener('click', stopAt); $('msvg').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); stopAt(e); } });
const step = d => { sel = (sel + d + NZ) % NZ; drawMap(); Sound.play('tap'); }; $('mprev').onclick = () => step(-1); $('mnext').onclick = () => step(1);
$('mgo').onclick = () => { save.from = sel; store(); closeSheet(); toMenu(); go(); };

const on = (id, f) => { $(id).onclick = e => { Sound.start(); f(e); }; };
on('go', go); on('branks', () => open('ranks')); on('orank', () => open('ranks')); on('bshop', () => open('shop')); on('oshop', () => open('shop')); on('boost', headStart); on('prevc', () => turn(-1)); on('nextc', () => turn(1)); on('bmap', () => { sel = save.from; open('map'); }); on('bgoals', () => open('goals')); on('bhelp', () => { $('helpgo').hidden = true; open('help'); }); on('helpgo', begin); on('bpause', pause); on('resume', resume); on('quit', () => { save.coins += coins - banked; store(); toMenu(); }); on('ride', useBoard); on('pay', pay); on('again', begin); on('home', toMenu);
on('buyboard', () => { if (save.coins < 80) return; save.coins -= 80; save.boards++; store(); drawGoals(); menuUI(); Sound.play('power'); }); const flip = () => { save.mute = !save.mute; Sound.mute(save.mute); store(); menuUI(); }; on('sound', flip); on('sound2', flip);
let testing = false; const cycle = async () => { if (testing) return; testing = true; const o = ['auto', 0, 1, 2]; save.gfx = o[(o.indexOf(save.gfx) + 1) % 4]; store(); Sound.play('tap'); if (save.gfx === 'auto') { Object.keys(rungs).forEach(k => delete rungs[k]); await bench(); } else { delete rungs[save.gfx]; setQuality(save.gfx); } await fit(); testing = false; }; on('gfx', cycle); on('gfx2', cycle);
document.querySelectorAll('.close').forEach(b => b.onclick = closeSheet); document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); }); addEventListener('blur', pause);

/* ---------- every model in the game is built while loading, so a run never has to wait for one ---------- */
const everything = () => [...ZONES.flatMap((z, n) => [['tile' + n, TILES], ['gate' + n, TILES], ...[...z.L.near, ...z.L.far, ...z.R.near, ...z.R.far, ...z.marks.map(m => m[0])].map(k => [k, PROPS])]), ...Object.keys(ROAD).filter(k => k !== 'gate').map(k => [k, ROAD]), ...Object.keys(PICK).map(k => [k, PICK])];
const nap = () => new Promise(r => { let once = 0; const f = () => once++ || setTimeout(r); requestAnimationFrame(f); setTimeout(f, 60); }); // let the loading screen draw a frame
async function buildAll(tick) {
  const L = everything(); let t = performance.now(); for (let i = 0; i < L.length; i++) { const [name, l] = L[i], k = l === PICK ? 'pick ' + name : name; protos[k] || (protos[k] = l[name]()); if (l !== PICK && !protos[k].slim) { ballOf(protos[k]); slim(protos[k]); protos[k].slim = 1; } if (performance.now() - t > 13) { tick((i + 1) / L.length); await nap(); t = performance.now(); } }
  // then draw each one once, in every level of detail, far too small to see: that puts it all on the graphics card
  const all = Object.values(protos).flatMap(q => { const a = []; q.traverse(o => o.isMesh && a.push(o)); return a; });
  const plain = new THREE.MeshBasicMaterial(), dot = new THREE.WebGLRenderTarget(8, 8), room = new THREE.Scene(); // a plain colour will do: it is the shapes that need sending
  for (let n = 0; n < 3; n++) for (let i = 0; i < all.length; i += 30) { room.clear(); for (const o of all.slice(i, i + 30)) { const c = new THREE.Mesh((o.geometry.userData.lods || [o.geometry])[Math.min(n, o.geometry.userData.lods ? 2 : 0)], plain); c.frustumCulled = false; c.scale.setScalar(1e-4); c.position.set(0, 1, -4); room.add(c); } R.setRenderTarget(dot); R.render(room, cam); R.setRenderTarget(null); await nap(); }
  dot.dispose(); plain.dispose();
}

/* ---------- boot ---------- */
async function boot(old) {
  try { await Promise.race([Promise.all([document.fonts.load(`800 40px "Baloo Chettan 2"`, 'ചായക്കട'), document.fonts.load(`800 40px "Baloo Chettan 2"`, 'Kochi')]), new Promise(r => setTimeout(r, 3000))]); } catch {}
  Sound.mute(save.mute); size(); const say = window.loading || (() => {}); say('Planting coconut trees', .3); try { await loadPhotos(quality > 0 && !matchMedia('(pointer: coarse)').matches, f => say('Planting coconut trees', .3 + f * .15)); } catch (e) { console.warn('photos', e); } say('Waking up Vasu chettan', .46); try { await Promise.all([callVasu(), setHero(save.who)]); } catch {} if (!hero || !vasu) { say('Could not load the characters. Check your connection and reload.', 0); $('load').classList.add('bad'); return; } say('Building Kerala', .5); await buildAll(f => say('Building Kerala', .5 + f * .42)); toMenu(); if (old?.run) { reset(0); start = old.run.start; dist = old.run.dist; clearWorld(); spawnD = dist + 50; tileD = Math.floor(dist / TL) * TL - TL; propD = propD.map(() => dist - 10); fill(); score = old.run.score; coins = old.run.coins; banked = old.run.banked || 0; runT = old.run.t; screen('pause'); hud(true); paint(1); }
  cp.copy(aspect > 1.1 ? V.set(-.55, 1.35, 3.7) : V.set(.1, 1.4, 4.1));
  for (const t of new Set([U.tPh.value, U.tPn.value, U.tLeaf?.value, ...[...SURF, FAC, VEH, FIG].flatMap(m => [m.map, m.roughnessMap])])) if (t?.image) { R.initTexture(t); await nap(); }
  say('Tying the mundu', .95); await new Promise(r => setTimeout(r, 30)); if (save.gfx === 'auto' && !save.auto) await bench(); climb(rungs[quality] || 0); await fit(); frame(0); say('Run!', 1); await new Promise(r => setTimeout(r, 380)); $('load').classList.add('go'); setTimeout(() => $('load').remove(), 560); if (!save.name) open('ranks'); else board.sync(); requestAnimationFrame(t => { prev = t; loop(t); });
}
const hot = window.claude?.hot; hot?.snapshot?.(() => (mode === 'run' || mode === 'pause') ? { run: { start, dist, score, coins, banked, t: runT } } : {}); hot?.ready ? hot.ready(boot) : boot(hot?.data ?? {});
window.ottam = { openSheet: open,  addScore(n) { score += n; }, put(kind, x, d) { const m = take(kind, PICK); m.position.x = x; picks.push({ kind, m, x, y: 1.1, d }); }, climb, get rung() { return rung; },  protos, bench, flush() {}, get s() { return { mode, dist, score, coins, speed, objs, coinsL, picks, pl, pow, save, start }; }, move, jump, duck, grab, frame, reset, setHero, get hero() { return hero; }, get vasu() { return vasu; }, get gap() { return gap; }, trail, warp(d) { dist = d; }, crash, over, R, cam, post, setQuality, U, sun, fillL, hemi };
}
