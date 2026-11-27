const { app, BrowserWindow, ipcMain, dialog, Menu, shell } = require('electron');
const path = require('path');
const fs = require('fs');

let win;

function userFile(name) {
  return path.join(app.getPath('userData'), name);
}

function createWindow() {
  win = new BrowserWindow({
    width: 1360,
    height: 880,
    minWidth: 1100,
    minHeight: 700,
    backgroundColor: '#17141f',
    title: 'Lo-Fi Studio',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      autoplayPolicy: 'no-user-gesture-required',
      backgroundThrottling: false
    }
  });
  win.loadFile(path.join(__dirname, 'src', 'index.html'));
  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });
}

function buildMenu() {
  const send = (cmd) => win && win.webContents.send('menu-command', cmd);
  const template = [
    {
      label: 'Arquivo',
      submenu: [
        { label: 'Novo projeto', accelerator: 'CmdOrCtrl+N', click: () => send('new') },
        { label: 'Abrir projeto...', accelerator: 'CmdOrCtrl+O', click: () => send('open') },
        { label: 'Salvar projeto...', accelerator: 'CmdOrCtrl+S', click: () => send('save') },
        { type: 'separator' },
        { label: 'Exportar WAV...', accelerator: 'CmdOrCtrl+E', click: () => send('export') },
        { type: 'separator' },
        { role: 'quit', label: 'Sair' }
      ]
    },
    {
      label: 'Reproducao',
      submenu: [
        { label: 'Tocar / Pausar', accelerator: 'Space', click: () => send('toggle-play') },
        { label: 'Gerar variacao (Maestro)', accelerator: 'CmdOrCtrl+G', click: () => send('regenerate') }
      ]
    },
    { label: 'Exibir', submenu: [{ role: 'reload' }, { role: 'toggleDevTools' }, { role: 'togglefullscreen' }] }
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

ipcMain.handle('save-file', async (_e, { defaultName, filters, data, encoding }) => {
  const r = await dialog.showSaveDialog(win, { defaultPath: defaultName, filters });
  if (r.canceled || !r.filePath) return { ok: false };
  const buf = encoding === 'utf8' ? Buffer.from(data, 'utf8') : Buffer.from(data);
  fs.writeFileSync(r.filePath, buf);
  return { ok: true, path: r.filePath };
});

// gravacao em streaming (WAVs longos nao precisam caber duas vezes na memoria)
const streams = new Map();
let streamSeq = 1;
ipcMain.handle('stream-open', async (_e, { defaultName, filters }) => {
  const r = await dialog.showSaveDialog(win, { defaultPath: defaultName, filters });
  if (r.canceled || !r.filePath) return { ok: false };
  const id = streamSeq++;
  streams.set(id, fs.openSync(r.filePath, 'w'));
  return { ok: true, id, path: r.filePath };
});
ipcMain.handle('stream-write', async (_e, { id, data }) => {
  const fd = streams.get(id);
  if (fd == null) return false;
  fs.writeSync(fd, Buffer.from(data.buffer ? new Uint8Array(data.buffer, data.byteOffset, data.byteLength) : data));
  return true;
});
ipcMain.handle('stream-close', async (_e, { id }) => {
  const fd = streams.get(id);
  if (fd != null) { fs.closeSync(fd); streams.delete(id); }
  return true;
});

ipcMain.handle('open-file', async (_e, { filters, multi, asText }) => {
  const r = await dialog.showOpenDialog(win, {
    properties: multi ? ['openFile', 'multiSelections'] : ['openFile'],
    filters
  });
  if (r.canceled || !r.filePaths.length) return { ok: false, files: [] };
  const files = r.filePaths.map((p) => {
    const b = fs.readFileSync(p);
    return {
      name: path.basename(p),
      path: p,
      data: asText ? b.toString('utf8') : new Uint8Array(b)
    };
  });
  return { ok: true, files };
});

ipcMain.handle('user-data-read', async (_e, key) => {
  try {
    return JSON.parse(fs.readFileSync(userFile(key + '.json'), 'utf8'));
  } catch (e) {
    return null;
  }
});

ipcMain.handle('user-data-write', async (_e, { key, value }) => {
  fs.writeFileSync(userFile(key + '.json'), JSON.stringify(value, null, 2));
  return true;
});

ipcMain.handle('reveal-user-dir', async () => {
  shell.openPath(app.getPath('userData'));
  return true;
});

app.whenReady().then(() => {
  createWindow();
  buildMenu();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
