/* Painel do Maestro: nota da faixa, conselhos com correcao em 1 clique, variacoes e chat em portugues */
(function (root) {
  const LoFi = root.LoFi, UI = LoFi.UI, S = UI.S, h = UI.h;
  const chat = [{ who: 'ai', text: 'Oi! Sou o Maestro. Peça em português, por exemplo: "mais triste", "mais chuva" ou "faixa de 10 minutos".' }];
  const QUICK = ['mais triste', 'mais jazzy', 'mais lento', 'mais chuva', 'mais vinil', 'novo beat', 'outra melodia', 'afina tudo'];
  let chatBox = null, input = null;

  function ring(score) {
    const r = 33, c = 2 * Math.PI * r;
    const col = score >= 85 ? 'var(--good)' : score >= 65 ? 'var(--amber)' : 'var(--bad)';
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('width', 78); svg.setAttribute('height', 78); svg.setAttribute('viewBox', '0 0 78 78');
    const mk = (stroke, dash) => { const e = document.createElementNS(NS, 'circle'); e.setAttribute('cx', 39); e.setAttribute('cy', 39); e.setAttribute('r', r); e.setAttribute('fill', 'none'); e.setAttribute('stroke', stroke); e.setAttribute('stroke-width', 7); e.setAttribute('stroke-linecap', 'round'); if (dash != null) { e.setAttribute('stroke-dasharray', dash + ' ' + c); } return e; };
    svg.append(mk('var(--line)'), mk(col, (c * score) / 100));
    return h('div', { class: 'ring' }, svg, h('div', { class: 'n' }, String(score)));
  }

  function run(text) {
    if (!text.trim()) return;
    chat.push({ who: 'me', text });
    UI.snapshot();
    const wasPlaying = S.player.playing;
    const res = LoFi.maestroCommand(S.project, text);
    chat.push({ who: 'ai', text: res.message });
    if (res.changed) { UI.change({ rerender: true }); if (res.mood) S.project._mood = res.mood; UI.refreshHeader(); if (!wasPlaying) UI.toast('Aplicado. Aperte play para ouvir.'); }
    else S.undo.pop();
    UI.renderMaestro();
  }

  function ensureChat() {
    if (chatBox) return;
    input = h('input', { type: 'text', placeholder: 'Peça algo ao Maestro…', 'aria-label': 'Pedir ao Maestro', autocomplete: 'off' });
    const form = h('form', { onsubmit: (e) => { e.preventDefault(); const v = input.value; input.value = ''; run(v); } }, input, h('button', { class: 'btn primary small', type: 'submit' }, 'Enviar'));
    chatBox = { log: h('div', { class: 'chat-log', 'aria-live': 'polite' }), form };
  }

  UI.renderMaestro = function () {
    if (!S.project) return;
    ensureChat();
    const box = document.getElementById('maestro');
    const focused = document.activeElement === input;
    const res = LoFi.analyze(S.project);
    const verdict = res.score >= 90 ? 'Excelente: pronto para ouvir' : res.score >= 75 ? 'Boa faixa, com detalhes a afinar' : res.score >= 55 ? 'Pode melhorar bastante' : 'Precisa de ajustes';
    const fixable = res.issues.filter((i) => i.fix);
    box.innerHTML = '';
    box.appendChild(h('div', { class: 'm-head' }, ring(res.score), h('div', null, h('h2', null, 'Maestro'), h('p', { class: 'muted small' }, verdict))));
    box.appendChild(h('div', { class: 'row' },
      h('button', { class: 'btn teal', disabled: !fixable.length, onclick: () => { UI.snapshot(); const n = LoFi.autoTune(S.project); UI.change({ rerender: true }); UI.toast(n + ' ajuste(s) aplicado(s)'); UI.renderMaestro(); } }, '🪄 Afinar tudo' + (fixable.length ? ' (' + fixable.length + ')' : '')),
      h('button', { class: 'btn', title: 'Mantém o clima, troca melodia, beat e variações (Ctrl+G)', onclick: () => UI.variation() }, '🎲 Variação')));

    const order = { warn: 0, tip: 1, ok: 2 };
    const list = res.issues.slice().sort((a, b) => order[a.level] - order[b.level]);
    const oks = list.filter((i) => i.level === 'ok').slice(0, 2);
    const todo = list.filter((i) => i.level !== 'ok');
    const issues = h('div', { class: 'stack' });
    todo.concat(oks).forEach((i) => issues.appendChild(h('div', { class: 'issue ' + i.level }, h('span', { class: 'dot' }),
      h('div', null, h('b', null, i.title), h('p', null, i.text),
        i.fix ? h('button', { class: 'btn small', onclick: () => { UI.snapshot(); i.fix(S.project); UI.change({ rerender: true }); UI.renderMaestro(); } }, 'Corrigir') : null))));
    if (!todo.length) issues.insertBefore(h('div', { class: 'muted small' }, '✓ Nenhum problema encontrado. Se quiser algo novo, peça uma variação.'), issues.firstChild);
    box.appendChild(h('div', null, h('h3', { style: { marginBottom: '8px' } }, 'Análise'), issues));

    chatBox.log.innerHTML = '';
    chat.slice(-12).forEach((m) => chatBox.log.appendChild(h('div', { class: 'msg ' + m.who }, m.text)));
    box.appendChild(h('div', { class: 'chat' }, h('h3', null, 'Converse com o Maestro'), chatBox.log,
      h('div', { class: 'chips' }, QUICK.map((q) => h('button', { class: 'chip small', style: { padding: '4px 10px', fontSize: '12px' }, onclick: () => run(q) }, q))), chatBox.form));
    chatBox.log.scrollTop = chatBox.log.scrollHeight;
    if (focused) input.focus();
  };

  UI.variation = function () {
    UI.snapshot();
    LoFi.newVariation(S.project, 1);
    UI.change({ rerender: true });
    UI.renderMaestro();
    UI.toast('Variação criada: nova melodia e beat');
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
