import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Script } from 'node:vm';
const source=await readFile(new URL('../core/v0.3.84/Freesia-Messenger.js',import.meta.url),'utf8');
new Script(source);
const section=(from,to)=>source.slice(source.indexOf(from),source.indexOf(to,source.indexOf(from)+from.length));
const fm=new Function([
  section('function contactNormalizeUnicode(', 'const CONTACT_TAG_STORAGE_KEY'),
  section('  function clipPromptText(', '  // The real-time option is off by default.'),
  'return {getAppliedStoryMemory,buildAppliedStoryMemoryPrompt,journalLatestTime,journalMemoryExcerpt,clipRecentStoryForMessenger};'
].join('\n'))();
const event=(time,name,description='实际已发生事件')=>'\n  - 时间: '+JSON.stringify(time)+'\n    地点: "车站"\n    事件: '+JSON.stringify(name+description)+'\n    关系与感情变化: "双方更熟悉"';
const yaml='Story_Memory:'+event('2026-12-27 23:55','旧事')+event('2026-12-28 00:10','线下见面')+event('时间未明','随后聊了几句');
const journal=(value=yaml,extra={})=>({chatMetadata:{script_injects:{'tle-archivist-memory':{value},'tle-archivist-planner':{value:'绝对不要发送未来规划'},unrelated:{value:'禁止读取其他扩展'}},tle_archivist_v1:{active:{applied:true},draft:{archive:'秘密草稿'},...extra}},extensionPrompts:{'1_memory':{value:'原生摘要'},'script_inject_tle-archivist-memory':{value:'其他聊天残留'}}});
const original=journal(), before=JSON.stringify(original);
const memory=fm.getAppliedStoryMemory(original);
assert.equal(memory.journal,yaml);
assert.equal(memory.native,'原生摘要');
const prompt=fm.buildAppliedStoryMemoryPrompt(memory);
assert(prompt.includes('手账侠'));
assert(prompt.includes('2026-12-28 00:10'));
assert(prompt.includes('已发生事件'));
assert(prompt.includes('原生摘要'));
assert(!prompt.includes('秘密草稿')&&!prompt.includes('绝对不要发送未来规划')&&!prompt.includes('其他聊天残留')&&!prompt.includes('禁止读取其他扩展'));
assert.equal(JSON.stringify(original),before,'Source must be read-only');
assert.equal(fm.journalLatestTime(yaml),'2026-12-28 00:10');
assert.equal(fm.journalLatestTime('Story_Memory:\n  - 时间: "时间未明"'),'');
assert.equal(fm.getAppliedStoryMemory(journal(yaml,{active:{applied:false}})).journal,'');
assert.equal(fm.getAppliedStoryMemory(journal(yaml,{application_recovery:{previous_active:{}}})).journal,'');
assert.equal(fm.getAppliedStoryMemory(journal('Not_Story_Memory: other data')).journal,'');
assert.equal(fm.getAppliedStoryMemory({chatMetadata:{tle_archivist_v1:{active:{applied:true,injection_text:yaml}}},extensionPrompts:{'script_inject_tle-archivist-memory':{value:yaml}}}).journal,'','withdrawn/stale global injection must not be read');
assert.equal(fm.getAppliedStoryMemory({chatMetadata:{script_injects:{'tle-archivist-memory':yaml}}}).journal,yaml,'host string injection shape');
assert.equal(fm.getAppliedStoryMemory({chatMetadata:{script_injects:{'tle-archivist-memory':{value:yaml}}},extensionPrompts:{'1_memory':{value:yaml}}}).native,'','exact duplicates suppressed');
assert.equal(fm.buildAppliedStoryMemoryPrompt({native:'',journal:''}),'');
assert(fm.buildAppliedStoryMemoryPrompt({native:'a'.repeat(9000),journal:''}).length<5100);
const many='Story_Memory:'+Array.from({length:60},(_,i)=>event('剧情第'+i+'日','事件'+i,'叙述'.repeat(500))).join('');
const excerpt=fm.journalMemoryExcerpt(many,10000);
assert(excerpt.length<=10000);
assert(excerpt.includes('事件59')&&excerpt.includes('剧情第59日'));
assert(!excerpt.includes('事件0实际'));
assert(excerpt.includes('原档完整保留'));
const huge='Story_Memory:'+event('剧情最新时间','事件最新','巨量'.repeat(15000));
const hugeExcerpt=fm.journalMemoryExcerpt(huge,7500);
assert(hugeExcerpt.length<=7500);
assert(hugeExcerpt.includes('剧情最新时间')&&hugeExcerpt.includes('关系与感情变化'));
const edge=fm.clipRecentStoryForMessenger('剧情开始'+'长文'.repeat(3000)+'结尾日期：12月28日');
assert(edge.length<=1600&&edge.includes('剧情开始')&&edge.includes('结尾日期：12月28日'));
// Private story generation includes active memories; independent publishing and
// contact extraction preserve the existing source opt-in boundaries.
assert(source.includes("const includeMemorySummary = contactExtractor ? !!contactSources.memorySummary : includeStoryContext;"));
assert(source.includes('const memorySummary = includeMemorySummary ? buildAppliedStoryMemoryPrompt(contactExtractor'));
assert(source.includes("? { native: context.extensionPrompts?.['1_memory']?.value || '', journal: '' }"));
assert(source.includes('      memorySummary,'));
assert(source.includes('最新实际剧情 > 已应用记忆中的已发生事件 > 原赴约时刻'));
assert(source.includes('index >= recentStory.length - 2 ? clipRecentStoryForMessenger'));
assert(!source.includes('setExtensionPrompt(\'script_inject_tle-archivist-memory\''));
console.log('PASS: actual Journal v0.8.4 injection shape, read-only source, timeline and budget, draft/withdrawal/recovery isolation, duplicate protection, return to online chronology');
