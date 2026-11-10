// Build verification only; never launches/installs the app or changes settings.
const fs = require('node:fs'), path = require('node:path');
const assert = require('node:assert/strict'), crypto = require('node:crypto');
const root = path.resolve(__dirname, '..');
const pkg = require('../package.json'), lock = require('../package-lock.json');
const sha = data => crypto.createHash('sha256').update(data).digest('hex');
assert.equal(pkg.version, '0.2.2');
assert.equal(lock.version, pkg.version);
assert.equal(pkg.build.appId, 'local.mianmian.desktop.v020.test');
assert.equal(pkg.build.executableName, 'Mianmian');
assert.equal(pkg.build.asar, true);
assert.notEqual(pkg.build.disableAsarIntegrity, true);
assert.notEqual(pkg.build.win.signAndEditExecutable, false);
assert.equal(pkg.build.nsis.include, 'build/installer.nsh');
assert.equal(pkg.build.nsis.perMachine, false);
assert.equal(pkg.build.nsis.allowElevation, false);
assert.equal(pkg.devDependencies.electron, '44.9.1');
assert.equal(pkg.devDependencies['electron-builder'], '26.15.3');
for (const file of [...pkg.build.files, pkg.build.win.icon, pkg.build.nsis.include]) {
  assert(fs.existsSync(path.join(root, file)), `Missing build input: ${file}`);
}
if (process.argv.includes('--config-only')) { console.log('PASS formal build configuration and inputs'); process.exit(0); }
async function verify() {
  const output = path.resolve(process.argv[2] || path.join(root, 'release-actions'));
  const exe = path.join(output, 'win-unpacked/Mianmian.exe');
  const archive = path.join(output, 'win-unpacked/resources/app.asar');
  const installer = path.join(output, 'Mianmian-Setup-0.2.2-x64.exe');
  const resedit = require('resedit'), asar = require('@electron/asar');
  const extract = file => asar.extractFile(archive, file.split('/').join(path.sep));
  const resources = resedit.NtExecutableResource.from(resedit.NtExecutable.from(fs.readFileSync(exe)));
  const versions = resedit.Resource.VersionInfo.fromEntries(resources.entries);
  assert.equal(versions.length, 1);
  const strings = versions[0].getStringValues(versions[0].getAllLanguagesForStringValues()[0]);
  assert.equal(strings.ProductName, '绵绵');
  assert.equal(strings.FileVersion, '0.2.2');
  assert.match(strings.ProductVersion, /^0\.2\.2(?:\.0)?$/);
  const groups = resedit.Resource.IconGroupEntry.fromEntries(resources.entries);
  assert(groups.length > 0, 'Missing icon group');
  const iconHash = i => sha(Buffer.from(i.isRaw() ? i.bin : i.generate()));
  const sourceIcons = resedit.Data.IconFile.from(fs.readFileSync(path.join(root, pkg.build.win.icon))).icons.map(i => iconHash(i.data)).sort();
  const actualIcons = groups[0].getIconItemsFromEntries(resources.entries).map(iconHash).sort();
  assert.deepEqual(actualIcons, sourceIcons, 'EXE icons differ from approved ICO');
  const entries = resources.entries.filter(e => String(e.type).toUpperCase() === 'INTEGRITY' && String(e.id).toUpperCase() === 'ELECTRONASAR');
  assert.equal(entries.length, 1);
  const integrity = JSON.parse(Buffer.from(entries[0].bin).toString());
  const {readAsarHeader} = require('app-builder-lib/out/asar/asar');
  const headerHash = sha((await readAsarHeader(archive)).header);
  const record = integrity.find(i => i.file.replaceAll('\\', '/').toLowerCase() === 'resources/app.asar');
  assert(record && record.alg === 'SHA256' && record.value === headerHash, 'Invalid embedded ASAR header hash');
  const embedded = JSON.parse(extract('package.json'));
  assert.equal(embedded.version, pkg.version);
  assert.equal(embedded.name, pkg.name);
  const payload = {};
  for (const file of pkg.build.files.filter(f => f !== 'package.json')) {
    const data = extract(file);
    assert.equal(sha(data), sha(fs.readFileSync(path.join(root, file))), `Payload differs: ${file}`);
    payload[file] = sha(data);
  }
  const metadata = file => ({name: path.basename(file), bytes: fs.statSync(file).size, sha256: sha(fs.readFileSync(file))});
  const result = {sourceCommit: process.env.GITHUB_SHA || null, runnerOS: process.env.RUNNER_OS || process.platform,
    version: pkg.version, appId: pkg.build.appId, versions: strings, iconMatches: true,
    asarIntegrityResourceMatchesHeader: true, integrity, payloadMatchesSource: true, payload,
    installer: metadata(installer), appAsar: metadata(archive), executable: metadata(exe),
    installationTested: false, note: 'Resource/header verification is not a runtime fuse or installation test.'};
  fs.writeFileSync(path.join(output, 'verification.json'), JSON.stringify(result, null, 2));
  fs.writeFileSync(path.join(output, 'SHA256SUMS.txt'), `${result.installer.sha256}  ${result.installer.name}\n`);
  console.log(JSON.stringify(result, null, 2));
}
verify().catch(e => { console.error(e); process.exitCode = 1; });
