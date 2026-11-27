const wa = require('node-web-audio-api');
(async () => {
  const sr = 44100, ctx = new wa.OfflineAudioContext(2, sr * 14, sr);
  const o = ctx.createOscillator(); o.connect(ctx.destination); o.start(0);
  // padrao do engine: suspend(t).then(...) encadeado ANTES de startRendering
  const p = ctx.suspend(6).then(() => { ctx.resume(); });
  const p2 = ctx.suspend(12).then(() => { ctx.resume(); });
  try { await ctx.startRendering(); console.log('OK   pre-registered suspends'); }
  catch (e) { console.log('FAIL pre-registered', String(e).slice(0, 70)); }
})();
