/* Aba "Mix & Efeitos": som lo-fi (calor, fita, saturacao, reverb), ritmo e texturas */
(function (root) {
  const LoFi = root.LoFi, UI = LoFi.UI, S = UI.S, h = UI.h;

  function render() {
    const p = S.project, fx = p.fx, tx = p.tracks.texture;
    const el = h('div');
    el.appendChild(h('div', { class: 'page-head' }, h('h1', null, 'Mix e ', h('em', null, 'efeitos')), h('p', null, 'Aqui nasce o "som lo-fi": filtro abafado, fita oscilando, saturação e chiado. Tudo é aplicado ao vivo enquanto a música toca.')));

    const fxs = (arr) => arr.map(([k, label, hint, min, max, step]) => UI.slider({ label, hint, min: min != null ? min : 0, max: max != null ? max : 1, step: step || 0.01, value: fx[k], onInput: (v) => { fx[k] = v; UI.change({ mix: true }); } }));

    el.appendChild(h('div', { class: 'section' }, h('h3', null, 'Ritmo e andamento'),
      h('div', { class: 'card grid c3' },
        UI.slider({ label: 'Andamento (BPM)', min: 56, max: 110, step: 1, value: p.bpm, fmt: (v) => v + ' BPM', hint: 'Lo-fi clássico: 70–85', onInput: (v) => { p.bpm = v; UI.change(); }, onChange: () => UI.renderTab() }),
        UI.slider({ label: 'Swing', min: 0, max: 0.6, value: p.swing, fmt: (v) => Math.round(v * 100) + '%', hint: 'O "balanço" arrastado. 20–35% é o ponto doce', onInput: (v) => { p.swing = v; UI.change(); } }),
        UI.slider({ label: 'Humanização', min: 0, max: 1, value: p.humanize, hint: 'Pequenas variações de tempo e força, como um músico de verdade', onInput: (v) => { p.humanize = v; UI.change(); } }))));

    el.appendChild(h('div', { class: 'section' }, h('h3', null, 'Caráter lo-fi'),
      h('div', { class: 'card grid c2' }, fxs([
        ['warmth', 'Calor (filtro)', 'Mais baixo = som mais abafado e antigo', 0, 1],
        ['tape', 'Fita (wow & flutter)', 'A afinação oscila de leve, como uma fita gasta', 0, 1],
        ['saturation', 'Saturação', 'Distorção suave que "cola" os instrumentos', 0, 1],
        ['crush', 'Bitcrush', 'Reduz a resolução: som de sample antigo', 0, 1],
        ['sidechain', 'Sidechain (bumbo respira)', 'Os acordes abaixam a cada batida do bumbo', 0, 1],
        ['stereo', 'Largura estéreo', 'Espalha acordes e melodia para os lados', 0, 1]]))));

    el.appendChild(h('div', { class: 'section' }, h('h3', null, 'Espaço (reverb)'),
      h('div', { class: 'card grid c2' }, fxs([
        ['reverb', 'Quantidade de reverb', 'Muito reverb deixa tudo distante', 0, 1],
        ['reverbSize', 'Tamanho da sala', 'De quarto pequeno a catedral', 0, 1]]))));

    const texs = [['vinyl', 'Vinil (estalos)'], ['rain', 'Chuva'], ['hiss', 'Chiado de fita'], ['fire', 'Lareira']];
    el.appendChild(h('div', { class: 'section' }, h('h3', null, 'Texturas de fundo'),
      h('div', { class: 'card stack' },
        h('div', { class: 'row between' }, h('span', { class: 'muted small' }, 'Sons ambientes que dão vida e "cola" analógica.'), UI.toggle(tx.on, (v) => { tx.on = v; UI.change({ mix: true }); }, 'Texturas')),
        h('div', { class: 'grid c2' }, texs.map(([k, l]) => UI.slider({ label: l, min: 0, max: 1, value: tx[k], onInput: (v) => { tx[k] = v; UI.change({ mix: true }); } })),
          UI.slider({ label: 'Volume geral das texturas', min: 0, max: 1, value: tx.vol, onInput: (v) => { tx.vol = v; UI.change({ mix: true }); } })))));

    el.appendChild(h('div', { class: 'section' }, h('h3', null, 'Saída'),
      h('div', { class: 'card', style: { maxWidth: '420px' } }, UI.slider({ label: 'Volume master', min: 0.2, max: 1, value: fx.master, hint: 'O exportado é limitado automaticamente para não estourar', onInput: (v) => { fx.master = v; UI.change({ mix: true }); } }))));
    return el;
  }
  UI.registerTab('mix', 'Mix & Efeitos', '🎚️', render, 'b');
})(typeof globalThis !== 'undefined' ? globalThis : this);
