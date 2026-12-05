import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { Script } from 'node:vm';

const manifest = JSON.parse(await readFile(new URL('../channels/test.json', import.meta.url), 'utf8'));
const release = JSON.parse(await readFile(new URL('../core/v0.3.74/release.json', import.meta.url), 'utf8'));
const source = await readFile(new URL('../core/v0.3.74/Freesia-Messenger.js', import.meta.url), 'utf8');
const stable = JSON.parse(await readFile(new URL('../latest.json', import.meta.url), 'utf8'));

assert.equal(manifest.latest_version, '0.3.74');
assert.equal(manifest.release.version, '0.3.74');
assert.equal(release.version, '0.3.74');
assert.equal(release.source_path, 'core/v0.3.74/Freesia-Messenger.js');
assert.equal(manifest.release.source_commit, release.source_commit);
assert.equal(manifest.release.sha256, release.sha256);
assert.equal(manifest.release.size_bytes, release.size_bytes);
assert.equal(release.sha256, createHash('sha256').update(source, 'utf8').digest('hex'));
assert.equal(release.size_bytes, Buffer.byteLength(source, 'utf8'));
assert.equal(stable.latest_version, '0.3.70', 'Stable pointer must remain unchanged');
assert(manifest.adoptable_releases.length <= 10, 'Test rollback list must stay within ten releases');
assert(manifest.adoptable_releases.some(item => item.version === '0.3.73'), 'Previous Test v0.3.73 must remain adoptable');
assert(!manifest.adoptable_releases.some(item => item.version === '0.3.67'), 'Oldest Test snapshot should be dropped to retain the ten-release cap');

new Script(source, { filename: release.source_path });

function section(start, end) {
  const i = source.indexOf(start);
  const j = source.indexOf(end, i + start.length);
  assert(i >= 0 && j > i, 'Missing source section: ' + start);
  return source.slice(i, j);
}

for (const required of [
  'API_SOURCE_KEY', 'API_MODEL_SOURCE_KEY', 'API_CUSTOM_CONFIGS_KEY',
  'function getMessengerCurrentApiModelInfo', 'function getMessengerControlModelOptions',
  '#custom_model_id', '#model_openai_select', '#model_google_select', '#azure_openai_model',
  '#generic_model_textgenerationwebui', '#custom_model_textgenerationwebui',
  '#model_togetherai_select', '#model_infermaticai_select', '#model_dreamgen_select',
  '#mancer_model', '#vllm_model', '#aphrodite_model', '#ollama_model',
  '#tabby_model', '#llamacpp_model', '#featherless_model',
  'element.list', 'list?.options', 'data-fm-api-source', 'data-fm-api-model',
  'data-fm-api-custom-field="apiKey"', 'type="password"', '已保留现有 ',
]) {
  assert(source.includes(required), 'Missing API/model feature marker: ' + required);
}

const persistence = section('function persistMessengerApiSettings()', 'function messengerApiFingerprint(value)');
assert(persistence.includes('secretId'));
assert(!persistence.includes('apiKey'), 'API key text must not be persisted to localStorage');
assert(!persistence.includes('api_key_custom'), 'Secret Vault key material must not be copied into local settings');

const identityCode = section('function messengerApiFingerprint(value)', 'function getMessengerControlModelOptions(element)');
const identityState = { apiMode: 'current', apiProfileId: '', apiCustomConfigId: '' };
let identityProfile = { id: 'p1', api: 'openai:custom', 'api-url': 'https://one.example/v1', 'secret-id': 'profile-secret' };
let identityCustom = { id: 'c1', baseUrl: 'https://one.example/v1', secretId: 'custom-secret' };
let identityContext = { mainApi: 'openai', chatCompletionSettings: { chat_completion_source: 'custom', custom_url: 'https://one.example/v1' } };
const getSourceKey = new Script(
  '(() => {' + identityCode + '\nreturn getMessengerApiSourceKey;})()',
  { filename: 'api-source-identity-test.js' },
).runInNewContext({
  state: identityState,
  getTavernContext: () => identityContext,
  getMessengerApiProfileCatalog: () => ({ profiles: [identityProfile] }),
  getSelectedMessengerCustomApiConfig: () => identityCustom,
  getMessengerCurrentApiModelInfo: () => ({ kind: 'chat', source: 'custom' }),
});
identityState.apiMode = 'profile';
identityState.apiProfileId = 'p1';
const profileKeyOne = getSourceKey(identityContext);
identityProfile = { ...identityProfile, 'api-url': 'https://two.example/v1' };
const profileKeyTwo = getSourceKey(identityContext);
assert.notEqual(profileKeyOne, profileKeyTwo, 'Profile endpoint changes must invalidate the model cache');
identityState.apiMode = 'custom';
identityState.apiCustomConfigId = 'c1';
const customKeyOne = getSourceKey(identityContext);
identityCustom = { ...identityCustom, baseUrl: 'https://two.example/v1' };
const customKeyTwo = getSourceKey(identityContext);
assert.notEqual(customKeyOne, customKeyTwo, 'Custom endpoint changes must invalidate the model cache');
identityState.apiMode = 'current';
const currentKeyOne = getSourceKey(identityContext);
identityContext = { ...identityContext, chatCompletionSettings: { ...identityContext.chatCompletionSettings, custom_url: 'https://two.example/v1' } };
const currentKeyTwo = getSourceKey(identityContext);
assert.notEqual(currentKeyOne, currentKeyTwo, 'Current API endpoint changes must isolate model caches');

const normalizeCode = section('function normalizeMessengerModelCatalog(items)', 'function mergeMessengerModelCatalogs');
const modelInfoCode = section('function getMessengerControlModelOptions(element)', 'function getMessengerApiModelOptions');
const fakeControls = {
  '#model_openai_select': {
    tagName: 'SELECT',
    options: [
      { value: 'gpt-4.1', textContent: 'GPT-4.1', disabled: false },
      { value: 'gpt-4.1-mini', textContent: 'GPT-4.1 Mini', disabled: false },
      { value: '', textContent: 'None', disabled: false },
    ],
  },
  '#custom_model_id': {
    tagName: 'INPUT',
    value: 'vendor/current-model',
    list: { options: [
      { value: 'vendor/current-model', label: 'Current' },
      { value: 'vendor/another-model', label: 'Another' },
    ] },
  },
  '#custom_model_textgenerationwebui': {
    tagName: 'INPUT',
    value: 'local/loaded-model',
    list: { options: [
      { value: 'local/loaded-model', label: 'Loaded' },
      { value: 'local/alternate', label: 'Alternate' },
    ] },
  },
};
const getModelInfo = new Script(
  '(() => {' + normalizeCode + '\n' + modelInfoCode + '\nreturn getMessengerCurrentApiModelInfo;})()',
  { filename: 'api-model-control-test.js' },
).runInNewContext({
  HOST_DOC: { querySelector: selector => fakeControls[selector] || null, getElementById: () => null },
});
const chatModels = getModelInfo({
  mainApi: 'openai',
  chatCompletionSettings: { chat_completion_source: 'openai' },
  getChatCompletionModel: () => 'gpt-4.1',
});
assert.deepEqual(Array.from(chatModels.models, item => item.id), ['gpt-4.1', 'gpt-4.1-mini']);
assert.equal(chatModels.model, 'gpt-4.1');
const customModels = getModelInfo({
  mainApi: 'openai',
  chatCompletionSettings: { chat_completion_source: 'custom', custom_model: 'vendor/current-model' },
  getChatCompletionModel: () => 'vendor/current-model',
});
assert.deepEqual(Array.from(customModels.models, item => item.id), ['vendor/current-model', 'vendor/another-model']);
const textModels = getModelInfo({
  mainApi: 'textgenerationwebui',
  textCompletionSettings: { type: 'ooba', custom_model: 'local/loaded-model' },
});
assert.deepEqual(Array.from(textModels.models, item => item.id), ['local/loaded-model', 'local/alternate']);
assert.equal(textModels.model, 'local/loaded-model');
const huggingFaceModel = getModelInfo({
  mainApi: 'textgenerationwebui',
  textCompletionSettings: { type: 'huggingface' },
});
assert.equal(huggingFaceModel.model, 'tgi');

const statusCode = section('function getMessengerApiStatusRequest(context)', 'async function refreshMessengerApiModels()');
const statusState = { apiMode: 'custom', apiProfileId: '', apiCustomConfigId: 'c1' };
let selectedCustom = { id: 'c1', baseUrl: 'https://custom.example/v1', secretId: 'custom-secret' };
let selectedProfile = null;
const getStatusRequest = new Script(
  '(() => {' + statusCode + '\nreturn getMessengerApiStatusRequest;})()',
  { filename: 'api-model-status-request-test.js' },
).runInNewContext({
  state: statusState,
  getSelectedMessengerCustomApiConfig: () => selectedCustom,
  getSelectedMessengerApiProfile: () => selectedProfile,
});
const customStatus = getStatusRequest({});
assert.equal(customStatus.path, '/api/backends/chat-completions/status');
assert.equal(customStatus.body.chat_completion_source, 'custom');
assert.equal(customStatus.body.custom_url, 'https://custom.example/v1');
assert.equal(customStatus.body.secret_id, 'custom-secret');
statusState.apiMode = 'profile';
selectedProfile = { profile: { id: 'p1', api: 'openai:custom', 'api-url': 'https://profile.example/v1', 'secret-id': 'profile-secret', proxy: 'Profile Proxy' } };
const profileStatus = getStatusRequest({
  CONNECT_API_MAP: { 'openai:custom': { selected: 'openai', source: 'custom' } },
  extensionSettings: { proxies: [{ name: 'Profile Proxy', url: 'https://proxy.example', password: 'proxy-secret' }] },
});
assert.equal(profileStatus.body.secret_id, 'profile-secret');
assert.equal(profileStatus.body.reverse_proxy, 'https://proxy.example');
assert.equal(profileStatus.body.custom_url, 'https://profile.example/v1');
selectedProfile = { profile: { id: 'p2', api: 'textgenerationwebui:ooba', 'api-url': '' } };
assert.throws(() => getStatusRequest({
  CONNECT_API_MAP: { 'textgenerationwebui:ooba': { selected: 'textgenerationwebui', type: 'ooba' } },
  getTextGenServer: () => 'https://global.example',
}), /不能借用酒馆当前服务器地址/);
statusState.apiMode = 'current';
const currentChatStatus = getStatusRequest({
  mainApi: 'openai',
  chatCompletionSettings: {
    chat_completion_source: 'custom', custom_url: 'https://current.example/v1',
    custom_include_headers: 'X-Test: yes', workers_ai_account_id: 'account-id',
  },
});
assert.equal(currentChatStatus.body.custom_url, 'https://current.example/v1');
assert.equal(currentChatStatus.body.custom_include_headers, 'X-Test: yes');
assert.equal(currentChatStatus.body.workers_ai_account_id, 'account-id');

const secretCode = section('async function writeMessengerCustomApiSecret(', 'function getMessengerApiStatusRequest(context)');
function createSecretHarness(initialSecrets, failRotation = false) {
  let secrets = initialSecrets.map(item => ({ ...item }));
  let nextId = 1;
  const calls = [];
  const requestMessengerApiJson = async (path, body) => {
    calls.push({ path, body });
    if (path === '/api/secrets/read') return { api_key_custom: secrets.map(item => ({ ...item })) };
    if (path === '/api/secrets/write') {
      secrets.forEach(item => { item.active = false; });
      const id = 'secret-' + nextId++;
      secrets.push({ id, active: true, label: body.label, value: body.value });
      return { id };
    }
    if (path === '/api/secrets/rotate') {
      if (failRotation) throw new Error('simulated rotation failure');
      secrets.forEach(item => { item.active = item.id === body.id; });
      return null;
    }
    if (path === '/api/secrets/delete') {
      secrets = secrets.filter(item => item.id !== body.id);
      if (secrets.length && !secrets.some(item => item.active)) secrets[0].active = true;
      return null;
    }
    throw new Error('Unexpected Secret Vault route: ' + path);
  };
  const api = new Script(
    '(() => {' + secretCode + '\nreturn { writeMessengerCustomApiSecret, deleteMessengerCustomApiSecret };})()',
    { filename: 'api-secret-vault-test.js' },
  ).runInNewContext({ requestMessengerApiJson });
  return { api, calls, get secrets() { return secrets; } };
}
const existingActive = createSecretHarness([{ id: 'tavern-active', active: true, label: 'Tavern key' }]);
const written = await existingActive.api.writeMessengerCustomApiSecret({}, 'Messenger profile', 'custom-key');
assert.equal(written.previousActiveId, 'tavern-active');
assert.equal(existingActive.secrets.find(item => item.id === 'tavern-active').active, true);
assert.equal(existingActive.secrets.find(item => item.id === written.id).active, false);
const noActive = createSecretHarness([]);
const keyless = await noActive.api.writeMessengerCustomApiSecret({}, 'Keyless profile', '');
assert.equal(noActive.secrets.find(item => item.id === keyless.id).value, '');
assert.equal(noActive.secrets.find(item => item.id === keyless.preservedActiveId).active, true);
assert.equal(noActive.secrets.find(item => item.id === keyless.id).active, false);
const failedWrite = createSecretHarness([], true);
await assert.rejects(failedWrite.api.writeMessengerCustomApiSecret({}, 'Rollback profile', 'custom-key'));
assert.equal(failedWrite.secrets.length, 0, 'Failed key rotation must remove the temporary placeholder and new secret');

const protectedGlobalKey = createSecretHarness([{ id: 'tavern-active', active: true, label: 'Tavern key' }, { id: 'messenger-key', active: false, label: 'Messenger key' }]);
assert.equal(await protectedGlobalKey.api.deleteMessengerCustomApiSecret({}, 'messenger-key'), true);
assert.equal(protectedGlobalKey.secrets.some(item => item.id === 'messenger-key'), false);
assert.equal(protectedGlobalKey.secrets.find(item => item.id === 'tavern-active').active, true);
const activeKeyDelete = createSecretHarness([{ id: 'tavern-active', active: true, label: 'Tavern key' }]);
assert.equal(await activeKeyDelete.api.deleteMessengerCustomApiSecret({}, 'tavern-active'), false);
assert.equal(activeKeyDelete.secrets.find(item => item.id === 'tavern-active').active, true, 'Deleting a config must not delete the Tavern active key');

const saveCode = section('async function saveMessengerCustomApiConfig()', 'async function deleteMessengerCustomApiConfig()');
const deleteCode = section('async function deleteMessengerCustomApiConfig()', 'function startMessengerCustomApiDraft()');
assert(saveCode.includes('sameApiIdentity') && saveCode.includes('retainedModels'), 'Editing a custom endpoint/key must invalidate its old model catalog');
assert(saveCode.includes('if (state.apiModelBusy)'), 'Saving a custom API must not overlap model discovery');
assert(deleteCode.includes('if (state.apiModelBusy)'), 'Deleting a custom API must not overlap model discovery');

const refreshCode = section('async function refreshMessengerApiModels()', 'async function saveMessengerCustomApiConfig()');
const refreshState = {
  apiMode: 'custom', apiProfileId: '', apiCustomConfigId: 'custom-a',
  apiCustomConfigs: [{ id: 'custom-a', models: [] }, { id: 'custom-b', models: [] }],
  apiModelCatalogs: {}, apiModelBusy: false, apiCustomBusy: false,
  apiModelStatus: '', destroyed: false,
};
let resolveRefresh;
let refreshPersistCount = 0;
const refreshModels = new Script(
  '(() => {' + refreshCode + '\nreturn refreshMessengerApiModels;})()',
  { filename: 'api-model-refresh-stale-result-test.js' },
).runInNewContext({
  state: refreshState,
  getTavernContext: () => ({}),
  getMessengerApiSourceKey: () => refreshState.apiMode + ':' + refreshState.apiCustomConfigId,
  getMessengerApiStatusRequest: () => ({ path: '/status', body: {} }),
  requestMessengerApiJson: () => new Promise(resolve => { resolveRefresh = resolve; }),
  normalizeMessengerModelCatalog: items => Array.isArray(items) ? items : [],
  mergeMessengerModelCatalogs: (...catalogs) => catalogs.flat(),
  getMessengerCurrentApiModelInfo: () => ({ models: [] }),
  getSelectedMessengerApiProfile: () => null,
  getMessengerApiModelOptions: () => [],
  persistMessengerApiSettings: () => { refreshPersistCount++; },
  renderSettings: () => {},
});
const pendingRefresh = refreshModels();
assert.equal(refreshState.apiModelBusy, true);
refreshState.apiCustomConfigId = 'custom-b';
refreshState.apiModelStatus = '用户已切换到另一份 API 配置';
resolveRefresh({ data: [{ id: 'model-from-custom-a' }] });
await pendingRefresh;
assert.deepEqual(refreshState.apiCustomConfigs.map(item => item.models), [[], []], 'A late response from API A must not populate API B');
assert.equal(refreshState.apiModelCatalogs['custom:custom-a'], undefined);
assert.equal(refreshPersistCount, 0, 'A stale model response must not be persisted');
assert.equal(refreshState.apiModelStatus, '用户已切换到另一份 API 配置', 'A stale response must not overwrite the new selection status');
assert.equal(refreshState.apiModelBusy, false);

const lockedRefreshState = { ...refreshState, apiModelBusy: false, apiCustomBusy: true };
let lockedRefreshCalls = 0;
const lockedRefresh = new Script(
  '(() => {' + refreshCode + '\nreturn refreshMessengerApiModels;})()',
  { filename: 'api-model-refresh-lock-test.js' },
).runInNewContext({
  state: lockedRefreshState,
  getTavernContext: () => { lockedRefreshCalls++; return {}; },
  renderSettings: () => {},
});
await lockedRefresh();
assert.equal(lockedRefreshCalls, 0, 'Model refresh must not run while Secret Vault writes are in progress');

const generationCode = section(
  'const selectedProfileInfo = getSelectedMessengerApiProfile(context);',
  "const responseContent = response && typeof response === 'object' ? response.content : response;"
);
assert(generationCode.includes('custom_url: selectedCustomApi.baseUrl'));
assert(generationCode.includes('secret_id: selectedCustomApi.secretId || undefined'));
assert(generationCode.includes('result = await context.generateRaw(rawOptions)'), 'Default current API path must remain intact');
assert(generationCode.includes('context.ChatCompletionService.processRequest'), 'Custom API must use an independent Chat Completion request');
assert(generationCode.includes('context.TextCompletionService.processRequest'), 'Current Text Completion model override must use an independent request');

console.log('PASS: model catalog discovery, stale-response isolation, Connection Profiles, custom API CRUD, Secret Vault active-key protection/rollback, and Messenger-only generation routing.');
