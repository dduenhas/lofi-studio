/* Lo-Fi Studio — templates de composicao prontos para modificar */
(function (root) {
  const LoFi = (root.LoFi = root.LoFi || {});

  // cada template e uma funcao que parte do projeto padrao e aplica um "patch"
  function T(id, name, emoji, desc, tips, patch) {
    return { id, name, emoji, desc, tips, build() { const p = LoFi.defaultProject(); p.name = name; patch(p); p.sections = LoFi.buildStructure(p.minutes, p.bpm); return p; } };
  }

  const TEMPLATES = [
    T('cafe-jazzy', 'Café da Manhã Jazzy', '☕', 'Rhodes suave, contrabaixo caminhando e vibrafone. Swing alto, clima de cafeteria.',
      'Troque o vibrafone por flauta para um ar mais "bossa". Suba o swing para 45%.',
      (p) => { Object.assign(p, { bpm: 84, swing: 0.42, keyPc: 3, mode: 'major', progressionId: 'jazzy-251', beatId: 'jazzy-swing', _mood: 'jazzy', seed: 4201 });
        Object.assign(p.tracks.drums, { kit: 'boombap' }); Object.assign(p.tracks.chords, { inst: 'rhodes', pattern: 'comp' }); Object.assign(p.tracks.bass, { inst: 'upright', pattern: 'walk' }); Object.assign(p.tracks.melody, { inst: 'vibes', density: 0.5, motifSeed: 12 });
        Object.assign(p.fx, { warmth: 0.6, tape: 0.3, reverb: 0.28 }); Object.assign(p.tracks.texture, { vinyl: 0.6, hiss: 0.25 }); }),
    T('chuva-janela', 'Chuva na Janela', '🌧️', 'Acordes lentos e melancólicos com chuva de fundo. Perfeito para ler ou dormir.',
      'Aumente a chuva para 100% e reduza a bateria no mixer para quase ambiente.',
      (p) => { Object.assign(p, { bpm: 68, swing: 0.24, keyPc: 9, mode: 'minor', progressionId: 'rainy-minor', beatId: 'rainy-day', _mood: 'rainy', chordBeats: 8, seed: 777 });
        Object.assign(p.tracks.drums, { kit: 'soft' }); Object.assign(p.tracks.chords, { inst: 'rhodes', pattern: 'sustain' }); Object.assign(p.tracks.bass, { inst: 'sub', pattern: 'root' }); Object.assign(p.tracks.melody, { inst: 'kalimba', density: 0.3, motifSeed: 55 });
        Object.assign(p.fx, { warmth: 0.38, reverb: 0.45, tape: 0.5 }); Object.assign(p.tracks.texture, { vinyl: 0.3, rain: 0.8, hiss: 0.3 }); }),
    T('estudo-profundo', 'Estudo Profundo', '📚', 'Minimalista, previsível e sem distrações. Melodia esparsa e bateria suave.',
      'Deixe a melodia com densidade abaixo de 25% para não tirar a concentração.',
      (p) => { Object.assign(p, { bpm: 74, swing: 0.18, keyPc: 5, mode: 'major', progressionId: 'study', beatId: 'study-beats', _mood: 'focus', minutes: 8, seed: 31337 });
        Object.assign(p.tracks.drums, { kit: 'soft', density: 0.9 }); Object.assign(p.tracks.chords, { inst: 'rhodes', pattern: 'sustain' }); Object.assign(p.tracks.bass, { inst: 'sub', pattern: 'root' }); Object.assign(p.tracks.melody, { inst: 'kalimba', density: 0.22, motifSeed: 9 });
        Object.assign(p.fx, { warmth: 0.5, reverb: 0.25 }); Object.assign(p.tracks.texture, { vinyl: 0.35, hiss: 0.3, rain: 0.1 }); }),
    T('viagem-noturna', 'Viagem Noturna', '🌃', 'Sintetizadores, baixo pulsante e 808 suave. Cidade de madrugada.',
      'Aumente o sidechain para 50% para o "pump" clássico de synthwave lo-fi.',
      (p) => { Object.assign(p, { bpm: 76, swing: 0.2, keyPc: 0, mode: 'minor', progressionId: 'night-drive', beatId: 'night-drive', _mood: 'night', seed: 9090 });
        Object.assign(p.tracks.drums, { kit: 'tape808' }); Object.assign(p.tracks.chords, { inst: 'rhodes', pattern: 'stabs' }); Object.assign(p.tracks.bass, { inst: 'synthbass', pattern: 'groove' }); Object.assign(p.tracks.melody, { inst: 'synth', density: 0.38, motifSeed: 301 }); Object.assign(p.tracks.pad, { inst: 'synth' });
        Object.assign(p.fx, { warmth: 0.4, saturation: 0.45, reverb: 0.4, sidechain: 0.45 }); Object.assign(p.tracks.texture, { vinyl: 0.4, rain: 0.15 }); }),
    T('nostalgia-vhs', 'Nostalgia VHS', '📼', 'Fita gasta, violão nylon e flauta. Cheira a verão de 1995.',
      'Suba a oscilação de fita (Tape) para 70% e o bitcrush para 10% para o efeito "VHS".',
      (p) => { Object.assign(p, { bpm: 78, swing: 0.26, keyPc: 0, mode: 'major', progressionId: 'nostalgia', beatId: 'boom-bap-classic', _mood: 'nostalgic', seed: 1995 });
        Object.assign(p.tracks.drums, { kit: 'dusty' }); Object.assign(p.tracks.chords, { inst: 'guitar', pattern: 'arp' }); Object.assign(p.tracks.bass, { inst: 'upright', pattern: 'walk' }); Object.assign(p.tracks.melody, { inst: 'flute', density: 0.4, motifSeed: 88 });
        Object.assign(p.fx, { warmth: 0.34, tape: 0.7, saturation: 0.45, crush: 0.08 }); Object.assign(p.tracks.texture, { vinyl: 0.85, hiss: 0.55 }); }),
    T('por-do-sol', 'Pôr do Sol', '🌇', 'Alegre e luminoso: acordes maiores, sino e kalimba.',
      'Experimente transpor +2 tons para um clima ainda mais aberto.',
      (p) => { Object.assign(p, { bpm: 86, swing: 0.28, keyPc: 7, mode: 'major', progressionId: 'sunrise', beatId: 'head-nod', _mood: 'happy', seed: 2468 });
        Object.assign(p.tracks.drums, { kit: 'crisp' }); Object.assign(p.tracks.chords, { inst: 'rhodes', pattern: 'comp' }); Object.assign(p.tracks.bass, { inst: 'upright', pattern: 'octave' }); Object.assign(p.tracks.melody, { inst: 'bell', density: 0.5, motifSeed: 17 });
        Object.assign(p.fx, { warmth: 0.62, reverb: 0.3 }); Object.assign(p.tracks.texture, { vinyl: 0.45, hiss: 0.2 }); }),
    T('boom-bap-classico', 'Boom Bap Clássico', '🎤', 'Bateria forte e suja, baixo marcado e piano. Base ideal para rimar.',
      'Mude o beat para "Dilla Wobble" para um swing quebrado, estilo J Dilla.',
      (p) => { Object.assign(p, { bpm: 88, swing: 0.3, keyPc: 2, mode: 'minor', progressionId: 'minor-jazz', beatId: 'head-nod', _mood: 'moody', seed: 90210 });
        Object.assign(p.tracks.drums, { kit: 'boombap' }); Object.assign(p.tracks.chords, { inst: 'piano', pattern: 'stabs' }); Object.assign(p.tracks.bass, { inst: 'synthbass', pattern: 'groove' }); Object.assign(p.tracks.melody, { inst: 'rhodes', density: 0.3, motifSeed: 404 });
        Object.assign(p.fx, { warmth: 0.45, saturation: 0.5, reverb: 0.22, sidechain: 0.3 }); Object.assign(p.tracks.texture, { vinyl: 0.8, hiss: 0.35 }); }),
    T('lareira-inverno', 'Lareira de Inverno', '🔥', 'Violão, lareira estalando e um pad quente. Aconchego puro.',
      'Aumente a textura de lareira e abaixe a bateria para quase nada.',
      (p) => { Object.assign(p, { bpm: 70, swing: 0.22, keyPc: 5, mode: 'major', progressionId: 'dreamy-1', beatId: 'halftime-lofi', _mood: 'warm', chordBeats: 8, seed: 1225 });
        Object.assign(p.tracks.drums, { kit: 'soft', density: 0.8 }); Object.assign(p.tracks.chords, { inst: 'guitar', pattern: 'arp' }); Object.assign(p.tracks.bass, { inst: 'sub', pattern: 'root' }); Object.assign(p.tracks.melody, { inst: 'flute', density: 0.3, motifSeed: 61 });
        Object.assign(p.fx, { warmth: 0.4, reverb: 0.4, tape: 0.45 }); Object.assign(p.tracks.texture, { vinyl: 0.4, fire: 0.55, hiss: 0.35 }); }),
    T('em-branco', 'Em Branco (só o básico)', '📄', 'Começo limpo: bateria, acordes e baixo. Você monta o resto.',
      'Va em "Instrumentos" e ligue as camadas conforme for compondo.',
      (p) => { p.name = 'Nova faixa'; p.tracks.melody.on = false; p.tracks.pad.on = false; })
  ];

  Object.assign(LoFi, { TEMPLATES });
  if (typeof module !== 'undefined' && module.exports) module.exports = LoFi;
})(typeof globalThis !== 'undefined' ? globalThis : this);
