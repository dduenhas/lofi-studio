const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('lofiAPI', {
  isDesktop: true,
  saveFile: (opts) => ipcRenderer.invoke('save-file', opts),
  streamOpen: (opts) => ipcRenderer.invoke('stream-open', opts),
  streamWrite: (id, data) => ipcRenderer.invoke('stream-write', { id, data }),
  streamClose: (id) => ipcRenderer.invoke('stream-close', { id }),
  openFile: (opts) => ipcRenderer.invoke('open-file', opts),
  readData: (key) => ipcRenderer.invoke('user-data-read', key),
  writeData: (key, value) => ipcRenderer.invoke('user-data-write', { key, value }),
  revealUserDir: () => ipcRenderer.invoke('reveal-user-dir'),
  onMenu: (cb) => ipcRenderer.on('menu-command', (_e, cmd) => cb(cmd))
});
