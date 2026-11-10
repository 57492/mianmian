const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('pet', {
  onRow: callback => ipcRenderer.on('row', (_event, row) => callback(row)),
  onOneShot: callback => ipcRenderer.on('wave-once', (_event, id) => callback(id)),
  onGaze: callback => ipcRenderer.on('gaze', (_event, direction) => callback(direction)),
  onSize: callback => ipcRenderer.on('size', (_event, size) => callback(size)),
  onSettings: callback => ipcRenderer.on('settings', (_event, settings) => callback(settings)),
  control: (action, value) => ipcRenderer.send('control', action, value)
});
