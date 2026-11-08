const fs = require('node:fs');
const path = require('node:path');
const asar = require('@electron/asar');
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const crypto = require('node:crypto');
const project = require('../package.json');
const productName = project.build.productName;
function packagePaths(platform = process.platform, arch = process.arch) {
  if (platform === 'darwin') {
    const bundle = path.resolve(`release/mac${arch === 'arm64' ? '-arm64' : ''}/${productName}.app`);
    return {bundle, archive: path.join(bundle, 'Contents/Resources/app.asar'), executable: path.join(bundle, `Contents/MacOS/${productName}`)};
  }
  if (platform === 'win32') {
    return {archive: path.resolve('release/win-unpacked/resources/app.asar'), executable: path.resolve(`release/win-unpacked/${productName}.exe`)};
  }
  throw new Error(`Unsupported platform: ${platform}`);
}
function verify(platform, arch) {
  const paths = packagePaths(platform, arch);
  assert.ok(fs.existsSync(paths.executable), 'Packaged executable is missing');
  const metadata = JSON.parse(asar.extractFile(paths.archive, 'package.json'));
  assert.equal(metadata.version, require('../package.json').version);
  assert.equal(metadata.license, 'Apache-2.0');
  for (const file of fs.readdirSync('app', {recursive: true}).filter(f => fs.statSync(path.join('app', f)).isFile())) {
    assert.ok(fs.readFileSync(path.join('app', file)).equals(asar.extractFile(paths.archive, path.join('app', file))), `Outdated packaged file: ${file}`);
  }
  for (const file of ['LICENSE', 'NOTICE', 'ASSET-RIGHTS.md']) assert.ok(fs.readFileSync(file).equals(asar.extractFile(paths.archive, file)), `Missing ${file}`);
  const entries = asar.listPackage(paths.archive);
  assert.ok(!entries.some(file => /(?:^|[\\/])action-candidates(?:[\\/]|$)/.test(file)), 'Candidate actions must not be bundled');
  const pet = JSON.parse(asar.extractFile(paths.archive, path.join('assets', 'pets', 'xingxun', 'pet.json')));
  assert.equal(pet.id, 'xingxun');
  assert.equal(pet.displayName, '绵绵');
  assert.equal(pet.spriteVersionNumber, 2);
  const spriteHash = crypto.createHash('sha256').update(asar.extractFile(paths.archive, path.join('assets', 'pets', 'xingxun', 'spritesheet.webp'))).digest('hex');
  assert.equal(spriteHash, '4e3081930637b04a48a6051d079f3feffa8f324e24bc5a6e8b8958e47f06dc4d', 'Packaged sprite must match the protected original');
  const native = entries.find(file => file.includes(`sharp-${platform}-${arch}`) && file.endsWith('.node'));
  assert.ok(native && fs.existsSync(`${paths.archive}.unpacked${native}`), 'Correct native image library must be unpacked');
  const helper = path.join(`${paths.archive}.unpacked`, 'app/native', `fullscreen-${platform}-${arch}${platform === 'win32' ? '.exe' : ''}`);
  assert.ok(fs.existsSync(helper), 'Fullscreen helper must be unpacked');
  assert.ok(['0','-1'].includes(execFileSync(helper, {input:'0 0 0 1 1\n', encoding:'utf8'}).trim()), 'Fullscreen helper must run on the target architecture');
  if (platform === 'darwin') {
    const identifier = execFileSync('plutil', ['-extract', 'CFBundleIdentifier', 'raw', '-o', '-', path.join(paths.bundle, 'Contents/Info.plist')], {encoding: 'utf8'}).trim();
    assert.equal(identifier, project.build.mac.appId || project.build.appId);
  }
  console.log(`Verified ${platform}/${arch} v${metadata.version}: source, license, native library, and package identity.`);
  return paths;
}
if (require.main === module) verify(process.argv[2] || process.platform, process.argv[3] || process.arch);
module.exports = {packagePaths, verify};
