'use strict';
// Browser-script integration in separate VM documents with deterministic network and storage fixtures.
const assert=require('node:assert/strict'), vm=require('node:vm'), fs=require('node:fs'), path=require('node:path'), {webcrypto,randomUUID}=require('node:crypto');
const source=f=>fs.readFileSync(path.join(__dirname,'..','js',f),'utf8');
const sessionScript=source('active-session.js'),netScript=source('net.js');
const id='plr_sessionpilot',key='test-player-key-0123456789',save={playerId:id,cloudKey:key,name:'Tester',gems:600,progress:{},heroes:{},unlocked:['viking'],ev:{id:'snow1',pts:0},v:1};
let seen=new Set(),row=null, failCheck=false, stale=false, calls=[], enabledServer=true, emptySave=false, bootstrap=false, brokenHandshake=false,count=0;
const ok=(v,n)=>{assert.ok(v,n);console.log('  PASS '+n);count++;};
function fetchMock(url,init={}){
  const p=new URL(url).pathname,headers=init.headers||{},t=headers['x-game-session'];
  const b=init.body?JSON.parse(init.body):{};calls.push({p,t,body:b,method:init.method});
  const reply=(status,data)=>Promise.resolve(new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json'}}));
  if(p==='/session/start-confirmed'){
    if(brokenHandshake)return Promise.reject(Error('offline'));
    if(!enabledServer)return reply(200,{ok:true,required:false});
    if(headers['x-player-key']!==key)return reply(403,{error:'bad_key'});
    if(row?.t===t)return reply(200,{ok:true,required:true,generation:row.generation,...(b.bootstrap?{bootstrap}: {})});
    if(seen.has(t))return reply(409,{error:'session_replaced'});
    if(row&&(!b.confirmed||b.generation!==row.generation))return reply(409,{error:'session_confirmation_required',generation:row.generation});
    seen.add(t);row={t,generation:randomUUID()};
    return reply(200,{ok:true,required:true,generation:row.generation,...(b.bootstrap?{bootstrap}: {})});
  }
  if(p==='/session/check'){
    if(failCheck)return Promise.reject(Error('offline'));
    return t===row?.t?reply(200,{ok:true,required:true}):reply(409,{error:'session_replaced'});
  }
  if(p==='/saves/'+id||p==='/players/upsert'){
    if(t!==row?.t)return reply(409,{error:'session_replaced'});
    if(p.startsWith('/saves/')&&emptySave&&init.method==='GET')return reply(404,{error:'no_save'});
    if(p.startsWith('/saves/')&&emptySave&&init.method==='PUT'){emptySave=false;return reply(200,{ok:true,rev:1,score:0});}
    if(init.method==='PUT'&&stale)return reply(409,{error:'stale',rev:9});
    return reply(200,{ok:true,rev:8,score:12,data:{...save,cloudKey:undefined},updatedAt:123});
  }
  return reply(200,{ok:true});
}
function lockFixture(){
  const held=new Map();
  return ()=>{const owner={};return {
    request(name,options,cb){
      assert.equal(options.ifAvailable,true);
      if(held.has(name))return Promise.resolve(cb(null));
      held.set(name,owner);
      return Promise.resolve(cb({name})).finally(()=>{if(held.get(name)===owner)held.delete(name);});
    },
    close(){for(const [name,value] of held)if(value===owner)held.delete(name);}
  }};
}
function tab(storage=new Map(),enable=true,tabStorage=new Map(),locks=null){
  let timer=0;const ev={},docEv={},timers=new Map();
  const doc={hidden:false,addEventListener:(n,f)=>docEv[n]=f};
  const sandbox={MB_NET_CONFIG:{activeSessionPilot:enable===true,activeSessionMode:enable==='negotiated'?'negotiated':'off',mode:'remote',apiUrl:'https://fixture.invalid',allowGuests:true},MB:{EVENT:{id:'snow1'}},crypto:webcrypto,AbortController,Uint8Array,fetch:fetchMock,console,document:doc,navigator:{onLine:true,...(locks?{locks}:{})},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,String(v||''))},sessionStorage:{getItem:k=>tabStorage.get(k)||null,setItem:(k,v)=>tabStorage.set(k,String(v||'')),removeItem:k=>tabStorage.delete(k)},addEventListener:(n,f)=>ev[n]=f,setTimeout:(f,ms)=>{timers.set(++timer,{f,ms});return timer;},setInterval:(f,ms)=>{timers.set(++timer,{f,ms});return timer;},clearTimeout:id=>timers.delete(id),clearInterval:id=>timers.delete(id),URL,Date,JSON,Math,Promise};
  sandbox.window=sandbox;vm.createContext(sandbox);vm.runInContext(sessionScript,sandbox);vm.runInContext(netScript,sandbox);return {s:sandbox.MBActiveSession,net:sandbox.MB.net,ev,docEv,storage,tabStorage,timers,close:()=>locks?.close()};
}
async function confirm(tab){
  try{return await tab.s.claim(id,key);}catch(e){if(e.code!=='session_confirmation_required')throw e;return tab.s.claim(id,key,e.data.generation);}
}
(async()=>{
  const off=tab(new Map(),false),n=calls.length;ok(!(await off.s.claim(id,key)).required&&!off.s.blocked()&&calls.length===n,'disabled client makes no session request');
  const storage=new Map(),a=tab(storage),b=tab(storage),c=tab();
  ok(a.s.blocked(),'pilot blocks input and persistence before admission');
  await a.s.claim(id,key);ok(a.s.blocked()&&a.s.state.status==='loading','claim alone does not unlock gameplay before cloud restore');
  const r=await a.net.cloud.prepareSession({...save});ok(r.data.gems===600&&r.rev===8,'authoritative remote snapshot before gameplay');
  await a.s.ready();ok(!a.s.blocked()&&a.s.canPersist(),'verified session unlocks');
  await a.net.cloud.start(()=>({...save}),{});
  ok(a.net.cloud.status().rev===8,'cloud starts with authoritative revision');
  const tokenA=row.t;ok(/^[0-9a-f]{64}$/.test(tokenA)&&![...storage.values()].includes(tokenA),'256-bit per-document token never persisted');
  await a.net.api('POST','/players/upsert',{id},{key,retries:0});ok(calls.at(-1).t===tokenA,'player API carries session header');
  const bgen=row.generation;
  await assert.rejects(b.s.claim(id,key),e=>e.code==='session_confirmation_required'&&e.data.generation===bgen);
  ok(row.t===tokenA&&!a.s.blocked()&&b.s.blocked()&&b.s.state.status==='confirmation','opening a second document does not take over');
  const refusal=tab(storage);
  await assert.rejects(refusal.s.claim(id,key),e=>e.code==='session_confirmation_required');
  const nRef=calls.length;ok(refusal.s.decline()&&refusal.s.blocked()&&await a.s.check()&&row.t===tokenA&&calls.length===nRef+1,'No sends no additional server claim and first session remains active');
  await assert.rejects(refusal.s.claim(id,key),e=>e.code==='session_replaced');
  await b.s.claim(id,key,bgen);ok(row.t!==tokenA&&b.s.state.status==='loading','Yes takes over, remains locked until cloud load');
  ok(a.s.blocked()&&!a.s.canPersist(),'same-origin marker immediately blocks stale local persistence');
  const before=calls.length;ok(await a.net.cloud.pushNow(false)===false&&calls.length===before,'old tab cannot send cloud push');
  await b.net.cloud.prepareSession({...save});await b.s.ready();await b.net.cloud.start(()=>({...save}),{});
  await a.s.check();ok(a.s.state.status==='replaced','old tab heartbeat confirms replacement');
  await assert.rejects(a.s.claim(id,key),e=>e.code==='session_replaced');ok(calls.filter(x=>x.p==='/session/start-confirmed'&&x.t===tokenA).length===1,'revoked document never auto-acquires new session');
  const reloadedA=tab(storage,true,a.tabStorage);
  await assert.rejects(reloadedA.s.claim(id,key),e=>e.code==='session_replaced');ok(reloadedA.s.blocked(),'stale tab reload cannot reclaim automatically');
  await confirm(c);await c.net.cloud.prepareSession({...save});await c.s.ready();await c.net.cloud.start(()=>({...save}),{});
  ok(!b.s.blocked(),'different-device old window not yet aware (heartbeat detects it)');
  await assert.rejects(b.net.api('POST','/players/upsert',{id},{key,retries:0}),e=>e.code==='session_replaced');ok(b.s.blocked()&&b.s.state.status==='replaced','server response instantly locks old device');
  failCheck=true;await c.s.check();ok(c.s.state.status==='uncertain'&&c.s.blocked(),'network loss blocks gameplay and save writes');failCheck=false;
  await c.s.check();ok(c.s.state.status==='active'&&!c.s.blocked(),'same token can resume after network recovers');
  const nStart=calls.filter(x=>x.p==='/session/start-confirmed').length;c.ev.pageshow({persisted:true});await c.s.check();ok(calls.filter(x=>x.p==='/session/start-confirmed').length===nStart,'foreground check never creates a new session');
  stale=true;const getCount=calls.filter(x=>x.p==='/saves/'+id&&x.method==='GET').length;
  ok(await c.net.cloud.pushNow(false)===false&&c.s.state.status==='resync','ordinary stale revision pauses instead of overwriting newer purchase');
  ok(calls.filter(x=>x.p==='/saves/'+id&&x.method==='GET').length===getCount,'stale conflict does not trigger automatic restore loop');stale=false;
  ok(reloadedA.s.continueHere(),'manual Continue clears only the per-tab generation hint');
  const resumed=tab(storage,true,reloadedA.tabStorage);await confirm(resumed);await resumed.net.cloud.prepareSession({...save});await resumed.s.ready();
  ok(!resumed.s.blocked(),'manual Continue starts a fresh authorized session');
  enabledServer=false;const disabled=tab();await assert.rejects(disabled.s.claim(id,key),e=>e.code==='session_not_enabled');ok(disabled.s.blocked(),'QA client cannot accidentally play against production/nonpilot backend');
  const legacy=tab(new Map(),'negotiated');
  ok(!(await legacy.s.claim(id,key)).required&&!legacy.s.blocked()&&Object.keys(legacy.s.headers(id)).length===0,'negotiated nonpilot remains compatible only on explicit API response');
  const nonpilotCall=await legacy.net.api('POST','/pikabu/purchase-notify',{signedData:'legacy-fixture'},{key,retries:0});
  ok(nonpilotCall.ok&&!calls.at(-1).t,'legacy signed notification remains on existing route without session header');
  const guest=tab(new Map(),'negotiated');const nGuest=calls.length;guest.s.skipGuest();
  ok(!guest.s.blocked()&&calls.length===nGuest,'Pikabu guest skips pilot negotiation and retains legacy mode');
  const oldNegotiated=tab(storage,'negotiated',resumed.tabStorage);
  await assert.rejects(oldNegotiated.s.claim(id,key),e=>e.code==='session_not_enabled');ok(oldNegotiated.s.blocked(),'previously bound document cannot downgrade');
  brokenHandshake=true;const offline=tab(new Map(),'negotiated');await assert.rejects(offline.s.claim(id,key));ok(offline.s.blocked(),'network loss is not evidence that session is optional');brokenHandshake=false;
  enabledServer=true;emptySave=true;bootstrap=true;row=null;
  const fresh=tab(new Map(),'negotiated');const start=await fresh.s.claim(id,key);
  ok(start.bootstrap===true&&fresh.s.blocked(),'new account needs server bootstrap permission');
  ok((await fresh.net.cloud.prepareSession({...save},true)).found===false,'confirmed absent initial snapshot');
  await fresh.net.cloud.createSessionSave({...save});ok(calls.at(-1).body.baseRev===0&&fresh.net.cloud.status().rev===1,'first save requires zero base revision');
  await fresh.s.ready();ok(!fresh.s.blocked(),'new account unlocks after initial save is committed');
  const newTab=tab(new Map(),'negotiated');await confirm(newTab);await fresh.s.check();
  ok(fresh.s.blocked(),'new login revokes old document');
  await fresh.net.api('POST','/pikabu/reconcile',{playerId:id,signedData:'fixture'},{key,retries:0});ok(!calls.at(-1).t,'signed receipt delivery can continue despite revoked session');
  await assert.rejects(fresh.net.api('POST','/pikabu/prepare',{playerId:id,productId:'gems_550'},{key,retries:0}),e=>e.code==='session_replaced');ok(true,'old document cannot initiate checkout');
  const waiter=tab(),third=tab();
  let original;
  await assert.rejects(waiter.s.claim(id,key),e=>{original=e.data.generation;return e.code==='session_confirmation_required';});
  await confirm(third);await third.s.ready();const thirdToken=row.t;
  let updated;
  await assert.rejects(waiter.s.claim(id,key,original),e=>{updated=e.data.generation;return e.code==='session_confirmation_required';});
  ok(updated!==original&&row.t===thirdToken&&!third.s.blocked()&&waiter.s.blocked(),'stale Yes cannot displace a newer third-device session');
  await waiter.s.claim(id,key,updated);
  ok(row.t!==thirdToken,'second explicit Yes for the new generation transfers ownership');
  // Real-world refresh: isolated per-document token, same sessionStorage,
  // and a browser-wide exclusive lock which disappears on document teardown.
  row=null;seen.clear();
  const sameBrowser=new Map(),sameLocks=lockFixture();
  const first=tab(sameBrowser,true,new Map(),sameLocks());await first.s.claim(id,key);await first.s.ready();
  const oldGeneration=row.generation,oldToken=row.t;
  const clone=tab(sameBrowser,true,new Map(first.tabStorage),sameLocks());
  await assert.rejects(clone.s.claim(id,key),e=>e.code==='session_confirmation_required');
  ok(row.t===oldToken&&!first.s.blocked(),'duplicated tab with cloned sessionStorage cannot silently take over');
  clone.s.decline();clone.close();
  const newWindow=tab(sameBrowser,true,new Map(),sameLocks());
  await assert.rejects(newWindow.s.claim(id,key),e=>e.code==='session_confirmation_required');
  ok(row.t===oldToken,'separate new tab always asks permission');
  newWindow.s.decline();newWindow.close();
  first.close();
  const refresh=tab(sameBrowser,true,first.tabStorage,sameLocks());
  await refresh.s.claim(id,key);ok(row.generation!==oldGeneration&&row.t!==oldToken&&refresh.s.state.status==='loading','refresh silently resumes exact previous generation with a NEW token');
  await refresh.net.cloud.prepareSession({...save});await refresh.s.ready();
  ok(!refresh.s.blocked(),'refreshed tab loads authoritative cloud before unlocking');
  const currentToken=row.t;
  const isolated=tab(new Map(),true,new Map(),lockFixture()());
  await assert.rejects(isolated.s.claim(id,key),e=>e.code==='session_confirmation_required');
  ok(row.t===currentToken,'second PC still requires Yes/No');
  await isolated.s.claim(id,key,row.generation);await isolated.s.ready();
  refresh.close();
  const revokedRefresh=tab(sameBrowser,true,refresh.tabStorage,sameLocks());
  await assert.rejects(revokedRefresh.s.claim(id,key),e=>e.code==='session_replaced');
  ok(revokedRefresh.s.blocked()&&!isolated.s.blocked(),'refresh of revoked tab cannot silently steal session from second PC');
  // A pre-upgrade hint or browser without Web Locks deliberately fails closed.
  const legacyStorage=new Map([['mb_active_session_generation_'+id,row.generation]]);
  const upgrade=tab(new Map(),true,legacyStorage,lockFixture()());
  await assert.rejects(upgrade.s.claim(id,key),e=>e.code==='session_confirmation_required');
  ok(true,'old build needs one confirmation before safe reload is enrolled');
  const missingLocks=tab(new Map(),true,new Map(isolated.tabStorage));
  await assert.rejects(missingLocks.s.claim(id,key),e=>e.code==='session_confirmation_required');
  ok(true,'browser without exclusive lock never silently resumes cloned hint');
  console.log('Active-session browser script integration: '+count+' passed');
})().catch(e=>{console.error(e);process.exitCode=1;});
