import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Script } from 'node:vm';
const manifest = JSON.parse(await readFile(new URL('../channels/test.json', import.meta.url), 'utf8'));
const source = await readFile(new URL('../' + manifest.release.source_path, import.meta.url), 'utf8');
new Script(source, { filename: 'Freesia-Messenger-' + manifest.latest_version + '.js' });
assert(source.includes('Freesia Messenger · 通讯侠 · v' + manifest.latest_version));
assert(source.includes('data-fm-ext-action="update"'), 'Extension panel must expose manual update action');
assert(source.includes('立即检查更新'), 'Manual update control must be visible and localized');
assert(source.includes('HOST_WIN.__FREESIA_MESSENGER_REMOTE_LOADER_V1__'), 'Manual update must use the existing Remote Loader');
assert(source.includes('await loader.checkRemote()'), 'Manual update must explicitly check the selected remote channel');
assert(source.includes('info?.updateAvailable'), 'Manual update must distinguish current version from a candidate update');
assert(source.includes('await loader.loadRemote()'), 'Manual update must load through Remote Loader safeguards');
assert(source.includes('info?.lastStatus?.message'), 'Manual update must surface actionable Loader status');
assert(source.includes('SHA-256') || source.includes('校验'), 'UI must explain verified update behavior');
assert(source.includes('Last Known Good') || source.includes('回滚'), 'UI must explain rollback protection');
assert(source.includes('远程更新组件未就绪'), 'Missing Loader must fail clearly instead of bypassing update chain');
assert.equal(manifest.release.version, manifest.latest_version);
const [major, minor, patch] = manifest.latest_version.split('.').map(Number);
const previousVersion = `${major}.${minor}.${patch - 1}`;
assert(manifest.adoptable_releases.some(x => x.version === previousVersion), 'Immediately previous Test release must remain adoptable');
assert.equal(manifest.release.size_bytes, Buffer.byteLength(source, 'utf8'));
assert(manifest.adoptable_releases.length <= 10, 'Remote Loader v0.1.9 accepts at most 10 adoptable releases');
const compareVersions = (a, b) => {
  const left = a.split('.').map(Number);
  const right = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) {
    if (left[i] !== right[i]) return left[i] - right[i];
  }
  return 0;
};
assert(
  manifest.adoptable_releases.every(item => compareVersions(item.version, manifest.latest_version) < 0),
  'Every adoptable release must be strictly older than the current remote version'
);
assert.equal(
  new Set(manifest.adoptable_releases.map(item => item.version)).size,
  manifest.adoptable_releases.length,
  'Adoptable release versions must be unique'
);
assert.equal(manifest.adoptable_releases.find(x => x.version === '0.3.41')?.size_bytes, 394757);
assert.equal(manifest.adoptable_releases.find(x => x.version === '0.3.41')?.sha256, 'e1aade3ad8c2380c91d0b82da01c687ef1a9fa8c0c2ab5f92a266551873aec7a');
assert(manifest.adoptable_releases.length <= 10, 'Remote Loader v0.1.9 accepts at most 10 adoptable releases');
assert(manifest.adoptable_releases.some(x => x.version === '0.3.42'), 'Current v0.3.42 installations must remain adoptable');
assert.equal(manifest.adoptable_releases.find(x => x.version === '0.3.42')?.size_bytes, 395411);
assert.equal(manifest.adoptable_releases.find(x => x.version === '0.3.42')?.sha256, '74cd7aadedc054dfe569075ca843df493ca71c55b61f510fcf0c77ba8daba366');
const stable = JSON.parse(await readFile(new URL('../latest.json', import.meta.url), 'utf8'));
assert.equal(stable.latest_version, '0.3.56', 'Stable must point to the latest formal release');
console.log('PASS: manual update UI, Remote Loader integration, Test manifest integrity and Stable isolation');
