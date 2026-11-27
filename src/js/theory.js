/* Lo-Fi Studio — teoria musical: notas, escalas, acordes, voicings, progressoes, RNG */
(function (root) {
  const LoFi = (root.LoFi = root.LoFi || {});

  const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const NOTE_ALIASES = { Db: 1, Eb: 3, Gb: 6, Ab: 8, Bb: 10, Cb: 11, 'E#': 5, 'B#': 0, Fb: 4 };

  function pcFromName(n) {
    n = String(n).trim();
    const idx = NOTE_NAMES.indexOf(n);
    if (idx >= 0) return idx;
    if (n in NOTE_ALIASES) return NOTE_ALIASES[n];
    return 0;
  }

  function noteToMidi(name) {
    const m = /^([A-Ga-g])([#b]?)(-?\d+)$/.exec(String(name).trim());
    if (!m) return null;
    const base = pcFromName(m[1].toUpperCase() + m[2]);
    return base + (parseInt(m[3], 10) + 1) * 12;
  }

  function midiToName(m) {
    return NOTE_NAMES[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1);
  }

  function midiToFreq(m, tuning) {
    return (tuning || 440) * Math.pow(2, (m - 69) / 12);
  }

  const SCALES = {
    major: [0, 2, 4, 5, 7, 9, 11],
    minor: [0, 2, 3, 5, 7, 8, 10],
    dorian: [0, 2, 3, 5, 7, 9, 10],
    mixolydian: [0, 2, 4, 5, 7, 9, 10],
    lydian: [0, 2, 4, 6, 7, 9, 11],
    phrygian: [0, 1, 3, 5, 7, 8, 10],
    pentatonicMajor: [0, 2, 4, 7, 9],
    pentatonicMinor: [0, 3, 5, 7, 10],
    blues: [0, 3, 5, 6, 7, 10]
  };

  const MODE_LABELS = {
    major: 'Maior (Jônio)',
    minor: 'Menor (Eólio)',
    dorian: 'Dórico',
    mixolydian: 'Mixolídio',
    lydian: 'Lídio',
    phrygian: 'Frígio'
  };

  const CHORDS = {
    maj: [0, 4, 7],
    min: [0, 3, 7],
    maj7: [0, 4, 7, 11],
    min7: [0, 3, 7, 10],
    dom7: [0, 4, 7, 10],
    maj9: [0, 4, 7, 11, 14],
    min9: [0, 3, 7, 10, 14],
    dom9: [0, 4, 7, 10, 14],
    min11: [0, 3, 7, 10, 14, 17],
    maj69: [0, 4, 7, 9, 14],
    maj7s11: [0, 4, 7, 11, 18],
    sus2: [0, 2, 7, 10],
    sus4: [0, 5, 7, 10],
    add9: [0, 4, 7, 14],
    min6: [0, 3, 7, 9],
    m7b5: [0, 3, 6, 10],
    dim7: [0, 3, 6, 9],
    dom7b9: [0, 4, 7, 10, 13],
    dom13: [0, 4, 7, 10, 14, 21]
  };

  const CHORD_SUFFIX = {
    maj: '', min: 'm', maj7: 'maj7', min7: 'm7', dom7: '7', maj9: 'maj9', min9: 'm9', dom9: '9',
    min11: 'm11', maj69: '6/9', maj7s11: 'maj7#11', sus2: '7sus2', sus4: '7sus4', add9: 'add9',
    min6: 'm6', m7b5: 'm7b5', dim7: 'dim7', dom7b9: '7b9', dom13: '13'
  };

  // grafia: bemois (Eb, Bb...) em tons que convencionalmente os usam; sustenidos nos demais
  const FLAT_NAMES = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
  const SHARP_NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
  // tonicas que usam bemol: maiores F, Bb, Eb, Ab, Db, Gb · menores D, G, C, F, Bb, Eb
  const FLAT_MAJOR = [5, 10, 3, 8, 1, 6];
  const FLAT_MINOR = [2, 7, 0, 5, 10, 3];
  function useFlats(keyPc, mode) {
    const minorish = mode === 'minor' || mode === 'dorian' || mode === 'phrygian';
    return (minorish ? FLAT_MINOR : FLAT_MAJOR).indexOf(((keyPc % 12) + 12) % 12) >= 0;
  }
  function noteName(pc, flats) { return (flats ? FLAT_NAMES : SHARP_NAMES)[((pc % 12) + 12) % 12]; }
  function chordName(rootPc, quality, flats) {
    return noteName(rootPc, flats) + (CHORD_SUFFIX[quality] != null ? CHORD_SUFFIX[quality] : quality);
  }

  /* ---------- RNG com semente (reprodutivel) ---------- */
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function makeRng(seed) {
    const r = mulberry32(seed);
    return {
      next: r,
      int: (a, b) => a + Math.floor(r() * (b - a + 1)),
      pick: (arr) => arr[Math.floor(r() * arr.length)],
      chance: (p) => r() < p,
      range: (a, b) => a + r() * (b - a),
      weighted(items, weights) {
        const tot = weights.reduce((s, w) => s + w, 0);
        let x = r() * tot;
        for (let i = 0; i < items.length; i++) {
          x -= weights[i];
          if (x <= 0) return items[i];
        }
        return items[items.length - 1];
      }
    };
  }

  /* ---------- Voicings com conducao de vozes ---------- */
  // Retorna notas MIDI (ordem ascendente) para um acorde, proximas ao voicing anterior.
  function voiceChord(rootPc, quality, prev, opts) {
    opts = opts || {};
    const lo = opts.lo != null ? opts.lo : 52;
    const target = opts.center != null ? opts.center : 63;
    let ints = (CHORDS[quality] || CHORDS.maj).slice();
    // Em acordes grandes, tirar a quinta deixa o timbre mais "jazzy" e limpo
    if (ints.length >= 5 && opts.dropFifth !== false) {
      ints = ints.filter((i) => i !== 7);
    }
    const pcs = ints.map((i) => (rootPc + i) % 12);
    const n = pcs.length;
    let best = null;
    let bestCost = Infinity;
    for (let inv = 0; inv < n; inv++) {
      const order = [];
      for (let k = 0; k < n; k++) order.push(pcs[(inv + k) % n]);
      for (let start = lo; start < lo + 12; start++) {
        if (((start % 12) + 12) % 12 !== order[0]) continue;
        const notes = [start];
        for (let k = 1; k < n; k++) {
          let m = notes[k - 1] + 1;
          while (((m % 12) + 12) % 12 !== order[k]) m++;
          notes.push(m);
        }
        if (notes[n - 1] > (opts.hi != null ? opts.hi : 79)) continue;
        const mean = notes.reduce((s, x) => s + x, 0) / n;
        let cost = Math.abs(mean - target) * 0.8;
        if (prev && prev.length) {
          const pm = prev.reduce((s, x) => s + x, 0) / prev.length;
          cost += Math.abs(mean - pm) * 2.2;
          for (const x of notes) {
            let d = Infinity;
            for (const y of prev) d = Math.min(d, Math.abs(x - y));
            cost += d * 0.6;
          }
        }
        // espaço muito aberto soa embolado
        for (let k = 1; k < n; k++) if (notes[k] - notes[k - 1] > 9) cost += 3;
        if (cost < bestCost) {
          bestCost = cost;
          best = notes;
        }
      }
    }
    return best || [lo, lo + 4, lo + 7];
  }

  function bassNote(rootPc, opts) {
    opts = opts || {};
    const lo = opts.lo != null ? opts.lo : 31; // G1
    for (let m = lo; m < lo + 12; m++) if (m % 12 === ((rootPc % 12) + 12) % 12) return m;
    return lo;
  }

  /* ---------- Progressoes lo-fi (relativas a tonica: [semitons, qualidade]) ---------- */
  const PROGRESSIONS = [
    { id: 'jazzy-251', name: 'ii - V - I - vi (jazzy clássico)', mode: 'major', moods: ['chill', 'jazzy', 'warm'],
      chords: [[2, 'min9'], [7, 'dom9'], [0, 'maj9'], [9, 'min7']] },
    { id: 'dreamy-1', name: 'Imaj7 - iii7 - vi7 - IVmaj7 (sonhador)', mode: 'major', moods: ['dreamy', 'warm', 'happy'],
      chords: [[0, 'maj9'], [4, 'min7'], [9, 'min9'], [5, 'maj7']] },
    { id: 'rainy-minor', name: 'i - VI - III - VII (dia de chuva)', mode: 'minor', moods: ['sad', 'rainy', 'night'],
      chords: [[0, 'min9'], [8, 'maj7'], [3, 'maj9'], [10, 'dom9']] },
    { id: 'night-drive', name: 'i7 - iv7 - VII - III (noite na estrada)', mode: 'minor', moods: ['night', 'moody', 'focus'],
      chords: [[0, 'min7'], [5, 'min9'], [10, 'dom9'], [3, 'maj7']] },
    { id: 'study', name: 'IVmaj7 - V7 - iii7 - vi7 (estudo)', mode: 'major', moods: ['focus', 'chill', 'happy'],
      chords: [[5, 'maj9'], [7, 'dom7'], [4, 'min7'], [9, 'min9']] },
    { id: 'nostalgia', name: 'Imaj7 - vi9 - ii9 - V13 (nostalgia)', mode: 'major', moods: ['nostalgic', 'warm', 'jazzy'],
      chords: [[0, 'maj7'], [9, 'min9'], [2, 'min9'], [7, 'dom13']] },
    { id: 'dorian-float', name: 'i9 - IV9 (flutuante dórico)', mode: 'dorian', moods: ['dreamy', 'moody', 'focus'],
      chords: [[0, 'min9'], [5, 'dom9'], [0, 'min9'], [5, 'dom9']] },
    { id: 'lonely', name: 'vi - IV - I - V (solitário)', mode: 'major', moods: ['sad', 'nostalgic', 'rainy'],
      chords: [[9, 'min9'], [5, 'maj7'], [0, 'maj9'], [7, 'dom7']] },
    { id: 'minor-jazz', name: 'iim7b5 - V7b9 - i9 - iv9 (menor jazz)', mode: 'minor', moods: ['jazzy', 'night', 'moody'],
      chords: [[2, 'm7b5'], [7, 'dom7b9'], [0, 'min9'], [5, 'min9']] },
    { id: 'sunrise', name: 'Imaj9 - IVmaj7#11 - iii7 - ii9 (nascer do sol)', mode: 'major', moods: ['happy', 'dreamy', 'warm'],
      chords: [[0, 'maj9'], [5, 'maj7s11'], [4, 'min7'], [2, 'min9']] },
    { id: 'coffee', name: 'ii9 - bII9 - Imaj9 - VI7 (café)', mode: 'major', moods: ['jazzy', 'chill', 'warm'],
      chords: [[2, 'min9'], [1, 'dom9'], [0, 'maj9'], [9, 'dom7']] },
    { id: 'phrygian-dark', name: 'i - bII - i - bVII (sombrio)', mode: 'phrygian', moods: ['moody', 'night'],
      chords: [[0, 'min7'], [1, 'maj7'], [0, 'min9'], [10, 'dom9']] }
  ];

  const MOODS = [
    { id: 'chill', label: 'Relaxante' },
    { id: 'jazzy', label: 'Jazzy' },
    { id: 'warm', label: 'Aconchegante' },
    { id: 'dreamy', label: 'Sonhador' },
    { id: 'sad', label: 'Melancólico' },
    { id: 'rainy', label: 'Chuvoso' },
    { id: 'night', label: 'Noturno' },
    { id: 'moody', label: 'Introspectivo' },
    { id: 'focus', label: 'Foco / Estudo' },
    { id: 'nostalgic', label: 'Nostálgico' },
    { id: 'happy', label: 'Alegre' }
  ];

  function progressionChords(prog, keyPc) {
    return prog.chords.map(([off, q]) => ({ root: (keyPc + off) % 12, quality: q }));
  }

  function scaleNotes(keyPc, mode, lo, hi) {
    const sc = SCALES[mode] || SCALES.major;
    const out = [];
    for (let m = lo; m <= hi; m++) {
      const rel = (((m - keyPc) % 12) + 12) % 12;
      if (sc.indexOf(rel) >= 0) out.push(m);
    }
    return out;
  }

  Object.assign(LoFi, {
    NOTE_NAMES, SCALES, MODE_LABELS, CHORDS, CHORD_SUFFIX, PROGRESSIONS, MOODS,
    pcFromName, noteToMidi, midiToName, midiToFreq, chordName, noteName, useFlats, makeRng, voiceChord,
    bassNote, progressionChords, scaleNotes
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = LoFi;
})(typeof globalThis !== 'undefined' ? globalThis : this);
