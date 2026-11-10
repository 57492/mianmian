// Electron main-process test. Registers a unique TEMPORARY entry, then removes
// it in finally. Does not change the production entry or launch the desktop pet.
const {app} = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const assert = require('node:assert/strict');
const {spawn} = require('node:child_process');
const {createLoginStartup} = require('./login-startup.cjs');
const testDir = process.argv.find(arg => arg.startsWith('--test-data='))?.slice(12);
if (!testDir) throw Error('Pass --test-data=<independent test directory>');
app.setPath('userData', testDir);
const secondary = process.argv.includes('--second');
if (!app.requestSingleInstanceLock()) {
  fs.writeFileSync(path.join(testDir, 'second-blocked.txt'), 'blocked');
  app.exit(0);
} else if (secondary) {
  app.exit(2);
} else {
  app.whenReady().then(async () => {
    const name = 'Mianmian.Login.NativeCheck.' + Date.now();
    const args = [__filename, '--test-data=' + testDir];
    const login = createLoginStartup(app, true, process.execPath, name, args);
    const results = {platform: process.platform, electron: process.versions.electron, name, execPath: process.execPath};
    try {
      assert.equal(login.read().enabled, false);
      results.initial = login.read();
      results.enabled = login.set(true);
      results.rawEnabled = app.getLoginItemSettings({path: process.execPath, args});
      assert.equal(results.enabled.enabled, true);
      const info = app.getLoginItemSettings({path: process.execPath, args});
      results.registeredItems = info.launchItems?.filter(item => item.name === name);
      assert.equal(results.registeredItems?.length, 1);
      assert.equal(results.registeredItems[0].scope, 'user');
      assert.equal(results.registeredItems[0].enabled, true);
      results.disabled = login.set(false);
      assert.equal(results.disabled.enabled, false);
      const second = spawn(process.execPath, [__filename, '--test-data=' + testDir, '--second'], {windowsHide: true, env: {...process.env}});
      const code = await new Promise((resolve, reject) => {
        const timer = setTimeout(() => {second.kill(); reject(Error('Second-instance timeout'));}, 15000);
        second.on('error', reject);
        second.on('exit', code => {clearTimeout(timer); resolve(code);});
      });
      assert.equal(code, 0);
      assert.equal(fs.readFileSync(path.join(testDir, 'second-blocked.txt'), 'utf8'), 'blocked');
      results.secondInstanceBlocked = true;
      results.passed = true;
    } catch (error) { results.error = error.stack; }
    finally {
      login.set(false);
      results.cleanup = login.read();
      results.cleanupEntryPresent = app.getLoginItemSettings({path: process.execPath, args}).launchItems?.some(item => item.name === name) || false;
      fs.writeFileSync(path.join(testDir, 'result.json'), JSON.stringify(results, null, 2));
      app.exit(results.passed && !results.cleanupEntryPresent ? 0 : 1);
    }
  });
}
