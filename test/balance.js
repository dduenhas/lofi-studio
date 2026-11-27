const L = require('./load.js');
async function measure(p, sr) {
  const res = await L.renderToWav(p, { sampleRate: sr, fadeOut: 0 });
  const buf = Buffer.concat(res.parts.map((x) => Buffer.from(x.buffer, x.byteOffset, x.byteLength)));
  const pcm = new Int16Array(buf.buffer, buf.byteOffset + 44, (buf.length - 44) / 2);
  // ignora 2 primeiros segundos
  let peak = 0, s = 0, n = 0;
  for (let i = sr * 4; i < pcm.length - sr * 4; i++) { const v = pcm[i] / 32768; peak = Math.max(peak, Math.abs(v)); s += v * v; n++; }
  const rms = Math.sqrt(s / n);
  return { rms, peak, db: 20 * Math.log10(rms + 1e-9) };
}
(async () => {
  const sr = 22050;
  const base = L.generateProject({ mood: 'chill', minutes: 1, seed: 7 });
  base.sections = [L.makeSection('groove', 8)];
  base.sections[0].fill = false;
  const tracks = ['drums', 'chords', 'bass', 'melody', 'pad', 'texture'];
  for (const solo of ['all'].concat(tracks)) {
    const p = L.cloneProject(base);
    tracks.forEach((k) => { p.tracks[k].on = solo === 'all' || k === solo; });
    const m = await measure(p, sr);
    console.log(solo.padEnd(8), 'rms', m.rms.toFixed(3), 'dBFS', m.db.toFixed(1).padStart(6), 'peak', m.peak.toFixed(2));
  }
})();
