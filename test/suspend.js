const wa = require('node-web-audio-api');
async function run(label, times, aligned) {
  try {
    const sr = 44100, ctx = new wa.OfflineAudioContext(2, sr * 14, sr);
    const o = ctx.createOscillator(); o.connect(ctx.destination); o.start(0);
    const done = ctx.startRendering();
    for (const t0 of times) {
      const t = aligned ? Math.round(t0 * sr / 128) * 128 / sr : t0;
      await ctx.suspend(t);
      ctx.resume();
    }
    await done;
    console.log('OK  ', label);
  } catch (e) { console.log('FAIL', label, String(e).slice(0, 70)); }
}
(async () => {
  await run('suspend aligned, before start', [6, 12], true);
  await run('suspend unaligned', [6, 12], false);
})();
