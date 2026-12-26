import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Script } from 'node:vm';

const stable = JSON.parse(await readFile(new URL('../latest.json', import.meta.url), 'utf8'));
const source = await readFile(new URL('../' + stable.release.source_path, import.meta.url), 'utf8');
new Script(source);
const section = (begin, end) => {
  const a = source.indexOf(begin), b = source.indexOf(end, a + begin.length);
  assert(a >= 0 && b > a, 'Missing source section: ' + begin);
  return source.slice(a, b);
};

// Run the production panel, timer, and switch functions against a strict DOM
// double: every property assignment and setAttribute is counted, even if the
// value is identical. Includes a deterministic 20-second simulated clock.
let writes = 0, snapshots = 0, checks = 0, now = 0, nextTimer = 0;
const intervals = new Map(), winEvents = new Map(), docEvents = new Map();
const observers = [];
let visible = true, connected = true;
class Element {
  constructor() {
    this.values = { textContent: '', hidden: false, disabled: false, checked: false, value: '' };
    this.attrs = new Map();
    this.parentElement = null;
    this.nodes = new Map();
    this.events = new Map();
  }
  get isConnected() { return connected; }
  getClientRects() { return visible ? [{}] : []; }
  getBoundingClientRect() { return { height: visible ? 100 : 0 }; }
  closest() { return this; }
  querySelector(selector) {
    if (!this.nodes.has(selector)) this.nodes.set(selector, new Element());
    return this.nodes.get(selector);
  }
  getAttribute(key) { return this.attrs.get(key) ?? null; }
  setAttribute(key, value) { writes++; this.attrs.set(key, String(value)); }
  addEventListener(key, fn) { this.events.set(key, fn); }
  appendChild() {}
  remove() {}
}
for (const key of ['textContent', 'hidden', 'disabled', 'checked', 'value']) {
  Object.defineProperty(Element.prototype, key, {
    get() { return this.values[key]; },
    set(value) { writes++; this.values[key] = value; },
  });
}
class Observer {
  constructor(cb) { this.cb = cb; this.active = true; observers.push(this); }
  observe(el, options) { assert(!options?.subtree, 'Visibility watcher may not observe host subtree'); }
  disconnect() { this.active = false; }
}
const event = 'freesia-messenger-loader-state-change';
const HOST_WIN = {
  localStorage: { setItem() {} },
  MutationObserver: Observer, IntersectionObserver: Observer,
  getComputedStyle: () => ({ visibility: 'visible' }),
  setInterval(cb, delay) { const id = ++nextTimer; intervals.set(id, { cb, delay, next: now + delay }); return id; },
  clearInterval(id) { intervals.delete(id); },
  addEventListener(key, fn) { winEvents.set(key, fn); },
};
const HOST_DOC = {
  hidden: false, querySelector: () => new Element(), getElementById: () => null,
  addEventListener(key, fn) { docEvents.set(key, fn); },
};
const state = {
  destroyed: false, enabled: true, root: null, extensionEntry: null,
  extensionVisible: false, extensionUpdating: false, proactiveTimer: null, themeTimer: null, clockTimer: null,
  proactive: { enabled: false, interval: 15, cooldown: 30, limit: 0, notify: true },
  mobileWindowSize: 'full', realTimeEnabled: false, phoneStorySyncEnabled: true,
  proactiveConfigEpoch: 0, backupBusy: false, apiTesting: false,
};
const loader = { channel: 'stable', checkedAt: false, busy: false };
HOST_WIN.__FREESIA_MESSENGER_REMOTE_LOADER_V1__ = {
  getInfo: () => ({ ...loader, currentVersion: stable.latest_version }),
  setChannel: () => false, checkRemote: async () => {}, loadRemote: async () => {},
};
const context = { name2: 'Char', generateRaw: async () => '{}' };
const runtime = new Function('state', 'HOST_WIN', 'HOST_DOC', 'node', 'extensionSnapshot', 'extensionBusy', 'extensionNotice', 'getTavernContext', 'checkProactive', 'markProactiveRead', 'summarizePhoneMemory', 'updateClock', 'refreshAppearance', 'clearPhoneStoryContext', 'refreshPhoneStoryContext', 'closeWindow', 'openWindow', 'storyGenerating', 'ENABLED_KEY', 'EXTENSION_ID', [
  section('  function setMessengerEnabled(', '  function togglePhoneStorySync('),
  section('  function proactiveWake(', '  function dismissMessageRetryNotice('),
  section('  function syncChatEntryState(', '  function openWindow('),
  section('  const proactiveFieldOptions =', '  function setProactiveField('),
  section('  function setExtensionProperty(', '  async function testExtensionApi('),
  section('  function mountExtensionEntry(', '  function watchExtensionEntry('),
  section('  function startMessengerTimers(', '  function destroy('),
  'return {mountExtensionEntry, syncExtensionControls, startMessengerTimers, stopMessengerTimers, setMessengerEnabled};'
].join('\n'))(
  state, HOST_WIN, HOST_DOC, () => new Element(),
  () => { snapshots++; return { info: { ok: true }, name: 'Char', last: '暂无', latest: '暂无', next: '已关闭', count: 0, result: '暂无本次运行结果' }; },
  () => false, message => { state.extensionStatus = message; }, () => context,
  async force => { if (force) checks++; }, () => {}, async () => {},
  () => {}, () => {}, () => {}, () => {}, () => {}, () => {}, () => false, 'enabled', 'freesia-messenger-extension'
);
const settle = async () => { await Promise.resolve(); await Promise.resolve(); };
const advance = async duration => {
  const end = now + duration;
  for (; now < end; now += 1000) {
    for (const timer of [...intervals.values()]) if (now >= timer.next) {
      timer.next += timer.delay; timer.cb();
    }
    if (now % 5000 === 0) {
      loader.checkedAt = true; loader.busy = !loader.busy;
      winEvents.get(event)?.();
    }
    await settle();
  }
};
runtime.mountExtensionEntry();
const entry = state.extensionEntry;
const toggle = entry.querySelector('[data-fm-ext-action="toggle-enabled"]');
const check = entry.querySelector('[data-fm-ext-action="check"]');
const click = button => entry.events.get('click')({ target: { closest: () => button } });
toggle.setAttribute('data-fm-ext-action', 'toggle-enabled');
check.setAttribute('data-fm-ext-action', 'check');
runtime.startMessengerTimers();
assert.equal(intervals.size, 3);
assert.equal(toggle.getAttribute('aria-pressed'), 'true');
writes = 0;
runtime.syncExtensionControls();
runtime.syncExtensionControls();
assert.equal(writes, 0, 'Visible unchanged state must not write to DOM');

click(toggle);
assert.equal(state.enabled, false);
assert.equal(toggle.getAttribute('aria-pressed'), 'false');
assert.equal(check.disabled, true);
assert.equal(intervals.size, 0);
writes = snapshots = 0;
await advance(20000);
assert.equal(writes, 0, 'Disabled 20s: no DOM writes');
assert.equal(snapshots, 0, 'Disabled 20s: no background snapshot');
console.log('PASS: disabled 20s (simulated clock), 0 writes, 0 snapshots, 0 timers');

click(toggle);
await settle();
assert.equal(state.enabled, true);
assert.equal(intervals.size, 3);
runtime.startMessengerTimers();
assert.equal(intervals.size, 3, 'Timers must not duplicate');
visible = false;
observers.forEach(o => o.cb());
writes = snapshots = 0;
await advance(20000);
assert.equal(writes, 0, 'Collapsed 20s: no DOM writes');
assert.equal(snapshots, 0, 'Collapsed 20s: no background snapshot');
assert.equal(intervals.size, 3, 'Business scheduler must remain available');
console.log('PASS: enabled/collapsed 20s (simulated clock), 0 writes, 0 snapshots');

state.realTimeEnabled = state.proactive.enabled = true;
visible = true;
observers.forEach(o => o.cb());
assert.equal(snapshots, 1, 'Opening must synchronize exactly once');
assert.equal(entry.querySelector('[data-fm-ext-active-fields]').hidden, false);
assert.equal(check.disabled, false);
click(check);
await settle();
assert.equal(checks, 1, 'Manual detection still calls checkProactive(true)');
assert.equal(entry.querySelector('[data-fm-ext-status="feedback"]').textContent, '已请求主动联络检测');
HOST_DOC.hidden = true;
docEvents.get('visibilitychange')();
writes = snapshots = 0;
winEvents.get(event)();
assert.equal(writes, 0);
assert.equal(snapshots, 0);
HOST_DOC.hidden = false;
docEvents.get('visibilitychange')();
assert.equal(snapshots, 1);
runtime.stopMessengerTimers();
assert.equal(intervals.size, 0);
assert(source.includes('state.extensionVisibilityObserver?.disconnect()'));
assert(source.includes('state.extensionIntersectionObserver?.disconnect()'));
assert(source.includes("HOST_DOC.removeEventListener('visibilitychange', state.extensionVisibilityHandler)"));
console.log('PASS: reopening, toggling, manually checking, visibility and cleanup');
