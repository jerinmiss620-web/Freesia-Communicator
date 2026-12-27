import assert from 'node:assert/strict';
import { writeFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
const coreUrl = new URL('../core/v0.3.83/Freesia-Messenger.js', import.meta.url).href;
const dir = await mkdtemp(join(tmpdir(),'fm-face-to-face-'));
try {
  const html = join(dir,'index.html');
  await writeFile(html,`<!doctype html><html><head><meta charset="utf-8"></head><body>
    <div id="extensions_settings2"></div><textarea id="send_textarea"></textarea><pre id="test-result">PENDING</pre>
    <script>
      localStorage.clear();
      let nativeCalls=0, rawCalls=0, confirmCalls=0, agree=false, nativePrompt='';
      const prompts={};
      const meeting={when:'scheduled',onlineTime:'2026-12-27 23:55',meetingTime:'2026-12-28 00:10',place:'车站',details:'到站见面'};
      const context={name1:'User',name2:'Char',characterId:0,characters:[{name:'Char',avatar:'char.png'}],chatId:'browser-test',chat:[{name:'Char',mes:'现在是12月27日晚上。'}],chatMetadata:{},extensionPrompts:prompts,
        getCharacterCardFields:()=>({}),saveMetadata:async()=>{},
        setExtensionPrompt(id,value,position,depth,scan,role){prompts[id]={value,position,depth,scan,role};},
        async generateRaw(){rawCalls++;return '好，车站见。\\n<fm-meeting>'+JSON.stringify(meeting)+'</fm-meeting>';},
        async generate(type,options){
          nativeCalls++;
          if(type!=='normal'||!options.automatic_trigger)throw Error('not native generation');
          if(document.getElementById('freesia-messenger-root-host').shadowRoot.querySelector('#freesia-messenger-root').classList.contains('fm-visible'))throw Error('phone not closed');
          nativePrompt=prompts.freesia_messenger_face_to_face_v1?.value||'';
          if(!nativePrompt.includes(meeting.meetingTime)||!nativePrompt.includes(meeting.onlineTime))throw Error('timeline not inherited');
          if(!prompts.freesia_messenger_face_to_face_v1.scan)throw Error('world-book scanning not enabled');
          if(prompts.freesia_messenger_phone_story_bridge_v1?.value)throw Error('duplicate transcript injection');
          context.chat.push({name:'Char',mes:'凌晨零点十分，他在车站等候。'});
        }
      };
      window.SillyTavern={getContext:()=>context};
      window.confirm=message=>{confirmCalls++;if(!message.includes(meeting.meetingTime))throw Error('missing confirmation time');return agree;};
    </script>
    <script src="${coreUrl}"></script>
    <script>
      (async()=>{
        const out=document.getElementById('test-result');
        const must=(condition,msg)=>{if(!condition)throw Error(msg);};
        const pause=()=>new Promise(resolve=>setTimeout(resolve,25));
        const until=async(fn)=>{for(let i=0;i<100;i++){if(fn())return;await pause();}throw Error('Timed out waiting for UI');};
        try{
          const api=window.__FREESIA_MESSENGER_V1__;
          must(api?.version==='0.3.83','Core not initialized');
          api.open();await pause();
          const root=document.getElementById('freesia-messenger-root-host').shadowRoot.querySelector('#freesia-messenger-root');
          const click=sel=>{const el=root.querySelector(sel);must(el,'Missing '+sel);el.click();};
          click('[data-fm-app="messages"]');click('[data-fm-action="messages-open"]');
          const composer=root.querySelector('[data-fm-composer]');
          composer.value='好呀，凌晨见。';composer.dispatchEvent(new Event('input',{bubbles:true}));
          root.querySelector('[data-fm-send-form]').requestSubmit();
          await until(()=>root.querySelector('[data-fm-action="messages-meeting-accept"]:not([disabled])'));
          must(rawCalls===1&&nativeCalls===0,'AI call count or auto launch');
          must(!root.textContent.includes('<fm-meeting>'),'Raw control tag displayed');
          must(root.textContent.includes(meeting.meetingTime),'Missing visible date');
          click('[data-fm-action="messages-meeting-accept"]');await pause();
          must(confirmCalls===1&&nativeCalls===0,'Cancel must not generate');
          agree=true;click('[data-fm-action="messages-meeting-accept"]');
          await until(()=>nativeCalls===1&&context.chatMetadata.freesia_messenger_phone_messages_v1?.offlineHandoff?.status==='started');
          await pause();
          must(!root.classList.contains('fm-visible'),'Phone still visible');
          must(context.chat.length===2&&!context.chat[1].is_user,'Fake User floor or missing native Char');
          must(!prompts.freesia_messenger_face_to_face_v1.value,'Handoff prompt leaked');
          must(prompts.freesia_messenger_phone_story_bridge_v1.value.includes(meeting.meetingTime),'Historical timeline missing');
          api.open();click('[data-fm-app="messages"]');click('[data-fm-action="messages-open"]');
          must(!root.querySelector('[data-fm-action="messages-meeting-accept"]'),'Duplicate invitation');
          must(root.textContent.includes('已转线下'),'Missing persistent transition status');
          api.destroy();
          out.textContent='PASS: full Core UI mocked host, online message, confirmation/cancel, future timeline, native generation, persistent status and prompt cleanup';
        }catch(e){out.textContent='FAIL: '+e.message;}
      })();
    </script></body></html>`);
  const result=spawnSync(process.env.CHROME_BIN||'chromium',['--headless','--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--allow-file-access-from-files','--no-first-run','--no-default-browser-check','--user-data-dir='+join(dir,'chrome'),'--virtual-time-budget=12000','--dump-dom',pathToFileURL(html).href],{encoding:'utf8',timeout:60000,maxBuffer:8*1024*1024});
  if(result.error)throw result.error;
  const report=result.stdout?.match(/<pre id="test-result">(.*?)<\/pre>/s)?.[1];
  assert.equal(result.status,0,result.stderr);assert(report?.startsWith('PASS:'),report||'No browser result');console.log(report);
}finally{await rm(dir,{recursive:true,force:true});}
