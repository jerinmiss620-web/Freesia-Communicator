import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Script, runInNewContext } from 'node:vm';

const manifest = JSON.parse(await readFile(new URL('../channels/test.json', import.meta.url), 'utf8'));
const version = manifest.latest_version;
const core = await readFile(new URL('../' + manifest.release.source_path, import.meta.url), 'utf8');
const moduleSource = await readFile(new URL('../src/contacts-runtime.js', import.meta.url), 'utf8');
new Script(core, { filename: 'Freesia-Messenger-v' + version + '.js' });
new Script(moduleSource, { filename: 'contacts-runtime.js' });
assert(core.includes('Freesia Messenger · 通讯侠 · v' + version));
assert(core.includes("version: '" + version + "'"));
assert(core.includes("name: '联系人', english: 'CONTACTS'"), 'Contacts must be on phone home alongside Messages');
assert(core.includes("subtitle: '私聊 · 会话记录'"), 'Messages home tile must not repeat the Contacts app name');
assert(core.includes("subtitle: '人物资料 · 独立通讯'"), 'Contacts home tile must describe its purpose without repeating its title');
assert(core.includes('当前聊天的独立通讯人物档案，不修改原始角色卡。'), 'Contacts page copy must describe isolated contact records');
assert(core.includes('>AI 提取人物</button>'), 'AI extraction action label must be concise');
assert(core.includes('＋ 手动创建</button>'), 'Manual contact action label must be concise');
assert(core.includes('min-height:30px;padding:5px 10px;'), 'Contact actions must use compact button dimensions');
assert(core.includes('font-size:max(var(--fm-font-cn-min),12px);line-height:1.35;'), 'Contact action labels must use compact typography');
assert(core.includes('data-fm-app="${key}"'), 'Home tiles continue using a single source of truth');
assert(core.includes('function renderContacts()'), 'Contacts detail page must be included');
assert(core.includes('function getContactsContext()'), 'Contacts must resolve the active chat independently from single-character messaging');
assert(core.includes('contactHistoryPromptContent(item, info.userName, info.characterName)'), 'The outgoing contact prompt must use the same full-text formatter as preview');
assert(core.includes('contactFilterMessageText(') && core.includes('contactFilterHistoryMessages('), 'Chat extraction must apply local draft filtering before batching');
assert(core.includes('CONTACT_HISTORY_MAX_BATCH_CHARS') && core.includes('CONTACT_HISTORY_MAX_CHUNK_CHARS'), 'Long chat history must be batched by total text size and split without truncation');
assert(!core.includes('contactClipPromptText(item.mes, 1200)'), 'Contact chat messages must not be hard-clipped to 1200 characters');
assert(core.includes('data-fm-contact-filter-enabled') && core.includes('data-fm-contact-filter-rules'), 'The source page must expose built-in and custom local filters');
assert(core.includes('data-fm-action=\"contact-preview-open\"'), 'The Core must expose the extraction preview action');
assert(core.includes('const info = getContactsContext();'), 'Contacts rendering and extraction must use the contacts-specific context');
assert(!moduleSource.includes('getMessageContext()'), 'Contacts list and extraction must not be blocked by the single-character message guard');
assert(core.includes('function renderGroupContactMessagesList(context, groupName)'), 'Group chats must show their independent contact conversations in the Messages app');
assert(core.includes('if (contactsInfo.ok && contactsInfo.isGroupChat)'), 'Group message lists must route to contact conversations');
const messageContextStart = core.indexOf('function getMessageContext()');
const messageContextEnd = core.indexOf('// Build an isolated prompt', messageContextStart);
const messageContextSource = core.slice(messageContextStart, messageContextEnd);
assert(messageContextSource.indexOf('const selectedContactId') < messageContextSource.indexOf('if (isGroupChat && !selectedContactId)'), 'Group chats may open an explicitly selected independent contact conversation');
assert(core.includes('data-fm-action="contact-ai"'), 'AI extraction must require a deliberate user action');
assert(core.includes('data-fm-contact-source="characterCard"') && core.includes('data-fm-contact-source="chatHistory"'), 'AI extraction must offer explicit source selection');
assert(core.includes('data-fm-contact-source="memorySummary"') && core.includes('data-fm-contact-source="triggeredWorldInfo"') && core.includes('data-fm-contact-source="manualNotes"'), 'All optional extraction sources must be individually selectable');
assert(core.includes("contactsSourceDraft: { characterCard: false, chatHistory: false"), 'Every extraction source must default to unchecked');
assert(core.includes('data-fm-contact-chat-range') && core.includes('最近 30 条消息') && core.includes('完整聊天记录') && core.includes('指定楼层范围'), 'Chat history must support recent, full and selected floor ranges');
assert(core.includes('data-fm-contact-floor-start') && core.includes('data-fm-contact-floor-end'), 'Selected floor range must expose start and end inputs');
assert(core.includes('contactSelectHistoryMessages(availableMessages, chatRange') && core.includes('contactHistoryBatches(filteredMessages, chatRange'), 'Extraction must select the requested raw range, filter it locally, then batch only the selected filtered messages');
assert(core.includes("target.matches?.('[data-fm-contact-chat-range]')"), 'Changing the range selector must reveal or hide the floor inputs');
assert(core.includes('function contactHistoryPromptContent(') && core.includes("'【第 ' + floor + ' 楼' + part + '】\\n'"), 'Chat history prompts must retain original floor numbers and chunk labels');
assert(core.includes('本次聊天证据仅来自酒馆原始楼层第 ') && core.includes('0-based，包含起止楼层'), 'The extraction prompt must explicitly constrain conclusions to the selected zero-based floors');
assert(core.includes("const includeStoryContext = contactExtractor ? false : options.includeStoryContext !== false;"), 'Contact extraction must not inherit the default full story context');
assert(core.includes('const includeCharacterCard = contactExtractor ? !!contactSources.characterCard : includeStoryContext;'), 'Role-card fields must be opt-in');
assert(core.includes('const includeChatHistory = contactExtractor ? !!contactSources.chatHistory : includeStoryContext;'), 'Chat history must be opt-in');
assert(core.includes('const includeTriggeredWorldInfo = contactExtractor ? !!contactSources.triggeredWorldInfo : includeStoryContext;'), 'Triggered worldbook lookup must be opt-in');
assert(core.includes('const includeMemorySummary = contactExtractor ? !!contactSources.memorySummary : includeStoryContext;'), 'Memory summary must be opt-in');
assert(core.includes("const rawChat = contactExtractor\n      ? (includeChatHistory && Array.isArray(options.chatMessages) ? options.chatMessages : [])"), 'Contact extraction must use only the explicitly supplied chat slice');
assert(core.includes("const memorySummary = includeMemorySummary ? (context.extensionPrompts?.['1_memory']?.value || '') : '';"), 'Memory must not be read unless selected');
assert(core.includes('if (includeTriggeredWorldInfo)'), 'Worldbook scanning must not run unless selected');
assert(core.includes('contactExtractor && contactSources.manualNotes && options.manualNotes'), 'Manual notes must only be sent when selected');
assert(core.includes('contactExtractor && options.previousContactFindings'), 'Full-history chunks must carry forward only extracted candidate notes');
assert(core.includes('不使用 Main Prompt、预设、其他扩展提示或未触发世界书'), 'Extraction must explicitly exclude Main Prompt, presets and untriggered worldbooks');
assert(core.includes('本地使用当前完整聊天匹配触发词；只发送命中条目，不发送聊天原文或未触发的全局世界书'), 'Worldbook source must send only matched entries, not raw chat or untriggered global entries');
assert(!core.includes('必须同时勾选聊天记录'), 'Triggered worldbook must remain an independent source');
assert(core.includes('const worldInfoMessages = draft.triggeredWorldInfo ? currentChatMessages : [];'), 'Worldbook scanning must work independently of chat-history selection');
assert(core.includes('worldInfoMessages: draft.triggeredWorldInfo && firstBatch ? worldInfoMessages : []'), 'Worldbook trigger messages must be supplied only to the first extraction batch');
assert(core.includes('const worldInfoItems = contactExtractor\n      ? (includeTriggeredWorldInfo && Array.isArray(options.worldInfoMessages) ? options.worldInfoMessages : [])'), 'Worldbook scanning must use a separate local trigger input');
assert(core.includes('const rawChat = contactExtractor\n      ? (includeChatHistory && Array.isArray(options.chatMessages) ? options.chatMessages : [])'), 'Raw chat must only enter the AI prompt when chat history is selected');
assert(core.includes("state.contactsPage = 'extracting'") && core.includes('正在扫描第 '), 'Long scans must expose progress');
assert(core.includes('contactSafeSlice(text, maxLength)'), 'Prompt clipping must preserve Unicode code points');
assert(core.includes('message.content = contactNormalizeUnicode(message.content);'), 'Every outgoing prompt message must be normalized to well-formed Unicode');
assert(core.includes('原始范围 ') && core.includes('系统、隐藏、已删除和空白消息会跳过'), 'Empty floor ranges must explain the raw floor mapping and exclusion rules');
const moduleBlock = moduleSource.slice(moduleSource.indexOf('function getContactsRecord(')).trim();
assert(moduleBlock.length > 0 && core.includes(moduleBlock), 'Standalone contacts source must match the implementation bundled into Core');
assert(core.includes('data-fm-action="contact-adopt"'), 'AI candidates must require manual confirmation');
assert(core.includes('data-fm-action="contact-start"'), 'Contacts must start a real conversation');
assert(core.includes("const contactExtractor = options.identityMode === 'contacts-extraction'"));
assert(core.includes("identityMode: 'contacts-extraction',") && core.includes('structured: true,'), 'Extraction must emit structured output without speaker prefill');
assert(core.includes('const candidates = result.contacts.slice(0, 24).map(contactCompact)') && core.includes('}).slice(0, 12);'), 'Segment candidates and final contacts must remain bounded');
assert(core.includes('record.contactId'), 'Custom conversations must remain separate from legacy char messages');
assert(core.includes('context.chatMetadata[CONTACTS_DATA_KEY] = store'), 'Contacts must save into a separate metadata key');
assert(core.includes('context.chatMetadata[CHAT_DATA_KEY] = record'), 'Existing character messages must keep the original key');
assert(core.includes("if ((latestInfo.contact?.id || null) !== replyingToContactId)"), 'Do not write replies into a different conversation');
assert(core.includes('state.activeContactId = null;') && core.includes('state.contactsExtracting = false;'), 'Switching chats must reset active contacts');
assert(core.includes('const contactsWereExtracting = state.contactsExtracting;') && core.includes('|| contactsWereExtracting ||'), 'Switching chats must stop in-flight contact extraction');
assert(core.includes("if (!info.ok || info.contact || typeof info.context.generateRaw !== 'function')"), 'Automated proactive contact must not start without contact-level opt in');
assert.match(core, /fm-message-stream \{[^\n]*scrollbar-gutter: stable both-edges;[^\n]*padding: 10px 4px 14px/);
assert.match(core, /fm-app-view\.fm-messages-view\.fm-messages-conversation \{ padding-right: 0; padding-left: 0; \}/);
assert.match(core, /fm-message-composer \{[^\n]*padding: 8px 15px 4px/);
assert(core.includes('@supports (-webkit-touch-callout: none)'), 'iOS must receive a dedicated overlay-scrollbar inset');
assert(core.includes('@media (max-width: 821px) and (any-pointer: coarse)'), 'iOS inset must be limited to touch-sized viewports');
assert.match(core, /fm-message-stream \{ padding: 10px 15px 14px; \}/, 'iOS message stream must restore 15px side insets');
assert.match(core, /fm-message-bubble-wrap \{ max-width: 95%; \}/);
assert.match(core, /fm-message-row\.is-user \.fm-message-bubble-wrap \{ max-width: 94%; \}/);
assert(core.includes('class="fm-message-send-button'), 'Send button retained');
assert(core.includes('class="fm-message-scroll-bottom'), 'Return-to-bottom button retained');

const storage = { chatMetadata: {}, saveMetadata: async () => {} };
const sandbox = { CONTACTS_DATA_KEY: 'contacts', CHAT_DATA_KEY: 'legacy', state: { generationEpoch: 0, destroyed: false }, getTavernContext: () => storage, Date, console };
runInNewContext(moduleSource + '\nglobalThis.exportsForTest = {getContactsRecord,contactCompact,contactConversation,saveContactsRecord,contactSourceDefaults,getContactHistoryMessages,contactHistoryBatches,contactNormalizeUnicode,contactSafeSlice,contactClipPromptText,contactFilterDefaults,contactCompileCustomRules,contactFilterMessageText,contactFilterHistoryMessages,contactSelectHistoryMessages,contactSplitText,contactSplitHistoryMessage,contactHistoryPromptContent,contactHistorySkipReason,getContactHistoryPreview,mergeContactCandidateLists,contactPromptFindings,getContactsContext,extractContactCandidates};', sandbox);
const methods = sandbox.exportsForTest;

const astral = String.fromCodePoint(0x1F642);
assert.equal(methods.contactNormalizeUnicode('\uD83D'), '\uFFFD', 'A lone high surrogate must be replaced before request serialization');
assert.equal(methods.contactNormalizeUnicode('\uDE42'), '\uFFFD', 'A lone low surrogate must be replaced before request serialization');
assert.equal(methods.contactNormalizeUnicode('\uD83D\uDE42'), astral, 'A valid surrogate pair must remain unchanged');
const literalEscape = '\\uD83D';
assert.equal(methods.contactNormalizeUnicode(literalEscape), literalEscape, 'Literal backslash-u text must remain unchanged');
assert.equal(JSON.parse(JSON.stringify(methods.contactNormalizeUnicode('\uD83D'))), '\uFFFD', 'Normalized text must round-trip through JSON');
assert.equal(methods.contactSafeSlice('a'.repeat(1199) + astral + 'tail', 1200), 'a'.repeat(1199), 'Text clipping must never split a surrogate pair');
assert.equal(methods.contactCompact({ name: 'a'.repeat(64) + astral }).name, 'a'.repeat(64), 'Contact field limits must not split emoji');
const sparseHistory = methods.getContactHistoryMessages({ chat: [
  { mes: 'hidden floor', is_hidden: true },
  { mes: 'visible floor two', name: 'Alpha' },
  { mes: 'system floor', is_system: true },
  { mes: 'visible floor four', name: 'Beta' },
] });
assert.deepEqual(Array.from(sparseHistory, item => item.floor), [1, 3], 'Filtered messages must retain their original zero-based raw floor indices');
assert.deepEqual(Array.from(methods.contactHistoryBatches(sparseHistory, 'range', 1, 1)[0], item => item.floor), [1], 'Range selection must use original zero-based raw floor indices');
assert.equal(methods.contactHistoryBatches(sparseHistory, 'range', 0, 0).length, 0, 'A range containing only hidden messages must be rejected as empty');
const clipStart = core.indexOf('  function clipPromptText(');
const clipEnd = core.indexOf('\n  }', clipStart) + 4;
assert(clipStart >= 0 && clipEnd > clipStart, 'Prompt clipping helper must be locatable for direct regression testing');
const clipSandbox = { contactNormalizeUnicode: methods.contactNormalizeUnicode, contactSafeSlice: methods.contactSafeSlice, contactClipPromptText: methods.contactClipPromptText };
runInNewContext(core.slice(clipStart, clipEnd) + '\nglobalThis.clipPromptText = clipPromptText;', clipSandbox);
assert.equal(clipSandbox.clipPromptText('a'.repeat(1199) + astral + 'tail', 1200), 'a'.repeat(1199) + '\n（内容已截断）', 'Prompt clipping must back off instead of splitting an emoji');
const groupStorage = {
  chatMetadata: {},
  groupId: 'simulator-group',
  groupName: '多人模拟器',
  name1: 'User',
  chat: [{ mes: '甲：大家在客厅集合。', name: '甲' }, { mes: '乙：我马上来。', name: '乙' }],
};
const groupSandbox = {
  CONTACTS_DATA_KEY: 'contacts',
  CHAT_DATA_KEY: 'legacy',
  state: { generationEpoch: 0, destroyed: false },
  getTavernContext: () => groupStorage,
  Date,
  console,
};
runInNewContext(moduleSource + '\n globalThis.exportsForTest = {getContactsContext};', groupSandbox);
const groupInfo = groupSandbox.exportsForTest.getContactsContext();
assert.equal(groupInfo.ok, true, 'Contacts must remain available in group/simulator chats');
assert.equal(groupInfo.isGroupChat, true);
assert.equal(groupInfo.characterName, '多人模拟器');
assert.equal(groupInfo.context, groupStorage);
assert.equal(groupInfo.userName, 'User');

// Exercise the actual Contacts renderer with existing chat metadata. The previous
// test suite only syntax-checked this page and missed a block-scoped helper error.
const renderDetail = { classList: { remove() {} }, innerHTML: '' };
const renderView = {
  classList: { remove() {} },
  querySelector() {
    return { setAttribute() {}, querySelector() { return { textContent: '' }; } };
  },
};
const renderRoot = {
  classList: { remove() {} },
  querySelector(selector) {
    if (selector === '[data-fm-view="app"]') return renderView;
    if (selector === '[data-fm-app-detail]') return renderDetail;
    return null;
  },
};
const renderStorage = {
  chatMetadata: {
    contacts: {
      version: 1,
      contacts: [{ id: 'saved-contact-1', name: '原有联系人', identity: '已保存的人物' }],
      conversations: {},
    },
  },
  groupId: 'simulator-group',
  groupName: '多人模拟器',
  name1: 'User',
  chat: [],
};
const renderSandbox = {
  CONTACTS_DATA_KEY: 'contacts',
  CHAT_DATA_KEY: 'legacy',
  state: {
    generationEpoch: 0,
    destroyed: false,
    currentApp: 'contacts',
    contactsPage: 'list',
    contactsSelectedId: null,
    contactsCandidates: [],
    contactsExtracting: false,
    contactsError: '',
    root: renderRoot,
  },
  getTavernContext: () => renderStorage,
  escapeHtml: value => String(value ?? ''),
  displayHtml: value => String(value ?? ''),
  getInitial: value => String(value || '').slice(0, 1),
  extensionBusy: () => false,
  ICONS: { sparkle: '*' },
  Date,
  console,
};
runInNewContext(moduleSource + '\n globalThis.exportsForTest = {renderContacts};', renderSandbox);
const renderContactsForTest = renderSandbox.exportsForTest.renderContacts;
assert.doesNotThrow(() => renderContactsForTest(), 'Contacts list must render without a ReferenceError');
assert.match(renderDetail.innerHTML, /原有联系人/, 'Previously saved contacts must remain visible');
assert.match(renderDetail.innerHTML, /AI 提取人物/, 'Contacts actions must render with the saved list');
assert.equal(renderStorage.chatMetadata.contacts.contacts[0].name, '原有联系人', 'Rendering must not alter stored contacts');

renderStorage.chatMetadata.contacts.contacts = [];
assert.doesNotThrow(() => renderContactsForTest(), 'An empty Contacts list must still render its empty state');
assert.match(renderDetail.innerHTML, /暂无联系人/, 'Empty state must be visible rather than a blank page');

renderSandbox.state.contactsPage = 'candidates';
renderSandbox.state.contactsCandidates = [{ name: '待确认人物', identity: '候选资料' }];
assert.doesNotThrow(() => renderContactsForTest(), 'AI candidate page must render without a ReferenceError');
assert.match(renderDetail.innerHTML, /待确认人物/, 'AI candidates must be displayed');

renderSandbox.state.contactsPage = 'sources';
renderStorage.chat = Array.from({ length: 80 }, (_, index) => ({ mes: 'floor ' + (index + 1), name: 'Simulator' }));
renderSandbox.state.contactsSourceDraft = {
  characterCard: false, chatHistory: true, chatRange: 'range',
  chatFloorStart: 31, chatFloorEnd: 65, chatPreviewOpen: true,
  memorySummary: false, triggeredWorldInfo: false, manualNotes: false, manualText: '',
};
assert.doesNotThrow(() => renderContactsForTest(), 'Source selection page must render the custom floor-range controls');
assert.match(renderDetail.innerHTML, /指定楼层范围/, 'The range selector must offer a custom floor range');
assert.match(renderDetail.innerHTML, /data-fm-contact-floor-start[^>]*value="31"/, 'The start-floor input must preserve its draft');
assert.match(renderDetail.innerHTML, /min="0" max="79" step="1" data-fm-contact-floor-end[^>]*value="65"/, 'The end-floor input must use zero-based limits and preserve its draft');
assert.match(renderDetail.innerHTML, /data-fm-action="contact-preview-open"/, 'Source selection must expose the extraction preview action');
assert.match(renderDetail.innerHTML, /实际提取内容预览/, 'Source selection must render the exact extraction preview');
assert.match(renderDetail.innerHTML, /第 31 楼/, 'Preview entries must display original zero-based floor numbers');
assert.match(renderDetail.innerHTML, /AI 实际收到/, 'Preview must distinguish the exact content sent to AI');
assert.match(renderDetail.innerHTML, /data-fm-contact-filter-enabled/, 'Contacts source page must expose the built-in draft filter toggle');
assert.match(renderDetail.innerHTML, /data-fm-contact-filter-rules/, 'Contacts source page must expose custom regex rules');
assert.match(renderDetail.innerHTML, /contact-filter-save/, 'Contacts source page must expose an explicit filter save action');

const sourceDefaults = methods.contactSourceDefaults();
for (const key of ['characterCard','chatHistory','memorySummary','triggeredWorldInfo','manualNotes']) assert.equal(sourceDefaults[key], false, key + ' must default to unchecked');
assert.equal(sourceDefaults.chatRange, 'recent');
assert.equal(sourceDefaults.chatFloorStart, '');
assert.equal(sourceDefaults.chatFloorEnd, '');
assert.equal(sourceDefaults.chatPreviewOpen, false);
const history = methods.getContactHistoryMessages({ chat: [
  { mes: 'visible assistant line', name: 'Simulator' },
  { mes: 'visible user line', is_user: true },
  { mes: 'system prompt', is_system: true },
  { mes: 'hidden line', is_hidden: true },
  { mes: 'deleted line', is_deleted: true },
  { mes: '   ' },
] });
assert.equal(history.length, 2, 'Only visible non-system chat messages may be scanned');
assert.equal(history[0].name, 'Simulator');
assert.deepEqual(Array.from(history, item => item.floor), [0, 1], 'Original zero-based floor numbers must survive filtering hidden, deleted and system messages');
const manyMessages = Array.from({ length: 50 }, (_, index) => ({ floor: index, mes: String(index) }));
const recentSelection = methods.contactSelectHistoryMessages(manyMessages, 'recent');
assert.equal(recentSelection.length, 30, 'Recent selection must be made before applying text filters');
assert.equal(recentSelection[0].floor, 20, 'Recent selection must match the preview source window');
assert.equal(recentSelection[29].floor, 49);
const fullBatches = methods.contactHistoryBatches(manyMessages, 'full');
assert.deepEqual(Array.from(fullBatches, batch => batch.length), [24,24,2], 'Full history must use bounded 24-message batches');
const recentBatches = methods.contactHistoryBatches(manyMessages, 'recent');
assert.equal(recentBatches.length, 1, 'Recent history remains one batch when its total text fits the budget');
assert.equal(recentBatches[0].length, 30);
assert.equal(recentBatches[0][0].mes, '20');
const rangeBatches = methods.contactHistoryBatches(manyMessages, 'range', 10, 40);
assert.deepEqual(Array.from(rangeBatches, batch => batch.length), [24, 7], 'A selected range longer than 24 messages must be chunked safely');
assert.equal(rangeBatches[0][0].floor, 10, 'The selected range must include its starting floor');
assert.equal(rangeBatches[1][6].floor, 40, 'The selected range must include its ending floor');
assert.equal(methods.contactHistoryBatches(manyMessages, 'range', 40, 10).length, 0, 'Reversed floor ranges must be rejected');
assert.equal(methods.contactHistoryBatches(manyMessages, 'range', 60, 70).length, 0, 'Ranges with no matching floors must return no batches');
assert.equal(methods.contactHistoryBatches(manyMessages, 'range', 0, 0)[0][0].floor, 0, 'Floor zero must be a valid selectable floor');
assert.equal(methods.contactHistoryBatches(manyMessages, 'range', 49, 49)[0][0].floor, 49, 'The last raw floor must remain selectable');
assert.equal(methods.contactHistoryBatches(manyMessages, 'range', -1, 0).length, 0, 'Negative floor indices must be rejected');
const preview = methods.getContactHistoryPreview({ chat: [
  { mes: 'floor zero content', name: 'Simulator' },
  { mes: 'hidden floor content', name: 'Simulator', is_hidden: true },
  { mes: 'system floor content', is_system: true },
  { mes: 'floor three content', is_user: true },
] }, 'range', 0, 3, 'User', 'Simulator');
assert.equal(preview.total, 4, 'Range preview must inspect every original raw floor, including filtered records');
assert.equal(preview.eligibleCount, 2, 'Range preview must count only messages eligible for AI');
assert.equal(preview.skippedCount, 2, 'Range preview must expose skipped messages');
assert.equal(preview.rows[0].floor, 0, 'Preview floor numbering must be zero-based');
assert.equal(preview.rows[0].promptContents[0], '【第 0 楼】\n【发言者：Simulator】\nfloor zero content', 'Preview must show the exact chat content sent to AI');
assert.equal(preview.rows[1].skipReason, '隐藏消息', 'Preview must identify hidden messages');
assert.equal(preview.rows[2].skipReason, '系统消息', 'Preview must identify system messages');
assert.equal(preview.rows[3].promptContents[0], '【第 3 楼】\n【发言者：User】\nfloor three content', 'Preview must use the same user speaker label as the AI prompt');
assert.equal(methods.contactClipPromptText('a'.repeat(1199) + String.fromCodePoint(0x1F642) + 'tail', 1200), 'a'.repeat(1199) + '\n（内容已截断）', 'The generic clipping helper must remain Unicode-safe for non-contact prompts');

const filterConfig = methods.contactFilterDefaults();
assert.equal(filterConfig.builtInEnabled, true, 'Built-in draft filters must be enabled by default');
const mixedDraftText = '前文\n<DrAfT>\n这是 XML 草稿，不应发送\n</dRaFt>\n中间正文\n<!-- DRAFT:\n这是注释草稿，也不应发送\n-->\n后文';
const filteredDraft = methods.contactFilterMessageText(mixedDraftText, filterConfig);
assert.equal(filteredDraft.skipReason, '', 'A message with visible text around drafts must remain eligible');
assert.match(filteredDraft.text, /前文/);
assert.match(filteredDraft.text, /中间正文/);
assert.match(filteredDraft.text, /后文/);
assert.doesNotMatch(filteredDraft.text, /XML 草稿|注释草稿/);
assert.equal(filteredDraft.removedBlocks, 2, 'Both built-in draft syntaxes must be removed');
const unclosedDraft = methods.contactFilterMessageText('正常正文\n<draft>未闭合草稿', filterConfig);
assert.match(unclosedDraft.skipReason, /未闭合/);
const unclosedComment = methods.contactFilterMessageText('正常正文 <!-- draft:没有闭合', filterConfig);
assert.match(unclosedComment.skipReason, /未闭合/);
assert.equal(unclosedComment.text, '', 'An unclosed HTML draft comment must fail closed');
assert.equal(unclosedDraft.text, '', 'An unclosed draft marker must fail closed instead of sending the message');
const customFilterConfig = { builtInEnabled: true, customRulesText: '/\\[private\\][\\s\\S]*?\\[\\/private\\]/gi' };
const customFiltered = methods.contactFilterMessageText('A [private]secret[/private] B', customFilterConfig);
assert.equal(customFiltered.text, 'A  B', 'User-defined regex rules must remove matching content');
assert.equal(customFiltered.customHits[0].hits, 1);
assert.equal(methods.contactCompileCustomRules('/(bad/gi').ok, false, 'Invalid custom regex must be rejected before extraction');

const longMessage = '长消息内容🙂\n'.repeat(3000);
const longSegments = methods.contactSplitHistoryMessage({ floor: 9, is_user: false, name: 'Simulator', mes: longMessage });
assert(longSegments.length > 1, 'A long message must be split into multiple complete segments');
assert.equal(longSegments.map(item => item.mes).join(''), longMessage.trim(), 'Chunking must preserve the entire normalized message without loss');
assert(longSegments.every(item => item.mes.length <= 8000), 'Each chunk must remain within the safe segment size');
assert.equal(longSegments[0].partIndex, 1);
assert.equal(longSegments[0].partCount, longSegments.length);
const longBatches = methods.contactHistoryBatches([{ floor: 9, is_user: false, name: 'Simulator', mes: longMessage }], 'full');
assert(longBatches.length > 1, 'A single oversized floor must be split across bounded AI batches');
assert.equal(longBatches.flat().map(item => item.mes).join(''), longMessage.trim(), 'Batched long history must remain lossless');
const longPreview = methods.getContactHistoryPreview({ chat: [{ mes: longMessage, name: 'Simulator' }] }, 'range', 0, 0, 'User', 'Simulator');
assert.equal(longPreview.rows[0].rawText, longMessage, 'Preview must show the complete original message, not a 3000-character preview clip');
assert.equal(longPreview.rows[0].promptContents.map(item => item.split('\n').slice(2).join('\n')).join(''), longMessage.trim(), 'Preview must expose every complete AI segment');
const mergedCandidates = methods.mergeContactCandidateLists(
  [{ name: 'Alpha', identity: '大学同学' }],
  [{ name: 'Alpha', personality: '外向' }, { name: 'Beta', identity: '同事' }],
);
assert.equal(mergedCandidates.length, 2, 'Same-name candidates must merge across batches');
assert.match(mergedCandidates[0].identity, /大学同学/);
assert.match(mergedCandidates[0].personality, /外向/);
assert.equal(methods.contactPromptFindings(mergedCandidates).length, 2);
assert.equal(methods.getContactsRecord(storage).contacts.length, 0);

// Run the real extraction path and verify that only the explicitly selected
// original chat floors are passed to the AI generator.
const sentBatches = [];
const rangeContext = {
  chatMetadata: { contacts: { version: 1, contacts: [], conversations: {} } },
  groupId: 'simulator-group',
  groupName: '多人模拟器',
  name1: 'User',
  chat: Array.from({ length: 80 }, (_, index) => ({ mes: 'simulator line ' + (index + 1), name: 'Simulator' })),
  generateRaw: async () => '',
};
rangeContext.chat[32].mes = 'visible before <draft>private XML draft</draft> visible after';
rangeContext.chat[33].mes = 'visible before <!-- draft:\nprivate comment draft\n--> visible after';
rangeContext.chat[34].mes = 'visible before <draft>unclosed private draft';
const rangeDetail = { classList: { remove() {} }, innerHTML: '' };
const rangeView = { classList: { remove() {} }, querySelector() { return null; } };
const rangeControls = {
  '[data-fm-contact-source="characterCard"]': { checked: false },
  '[data-fm-contact-source="chatHistory"]': { checked: true },
  '[data-fm-contact-source="memorySummary"]': { checked: false },
  '[data-fm-contact-source="triggeredWorldInfo"]': { checked: false },
  '[data-fm-contact-source="manualNotes"]': { checked: false },
  '[data-fm-contact-chat-range]': { value: 'range' },
  '[data-fm-contact-floor-start]': { value: '31' },
  '[data-fm-contact-floor-end]': { value: '40' },
  '[data-fm-contact-manual-notes]': { value: '' },
  '[data-fm-contact-filter-enabled]': { checked: true },
  '[data-fm-contact-filter-rules]': { value: '' },
};
const rangeRoot = {
  classList: { remove() {} },
  querySelector(selector) {
    if (selector === '[data-fm-view="app"]') return rangeView;
    if (selector === '[data-fm-app-detail]') return rangeDetail;
    return rangeControls[selector] || null;
  },
};
const rangeState = {
  generationEpoch: 0, destroyed: false, currentApp: 'contacts',
  contactsPage: 'sources', contactsExtracting: false, contactsError: '',
  contactsCandidates: [], contactsSourceDraft: {}, contactsExtractionProgress: '',
  contactsSelectedId: null, root: rangeRoot,
};
const rangeSandbox = {
  CONTACTS_DATA_KEY: 'contacts', CHAT_DATA_KEY: 'legacy', state: rangeState,
  getTavernContext: () => rangeContext,
  extensionBusy: () => false,
  generateMessengerContent: async (_info, _task, options) => {
    sentBatches.push(options.chatMessages);
    return '{"contacts":[]}';
  },
  escapeHtml: value => String(value ?? ''),
  displayHtml: value => String(value ?? ''),
  getInitial: value => String(value || '').slice(0, 1),
  ICONS: { sparkle: '*' }, Date, console,
};
runInNewContext(moduleSource + '\nglobalThis.exportsForTest = {extractContactCandidates};', rangeSandbox);
await rangeSandbox.exportsForTest.extractContactCandidates();
assert.equal(sentBatches.length, 1, 'A ten-floor selection should require one AI call');
assert.deepEqual(Array.from(sentBatches[0], item => item.floor), [31,32,33,35,36,37,38,39,40], 'AI must receive selected floors except the malformed draft floor, including both endpoints where eligible');
assert.match(sentBatches[0].find(item => item.floor === 32).mes, /visible before/);
assert.doesNotMatch(sentBatches[0].find(item => item.floor === 32).mes, /private XML draft/);
assert.doesNotMatch(sentBatches[0].find(item => item.floor === 33).mes, /private comment draft/);
assert.equal(sentBatches[0].find(item => item.floor === 34), undefined, 'An unclosed draft block must never be sent to AI');
assert.equal(rangeState.contactsPage, 'candidates', 'A successful selected-range extraction must finish normally');

const person = methods.contactCompact({ name: 'Alpha', personality: 'x'.repeat(999), communication: 'y'.repeat(999) });
assert.equal(person.personality.length, 220);
assert.equal(person.communication.length, 280);
const contacts = methods.getContactsRecord(storage);
contacts.contacts.push({ id: 'one', name: 'Alpha' });
await methods.saveContactsRecord(contacts);
const chat = methods.contactConversation(storage, 'one');
chat.messages.push({ id: 'm1', sender: 'user', content: 'hello' });
await methods.saveContactsRecord(contacts);
assert.equal(storage.chatMetadata.legacy, undefined);
assert.equal(storage.chatMetadata.contacts.conversations.one.messages.length, 1);
const two = methods.contactConversation(storage, 'two');
assert.equal(two.messages.length, 0);
console.log('PASS: Contact source opt-in, chat-range batching, candidate merge, compact profiles, scoped storage, private chat isolation and mobile margins');
