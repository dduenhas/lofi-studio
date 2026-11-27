const wa = require('node-web-audio-api');
globalThis.AudioContext = wa.AudioContext;
globalThis.OfflineAudioContext = wa.OfflineAudioContext;
const path = require('path');
const L = require('../src/js/theory.js');
['instruments','beats','project','compose','engine'].forEach(m => require('../src/js/' + m + '.js'));
(async () => {
  const p = L.newProject();
  p.sections = [{type:'main',bars:4,layers:{drums:true,bass:true,chords:true,melody:true,pad:true,texture:true}}];
  const t = Date.now();
  const buf = await L.renderOffline(p, { sampleRate: 44100, chunked: false, onProgress: x => process.stdout.write('.') });
  console.log('\nrender ms', Date.now() - t, 'len s', buf.duration.toFixed(1));
  const d = buf.getChannelData(0);
  let peak = 0, sum = 0, nan = 0;
  for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a !== a) nan++; if (a > peak) peak = a; sum += d[i]*d[i]; }
  console.log('peak', peak.toFixed(3), 'rms', Math.sqrt(sum / d.length).toFixed(4), 'nan', nan);
  const wav = L.encodeWav(buf);
  require('fs').writeFileSync(process.env.OUT || '/tmp/claude-0/smoke.wav', wav);
  console.log('wav bytes', wav.length);
})().catch(e => { console.error('FAIL', e); process.exit(1); });
