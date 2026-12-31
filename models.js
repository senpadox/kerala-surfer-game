// 3D models for Ottam. Everything is built from simple shapes, merged into one
// geometry per model with colours stored on the vertices, so each model is one draw call.
// What each colour is made of: [roughness, metalness, light passing through, glow]
const STUFF = new Map(); const stuff = (v, ...c) => c.forEach(x => STUFF.set(x, v));
stuff([.28, .95, 0, 0], 0xf3c23a, 0xe5b23c, 0xffd94a, 0xf6d04d, 0xe9c34a, 0xf3c72e, 0xc58b2c, 0xe09a12, 0xffeb9a);
stuff([.25, .9, 0, 0], 0xc9ccd0, 0xd8dce0, 0x9aa0a6, 0xaeb4ba, 0xe8e8ee, 0x8a8f96, 0x77736a);
stuff([.5, 0, .85, 0], 0xa9673f, 0x8a5030, 0x9a5f3c, 0x8a5233);
stuff([.07, .15, 0, 0], 0x22313c, 0x8fd0e0, 0x9ad6e4, 0x35565a, 0x35607a, 0x2a4c50, 0xbfe6ee, 0x111114);
stuff([.4, 0, 0, 4.5], 0xfff2b8); stuff([.4, 0, 0, 5], 0xffe27a); stuff([.5, 0, 0, 3.4], 0xffa220); stuff([.5, 0, 0, 1.5], 0xffd98a); stuff([.5, 0, 0, 1.6], 0xff8a1f);
stuff([.45, 0, .5, 0], 0xff7a1a, 0xffc21f, 0xffb01f, 0xff7a1b, 0xe8264a, 0xe0307c);
stuff([.82, 0, 0, -1], 0x55525a); stuff([.35, 0, 0, 0], 0x1a100c, 0x1c120e, 0x17100c, 0x120c0a); stuff([.22, 0, 0, 0], 0x86c93f);
function stuffOf(col) {
  const c = Array.isArray(col) ? col[1] : col; if (STUFF.has(c)) return STUFF.get(c);
  const r = c >> 16, g = c >> 8 & 255, b = c & 255; return g > r * 1.04 && g > b * 1.3 ? [.6, 0, .8, 0] : [.78, 0, .08, 0]; // green things let light through
}

// Which photograph covers each colour: [layer, metres per repeat, how much of the photo's own colour to keep]
const SKINS = new Map(), wrap = (n, size, own, ...c) => c.forEach(x => SKINS.set(x, [PH[n], size, own ?? -1]));
wrap('asphalt', 4.2, .95, 0x55525a); wrap('soil', 3, .2, 0xb4552f, 0xb7a48a, 0x6b7a35, 0xb56a3c, 0xc98a52, 0xb8623a); wrap('sand', 3.4, .12, 0xecd196, 0xc9b28e); wrap('grass', 3, .3, 0x6fb63c, 0x59ad38, 0x7fae4a, 0x3f8f35, 0x7a9a3a, 0x7a9a45, 0x5fb03a, 0x6b8f2b);
wrap('stone', 2.6, .7, 0x8d857a, 0x746c62, 0x8f6a4b, 0x9a9288, 0xa35a3c); wrap('foliage', 2.3, .45, 0x7cc142, 0x93cf4c, 0x5fae3a, 0x3f9a3a); wrap('roof', 2.3, .8, 0xd0623a, 0xc7603a, 0xc85a36, 0xd8654a); wrap('roof', 2.3, 0, 0x3f8a6b);
wrap('plaster', 3.2, 0, 0xfff8e6, 0xf7fbef, 0x62c4b6, 0xf2b632, 0xe5674f, 0x5db7c4, 0xfff8ee, 0xd8232a, 0xb9b4a8, 0xfff6de, 0xf3d9a0); wrap('laterite', 3.4, .75, 0xb5593a, 0xc0643f, 0xd07a50, 0xa8583a);
wrap('wood', 1.7, .1, 0x6b3d22, 0x8a5128, 0x5a3620, 0x3b2416, 0x7a5230, 0xc9803f, 0xd99a4a, 0x5c2f18, 0x4a2412, 0x7a4a24, 0x7a4a2c, 0x6a4322); wrap('planks', 2, .1, 0xa9622f, 0x8a6440, 0xb98a56, 0xc58a4a, 0xb97a3f, 0xb98a46); wrap('thatch', 1.8, .4, 0xd3a55c, 0xe0ba7c);
const skinOf = col => SKINS.get(Array.isArray(col) ? col[1] : col) || [-1, 1, 0];

class Builder {
  constructor() { this.parts = []; this.base = new THREE.Matrix4(); }
  // col is one hex colour, or [bottom, top] for a vertical blend
  add(geo, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (!g.attributes.normal) g.computeVertexNormals();
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)).premultiply(this.base);
    g.applyMatrix4(m);
    const n = g.attributes.position.count, c = new Float32Array(n * 3);
    const two = Array.isArray(col), a = new THREE.Color(two ? col[0] : col), b = new THREE.Color(two ? col[1] : col), t = new THREE.Color();
    g.computeBoundingBox();
    const lo = g.boundingBox.min.y, hi = Math.max(g.boundingBox.max.y - lo, 1e-4);
    for (let i = 0; i < n; i++) { t.copy(a); if (two) t.lerp(b, (g.attributes.position.getY(i) - lo) / hi); t.toArray(c, i * 3); }
    const k = this.k && !(STUFF.get(two ? col[1] : col) || [0, 0, 0, 0])[3] && !(STUFF.has(two ? col[1] : col)) ? this.k : stuffOf(col), mt = new Float32Array(n * 4); for (let i = 0; i < n; i++) mt.set(k, i * 4);
    const sk = SKINS.has(two ? col[1] : col) ? skinOf(col) : this.skin && !STUFF.has(two ? col[1] : col) ? this.skin : [-1, 1, 0], tx = new Float32Array(n * 3); for (let i = 0; i < n; i++) tx.set(sk, i * 3);
    this.parts.push([g.attributes.position.array, g.attributes.normal.array, c, mt, tx]);
    return this;
  }
  box(w, h, d, col, x, y, z, rx, ry, rz) { return this.add(new THREE.BoxGeometry(w, h, d), col, x, y, z, rx, ry, rz); }
  cyl(rt, rb, h, col, x, y, z, rx, ry, rz, seg = 12) { return this.add(new THREE.CylinderGeometry(rt, rb, h, seg), col, x, y, z, rx, ry, rz); }
  sph(r, col, x, y, z, sx = 1, sy = 1, sz = 1, seg = 12) { return this.add(new THREE.SphereGeometry(r, seg, Math.ceil(seg * .7)), col, x, y, z, 0, 0, 0, sx, sy, sz); }
  tor(r, t, col, x, y, z, rx, ry, rz, arc = Math.PI * 2) { return this.add(new THREE.TorusGeometry(r, t, 6, 18, arc), col, x, y, z, rx, ry, rz); }
  gable(w, h, d, col, x, y, z, ry = 0) { // pitched roof
    const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2);
    return this.add(g, col, x, y, z, 0, ry, 0);
  }
  pyr(w, h, col, x, y, z, top = 0) { const g = new THREE.CylinderGeometry(top * .7071, w * .7071, h, 4).toNonIndexed(); g.computeVertexNormals(); return this.add(g, col, x, y, z, 0, Math.PI / 4, 0); }
  at(x, y, z, ry, s, fn) {
    const old = this.base;
    this.base = old.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry || 0, 0)), new THREE.Vector3(s || 1, s || 1, s || 1)));
    fn(this); this.base = old; return this;
  }
  build() {
    const g = new THREE.BufferGeometry();
    ['position', 'normal', 'color', 'aMat', 'aTex'].forEach((name, k) => {
      const a = new Float32Array(this.parts.reduce((s, p) => s + p[k].length, 0)); let o = 0;
      for (const p of this.parts) { a.set(p[k], o); o += p[k].length; }
      g.setAttribute(name, new THREE.BufferAttribute(a, k === 3 ? 4 : 3));
    });
    return g;
  }
  mesh(shadow) { const m = new THREE.Mesh(this.build(), MAT); m.castShadow = !!shadow; m.receiveShadow = true; m.frustumCulled = false; return m; }
}
const make = (fn, shadow) => { const b = new Builder(); fn(b); return b.mesh(shadow); };

/* ---------- lettering ---------- */
function signTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const FONT = '"Baloo Chettan 2", "Noto Sans Malayalam", "Malayalam MN", sans-serif';
function fitText(g, s, x, y, max, size, weight = 800) {
  do g.font = `${weight} ${size}px ${FONT}`; while (g.measureText(s).width > max && (size -= 2) > 10);
  g.fillText(s, x, y);
}
function sign(w, h, lines, bg, fg, edge) {
  const W = 512, H = Math.round(512 * h / w);
  const tex = signTex(W, H, g => {
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    if (edge) { g.strokeStyle = edge; g.lineWidth = 12; g.strokeRect(12, 12, W - 24, H - 24); }
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    const step = (H - 24) / lines.length;
    lines.forEach((s, i) => fitText(g, s, W / 2, 12 + step * (i + .54), W - 56, step * .82));
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), bendMat(new THREE.MeshLambertMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: .25 })));
  m.frustumCulled = false; return m;
}
const group = (...m) => { const g = new THREE.Group(); m.forEach(x => g.add(x)); return g; };
const put3 = (m, x, y, z, ry = 0) => { m.position.set(x, y, z); m.rotation.y = ry; return m; };

/* ---------- plants ---------- */
function frond(len, wid, droop, up, zig = true) {
  const p = [], n = 9, L = [], C = [], R = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = t * len, y = up * t - droop * t * t, w = wid * Math.sin(Math.PI * Math.min(1, .12 + t * .88)) * (zig && i % 2 ? .62 : 1);
    C.push([x, y, 0]); L.push([x + w * .35, y - w * .45, w]); R.push([x + w * .35, y - w * .45, -w]);
  }
  for (let i = 0; i < n; i++) p.push(...C[i], ...L[i], ...L[i + 1], ...C[i], ...L[i + 1], ...C[i + 1], ...C[i], ...R[i + 1], ...R[i], ...C[i], ...C[i + 1], ...R[i + 1]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g;
}
// where each cut-out sits in the leaf photo sheet: x, y, width, height
const CELL = Object.fromEntries(Object.entries({ frond: [0, 0, 320, 1024], dead: [320, 0, 256, 1024], banana: [576, 0, 256, 1024], ash: [832, 0, 512, 512], gulmohar: [1344, 0, 512, 512], mango: [832, 512, 512, 512], bloom: [1862, 6, 180, 180], grass: [1346, 514, 380, 252], dry: [1346, 770, 380, 252], hedge: [1732, 516, 312, 504] }).map(([k, [x, y, w, h]]) => [k, [x / 2048, y / 1024, w / 2048, h / 1024]]));
const seeded = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
class Leaves {
  constructor(seed = 1) { this.p = []; this.n = []; this.u = []; this.c = []; this.s = []; this.i = []; this.r = seeded(seed); }
  vert(p, n, u, v, c, sway) { this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.u.push(u, v); this.c.push(...c); this.s.push(sway); return this.p.length / 3 - 1; }
  // a leaf that arches from base to tip, folded along its midrib like a real frond
  arch(o, az, e0, droop, len, wid, cell, { fold = .45, seg = 8, tint = [1, 1, 1], sway = 1, twist = 0 } = {}) {
    const [cx, cy, cw, ch] = CELL[cell], p = o.clone(), side = new THREE.Vector3(-Math.sin(az), 0, Math.cos(az)), d = new THREE.Vector3(), up = new THREE.Vector3(), a = new THREE.Vector3(), n = new THREE.Vector3(); let prev = null;
    for (let k = 0; k <= seg; k++) {
      const t = k / seg, e = e0 - droop * t * (0.55 + .45 * t); d.set(Math.cos(az) * Math.cos(e), Math.sin(e), Math.sin(az) * Math.cos(e)); up.crossVectors(side, d).normalize(); if (up.y < 0 && Math.abs(e) < 1.4) up.negate(); const f = fold + .35 * t, sd = side.clone().applyAxisAngle(d, twist * t), row = [];
      for (const s of [-1, 0, 1]) { a.copy(p); if (s) a.addScaledVector(sd, s * wid * Math.cos(f)).addScaledVector(up, -wid * Math.sin(f)); n.copy(up).addScaledVector(sd, s * .45).normalize(); const sh = .72 + .28 * Math.min(1, t * 2.2); row.push(this.vert(a, n, cx + cw * (.5 + s * .495), cy + ch * (1 - t * .995), tint.map(x => x * sh), sway * t * t)); }
      if (prev) for (const q of [0, 1]) this.i.push(prev[q], prev[q + 1], row[q + 1], prev[q], row[q + 1], row[q]); prev = row; p.addScaledVector(d, len / seg);
    }
  }
  // a flat spray of leaves; its shading comes from the whole crown so the tree reads as one soft shape
  card(c, w, h, yaw, pitch, cell, tint, centre, sway = .6, roll = 0, base = false) {
    const [cx, cy, cw, ch] = CELL[cell], q = new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, roll, 'YXZ')), a = new THREE.Vector3(), n = new THREE.Vector3(), v = [];
    for (const [x, y] of [[-.5, base ? 0 : -.5], [.5, base ? 0 : -.5], [.5, base ? 1 : .5], [-.5, base ? 1 : .5]]) { a.set(x * w, y * h, 0).applyQuaternion(q).add(c); if (centre) n.copy(a).sub(centre).normalize(); else n.set(0, 1, 0); const top = y > .2; v.push(this.vert(a, n, cx + cw * (x + .5), cy + ch * (top ? 0 : 1), tint, top ? sway : base ? 0 : sway * .5)); }
    this.i.push(v[0], v[1], v[2], v[0], v[2], v[3]);
  }
  mesh() {
    const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.Float32BufferAttribute(a, n); g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('uv', f(this.u, 2)); g.setAttribute('color', f(this.c, 3)); g.setAttribute('aSway', f(this.s, 1)); g.setIndex(this.i);
    const m = new THREE.Mesh(g, LEAF); m.frustumCulled = false; m.receiveShadow = true; m.leafy = true; return m;
  }
}
const TAU = Math.PI * 2, V3 = (x, y, z) => new THREE.Vector3(x, y, z);
function limb(b, a, z, r0, r1, skin, col = 0xffffff, seg = 9) { // a tapering branch between two points
  const d = z.clone().sub(a), g = new THREE.CylinderGeometry(r1, r0, d.length(), seg, 1, true); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize())); b.skin = skin; b.add(g, col, (a.x + z.x) / 2, (a.y + z.y) / 2, (a.z + z.z) / 2); b.skin = null;
}
// Coconut palm: ringed trunk that leans and swells at the foot, ~26 arching fronds, dead skirts and nuts
function palmInto(b, L, h, lean, dir = 0, at = V3(0, 0, 0)) {
  const R = L.r, n = 13, pts = [], bow = (R() - .5) * .5; for (let i = 0; i <= n; i++) { const t = i / n, x = lean * Math.pow(t, 1.7) + bow * Math.sin(t * 3); pts.push(V3(Math.cos(dir) * x, h * t, Math.sin(dir) * x).add(at)); }
  for (let i = 0; i < n; i++) { const w = t => .125 + .05 * (1 - t) + .16 * Math.pow(1 - t, 7); limb(b, pts[i], pts[i + 1].clone().lerp(pts[i], -.02), w(i / n), w((i + 1) / n), [PH.palmbark, 1.25, -1], 0xffffff, 11); }
  const top = pts[n], tan = pts[n].clone().sub(pts[n - 1]).normalize(), N = 31; b.skin = [PH.thatch, 1.2, -1]; b.sph(.2, 0xbfa070, top.x, top.y - .02, top.z, 1, 1.9, 1, 10); b.skin = null;
  for (let i = 0; i < N; i++) {
    const a = i / N, az = i * 2.39996 + R() * .35, old = Math.pow(a, .85), e0 = 1.36 - 1.55 * old + (R() - .5) * .16, len = (3.3 + 1.15 * Math.sin(Math.min(1, a * 1.7) * 1.57)) * (.92 + .16 * R()), y = .28 - .5 * a, br = .56 + .24 * R(), yel = old * old * .4;
    L.arch(top.clone().addScaledVector(tan, y).add(V3(Math.cos(az) * .12, 0, Math.sin(az) * .12)), az, e0, .75 + .95 * old + R() * .35, len, .66 + .1 * R(), 'frond', { fold: .30 + .5 * old, tint: [br * (1 + yel), br * (1 + yel * .1), br * (1 - yel)], sway: 1.5, twist: (R() - .5) * 1.1, seg: 9 });
  }
  for (let i = 0; i < 3; i++) L.arch(top.clone().add(V3(0, -.35, 0)), R() * TAU, -.75 - R() * .4, .55, 2.5 + R() * .6, .42, 'dead', { fold: .9, sway: .7, tint: [.95, .9, .85], seg: 6 });
  for (let k = 0; k < 3; k++) { const a = k * 2.2 + R(), c = V3(Math.cos(a) * .3, -.42, Math.sin(a) * .3).add(top); for (let i = 0; i < 6; i++) b.sph(.135 + R() * .025, (k + i) % 4 ? [0x5d7a22, 0x9ab53a] : [0xa8661e, 0xd99a3a], c.x + (R() - .5) * .3, c.y - R() * .3, c.z + (R() - .5) * .3, 1, 1.18, 1, 9); }
}
function bananaInto(b, L, s, at = V3(0, 0, 0), fruit = true) {
  const R = L.r; b.skin = [PH.palmbark, .9, 0]; b.cyl(.09 * s, .15 * s, 1.7 * s, [0x4c4a28, 0x7f9248], at.x, at.y + .85 * s, at.z, 0, 0, 0, 10); b.skin = null; const top = at.clone().add(V3(0, 1.62 * s, 0));
  for (let i = 0; i < 9; i++) { const br = .60 + .28 * R(); L.arch(top, i * 2.39996 + R() * .4, 1.42 - i * .115, .9 + i * .12 + R() * .3, (1.95 + R() * .5) * s, .34 * s, 'banana', { fold: .16, tint: [br, br, br * .85], sway: 1.1, twist: (R() - .5) * 1.2, seg: 9 }); }
  if (!fruit) return; const a = R() * TAU, dx = Math.cos(a), dz = Math.sin(a); limb(b, top, top.clone().add(V3(dx * .42 * s, -.12 * s, dz * .42 * s)), .04 * s, .03 * s, [PH.palmbark, .6, 0], 0x8a9a4a, 7);
  for (let i = 0; i < 26; i++) { const q = i * 2.4, y = -.2 - i * .021; b.sph(.045 * s, [0x7f9a2c, 0xc3c84a], at.x + (dx * .45 + Math.cos(q) * .12) * s, top.y + y * s, at.z + (dz * .45 + Math.sin(q) * .12) * s, .8, 2, .8, 6); } b.sph(.085 * s, [0x4a1230, 0x8a2450], at.x + dx * .45 * s, top.y - .95 * s, at.z + dz * .45 * s, .85, 1.6, .85, 9);
}
// Broadleaf tree: a branching skeleton with real leaf sprays at the twig ends
function treeInto(b, L, { h = 8, spread = 3.4, crown = .55, cell = 'ash', bark = 'bark', tint = [1, 1, 1], r = .26, cards = 210, size = 1.7 } = {}) {
  const R = L.r, tips = [], c0 = V3(0, h * (1 - crown * .45), 0), skin = [PH[bark], 1.6, -1];
  const grow = (a, dir, len, rad, lvl) => { let p = a, d = dir.clone(); const n = lvl ? 2 : 3; for (let i = 0; i < n; i++) { const q = p.clone().addScaledVector(d, len / n); limb(b, p, q, rad * (1 - i / n * .35), rad * (1 - (i + 1) / n * .35), skin, 0xffffff, lvl ? 6 : 10); p = q; d.add(V3((R() - .5) * .35, .1, (R() - .5) * .35)).normalize(); if (lvl > 1) tips.push(p.clone()); }
    if (lvl < 3) { const k = lvl ? 3 : 5; for (let i = 0; i < k; i++) { const az = i / k * TAU + R(), e = lvl ? .35 + R() * .5 : .45 + R() * .5; grow(p.clone().lerp(a, R() * .35), V3(Math.cos(az) * Math.cos(e), Math.sin(e), Math.sin(az) * Math.cos(e)).addScaledVector(d, .35).normalize(), len * (lvl ? .62 : spread / h * 1.05), rad * .52, lvl + 1); } } else tips.push(p.clone()); };
  grow(V3(0, 0, 0), V3((R() - .5) * .12, 1, (R() - .5) * .12).normalize(), h * (1 - crown), r, 0);
  for (let i = 0; i < cards; i++) { const t = tips[R() * tips.length | 0], c = t.clone().add(V3((R() - .5) * 1.5, (R() - .3) * 1.1, (R() - .5) * 1.5)), out = c.clone().sub(c0), dk = .55 + .5 * Math.min(1, out.length() / spread) + (R() - .5) * .22, s = size * (.75 + R() * .5); L.card(c, s, s, R() * TAU, (R() - .5) * 1.4, cell, tint.map(x => x * dk), c0, .9, (R() - .5) * 2.4); }
}
function bushInto(b, L, x, z, s, flower = 0xd81e3a, tint = [1, 1, 1]) {
  const R = L.r, c = V3(x, .1 * s, z); b.sph(.5 * s, [0x1f4a1a, 0x5fae3a], x, .30 * s, z, 1.15, .85, 1, 9);
  for (let i = 0; i < 34; i++) { const a = R() * TAU, e = R() * 1.35, d = V3(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)), p = c.clone().addScaledVector(d, .62 * s), k = .62 + .45 * R(); L.card(p, .62 * s, .92 * s, a + R(), (R() - .5) * .9, 'hedge', tint.map(v => v * k), c, .35, (R() - .5) * 1.5); if (flower && i % 3 === 0) { const f = new THREE.Color(flower); L.card(V3(x + d.x * .92 * s, .1 * s + d.y * .92 * s, z + d.z * .92 * s), .19, .19, a > 3.14 ? 0 : a, -e * .6, 'bloom', [f.r * 1.1 + .1, f.g + .12, f.b + .1], null, .3, R() * 6); } }
}
const plant = (seed, fn) => { const b = new Builder(), L = new Leaves(seed); fn(b, L); const g = new THREE.Group(); if (b.parts.length) g.add(b.mesh()); g.add(L.mesh()); return g; };

/* ---------- people and animals for the roadside ---------- */
const FIG = surface('HUMAN'); Object.assign(FIG, { vertexColors: false, roughness: .8, metalness: 0, map: texPix });
{ const im = new Image(); im.onload = () => { const t = new THREE.Texture(im); t.flipY = false; t.anisotropy = 4; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; FIG.map = t; FIG.needsUpdate = true; }; im.src = FIGURES.map; }
const un64 = (T, s) => { const b = Uint8Array.from(atob(s), c => c.charCodeAt(0)); return new T(b.buffer); };
// everyone in one place becomes a single mesh: [who, x, y, z, turn, size]
function folk(...list) {
  const P = [], N = [], U = [], I = [], S = []; let o = 0; const v = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
  for (const [who, x, y, z, ry = 0, s = 1] of list) { const f = FIGURES.people[who], p = un64(Int16Array, f.pos), n = un64(Int8Array, f.nrm), u = un64(Uint16Array, f.uv), c = p.length / 3; for (let i = 0; i < c; i++) { v.set(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]).multiplyScalar(s * 1.08 / 10000).applyAxisAngle(Y, ry); P.push(v.x + x, v.y + y, v.z + z); v.set(n[i * 3], n[i * 3 + 1], n[i * 3 + 2]).normalize().applyAxisAngle(Y, ry); N.push(v.x, v.y, v.z); U.push(u[i * 2] / 65535, u[i * 2 + 1] / 65535); S.push(.4); } for (const q of un64(Uint16Array, f.idx)) I.push(q + o); o += c; }
  const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.Float32BufferAttribute(a, n); g.setAttribute('position', f(P, 3)); g.setAttribute('normal', f(N, 3)); g.setAttribute('uv', f(U, 2)); g.setAttribute('aSkin', f(S, 1)); g.setIndex(I); const m = new THREE.Mesh(g, FIG); m.frustumCulled = false; m.receiveShadow = true; return m;
}
function beast(b, who, col, x = 0, y = 0, z = 0) { const f = FIGURES.beasts[who], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(Float32Array.from(un64(Int16Array, f.pos), v => v / 8000), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Float32Array.from(un64(Int8Array, f.nrm), v => v / 127), 3)); g.setIndex(Array.from(un64(Uint16Array, f.idx))); b.add(g, col, x, y, z); }
function umbrella(b, x, y, z, col, r = .95) { // muthukuda, the pooram umbrella
  b.cyl(.03, .03, 1.7, 0xe9c34a, x, y - .8, z, 0, 0, 0, 5);
  b.add(new THREE.SphereGeometry(r, 14, 5, 0, Math.PI * 2, 0, Math.PI / 2), col, x, y - .1, z, 0, 0, 0, 1, .62, 1);
  b.cyl(r * 1.0, r * .98, .16, 0xf6d04d, x, y - .16, z, 0, 0, 0, 14).sph(.1, 0xf6d04d, x, y + r * .62, z, 1, 1.6, 1, 6);
}
function elephant(b, fancy) {
  b.skin = [PH.hide, 2.5, 0]; beast(b, 'elephant', [0x4a4544, 0x7a7270]); b.skin = null;
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) { const p = V3(s * .24, 1.98, 1.78).add(V3(s * .035 * i, -.10 * i + .018 * i * i, .155 * i)), q = V3(s * .24, 1.98, 1.78).add(V3(s * .035 * (i + 1), -.10 * (i + 1) + .018 * (i + 1) ** 2, .155 * (i + 1))); limb(b, p, q, .062 - i * .011, .051 - i * .011, null, 0xf6ecd2, 10); }
    b.sph(.042, 0x140d0a, s * .40, 2.50, 1.545, .7, 1, 1, 8).sph(.012, 0xffffff, s * .425, 2.515, 1.57, 1, 1, 1, 5);
    for (const z of [.70, -1.02]) for (let i = -1; i < 2; i++) b.sph(.055, 0xcdbfa6, s * .47 + i * .12, .06, z + .28 - Math.abs(i) * .05, 1, .8, .45, 7);
  }
  if (!fancy) return;
  // nettipattam: a gold shield that follows the brow down on to the trunk, studded in rows
  const prof = [[3.16, 1.36], [2.95, 1.60], [2.62, 1.80], [2.36, 1.95], [2.1, 2.12], [1.72, 2.19]], zAt = y => { for (let i = 1; i < prof.length; i++) if (y >= prof[i][0]) { const k = (prof[i - 1][0] - y) / (prof[i - 1][0] - prof[i][0]); return prof[i - 1][1] + (prof[i][1] - prof[i - 1][1]) * k; } return prof[5][1]; }, wAt = t => (t < .3 ? .40 + .08 * Math.sin(t / .3 * 1.57) : .48 * Math.pow(1 - (t - .3) / .7, .75)) + .05, pos = [], idx = [], R = 18, C = 12;
  for (let i = 0; i <= R; i++) for (let k = 0; k <= C; k++) { const t = i / R, y = 3.14 - t * 1.38, x = (k / C * 2 - 1) * wAt(t); pos.push(x, y - x * x * .15, zAt(y) + .05 - x * x * 1.05); if (i < R && k < C) { const a = i * (C + 1) + k; idx.push(a, a + C + 1, a + 1, a + 1, a + C + 1, a + C + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); b.add(g, 0xe5b23c);
  for (let i = 0; i < 10; i++) { const t = (i + .5) / 10, y = 3.14 - t * 1.38, w = wAt(t), n = Math.max(1, Math.round(w / .085)); for (let k = -n; k <= n; k++) { const x = k / n * w * .93, edge = Math.abs(k) === n; b.sph(edge ? .036 : i % 3 === 1 ? .040 : .032, edge ? 0xc2181f : i % 3 === 1 && k % 2 ? 0x1f8f58 : 0xffd94a, x, y - x * x * .15, zAt(y) + .065 - x * x * 1.05, 1, 1, .6, 4); } }
  for (const [y, s] of [[2.78, .13], [2.42, .095]]) b.sph(s, 0xffd94a, 0, y, zAt(y) + .05, 1, 1, .55, 14).sph(s * .42, 0xc2181f, 0, y, zAt(y) + .05 + s * .5, 1, 1, .6, 9);
  for (let i = 0; i < 9; i++) b.sph(.035, 0xffd94a, (i - 4) * .055, 1.74 - Math.abs(i - 4) * -.02, 2.24, .8, 1.7, .8, 6);
  b.skin = [PH.thatch, .7, 0]; b.add(new THREE.SphereGeometry(1, 26, 12, 0, Math.PI * 2, 0, 1.5), [0x8a1018, 0xd3202a], 0, 2.03, -.28, 0, 0, 0, .885, .925, 1.02); b.skin = null; for (let i = 0; i < 30; i++) { const a = i / 30 * TAU; b.sph(.055, i % 2 ? 0xffd94a : 0xffc21f, Math.cos(a) * .89, 2.08, -.28 + Math.sin(a) * 1.025, 1, 1.3, 1, 5); }
  for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; b.sph(.055, 0xe5b23c, Math.sin(a) * .56, 2.36 + Math.cos(a) * .62 - .1, .98 + Math.cos(a) * -.12, 1, 1, 1, 7); }
}

/* ---------- roadside ---------- */
const TILE = [0x9c3a22, 0xd0623a], WALL = [0xd9cfb8, 0xfff8e6], WOOD = 0x6b3d22;
function windowRow(b, xs, y, z, w, h, col, frame) { xs.forEach(x => b.box(w + .16, h + .16, .06, frame, x, y, z).box(w, h, .1, col, x, y, z)); }

const PROPS = {
  palm1: () => plant(11, (b, L) => palmInto(b, L, 8.2, 1.6)), palm2: () => plant(22, (b, L) => palmInto(b, L, 10.4, -1.9)), palm3: () => plant(33, (b, L) => palmInto(b, L, 6.3, 1.1)), palm4: () => plant(44, (b, L) => palmInto(b, L, 9.2, 3)),
  palmPair: () => plant(55, (b, L) => { palmInto(b, L, 9.6, 1.9, .4); palmInto(b, L, 7.6, 1.7, 2.6, V3(1.7, 0, 1.3)); }),
  banana: () => plant(66, (b, L) => { bananaInto(b, L, 1.35); bananaInto(b, L, 1.05, V3(1.3, 0, .9)); bananaInto(b, L, .7, V3(-.8, 0, 1), false); }),
  bush: () => plant(77, (b, L) => { bushInto(b, L, 0, 0, 1.25); bushInto(b, L, 1.25, .7, .9, 0xffb400); bushInto(b, L, -1, .5, .75, 0xffffff); }),
  mango: () => plant(88, (b, L) => treeInto(b, L, { h: 7.6, spread: 3.6, cards: 300, size: 1.75, cell: 'mango', tint: [.80, .88, .72] })), rain: () => plant(99, (b, L) => treeInto(b, L, { h: 9.5, spread: 5.2, crown: .5, cards: 360, size: 2.1, r: .36, cell: 'gulmohar', tint: [.50, .60, .42] })),
  pole: () => make(b => { b.cyl(.09, .13, 7, 0xb9b4a8, 0, 3.5, 0, 0, 0, 0, 7).box(1.7, .1, .1, 0x77736a, 0, 6.5, 0).box(1.2, .1, .1, 0x77736a, 0, 6, 0); for (const x of [-.75, 0, .75]) b.cyl(.05, .07, .2, 0xffffff, x, 6.64, 0, 0, 0, 0, 6).box(.03, .03, 26, 0x2b2b2b, x, 6.7, 0); }),
  chaya: () => { // the tea shop
    const g = make(b => {
      b.box(5, .3, 3.4, 0xa35a3c, 0, .15, 0).box(5, 2.6, .15, [0x2f8d86, 0x62c4b6], 0, 1.5, -1.6).box(.15, 2.6, 3.2, [0x2f8d86, 0x62c4b6], -2.45, 1.5, 0).box(.15, 2.6, 3.2, [0x2f8d86, 0x62c4b6], 2.45, 1.5, 0);
      b.gable(6, 1.5, 4.4, TILE, 0, 2.75, 0, Math.PI / 2);
      b.box(3.1, 1, .7, [0x7c431f, 0xa9622f], -.7, .8, 1.1).box(3.3, .1, .9, 0xf2d9a0, -.7, 1.34, 1.1);
      b.cyl(.24, .24, .5, 0xd8dce0, -1.7, 1.65, 1).cyl(.27, .27, .06, 0x9aa0a6, -1.7, 1.92, 1).cyl(.03, .03, .2, 0xc58b2c, -1.7, 1.55, 1.28, 1.57);
      for (let i = 0; i < 5; i++) b.cyl(.07, .05, .17, 0xb5672c, -.9 + i * .22, 1.47, 1.25, 0, 0, 0, 7).cyl(.071, .068, .05, 0xf3d6a8, -.9 + i * .22, 1.56, 1.25, 0, 0, 0, 7);
      for (let i = 0; i < 3; i++) b.cyl(.16, .16, .34, 0xbfe6ee, .28 + i * .36, 1.56, .95, 0, 0, 0, 9).sph(.13, [0xe8a13a, 0xc96f22, 0xf3cf52][i], .28 + i * .36, 1.52, .95).cyl(.17, .17, .06, 0xd3202a, .28 + i * .36, 1.75, .95, 0, 0, 0, 9);
      for (let k = 0; k < 3; k++) for (let i = 0; i < 14; i++) { const a = i * 1.3, y = 2.65 - i * .06; b.sph(.09, k == 1 ? 0xc6402f : 0xf6c62a, 1.1 + k * .5 + Math.cos(a) * .14, y, 1.75 + Math.sin(a) * .14, .7, 1.5, .7, 5); }
      b.box(1.7, .08, .4, 0x8a5128, 1.4, .55, 2.5).box(.1, .5, .35, 0x6b3d22, .7, .28, 2.5).box(.1, .5, .35, 0x6b3d22, 2.1, .28, 2.5);
    });
    return group(g, put3(sign(3.6, .85, ['ചായക്കട'], '#c8141b', '#ffe04a', '#ffe04a'), 0, 2.72, 3.08));
  },
  house: () => make(b => { // nalukettu house with a tiled roof
    b.box(6.4, .5, 5.4, 0xa8583a, 0, .25, 0).box(5, 2.6, 4, WALL, 0, 1.8, -.3);
    b.gable(6.4, 1.7, 7, TILE, 0, 3, 0, Math.PI / 2).gable(2.4, 1.3, 3, TILE, 0, 3.1, 2, 0);
    for (const x of [-2.6, -1, 1, 2.6]) b.cyl(.1, .13, 2.5, WOOD, x, 1.75, 2.3, 0, 0, 0, 8);
    b.box(1, 2, .1, WOOD, 0, 1.5, 1.75).box(.45, 1.8, .14, 0x8a5128, 0, 1.5, 1.76); windowRow(b, [-1.7, 1.7], 1.9, 1.74, .8, .9, 0x2a4c50, WOOD);
    b.box(6.6, .12, 1.4, [0xb44b2c, 0xc85a36], 0, 2.95, 2.5, .22);
    b.cyl(.3, .24, .5, 0xb05a36, 1.4, .75, 2.5).sph(.35, 0x3f9a3a, 1.4, 1.2, 2.5, 1, 1.1, 1, 8);
  }),
  light: () => make(b => { // Kovalam's red and white lighthouse
    b.sph(6, [0x6b4a36, 0x8f6a4b], 0, -.8, 0, 1.2, .6, 1, 10);
    for (let i = 0; i < 7; i++) b.cyl(1.25 - i * .09, 1.34 - i * .09, 2, i % 2 ? 0xfff8ee : 0xd8232a, 0, 3.4 + i * 2, 0, 0, 0, 0, 16);
    b.cyl(1.2, 1, .3, 0xfff8ee, 0, 16.6, 0).cyl(.55, .55, 1.3, 0xffe27a, 0, 17.4, 0).add(new THREE.SphereGeometry(.75, 12, 6, 0, 6.3, 0, 1.6), 0xd8232a, 0, 18, 0);
  }),
  parasol: () => make(b => {
    for (const [x, z, c] of [[0, 0, 0xffc21f], [2.4, 2.2, 0xef3e4a]]) { b.cyl(.05, .05, 2.3, 0xffffff, x, 1.1, z, 0, 0, 0, 6); for (let i = 0; i < 8; i++) b.add(new THREE.ConeGeometry(1.5, .65, 2, 1, true, i * Math.PI / 4, Math.PI / 4), i % 2 ? c : 0xffffff, x, 2.4, z); b.box(.7, .1, 1.7, 0x1e88a8, x + 1, .4, z, -.12).box(.7, .1, .8, 0x1e88a8, x + 1, .7, z - 1, .8); }
  }),
  boat: () => make(b => { // beached fishing boat
    b.sph(1, [0x0f6f9e, 0x24a3cc], 0, .6, 0, .75, .6, 2.9, 12).box(1.2, .06, 4.4, 0xf0dcae, 0, 1.0, 0).box(1.4, .1, .3, WOOD, 0, 1.06, .8).box(1.4, .1, .3, WOOD, 0, 1.06, -.9).sph(.3, 0xffcf3a, 0, 1.15, 2.5, .6, 1.6, .6).tor(.5, .1, 0xef6a3a, 0, 1.2, -.1, 1.57);
  }),
  houseboat: () => group(folk(['fisher', .3, .72, 5.2, .5]), make(b => { // kettuvallam
    b.sph(1, [0x2c1a10, 0x5a3620], 0, .1, 0, 1.9, .85, 7, 14).box(3, .15, 10, 0xb98a56, 0, .72, 0);
    for (const [z, l, r] of [[-1.2, 6, 1.75], [3.2, 2.6, 1.35]]) {
      b.box(r * 1.75, 1.25, l * .92, [0xb98a56, 0xe0ba7c], 0, 1.4, z);
      b.add(new THREE.CylinderGeometry(r, r, l, 14, 1, false, -Math.PI / 2, Math.PI), [0x8d6233, 0xd3a55c], 0, 1.9, z, -Math.PI / 2, 0, 0, 1, 1, .85);
      for (let i = 0; i < l; i++) b.add(new THREE.TorusGeometry(r, .06, 5, 12, Math.PI), 0x6f4a24, 0, 1.9, z - l / 2 + .5 + i, 0, 0, 0, 1, .85, 1);
    }
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) b.box(.08, .75, .8, 0x35565a, s * 1.55, 1.55, -3.4 + i * 1.45);
    b.cyl(.04, .04, 5, 0x8a6a3a, .62, 2.2, 5.5, .25, 0, .1, 5);
  })),
  snakeboat: () => group(folk(...[0, 1, 2, 3, 4, 5, 6].map(i => ['mahout', i % 2 ? .25 : -.25, .02, -5 + i * 1.7, 0])), make(b => { // chundan vallam with its rowers
    b.sph(1, [0x1b110c, 0x3b2416], 0, .15, 0, .75, .5, 9, 12);
    for (let i = 0; i < 6; i++) b.box(.34, .32, 1, [0x3b2416, 0x6a4322], 0, .5 + i * i * .13, -7.6 - i * .72, .12 + i * .12);
    b.sph(.3, 0xf3c72e, 0, 4.1, -11.7, .8, 1.2, .8); umbrella(b, 0, 4.4, -7.4, 0xd3202a, .8);
    for (let i = 0; i < 7; i++) { const s = i % 2 ? 1 : -1; b.cyl(.025, .04, 2, 0xc79352, s * .95, .75, -4.6 + i * 1.7, .3, 0, s * .8, 6).sph(.12, 0xc79352, s * 1.62, .12, -4.4 + i * 1.7, .5, 1.6, .2, 8); }
  })),
  paddy: () => plant(133, (b, L) => { b.box(9, .3, 9, 0x6b8f2b, 0, -.05, 0); const R = L.r; for (let i = 0; i < 230; i++) { const k = .85 + R() * .5; L.card(V3(-4.4 + (i % 20) * .46 + R() * .2, .08, -4.4 + (i / 20 | 0) * .78 + R() * .25), .75, .72, R() * TAU, 0, 'grass', [k * 1.05, k * 1.15, k * .7], null, .5, 0, true); } }),
  colony: () => PROPS._colony(0xf2b632, 0x2d7d6b), colony2: () => PROPS._colony(0xe5674f, 0x274b7a), colony3: () => PROPS._colony(0x5db7c4, 0x8a2f3c),
  _colony: (c, sh) => make(b => { // Fort Kochi street house
    const col = [new THREE.Color(c).multiplyScalar(.75).getHex(), c];
    b.box(6, 5.4, 6, col, 0, 2.7, 0).gable(6.8, 1.9, 6.8, TILE, 0, 5.4, 0, Math.PI / 2).box(6.3, .2, 6.3, 0xffffff, 0, 5.35, 0).box(6.2, .16, 6.2, 0xffffff, 0, 2.8, 0);
    for (const z of [3.02]) { windowRow(b, [-1.9, 0, 1.9], 4.1, z, .9, 1.4, sh, 0xffffff); windowRow(b, [-1.9, 1.9], 1.5, z, .95, 1.5, sh, 0xffffff); b.box(1.3, 2.3, .1, 0xffffff, 0, 1.15, z).box(1.05, 2.1, .14, WOOD, 0, 1.05, z); }
    for (const s of [-1, 1]) for (const z of [-1.8, 0, 1.8]) for (const y of [1.5, 4.1]) b.box(.08, 1.6, 1.05, 0xffffff, s * 3.01, y, z).box(.12, 1.4, .85, sh, s * 3.01, y, z);
    b.box(4.6, .12, 1, 0xffffff, 0, 3, 3.5); for (let i = 0; i < 12; i++) b.box(.07, .7, .07, 0xffffff, -2.2 + i * .4, 3.35, 3.95); b.box(4.6, .1, .1, WOOD, 0, 3.72, 3.95);
    b.sph(.35, 0xe0307c, -1.8, 3.3, 3.9, 1.6, 1, .8, 8).sph(.35, 0xe0307c, 1.2, 3.2, 4, 1.4, .8, .8, 8);
  }),
  net: () => group(folk(['fisher', 1, .92, .3, 1.2], ['man', .2, .92, -.7, 2.2]), make(b => { // Chinese fishing net
    const w = 0x7a5230, r = 0xf3ead2;
    b.box(4, .25, 3, 0x8a6440, 0, .8, 0); for (const [x, z] of [[-1.7, -1.2], [1.7, -1.2], [-1.7, 1.2], [1.7, 1.2]]) b.cyl(.12, .12, 3, w, x, -.4, z, 0, 0, 0, 6);
    b.cyl(.12, .16, 9, w, -1.9, 4.2, -1, 0, 0, .55, 6).cyl(.12, .16, 9, w, -1.9, 4.2, 1, 0, 0, .55, 6);
    const ax = -4.4, ay = 8;
    for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { let p = [ax, ay, 0]; for (let i = 1; i <= 5; i++) { const t = i / 5, q = [ax + sx * 3.4 * t, ay - 3.6 * t * t, sz * 3.4 * t], d = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]), L = d.length(); const m = new THREE.CylinderGeometry(.07, .07, L, 5); m.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); b.add(m, w, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); p = q; } }
    const sag = (u, v) => 4.4 - 1.7 * (1 - u * u) * (1 - v * v);
    for (let i = -4; i <= 4; i++) for (let k = -4; k < 4; k++) { const u = i / 4, v0 = k / 4, v1 = (k + 1) / 4, y0 = sag(u, v0), y1 = sag(u, v1), l = Math.hypot(.85, y1 - y0), a = Math.atan2(y1 - y0, .85); b.box(.03, .03, l, r, ax + u * 3.4, (y0 + y1) / 2, (v0 + v1) * 1.7, -a); b.box(l, .03, .03, r, ax + (v0 + v1) * 1.7, (y0 + y1) / 2, u * 3.4, 0, 0, a); }
    for (let i = 0; i < 3; i++) b.sph(.35, 0x77706a, 2.2 + i * .5, 1.6 - i * .2, 0, 1, 1, 1, 7);
  })),
  church: () => make(b => {
    const c = [0xe4dcc8, 0xffffff]; b.skin = [PH.plaster, 3.2, 0];
    b.box(6, 6, 9, c, 0, 3, -4).gable(6.6, 2.4, 9.4, TILE, 0, 6, -4).box(4, 9, .8, c, 0, 4.5, .6).gable(4, 1.6, .8, 0xfff6de, 0, 9, .6);
    for (const s of [-1, 1]) { b.box(1.8, 10, 1.8, c, s * 2.9, 5, .4).pyr(1.9, 3, [0xb03a2a, 0xd8654a], s * 2.9, 11.5, .4).box(.1, 1, .1, 0xf3c72e, s * 2.9, 13.4, .4).box(.5, .1, .1, 0xf3c72e, s * 2.9, 13.6, .4); windowRow(b, [s * 2.9], 7.6, 1.32, .7, 1.4, 0x35607a, 0xe8b93a); }
    b.cyl(.9, .9, .12, 0x35607a, 0, 6.6, 1.02, 1.57).tor(.92, .09, 0xe8b93a, 0, 6.6, 1.06).box(1.5, 2.8, .1, WOOD, 0, 1.4, 1.02);
  }),
  tea: () => folk(['picker', -.6, 0, 0, .3], ['picker2', 1.3, .05, 1.3, 2.3]),
  silver: () => plant(111, (b, L) => treeInto(b, L, { h: 10.5, spread: 1.9, crown: .62, cards: 260, size: 1.5, r: .19, tint: [.78, .92, .8] })),
  cottage: () => make(b => { b.box(5, 2.6, 4, [0xc9d3c2, 0xf7fbef], 0, 1.3, 0).gable(5, 2.6, 6, [0x2c5a49, 0x3f8a6b], 0, 2.6, 0, Math.PI / 2).box(.8, 2.2, .8, 0x9a5a42, 1.5, 4.6, -.5); windowRow(b, [-1.4, 1.4], 1.5, 2.02, .9, 1, 0xffd98a, 0x7a4a2c); b.box(.9, 1.9, .1, 0x7a4a2c, 0, .95, 2.02); }),
  pooram: () => group(folk(...[0, 1].flatMap(i => [['mahout', 0, 2.36, .15 - i * 4.3, 0, .95], ['devotee', 0, 2.86, -.62 - i * 4.3, 0, .9], ['man', 1.35, 0, 1.2 - i * 4.3, .4]])), make(b => { // elephants with umbrellas
    for (let i = 0; i < 2; i++) b.at(0, 0, i * -4.3, 0, 1, () => { elephant(b, true); umbrella(b, .32, 5.9, -.62, [0xd3202a, 0x1f9e58][i], 1.05); });
  })),
  temple: () => make(b => { // Kerala temple with stepped roofs
    b.box(8.6, .7, 8.6, [0x5c5650, 0x8d857a], 0, .35, 0).box(6.6, 2.6, 6.6, [0x8a4a26, 0xc9803f], 0, 2, 0);
    for (let i = -3; i <= 3; i++) for (const z of [3.34]) b.box(.12, 2.5, .08, 0x5c2f18, i, 2, z).box(.12, 2.5, .08, 0x5c2f18, i, 2, -z);
    b.pyr(9.4, 2.3, [0x8a3a22, 0xc7603a], 0, 4.4, 0, 4.4).box(4.2, 1.5, 4.2, [0x8a4a26, 0xd99a4a], 0, 6.1, 0).pyr(6, 2.8, [0x9a6a1c, 0xe5b23c], 0, 8.1, 0, .3);
    b.sph(.32, 0xffd94a, 0, 9.7, 0).cyl(.03, .18, 1, 0xffd94a, 0, 10.3, 0, 0, 0, 0, 8).box(1.3, 2.1, .1, 0xe5b23c, 0, 1.8, 3.38).box(1, 1.9, .14, 0x4a2412, 0, 1.7, 3.38);
    for (let i = 0; i < 9; i++) b.sph(.1, 0xffb01f, -3 + i * .75, 3.15, 3.5, 1, 1, 1, 6);
    b.cyl(.09, .09, 12, 0xe5b23c, 5.2, 6, 3.4, 0, 0, 0, 8).box(.1, .8, 1.2, 0xd3202a, 5.2, 11.4, 4);
  }),
  lamp: () => make(b => { b.cyl(.55, .7, .25, 0xc58b2c, 0, .12, 0); for (let i = 0; i < 5; i++) { b.cyl(.09, .09, .6, 0xe5b23c, 0, .5 + i * .6, 0, 0, 0, 0, 8).cyl(.6 - i * .08, .35 - i * .05, .12, 0xe5b23c, 0, .8 + i * .6, 0); for (let k = 0; k < 6; k++) { const a = k * 1.05; b.sph(.07, 0xffa220, Math.cos(a) * (.55 - i * .08), .95 + i * .6, Math.sin(a) * (.55 - i * .08), .8, 1.7, .8, 5); } } b.cyl(0, .13, .6, 0xe5b23c, 0, 3.7, 0); }),
  crowd: () => folk(['manUp', -.9, 0, .1, .3], ['lady', -.1, 0, 0, -.2], ['devotee', .8, 0, .2, .1, 1.02], ['ladyUp', -.5, 0, 1.0, .2, .97], ['drummer', .45, 0, 1.15, -.3], ['lady2', 1.45, 0, 1.05, -.5, .98]),
  fort: () => make(b => { // laterite wall of Bekal
    const c = [0x6e2f1e, 0xb5593a]; b.box(3, 4, 14, c, 0, 2, 0); for (let i = 0; i < 6; i++) b.box(3, .9, 1.4, c, 0, 4.4, -5.8 + i * 2.35); for (let y = 0; y < 5; y++) b.box(3.06, .05, 14, 0x5a2416, 0, .5 + y * .8, 0);
  }),
  bastion: () => make(b => { const c = [0x6e2f1e, 0xc0643f]; b.cyl(3.6, 4.4, 6, c, 0, 3, 0, 0, 0, 0, 20).cyl(3.9, 3.7, .4, 0xd07a50, 0, 6, 0, 0, 0, 0, 20); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; b.box(1.2, 1.1, .7, c, Math.sin(a) * 3.5, 6.7, Math.cos(a) * 3.5, 0, a); } for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + .3; b.box(.7, 1.1, .3, 0x2e120c, Math.sin(a) * 3.95, 3.4, Math.cos(a) * 3.95, 0, a); } }),
  board: () => PROPS._board(['അടിപൊളി!'], '#ffd21a', '#b30f1a'), board2: () => PROPS._board(['ദൈവത്തിന്റെ', 'സ്വന്തം നാട്'], '#0c7a4a', '#ffffff'), board3: () => PROPS._board(['ചൂട് ചായ', '₹10'], '#c8141b', '#ffe45c'),
  _board: (t, bg, fg) => group(make(b => b.cyl(.1, .1, 5, 0x6a6a6a, -1.6, 2.5, -.1).cyl(.1, .1, 5, 0x6a6a6a, 1.6, 2.5, -.1).box(4.7, 2.5, .12, 0x4a4a4a, 0, 4.6, -.08)), put3(sign(4.5, 2.3, t, bg, fg, fg), 0, 4.6, 0)),
};

/* ---------- things on the road. Front faces the player (+z), centred on its length ---------- */
const VEH = surface('VEHICLE'); Object.assign(VEH, { vertexColors: false, roughness: 1, metalness: 1, bumpScale: 1.2, envMapIntensity: .8 });
{ const pic = (src, srgb, use) => { const im = new Image(); im.onload = () => { const t = new THREE.Texture(im); t.flipY = false; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; use(t); VEH.needsUpdate = true; }; im.src = src; }; pic(VEHICLES.map, true, t => { VEH.map = t; }); pic(VEHICLES.orm, false, t => { VEH.roughnessMap = VEH.metalnessMap = VEH.bumpMap = t; }); }
const GLASS = bendMat(new THREE.MeshStandardMaterial({ color: 0x9fc4c8, transparent: true, opacity: .2, roughness: .04, metalness: 0, envMapIntensity: 2.2, depthWrite: false, side: THREE.DoubleSide }));
// livery slides the picture along to another paint job: 0, 1 or 2
function machine(name, livery = 0, mat = VEH) {
  const f = VEHICLES[name], uv = Float32Array.from(un64(Uint16Array, f.uv), x => x / 65535), part = un64(Uint8Array, f.part), g = new THREE.BufferGeometry(), at = (a, n) => new THREE.BufferAttribute(a, n);
  for (let i = 0; i < part.length; i++) { const s = VEHICLES.shift[part[i]]; uv[i * 2] += s[0] * livery; uv[i * 2 + 1] += s[1] * livery; }
  g.setAttribute('position', at(Float32Array.from(un64(Int16Array, f.pos), x => x / 6000), 3)); g.setAttribute('normal', at(Float32Array.from(un64(Int8Array, f.nrm), x => x / 127), 3)); g.setAttribute('uv', at(uv, 2)); g.setAttribute('aSkin', at(Float32Array.from(un64(Uint8Array, f.glow), x => x / 40), 1)); g.setIndex(at(un64(Uint16Array, f.idx), 1));
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.castShadow = m.receiveShadow = mat === VEH; return m;
}
// the detailed machine up close, a light one in the distance; game.js calls nearby() as they approach
function swap(near, far) { const g = group(...near, ...far); near.forEach(m => { m.userData.near = true; }); far.forEach(m => { m.userData.far = true; m.visible = false; }); return g; }
const nearby = (g, yes) => { for (const m of g.children) { if (m.userData.near) m.visible = yes; else if (m.userData.far) m.visible = !yes; } };
function bus(livery, dest) {
  const who = ['seatBusMan', 'seatBusLady', 'seatBusLady2'], riders = [['seatBusDriver', -.55, 1.44, 3.56, 0, .92]];
  for (let i = 0; i < 16; i++) if ((i * 7 + livery * 5) % 11 < 6) riders.push([who[(i * 5 + livery) % 3], (i % 2 ? 1 : -1) * (.62 + ((i * 3) % 3 - 1) * .05), 1.45, 2.97 - (i >> 1) * .96, ((i * 13) % 7 - 3) * .16, .88]);
  const board = put3(sign(1.5, .25, [dest], '#fff7df', '#9c0f18'), 0, 2.45, 4.92), g = swap([machine('bus', livery), folk(...riders), machine('busGlass', 0, GLASS)], [machine('busFar', livery)]); g.add(board); return g;
}
const ROAD = {
bus1: () => bus(0, 'ആലപ്പുഴ'), bus2: () => bus(1, 'എറണാകുളം'), bus3: () => bus(2, 'തൃശ്ശൂർ'),
  ramp: () => make(b => { // plank ramp up to a bus roof
    const a = Math.atan2(3, 6), L = Math.hypot(3, 6); for (let i = 0; i < 9; i++) b.box(1.9, .1, L / 9 - .05, i % 2 ? 0xffcf2b : 0xb97a3f, 0, (i + .5) / 9 * 3 - .05, 3 - (i + .5) / 9 * 6, a);
    for (const s of [-1, 1]) { b.box(.1, .16, L, 0x7a4a24, s * .92, 1.42, 0, a); for (let i = 1; i < 4; i++) b.cyl(.07, .07, i * .85, 0x8a6a3a, s * .85, i * .42, 3 - i * 1.75, 0, 0, 0, 6); }
  }, true),
  auto: () => swap([machine('auto'), folk(['seatDriver', 0, .86, .10, 0, .84], ['seatLady', -.24, .88, -.66, .1, .84]), machine('autoGlass', 0, GLASS)], [machine('autoFar')]),
  barricade: () => group(make(b => { for (const s of [-1, 1]) b.box(.09, 1.05, .09, 0x3a3a40, s * .9, .52, 0).box(.12, .1, .8, 0x3a3a40, s * .9, .05, 0); b.box(2, .12, .1, 0xffcf2b, 0, 1, 0); for (let i = 0; i < 6; i++) b.box(.34, .2, .08, i % 2 ? 0x17171a : 0xffcf2b, -.84 + i * .336, .3, 0); }, true), put3(sign(1.75, .42, ['പതുക്കെ പോകുക'], '#ffcf2b', '#17171a'), 0, .7, .06)),
  crates: () => make(b => { for (const x of [-.52, .52]) { b.box(.96, .55, .8, [0x8a5a2c, 0xc58a4a], x, .28, 0).box(1, .06, .84, 0x6b3d22, x, .2, 0).box(1, .06, .84, 0x6b3d22, x, .46, 0); for (let i = 0; i < 6; i++) b.sph(.19, x < 0 ? (i % 2 ? 0x7cb83a : 0x5f9e2c) : (i % 2 ? 0xffb01f : 0xf08a1a), x - .28 + (i % 3) * .28, .66, -.18 + (i / 3 | 0) * .34, 1, 1, 1, 8); } }, true),
  cow: () => make(b => { // resting, exactly where you want to run
    b.skin = [PH.plaster, 2.6, 0]; beast(b, 'cow', [0x7d4c2c, 0xc08a58]); b.skin = null;
    for (const s of [-1, 1]) { b.sph(.024, 0x140d0a, .68 + s * .112, 1.085, .285, .7, 1, 1, 8); for (let i = 0; i < 4; i++) { const f = t => V3(.68 + s * (.075 + .10 * Math.sin(t * 1.6)), 1.16 + t * .27, .15 - .05 * t); limb(b, f(i / 4), f((i + 1) / 4), .026 - i * .005, .021 - i * .005, null, i < 2 ? 0x2f8fd0 : 0xf3c23a, 8); } b.sph(.016, 0x3a2420, .71 + s * .038, .85, .572, 1, .8, .6, 6); }
    for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; b.sph(.045, i % 2 ? 0xffb01f : 0xff6a1a, .60 + Math.cos(a) * .185, .80 + Math.sin(a) * .11 - Math.cos(a) * .05, .10 + Math.sin(a) * .19, 1, 1, 1, 6); } b.sph(.022, 0xd3202a, .68, 1.17, .325, 1, 1, .5, 6);
  }, true),
  pothole: () => plant(122, (b, L) => { // the protest classic: a banana plant in a pothole
    bananaInto(b, L, .66, V3(0, 0, 0), false);
    b.cyl(.95, .8, .06, 0x3a2f2a, 0, .04, 0, 0, 0, 0, 11).cyl(.7, .6, .07, 0x8a6a4a, 0, .05, 0, 0, 0, 0, 11); for (const [x, z] of [[-.8, .3], [.8, .1], [.4, -.7], [-.3, .8]]) b.sph(.16, 0x9a9288, x, .12, z, 1.2, .8, 1, 6);
  }),
  arch: () => group(make(b => { // festival garland to slide under
    for (const s of [-1, 1]) { b.cyl(.09, .1, 3, 0xb98a46, s * 1, 1.5, 0, 0, 0, 0, 7); for (let i = 0; i < 7; i++) b.sph(.13, i % 2 ? 0xff7a1a : 0xffc21f, s * 1, .5 + i * .4, 0, 1, 1, 1, 6); }
    b.cyl(.07, .07, 2.2, 0xb98a46, 0, 2.75, 0, 0, 0, 1.57, 6); for (let i = 0; i < 9; i++) { b.sph(.1, i % 2 ? 0xff7a1a : 0xffc21f, -.88 + i * .22, 1.35, .06, 1, 1, 1, 6); b.add(frond(.4, .08, .1, 0, false), 0x3f9a3a, -.88 + i * .22, 1.3, .05, 0, 0, -1.57); }
  }, true), put3(sign(1.9, 1.2, ['ഓണാശംസകൾ'], '#e0246a', '#fff3c4', '#ffd21a'), 0, 2.05, .05)),
  elephant: () => make(b => elephant(b, true), true),
  gate: () => null,
};
function gateFor(zone) { // welcome arch at the start of each place
  return group(make(b => { for (const s of [-1, 1]) { b.box(.8, 7, .8, [0x8a4a26, 0xf3d9a0], s * 4.6, 3.5, 0).box(1, .4, 1, 0xe5b23c, s * 4.6, .2, 0).pyr(1.5, 1, TILE, s * 4.6, 7.4, 0); } b.box(9.4, 1.9, .5, 0x7a1016, 0, 6, 0).gable(1.6, 1.1, 10.6, TILE, 0, 6.95, 0, Math.PI / 2); for (let i = 0; i < 17; i++) b.sph(.15, i % 2 ? 0xff7a1a : 0xffc21f, -4 + i * .5, 5 - Math.abs(Math.sin(i / 16 * Math.PI * 4)) * .35, .3, 1, 1, 1, 6); }), put3(sign(7.6, 1.7, [zone.ml, zone.name], '#c8141b', '#ffe45c', '#ffe45c'), 0, 6, .28));
}

/* ---------- pickups ---------- */
const PICK = {
  magnet: () => make(b => b.tor(.32, .12, 0xd3202a, 0, .1, 0, 0, 0, 0, Math.PI).box(.24, .3, .24, 0xd3202a, -.32, 0, 0).box(.24, .3, .24, 0xd3202a, .32, 0, 0).box(.25, .16, .25, 0xf2f2f2, -.32, -.22, 0).box(.25, .16, .25, 0xf2f2f2, .32, -.22, 0)),
  chaya: () => make(b => b.cyl(.3, .22, .75, [0x8a4318, 0xd98a3f], 0, 0, 0).cyl(.31, .3, .14, 0xfbe6c2, 0, .4, 0).sph(.1, 0xfffaf0, .1, .48, .05).sph(.08, 0xfffaf0, -.12, .47, 0)),
  sadya: () => make(b => { b.add(frond(1.3, .5, 0, 0, false), 0x4fae3a, -.65, -.05, 0, .5, 0, 0).sph(.22, 0xffffff, 0, .1, .05, 1, .7, 1); [[-.35, 0xf0b81f], [.32, 0xd9502a], [-.18, 0x7a3f1c], [.2, 0xf4e08a]].forEach(([x, c], i) => b.sph(.1, c, x, .08 + (i > 1 ? .12 : 0), i > 1 ? -.15 : .1)); }),
  kuda: () => make(b => umbrella(b, 0, .5, 0, 0xe0246a, .62)),
  board: () => make(b => vallam(b)),
};
function vallam(b) { // snake-boat hoverboard
  b.sph(1, [0x2a170d, 0x7a4526], 0, 0, 0, .42, .13, 1.15, 12).box(.5, .04, 1.5, 0xffcf2b, 0, .12, 0); for (let i = 0; i < 4; i++) b.box(.16, .14, .3, [0x5a3018, 0xc58b2c], 0, .12 + i * i * .06, -1.05 - i * .2, .3 + i * .22); b.sph(.1, 0xffd94a, 0, .8, -1.75);
}

/* ---------- characters: their bodies live in people/, one file each ---------- */
const CHARS = [
  { id: 'unni', name: 'Unni', ml: 'ഉണ്ണി', from: 'Football-mad kid from Malappuram', price: 0 },
  { id: 'ammu', name: 'Ammu', ml: 'അമ്മു', from: 'Dancer from Palakkad in her pattu pavada', price: 0 },
  { id: 'mohanan', name: 'Mohanan chettan', ml: 'മോഹനൻ ചേട്ടൻ', from: 'Folds his mundu and means business, Thrissur', price: 150 },
  { id: 'devi', name: 'Devi teacher', ml: 'ദേവി ടീച്ചർ', from: 'Never late to class, Thiruvananthapuram', price: 300 },
  { id: 'gurpreet', hat: 0.25, name: 'Gurpreet', ml: 'ഗുർപ്രീത്', from: 'Bhangra star on a Kerala holiday, Punjab', price: 500 },
  { id: 'rukmini', hat: 0.6, name: 'Rukmini', ml: 'രുക്മിണി', from: 'Balances a pot at full sprint, Rajasthan', price: 700 },
  { id: 'puli', hat: 0.1, name: 'Puli', ml: 'പുലി', from: 'Pulikali tiger dancer on Swaraj Round, Thrissur', price: 1000 },
  { id: 'ashan', hat: 0.6, name: 'Kathakali Ashan', ml: 'കഥകളി ആശാൻ', from: 'Left the stage mid-show, Cheruthuruthy', price: 1500 },
];

/* ---------- places, south to north ---------- */
const ZONES = [
  { id: 'kovalam', mist: 0.35, glow: 0.8, wet: 0, caus: 1, name: 'Kovalam', ml: 'കോവളം', at: [76.98, 8.4], note: 'Lighthouse beach', sky: [0x2e9fe0, 0xffe9b8], sun: 0xfff1cf, ground: 0x6fb63c, side: 0xecd196, left: 'sea', water: [0x1696b8, 0x5fd6d2], hills: [0x9cc9c6, 0x5fa58c, 0x2f7d57], hh: .35, near: ['parasol', 'palm1', 'boat', 'palm4', 'bush', 'palm2', 'board3'], far: ['palmPair', 'house', 'palm2', 'light', 'palm3', 'chaya'], low: ['crates', 'barricade'] },
  { id: 'alappuzha', mist: 0.75, glow: 0.8, wet: 0, caus: 1.3, name: 'Alappuzha', ml: 'ആലപ്പുഴ', at: [76.33, 9.49], note: 'Backwaters and snake boats', sky: [0x42b4d8, 0xe9f7d2], sun: 0xfff4d6, ground: 0x59ad38, side: 0x5fb03a, left: 'water', right: 'water', water: [0x1f7f78, 0x74c79a], hills: [0x9fd0b0, 0x5cab70, 0x23723e], hh: .3, near: ['palm1', 'banana', 'palm4', 'bush', 'palm2', 'palm3'], far: ['houseboat', 'paddy', 'snakeboat', 'houseboat', 'palmPair'], low: ['crates', 'pothole', 'cow'] },
  { id: 'kochi', mist: 0.8, glow: 1, wet: 0, caus: 1, name: 'Fort Kochi', ml: 'ഫോർട്ട് കൊച്ചി', at: [76.24, 9.965], note: 'Chinese nets and old streets', sky: [0x4f86d6, 0xffd9a6], sun: 0xffe2b0, ground: 0x7fae4a, side: 0xc9b28e, left: 'sea', water: [0x2b6f96, 0x86bcc4], hills: [0xc0b6c4, 0x8c94a8, 0x4a7a62], hh: .3, near: ['pole', 'bush', 'rain', 'board', 'palm3', 'mango'], far: ['colony', 'net', 'colony2', 'church', 'colony3', 'net'], low: ['barricade', 'pothole', 'cow'] },
  { id: 'munnar', mist: 1.9, glow: 1, wet: 1, caus: 0, name: 'Munnar', ml: 'മൂന്നാർ', at: [77.06, 10.09], note: 'Tea hills in the mist', sky: [0x7fb9cf, 0xe8f3ea], sun: 0xf2f7e0, ground: 0x3f8f35, side: 0x7a9a45, left: 'tea', right: 'tea', water: [0x5a9a8a, 0xa0d0b8], hills: [0xa4c6cc, 0x5f9c8a, 0x2f7a48], hh: 1.55, near: ['tea', 'bush', 'silver', 'board2', 'pole'], far: ['silver', 'tea', 'cottage', 'silver', 'tea'], low: ['crates', 'cow'] },
  { id: 'thrissur', mist: 1.0, glow: 1.7, wet: 0.45, caus: 0, name: 'Thrissur', ml: 'തൃശ്ശൂർ', at: [76.21, 10.53], note: 'Pooram season', sky: [0xe0633f, 0xffd98a], sun: 0xffd08a, ground: 0xb56a3c, side: 0xc98a52, water: [0x8a6a4a, 0xc0a070], hills: [0xe0a890, 0xb0705c, 0x5a6a3a], hh: .55, near: ['lamp', 'crowd', 'pooram', 'mango', 'crowd', 'palm1', 'board'], far: ['temple', 'palmPair', 'pooram', 'house', 'chaya'], low: ['barricade', 'cow'], eleph: 1 },
  { id: 'bekal', mist: 0.9, glow: 1.8, wet: 0, caus: 1, name: 'Bekal', ml: 'ബേക്കൽ', at: [75.03, 12.39], note: 'Laterite fort at sunset', sky: [0x6a4a9c, 0xff9a5a], sun: 0xffb27a, ground: 0x7a9a3a, side: 0xb8623a, left: 'sea', water: [0x7a4a7a, 0xffab72], hills: [0xc9839c, 0x8a5a8a, 0x4a4a5a], hh: .4, near: ['bush', 'palm1', 'boat', 'palm4', 'rain', 'board2'], far: ['bastion', 'fort', 'palmPair', 'fort', 'palm2'], low: ['pothole', 'barricade'] },
];
const TL = 40; // road tile length
function roadTile(z) {
  const L = new Leaves(z.name.length * 7), R = L.r, grassy = [0x6fb63c, 0x59ad38, 0x7fae4a, 0x3f8f35, 0x7a9a3a].includes(z.ground);
  const road = make(b => {
    const L = TL + .05;
    b.box(7.4, .2, L, 0x55525a, 0, -.1, 0);
    for (const x of [-1.1, 1.1]) for (let i = 0; i < 8; i++) b.box(.12, .02, 2.4, 0xf2ead8, x, .01, -TL / 2 + 2.5 + i * 5);
    for (const s of [-1, 1]) b.box(.14, .02, L, 0xffcf2b, s * 3.5, .01, 0).box(1.6, .24, L, z.side === 0xc9b28e ? 0xb7a48a : 0xb4552f, s * 4.5, -.1, 0);
    for (const s of [-1, 1]) {
      const kind = s < 0 ? z.left : z.right;
      if (kind === 'sea') b.box(9, .3, L, z.side, s * 9.5, -.18, 0).box(6, .3, L, z.side, s * 16.6, -.55, 0, 0, 0, -s * .13).box(1, .06, L, 0xffffff, s * 18.2, -.62, 0);
      else if (kind === 'water') { b.box(4, .9, L, [0x7a4a2c, z.ground], s * 7.2, -.46, 0); for (let i = 0; i < 20; i++) b.box(.4, .7, 1.8, i % 2 ? 0x8d857a : 0x746c62, s * 9.2, -.5, -TL / 2 + 1 + i * 2); }
      else if (kind === 'tea') { b.box(1.4, .5, L, z.ground, s * 5.9, -.1, 0); for (let i = 0; i < 13; i++) { const x = 7.2 + i * 1.9, y = Math.pow(i, 1.35) * .5; b.box(2.4, y + 2, L, 0x6b7a35, s * (x + .3), y / 2 - 1.1, 0); for (let k = 0; k < 8; k++) b.sph(1, [0x256b2a, k % 3 ? 0x7cc142 : 0x93cf4c], s * x, y + .1, -TL / 2 + 2.5 + k * 5, .78, .72, 2.55, 8); } }
      else b.box(60, .3, L, z.ground, s * 35.2, -.17, 0).box(4, .34, L, z.side, s * 7, -.17, 0);
    }
  });
  for (const s of [-1, 1]) {
    const kind = s < 0 ? z.left : z.right, sandy = kind === 'sea', y0 = kind === 'water' ? -.01 : kind === 'tea' ? .15 : .02;
    for (let i = 0, n = !grassy ? 26 : sandy ? 34 : 120; i < n; i++) { const x = 5.35 + Math.pow(R(), 1.5) * (kind === 'water' ? 3.6 : kind === 'tea' ? 1.1 : 7), h = .28 + R() * .42, yaw = R() * TAU, k = .55 + R() * .4, at = V3(s * x, y0, -TL / 2 + R() * TL), dry = sandy || !grassy || R() < .12; for (const q of [0, 1.57]) L.card(at, h * 1.9, h, yaw + q, 0, dry ? 'dry' : 'grass', dry ? [k * .9, k * .82, k * .8] : [k, k, k], null, .35, 0, true); }
    if (kind === 'tea') for (let i = 0; i < 6; i++) { const x = 7.2 + i * 1.9, y = Math.pow(i, 1.35) * .5; for (let k = 0; k < 46; k++) { const a = (R() - .5) * 2.2, q = .6 + .5 * R(), c = V3(s * (x + Math.sin(a) * .74), y + .1 + Math.cos(a) * .60, -TL / 2 + R() * TL); L.card(c, .78, .78, R() * TAU, -.9 + R() * .8, 'hedge', [q * .95, q * 1.08, q * .75], V3(s * x, y - .6, c.z), .12, R() * 3); } }
  }
  const g = new THREE.Group(); g.add(road, L.mesh()); return g;
}
