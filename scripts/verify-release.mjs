import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { Script } from 'node:vm';

const root = new URL('../', import.meta.url);
const EXPECTED_ID = '6ba49b66-ace8-4db4-acbd-292b6dde4ced';
const EXPECTED_VERSION = '0.3.84';
const EXPECTED_SHA256 = 'f3cb7e0193141c749e8ae8015e47e2dbe0c2d05835ae27ccc59bc172e7d3dcae';
const EXPECTED_SIZE_BYTES = 617323;
const EXPECTED_IMPORT_URL = 'https://testingcf.jsdelivr.net/gh/jerinmiss620-web/Freesia-Communicator@main/core/current/Freesia-Messenger-ESM.js';
const EXPECTED_IMPORT = "import '" + EXPECTED_IMPORT_URL + "'";

async function readText(path) {
  return readFile(new URL(path, root), 'utf8');
}
function assert(condition, message) {
  if (!condition) throw new Error(message);
}

const sourcePath = 'core/v0.3.84/Freesia-Messenger.js';
const currentPath = 'core/current/Freesia-Messenger-ESM.js';
const packagePath = 'install/Freesia-Messenger-GitHub-ESM-Import-v0.3.84.json';
const previousPath = 'core/v0.3.82/Freesia-Messenger.js';
const manifestPath = 'core/v0.3.84/release.json';

const [source, current, previous, packageText, manifestText, contactsModule] = await Promise.all([
  readText(sourcePath),
  readText(currentPath),
  readText(previousPath),
  readText(packagePath),
  readText(manifestPath),
  readText('src/contacts-runtime.js'),
]);
const pkg = JSON.parse(packageText);
const manifest = JSON.parse(manifestText);

assert(source === current, 'core/current must exactly match the versioned release source');
assert(source.includes(contactsModule), 'Stable Core must inline the exact release-neutral Contacts module source');
assert(source.includes('if (!wanted.size)'), 'Stable Contacts extraction must accept a blank optional tag field');
assert(source.includes('完整正文预览'), 'Stable Contacts preview must label full-body mode');
assert(source.includes('不要替用户判断人物是否适合通讯'), 'Stable Contacts extraction must leave adoption eligibility to the user');
assert(source.includes('首轮未返回人物，正在复核模拟器人设和人物档案'), 'Stable Contacts extraction must retry an empty simulator scan');
assert(manifest.version === EXPECTED_VERSION, 'Release manifest version must match Core');
assert(manifest.channel === 'stable-esm-import', 'Release manifest must identify the Stable ESM-import channel');
assert(manifest.source_path === sourcePath, 'Release manifest source path must match');
assert(manifest.current_path === currentPath, 'Release manifest current alias path must match');
assert(manifest.source_commit === '62e1bdd40c114b7c3ac26fbcf38d76cecf444251', 'Release manifest must pin the immutable source commit');
assert(manifest.source_url === 'https://raw.githubusercontent.com/jerinmiss620-web/Freesia-Communicator/62e1bdd40c114b7c3ac26fbcf38d76cecf444251/core/v0.3.84/Freesia-Messenger.js', 'Release manifest must use the immutable raw source URL');
assert(manifest.sha256 === EXPECTED_SHA256, 'Release manifest SHA-256 must match');
assert(manifest.size_bytes === EXPECTED_SIZE_BYTES, 'Release manifest byte length must match');
assert(manifest.import_package_path === packagePath, 'Release manifest must point to the ESM import package');
assert(manifest.import_statement === EXPECTED_IMPORT, 'Release manifest must record the exact static import');
const sourceBytes = Buffer.from(source, 'utf8');
assert(sourceBytes.length === EXPECTED_SIZE_BYTES, 'Core UTF-8 byte length mismatch');
const actualSha256 = createHash('sha256').update(sourceBytes).digest('hex');
assert(actualSha256 === EXPECTED_SHA256, 'Core SHA-256 mismatch: expected=' + EXPECTED_SHA256 + ' actual=' + actualSha256);

assert(pkg.type === 'script', 'Tavern Helper package type must be script');
assert(pkg.id === EXPECTED_ID, 'Tavern Helper script ID must be preserved');
assert(pkg.enabled === true, 'Tavern Helper import entry must be enabled by default');
assert(pkg.name.includes('v' + EXPECTED_VERSION), 'Importer display name must match release version');
assert(pkg.info.includes('v' + EXPECTED_VERSION), 'Importer information must match release version');
assert(pkg.content === EXPECTED_IMPORT, 'Tavern Helper content must be exactly one static ES Module import statement');
assert(pkg.info.includes('GitHub 正式本体引入入口'), 'Importer information must identify the Stable GitHub Core');
assert(!pkg.content.includes('import('), 'Importer must not use a dynamic import wrapper');
assert(!pkg.content.includes('window.'), 'Importer must not contain a custom host/bootstrap wrapper');

const extensionStyleStart = source.indexOf('function buildExtensionStyle()');
const extensionStyleEnd = source.indexOf('\n  function destroy()', extensionStyleStart);
assert(extensionStyleStart >= 0 && extensionStyleEnd > extensionStyleStart, 'Extension style builder must remain identifiable');
const extensionStyle = source.slice(extensionStyleStart, extensionStyleEnd);
assert(source.includes('#${ROOT_ID} input[type="checkbox"] {'), 'Messenger-window checkboxes must retain internal Toggle styling');
assert(!extensionStyle.includes('input[type="checkbox"]'), 'Tavern extension foldout checkboxes must remain host-themed');

const apiVersion = source.match(/version:\s*'([^']+)'/)?.[1];
assert(apiVersion === EXPECTED_VERSION, 'Core API version must be ' + EXPECTED_VERSION);
assert(source.includes('通讯侠 v' + EXPECTED_VERSION + ' 已启动'), 'Core startup log must match release version');
assert(source.includes('const HOST_WIN = SCRIPT_WIN.parent;'), 'Core must use the direct parent Tavern host');
assert(source.includes('data-fm-ext-field="update-channel"'), 'Stable Core must expose the folded Stable / Test channel selector');
const refreshPositions = [...source.matchAll(/data-fm-action="api-model-refresh"/g)].map(match => match.index);
assert(refreshPositions.length === 2, 'Stable API and Model detail pages must each expose one model refresh action');
for (const position of refreshPositions) {
  const sectionStart = source.lastIndexOf('<section class="fm-ios-section">', position);
  assert(sectionStart >= 0 && !source.slice(sectionStart, position).includes('fm-ios-group fm-ios-action-group'), 'Model refresh action must not be wrapped in a second action-group frame');
  const buttonEnd = source.indexOf('</button>', position);
  assert(buttonEnd >= 0 && !source.slice(buttonEnd + 9, buttonEnd + 20).startsWith('</div>'), 'Model refresh action must not leave a redundant wrapper closing tag');
}
assert(source.includes("loader.setChannel(nextChannel)"), 'Channel selector must use the Remote Loader setChannel API');
assert(source.includes('await loader.checkRemote()'), 'Manual update must check the selected channel');
assert(source.includes('await loader.loadRemote()'), 'Manual update must install through Remote Loader safeguards');
assert(source.includes("const manualUpdateSupported = typeof updateLoader?.checkRemote === 'function'"), 'Manual update must remain available independently of channel-switch support');
assert(source.includes("setExtensionProperty(updateButton, 'disabled', !manualUpdateSupported || Boolean(updateInfo?.busy)"), 'Older Loaders must not have manual updates blocked merely because setChannel is unavailable');
assert(source.includes("setExtensionProperty(updateChannel, 'disabled', !channelSupported || Boolean(updateInfo?.busy)"), 'Channel selector must be disabled when the Loader cannot switch channels');
assert(source.includes("if (state.enabled || state.extensionUpdating) syncExtensionControls()"), 'Loader status changes must refresh the folded channel status');
assert(source.includes("HOST_WIN.removeEventListener('freesia-messenger-loader-state-change', state.loaderStateHandler)"), 'Loader state listener must be removed on Core destroy');
assert(source.includes('fm-keyboard-open'), 'Mobile keyboard state class must be present');
assert(source.includes('padding-bottom: var(--fm-safe-bottom)'), 'Mobile footer must use the keyboard-aware safe-area variable');
assert(!source.includes('max-width: min(520px, calc(100vw - 16px))'), 'Frame CSS max-width cap must be absent');
assert(!source.includes('max-width: none; max-height: none'), 'Redundant mobile max-width override must be absent');
assert(source.includes('const maxWidth = Math.min(520, bounds.width - 16);'), 'PC frame width must remain JS-clamped to 520px');
assert(source.includes("const MOBILE_WINDOW_SIZE_KEY = 'freesia_messenger_mobile_window_size_v1';"), 'Mobile window size preference must use its dedicated persistent key');
assert(source.includes("const compact = state.mobileWindowSize === '90';"), 'Mobile 90% size mode must remain available');
assert(source.includes('bounds.width * (compact ? 0.9 : 1)'), 'Mobile width must preserve full-screen / 90% sizing');
assert(source.includes('bounds.height * (compact ? 0.9 : 1)'), 'Mobile height must preserve full-screen / 90% sizing');
assert(source.includes("width: width + 'px'"), 'Mobile frame width must use the Visual Viewport width, scaled by the mobile size preference');
assert(source.includes('padding: 8px 15px 4px;'), 'Stable composer must use the approved 8px / 15px / 4px inset');
assert(source.includes('data-fm-ext-action="update"'), 'Stable Core must include the shared manual update control');
assert(source.includes("action === 'update'"), 'Stable Core must include the shared manual update handler');
assert(source.includes('messages-retry-dismiss') && source.includes('retryNoticeDismissed'), 'Retry notice must be dismissible and persist its state');
assert(source.includes('data-fm-action="messages-retry-dismiss"'), 'Retry notice must render a close button');
assert(source.includes("else if (action === 'messages-retry-dismiss') dismissMessageRetryNotice("), 'Retry close action must be handled');
assert(source.includes("message.retryNoticeDismissed = true;"), 'Retry close action must persist the dismissed state');
assert(source.includes('#${ROOT_ID} .fm-message-retry-dismiss svg { display: block; width: 14px; height: 14px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; pointer-events: none; }'), 'Retry close icon must have visible SVG stroke styling');
const internalStyleStart = source.indexOf('function buildStyle()');
const externalStyleStart = source.indexOf('function buildExtensionStyle()');
const destroyStart = source.indexOf('function destroy()', externalStyleStart);
const internalStyle = source.slice(internalStyleStart, externalStyleStart);
const externalStyle = source.slice(externalStyleStart, destroyStart);
assert(internalStyleStart >= 0 && externalStyleStart > internalStyleStart && destroyStart > externalStyleStart, 'Phone and extension styles must be separate functions');
assert(!internalStyle.includes('#${EXTENSION_ID}'), 'Phone Shadow DOM stylesheet must not target the Tavern extension panel');
assert(internalStyle.includes('#${ROOT_ID} input[type="checkbox"]'), 'Phone checkboxes must use the scoped custom switch');
assert(internalStyle.includes('#${ROOT_ID} input[type="radio"]'), 'Phone radio controls must retain their native appearance');
assert(!externalStyle.includes('input[type="checkbox"]'), 'Tavern extension foldout checkboxes must retain host-theme styling');
assert(!externalStyle.includes('#${EXTENSION_ID} input'), 'Extension styles must not target unrelated Tavern inputs');
const cssRule = (text, selector) => {
  const start = text.indexOf(selector);
  assert(start >= 0, 'Missing CSS selector: ' + selector);
  const open = start + selector.lastIndexOf('{');
  const end = text.indexOf('}', open + 1);
  assert(open > start && end > open, 'Unclosed CSS rule: ' + selector);
  return text.slice(start, end + 1);
};
assert(!internalStyle.includes('#${ROOT_ID} .fm-messages-view.fm-messages-conversation { background: linear-gradient(145deg,'), 'Conversation page must not reintroduce a separate inner gradient');
assert(internalStyle.includes('padding: 0 17px 0 25px;'), 'Desktop titlebar horizontal padding must retain the approved 25px / 17px spacing');
assert(internalStyle.includes('flex: 0 0 32px; align-items: center; gap: 10px; padding: 0 21px;'), 'Status bar height must remain 32px');
assert(internalStyle.includes('background: light-dark(rgb(255 255 255 / 86%), var(--fm-card));'), 'Char message bubble must retain the approved translucent white fill');
assert(internalStyle.includes('padding: env(safe-area-inset-top, 0px) 12px 0 20px;'), 'Mobile titlebar must retain the approved 20px left inset');
const streamRule = cssRule(internalStyle, '#${ROOT_ID} .fm-message-stream {');
assert(/background:\s*transparent/.test(streamRule), 'Scrollable message stream must remain transparent');
const checkboxRule = cssRule(internalStyle, '#${ROOT_ID} input[type="checkbox"] {');
assert(/width:\s*38px/.test(checkboxRule), 'Phone checkbox switch width must be 38px');
assert(/height:\s*22px/.test(checkboxRule), 'Phone checkbox switch height must be 22px');
assert(/background-position:\s*18px 50%/.test(cssRule(internalStyle, '#${ROOT_ID} input[type="checkbox"]:checked {')), 'Checked phone switch must move its thumb to the right');
assert(!externalStyle.includes('input[type="checkbox"]'), 'Tavern extension foldout checkboxes must remain host-themed');
assert(source.includes('HOST_DOC.head.appendChild(buildExtensionStyle())'), 'Only the extension stylesheet may be added to the host document head');
assert(!source.includes('HOST_DOC.head.appendChild(style)'), 'Phone stylesheet must never be added to the host document head');
assert(source.includes('host.appendChild(scopedStyle)'), 'Non-Shadow-DOM fallback must keep phone CSS inside its root host');
assert(!source.includes("state.extensionEntry && state.extensionEntry.getAttribute('data-fm-theme')"), 'Phone appearance mode must not be applied to the Tavern extension panel');
new Script(source, { filename: sourcePath });

function storageKeys(text) {
  const values = new Map();
  const pattern = /const\s+([A-Z0-9_]+_KEY)\s*=\s*'([^']+)'/g;
  for (const match of text.matchAll(pattern)) {
    if (match[1] !== 'LOADER_KEY') values.set(match[1], match[2]);
  }
  return values;
}
const before = storageKeys(previous);
const after = storageKeys(source);
assert(after.size >= before.size, 'Core storage key count must not shrink during release');
for (const [name, value] of before) {
  assert(after.get(name) === value, 'Core business storage key changed: ' + name);
}

console.log('Freesia Messenger GitHub ESM-import validation passed.');
console.log('Core:', EXPECTED_VERSION);
console.log('Importer ID:', EXPECTED_ID);
console.log('Importer is a single static ES Module import to the main branch.');
console.log('Current alias matches versioned release.');
console.log('Source SHA-256 and UTF-8 byte length match release manifest.');
console.log('Business storage keys preserved:', after.size);
