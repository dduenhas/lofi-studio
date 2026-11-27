// Testes do motor do Lo-Fi Studio (Node + node-web-audio-api). Uso: npm test
const L = require('./load.js');
let fails = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { fails++; console.log('FAIL  ' + m); } else console.log('ok    ' + m); };
const near = (a, b, e) => Math.abs(a - b) <= e;

function midiBytes() {
  // MIDI formato 0, 480 ppq, tempo 90 BPM, canal 10: bumbo(36) em 0, caixa(38) em 4 semicolcheias, chimbal(42) a cada 2
  const ev = [];
  const push = (tick, note, vel) => ev.push({ tick, note, vel });
  push(0, 36, 120); push(480, 38, 110); push(960, 36, 90); push(1440, 38, 120);
  for (let i = 0; i < 16; i += 2) push(i * 120, 42, 80);
  ev.sort((a, b) => a.tick - b.tick);
  const bytes = [0xff, 0x51, 0x03, 0x0a, 0x2b, 0x2b]; // delta 0 + tempo 666667us (90bpm)
  bytes.unshift(0x00);
  let last = 0;
  const vlq = (v) => { const o = [v & 0x7f]; while ((v >>= 7)) o.unshift((v & 0x7f) | 0x80); return o; };
  ev.forEach((e) => { bytes.push(...vlq(e.tick - last), 0x99, e.note, e.vel); last = e.tick; });
  bytes.push(0x00, 0xff, 0x2f, 0x00);
  const hdr = [0x4d, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 0, 0, 1, 0x01, 0xe0];
  const len = bytes.length;
  const trk = [0x4d, 0x54, 0x72, 0x6b, (len >>> 24) & 255, (len >>> 16) & 255, (len >>> 8) & 255, len & 255];
  return new Uint8Array(hdr.concat(trk, bytes));
}

async function renderPcm(p, sr) {
  const res = await L.renderToWav(p, { sampleRate: sr, fadeOut: 0 });
  const buf = Buffer.concat(res.parts.map((x) => Buffer.from(x.buffer, x.byteOffset, x.byteLength)));
  return { pcm: new Int16Array(buf.buffer, buf.byteOffset + 44, (buf.length - 44) / 2), header: buf.subarray(0, 44) };
}

(async () => {
  /* ---- teoria ---- */
  ok(L.chordName(3, 'maj9', L.useFlats(3, 'major')) === 'E♭maj9', 'Mi bemol maior usa bemol (E♭maj9)');
  ok(L.chordName(1, 'min7', L.useFlats(9, 'minor')) === 'C♯m7', 'Lá menor usa sustenido (C♯m7)');
  let prev = null, maxLeap = 0;
  L.progressionChords(L.PROGRESSIONS[0], 0).forEach((c) => {
    const v = L.voiceChord(c.root, c.quality, prev);
    ok(v[0] >= 48 && v[v.length - 1] <= 84, 'voicing de ' + L.chordName(c.root, c.quality) + ' em registro confortável');
    if (prev) maxLeap = Math.max(maxLeap, Math.abs(v.reduce((a, b) => a + b, 0) / v.length - prev.reduce((a, b) => a + b, 0) / prev.length));
    prev = v;
  });
  ok(maxLeap < 6, 'condução de vozes suave (salto médio máx ' + maxLeap.toFixed(1) + ' semitons)');

  /* ---- beats ---- */
  const b = L.parseBeatText('nome: T\nbpm: 80\nswing: 25\nbumbo: X.......x.o.....\ncaixa: ....X.......X...\nh: x.x.x.x.x.x.x.x.');
  ok(b.name === 'T' && b.lanes.kick.length === 16 && b.lanes.hat.startsWith('x.x.'), 'parse de texto (aliases em português)');
  ok(near(b.swing, 0.25, 1e-9), 'swing do texto 25 → 0.25');
  const rt = L.parseBeatText(L.beatToText(b));
  ok(rt.lanes.kick === b.lanes.kick && rt.lanes.snare === b.lanes.snare, 'texto → beat → texto preserva padrões');
  const two = L.parseBeatText('kick: X.......x.......|X.......x.x.....');
  ok(two.bars === 2 && two.lanes.kick.length === 32, 'beat de 2 compassos com "|"');
  let threw = false; try { L.parseBeatText('kick: ZZZ'); } catch (e) { threw = /inválidos/.test(e.message); }
  ok(threw, 'texto inválido gera erro claro');
  const mb = L.importMidi(midiBytes(), 'teste.mid');
  ok(mb.bpm[0] === 82 && mb.bpm[1] === 98 && mb.lanes.kick[0] === 'X' && mb.lanes.snare[4] === 'X' && mb.lanes.kick[8] === 'x' && mb.lanes.hat[2] === 'x', 'import MIDI: BPM, bumbo, caixa e chimbal mapeados');
  L.BUILTIN_BEATS.forEach((bt) => { if (!/[Xxo]/.test(bt.lanes.kick + bt.lanes.snare + bt.lanes.hat + bt.lanes.shaker + bt.lanes.rim)) ok(false, 'beat sem notas: ' + bt.id); });
  ok(L.BUILTIN_BEATS.length >= 20, L.BUILTIN_BEATS.length + ' beats pré-produzidos');

  /* ---- compositor ---- */
  const p = L.generateProject({ mood: 'jazzy', minutes: 3, seed: 123 });
  const c1 = L.compose(p), c2 = L.compose(p);
  ok(JSON.stringify(c1.events) === JSON.stringify(c2.events), 'composição determinística para a mesma semente');
  ok(c1.events.every((e) => e.t >= -0.05 && e.t <= c1.duration + 0.05), 'todos os eventos dentro da duração');
  ok(c1.events.filter((e) => e.kind === 'note').every((e) => e.midi >= 24 && e.midi <= 108), 'notas em faixa MIDI válida');
  ok(Math.abs(L.projectSeconds(p) / 60 - 3) < 0.5, 'estrutura gerada ≈ 3 min (' + (L.projectSeconds(p) / 60).toFixed(2) + ')');
  const mel = c1.events.filter((e) => e.track === 'melody');
  ok(mel.length > 20, 'melodia gerada (' + mel.length + ' notas)');
  const p2 = L.cloneProject(p); p2.seed = 999; p2.tracks.melody.motifSeed = 77;
  ok(JSON.stringify(L.compose(p2).events) !== JSON.stringify(c1.events), 'sementes diferentes geram músicas diferentes');
  const p3 = L.cloneProject(p); p3.transpose = 2;
  const m3 = L.compose(p3).events.find((e) => e.track === 'bass'), m1 = c1.events.find((e) => e.track === 'bass');
  ok(m3.midi !== m1.midi, 'transposição altera as notas');
  const pLong = L.generateProject({ mood: 'chill', minutes: 30, seed: 5 });
  ok(Math.abs(L.projectSeconds(pLong) / 60 - 30) < 1, 'faixa longa de 30 min montada (' + (L.projectSeconds(pLong) / 60).toFixed(1) + ' min, ' + pLong.sections.length + ' seções)');

  /* ---- Maestro ---- */
  const bad = L.defaultProject();
  Object.assign(bad, { bpm: 130, swing: 0, humanize: 0 }); bad.fx.warmth = 0.95; bad.fx.reverb = 0.9; bad.tracks.melody.density = 0.85;
  const a0 = L.analyze(bad);
  ok(a0.score < 60 && a0.issues.some((i) => i.id === 'bpm-high') && a0.issues.some((i) => i.id === 'bright'), 'Maestro detecta problemas (nota ' + a0.score + ')');
  const nfix = L.autoTune(bad);
  const a1 = L.analyze(bad);
  ok(nfix > 3 && a1.score > a0.score && a1.score >= 90, 'Afinar tudo corrige (' + a0.score + ' → ' + a1.score + ')');
  const q = L.defaultProject();
  ok(L.maestroCommand(q, 'mais lento').changed && q.bpm < 78, 'comando "mais lento"');
  ok(L.maestroCommand(q, 'faixa de 10 minutos').changed && Math.abs(L.projectSeconds(q) / 60 - 10) < 1, 'comando "faixa de 10 minutos"');
  ok(L.maestroCommand(q, 'sem bateria').changed && q.tracks.drums.on === false, 'comando "sem bateria"');
  ok(L.maestroCommand(q, 'mais triste').changed && L.PROGRESSIONS.find((x) => x.id === q.progressionId).moods.indexOf('sad') >= 0, 'comando "mais triste" → progressão de clima triste');
  ok(!L.maestroCommand(q, 'blá blá').changed, 'pedido incompreensível não altera nada');
  const t0 = L.TEMPLATES.map((t) => t.build());
  ok(t0.every((tp) => L.compose(tp).events.length > 100), L.TEMPLATES.length + ' templates compõem sem erro');
  ok(t0.every((tp) => L.analyze(tp).score >= 80), 'todos os templates têm nota ≥ 80 no Maestro (' + t0.map((tp) => L.analyze(tp).score).join(',') + ')');

  /* ---- áudio: nível, silêncio, emendas dos blocos ---- */
  const sr = 22050;
  const pa = L.generateProject({ mood: 'chill', minutes: 2, seed: 42 });
  pa.sections = [L.makeSection('groove', 8), L.makeSection('groove', 8), L.makeSection('groove', 8), L.makeSection('groove', 8), L.makeSection('groove', 8)];
  pa.bpm = 78;
  const secs = L.projectSeconds(pa);
  const { pcm, header } = await renderPcm(pa, sr);
  ok(header.subarray(0, 4).toString() === 'RIFF' && header.readUInt32LE(24) === sr, 'cabeçalho WAV válido');
  let peak = 0, sum = 0, bad2 = 0;
  for (let i = 0; i < pcm.length; i++) { const v = pcm[i] / 32768; if (Math.abs(v) > peak) peak = Math.abs(v); sum += v * v; if (!isFinite(v)) bad2++; }
  const rmsDb = 20 * Math.log10(Math.sqrt(sum / pcm.length));
  ok(bad2 === 0 && peak <= 1, 'sem NaN e sem estouro (pico ' + peak.toFixed(2) + ')');
  ok(rmsDb > -22 && rmsDb < -10, 'nível médio lo-fi adequado (' + rmsDb.toFixed(1) + ' dBFS RMS)');
  ok(Math.abs(pcm.length / 2 / sr - (secs + 2.5)) < 0.2, 'duração do arquivo ≈ faixa (' + (pcm.length / 2 / sr).toFixed(1) + 's de ' + (secs + 2.5).toFixed(1) + 's)');
  // procura cliques nas emendas (40 s, 80 s): maior salto amostra-a-amostra perto da emenda vs. perto de outros pontos
  const jump = (t) => { let m = 0; const c = Math.round(t * sr) * 2; for (let i = c - 40; i < c + 40; i += 2) m = Math.max(m, Math.abs(pcm[i + 2] - pcm[i])); return m / 32768; };
  const seams = [40, 80].filter((t) => t < secs).map(jump);
  const refs = [20, 33, 55, 65, 90].filter((t) => t < secs - 3).map(jump);
  const refMax = Math.max(...refs);
  ok(seams.every((s) => s <= refMax * 1.6 + 0.02), 'sem cliques nas emendas dos blocos (emendas ' + seams.map((x) => x.toFixed(3)).join('/') + ' vs. normal máx ' + refMax.toFixed(3) + ')');
  // continuidade de energia: RMS de 1 s ao redor da emenda não cai a zero
  const rms1 = (t) => { const c = Math.round(t * sr) * 2; let s = 0; for (let i = c - sr; i < c + sr; i++) s += (pcm[i] / 32768) ** 2; return Math.sqrt(s / (2 * sr)); };
  ok(seams.every((_, i) => rms1([40, 80][i]) > 0.02), 'energia contínua através das emendas');

  console.log('\n' + (n - fails) + '/' + n + ' testes passaram');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('ERRO NOS TESTES', e); process.exit(2); });
