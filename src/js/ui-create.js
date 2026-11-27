/* Aba "Criar": assistente em 3 passos + templates */
(function (root) {
  const LoFi = root.LoFi, UI = LoFi.UI, S = UI.S, h = UI.h;
  const wiz = { mood: 'chill', energy: 2, minutes: 4 };

  function generate(surprise) {
    UI.snapshot();
    const prefs = surprise ? { minutes: wiz.minutes } : { mood: wiz.mood, energy: wiz.energy, minutes: wiz.minutes };
    const p = LoFi.generateProject(prefs);
    p.name = 'Faixa ' + (LoFi.MOODS.find((m) => m.id === p._mood) || { label: 'lo-fi' }).label;
    UI.setProject(p, { restart: true });
    UI.toast('Faixa criada pelo Maestro. Aperte play!');
  }

  function render() {
    const root_ = h('div');
    const mins = h('span', { class: 'badge amber' }, wiz.minutes + ' min');

    const hero = h('div', { class: 'hero' },
      h('h1', null, 'Crie uma faixa ', h('em', null, 'lo-fi'), ' em 3 passos'),
      h('p', { class: 'muted' }, 'O Maestro escolhe tom, acordes, beat, instrumentos e efeitos que combinam entre si. Depois você ajusta o que quiser.'),
      h('div', { class: 'steps' },
        h('div', null, h('div', { class: 'step-title' }, h('span', { class: 'step-n' }, '1'), 'Qual é o clima?'),
          UI.chips(LoFi.MOODS, wiz.mood, (id) => { wiz.mood = id; UI.renderTab(); })),
        h('div', null, h('div', { class: 'step-title' }, h('span', { class: 'step-n' }, '2'), 'Quanta energia?'),
          h('div', { class: 'seg' }, [[1, 'Calma'], [2, 'Média'], [3, 'Animada']].map(([v, l]) => h('button', { class: wiz.energy === v ? 'on' : '', onclick: () => { wiz.energy = v; UI.renderTab(); } }, l)))),
        h('div', null, h('div', { class: 'step-title' }, h('span', { class: 'step-n' }, '3'), 'Quanto tempo de música?', mins),
          h('div', { style: { maxWidth: '420px' } }, UI.slider({ label: 'Duração', min: 1, max: 30, step: 1, value: wiz.minutes, fmt: (v) => v + ' min', hint: 'Faixas longas são montadas com intro, versos, melodias, respiros e final.', onInput: (v) => { wiz.minutes = v; mins.textContent = v + ' min'; } }))),
        h('div', { class: 'row' },
          h('button', { class: 'btn primary', onclick: () => generate(false) }, '✨ Gerar faixa'),
          h('button', { class: 'btn', onclick: () => generate(true) }, '🎲 Surpreenda-me'),
          h('span', { class: 'muted small' }, 'Cada clique cria uma composição diferente.'))));
    root_.appendChild(hero);

    root_.appendChild(h('div', { class: 'section', style: { marginTop: '30px' } },
      h('h3', null, 'Ou comece de um template'),
      h('p', { class: 'muted small', style: { margin: '6px 0 12px' } }, 'Templates são composições completas. Carregue e modifique tudo: troque instrumentos, tom, beat, estrutura…'),
      h('div', { class: 'grid auto' }, LoFi.TEMPLATES.map((t) =>
        h('button', { class: 'tpl', onclick: () => { UI.snapshot(); UI.setProject(t.build(), { restart: true }); UI.toast('Template "' + t.name + '" carregado'); } },
          h('span', { class: 'e' }, t.emoji), h('b', null, t.name), h('p', null, t.desc), h('span', { class: 'tip' }, '💡 ' + t.tips))))));

    root_.appendChild(h('div', { class: 'section' },
      h('h3', null, 'Como funciona'),
      h('div', { class: 'grid c3' },
        [['🎼', 'Harmonia segura', 'Acordes jazzy (7ª, 9ª) com condução de vozes suave e melodia que sempre cai em notas do acorde.'],
         ['🧠', 'Maestro avalia sua faixa', 'Dá uma nota, aponta o que destoa (BPM, brilho, reverb, estrutura) e corrige com um clique.'],
         ['🎛️', 'Tudo editável', 'Estrutura por seções, camadas liga/desliga, beats próprios e samples seus.']]
          .map(([e, t, d]) => h('div', { class: 'card tight' }, h('div', { style: { fontSize: '22px' } }, e), h('b', null, t), h('p', { class: 'muted small' }, d))))));
    return root_;
  }
  UI.registerTab('create', 'Criar', '✨', render, 'a');
})(typeof globalThis !== 'undefined' ? globalThis : this);
