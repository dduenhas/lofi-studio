/* Aba "Harmonia": tom, modo, transposicao, progressoes recomendadas e acordes personalizados */
(function (root) {
  const LoFi = root.LoFi, UI = LoFi.UI, S = UI.S, h = UI.h;
  const QUALS = ['maj7', 'min7', 'dom7', 'maj9', 'min9', 'dom9', 'maj', 'min', 'min11', 'maj69', 'maj7s11', 'sus2', 'sus4', 'add9', 'min6', 'm7b5', 'dim7', 'dom7b9', 'dom13'];
  const DEGREES = [[0, 'I (0)'], [1, 'bII (1)'], [2, 'II (2)'], [3, 'bIII (3)'], [4, 'III (4)'], [5, 'IV (5)'], [6, '#IV (6)'], [7, 'V (7)'], [8, 'bVI (8)'], [9, 'VI (9)'], [10, 'bVII (10)'], [11, 'VII (11)']];

  function chordLine(p, prog) {
    const key = (((p.keyPc + p.transpose) % 12) + 12) % 12;
    return LoFi.progressionChords(prog, key).map((c) => LoFi.chordName(c.root, c.quality, UI.flats())).join('  –  ');
  }

  function render() {
    const p = S.project;
    const el = h('div');
    const key = (((p.keyPc + p.transpose) % 12) + 12) % 12;
    el.appendChild(h('div', { class: 'page-head' }, h('h1', null, 'Harmonia e ', h('em', null, 'tom')), h('p', null, 'Escolha a tonalidade e a sequência de acordes. As progressões abaixo estão ordenadas pelo Maestro de acordo com o clima da sua faixa.')));

    el.appendChild(h('div', { class: 'section' }, h('h3', null, 'Tonalidade (nota base)'),
      h('div', { class: 'keys' }, ['C', 'C\u266f/D\u266d', 'D', 'D\u266f/E\u266d', 'E', 'F', 'F\u266f/G\u266d', 'G', 'G\u266f/A\u266d', 'A', 'A\u266f/B\u266d', 'B'].map((n, i) => h('button', { class: p.keyPc === i ? 'on' : '', onclick: () => { UI.snapshot(); p.keyPc = i; UI.change({ rerender: true }); } }, n))),
      h('div', { class: 'row', style: { marginTop: '14px', alignItems: 'flex-end' } },
        UI.field('Modo', UI.select(Object.keys(LoFi.MODE_LABELS).map((m) => ({ id: m, label: LoFi.MODE_LABELS[m] })), p.mode, (v) => { p.mode = v; UI.change({ rerender: true }); })),
        UI.field('Escala da melodia', UI.select([{ id: 'auto', label: 'Automática (recomendado)' }, { id: 'pentatonicMajor', label: 'Pentatônica maior' }, { id: 'pentatonicMinor', label: 'Pentatônica menor' }, { id: 'major', label: 'Maior' }, { id: 'minor', label: 'Menor' }, { id: 'dorian', label: 'Dórico' }, { id: 'blues', label: 'Blues' }], p.tracks.melody.scale, (v) => { p.tracks.melody.scale = v; UI.change(); })),
        UI.field('Duração de cada acorde', UI.select([{ id: 4, label: '1 compasso (mais movimento)' }, { id: 8, label: '2 compassos (mais calmo)' }, { id: 2, label: '2 tempos (jazz rápido)' }], p.chordBeats, (v) => { p.chordBeats = parseInt(v, 10); UI.change(); })),
        h('div', { style: { minWidth: '240px' } }, UI.slider({ label: 'Transpor', min: -12, max: 12, step: 1, value: p.transpose, fmt: (v) => (v > 0 ? '+' : '') + v + ' semitons', hint: 'Sobe ou desce toda a música mantendo as relações. Tom atual: ' + LoFi.noteName(key, UI.flats()), onInput: (v) => { p.transpose = v; UI.change(); }, onChange: () => UI.renderTab() }))),
      h('p', { class: 'muted small', style: { marginTop: '10px' } }, 'Dica: tons menores soam mais melancólicos e maiores mais leves. Para lo-fi clássico, experimente Dó, Fá, Mi♭ (maior) ou Lá, Ré (menor).')));

    // progressoes ranqueadas
    const ranked = LoFi.rankProgressions(p, p._mood);
    const best = ranked[0].prog.id;
    el.appendChild(h('div', { class: 'section' }, h('h3', null, 'Progressão de acordes'),
      h('div', { class: 'stack' }, ranked.map((r) => {
        const on = !p.customChords && p.progressionId === r.prog.id;
        const btn = h('button', { class: 'play-mini', title: 'Ouvir', 'aria-label': 'Ouvir progressão', onclick: (e) => { e.stopPropagation(); UI.audition('prog:' + r.prog.id, () => UI.soloProject({ chords: true, bass: true, pad: true }, 4, (q) => { q.progressionId = r.prog.id; q.customChords = null; q.mode = r.prog.mode; q.tracks.chords.pattern = 'sustain'; q.chordBeats = 4; }), btn); } }, '▶');
        return h('div', { class: 'prog' + (on ? ' on' : ''), role: 'button', tabindex: 0, onclick: () => { UI.snapshot(); p.progressionId = r.prog.id; p.customChords = null; p.mode = r.prog.mode; UI.change({ rerender: true }); }, onkeydown: (e) => { if (e.key === 'Enter') e.currentTarget.click(); } },
          btn, h('div', { style: { flex: 1 } }, h('div', { class: 'names' }, chordLine(p, r.prog)), h('div', { class: 'why' }, r.prog.name + (r.why.length ? ' · ' + r.why.join(', ') : ''))),
          r.prog.id === best ? h('span', { class: 'badge amber' }, 'Recomendado') : null, on ? h('span', { class: 'badge teal' }, 'Em uso') : null);
      }))));

    // acordes personalizados
    const cur = LoFi.currentChords(p);
    const custom = p.customChords && p.customChords.length;
    const slots = custom ? p.customChords : cur.map((c) => ({ off: c.off, quality: c.quality }));
    const editor = h('div', { class: 'section' }, h('h3', null, 'Editor de acordes'),
      h('p', { class: 'muted small', style: { margin: '6px 0 12px' } }, 'Monte sua própria sequência: escolha o grau (distância da nota base) e o tipo do acorde. Ao alterar, a progressão fica "personalizada".'),
      h('div', { class: 'row', style: { alignItems: 'stretch' } },
        slots.map((c, i) => {
          const name = LoFi.chordName((key + c.off) % 12, c.quality, UI.flats());
          return h('div', { class: 'chord-slot' }, h('div', { class: 'chord-pill' }, name),
            UI.select(DEGREES.map(([v, l]) => ({ id: v, label: l })), c.off, (v) => setSlot(slots, i, { off: parseInt(v, 10) }), 'grau'),
            UI.select(QUALS.map((q) => ({ id: q, label: LoFi.chordName(0, q).replace('C', '○') })), c.quality, (v) => setSlot(slots, i, { quality: v }), 'tipo'),
            h('button', { class: 'btn small danger', disabled: slots.length <= 2, onclick: () => { const n = slots.filter((_, k) => k !== i); commit(n); } }, 'Remover'));
        }),
        slots.length < 8 ? h('button', { class: 'btn', style: { alignSelf: 'center' }, onclick: () => commit(slots.concat([{ off: 0, quality: 'maj7' }])) }, '+ Acorde') : null),
      custom ? h('button', { class: 'btn small', style: { marginTop: '10px' }, onclick: () => { p.customChords = null; UI.change({ rerender: true }); } }, 'Voltar à progressão do Maestro') : null);
    el.appendChild(editor);

    function setSlot(arr, i, patch) { const n = arr.map((c) => Object.assign({}, c)); Object.assign(n[i], patch); commit(n); }
    function commit(arr) { UI.snapshot(); p.customChords = arr.map((c) => ({ off: c.off, quality: c.quality })); UI.change({ rerender: true }); }
    return el;
  }
  UI.registerTab('harmony', 'Harmonia', '🎹', render, 'b');
})(typeof globalThis !== 'undefined' ? globalThis : this);
