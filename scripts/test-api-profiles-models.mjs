import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { Script } from 'node:vm';

const manifest = JSON.parse(await readFile(new URL('../channels/test.json', import.meta.url), 'utf8'));
const release = JSON.parse(await readFile(new URL('../core/v0.3.81/release.json', import.meta.url), 'utf8'));
const source = await readFile(new URL('../core/v0.3.81/Freesia-Messenger.js', import.meta.url), 'utf8');
const stable = JSON.parse(await readFile(new URL('../latest.json', import.meta.url), 'utf8'));

assert.equal(manifest.latest_version, '0.3.81');
assert.equal(manifest.release.version, '0.3.81');
assert.equal(release.version, '0.3.81');
assert.equal(release.source_path, 'core/v0.3.81/Freesia-Messenger.js');
assert.equal(manifest.release.source_commit, release.source_commit);
assert.equal(manifest.release.sha256, release.sha256);
assert.equal(manifest.release.size_bytes, release.size_bytes);
assert.equal(release.sha256, createHash('sha256').update(source, 'utf8').digest('hex'));
assert.equal(release.size_bytes, Buffer.byteLength(source, 'utf8'));
assert.equal(stable.latest_version, '0.3.82', 'Stable-only hotfix must preserve the pinned Test snapshot');
assert(manifest.adoptable_releases.length <= 10, 'Test rollback list must stay within ten releases');
assert(manifest.adoptable_releases.some(item => item.version === '0.3.77'), 'Previous Test v0.3.77 must remain adoptable');
assert(manifest.adoptable_releases.some(item => item.version === '0.3.76'), 'Previous Test v0.3.76 must remain adoptable');
assert(!manifest.adoptable_releases.some(item => item.version === '0.3.71'), 'Oldest unpinned Test snapshot should be dropped to retain the ten-release cap');

new Script(source, { filename: release.source_path });

function section(start, end) {
  const i = source.indexOf(start);
  const j = source.indexOf(end, i + start.length);
  assert(i >= 0 && j > i, 'Missing source section: ' + start);
  return source.slice(i, j);
}

for (const required of [
  'API_SOURCE_KEY', 'API_MODEL_SOURCE_KEY', 'API_CUSTOM_CONFIGS_KEY',
  'function getMessengerApiProfileKind', 'function resolveMessengerApiProfileSecretId',
  'function renderSettingsHome()', 'function renderApiSettingsPage()', 'function renderApiSourceSettingsPage()',
  'function renderApiProfileSettingsPage()', 'function renderApiModelSettingsPage()', 'function renderApiCustomSettingsPage()',
  'data-fm-api-mode-option', 'data-fm-api-profile-id',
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

const settingsHomeCode = section('function renderSettingsHome()', 'function renderSettingsSubpageByKey()');
assert(settingsHomeCode.includes("buildMessengerIosSettingsRow('api-settings-open'"),
  'Main Settings must expose API and Model as one concise navigation row');
assert(!settingsHomeCode.includes('data-fm-api-model'),
  'Model selector must not be rendered on the main Settings page');
assert(!settingsHomeCode.includes('data-fm-api-custom-field'),
  'Base URL and API Key fields must not be rendered on the main Settings page');
assert(settingsHomeCode.includes('buildMessengerIosToggleRow'),
  'Direct on/off settings must use right-side Toggle rows');

const apiOverviewCode = section('function renderApiSettingsPage()', 'function renderApiSourceSettingsPage()');
assert(apiOverviewCode.includes("buildMessengerIosSettingsRow('api-source-open'"));
assert(apiOverviewCode.includes("buildMessengerIosSettingsRow('api-model-open'"));
assert(apiOverviewCode.includes("buildMessengerIosSettingsRow('api-profile-open'"));
assert(apiOverviewCode.includes("buildMessengerIosSettingsRow('api-custom-open'"));
const apiSourcePageCode = section('function renderApiSourceSettingsPage()', 'function renderApiProfileSettingsPage()');
assert(apiSourcePageCode.includes('api-source-select'));
const apiProfilePageCode = section('function renderApiProfileSettingsPage()', 'function renderApiModelSettingsPage()');
assert(apiProfilePageCode.includes('Chat Completion') && apiProfilePageCode.includes('Text Completion'));
assert(apiProfilePageCode.includes('data-fm-api-profile-id'));
assert(apiProfilePageCode.includes('catalog.modelTargets.filter'),
  'The Connection Profile detail page must enumerate TauriTavern Save Model Only entries');
assert(apiProfilePageCode.includes("renderRows(chatTargets, 'modelTarget')"));
assert(apiProfilePageCode.includes("renderRows(textTargets, 'modelTarget')"));
assert(apiProfilePageCode.includes('data-fm-api-profile-kind'),
  'Saved model selection must preserve its item kind separately from its ID');
const apiModelPageCode = section('function renderApiModelSettingsPage()', 'function renderApiCustomSettingsPage()');
assert(apiModelPageCode.includes('data-fm-api-model'));
assert(apiModelPageCode.includes('data-fm-api-model-manual'));
const apiCustomPageCode = section('function renderApiCustomSettingsPage()', 'function renderCommunitySettingsPage()');
assert(apiCustomPageCode.includes('data-fm-api-custom-field="baseUrl"'));
assert(apiCustomPageCode.includes('data-fm-api-custom-field="apiKey"'));
const settingsRouterCode = section('function renderSettingsSubpageByKey()', 'function openMessengerSettingsPage(');
for (const page of ['api', 'api-source', 'api-profile', 'api-model', 'api-custom']) {
  assert(settingsRouterCode.includes("case '" + page + "'"), 'Missing independent settings page: ' + page);
}
const settingsClickCode = section('function handleRootClick(event)', 'function mountChatEntry()');
for (const action of ['api-settings-open', 'api-source-open', 'api-profile-open', 'api-model-open',
  'api-custom-open', 'api-source-select', 'api-profile-select', 'api-model-refresh',
  'api-custom-new', 'api-custom-save', 'api-custom-delete', 'settings-home']) {
  assert(settingsClickCode.includes("action === '" + action + "'"), 'Missing settings action handler: ' + action);
}

const persistence = section('function persistMessengerApiSettings()', 'function messengerApiFingerprint(value)');
assert(persistence.includes('secretId'));
assert(!persistence.includes('apiKey'), 'API key text must not be persisted to localStorage');
assert(!persistence.includes('api_key_custom'), 'Secret Vault key material must not be copied into local settings');

const identityCode = section('function messengerApiFingerprint(value)', 'function getMessengerControlModelOptions(element)');
const identityState = { apiMode: 'current', apiProfileId: '', apiCustomConfigId: '' };
let identityProfile = { id: 'p1', api: 'custom_openai_responses', 'api-url': 'https://one.example/v1', 'secret-id': 'profile-secret' };
let identityCustom = { id: 'c1', baseUrl: 'https://one.example/v1', secretId: 'custom-secret' };
let identityContext = { mainApi: 'openai', chatCompletionSettings: { chat_completion_source: 'custom', custom_url: 'https://one.example/v1' } };
const getSourceKey = new Script(
  '(() => {' + identityCode + '\nreturn getMessengerApiSourceKey;})()',
  { filename: 'api-source-identity-test.js' },
).runInNewContext({
  state: identityState,
  getTavernContext: () => identityContext,
  getMessengerApiProfileCatalog: () => ({ profiles: [identityProfile] }),
  getSelectedMessengerApiProfile: () => ({ profile: identityProfile, itemKind: identityState.apiProfileKind || 'profile' }),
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


const profileCatalogCode = section('function extensionSettingsForMessengerProfile(', 'async function sendMessengerApiProfileRequest(');
const profileCatalogApi = new Script(
  '(() => {' + profileCatalogCode + '\nreturn { getMessengerApiProfileKind, getMessengerApiProfileCatalog };})()',
  { filename: 'api-profile-catalog-test.js' },
).runInNewContext({ getTavernContext: () => null, HOST_WIN: {}, SCRIPT_WIN: {} });
const chatProfile = { id: 'cc1', mode: 'cc', api: 'custom_openai_responses', name: 'Chat API', model: 'chat-model' };
const textProfile = { id: 'tc1', mode: 'tc', api: 'ooba', name: 'Text API', model: 'text-model' };
const unsupportedProfile = { id: 'legacy', mode: 'tc', api: 'kobold', name: 'Unsupported' };
const profileCatalogContext = {
  CONNECT_API_MAP: {
    'custom_openai_responses': { selected: 'openai', source: 'custom' },
    'ooba': { selected: 'textgenerationwebui', type: 'ooba' },
    kobold: { selected: 'kobold' },
  },
  extensionSettings: {
    disabledExtensions: [],
    connectionManager: { profiles: [chatProfile, textProfile, unsupportedProfile] },
  },
  ConnectionManagerRequestService: {
    sendRequest: async () => ({}),
    getSupportedProfiles: () => [chatProfile],
    isProfileSupported: profile => profile.id !== 'legacy',
  },
};
const profileCatalog = profileCatalogApi.getMessengerApiProfileCatalog(profileCatalogContext);
assert.equal(profileCatalog.available, true);
assert.deepEqual(Array.from(profileCatalog.profiles, profile => profile.id), ['cc1', 'tc1'],
  'Both Chat Completion and Text Completion API profiles must be discoverable from the stored profile collection');
assert.equal(profileCatalogApi.getMessengerApiProfileKind(chatProfile, profileCatalogContext), 'chat');
assert.equal(profileCatalogApi.getMessengerApiProfileKind(textProfile, profileCatalogContext), 'text');
assert.equal(profileCatalogApi.getMessengerApiProfileKind(unsupportedProfile, profileCatalogContext), '');

const profileCatalogWithoutRequestService = profileCatalogApi.getMessengerApiProfileCatalog({
  CONNECT_API_MAP: profileCatalogContext.CONNECT_API_MAP,
  extensionSettings: {
    disabledExtensions: ['connection-manager'],
    connectionManager: { profiles: [chatProfile, textProfile, unsupportedProfile] },
  },
});
assert.equal(profileCatalogWithoutRequestService.available, true,
  'Saved profiles must remain readable when Connection Manager request transport is absent or disabled');
assert.equal(profileCatalogWithoutRequestService.sourcePath, 'context.extensionSettings.connectionManager.profiles');
assert.deepEqual(Array.from(profileCatalogWithoutRequestService.profiles, profile => profile.id), ['cc1', 'tc1']);

const profileCatalogWithoutSendRequest = profileCatalogApi.getMessengerApiProfileCatalog({
  CONNECT_API_MAP: profileCatalogContext.CONNECT_API_MAP,
  extensionSettings: { connectionManager: { profiles: [chatProfile, textProfile] } },
  ConnectionManagerRequestService: { getSupportedProfiles: () => [] },
});
assert.equal(profileCatalogWithoutSendRequest.available, true,
  'The stored collection must not require ConnectionManagerRequestService.sendRequest');
assert.deepEqual(Array.from(profileCatalogWithoutSendRequest.profiles, profile => profile.id), ['cc1', 'tc1']);

const profileCatalogLegacyFallback = profileCatalogApi.getMessengerApiProfileCatalog({
  CONNECT_API_MAP: profileCatalogContext.CONNECT_API_MAP,
  extensionSettings: { connectionManager: {} },
  ConnectionManagerRequestService: { getSupportedProfiles: () => [chatProfile] },
});
assert.equal(profileCatalogLegacyFallback.available, true,
  'A getSupportedProfiles-only compatibility fallback must not require sendRequest');
assert.deepEqual(Array.from(profileCatalogLegacyFallback.profiles, profile => profile.id), ['cc1']);

const profileLabelCode = section('function messengerApiProfileOptionLabel(', 'function getSelectedMessengerApiProfile(');
const profileLabelApi = new Script(
  '(() => {' + profileCatalogCode + '\n' + profileLabelCode + '\nreturn messengerApiProfileLabel;})()',
  { filename: 'api-profile-label-test.js' },
).runInNewContext({ getTavernContext: () => null, HOST_WIN: {}, SCRIPT_WIN: {} });
assert.equal(profileLabelApi(chatProfile, profileCatalogContext), '连接方案 · Chat Completion · Chat API · chat-model');
assert.equal(profileLabelApi(chatProfile, profileCatalogContext, 'modelTarget'), '保存为模型 · Chat Completion · Chat API · chat-model');
assert.equal(profileLabelApi(textProfile, profileCatalogContext), '连接方案 · Text Completion · Text API · text-model');
assert.equal(profileLabelApi(textProfile, profileCatalogContext, 'modelTarget'), '保存为模型 · Text Completion · Text API · text-model');

const profileRequestCode = section(
  'async function sendMessengerApiProfileRequest(',
  'function normalizeMessengerModelCatalog(',
);
const profileRequestApi = new Script(
  '(() => {' + profileCatalogCode + '\n' + profileRequestCode +
    '\nreturn sendMessengerApiProfileRequest;})()',
  { filename: 'api-profile-request-fallback-test.js' },
).runInNewContext({ getTavernContext: () => null, HOST_WIN: {}, SCRIPT_WIN: {} });

const chatRequestProfile = {
  ...chatProfile, model: 'chat-model', 'api-url': 'https://chat.example/v1',
  'secret-id': 'old-chat-secret', preset: 'Chat preset', proxy: 'profile-proxy',
};
let chatProcessArgs = null;
const chatRequestResult = await profileRequestApi({
  extensionSettings: {
    disabledExtensions: ['connection-manager'],
    proxies: [{ name: 'profile-proxy', url: 'https://proxy.example', password: 'proxy-password' }],
  },
  ChatCompletionService: { processRequest: (...args) => {
    chatProcessArgs = args;
    return Promise.resolve({ ok: true, type: 'chat' });
  } },
}, chatRequestProfile, profileCatalogContext.CONNECT_API_MAP['custom_openai_responses'],
[{ role: 'user', content: 'hello' }], 256,
{ stream: false, signal: null, extractData: true, includePreset: true, includeInstruct: true },
{ secret_id: 'resolved-chat-secret', model: 'override-chat-model' });
assert.deepEqual(chatRequestResult, { ok: true, type: 'chat' });
assert.equal(chatProcessArgs[0].chat_completion_source, 'custom');
assert.equal(chatProcessArgs[0].custom_url, 'https://chat.example/v1');
assert.equal(chatProcessArgs[0].secret_id, 'resolved-chat-secret');
assert.equal(chatProcessArgs[0].model, 'override-chat-model');
assert.equal(chatProcessArgs[0].reverse_proxy, 'https://proxy.example');
assert.equal(chatProcessArgs[0].proxy_password, 'proxy-password');
assert.equal(chatProcessArgs[0].max_tokens, 256);
assert.equal(chatProcessArgs[1].presetName, 'Chat preset');

const textRequestProfile = {
  ...textProfile, model: 'text-model', 'api-url': 'https://text.example/v1',
  'secret-id': 'old-text-secret', preset: 'Text preset', instruct: 'Text instruct',
};
let textProcessArgs = null;
const textRequestResult = await profileRequestApi({
  extensionSettings: {},
  TextCompletionService: { processRequest: (...args) => {
    textProcessArgs = args;
    return Promise.resolve({ ok: true, type: 'text' });
  } },
}, textRequestProfile, profileCatalogContext.CONNECT_API_MAP['ooba'],
'hello', 192,
{ stream: false, signal: null, extractData: true, includePreset: true, includeInstruct: true, instructSettings: { enabled: true } },
{ secret_id: 'resolved-text-secret', model: 'override-text-model' });
assert.deepEqual(textRequestResult, { ok: true, type: 'text' });
assert.equal(textProcessArgs[0].api_type, 'ooba');
assert.equal(textProcessArgs[0].api_server, 'https://text.example/v1');
assert.equal(textProcessArgs[0].secret_id, 'resolved-text-secret');
assert.equal(textProcessArgs[0].model, 'override-text-model');
assert.equal(textProcessArgs[1].instructName, 'Text instruct');
assert.equal(textProcessArgs[1].presetName, 'Text preset');
await assert.rejects(
  profileRequestApi({ TextCompletionService: { processRequest: () => { throw new Error('must not run'); } } },
    { ...textRequestProfile, 'api-url': '' }, profileCatalogContext.CONNECT_API_MAP['ooba'], 'hello', 128),
  /不会借用酒馆当前 Text Completion 服务器地址/,
);

const selectedProfileCode = section(
  'function getSelectedMessengerApiProfile(',
  'function getMessengerApiProfileSecretKey(',
);
const selectedProfileApi = new Script(
  '(() => {' + profileCatalogCode + '\n' + profileLabelCode + '\n' + selectedProfileCode +
    '\nreturn getSelectedMessengerApiProfile;})()',
  { filename: 'api-profile-selection-without-request-service-test.js' },
).runInNewContext({
  state: { apiMode: 'profile', apiProfileId: 'cc1', apiProfileStatus: '' },
  getTavernContext: () => null,
  persistMessengerApiSettings: () => {},
  HOST_WIN: {},
  SCRIPT_WIN: {},
});
const selectedProfileWithoutRequestService = selectedProfileApi({
  CONNECT_API_MAP: profileCatalogContext.CONNECT_API_MAP,
  extensionSettings: { connectionManager: { profiles: [chatProfile, textProfile] } },
});
assert.equal(selectedProfileWithoutRequestService.profile.id, 'cc1');
assert.equal(selectedProfileWithoutRequestService.apiMap.selected, 'openai');


const statusCode = section('function getMessengerApiStatusRequest(context, options = {})', 'async function refreshMessengerApiModels()');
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
  getMessengerApiProfileMap: (profile, context) => context?.CONNECT_API_MAP?.[profile.api],
  extensionSettingsForMessengerProfile: context => context?.extensionSettings || {},
});
const customStatus = getStatusRequest({});
assert.equal(customStatus.path, '/api/backends/chat-completions/status');
assert.equal(customStatus.body.chat_completion_source, 'custom');
assert.equal(customStatus.body.custom_url, 'https://custom.example/v1');
assert.equal(customStatus.body.secret_id, 'custom-secret');
statusState.apiMode = 'profile';
selectedProfile = { profile: { id: 'p1', api: 'custom_openai_responses', 'api-url': 'https://profile.example/v1', 'secret-id': 'profile-secret', proxy: 'Profile Proxy' } };
const profileStatusContext = {
  CONNECT_API_MAP: { 'custom_openai_responses': { selected: 'openai', source: 'custom' } },
  extensionSettings: { proxies: [{ name: 'Profile Proxy', url: 'https://proxy.example', password: 'proxy-secret' }] },
};
const profileStatus = getStatusRequest(profileStatusContext, { secretId: 'resolved-chat-secret' });
assert.equal(profileStatus.body.secret_id, 'resolved-chat-secret', 'Resolved profile secret must override the stored ID only for this request');
assert.equal(profileStatus.body.reverse_proxy, 'https://proxy.example');
assert.equal(profileStatus.body.custom_url, 'https://profile.example/v1');
const profileStatusDefault = getStatusRequest(profileStatusContext);
assert.equal(profileStatusDefault.body.secret_id, 'profile-secret', 'Without an override, preserve the profile secret ID');

selectedProfile = { profile: {
  id: 'p2', api: 'ooba', 'api-url': 'https://text.example/v1', 'secret-id': 'text-secret',
} };
const textStatus = getStatusRequest({
  CONNECT_API_MAP: { 'ooba': { selected: 'textgenerationwebui', type: 'ooba' } },
}, { secretId: 'resolved-text-secret' });
assert.equal(textStatus.path, '/api/backends/text-completions/status');
assert.equal(textStatus.body.api_server, 'https://text.example/v1');
assert.equal(textStatus.body.api_type, 'ooba');
assert.equal(textStatus.body.secret_id, 'resolved-text-secret',
  'Text Completion profiles must use their own server URL, API type and resolved secret');

selectedProfile = { profile: { id: 'p3', api: 'ooba', 'api-url': '' } };
assert.throws(() => getStatusRequest({
  CONNECT_API_MAP: { 'ooba': { selected: 'textgenerationwebui', type: 'ooba' } },
  getTextGenServer: () => 'https://global.example',
}), /不会借用酒馆当前服务器地址/);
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

const secretResolverCode = section(
  'function getMessengerApiProfileSecretKey(',
  'function getMessengerApiStatusRequest(context, options = {})',
);
let secretStateForResolver = {};
let secretReadFailure = false;
let secretReadCalls = 0;
const secretResolverApi = new Script(
  '(() => {' + secretResolverCode + '\nreturn { getMessengerApiProfileSecretKey, resolveMessengerApiProfileSecretId };})()',
  { filename: 'api-profile-secret-resolution-test.js' },
).runInNewContext({
  requestMessengerApiJson: async (path, body, context, omitContentType) => {
    secretReadCalls++;
    assert.equal(path, '/api/secrets/read');
    assert.equal(body, null);
    assert.equal(omitContentType, true);
    if (secretReadFailure) throw new Error('simulated Secret Vault read failure');
    return secretStateForResolver;
  },
});
assert.equal(secretResolverApi.getMessengerApiProfileSecretKey({ source: 'google' }), 'api_key_makersuite');
assert.equal(secretResolverApi.getMessengerApiProfileSecretKey({ type: 'ooba' }), 'api_key_ooba');
secretStateForResolver = {
  api_key_openrouter: [
    { id: 'openrouter-profile-key', active: false },
    { id: 'openrouter-active-key', active: true },
  ],
  api_key_deepseek: [{ id: 'deepseek-other-key', active: true }],
};
const validProfileSecret = await secretResolverApi.resolveMessengerApiProfileSecretId(
  {}, { 'secret-id': 'openrouter-profile-key' }, { source: 'openrouter' },
);
assert.equal(validProfileSecret.secretId, 'openrouter-profile-key');
assert.equal(validProfileSecret.mismatch, false, 'A secret ID in the expected provider slot must be preserved');

const mismatchedProfileSecret = await secretResolverApi.resolveMessengerApiProfileSecretId(
  {}, { 'secret-id': 'deepseek-other-key' }, { source: 'openrouter' },
);
assert.equal(mismatchedProfileSecret.secretId, 'openrouter-active-key',
  'A profile secret from another provider must never be sent to OpenRouter');
assert.equal(mismatchedProfileSecret.mismatch, true);
assert.match(mismatchedProfileSecret.warning, /api_key_deepseek/);

secretStateForResolver = {
  api_key_openrouter: [{ id: 'openrouter-inactive-key', active: false }],
  api_key_deepseek: [{ id: 'deepseek-other-key', active: true }],
};
const noActiveProviderSecret = await secretResolverApi.resolveMessengerApiProfileSecretId(
  {}, { 'secret-id': 'deepseek-other-key' }, { source: 'openrouter' },
);
assert.equal(noActiveProviderSecret.secretId, undefined,
  'Do not borrow a foreign key when the expected provider has no active key');
assert.equal(noActiveProviderSecret.mismatch, true);

secretStateForResolver = { api_key_ooba: [{ id: 'ooba-active-key', active: true }] };
const staleProfileSecret = await secretResolverApi.resolveMessengerApiProfileSecretId(
  {}, { 'secret-id': 'deleted-secret-id' }, { type: 'ooba' },
);
assert.equal(staleProfileSecret.secretId, 'ooba-active-key',
  'A stale profile secret ID may fall back only to the active key in the same provider slot');

const callsBeforeEmptySecret = secretReadCalls;
const noProfileSecret = await secretResolverApi.resolveMessengerApiProfileSecretId(
  {}, {}, { source: 'openrouter' },
);
assert.equal(noProfileSecret.secretId, undefined);
assert.equal(secretReadCalls, callsBeforeEmptySecret, 'Profiles without a secret ID must not trigger a Secret Vault lookup');

secretReadFailure = true;
const unreadableSecretState = await secretResolverApi.resolveMessengerApiProfileSecretId(
  {}, { 'secret-id': 'keep-original-id' }, { source: 'openrouter' },
);
assert.equal(unreadableSecretState.secretId, 'keep-original-id',
  'If Secret Vault validation is unavailable, preserve the saved ID instead of guessing');
assert.match(unreadableSecretState.warning, /无法核对/);


const secretCode = section('async function writeMessengerCustomApiSecret(', 'function getMessengerApiStatusRequest(context, options = {})');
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

const profileRefreshState = {
  apiMode: 'profile', apiProfileId: 'cc1', apiCustomConfigId: '',
  apiCustomConfigs: [], apiModelCatalogs: {}, apiModelBusy: false, apiCustomBusy: false,
  apiModelStatus: '', destroyed: false,
};
const profileRefreshContext = { extensionSettings: { connectionManager: { profiles: [chatRequestProfile] } } };
let profileRefreshRequest = null;
let profileRefreshPersistCount = 0;
const profileRefresh = new Script(
  '(() => {' + refreshCode + '\nreturn refreshMessengerApiModels;})()',
  { filename: 'api-profile-model-refresh-without-request-service-test.js' },
).runInNewContext({
  state: profileRefreshState,
  getTavernContext: () => profileRefreshContext,
  getMessengerApiSourceKey: () => 'profile:cc1',
  getSelectedMessengerApiProfile: () => ({ profile: chatRequestProfile, apiMap: profileCatalogContext.CONNECT_API_MAP['custom_openai_responses'] }),
  resolveMessengerApiProfileSecretId: async () => ({ secretId: 'resolved-chat-secret', warning: '' }),
  getMessengerApiStatusRequest: (context, options) => {
    assert.equal(options.secretId, 'resolved-chat-secret');
    return { path: '/api/backends/chat-completions/status', body: { secret_id: options.secretId } };
  },
  requestMessengerApiJson: async (path, body, context) => {
    profileRefreshRequest = { path, body, context };
    return { data: [{ id: 'gpt-4.1' }] };
  },
  normalizeMessengerModelCatalog: items => items.map(item => ({ id: item.id, label: item.id })),
  mergeMessengerModelCatalogs: (...groups) => groups.flat().map(item =>
    typeof item === 'string' ? { id: item, label: item } : item),
  getMessengerApiCurrentApiModelInfo: () => ({ models: [] }),
  getMessengerApiModelOptions: () => [],
  persistMessengerApiSettings: () => { profileRefreshPersistCount++; },
  renderSettings: () => {},
});
await profileRefresh();
assert.equal(profileRefreshRequest.path, '/api/backends/chat-completions/status');
assert.equal(profileRefreshRequest.body.secret_id, 'resolved-chat-secret');
assert.ok(profileRefreshState.apiModelCatalogs['profile:cc1'].some(item => item.id === 'gpt-4.1'),
  'Model catalog refresh must work without ConnectionManagerRequestService');
assert.equal(profileRefreshPersistCount, 1);

const generationCode = section(
  'const selectedProfileInfo = getSelectedMessengerApiProfile(context);',
  'async function savePhoneRecord('
);
assert(generationCode.includes('custom_url: selectedCustomApi.baseUrl'));
assert(generationCode.includes('secret_id: selectedCustomApi.secretId || undefined'));
assert(generationCode.includes('result = await context.generateRaw(rawOptions)'), 'Default current API path must remain intact');
assert(generationCode.includes('context.ChatCompletionService.processRequest'), 'Custom API must use an independent Chat Completion request');
assert(generationCode.includes('context.TextCompletionService.processRequest'), 'Current Text Completion model override must use an independent request');

assert(generationCode.includes('resolveMessengerApiProfileSecretId'),
  'Connection Profile generation must validate the provider-specific Secret Vault key slot');
assert(generationCode.includes('const profileOverrides = { secret_id: profileSecretResolution.secretId };'),
  'Resolved secret IDs must be passed as per-request overrides, not written back to the profile');
assert(generationCode.includes('profileOverrides.model = profileModelOverride'));
assert(!generationCode.includes("selectedProfile['secret-id'] ="),
  'Messenger must not mutate the saved Tavern Connection Profile');

assert(generationCode.includes('sendMessengerApiProfileRequest'),
  'Saved Connection Profiles must route through the compatible Chat/Text request adapter');
assert(!generationCode.includes('selectedProfileInfo.service.sendRequest'),
  'Generation must not hard-depend on ConnectionManagerRequestService.sendRequest');


const ttCapabilityCode = section(
  'function messengerApiConnectionServiceSupportsProfile(',
  'async function sendMessengerApiProfileRequest(',
);
const ttChatProfile = {
  id: 'tt-chat-profile', mode: 'cc', api: 'custom_openai_responses', name: 'TT Chat Profile',
  model: 'tt-chat-model', 'api-url': 'https://tt-chat.example/v1', 'secret-id': 'tt-chat-secret',
  proxy: 'TT Proxy',
};
const ttTextProfile = {
  id: 'tt-text-profile', mode: 'tc', api: 'ooba', name: 'TT Text Profile',
  model: 'tt-text-model', 'api-url': 'https://tt-text.example/v1', 'secret-id': 'tt-text-secret',
};
const ttChatTarget = {
  schemaVersion: 1, kind: 'tauritavenn.modelTarget', id: 'tt-chat-target', mode: 'cc',
  api: 'custom_openai_responses', name: 'TT Saved Chat Model', model: 'tt-target-chat-model',
  'custom-api-format': 'openai_responses',
  'api-url': 'https://tt-target-chat.example/v1',
  secretRef: { key: 'api_key_custom', id: 'tt-target-chat-secret' },
  adapterHints: { claudePromptCaching: 'enabled', openaiResponsesMode: 'websocket' },
};
const ttTextTarget = {
  schemaVersion: 1, kind: 'tauritavenn.modelTarget', id: 'tt-text-target', mode: 'tc',
  api: 'ooba', name: 'TT Saved Text Model', model: 'tt-target-text-model',
  'api-url': 'https://tt-target-text.example/v1',
  secretRef: { key: 'api_key_ooba', id: 'tt-target-text-secret' },
};
const ttSelectionState = {
  apiMode: 'profile', apiProfileId: ttChatTarget.id, apiProfileKind: 'modelTarget', apiProfileStatus: '',
};
let ttServiceCalls = [];
let ttChatProcessArgs = null;
let ttTextProcessArgs = null;
const ttContext = {
  CONNECT_API_MAP: profileCatalogContext.CONNECT_API_MAP,
  extensionSettings: {
    disabledExtensions: [],
    connectionManager: {
      profiles: [ttChatProfile, ttTextProfile],
      modelTargets: [ttChatTarget, ttTextTarget],
    },
    proxies: [{ name: 'TT Proxy', url: 'https://tt-proxy.example', password: 'tt-proxy-secret' }],
  },
  ChatCompletionService: {
    processRequest: (...args) => {
      ttChatProcessArgs = args;
      return Promise.resolve({ content: 'chat-service-fallback' });
    },
  },
  TextCompletionService: {
    processRequest: (...args) => {
      ttTextProcessArgs = args;
      return Promise.resolve({ content: 'text-service-fallback' });
    },
  },
};
const ttService = {
  getAllowedTypes() {
    return { openai: 'Chat Completion' };
  },
  isProfileSupported(profile) {
    if (!profile || !profile.api) return false;
    const apiMap = ttContext.CONNECT_API_MAP[profile.api];
    if (!apiMap || !Object.hasOwn(this.getAllowedTypes(), apiMap.selected)) return false;
    return !!apiMap.source;
  },
  getSupportedProfiles() {
    return ttContext.extensionSettings.connectionManager.profiles.filter(profile => this.isProfileSupported(profile));
  },
  sendRequest(profileId, prompt, maxTokens, custom, overridePayload) {
    ttServiceCalls.push({ profileId, prompt, maxTokens, custom, overridePayload });
    const profile = ttContext.extensionSettings.connectionManager.profiles.find(item => item.id === profileId);
    if (!profile) throw new Error('Profile not found (ID: ' + profileId + ')');
    if (!this.isProfileSupported(profile)) throw new Error('API type is not supported');
    return Promise.resolve({ content: 'connection-manager-service' });
  },
};
ttContext.ConnectionManagerRequestService = ttService;
const ttProfileAdapterApi = new Script(
  '(() => {' + profileCatalogCode + '\n' + profileLabelCode + '\n' + ttCapabilityCode + '\n' +
    profileRequestCode + '\n' + selectedProfileCode +
    '\nreturn { getMessengerApiProfileCatalog, getMessengerApiProfileKind, getSelectedMessengerApiProfile, messengerApiConnectionServiceSupportsProfile, sendMessengerApiProfileRequest };})()',
  { filename: 'tauritavern-2.4-connection-profile-transport-test.js' },
).runInNewContext({
  state: ttSelectionState,
  getTavernContext: () => ttContext,
  persistMessengerApiSettings: () => {},
  HOST_WIN: {},
  SCRIPT_WIN: {},
});

const ttCatalog = ttProfileAdapterApi.getMessengerApiProfileCatalog(ttContext);
assert.equal(ttCatalog.available, true);
assert.deepEqual(Array.from(ttCatalog.profiles, item => item.id), ['tt-chat-profile', 'tt-text-profile']);
assert.deepEqual(Array.from(ttCatalog.modelTargets, item => item.id), ['tt-chat-target', 'tt-text-target'],
  'TauriTavern Save Model Only entries must be read separately from Connection Profiles');
assert.equal(ttCatalog.totalProfiles, 4);
assert.equal(ttCatalog.sourcePath,
  'context.extensionSettings.connectionManager.profiles + context.extensionSettings.connectionManager.modelTargets');
assert.equal(ttProfileAdapterApi.getMessengerApiProfileKind(ttChatTarget, ttContext), 'chat');
assert.equal(ttProfileAdapterApi.getMessengerApiProfileKind(ttTextTarget, ttContext), 'text');
assert.deepEqual(Array.from(ttService.getSupportedProfiles(), item => item.id), ['tt-chat-profile'],
  'TauriTavern 2.4.0 ConnectionManagerRequestService must expose only OpenAI profiles');
assert.equal(ttProfileAdapterApi.messengerApiConnectionServiceSupportsProfile(
  ttService, ttChatProfile, profileCatalogContext.CONNECT_API_MAP['custom_openai_responses'], 'profile'), true);
assert.equal(ttProfileAdapterApi.messengerApiConnectionServiceSupportsProfile(
  ttService, ttTextProfile, profileCatalogContext.CONNECT_API_MAP['ooba'], 'profile'), false,
  'Text Completion must not be sent through TauriTavern 2.4.0 OpenAI-only ConnectionManagerRequestService');
assert.equal(ttProfileAdapterApi.messengerApiConnectionServiceSupportsProfile(
  ttService, ttChatTarget, profileCatalogContext.CONNECT_API_MAP['custom_openai_responses'], 'modelTarget'), false,
  'Save Model Only items must never be sent through ConnectionManagerRequestService.getProfile');

const selectedTtModel = ttProfileAdapterApi.getSelectedMessengerApiProfile(ttContext);
assert.equal(selectedTtModel.profile.id, 'tt-chat-target');
assert.equal(selectedTtModel.itemKind, 'modelTarget');
assert.equal(selectedTtModel.apiMap.source, 'custom');
assert(source.includes('HOST_WIN.localStorage.getItem(API_PROFILE_KIND_KEY)'),
  'Selected profile/model-target kind must be restored after a reload');
assert(source.includes('HOST_WIN.localStorage.setItem(API_PROFILE_KIND_KEY'),
  'Selected profile/model-target kind must be persisted separately from its ID');

const savedSelectionId = ttSelectionState.apiProfileId;
const savedSelectionKind = ttSelectionState.apiProfileKind;
const unavailableSelection = ttProfileAdapterApi.getSelectedMessengerApiProfile({ extensionSettings: {} });
assert.equal(unavailableSelection, null);
assert.equal(ttSelectionState.apiProfileId, savedSelectionId,
  'A temporarily unavailable Connection Manager must not clear the selected item ID');
assert.equal(ttSelectionState.apiProfileKind, savedSelectionKind,
  'A temporarily unavailable Connection Manager must not reset the selected item kind');

ttServiceCalls = [];
const ttChatProfileResult = await ttProfileAdapterApi.sendMessengerApiProfileRequest(
  ttContext, ttChatProfile, profileCatalogContext.CONNECT_API_MAP['custom_openai_responses'],
  [{ role: 'user', content: 'hello' }], 256, { stream: false }, { model: 'tt-chat-override' },
);
assert.equal(ttChatProfileResult.content, 'connection-manager-service');
assert.equal(ttServiceCalls.length, 1);
assert.equal(ttServiceCalls[0].profileId, 'tt-chat-profile',
  'A supported OpenAI Connection Profile may use the native request service');

const ttTextProfileResult = await ttProfileAdapterApi.sendMessengerApiProfileRequest(
  ttContext, ttTextProfile, profileCatalogContext.CONNECT_API_MAP['ooba'],
  'hello', 192, { stream: false }, { model: 'tt-text-override' },
);
assert.equal(ttTextProfileResult.content, 'text-service-fallback');
assert.equal(ttServiceCalls.length, 1,
  'An unsupported Text Completion profile must bypass the OpenAI-only request service');
assert.equal(ttTextProcessArgs[0].api_type, 'ooba');
assert.equal(ttTextProcessArgs[0].api_server, 'https://tt-text.example/v1');
assert.equal(ttTextProcessArgs[0].model, 'tt-text-override');

const ttChatTargetResult = await ttProfileAdapterApi.sendMessengerApiProfileRequest(
  ttContext, ttChatTarget, profileCatalogContext.CONNECT_API_MAP['custom_openai_responses'],
  [{ role: 'user', content: 'hello' }], 256,
  { stream: false, profileKind: 'modelTarget' },
  { secret_id: 'resolved-tt-target-secret' },
);
assert.equal(ttChatTargetResult.content, 'chat-service-fallback');
assert.equal(ttServiceCalls.length, 1,
  'A TauriTavern model target must bypass ConnectionManagerRequestService even when its API is OpenAI');
assert.equal(ttChatProcessArgs[0].secret_id, 'resolved-tt-target-secret');
assert.equal(ttChatProcessArgs[0].custom_claude_prompt_caching, true);
assert.equal(ttChatProcessArgs[0].custom_openai_responses_websocket, true);
assert.equal(ttChatProcessArgs[0].custom_url, 'https://tt-target-chat.example/v1');
assert.equal(ttChatProcessArgs[0].custom_api_format, 'openai_responses',
  'TauriTavern custom OpenAI Responses model targets must preserve their saved protocol format');

const ttTextTargetResult = await ttProfileAdapterApi.sendMessengerApiProfileRequest(
  ttContext, ttTextTarget, profileCatalogContext.CONNECT_API_MAP['ooba'],
  'hello', 192, { stream: false, profileKind: 'modelTarget' }, { secret_id: 'resolved-tt-text-target-secret' },
);
assert.equal(ttTextTargetResult.content, 'text-service-fallback');
assert.equal(ttServiceCalls.length, 1);
assert.equal(ttTextProcessArgs[0].api_server, 'https://tt-target-text.example/v1');
assert.equal(ttTextProcessArgs[0].secret_id, 'resolved-tt-text-target-secret');

statusState.apiMode = 'profile';
selectedProfile = { profile: ttChatTarget, itemKind: 'modelTarget' };
const ttTargetStatus = getStatusRequest(ttContext, { secretId: 'resolved-tt-target-secret' });
assert.equal(ttTargetStatus.body.secret_id, 'resolved-tt-target-secret');
assert.equal(ttTargetStatus.body.custom_claude_prompt_caching, true);
assert.equal(ttTargetStatus.body.custom_openai_responses_websocket, true,
  'Model target adapter hints must also be included when enumerating models');

console.log('PASS: Chat/Text Connection Profile discovery and labels, model catalog routing, Secret Vault provider isolation, stale-response guards, custom API CRUD, and Messenger-only generation routing.');
