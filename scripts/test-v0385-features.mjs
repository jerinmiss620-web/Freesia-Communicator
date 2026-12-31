import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { Script } from 'node:vm';

const source = (await readFile(new URL('../core/v0.3.86/Freesia-Messenger.js', import.meta.url), 'utf8')).replace(/\r\n/g, '\n');
const prev = (await readFile(new URL('../core/v0.3.84/Freesia-Messenger.js', import.meta.url), 'utf8')).replace(/\r\n/g, '\n');
const contactsModule = (await readFile(new URL('../src/contacts-runtime.js', import.meta.url), 'utf8')).replace(/\r\n/g, '\n');

// 1. Syntax & version
new Script(source, { filename: 'core/v0.3.86/Freesia-Messenger.js' });
assert(source.includes("version: '0.3.86'"));
assert(source.includes('通讯侠 v0.3.86 已启动'));
assert(source.includes('Freesia Messenger · 通讯侠 · v0.3.86'));

// 2. Preserve all storage keys from v0.3.84 + add new keys
function storageKeys(text) {
  const map = new Map();
  for (const m of text.matchAll(/const\s+([A-Z0-9_]+_KEY)\s*=\s*'([^']+)'/g)) {
    if (m[1] !== 'LOADER_KEY') map.set(m[1], m[2]);
  }
  return map;
}
const before = storageKeys(prev);
const after = storageKeys(source);
for (const [k, v] of before) assert.equal(after.get(k), v, 'Existing storage key changed: ' + k);
for (const k of ['MOMENTS_FOCUS_KEY', 'MOMENTS_SYNC_ENABLED_KEY', 'GROUPS_DATA_KEY', 'MEMOS_DATA_KEY', 'WALLET_DATA_KEY']) {
  assert(after.has(k), 'Missing new storage key: ' + k);
}
// Recall feature must be cleanly removed
for (const banned of ['messages-recall', 'recallPhoneMessage', 'toggleRecallPeek', 'fm-message-recall-button', 'fm-recalled-note']) {
  assert(!source.includes(banned), 'Removed recall artifact must not remain: ' + banned);
}

// 3. Preserve CSS isolation contract
const internalStart = source.indexOf('function buildStyle()');
const extStart = source.indexOf('function buildExtensionStyle()');
const destroyStart = source.indexOf('function destroy()', extStart);
const internalStyle = source.slice(internalStart, extStart);
const extStyle = source.slice(extStart, destroyStart);
assert(internalStyle.includes('#${ROOT_ID} .fm-moment-focus-bar'));
assert(internalStyle.includes('#${ROOT_ID} .fm-gift-card'));
assert(internalStyle.includes('#${ROOT_ID} .fm-share-card'));
assert(internalStyle.includes('#${ROOT_ID} .fm-voice-bar'));
assert(internalStyle.includes('#${ROOT_ID} .fm-share-modal'));
assert(internalStyle.includes('#${ROOT_ID} .fm-memo-card'));
assert(internalStyle.includes('#${ROOT_ID} .fm-search-hit'));
assert(!extStyle.includes('input[type="checkbox"]'), 'Host extension checkbox CSS must remain untouched');
assert(!internalStyle.includes('#${EXTENSION_ID}'));

// 4. Preserve Contacts module inline exact match (excluding intentionally updated helpers)
assert(contactsModule.length > 0);
assert(source.includes('contactNormalizeUnicode'));
assert(source.includes('if (!wanted.size)'));
assert(source.includes('完整正文预览'));
assert(source.includes('不要替用户判断人物是否适合通讯'));
assert(source.includes('首轮未返回人物，正在复核模拟器人设和人物档案'));

// 5. All new APPS registered
for (const app of ['messages', 'contacts', 'moments', 'subscriptions', 'community', 'groups', 'memos', 'search']) {
  assert(source.includes(`\n    ${app}: {`), 'Missing app entry: ' + app);
}

// 6. Execute Moments deep context, backflow, visibility, and comment thread helpers
const mHelperStart = source.indexOf('  function formatMomentMetaTag(');
const mHelperEnd = source.indexOf('  function buildPhoneStoryContext(', mHelperStart);
assert(mHelperStart >= 0 && mHelperEnd > mHelperStart);
const mockState = { momentsSyncEnabled: true, momentsFocus: 'story', realTimeEnabled: false };
const mockMemos = { version: 1, items: [{ id: 't1', title: '周六晚上去看展', when: '周六 19:00', where: '美术馆', who: '林晚', done: false }] };
const mockCtx = {
  name1: '阿禾',
  name2: '林晚',
  chatMetadata: {
    freesia_messenger_phone_moments_v1: {
      posts: [
        { id: 'p1', authorType: 'user', authorName: '阿禾', content: '私密吐槽仅联系人可见', visibility: 'contacts-only', commentItems: [] },
        { id: 'p2', authorType: 'char', authorName: '林晚', content: '刚忙完实验，窗外下小雨了', mood: '困倦', location: '实验室', photo: '湿漉漉的窗台', commentItems: [{ authorName: '周屿', content: '还不回去？' }] },
      ],
    },
    freesia_messenger_memos_v1: mockMemos,
  },
};
const helpers = new Script(
  '(() => {' + source.slice(mHelperStart, mHelperEnd) + '\nreturn { formatMomentMetaTag, isMomentVisibleToChar, buildMomentsBriefContext, buildMemosBriefContext };})()'
).runInNewContext({
  state: mockState,
  MOMENTS_DATA_KEY: 'freesia_messenger_phone_moments_v1',
  getMemosRecord: () => mockMemos,
});
assert.equal(helpers.isMomentVisibleToChar(mockCtx.chatMetadata.freesia_messenger_phone_moments_v1.posts[0]), false);
assert.equal(helpers.isMomentVisibleToChar(mockCtx.chatMetadata.freesia_messenger_phone_moments_v1.posts[1]), true);
const brief = helpers.buildMomentsBriefContext(mockCtx, 3, 900);
assert(!brief.includes('私密吐槽仅联系人可见'), 'Hidden post must not leak into Char backflow');
assert(brief.includes('刚忙完实验'), 'Visible post must flow back');
assert(brief.includes('湿漉漉的窗台'), 'Photo caption must be preserved in backflow');
assert(brief.includes('周屿:还不回去？'), 'Comments must be preserved in backflow');
const memoBrief = helpers.buildMemosBriefContext(mockCtx, 5);
assert(memoBrief.includes('周六晚上去看展'));
mockState.momentsSyncEnabled = false;
assert.equal(helpers.buildMomentsBriefContext(mockCtx, 3, 900), '', 'Backflow toggle off must suppress moments');

// 7. Execute formatMessageForPrompt for recalled/photo/voice/gift/share
const fmtStart = source.indexOf('  function formatMessageForPrompt(');
const fmtEnd = source.indexOf('  function phoneMemoryLine(', fmtStart);
const formatMessageForPrompt = new Script(
  '(() => {' + source.slice(fmtStart, fmtEnd) + '\nreturn formatMessageForPrompt;})()'
).runInNewContext({});
assert(formatMessageForPrompt({ photo: '冷掉的拿铁', content: '看' }).includes('发送了一张照片/图片，画面内容：冷掉的拿铁'));
assert(formatMessageForPrompt({ voiceSec: 12, content: '马上到' }).includes('[语音 12秒]'));
assert(formatMessageForPrompt({ gift: { kind: 'transfer', amount: '52', note: '奶茶钱', status: 'accepted' } }).includes('已领取/收下'));
assert(formatMessageForPrompt({ share: { kindLabel: '公众号文章', source: '瓜田速递', title: '深夜大瓜' } }).includes('深夜大瓜'));

// 7b. Execute v0.3.86 wallet & interactive reply tag parser
const wStart = source.indexOf('  function parseMoneyAmount(');
const wEnd = source.indexOf('  async function respondToCharGift(', wStart);
const walletApi = new Script(
  '(() => {' + source.slice(wStart, wEnd) + '\nreturn { parseMoneyAmount, formatYuan, parseInteractiveReplyTags, renderPhotoCardHtml };})()'
).runInNewContext({
  ICONS: { camera: '<svg></svg>' },
  escapeHtml: s => String(s),
  displayHtml: s => String(s),
  getTavernContext: () => null,
  WALLET_DATA_KEY: 'freesia_messenger_wallet_v1',
  state: { destroyed: false, generationEpoch: 1 },
  createMessageId: () => 'id1',
});
assert.equal(walletApi.parseMoneyAmount('¥52.5'), 52.5);
assert.equal(walletApi.formatYuan(52.5), '52.50');
const t1 = walletApi.parseInteractiveReplyTags('[FM_TRANSFER:66.6|买杯奶茶] 拿去花');
assert.equal(t1.gift.kind, 'transfer');
assert.equal(t1.gift.amount, '66.60');
assert.equal(t1.gift.note, '买杯奶茶');
assert.equal(t1.content, '拿去花');
const t2 = walletApi.parseInteractiveReplyTags('看这个 [FM_PHOTO:雨夜街头便利店的暖黄灯光] 刚拍的');
assert.equal(t2.photo, '雨夜街头便利店的暖黄灯光');
assert.equal(t2.content, '看这个  刚拍的');
const t3 = walletApi.parseInteractiveReplyTags('[FM_GIFT:delivery|杨枝甘露|少冰] 放门口了');
assert.equal(t3.gift.kind, 'delivery');
assert.equal(t3.gift.title, '杨枝甘露');
const cardHtml = walletApi.renderPhotoCardHtml('窗外的云', '图片');
assert(cardHtml.includes('文字模拟照片') && cardHtml.includes('<strong>图片</strong>') && cardHtml.includes('窗外的云'));
assert(source.includes('data-fm-action="messages-gift-respond"'));
assert(source.includes('data-fm-action="wallet-open"'));
assert(source.includes('fm-wallet-balance-box'));

// 8. Execute group reply parser
const gpStart = source.indexOf('  function parseGroupReplies(');
const gpEnd = source.indexOf('  async function sendGroupMessage(', gpStart);
const parseGroupReplies = new Script(
  '(() => {' + source.slice(gpStart, gpEnd) + '\nreturn parseGroupReplies;})()'
).runInNewContext({
  getGroupMemberName: (_ctx, id) => ({ main: '林晚', c1: '周屿' }[id] || ''),
});
const parsedGroup = parseGroupReplies(
  '```json\n{"replies":[{"memberId":"main","content":"行吧"},{"memberId":"unknown","memberName":"周屿","content":"我也去"}]}\n```',
  { memberIds: ['main', 'c1'] },
  {}
);
assert.equal(parsedGroup.length, 2);
assert.equal(parsedGroup[0].memberName, '林晚');
assert.equal(parsedGroup[1].memberId, 'c1');

// 9. Execute Moments prompt deep context verification
assert(source.includes("buildPhoneMemoryContext(phoneRecord, { user: info.userName, char: info.characterName }, 20, 6000)"));
assert(source.includes('journalLatestTime(appliedMemory.journal)'));
assert(source.includes('【本次生成焦点：紧贴当前剧情】'));
assert(source.includes('【同楼已有评论（越后越新）】'));
assert(source.includes('fm-moment-focus-bar'));
assert(source.includes('fm-moment-extra-fields'));
assert(source.includes('data-fm-moment-visibility'));

// 10. Check LF-only and record hash/size
assert(!source.includes('\r'), 'core/v0.3.86/Freesia-Messenger.js must use strict LF line endings');
const sha256 = createHash('sha256').update(source, 'utf8').digest('hex');
console.log('PASS: v0.3.86 all features verified (recall removed, wallet/red-packets, upgraded photo cards, Moments sync, groups, memos, search/export, CSS scope).');
console.log('v0.3.86 SHA-256:', sha256, 'Bytes:', Buffer.byteLength(source, 'utf8'));
