'use strict';
const assert=require('node:assert/strict'), vm=require('node:vm'), fs=require('node:fs'), path=require('node:path');
const {randomUUID,webcrypto}=require('node:crypto');
const source=f=>fs.readFileSync(path.join(__dirname,'..','js',f),'utf8');
const MB=require('../js/core.js');
vm.runInNewContext(source('event-run-recovery.js'),{MB,Date});
const now=Date.UTC(2026,11,29,17,29), id='plr_ice_test', key='fixture-key-0123456789', squad=['viking','knight'];
let tests=0;
function check(v,label){assert.ok(v,label);++tests;console.log('PASS '+label);}
const clone=s=>JSON.parse(JSON.stringify(s));
function newSave(){const s=MB.newSave();Object.assign(s,{playerId:id,cloudKey:key,gems:200});MB.eventState(s,now);return s;}
function paid(){const s=newSave();MB.eventSpendAttempt(s,now);MB.eventBuyAttempt(s,now);return s;}
const f=newSave(), f0=clone(f), fId=randomUUID();
check(MB.iceRun.begin(f,fId,squad,now).kind==='free'&&f.ev.freeUsed===1,'free run is debited with journal');
check(MB.iceRun.settle(f,fId,true,now).refund==='free'&&f.ev.freeUsed===0&&f.gems===f0.gems&&f.ev.runs===0,'zero-wave interrupted free run returns only daily attempt');
assert.throws(()=>MB.iceRun.settle(f,fId,true,now));check(!MB.iceRun.pending(f),'second settlement rejected');
const p=paid(), pId=randomUUID();
check(p.gems===180&&p.ev.extra===1&&p.ev.bought===1,'paid attempt bought once');
MB.iceRun.begin(p,pId,squad,now);check(p.ev.extra===0,'paid run consumes stored ticket');
const pr=MB.iceRun.settle(p,pId,true,now);
check(pr.refund==='paid'&&p.ev.extra===1&&p.ev.bought===1&&p.gems===180&&p.ev.runs===0,'interrupted paid run restores ticket, not gems or purchase allowance');
const next=newSave(),nextId=randomUUID();MB.iceRun.begin(next,nextId,squad,now);
check(MB.iceRun.settle(next,nextId,true,now+86400000).refund==='expired'&&next.ev.freeUsed===0&&next.ev.extra===0,'no duplicate free ticket across daily reset');
const defeated=paid(),dId=randomUUID();MB.iceRun.begin(defeated,dId,squad,now);MB.iceRun.settle(defeated,dId,false,now);
check(defeated.ev.extra===0&&defeated.ev.runs===1,'normal defeat/flee on zero waves does not refund');
const a=paid(),aId=randomUUID();MB.iceRun.begin(a,aId,squad,now);assert.throws(()=>MB.iceRun.begin(a,randomUUID(),squad,now));
assert.throws(()=>MB.iceRun.checkpoint(a,aId,2));assert.throws(()=>MB.iceRun.checkpoint(a,randomUUID(),1));
for(let i=1;i<=20;i++)MB.iceRun.checkpoint(a,aId,i);
MB.iceRun.checkpoint(a,aId,20);
assert.throws(()=>MB.iceRun.checkpoint(a,aId,19));
const restored=clone(a),original=clone(a);
const out=MB.iceRun.settle(restored,aId,true,now);
check(out.out.pts===MB.eventPoints(20)&&restored.ev.pts===MB.eventPoints(20)&&restored.ev.runs===1&&restored.ev.best===20&&restored.ev.extra===0,'20 confirmed waves awarded once on new device');
check(out.xp===6&&restored.heroes.viking.xp>original.heroes.viking.xp,'XP paid for confirmed waves');
check(out.out.levels.length>0&&restored.ev.lvl===out.out.levels.length&&restored.sparks>=original.sparks,'track rewards granted at recovery');
assert.throws(()=>MB.iceRun.settle(restored,aId,true,now));check(!MB.iceRun.pending(restored),'atomic reward and journal removal');
const broken=clone(a);broken._iceRunV1.waves=31;assert.throws(()=>MB.iceRun.pending(broken));check(broken.ev.pts===0,'malformed journal fails closed');
// Real session and net scripts in separate VM documents with a durable revisioned-save fixture.
let cloud={rev:8,score:0,data:paid()},active=null,dropAck=false,putCount=0;
delete cloud.data.cloudKey;
const reply=(status,data)=>Promise.resolve(new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json'}}));
function fetchMock(url,init={}){
 const p=new URL(url).pathname,h=init.headers||{},t=h['x-game-session'],b=init.body?JSON.parse(init.body):{};
 if(p==='/session/start-confirmed'){if(active&&(!b.confirmed||b.generation!==active.generation))return reply(409,{error:'session_confirmation_required',generation:active.generation});active={token:t,generation:randomUUID()};return reply(200,{ok:true,required:true,generation:active.generation});}
 if(t!==active?.token)return reply(409,{error:'session_replaced'});
 if(p==='/session/check')return reply(200,{ok:true,required:true});
 if(p==='/saves/'+id){
   if(init.method==='GET')return reply(200,{...cloud,updatedAt:now});
   ++putCount;
   if(b.baseRev!==cloud.rev)return reply(409,{error:'stale'});
   cloud={rev:cloud.rev+1,score:b.score,data:clone(b.data)};
   if(dropAck){dropAck=false;return Promise.reject(Error('connection dropped after commit'));}
   return reply(200,{ok:true,rev:cloud.rev,score:cloud.score});
 }
 return reply(200,{ok:true});
}
function tab(){
 const local=new Map(),sessionStore=new Map(), noOp=()=>0;
 const sb={MB_NET_CONFIG:{activeSessionPilot:true,mode:'remote',apiUrl:'https://fixture.invalid',allowGuests:true},crypto:webcrypto,AbortController,Uint8Array,fetch:fetchMock,console,document:{hidden:false,addEventListener:noOp},navigator:{onLine:true},localStorage:{getItem:k=>local.get(k)||null,setItem:(k,v)=>local.set(k,v)},sessionStorage:{getItem:k=>sessionStore.get(k)||null,setItem:(k,v)=>sessionStore.set(k,v),removeItem:k=>sessionStore.delete(k)},addEventListener:noOp,setTimeout:(f,ms)=>{const t=setTimeout(f,ms);t.unref();return t;},clearTimeout,setInterval:noOp,clearInterval:noOp,URL,Date,JSON,Math,Promise};
 sb.window=sb;vm.createContext(sb);for(const n of ['core.js','event-run-recovery.js','active-session.js','net.js'])vm.runInContext(source(n),sb);
 return sb;
}
async function connect(){
 const t=tab();try{await t.MBActiveSession.claim(id,key);}catch(e){if(e.code!=='session_confirmation_required')throw e;await t.MBActiveSession.claim(id,key,e.data.generation);}
 const r=await t.MB.net.cloud.prepareSession({playerId:id,cloudKey:key});
 await t.MBActiveSession.ready();const save={...r.data,cloudKey:key};
 return {t,save,commit:fn=>t.MB.net.cloud.commitIceRun(save,fn)};
}
(async()=>{
 // Paid fixture must match the actual event day even when CI runs later.
 const x=await connect(),runId=randomUUID();
 const start=await x.commit(s=>x.t.MB.iceRun.begin(s,runId,squad,now));
 check(start.ok&&cloud.data._iceRunV1.id===runId&&cloud.data.ev.extra===0,'start and consumption confirmed in one cloud PUT before gameplay');
 for(let i=1;i<=10;i++)check((await x.commit(s=>x.t.MB.iceRun.checkpoint(s,runId,i))).ok,'server confirms wave '+i);
 const y=await connect();
 check(y.save._iceRunV1.waves===10,'separate device reads last acknowledged wave');
 const n=putCount;
 check(!(await x.commit(s=>x.t.MB.iceRun.checkpoint(s,runId,11))).ok&&cloud.data._iceRunV1.waves===10&&putCount===n,'stale document cannot advance cloud journal');
 const points=y.t.MB.eventPoints(10);
 dropAck=true;const res=await y.commit(s=>y.t.MB.iceRun.settle(s,runId,true,now));
 check(!res.ok&&y.t.MBActiveSession.blocked()&&cloud.data.ev.pts===points&&!cloud.data._iceRunV1,'lost response after commit stops session without duplicate reward');
 const z=await connect();
 check(!z.t.MB.iceRun.pending(z.save)&&z.save.ev.pts===points&&z.save.ev.runs===1,'third device sees final result exactly once');
 console.log('Ice run checks: '+tests);
})().catch(e=>{console.error(e);process.exitCode=1;});
