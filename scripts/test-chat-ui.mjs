import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Script } from 'node:vm';

const source = await readFile(new URL('../core/v0.3.40/Freesia-Messenger.js', import.meta.url), 'utf8');
new Script(source, { filename: 'Freesia-Messenger-v0.3.40.js' });

assert.match(source, /Freesia Messenger · 通讯侠 · v0\.3\.40/);
assert(source.includes("version: '0.3.40'"));
assert(!source.includes('fm-message-mini-avatar'), 'Private chat must not render repeated Char initial avatars');
assert(!source.includes('fm-contact-avatar-small'), 'Private chat header must not render a duplicate initial avatar');
assert(!source.includes('fm-chat-date-divider'), 'Remove the redundant static chat-history divider');
assert(source.includes('class="fm-message-chat-title"'), 'Full character name remains in the chat header');
assert(source.includes('aria-label="管理消息"') && source.includes('title="管理消息"'), 'Management icon must remain accessible');
assert(source.includes('aria-label="清空聊天记录"') && source.includes('title="清空聊天记录"'), 'Clear-history icon must remain accessible');
assert(source.includes('ICONS.manage'), 'Management action must use its icon');
assert(source.includes('ICONS.trash'), 'Clear-history action must use its icon');
assert(source.includes('data-fm-scroll-anchor'), 'Message scroll anchors must remain');
assert(source.includes('stream.scrollTop = nextAnchor ?'), 'Reading position restoration must remain');
assert(source.includes('stream.scrollTop = stream.scrollHeight'), 'Initial/bottom positioning must remain');
assert(source.includes('data-fm-action="messages-scroll-bottom"'), 'Return-to-bottom control must remain');
assert(source.includes('data-fm-action="messages-stop"'), 'Stop-generation control must remain');
assert(source.includes('max-width: 90%'), 'Incoming bubbles must use the expanded message width');
assert(source.includes('max-width: 88%'), 'Outgoing bubbles must keep a balanced width');
assert(source.includes('line-height: 1.62'), 'Message text line spacing must be improved');

function cssRule(selector) {
  const start = source.indexOf(selector);
  assert(start >= 0, 'Missing CSS selector: ' + selector);
  const open = start + selector.lastIndexOf('{');
  const end = source.indexOf('}', open + 1);
  assert(open > start && end > open, 'Unclosed CSS rule: ' + selector);
  return source.slice(start, end + 1);
}
for (const selector of [
  '#${ROOT_ID} .fm-chat-back-button {',
  '#${ROOT_ID} .fm-message-scroll-bottom {',
  '#${ROOT_ID} .fm-message-edit-button {',
  '#${ROOT_ID} .fm-message-send-button {',
  '#${ROOT_ID} .fm-message-header-actions button {',
  '#${ROOT_ID} .fm-message-retry-dismiss {',
  '#${ROOT_ID} .fm-message-stop-button {',
]) {
  assert.match(cssRule(selector), /background:\s*transparent/, 'Icon controls must not have decorative backgrounds: ' + selector);
}
assert.match(cssRule('#${ROOT_ID} .fm-message-send-button {'), /width:\s*42px/);
assert.match(cssRule('#${ROOT_ID} .fm-chat-back-button {'), /width:\s*36px/);
assert(source.includes('outline: 2px solid light-dark('), 'Keyboard focus must remain visible on transparent controls');
assert(source.includes('class="fm-message-header-icon-button"'), 'Header actions must be icon-only');
assert(source.includes('class="fm-message-header-text-button"'), 'Selection-mode text actions must remain readable');
console.log('PASS: private chat avatar removal, icon-only controls, message layout, accessibility and scroll contracts');
