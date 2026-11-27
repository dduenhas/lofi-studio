/* Lo-Fi Studio — bootstrap: transporte, barra de busca, medidor, exportacao WAV, salvar/abrir, atalhos */
(function (root) {
  const LoFi = root.LoFi, UI = LoFi.UI, S = UI.S, h = UI.h;
  const $ = (id) => document.getElementById(id);
  const SEC_COLORS = { intro: '#4a5f7a', verse: '#7a5f8f', groove: '#b0703f', melody: '#a8527a', breakdown: '#3f7f7b', outro: '#5a5a7a' };

  /* ---------- transporte ---------- */
  function togglePlay() {
    UI.stopAudition();
    const pl = S.player;
    if (pl.playing) pl.pause();
    else { pl.setProject(S.project, true); pl.play(); }
    syncPlay();
  }
  function syncPlay() {
    const b = $('btnPlay');
    b.textContent = S.player.playing ? '❚❚' : '▶';
    b.setAttribute('aria-label', S.player.playing ? 'Pausar' : 'Tocar');
  }
  S.player.onEnd = syncPlay;

  $('btnPlay').addEventListener('click', togglePlay);
  $('btnStop').addEventListener('click', () => { S.player.stop(); syncPlay(); });
  $('btnLoop').addEventListener('click', (e) => { S.player.loop = !S.player.loop; e.currentTarget.setAttribute('aria-pressed', S.player.loop); });
  $('projName').addEventListener('input', (e) => { S.project.name = e.target.value; UI.change({ mix: true }); });
  $('btnUndo').addEventListener('click', () => UI.undo());
  $('btnSave').addEventListener('click', saveProject);
  $('btnOpen').addEventListener('click', openProject);
  $('btnExport').addEventListener('click', exportDialog);

  /* ---------- barra de busca + medidor ---------- */
  const seek = $('seek'), meter = $('meter');
  function fitCanvas(c) { const r = c.getBoundingClientRect(); const d = root.devicePixelRatio || 1; if (c.width !== Math.round(r.width * d)) { c.width = Math.round(r.width * d); c.height = Math.round(r.height * d); } return d; }
  let lvl = 0;
  function frame() {
    if (S.project) {
      const pl = S.audition.playing ? S.audition : S.player;
      const d = fitCanvas(seek), ctx = seek.getContext('2d');
      const W = seek.width, H = seek.height;
      ctx.clearRect(0, 0, W, H);
      const total = LoFi.projectSeconds(S.project) || 1;
      let x = 0;
      const barsTotal = LoFi.projectBars(S.project);
      S.project.sections.forEach((s) => {
        const w = (s.bars / barsTotal) * W;
        ctx.fillStyle = (SEC_COLORS[s.kind] || '#555') + 'cc';
        ctx.fillRect(x + 1, 4 * d, Math.max(1, w - 2), H - 8 * d);
        if (w > 46 * d) { ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.font = (10 * d) + 'px system-ui'; ctx.fillText(s.name, x + 7 * d, H - 12 * d); }
        x += w;
      });
      const pos = S.player.position();
      const px = Math.min(W, (pos / total) * W);
      ctx.fillStyle = '#f2b872'; ctx.fillRect(px - 1 * d, 0, 2 * d, H);
      $('tNow').textContent = LoFi.fmtTime(pos);
      const mc = meter.getContext('2d'); fitCanvas(meter);
      const target = pl.playing ? Math.min(1, pl.level() * 2.6) : 0;
      lvl += (target - lvl) * (target > lvl ? 0.5 : 0.12);
      mc.clearRect(0, 0, meter.width, meter.height);
      const bw = meter.width - 8 * d, bh = meter.height - 12 * d;
      mc.fillStyle = '#15121c'; mc.fillRect(4 * d, 6 * d, bw, bh);
      const g = mc.createLinearGradient(4 * d, 0, 4 * d + bw, 0); g.addColorStop(0, '#8fd19e'); g.addColorStop(0.7, '#f2b872'); g.addColorStop(1, '#e5707e');
      mc.fillStyle = g; mc.fillRect(4 * d, 6 * d, bw * lvl, bh);
      if (!S.player.playing && $('btnPlay').textContent !== '▶' && S.player.playing === false) syncPlay();
    }
    root.requestAnimationFrame(frame);
  }
  seek.addEventListener('click', (e) => {
    const r = seek.getBoundingClientRect();
    S.player.setProject(S.project, true);
    S.player.seek(((e.clientX - r.left) / r.width) * LoFi.projectSeconds(S.project));
  });

  /* ---------- projetos ---------- */
  async function saveProject() {
    const p = S.project; p.userBeats = S.userBeats;
    const ok = await UI.saveText((p.name || 'faixa').replace(/[^\w\-]+/g, '_') + '.lofi.json', JSON.stringify(p), [{ name: 'Projeto Lo-Fi Studio', extensions: ['json'] }]);
    if (ok) { S.dirty = false; UI.toast('Projeto salvo'); }
  }
  async function openProject() {
    const f = await UI.pickFile({ accept: '.json', text: true, filters: [{ name: 'Projeto Lo-Fi Studio', extensions: ['json'] }] });
    if (!f) return;
    try {
      const p = JSON.parse(f.data);
      if (!p.tracks || !p.sections) throw new Error('Este arquivo não parece um projeto do Lo-Fi Studio.');
      UI.snapshot();
      await UI.setProject(p, { samples: true, restart: true });
      UI.toast('Projeto aberto: ' + S.project.name);
    } catch (e) { UI.toast(e.message || 'Não foi possível abrir o arquivo', true); }
  }
  function newProject() { UI.snapshot(); UI.setProject(LoFi.generateProject({ mood: 'chill', minutes: 3 }), { restart: true }); UI.go('create'); }

  /* ---------- exportar WAV ---------- */
  function exportDialog() {
    if (S.player.playing) { S.player.pause(); syncPlay(); }
    UI.stopAudition();
    const p = S.project;
    const dur = LoFi.projectSeconds(p);
    const st = { sr: 44100, fade: true, running: false, cancel: false };
    const info = h('p', { class: 'muted' });
    const prog = h('div', { class: 'bar', hidden: true }, h('i'));
    const status = h('p', { class: 'small muted', style: { minHeight: '18px' } });
    const upd = () => { const mb = (dur * st.sr * 4) / 1048576; info.textContent = 'Duração: ' + LoFi.fmtTime(dur) + ' · arquivo WAV estéreo 16 bits, ≈ ' + mb.toFixed(0) + ' MB.'; };
    upd();
    const go = h('button', { class: 'btn primary' }, 'Exportar');
    const cancel = h('button', { class: 'btn' }, 'Fechar');
    const m = UI.modal(h('div', null, h('h2', null, 'Exportar faixa'), info,
      h('div', { class: 'row', style: { margin: '12px 0' } },
        UI.field('Qualidade', UI.select([{ id: 44100, label: '44,1 kHz (padrão CD)' }, { id: 48000, label: '48 kHz (vídeo)' }, { id: 32000, label: '32 kHz (mais rápido)' }], st.sr, (v) => { st.sr = parseInt(v, 10); upd(); })),
        h('label', { class: 'row small muted', style: { alignSelf: 'flex-end' } }, UI.toggle(true, (v) => (st.fade = v), 'Fade-out'), 'Fade-out no final')),
      prog, status, h('div', { class: 'row', style: { marginTop: '12px', justifyContent: 'flex-end' } }, cancel, go)));
    cancel.addEventListener('click', () => { st.cancel = true; if (!st.running) m.close(); });
    go.addEventListener('click', async () => {
      if (st.running) return;
      const fname = (p.name || 'faixa').replace(/[^\w\-]+/g, '_') + '.wav';
      let streamId = null;
      if (UI.api) {
        const r = await UI.api.streamOpen({ defaultName: fname, filters: [{ name: 'WAV', extensions: ['wav'] }] });
        if (!r.ok) return;
        streamId = r.id;
      }
      st.running = true; st.cancel = false; go.disabled = true; cancel.textContent = 'Cancelar'; prog.hidden = false;
      status.textContent = 'Renderizando… você pode continuar usando o app, mas a janela precisa ficar aberta.';
      const t0 = Date.now();
      try {
        const res = await LoFi.renderToWav(p, { sampleRate: st.sr, fadeOut: st.fade ? 3 : 0, shouldCancel: () => st.cancel, onProgress: (x) => { prog.firstChild.style.width = Math.round(x * 100) + '%'; const el = (Date.now() - t0) / 1000; status.textContent = Math.round(x * 100) + '% · restam ≈ ' + Math.max(0, Math.round((el / x) * (1 - x))) + ' s'; } });
        if (streamId != null) { for (const part of res.parts) await UI.api.streamWrite(streamId, part); await UI.api.streamClose(streamId); streamId = null; status.textContent = 'Pronto! Arquivo salvo.'; }
        else { UI.download(LoFi.wavToBlob(res), fname); status.textContent = 'Pronto! Download iniciado.'; }
        UI.toast('Exportado: ' + fname);
        cancel.textContent = 'Fechar'; go.textContent = 'Exportar de novo';
      } catch (e) {
        status.textContent = e.message === 'cancelled' ? 'Exportação cancelada.' : 'Erro: ' + e.message;
        if (e.message !== 'cancelled') UI.toast('Erro ao exportar: ' + e.message, true);
        if (streamId != null) await UI.api.streamClose(streamId);
        cancel.textContent = 'Fechar';
      }
      st.running = false; go.disabled = false;
    });
  }

  /* ---------- atalhos ---------- */
  root.addEventListener('keydown', (e) => {
    const tag = (e.target.tagName || '').toLowerCase();
    const typing = tag === 'input' || tag === 'textarea' || tag === 'select';
    const mod = e.ctrlKey || e.metaKey;
    if (e.code === 'Space' && !typing && tag !== 'button') { e.preventDefault(); togglePlay(); }
    else if (mod && e.key.toLowerCase() === 'z' && !typing) { e.preventDefault(); UI.undo(); }
    else if (mod && e.key.toLowerCase() === 's') { e.preventDefault(); saveProject(); }
    else if (mod && e.key.toLowerCase() === 'o') { e.preventDefault(); openProject(); }
    else if (mod && e.key.toLowerCase() === 'e') { e.preventDefault(); exportDialog(); }
    else if (mod && e.key.toLowerCase() === 'g') { e.preventDefault(); UI.variation(); }
  });
  if (UI.api && UI.api.onMenu) UI.api.onMenu((cmd) => ({ new: newProject, open: openProject, save: saveProject, export: exportDialog, 'toggle-play': togglePlay, regenerate: () => UI.variation() }[cmd] || (() => {}))());

  // seguranca: tocar o player principal para a pre-escuta
  const origPlay = S.player.play.bind(S.player);
  S.player.play = function (from) { UI.stopAudition(); origPlay(from); syncPlay(); };

  /* ---------- inicializacao ---------- */
  (async function init() {
    const bank = await UI.store.get('userbeats');
    if (Array.isArray(bank)) bank.forEach((b) => S.userBeats.push(LoFi.normalizeBeat(b)));
    let proj = await UI.store.get('autosave');
    if (proj && proj.tracks && proj.sections) {
      await UI.setProject(proj, { samples: true, restart: true, fresh: true });
    } else {
      await UI.setProject(LoFi.TEMPLATES[0].build(), { restart: true, fresh: true });
    }
    UI.renderNav(); UI.renderTab(); UI.renderMaestro();
    root.requestAnimationFrame(frame);
    root.addEventListener('beforeunload', () => { try { UI.store.set('autosave', S.project); } catch (e) { /* ignore */ } });
  })();
})(typeof globalThis !== 'undefined' ? globalThis : this);
