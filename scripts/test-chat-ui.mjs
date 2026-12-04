import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Script } from 'node:vm';

const manifest = JSON.parse(await readFile(new URL('../channels/test.json', import.meta.url), 'utf8'));
const version = manifest.latest_version;
const source = await readFile(new URL('../' + manifest.release.source_path, import.meta.url), 'utf8');
new Script(source, { filename: 'Freesia-Messenger-v' + version + '.js' });

assert(source.includes('Freesia Messenger · 通讯侠 · v' + version));
assert(source.includes("version: '" + version + "'"));
assert(!source.includes('fm-message-mini-avatar'), 'Private chat must not render repeated Char initial avatars');
assert(!source.includes('fm-contact-avatar-small'), 'Private chat header must not render a duplicate initial avatar');
assert(!source.includes('fm-chat-date-divider'), 'Remove the redundant static chat-history divider');
assert(source.includes('class="fm-message-chat-title"'), 'Full character name remains in the chat header');
assert(source.includes('aria-label="管理消息"') && source.includes('title="管理消息"'), 'Management icon must remain accessible');
assert(source.includes('aria-label="清空聊天记录"') && source.includes('title="清空聊天记录"'), 'Clear-history icon must remain accessible');
assert(source.includes('ICONS.manage') && source.includes('ICONS.trash'), 'Header icon actions must remain');
assert(source.includes('data-fm-scroll-anchor'), 'Message scroll anchors must remain');
assert(source.includes('stream.scrollTop = nextAnchor ?'), 'Reading position restoration must remain');
assert(source.includes('stream.scrollTop = stream.scrollHeight'), 'Initial/bottom positioning must remain');
assert(source.includes('data-fm-action="messages-scroll-bottom"'), 'Return-to-bottom control must remain');
assert(source.includes('data-fm-action="messages-stop"'), 'Stop-generation control must remain');
assert(source.includes('max-width: 90%') && source.includes('max-width: 88%'), 'Message bubbles must use balanced desktop and mobile widths');
assert(source.includes('line-height: 1.65'), 'Message text line spacing must be comfortable');

function cssRule(selector) {
  const start = source.indexOf(selector);
  assert(start >= 0, 'Missing CSS selector: ' + selector);
  const open = start + selector.lastIndexOf('{');
  const end = source.indexOf('}', open + 1);
  assert(open > start && end > open, 'Unclosed CSS rule: ' + selector);
  return source.slice(start, end + 1);
}

// Only message-level secondary actions are icon-only.
for (const selector of [
  '#${ROOT_ID} .fm-chat-back-button {',
  '#${ROOT_ID} .fm-message-edit-button {',
  '#${ROOT_ID} .fm-message-header-actions button {',
  '#${ROOT_ID} .fm-message-retry-dismiss {',
]) {
  assert.match(cssRule(selector), /background:\s*transparent/, 'Secondary icon controls must not have decorative backgrounds: ' + selector);
}

// Primary actions retain their visible surfaces.
assert.match(cssRule('#${ROOT_ID} .fm-message-send-button {'), /background:\s*linear-gradient/);
assert.match(cssRule('#${ROOT_ID} .fm-message-send-button {'), /border-radius:\s*13px/);
assert.match(cssRule('#${ROOT_ID} .fm-message-send-button {'), /color:\s*light-dark\(#fff/);
assert.match(cssRule('#${ROOT_ID} .fm-message-stop-button {'), /background:\s*linear-gradient/);
assert.match(cssRule('#${ROOT_ID} .fm-message-scroll-bottom {'), /background:\s*light-dark/);
assert.match(cssRule('#${ROOT_ID} .fm-message-scroll-bottom {'), /border-radius:\s*50%/);
assert.match(cssRule('#${ROOT_ID} .fm-message-scroll-bottom {'), /border:\s*1px solid/);

// Source CSS is edited in place: no duplicated root selector or trailing override patch.
assert(!source.includes('#${ROOT_ID} #${ROOT_ID} .fm-message-scroll-bottom'));
assert.equal(source.split('.fm-message-chat-header { display: flex;').length - 1, 1, 'Chat header has one authoritative base rule');
assert.match(cssRule('#${ROOT_ID} .fm-titlebar {'), /flex:\s*0 0 42px/);
assert.match(cssRule('#${ROOT_ID} .fm-titlebar {'), /padding:\s*0 17px 0 25px/, 'Desktop titlebar must preserve the approved horizontal insets');
assert.match(cssRule('#${ROOT_ID} .fm-statusbar {'), /flex:\s*0 0 32px/);
assert.match(cssRule('#${ROOT_ID} .fm-phone-footer {'), /flex:\s*0 0 15px/);
assert.match(cssRule('#${ROOT_ID} .fm-app-topline {'), /min-height:\s*35px/);
assert.match(cssRule('#${ROOT_ID} .fm-message-chat-header {'), /flex:\s*0 0 35px/);
assert.match(cssRule('#${ROOT_ID} .fm-message-composer {'), /padding:\s*8px 15px 4px/);
assert.match(cssRule('#${ROOT_ID} .fm-message-stream {'), /gap:\s*11px/);
assert.match(cssRule('#${ROOT_ID} .fm-message-stream {'), /padding:\s*10px 4px 14px/);
assert(!source.includes('#${ROOT_ID} .fm-messages-view.fm-messages-conversation { background: linear-gradient(145deg,'), 'Conversation view must not add a disconnected inner gradient');
const messageStreamRule = cssRule('#${ROOT_ID} .fm-message-stream {');
assert.match(messageStreamRule, /background:\s*transparent/, 'Scrollable message stream must not paint a separate backdrop');
const checkboxRule = cssRule('#${ROOT_ID} input[type="checkbox"] {');
assert.match(checkboxRule, /appearance:\s*none/);
assert.match(checkboxRule, /width:\s*38px/);
assert.match(checkboxRule, /height:\s*22px/);
assert.match(checkboxRule, /background-position:\s*2px 50%/);
const checkedCheckboxRule = cssRule('#${ROOT_ID} input[type="checkbox"]:checked {');
assert.match(checkedCheckboxRule, /background-position:\s*18px 50%/);
assert.match(cssRule('#${ROOT_ID} input[type="radio"] {'), /appearance:\s*auto/, 'Radio controls must retain their native radio appearance');
const extensionStyleStart = source.indexOf('function buildExtensionStyle()');
const extensionStyleEnd = source.indexOf('\n  function destroy()', extensionStyleStart);
assert(extensionStyleStart >= 0 && extensionStyleEnd > extensionStyleStart, 'Extension style builder must be identifiable');
const extensionStyle = source.slice(extensionStyleStart, extensionStyleEnd);
assert(source.includes('#${ROOT_ID} input[type="checkbox"] {'), 'Messenger-window checkboxes must retain Toggle styling');
assert(!extensionStyle.includes('input[type="checkbox"]'), 'Tavern extension foldout checkboxes must inherit host theme styling');
assert.match(cssRule('#freesia-messenger-root .fm-contact-source-option input {'), /width:\s*38px/);
assert.match(cssRule('#freesia-messenger-root .fm-contact-candidate input {'), /width:\s*38px/);
const charBubbleRule = cssRule('#${ROOT_ID} .fm-message-bubble {');
assert(charBubbleRule.includes('background: light-dark(rgb(255 255 255 / 86%), var(--fm-card))'), 'Char bubble must retain the approved translucent white fill');
assert(charBubbleRule.includes('border: 0'), 'Char bubble must remain borderless');
assert(charBubbleRule.includes('box-shadow: none'), 'Char bubble must remain flat without a shadow');
const userBubbleRule = cssRule('#${ROOT_ID} .fm-message-row.is-user .fm-message-bubble {');
assert(userBubbleRule.includes('light-dark(#b58b9c, #725d72)'), 'User bubble day gradient start must remain unchanged and dark start must be muted');
assert(userBubbleRule.includes('light-dark(#96788e, #68566d)'), 'User bubble day gradient end must remain unchanged and dark end must be muted');
assert(userBubbleRule.includes('color: light-dark(#fffafd, var(--fm-on-accent))'), 'User bubble text contrast must remain unchanged');
assert(userBubbleRule.includes('border: 0'), 'User bubble must remain borderless');
assert(!userBubbleRule.includes('box-shadow:'), 'User bubble must remain without a shadow');
assert(source.includes('@supports (-webkit-touch-callout: none)'), 'iOS must receive a dedicated overlay-scrollbar inset');
assert(source.includes('@media (max-width: 821px) and (any-pointer: coarse)'), 'iOS inset must be limited to touch-sized viewports');
assert.match(source, /fm-message-stream \{ padding: 10px 15px 14px; \}/, 'iOS message stream must restore 15px side insets');
assert(source.includes('calc(40px + env(safe-area-inset-top, 0px))'), 'Mobile titlebar must include the top safe area');
assert(source.includes('padding: env(safe-area-inset-top, 0px) 12px 0 20px;'), 'Mobile titlebar must preserve the approved 20px left inset');
assert(source.includes('calc(15px + var(--fm-safe-bottom))'), 'Mobile footer must preserve the bottom safe area');
assert(source.includes('min-height: 42px; max-height: 112px'), 'Mobile composer must remain comfortable to tap and type in');
assert(source.includes('outline: 2px solid light-dark('), 'Keyboard focus must remain visible');
assert(source.includes('class="fm-message-header-icon-button"') && source.includes('class="fm-message-header-text-button"'), 'Header management and selection controls remain available');
console.log('PASS: message-only icon surfaces, primary CTA backgrounds, mobile layout, accessibility and scroll contracts');
