import assert from 'node:assert/strict';
import { readFile, writeFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';

// Chromium integration regression: actual MutationObserver records against
// the complete Stable Core, with a mock Tavern context and virtual wall clock.
const root = new URL('../', import.meta.url);
const manifest = JSON.parse(await readFile(new URL('latest.json', root), 'utf8'));
const coreUrl = new URL(manifest.release.source_path, root).href;
const dir = await mkdtemp(join(tmpdir(), 'fm-extension-idle-'));
try {
  const html = join(dir, 'index.html');
  await writeFile(html, `<!doctype html><html><head><meta charset="utf-8"></head><body>
    <div id="extensions_settings2"></div><pre id="test-result">PENDING</pre>
    <script>
      localStorage.clear();
      let generated = 0, loaderBusy = false;
      const context = { name1: 'User', name2: 'Char', chatId: 'idle-test', chat: [], chatMetadata: {},
        generateRaw: async () => { generated++; return '{"messages":[]}'; }, saveMetadata: async () => {} };
      window.SillyTavern = { getContext: () => context };
      window.__FREESIA_MESSENGER_REMOTE_LOADER_V1__ = {
        getInfo: () => ({ channel: 'stable', checkedAt: Date.now(), currentVersion: '${manifest.latest_version}', busy: loaderBusy }),
        setChannel: () => false, checkRemote: async () => {}, loadRemote: async () => {}
      };
      const coreTimers = new Set(), nativeSet = window.setInterval.bind(window), nativeClear = window.clearInterval.bind(window);
      window.setInterval = (cb, ms, ...args) => {
        const id = nativeSet(cb, ms, ...args);
        if (['updateClock', 'proactiveWake', 'refreshAppearance'].includes(cb.name)) coreTimers.add(id);
        return id;
      };
      window.clearInterval = id => { coreTimers.delete(id); nativeClear(id); };
    </script>
    <script src="${coreUrl}"></script>
    <script>
      (async () => {
        const out = document.getElementById('test-result');
        const must = (condition, text) => { if (!condition) throw Error(text); };
        const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
        try {
          const entry = document.getElementById('freesia-messenger-extension');
          must(entry, 'Core must mount the extension');
          const drawer = entry.querySelector('.inline-drawer-content');
          const get = action => entry.querySelector('[data-fm-ext-action="' + action + '"]');
          const toggle = get('toggle-enabled'), check = get('check');
          const loaderTimer = nativeSet(() => {
            loaderBusy = !loaderBusy;
            dispatchEvent(new Event('freesia-messenger-loader-state-change'));
          }, 5000);
          await pause(100);
          must(toggle.getAttribute('aria-pressed') === 'true', 'Initially enabled');
          must(coreTimers.size === 3, 'Three Core timers initially');
          const idle = async label => {
            const records = [];
            const observer = new MutationObserver(rs => records.push(...rs));
            observer.observe(entry, { subtree: true, attributes: true, childList: true, characterData: true });
            await pause(20000);
            records.push(...observer.takeRecords()); observer.disconnect();
            must(records.length === 0, label + ': ' + records.length + ' mutation records: ' + records.map(r => r.attributeName || r.type).join(','));
          };
          toggle.click(); await pause(100);
          must(toggle.getAttribute('aria-pressed') === 'false' && check.disabled, 'Disabled state must render');
          must(coreTimers.size === 0, 'Disabled must clear Core timers');
          await idle('disabled 20s');
          toggle.click(); await pause(100);
          must(toggle.getAttribute('aria-pressed') === 'true' && coreTimers.size === 3, 'Reenable must restore exactly three timers');
          window.__FREESIA_MESSENGER_V1__.close();
          drawer.style.display = 'none'; await pause(100);
          await idle('enabled/collapsed 20s');
          must(coreTimers.size === 3, 'Collapsed must preserve business scheduler');
          context.name2 = 'Reopened Char'; drawer.style.display = ''; await pause(100);
          must(entry.querySelector('[data-fm-ext-status="name"]').textContent === 'Reopened Char', 'Opening must refresh the latest context');
          entry.querySelector('[data-fm-ext-field="time"]').click();
          entry.querySelector('[data-fm-ext-field="active"]').click();
          await pause(100);
          must(!check.disabled, 'Manual detection must enable when prerequisites are satisfied');
          check.click(); await pause(100);
          must(generated === 1, 'Manual detection must invoke mocked generation exactly once');
          must(entry.querySelector('[data-fm-ext-status="result"]').textContent.includes('本次角色选择不发消息'), 'Manual detection result must render');
          must(!check.disabled, 'Manual detection button must recover');
          nativeClear(loaderTimer);
          window.__FREESIA_MESSENGER_V1__.destroy();
          must(coreTimers.size === 0, 'Destroy must clear timers');
          out.textContent = 'PASS: real MutationObserver disabled 20s = 0; collapsed 20s = 0; toggle, reopen and manual detection passed';
        } catch (error) { out.textContent = 'FAIL: ' + error.message; }
      })();
    </script></body></html>`);
  const binary = process.env.CHROME_BIN || 'google-chrome';
  const result = spawnSync(binary, [
    '--headless', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage',
    '--disable-background-timer-throttling', '--disable-renderer-backgrounding',
    '--allow-file-access-from-files', '--no-first-run', '--no-default-browser-check',
    '--user-data-dir=' + join(dir, 'chrome'), '--virtual-time-budget=45000',
    '--dump-dom', pathToFileURL(html).href,
  ], { encoding: 'utf8', timeout: 90000, maxBuffer: 8 * 1024 * 1024 });
  if (result.error) throw result.error;
  const report = result.stdout?.match(/<pre id="test-result">(.*?)<\/pre>/s)?.[1];
  assert.equal(result.status, 0, result.stderr);
  assert(report?.startsWith('PASS:'), report || 'No browser regression result');
  console.log(report);
} finally { await rm(dir, { recursive: true, force: true }); }
