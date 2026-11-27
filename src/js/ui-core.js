/* Lo-Fi Studio — nucleo da UI: estado, helpers de DOM, desfazer, persistencia, pre-escuta */
(function (root) {
  const LoFi = root.LoFi;
  const UI = (LoFi.UI = { tabs: [], handlers: {} });
  const api = root.lofiAPI || null;

  const S = (UI.S = {
    project: null,
    tab: 'create',
    selectedBeat: null,
    undo: [],
    userBeats: [],
    player: new LoFi.Player(),
    audition: new LoFi.Player(),
    auditionKey: null,
    dirty: false
  });
  S.audition.loop = true;

  /* ---------- DOM ---------- */
  function h(tag, attrs) {
    const el = document.createElement(tag);
    if (attrs) {
      for (const k of Object.keys(attrs)) {
        const v = attrs[k];
        if (v == null || v === false) continue;
        if (k === 'class') el.className = v;
        else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
        else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
        else if (k === 'value' || k === 'checked' || k === 'disabled' || k === 'selected' || k === 'textContent') el[k] = v;
        else el.setAttribute(k, v === true ? '' : v);
      }
    }
    for (let i = 2; i < arguments.length; i++) append(el, arguments[i]);
    return el;
  }
  function append(el, c) {
    if (c == null || c === false) return;
    if (Array.isArray(c)) c.forEach((x) => append(el, x));
    else el.appendChild(c.nodeType ? c : document.createTextNode(String(c)));
  }
  UI.h = h;

  UI.slider = function (o) {
    const wrap = h('div', { class: 'slider' });
    const val = h('span');
    const input = h('input', { type: 'range', min: o.min, max: o.max, step: o.step || 0.01, value: o.value, 'aria-label': o.label });
    const fmt = o.fmt || ((v) => Math.round(v * 100) + '%');
    const paint = () => {
      const p = ((input.value - o.min) / (o.max - o.min)) * 100;
      input.style.setProperty('--p', p + '%');
      val.textContent = fmt(parseFloat(input.value));
    };
    input.addEventListener('input', () => { paint(); o.onInput(parseFloat(input.value)); });
    if (o.onChange) input.addEventListener('change', () => o.onChange(parseFloat(input.value)));
    paint();
    wrap.append(h('div', { class: 'lab' }, h('b', null, o.label), val), input);
    if (o.hint) wrap.append(h('div', { class: 'hint' }, o.hint));
    return wrap;
  };

  UI.toggle = function (checked, onChange, label) {
    const input = h('input', { type: 'checkbox', checked: !!checked, 'aria-label': label || 'ligar/desligar' });
    input.addEventListener('change', () => onChange(input.checked));
    return h('label', { class: 'switch' }, input, h('i'));
  };

  UI.select = function (options, value, onChange, label) {
    const s = h('select', { 'aria-label': label || 'selecionar' });
    options.forEach((o) => {
      const opt = h('option', { value: o.id != null ? o.id : o.value }, o.label);
      if ((o.id != null ? o.id : o.value) == value) opt.selected = true;
      s.appendChild(opt);
    });
    s.addEventListener('change', () => onChange(s.value));
    return s;
  };

  // grafia de notas conforme o tom (bemol/sustenido)
  UI.flats = () => LoFi.useFlats((((S.project.keyPc + S.project.transpose) % 12) + 12) % 12, S.project.mode);
  UI.field = (label, control) => h('label', { class: 'field' }, label, control);

  UI.stepper = function (value, min, max, onChange, fmt) {
    const span = h('span', null, (fmt || String)(value));
    let v = value;
    const set = (d) => { v = Math.max(min, Math.min(max, v + d)); span.textContent = (fmt || String)(v); onChange(v); };
    return h('div', { class: 'stepper' }, h('button', { onclick: () => set(-1), 'aria-label': 'diminuir' }, '−'), span, h('button', { onclick: () => set(1), 'aria-label': 'aumentar' }, '+'));
  };

  UI.chips = function (items, value, onPick, multi) {
    const box = h('div', { class: 'chips' });
    items.forEach((it) => {
      const on = multi ? value.indexOf(it.id) >= 0 : value === it.id;
      box.appendChild(h('button', { class: 'chip' + (on ? ' on' : ''), onclick: () => onPick(it.id), 'aria-pressed': on }, it.label));
    });
    return box;
  };

  UI.toast = function (msg, isErr) {
    const box = document.getElementById('toasts');
    const t = h('div', { class: 'toast' + (isErr ? ' err' : ''), role: isErr ? 'alert' : 'status' }, msg);
    box.appendChild(t);
    while (box.children.length > 3) box.firstChild.remove();
    setTimeout(() => t.remove(), isErr ? 7000 : 3200);
  };

  UI.modal = function (content) {
    const bg = h('div', { class: 'modal-bg', onmousedown: (e) => { if (e.target === bg) close(); } });
    const m = h('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true' }, content);
    bg.appendChild(m);
    document.getElementById('modalRoot').appendChild(bg);
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    function close() { document.removeEventListener('keydown', onKey); bg.remove(); }
    return { close, el: m };
  };

  /* ---------- armazenamento ---------- */
  UI.store = {
    async get(key) {
      try {
        if (api) return await api.readData(key);
        const v = root.localStorage.getItem('lofi.' + key);
        return v ? JSON.parse(v) : null;
      } catch (e) { return null; }
    },
    async set(key, val) {
      try {
        if (api) return await api.writeData(key, val);
        root.localStorage.setItem('lofi.' + key, JSON.stringify(val));
      } catch (e) { /* sem armazenamento: segue sem persistir */ }
    }
  };

  /* ---------- desfazer ---------- */
  UI.snapshot = function () {
    S.undo.push(JSON.stringify(S.project));
    if (S.undo.length > 30) S.undo.shift();
  };
  UI.undo = function () {
    if (!S.undo.length) { UI.toast('Nada para desfazer'); return; }
    const p = LoFi.sanitizeProject(JSON.parse(S.undo.pop()));
    UI.setProject(p, { keepUndo: true });
    UI.toast('Desfeito');
  };

  /* ---------- projeto ---------- */
  function mergeBeats(list) {
    (list || []).forEach((b) => {
      const nb = LoFi.normalizeBeat(b);
      const i = S.userBeats.findIndex((x) => x.id === nb.id);
      if (i < 0) S.userBeats.push(nb); else S.userBeats[i] = nb;
    });
  }
  UI.mergeBeats = mergeBeats;

  UI.setProject = async function (p, opts) {
    opts = opts || {};
    const wasPlaying = S.player.playing;
    const pos = S.player.position();
    p = LoFi.sanitizeProject(p);
    mergeBeats(p.userBeats);
    p.userBeats = S.userBeats;
    S.project = p;
    if (!opts.keepUndo && opts.fresh) S.undo = [];
    if (opts.samples) {
      try { await LoFi.restoreSamples(p.samples, new (root.OfflineAudioContext || root.webkitOfflineAudioContext)(1, 1, 44100)); } catch (e) { /* ignore */ }
    }
    S.player.setProject(p, true);
    if (opts.restart) S.player.stop();
    else if (wasPlaying) S.player.seek(Math.min(pos, S.player.duration));
    UI.refreshHeader();
    UI.render();
  };

  let tCompose = null, tAnalyze = null, tSave = null;
  // opts: mix (so ajustes de mixer, sem recompor), rerender (redesenha aba), quiet
  UI.change = function (opts) {
    opts = opts || {};
    S.dirty = true;
    S.project.userBeats = S.userBeats;
    clearTimeout(tCompose);
    tCompose = setTimeout(() => {
      S.player.setProject(S.project, !opts.mix);
      UI.refreshHeader();
    }, opts.mix ? 0 : 110);
    clearTimeout(tAnalyze);
    tAnalyze = setTimeout(() => UI.renderMaestro && UI.renderMaestro(), 380);
    clearTimeout(tSave);
    tSave = setTimeout(() => { UI.store.set('autosave', S.project); }, 1500);
    if (opts.rerender) UI.renderTab();
  };

  UI.saveBeatBank = () => UI.store.set('userbeats', S.userBeats);

  UI.refreshHeader = function () {
    const nameEl = document.getElementById('projName');
    if (nameEl && document.activeElement !== nameEl) nameEl.value = S.project.name;
    const dur = LoFi.projectSeconds(S.project);
    document.getElementById('tTotal').textContent = LoFi.fmtTime(dur);
  };

  /* ---------- abas ---------- */
  UI.registerTab = function (id, label, icon, render, group) { UI.tabs.push({ id, label, icon, render, group }); };

  UI.renderNav = function () {
    const nav = document.getElementById('nav');
    nav.innerHTML = '';
    let lastGroup = null;
    UI.tabs.forEach((t) => {
      if (lastGroup && t.group !== lastGroup) nav.appendChild(h('div', { class: 'nav-sep' }));
      lastGroup = t.group;
      nav.appendChild(h('button', { class: 'nav-btn' + (S.tab === t.id ? ' active' : ''), onclick: () => UI.go(t.id), 'aria-current': S.tab === t.id ? 'page' : null }, h('span', { class: 'ic' }, t.icon), h('span', { class: 'lb' }, t.label)));
    });
    nav.appendChild(h('div', { class: 'nav-foot' }, 'Dica: use a barra de espaço para tocar/pausar.'));
  };
  UI.go = function (id) { S.tab = id; UI.stopAudition(); UI.renderNav(); UI.renderTab(); document.getElementById('content').scrollTop = 0; };
  UI.renderTab = function () {
    const t = UI.tabs.find((x) => x.id === S.tab) || UI.tabs[0];
    const el = document.getElementById('content');
    const keep = el.scrollTop;
    el.innerHTML = '';
    el.appendChild(t.render());
    el.scrollTop = keep;
  };
  UI.render = function () { UI.renderNav(); UI.renderTab(); if (UI.renderMaestro) UI.renderMaestro(); };

  /* ---------- pre-escuta (nao mexe no projeto) ---------- */
  UI.stopAudition = function () {
    if (S.auditionKey) { S.audition.stop(); S.auditionKey = null; document.querySelectorAll('.play-mini.on, .aud-on').forEach((b) => { b.classList.remove('on'); b.classList.remove('aud-on'); if (b.dataset.idle) b.textContent = b.dataset.idle; }); }
  };
  // build(): devolve um projeto temporario; key identifica o item para alternar play/stop
  UI.audition = function (key, build, btn) {
    if (S.auditionKey === key) { UI.stopAudition(); return; }
    UI.stopAudition();
    if (S.player.playing) S.player.pause();
    const p = build();
    S.audition.setProject(p, true);
    S.audition.play(0);
    S.auditionKey = key;
    if (btn) { btn.dataset.idle = btn.textContent; btn.classList.add('on'); btn.classList.add('aud-on'); btn.textContent = '■'; }
  };

  UI.soloProject = function (layers, bars, over) {
    const p = LoFi.cloneProject(S.project);
    Object.keys(p.tracks).forEach((k) => { if (p.tracks[k].on !== undefined) p.tracks[k].on = !!layers[k]; });
    const sec = LoFi.makeSection('groove', bars || 4);
    sec.fill = false; sec.drumMode = 'full';
    sec.layers = { drums: !!layers.drums, chords: !!layers.chords, bass: !!layers.bass, melody: !!layers.melody, pad: !!layers.pad, texture: false };
    p.sections = [sec];
    p.userBeats = S.userBeats;
    if (over) over(p);
    return p;
  };

  // toca uma nota/acorde do instrumento para o usuario "sentir" o timbre
  UI.previewInstrument = function (trackKind) {
    const ctx = S.player.ensureCtx();
    const p = S.project;
    const tr = p.tracks[trackKind];
    const fn = LoFi.SYN[tr.inst];
    if (!fn) return;
    const out = ctx.createGain(); out.gain.value = 0.9;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700 + Math.pow(p.fx.warmth, 2) * 17000;
    out.connect(lp); lp.connect(ctx.destination);
    const key = (p.keyPc + p.transpose + 120) % 12;
    const t0 = ctx.currentTime + 0.03;
    if (trackKind === 'bass') {
      [0, 7, 0].forEach((s, i) => fn(ctx, out, t0 + i * 0.35, LoFi.bassNote(key) + 12 * tr.octave + s, 0.3, 0.9, {}));
    } else if (trackKind === 'melody') {
      const sc = LoFi.scaleNotes(key, LoFi.effectiveScale(p), 69 + 12 * tr.octave - 5, 69 + 12 * tr.octave + 7);
      [0, 2, 4, 2, 5].forEach((i, k) => sc[i] != null && fn(ctx, out, t0 + k * 0.28, sc[i], 0.4, 0.8, { tone: tr.tone }));
    } else {
      const c = LoFi.currentChords(p)[0];
      LoFi.voiceChord(c.root, c.quality, null, { center: 62 + tr.octave * 12, lo: 50 + tr.octave * 12 }).forEach((m, i) => fn(ctx, out, t0 + i * 0.02, m, 1.6, 0.8, { tone: tr.tone }));
    }
    setTimeout(() => { try { out.disconnect(); lp.disconnect(); } catch (e) { /* ignore */ } }, 4000);
  };

  UI.download = function (blob, name) {
    const a = h('a', { href: URL.createObjectURL(blob), download: name });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };

  UI.api = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
