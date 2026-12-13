import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Script } from 'node:vm';

const readJson = async path => JSON.parse(await readFile(new URL(path, import.meta.url), 'utf8'));
const readSource = async path => readFile(new URL(path, import.meta.url), 'utf8');
const stable = await readJson('../latest.json');
const test = await readJson('../channels/test.json');
const stableSource = await readSource('../' + stable.release.source_path);
const testSource = await readSource('../' + test.release.source_path);

new Script(stableSource, { filename: stable.release.source_path });
new Script(testSource, { filename: test.release.source_path });

for (const [label, source, manifest] of [['Stable', stableSource, stable], ['Test', testSource, test]]) {
  assert.equal(manifest.release.version, manifest.latest_version, label + ' release version must match its manifest');
  assert(source.includes('Freesia Messenger · 通讯侠 · v' + manifest.latest_version), label + ' source version must match its manifest');
  assert(source.includes('data-fm-ext-field="update-channel"'), label + ' must expose the folded update-channel selector');
  const extensionStyleStart = source.indexOf('function buildExtensionStyle()');
  const extensionStyleEnd = source.indexOf('\n  function destroy()', extensionStyleStart);
  assert(extensionStyleStart >= 0 && extensionStyleEnd > extensionStyleStart, label + ' extension style builder must be identifiable');
  const extensionStyle = source.slice(extensionStyleStart, extensionStyleEnd);
  assert(source.includes('#${ROOT_ID} input[type="checkbox"] {'), label + ' Messenger-window checkboxes must retain Toggle styling');
  assert(!extensionStyle.includes('input[type="checkbox"]'), label + ' Tavern extension foldout checkboxes must remain host-themed');
  const refreshPositions = [...source.matchAll(/data-fm-action="api-model-refresh"/g)].map(match => match.index);
  assert.equal(refreshPositions.length, 2, label + ' API and Model detail pages must each expose one model refresh action');
  for (const position of refreshPositions) {
    const sectionStart = source.lastIndexOf('<section class="fm-ios-section">', position);
    assert(sectionStart >= 0 && !source.slice(sectionStart, position).includes('fm-ios-group fm-ios-action-group'), label + ' model refresh action must not be nested in a second frame');
    const buttonEnd = source.indexOf('</button>', position);
    assert(buttonEnd >= 0 && !source.slice(buttonEnd + 9, buttonEnd + 20).startsWith('</div>'), label + ' model refresh action must not retain a redundant closing wrapper');
  }
  assert(source.includes('Stable · 正式版') && source.includes('Test · 测试版'), label + ' selector must expose both channels');
  assert(source.includes("loader.setChannel(nextChannel)"), label + ' selector must use Remote Loader setChannel');
  assert(source.includes('await loader.checkRemote()'), label + ' must check the selected channel');
  assert(source.includes('await loader.loadRemote()'), label + ' must install through the verified Loader');
  assert(source.includes('data-fm-ext-action="update"'), label + ' must expose manual update');
  assert(source.includes('已校验版本'), label + ' must describe verified-version installation');
  assert(source.includes('state.loaderStateHandler = syncExtensionControls'), label + ' must refresh channel status on Loader events');
  assert(source.includes("HOST_WIN.removeEventListener('freesia-messenger-loader-state-change', state.loaderStateHandler)"), label + ' must clean up the Loader event listener');
  assert(source.includes("const manualUpdateSupported = typeof updateLoader?.checkRemote === 'function'"), label + ' must separate manual update support from channel switching');
  assert(source.includes('updateButton.disabled = !manualUpdateSupported || Boolean(updateInfo?.busy)'), label + ' must keep manual update available on older Loaders');
  assert(source.includes('updateChannel.disabled = !channelSupported || Boolean(updateInfo?.busy)'), label + ' must disable unsupported channel selection');
  const actualSha256 = (await import('node:crypto')).createHash('sha256').update(source, 'utf8').digest('hex');
  assert.equal(manifest.release.size_bytes, Buffer.byteLength(source, 'utf8'), label + ' release byte length must match source');
  assert.equal(manifest.release.sha256, actualSha256, label + ' release SHA-256 must match source');
}

assert.equal(stable.latest_version, '0.3.78', 'Stable must point to the latest formal release');
assert.equal(test.latest_version, '0.3.79', 'Test must point to the latest Test release');
assert(test.latest_version.localeCompare(stable.latest_version, undefined, { numeric: true }) > 0, 'Test must remain ahead of Stable');
assert(test.adoptable_releases.length <= 10, 'Remote Loader v0.1.9 accepts at most 10 adoptable releases');
assert(test.adoptable_releases.some(x => x.version === '0.3.78'), 'Previous Stable v0.3.78 must remain adoptable from Test');
assert(test.adoptable_releases.some(x => x.version === '0.3.79'), 'Previous Test v0.3.79 must remain adoptable');
assert(test.adoptable_releases.some(x => x.version === '0.3.80'), 'Previous Stable v0.3.80 must remain adoptable');
assert(test.adoptable_releases.some(x => x.version === '0.3.70'), 'Previous Stable v0.3.70 must remain adoptable from Test');
assert(test.adoptable_releases.some(x => x.version === '0.3.62'), 'Previous Stable v0.3.62 must remain adoptable from Test');
assert(test.adoptable_releases.some(x => x.version === '0.3.77'), 'Previous Test v0.3.77 must remain adoptable');
assert(test.adoptable_releases.some(x => x.version === '0.3.75'), 'Previous Test v0.3.75 must remain adoptable');
assert(test.adoptable_releases.some(x => x.version === '0.3.74'), 'Previous Test v0.3.74 must remain adoptable');
assert(!test.adoptable_releases.some(x => x.version === '0.3.71'), 'Oldest unpinned Test v0.3.71 must be dropped to retain the ten-release cap');
assert(test.adoptable_releases.some(x => x.version === '0.3.76'), 'Previous Test v0.3.76 must remain adoptable');
assert(test.adoptable_releases.some(x => x.version === '0.3.52'), 'Current TT v0.3.52 installations must remain adoptable');
assert(test.adoptable_releases.some(x => x.version === '0.3.41'), 'Legacy v0.3.41 installations must remain adoptable');
assert(test.adoptable_releases.some(x => x.version === '0.3.42'), 'Legacy v0.3.42 installations must remain adoptable');
assert.equal(new Set(test.adoptable_releases.map(x => x.version)).size, test.adoptable_releases.length, 'Adoptable release versions must be unique');

const compareVersions = (a, b) => {
  const left = a.split('.').map(Number);
  const right = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) if (left[i] !== right[i]) return left[i] - right[i];
  return 0;
};
assert(test.adoptable_releases.every(item => compareVersions(item.version, test.latest_version) < 0), 'Every adoptable release must be older than Test latest');

console.log('PASS: Stable / Test channel selector, manual updates, old-Loader fallback, release integrity and TT v0.3.52 adoption');
