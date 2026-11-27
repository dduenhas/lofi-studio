// diagnostico de mix: RMS e distribuicao espectral por trilha (solo)
const wa = require('node-web-audio-api');
globalThis.AudioContext = wa.AudioContext; globalThis.OfflineAudioContext = wa.OfflineAudioContext;
const L = require('../src/js/theory.js');
['instruments','beats','project','compose','engine'].forEach(m => require('../src/js/' + m + '.js'));
function stats(buf) {
  const d = buf.getChannelData(0); let s = 0, pk = 0;
  for (let i = 0; i < d.length; i++) { s += d[i]*d[i]; pk = Math.max(pk, Math.abs(d[i])); }
  return { rms: 20*Math.log10(Math.sqrt(s/d.length)+1e-9), peak: pk };
}
(async () => {
  const mk = () => { const p = L.newProject(); p.seed = 42; p.sections = [{type:'main',bars:4,layers:{drums:true,bass:true,chords:true,melody:true,pad:true,texture:true}}]; return p; };
  const names = ['drums','bass','chords','melody','pad','texture'];
  const out = {};
  for (const solo of ['all'].concat(names)) {
    const p = mk();
    if (solo !== 'all') names.forEach(n => { p.tracks[n].on = (n === solo); });
    const b = await L.renderOffline(p, { chunked: false });
    const s = stats(b);
    out[solo] = s;
    console.log(solo.padEnd(8), 'rms', s.rms.toFixed(1).padStart(6), 'dBFS  peak', s.peak.toFixed(2));
  }
})();
