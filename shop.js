// What the tea shop sells and what each thing does. Everything is paid for with coins collected on the road; there is no real money anywhere.
const RARITY = { common: ['Common', 0x3fe06a], rare: ['Rare', 0x35b8ff], epic: ['Epic', 0xb45cff], legendary: ['Legendary', 0xffb41c] };
const PICKR = { magnet: 'common', board: 'rare', sadya: 'rare', chaya: 'epic', kuda: 'epic', nidhi: 'legendary' };

/* ---------- boards: how they look (front is -z) and what they do while you ride ---------- */
const BOARDS = [
  { id: 'vallam', name: 'Vallam', r: 'common', price: 0, does: 'The trusty one. Takes a crash for you', make: b => vallam(b) },
  { id: 'surf', name: 'Varkala surfboard', r: 'rare', price: 600, jump: 1.2, does: 'Jumps higher', make: b => { b.k = [.18, 0, 0, 0]; b.sph(1, [0x0f6f9c, 0x35c8e0], 0, 0, 0, .4, .075, 1.35, 20).box(.1, .02, 2.3, 0xfff4d8, 0, .075, 0).box(.52, .02, .16, 0xff5a50, 0, .072, -.55).box(.52, .02, .16, 0xffd62e, 0, .072, -.33); for (const x of [-.16, 0, .16]) b.pyr(.08, .22, 0xffd62e, x, -.12, .95); b.k = null; } },
  { id: 'tray', name: 'Chaya tray', r: 'rare', price: 900, pull: 1, does: 'Nearby coins slide to you', make: b => { b.k = [.2, .85, 0, 0]; b.cyl(.72, .62, .08, 0xd8dce0, 0, 0, 0, 0, 0, 0, 30).tor(.71, .045, 0xeef2f6, 0, .05, 0, Math.PI / 2); b.k = null; for (const [x, z] of [[-.38, -.42], [.38, -.42], [0, -.58]]) b.cyl(.1, .075, .24, [0x9c4f1e, 0xd98a3f], x, .17, z, 0, 0, 0, 12).cyl(.102, .098, .05, 0xfbe6c2, x, .3, z, 0, 0, 0, 12); } },
  { id: 'bus', name: 'Superfast bus', r: 'epic', price: 2000, time: 1.6, does: 'Lasts much longer', make: b => { b.k = [.3, .1, 0, 0]; b.box(.86, .26, 2.3, 0xd3202a, 0, 0, 0).box(.88, .08, 2.32, 0xffd62e, 0, -.02, 0).box(.7, .1, 2, 0xf4eee0, 0, .15, 0); b.k = [.1, .2, 0, 0]; for (let i = 0; i < 5; i++) for (const s of [-1, 1]) b.box(.02, .1, .3, 0x16202c, s * .435, .08, -.8 + i * .4); b.box(.7, .13, .02, 0x16202c, 0, .06, -1.16); b.k = [.3, 0, 0, 1.4]; for (const s of [-1, 1]) b.sph(.06, 0xffe9a0, s * .3, -.07, -1.16, 1, 1, .5, 8); b.k = [.8, 0, 0, 0]; for (const s of [-1, 1]) for (const z of [-.7, .7]) b.cyl(.14, .14, .1, 0x17171a, s * .4, -.15, z, 0, 0, Math.PI / 2, 14); b.k = null; } },
  { id: 'chundan', name: 'Golden chundan', r: 'legendary', price: 4500, gold: 2, does: 'Every coin counts twice', make: b => { b.k = [.22, .75, 0, .16]; b.sph(1, [0x9c5f0a, 0xffc93a], 0, 0, 0, .42, .15, 1.45, 18).box(.46, .05, 1.9, 0xffe07a, 0, .13, 0); for (let i = 0; i < 7; i++) b.box(.2 - i * .012, .15, .26, [0xb8740c, 0xffd24a], 0, .14 + i * i * .035, -1.3 - i * .13, .3 + i * .16); b.sph(.12, 0xfff0a8, 0, 1.42, -2.12); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) b.sph(.05, 0xd3202a, s * .34, .1, -.8 + i * .4, 1, 1, 1, 8); b.k = null; } },
  { id: 'theyyam', name: 'Theyyam flame', r: 'legendary', price: 7000, smash: 1, does: 'Burns through cows, crates and barriers', make: b => { b.k = [.4, .1, 0, 0]; b.sph(1, [0x2a0508, 0xc8141b], 0, 0, 0, .46, .13, 1.3, 18).box(.5, .04, 1.6, 0x17171a, 0, .1, 0); b.k = [.3, .5, 0, .2]; for (let i = 0; i < 9; i++) b.sph(.05, 0xffd62e, (i % 2 ? 1 : -1) * .3, .12, -.8 + i * .2, 1, 1, 1, 8); b.k = [.6, 0, 0, 2.2]; for (let i = 0; i < 15; i++) { const a = -1.9 + i / 14 * 3.8, h = .5 + .28 * Math.sin(i * 2.3); b.cyl(0, .11, h, [0xff3a0a, 0xffc21f], Math.sin(a) * .44, .1 + h / 2, -Math.cos(a) * 1.22, -.3 * Math.cos(a), 0, -.3 * Math.sin(a), 6); } b.k = null; } },
];
const POWERS = [
  { id: 'magnet', name: 'Magnet', r: 'common', does: 'Pulls coins in from every lane', base: 10 }, { id: 'sadya', name: 'Sadya feast', r: 'rare', does: 'Doubles your score', base: 12 },
  { id: 'chaya', name: 'Chaya boost', r: 'epic', does: 'Smash through all traffic', base: 4.5 }, { id: 'kuda', name: 'Pooram kuda', r: 'epic', does: 'Fly over everything', base: 7 }, { id: 'board', name: 'Boat board', r: 'rare', does: 'How long a ride lasts', base: 20 },
], STEPS = [200, 500, 1000, 2000, 4000];
const SKILLS = [
  { id: 'friend', icon: 'chaya', name: 'Regular customer', r: 'common', price: 800, does: 'Your tea bill is half price' }, { id: 'nose', icon: 'coin', name: 'Coin nose', r: 'rare', price: 1200, does: 'Close coins always drift to you' },
  { id: 'quick', icon: 'shoe', name: 'Quick feet', r: 'rare', price: 1500, does: 'Vasu chettan gives up sooner after a trip' }, { id: 'jump2', icon: 'jump2', name: 'Double jump', r: 'epic', price: 2500, does: 'Swipe up again in the air' }, { id: 'luck', icon: 'clover', name: 'Lottery luck', r: 'legendary', price: 4000, does: 'Power-ups come more often, and rarer ones' },
];
const EXTRAS = [
  { id: 'board1', icon: 'boat', name: 'Boat board', r: 'common', price: 80, does: 'One more ride', give: s => { s.boards++; }, have: s => s.boards }, { id: 'board5', icon: 'boat', name: 'Five boat boards', r: 'rare', price: 340, does: 'Cheaper by the bunch', give: s => { s.boards += 5; }, have: s => s.boards },
  { id: 'start', icon: 'kuda', name: 'Head start', r: 'rare', price: 150, does: 'Fly the first stretch. Tap it as a run begins', give: s => { s.starts++; }, have: s => s.starts }, { id: 'tab', icon: 'receipt', name: 'Tea tab', r: 'epic', price: 220, does: 'Get caught, put it on the tab and keep running', give: s => { s.tabs++; }, have: s => s.tabs },
];

/* ---------- the glow round anything worth grabbing: a halo with turning rays, a ring on the road and, for the rarer ones, a beam you can see from afar ---------- */
const AURA_VS = `attribute float k; uniform vec2 bend, uFade; uniform float size, tall; varying vec2 v; varying float vk, far;
  void main(){ v = position.xy * 2.; vk = k; mat4 mm = modelMatrix;
    #ifdef USE_INSTANCING
      mm = modelMatrix * instanceMatrix;
    #endif
    vec4 w = mm * vec4(0., 0., 0., 1.), mvPosition;
    if (k < .5) { mvPosition = viewMatrix * w; mvPosition.xy += position.xy * size * 2.; mvPosition.z -= .35; }
    else if (k < 1.5) { w.y = .05; mvPosition = viewMatrix * w; mvPosition.x += position.x * size * .62; mvPosition.y += (position.y + .5) * tall; mvPosition.z -= .4; }
    else { w.xz += position.xy * size * 1.7; w.y = .07; mvPosition = viewMatrix * w; }
    far = 1. - smoothstep(uFade.x, uFade.y, -mvPosition.z);` + BEND_GLSL + '}';
const auraMat = (hex, power, size, tall, rays) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation, uniforms: { bend: U.bend, uFade: U.uFade, uT: U.uT, c: v1(new THREE.Color(hex)), power: v1(power), size: v1(size), tall: v1(tall), rays: v1(rays) }, vertexShader: AURA_VS, fragmentShader: `uniform vec3 c; uniform float uT, power, rays; varying vec2 v; varying float vk, far;
  void main(){ float r = length(v), a = atan(v.y, v.x), beat = .82 + .18 * sin(uT * 5.), g;
    if (vk < .5) { float edge = smoothstep(1., .25, r); g = exp(-r * r * 5.) * .9 + edge * edge * .28; if (rays > 0.) { float s = pow(.5 + .5 * cos(a * rays + uT * 1.3), 7.) + .7 * pow(.5 + .5 * cos(a * (rays - 2.) - uT * .9), 9.); g += s * edge * smoothstep(.08, .4, r) * .8; } }
    else if (vk < 1.5) { float y = v.y * .5 + .5; g = exp(-v.x * v.x * 7.) * pow(1. - y, 1.25) * (.55 + .45 * sin(y * 16. - uT * 7.) * .5 + .2) * 1.05; }
    else { float w = fract(uT * .55); g = smoothstep(.09, 0., abs(r - .62)) * .8 + smoothstep(.12, 0., abs(r - w)) * (1. - w) * .7 + exp(-r * r * 4.) * .25; }
    float dark = vk < .5 ? smoothstep(1., .35, r) * smoothstep(0., .5, r) * .5 * min(1., rays * .1) : vk > 1.5 ? smoothstep(1., .5, r) * .4 : 0.; // the air darkens round the strong ones, so the colour burns even at noon
    g *= power * beat; vec3 l = c * (g * 1.5 + g * g * .5) + vec3(1., .96, .88) * smoothstep(1., 2.2, g) * .9; float al = clamp(g * .8 + dark, 0., .92); if (al < .006) discard; gl_FragColor = vec4(l, al) * far;
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }` });
const auraGeo = kinds => { const P = [], K = [], I = []; kinds.forEach((k, i) => { for (const [x, y] of [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]]) { P.push(x, y, 0); K.push(k); } I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); if (k === 2) I.push(i * 4, i * 4 + 2, i * 4 + 1, i * 4, i * 4 + 3, i * 4 + 2); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('k', new THREE.Float32BufferAttribute(K, 1)); g.setIndex(I); return g; };
const AURAS = { common: [auraMat(0x12c83c, .85, 1.3, 0, 6), [0, 2]], rare: [auraMat(0x0a7cff, 1.05, 1.55, 6, 8), [0, 1, 2]], epic: [auraMat(0x9018ff, 1.3, 1.85, 11, 10), [0, 1, 2]], legendary: [auraMat(0xff8a00, 1.6, 2.4, 20, 14), [0, 1, 2]] };
for (const k in AURAS) AURAS[k].push(auraGeo(AURAS[k][1]));
const COINGLOW = auraMat(0xff9a10, .42, .68, 0, 0), coinGeo = auraGeo([0]);
PICK.nidhi = () => make(b => { b.k = [.25, .7, 0, .25]; b.sph(.36, [0x9c5f0a, 0xffc93a], 0, -.12, 0, 1, .82, 1, 20).cyl(.24, .2, .12, 0xffd24a, 0, .2, 0, 0, 0, 0, 20).tor(.25, .045, 0xffe07a, 0, .27, 0, Math.PI / 2); for (let i = 0; i < 11; i++) b.cyl(.1, .1, .03, 0xffd62e, Math.cos(i * 2.4) * .13, .29 + (i % 4) * .035, Math.sin(i * 2.4) * .13, i, 0, i * .7, 12); for (let i = 0; i < 6; i++) b.sph(.05, [0xd3202a, 0x35b8ff, 0x3fe06a][i % 3], Math.cos(i * 1.05) * .345, -.06, Math.sin(i * 1.05) * .345, 1, 1, 1, 8); b.k = null; });
for (const k in PICK) { const f = PICK[k], [mat, , geo] = AURAS[PICKR[k]]; PICK[k] = () => { const m = f(), a = new THREE.Mesh(geo, mat); a.frustumCulled = false; a.renderOrder = 4; m.add(a); return m; }; }

/* ---------- the counter ---------- */
function makeShop({ $, save, store, num, runners, wear, spent, play }) {
  let tab = 'runners'; const TABS = { runners: 'Runners', boards: 'Boards', powers: 'Powers', skills: 'Skills', extras: 'Extras' }, ic = k => `<svg class="i" aria-hidden="true"><use href="#i-${k}"/></svg>`, art = (sheet, i, n) => `<span class="pic ${sheet}" style="background-position:${i / (n - 1) * 100}% 0"></span>`;
  const items = { runners: () => runners.map((c, i) => ({ id: c.id, name: c.name, does: c.from, r: c.price >= 7000 ? 'legendary' : c.price >= 2400 ? 'epic' : c.price ? 'rare' : 'common', price: c.price, power: c.power, art: art('runners', i, runners.length), own: save.owned.includes(c.id), on: save.who === c.id, buy() { save.owned.push(c.id); wear(c.id); }, use() { wear(c.id); } })),
    boards: () => BOARDS.map((b, i) => ({ ...b, art: art('boards', i, BOARDS.length), own: save.decks.includes(b.id), on: save.deck === b.id, buy() { save.decks.push(b.id); save.deck = b.id; }, use() { save.deck = b.id; } })),
    powers: () => POWERS.map(p => { const n = save.up[p.id] || 0; return { ...p, art: ic(p.id === 'board' ? 'boat' : p.id), level: n, price: STEPS[n], own: n >= STEPS.length, max: n >= STEPS.length, note: `${+(p.base * (1 + .2 * n)).toFixed(1)} s${n < STEPS.length ? ` → ${+(p.base * (1.2 + .2 * n)).toFixed(1)} s` : ''}`, buy() { save.up[p.id] = n + 1; } }; }),
    skills: () => SKILLS.map(s => ({ ...s, art: ic(s.icon), own: save.skills.includes(s.id), max: save.skills.includes(s.id), buy() { save.skills.push(s.id); } })), extras: () => EXTRAS.map(e => ({ ...e, art: ic(e.icon), note: `You have ${e.have(save)}`, buy() { e.give(save); } })) };
  function draw(flash) {
    $('scoins').textContent = num(save.coins); $('stabs').innerHTML = Object.keys(TABS).map(k => `<button role="tab" data-t="${k}" aria-selected="${k === tab}" class="${k === tab ? 'o' : ''}">${TABS[k]}</button>`).join('');
    $('sgrid').innerHTML = items[tab]().map((x, i) => { const short = !x.own && save.coins < x.price; return `<li class="item ${x.r}${flash === i ? ' new' : ''}${x.on ? ' on' : ''}"><div class="art">${x.art}</div><em>${RARITY[x.r][0]}</em><h3>${x.name}</h3><p>${x.does}</p>${x.power ? `<div class="pw">${ic(x.power.icon)}<span><b>${x.power.name}</b> ${x.power.does}</span></div>` : ''}${x.level !== undefined ? `<div class="pips">${STEPS.map((_, j) => `<i class="${j < x.level ? 'f' : ''}"></i>`).join('')}</div>` : ''}${x.note ? `<small>${x.note}</small>` : ''}<button data-i="${i}" class="${x.max ? '' : x.on ? '' : x.own ? 'b' : 'g'}" ${x.max || x.on || short ? 'disabled' : ''} ${short ? `aria-label="${num(x.price - save.coins)} more coins needed"` : ''}>${x.max ? tab === 'powers' ? 'Full' : 'Yours' : x.on ? 'In use' : x.own ? 'Use' : ic('coin') + num(x.price)}</button></li>`; }).join('');
  }
  $('stabs').onclick = e => { const b = e.target.closest('button'); if (!b) return; tab = b.dataset.t; draw(); $('sgrid').scrollTop = 0; play('tap'); };
  $('sgrid').onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; const i = +b.dataset.i, x = items[tab]()[i]; if (x.own) x.use(); else { if (save.coins < x.price) return; save.coins -= x.price; x.buy(); } store(); draw(x.own ? -1 : i); play(x.own ? 'tap' : 'goal'); spent(); };
  return { draw, go(t) { if (t) tab = t; draw(); } };
}
