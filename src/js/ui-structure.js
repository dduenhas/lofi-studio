/* Aba "Estrutura": linha do tempo de secoes para montar faixas longas */
(function (root) {
  const LoFi = root.LoFi, UI = LoFi.UI, S = UI.S, h = UI.h;
  const LAYERS = [['drums', 'Bateria'], ['chords', 'Acordes'], ['bass', 'Baixo'], ['melody', 'Melodia'], ['pad', 'Pad'], ['texture', 'Textura']];
  const COLORS = { intro: '#4a5f7a', verse: '#7a5f8f', groove: '#b0703f', melody: '#a8527a', breakdown: '#3f7f7b', outro: '#5a5a7a' };

  function render() {
    const p = S.project;
    const el = h('div');
    const dur = LoFi.projectSeconds(p);
    el.appendChild(h('div', { class: 'page-head' }, h('h1', null, h('em', null, 'Estrutura'), ' da faixa'),
      h('p', null, 'Uma faixa longa é uma sequência de seções. Em cada uma você decide quais camadas tocam e com que intensidade — assim a música respira e evolui. Duração atual: ', h('b', null, LoFi.fmtTime(dur)), ' (' + LoFi.projectBars(p) + ' compassos a ' + p.bpm + ' BPM).')));

    // gerador de estrutura
    const minInp = h('input', { type: 'number', min: 1, max: 60, value: Math.max(1, Math.round(dur / 60)), style: { width: '80px' }, 'aria-label': 'Minutos' });
    el.appendChild(h('div', { class: 'card row', style: { marginBottom: '16px' } },
      h('b', null, 'Montar estrutura para'), minInp, h('span', null, 'minutos'),
      h('button', { class: 'btn primary', onclick: () => { UI.snapshot(); const m = Math.max(1, Math.min(60, parseInt(minInp.value, 10) || 3)); p.minutes = m; p.sections = LoFi.buildStructure(m, p.bpm); UI.change({ rerender: true }); UI.toast('Estrutura de ' + m + ' min criada'); } }, 'Gerar estrutura'),
      h('span', { class: 'muted small' }, 'Substitui as seções atuais por uma sequência com intro, versos, melodias, respiros e final.')));

    // mini linha do tempo
    const tl = h('div', { class: 'timeline', role: 'img', 'aria-label': 'Linha do tempo das seções' });
    const total = LoFi.projectBars(p);
    p.sections.forEach((s, i) => tl.appendChild(h('div', { class: 'tl-seg', title: s.name + ' · ' + s.bars + ' compassos', style: { flex: s.bars + ' 1 0', background: COLORS[s.kind] || '#555' }, onclick: () => { const t = p.sections.slice(0, i).reduce((a, x) => a + x.bars, 0) * (60 / p.bpm) * 4; S.player.seek(t); } }, s.bars / total > 0.05 ? s.name : '')));
    el.appendChild(tl);

    // linhas
    p.sections.forEach((s, i) => {
      const startBar = p.sections.slice(0, i).reduce((a, x) => a + x.bars, 0);
      const t0 = startBar * (60 / p.bpm) * 4;
      const row = h('div', { class: 'sec-row' },
        h('span', { class: 'idx' }, String(i + 1)),
        h('div', { class: 'stack', style: { gap: '4px' } },
          h('input', { type: 'text', value: s.name, 'aria-label': 'Nome da seção', onchange: (e) => { s.name = e.target.value; UI.change({ rerender: true }); } }),
          h('span', { class: 'muted small' }, 'começa em ' + LoFi.fmtTime(t0))),
        h('div', { class: 'stack', style: { gap: '4px' } },
          h('div', { class: 'row', style: { gap: '6px' } }, UI.stepper(s.bars, 1, 64, (v) => { UI.snapshot(); s.bars = v; UI.change({ rerender: true }); }, (v) => v), h('span', { class: 'muted small' }, 'comp.')),
          h('span', { class: 'muted small' }, LoFi.fmtTime(s.bars * (60 / p.bpm) * 4))),
        h('div', { class: 'stack', style: { gap: '8px' } },
          h('div', { class: 'layer-chips' }, LAYERS.map(([k, l]) => h('button', { class: 'layer' + (s.layers[k] ? ' on' : ''), 'aria-pressed': !!s.layers[k], onclick: () => { s.layers[k] = !s.layers[k]; UI.change({ rerender: true }); } }, l))),
          h('div', { class: 'row', style: { gap: '14px' } },
            h('label', { class: 'row small muted', style: { gap: '6px' } }, 'Bateria', UI.select([{ id: 'full', label: 'Completa' }, { id: 'minimal', label: 'Mínima (só bumbo/chimbal)' }, { id: 'none', label: 'Sem bateria' }], s.drumMode, (v) => { s.drumMode = v; UI.change(); })),
            h('label', { class: 'row small muted', style: { gap: '6px' } }, 'Virada no fim', UI.toggle(s.fill, (v) => { s.fill = v; UI.change(); }, 'Virada')),
            h('div', { style: { width: '170px' } }, UI.slider({ label: 'Intensidade', min: 0.4, max: 1.2, step: 0.05, value: s.energy, fmt: (v) => Math.round(v * 100) + '%', onInput: (v) => { s.energy = v; UI.change(); } })))),
        h('div', { class: 'row', style: { gap: '4px' } },
          h('button', { class: 'btn small', title: 'Ouvir daqui', 'aria-label': 'Tocar a partir desta seção', onclick: () => { S.player.setProject(p, true); S.player.play(t0); } }, '▶'),
          h('button', { class: 'btn small', title: 'Subir', 'aria-label': 'Mover para cima', disabled: i === 0, onclick: () => { UI.snapshot(); p.sections.splice(i - 1, 0, p.sections.splice(i, 1)[0]); UI.change({ rerender: true }); } }, '↑'),
          h('button', { class: 'btn small', title: 'Descer', 'aria-label': 'Mover para baixo', disabled: i === p.sections.length - 1, onclick: () => { UI.snapshot(); p.sections.splice(i + 1, 0, p.sections.splice(i, 1)[0]); UI.change({ rerender: true }); } }, '↓'),
          h('button', { class: 'btn small', title: 'Duplicar', 'aria-label': 'Duplicar seção', onclick: () => { UI.snapshot(); const c = JSON.parse(JSON.stringify(s)); c.id = 's' + Math.random().toString(36).slice(2, 8); p.sections.splice(i + 1, 0, c); UI.change({ rerender: true }); } }, '⧉'),
          h('button', { class: 'btn small danger', title: 'Remover', 'aria-label': 'Remover seção', disabled: p.sections.length <= 1, onclick: () => { UI.snapshot(); p.sections.splice(i, 1); UI.change({ rerender: true }); } }, '✕')));
      el.appendChild(row);
    });

    el.appendChild(h('div', { class: 'section', style: { marginTop: '16px' } }, h('h3', { style: { marginBottom: '8px' } }, 'Adicionar seção'),
      h('div', { class: 'chips' }, Object.keys(LoFi.SECTION_KINDS).map((k) => h('button', { class: 'chip', onclick: () => { UI.snapshot(); p.sections.push(LoFi.makeSection(k, k === 'breakdown' || k === 'intro' || k === 'outro' ? 4 : 8)); UI.change({ rerender: true }); } }, '+ ' + LoFi.SECTION_KINDS[k].label)))));

    el.appendChild(h('div', { class: 'card tight muted small' }, h('b', { style: { color: 'var(--text)' } }, 'Dicas de arranjo: '),
      'comece só com acordes + textura (intro) · deixe a melodia entrar na segunda metade · use "Respiro" a cada 2–3 minutos · termine tirando as camadas aos poucos (Final). Se uma camada está desligada na aba Instrumentos, ela não toca em nenhuma seção.'));
    return el;
  }
  UI.registerTab('structure', 'Estrutura', '🧩', render, 'b');
})(typeof globalThis !== 'undefined' ? globalThis : this);
