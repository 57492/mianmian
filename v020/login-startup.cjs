const fs = require('node:fs');
const path = require('node:path');

const APP_ID = 'local.mianmian.desktop.v020.test';
const ENTRY_NAME = APP_ID + '.login';
const MARKER = 'mianmian-installed.txt';
const LOGIN_ARGS = ['--mianmian-login-startup'];

function isInstalledWindowsApp(app, runtime = process) {
  if (runtime.platform !== 'win32' || !app.isPackaged ||
      runtime.env.PORTABLE_EXECUTABLE_DIR || runtime.env.PORTABLE_EXECUTABLE_FILE) return false;
  const directory = path.dirname(runtime.execPath);
  try {
    return path.resolve(app.getAppPath()).toLowerCase() ===
      path.join(directory, 'resources', 'app.asar').toLowerCase() &&
      fs.readFileSync(path.join(directory, MARKER), 'utf8').trim() === APP_ID &&
      fs.existsSync(path.join(directory, 'Uninstall ' + path.basename(runtime.execPath)));
  } catch { return false; }
}

function createLoginStartup(app, supported, execPath = process.execPath, name = ENTRY_NAME, args = LOGIN_ARGS) {
  const options = {path: execPath, args, name};
  function read() {
    if (!supported) return {supported: false, enabled: false, message: '仅 Windows 正式安装版可用'};
    try {
      // Windows openAtLogin only reads the AppUserModelID entry in some
      // Electron versions. Our explicitly named entry is in launchItems.
      const info = app.getLoginItemSettings({...options, path: '"' + execPath + '"'});
      const item = info.launchItems?.find(item => item.name === name && item.scope === 'user');
      const enabled = Boolean(item);
      const blocked = enabled && item.enabled === false;
      return {supported: true, enabled, message: blocked ? '已登记，但 Windows 已禁用此启动项，请在系统启动应用设置中检查' : ''};
    } catch { return {supported: true, enabled: false, error: true, message: '无法读取 Windows 登录启动配置'}; }
  }
  function set(enabled) {
    if (!supported) return read();
    try {
      // No startup write occurs until the user changes the checkbox.
      app.setLoginItemSettings({...options, openAtLogin: enabled === true});
      const state = read();
      if (state.error || state.enabled !== (enabled === true)) {
        return {...state, message: 'Windows 未保存开机启动设置，请稍后重试'};
      }
      return state;
    } catch { return {...read(), message: '无法更改 Windows 登录启动配置'}; }
  }
  return {read, set};
}

module.exports = {APP_ID, ENTRY_NAME, MARKER, LOGIN_ARGS, isInstalledWindowsApp, createLoginStartup};
