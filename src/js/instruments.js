/* Lo-Fi Studio — sintetizadores (teclas, pads, cordas, baixos) e texturas. Web Audio puro. */
(function (root) {
  const LoFi = (root.LoFi = root.LoFi || {});
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

  /* ---------- utilitarios ---------- */
  const caches = new WeakMap();
  function cacheFor(ctx) {
    let c = caches.get(ctx);
    if (!c) { c = {}; caches.set(ctx, c); }
    return c;
  }

  function lcg(seed) {
    let s = seed >>> 0;
    return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
  }

  function noiseBuffer(ctx) {
    const c = cacheFor(ctx);
    if (c.noise) return c.noise;
    const n = ctx.sampleRate * 2;
    const b = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = b.getChannelData(0);
    const r = lcg(1234567);
    for (let i = 0; i < n; i++) d[i] = r() * 2 - 1;
    return (c.noise = b);
  }

  function adsr(g, t, peak, a, decayTau, sustain, dur, relTau) {
    dur = Math.max(dur, a + 0.01);
    g.setValueAtTime(0, t);
    g.linearRampToValueAtTime(peak, t + a);
    g.setTargetAtTime(peak * sustain, t + a, Math.max(0.005, decayTau));
    g.setTargetAtTime(0, t + dur, Math.max(0.005, relTau));
    return t + dur + relTau * 7;
  }

  function osc(ctx, type, freq, t0, t1, detuneCents) {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = freq;
    if (detuneCents) o.detune.value = detuneCents;
    o.start(t0);
    o.stop(t1);
    return o;
  }

  function periodic(ctx, partials) {
    const c = cacheFor(ctx);
    const key = 'pw' + partials.join(',');
    if (c[key]) return c[key];
    const real = new Float32Array(partials.length + 1);
    const imag = new Float32Array(partials.length + 1);
    partials.forEach((a, i) => (imag[i + 1] = a));
    return (c[key] = ctx.createPeriodicWave(real, imag));
  }

  function filt(ctx, type, f, q) {
    const b = ctx.createBiquadFilter();
    b.type = type;
    b.frequency.value = Math.min(f, ctx.sampleRate / 2 - 100);
    if (q != null) b.Q.value = q;
    return b;
  }

  function karplus(ctx, freq, seconds, damp) {
    const c = cacheFor(ctx);
    const key = 'ks' + Math.round(freq * 10) + '_' + damp;
    if (c[key]) return c[key];
    const sr = ctx.sampleRate;
    const n = Math.floor(sr * seconds);
    const buf = ctx.createBuffer(1, n, sr);
    const d = buf.getChannelData(0);
    const N = Math.max(2, Math.round(sr / freq));
    const line = new Float32Array(N);
    const r = lcg(Math.round(freq * 100));
    let prev = 0;
    for (let i = 0; i < N; i++) { const x = r() * 2 - 1; prev = prev * 0.5 + x * 0.5; line[i] = prev; }
    let idx = 0;
    for (let i = 0; i < n; i++) {
      d[i] = line[idx];
      const nx = line[(idx + 1) % N];
      line[idx] = (line[idx] + nx) * 0.5 * damp;
      idx = (idx + 1) % N;
    }
    return (c[key] = buf);
  }

  /* ---------- instrumentos harmonicos / melodicos ---------- */
  // assinatura: (ctx, out, t, midi, dur, vel, p) ; p.tone 0..1 = brilho
  const SYN = {};

  SYN.rhodes = function (ctx, out, t, midi, dur, vel, p) {
    const f = mtof(midi);
    const bright = p.tone != null ? p.tone : 0.5;
    const tau = Math.max(0.5, 2.2 - midi * 0.018);
    const end = t + dur + 1.2;
    const g = ctx.createGain();
    const stop = adsr(g.gain, t, 0.34 * vel, 0.004, tau, 0.02, dur, 0.22);
    const car = osc(ctx, 'sine', f, t, stop);
    const mod = osc(ctx, 'sine', f, t, stop);
    const mg = ctx.createGain();
    const idx = f * (0.9 + bright * 2.2) * (0.5 + vel * 0.7);
    mg.gain.setValueAtTime(idx, t);
    mg.gain.setTargetAtTime(f * 0.12, t, 0.35);
    mod.connect(mg); mg.connect(car.frequency);
    const tine = osc(ctx, 'sine', f * 14, t, t + 0.25);
    const tg = ctx.createGain();
    tg.gain.setValueAtTime(0.05 * vel * (0.4 + bright), t);
    tg.gain.setTargetAtTime(0, t, 0.02);
    tine.connect(tg); tg.connect(g);
    car.connect(g);
    g.connect(out);
    void end;
  };

  SYN.piano = function (ctx, out, t, midi, dur, vel, p) {
    const f = mtof(midi);
    const bright = p.tone != null ? p.tone : 0.5;
    const g = ctx.createGain();
    const lp = filt(ctx, 'lowpass', 900 + bright * 3800 + vel * 1200, 0.5);
    const stop = adsr(g.gain, t, 0.32 * vel, 0.006, Math.max(0.3, 1.5 - midi * 0.012), 0.03, dur, 0.18);
    const wave = periodic(ctx, [1, 0.55, 0.3, 0.16, 0.08, 0.04]);
    [-4, 4].forEach((c) => {
      const o = ctx.createOscillator();
      o.setPeriodicWave(wave);
      o.frequency.value = f;
      o.detune.value = c;
      o.start(t); o.stop(stop);
      o.connect(lp);
    });
    lp.connect(g); g.connect(out);
  };

  SYN.pad = function (ctx, out, t, midi, dur, vel, p) {
    const f = mtof(midi);
    const bright = p.tone != null ? p.tone : 0.4;
    const g = ctx.createGain();
    const lp = filt(ctx, 'lowpass', 400 + bright * 1800, 0.6);
    const stop = adsr(g.gain, t, 0.12 * vel, Math.min(0.9, dur * 0.35), 0.4, 0.85, dur, 0.9);
    [-9, 0, 9].forEach((c) => {
      const o = osc(ctx, 'sawtooth', f, t, stop, c);
      o.connect(lp);
    });
    lp.connect(g); g.connect(out);
  };

  SYN.organ = function (ctx, out, t, midi, dur, vel) {
    const f = mtof(midi);
    const g = ctx.createGain();
    const stop = adsr(g.gain, t, 0.16 * vel, 0.02, 0.2, 0.9, dur, 0.12);
    const o = ctx.createOscillator();
    o.setPeriodicWave(periodic(ctx, [1, 0.5, 0.35, 0.22, 0, 0.12, 0, 0.06]));
    o.frequency.value = f;
    o.start(t); o.stop(stop);
    const lp = filt(ctx, 'lowpass', 2600, 0.4);
    o.connect(lp); lp.connect(g); g.connect(out);
  };

  SYN.guitar = function (ctx, out, t, midi, dur, vel, p) {
    const f = mtof(midi);
    const bright = p.tone != null ? p.tone : 0.5;
    const src = ctx.createBufferSource();
    src.buffer = karplus(ctx, f, 2.4, 0.9965);
    const lp = filt(ctx, 'lowpass', 1200 + bright * 3500, 0.5);
    const g = ctx.createGain();
    const stop = adsr(g.gain, t, 0.9 * vel, 0.001, 5, 1, Math.max(dur, 1.4), 0.25);
    src.start(t); src.stop(stop);
    src.connect(lp); lp.connect(g); g.connect(out);
  };

  SYN.vibes = function (ctx, out, t, midi, dur, vel) {
    const f = mtof(midi);
    const g = ctx.createGain();
    const stop = adsr(g.gain, t, 0.3 * vel, 0.003, 1.3, 0.05, dur, 0.4);
    const a = osc(ctx, 'sine', f, t, stop);
    const b = osc(ctx, 'sine', f * 4, t, t + 0.6);
    const bg = ctx.createGain();
    bg.gain.value = 0.12 * vel;
    bg.gain.setTargetAtTime(0, t, 0.12);
    const trem = ctx.createGain();
    const lfo = osc(ctx, 'sine', 4.6, t, stop);
    const lg = ctx.createGain();
    lg.gain.value = 0.25;
    trem.gain.value = 0.75;
    lfo.connect(lg); lg.connect(trem.gain);
    a.connect(trem); b.connect(bg); bg.connect(trem);
    trem.connect(g); g.connect(out);
  };

  SYN.kalimba = function (ctx, out, t, midi, dur, vel) {
    const f = mtof(midi);
    const g = ctx.createGain();
    const stop = adsr(g.gain, t, 0.38 * vel, 0.002, 0.28, 0.02, Math.min(dur, 0.5), 0.15);
    const a = osc(ctx, 'sine', f, t, stop);
    const b = osc(ctx, 'sine', f * 5.4, t, t + 0.25);
    const bg = ctx.createGain();
    bg.gain.value = 0.1 * vel;
    bg.gain.setTargetAtTime(0, t, 0.04);
    a.connect(g); b.connect(bg); bg.connect(g); g.connect(out);
  };

  SYN.flute = function (ctx, out, t, midi, dur, vel, p) {
    const f = mtof(midi);
    const g = ctx.createGain();
    const stop = adsr(g.gain, t, 0.26 * vel, 0.06, 0.2, 0.8, dur, 0.18);
    const o = osc(ctx, 'triangle', f, t, stop);
    const o2 = osc(ctx, 'sine', f * 2, t, stop);
    const o2g = ctx.createGain(); o2g.gain.value = 0.15;
    const vib = osc(ctx, 'sine', 5.2, t, stop);
    const vg = ctx.createGain();
    vg.gain.setValueAtTime(0, t);
    vg.gain.linearRampToValueAtTime(f * 0.006, t + 0.4);
    vib.connect(vg); vg.connect(o.frequency);
    const n = ctx.createBufferSource();
    n.buffer = noiseBuffer(ctx);
    const bp = filt(ctx, 'bandpass', f * 2, 1.2);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.05 * vel, t);
    ng.gain.setTargetAtTime(0.008, t, 0.1);
    n.start(t, Math.random() * 1.5); n.stop(stop);
    n.connect(bp); bp.connect(ng); ng.connect(g);
    o.connect(g); o2.connect(o2g); o2g.connect(g);
    const lp = filt(ctx, 'lowpass', 1800 + (p.tone || 0.5) * 3000);
    g.connect(lp); lp.connect(out);
  };

  SYN.synth = function (ctx, out, t, midi, dur, vel, p) {
    const f = mtof(midi);
    const bright = p.tone != null ? p.tone : 0.5;
    const g = ctx.createGain();
    const lp = filt(ctx, 'lowpass', 500, 2);
    lp.frequency.setValueAtTime(500 + bright * 1500, t);
    lp.frequency.setTargetAtTime(400 + bright * 500, t, 0.3);
    const stop = adsr(g.gain, t, 0.2 * vel, 0.01, 0.4, 0.5, dur, 0.25);
    osc(ctx, 'sawtooth', f, t, stop, -6).connect(lp);
    osc(ctx, 'square', f, t, stop, 6).connect(lp);
    lp.connect(g); g.connect(out);
  };

  SYN.bell = function (ctx, out, t, midi, dur, vel) {
    const f = mtof(midi);
    const g = ctx.createGain();
    const stop = adsr(g.gain, t, 0.22 * vel, 0.001, 0.9, 0.02, dur, 0.5);
    [[1, 1], [2.76, 0.35], [5.4, 0.18]].forEach(([r, a]) => {
      const o = osc(ctx, 'sine', f * r, t, stop);
      const og = ctx.createGain(); og.gain.value = a;
      o.connect(og); og.connect(g);
    });
    g.connect(out);
  };

  /* ---------- baixos ---------- */
  SYN.sub = function (ctx, out, t, midi, dur, vel) {
    const f = mtof(midi);
    const g = ctx.createGain();
    const stop = adsr(g.gain, t, 0.62 * vel, 0.012, 0.6, 0.7, dur, 0.12);
    const a = osc(ctx, 'sine', f, t, stop);
    const b = osc(ctx, 'triangle', f * 2, t, stop);
    const bg = ctx.createGain(); bg.gain.value = 0.12;
    a.connect(g); b.connect(bg); bg.connect(g); g.connect(out);
  };

  SYN.upright = function (ctx, out, t, midi, dur, vel) {
    const f = mtof(midi);
    const g = ctx.createGain();
    const lp = filt(ctx, 'lowpass', 900, 1);
    lp.frequency.setValueAtTime(1100, t);
    lp.frequency.setTargetAtTime(220, t, 0.12);
    const stop = adsr(g.gain, t, 0.7 * vel, 0.006, 0.38, 0.1, Math.min(dur, 1.2), 0.12);
    osc(ctx, 'triangle', f, t, stop).connect(lp);
    const s = osc(ctx, 'sine', f, t, stop);
    const sg = ctx.createGain(); sg.gain.value = 0.7;
    s.connect(sg); sg.connect(lp);
    lp.connect(g); g.connect(out);
  };

  SYN.synthbass = function (ctx, out, t, midi, dur, vel) {
    const f = mtof(midi);
    const g = ctx.createGain();
    const lp = filt(ctx, 'lowpass', 300, 3);
    lp.frequency.setValueAtTime(900, t);
    lp.frequency.setTargetAtTime(180, t, 0.18);
    const stop = adsr(g.gain, t, 0.5 * vel, 0.005, 0.4, 0.6, dur, 0.1);
    osc(ctx, 'sawtooth', f, t, stop).connect(lp);
    const s = osc(ctx, 'sine', f, t, stop);
    const sg = ctx.createGain(); sg.gain.value = 0.6;
    s.connect(sg); sg.connect(g);
    lp.connect(g); g.connect(out);
  };

  SYN.bass808 = function (ctx, out, t, midi, dur, vel) {
    const f = mtof(midi);
    const g = ctx.createGain();
    const stop = adsr(g.gain, t, 0.75 * vel, 0.004, 1.2, 0.5, dur, 0.2);
    const o = osc(ctx, 'sine', f, t, stop);
    o.frequency.setValueAtTime(f * 2.2, t);
    o.frequency.setTargetAtTime(f, t, 0.03);
    const sat = filt(ctx, 'lowpass', 400, 0.7);
    o.connect(sat); sat.connect(g); g.connect(out);
  };

  const INSTRUMENTS = {
    chords: [
      { id: 'rhodes', label: 'Piano Elétrico (Rhodes)' },
      { id: 'piano', label: 'Piano Suave' },
      { id: 'guitar', label: 'Violão Nylon' },
      { id: 'organ', label: 'Órgão Suave' },
      { id: 'pad', label: 'Pad Quente' },
      { id: 'vibes', label: 'Vibrafone' },
      { id: 'synth', label: 'Sintetizador Analógico' }
    ],
    melody: [
      { id: 'rhodes', label: 'Rhodes' },
      { id: 'kalimba', label: 'Kalimba' },
      { id: 'vibes', label: 'Vibrafone' },
      { id: 'flute', label: 'Flauta' },
      { id: 'guitar', label: 'Violão Nylon' },
      { id: 'bell', label: 'Sino / Celesta' },
      { id: 'piano', label: 'Piano Suave' },
      { id: 'synth', label: 'Lead Analógico' }
    ],
    pad: [
      { id: 'pad', label: 'Pad Quente' },
      { id: 'organ', label: 'Órgão Suave' },
      { id: 'synth', label: 'Synth Macio' }
    ],
    bass: [
      { id: 'sub', label: 'Sub Grave' },
      { id: 'upright', label: 'Contrabaixo' },
      { id: 'synthbass', label: 'Baixo Sintético' },
      { id: 'bass808', label: '808 Suave' }
    ]
  };

  /* ---------- bateria ---------- */
  const KITS = {
    dusty: { label: 'Dusty (poeirento)', kickF: 135, kickEnd: 46, kickDecay: 0.2, kickClick: 0.25, snareTone: 185, snareNoise: 0.7, snareDecay: 0.17, hatF: 6500, hatDecay: 0.035, lp: 5200, gain: 1 },
    boombap: { label: 'Boom Bap', kickF: 160, kickEnd: 50, kickDecay: 0.24, kickClick: 0.5, snareTone: 200, snareNoise: 0.9, snareDecay: 0.2, hatF: 7500, hatDecay: 0.04, lp: 9000, gain: 1 },
    soft: { label: 'Suave (minimal)', kickF: 110, kickEnd: 50, kickDecay: 0.18, kickClick: 0.08, snareTone: 170, snareNoise: 0.45, snareDecay: 0.13, hatF: 5800, hatDecay: 0.03, lp: 3800, gain: 0.9 },
    crisp: { label: 'Nítido', kickF: 150, kickEnd: 55, kickDecay: 0.17, kickClick: 0.6, snareTone: 220, snareNoise: 1.0, snareDecay: 0.15, hatF: 9000, hatDecay: 0.03, lp: 12000, gain: 1 },
    tape808: { label: '808 Tape', kickF: 120, kickEnd: 38, kickDecay: 0.55, kickClick: 0.2, snareTone: 175, snareNoise: 0.8, snareDecay: 0.22, hatF: 8000, hatDecay: 0.035, lp: 6500, gain: 1 }
  };

  function noiseHit(ctx, out, t, type, f, q, peak, decay, offset) {
    const n = ctx.createBufferSource();
    n.buffer = noiseBuffer(ctx);
    const fl = filt(ctx, type, f, q);
    const g = ctx.createGain();
    g.gain.setValueAtTime(peak, t);
    g.gain.setTargetAtTime(0, t + 0.001, decay / 3.2);
    n.start(t, offset != null ? offset : Math.random() * 1.5, decay * 2 + 0.05);
    n.connect(fl); fl.connect(g); g.connect(out);
  }

  const DRUM = {
    kick(ctx, out, t, v, k) {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.setValueAtTime(k.kickF, t);
      o.frequency.exponentialRampToValueAtTime(k.kickEnd, t + 0.09);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.95 * v, t);
      g.gain.setTargetAtTime(0, t + 0.01, k.kickDecay / 3);
      o.start(t); o.stop(t + k.kickDecay * 2 + 0.2);
      o.connect(g); g.connect(out);
      if (k.kickClick > 0) noiseHit(ctx, out, t, 'lowpass', 3200, 0.7, k.kickClick * 0.5 * v, 0.012, 0.2);
    },
    snare(ctx, out, t, v, k) {
      const o = ctx.createOscillator();
      o.type = 'triangle';
      o.frequency.setValueAtTime(k.snareTone * 1.4, t);
      o.frequency.exponentialRampToValueAtTime(k.snareTone, t + 0.04);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.38 * v, t);
      g.gain.setTargetAtTime(0, t + 0.004, 0.035);
      o.start(t); o.stop(t + 0.3);
      o.connect(g); g.connect(out);
      noiseHit(ctx, out, t, 'bandpass', 2300, 0.7, 0.55 * k.snareNoise * v, k.snareDecay);
    },
    clap(ctx, out, t, v, k) {
      [0, 0.011, 0.023].forEach((d, i) => noiseHit(ctx, out, t + d, 'bandpass', 1500, 1.1, 0.34 * v, i === 2 ? 0.14 : 0.02));
    },
    rim(ctx, out, t, v) {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.setValueAtTime(1750, t);
      o.frequency.exponentialRampToValueAtTime(1100, t + 0.02);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.28 * v, t);
      g.gain.setTargetAtTime(0, t + 0.002, 0.012);
      o.start(t); o.stop(t + 0.1);
      o.connect(g); g.connect(out);
      noiseHit(ctx, out, t, 'highpass', 3000, 0.7, 0.15 * v, 0.01);
    },
    hat(ctx, out, t, v, k) {
      noiseHit(ctx, out, t, 'highpass', k.hatF, 0.9, 0.3 * v, k.hatDecay);
    },
    ohat(ctx, out, t, v, k) {
      noiseHit(ctx, out, t, 'highpass', k.hatF * 0.85, 0.8, 0.26 * v, 0.22);
    },
    shaker(ctx, out, t, v, k) {
      const n = ctx.createBufferSource();
      n.buffer = noiseBuffer(ctx);
      const fl = filt(ctx, 'bandpass', 6200, 0.9);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.16 * v, t + 0.018);
      g.gain.setTargetAtTime(0, t + 0.02, 0.025);
      n.start(t, Math.random() * 1.5, 0.3);
      n.connect(fl); fl.connect(g); g.connect(out);
    },
    perc(ctx, out, t, v) {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.setValueAtTime(420, t);
      o.frequency.exponentialRampToValueAtTime(300, t + 0.1);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.4 * v, t);
      g.gain.setTargetAtTime(0, t + 0.004, 0.06);
      o.start(t); o.stop(t + 0.5);
      o.connect(g); g.connect(out);
    }
  };

  const LANES = [
    { id: 'kick', label: 'Bumbo' },
    { id: 'snare', label: 'Caixa' },
    { id: 'clap', label: 'Palma' },
    { id: 'rim', label: 'Rim' },
    { id: 'hat', label: 'Chimbal' },
    { id: 'ohat', label: 'Chimbal aberto' },
    { id: 'shaker', label: 'Shaker' },
    { id: 'perc', label: 'Percussão' }
  ];

  /* ---------- texturas (vinil, chuva, chiado, lareira) ---------- */
  function textureBuffer(ctx, kind, seconds) {
    const c = cacheFor(ctx);
    const key = 'tex_' + kind;
    if (c[key]) return c[key];
    const sr = ctx.sampleRate;
    const n = Math.floor(sr * seconds);
    const buf = ctx.createBuffer(2, n, sr);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      const r = lcg(777 + ch * 31 + kind.length * 7);
      let lp = 0, lp2 = 0;
      if (kind === 'vinyl' || kind === 'fire') {
        const popRate = kind === 'vinyl' ? 14 : 22; // por segundo
        for (let i = 0; i < n; i++) {
          const w = r() * 2 - 1;
          lp += (w - lp) * 0.2;
          d[i] = lp * (kind === 'vinyl' ? 0.05 : 0.01);
        }
        const pops = Math.floor(seconds * popRate);
        for (let p = 0; p < pops; p++) {
          const pos = Math.floor(r() * (n - 2000));
          const amp = Math.pow(r(), 3) * (kind === 'vinyl' ? 0.9 : 0.6) + 0.05;
          const len = kind === 'vinyl' ? 30 + Math.floor(r() * 70) : 80 + Math.floor(r() * 400);
          const sign = r() < 0.5 ? -1 : 1;
          for (let i = 0; i < len; i++) d[pos + i] += sign * amp * Math.exp(-i / (len / 4)) * (r() * 2 - 1);
        }
      } else if (kind === 'rain') {
        for (let i = 0; i < n; i++) {
          const w = r() * 2 - 1;
          lp += (w - lp) * 0.5;
          lp2 += (lp - lp2) * 0.5;
          const mod = 0.7 + 0.3 * Math.sin(i / sr * (1.3 + ch * 0.2) * 6.283);
          d[i] = (lp - lp2) * 0.9 * mod * 0.6;
        }
        const drops = Math.floor(seconds * 55);
        for (let p = 0; p < drops; p++) {
          const pos = Math.floor(r() * (n - 600));
          const amp = r() * 0.25;
          for (let i = 0; i < 260; i++) d[pos + i] += amp * Math.exp(-i / 50) * (r() * 2 - 1) * 0.6;
        }
      } else { // hiss: chiado de fita
        for (let i = 0; i < n; i++) {
          const w = r() * 2 - 1;
          lp += (w - lp) * 0.35;
          d[i] = lp * 0.07;
        }
      }
    }
    // emenda circular suave
    const fade = Math.floor(sr * 0.05);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < fade; i++) {
        const a = i / fade;
        d[n - fade + i] = d[n - fade + i] * (1 - a) + d[i] * a;
      }
    }
    return (c[key] = buf);
  }

  const TEXTURES = [
    { id: 'vinyl', label: 'Vinil (estalos)' },
    { id: 'rain', label: 'Chuva' },
    { id: 'hiss', label: 'Chiado de fita' },
    { id: 'fire', label: 'Lareira' }
  ];

  Object.assign(LoFi, { SYN, DRUM, KITS, LANES, INSTRUMENTS, TEXTURES, textureBuffer, noiseBuffer, mtof });
  if (typeof module !== 'undefined' && module.exports) module.exports = LoFi;
})(typeof globalThis !== 'undefined' ? globalThis : this);
