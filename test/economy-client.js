'use strict';
const assert=require('node:assert/strict'), vm=require('node:vm'), fs=require('node:fs'), path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../js/net.js'),'utf8'), core=require('../js/core.js');
const copy=x=>JSON.parse(JSON.stringify(x));
const local=new Map(), storage={getItem:k=>local.get(k)||null,setItem:(k,v)=>local.set(k,String(v)),removeItem:k=>local.delete(k)};
const pid='econ_test_donation', cid='clan_example_test';
let save={playerId:pid,cloudKey:'test_key_123456789012345',name:'Player',ore:100,gems:50,clan:{id:cid},unlocked:['viking'],heroes:{viking:{lvl:20}},_payCreditRev:2};
let remote={data:copy(save),rev:1,score:25,updatedAt:1}, puts=0, debits=0, payloads=[], receipts=new Map(), drop=false, stale=false;
const response=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json'}});
async function fetchStub(url,init){
 const p=new URL(url).pathname,m=init.method;
 if(p==='/saves/'+pid && m==='GET')return response(remote);
 if(p==='/saves/'+pid && m==='PUT'){puts++;const b=JSON.parse(init.body);if(b.baseRev!==remote.rev)return response({error:'stale'},409);remote={...remote,data:copy(b.data),rev:remote.rev+1};return response({rev:remote.rev,score:remote.score});}
 if(p==='/clans/'+cid+'/donate-v2'){
  const b=JSON.parse(init.body);payloads.push(copy(b));if(receipts.has(b.txId))return response({ok:true,receiptId:b.txId,save:remote,duplicate:true});
  if(stale){stale=false;remote.rev++;return response({error:'stale'},409);}
  if(b.baseRev!==remote.rev)return response({error:'stale'},409);
  remote={...remote,rev:remote.rev+1,data:{...remote.data,ore:remote.data.ore-20*b.count,_bossRev:(remote.data._bossRev||0)+1}};
  debits++;receipts.set(b.txId,true);
  if(drop){drop=false;throw Error('response lost after commit');}
  return response({ok:true,receiptId:b.txId,save:remote});
 }
 throw Error('unexpected '+m+' '+p);
}
function makeClient(enabled=true,id=pid) {
 const context={MB:{},MB_NET_CONFIG:{mode:'remote',apiUrl:'https://staging.invalid',pollMs:0,allowGuests:true,economyDonationV2:enabled},fetch:fetchStub,localStorage:storage,crypto:require('node:crypto').webcrypto,AbortController,URL,setTimeout,clearTimeout,setInterval:(...args)=>setInterval(...args).unref(),clearInterval,btoa,atob,console};
 vm.createContext(context);vm.runInContext(src,context);return context.MB.net;
}
(async()=>{
 const n=makeClient();assert.equal(n.donationV2Enabled(save),true);assert.equal(n.donationV2Enabled({...save,playerId:'normal_player'}),false);assert.equal(makeClient(false).donationV2Enabled(save),false);
 const apply=(net,r)=>{Object.assign(save,copy(r.save.data));net.cloud.acceptBoss(r.save);};
 n.attachContext(save,()=>{});await n.cloud.start(()=>save,{onRestore:r=>apply(n,{save:r})});
 drop=true;await assert.rejects(n.donateV2(save,2,r=>apply(n,r)),/response lost/);
 assert.equal(save.ore,100);assert.equal(remote.data.ore,60);assert.equal(debits,1);assert.equal(n.donationPending(save),true);
 const before=puts;assert.equal(await n.cloud.pushNow(false),false);assert.equal(await n.cloud.refresh(),false);assert.equal(puts,before);
 const n2=makeClient();n2.attachContext(save,()=>{});await n2.cloud.start(()=>save,{onRestore:()=>assert.fail('pending operation must resume before restore')});
 assert.equal(puts,before);
 const result=await n2.donateV2(save,null,r=>apply(n2,r));assert.equal(result.duplicate,true);assert.equal(save.ore,60);assert.equal(debits,1);assert.deepEqual(payloads[0],payloads[1]);assert.equal(n2.donationPending(save),false);assert.equal(save.gems,50);assert.equal(save._payCreditRev,2);
 stale=true;const conflict=await n2.donateV2(save,1,r=>apply(n2,r));assert.equal(conflict.notApplied,true);assert.equal(save.ore,60);assert.equal(debits,1);assert.equal(n2.donationPending(save),false);
 // A successful server mutation with failed local persistence must be retried.
 await assert.rejects(n2.donateV2(save,1,()=>{throw Error('storage error')}),/storage error/);
 assert.equal(n2.donationPending(save),true);assert.equal(save.ore,60);assert.equal(remote.data.ore,40);assert.equal(debits,2);
 await n2.donateV2(save,null,r=>apply(n2,r));assert.equal(save.ore,40);assert.equal(debits,2);
 assert.equal(n2.donationPending(save),false);
 // No request can be sent if the durable journal cannot be written.
 const oldSet=storage.setItem, requestsBefore=payloads.length;
 storage.setItem=()=>{throw Error('journal storage full');};
 await assert.rejects(n2.donateV2(save,1,r=>apply(n2,r)),/journal storage full/);
 storage.setItem=oldSet;assert.equal(payloads.length,requestsBefore);assert.equal(save.ore,40);
 // Paid credit revision wins even when the local progress score is higher.
 remote.data._payCreditRev=3;remote.data.gems=150;remote.rev++;
 save.heroes.viking.lvl=99;
 const n3=makeClient();n3.attachContext(save,()=>{});let recovered=false;
 await n3.cloud.start(()=>save,{onRestore:r=>{recovered=true;apply(n3,{save:r});}});
 assert.equal(recovered,true);assert.equal(save.gems,150);assert.equal(save._payCreditRev,3);
 // A max level clan saturates without silently creating a 21st level.
 const a={clan:{lvl:19,exp:1515,pts:5}};core.clanAddExp(a,10);assert.deepEqual(a.clan,{lvl:20,exp:5,pts:6});core.clanAddExp(a,10000);assert.equal(a.clan.exp,1600);assert.equal(a.clan.lvl,20);assert.equal(a.clan.pts,6);
 console.log('PASS client donation: staging gate, lost response, restart, exact receipt replay, conflict, failed local write, payment marker, clan XP cap');
})().catch(e=>{console.error(e);process.exitCode=1;});
