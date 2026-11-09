const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('pet', { onRow: callback => ipcRenderer.on('row', (_event, row) => callback(row)) });
