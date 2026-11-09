const { app, BrowserWindow, Menu } = require('electron');
const path = require('path');
app.setPath('userData', path.join(app.getPath('appData'), 'mianmian-desktop-v020-test'));
let win;
app.whenReady().then(() => {
  win = new BrowserWindow({ width: 160, height: 173, transparent: true, frame: false,
    alwaysOnTop: true, resizable: false, skipTaskbar: false, backgroundColor: '#00000000',
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true,
      nodeIntegration: false, sandbox: true, backgroundThrottling: false } });
  win.setMenuBarVisibility(false);
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', e => e.preventDefault());
  win.loadFile(path.join(__dirname, 'index.html'));
  const showMenu = () => Menu.buildFromTemplate([
    { label: '待机', click: () => win.webContents.send('row', 0) },
    { label: '向右行走', click: () => win.webContents.send('row', 1) },
    { label: '向左行走', click: () => win.webContents.send('row', 2) },
    { type: 'separator' }, { label: '退出', click: () => app.quit() }
  ]).popup({ window: win });
  win.on('system-context-menu', event => { event.preventDefault(); showMenu(); });
});
app.on('window-all-closed', () => app.quit());
