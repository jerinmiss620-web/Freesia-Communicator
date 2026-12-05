import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Script } from 'node:vm';

const manifest = JSON.parse(await readFile(new URL('../channels/test.json', import.meta.url), 'utf8'));
const release = JSON.parse(await readFile(new URL('../core/v0.3.73/release.json', import.meta.url), 'utf8'));
const source = await readFile(new URL('../' + manifest.release.source_path, import.meta.url), 'utf8');
const stable = JSON.parse(await readFile(new URL('../latest.json', import.meta.url), 'utf8'));

assert.equal(manifest.latest_version, '0.3.73');
assert.equal(manifest.release.version, '0.3.73');
assert.equal(release.version, '0.3.73');
assert.equal(stable.latest_version, '0.3.70', 'Stable pointer must remain unchanged');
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
assert.match(source, /data-fm-api-profile/);
assert.match(generation, /selectedProfileInfo\.service\.sendRequest/);
assert.match(generation, /includePreset: true, includeInstruct: true/);
assert.match(generation, /result = await context\.generateRaw\(rawOptions\)/, 'Default path must continue to use Tavern active API');
assert.doesNotMatch(generation, /context\.mainApi\s*=(?!=)/, 'Selecting a profile must not switch Tavern global API');

const decision = section('function parseCharCommentDecision(', 'function renderMomentCommentsPanel(');
assert.match(decision, /COMMENT/);
assert.match(decision, /REPLY/);
assert.match(decision, /IGNORE/);

const postFlow = section('async function requestCharCommentOnMomentPost(', 'async function submitMomentComment(');
assert.match(postFlow, /authorType: 'user'/);
assert.match(postFlow, /charCommentStatus: 'pending'/);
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
console.log('PASS: API Connection Profiles, Tavern API fallback, User Moments, Char comment/ignore decisions, and Stable pointer isolation.');
