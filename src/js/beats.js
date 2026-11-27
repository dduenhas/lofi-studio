/* Lo-Fi Studio — banco de beats, parser de padroes de texto e importador de MIDI */
(function (root) {
  const LoFi = (root.LoFi = root.LoFi || {});
  const STEPS = 16;
  const LANE_IDS = ['kick', 'snare', 'clap', 'rim', 'hat', 'ohat', 'shaker', 'perc'];

  /* ---------- formato de texto: X acento, x normal, o fantasma, . pausa ---------- */
  const VEL = { X: 1, x: 0.78, o: 0.38 };

  function cleanPattern(s) {
    return String(s || '').replace(/[\s|]/g, '');
  }

  function parsePattern(str) {
    const s = cleanPattern(str);
    const out = [];
    for (const ch of s) out.push(VEL[ch] != null ? VEL[ch] : 0);
    return out;
  }

  function velToChar(v) {
    if (v >= 0.9) return 'X';
    if (v >= 0.6) return 'x';
    if (v > 0) return 'o';
    return '.';
  }

  function patternToString(vels, bars) {
    let s = '';
    for (let i = 0; i < vels.length; i++) {
      if (bars && i > 0 && i % STEPS === 0) s += ' ';
      s += velToChar(vels[i]);
    }
    return s;
  }

  function beatBars(beat) {
    let max = STEPS;
    for (const l of LANE_IDS) {
      const len = cleanPattern(beat.lanes[l]).length;
      if (len > max) max = len;
    }
    return Math.max(1, Math.min(8, Math.ceil(max / STEPS)));
  }

  // normaliza: lanes ausentes viram vazias, padroes sao repetidos para casar com o comprimento
  function normalizeBeat(b) {
    const beat = {
      id: b.id || 'custom-' + Math.random().toString(36).slice(2, 8),
      name: b.name || 'Beat sem nome',
      category: b.category || 'Meus beats',
      energy: b.energy || 2,
      bpm: Array.isArray(b.bpm) ? b.bpm.slice() : [b.bpm || 78, b.bpm || 78],
      swing: b.swing != null ? b.swing : 0.2,
      builtin: !!b.builtin,
      lanes: {}
    };
    // beats com um unico BPM (importados) ganham uma faixa de tolerancia
    if (beat.bpm[0] === beat.bpm[1]) beat.bpm = [beat.bpm[0] - 8, beat.bpm[1] + 8];
    const bars = beatBars({ lanes: b.lanes || {} });
    for (const l of LANE_IDS) {
      let s = cleanPattern((b.lanes || {})[l]);
      if (!s) s = '.'.repeat(bars * STEPS);
      const total = bars * STEPS;
      if (s.length < total) {
        // padrao de 1 compasso repete nos demais; incompleto completa com pausas
        if (s.length === STEPS) s = s.repeat(bars);
        else s = s + '.'.repeat(total - s.length);
      }
      beat.lanes[l] = s.slice(0, total);
    }
    beat.bars = bars;
    if (b.loop) beat.loop = b.loop;
    return beat;
  }

  // retorna lista de {lane, step (dentro do beat), vel}
  function beatHits(beat) {
    const hits = [];
    for (const l of LANE_IDS) {
      const v = parsePattern(beat.lanes[l]);
      v.forEach((vel, i) => { if (vel > 0) hits.push({ lane: l, step: i, vel }); });
    }
    return hits;
  }

  /* ---------- banco de beats pré-produzidos ---------- */
  const B = (id, name, category, energy, bpm, swing, lanes) => ({ id, name, category, energy, bpm, swing, builtin: true, lanes });
  const HAT8 = 'x.x.x.x.x.x.x.x.';
  const SN = '....X.......X...';

  const BUILTIN = [
    B('boom-bap-classic', 'Boom Bap Clássico', 'Boom Bap', 3, [80, 92], 0.18,
      { kick: 'X.....o..x......', snare: SN, hat: HAT8, ohat: '..............x.' }),
    B('dusty-chill', 'Dusty Chill', 'Chill', 2, [70, 82], 0.24,
      { kick: 'X.......x.o.....', snare: SN, hat: 'x.o.x.o.x.o.x.o.', shaker: '..x...x...x...x.' }),
    B('jazzy-swing', 'Jazzy Swing', 'Jazzy', 2, [74, 88], 0.42,
      { kick: 'X.....x.....x...', snare: '....X..o....X...', hat: 'x.o.x.o.x.o.x.o.', rim: '..........o.....' }),
    B('halftime-lofi', 'Halftime Lo-Fi', 'Chill', 1, [64, 76], 0.2,
      { kick: 'X.........x.....', snare: '........X.......', hat: HAT8, shaker: '..x...x...x...x.' }),
    B('lofi-trap-light', 'Lo-Fi Trap Leve', 'Trap Lo-Fi', 3, [66, 78], 0.1,
      { kick: 'X.....x...x..x..', snare: '........X.......', hat: 'x.x.xoxxx.x.xoxx', clap: '........x.......' }),
    B('minimal-rim', 'Minimal Rim', 'Minimal', 1, [68, 80], 0.2,
      { kick: 'X.......x.......', rim: '....x.......x...', shaker: HAT8 }),
    B('bossa-chill', 'Bossa Chill', 'Latino', 2, [78, 92], 0.12,
      { kick: 'X..x..X...x.X...', rim: 'x..x..x...x..x..', hat: HAT8 }),
    B('rainy-day', 'Dia de Chuva', 'Chill', 1, [66, 78], 0.26,
      { kick: 'X.......o...x...', snare: SN, hat: 'o.x.o.x.o.x.o.x.', ohat: '......x.......x.' }),
    B('head-nod', 'Head Nod', 'Boom Bap', 3, [82, 94], 0.2,
      { kick: 'X..o..x.X.o...x.', snare: '....X..o....X..o', hat: HAT8, ohat: '.............x..' }),
    B('study-beats', 'Study Beats', 'Minimal', 1, [70, 84], 0.18,
      { kick: 'X.......x.......', snare: '........x.......', hat: 'x...x...x...x...' }),
    B('night-drive', 'Night Drive (2 compassos)', 'Chill', 2, [72, 86], 0.2,
      { kick: 'X.....x...x.....|X.......x.x..x..', snare: SN + '|' + SN,
        hat: HAT8 + '|x.x.x.x.x.x.xox.', shaker: '................|..x...x...x...x.' }),
    B('sunday-morning', 'Domingo de Manhã (2 compassos)', 'Jazzy', 2, [74, 88], 0.34,
      { kick: 'X.....o...x.....|X.......o.x.o...', snare: SN + '|....X.......X..o',
        hat: 'x.o.x.o.x.o.x.o.|x.o.x.o.x.o.xoo.', rim: '................|..........o.....' }),
    B('shuffle-groove', 'Shuffle Groove', 'Swing', 3, [76, 90], 0.5,
      { kick: 'X.....x.x.......', snare: SN, hat: HAT8 }),
    B('tape-loop', 'Tape Loop', 'Boom Bap', 2, [76, 88], 0.22,
      { kick: 'X..o....X.o.....', snare: SN, clap: '............x...', hat: HAT8 }),
    B('lazy-clap', 'Palma Preguiçosa', 'Chill', 1, [68, 80], 0.22,
      { kick: 'X.......x.o.....', clap: SN, hat: '..x...x...x...x.', shaker: HAT8 }),
    B('soul-shuffle', 'Soul Shuffle', 'Swing', 3, [78, 92], 0.44,
      { kick: 'X.....x....x..x.', snare: SN, hat: 'x.xxx.xxx.xxx.xx' }),
    B('dreamy-float', 'Dreamy Float', 'Minimal', 1, [64, 76], 0.2,
      { kick: 'X.........x.....', rim: '............x...', shaker: '..x.....x.......', hat: 'x.o.x.o.x.o.x.o.' }),
    B('hazy-half', 'Hazy Half', 'Chill', 1, [62, 74], 0.22,
      { kick: 'X.....x.........', snare: '........X.......', hat: HAT8, ohat: '...............x' }),
    B('dilla-wobble', 'Dilla Wobble', 'Boom Bap', 3, [80, 96], 0.55,
      { kick: 'X..x....x.x.....', snare: '....X..o....X.o.', hat: HAT8, perc: '.............o..' }),
    B('piano-intro', 'Intro só com Chimbal', 'Minimal', 1, [66, 90], 0.2,
      { hat: 'o...o...o...o...', shaker: '..o...o...o...o.' })
  ];

  /* ---------- importacao: texto ---------- */
  function parseBeatText(text) {
    const beat = { lanes: {}, name: 'Beat importado', bpm: [78, 78], swing: 0.2, category: 'Meus beats' };
    const aliases = { bumbo: 'kick', caixa: 'snare', palma: 'clap', chimbal: 'hat', 'chimbal-aberto': 'ohat', hihat: 'hat', hh: 'hat', oh: 'ohat', k: 'kick', s: 'snare', h: 'hat', c: 'clap', sh: 'shaker', r: 'rim', p: 'perc', percussao: 'perc', 'percussão': 'perc' };
    const lines = String(text).split(/\r?\n/);
    for (let line of lines) {
      line = line.trim();
      if (!line || line.startsWith('#')) continue;
      const m = /^([^:=]+)[:=]\s*(.*)$/.exec(line);
      if (!m) continue;
      let key = m[1].trim().toLowerCase().replace(/\s+/g, '-');
      const val = m[2].trim();
      if (key === 'nome' || key === 'name') beat.name = val;
      else if (key === 'bpm') { const n = parseFloat(val); if (n > 20) beat.bpm = [n, n]; }
      else if (key === 'swing') { let n = parseFloat(val); if (n > 1) n /= 100; beat.swing = Math.max(0, Math.min(0.7, n || 0)); }
      else if (key === 'categoria' || key === 'category') beat.category = val;
      else {
        key = aliases[key] || key;
        if (LANE_IDS.indexOf(key) >= 0) beat.lanes[key] = val;
      }
    }
    if (!Object.keys(beat.lanes).length) throw new Error('Nenhuma linha de instrumento encontrada (ex.: "kick: X.......x.o.....").');
    for (const k of Object.keys(beat.lanes)) {
      if (!/^[Xxo.\-_\s|]+$/.test(beat.lanes[k])) throw new Error('Caracteres inválidos em "' + k + '". Use X, x, o e . (ponto).');
      beat.lanes[k] = beat.lanes[k].replace(/[-_]/g, '.');
    }
    return normalizeBeat(beat);
  }

  function beatToText(beat) {
    const lines = ['nome: ' + beat.name, 'bpm: ' + Math.round((beat.bpm[0] + beat.bpm[1]) / 2), 'swing: ' + Math.round(beat.swing * 100)];
    for (const l of LANE_IDS) {
      const s = cleanPattern(beat.lanes[l]);
      if (/[Xxo]/.test(s)) {
        let out = '';
        for (let i = 0; i < s.length; i++) { if (i && i % STEPS === 0) out += '|'; out += s[i]; }
        lines.push((l + ':').padEnd(8) + out);
      }
    }
    return lines.join('\n');
  }

  /* ---------- importacao: MIDI (bateria GM) ---------- */
  const GM = { 35: 'kick', 36: 'kick', 37: 'rim', 38: 'snare', 40: 'snare', 39: 'clap', 42: 'hat', 44: 'hat', 46: 'ohat', 51: 'hat', 53: 'hat', 54: 'shaker', 69: 'shaker', 70: 'shaker', 82: 'shaker', 56: 'perc', 60: 'perc', 61: 'perc', 62: 'perc', 63: 'perc', 64: 'perc', 75: 'rim', 76: 'perc', 77: 'perc', 47: 'perc', 45: 'perc', 43: 'perc', 41: 'perc' };

  function importMidi(arrayBuffer, nameHint) {
    const d = new DataView(arrayBuffer instanceof ArrayBuffer ? arrayBuffer : arrayBuffer.buffer.slice(arrayBuffer.byteOffset, arrayBuffer.byteOffset + arrayBuffer.byteLength));
    const str = (o, n) => { let s = ''; for (let i = 0; i < n; i++) s += String.fromCharCode(d.getUint8(o + i)); return s; };
    if (str(0, 4) !== 'MThd') throw new Error('Arquivo MIDI inválido.');
    const nTracks = d.getUint16(10);
    const division = d.getUint16(12);
    if (division & 0x8000) throw new Error('MIDI com divisão SMPTE não suportado.');
    const ppq = division;
    let pos = 14;
    const notes = [];
    let tempo = 500000;
    for (let t = 0; t < nTracks && pos < d.byteLength; t++) {
      if (str(pos, 4) !== 'MTrk') break;
      const len = d.getUint32(pos + 4);
      let p = pos + 8;
      const end = p + len;
      let tick = 0, status = 0;
      while (p < end) {
        let delta = 0, b;
        do { b = d.getUint8(p++); delta = (delta << 7) | (b & 0x7f); } while (b & 0x80);
        tick += delta;
        let s = d.getUint8(p);
        if (s & 0x80) { status = s; p++; }
        else s = status;
        if (s === 0xff) {
          const type = d.getUint8(p++);
          let l = 0, c;
          do { c = d.getUint8(p++); l = (l << 7) | (c & 0x7f); } while (c & 0x80);
          if (type === 0x51 && l === 3) tempo = (d.getUint8(p) << 16) | (d.getUint8(p + 1) << 8) | d.getUint8(p + 2);
          p += l;
        } else if (s === 0xf0 || s === 0xf7) {
          let l = 0, c;
          do { c = d.getUint8(p++); l = (l << 7) | (c & 0x7f); } while (c & 0x80);
          p += l;
        } else {
          const hi = s & 0xf0, ch = s & 0x0f;
          if (hi === 0xc0 || hi === 0xd0) p += 1;
          else {
            const n1 = d.getUint8(p), n2 = d.getUint8(p + 1);
            p += 2;
            if (hi === 0x90 && n2 > 0) notes.push({ tick, note: n1, vel: n2, ch });
          }
        }
      }
      pos = end;
    }
    let use = notes.filter((n) => n.ch === 9);
    if (!use.length) use = notes.filter((n) => GM[n.note]);
    if (!use.length) throw new Error('Nenhuma nota de bateria encontrada no MIDI (canal 10 / notas GM).');
    const stepTicks = ppq / 4;
    const maxStep = Math.max(...use.map((n) => Math.round(n.tick / stepTicks)));
    const bars = Math.max(1, Math.min(4, Math.ceil((maxStep + 1) / STEPS)));
    const arr = {};
    LANE_IDS.forEach((l) => (arr[l] = new Array(bars * STEPS).fill('.')));
    for (const n of use) {
      const lane = GM[n.note];
      if (!lane) continue;
      const step = Math.round(n.tick / stepTicks);
      if (step >= bars * STEPS) continue;
      const c = n.vel >= 105 ? 'X' : n.vel >= 70 ? 'x' : 'o';
      const cur = arr[lane][step];
      if (cur === '.' || (cur === 'o' && c !== 'o') || (cur === 'x' && c === 'X')) arr[lane][step] = c;
    }
    const lanes = {};
    LANE_IDS.forEach((l) => (lanes[l] = arr[l].join('')));
    const bpm = Math.round(60000000 / tempo);
    return normalizeBeat({
      name: (nameHint || 'MIDI').replace(/\.(mid|midi)$/i, ''),
      bpm: [bpm, bpm], swing: 0.2, lanes, category: 'Meus beats'
    });
  }

  /* ---------- aleatorio (Maestro usa para criar beats novos) ---------- */
  function generateBeat(rng, energy, swing) {
    const kick = new Array(16).fill(0), snare = new Array(16).fill(0), hat = new Array(16).fill(0), ohat = new Array(16).fill(0), shaker = new Array(16).fill(0);
    kick[0] = 1;
    const kc = [[6, 0.5], [7, 0.4], [10, 0.7], [11, 0.35], [14, 0.25], [3, 0.2], [8, 0.35]];
    kc.forEach(([s, p]) => { if (rng.chance(p * (0.5 + energy * 0.25))) kick[s] = rng.chance(0.3) ? 0.4 : 0.8; });
    snare[4] = 1; snare[12] = 1;
    if (rng.chance(0.4)) snare[15] = 0.4;
    if (rng.chance(0.3)) snare[7] = 0.4;
    for (let i = 0; i < 16; i += 2) hat[i] = i % 4 === 0 ? 0.8 : 0.6;
    if (energy >= 3 && rng.chance(0.6)) for (let i = 1; i < 16; i += 4) hat[i] = 0.38;
    if (rng.chance(0.5)) ohat[rng.pick([10, 14, 15])] = 0.7;
    if (rng.chance(0.4)) for (let i = 2; i < 16; i += 4) shaker[i] = 0.7;
    const S = (a) => patternToString(a);
    return normalizeBeat({ name: 'Beat do Maestro', bpm: [72, 86], swing, category: 'Gerados', energy,
      lanes: { kick: S(kick), snare: S(snare), hat: S(hat), ohat: S(ohat), shaker: S(shaker) } });
  }

  Object.assign(LoFi, { BEAT_STEPS: STEPS, BEAT_LANES: LANE_IDS, BUILTIN_BEATS: BUILTIN.map(normalizeBeat), parsePattern, patternToString, normalizeBeat, beatHits, beatBars, parseBeatText, beatToText, importMidi, generateBeat, cleanPattern });
  if (typeof module !== 'undefined' && module.exports) module.exports = LoFi;
})(typeof globalThis !== 'undefined' ? globalThis : this);
