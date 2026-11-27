// Inicia o app Electron real (use com xvfb-run): janela, ponte IPC e gravacao em streaming.
const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
app.commandLine.appendSwitch('no-sandbox');
const OUT = process.env.SMOKE_OUT || '/tmp/electron-smoke.wav';
let streamFd = null;
// substitui os dialogos por caminhos fixos, mantendo o resto do main.js identico
const dialog = require('electron').dialog;
dialog.showSaveDialog = async () => ({ canceled: false, filePath: OUT });
require('../main.js');
app.whenReady().then(() => setTimeout(async () => {
  const win = BrowserWindow.getAllWindows()[0];
  const wc = win.webContents;
  const errs = [];
  wc.on('console-message', (_e, level, msg) => { if (level >= 3) errs.push(msg); });
  try {
    await new Promise((r) => (wc.isLoading() ? wc.once('did-finish-load', r) : r()));
    await new Promise((r) => setTimeout(r, 1500));
    const info = await wc.executeJavaScript(`(async () => {
      const r = { api: !!window.lofiAPI && window.lofiAPI.isDesktop, tabs: document.querySelectorAll('#nav .nav-btn').length, title: document.title };
      const p = LoFi.generateProject({ mood: 'chill', minutes: 1, seed: 3 });
      p.sections = p.sections.slice(0, 2); p.sections.forEach(s => s.bars = 4);
      const res = await LoFi.renderToWav(p, { sampleRate: 22050 });
      const s = await lofiAPI.streamOpen({ defaultName: 'x.wav', filters: [] });
      for (const part of res.parts) await lofiAPI.streamWrite(s.id, part);
      await lofiAPI.streamClose(s.id);
      r.bytes = res.bytes;
      await lofiAPI.writeData('smoketest', { a: 1 });
      r.read = (await lofiAPI.readData('smoketest')).a;
      return r;
    })()`);
    const buf = fs.readFileSync(OUT);
    console.log(JSON.stringify(info));
    const good = info.api && info.tabs === 6 && buf.length === info.bytes && buf.subarray(0, 4).toString() === 'RIFF' && info.read === 1;
    console.log((good ? 'PASS' : 'FAIL') + ' electron: janela, ponte IPC, streaming WAV (' + buf.length + ' bytes), userData; erros de console: ' + errs.length);
    errs.forEach((e) => console.log('  ' + e));
    app.exit(good && !errs.length ? 0 : 1);
  } catch (e) { console.log('FAIL', e.message); app.exit(2); }
}, 500));
