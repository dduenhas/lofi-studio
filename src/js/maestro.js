/* Lo-Fi Studio — Maestro: inteligencia musical (gera, analisa, afina e conversa em portugues) */
(function (root) {
  const LoFi = (root.LoFi = root.LoFi || {});

  /* ---------- perfis de humor ---------- */
  const MOOD = {
    chill:     { keys: [0, 5, 7, 10], bpm: [72, 82], swing: 0.24, kit: 'dusty',  chordInst: 'rhodes', melInst: 'kalimba', bass: 'upright',   bassPat: 'groove', cats: ['Chill', 'Boom Bap'], fx: { warmth: 0.5, tape: 0.4, saturation: 0.35, reverb: 0.3, sidechain: 0.25 }, tex: { vinyl: 0.7, rain: 0, hiss: 0.35, fire: 0 }, dens: 0.42 },
    jazzy:     { keys: [3, 10, 5, 8], bpm: [80, 92], swing: 0.42, kit: 'boombap', chordInst: 'rhodes', melInst: 'vibes',   bass: 'upright',   bassPat: 'walk',   cats: ['Jazzy', 'Swing'], fx: { warmth: 0.6, tape: 0.3, saturation: 0.3, reverb: 0.28, sidechain: 0.15 }, tex: { vinyl: 0.6, rain: 0, hiss: 0.25, fire: 0 }, dens: 0.5 },
    warm:      { keys: [5, 0, 7, 3], bpm: [72, 80], swing: 0.24, kit: 'dusty',  chordInst: 'piano',  melInst: 'guitar',  bass: 'upright',   bassPat: 'groove', cats: ['Chill', 'Latino'], fx: { warmth: 0.42, tape: 0.45, saturation: 0.4, reverb: 0.3, sidechain: 0.2 }, tex: { vinyl: 0.6, rain: 0, hiss: 0.4, fire: 0.35 }, dens: 0.4 },
    dreamy:    { keys: [2, 9, 4, 7], bpm: [66, 76], swing: 0.2,  kit: 'soft',   chordInst: 'rhodes', melInst: 'bell',    bass: 'sub',       bassPat: 'root',   cats: ['Minimal', 'Chill'], fx: { warmth: 0.45, tape: 0.55, saturation: 0.3, reverb: 0.55, sidechain: 0.3 }, tex: { vinyl: 0.4, rain: 0.1, hiss: 0.45, fire: 0 }, dens: 0.35 },
    sad:       { keys: [9, 2, 4, 7], bpm: [64, 74], swing: 0.22, kit: 'soft',   chordInst: 'piano',  melInst: 'vibes',   bass: 'sub',       bassPat: 'root',   cats: ['Chill', 'Minimal'], fx: { warmth: 0.4, tape: 0.5, saturation: 0.35, reverb: 0.4, sidechain: 0.2 }, tex: { vinyl: 0.55, rain: 0.35, hiss: 0.4, fire: 0 }, dens: 0.3 },
    rainy:     { keys: [9, 2, 7, 4], bpm: [64, 72], swing: 0.24, kit: 'soft',   chordInst: 'rhodes', melInst: 'kalimba', bass: 'sub',       bassPat: 'groove', cats: ['Chill', 'Minimal'], fx: { warmth: 0.38, tape: 0.5, saturation: 0.3, reverb: 0.42, sidechain: 0.2 }, tex: { vinyl: 0.35, rain: 0.75, hiss: 0.3, fire: 0 }, dens: 0.32 },
    night:     { keys: [0, 7, 2, 9], bpm: [70, 80], swing: 0.2,  kit: 'tape808', chordInst: 'rhodes', melInst: 'synth',   bass: 'synthbass', bassPat: 'groove', cats: ['Chill', 'Trap Lo-Fi'], fx: { warmth: 0.38, tape: 0.35, saturation: 0.45, reverb: 0.4, sidechain: 0.4 }, tex: { vinyl: 0.5, rain: 0.15, hiss: 0.35, fire: 0 }, dens: 0.36 },
    moody:     { keys: [7, 0, 2, 9], bpm: [72, 82], swing: 0.22, kit: 'boombap', chordInst: 'rhodes', melInst: 'rhodes',  bass: 'synthbass', bassPat: 'groove', cats: ['Boom Bap', 'Chill'], fx: { warmth: 0.42, tape: 0.4, saturation: 0.42, reverb: 0.35, sidechain: 0.3 }, tex: { vinyl: 0.6, rain: 0, hiss: 0.35, fire: 0 }, dens: 0.38 },
    focus:     { keys: [5, 0, 7, 10], bpm: [70, 80], swing: 0.18, kit: 'soft',   chordInst: 'rhodes', melInst: 'kalimba', bass: 'sub',       bassPat: 'root',   cats: ['Minimal', 'Chill'], fx: { warmth: 0.5, tape: 0.3, saturation: 0.25, reverb: 0.25, sidechain: 0.2 }, tex: { vinyl: 0.35, rain: 0.1, hiss: 0.3, fire: 0 }, dens: 0.22 },
    nostalgic: { keys: [0, 5, 7, 3], bpm: [70, 80], swing: 0.26, kit: 'dusty',  chordInst: 'guitar', melInst: 'flute',   bass: 'upright',   bassPat: 'walk',   cats: ['Boom Bap', 'Chill'], fx: { warmth: 0.34, tape: 0.65, saturation: 0.45, reverb: 0.33, sidechain: 0.15, crush: 0.08 }, tex: { vinyl: 0.85, rain: 0, hiss: 0.5, fire: 0 }, dens: 0.4 },
    happy:     { keys: [0, 7, 5, 2], bpm: [82, 92], swing: 0.26, kit: 'crisp',  chordInst: 'rhodes', melInst: 'kalimba', bass: 'upright',   bassPat: 'octave', cats: ['Boom Bap', 'Swing', 'Latino'], fx: { warmth: 0.62, tape: 0.25, saturation: 0.3, reverb: 0.25, sidechain: 0.25 }, tex: { vinyl: 0.5, rain: 0, hiss: 0.25, fire: 0 }, dens: 0.55 }
  };

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rn = (n, d) => { const f = Math.pow(10, d || 2); return Math.round(n * f) / f; };

  /* ---------- rankings (decisoes guiadas) ---------- */
  function rankProgressions(project, mood) {
    const m = mood || project._mood || 'chill';
    return LoFi.PROGRESSIONS.map((p) => {
      let s = 0; const why = [];
      if (p.moods.indexOf(m) >= 0) { s += 3; why.push('combina com o clima "' + m + '"'); }
      if (p.mode === project.mode) { s += 2; why.push('mesmo modo da faixa'); }
      if (p.id === project.progressionId) s += 0.5;
      return { prog: p, score: s, why };
    }).sort((a, b) => b.score - a.score);
  }

  function rankBeats(project, mood, energy) {
    const m = MOOD[mood || project._mood || 'chill'] || MOOD.chill;
    return LoFi.allBeats(project).map((b) => {
      let s = 0; const why = [];
      const inRange = project.bpm >= b.bpm[0] - 4 && project.bpm <= b.bpm[1] + 4;
      if (inRange) { s += 3; why.push('funciona em ' + project.bpm + ' BPM'); }
      if (m.cats.indexOf(b.category) >= 0) { s += 2; why.push('categoria ' + b.category); }
      if (energy != null) s += 2 - Math.abs(b.energy - energy);
      if (Math.abs(b.swing - project.swing) < 0.12) { s += 1; why.push('swing parecido'); }
      return { beat: b, score: s, why };
    }).sort((a, b) => b.score - a.score);
  }

  /* ---------- aplicar humor ---------- */
  function applyMood(project, mood, rng, opts) {
    opts = opts || {};
    const cfg = MOOD[mood] || MOOD.chill;
    project._mood = mood;
    const ranked = rankProgressions(project, mood).filter((r) => r.score >= 3);
    const top = ranked.slice(0, 4);
    const prog = (top.length ? rng.pick(top) : { prog: LoFi.PROGRESSIONS[0] }).prog;
    project.progressionId = prog.id;
    project.customChords = null;
    project.mode = prog.mode;
    project.keyPc = rng.pick(cfg.keys);
    project.transpose = 0;
    project.bpm = rng.int(cfg.bpm[0], cfg.bpm[1]);
    project.swing = clamp(cfg.swing + rng.range(-0.04, 0.04), 0, 0.6);
    const t = project.tracks;
    t.drums.kit = cfg.kit;
    t.chords.inst = cfg.chordInst; t.chords.pattern = mood === 'dreamy' || mood === 'focus' ? 'sustain' : mood === 'jazzy' ? 'comp' : rng.pick(['comp', 'comp', 'stabs', 'arp']);
    t.melody.inst = cfg.melInst; t.melody.density = cfg.dens; t.melody.motifSeed = rng.int(1, 9999);
    t.bass.inst = cfg.bass; t.bass.pattern = cfg.bassPat;
    t.pad.inst = mood === 'night' ? 'synth' : 'pad';
    Object.assign(project.fx, { crush: 0 }, cfg.fx);
    Object.assign(t.texture, cfg.tex);
    const beats = rankBeats(project, mood, opts.energy).slice(0, 4);
    project.beatId = rng.pick(beats).beat.id;
    const b = LoFi.findBeat(project, project.beatId);
    project.swing = clamp((project.swing + b.swing) / 2, 0, 0.6);
    return project;
  }

  /* ---------- gerar do zero ---------- */
  function generate(prefs) {
    prefs = prefs || {};
    const seed = prefs.seed || Math.floor(Math.random() * 1e9);
    const rng = LoFi.makeRng(seed);
    const p = LoFi.defaultProject();
    p.seed = seed;
    p.minutes = prefs.minutes || 3;
    p.name = prefs.name || 'Faixa do Maestro';
    const mood = prefs.mood || rng.pick(['chill', 'jazzy', 'warm', 'dreamy', 'rainy', 'night', 'focus', 'nostalgic']);
    applyMood(p, mood, rng, { energy: prefs.energy });
    p.chordBeats = mood === 'dreamy' || mood === 'sad' ? 8 : 4;
    if (prefs.energy === 1) { p.tracks.melody.density *= 0.7; p.tracks.drums.density = 0.85; }
    if (prefs.energy === 3) { p.tracks.melody.density = Math.min(0.7, p.tracks.melody.density * 1.3); p.tracks.drums.density = 1.15; }
    p.sections = LoFi.buildStructure(p.minutes, p.bpm);
    return p;
  }

  function newVariation(project, amount) {
    const rng = LoFi.makeRng((project.seed * 13 + Date.now()) >>> 0);
    amount = amount == null ? 1 : amount;
    project.seed = rng.int(1, 1e9);
    project.tracks.melody.motifSeed = rng.int(1, 9999);
    if (amount > 0.5) {
      const beats = rankBeats(project, project._mood).slice(0, 5);
      project.beatId = rng.pick(beats).beat.id;
    }
    return project;
  }

  /* ---------- análise: pontuacao + conselhos com correcao 1-clique ---------- */
  function analyze(project) {
    const issues = [];
    const P = project, t = P.tracks, fx = P.fx;
    const add = (level, id, title, text, fix) => issues.push({ level, id, title, text, fix });
    const beat = LoFi.findBeat(P, P.beatId);
    const secs = P.sections;
    const prog = LoFi.PROGRESSIONS.find((x) => x.id === P.progressionId);

    if (P.bpm > 98) add('warn', 'bpm-high', 'Andamento rápido demais para lo-fi', 'Lo-fi hip-hop vive entre 62 e 92 BPM. Acima disso a faixa perde o clima "relaxado".', (p) => { p.bpm = 86; });
    else if (P.bpm < 58) add('tip', 'bpm-low', 'Andamento muito lento', 'Abaixo de 60 BPM a bateria fica arrastada. Experimente 64-72.', (p) => { p.bpm = 66; });
    else add('ok', 'bpm-ok', 'Andamento no ponto', P.bpm + ' BPM está dentro da faixa clássica do lo-fi.');

    if (beat && (P.bpm < beat.bpm[0] - 6 || P.bpm > beat.bpm[1] + 6)) add('tip', 'beat-bpm', 'Beat fora do andamento ideal', '"' + beat.name + '" foi pensado para ' + beat.bpm[0] + '-' + beat.bpm[1] + ' BPM.', (p) => { p.bpm = Math.round((beat.bpm[0] + beat.bpm[1]) / 2); });

    if (P.swing < 0.1) add('tip', 'swing-low', 'Ritmo muito "quadrado"', 'Um pouco de swing (18-30%) é a alma do lo-fi: faz as notas "arrastarem" de leve.', (p) => { p.swing = 0.24; });
    if (P.humanize < 0.2) add('tip', 'human-low', 'Pouca humanização', 'Sem variação de tempo e dinamica, soa como maquina. Suba para ~50%.', (p) => { p.humanize = 0.5; });

    if (fx.warmth > 0.82) add('warn', 'bright', 'Som brilhante demais', 'O lo-fi pede agudos suaves. Reduza o brilho (Calor) para um som abafado e aconchegante.', (p) => { p.fx.warmth = 0.55; });
    if (fx.warmth < 0.18) add('warn', 'dark', 'Som escuro demais', 'Com o filtro tao fechado a melodia some. Abra um pouco.', (p) => { p.fx.warmth = 0.35; });
    if (fx.reverb > 0.65) add('tip', 'verb', 'Reverb exagerado', 'Muito reverb deixa tudo distante e embolado, principalmente com pad.', (p) => { p.fx.reverb = 0.4; });
    if (fx.saturation > 0.75 || fx.crush > 0.5) add('tip', 'dirty', 'Distorção muito alta', 'Saturação e bitcrush fortes mascaram os acordes. Use com moderação.', (p) => { p.fx.saturation = 0.45; p.fx.crush = Math.min(p.fx.crush, 0.15); });
    if (fx.tape > 0.85) add('tip', 'wow', 'Oscilação de fita exagerada', 'Wow/flutter muito alto desafina as notas de forma desagradavel.', (p) => { p.fx.tape = 0.5; });
    if (t.texture.on && t.texture.vinyl < 0.05 && t.texture.hiss < 0.05 && t.texture.rain < 0.05 && t.texture.fire < 0.05) add('tip', 'tex', 'Sem textura', 'Um leve chiado ou vinil da "cola" e aquele carater analogico.', (p) => { p.tracks.texture.vinyl = 0.5; p.tracks.texture.hiss = 0.3; });
    if (t.texture.on && t.texture.vol * (t.texture.vinyl + t.texture.rain + t.texture.hiss + t.texture.fire) > 1.7) add('tip', 'tex-loud', 'Textura alta demais', 'O ruído está competindo com a música.', (p) => { p.tracks.texture.vol = 0.4; });
    if (fx.sidechain < 0.05 && t.drums.on && t.pad.on) add('tip', 'side', 'Sem "respiro" do bumbo', 'Um pouco de sidechain deixa o bumbo respirar sobre os acordes.', (p) => { p.fx.sidechain = 0.25; });

    if (t.melody.density > 0.72) add('warn', 'mel-dens', 'Melodia lotada', 'Lo-fi funciona com espaço. Menos notas = mais emoção.', (p) => { p.tracks.melody.density = 0.45; });
    if (t.melody.on && t.chords.on && t.melody.inst === t.chords.inst && ['rhodes', 'piano', 'guitar'].indexOf(t.melody.inst) >= 0) add('tip', 'same-inst', 'Melodia e acordes no mesmo instrumento', 'Os timbres se misturam. Troque a melodia por kalimba, vibrafone ou flauta.', (p) => { p.tracks.melody.inst = 'kalimba'; });
    if (t.bass.on && t.bass.inst === 'bass808' && t.drums.kit !== 'tape808') add('tip', 'bass808', '808 com kit que não é 808', 'O grave 808 é muito longo para esse kit; um contrabaixo ou sub fica mais limpo.', (p) => { p.tracks.bass.inst = 'sub'; });
    if (t.chords.on && t.pad.on && t.chords.inst === 'pad') add('tip', 'pad-dup', 'Acordes e pad duplicados', 'Os dois usam o mesmo som; troque os acordes para Rhodes ou piano.', (p) => { p.tracks.chords.inst = 'rhodes'; });
    if (t.chords.on && t.chords.tone > 0.85) add('tip', 'tone', 'Timbre dos acordes muito agudo', 'Reduza o brilho do instrumento para ficar mais macio.', (p) => { p.tracks.chords.tone = 0.5; });

    if (prog && prog.mode !== P.mode && !P.customChords) add('tip', 'mode', 'Modo diferente da progressão', 'A progressão "' + prog.name + '" foi escrita em modo ' + (LoFi.MODE_LABELS[prog.mode] || prog.mode) + '.', (p) => { p.mode = prog.mode; });
    if (t.melody.on && t.melody.scale !== 'auto') {
      const maj = ['major', 'lydian', 'mixolydian'].indexOf(P.mode) >= 0;
      const minScale = ['minor', 'pentatonicMinor', 'blues', 'dorian', 'phrygian'].indexOf(t.melody.scale) >= 0;
      if (maj && minScale) add('tip', 'scale', 'Escala da melodia choca com a harmonia', 'A faixa está em modo maior e a melodia usa escala menor (e vice-versa).', (p) => { p.tracks.melody.scale = 'auto'; });
    }

    const secsN = secs.length;
    const totalMin = LoFi.projectSeconds(P) / 60;
    if (secs.length && secs[0].layers.drums && secs[0].drumMode !== 'none') add('tip', 'intro', 'Entrada sem respiro', 'Comece com acordes e textura, e deixe a bateria entrar só no verso.', (p) => { p.sections[0].layers.drums = false; p.sections[0].drumMode = 'none'; p.sections[0].layers.bass = false; });
    if (totalMin > 2.5 && !secs.some((s) => s.kind === 'breakdown')) add('tip', 'break', 'Faixa longa sem pausa', 'Uma seção de "respiro" (só acordes e pad) a cada ~2 minutos evita monotonia.', (p) => { const i = Math.floor(p.sections.length / 2); p.sections.splice(i, 0, LoFi.makeSection('breakdown', 4)); });
    if (totalMin > 4 && secs.filter((s) => s.layers.melody).length < 2) add('tip', 'mel-few', 'Pouca melodia para uma faixa longa', 'Distribua a melodia em mais seções.', (p) => { p.sections.forEach((s, i) => { if (s.kind === 'groove' || s.kind === 'melody') s.layers.melody = true; }); });
    if (secs.some((s) => Object.values(s.layers).filter(Boolean).length >= 6 && s.layers.melody && s.layers.pad && s.layers.drums && s.layers.bass && s.layers.chords && s.energy > 1.05)) add('tip', 'dense', 'Seção com tudo ligado', 'Tirar uma camada (ex.: o pad) abre espaço para os outros instrumentos.');
    if (!t.drums.on && !t.chords.on && !t.melody.on && !t.pad.on) add('warn', 'silence', 'Nenhum instrumento ligado', 'Ligue ao menos acordes ou bateria.', (p) => { p.tracks.chords.on = true; p.tracks.drums.on = true; });
    void secsN;

    const pen = issues.reduce((s, i) => s + (i.level === 'warn' ? 12 : i.level === 'tip' ? 5 : 0), 0);
    const score = clamp(100 - pen, 20, 100);
    return { score, issues };
  }

  function autoTune(project) {
    const res = analyze(project);
    let n = 0;
    res.issues.forEach((i) => { if (i.fix) { i.fix(project); n++; } });
    return n;
  }

  /* ---------- conversa em portugues ---------- */
  function norm(s) { return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  const NOTE_PT = { do: 0, re: 2, mi: 4, fa: 5, sol: 7, la: 9, si: 11, c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };

  function parseKey(txt) {
    const m = /\b(?:em|tom de|tonalidade de|key)\s+(do|re|mi|fa|sol|la|si|[a-g])\s*(sustenido|#|bemol|b)?\s*(maior|menor|major|minor|m)?\b/.exec(txt);
    if (!m) return null;
    let pc = NOTE_PT[m[1]];
    if (m[2] === 'sustenido' || m[2] === '#') pc = (pc + 1) % 12;
    if (m[2] === 'bemol' || (m[2] === 'b' && m[1] !== 'b')) pc = (pc + 11) % 12;
    const minor = m[3] === 'menor' || m[3] === 'minor' || m[3] === 'm';
    return { pc, minor };
  }

  const HELP = 'Tente: "mais triste", "mais jazzy", "mais lento", "mais chuva", "mais vinil", "sem bateria", "tira a melodia", "outra melodia", "novo beat", "outros acordes", "faixa de 10 minutos", "em la menor", "um tom acima", "mais quente", "mais reverb", "mais swing", "mais simples".';

  function command(project, text) {
    const q = norm(text);
    const t = project.tracks, fx = project.fx;
    const done = [];
    const rng = LoFi.makeRng((Date.now() ^ project.seed) >>> 0);
    const has = (re) => re.test(q);
    const nudge = (obj, k, d, lo, hi) => { obj[k] = rn(clamp(obj[k] + d, lo == null ? 0 : lo, hi == null ? 1 : hi), 2); };
    let moodApplied = null;

    const moods = [[/triste|melanc|sombri|choro/, 'sad'], [/alegre|feliz|animad|ensolarad|sol\b/, 'happy'], [/sonh|etere|flutu/, 'dreamy'], [/jazz/, 'jazzy'], [/noite|noturn|madrugada|estrada/, 'night'], [/foco|estud|concentr|trabalh/, 'focus'], [/nostalg|saudade|retro|anos 90|vhs/, 'nostalgic'], [/aconcheg|café|lareira|inverno/, 'warm'], [/introspec|pensativ/, 'moody']];
    for (const [re, m] of moods) if (has(re)) { applyMood(project, m, rng); moodApplied = m; done.push('clima ' + (LoFi.MOODS.find((x) => x.id === m) || { label: m }).label); break; }
    if (has(/chuv/) && !has(/menos chuv|sem chuv/)) { nudge(t.texture, 'rain', 0.3); t.texture.on = true; done.push('mais chuva'); }
    if (has(/menos chuv|sem chuv/)) { t.texture.rain = 0; done.push('sem chuva'); }
    if (has(/mais (vinil|estalo|poeira)/)) { nudge(t.texture, 'vinyl', 0.25); done.push('mais vinil'); }
    if (has(/menos (vinil|estalo|poeira)|sem vinil/)) { nudge(t.texture, 'vinyl', -0.3); done.push('menos vinil'); }
    if (has(/mais (chiado|fita)/)) { nudge(t.texture, 'hiss', 0.25); nudge(fx, 'tape', 0.2); done.push('mais fita'); }
    if (has(/lareira|fogueira/)) { t.texture.fire = 0.5; done.push('lareira'); }

    if (has(/mais lent|devagar|desacelera|relax/)) { project.bpm = clamp(project.bpm - 6, 56, 110); done.push('BPM ' + project.bpm); }
    if (has(/mais rapid|acelera|mais agitad|mais energi/)) { project.bpm = clamp(project.bpm + 6, 56, 110); done.push('BPM ' + project.bpm); }
    if (has(/mais quente|aconchegante|mais abafad|mais escur/)) { nudge(fx, 'warmth', -0.12); done.push('mais calor'); }
    if (has(/mais brilh|mais abert|mais claro|menos abafad/)) { nudge(fx, 'warmth', 0.12); done.push('mais brilho'); }
    if (has(/mais reverb|mais espaço|mais eco|mais amplo/)) { nudge(fx, 'reverb', 0.15); done.push('mais reverb'); }
    if (has(/menos reverb|menos eco|mais seco/)) { nudge(fx, 'reverb', -0.15); done.push('menos reverb'); }
    if (has(/mais swing|mais balanco|mais malemol/)) { nudge(project, 'swing', 0.08, 0, 0.6); done.push('mais swing'); }
    if (has(/menos swing|mais quadrad|mais reto/)) { nudge(project, 'swing', -0.08, 0, 0.6); done.push('menos swing'); }
    if (has(/mais suj|mais lo-?fi|mais gasto|mais satur/)) { nudge(fx, 'saturation', 0.15); nudge(fx, 'tape', 0.15); nudge(fx, 'crush', 0.08, 0, 0.4); done.push('mais lo-fi'); }
    if (has(/mais limp|menos lo-?fi/)) { nudge(fx, 'saturation', -0.15); nudge(fx, 'crush', -0.1); nudge(fx, 'tape', -0.15); done.push('mais limpo'); }
    if (has(/mais simples|minimal|menos coisa|mais vazi/)) { t.melody.density = rn(clamp(t.melody.density - 0.15, 0.1, 0.8), 2); t.drums.density = 0.8; done.push('mais simples'); }
    if (has(/mais cheio|mais intens|mais complex/)) { t.melody.density = rn(clamp(t.melody.density + 0.15, 0.1, 0.8), 2); t.drums.density = 1.15; done.push('mais cheio'); }

    const tog = (re, track, label) => {
      const off = new RegExp('(sem|tira|tire|remove|desliga|mute) (a |o |as |os )?(' + re + ')'); const on = new RegExp('(com|coloca|poe|adiciona|liga|volta) (a |o |as |os )?(' + re + ')');
      if (off.test(q)) { t[track].on = false; done.push('sem ' + label); } else if (on.test(q)) { t[track].on = true; done.push('com ' + label); }
    };
    tog('bateria|beat|ritmo', 'drums', 'bateria'); tog('melodia', 'melody', 'melodia'); tog('baixo|grave', 'bass', 'baixo'); tog('pad|cama', 'pad', 'pad'); tog('acorde|harmonia', 'chords', 'acordes'); tog('textura|ruído|vinil', 'texture', 'textura');

    if (has(/outra melodia|nova melodia|melodia nova/)) { t.melody.motifSeed = rng.int(1, 9999); done.push('nova melodia'); }
    if (has(/novo beat|outro beat|beat novo|outra bateria/)) { const c = rankBeats(project, project._mood).filter((r) => r.beat.id !== project.beatId).slice(0, 5); project.beatId = rng.pick(c).beat.id; done.push('beat "' + LoFi.findBeat(project, project.beatId).name + '"'); }
    if (has(/outros acordes|nova progressão|outra progressão|acordes novos|outra harmonia/)) { const c = rankProgressions(project).filter((r) => r.prog.id !== project.progressionId).slice(0, 4); const pr = rng.pick(c).prog; project.progressionId = pr.id; project.mode = pr.mode; project.customChords = null; done.push('progressão "' + pr.name + '"'); }
    if (has(/outro instrumento|trocar? (o )?piano|trocar? (a )?melodia/)) { const l = LoFi.INSTRUMENTS.melody.filter((i) => i.id !== t.melody.inst); t.melody.inst = rng.pick(l).id; done.push('melodia em ' + t.melody.inst); }

    const mm = /(\d+)\s*(?:min|minuto)/.exec(q);
    if (mm) { const mins = clamp(parseInt(mm[1], 10), 1, 60); project.minutes = mins; project.sections = LoFi.buildStructure(mins, project.bpm); done.push(mins + ' minutos'); }

    const key = parseKey(q);
    if (key) {
      project.keyPc = key.pc; project.transpose = 0;
      if (key.minor && ['major', 'lydian', 'mixolydian'].indexOf(project.mode) >= 0) { const c = rankProgressions(project, 'sad').find((r) => r.prog.mode === 'minor'); if (c) { project.progressionId = c.prog.id; project.mode = 'minor'; project.customChords = null; } }
      if (!key.minor && ['minor', 'dorian', 'phrygian'].indexOf(project.mode) >= 0) { const c = rankProgressions(project, 'happy').find((r) => r.prog.mode === 'major'); if (c) { project.progressionId = c.prog.id; project.mode = 'major'; project.customChords = null; } }
      done.push('tom ' + LoFi.noteName(key.pc, LoFi.useFlats(key.pc, key.minor ? 'minor' : 'major')) + (key.minor ? ' menor' : ' maior'));
    }
    const up = /(\d+|um|dois|tres|meio)\s*(tom|tons|semitom|semitons)\s*(acima|abaixo)/.exec(q);
    if (up) {
      const n = { um: 1, dois: 2, tres: 3, meio: 0.5 }[up[1]] || parseInt(up[1], 10) || 1;
      const semis = up[2].indexOf('semi') === 0 || up[1] === 'meio' ? Math.round(n === 0.5 ? 1 : n) : n * 2;
      project.transpose = clamp(project.transpose + (up[3] === 'acima' ? semis : -semis), -12, 12);
      done.push('transposto ' + (project.transpose >= 0 ? '+' : '') + project.transpose);
    }
    if (has(/afina|melhora|arruma|corrige|ajusta tudo|deixa bonit/)) { const n = autoTune(project); done.push(n + ' ajustes automáticos'); }

    if (!done.length) return { changed: false, message: 'Não entendi esse pedido. ' + HELP };
    return { changed: true, message: 'Feito: ' + done.join(', ') + '.', mood: moodApplied };
  }

  Object.assign(LoFi, { MOOD_PROFILES: MOOD, rankProgressions, rankBeats, applyMood, generateProject: generate, newVariation, analyze, autoTune, maestroCommand: command, MAESTRO_HELP: HELP });
  if (typeof module !== 'undefined' && module.exports) module.exports = LoFi;
})(typeof globalThis !== 'undefined' ? globalThis : this);
