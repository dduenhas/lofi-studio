const wa = require('node-web-audio-api');
globalThis.AudioContext = wa.AudioContext;
globalThis.OfflineAudioContext = wa.OfflineAudioContext;
const L = require('../src/js/theory.js');
['instruments','beats','project','compose','engine'].forEach(m => require('../src/js/' + m + '.js'));
async function tryRender(label, fn) {
  try { const ctx = new wa.OfflineAudioContext(2, 44100*2, 44100); fn(ctx); const b = await ctx.startRendering(); console.log('OK  ', label); }
  catch (e) { console.log('FAIL', label, String(e).slice(0,80)); }
}
(async () => {
  const p = L.newProject();
  await tryRender('graph only', ctx => { L.buildGraph(ctx, p); });
  for (const k of Object.keys(L.SYN)) await tryRender('syn ' + k, ctx => { const g = L.buildGraph(ctx, p); L.SYN[k](ctx, g.buses.chords.in, 0.1, 60, 0.5, 0.8, {tone:.5}); });
  for (const k of Object.keys(L.DRUM)) await tryRender('drum ' + k, ctx => { const g = L.buildGraph(ctx, p); L.DRUM[k](ctx, g.buses.drums.in, 0.1, 0.8, g.kit); });
  await tryRender('textures', ctx => { const g = L.buildGraph(ctx, p); L.startTextures(g, p, 0); });
  await tryRender('suspend', async ctx => { });
})();
