// Run with Node. No Windows startup settings are changed by this test.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');
const {APP_ID, ENTRY_NAME, MARKER, LOGIN_ARGS, isInstalledWindowsApp, createLoginStartup} = require('./login-startup.cjs');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mianmian-login-gate-'));
try {
  const runtime = {platform: 'win32', execPath: path.join(dir, 'Mianmian.exe'), env: {}};
  const app = {isPackaged: true, getAppPath: () => path.join(dir, 'resources', 'app.asar')};
  assert.equal(isInstalledWindowsApp(app, runtime), false);
  fs.writeFileSync(path.join(dir, MARKER), APP_ID);
  fs.writeFileSync(path.join(dir, 'Uninstall Mianmian.exe'), '');
  assert.equal(isInstalledWindowsApp(app, runtime), true);
  assert.equal(isInstalledWindowsApp({...app, isPackaged: false}, runtime), false);
  assert.equal(isInstalledWindowsApp(app, {...runtime, platform: 'linux'}), false);
  assert.equal(isInstalledWindowsApp(app, {...runtime, env: {PORTABLE_EXECUTABLE_DIR: dir}}), false);
  fs.writeFileSync(path.join(dir, MARKER), 'local.mianmian.desktop.v021.nsis.isolation');
  assert.equal(isInstalledWindowsApp(app, runtime), false);
  let value = false, writes = 0;
  const api = {
    getLoginItemSettings(options) {
      assert.deepEqual(options, {path: '"' + runtime.execPath + '"', name: ENTRY_NAME, args: LOGIN_ARGS});
      return {openAtLogin: value, executableWillLaunchAtLogin: value,
        launchItems: value ? [{name: ENTRY_NAME, scope: 'user', enabled: true}] : []};
    },
    setLoginItemSettings(options) { writes++; value = options.openAtLogin; },
  };
  const disabled = createLoginStartup(api, false, runtime.execPath);
  assert.equal(disabled.set(true).enabled, false);
  assert.equal(writes, 0, 'Development / Portable must not touch login settings');
  const login = createLoginStartup(api, true, runtime.execPath);
  assert.equal(login.read().enabled, false);
  assert.equal(writes, 0, 'Reading defaults must not register a startup item');
  assert.equal(login.set(true).enabled, true);
  assert.equal(login.read().enabled, true);
  assert.equal(login.set(false).enabled, false);
  assert.equal(writes, 2);
  const denied = createLoginStartup({...api, setLoginItemSettings() {throw Error('Denied');}}, true, runtime.execPath);
  assert.match(denied.set(true).message, /无法更改/);
  const blocked = createLoginStartup({...api, getLoginItemSettings() {
    return {launchItems: [{name: ENTRY_NAME, scope: 'user', enabled: false}]};
  }}, true, runtime.execPath);
  assert.equal(blocked.read().enabled, true);
  assert.match(blocked.read().message, /Windows 已禁用/);
  const elements = {};
  for (const id of ['visible', 'size', 'mode', 'gaze', 'sizeLabel', 'loginStartup', 'loginStatus', 'state', 'wave', 'developerState']) {
    elements[id] = {events: {}, addEventListener(event, handler) {this.events[event] = handler;}};
  }
  let onSettings;
  const sent = [];
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, 'settings.js'), 'utf8'), {
    document: {getElementById: id => elements[id]},
    window: {pet: {onSettings: cb => {onSettings = cb;}, control: (...args) => sent.push(args)}},
  });
  const current = {width: 160, mode: 'idle', visible: true, gaze: true};
  onSettings({...current, loginStartup: disabled.read()});
  assert.equal(elements.loginStartup.disabled, true);
  onSettings({...current, loginStartup: login.read()});
  assert.equal(elements.loginStartup.disabled, false);
  assert.equal(elements.loginStartup.checked, false);
  assert.equal(sent.length, 0, 'Rendering settings must not register startup');
  elements.loginStartup.checked = true;
  elements.loginStartup.events.change();
  assert.deepEqual(sent[0], ['loginStartup', true]);
  assert.equal(elements.loginStartup.disabled, true, 'Prevent repeated clicks until main-process response');
  onSettings({...current, loginStartup: {supported: true, enabled: true, message: ''}});
  assert.equal(elements.loginStartup.disabled, false);
  assert.equal(elements.loginStartup.checked, true);
  console.log('PASS: installed identity gate, dev/Portable/isolation blocked, default off, on/off/read-back, write failure');
  console.log('PASS: Windows-disabled feedback, settings checkbox IPC / system-state read-back');
} finally {
  // Only known files created by this test are removed.
  for (const file of [MARKER, 'Uninstall Mianmian.exe']) {
    try { fs.unlinkSync(path.join(dir, file)); } catch {}
  }
  fs.rmdirSync(dir);
}
