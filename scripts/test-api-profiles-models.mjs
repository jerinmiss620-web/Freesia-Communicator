import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { Script } from 'node:vm';

const manifest = JSON.parse(await readFile(new URL('../channels/test.json', import.meta.url), 'utf8'));
const release = JSON.parse(await readFile(new URL('../core/v0.3.73/release.json', import.meta.url), 'utf8'));
const source = await readFile(new URL('../core/v0.3.73/Freesia-Messenger.js', import.meta.url), 'utf8');
const stable = JSON.parse(await readFile(new URL('../latest.json', import.meta.url), 'utf8'));

assert.equal(manifest.latest_version, '0.3.73');
assert.equal(manifest.release.version, '0.3.73');
assert.equal(release.version, '0.3.73');
assert.equal(release.source_path, 'core/v0.3.73/Freesia-Messenger.js');
assert.equal(manifest.release.source_commit, release.source_commit);
assert.equal(manifest.release.sha256, release.sha256);
assert.equal(manifest.release.size_bytes, release.size_bytes);
assert.equal(release.sha256, createHash('sha256').update(source, 'utf8').digest('hex'));
assert.equal(release.size_bytes, Buffer.byteLength(source, 'utf8'));
assert.equal(stable.latest_version, '0.3.70', 'Stable pointer must remain unchanged');
assert(manifest.adoptable_releases.length <= 10, 'Test rollback list must stay within ten releases');
assert(manifest.adoptable_releases.some(item => item.version === '0.3.72'), 'Previous Test v0.3.72 must remain adoptable');
assert(!manifest.adoptable_releases.some(item => item.version === '0.3.66'), 'Oldest Test snapshot should be dropped to retain the ten-release cap');

new Script(source, { filename: release.source_path });

function section(start, end) {
  const i = source.indexOf(start);
  const j = source.indexOf(end, i + start.length);
  assert(i >= 0 && j > i, 'Missing source section: ' + start);
  return source.slice(i, j);
}

assert.match(source, /API_SOURCE_KEY/);
assert.match(source, /API_MODEL_SOURCE_KEY/);
assert.match(source, /API_CUSTOM_CONFIGS_KEY/);
assert.match(source, /function getMessengerCurrentApiModelInfo/);
assert.match(source, /model_custom_select/);
assert.match(source, /model_openai_select/);
assert.match(source, /generic_model_select/);
assert.match(source, /data-fm-api-source/);
assert.match(source, /data-fm-api-model/);
assert.match(source, /data-fm-api-custom-field="apiKey"/);
assert.match(source, /type="password"/);

const persistence = section('function persistMessengerApiSettings()', 'function getMessengerApiSourceKey()');
assert.match(persistence, /secretId/);
assert.doesNotMatch(persistence, /apiKey/, 'API key text must not be persisted to localStorage');
assert.doesNotMatch(persistence, /api_key_custom/, 'Secret Vault key material must not be copied into local settings');

const secretWrite = section('async function writeMessengerCustomApiSecret(', 'async function deleteMessengerCustomApiSecret(');
assert.match(secretWrite, /api_key_custom/);
assert.match(secretWrite, /\/api\/secrets\/read/);
assert.match(secretWrite, /\/api\/secrets\/write/);
assert.match(secretWrite, /\/api\/secrets\/rotate/);
assert.match(secretWrite, /preserveId/, "The Tavern's active custom key must be restored");

const secretDelete = section('async function deleteMessengerCustomApiSecret(', 'function getMessengerApiStatusRequest(');
assert.match(secretDelete, /active/);
assert.match(secretDelete, /\/api\/secrets\/delete/);

const statusRequest = section('function getMessengerApiStatusRequest(', 'async function refreshMessengerApiModels(');
assert.match(statusRequest, /chat-completions\/status/);
assert.match(statusRequest, /text-completions\/status/);
assert.match(statusRequest, /secret_id/);
assert.match(statusRequest, /custom_url/);

const customSave = section('async function saveMessengerCustomApiConfig(', 'async function deleteMessengerCustomApiConfig(');
assert.match(customSave, /writeMessengerCustomApiSecret/);
assert.match(customSave, /new URL/);
assert.match(customSave, /apiKey \|\| !secretId/, 'Keyless custom APIs need an explicit empty secret ID');
assert.match(customSave, /secretId = savedSecret\.id/);

const generation = section('const selectedProfileInfo = getSelectedMessengerApiProfile(context);', "if (typeof result === 'string') result = result.trim();");
assert.match(generation, /context\.generateRaw\(rawOptions\)/, 'Default path must keep following Tavern API');
assert.match(generation, /ConnectionManagerRequestService|selectedProfileInfo\.service\.sendRequest/);
assert.match(generation, /profileModelOverride \? \{ model: profileModelOverride \} : \{\}/);
assert.match(generation, /ChatCompletionService\.processRequest/);
assert.match(generation, /TextCompletionService\.processRequest/);
assert.match(generation, /secret_id: selectedCustomApi\.secretId/);
assert.doesNotMatch(generation, /context\.mainApi\s*=(?!=)/, 'Selecting a Messenger model must not mutate Tavern API state');

console.log('PASS: active API model catalog, saved Connection Profiles, Messenger-only model overrides, Secret Vault isolation, and custom API CRUD.');
