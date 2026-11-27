/* Aba "Instrumentos": camadas, timbres, oitavas, padroes, bateria com samples proprios */
(function (root) {
  const LoFi = root.LoFi, UI = LoFi.UI, S = UI.S, h = UI.h;

  // seletor de arquivo: dialogo nativo (Electron) ou <input type=file> (navegador)
  UI.pickFile = function (o) {
    return new Promise(async (resolve) => {
      if (UI.api) {
        const r = await UI.api.openFile({ filters: o.filters, asText: !!o.text });
        if (!r.ok) return resolve(null);
        return resolve(r.files[0]);
      }
      const inp = h('input', { type: 'file', accept: o.accept || '*', style: { display: 'none' } });
      inp.addEventListener('change', () => {
        const f = inp.files[0];
        if (!f) return resolve(null);
        const rd = new FileReader();
        rd.onload = () => resolve({ name: f.name, data: o.text ? rd.result : new Uint8Array(rd.result) });
        o.text ? rd.readAsText(f) : rd.readAsArrayBuffer(f);
      });
      document.body.appendChild(inp); inp.click(); setTimeout(() => inp.remove(), 60000);
    });
  };

  const CHORD_PATTERNS = [{ id: 'comp', label: 'Comping jazz (síncopa suave)' }, { id: 'stabs', label: 'Stabs (batidas curtas)' }, { id: 'arp', label: 'Arpejo' }, { id: 'sustain', label: 'Sustentado (calmo)' }];
  const BASS_PATTERNS = [{ id: 'groove', label: 'Segue o bumbo (groove)' }, { id: 'walk', label: 'Caminhando (walking)' }, { id: 'octave', label: 'Oitavas' }, { id: 'root', label: 'Nota longa (raiz)' }];

  function head(icon, title, k, extra) {
    const t = S.project.tracks[k];
    return h('div', { class: 'inst-head' }, h('span', { class: 'ic' }, icon), h('b', null, title), extra || null,
      UI.toggle(t.on, (v) => { UI.snapshot(); t.on = v; UI.change({ mix: true, rerender: true }); }, 'Ligar ' + title));
  }
  const vol = (k, max) => UI.slider({ label: 'Volume', min: 0, max: max || 1, step: 0.01, value: S.project.tracks[k].vol, onInput: (v) => { S.project.tracks[k].vol = v; UI.change({ mix: true }); } });
  const preview = (k) => h('button', { class: 'btn small', onclick: () => UI.previewInstrument(k) }, '🔊 Ouvir timbre');

  function card(k, icon, title, body) {
    return h('div', { class: 'card inst-card' + (S.project.tracks[k].on ? '' : ' off') }, head(icon, title, k), body);
  }

  function render() {
    const p = S.project, t = p.tracks;
    const el = h('div');
    el.appendChild(h('div', { class: 'page-head' }, h('h1', null, h('em', null, 'Instrumentos'), ' e camadas'), h('p', null, 'Ligue, desligue e troque o timbre de cada camada. Mudanças tocam ao vivo, sem parar a música. Para decidir em quais partes da faixa cada camada entra, use a aba Estrutura.')));

    const g = h('div', { class: 'grid c2' });
    // acordes
    g.appendChild(card('chords', '🎹', 'Acordes', h('div', { class: 'stack' },
      UI.field('Instrumento', UI.select(LoFi.INSTRUMENTS.chords, t.chords.inst, (v) => { t.chords.inst = v; UI.change(); UI.previewInstrument('chords'); })),
      UI.field('Padrão rítmico', UI.select(CHORD_PATTERNS, t.chords.pattern, (v) => { t.chords.pattern = v; UI.change(); })),
      UI.slider({ label: 'Brilho do timbre', min: 0, max: 1, value: t.chords.tone, hint: 'Mais baixo = mais macio e abafado', onInput: (v) => { t.chords.tone = v; UI.change(); } }),
      h('div', { class: 'row between' }, h('span', null, 'Oitava'), UI.stepper(t.chords.octave, -1, 1, (v) => { t.chords.octave = v; UI.change(); }, (v) => (v > 0 ? '+' : '') + v)),
      vol('chords'), preview('chords'))));
    // baixo
    g.appendChild(card('bass', '🎸', 'Baixo', h('div', { class: 'stack' },
      UI.field('Instrumento', UI.select(LoFi.INSTRUMENTS.bass, t.bass.inst, (v) => { t.bass.inst = v; UI.change(); UI.previewInstrument('bass'); })),
      UI.field('Padrão', UI.select(BASS_PATTERNS, t.bass.pattern, (v) => { t.bass.pattern = v; UI.change(); })),
      h('div', { class: 'row between' }, h('span', null, 'Oitava'), UI.stepper(t.bass.octave, -1, 1, (v) => { t.bass.octave = v; UI.change(); }, (v) => (v > 0 ? '+' : '') + v)),
      vol('bass'), preview('bass'))));
    // melodia
    g.appendChild(card('melody', '🎶', 'Melodia', h('div', { class: 'stack' },
      UI.field('Instrumento', UI.select(LoFi.INSTRUMENTS.melody, t.melody.inst, (v) => { t.melody.inst = v; UI.change(); UI.previewInstrument('melody'); })),
      UI.slider({ label: 'Densidade de notas', min: 0.1, max: 0.9, value: t.melody.density, hint: 'Lo-fi pede espaço: 25–50% costuma ser o ideal', onInput: (v) => { t.melody.density = v; UI.change(); } }),
      UI.slider({ label: 'Brilho do timbre', min: 0, max: 1, value: t.melody.tone, onInput: (v) => { t.melody.tone = v; UI.change(); } }),
      h('div', { class: 'row between' }, h('span', null, 'Oitava'), UI.stepper(t.melody.octave, -1, 1, (v) => { t.melody.octave = v; UI.change(); }, (v) => (v > 0 ? '+' : '') + v)),
      vol('melody'),
      h('div', { class: 'row' }, preview('melody'), h('button', { class: 'btn small teal', onclick: () => { UI.snapshot(); t.melody.motifSeed = 1 + Math.floor(Math.random() * 9999); UI.change(); UI.toast('Nova melodia gerada'); } }, '🎲 Nova melodia')))));
    // pad
    g.appendChild(card('pad', '☁️', 'Pad (cama de som)', h('div', { class: 'stack' },
      UI.field('Instrumento', UI.select(LoFi.INSTRUMENTS.pad, t.pad.inst, (v) => { t.pad.inst = v; UI.change(); UI.previewInstrument('pad'); })),
      UI.slider({ label: 'Brilho', min: 0, max: 1, value: t.pad.tone, onInput: (v) => { t.pad.tone = v; UI.change(); } }),
      h('div', { class: 'row between' }, h('span', null, 'Oitava'), UI.stepper(t.pad.octave, -1, 1, (v) => { t.pad.octave = v; UI.change(); }, (v) => (v > 0 ? '+' : '') + v)),
      vol('pad'), preview('pad'))));
    el.appendChild(g);

    // bateria
    const kitOpts = Object.keys(LoFi.KITS).map((id) => ({ id, label: LoFi.KITS[id].label }));
    const lanes = h('div', { class: 'lane-grid' });
    LoFi.LANES.forEach((ln) => {
      const muted = !!(t.drums.mutes && t.drums.mutes[ln.id]);
      const lv = t.drums.laneVol && t.drums.laneVol[ln.id] != null ? t.drums.laneVol[ln.id] : 1;
      const has = !!(p.samples && p.samples[ln.id]);
      const mbtn = h('button', { class: 'mute' + (muted ? ' on' : ''), title: 'Silenciar', 'aria-label': 'Silenciar ' + ln.label, onclick: () => { t.drums.mutes = t.drums.mutes || {}; t.drums.mutes[ln.id] = !t.drums.mutes[ln.id]; UI.change({ rerender: true }); } }, 'M');
      const rng = h('input', { type: 'range', min: 0, max: 1.5, step: 0.05, value: lv, 'aria-label': 'Volume ' + ln.label });
      rng.style.setProperty('--p', (lv / 1.5) * 100 + '%');
      rng.addEventListener('input', () => { t.drums.laneVol = t.drums.laneVol || {}; t.drums.laneVol[ln.id] = parseFloat(rng.value); rng.style.setProperty('--p', (rng.value / 1.5) * 100 + '%'); UI.change(); });
      const sbtn = h('button', { class: 'smp' + (has ? ' has' : ''), title: has ? 'Sample: ' + p.samples[ln.id].name + ' (clique para remover)' : 'Trocar o som por um sample seu (WAV/MP3/OGG curto)', onclick: async () => {
        if (has) { UI.snapshot(); LoFi.clearSample(ln.id); delete p.samples[ln.id]; UI.change({ rerender: true }); return; }
        const f = await UI.pickFile({ accept: 'audio/*', filters: [{ name: 'Áudio', extensions: ['wav', 'mp3', 'ogg', 'flac', 'm4a', 'aac'] }] });
        if (!f) return;
        try {
          const rec = await LoFi.loadSample(ln.id, f.data, f.name, new (root.OfflineAudioContext || root.webkitOfflineAudioContext)(1, 1, 44100));
          UI.snapshot(); p.samples = p.samples || {}; p.samples[ln.id] = rec; UI.change({ rerender: true }); UI.toast('Sample aplicado em ' + ln.label);
        } catch (e) { UI.toast(e.message || 'Não foi possível ler esse áudio', true); }
      } }, has ? '● sample' : '+ sample');
      lanes.appendChild(h('div', { class: 'lane' }, mbtn, h('span', { class: 'nm' }, ln.label), rng, sbtn));
    });
    el.appendChild(h('div', { class: 'card inst-card' + (t.drums.on ? '' : ' off'), style: { marginTop: '14px' } }, head('🥁', 'Bateria', 'drums'),
      h('div', { class: 'grid c2' },
        h('div', { class: 'stack' },
          UI.field('Kit (timbre dos sons)', UI.select(kitOpts, t.drums.kit, (v) => { t.drums.kit = v; UI.change(); })),
          UI.slider({ label: 'Densidade', min: 0.5, max: 1.5, value: t.drums.density, fmt: (v) => Math.round(v * 100) + '%', hint: 'Menos = bateria esparsa e relaxada · Mais = chimbais extras', onInput: (v) => { t.drums.density = v; UI.change(); } }),
          vol('drums', 1.2),
          h('p', { class: 'muted small' }, 'O padrão rítmico (o "beat") é escolhido na aba Beats. Aqui você mexe no som e no volume de cada peça.')),
        h('div', null, h('h3', { style: { marginBottom: '8px' } }, 'Peças da bateria'), lanes))));
    return el;
  }
  UI.registerTab('instruments', 'Instrumentos', '🎛️', render, 'b');
})(typeof globalThis !== 'undefined' ? globalThis : this);
