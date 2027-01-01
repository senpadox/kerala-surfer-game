const COARSE = matchMedia('(pointer: coarse)').matches, ANI = COARSE ? 3 : 8;
// Cinematic rendering for Ottam: surface shading, water, reflections and the screen effects.
// U holds every value shared between shaders; game.js updates it once a frame.
const texPix = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); texPix.needsUpdate = true;
const v1 = x => ({ value: x }), U = {
  bend: v1(new THREE.Vector2(0, -.0009)), tNorm: v1(null), tRefl: v1(texPix), uRes: v1(new THREE.Vector2(1, 1)), uT: v1(0), uDist: v1(0), uHi: v1(1), uRefl: v1(0), uClip: v1(-99),
  uWet: v1(0), uCaus: v1(0), uGlow: v1(1), uSky: v1(new THREE.Color()), uSun: v1(new THREE.Color()), uSunDir: v1(new THREE.Vector3(0, .4, -1)), uTaps: v1(12), uWc: v1(1), uFog: v1(new THREE.Vector2(50, 165)), uFade: v1(new THREE.Vector2(140, 190)),
  tPh: v1(null), tPn: v1(null), uAvg: v1(Array.from({ length: 24 }, () => new THREE.Vector4(1, 1, 1, 0))), uPh: v1(0), tLeaf: v1(texPix),
};
const bend = U.bend;

/* ---------- procedural noise ---------- */
const NOISE = `
  float g_h(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float g_n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(g_h(i), g_h(i + vec2(1, 0)), f.x), mix(g_h(i + vec2(0, 1)), g_h(i + vec2(1, 1)), f.x), f.y); }
  float g_fbm(vec2 p){ return g_n(p) * .5 + g_n(p * 2.03 + 7.1) * .28 + g_n(p * 4.1 + 3.7) * .15 + g_n(p * 8.3) * .07; }
  float g_caus(vec2 p, float t){ // web of light that rippling water throws on whatever is near it
    p = mod(p, 6.28318) - 250.; vec2 i = p; float c = 1.;
    for (int n = 0; n < 4; n++) { float q = t * (1. - 3.5 / float(n + 1)); i = p + vec2(cos(q - i.x) + sin(q + i.y), sin(q - i.y) + cos(q + i.x)); c += 1. / length(vec2(p.x / (sin(i.x + q) / .005), p.y / (cos(i.y + q) / .005))); }
    return min(2.5, pow(abs(1.17 - pow(c / 4., 1.4)), 8.)); }`;

// One tiling texture, two normal maps: fine grain in red-green, broad ripples in blue-alpha.
(() => {
  const N = 256, wrap = i => (i + N) % N;
  const field = octs => { // tileable value noise
    const h = new Float32Array(N * N); let amp = 1;
    for (const c of octs) { const g = Float32Array.from({ length: c * c }, Math.random), s = N / c; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const fx = x / s, fy = y / s, ix = fx | 0, iy = fy | 0; let u = fx - ix, v = fy - iy; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = g[iy * c + ix], b = g[iy * c + (ix + 1) % c], d = g[(iy + 1) % c * c + ix], e = g[(iy + 1) % c * c + (ix + 1) % c]; h[y * N + x] += amp * (a + (b - a) * u + (d - a) * v + (a - b - d + e) * u * v); } amp *= .62; }
    return h;
  };
  const A = field([32, 64, 128]), B = field([6, 12, 24, 48]), px = new Uint8Array(N * N * 4);
  const pack = (h, i, x, y, k, o) => { const dx = h[y * N + wrap(x + 1)] - h[y * N + wrap(x - 1)], dy = h[wrap(y + 1) * N + x] - h[wrap(y - 1) * N + x], l = 1 / Math.hypot(dx * k, dy * k, 1); px[i * 4 + o] = 127.5 - dx * k * l * 127; px[i * 4 + o + 1] = 127.5 - dy * k * l * 127; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x; pack(A, i, x, y, 1.6, 0); pack(B, i, x, y, 7, 2); }
  const t = new THREE.DataTexture(px, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; U.tNorm.value = t;
})();

/* ---------- photographs, stacked into one texture array so everything can share a material ---------- */
const arrTex = (data, s, n, srgb) => { const t = new THREE.DataArrayTexture(data, s, s, n); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = s > 1 ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.generateMipmaps = s > 1; t.anisotropy = ANI; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
U.tPh.value = U.tPn.value = arrTex(new Uint8Array(4).fill(255), 1, 1);
async function loadPhotos(big, tick) {
  const pic = src => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = src; }), L = PHOTOS.layers, A = big ? 1024 : 512, B = 512, col = new Uint8Array(A * A * 4 * L.length), nr = new Uint8Array(B * B * 4 * L.length);
  const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
  const into = async (src, s, out, i) => { const im = await pic(src); c.width = c.height = s; x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, s, s); out.set(x.getImageData(0, 0, s, s).data, i * s * s * 4); };
  for (let i = 0; i < L.length; i++) { await into(L[i].map, A, col, i); await into(L[i].nr, B, nr, i); U.uAvg.value[i].set(...L[i].avg, L[i].own); tick?.((i + 1) / L.length); await new Promise(r => setTimeout(r)); }
  U.tPh.value = arrTex(col, A, L.length, true); U.tPn.value = arrTex(nr, B, L.length); U.uPh.value = 1;
  const lf = new THREE.Texture(await pic(PHOTOS.leaves)); lf.flipY = false; lf.colorSpace = THREE.SRGBColorSpace; lf.anisotropy = ANI; lf.needsUpdate = true; U.tLeaf.value = lf; LEAF.map = lf; LEAF.needsUpdate = true;
}

/* ---------- soft shadows: edges blur more the further they fall from what casts them ---------- */
THREE.ShaderChunk.shadowmap_pars_fragment = THREE.ShaderChunk.shadowmap_pars_fragment.replace(/float getShadow\([\s\S]*?\n\t\}\n/, `
  uniform float uTaps;
  float getShadow(sampler2D map, vec2 size, float bias, float radius, vec4 c) {
    c.xyz /= c.w; c.z += bias; if (c.x < 0. || c.x > 1. || c.y < 0. || c.y > 1. || c.z > 1.) return 1.;
    vec2 e_ = abs(c.xy * 2. - 1.); float ed = smoothstep(.76, .98, max(e_.x, e_.y)); float a = 6.2832 * fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(.06711, .00584)))), sum = 0., hit = 0.;
    for (int i = 0; i < 4; i++) { float r = sqrt((float(i) + .5) / 4.), k = a + float(i) * 2.39996; float d = unpackRGBAToDepth(texture2D(map, c.xy + vec2(cos(k), sin(k)) * r * 9. / size)); if (d < c.z) { sum += d; hit += 1.; } }
    if (hit < .5) return 1.;
    float pen = clamp((c.z - sum / hit) * size.x * .11, 1.1, 9.), lit = 0.;
    for (int i = 0; i < 16; i++) { if (float(i) >= uTaps) break; float r = sqrt((float(i) + .5) / uTaps), k = a + float(i) * 2.39996; lit += texture2DCompare(map, c.xy + vec2(cos(k), sin(k)) * r * pen / size, c.z); }
    return mix(lit / uTaps, 1., ed);
  }
  float liteShadow(sampler2D map, vec2 size, float bias, vec4 c) { // four fixed lookups
    c.xyz /= c.w; c.z += bias; if (c.x < 0. || c.x > 1. || c.y < 0. || c.y > 1. || c.z > 1.) return 1.; vec2 t = .8 / size; vec2 e_ = abs(c.xy * 2. - 1.); float ed = smoothstep(.76, .98, max(e_.x, e_.y));
    return mix((texture2DCompare(map, c.xy + vec2(-t.x, -t.y * .4), c.z) + texture2DCompare(map, c.xy + vec2(t.x * .4, -t.y), c.z) + texture2DCompare(map, c.xy + vec2(t.x, t.y * .4), c.z) + texture2DCompare(map, c.xy + vec2(-t.x * .4, t.y), c.z)) * .25, 1., ed);
  }
`);

/* ---------- light lighting: the same sun, sky and shadows worked out with a fraction of the sums ---------- */
// LITE 1 keeps the relief in the photos, 2 drops it (Fast). RICH adds soft-edged shadows, fine grain and light webs from the water (Ultra).
const SURF = [], setLite = (n, rich) => { for (const m of SURF) if (m.defines.LITE !== n || m.defines.RICH !== rich) { m.defines.LITE = n; m.defines.RICH = rich; m.needsUpdate = true; } };
const LITE_LIGHT = kind => `
  vec3 Vd = normalize(vViewPosition), Ls = directionalLights[0].direction, Lc = directionalLights[0].color; float nl = dot(normal, Ls), nv = saturate(dot(normal, Vd)), up = inverseTransformDirection(normal, viewMatrix).y * .5 + .5, sh = 1.;
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
    #if RICH > 0
      if (receiveShadow && nl > 0.) sh = getShadow(directionalShadowMap[0], directionalLightShadows[0].shadowMapSize, directionalLightShadows[0].shadowBias, 1., vDirectionalShadowCoord[0]);
    #else
      if (receiveShadow && nl > 0.) sh = liteShadow(directionalShadowMap[0], directionalLightShadows[0].shadowMapSize, directionalLightShadows[0].shadowBias, vDirectionalShadowCoord[0]);
    #endif
  #endif
  vec3 lit = Lc * max(0., nl) * sh, base = diffuseColor.rgb * (1. - metalnessFactor), spec = mix(vec3(.04), diffuseColor.rgb, metalnessFactor);
  ${kind === 'LEAF' ? 'lit += Lc * vec3(1.05, 1.15, .45) * (max(0., (nl + .5) / 1.5) - max(0., nl) + pow(saturate(dot(Vd, -Ls) * .5 + .5), 3.) * .75);' : kind === 'HUMAN' ? 'lit += Lc * vec3(.95, .34, .2) * vM.z * (max(0., (nl + .65) / 1.65) - max(0., nl)) * .6; lit *= 1.1;' : ''}
  lit += directionalLights[1].color * max(0., dot(normal, directionalLights[1].direction));
  lit += mix(hemisphereLights[0].groundColor, hemisphereLights[0].skyColor, up) + 3.1416 * ${kind === 'GROUND' ? '.3' : '.55'} * mix(hemisphereLights[0].groundColor * .22, uSky, up);
  reflectedLight.directDiffuse = base * lit * RECIPROCAL_PI;
  float gl = 1. - roughnessFactor; reflectedLight.indirectSpecular = spec * uSky * (.25 + .75 * gl) + uSky * (gl * gl * .5) * pow(1. - nv, 4.);
  if (gl > .3) { float e = exp2(3. + gl * 7.); reflectedLight.directSpecular = spec * Lc * sh * pow(saturate(dot(normal, normalize(Ls + Vd))), e) * (e + 2.) * .06 * smoothstep(.3, .62, gl); } // eased in, or skin and cloth that hover round the limit look blotchy
  ${kind === 'HUMAN' ? 'reflectedLight.directSpecular += (uSky * .5 + Lc * .3) * pow(1. - nv, 3.2) * (.25 + .75 * smoothstep(-.5, .7, normal.y)) * .32;' : ''}`;
const lighten = (s, kind, extra = '') => { for (const [a, c] of [['#include <lights_physical_fragment>', ''], ['#include <lights_fragment_begin>', LITE_LIGHT(kind) + extra], ['#include <lights_fragment_maps>', ''], ['#include <lights_fragment_end>', '']]) { if (!s.fragmentShader.includes(a)) console.warn('shader hook missing', a); s.fragmentShader = s.fragmentShader.replace(a, c); } };

/* ---------- surfaces ---------- */
const BEND_GLSL = `
  float bz = max(0., -mvPosition.z - 6.);
  mvPosition.xy += bend * bz * bz;
  gl_Position = projectionMatrix * mvPosition;`;
// Far things dissolve in through the haze, dot by dot, instead of popping up. Only they use a shader that can cut holes:
// solid near surfaces let the graphics chip skip whatever they hide.
const FADE = '\n#ifdef FAR\nif (vD > uFade.x && fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(.06711, .00584)))) < (vD - uFade.x) / (uFade.y - uFade.x)) discard;\n#endif\n';
const VERT = `
  vec4 mvPosition = vec4(transformed, 1.);
  #ifdef USE_INSTANCING
    mvPosition = instanceMatrix * mvPosition;
  #endif
  vec4 wp_ = modelMatrix * mvPosition; wp_.y = max(wp_.y, uClip); vW = wp_.xyz; mvPosition = viewMatrix * wp_; vD = -mvPosition.z;` + BEND_GLSL;
const share = (s, extra = '') => { for (const k in U) s.uniforms[k] = U[k]; s.vertexShader = 'uniform vec2 bend; uniform float uClip; varying vec3 vW; varying float vD;' + extra + '\n' + s.vertexShader.replace('#include <project_vertex>', VERT); };
// Curves the far end of the world, for that rolling-road look.
function bendMat(m) {
  m.customProgramCacheKey = () => 'bend';
  m.onBeforeCompile = s => { share(s); s.fragmentShader = 'uniform float uClip; uniform vec2 uFade; varying float vD; varying vec3 vW;\n' + s.fragmentShader.replace('void main() {', 'void main() {' + FADE); };
  return m;
}
// the same material, but able to dissolve; it follows every change made to the original
const twins = new Map(); function farTwin(m) {
  if (m.transparent || m === LEAF || !m.onBeforeCompile) return m; let t = twins.get(m); if (t) return t; t = new m.constructor(); t.copy(m); t.onBeforeCompile = m.onBeforeCompile; const key = m.customProgramCacheKey(); t.customProgramCacheKey = () => key + 'far';
  for (const k of ['map', 'roughnessMap', 'metalnessMap', 'bumpMap', 'version']) if (k in m) Object.defineProperty(t, k, { get: () => m[k], set() {} }); Object.defineProperty(t, 'defines', { get: () => ({ ...m.defines, FAR: 1 }), set() {} }); twins.set(m, t); return t;
}
// vM: roughness, metalness, light passing through (skin, leaves), glow. Glow of -1 marks the road.
function surface(kind) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: kind === 'GROUND' ? THREE.FrontSide : THREE.DoubleSide, envMapIntensity: kind === 'GROUND' ? .3 : .6 });
  m.defines = { ...m.defines, [kind]: 1, LITE: 1, RICH: 0 }; SURF.push(m); if (kind === 'HUMAN') m.defines.CHAR = 1; const mapped = kind === 'HUMAN' || kind === 'VEHICLE'; if (mapped) m.defines.HUMAN = 1; m.customProgramCacheKey = () => 'surf' + kind;
  m.onBeforeCompile = s => {
    const lite = m.defines.LITE; share(s, (mapped ? 'attribute float aSkin;' : 'attribute vec4 aMat; attribute vec3 aTex; varying vec3 vT;') + ' varying vec3 vO, vON; varying vec4 vM;');
    s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vO = position; vON = normal; vM = ' + (kind === 'VEHICLE' ? 'vec4(.6, 0., 0., aSkin);' : mapped ? 'vec4(.6, 0., aSkin, 0.);' : 'aMat; vT = aTex;'));
    const put = (a, b) => { if (!s.fragmentShader.includes(a)) console.warn('shader hook missing', a); s.fragmentShader = s.fragmentShader.replace(a, a + '\n' + b); };
    s.fragmentShader = `varying float vD; uniform vec2 uFade; varying vec3 vW, vO, vON; varying vec4 vM; uniform sampler2D tNorm, tRefl; uniform vec2 uRes; uniform float uT, uDist, uHi, uRefl, uClip, uWet, uCaus, uGlow; uniform vec3 uSky;
      ${mapped ? '' : 'varying vec3 vT; uniform mediump sampler2DArray tPh, tPn; uniform vec4 uAvg[24]; uniform float uPh; uniform mat3 normalMatrix;'}
      ${NOISE}
 #if LITE > 1
 #define PN(u) vec3(.5, .5, .62)
 #else
 #define PN(u) texture(tPn, vec3(u, L)).rgb
 #endif\n` + s.fragmentShader.replace('void main() {', 'void main() { ' + FADE + ' float puddle = 0., road = step(vM.w, -.5); vec2 wp = vec2(vW.x, vW.z - uDist);');
    put('#include <color_fragment>', `
      vec3 aN = abs(vON); vec2 tp = aN.y > aN.x && aN.y > aN.z ? vO.xz : aN.x > aN.z ? vO.zy : vO.xy; float far = smoothstep(70., 25., vViewPosition.z), rough0 = vM.x;
      #ifndef HUMAN
      vec3 phN = vec3(0.); float phR = -1.;
      if (uPh > .5 && vT.x > -.5) { // photograph, projected onto the surface from its flattest side
        #ifdef GROUND
          vec3 q3 = vec3(wp.x, vW.y, wp.y) / vT.y;
        #else
          vec3 q3 = vO / vT.y;
        #endif
        vec3 nn = normalize(vON), bw = pow(abs(nn), vec3(uHi > .5 ? 24. : 60.)); bw /= bw.x + bw.y + bw.z; vec3 tx, nr; float L = vT.x;
        if (abs(L - 11.) < .5 || abs(L - 13.) < .5) { // roofs: courses run level, tiles run down the slope
          vec2 h = normalize(vec2(-nn.z, nn.x) + 1e-5); vec2 u = vec2(dot(vO.xz, h), -vO.y / max(.32, length(nn.xz))) / vT.y; tx = texture(tPh, vec3(u, L)).rgb; nr = PN(u); vec2 b = nr.rg * 2. - 1.; phN = vec3(h.x * b.x, b.y * .7, h.y * b.x);
        } else {
          tx = vec3(0.); nr = vec3(0.);
          if (bw.x > .02) { vec2 u = vec2(q3.z, -q3.y); vec3 s = PN(u); tx += bw.x * texture(tPh, vec3(u, L)).rgb; nr += bw.x * s; phN += bw.x * vec3(0., s.g * 2. - 1., s.r * 2. - 1.); }
          if (bw.y > .02) { vec2 u = q3.xz; vec3 s = PN(u); vec3 a = texture(tPh, vec3(u, L)).rgb;
            #ifdef GROUND
              if (uHi > .5) a = mix(a, texture(tPh, vec3(u.yx * .37 + .31, L)).rgb, .25 + .6 * smoothstep(.3, .6, g_n(wp * .17))); // break up the repeat
            #endif
            tx += bw.y * a; nr += bw.y * s; phN += bw.y * vec3(s.r * 2. - 1., 0., 1. - s.g * 2.); }
          if (bw.z > .02) { vec2 u = vec2(q3.x, -q3.y); vec3 s = PN(u); tx += bw.z * texture(tPh, vec3(u, L)).rgb; nr += bw.z * s; phN += bw.z * vec3(s.r * 2. - 1., s.g * 2. - 1., 0.); }
        }
        vec4 av = uAvg[int(L + .5)]; diffuseColor.rgb = mix(diffuseColor.rgb * tx / av.rgb, tx, vT.z < 0. ? av.a : vT.z); phR = nr.b;
      }
        #ifdef GROUND // broad stains and puddles from one lookup
          float n1 = texture2D(tNorm, wp * .017).b; diffuseColor.rgb *= .8 + .4 * n1; puddle = uWet * step(.5, vON.y) * smoothstep(.55, .72, texture2D(tNorm, wp * vec2(.013, .0061) + .3).b) * step(abs(vW.x), 5.2) * step(-.02, vW.y); diffuseColor.rgb *= (1. - uWet * .28 * step(abs(vW.x), 5.3)) * (1. - puddle * .45);
        #endif
      #endif`);
    put('#include <roughnessmap_fragment>', '#ifndef HUMAN\n roughnessFactor = phR < 0. ? vM.x : vM.x * mix(1., phR * 1.25, .8); if (uHi > .5) roughnessFactor = clamp(roughnessFactor + (g_n(tp * 5.) - .5) * .22 * step(.25, vM.x), .05, 1.);\n#ifdef GROUND\n roughnessFactor = mix(roughnessFactor, roughnessFactor * .62, uWet * road); roughnessFactor = mix(roughnessFactor, .06, puddle);\n#endif\n#endif');
    put('#include <metalnessmap_fragment>', mapped ? '' : 'metalnessFactor = vM.y;');
    put('#include <normal_fragment_maps>', `
      #ifndef HUMAN
      if (uHi > .5) { // normal map, projected along whichever axis the surface faces
        #ifdef GROUND
          vec2 g = (texture2D(tNorm, tp * .42).rg + texture2D(tNorm, tp * .13).ba - 1.) * .85 * (1. - uWet * .45) * (1. - puddle * .93) * (phR < 0. ? 1. : .35);
        #else
          vec2 g = (texture2D(tNorm, tp * 1.15).rg * 2. - 1.) * .55 * smoothstep(.25, .85, rough0) * step(phR, 0.);
        #endif
        vec3 dn = aN.y > aN.x && aN.y > aN.z ? vec3(g.x, 0., g.y) : aN.x > aN.z ? vec3(0., g.y, g.x) : vec3(g, 0.);
        normal = normalize(normal + mat3(viewMatrix) * dn * far * .8);
      }
      #if LITE < 2
      normal = normalize(normal + normalMatrix * phN * (1. - puddle) * mix(.35, 1.15, far));
      #endif
      #endif`);
    lighten(s, kind, `
      #if RICH > 0
        if (uCaus > .01 && vW.y < 2.4 && vD < 60.) { float ck = smoothstep(2.4, -.6, vW.y) * smoothstep(5.6, 7.5, abs(vW.x)); // light thrown up by the water
        #ifdef GROUND
          ck *= smoothstep(-.12, -.5, vW.y) * 1.6;
        #endif
        if (ck > .01) reflectedLight.directDiffuse += Lc * diffuseColor.rgb * g_caus(wp * .85 + vW.y * .6, uT * .8) * ck * uCaus * .9; }
      #endif
      ${kind === 'PICKUP' ? 'totalEmissiveRadiance += diffuseColor.rgb * 1.1;' : ''} totalEmissiveRadiance += diffuseColor.rgb * max(0., vM.w) * uGlow;`); if (kind === 'VEHICLE' || lite > 1) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', '');
    if (kind === 'GROUND') s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
      if (puddle > .01) { vec2 q = gl_FragCoord.xy / uRes; vec3 mir = uRefl > .5 ? texture2D(tRefl, vec2(1. - q.x, q.y) + (normal.xy) * .012).rgb : uSky; float f = .16 + .84 * pow(1. - saturate(dot(normal, normalize(vViewPosition))), 3.); outgoingLight = mix(outgoingLight, mir, puddle * f); }
      #include <opaque_fragment>`);
  };
  return m;
}
// Leaves: cut out of a photo, lit through from behind, and moved by the wind.
const LEAF = new THREE.MeshStandardMaterial({ map: texPix, vertexColors: true, side: THREE.DoubleSide, alphaTest: .42, roughness: .62, metalness: 0, envMapIntensity: .5 });
LEAF.defines = { ...LEAF.defines, LITE: 1, RICH: 0 }; LEAF.defines.FAR = 1; SURF.push(LEAF);
LEAF.customProgramCacheKey = () => 'leaf';
LEAF.onBeforeCompile = s => {
  share(s, 'attribute float aSway; uniform float uT;'); const put = (a, b) => { s.fragmentShader = s.fragmentShader.replace(a, a + '\n' + b); };
  s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    vec3 o_ = (modelMatrix * vec4(0., 0., 0., 1.)).xyz; float w_ = sin(uT * 1.7 + position.x * .7 + position.z * .5 + o_.x) + .5 * sin(uT * 3.9 + position.y * 1.3 + o_.x * 2.); transformed += vec3(w_ * .07, w_ * .035, cos(uT * 1.3 + position.y) * .05) * aSway;`);
  s.fragmentShader = 'uniform float uClip; uniform vec2 uFade; varying float vD; uniform vec3 uSky; varying vec3 vW;\n' + s.fragmentShader.replace('void main() {', 'void main() { if (vW.y < uClip) discard; ' + FADE).replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;');
  put('#include <map_fragment>', 'vec2 px_ = vMapUv * vec2(2048., 1024.); vec2 dx_ = dFdx(px_), dy_ = dFdy(px_); diffuseColor.a *= 1. + max(0., .5 * log2(max(dot(dx_, dx_), dot(dy_, dy_)))) * .28;');
  lighten(s, 'LEAF');
};
const MAT = surface('PROP'), GMAT = surface('GROUND');

/* ---------- sky and water ---------- */
const skyM = new THREE.ShaderMaterial({ depthWrite: false, uniforms: { top: v1(new THREE.Color()), bot: v1(new THREE.Color()), sc: v1(new THREE.Color()), asp: v1(1), t: U.uT, hz: v1(0), mir: v1(0), at: v1(new THREE.Vector3(.42, .42, .3)) },
  vertexShader: 'varying vec2 v; void main(){ v = position.xy; gl_Position = vec4(position.xy, 1., 1.); }',
  fragmentShader: `varying vec2 v; uniform vec3 top, bot, sc, at; uniform float asp, t, hz, mir; ${NOISE}
    void main(){ float up = mir > .5 ? abs(v.y - hz) : max(0., v.y - hz); vec3 c = mix(bot, top, smoothstep(0., .85, up)); vec2 p = vec2((mir > .5 ? -v.x : v.x) * asp, up);
      float d = distance(p, vec2(at.x * min(asp, 1.2), at.y)); float clr = 1. - at.z; c += sc * (exp(-d * 5.) * .55 + exp(-d * 1.8) * .12) * (.35 + .65 * clr); c += sc * vec3(1., .93, .78) * smoothstep(.105, .09, d) * 5. * clr;
      vec2 q = vec2(p.x * 1.6 + t * .012, up * 5.); float k = g_fbm(q + g_n(q * 1.7) * .5), a = smoothstep(.62 - at.z * .36, .82 - at.z * .3, k) * smoothstep(.05, .4, up), lit = smoothstep(.75, .45, g_fbm(q + vec2(.12, .16)));
      c = mix(c, mix(bot * .72 + top * .2, vec3(1.02) + sc * exp(-d * 2.5) * .7, .35 + .65 * lit), a * .85); gl_FragColor = vec4(c, 1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
const waterM = new THREE.ShaderMaterial({ uniforms: { ...U, a: v1(new THREE.Color()), b: v1(new THREE.Color()), fogC: v1(new THREE.Color()) },
  vertexShader: 'uniform vec2 bend; varying vec3 w; varying float f; void main(){ vec4 mvPosition = modelViewMatrix * vec4(position, 1.); w = (modelMatrix * vec4(position, 1.)).xyz; f = -mvPosition.z;' + BEND_GLSL + '}',
  fragmentShader: `uniform vec3 a, b, fogC, uSky, uSun, uSunDir; uniform sampler2D tNorm, tRefl; uniform vec2 uRes; uniform float uT, uDist, uWc, uRefl, uCaus; uniform vec2 uFog; varying vec3 w; varying float f; ${NOISE}
    void main(){ vec2 p = vec2(w.x, w.z - uDist); vec3 V = normalize(cameraPosition - w); float near = smoothstep(130., 12., f);
      vec2 n = (texture2D(tNorm, p * .05 + uT * vec2(.011, .017)).ba * 2. - 1.) + (texture2D(tNorm, p * .13 - uT * vec2(.02, .009)).ba * 2. - 1.) * .7; n *= mix(.35, 1., near);
      vec3 N = normalize(vec3(n.x * .3, 1., n.y * .3)); float fr = .04 + .96 * pow(1. - max(0., dot(N, V)), 4.);
      vec2 q = gl_FragCoord.xy / uRes; vec3 mir = uRefl > .5 ? texture2D(tRefl, clamp(vec2(1. - q.x, q.y) + vec2(n.x, abs(n.y)) * .035, .002, .998)).rgb : mix(fogC, uSky, .4);
      vec3 body = mix(a * .55, b * .8, .32 + .3 * g_fbm(p * .16 + n * .4)); // see-through colour, with caustics dancing on the bed below
      if (uWc > .5) { vec2 bed = p - V.xz / max(.2, V.y) * .8; body += uSun * b * g_caus(bed * .75 + n * .35, uT * .8) * .85 * uCaus * near; }
      vec3 c = mix(body, mir, clamp(fr, 0., .92)); vec3 H = normalize(V + uSunDir); c += uSun * pow(max(0., dot(N, H)), 260.) * 9. * near;
      c = mix(c, fogC, smoothstep(uFog.x, uFog.y, f)); gl_FragColor = vec4(c, 1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });

/* ---------- quality ---------- */
const QUAL = [ // lod: how near before full detail; view: how far things are drawn; sh: size of the shadowed area, how far ahead it sits, how far off things still cast
  { name: 'Fast', dpr: 1.25, pix: 1.1e6, direct: 1, lite: 2, ms: 0, hi: 0, map: 768, sh: [22, -10], taps: 4, ao: 0, refl: 0, fog: 0, bloom: 0, casters: 0, lod: [16, 48], view: 135, mist: [42, 134] },
  { name: 'High', dpr: 1.5, pix: 1.6e6, lite: 1, ms: 2, hi: 0, wc: 1, map: 1280, sh: [28, -15], taps: 4, ao: 6, refl: .28, skip: 1, fog: 7, fs: .25, bloom: 4, casters: 36, lod: [24, 70], view: 162, mist: [50, 162] },
  { name: 'Ultra', dpr: 2, pix: 2.2e6, lite: 1, rich: 1, ms: devicePixelRatio > 1.4 ? 2 : 4, hi: 1, wc: 1, map: 2048, sh: [34, -20], taps: 7, ao: 7, refl: .4, skip: 1, fog: 9, fs: .28, bloom: 5, casters: 44, lod: [40, 95], view: 192, mist: [56, 190] },
];
// Fast draws straight to the screen, so the film-style grade happens as each thing is drawn
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace(/vec3 CustomToneMapping\( vec3 color \) \{ return color; \}/, `vec3 CustomToneMapping(vec3 c) {
  c = max(vec3(0.), mix(vec3(dot(c, vec3(.2126, .7152, .0722))), c, 1.22)); const mat3 I = mat3(.59719, .076, .0284, .35458, .90834, .13383, .04823, .01566, .83777), O = mat3(1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602);
  c = I * (c * toneMappingExposure / .6); c = (c * (c + .0245786) - .000090537) / (c * (.983729 * c + .432951) + .238081); return clamp(O * c, 0., 1.); }`);

/* ---------- lighter copies of a model for the distance: same points, fewer triangles ---------- */
function thin(g, step, fine, size) {
  const parts = g.userData.parts; let I = [], fixed = -1;
  if (parts) { // whole fronds first, bending less smoothly; then loose sprays in shuffled order, so any number can be left off the end
    let h = 7; const cards = []; for (const p of parts) if (p.length === 4) { h = (h * 16807) % 2147483647; cards.push([h, p]); } else { const n = p.length / 3 - 1, st = step ? step === 1 ? Math.max(1, n >> 2) : Math.max(1, n >> 1) : 1; let a = 0; while (a < n) { const c = Math.min(n, a + st); for (const q of [0, 1]) I.push(p[a * 3 + q], p[a * 3 + q + 1], p[c * 3 + q + 1], p[a * 3 + q], p[c * 3 + q + 1], p[c * 3 + q]); a = c; } }
    fixed = I.length; cards.sort((a, c) => a[0] - c[0]); for (const [, p] of cards) I.push(p[0], p[1], p[2], p[0], p[2], p[3]);
  }
  else { // join points that share a small cell and face the same way
    const cell = size || (fine ? [.042, .13] : [.055, .15])[step - 1], P = g.attributes.position.array, N = g.attributes.normal.array, uv = fine && step === 1 && g.attributes.uv, us = uv && uv.normalized ? 1 / 65535 : 1, uw = v => Math.min(15, Math.max(0, v * us * 16 | 0)), n = P.length / 3, rep = new Uint32Array(n), M = new Map(), q = v => Math.round(v / cell) + 4096; // up to 8192 cells a side
    for (let i = 0; i < n; i++) { const a = i * 3, x = N[a], y = N[a + 1], z = N[a + 2], X = Math.abs(x), Y = Math.abs(y), Z = Math.abs(z), f = fine ? 0 : Y >= X && Y >= Z ? (y > 0 ? 0 : 1) : X > Z ? (x > 0 ? 2 : 3) : z > 0 ? 4 : 5, k = ((q(P[a]) * 8192 + q(P[a + 1])) * 8192 + q(P[a + 2])) * 6 + f + (uv ? (uw(uv.array[i * 2]) * 16 + uw(uv.array[i * 2 + 1])) * 3298534883328 : 0), r = M.get(k); // characters also keep the seams of their painted clothes 
 if (r === undefined) { M.set(k, i); rep[i] = i; } else rep[i] = r; }
    const ix = g.index?.array, T = ix ? ix.length : n; for (let i = 0; i < T; i += 3) { const a = rep[ix ? ix[i] : i], c = rep[ix ? ix[i + 1] : i + 1], d = rep[ix ? ix[i + 2] : i + 2]; if (a !== c && c !== d && a !== d) I.push(a, c, d); }
  }
  const o = new THREE.BufferGeometry(); for (const k in g.attributes) o.setAttribute(k, g.attributes[k]); o.setIndex(g.attributes.position.count > 65535 ? new THREE.BufferAttribute(new Uint32Array(I), 1) : new THREE.BufferAttribute(new Uint16Array(I), 1)); o.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 99); o.fixed = fixed; return o;
}
const sizeOf = g => (g.index ? g.index.count : g.attributes.position.count) / 3;
// how much of a plant to draw is set just before it is drawn, as copies share one shape
function ration() { const g = this.geometry; if (g.fixed >= 0) g.setDrawRange(0, g.fixed + Math.ceil((g.index.count - g.fixed) / 6 * (this.keep ?? 1)) * 6); }
function slim(root) { root.traverse(m => { const g = m.isMesh && m.geometry; if (!g || m.isInstancedMesh || g.userData.lods || sizeOf(g) < 260 && !g.userData.parts) return; if (g.userData.parts) { g.userData.lods = [thin(g, 0), thin(g, 1), thin(g, 2)]; delete g.userData.parts; return; } const fine = !!m.material.defines?.CHAR, a = thin(g, 1, fine), c = thin(g, 2, fine); g.userData.lods = [g, sizeOf(a) < sizeOf(g) * .85 ? a : g, c]; delete g.userData.parts; }); }

/* ---------- screen effects ---------- */
function makePost(R, scene, cam, sun, hide, far) {
  let q = QUAL[1], W = 1, H = 1, odd = 0, main, refl, ao, ao2, fog, fog2, chain = [];
  const HF = THREE.HalfFloatType, rt = (w, h, o = {}) => new THREE.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), { type: HF, depthBuffer: false, ...o });
  const tri = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))); tri.frustumCulled = false; const S2 = new THREE.Scene(), C2 = new THREE.Camera(); S2.add(tri);
  const P = { tD: v1(null), pj: v1(new THREE.Vector4()), px: v1(new THREE.Vector2()), bend: U.bend };
  const pass = (uni, frag, o = {}) => new THREE.ShaderMaterial({ uniforms: { ...P, ...uni }, depthTest: false, depthWrite: false, ...o, vertexShader: 'varying vec2 v; void main(){ v = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `varying vec2 v; uniform sampler2D tD; uniform vec4 pj; uniform vec2 px, bend; // pj: tan of half fov x and y, near, far
      float vz(vec2 u){ return pj.z * pj.w / (pj.w - texture2D(tD, u).r * (pj.w - pj.z)); } vec3 vp(vec2 u){ float z = vz(u); return vec3((u * 2. - 1.) * pj.xy * z, -z); }
      float ign(vec2 p){ return fract(52.9829 * fract(dot(p, vec2(.06711, .00584)))); }\n` + frag });
  const run = (m, to) => { tri.material = m; R.setRenderTarget(to); R.render(S2, C2); };

  // ambient occlusion: darkens creases and contact points, from the depth image alone
  const aoM = pass({ n: v1(9) }, `uniform float n; void main(){ vec3 p = vp(v); float z = -p.z; if (z > 80.) { gl_FragColor = vec4(1.); return; }
      vec3 r = vp(v + vec2(px.x, 0.)) - p, l = p - vp(v - vec2(px.x, 0.)), u = vp(v + vec2(0., px.y)) - p, d = p - vp(v - vec2(0., px.y)); vec3 N = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(u.z) < abs(d.z) ? u : d));
      float a = ign(gl_FragCoord.xy) * 6.2832, o = 0., rad = min(.85 / z, .16);
      for (int i = 0; i < 14; i++) { if (float(i) >= n) break; float t = (float(i) + .5) / n, k = a + t * 6.2832 * 5.; vec2 s = v + vec2(cos(k), sin(k)) * rad * t / pj.xy * .5; vec3 e = vp(s) - p; float dd = dot(e, e); o += max(0., dot(e, N) - .012 * z * .25 - .015) / (dd + .02) * step(dd, .9); }
      gl_FragColor = vec4(vec3(mix(clamp(1. - o * 1.15 / n, .18, 1.), 1., smoothstep(35., 80., z))), 1.); }`);
  // a small blur that respects edges, to clean the grain from the two passes that sample sparsely
  const blurM = pass({ t: v1(null) }, `uniform sampler2D t; void main(){ float z = vz(v), w = 0.; vec4 c = vec4(0.); for (int x = -2; x < 2; x++) for (int y = -2; y < 2; y++) { vec2 u = v + (vec2(x, y) + .5) * px; float k = exp(-abs(vz(u) - z) / (.04 * z + .05)) + .001; c += texture2D(t, u) * k; w += k; } gl_FragColor = c / w; }`);
  // volumetric fog: walks each view ray through drifting mist, checking the shadow map for shafts of light
  const fogM = pass({ sh: v1(null), sm: v1(new THREE.Matrix4()), inv: v1(new THREE.Matrix4()), n: v1(12), den: v1(1), amb: v1(new THREE.Color()), sunC: v1(new THREE.Color()), sd: v1(new THREE.Vector3()), t: U.uT, dist: U.uDist },
    `#include <packing>\n${NOISE} uniform sampler2D sh; uniform mat4 sm, inv; uniform float n, den, t, dist; uniform vec3 amb, sunC, sd;
    void main(){ float z = min(vz(v), 95.), dt = 1. / n, j = ign(gl_FragCoord.xy), T = 1.; vec3 ray = vec3((v * 2. - 1.) * pj.xy, -1.), S = vec3(0.); float ph = .22 + 1.5 * pow(max(0., dot(normalize(ray), sd)), 5.);
      for (int i = 0; i < 24; i++) { if (float(i) >= n) break; float k = (float(i) + j) * dt, d = z * k * k, st = 2. * z * k * dt; vec3 q = ray * d; float bz = max(0., d - 6.); q.xy -= bend * bz * bz; vec3 w = (inv * vec4(q, 1.)).xyz;
        float g = g_n(vec2(w.x, w.z - dist) * .11 + vec2(t * .12, t * .05) + w.y * .16) * .65 + g_n(vec2(w.x, w.z - dist) * .31 - t * .1 + w.y * .3) * .35; float dn = den * .0048 * smoothstep(2., 16., d) * exp(-max(0., w.y + .5) * .16) * smoothstep(.12, .95, g) * 2.;
        vec4 c = sm * vec4(w, 1.); vec3 s = c.xyz / c.w; float lit = 1.; if (s.x > 0. && s.x < 1. && s.y > 0. && s.y < 1. && s.z < 1.) lit = step(s.z - .004, unpackRGBAToDepth(texture2D(sh, s.xy)));
        float a = 1. - exp(-dn * st); S += T * a * (amb * .6 + sunC * lit * ph * 1.15); T *= 1. - a; }
      gl_FragColor = vec4(S, T); }`);
  // bloom: keep what is brighter than white, shrink it in steps, then add it back up
  const brightM = pass({ t: v1(null) }, `uniform sampler2D t; void main(){ vec3 c = vec3(0.); for (int i = 0; i < 4; i++) { vec3 s = min(texture2D(t, v + (vec2(i & 1, i >> 1) - .5) * px * 2.).rgb, 9.); float l = max(s.r, max(s.g, s.b)); c += s * smoothstep(1.7, 3.2, l) / (1. + l * .12); } gl_FragColor = vec4(c * .25, 1.); }`);
  const downM = pass({ t: v1(null) }, `uniform sampler2D t; void main(){ vec3 c = texture2D(t, v).rgb * .25; for (int i = 0; i < 4; i++) { vec2 o = vec2(i & 1, i >> 1) * 2. - 1.; c += texture2D(t, v + o * px).rgb * .125 + texture2D(t, v + o * px * 2.).rgb * .0625; } gl_FragColor = vec4(c, 1.); }`);
  const upM = pass({ t: v1(null) }, `uniform sampler2D t; void main(){ vec3 c = texture2D(t, v).rgb * .25; for (int i = 0; i < 4; i++) { vec2 o = vec2(i & 1, i >> 1) * 2. - 1.; c += texture2D(t, v + o * px).rgb * .0625 + texture2D(t, v + (i < 2 ? vec2(o.x, 0.) : vec2(0., o.x)) * px).rgb * .125; } gl_FragColor = vec4(c, 1.); }`, { blending: THREE.AdditiveBlending, transparent: true });
  // the final grade: occlusion, fog, bloom, then ACES filmic tone mapping
  const outM = pass({ t: v1(null), a: v1(null), f: v1(null), b: v1(null), on: v1(new THREE.Vector3()), ex: v1(.92) }, `uniform sampler2D t, a, f, b; uniform vec3 on; uniform float ex;
    vec3 aces(vec3 c){ const mat3 I = mat3(.59719, .076, .0284, .35458, .90834, .13383, .04823, .01566, .83777), O = mat3(1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602); c = I * (c * ex / .6); c = (c * (c + .0245786) - .000090537) / (c * (.983729 * c + .432951) + .238081); return clamp(O * c, 0., 1.); }
    void main(){ vec3 c = texture2D(t, v).rgb; if (on.x > 0.) c *= mix(vec3(1.), texture2D(a, v).rrr, on.x); if (on.y > 0.) { vec4 g = texture2D(f, v); c = c * g.a + g.rgb; } if (on.z > 0.) c += texture2D(b, v).rgb * on.z;
      float l = dot(c, vec3(.2126, .7152, .0722)); c = max(vec3(0.), mix(vec3(l), c, 1.22)); c = aces(c); c = mix(c * 12.92, 1.055 * pow(max(c, vec3(.0001)), vec3(1. / 2.4)) - .055, step(.0031308, c));
      vec2 e = v - .5; c *= 1. - dot(e, e) * .32; c += (ign(gl_FragCoord.xy) - .5) / 255.; gl_FragColor = vec4(c, 1.); }`);

  const cam2 = new THREE.PerspectiveCamera(); cam2.matrixAutoUpdate = cam2.matrixWorldAutoUpdate = false; const M = new THREE.Matrix4(), FX = new THREE.Matrix4().makeScale(-1, 1, 1);
  function build() {
    [main, refl, ao, ao2, fog, fog2, ...chain].forEach(x => { x?.depthTexture?.dispose(); x?.dispose(); }); refl = ao = ao2 = fog = fog2 = null; chain = []; if (q.direct) return;
    const d = new THREE.DepthTexture(W, H, THREE.UnsignedIntType); main = rt(W, H, { depthBuffer: true, samples: q.ms, depthTexture: d });
    if (q.refl) refl = rt(W * q.refl, H * q.refl, { depthBuffer: true }); if (q.ao) { ao = rt(W / 2, H / 2); ao2 = rt(W / 2, H / 2); } if (q.fog) { fog = rt(W * q.fs, H * q.fs); fog2 = rt(W * q.fs, H * q.fs); } for (let i = 0; i < q.bloom; i++) chain.push(rt(W >> i + 1, H >> i + 1));
  }
  return {
    set(quality) { q = quality; U.uHi.value = q.hi; U.uWc.value = q.wc || 0; U.uFog.value.set(...q.mist); U.uFade.value.set(q.view * .72, q.view); Object.assign(this.fx, { ao: 1, fog: 1, bloom: 1, refl: 1 });
      { const [h, z] = q.sh, c = sun.shadow.camera; Object.assign(c, { left: -h, right: h, top: h, bottom: -h, near: -30, far: 110 }); c.updateProjectionMatrix(); sun.target.position.z = z; sun.position.z = z - 18; } scene.fog.near = q.mist[0]; scene.fog.far = q.mist[1]; setLite(q.lite, q.rich || 0); R.toneMapping = q.direct ? THREE.CustomToneMapping : THREE.NoToneMapping; R.toneMappingExposure = .92; U.uTaps.value = q.taps; if (sun.shadow.mapSize.x !== q.map) { sun.shadow.mapSize.set(q.map, q.map); sun.shadow.map?.dispose(); sun.shadow.map = null; } },
    size(w, h) { W = w; H = h; build(); }, fog: fogM.uniforms, out: outM.uniforms, get q() { return q; }, fx: { ao: 1, fog: 1, bloom: 1, refl: 1 },
    render(mirrorY) {
      const fx = this.fx; R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = true; cam.updateMatrixWorld();
      if (q.direct) { U.uRefl.value = 0; U.uRes.value.set(W, H); R.setRenderTarget(null); R.clear(); R.render(scene, cam); return; }
      const mirror = refl && fx.refl && mirrorY !== null; U.uRefl.value = mirror ? 1 : 0;
      if (mirror && !(q.skip && ++odd % 2)) { // High refreshes the mirror every other frame
       U.uRefl.value = 0; // planar reflection: draw the world again, mirrored in the water
        cam2.projectionMatrix.copy(cam.projectionMatrix); cam2.projectionMatrixInverse.copy(cam.projectionMatrixInverse); M.set(1, 0, 0, 0, 0, -1, 0, 2 * mirrorY, 0, 0, 1, 0, 0, 0, 0, 1);
        cam2.matrixWorldInverse.copy(FX).multiply(cam.matrixWorldInverse).multiply(M); cam2.matrixWorld.copy(cam2.matrixWorldInverse).invert(); const out = [...hide, ...far()], keep = out.map(o => o.visible); out.forEach(o => { o.visible = false; });
        U.tRefl.value = texPix; U.uClip.value = mirrorY + .03; U.bend.value.x *= -1; skyM.uniforms.mir.value = 1; U.uHi.value = 0; R.setRenderTarget(refl); R.clear(); R.render(scene, cam2);
        U.bend.value.x *= -1; U.uClip.value = -99; skyM.uniforms.mir.value = 0; U.uHi.value = q.hi; out.forEach((o, i) => { o.visible = keep[i]; }); U.tRefl.value = refl.texture; U.uRefl.value = 1;
      }
      U.uRes.value.set(W, H); R.setRenderTarget(main); R.clear(); R.render(scene, cam);
      const ty = Math.tan(cam.fov * Math.PI / 360); P.pj.value.set(ty * cam.aspect, ty, cam.near, cam.far); P.tD.value = main.depthTexture;
      if (ao && fx.ao) { P.px.value.set(2 / W, 2 / H); aoM.uniforms.n.value = q.ao; run(aoM, ao); blurM.uniforms.t.value = ao.texture; run(blurM, ao2); }
      if (fog && fx.fog && sun.shadow.map) { P.px.value.set(1 / fog.width, 1 / fog.height); const u = fogM.uniforms; u.n.value = q.fog; u.sh.value = sun.shadow.map.texture; u.sm.value.copy(sun.shadow.matrix); u.inv.value.copy(cam.matrixWorld); run(fogM, fog); blurM.uniforms.t.value = fog.texture; run(blurM, fog2); }
      if (chain.length && fx.bloom) { let src = main; chain.forEach((c, i) => { const m = i ? downM : brightM; P.px.value.set(1 / src.width, 1 / src.height); m.uniforms.t.value = src.texture; run(m, c); src = c; }); const ac = R.autoClear; R.autoClear = false; for (let i = chain.length - 1; i > 0; i--) { P.px.value.set(1 / chain[i].width, 1 / chain[i].height); upM.uniforms.t.value = chain[i].texture; run(upM, chain[i - 1]); } R.autoClear = ac; }
      const o = outM.uniforms; o.t.value = main.texture; o.a.value = ao2?.texture || texPix; o.f.value = fog2?.texture || texPix; o.b.value = chain[0]?.texture || texPix; o.on.value.set(ao && fx.ao ? .9 : 0, fog && fx.fog ? 1 : 0, chain.length && fx.bloom ? .3 : 0); run(outM, null);
    },
  };
}
// light arriving from the sky itself, one small environment map per place
function makeEnv(R, z) {
  const s = new THREE.Scene(), m = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { t: v1(new THREE.Color(z.sky[0])), b: v1(new THREE.Color(z.sky[1])), g: v1(new THREE.Color(z.ground)), s: v1(new THREE.Color(z.sun)) }, vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying vec3 p; uniform vec3 t, b, g, s; void main(){ vec3 d = normalize(p); vec3 c = d.y > 0. ? mix(b, t, smoothstep(0., .8, d.y)) : mix(b * .6, g * .35, smoothstep(0., -.25, d.y)); c += s * pow(max(0., dot(d, normalize(vec3(.6, .55, -.7)))), 40.) * 5.; gl_FragColor = vec4(c, 1.); }' });
  const o = new THREE.Mesh(new THREE.SphereGeometry(10, 24, 16), m); s.add(o); const p = new THREE.PMREMGenerator(R), e = p.fromScene(s, .03).texture; p.dispose(); o.geometry.dispose(); m.dispose(); return e;
}
