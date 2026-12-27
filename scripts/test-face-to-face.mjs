import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Script } from 'node:vm';
const source = await readFile(new URL('../core/v0.3.83/Freesia-Messenger.js', import.meta.url), 'utf8');
new Script(source);
const section = (from, to) => source.slice(source.indexOf(from), source.indexOf(to, source.indexOf(from) + from.length));
assert(source.includes('data-fm-action="messages-meeting-accept"'));
assert(source.includes('data-fm-action="messages-meeting-dismiss"'));
assert(source.includes('const parsedReply = parseFaceToFaceReply(result, faceToFaceSupported(latestInfo));'));
assert(source.includes('index === messages.length - 1 && faceToFaceSupported(current)'));
assert(source.includes('if (state.faceToFaceTask) { clearFaceToFacePrompt(); state.faceToFaceTask = null; }'));
assert(source.includes('state.faceToFaceTask || state.destroyed || !state.enabled || state.memoryRunning || !state.proactive.enabled'));
assert(source.includes("state.phoneStorySyncEnabled||!context?.chatMetadata||state.faceToFaceTask"));
const runtime = new Function('state', 'HOST_DOC', 'getMessageContext', 'getTavernContext', 'extensionBusy', 'storyGenerating', 'confirmPhoneAction', 'savePhoneRecord', 'closeWindow', 'extensionNotice', 'renderMessagesConversation', 'buildPhoneMemoryContext', 'formatOptionalMessageTimestamp', 'phoneTimeZone', 'refreshPhoneStoryContext', 'FACE_TO_FACE_PROMPT_ID', [
  section('  function faceToFaceSupported(', '  function buildPhoneReplyPrompt('),
  section('  function proactiveChatKey(', '  function proactiveVisible('),
  'return {faceToFaceSupported, normalizeFaceToFace, parseFaceToFaceReply, pendingFaceToFace, faceToFaceHistoryText, faceToFaceProtocol, acceptFaceToFace, dismissFaceToFace};'
].join('\n'));
const meeting = {when:'scheduled',onlineTime:'2026-12-27 23:55',meetingTime:'2026-12-28 00:10',place:'车站',details:'到站后见面'};
const tag = v => '<fm-meeting>' + JSON.stringify(v) + '</fm-meeting>';
let state, info, context, record, events, draft, confirm, fail, nativeBusy, saves, notice, storyPrompt, confirmText, h;
function setup() {
  events = []; saves = 0; draft = ''; confirm = true; fail = ''; nativeBusy = false; notice = ''; storyPrompt = ''; confirmText = '';
  state = {enabled:true,destroyed:false,realTimeEnabled:true,faceToFaceTask:null,generationEpoch:0,currentApp:'messages',messagePage:'conversation',root:{querySelector:()=>({value:''})}};
  record = {messages:[{id:'u',sender:'user',content:'好，凌晨见。'},{id:'m',sender:'char',content:'我在车站等你。',createdAt:123,meeting:{...meeting}}]};
  context = {chatId:'chat-1',chatMetadata:{record},chat:[{is_user:true,mes:'之前的剧情'}],
    setExtensionPrompt(id,value,pos,depth,scan,role){events.push(['inject',id,pos,depth,scan,role]);storyPrompt=value;},
    saveMetadata:async()=>{},
    async generate(type,opts){
      events.push(['generate',type,opts]);
      assert.equal(type,'normal'); assert.equal(opts.automatic_trigger,true);
      assert(storyPrompt.includes('2026-12-27 23:55')); assert(storyPrompt.includes('2026-12-28 00:10'));
      assert(storyPrompt.includes('User 确认跳到双方明确约定的未来见面时刻')); assert(storyPrompt.includes('线上原文'));
      if(fail==='generation')throw Error('native unavailable');
      if(fail==='empty')return;
      context.chat.push({is_user:false,mes:'凌晨零点十分，他在车站等候。'});
    }
  };
  info = {ok:true,context,record,character:{avatar:'char.png'},characterName:'Char',userName:'User'};
  h = runtime(state,{querySelector:()=>({value:draft})},()=>info,()=>context,()=>!!state.faceToFaceTask,()=>nativeBusy,
    text=>{confirmText=text;events.push(['confirm']);return confirm;},
    async r=>{assert.equal(r,record);saves++;events.push(['save']);if(fail==='save'&&saves===1)throw Error('disk error');if(fail==='switch'&&saves===1){state.generationEpoch++;state.faceToFaceTask=null;context={...context,chatMetadata:{},chat:[]};return false;} return true;},
    ()=>{events.push(['close']);assert(storyPrompt);assert.equal(record.messages[1].meetingStatus,'launching');},
    msg=>{notice=msg;},()=>{},()=> '线上原文',()=> '2026/12/27 23:55',()=> 'Asia/Shanghai',()=>events.push(['refresh']),'bridge');
}
setup();
assert.equal(h.parseFaceToFaceReply('普通消息',true).meeting,null);
assert.equal(h.parseFaceToFaceReply('好\n'+tag(meeting),true).content,'好');
assert.equal(h.parseFaceToFaceReply('好\n'+tag(meeting),true).meeting.meetingTime,meeting.meetingTime);
assert.equal(h.parseFaceToFaceReply('好'+tag(meeting),false).meeting,null);
assert.equal(h.parseFaceToFaceReply('好'+tag(meeting)+'后续正文',true).meeting,null);
assert.equal(h.parseFaceToFaceReply('好'+tag(meeting)+tag(meeting),true).meeting,null);
assert.equal(h.parseFaceToFaceReply('好<fm-meeting>{x',true).content,'好');
assert.equal(h.parseFaceToFaceReply('好<fm-meeting>{x}</fm-meeting>',true).meeting,null);
assert.equal(h.normalizeFaceToFace({...meeting,meetingTime:'2026-12-27 22:00'}),null);
assert.equal(h.normalizeFaceToFace({...meeting,meetingTime:meeting.onlineTime}),null);
assert.equal(h.normalizeFaceToFace({...meeting,place:''}),null);
assert(h.normalizeFaceToFace({when:'now',onlineTime:'龙历三日傍晚',meetingTime:'本次通讯结束后',place:'宫门'}));
assert(h.faceToFaceProtocol(info).includes('跨日关系'));
assert.equal(h.pendingFaceToFace(info).id,'m');
record.messages.push({id:'later',sender:'user',content:'先等等'});assert.equal(h.pendingFaceToFace(info),null);
setup();info.contact={id:'npc'};assert(!h.faceToFaceSupported(info));await h.acceptFaceToFace('m');assert.equal(events.length,0);
setup();delete context.generate;assert(!h.faceToFaceSupported(info));await h.acceptFaceToFace('m');assert.equal(events.length,0);
setup();confirm=false;await h.acceptFaceToFace('m');assert.deepEqual(events,[['confirm']]);assert.equal(record.messages[1].meetingStatus,undefined);
setup();draft='未发送的酒馆草稿';await h.acceptFaceToFace('m');assert(notice.includes('草稿'));assert.equal(events.length,0);
setup();nativeBusy=true;await h.acceptFaceToFace('m');assert(notice.includes('生成结束'));assert.equal(events.length,0);
setup();await h.dismissFaceToFace('m');assert.equal(record.messages[1].meetingStatus,'dismissed');assert.equal(h.pendingFaceToFace(info),null);assert.equal(events.filter(e=>e[0]==='generate').length,0);
setup();await Promise.all([h.acceptFaceToFace('m'),h.acceptFaceToFace('m')]);
assert(events.findIndex(e=>e[0]==='confirm')<events.findIndex(e=>e[0]==='close'));
assert(events.findIndex(e=>e[0]==='inject')<events.findIndex(e=>e[0]==='generate'));
assert.equal(events.filter(e=>e[0]==='generate').length,1);
assert.equal(record.messages[1].meetingStatus,'started');
assert.equal(record.offlineHandoff.meeting.meetingTime,meeting.meetingTime);
assert.equal(record.offlineHandoff.deviceTime,'2026/12/27 23:55（Asia/Shanghai）');
assert(confirmText.includes(meeting.onlineTime)&&confirmText.includes(meeting.meetingTime));
assert.equal(storyPrompt,'');assert.equal(state.faceToFaceTask,null);
assert(h.faceToFaceHistoryText(record).includes('时间不得无故回到旧时刻'));
assert.equal(h.pendingFaceToFace(info),null);
for(const failure of ['generation','empty','save']){
  setup();fail=failure;await h.acceptFaceToFace('m');
  assert.equal(record.messages[1].meetingStatus,undefined,failure);
  assert.equal(record.offlineHandoff,undefined,failure);
  assert.equal(storyPrompt,'',failure);assert.equal(state.faceToFaceTask,null,failure);
  assert(notice.includes('线下赴约'),failure);
  assert.equal(h.pendingFaceToFace(info).id,'m',failure);
}
setup();fail='switch';await h.acceptFaceToFace('m');assert.equal(events.filter(e=>e[0]==='generate').length,0);assert.equal(storyPrompt,'');
setup();state.realTimeEnabled=false;await h.acceptFaceToFace('m');assert.equal(record.offlineHandoff.deviceTime,'');
console.log('PASS: native face-to-face handoff, timeline, consent, duplicate protection, chat switch, draft isolation, failures, legacy/plain output and unsupported hosts');
