// People: loads a character, builds its skinned body, and plays the parkour motion clips.
const PEOPLE = (() => {
  const raw = {}, wait = {}, bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const arr = (T, s) => { const b = bytes(s); return new T(b.buffer, 0, b.byteLength / T.BYTES_PER_ELEMENT); };
  const N = BONES.length, FR = N * 4 + 1, clips = {}, id = Object.fromEntries(BONES.map((n, i) => [n, i]));
  for (const k in CLIPS) clips[k] = { n: CLIPS[k].n, a: arr(Int16Array, CLIPS[k].d) };
  const tex = (src, srgb) => new Promise(ok => { const im = new Image(); im.onload = () => { const t = new THREE.Texture(im); t.flipY = false; t.anisotropy = ANI; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; ok(t); }; im.onerror = () => ok(null); im.src = src; });
  const V = (x, y, z) => new THREE.Vector3(x, y, z).normalize(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), e1 = new THREE.Euler();

  function build(o) {
    const g = new THREE.BufferGeometry(), att = (T, s, n, norm) => new THREE.BufferAttribute(arr(T, s), n, norm), p = Float32Array.from(arr(Int16Array, o.pos), x => x / 12000);
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', att(Int8Array, o.nrm, 3, true)); g.setAttribute('uv', att(Uint16Array, o.uv, 2, true)); g.setAttribute('skinIndex', att(Uint8Array, o.bone, 4)); g.setAttribute('skinWeight', att(Uint8Array, o.wt, 4, true)); g.setAttribute('aSkin', att(Uint8Array, o.sss, 1, true)); g.setIndex(att(Uint16Array, o.idx, 1));
    const m = surface('HUMAN'); Object.assign(m, { vertexColors: false, map: o.tex[0], roughnessMap: o.tex[1], metalnessMap: o.tex[1], bumpMap: o.tex[1], roughness: 1, metalness: 1, bumpScale: 1.6, envMapIntensity: .55 });
    const par = [...BONE_PARENT, id[o.tail], N, N + 1], bones = o.joints.map(() => new THREE.Bone()); bones.forEach((b, i) => { const q = o.joints[i], r = par[i] < 0 ? [0, 0, 0] : o.joints[par[i]]; b.position.set(q[0] - r[0], q[1] - r[1], q[2] - r[2]); if (par[i] >= 0) bones[par[i]].add(b); });
    const mesh = new THREE.SkinnedMesh(g, m); mesh.add(bones[0]); mesh.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton(bones)); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
    const root = new THREE.Group(); root.add(mesh); root.scale.setScalar(1.13); const hip = o.joints[0][1] / CLIP_HIP;
    // resting direction of each limb, so held poses can simply point a limb somewhere
    const dir = {}; for (const s of 'LR') for (const [a, b] of [['uarm', 'farm'], ['farm', 'hand'], ['uleg', 'lleg'], ['lleg', 'foot']]) { const A = o.joints[id[a + s]], B = o.joints[id[b + s]]; dir[a + s] = V(B[0] - A[0], B[1] - A[1], B[2] - A[2]); }
    const cur = new Float32Array(FR), from = new Float32Array(FR), goal = new Float32Array(FR); let clip = null, t = 0, fade = 1, fadeT = .12, opt = {}; cur[N * 4] = CLIP_HIP; for (let i = 0; i < N; i++) cur[i * 4 + 3] = 1;
    const mixInto = (out, a, b, k) => { for (let i = 0; i < N; i++) { const j = i * 4; let d = 0; for (let c = 0; c < 4; c++) d += a[j + c] * b[j + c]; const s = d < 0 ? -1 : 1; let l = 0; for (let c = 0; c < 4; c++) { const v = a[j + c] * (1 - k) + b[j + c] * s * k; out[j + c] = v; l += v * v; } l = 1 / Math.sqrt(l || 1); for (let c = 0; c < 4; c++) out[j + c] *= l; } out[FR - 1] = a[FR - 1] * (1 - k) + b[FR - 1] * k; };
    const A = new Float32Array(FR), B = new Float32Array(FR); const sample = (name, u, loop, out) => { const c = clips[name]; let f = u * (loop ? c.n : c.n - 1); f = loop ? (f % c.n + c.n) % c.n : Math.min(c.n - 1, Math.max(0, f)); const i = f | 0, j = loop ? (i + 1) % c.n : Math.min(c.n - 1, i + 1); for (let k = 0; k < FR; k++) { A[k] = c.a[i * FR + k] / (k === FR - 1 ? 10000 : 32767); B[k] = c.a[j * FR + k] / (k === FR - 1 ? 10000 : 32767); } mixInto(out, A, B, f - i); };
    const put = (n, q) => { const j = id[n] * 4; goal[j] = q.x; goal[j + 1] = q.y; goal[j + 2] = q.z; goal[j + 3] = q.w; };
    root.aim = (n, v) => put(n, q1.setFromUnitVectors(dir[n], v)); root.turn = (n, x, y, z) => put(n, q1.setFromEuler(e1.set(x, y, z)));
    // u runs 0 to 1 through a clip; pose() is told how far along it is, so moves always match the physics
    root.show = (name, u, o2 = {}) => { if (name + (o2.key || '') !== clip) { from.set(cur); fade = 0; fadeT = o2.fade ?? .11; clip = name + (o2.key || ''); } sample(o2.clip || name, u, o2.loop, goal); opt = o2; };
    root.hipY = y => { goal[FR - 1] = y; };
    root.apply = (dt, time, wind = 1) => {
      fade = Math.min(1, fade + dt / Math.max(.001, fadeT)); if (fade < 1) mixInto(cur, from, goal, fade * fade * (3 - 2 * fade)); else cur.set(goal);
      for (let i = 0; i < N; i++) bones[i].quaternion.set(cur[i * 4], cur[i * 4 + 1], cur[i * 4 + 2], cur[i * 4 + 3]); bones[0].position.y = cur[FR - 1] * hip;
      // hair, veils and tails trail behind
      const amp = opt.still ? .04 : .16; for (let i = 0; i < 3; i++) bones[N + i].rotation.set((opt.still ? .03 : [.62, .28, .16][i]) * wind + Math.sin(time * (opt.still ? 1.6 : 13) - i * 1.1) * amp * (i + 1) * .55, 0, Math.sin(time * (opt.still ? 1.1 : 6.5) - i * .9) * amp * .8);
      mesh.updateMatrixWorld(true);
    };
    root.bone = n => bones[id[n]]; root.body = mesh; root.isHuman = true; root.show('idle', 0, { loop: true, still: true }); fade = 1; cur.set(goal); root.apply(0, 0); return root;
  }
  return {
    clips, add(id2, o) { raw[id2] = o; },
    load(id2) { return wait[id2] || (wait[id2] = new Promise((ok, no) => { const s = document.createElement('script'); s.src = `people/${id2}.js`; s.onload = async () => { const o = raw[id2]; if (!o) return no(new Error(id2)); o.tex = await Promise.all([tex(o.map, true), tex(o.orm)]); ok(o); }; s.onerror = () => { delete wait[id2]; no(new Error('could not load ' + id2)); }; document.body.append(s); })); },
    async make(id2) { return build(await this.load(id2)); },
  };
})();
