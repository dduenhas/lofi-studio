/* Lo-Fi Studio — modelo de projeto, valores padrao e estruturas de faixa longa */
(function (root) {
  const LoFi = (root.LoFi = root.LoFi || {});

  const SECTION_KINDS = {
    intro:     { label: 'Intro',      layers: { drums: false, chords: true,  bass: false, melody: false, pad: true,  texture: true }, drumMode: 'none',    energy: 0.55 },
    verse:     { label: 'Verso',      layers: { drums: true,  chords: true,  bass: true,  melody: false, pad: true,  texture: true }, drumMode: 'full',    energy: 0.8 },
    groove:    { label: 'Groove',     layers: { drums: true,  chords: true,  bass: true,  melody: true,  pad: true,  texture: true }, drumMode: 'full',    energy: 1 },
    melody:    { label: 'Melodia',    layers: { drums: true,  chords: true,  bass: true,  melody: true,  pad: false, texture: true }, drumMode: 'full',    energy: 1 },
    breakdown: { label: 'Respiro',    layers: { drums: true,  chords: true,  bass: false, melody: false, pad: true,  texture: true }, drumMode: 'minimal', energy: 0.6 },
    outro:     { label: 'Final',      layers: { drums: false, chords: true,  bass: false, melody: true,  pad: true,  texture: true }, drumMode: 'none',    energy: 0.5 }
  };

  function section(kind, bars) {
    const k = SECTION_KINDS[kind];
    return { id: 's' + Math.random().toString(36).slice(2, 8), kind, name: k.label, bars: bars || 8, layers: Object.assign({}, k.layers), drumMode: k.drumMode, energy: k.energy, fill: kind !== 'intro' && kind !== 'outro' };
  }

  // monta uma estrutura que preenche a duracao pedida (minutos)
  function buildStructure(minutes, bpm) {
    const barSec = (60 / bpm) * 4;
    const totalBars = Math.max(16, Math.round((minutes * 60) / barSec));
    const secs = [];
    let used = 0;
    const push = (kind, bars) => { secs.push(section(kind, bars)); used += bars; };
    push('intro', 4);
    const cycle = [['verse', 8], ['groove', 8], ['melody', 8], ['breakdown', 4], ['groove', 8], ['melody', 8], ['verse', 8], ['breakdown', 4]];
    const outroBars = 4;
    let i = 0;
    while (used + outroBars < totalBars) {
      const [k, b] = cycle[i % cycle.length];
      const room = totalBars - outroBars - used;
      if (room < 4) break;
      push(k, Math.min(b, room - (room % 4 === 0 ? 0 : room % 4) || room));
      i++;
    }
    push('outro', outroBars);
    return secs;
  }

  function defaultProject() {
    const bpm = 78;
    return {
      version: 1,
      name: 'Minha faixa lo-fi',
      bpm,
      swing: 0.24,
      keyPc: 0,            // C
      mode: 'major',
      transpose: 0,
      progressionId: 'jazzy-251',
      customChords: null,  // [{root, quality}] relativo a tonica quando preenchido
      chordBeats: 4,       // duracao de cada acorde em beats (4 = 1 compasso, 8 = 2 compassos)
      seed: 20240601,
      minutes: 3,
      humanize: 0.5,
      beatId: 'dusty-chill',
      sections: buildStructure(3, bpm),
      tracks: {
        drums:  { on: true, vol: 0.85, kit: 'dusty', mutes: {}, laneVol: {}, density: 1 },
        chords: { on: true, vol: 0.75, inst: 'rhodes', tone: 0.45, octave: 0, pattern: 'comp', voicing: 'jazz' },
        bass:   { on: true, vol: 0.8, inst: 'upright', octave: 0, pattern: 'groove' },
        melody: { on: true, vol: 0.55, inst: 'kalimba', tone: 0.5, octave: 0, density: 0.45, scale: 'auto', motifSeed: 1 },
        pad:    { on: true, vol: 0.45, inst: 'pad', tone: 0.35, octave: 0 },
        texture:{ on: true, vol: 0.5, vinyl: 0.7, rain: 0, hiss: 0.35, fire: 0 }
      },
      fx: {
        warmth: 0.55,      // filtro passa-baixa geral (0 = escuro, 1 = aberto)
        tape: 0.4,         // wow & flutter (oscilação de pitch)
        saturation: 0.35,
        reverb: 0.3,
        reverbSize: 0.5,
        sidechain: 0.25,   // "pump" do bumbo nos acordes
        crush: 0.0,        // reducao de bits
        stereo: 0.5,
        master: 0.85
      },
      userBeats: []
    };
  }

  function cloneProject(p) { return JSON.parse(JSON.stringify(p)); }

  function projectBars(p) { return p.sections.reduce((s, x) => s + x.bars, 0); }
  function projectSeconds(p) { return projectBars(p) * (60 / p.bpm) * 4; }

  function fmtTime(sec) {
    sec = Math.max(0, Math.round(sec));
    return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
  }

  // aceita projetos antigos/incompletos mesclando com os padroes
  function sanitizeProject(raw) {
    const d = defaultProject();
    const p = Object.assign(d, raw || {});
    ['drums', 'chords', 'bass', 'melody', 'pad', 'texture'].forEach((k) => { p.tracks[k] = Object.assign(d.tracks[k], (raw && raw.tracks && raw.tracks[k]) || {}); });
    p.fx = Object.assign(defaultProject().fx, (raw && raw.fx) || {});
    if (!Array.isArray(p.sections) || !p.sections.length) p.sections = buildStructure(p.minutes || 3, p.bpm);
    p.sections.forEach((s) => { s.layers = Object.assign({ drums: true, chords: true, bass: true, melody: true, pad: true, texture: true }, s.layers || {}); s.id = s.id || 's' + Math.random().toString(36).slice(2, 8); });
    p.userBeats = Array.isArray(p.userBeats) ? p.userBeats : [];
    return p;
  }

  Object.assign(LoFi, { SECTION_KINDS, makeSection: section, buildStructure, defaultProject, cloneProject, projectBars, projectSeconds, fmtTime, sanitizeProject });
  if (typeof module !== 'undefined' && module.exports) module.exports = LoFi;
})(typeof globalThis !== 'undefined' ? globalThis : this);
