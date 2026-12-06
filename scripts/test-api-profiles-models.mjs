import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { Script } from 'node:vm';

const manifest = JSON.parse(await readFile(new URL('../channels/test.json', import.meta.url), 'utf8'));
const release = JSON.parse(await readFile(new URL('../core/v0.3.76/release.json', import.meta.url), 'utf8'));
const source = await readFile(new URL('../core/v0.3.76/Freesia-Messenger.js', import.meta.url), 'utf8');
const stable = JSON.parse(await readFile(new URL('../latest.json', import.meta.url), 'utf8'));

assert.equal(manifest.latest_version, '0.3.76');
assert.equal(manifest.release.version, '0.3.76');
assert.equal(release.version, '0.3.76');
assert.equal(release.source_path, 'core/v0.3.76/Freesia-Messenger.js');
assert.equal(manifest.release.source_commit, release.source_commit);
assert.equal(manifest.release.sha256, release.sha256);
assert.equal(manifest.release.size_bytes, release.size_bytes);
assert.equal(release.sha256, createHash('sha256').update(source, 'utf8').digest('hex'));
assert.equal(release.size_bytes, Buffer.byteLength(source, 'utf8'));
assert.equal(stable.latest_version, '0.3.70', 'Stable pointer must remain unchanged');
assert(manifest.adoptable_releases.length <= 10, 'Test rollback list must stay within ten releases');
assert(manifest.adoptable_releases.some(item => item.version === '0.3.75'), 'Previous Test v0.3.75 must remain adoptable');
assert(!manifest.adoptable_releases.some(item => item.version === '0.3.69'), 'Oldest unpinned Test snapshot should be dropped to retain the ten-release cap');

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

const settingsHomeCode = section('function renderSettingsHome()', 'function renderSettingsSubpage(title, body)');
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
const settingsClickCode = section('function handleRootClick(event)', 'function handleRootChange(event)');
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


const profileCatalogCode = section('function extensionSettingsForMessengerProfile(', 'async function sendMessengerApiProfileRequest(');
const profileCatalogApi = new Script(
  '(() => {' + profileCatalogCode + '\nreturn { getMessengerApiProfileKind, getMessengerApiProfileCatalog };})()',
  { filename: 'api-profile-catalog-test.js' },
).runInNewContext({ getTavernContext: () => null, HOST_WIN: {}, SCRIPT_WIN: {} });
const chatProfile = { id: 'cc1', mode: 'cc', api: 'openai:custom', name: 'Chat API', model: 'chat-model' };
const textProfile = { id: 'tc1', mode: 'tc', api: 'textgenerationwebui:ooba', name: 'Text API', model: 'text-model' };
const unsupportedProfile = { id: 'legacy', mode: 'tc', api: 'kobold', name: 'Unsupported' };
const profileCatalogContext = {
  CONNECT_API_MAP: {
    'openai:custom': { selected: 'openai', source: 'custom' },
    'textgenerationwebui:ooba': { selected: 'textgenerationwebui', type: 'ooba' },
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
assert.equal(profileLabelApi(chatProfile, profileCatalogContext), 'Chat Completion · Chat API · chat-model');
assert.equal(profileLabelApi(textProfile, profileCatalogContext), 'Text Completion · Text API · text-model');

const profileRequestCode = section(
  'async function sendMessengerApiProfileRequest(',
  'function normalizeMessengerModelCatalog(',
);
const profileRequestApi = new Script(
  '(() => {' + profileCatalogCode + '\\n' + profileRequestCode +
    '\\nreturn sendMessengerApiProfileRequest;})()',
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
}, chatRequestProfile, profileCatalogContext.CONNECT_API_MAP['openai:custom'],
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
}, textRequestProfile, profileCatalogContext.CONNECT_API_MAP['textgenerationwebui:ooba'],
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
    { ...textRequestProfile, 'api-url': '' }, profileCatalogContext.CONNECT_API_MAP['textgenerationwebui:ooba'], 'hello', 128),
  /不会借用酒馆当前 Text Completion 服务器地址/,
);

const selectedProfileCode = section(
  'function getSelectedMessengerApiProfile(',
  'function getMessengerApiProfileSecretKey(',
);
const selectedProfileApi = new Script(
  '(() => {' + profileCatalogCode + '\\n' + profileLabelCode + '\\n' + selectedProfileCode +
    '\\nreturn getSelectedMessengerApiProfile;})()',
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
selectedProfile = { profile: { id: 'p1', api: 'openai:custom', 'api-url': 'https://profile.example/v1', 'secret-id': 'profile-secret', proxy: 'Profile Proxy' } };
const profileStatusContext = {
  CONNECT_API_MAP: { 'openai:custom': { selected: 'openai', source: 'custom' } },
  extensionSettings: { proxies: [{ name: 'Profile Proxy', url: 'https://proxy.example', password: 'proxy-secret' }] },
};
const profileStatus = getStatusRequest(profileStatusContext, { secretId: 'resolved-chat-secret' });
assert.equal(profileStatus.body.secret_id, 'resolved-chat-secret', 'Resolved profile secret must override the stored ID only for this request');
assert.equal(profileStatus.body.reverse_proxy, 'https://proxy.example');
assert.equal(profileStatus.body.custom_url, 'https://profile.example/v1');
const profileStatusDefault = getStatusRequest(profileStatusContext);
assert.equal(profileStatusDefault.body.secret_id, 'profile-secret', 'Without an override, preserve the profile secret ID');

selectedProfile = { profile: {
  id: 'p2', api: 'textgenerationwebui:ooba', 'api-url': 'https://text.example/v1', 'secret-id': 'text-secret',
} };
const textStatus = getStatusRequest({
  CONNECT_API_MAP: { 'textgenerationwebui:ooba': { selected: 'textgenerationwebui', type: 'ooba' } },
}, { secretId: 'resolved-text-secret' });
assert.equal(textStatus.path, '/api/backends/text-completions/status');
assert.equal(textStatus.body.api_server, 'https://text.example/v1');
assert.equal(textStatus.body.api_type, 'ooba');
assert.equal(textStatus.body.secret_id, 'resolved-text-secret',
  'Text Completion profiles must use their own server URL, API type and resolved secret');

selectedProfile = { profile: { id: 'p3', api: 'textgenerationwebui:ooba', 'api-url': '' } };
assert.throws(() => getStatusRequest({
  CONNECT_API_MAP: { 'textgenerationwebui:ooba': { selected: 'textgenerationwebui', type: 'ooba' } },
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
  '(() => {' + refreshCode + '\\nreturn refreshMessengerApiModels;})()',
  { filename: 'api-profile-model-refresh-without-request-service-test.js' },
).runInNewContext({
  state: profileRefreshState,
  getTavernContext: () => profileRefreshContext,
  getMessengerApiSourceKey: () => 'profile:cc1',
  getSelectedMessengerApiProfile: () => ({ profile: chatRequestProfile, apiMap: profileCatalogContext.CONNECT_API_MAP['openai:custom'] }),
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

console.log('PASS: Chat/Text Connection Profile discovery and labels, model catalog routing, Secret Vault provider isolation, stale-response guards, custom API CRUD, and Messenger-only generation routing.');
