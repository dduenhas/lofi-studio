/* Lo-Fi Studio — engine: grafo de audio com efeitos lo-fi, player em tempo real e render WAV em blocos */
(function (root) {
  const LoFi = (root.LoFi = root.LoFi || {});

  const WOBBLE_LEN = 180; // segundos; frequencias escolhidas para emenda perfeita
  const TEX_LEN = 12;

  /* ---------- curvas / buffers auxiliares ---------- */
  function shaperCurve(sat, crush) {
    const n = 2048;
    const c = new Float32Array(n);
    const k = 1 + sat * 7;
    const makeup = 1 + 0.1 * (k - 1); // ganho ~unitario em sinais fracos: so achata os picos
    const bits = 16 - crush * 11;
    const levels = Math.pow(2, bits - 1);
    for (let i = 0; i < n; i++) {
      const x = (i / (n - 1)) * 2 - 1;
      let y = (Math.tanh(k * x) / k) * makeup;
      if (crush > 0.01) y = Math.round(y * levels) / levels;
      c[i] = y;
    }
    return c;
  }

  function softClipCurve() {
    const n = 1024;
    const c = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i / (n - 1)) * 2 - 1, a = Math.abs(x);
      // linear ate 0.7 e joelho suave ate 1.0: sem ganho extra em sinais normais
      c[i] = a < 0.7 ? x : Math.sign(x) * (0.7 + 0.3 * Math.tanh((a - 0.7) / 0.3));
    }
    return c;
  }

  function wobbleBuffer(ctx) {
    const sr = 4000;
    const n = WOBBLE_LEN * sr;
    const buf = ctx.createBuffer(1, n, sr);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      d[i] = (0.62 * Math.sin(2 * Math.PI * 0.5 * t) + 0.2 * Math.sin(2 * Math.PI * 5.7 * t + 1.3) + 0.38 * Math.sin(2 * Math.PI * 0.05 * t + 0.7)) / 1.2;
    }
    return buf;
  }

  function impulse(ctx, seconds, damp) {
    const sr = ctx.sampleRate;
    const n = Math.floor(sr * seconds);
    const buf = ctx.createBuffer(2, n, sr);
    let s = 987654321;
    const rnd = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296) * 2 - 1;
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < n; i++) {
        const t = i / n;
        const a = 0.15 + 0.85 * Math.exp(-t * damp); // lowpass fica mais forte com o tempo
        lp += (rnd() - lp) * a;
        d[i] = lp * Math.pow(1 - t, 2.4) * 0.9;
      }
    }
    return buf;
  }

  /* ---------- grafo ---------- */
  // absStart: tempo absoluto (s) correspondente a ctx.currentTime = 0 (para fase de texturas/oscilacao)
  function buildGraph(ctx, project, absStart, withMeter) {
    const g = {};
    const mk = () => ctx.createGain();
    g.ctx = ctx;
    g.buses = {};
    ['drums', 'chords', 'bass', 'melody', 'pad'].forEach((k) => (g.buses[k] = mk()));
    g.duck = mk();                // sidechain: acordes/pad/melodia
    g.mix = mk();
    g.pan = { chords: ctx.createStereoPanner(), melody: ctx.createStereoPanner(), pad: ctx.createStereoPanner() };

    ['chords', 'melody', 'pad'].forEach((k) => { g.buses[k].connect(g.pan[k]); g.pan[k].connect(g.duck); });
    g.duck.connect(g.mix);
    g.buses.drums.connect(g.mix);
    g.buses.bass.connect(g.mix);

    g.sat = ctx.createWaveShaper(); g.sat.oversample = '2x';
    g.hp = ctx.createBiquadFilter(); g.hp.type = 'highpass'; g.hp.frequency.value = 32; g.hp.Q.value = 0.5;
    g.lp = ctx.createBiquadFilter(); g.lp.type = 'lowpass'; g.lp.Q.value = 0.6;
    g.shelf = ctx.createBiquadFilter(); g.shelf.type = 'lowshelf'; g.shelf.frequency.value = 160; g.shelf.gain.value = 2;
    g.tape = ctx.createDelay(0.1); g.tape.delayTime.value = 0.015;
    g.wobGain = mk();
    const wob = ctx.createBufferSource();
    wob.buffer = wobbleBuffer(ctx); wob.loop = true;
    wob.connect(g.wobGain); g.wobGain.connect(g.tape.delayTime);
    wob.start(0, absStart % WOBBLE_LEN);

    g.mix.connect(g.sat); g.sat.connect(g.hp); g.hp.connect(g.shelf); g.shelf.connect(g.lp); g.lp.connect(g.tape);

    g.verb = ctx.createConvolver(); g.verbSize = -1;
    g.verbWet = mk();
    g.tape.connect(g.verb); g.verb.connect(g.verbWet);
    g.post = mk();
    g.tape.connect(g.post); g.verbWet.connect(g.post);

    g.texBus = mk();
    g.texSrc = {};
    LoFi.TEXTURES.forEach((t) => {
      const src = ctx.createBufferSource();
      src.buffer = LoFi.textureBuffer(ctx, t.id, TEX_LEN); src.loop = true;
      const gn = mk(); gn.gain.value = 0;
      src.connect(gn); gn.connect(g.texBus);
      src.start(0, absStart % TEX_LEN);
      g.texSrc[t.id] = gn;
    });
    g.texBus.connect(g.post);

    g.master = mk();
    g.comp = ctx.createDynamicsCompressor();
    g.comp.threshold.value = -9; g.comp.knee.value = 12; g.comp.ratio.value = 3.5; g.comp.attack.value = 0.012; g.comp.release.value = 0.22;
    g.clip = ctx.createWaveShaper(); g.clip.curve = softClipCurve();
    g.post.connect(g.comp); g.comp.connect(g.master); g.master.connect(g.clip);
    g.out = g.clip;
    if (withMeter) { g.analyser = ctx.createAnalyser(); g.analyser.fftSize = 1024; g.clip.connect(g.analyser); }
    g.out.connect(ctx.destination);

    g.lastCurveKey = '';
    g.apply = function (p, immediate) {
      const now = ctx.currentTime;
      const tc = immediate ? 0.001 : 0.06;
      const set = (param, v) => param.setTargetAtTime(v, now, tc);
      const t = p.tracks, fx = p.fx;
      // ganhos de calibracao medidos em render: deixam os faders em valores "naturais" (~0.5-0.9)
      const TRIM = { drums: 1.15, chords: 1.2, bass: 0.4, melody: 1.55, pad: 1.1 };
      ['drums', 'chords', 'bass', 'melody', 'pad'].forEach((k) => set(g.buses[k].gain, t[k].on ? t[k].vol * TRIM[k] : 0));
      set(g.pan.chords.pan, -0.22 * fx.stereo);
      set(g.pan.melody.pan, 0.3 * fx.stereo);
      set(g.pan.pad.pan, 0.0);
      const ck = fx.saturation.toFixed(2) + '/' + fx.crush.toFixed(2);
      if (ck !== g.lastCurveKey) { g.sat.curve = shaperCurve(fx.saturation, fx.crush); g.lastCurveKey = ck; }
      set(g.lp.frequency, 700 + Math.pow(fx.warmth, 2) * 17000);
      set(g.wobGain.gain, fx.tape * 0.0024);
      const size = Math.round((0.6 + fx.reverbSize * 3.2) * 10) / 10;
      if (size !== g.verbSize) { g.verb.buffer = impulse(ctx, size, 2.2 + (1 - fx.warmth) * 2); g.verbSize = size; }
      set(g.verbWet.gain, fx.reverb * 0.7);
      set(g.master.gain, fx.master * 1.05);
      g.sidechain = fx.sidechain;
      set(g.texSrc.vinyl.gain, t.texture.on ? t.texture.vol * t.texture.vinyl * 1.2 : 0);
      set(g.texSrc.rain.gain, t.texture.on ? t.texture.vol * t.texture.rain * 1.5 : 0);
      set(g.texSrc.hiss.gain, t.texture.on ? t.texture.vol * t.texture.hiss * 1.4 : 0);
      set(g.texSrc.fire.gain, t.texture.on ? t.texture.vol * t.texture.fire * 2.2 : 0);
    };
    g.apply(project, true);

    g.schedule = function (ev, when) {
      if (ev.kind === 'drum') {
        const kit = LoFi.KITS[ev.kit] || LoFi.KITS.dusty;
        const fn = LoFi.DRUM[ev.lane];
        const smp = LoFi.samples && LoFi.samples[ev.lane];
        if (smp && smp.buffer) {
          const s = ctx.createBufferSource();
          s.buffer = smp.buffer;
          const gn = ctx.createGain();
          gn.gain.value = ev.vel * 0.9 * smp.gain;
          s.connect(gn); gn.connect(g.buses.drums);
          s.start(when);
        } else if (fn) fn(ctx, g.buses.drums, when, ev.vel, kit);
        if (ev.lane === 'kick' && g.sidechain > 0.01) {
          const a = g.duck.gain;
          const depth = 1 - g.sidechain * 0.55 * Math.min(1, ev.vel + 0.2);
          a.setValueAtTime(depth, when);
          a.linearRampToValueAtTime(1, when + 0.22);
        }
      } else if (ev.kind === 'note') {
        const fn = LoFi.SYN[ev.inst];
        if (fn) fn(ctx, g.buses[ev.track], when, ev.midi, ev.dur, ev.vel, { tone: ev.tone });
      }
    };

    g.dispose = function (fadeSec) {
      try {
        g.master.gain.cancelScheduledValues(ctx.currentTime);
        g.master.gain.setTargetAtTime(0, ctx.currentTime, (fadeSec || 0.03) / 3);
      } catch (e) { /* ignore */ }
      setTimeout(() => { try { g.out.disconnect(); } catch (e) { /* ignore */ } }, ((fadeSec || 0.03) + 0.2) * 1000);
    };
    return g;
  }

  /* ---------- Player em tempo real ---------- */
  function lowerBound(events, t) {
    let lo = 0, hi = events.length;
    while (lo < hi) { const m = (lo + hi) >> 1; if (events[m].t < t) lo = m + 1; else hi = m; }
    return lo;
  }

  class Player {
    constructor() {
      this.ctx = null; this.graph = null; this.comp = null; this.project = null;
      this.playing = false; this.loop = false; this.timer = null;
      this.startCtx = 0; this.startPos = 0; this.pausedPos = 0; this.idx = 0; this.schedTo = 0;
      this.onEnd = null;
    }
    ensureCtx() {
      if (!this.ctx) {
        const AC = root.AudioContext || root.webkitAudioContext;
        this.ctx = new AC({ latencyHint: 'playback' });
      }
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return this.ctx;
    }
    setProject(project, recompose) {
      this.project = project;
      if (recompose !== false) {
        this.comp = LoFi.compose(project);
        if (this.playing) this.idx = lowerBound(this.comp.events, this.schedTo);
      }
      if (this.graph) this.graph.apply(project);
    }
    get duration() { return this.comp ? this.comp.duration : 0; }
    position() {
      if (!this.playing) return this.pausedPos;
      let p = this.startPos + (this.ctx.currentTime - this.startCtx);
      if (this.comp && p > this.comp.duration) p = this.loop ? p % this.comp.duration : this.comp.duration;
      return Math.max(0, p);
    }
    play(from) {
      if (!this.project) return;
      if (!this.comp) this.comp = LoFi.compose(this.project);
      const ctx = this.ensureCtx();
      if (this.playing) this._teardown(0.03);
      const pos = from != null ? from : this.pausedPos >= this.comp.duration - 0.05 ? 0 : this.pausedPos;
      this.graph = buildGraph(ctx, this.project, pos, true);
      this.startCtx = ctx.currentTime + 0.12;
      this.startPos = pos;
      this.idx = lowerBound(this.comp.events, pos);
      this.schedTo = pos;
      this.playing = true;
      this._tick();
      this.timer = setInterval(() => this._tick(), 40);
    }
    _tick() {
      if (!this.playing) return;
      const ctx = this.ctx;
      const ahead = 0.9;
      const nowSong = this.startPos + (ctx.currentTime - this.startCtx);
      const until = nowSong + ahead;
      const ev = this.comp.events;
      while (this.idx < ev.length && ev[this.idx].t < until) {
        const e = ev[this.idx++];
        let when = this.startCtx + (e.t - this.startPos);
        if (when < ctx.currentTime - 0.08) continue;
        if (when < ctx.currentTime) when = ctx.currentTime;
        this.graph.schedule(e, when);
      }
      this.schedTo = until;
      if (nowSong >= this.comp.duration + 2.5) {
        if (this.loop) { this.play(0); } else { this.stop(); if (this.onEnd) this.onEnd(); }
      }
    }
    _teardown(fade) {
      clearInterval(this.timer); this.timer = null;
      if (this.graph) { this.graph.dispose(fade); this.graph = null; }
    }
    pause() {
      if (!this.playing) return;
      this.pausedPos = this.position();
      this.playing = false;
      this._teardown(0.08);
    }
    stop() {
      this.pausedPos = 0;
      this.playing = false;
      this._teardown(0.08);
    }
    seek(sec) {
      sec = Math.max(0, Math.min(sec, this.duration));
      if (this.playing) this.play(sec); else this.pausedPos = sec;
    }
    level() {
      if (!this.graph || !this.graph.analyser) return 0;
      const a = this.graph.analyser; const d = new Float32Array(a.fftSize);
      a.getFloatTimeDomainData(d);
      let s = 0; for (let i = 0; i < d.length; i++) s += d[i] * d[i];
      return Math.sqrt(s / d.length);
    }
    // pre-escuta de um beat avulso (um compasso em loop) sem mexer no projeto
  }

  /* ---------- Render offline -> WAV ---------- */
  function wavHeader(dataLen, sr, ch) {
    const b = new ArrayBuffer(44);
    const v = new DataView(b);
    const w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    w(0, 'RIFF'); v.setUint32(4, 36 + dataLen, true); w(8, 'WAVE'); w(12, 'fmt ');
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, ch, true);
    v.setUint32(24, sr, true); v.setUint32(28, sr * ch * 2, true); v.setUint16(32, ch * 2, true); v.setUint16(34, 16, true);
    w(36, 'data'); v.setUint32(40, dataLen, true);
    return new Uint8Array(b);
  }

  async function renderToWav(project, opts) {
    opts = opts || {};
    const sr = opts.sampleRate || 44100;
    const OAC = opts.OfflineAudioContext || root.OfflineAudioContext || root.webkitOfflineAudioContext;
    const comp = LoFi.compose(project);
    const fadeOut = opts.fadeOut != null ? opts.fadeOut : 3;
    const total = comp.duration + 2.5;
    const spb = 60 / project.bpm;
    const pre = Math.min(20, (project.chordBeats || 4) * spb + 6);
    const core = 40;
    const parts = [];
    let dataLen = 0;
    const nChunks = Math.ceil(total / core);
    let seed = 1;
    const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
    for (let c = 0; c < nChunks; c++) {
      if (opts.shouldCancel && opts.shouldCancel()) throw new Error('cancelled');
      const coreStart = c * core;
      const coreEnd = Math.min(total, coreStart + core);
      const preUse = Math.min(pre, coreStart);
      const absStart = coreStart - preUse;
      const lenSamples = Math.ceil((coreEnd - absStart) * sr);
      const ctx = new OAC(2, lenSamples, sr);
      const graph = buildGraph(ctx, project, absStart, false);
      const i0 = lowerBound(comp.events, absStart);
      for (let i = i0; i < comp.events.length; i++) {
        const e = comp.events[i];
        if (e.t >= coreEnd) break;
        graph.schedule(e, e.t - absStart);
      }
      const buf = await ctx.startRendering();
      const L = buf.getChannelData(0), R = buf.getChannelData(1);
      const from = Math.round(preUse * sr);
      const n = Math.min(Math.round((coreEnd - coreStart) * sr), buf.length - from);
      const out = new Int16Array(n * 2);
      for (let i = 0; i < n; i++) {
        const tAbs = coreStart + i / sr;
        let f = 1;
        if (fadeOut > 0 && tAbs > total - fadeOut) f = Math.max(0, (total - tAbs) / fadeOut);
        if (c === 0 && i < sr * 0.02) f *= i / (sr * 0.02);
        const dl = (rnd() - rnd()) / 32768, dr = (rnd() - rnd()) / 32768; // dither TPDF
        const l = Math.max(-1, Math.min(1, L[from + i] * f + dl)), r = Math.max(-1, Math.min(1, R[from + i] * f + dr));
        out[i * 2] = l < 0 ? l * 32768 : l * 32767;
        out[i * 2 + 1] = r < 0 ? r * 32768 : r * 32767;
      }
      parts.push(out);
      dataLen += out.byteLength;
      if (opts.onProgress) opts.onProgress((c + 1) / nChunks);
      await new Promise((r) => setTimeout(r, 0));
    }
    const header = wavHeader(dataLen, sr, 2);
    return { parts: [header].concat(parts), bytes: dataLen + 44, seconds: total, sampleRate: sr };
  }

  function wavToBlob(result) { return new Blob(result.parts, { type: 'audio/wav' }); }

  /* ---------- samples proprios (substituem o som sintetico de uma faixa da bateria) ---------- */
  LoFi.samples = LoFi.samples || {};
  function bytesToB64(u8) {
    let s = ''; const CH = 0x8000;
    for (let i = 0; i < u8.length; i += CH) s += String.fromCharCode.apply(null, u8.subarray(i, i + CH));
    return (root.btoa || ((x) => Buffer.from(x, 'binary').toString('base64')))(s);
  }
  function b64ToBytes(b64) {
    const bin = (root.atob || ((x) => Buffer.from(x, 'base64').toString('binary')))(b64);
    const u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return u;
  }
  // decodifica e guarda; retorna o registro persistivel {name, b64, gain}
  async function loadSample(lane, bytes, name, ctx) {
    const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    if (u8.length > 2.5 * 1024 * 1024) throw new Error('Arquivo grande demais (max. 2,5 MB). Use um one-shot curto.');
    const copy = u8.slice().buffer;
    const buffer = await ctx.decodeAudioData(copy);
    if (buffer.duration > 4) throw new Error('Sample longo demais (max. 4 s). Para bateria use um one-shot curto.');
    // normaliza o pico para ~0.9
    let pk = 0;
    for (let c = 0; c < buffer.numberOfChannels; c++) { const d = buffer.getChannelData(c); for (let i = 0; i < d.length; i++) pk = Math.max(pk, Math.abs(d[i])); }
    const gain = pk > 0.001 ? Math.min(4, 0.9 / pk) : 1;
    LoFi.samples[lane] = { buffer, gain, name };
    return { name, b64: bytesToB64(u8), gain };
  }
  async function restoreSamples(saved, ctx) {
    LoFi.samples = {};
    for (const lane of Object.keys(saved || {})) {
      try { await loadSample(lane, b64ToBytes(saved[lane].b64), saved[lane].name, ctx); } catch (e) { /* ignora */ }
    }
  }
  function clearSample(lane) { delete LoFi.samples[lane]; }

  Object.assign(LoFi, { buildGraph, Player, renderToWav, wavToBlob, WOBBLE_LEN, loadSample, restoreSamples, clearSample, bytesToB64, b64ToBytes });
  if (typeof module !== 'undefined' && module.exports) module.exports = LoFi;
})(typeof globalThis !== 'undefined' ? globalThis : this);
