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
  const updateStart = source.indexOf("} else if (action === 'update')");
  const updateEnd = source.indexOf("} else if (action === 'api')", updateStart);
  const updateBlock = source.slice(updateStart, updateEnd);
  assert(updateStart >= 0 && updateEnd > updateStart, label + ' manual update handler must be identifiable');
  assert(!updateBlock.includes('extensionNotice('), label + ' manual update must not toast progress, no-update or cancellation');
  assert(updateBlock.includes('No update, cancellation, and intermediate checks are intentionally silent.'), label + ' manual update must document silent no-update behavior');
  const channelStart = source.indexOf("else if (key === 'update-channel') {");
  const channelEnd = source.indexOf("else if (key === 'notify')", channelStart);
  const channelBlock = source.slice(channelStart, channelEnd);
  assert(channelStart >= 0 && channelEnd > channelStart, label + ' channel handler must be identifiable');
  assert(!channelBlock.includes('extensionNotice('), label + ' channel checks must not toast when no update is available');
  assert(channelBlock.includes('extensionErrorNotice('), label + ' channel errors must remain visible');
  assert(source.includes('function notifySuccessfulVersionUpdate()'), label + ' must track successful Core version transitions');
  assert(source.includes('notifySuccessfulVersionUpdate();'), label + ' must notify only after Core startup');
  assert(source.includes('SUCCESSFUL_CORE_VERSION_KEY'), label + ' must persist the last successfully started version');
  assert(source.includes('hasLegacyInstall'), label + ' must detect existing installations before first silent-update migration');
  assert(source.includes('通讯侠已更新至 v'), label + ' must show a success notice on actual ESM upgrades');
  assert(source.includes('if (loaderInstalling) return;'), label + ' must avoid duplicate Loader success notices');
  assert(source.includes('checkRemote is diagnostic-only; loadRemote retains the existing confirmation and rollback gates.'), label + ' must retain confirmation and rollback gates');
  assert((source.includes('state.loaderStateHandler = syncExtensionControls') || source.includes('if (state.enabled || state.extensionUpdating) syncExtensionControls()')), label + ' must refresh channel status on Loader events');
  assert(source.includes("HOST_WIN.removeEventListener('freesia-messenger-loader-state-change', state.loaderStateHandler)"), label + ' must clean up the Loader event listener');
  assert(source.includes("const manualUpdateSupported = typeof updateLoader?.checkRemote === 'function'"), label + ' must separate manual update support from channel switching');
  assert((source.includes('updateButton.disabled = !manualUpdateSupported || Boolean(updateInfo?.busy)') || source.includes("setExtensionProperty(updateButton, 'disabled', !manualUpdateSupported || Boolean(updateInfo?.busy)")), label + ' must keep manual update available on older Loaders');
  assert((source.includes('updateChannel.disabled = !channelSupported || Boolean(updateInfo?.busy)') || source.includes("setExtensionProperty(updateChannel, 'disabled', !channelSupported || Boolean(updateInfo?.busy)")), label + ' must disable unsupported channel selection');
  const actualSha256 = (await import('node:crypto')).createHash('sha256').update(source, 'utf8').digest('hex');
  assert.equal(manifest.release.size_bytes, Buffer.byteLength(source, 'utf8'), label + ' release byte length must match source');
  assert.equal(manifest.release.sha256, actualSha256, label + ' release SHA-256 must match source');
}

assert.equal(stable.latest_version, '0.3.82', 'Stable must point to the latest formal release');
assert.equal(test.latest_version, '0.3.81', 'Test must point to the latest Test release');
assert(stable.latest_version.localeCompare(test.latest_version, undefined, { numeric: true }) > 0, 'This Stable-only hotfix must not promote or rewrite Test');
assert.equal(test.adoptable_releases.length, 10, 'Remote Loader v0.1.9 must retain exactly 10 selected adoptable releases');
assert(test.adoptable_releases.some(x => x.version === '0.3.78'), 'Previous Stable v0.3.78 must remain adoptable from Test');
assert(test.adoptable_releases.some(x => x.version === '0.3.79'), 'Previous Test v0.3.79 must remain adoptable');
assert(test.adoptable_releases.some(x => x.version === '0.3.80'), 'Previous Stable v0.3.80 must remain adoptable');
assert(test.adoptable_releases.some(x => x.version === '0.3.70'), 'Previous Stable v0.3.70 must remain adoptable from Test');
assert(test.adoptable_releases.some(x => x.version === '0.3.62'), 'Previous Stable v0.3.62 must remain adoptable from Test');
assert(test.adoptable_releases.some(x => x.version === '0.3.77'), 'Previous Test v0.3.77 must remain adoptable');
assert(!test.adoptable_releases.some(x => x.version === '0.3.75'), 'Old unpinned Test v0.3.75 must be dropped to retain the ten-release cap');
assert(!test.adoptable_releases.some(x => x.version === '0.3.74'), 'Old unpinned Test v0.3.74 must remain outside the ten-release cap');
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

const bootstrapSource = await readSource('../bootstrap/Freesia-Communicator-Permanent-Bootstrap-1.0.9.js');
const bootstrapPackage = await readJson('../install/Freesia-Messenger-Permanent-Bootstrap-1.0.9.json');
const previousBootstrapPackage = await readJson('../install/Freesia-Messenger-Permanent-Bootstrap-1.0.8.json');
new Script(bootstrapSource, { filename: 'bootstrap/Freesia-Communicator-Permanent-Bootstrap-1.0.9.js' });
assert(bootstrapSource.includes("const VERSION = '1.0.9'"), 'Bootstrap must report version 1.0.9');
assert(!bootstrapSource.includes('showRetryProgress('), 'Bootstrap startup and retry progress must not create a popup');
assert(bootstrapSource.includes('showStartupFailure('), 'Terminal startup failures must retain their diagnostic dialog');
assert(bootstrapSource.includes('suppressLegacyStartupToasts()'), 'Legacy internal startup toasts must remain suppressed');
assert.equal(bootstrapPackage.id, previousBootstrapPackage.id, 'Bootstrap 1.0.9 must preserve the permanent script ID');
assert.equal(bootstrapPackage.content, bootstrapSource, 'Bootstrap install package must exactly match its source');
assert(bootstrapPackage.info.includes('无更新时不弹窗'), 'Bootstrap install information must document silent no-update behavior');

console.log('PASS: Stable / Test silent updates, success-only notifications, Bootstrap startup silence, channel integrity and rollback compatibility');
