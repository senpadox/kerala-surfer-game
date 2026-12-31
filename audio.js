// All sound is synthesised: a chenda-and-ilathalam beat with a pipe melody in Mohanam raga.
const Sound = (() => {
  let ac, out, music, noise, timer, step = 0, next = 0, bpm = 112, playing = false, muted = false;
  const SA = 293.66, sc = [0, 2, 4, 7, 9]; // S R G P D
  const hz = d => SA * 2 ** ((sc[((d % 5) + 5) % 5] + 12 * Math.floor(d / 5)) / 12);
  const PH = [[0, , 1, 2, , 3, 2, , 4, , 3, , 2, , 1, ,], [5, , 4, 3, , 4, 5, , 7, , 5, , 4, , 3, ,], [2, , 3, 4, , 5, 4, 3, 2, , 1, , 0, , , ,], [7, 6, 5, , 4, , 5, 4, 3, , 2, 1, 0, , , ,]];
  const ORDER = [0, 0, 2, 2, 1, 1, 3, 2];
  const start = () => {
    if (ac) { ac.resume(); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    ac = new A(); out = ac.createGain(); out.gain.value = muted ? 0 : .8; const cmp = ac.createDynamicsCompressor(); out.connect(cmp).connect(ac.destination);
    music = ac.createGain(); music.gain.value = .5; music.connect(out);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; makeBeds(); setInterval(life, 420);
  };
  const tone = (f0, f1, t, dur, vol, type = 'sine', dst = out, att = .004) => {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g).connect(dst); o.start(t); o.stop(t + dur + .02);
  };
  const hiss = (t, dur, vol, f, q = 1, type = 'bandpass', dst = out) => {
    const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; b.type = type; b.frequency.value = f; b.Q.value = q;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(b).connect(g).connect(dst); s.start(t, Math.random() * .5, dur + .02);
  };
  const chenda = (t, v, hi) => { tone(hi ? 420 : 210, hi ? 260 : 90, t, hi ? .07 : .16, .5 * v, 'triangle', music); hiss(t, .04, .5 * v, hi ? 2600 : 1300, 1.2, 'bandpass', music); };
  const cymbal = (t, v) => { hiss(t, .22, .16 * v, 7800, 2.5, 'bandpass', music); tone(3150, 3120, t, .2, .025 * v, 'square', music); };
  const pipe = (t, d, dur) => {
    const f = hz(d), o = ac.createOscillator(), l = ac.createBiquadFilter(), g = ac.createGain(), v = ac.createOscillator(), vg = ac.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(f * .95, t); o.frequency.exponentialRampToValueAtTime(f, t + .05); v.frequency.value = 5.8; vg.gain.value = f * .009; v.connect(vg).connect(o.frequency);
    l.type = 'lowpass'; l.frequency.value = 1900; l.Q.value = 2; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.085, t + .03); g.gain.setValueAtTime(.075, t + dur * .7); g.gain.linearRampToValueAtTime(.0001, t + dur);
    o.connect(l).connect(g).connect(music); o.start(t); v.start(t); o.stop(t + dur + .03); v.stop(t + dur + .03);
  };
  const HI = [1, 0, .5, .6, 1, 0, .6, 0, 1, .4, .5, .6, 1, 0, .8, .8], LO = [1, 0, 0, 0, 0, 0, .8, 0, 1, 0, 0, 0, .7, 0, 0, .4];
  const tick = () => {
    if (!playing || ac.state !== 'running') return;
    const s16 = 60 / bpm / 4; if (next < ac.currentTime - .2) next = ac.currentTime + .05;
    while (next < ac.currentTime + .14) {
      const i = step % 16, bar = step / 16 | 0, ph = PH[ORDER[bar % 8]], n = ph[i];
      if (HI[i]) chenda(next, HI[i] * .6, true); if (LO[i]) chenda(next, LO[i], false); if (i % 4 === 0) cymbal(next, i ? .7 : 1.2); if (bar % 4 === 3 && i > 11) chenda(next + s16 / 2, .5, true);
      if (n !== undefined && bar % 16 > 1) { let k = 1; while (i + k < 16 && ph[i + k] === undefined) k++; pipe(next, n, s16 * k * .95); }
      if (i === 0) tone(SA / 2, SA / 2, next, s16 * 15, .05, 'triangle', music, .1);
      step++; next += s16;
    }
  };
  // ---- the sound of each place: soft loops that fade as you move on
  const beds = {}; let want = {}, birdT = 0;
  const bed = (name, f, type, q_, lfo, depth) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(), w = ac.createGain(); s.buffer = noise; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q_; g.gain.value = 0; w.gain.value = 1 - depth; const o = ac.createOscillator(), od = ac.createGain(); o.frequency.value = lfo; od.gain.value = depth; o.connect(od).connect(w.gain); s.connect(b).connect(w).connect(g).connect(out); s.start(0, Math.random()); o.start(); beds[name] = g; };
  const makeBeds = () => { bed('waves', 420, 'lowpass', .4, .13, .75); bed('water', 700, 'bandpass', .6, .4, .3); bed('rain', 5200, 'highpass', .3, .21, .12); bed('falls', 620, 'lowpass', .3, .3, .1); bed('breeze', 900, 'bandpass', .5, .09, .8); bed('city', 240, 'lowpass', .6, .17, .4); bed('crowd', 620, 'bandpass', .9, .6, .35); };
  const LV = { waves: .20, water: .05, rain: .055, falls: .20, breeze: .035, city: .16, crowd: .10 };
  const life = () => { // birds, crickets and temple bells, now and then
    if (!ac || muted || ac.state !== 'running') return; const t = ac.currentTime + .02, R = Math.random; for (const k in beds) beds[k].gain.setTargetAtTime((want[k] || 0) * LV[k], ac.currentTime, .9);
    if (R() < (want.birds || 0) * .34) { const f = 2300 + R() * 1700, n = 2 + (R() * 4 | 0); for (let i = 0; i < n; i++) tone(f * (1 + R() * .12), f * (.82 + R() * .3), t + i * (.09 + R() * .03), .07, .022, 'sine'); }
    if (R() < (want.crickets || 0) * .7) for (let i = 0; i < 7; i++) tone(4300, 4250, t + i * .045, .03, .009, 'triangle');
    if (R() < (want.bells || 0) * .13) for (const [m, v] of [[1, .05], [2.76, .025], [5.4, .012]]) tone(620 * m, 618 * m, t, 1.7, v, 'sine');
  };
  const fx = {
    coin: (t, n = 0) => { const f = hz(8 + n % 8); tone(f, f, t, .09, .12, 'triangle'); tone(f * 1.5, f * 1.5, t + .05, .14, .1, 'triangle'); },
    jump: t => { tone(300, 640, t, .16, .16, 'triangle'); }, slide: t => hiss(t, .28, .3, 900, .8), land: t => tone(130, 60, t, .09, .25), swipe: t => hiss(t, .09, .12, 2400, 1),
    power: t => [0, 2, 4, 5, 7].forEach((d, i) => tone(hz(d), hz(d), t + i * .06, .18, .16, 'triangle')), bump: t => { tone(170, 60, t, .2, .5, 'square'); hiss(t, .15, .4, 500); },
    crash: t => { tone(150, 40, t, .4, .6, 'sawtooth'); hiss(t, .5, .6, 700, .6); cymbal(t, 4); }, horn: t => { for (const f of [392, 494]) { tone(f, f, t, .16, .07, 'sawtooth'); tone(f * 1.19, f * 1.19, t + .18, .22, .07, 'sawtooth'); } },
    clang: t => { for (const [m, v] of [[1, .16], [2.3, .1], [3.9, .06]]) tone(880 * m, 870 * m, t, .35, v, 'triangle'); tone(880, 870, t + .16, .3, .12, 'triangle'); }, boom: t => { tone(120, 38, t + .12, .5, .16); hiss(t + .12, .7, .10, 500, .5); hiss(t + .3, .5, .03, 5200, .6, 'highpass'); },
    goal: t => [0, 4, 5, 7, 9, 10].forEach((d, i) => tone(hz(d), hz(d), t + i * .09, .3, .16, 'triangle')), tap: t => chenda(t, .8, true), zone: t => { cymbal(t, 4); chenda(t, 1.2, false); chenda(t + .12, 1.2, true); chenda(t + .24, 1.4, false); },
  };
  return {
    start, play(n, a) { if (ac && !muted && ac.state === 'running') fx[n](ac.currentTime + .005, a); },
    music(on) { playing = on; clearInterval(timer); if (on && ac) { next = ac.currentTime + .05; timer = setInterval(tick, 40); } }, restart() { step = 0; }, tempo(b) { bpm = b; },
    place(a2) { want = a2 || {}; },
    mute(m) { muted = m; if (ac) out.gain.setTargetAtTime(m ? 0 : .8, ac.currentTime, .02); },
  };
})();
