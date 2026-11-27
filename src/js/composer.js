/* Lo-Fi Studio — compositor: transforma o projeto em uma linha do tempo de eventos (notas e batidas) */
(function (root) {
  const LoFi = (root.LoFi = root.LoFi || {});
  const T = () => LoFi;

  function allBeats(project) {
    const user = (project.userBeats || []).map(LoFi.normalizeBeat);
    return LoFi.BUILTIN_BEATS.concat(user);
  }
  function findBeat(project, id) {
    const all = allBeats(project);
    return all.find((b) => b.id === id) || all[0];
  }

  function currentChords(project) {
    const prog = LoFi.PROGRESSIONS.find((p) => p.id === project.progressionId) || LoFi.PROGRESSIONS[0];
    const rel = project.customChords && project.customChords.length ? project.customChords : prog.chords.map(([off, q]) => ({ off, quality: q }));
    const key = (((project.keyPc + project.transpose) % 12) + 12) % 12;
    return rel.map((c) => ({ root: (key + (c.off != null ? c.off : c.root)) % 12, quality: c.quality, off: c.off != null ? c.off : c.root }));
  }

  function effectiveScale(project) {
    const sc = project.tracks.melody.scale;
    if (sc && sc !== 'auto') return sc;
    const m = project.mode;
    if (m === 'major' || m === 'lydian' || m === 'mixolydian') return 'pentatonicMajor';
    return 'pentatonicMinor';
  }

  function compose(project, opts) {
    opts = opts || {};
    const spb = 60 / project.bpm;
    const stepLen = spb / 4;
    const swing = project.swing;
    const rng = LoFi.makeRng(project.seed);
    const hum = project.humanize;
    const events = [];
    const markers = [];
    const chords = currentChords(project);
    const key = (((project.keyPc + project.transpose) % 12) + 12) % 12;
    const beat = findBeat(project, project.beatId);
    const kitId = project.tracks.drums.kit;
    const tr = project.tracks;
    const barSec = spb * 4;
    const chordBeats = project.chordBeats || 4;
    const chordSec = chordBeats * spb;

    const swingOff = (step) => (step % 2 === 1 ? swing * stepLen * 0.66 : 0);
    const jitter = (amt) => (rng.next() - 0.5) * 2 * amt * hum;

    let tCursor = 0;
    let barIdx = 0;
    let prevVoicing = null;
    let melodyMemo = {};
    const hitsByLane = {};

    project.sections.forEach((sec, si) => {
      const secStart = tCursor;
      markers.push({ t: secStart, section: si });
      const secRng = LoFi.makeRng(project.seed * 31 + si * 977 + 11);
      const motifRng = LoFi.makeRng(project.tracks.melody.motifSeed * 7919 + project.seed);
      const nBars = sec.bars;
      const energy = sec.energy != null ? sec.energy : 1;

      for (let b = 0; b < nBars; b++, barIdx++) {
        const barT = secStart + b * barSec;
        const isLastBar = b === nBars - 1;
        const isFirstBar = b === 0;
        // acorde ativo na janela do compasso
        const chordIdxAt = (tt) => Math.floor((tt - 0) / chordSec + 1e-6) % chords.length;
        const ch = chords[chordIdxAt(barT)];
        const chordStartsThisBar = Math.abs(barT / chordSec - Math.round(barT / chordSec)) < 1e-6 || chordBeats < 4;

        /* ---- BATERIA ---- */
        if (tr.drums.on && sec.layers.drums && sec.drumMode !== 'none') {
          const bt = beat;
          const bBar = barIdx % bt.bars;
          const mode = sec.drumMode;
          for (const lane of LoFi.BEAT_LANES) {
            if (tr.drums.mutes && tr.drums.mutes[lane]) continue;
            const pat = LoFi.parsePattern(bt.lanes[lane]);
            for (let s = 0; s < 16; s++) {
              let v = pat[bBar * 16 + s] || 0;
              if (!v) continue;
              if (mode === 'minimal' && (lane === 'snare' || lane === 'clap' || lane === 'ohat' || lane === 'perc')) { if (!(lane === 'snare' && s === 12 && false)) continue; }
              if (mode === 'minimal' && lane === 'kick' && s !== 0) continue;
              if (tr.drums.density < 1 && v < 0.9 && secRng.next() > tr.drums.density) continue;
              if (tr.drums.density > 1 && secRng.chance((tr.drums.density - 1) * 0.12) && lane === 'hat') v = Math.max(v, 0.5);
              const lv = tr.drums.laneVol && tr.drums.laneVol[lane] != null ? tr.drums.laneVol[lane] : 1;
              const t = barT + s * stepLen + swingOff(s) + jitter(0.006);
              events.push({ t, kind: 'drum', lane, vel: Math.min(1, v * lv * (0.88 + secRng.next() * 0.2) * (0.75 + energy * 0.25)), kit: kitId });
            }
          }
          // virada no fim da secao
          if (sec.fill && isLastBar && mode === 'full') {
            const fills = [[12, 0.5], [13, 0.4], [14, 0.6], [15, 0.8]];
            const style = secRng.int(0, 2);
            fills.forEach(([s, v], i) => {
              if (style === 1 && i % 2 === 0) return;
              events.push({ t: barT + s * stepLen + jitter(0.004), kind: 'drum', lane: 'snare', vel: v * 0.8, kit: kitId });
            });
            if (style === 2) events.push({ t: barT + 14 * stepLen, kind: 'drum', lane: 'kick', vel: 0.8, kit: kitId });
          }
        }

        /* ---- ACORDES ---- */
        const chordsOn = tr.chords.on && sec.layers.chords;
        const padOn = tr.pad.on && sec.layers.pad;
        if (chordsOn || padOn) {
          // percorre acordes dentro do compasso (chordBeats pode ser 2 ou 4 ou 8)
          const segs = chordBeats >= 4 ? [0] : [0, 2];
          segs.forEach((beatOff) => {
            const tSeg = barT + beatOff * spb;
            const cIdx = chordIdxAt(tSeg);
            const c = chords[cIdx];
            const segDur = Math.min(chordSec, barSec - beatOff * spb);
            const startsHere = chordBeats <= 4 || Math.abs(tSeg / chordSec - Math.round(tSeg / chordSec)) < 1e-6;
            const voic = LoFi.voiceChord(c.root, c.quality, prevVoicing, { center: 62 + tr.chords.octave * 12, lo: 50 + tr.chords.octave * 12, hi: 80 + tr.chords.octave * 12 });
            if (startsHere) prevVoicing = voic;
            const vc = startsHere ? voic : prevVoicing || voic;

            if (chordsOn) {
              const pat = tr.chords.pattern;
              const v0 = 0.62 + secRng.next() * 0.12;
              const addStrum = (t, notes, dur, vel, spread) => notes.forEach((n, i) => events.push({ t: t + i * spread + jitter(0.012), kind: 'note', track: 'chords', inst: tr.chords.inst, midi: n, dur, vel: vel * (1 - i * 0.04), tone: tr.chords.tone }));
              if (pat === 'sustain') {
                if (startsHere) addStrum(tSeg, vc, Math.min(chordSec, 4 * spb) * 0.98, v0, 0.012);
              } else if (pat === 'arp') {
                const order = vc.slice();
                const seq = [0, 1, 2, 3, 2, 1].map((i) => order[i % order.length]);
                for (let s = 0; s < 8 * (segDur / (4 * spb)) ; s++) {
                  const t = tSeg + s * spb * 0.5 + (s % 2 ? swing * spb * 0.25 : 0);
                  if (t >= tSeg + segDur - 1e-6) break;
                  events.push({ t: t + jitter(0.008), kind: 'note', track: 'chords', inst: tr.chords.inst, midi: seq[s % seq.length], dur: spb * 0.9, vel: (0.5 + (s % 4 === 0 ? 0.15 : 0)) * v0, tone: tr.chords.tone });
                }
              } else if (pat === 'stabs') {
                [0, 3, 6, 10].forEach((st, i) => {
                  const t = tSeg + st * stepLen + swingOff(st);
                  if (t < tSeg + segDur - 1e-6) addStrum(t, vc, stepLen * (i === 0 ? 3 : 1.6), v0 * (i === 0 ? 1 : 0.8), 0.008);
                });
              } else { // comp: comping classico "charleston" suave
                const pts = secRng.chance(0.5) ? [[0, 5], [6, 2], [10, 4]] : [[0, 6], [7, 2], [11, 4]];
                pts.forEach(([st, len], i) => {
                  const t = tSeg + st * stepLen + swingOff(st);
                  if (t < tSeg + segDur - 1e-6) addStrum(t, vc, stepLen * len, v0 * (i === 0 ? 1 : 0.78), 0.014);
                });
              }
            }
            if (padOn && startsHere) {
              const pv = LoFi.voiceChord(c.root, c.quality, null, { center: 55 + tr.pad.octave * 12, lo: 43 + tr.pad.octave * 12, hi: 70 + tr.pad.octave * 12 });
              pv.forEach((n, i) => events.push({ t: tSeg + i * 0.03, kind: 'note', track: 'pad', inst: tr.pad.inst, midi: n, dur: chordSec * 0.98, vel: 0.65, tone: tr.pad.tone }));
            }
          });
        }

        /* ---- BAIXO ---- */
        if (tr.bass.on && sec.layers.bass) {
          const bo = 12 * tr.bass.octave;
          const segs = chordBeats >= 4 ? [0] : [0, 2];
          segs.forEach((beatOff) => {
            const tSeg = barT + beatOff * spb;
            const c = chords[chordIdxAt(tSeg)];
            const nextC = chords[(chordIdxAt(tSeg) + 1) % chords.length];
            const rootM = LoFi.bassNote(c.root, { lo: 31 }) + bo;
            const fifth = rootM + 7;
            const pat = tr.bass.pattern;
            const mk = (st, midi, len, v) => {
              const t = tSeg + st * stepLen + swingOff(st) + jitter(0.01);
              if (t < barT + barSec - 1e-6) events.push({ t, kind: 'note', track: 'bass', inst: tr.bass.inst, midi, dur: len * stepLen, vel: v });
            };
            const kick = LoFi.parsePattern(beat.lanes.kick);
            if (pat === 'root') mk(0, rootM, 14, 0.9);
            else if (pat === 'octave') { mk(0, rootM, 3, 0.9); mk(6, rootM + 12, 2, 0.6); mk(10, rootM, 4, 0.75); }
            else if (pat === 'walk') {
              const nb = LoFi.bassNote(nextC.root, { lo: 31 }) + bo;
              mk(0, rootM, 3, 0.9); mk(4, fifth, 3, 0.65); mk(8, rootM + 12, 3, 0.7);
              mk(12, nb + (nb > rootM ? -1 : 1), 3, 0.7);
            } else { // groove: segue o bumbo do beat
              const bBar = barIdx % beat.bars;
              let placed = 0;
              for (let s = 0; s < 16; s++) {
                if (kick[bBar * 16 + s] > 0.5 && placed < 4) { mk(s, s === 0 ? rootM : (secRng.chance(0.25) ? fifth : rootM), s === 0 ? 5 : 3, s === 0 ? 0.92 : 0.7); placed++; }
              }
              if (!placed) mk(0, rootM, 8, 0.9);
              if (secRng.chance(0.3)) mk(14, rootM + 12, 2, 0.5);
            }
          });
        }

        /* ---- MELODIA ---- */
        if (tr.melody.on && sec.layers.melody) {
          const scaleName = effectiveScale(project);
          const mo = 12 * tr.melody.octave;
          const pool = LoFi.scaleNotes(key, scaleName, 69 + mo - 9, 69 + mo + 10);
          // motivo de 2 compassos por secao, repetido com variacao: soa intencional
          const motifKey = si + ':' + (b % 2) + ':' + (Math.floor(b / 4) % 2);
          if (!melodyMemo[motifKey]) {
            const notes = [];
            const dens = tr.melody.density;
            let cur = Math.floor(pool.length / 2);
            const chordTones = (c) => LoFi.CHORDS[c.quality].map((i) => (c.root + i) % 12);
            for (let s = 0; s < 16; s++) {
              const strong = s % 4 === 0;
              const p = strong ? dens * 0.95 : dens * 0.5;
              if (!motifRng.chance(p)) continue;
              const step = motifRng.weighted([-2, -1, 0, 1, 2], [1, 3, 1, 3, 1]);
              cur = Math.max(0, Math.min(pool.length - 1, cur + step));
              const len = motifRng.weighted([2, 3, 4, 6], [3, 2, 2, 1]);
              notes.push({ s, i: cur, len, strong });
            }
            melodyMemo[motifKey] = notes;
          }
          const c = chords[chordIdxAt(barT)];
          const cts = LoFi.CHORDS[c.quality].map((i) => (c.root + i) % 12);
          melodyMemo[motifKey].forEach((n) => {
            let midi = pool[n.i];
            // notas fortes sao puxadas para o tom do acorde (induz ao acerto harmonico)
            if (n.strong && cts.indexOf(midi % 12) < 0) {
              let best = midi, bd = 99;
              pool.forEach((m) => { if (cts.indexOf(m % 12) >= 0 && Math.abs(m - midi) < bd) { bd = Math.abs(m - midi); best = m; } });
              midi = best;
            }
            const t = barT + n.s * stepLen + swingOff(n.s) + jitter(0.015);
            events.push({ t, kind: 'note', track: 'melody', inst: tr.melody.inst, midi, dur: n.len * stepLen, vel: (n.strong ? 0.78 : 0.6) * (0.9 + secRng.next() * 0.2), tone: tr.melody.tone });
          });
        }
      }
      tCursor = secStart + nBars * barSec;
    });

    // limpeza: ordena
    events.sort((a, b) => a.t - b.t);
    return { events, markers, duration: tCursor, chords };
  }

  Object.assign(LoFi, { compose, currentChords, allBeats, findBeat, effectiveScale });
  if (typeof module !== 'undefined' && module.exports) module.exports = LoFi;
})(typeof globalThis !== 'undefined' ? globalThis : this);
