const L = require('./load.js');
const fs = require('fs');
(async () => {
  const p = L.generateProject({ mood: 'chill', minutes: 0.5, seed: 42 });
  console.log('bpm', p.bpm, 'dur', L.projectSeconds(p).toFixed(1), 's, sections', p.sections.length);
  const t0 = Date.now();
  const res = await L.renderToWav(p, { sampleRate: 22050, onProgress: (x) => process.stdout.write('.') });
  console.log('\nrender ms', Date.now() - t0, 'bytes', res.bytes);
  const buf = Buffer.concat(res.parts.map((x) => Buffer.from(x.buffer, x.byteOffset, x.byteLength)));
  fs.writeFileSync(process.argv[2] || '/tmp/lofi-test.wav', buf);
  const pcm = new Int16Array(buf.buffer, buf.byteOffset + 44, (buf.length - 44) / 2);
  let peak = 0, sum = 0, nan = 0; const win = 22050 * 2; const rmsW = [];
  for (let i = 0; i < pcm.length; i++) { const v = pcm[i] / 32768; if (Math.abs(v) > peak) peak = Math.abs(v); sum += v * v; }
  for (let w = 0; w + win <= pcm.length; w += win) { let s = 0; for (let i = w; i < w + win; i++) s += (pcm[i] / 32768) ** 2; rmsW.push(Math.sqrt(s / win).toFixed(3)); }
  console.log('peak', peak.toFixed(3), 'rms', Math.sqrt(sum / pcm.length).toFixed(3), 'per-second rms:', rmsW.join(' '));
})().catch((e) => { console.error('ERR', e); process.exit(1); });
