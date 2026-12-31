import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Script } from 'node:vm';

const manifest = JSON.parse(await readFile(new URL('../channels/test.json', import.meta.url), 'utf8'));
const release = JSON.parse(await readFile(new URL('../core/v0.3.86/release.json', import.meta.url), 'utf8'));
const source = await readFile(new URL('../' + manifest.release.source_path, import.meta.url), 'utf8');
const stable = JSON.parse(await readFile(new URL('../latest.json', import.meta.url), 'utf8'));

assert.equal(manifest.latest_version, '0.3.86');
assert.equal(manifest.release.version, '0.3.86');
assert.equal(release.version, '0.3.86');
assert.equal(stable.latest_version, '0.3.84', 'Stable contains the accepted Face to Face and Journal integration');
new Script(source, { filename: manifest.release.source_path });

function section(start, end) {
  const i = source.indexOf(start);
  const j = source.indexOf(end, i + start.length);
  assert(i >= 0 && j > i, 'Missing source section: ' + start);
  return source.slice(i, j);
}

const generation = section('async function generateMessengerContent(', 'async function savePhoneRecord(');
assert.match(source, /API_PROFILE_KEY = 'freesia_messenger_api_profile_v1'/);
assert.match(source, /ConnectionManagerRequestService/);
assert.match(source, /getSupportedProfiles\(\)/);

assert.match(source, /function extensionSettingsForMessengerProfile\(context\)/,
  'Connection Manager data must be read through the shared host compatibility accessor');
assert.match(source, /const manager = extensionSettings\?\.connectionManager \|\| extensionSettings\?\.connection_manager/);
assert.match(source, /Array\.isArray\(manager\?\.profiles\)/,
  'Saved Connection Profiles must be read directly from the persisted manager collection');
assert.match(source, /Array\.isArray\(manager\?\.modelTargets\)/,
  'TauriTavern Save Model Only entries must be read directly from the persisted model-target collection');
assert(source.includes('async function sendMessengerApiProfileRequest'));
assert(source.includes('ChatCompletionService'));
assert(source.includes('TextCompletionService'));
assert(source.includes('function renderSettingsHome()'));
assert(source.includes('function renderApiSourceSettingsPage()'));
assert(source.includes('function renderApiProfileSettingsPage()'));
assert(source.includes('function renderApiModelSettingsPage()'));
assert(source.includes('function renderApiCustomSettingsPage()'));
assert.match(source, /data-fm-api-profile/);
assert.match(generation, /sendMessengerApiProfileRequest/);
assert.ok(!generation.includes('selectedProfileInfo.service.sendRequest'));
assert.match(generation, /includePreset: true, includeInstruct: true/);
assert.match(generation, /result = await context\.generateRaw\(rawOptions\)/, 'Default path must continue to use Tavern active API');
assert.doesNotMatch(generation, /context\.mainApi\s*=(?!=)/, 'Selecting a profile must not switch Tavern global API');

const decision = section('function parseCharCommentDecision(', 'function renderMomentCommentsPanel(');
assert.match(decision, /COMMENT/);
assert.match(decision, /REPLY/);
assert.match(decision, /IGNORE/);

const postFlow = section('async function requestCharCommentOnMomentPost(', 'async function submitMomentComment(');
assert.match(postFlow, /authorType: 'user'/);
assert.match(postFlow, /charCommentStatus: state\.momentsPostVisibility === 'contacts-only' \? 'ignored' : 'pending'/);
assert.match(postFlow, /decision\.decision === 'comment'/);
assert.match(source, /data-fm-moment-post-form/);
assert.match(source, /moments-retry-char-post-comment/);

const commentSubmit = section('async function submitMomentComment(', 'async function retryCharMomentReply(');
assert.match(commentSubmit, /replyStatus: 'pending'/);
assert.match(commentSubmit, /await requestCharReplyToMomentComment\(info, record, post, userComment, epoch\)/);

const commentRetry = section('async function retryCharMomentReply(', 'async function generateMoments(');
assert.doesNotMatch(commentRetry, /post\.authorType !== 'char'/, 'User comments must be retryable on every post type');

assert.match(source, /const COMMUNITY_DATA_KEY = 'freesia_messenger_community_v1'/, 'Community storage remains present and independent');
assert.match(source, /state\.momentPostSending/);
console.log('PASS: v0.3.85 Connection Profile discovery, Chat/Text request fallback, iPhone-style API settings, User Moments (with visibility) and Stable pointer isolation.');
