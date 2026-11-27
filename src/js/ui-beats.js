/* Aba "Beats": banco de beats, editor de padroes, importacao (texto/MIDI/JSON) e tutorial */
(function (root) {
  const LoFi = root.LoFi, UI = LoFi.UI, S = UI.S, h = UI.h;
  const ui = { search: '', onlyFit: false, importMsg: '', importText: '' };
  const STEPS = LoFi.BEAT_STEPS;

  UI.saveText = async function (name, text, filters) {
    if (UI.api) { const r = await UI.api.saveFile({ defaultName: name, filters: filters || [{ name: 'Arquivo', extensions: [name.split('.').pop()] }], data: text, encoding: 'utf8' }); return r.ok; }
    UI.download(new Blob([text], { type: 'text/plain' }), name); return true;
  };

  const getBeat = (id) => LoFi.findBeat(S.project, id);
  const isUser = (b) => !b.builtin;
  const dots = (n) => '●'.repeat(n) + '○'.repeat(3 - n);

  function addUserBeat(beat, select) {
    const b = LoFi.normalizeBeat(Object.assign({}, beat, { id: 'u-' + Math.random().toString(36).slice(2, 9), builtin: false }));
    S.userBeats.push(b);
    UI.saveBeatBank();
    if (select) { S.project.beatId = b.id; const mid = Math.round((b.bpm[0] + b.bpm[1]) / 2); void mid; }
    return b;
  }

  // garante que o beat selecionado seja editavel (copia se for do banco original)
  function editable() {
    const b = getBeat(S.project.beatId);
    if (isUser(b)) return b;
    UI.snapshot();
    const copy = addUserBeat(Object.assign({}, b, { name: b.name + ' (meu)', category: 'Meus beats' }), true);
    UI.toast('Criei uma cópia editável: "' + copy.name + '"');
    UI.change({ rerender: true });
    return copy;
  }

  function refreshAudition() {
    if (S.auditionKey && S.auditionKey.indexOf('beat:') === 0) {
      S.audition.setProject(beatAuditionProject(S.project.beatId), true);
    }
  }
  function beatAuditionProject(id) {
    return UI.soloProject({ drums: true }, 4, (q) => { q.beatId = id; q.tracks.drums.on = true; });
  }

  /* ---------- lista ---------- */
  function listPanel() {
    const p = S.project;
    const all = LoFi.allBeats(p);
    const ranked = LoFi.rankBeats(p, p._mood);
    const top = ranked.slice(0, 3).map((r) => r.beat.id);
    const q = ui.search.trim().toLowerCase();
    const fits = (b) => p.bpm >= b.bpm[0] - 4 && p.bpm <= b.bpm[1] + 4;
    const filtered = all.filter((b) => (!q || (b.name + ' ' + b.category).toLowerCase().indexOf(q) >= 0) && (!ui.onlyFit || fits(b)));

    const item = (b, star) => {
      const on = p.beatId === b.id;
      const btn = h('button', { class: 'play-mini', 'aria-label': 'Ouvir ' + b.name, onclick: (e) => { e.stopPropagation(); UI.audition('beat:' + b.id, () => beatAuditionProject(b.id), btn); } }, '▶');
      return h('div', { class: 'beat-item' + (on ? ' on' : ''), role: 'button', tabindex: 0, onclick: () => { UI.snapshot(); p.beatId = b.id; UI.change({ rerender: true }); }, onkeydown: (e) => { if (e.key === 'Enter') e.currentTarget.click(); } },
        btn, h('div', { class: 'nm' }, h('b', null, (star ? '★ ' : '') + b.name), h('span', null, b.bpm[0] === b.bpm[1] ? b.bpm[0] + ' BPM' : b.bpm[0] + '–' + b.bpm[1] + ' BPM', ' · ', b.bars + (b.bars > 1 ? ' compassos' : ' compasso'))),
        h('span', { class: 'dots', title: 'Energia' }, dots(b.energy || 2)));
    };

    const box = h('div', { class: 'beat-list' });
    if (!q && !ui.onlyFit) {
      box.appendChild(h('h3', { class: 'beat-cat' }, 'Recomendados para esta faixa'));
      top.forEach((id) => box.appendChild(item(all.find((b) => b.id === id), true)));
    }
    const cats = [];
    filtered.forEach((b) => { if (cats.indexOf(b.category) < 0) cats.push(b.category); });
    cats.sort((a, b) => (a === 'Meus beats' ? -1 : b === 'Meus beats' ? 1 : a.localeCompare(b)));
    cats.forEach((c) => { box.appendChild(h('h3', { class: 'beat-cat' }, c)); filtered.filter((b) => b.category === c).forEach((b) => box.appendChild(item(b))); });
    if (!filtered.length) box.appendChild(h('p', { class: 'muted' }, 'Nenhum beat encontrado.'));

    const search = h('input', { type: 'text', placeholder: 'Buscar beat…', value: ui.search, 'aria-label': 'Buscar beat' });
    search.addEventListener('input', () => { ui.search = search.value; const keep = search.selectionStart; UI.renderTab(); const n = document.querySelector('.beat-layout input[type=text]'); if (n) { n.focus(); n.setSelectionRange(keep, keep); } });
    return h('div', { class: 'stack' },
      search,
      h('label', { class: 'row small muted' }, UI.toggle(ui.onlyFit, (v) => { ui.onlyFit = v; UI.renderTab(); }, 'Só compatíveis'), 'Só os que combinam com ' + p.bpm + ' BPM'),
      box);
  }

  /* ---------- editor ---------- */
  function editorPanel() {
    const p = S.project;
    const b = getBeat(p.beatId);
    const bars = b.bars;
    const total = bars * STEPS;
    const wrap = h('div', { class: 'card' });
    const nameInp = h('input', { type: 'text', value: b.name, disabled: !isUser(b), 'aria-label': 'Nome do beat', style: { fontFamily: 'var(--serif)', fontSize: '18px', minWidth: '220px' } });
    nameInp.addEventListener('change', () => { b.name = nameInp.value.trim() || 'Meu beat'; UI.saveBeatBank(); UI.renderTab(); });
    const abtn = h('button', { class: 'btn teal', onclick: () => UI.audition('beat:' + b.id, () => beatAuditionProject(b.id), abtn) }, '▶ Ouvir');
    if (S.auditionKey === 'beat:' + b.id) { abtn.textContent = '■ Parar'; }
    wrap.appendChild(h('div', { class: 'row between', style: { marginBottom: '12px' } },
      h('div', { class: 'row' }, nameInp, isUser(b) ? h('span', { class: 'badge teal' }, 'Meu beat') : h('span', { class: 'badge' }, 'Banco original')),
      h('div', { class: 'row' }, abtn,
        h('button', { class: 'btn', onclick: () => { const nb = addUserBeat(Object.assign({}, b, { name: b.name + ' (cópia)', category: 'Meus beats' }), true); UI.snapshot(); UI.toast('Cópia criada: ' + nb.name); UI.change({ rerender: true }); } }, 'Duplicar'),
        isUser(b) ? h('button', { class: 'btn danger', onclick: () => { UI.snapshot(); S.userBeats.splice(S.userBeats.findIndex((x) => x.id === b.id), 1); p.beatId = 'dusty-chill'; UI.saveBeatBank(); UI.change({ rerender: true }); UI.toast('Beat removido'); } }, 'Excluir') : null)));

    // grade
    const head = h('div', { class: 'seq-head' });
    for (let i = 0; i < total; i++) head.appendChild(h('span', { style: i > 0 && i % STEPS === 0 ? { marginLeft: '14px' } : null }, i % 4 === 0 ? String((i % STEPS) / 4 + 1) : '·'));
    const seq = h('div', { class: 'seq' }, head);
    const cls = (v) => (v >= 0.9 ? 'v2' : v >= 0.6 ? 'v1' : v > 0 ? 'v3' : '');
    LoFi.LANES.forEach((ln) => {
      const vels = LoFi.parsePattern(b.lanes[ln.id]);
      const cells = h('div', { class: 'cells' });
      vels.forEach((v, i) => {
        const c = h('button', { class: 'cell ' + cls(v) + (i > 0 && i % STEPS === 0 ? ' bar-start' : ''), 'aria-label': ln.label + ' passo ' + (i + 1), onclick: () => {
          const eb = editable();
          const arr = LoFi.parsePattern(eb.lanes[ln.id]);
          const cur = arr[i];
          const next = cur === 0 ? 0.78 : cur >= 0.9 ? 0.38 : cur >= 0.6 ? 1 : 0; // vazio → normal → forte → fantasma → vazio
          arr[i] = next;
          eb.lanes[ln.id] = LoFi.patternToString(arr);
          if (eb.id === b.id) {
            c.className = 'cell ' + cls(next) + (i > 0 && i % STEPS === 0 ? ' bar-start' : '');
            UI.saveBeatBank(); UI.change(); refreshAudition();
            if (next > 0 && !S.auditionKey) previewHit(ln.id);
          } else { UI.saveBeatBank(); UI.change({ rerender: true }); } // acabou de virar copia: redesenha com a edicao
        } });
        cells.appendChild(c);
      });
      seq.appendChild(h('div', { class: 'seq-row' }, h('span', { class: 'nm' }, ln.label), cells));
    });
    wrap.appendChild(seq);
    wrap.appendChild(h('p', { class: 'muted small', style: { margin: '8px 0 12px' } }, 'Clique numa casa: ', h('b', { style: { color: 'var(--amber)' } }, 'normal'), ' → ', h('b', null, 'forte'), ' → ', h('b', { style: { color: 'var(--teal)' } }, 'fantasma (suave)'), ' → vazio. Cada coluna é uma semicolcheia; 4 colunas = 1 tempo.'));

    if (isUser(b)) {
      wrap.appendChild(h('div', { class: 'row', style: { gap: '18px' } },
        h('div', { class: 'row' }, h('span', { class: 'muted small' }, 'Compassos'), UI.stepper(bars, 1, 4, (v) => { resizeBeat(b, v); }, (v) => v)),
        UI.field('Categoria', UI.select(['Meus beats', 'Chill', 'Boom Bap', 'Jazzy', 'Minimal', 'Swing', 'Trap Lo-Fi', 'Latino'].map((c) => ({ id: c, label: c })), b.category, (v) => { b.category = v; UI.saveBeatBank(); UI.renderTab(); })),
        h('div', { style: { minWidth: '210px' } }, UI.slider({ label: 'BPM sugerido', min: 56, max: 110, step: 1, value: Math.round((b.bpm[0] + b.bpm[1]) / 2), fmt: (v) => v + ' BPM', onInput: (v) => { b.bpm = [v - 4, v + 4]; UI.saveBeatBank(); } }))));
    }
    return wrap;
  }

  function resizeBeat(b, nb) {
    const lanes = {};
    LoFi.BEAT_LANES.forEach((l) => {
      let s = LoFi.cleanPattern(b.lanes[l]);
      if (nb * STEPS > s.length) while (s.length < nb * STEPS) s += s.slice(-STEPS);
      lanes[l] = s.slice(0, nb * STEPS);
    });
    b.lanes = lanes; b.bars = nb;
    UI.saveBeatBank(); UI.change({ rerender: true }); refreshAudition();
  }

  function previewHit(lane) {
    const ctx = S.player.ensureCtx();
    const g = ctx.createGain(); g.gain.value = 0.8; g.connect(ctx.destination);
    const kit = LoFi.KITS[S.project.tracks.drums.kit] || LoFi.KITS.dusty;
    const smp = LoFi.samples[lane];
    if (smp) { const s = ctx.createBufferSource(); s.buffer = smp.buffer; const gn = ctx.createGain(); gn.gain.value = 0.8 * smp.gain; s.connect(gn); gn.connect(g); s.start(); }
    else LoFi.DRUM[lane](ctx, g, ctx.currentTime + 0.01, 0.9, kit);
    setTimeout(() => { try { g.disconnect(); } catch (e) { /* ignore */ } }, 1500);
  }

  /* ---------- importar ---------- */
  const EXAMPLE = 'nome: Meu Boom Bap\nbpm: 84\nswing: 25\nkick:   X.....o..x......\nsnare:  ....X.......X...\nhat:    x.x.x.x.x.x.x.x.\nohat:   ..............x.';

  function importPanel() {
    const msg = h('div', { class: 'small', style: { minHeight: '18px', color: ui.importMsg.startsWith('✓') ? 'var(--good)' : 'var(--bad)' } }, ui.importMsg);
    const ta = h('textarea', { rows: 8, spellcheck: 'false', placeholder: EXAMPLE, 'aria-label': 'Texto do beat' }, ui.importText);
    ta.addEventListener('input', () => (ui.importText = ta.value));
    const done = (beat, how) => {
      UI.snapshot();
      const b = addUserBeat(beat, true);
      if (b.bpm[0] > 50) { /* mantém o BPM do projeto; só avisa */ }
      ui.importMsg = '✓ "' + b.name + '" adicionado ao banco (' + how + ').';
      UI.change({ rerender: true });
      UI.toast('Beat importado: ' + b.name);
    };
    const fail = (e) => { ui.importMsg = '✗ ' + (e.message || e); UI.renderTab(); };

    return h('div', { class: 'card stack' },
      h('h2', null, 'Inserir novos beats'),
      h('div', { class: 'grid c2' },
        h('div', { class: 'stack' }, h('b', null, '1 · Colar texto'),
          ta,
          h('div', { class: 'row' },
            h('button', { class: 'btn primary', onclick: () => { try { done(LoFi.parseBeatText(ta.value || EXAMPLE), 'texto'); ui.importText = ''; } catch (e) { fail(e); } } }, 'Importar texto'),
            h('button', { class: 'btn small', onclick: () => { ui.importText = LoFi.beatToText(getBeat(S.project.beatId)); UI.renderTab(); } }, 'Carregar beat atual como texto'),
            h('button', { class: 'btn small', onclick: async () => { try { await root.navigator.clipboard.writeText(LoFi.beatToText(getBeat(S.project.beatId))); UI.toast('Texto copiado'); } catch (e) { UI.toast('Não foi possível copiar', true); } } }, 'Copiar')),
          msg),
        h('div', { class: 'stack' },
          h('b', null, '2 · Arquivos'),
          h('button', { class: 'btn', onclick: async () => {
            const f = await UI.pickFile({ accept: '.mid,.midi', filters: [{ name: 'MIDI', extensions: ['mid', 'midi'] }] });
            if (!f) return;
            try { done(LoFi.importMidi(f.data, f.name), 'MIDI'); } catch (e) { fail(e); }
          } }, '🎼 Importar MIDI de bateria (.mid)'),
          h('button', { class: 'btn', onclick: async () => {
            const f = await UI.pickFile({ accept: '.json,.lofibeat', text: true, filters: [{ name: 'Beat Lo-Fi Studio', extensions: ['json', 'lofibeat'] }] });
            if (!f) return;
            try { const j = JSON.parse(f.data); (Array.isArray(j) ? j : [j]).forEach((x) => { if (!x.lanes) throw new Error('JSON sem "lanes".'); done(x, 'arquivo'); }); } catch (e) { fail(e); }
          } }, '📄 Importar arquivo de beat (.json)'),
          h('button', { class: 'btn', onclick: () => { const b = getBeat(S.project.beatId); UI.saveText((b.name || 'beat').replace(/[^\w-]+/g, '_') + '.lofibeat.json', JSON.stringify({ name: b.name, category: b.category, bpm: b.bpm, swing: b.swing, energy: b.energy, lanes: b.lanes }, null, 2), [{ name: 'Beat Lo-Fi Studio', extensions: ['json'] }]).then((ok) => ok && UI.toast('Beat exportado')); } }, '⬇ Exportar este beat (.json)'),
          h('hr', { class: 'hr' }),
          h('b', null, '3 · Criar'),
          h('div', { class: 'row' },
            h('button', { class: 'btn', onclick: () => { UI.snapshot(); const b = addUserBeat({ name: 'Novo beat', bpm: [S.project.bpm, S.project.bpm], swing: S.project.swing, lanes: { kick: 'X.......x.......', snare: '....X.......X...', hat: 'x.x.x.x.x.x.x.x.' } }, true); UI.toast('Beat criado — edite a grade ao lado'); UI.change({ rerender: true }); void b; } }, '+ Beat em branco'),
            h('button', { class: 'btn', onclick: () => { UI.snapshot(); const rng = LoFi.makeRng((Date.now() ^ 0x5bd1e995) >>> 0); const b = LoFi.generateBeat(rng, 2, S.project.swing); addUserBeat(b, true); UI.toast('O Maestro criou um beat novo'); UI.change({ rerender: true }); } }, '🧠 Beat do Maestro'))),
      ));
  }

  function tutorial() {
    const sec = (title, body, open) => {
      const b = h('div', { class: 'body', style: { display: open ? 'block' : 'none' } }, body);
      const btn = h('button', { 'aria-expanded': !!open, onclick: () => { const o = b.style.display === 'none'; b.style.display = o ? 'block' : 'none'; btn.setAttribute('aria-expanded', o); arrow.textContent = o ? '−' : '+'; } }, title, null);
      const arrow = h('span', null, open ? '−' : '+');
      btn.appendChild(arrow);
      return h('div', { class: 'acc' }, btn, b);
    };
    const k = (t) => h('code', null, t);
    return h('div', { class: 'section' },
      h('h3', { style: { marginBottom: '10px' } }, 'Aprenda: como criar e inserir seus próprios beats'),
      sec('Entendendo a grade (leia primeiro)', h('div', null,
        h('p', null, 'Um compasso tem 16 casas (semicolcheias). A cada 4 casas, um tempo. No lo-fi, o ', h('b', null, 'bumbo'), ' cai nos tempos 1 e 3 (casas 1 e 9, com extras sincopados) e a ', h('b', null, 'caixa'), ' nos tempos 2 e 4 (casas 5 e 13).'),
        h('pre', { class: 'sample' }, 'casa:    1 . . . 5 . . . 9 . . . 13. . .\nbumbo:   X . . . . . . . x . o . . . . .\ncaixa:   . . . . X . . . . . . . X . . .\nchimbal: x . x . x . x . x . x . x . x .'),
        h('ul', null, h('li', null, k('X'), ' = batida forte (acento)'), h('li', null, k('x'), ' = batida normal'), h('li', null, k('o'), ' = nota fantasma (bem suave, dá "swing" e humanidade)'), h('li', null, k('.'), ' = silêncio')),
        h('p', { class: 'muted small' }, 'O swing (aba Mix) atrasa as casas pares, deixando o ritmo "arrastado" — a alma do lo-fi.')), true),
      sec('Método 1 — Editar na grade (mais fácil)', h('ol', null,
        h('li', null, 'Escolha um beat parecido com o que você imagina na lista à esquerda e aperte ▶ para ouvir.'),
        h('li', null, 'Clique em qualquer casa da grade: o Lo-Fi Studio cria automaticamente uma ', h('b', null, 'cópia sua'), ' (categoria "Meus beats") e você edita sem estragar o original.'),
        h('li', null, 'Aperte ▶ Ouvir: a música continua tocando enquanto você muda. Use "Compassos" para criar variações de 2, 3 ou 4 compassos.'),
        h('li', null, 'Pronto: ele já fica salvo no seu banco e aparece em todos os projetos.'))),
      sec('Método 2 — Escrever em texto', h('div', null,
        h('p', null, 'Ideal para copiar de tutoriais ou compartilhar com amigos. Cada linha é um instrumento: ', k('kick'), ' ', k('snare'), ' ', k('clap'), ' ', k('rim'), ' ', k('hat'), ' ', k('ohat'), ' ', k('shaker'), ' ', k('perc'), '. Use ', k('|'), ' para separar compassos.'),
        h('pre', { class: 'sample' }, EXAMPLE + '\n\n# 2 compassos (separe com | ):\nkick: X.....o..x......|X.......x.x..x..'),
        h('p', { class: 'muted small' }, 'Linhas começando com # são comentários. Também funcionam os nomes em português (bumbo, caixa, palma, chimbal) e atalhos (k, s, h). "swing" aceita 0–100.'))),
      sec('Método 3 — Importar MIDI', h('ol', null,
        h('li', null, 'No seu DAW (FL Studio, Ableton, Logic, GarageBand…), exporte o padrão de bateria como ', k('.mid'), '.'),
        h('li', null, 'Use o mapa padrão General MIDI: bumbo = nota 36, caixa = 38, palma = 39, chimbal fechado = 42, aberto = 46. Canal 10 é detectado automaticamente.'),
        h('li', null, 'Clique em "Importar MIDI". O andamento do arquivo vira o BPM sugerido do beat. Até 4 compassos são lidos.'))),
      sec('Método 4 — Usar seus próprios sons (samples)', h('ol', null,
        h('li', null, 'Vá em ', h('b', null, 'Instrumentos → Bateria'), ' e clique em "+ sample" ao lado de Bumbo, Caixa, Chimbal etc.'),
        h('li', null, 'Escolha um arquivo WAV/MP3/OGG curto (um "one-shot", até 4 s). Ele passa a substituir o som sintético dessa peça em todos os beats.'),
        h('li', null, 'Combine com a grade para montar o seu kit: seus sons + seus padrões. Os samples ficam salvos dentro do arquivo do projeto.'))),
      sec('Receitas de beat lo-fi que funcionam', h('ul', null,
        h('li', null, h('b', null, 'Chill: '), 'bumbo só nas casas 1 e 9 (+ um fantasma na 11), caixa na 5 e 13, chimbal em colcheias (x.x.x.x.) com swing 22–30%, 68–80 BPM.'),
        h('li', null, h('b', null, 'Boom Bap: '), 'bumbo sincopado (1, 7, 9, 12), caixa forte em 5 e 13, chimbal aberto na casa 15, 82–94 BPM.'),
        h('li', null, h('b', null, 'Halftime: '), 'caixa só na casa 9 (tempo 3) para sensação de metade da velocidade, 64–76 BPM.'),
        h('li', null, h('b', null, 'Humanize: '), 'troque 1 ou 2 chimbais por ', k('o'), ' (fantasma) e use a humanização do projeto em ~50%.'))));
  }

  function render() {
    const el = h('div');
    el.appendChild(h('div', { class: 'page-head' }, h('h1', null, 'Banco de ', h('em', null, 'beats')),
      h('p', null, S.userBeats.length + ' beats seus + ' + LoFi.BUILTIN_BEATS.length + ' pré-produzidos. Ouça, escolha, edite na grade ou insira novos por texto, MIDI ou arquivo.')));
    el.appendChild(h('div', { class: 'beat-layout' }, listPanel(), h('div', { class: 'stack' }, editorPanel(), importPanel())));
    el.appendChild(h('div', { style: { marginTop: '26px' } }, tutorial()));
    return el;
  }
  UI.registerTab('beats', 'Beats', '🥁', render, 'b');
})(typeof globalThis !== 'undefined' ? globalThis : this);
